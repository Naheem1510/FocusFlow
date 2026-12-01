"use client";

import { useEffect, useState } from "react";
import { Download, Trash2, Check, ShieldQuestion, Sun, Moon, Monitor } from "lucide-react";
import { motion } from "framer-motion";
import { SPRING } from "@/lib/motion";
import { requestTiltPermission } from "@/hooks/useWallpaperParallax";
import { ACCENTS, useSettingsStore, type AccentKey, type Appearance } from "@/store/useSettingsStore";
import { SyncSettings } from "./SyncSettings";
import { clearPersistentIdentity } from "@/lib/vault/identity";
import { cn } from "@/lib/cn";
import { confirmDialog } from "@/store/useConfirmStore";

const STORE_KEYS = [
  "focusflow-notes",
  "focusflow-tasks",
  "focusflow-calendar",
  "focusflow-habits",
  "focusflow-focus",
  "focusflow-settings",
];

export function Settings() {
  const {
    profileName,
    accent,
    appearance,
    wallpaperMotion,
    requireVaultPin,
    receiveOfflineMessages,
    setProfileName,
    setAccent,
    setAppearance,
    setWallpaperMotion,
    setRequireVaultPin,
    setReceiveOfflineMessages,
  } = useSettingsStore();
  const [name, setName] = useState(profileName);
  const [saved, setSaved] = useState(false);
  const isLight = useIsLight();

  const exportData = () => {
    const dump: Record<string, unknown> = {};
    for (const k of STORE_KEYS) {
      const v = localStorage.getItem(k);
      if (v) dump[k] = JSON.parse(v);
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "focusflow-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearData = async () => {
    if (!(await confirmDialog("Erase all FocusFlow data on this device? This cannot be undone.", "Erase"))) return;
    for (const k of STORE_KEYS) localStorage.removeItem(k);
    location.reload();
  };

  return (
    <div className="custom-scrollbar mx-auto h-full max-w-7xl overflow-y-auto px-4 py-6 *:max-w-3xl md:px-12 md:py-10">
      <h1 className="font-display text-[34px] font-semibold leading-tight tracking-[-0.02em] text-text-parchment md:text-[40px]">
        Settings
      </h1>

      {/* Profile */}
      <Section title="Profile">
        <label className="mb-1 block text-[11px] text-text-stone">
          Display name
        </label>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 rounded border border-border-ash bg-background-tertiary px-3 py-2 text-sm text-text-parchment outline-none focus:border-accent-primary"
          />
          <button
            onClick={() => {
              setProfileName(name.trim());
              setSaved(true);
              setTimeout(() => setSaved(false), 1500);
            }}
            className="flex items-center gap-1.5 rounded-full bg-accent-primary px-4 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            {saved ? <Check size={15} /> : null} {saved ? "Saved" : "Save"}
          </button>
        </div>
      </Section>

      {/* Appearance */}
      <Section title="Appearance">
        <p className="mb-3 text-sm text-text-bone">Light, dark, or follow your device</p>
        <Segmented
          value={appearance}
          onChange={(v) => setAppearance(v as Appearance)}
          options={[
            { value: "light", label: "Light", icon: Sun },
            { value: "dark", label: "Dark", icon: Moon },
            { value: "system", label: "Auto", icon: Monitor },
          ]}
        />

        <div className="mt-6 border-t border-border-ash pt-5">
          <Toggle
            label="Wallpaper follows your movement"
            desc="The light behind the glass shifts gently with your cursor, or as you tilt your phone. Turns off automatically when your device asks for reduced motion."
            checked={wallpaperMotion}
            onChange={(on) => {
              if (on) void requestTiltPermission();
              setWallpaperMotion(on);
            }}
          />
        </div>

        <p className="mb-3 mt-6 text-sm text-text-bone">Accent</p>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(ACCENTS) as AccentKey[]).map((k) => {
            const a = ACCENTS[k];
            const active = accent === k;
            return (
              <button
                key={k}
                onClick={() => setAccent(k)}
                aria-pressed={active}
                aria-label={a.label}
                title={a.label}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={cn(
                    "grid h-11 w-11 place-items-center rounded-full shadow-lg ring-offset-2 ring-offset-transparent transition-[box-shadow]",
                    active ? "ring-2 ring-text-parchment" : "hover:ring-2 hover:ring-border-ash",
                  )}
                  style={{ backgroundColor: `rgb(${isLight ? a.light : a.dark})` }}
                >
                  {active && <Check size={18} strokeWidth={2.75} className="text-on-accent" />}
                </span>
                <span className={cn("text-xs", active ? "font-semibold text-text-parchment" : "text-text-stone")}>
                  {a.label}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      {/* Encrypted cloud sync */}
      <SyncSettings />

      {/* Privacy & lock */}
      <Section title="Privacy & lock">
        <Toggle
          label="Require a PIN for sensitive areas"
          desc="Adds a PBKDF2-hashed lock screen. The PIN lives only in this tab's memory (cleared on close)."
          checked={requireVaultPin}
          onChange={setRequireVaultPin}
        />
        <div className="mt-5 border-t border-border-ash pt-5">
          <Toggle
            label="Keep messages sent while you were offline"
            desc="Stores a long-term identity key on this device and lets the relay hold encrypted messages for you until you reconnect. Turning this off keeps everything memory-only (and forgets this device's identity key)."
            checked={receiveOfflineMessages}
            onChange={(on) => {
              setReceiveOfflineMessages(on);
              if (!on) void clearPersistentIdentity();
            }}
          />
        </div>
      </Section>

      {/* Data */}
      <Section title="Data">
        <p className="mb-3 text-sm text-text-bone">
          Productivity data (notes, tasks, calendar, habits, focus) is stored locally in
          this browser, plus encrypted in the cloud if you enable sync above. Encrypted
          messages are never stored.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={exportData}
            className="flex items-center gap-2 rounded border border-border-ash px-4 py-2 text-sm text-text-parchment transition-colors hover:bg-background-tertiary"
          >
            <Download size={16} /> Export data
          </button>
          <button
            onClick={clearData}
            className="flex items-center gap-2 rounded border border-accent-terracotta/40 px-4 py-2 text-sm text-accent-terracotta transition-colors hover:bg-accent-terracotta/10"
          >
            <Trash2 size={16} /> Erase all data
          </button>
        </div>
      </Section>

      <div className="mt-8 flex items-center gap-2 text-xs text-text-stone">
        <ShieldQuestion size={14} /> FocusFlow · local-first
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 sheet p-6">
      <h2 className="mb-4 font-display text-lg font-semibold tracking-tight text-text-parchment">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-text-parchment">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-text-bone">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-[31px] w-[51px] flex-shrink-0 rounded-full p-[2px] transition-colors duration-300",
          checked ? "bg-accent-sage" : "bg-background-tertiary ring-1 ring-inset ring-border-ash",
        )}
      >
        <motion.span
          layout
          transition={SPRING}
          className={cn(
            "block h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.18),0_1px_1px_rgb(0_0_0/0.12)]",
            checked && "ml-auto",
          )}
        />
      </button>
    </div>
  );
}

/** iOS-style segmented control: the selected thumb glides between options. */
function Segmented({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; icon: typeof Sun }[];
}) {
  return (
    <div role="radiogroup" className="inline-flex w-full max-w-sm rounded-full bg-background-tertiary p-1">
      {options.map(({ value: v, label, icon: Icon }) => {
        const on = v === value;
        return (
          <button
            key={v}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(v)}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm transition-colors",
              on ? "font-semibold text-text-parchment" : "text-text-bone hover:text-text-parchment",
            )}
          >
            {on && (
              <motion.span
                layoutId="appearance-thumb"
                transition={SPRING}
                className="glass glass-static absolute inset-0 rounded-full"
              />
            )}
            <Icon size={15} className="relative" />
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Tracks the theme actually on screen (resolves "Auto"). */
function useIsLight() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const read = () => setLight(document.documentElement.dataset.theme === "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return light;
}
