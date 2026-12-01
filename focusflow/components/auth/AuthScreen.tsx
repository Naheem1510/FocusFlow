"use client";

import { Wallpaper } from "@/components/layout/Wallpaper";
import { useState } from "react";
import { Loader2, ShieldCheck, Lock, ArrowRight } from "lucide-react";
import { useAccountStore } from "@/store/useAccountStore";
import { cn } from "@/lib/cn";

/**
 * Full-screen sign-in / sign-up gate. The app is account-first: nothing renders
 * until an encrypted account is unlocked, so every user's data is always synced.
 * Keys are derived from the passphrase in-browser and never persisted, so a
 * reload (or a new device) requires signing in again — that's the zero-knowledge
 * guarantee, not a bug.
 */
type Mode = "signin" | "signup" | "recover";

export function AuthScreen() {
  const { accountId, busy, error, rememberMe, setRememberMe, setup, unlock, recover, forgetAccount, clearError, continueAsGuest } =
    useAccountStore();

  // Returning on a known device → default to sign-in with the email prefilled.
  const [mode, setMode] = useState<Mode>(accountId ? "signin" : "signup");
  const [email, setEmail] = useState(accountId ?? "");
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");

  const submit = async () => {
    clearError();
    if (mode === "signup") {
      if (pass !== confirmPass) {
        useAccountStore.setState({ error: "Passphrases don't match." });
        return;
      }
      await setup(email, pass);
    } else if (mode === "recover") {
      if (pass !== confirmPass) {
        useAccountStore.setState({ error: "Passphrases don't match." });
        return;
      }
      await recover(email, recoveryKey, pass);
    } else {
      await unlock(email, pass);
    }
  };

  const switchMode = (m: Mode) => {
    clearError();
    setPass("");
    setConfirmPass("");
    setRecoveryKey("");
    setMode(m);
  };

  return (
    <div className="grid min-h-screen place-items-center px-6 py-10 text-text-parchment">
      <Wallpaper />
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-[16px] bg-accent-primary font-display text-2xl font-semibold text-on-accent">
            F
          </span>
          <span className="font-display text-2xl font-semibold text-text-parchment">FocusFlow</span>
        </div>

        <div className="glass glass-static pop-in rounded-[28px] p-6">
          <h1 className="font-display text-xl font-semibold text-text-parchment">
            {mode === "signup"
              ? "Create your account"
              : mode === "recover"
                ? "Recover your account"
                : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-text-bone">
            {mode === "signup"
              ? "Your notes, tasks, calendar, habits and Vault contacts are end-to-end encrypted and synced to your account, reachable from any device."
              : mode === "recover"
                ? "Enter your recovery key to decrypt your data and set a new passphrase."
                : "Sign in to decrypt and restore everything on this device."}
          </p>

          {error && (
            <p className="mt-4 rounded border border-accent-terracotta/30 bg-accent-terracotta/10 px-3 py-2 text-xs text-accent-terracotta">
              {error}
            </p>
          )}

          <div className="mt-5 space-y-3">
            <Field
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              onEnter={submit}
            />
            {mode === "recover" && (
              <Field
                label="Recovery key"
                type="text"
                value={recoveryKey}
                onChange={setRecoveryKey}
                placeholder="XXXX-XXXX-XXXX-…"
                onEnter={submit}
              />
            )}
            <Field
              label={mode === "recover" ? "New passphrase" : "Passphrase"}
              type="password"
              value={pass}
              onChange={setPass}
              placeholder={mode === "recover" ? "Choose a new passphrase" : "Something only you know"}
              onEnter={submit}
            />
            {(mode === "signup" || mode === "recover") && (
              <Field
                label={mode === "recover" ? "Confirm new passphrase" : "Confirm passphrase"}
                type="password"
                value={confirmPass}
                onChange={setConfirmPass}
                placeholder="Repeat it"
                onEnter={submit}
              />
            )}
          </div>

          {mode === "signup" && (
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-text-stone">
              <ShieldCheck size={13} className="mt-0.5 flex-shrink-0 text-accent-sage" />
              Zero-knowledge: the server only ever stores ciphertext. There is no
              password reset. If you forget the passphrase, the data can&apos;t be
              recovered.
            </p>
          )}

          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-text-bone">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 accent-[color:rgb(var(--accent))]"
            />
            Remember me on this device
          </label>

          <button
            disabled={busy}
            onClick={submit}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent-primary px-5 py-2.5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Lock size={15} />}
            {mode === "signup" ? "Create account" : mode === "recover" ? "Recover account" : "Sign in"}
          </button>

          <div className="mt-4 space-y-1.5 text-center text-xs text-text-stone">
            {mode === "signup" && (
              <button
                onClick={() => switchMode("signin")}
                className="underline-offset-2 transition-colors hover:text-accent-primary hover:underline"
              >
                Already have an account? Sign in
              </button>
            )}
            {mode === "signin" && (
              <>
                <button
                  onClick={() => switchMode("recover")}
                  className="block w-full underline-offset-2 transition-colors hover:text-accent-primary hover:underline"
                >
                  Forgot your passphrase? Recover with your recovery key
                </button>
                <button
                  onClick={() => {
                    if (accountId) {
                      forgetAccount();
                      setEmail("");
                    }
                    switchMode("signup");
                  }}
                  className="block w-full underline-offset-2 transition-colors hover:text-accent-primary hover:underline"
                >
                  Create a new account
                </button>
              </>
            )}
            {mode === "recover" && (
              <button
                onClick={() => switchMode("signin")}
                className="underline-offset-2 transition-colors hover:text-accent-primary hover:underline"
              >
                Back to sign in
              </button>
            )}
          </div>

          {/* Skip the gate — use the app locally, no account required. */}
          <div className="mt-5 border-t border-border-ash pt-4">
            <button
              onClick={continueAsGuest}
              className="flex w-full items-center justify-center gap-2 rounded border border-border-ash px-5 py-2.5 text-sm font-medium text-text-bone transition-colors hover:border-accent-primary hover:text-accent-primary"
            >
              Continue without signing in <ArrowRight size={15} />
            </button>
            <p className="mt-2 text-center text-[11px] leading-relaxed text-text-stone">
              Everything stays on this device. No cloud sync or access from your
              other devices. You can turn on sync any time from Settings.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-text-stone">
          FocusFlow
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  onEnter,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
  onEnter?: () => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-[11px] text-text-stone">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
        placeholder={placeholder}
        className={cn(
          "w-full rounded border border-border-ash bg-background-tertiary px-3 py-2 text-sm text-text-parchment placeholder:text-text-stone outline-none focus:border-accent-primary",
        )}
      />
    </div>
  );
}
