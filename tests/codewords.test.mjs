import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/word-orbit/board-data.js";
import "../src/games/word-orbit/themes.js";
import "../src/games/word-orbit/engine.js";
import "../src/core/table3d/layout.js";

const G = globalThis.GamesBoardOrbit;
const copy = arr => [...arr];

test("word list preserves original words, extends library cleanly and 5x5 cardGrid does not overlap", () => {
  assert.ok(G.source.length >= 350, `Expected >= 350 unique words, got ${G.source.length}`);
  const lower = new Set(G.source.map(w => w.toLowerCase()));
  assert.equal(lower.size, G.source.length);
  for (const original of ["Apple", "Bridge", "Lighthouse", "Velvet", "Zebra", "Yacht"]) {
    assert.ok(lower.has(original.toLowerCase()), `Missing preserved word ${original}`);
  }
  assert.deepEqual(G.parse("Sun sun,MOON moon <script> 4"), ["sun", "moon"]);

  const pts = globalThis.GamesBoardTable.cardGrid(5, 5);
  assert.equal(pts.length, 25);
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = Math.abs(pts[i].x - pts[j].x);
      const dz = Math.abs(pts[i].z - pts[j].z);
      assert.ok(dx >= pts[i].w * 0.99 || dz >= pts[i].d * 0.99, `Cards ${i} and ${j} overlap`);
    }
  }
});

test("key generation produces exact classic 9/8/7/1 counts for both starting teams and rotates boards", () => {
  for (const starter of [0, 1]) {
    const other = 1 - starter;
    const g = G.create({ teams: 2, starter, randomise: copy });
    assert.equal(g.board.length, 25);
    assert.equal(g.key.length, 25);
    assert.equal(g.current, starter);
    assert.equal(g.phase, "clue");
    const rem = G.remaining(g);
    assert.equal(rem[starter], 9);
    assert.equal(rem[other], 8);
    assert.equal(rem.neutral, 7);
    assert.equal(rem.loss, 1);
    assert.ok(G.valid(g, 2));
  }

  // Board rotation avoids words from the previous board
  const g1 = G.create({ teams: 2, starter: 0, randomise: copy });
  const g2 = G.create({ teams: 2, starter: 1, randomise: copy, previous: g1.board });
  assert.ok(!g2.board.some(w => g1.board.includes(w)));

  // Optional cooperative mode (1 team): 9 agents, 15 neutral, 1 loss
  const coop = G.create({ teams: 1, randomise: copy });
  assert.deepEqual(G.remaining(coop), { 0: 9, 1: 0, neutral: 15, loss: 1 });
  assert.ok(G.valid(coop, 1));
});

test("clue validation rejects visible board words, multi-word clues, markup and invalid numbers", () => {
  let g = G.create({ teams: 2, starter: 0, randomise: copy });
  const visibleWord = g.board[0];

  assert.equal(G.validateClue(g, "", 2).ok, false);
  assert.equal(G.validateClue(g, "two words", 2).ok, false);
  assert.equal(G.validateClue(g, "<b>bad</b>", 2).ok, false);
  assert.equal(G.validateClue(g, "1234", 2).ok, false);
  assert.equal(G.validateClue(g, "SIGNAL", -1).ok, false);
  assert.equal(G.validateClue(g, "SIGNAL", 11).ok, false);
  assert.equal(G.validateClue(g, "SIGNAL", 2.5).ok, false);

  // Reject visible board word regardless of case
  assert.equal(G.validateClue(g, visibleWord, 2).ok, false);
  assert.equal(G.validateClue(g, visibleWord.toUpperCase(), 2).ok, false);
  assert.equal(G.validateClue(g, visibleWord.toLowerCase(), 2).ok, false);
  assert.throws(() => G.apply(g, { type: "giveClue", word: visibleWord, number: 2 }));

  // Valid single-word clue passes
  const ok = G.validateClue(g, "Voyage", 3);
  assert.deepEqual(ok, { ok: true, word: "Voyage", number: 3 });

  // Once a board word is revealed, it is no longer a visible board word and may be used as a clue
  g = G.apply(g, { type: "giveClue", word: "Voyage", number: 1 }).state;
  g = G.apply(g, { type: "guess", index: 0 }).state; // index 0 is Team 0's card
  g = G.apply(g, { type: "endGuessing" }).state;
  assert.equal(g.revealed[0], true);
  assert.equal(G.validateClue(g, visibleWord, 1).ok, true);
});

