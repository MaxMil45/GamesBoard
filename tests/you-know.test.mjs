import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/last-card/engine.js";
const K = GamesBoardKnow;
const seeded = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
const find = (color, face, skip = 0) => K.cards.filter(c => c.color === (color === null ? null : K.colors.indexOf(color)) && c.face === face)[skip].id;
// A match with chosen hands. Every other card goes to the deck.
function table(hands, top, extra = {}) {
  const g = K.create(hands.length, 0, seeded(3)), used = [...hands.flat(), top];
  return { ...g, hands, pile:[top], deck:K.pack(extra.rules).filter(id => !used.includes(id)), color:K.cards[top].color, dir:1, current:0, phase:"play",
    drawn:null, exposed:null, called:null, bluff:null, shown:null, result:null, ...extra };
}
const red = n => find("Red", n), blue = n => find("Blue", n), red7 = red(7);
const illegal = (g, action) => assert.throws(() => K.apply(g, action), RangeError);

test("The deck has the classic 108 cards", () => {
  const classic = K.pack().map(id => K.cards[id]);
  assert.equal(classic.length, 108);
  for (const color of [0,1,2,3]) {
    const own = classic.filter(c => c.color === color);
    assert.equal(own.length, 25);
    assert.equal(own.filter(c => c.face === 0).length, 1);
    for (const face of [1,9,"skip","reverse","draw2"]) assert.equal(own.filter(c => c.face === face).length, 2);
  }
  assert.deepEqual(["wild","wild4"].map(f => K.cards.filter(c => c.face === f).length), [4,4]);
});

test("Each player gets seven cards and the first card never is a Wild Draw Four", () => {
  for (let seed = 1; seed < 400; seed++) {
    const g = K.create(2 + seed % 5, 0, seeded(seed)), first = K.cards[K.top(g)].face;
    assert.ok(K.valid(g, g.hands.length));
    assert.notEqual(first, "wild4");
    const sizes = g.hands.map(h => h.length).sort();
    if (first === "draw2") assert.equal(sizes.at(-1), 9);
    else assert.ok(sizes.every(n => n === 7));
    if (first === "wild") assert.equal(g.phase, "color");
  }
});

test("A card must match the colour, the number or the symbol", () => {
  const g = table([[red(2), blue(7), blue(3), find(null, "wild")], [red(1)]], red7);
  assert.deepEqual(K.playable(g), [red(2), blue(7), find(null, "wild")]);
  illegal(g, { type:"play", card:blue(3) });
  illegal(g, { type:"play", card:find(null, "wild") });
  const next = K.apply(g, { type:"play", card:find(null, "wild"), color:2 });
  assert.deepEqual([next.color, next.current], [2, 1]);
});

test("Skip, reverse and draw two work, and a reverse skips with two players", () => {
  const spare = [blue(1), blue(2)], three = card => table([[card, ...spare], [blue(3), blue(4)], [blue(5), blue(6)]], red7);
  assert.equal(K.apply(three(find("Red", "skip")), { type:"play", card:find("Red", "skip") }).current, 2);
  const back = K.apply(three(find("Red", "reverse")), { type:"play", card:find("Red", "reverse") });
  assert.deepEqual([back.current, back.dir], [2, -1]);
  const two = K.apply(three(find("Red", "draw2")), { type:"play", card:find("Red", "draw2") });
  assert.deepEqual([two.current, two.hands[1].length], [2, 4]);
  const pair = table([[find("Red", "reverse"), ...spare], [blue(3), blue(4)]], red7);
  assert.equal(K.apply(pair, { type:"play", card:find("Red", "reverse") }).current, 0);
});

