import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/harbour-street/board-data.js";
import "../src/games/harbour-street/landmarks.js";

const L = GamesBoardLandmarks;
const PILOT = [11, 33, 37, 39];
const SHAPES = ["box", "disc", "glow"];
const top = (parts, n) => Math.max(...parts.filter(p => p.stage <= n).map(p => p.at[1] + p.size[1] / 2));

test("pilot landmarks exist only for the pilot cities", () => {
  assert.ok(PILOT.every(L.has));
  assert.equal(L.has(0), false);
  assert.equal(L.has(1), false);
  assert.deepEqual(L.parts(1), []);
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
  assert.deepEqual(L.bounds(1, 3), { top:0, half:0 });
});
