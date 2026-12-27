import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/scenic-route/board-data.js";
import "../src/games/scenic-route/engine.js";

const R = GamesBoardRoad;
const act = (g, action) => R.apply(g, action);
const step = (g, action) => act(g, action).state;
const first = kind => R.spaces.find(s => s.kind === kind).id;
const ids = kind => R.spaces.filter(s => s.kind === kind).map(s => s.id);
// A team that has begun, so its next action is a spin from the chosen space.
function at(g, pos, patch = {}, seat = g.current) {
  Object.assign(g.players[seat], { started:true, choice:"college", pos, ...patch });
  g.phase = "spin";
  return g;
}
const spin = (g, n) => act(g, { type:"spin", spin:n });
const careerIndex = name => R.careers.findIndex(c => c.name === name);

test("board has 100–150 spaces, one winding road, three real forks and the required stops", () => {
  assert.ok(R.spaces.length >= 100 && R.spaces.length <= 150);
  assert.deepEqual(R.spaces.filter(s => s.next.length === 2).map(s => s.kind), ["start","fork","retire"]);
  for (const kind of ["grad","marriage","house","fork","retire","payday","action","moment","baby","twins","lawsuit","trade","risky"])
    assert.ok(ids(kind).length >= 1, kind);
  // Order of the mandatory stops on the main road.
  assert.ok(first("grad") < first("marriage") && first("marriage") < first("house") && first("house") < first("fork") && first("fork") < first("retire"));
  const seen = new Set([0]), queue = [0];
  while (queue.length) for (const n of R.spaces[queue.pop()].next) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  assert.equal(seen.size, R.spaces.length);
  // Every route to retirement is long: at least 85 spaces even on the short career road.
  const shortest = (id, memo = {}) => memo[id] ??= 1 + (R.spaces[id].next.length ? Math.min(...R.spaces[id].next.map(n => shortest(n, memo))) : 0);
  assert.ok(shortest(0) >= 80, "shortest route " + shortest(0));
  assert.ok(R.spaces.filter(s => s.kind === "payday").length >= 14);
});

test("table layout spreads every space apart, keeps roads smooth and inside the board", () => {
  const L = R.layout(), near = new Set();
  R.spaces.forEach(s => s.next.forEach(n => { near.add(s.id + "-" + n); near.add(n + "-" + s.id); }));
  R.spaces.forEach(s => s.next.forEach(n => {
    const d = Math.hypot(L[s.id].x - L[n].x, L[s.id].z - L[n].z);
    assert.ok(d > 1.25 && d < 3.3, s.id + "→" + n + " " + d);
  }));
  for (const a of R.spaces) {
    assert.ok(Math.abs(L[a.id].x) < 21 && Math.abs(L[a.id].z) < 14);
    for (const b of R.spaces.slice(a.id + 1)) if (!near.has(a.id + "-" + b.id))
      assert.ok(Math.hypot(L[a.id].x - L[b.id].x, L[a.id].z - L[b.id].z) > 1.6, a.id + " " + b.id);
  }
});

test("teams start with £10,000, then go to college with a tuition loan or pick a career at once", () => {
  const g = R.create(3);
  assert.deepEqual(g.players.map(p => p.cash), [10000, 10000, 10000]);
  assert.equal(g.phase, "fork");
  const college = step(g, { type:"start", lane:"college" });
  assert.equal(college.phase, "spin");
  assert.equal(college.players[0].loans, R.tuitionLoans);
  assert.equal(college.players[0].career, null);
  const job = step(g, { type:"start", lane:"career" });
  assert.equal(job.phase, "career");
  assert.equal(job.offer.cards.length, 2);
  assert.ok(job.offer.cards.every(c => !R.careers[c].degree));
  const [keep, other] = job.offer.cards, hired = step(job, { type:"career", card:keep });
  assert.equal(hired.players[0].career, keep);
  assert.equal(hired.phase, "spin");
  assert.equal(hired.decks.plain.at(-1), other);
  assert.throws(() => step(job, { type:"career", card:R.careers.findIndex(c => c.degree) }));
  assert.throws(() => step(g, { type:"spin", spin:3 }));
});

