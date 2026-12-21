import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { bestTarget, canFinish, findHint, last, type CardRules, type CardState } from "../src/lib/games/cards.ts";
import { klondike } from "../src/lib/games/klondike.ts";
import { freecell, runLimit } from "../src/lib/games/freecell.ts";
import { spider } from "../src/lib/games/spider.ts";
import { seeded, shuffle } from "../src/lib/games/random.ts";
import * as mines from "../src/lib/games/minesweeper.ts";
import * as mahjong from "../src/lib/games/mahjong.ts";
import * as chess from "../src/lib/games/chess.ts";
import * as hearts from "../src/lib/games/hearts.ts";
import * as palace from "../src/lib/games/palace.ts";
import * as bg from "../src/lib/games/backgammon.ts";
import * as ck from "../src/lib/games/checkers.ts";
import * as sd from "../src/lib/games/spades.ts";
import * as pong from "../src/lib/games/pingpong.ts";

const seed = fc.integer({ min: 1, max: 1_000_000 });

/* ── Patience games ─────────────────────────────────────────────────────── */

function allMoves(rules: CardRules, s: CardState) {
  const out: [string, number, string][] = [];
  for (const from of Object.keys(s.piles))
    for (let i = 0; i < s.piles[from].length; i++)
      if (rules.canPick(s, from, i)) for (const to of Object.keys(s.piles)) if (rules.canDrop(s, from, i, to)) out.push([from, i, to]);
  return out;
}

for (const [name, rules, option, cards] of [
  ["Solitaire, one card", klondike, 1, 52],
  ["Solitaire, three cards", klondike, 3, 52],
  ["FreeCell", freecell, 0, 52],
  ["Spider, one suit", spider, 1, 104],
  ["Spider, four suits", spider, 4, 104],
] as const) {
  test(`${name}: no card is ever lost, copied or left face down on top`, async () => {
    await fc.assert(
      fc.property(seed, (n) => {
        const random = seeded(n);
        let s = rules.deal(n, option);
        for (let step = 0; step < 60; step++) {
          const ids = Object.values(s.piles).flat().map((c) => c.id);
          assert.equal(ids.length, cards);
          assert.equal(new Set(ids).size, cards);
          for (const [id, pile] of Object.entries(s.piles)) if (id[0] === "t" && pile.length) assert.ok(pile.at(-1)!.up);
          const moves = allMoves(rules, s);
          if (rules.draw && (!moves.length || random() < 0.25)) s = rules.draw(s);
          else if (moves.length) {
            const before = JSON.stringify(s);
            const next = rules.move(s, ...moves[Math.floor(random() * moves.length)]);
            assert.equal(JSON.stringify(s), before, "a move must not change the old state, or undo breaks");
            s = next;
          }
        }
      }),
      { numRuns: 60 },
    );
  });

  test(`${name}: the suggested target is always a legal move`, async () => {
    await fc.assert(
      fc.property(seed, (n) => {
        const s = rules.deal(n, option);
        for (const from of Object.keys(s.piles))
          s.piles[from].forEach((_, i) => {
            const to = bestTarget(rules, s, from, i);
            if (to) assert.ok(rules.canDrop(s, from, i, to));
          });
      }),
      { numRuns: 200 },
    );
  });
}

test("Solitaire: turning the stock over brings back the same order", async () => {
  for (const option of [1, 3]) {
    const start = klondike.deal(7, option);
    let s = klondike.draw!(start);
    while (s.piles.s.length) s = klondike.draw!(s);
    s = klondike.draw!(s);
    assert.deepEqual(s.piles.s, start.piles.s);
  }
});

test("FreeCell: run limits match the published table", async () => {
  const s = freecell.deal(1, 0);
  assert.equal(runLimit(s, "t0"), 5);
  assert.equal(runLimit({ ...s, piles: { ...s.piles, t7: [] } }, "t0"), 10);
  assert.equal(runLimit({ ...s, piles: { ...s.piles, t7: [] } }, "t7"), 5);
  assert.equal(runLimit({ ...s, piles: { ...s.piles, t6: [], t7: [], c0: [s.piles.t0[0]] } }, "t0"), 16);
});

