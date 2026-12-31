import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

function load(file) {
  vm.runInThisContext(fs.readFileSync(new URL("../" + file, import.meta.url), "utf8"), { filename: file });
}

load("src/core/cover.js");
load("src/games/harbour-street/board-data.js");
load("src/games/harbour-street/engine.js");
load("src/games/scenic-route/board-data.js");
load("src/games/scenic-route/classic-data.js");
load("src/games/scenic-route/engine.js");
load("src/games/crown-isles/board-data.js");
load("src/games/crown-isles/lost-data.js");
load("src/games/crown-isles/orbit.js");
load("src/games/crown-isles/engine.js");
load("src/games/sonar-sweep/board-data.js");
load("src/games/sonar-sweep/engine.js");
load("src/games/last-card/engine.js");
load("src/games/mafia/engine.js");

const Cover = globalThis.GamesBoardCover;
const DELAY = Cover.COVER_DELAY_MS / 1000;

function seeded(seed = 1) {
  let x = seed >>> 0;
  return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

test("supported games exclude games without a complete legal AI", () => {
  assert.deepEqual(Cover.SUPPORTED_GAMES, [2, 3, 4, 6, 7, 8]);
  assert.equal(Cover.supported(0), false, "Codewords has no AI");
  assert.equal(Cover.supported(1), false, "Trivial Chase has no AI");
  assert.equal(Cover.supported(5), false, "Guess Which AI cannot pick/answer/flip");
  assert.equal(Cover.COVER_DELAY_MS, 20000);
});

test("brief flicker never triggers cover; sustained silence covers then hands straight back", () => {
  const session = { step: 1 };
  const events = [];
  Cover.reset(session, 2, list => events.push([...list]));

  // Normal heartbeat and a brief flicker under COVER_DELAY_MS.
  Cover.updateSeats([
    { seat: 1, name: "Ana", claim: "c1", online: true, away: 2 },
    { seat: 2, name: "Ben", claim: "c2", online: true, away: DELAY - 0.1 },
  ]);
  assert.deepEqual(Cover.covered(), []);
  assert.equal(events.length, 0);

  // Sustained dropout at DELAY hands seat 2 (index 1) to the computer.
  Cover.updateSeats([
    { seat: 1, name: "Ana", claim: "c1", online: true, away: 2 },
    { seat: 2, name: "Ben", claim: "c2", online: true, away: DELAY },
  ]);
  assert.deepEqual(Cover.covered(), [1]);
  assert.equal(Cover.reason(1), "away");
  assert.equal(Cover.awayName(1), "Ben");
  assert.deepEqual(events, [[1]]);

  // Past server online timeout, name stays available and seat remains covered.
  Cover.updateSeats([
    { seat: 1, name: "Ana", claim: "c1", online: true, away: 3 },
    { seat: 2, name: "Ben", claim: "c2", online: false, away: 35 },
  ]);
  assert.deepEqual(Cover.covered(), [1]);
  assert.equal(Cover.awayName(1), "Ben");

  // Phone reconnects -> hands seat straight back.
  Cover.updateSeats([
    { seat: 1, name: "Ana", claim: "c1", online: true, away: 1 },
    { seat: 2, name: "Ben", claim: "c2", online: true, away: 0.2 },
  ]);
  assert.deepEqual(Cover.covered(), []);
  assert.deepEqual(events, [[1], []]);
});

test("hand-over and return wait until a half-made move finishes", () => {
  const session = { step: 2 };
  const events = [];
  Cover.reset();
  Cover.updateSeats([]);
  Cover.reset(session, 4, list => events.push([...list]));
  Cover.setBusy(true);

  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: false, away: DELAY + 5 }]);
  assert.deepEqual(Cover.covered(), [], "must not take over mid-move");
  assert.equal(events.length, 0);

  Cover.setBusy(false);
  assert.deepEqual(Cover.covered(), [0], "takes over once move settles");
  assert.deepEqual(events, [[0]]);

  // Now simulate phone returning during another in-flight move.
  Cover.setBusy(true);
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: true, away: 0.5 }]);
  assert.deepEqual(Cover.covered(), [0], "must not hand back mid-move");
  assert.equal(Cover.isPendingReturn(0), true);

  Cover.setBusy(false);
  assert.deepEqual(Cover.covered(), [], "hands back immediately when move finishes");
  assert.deepEqual(events, [[0], []]);
});