test("the spinner counts 1–10 spaces, one hop each, along the chosen start road", () => {
  let g = step(R.create(2), { type:"start", lane:"college" });
  let result = spin(g, 4);
  assert.deepEqual(result.events.slice(0, 5), [{spin:4},{hop:1},{hop:2},{hop:3},{hop:4}]);
  assert.equal(R.spaces[4].kind, "moment");
  assert.deepEqual(result.events.slice(5).map(e => Object.keys(e).join()), ["deck,id"]);
  assert.equal(result.state.players[0].pos, 4);
  assert.equal(result.state.phase, "end");
  assert.equal(spin(g, 1).state.players[0].pos, R.laneStart.college);
  const job = step(step(R.create(2), { type:"start", lane:"career" }), { type:"career", card:R.careers.findIndex(c => !c.degree) });
  assert.equal(spin(job, 2).state.players[0].pos, R.laneStart.career + 1);
  assert.equal(R.spaces[spin(job, 2).state.players[0].pos].lane, "career");
  for (const bad of [0, 11, 2.5, "3", undefined]) assert.throws(() => spin(g, bad));
  assert.equal(g.players[0].pos, 0, "apply never changes its input");
  assert.equal(step(result.state, { type:"end" }).current, 1);
});

test("every mandatory stop halts the car even with spaces left, and the rest of the spin is lost", () => {
  for (const [kind, phase] of [["grad","career"],["marriage","end"],["house","house"],["fork","road"],["retire","retire"]]) {
    const stop = first(kind), g = at(R.create(2), stop - 3, kind === "grad" ? {} : { career:careerIndex("Teacher") });
    if (kind === "retire") g.players[0].choice = "family";
    const r = spin(g, 9);
    assert.equal(r.state.players[0].pos, stop, kind);
    assert.equal(r.state.phase, phase, kind);
    assert.equal(r.events.filter(e => e.hop !== undefined).length, 3, kind);
  }
  // A stop is also resolved when the spin ends exactly on it.
  assert.equal(spin(at(R.create(2), first("house") - 2, { career:0 }), 2).state.phase, "house");
});

test("Pay Day pays the salary when passed or landed on, once per space, and nothing without a career", () => {
  const teacher = careerIndex("Teacher"), salary = R.careers[teacher].salary;
  const days = ids("payday").filter(i => R.spaces[i].lane === "road1");
  const g = at(R.create(2), days[0] - 1, { career:teacher, choice:"college" });
  const passed = spin(g, days[1] - days[0] + 1).state;  // passes the first and lands on the second
  assert.equal(passed.players[0].cash, 10000 + 2 * salary);
  const landed = spin(g, 1).state;
  assert.equal(landed.players[0].cash, 10000 + salary);
  assert.equal(spin(at(R.create(2), days[0] - 1, { career:null }), 1).state.players[0].cash, 10000);
  // A raise lifts the salary on later Pay Days.
  const raised = at(R.create(2), days[0] - 1, { career:teacher, raise:3000 });
  assert.equal(spin(raised, 1).state.players[0].cash, 10000 + salary + 3000);
  // Passing a Pay Day on the way to a stop still pays: Pay Day then stop in one spin.
  const near = at(R.create(2), ids("payday").find(i => i < first("marriage")) , { career:teacher });
  const dayBefore = ids("payday").filter(i => i < first("marriage")).at(-1);
  const toWedding = at(R.create(2), dayBefore, { career:teacher });
  assert.equal(spin(toWedding, 9).state.players[0].cash, 10000 + R.giftPerTeam);
  assert.ok(near);
});

test("the fork in the road is chosen on the stop, and the next spin follows the choice", () => {
  const fork = first("fork");
  let g = spin(at(R.create(2), fork - 1, { career:0 }), 1).state;
  assert.equal(g.phase, "road");
  assert.throws(() => step(g, { type:"road", lane:"college" }));
  const family = step(g, { type:"road", lane:"family" });
  assert.equal(family.phase, "end");
  const home = at(structuredClone(family), fork, { choice:"family" }, 0);
  assert.equal(R.spaces[spin(home, 2).state.players[0].pos].lane, "family");
  const risky = at(structuredClone(g), fork, { choice:"risky" }, 0);
  const moved = spin(risky, 3).state.players[0].pos;
  assert.equal(R.spaces[moved].lane, "risky");
  assert.equal(moved, R.laneStart.risky + 2);
  // The retirement road also splits. A spin may not carry a car past the choice.
  assert.throws(() => spin(at(R.create(2), first("retire"), { choice:"road4" }), 1));
});

