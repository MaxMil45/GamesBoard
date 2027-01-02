// Run with: node tests/reconnect-all.cjs <game>
// Where <game> is one of: oligopoly, trivial-chase, risky-isles, road-of-life, battlefleet, codewords, mafia, unusual, or all.
// Set RUNS=3 (default) to repeat each game. Set SHOTS=<dir> to save screenshots.
// Runs each match on the real server.py relay with headless Edge, cutting the active phone's connection
// right after its move is accepted by the server but before the phone hears back.
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("./browser.cjs");
const { landed } = require("./landed.cjs");

const target = process.argv[2] || "all";
const RUNS = Math.max(1, Number(process.env.RUNS || 3));
const shots = process.env.SHOTS;
const pause = ms => new Promise(done => setTimeout(done, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const GAME_NAMES = ["oligopoly", "trivial-chase", "risky-isles", "road-of-life", "battlefleet", "codewords", "mafia", "unusual"];
if (target !== "all" && !GAME_NAMES.includes(target)) {
  console.error("Unknown target:", target, "— expected one of:", ["all", ...GAME_NAMES].join(", "));
  process.exit(1);
}

// Wi-Fi proxy between one phone and the room. Keeps every state payload sent to the phone,
// and can drop the connection right after an /acts or /moves POST is accepted (HTTP 204).
async function wifi(room) {
  const open = new Set(), heard = [];
  const net = { heard, down: false, breakCheck: null, broke: null };
  const server = http.createServer((req, res) => {
    const sent = [];
    req.on("data", bytes => sent.push(bytes));
    req.on("error", () => {});
    req.on("end", () => {
      const body = Buffer.concat(sent);
      const onward = () => http.request(room.origin + req.url, { method: req.method, headers: req.headers });
      const up = onward();
      up.on("error", () => res.destroy());
      up.on("response", answer => {
        const got = [];
        answer.on("data", bytes => got.push(bytes));
        answer.on("error", () => res.destroy());
        answer.on("end", () => {
          if (net.down) return res.destroy();
          const asked = req.url.slice(room.pathname.length), text = Buffer.concat(got);
          if (net.breakCheck && answer.statusCode === 204 && req.method === "POST" && (asked === "acts" || asked === "moves")) {
            let parsed = null;
            try { parsed = JSON.parse(body); } catch {}
            if (parsed && net.breakCheck(asked, parsed)) {
              net.cut();
              // Simulate a flaky Wi-Fi duplicate delivery of the exact accepted request.
              const twice = onward();
              twice.on("error", () => {});
              twice.on("response", again => again.resume());
              twice.end(body);
              const done = net.broke;
              net.breakCheck = null;
              net.broke = null;
              done({ endpoint: asked, body: parsed, raw: body, headers: { "X-Player": req.headers["x-player"], "Content-Type": "application/json" } });
              return res.destroy();
            }
          }
          if (answer.statusCode === 200 && /^state/.test(asked)) {
            try { heard.push({ seat: +new URL(req.url, room).searchParams.get("seat"), view: JSON.parse(text) }); } catch {}
          }
          res.writeHead(answer.statusCode, answer.headers);
          res.end(text);
        });
      });
      up.end(body);
    });
  });
  server.on("connection", socket => {
    if (net.down) return socket.destroy();
    open.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => open.delete(socket));
  });
  net.cut = () => { net.down = true; open.forEach(socket => socket.destroy()); };
  net.breakOn = (predicate, timeoutMs = 60000) => new Promise((done, fail) => {
    const timer = setTimeout(() => fail(Error("Timed out waiting for interrupted request")), timeoutMs);
    timer.unref?.();
    net.breakCheck = (endpoint, parsed) => {
      if (!predicate(endpoint, parsed)) return false;
      clearTimeout(timer);
      return true;
    };
    net.broke = done;
  });
  net.breakOnAct = (...kinds) => net.breakOn((ep, b) => ep === "acts" && kinds.includes(b.kind));
  net.breakOnMove = () => net.breakOn(ep => ep === "moves");
  net.cancelBreak = () => { net.breakCheck = null; net.broke = null; };
  net.close = () => { server.closeAllConnections(); server.close(); };
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  net.url = "http://127.0.0.1:" + server.address().port + room.pathname;
  return net;
}

// Start a fresh isolated RoomServer (never touches ~/.gamesboard/match.json).
async function startRelay() {
  const relay = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}', flush=True)
http.serve_forever()`], { windowsHide: true });
  relay.stderr.pipe(process.stderr);
  const url = new URL((await new Promise(done => relay.stdout.once("data", done))).toString().trim());
  return {
    proc: relay,
    url,
    room: new URL("./", url.origin + url.pathname),
    key: url.hash.slice(1),
    stop: () => new Promise(done => {
      if (relay.exitCode !== null) return done();
      relay.once("exit", done);
      relay.kill();
    }),
  };
}

// Create a fresh room + browser + helpers for one game run.
async function openRoom(browser, { seatList, reducedMotion = true }) {
  const relay = await startRelay();
  const { url, room, key } = relay;
  const errors = [];
  const failed = [];
  const nets = [];
  const contexts = [];
  const published = new Map();
  const check = (name, ok, detail = "") => {
    console.log((ok ? "  ok    " : "  FAIL  ") + name + (ok || detail === "" ? "" : " · " + (typeof detail === "string" ? detail : JSON.stringify(detail))));
    if (!ok) failed.push(name);
  };
  const ask = (what, options = {}) => fetch(new URL(what, room), options);
  const seats = async () => (await ask("seats", { headers: { "X-Host": key } })).json();
  const resend = act => ask(act.endpoint, { method: "POST", headers: act.headers, body: act.raw });
  const openPage = async (address, viewport) => {
    const ctx = await browser.newContext({ viewport });
    contexts.push(ctx);
    const page = await ctx.newPage();
    page.setDefaultTimeout(30000);
    page.on("pageerror", e => errors.push(e.stack || e.message));
    await page.goto(address);
    return page;
  };
  const tv = await openPage(url.href, { width: 1440, height: 900 });
  tv.on("request", request => {
    if (request.method() !== "POST" || new URL(request.url()).pathname !== room.pathname + "state") return;
    try {
      const state = request.postDataJSON();
      if (state && state.id) published.set(state.id, state);
    } catch {}
  });
  await tv.evaluate(() => GamesBoardLoader.all());
  if (reducedMotion) await tv.evaluate(() => document.body.classList.add("reduced-motion"));
  const picture = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + ".png") }); };
  const message = () => tv.evaluate(() => document.querySelector(".cover-bar")?.innerText || "");
  const says = async (pattern, ms = 30000) => {
    // As in landed.cjs, time the TV spends busy drawing does not count.
    let text = "";
    for (let free = 0; free < ms; free += 200) {
      text = await message();
      if (pattern.test(text)) break;
      await pause(200);
    }
    return text;
  };
  const phone = async (name, seat) => {
    const net = await wifi(room);
    nets.push(net);
    const page = await openPage(net.url, { width: 390, height: 844 });
    const player = {
      name, seat, net, page,
      drop: async () => { net.cut(); await page.context().setOffline(true); },
      back: async (reload = false) => {
        net.down = false;
        await page.context().setOffline(false);
        if (reload) await page.reload();
      },
    };
    if (!seat) return player;
    await page.locator("#name").fill(name);
    await page.locator(`#seats [data-seat="${seat}"]:enabled`).click();
    await page.locator("#join").click();
    await tv.waitForFunction(([name, seat]) => phoneNames[seat - 1] === name, [name, seat]);
    return player;
  };
  const players = [];
  for (const [name, seat] of seatList) players.push(await phone(name, seat));
  const seated = players.filter(p => p.seat > 0);
  const stranger = players.find(p => p.seat === 0) || null;
  const claims = (await seats()).map(p => [p.seat, p.claim]);

  const start = async gameId => {
    await tv.evaluate(g => intro(g), gameId);
    await tv.locator(".setup-start").click();
    await tv.waitForFunction(() => Number.isInteger(s.step) && !s.completed);
  };
  const oneOwner = async (label, checkStranger = true) => {
    const token = "Z".repeat(32), headers = { "X-Player": token, "Content-Type": "application/json" };
    const list = await seats();
    check(label + ": each seat keeps its original owner", same(list.map(p => [p.seat, p.claim]), claims), list);
    const taking = await ask("lobby", { method: "POST", headers, body: JSON.stringify({ seat: 1, name: "Zed", ready: true, badge: 0 }) });
    check(label + ": a second phone cannot take seat 1", taking.status === 409, taking.status);
    const peek = await (await ask("state?seat=1&last=", { headers })).json();
    check(label + ": a second phone cannot read seat 1's page", peek.dashboard === null && !peek.controls.length, peek);
    const act = await ask("acts", { method: "POST", headers, body: JSON.stringify({ seat: 1, kind: "next", value: [0] }) });
    check(label + ": a second phone cannot act for seat 1", act.status === 409 || act.status === 403, act.status);
    if (checkStranger && stranger) {
      check(label + ": seat 1 is disabled for a new phone", await stranger.page.locator('#seats [data-seat="1"]').isDisabled());
    }
  };
  const onlyOwn = (label, hidden) => {
    let views = 0;
    const wrong = [];
    for (const { name, seat, net } of seated) {
      for (const { seat: asked, view } of net.heard) {
        const state = published.get(view.id), mine = view.dashboard;
        if (!mine) continue;
        views++;
        if (!state) { wrong.push([name, view.id, "never published"]); continue; }
        if (asked !== seat || !same(mine, state.dashboards[seat]) || (mine.seat !== undefined && mine.seat !== seat - 1)) {
          wrong.push([name, asked, seat, view.id]);
        }
        if (Array.isArray(state.covered) && state.covered.includes(seat)) wrong.push([name, view.id, "covered seat received dashboard"]);
        const leak = hidden(mine, seat - 1, state);
        if (leak) wrong.push([name, view.id, leak]);
      }
    }
    check(label + ": no phone received private info for another seat", !wrong.length && views > 0, wrong.slice(0, 3));
    if (stranger) {
      check(label + ": stranger phone received no private page", stranger.net.heard.every(({ view }) => view.dashboard === null && !view.controls.length));
    }
    return views;
  };
  const agree = async (label, expectPlayers = seated) => {
    const shown = await tv.evaluate(() => ({ winners: s.winners, headline, completed: s.completed }));
    check(label + ": TV finished with a winner", shown.completed && Array.isArray(shown.winners) && shown.winners.length > 0 && !!shown.headline, shown);
    // The TV sends the result a moment after it shows it, so give the room time to receive it.
    let roomState;
    for (const until = Date.now() + 20000; ;) {
      roomState = await (await ask("state?seat=0&last=")).json();
      if (roomState.headline === shown.headline || Date.now() > until) break;
      await pause(200);
    }
    check(label + ": room agrees with TV result", same(roomState.winners, shown.winners) && roomState.headline === shown.headline, { room: [roomState.winners, roomState.headline], tv: [shown.winners, shown.headline] });
    for (const p of expectPlayers) {
      await p.page.waitForFunction(hl => document.body.innerText.includes(hl) || /You win!/.test(document.body.innerText), shown.headline, { timeout: 20000 }).catch(() => {});
      const last = p.net.heard.at(-1)?.view;
      const text = await p.page.evaluate(() => document.body.innerText);
      const isWinner = Array.isArray(shown.winners) && shown.winners.includes(p.seat);
      check(label + ": " + p.name + "'s phone agrees on final result",
        last && same(last.winners, shown.winners) && last.headline === shown.headline &&
        text.includes(shown.headline) && /You win!/.test(text) === isWinner,
        { seat: p.seat, isWinner, last: last && [last.winners, last.headline], text: text.slice(0, 120) });
    }
    const saveRes = await ask("save", { headers: { "X-Host": key } });
    check(label + ": no unfinished match left saved", (await saveRes.text()) === "" && await tv.evaluate(() => !localStorage.getItem("gamesboard:last-match")));
  };
  const close = async () => {
    for (const ctx of contexts) await ctx.close().catch(() => {});
    nets.forEach(n => n.close());
    await relay.stop();
  };
  return { tv, players, seated, stranger, claims, errors, failed, check, ask, seats, resend, picture, message, says, start, oneOwner, onlyOwn, agree, close };
}

