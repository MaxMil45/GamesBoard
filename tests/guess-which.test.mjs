import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/odd-one-in/board-data.js";
import "../src/games/odd-one-in/engine.js";

const D = globalThis.GuessWhichData;
const G = globalThis.GamesBoardOdd;

test("character data preserves all 16 portraits, core bitmask traits and mutually exclusive hair colours", () => {
  assert.equal(D.characters.length, 16);
  assert.equal(D.count, 16);
  const names = new Set(D.characters.map(c => c.name));
  assert.equal(names.size, 16);

  const hairTraits = ["hairDark", "hairGrey", "hairRed", "hairBlonde", "bald"];
  for (const ch of D.characters) {
    // Original 4-bit trait contract: bit 1 hat, bit 2 glasses, bit 4 smiling, bit 8 beard
    assert.equal(ch.traits.hat, Boolean(ch.id & 1), `${ch.name} hat bit mismatch`);
    assert.equal(ch.traits.glasses, Boolean(ch.id & 2), `${ch.name} glasses bit mismatch`);
    assert.equal(ch.traits.smiling, Boolean(ch.id & 4), `${ch.name} smiling bit mismatch`);
    assert.equal(ch.traits.beard, Boolean(ch.id & 8), `${ch.name} beard bit mismatch`);
    // Exactly one hair category per character
    const hairCount = hairTraits.filter(t => ch.traits[t]).length;
    assert.equal(hairCount, 1, `${ch.name} should have exactly 1 hair trait, got ${hairCount}`);
    // Every declared trait is a strict boolean
    for (const trait of D.traits) {
      assert.equal(typeof ch.traits[trait.id], "boolean", `${ch.name}.${trait.id} must be boolean`);
    }
  }

  // Every character has a unique trait signature
  const sigs = new Set(D.characters.map(c => D.traits.map(t => (c.traits[t.id] ? "1" : "0")).join("")));
  assert.equal(sigs.size, 16);
});

test("question answering computes truthful yes/no answers per trait against the opponent secret", () => {
  let g = G.create({ mode: "duel", autoFlip: true, starter: 0 });
  // Team 1 secret = Ada (0), Team 2 secret = Otis (10: glasses, beard, bald, bowtie; no hat, not smiling, no earrings)
  g.sides[0].secret = 0;
  g.sides[1].secret = 10;

  // Verify answerTrait across every trait for Otis (10) and Ada (0)
  for (const trait of D.traits) {
    assert.equal(G.answerTrait(10, trait.id), D.characters[10].traits[trait.id]);
    assert.equal(G.answerTrait(0, trait.id), D.characters[0].traits[trait.id]);
  }
  assert.throws(() => G.answerTrait(99, "hat"));
  assert.throws(() => G.answerTrait(0, "nonexistent"));

  // Team 1 asks about glasses -> True (Otis wears glasses)
  let res = G.apply(g, { type: "ask", trait: "glasses" });
  g = res.state;
  assert.equal(res.events[0].answer, true);
  assert.equal(g.sides[0].answers.glasses, true);
  assert.equal(g.current, 1);

  // Team 2 asks about hairRed -> True (Ada has red hair)
  res = G.apply(g, { type: "ask", trait: "hairRed" });
  g = res.state;
  assert.equal(res.events[0].answer, true);
  assert.equal(g.sides[1].answers.hairRed, true);
  assert.equal(g.current, 0);

  // Cannot ask the same trait twice on the same side
  assert.throws(() => G.apply(g, { type: "ask", trait: "glasses" }), /already asked/);
});

