import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/bright-sparks/board-data.js";
import "../src/games/bright-sparks/engine.js";
import "../src/core/table3d/layout.js";

const T = GamesBoardTrivial;
const Q = GamesBoardQuiz;
const act = (g, type, data = {}) => T.apply(g, { type, ...data }).state;
const rightOf = g => g.question.line.split("|")[2];
const wrongOf = g => g.question.line.split("|")[3];

test("wheel graph has hub, 6 headquarters, 6 spokes, roll-again spaces and balanced categories", () => {
  assert.equal(T.board.length, 61);
  assert.equal(T.categories.length, 6);
  assert.equal(T.board[0].kind, "hub");
  assert.equal(T.board[0].neighbors.length, 6);
  const hqs = T.board.filter(b => b.kind === "hq");
  assert.equal(hqs.length, 6);
  assert.deepEqual(hqs.map(b => b.category).sort(), [0, 1, 2, 3, 4, 5]);
  assert.equal(T.board.filter(b => b.kind === "rollAgain").length, 12);
  assert.equal(T.board.filter(b => b.spoke).length, 24);
  // Symmetric adjacency
  for (const space of T.board) {
    for (const n of space.neighbors) {
      assert.ok(T.board[n].neighbors.includes(space.index), `Missing reverse edge ${n} -> ${space.index}`);
    }
  }
  // 3D layout matches space count and has zero overlapping centers
  const points = GamesBoardTable.wheelLayout(T.sectors, T.between, T.spokeLen);
  assert.equal(points.length, T.board.length);
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dist = Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z);
      assert.ok(dist > 0.58, `Spaces ${i} and ${j} too close: ${dist}`);
    }
  }
});

test("all built-in questions map cleanly into the 6 board categories with ample questions each", () => {
  const decks = T.buildDecks();
  assert.equal(decks.length, 6);
  const total = decks.reduce((sum, list) => sum + list.length, 0);
  assert.equal(total, Q.bank.length);
  for (const list of decks) assert.ok(list.length >= 9);
  // Custom category names map deterministically to 0..5
  assert.equal(T.mapCategory("Astronomy"), 4);
  assert.equal(T.mapCategory("Cinema"), 1);
  assert.equal(T.mapCategory("UnknownCustomTopic"), T.mapCategory("UnknownCustomTopic"));
  assert.ok(T.mapCategory("UnknownCustomTopic") >= 0 && T.mapCategory("UnknownCustomTopic") < 6);
});

test("reachable spaces compute exact simple paths without backtracking from hub, spokes and ring", () => {
  // From Hub (0), rolling 1 reaches the 6 inner spoke spaces
  const hub1 = T.reachable(0, 1);
  assert.deepEqual(hub1.map(r => r.to), [37, 41, 45, 49, 53, 57]);
  assert.ok(hub1.every(r => r.path.length === 1));

  // From Hub (0), rolling 5 reaches all 6 HQ spaces directly
  const hub5 = T.reachable(0, 5);
  assert.deepEqual(hub5.map(r => r.to), [1, 7, 13, 19, 25, 31]);
  assert.ok(hub5.every(r => r.path.length === 5 && T.board[r.to].kind === "hq"));

  // From Hub (0), rolling 6 goes past each HQ one step onto the ring (12 spaces), never back to Hub
  const hub6 = T.reachable(0, 6);
  assert.equal(hub6.length, 12);
  assert.ok(!hub6.some(r => r.to === 0));

  // From HQ 0 (space 1), rolling 5 reaches Hub (0), clockwise space 6, and counter-clockwise space 32
  const hq5 = T.reachable(1, 5);
  assert.deepEqual(hq5.map(r => r.to), [0, 6, 32]);

  // From HQ 0 (space 1), rolling 6 reaches adjacent HQs (7 and 31) and 5 spaces down the other spokes via Hub
  const hq6 = T.reachable(1, 6);
  assert.deepEqual(hq6.map(r => r.to), [7, 31, 41, 45, 49, 53, 57]);
  const viaHub = hq6.find(r => r.to === 41);
  assert.deepEqual(viaHub.path, [40, 39, 38, 37, 0, 41]);

  // From a ring space adjacent to HQ 0 (space 2), rolling 2 can go CW (4), CCW (36), or turn down spoke 0 (40)
  const ring2 = T.reachable(2, 2);
  assert.deepEqual(ring2.map(r => r.to), [4, 36, 40]);

  assert.throws(() => T.reachable(0, 0));
  assert.throws(() => T.reachable(0, 7));
});

