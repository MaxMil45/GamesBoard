// Run with node tests/beat.cjs [game…]. Two phones on a real relay play at the Relaxed pace, and every move is followed
// by a pause that says what happened. Set SHOTS=folder for a picture of each new kind of pause on the TV and a phone.
const { spawn } = require("node:child_process"), assert = require("node:assert/strict"), { chromium } = require("./browser.cjs");
const wanted = process.argv.slice(2).map(Number), shots = process.env.SHOTS, MOVES = 5;
async function check(browser, game) {
  const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), errors = [];
    const open = async (address, viewport) => {
      const page = await (await browser.newContext({ viewport })).newPage();
      page.setDefaultTimeout(60000);
      page.on("pageerror", e => errors.push(e.stack));
      await page.addInitScript(() => { localStorage.setItem("gamesboard:pace", "0"); localStorage.setItem("gamesboard:quiz-style", "wheel"); });
      await page.goto(address);
      return page;
    };
    const tv = await open(url, shots ? { width:1920, height:1080 } : { width:1280, height:720 }), phones = [];
    await tv.evaluate(() => GamesBoardLoader.all());
    for (const name of game === 8 ? ["Sam", "Jo", "Max", "Ada", "Kit"] : ["Sam", "Jo"]) {
      const page = await open(new URL("./", url).href, { width:390, height:844 });
      await page.locator("#name").fill(name);
      await page.locator("#join").click();
      await tv.waitForFunction(n => phoneNames.includes(n), name);
      phones.push(page);
    }
    // The setup page shows the pace, and one press changes it.
    await tv.evaluate(game => intro(game), game);
    const pace = tv.locator(".setup-pace");
    assert.match(await pace.innerText(), /Relaxed/);
    for (const name of [/Normal/, /Quick/, /Relaxed/]) { await pace.click(); assert.match(await pace.innerText(), name); }
    await tv.evaluate(() => {
      // Every pause, how long it lasted, and whether the match moved on underneath it.
      window.beats = [];
      // A trade asked for during a pause waits, then goes to the table the moment it ends.
      new MutationObserver(() => {
        const card = document.querySelector(".beat"), last = beats.at(-1);
        if (last && !last.ms && last.card !== card) { last.ms = performance.now() - last.at; last.after = s.match.offer ? last.step : s.step; }
        if (card && last?.card !== card) beats.push({ card, at:performance.now(), step:s.step, text:card.innerText.replace(/\s+/g, " "), next:!!card.querySelector(".beat-next"), big:!card.matches(".beat-short") });
      }).observe(document.body, { childList:true });
    });
    await tv.locator(".setup-start").click();
    await tv.waitForFunction(() => Number.isInteger(s.step) && !s.completed);
    let seed = game * 7919 + 5, seen = 0, handed = 0;
    const kinds = new Set(), random = n => Math.floor((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32 * n);
    const until = Date.now() + 150000;
    while (Date.now() < until && (handed < MOVES || seen < MOVES)) {
      const now = await tv.evaluate(() => { const b = beats.at(-1); return { n:beats.length, held:GamesBoardBeat.holding(s), step:s.step, next:b?.next, big:b?.big, over:!!document.querySelector(".result") }; });
      if (now.over) {
        await tv.evaluate(game => { intro(game); document.querySelector(".setup-start").click(); }, game);
        continue;
      }
      if (now.held && now.n > seen) {
        seen = now.n;
        if (now.next || game === 8) handed++;
        // The phone tells the same story, and nothing on the TV or a phone moves the match on.
        // News about somebody else stays off the phones it does not involve.
        const involved = await tv.evaluate(() => {
          if (!GamesBoardBeat.holding(s)) return null;
          const views = Object.fromEntries(phoneNames.map((_, i) => [i + 1, companion.view(i)])), news = newsAbout(views);
          return phoneNames.map((_, i) => news.told.includes(i) || news.next.includes(i));
        });
        const shows = (page, yes) => page.waitForFunction(yes => yes === !!(!document.querySelector("#beat").hidden && document.querySelector("#beat").innerText.trim()), yes, { timeout:2500 }).catch(() => null);
        const told = !involved || (await Promise.all(phones.slice(0, 2).map((page, i) => shows(page, !!involved[i])))).every(Boolean);
        if (shots && kinds.size < 9) {
          const kind = [now.next, now.big, kinds.size].join();
          kinds.add(kind);
          await tv.waitForTimeout(250);
          await Promise.all([tv.screenshot({ path:shots + "/beat" + game + "-" + kinds.size + "-tv.png" }), ...phones.slice(0, 2).map((p, i) => p.screenshot({ path:shots + "/beat" + game + "-" + kinds.size + "-phone" + (i + 1) + ".png" }))]);
        }
        const during = await tv.evaluate(() => {
          if (!GamesBoardBeat.holding(s)) return null;
          const step = s.step;
          document.querySelectorAll("main button:not(header button)").forEach(b => b.matches(".yk-hand *") || b.click());
          return { step, now:s.step, still:GamesBoardBeat.holding(s), open:Array.from({ length:teams }, (_, i) => companion?.open(i) || []).flat() };
        });
        if (during) {
          assert.ok(told, "the phones it involves say what happened, and the others stay quiet");
          assert.equal(during.now, during.step, "a press on the table waits");
          assert.ok(during.still, "the news stays up");
          assert.deepEqual(during.open.filter(k => !["jump", "call", "catch", "trade", "withdraw"].includes(k)), [], "no phone may move yet");
        }
        continue;
      }
      if (now.held) { await tv.waitForTimeout(100); continue; }
      for (const page of phones) await page.evaluate(pick => {
        const box = [...document.querySelectorAll("button")].filter(b => !b.disabled && b.offsetParent && !b.closest("#strip, #profile, #cheer") && !/Edit|How to play|Text size|^Guess /.test(b.innerText));
        const input = document.querySelector("#play input:not([type=range]), #game input:not([type=range])");
        if (input?.offsetParent && !input.value) { input.value = "Zephyr"; input.dispatchEvent(new Event("input", { bubbles:true })); }
        for (const grid of document.querySelectorAll("#game *")) if (grid.onpointerdown && !grid.matches("button")) {
          const r = grid.getBoundingClientRect();
          grid.setPointerCapture = () => {};
          grid.onpointerdown({ pointerId:1, clientX:r.left + r.width * (pick % 97) / 97, clientY:r.top + r.height * (pick % 89) / 89, preventDefault() {} });
        }
        const main = box.find(b => b.matches(".primary")), chosen = main && pick % 2 ? main : box[pick % (box.length || 1)];
        if (chosen?.matches(".peek")) { chosen.setPointerCapture = () => {}; chosen.onpointerdown({ pointerId:1 }); chosen.onpointerup(); }
        chosen?.click();
      }, random(1e6));
      await tv.waitForTimeout(150);
    }
    const beats = await tv.evaluate(() => window.beats.map(({ card, ...b }) => b)), done = beats.filter(b => b.ms);
    console.log("game " + game + ": " + beats.length + " pauses\n" + beats.slice(0, 14).map(b => "   " + Math.round(b.ms || 0) + " ms  " + b.text).join("\n"));
    assert.ok(done.length >= 3 && handed >= 2, "game " + game + " pauses after moves");
    // Shorter ones may be cut short by a race in You Know.
    if (game !== 7) for (const b of done) {
      assert.ok(b.ms > 1300, b.text + " was up for " + b.ms);
      assert.equal(b.after, b.step, "the match waited for: " + b.text);
    }
    // Pause holds the news for as long as people like, and Continue moves on.
    await tv.evaluate(() => { GamesBoardBeat.stop(); GamesBoardBeat.play({ session:s, size:"turn", lines:["Something happened."], next:"Jo", done() { window.moved = true; } }); });
    await tv.getByRole("button", { name:"Pause", exact:true }).click();
    await tv.waitForTimeout(5200);
    assert.ok(await tv.evaluate(() => GamesBoardBeat.holding(s) && !window.moved), "Pause holds it");
    await tv.getByRole("button", { name:/Continue/ }).click();
    assert.ok(await tv.evaluate(() => window.moved && !document.querySelector(".beat")), "Continue moves on");
    // Leaving in the middle takes the news away with the match.
    await tv.evaluate(() => { window.moved = false; GamesBoardBeat.play({ session:s, size:"short", lines:["Something happened."], done() { window.moved = true; } }); home(); });
    await tv.waitForTimeout(1900);
    assert.ok(await tv.evaluate(() => !document.querySelector(".beat") && !window.moved), "home clears it");
    assert.deepEqual(errors, []);
    console.log("game " + game + " ok");
  } finally { server.kill(); }
}
(async () => {
  const browser = await chromium.launch({ channel:"msedge" });
  const results = await Promise.allSettled((wanted.length ? wanted : [0,1,2,3,4,5,6,7,8]).map(game => check(browser, game).catch(error => { console.error("game " + game, error); throw error; })));
  await browser.close();
  process.exitCode = results.some(r => r.status === "rejected") ? 1 : 0;
})();