test("reveal outcomes: own card continues, guess limit is n+1, early stop passes turn, neutral/opponent end turn", () => {
  // With copy shuffle, key indices are: 0..8 Team 0, 9..16 Team 1, 17..23 neutral, 24 loss
  let g = G.create({ teams: 2, starter: 0, randomise: copy });

  // Give clue with number 2 -> up to 2 + 1 = 3 guesses allowed
  g = G.apply(g, { type: "giveClue", word: "Horizon", number: 2 }).state;
  assert.equal(g.phase, "guess");
  assert.equal(g.guessesMax, 3);
  assert.equal(G.guessesLeft(g), 3);

  // Guess 1 (own card 0): continues
  let res = G.apply(g, { type: "guess", index: 0 });
  g = res.state;
  assert.equal(res.events[0].outcome, "own");
  assert.equal(g.phase, "guess");
  assert.equal(g.current, 0);
  assert.equal(G.guessesLeft(g), 2);
  assert.equal(G.teamRemaining(g, 0), 8);

  // Cannot reveal same card twice
  assert.throws(() => G.apply(g, { type: "guess", index: 0 }));

  // Guess 2 (own card 1): continues, 1 bonus (+1) guess left
  g = G.apply(g, { type: "guess", index: 1 }).state;
  assert.equal(g.phase, "guess");
  assert.equal(G.guessesLeft(g), 1);

  // Guess 3 (own card 2): hits n+1 limit -> turn automatically passes to Team 1!
  g = G.apply(g, { type: "guess", index: 2 }).state;
  assert.equal(g.phase, "clue");
  assert.equal(g.current, 1);
  assert.equal(g.clue, null);
  assert.equal(G.teamRemaining(g, 0), 6);

  // Team 1 gives clue (number 3 -> 4 guesses), reveals 1 own card (index 9), then stops early
  g = G.apply(g, { type: "giveClue", word: "Compass", number: 3 }).state;
  g = G.apply(g, { type: "guess", index: 9 }).state;
  assert.equal(g.phase, "guess");
  assert.equal(G.guessesLeft(g), 3);
  g = G.apply(g, { type: "endGuessing" }).state;
  assert.equal(g.phase, "clue");
  assert.equal(g.current, 0);
  assert.equal(G.teamRemaining(g, 1), 7);

  // Team 0 gives clue, reveals a neutral bystander (index 17) -> turn ends immediately
  g = G.apply(g, { type: "giveClue", word: "Tide", number: 2 }).state;
  res = G.apply(g, { type: "guess", index: 17 });
  g = res.state;
  assert.equal(res.events[0].outcome, "neutral");
  assert.equal(g.phase, "clue");
  assert.equal(g.current, 1);

  // Team 1 gives clue, accidentally reveals Team 0's card (index 3) -> helps Team 0 AND ends Team 1's turn!
  g = G.apply(g, { type: "giveClue", word: "Drift", number: 2 }).state;
  res = G.apply(g, { type: "guess", index: 3 });
  g = res.state;
  assert.equal(res.events[0].outcome, "opponent");
  assert.equal(G.teamRemaining(g, 0), 5);
  assert.equal(g.phase, "clue");
  assert.equal(g.current, 0);
  assert.ok(G.valid(g, 2));
});

test("revealing the instant-loss Blackout card immediately loses the match for the guessing team", () => {
  // Two-team mode: Team 0 reveals loss card (index 24) -> Team 1 wins immediately
  let g = G.create({ teams: 2, starter: 0, randomise: copy });
  g = G.apply(g, { type: "giveClue", word: "Cipher", number: 2 }).state;
  const res = G.apply(g, { type: "guess", index: 24 });
  g = res.state;
  assert.equal(res.events[0].outcome, "loss");
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 1);
  assert.equal(g.lossReason, "lossCard");
  assert.throws(() => G.apply(g, { type: "endGuessing" }));

  // Co-op mode: hitting loss card immediately loses
  let coop = G.create({ teams: 1, randomise: copy });
  coop = G.apply(coop, { type: "giveClue", word: "Cipher", number: 2 }).state;
  coop = G.apply(coop, { type: "guess", index: 24 }).state;
  assert.equal(coop.phase, "over");
  assert.equal(coop.winner, -2);
  assert.equal(coop.lossReason, "lossCard");
});

