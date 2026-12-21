/**
 * Backgammon. Points are 0 to 23. Positive counts are yours and move down to 0; negative
 * counts are the computer's and move up to 23. Off the board, "from" is the bar (24 or -1)
 * and "to" is past the end (below 0 or above 23).
 */
export type Side = 0 | 1;
export interface Table {
  points: number[];
  bar: [number, number];
  off: [number, number];
}
export interface Step {
  from: number;
  to: number;
  die: number;
}

export const opening = (): Table => {
  const points = Array<number>(24).fill(0);
  for (const [at, n] of [[23, 2], [12, 5], [7, 3], [5, 5]]) {
    points[at] = n;
    points[23 - at] = -n;
  }
  return { points, bar: [0, 0], off: [0, 0] };
};

const sign = (side: Side) => (side === 0 ? 1 : -1);
export const mine = (t: Table, side: Side, at: number) => Math.max(0, t.points[at] * sign(side));
export const barPoint = (side: Side) => (side === 0 ? 24 : -1);
/** Distance left to run from a point. */
const distance = (side: Side, at: number) => (side === 0 ? at + 1 : 24 - at);

export function steps(t: Table, side: Side, die: number): Step[] {
  const way = -sign(side);
  const blocked = (at: number) => mine(t, side === 0 ? 1 : 0, at) > 1;
  if (t.bar[side]) {
    const to = barPoint(side) + way * die;
    return blocked(to) ? [] : [{ from: barPoint(side), to, die }];
  }
  const own = t.points.flatMap((_, at) => (mine(t, side, at) ? [at] : []));
  const furthest = Math.max(...own.map((at) => distance(side, at)), 0);
  return own.flatMap((from) => {
    const to = from + way * die;
    if (to >= 0 && to < 24) return blocked(to) ? [] : [{ from, to, die }];
    // Bearing off: everyone must be home, and a bigger die only lifts the furthest man.
    const exact = distance(side, from) === die;
    return furthest <= 6 && (exact || distance(side, from) === furthest) ? [{ from, to, die }] : [];
  });
}

export function apply(t: Table, side: Side, { from, to }: Step): Table {
  const points = [...t.points];
  const bar: Table["bar"] = [...t.bar];
  const off: Table["off"] = [...t.off];
  if (from === barPoint(side)) bar[side]--;
  else points[from] -= sign(side);
  if (to < 0 || to > 23) off[side]++;
  else {
    if (points[to] === -sign(side)) {
      points[to] = 0;
      bar[side === 0 ? 1 : 0]++;
    }
    points[to] += sign(side);
  }
  return { points, bar, off };
}

export const diceOf = (a: number, b: number) => (a === b ? [a, a, a, a] : [a, b]);

/** Every complete turn. You must use as many dice as you can, and the larger if only one fits. */
export function turns(t: Table, side: Side, dice: number[]): { steps: Step[]; table: Table }[] {
  const found = new Map<string, { steps: Step[]; table: Table }>();
  const seen = new Set<string>();
  const walk = (table: Table, left: number[], done: Step[]) => {
    const key = JSON.stringify([table, left, done[0]]);
    if (seen.has(key)) return;
    seen.add(key);
    let moved = false;
    for (const die of new Set(left)) {
      const at = left.indexOf(die);
      for (const step of steps(table, side, die)) {
        moved = true;
        walk(apply(table, side, step), [...left.slice(0, at), ...left.slice(at + 1)], [...done, step]);
      }
    }
    if (!moved && done.length) found.set(JSON.stringify([table, done[0]]), { steps: done, table });
  };
  walk(t, dice, []);
  const all = [...found.values()];
  const most = Math.max(0, ...all.map((x) => x.steps.length));
  const best = all.filter((x) => x.steps.length === most);
  if (most !== 1 || dice.length !== 2) return best;
  const high = best.filter((x) => x.steps[0].die === Math.max(...dice));
  return high.length ? high : best;
}

export const pips = (t: Table, side: Side) => t.points.reduce((n, _, at) => n + mine(t, side, at) * distance(side, at), t.bar[side] * 25);
export const backgammonWinner = (t: Table): Side | null => (t.off[0] === 15 ? 0 : t.off[1] === 15 ? 1 : null);

/** Race position, made points, and how exposed single men are. */
function evaluate(t: Table, side: Side): number {
  const foe: Side = side === 0 ? 1 : 0;
  let score = (pips(t, foe) - pips(t, side)) * 1 + t.off[side] * 8 + t.bar[foe] * 14;
  const contact = t.points.some((_, at) => mine(t, side, at) && t.points.some((__, o) => mine(t, foe, o) && distance(side, at) > distance(side, o))) || t.bar[foe] > 0;
  if (!contact) return score;
  for (let at = 0; at < 24; at++) {
    const n = mine(t, side, at);
    const d = distance(side, at);
    if (n >= 2) score += d <= 6 ? 9 : d <= 12 ? 5 : d >= 19 ? 5 : 2;
    if (n > 4) score -= (n - 4) * 2;
    if (n === 1) {
      // Chance of being hit, roughly: enemies within six count double.
      let danger = 0;
      for (let o = 0; o < 24; o++) if (mine(t, foe, o)) {
        const gap = distance(side, at) - distance(side, o);
        if (gap > 0) danger += gap <= 6 ? 2 : gap <= 12 ? 0.6 : 0;
      }
      if (t.bar[foe]) danger += d <= 6 ? 2 : 0;
      score -= danger * (2 + (25 - d) * 0.28);
    }
  }
  return score;
}

/** `level` 0 to 1: lower levels sometimes settle for a weaker move. */
export function chooseTurn(t: Table, side: Side, dice: number[], level: number, random: () => number): Step[] {
  const ranked = turns(t, side, dice).map((x) => ({ ...x, score: evaluate(x.table, side) + (random() - 0.5) * 40 * (1 - level) }));
  return ranked.sort((a, b) => b.score - a.score)[0]?.steps ?? [];
}

/** A gammon requires no opposing men borne off. A man still on the bar or
 * in the winner's home board raises it to a backgammon. */
export function gamePoints(table: Table) {
  const winner = backgammonWinner(table);
  if (winner === null) return 0;
  const loser = winner === 0 ? 1 : 0;
  if (table.off[loser]) return 1;
  return table.bar[loser] || table.points.some((_, i) => distance(winner, i) <= 6 && mine(table, loser, i)) ? 3 : 2;
}
