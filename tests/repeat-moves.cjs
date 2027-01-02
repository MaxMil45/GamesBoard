// Tests repeated phone actions across the seven remaining games through the real server.py relay
// and real index.html TV accept path (headless Edge).
// Run with: node tests/repeat-moves.cjs
// Set CHECK_MODE=prove to print every fault found without failing (used before the fix).
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("./browser.cjs");

const pause = ms => new Promise(done => setTimeout(done, ms));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const failed = [];
const results = [];
const proveOnly = process.env.CHECK_MODE === "prove";

function check(name, ok, detail = "") {
  const line = (ok ? "  ok    " : "  FAIL  ") + name + (ok || detail === "" ? "" : " · " + (typeof detail === "string" ? detail : JSON.stringify(detail)));
  console.log(line);
  results.push({ name, ok, detail });
  if (!ok) failed.push(name);
}

// Start a real RoomServer backed by a temp save file, keeping the same ROOM and HOST_KEY across restarts.
function startRelay({ room, key, saveFile, port = 0 }) {
  const code = `
import json, server
from pathlib import Path
server.ROOM = ${JSON.stringify(room)}
server.HOST_KEY = ${JSON.stringify(key)}
server.save_path = Path(${JSON.stringify(saveFile)})
server.room_save = server.load_save(server.save_path)
httpd = server.RoomServer(('127.0.0.1', ${port}), server.Relay)
print(json.dumps({'port': httpd.server_port, 'room': server.ROOM, 'key': server.HOST_KEY}), flush=True)
httpd.serve_forever()
`;
  const proc = spawn("python", ["-u", "-c", code], { windowsHide: true });
  proc.stderr.pipe(process.stderr);
  return new Promise((resolve, reject) => {
    proc.once("error", reject);
    proc.stdout.once("data", buf => {
      try {
        const info = JSON.parse(buf.toString().trim());
        resolve({
          proc,
          ...info,
          roomUrl: new URL(`http://127.0.0.1:${info.port}${info.room}`),
          tvUrl: `http://127.0.0.1:${info.port}${info.room}tv#${info.key}`,
          stop: () => new Promise(done => {
            if (proc.exitCode !== null) return done();
            proc.once("exit", done);
            proc.kill();
          }),
        });
      } catch (e) {
        reject(e);
      }
    });
  });
}