test("Spider: finishing King to Ace clears it and scores", async () => {
  const deal = spider.deal(3, 1);
  const run = (from: number, to: number, id: number) => Array.from({ length: from - to + 1 }, (_, i) => ({ id: id + i, rank: from - i, suit: 0 as const, up: true }));
  const s = { ...deal, piles: { ...deal.piles, t0: [{ id: 900, rank: 4, suit: 0 as const, up: false }, ...run(13, 6, 500)], t1: run(5, 1, 600) } };
  const next = spider.move(s, "t1", 0, "t0");
  assert.equal(next.piles.f0.length, 13);
  assert.deepEqual(next.piles.t0.map((c) => [c.id, c.up]), [[900, true]]);
  assert.equal(next.score, s.score + 99);
});

test("Solitaire and FreeCell: once the rest can play itself, it always reaches a win", async () => {
  await fc.assert(
    fc.property(seed, fc.constantFrom(klondike, freecell), fc.array(fc.integer({ min: 0, max: 12 }), { minLength: 4, maxLength: 4 }), (n, rules, done) => {
      // Any tidy table: part-built foundations, the rest in columns that run downwards.
      const random = seeded(n);
      const deal = rules.deal(n, 1);
      const piles = Object.fromEntries(Object.keys(deal.piles).map((id) => [id, [] as typeof deal.piles.f0]));
      const columns = Object.keys(piles).filter((id) => id[0] === "t");
      const cells = Object.keys(piles).filter((id) => id[0] === "c");
      const cards = Object.values(deal.piles).flat().map((c) => ({ ...c, up: true }));
      for (const c of cards.filter((c) => c.rank <= done[c.suit]).sort((a, b) => a.rank - b.rank)) piles[`f${c.suit}`].push(c);
      for (const c of cards.filter((c) => c.rank > done[c.suit]).sort((a, b) => b.rank - a.rank)) {
        const cell = cells.find((id) => !piles[id].length);
        piles[cell && random() < 0.1 ? cell : columns[Math.floor(random() * columns.length)]].push(c);
      }
      let s: CardState = { ...deal, piles };
      assert.ok(canFinish(rules, s));
      for (let h = findHint(rules, s, true); h; h = findHint(rules, s, true)) s = rules.move(s, h.from, h.index, h.to);
      assert.ok(rules.won(s));
    }),
    { numRuns: 400 },
  );
});

test("Spider: never claims the rest can play itself", async () => {
  const deal = spider.deal(3, 1);
  const empty = Object.fromEntries(Object.keys(deal.piles).map((id) => [id, []]));
  const card = { id: 1, rank: 5, suit: 0 as const, up: true };
  assert.equal(canFinish(spider, { ...deal, piles: { ...empty, t0: [card] } }), false);
  assert.equal(last([1, 2]), 2);
});

/* ── Minesweeper ────────────────────────────────────────────────────────── */

test("Minesweeper: the first click is always safe and opens a space", async () => {
  await fc.assert(
    fc.property(seed, fc.constantFrom(...Object.values(mines.LEVELS)), fc.nat(), (n, level, at) => {
      const i = at % (level.w * level.h);
      const f = mines.dig(mines.newField(level), i, n);
      assert.equal(f.mined.filter(Boolean).length, level.mines);
      assert.notEqual(f.status, "lost");
      assert.equal(mines.count(f, i), 0);
    }),
    { numRuns: 400 },
  );
});

test("Minesweeper: opening never uncovers a mine you didn't click, and clearing the rest wins", async () => {
  await fc.assert(
    fc.property(seed, (n) => {
      let f = mines.dig(mines.newField(mines.LEVELS.intermediate), n % 256, n);
      for (const i of shuffle(Array.from({ length: 256 }, (_, k) => k), seeded(n))) {
        if (f.mined[i]) continue;
        f = mines.dig(f, i, n);
        assert.ok(f.open.every((open, k) => !open || !f.mined[k]));
      }
      assert.equal(f.status, "won");
      assert.deepEqual(f.flags, f.mined);
    }),
    { numRuns: 60 },
  );
});

test("Minesweeper: chording with a wrong flag loses, with right flags is safe", async () => {
  const f = mines.dig(mines.newField(mines.LEVELS.beginner), 40, 5);
  const i = f.open.findIndex((o, k) => o && mines.count(f, k) === 1 && mines.neighbours(f, k).filter((x) => !f.open[x]).length > 1);
  const hidden = mines.neighbours(f, i).filter((x) => !f.open[x]);
  const mine = hidden.find((x) => f.mined[x])!;
  const safe = hidden.find((x) => !f.mined[x])!;
  assert.notEqual(mines.chord(mines.toggleFlag(f, mine), i).status, "lost");
  assert.equal(mines.chord(mines.toggleFlag(f, safe), i).status, "lost");
  assert.equal(mines.chord(f, i), f);
});

