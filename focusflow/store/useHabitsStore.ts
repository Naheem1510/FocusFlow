import { create } from "zustand";
import { persist } from "zustand/middleware";
import { uid } from "@/lib/id";
import { todayISO, toISODate, weekDays } from "@/lib/date";

export type HabitIcon = "brain" | "dumbbell" | "book" | "droplets" | "sparkles";

/** "daily" = every day; "weekly" = hit a target number of days each week. */
export type HabitCadence = "daily" | "weekly";

export interface Habit {
  id: string;
  name: string;
  icon: HabitIcon;
  /** How the habit is measured. Older habits without this are treated as daily. */
  cadence: HabitCadence;
  /** For weekly habits: how many days per week counts as a win (1–7). */
  target: number;
  /** ISO day → completed. Sparse map. */
  history: Record<string, boolean>;
}

interface HabitsState {
  habits: Habit[];
  createHabit: (
    name: string,
    icon?: HabitIcon,
    cadence?: HabitCadence,
    target?: number,
  ) => void;
  deleteHabit: (id: string) => void;
  /** Reinserts a deleted habit — powers the Undo toast. */
  restoreHabit: (habit: Habit) => void;
  toggle: (id: string, iso: string) => void;
}

/** Days completed within a given Mon–Sun week. */
export function weeklyCount(habit: Habit, week: string[]): number {
  return week.filter((d) => habit.history[d]).length;
}

/** Consecutive weeks (back from now) that met the weekly target. The current,
 *  still-in-progress week never breaks the streak. */
export function weeklyStreak(habit: Habit): number {
  const target = habit.target ?? 1;
  let streak = 0;
  const ref = new Date();
  if (weekDays(ref).filter((d) => habit.history[d]).length < target) {
    ref.setDate(ref.getDate() - 7);
  }
  for (;;) {
    if (weekDays(ref).filter((d) => habit.history[d]).length >= target) {
      streak++;
      ref.setDate(ref.getDate() - 7);
    } else break;
  }
  return streak;
}

/** Trailing streak counted backwards from today across consecutive done days. */
export function streakOf(habit: Habit): number {
  let streak = 0;
  const d = new Date();
  // Allow today to be incomplete without breaking the streak.
  if (!habit.history[todayISO()]) d.setDate(d.getDate() - 1);
  for (;;) {
    if (habit.history[toISODate(d)]) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return streak;
}

function seedHabits(): Habit[] {
  const week = weekDays();
  const mk = (
    id: string,
    name: string,
    icon: HabitIcon,
    doneIdx: number[],
    cadence: HabitCadence = "daily",
    target = 1,
  ): Habit => ({
    id,
    name,
    icon,
    cadence,
    target,
    history: Object.fromEntries(doneIdx.map((i) => [week[i], true])),
  });
  return [
    mk("h-s1", "Meditation", "brain", [0, 1, 2]),
    mk("h-s2", "Exercise", "dumbbell", [0, 2, 3], "weekly", 3),
    mk("h-s3", "Read 20 pages", "book", [0, 1, 2, 3, 4]),
    mk("h-s4", "Hydrate (2L)", "droplets", [0, 1, 3]),
  ];
}

export const useHabitsStore = create<HabitsState>()(
  persist(
    (set) => ({
      habits: seedHabits(),

      createHabit: (name, icon = "sparkles", cadence = "daily", target = 1) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const t = cadence === "weekly" ? Math.max(1, Math.min(7, Math.round(target))) : 1;
        set((s) => ({
          habits: [
            ...s.habits,
            { id: uid("h-"), name: trimmed, icon, cadence, target: t, history: {} },
          ],
        }));
      },

      deleteHabit: (id) =>
        set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),

      restoreHabit: (habit) =>
        set((s) => (s.habits.some((h) => h.id === habit.id) ? s : { habits: [...s.habits, habit] })),

      toggle: (id, iso) =>
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== id) return h;
            const history = { ...h.history };
            if (history[iso]) delete history[iso];
            else history[iso] = true;
            return { ...h, history };
          }),
        })),
    }),
    { name: "focusflow-habits" },
  ),
);
