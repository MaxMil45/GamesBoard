import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/mafia/engine.js";
const M = GamesBoardMafia;
const seeded = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
// Seat 0 and 1 are the Mafia, 2 the detective, 3 the doctor and the rest villagers.
const table = (n = 8, rules) => {
  const g = M.create(n, rules, seeded(4));
  g.roles.sort((a, b) => ["mafia","detective","doctor","jester","villager"].indexOf(a) - ["mafia","detective","doctor","jester","villager"].indexOf(b));
  return g;
};
const all = (g, type, targets) => targets.reduce((state, target, seat) => target === null ? state : M.apply(state, { type, seat, target }), g);
const begin = (n, rules) => M.apply(table(n, rules), { type:"skip" });

test("Mafia deals the right roles for every table size", () => {
  for (let n = 5; n <= 10; n++) for (const jester of [false, true]) {
    const g = M.create(n, { jester }, seeded(n)), has = r => g.roles.filter(x => x === r).length;
    assert.deepEqual([has("mafia"), has("detective"), has("doctor"), has("jester"), g.roles.length], [n > 7 ? 2 : 1, 1, 1, +jester, n]);
    assert.ok(M.valid(g, n));
  }
  assert.throws(() => M.create(4));
  assert.throws(() => M.create(11));
});

test("The night waits for everyone, so nobody can tell who has a power", () => {
  let g = begin();
  g = all(g, "pick", [4, 4, 0, 2, 5, 4, 0]);
  assert.equal(g.phase, "night");
  assert.deepEqual(M.waiting(g), [7]);
  g = M.apply(g, { type:"pick", seat:7, target:0 });
  assert.equal(g.phase, "morning");
  assert.deepEqual([g.alive[4], g.last.hit, g.checks], [false, 4, [{ night:1, seat:0, mafia:true }]]);
});

test("The doctor saves, but never the same player twice in a row", () => {
  let g = all(begin(), "pick", [4, 4, 0, 4, 5, 4, 0, 0]);
  assert.deepEqual([g.last, g.alive.every(Boolean)], [{ type:"dawn", hit:null, safe:true }, true]);
  g = M.apply(M.apply(M.apply(M.apply(g, { type:"next" }), { type:"call" }), { type:"skip" }), { type:"next" });
  assert.equal(g.night, 2);
  assert.throws(() => M.apply(g, { type:"pick", seat:3, target:4 }), RangeError);
  assert.ok(M.apply(g, { type:"pick", seat:3, target:3 }));
});

test("The Mafia may change their minds, and the last choice counts", () => {
  let g = begin();
  g = M.apply(g, { type:"pick", seat:0, target:4 });
  g = M.apply(g, { type:"pick", seat:1, target:5 });
  g = M.apply(g, { type:"pick", seat:0, target:6 });
  assert.throws(() => M.apply(g, { type:"pick", seat:0, target:1 }), RangeError);
  g = M.apply(g, { type:"pick", seat:2, target:0 });
  assert.throws(() => M.apply(g, { type:"pick", seat:2, target:1 }), RangeError);
  for (const [seat, target] of [[3, 2], [4, 0], [5, 0], [6, 0], [7, 0]]) g = M.apply(g, { type:"pick", seat, target });
  assert.equal(g.last.hit, 6);
});

test("Votes: most wins, a tie or a majority for nobody sends no one away", () => {
  const day = () => M.apply(M.apply(all(begin(), "pick", [4, 4, 0, 4, 5, 4, 0, 0]), { type:"next" }), { type:"call" });
  assert.equal(all(day(), "vote", [2, 2, 0, 0, 0, 2, 0, 0]).last.out, 0);
  assert.equal(all(day(), "vote", [2, 2, 0, 0, 0, 2, 99, 99]).last.out, null);
  assert.equal(all(day(), "vote", [2, 2, 99, 99, 0, 99, 99, 0]).last.out, null);
  assert.throws(() => M.apply(day(), { type:"vote", seat:0, target:0 }), RangeError);
  // Someone who has wandered off counts as a vote for nobody.
  assert.equal(M.apply(M.apply(day(), { type:"vote", seat:0, target:2 }), { type:"skip" }).last.out, null);
});

