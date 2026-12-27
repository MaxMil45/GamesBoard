import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/sonar-sweep/board-data.js";
import "../src/games/sonar-sweep/engine.js";

const F = globalThis.GamesBoardFleet;
const D = globalThis.BattlefleetData;

function seeded(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const at = text => F.parse(text);

// A fixed fleet: Carrier A1-A5, Battleship C1-F1 (down), Cruiser H3-H5, Submarine J6-J8, Destroyer E9-E10.
const FIXED = [
  { cells: [0, 1, 2, 3, 4] },
  { cells: [20, 30, 40, 50] },
  { cells: [72, 73, 74] },
  { cells: [95, 96, 97] },
  { cells: [48, 49] },
];

function battle(options = {}) {
  let g = F.create({ mode: "teams", starter: 0, ...options });
  g = F.apply(g, { type: "shuffle", fleet: FIXED }).state;
  g = F.apply(g, { type: "ready" }).state;
  g = F.apply(g, { type: "shuffle", fleet: FIXED }).state;
  g = F.apply(g, { type: "ready" }).state;
  return g;
}
const fire = (g, cell) => F.apply(g, { type: "fire", cell });

test("the fleet is the classic five ships of 5, 4, 3, 3 and 2 on a 10 by 10 grid", () => {
  assert.equal(F.size, 10);
  assert.equal(F.cells, 100);
  assert.deepEqual(D.ships.map(s => s.length), [5, 4, 3, 3, 2]);
  assert.equal(new Set(D.ships.map(s => s.name)).size, 5);
  assert.equal(F.label(0), "A1");
  assert.equal(F.label(99), "J10");
  assert.equal(F.label(at("B7")), "B7");
  assert.equal(at("j10"), 99);
  assert.equal(at("K1"), -1);
  assert.equal(at("A11"), -1);
  assert.equal(at("nonsense"), -1);
});

test("placement stays on the grid, never overlaps and lets a ship move", () => {
  const ships = F.emptyFleet();
  assert.equal(F.canPlace(ships, 0, at("A7"), true).ok, false, "carrier would hang off the right edge");
  assert.equal(F.canPlace(ships, 0, at("A6"), true).ok, true, "A6 to A10 is exactly five squares");
  assert.equal(F.canPlace(ships, 0, at("G1"), false).ok, false, "carrier would hang off the bottom");
  assert.equal(F.canPlace(ships, 0, at("F1"), false).ok, true);
  assert.equal(F.canPlace(ships, 0, 100, true).ok, false);
  assert.equal(F.canPlace(ships, 9, 0, true).ok, false);
  assert.equal(F.canPlace(ships, 0, 0, "yes").ok, false);
  assert.deepEqual(F.footprint(at("B2"), 3, true), [11, 12, 13]);
  assert.deepEqual(F.footprint(at("B2"), 3, false), [11, 21, 31]);

  let g = F.create({ mode: "teams", starter: 0 });
  g = F.apply(g, { type: "place", ship: 0, cell: at("A1"), horizontal: true }).state;
  const clash = F.apply(g, { type: "place", ship: 1, cell: at("A3"), horizontal: false });
  assert.equal(clash.events[0].type, "invalid");
  assert.match(clash.events[0].reason, /overlaps the Carrier/);
  assert.equal(clash.state, g, "a rejected action leaves the state untouched");
  // Touching is allowed: the Battleship runs down column 1 from row B, right under the Carrier.
  g = F.apply(g, { type: "place", ship: 1, cell: at("B1"), horizontal: false }).state;
  assert.deepEqual(g.sides[0].ships[1].cells, [10, 20, 30, 40]);
  // Moving a ship ignores its own old cells.
  g = F.apply(g, { type: "place", ship: 0, cell: at("A2"), horizontal: true }).state;
  assert.deepEqual(g.sides[0].ships[0].cells, [1, 2, 3, 4, 5]);
  g = F.apply(g, { type: "unplace", ship: 0 }).state;
  assert.equal(g.sides[0].ships[0], null);
  g = F.apply(g, { type: "clear" }).state;
  assert.ok(g.sides[0].ships.every(ship => ship === null));
});

test("ready needs the whole fleet, and shuffle only accepts a legal fleet", () => {
  let g = F.create({ mode: "teams", starter: 0 });
  assert.equal(F.apply(g, { type: "ready" }).events[0].type, "invalid");
  const bad = F.apply(g, { type: "shuffle", fleet: [FIXED[0], FIXED[0], FIXED[2], FIXED[3], FIXED[4]] });
  assert.equal(bad.events[0].type, "invalid");
  const wrongLength = F.apply(g, { type: "shuffle", fleet: [{ cells: [0, 1] }, ...FIXED.slice(1)] });
  assert.equal(wrongLength.events[0].type, "invalid");
  const bent = F.apply(g, { type: "shuffle", fleet: [{ cells: [8, 9, 10, 11, 12] }, ...FIXED.slice(1)] });
  assert.equal(bent.events[0].type, "invalid", "a ship cannot wrap onto the next row");
  g = F.apply(g, { type: "shuffle", fleet: FIXED }).state;
  const handoff = F.apply(g, { type: "ready" });
  assert.equal(handoff.state.phase, "place");
  assert.equal(handoff.state.placing, 1);
  assert.equal(handoff.events[0].type, "handoff");
  assert.equal(F.apply(handoff.state, { type: "fire", cell: 0 }).events[0].type, "invalid");
});

test("random fleets are always legal, different between seeds and cover 17 squares", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const ships = F.randomFleet(seeded(seed));
    assert.ok(F.fleetOk(ships, true), "seed " + seed);
    assert.equal(new Set(ships.flatMap(s => s.cells)).size, 17);
    seen.add(JSON.stringify(ships));
  }
  assert.ok(seen.size > 250);
  // Extreme random values still produce legal fleets.
  assert.ok(F.fleetOk(F.randomFleet(() => 0), true));
  assert.ok(F.fleetOk(F.randomFleet(() => 0.999999), true));
});