test("host manual cover persists for connected phone, suppresses auto-cover when stopped while offline, and clears on reconnect", () => {
  const session = { step: 3 };
  const events = [];
  Cover.reset(session, 7, list => events.push([...list]));

  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: true, away: 1 }]);
  // Host covers a connected player (e.g. stepped away from the table).
  Cover.setManual(0, true);
  assert.deepEqual(Cover.covered(), [0]);
  assert.equal(Cover.reason(0), "host");

  // Phone's regular heartbeat must not undo a manual cover set while connected.
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: true, away: 0.5 }]);
  assert.deepEqual(Cover.covered(), [0]);

  // Host stops covering a seat whose phone is offline: stays uncovered until reconnect.
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: false, away: 40 }]);
  Cover.setManual(0, false);
  assert.deepEqual(Cover.covered(), []);
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: false, away: 45 }]);
  assert.deepEqual(Cover.covered(), [], "must not immediately re-cover after host stopped it");

  // Reconnect clears suppression, so a later dropout can auto-cover again.
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: true, away: 0.5 }]);
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: false, away: DELAY + 2 }]);
  assert.deepEqual(Cover.covered(), [0]);

  // Host manually covers an offline player, then the phone reconnects -> hands straight back.
  Cover.setManual(0, true);
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: true, away: 0.5 }]);
  assert.deepEqual(Cover.covered(), []);
});

test("unsupported games, permanent bots, and released seats are handled safely", () => {
  const session = { step: 0 };
  Cover.reset(session, 0); // Codewords
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: false, away: 60 }]);
  assert.deepEqual(Cover.covered(), []);
  assert.equal(Cover.setManual(0, true), false);

  Cover.reset(session, 8); // Mafia
  Cover.updateSeats(
    [
      { seat: 1, name: "Ana", claim: "c1", online: false, away: 60 },
      { seat: 2, name: "Bot", claim: "c2", online: false, away: 60 },
    ],
    { isPermanentBot: i => i === 1 },
  );
  assert.deepEqual(Cover.covered(), [0]);

  // A seat released from the room is played by the computer. A permanent bot stays what it was.
  Cover.updateSeats([], { isPermanentBot: i => i === 1 });
  assert.deepEqual(Cover.covered(), [0]);
  assert.equal(Cover.awayName(0), "");
});

test("a seat somebody left is covered until somebody takes it", () => {
  const ana = { seat: 1, name: "Ana", claim: "c1", online: true, away: 0 }, ben = { seat: 2, name: "Ben", claim: "c2", online: true, away: 0 };
  const cy = { seat: 3, name: "Cy", claim: "c3", online: true, away: 0 };
  const update = list => Cover.updateSeats(list, { maxSeats: 2 });
  Cover.reset({ step: 0 }, 3);
  update([ana, ben, cy]);
  // Ana taps Watch, or the host releases her. Her turn does not wait for a phone.
  update([ben, cy]);
  assert.deepEqual(Cover.covered(), [0]);
  assert.equal(Cover.turn(0), 0);
  // Cy, who was only watching, leaves too. That is no seat in this match.
  update([ben]);
  assert.deepEqual(Cover.covered(), [0]);
  // Ben moves over to her seat, so his own is the empty one now.
  update([{ ...ben, seat: 1 }]);
  assert.deepEqual(Cover.covered(), [1]);
  // Ana comes back in the other seat.
  update([{ ...ben, seat: 1 }, { ...ana, seat: 2 }]);
  assert.deepEqual(Cover.covered(), []);
  // The host can still hand an empty seat to somebody at the TV.
  update([{ ...ben, seat: 1 }]);
  Cover.setManual(1, false);
  update([{ ...ben, seat: 1 }]);
  assert.deepEqual(Cover.covered(), []);

  // Between matches nobody is covered.
  Cover.reset();
  update([]);
  assert.deepEqual(Cover.covered(), []);
});

