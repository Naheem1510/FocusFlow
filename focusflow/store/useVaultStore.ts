import { create } from "zustand";
import {
  VaultConnection,
  createRoom,
  joinViaInvite,
  type LiveMessage,
  type PeerHint,
  type PeerIdentity,
  type ConnectionCallbacks,
} from "@/lib/vault/connection";
import type { SocketState } from "@/lib/vault/socket";
import { loadVaultIdentity, type VaultIdentity } from "@/lib/vault/identity";
import { ensurePreKeysPublished } from "@/lib/vault/prekeys";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useContactsStore } from "@/store/useContactsStore";
import { useAppStore } from "@/store/useAppStore";

/**
 * The Vault is real-only and now MULTI-ROOM: several encrypted rooms can stay
 * connected at once (one per saved contact). Each is its own RoomSession with
 * its own connection, messages, presence and unread count. The UI shows one
 * "active" room at a time, while the others receive in the background — so a
 * message from any contact reaches you (and bumps unread) even while you're
 * looking at someone else or sitting on the productivity screens.
 */

/** A real participant we've established an encrypted channel with. */
export interface VaultPeer extends PeerIdentity {
  online: boolean;
}

export interface RoomSession {
  roomId: string;
  token: string | null;
  connectionState: SocketState;
  fingerprint: string | null;
  peerCount: number;
  peers: Record<string, VaultPeer>;
  peerTyping: boolean;
  typingPeerId: string | null;
  /** Everyone typing right now (groups can have several). */
  typingPeerIds: string[];
  messages: LiveMessage[];
  roomNotice: "expiring" | "destroyed" | null;
  /** Non-self messages received while this room wasn't being viewed. */
  unread: number;
  /** True for group rooms (multi-member, multi-recipient encryption). */
  isGroup: boolean;
}

// ─── Live connections (held outside React state — not serialisable) ────────────

const connections = new Map<string, VaultConnection>();

interface VaultState {
  sessions: Record<string, RoomSession>;
  activeRoomId: string | null;
  /** Whether a foreground connect (create/join) is in flight. */
  connecting: boolean;
  error: string | null;
  burnArmed: boolean;

  // ── selectors ──
  active: () => RoomSession | null;
  inRoom: () => boolean;
  totalUnread: () => number;
  peerName: (senderId: string) => string;

  // ── actions ──
  toggleBurn: () => void;
  expireMessage: (id: string) => void;
  startLiveRoom: () => Promise<void>;
  /** Creates a named GROUP room and brings it to the foreground. */
  startGroup: (name: string) => Promise<void>;
  /** Joins a room and brings it to the foreground (the active view). */
  joinLiveRoom: (token: string, password?: string) => Promise<void>;
  /** Connects a room in the background (no view change) — returns its roomId. */
  connectBackground: (token: string) => Promise<string | null>;
  /** Brings a contact's room to the foreground, reusing a live session if any. */
  openContact: (token: string) => Promise<void>;
  setActiveRoom: (roomId: string) => void;
  /** Marks the active room read (called when the Vault is on screen). */
  markActiveRead: () => void;
  sendLive: (body: string) => void;
  notifyTyping: () => void;
  reactTo: (messageId: string, emoji: string) => void;
  /** Hides a message on this device only (the other side keeps theirs). */
  deleteLocal: (messageId: string) => LiveMessage | null;
  /** Puts a locally deleted message back (undo). */
  restoreLocal: (msg: LiveMessage) => void;
  /** Leaves & disconnects the active room. */
  leaveActive: () => void;
  /** Disconnects every room (e.g. when turning Zero-Trace back on). */
  leaveAll: () => void;
  clearError: () => void;
}

function emptySession(roomId: string, token: string | null, isGroup = false): RoomSession {
  return {
    roomId,
    token,
    connectionState: "connecting",
    fingerprint: null,
    peerCount: 0,
    peers: {},
    peerTyping: false,
    typingPeerId: null,
    typingPeerIds: [],
    messages: [],
    roomNotice: null,
    unread: 0,
    isGroup,
  };
}