test("shots report miss, hit and sunk, repeat shots are refused, and the last sinking wins", () => {
  let g = battle();
  assert.equal(g.phase, "battle");
  assert.equal(g.current, 0);

  let res = fire(g, at("J1"));
  assert.equal(res.events[0].result, "miss");
  assert.equal(F.resolve(res.state, 0, at("J1")).result, "miss");
  assert.equal(res.state.current, 1, "turns alternate after every single shot");
  g = res.state;
  g = fire(g, at("J1")).state; // team 2 fires too
  assert.equal(g.current, 0);
  assert.equal(fire(g, at("J1")).events[0].type, "invalid", "no repeating a shot");
  assert.equal(fire(g, -1).events[0].type, "invalid");
  assert.equal(fire(g, 100).events[0].type, "invalid");

  // Hit the Destroyer (E9, E10) and sink it.
  res = fire(g, at("E9"));
  assert.equal(res.events[0].result, "hit");
  assert.equal(res.events[0].name, "Destroyer");
  assert.deepEqual(res.events[0].cells, [], "a plain hit does not reveal the ship");
  g = fire(res.state, at("A10")).state; // team 2's reply
  res = fire(g, at("E10"));
  assert.equal(res.events[0].result, "sunk");
  assert.equal(res.events[0].name, "Destroyer");
  assert.deepEqual(res.events[0].cells, [48, 49]);
  assert.equal(F.resultText(res.events[0]), "E10 · Sunk the Destroyer!");
  assert.equal(res.state.phase, "battle");
  const status = F.fleetStatus(res.state, 1);
  assert.equal(status[4].sunk, true);
  assert.equal(F.afloat(res.state, 1), 4);
  assert.equal(F.afloat(res.state, 0), 5);

  // Sink everything else, one shot per turn, with team 2 firing at empty water.
  let state = res.state;
  const remaining = FIXED.slice(0, 4).flatMap(s => s.cells);
  let last;
  remaining.forEach(cell => {
    const filler = [...Array(100).keys()].find(c => !FIXED.flatMap(s => s.cells).includes(c) && !F.shotsOf(state, 1).includes(c));
    state = F.apply(state, { type: "fire", cell: filler }).state; // team 2 shoots between
    last = fire(state, cell);
    assert.notEqual(last.events[0].type, "invalid", F.label(cell));
    state = last.state;
  });
  assert.equal(last.events.at(-1).type, "win");
  assert.equal(state.phase, "over");
  assert.equal(state.winner, 0);
  assert.ok(F.defeated(state, 1));
  assert.ok(!F.defeated(state, 0));
  assert.equal(fire(state, 0).events[0].type, "invalid", "no shooting after the game ends");
});

