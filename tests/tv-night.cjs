// Run with npm run tv-night. The things that happen to a TV during a game night: phones join, Wi-Fi drops, the TV
// sleeps and wakes, and the 3D table has to give way to the flat board. The match must survive all of it.
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
server.stderr.pipe(process.stderr);
const people = [2,6,4,4,4,1,1,4,8];

(async () => {
  let browser;
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), base = new URL("./", url).href;
    browser = await chromium.launch({ channel:"msedge" });
    const room = await browser.newContext({ viewport:{ width:1920, height:1080 } }), tv = await room.newPage(), errors = [];
    tv.on("pageerror", e => errors.push(e.message));
    await tv.addInitScript(() => { if (location.protocol !== "http:") return; localStorage.setItem("gamesboard:quality", "TV"); localStorage.setItem("gamesboard:codewords-starter", "0"); });
    await tv.goto(url);
    const hands = await Promise.all(["Ana", "Ben"].map(async (name, i) => {
      const context = await browser.newContext({ viewport:{ width:390, height:844 } }), phone = await context.newPage();
      phone.on("pageerror", e => errors.push("phone: " + e.message));
      await phone.goto(base);
      await phone.waitForFunction(() => document.querySelector("#connection").title === "Connected");
      await phone.locator("#name").fill(name);
      await phone.locator(`[data-seat="${i + 1}"]`).last().click();
      await phone.locator("#join").click();
      await phone.locator("#pad button").first().waitFor();
      return { context, phone };
    }));
    await tv.waitForFunction(() => phoneNames.filter(Boolean).length === 2);
    console.log("Phones join a TV-level screen passed");

    await tv.evaluate(() => intro(2));
    await tv.waitForFunction(() => document.querySelector(".setup"));
    await tv.evaluate(() => start(2));
    await tv.waitForFunction(() => document.querySelector("main").dataset.table);
    await tv.evaluate(() => { const real = nextGameRandom, dice = [.2, .4]; nextGameRandom = x => dice.length ? dice.shift() : real(x); });
    const press = (i, name) => hands[i].phone.locator("#pad").getByRole("button", { name, exact:true }).click({ timeout:30000 });
    await hands[0].phone.locator("#pad").getByRole("button", { name:"Roll dice", exact:true }).waitFor({ timeout:30000 });

    // The TV loses its Wi-Fi in the middle of a turn, then finds it again.
    await room.setOffline(true);
    await tv.waitForTimeout(4000);
    await room.setOffline(false);
    await press(0, "Roll dice");
    await tv.waitForFunction(() => s.match.phase === "buy", null, { timeout:20000 });
    console.log("Lost Wi-Fi on the TV passed");
    // So does a phone, just before its owner presses something.
    await hands[0].phone.locator("#pad").getByRole("button", { name:/^Buy/ }).waitFor({ timeout:30000 });
    await hands[0].context.setOffline(true);
    await hands[0].phone.waitForTimeout(3000);
    // The press counts as soon as the network is back, even before the phone has caught up with the TV.
    await hands[0].context.route(/\/state\?/, route => route.abort());
    await hands[0].context.setOffline(false);
    await hands[0].phone.getByText("Reconnecting…").first().waitFor({ state:"attached" });
    await hands[0].phone.locator("#pad").getByRole("button", { name:/^Buy/ }).click({ timeout:30000 });
    await tv.waitForFunction(() => s.match.deeds[5].owner === 0, null, { timeout:20000 });
    await hands[0].context.unroute(/\/state\?/);
    console.log("Lost Wi-Fi on a phone passed");

    // Asleep: the page is frozen and nothing in it runs. Awake: the phones are heard again.
    const cdp = await room.newCDPSession(tv);
    const cash = await tv.evaluate(() => s.match.players.map(p => p.cash));
    await cdp.send("Page.setWebLifecycleState", { state:"frozen" });
    await new Promise(done => setTimeout(done, 15000));
    await cdp.send("Page.setWebLifecycleState", { state:"active" });
    await press(0, "End turn");
    await tv.waitForFunction(() => s.match.current === 1, null, { timeout:20000 });
    assert.deepEqual(await tv.evaluate(() => s.match.players.map(p => p.cash)), cash);
    console.log("Sleep and wake passed");
    // A TV that restarts its browser finds the match again.
    await tv.reload();
    await tv.waitForFunction(() => document.querySelector(".tile"));
    await tv.getByRole("button", { name:/Continue/ }).first().click();
    await tv.waitForFunction(() => document.querySelector("main").dataset.table === "harbour" && s.match.current === 1);
    await hands[1].phone.locator("#pad").getByRole("button", { name:"Roll dice", exact:true }).waitFor({ timeout:30000 });
    console.log("Restarted TV passed");

    // Every 3D game carries on by itself on its flat board, with the same match.
    const solo = await browser.newPage({ viewport:{ width:1920, height:1080 } });
    solo.on("pageerror", e => errors.push(e.message));
    // The quiz show has no 3D table, so Trivial Chase plays here as the board game.
    await solo.addInitScript(() => localStorage.setItem("gamesboard:quiz-style", "wheel"));
    await solo.goto(pathToFileURL(path.resolve("index.html")).href);
    await solo.waitForFunction(() => document.activeElement?.matches(".tile"));
    for (const i of [0, 1, 2, 3, 4, 6, 7]) {
      await solo.evaluate(() => GamesBoardQuality.choose("Automatic"));
      await solo.evaluate(i => intro(i), i);
      await solo.waitForFunction(() => document.querySelector(".setup"));
      await solo.evaluate(([n, b]) => start(n, false, b), [people[i], i === 7 ? [1,2,3] : null]);
      await solo.waitForFunction(() => document.querySelector("main").dataset.table && document.querySelector("main canvas:not([data-warming])"));
      if (i === 1) await solo.getByRole("button", { name:"See the wheel" }).click();
      await solo.waitForTimeout(700);
      const before = await solo.evaluate(() => { clearTimeout(0); return JSON.stringify([s.match.current, s.match.board || s.match.words || s.match.owners || s.match.players || 0]); });
      const went = await solo.evaluate(() => { GamesBoardQuality.struggle(false); const next = GamesBoardQuality.level(); return [next, GamesBoardQuality.struggle(true), GamesBoardQuality.level()]; });
      assert.deepEqual(went, ["TV", true, "Flat board"]);
      // What a table does once it is told to give up.
      await solo.evaluate(() => document.querySelector("main canvas").dispatchEvent(new Event("webglcontextlost")));
      await solo.waitForTimeout(500);
      const after = await solo.evaluate(() => JSON.stringify([s.match.current, s.match.board || s.match.words || s.match.owners || s.match.players || 0]));
      if (i !== 7) assert.equal(after, before);
      assert.equal(await solo.evaluate(() => [...document.querySelectorAll("main canvas")].some(c => c.getContext("webgl2"))), false, "no 3D left in game " + i);
      assert(await solo.evaluate(() => document.querySelectorAll("main button:enabled").length > 1));
      // The next match starts flat at once.
      await solo.evaluate(([n, b]) => start(n, false, b), [people[i], i === 7 ? [1,2,3] : null]);
      await solo.waitForTimeout(500);
      assert.equal(await solo.evaluate(() => [...document.querySelectorAll("main canvas")].some(c => c.getContext("webgl2"))), false);
    }
    console.log("Flat board keeps the match in all seven 3D games passed");
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