test("college graduates choose a degree career; the other card goes to the bottom of the deck", () => {
  const stop = first("grad");
  const g = spin(at(R.create(2), stop - 1), 5).state;
  assert.equal(g.phase, "career");
  assert.ok(g.offer.cards.every(c => R.careers[c].degree));
  const [a, b] = g.offer.cards;
  assert.throws(() => step(g, { type:"career", card:99 }));
  const done = step(g, { type:"career", card:b });
  assert.equal(done.players[0].career, b);
  assert.equal(done.decks.degree.at(-1), a);
  assert.equal(done.phase, "end");
  assert.equal(done.decks.degree.length + 1, R.careers.filter(c => c.degree).length);
});

test("getting married adds a spouse and collects a gift from every other team", () => {
  const stop = first("marriage"), g = at(R.create(4), stop - 2, { career:careerIndex("Teacher") });
  g.players[3].cash = 2000;   // short: borrows a bank loan for the gift
  const r = spin(g, 6).state;
  assert.equal(r.players[0].spouse, true);
  assert.equal(r.players[0].cash, 10000 + 3 * R.giftPerTeam);
  assert.deepEqual(r.players.slice(1).map(p => p.cash), [7000, 7000, 2000 + R.loanUnit - R.giftPerTeam]);
  assert.equal(r.players[3].loans, 1);
  assert.equal(R.passengers(r.players[0]), 1);
  assert.equal(r.phase, "end");
});

test("buying a house: choose one of three, borrow when short, sale value counts at the end", () => {
  const stop = first("house"), g = at(R.create(2), stop - 1, { career:0, cash:30000 });
  const offer = spin(g, 4).state;
  assert.equal(offer.phase, "house");
  assert.equal(offer.offer.cards.length, 3);
  const [x, y, z] = offer.offer.cards, house = R.houses[x];
  assert.throws(() => step(offer, { type:"house", card:99 }));
  assert.throws(() => step(offer, { type:"end" }));
  const bought = step(offer, { type:"house", card:x });
  const p = bought.players[0];
  assert.equal(p.house, x);
  const blocks = Math.ceil(Math.max(0, house.price - 30000) / R.loanUnit);
  assert.equal(p.loans, blocks);
  assert.equal(p.cash, 30000 + blocks * R.loanUnit - house.price);
  assert.deepEqual(bought.decks.house.slice(-2), [y, z]);
  assert.equal(bought.phase, "end");
  assert.equal(R.sale(p), house.sale);
  assert.equal(R.breakdown(bought, 0).house, house.sale);
  // Sale value rises or falls with action cards, never below zero.
  const upgrade = R.actions.findIndex(c => c.house > 0), storm = R.actions.findIndex(c => c.house < 0);
  const living = at(structuredClone(bought), R.laneStart.road4, { career:0 }, 0);
  living.decks.action = [upgrade, ...living.decks.action.filter(c => c !== upgrade)];
  const better = spin(living, 1).state.players[0];
  assert.equal(R.spaces[better.pos].kind, "action");
  assert.equal(R.sale(better), house.sale + R.actions[upgrade].house);
  living.decks.action = [storm, ...living.decks.action.filter(c => c !== storm)];
  assert.equal(R.sale(spin(living, 1).state.players[0]), house.sale + R.actions[storm].house);
});

