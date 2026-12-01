/**
 * Current wallpaper parallax offset (-1..1 on each axis), shared between the
 * pointer/tilt hook that writes it and the wallpaper canvases that draw it.
 */
export const parallax = { x: 0, y: 0 };
const listeners = new Set<() => void>();

export function setParallax(x: number, y: number) {
  parallax.x = x;
  parallax.y = y;
  listeners.forEach((fn) => fn());
}

export function onParallax(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