test("the computer plays empty seats until somebody sits down", () => {
  const match = { step: 0 };
  Cover.reset(match, 3);
  Cover.updateSeats([{ seat: 2, name: "Ben", claim: "c2", online: true, away: 0 }]);
  Cover.coverEmpty([0]);
  assert.deepEqual(match.empty, [0]); // Saved with the match, for Continue.
  assert.deepEqual(Cover.covered(), [0]);
  assert.deepEqual(Cover.empty(), [0]);
  // There is no phone to wake, so its turns do not wait.
  assert.equal(Cover.turn(0), 0);
  Cover.updateSeats([{ seat: 1, name: "Ana", claim: "c1", online: true, away: 0 }, { seat: 2, name: "Ben", claim: "c2", online: true, away: 0 }]);
  assert.deepEqual(Cover.covered(), []);
  assert.deepEqual(match.empty, []);

  Cover.reset({ step: 0 }, 1); // Trivial Chase has no computer player.
  Cover.coverEmpty([0]);
  assert.deepEqual(Cover.covered(), []);
});

test("You Know AI makes identical legal move regardless of opponents' hidden cards", () => {
  const K = globalThis.GamesBoardKnow;
  const g1 = K.create(3, 0, seeded(7));
  const g2 = structuredClone(g1);
  // Swap cards between opponents' hands while keeping counts identical.
  const a = g2.hands[1].pop();
  const b = g2.hands[2].pop();
  g2.hands[1].push(b);
  g2.hands[2].push(a);

  const m1 = K.ai(g1, 2, seeded(99));
  const m2 = K.ai(g2, 2, seeded(99));
  assert.deepEqual(m1, m2);
  const next = K.apply(g1, m1, seeded(100));
  assert.equal(K.valid(next, 3), true);
});

test("Battlefleet chooseShot makes identical legal shot regardless of hidden enemy ship positions", () => {
  const F = globalThis.GamesBoardFleet;
  const g1 = F.create({ mode: "teams", level: 2, random: seeded(3) });
  g1.sides[0].ships = F.randomFleet(seeded(10));
  g1.sides[1].ships = F.randomFleet(seeded(20));
  g1.phase = "battle";
  g1.current = 0;
  g1.left = 1;

  const g2 = structuredClone(g1);
  g2.sides[1].ships = F.randomFleet(seeded(999));

  const shot1 = F.chooseShot(g1, 0, seeded(42), 2);
  const shot2 = F.chooseShot(g2, 0, seeded(42), 2);
  assert.equal(shot1, shot2);
  assert.equal(F.apply(g1, { type: "fire", cell: shot1 }).events.some(e => e.type === "invalid"), false);
});

test("Mafia AI makes identical legal choice regardless of hidden non-mate roles", () => {
  const M = globalThis.GamesBoardMafia;
  const g1 = M.create(6, { jester: false, reveal: true }, seeded(11));
  // Pick a villager seat so nobody's role is visible to them.
  const p = g1.roles.findIndex(r => r === "villager");
  g1.phase = "vote";
  const g2 = structuredClone(g1);
  const others = g2.roles.map((r, i) => i).filter(i => i !== p);
  // Permute the other seats' secret roles.
  const firstRole = g2.roles[others[0]];
  for (let i = 0; i < others.length - 1; i++) g2.roles[others[i]] = g2.roles[others[i + 1]];
  g2.roles[others.at(-1)] = firstRole;

  const m1 = M.ai(g1, p, seeded(55));
  const m2 = M.ai(g2, p, seeded(55));
  assert.deepEqual(m1, m2);
  const next = M.apply(g1, m1);
  assert.equal(M.valid(next, 6), true);
  // TV view never exposes any living player's role.
  assert.deepEqual(M.view(g1, null).known.every(r => r === null), true);
});

