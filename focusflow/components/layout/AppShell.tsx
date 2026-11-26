"use client";

import { useEffect } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { screenTransition, SPRING } from "@/lib/motion";
import { Sidebar } from "./Sidebar";
import { MobileTopBar, MobileTabBar } from "./MobileTopBar";
import { Wallpaper } from "./Wallpaper";
import { Dashboard } from "@/components/surface/Dashboard";
import { Notes } from "@/components/surface/Notes";
import { Tasks } from "@/components/surface/Tasks";
import { CalendarView } from "@/components/surface/CalendarView";
import { Focus } from "@/components/surface/Focus";
import { Habits } from "@/components/surface/Habits";
import { Expenses } from "@/components/surface/Expenses";
import { Settings } from "@/components/surface/Settings";
import { Support } from "@/components/surface/Support";
import { Vault } from "@/components/vault/Vault";
import { FocusMiniTimer } from "@/components/FocusMiniTimer";
import { UndoToast } from "./UndoToast";
import { ConfirmDialog } from "./ConfirmDialog";
import { useAppStore } from "@/store/useAppStore";
import { useTimerStore } from "@/store/useTimerStore";
import { useAccountStore } from "@/store/useAccountStore";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { RecoveryKeyModal } from "@/components/auth/RecoveryKeyModal";
import { useVaultGestures, useVaultTheme } from "@/hooks/useVaultGestures";
import { useAccentTheme } from "@/hooks/useAccentTheme";
import { useVaultFavicon } from "@/hooks/useVaultFavicon";
import { useVaultBackgroundConnection } from "@/hooks/useVaultBackgroundConnection";
import { useHydrated } from "@/hooks/useHydrated";
import { useNativeShell } from "@/hooks/useNativeShell";
import { useWallpaperParallax } from "@/hooks/useWallpaperParallax";

function SurfaceRouter() {
  const screen = useAppStore((s) => s.activeScreen);
  switch (screen) {
    case "dashboard":
      return <Dashboard />;
    case "notes":
      return <Notes />;
    case "tasks":
      return <Tasks />;
    case "calendar":
      return <CalendarView />;
    case "focus":
      return <Focus />;
    case "habits":
      return <Habits />;
    case "expenses":
      return <Expenses />;
    case "settings":
      return <Settings />;
    case "support":
      return <Support />;
  }
}

export function AppShell() {
  const isVaultActive = useAppStore((s) => s.isVaultActive);
  const activeScreen = useAppStore((s) => s.activeScreen);
  const enterVault = useAppStore((s) => s.enterVault);

  const hydrated = useHydrated();
  const timerRunning = useTimerStore((s) => s.running);
  // Account-first: the app stays gated behind sign-in until an account is
  // unlocked — unless the user chose to continue without one (local-only).
  const signedIn = useAccountStore((s) => s.status === "unlocked" || s.status === "syncing");
  const guest = useAccountStore((s) => s.guest);
  const restoring = useAccountStore((s) => s.restoring);

  // After hydration, try to auto-restore a "remembered" session on this device.
  useEffect(() => {
    if (!hydrated) return;
    if (useAccountStore.getState().status !== "off") {
      useAccountStore.setState({ restoring: false });
      return;
    }
    void useAccountStore.getState().restoreSession();
  }, [hydrated]);

  useVaultGestures();
  useVaultTheme(isVaultActive);
  useAccentTheme();
  useVaultFavicon();
  useVaultBackgroundConnection();
  useNativeShell();
  useWallpaperParallax();

  // Global Pomodoro ticker — drives the timer app-wide (not tied to the Focus
  // screen), so it keeps counting and the mini-widget stays live everywhere.
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => useTimerStore.getState().tick(), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Arriving via an invite link (?vault=<token>) opens the Vault directly,
  // which then auto-joins the encrypted room.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("vault")) enterVault();
  }, [enterVault]);

  // Gate on client hydration (and the one-shot remember-me restore) so
  // localStorage-backed screens don't mismatch SSR and we don't flash sign-in.
  if (!hydrated || restoring) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Wallpaper />
        <div className="grid h-14 w-14 place-items-center rounded-[16px] bg-accent-primary font-display text-2xl font-semibold text-on-accent">
          F
        </div>
      </div>
    );
  }

  // Require an unlocked account before anything else renders — unless the user
  // opted to continue without signing in (data stays local until they enable
  // sync from Settings).
  if (!signedIn && !guest) {
    return <AuthScreen />;
  }

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div className="min-h-screen text-text-parchment">
        <Wallpaper />
        {/* Surface (productivity) layer — always mounted underneath. */}
        <Sidebar />
        <MobileTopBar />
        <MobileTabBar />
        <main className="custom-scrollbar surface-content h-[100dvh] overflow-y-auto pb-28 pt-[calc(3.25rem+env(safe-area-inset-top))] md:ml-[264px] md:pb-0 md:pt-0">
          {/* Keyed remount fades the incoming screen in. No AnimatePresence /
              mode="wait" here: that could stall the swap (esp. with reduced
              motion) and leave the screen blank after a nav click. */}
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, y: 10, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={screenTransition}
            className="h-full"
          >
            <SurfaceRouter />
          </motion.div>
        </main>

        {/* Floating Pomodoro that follows you across screens. */}
        <FocusMiniTimer />

        {/* One-time "save your recovery key" overlay (sign-up / regenerate). */}
        <RecoveryKeyModal />

        {/* Covert Vault layer — fixed full-screen takeover.
            Enter: 600ms crossfade. Panic Exit (Esc): instant hard-cut. */}
        <AnimatePresence>
          {isVaultActive && (
            <motion.div
              key="vault"
              className="vault-content f-23 fixed inset-0 z-[60]"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 0.55, ease: [0.32, 0.72, 0, 1] },
                scale: { duration: 0.7, ease: [0.32, 0.72, 0, 1] },
              }}
              // Panic exit must be instant — collapse exit timing on unmount.
              style={{ transitionDuration: "0ms" }}
            >
              {/* Its own (deep-sea tinted) wallpaper, so nothing of the Surface shows through. */}
              <Wallpaper local />
              <div className="relative h-full">
                <Vault />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <UndoToast />
        <ConfirmDialog />
      </div>
    </MotionConfig>
  );
}
