"use client";

import { useEffect, useRef } from "react";
import { onParallax, parallax } from "@/lib/parallax";

/**
 * The dusk wallpaper behind the glass: four soft light fields plus film grain.
 *
 * Drawn once into a small canvas (1/6 of the screen) and stretched to fill it:
 * the fields are pure blur, so the upscale is invisible, and the browser then
 * composites a single tiny texture. Four full-screen CSS radial gradients made
 * Gecko browsers (Firefox, Zen) repaint ~1,300px gradients on every content
 * change — the stutter when switching screens.
 *
 * Colours come from the theme's CSS variables (--wp-*), so it re-tints for
 * light mode and the Vault. `local` scopes it to a positioned parent (the Vault
 * takeover) instead of the viewport.
 */
const SCALE = 6;

// Geometry in vmax units, mirroring the original design; depth is the parallax travel in px.
const FIELDS = [
  { c: "--wp-1", o: 0.85, w: 84, h: 84, x: (vw: number, m: number) => -30 * m, y: (vh: number, m: number) => -36 * m, depth: 28 },
  { c: "--wp-2", o: 0.8, w: 76, h: 76, x: (vw: number, m: number) => vw - 76 * m + 28 * m, y: (vh: number, m: number) => -2 * m, depth: 52 },
  { c: "--wp-3", o: "--wp-3-o", w: 66, h: 56, x: (vw: number, m: number) => vw - 66 * m + 6 * m, y: (vh: number, m: number) => vh - 56 * m + 30 * m, depth: 76 },
  { c: "--wp-4", o: "--wp-4-o", w: 48, h: 48, x: (vw: number, m: number) => 10 * m, y: (vh: number, m: number) => vh - 48 * m + 24 * m, depth: 40 },
] as const;

export function Wallpaper({ local = false }: { local?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let palette = readPalette();
    let frame = 0;

    const draw = () => {
      frame = 0;
      const box = canvas.getBoundingClientRect();
      const vw = box.width || window.innerWidth;
      const vh = box.height || window.innerHeight;
      const w = Math.max(1, Math.ceil(vw / SCALE));
      const h = Math.max(1, Math.ceil(vh / SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.base;
      ctx.fillRect(0, 0, w, h);
      const m = Math.max(vw, vh) / 100; // 1vmax in CSS px
      for (const f of FIELDS) {
        const fw = f.w * m;
        const fh = f.h * m;
        // Each field drifts against the pointer by its own depth.
        const left = f.x(vw, m) - parallax.x * f.depth;
        const top = f.y(vh, m) - parallax.y * f.depth;
        const color = palette[f.c];
        ctx.save();
        ctx.globalAlpha = typeof f.o === "number" ? f.o : palette.opacity[f.o];
        ctx.setTransform(fw / 2 / SCALE, 0, 0, fh / 2 / SCALE, (left + fw / 2) / SCALE, (top + fh / 2) / SCALE);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, color);
        g.addColorStop(0.3, color);
        g.addColorStop(1, transparent(color));
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    // Theme / Vault switches: redraw immediately so a view-transition snapshot
    // already shows the new colours.
    const mo = new MutationObserver(() => {
      palette = readPalette();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-vault"] });
    window.addEventListener("resize", schedule);
    // The parallax hook already runs in an animation frame: draw right away.
    const off = onParallax(draw);
    draw();
    return () => {
      mo.disconnect();
      window.removeEventListener("resize", schedule);
      off();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden className={local ? "wallpaper is-local" : "wallpaper"}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  return {
    base: v("--wp-base") || "#0e0d22",
    "--wp-1": v("--wp-1") || "#3a2f8a",
    "--wp-2": v("--wp-2") || "#6e2458",
    "--wp-3": v("--wp-3") || "#ff6a3d",
    "--wp-4": v("--wp-4") || "#ffae78",
    opacity: {
      "--wp-3-o": parseFloat(v("--wp-3-o")) || 0.34,
      "--wp-4-o": parseFloat(v("--wp-4-o")) || 0.2,
    } as Record<string, number>,
  };
}

/** Same colour at zero alpha, so the gradient fades without going grey. */
function transparent(color: string) {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, 0)`;
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(color);
  if (rgb) {
    const [r, g, b] = rgb[1].split(/[ ,/]+/);
    return `rgba(${r}, ${g}, ${b}, 0)`;
  }
  return "rgba(0, 0, 0, 0)";
}