test("correct answer keeps turn, HQ earns token once, roll-again grants immediate reroll, wrong passes turn", () => {
  let g = T.create(3);
  assert.ok(T.valid(g, 3));

  // Team 0 rolls 5 from Hub and moves to HQ 0 (space 1, category 0)
  let res = T.apply(g, { type: "roll", die: 5 });
  assert.deepEqual(res.events, [{ die: 5 }]);
  g = res.state;
  assert.equal(g.phase, "choose");

  res = T.apply(g, { type: "move", to: 1 });
  assert.equal(res.events.filter(e => e.hop !== undefined).length, 5);
  assert.ok(res.events.some(e => e.deck === 0));
  g = res.state;
  assert.equal(g.phase, "question");
  assert.equal(g.question.hq, true);
  assert.equal(g.question.category, 0);

  // Correct answer on HQ earns category 0 token and keeps turn
  res = T.apply(g, { type: "answer", choice: rightOf(g) });
  assert.ok(res.events.some(e => e.token === 0 && e.team === 0));
  g = res.state;
  assert.equal(g.phase, "reveal");
  assert.equal(g.result.earnedToken, true);
  assert.deepEqual(g.players[0].tokens, [0]);

  g = act(g, "continue");
  assert.equal(g.phase, "roll");
  assert.equal(g.current, 0);

  // Roll 2 from space 1 -> space 3 is a Roll Again space; immediate reroll with no question
  g = act(g, "roll", { die: 2 });
  g = act(g, "move", { to: 3 });
  assert.equal(T.board[3].kind, "rollAgain");
  assert.equal(g.phase, "roll");
  assert.equal(g.current, 0);

  // Roll 2 back to HQ 0 (space 1) and answer right again: no duplicate token, still keeps turn
  g = act(g, "roll", { die: 2 });
  g = act(g, "move", { to: 1 });
  g = act(g, "answer", { choice: rightOf(g) });
  assert.equal(g.result.earnedToken, false);
  assert.deepEqual(g.players[0].tokens, [0]);
  g = act(g, "continue");
  assert.equal(g.current, 0);

  // Roll 1 onto regular space 2 and answer wrong -> turn passes to Team 1
  g = act(g, "roll", { die: 1 });
  g = act(g, "move", { to: 2 });
  assert.equal(g.question.hq, false);
  g = act(g, "answer", { choice: wrongOf(g) });
  assert.equal(g.result.hit, false);
  g = act(g, "continue");
  assert.equal(g.current, 1);
  assert.equal(g.phase, "roll");
});

test("landing on hub before 6 tokens lets active player choose a wild category without winning", () => {
  let g = T.create(2);
  g.players[0].pos = 37; // 1 step from Hub
  g.players[0].tokens = [0, 1, 2];
  g = act(g, "roll", { die: 1 });
  g = act(g, "move", { to: 0 });
  assert.equal(g.phase, "hubCategory");
  assert.equal(T.actor(g), 0);
  assert.ok(T.valid(g, 2));

  g = act(g, "pickCategory", { category: 4 });
  assert.equal(g.phase, "question");
  assert.equal(g.question.category, 4);
  assert.equal(g.question.final, false);
  assert.equal(g.question.hq, false);

  // Correct answer keeps turn, does not grant a token or win
  g = act(g, "answer", { choice: rightOf(g) });
  assert.equal(g.phase, "reveal");
  assert.deepEqual(g.players[0].tokens, [0, 1, 2]);
  assert.equal(g.winner, -1);
});

test("multiplayer hub final lets opponents pick category; wrong answer requires leaving hub; right wins", () => {
  let g = T.create(3);
  g.players[0].pos = 37; // 1 step from Hub
  g.players[0].tokens = [0, 1, 2, 3, 4, 5];

  g = act(g, "roll", { die: 1 });
  g = act(g, "move", { to: 0 });
  assert.equal(g.phase, "finalCategory");
  // Opponent (Team 1) chooses the final category
  assert.equal(T.actor(g), 1);
  assert.ok(T.valid(g, 3));

  g = act(g, "pickCategory", { category: 2 });
  assert.equal(g.phase, "question");
  assert.equal(g.question.final, true);
  assert.equal(g.question.category, 2);
  assert.equal(T.actor(g), 0);

  // Wrong answer on final question -> does not win, turn passes
  g = act(g, "answer", { choice: wrongOf(g) });
  assert.equal(g.phase, "reveal");
  assert.equal(g.winner, -1);
  g = act(g, "continue");
  assert.equal(g.current, 1);

  // When Team 0 gets their turn back on the Hub, every roll must leave the Hub (0 not reachable)
  g.current = 0;
  g.phase = "roll";
  g = act(g, "roll", { die: 2 });
  const targets = T.reachable(g.players[0].pos, g.die);
  assert.ok(!targets.some(r => r.to === 0));
  assert.throws(() => T.apply(g, { type: "move", to: 0 }));

  // Team 0 leaves Hub to space 38 (spoke 0, step 2), then later rolls 2 back to Hub and wins
  g = act(g, "move", { to: 38 });
  g = act(g, "answer", { choice: rightOf(g) });
  g = act(g, "continue");
  g = act(g, "roll", { die: 2 });
  assert.ok(T.reachable(38, 2).some(r => r.to === 0));
  g = act(g, "move", { to: 0 });
  assert.equal(g.phase, "finalCategory");
  g = act(g, "pickCategory", { category: 5 });
  g = act(g, "answer", { choice: rightOf(g) });
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 0);
  assert.equal(g.result.won, true);
  assert.throws(() => T.apply(g, { type: "roll", die: 1 }));
});

