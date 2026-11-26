"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";

// Real keys render as keycaps; pointer gestures are plain text.
const SHORTCUTS: { action: string; keys?: string[]; gesture?: string }[] = [
  { action: "Send / confirm", keys: ["Enter"] },
  { action: "New line", keys: ["Shift", "Enter"] },
  { action: "Close a dialog", keys: ["Esc"] },
  { action: "New calendar event", gesture: "Double-click a day" },
  { action: "Move a task", gesture: "Drag its card to another column" },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Where is my data stored?",
    a: "By default, notes, tasks, calendar, habits and focus history live in your browser's local storage on this device. You can also turn on encrypted cloud sync in Settings. Either way you can export or erase everything from Settings.",
  },
  {
    q: "Is the workspace synced across devices?",
    a: "Yes, if you enable it. Settings → Encrypted cloud sync lets you sign in with an email + passphrase. Your data is encrypted in the browser before it's uploaded, so the server only ever stores ciphertext it cannot read. Sign in with the same email + passphrase on another device to sync.",
  },
  {
    q: "What if I forget my sync passphrase?",
    a: "There is no reset, by design. The passphrase derives the encryption key and is never sent anywhere, so if you lose it the encrypted data cannot be recovered. Keep it somewhere safe.",
  },
  {
    q: "How do I keep my focus streak?",
    a: "Complete a Deep Work session on the Focus screen each day. Finished sessions are logged automatically and feed the Dashboard chart.",
  },
  {
    q: "Something looks off after an update.",
    a: "Try a hard refresh. If a screen won't load, Settings → Erase all data resets the workspace to a clean state (this cannot be undone).",
  },
];

export function Support() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="custom-scrollbar mx-auto h-full max-w-7xl overflow-y-auto px-4 py-6 *:max-w-3xl md:px-12 md:py-10">
      <h1 className="font-display text-[34px] font-semibold leading-tight tracking-[-0.02em] text-text-parchment md:text-[40px]">
        Support
      </h1>

      {/* Shortcuts */}
      <h2 className="mb-2 mt-6 px-4 text-[13px] font-medium text-text-stone">Shortcuts</h2>
      <ul className="divide-y divide-border-ash overflow-hidden sheet">
        {SHORTCUTS.map(({ action, keys, gesture }) => (
          <li key={action} className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-[15px] text-text-parchment">{action}</span>
            {keys ? (
              <span className="flex gap-1">
                {keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-[1.75rem] rounded-md bg-background-tertiary px-1.5 py-0.5 text-center font-mono text-xs text-text-parchment shadow-[inset_0_-1px_0_rgb(var(--hairline)/0.2)]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            ) : (
              <span className="text-right text-sm text-text-stone">{gesture}</span>
            )}
          </li>
        ))}
      </ul>

      {/* FAQ */}
      <h2 className="mb-2 mt-8 px-4 text-[13px] font-medium text-text-stone">Frequently asked</h2>
      <ul className="divide-y divide-border-ash overflow-hidden sheet">
        {FAQ.map((item, i) => (
          <li key={i}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
              className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-background-tertiary"
            >
              <span className="text-[15px] font-medium text-text-parchment">{item.q}</span>
              <ChevronDown
                size={18}
                className={cn("flex-shrink-0 text-text-stone transition-transform duration-300", open === i && "rotate-180")}
              />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <p className="px-4 pb-4 text-sm leading-relaxed text-text-bone">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
    </div>
  );
}