export const useVaultStore = create<VaultState>((set, get) => {
  const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const ownDisplayName = () =>
    useSettingsStore.getState().profileName?.trim() || "You";

  const hintForToken = (token: string): PeerHint | null => {
    const c = useContactsStore.getState().findByToken(token);
    return c?.peerUserId && c?.peerKey
      ? { userId: c.peerUserId, publicKeyB64: c.peerKey }
      : null;
  };

  const isGroupToken = (token: string | null): boolean =>
    !!(token && useContactsStore.getState().findByToken(token)?.isGroup);

  /** Cached member identities for a group room → pre-derivable pairwise keys. */
  const rosterForToken = (token: string | null): PeerHint[] => {
    if (!token) return [];
    const c = useContactsStore.getState().findByToken(token);
    return (c?.members ?? []).map((m) => ({ userId: m.userId, publicKeyB64: m.key }));
  };

  const openConnection = (
    roomId: string,
    token: string | null,
    identity: VaultIdentity,
  ) => {
    if (connections.has(roomId)) return;
    const group = isGroupToken(token);
    const conn = new VaultConnection(
      roomId,
      identity,
      ownDisplayName(),
      makeCallbacks(set, get, roomId, token),
      group
        ? {
            roster: rosterForToken(token),
            isGroup: true,
            groupName: useContactsStore.getState().findByToken(token)?.name ?? "",
          }
        : { peerHint: token ? hintForToken(token) : null },
    );
    connections.set(roomId, conn);
    conn.connect();
  };

  const closeConnection = (roomId: string) => {
    connections.get(roomId)?.disconnect();
    connections.delete(roomId);
    const t = typingTimers.get(roomId);
    if (t) clearTimeout(t);
    typingTimers.delete(roomId);
  };

  return {
    sessions: {},
    activeRoomId: null,
    connecting: false,
    error: null,
    burnArmed: false,

    active: () => {
      const { sessions, activeRoomId } = get();
      return activeRoomId ? sessions[activeRoomId] ?? null : null;
    },
    inRoom: () => get().activeRoomId !== null,
    totalUnread: () =>
      Object.values(get().sessions).reduce((n, s) => n + s.unread, 0),
    peerName: (senderId) => {
      const sess = get().active();
      const live = sess?.peers[senderId]?.name;
      if (live) return live;
      // Group members who are offline right now are still known by name.
      const member = sess?.token
        ? useContactsStore.getState().findByToken(sess.token)?.members?.find((m) => m.userId === senderId)
        : undefined;
      return member?.name ?? `Contact ${senderId.slice(0, 4)}`;
    },

    toggleBurn: () => set((s) => ({ burnArmed: !s.burnArmed })),

    expireMessage: (id) =>
      set((s) => {
        const next: Record<string, RoomSession> = {};
        for (const [rid, sess] of Object.entries(s.sessions)) {
          next[rid] = { ...sess, messages: sess.messages.filter((m) => m.id !== id) };
        }
        return { sessions: next };
      }),

    startLiveRoom: async () => {
      set({ connecting: true, error: null });
      try {
        const identity = await currentIdentity();
        const { roomId, token } = await createRoom(identity.userId);
        set((s) => ({
          connecting: false,
          activeRoomId: roomId,
          sessions: { ...s.sessions, [roomId]: emptySession(roomId, token) },
        }));
        openConnection(roomId, token, identity);
      } catch {
        set({
          connecting: false,
          error:
            "Couldn't reach the secure relay. Is the secure-workspace worker running? (npm run dev:worker)",
        });
      }
    },

    startGroup: async (name) => {
      set({ connecting: true, error: null });
      try {
        const identity = await currentIdentity();
        const { roomId, token } = await createRoom(identity.userId);
        // Save it as a group BEFORE connecting so openConnection sees isGroup.
        useContactsStore.getState().saveContact({ name, token, roomId, isGroup: true });
        set((s) => ({
          connecting: false,
          activeRoomId: roomId,
          sessions: { ...s.sessions, [roomId]: emptySession(roomId, token, true) },
        }));
        openConnection(roomId, token, identity);
      } catch {
        set({
          connecting: false,
          error:
            "Couldn't reach the secure relay. Is the secure-workspace worker running? (npm run dev:worker)",
        });
      }
    },

    joinLiveRoom: async (token, password) => {
      set({ connecting: true, error: null });
      try {
        const identity = await currentIdentity();
        const { roomId } = await joinViaInvite(identity.userId, token, password);
        const group = isGroupToken(token);
        set((s) => ({
          connecting: false,
          activeRoomId: roomId,
          sessions: s.sessions[roomId]
            ? { ...s.sessions, [roomId]: { ...s.sessions[roomId], unread: 0 } }
            : { ...s.sessions, [roomId]: emptySession(roomId, token, group) },
        }));
        openConnection(roomId, token, identity);
      } catch (e) {
        set({ connecting: false, error: describeJoinError(e) });
      }
    },

    connectBackground: async (token) => {
      try {
        const identity = await currentIdentity();
        const { roomId } = await joinViaInvite(identity.userId, token);
        if (!connections.has(roomId)) {
          set((s) => ({
            sessions: s.sessions[roomId]
              ? s.sessions
              : { ...s.sessions, [roomId]: emptySession(roomId, token, isGroupToken(token)) },
          }));
          openConnection(roomId, token, identity);
        }
        return roomId;
      } catch {
        return null; // background — stay quiet on failure
      }
    },

    openContact: async (token) => {
      // Reuse a session already connected for this contact's room.
      for (const [rid, sess] of Object.entries(get().sessions)) {
        if (sess.token === token) {
          get().setActiveRoom(rid);
          return;
        }
      }
      await get().joinLiveRoom(token); // not connected yet → join in foreground
    },

    setActiveRoom: (roomId) => {
      set((s) => {
        const sess = s.sessions[roomId];
        if (!sess) return { activeRoomId: roomId };
        return {
          activeRoomId: roomId,
          sessions: { ...s.sessions, [roomId]: { ...sess, unread: 0 } },
        };
      });
      sendSeen(roomId, get);
    },

    markActiveRead: () => {
      // Guard BEFORE calling set — a no-op set still notifies subscribers, which
      // would loop if a render effect depends on store state.
      const { activeRoomId, sessions } = get();
      if (!activeRoomId) return;
      sendSeen(activeRoomId, get); // the chat is on screen → tell senders it was seen
      const sess = sessions[activeRoomId];
      if (!sess || sess.unread === 0) return;
      set({ sessions: { ...sessions, [activeRoomId]: { ...sess, unread: 0 } } });
    },

    sendLive: (body) => {
      const id = get().activeRoomId;
      if (!id) return;
      const { burnArmed } = get();
      void connections.get(id)?.sendMessage(body, burnArmed ? 30 : null);
    },

    notifyTyping: () => {
      const id = get().activeRoomId;
      if (!id) return;
      const conn = connections.get(id);
      if (!conn) return;
      conn.sendTyping(true);
      const existing = typingTimers.get(id);
      if (existing) clearTimeout(existing);
      typingTimers.set(
        id,
        setTimeout(() => connections.get(id)?.sendTyping(false), 3000),
      );
    },

    reactTo: (messageId, emoji) => {
      const id = get().activeRoomId;
      if (!id) return;
      connections.get(id)?.sendReaction(messageId, emoji);
      applyReaction(set, id, messageId, emoji);
    },

    deleteLocal: (messageId) => {
      const id = get().activeRoomId;
      const msg = id ? get().sessions[id]?.messages.find((m) => m.id === messageId) : undefined;
      if (!id || !msg) return null;
      patchSession(set, id, (sess) => ({ messages: sess.messages.filter((m) => m.id !== messageId) }));
      return msg;
    },

    restoreLocal: (msg) => {
      const id = get().activeRoomId;
      if (!id) return;
      patchSession(set, id, (sess) =>
        sess.messages.some((m) => m.id === msg.id) ? {} : { messages: [...sess.messages, msg] },
      );
    },

    leaveActive: () =>
      set((s) => {
        const id = s.activeRoomId;
        if (!id) return {};
        closeConnection(id);
        const { [id]: _gone, ...rest } = s.sessions;
        return { sessions: rest, activeRoomId: null };
      }),

    leaveAll: () => {
      for (const roomId of Array.from(connections.keys())) closeConnection(roomId);
      set({ sessions: {}, activeRoomId: null });
    },

    clearError: () => set({ error: null }),
  };
});

