"use client";

import { useEffect, useRef } from "react";

/**
 * Closes a popover on a pointer-down outside `ref`, or on Escape.
 *
 * Replaces the old full-screen `fixed inset-0` click-catcher: inside a glass
 * panel (backdrop-filter makes it the containing block for fixed children)
 * that overlay only covered the panel itself, so clicking anywhere else on the
 * page never closed the menu.
 */
export function useDismiss<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) closeRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return ref;
}
