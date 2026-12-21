/** Chess rules and a small alpha-beta player. Squares are 0 (a8) to 63 (h1). */

export type Color = "w" | "b";
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export type Piece = `${Color}${Kind}`;
export interface Move {
  from: number;
  to: number;
  promotion?: Kind;
}
export interface Position {
  board: (Piece | null)[];
  turn: Color;
  /** Any of K, Q, k, q */
  castling: string;
  enPassant: number | null;
  halfmoves: number;
}

export function fromFen(fen: string): Position {
  const [rows, turn, castling, ep, half] = fen.split(" ");
  const board = rows.split("/").flatMap((r) =>
    [...r].flatMap((ch): (Piece | null)[] => (/\d/.test(ch) ? Array(Number(ch)).fill(null) : [`${ch === ch.toUpperCase() ? "w" : "b"}${ch.toLowerCase()}` as Piece])),
  );
  return { board, turn: turn as Color, castling: castling === "-" ? "" : castling, enPassant: ep === "-" ? null : ep.charCodeAt(0) - 97 + (8 - Number(ep[1])) * 8, halfmoves: Number(half ?? 0) };
}

export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const other = (c: Color): Color => (c === "w" ? "b" : "w");
export const squareName = (i: number) => `${"abcdefgh"[i % 8]}${8 - (i >> 3)}`;

const STRAIGHT = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const ALL = [...STRAIGHT, ...DIAGONAL];

function step(i: number, dx: number, dy: number): number {
  const x = (i & 7) + dx;
  const y = (i >> 3) + dy;
  return x >= 0 && x < 8 && y >= 0 && y < 8 ? y * 8 + x : -1;
}

export function attacked(board: Position["board"], sq: number, by: Color): boolean {
  const pawn = by === "w" ? 1 : -1;
  for (const dx of [-1, 1]) {
    const n = step(sq, dx, pawn);
    if (n >= 0 && board[n] === `${by}p`) return true;
  }
  for (const [dx, dy] of JUMPS) {
    const n = step(sq, dx, dy);
    if (n >= 0 && board[n] === `${by}n`) return true;
  }
  for (const [dirs, slider] of [[STRAIGHT, "r"], [DIAGONAL, "b"]] as const)
    for (const [dx, dy] of dirs) {
      let n = step(sq, dx, dy);
      if (n >= 0 && board[n] === `${by}k`) return true;
      while (n >= 0) {
        const p = board[n];
        if (p) {
          if (p[0] === by && (p[1] === slider || p[1] === "q")) return true;
          break;
        }
        n = step(n, dx, dy);
      }
    }
  return false;
}

export const inCheck = (p: Position, color: Color = p.turn) => attacked(p.board, p.board.indexOf(`${color}k`), other(color));

function pseudo(p: Position, capturesOnly = false): Move[] {
  const out: Move[] = [];
  const { board, turn } = p;
  const forward = turn === "w" ? -1 : 1;
  const pawnTo = (from: number, to: number) => {
    const y = to >> 3;
    if (y === 0 || y === 7) for (const promotion of ["q", "r", "b", "n"] as const) out.push({ from, to, promotion });
    else out.push({ from, to });
  };
  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (!piece || piece[0] !== turn) continue;
    const kind = piece[1] as Kind;
    if (kind === "p") {
      const one = step(from, 0, forward);
      if (!capturesOnly && one >= 0 && !board[one]) {
        pawnTo(from, one);
        const two = step(one, 0, forward);
        if (from >> 3 === (turn === "w" ? 6 : 1) && !board[two]) out.push({ from, to: two });
      }
      for (const dx of [-1, 1]) {
        const to = step(from, dx, forward);
        if (to >= 0 && ((board[to] && board[to]![0] !== turn) || to === p.enPassant)) pawnTo(from, to);
      }
      continue;
    }
    const slides = kind === "b" || kind === "r" || kind === "q";
    for (const [dx, dy] of kind === "n" ? JUMPS : kind === "b" ? DIAGONAL : kind === "r" ? STRAIGHT : ALL) {
      let to = step(from, dx, dy);
      while (to >= 0) {
        const target = board[to];
        if (target ? target[0] !== turn : !capturesOnly) out.push({ from, to });
        if (target || !slides) break;
        to = step(to, dx, dy);
      }
    }
    if (kind === "k" && !capturesOnly) {
      const enemy = other(turn);
      const [short, long] = turn === "w" ? ["K", "Q"] : ["k", "q"];
      if (p.castling.includes(short) && !board[from + 1] && !board[from + 2] && !attacked(board, from, enemy) && !attacked(board, from + 1, enemy)) out.push({ from, to: from + 2 });
      if (p.castling.includes(long) && !board[from - 1] && !board[from - 2] && !board[from - 3] && !attacked(board, from, enemy) && !attacked(board, from - 1, enemy)) out.push({ from, to: from - 2 });
    }
  }
  return out;
}

