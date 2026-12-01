"use client";

import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import {
  Lock,
  Hourglass,
  Link2,
  MessageCircle,
  Inbox,
  BadgeCheck,
  Plus,
  Search,
  Send,
  Flame,
  ShieldCheck,
  Wifi,
  WifiOff,
  Loader2,
  Copy,
  Info,
  Check,
  ChevronDown,
  Reply,
  CheckCheck,
  LogOut,
  Users,
  SmilePlus,
  Smile,
  UserPlus,
  Bookmark,
  Pencil,
  Trash2,
  Menu,
  X,
} from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useVaultStore } from "@/store/useVaultStore";
import { useContactsStore, type SavedContact } from "@/store/useContactsStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useToastStore } from "@/store/useToastStore";
import { PinGate } from "./PinGate";
import { cn } from "@/lib/cn";
import { useDismiss } from "@/hooks/useDismiss";
import type { LiveMessage } from "@/lib/vault/connection";
import { SPRING } from "@/lib/motion";
import {
  EMOJI_GROUPS,
  SHORTCODES,
  searchShortcodes,
  expandShortcodes,
  pushRecent,
  getRecent,
} from "@/lib/vault/emoji";
import {
  dayKey,
  dayLabel,
  encodeReply,
  parseMessage,
  snippetOf,
  tokenize,
  type ReplyRef,
} from "@/lib/vault/message";

/** Opens a saved contact's room (reusing a live background session) + stamps it. */
function useConnectContact() {
  const openContact = useVaultStore((s) => s.openContact);
  const clearError = useVaultStore((s) => s.clearError);
  const markConnected = useContactsStore((s) => s.markConnected);
  return async (c: SavedContact) => {
    clearError();
    await openContact(c.token);
    if (!useVaultStore.getState().error) markConnected(c.token);
  };
}

const REACTIONS = ["❤️", "😂", "👍", "🔥", "😮", "😢", "🙏", "🎉"];


// Built via `new RegExp` so the Unicode (`u`) flag isn't a compile-time literal
// (the tsconfig target predates it); modern browsers support it at runtime.
const RE_HAS_PICTOGRAPH = new RegExp("\\p{Extended_Pictographic}", "u");
const RE_ONLY_EMOJI = new RegExp(
  "^(?:\\p{Extended_Pictographic}|\\uFE0F|\\u200D|[\\u{1F3FB}-\\u{1F3FF}]|\\s)+$",
  "u",
);
const RE_EMOJI_CLUSTER = new RegExp(
  "\\p{Extended_Pictographic}(?:\\u200D\\p{Extended_Pictographic})*[\\u{1F3FB}-\\u{1F3FF}]?\\uFE0F?",
  "gu",
);

/** True when a message is just a few emoji → render it large, sticker-style. */
function isJumboEmoji(body: string): boolean {
  const t = body.trim();
  if (!t || !RE_HAS_PICTOGRAPH.test(t) || !RE_ONLY_EMOJI.test(t)) return false;
  const clusters = t.match(RE_EMOJI_CLUSTER);
  return !!clusters && clusters.length > 0 && clusters.length <= 6;
}