test("After drawing, only the drawn card may be played", () => {
  const g = table([[blue(1), red(2)], [blue(3), blue(4)]], red7);
  g.deck.push(...g.deck.splice(g.deck.indexOf(red(5)), 1));
  const drew = K.apply(g, { type:"draw" });
  assert.deepEqual([drew.phase, drew.drawn, drew.current], ["drawn", red(5), 0]);
  illegal(drew, { type:"play", card:red(2) });
  illegal(drew, { type:"draw" });
  assert.equal(K.apply(drew, { type:"keep" }).current, 1);
  assert.equal(K.apply(drew, { type:"play", card:red(5) }).current, 1);
  g.deck.push(...g.deck.splice(g.deck.indexOf(find("Green", 4)), 1));
  assert.equal(K.apply(g, { type:"draw" }).current, 1);
});

test("Forgetting to call can be caught until the next player begins", () => {
  const g = table([[red(2), blue(1)], [red(3), blue(3), blue(4)], [red(4), blue(5), blue(6)]], red7);
  const quiet = K.apply(g, { type:"play", card:red(2) });
  assert.equal(quiet.exposed, 0);
  illegal(quiet, { type:"catch", seat:0 });
  const caught = K.apply(quiet, { type:"catch", seat:2 });
  assert.deepEqual([caught.hands[0].length, caught.exposed, caught.current], [3, null, 1]);
  assert.equal(caught.tick, quiet.tick);
  illegal(caught, { type:"catch", seat:1 });
  illegal(K.apply(quiet, { type:"call", seat:0 }), { type:"catch", seat:2 });
  illegal(K.apply(quiet, { type:"play", card:red(3) }), { type:"catch", seat:2 });
  const early = K.apply(K.apply(g, { type:"call", seat:0 }), { type:"play", card:red(2) });
  assert.equal(early.exposed, null);
  illegal(g, { type:"call", seat:1 });
});

test("A Wild Draw Four can be challenged", () => {
  const four = find(null, "wild4"), play = { type:"play", card:four, color:3 };
  const bluff = K.apply(table([[four, red(2), blue(1)], [blue(3), blue(4)], [blue(5)]], red7), play);
  assert.deepEqual([bluff.phase, bluff.current], ["challenge", 1]);
  const won = K.apply(bluff, { type:"challenge" });
  assert.deepEqual([won.hands.map(h => h.length), won.current], [[6,2,1], 1]);
  assert.deepEqual([won.shown.to, won.shown.cards.length], [1, 2]);
  const honest = K.apply(table([[four, blue(2), blue(1)], [blue(3), blue(4)], [blue(5)]], red7), play);
  const lost = K.apply(honest, { type:"challenge" });
  assert.deepEqual([lost.hands.map(h => h.length), lost.current], [[2,8,1], 2]);
  const took = K.apply(bluff, { type:"accept" });
  assert.deepEqual([took.hands.map(h => h.length), took.current, took.shown], [[2,6,1], 2, null]);
});

test("Going out scores what everyone else holds, and the last Draw Two still counts", () => {
  const two = find("Red", "draw2"), g = table([[two], [blue(9)], [find(null, "wild"), find("Blue", "skip")]], red7);
  g.deck.push(...[blue(1), blue(2)].map(id => g.deck.splice(g.deck.indexOf(id), 1)[0]));
  const done = K.apply(g, { type:"play", card:two });
  assert.deepEqual([done.phase, done.result.winner, done.result.points], ["over", 0, 9 + 1 + 2 + 50 + 20]);
  const longer = K.apply({ ...g, target:500 }, { type:"play", card:two });
  assert.equal(longer.phase, "round");
  const next = K.apply(longer, { type:"next" });
  assert.deepEqual([next.round, next.scores[0], next.dealer], [2, 82, (g.dealer + 1) % 3]);
  assert.ok(K.valid(next, 3));
});

test("A last Wild Draw Four can still be doubted", () => {
  const four = find(null, "wild4"), g = K.apply(table([[four], [blue(9), blue(8)]], red7), { type:"play", card:four, color:1 });
  assert.equal(g.phase, "challenge");
  assert.equal(K.apply(g, { type:"accept" }).phase, "over");
});

test("The pile is shuffled back when the deck runs out", () => {
  const g = table([[blue(1), blue(2)], [blue(3), blue(4)]], red7);
  g.pile = [...g.deck, red7];
  g.deck = [];
  const next = K.apply(g, { type:"draw" }, seeded(5));
  assert.deepEqual([next.pile, next.deck.length, next.hands[0].length], [[red7], 102, 3]);
  assert.ok(K.valid(next, 2));
});

