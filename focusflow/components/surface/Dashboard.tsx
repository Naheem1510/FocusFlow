"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, Check, ChevronRight, Play } from "lucide-react";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { useAppStore } from "@/store/useAppStore";
import { useTasksStore, type Priority } from "@/store/useTasksStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useHabitsStore, streakOf, weeklyCount } from "@/store/useHabitsStore";
import { useCalendarStore } from "@/store/useCalendarStore";
import { useFocusStore, weeklyMinutes, minutesToday } from "@/store/useFocusStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import {
  MONTH_NAMES,
  daysInMonth,
  mondayIndex,
  toISODate,
  todayISO,
  weekDays,
  relativeTime,
} from "@/lib/date";
import { htmlToText } from "@/lib/text";
import { cn } from "@/lib/cn";


const PRIORITY_DOT: Record<Priority, string> = {
  high: "bg-accent-terracotta",
  med: "bg-accent-ochre",
  low: "bg-accent-sage",
};

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("sheet p-6", className)}>
      {children}
    </section>
  );
}

export function Dashboard() {
  const setScreen = useAppStore((s) => s.setScreen);
  const { tasks, moveTask, createTask } = useTasksStore();
  const { notes, setActive } = useNotesStore();
  const profileName = useSettingsStore((s) => s.profileName);

  const focusTasks = tasks.filter((t) => t.column !== "done").slice(0, 4);
  const recentNotes = [...notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 2);

  const today = todayISO();
  const openCount = tasks.filter((t) => t.column !== "done").length;
  const calEvents = useCalendarStore((s) => s.events);
  const eventsToday = calEvents.filter((e) => e.date === today).length;
  const summary =
    openCount === 0 && eventsToday === 0
      ? "Clear schedule. A good day to start something."
      : [
          openCount ? `${openCount} open task${openCount === 1 ? "" : "s"}` : null,
          eventsToday ? `${eventsToday} event${eventsToday === 1 ? "" : "s"} today` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-12 md:py-10">
      <div className="mb-8 flex flex-col gap-5 pt-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-text-parchment md:text-[52px]">
            {greeting}, {profileName || "there"}
          </h1>
          <p className="mt-2 text-[15px] text-text-bone md:text-lg">
            {new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}
            <span className="mx-2 text-text-stone">·</span>
            {summary}
          </p>
        </div>
        <GlobalSearch />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold tracking-tight text-text-parchment">Up next</h2>
              <button onClick={() => setScreen("tasks")} className="flex items-center gap-1 text-xs text-text-bone hover:text-accent-primary">
                All tasks <ChevronRight size={13} />
              </button>
            </div>
            <ul>
              {focusTasks.length === 0 && (
                <li className="py-6 text-center text-sm text-text-stone">
                  Nothing on your list. Enjoy it, or add something below.
                </li>
              )}
              <AnimatePresence initial={false}>
              {focusTasks.map((task, i) => (
                <motion.li
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 24, transition: { duration: 0.25 } }}
                  className={cn(
                    "group flex items-start gap-3 py-3.5",
                    i < focusTasks.length - 1 && "border-b border-b-border-ash",
                  )}
                >
                  <button
                    onClick={() => moveTask(task.id, "done")}
                    title="Mark complete"
                    aria-label={`Mark "${task.title}" complete`}
                    className="mt-0.5 grid h-[22px] w-[22px] flex-shrink-0 place-items-center rounded-full border-[1.5px] border-text-stone text-transparent transition-colors hover:border-accent-sage hover:bg-accent-sage hover:text-on-accent"
                  >
                    <Check size={13} strokeWidth={3} />
                  </button>
                  <div className="flex-1 cursor-pointer" onClick={() => setScreen("tasks")}>
                    <div className="flex items-center gap-2">
                      <span className={cn("h-2 w-2 rounded-full", PRIORITY_DOT[task.priority])} />
                      <p className="text-text-parchment transition-colors group-hover:text-accent-primary">{task.title}</p>
                    </div>
                    <p className="mt-1 text-xs text-text-bone">
                      {task.project}
                      {task.due ? ` • ${task.due}` : ""}
                    </p>
                  </div>
                </motion.li>
              ))}
              </AnimatePresence>
            </ul>
            <button
              onClick={() => createTask({ title: "New task", column: "todo" })}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-background-tertiary py-2.5 text-sm font-medium text-text-parchment transition-colors hover:bg-background-tertiary/80"
            >
              <Plus size={18} strokeWidth={1.75} /> Add a task
            </button>
          </Card>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold tracking-tight text-text-parchment">Recent notes</h2>
              <button onClick={() => setScreen("notes")} className="flex items-center gap-1 text-xs text-text-bone hover:text-accent-primary">
                All notes <ChevronRight size={13} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {recentNotes.length === 0 && (
                <p className="text-xs text-text-stone">No notes yet</p>
              )}
              {recentNotes.map((n) => (
                <div
                  key={n.id}
                  onClick={() => {
                    setActive(n.id);
                    setScreen("notes");
                  }}
                  className="cursor-pointer sheet p-5 transition-[border-color,box-shadow] hover:border-accent-primary/40 hover:shadow-xl"
                >
                  <h3 className="mb-1.5 text-sm font-semibold text-text-parchment">{n.title || "Untitled note"}</h3>
                  <p className="line-clamp-3 text-sm leading-relaxed text-text-bone">{htmlToText(n.body) || "No additional text"}</p>
                  <p className="mt-3 text-xs text-text-stone">{relativeTime(n.updatedAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-5">
          <div className="grid grid-cols-2 gap-4">
            <MiniCalendar />
            <HabitStreak />
          </div>
          <WeeklyGoals />
          <FocusHours />
        </div>
      </div>
    </div>
  );
}

function MiniCalendar() {
  const setScreen = useAppStore((s) => s.setScreen);
  const events = useCalendarStore((s) => s.events);
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const lead = mondayIndex(new Date(year, month, 1));
  const total = daysInMonth(year, month);
  const cells: (number | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ];
  const hasEvent = (day: number) => events.some((e) => e.date === toISODate(new Date(year, month, day)));

  return (
    <Card className="col-span-2 lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-xl font-semibold tracking-tight text-text-parchment">{MONTH_NAMES[month]}</h3>
        <button onClick={() => setScreen("calendar")} className="text-xs text-text-bone hover:text-accent-primary">
          Open
        </button>
      </div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs text-text-bone">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm text-text-parchment">
        {cells.map((day, i) => {
          if (day === null) return <div key={`b${i}`} />;
          const isToday = day === today.getDate();
          return (
            <button
              key={day}
              onClick={() => setScreen("calendar")}
              className={cn("relative rounded py-1", isToday && "border border-accent-primary bg-accent-soft font-semibold text-accent-primary")}
            >
              {day}
              {hasEvent(day) && <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-terracotta" />}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function HabitStreak() {
  const setScreen = useAppStore((s) => s.setScreen);
  const habits = useHabitsStore((s) => s.habits);
  const top = habits.length ? [...habits].sort((a, b) => streakOf(b) - streakOf(a))[0] : null;
  const week = weekDays();
  const today = todayISO();

  return (
    <Card className="col-span-2 flex cursor-pointer flex-col justify-center lg:col-span-2" >
      <button onClick={() => setScreen("habits")} className="text-left">
        <h3 className="mb-4 text-sm font-medium text-text-parchment">
          {top ? top.name : "Habits"}
        </h3>
        {top ? (
          <>
            <div className="flex items-center justify-between">
              {week.map((iso, i) => {
                const done = !!top.history[iso];
                return (
                  <div
                    key={iso}
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-full border text-[11px]",
                      done
                        ? "border-accent-sage bg-accent-sage/90 text-on-accent"
                        : iso === today
                          ? "border-border-ash bg-background-tertiary text-text-bone"
                          : "border-dashed border-border-ash text-text-stone",
                    )}
                  >
                    {done ? <Check size={14} strokeWidth={2.5} /> : ["M", "T", "W", "T", "F", "S", "S"][i]}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-center text-xs text-accent-sage">{streakOf(top)}-day streak</p>
          </>
        ) : (
          <p className="text-xs text-text-stone">No habits yet</p>
        )}
      </button>
    </Card>
  );
}

function WeeklyGoals() {
  const setScreen = useAppStore((s) => s.setScreen);
  const habits = useHabitsStore((s) => s.habits);
  const week = weekDays();
  const weekly = habits.filter((h) => (h.cadence ?? "daily") === "weekly");
  if (weekly.length === 0) return null;

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight text-text-parchment">Weekly goals</h2>
        <button
          onClick={() => setScreen("habits")}
          className="flex items-center gap-1 text-xs text-text-bone hover:text-accent-primary"
        >
          Habits <ChevronRight size={13} />
        </button>
      </div>
      <div className="space-y-4">
        {weekly.map((h) => {
          const count = weeklyCount(h, week);
          const target = h.target ?? 1;
          const met = count >= target;
          const pct = Math.min(100, Math.round((count / target) * 100));
          return (
            <div key={h.id}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm text-text-parchment">{h.name}</span>
                <span className={cn(" text-xs", met ? "text-accent-sage" : "text-text-bone")}>
                  {met ? "Goal met" : `${count}/${target} days`}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-background-tertiary">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className={cn("h-full rounded-full", met ? "bg-accent-sage" : "bg-accent-primary")}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function FocusHours() {
  const setScreen = useAppStore((s) => s.setScreen);
  const sessions = useFocusStore((s) => s.sessions);
  const week = weekDays();
  const perDay = weeklyMinutes(sessions, week); // minutes
  const max = Math.max(60, ...perDay); // at least 1h scale
  const todayMin = minutesToday(sessions);
  const weekTotal = perDay.reduce((a, b) => a + b, 0);

  return (
    <Card>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight text-text-parchment">Focus time</h2>
        <span className="text-xs text-text-bone">This week</span>
      </div>
      <div className="flex h-40 items-end justify-between gap-2 border-b border-border-ash pb-2">
        {perDay.map((m, i) => {
          const pct = Math.max(4, Math.round((m / max) * 100));
          const filled = m > 0;
          const isToday = week[i] === todayISO();
          return (
            <div key={i} className="group relative flex-1" style={{ height: "100%" }}>
              <div
                className={cn(
                  "absolute bottom-0 w-full overflow-hidden rounded-t transition-colors",
                  isToday && filled ? "bg-accent-primary" : filled ? "bg-text-parchment/25 group-hover:bg-text-parchment/40" : "bg-background-tertiary",
                )}
                style={{ height: `${pct}%` }}
              >
              </div>
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 tabular-nums text-[10px] text-accent-primary opacity-0 transition-opacity group-hover:opacity-100">
                {(m / 60).toFixed(1)}h
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between px-1 text-[11px] text-text-bone">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border-ash pt-4">
        <div>
          <p className="text-sm text-text-bone">{todayMin > 0 ? "Today" : "This week"}</p>
          <p className="font-display text-2xl font-medium text-accent-primary">
            {((todayMin > 0 ? todayMin : weekTotal) / 60).toFixed(1)}h
          </p>
        </div>
        <button
          onClick={() => setScreen("focus")}
          className="grid h-10 w-10 place-items-center rounded-full bg-accent-primary text-on-accent transition-colors hover:bg-accent-hover"
        >
          <Play size={18} strokeWidth={1.75} fill="currentColor" />
        </button>
      </div>
    </Card>
  );
}