test("automatic elimination flips down every contradicted face and manual mode supports toggle + auto-flip", () => {
  // Auto-flip ON: asking "hat" against Ada (0, no hat) flips down all 8 hat-wearers immediately
  let autoGame = G.create({ mode: "duel", autoFlip: true, starter: 0 });
  autoGame.sides[0].secret = 15;
  autoGame.sides[1].secret = 0;

  let res = G.apply(autoGame, { type: "ask", trait: "hat" });
  autoGame = res.state;
  assert.equal(res.events[0].answer, false);
  assert.equal(G.standingFaces(autoGame, 0).length, 8);
  assert.ok(G.standingFaces(autoGame, 0).every(id => !D.characters[id].traits.hat));
  assert.equal(autoGame.phase, "ask");
  assert.equal(autoGame.current, 1);

  // Manual mode (autoFlip: false): enters flip phase, allows manual toggle/unflip, auto-flip helper, then endFlip
  let manual = G.create({ mode: "duel", autoFlip: false, starter: 0 });
  manual.sides[0].secret = 15;
  manual.sides[1].secret = 10; // Otis: glasses, beard, bald, bowtie

  res = G.apply(manual, { type: "ask", trait: "bowtie" });
  manual = res.state;
  assert.equal(manual.phase, "flip");
  assert.equal(manual.current, 0);
  assert.equal(manual.pendingFlip.answer, true);
  assert.equal(manual.pendingFlip.ruledOut.length, 13); // 3 characters wear a bow tie: 10, 12, 15
  assert.equal(G.standingFaces(manual, 0).length, 16); // nothing flipped yet

  // Manually toggle face 0 down and then back up
  manual = G.apply(manual, { type: "toggleFace", faceId: 0 }).state;
  assert.equal(manual.sides[0].flipped[0], true);
  manual = G.apply(manual, { type: "toggleFace", faceId: 0 }).state;
  assert.equal(manual.sides[0].flipped[0], false);

  // Trigger one-click auto-flip ruled out
  manual = G.apply(manual, { type: "autoFlip" }).state;
  assert.deepEqual(G.standingFaces(manual, 0), [10, 12, 15]);
  assert.equal(manual.phase, "flip");

  // End flip hands turn to Team 2
  manual = G.apply(manual, { type: "endFlip" }).state;
  assert.equal(manual.phase, "ask");
  assert.equal(manual.current, 1);
  assert.equal(manual.pendingFlip, null);
  assert.ok(G.valid(manual, 2));

  // Enabling auto-flip mid-flip immediately flips ruled-out faces and passes turn
  manual = G.apply(manual, { type: "ask", trait: "hat" }).state;
  assert.equal(manual.phase, "flip");
  manual = G.apply(manual, { type: "setAutoFlip", enabled: true }).state;
  assert.equal(manual.autoFlip, true);
  assert.equal(manual.phase, "ask");
  assert.equal(manual.current, 0);
  assert.equal(G.standingFaces(manual, 1).length, 8);
});

test("classic guess rule: right guess wins immediately, wrong guess loses immediately", () => {
  // Right guess wins round immediately
  let g1 = G.create({ mode: "duel", bestOf: 1, starter: 0 });
  g1.sides[0].secret = 2;
  g1.sides[1].secret = 13; // Raj
  const winRes = G.apply(g1, { type: "guess", faceId: 13 });
  assert.equal(winRes.events[0].correct, true);
  assert.equal(winRes.state.phase, "over");
  assert.equal(winRes.state.winner, 0);
  assert.equal(winRes.state.roundReason, "correctGuess");
  assert.deepEqual(winRes.state.scores, [1, 0]);
  assert.throws(() => G.apply(winRes.state, { type: "ask", trait: "hat" }));

  // Wrong guess loses round immediately (opponent wins!)
  let g2 = G.create({ mode: "duel", bestOf: 1, starter: 0 });
  g2.sides[0].secret = 2;
  g2.sides[1].secret = 13;
  const loseRes = G.apply(g2, { type: "guess", faceId: 4 });
  assert.equal(loseRes.events[0].correct, false);
  assert.equal(loseRes.state.phase, "over");
  assert.equal(loseRes.state.winner, 1);
  assert.equal(loseRes.state.roundReason, "wrongGuess");
  assert.deepEqual(loseRes.state.scores, [0, 1]);
});