/* ── Mahjong ────────────────────────────────────────────────────────────── */

test("Mahjong: every deal can be cleared", async () => {
  assert.equal(mahjong.TURTLE.length, 144);
  assert.equal(new Set(mahjong.TURTLE.map((t) => `${t.x},${t.y},${t.z}`)).size, 144);
  await fc.assert(
    fc.property(seed, (n) => {
      const { tiles, solution } = mahjong.build(n);
      let left = tiles;
      for (const [a, b] of solution) {
        const [ta, tb] = [left.find((t) => t.id === a)!, left.find((t) => t.id === b)!];
        assert.ok(mahjong.isFree(ta, left) && mahjong.isFree(tb, left) && mahjong.matches(ta.face, tb.face));
        assert.ok(mahjong.hint(left));
        left = left.filter((t) => t !== ta && t !== tb);
      }
      assert.equal(left.length, 0);
      const faces = new Map<string, number>();
      for (const t of tiles) faces.set(t.face, (faces.get(t.face) ?? 0) + 1);
      assert.equal(faces.size, 42);
    }),
    { numRuns: 40 },
  );
});

/* ── Chess ──────────────────────────────────────────────────────────────── */

test("Chess: move counts equal the published totals", async () => {
  const counts: [string, number[]][] = [
    [chess.START, [20, 400, 8902]],
    ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", [48, 2039, 97862]],
    ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", [14, 191, 2812, 43238]],
    ["r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", [6, 264, 9467]],
    ["rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", [44, 1486, 62379]],
  ];
  for (const [fen, totals] of counts) totals.forEach((n, d) => assert.equal(chess.perft(chess.fromFen(fen), d + 1), n, `${fen} depth ${d + 1}`));
});

