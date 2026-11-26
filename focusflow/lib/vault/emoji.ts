// Emoji data for the Vault composer: shortcode autocomplete (`:fire`) and picker search.
// Kept in-memory only — nothing here (including "recent") ever touches storage.

export const SHORTCODES: [string, string][] = [
  ["smile", "😄"], ["grin", "😁"], ["joy", "😂"], ["rofl", "🤣"], ["sweat_smile", "😅"],
  ["slight_smile", "🙂"], ["wink", "😉"], ["blush", "😊"], ["innocent", "😇"], ["heart_eyes", "😍"],
  ["star_struck", "🤩"], ["kiss", "😘"], ["yum", "😋"], ["tongue", "😛"], ["zany", "🤪"],
  ["hug", "🤗"], ["shush", "🤫"], ["thinking", "🤔"], ["neutral", "😐"], ["eyeroll", "🙄"],
  ["smirk", "😏"], ["grimace", "😬"], ["relieved", "😌"], ["sleepy", "😴"], ["sick", "🤢"],
  ["hot", "🥵"], ["cold", "🥶"], ["dizzy_face", "😵‍💫"], ["mindblown", "🤯"], ["cowboy", "🤠"],
  ["party", "🥳"], ["cool", "😎"], ["nerd", "🤓"], ["confused", "😕"], ["worried", "😟"],
  ["pleading", "🥺"], ["cry", "😢"], ["sob", "😭"], ["scream", "😱"], ["angry", "😠"],
  ["rage", "😡"], ["skull", "💀"], ["clown", "🤡"], ["ghost", "👻"], ["alien", "👽"],
  ["robot", "🤖"], ["poop", "💩"], ["see_no_evil", "🙈"], ["salute", "🫡"], ["melt", "🫠"],
  ["wave", "👋"], ["ok", "👌"], ["pinch", "🤌"], ["peace", "✌️"], ["fingers_crossed", "🤞"],
  ["love_you", "🤟"], ["call_me", "🤙"], ["point_up", "☝️"], ["thumbsup", "👍"], ["+1", "👍"],
  ["thumbsdown", "👎"], ["-1", "👎"], ["fist", "✊"], ["punch", "👊"], ["clap", "👏"],
  ["raised_hands", "🙌"], ["heart_hands", "🫶"], ["handshake", "🤝"], ["pray", "🙏"], ["muscle", "💪"],
  ["eyes", "👀"], ["brain", "🧠"], ["heart", "❤️"], ["orange_heart", "🧡"], ["yellow_heart", "💛"],
  ["green_heart", "💚"], ["blue_heart", "💙"], ["purple_heart", "💜"], ["black_heart", "🖤"], ["white_heart", "🤍"],
  ["broken_heart", "💔"], ["heart_fire", "❤️‍🔥"], ["sparkling_heart", "💖"], ["100", "💯"], ["fire", "🔥"],
  ["sparkles", "✨"], ["star", "⭐"], ["glowing_star", "🌟"], ["boom", "💥"], ["zzz", "💤"],
  ["tada", "🎉"], ["confetti", "🎊"], ["balloon", "🎈"], ["gift", "🎁"], ["trophy", "🏆"],
  ["medal", "🥇"], ["crown", "👑"], ["gem", "💎"], ["rocket", "🚀"], ["rainbow", "🌈"],
  ["sun", "☀️"], ["moon", "🌙"], ["cloud", "☁️"], ["zap", "⚡"], ["snowflake", "❄️"],
  ["coffee", "☕"], ["tea", "🍵"], ["beer", "🍺"], ["beers", "🍻"], ["wine", "🍷"],
  ["pizza", "🍕"], ["burger", "🍔"], ["fries", "🍟"], ["taco", "🌮"], ["cake", "🍰"],
  ["cookie", "🍪"], ["popcorn", "🍿"], ["avocado", "🥑"], ["dog", "🐶"], ["cat", "🐱"],
  ["fox", "🦊"], ["panda", "🐼"], ["unicorn", "🦄"], ["butterfly", "🦋"], ["plant", "🌱"],
  ["flower", "🌸"], ["rose", "🌹"], ["lock", "🔒"], ["key", "🔑"], ["shield", "🛡️"],
  ["bulb", "💡"], ["pin", "📌"], ["phone", "📱"], ["laptop", "💻"], ["camera", "📷"],
  ["money", "💸"], ["clock", "⏰"], ["hourglass", "⏳"], ["calendar", "📅"], ["memo", "📝"],
  ["check", "✅"], ["x", "❌"], ["warning", "⚠️"], ["question", "❓"], ["exclamation", "❗"],
  ["speech", "💬"], ["thought", "💭"], ["music", "🎶"], ["game", "🎮"], ["soccer", "⚽"],
  ["basketball", "🏀"], ["car", "🚗"], ["plane", "✈️"], ["house", "🏠"], ["globe", "🌍"],
];

