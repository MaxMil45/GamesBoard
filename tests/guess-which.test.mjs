import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/odd-one-in/faces.js";
import "../src/games/odd-one-in/questions.js";
import "../src/games/odd-one-in/engine.js";

const { people } = GuessWhichFaces, { understand, ideas } = GuessWhichQuestions, G = GamesBoardOdd;
const id = name => people.findIndex(p => p.name === name);
const yes = text => understand(text)?.yes.map(i => people[i].name).sort().join(" ");
const names = (...list) => list.sort().join(" ");
const step = (g, type, data = {}) => {
  const next = G.apply(g, { type, ...data }, () => .4).state;
  assert.ok(G.valid(next), type + " leaves a state that can be saved");
  return next;
};

test("the crowd is 24 people, half women, and no two can be confused", () => {
  assert.equal(people.length, 24);
  assert.equal(new Set(people.map(p => p.name)).size, 24);
  assert.equal(people.filter(p => p.who === "woman").length, 12);
  const looks = people.map((_, i) => ideas.map(text => +understand(text).yes.includes(i)).join(""));
  assert.equal(new Set(looks).size, 24, "the ideas alone can tell everyone apart");
});

test("typed questions are understood however they are worded", () => {
  assert.equal(yes("Do they have a beard?"), names("Leo", "Finn", "Otis", "Felix", "Raj", "Pablo"));
  assert.equal(yes("does he have a beard"), yes("beard"));
  assert.equal(yes("Is their hair ginger?"), names("Ada", "Felix"));
  assert.equal(yes("red hair"), names("Ada", "Felix"));
  assert.equal(yes("RED HAT???"), names("Mei", "Raj"));
  assert.equal(yes("Is she wearing sunglasses"), names("Ruby", "Gus"));
  assert.equal(yes("Got a mohawk?"), "Cody");
  assert.equal(yes("Are they bald?"), names("Otis", "Gus"));
  assert.equal(yes("Have they got blue eyes"), names("Iris", "Bea", "Finn", "Felix", "Max"));
  assert.equal(yes("are they wearing a bow tie"), names("Wanda", "Otis", "Felix"));
  assert.equal(yes("is he wearing a tie"), names("Vera", "Hugo", "Amir"));
  assert.equal(yes("Is the background orange?"), names("Iris", "Tess", "Amir", "Pablo"));
  assert.equal(yes("does their name start with the letter R"), names("Rose", "Ruby", "Raj"));
  assert.equal(yes("Does the name have 5 letters?"), names("Wanda", "Felix", "Pablo"));
  assert.equal(understand("is it a woman").yes.length, 12);
  assert.equal(yes("white shirt"), names("Vera", "Leo", "Amir"));
});

test("not, or, and, and borrowed words change the answer the way they do in speech", () => {
  assert.equal(understand("Are they not wearing a hat?").yes.length + understand("Are they wearing a hat?").yes.length, 24);
  assert.deepEqual(understand("no glasses").yes, understand("without glasses").yes);
  assert.deepEqual(understand("they don't have a beard").yes, understand("not a beard").yes);
  assert.equal(yes("red or blue hat"), names("Mei", "Raj", "Tess"));
  assert.equal(yes("blonde or ginger hair"), names("Bea", "Max", "Ada", "Felix"));
  assert.equal(yes("a hat and a beard"), names("Finn", "Raj"));
  assert.equal(yes("glasses or a scarf"), names("Iris", "June", "Ruby", "Vera", "Otis", "Ken", "Gus", "Mei", "Leo"));
  assert.deepEqual(understand("Is it Wanda?"), { guess:id("Wanda") });
  for (const strange of ["Do they like pizza?", "", "???", "Do they have a hat or a dragon?", "are they wearing something", "do they have eyes", "thick eyebrows?"])
    assert.equal(understand(strange), null, strange);
  for (const text of ideas) assert.ok(understand(text).yes.length > 0 && understand(text).yes.length < 24, text);
});

test("the rules answer truthfully, flip the right faces and pass the turn", () => {
  let g = G.create({ random:() => 0 });
  g.sides[0].secret = id("Ada");
  g.sides[1].secret = id("Otis");
  const { state, events } = G.apply(g, { type:"ask", text:"Do they wear   glasses? <b>" });
  assert.equal(events[0].answer, true);
  assert.equal(events[0].text, "Do they wear glasses? b");
  assert.equal(G.standing(state, 0).length, 7);
  assert.equal(G.standing(state, 1).length, 24);
  assert.equal(state.current, 1);
  g = step(state, "ask", { text:"Are they a man?" });
  assert.equal(g.last.answer, false);
  assert.equal(G.standing(g, 1).length, 12);
  assert.throws(() => G.apply(g, { type:"ask", text:"Is it Otis?" }), RangeError);
  assert.throws(() => G.apply(g, { type:"answer", yes:true }), RangeError);
});