test("Computers finish whole matches legally, and stronger levels win more", () => {
  const wins = [0,0];
  for (let seed = 1; seed <= 300; seed++) {
    const random = seeded(seed * 7919), players = seed % 2 ? 2 : 4;
    let g = K.create(players, seed % 3 ? 0 : 200, random), steps = 0;
    while (g.phase !== "over") {
      const level = g.current % 2 ? 0 : 2;
      g = K.apply(g, K.ai(g, level, random), random);
      if (g.exposed !== null && random() < .5) g = K.apply(g, { type:"catch", seat:K.after(g, g.exposed) }, random);
      assert.ok(K.valid(g, players));
      assert.ok(++steps < 5000);
    }
    wins[g.result.winner % 2]++;
  }
  assert.ok(wins[0] > wins[1] * 1.15, wins.join());
});

const house = (hands, top, rules, extra = {}) => table(hands, top, { rules:{ ...K.RULES, ...rules }, pending:0, ...extra });
const size = g => g.hands.map(h => h.length);

test("House rules are off unless chosen, and set the size of the first hand", () => {
  assert.deepEqual(K.create(3, 0, seeded(1)).rules, K.RULES);
  const g = K.create(3, 0, seeded(1), { hand:10, stack:true, nonsense:true });
  assert.ok(Math.min(...size(g)) === 10 && g.rules.stack && !("nonsense" in g.rules));
  assert.ok(K.valid(g, 3));
  assert.throws(() => K.create(3, 0, seeded(1), { hand:30 }), RangeError);
});

test("Stacked draw cards add up until somebody cannot answer", () => {
  const two = find("Red", "draw2"), other = find("Blue", "draw2"), four = find(null, "wild4");
  let g = house([[two, blue(1)], [other, blue(2)], [four, blue(3)]], red7, { stack:true });
  g = K.apply(g, { type:"play", card:two });
  assert.deepEqual([g.phase, g.pending, g.current, size(g)[1]], ["stack", 2, 1, 2]);
  assert.deepEqual(K.playable(g), [other]);
  g = K.apply(g, { type:"play", card:other });
  g = K.apply(g, { type:"play", card:four, color:1 });
  assert.deepEqual([g.phase, g.pending, g.current], ["stack", 8, 0]);
  assert.ok(K.valid(g, 3));
  g = K.apply(g, { type:"draw" });
  assert.deepEqual([g.phase, g.pending, g.current, size(g)[0]], ["play", 0, 1, 9]);
});

test("A seven swaps hands and a zero passes them all on", () => {
  const zero = find("Red", 0);
  const g = house([[red7, blue(1), blue(2), blue(3)], [blue(4)], [blue(5), blue(6)]], red(1), { sevenZero:true });
  illegal(g, { type:"play", card:red7 });
  illegal(g, { type:"play", card:red7, swap:0 });
  const swapped = K.apply(g, { type:"play", card:red7, swap:1 });
  assert.deepEqual([size(swapped), swapped.exposed, swapped.current], [[1, 3, 2], null, 1]);
  const turned = K.apply(house([[zero, blue(1)], [blue(2), blue(3)], [blue(4), blue(5), blue(6)]], red7, { sevenZero:true }), { type:"play", card:zero });
  assert.deepEqual(size(turned), [3, 1, 2]);
});

test("Draw until playable, and force play", () => {
  const deck = [red(5), blue(8), blue(9)];
  const g = house([[blue(1)], [blue(3)]], red7, { drawMatch:true, force:true }, { deck });
  const drawn = K.apply(g, { type:"draw" });
  assert.deepEqual([drawn.phase, drawn.drawn, drawn.event.count], ["drawn", red(5), 3]);
  illegal(drawn, { type:"keep" });
});