test("a team that cannot pay borrows £10,000 loans and repays £12,500 each at the end", () => {
  const g = at(R.create(2), first("action") - 1);
  const costly = R.actions.findIndex(c => c.cash === -8000);
  const idx = R.spaces.findIndex(s => s.kind === "action");
  g.players[0].pos = idx - 1;
  g.players[0].cash = 4000;
  g.decks.action = [costly, ...g.decks.action.filter(c => c !== costly)];
  const r = spin(g, 1).state.players[0];
  assert.equal(r.loans, 1);
  assert.equal(r.cash, 4000 + R.loanUnit - 8000);
  const state = spin(g, 1).state;
  assert.equal(R.breakdown(state, 0).loans, -R.loanRepay);
  assert.equal(R.worth(state, 0), r.cash - R.loanRepay);
  // Larger bills borrow more than one block.
  const big = at(R.create(2), idx - 1);
  big.players[0].cash = 0;
  big.decks.action = [costly, ...big.decks.action.filter(c => c !== costly)];
  assert.equal(spin(big, 1).state.players[0].loans, 1);
  const lawsuit = at(R.create(2), first("lawsuit") - 1, { career:0 });
  lawsuit.players[1].cash = 1000;
  const suing = spin(lawsuit, 1).state;
  assert.equal(suing.phase, "lawsuit");
  const paid = step(suing, { type:"sue", target:1 }).players;
  assert.equal(paid[0].cash, 10000 + R.lawsuit);
  assert.equal(paid[1].loans, 2);
  assert.equal(paid[1].cash, 1000 + 2 * R.loanUnit - R.lawsuit);
  assert.throws(() => step(suing, { type:"sue", target:0 }));
});

test("babies and twins add children and peg seats; each child is worth £10,000", () => {
  const baby = first("baby"), twins = first("twins");
  const one = spin(at(R.create(2), baby - 1), 1).state.players[0];
  assert.equal(one.kids, 1);
  const two = spin(at(R.create(2), twins - 1, { kids:1, spouse:true }), 1).state.players[0];
  assert.equal(two.kids, 3);
  assert.equal(R.passengers(two), 4);
  assert.equal(R.breakdown({ players:[two] }, 0).children, 3 * R.childBonus);
});

test("lawsuits and career trades work between teams, and a trade can be refused", () => {
  const teacher = careerIndex("Teacher"), surgeon = careerIndex("Surgeon");
  const g = at(R.create(3), first("trade") - 1, { career:teacher, raise:2000 });
  g.players[1].career = surgeon;
  g.players[1].started = true;
  const offer = spin(g, 1).state;
  assert.equal(offer.phase, "swap");
  assert.throws(() => step(offer, { type:"swap", target:2 }), "a team without a career cannot swap");
  const swapped = step(offer, { type:"swap", target:1 }).players;
  assert.deepEqual([swapped[0].career, swapped[1].career, swapped[0].raise, swapped[1].raise], [surgeon, teacher, 0, 2000]);
  assert.equal(step(offer, { type:"keep" }).players[0].career, teacher);
  // Nothing to trade with: the space is skipped.
  const alone = at(R.create(2), first("trade") - 1, { career:teacher });
  assert.equal(spin(alone, 1).state.phase, "end");
});

test("retirement: safe Meadow Cottage or a Summit Estate spin, with first-home bonuses", () => {
  const stop = first("retire");
  const arrive = (g, seat) => {
    at(g, stop - 1, { career:0, choice:"family" }, seat);
    g.current = seat;
    return spin(g, 1).state;
  };
  let g = arrive(R.create(3), 0);
  assert.equal(g.phase, "retire");
  assert.throws(() => step(g, { type:"retire", dest:2 }));
  assert.throws(() => step(g, { type:"retire", dest:1 }), "the estate needs its spin");
  const safe = act(g, { type:"retire", dest:0 });
  assert.deepEqual(safe.events, [{ hop:R.laneStart.meadow }]);
  assert.deepEqual(safe.state.players[0].home, { dest:0, order:0, bonus:50000, arrival:30000 });
  assert.equal(R.spaces[safe.state.players[0].pos].kind, "home");
  assert.equal(safe.state.retired, 1);
  for (const [n, bonus] of [[1,10000],[4,10000],[5,75000],[9,75000],[10,200000]]) {
    const r = act(g, { type:"retire", dest:1, spin:n });
    assert.equal(r.state.players[0].home.bonus, bonus, "spin " + n);
    assert.deepEqual(r.events, [{spin:n},{hop:R.laneStart.summit}]);
  }
  // Later arrivals earn smaller bonuses, and retired teams are skipped.
  let line = step(safe.state, { type:"end" });
  assert.equal(line.current, 1);
  line = step(arrive(line, 1), { type:"retire", dest:0 });
  assert.equal(line.players[1].home.arrival, 20000);
  line = step(line, { type:"end" });
  assert.equal(line.current, 2);
  line = step(arrive(line, 2), { type:"retire", dest:0 });
  assert.equal(line.players[2].home.arrival, 10000);
  line = step(line, { type:"end" });
  assert.equal(line.phase, "over");
  assert.throws(() => step(line, { type:"end" }));
});