test("winning by revealing all own cards or by opponent revealing your final card", () => {
  // Scenario A: Team 0 reveals all 9 of its own cards to win
  let g = G.create({ teams: 2, starter: 0, randomise: copy });
  g = G.apply(g, { type: "giveClue", word: "Alpha", number: 9 }).state;
  for (let i = 0; i < 8; i++) {
    g = G.apply(g, { type: "guess", index: i }).state;
    assert.equal(g.phase, "guess");
  }
  g = G.apply(g, { type: "guess", index: 8 }).state;
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 0);
  assert.equal(g.lossReason, "allFound");
  assert.equal(G.teamRemaining(g, 0), 0);

  // Scenario B: Team 1 has 1 card left (index 16) and Team 0 accidentally reveals it -> Team 1 wins immediately!
  let g2 = G.create({ teams: 2, starter: 0, randomise: copy });
  g2 = G.apply(g2, { type: "giveClue", word: "Pass", number: 1 }).state;
  assert.throws(() => G.apply(g2, { type: "endGuessing" }), /at least one guess/);
  g2 = G.apply(g2, { type: "guess", index: 17 }).state; // a bystander ends the turn
  g2 = G.apply(g2, { type: "giveClue", word: "Beta", number: 7 }).state;
  for (let i = 9; i < 16; i++) g2 = G.apply(g2, { type: "guess", index: i }).state; // 7 of Team 1's 8 cards
  g2 = G.apply(g2, { type: "endGuessing" }).state;
  assert.equal(g2.current, 0);
  assert.equal(G.teamRemaining(g2, 1), 1);

  g2 = G.apply(g2, { type: "giveClue", word: "Risky", number: 1 }).state;
  g2 = G.apply(g2, { type: "guess", index: 16 }).state;
  assert.equal(g2.phase, "over");
  assert.equal(g2.winner, 1);
  assert.equal(g2.lossReason, "opponentFound");
});

test("clueSummary exposes private targets, opponent words and Blackout word without leaking revealed ones", () => {
  let g = G.create({ teams: 2, starter: 0, randomise: copy });
  const initial = G.clueSummary(g);
  assert.equal(initial.targetsLeft.length, 9);
  assert.equal(initial.rivalWords.length, 8);
  assert.equal(initial.neutralWords.length, 7);
  assert.deepEqual(initial.dangerWords, [g.board[24]]);

  g = G.apply(g, { type: "giveClue", word: "Beacon", number: 2 }).state;
  g = G.apply(g, { type: "guess", index: 0 }).state;
  const after = G.clueSummary(g);
  assert.equal(after.targetsLeft.length, 8);
  assert.ok(!after.targetsLeft.includes(g.board[0]));
});

test("save validation rejects tampered keys, duplicate board words and impossible clue states", () => {
  const g = G.create({ teams: 2, starter: 0, randomise: copy });
  assert.ok(G.valid(g, 2));
  assert.equal(G.valid(g, 1), false);

  const badCounts = structuredClone(g);
  badCounts.key[24] = 0; // missing loss card, 10 cards for starter
  assert.equal(G.valid(badCounts, 2), false);

  const dupWord = structuredClone(g);
  dupWord.board[1] = dupWord.board[0];
  assert.equal(G.valid(dupWord, 2), false);

  const badGuessPhase = structuredClone(g);
  badGuessPhase.phase = "guess";
  assert.equal(G.valid(badGuessPhase, 2), false);
});