test("Chess: knows how games end", async () => {
  assert.equal(chess.result(chess.fromFen("rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3")), "checkmate");
  assert.equal(chess.result(chess.fromFen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")), "stalemate");
  assert.equal(chess.result(chess.fromFen("7k/8/6K1/8/8/8/8/5N2 b - - 0 1")), "draw");
  const p = chess.fromFen(chess.START);
  assert.equal(chess.result(p), null);
  assert.equal(chess.result(p, Array(3).fill(chess.signature(p))), "draw");
});

test("Chess: the computer plays legal moves, takes mate, and saves its queen", async () => {
  const mate = chess.think(chess.fromFen("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1"), 3, 2000)!;
  assert.equal(chess.squareName(mate.to), "a8");
  const p = chess.fromFen("k7/8/8/3q4/8/4N3/8/K7 b - - 0 1");
  const m = chess.think(p, 3, 2000)!;
  assert.ok(!chess.legalMoves(chess.play(p, m)).some((r) => chess.play(p, m).board[r.to] === "bq"));
  const random = seeded(4);
  let g = chess.fromFen(chess.START);
  for (let i = 0; i < 60 && !chess.result(g); i++) {
    const move = chess.think(g, 2, 40, random)!;
    assert.ok(chess.legalMoves(g).some((l) => l.from === move.from && l.to === move.to && l.promotion === move.promotion));
    g = chess.play(g, move);
  }
});

test("Chess: the computer finishes off a won ending", async () => {
  for (const fen of ["8/8/8/4k3/8/8/8/K6Q w - - 0 1", "8/8/8/4k3/8/8/8/K6R w - - 0 1"]) {
    const random = seeded(2);
    let g = chess.fromFen(fen);
    const seen = [chess.signature(g)];
    while (!chess.result(g, seen)) {
      g = chess.play(g, chess.think(g, g.turn === "w" ? 4 : 2, 120, random, seen)!);
      seen.push(chess.signature(g));
    }
    assert.equal(chess.result(g, seen), "checkmate", fen);
  }
});

/* ── Hearts ─────────────────────────────────────────────────────────────── */

test("Hearts: whole games obey the rules and every hand is worth 26", async () => {
  await fc.assert(
    fc.property(seed, (n) => {
      let s = hearts.dealHearts(n);
      for (let guard = 0; s.phase !== "over"; guard++) {
        assert.ok(guard < 5000);
        if (s.phase === "pass") s = hearts.passCards(s, hearts.choosePass(s.hands[0]));
        else if (s.phase === "play") {
          const legal = hearts.legalCards(s);
          const card = hearts.chooseCard(s);
          assert.ok(legal.includes(card));
          if (s.tricks === 0 && !s.trick.length) assert.deepEqual([card.suit, card.rank], [2, 2]);
          s = hearts.playCard(s, card);
        } else if (s.phase === "trick") s = hearts.takeTrick(s);
        else {
          const sum = s.taken.reduce((a, b) => a + b, 0);
          assert.ok(sum === 26 || sum === 78);
          s = hearts.dealHearts(n + s.round + 1, s.totals, s.round + 1);
        }
        const cards = [...s.hands.flat(), ...s.trick.map((t) => t.card)];
        if (s.phase === "play") assert.equal(cards.length, 52 - s.tricks * 4);
        assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
      }
      assert.ok(Math.max(...s.totals) >= 100);
    }),
    { numRuns: 80 },
  );
});

/* ── Purple Palace ──────────────────────────────────────────────────────── */

const level = fc.constantFrom<palace.PalaceLevel>(0, 1, 2);

test("Pairs: every board can be cleared, in any order, whatever the special tiles do", async () => {
  await fc.assert(
    fc.property(seed, level, (n, l) => {
      const random = seeded(n);
      let b = palace.pairBoard(l, n);
      const { size } = palace.PAIRS[l];
      assert.equal(b.tiles.length, size * size);
      for (const f of new Set(b.tiles)) assert.equal(b.tiles.filter((x) => x === f).length % 2, f === "peek" || f === "jester" ? 1 : 0);
      for (let turn = 0; !palace.cleared(b); turn++) {
        assert.ok(turn < 20_000, "the board never cleared");
        const left = b.tiles.flatMap((_, i) => (b.gone[i] ? [] : [i]));
        const before = left.length;
        b = palace.flip(b, left[Math.floor(random() * left.length)], random);
        assert.ok(b.open.length <= 2 && b.open.every((i) => !b.gone[i]));
        // What is left must still pair up, or it could never be finished.
        const faces = b.tiles.filter((f, i) => !b.gone[i] && f !== "jester" && f !== "peek");
        for (const f of new Set(faces)) assert.equal(faces.filter((x) => x === f).length % 2, 0);
        assert.ok(b.gone.filter((g) => !g).length <= before);
      }
    }),
    { numRuns: 60 },
  );
});

test("Pairs: the chef collects every cake, and batter moves tiles without changing them", async () => {
  const random = seeded(1);
  for (let n = 1; n <= 40; n++) {
    const b = palace.pairBoard(2, n);
    const both = (face: palace.Face) => b.tiles.flatMap((f, i) => (f === face ? [i] : []));
    const pair = ([x, y]: number[]) => palace.flip(palace.flip(b, x, random), y, random);
    const chef = pair(both("chef"));
    assert.equal(chef.event, "chef");
    assert.ok(chef.tiles.every((f, i) => typeof f !== "number" || f % palace.PICTURE_KINDS !== palace.CAKE_KIND || chef.gone[i]));
    const batter = pair(both("batter"));
    const left = (x: palace.PairBoard) => x.tiles.filter((_, i) => !x.gone[i]).map(String).sort();
    assert.deepEqual(left(batter), b.tiles.filter((f) => f !== "batter").map(String).sort());
    const jester = palace.flip(palace.flip(b, both("jester")[0], random), both(3)[0], random);
    assert.deepEqual([jester.event, jester.gone.filter(Boolean).length], ["match", 3]);
  }
});

test("Cakes: every order can be baked with the belt, and wins the game", async () => {
  await fc.assert(
    fc.property(seed, level, (n, l) => {
      let b = palace.openBakery(l, n);
      const reach = (k: number, station: number) => {
        while (palace.stationOf(b, k) !== station) {
          const next = palace.runBelt(b, palace.stationOf(b, k) < station ? 1 : -1);
          assert.notEqual(next, b, "the belt stopped short");
          b = next;
        }
      };
      const use = (k: number, station: palace.Station, option: number | null) => {
        if (option === null) return;
        reach(k, palace.STATIONS.indexOf(station));
        const next = palace.workAt(b, station, option);
        assert.ok(next, `${station} refused`);
        b = next;
      };
      while (!palace.bakeryResult(b)) {
        const k = b.shipped;
        assert.ok(palace.showing(b).includes(k));
        const o = b.orders[k];
        use(k, "pan", o.pan);
        o.layers.forEach((x, i) => use(k, i % 2 ? "filling" : "batter", x));
        use(k, "icing", o.icing);
        use(k, "topping", o.topping);
        use(k, "finish", o.finish);
        reach(k, palace.SHIP);
        b = palace.ship(b)!;
      }
      assert.equal(palace.bakeryResult(b), "won");
      assert.equal(b.bad, 0);
    }),
    { numRuns: 300 },
  );
});

test("Cakes: no pan, no batter; no icing, no flame; and wrong cakes lose", async () => {
  const e = palace.emptyCake();
  assert.equal(palace.bake(e, "batter", 0), null);
  const sponge = palace.bake(palace.bake(e, "pan", 0)!, "batter", 1)!;
  assert.equal(palace.bake(sponge, "batter", 1), null);
  assert.equal(palace.bake(sponge, "finish", 1), null);
  assert.equal(palace.bake(palace.bake(sponge, "icing", 0)!, "filling", 0), null);
  let b = palace.openBakery(2, 9);
  while (!palace.bakeryResult(b)) b = palace.ship(b) ?? palace.runBelt(b, 1);
  assert.equal(palace.bakeryResult(b), "lost");
  assert.equal(b.bad, palace.BAKES[2].mistakes);
});

test("Dress-up: clues are honest at every level", async () => {
  await fc.assert(
    fc.property(seed, level, fc.array(fc.integer({ min: 0, max: 4 }), { minLength: 5, maxLength: 5 }), (n, l, raw) => {
      const secret = palace.newLook(l, n);
      const guess = raw.slice(0, secret.length);
      assert.equal(secret.length, palace.SHOP[l].items);
      assert.ok(secret.every((c) => c < palace.SHOP[l].shades));
      const a = palace.compare(guess, secret);
      assert.deepEqual(a, palace.compare(secret, guess));
      assert.ok(a.exact >= 0 && a.near >= 0 && a.exact + a.near <= secret.length);
      assert.equal(a.exact === secret.length, guess.every((c, i) => c === secret[i]));
    }),
    { numRuns: 1000 },
  );
});

/* ── Backgammon, Checkers, Spades ───────────────────────────────────────── */

test("Backgammon: no man is ever lost and every game ends", async () => {
  let wins = 0;
  await fc.assert(
    fc.property(seed, (n) => {
      const random = seeded(n);
      const roll = () => bg.diceOf(1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6));
      let t = bg.opening();
      let side: bg.Side = n % 2 === 0 ? 0 : 1;
      for (let i = 0; bg.backgammonWinner(t) === null; i++) {
        assert.ok(i < 2000, "game never ended");
        const dice = roll();
        const all = bg.turns(t, side, dice);
        // The strong player is side 0, the careless one side 1.
        const steps = bg.chooseTurn(t, side, dice, side === 0 ? 1 : 0, random);
        assert.equal(steps.length, all[0]?.steps.length ?? 0);
        for (const step of steps) {
          assert.ok(bg.steps(t, side, step.die).some((x) => x.from === step.from && x.to === step.to));
          t = bg.apply(t, side, step);
        }
        for (const who of [0, 1] as const) assert.equal(t.points.reduce((m, _, at) => m + bg.mine(t, who, at), 0) + t.bar[who] + t.off[who], 15);
        side = side === 0 ? 1 : 0;
      }
      if (bg.backgammonWinner(t) === 0) wins++;
    }),
    { numRuns: 60 },
  );
  assert.ok(wins > 30, `the stronger player only won ${wins} of 60`);
});

test("Backgammon: start, bar, bearing off and the larger-die rule", async () => {
  const t = bg.opening();
  assert.deepEqual([bg.pips(t, 0), bg.pips(t, 1)], [167, 167]);
  const empty = () => ({ points: Array<number>(24).fill(0), bar: [0, 0] as [number, number], off: [0, 0] as [number, number] });
  const bar = { ...bg.opening(), bar: [1, 0] as [number, number] };
  assert.ok(bg.steps(bar, 0, 3).every((s) => s.from === 24));
  assert.deepEqual(bg.steps(bar, 0, 6), []);
  const home = empty();
  home.points[2] = 2;
  home.points[0] = 1;
  assert.deepEqual(bg.steps(home, 0, 5).map((s) => s.from), [2]);
  assert.deepEqual(bg.steps(home, 0, 2).map((s) => [s.from, s.to]), [[2, 0]]);
  // One man, and after either die the other is blocked: the 6 must be played.
  const tight = empty();
  tight.points[20] = 1;
  tight.points[9] = -2;
  assert.deepEqual(bg.turns(tight, 0, [5, 6]).map((x) => x.steps.map((s) => s.die)), [[6]]);
});

test("Checkers: move counts equal the published totals", async () => {
  [7, 49, 302, 1469, 7361, 36768].forEach((n, d) => assert.equal(ck.countLines(ck.setUp(), d + 1), n));
});

test("Checkers: games end, pieces never multiply, and looking further ahead wins", async () => {
  let score = 0;
  for (let n = 1; n <= 6; n++) {
    const random = seeded(n);
    let d = ck.setUp();
    const strong: ck.Team = n % 2 ? "w" : "r";
    for (let i = 0; !ck.draughtsResult(d); i++) {
      assert.ok(i < 600);
      const before = d.board.filter(Boolean).length;
      const h = ck.thinkHop(d, d.turn === strong ? 5 : 1, 60, random)!;
      assert.ok(ck.hops(d).some((x) => x.from === h.from && x.path.join() === h.path.join()));
      d = ck.hop(d, h);
      assert.equal(d.board.filter(Boolean).length, before - h.taken.length);
    }
    score += ck.draughtsResult(d) === strong ? 1 : ck.draughtsResult(d) === "draw" ? 0 : -1;
  }
  assert.ok(score >= 3, `only ${score}`);
});

test("Spades: whole games obey the rules and always finish", async () => {
  await fc.assert(
    fc.property(seed, (n) => {
      let s = sd.dealSpades(n);
      for (let guard = 0; s.phase !== "over"; guard++) {
        assert.ok(guard < 20_000);
        if (s.phase === "bid") s = sd.bid(s, sd.chooseBid(s.hands[s.turn]));
        else if (s.phase === "play") {
          const card = sd.chooseSpade(s);
          assert.ok(sd.legalSpades(s).includes(card));
          s = sd.playSpade(s, card);
        } else if (s.phase === "trick") s = sd.takeSpades(s);
        else {
          assert.equal(s.won.reduce((a, b) => a + b, 0), 13);
          s = sd.dealSpades(n + s.round + 1, s);
        }
      }
      assert.ok(Math.max(...s.scores) >= sd.SPADES_TARGET || Math.min(...s.scores) <= -300);
    }),
    { numRuns: 60 },
  );
});

test("Spades: scoring follows the book", async () => {
  const s = sd.dealSpades(1);
  const score = (bids: number[], won: number[], bags: [number, number] = [0, 0]) => sd.scoreHand({ ...s, bids, won, bags });
  assert.deepEqual(score([4, 3, 2, 3], [4, 3, 3, 3]).last, [61, 60]);
  assert.deepEqual(score([5, 3, 3, 4], [4, 3, 3, 3]).last, [-80, -70]);
  assert.deepEqual(score([0, 4, 5, 4], [0, 4, 5, 4]).last, [150, 80]);
  assert.deepEqual(score([0, 4, 4, 4], [1, 4, 4, 4]).last, [-59, 80]);
  const over = score([3, 3, 3, 3], [4, 3, 3, 3], [9, 0]);
  assert.deepEqual([over.last[0], over.bags[0]], [-39, 0]);
});

/* ── Ping Pong ──────────────────────────────────────────────────────────── */

test("Ping Pong: every match ends properly, whatever the frame rate", async () => {
  await fc.assert(
    fc.property(seed, fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0.004, max: 0.05, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (n, level, dt, skill) => {
      const random = seeded(n);
      let s = pong.newMatch();
      let miss = 0;
      for (let i = 0; s.phase !== "over"; i++) {
        assert.ok(i < 400_000, "match never ended");
        if (s.phase === "serve") s = pong.serve(s, random);
        if (s.event === "hit" && s.dir === -1) miss = (random() - 0.5) * (1.4 - skill);
        s = pong.tick(s, dt, s.dir === -1 ? s.to + miss : 0, level, random);
        assert.ok(Math.abs(pong.ballX(s)) <= 1 && pong.ballY(s) >= 0 && pong.ballY(s) <= 1 && Math.abs(s.cpu) <= 1);
        assert.ok(pong.ballZ(s) >= -1e-9);
      }
      assert.ok(Math.max(...s.score) >= 11 && Math.abs(s.score[0] - s.score[1]) >= 2);
    }),
    { numRuns: 100 },
  );
});