test("a hit on a sunk-ship square is shown as sunk on the tracking grid", () => {
  let g = battle();
  const shots = [at("E9"), at("E10")];
  for (const cell of shots) {
    g = fire(g, cell).state;
    g = fire(g, 90 + shots.indexOf(cell)).state; // team 2 fires into empty water
  }
  const view = F.targetView(g, 0);
  assert.equal(view[at("E9")], 3);
  assert.equal(view[at("E10")], 3);
  const c = F.counts(g, 0);
  assert.deepEqual(c, { shots: 2, hits: 2, misses: 0 });
});

test("salvo gives one shot per ship afloat and the count drops as ships sink", () => {
  let g = battle({ salvo: true });
  assert.equal(g.left, 5);
  assert.equal(F.volleySize(g, 0), 5);
  const cells = [at("J1"), at("J2"), at("J3"), at("J4")];
  for (const cell of cells) {
    const res = fire(g, cell);
    g = res.state;
    assert.equal(g.current, 0, "still team 1's turn");
  }
  assert.equal(g.left, 1);
  const last = fire(g, at("J5"));
  assert.equal(last.events.at(-1).type, "turn");
  assert.equal(last.events.at(-1).shots, 5);
  g = last.state;
  assert.equal(g.current, 1);
  assert.equal(g.left, 5);

  // Team 2 sinks team 1's Destroyer (E9, E10) during a volley, so team 1's next volley shrinks to four.
  for (const cell of [at("E9"), at("E10"), at("J1"), at("J2"), at("J3")]) g = fire(g, cell).state;
  assert.equal(g.current, 0);
  assert.equal(F.afloat(g, 0), 4);
  assert.equal(F.volleySize(g, 0), 4);
  assert.equal(g.left, 4);
  // Team 1 sinks nothing yet; team 2 still has five ships so keeps a volley of five afterwards.
  for (let i = 0; i < 4; i++) g = fire(g, 10 + i).state;
  assert.equal(g.current, 1);
  assert.equal(g.left, 5);
  assert.ok(F.valid(g, 2));
});

test("salvo volley sinking the last ship ends the game at once", () => {
  let g = battle({ salvo: true });
  const targets = FIXED.flatMap(s => s.cells);
  // Team 1 fires volleys of five, team 2 fires into the corner each time.
  const corner = [...Array(100).keys()].filter(c => !targets.includes(c));
  let fired = 0;
  let over;
  while (g.phase === "battle") {
    if (g.current === 0) g = fire(g, targets[fired++]).state;
    else g = fire(g, corner.shift()).state;
    over = g;
  }
  assert.equal(over.winner, 0);
  assert.equal(fired, 17);
});

// ---- Computer opponent --------------------------------------------------------------------