test("every theme fills a board, and no part of a player's own name can be the clue", () => {
  for (const id of CodewordsThemes.ids) {
    const { words } = CodewordsThemes.themes[id];
    if (!words) continue;
    assert.ok(words.length >= 80, id);
    for (const word of words) assert.ok(word.length <= 22 && !/[<>]/.test(word), `${id}: ${word}`);
    assert.equal(new Set(words.map(w => w.toLowerCase())).size, words.length, id);
    const first = G.create({ theme: id, pool: words });
    assert.ok(G.valid(first, 2) && first.theme === id);
    // Two matches in a row never share a word.
    assert.ok(!G.create({ theme: id, pool: words, previous: first.board }).board.some(w => first.board.includes(w)));
  }
  // The themes about famous things hold the real names.
  for (const [id, name] of [["celebrities", "Taylor Swift"], ["movies", "Star Wars"], ["places", "Eiffel Tower"], ["music", "The Beatles"], ["games", "Mario Kart"], ["magic", "Snow White"]])
    assert.ok(CodewordsThemes.themes[id].words.includes(name), name);
  const g = G.create({ pool: ["Star Wars", ...CodewordsThemes.themes.food.words], randomise: copy });
  assert.equal(G.validateClue(g, "star", 2).ok, false);
  assert.equal(G.validateClue(g, "galaxy", 2).ok, true);
  assert.equal(G.valid({ ...g, theme: "<b>" }), false);
  assert.deepEqual(G.parsePack("Uncle Bob, Aunt  May\nNan, nan, <b>"), ["Uncle Bob", "Aunt May", "nan"]);
  assert.deepEqual(G.parsePack("one two three"), ["one", "two", "three"]);
});

test("clue validation strips diacritics, splits punctuation/apostrophes and blocks trivial plurals", () => {
  const custom = [
    "Rubik’s Cube", "Spider-Man", "Monsters, Inc.", "Beyoncé", "Pokémon",
    "Apple", "Bus", "Cars", "Zebra",
    ...G.source.filter(w => !["Apple", "Bus", "Cars", "Zebra"].includes(w)),
  ];
  let g = G.create({ pool: custom, randomise: copy });

  // Apostrophes, hyphens, punctuation
  assert.equal(G.validateClue(g, "Rubik", 2).ok, false);
  assert.equal(G.validateClue(g, "Rubiks", 2).ok, false);
  assert.equal(G.validateClue(g, "Rubik's", 2).ok, false);
  assert.equal(G.validateClue(g, "Cube", 2).ok, false);
  assert.equal(G.validateClue(g, "Spider", 2).ok, false);
  assert.equal(G.validateClue(g, "Man", 2).ok, false);
  assert.equal(G.validateClue(g, "Spiderman", 2).ok, false);
  assert.equal(G.validateClue(g, "Monsters", 2).ok, false);
  assert.equal(G.validateClue(g, "Monster", 2).ok, false);
  assert.equal(G.validateClue(g, "Inc", 2).ok, false);

  // Diacritics
  assert.equal(G.validateClue(g, "Beyonce", 2).ok, false);
  assert.equal(G.validateClue(g, "Beyoncé", 2).ok, false);
  assert.equal(G.validateClue(g, "Pokemon", 2).ok, false);

  // Trivial singular/plural (s / es)
  assert.equal(G.validateClue(g, "Apples", 2).ok, false);
  assert.equal(G.validateClue(g, "Buses", 2).ok, false);
  assert.equal(G.validateClue(g, "Car", 2).ok, false);

  // Non-trivial compounds or unrelated words remain allowed
  assert.equal(G.validateClue(g, "Zebrafish", 2).ok, true);
  assert.equal(G.validateClue(g, "Orchard", 2).ok, true);

  // Once a card is revealed, its tokens and plurals are allowed again
  g = G.apply(g, { type: "giveClue", word: "Orchard", number: 2 }).state;
  g = G.apply(g, { type: "guess", index: 0 }).state; // reveals "Rubik’s Cube"
  g = G.apply(g, { type: "endGuessing" }).state;
  assert.equal(G.validateClue(g, "Rubik", 1).ok, true);
  assert.equal(G.validateClue(g, "Rubiks", 1).ok, true);
});