(async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gamesboard-repeat-"));
  const saveFile = path.join(tmpDir, "match.json");
  const room = "/" + crypto.randomBytes(4).toString("hex") + "/";
  const key = crypto.randomBytes(16).toString("hex");
  let relay = await startRelay({ room, key, saveFile });
  let browser;
  const errors = [];

  try {
    const ask = (what, options = {}) => fetch(new URL(what, relay.roomUrl), options);
    const postJson = (what, body, headers = {}) => ask(what, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
    const getState = async (seat = 0, headers = {}) => {
      const res = await ask(`state?seat=${seat}&last=`, { headers });
      return res.status === 200 ? res.json() : null;
    };
    // Send one phone-style action by clicking a real phone page button when needed, or capturing the real payload.
    browser = await chromium.launch({ channel: "msedge" });
    const tvCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const tv = await tvCtx.newPage();
    tv.setDefaultTimeout(20000);
    tv.on("pageerror", e => errors.push(e.stack));
    await tv.goto(relay.tvUrl);
    await tv.evaluate(() => GamesBoardLoader.all());

    // Helper: open a real phone page for a seat and intercept the exact JSON body it sends to /acts or /moves.
    const openPhone = async (seat, name) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", e => errors.push(e.stack));
      const sent = [];
      page.on("request", req => {
        if (req.method() !== "POST") return;
        const p = new URL(req.url()).pathname;
        if (p === relay.room + "acts" || p === relay.room + "moves") {
          sent.push({ kind: p.endsWith("acts") ? "acts" : "moves", body: req.postDataJSON(), token: req.headers()["x-player"] });
        }
      });
      await page.goto(relay.roomUrl.href);
      await page.locator("#name").fill(name);
      await page.locator(`#seats [data-seat="${seat}"]:enabled`).click();
      await page.locator("#join").click();
      await tv.waitForFunction(([n, s]) => phoneNames[s - 1] === n, [name, seat]);
      return {
        seat, name, page, ctx, sent,
        headers: async () => ({ "X-Player": await page.evaluate(() => localStorage.getItem("gamesboard-token")) }),
        lastSent: type => sent.filter(x => x.kind === type).at(-1),
        clearSent: () => { sent.length = 0; },
        resend: async entry => postJson(entry.kind, entry.body, { "X-Player": entry.token }),
        close: () => ctx.close(),
      };
    };

    const releaseAll = async () => {
      const seatsRes = await ask("seats", { headers: { "X-Host": key } });
      if (seatsRes.ok) {
        const list = await seatsRes.json();
        for (const s of list) {
          await postJson("release", { seat: s.seat, claim: s.claim }, { "X-Host": key });
        }
      }
      await postJson("allow", {}, { "X-Host": key });
      await pause(150);
    };

    const startGame = async (gameId, playerCount = 2) => {
      await tv.evaluate(([id, count]) => {
        localStorage.setItem("gamesboard:reduced-motion", "1");
        document.body.classList.add("reduced-motion");
        if (id === 0) localStorage.removeItem("gamesboard:confirm");
        if (id === 1) { localStorage.setItem("gamesboard:quiz-style", "wheel"); localStorage.removeItem("gamesboard:timer"); }
        if (id === 2) { localStorage.setItem("strategy:2length", "0"); localStorage.setItem("strategy:2quick", "0"); }
        if (id === 4) { localStorage.setItem("strategy:4length", "0"); localStorage.setItem("strategy:4draft", "1"); localStorage.setItem("strategy:4deploy", "0"); }
        if (id === 6) { localStorage.setItem("battlefleet:salvo", "0"); localStorage.setItem("battlefleet:confirm", "0"); }
        if (id === 8) { localStorage.setItem("gamesboard:mf-talk", "0"); localStorage.setItem("gamesboard:mf-voice", "0"); }
        intro(id);
      }, [gameId, playerCount]);
      await tv.locator(".setup-start").click();
      await tv.waitForFunction(id => game === id && Number.isInteger(s.step) && !s.completed, gameId);
      await pause(300);
    };

    // Wait for TV to drain queued acts.
    const waitDrain = () => pause(350);

    // -----------------------------------------------------------------------
    // 1. CODEWORDS (game 0)
    // -----------------------------------------------------------------------
    console.log("Codewords:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      const p3 = await openPhone(3, "Cleo");
      await startGame(0, 2);

      // Lead: Sam taps "I’ll give the clues"
      await p1.page.getByRole("button", { name: "I’ll give the clues" }).waitFor();
      await p1.page.getByRole("button", { name: "I’ll give the clues" }).click();
      await tv.waitForFunction(() => s.givers && s.givers[0]?.seat === 0);
      const leadMsg = p1.lastSent("acts");
      await Promise.all([p1.resend(leadMsg), p1.resend(leadMsg)]);
      await waitDrain();
      check("Codewords lead: repeat counts once", await tv.evaluate(() => s.givers[0].seat === 0));

      // Clue: Sam gives a valid clue (guaranteed not on board)
      const clueWord = "ZYMURGY";
      await p1.page.locator(".codewords form input").fill(clueWord);
      await p1.page.getByRole("button", { name: "Give clue" }).click();
      await tv.waitForFunction(() => s.match.phase === "guess");
      const clueMsg = p1.lastSent("acts");
      const stepAfterClue = await tv.evaluate(() => s.step);
      await Promise.all([p1.resend(clueMsg), p1.resend(clueMsg)]);
      await waitDrain();
      await pause(300);
      await p1.resend(clueMsg);
      await waitDrain();
      check("Codewords clue: repeat at once and after pause counts once",
        await tv.evaluate(step => s.step === step && s.match.log.filter(l => /ZYMURGY/i.test(l)).length === 1, stepAfterClue),
        await tv.evaluate(() => ({ step: s.step, log: s.match.log })));

      // Guess: Cleo taps a safe unrevealed card of Team 1
      const safeIdx = await tv.evaluate(() => s.match.key.findIndex((r, i) => r === 0 && !s.match.revealed[i]));
      const safeWord = await tv.evaluate(i => s.match.board[i], safeIdx);
      await p3.page.locator(".codewords .words button").nth(safeIdx).waitFor();
      await p3.page.locator(".codewords .words button").nth(safeIdx).click();
      await p3.page.getByRole("button", { name: "Reveal " + safeWord }).click();
      await tv.waitForFunction(i => s.match.revealed[i], safeIdx);
      const guessMsg = p3.lastSent("acts");
      const stepAfterGuess = await tv.evaluate(() => s.step);
      await Promise.all([p3.resend(guessMsg), p3.resend(guessMsg)]);
      await waitDrain();
      check("Codewords guess: repeat counts once",
        await tv.evaluate(step => s.step === step && s.match.guessesUsed === 1, stepAfterGuess));

      // Stop guessing: Cleo ends guessing
      await p3.page.getByRole("button", { name: "End guessing" }).click();
      await tv.waitForFunction(() => s.match.current === 1);
      const stopMsg = p3.lastSent("acts");
      const stepAfterStop = await tv.evaluate(() => s.step);
      await Promise.all([p3.resend(stopMsg), p3.resend(stopMsg)]);
      await waitDrain();
      check("Codewords stop: repeat counts once",
        await tv.evaluate(step => s.step === step && s.match.current === 1, stepAfterStop));

      // Next turn: return to Team 1 clue phase, replay old clueMsg
      await p2.page.getByRole("button", { name: "I’ll give the clues" }).click();
      await tv.waitForFunction(() => s.givers[1]?.seat === 1);
      await p2.page.locator(".codewords form input").fill("QUARTZITE");
      await p2.page.getByRole("button", { name: "Give clue" }).click();
      await tv.waitForFunction(() => s.match.phase === "guess" && s.match.current === 1);
      const oppIdx = await tv.evaluate(() => s.match.key.findIndex((r, i) => r === 0 && !s.match.revealed[i]));
      await tv.evaluate(i => {
        const b = [...document.querySelectorAll(".cw-card-picker button")][i];
        b?.click();
      }, oppIdx);
      await tv.waitForFunction(() => s.match.current === 0 && s.match.phase === "clue");
      const stepTurn2 = await tv.evaluate(() => s.step);
      await p1.resend(clueMsg);
      await waitDrain();
      check("Codewords clue: repeat on next turn ignored",
        await tv.evaluate(step => s.step === step && s.match.phase === "clue", stepTurn2));

      await p1.close(); await p2.close(); await p3.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 2. TRIVIAL CHASE (game 1)
    // -----------------------------------------------------------------------
    console.log("Trivial Chase:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      // Any team can start, so this check picks the first.
      await tv.evaluate(() => { const { create } = GamesBoardTrivial; GamesBoardTrivial.create = (n, options) => create(n, { ...options, starter:0 }); });
      await startGame(1, 2);

      // Roll die
      await p1.page.getByRole("button", { name: "Roll", exact: true }).click();
      await tv.waitForFunction(() => s.match.phase === "choose");
      const rollMsg = p1.lastSent("acts");
      const stepAfterRoll = await tv.evaluate(() => s.step);
      await Promise.all([p1.resend(rollMsg), p1.resend(rollMsg)]);
      await pause(350);
      await p1.resend(rollMsg);
      await waitDrain();
      check("Trivial Chase roll: repeat counts once",
        await tv.evaluate(step => s.step === step, stepAfterRoll));

      // Move / pick topic
      await p1.page.locator(".choices button.cat").first().click();
      await tv.waitForFunction(() => s.match.phase === "question");
      const moveMsg = p1.lastSent("acts");
      const stepAfterMove = await tv.evaluate(() => s.step);
      await Promise.all([p1.resend(moveMsg), p1.resend(moveMsg)]);
      await waitDrain();
      check("Trivial Chase move: repeat counts once",
        await tv.evaluate(step => s.step === step, stepAfterMove));

      // Play-along guess (seat 2)
      await p2.page.locator("#along").click();
      await p2.page.locator(".choices button").first().click();
      await waitDrain();
      const playAlongMsg = p2.lastSent("acts");
      const resDupGuess = await p2.resend(playAlongMsg);
      await waitDrain();
      check("Trivial Chase play-along guess: repeat rejected or ignored",
        resDupGuess.status === 409 || resDupGuess.status === 204);

      // Answer (seat 1)
      await p1.page.locator(".choices button").first().click();
      const ansMsg = p1.lastSent("acts");
      // Repeat immediately while locked!
      await Promise.all([p1.resend(ansMsg), p1.resend(ansMsg)]);
      await tv.waitForFunction(() => s.match.phase === "reveal", null, { timeout: 10000 });
      const statsAfterAns = await tv.evaluate(() => s.match.stats.length);
      await pause(350);
      await p1.resend(ansMsg);
      await waitDrain();
      check("Trivial Chase answer: repeat at once and after pause counts once",
        await tv.evaluate(n => s.match.stats.length === n, statsAfterAns));

      await p1.close(); await p2.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 3. OLIGOPOLY (game 2) - moves AND acts
    // -----------------------------------------------------------------------
    console.log("Oligopoly:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      await startGame(2, 2);

      // Dice roll via /moves
      await p1.page.getByRole("button", { name: "Roll dice" }).click();
      await tv.waitForFunction(() => s.step === 1);
      const rollMove = p1.lastSent("moves");
      const resDupRoll = await Promise.all([p1.resend(rollMove), p1.resend(rollMove)]);
      await waitDrain();
      check("Oligopoly roll (/moves): repeat counts once",
        await tv.evaluate(() => s.step === 1) && resDupRoll.every(r => r.status === 409),
        { step: await tv.evaluate(() => s.step), statuses: resDupRoll.map(r => r.status) });

      // Position Sam on an unowned street in buy phase so we can test buy, auction, bid, pass, build, mortgage, trade
      const setupOli = async mutator => {
        await tv.evaluate(mutator);
        await pause(250);
      };
      // Trigger buy test using a clean restore on an unowned street (space 1 = Old Kent / first street)
      await setupOli(() => {
        const H = GamesBoardHarbour;
        const street = H.board.find(b => b.kind === "street").index;
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "buy"; g.doubles = 0;
        g.players[0].pos = street; g.players[0].cash = 1500;
        g.deeds[street] = { owner: -1, level: 0, mortgaged: false };
        s.match = g; s.step++;
        const snap = matchSnapshot();
        resumeMatchSnapshot(snap);
      });
      await tv.waitForFunction(() => s.match.phase === "buy");
      await p1.page.getByRole("button", { name: /^Buy / }).waitFor();
      const buyCashBefore = await tv.evaluate(() => s.match.players[0].cash);
      const buyPos = await tv.evaluate(() => s.match.players[0].pos);
      const buyPrice = await tv.evaluate(i => GamesBoardHarbour.board[i].price, buyPos);
      await p1.page.getByRole("button", { name: /^Buy / }).click();
      await tv.waitForFunction(i => s.match.deeds[i].owner === 0, buyPos);
      const buyMove = p1.lastSent("moves");
      await Promise.all([p1.resend(buyMove), p1.resend(buyMove)]);
      await waitDrain();
      check("Oligopoly buy (/moves): repeat counts once",
        await tv.evaluate(([before, price]) => s.match.players[0].cash === before - price, [buyCashBefore, buyPrice]));

      // Build house test via /moves
      await setupOli(() => {
        const H = GamesBoardHarbour;
        const set0 = H.board.filter(b => b.kind === "street" && b.set === 0);
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "end"; g.doubles = 0; g.players[0].cash = 1500;
        for (const b of set0) g.deeds[b.index] = { owner: 0, level: 0, mortgaged: false };
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      // Open Build menu on TV (same as clicking Build on phone) and click build via real /moves
      await tv.getByRole("button", { name: "Build" }).click();
      await pause(250);
      const buildState = await getState(1, await p1.headers());
      const buildBtn = buildState.controls.find(c => /House 1/.test(c.label));
      const buildCost = await tv.evaluate(() => GamesBoardHarbour.board.find(b => b.kind === "street" && b.set === 0).cost);
      const buildPayload = { id: buildState.id, i: buildBtn.i, seat: 1 };
      const buildHdr = await p1.headers();
      await postJson("moves", buildPayload, buildHdr);
      await tv.waitForFunction(() => s.match.deeds.some(d => d.level === 1));
      const buildDup = await Promise.all([
        postJson("moves", buildPayload, buildHdr),
        postJson("moves", buildPayload, buildHdr),
      ]);
      await waitDrain();
      check("Oligopoly build (/moves): repeat counts once",
        await tv.evaluate(cost => s.match.players[0].cash === 1500 - cost && s.match.deeds.filter(d => d.level === 1).length === 1, buildCost) &&
        buildDup.every(r => r.status === 409));

      // Mortgage test via /moves
      const mortInfo = await tv.evaluate(() => {
        const H = GamesBoardHarbour;
        const st = H.board.find(b => b.kind === "station");
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "end"; g.doubles = 0; g.players[0].cash = 1000;
        for (const d of g.deeds) { d.owner = -1; d.level = 0; d.mortgaged = false; }
        g.deeds[st.index] = { owner: 0, level: 0, mortgaged: false };
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
        return { name: st.name, loan: H.loan(st) };
      });
      await pause(250);
      await tv.getByRole("button", { name: "Mortgage" }).click();
      await pause(250);
      const mortState = await getState(1, await p1.headers());
      const mortBtn = mortState.controls.find(c => c.label.includes(mortInfo.name));
      const mortPayload = { id: mortState.id, i: mortBtn.i, seat: 1 };
      const mortHdr = await p1.headers();
      await postJson("moves", mortPayload, mortHdr);
      await tv.waitForFunction(() => s.match.deeds.some(d => d.mortgaged));
      const mortDup = await Promise.all([
        postJson("moves", mortPayload, mortHdr),
        postJson("moves", mortPayload, mortHdr),
      ]);
      await waitDrain();
      check("Oligopoly mortgage (/moves): repeat counts once",
        await tv.evaluate(loan => s.match.players[0].cash === 1000 + loan && s.match.deeds.filter(d => d.mortgaged).length === 1, mortInfo.loan) &&
        mortDup.every(r => r.status === 409),
        await tv.evaluate(() => ({ cash: s.match.players[0].cash, mortgaged: s.match.deeds.filter(d => d.mortgaged).length })));

      // Auction BID repeated on NEXT LOT!
      await setupOli(() => {
        const H = GamesBoardHarbour;
        const lots = H.board.filter(b => b.kind === "street" && b.set === 1).map(b => b.index);
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "auction";
        g.players[0].cash = 1500; g.players[1].cash = 1500;
        for (const i of lots) g.deeds[i] = { owner: -1, level: 0, mortgaged: false };
        g.auction = { lots: [lots[0], lots[1]], leader: -1, bid: 0, passed: [] };
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await p1.page.locator("#bids button").first().waitFor();
      p1.clearSent();
      await p1.page.locator("#bids button").first().click();
      await tv.waitForFunction(() => s.match.auction && s.match.auction.bid === 10 && s.match.auction.leader === 0);
      const bidMsg = p1.lastSent("acts");
      // Repeat in same lot
      await Promise.all([p1.resend(bidMsg), p1.resend(bidMsg)]);
      await waitDrain();
      check("Oligopoly bid (same lot): repeat counts once",
        await tv.evaluate(() => s.match.auction.bid === 10 && s.match.auction.leader === 0));
      // Now Ben passes on lot 1 (knocked down to Sam) and lot 2 opens!
      await p2.page.locator("#out").click();
      await tv.waitForFunction(() => s.match.auction && s.match.auction.bid === 0);
      // Now replay Sam's exact bidMsg from lot 1 onto lot 2!
      await p1.resend(bidMsg);
      await waitDrain();
      check("Oligopoly bid (next lot): late repeat must NOT bid on lot 2",
        await tv.evaluate(() => s.match.auction.bid === 0 && s.match.auction.leader === -1),
        await tv.evaluate(() => s.match.auction));

      // Auction PASS repeated after re-entering bidding!
      // Reset lot 2 cleanly in case the unfixed bid bug made Sam leader.
      await setupOli(() => {
        const g = structuredClone(s.match);
        g.auction.leader = -1; g.auction.bid = 0; g.auction.passed = [];
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await p1.page.locator("#out").waitFor();
      p1.clearSent();
      await p1.page.locator("#out").click();
      await tv.waitForFunction(() => s.match.auction.passed.includes(0));
      const passMsg = p1.lastSent("acts");
      await p1.page.locator("#rejoin").click();
      // Sam changes their mind and bids £50 (removes Sam from passed)
      await p1.page.locator("#bids button").nth(1).click();
      await tv.waitForFunction(() => s.match.auction.bid === 50 && !s.match.auction.passed.includes(0));
      // Ben outbids so Sam is no longer leader (so "pass" is in open(0) again!)
      await p2.page.locator("#bids button").first().click();
      await tv.waitForFunction(() => s.match.auction.leader === 1);
      // Replay Sam's old passMsg!
      await p1.resend(passMsg);
      await waitDrain();
      check("Oligopoly pass (replayed after re-bid): late repeat must NOT pass again",
        await tv.evaluate(() => Boolean(s.match.auction) && !s.match.auction.passed.includes(0)),
        await tv.evaluate(() => s.match.auction || { closed: true, log: s.match.log.at(-1) }));

      // Trade: trade repeated after decline, AND accept/decline/withdraw repeated on a new offer!
      const [streetA, streetB] = await tv.evaluate(() => {
        const H = GamesBoardHarbour;
        return H.board.filter(b => b.kind === "street" && b.set === 2).map(b => b.index);
      });
      await setupOli(() => {
        const H = GamesBoardHarbour;
        const set2 = H.board.filter(b => b.kind === "street" && b.set === 2).map(b => b.index);
        const g = structuredClone(s.match);
        delete g.auction;
        g.current = 0; g.phase = "end"; g.doubles = 0; delete g.offer; delete g.refused;
        g.players[0].cash = 1500; g.players[1].cash = 1500;
        for (const d of g.deeds) { d.level = 0; d.mortgaged = false; }
        g.deeds[set2[0]].owner = 0;
        g.deeds[set2[1]].owner = 1;
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      // Sam sends trade offer from real phone UI
      p1.clearSent();
      await p1.page.getByRole("button", { name: /^Trade with .*Ben$/ }).click();
      await p1.page.locator("#deal .pick").nth(0).locator("button").first().click();
      await p1.page.locator("#deal .pick").nth(1).locator("button").first().click();
      await p1.page.getByRole("button", { name: "Send offer" }).click();
      await tv.waitForFunction(() => Boolean(s.match.offer));
      const tradeMsg = p1.lastSent("acts");
      // Ben declines the offer
      p2.clearSent();
      await p2.page.getByRole("button", { name: "Decline" }).click();
      await tv.waitForFunction(() => !s.match.offer);
      const declineMsg = p2.lastSent("acts");
      // Replay Sam's exact tradeMsg after decline!
      await p1.resend(tradeMsg);
      await waitDrain();
      check("Oligopoly trade (replayed after decline): must NOT re-open offer",
        await tv.evaluate(() => !s.match.offer),
        await tv.evaluate(() => s.match.offer));

      // Clear any wrongly re-opened offer, then open a genuine SECOND offer (new tap!)
      await tv.evaluate(() => {
        if (s.match.offer) {
          const g = structuredClone(s.match); delete g.offer; s.match = g; resumeMatchSnapshot(matchSnapshot());
        }
      });
      await pause(250);
      await p1.page.getByRole("button", { name: /^Trade with .*Ben$/ }).click();
      await p1.page.locator("#deal .pick").nth(0).locator("button").first().click();
      await p1.page.locator("#deal .pick").nth(1).locator("button").first().click();
      await p1.page.getByRole("button", { name: "Send offer" }).click();
      await tv.waitForFunction(() => Boolean(s.match.offer));
      check("Oligopoly trade (genuine second tap): new offer opens",
        await tv.evaluate(() => Boolean(s.match.offer)));
      // Replay Ben's old declineMsg against the NEW offer!
      await p2.resend(declineMsg);
      await waitDrain();
      check("Oligopoly decline (replayed on new offer): must NOT decline offer 2",
        await tv.evaluate(() => Boolean(s.match.offer)),
        await tv.evaluate(() => s.match.log.at(-1)));

      // Clean up offer 2 if still open, test accept replay onto offer 3
      await tv.evaluate(([a, b]) => {
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "end"; delete g.refused;
        g.deeds[a].owner = 0; g.deeds[b].owner = 1;
        g.offer = { from: 0, to: 1, cash: 0, gives: [a], takes: [b] };
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      }, [streetA, streetB]);
      await p2.page.getByRole("button", { name: "Accept" }).waitFor();
      p2.clearSent();
      await p2.page.getByRole("button", { name: "Accept" }).click();
      await tv.waitForFunction(() => !s.match.offer);
      const acceptMsg = p2.lastSent("acts");
      // Offer 3 (different terms: Sam demands £500!)
      await tv.evaluate(([a, b]) => {
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "end"; delete g.refused;
        g.players[0].cash = 1500; g.players[1].cash = 1500;
        g.deeds[a].owner = 0; g.deeds[b].owner = 1;
        g.offer = { from: 0, to: 1, cash: -500, gives: [a], takes: [b] };
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      }, [streetA, streetB]);
      await pause(250);
      await p2.resend(acceptMsg);
      await waitDrain();
      check("Oligopoly accept (replayed on new offer): must NOT accept offer 3",
        await tv.evaluate(() => Boolean(s.match.offer) && s.match.players[1].cash === 1500),
        await tv.evaluate(() => ({ offer: s.match.offer || null, cash1: s.match.players[1].cash })));

      // First delivery: the old answer has a fresh tap id that neither relay nor TV has seen.
      // The replacement offer costs Ben £500 more. An old page may omit the offer number.
      const lateReply = async (phone, msg, legacy = false) => {
        const before = await tv.evaluate(() => [s.match.offer, s.match.players[1].cash]);
        const body = { ...msg.body, id: crypto.randomBytes(8).toString("hex") };
        if (legacy) delete body.value;
        const res = await phone.resend({ ...msg, body });
        check("Relay queued late " + body.kind, res.status === 204);
        await waitDrain();
        check("Oligopoly " + (legacy ? "unnumbered " : "late ") + body.kind + " leaves the replacement deal open",
          before[0] && same(before, await tv.evaluate(() => [s.match.offer, s.match.players[1].cash])));
      };
      await lateReply(p2, acceptMsg);
      await lateReply(p2, declineMsg);
      await lateReply(p2, acceptMsg, true);

      // Test withdraw replay onto offer 4
      await p1.page.getByRole("button", { name: "Take it back" }).waitFor();
      p1.clearSent();
      await p1.page.getByRole("button", { name: "Take it back" }).click();
      await tv.waitForFunction(() => !s.match.offer);
      const withdrawMsg = p1.lastSent("acts");
      await tv.evaluate(([a, b]) => {
        const g = structuredClone(s.match);
        g.current = 0; g.phase = "end"; delete g.refused;
        g.offer = { from: 0, to: 1, cash: 0, gives: [a], takes: [b] };
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      }, [streetA, streetB]);
      await pause(250);
      await p1.resend(withdrawMsg);
      await waitDrain();
      check("Oligopoly withdraw (replayed on new offer): must NOT withdraw offer 4",
        await tv.evaluate(() => Boolean(s.match.offer)));

      await lateReply(p1, withdrawMsg);

      // Server restart test on Oligopoly!
      await tv.evaluate(() => {
        const g = structuredClone(s.match);
        delete g.offer;
        g.current = 0; g.phase = "roll";
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await pause(300);
      await p1.page.getByRole("button", { name: "Roll dice" }).waitFor();
      p1.clearSent();
      await p1.page.getByRole("button", { name: "Roll dice" }).click();
      await tv.waitForFunction(() => s.match.phase !== "roll");
      const rollBeforeRestart = p1.lastSent("moves");
      // Save a trade offer before restart so we can also test /acts replay after restart!
      await tv.evaluate(([a, b]) => {
        const g = structuredClone(s.match);
        delete g.offer; delete g.refused;
        g.current = 0; g.phase = "end";
        g.deeds[a].owner = 0; g.deeds[b].owner = 1;
        g.players[0].cash = 1500; g.players[1].cash = 1500;
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      }, [streetA, streetB]);
      await pause(250);
      await p1.page.getByRole("button", { name: /^Trade with .*Ben$/ }).click();
      await p1.page.locator("#deal .pick").nth(0).locator("button").first().click();
      await p1.page.locator("#deal .pick").nth(1).locator("button").first().click();
      await p1.page.getByRole("button", { name: "Send offer" }).click();
      await tv.waitForFunction(() => Boolean(s.match.offer));
      const tradeBeforeRestart = p1.lastSent("acts");
      await p2.page.getByRole("button", { name: "Decline" }).click();
      await tv.waitForFunction(() => !s.match.offer);
      // Force snapshot flush to disk save before restart
      await tv.evaluate(() => hostRequest("save", JSON.stringify({ payload: matchSnapshot() })));
      await pause(200);
      // Restart server.py with the SAME room/key/saveFile!
      const port = relay.port;
      const p1Token = await p1.page.evaluate(() => localStorage.getItem("gamesboard-token"));
      const p2Token = await p2.page.evaluate(() => localStorage.getItem("gamesboard-token"));
      await relay.stop();
      relay = await startRelay({ room, key, saveFile, port });
      // Re-join phones with same tokens and reload TV from saved match
      await postJson("lobby", { seat: 1, name: "Sam", ready: true, badge: 1 }, { "X-Player": p1Token });
      await postJson("lobby", { seat: 2, name: "Ben", ready: true, badge: 2 }, { "X-Player": p2Token });
      await tv.goto(relay.tvUrl);
      await tv.evaluate(() => GamesBoardLoader.all());
      await tv.waitForFunction(() => Boolean(document.querySelector(".resume, [aria-label*='Continue']") || [...document.querySelectorAll("button")].some(b => /Continue/i.test(b.innerText))), null, { timeout: 10000 });
      await tv.evaluate(() => [...document.querySelectorAll("button")].find(b => /Continue/i.test(b.innerText))?.click());
      await tv.waitForFunction(() => game === 2 && Number.isInteger(s.step) && !s.completed);
      await tv.waitForFunction(() => phoneNames[0] === "Sam" && phoneNames[1] === "Ben");
      await pause(300);
      const resRestartMove = await p1.resend(rollBeforeRestart);
      await p1.resend(tradeBeforeRestart);
      await waitDrain();
      check("Oligopoly roll (/moves) after server restart: rejected",
        resRestartMove.status === 409, resRestartMove.status);
      check("Oligopoly trade (/acts) after server restart: must NOT re-open offer",
        await tv.evaluate(() => !s.match.offer),
        await tv.evaluate(() => s.match.offer || null));

      await p1.close(); await p2.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 4. RISKY ISLES (game 4)
    // -----------------------------------------------------------------------
    console.log("Risky Isles:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      await startGame(4, 2);

      // Claim one land on phone
      await p1.page.locator(".isles .lands button").first().waitFor();
      p1.clearSent();
      await p1.page.locator(".isles .lands button").first().click();
      await tv.waitForFunction(() => s.step === 1);
      const claimMsg = p1.lastSent("acts");
      await Promise.all([p1.resend(claimMsg), p1.resend(claimMsg)]);
      await waitDrain();
      check("Risky Isles claim: repeat counts once",
        await tv.evaluate(() => s.step === 1));

      // Move to setup phase and test partial deploy replay!
      await tv.evaluate(() => {
        const C = GamesBoardIsles.on(s.match.map);
        const g = structuredClone(s.match);
        const open = C.open(g);
        let p = g.current;
        for (const id of open) {
          g.owners[id] = p; g.armies[id] = 1; g.reserve[p]--;
          p = (p + 1) % g.hands.length;
        }
        g.phase = "setup"; g.current = 0;
        if (g.reserve[0] < 4) g.reserve[0] = 6;
        if (g.reserve[1] < 4) g.reserve[1] = 6;
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await pause(300);
      const samLand = await tv.evaluate(() => s.match.owners.indexOf(0));
      const resBefore = await tv.evaluate(() => s.match.reserve[0]);
      const p1Hdr = await p1.headers();
      const deployId = "isles-deploy-1";
      const deployBody = { seat: 1, kind: "deploy", value: [await tv.evaluate(() => s.step), samLand, samLand], id: deployId };
      await postJson("acts", deployBody, p1Hdr);
      await tv.waitForFunction(r => s.match.reserve[0] === r - 2, resBefore);
      await Promise.all([postJson("acts", deployBody, p1Hdr), postJson("acts", deployBody, p1Hdr)]);
      await pause(300);
      await postJson("acts", deployBody, p1Hdr);
      await waitDrain();
      check("Risky Isles partial deploy: repeat counts once",
        await tv.evaluate(r => s.match.reserve[0] === r - 2, resBefore),
        { expected: resBefore - 2, got: await tv.evaluate(() => s.match.reserve[0]) });

      // Move to reinforce phase & test place, then attack!
      const [attFrom, attTo] = await tv.evaluate(() => {
        const C = GamesBoardIsles.on(s.match.map);
        const g = structuredClone(s.match);
        g.phase = "reinforce"; g.current = 0; g.reserve = g.reserve.map(() => 0);
        g.pool = 3; g.conquered = false; g.forced = false;
        const a = g.owners.findIndex((o, i) => o === 0 && C.enemies(g, i).length);
        const b = C.enemies(g, a)[0];
        g.armies[a] = 8; g.armies[b] = 4;
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
        return [a, b];
      });
      await pause(300);
      const placeStep = await tv.evaluate(() => s.step);
      const placeBody = { seat: 1, kind: "place", value: [placeStep, attFrom, 3], id: "isles-place-1" };
      await postJson("acts", placeBody, p1Hdr);
      await tv.waitForFunction(() => s.match.phase === "attack");
      await Promise.all([postJson("acts", placeBody, p1Hdr), postJson("acts", placeBody, p1Hdr)]);
      await waitDrain();
      check("Risky Isles place (reinforce): repeat counts once",
        await tv.evaluate(step => s.step === step + 1 && s.match.armies[0] !== 99, placeStep));

      // Attack via /acts
      const atkStep = await tv.evaluate(() => s.step);
      const atkBody = { seat: 1, kind: "attack", value: [atkStep, attFrom, attTo, 3], id: "isles-atk-1" };
      await postJson("acts", atkBody, p1Hdr);
      await tv.waitForFunction(step => s.step === step + 1, atkStep);
      await Promise.all([postJson("acts", atkBody, p1Hdr), postJson("acts", atkBody, p1Hdr)]);
      await waitDrain();
      check("Risky Isles attack: repeat counts once",
        await tv.evaluate(step => s.step === step + 1, atkStep));

      await p1.close(); await p2.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 5. THE ROAD OF LIFE (game 3)
    // -----------------------------------------------------------------------
    console.log("The Road of Life:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      await startGame(3, 2);

      // Fork choice
      await p1.page.locator(".road .life-card").first().click();
      await tv.waitForFunction(() => s.match.phase === "spin" || s.match.phase === "career");
      const forkMsg = p1.lastSent("acts");
      const stepFork = await tv.evaluate(() => s.step);
      await Promise.all([p1.resend(forkMsg), p1.resend(forkMsg)]);
      await waitDrain();
      check("Road of Life fork: repeat counts once",
        await tv.evaluate(step => s.step === step, stepFork));

      // Spin wheel (dice/spinner)
      if (await tv.evaluate(() => s.match.phase === "career")) {
        await p1.page.locator(".road .life-card").first().click();
        await tv.waitForFunction(() => s.match.phase === "spin");
      }
      await p1.page.getByRole("button", { name: "Spin the wheel" }).click();
      await tv.waitForFunction(() => s.match.phase !== "spin");
      const spinMsg = p1.lastSent("acts");
      const stepSpin = await tv.evaluate(() => s.step);
      await Promise.all([p1.resend(spinMsg), p1.resend(spinMsg)]);
      await pause(350);
      await p1.resend(spinMsg);
      await waitDrain();
      check("Road of Life spin: repeat counts once",
        await tv.evaluate(step => s.step === step, stepSpin));

      await p1.close(); await p2.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 6. BATTLEFLEET (game 6)
    // -----------------------------------------------------------------------
    console.log("Battlefleet:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      await startGame(6, 2);

      // Shuffle ("Place for me") repeated at once and after pause!
      await p1.page.getByRole("button", { name: "Place for me" }).waitFor();
      p1.clearSent();
      await p1.page.getByRole("button", { name: "Place for me" }).click();
      await tv.waitForFunction(() => GamesBoardFleet.fleetComplete(s.match.sides[0].ships));
      const fleetAfterFirstShuffle = await tv.evaluate(() => s.match.sides[0].ships);
      const shuffleMsg = p1.lastSent("acts");
      await Promise.all([p1.resend(shuffleMsg), p1.resend(shuffleMsg)]);
      await pause(300);
      await p1.resend(shuffleMsg);
      await waitDrain();
      check("Battlefleet shuffle: repeat must NOT re-shuffle fleet",
        same(await tv.evaluate(() => s.match.sides[0].ships), fleetAfterFirstShuffle));

      // Genuine second tap ("Mix them up") MUST still shuffle again!
      await p1.page.getByRole("button", { name: "Mix them up" }).click();
      await pause(400);
      check("Battlefleet shuffle (genuine second tap): shuffles again",
        !same(await tv.evaluate(() => s.match.sides[0].ships), fleetAfterFirstShuffle));

      // Ready both players -> battle phase -> fire shot!
      const p1Hdr = await p1.headers();
      const placeOld = { seat: 1, kind: "place", value: 0 * 1000 + 0 * 10 + 1, id: "bf-place-1" };
      // Clear side 0 first so ship 0 can be placed cleanly at A1 then moved
      await tv.evaluate(() => {
        const g = structuredClone(s.match);
        g.sides[0].ships = GamesBoardFleet.emptyFleet();
        s.match = g; resumeMatchSnapshot(matchSnapshot());
      });
      await pause(200);
      await postJson("acts", placeOld, p1Hdr);
      await tv.waitForFunction(() => s.match.sides[0].ships[0]?.cells[0] === 0);
      // Move ship 0 to C1 (cell 20)
      await postJson("acts", { seat: 1, kind: "place", value: 0 * 1000 + 20 * 10 + 1, id: "bf-place-2" }, p1Hdr);
      await tv.waitForFunction(() => s.match.sides[0].ships[0]?.cells[0] === 20);
      // Replay stale placeOld!
      await postJson("acts", placeOld, p1Hdr);
      await waitDrain();
      check("Battlefleet place (stale repeat): must NOT move ship back to A1",
        await tv.evaluate(() => s.match.sides[0].ships[0]?.cells[0] === 20),
        await tv.evaluate(() => s.match.sides[0].ships[0]));

      // Put complete fleets & enter battle phase to test shots
      await tv.evaluate(() => {
        const F = GamesBoardFleet;
        const g = structuredClone(s.match);
        g.sides[0].ships = F.randomFleet(gameRandom);
        g.sides[1].ships = F.randomFleet(gameRandom);
        g.ready = [true, true]; g.phase = "battle"; g.current = 0; g.starter = 0; g.left = 1; g.history = [];
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await pause(300);
      const fireBody = { seat: 1, kind: "fire", value: 0 * 100 + 11, id: "bf-fire-1" };
      await postJson("acts", fireBody, p1Hdr);
      await tv.waitForFunction(() => s.match.history.length === 1);
      await Promise.all([postJson("acts", fireBody, p1Hdr), postJson("acts", fireBody, p1Hdr)]);
      await waitDrain();
      check("Battlefleet shot: repeat counts once",
        await tv.evaluate(() => s.match.history.length === 1));

      await p1.close(); await p2.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 7. MAFIA (game 8) - night picks, day point/ready toggles, vote
    // -----------------------------------------------------------------------
    console.log("Mafia:");
    {
      const ps = [];
      for (let i = 1; i <= 5; i++) ps.push(await openPhone(i, ["Sam","Ben","Cleo","Dee","Eli"][i - 1]));
      await startGame(8, 5);

      // Put Mafia straight into night phase and identify mafia seat
      const [mafiaSeat, townSeats] = await tv.evaluate(() => {
        const g = structuredClone(s.match);
        g.phase = "night"; g.night = 1; g.ready = g.ready.map(() => true);
        g.picks = g.picks.map(() => null); g.order = [];
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
        const m = g.roles.indexOf("mafia");
        return [m, g.roles.flatMap((r, i) => r !== "mafia" ? [i] : [])];
      });
      await pause(300);
      const mp = ps[mafiaSeat];
      const mHdr = await mp.headers();
      const nightStamp = await tv.evaluate(() => s.match.night * 10 + 1);
      const pick1 = { seat: mafiaSeat + 1, kind: "pick", value: [nightStamp, townSeats[0]], id: "mf-pick-1" };
      const pick2 = { seat: mafiaSeat + 1, kind: "pick", value: [nightStamp, townSeats[1]], id: "mf-pick-2" };
      await postJson("acts", pick1, mHdr);
      await tv.waitForFunction(([s0, t]) => s.match.picks[s0] === t, [mafiaSeat, townSeats[0]]);
      await postJson("acts", pick2, mHdr);
      await tv.waitForFunction(([s0, t]) => s.match.picks[s0] === t, [mafiaSeat, townSeats[1]]);
      // Replay stale pick1!
      await postJson("acts", pick1, mHdr);
      await waitDrain();
      check("Mafia night pick (stale repeat): must NOT revert target",
        await tv.evaluate(([s0, t]) => s.match.picks[s0] === t, [mafiaSeat, townSeats[1]]),
        await tv.evaluate(s0 => s.match.picks[s0], mafiaSeat));

      // Non-mafia night pick repeat
      const vSeat = townSeats[0];
      const vHdr = await ps[vSeat].headers();
      const vPick = { seat: vSeat + 1, kind: "pick", value: [nightStamp, townSeats[1]], id: "mf-vpick-1" };
      await postJson("acts", vPick, vHdr);
      await tv.waitForFunction(([s0, t]) => s.match.picks[s0] === t, [vSeat, townSeats[1]]);
      await Promise.all([postJson("acts", vPick, vHdr), postJson("acts", vPick, vHdr)]);
      await waitDrain();
      check("Mafia night pick (non-mafia): repeat counts once",
        await tv.evaluate(([s0, t]) => s.match.picks[s0] === t, [vSeat, townSeats[1]]));

      // Day phase: point & ready toggle bugs!
      await tv.evaluate(() => {
        const g = structuredClone(s.match);
        g.phase = "day"; g.night = 1; g.points = g.points.map(() => null); g.ready = g.ready.map(() => false);
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await pause(300);
      const dayStamp = await tv.evaluate(() => s.match.night * 10 + 3);
      const p1Hdr = await ps[0].headers();
      // Single repeat first (so a double-toggle cannot mask a bug), then concurrent repeats.
      const pointMsg = { seat: 1, kind: "point", value: [dayStamp, 1], id: "mf-pt-1" };
      await postJson("acts", pointMsg, p1Hdr);
      await tv.waitForFunction(() => s.match.points[0] === 1);
      await postJson("acts", pointMsg, p1Hdr);
      await waitDrain();
      check("Mafia day point (single exact repeat): must NOT toggle off",
        await tv.evaluate(() => s.match.points[0] === 1),
        await tv.evaluate(() => s.match.points[0]));
      await Promise.all([postJson("acts", pointMsg, p1Hdr), postJson("acts", pointMsg, p1Hdr)]);
      await waitDrain();
      check("Mafia day point (concurrent exact repeat): must NOT toggle off",
        await tv.evaluate(() => s.match.points[0] === 1),
        await tv.evaluate(() => s.match.points[0]));
      // Genuine second tap (new id) MUST toggle off!
      await postJson("acts", { seat: 1, kind: "point", value: [dayStamp, 1], id: "mf-pt-2" }, p1Hdr);
      await tv.waitForFunction(() => s.match.points[0] === null);
      check("Mafia day point (genuine second tap): toggles off",
        await tv.evaluate(() => s.match.points[0] === null));

      const readyMsg = { seat: 1, kind: "ready", value: [dayStamp, 0], id: "mf-rd-1" };
      await postJson("acts", readyMsg, p1Hdr);
      await tv.waitForFunction(() => s.match.ready[0] === true);
      await postJson("acts", readyMsg, p1Hdr);
      await waitDrain();
      check("Mafia day ready (single exact repeat): must NOT toggle off",
        await tv.evaluate(() => s.match.ready[0] === true),
        await tv.evaluate(() => s.match.ready[0]));
      await Promise.all([postJson("acts", readyMsg, p1Hdr), postJson("acts", readyMsg, p1Hdr)]);
      await waitDrain();
      check("Mafia day ready (concurrent exact repeat): must NOT toggle off",
        await tv.evaluate(() => s.match.ready[0] === true),
        await tv.evaluate(() => s.match.ready[0]));
      // Genuine second tap (new id) MUST toggle off!
      await postJson("acts", { seat: 1, kind: "ready", value: [dayStamp, 0], id: "mf-rd-2" }, p1Hdr);
      await tv.waitForFunction(() => s.match.ready[0] === false);
      check("Mafia day ready (genuine second tap): toggles off",
        await tv.evaluate(() => s.match.ready[0] === false));

      // Vote phase
      await tv.evaluate(() => {
        const g = structuredClone(s.match);
        g.phase = "vote"; g.night = 1; g.votes = g.votes.map(() => null);
        s.match = g; s.step++;
        resumeMatchSnapshot(matchSnapshot());
      });
      await pause(300);
      const voteStamp = await tv.evaluate(() => s.match.night * 10 + 4);
      const voteMsg = { seat: 1, kind: "vote", value: [voteStamp, 2], id: "mf-vote-1" };
      await postJson("acts", voteMsg, p1Hdr);
      await tv.waitForFunction(() => s.match.votes[0] === 2);
      await Promise.all([postJson("acts", voteMsg, p1Hdr), postJson("acts", voteMsg, p1Hdr)]);
      await waitDrain();
      check("Mafia vote: repeat counts once",
        await tv.evaluate(() => s.match.votes[0] === 2));

      // Also check older phone page (no id field) still works!
      const oldPhoneVote = { seat: 2, kind: "vote", value: [voteStamp, 3] };
      const oldRes = await postJson("acts", oldPhoneVote, await ps[1].headers());
      await tv.waitForFunction(() => s.match.votes[1] === 3);
      check("Older phone without action id: still accepted",
        oldRes.status === 204 && await tv.evaluate(() => s.match.votes[1] === 3));

      for (const p of ps) await p.close();
      await releaseAll();
    }

    // -----------------------------------------------------------------------
    // 8. Old saved match (no seenActs) & unusual id cases
    // -----------------------------------------------------------------------
    console.log("Unusual cases:");
    {
      const p1 = await openPhone(1, "Sam");
      const p2 = await openPhone(2, "Ben");
      await startGame(6, 2);
      const p1Hdr = await p1.headers();
      // Confirm an old save without seenActs loads cleanly
      await tv.evaluate(() => {
        const snap = matchSnapshot();
        delete snap.payload.seenActs;
        resumeMatchSnapshot(snap);
      });
      await pause(250);
      check("Old saved match without seenActs loads cleanly",
        await tv.evaluate(() => game === 6 && s.match.phase === "place"));

      // Many distinct actions (60). The relay holds three per seat, so wait until the TV has handled each three.
      const refused = [];
      for (let k = 0; k < 60; k++) {
        const res = await postJson("acts", { seat: 1, kind: "place", value: (k % 2 ? 20 : 0) * 10 + 1, id: "many-" + k }, p1Hdr);
        if (res.status !== 204) { refused.push([k, res.status]); break; }
        if (k % 3 === 2) await tv.waitForFunction(key => s.seenActs?.includes(key), "1:many-" + k);
      }
      check("Many distinct actions (60) accepted cleanly", !refused.length, refused);

      // Empty / malformed ids rejected (in fix mode)
      const badIds = ["", "a<b", "x".repeat(65), 123, true, []];
      const badStatuses = [];
      for (const id of badIds) {
        const r = await postJson("acts", { seat: 1, kind: "shuffle", id }, p1Hdr);
        badStatuses.push(r.status);
      }
      check("Empty/malformed action ids rejected with 400", badStatuses.every(s => s === 400), badStatuses);

      await p1.close(); await p2.close();
      await releaseAll();
    }

    check("no page reported an error", !errors.length, errors);
    console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed.`);
    if (failed.length && !proveOnly) throw new Error(failed.length + " checks failed");
  } finally {
    await browser?.close();
    await relay.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
