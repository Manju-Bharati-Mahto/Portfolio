import { test } from "node:test";
import * as fc from "fast-check";
import * as g from "../src/lib/geometry.ts";

const RUNS = { numRuns: 5000 };
const check = (name: string, property: Parameters<typeof fc.assert>[0]) => test(name, async () => { await fc.assert(property, RUNS); });

const viewport = fc.record({ w: fc.integer({ min: 320, max: 5120 }), h: fc.integer({ min: 320, max: 2880 }) });
const coord = fc.integer({ min: -6000, max: 6000 });
const rect = fc.record({ x: coord, y: coord, w: fc.integer({ min: 1, max: 3000 }), h: fc.integer({ min: 1, max: 2000 }) });
const unit = fc.double({ min: 0, max: 1, noNaN: true });
/** Tiny coordinates, so rectangles often touch edge to edge. */
const near = fc.integer({ min: 0, max: 6 });
const smallRect = fc.record({ x: near, y: near, w: fc.integer({ min: 1, max: 4 }), h: fc.integer({ min: 1, max: 4 }) });

const inside = (r: g.Rect, v: g.Size) => r.x >= 0 && r.y >= 0 && r.x + r.w <= v.w && r.y + r.h <= v.h - g.TASKBAR;

check("place: a new window is fully inside the work area", fc.property(rect, viewport, fc.nat(200), (s, v, step) => inside(g.place(s, v, step), v)));

check("fitInside: any window, from anywhere, ends up fully on screen", fc.property(rect, viewport, (r, v) => inside(g.fitInside(r, v), v)));

check("fitInside: a window that already fits is left alone", fc.property(rect, viewport, (r, v) => {
  const once = g.fitInside(r, v);
  const twice = g.fitInside(once, v);
  return once.x === twice.x && once.y === twice.y && once.w === twice.w && once.h === twice.h;
}));

check("resolve: whatever its state, a window is drawn on screen", fc.property(rect, viewport, fc.constantFrom<g.Snap>(null, "left", "right", "max"), fc.boolean(), (r, v, snap, full) => inside(g.resolve({ ...r, snap }, v, full), v)));

check("snapRect: the two halves tile the work area exactly", fc.property(viewport, (v) => {
  const l = g.snapRect("left", v);
  const r = g.snapRect("right", v);
  return l.x === 0 && l.x + l.w === r.x && r.x + r.w === v.w && l.h === r.h && l.h === v.h - g.TASKBAR;
}));

check("restoreUnder: the pointer stays on the window, even after it is fitted on screen", fc.property(
  viewport, unit, fc.integer({ min: 1, max: 3000 }), fc.constantFrom<"left" | "right" | "max">("left", "right", "max"),
  (v, q, width, snap) => {
    const from = g.snapRect(snap, v);
    const px = from.x + q * from.w;
    const x = g.restoreUnder(px, from, width);
    const shown = g.fitInside({ x, y: 0, w: width, h: 100 }, v);
    const on = (left: number, w: number) => px >= left - 1e-6 && px <= left + w + 1e-6;
    return on(x, width) && on(shown.x, shown.w);
  },
));

/* Stacking: play random sequences of clicks, starting anywhere in the z range. */
type W = g.Stacked;
const session = fc.record({ count: fc.integer({ min: 1, max: g.MAX_WINDOWS }), picks: fc.array(fc.nat(g.MAX_WINDOWS - 1), { minLength: 1, maxLength: 60 }) });
const fresh = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`w${i}`, { id: `w${i}`, z: g.Z_MIN + i, minimized: i % 5 === 4 }])) as Record<string, W>;
const order = (windows: Record<string, W>, except: string) => Object.values(windows).filter((w) => w.id !== except).sort((a, b) => a.z - b.z).map((w) => w.id).join();

const everyClick = (holds: (before: Record<string, W>, after: Record<string, W>, id: string, counter: number, next: number) => boolean) =>
  fc.property(session, ({ count, picks }) => {
    let windows = fresh(count);
    let counter = g.Z_MIN + count;
    return picks.every((pick) => {
      const id = `w${pick % count}`;
      const after = g.bringToFront(windows, counter, id);
      const good = holds(windows, after.windows, id, counter, after.counter);
      windows = after.windows;
      counter = after.counter;
      return good;
    });
  });

check("bringToFront: the clicked window is in front and restored", everyClick((_, after, id) => g.topmost(after) === id && !after[id].minimized));

check("bringToFront: z-indexes never leave 10 to 45 and never tie", everyClick((_, after) => {
  const zs = Object.values(after).map((w) => w.z);
  return zs.every((z) => z >= g.Z_MIN && z <= g.Z_MAX) && new Set(zs).size === zs.length;
}));

check("bringToFront: the other windows keep their order", everyClick((before, after, id) => order(before, id) === order(after, id)));

check("bringToFront: other windows are untouched unless a renumbering was due", everyClick((before, after, id, counter) =>
  counter >= g.Z_MAX || Object.keys(before).every((k) => k === id || before[k] === after[k]),
));

check("bringToFront: renumbering always frees room for the next click", everyClick((_, __, ___, ____, next) => next <= g.Z_MAX));

check("overlaps: agrees with shared area, and is symmetric", fc.property(smallRect, smallRect, (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return g.overlaps(a, b) === (w > 0 && h > 0) && g.overlaps(a, b) === g.overlaps(b, a);
}));

check("firefly: starts at the rim, never moves back out, and all lights meet in the centre", fc.property(
  unit, unit, fc.double({ min: 0, max: 7, noNaN: true }), fc.double({ min: 0.2, max: 4, noNaN: true }), unit,
  (p, q, start, turns, tilt) => {
    const [a, b] = p < q ? [p, q] : [q, p];
    const at = (t: number) => g.firefly(t, start, turns, tilt);
    const end = at(1);
    const now = at(a);
    return Math.abs(at(0).distance - 1) < 1e-12 && Math.hypot(end.x, end.y) < 1e-12 &&
      at(b).distance <= now.distance + 1e-12 && Math.hypot(now.x, now.y) <= now.distance + 1e-12 && Math.abs(now.depth) <= 1;
  },
));
