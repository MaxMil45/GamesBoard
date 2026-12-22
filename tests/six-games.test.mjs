import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/bright-sparks/engine.js";

const Q = globalThis.GamesBoardQuiz;

test("Bright Sparks records and summarizes category and team accuracy stats including older saves", () => {
  const stats = [];
  const sci = Q.bank.find((line) => line.startsWith("Science|"));
  const hist = Q.bank.find((line) => line.startsWith("History|"));
  const food = Q.bank.find((line) => line.startsWith("Food|"));

  Q.recordAnswer(stats, 0, sci, true, false, false);
  Q.recordAnswer(stats, 1, hist, false, false, true);
  Q.recordAnswer(stats, 0, food, true, true, false);
  Q.recordAnswer(stats, 1, sci, false, true, false);

  const summary = Q.summarizeStats(JSON.parse(JSON.stringify(stats)), 2);
  assert.equal(summary.total, 4);
  assert.equal(summary.correct, 2);
  assert.equal(summary.accuracy, 50);
  assert.equal(summary.teams[0].accuracy, 100);
  assert.equal(summary.teams[0].riskWon, 1);
  assert.equal(summary.teams[1].accuracy, 0);
  assert.equal(summary.teams[1].riskLost, 1);
  assert.equal(summary.teams[1].timedOut, 1);
  assert.equal(summary.strongest.name, "Food");
  assert.equal(summary.toughest.name, "History");

  // Older save with no stats array summarizes cleanly without throwing
  const empty = Q.summarizeStats(undefined, 2);
  assert.equal(empty.total, 0);
  assert.equal(empty.accuracy, 0);
  assert.equal(empty.strongest, null);
  assert.equal(empty.toughest, null);
});
