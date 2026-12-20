import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/harbour-street/engine.js";
import "../src/games/crown-isles/engine.js";
import "../src/games/sonar-sweep/engine.js";
import "../src/games/odd-one-in/engine.js";
import "../src/games/word-orbit/engine.js";
import "../src/games/bright-sparks/engine.js";

const H = globalThis.GamesBoardHarbour;
const C = globalThis.GamesBoardIsles;
const S = globalThis.GamesBoardSonar;
const O = globalThis.GamesBoardOdd;
const W = globalThis.GamesBoardOrbit;
const Q = globalThis.GamesBoardQuiz;

const copy = (arr) => [...arr];

test("Harbour Street projectWin matches actual closeLot cash, income and net worth", () => {
  const a = H.createAuction(2);
  const lots = H.properties([0, 3, 4]);
  lots[0].owner = 0; // district 0, rent 1, value 5
  const visitors = 0; // district 0 festival
  // Team 0 considering winning lot 1 (index 1, id 3 -> district 0, rent 2, value 7) at bid £9
  const proj = H.projectWin(a, lots, 1, 0, 9, visitors);
  assert.equal(proj.affordable, true);
  assert.equal(proj.deltaIncome, 4); // +2 rent +1 district pair +1 festival
  assert.equal(proj.income, 6);

  // Apply actual auction win and verify exact match
  H.applyAuctionAction(a, 0, 9, 2);
  H.applyAuctionAction(a, 1, 0, 2);
  H.closeLot(a, lots, 1, visitors);
  const actual = H.accounts(a, lots, 0, visitors);
  assert.equal(a.balances[0], proj.cashAfter);
  assert.equal(actual.income, proj.income);
  assert.equal(actual.wealth, proj.wealth);

  // Unaffordable bid is flagged cleanly
  const tooHigh = H.projectWin(a, lots, 2, 0, 999, visitors);
  assert.equal(tooHigh.affordable, false);
  assert.throws(() => H.projectWin(a, lots, 99, 0, 1, visitors));
});

test("Harbour Street previewManage accurately forecasts mortgage, redemption, build and sell", () => {
  const a = H.createAuction(2);
  const lots = H.properties([0, 3]);
  lots[0].owner = lots[1].owner = 0;
  const before = H.accounts(a, lots, 0, 0);

  // Mortgage loses rent + district bonus + festival bonus and -£1 net worth
  const borrow = H.previewManage(a, lots, 0, 0, "borrow", 0);
  assert.equal(borrow.allowed, true);
  assert.equal(borrow.cashDelta, 5);
  assert.equal(borrow.wealthDelta, -1);
  assert.ok(borrow.incomeDelta < 0);
  H.manage(a, 0, lots[0], "borrow");
  const afterBorrow = H.accounts(a, lots, 0, 0);
  assert.equal(afterBorrow.income, borrow.nextIncome);
  assert.equal(afterBorrow.wealth, borrow.nextWealth);

  // Redemption restores full income at £0 net worth cost
  const repay = H.previewManage(a, lots, 0, 0, "repay", 0);
  assert.equal(repay.allowed, true);
  assert.equal(repay.cashDelta, -6);
  assert.equal(repay.wealthDelta, 0);
  assert.equal(repay.incomeDelta, before.income - afterBorrow.income);
  H.manage(a, 0, lots[0], "repay");
  assert.equal(H.accounts(a, lots, 0, 0).income, before.income);

  // Leader cannot manage; preview reports allowed: false
  H.applyAuctionAction(a, 0, 1, 2);
  assert.equal(H.previewManage(a, lots, 0, 0, "build", 0).allowed, false);
});

test("Crown Isles preview reports adjacent routes, distant landings and exact combat odds", () => {
  const m = C.launch(2);
  // Island 1 is adjacent to Team 0's capital at 0
  const adjClaim = C.preview(m, 0, 1, false);
  assert.equal(adjClaim.action, "Claim");
  assert.equal(adjClaim.route, "Adjacent");
  assert.equal(adjClaim.linked, true);
  assert.equal(adjClaim.cost, 0);

  // Island 10 is distant; needs 3 supplies (Team 0 starts with 2)
  const landingBlocked = C.preview(m, 0, 10, false);
  assert.equal(landingBlocked.route, "Landing");
  assert.equal(landingBlocked.allowed, false);
  assert.equal(landingBlocked.cost, 3);

  m.supply[0] = 3;
  const landingAllowed = C.preview(m, 0, 10, false);
  assert.equal(landingAllowed.allowed, true);

  // Enemy fortified island adjacent to Team 0
  m.owners[1] = 1;
  m.armies[1] = 3; // target = 6
  const atk = C.preview(m, 0, 1, false);
  assert.equal(atk.action, "Attack");
  assert.equal(atk.route, "Adjacent");
  assert.equal(atk.allies, 1);
  assert.equal(atk.regional, 0);
  assert.equal(atk.target, 6);
  assert.equal(atk.bonus, 1);
  assert.equal(atk.needed, 5); // 5+ on d6 -> 2/6 = 33%
  assert.equal(atk.chance, 33);
  assert.equal(atk.escortChance, 67); // with +2 escort: 3+ -> 4/6 = 67%

  const atkBoost = C.preview(m, 0, 1, true);
  assert.equal(atkBoost.needed, 3);
  assert.equal(atkBoost.chance, 67);
});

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
