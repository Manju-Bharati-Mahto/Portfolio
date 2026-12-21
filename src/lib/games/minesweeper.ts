import { seeded, shuffle } from "./random.ts";

export const LEVELS = {
  beginner: { label: "Beginner", w: 9, h: 9, mines: 10 },
  intermediate: { label: "Intermediate", w: 16, h: 16, mines: 40 },
  advanced: { label: "Advanced", w: 30, h: 16, mines: 99 },
} as const;
export type Level = keyof typeof LEVELS;

export interface Field {
  w: number;
  h: number;
  mines: number;
  /** Empty until the first click, so that click can never lose. */
  mined: boolean[];
  open: boolean[];
  flags: boolean[];
  status: "ready" | "playing" | "won" | "lost";
  hit: number | null;
}

export const newField = ({ w, h, mines }: { w: number; h: number; mines: number }): Field => {
  const none = () => Array<boolean>(w * h).fill(false);
  return { w, h, mines, mined: none(), open: none(), flags: none(), status: "ready", hit: null };
};

export function neighbours(f: Pick<Field, "w" | "h">, i: number): number[] {
  const [x, y] = [i % f.w, Math.floor(i / f.w)];
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      if ((dx || dy) && x + dx >= 0 && x + dx < f.w && y + dy >= 0 && y + dy < f.h) out.push(i + dy * f.w + dx);
  return out;
}

export const count = (f: Field, i: number) => neighbours(f, i).filter((n) => f.mined[n]).length;

function uncover(f: Field, from: number[]): Field {
  const open = [...f.open];
  const queue = from.filter((i) => !f.flags[i] && !open[i]);
  let hit: number | null = null;
  while (queue.length) {
    const i = queue.pop()!;
    if (open[i]) continue;
    open[i] = true;
    if (f.mined[i]) hit = i;
    else if (count(f, i) === 0) queue.push(...neighbours(f, i).filter((n) => !open[n] && !f.flags[n]));
  }
  const status = hit !== null ? "lost" : open.filter(Boolean).length === f.w * f.h - f.mines ? "won" : "playing";
  return { ...f, open, hit, status, flags: status === "won" ? [...f.mined] : f.flags };
}

/** Opens a square. On the first click the mines are laid everywhere except on and around it. */
export function dig(f: Field, i: number, seed: number): Field {
  if (f.status === "won" || f.status === "lost" || f.flags[i] || f.open[i]) return f;
  if (f.status !== "ready") return uncover(f, [i]);
  const keep = new Set([i, ...neighbours(f, i)]);
  const free = Array.from({ length: f.w * f.h }, (_, n) => n).filter((n) => !keep.has(n));
  const mined = Array<boolean>(f.w * f.h).fill(false);
  for (const n of shuffle(free, seeded(seed)).slice(0, f.mines)) mined[n] = true;
  return uncover({ ...f, mined }, [i]);
}

export function toggleFlag(f: Field, i: number): Field {
  if (f.open[i] || f.status === "won" || f.status === "lost") return f;
  const flags = [...f.flags];
  flags[i] = !flags[i];
  return { ...f, flags };
}

/** Clicking a number whose flags are all placed opens everything else around it. */
export function chord(f: Field, i: number): Field {
  if (f.status !== "playing" || !f.open[i]) return f;
  const around = neighbours(f, i);
  return around.filter((n) => f.flags[n]).length === count(f, i) ? uncover(f, around) : f;
}