test("with flipping by hand, the asker turns faces down and decides when to finish", () => {
  let g = G.create({ autoFlip:false, random:() => .2 });
  g = step(g, "ask", { text:"hat" });
  assert.equal(g.phase, "flip");
  assert.equal(G.standing(g, 0).length, 24);
  g = step(g, "toggle", { face:3 });
  g = step(g, "toggle", { face:4 });
  g = step(g, "toggle", { face:3 });
  assert.deepEqual(g.sides[0].flipped.flatMap((down, i) => down ? [i] : []), [4]);
  g = step(g, "done");
  assert.equal(g.current, 1);
});

test("anything the picture cannot answer goes to the rival, and photos always do", () => {
  let g = step(G.create(), "ask", { text:"Do they look like Grandad?" });
  assert.deepEqual([g.phase, g.pending, G.actor(g)], ["answer", "Do they look like Grandad?", 1]);
  g = step(g, "answer", { yes:true });
  assert.deepEqual([g.phase, G.actor(g), g.last.by], ["flip", 0, "rival"]);
  g = step(g, "done");
  g = G.create({ photos:["Mum", "Uncle <Bob>"] });
  assert.equal(G.nameOf(g, 0), "Mum");
  assert.equal(G.nameOf(g, 1), "Uncle Bob");
  assert.equal(G.nameOf(g, 2), people[2].name);
  assert.equal(step(g, "ask", { text:"Do they have a hat?" }).phase, "answer");
  assert.throws(() => G.apply(G.create({ mode:"solo" }), { type:"ask", text:"Do they like cheese?" }), RangeError);
});

test("a right guess wins, a wrong one loses, and longer matches swap the starter", () => {
  let g = G.create({ bestOf:3 });
  g = step(g, "guess", { face:g.sides[1].secret });
  assert.deepEqual([g.phase, g.scores, g.guess.right], ["roundOver", [1, 0], true]);
  g = step(g, "next");
  assert.deepEqual([g.round, g.current, g.starter], [2, 1, 1]);
  g = step(g, "guess", { face:(g.sides[0].secret + 1) % 24 });
  assert.deepEqual([g.phase, g.winner, g.scores], ["over", 0, [2, 0]]);
});

test("secret picking lets both sides choose, and the computer never copies you", () => {
  let g = step(G.create({ pickMode:"choose" }), "pick", { face:5 });
  assert.deepEqual([g.phase, g.current], ["pick", 1]);
  g = step(g, "pick", { face:9 });
  assert.deepEqual([g.phase, g.current, g.sides.map(s => s.secret)], ["ask", 0, [5, 9]]);
  for (let r = 0; r < 1; r += .05) {
    const solo = G.apply(G.create({ mode:"solo", pickMode:"choose" }), { type:"pick", face:23 }, () => r).state;
    assert.ok(solo.sides[1].secret >= 0 && solo.sides[1].secret < 23);
  }
});

test("the computer always finishes, and plays better when it is harder", () => {
  let seed = 7;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
  const average = {};
  for (const difficulty of ["easy", "normal", "hard"]) {
    let turns = 0, right = 0;
    for (let n = 0; n < 60; n++) {
      let g = G.create({ mode:"solo", difficulty, starter:1, random });
      while (g.phase !== "over") {
        g = G.apply(g, g.current === 1 ? G.ai(g, random) : { type:"ask", text:"hat" }, random).state;
        assert.ok(G.valid(g, 1));
        assert.ok(++turns < 5000);
      }
      right += g.guess.right;
    }
    average[difficulty] = turns / 60;
    assert.ok(difficulty === "easy" ? right > 20 : right === 60, difficulty + " " + right);
  }
  assert.ok(average.hard < 14, "hard takes " + average.hard);
});

test("damaged and older saves are refused", () => {
  const good = step(G.create({ random:() => .3 }), "ask", { text:"glasses" });
  for (const spoil of [g => { g.sides[0].asked[0].answer = !g.sides[0].asked[0].answer; }, g => { g.sides[0].secret = 24; }, g => { g.phase = "answer"; }, g => { g.winner = 1; },
    g => { g.photos = ["<img>"]; }, g => { delete g.sides; }, g => { g.sides[1].flipped.pop(); }]) {
    const bad = structuredClone(good);
    spoil(bad);
    assert.equal(G.valid(bad), false);
  }
  assert.equal(G.valid(null), false);
  assert.equal(G.valid(good, 1), false);
});

