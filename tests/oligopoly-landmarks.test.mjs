import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/harbour-street/board-data.js";
import "../src/games/harbour-street/landmarks.js";

const L = GamesBoardLandmarks;
const BOARD = OligopolyData.board;
const CITIES = BOARD.flatMap((b, i) => b.kind === "street" ? [i] : []);
const HUBS = BOARD.flatMap((b, i) => b.kind === "station" ? [i] : []);
const PILOT = [...CITIES, ...HUBS];
const SHAPES = ["box", "disc", "glow"];
const top = (parts, n) => Math.max(...parts.filter(p => p.stage <= n).map(p => p.at[1] + p.size[1] / 2));

test("every city and hub has a landmark and no other space does", () => {
  assert.equal(CITIES.length, 22);
  assert.deepEqual(HUBS, [4, 14, 25, 36]);
  assert.ok(PILOT.every(L.has));
  for (const index of BOARD.keys()) if (!PILOT.includes(index)) assert.equal(L.has(index), false, `space ${index}`);
  assert.deepEqual(L.parts(3), []);
});

test("a city shows its houses and a hub grows with the hubs its owner holds", () => {
  const deeds = BOARD.map(() => ({ owner:-1, level:0, mortgaged:false }));
  deeds[39] = { owner:0, level:3, mortgaged:false };
  assert.equal(L.levelOf(BOARD, deeds, 39), 3);
  assert.equal(L.levelOf(BOARD, deeds, 36), 0);
  const held = [];
  for (const [n, hub] of HUBS.entries()) {
    deeds[hub].owner = 1;
    held.push(L.levelOf(BOARD, deeds, 4));
    assert.equal(L.hubs(BOARD, deeds, 4), n + 1);
  }
  assert.deepEqual(held, [1, 2, 3, 5]);
  deeds[14].owner = 0;
  assert.equal(L.levelOf(BOARD, deeds, 14), 1);
  assert.equal(L.levelOf(BOARD, deeds, 4), 3);
});

test("stage maps house levels", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(L.stage), [0, 1, 2, 3, 4, 5]);
});

test("every stage adds parts and height", () => {
  for (const index of PILOT) {
    const parts = L.parts(index);
    for (let n = 0; n <= 5; n++) {
      assert.ok(parts.some(p => p.stage === n), `landmark ${index} has parts at stage ${n}`);
      if (n) assert.ok(top(parts, n) >= top(parts, n - 1), `landmark ${index} does not shrink at stage ${n}`);
    }
    assert.ok(top(parts, 5) >= 1.6 * top(parts, 0), `landmark ${index} grows visibly`);
  }
});

test("parts are well formed", () => {
  for (const index of PILOT) {
    const parts = L.parts(index);
    assert.ok(parts.length <= 220, `landmark ${index} has ${parts.length} parts`);
    for (const p of parts) {
      assert.ok(SHAPES.includes(p.shape), p.shape);
      assert.match(p.color, /^#[0-9a-f]{6}$/i);
      assert.ok(Number.isInteger(p.stage) && p.stage >= 0 && p.stage <= 5);
      assert.ok(p.size.slice(0, 2).every(v => v > 0), `size ${p.size}`);
      if (p.shape === "box") assert.ok(p.size[2] > 0);
      const radius = Math.max(p.size[0], p.size[2] ?? p.size[0]);
      const [hx, hz] = p.shape === "box" ? [p.size[0] / 2, p.size[2] / 2] : [radius, radius];
      // Rotated parts are checked by their centre only.
      assert.ok(Math.abs(p.at[0]) + (p.turn ? 0 : hx) <= 0.551, `x footprint ${index} ${p.at}`);
      assert.ok(Math.abs(p.at[2]) + (p.turn ? 0 : hz) <= 0.551, `z footprint ${index} ${p.at}`);
      assert.ok(p.at[1] - (p.turn ? 0 : p.size[1] / 2) >= -0.001, `below base ${index} ${p.at}`);
      assert.ok(p.at[1] + p.size[1] / 2 <= 2.4, `too tall ${index} ${p.at}`);
    }
  }
});

test("bounds frame a landmark at a house level", () => {
  const low = L.bounds(39, 0), high = L.bounds(39, 5);
  assert.ok(high.top > 2 * low.top);
  assert.ok(low.half > 0.3 && low.half <= 0.56);
  assert.deepEqual(L.bounds(99, 3), { top:0, half:0 });
});

test("a larger square loop keeps nine spaces per side with deeper corners", async () => {
  await import("../src/core/table3d/layout.js");
  const points = GamesBoardTable.squareLoop(40, 13, 2.2);
  assert.equal(points.length, 40);
  assert.ok(Math.abs(points[0].w - 2.175) < 1e-9 && Math.abs(points[0].d - 2.175) < 1e-9);
  assert.ok(Math.abs(points[1].w - (13 - 4.4) / 9 + .025) < 1e-9);
  assert.ok(Math.abs(points[1].d - 2.175) < 1e-9);
  assert.ok(Math.abs(points[0].x + 5.4) < 1e-9 && Math.abs(points[20].x - 5.4) < 1e-9);
  // The default layout is unchanged.
  assert.deepEqual(GamesBoardTable.squareLoop(40)[1], GamesBoardTable.squareLoop(40, 10.8, 1.48)[1]);
});

test("each city and hub has its own scenery around the landmark", () => {
  const seen = new Set();
  for (const index of PILOT) {
    const props = L.scenery(index);
    assert.ok(props.length >= 8, `city ${index} has ${props.length} props`);
    assert.ok(props.some(p => p.stage > 0), `city ${index} adds props as it grows`);
    for (const p of props) {
      assert.ok(SHAPES.includes(p.shape));
      assert.match(p.color, /^#[0-9a-f]{6}$/i);
      assert.ok(Math.abs(p.at[0]) <= .84 && Math.abs(p.at[2]) <= .84, `prop inside the scene ${index} ${p.at}`);
      assert.ok(p.at[1] + p.size[1] / 2 <= .9, `prop stays low ${index} ${p.at}`);
    }
    seen.add(JSON.stringify(props.map(p => p.color).sort()));
  }
  assert.equal(seen.size, PILOT.length, "every city's scenery is different");
  assert.deepEqual(L.scenery(3), []);
  for (const index of PILOT) assert.match(L.ground(index) || "", /^#[0-9a-f]{6}$/i, `space ${index} has a ground`);
});

test("every space without a landmark has its own scene that never grows", () => {
  for (const [index, b] of BOARD.entries()) {
    const props = L.special(index);
    if (L.has(index)) { assert.deepEqual(props, []); continue; }
    assert.ok(props.length >= 15, `${b.name} has ${props.length} parts`);
    const reach = index % 10 ? .95 : 1.6;
    for (const p of props) {
      assert.ok(SHAPES.includes(p.shape));
      assert.match(p.color, /^#[0-9a-f]{6}$/i);
      assert.equal(p.stage, 0);
      assert.ok(Math.abs(p.at[0]) <= reach && Math.abs(p.at[2]) <= .84, `${b.name} scene stays on its plot ${p.at}`);
    }
    assert.match(L.ground(index) || "", /^#[0-9a-f]{6}$/i);
  }
});
