"use client";

import { useMemo, useState } from "react";
import { Search, FileText, CheckSquare, CalendarDays, Flame } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useTasksStore } from "@/store/useTasksStore";
import { useCalendarStore } from "@/store/useCalendarStore";
import { useHabitsStore } from "@/store/useHabitsStore";
import { htmlToText } from "@/lib/text";

type Result = {
  key: string;
  icon: typeof FileText;
  title: string;
  subtitle: string;
  onSelect: () => void;
};

const MAX_RESULTS = 8;

/**
 * Global search. Functions as a normal search box — but typing the
 * incantation "vault" and pressing Enter is Secret Entry #2.
 */
export function GlobalSearch() {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const enterVault = useAppStore((s) => s.enterVault);
  const setScreen = useAppStore((s) => s.setScreen);
  const notes = useNotesStore((s) => s.notes);
  const setActiveNote = useNotesStore((s) => s.setActive);
  const tasks = useTasksStore((s) => s.tasks);
  const events = useCalendarStore((s) => s.events);
  const habits = useHabitsStore((s) => s.habits);

  const query = value.trim().toLowerCase();

  const results = useMemo<Result[]>(() => {
    if (!query) return [];
    const out: Result[] = [];

    for (const n of notes) {
      const body = htmlToText(n.body);
      if (n.title.toLowerCase().includes(query) || body.toLowerCase().includes(query)) {
        out.push({
          key: `note-${n.id}`,
          icon: FileText,
          title: n.title || "Untitled",
          subtitle: n.folder,
          onSelect: () => {
            setActiveNote(n.id);
            setScreen("notes");
          },
        });
      }
    }

    for (const t of tasks) {
      if (t.title.toLowerCase().includes(query) || t.project.toLowerCase().includes(query)) {
        out.push({
          key: `task-${t.id}`,
          icon: CheckSquare,
          title: t.title,
          subtitle: t.project,
          onSelect: () => setScreen("tasks"),
        });
      }
    }

    for (const e of events) {
      if (e.title.toLowerCase().includes(query)) {
        out.push({
          key: `event-${e.id}`,
          icon: CalendarDays,
          title: e.title,
          subtitle: e.date,
          onSelect: () => setScreen("calendar"),
        });
      }
    }

    for (const h of habits) {
      if (h.name.toLowerCase().includes(query)) {
        out.push({
          key: `habit-${h.id}`,
          icon: Flame,
          title: h.name,
          subtitle: "Habit",
          onSelect: () => setScreen("habits"),
        });
      }
    }

    return out.slice(0, MAX_RESULTS);
  }, [query, notes, tasks, events, habits, setActiveNote, setScreen]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (query === "vault") {
        e.preventDefault();
        setValue("");
        enterVault();
        return;
      }
      if (results[0]) {
        e.preventDefault();
        results[0].onSelect();
        setValue("");
      }
    } else if (e.key === "Escape") {
      setValue("");
      (e.target as HTMLInputElement).blur();
    }
  };

  const showDropdown = focused && query.length > 0 && query !== "vault";

  return (
    <div className="relative w-full max-w-sm">
      <Search
        size={18}
        strokeWidth={1.75}
        className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-text-stone"
      />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 120)}
        placeholder="Search"
        className="glass glass-static w-full rounded-full py-2.5 pl-10 pr-4 text-[15px] text-text-parchment placeholder:text-text-stone outline-none transition-shadow focus:ring-2 focus:ring-accent-primary/50 focus-visible:outline-none"
      />
      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            style={{ transformOrigin: "top center" }}
            className="absolute left-0 right-0 top-full z-20 mt-2 max-h-80 overflow-y-auto glass rounded-2xl p-1"
          >
            {results.length === 0 ? (
              <p className="px-3 py-3 text-sm text-text-bone">No matches for &ldquo;{value.trim()}&rdquo;</p>
            ) : (
              results.map(({ key, icon: Icon, title, subtitle, onSelect }) => (
                <button
                  key={key}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSelect();
                    setValue("");
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-text-parchment transition-colors hover:bg-background-tertiary"
                >
                  <Icon size={16} strokeWidth={1.75} className="shrink-0 text-accent-primary" />
                  <span className="min-w-0 flex-1 truncate">{title}</span>
                  <span className="shrink-0 text-[11px] text-text-stone">
                    {subtitle}
                  </span>
                </button>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
