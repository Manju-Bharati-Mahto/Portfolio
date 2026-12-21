import assert from "node:assert/strict";
import { test } from "node:test";
import { gameFromLink, gameIds } from "../src/config/games.ts";

test("game links preserve IDs and recognize familiar names", () => {
  for (const id of gameIds) assert.equal(gameFromLink(id), id);
  assert.equal(gameFromLink("Purble%20Place"), "palace");
  assert.equal(gameFromLink("chess-titans"), "chess");
  assert.equal(gameFromLink("internet-checkers"), "checkers");
  assert.equal(gameFromLink("spider-solitaire"), "spider");
  assert.equal(gameFromLink("games"), undefined);
});
