/** Checkers (American rules) on an 8x8 board. White is you and moves up, towards square 0. */
export type Man = "w" | "r" | "W" | "R";
export type Team = "w" | "r";
export interface Draughts {
  board: (Man | null)[];
  turn: Team;
  /** Turns since a capture or a man moved. */
  quiet: number;
}
export interface Hop {
  from: number;
  to: number;
  /** Every square landed on, in order, ending with `to` */
  path: number[];
  taken: number[];
}

export const teamOf = (m: Man) => m.toLowerCase() as Team;
export const isKing = (m: Man) => m === "W" || m === "R";

export const setUp = (): Draughts => ({
  board: Array.from({ length: 64 }, (_, i) => (((i >> 3) + i) % 2 === 0 ? null : i < 24 ? "r" : i >= 40 ? "w" : null)),
  turn: "r",
  quiet: 0,
});

const go = (i: number, dx: number, dy: number) => {
  const x = (i & 7) + dx;
  const y = (i >> 3) + dy;
  return x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;
};
const ways = (m: Man) => (isKing(m) ? [-1, 1] : [teamOf(m) === "w" ? -1 : 1]);
const homeRow = (m: Man, at: number) => (teamOf(m) === "w" ? at < 8 : at >= 56);

function jumps(board: Draughts["board"], m: Man, from: number, at: number, path: number[], taken: number[]): Hop[] {
  const out: Hop[] = [];
  for (const dy of ways(m))
    for (const dx of [-1, 1]) {
      const over = go(at, dx, dy);
      const to = go(at, dx * 2, dy * 2);
      if (to < 0 || !board[over] || teamOf(board[over]!) === teamOf(m) || taken.includes(over) || (board[to] && to !== from)) continue;
      const hop = { from, to, path: [...path, to], taken: [...taken, over] };
      // Reaching the far row crowns a man and ends the turn.
      const more = !isKing(m) && homeRow(m, to) ? [] : jumps(board, m, from, to, hop.path, hop.taken);
      out.push(...(more.length ? more : [hop]));
    }
  return out;
}

/** If you can jump, you must, and you must finish the whole chain. */
export function hops(d: Draughts): Hop[] {
  const own = d.board.flatMap((m, i) => (m && teamOf(m) === d.turn ? [i] : []));
  const takes = own.flatMap((i) => jumps(d.board, d.board[i]!, i, i, [], []));
  if (takes.length) return takes;
  return own.flatMap((from) =>
    ways(d.board[from]!).flatMap((dy) =>
      [-1, 1].flatMap((dx) => {
        const to = go(from, dx, dy);
        return to >= 0 && !d.board[to] ? [{ from, to, path: [to], taken: [] }] : [];
      }),
    ),
  );
}

export function hop(d: Draughts, h: Hop): Draughts {
  const board = [...d.board];
  const m = board[h.from]!;
  board[h.from] = null;
  for (const t of h.taken) board[t] = null;
  board[h.to] = homeRow(m, h.to) ? (m.toUpperCase() as Man) : m;
  return { board, turn: d.turn === "w" ? "r" : "w", quiet: h.taken.length || !isKing(m) ? 0 : d.quiet + 1 };
}

export const draughtsResult = (d: Draughts): Team | "draw" | null => (!hops(d).length ? (d.turn === "w" ? "r" : "w") : d.quiet >= 80 ? "draw" : null);

export function countLines(d: Draughts, depth: number): number {
  const all = hops(d);
  return depth === 1 ? all.length : all.reduce((n, h) => n + countLines(hop(d, h), depth - 1), 0);
}

function evaluate(d: Draughts): number {
  let score = 0;
  const kings = { w: [] as number[], r: [] as number[] };
  let men = 0;
  d.board.forEach((m, i) => {
    if (!m) return;
    men++;
    const mine = teamOf(m) === d.turn ? 1 : -1;
    const row = i >> 3;
    if (isKing(m)) kings[teamOf(m)].push(i);
    const forward = teamOf(m) === "w" ? 7 - row : row;
    const middle = 3.5 - Math.abs((i & 7) - 3.5);
    score += mine * (isKing(m) ? 165 + (3.5 - Math.abs(row - 3.5)) * 3 + middle * 2 : 100 + forward * 3 + middle + (forward === 0 ? 9 : 0));
  });
  // Ahead with few men left: close in and trade, instead of wandering.
  if (men <= 8 && Math.abs(score) > 90) {
    const ahead = score > 0 ? d.turn : d.turn === "w" ? "r" : "w";
    const behind = ahead === "w" ? "r" : "w";
    const prey = d.board.flatMap((m, i) => (m && teamOf(m) === behind ? [i] : []));
    let gap = 0;
    for (const k of kings[ahead]) gap += Math.min(...prey.map((p) => Math.max(Math.abs((k & 7) - (p & 7)), Math.abs((k >> 3) - (p >> 3)))));
    score += Math.sign(score) * ((12 - men) * 6 - gap * 5);
  }
  return score;
}

class OutOfTime extends Error {}

function search(d: Draughts, depth: number, alpha: number, beta: number, ply: number, deadline: number): number {
  if (performance.now() > deadline) throw new OutOfTime();
  const all = hops(d);
  if (!all.length) return ply - 10_000;
  if (d.quiet >= 80) return 0;
  // Never judge a position in the middle of an exchange.
  if (depth <= 0 && !all[0].taken.length) return evaluate(d);
  let best = -Infinity;
  for (const h of all) {
    best = Math.max(best, -search(hop(d, h), depth - 1, -beta, -Math.max(alpha, best), ply + 1, deadline));
    if (best >= beta) break;
  }
  return best;
}

export function thinkHop(d: Draughts, maxDepth: number, ms: number, random: () => number): Hop | null {
  const deadline = performance.now() + ms;
  let all = hops(d);
  if (all.length < 2) return all[0] ?? null;
  let choice = all[0];
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const scored = all.map((h) => ({ h, score: -search(hop(d, h), depth - 1, -Infinity, Infinity, 1, deadline) })).sort((a, b) => b.score - a.score);
      const close = scored.filter((s) => s.score >= scored[0].score - 3);
      choice = close[Math.floor(random() * close.length)].h;
      all = scored.map((s) => s.h);
    } catch (e) {
      if (e instanceof OutOfTime) break;
      throw e;
    }
  }
  return choice;
}