function playComputers(levels, seed, salvo = false) {
  const random = seeded(seed);
  let g = F.create({ mode: "teams", starter: 0, salvo, random });
  g.sides[0].ships = F.randomFleet(random);
  g.sides[1].ships = F.randomFleet(random);
  g.placing = 1;
  g = F.apply(g, { type: "ready" }).state;
  const fired = [new Set(), new Set()];
  let turns = 0;
  while (g.phase === "battle") {
    const side = g.current;
    const cell = F.chooseShot(g, side, random, levels[side]);
    assert.ok(cell >= 0 && cell < 100, "a legal square is always available");
    assert.ok(!fired[side].has(cell), "level " + levels[side] + " repeated " + F.label(cell));
    fired[side].add(cell);
    const res = F.apply(g, { type: "fire", cell });
    assert.notEqual(res.events[0].type, "invalid");
    g = res.state;
    assert.ok(++turns <= 200);
  }
  assert.ok(g.winner === 0 || g.winner === 1);
  return { shots: fired.map(s => s.size), state: g };
}

test("the computer never repeats a shot and always finishes a game, at every level, with or without salvo", () => {
  for (const level of [0, 1, 2]) {
    for (let seed = 1; seed <= 25; seed++) {
      const { state } = playComputers([level, level], seed, seed % 2 === 0);
      assert.ok(F.valid(state, 2));
    }
  }
});

test("the computer only fires at unknown squares and never peeks at hidden ships", () => {
  const g = battle();
  const view = F.targetView(g, 1);
  assert.ok(view.every(v => v === 0));
  // Same shots, different hidden fleets: a hard computer that has only seen misses chooses the same square.
  const alt = structuredClone(g);
  alt.sides[0].ships = [
    { cells: [90, 91, 92, 93, 94] }, { cells: [60, 61, 62, 63] }, { cells: [33, 43, 53] },
    { cells: [26, 27, 28] }, { cells: [17, 18] },
  ];
  for (const level of [0, 1, 2]) {
    const a = F.chooseShot(g, 1, seeded(7), level);
    const b = F.chooseShot(alt, 1, seeded(7), level);
    assert.equal(a, b, "level " + level + " ignored hidden ships");
    assert.equal(view[a], 0);
  }
});

// A computer (side 1) that has already fired the given cells.
function withComputerShots(cells) {
  let g = battle({ starter: 1 });
  for (const cell of cells) {
    g = fire(g, cell).state; // computer shoots
    const spare = [...Array(100).keys()].find(c => !F.shotsOf(g, 0).includes(c) && !FIXED.flatMap(s => s.cells).includes(c));
    g = fire(g, spare).state; // human replies into empty water
  }
  return g;
}

test("normal and hard computers go after the neighbours of a lone hit", () => {
  // Team 1's Cruiser is H3-H5 (72, 73, 74). A hit at H4 (73) leaves four neighbours.
  for (const level of [1, 2]) {
    const g = withComputerShots([at("H4")]);
    assert.equal(F.targetView(g, 1)[at("H4")], 2);
    for (let seed = 1; seed <= 20; seed++) {
      const cell = F.chooseShot(g, 1, seeded(seed), level);
      assert.ok([at("G4"), at("I4"), at("H3"), at("H5")].includes(cell), "level " + level + " chose " + F.label(cell));
    }
  }
});

test("hunt and target extend a line of hits instead of hopping around", () => {
  // Two hits on the Cruiser at H3 and H4: the next shot continues along row H.
  for (const level of [1, 2]) {
    const g = withComputerShots([at("H3"), at("H4")]);
    for (let seed = 1; seed <= 20; seed++) {
      const cell = F.chooseShot(g, 1, seeded(seed), level);
      assert.ok([at("H2"), at("H5")].includes(cell), "level " + level + " chose " + F.label(cell));
    }
  }
});