test("compound clauses, hair/facial colours, per-clause negation, straight hair and name edge cases", () => {
  // Multi-subject clauses AND every matched subject
  assert.equal(yes("Is the woman wearing glasses?"), names("Iris", "June", "Ruby", "Vera"));
  assert.equal(yes("Does the man have a beard?"), names("Leo", "Finn", "Otis", "Felix", "Raj", "Pablo"));
  assert.equal(yes("Does the woman have a beard?"), "");
  assert.equal(yes("Do they have curly red hair?"), "Ada");
  assert.equal(yes("Do they have long blonde hair?"), "Bea");
  assert.equal(yes("Do they have short brown hair?"), "Hugo");
  assert.equal(yes("Is the woman wearing a blue top?"), names("Iris", "Bea"));
  assert.equal(yes("Does the woman with brown hair wear glasses?"), "Vera");

  // Colour getters for hair styles, facial hair, and sunglasses
  assert.equal(yes("black sunglasses"), names("Ruby", "Gus"));
  assert.equal(yes("red sunglasses"), "");
  assert.equal(yes("white moustache"), "Gus");
  assert.equal(yes("ginger beard"), "Felix");
  assert.equal(yes("grey beard"), "Finn");
  assert.equal(yes("Do they have red lips?"), names("Ruby", "Wanda"));

  // Colour given for a colourless subject defers (returns null) instead of ignoring the colour
  for (const q of ["Do they have blue lipstick?", "Do they have a green necklace?", "Do they have blue freckles?"]) {
    assert.equal(understand(q), null, q);
  }

  // Straight hair excludes curls, afro, and hairless/covered heads (Noor, Otis, Raj, Gus)
  assert.equal(yes("Do they have straight brown hair?"), names("Tess", "Vera", "Hugo", "Pablo"));
  const straight = understand("Is their hair straight?").yes.map(i => people[i].name);
  for (const out of ["Ada", "June", "Leo", "Zoe", "Noor", "Otis", "Raj", "Gus"]) assert.ok(!straight.includes(out), out);
  for (const ok of ["Mei", "Iris", "Bea", "Rose", "Tess", "Ruby", "Wanda", "Vera", "Finn", "Hugo", "Felix", "Ken", "Amir", "Max", "Pablo", "Cody"]) {
    assert.ok(straight.includes(ok), ok);
  }

  // Unrecognized shape/size modifiers defer (return null)
  for (const q of ["Do they have a tall hat?", "Do they have big glasses?", "Do they have a long beard?", "Are they wearing a striped shirt?"]) {
    assert.equal(understand(q), null, q);
  }

  // Negation scoped per clause (and within single clause after gender)
  assert.equal(yes("Do they have a beard and no glasses?"), names("Leo", "Finn", "Felix", "Raj", "Pablo"));
  assert.equal(yes("Do they have a hat and no glasses?"), names("Mei", "Bea", "Tess", "Wanda", "Finn", "Hugo", "Raj", "Max"));
  assert.equal(yes("Do they have no hat and a beard?"), names("Leo", "Otis", "Felix", "Pablo"));
  assert.equal(yes("Is it a man with no beard?"), names("Hugo", "Ken", "Amir", "Gus", "Max", "Cody"));
  assert.equal(understand("Do they not have blonde or ginger hair?").yes.length, 20);

  // aboutName does not confuse indefinite article "a" in "have a vowel" with letter 'a'
  assert.equal(understand("Does their name have a vowel?"), null);
  assert.equal(understand("Does their name start with a vowel?"), null);
  assert.equal(yes("Does their name have an a?"), names("Ada", "Amir", "Bea", "Wanda", "Vera", "Raj", "Max", "Pablo"));
  assert.equal(yes("Does their name have the letter e in it?"), names("Mei", "Zoe", "Bea", "Rose", "June", "Tess", "Vera", "Leo", "Felix", "Ken"));

  // Headscarf/turban edge cases (Noor and Raj are covered, not bald)
  assert.equal(yes("Are they wearing a headscarf?"), "Noor");
  assert.equal(yes("Are they wearing a turban?"), "Raj");
  assert.ok(!understand("Are they bald?").yes.includes(id("Noor")));
  assert.ok(!understand("Are they bald?").yes.includes(id("Raj")));

  // Name guess patterns
  assert.deepEqual(understand("It's Wanda"), { guess:id("Wanda") });
  assert.deepEqual(understand("Is it called Wanda?"), { guess:id("Wanda") });
});

test("names from your own photos are understood, accents and all", () => {
  const { named } = GuessWhichQuestions, crew = ["Isla", "Isabel", "Zoë", "José", "Itziar", "Mary-Jane", "Al"];
  for (const [text, at] of [["Isla", 0], ["is it Isla?", 0], ["Is Isabel?", 1], ["zoë", 2], ["Is it Zoë?", 2], ["Are they called José?", 3], ["itziar", 4],
    ["Is your person Mary-Jane?", 5], ["it's Al!", 6], ["Is it?", -1], ["", -1], ["Do they have a hat?", -1]]) assert.equal(named(text, crew), at, text);
});