// ─── Helpers ────────────────────────────────────────────────────────────────

/** userIds we've already published prekeys for this session (publish is idempotent). */
const prekeysPublishedFor = new Set<string>();

/** Loads the identity matching the current offline-delivery preference. */
async function currentIdentity(): Promise<VaultIdentity> {
  const persistent = useSettingsStore.getState().receiveOfflineMessages;
  const identity = await loadVaultIdentity(persistent);
  // Publish one-time prekeys so others can start a forward-secret offline chat.
  if (persistent && !prekeysPublishedFor.has(identity.userId)) {
    prekeysPublishedFor.add(identity.userId);
    void ensurePreKeysPublished(identity.userId, identity.publicKeyB64);
  }
  return identity;
}

function describeJoinError(e: unknown): string {
  const msg = e instanceof Error ? e.message : "Join failed";
  if (msg === "WORKER_UNREACHABLE")
    return "Couldn't reach the secure relay. Is the secure-workspace worker running? (npm run dev:worker)";
  if (msg === "WRONG_PASSWORD") return "Incorrect room password.";
  if (msg === "NEEDS_PASSWORD") return "This room requires a password.";
  return "Invalid or expired invite link.";
}

type SetFn = (partial: Partial<VaultState> | ((s: VaultState) => Partial<VaultState>)) => void;
type GetFn = () => VaultState;

