/**
 * The window manager's maths. Pure functions, no DOM and no React, so every
 * guarantee below can be argued on paper and is also checked against thousands
 * of random cases in tests/geometry.test.ts.
 */

export const TASKBAR = 40;
export const MIN_W = 300;
export const MIN_H = 180;
/** Distance from a screen edge that triggers Aero Snap. */
export const SNAP_EDGE = 6;

/** Windows live on z-index 10 to 45. Taskbar is 50, Start Menu 60, Context Menu 70. */
export const Z_MIN = 10;
export const Z_MAX = 45;
/** Must stay below Z_MAX - Z_MIN, so normalising always frees up room. */
export const MAX_WINDOWS = 30;

export interface Size {
  w: number;
  h: number;
}
export interface Rect extends Size {
  x: number;
  y: number;
}
export type Snap = "left" | "right" | "max" | null;

/** If lo > hi the lower bound wins, so the result is always defined. */
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const workArea = (v: Size): Size => ({ w: v.w, h: Math.max(0, v.h - TASKBAR) });

/**
 * GUARANTEE: the result lies entirely inside the work area, and applying it twice
 * changes nothing.
 * WHY: w <= W, so the free space F = W - w >= 0, and x is clamped to [0, F].
 *      Hence 0 <= x and x + w <= F + w = W. The same holds for y and h. Values
 *      already inside an interval are left alone by clamp, so it is idempotent.
 */
export function fitInside(r: Rect, viewport: Size): Rect {
  const area = workArea(viewport);
  const w = Math.min(r.w, area.w);
  const h = Math.min(r.h, area.h);
  return { w, h, x: clamp(r.x, 0, area.w - w), y: clamp(r.y, 0, area.h - h) };
}

/** Opens a window just above centre, cascading by `step`. Inherits fitInside's guarantee. */
export function place(size: Size, viewport: Size, step = 0): Rect {
  const area = workArea(viewport);
  const w = Math.min(size.w, area.w);
  const h = Math.min(size.h, area.h);
  return fitInside({ w, h, x: Math.round((area.w - w) / 2 - 40 + step), y: Math.round((area.h - h) / 2 - 40 + step) }, viewport);
}

/** GUARANTEE: at most one zone matches, and the top edge wins in the corners. */
export function snapZone(px: number, py: number, viewport: Size): Snap {
  if (py <= SNAP_EDGE) return "max";
  if (px <= SNAP_EDGE) return "left";
  if (px >= viewport.w - SNAP_EDGE) return "right";
  return null;
}

/**
 * GUARANTEE: left and right halves tile the work area exactly: no gap, no overlap.
 * WHY: left = [0, f) and right = [f, W) with f = floor(W / 2), so the widths sum to W.
 */
export function snapRect(snap: Exclude<Snap, null>, viewport: Size): Rect {
  const { w, h } = workArea(viewport);
  const half = Math.floor(w / 2);
  if (snap === "left") return { x: 0, y: 0, w: half, h };
  if (snap === "right") return { x: half, y: 0, w: w - half, h };
  return { x: 0, y: 0, w, h };
}

/**
 * Pulling a snapped window away restores it under the cursor.
 * GUARANTEE: the pointer stays on the window, at the same relative position.
 * WHY: let q = (p - from.x) / from.w, which is in [0, 1]. With x = p - q * w,
 *      p - x = q * w is in [0, w].
 */
export function restoreUnder(px: number, from: Rect, width: number): number {
  const q = from.w > 0 ? clamp((px - from.x) / from.w, 0, 1) : 0.5;
  return px - q * width;
}

/** Where a window is actually drawn, given its state and the screen. */
export function resolve(win: Rect & { snap: Snap }, viewport: Size, fullScreen: boolean): Rect {
  if (fullScreen) return snapRect("max", viewport);
  if (win.snap) return snapRect(win.snap, viewport);
  return fitInside(win, viewport);
}

/* ── Stacking order ──────────────────────────────────────────────────────── */

export interface Stacked {
  id: string;
  z: number;
  minimized: boolean;
}

/** The window in front: the visible one with the highest z. */
export function topmost(windows: Record<string, Stacked>): string | null {
  let top: Stacked | null = null;
  for (const w of Object.values(windows)) if (!w.minimized && (!top || w.z > top.z)) top = w;
  return top?.id ?? null;
}

/**
 * Renumbers windows to Z_MIN, Z_MIN + 1, ... in their current order.
 * GUARANTEE: the relative order is unchanged and there are no ties.
 * WHY: numbering a sorted list is strictly increasing in the sort key.
 */
export function normalizeZ<T extends Stacked>(windows: Record<string, T>): { windows: Record<string, T>; counter: number } {
  const sorted = Object.values(windows).sort((a, b) => a.z - b.z);
  const next: Record<string, T> = { ...windows };
  sorted.forEach((w, i) => {
    if (w.z !== Z_MIN + i) next[w.id] = { ...w, z: Z_MIN + i };
  });
  return { windows: next, counter: Z_MIN + sorted.length };
}

/**
 * GUARANTEE: the window comes to the front, every z stays in [Z_MIN, Z_MAX), and no
 * other window object is replaced unless a renumbering was due. That last part is
 * what lets one window take focus without re-rendering the others.
 * WHY: the counter is above every z in use, so the new z is the unique maximum. It is
 *      handed out only while counter < Z_MAX. At Z_MAX we renumber first, which
 *      lowers it to Z_MIN + n <= Z_MIN + MAX_WINDOWS < Z_MAX.
 */
export function bringToFront<T extends Stacked>(windows: Record<string, T>, counter: number, id: string): { windows: Record<string, T>; counter: number } {
  const base = counter >= Z_MAX ? normalizeZ(windows) : { windows, counter };
  return {
    windows: { ...base.windows, [id]: { ...base.windows[id], z: base.counter, minimized: false } },
    counter: base.counter + 1,
  };
}

/* ── Marquee selection ───────────────────────────────────────────────────── */

export const spanRect = (ax: number, ay: number, bx: number, by: number): Rect => ({
  x: Math.min(ax, bx),
  y: Math.min(ay, by),
  w: Math.abs(ax - bx),
  h: Math.abs(ay - by),
});

/** Two rectangles overlap exactly when they overlap on both axes. */
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/* ── Boot animation ──────────────────────────────────────────────────────── */

/**
 * A light's offset from the centre at progress t in [0, 1], as a fraction of the start
 * radius. It rides a tilted orbit that tightens and speeds up:
 * distance d(t) = (1 - t)^2 (1 + 2t), angle = start + turns * t^2.
 * GUARANTEE: starts at distance 1, never moves back out, and lands exactly on the centre,
 * so lights that started at different times still meet in one point.
 * WHY: d(0) = 1, d(1) = 0 and d'(t) = -6t(1 - t) <= 0 on [0, 1]. Because
 *      d'(0) = d'(1) = 0, it also leaves and arrives without a jerk.
 * `depth` runs from -1 (far side of the orbit) to 1 (near side).
 */
export function firefly(t: number, start: number, turns: number, tilt: number) {
  const u = clamp(t, 0, 1);
  const distance = (1 - u) ** 2 * (1 + 2 * u);
  const a = start + turns * 2 * Math.PI * u * u;
  return { x: distance * Math.cos(a), y: distance * Math.sin(a) * tilt, depth: distance * Math.sin(a), distance };
}
