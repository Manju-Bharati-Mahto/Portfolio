import { seeded, shuffle } from "./random.ts";

export const PALACE_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export type PalaceLevel = 0 | 1 | 2;

/* ── Pairs ───────────────────────────────────────────────────────────────── */

/** Pictures are numbers; the special tiles have names. */
export type Face = number | "jester" | "peek" | "clock" | "batter" | "chef";
export const PICTURE_KINDS = 12;
/** The picture that the chef collects. */
export const CAKE_KIND = 7;

export interface PairBoard {
  size: number;
  tiles: Face[];
  gone: boolean[];
  /** Tiles now face up: at most two. */
  open: number[];
  event: "flip" | "match" | "miss" | "peek" | "clock" | "batter" | "chef" | null;
}

/** Beginner plays one 5x5 board, Intermediate two 6x6 boards, Advanced four 8x8 boards. */
export const PAIRS = [
  { size: 5, boards: 1, seconds: null, single: ["peek"], double: [] },
  { size: 6, boards: 2, seconds: 300, single: ["peek", "jester"], double: ["clock", "batter"] },
  { size: 8, boards: 4, seconds: 900, single: ["peek", "jester"], double: ["clock", "clock", "batter", "chef"] },
] as const;
export const CLOCK_BONUS = 30;

export function pairBoard(level: PalaceLevel, seed: number): PairBoard {
  const { size, single, double } = PAIRS[level];
  const random = seeded(seed);
  const pictures = (size * size - single.length) / 2 - double.length;
  // Harder boards run out of different pictures, so they add look-alikes in other colours.
  const faces: Face[] = [...double, ...Array.from({ length: pictures }, (_, i) => i)];
  return { size, tiles: shuffle([...single, ...faces, ...faces], random), gone: Array(size * size).fill(false), open: [], event: null };
}

const remove = (b: PairBoard, ids: number[]): PairBoard => {
  const gone = b.gone.map((g, i) => g || ids.includes(i));
  // A jester with nothing left to match has done its job.
  const left = gone.flatMap((g, i) => (g ? [] : [i]));
  if (left.every((i) => b.tiles[i] === "jester" || b.tiles[i] === "peek")) gone.fill(true);
  return { ...b, gone, open: [] };
};

const partner = (b: PairBoard, i: number) => b.tiles.findIndex((f, j) => j !== i && !b.gone[j] && f === b.tiles[i]);

/** Turns a tile over. Does nothing to one that is already open or cleared. */
export function flip(board: PairBoard, i: number, random: () => number): PairBoard {
  if (board.gone[i] || (board.open.length < 2 && board.open.includes(i))) return board;
  const b = board.open.length === 2 ? { ...board, open: [] } : board;
  const face = b.tiles[i];
  if (face === "peek") return { ...remove(b, [i]), open: b.open, event: "peek" };
  if (!b.open.length) return { ...b, open: [i], event: "flip" };

  const first = b.open[0];
  const wild = face === "jester" ? first : b.tiles[first] === "jester" ? i : null;
  if (wild === null && b.tiles[first] !== face) return { ...b, open: [first, i], event: "miss" };
  const matched = b.tiles[wild ?? i];
  const pair = wild === null ? [first, i] : [first, i, partner(b, wild)];
  if (matched === "clock") return { ...remove(b, pair), event: "clock" };
  if (matched === "chef") return { ...remove(b, [...pair, ...b.tiles.flatMap((f, j) => (typeof f === "number" && f % PICTURE_KINDS === CAKE_KIND ? [j] : []))]), event: "chef" };
  if (matched === "batter") {
    const next = remove(b, pair);
    const left = next.tiles.flatMap((_, j) => (next.gone[j] ? [] : [j]));
    const mixed = shuffle(left.map((j) => next.tiles[j]), random);
    const tiles = [...next.tiles];
    left.forEach((j, n) => (tiles[j] = mixed[n]));
    return { ...next, tiles, event: "batter" };
  }
  return { ...remove(b, pair), event: "match" };
}

export const cleared = (b: PairBoard) => b.gone.every(Boolean);

/* ── Cakes ───────────────────────────────────────────────────────────────── */

export const BAKERY = {
  pan: ["Round", "Square", "Heart"],
  batter: ["Vanilla", "Chocolate", "Strawberry"],
  filling: ["Red", "Green", "White"],
  icing: ["Vanilla", "Chocolate", "Strawberry"],
  topping: ["Cherries", "Stars", "Flowers"],
  finish: ["Sugar", "Flame"],
} as const;
export type Station = keyof typeof BAKERY;
/** In belt order. The shipping box is one further along. */
export const STATIONS = ["pan", "batter", "filling", "icing", "topping", "finish"] as const satisfies Station[];
export const SHIP = STATIONS.length;