/** Immutably patch a single room session by id. */
function patchSession(
  set: SetFn,
  roomId: string,
  patch: Partial<RoomSession> | ((s: RoomSession) => Partial<RoomSession>),
) {
  set((s) => {
    const sess = s.sessions[roomId];
    if (!sess) return {};
    const next = typeof patch === "function" ? patch(sess) : patch;
    return { sessions: { ...s.sessions, [roomId]: { ...sess, ...next } } };
  });
}

function makeCallbacks(
  set: SetFn,
  get: GetFn,
  roomId: string,
  token: string | null,
): ConnectionCallbacks {
  return {
    onState: (state) => patchSession(set, roomId, { connectionState: state }),

    onMessage: (msg) => {
      set((s) => {
        const sess = s.sessions[roomId];
        if (!sess) return {};
        if (sess.messages.some((m) => m.id === msg.id)) return {}; // de-dup
        const viewing =
          useAppStore.getState().isVaultActive && s.activeRoomId === roomId;
        const unread = sess.unread + (!msg.self && !viewing ? 1 : 0);
        // A message from someone means they've stopped typing.
        const typingPeerIds = sess.typingPeerIds.filter((id) => id !== msg.senderId);
        return {
          sessions: {
            ...s.sessions,
            [roomId]: {
              ...sess,
              messages: [...sess.messages, msg],
              unread,
              typingPeerIds,
              peerTyping: typingPeerIds.length > 0,
              typingPeerId: typingPeerIds[0] ?? null,
            },
          },
        };
      });
      if (!msg.self) {
        queueDelivered(roomId, msg.id);
        sendSeen(roomId, get);
      }
    },

    onFingerprint: (fp) => patchSession(set, roomId, { fingerprint: fp }),

    onPeer: (peer) => {
      patchSession(set, roomId, (sess) => ({
        peers: { ...sess.peers, [peer.id]: { ...peer, online: true } },
      }));
      // They (re)connected: receipts aren't stored by the relay, so repeat ours
      // for their messages — their ticks catch up with what happened offline.
      reannounceReceipts(roomId, peer.id, get);
      if (!token) return;
      const contacts = useContactsStore.getState();
      if (contacts.findByToken(token)?.isGroup) {
        // Group: remember every member's identity so we can reach them offline.
        contacts.addGroupMember(token, {
          userId: peer.id,
          name: peer.name,
          key: peer.publicKeyB64,
        });
      } else {
        contacts.cachePeerIdentity(token, peer.id, peer.publicKeyB64);
      }
    },

    onPresence: (peerCount) =>
      patchSession(set, roomId, (sess) => {
        const count = Math.max(0, peerCount);
        // For groups keep the roster visible even as presence fluctuates; for
        // 1:1, clear the (single) peer when they drop so the UI reflects it.
        if (count === 0 && !sess.isGroup) return { peerCount: 0, peers: {} };
        return { peerCount: count };
      }),

    onTyping: (senderId, isTyping) => {
      const key = `${roomId}:${senderId}`;
      const pending = typingExpiry.get(key);
      if (pending) clearTimeout(pending);
      const apply = (on: boolean) =>
        patchSession(set, roomId, (sess) => {
          const ids = sess.typingPeerIds.filter((id) => id !== senderId);
          if (on) ids.push(senderId);
          return { typingPeerIds: ids, peerTyping: ids.length > 0, typingPeerId: ids[0] ?? null };
        });
      apply(isTyping);
      // A lost "stopped typing" must not leave someone typing forever.
      if (isTyping) typingExpiry.set(key, setTimeout(() => apply(false), 6000));
    },

    onReaction: (targetMessageId, emoji) => applyReaction(set, roomId, targetMessageId, emoji),

    onReceipt: (fromUserId, status, messageIds, at) =>
      patchSession(set, roomId, (sess) => {
        const ids = new Set(messageIds);
        let changed = false;
        const messages = sess.messages.map((m) => {
          if (!m.self || !ids.has(m.id)) return m;
          const prev = m.receipts?.[fromUserId];
          // Never downgrade: read beats delivered, and the first time wins.
          if (prev && (prev.status === "read" || prev.status === status)) return m;
          changed = true;
          return { ...m, receipts: { ...(m.receipts ?? {}), [fromUserId]: { status, at } } };
        });
        return changed ? { messages } : {};
      }),

    onGroup: (name) => {
      patchSession(set, roomId, { isGroup: true });
      if (!token) return;
      // Keep the group like its creator does, with every member met so far, so
      // offline members stay reachable and the chat survives a reconnect.
      const contacts = useContactsStore.getState();
      contacts.saveContact({ name: name || "Group", token, roomId, isGroup: true });
      for (const p of Object.values(get().sessions[roomId]?.peers ?? {})) {
        contacts.addGroupMember(token, { userId: p.id, name: p.name, key: p.publicKeyB64 });
      }
    },

    onRoomEvent: (event) => patchSession(set, roomId, { roomNotice: event }),
  };
}

