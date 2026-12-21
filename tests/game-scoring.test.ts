import { test } from "node:test";
import assert from "node:assert/strict";
import { gamePoints, opening } from "../src/lib/games/backgammon.ts";
import { klondike, timedScore } from "../src/lib/games/klondike.ts";
import { build, reshuffle, hint } from "../src/lib/games/mahjong.ts";
import { pairsScore, outfitScore } from "../src/lib/games/palace.ts";

test("single, gammon and backgammon for both home directions", () => {
  for (const side of [0, 1] as const) {
    const t = opening();
    assert.equal(gamePoints(t), 0);
    t.points.fill(0);
    t.off[side] = 15;
    t.points[12] = side ? 15 : -15;
    assert.equal(gamePoints(t), 2);
    t.points[side ? 18 : 5] = side ? 1 : -1;
    assert.equal(gamePoints(t), 3);
    t.points.fill(0);
    t.bar[1-side] = 1;
    assert.equal(gamePoints(t), 3);
    t.off[1-side] = 1;
    assert.equal(gamePoints(t), 1);
  }
});

test("draw-three has two free recycles, draw-one charges immediately", () => {
  for (const option of [1, 3]) {
    let state = { ...klondike.deal(10, option), score: 150 };
    for (const score of option === 1 ? [50, 0] : [150, 150, 130]) {
      while (state.piles.s.length) state = klondike.draw!(state);
      state = klondike.draw!(state);
      assert.equal(state.score, score);
    }
  }
  assert.equal(timedScore(100, 30, true), 94);
  assert.equal(timedScore(100, 100, true), 7080);
  assert.equal(timedScore(5, 100, false), 0);
});

test("reshuffling keeps positions and every face with at least one playable pair", () => {
  const { tiles } = build(20);
  for (let i = 0; i < 100; i += 10) {
    const old = tiles.slice(i);
    const next = reshuffle(old, i);
    assert.ok(hint(next));
    assert.deepEqual(next.map(t => t.face).sort(), old.map(t => t.face).sort());
    assert.deepEqual(next.map(({id,x,y,z}) => [id,x,y,z]), old.map(({id,x,y,z}) => [id,x,y,z]));
  }
});

test("puzzle rewards reflect efficiency and difficulty", () => {
  assert.equal(pairsScore(0, 25, 12), 240);
  assert.equal(pairsScore(0, 25, 14), 230);
  assert.equal(outfitScore(1, 3, true), 900);
  assert.equal(outfitScore(2, 3, false), 0);
});

import { advance, type Progress } from "../src/lib/games/palace.ts";
import { availableMatches } from "../src/lib/games/mahjong.ts";

test("activity unlocks are independent, sequential and repeat-safe", () => {
  const start: Progress = { pairs: 0, cakes: 0, dress: 0 };
  assert.equal(advance(start, "dress", 1), start);
  const one = advance(start, "dress", 0);
  assert.deepEqual(one, { ...start, dress: 1 });
  assert.equal(advance(one, "dress", 0), one);
  const two = advance(one, "dress", 1);
  assert.equal(two.dress, 2);
  assert.equal(advance(two, "dress", 2), two);
});

test("match counter counts each free pair just once", () => {
  const row = [0,1,2].map(id => ({id, x:id*2, y:0, z:0, face:"c1"}));
  assert.equal(availableMatches(row), 3);
  assert.equal(availableMatches([...row, {...row[0], z:1, id:3, face:"d2"}]), 1);
});