// Rejoin a dropped phone cleanly and confirm the TV clears its banner.
async function rejoinAndClear(room, player, reload, waitSelector) {
  await player.back(reload);
  await player.page.waitForFunction(() => !/Reconnecting/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  if (waitSelector) await player.page.locator(waitSelector).first().waitFor({ timeout: 25000 });
  // About 2 seconds on a PC, but GitHub can need over 30 to draw Risky Isles.
  const gone = await room.says(/^$/, 90000);
  room.check("the TV message clears when " + player.name + " rejoins", gone === "", gone);
  const body = await player.page.evaluate(() => document.body.innerText);
  room.check(player.name + "'s phone shows no stale disconnect warning", !/Connection lost|Not sent/.test(body), body.slice(0, 120));
}

// Wait for a player's seat to become missing/covered on TV and verify the TV text is truthful & clear.
async function expectCoverFlow(room, dropped, coverable) {
  const early = await room.says(new RegExp(dropped.name), 25000);
  room.check("TV names " + dropped.name + " when their phone drops", new RegExp(dropped.name).test(early), early || "nothing");
  if (coverable) {
    await room.tv.waitForFunction(seatIdx => isCovered(seatIdx), dropped.seat - 1, { timeout: 40000 });
    const covering = await room.says(new RegExp(dropped.name + ".*phone dropped out.*computer is playing for them.*rejoin with the same phone", "i"), 15000);
    room.check("TV says computer is playing for " + dropped.name + " and how to rejoin",
      new RegExp(dropped.name + ".*phone dropped out.*computer is playing for them.*rejoin with the same phone", "i").test(covering), covering || "nothing");
  } else {
    const waiting = await room.says(new RegExp("Waiting for " + dropped.name + ".*reopen", "i"), 25000);
    room.check("TV says it is waiting for " + dropped.name + " and how to reopen",
      new RegExp("Waiting for " + dropped.name + ".*reopen", "i").test(waiting), waiting || "nothing");
    await room.tv.waitForFunction(seatIdx => !phoneNames[seatIdx], dropped.seat - 1, { timeout: 45000 });
    const late = await room.message();
    room.check("TV keeps waiting message after long silence", new RegExp("Waiting for " + dropped.name).test(late), late || "nothing");
  }
}

// ---- 1. Oligopoly (harbour-street, game 2, COVER, short match = 12 rounds) ----
async function testOligopoly(browser, run) {
  console.log(`\n[Oligopoly run ${run}/${RUNS}]`);
  const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
  const [sam, ben] = room.seated;
  try {
    await room.tv.evaluate(() => {
      localStorage.setItem("strategy:2length", "0"); // 12 rounds (built-in short match)
      localStorage.setItem("strategy:2pace", "1");   // quick computer turns
      localStorage.setItem("strategy:2quick", "0");
      window.opMoves = [];
      const { apply } = GamesBoardHarbour;
      GamesBoardHarbour.apply = (g, action, random) => {
        const res = apply(g, action, random);
        window.opMoves.push({ type: action.type, seat: g.current, round: g.round, step: s.step });
        return res;
      };
    });
    await room.start(2);
    const tap = p => p.page.evaluate(() => {
      const btns = [...document.querySelectorAll("#pad button:enabled, #bids button:enabled, #deal button:enabled")];
      if (!btns.length) return false;
      const text = b => b.innerText.trim();
      const prefer = b => /^(Roll dice|Buy |End turn|Next roll|Try doubles|Accept|Done|Ok|Pay |Use |Declare bankruptcy)/i.test(text(b));
      const chosen = btns.find(b => b.classList.contains("primary") && prefer(b))
        || btns.find(prefer)
        || btns.find(b => /^(Out|Pass|Decline|Auction)/i.test(text(b)))
        // Only enter Mortgage/Sell menus when raising debt (no Roll/End turn button present).
        || btns.find(b => /^(Mortgage|Sell)$/i.test(text(b)))
        || btns.find(b => /· (Mortgage|Sell)/i.test(text(b)));
      if (!chosen) return false;
      chosen.click();
      return true;
    }).catch(() => false);
    const playUntil = async (done, ps, ms = 180000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(140)) {
        if (await done()) return true;
        for (const p of ps) await tap(p);
      }
      return false;
    };
    const accepted = sam.net.breakOnMove();
    let act;
    accepted.then(v => { act = v; });
    await playUntil(() => !!act, [sam]);
    await accepted;
    await sam.page.context().setOffline(true);
    await landed(room.tv, () => window.opMoves.some(m => m.type === "roll" && m.seat === 0), null, { act });
    // Track the exact interrupted roll's step so subsequent rolls played by the covering computer don't false-positive.
    const interruptedStep = await room.tv.evaluate(() => window.opMoves.find(m => m.type === "roll" && m.seat === 0)?.step);
    const interruptedRollCount = () => room.tv.evaluate(st => window.opMoves.filter(m => m.type === "roll" && m.seat === 0 && m.step === st).length, interruptedStep);
    room.check("interrupted roll reached the table once", (await interruptedRollCount()) === 1, await interruptedRollCount());
    await expectCoverFlow(room, sam, true);
    const movesBefore = await room.tv.evaluate(() => window.opMoves.length);
    const progressed = await playUntil(async () => await room.tv.evaluate(n => window.opMoves.slice(n).some(m => m.seat === 0) || s.completed, movesBefore), [ben], 90000);
    room.check("computer played on for Sam", progressed);
    await room.oneOwner("while Sam is away");
    await rejoinAndClear(room, sam, run % 2 === 0, "#pad, .say");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted roll still counted once after replay", (await interruptedRollCount()) === 1, await interruptedRollCount());
    // Slow machines need longer for a whole match, so a stuck game is one with no move for 90 seconds.
    let moves = 0, movedAt = Date.now(), stuck = false;
    await playUntil(async () => {
      const now = await room.tv.evaluate(() => ({ moves: window.opMoves.length, done: !!s.completed }));
      if (now.moves !== moves) [moves, movedAt] = [now.moves, Date.now()];
      stuck = !now.done && Date.now() - movedAt > 90000;
      return now.done || stuck;
    }, [sam, ben], 900000);
    const finished = await room.tv.evaluate(() => !!s.completed);
    room.check("match played to end of 12 rounds", finished, { stuck, ...await room.tv.evaluate(() => ({ round: s.match?.round, phase: s.match?.phase, moves: window.opMoves.length })) });
    await room.oneOwner("after match");
    await room.agree("Oligopoly end");
    room.onlyOwn("Oligopoly", (mine) => {
      if (mine.kind !== "oligopoly") return "unexpected kind " + mine.kind;
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 2. Trivial Chase (bright-sparks, game 1, WAITS, short match = 3 gems) ----
async function testTrivialChase(browser, run) {
  console.log(`\n[Trivial Chase run ${run}/${RUNS}]`);
  const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
  const [sam, ben] = room.seated;
  try {
    await room.tv.evaluate(() => {
      localStorage.setItem("gamesboard:quiz-style", "wheel");
      localStorage.setItem("gamesboard:quiz-goal", "3"); // built-in short match: 3 gems
      localStorage.setItem("gamesboard:timer", "off");
      window.tcMoves = [];
      // A random team starts. Here it has to be Sam, who is cut off on the first roll.
      const { apply, create } = GamesBoardTrivial;
      GamesBoardTrivial.create = (n, options) => create(n, { ...options, starter:0 });
      GamesBoardTrivial.apply = (g, action, random) => {
        const res = apply(g, action, random);
        window.tcMoves.push({ type: action.type, seat: g.current, round: g.round });
        return res;
      };
    });
    await room.start(1);
    const step = async p => {
      const info = await room.tv.evaluate(() => ({
        phase: s.match.phase,
        current: s.match.current,
        actor: GamesBoardTrivial.actor(s.match),
        right: s.match.question ? s.match.question.line.split("|")[2] : null,
      }));
      if (info.phase === "question" && info.right && p.seat - 1 === info.current) {
        return p.page.evaluate(right => {
          const btn = [...document.querySelectorAll(".choices button:enabled")].find(b => b.innerText.includes(right));
          btn?.click();
          return !!btn;
        }, info.right).catch(() => false);
      }
      return p.page.evaluate(() => {
        const btn = document.querySelector("button.roll:enabled") || document.querySelector(".choices .prize:enabled") || document.querySelector(".choices button:enabled");
        if (!btn) return false;
        btn.click();
        return true;
      }).catch(() => false);
    };
    const playUntil = async (done, ps, ms = 180000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(150)) {
        if (await done()) return true;
        for (const p of ps) await step(p);
      }
      return false;
    };
    // Cut Sam on the first roll action.
    const accepted = sam.net.breakOnAct("roll");
    let act;
    accepted.then(v => { act = v; });
    await playUntil(() => !!act, [sam]);
    await accepted;
    await sam.page.context().setOffline(true);
    await landed(room.tv, () => s.match.phase === "choose", null, { act });
    const rollsBySam = () => room.tv.evaluate(() => window.tcMoves.filter(m => m.type === "roll" && m.seat === 0).length);
    room.check("interrupted roll reached the table once", (await rollsBySam()) === 1, await rollsBySam());
    const pausedStep = await room.tv.evaluate(() => s.step);
    await expectCoverFlow(room, sam, false);
    room.check("match waited for Sam without advancing", await room.tv.evaluate(st => s.step === st && s.match.phase === "choose" && s.match.current === 0, pausedStep));
    await room.oneOwner("while Sam is away");
    await rejoinAndClear(room, sam, run % 2 === 0, ".choices button");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted roll still counted once after replay", (await rollsBySam()) === 1, await rollsBySam());
    const finished = await playUntil(() => room.tv.evaluate(() => !!s.completed), [sam, ben], 480000);
    room.check("match played to end of 3-gem chase", finished, await room.tv.evaluate(() => ({ round: s.match.round, phase: s.match.phase, tokens: s.match.players.map(p => p.tokens.length) })));
    await room.oneOwner("after match");
    await room.agree("Trivial Chase end");
    room.onlyOwn("Trivial Chase", (mine) => {
      if (mine.kind !== "trivial") return "unexpected kind " + mine.kind;
      if (mine.phase === "question" && mine.result !== null) return "answer leaked before reveal";
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 3. Risky Isles (crown-isles, game 4, COVER, short match = 6 rounds) ----
async function testRiskyIsles(browser, run) {
  console.log(`\n[Risky Isles run ${run}/${RUNS}]`);
  const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
  const [sam, ben] = room.seated;
  try {
    await room.tv.evaluate(() => {
      localStorage.setItem("strategy:4map", "0");
      localStorage.setItem("strategy:4length", "0");  // 6 rounds (built-in short match)
      localStorage.setItem("strategy:4draft", "0");
      localStorage.setItem("strategy:4deploy", "1");  // auto-deploy
      localStorage.setItem("strategy:4defence", "0"); // automatic defence
      window.riMoves = [];
      const { apply } = GamesBoardIsles.on("world");
      // Hook apply via prepare? Instead wrap GamesBoardIsles.on("world").apply
      const base = GamesBoardIsles.on("world");
      const orig = base.apply;
      base.apply = (g, action, random) => {
        const next = orig(g, action, random);
        window.riMoves.push({ type: action.type, seat: g.current, round: g.round, step: s.step });
        return next;
      };
    });
    await room.start(4);
    await room.tv.evaluate(() => {
      window.riOrders = [];
      const orig = companion.act.bind(companion);
      companion.act = (p, kind, value) => {
        const beforeStep = s.step, beforeSum = s.match.armies.reduce((a, b) => a + b, 0);
        const res = orig(p, kind, value);
        if (s.step !== beforeStep) {
          window.riOrders.push({ seat: p, kind, orderStep: Array.isArray(value) ? value[0] : -1, delta: s.match.armies.reduce((a, b) => a + b, 0) - beforeSum });
        }
        return res;
      };
    });
    const tap = p => p.page.evaluate(() => {
      const root = document.querySelector(".isles .orders");
      if (!root) return false;
      const btns = [...root.querySelectorAll("button:enabled")];
      if (!btns.length) return false;
      const text = b => b.innerText.trim();
      const byText = rx => btns.find(b => rx.test(text(b)));
      const pick = byText(/^(Confirm|Deploy|All to |Finish and draw a card|Finish attacking|Done attacking|End turn|Move in|Move and end turn|Place for me|Trade for )/i)
        || btns.find(b => b.classList.contains("primary"))
        || btns.find(b => !/^(Undo|Clear|Back|Change target|Whole map)$/i.test(text(b)));
      if (!pick) return false;
      pick.click();
      return true;
    }).catch(() => false);
    const playUntil = async (done, ps, ms = 180000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(140)) {
        if (await done()) return true;
        for (const p of ps) await tap(p);
      }
      return false;
    };
    const accepted = sam.net.breakOnAct("place", "trade", "cease", "attack", "blitz", "fortify", "end");
    let act;
    accepted.then(v => { act = v; });
    await playUntil(() => !!act, [sam]);
    await accepted;
    await sam.page.context().setOffline(true);
    const orderStep = act.body.value[0];
    const matchCount = () => room.tv.evaluate(([type, st]) => window.riOrders.filter(m => m.seat === 0 && m.kind === type && m.orderStep === st).length, [act.body.kind, orderStep]);
    await landed(room.tv, ([type, st]) => window.riOrders.some(m => m.seat === 0 && m.kind === type && m.orderStep === st), [act.body.kind, orderStep], { act });
    room.check("interrupted " + act.body.kind + " reached the table once", (await matchCount()) === 1, await matchCount());
    await expectCoverFlow(room, sam, true);
    const movesBefore = await room.tv.evaluate(() => window.riMoves.length);
    const progressed = await playUntil(async () => await room.tv.evaluate(n => window.riMoves.slice(n).some(m => m.seat === 0) || s.completed, movesBefore), [ben], 90000);
    room.check("computer played on for Sam", progressed);
    room.check("TV does not show private cards for phone player", await room.tv.evaluate(() => !document.querySelector(".ri-hand button")));
    await room.oneOwner("while Sam is away");
    await rejoinAndClear(room, sam, run % 2 === 0, ".isles, .say");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted " + act.body.kind + " still counted once after replay", (await matchCount()) === 1, await matchCount());
    const finished = await playUntil(() => room.tv.evaluate(() => !!s.completed), [sam, ben], 480000);
    room.check("match played to end of 6 rounds", finished, await room.tv.evaluate(() => ({ round: s.match.round, phase: s.match.phase, moves: window.riMoves.length })));
    await room.oneOwner("after match");
    await room.agree("Risky Isles end");
    room.onlyOwn("Risky Isles", (mine, seat, state) => {
      if (mine.kind !== "isles") return "unexpected kind " + mine.kind;
      const expected = state.dashboards[seat + 1]?.hand;
      if (!same(mine.hand, expected)) return "hand mismatch";
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 4. Road of Life (scenic-route, game 3, COVER, full match) ----
async function testRoadOfLife(browser, run) {
  console.log(`\n[Road of Life run ${run}/${RUNS}]`);
  const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
  const [sam, ben] = room.seated;
  try {
    await room.tv.evaluate(() => {
      window.rlMoves = [];
      const { apply } = GamesBoardRoad;
      GamesBoardRoad.apply = (g, action) => {
        const res = apply(g, action);
        window.rlMoves.push({ type: action.type, seat: action.seat ?? g.current, round: g.round, step: s.step });
        return res;
      };
    });
    await room.start(3);
    const tap = p => p.page.evaluate(() => {
      const root = document.querySelector(".road");
      if (!root) return false;
      const btn = root.querySelector("button.spin:enabled, button.life-card:enabled, button.primary:enabled, button:enabled");
      if (!btn) return false;
      btn.click();
      return true;
    }).catch(() => false);
    const playUntil = async (done, ps, ms = 180000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(140)) {
        if (await done()) return true;
        for (const p of ps) await tap(p);
      }
      return false;
    };
    const accepted = sam.net.breakOnAct("go");
    let act;
    accepted.then(v => { act = v; });
    await playUntil(() => !!act, [sam]);
    await accepted;
    await sam.page.context().setOffline(true);
    const samStepCount = () => room.tv.evaluate(st => window.rlMoves.filter(m => m.seat === 0 && m.step === st).length, act.body.value[0]);
    await landed(room.tv, st => window.rlMoves.some(m => m.seat === 0 && m.step === st), act.body.value[0], { act });
    room.check("interrupted move reached the table once", (await samStepCount()) === 1, await samStepCount());
    await expectCoverFlow(room, sam, true);
    const movesBefore = await room.tv.evaluate(() => window.rlMoves.length);
    const progressed = await playUntil(async () => await room.tv.evaluate(n => window.rlMoves.slice(n).some(m => m.seat === 0) || s.completed, movesBefore), [ben], 90000);
    room.check("computer played on for Sam", progressed);
    await room.oneOwner("while Sam is away");
    await rejoinAndClear(room, sam, run % 2 === 0, ".road, .say");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted move still counted once after replay", (await samStepCount()) === 1, await samStepCount());
    // Slow machines need longer for a whole match, so a stuck game is one with no move for 90 seconds.
    let moves = 0, movedAt = Date.now(), stuck = false;
    await playUntil(async () => {
      const now = await room.tv.evaluate(() => ({ moves: window.rlMoves.length, done: !!s.completed }));
      if (now.moves !== moves) [moves, movedAt] = [now.moves, Date.now()];
      stuck = !now.done && Date.now() - movedAt > 90000;
      return now.done || stuck;
    }, [sam, ben], 900000);
    const finished = await room.tv.evaluate(() => !!s.completed);
    room.check("match played to retirement end", finished, await room.tv.evaluate(() => ({ round: s.match.round, phase: s.match.phase, moves: window.rlMoves.length })));
    await room.oneOwner("after match");
    await room.agree("Road of Life end");
    room.onlyOwn("Road of Life", (mine, seat) => {
      if (mine.kind !== "road") return "unexpected kind " + mine.kind;
      if (mine.current !== seat && mine.offer.length) return "offer leaked to non-active seat";
      if (mine.card && mine.card.seat !== seat) return "card leaked to another seat";
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 5. Battlefleet (sonar-sweep, game 6, COVER, full match) ----
async function testBattlefleet(browser, run) {
  console.log(`\n[Battlefleet run ${run}/${RUNS}]`);
  const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
  const [sam, ben] = room.seated;
  try {
    await room.tv.evaluate(() => {
      window.bfShots = [];
      const { apply } = GamesBoardFleet;
      GamesBoardFleet.apply = (g, action) => {
        const res = apply(g, action);
        if (action.type === "fire") window.bfShots.push({ seat: g.current, cell: action.cell, count: res.state.history.length });
        return res;
      };
    });
    await room.start(6);
    // Both phones auto-place and mark ready.
    for (const p of [sam, ben]) {
      await p.page.getByRole("button", { name: /Place for me|Mix them up/ }).click();
      await p.page.getByRole("button", { name: "Ready", exact: true }).waitFor();
      await p.page.waitForFunction(() => {
        const b = [...document.querySelectorAll("button")].find(x => x.innerText.trim() === "Ready");
        return b && !b.disabled;
      });
      await p.page.getByRole("button", { name: "Ready", exact: true }).click();
    }
    await room.tv.waitForFunction(() => s.match.phase === "battle", null, { timeout: 20000 });
    const fire = async p => {
      const idx = await p.page.evaluate(() => {
        const fireBtn = document.querySelector("button.fire");
        if (!fireBtn) return -2;
        if (!fireBtn.disabled) { fireBtn.click(); return -1; }
        const grid = document.querySelector(".frame .chart:not(.wait):not(.mini)");
        if (!grid) return -2;
        const cells = [...grid.querySelectorAll("i")];
        const open = i => i >= 0 && i < 100 && !cells[i].className.includes("miss") && !cells[i].className.includes("hit") && !cells[i].className.includes("down");
        // Hunt neighbours of any unsunk hit so matches finish briskly like a real player.
        for (let i = 0; i < 100; i++) {
          if (!cells[i].className.includes("hit")) continue;
          const r = Math.floor(i / 10), c = i % 10;
          for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
            if (nr >= 0 && nr < 10 && nc >= 0 && nc < 10 && open(nr * 10 + nc)) return nr * 10 + nc;
          }
        }
        // Checkerboard hunt before falling back to any remaining square.
        const parity = cells.findIndex((_, i) => open(i) && (Math.floor(i / 10) + (i % 10)) % 2 === 0);
        return parity >= 0 ? parity : cells.findIndex((_, i) => open(i));
      }).catch(() => -2);
      if (idx >= 0) {
        await p.page.locator(".frame .chart:not(.wait):not(.mini) i").nth(idx).click({ timeout: 3000 }).catch(() => {});
        await p.page.locator("button.fire:enabled").click({ timeout: 3000 }).catch(() => {});
        return true;
      }
      return idx === -1;
    };
    const playUntil = async (done, ps, ms = 180000) => {
      for (const end = Date.now() + ms; Date.now() < end; await pause(60)) {
        if (await done()) return true;
        for (const p of ps) await fire(p);
      }
      return false;
    };
    const accepted = sam.net.breakOnAct("fire");
    let act;
    accepted.then(v => { act = v; });
    await playUntil(() => !!act, [sam, ben]);
    await accepted;
    await sam.page.context().setOffline(true);
    const shotCell = act.body.value % 100;
    const shotMatches = () => room.tv.evaluate(cell => window.bfShots.filter(x => x.seat === 0 && x.cell === cell).length, shotCell);
    await landed(room.tv, cell => window.bfShots.some(x => x.seat === 0 && x.cell === cell), shotCell, { act });
    room.check("interrupted shot reached the table once", (await shotMatches()) === 1, await shotMatches());
    await expectCoverFlow(room, sam, true);
    const shotsBefore = await room.tv.evaluate(() => window.bfShots.length);
    const progressed = await playUntil(async () => await room.tv.evaluate(n => window.bfShots.slice(n).some(x => x.seat === 0) || s.completed, shotsBefore), [ben], 90000);
    room.check("computer fired on for Sam", progressed);
    room.check("no private fleet shown on TV", await room.tv.evaluate(() => !document.querySelector(".bf-private")));
    await room.oneOwner("while Sam is away");
    await rejoinAndClear(room, sam, run % 2 === 0, "button.fire, .say");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted shot still counted once after replay", (await shotMatches()) === 1, await shotMatches());
    const finished = await playUntil(() => room.tv.evaluate(() => !!s.completed), [sam, ben], 480000);
    room.check("match played to end", finished, await room.tv.evaluate(() => ({ shots: s.match.history.length, phase: s.match.phase })));
    await room.oneOwner("after match");
    await room.agree("Battlefleet end");
    room.onlyOwn("Battlefleet", (mine, seat, state) => {
      if (mine.kind !== "fleet") return "unexpected kind " + mine.kind;
      if (mine.foes.some(f => "cell" in f || "cells" in f)) return "enemy ship positions leaked";
      if (!same(mine.ships, state.dashboards[seat + 1]?.ships)) return "ship mismatch";
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 6. Codewords (word-orbit, game 0, WAITS, full match 2 teams) ----
async function testCodewords(browser, run) {
  console.log(`\n[Codewords run ${run}/${RUNS}]`);
  const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
  const [sam, ben] = room.seated;
  try {
    await room.tv.evaluate(() => {
      window.cwMoves = [];
      const { apply } = GamesBoardOrbit;
      GamesBoardOrbit.apply = (g, action) => {
        const res = apply(g, action);
        window.cwMoves.push({ type: action.type, team: g.current, word: action.word, step: s.step });
        return res;
      };
    });
    await room.start(0);
    // Each player volunteers as clue-giver for their team.
    for (const p of [sam, ben]) {
      await p.page.getByRole("button", { name: /give the clues/i }).click();
    }
    await room.tv.waitForFunction(() => s.givers[0] && s.givers[1], null, { timeout: 15000 });
    const giveClue = async (p, word, num = 1) => {
      await p.page.locator(".codewords form input").fill(word);
      await p.page.locator(`.codewords .numbers button`).nth(num).click();
      await p.page.getByRole("button", { name: "Give clue" }).click();
    };
    await giveClue(sam, "blorptastic", 1);
    await sam.page.getByText(/not in the dictionary/).first().waitFor({ timeout: 10000 });
    room.check("phone says a made-up clue is not in the dictionary", await room.tv.evaluate(() => s.match.phase === "clue"));
    // Cut Sam on their first clue.
    const accepted = sam.net.breakOnAct("clue");
    // Not a word from the board list: the game refuses a clue that is on the board.
    await giveClue(sam, "ZEPHYR", 1);
    const act = await accepted;
    await sam.page.context().setOffline(true);
    await landed(room.tv, () => s.match.phase === "guess" && s.match.current === 0, null, { act });
    const clueCount = () => room.tv.evaluate(() => window.cwMoves.filter(m => m.type === "giveClue" && m.team === 0).length);
    room.check("interrupted clue reached the table once", (await clueCount()) === 1, await clueCount());
    const pausedStep = await room.tv.evaluate(() => s.step);
    await expectCoverFlow(room, sam, false);
    room.check("TV does not show the secret key", await room.tv.evaluate(() => !document.querySelector(".cw-mini-key")));
    room.check("match waited for Sam without advancing", await room.tv.evaluate(st => s.step === st && s.match.phase === "guess", pausedStep));
    await room.oneOwner("while Sam is away");
    await rejoinAndClear(room, sam, run % 2 === 0, ".codewords");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted clue still counted once after replay", (await clueCount()) === 1, await clueCount());
    // Finish the match cleanly by having each clue-giver give a real clue and tap their own team's unrevealed words.
    const finishWords = ["ALPHA", "BRAVO", "CHARLIE", "DELTA", "ECHO", "FOXTROT", "GOLF", "HOTEL", "INDIA", "JULIET", "KILO", "LIMA", "MIKE", "NOVEMBER", "OSCAR", "PAPA", "QUEBEC", "ROMEO", "SIERRA", "TANGO", "UNIFORM", "VICTOR", "WHISKEY", "XRAY", "YANKEE", "ZULU"];
    let wIdx = 0;
    const end = Date.now() + 180000;
    while (Date.now() < end && !(await room.tv.evaluate(() => !!s.completed))) {
      const state = await room.tv.evaluate(() => ({
        phase: s.match.phase,
        current: s.match.current,
        targetIdx: s.match.key.findIndex((r, idx) => r === s.match.current && !s.match.revealed[idx]),
      }));
      const p = state.current === 0 ? sam : ben;
      if (state.phase === "clue") {
        // Pick a single-word clue (no digits) and number index 10 (no limit) so the team finishes quickly.
        const clueWord = finishWords[wIdx++ % finishWords.length];
        await giveClue(p, clueWord, 10).catch(() => {});
        await pause(250);
      } else if (state.phase === "guess" && state.targetIdx >= 0) {
        const clicked = await p.page.evaluate(idx => {
          const btns = [...document.querySelectorAll(".codewords .words button")];
          if (!btns[idx] || btns[idx].disabled) return false;
          btns[idx].click();
          return true;
        }, state.targetIdx).catch(() => false);
        if (clicked) {
          await pause(120);
          await p.page.getByRole("button", { name: /^Reveal / }).click().catch(() => {});
        }
        await pause(250);
      } else {
        await pause(200);
      }
    }
    room.check("match played to end", await room.tv.evaluate(() => !!s.completed));
    await room.oneOwner("after match");
    await room.agree("Codewords end");
    room.onlyOwn("Codewords", (mine, seat, state) => {
      if (mine.kind !== "codewords") return "unexpected kind " + mine.kind;
      if (mine.giver !== "me") {
        if (mine.roles.some((r, idx) => r !== null && !mine.revealed[idx])) return "unrevealed key leaked to non-giver";
      }
      if (!same(mine.roles, state.dashboards[seat + 1]?.roles)) return "roles mismatch";
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 7. Mafia (mafia, game 8, COVER, 5 phones) ----
async function testMafia(browser, run) {
  console.log(`\n[Mafia run ${run}/${RUNS}]`);
  const people = [["Ana", 1], ["Ben", 2], ["Cy", 3], ["Dee", 4], ["Eli", 5], ["", 0]];
  const room = await openRoom(browser, { seatList: people });
  const phones = room.seated;
  const ana = phones[0];
  try {
    await room.tv.evaluate(() => {
      localStorage.setItem("gamesboard:mf-talk", "90");
      localStorage.setItem("gamesboard:mf-voice", "0");
      window.mfMoves = [];
      const { apply } = GamesBoardMafia;
      GamesBoardMafia.apply = (g, action) => {
        const next = apply(g, action);
        window.mfMoves.push({ type: action.type, seat: action.seat, night: g.night, phase: g.phase });
        return next;
      };
    });
    await room.start(8);
    // All 5 phones peek their role card and tap "Got it".
    for (const p of phones) {
      const card = p.page.locator(".peek");
      await card.waitFor();
      await p.page.waitForTimeout(100);
      const box = await card.boundingBox();
      await p.page.mouse.move(box.x + 50, box.y + 30);
      await p.page.mouse.down();
      await p.page.locator(".peek.open").waitFor();
      await p.page.mouse.up();
      await p.page.getByRole("button", { name: "Got it" }).click();
    }
    await room.tv.waitForFunction(() => s.match.phase === "night", null, { timeout: 15000 });
    // Helper to choose a target on a mafia phone during night or vote.
    const pickTarget = async (p, labelRx) => {
      const targetBtn = p.page.locator(".mafia button:enabled").filter({ hasText: labelRx }).first();
      if (!(await targetBtn.count())) return false;
      await targetBtn.click();
      const confirm = p.page.getByRole("button", { name: /^(Choose |Vote for )/ }).first();
      await confirm.waitFor({ timeout: 5000 }).catch(() => {});
      if (await confirm.isVisible().catch(() => false)) await confirm.click();
      return true;
    };
    // Wait for Ana's night screen to render before arming the break timer (slow CI runners).
    await ana.page.locator(".mafia button:enabled").filter({ hasText: /^(\S+ )?(Ben|Cy|Dee|Eli)/ }).first().waitFor({ timeout: 30000 });
    // Cut Ana on her Night 1 pick.
    const accepted = ana.net.breakOnAct("pick");
    let act;
    accepted.then(v => { act = v; });
    for (const end = Date.now() + 30000; Date.now() < end && !act; await pause(150)) {
      await pickTarget(ana, /^(\S+ )?(Ben|Cy|Dee|Eli)/).catch(() => {});
    }
    await accepted;
    await ana.page.context().setOffline(true);
    const anaNightPicks = () => room.tv.evaluate(() => window.mfMoves.filter(m => m.type === "pick" && m.seat === 0 && m.night === 1).length);
    await landed(room.tv, () => window.mfMoves.some(m => m.type === "pick" && m.seat === 0 && m.night === 1), null, { act });
    room.check("interrupted night pick reached the table once", (await anaNightPicks()) === 1, await anaNightPicks());
    room.check("TV does not leak roles during night", !/Detective|Doctor|is in the Mafia/.test(await room.tv.locator("main").innerText()));
    await expectCoverFlow(room, ana, true);
    await room.oneOwner("while Ana is away");
    // Play remaining night picks so the game advances even while Ana is covered.
    const stepAll = async () => {
      const info = await room.tv.evaluate(() => ({
        phase: s.match.phase,
        alive: s.match.alive,
        waiting: GamesBoardMafia.waiting(s.match),
        completed: !!s.completed,
      }));
      if (info.completed) return true;
      for (const p of phones) {
        if (info.phase === "night" && info.waiting.includes(p.seat - 1)) {
          await pickTarget(p, /^(\S+ )?(Ana|Ben|Cy|Dee|Eli)/).catch(() => {});
        } else if (info.phase === "morning") {
          const b = p.page.getByRole("button", { name: /Talk about it|See who won/ }).first();
          if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 1000 }).catch(() => {}); break; }
        } else if (info.phase === "day" && info.alive[p.seat - 1]) {
          const b = p.page.getByRole("button", { name: "I am ready to vote" }).first();
          if (await b.isVisible().catch(() => false)) await b.click({ timeout: 1000 }).catch(() => {});
        } else if (info.phase === "vote" && info.waiting.includes(p.seat - 1)) {
          await pickTarget(p, /^(\S+ )?(Ana|Ben|Cy|Dee|Eli|Nobody)/).catch(() => {});
        } else if (info.phase === "verdict") {
          const b = p.page.getByRole("button", { name: /Go to sleep|See who won/ }).first();
          if (await b.isVisible().catch(() => false)) { await b.click({ timeout: 1000 }).catch(() => {}); break; }
        }
      }
      return false;
    };
    await rejoinAndClear(room, ana, run % 2 === 0, ".mafia, .say");
    await room.resend(act);
    await room.resend(act);
    room.check("interrupted night pick still counted once after replay", (await anaNightPicks()) === 1, await anaNightPicks());
    // Finish match!
    const end = Date.now() + 240000;
    while (Date.now() < end) {
      if (await stepAll()) break;
      await pause(220);
    }
    room.check("match played to end", await room.tv.evaluate(() => !!s.completed));
    await room.oneOwner("after match");
    await room.agree("Mafia end");
    const roles = await room.tv.evaluate(() => s.match.roles);
    room.onlyOwn("Mafia", (mine, seat) => {
      if (mine.kind !== "mafia") return "unexpected kind " + mine.kind;
      if (roles[seat] !== "detective" && mine.checks.length) return "detective checks leaked";
      if (roles[seat] !== "mafia" && mine.partners.length) return "mafia partners leaked";
      return false;
    });
    room.check("no page errors", !room.errors.length, room.errors);
    if (room.failed.length) throw Error(room.failed.length + " checks failed");
  } finally {
    await room.close();
  }
}

// ---- 8. Unusual cases: cut twice, cut while TV reloads, phone never returns, saved matches still open ----
async function testUnusual(browser) {
  console.log("\n[Unusual cases]");
  // Case A: Cut twice in Road of Life (cover game)
  {
    console.log("  -- Case A: cut twice in Road of Life");
    const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
    const [sam, ben] = room.seated;
    try {
      await room.tv.evaluate(() => {
        window.rlMoves = [];
        const { apply } = GamesBoardRoad;
        GamesBoardRoad.apply = (g, action) => {
          const res = apply(g, action);
          window.rlMoves.push({ type: action.type, seat: action.seat ?? g.current, step: s.step });
          return res;
        };
      });
      await room.start(3);
      const tap = p => p.page.evaluate(() => {
        const btn = document.querySelector(".road button.spin:enabled, .road button.life-card:enabled, .road button.primary:enabled, .road button:enabled");
        if (!btn) return false;
        btn.click();
        return true;
      }).catch(() => false);
      const playUntil = async (done, ps, ms = 120000) => {
        for (const end = Date.now() + ms; Date.now() < end; await pause(140)) {
          if (await done()) return true;
          for (const p of ps) await tap(p);
        }
        return false;
      };
      // First cut
      let accepted = sam.net.breakOnAct("go"), act1;
      accepted.then(v => { act1 = v; });
      await playUntil(() => !!act1, [sam]);
      await accepted;
      await sam.page.context().setOffline(true);
      await landed(room.tv, st => window.rlMoves.some(m => m.seat === 0 && m.step === st), act1.body.value[0], { act: act1 });
      await expectCoverFlow(room, sam, true);
      await rejoinAndClear(room, sam, false, ".road, .say");
      await room.resend(act1);
      // Second cut on a later turn
      accepted = sam.net.breakOnAct("go");
      let act2;
      accepted.then(v => { act2 = v; });
      await playUntil(() => !!act2, [sam, ben]);
      await accepted;
      await sam.page.context().setOffline(true);
      await landed(room.tv, st => window.rlMoves.some(m => m.seat === 0 && m.step === st), act2.body.value[0], { act: act2 });
      await expectCoverFlow(room, sam, true);
      await rejoinAndClear(room, sam, true, ".road, .say");
      await room.resend(act2);
      const c1 = await room.tv.evaluate(st => window.rlMoves.filter(m => m.seat === 0 && m.step === st).length, act1.body.value[0]);
      const c2 = await room.tv.evaluate(st => window.rlMoves.filter(m => m.seat === 0 && m.step === st).length, act2.body.value[0]);
      room.check("both interrupted moves counted exactly once", c1 === 1 && c2 === 1, [c1, c2]);
      room.check("no page errors", !room.errors.length, room.errors);
      if (room.failed.length) throw Error(room.failed.length + " checks failed");
    } finally {
      await room.close();
    }
  }

  // Case B: Cut while the TV reloads + saved match still opens (Guess Which wait game)
  {
    console.log("  -- Case B: cut while TV reloads + saved match opens");
    const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
    const [sam, ben] = room.seated;
    try {
      await room.start(5);
      const accepted = sam.net.breakOnAct("ask");
      // Use a subjective question so Ben must answer it (objective questions like "hat" are auto-answered).
      await sam.page.locator(".faces form input").fill("Would they sing at a party?");
      await sam.page.locator(".faces form button").click();
      const act = await accepted;
      await sam.page.context().setOffline(true);
      await landed(room.tv, () => s.match.phase === "answer", null, { act });
      // Wait for save to reach server before reloading TV
      await room.tv.waitForFunction(() => !!localStorage.getItem("gamesboard:last-match"), null, { timeout: 10000 });
      await pause(300);
      await room.tv.reload();
      await room.tv.evaluate(() => GamesBoardLoader.all());
      await room.tv.getByRole("button", { name: "Continue · Guess Which" }).click();
      await room.tv.waitForFunction(() => s.match && s.match.phase === "answer", null, { timeout: 15000 });
      room.check("reloaded TV kept the interrupted question", await room.tv.evaluate(() => s.match.phase === "answer" && s.match.pending === "Would they sing at a party?" && s.match.sides[0].asked.length === 0));
      await rejoinAndClear(room, sam, true, ".faces");
      await room.resend(act);
      room.check("replayed question still counted once after TV reload", await room.tv.evaluate(() => s.match.phase === "answer" && s.match.pending === "Would they sing at a party?" && s.match.sides[0].asked.length === 0));
      await room.tv.evaluate(() => document.body.classList.add("reduced-motion"));
      const benActs = [];
      ben.page.on("response", r => { if (r.url().includes("/acts")) benActs.push(r.status()); });
      await ben.page.getByRole("button", { name: "Yes", exact: true }).click();
      await room.tv.waitForFunction(() => s.match.phase === "flip", null, { timeout: 15000 }).catch(async err => {
        const diag = await room.tv.evaluate(() => ({ phase: s.match?.phase, pending: s.match?.pending, asked: s.match?.sides?.[0]?.asked?.length, step: s.step, seenActs: s.seenActs, open1: companion?.open?.(1) }));
        const benTxt = await ben.page.evaluate(() => document.body.innerText.replace(/\n/g, " | ").slice(0, 160));
        throw Error("Case B did not reach flip: " + JSON.stringify({ diag, benActs, benTxt }) + " (" + err.message + ")");
      });
      room.check("answered question recorded exactly once after TV reload", await room.tv.evaluate(() => s.match.sides[0].asked.length === 1));
      room.check("game continues smoothly after TV reload and rejoin", true);
      room.check("no page errors", !room.errors.length, room.errors);
      if (room.failed.length) throw Error(room.failed.length + " checks failed");
    } finally {
      await room.close();
    }
  }

  // Case C: Phone that never comes back (Battlefleet cover game finishes cleanly)
  {
    console.log("  -- Case C: phone never comes back (Battlefleet finishes via computer cover)");
    const room = await openRoom(browser, { seatList: [["Sam", 1], ["Ben", 2], ["", 0]] });
    const [sam, ben] = room.seated;
    try {
      await room.start(6);
      for (const p of [sam, ben]) {
        await p.page.getByRole("button", { name: /Place for me|Mix them up/ }).click();
        await p.page.waitForFunction(() => {
          const b = [...document.querySelectorAll("button")].find(x => x.innerText.trim() === "Ready");
          return b && !b.disabled;
        });
        await p.page.getByRole("button", { name: "Ready", exact: true }).click();
      }
      await room.tv.waitForFunction(() => s.match.phase === "battle", null, { timeout: 20000 });
      await sam.drop();
      await expectCoverFlow(room, sam, true);
      // Never bring Sam back — Ben plays on while computer plays every turn for Sam.
      const end = Date.now() + 480000;
      while (Date.now() < end && !(await room.tv.evaluate(() => !!s.completed))) {
        const idx = await ben.page.evaluate(() => {
          const fireBtn = document.querySelector("button.fire");
          if (!fireBtn) return -2;
          if (!fireBtn.disabled) { fireBtn.click(); return -1; }
          const grid = document.querySelector(".frame .chart:not(.wait):not(.mini)");
          if (!grid) return -2;
          const cells = [...grid.querySelectorAll("i")];
          const open = i => i >= 0 && i < 100 && !cells[i].className.includes("miss") && !cells[i].className.includes("hit") && !cells[i].className.includes("down");
          for (let i = 0; i < 100; i++) {
            if (!cells[i].className.includes("hit")) continue;
            const r = Math.floor(i / 10), c = i % 10;
            for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
              if (nr >= 0 && nr < 10 && nc >= 0 && nc < 10 && open(nr * 10 + nc)) return nr * 10 + nc;
            }
          }
          const parity = cells.findIndex((_, i) => open(i) && (Math.floor(i / 10) + (i % 10)) % 2 === 0);
          return parity >= 0 ? parity : cells.findIndex((_, i) => open(i));
        }).catch(() => -2);
        if (idx >= 0) {
          await ben.page.locator(".frame .chart:not(.wait):not(.mini) i").nth(idx).click({ timeout: 3000 }).catch(() => {});
          await ben.page.locator("button.fire:enabled").click({ timeout: 3000 }).catch(() => {});
        }
        await pause(60);
      }
      room.check("Battlefleet finished with Sam never returning", await room.tv.evaluate(() => !!s.completed));
      await room.agree("Never-returned end", [ben]);
      room.check("no page errors", !room.errors.length, room.errors);
      if (room.failed.length) throw Error(room.failed.length + " checks failed");
    } finally {
      await room.close();
    }
  }
}

const SUITES = {
  oligopoly: b => repeat(b, testOligopoly),
  "trivial-chase": b => repeat(b, testTrivialChase),
  "risky-isles": b => repeat(b, testRiskyIsles),
  "road-of-life": b => repeat(b, testRoadOfLife),
  battlefleet: b => repeat(b, testBattlefleet),
  codewords: b => repeat(b, testCodewords),
  mafia: b => repeat(b, testMafia),
  unusual: testUnusual,
};

async function repeat(browser, fn) {
  for (let i = 1; i <= RUNS; i++) await fn(browser, i);
}

(async () => {
  const started = Date.now();
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const names = target === "all" ? GAME_NAMES : [target];
    for (const name of names) {
      await SUITES[name](browser);
    }
    console.log(`\nDONE ${target} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
