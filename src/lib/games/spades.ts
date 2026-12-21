import { shuffledDeck, type Card } from "./cards.ts";
import { power } from "./hearts.ts";

/** You (0) and North (2) are partners against West (1) and East (3). */
export interface SpadesState {
  hands: Card[][];
  bids: (number | null)[];
  won: number[];
  trick: { seat: number; card: Card }[];
  turn: number;
  broken: boolean;
  /** Points and overtricks ("bags") per team: [you and North, West and East] */
  scores: [number, number];
  bags: [number, number];
  /** What each team made of the hand just finished. */
  last: [number, number];
  round: number;
  phase: "bid" | "play" | "trick" | "hand" | "over";
}

const SPADES = 0;
const ORDER = [3, 1, 0, 2];
const tidy = (hand: Card[]) => [...hand].sort((a, b) => ORDER[a.suit] - ORDER[b.suit] || power(a) - power(b));
export const team = (seat: number): 0 | 1 => (seat % 2 === 0 ? 0 : 1);
export const SPADES_TARGET = 500;
const BUST = -300;

export function dealSpades(seed: number, before?: SpadesState): SpadesState {
  const deck = shuffledDeck(seed).map((c) => ({ ...c, up: true }));
  const round = before ? before.round + 1 : 0;
  return {
    hands: [0, 1, 2, 3].map((s) => tidy(deck.slice(s * 13, s * 13 + 13))),
    bids: [null, null, null, null],
    won: [0, 0, 0, 0],
    trick: [],
    turn: (round + 1) % 4,
    broken: false,
    scores: before?.scores ?? [0, 0],
    bags: before?.bags ?? [0, 0],
    last: [0, 0],
    round,
    phase: "bid",
  };
}

/** Everyone bids once, in turn. A bid of zero is "nil": a promise to take nothing. */
export function bid(s: SpadesState, n: number): SpadesState {
  const bids = s.bids.map((b, i) => (i === s.turn ? Math.max(0, Math.min(13, Math.round(n))) : b));
  return { ...s, bids, turn: (s.turn + 1) % 4, phase: bids.includes(null) ? "bid" : "play" };
}

/** Counts likely tricks: high cards, long spades, and short suits to ruff. */
export function chooseBid(hand: Card[]): number {
  const suits = [0, 1, 2, 3].map((s) => hand.filter((c) => c.suit === s));
  const has = (s: number, p: number) => suits[s].some((c) => power(c) === p);
  let n = 0;
  for (const s of [1, 2, 3]) {
    if (has(s, 14)) n += 1;
    if (has(s, 13) && suits[s].length > 1) n += 0.7;
    if (has(s, 12) && suits[s].length > 2) n += 0.25;
  }
  n += suits[SPADES].filter((c) => power(c) >= 12).length * 0.95 + Math.max(0, suits[SPADES].length - 3) * 0.8;
  if (suits[SPADES].length) n += [1, 2, 3].filter((s) => suits[s].length <= 1).length * 0.4;
  const safeNil = n < 0.5 && suits[SPADES].length <= 3 && suits[SPADES].every((c) => power(c) < 10);
  return safeNil ? 0 : Math.max(1, Math.round(n));
}

export function legalSpades(s: SpadesState, seat = s.turn): Card[] {
  const hand = s.hands[seat];
  if (s.trick.length) {
    const follow = hand.filter((c) => c.suit === s.trick[0].card.suit);
    return follow.length ? follow : hand;
  }
  const plain = hand.filter((c) => c.suit !== SPADES);
  return s.broken || !plain.length ? hand : plain;
}

const beats = (a: Card, b: Card) => (a.suit === b.suit ? power(a) > power(b) : a.suit === SPADES);
export const trickWinner = (trick: SpadesState["trick"]) => trick.reduce((best, t) => (beats(t.card, best.card) ? t : best));

export function playSpade(s: SpadesState, card: Card): SpadesState {
  const trick = [...s.trick, { seat: s.turn, card }];
  const done = trick.length === 4;
  return { ...s, hands: s.hands.map((h, i) => (i === s.turn ? h.filter((c) => c.id !== card.id) : h)), trick, broken: s.broken || card.suit === SPADES, turn: done ? s.turn : (s.turn + 1) % 4, phase: done ? "trick" : "play" };
}

/** 10 a trick bid and 1 for each extra, or minus 10 a trick if you fall short. Nil is worth 100 either way. */
export function scoreHand(s: SpadesState): Pick<SpadesState, "scores" | "bags" | "last"> {
  const scores: [number, number] = [...s.scores];
  const bags: [number, number] = [...s.bags];
  const last: [number, number] = [0, 0];
  for (const t of [0, 1] as const) {
    const seats = [t, t + 2];
    const want = seats.reduce((n, i) => n + (s.bids[i] ?? 0), 0);
    const got = seats.reduce((n, i) => n + s.won[i], 0);
    for (const i of seats) if (s.bids[i] === 0) last[t] += s.won[i] ? -100 : 100;
    if (want) last[t] += got >= want ? want * 10 + got - want : -want * 10;
    if (got > want) bags[t] += got - want;
    // Ten overtricks cost 100 points.
    if (bags[t] >= 10) {
      bags[t] -= 10;
      last[t] -= 100;
    }
    scores[t] += last[t];
  }
  return { scores, bags, last };
}

export function takeSpades(s: SpadesState): SpadesState {
  const { seat } = trickWinner(s.trick);
  const won = s.won.map((n, i) => n + (i === seat ? 1 : 0));
  const next: SpadesState = { ...s, trick: [], won, turn: seat, phase: "play" };
  if (next.hands.some((h) => h.length)) return next;
  const scored = { ...next, ...scoreHand(next) };
  const [a, b] = scored.scores;
  const ended = a !== b && (Math.max(a, b) >= SPADES_TARGET || Math.min(a, b) <= BUST);
  return { ...scored, phase: ended ? "over" : "hand" };
}

/** Wins cheaply while the team still needs tricks, and ducks once it has them. */
export function chooseSpade(s: SpadesState): Card {
  const seat = s.turn;
  const options = [...legalSpades(s)].sort((a, b) => (a.suit === SPADES ? 20 : 0) + power(a) - ((b.suit === SPADES ? 20 : 0) + power(b)));
  const low = options[0];
  const high = options[options.length - 1];
  const ally = (seat + 2) % 4;
  const nil = s.bids[seat] === 0 && !s.won[seat];
  const needed = (s.bids[seat] ?? 0) + (s.bids[ally] ?? 0) - s.won[seat] - s.won[ally];
  if (!s.trick.length) {
    if (nil) return low;
    return needed > 0 && high.suit !== SPADES && power(high) >= 13 ? high : needed > 0 && options.every((c) => c.suit === SPADES) ? high : low;
  }
  const best = trickWinner(s.trick);
  const losing = options.filter((c) => !beats(c, best.card));
  const winning = options.filter((c) => beats(c, best.card));
  if (nil) return losing[losing.length - 1] ?? low;
  const allySafe = best.seat === ally && (s.trick.length === 3 || power(best.card) >= 13 || best.card.suit === SPADES) && s.bids[ally] !== 0;
  if (needed <= 0 || allySafe || !winning.length) return losing[0] ?? low;
  return s.trick.length === 3 ? winning[0] : (winning.filter((c) => c.suit === s.trick[0].card.suit).pop() ?? winning[0]);
}
