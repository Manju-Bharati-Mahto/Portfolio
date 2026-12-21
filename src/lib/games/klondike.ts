import { alternating, fitsFoundation, isRun, last, shuffledDeck, transfer, type CardRules, type Piles } from "./cards.ts";

/** Solitaire. Piles: s stock, w waste, f0-f3 foundations, t0-t6 columns. */
export const klondike: CardRules = {
  deal(seed, option) {
    const deck = shuffledDeck(seed);
    const piles: Piles = { w: [], f0: [], f1: [], f2: [], f3: [] };
    for (let t = 0; t < 7; t++) piles[`t${t}`] = deck.splice(0, t + 1).map((c, i) => ({ ...c, up: i === t }));
    piles.s = deck;
    return { piles, moves: 0, score: 0, option };
  },
  canPick(s, from, index) {
    const run = s.piles[from].slice(index);
    if (!run.length || from === "s") return false;
    if (from[0] === "t") return isRun(run, alternating);
    return run.length === 1;
  },
  canDrop(s, from, index, to) {
    if (from === to || !this.canPick(s, from, index)) return false;
    const run = s.piles[from].slice(index);
    const top = last(s.piles[to]);
    if (to[0] === "f") return run.length === 1 && fitsFoundation(s.piles[to], run[0]);
    if (to[0] !== "t") return false;
    return top ? top.up && top.rank === run[0].rank + 1 && alternating(top, run[0]) : run[0].rank === 13;
  },
  move(s, from, index, to) {
    const piles = transfer(s.piles, from, index, to);
    const bare = last(piles[from]);
    const turned = from[0] === "t" && !!bare && !bare.up;
    if (turned) piles[from] = [...piles[from].slice(0, -1), { ...bare, up: true }];
    const gain = (to[0] === "f" && from[0] !== "f" ? 10 : 0) + (from === "w" && to[0] === "t" ? 5 : 0) + (turned ? 5 : 0) - (from[0] === "f" && to[0] === "t" ? 15 : 0);
    return { ...s, piles, moves: s.moves + 1, score: Math.max(0, s.score + gain) };
  },
  draw(s) {
    const { s: stock, w } = s.piles;
    if (!stock.length && !w.length) return s;
    const piles = stock.length
      ? { ...s.piles, s: stock.slice(0, -s.option), w: [...w, ...stock.slice(-s.option).reverse().map((c) => ({ ...c, up: true }))] }
      : { ...s.piles, s: [...w].reverse().map((c) => ({ ...c, up: false })), w: [] };
    const recycles = (s.recycles ?? 0) + Number(!stock.length);
    const cost = stock.length ? 0 : s.option === 1 ? 100 : recycles > 2 ? 20 : 0;
    return { ...s, piles, moves: s.moves + 1, recycles, score: Math.max(0, s.score - cost) };
  },
  won: (s) => [0, 1, 2, 3].every((i) => s.piles[`f${i}`].length === 13),
};

export function timedScore(points: number, seconds: number, won: boolean) {
  const bonus = won && seconds > 30 ? Math.floor(700000 / seconds) : 0;
  return Math.max(0, points - 2 * Math.floor(seconds / 10)) + bonus;
}