test("Best of 3 and Best of 5 round scoring alternates starter and tracks round history", () => {
  let seed = 1;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  let g = G.create({ mode: "duel", bestOf: 3, starter: 0, random: rng });
  assert.equal(g.targetWins, 2);

  // Round 1: Team 1 guesses right -> 1-0, phase is roundOver
  g = G.apply(g, { type: "guess", faceId: g.sides[1].secret }, rng).state;
  assert.equal(g.phase, "roundOver");
  assert.deepEqual(g.scores, [1, 0]);
  assert.equal(g.winner, -1);

  // Round 2: starter alternates to Team 2 (1), Team 2 guesses right -> 1-1
  g = G.apply(g, { type: "nextRound" }, rng).state;
  assert.equal(g.round, 2);
  assert.equal(g.roundStarter, 1);
  assert.equal(g.current, 1);
  assert.equal(g.phase, "ask");
  g = G.apply(g, { type: "guess", faceId: g.sides[0].secret }, rng).state;
  assert.equal(g.phase, "roundOver");
  assert.deepEqual(g.scores, [1, 1]);

  // Round 3: starter alternates back to Team 1 (0), Team 1 guesses wrong -> Team 2 wins match 2-1!
  g = G.apply(g, { type: "nextRound" }, rng).state;
  assert.equal(g.round, 3);
  assert.equal(g.roundStarter, 0);
  const wrong = (g.sides[1].secret + 1) % 16;
  g = G.apply(g, { type: "guess", faceId: wrong }, rng).state;
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 1);
  assert.deepEqual(g.scores, [1, 2]);
  assert.equal(g.roundHistory.length, 3);
  assert.ok(G.valid(g, 2));

  // Best of 5 targetWins is 3
  const bo5 = G.create({ mode: "duel", bestOf: 5, random: rng });
  assert.equal(bo5.targetWins, 3);
  assert.ok(G.valid(bo5, 2));
});

test("Hard AI always chooses a question that splits remaining candidates closest to half, and all AI levels play legally", () => {
  // Check exact halving on 16, 8, 4, 2 candidates for Hard AI
  let g = G.create({ mode: "solo", difficulty: "hard", starter: 1, autoFlip: true });
  g.sides[0].secret = 6; // Rose (no hat, glasses, smiling, no beard, red hair, earrings)
  g.sides[1].secret = 9; // Finn

  // Step 1 (16 candidates): Hard AI MUST pick an 8/8 split trait
  let move = G.chooseAiAction(g, () => 0);
  assert.equal(move.type, "ask");
  let yesCount = G.standingFaces(g, 1).filter(id => G.answerTrait(id, move.trait)).length;
  assert.equal(yesCount, 8, `Expected 8/8 split on 16 faces, got ${yesCount}/16 for ${move.trait}`);
  g = G.apply(g, move).state;

  // Let Player 1 ask a dummy question so turn returns to AI
  g = G.apply(g, { type: "ask", trait: "scarf" }).state;

  // Step 2 (8 candidates): Hard AI MUST pick a 4/4 split trait
  assert.equal(G.standingFaces(g, 1).length, 8);
  move = G.chooseAiAction(g, () => 0);
  assert.equal(move.type, "ask");
  yesCount = G.standingFaces(g, 1).filter(id => G.answerTrait(id, move.trait)).length;
  assert.equal(yesCount, 4, `Expected 4/4 split on 8 faces, got ${yesCount}/8 for ${move.trait}`);
  g = G.apply(g, move).state;
  g = G.apply(g, { type: "ask", trait: "bowtie" }).state;

  // Step 3 (4 candidates): Hard AI MUST pick a 2/2 split trait
  assert.equal(G.standingFaces(g, 1).length, 4);
  move = G.chooseAiAction(g, () => 0);
  assert.equal(move.type, "ask");
  yesCount = G.standingFaces(g, 1).filter(id => G.answerTrait(id, move.trait)).length;
  assert.equal(yesCount, 2, `Expected 2/2 split on 4 faces, got ${yesCount}/4 for ${move.trait}`);
  g = G.apply(g, move).state;
  g = G.apply(g, { type: "ask", trait: "necklace" }).state;

  // Step 4 (2 candidates): Hard AI MUST pick a 1/1 split trait
  assert.equal(G.standingFaces(g, 1).length, 2);
  move = G.chooseAiAction(g, () => 0);
  assert.equal(move.type, "ask");
  yesCount = G.standingFaces(g, 1).filter(id => G.answerTrait(id, move.trait)).length;
  assert.equal(yesCount, 1, `Expected 1/1 split on 2 faces, got ${yesCount}/2 for ${move.trait}`);
  g = G.apply(g, move).state;
  g = G.apply(g, { type: "ask", trait: "bald" }).state;

  // Step 5 (1 candidate): Hard AI MUST guess Rose (6) and win!
  assert.deepEqual(G.standingFaces(g, 1), [6]);
  move = G.chooseAiAction(g, () => 0);
  assert.deepEqual(move, { type: "guess", faceId: 6 });
  g = G.apply(g, move).state;
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 1);

  // Full game simulation across Easy, Normal, and Hard verifying legality and save invariants on every move
  for (const difficulty of ["easy", "normal", "hard"]) {
    let s = 42;
    const rng = () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
    let match = G.create({ mode: "solo", difficulty, bestOf: 3, autoFlip: true, random: rng });
    let steps = 0;
    while (match.phase !== "over" && steps < 120) {
      assert.ok(G.valid(match, 1), `Invalid state on ${difficulty} step ${steps}`);
      const action = G.chooseAiAction(match, rng);
      match = G.apply(match, action, rng).state;
      steps++;
    }
    assert.equal(match.phase, "over", `${difficulty} simulation should terminate cleanly`);
    assert.ok(match.winner === 0 || match.winner === 1);
    assert.ok(G.valid(match, 1));
  }
});

