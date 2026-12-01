import type { Transition, Variants } from "framer-motion";

/** iOS-style curve: fast start, long soft settle. */
export const EASE = [0.32, 0.72, 0, 1] as const;

/** The one spring family the whole UI moves on. */
export const SPRING: Transition = { type: "spring", stiffness: 420, damping: 34, mass: 0.9 };

/** Screen-to-screen: a quick fade and 6px rise. Short on purpose: navigation
 *  should feel instant, and no scale, which would repaint the whole screen. */
export const screenTransition: Transition = { duration: 0.22, ease: EASE };

/** Modal / popover pop. */
export const popVariants: Variants = {
  initial: { opacity: 0, scale: 0.94, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: 6 },
};
export const popTransition: Transition = SPRING;