test("after a ship sinks the computer goes back to hunting rather than circling the wreck", () => {
  // Sink the Destroyer at E9-E10 and make sure no neighbouring square is forced afterwards.
  const g = withComputerShots([at("E9"), at("E10")]);
  assert.equal(F.targetView(g, 1)[at("E9")], 3);
  const hard = F.chooseShot(g, 1, seeded(3), 2);
  assert.equal(F.targetView(g, 1)[hard], 0);
  const normal = F.chooseShot(g, 1, seeded(3), 1);
  assert.equal((F.row(normal) + F.col(normal)) % 2, 0, "normal hunts on a checkerboard");
});

test("hard hunts on a parity lattice and prefers central squares to the corners", () => {
  const g = battle({ starter: 1 });
  const cells = new Set();
  for (let seed = 1; seed <= 40; seed++) cells.add(F.chooseShot(g, 1, seeded(seed), 2));
  for (const cell of cells) assert.equal((F.row(cell) + F.col(cell)) % 2, 0, F.label(cell));
  assert.ok(![0, 9, 90, 99].some(c => cells.has(c)), "corners are the least likely squares");
});

test("hard beats normal beats easy by shots needed to find a whole fleet", () => {
  const mean = level => {
    let total = 0;
    const games = 60;
    for (let seed = 1; seed <= games; seed++) total += playComputers([level, 0], seed * 31).shots[0] || 0;
    return total / games;
  };
  // Side 0 plays the level under test against a random opponent; it only needs to find all 17 squares.
  const easy = mean(0);
  const normal = mean(1);
  const hard = mean(2);
  assert.ok(easy > normal + 8, `easy ${easy} vs normal ${normal}`);
  assert.ok(normal > hard + 1, `normal ${normal} vs hard ${hard}`);
  assert.ok(hard < 60, `hard ${hard}`);
});

// ---- Saves --------------------------------------------------------------------------------

test("saves validate placement, battle and finished states, and reject tampering", () => {
  const placing = F.create({ mode: "ai", level: 2, random: seeded(1) });
  assert.ok(F.valid(placing, 1));
  assert.ok(!F.valid(placing, 2), "player count must match the mode");
  const teams = F.create({ mode: "teams", starter: 1 });
  assert.ok(F.valid(teams, 2));
  assert.ok(!F.valid(teams, 1));

  const live = battle();
  assert.ok(F.valid(live, 2));
  assert.ok(F.valid(fire(live, 5).state, 2));
  assert.ok(F.valid(JSON.parse(JSON.stringify(fire(live, 5).state)), 2), "round-trips through JSON");

  const wrong = fn => {
    const copy = structuredClone(live);
    fn(copy);
    return F.valid(copy, 2);
  };
  assert.ok(!wrong(g => (g.level = 3)));
  assert.ok(!wrong(g => (g.salvo = "yes")));
  assert.ok(!wrong(g => (g.phase = "lobby")));
  assert.ok(!wrong(g => (g.sides[0].ships[0].cells = [0, 1, 2, 3])), "wrong ship length");
  assert.ok(!wrong(g => (g.sides[0].ships[0].cells = [8, 9, 10, 11, 12])), "ship wraps rows");
  assert.ok(!wrong(g => (g.sides[1].ships[1] = g.sides[1].ships[0])), "overlapping ships");
  assert.ok(!wrong(g => (g.sides[1].ships[4] = null)), "missing ship in battle");
  assert.ok(!wrong(g => (g.history = [[0, 5], [0, 5]])), "repeated shot");
  assert.ok(!wrong(g => (g.history = [[0, 100]])), "off-grid shot");
  assert.ok(!wrong(g => (g.history = [[2, 5]])), "unknown side");
  assert.ok(!wrong(g => (g.history = [[0, 1], [0, 2], [0, 3]])), "sides must alternate in classic play");
  assert.ok(!wrong(g => (g.left = 0)));
  assert.ok(!wrong(g => (g.left = 2)), "classic play fires one shot per turn");
  assert.ok(!wrong(g => (g.winner = 0)), "a winner needs a beaten fleet");
  assert.ok(!wrong(g => (g.current = 2)));

  const salvoLive = battle({ salvo: true });
  assert.ok(F.valid(salvoLive, 2));
  assert.ok(!(() => {
    const copy = structuredClone(salvoLive);
    copy.left = 6;
    return F.valid(copy, 2);
  })());

  // A finished game saves as over with the right winner only.
  let done = live;
  const targets = FIXED.flatMap(s => s.cells);
  const corner = [...Array(100).keys()].filter(c => !targets.includes(c));
  for (const cell of targets) {
    done = fire(done, cell).state;
    if (done.phase === "battle") done = fire(done, corner.shift()).state;
  }
  assert.equal(done.phase, "over");
  assert.ok(F.valid(done, 2));
  const flipped = structuredClone(done);
  flipped.winner = 1;
  assert.ok(!F.valid(flipped, 2));

  // On phones both sides place at once, so either may have ships first. Only a full fleet can be ready.
  const early = structuredClone(teams);
  early.sides[1].ships[0] = { cells: [0, 1, 2, 3, 4] };
  assert.ok(F.valid(early, 2));
  assert.ok(!F.valid({ ...early, ready: [false, true], placing: 0 }, 2));
  assert.ok(!F.valid(null, 1));
  assert.ok(!F.valid({}, 1));
  assert.ok(!F.valid("battle", 1));
});

