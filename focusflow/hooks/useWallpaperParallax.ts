"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/store/useSettingsStore";
import { setParallax } from "@/lib/parallax";

/**
 * iOS-style wallpaper parallax. The light fields drift against the pointer
 * (desktop) or the device tilt (phones), each at its own depth. The offset
 * (-1..1) goes to lib/parallax; the wallpaper canvases redraw from it.
 *
 * Eases toward the target on requestAnimationFrame and stops the loop once
 * settled, so nothing runs while the pointer is still. Off when the setting
 * is off or the user prefers reduced motion.
 */
export function useWallpaperParallax() {
  const enabled = useSettingsStore((s) => s.wallpaperMotion);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reset = () => setParallax(0, 0);
    if (!enabled || reduce.matches) {
      reset();
      return;
    }

    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;

    const step = () => {
      // 0.16 per frame: follows the cursor closely (~0.4s to settle) instead of trailing it.
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      setParallax(x, y);
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.0005 ? requestAnimationFrame(step) : 0;
    };
    const aim = (nx: number, ny: number) => {
      tx = Math.max(-1, Math.min(1, nx));
      ty = Math.max(-1, Math.min(1, ny));
      if (!raf) raf = requestAnimationFrame(step);
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    // Tilt: gamma is left/right (-90..90), beta front/back; ~25° of tilt covers the range.
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      aim(e.gamma / 25, (e.beta - 45) / 25);
    };
    const onLeave = () => aim(0, 0);

    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("deviceorientation", onTilt);
      cancelAnimationFrame(raf);
      reset();
    };
  }, [enabled]);
}

/** iOS Safari only delivers tilt after the user grants it, from a tap. */
export async function requestTiltPermission() {
  const DOE = (typeof window !== "undefined" ? window.DeviceOrientationEvent : undefined) as
    | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
    | undefined;
  if (DOE?.requestPermission) {
    try {
      await DOE.requestPermission();
    } catch {
      /* declined: pointer parallax still works on desktop */
    }
  }
}
