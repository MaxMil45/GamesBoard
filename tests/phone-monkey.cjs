// Run with node tests/phone-monkey.cjs [presses] [game…]. Four phones on a real relay press random buttons in every game.
// Reports any page error, a page that could not be drawn, sideways scrolling, and a match that stops moving.
const { spawn } = require("node:child_process"), { chromium } = require("./browser.cjs");
const presses = Number(process.argv[2] || 150), wanted = process.argv.slice(3).map(Number);
(async () => {
  const browser = await chromium.launch({ channel:"msedge" });
  let problems = 0;
  for (const game of wanted.length ? wanted : [0,1,2,3,4,5,6,7,8]) {
    const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), base = new URL("./", url).href;
    const context = await browser.newContext({ viewport:{ width:1280, height:720 }, reducedMotion:"reduce" }), seen = new Set();
    const report = text => { if (!seen.has(text) && seen.size < 8) { seen.add(text); problems++; console.log("game", game, text); } };
    const watch = (page, who) => {
      page.setDefaultTimeout(15000);
      page.on("pageerror", e => report(who + " ERROR " + (e.stack || e.message).split("\n").slice(0, 4).join(" | ")));
      page.on("console", m => /could not be drawn|did not load/.test(m.text()) && report(who + " " + m.text().split("\n").slice(0, 4).join(" | ")));
      return page;
    };
    const tv = watch(await context.newPage(), "TV"), phones = [];
    await tv.addInitScript(() => localStorage.setItem("gamesboard:quality", "Low"));
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    for (const name of ["Ann","Bob","Cat","Dan"]) {
      const page = watch(await (await browser.newContext({ viewport:{ width:[320,360,390,412][phones.length], height:640 } })).newPage(), "PHONE");
      await page.goto(base);
      await page.locator("#name").fill(name);
      await page.locator("#join").click();
      await tv.waitForFunction(n => phoneNames.includes(n), name);
      phones.push(page);
    }
    let seed = game * 7919 + 3, matches = 0, still = 0, mark = "";
    // The high bits: the low ones repeat, and one phone would always press the same button.
    const random = n => Math.floor((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32 * n);
    const begin = () => tv.evaluate(game => { if (game === 8) seatPlans[8] = Array(6).fill("computer"); intro(game); document.querySelector(".setup-start").click(); }, game);
    await begin();
    for (let n = 0; n < presses; n++) {
      for (const page of phones) {
        const wide = await page.evaluate(pick => {
          const box = [...document.querySelectorAll("button")].filter(b => !b.disabled && b.offsetParent && !b.closest("#strip, #profile, #cheer"));
          const input = document.querySelector("#play input:not([type=range]), #game input:not([type=range])");
          if (input?.offsetParent && !input.value) { input.value = "Zephyr"; input.dispatchEvent(new Event("input", { bubbles:true })); }
          // The sea in Battlefleet is a chart to touch, not a set of buttons.
          for (const grid of document.querySelectorAll("#game *")) if (grid.onpointerdown && !grid.matches("button")) {
            const r = grid.getBoundingClientRect();
            grid.setPointerCapture = () => {};
            grid.onpointerdown({ pointerId:1, clientX:r.left + r.width * (pick % 97) / 97, clientY:r.top + r.height * (pick % 89) / 89, preventDefault() {} });
          }
          // Every other press goes to the main button, so a long list of choices still leads somewhere.
          const main = box.find(b => b.matches(".primary"));
          const chosen = main && pick % 2 ? main : box[pick % (box.length || 1)];
          // A role in Mafia is read by holding it, so press and let go as a finger does.
          if (chosen?.matches(".peek")) { chosen.setPointerCapture = () => {}; chosen.onpointerdown({ pointerId:1 }); chosen.onpointerup(); }
          chosen?.click();
          return document.documentElement.scrollWidth > innerWidth + 1 ? document.querySelector("h2")?.innerText || "?" : "";
        }, random(1e6));
        if (wide) report("PHONE scrolls sideways on: " + wide);
      }
      await tv.waitForTimeout(120);
      const now = await tv.evaluate(() => document.querySelector(".result") ? "over" : JSON.stringify([s.step, s.match]));
      if (now === "over") { matches++; still = 0; await begin(); }
      else if (now !== mark) still = 0;
      else if (++still === 60) {
        report("STUCK: " + (await Promise.all([tv, ...phones].map(p => p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 160))))).join(" || "));
        await begin();
        still = 0;
      }
      mark = now;
    }
    console.log("game", game, "done,", matches, "matches finished");
    for (const page of phones) await page.context().close();
    await context.close();
    server.kill();
  }
  await browser.close();
  console.log(problems, "problems");
  process.exitCode = problems ? 1 : 0;
})().catch(error => { console.error(error); process.exit(1); });