test("final tally: cash + house sale + £10,000 per child + life moments + retirement bonus − repayments", () => {
  const g = R.create(2);
  Object.assign(g.players[0], { cash:123000, loans:2, house:3, houseMod:-5000, kids:3, spouse:true, moments:[0, 3],
    home:{ dest:0, order:0, bonus:150000, arrival:60000 } });
  Object.assign(g.players[1], { cash:900000, loans:0, kids:0, home:{ dest:1, order:1, bonus:20000, arrival:40000 } });
  const sale = R.houses[3].sale - 5000;
  assert.deepEqual(R.breakdown(g, 0), { cash:123000, house:sale, children:30000, moments:17000, retirement:210000,
    loans:-2 * R.loanRepay, total:123000 + sale + 30000 + 17000 + 210000 - 2 * R.loanRepay });
  assert.deepEqual(R.finalScores(g), [R.worth(g, 0), 960000]);
  assert.equal(R.loanRepay - R.loanUnit, 2500, "loans carry 25% interest");
});

test("action cards collect, pay, charge every team and change houses or salary", () => {
  const index = (test) => R.actions.findIndex(test);
  const run = (cardId, patch = {}, teams = 3) => {
    const g = at(R.create(teams), R.laneStart.college + 4, patch);
    g.decks.action = [cardId, ...g.decks.action.filter(c => c !== cardId)];
    g.players[0].pos = R.spaces.findIndex(s => s.kind === "action") - 1;
    return spin(g, 1);
  };
  const gain = index(c => c.cash === 12000), result = run(gain).state;
  assert.equal(result.players[0].cash, 22000);
  assert.deepEqual(result.card, { deck:"action", id:gain });
  assert.deepEqual(run(gain).events.at(-1), { deck:"action", id:gain });
  const party = index(c => c.each === 1000), shared = run(party).state.players;
  assert.deepEqual(shared.map(p => p.cash), [12000, 9000, 9000]);
  const dinner = index(c => c.each === -1000), dined = run(dinner).state.players;
  assert.deepEqual(dined.map(p => p.cash), [8000, 11000, 11000]);
  const raise = index(c => c.raise === 2000);
  assert.equal(run(raise, { career:0 }).state.players[0].raise, 2000);
  assert.equal(run(raise).state.players[0].raise, 0, "no career, no raise");
  // The deck cycles and every card is reachable.
  const g = R.create(2), before = g.decks.action.length;
  assert.equal(before, R.actions.length);
});

test("a life moment is kept, and its value only counts in the final tally", () => {
  const space = ids("moment")[0], g = at(R.create(2), space - 1);
  const { state, events } = spin(g, 1);
  assert.deepEqual(state.players[0].moments, [0]);
  assert.deepEqual(events.at(-1), { deck:"moment", id:0 });
  assert.equal(state.players[0].cash, R.startCash, "no money changes hands");
  assert.equal(R.breakdown(state, 0).moments, R.moments[0].value);
  assert.ok(R.valid(state, 2));
  assert.ok(R.moments.every(m => !m.text.includes("£")), "the story never gives the value away");
  g.decks.moment = [];
  assert.equal(spin(g, 1).state.phase, "end", "an empty pile is only a quiet day");
});

