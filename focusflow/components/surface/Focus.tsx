"use client";

import { Play, Pause, RotateCcw, Coffee, Brain, Minus, Plus } from "lucide-react";
import { useFocusStore, sessionsToday } from "@/store/useFocusStore";
import {
  useTimerStore,
  TIMER_MODES,
  DURATION_PRESETS,
  type TimerMode,
} from "@/store/useTimerStore";
import { cn } from "@/lib/cn";

const ICONS: Record<TimerMode, typeof Brain> = { focus: Brain, short: Coffee, long: Coffee };
const RING = 2 * Math.PI * 130; // circumference for r=130

export function Focus() {
  const completed = sessionsToday(useFocusStore((s) => s.sessions));
  const { mode, remaining, running, durations, toggle, reset, setMode, setDuration } =
    useTimerStore();

  const minutes = durations[mode];
  const total = minutes * 60;
  const progress = 1 - remaining / total;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="flex h-full flex-col items-center justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="font-display text-[34px] font-semibold leading-tight tracking-[-0.02em] text-text-parchment md:text-[40px]">
          Focus
        </h1>
        <p className="mt-1 text-[15px] text-text-bone">
          {completed} session{completed === 1 ? "" : "s"} today
        </p>
      </div>

      {/* Mode switch */}
      <div className="mb-6 inline-flex rounded-full bg-background-tertiary p-1">
        {(Object.keys(TIMER_MODES) as TimerMode[]).map((m) => {
          const Icon = ICONS[m];
          return (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                mode === m ? "glass glass-static text-text-parchment" : "text-text-bone hover:text-text-parchment",
              )}
            >
              <Icon size={16} strokeWidth={1.75} />
              {TIMER_MODES[m].label}
            </button>
          );
        })}
      </div>

      {/* Duration picker — pick a preset or fine-tune the countdown length.
          Locked while a session is running. */}
      <div
        className={cn(
          "mb-10 flex flex-col items-center gap-3 transition-opacity",
          running && "pointer-events-none opacity-40",
        )}
      >
        <div className="flex flex-wrap justify-center gap-2">
          {DURATION_PRESETS[mode].map((p) => (
            <button
              key={p}
              onClick={() => setDuration(mode, p)}
              disabled={running}
              className={cn(
                "rounded-full px-3 py-1 text-xs transition-colors",
                minutes === p
                  ? "bg-accent-soft font-medium text-accent-primary"
                  : "bg-background-tertiary text-text-bone hover:text-text-parchment",
              )}
            >
              {p}m
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 rounded-full bg-background-tertiary px-2 py-1">
          <button
            onClick={() => setDuration(mode, minutes - 5)}
            disabled={running}
            aria-label="Decrease duration"
            className="grid h-7 w-7 place-items-center rounded-full text-text-bone transition-colors hover:text-accent-primary disabled:opacity-40"
          >
            <Minus size={15} strokeWidth={2} />
          </button>
          <span className="w-16 text-center tabular-nums text-xs text-text-parchment">
            {minutes} min
          </span>
          <button
            onClick={() => setDuration(mode, minutes + 5)}
            disabled={running}
            aria-label="Increase duration"
            className="grid h-7 w-7 place-items-center rounded-full text-text-bone transition-colors hover:text-accent-primary disabled:opacity-40"
          >
            <Plus size={15} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Timer ring */}
      <div className="relative grid place-items-center">
        <svg width="300" height="300" className="-rotate-90">
          <circle cx="150" cy="150" r="130" fill="none" stroke="rgb(var(--label) / 0.12)" strokeWidth="6" />
          <circle
            cx="150"
            cy="150"
            r="130"
            fill="none"
            stroke="rgb(var(--accent))"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="font-display text-7xl font-semibold tabular-nums tracking-tight text-text-parchment">
            {mm}:{ss}
          </span>
          <span className="mt-2 text-xs text-text-bone">
            {running ? "In session" : "Ready"}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-10 flex items-center gap-4">
        <button
          onClick={reset}
          className="grid h-12 w-12 place-items-center rounded-full border border-border-ash text-text-bone transition-colors hover:border-accent-primary hover:text-accent-primary"
        >
          <RotateCcw size={20} strokeWidth={1.75} />
        </button>
        <button
          onClick={toggle}
          className="grid h-16 w-16 place-items-center rounded-full bg-accent-primary text-on-accent transition-colors hover:bg-accent-hover"
        >
          {running ? (
            <Pause size={26} strokeWidth={2} fill="currentColor" />
          ) : (
            <Play size={26} strokeWidth={2} fill="currentColor" className="ml-1" />
          )}
        </button>
        <div className="grid h-12 w-12 place-items-center rounded-full border border-border-ash tabular-nums text-xs text-text-bone">
          {completed}×
        </div>
      </div>

    </div>
  );
}