test("both sides can place at once and the battle starts when the second is ready", () => {
  let g = F.create({ mode: "teams", starter: 0, random: seeded(3) });
  const act = action => {
    const res = F.apply(g, action);
    assert.notEqual(res.events[0]?.type, "invalid", res.events[0]?.reason);
    g = res.state;
    assert.ok(F.valid(g, 2));
  };
  act({ type: "place", side: 1, ship: 0, cell: 0, horizontal: true });
  act({ type: "place", side: 0, ship: 4, cell: 0, horizontal: true });
  assert.equal(F.apply(g, { type: "ready", side: 1 }).events[0].type, "invalid");
  act({ type: "shuffle", side: 1, fleet: F.randomFleet(seeded(4)) });
  act({ type: "ready", side: 1 });
  assert.equal(g.placing, 0);
  assert.equal(F.apply(g, { type: "clear", side: 1 }).events[0].type, "invalid", "a ready fleet stays put");
  act({ type: "shuffle", fleet: F.randomFleet(seeded(5)) });
  act({ type: "ready" });
  assert.equal(g.phase, "battle");
  const solo = F.create({ mode: "ai", random: seeded(3) });
  assert.equal(F.apply(solo, { type: "clear", side: 1 }).events[0].type, "invalid");
});

test("private fleet rows show water, ships, hits, misses and sunk ships for one side only", () => {
  let g = battle();
  g = fire(g, at("A1")).state; // team 1 hits the Carrier
  g = fire(g, at("J10")).state; // team 2 misses
  g = fire(g, at("E9")).state;
  g = fire(g, at("E10")).state;
  const rows = F.fleetRows(g, 1);
  assert.equal(rows.length, 10);
  assert.ok(rows.every(r => r.length === 10));
  assert.equal(rows[0][0], "H", "A1 was hit");
  assert.equal(rows[0][1], "S", "A2 is an untouched ship square");
  assert.equal(rows[4][8], "H", "E9 was hit");
  const mine = F.fleetRows(g, 0);
  assert.equal(mine[9][9], "M", "J10 is a miss in team 1 water");
  assert.equal(mine[4][9], "H", "E10 was hit");
});

