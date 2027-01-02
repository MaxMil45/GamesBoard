import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/word-orbit/board-data.js";
import "../src/games/word-orbit/themes.js";
import "../src/games/word-orbit/names.js";
import "../src/games/word-orbit/engine.js";
import "../src/vendor/words/english.js";
import "../src/games/word-orbit/dictionary.js";

const G = globalThis.GamesBoardOrbit, D = globalThis.CodewordsDictionary;

test("clues must be dictionary words, in British or American spelling", () => {
  for (const word of ["Voyage", "ZEPHYR", "maritime", "colour", "color", "organise", "organize", "café", "cafe", "don't", "don’t", "well-known", "wifi", "Scottish", "Christmas", "actor", "singer"])
    assert.ok(D.has(word), word);
  for (const word of ["", "asdf", "qwertyuiop", "blorptastic", "xx-zzq", "Beyoncé"])
    assert.ok(!D.has(word), word);
  const missing = G.source.filter(word => !D.has(word));
  assert.deepEqual(missing, []);
});

test("running out of time ends the turn on a clue or on guesses", () => {
  const start = G.create({ teams:2, starter:0, pool:G.source, randomise:a => [...a] });
  const noClue = G.apply(start, { type:"timeUp" });
  assert.deepEqual([noClue.state.phase, noClue.state.current, noClue.events[0].during], ["clue", 1, "clue"]);
  let g = G.apply(start, { type:"giveClue", word:"Zephyr", number:2 }).state;
  g = G.apply(g, { type:"timeUp" }).state;
  assert.deepEqual([g.phase, g.current, g.clue, g.guessesUsed], ["clue", 1, null, 0]);
  assert.ok(G.valid(g, 2));
  let solo = G.create({ teams:1, pool:G.source, randomise:a => [...a] });
  for (let i = 0; i < 50 && solo.phase !== "over"; i++) solo = G.apply(solo, { type:"timeUp" }).state;
  assert.deepEqual([solo.phase, solo.lossReason], ["over", "outOfTurns"]);
});

test("the table refuses a made-up clue and says why, but cards may be names", () => {
  const game = { phase:"clue", board:["Taylor Swift", "Tom Hanks"], revealed:[false, false] };
  const bad = G.validateClue(game, "blorptastic", 2);
  assert.equal(bad.ok, false);
  assert.match(bad.error, /not in the dictionary/);
  assert.equal(G.validateClue(game, "singer", 2).ok, true);
  assert.match(G.validateClue(game, "Swift", 2).error, /visible on the board/);
});

test("names are allowed as clues, and dealt, only when they are switched on", () => {
  const plainGame = { phase:"clue", board:["Apple"], revealed:[false] }, named = { ...plainGame, names:true };
  for (const word of ["Beyoncé", "Einstein", "Hogwarts", "Hermione", "Siobhan"]) {
    assert.equal(G.validateClue(plainGame, word, 1).ok, D.has(word), word);
    assert.equal(G.validateClue(named, word, 1).ok, true, word);
  }
  assert.match(G.validateClue(named, "blorptastic", 1).error, /or a name we know/);
  const names = globalThis.CodewordsNames.cards, known = new Set(names);
  assert.equal(new Set(names.map(n => n.toLowerCase())).size, names.length);
  assert.deepEqual(names.filter(n => n.length > 22), []);
  for (const theme of ["classic", "easy", "normal", "hard", "celebrities", "movies"]) for (const size of G.sizes) for (const teams of [1, 2]) {
    const g = G.create({ teams, theme, size, names, nameClues:true, pool:globalThis.CodewordsThemes.of(theme).words });
    assert.ok(G.valid(g, teams), theme + size);
    if (theme !== "celebrities") assert.ok(g.board.filter(w => known.has(w)).length >= Math.round(size / 5), theme + size);
    assert.ok(!("names" in G.create({ teams, theme, size })));
  }
});
