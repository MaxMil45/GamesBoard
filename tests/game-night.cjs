// Run with node tests/game-night.cjs. Checks in Edge that results stay secret until they land, that the big calls
// appear, that Play again starts the same line-up at once, and that the evening's score adds up.
const { chromium } = require("./browser.cjs");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");

(async () => {
  const browser = await chromium.launch({ channel:"msedge", args:["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport:{ width:1920, height:1080 } }), errors = [];
    page.setDefaultTimeout(60000);   // Without a graphics chip, one drawing of a table can take seconds.
    page.on("pageerror", e => errors.push(e.message));
    const shot = name => process.env.GAMESBOARD_CAPTURES && page.screenshot({ path:join(process.env.GAMESBOARD_CAPTURES, name + ".png") });
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());

    // Codewords: touching the Blackout flips the card in front of everyone before the result appears.
    await page.evaluate(() => {
      localStorage.setItem("gamesboard:codewords-starter", "0");
      intro(0);
      start(2);
      document.querySelector("#cw-clue-word").value = "ZEBRAFISH";
      document.querySelector(".cw-give-clue").click();
    });
    await page.waitForTimeout(600);
    await shot("codewords");
    const word = await page.evaluate(() => s.match.board[s.match.key.indexOf("loss")]);
    // The page itself notes what shows and when: without a graphics chip the whole flip can pass before a test gets to look.
    const before = await page.evaluate(word => {
      window.shownInOrder = [];
      new MutationObserver(() => {
        for (const k of [".callout", ".result"]) {
          const found = document.querySelector(k);
          if (found && !shownInOrder.some(x => x[0] === k)) shownInOrder.push([k, found.textContent]);
        }
      }).observe(document.body, { childList:true, subtree:true });
      [...document.querySelectorAll(".cw-card-picker button")].find(b => (b.getAttribute("aria-label") || b.textContent.trim()) === word).click();
      return [s.match.phase, document.querySelectorAll(".cw-stage canvas").length, document.querySelectorAll(".result, .callout").length, document.querySelector(".cw-history").innerText];
    }, word);
    assert.deepEqual(before.slice(0, 3), ["over", 1, 0]);
    assert.doesNotMatch(before[3], /BLACKOUT/);
    if (process.env.GAMESBOARD_CAPTURES) {
      await page.locator(".callout").getByText("Blackout!").waitFor();
      await shot("blackout");
    }
    await page.locator(".result").waitFor();
    const seen = await page.evaluate(() => window.shownInOrder);
    assert.deepEqual(seen.map(x => x[0]), [".callout", ".result"]);
    assert.match(seen[0][1], /Blackout!/);
    assert.match(await page.locator(".tonight").innerText(), /Tonight · 1 game[\s\S]*Team 2\s+1/);
    await shot("result");

    // Play again keeps the line-up and goes straight to the table. A second win is a streak.
    await page.getByRole("button", { name:"Play again", exact:true }).click();
    assert.deepEqual(await page.evaluate(() => [game, teams, s.match.phase, s.match.revealed.some(Boolean)]), [0, 2, "clue", false]);
    await page.evaluate(() => { score = [9, 1]; intro(7); start(3, true, [1, 2]); score = [0, 5, 0]; finish(); });
    assert.match(await page.locator(".tonight").innerText(), /Tonight · 2 games/);
    await page.getByRole("button", { name:"Play again", exact:true }).click();
    assert.deepEqual(await page.evaluate(() => [game, teams, s.solo, s.bots]), [7, 3, true, [1, 2]]);
    await page.evaluate(() => { score = [0, 5, 0]; finish(); });
    assert.match(await page.locator(".tonight").innerText(), /has won 2 in a row/);
    await page.getByRole("button", { name:"Change players or options" }).click();
    await page.locator(".setup").waitFor();
    await page.evaluate(() => home());
    assert.match(await page.locator(".lobby-night").innerText(), /leads tonight/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1));
    await page.waitForTimeout(700);
    await shot("home");

    // End night shows awards built from tonight's real games, works with the TV remote, and fits on screen.
    await page.getByRole("button", { name:"End night", exact:true }).click();
    await page.locator(".night-awards").waitFor();
    assert.match(await page.locator(".night-awards").innerText(), /Tonight’s Awards/);
    assert.ok(await page.locator(".award-card").count() >= 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1));
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Start new night");
    await page.keyboard.press("Escape");
    await page.locator(".lobby").waitFor();
    await page.getByRole("button", { name:"End night", exact:true }).click();
    await page.locator(".night-awards").waitFor();
    await page.getByRole("button", { name:"Start new night", exact:true }).click();
    await page.getByRole("button", { name:"Confirm new night", exact:true }).click();
    await page.locator(".lobby").waitFor();
    assert.equal(await page.evaluate(() => GamesBoardParty.night().games), 0);

    // The next evening starts from nothing.
    await page.evaluate(() => GamesBoardParty.tally(["Ana"], ["Ana", "Ben"], { game:0, title:"Codewords" }));
    assert.equal(await page.evaluate(() => {
      const n = JSON.parse(localStorage.getItem("gamesboard:night"));
      localStorage.setItem("gamesboard:night", JSON.stringify({ ...n, at:Date.now() - 7 * 3600 * 1000 }));
      return GamesBoardParty.night().games;
    }), 0);

    // Battlefleet: a direct hit is not on the screen in any form until the shell comes down.
    const cell = await page.evaluate(() => {
      intro(6);
      start(1);
      const F = GamesBoardFleet;
      let g = F.create({ mode:"ai", level:0, starter:0, random:Math.random });
      g = F.apply(g, { type:"shuffle", fleet:F.randomFleet(Math.random) }).state;
      s = { ...s, match:F.apply(g, { type:"ready" }).state };
      sea();
      // Notes each big call as it appears, as a slow machine can show one and take it down between two looks.
      window.called = [];
      new MutationObserver(() => document.querySelectorAll(".callout").forEach(x => { if (called.at(-1) !== x.textContent) called.push(x.textContent); }))
        .observe(document.body, { childList:true, subtree:true, characterData:true });
      return s.match.sides[1].ships[4].cells[0];
    });
    const calls = text => page.waitForFunction(text => called.some(x => x.includes(text)), text);
    const ready = () => page.waitForFunction(() => { const c = document.querySelector(".bf-scene canvas"); return c && !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await ready();
    await page.waitForTimeout(300);
    // Click and look in one step, or a slow machine lands the shell in between.
    const [text, marks] = await page.evaluate(cell => {
      document.querySelector('[data-cell="' + cell + '"]').click();
      return [document.querySelector(".bf-scene").innerText, document.querySelectorAll(".callout, .bf-cell.hit").length];
    }, cell);
    assert.doesNotMatch(text, /Hit/);
    assert.equal(marks, 0);
    await calls("Hit!");
    await shot("hit");
    await page.locator('[data-cell="' + cell + '"].hit').waitFor();
    // Two shots later the ship goes down with its name called.
    await page.evaluate(() => { s.match = { ...s.match, current:0 }; sea(); });
    await ready();
    await page.waitForTimeout(300);
    await page.locator('[data-cell="' + (await page.evaluate(() => s.match.sides[1].ships[4].cells[1])) + '"]').click();
    await calls("You got the Destroyer");
    await page.waitForTimeout(500);
    await shot("sunk");

    // A screen that cannot keep up goes to the flat board, even with a shell in the air. The shot still counts out loud,
    // and a winning one still brings up the result.
    for (const winning of [false, true]) {
      const target = await page.evaluate(winning => {
        intro(6);
        start(1);
        const F = GamesBoardFleet;
        let g = F.create({ mode:"ai", level:0, starter:0, random:Math.random });
        g = F.apply(g, { type:"shuffle", fleet:F.randomFleet(Math.random) }).state;
        g = F.apply(g, { type:"ready" }).state;
        const cells = g.sides[1].ships.flatMap(ship => ship.cells);
        if (winning) while (cells.length > 1) g = { ...F.apply(g, { type:"fire", cell:cells.shift() }).state, current:0 };
        s = { ...s, match:g };
        sea();
        return cells[0];
      }, winning);
      await ready();
      await page.waitForTimeout(300);
      await page.evaluate(cell => {
        called.length = 0;
        document.querySelector('[data-cell="' + cell + '"]').click();
        setTimeout(() => document.querySelector(".bf-scene canvas").dispatchEvent(new Event("webglcontextlost")), 300);
      }, target);
      await calls(winning ? "You got the" : "Hit!");
      if (winning) await page.locator(".result").waitFor();
    }

    // A settled table is redrawn in finer detail than a moving one, and then left alone.
    // Automatic leaves the finer detail out on a slow machine, such as one without a graphics chip, so ask for High.
    await page.evaluate(() => { GamesBoardQuality.choose("High"); intro(4); start(2); });
    const size = () => page.evaluate(() => { const c = document.querySelector(".ri-stage canvas"); return c.width / c.clientWidth; });
    await page.waitForFunction(() => { const c = document.querySelector(".ri-stage canvas"); return c.width > c.clientWidth * 1.4; });
    assert.ok(await size() <= 2);
    assert.deepEqual(errors, []);
    console.log("Game night passed");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
