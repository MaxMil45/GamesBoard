// The quiz show rules of Trivial Chase, and its big question set.
import test from "node:test";
import assert from "node:assert/strict";
for (const file of ["board-data", "questions", "more-questions", "engine", "show"]) await import(`../src/games/bright-sparks/${file}.js`);
const S = GamesBoardShow, Q = GamesBoardQuiz;
const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const plain = g => JSON.parse(JSON.stringify(g));
const to = (g, type, random = seeded()) => {
  // The rounds between are drawn, so ask for the one under test.
  if (type !== "quick" && type !== "final") g.plan[1] = type;
  while (!(g.phase === "play" && S.kind(g) === type)) {
    if (g.phase === "play") S.pass(g, g.players.keys());
    if (g.phase === "choose") S.choose(g, g.chooser, g.choices[0], { random });
    else S.next(g, { random });
  }
  return g;
};

test("over a thousand questions, all with a level, a fact and four different answers", () => {
  assert.ok(TriviaExtra.questions.length > 1200);
  assert.ok(TriviaExtra.questions.every(q => Q.bank.includes(q.line)), "every one passes the pack rules and repeats nothing");
  for (const level of [0, 1, 2, 3]) assert.ok(Q.bank.filter(l => Q.level(l) === level).length >= 200, "level " + level);
  assert.ok(TriviaExtra.questions.every(q => q.fact.length > 10 && !/[<>#@]/.test(q.line + q.fact)));
  for (const g of TriviaExtra.grabs) assert.equal(new Set([...g.right, ...g.wrong]).size, 12);
  for (const r of TriviaExtra.ranks) assert.equal(new Set(r.list.map(x => x[0])).size, 8);
});

test("quick fire: speed and streaks score, a miss ends the streak", () => {
  const g = to(S.create(3), "quick"), a = g.ask;
  g.players[1].streak = 3;
  S.pick(g, 0, a.answer, 1);
  assert.equal(S.pick(g, 0, a.answer, 1), false, "one answer each");
  S.pick(g, 1, a.answer, 0);
  assert.equal(g.phase, "play");
  S.pick(g, 2, (a.answer + 1) % 4, 1);
  assert.equal(g.phase, "reveal");
  assert.deepEqual(g.players.map(p => p.score), [150, 160, 0]);
  assert.deepEqual(g.players.map(p => p.streak), [1, 4, 0]);
});

test("a streak brings harder questions, and a miss by everyone eases off", () => {
  const g = S.create(2), random = seeded();
  S.next(g, { random });
  assert.equal(g.ask.level, 0);
  g.players[0].streak = 9;
  S.pass(g, [0, 1]);
  g.players[0].streak = 9;
  g.cool = 0;
  S.next(g, { random });
  assert.equal(g.ask.level, 3);
  S.pass(g, [0, 1]);
  assert.equal(g.cool, 1);
  assert.equal(S.heat(g), 0);
});

test("snatch: first tap keeps the tile, a wrong tap costs 50 and puts you out", () => {
  const g = to(S.create(2), "grab"), good = g.ask.good.flatMap((x, i) => x ? [i] : []), bad = g.ask.good.indexOf(false);
  g.players[1].score = 500;
  assert.ok(S.pick(g, 0, good[0]));
  assert.equal(S.pick(g, 1, good[0]), false, "already taken");
  S.pick(g, 1, good[1]);
  S.pick(g, 1, bad);
  assert.equal(S.pick(g, 1, good[2]), false, "out of this board");
  for (const tile of good.slice(2)) S.pick(g, 0, tile);
  assert.equal(g.phase, "reveal");
  assert.deepEqual(g.players.map(p => p.score), [500, 550]);
});

test("top of the list: nobody can take the same answer, and better answers score more", () => {
  const g = to(S.create(2), "close"), best = g.ask.place.indexOf(0), last = g.ask.place.indexOf(7), before = g.players.map(p => p.score);
  S.pick(g, 1, best);
  assert.equal(S.pick(g, 0, best), false);
  S.pick(g, 0, last);
  assert.equal(g.phase, "reveal");
  assert.deepEqual(g.players.map((p, i) => p.score - before[i]), [0, 200]);
});

test("the plan: Quick Fire first, the final last, Snatch! always, and no stealing alone", () => {
  for (let seed = 1; seed < 60; seed++) for (const n of [1, 4]) for (const long of [false, true]) {
    const { plan } = S.create(n, { long, random:seeded(seed * 331) });
    assert.equal(plan.length, long ? (n > 1 ? 6 : 5) : 4);
    assert.ok(plan[0] === "quick" && plan.at(-1) === "final" && plan.includes("grab"));
    assert.ok(n > 1 || !plan.includes("steal"));
  }
});

test("call the topic: whoever is behind chooses first, no topic twice, and the chooser scores double", () => {
  const g = S.create(3), random = seeded();
  g.plan[1] = "topic";
  while (g.phase !== "choose") {
    if (g.phase === "play") S.pass(g, [0, 1, 2]);
    g.players[0].score = 300;
    g.players[2].score = 100;
    S.next(g, { random });
  }
  assert.deepEqual(g.turns, [1, 2, 0]);
  assert.equal(S.choose(g, 0, 3, { random }), false, "not theirs to choose");
  assert.ok(S.choose(g, 1, 3, { random }));
  assert.equal(g.ask.topic, 3);
  for (const p of g.players) p.streak = 0;
  for (const i of [0, 1, 2]) S.pick(g, i, g.ask.answer, 0);
  assert.equal(g.ask.gain[1], g.ask.gain[0] * 2);
  S.next(g, { random });
  assert.equal(g.chooser, 2);
  assert.equal(g.choices.includes(3), false);
});

test("stop, thief: the fastest right answer steals, and nobody can go below nothing", () => {
  const g = to(S.create(3), "steal"), random = seeded();
  [0, 90, 500].forEach((n, i) => { g.players[i].score = n; });
  S.pick(g, 2, (g.ask.answer + 1) % 4, 1);
  S.pick(g, 1, g.ask.answer, .2);
  S.pick(g, 0, g.ask.answer, .9);
  assert.equal(g.ask.fastest, 0);
  g.players[1].score = 90;
  const mine = g.players[0].score;
  S.next(g, { random });
  assert.equal(g.phase, "choose");
  assert.deepEqual(g.choices, [1, 2]);
  assert.equal(S.choose(g, 0, 0, { random }), false, "not from yourself");
  assert.equal(S.choose(g, 0, 1, { random }), 90);
  assert.deepEqual(g.players.map(p => p.score), [mine + 90, 0, 500]);
  assert.equal(g.phase, "play");
  S.pass(g, [0, 1, 2]);
  S.next(g, { random });
  assert.equal(g.phase, "play", "nobody was right, so nobody steals");
});

test("gems: points win them once each, and losing points does not lose a gem", () => {
  const g = to(S.create(2), "quick");
  g.players[0].score = S.targets(g)[0] - 10;
  S.pick(g, 0, g.ask.answer, 0);
  S.pick(g, 1, (g.ask.answer + 1) % 4, 0);
  assert.deepEqual(g.players[0].gems, [g.ask.topic]);
  assert.deepEqual(g.ask.won, [[0, g.ask.topic]]);
  g.players[0].score = 0;
  S.next(g, { random:seeded(3) });
  g.players[0].score = S.targets(g)[0];
  S.pass(g, [0, 1]);
  assert.equal(g.players[0].gems.length, 1);
});

test("the final: a wrong answer puts you out until the next topic, and the last one in takes the gem", () => {
  const g = to(S.create(3), "final"), random = seeded(), topic = g.final.topics[0], right = i => S.pick(g, i, g.ask.answer), wrong = i => S.pick(g, i, 1 - g.ask.answer);
  assert.equal(g.ask.topic, topic);
  wrong(0); wrong(1); wrong(2);
  assert.deepEqual(g.final.still, [0, 1, 2], "all wrong, so all stay");
  S.next(g, { random });
  right(0); right(1); wrong(2);
  assert.deepEqual(g.ask.fell, [2]);
  S.next(g, { random });
  assert.equal(g.ask.topic, topic);
  assert.equal(S.can(g, 2, 0), false, "sitting out");
  right(0); wrong(1);
  assert.deepEqual(g.players.map(p => p.gems.length), [1, 0, 0]);
  S.next(g, { random });
  assert.equal(g.ask.topic, g.final.topics[1]);
  assert.deepEqual(g.final.still, [0, 1, 2]);
  // Everyone who lasts four questions wins one. The sixth gem ends the show.
  g.players[1].gems = [0, 1, 2, 3, 4, 5].filter(n => n !== g.ask.topic);
  for (let k = 0; k < S.ASKS; k++) { right(0); right(1); wrong(2); if (g.phase === "reveal" && !g.final.done) S.next(g, { random }); }
  assert.deepEqual(g.players.map(p => p.gems.length), [2, 6, 0]);
  S.next(g, { random });
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 1);
});

test("hundreds of whole shows finish, never repeat a question, and every moment can be saved", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const random = seeded(seed * 977), n = 1 + seed % 6, g = S.create(n, { long:seed % 2 === 0, slow:seed % 3 === 0, random });
    let moves = 0;
    while (g.phase !== "over") {
      assert.ok(++moves < 3000, "stuck");
      assert.ok(S.valid(plain(g), n), "save at " + g.phase + " " + S.kind(g));
      assert.doesNotMatch(JSON.stringify(g), /[<>]/);
      if (g.phase === "choose") { S.choose(g, g.chooser, g.choices[Math.floor(random() * g.choices.length)], { random }); continue; }
      if (g.phase !== "play") { S.next(g, { random }); continue; }
      const i = Math.floor(random() * n);
      if (random() < .03) S.pass(g, [i]);
      else S.pick(g, i, Math.floor(random() * g.ask.options.length), random());
    }
    const lines = g.used.filter(k => k.includes("|"));
    assert.equal(new Set(lines).size, lines.length);
    assert.equal(g.winner, S.order(g)[0]);
  }
});

test("a broken save is refused", () => {
  const g = to(S.create(2), "close");
  for (const spoil of [x => x.plan.pop(), x => x.ask.options.pop(), x => x.players.pop(), x => { x.ask.place[0] = 9; }, x => { x.phase = "over"; }, x => { x.players[0].score = -1; }]) {
    const bad = plain(g);
    spoil(bad);
    assert.equal(S.valid(bad, 2), false);
  }
});
