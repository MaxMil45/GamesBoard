import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function loadParty(now = () => Date.now()) {
  const store = new Map();
  const localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const DateProxy = Object.assign(function (...args) { return new Date(...args); }, { now });
  const context = { localStorage, Date: DateProxy, Object, Number, Array, Set, Map, JSON, Math };
  vm.runInNewContext(readFileSync(new URL('../src/core/party.js', import.meta.url), 'utf8') + '\nglobalThis.GamesBoardParty = GamesBoardParty;', context);
  const plain = value => JSON.parse(JSON.stringify(value));
  const raw = context.GamesBoardParty;
  return {
    party: { ...raw, night: () => plain(raw.night()), awards: n => plain(raw.awards(n)) },
    localStorage,
  };
}

test('awards returns nothing with no data or a single solo game', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  const empty = party.awards();
  assert.equal(empty.items.length, 0);
  assert.equal(empty.games, 0);

  party.tally(['You'], ['You', 'Computer'], { game: 6, title: 'Battlefleet', bots: ['Computer'] });
  const soloOne = party.awards();
  assert.equal(soloOne.games, 1);
  assert.equal(soloOne.players, 1);
  assert.equal(soloOne.items.length, 0);
});

test('awards returns at most one award after a single multiplayer game', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  party.tally(['Ana'], ['Ana', 'Ben'], {
    game: 1,
    title: 'Trivial Chase',
    close: { winners: ['Ana'], runnerUp: ['Ben'], ratio: 1 / 6, detail: '1 gem' },
  });
  const res = party.awards();
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].id, 'close');
  assert.deepEqual(res.items[0].winners, ['Ana']);
});

test('solo multi-game night only gives gentle non-competitive awards', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  party.tally(['You'], ['You', 'Computer'], { game: 6, title: 'Battlefleet', bots: ['Computer'] });
  party.tally(['You'], ['You', 'Computer'], { game: 5, title: 'Guess Which', bots: ['Computer'] });
  const res = party.awards();
  assert.ok(res.items.length >= 1 && res.items.length <= 2);
  assert.ok(res.items.every(a => ['streak', 'variety', 'regular'].includes(a.id)));
  assert.ok(res.items.every(a => !a.winners.includes('Computer')));
});

test('multi-game night spreads awards across players and cites real facts', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  // Ana wins 2 games, Ben wins a close Oligopoly, Cy bounces back after 2 winless games.
  party.tally(['Ana'], ['Ana', 'Ben', 'Cy'], { game: 1, title: 'Trivial Chase' });
  party.tally(['Ana'], ['Ana', 'Ben', 'Cy'], { game: 0, title: 'Codewords' });
  party.tally(['Ben'], ['Ana', 'Ben', 'Cy'], {
    game: 2,
    title: 'Oligopoly',
    close: { winners: ['Ben'], runnerUp: ['Cy'], ratio: 0.06, detail: '£120' },
  });
  party.tally(['Cy'], ['Ana', 'Ben', 'Cy'], { game: 7, title: 'You Know' });

  const res = party.awards();
  assert.ok(res.items.length >= 3 && res.items.length <= 5);
  const winners = new Set(res.items.flatMap(a => a.winners));
  assert.ok(winners.has('Ana'));
  assert.ok(winners.has('Ben'));
  assert.ok(winners.has('Cy'));
  const champ = res.items.find(a => a.id === 'champion');
  assert.deepEqual(champ.winners, ['Ana']);
  const close = res.items.find(a => a.id === 'close');
  assert.equal(close.winners[0], 'Ben');
  assert.match(close.line, /Oligopoly/);
  assert.match(close.line, /£120/);
  const comeback = res.items.find(a => a.id === 'comeback');
  assert.deepEqual(comeback.winners, ['Cy']);
  assert.match(comeback.line, /3 winless games/);
});

test('ties are handled fairly for champions and streaks', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  party.tally(['Ana'], ['Ana', 'Ben'], { game: 0, title: 'Codewords' });
  party.tally(['Ana'], ['Ana', 'Ben'], { game: 1, title: 'Trivial Chase' });
  party.tally(['Ben'], ['Ana', 'Ben'], { game: 7, title: 'You Know' });
  party.tally(['Ben'], ['Ana', 'Ben'], { game: 4, title: 'Risky Isles' });

  const res = party.awards();
  const champ = res.items.find(a => a.id === 'champion');
  assert.equal(champ.title, 'Co-Champions');
  assert.deepEqual(champ.winners, ['Ana', 'Ben']);
  const streak = res.items.find(a => a.id === 'streak');
  assert.deepEqual(streak.winners, ['Ana', 'Ben']);
});