test("The exact twin of the top card can jump in", () => {
  const twin = find("Red", 7, 1);
  const g = house([[blue(1), blue(2)], [blue(3), blue(4)], [twin, blue(5)]], red7, { jumpIn:true });
  assert.deepEqual([K.jumps(g, 2), K.jumps(g, 1)], [[twin], []]);
  const next = K.apply(g, { type:"jump", seat:2, card:twin });
  assert.deepEqual([next.current, next.event.jump, size(next)[2]], [0, true, 1]);
  illegal({ ...g, rules:{ ...K.RULES } }, { type:"jump", seat:2, card:twin });
});

test("Computers finish matches under every house rule", () => {
  for (let seed = 1; seed < 40; seed++) {
    const random = seeded(seed), players = 2 + seed % 5;
    let g = K.create(players, 0, random, { stack:true, sevenZero:true, drawMatch:true, force:true, jumpIn:true, same:seed % 2 === 0, hand:[5,7,10][seed % 3] });
    for (let step = 0; g.phase !== "over"; step++) {
      assert.ok(step < 4000, "seed " + seed + " never ended");
      g = K.apply(g, K.ai(g, seed % 3, random), random);
      assert.ok(K.valid(g, players), "seed " + seed + " broke at step " + step);
    }
  }
});

test("Same numbers go down together when that house rule is on", () => {
  const same = { rules:{ ...K.RULES, same:true } }, green7 = find("Green", 7);
  const hands = () => [[red(4), blue(4), find("Red", 4, 1), blue(1), blue(2)], [blue(3), blue(5)]];
  const g = table(hands(), red7, same);
  assert.deepEqual([...K.mates(g, red(4))].sort(), [blue(4), find("Red", 4, 1)].sort());
  const next = K.apply(g, { type:"play", card:red(4), also:[find("Red", 4, 1), blue(4)] });
  assert.deepEqual([next.hands[0].length, K.top(next), next.color, next.current, next.event.also], [2, blue(4), 1, 1, 2].map((v, i) => i === 2 ? K.cards[blue(4)].color : v));
  // Off by default, and never for another number, the same card twice or a card not held.
  illegal(table(hands(), red7), { type:"play", card:red(4), also:[blue(4)] });
  for (const also of [[blue(1)], [red(4)], [blue(4), blue(4)], [green7]]) illegal(g, { type:"play", card:red(4), also });
  // The first card still has to match.
  illegal(table([[blue(4), red(4), blue(1)], [blue(3), blue(5)]], red7, same), { type:"play", card:blue(4), also:[red(4)] });
  // The whole hand can go at once.
  const out = K.apply(table([[red(4), blue(4)], [blue(3), blue(5)]], red7, same), { type:"play", card:red(4), also:[blue(4)] });
  assert.equal(out.hands[0].length, 0);
  assert.notEqual(out.phase, "play");
  // Nobody could call in time when several cards go at once, so nobody is caught.
  const last = K.apply(table([[red(4), blue(4), blue(1)], [blue(3), blue(5)]], red7, same), { type:"play", card:red(4), also:[blue(4)] });
  assert.deepEqual([last.hands[0].length, last.exposed], [1, null]);
});

