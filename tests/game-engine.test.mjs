import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { shuffle, nextPlayer, highestScoringPlayers } from "../src/core/game-engine.js";

const lifeContext = {};
vm.runInNewContext(
  readFileSync(new URL("../src/games/scenic-route/engine.js", import.meta.url), "utf8"),
  lifeContext,
);
const { createLifeState, chooseLifeAction, lifeOptions, lifeScore } =
  lifeContext.GamesBoardLife;
const oddContext = {};
vm.runInNewContext(
  readFileSync(new URL("../src/games/odd-one-in/engine.js", import.meta.url), "utf8"),
  oddContext,
);
const { createDeduction, askFeature, characterFeatures } = oddContext.GamesBoardOdd;
const sonarContext = {};
vm.runInNewContext(
  readFileSync(new URL("../src/games/sonar-sweep/engine.js", import.meta.url), "utf8"),
  sonarContext,
);
const { createFleet, placeShip, placeFleet, useSonar } =
  sonarContext.GamesBoardSonar;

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

test("Scenic Route choices update cash and happiness", () => {
  const life = createLifeState(2);
  chooseLifeAction(life, 0, "study", 0);
  assert.deepEqual(
    [life.cash[0], life.experience[0], life.career[0]],
    [3, 2, 2],
  );
  assert.throws(() => chooseLifeAction(life, 0, "unknown", 0), /Unknown/);
  assert.throws(() => chooseLifeAction(life, 0, "home", 0), /chapter/);
});

test("Scenic Route offers chapter-specific options and rejects unaffordable housing", () => {
  const life = createLifeState(1);
  assert.equal(lifeOptions(0).length, 3);
  assert.notDeepEqual(lifeOptions(0), lifeOptions(5));
  life.cash[0] = 3;
  assert.throws(() => chooseLifeAction(life, 0, "home", 2), /Not enough coins/);
});

test("Scenic Route weighs career, experience, happiness and legacy", () => {
  const life = createLifeState(1);
  chooseLifeAction(life, 0, "study", 0);
  chooseLifeAction(life, 0, "travel", 1);
  assert.equal(lifeScore(life, 0), 13);
});

test("Odd One In records and answers a feature question once", () => {
  const deduction = createDeduction(16, () => 0.5);
  assert.equal(deduction.secret, 8);
  assert.equal(
    askFeature(deduction, "beard", characterFeatures(deduction.secret)),
    true,
  );
  assert.throws(
    () => askFeature(deduction, "beard", characterFeatures(deduction.secret)),
    /already asked/,
  );
});

test("Sonar Sweep rejects out-of-bounds fleet placement", () => {
  const fleet = createFleet();
  assert.throws(() => placeShip(fleet, 48, 4, true), /Invalid ship placement/);
});

test("Sonar Sweep rejects a horizontal ship that wraps rows", () => {
  const fleet = createFleet();
  assert.throws(() => placeShip(fleet, 47, 4, true), /Invalid ship placement/);
});

test("Sonar Sweep randomly places all ships without overlap", () => {
  const fleet = placeFleet(createFleet([4, 3, 2]), undefined, () => 0);
  assert.equal(fleet.ships.length, 9);
  assert.equal(new Set(fleet.ships).size, 9);
});

test("Sonar Sweep pulse is single-use and reports ship cells in a row", () => {
  const fleet = placeFleet(createFleet([2]), undefined, () => 0);
  assert.equal(useSonar(fleet, 0), 2);
  assert.throws(() => useSonar(fleet, 0), /already used/);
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
