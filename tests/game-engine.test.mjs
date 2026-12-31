import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { shuffle, nextPlayer, highestScoringPlayers } from "../src/core/game-engine.js";

test("shuffle is non-mutating and handles empty and single-item inputs", () => {
  const input = [1, 2, 3, 4];
  const output = shuffle(input, () => 0.25);
  assert.deepEqual(input, [1, 2, 3, 4]);
  assert.deepEqual(output.sort(), input);
  assert.deepEqual(shuffle([]), []);
  assert.deepEqual(shuffle(["only"]), ["only"]);
});

test("nextPlayer wraps through a team table and guards non-positive counts", () => {
  assert.equal(nextPlayer(11, 12), 0);
  assert.equal(nextPlayer(2, 4), 3);
  assert.equal(nextPlayer(0, 0), 0);
  assert.equal(nextPlayer(0, -3), 0);
  assert.equal(nextPlayer(0, 1), 0);
});

test("highestScoringPlayers returns every tied winner including negative scores", () => {
  assert.deepEqual(highestScoringPlayers([5, 7, 7, 2]), [1, 2]);
  assert.deepEqual(highestScoringPlayers([-10, -3, -3, -20]), [1, 2]);
  assert.deepEqual(highestScoringPlayers([42]), [0]);
  assert.deepEqual(highestScoringPlayers([]), []);
});

test("match draws resume at the next roll without sharing a cursor", () => {
  const context = {};
  vm.runInNewContext(readFileSync(new URL("../src/vendor/doot-random.js", import.meta.url), "utf8"), context);
  const match = { randomState: 1 };
  assert.equal(context.nextGameRandom(match), 0.6270739405881613);
  const restored = JSON.parse(JSON.stringify(match));
  for (let i = 0; i < 100; i++)
    assert.equal(context.nextGameRandom(match), context.nextGameRandom(restored));
});

test("console validSave enforces solo constraints and optional Road of Life skill", () => {
  const context = {
    document: {
      addEventListener() {},
      createElement() {
        let txt = "";
        return {
          set textContent(v) { txt = String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); },
          get innerHTML() { return txt; },
        };
      },
    },
    games: Array.from({ length: 8 }, (_, i) => ["Game " + i]),
    GamesBoardRoads: { of: () => ({ valid: () => true }) },
    GamesBoardIsles: { valid: () => true },
  };
  vm.runInNewContext(readFileSync(new URL("../src/core/console.js", import.meta.url), "utf8"), context);
  assert.equal(context.safeText(`"Tom" & 'Jerry' <tag>`), "&quot;Tom&quot; &amp; &#39;Jerry&#39; &lt;tag&gt;");
  const roadBase = { version: 2, game: 3, teams: 2, turn: 0, score: [0, 0], payload: { step: 1, match: {} } };
  assert.equal(context.validSave(roadBase), true);
  assert.equal(context.validSave({ ...roadBase, payload: { step: 1, match: {}, settings: { skill: 2 } } }), true);
  assert.equal(context.validSave({ ...roadBase, payload: { step: 1, match: {}, settings: { skill: 5 } } }), false);
  const islesBase = { version: 2, game: 4, teams: 3, turn: 0, score: [0, 0, 0], payload: { step: 1, solo: true, settings: { skill: 1 }, match: {} } };
  assert.equal(context.validSave(islesBase), false);
  assert.equal(context.validSave({ ...islesBase, teams: 2, score: [0, 0] }), true);
});
