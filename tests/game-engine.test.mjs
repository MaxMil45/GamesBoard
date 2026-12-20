import test from "node:test";
import assert from "node:assert/strict";
import { shuffle, nextPlayer, highestScoringPlayers } from "../src/core/game-engine.js";

test("shuffle is non-mutating", () => {
  const input = [1, 2, 3, 4];
  const output = shuffle(input, () => 0.25);
  assert.deepEqual(input, [1, 2, 3, 4]);
  assert.deepEqual(output.sort(), input);
});

test("nextPlayer wraps through a team table", () => {
  assert.equal(nextPlayer(11, 12), 0);
  assert.equal(nextPlayer(2, 4), 3);
  assert.equal(nextPlayer(0, 0), 0);
});

test("highestScoringPlayers returns every tied winner", () => {
  assert.deepEqual(highestScoringPlayers([5, 7, 7, 2]), [1, 2]);
});
