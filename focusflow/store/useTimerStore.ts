import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useFocusStore } from "./useFocusStore";

export type TimerMode = "focus" | "short" | "long";

export const TIMER_MODES: Record<TimerMode, { label: string; minutes: number }> = {
  focus: { label: "Deep Work", minutes: 25 },
  short: { label: "Short Break", minutes: 5 },
  long: { label: "Long Break", minutes: 15 },
};

export type Durations = Record<TimerMode, number>; // minutes per mode

const DEFAULT_DURATIONS: Durations = {
  focus: TIMER_MODES.focus.minutes,
  short: TIMER_MODES.short.minutes,
  long: TIMER_MODES.long.minutes,
};

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 180;

/** Quick-pick durations offered per mode on the Focus screen. */
export const DURATION_PRESETS: Record<TimerMode, number[]> = {
  focus: [15, 25, 45, 60, 90],
  short: [3, 5, 10, 15],
  long: [15, 20, 30, 45],
};

const secsOf = (durations: Durations, m: TimerMode) => durations[m] * 60;

interface TimerState {
  mode: TimerMode;
  durations: Durations; // customizable countdown length per mode
  remaining: number; // seconds left
  running: boolean;

  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  setMode: (m: TimerMode) => void;
  /** Set a custom countdown length (minutes) for a mode; clamps to 1–180. */
  setDuration: (m: TimerMode, minutes: number) => void;
  /** Called once per second by the global ticker in AppShell. */
  tick: () => void;
}

/**
 * Global Pomodoro timer. Lives outside any screen so it keeps counting while you
 * navigate around the app — and a floating mini-widget can mirror it. Timer
 * progress (remaining / running / mode) is in-memory only (a half-finished timer
 * surviving a refresh would be odd), but the user's chosen durations DO persist.
 */
export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      mode: "focus",
      durations: { ...DEFAULT_DURATIONS },
      remaining: DEFAULT_DURATIONS.focus * 60,
      running: false,

      start: () =>
        set((s) => ({
          running: true,
          remaining: s.remaining <= 0 ? secsOf(s.durations, s.mode) : s.remaining,
        })),
      pause: () => set({ running: false }),
      toggle: () => (get().running ? get().pause() : get().start()),
      reset: () => set((s) => ({ running: false, remaining: secsOf(s.durations, s.mode) })),
      setMode: (mode) => set((s) => ({ mode, remaining: secsOf(s.durations, mode), running: false })),

      setDuration: (mode, minutes) =>
        set((s) => {
          const m = Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, Math.round(minutes || 0)));
          const durations = { ...s.durations, [mode]: m };
          // Editing the active mode while idle updates the live countdown.
          const remaining = mode === s.mode && !s.running ? m * 60 : s.remaining;
          return { durations, remaining };
        }),

      tick: () => {
        const { running, remaining, mode, durations } = get();
        if (!running) return;
        if (remaining <= 1) {
          // Session finished: log the deep-work block at its actual length, then reset.
          if (mode === "focus") useFocusStore.getState().logSession(durations.focus);
          set({ running: false, remaining: secsOf(durations, mode) });
          return;
        }
        set({ remaining: remaining - 1 });
      },
    }),
    {
      name: "focusflow-timer",
      // Only the chosen durations persist — never a half-finished countdown.
      partialize: (s) => ({ durations: s.durations }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.durations = { ...DEFAULT_DURATIONS, ...state.durations };
          state.remaining = secsOf(state.durations, state.mode);
        }
      },
    },
  ),
);

/** A timer is "active" (worth showing in the mini-widget) once it's been started. */
export function isTimerActive(
  s: Pick<TimerState, "running" | "remaining" | "mode" | "durations">,
) {
  return s.running || s.remaining < secsOf(s.durations, s.mode);
}