test("a sleeping phone's player is asked to wake it, twice at most, before the computer plays", t => {
  t.mock.timers.enable({ apis: ["Date"] });
  Cover.reset({ step: 1 }, 7);
  const seats = away => [{ seat: 1, name: "Ana", claim: "a", online: true, away: 0 }, { seat: 2, name: "Ben", claim: "b", online: away < 20, away }];
  Cover.updateSeats(seats(DELAY));
  assert.equal(Cover.turn(0), 0, "Ana is here");
  assert.equal(Cover.turn(1), Cover.WAKE_MS);
  assert.deepEqual(Cover.waking(), [1]);
  t.mock.timers.tick(5000);
  assert.equal(Cover.turn(1), Cover.WAKE_MS - 5000, "drawing again does not restart the wait");
  t.mock.timers.tick(Cover.WAKE_MS);
  assert.equal(Cover.turn(1), 0);
  assert.deepEqual(Cover.waking(), []);
  Cover.turn(0);
  assert.equal(Cover.turn(1), Cover.WAKE_MS, "second chance");
  Cover.turn(0);
  assert.equal(Cover.turn(1), 0, "no third wait");
  // Waking the phone ends the cover and earns the chances back.
  Cover.updateSeats(seats(0));
  assert.deepEqual(Cover.covered(), []);
  Cover.turn(0);
  Cover.updateSeats(seats(DELAY));
  assert.equal(Cover.turn(1), Cover.WAKE_MS);
  // A seat the host covers by hand never waits.
  Cover.reset({ step: 1 }, 7);
  Cover.setManual(1, true);
  assert.equal(Cover.turn(1), 0);
});

test("The TV names whose phone dropped out and what to do", t => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  const names = ["Sam", "Ben", "Cy"], name = i => names[i];
  const list = (...away) => away.map((s, i) => ({ seat: i + 1, name: names[i], claim: names[i], online: s < 30, away: s }));
  const says = (game, away, playsOn) => {
    Cover.reset({ step: 0 }, game);
    Cover.updateSeats(list(...away), { inMatch: true });
    return Cover.guidance(Cover.missing(3), name, playsOn);
  };
  for (const game of [0, 1, 5, 7]) assert.equal(says(game, [0, 9, 0]), "", "a missed ping is not worth a message");
  // The computer covers.
  assert.equal(says(7, [12, 0, 0]), "Sam\u2019s phone dropped out. The computer will play for them soon. Sam can rejoin with the same phone.");
  assert.equal(says(7, [25, 0, 0]), "Sam\u2019s phone dropped out. The computer is playing for them. Sam can rejoin with the same phone.");
  assert.equal(says(7, [40, 40, 0]), "Sam and Ben\u2019s phones dropped out. The computer is playing for them. They can rejoin with the same phones.");
  // Asked to wake up on their turn, without forgetting the other one.
  assert.equal(Cover.turn(0), Cover.WAKE_MS);
  assert.equal(Cover.guidance(Cover.missing(3), name), "Sam, wake your phone to play! Ben\u2019s phone dropped out too.");
  // The host stopped the computer, so now this match waits as well.
  t.mock.timers.tick(Cover.WAKE_MS);
  says(7, [25, 0, 0]);
  Cover.setManual(0, false);
  assert.match(Cover.guidance(Cover.missing(3), name), /^Waiting for Sam\. /);
  // Covered by the host while the phone is here: nobody dropped out.
  says(7, [0, 0, 0]);
  Cover.setManual(1, true);
  assert.equal(Cover.guidance(Cover.missing(3), name), "Computer covering Ben");
  // The match waits.
  for (const game of [0, 1, 5]) {
    assert.equal(says(game, [12, 0, 0]), "Waiting for Sam. Their phone dropped out. Ask them to reopen the page on the same phone.");
    assert.equal(says(game, [40, 0, 40]), "Waiting for Sam and Cy. Their phones dropped out. Ask them to reopen the page on the same phones.");
  }
  assert.equal(says(0, [40, 0, 0], () => true), "Sam\u2019s phone dropped out. Their team can play on. Sam can rejoin with the same phone.");
  // Someone who only watches holds nothing up.
  Cover.updateSeats(list(0, 0, 40), { inMatch: true });
  assert.deepEqual(Cover.missing(2), []);
});