test("pick-secretly mode lets both sides choose their mystery face before Turn 1", () => {
  let g = G.create({ mode: "duel", pickMode: "choose", starter: 0 });
  assert.equal(g.phase, "pick");
  assert.equal(g.sides[0].secret, -1);
  assert.equal(g.sides[1].secret, -1);
  assert.ok(G.valid(g, 2));

  g = G.apply(g, { type: "pickSecret", faceId: 5 }).state;
  assert.equal(g.phase, "pick");
  assert.equal(g.current, 1);
  assert.equal(g.sides[0].secret, 5);

  g = G.apply(g, { type: "pickSecret", faceId: 11 }).state;
  assert.equal(g.phase, "ask");
  assert.equal(g.current, 0);
  assert.equal(g.sides[1].secret, 11);
  assert.ok(G.valid(g, 2));

  // Solo pick-secretly automatically assigns a distinct AI mystery face
  let solo = G.create({ mode: "solo", pickMode: "choose", random: () => 0 });
  solo = G.apply(solo, { type: "pickSecret", faceId: 0 }, () => 0).state;
  assert.equal(solo.phase, "ask");
  assert.equal(solo.sides[0].secret, 0);
  assert.notEqual(solo.sides[1].secret, 0);
  assert.ok(G.valid(solo, 1));
});

test("mysterySummary returns only that side's own secret and save validation rejects tampered states", () => {
  let g = G.create({ mode: "duel", bestOf: 3, autoFlip: true });
  g.sides[0].secret = 3; // Noor
  g.sides[1].secret = 12; // Felix

  const sum0 = G.mysterySummary(g, 0);
  const sum1 = G.mysterySummary(g, 1);
  assert.equal(sum0.name, "Noor");
  assert.equal(sum1.name, "Felix");
  assert.ok(sum0.traits.includes("Hat"));
  assert.ok(sum1.traits.includes("Bow tie"));

  assert.ok(G.valid(g, 2));
  assert.equal(G.valid(g, 1), false);

  // Tampered answer contradicting opponent secret must fail validation
  const badAnswer = structuredClone(G.apply(g, { type: "ask", trait: "hat" }).state);
  badAnswer.sides[0].answers.hat = !badAnswer.sides[0].answers.hat;
  assert.equal(G.valid(badAnswer, 2), false);

  // Tampered secret out of range
  const badSecret = structuredClone(g);
  badSecret.sides[1].secret = 16;
  assert.equal(G.valid(badSecret, 2), false);

  // Tampered flip phase without pendingFlip
  const badPhase = structuredClone(g);
  badPhase.phase = "flip";
  assert.equal(G.valid(badPhase, 2), false);

  // Tampered HTML markup in log
  const badLog = structuredClone(g);
  badLog.log.push("<script>bad</script>");
  assert.equal(G.valid(badLog, 2), false);

  // Tampered bestOf / targetWins mismatch
  const badBestOf = structuredClone(g);
  badBestOf.targetWins = 5;
  assert.equal(G.valid(badBestOf, 2), false);
});
