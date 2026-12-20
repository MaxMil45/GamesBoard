import test from "node:test";
import assert from "node:assert/strict";
import { shuffle, nextPlayer, highestScoringPlayers } from "../src/core/game-engine.js";
import {
  createAuction,
  applyAuctionAction,
  settleAuction,
} from "../src/games/harbour-street/engine.js";
import { createLifeState, chooseLifeAction } from "../src/games/scenic-route/engine.js";
import { createCampaign, resolveIslandAction } from "../src/games/crown-isles/engine.js";
import { createDeduction, askFeature } from "../src/games/odd-one-in/engine.js";
import { createFleet, placeShip } from "../src/games/sonar-sweep/engine.js";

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

test("Harbour Street auction rejects an unaffordable bid", () => {
  const auction = createAuction(2);
  auction.balances[0] = 1;
  assert.throws(() => applyAuctionAction(auction, 0, 5, 2), /Insufficient/);
});

test("Harbour Street auction settles purchase and income", () => {
  const auction = createAuction(2);
  assert.equal(applyAuctionAction(auction, 0, 3, 2).complete, false);
  assert.equal(applyAuctionAction(auction, 1, 0, 2).complete, true);
  assert.equal(settleAuction(auction, 2), 0);
  assert.equal(auction.balances[0], 19);
  assert.equal(auction.incomes[0], 2);
});

test("Scenic Route choices update cash and happiness", () => {
  const life = createLifeState(2);
  chooseLifeAction(life, 0, "experience");
  assert.deepEqual([life.cash[0], life.happiness[0]], [3, 4]);
});

test("Crown Isles captures an owned island on a successful roll", () => {
  const campaign = createCampaign(2);
  assert.equal(resolveIslandAction(campaign, 1, 3, 5, 0), true);
  assert.equal(campaign.owners[3], 1);
});

test("Odd One In records and answers a feature question once", () => {
  const deduction = createDeduction(8);
  assert.equal(askFeature(deduction, "hat", { hat: true }), true);
  assert.throws(() => askFeature(deduction, "hat", { hat: true }), /already asked/);
});

test("Sonar Sweep rejects out-of-bounds fleet placement", () => {
  const fleet = createFleet();
  assert.throws(() => placeShip(fleet, 48, 4, true), /Invalid ship placement/);
});

test("Sonar Sweep rejects a horizontal ship that wraps rows", () => {
  const fleet = createFleet();
  assert.throws(() => placeShip(fleet, 47, 4, true), /Invalid ship placement/);
});