test("Each side wins at the right moment, and the jester wins alone", () => {
  const vote = (g, seat) => { g.phase = "vote"; g.votes = g.votes.map(() => null); return M.apply(all(g, "vote", g.alive.map((ok, i) => ok ? i === seat ? 99 : seat : null)), { type:"next" }); };
  let g = begin();
  g = vote(g, 0);
  assert.equal(g.phase, "night");
  g = vote(g, 1);
  assert.deepEqual([g.phase, g.winner, M.winners(g)], ["over", "town", [2, 3, 4, 5, 6, 7]]);
  g = begin(5);
  g = vote(g, 1);
  g = vote(g, 2);
  assert.equal(g.phase, "night");
  g = vote(g, 3);
  assert.deepEqual([g.winner, M.winners(g)], ["mafia", [0]]);
  g = begin(8, { jester:true });
  g = vote(g, 4);
  assert.deepEqual([g.winner, M.winners(g)], ["jester", [4]]);
});

test("No seat is ever sent a secret that is not its own", () => {
  let g = begin();
  g = all(g, "pick", [4, null, 0, 2]);
  const tv = M.view(g, null), villager = M.view(g, 5), partner = M.view(g, 1), detective = M.view(g, 2), doctor = M.view(g, 3);
  assert.deepEqual([tv.known.every(r => r === null), tv.role, tv.pick, tv.targets, tv.checks, tv.partners], [true, null, null, [], [], []]);
  assert.deepEqual(villager.known.map(Boolean), [false, false, false, false, false, true, false, false]);
  assert.deepEqual([villager.partners, villager.checks, villager.saved], [[], [], null]);
  assert.deepEqual([partner.partners, partner.known.slice(0, 3)], [[[0, 4]], ["mafia", "mafia", null]]);
  assert.deepEqual([detective.checks, detective.known[0]], [[{ night:1, seat:0, mafia:true }], null]);
  assert.deepEqual(doctor.checks, []);
  // The same words reach a villager whoever the others are, so nothing slips out by accident.
  const swapped = structuredClone(g);
  [swapped.roles[0], swapped.roles[6]] = [swapped.roles[6], swapped.roles[0]];
  assert.deepEqual(M.view(swapped, 5), villager);
  assert.deepEqual(M.view(swapped, null), tv);
  // A ghost may see it all, and with secret departures the living may not.
  g.alive[6] = false;
  assert.ok(M.view(g, 6).known.every(Boolean));
  g.rules.reveal = false;
  assert.equal(M.view(g, 5).known[6], null);
});

test("Computers finish every match, and both sides have a fair chance", () => {
  const random = seeded(77);
  for (let n = 5; n <= 10; n++) {
    const wins = { town:0, mafia:0, jester:0 };
    for (let k = 0; k < 240; k++) {
      let g = M.create(n, { jester:k % 4 === 3, reveal:k % 3 > 0 }, random), steps = 0;
      while (g.phase !== "over") {
        assert.ok(++steps < 900 && M.valid(g, n), JSON.stringify(g));
        const todo = M.waiting(g), speaker = M.living(g).find(p => M.speaks(g, p));
        if (["morning","verdict"].includes(g.phase)) g = M.apply(g, { type:"next" });
        else if (g.phase === "day") {
          if (speaker !== undefined) g = M.apply(g, { type:"claim", seat:speaker });
          for (const p of M.living(g)) g = M.apply(g, M.ai(g, p, random));
          g = M.apply(g, { type:"call" });
        } else g = M.apply(g, M.ai(g, todo[Math.floor(random() * todo.length)], random));
      }
      wins[g.winner]++;
    }
    if (process.env.MAFIA_ODDS) console.log(n, wins);
    assert.ok(wins.town > 40 && wins.mafia > 40, n + " " + JSON.stringify(wins));
  }
});

test("Broken saves are turned away", () => {
  const g = begin();
  assert.ok(M.valid(g, 8) && !M.valid(g, 7) && !M.valid(null, 8) && !M.valid({}, 8));
  for (const change of [{ phase:"over" }, { night:0 }, { roles:g.roles.map(() => "villager") }, { roles:g.roles.map(() => "toString") }, { alive:g.alive.map((_, i) => i > 0) }, { picks:[1] }, { rules:null }, { winner:"town" }])
    assert.ok(!M.valid({ ...g, ...change }, 8), JSON.stringify(change));
});
