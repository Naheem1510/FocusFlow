// Message helpers for the Vault UI: reply quoting, inline formatting, day labels.
//
// Replies ride inside the (encrypted) message text, so the wire protocol is
// unchanged. The id sits between two U+2064 (invisible) marks; older clients
// simply show the readable "> Name: snippet" line above the text.

const MARK = "⁤";
const REPLY_RE = new RegExp(`^${MARK}([^${MARK}]+)${MARK}> ([^\\n]*)\\n([\\s\\S]*)$`);

export interface ReplyRef {
  id: string;
  author: string;
  snippet: string;
}

export interface ParsedMessage {
  text: string;
  reply: ReplyRef | null;
}

export function snippetOf(text: string, max = 80): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

export function encodeReply(text: string, reply: ReplyRef): string {
  const author = reply.author.replace(/[:\n]/g, " ").trim() || "Someone";
  return `${MARK}${reply.id}${MARK}> ${author}: ${snippetOf(reply.snippet)}\n${text}`;
}

export function parseMessage(body: string): ParsedMessage {
  const m = body.match(REPLY_RE);
  if (!m) return { text: body, reply: null };
  const [, id, quote, text] = m;
  const cut = quote.indexOf(": ");
  return {
    text,
    reply: {
      id,
      author: cut > 0 ? quote.slice(0, cut) : "Someone",
      snippet: cut > 0 ? quote.slice(cut + 2) : quote,
    },
  };
}

// ─── Inline formatting (WhatsApp-style) ─────────────────────────────────────────

export type Segment =
  | { kind: "text" | "bold" | "italic" | "strike" | "code"; value: string }
  | { kind: "link"; value: string; href: string };

// `code` first so its contents are never re-formatted. Markers must hug the text
// and sit on word boundaries, so `snake_case` and `2 * 3 * 4` stay plain.
// (Built with `new RegExp` because the tsconfig target predates lookbehind.)
const wrap = (m: string) =>
  String.raw`(?<![\w${m}])${m}[^${m}\s](?:[^${m}\n]*[^${m}\s])?${m}(?![\w${m}])`;
const INLINE_RE = new RegExp(
  [
    String.raw`(` + "`" + String.raw`[^` + "`" + String.raw`\n]+` + "`" + `)`,
    `(${wrap(String.raw`\*`)})`,
    `(${wrap("_")})`,
    `(${wrap("~")})`,
    String.raw`(https?:\/\/[^\s<]+[^\s<.,!?;:)\]'"])`,
  ].join("|"),
  "g",
);

export function tokenize(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of Array.from(text.matchAll(INLINE_RE))) {
    const i = m.index ?? 0;
    if (i > last) out.push({ kind: "text", value: text.slice(last, i) });
    const [whole, code, bold, italic, strike, url] = m;
    if (code) out.push({ kind: "code", value: code.slice(1, -1) });
    else if (bold) out.push({ kind: "bold", value: bold.slice(1, -1) });
    else if (italic) out.push({ kind: "italic", value: italic.slice(1, -1) });
    else if (strike) out.push({ kind: "strike", value: strike.slice(1, -1) });
    else if (url) out.push({ kind: "link", value: url, href: url });
    last = i + whole.length;
  }
  if (last < text.length) out.push({ kind: "text", value: text.slice(last) });
  return out;
}

// ─── Day separators ─────────────────────────────────────────────────────────────

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function dayLabel(ts: number, now = Date.now()): string {
  const startOf = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const days = Math.round((startOf(now) - startOf(ts)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  const d = new Date(ts);
  if (days < 7) return d.toLocaleDateString([], { weekday: "long" });
  return d.toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: d.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
  });
}
