import { seeded, shuffle } from "./random.ts";

/** 0 spades, 1 hearts, 2 clubs, 3 diamonds: odd suits are red. */
export type Suit = 0 | 1 | 2 | 3;
export interface Card {
  id: number;
  rank: number;
  suit: Suit;
  up: boolean;
}
export type Piles = Record<string, Card[]>;

/** All three patience games share this shape, so one board component can play them all. */
export interface CardState {
  piles: Piles;
  recycles?: number;
  moves: number;
  score: number;
  /** Klondike: cards per draw. Spider: number of suits. */
  option: number;
}

export interface CardRules {
  deal(seed: number, option: number): CardState;
  /** May the run starting at `index` be picked up? */
  canPick(s: CardState, from: string, index: number): boolean;
  canDrop(s: CardState, from: string, index: number, to: string): boolean;
  move(s: CardState, from: string, index: number, to: string): CardState;
  /** Turn over, or deal from, the stock. */
  draw?(s: CardState): CardState;
  won(s: CardState): boolean;
}

export const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
export const SUIT_NAMES = ["Spades", "Hearts", "Clubs", "Diamonds"];
export const isRed = (c: Card) => c.suit % 2 === 1;
export const last = <T,>(pile: readonly T[]): T | undefined => pile[pile.length - 1];

export function shuffledDeck(seed: number, suits: Suit[] = [0, 1, 2, 3]): Card[] {
  const cards = suits.flatMap((suit, s) => Array.from({ length: 13 }, (_, i) => ({ id: s * 13 + i, rank: i + 1, suit, up: false })));
  return shuffle(cards, seeded(seed));
}

/** Each card one lower than the last, and passing `pair`. */
export const isRun = (cards: Card[], pair: (above: Card, below: Card) => boolean) =>
  cards.every((c, i) => c.up && (i === 0 || (cards[i - 1].rank === c.rank + 1 && pair(cards[i - 1], c))));

export const alternating = (a: Card, b: Card) => isRed(a) !== isRed(b);

export const fitsFoundation = (pile: Card[], card: Card) =>
  pile.length ? last(pile)!.suit === card.suit && last(pile)!.rank === card.rank - 1 : card.rank === 1;

/** Moves a run between piles without touching the original state. */
export function transfer(piles: Piles, from: string, index: number, to: string): Piles {
  return { ...piles, [from]: piles[from].slice(0, index), [to]: [...piles[to], ...piles[from].slice(index)] };
}

/** Where a tapped or double-clicked run should go: foundations first, then a pile with cards, then a space. */
export function bestTarget(rules: CardRules, s: CardState, from: string, index: number): string | null {
  if (!rules.canPick(s, from, index)) return null;
  const rank = (id: string) => (id[0] === "f" ? 0 : id[0] === "t" ? (s.piles[id].length ? 1 : 2) : 3);
  const options = Object.keys(s.piles).filter((to) => rules.canDrop(s, from, index, to));
  // Sliding a whole column into an empty one changes nothing.
  const useful = options.filter((to) => !(rank(to) === 2 && index === 0 && from[0] === "t"));
  return useful.sort((a, b) => rank(a) - rank(b))[0] ?? null;
}

/**
 * True once nothing is left to decide: no hidden cards, no stock, and every column already
 * in order. Spider has no cards to send up one by one, so there it is always false.
 */
export const canFinish = (rules: CardRules, s: CardState) =>
  !s.piles.s?.length &&
  !s.piles.w?.length &&
  Object.entries(s.piles).every(([id, pile]) => id[0] !== "t" || pile.every((c, i) => c.up && (i === 0 || pile[i - 1].rank >= c.rank))) &&
  findHint(rules, s, true) !== null;

export interface Hint {
  from: string;
  index: number;
  to: string;
}

/** The most useful legal move, or null. Skips moves that only shuffle a settled run about. */
export function findHint(rules: CardRules, s: CardState, foundationOnly = false): Hint | null {
  let best: (Hint & { worth: number }) | null = null;
  for (const from of Object.keys(s.piles)) {
    if (from[0] === "f") continue;
    const pile = s.piles[from];
    for (let index = 0; index < pile.length; index++) {
      const to = bestTarget(rules, s, from, index);
      if (!to || to[0] === "c" || (foundationOnly && to[0] !== "f")) continue;
      const under = pile[index - 1];
      const settled = from[0] === "t" && under?.up && under.rank === pile[index].rank + 1 && (under.suit === pile[index].suit || last(s.piles[to])?.suit !== pile[index].suit);
      const worth = to[0] === "f" ? 4 : under && !under.up ? 3 : from[0] !== "t" || (index === 0 && s.piles[to].length) ? 2 : settled ? 0 : 1;
      if (worth > (best?.worth ?? 0)) best = { from, index, to, worth };
    }
  }
  return best && { from: best.from, index: best.index, to: best.to };
}
