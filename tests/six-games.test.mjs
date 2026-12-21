import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/odd-one-in/engine.js";
import "../src/games/bright-sparks/engine.js";

const O = globalThis.GamesBoardOdd;
const Q = globalThis.GamesBoardQuiz;

const copy = (arr) => [...arr];

test("Odd One In two-team duel runs fair independent puzzles, alternates turns and serializes cleanly", () => {
  const rolls = [0.0, 0.99, 0.25, 0.75]; // secrets: R1 T0=0, T1=15; R2 T0=4, T1=12
  let idx = 0;
  const rng = () => rolls[idx++ % rolls.length];
  const duel = O.createDuel(16, 2, rng);

  assert.equal(duel.puzzles[0].secret, 0);
  assert.equal(duel.puzzles[1].secret, 15);
  assert.equal(duel.turn, 0);

  // Team 0 asks "hat" -> false (secret 0 has no hat), turn alternates to Team 1
  const q0 = O.askDuelFeature(duel, "hat");
  assert.equal(q0.team, 0);
  assert.equal(q0.answer, false);
  assert.equal(duel.turn, 1);

  // Team 1 asks "hat" -> true (secret 15 has hat), independent puzzle unaffected by Team 0
  const q1 = O.askDuelFeature(duel, "hat");
  assert.equal(q1.team, 1);
  assert.equal(q1.answer, true);
  assert.equal(duel.turn, 0);

  // Round-trip JSON serialization mid-match
  const restored = JSON.parse(JSON.stringify(duel));

  // Team 0 guesses correctly after 1 question -> +4 pts, Team 1 still gets to finish
  const g0 = O.guessDuelCharacter(restored, 0, rng);
  assert.equal(g0.won, true);
  assert.equal(g0.points, 4);
  assert.equal(g0.roundComplete, false);
  assert.equal(restored.turn, 1);

  // Team 1 guesses wrong -> 0 pts, Round 1 completes, Round 2 starts with Team 1 going first
  const g1 = O.guessDuelCharacter(restored, 0, rng);
  assert.equal(g1.won, false);
  assert.equal(g1.points, 0);
  assert.equal(g1.roundComplete, true);
  assert.equal(g1.matchComplete, false);
  assert.equal(restored.round, 1);
  assert.equal(restored.turn, 1);

  // Finish Round 2
  const g2 = O.guessDuelCharacter(restored, restored.puzzles[1].secret, rng);
  assert.equal(g2.points, 5);
  const g3 = O.guessDuelCharacter(restored, restored.puzzles[0].secret, rng);
  assert.equal(g3.points, 5);
  assert.equal(g3.matchComplete, true);
  assert.deepEqual(restored.scores, [9, 5]);
  assert.equal(restored.history.length, 2);
});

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