// ─── Receipts (delivered / seen) ────────────────────────────────────────────────

/** Per room: message ids we've already reported as delivered / read. */
const receiptLog = new Map<string, { delivered: Set<string>; read: Set<string> }>();
const deliveredQueue = new Map<string, { ids: Set<string>; timer: ReturnType<typeof setTimeout> }>();
const typingExpiry = new Map<string, ReturnType<typeof setTimeout>>();

function logFor(roomId: string) {
  let log = receiptLog.get(roomId);
  if (!log) receiptLog.set(roomId, (log = { delivered: new Set(), read: new Set() }));
  return log;
}

/** "Delivered" goes out as soon as we decrypt, batched so a mailbox flush is one envelope. */
function queueDelivered(roomId: string, messageId: string) {
  let q = deliveredQueue.get(roomId);
  if (!q) {
    q = {
      ids: new Set(),
      timer: setTimeout(() => {
        deliveredQueue.delete(roomId);
        const log = logFor(roomId);
        // Anything already reported as read doesn't need "delivered" too.
        const ids = Array.from(q!.ids).filter((id) => !log.read.has(id) && !log.delivered.has(id));
        ids.forEach((id) => log.delivered.add(id));
        connections.get(roomId)?.sendReceipt("delivered", ids);
      }, 150),
    };
    deliveredQueue.set(roomId, q);
  }
  q.ids.add(messageId);
}

/** "Seen" only when the chat is actually on screen: Vault open, this room active, tab visible. */
function sendSeen(roomId: string, get: GetFn) {
  const st = get();
  const sess = st.sessions[roomId];
  if (!sess) return;
  const onScreen =
    useAppStore.getState().isVaultActive &&
    st.activeRoomId === roomId &&
    (typeof document === "undefined" || document.visibilityState === "visible");
  if (!onScreen) return;
  const log = logFor(roomId);
  const ids = sess.messages.filter((m) => !m.self && !log.read.has(m.id)).map((m) => m.id);
  if (ids.length === 0) return;
  ids.forEach((id) => log.read.add(id));
  connections.get(roomId)?.sendReceipt("read", ids);
}

/** Repeat our receipts for one member's messages (they just (re)connected). */
function reannounceReceipts(roomId: string, peerId: string, get: GetFn) {
  const sess = get().sessions[roomId];
  const log = receiptLog.get(roomId);
  if (!sess || !log) return;
  const theirs = sess.messages.filter((m) => !m.self && m.senderId === peerId).map((m) => m.id);
  const read = theirs.filter((id) => log.read.has(id));
  const delivered = theirs.filter((id) => !log.read.has(id) && log.delivered.has(id));
  const conn = connections.get(roomId);
  conn?.sendReceipt("read", read);
  conn?.sendReceipt("delivered", delivered);
}

// Coming back to the tab with a chat open counts as seeing it.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    const { activeRoomId } = useVaultStore.getState();
    if (activeRoomId && document.visibilityState === "visible") sendSeen(activeRoomId, useVaultStore.getState);
  });
}

function applyReaction(set: SetFn, roomId: string, messageId: string, emoji: string) {
  patchSession(set, roomId, (sess) => ({
    messages: sess.messages.map((m) => {
      if (m.id !== messageId) return m;
      const reactions = { ...(m.reactions ?? {}) };
      reactions[emoji] = (reactions[emoji] ?? 0) + 1;
      return { ...m, reactions };
    }),
  }));
}
