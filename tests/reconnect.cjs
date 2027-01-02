// Run with node tests/reconnect.cjs, or add "cover" or "wait" for one half. Two whole matches on the real relay in Edge. The player whose
// turn it is loses the network at the worst moment: the room has taken the move, but the phone never hears so.
// In You Know the computer covers the empty chair. Guess Which has to wait. A phone comes back to the same seat and both matches finish.
// Set SHOTS to a folder to keep pictures of the TV and the phones.
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("./browser.cjs");
const part = process.argv[2], shots = process.env.SHOTS;
const pause = ms => new Promise(done => setTimeout(done, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const failed = [];
// Every check is reported, so that one failure does not hide the rest.
function check(name, ok, detail = "") {
  console.log((ok ? "  ok    " : "  FAIL  ") + name + (ok || detail === "" ? "" : " · " + (typeof detail === "string" ? detail : JSON.stringify(detail))));
  if (!ok) failed.push(name);
}

// The Wi-Fi between one phone and the room. It keeps everything the phone was sent, and can break at an exact moment.
async function wifi(room) {
  const open = new Set(), heard = [];
  const net = { heard, down:false, breakAfter:null, broke:null };
  const server = http.createServer((req, res) => {
    const sent = [];
    req.on("data", bytes => sent.push(bytes));
    req.on("error", () => {});
    req.on("end", () => {
      const body = Buffer.concat(sent), onward = () => http.request(room.origin + req.url, { method:req.method, headers:req.headers });
      const up = onward();
      up.on("error", () => res.destroy());
      up.on("response", answer => {
        const got = [];
        answer.on("data", bytes => got.push(bytes));
        answer.on("error", () => res.destroy());
        answer.on("end", () => {
          if (net.down) return res.destroy();
          const asked = req.url.slice(room.pathname.length), text = Buffer.concat(got);
          if (net.breakAfter && asked === "acts" && answer.statusCode === 204) {
            const act = JSON.parse(body);
            if (net.breakAfter.includes(act.kind)) {
              net.cut();
              // The network may also deliver the same message twice.
              const twice = onward();
              twice.on("error", () => {});
              twice.on("response", again => again.resume());
              twice.end(body);
              net.breakAfter = null;
              return net.broke({ ...act, headers:{ "X-Player":req.headers["x-player"], "Content-Type":"application/json" } });
            }
          }
          if (answer.statusCode === 200 && /^state/.test(asked)) heard.push({ seat:+new URL(req.url, room).searchParams.get("seat"), view:JSON.parse(text) });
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
  // Resolves with the message once the room has accepted it and the phone has been cut off.
  net.breakOn = (...kinds) => new Promise((done, fail) => {
    net.breakAfter = kinds;
    net.broke = done;
    setTimeout(() => fail(Error("No " + kinds.join(" or ") + " was sent")), 60000).unref();
  });
  net.close = () => { server.closeAllConnections(); server.close(); };
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  net.url = "http://127.0.0.1:" + server.address().port + room.pathname;
  return net;
}

const relay = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
relay.stderr.pipe(process.stderr);
(async () => {
  let browser;
  const nets = [];
  try {
    const url = new URL((await new Promise(done => relay.stdout.once("data", done))).toString().trim()), room = new URL("./", url.origin + url.pathname);
    const key = url.hash.slice(1), errors = [];
    const ask = (what, options = {}) => fetch(new URL(what, room), options);
    const seats = async () => (await ask("seats", { headers:{ "X-Host":key } })).json();
    browser = await chromium.launch({ channel:"msedge" });
    const open = async (address, viewport) => {
      const page = await (await browser.newContext({ viewport })).newPage();
      page.setDefaultTimeout(30000);
      page.on("pageerror", e => errors.push(e.stack));
      await page.goto(address);
      return page;
    };
    const tv = await open(url.href, { width:1920, height:1080 });
    // What the TV gave the room for each seat, by message number.
    const published = new Map();
    tv.on("request", request => {
      if (request.method() !== "POST" || new URL(request.url()).pathname !== room.pathname + "state") return;
      const state = request.postDataJSON();
      published.set(state.id, state);
    });
    await tv.evaluate(() => GamesBoardLoader.all());
    const phone = async (name, seat) => {
      const net = await wifi(room);
      nets.push(net);
      const page = await open(net.url, { width:390, height:844 });
      const player = { name, seat, net, page,
        drop:async () => { net.cut(); await page.context().setOffline(true); },
        back:async reload => {
          net.down = false;
          await page.context().setOffline(false);
          if (reload) await page.reload();
        } };
      if (!seat) return player;
      await page.locator("#name").fill(name);
      await page.locator(`#seats [data-seat="${seat}"]:enabled`).click();
      await page.locator("#join").click();
      await tv.waitForFunction(([name, seat]) => phoneNames[seat - 1] === name, [name, seat]);
      return player;
    };
    const picture = async (page, name) => { if (shots) await page.screenshot({ path:path.join(shots, name + ".png") }); };
    const message = () => tv.evaluate(() => document.querySelector(".cover-bar")?.innerText || "");
    // Waits for the TV to say something that fits, and gives back what it said last.
    const says = async (pattern, ms) => {
      const end = Date.now() + ms;
      let text;
      do {
        text = await message();
        if (pattern.test(text)) break;
        await pause(200);
      } while (Date.now() < end);
      return text;
    };
    // Large enough for a sofa, and inside the top bar, so that it never covers the board or the buttons.
    const easyToRead = async () => {
      const seen = await tv.evaluate(() => {
        const bar = document.querySelector(".cover-bar"), at = bar?.getBoundingClientRect(), top = document.querySelector("header");
        return bar && { size:parseFloat(getComputedStyle(bar).fontSize), below:at.bottom - top.getBoundingClientRect().bottom,
          hides:[...top.querySelectorAll("button:not(.help-open), .brand")].filter(b => { const r = b.getBoundingClientRect(); return r.left < at.right && r.right > at.left; }).length };
      });
      check("the message is easy to read and leaves the board free", seen && seen.size >= 20 && seen.below <= 0 && !seen.hides, seen);
    };
    const start = async game => {
      await tv.evaluate(game => intro(game), game);
      await tv.locator(".setup-start").click();
      await tv.waitForFunction(() => Number.isInteger(s.step) && !s.completed);
    };
    // One token holds the seat, and a stranger's phone gets neither the seat nor a look at its page.
    async function oneOwner(label, claims, stranger) {
      const token = "Z".repeat(32), headers = { "X-Player":token, "Content-Type":"application/json" };
      const list = await seats();
      check(label + ": each seat has the owner it started with", same(list.map(p => [p.seat, p.claim]), claims), list);
      const taking = await ask("lobby", { method:"POST", headers, body:JSON.stringify({ seat:1, name:"Zed", ready:true, badge:0 }) });
      check(label + ": a second phone cannot take the seat", taking.status === 409, taking.status);
      const peek = await (await ask("state?seat=1&last=", { headers })).json();
      check(label + ": a second phone cannot read the seat's page", peek.dashboard === null && !peek.controls.length, peek);
      const act = await ask("acts", { method:"POST", headers, body:JSON.stringify({ seat:1, kind:"next", value:[0] }) });
      check(label + ": a second phone cannot play for the seat", act.status === 409 || act.status === 403, act.status);
      if (stranger) check(label + ": the seat is not offered to a new phone", await stranger.page.locator('#seats [data-seat="1"]').isDisabled());
    }
    // Every message a phone was sent, against what the TV published for that seat.
    function onlyOwn(label, players, hidden) {
      let views = 0;
      const wrong = [];
      for (const { name, seat, net } of players) for (const { seat:asked, view } of net.heard) {
        const state = published.get(view.id), mine = view.dashboard;
        if (!mine) continue;
        views++;
        if (!state) { wrong.push([name, view.id, "never published"]); continue; }
        if (asked !== seat || !same(mine, state.dashboards[seat]) || mine.seat !== undefined && mine.seat !== seat - 1) wrong.push([name, asked, view.id]);
        const leak = hidden(mine, seat - 1, state);
        if (leak) wrong.push([name, view.id, leak]);
      }
      check(label + ": no phone was ever sent anyone else's secrets", !wrong.length && views > 0, wrong.slice(0, 3));
      return views;
    }
    async function agree(label, players, winner) {
      await Promise.all(players.map(p => p.page.waitForFunction(() => /wins?!/.test(document.querySelector("main")?.innerText || document.body.innerText), null, { timeout:15000 }).catch(() => {})));
      const shown = await tv.evaluate(() => ({ winners:s.winners, headline, completed:s.completed, winner:s.match.result ? s.match.result.winner : s.match.winner }));
      check(label + ": the TV finished with the right winner", shown.completed && same(shown.winners, [winner + 1]) && shown.winner === winner, shown);
      // The TV sends the result a moment after it shows it, so give the room time to receive it.
      let room;
      for (const until = Date.now() + 20000; ;) {
        room = await (await ask("state?seat=0&last=")).json();
        if (room.headline === shown.headline || Date.now() > until) break;
        await new Promise(done => setTimeout(done, 200));
      }
      check(label + ": the room has the same result", same(room.winners, shown.winners) && room.headline === shown.headline, room);
      for (const { name, seat, page, net } of players) {
        const last = net.heard.at(-1).view, text = await page.evaluate(() => document.body.innerText);
        check(label + ": " + name + "'s phone has the same result", same(last.winners, shown.winners) && last.headline === shown.headline &&
          text.includes(shown.headline) && /You win!/.test(text) === (seat === winner + 1), [last.headline, last.winners, text.slice(0, 200)]);
      }
      const save = await ask("save", { headers:{ "X-Host":key } });
      check(label + ": no unfinished match is left behind", (await save.text()) === "" && await tv.evaluate(() => !localStorage.getItem("gamesboard:last-match")));
    }

    const sam = await phone("Sam", 1), ben = await phone("Ben", 2), stranger = await phone("", 0), all = [sam, ben, stranger];
    const claims = (await seats()).map(p => [p.seat, p.claim]);
    const resend = act => ask("acts", { method:"POST", headers:act.headers, body:JSON.stringify({ seat:act.seat, kind:act.kind, value:act.value }) });

    if (part !== "wait") {
      console.log("You Know: the computer covers");
      await tv.evaluate(() => {
        localStorage.setItem("gamesboard:yk-rules", JSON.stringify({ hand:Math.min(...GamesBoardKnow.HANDS) }));
        window.moves = [];
        const { apply } = GamesBoardKnow;
        GamesBoardKnow.apply = (g, action, random) => {
          const next = apply(g, action, random);
          window.moves.push({ tick:g.tick, type:action.type, seat:action.seat ?? g.current, card:action.card, cards:next.hands.flat().length + next.pile.length + next.deck.length });
          return next;
        };
      });
      await start(7);
      const total = await tv.evaluate(() => s.match.hands.flat().length + s.match.pile.length + s.match.deck.length);
      // Plays whatever the phone offers.
      const tap = player => player.page.evaluate(() => {
        const root = document.querySelector(".know.mine"), press = b => { b?.click(); return !!b; };
        if (!root || document.querySelector("#play").hidden) return false;
        const find = q => [...root.querySelectorAll(q)].find(b => !b.disabled);
        const choice = find(".moves .inks button") || find(".moves .pair button") || [...root.querySelectorAll(".moves button.primary:enabled")].find(b => /^Play /.test(b.innerText));
        return press(choice || find(".strip button") || find(".moves button:not(.shout,.grab)"));
      }).catch(() => false);
      const playUntil = async (done, players, ms = 150000) => {
        for (const end = Date.now() + ms; Date.now() < end; await pause(120)) {
          if (await done()) return true;
          for (const player of players) await tap(player);
        }
        return false;
      };
      const moves = () => tv.evaluate(() => window.moves);
      const accepted = sam.net.breakOn("play", "draw");
      let act;
      accepted.then(value => { act = value; });
      await playUntil(() => act, [sam, ben]);
      await accepted;
      await sam.page.context().setOffline(true);
      const counted = async () => (await moves()).filter(m => m.seat === 0 && m.tick === act.value[0]);
      await playUntil(async () => (await counted()).length, [ben], 5000);
      check("the interrupted move reached the table", (await counted()).length === 1 && (await counted())[0].type === act.kind, await counted());
      const early = await says(/Sam/, 17000);
      check("the TV says who is missing before the computer steps in", /Sam/.test(early), early || "nothing");
      await picture(tv, "cover-1-dropped-tv");
      await picture(sam.page, "cover-1-dropped-phone");
      await tv.waitForFunction(() => isCovered(0));
      const covering = await says(/Sam’s phone dropped out.*computer is playing for them.*rejoin with the same phone/i, 6000);
      check("the TV says the computer is playing and how to come back", /Sam’s phone dropped out.*computer is playing for them.*rejoin with the same phone/i.test(covering), covering || "nothing");
      await easyToRead();
      await picture(tv, "cover-2-covered-tv");
      const before = (await moves()).length;
      const played = await playUntil(async () => (await moves()).slice(before).some(m => m.seat === 0) || tv.evaluate(() => s.completed), [ben], 90000);
      check("the computer played on for Sam", played);
      check("no hand was shown on the TV", await tv.evaluate(() => !document.querySelector(".yk-hand")));
      await picture(tv, "cover-3-playing-on-tv");
      await oneOwner("while Sam is away", claims, stranger);
      await sam.back(false);
      await sam.page.waitForFunction(() => document.querySelector(".know, .spectator") && !/Reconnecting/.test(document.body.innerText));
      const gone = await says(/^$/, 8000);
      check("the message goes when Sam is back", gone === "", gone);
      await sam.page.locator(".know").waitFor();
      check("Sam's phone has no old warning left", !/Connection lost|Not sent/.test(await sam.page.evaluate(() => document.body.innerText)));
      await picture(tv, "cover-4-back-tv");
      await picture(sam.page, "cover-4-back-phone");
      await resend(act);
      await resend(act);
      check("the match was played to the end", await playUntil(() => tv.evaluate(() => !!s.completed), [sam, ben], 480000), (await moves()).length + " moves");
      check("the interrupted move counted once", (await counted()).length === 1, await counted());
      check("no card was lost or doubled", (await moves()).every(m => m.cards === total));
      await oneOwner("after the match", claims);
      await agree("the end", [sam, ben], await tv.evaluate(() => s.match.result.winner));
      await picture(tv, "cover-5-finished-tv");
      const views = onlyOwn("You Know", all, (mine, seat, state) => {
        const extra = Object.keys(mine).filter(k => !["kind","seat","rules","pending","jumps","mayKeep","hit","tick","phase","current","dir","color","exposed","round","target","result","top","hand","drawn","canCall","called","news","count","event","shown","doubt","players","whose"].includes(k));
        if (extra.length) return extra;
        if (state.covered.includes(seat + 1)) return "a covered seat's page";
        if (mine.drawn !== null && (mine.current !== seat || !mine.hand.includes(mine.drawn))) return "a drawn card";
        if (mine.jumps.some(id => !mine.hand.includes(id))) return "a card to jump in with";
        if (typeof mine.event.passed === "number" && !mine.hand.includes(mine.event.passed) && mine.event.tick === mine.tick) return "a passed card";
        // The rules show a hand to the player who doubted it, and to nobody else.
        if (mine.shown && Object.values(state.dashboards).filter(d => d.shown).length !== 1) return "a shown hand";
        return mine.players.some(p => Object.keys(p).join() !== "name,cards,score,color") && "a player's cards";
      });
      check("a phone without a seat was sent no private page", stranger.net.heard.every(({ view }) => view.dashboard === null && !view.controls.length));
      console.log("  " + (await moves()).length + " moves, " + views + " private pages checked");
    }

    if (part !== "cover") {
      console.log("Guess Which: the match waits");
      all.forEach(p => { p.net.heard.length = 0; });
      await tv.evaluate(() => {
        for (const key of ["bestof", "autoflip", "pickmode", "deck"]) localStorage.removeItem("gamesboard:gw-" + key);
        window.moves = [];
        const { apply } = GamesBoardOdd;
        GamesBoardOdd.apply = (g, action, random) => {
          const next = apply(g, action, random);
          window.moves.push({ type:action.type, side:GamesBoardOdd.actor(g), text:action.text, face:action.face });
          return next;
        };
      });
      await start(5);
      const secrets = await tv.evaluate(() => s.match.sides.map(side => side.secret)), names = await tv.evaluate(() => GamesBoardOdd.names(s.match));
      const count = type => tv.evaluate(type => window.moves.filter(m => m.type === type && m.side === 0).length, type);
      const phase = (phase, current) => tv.waitForFunction(([phase, current]) => s.match.phase === phase && s.match.current === current && !companion.view(0).busy, [phase, current]);
      const question = async (player, text) => {
        await player.page.locator(".faces form input").fill(text);
        await player.page.locator(".faces form button").click();
      };
      // Only Ben can answer this one, so afterwards the match needs Sam again.
      let accepted = sam.net.breakOn("ask");
      await question(sam, "Would they sing at a party?");
      const asked = await accepted;
      await sam.page.context().setOffline(true);
      await phase("answer", 0);
      check("the interrupted question was asked", await count("ask") === 1, await count("ask"));
      await ben.page.getByRole("button", { name:"Yes", exact:true }).click();
      await phase("flip", 0);
      const step = await tv.evaluate(() => s.step);
      const waiting = await says(/Waiting for Sam.*reopen/i, 20000);
      check("the TV says it is waiting for Sam and what to do", /Waiting for Sam.*reopen/i.test(waiting), waiting || "nothing");
      await picture(tv, "wait-1-dropped-tv");
      await picture(sam.page, "wait-1-dropped-phone");
      // Ben goes too.
      await ben.drop();
      const both = await says(/Sam and Ben/, 20000);
      check("the TV names both when two are missing", /Sam and Ben/.test(both), both || "nothing");
      await easyToRead();
      await picture(tv, "wait-2-both-tv");
      await ben.back(false);
      const one = await says(/^(?!.*Ben).*Sam/, 8000);
      check("only Sam is named once Ben is back", /Sam/.test(one) && !/Ben/.test(one), one || "nothing");
      // Long enough for the room to stop counting the phone as online.
      await tv.waitForFunction(() => !phoneNames[0]);
      await pause(2500);
      const late = await message();
      check("the message is still there after a long wait", /Waiting for Sam/.test(late), late || "nothing");
      check("the match waited for Sam", await tv.evaluate(step => s.step === step && s.match.phase === "flip" && s.match.current === 0 && player(0).endsWith("Sam"), step));
      check("no mystery face was shown on the TV", await tv.evaluate(() => !document.querySelector(".gw-secret")));
      await picture(tv, "wait-3-long-tv");
      await oneOwner("while Sam is away", claims, stranger);
      await sam.back(true);
      await sam.page.getByRole("button", { name:"Done", exact:true }).waitFor();
      const gone = await says(/^$/, 8000);
      check("the message goes when Sam is back", gone === "", gone);
      check("Sam's phone has the same mystery face", (await sam.page.locator(".secret b").innerText()) === names[secrets[0]]);
      await picture(tv, "wait-4-back-tv");
      await picture(sam.page, "wait-4-back-phone");
      await resend(asked);
      await resend(asked);
      await sam.page.getByRole("button", { name:"Done", exact:true }).click();
      await phase("ask", 1);
      await question(ben, "Do they wear glasses?");
      await phase("answer", 1);
      await sam.page.getByRole("button", { name:await tv.evaluate(() => GamesBoardOdd.ai(s.match).yes ? "Yes" : "No"), exact:true }).click();
      await phase("ask", 0);
      check("the interrupted question counted once", await count("ask") === 1 && await tv.evaluate(() => s.match.sides[0].asked.length) === 1, await count("ask"));
      // The last move of the match is cut off too. The phone comes back to a finished match.
      accepted = sam.net.breakOn("guess");
      await question(sam, names[secrets[1]]);
      await sam.page.getByRole("button", { name:"Guess " + names[secrets[1]] }).click();
      const guess = await accepted;
      await sam.page.context().setOffline(true);
      // Sam started, so Ben has one last guess, which misses.
      await tv.waitForFunction(() => s.match.reply && s.match.current === 1);
      await ben.page.getByRole("heading", { name:"One last guess!" }).waitFor();
      await ben.page.locator(".crowd button").nth(await tv.evaluate(() => s.match.sides[1].flipped.findIndex((down, id) => !down && id !== s.match.sides[0].secret))).click();
      await ben.page.getByRole("button", { name:/^Guess / }).click();
      await tv.waitForFunction(() => s.completed);
      await sam.back(false);
      await resend(guess);
      await agree("the end", [sam, ben], 0);
      check("the winning guess counted once", await count("guess") === 1 && same(await tv.evaluate(() => s.match.scores), [1, 0]));
      check("the message does not outlive the match", await message() === "", await message());
      await oneOwner("after the match", claims);
      await picture(tv, "wait-5-finished-tv");
      const views = onlyOwn("Guess Which", all, (mine, seat) => {
        const extra = Object.keys(mine).filter(k => !["kind","mark","busy","pack","solo","phase","seat","current","actor","names","round","bestOf","scores","secret","photos","flipped","left","asked","ideas","pending","last","hint","guess","reply","finish","whose"].includes(k));
        if (extra.length) return extra;
        return mine.secret !== secrets[seat] && "a mystery face" || mine.guess && "the answer before the end";
      });
      check("a phone without a seat was sent no private page", stranger.net.heard.every(({ view }) => view.dashboard === null && !view.controls.length));
      console.log("  " + views + " private pages checked");
    }
    check("no page reported an error", !errors.length, errors);
    if (failed.length) throw Error(failed.length + " checks failed");
    console.log("Reconnecting passed");
  } finally {
    await browser?.close();
    nets.forEach(net => net.close());
    relay.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