const CORNERS: Record<number, string> = { 0: "q", 7: "k", 56: "Q", 63: "K", 4: "kq", 60: "KQ" };

export function play(p: Position, m: Move): Position {
  const board = [...p.board];
  const piece = board[m.from]!;
  const kind = piece[1];
  const captured = board[m.to];
  board[m.to] = m.promotion ? (`${p.turn}${m.promotion}` as Piece) : piece;
  board[m.from] = null;
  if (kind === "p" && m.to === p.enPassant) board[m.to + (p.turn === "w" ? 8 : -8)] = null;
  if (kind === "k" && Math.abs(m.to - m.from) === 2) {
    const [rook, land] = m.to > m.from ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1];
    board[land] = board[rook];
    board[rook] = null;
  }
  const lost = (CORNERS[m.from] ?? "") + (CORNERS[m.to] ?? "");
  return {
    board,
    turn: other(p.turn),
    castling: lost ? [...p.castling].filter((c) => !lost.includes(c)).join("") : p.castling,
    enPassant: kind === "p" && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : null,
    halfmoves: kind === "p" || captured ? 0 : p.halfmoves + 1,
  };
}

export const legalMoves = (p: Position, capturesOnly = false) => pseudo(p, capturesOnly).filter((m) => !inCheck(play(p, m), p.turn));

/** Two positions are "the same" for the repetition rule if this matches. */
export const signature = (p: Position) => `${p.board.map((x) => x ?? "-").join("")}${p.turn}${p.castling}${p.enPassant}`;

export type Result = "checkmate" | "stalemate" | "draw" | null;

export function result(p: Position, history: string[] = []): Result {
  if (!legalMoves(p).length) return inCheck(p) ? "checkmate" : "stalemate";
  const men = p.board.filter((x) => x && x[1] !== "k");
  const bare = men.length === 0 || (men.length === 1 && (men[0]![1] === "b" || men[0]![1] === "n"));
  const now = signature(p);
  return bare || p.halfmoves >= 100 || history.filter((h) => h === now).length >= 3 ? "draw" : null;
}

/** Counts every line of play to a depth. The true totals are published, so this checks the rules exactly. */
export function perft(p: Position, depth: number): number {
  if (depth === 0) return 1;
  const moves = legalMoves(p);
  return depth === 1 ? moves.length : moves.reduce((n, m) => n + perft(play(p, m), depth - 1), 0);
}

/* ── The computer player ─────────────────────────────────────────────────── */

const VALUE: Record<Kind, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const centre = (i: number) => 3.5 - Math.max(Math.abs((i & 7) - 3.5), Math.abs((i >> 3) - 3.5));

