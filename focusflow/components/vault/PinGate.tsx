"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Lock, Delete } from "lucide-react";
import { useSettingsStore } from "@/store/useSettingsStore";
import {
  hashPIN,
  generatePINSalt,
  base64ToBuffer,
  bufferToBase64,
} from "@/lib/vault/crypto";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";

const SS_KEY = "ff_vault_pin"; // sessionStorage: { salt, hash } — cleared on tab close
const PIN_LEN = 4;

interface StoredPin {
  salt: string;
  hash: string;
}

/**
 * Optional PIN lock for the Vault. When enabled in Settings, the covert layer
 * is gated behind a PBKDF2-hashed PIN held only in this tab's sessionStorage
 * (no lasting trace). Re-entry after a panic exit re-locks, since this component
 * remounts each time the Vault opens.
 */
export function PinGate({ children }: { children: React.ReactNode }) {
  const required = useSettingsStore((s) => s.requireVaultPin);
  const [unlocked, setUnlocked] = useState(!required);
  const [stored, setStored] = useState<StoredPin | null>(null);
  const [phase, setPhase] = useState<"set" | "confirm" | "enter">("enter");
  const [entry, setEntry] = useState("");
  const [firstPin, setFirstPin] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (!required) return setUnlocked(true);
    const raw = sessionStorage.getItem(SS_KEY);
    if (raw) {
      setStored(JSON.parse(raw));
      setPhase("enter");
    } else {
      setPhase("set");
    }
  }, [required]);

  const submit = async (pin: string) => {
    if (phase === "set") {
      setFirstPin(pin);
      setEntry("");
      setPhase("confirm");
      return;
    }
    if (phase === "confirm") {
      if (pin !== firstPin) {
        setError("Those didn't match. Try again");
        setFirstPin("");
        setEntry("");
        setPhase("set");
        return;
      }
      const salt = generatePINSalt();
      const hash = await hashPIN(pin, salt);
      const record: StoredPin = { salt: bufferToBase64(salt), hash };
      sessionStorage.setItem(SS_KEY, JSON.stringify(record));
      setUnlocked(true);
      return;
    }
    // enter
    if (!stored) return;
    const hash = await hashPIN(pin, base64ToBuffer(stored.salt));
    if (hash === stored.hash) {
      setUnlocked(true);
    } else {
      setError("Wrong PIN. Try again.");
      setShake((n) => n + 1);
      setEntry("");
    }
  };

  const press = (digit: string) => {
    setError("");
    const next = (entry + digit).slice(0, PIN_LEN);
    setEntry(next);
    if (next.length === PIN_LEN) {
      void submit(next);
    }
  };

  const removeDigit = () => {
    setError("");
    setEntry((e) => e.slice(0, -1));
  };

  // Type the PIN straight from the keyboard: digits enter, Backspace deletes.
  // Bound on window so no input needs focus; re-binds as entry/phase change so
  // the captured `press`/`submit` always see current state.
  useEffect(() => {
    if (unlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        press(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        removeDigit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked, entry, phase, firstPin, stored]);

  if (unlocked) return <>{children}</>;

  const title =
    phase === "set" ? "Choose a PIN" : phase === "confirm" ? "Confirm your PIN" : "Enter your PIN";
  const subtitle =
    phase === "set"
      ? "4 digits. It only lasts until you close this tab."
      : phase === "confirm"
        ? "Enter it once more to confirm."
        : "Enter your PIN to open your chats.";

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-text-parchment">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass glass-static w-full max-w-xs rounded-[36px] px-6 py-9 text-center"
      >
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent-primary">
          <Lock size={24} strokeWidth={2} />
        </div>
        <h1 className="font-display text-2xl font-semibold text-text-parchment">{title}</h1>
        <p className="mt-1 text-sm text-text-bone">{subtitle}</p>

        <motion.div
          key={shake}
          animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : undefined}
          transition={{ type: "tween", duration: 0.4, ease: "easeInOut" }}
          className="my-7 flex justify-center gap-4"
        >
          {Array.from({ length: PIN_LEN }).map((_, i) => (
            <motion.span
              key={i}
              animate={{ scale: i < entry.length ? 1.15 : 1 }}
              transition={SPRING}
              className={cn(
                "h-3.5 w-3.5 rounded-full border-2 transition-colors",
                i < entry.length ? "border-accent-primary bg-accent-primary" : "border-border-ash",
              )}
            />
          ))}
        </motion.div>

        {error && <p className="mb-4 text-sm text-accent-terracotta">{error}</p>}

        <div className="mx-auto grid max-w-[252px] grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <Key key={d} onClick={() => press(d)}>{d}</Key>
          ))}
          <span />
          <Key onClick={() => press("0")}>0</Key>
          <Key onClick={removeDigit} aria-label="Delete">
            <Delete size={18} />
          </Key>
        </div>

        <p className="mt-6 text-xs text-text-stone">
          You can also type it on your keyboard
        </p>
      </motion.div>
    </div>
  );
}

function Key({ children, onClick, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      {...rest}
      className="grid h-16 place-items-center rounded-full bg-background-tertiary text-2xl font-medium tabular-nums text-text-parchment transition hover:bg-accent-soft hover:text-accent-primary"
    >
      {children}
    </button>
  );
}
