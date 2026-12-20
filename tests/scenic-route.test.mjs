import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/scenic-route/engine.js";

const L = globalThis.GamesBoardLife;

test("Scenic Route defines at least 12 distinct branching life events across 6 chapters", () => {
  const events = L.lifeEvents();
  assert.ok(events.length >= 12, `Expected >= 12 events, got ${events.length}`);
  const ids = new Set(events.map((e) => e.id));
  assert.equal(ids.size, events.length);
  for (const ev of events) {
    assert.ok(Number.isInteger(ev.chapter) && ev.chapter >= 0 && ev.chapter < 6);
    assert.ok(ev.title && ev.summary && ev.tag);
  }
});

test("Chapter 0 Study always yields Team 1 score 9 regardless of route", () => {
  for (const routeBit of [0, 1]) {
    const state = L.createLifeState(2);
    const path = [];
    const preview = L.previewLifeChoice(state, 0, "study", 0, routeBit, path);
    assert.equal(preview.cost, 2);
    assert.equal(preview.affordable, true);
    assert.equal(preview.projectedScore, 9);
    const res = L.applyLifeTurn(state, 0, "study", 0, routeBit, path);
    assert.equal(res.totalScore, 9);
    assert.equal(L.lifeScore(state, 0), 9);
    assert.deepEqual(
      [
        state.cash[0],
        state.career[0],
        state.experience[0],
        state.happiness[0],
        state.legacy[0],
      ],
      [3, 2, 2, 0, 0],
    );
    assert.deepEqual(path, ["study"]);
  }
});

test("Earlier choices deterministically trigger distinct branching events and all events are reachable", () => {
  const seen = new Set();
  const routes = [
    [0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0, 1],
    [1, 0, 1, 0, 1, 0],
  ];

  // Verify direct Chapter 1 branching from Chapter 0 choice
  for (const [open, expectedEvent] of [
    ["study", "graduate_track"],
    ["work", "first_payday"],
    ["travel", "postcards_home"],
  ]) {
    const state = L.createLifeState(1);
    const path = [];
    L.applyLifeTurn(state, 0, open, 0, 0, path);
    const ev = L.selectLifeEvent(state, 0, 1, 0, path);
    assert.equal(ev.id, expectedEvent);
  }

  // Verify direct Chapter 3 branching from Chapter 2 choice
  for (const [ch2, expectedEvent] of [
    ["home", "open_hearth"],
    ["invest", "venture_call"],
    ["work", "change_of_pace"],
  ]) {
    const state = L.createLifeState(1);
    state.cash[0] = 10;
    const path = ["work", "save"];
    L.applyLifeTurn(state, 0, ch2, 2, 0, path);
    const ev = L.selectLifeEvent(state, 0, 3, 0, path);
    assert.equal(ev.id, expectedEvent);
  }

  // DFS across deterministic routes to verify all defined events are reachable
  function explore(state, path, route, chapter) {
    if (chapter === 6) return;
    const view = L.lifeChapterView(state, 0, chapter, route[chapter], path);
    seen.add(view.event.id);
    const legal = view.choices.filter((c) => c.affordable);
    assert.ok(legal.length >= 1, `No legal choices in chapter ${chapter}`);
    for (const c of legal) {
      const nextState = structuredClone(state);
      const nextPath = [...path];
      L.applyLifeTurn(nextState, 0, c.id, chapter, route[chapter], nextPath);
      explore(nextState, nextPath, route, chapter + 1);
    }
  }
  for (const route of routes) explore(L.createLifeState(1), [], route, 0);

  const allIds = L.lifeEvents().map((e) => e.id);
  for (const id of allIds) {
    assert.ok(seen.has(id), `Event ${id} was not reachable through legal play`);
  }
});