test("2-player reverse records skipped target, catch bumps eventTick without changing tick, and swap/draw metadata are explicit", () => {
  const spare = [blue(1), blue(2)];
  // 2-player reverse acts as a skip and sets event.hit to the skipped opponent
  const pair = table([[find("Red", "reverse"), ...spare], [blue(3), blue(4)]], red7);
  const rev2 = K.apply(pair, { type:"play", card:find("Red", "reverse") });
  assert.equal(rev2.current, 0);
  assert.equal(rev2.event.hit, 1);

  // 3-player reverse does not skip anyone (event.hit stays undefined)
  const trio = table([[find("Red", "reverse"), ...spare], [blue(3), blue(4)], [blue(5), blue(6)]], red7);
  const rev3 = K.apply(trio, { type:"play", card:find("Red", "reverse") });
  assert.equal(rev3.event.hit, undefined);

  // Catch increments eventTick and records hit while leaving turn tick intact
  const q = K.apply(table([[red(2), blue(1)], [red(3), blue(3), blue(4)], [red(4), blue(5), blue(6)]], red7), { type:"play", card:red(2) });
  const caught = K.apply(q, { type:"catch", seat:2 });
  assert.equal(caught.tick, q.tick);
  assert.ok(caught.eventTick > q.eventTick);
  assert.equal(caught.event.hit, 0);
  assert.equal(caught.event.count, 2);

  // 3-player 7-swap records only the two involved seats; drawMatch records draw without hit
  const sw = K.apply(house([[red7, blue(1), blue(2)], [blue(3), blue(4)], [blue(5), blue(6)]], red(1), { sevenZero:true }), { type:"play", card:red7, swap:1 });
  assert.deepEqual([sw.event.seat, sw.event.swap, sw.event.hit], [0, 1, undefined]);
  const dm = K.apply(house([[blue(1)], [blue(3)]], red7, { drawMatch:true }, { deck:[red(5), blue(8), blue(9)] }), { type:"draw" });
  assert.deepEqual([dm.event.type, dm.event.count, dm.event.hit], ["draw", 3, undefined]);

  // Failed Wild Draw Four challenge still records g.shown for the challenger even after turn advances
  const four = find(null, "wild4");
  const honest = K.apply(table([[four, blue(2), blue(1)], [blue(3), blue(4)], [blue(5)]], red7), { type:"play", card:four, color:3 });
  const lost = K.apply(honest, { type:"challenge" });
  assert.equal(lost.current, 2);
  assert.deepEqual(lost.shown, { to:1, from:0, cards:[blue(2), blue(1)] });
});

// The Mischief Pack: 16 extra cards, only with the house rule.
const mischief = { rules:{ ...K.RULES, mischief:true } };
const extra = (color, face) => find(color, face);

test("The Mischief Pack adds 16 cards and never starts a round", () => {
  assert.equal(K.pack().length, 108);
  assert.equal(K.pack(mischief.rules).length, 124);
  for (let seed = 1; seed < 80; seed++) {
    const g = K.create(3, 0, seeded(seed), { mischief:true });
    assert.ok(K.top(g) < 108);
    assert.ok(K.valid(g, 3));
    assert.equal([...g.hands.flat(), ...g.deck, ...g.pile].length, 124);
  }
  // A match saved before the pack existed still loads, and Mischief cards are refused without the rule.
  const old = K.create(2, 0, seeded(1));
  delete old.rules.mischief;
  assert.ok(K.valid(old, 2));
  old.deck[0] = 110;
  assert.ok(!K.valid(old, 2));
  for (const face of Object.keys(K.about)) assert.ok(K.cards.some(c => c.face === face) && K.label(K.cards.find(c => c.face === face).id));
});

test("Clear Out sweeps a colour, can win the round and leaves nobody to catch", () => {
  const card = extra("Red", "clear");
  let g = K.apply(table([[card, red(2), red(5), blue(3), blue(4)], [blue(1), blue(6)]], red(9), mischief), { type:"play", card });
  assert.deepEqual(g.hands[0], [blue(3), blue(4)]);
  assert.deepEqual(g.pile, [red(9), red(2), red(5), card]);
  assert.deepEqual([g.event.swept, g.current], [2, 1]);
  assert.ok(K.valid(g, 2));
  g = K.apply(table([[card, red(2), blue(3)], [blue(1)]], red(9), mischief), { type:"play", card });
  assert.equal(g.exposed, null);
  g = K.apply(table([[card, blue(3)], [blue(1)]], red(9), mischief), { type:"play", card });
  assert.equal(g.exposed, 0);
  g = K.apply(table([[card, red(2), red(5)], [blue(6)]], red(9), mischief), { type:"play", card });
  assert.deepEqual([g.phase, g.result.winner, g.result.points], ["over", 0, 6]);
});