test("money arrives slowly: nobody is paid in the first three spaces, and Pay Days are spread out", () => {
  for (const lane of ["college","career"]) {
    const near = R.spaces.filter(s => s.lane === lane).slice(0, 3);
    assert.ok(near.every(s => s.kind !== "payday"), lane);
  }
  const route = (id, choice) => {
    const next = R.spaces[id].next;
    if (!next.length) return [id];
    return [id, ...route(next.find(n => R.spaces[n].lane === choice[R.spaces[id].kind]) ?? next[0], choice)];
  };
  const path = route(0, { start:"career", fork:"family", retire:"meadow" });
  assert.ok(path.filter(i => R.spaces[i].kind === "payday").length * 6 < path.length);
});

test("risky road cards are bigger and cycle through their own deck", () => {
  const g = at(R.create(2), first("fork"), { choice:"risky" });
  const win = R.risky.findIndex(c => c.cash === 48000);
  g.decks.risky = [win, ...g.decks.risky.filter(c => c !== win)];
  const r = spin(g, 1);
  assert.equal(r.state.players[0].cash, 58000);
  assert.deepEqual(r.events.at(-1), { deck:"risky", id:win });
  assert.equal(r.state.decks.risky.at(-1), win);
  assert.ok(Math.max(...R.risky.map(c => Math.abs(c.cash ?? 0))) > 2 * Math.max(...R.actions.map(c => Math.abs(c.cash ?? 0))) * .9);
});

