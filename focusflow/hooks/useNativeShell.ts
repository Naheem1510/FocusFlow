"use client";

import { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";

/**
 * Native-shell integration for the Capacitor build. Everything is loaded
 * dynamically and gated behind `Capacitor.isNativePlatform()`, so on the web
 * (and during static export) this hook does nothing. On device it:
 *   - styles the status bar to match the Warm Charcoal theme,
 *   - hides the splash screen once React has mounted,
 *   - maps the Android hardware back button to in-app navigation (exit the
 *     Vault → return to Dashboard → otherwise minimise the app).
 */
export function useNativeShell() {
  useEffect(() => {
    let cleanup = () => {};

    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;

      const [{ App }, { StatusBar, Style }, { SplashScreen }] = await Promise.all([
        import("@capacitor/app"),
        import("@capacitor/status-bar"),
        import("@capacitor/splash-screen"),
      ]);

      // Light icons on the dark charcoal background.
      try {
        await StatusBar.setStyle({ style: Style.Dark });
        if (Capacitor.getPlatform() === "android") {
          await StatusBar.setBackgroundColor({ color: "#1E1B18" });
        }
      } catch {
        /* status bar not available */
      }

      try {
        await SplashScreen.hide();
      } catch {
        /* splash already hidden */
      }

      const sub = await App.addListener("backButton", () => {
        const s = useAppStore.getState();
        if (s.isVaultActive) {
          s.exitVault();
        } else if (s.activeScreen !== "dashboard") {
          s.setScreen("dashboard");
        } else {
          void App.exitApp();
        }
      });
      cleanup = () => void sub.remove();
    })();

    return () => cleanup();
  }, []);
}
