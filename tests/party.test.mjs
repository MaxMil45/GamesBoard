import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import '../src/games/bright-sparks/engine.js';

const {GamesBoardQuiz: quiz} = globalThis;
const copy = array => [...array];

function loadParty(now = () => Date.now()) {
  const store = new Map();
  const localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const DateProxy = Object.assign(function (...args) { return new Date(...args); }, { now });
  const context = { localStorage, Date: DateProxy, Object, Number, Array, Set, JSON, Math };
  vm.runInNewContext(readFileSync(new URL('../src/core/party.js', import.meta.url), 'utf8') + '\nglobalThis.GamesBoardParty = GamesBoardParty;', context);
  return { party: context.GamesBoardParty, store, localStorage };
}

test('Every included quiz question has four distinct choices and an explanation', () => {
  assert.ok(quiz.bank.length >= 66);
  assert.deepEqual(quiz.validate(quiz.bank),quiz.bank);
  assert.ok(quiz.bank.every(q => quiz.hints.get(q)?.length > 10));
});

test('Question packs reject duplicates, markup, missing answers and repeated options', () => {
  const good = 'Food|What fruit?|Pear|Nut|Bean|Pea';
  assert.deepEqual(quiz.validate([good,good.toLowerCase(),good.replace('Pear','PEA'),
    good.replace('Nut',''),good.replace('Pear','<img>'),null,'A|B|C|D|E',quiz.bank[0]],quiz.bank),[good]);
});

test('Quiz exhausts unseen questions before recycling and awards final wagers once', () => {
  const deck = quiz.deck(quiz.bank,quiz.bank.slice(3),20,copy);
  assert.equal(new Set(deck).size,20);
  assert.equal(deck.pop(),quiz.bank[0]);
  assert.equal(deck.pop(),quiz.bank[1]);
  assert.equal(deck.pop(),quiz.bank[2]);
  assert.deepEqual([quiz.award(true,false),quiz.award(false,false),quiz.award(true,true),quiz.award(false,true)],[1,0,3,-1]);
});
test('Quiz groups difficulty by round and favours least recent repeats', () => {
  const rounds = quiz.rounds(quiz.bank,[],4,copy).reverse();
  for (let i=4; i<rounds.length; i+=4) {
    assert.ok(Math.max(...rounds.slice(i-4,i).map(quiz.level)) <= Math.min(...rounds.slice(i,i+4).map(quiz.level)));
  }
  assert.equal(quiz.deck(quiz.bank,quiz.bank,20,copy).pop(),quiz.bank.at(-1));
});

test('Every narrator line and every guide has its recording, with none left over', async () => {
  await import('../src/core/voice.js');
  const { story, guides } = globalThis.GamesBoardVoice, { party } = loadParty();
  assert.deepEqual(Object.keys(guides).sort(), Object.keys(party.rules).sort());
  const wanted = [...Object.entries(story).flatMap(([name, count]) => Array.from({ length:count }, (_, i) => name + '-' + (i + 1) + '.mp3')),
    ...Object.values(guides).map(name => 'rules-' + name + '.mp3')];
  assert.deepEqual(readdirSync(new URL('../src/voice/', import.meta.url)).sort(), wanted.sort());
});

test('GamesBoardParty covers how-to-play rules for all 9 games', () => {
  const { party } = loadParty();
  const expected = [
    'Codewords', 'Trivial Chase', 'Oligopoly', 'The Road of Life',
    'Risky Isles', 'Guess Which', 'Battlefleet', 'You Know', 'Mafia',
  ];
  assert.deepEqual(Object.keys(party.rules).sort(), [...expected].sort());
  for (const name of expected) {
    assert.ok(Array.isArray(party.rules[name]) && party.rules[name].length >= 4);
    for (const [term, text] of party.rules[name]) {
      assert.ok(typeof term === 'string' && term.length > 0);
      assert.ok(typeof text === 'string' && text.length > 5);
    }
  }
});

test('GamesBoardParty tally tracks streaks, deduplicates winners, sorts standings and resets', () => {
  let clock = 1_700_000_000_000;
  const { party } = loadParty(() => clock);
  assert.equal(party.night().games, 0);

  // Duplicate winner name in a single game only awards 1 win and still counts as a sole winner.
  let n = party.tally(['Ana', 'Ana'], ['Ana', 'Ben']);
  assert.equal(n.games, 1);
  assert.equal(n.wins.Ana, 1);
  assert.equal(n.wins.Ben, 0);
  assert.equal(n.last, 'Ana');
  assert.equal(n.run, 1);

  n = party.tally(['Ana'], ['Ana', 'Ben']);
  assert.equal(n.run, 2);
  assert.deepEqual(party.standing(n), [['Ana', 2], ['Ben', 0]]);

  // Tied win breaks the streak and increments both winners once.
  n = party.tally(['Ana', 'Ben'], ['Ana', 'Ben']);
  assert.equal(n.run, 0);
  assert.equal(n.last, '');
  assert.deepEqual(party.standing(n), [['Ana', 3], ['Ben', 1]]);

  // Reset clears the evening scoreboard.
  const cleared = party.resetNight();
  assert.equal(cleared.games, 0);
  assert.deepEqual(party.standing(cleared), []);
});

test('GamesBoardParty handles prototype-colliding names safely', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  const tricky = ['toString', 'constructor', 'valueOf', 'hasOwnProperty'];
  const n = party.tally(['toString', 'constructor'], tricky);
  assert.equal(Object.getPrototypeOf(n.wins), null);
  assert.equal(n.wins.toString, 1);
  assert.equal(n.wins.constructor, 1);
  assert.equal(n.wins.valueOf, 0);
  assert.equal(n.wins.hasOwnProperty, 0);
  // Reload from storage and tally again.
  const n2 = party.tally(['toString'], tricky);
  assert.equal(n2.wins.toString, 2);
  assert.equal(n2.wins.constructor, 1);
});

test('GamesBoardParty rolls over after 6 hours and recovers from corrupted storage', () => {
  let clock = 1_700_000_000_000;
  const { party, localStorage } = loadParty(() => clock);
  party.tally(['Ana'], ['Ana', 'Ben']);
  clock += 5 * 3600 * 1000;
  assert.equal(party.night().games, 1);
  clock += 2 * 3600 * 1000;
  assert.equal(party.night().games, 0);

  // Corrupted or hostile storage payloads are rejected cleanly.
  for (const bad of ['{bad json', 'null', '[]', '{"at":1700000000000,"games":1,"wins":[1,2]}', '{"at":1700000000000,"games":-1,"wins":{}}']) {
    localStorage.setItem('gamesboard:night', bad);
    const recovered = party.night();
    assert.equal(recovered.games, 0);
    assert.deepEqual(party.standing(recovered), []);
  }
});