test("solo play supports 1 team, random final category at hub and full win", () => {
  let g = T.create(1, { timed: true });
  assert.ok(T.valid(g, 1));
  g.players[0].pos = 41; // 1 step from Hub
  g.players[0].tokens = [0, 1, 2, 3, 4, 5];

  g = act(g, "roll", { die: 1 });
  // Solo supplies random category directly when moving into Hub with all 6 gems
  g = act(g, "move", { to: 0, category: 3 });
  assert.equal(g.phase, "question");
  assert.equal(g.question.final, true);
  assert.equal(g.question.category, 3);

  // Timeout (choice: null) fails final question and advances round on continue
  g = act(g, "answer", { choice: null });
  assert.equal(g.result.hit, false);
  assert.equal(g.result.timedOut, true);
  g = act(g, "continue");
  assert.equal(g.round, 2);
  assert.equal(g.current, 0);

  // Leave hub, return, and answer final correctly to win
  g = act(g, "roll", { die: 1 });
  g = act(g, "move", { to: 37 });
  g = act(g, "answer", { choice: rightOf(g) });
  g = act(g, "continue");
  g = act(g, "roll", { die: 1 });
  g = act(g, "move", { to: 0, category: 1 });
  g = act(g, "answer", { choice: rightOf(g) });
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 0);
});

test("supports up to 6 teams, recycles exhausted category decks and validates saves strictly", () => {
  const g6 = T.create(6);
  assert.equal(g6.players.length, 6);
  assert.ok(T.valid(g6, 6));
  assert.throws(() => T.create(0));
  assert.throws(() => T.create(7));

  // Exhaust category 0 deck and ensure it recycles without throwing
  let g = T.create(1);
  const initialCount = g.decks[0].length;
  for (let i = 0; i < initialCount + 3; i++) {
    g.players[0].pos = 37;
    g.phase = "roll";
    g = act(g, "roll", { die: 1 });
    g = act(g, "move", { to: 0 });
    g = act(g, "pickCategory", { category: 0 });
    assert.ok(g.question.line.includes("|"));
    g = act(g, "answer", { choice: rightOf(g) });
    g = act(g, "continue");
  }
  assert.ok(T.valid(g, 1));

  // Reject tampered saves
  const badTokens = structuredClone(g6);
  badTokens.players[0].tokens = [0, 0];
  assert.equal(T.valid(badTokens, 6), false);

  const badFinal = structuredClone(g6);
  badFinal.phase = "finalCategory";
  assert.equal(T.valid(badFinal, 6), false);
});

test("a roll offers at most three topics, all different, and always the best one for the next gem", () => {
  let seed = 9;
  const die = () => 1 + (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % 6;
  for (const goal of [3, 6]) {
    let g = T.create(2, { goal }), turns = 0;
    while (g.phase !== "over" && turns++ < 4000) {
      if (g.phase === "roll") g = act(g, "roll", { die: die() });
      else if (g.phase === "choose") {
        const all = T.reachable(g.players[g.current].pos, g.die).map(t => t.to), offer = T.choices(g);
        assert.ok(offer.length >= 1 && offer.length <= 3);
        assert.equal(new Set(offer.map(t => t.topic)).size, offer.length);
        assert.ok(offer.every(t => all.includes(t.to)));
        const wins = all.filter(to => T.ready(g) ? to === 0 : T.board[to].kind === "hq" && !g.players[g.current].tokens.includes(T.board[to].category));
        assert.equal(offer[0].prize, wins.length > 0);
        g = act(g, "move", { to: offer[0].to });
      } else if (g.phase === "question") g = act(g, "answer", { choice: g.question.line.split("|")[turns % 5 ? 2 : 3] });
      else if (g.phase === "reveal") g = act(g, "continue");
      else g = act(g, "pickCategory", { category: turns % 6 });
      if (g.phase !== "over") assert.ok(T.valid(g, 2));
    }
    assert.equal(g.phase, "over");
    assert.ok(g.players[g.winner].tokens.length >= goal);
  }
  assert.throws(() => T.create(2, { goal: 7 }));
  const old = T.create(2);
  delete old.goal;
  assert.ok(T.valid(old, 2) && T.goal(old) === 6);
});

test("Turn 1 from the Hub breaks equal-value category ties fairly across all 6 topics", () => {
  const seen = new Set();
  for (let d = 1; d <= 5; d++) {
    const g = act(T.create(2), "roll", { die: d });
    for (const c of T.choices(g)) seen.add(c.topic);
  }
  assert.equal(seen.size, 6, "Expected all 6 categories to appear across Turn-1 Hub rolls, got " + [...seen]);
});

test("any team can start a match", () => {
  const g = T.create(3, { starter:2 });
  assert.equal(g.current, 2);
  assert.ok(T.valid(g, 3));
  assert.throws(() => T.create(3, { starter:3 }));
});
