import { test } from "node:test";
import assert from "node:assert/strict";
import { openBakery, workAt, applyStation, ship, undoIngredient, sameCake } from "../src/lib/games/palace.ts";

test("single sponge skips filling and saved stray filling can be iced and shipped", () => {
  const b = openBakery(0, 42);
  b.orders[0] = {pan:0, layers:[1], icing:2, topping:1, finish:null};
  b.cakes[0] = {...b.orders[0], icing:null, topping:null};
  b.belt = 2;
  assert.equal(workAt(b, "filling", 0), null);
  b.cakes[0].layers = [1,0];
  b.belt = 3;
  const vanilla = workAt(b, "icing", 0)!;
  const pink = workAt(vanilla, "icing", 2)!;
  assert.deepEqual(pink.cakes[0].layers,[1]);
  assert.equal(undoIngredient(pink).cakes[0].icing,null);
  const stars = workAt({...pink, belt:4}, "topping", 1)!;
  assert.ok(sameCake(stars.cakes[0],stars.orders[0]));
  assert.equal(ship({...stars,belt:6})?.score,70);
});

test("two sponges need a filling and second batter before icing", () => {
  const b = openBakery(1, 2);
  b.orders[0].layers = [0,1,2];
  b.cakes[0] = {pan:1,layers:[0],icing:null,topping:null,finish:null};
  assert.equal(workAt({...b,belt:3},"icing",0),null);
  const filled = workAt({...b,belt:2},"filling",1)!;
  assert.equal(workAt({...filled,belt:3},"icing",0),null);
  const layered = workAt({...filled,belt:1},"batter",2)!;
  assert.deepEqual(workAt({...layered,belt:3},"icing",0)?.cakes[0].layers,[0,1,2]);
});

test("decoration buttons move the belt, allow topping first and preserve other properties", () => {
  const b = openBakery(0, 12);
  b.belt = 1;
  b.cakes[0] = { pan: 2, layers: [1], icing: null, topping: null, finish: null };
  const cherries = applyStation(b, "topping", 0)!;
  assert.equal(cherries.belt, 4);
  assert.equal(cherries.moves, 4);
  const iced = applyStation(cherries, "icing", 0)!;
  assert.equal(iced.belt, 3);
  assert.equal(iced.cakes[0].topping, 0);
  const pink = applyStation(iced, "icing", 2)!;
  const stars = applyStation(pink, "topping", 1)!;
  assert.deepEqual(stars.cakes[0], {pan:2,layers:[1],icing:2,topping:1,finish:null});
  assert.equal(stars.moves, 9);
});