test("a clue of 0 or ∞ lets the team guess until they stop or miss", () => {
  for (const [number, shown] of [[0, "0"], [G.UNLIMITED, "∞"]]) {
    let g = G.create({ teams: 2, starter: 0, randomise: list => [...list] });
    g = G.apply(g, { type: "giveClue", word: "Zephyr", number }).state;
    assert.ok(g.log.at(-1).endsWith("(" + shown + ")"));
    assert.ok(G.valid(g, 2));
    assert.ok(!G.valid({ ...g, guessesMax: number + 1 }, 2));
    const own = g.key.flatMap((role, i) => role === 0 ? [i] : []);
    for (const index of own.slice(0, -1)) {
      g = G.apply(g, { type: "guess", index }).state;
      assert.equal(g.phase, "guess");
      assert.equal(g.current, 0);
      assert.ok(G.valid(g, 2));
    }
    assert.equal(G.apply(g, { type: "endGuessing" }).state.current, 1);
    const miss = G.apply(g, { type: "guess", index: g.key.indexOf("neutral") }).state;
    assert.deepEqual([miss.current, miss.phase], [1, "clue"]);
  }
});

test("extra topical packs (scifi, folklore, crafts) have 80+ short unique words and distinct palettes", () => {
  const extraIds = ["scifi", "folklore", "crafts"];
  for (const id of extraIds) {
    assert.ok(CodewordsThemes.ids.includes(id), `Missing pack ${id}`);
    const theme = CodewordsThemes.themes[id];
    assert.ok(theme.words.length >= 80, `${id} expected >= 80 words, got ${theme.words.length}`);
    assert.equal(new Set(theme.words.map(w => w.toLowerCase())).size, theme.words.length, `${id} has duplicate words`);
    for (const word of theme.words) {
      assert.ok(word.length > 0 && word.length <= 22, `${id} word out of length limit: ${word}`);
      assert.ok(!/[<>]/.test(word), `${id} word has markup chars: ${word}`);
    }
    const match = G.create({ theme: id, pool: theme.words, randomise: copy });
    assert.ok(G.valid(match, 2), `${id} failed state validation`);
    assert.equal(CodewordsThemes.of(id), theme);
  }

  // Every theme must satisfy engine theme-id validation and have distinct icons and palettes.
  const hex = /^#[0-9a-f]{6}$/i;
  const icons = new Set();
  const palettes = new Set();
  for (const id of CodewordsThemes.ids) {
    const t = CodewordsThemes.themes[id];
    assert.match(id, /^[a-z]{1,20}$/, `Invalid theme id ${id}`);
    assert.match(t.cloth, hex, `${id} cloth`);
    assert.match(t.strip, hex, `${id} strip`);
    assert.match(t.ink, hex, `${id} ink`);
    assert.equal(t.mat.length, 2, `${id} mat`);
    assert.match(t.mat[0], hex, `${id} mat[0]`);
    assert.match(t.mat[1], hex, `${id} mat[1]`);
    assert.equal(t.icons.length, 3, `${id} icons`);
    assert.ok(!icons.has(t.icon), `Duplicate theme icon ${t.icon} on ${id}`);
    icons.add(t.icon);
    const sig = `${t.cloth}|${t.strip}|${t.ink}`.toLowerCase();
    assert.ok(!palettes.has(sig), `Duplicate palette ${sig} on ${id}`);
    palettes.add(sig);
  }

  // Multi-word and hyphenated entries in new packs block partial clues properly.
  const scifiGame = G.create({
    theme: "scifi",
    pool: ["Black Hole", ...CodewordsThemes.themes.scifi.words.filter(w => w !== "Black Hole")],
    randomise: copy,
  });
  assert.equal(G.validateClue(scifiGame, "black", 2).ok, false);
  assert.equal(G.validateClue(scifiGame, "hole", 2).ok, false);

  const folkGame = G.create({
    theme: "folklore",
    pool: ["Will-o-Wisp", "Stone Circle", ...CodewordsThemes.themes.folklore.words.filter(w => w !== "Will-o-Wisp" && w !== "Stone Circle")],
    randomise: copy,
  });
  assert.equal(G.validateClue(folkGame, "wisp", 2).ok, false);
  assert.equal(G.validateClue(folkGame, "circle", 2).ok, false);

  const craftGame = G.create({
    theme: "crafts",
    pool: ["Stained Glass", ...CodewordsThemes.themes.crafts.words.filter(w => w !== "Stained Glass")],
    randomise: copy,
  });
  assert.equal(G.validateClue(craftGame, "glass", 2).ok, false);
  assert.equal(G.validateClue(craftGame, "studio", 2).ok, true);
});