/** Material, plus a nudge towards the centre, advanced pawns and a tucked-away king. */
function evaluate(p: Position): number {
  let score = 0;
  let heavy = 0;
  let pawns = 0;
  const king = { w: 0, b: 0 };
  p.board.forEach((x, i) => {
    if (!x) return;
    if (x[1] === "k") king[x[0] as Color] = i;
    else if (x[1] === "p") pawns++;
    else heavy++;
  });
  for (let i = 0; i < 64; i++) {
    const x = p.board[i];
    if (!x) continue;
    const kind = x[1] as Kind;
    const advance = x[0] === "w" ? 6 - (i >> 3) : (i >> 3) - 1;
    const place = kind === "p" ? advance * 5 + centre(i) * 5 : kind === "n" ? centre(i) * 12 : kind === "b" ? centre(i) * 7 : kind === "q" ? centre(i) * 2 : kind === "k" ? centre(i) * (heavy > 6 ? -14 : 9) : 0;
    score += (x[0] === p.turn ? 1 : -1) * (VALUE[kind] + place);
  }
  // Nearly won: checkmate needs the losing king at the edge with the other king close by.
  if (heavy <= 3 && pawns === 0 && Math.abs(score) > 250) {
    const winner = score > 0 ? p.turn : other(p.turn);
    const [mine, theirs] = [king[winner], king[other(winner)]];
    const apart = Math.abs((mine & 7) - (theirs & 7)) + Math.abs((mine >> 3) - (theirs >> 3));
    score += Math.sign(score) * ((3 - centre(theirs)) * 25 + (14 - apart) * 8);
  }
  return score;
}

const MATE = 100_000;
class OutOfTime extends Error {}

const ordered = (p: Position, moves: Move[]) => {
  const worth = (m: Move) => (p.board[m.to] ? 10 * VALUE[p.board[m.to]![1] as Kind] - VALUE[p.board[m.from]![1] as Kind] : 0) + (m.promotion === "q" ? 900 : 0);
  return moves.map((m) => [m, worth(m)] as const).sort((a, b) => b[1] - a[1]).map(([m]) => m);
};

function search(p: Position, depth: number, alpha: number, beta: number, ply: number, deadline: number): number {
  if (performance.now() > deadline) throw new OutOfTime();
  if (depth <= 0) {
    // Keep looking at captures until things are quiet, so it never stops mid-exchange.
    const quiet = evaluate(p);
    if (quiet >= beta || depth < -4) return quiet;
    let best = quiet;
    for (const m of ordered(p, legalMoves(p, true))) {
      best = Math.max(best, -search(play(p, m), depth - 1, -beta, -Math.max(alpha, best), ply + 1, deadline));
      if (best >= beta) break;
    }
    return best;
  }
  const moves = legalMoves(p);
  if (!moves.length) return inCheck(p) ? ply - MATE : 0;
  if (p.halfmoves >= 100) return 0;
  let best = -Infinity;
  for (const m of ordered(p, moves)) {
    best = Math.max(best, -search(play(p, m), depth - 1, -beta, -Math.max(alpha, best), ply + 1, deadline));
    if (best >= beta) break;
  }
  return best;
}

/**
 * Looks one move deeper at a time until the depth or the clock runs out. Always returns a
 * legal move if there is one. `seen` holds the signatures of earlier positions: going back
 * to one counts as a draw, so it repeats moves only when it is losing.
 */
export function think(p: Position, maxDepth: number, ms: number, random: () => number = Math.random, seen: string[] = []): Move | null {
  const deadline = performance.now() + ms;
  let moves = ordered(p, legalMoves(p));
  if (!moves.length) return null;
  let choice = moves[0];
  const repeats = new Set(moves.filter((m) => seen.includes(signature(play(p, m)))));
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const scored = moves.map((m) => ({ m, score: repeats.has(m) ? 0 : -search(play(p, m), depth - 1, -Infinity, Infinity, 1, deadline) }));
      scored.sort((a, b) => b.score - a.score);
      // Among near-equal moves pick one at random, so games differ.
      const close = scored.filter((s) => s.score >= scored[0].score - 8);
      choice = close[Math.floor(random() * close.length)].m;
      moves = scored.map((s) => s.m);
      if (scored[0].score > MATE / 2) break;
    } catch (e) {
      if (e instanceof OutOfTime) break;
      throw e;
    }
  }
  return choice;
}
