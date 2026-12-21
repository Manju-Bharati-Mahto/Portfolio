import { shuffledDeck, type Card } from "./cards.ts";

/** Seat 0 is you, then clockwise: 1 left, 2 across, 3 right. */
export interface HeartsState {
  hands: Card[][];
  trick: { seat: number; card: Card }[];
  leader: number;
  turn: number;
  broken: boolean;
  tricks: number;
  /** Points taken this hand */
  taken: number[];
  totals: number[];
  round: number;
  phase: "pass" | "play" | "trick" | "hand" | "over";
}

const HEARTS = 1;
const isQueen = (c: Card) => c.suit === 0 && c.rank === 12;
/** Aces are high. */
export const power = (c: Card) => (c.rank === 1 ? 14 : c.rank);
export const points = (c: Card) => (c.suit === HEARTS ? 1 : isQueen(c) ? 13 : 0);
/** Left, right, across, then no passing. */
export const PASS = [1, 3, 2, 0];
const ORDER = [2, 3, 0, 1];
const tidy = (hand: Card[]) => [...hand].sort((a, b) => ORDER[a.suit] - ORDER[b.suit] || power(a) - power(b));

export function dealHearts(seed: number, totals = [0, 0, 0, 0], round = 0): HeartsState {
  const deck = shuffledDeck(seed).map((c) => ({ ...c, up: true }));
  const hands = [0, 1, 2, 3].map((s) => tidy(deck.slice(s * 13, s * 13 + 13)));
  const s: HeartsState = { hands, trick: [], leader: 0, turn: 0, broken: false, tricks: 0, taken: [0, 0, 0, 0], totals, round, phase: "pass" };
  return PASS[round % 4] === 0 ? begin(s) : s;
}

function begin(s: HeartsState): HeartsState {
  const seat = s.hands.findIndex((h) => h.some((c) => c.suit === 2 && c.rank === 2));
  return { ...s, leader: seat, turn: seat, phase: "play" };
}

export function legalCards(s: HeartsState, seat = s.turn): Card[] {
  const hand = s.hands[seat];
  const first = s.tricks === 0;
  if (!s.trick.length) {
    if (first) return hand.filter((c) => c.suit === 2 && c.rank === 2);
    const safe = hand.filter((c) => c.suit !== HEARTS);
    return s.broken || !safe.length ? hand : safe;
  }
  const follow = hand.filter((c) => c.suit === s.trick[0].card.suit);
  if (follow.length) return follow;
  const clean = first ? hand.filter((c) => !points(c)) : hand;
  return clean.length ? clean : hand;
}

/** The three cards a computer player gives away: the queen's friends, then its highest. */
export const choosePass = (hand: Card[]) => [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, 3);
const danger = (c: Card) => (c.suit === 0 && power(c) >= 12 ? 40 + power(c) : power(c) + (c.suit === HEARTS ? 3 : 0));

export function passCards(s: HeartsState, mine: Card[]): HeartsState {
  const shift = PASS[s.round % 4];
  const given = s.hands.map((h, seat) => (seat === 0 ? mine : choosePass(h)));
  const hands = s.hands.map((h, seat) => {
    const out = new Set(given[seat].map((c) => c.id));
    return tidy([...h.filter((c) => !out.has(c.id)), ...given[(seat + 4 - shift) % 4]]);
  });
  return begin({ ...s, hands });
}

export function winnerOf(trick: HeartsState["trick"]): number {
  return trick.reduce((best, t) => (t.card.suit === best.card.suit && power(t.card) > power(best.card) ? t : best)).seat;
}

export function playCard(s: HeartsState, card: Card): HeartsState {
  const hands = s.hands.map((h, i) => (i === s.turn ? h.filter((c) => c.id !== card.id) : h));
  const trick = [...s.trick, { seat: s.turn, card }];
  const done = trick.length === 4;
  return { ...s, hands, trick, broken: s.broken || card.suit === HEARTS, turn: done ? s.turn : (s.turn + 1) % 4, phase: done ? "trick" : "play" };
}

/** Hands the trick to its winner. After the thirteenth, adds up the scores. */
export function takeTrick(s: HeartsState): HeartsState {
  const seat = winnerOf(s.trick);
  const won = s.trick.reduce((n, t) => n + points(t.card), 0);
  const taken = s.taken.map((n, i) => (i === seat ? n + won : n));
  const next = { ...s, trick: [], taken, leader: seat, turn: seat, tricks: s.tricks + 1 };
  if (next.tricks < 13) return { ...next, phase: "play" };
  // Taking every point "shoots the moon": everyone else gets 26 instead.
  const moon = taken.indexOf(26);
  const scored = moon >= 0 ? taken.map((_, i) => (i === moon ? 0 : 26)) : taken;
  const totals = s.totals.map((n, i) => n + scored[i]);
  return { ...next, taken: scored, totals, phase: totals.some((n) => n >= 100) ? "over" : "hand" };
}

/** Duck under when possible, dump trouble when void, lead low. */
export function chooseCard(s: HeartsState): Card {
  const options = [...legalCards(s)].sort((a, b) => power(a) - power(b));
  const high = options[options.length - 1];
  if (!s.trick.length) return options.find((c) => !(c.suit === 0 && power(c) >= 12)) ?? options[0];
  const lead = s.trick[0].card.suit;
  if (options[0].suit !== lead) return [...options].sort((a, b) => danger(b) - danger(a))[0];
  const top = Math.max(...s.trick.filter((t) => t.card.suit === lead).map((t) => power(t.card)));
  const under = options.filter((c) => power(c) < top);
  if (under.length) return under.find(isQueen) ?? under[under.length - 1];
  const costly = s.trick.some((t) => points(t.card));
  const safe = options.filter((c) => !isQueen(c));
  if (s.trick.length === 3 && !costly) return safe[safe.length - 1] ?? high;
  return safe[0] ?? high;
}