test("Previews match applied stat deltas, costs, discounts and score changes exactly", () => {
  const state = L.createLifeState(2);
  const path = [];
  const route = [0, 1, 0, 1, 0, 1];
  const scripted = ["work", "save", "home", "family", "travel", "mentor"];

  for (let chapter = 0; chapter < 6; chapter++) {
    const action = scripted[chapter];
    const before = {
      cash: state.cash[0],
      career: state.career[0],
      experience: state.experience[0],
      happiness: state.happiness[0],
      legacy: state.legacy[0],
      score: L.lifeScore(state, 0),
    };
    const preview = L.previewLifeChoice(state, 0, action, chapter, route[chapter], path);
    assert.equal(preview.affordable, true);

    const applied = L.applyLifeTurn(state, 0, action, chapter, route[chapter], path);
    assert.equal(state.cash[0] - before.cash, preview.netCash);
    assert.equal(state.career[0] - before.career, preview.delta.career);
    assert.equal(state.experience[0] - before.experience, preview.delta.experience);
    assert.equal(state.happiness[0] - before.happiness, preview.delta.happiness);
    assert.equal(state.legacy[0] - before.legacy, preview.delta.legacy);
    assert.equal(L.lifeScore(state, 0) - before.score, preview.scoreDelta);
    assert.equal(applied.totalScore, preview.projectedScore);
  }

  // Discounted home in cottage_market costs 3 instead of 4
  const discountState = L.createLifeState(1);
  discountState.cash[0] = 3;
  const discountPreview = L.previewLifeChoice(
    discountState,
    0,
    "home",
    2,
    0,
    ["work", "save"],
  );
  assert.equal(discountPreview.eventId, "cottage_market");
  assert.equal(discountPreview.cost, 3);
  assert.equal(discountPreview.affordable, true);
  L.applyLifeTurn(discountState, 0, "home", 2, 0, ["work", "save"]);
  assert.equal(discountState.cash[0], 0);

  // Unaffordable choice throws
  const broke = L.createLifeState(1);
  broke.cash[0] = 1;
  assert.equal(L.previewLifeChoice(broke, 0, "invest", 2, 0, ["work", "promotion"]).affordable, false);
  assert.throws(
    () => L.applyLifeTurn(broke, 0, "invest", 2, 0, ["work", "promotion"]),
    /Not enough coins/,
  );
});

test("Opening paths (study, work, travel) are balanced and viable", () => {
  const bestByOpen = { study: 0, work: 0, travel: 0 };
  const routes = [
    [0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1],
  ];

  function dfs(state, path, route, chapter) {
    if (chapter === 6) {
      const score = L.lifeScore(state, 0);
      if (score > bestByOpen[path[0]]) bestByOpen[path[0]] = score;
      return;
    }
    const view = L.lifeChapterView(state, 0, chapter, route[chapter], path);
    for (const c of view.choices) {
      if (!c.affordable) continue;
      const nextState = structuredClone(state);
      const nextPath = [...path];
      L.applyLifeTurn(nextState, 0, c.id, chapter, route[chapter], nextPath);
      dfs(nextState, nextPath, route, chapter + 1);
    }
  }

  for (const route of routes) dfs(L.createLifeState(1), [], route, 0);
  const scores = Object.values(bestByOpen);
  const spread = Math.max(...scores) - Math.min(...scores);
  assert.ok(spread <= 4, `Opening ceiling spread too wide: ${JSON.stringify(bestByOpen)}`);
});

test("Full 2-4 team games play legal choices through 6 chapters with valid breakdown", () => {
  let seed = 4219;
  const nextRand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

  for (const teamCount of [2, 3, 4]) {
    const state = L.createLifeState(teamCount);
    const route = Array.from({ length: 6 }, () => (nextRand() < 0.5 ? 0 : 1));
    const paths = Array.from({ length: teamCount }, () => []);

    for (let step = 0; step < teamCount * 6; step++) {
      const chapter = Math.floor(step / teamCount);
      const player = step % teamCount;
      const view = L.lifeChapterView(state, player, chapter, route[chapter], paths[player]);
      const legal = view.choices.filter((c) => c.affordable);
      assert.ok(legal.length >= 1);

      const pick = legal[Math.floor(nextRand() * legal.length)];
      L.applyLifeTurn(state, player, pick.id, chapter, route[chapter], paths[player]);

      for (const stat of ["cash", "career", "experience", "happiness", "legacy"]) {
        const val = state[stat][player];
        assert.ok(Number.isInteger(val) && val >= 0, `Invalid ${stat}: ${val}`);
      }
    }

    for (let p = 0; p < teamCount; p++) {
      assert.equal(paths[p].length, 6);
      const breakdown = L.lifeBreakdown(state, p, paths[p]);
      const sum =
        breakdown.points.cash +
        breakdown.points.career +
        breakdown.points.experience +
        breakdown.points.happiness +
        breakdown.points.legacy;
      assert.equal(sum, breakdown.total);
      assert.equal(breakdown.total, L.lifeScore(state, p));
      assert.equal(breakdown.pathNames.length, 6);
      assert.ok(breakdown.archetype.length > 0);
    }
  }
});
