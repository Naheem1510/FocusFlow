"use client";

import { useEffect } from "react";
import { ACCENTS, useSettingsStore } from "@/store/useSettingsStore";

/**
 * Applies the chosen accent (both theme variants, as RGB channels) and the
 * Light / Dark / System appearance to <html>. The Vault overrides --accent in
 * CSS, so its teal still wins in vault mode.
 */
export function useAccentTheme() {
  const accent = useSettingsStore((s) => s.accent);
  const appearance = useSettingsStore((s) => s.appearance);

  useEffect(() => {
    const a = ACCENTS[accent] ?? ACCENTS.terracotta;
    const root = document.documentElement.style;
    root.setProperty("--sa-dark", a.dark);
    root.setProperty("--sa-dark-hover", a.darkHover);
    root.setProperty("--sa-light", a.light);
    root.setProperty("--sa-light-hover", a.lightHover);
  }, [accent]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const next = appearance === "system" ? (media.matches ? "light" : "dark") : appearance;
      const html = document.documentElement;
      if (html.dataset.theme === next) return;
      // Crossfade the whole UI between themes where View Transitions exist.
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
      if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        doc.startViewTransition(() => {
          html.dataset.theme = next;
        });
      } else {
        html.dataset.theme = next;
      }
    };
    apply();
    if (appearance !== "system") return;
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [appearance]);
}
