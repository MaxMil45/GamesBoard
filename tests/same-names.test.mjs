import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function loadParty() {
  const store = new Map();
  const localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const context = { localStorage, Date, Object, Number, Array, Set, Map, JSON, Math, String, RegExp };
  vm.runInNewContext(readFileSync(new URL("../src/core/party.js", import.meta.url), "utf8") + "\nglobalThis.GamesBoardParty = GamesBoardParty;", context);
  return context.GamesBoardParty;
}

const Party = loadParty();

const namesOf = result => Array.from(result, x => x ?? null);

test("unique names stay unchanged", () => {
  const entries = [
    { seat: 0, name: "Sam", order: 1 },
    { seat: 1, name: "Jo", order: 2 },
    { seat: 2, name: "Max", order: 3 },
  ];
  assert.deepEqual(namesOf(Party.assignNames(entries).shown.slice(0, 3)), ["Sam", "Jo", "Max"]);
});

test("duplicate names are numbered in join order, not seat order", () => {
  const entries = [
    { seat: 1, name: "Sam", order: 1 },
    { seat: 0, name: "Sam", order: 2 },
    { seat: 3, name: "Sam", order: 3 },
  ];
  const { shown } = Party.assignNames(entries);
  assert.equal(shown[1], "Sam");
  assert.equal(shown[0], "Sam (2)");
  assert.equal(shown[3], "Sam (3)");
});

test("comparison ignores case and extra spaces while showing what each person typed", () => {
  const entries = [
    { seat: 0, name: "sam", order: 1 },
    { seat: 1, name: "  Sam  ", order: 2 },
    { seat: 2, name: "SAM", order: 3 },
    { seat: 3, name: "Sam  Lee", order: 4 },
    { seat: 4, name: "Sam Lee", order: 5 },
  ];
  const { shown } = Party.assignNames(entries);
  assert.deepEqual(namesOf(shown.slice(0, 5)), ["sam", "Sam (2)", "SAM (3)", "Sam  Lee", "Sam Lee (2)"]);
});

test("literal Sam (2) still keeps every shown name distinct", () => {
  const a = Party.assignNames([
    { seat: 0, name: "Sam", order: 1 },
    { seat: 1, name: "Sam (2)", order: 2 },
    { seat: 2, name: "Sam", order: 3 },
  ]).shown;
  assert.deepEqual(namesOf(a.slice(0, 3)), ["Sam", "Sam (2)", "Sam (3)"]);

  const b = Party.assignNames([
    { seat: 0, name: "Sam (2)", order: 1 },
    { seat: 1, name: "Sam", order: 2 },
    { seat: 2, name: "Sam", order: 3 },
  ]).shown;
  assert.deepEqual(namesOf(b.slice(0, 3)), ["Sam (2)", "Sam", "Sam (3)"]);

  const c = Party.assignNames([
    { seat: 0, name: "Sam", order: 1 },
    { seat: 1, name: "Sam", order: 2 },
    { seat: 2, name: "Sam (2)", order: 3 },
  ]).shown;
  assert.equal(new Set(c.slice(0, 3)).size, 3);
  assert.equal(c[0], "Sam");
  assert.equal(c[1], "Sam (2)");
});

test("long names keep their number and stay within 16 characters", () => {
  const long = "AlexandriaSmithX";
  const entries = Array.from({ length: 10 }, (_, seat) => ({ seat, name: long, order: seat + 1 }));
  const { shown } = Party.assignNames(entries);
  assert.equal(shown[0], long);
  assert.equal(new Set(shown).size, 10);
  for (let i = 1; i < 10; i++) {
    assert.ok(Array.from(shown[i]).length <= 16, shown[i]);
    assert.ok(shown[i].endsWith(` (${i + 1})`), shown[i]);
  }
});

test("empty and stripped names fall back to Player and number cleanly", () => {
  const entries = [
    { seat: 0, name: "<>", order: 1 },
    { seat: 1, name: "   ", order: 2 },
  ];
  assert.deepEqual(namesOf(Party.assignNames(entries).shown.slice(0, 2)), ["Player", "Player (2)"]);
});

