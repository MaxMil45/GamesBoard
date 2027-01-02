// Three phones on a real relay. Every phone says whether the moment is about its own player, and news or a question
// for one player stays off the others. Run with node tests/whose-moment.cjs. SHOTS=folder keeps a picture of each.
const { spawn } = require("node:child_process"), assert = require("node:assert/strict"), { chromium } = require("./browser.cjs");
const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
(async () => {
  let browser;
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), errors = [], phones = [];
    browser = await chromium.launch({ channel:"msedge" });
    const open = async (address, viewport) => {
      const page = await (await browser.newContext({ viewport })).newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", e => errors.push(e.stack));
      await page.goto(address);
      return page;
    };
    const tv = await open(url, { width:1280, height:720 });
    await tv.evaluate(() => { localStorage.setItem("gamesboard:quality", "Low"); localStorage.setItem("gamesboard:quiz-style", "wheel"); return GamesBoardLoader.all(); });
    for (const name of ["Sam", "Jo", "Max"]) {
      const page = await open(new URL("./", url).href, { width:390, height:844 });
      await page.locator("#name").fill(name);
      await page.locator("#join").click();
      await tv.waitForFunction(n => phoneNames.includes(n), name);
      phones.push(page);
    }
    const shot = async name => { if (process.env.SHOTS) for (const [i, p] of phones.entries()) await p.screenshot({ path:process.env.SHOTS + "/" + name + "-" + (i + 1) + ".png" }); };
    const says = (i, pattern) => phones[i].locator("#whose").filter({ hasText:pattern }).waitFor();
    const YOU = /Your turn/, NOT = /Not your turn/, ALL = /Everyone plays/;
    const play = async (game, teams) => {
      await tv.evaluate(([game, teams]) => { intro(game); start(teams); }, [game, teams]);
      await tv.waitForFunction(() => Number.isInteger(s.step) && companion?.session === s);
    };

    // One player's turn: theirs in colour, everybody else's in grey and naming who plays.
    for (const [game, name] of [[1, "wheel"], [2, "oligopoly"], [3, "road"], [7, "know"]]) {
      await play(game, 3);
      const now = await tv.evaluate(() => s.match.current);
      for (const i of [0, 1, 2]) {
        await says(i, i === now ? YOU : NOT);
        if (i !== now) await says(i, ["Sam", "Jo", "Max"][now]);
        assert.equal(await phones[i].evaluate(() => document.body.classList.contains("for-you")), i === now, name);
      }
      await shot(name);
    }

    // A wheel question is only on the phone of whoever answers it, unless somebody asks to play along.
    await play(1, 3);
    await tv.evaluate(() => { s.match.current = 0; s.match.phase = "choose"; s.match.die = 1; resumeMatchSnapshot(matchSnapshot()); });
    await phones[0].locator(".choices button").first().click();
    await tv.waitForFunction(() => ["question", "choose", "roll"].includes(s.match.phase));
    if (await tv.evaluate(() => s.match.phase) === "question") {
      await phones[1].locator("#along").waitFor();
      assert.equal(await phones[1].locator(".ask").count(), 0);
      await phones[0].locator(".ask").waitFor();
      await shot("question");
    }

    // News about Sam and Jo is on their phones and not on Max's.
    await play(3, 3);
    await tv.evaluate(() => { localStorage.setItem("gamesboard:pace", "0"); });
    const tell = news => tv.evaluate(news => { GamesBoardBeat.play({ session:s, size:"big", done() {}, ...news }); broadcast(); }, news);
    await tell({ who:"Sam", lines:["Sam paid Jo £50,000."] });
    for (const i of [0, 1]) await phones[i].locator("#beat", { hasText:"About you" }).waitFor();
    assert.ok(await phones[2].locator("#beat").isHidden());
    await shot("news");
    // Whoever is next hears that, and not the rest. Sam has no more to do with it.
    await tell({ who:"Jo", lines:["Jo bought a house."], next:"Max, spin the wheel!" });
    await phones[2].locator("#beat", { hasText:"You! Spin the wheel!" }).waitFor();
    await says(2, /You’re next/);
    assert.ok(!/house/.test(await phones[2].locator("#beat").innerText()));
    await phones[0].locator("#beat").waitFor({ state:"hidden" });
    await shot("next");
    await tv.evaluate(() => GamesBoardBeat.stop());

    // Two sides placing ships at once, and a lobby of three picking roles: everybody is asked.
    await play(6, 2);
    for (const i of [0, 1]) await says(i, ALL);
    await play(4, 3);
    await shot("isles");

    // An auction is for everyone, and leaves the screen of a player who drops out.
    await play(2, 3);
    await tv.evaluate(() => {
      const g = structuredClone(s.match);
      g.phase = "buy"; g.players[g.current].pos = 1;
      s.match = g; resumeMatchSnapshot(matchSnapshot());
    });
    await phones[await tv.evaluate(() => s.match.current)].locator("button", { hasText:/auction/i }).first().click();
    await phones[0].locator("#sale", { hasText:"Auction for everyone" }).waitFor();
    await shot("auction");
    await phones[0].locator("#out").click();
    await phones[0].locator("#sale").waitFor({ state:"hidden" });
    await says(0, NOT);
    await phones[0].locator("#rejoin").click();
    await phones[0].locator("#sale").waitFor();
    assert.deepEqual(errors, []);
    console.log("Every phone says whose moment it is");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