test("Encore gives another turn", () => {
  const card = extra("Red", "encore");
  for (const players of [2, 3]) {
    const g = K.apply(table([[card, red(2), blue(3)], ...Array.from({ length:players - 1 }, (_, i) => [blue(5 + i)])], red(9), mischief), { type:"play", card });
    assert.deepEqual([g.current, g.phase], [0, "play"]);
    assert.ok(K.valid(g, players));
  }
});

test("Hot Potato hands on a chosen card, but never the last one", () => {
  const card = extra("Red", "potato"), start = table([[card, red(2), blue(3)], [blue(1)], [blue(6)]], red(9), { ...mischief, dir:-1 });
  illegal(start, { type:"play", card });
  illegal(start, { type:"play", card, pass:card });
  illegal(start, { type:"play", card, pass:blue(1) });
  const g = K.apply(start, { type:"play", card, pass:blue(3) });
  assert.deepEqual([g.hands[0], g.hands[2], g.current, g.event.to, g.exposed], [[red(2)], [blue(6), blue(3)], 2, 2, null]);
  assert.ok(K.valid(g, 3));
  const last = K.apply(table([[card, blue(3)], [blue(1)]], red(9), mischief), { type:"play", card });
  assert.deepEqual([last.hands[0], last.exposed], [[blue(3)], 0]);
});

test("Wild Storm, Wild Trade and Wild Whirl reach every hand", () => {
  const hands = card => [[card, red(2), blue(3)], [blue(1)], [blue(6), blue(7), blue(8), blue(9)]];
  let card = extra(null, "storm"), g = K.apply(table(hands(card), red(9), mischief), { type:"play", card, color:3 });
  assert.deepEqual([g.hands.map(h => h.length), g.event.storm, g.color, g.current], [[2, 2, 5], [0, 1, 1], 3, 1]);
  card = extra(null, "trade");
  illegal(table(hands(card), red(9), mischief), { type:"play", card, color:3 });
  illegal(table(hands(card), red(9), mischief), { type:"play", card, color:3, swap:0 });
  g = K.apply(table(hands(card), red(9), mischief), { type:"play", card, color:1, swap:1 });
  assert.deepEqual([g.hands[0], g.hands[1], g.color, g.exposed], [[blue(1)], [red(2), blue(3)], 1, null]);
  // As a last card it simply wins.
  assert.equal(K.apply(table([[card], [blue(1)]], red(9), mischief), { type:"play", card, color:1 }).result.winner, 0);
  card = extra(null, "whirl");
  g = K.apply(table(hands(card), red(9), mischief), { type:"play", card, color:2 }, seeded(4));
  assert.deepEqual(g.hands.map(h => h.length), [2, 3, 2]);
  assert.deepEqual(g.hands.flat().sort(), hands(card).flat().filter(id => id !== card).sort());
  assert.ok(K.valid(g, 3));
});

test("Computers finish Mischief rounds under every mix of rules", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 90; seed++) {
    const random = seeded(seed), players = 2 + seed % 5, on = bit => Boolean(seed >> bit & 1);
    let g = K.create(players, 0, random, { mischief:true, stack:on(0), sevenZero:on(1), drawMatch:on(2), force:on(3), jumpIn:on(4) }), steps = 0;
    while (g.phase !== "over" && steps++ < 3000) {
      g = K.apply(g, K.ai(g, seed % 3, random), random);
      if (g.event.type === "play") seen.add(K.cards[g.event.card].face);
      assert.ok(K.valid(g, players), "seed " + seed + " " + JSON.stringify(g.event));
    }
    assert.equal(g.phase, "over", "seed " + seed);
  }
  for (const face of new Set(K.cards.filter(c => c.pack === "mischief").map(c => c.face))) assert.ok(seen.has(face), face);
});
test("Hand hints follow the active colour, symbol and draw rule", () => {
  const g = table([[red(1),blue(7)],[red(3)]],red7);
  assert.equal(K.matchHint(g,K.playable(g).length),"Match red or 7 · 2 playable");
  g.pile = [red("skip")];
  assert.equal(K.matchHint(g,K.playable(g).length),"Match red or Skip · 1 playable");
  g.pile = [find(null,"wild")];
  g.color = 3;
  assert.equal(K.matchHint(g,K.playable(g).length),"Match blue · 1 playable");
  g.color = 2;
  assert.equal(K.matchHint(g,K.playable(g).length),"No match. Draw a card.");
  g.rules = {...K.RULES,drawMatch:true};
  assert.equal(K.matchHint(g,0),"No match. Draw until you can play.");
});