export const EMOJI_GROUPS: { label: string; icon: string; emoji: string[] }[] = [
  {
    label: "Smileys",
    icon: "😀",
    emoji: ["😀", "😄", "😁", "😂", "🤣", "😅", "🙂", "😉", "😊", "😇", "😍", "🤩", "😘", "😋", "😛", "🤪", "🤗", "🤫", "🤔", "😐", "🙄", "😏", "😬", "😌", "😴", "🥳", "😎", "🤓", "🥺", "😢", "😭", "😱", "😠", "😡", "🤯", "🫠", "🫡", "💀", "🤡", "👻"],
  },
  {
    label: "Gestures",
    icon: "👋",
    emoji: ["👋", "👍", "👎", "👌", "🤌", "✌️", "🤞", "🤟", "🤙", "☝️", "✊", "👊", "👏", "🙌", "🫶", "🤝", "🙏", "💪", "👀", "🧠"],
  },
  {
    label: "Hearts",
    icon: "❤️",
    emoji: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "❤️‍🔥", "💖", "💯", "🔥", "✨", "⭐", "🌟", "💥", "🎉", "🎊", "🏆"],
  },
  {
    label: "Food & fun",
    icon: "🍕",
    emoji: ["☕", "🍵", "🍺", "🍻", "🍷", "🍕", "🍔", "🍟", "🌮", "🍰", "🍪", "🍿", "🥑", "🎁", "🎈", "🎶", "🎮", "⚽", "🏀", "🚀"],
  },
  {
    label: "Nature",
    icon: "🌸",
    emoji: ["🐶", "🐱", "🦊", "🐼", "🦄", "🦋", "🌱", "🌸", "🌹", "🌈", "☀️", "🌙", "☁️", "⚡", "❄️", "🌍"],
  },
  {
    label: "Objects",
    icon: "💡",
    emoji: ["🔒", "🔑", "🛡️", "💡", "📌", "📱", "💻", "📷", "💸", "⏰", "⏳", "📅", "📝", "✅", "❌", "⚠️", "❓", "❗", "💬", "💭"],
  },
];

/** Shortcodes whose name starts with (then contains) the query, best matches first. */
export function searchShortcodes(query: string, limit = 6): [string, string][] {
  const q = query.toLowerCase();
  if (!q) return [];
  const starts = SHORTCODES.filter(([n]) => n.startsWith(q)).sort((a, b) => a[0].length - b[0].length);
  const contains = SHORTCODES.filter(([n]) => !n.startsWith(q) && n.includes(q));
  const seen = new Set<string>();
  return [...starts, ...contains]
    .filter(([, e]) => (seen.has(e) ? false : (seen.add(e), true)))
    .slice(0, limit);
}

/** Replace complete `:name:` tokens with their emoji (e.g. "nice :fire:" → "nice 🔥"). */
export function expandShortcodes(text: string): string {
  return text.replace(/:([a-z0-9_+-]+):/gi, (whole, name: string) => {
    const hit = SHORTCODES.find(([n]) => n === name.toLowerCase());
    return hit ? hit[1] : whole;
  });
}

// Session-only recents (module memory — cleared on refresh, like everything in the Vault).
let recent: string[] = [];
export function pushRecent(e: string) {
  recent = [e, ...recent.filter((x) => x !== e)].slice(0, 16);
}
export function getRecent() {
  return recent;
}