function timeLabel(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Consecutive messages from one author within 3 minutes read as one burst. */
const GROUP_GAP_MS = 3 * 60 * 1000;

/** Subscribes to the currently-active room session (or null). */
function useActiveSession() {
  return useVaultStore((s) =>
    s.activeRoomId ? s.sessions[s.activeRoomId] ?? null : null,
  );
}

export function Vault() {
  return (
    <PinGate>
      <VaultInner />
    </PinGate>
  );
}

// Unsent text per room (memory only — like everything else in the Vault).
const drafts = new Map<string, string>();

function VaultInner() {
  const exitVault = useAppStore((s) => s.exitVault);
  const s = useVaultStore();
  const active = s.active();
  const contacts = useContactsStore((st) => st.contacts);
  const showUndo = useToastStore((st) => st.showUndo);

  const [draft, setDraftState] = useState("");
  const [replyTo, setReplyTo] = useState<ReplyRef | null>(null);
  const [search, setSearch] = useState("");
  const [lobbyTab, setLobbyTab] = useState<LobbyTab | null>(null);
  const setLobbyOpen = (open: boolean) => setLobbyTab(open ? "create" : null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [missed, setMissed] = useState(0);
  const [unreadFrom, setUnreadFrom] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [infoFor, setInfoFor] = useState<string | null>(null);
  const myName = useSettingsStore((st) => st.profileName?.trim() || "");

  const inRoom = active !== null;
  const roomId = active?.roomId ?? null;
  const liveMessages = active?.messages ?? [];
  const activeContact = active?.token ? contacts.find((c) => c.token === active.token) : undefined;
  const roomTitle = active
    ? active.isGroup
      ? activeContact?.name ?? `Group ${active.roomId.slice(0, 6)}`
      : Object.values(active.peers)[0]?.name ?? `Room ${active.roomId.slice(0, 6)}`
    : "";

  // Everyone else in this chat: live peers plus remembered group members (so
  // ticks and "seen by" also count members who are offline right now).
  const roster = useMemo(() => {
    const byId = new Map<string, string>();
    for (const p of Object.values(active?.peers ?? {})) byId.set(p.id, p.name);
    for (const mem of activeContact?.members ?? []) if (!byId.has(mem.userId)) byId.set(mem.userId, mem.name);
    return Array.from(byId, ([id, name]) => ({ id, name }));
  }, [active?.peers, activeContact?.members]);
  const rosterIds = useMemo(() => roster.map((r) => r.id), [roster]);
  // Names a message can @mention (members, plus you so mentions of you stand out).
  const mentionNames = useMemo(
    () => (active?.isGroup ? [...roster.map((r) => r.name), ...(myName ? [myName] : [])] : []),
    [active?.isGroup, roster, myName],
  );

  const setDraft = (v: string) => {
    setDraftState(v);
    if (roomId) drafts.set(roomId, v);
  };

  // Auto-join when arriving via an invite link (?vault=<token>).
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("vault");
    if (token && useVaultStore.getState().activeRoomId === null && !s.connecting) {
      void s.openContact(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switching rooms: restore that room's draft, drop any pending reply, and
  // remember where the unread messages start (before the badge is cleared below).
  useEffect(() => {
    setDraftState(roomId ? drafts.get(roomId) ?? "" : "");
    setReplyTo(null);
    setMissed(0);
    const sess = roomId ? useVaultStore.getState().sessions[roomId] : null;
    if (sess && sess.unread > 0) {
      const sorted = [...sess.messages].sort((a, b) => a.ts - b.ts);
      setUnreadFrom(sorted[Math.max(0, sorted.length - sess.unread)]?.id ?? null);
    } else {
      setUnreadFrom(null);
    }
  }, [roomId]);

  // Viewing the Vault clears the active room's unread badge. Depends only on the
  // active room + its unread count (not the whole store) to avoid a render loop.
  useEffect(() => {
    useVaultStore.getState().markActiveRead();
  }, [active?.roomId, active?.unread]);

  const sorted = useMemo(
    // Sort by timestamp so messages buffered while offline (older) slot into
    // their real chronological place rather than appending at the bottom.
    () => [...liveMessages].sort((a, b) => a.ts - b.ts).map((m) => ({ ...m, parsed: parseMessage(m.body) })),
    [liveMessages],
  );
  const query = search.trim().toLowerCase();
  const messages = query ? sorted.filter((m) => m.parsed.text.toLowerCase().includes(query)) : sorted;

  // Follow new messages only when the reader is already at the bottom (or just
  // sent something). Reading back through history is never interrupted; a
  // "jump to latest" pill counts what arrived meanwhile.
  const seenRoom = useRef<string | null>(null);
  const lastCount = useRef(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const firstPaint = seenRoom.current !== roomId;
    seenRoom.current = roomId;
    const grew = messages.length > lastCount.current;
    lastCount.current = messages.length;

    if (firstPaint) {
      const divider = el.querySelector("[data-unread-divider]");
      if (divider) divider.scrollIntoView({ block: "center" });
      else el.scrollTop = el.scrollHeight;
      return;
    }
    const mine = messages[messages.length - 1]?.self;
    if (atBottom || (grew && mine)) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    } else if (grew && !mine) {
      setMissed((n) => n + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, active?.peerTyping, roomId]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAtBottom(bottom);
    if (bottom) setMissed(0);
  };

  const jumpToLatest = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    setMissed(0);
  };

  const jumpToMessage = (id: string) => {
    const el = scrollRef.current?.querySelector(`[data-msg="${CSS.escape(id)}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlashId(id);
    setTimeout(() => setFlashId((f) => (f === id ? null : f)), 1400);
  };

  const handleSend = () => {
    const text = expandShortcodes(draft).trim();
    if (!text) return;
    s.sendLive(replyTo ? encodeReply(text, replyTo) : text);
    setDraft("");
    setReplyTo(null);
  };

  const handleSendSticker = (sticker: string) => {
    s.sendLive(replyTo ? encodeReply(sticker, replyTo) : sticker);
    setReplyTo(null);
  };

  const deleteForMe = (id: string) => {
    const gone = s.deleteLocal(id);
    if (gone) showUndo("Message deleted for you", () => useVaultStore.getState().restoreLocal(gone));
  };

  return (
    <div className="flex h-full flex-col text-text-parchment md:gap-3 md:p-3">
      <VaultHeader
        search={search}
        setSearch={setSearch}
        searchable={inRoom}
        onOpenLobby={() => setLobbyOpen(true)}
      />
      <OfflineNotice />

      {!inRoom ? (
        <NoRoomState onJoin={() => setLobbyTab("join")} />
      ) : (
        <div className="flex flex-1 gap-3 overflow-hidden">
          {/* Room list */}
          <aside className="glass glass-static hidden w-64 flex-col overflow-hidden rounded-[28px] md:flex">
            <div className="flex items-center justify-between border-b border-border-ash px-5 py-4">
              <h2 className="text-sm font-semibold text-text-parchment">Chats</h2>
              <button
                onClick={() => setLobbyOpen(true)}
                title="New chat"
                aria-label="New chat"
                className="grid h-7 w-7 place-items-center rounded-full text-text-bone transition-colors hover:bg-background-tertiary hover:text-accent-primary"
              >
                <Plus size={16} strokeWidth={1.75} />
              </button>
            </div>

            <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-3">
              <LiveRoomEntry />

              <div>
                <h3 className="mb-2 px-2 text-xs font-medium text-text-stone">Contacts</h3>
                <SavedContactList />
              </div>

              <button
                onClick={() => setLobbyOpen(true)}
                className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-accent-primary transition-colors hover:bg-accent-soft"
              >
                <Plus size={15} /> Start or join a chat
              </button>
            </div>

            <p className="border-t border-border-ash p-3 text-xs leading-relaxed text-text-stone">
              <Lock size={12} className="mr-1 inline -translate-y-px" />End-to-end encrypted. Your keys never leave this device.
            </p>
          </aside>

          {/* Message stream */}
          <section className="sheet relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-x-0 md:rounded-[28px] md:border-x">
            <div className="flex items-center justify-between border-b border-border-ash px-4 py-3 md:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-accent-soft font-display text-sm text-accent-primary">
                  {active.isGroup ? <Users size={16} /> : roomTitle[0]?.toUpperCase() ?? <Lock size={16} />}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium leading-tight text-text-parchment">{roomTitle}</p>
                  {active.typingPeerIds.length > 0 ? (
                    <p className="truncate text-xs text-accent-primary">
                      {active.isGroup ? typingLabel(active.typingPeerIds.map((id) => s.peerName(id))) : "typing…"}
                    </p>
                  ) : (
                    <PeerBadge isGroup={active.isGroup} members={roster.length} />
                  )}
                </div>
              </div>
              <span className="hidden text-xs text-text-stone md:inline">
                <kbd className="rounded border border-border-ash px-1 py-px text-[11px]">Esc</kbd> to leave
              </span>
            </div>

            {active.roomNotice && (
              <div className="border-b border-accent-ochre/30 bg-accent-ochre/10 px-6 py-2 text-xs text-accent-ochre">
                {active.roomNotice === "expiring"
                  ? "This chat will close soon because it's been quiet"
                  : "This chat has been closed"}
              </div>
            )}

            <div
              ref={scrollRef}
              onScroll={onScroll}
              className="custom-scrollbar flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-4 md:p-6"
            >
              {liveMessages.length === 0 && !active.fingerprint && <WaitingForPeer />}
              {liveMessages.length === 0 && active.fingerprint && <SayHello onPick={(t) => s.sendLive(t)} />}
              {liveMessages.length > 0 && messages.length === 0 && (
                <p className="pt-8 text-center text-sm text-text-stone">
                  Nothing matches “{search.trim()}”
                </p>
              )}
              {messages.map((m, i) => {
                const prev = messages[i - 1];
                const newDay = !prev || dayKey(prev.ts) !== dayKey(m.ts);
                const unreadStart = m.id === unreadFrom && !query;
                const continued =
                  !!prev &&
                  !newDay &&
                  !unreadStart &&
                  prev.senderId === m.senderId &&
                  prev.self === m.self &&
                  m.ts - prev.ts < GROUP_GAP_MS &&
                  !(m.buffered && !prev.buffered);
                const next = messages[i + 1];
                const lastInRun =
                  !next ||
                  next.senderId !== m.senderId ||
                  next.self !== m.self ||
                  next.ts - m.ts >= GROUP_GAP_MS ||
                  dayKey(next.ts) !== dayKey(m.ts) ||
                  next.id === unreadFrom;
                const authorName = m.self ? "You" : s.peerName(m.senderId);
                return (
                  <Fragment key={m.id}>
                    {newDay && <DaySeparator ts={m.ts} />}
                    {unreadStart && <UnreadDivider />}
                    {m.buffered && !prev?.buffered && <AwayDivider />}
                    <Bubble
                      id={m.id}
                      self={m.self}
                      authorName={authorName}
                      showAuthor={active.isGroup}
                      colorKey={m.self ? "" : m.senderId}
                      mentions={mentionNames}
                      mentionsMe={!m.self && mentionedMe(m.parsed.text, myName)}
                      text={m.parsed.text}
                      reply={m.parsed.reply}
                      ts={m.ts}
                      burnIn={m.burnIn}
                      continued={continued}
                      lastInRun={lastInRun}
                      reactions={m.reactions}
                      status={m.self ? tickStatus(m, rosterIds) : undefined}
                      highlight={query}
                      flash={flashId === m.id}
                      onReact={(emoji) => s.reactTo(m.id, emoji)}
                      onReply={() => setReplyTo({ id: m.id, author: authorName, snippet: m.parsed.text })}
                      onJumpTo={jumpToMessage}
                      onDelete={() => deleteForMe(m.id)}
                      onInfo={m.self ? () => setInfoFor(m.id) : undefined}
                    />
                  </Fragment>
                );
              })}
              {active.typingPeerIds.length > 0 && (
                <TypingBubble names={active.typingPeerIds.map((id) => s.peerName(id))} />
              )}
            </div>

            <AnimatePresence>
              {!atBottom && !query && (
                <motion.button
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  onClick={jumpToLatest}
                  aria-label="Jump to latest message"
                  className="absolute bottom-28 right-5 z-10 flex items-center gap-1.5 glass rounded-full px-3 py-2 text-sm text-text-parchment transition-colors hover:border-accent-primary"
                >
                  {missed > 0 && (
                    <span className="rounded-full bg-accent-primary px-1.5 text-xs font-semibold tabular-nums text-on-accent">
                      {missed}
                    </span>
                  )}
                  <ChevronDown size={16} />
                </motion.button>
              )}
            </AnimatePresence>

            <Composer
              draft={draft}
              setDraft={setDraft}
              onSend={handleSend}
              onSendSticker={handleSendSticker}
              placeholderName={roomTitle}
              onType={s.notifyTyping}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              members={active.isGroup ? roster : []}
            />
          </section>

          {/* Room info + real participants */}
          <aside className="glass glass-static hidden w-60 flex-col overflow-hidden rounded-[28px] lg:flex">
            <RoomInfoPanel />
            <button
              onClick={exitVault}
              className="m-3 rounded-xl border border-border-ash py-2 text-xs text-text-bone transition-colors hover:border-accent-primary hover:text-accent-primary"
            >
              Leave Vault · Esc
            </button>
          </aside>
        </div>
      )}

      {lobbyTab && <Lobby initialTab={lobbyTab} onClose={() => setLobbyTab(null)} />}
      {infoFor && active && (
        <MessageInfo
          message={active.messages.find((m) => m.id === infoFor) ?? null}
          roster={roster}
          isGroup={active.isGroup}
          onClose={() => setInfoFor(null)}
        />
      )}
    </div>
  );
}

function DaySeparator({ ts }: { ts: number }) {
  return (
    <div className="sticky top-0 z-[5] flex justify-center py-3">
      <span className="glass rounded-full px-3 py-1 text-xs font-medium text-text-bone">
        {dayLabel(ts)}
      </span>
    </div>
  );
}

function UnreadDivider() {
  return (
    <div data-unread-divider className="my-3 flex items-center gap-3">
      <span className="h-px flex-1 bg-accent-primary/40" />
      <span className="text-xs font-semibold text-accent-primary">New messages</span>
      <span className="h-px flex-1 bg-accent-primary/40" />
    </div>
  );
}

// ─── Header with live connection status + message search ────────────────────────

function VaultHeader({
  search,
  setSearch,
  searchable,
  onOpenLobby,
}: {
  search: string;
  setSearch: (v: string) => void;
  searchable: boolean;
  onOpenLobby: () => void;
}) {
  const exitVault = useAppStore((s) => s.exitVault);
  const active = useActiveSession();
  const inRoom = active !== null;
  const connectionState = active?.connectionState ?? "disconnected";

  const status = (() => {
    if (!inRoom) return { label: "Not in a chat", icon: ShieldCheck, cls: "text-text-bone" };
    switch (connectionState) {
      case "connected":
        return { label: "Encrypted & live", icon: Wifi, cls: "text-accent-primary" };
      case "connecting":
        return { label: "Connecting…", icon: Loader2, cls: "text-accent-ochre", spin: true };
      case "reconnecting":
        return { label: "Reconnecting…", icon: Loader2, cls: "text-accent-ochre", spin: true };
      default:
        return { label: "Offline", icon: WifiOff, cls: "text-text-stone" };
    }
  })();
  const Icon = status.icon;

  return (
    <header className="glass glass-static relative z-10 flex items-center justify-between rounded-none border-x-0 border-t-0 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:rounded-[22px] md:border md:px-5 md:pt-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 font-display text-lg font-semibold text-text-parchment">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-accent-primary">
            <Lock size={16} strokeWidth={2} />
          </span>
          Vault
        </div>
        {searchable && (
          <div className="ml-4 hidden items-center gap-2 rounded-full border border-border-ash bg-background-tertiary px-3 py-1.5 transition-colors focus-within:border-accent-primary md:flex">
            <Search size={15} strokeWidth={1.75} className="text-text-stone" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this chat"
              className="w-48 bg-transparent text-sm text-text-parchment placeholder:text-text-stone outline-none focus-visible:outline-none"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="text-text-stone transition-colors hover:text-accent-primary"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 md:gap-4">
        <div className={cn("flex items-center gap-1.5 text-xs font-medium", status.cls)}>
          <Icon size={14} className={status.spin ? "animate-spin" : ""} />
          <span className="hidden sm:inline">{status.label}</span>
        </div>
        {/* Mobile-only room manager + exit (the sidebar/exit button are desktop-only). */}
        <button
          onClick={onOpenLobby}
          title="Rooms"
          aria-label="Rooms"
          className="grid h-9 w-9 place-items-center rounded-full text-text-bone transition-colors hover:text-accent-primary md:hidden"
        >
          <Menu size={18} />
        </button>
        <button
          onClick={exitVault}
          title="Exit Vault"
          aria-label="Exit Vault"
          className="grid h-9 w-9 place-items-center rounded-full text-text-bone transition-colors hover:text-accent-primary md:hidden"
        >
          <X size={18} />
        </button>
      </div>
    </header>
  );
}

function PeerBadge({ isGroup, members = 0 }: { isGroup?: boolean; members?: number }) {
  const active = useActiveSession();
  if (!active) return null;
  if (isGroup) {
    // You + everyone else; "online" counts live connections.
    return (
      <span className="flex items-center gap-1 text-xs text-text-stone">
        {members + 1} members
        <span className="text-text-stone">·</span>
        <span className="flex items-center gap-1 text-accent-sage">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-sage" /> {active.peerCount} online
        </span>
      </span>
    );
  }
  if (!active.fingerprint)
    return <span className="text-xs text-accent-ochre">waiting for them to join…</span>;
  return (
    <span className="flex items-center gap-1 text-xs text-accent-sage">
      <span className="h-1.5 w-1.5 rounded-full bg-accent-sage" />
      {active.peerCount > 0 ? "online" : "away"} · verified <BadgeCheck size={12} className="inline" />
    </span>
  );
}

// ─── Offline delivery notice + divider ──────────────────────────────────────────

/** One-time banner letting the user know offline delivery is on (and how to change it). */
function OfflineNotice() {
  const on = useSettingsStore((s) => s.receiveOfflineMessages);
  const acked = useSettingsStore((s) => s.offlineNoticeAck);
  const ack = useSettingsStore((s) => s.ackOfflineNotice);
  const setScreen = useAppStore((s) => s.setScreen);
  if (!on || acked) return null;

  return (
    <div className="glass glass-static flex items-start gap-3 rounded-none border-x-0 px-4 py-2.5 md:rounded-2xl md:border-x md:px-5">
      <Inbox size={16} className="mt-0.5 flex-shrink-0 text-text-stone" />
      <p className="flex-1 text-[13px] leading-relaxed text-text-bone">
        <span className="text-text-parchment">Offline delivery is on.</span> Messages
        sent while you&apos;re away are held encrypted until you reconnect. This keeps
        a long-term key on this device.{" "}
        <button
          onClick={() => setScreen("settings")}
          className="underline transition-colors hover:text-accent-primary"
        >
          Change in Settings
        </button>{" "}
        any time.
      </p>
      <button
        onClick={ack}
        className="flex-shrink-0 rounded-full px-2.5 py-0.5 text-xs text-text-bone transition-colors hover:bg-accent-ochre/15 hover:text-text-parchment"
      >
        Got it
      </button>
    </div>
  );
}

/** Divider marking messages that arrived while the user was offline. */
function AwayDivider() {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="h-px flex-1 bg-border-ash" />
      <span className="flex items-center gap-1.5 text-xs text-text-stone"><Inbox size={12} /> Arrived while you were away</span>
      <span className="h-px flex-1 bg-border-ash" />
    </div>
  );
}

/** "Someone is typing" as a bubble with three bouncing dots. */
/** "Alex is typing" · "Alex and Sam are typing" · "Alex, Sam and 2 others are typing" */
function typingLabel(names: string[]) {
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} other${names.length - 2 === 1 ? "" : "s"} are typing…`;
}

function TypingBubble({ names }: { names: string[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-3 flex items-center gap-2"
      aria-live="polite"
    >
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-text-parchment/10 px-3.5 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-text-bone"
            animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
          />
        ))}
      </div>
      <span className="text-xs text-text-stone">{typingLabel(names)}</span>
    </motion.div>
  );
}

/** Empty, freshly-verified chat: one-tap openers so the first message is easy. */
function SayHello({ onPick }: { onPick: (text: string) => void }) {
  const openers = ["👋 Hey!", "Hi there 😊", "You there? 👀", "🔒 We're secure now"];
  return (
    <div className="grid h-full place-items-center">
      <div className="max-w-xs text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent-primary"><BadgeCheck size={22} /></span>
        <p className="mt-3 font-display text-lg text-text-parchment">You&apos;re connected</p>
        <p className="mt-1 text-sm text-text-bone">Keys matched. Say hello</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {openers.map((o) => (
            <button
              key={o}
              onClick={() => onPick(o)}
              className="rounded-full border border-border-ash px-3 py-1.5 text-sm text-text-parchment transition-colors hover:border-accent-primary hover:bg-accent-soft"
            >
              {o}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Saved contacts ─────────────────────────────────────────────────────────────

/** List of saved contacts — click to open (reusing a live background session). */
function SavedContactList() {
  const contacts = useContactsStore((s) => s.contacts);
  const removeContact = useContactsStore((s) => s.removeContact);
  const restoreContact = useContactsStore((s) => s.restoreContact);
  const showUndo = useToastStore((s) => s.showUndo);
  const sessions = useVaultStore((s) => s.sessions);
  const activeRoomId = useVaultStore((s) => s.activeRoomId);
  const connect = useConnectContact();

  // Per-contact connection state + unread, keyed by invite token.
  const byToken = useMemo(() => {
    const m: Record<
      string,
      { unread: number; connected: boolean; active: boolean; last?: { text: string; self: boolean; ts: number } }
    > = {};
    for (const sess of Object.values(sessions)) {
      if (sess.token) {
        const latest = sess.messages.reduce<(typeof sess.messages)[number] | undefined>(
          (a, b) => (!a || b.ts > a.ts ? b : a),
          undefined,
        );
        m[sess.token] = {
          unread: sess.unread,
          connected: sess.connectionState === "connected",
          active: sess.roomId === activeRoomId,
          last: latest && { text: parseMessage(latest.body).text, self: latest.self, ts: latest.ts },
        };
      }
    }
    return m;
  }, [sessions, activeRoomId]);

  const sorted = useMemo(
    () =>
      [...contacts].sort(
        (a, b) => (b.lastConnectedAt ?? b.createdAt) - (a.lastConnectedAt ?? a.createdAt),
      ),
    [contacts],
  );
  if (sorted.length === 0) return null;

  return (
    <ul className="space-y-1">
      {sorted.map((c) => {
        const meta = byToken[c.token];
        const active = meta?.active ?? false;
        const unread = meta?.unread ?? 0;
        return (
          <li key={c.id} className="group/contact flex items-center gap-1">
            <button
              disabled={active}
              onClick={() => void connect(c)}
              title={active ? "Current room" : `Open chat with ${c.name}`}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-2 text-sm transition-colors disabled:cursor-default",
                active
                  ? "bg-accent-soft font-medium text-text-parchment"
                  : "text-text-bone hover:bg-background-tertiary hover:text-text-parchment",
              )}
            >
              <span className="relative grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-background-tertiary font-display text-sm text-text-parchment">
                {c.isGroup ? <Users size={13} /> : c.name[0]?.toUpperCase()}
                {meta?.connected && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-accent-sage ring-2 ring-background-vault" />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col text-left">
                <span className="flex items-baseline gap-2">
                  <span className="truncate">{c.name}</span>
                  {meta?.last && (
                    <span className="ml-auto flex-shrink-0 text-[11px] font-normal tabular-nums text-text-stone">
                      {timeLabel(meta.last.ts)}
                    </span>
                  )}
                </span>
                {meta?.last ? (
                  <span className={cn("truncate text-xs font-normal", unread > 0 && !active ? "text-text-parchment" : "text-text-stone")}>
                    {meta.last.self && "You: "}
                    {snippetOf(meta.last.text, 40)}
                  </span>
                ) : (
                  c.isGroup &&
                  (c.members?.length ?? 0) > 0 && (
                    <span className="truncate text-[11px] text-text-stone">{c.members!.length + 1} members</span>
                  )
                )}
              </span>
              {unread > 0 && !active ? (
                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-accent-primary px-1.5 text-[11px] font-semibold tabular-nums text-on-accent">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : (
                active && <span className="ml-auto h-2 w-2 rounded-full bg-accent-primary" />
              )}
            </button>
            <button
              onClick={() => {
                removeContact(c.id);
                showUndo(`Removed "${c.name}"`, () => restoreContact(c));
              }}
              title="Remove contact"
              className="flex-shrink-0 p-1 text-text-stone opacity-0 transition-opacity hover:text-accent-terracotta group-hover/contact:opacity-100"
            >
              <Trash2 size={13} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Save the current room as a reusable contact (or manage an existing save). */
function SaveContactControl() {
  const active = useActiveSession();
  const inviteToken = active?.token ?? null;
  const roomId = active?.roomId ?? null;
  const { contacts, saveContact, removeContact, restoreContact } = useContactsStore();
  const showUndo = useToastStore((s) => s.showUndo);

  const existing = contacts.find((c) => c.token === inviteToken);
  const firstPeer = active ? Object.values(active.peers)[0] : undefined;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  // Prefill with the contact's announced name once a peer is known.
  useEffect(() => {
    if (!editing) setName(existing?.name ?? firstPeer?.name ?? "");
  }, [editing, existing, firstPeer]);

  if (!inviteToken) return null;

  const save = () => {
    saveContact({
      name: name || firstPeer?.name || "Unnamed contact",
      token: inviteToken,
      roomId: roomId ?? undefined,
    });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="mb-4">
        <p className="mb-1 text-xs font-medium text-text-stone">
          {existing ? "Rename contact" : "Save as contact"}
        </p>
        <div className="flex items-center gap-1.5">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") setEditing(false);
            }}
            placeholder="Contact name"
            className="min-w-0 flex-1 rounded-xl border border-border-ash bg-background-tertiary px-2 py-1.5 text-sm text-text-parchment placeholder:text-text-stone outline-none focus:border-accent-primary"
          />
          <button
            onClick={save}
            className="flex-shrink-0 rounded-full bg-accent-primary px-3 py-1.5 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            Save
          </button>
        </div>
      </div>
    );
  }

  if (existing) {
    return (
      <div className="mb-4">
        <p className="mb-1 text-xs font-medium text-text-stone">
          Saved contact
        </p>
        <div className="flex items-center gap-2 rounded-xl border border-accent-sage/30 bg-accent-sage/5 px-2 py-2">
          <Bookmark size={14} className="flex-shrink-0 text-accent-sage" />
          <span className="min-w-0 flex-1 truncate text-sm text-text-parchment">
            {existing.name}
          </span>
          <button
            onClick={() => {
              setName(existing.name);
              setEditing(true);
            }}
            title="Rename"
            className="flex-shrink-0 text-text-stone transition-colors hover:text-accent-primary"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => {
              removeContact(existing.id);
              showUndo(`Removed "${existing.name}"`, () => restoreContact(existing));
            }}
            title="Remove contact"
            className="flex-shrink-0 text-text-stone transition-colors hover:text-accent-terracotta"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border-ash px-2 py-2 text-sm text-text-bone transition-colors hover:border-accent-primary hover:text-accent-primary"
    >
      <UserPlus size={14} /> Save as contact
    </button>
  );
}

// ─── No room yet ────────────────────────────────────────────────────────────────

function NoRoomState({ onJoin }: { onJoin: () => void }) {
  const { startLiveRoom, connecting, error, clearError } = useVaultStore();
  const hasContacts = useContactsStore((s) => s.contacts.length > 0);

  return (
    <div className="grid flex-1 place-items-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass glass-static w-full max-w-sm rounded-[32px] px-6 py-9 text-center"
      >
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent-primary"><MessageCircle size={26} strokeWidth={1.75} /></span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-text-parchment">
          Start a private chat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-bone">
          Create a chat and send the invite link to a friend, or paste a link
          someone sent you. Everything is end-to-end encrypted.
        </p>

        {error && (
          <p className="mx-auto mt-4 max-w-xs rounded-xl border border-accent-terracotta/30 bg-accent-terracotta/10 px-3 py-2 text-xs text-accent-terracotta">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            disabled={connecting}
            onClick={() => {
              clearError();
              void startLiveRoom();
            }}
            className="flex w-full max-w-xs items-center justify-center gap-2 rounded-full bg-accent-primary px-5 py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {connecting ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} strokeWidth={2.25} />}
            {connecting ? "Setting up keys…" : "New chat"}
          </button>
          <button
            onClick={() => {
              clearError();
              onJoin();
            }}
            className="flex w-full max-w-xs items-center justify-center gap-2 rounded-full border border-border-ash px-5 py-3 text-sm text-text-parchment transition-colors hover:border-accent-primary hover:text-accent-primary"
          >
            <Link2 size={16} /> I have an invite link
          </button>
        </div>

        {hasContacts && (
          <div className="mx-auto mt-8 max-w-xs text-left">
            <p className="mb-2 px-2 text-xs font-medium text-text-stone">Pick up where you left off</p>
            <SavedContactList />
          </div>
        )}

        <p className="mt-8 text-xs text-text-stone">
          Keys are made on this device. The relay only ever sees scrambled text.
        </p>
      </motion.div>
    </div>
  );
}

// ─── Live room helpers ──────────────────────────────────────────────────────────

function LiveRoomEntry() {
  const active = useActiveSession();
  if (!active) return null;
  const peerName = Object.values(active.peers)[0]?.name;
  return (
    <div>
      <h3 className="mb-2 px-2 text-xs font-medium text-text-stone">Open now</h3>
      <div className="flex w-full items-center gap-2.5 rounded-xl bg-accent-soft px-2 py-2 text-sm font-medium text-text-parchment">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-primary/20 text-accent-primary">
          <Lock size={14} />
        </span>
        <span className="truncate">{peerName ?? `Room ${active.roomId.slice(0, 6)}`}</span>
        <span
          className={cn(
            "ml-auto h-2 w-2 rounded-full",
            active.connectionState === "connected" ? "bg-accent-primary" : "bg-text-stone",
          )}
        />
      </div>
    </div>
  );
}

function WaitingForPeer() {
  return (
    <div className="grid h-full place-items-center">
      <div className="max-w-xs text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent-primary"><Hourglass size={22} /></span>
        <p className="mt-3 font-display text-lg text-text-parchment">Waiting for your friend</p>
        <p className="mt-1 text-sm leading-relaxed text-text-bone">
          Send them the invite link. The secure handshake happens on its own
          the moment they open it.
        </p>
        <InviteCopyButton className="mx-auto mt-4" />
      </div>
    </div>
  );
}

function InviteCopyButton({ className }: { className?: string }) {
  const token = useActiveSession()?.token;
  const [copied, setCopied] = useState(false);
  if (!token) return null;
  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/?vault=${token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      onClick={copy}
      className={cn(
        "flex items-center gap-2 rounded-full bg-accent-primary px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover",
        className,
      )}
    >
      {copied ? <Check size={15} strokeWidth={2.5} /> : <Copy size={15} />}
      {copied ? "Link copied" : "Copy invite link"}
    </button>
  );
}

function RoomInfoPanel() {
  const active = useActiveSession();
  const fingerprint = active?.fingerprint ?? null;
  const inviteToken = active?.token ?? null;
  const peerCount = active?.peerCount ?? 0;
  const [copied, setCopied] = useState(false);
  const participants = active ? Object.values(active.peers) : [];

  const inviteLink =
    typeof window !== "undefined" && inviteToken
      ? `${window.location.origin}/?vault=${inviteToken}`
      : "";

  const copy = async () => {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <h2 className="mb-4 text-sm font-semibold text-text-parchment">About this chat</h2>

      <div className="mb-4">
        <p className="text-xs font-medium text-text-stone">Who's here</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-text-parchment">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              peerCount > 0 ? "bg-accent-primary" : "bg-text-stone",
            )}
          />{" "}
          {peerCount === 0 ? "Just you for now" : `${peerCount} online`}
        </p>
      </div>

      {/* Real participants — each one completed a live key exchange. */}
      <div className="mb-4">
        <p className="mb-1.5 text-xs font-medium text-text-stone">People</p>
        {participants.length === 0 ? (
          <p className="text-sm text-text-stone">Nobody has joined yet</p>
        ) : (
          <ul className="space-y-1.5">
            {participants.map((p) => (
              <li key={p.id} className="flex items-center gap-2.5">
                <div className="relative">
                  <div className="grid h-7 w-7 place-items-center rounded-full bg-background-tertiary font-display text-[11px] text-text-parchment">
                    {p.name[0]?.toUpperCase()}
                  </div>
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-background-vault",
                      p.online ? "bg-accent-primary" : "bg-text-stone",
                    )}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm text-text-parchment">{p.name}</p>
                  <p className="font-mono text-[10px] text-text-stone">{p.fingerprint}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mb-4">
        <p className="text-xs font-medium text-text-stone">Safety code</p>
        <p className="mt-1 font-mono text-sm text-accent-primary">
          {fingerprint ?? "Waiting for handshake…"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-text-stone">
          Compare this with your friend in person or on a call. If it matches, nobody is listening in.
        </p>
      </div>

      <div className="mb-4">
        <p className="text-xs font-medium text-text-stone">Invite link</p>
        <button
          onClick={copy}
          className="mt-1 flex w-full items-center gap-2 rounded-xl border border-border-ash bg-background-tertiary px-2.5 py-2 text-left transition-colors hover:border-accent-primary"
        >
          <span className="flex-1 truncate font-mono text-[10px] text-text-bone">
            {inviteToken ? inviteLink : "—"}
          </span>
          {copied ? (
            <Check size={14} className="text-accent-sage" />
          ) : (
            <Copy size={14} className="text-text-bone" />
          )}
        </button>
        <p className="mt-1.5 text-xs leading-relaxed text-text-stone">
          The link works more than once. Save them as a contact and you won't
          need it next time.
        </p>
      </div>

      {/* Save this room as a reusable contact. */}
      <SaveContactControl />
    </div>
  );
}

// ─── Lobby (create / join) ──────────────────────────────────────────────────────

type LobbyTab = "create" | "group" | "join";

function Lobby({ initialTab, onClose }: { initialTab: LobbyTab; onClose: () => void }) {
  const { startLiveRoom, startGroup, joinLiveRoom, connecting, error, clearError, leaveActive } =
    useVaultStore();
  const activeRoomId = useVaultStore((s) => s.activeRoomId);
  const [tab, setTab] = useState<LobbyTab>(initialTab);
  const [token, setToken] = useState("");
  const [groupName, setGroupName] = useState("");

  const tokenFromLink = (v: string) => {
    const m = v.match(/[?&]vault=([^&\s]+)/);
    return m ? decodeURIComponent(m[1]) : v.trim();
  };

  const submit = async () => {
    if (tab === "create") await startLiveRoom();
    else if (tab === "group") await startGroup(groupName);
    else await joinLiveRoom(tokenFromLink(token));
    if (!useVaultStore.getState().error) onClose();
  };

  const TABS: { id: typeof tab; label: string }[] = [
    { id: "create", label: "One-on-one" },
    { id: "group", label: "Group" },
    { id: "join", label: "Join" },
  ];

  return (
    <div
      className="absolute inset-0 z-10 grid place-items-center scrim fade-in p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md glass pop-in rounded-[28px] p-6"
      >
        <h2 className="mb-1 font-display text-xl font-semibold text-text-parchment">New chat</h2>
        <p className="mb-5 text-sm text-text-bone">
          Every chat is end-to-end encrypted. Only the people you invite can read it.
        </p>

        <div className="mb-5 inline-flex rounded-full border border-border-ash p-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                clearError();
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                tab === t.id ? "bg-accent-primary text-on-accent" : "text-text-bone hover:text-text-parchment",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "create" && (
          <p className="mb-4 text-sm leading-relaxed text-text-bone">
            You'll get an invite link to send to one person. When they open it,
            your devices swap keys and the chat unlocks.
          </p>
        )}

        {tab === "group" && (
          <div className="mb-4">
            <label className="mb-1 block text-xs font-medium text-text-stone">
              Group name
            </label>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && groupName.trim() && submit()}
              placeholder="e.g. Weekend crew"
              className="w-full rounded-xl border border-border-ash bg-background-tertiary px-3 py-2 text-sm text-text-parchment placeholder:text-text-stone outline-none focus:border-accent-primary"
            />
            <p className="mt-2 text-xs leading-relaxed text-text-stone">
              Share one link with everyone you want in. Each message is encrypted
              separately for every member.
            </p>
          </div>
        )}

        {tab === "join" && (
          <div className="mb-4">
            <label className="mb-1 block text-xs font-medium text-text-stone">
              Paste the invite link
            </label>
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoFocus
              placeholder="https://…/?vault=…"
              className="w-full rounded-xl border border-border-ash bg-background-tertiary px-3 py-2 font-mono text-xs text-text-parchment placeholder:text-text-stone outline-none focus:border-accent-primary"
            />
          </div>
        )}

        {error && (
          <p className="mb-4 rounded-xl border border-accent-terracotta/30 bg-accent-terracotta/10 px-3 py-2 text-xs text-accent-terracotta">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {activeRoomId !== null ? (
            <button
              onClick={() => {
                leaveActive();
                onClose();
              }}
              className="flex items-center gap-1.5 text-xs text-text-bone hover:text-accent-primary"
            >
              <LogOut size={14} /> Leave this chat
            </button>
          ) : (
            <span />
          )}
          <button
            disabled={
              connecting ||
              (tab === "join" && !token.trim()) ||
              (tab === "group" && !groupName.trim())
            }
            onClick={submit}
            className="flex items-center gap-2 rounded-full bg-accent-primary px-5 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {connecting && <Loader2 size={15} className="animate-spin" />}
            {tab === "create" ? "Create chat" : tab === "group" ? "Create group" : "Join chat"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Emoji & sticker picker ──────────────────────────────────────────────────────

function EmojiGrid({ onPick, autoFocus }: { onPick: (emoji: string) => void; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const recent = getRecent();
  const q = query.trim().toLowerCase().replace(/^:/, "");
  const results = q ? SHORTCODES.filter(([n]) => n.includes(q)) : null;
  const groupRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const pick = (e: string) => {
    pushRecent(e);
    onPick(e);
  };
  const cell =
    "grid h-9 place-items-center rounded-lg text-xl transition-transform duration-150 hover:scale-125 hover:bg-background-tertiary";

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border-ash px-3 py-2">
        <Search size={14} className="text-text-stone" />
        <input
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search emoji"
          className="min-w-0 flex-1 bg-transparent text-sm text-text-parchment placeholder:text-text-stone outline-none focus-visible:outline-none"
        />
      </div>
      {!results && (
        <div className="flex gap-0.5 border-b border-border-ash px-2 py-1">
          {EMOJI_GROUPS.map((g) => (
            <button
              key={g.label}
              title={g.label}
              aria-label={g.label}
              onClick={() => groupRefs.current[g.label]?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="grid h-8 flex-1 place-items-center rounded-lg text-base opacity-70 transition hover:bg-background-tertiary hover:opacity-100"
            >
              {g.icon}
            </button>
          ))}
        </div>
      )}
      <div className="custom-scrollbar max-h-64 overflow-y-auto p-2">
        {results ? (
          results.length ? (
            <div className="grid grid-cols-8 gap-0.5">
              {results.map(([name, e]) => (
                <button key={name} title={`:${name}:`} onClick={() => pick(e)} className={cell}>
                  {e}
                </button>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-text-stone">No emoji found</p>
          )
        ) : (
          <div className="space-y-3">
            {recent.length > 0 && (
              <div>
                <p className="mb-1 px-1 text-xs font-medium text-text-stone">Recently used</p>
                <div className="grid grid-cols-8 gap-0.5">
                  {recent.map((e) => (
                    <button key={e} onClick={() => pick(e)} className={cell}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {EMOJI_GROUPS.map((g) => (
              <div
                key={g.label}
                ref={(el) => {
                  groupRefs.current[g.label] = el;
                }}
                className="scroll-mt-2"
              >
                <p className="mb-1 px-1 text-xs font-medium text-text-stone">{g.label}</p>
                <div className="grid grid-cols-8 gap-0.5">
                  {g.emoji.map((e) => (
                    <button key={e} onClick={() => pick(e)} className={cell}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const STICKERS = ["🎉", "🥳", "🔥", "❤️", "😂", "😎", "👍", "🙌", "🤝", "✨", "💯", "🙏", "😭", "😍", "🤔", "👀", "🚀", "💀", "🫶", "☕"];

function EmojiStickerPicker({
  onPickEmoji,
  onPickSticker,
  onClose,
}: {
  onPickEmoji: (emoji: string) => void;
  onPickSticker: (sticker: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"emoji" | "stickers">("emoji");

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={SPRING}
        style={{ transformOrigin: "bottom left" }}
        className="absolute bottom-full left-3 right-3 z-20 mb-2 overflow-hidden glass rounded-2xl md:left-4 md:right-auto md:w-[22rem]"
      >
        <div className="flex items-center justify-between border-b border-border-ash px-3 py-2">
          <div className="inline-flex rounded-full bg-background-tertiary p-0.5">
            {(["emoji", "stickers"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  tab === t ? "bg-accent-primary text-on-accent" : "text-text-bone hover:text-text-parchment",
                )}
              >
                {t === "emoji" ? "Emoji" : "Stickers"}
              </button>
            ))}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-7 w-7 place-items-center rounded-full text-text-stone transition-colors hover:bg-background-tertiary hover:text-text-parchment"
          >
            <X size={14} />
          </button>
        </div>

        {tab === "emoji" ? (
          <EmojiGrid onPick={onPickEmoji} />
        ) : (
          <div className="custom-scrollbar grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-3">
            {STICKERS.map((stk) => (
              <button
                key={stk}
                onClick={() => onPickSticker(stk)}
                title="Send sticker"
                className="grid aspect-square place-items-center rounded-2xl bg-background-tertiary text-4xl transition-transform hover:-rotate-6 hover:scale-105"
              >
                {stk}
              </button>
            ))}
          </div>
        )}
      </motion.div>
    </>
  );
}

// ─── Composer ───────────────────────────────────────────────────────────────────

const COMPOSER_TIPS = [
  "Tip: type :fire or :heart to add an emoji",
  "Tip: *bold*, _italic_, ~strike~ and `code` work here",
  "Tip: Shift + Enter starts a new line",
];

function Composer({
  draft,
  setDraft,
  onSend,
  onSendSticker,
  placeholderName,
  onType,
  replyTo,
  onCancelReply,
  members,
}: {
  draft: string;
  setDraft: (v: string) => void;
  onSend: () => void;
  onSendSticker: (sticker: string) => void;
  placeholderName: string;
  onType?: () => void;
  replyTo: ReplyRef | null;
  onCancelReply: () => void;
  /** Group members, for @mention suggestions (empty in 1:1 chats). */
  members: { id: string; name: string }[];
}) {
  const burnArmed = useVaultStore((st) => st.burnArmed);
  const toggleBurn = useVaultStore((st) => st.toggleBurn);
  const [pickerOpen, setPickerOpen] = useState(false);
  const composerRef = useDismiss<HTMLDivElement>(pickerOpen, () => setPickerOpen(false));
  const [caret, setCaret] = useState(0);
  const [sel, setSel] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [tip] = useState(() => COMPOSER_TIPS[Math.floor(Math.random() * COMPOSER_TIPS.length)]);
  const ref = useRef<HTMLTextAreaElement>(null);
  const caretTo = useRef<number | null>(null);

  useLayoutEffect(() => {
    const pos = caretTo.current;
    if (pos === null || !ref.current) return;
    caretTo.current = null;
    ref.current.focus();
    ref.current.setSelectionRange(pos, pos);
    setCaret(pos);
  });

  // Grow with the text, up to the max-h cap.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  // Choosing "Reply" puts the cursor straight into the composer.
  useEffect(() => {
    if (replyTo) ref.current?.focus();
  }, [replyTo]);

  // `:fir` right before the caret → shortcode suggestions.
  const token = draft.slice(0, caret).match(/(?:^|\s):([a-z0-9_+-]{2,})$/i)?.[1] ?? null;
  const suggestions = token && token !== dismissed ? searchShortcodes(token) : [];
  // `@al` right before the caret (groups) → member suggestions.
  const mention = members.length ? draft.slice(0, caret).match(/(?:^|\s)@([^\s@]{0,20})$/)?.[1] ?? null : null;
  const mentionHits =
    mention !== null && `@${mention}` !== dismissed
      ? members.filter((m) => m.name.toLowerCase().startsWith(mention.toLowerCase())).slice(0, 6)
      : [];
  // One list, one keyboard model: members first when an @ is being typed.
  const menu = mentionHits.length
    ? mentionHits.map((m) => ({
        key: m.id,
        label: m.name,
        icon: (
          <span className={cn("grid h-6 w-6 place-items-center rounded-full text-xs font-medium", memberClass(m.id))}>
            {m.name[0]?.toUpperCase()}
          </span>
        ),
        pick: () => insert(`@${m.name} `, (mention ?? "").length + 1),
      }))
    : suggestions.map(([name, emoji]) => ({
        key: name,
        label: `:${name}:`,
        icon: <span className="text-xl">{emoji}</span>,
        pick: () => pickSuggestion(emoji),
      }));
  useEffect(() => setSel(0), [token, mention]);

  /** Insert text at the caret, replacing the last `replace` characters (a typed token). */
  const insert = (text: string, replace = 0) => {
    const el = ref.current;
    const at = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    const start = at - replace;
    const next = draft.slice(0, start) + text + draft.slice(end);
    setDraft(next);
    // Put the caret back in the layout phase (before the next paint or key),
    // not a frame later, or a quick keystroke lands in the wrong place.
    caretTo.current = start + text.length;
  };

  const pickSuggestion = (emoji: string) => {
    pushRecent(emoji);
    insert(`${emoji} `, token ? token.length + 1 : 0);
  };

  const empty = !draft.trim();

  return (
    <div ref={composerRef} className="relative border-t border-border-ash p-3 md:p-4">
      {pickerOpen && (
        <EmojiStickerPicker
          onPickEmoji={(e) => insert(e)}
          onPickSticker={(s) => {
            onSendSticker(s);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {menu.length > 0 && (
        <motion.ul
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          role="listbox"
          className="absolute bottom-full left-3 z-20 mb-2 w-64 overflow-hidden glass rounded-2xl p-1 md:left-4"
        >
          {menu.map((item, i) => (
            <li key={item.key} role="option" aria-selected={i === sel}>
              <button
                onMouseDown={(e) => {
                  e.preventDefault();
                  item.pick();
                }}
                onMouseEnter={() => setSel(i)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left text-sm",
                  i === sel ? "bg-accent-soft text-text-parchment" : "text-text-bone",
                )}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          ))}
          <li className="px-2.5 pb-1 pt-1.5 text-[11px] text-text-stone">↑↓ to choose · Enter or Tab to insert</li>
        </motion.ul>
      )}

      <AnimatePresence initial={false}>
        {replyTo && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="mb-2 flex items-center gap-3 rounded-2xl bg-background-tertiary px-3 py-2">
              <Reply size={16} className="flex-shrink-0 text-accent-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-accent-primary">Replying to {replyTo.author}</p>
                <p className="truncate text-sm text-text-bone">{snippetOf(replyTo.snippet)}</p>
              </div>
              <button
                onClick={onCancelReply}
                aria-label="Cancel reply"
                className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full text-text-stone transition-colors hover:bg-background-secondary hover:text-text-parchment"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        className={cn(
          "flex items-end gap-1 rounded-3xl border bg-background-tertiary p-1.5 transition-colors focus-within:border-accent-primary",
          burnArmed ? "border-accent-primary/60" : "border-border-ash",
        )}
      >
        <button
          onClick={() => setPickerOpen((p) => !p)}
          title="Emoji & stickers"
          aria-label="Emoji & stickers"
          className={cn(
            "grid h-9 w-9 flex-shrink-0 place-items-center rounded-full transition-colors",
            pickerOpen ? "bg-accent-soft text-accent-primary" : "text-text-bone hover:text-accent-primary",
          )}
        >
          <Smile size={20} strokeWidth={1.75} />
        </button>
        <button
          onClick={toggleBurn}
          title={burnArmed ? "Self-destruct on" : "Self-destruct after reading"}
          aria-pressed={burnArmed}
          className={cn(
            "grid h-9 w-9 flex-shrink-0 place-items-center rounded-full transition-colors",
            burnArmed ? "bg-accent-soft text-accent-primary" : "text-text-bone hover:text-accent-primary",
          )}
        >
          <Flame size={19} strokeWidth={1.75} />
        </button>
        <textarea
          ref={ref}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setCaret(e.target.selectionStart);
            setDismissed(null);
            onType?.();
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          onKeyDown={(e) => {
            if (menu.length) {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const d = e.key === "ArrowDown" ? 1 : -1;
                setSel((v) => (v + d + menu.length) % menu.length);
                return;
              }
              if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                menu[Math.min(sel, menu.length - 1)].pick();
                return;
              }
              if (e.key === "Escape") {
                // Close the list without triggering the Vault's panic exit.
                e.preventDefault();
                e.stopPropagation();
                setDismissed(mentionHits.length ? `@${mention}` : token);
                return;
              }
            }
            if (e.key === "Escape" && replyTo) {
              e.preventDefault();
              e.stopPropagation();
              onCancelReply();
              return;
            }
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSend();
            }
          }}
          rows={1}
          enterKeyHint="send"
          placeholder={burnArmed ? "Disappears after reading" : `Message ${placeholderName}`}
          className="max-h-32 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-[15px] leading-snug text-text-parchment placeholder:text-text-stone outline-none focus-visible:outline-none"
        />
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => (empty ? onSendSticker("👍") : onSend())}
          title={empty ? "Send a 👍" : "Send"}
          aria-label={empty ? "Send a thumbs up" : "Send"}
          className={cn(
            "grid h-9 w-9 flex-shrink-0 place-items-center rounded-full transition-colors",
            empty ? "text-xl hover:bg-background-secondary" : "bg-accent-primary text-on-accent hover:bg-accent-hover",
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={empty ? "thumb" : "send"}
              initial={{ scale: 0.5, opacity: 0, rotate: -30 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="grid place-items-center"
            >
              {empty ? "👍" : <Send size={16} strokeWidth={2.25} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
      <p className="mt-1.5 hidden h-4 px-3 text-[11px] text-text-stone sm:block">
        {burnArmed ? "Self-destruct is on: messages vanish 30s after they're read" : tip}
      </p>
    </div>
  );
}

// ─── Message text: formatting, links, search highlight ─────────────────────────

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  const lower = text.toLowerCase();
  let i = 0;
  for (let at = lower.indexOf(query); at !== -1; at = lower.indexOf(query, i)) {
    if (at > i) parts.push(text.slice(i, at));
    parts.push(
      <mark key={at} className="rounded-sm bg-accent-ochre/80 px-0.5 text-on-accent">
        {text.slice(at, at + query.length)}
      </mark>,
    );
    i = at + query.length;
  }
  parts.push(text.slice(i));
  return <>{parts}</>;
}

/** Wraps `@Name` for known names so mentions stand out in the text. */
function Mentions({ text, query, names, onAccent }: { text: string; query: string; names: string[]; onAccent: boolean }) {
  if (!names.length || !text.includes("@")) return <Highlight text={text} query={query} />;
  const esc = [...names].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = text.split(new RegExp(`(@(?:${esc.join("|")}))`, "g"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className={cn("font-semibold", !onAccent && "text-accent-primary")}>
            {part}
          </span>
        ) : (
          <Highlight key={i} text={part} query={query} />
        ),
      )}
    </>
  );
}

function RichText({
  text,
  query,
  onAccent,
  mentions = [],
}: {
  text: string;
  query: string;
  onAccent: boolean;
  mentions?: string[];
}) {
  return (
    <>
      {tokenize(text).map((seg, i) => {
        const inner =
          seg.kind === "text" ? (
            <Mentions text={seg.value} query={query} names={mentions} onAccent={onAccent} />
          ) : (
            <Highlight text={seg.value} query={query} />
          );
        switch (seg.kind) {
          case "bold":
            return <strong key={i} className="font-semibold">{inner}</strong>;
          case "italic":
            return <em key={i}>{inner}</em>;
          case "strike":
            return <s key={i} className="opacity-80">{inner}</s>;
          case "code":
            return (
              <code
                key={i}
                className={cn(
                  "rounded px-1 py-px font-mono text-[13px]",
                  onAccent ? "bg-black/10" : "bg-black/25",
                )}
              >
                {inner}
              </code>
            );
          case "link":
            return (
              <a
                key={i}
                href={seg.href}
                target="_blank"
                // noreferrer: never tell the destination where the click came from.
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="break-all underline decoration-1 underline-offset-2 hover:decoration-2"
              >
                {inner}
              </a>
            );
          default:
            return <Fragment key={i}>{inner}</Fragment>;
        }
      })}
    </>
  );
}

// ─── Message bubble ─────────────────────────────────────────────────────────────

const isTouch = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

function BubbleView({
  id,
  self,
  authorName,
  showAuthor,
  text,
  reply,
  ts,
  burnIn,
  continued,
  lastInRun,
  reactions,
  status,
  colorKey,
  mentions,
  mentionsMe,
  highlight,
  flash,
  onReact,
  onReply,
  onJumpTo,
  onDelete,
  onInfo,
}: {
  id: string;
  self: boolean;
  authorName: string;
  showAuthor: boolean;
  text: string;
  reply: ReplyRef | null;
  ts: number;
  burnIn: number | null;
  continued: boolean;
  lastInRun: boolean;
  reactions?: Record<string, number>;
  /** Own messages: 1 tick sent · 2 delivered to everyone · 3 seen by everyone. */
  status?: TickStatus;
  /** Sender id (others' messages) → that member's name colour and avatar. */
  colorKey: string;
  mentions: string[];
  /** Someone @mentioned you in this message. */
  mentionsMe: boolean;
  highlight: string;
  flash: boolean;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onJumpTo: (id: string) => void;
  onDelete: () => void;
  onInfo?: () => void;
}) {
  const [picker, setPicker] = useState<"quick" | "full" | null>(null);
  const [sheet, setSheet] = useState(false);
  const [burst, setBurst] = useState(0);
  const [copied, setCopied] = useState(false);
  const reactionEntries = Object.entries(reactions ?? {});
  const jumbo = !reply && isJumboEmoji(text);
  const onAccent = self && !jumbo;

  // Swipe right to reply (touch). The reply arrow fades in as you pull.
  const dragX = useMotionValue(0);
  const arrowOpacity = useTransform(dragX, [0, 60], [0, 1]);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [touch] = useState(isTouch);

  const react = (emoji: string) => {
    onReact(emoji);
    setPicker(null);
    setSheet(false);
  };
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
    setSheet(false);
  };

  const actions = [
    { label: "Reply", icon: Reply, run: () => { onReply(); setSheet(false); } },
    ...(onInfo ? [{ label: "Info", icon: Info, run: () => { onInfo(); setSheet(false); } }] : []),
    { label: copied ? "Copied" : "Copy", icon: copied ? Check : Copy, run: copy },
    { label: "Delete for me", icon: Trash2, run: () => { onDelete(); setSheet(false); }, danger: true },
  ];
  const groupOther = showAuthor && !self;

  return (
    <motion.div
      data-msg={id}
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRING}
      style={{ transformOrigin: self ? "bottom right" : "bottom left" }}
      onMouseLeave={() => setPicker(null)}
      className={cn(
        "group relative flex flex-col rounded-2xl transition-colors duration-700",
        self ? "items-end" : "items-start",
        continued ? "mt-0.5" : "mt-4 first:mt-0",
        flash && "bg-accent-soft",
      )}
    >
      {!continued && groupOther && (
        <span className={cn("mb-1 pl-12 pr-3 text-xs font-semibold", memberClass(colorKey))}>{authorName}</span>
      )}

      {touch && (
        <motion.span
          style={{ opacity: arrowOpacity }}
          className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 text-accent-primary"
          aria-hidden
        >
          <Reply size={18} />
        </motion.span>
      )}

      <motion.div
        drag={touch ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.45 }}
        dragSnapToOrigin
        style={{ x: dragX }}
        onDragEnd={(_, info) => {
          if (info.offset.x > 60) onReply();
        }}
        onPointerDown={() => {
          if (!touch) return;
          pressTimer.current = setTimeout(() => setSheet(true), 450);
        }}
        onPointerUp={() => pressTimer.current && clearTimeout(pressTimer.current)}
        onPointerCancel={() => pressTimer.current && clearTimeout(pressTimer.current)}
        onDragStart={() => pressTimer.current && clearTimeout(pressTimer.current)}
        className={cn("relative flex max-w-[85%] md:max-w-md", groupOther ? "items-end gap-2" : "items-center")}
      >
        {groupOther && (
          // Group: the sender's avatar sits beside the last bubble of their run.
          <span
            aria-hidden
            className={cn(
              "grid h-7 w-7 flex-shrink-0 place-items-center rounded-full text-xs font-semibold",
              lastInRun ? memberClass(colorKey) : "invisible",
            )}
          >
            {authorName[0]?.toUpperCase()}
          </span>
        )}
        <div
          onDoubleClick={() => {
            onReact("❤️");
            setBurst((b) => b + 1);
          }}
          onContextMenu={(e) => {
            if (!touch) return;
            e.preventDefault();
          }}
          title={timeLabel(ts)}
          className={cn(
            "relative min-w-0 select-text",
            jumbo
              ? "px-1 text-5xl leading-tight"
              : cn(
                  "whitespace-pre-wrap break-words rounded-[1.25rem] px-3.5 py-2 text-[15px] leading-snug",
                  self ? "bg-accent-primary text-on-accent" : "bg-text-parchment/10 text-text-parchment",
                  mentionsMe && "ring-1 ring-inset ring-accent-primary/60",
                  lastInRun && (self ? "rounded-br-md" : "rounded-bl-md"),
                ),
          )}
        >
          {reply && (
            <button
              onClick={() => onJumpTo(reply.id)}
              className={cn(
                "mb-1.5 block w-full min-w-[8rem] rounded-xl px-2.5 py-1.5 text-left text-[13px] leading-snug transition-opacity hover:opacity-80",
                self ? "bg-black/10" : "bg-background-tertiary",
              )}
            >
              <span className={cn("block text-xs font-semibold", self ? "text-on-accent" : "text-accent-primary")}>
                {reply.author}
              </span>
              <span className="line-clamp-2 opacity-80">{reply.snippet}</span>
            </button>
          )}
          {jumbo ? text : <RichText text={text} query={highlight} onAccent={onAccent} mentions={mentions} />}
          {!jumbo && <BubbleMeta ts={ts} status={status} onInfo={onInfo} />}
          {burnIn !== null && <BurnTimer id={id} seconds={burnIn} onAccent={onAccent} />}
          {burst > 0 && (
            <motion.span
              key={burst}
              aria-hidden
              initial={{ opacity: 1, scale: 0.4, y: 0 }}
              animate={{ opacity: 0, scale: 1.8, y: -24 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 text-2xl"
            >
              ❤️
            </motion.span>
          )}
        </div>

        {/* Desktop hover toolbar: react · reply · copy · delete */}
        {!touch && (
          <div
            className={cn(
              "absolute top-1/2 z-10 -translate-y-1/2",
              self ? "right-full mr-1.5" : "left-full ml-1.5",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-0.5 glass rounded-full p-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100",
                picker && "opacity-100",
              )}
            >
              <ToolbarButton label="React" onClick={() => setPicker((p) => (p ? null : "quick"))}>
                <SmilePlus size={15} />
              </ToolbarButton>
              {actions.map(({ label, icon: Icon, run, danger }) => (
                <ToolbarButton key={label} label={label} onClick={run} danger={danger}>
                  <Icon size={15} />
                </ToolbarButton>
              ))}
            </div>
            {picker === "quick" && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={SPRING}
                className={cn(
                  "absolute bottom-full z-20 mb-1 flex items-center gap-0.5 glass rounded-full px-1.5 py-1",
                  self ? "right-0" : "left-0",
                )}
              >
                <ReactionRow onPick={react} onMore={() => setPicker("full")} />
              </motion.div>
            )}
            {picker === "full" && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "absolute bottom-full z-20 mb-1 w-80 max-w-[80vw] overflow-hidden glass rounded-2xl",
                  self ? "right-0" : "left-0",
                )}
              >
                <EmojiGrid onPick={react} autoFocus />
              </motion.div>
            )}
          </div>
        )}
      </motion.div>

      {jumbo && (
        <div className={cn("px-1 text-text-stone", self && "self-end")}>
          <BubbleMeta ts={ts} status={status} onInfo={onInfo} />
        </div>
      )}
      {reactionEntries.length > 0 && (
        <div className={cn("mt-1 flex items-center gap-2 px-1", self && "flex-row-reverse")}>
          {reactionEntries.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {reactionEntries.map(([emoji, count]) => (
                <motion.button
                  key={emoji}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={SPRING}
                  onClick={() => onReact(emoji)}
                  title={`React ${emoji}`}
                  className="flex items-center gap-1 rounded-full border border-border-ash bg-background-tertiary px-2 py-0.5 text-sm transition-colors hover:border-accent-primary"
                >
                  {emoji}
                  {count > 1 && (
                    <motion.span
                      key={count}
                      initial={{ y: -4, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="text-[11px] tabular-nums text-text-bone"
                    >
                      {count}
                    </motion.span>
                  )}
                </motion.button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Touch overlays render in a portal so later messages can never paint over them. */}
      {typeof document !== "undefined" &&
        createPortal(
          <>
      {/* Touch: long-press sheet with reactions + actions (WhatsApp / iMessage style). */}
          <AnimatePresence>
            {sheet && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSheet(false)}
                  className="fixed inset-0 z-[90] scrim fade-in"
                />
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={SPRING}
                  className="glass glass-thick fixed inset-x-0 bottom-0 z-[91] rounded-t-[28px] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
                >
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-ash" />
                  <p className="mb-3 line-clamp-2 px-1 text-sm text-text-bone">{text}</p>
                  <div className="mb-3 flex justify-between rounded-full bg-background-tertiary px-2 py-1.5">
                    <ReactionRow onPick={react} onMore={() => { setSheet(false); setPicker("full"); }} big />
                  </div>
                  <div className="overflow-hidden rounded-2xl bg-background-tertiary">
                    {actions.map(({ label, icon: Icon, run, danger }) => (
                      <button
                        key={label}
                        onClick={run}
                        className={cn(
                          "flex w-full items-center justify-between border-b border-border-ash px-4 py-3.5 text-[15px] last:border-0 active:bg-background-secondary",
                          danger ? "text-accent-terracotta" : "text-text-parchment",
                        )}
                      >
                        {label} <Icon size={18} />
                      </button>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
    
          {touch && picker === "full" && (
            <>
              <div className="fixed inset-0 z-[90] scrim fade-in" onClick={() => setPicker(null)} />
              <div className="glass glass-thick fixed inset-x-3 bottom-3 z-[91] overflow-hidden rounded-[24px]">
                <EmojiGrid onPick={react} />
              </div>
            </>
          )}
          </>,
          document.body,
        )}
    </motion.div>
  );
}

type BubbleProps = Parameters<typeof BubbleView>[0];

type TickStatus = "sent" | "delivered" | "read";

/** Sent → delivered to every member → seen by every member (WhatsApp rules). */
function tickStatus(m: LiveMessage, rosterIds: string[]): TickStatus {
  const r = m.receipts ?? {};
  const ids = Array.from(new Set([...rosterIds, ...Object.keys(r)]));
  if (ids.length === 0) return "sent";
  if (ids.every((id) => r[id]?.status === "read")) return "read";
  if (ids.every((id) => r[id])) return "delivered";
  return "sent";
}

/** One, two or three overlapping ticks. */
function Ticks({ status }: { status: TickStatus }) {
  const n = status === "sent" ? 1 : status === "delivered" ? 2 : 3;
  const step = 4.2;
  const w = 9.5 + (n - 1) * step;
  return (
    <svg
      viewBox={`0 0 ${w} 10`}
      width={w * 1.35}
      height={13.5}
      role="img"
      aria-label={status === "sent" ? "Sent" : status === "delivered" ? "Delivered" : "Seen"}
      className={status === "read" ? "opacity-100" : "opacity-60"}
    >
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={`M${0.8 + i * step} 5.4 L${3.3 + i * step} 8 L${8.7 + i * step} 1.8`}
          fill="none"
          stroke="currentColor"
          strokeWidth={status === "read" ? 1.6 : 1.35}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

/** Time + ticks tucked into the bubble's bottom-right corner, like WhatsApp. */
function BubbleMeta({ ts, status, onInfo }: { ts: number; status?: TickStatus; onInfo?: () => void }) {
  return (
    <span className="float-right -mb-0.5 ml-3 mt-1.5 inline-flex select-none items-center gap-1 text-[11px] leading-none tabular-nums opacity-75">
      {timeLabel(ts)}
      {status &&
        (onInfo ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onInfo();
            }}
            className="-m-1 grid place-items-center p-1"
            aria-label="Message info"
            title="Message info"
          >
            <Ticks status={status} />
          </button>
        ) : (
          <Ticks status={status} />
        ))}
    </span>
  );
}

// Six readable name colours (light/dark tuned in globals.css), stable per member.
function memberClass(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return `member-${h % 6}`;
}

function mentionedMe(text: string, myName: string) {
  return !!myName && text.toLowerCase().includes(`@${myName.toLowerCase()}`);
}

/** "Message info": who has seen / received your message, and when (per member in groups). */
function MessageInfo({
  message,
  roster,
  isGroup,
  onClose,
}: {
  message: LiveMessage | null;
  roster: { id: string; name: string }[];
  isGroup: boolean;
  onClose: () => void;
}) {
  // Esc closes this sheet only — never the Vault's panic exit underneath.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!message || typeof document === "undefined") return null;

  const r = message.receipts ?? {};
  const names = new Map(roster.map((m) => [m.id, m.name]));
  for (const id of Object.keys(r)) if (!names.has(id)) names.set(id, `Contact ${id.slice(0, 4)}`);
  const people = Array.from(names, ([id, name]) => ({ id, name, rec: r[id] }));
  const read = people.filter((p) => p.rec?.status === "read").sort((a, b) => a.rec!.at - b.rec!.at);
  const delivered = people.filter((p) => p.rec?.status === "delivered").sort((a, b) => a.rec!.at - b.rec!.at);
  const waiting = people.filter((p) => !p.rec);
  const when = (at: number) => {
    return dayKey(at) === dayKey(Date.now()) ? timeLabel(at) : `${dayLabel(at)}, ${timeLabel(at)}`;
  };

  const Section = ({ title, ticks, rows, empty }: { title: string; ticks: TickStatus; rows: typeof people; empty: string }) => (
    <section className="mt-4">
      <h3 className="mb-1.5 flex items-center gap-2 px-1 text-xs font-medium text-text-stone">
        <span className="text-accent-primary"><Ticks status={ticks} /></span>
        {title}
        {isGroup && rows.length > 0 && <span className="tabular-nums">· {rows.length}</span>}
      </h3>
      {rows.length === 0 ? (
        <p className="px-1 text-sm text-text-stone">{empty}</p>
      ) : (
        <ul className="divide-y divide-border-ash overflow-hidden rounded-2xl bg-background-tertiary">
          {rows.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className={cn("grid h-8 w-8 flex-shrink-0 place-items-center rounded-full text-xs font-semibold", memberClass(p.id))}>
                {p.name[0]?.toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-text-parchment">{p.name}</span>
              {p.rec && <span className="text-xs tabular-nums text-text-stone">{when(p.rec.at)}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return createPortal(
    <div className="fixed inset-0 z-[95] grid place-items-end p-3 sm:place-items-center" onClick={onClose}>
      <div className="scrim fade-in absolute inset-0" />
      <motion.div
        role="dialog"
        aria-label="Message info"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING}
        onClick={(e) => e.stopPropagation()}
        className="glass glass-thick relative max-h-[80vh] w-full max-w-sm overflow-y-auto rounded-[28px] p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-text-parchment">Message info</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full text-text-bone hover:bg-background-tertiary">
            <X size={16} />
          </button>
        </div>
        <p className="mt-3 line-clamp-3 rounded-2xl bg-accent-primary px-3.5 py-2 text-[15px] text-on-accent">
          {parseMessage(message.body).text}
        </p>
        <p className="mt-1.5 px-1 text-right text-xs tabular-nums text-text-stone">Sent {when(message.ts)}</p>
        <Section title={isGroup ? "Seen by" : "Seen"} ticks="read" rows={read} empty={isGroup ? "Nobody yet" : "Not yet"} />
        <Section title={isGroup ? "Delivered to" : "Delivered"} ticks="delivered" rows={delivered} empty={read.length ? "Everyone who received it has seen it" : "Not yet"} />
        {waiting.length > 0 && <Section title="Waiting" ticks="sent" rows={waiting} empty="" />}
      </motion.div>
    </div>,
    document.body,
  );
}

/**
 * Bubbles only re-render when their own data changes. The Vault view subscribes
 * to the whole store, so before this every typing ping or presence update
 * re-rendered (and re-parsed) every message. Callback props are ignored on
 * purpose: they only close over this message's id and stable store actions.
 */
const Bubble = memo(BubbleView, (a: BubbleProps, b: BubbleProps) =>
  a.id === b.id &&
  a.text === b.text &&
  a.self === b.self &&
  a.authorName === b.authorName &&
  a.showAuthor === b.showAuthor &&
  a.ts === b.ts &&
  a.burnIn === b.burnIn &&
  a.continued === b.continued &&
  a.lastInRun === b.lastInRun &&
  a.reactions === b.reactions &&
  a.status === b.status &&
  a.colorKey === b.colorKey &&
  a.mentionsMe === b.mentionsMe &&
  a.mentions.join("\u0001") === b.mentions.join("\u0001") &&
  !!a.onInfo === !!b.onInfo &&
  a.highlight === b.highlight &&
  a.flash === b.flash &&
  a.reply?.id === b.reply?.id &&
  a.reply?.snippet === b.reply?.snippet &&
  a.reply?.author === b.reply?.author,
);

function ToolbarButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-full text-text-bone transition-colors hover:bg-background-tertiary",
        danger ? "hover:text-accent-terracotta" : "hover:text-accent-primary",
      )}
    >
      {children}
    </button>
  );
}

function ReactionRow({ onPick, onMore, big }: { onPick: (e: string) => void; onMore: () => void; big?: boolean }) {
  return (
    <>
      {REACTIONS.map((emoji, i) => (
        <motion.button
          key={emoji}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.02 }}
          onClick={() => onPick(emoji)}
          className={cn(
            "grid place-items-center rounded-full transition-transform hover:-translate-y-0.5 hover:scale-125",
            big ? "h-10 w-10 text-2xl" : "h-8 w-8 text-xl",
          )}
        >
          {emoji}
        </motion.button>
      ))}
      <button
        onClick={onMore}
        aria-label="More reactions"
        className={cn(
          "grid place-items-center rounded-full text-text-bone transition-colors hover:bg-background-tertiary hover:text-accent-primary",
          big ? "h-10 w-10" : "h-8 w-8",
        )}
      >
        <Plus size={16} />
      </button>
    </>
  );
}

function BurnTimer({ id, seconds, onAccent }: { id: string; seconds: number; onAccent: boolean }) {
  const expireMessage = useVaultStore((st) => st.expireMessage);
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) {
      expireMessage(id);
      return;
    }
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [left, id, expireMessage]);

  return (
    <span
      className={cn(
        "mt-1 flex items-center gap-1 text-[11px] tabular-nums",
        onAccent ? "text-on-accent/80" : "text-accent-primary",
      )}
    >
      <Flame size={11} /> gone in {left}s
    </span>
  );
}