// The Carnival Pack: 8 extra cards with their own house rule, after the Mischief ids.
const carnival = { rules:{ ...K.RULES, carnival:true } };

test("The Carnival Pack stands alone or with Mischief, and old ids and saves still work", () => {
  assert.deepEqual(K.pack(), Array.from({ length:108 }, (_, id) => id));
  assert.deepEqual(K.pack({ mischief:true }), Array.from({ length:124 }, (_, id) => id));
  assert.deepEqual(K.pack(carnival.rules), [...K.pack(), 124, 125, 126, 127, 128, 129, 130, 131]);
  assert.equal(K.pack({ mischief:true, carnival:true }).length, 132);
  for (let seed = 1; seed < 80; seed++) {
    const g = K.create(3, 0, seeded(seed), { carnival:true });
    assert.ok(K.top(g) < 108);
    assert.ok(K.valid(JSON.parse(JSON.stringify(g)), 3));
  }
  const old = K.create(2, 0, seeded(1), { mischief:true });
  delete old.rules.carnival;
  assert.ok(K.valid(old, 2));
  // A Carnival card cannot stand in for one of the match's own.
  old.deck[0] = 124;
  assert.ok(!K.valid(old, 2));
});

test("Spotlight makes the rival with the fewest cards draw two", () => {
  const card = find("Red", "spotlight"), hands = () => [[card, red(2), blue(3)], [blue(1), blue(2), blue(4)], [blue(6)], [blue(7)]];
  const g = K.apply(table(hands(), red(9), carnival), { type:"play", card });
  assert.deepEqual([size(g), g.event.hit, g.event.count, g.current], [[2, 3, 3, 1], 2, 2, 1]);
  assert.equal(K.apply(table(hands(), red(9), { ...carnival, dir:-1 }), { type:"play", card }).event.hit, 3);
  assert.ok(K.valid(g, 4));
});

test("Wild Gust blows one card from every hand to the next, but not after a last card", () => {
  const card = find(null, "gust"), hands = [[card, red(2), blue(3)], [blue(1)], [blue(6), blue(7)]];
  for (const dir of [1, -1]) {
    const g = K.apply(table(structuredClone(hands), red(9), { ...carnival, dir }), { type:"play", card, color:2 }, seeded(4));
    assert.deepEqual([size(g), g.color, g.current], [[2, 1, 2], 2, dir === 1 ? 1 : 2]);
    g.event.gust.forEach((id, to) => {
      assert.ok(g.hands[to].includes(id));
      assert.ok(hands[(to - dir + 3) % 3].includes(id));
    });
    assert.ok(K.valid(g, 3));
  }
  const last = K.apply(table([[card], [blue(1)]], red(9), carnival), { type:"play", card, color:1 });
  assert.deepEqual([last.result.winner, last.event.gust], [0, undefined]);
});

test("Computers finish Carnival rounds under every mix of rules", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 90; seed++) {
    const random = seeded(seed), players = 2 + seed % 5, on = bit => Boolean(seed >> bit & 1);
    let g = K.create(players, 0, random, { carnival:true, stack:on(0), sevenZero:on(1), drawMatch:on(2), force:on(3), jumpIn:on(4), mischief:on(5) }), steps = 0;
    while (g.phase !== "over" && steps++ < 3000) {
      g = K.apply(g, K.ai(g, seed % 3, random), random);
      if (g.event.type === "play") seen.add(K.cards[g.event.card].face);
      assert.ok(K.valid(g, players), "seed " + seed + " " + JSON.stringify(g.event));
    }
    assert.equal(g.phase, "over", "seed " + seed);
  }
  assert.ok(seen.has("spotlight") && seen.has("gust"));
});
