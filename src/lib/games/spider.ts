import { isRun, last, shuffledDeck, transfer, type Card, type CardRules, type Piles, type Suit } from "./cards.ts";

const COLUMNS = Array.from({ length: 10 }, (_, i) => `t${i}`);
const sameSuit = (a: Card, b: Card) => a.suit === b.suit;

/** Clears a finished King-to-Ace run in one suit, and turns over what it uncovered. */
function settle(piles: Piles, column: string): { piles: Piles; cleared: boolean } {
  let next = piles;
  let cleared = false;
  const run = next[column].slice(-13);
  if (run.length === 13 && run[0].rank === 13 && isRun(run, sameSuit)) {
    const done = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `f${i}`).find((f) => !next[f].length)!;
    next = transfer(next, column, next[column].length - 13, done);
    cleared = true;
  }
  const bare = last(next[column]);
  if (bare && !bare.up) next = { ...next, [column]: [...next[column].slice(0, -1), { ...bare, up: true }] };
  return { piles: next, cleared };
}

/** Spider Solitaire, two decks. Piles: s stock, f0-f7 finished runs, t0-t9 columns. */
export const spider: CardRules = {
  deal(seed, option) {
    const suits = Array.from({ length: 8 }, (_, i) => (i % option) as Suit);
    const deck = shuffledDeck(seed, suits);
    const piles: Piles = {};
    for (let f = 0; f < 8; f++) piles[`f${f}`] = [];
    COLUMNS.forEach((t, i) => {
      const n = i < 4 ? 6 : 5;
      piles[t] = deck.splice(0, n).map((c, j) => ({ ...c, up: j === n - 1 }));
    });
    piles.s = deck;
    return { piles, moves: 0, score: 500, option };
  },
  canPick: (s, from, index) => from[0] === "t" && index < s.piles[from].length && isRun(s.piles[from].slice(index), sameSuit),
  canDrop(s, from, index, to) {
    if (from === to || to[0] !== "t" || !this.canPick(s, from, index)) return false;
    const top = last(s.piles[to]);
    return !top || (top.up && top.rank === s.piles[from][index].rank + 1);
  },
  move(s, from, index, to) {
    const uncovered = settle(transfer(s.piles, from, index, to), from);
    const { piles, cleared } = settle(uncovered.piles, to);
    return { ...s, piles, moves: s.moves + 1, score: Math.max(0, s.score - 1 + (cleared ? 100 : 0)) };
  },
  /** Ten new cards, one per column. As in the original, no column may be empty. */
  draw(s) {
    if (!s.piles.s.length || COLUMNS.some((t) => !s.piles[t].length)) return s;
    const stock = [...s.piles.s];
    let piles: Piles = { ...s.piles };
    let score = s.score;
    for (const t of COLUMNS) piles[t] = [...piles[t], { ...stock.pop()!, up: true }];
    piles.s = stock;
    for (const t of COLUMNS) {
      const settled = settle(piles, t);
      piles = settled.piles;
      if (settled.cleared) score += 100;
    }
    return { ...s, piles, moves: s.moves + 1, score };
  },
  won: (s) => [0, 1, 2, 3, 4, 5, 6, 7].every((i) => s.piles[`f${i}`].length === 13),
};