test("kept labels stay put when a seat is away or leaves during a match", () => {
  const initial = Party.assignNames([
    { seat: 0, name: "Sam", order: 1 },
    { seat: 1, name: "Sam", order: 2 },
    { seat: 2, name: "Jo", order: 3 },
  ]);
  // Seat 0 disappears temporarily; seat 1 must keep "Sam (2)".
  const whileAway = Party.assignNames([
    { seat: 1, name: "Sam", order: 2 },
    { seat: 2, name: "Jo", order: 3 },
  ], initial.labels);
  assert.equal(whileAway.shown[1], "Sam (2)");
  assert.equal(whileAway.shown[2], "Jo");

  // Seat 0 returns; both keep their original labels.
  const back = Party.assignNames([
    { seat: 0, name: "Sam", order: 1 },
    { seat: 1, name: "Sam", order: 2 },
    { seat: 2, name: "Jo", order: 3 },
  ], initial.labels);
  assert.deepEqual(namesOf(back.shown.slice(0, 3)), ["Sam", "Sam (2)", "Jo"]);

  // A player moving to another seat with the same claim keeps their label instead of getting (2).
  const keptWithClaims = initial.labels.map((x, i) => x ? { ...x, claim: "c" + i } : null);
  const moved = Party.assignNames([
    { seat: 1, name: "Sam", claim: "c1", order: 2 },
    { seat: 3, name: "Jo", claim: "c2", order: 3 },
  ], keptWithClaims);
  assert.equal(moved.shown[1], "Sam (2)");
  assert.equal(moved.shown[3], "Jo");

  const benMoved = Party.assignNames([
    { seat: 1, name: "Ben", claim: "cb", order: 1 },
    { seat: 2, name: "Cy", claim: "cc", order: 2 },
  ], [
    { key: "ben", name: "Ben", claim: "cb" },
    null,
    { key: "cy", name: "Cy", claim: "cc" },
  ]);
  assert.equal(benMoved.shown[1], "Ben");
  assert.equal(benMoved.shown[2], "Cy");

  // A brand new name in seat 0 gets its own label without shifting seat 1.
  const renamed = Party.assignNames([
    { seat: 0, name: "Alex", order: 4 },
    { seat: 1, name: "Sam", order: 2 },
    { seat: 2, name: "Jo", order: 3 },
  ], initial.labels);
  assert.deepEqual(namesOf(renamed.shown.slice(0, 3)), ["Alex", "Sam (2)", "Jo"]);
});

test("emoji names are never cut mid-surrogate", () => {
  const emoji = "🦊".repeat(16);
  const { shown } = Party.assignNames([
    { seat: 0, name: emoji, order: 1 },
    { seat: 1, name: emoji, order: 2 },
  ]);
  assert.equal(Array.from(shown[0]).length, 16);
  assert.ok(shown[1].endsWith(" (2)"));
  assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(shown[1]), "must not contain lone high surrogate");
  assert.ok(!/(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(shown[1]), "must not contain lone low surrogate");
});

test("index.html names() matches Sam, Sam (2), Sam (3), and Sam (2) (2) cleanly", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const match = html.match(/function names\(text, i\) \{[\s\S]*?\n    \}/);
  assert.ok(match, "names() function found in index.html");
  const makeMatcher = (plain, badges) => {
    const context = {
      teams: plain.length,
      plainName: k => plain[k],
      player: k => (badges[k] ? badges[k] + " " : "") + plain[k],
      RegExp,
    };
    vm.runInNewContext(match[0], context);
    return text => plain.map((_, i) => i).filter(i => context.names(text, i));
  };

  // Distinct badges
  const matchDistinct = makeMatcher(["Sam", "Sam (2)", "Sam (3)", "Jo"], ["🦊", "🐼", "🐸", "🐯"]);
  assert.deepEqual(matchDistinct("🐼 Sam (2) drew a card"), [1]);
  assert.deepEqual(matchDistinct("Sam (2) drew a card"), [1]);
  assert.deepEqual(matchDistinct("Sam rolled"), [0]);
  assert.deepEqual(matchDistinct("🐸 Sam (3) paid 🦊 Sam"), [0, 2]);
  assert.deepEqual(matchDistinct("🐯 Jo: Paid £20 rent to 🐼 Sam (2)."), [1, 3]);
  assert.deepEqual(matchDistinct("🐯 Jo: Paid £20 rent to 🦊 Sam."), [0, 3]);

  // Same badge chosen by both Sams
  const matchSameBadge = makeMatcher(["Sam", "Sam (2)", "Sam (2) (2)"], ["🦊", "🦊", "🦊"]);
  assert.deepEqual(matchSameBadge("🦊 Sam (2) rolled"), [1]);
  assert.deepEqual(matchSameBadge("🦊 Sam rolled"), [0]);
  assert.deepEqual(matchSameBadge("🦊 Sam (2) (2) rolled"), [2]);
  assert.deepEqual(matchSameBadge("🦊 Sam (2): Paid £50 rent to 🦊 Sam."), [0, 1]);
});
