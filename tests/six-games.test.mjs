import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/sonar-sweep/engine.js";
import "../src/games/odd-one-in/engine.js";
import "../src/games/word-orbit/engine.js";
import "../src/games/bright-sparks/engine.js";

const S = globalThis.GamesBoardSonar;
const O = globalThis.GamesBoardOdd;
const W = globalThis.GamesBoardOrbit;
const Q = globalThis.GamesBoardQuiz;

const copy = (arr) => [...arr];

test("Sonar Sweep provides ship-specific sinking feedback and live tactical/row recon", () => {
  const fleet = S.createFleet([4, 3, 2], 49);
  // Place Carrier on row 0 (0,1,2,3), Cruiser on row 2 (14,15,16), Patrol vertically on col 6 (20,27)
  fleet.ships = [0, 1, 2, 3, 14, 15, 16, 20, 27];

  // Scan row 0: 4 ship cells total (3 in cols 1-3, 1 in cols 4-7)
  assert.equal(S.useSonar(fleet, 0), 4);
  const initialRow = S.rowRecon(fleet, 0, []);
  assert.deepEqual(initialRow, {
    row: 0,
    total: 4,
    found: 0,
    remaining: 4,
    west: 3,
    east: 1,
    clear: false,
  });

  // Fire a miss at cell 7 (row 1, col 0): Manhattan distance to cell 0 is 1
  const shots = [7];
  const missRecon = S.tacticalRecon(fleet, shots);
  assert.equal(missRecon.lastShot.hit, false);
  assert.equal(missRecon.nearestDistance, 1);

  // Hit two cells of Carrier horizontally
  shots.push(0, 1);
  const hitRecon = S.tacticalRecon(fleet, shots);
  assert.equal(hitRecon.lastShot.hit, true);
  assert.equal(hitRecon.lastShot.sunk, false);
  assert.equal(hitRecon.lastShot.shipName, "Carrier");
  assert.equal(hitRecon.bearing, "Horizontal");
  assert.equal(S.rowRecon(fleet, 0, shots).remaining, 2);

  // Sink Carrier and verify row 0 becomes clear
  shots.push(2, 3);
  const sunkRecon = S.tacticalRecon(fleet, shots);
  assert.equal(sunkRecon.lastShot.sunk, true);
  assert.equal(sunkRecon.lastShot.shipName, "Carrier");
  assert.equal(sunkRecon.sunkCount, 1);
  assert.equal(sunkRecon.activeHits.length, 0);
  assert.equal(S.rowRecon(fleet, 0, shots).clear, true);
});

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

test("Word Orbit publicRisk exposes safe odds only while clueSummary lists remaining targets and danger", () => {
  const state = W.deal("standard", W.source, copy);
  const risk0 = W.publicRisk(state);
  assert.deepEqual(risk0, {
    unrevealed: 16,
    dangerCount: 3,
    dangerPct: 19,
    missesLeft: 3,
    targetsLeft: 5,
  });
  // Public risk never contains any secret word strings
  const serializedRisk = JSON.stringify(risk0);
  for (const secret of [...state.targets, ...state.danger]) {
    assert.ok(!serializedRisk.includes(secret));
  }

  // Clue summary reflects unfound targets & danger words
  W.guess(state, state.targets[0]);
  const summary = W.clueSummary(state);
  assert.equal(summary.targetsLeft.length, 4);
  assert.ok(!summary.targetsLeft.includes(state.targets[0]));
  assert.deepEqual(summary.dangerWords, state.danger);
  assert.equal(W.publicRisk(state).unrevealed, 15);
  assert.equal(W.publicRisk(state).targetsLeft, 4);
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