export interface Cake {
  pan: number | null;
  /** Batter, filling, batter, filling, batter: from the bottom up */
  layers: number[];
  icing: number | null;
  topping: number | null;
  finish: number | null;
}
export const emptyCake = (): Cake => ({ pan: null, layers: [], icing: null, topping: null, finish: null });
export function recipe(c: Cake) {
  const steps: { station: Station; option: number }[] = [];
  if (c.pan !== null) steps.push({ station: "pan", option: c.pan });
  c.layers.forEach((option, i) => steps.push({ station: i % 2 ? "filling" : "batter", option }));
  for (const station of ["icing", "topping", "finish"] as const) {
    const option = c[station];
    if (option !== null) steps.push({ station, option });
  }
  return steps;
}

export function sameCake(a: Cake, b: Cake) {
  const expected = recipe(b);
  const actual = recipe(a);
  return actual.length === expected.length && actual.every((s, i) =>
    s.station === expected[i].station && s.option === expected[i].option);
}

// Older rounds allowed filling above the final sponge. Discard just that
// unpaired layer when the player continues decorating a saved cake.
export function workingCake(b: Bakery, k: number): Cake {
  const c = b.cakes[k];
  const count = b.orders[k].layers.length;
  return c.layers.length === count + 1 ? { ...c, layers: c.layers.slice(0, count) } : c;
}

export function undoIngredient(b: Bakery): Bakery {
  const k = b.shipped;
  const c = b.cakes[k];
  if (!c || c.pan === null) return b;
  const previous = c.finish !== null ? { ...c, finish: null }
    : c.topping !== null ? { ...c, topping: null }
    : c.icing !== null ? { ...c, icing: null }
    : c.layers.length ? { ...c, layers: c.layers.slice(0, -1) }
    : emptyCake();
  return { ...b, cakes: b.cakes.map((cake, i) => i === k ? previous : cake), moves: b.moves + 1 };
}

/** `gap` is the distance between cakes on the belt. A smaller gap means more of them at once. */
export const BAKES = [
  { orders: 5, gap: 6, layers: [1, 1], mistakes: 3 },
  { orders: 6, gap: 3, layers: [1, 2], mistakes: 3 },
  { orders: 8, gap: 2, layers: [2, 3], mistakes: 2 },
] as const;

export function cakeOrder(level: PalaceLevel, seed: number): Cake {
  const random = seeded(seed);
  const pick = (n: number) => Math.floor(random() * n);
  const [least, most] = BAKES[level].layers;
  const tall = least + pick(most - least + 1);
  const icing = level > 0 && random() < 0.25 ? null : pick(3);
  // Only an iced cake can take the flame, which melts the icing to a glaze.
  const finish = level === 0 || random() < 0.4 ? null : icing === null ? 0 : pick(2);
  return { pan: pick(3), layers: Array.from({ length: tall * 2 - 1 }, () => pick(3)), icing, topping: level > 0 && random() < 0.15 ? null : pick(3), finish };
}

/** Uses a station on a cake. Returns null when the move is not allowed, as the original does. */
export function bake(cake: Cake, station: Station, option: number): Cake | null {
  const onSponge = cake.layers.length % 2 === 1;
  const open = cake.pan !== null && cake.icing === null && cake.topping === null && cake.finish === null;
  if (station === "pan") return cake.pan === null ? { ...cake, pan: option } : null;
  if (station === "batter") return open && !onSponge ? { ...cake, layers: [...cake.layers, option] } : null;
  if (station === "filling") return open && onSponge && cake.layers.length < 5 ? { ...cake, layers: [...cake.layers, option] } : null;
  if (!onSponge) return null;
  if (station === "icing") return open ? { ...cake, icing: option } : null;
  if (station === "topping") return cake.topping === null && cake.finish === null ? { ...cake, topping: option } : null;
  return cake.finish === null && !(option === 1 && cake.icing === null) ? { ...cake, finish: option } : null;
}

export interface Bakery {
  level: PalaceLevel;
  orders: Cake[];
  cakes: Cake[];
  /** How far the belt has run. Cake k stands at station belt - k * gap. */
  belt: number;
  shipped: number;
  good: number;
  bad: number;
  moves: number;
  score: number;
}

export const openBakery = (level: PalaceLevel, seed: number): Bakery => {
  // A spoiled cake still uses up an order, so there are enough to lose and win in any mix.
  const { orders, mistakes } = BAKES[level];
  const total = orders + mistakes - 1;
  return { level, orders: Array.from({ length: total }, (_, i) => cakeOrder(level, seed * 31 + i * 7)), cakes: Array.from({ length: total }, emptyCake), belt: 0, shipped: 0, good: 0, bad: 0, moves: 0, score: 0 };
};

export const stationOf = (b: Bakery, cake: number) => b.belt - cake * BAKES[b.level].gap;
/** Cakes now between the first station and the shipping box. */
export const onBelt = (b: Bakery) => b.cakes.flatMap((_, k) => (k >= b.shipped && stationOf(b, k) >= 0 && stationOf(b, k) <= SHIP ? [k] : []));
/** How many orders are shown at once. */
export const showing = (b: Bakery) => b.orders.flatMap((_, k) => (k >= b.shipped && k * BAKES[b.level].gap <= b.shipped * BAKES[b.level].gap + SHIP - (BAKES[b.level].gap === SHIP ? 1 : 0) ? [k] : []));