test("optional word modes keep links together, rotate words and preserve Classic", () => {
  assert.deepEqual(G.create({ randomise: copy }).board, G.source.slice(0, 25));
  assert.equal(new Set(G.families.flat()).size, G.families.length * 5);
  for (const theme of ["easy", "normal", "hard"]) {
    assert.ok(!CodewordsThemes.ids.includes(theme));
    for (const teams of [1, 2]) {
      let previous = [];
      for (let i = 0; i < 30; i++) {
        const g = G.create({ theme, teams, starter: i % 2, previous });
        assert.ok(G.valid(JSON.parse(JSON.stringify(g)), teams));
        assert.ok(g.board.every(w => !previous.includes(w)));
        previous = g.board;
        if (theme === "hard") {
          assert.ok(g.board.every(w => G.hardWords.includes(w)));
          continue;
        }
        const counts = Array(teams).fill(0);
        for (const family of G.families) {
          const roles = g.key.filter((_, j) => family.includes(g.board[j]));
          if (roles.length < 2) continue;
          assert.equal(roles.length, theme === "easy" ? 3 : 2);
          assert.equal(new Set(roles).size, 1);
          counts[roles[0]]++;
        }
        assert.deepEqual(counts, Array(teams).fill(2));
      }
    }
  }
});

test("the big board deals 36 words with the same mix of cards, and plays by the same rules", () => {
  for (const teams of [2, 1]) for (const theme of ["classic", "easy", "normal", "hard", "celebrities"]) {
    const g = G.create({ teams, theme, size: 36, pool: CodewordsThemes.of(theme).words });
    assert.equal(g.board.length, 36);
    assert.ok(G.valid(g, teams), theme);
    assert.deepEqual(G.remaining(g), teams === 2 ? { 0: 13, 1: 12, neutral: 10, loss: 1 } : { 0: 13, 1: 0, neutral: 22, loss: 1 });
    const clue = G.apply(g, { type: "giveClue", word: "Zigzagging", number: G.UNLIMITED }).state;
    assert.equal(clue.guessesMax, 36);
    assert.ok(G.valid(clue, teams));
  }
  // Any other size is turned down, and the usual board is still 25.
  const g = G.create({ size: 30 });
  assert.equal(g.board.length, 25);
  assert.equal(G.valid({ ...g, board: [...g.board, "Extra"] }, 2), false);
});

test("a pack is used up before a name comes back", () => {
  for (const size of G.sizes) {
    const pool = CodewordsThemes.themes.celebrities.words, seen = [];
    let previous = [];
    for (let match = 0; match < Math.floor(pool.length / size); match++) {
      const { board } = G.create({ theme: "celebrities", pool, size, previous, seen });
      assert.ok(!board.some(w => seen.includes(w)), `repeat in match ${match + 1}`);
      seen.push(...board);
      previous = board;
    }
    // The next one takes what is left, then older names, and none from the match before.
    const { board } = G.create({ theme: "celebrities", pool, size, previous, seen });
    assert.ok(pool.filter(w => !seen.includes(w)).every(w => board.includes(w)));
    assert.ok(!board.some(w => previous.includes(w)));
  }
  // The linked modes still fill a board when nearly every word has been seen.
  for (const theme of ["easy", "normal"]) assert.ok(G.valid(G.create({ theme, size: 36, seen: G.families.flat() }), 2));
});

test("save validation rejects malformed clue text, team, history and log", () => {
  const g = G.create({ teams: 2, starter: 0, randomise: copy });
  const playing = G.apply(g, { type: "giveClue", word: "Zephyr", number: 2 }).state;
  assert.ok(G.valid(playing, 2));
  assert.equal(G.valid({ ...playing, clue: { ...playing.clue, word: "x".repeat(21) } }, 2), false);
  assert.equal(G.valid({ ...playing, clue: { ...playing.clue, word: "<b>" } }, 2), false);
  assert.equal(G.valid({ ...playing, clue: { ...playing.clue, team: 2 } }, 2), false);
  assert.equal(G.valid({ ...g, history: null }, 2), false);
  assert.equal(G.valid({ ...g, log: null }, 2), false);
  assert.equal(G.valid({ ...g, history: [{}] }, 2), false);
  assert.equal(G.valid({ ...g, log: [123] }, 2), false);
});
