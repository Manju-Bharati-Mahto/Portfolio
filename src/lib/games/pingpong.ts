/**
 * Table tennis. x runs across the table (-1 to 1) and y along it (0 is your end, 1 the
 * computer's). Each shot is a path from one end to the other, so the ball can never
 * skip through a bat between two frames.
 */
export const REACH = 0.24;
export const TARGET = 11;

export interface Rally {
  /** Where the shot started and where it will cross the far end */
  from: number;
  to: number;
  /** 1 towards the computer, -1 towards you */
  dir: 1 | -1;
  /** Progress of this shot, 0 to 1 */
  t: number;
  speed: number;
  you: number;
  cpu: number;
  /** Where the computer thinks the ball will land */
  guess: number;
  score: [number, number];
  hits: number;
  phase: "serve" | "rally" | "over";
  event: "hit" | "point" | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const newMatch = (): Rally => ({ from: 0, to: 0, dir: 1, t: 0, speed: 0.95, you: 0, cpu: 0, guess: 0, score: [0, 0], hits: 0, phase: "serve", event: null });

export const server = ([a, b]: Rally["score"]): 0 | 1 => (a >= TARGET - 1 && b >= TARGET - 1 ? ((a + b) % 2) as 0 | 1 : (Math.floor((a + b) / 2) % 2) as 0 | 1);

export const ballX = (s: Rally) => s.from + (s.to - s.from) * s.t;
export const ballY = (s: Rally) => (s.dir === 1 ? s.t : 1 - s.t);
/** Height: it leaves the bat, bounces once at 70% of the way, and rises again. */
export const ballZ = ({ t }: Rally) => (t < 0.7 ? 0.22 * (1 - t / 0.7) + 1.1 * (t / 0.7) * (1 - t / 0.7) : 1.5 * ((t - 0.7) / 0.3) * (1 - (t - 0.7) / 0.55) * 0.3);

/** Winner is the first to 11 with a lead of two. */
export const winner = ([a, b]: Rally["score"]): 0 | 1 | null => (Math.max(a, b) >= TARGET && Math.abs(a - b) >= 2 ? (a > b ? 0 : 1) : null);

export function serve(s: Rally, random: () => number): Rally {
  if (s.phase !== "serve") return s;
  const mine = server(s.score) === 0;
  const from = mine ? s.you : s.cpu;
  const to = clamp(random() * 1.4 - 0.7, -0.95, 0.95);
  return { ...s, from, to, dir: mine ? 1 : -1, t: 0, speed: 0.95, hits: 0, phase: "rally", event: "hit", guess: to + (random() - 0.5) * 0.3 };
}

/** Advances the match. `level` 0 to 1 makes the computer faster and surer. */
export function tick(s: Rally, seconds: number, you: number, level: number, random: () => number): Rally {
  const dt = clamp(seconds, 0, 0.05);
  const mine = clamp(you, -1, 1);
  // The computer tracks the ball at a limited speed, and drifts home while you are hitting.
  const aim = s.phase === "rally" && s.dir === 1 ? clamp(s.guess, -1, 1) : 0;
  const cpu = s.cpu + clamp(aim - s.cpu, -(0.8 + level) * dt, (0.8 + level) * dt);
  const base: Rally = { ...s, you: mine, cpu, event: null };
  if (s.phase !== "rally") return base;
  const t = s.t + s.speed * dt;
  if (t < 1) return { ...base, t };

  const bat = s.dir === 1 ? cpu : mine;
  const offset = s.to - bat;
  if (Math.abs(offset) <= REACH) {
    // Hitting off-centre sends the ball that way, like a real bat turned a little.
    const spread = s.dir === 1 ? random() * 1.7 - 0.85 : (offset / REACH) * 0.8 + s.to * 0.15 + (random() - 0.5) * 0.2;
    const to = clamp(spread, -0.95, 0.95);
    const wobble = (random() - 0.5) * (0.95 - level * 0.45);
    return { ...base, from: s.to, to, dir: s.dir === 1 ? -1 : 1, t: 0, speed: Math.min(2.1, s.speed * 1.045), hits: s.hits + 1, guess: to + wobble, event: "hit" };
  }
  const score: Rally["score"] = s.dir === 1 ? [s.score[0] + 1, s.score[1]] : [s.score[0], s.score[1] + 1];
  return { ...base, t: 1, score, phase: winner(score) === null ? "serve" : "over", event: "point" };
}