/** Runs the belt one station. The oldest cake never leaves the line at either end. */
export function runBelt(b: Bakery, step: 1 | -1): Bakery {
  const at = stationOf(b, b.shipped) + step;
  return at < 0 || at > SHIP ? b : { ...b, belt: b.belt + step, moves: b.moves + 1 };
}

export function workAt(b: Bakery, station: Station, option: number): Bakery | null {
  const k = onBelt(b).find((c) => stationOf(b, c) === STATIONS.indexOf(station as (typeof STATIONS)[number]));
  if (k === undefined) return null;
  const cake = workingCake(b, k);
  const count = b.orders[k].layers.length;
  if (station === "filling" && cake.layers.length >= count) return null;
  if (["icing", "topping", "finish"].includes(station) && cake.layers.length !== count) return null;
  // Decorations are independent of each other and of the finish.
  const next = station === "icing" || station === "topping"
    ? { ...cake, [station]: option }
    : bake(cake, station, option);
  return next && { ...b, cakes: b.cakes.map((c, i) => (i === k ? next : c)), moves: b.moves + 1 };
}

/** Prefer the cake at the dispenser. Otherwise bring the first order over,
 * charging exactly the same moves as using the belt arrows. */
export function applyStation(b: Bakery, station: Station, option: number): Bakery | null {
  if (bakeryResult(b)) return null;
  const direct = workAt(b, station, option);
  if (direct || (station !== "icing" && station !== "topping")) return direct;
  const delta = STATIONS.indexOf(station) - stationOf(b, b.shipped);
  return workAt({ ...b, belt: b.belt + delta, moves: b.moves + Math.abs(delta) }, station, option);
}

export function ship(b: Bakery): Bakery | null {
  if (stationOf(b, b.shipped) !== SHIP) return null;
  const right = sameCake(b.cakes[b.shipped], b.orders[b.shipped]);
  const worth = right ? 50 + b.orders[b.shipped].layers.length * 20 : 0;
  return { ...b, shipped: b.shipped + 1, good: b.good + (right ? 1 : 0), bad: b.bad + (right ? 0 : 1), score: b.score + worth };
}

export const bakeryResult = (b: Bakery): "won" | "lost" | null => (b.bad >= BAKES[b.level].mistakes ? "lost" : b.good >= BAKES[b.level].orders ? "won" : null);
/** Points for the cakes, plus a bonus for wasting fewer moves. */
export const bakeryScore = (b: Bakery) => b.score + (bakeryResult(b) === "won" ? Math.max(0, 600 - b.moves * 3) : 0);

/* ── Dress-up: find the hidden look ──────────────────────────────────────── */

export const FEATURES = ["hat", "eyes", "nose", "mouth", "clothes"] as const;
export const SHADES = ["red", "purple", "yellow", "blue", "green"] as const;
/**
 * Beginner and Intermediate say which items are right. Advanced only counts them.
 * Beginner may guess for ever.
 */
export const SHOP = [
  { items: 3, shades: 3, tries: null, tells: "which" },
  { items: 4, shades: 4, tries: 6, tells: "which" },
  { items: 5, shades: 5, tries: 10, tells: "count" },
] as const;
/** Beginner leaves out the nose and mouth, so that the hat and clothes stay. */
export const ITEMS: Record<PalaceLevel, (typeof FEATURES)[number][]> = { 0: ["hat", "eyes", "clothes"], 1: ["hat", "eyes", "mouth", "clothes"], 2: [...FEATURES] };

export const newLook = (level: PalaceLevel, seed: number) => {
  const random = seeded(seed);
  return ITEMS[level].map(() => Math.floor(random() * SHOP[level].shades));
};

/** `exact`: right colour on the right item. `near`: right colour on the wrong item. No colour counts twice. */
export function compare(guess: number[], secret: number[]) {
  const exact = guess.filter((c, i) => c === secret[i]).length;
  let shared = 0;
  for (let c = 0; c < SHADES.length; c++) shared += Math.min(guess.filter((x) => x === c).length, secret.filter((x) => x === c).length);
  return { exact, near: shared - exact };
}

// Award cleared pairs, with a small deduction for turns beyond a perfect board.
export function pairsScore(level: PalaceLevel, clearedTiles: number, turns: number) {
  const pairs = Math.floor(clearedTiles / 2);
  return Math.max(0, pairs * 20 * (level + 1) - Math.max(0, turns - pairs) * 5);
}

export function outfitScore(level: PalaceLevel, guesses: number, won: boolean) {
  return won ? Math.max(10, (level + 1) * 500 - (guesses - 1) * 50) : 0;
}

export type Activity = "pairs" | "cakes" | "dress";
export type Progress = Record<Activity, PalaceLevel>;

export function advance(progress: Progress, activity: Activity, cleared: PalaceLevel): Progress {
  if (progress[activity] !== cleared || cleared === 2) return progress;
  return { ...progress, [activity]: cleared + 1 };
}