test("targetView stays intact after winning and plain hits keep enemy ship cells hidden", () => {
  let g = battle();
  const hit = fire(g, at("A1"));
  assert.equal(hit.events[0].result, "hit");
  assert.deepEqual(hit.events[0].cells, []);
  assert.equal(F.targetView(hit.state, 0)[at("A1")], 2);

  // Finish the match and confirm targetView still reflects every shot in the "over" phase
  const targets = FIXED.flatMap(s => s.cells);
  const corner = [...Array(100).keys()].filter(c => !targets.includes(c));
  g = battle();
  for (const cell of targets) {
    g = fire(g, cell).state;
    if (g.phase === "battle") g = fire(g, corner.shift()).state;
  }
  assert.equal(g.phase, "over");
  const finalView = F.targetView(g, g.current);
  assert.equal(finalView.filter(v => v === 3).length, 17);
});

test("fair start gives a Salvo opening three shots, then every volley is full", () => {
  const plain = F.create({ mode:"teams", salvo:true, random:seeded(3) }), fair = F.create({ mode:"teams", salvo:true, fair:true, random:seeded(3) });
  const start = g => { for (const side of [0, 1]) { g = F.apply(g, { type:"shuffle", side, fleet:F.randomFleet(seeded(side + 5)) }).state; g = F.apply(g, { type:"ready", side }).state; } return g; };
  assert.equal(start(plain).left, 5);
  let g = start(fair);
  assert.equal(g.left, 3);
  assert.equal(F.create({ mode:"teams", fair:true, random:seeded(3) }).fair, undefined, "single shots need no help");
});

test("special bombs work once each, count as one shot and survive a save", () => {
  let g = { ...battle(), bombs:true, used:[] };
  const first = g.current;
  const bombed = (kind, cell) => F.apply(g, { type:"fire", cell, bomb:kind });
  assert.match(F.apply(battle(), { type:"fire", cell:0, bomb:"blast" }).events[0].reason, /not available/);
  // Sonar only counts, and tells the truth.
  const ship = g.sides[1 - first].ships[1].cells;
  let out = bombed("sonar", ship[1]);
  assert.equal(out.events[0].found, F.bombArea("sonar", ship[1]).filter(c => g.sides[1 - first].ships.some(s => s.cells.includes(c))).length);
  assert.equal(out.state.history.length, 0);
  assert.equal(out.state.current, 1 - first);
  g = out.state;
  assert.equal(F.valid(g, 2), true);
  // The blast covers five squares, or fewer in a corner.
  out = bombed("blast", 0);
  assert.equal(out.state.history.length, 3);
  assert.equal(F.lastBomb(out.state).cells.length, 3);
  g = out.state;
  assert.equal(g.current, first);
  assert.equal(F.valid(g, 2), true);
  assert.match(bombed("sonar", 50).events[0].reason, /not available/);
  // A torpedo stops at the first ship in its row.
  const row = Math.floor(ship[0] / 10), foes = g.sides[1 - first].ships.flatMap(s => s.cells);
  const met = [...Array(10).keys()].map(c => row * 10 + c).find(c => foes.includes(c));
  g = bombed("torpedo", row * 10 + 9).state;
  assert.equal(g.history.at(-1)[1], met);
  assert.equal(F.valid(g, 2), true);
  assert.equal(F.valid({ ...g, used:g.used.filter(u => u[1] !== "blast") }, 2), false, "bombs must match the shots");
});

test("computers finish bomb battles, with and without Salvo, and every position can be saved", () => {
  for (let seed = 1; seed <= 24; seed++) {
    const random = seeded(seed);
    let g = F.create({ mode:"teams", level:seed % 3, salvo:seed % 2 === 0, bombs:true, random });
    for (const side of [0, 1]) { g = F.apply(g, { type:"shuffle", side, fleet:F.randomFleet(random) }).state; g = F.apply(g, { type:"ready", side }).state; }
    for (let n = 0; g.phase === "battle"; n++) {
      assert(n < 210);
      const { state, events } = F.apply(g, F.chooseAction(g, g.current, random));
      assert.notEqual(events[0].type, "invalid", events[0].reason);
      g = state;
      assert.equal(F.valid(g, 2), true);
    }
  }
});
