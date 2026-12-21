import { seeded, shuffle } from "./random.ts";

export interface Spot {
  x: number;
  y: number;
  z: number;
}
export interface Tile extends Spot {
  id: number;
  /** b1-b9 bamboo, c1-c9 characters, d1-d9 circles, w1-w4 winds, g1-g3 dragons, s1-s4 seasons, f1-f4 flowers */
  face: string;
}

const row = (y: number, from: number, to: number, z = 0): Spot[] => Array.from({ length: to - from + 1 }, (_, i) => ({ x: from + i, y, z }));
const block = (z: number, x0: number, x1: number, y0: number, y1: number) => Array.from({ length: y1 - y0 + 1 }, (_, i) => row(y0 + i, x0, x1, z)).flat();

/** The classic turtle: 87 + 36 + 16 + 4 + 1 = 144 tiles. */
export const TURTLE: Spot[] = [
  ...row(0, 1, 12), ...row(1, 3, 10), ...row(2, 2, 11), ...row(3, 1, 12), ...row(4, 1, 12), ...row(5, 2, 11), ...row(6, 3, 10), ...row(7, 1, 12),
  { x: 0, y: 3.5, z: 0 }, { x: 13, y: 3.5, z: 0 }, { x: 14, y: 3.5, z: 0 },
  ...block(1, 4, 9, 1, 6), ...block(2, 5, 8, 2, 5), ...block(3, 6, 7, 3, 4),
  { x: 6.5, y: 3.5, z: 4 },
];

const near = (a: number, b: number) => Math.abs(a - b) < 1;

/** Free: nothing on top, and at least one long side open. */
export function isFree(t: Spot, all: readonly Spot[]): boolean {
  let left = false;
  let right = false;
  for (const o of all) {
    if (o === t) continue;
    if (o.z === t.z + 1 && near(o.x, t.x) && near(o.y, t.y)) return false;
    if (o.z === t.z && near(o.y, t.y)) {
      if (o.x === t.x - 1) left = true;
      if (o.x === t.x + 1) right = true;
    }
  }
  return !(left && right);
}

/** Any season matches any season, and any flower any flower. Everything else must be identical. */
export const matches = (a: string, b: string) => a === b || (a[0] === b[0] && (a[0] === "s" || a[0] === "f"));

function pairs(): [string, string][] {
  const plain = [...["b", "c", "d"].flatMap((s) => Array.from({ length: 9 }, (_, i) => `${s}${i + 1}`)), "w1", "w2", "w3", "w4", "g1", "g2", "g3"];
  return [...plain.flatMap((f): [string, string][] => [[f, f], [f, f]]), ["s1", "s2"], ["s3", "s4"], ["f1", "f2"], ["f3", "f4"]];
}

/**
 * GUARANTEE: every board can be cleared.
 * WHY: we take the bare turtle apart two free spots at a time and give each pair matching
 *      faces. Replaying those same removals is, by construction, a complete solution.
 */
export function build(seed: number): { tiles: Tile[]; solution: [number, number][] } {
  const random = seeded(seed);
  for (;;) {
    let rest: Spot[] = [...TURTLE];
    const faces = shuffle(pairs(), random);
    const tiles: Tile[] = [];
    const solution: [number, number][] = [];
    while (rest.length) {
      const [a, b] = shuffle(rest.filter((t) => isFree(t, rest)), random);
      if (!b) break; // Only a single stack is left: start over.
      const [fa, fb] = shuffle(faces[solution.length], random);
      const id = tiles.length;
      tiles.push({ ...a, id, face: fa }, { ...b, id: id + 1, face: fb });
      solution.push([id, id + 1]);
      rest = rest.filter((t) => t !== a && t !== b);
    }
    if (!rest.length) return { tiles, solution };
  }
}

export function hint(tiles: Tile[]): [Tile, Tile] | null {
  const free = tiles.filter((t) => isFree(t, tiles));
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++) if (matches(free[i].face, free[j].face)) return [free[i], free[j]];
  return null;
}

/** Preserve the layout and face counts, reserving one legal move. */
export function reshuffle(tiles: Tile[], seed: number): Tile[] {
  const random = seeded(seed);
  const [a, b] = shuffle(tiles.filter(t => isFree(t, tiles)), random);
  if (!b) return tiles;
  const faces = shuffle(tiles.map(t => t.face), random);
  const first = faces.pop()!;
  const index = faces.findIndex(face => matches(first, face));
  if (index < 0) return tiles;
  const [second] = faces.splice(index, 1);
  return tiles.map(t => ({ ...t, face: t === a ? first : t === b ? second : faces.pop()! }));
}

export function availableMatches(tiles: Tile[]) {
  const free = tiles.filter(t => isFree(t, tiles));
  return free.reduce((total, t, i) => total + free.slice(i + 1).filter(other => matches(t.face, other.face)).length, 0);
}