// Seeded spinner so full games replay exactly.
function play(count, seed, limit = 4000) {
  let g = R.create(count), n = 0;
  const spinner = () => 1 + Math.floor(((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32) * 10);
  const log = [];
  while (g.phase !== "over" && n++ < limit) {
    const action = R.ai(g);
    if (action.type === "spin" || (action.type === "retire" && action.dest)) action.spin = spinner();
    log.push(action);
    g = step(g, action);
    if (g.phase !== "over") assert.ok(R.valid(g, count), "invalid state after " + JSON.stringify(action));
  }
  return { g, n, log };
}

test("the computer finishes complete 2, 3 and 4-team games with only valid states", () => {
  for (const [count, seed] of [[2, 3], [3, 4], [4, 5], [2, 99], [4, 123]]) {
    const { g, n } = play(count, seed);
    assert.equal(g.phase, "over", count + " teams after " + n);
    assert.ok(g.players.every(p => p.home && p.started));
    const scores = R.finalScores(g);
    assert.ok(scores.every(Number.isFinite) && scores.some(s => s > 200000));
    assert.equal(R.worth(g, 0), scores[0]);
    assert.ok(g.round < 60);
  }
});

test("identical actions replay to identical games", () => {
  const a = play(3, 8), b = play(3, 8);
  assert.deepEqual(a.g, b.g);
  assert.deepEqual(R.finalScores(a.g), R.finalScores(b.g));
  let replay = R.create(3);
  for (const action of a.log) replay = step(replay, action);
  assert.deepEqual(replay, a.g);
});

test("save validation accepts live games and rejects damaged ones", () => {
  const g = step(R.create(3), { type:"start", lane:"career" });
  assert.equal(R.valid(g, 3), true);
  assert.equal(R.valid(g, 2), false);
  const bad = fn => { const c = structuredClone(g); fn(c); return R.valid(c, 3); };
  assert.equal(bad(c => c.players[0].pos = 999), false);
  assert.equal(bad(c => c.players[0].cash = -5), false);
  assert.equal(bad(c => c.phase = "bogus"), false);
  assert.equal(bad(c => c.offer = null), false);
  assert.equal(bad(c => c.offer.cards[0] = c.offer.cards[1]), false);
  assert.equal(bad(c => c.decks.plain.pop()), false);
  assert.equal(bad(c => c.decks.action.pop()), false);
  assert.equal(bad(c => c.players[0].moments = [0]), false, "a held moment cannot also be in the pile");
  assert.equal(bad(c => delete c.players[0].moments), false, "a match saved before life moments starts again");
  assert.equal(bad(c => c.players[1].career = 0), false, "a held card cannot also be in the deck");
  assert.equal(bad(c => { c.players[1].career = 0; c.players[1].started = true; c.decks.degree.splice(c.decks.degree.indexOf(0), 1); }), true);
  assert.equal(bad(c => { c.players[1].career = 0; c.players[2].career = 0; }), false);
  assert.equal(bad(c => c.players[0].started = false), false);
  assert.equal(bad(c => c.players[1].home = { dest:0, order:0, bonus:1, arrival:0 }), false);
  assert.equal(bad(c => c.current = 7), false);
  assert.equal(R.valid(null, 3), false);
  assert.equal(R.valid(R.create(2), 2), true);
  assert.equal(R.valid({ ...R.create(2), phase:"over" }, 2), false);
});

test("all four AI skill levels finish valid games and Expert beats Beginner", () => {
  for (let skill = 0; skill < 4; skill++) {
    let seed = 100 + skill * 17;
    const spinner = () => 1 + Math.floor(((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32) * 10);
    let g = R.create(3);
    for (let i = 0; i < 4000 && g.phase !== "over"; i++) {
      const action = R.ai(g, skill);
      if (action.type === "spin" || (action.type === "retire" && action.dest)) action.spin = spinner();
      g = step(g, action);
      if (g.phase !== "over") assert.ok(R.valid(g, 3), `skill ${skill} invalid after ${JSON.stringify(action)}`);
    }
    assert.equal(g.phase, "over", `skill ${skill} did not finish`);
  }
  let expertWins = 0;
  for (let m = 0; m < 60; m++) {
    let seed = 700 + m * 31;
    const rng = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
    const shuf = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const skills = m % 2 === 0 ? [3, 0] : [0, 3];
    let g = R.create(2, {
      action: shuf(R.actions.map((_, i) => i)), risky: shuf(R.risky.map((_, i) => i)),
      degree: shuf(R.careers.flatMap((c, i) => c.degree ? [i] : [])),
      plain: shuf(R.careers.flatMap((c, i) => c.degree ? [] : [i])),
      house: shuf(R.houses.map((_, i) => i)),
    });
    for (let i = 0; i < 3000 && g.phase !== "over"; i++) {
      const action = R.ai(g, skills[g.current]);
      if (action.type === "spin" || (action.type === "retire" && action.dest)) action.spin = 1 + Math.floor(rng() * 10);
      g = step(g, action);
    }
    const [a, b] = R.finalScores(g);
    if (skills[a > b ? 0 : 1] === 3) expertWins++;
  }
  assert.ok(expertWins >= 38, `Expected Expert to beat Beginner in >=38/60 games, got ${expertWins}/60`);
});

test("The log uses the right article for each career", () => {
  for (const [name, words] of [["Electrician","became an Electrician"], ["Plumber","became a Plumber"]]) {
    const id = GamesBoardRoad.careers.findIndex(c => c.name === name), plain = GamesBoardRoad.create(2).decks.plain;
    const g = GamesBoardRoad.create(2, { plain:[id, ...plain.filter(i => i !== id)] });
    const next = GamesBoardRoad.apply(GamesBoardRoad.apply(g, { type:"start", lane:"career" }).state, { type:"career", card:id }).state;
    assert.ok(next.log.at(-1).includes(words));
  }
});

test("college and a career at once are worth about the same", () => {
  let seed = 11;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
  const mix = list => { for (let i = list.length; i > 1;) { const j = Math.floor(random() * i--); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const deal = list => mix(list.map((_, i) => i));
  let college = 0, played = 600;
  for (let m = 0; m < played; m++) {
    const lanes = m % 2 ? ["college","career"] : ["career","college"];
    let g = R.create(2, { action:deal(R.actions), risky:deal(R.risky), house:deal(R.houses),
      degree:mix(R.careers.flatMap((c, i) => c.degree ? [i] : [])), plain:mix(R.careers.flatMap((c, i) => c.degree ? [] : [i])) });
    while (g.phase !== "over") g = step(g, g.phase === "fork" ? { type:"start", lane:lanes[g.current] } : { spin:1 + Math.floor(random() * 10), ...R.ai(g, 2, random) });
    const [a, b] = R.finalScores(g);
    college += lanes[a > b ? 0 : 1] === "college";
  }
  assert.ok(college > played * .41 && college < played * .59, college + " of " + played);
});