test('covered seats earn no awards beyond their scoreboard total', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  party.tally(['Ana'], ['Ana', 'Ben'], { game: 2, title: 'Oligopoly', covered: ['Ana'] });
  party.tally(['Ana'], ['Ana', 'Ben'], {
    game: 7,
    title: 'You Know',
    covered: ['Ana'],
    close: { winners: ['Ana'], runnerUp: ['Ben'], ratio: 0.05, detail: '5 points' },
  });
  party.tally(['Ben'], ['Ana', 'Ben'], { game: 4, title: 'Risky Isles' });
  party.tally(['Ben'], ['Ana', 'Ben'], { game: 3, title: 'The Road of Life' });

  const res = party.awards();
  const champ = res.items.find(a => a.id === 'champion');
  assert.deepEqual(champ.winners, ['Ana', 'Ben']); // level on the scoreboard
  // Ana's covered close win must not earn Nerve of Steel.
  assert.equal(res.items.find(a => a.id === 'close'), undefined);
  assert.deepEqual(res.items.find(a => a.id === 'streak').winners, ['Ben']);
});

test('old saves without log load cleanly and never invent log-only awards', () => {
  const now = 1_700_000_000_000;
  const { party, localStorage } = loadParty(() => now);
  localStorage.setItem('gamesboard:night', JSON.stringify({
    at: now,
    games: 4,
    wins: { Ana: 2, Ben: 1, Cy: 1, Computer: 3 },
    last: 'Ana',
    run: 2,
  }));
  const loaded = party.night();
  assert.equal(loaded.games, 4);
  assert.deepEqual(loaded.log, []);

  const res = party.awards(loaded);
  assert.equal(res.players, 3);
  assert.deepEqual(res.items.map(a => a.id), ['champion', 'streak']);
  assert.deepEqual(res.items[0].winners, ['Ana']);
  assert.deepEqual(res.items[1].winners, ['Ana']);
});

test('prototype-colliding names and malformed log entries are handled safely', () => {
  const now = 1_700_000_000_000;
  const { party, localStorage } = loadParty(() => now);
  party.tally(['toString'], ['toString', 'constructor'], { game: 0, title: 'Codewords' });
  party.tally(['constructor'], ['toString', 'constructor'], { game: 1, title: 'Trivial Chase' });
  const raw = JSON.parse(localStorage.getItem('gamesboard:night'));
  raw.log.push('bad', null, { players: [1, 2] }, { players: ['Ana'], winners: ['Ana'], close: 'nope' });
  localStorage.setItem('gamesboard:night', JSON.stringify(raw));

  const res = party.awards();
  assert.ok(res.items.length >= 1);
  const champ = res.items.find(a => a.id === 'champion');
  assert.ok(champ.winners.includes('toString'));
  assert.ok(champ.winners.includes('constructor'));
});

test('the champion matches the scoreboard, and nobody is said to have beaten an absent player', () => {
  const { party } = loadParty(() => 1_700_000_000_000);
  // Ben's phone dropped for a moment in two of the games he won.
  party.tally(['Ben'], ['Ana', 'Ben'], { game: 1, title: 'Trivial Chase', covered: ['Ben'] });
  party.tally(['Ben'], ['Ana', 'Ben'], { game: 2, title: 'Oligopoly', covered: ['Ben'] });
  party.tally(['Ana'], ['Ana', 'Ben'], { game: 3, title: 'Road of Life' });
  const champion = party.awards().items.find(a => a.id === 'champion');
  assert.deepEqual(champion.winners, ['Ben']);

  // Ana and Ben end level; Cal only ever beat Ana.
  const other = loadParty(() => 1_700_000_000_000).party;
  for (const name of ['Ana', 'Ben', 'Ana', 'Ben']) other.tally([name], ['Ana', 'Ben'], { game: 1, title: 'Trivial Chase' });
  other.tally(['Cal'], ['Ana', 'Cal'], { game: 2, title: 'Oligopoly' });
  assert.ok(!other.awards().items.some(a => a.line.includes('Ana & Ben')));
});
