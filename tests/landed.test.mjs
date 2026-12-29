import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { landed } = createRequire(import.meta.url)("./landed.cjs");

// A stand-in for the TV page: it answers nothing until it has finished drawing.
function tvPage({ busy = 0, state = {} } = {}) {
  const drawn = new Promise(done => setTimeout(done, busy));
  return { evaluate: async (what, value) => {
    await drawn;
    return Function("s", "GamesBoardCover", `return (${what})`)(state, { covered: () => state.covered || [] })(value);
  } };
}
const act = { body: { seat: 1, kind: "place", value: [0, 4, 4], id: "abc" } };
const quick = { act, limit: 60, every: 10, stuck: 2000 };
const played = () => s.step === 1;

test("a move already played counts, even when the TV draws for longer than the limit", async () => {
  await landed(tvPage({ busy: 400, state: { step: 1 } }), played, null, quick);
});

test("a move that appears a little later counts", async () => {
  const state = { step: 0 };
  setTimeout(() => { state.step = 1; }, 30);
  await landed(tvPage({ state }), played, null, { ...quick, limit: 1000 });
});

test("a lost move still fails, and the message says how far it got", async () => {
  await assert.rejects(landed(tvPage({ state: { step: 0 } }), played, null, quick), /never read the move.*"step":0/);
  const ignored = { step: 6, seenActs: ["1:abc"], covered: [0] };
  await assert.rejects(landed(tvPage({ state: ignored }), played, null, quick), /read the move but did not play it.*"covered":\[0\]/);
  await assert.rejects(landed(tvPage({ state: { step: 0 } }), played, null, { ...quick, act: { body: { i: 2, id: 7 } } }), /never appeared/);
});

test("a TV page that never answers does not hang the check", async () => {
  await assert.rejects(landed(tvPage({ busy: 3000 }), played, null, { ...quick, stuck: 100 }), /too busy to tell/);
});
