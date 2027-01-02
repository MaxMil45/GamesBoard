// The Codewords turn timer, on the TV and on a phone over the real relay.
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("./browser.cjs");
const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
server.stderr.pipe(process.stderr);
const shot = (page, name) => process.env.GAMESBOARD_CAPTURES && page.screenshot({ path:require("node:path").join(process.env.GAMESBOARD_CAPTURES, name + ".png") });

(async () => {
  let browser;
  try {
    const url = (await new Promise(resolve => server.stdout.once("data", resolve))).toString().trim(), errors = [];
    browser = await chromium.launch({ channel:"msedge" });
    const tv = await browser.newPage({ viewport:{ width:1920, height:1080 } }), phone = await browser.newPage({ viewport:{ width:390, height:844 } });
    for (const page of [tv, phone]) { page.setDefaultTimeout(20000); page.on("pageerror", e => errors.push(e.message)); }
    await tv.addInitScript(() => { localStorage.setItem("gamesboard:quality", "Low"); localStorage.setItem("gamesboard:pace", "0"); });
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    await phone.goto(new URL("./", url).href);
    await phone.waitForFunction(() => document.querySelector("#connection").title === "Connected");
    await phone.locator("#name").fill("Ana");
    await phone.locator('[data-seat="1"]').last().click();
    await phone.locator("#join").click();
    await tv.waitForFunction(() => phoneNames[0] === "Ana");

    // Off, 1, 2, 3 and round to off again.
    await tv.evaluate(() => { localStorage.setItem("gamesboard:codewords-starter", "0"); intro(0); });
    const option = tv.locator(".setup button").filter({ hasText:/^Timer/ });
    for (const text of ["Off", "1 min", "2 min", "3 min", "Off"]) {
      assert.equal(await option.textContent(), "Timer · " + text);
      if (text === "2 min") await shot(tv, "timer-setup");
      await option.click();
    }
    await tv.evaluate(() => start(2));
    await tv.locator(".callout").getByText("Round 1").waitFor();
    await shot(tv, "round-1");
    const clock = tv.locator(".cw-clock"), small = phone.locator(".codewords .timer");
    await tv.waitForFunction(() => seatClaims[0]);
    await phone.getByRole("button", { name:/give the clues/i }).click();
    await small.filter({ hasText:/0:5\d/ }).waitFor();
    await tv.waitForFunction(() => companion.view(0).giver === "me");

    // Another phone with the same name in the same seat must not get the key. After a restart every phone has a new claim,
    // so the saved clue-giver goes by name and keeps the job.
    assert.deepEqual(await tv.evaluate(() => {
      const claim = seatClaims[0], givers = s.givers, role = () => companion.view(0).giver, seen = [role()];
      seatClaims[0] = "another";
      seen.push(role());
      s.givers = JSON.parse(JSON.stringify(givers));
      seen.push(role());
      [seatClaims[0], s.givers] = [claim, givers];
      return seen;
    }), ["me", "", "me"]);
    await phone.locator(".codewords form input").fill("ZEP");

    // The notepad is this phone's own: the TV never hears of it, news does not interrupt it, and a reload keeps it.
    await phone.locator(".codewords .notes summary").click();
    const pad = phone.getByRole("textbox", { name:"My notes" });
    await pad.pressSequentially("maybe ROBIN");
    await tv.evaluate(() => { s.step++; broadcast(); });
    await phone.waitForTimeout(600);
    await pad.pressSequentially(" later");
    assert.equal(await pad.inputValue(), "maybe ROBIN later");
    await pad.scrollIntoViewIfNeeded();
    await shot(phone, "notes");
    await phone.reload();
    await phone.waitForFunction(() => document.querySelector(".codewords .notes textarea")?.value === "maybe ROBIN later");
    await phone.locator(".codewords form input").fill("ZEP");

    // An open window stops it, on the phone too, and nobody loses what they are typing.
    await tv.getByRole("button", { name:"How to play" }).click();
    await tv.waitForTimeout(700);
    const held = [await clock.textContent(), await small.textContent()];
    await tv.waitForTimeout(1600);
    assert.deepEqual([await clock.textContent(), await small.textContent()], held);
    await tv.evaluate(() => document.querySelector("dialog[open]").close());
    await tv.waitForFunction(was => document.querySelector(".cw-clock").textContent !== was, held[0]);
    assert.equal(await phone.locator(".codewords form input").inputValue(), "ZEP");
    await shot(tv, "timer-tv"); await shot(phone, "timer-phone");

    // A clue brings a fresh clock for the guesses. A card does not.
    await tv.evaluate(() => { s.clockLeft = 30000; });
    await phone.locator(".codewords form input").fill("ZEPHYR");
    await phone.getByRole("button", { name:"Give clue" }).click();
    await tv.waitForFunction(() => s.match.phase === "guess" && !GamesBoardBeat.holding(s));
    assert(await tv.evaluate(() => s.clockLeft > 55000));
    await tv.evaluate(() => { s.clockLeft = 20000; const mine = s.match.key.indexOf(0); [...document.querySelectorAll(".cw-card-picker button")][mine].click(); });
    await tv.waitForFunction(() => s.match.guessesUsed === 1 && !GamesBoardBeat.holding(s));
    assert(await tv.evaluate(() => s.clockLeft <= 20000));

    // Time runs out on the guesses, then on the other team's clue.
    await tv.evaluate(() => { s.clockLeft = 1500; });
    await tv.waitForFunction(() => s.match.current === 1 && s.match.phase === "clue");
    await tv.getByText("Time’s up!").first().waitFor();
    await shot(tv, "timer-up");
    await tv.locator(".callout").getByText(/Cobalt’s turn/).waitFor();
    await shot(tv, "round-other"); await shot(phone, "round-phone");
    assert(await tv.evaluate(() => s.clockLeft > 55000));
    await tv.evaluate(() => { s.clockLeft = 1000; });
    await tv.waitForFunction(() => s.match.current === 0 && s.match.phase === "clue");
    assert.equal(await tv.evaluate(() => s.match.turnNumber), 3);
    await tv.locator(".callout").getByText("Round 2").waitFor();
    await phone.locator(".codewords .status").getByText("Round 2").waitFor();
    await shot(tv, "round-2");

    // With the timer off there is no clock anywhere.
    await tv.evaluate(() => { localStorage.setItem("gamesboard:cw-timer", "0"); home(); intro(0); start(2); });
    await phone.getByRole("button", { name:/give the clues/i }).waitFor();
    assert.equal(await clock.count() + await small.count(), 0);
    assert.deepEqual(errors, []);
    console.log("Codewords timer passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
