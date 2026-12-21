import { alternating, fitsFoundation, isRun, last, shuffledDeck, transfer, type CardRules, type CardState, type Piles } from "./cards.ts";

/**
 * How many cards may move at once. With F free cells and E spare empty columns that is
 * (F + 1) * 2^E: F + 1 cards fit through the cells, and each empty column doubles it by
 * holding one half of the run while the other half moves.
 */
export function runLimit(s: CardState, to: string) {
  const cells = [0, 1, 2, 3].filter((i) => !s.piles[`c${i}`].length).length;
  const spare = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => `t${i}` !== to && !s.piles[`t${i}`].length).length;
  return (cells + 1) * 2 ** spare;
}

/** Piles: c0-c3 free cells, f0-f3 foundations, t0-t7 columns. Every card is face up. */
export const freecell: CardRules = {
  deal(seed, option) {
    const piles: Piles = { c0: [], c1: [], c2: [], c3: [], f0: [], f1: [], f2: [], f3: [] };
    for (let t = 0; t < 8; t++) piles[`t${t}`] = [];
    shuffledDeck(seed).forEach((c, i) => piles[`t${i % 8}`].push({ ...c, up: true }));
    return { piles, moves: 0, score: 0, option };
  },
  canPick(s, from, index) {
    const run = s.piles[from].slice(index);
    if (!run.length || from[0] === "f") return false;
    return from[0] === "c" || isRun(run, alternating);
  },
  canDrop(s, from, index, to) {
    if (from === to || !this.canPick(s, from, index)) return false;
    const run = s.piles[from].slice(index);
    const top = last(s.piles[to]);
    if (to[0] === "c") return run.length === 1 && !top;
    if (to[0] === "f") return run.length === 1 && fitsFoundation(s.piles[to], run[0]);
    if (run.length > runLimit(s, to)) return false;
    return !top || (top.rank === run[0].rank + 1 && alternating(top, run[0]));
  },
  move(s, from, index, to) {
    return { ...s, piles: transfer(s.piles, from, index, to), moves: s.moves + 1, score: s.score + (to[0] === "f" ? 10 : 0) };
  },
  won: (s) => [0, 1, 2, 3].every((i) => s.piles[`f${i}`].length === 13),
};
