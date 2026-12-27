// Run with node tests/battlefleet.cjs. Captures a reproducible, legally played mid-game 1920x1080 screenshot and
// checks the 3D table, manual placement, firing, the sinking animation, reload resume, the previous-version
// message, the flat WebGL-free fallback and two-team private fleets.
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "msedge", args: ["--enable-unsafe-swiftshader"] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", m => {
      if (m.type() === "warning") console.warn(m.text().slice(0, 180));
    });
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    const click = name => page.getByRole("button", { name, exact: true }).click({ timeout: 10000 });
    await page.evaluate(() => document.body.classList.add("reduced-motion"));

    // Manual placement: pick a ship, rotate, tap squares, refuse an overlap.
    await page.evaluate(() => { intro(6); start(1); });
    await page.locator("canvas").waitFor({ timeout: 6000 });
    assert.ok(await page.evaluate(() => !!document.querySelector("canvas").getContext("webgl2")));
    await click("A1");
    assert.deepEqual(await page.evaluate(() => s.match.sides[0].ships[0].cells), [0, 1, 2, 3, 4]);
    await click("Rotate · Across");
    await click("A1");
    assert.match(await page.locator(".bf-note").innerText(), /overlaps the Carrier/);
    await click("J1");
    assert.match(await page.locator(".bf-note").innerText(), /hang off/);
    await click("B1");
    assert.deepEqual(await page.evaluate(() => s.match.sides[0].ships[1].cells), [10, 20, 30, 40]);
    assert.equal(await page.getByRole("button", { name: "Start battle", exact: true }).isDisabled(), true);
    await click("Shuffle");
    assert.equal(await page.evaluate(() => GamesBoardFleet.fleetComplete(s.match.sides[0].ships)), true);
    await click("Start battle");
    assert.equal(await page.evaluate(() => s.match.phase), "battle");

    // A reproducible mid-game: both sides fired about a dozen shots, one ship sunk each way.
    await page.evaluate(() => {
      const F = GamesBoardFleet;
      let seed = 41;
      const random = () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      let g = F.create({ mode: "ai", level: 2, starter: 0, random });
      g = F.apply(g, { type: "shuffle", fleet: F.randomFleet(random) }).state;
      g = F.apply(g, { type: "ready" }).state;
      let step = 0;
      // The player is the hard computer too, so shots are plausible, until each side has sunk something.
      while (step < 80 && (F.afloat(g, 0) === 5 || F.afloat(g, 1) === 5 || g.history.length < 36)) {
        g = F.apply(g, { type: "fire", cell: F.chooseShot(g, g.current, random, 2) }).state;
        step++;
      }
      // Leave the match with the player to fire.
      while (g.current !== 0) g = F.apply(g, { type: "fire", cell: F.chooseShot(g, 1, random, 2) }).state;
      resumeMatchSnapshot({ version: 2, game: 6, teams: 1, turn: 0, score: [F.afloat(g, 0)],
        payload: { step, match: g, settings: {}, solo: false } });
    });
    await page.locator("canvas").waitFor({ timeout: 6000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector("canvas").width > 1000);
    await page.waitForTimeout(600);
    // The table fades in once it is set out.
    await page.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await page.waitForTimeout(400);
    await page.screenshot({ path: "docs/screens/battlefleet.png" });
    const summary = await page.evaluate(() => ({ phase: s.match.phase, shots: s.match.history.length,
      mine: GamesBoardFleet.afloat(s.match, 0), theirs: GamesBoardFleet.afloat(s.match, 1) }));
    console.log("Captured", summary);
    assert.equal(summary.phase, "battle");

    // Fire from the pad, watch the computer answer, then reload and resume.
    const before = await page.evaluate(() => s.match.history.length);
    const target = await page.evaluate(() => document.querySelector(".bf-pad button.bf-cell:enabled").dataset.cell);
    await page.locator(`.bf-pad button[data-cell="${target}"]`).click();
    await page.waitForFunction(n => s.match.history.length >= n + 2, before, { timeout: 8000 });
    await page.waitForFunction(() => s.match.current === 0);
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await click("Continue · Battlefleet");
    assert.equal(await page.evaluate(() => s.match.history.length), before + 2);
    await page.evaluate(() => resumeMatchSnapshot({ game: 6, version: 1 }));
    assert.match(await page.locator(".shelf small").innerText(), /previous version of Battlefleet/);

    // Sinking: play until the player sinks a ship and check the callout and fleet list.
    await page.evaluate(() => {
      const F = GamesBoardFleet;
      intro(6);
      start(1);
      s.match.sides[1].ships = [{ cells: [0, 1, 2, 3, 4] }, { cells: [10, 20, 30, 40] }, { cells: [22, 23, 24] },
        { cells: [55, 56, 57] }, { cells: [98, 99] }];
      s.match.starter = 0;
      let g = F.apply(s.match, { type: "shuffle", fleet: F.randomFleet(Math.random) }).state;
      s.match = F.apply(g, { type: "ready" }).state;
      sea();
    });
    await page.locator("canvas").waitFor();
    await page.evaluate(() => document.body.classList.remove("reduced-motion"));
    for (const cell of ["J9", "J10"]) {
      await page.waitForFunction(() => s.match.current === 0 && !document.querySelector(".bf-pad button:disabled:not(.hit):not(.miss)"), null, { timeout: 8000 });
      await click(cell);
      await page.waitForTimeout(2800);
    }
    await page.locator(".bf-callout", { hasText:/Sunk the Destroyer/i }).waitFor({ timeout:8000 });
    assert.match(await page.locator(".bf-fleet").nth(1).innerText(), /Destroyer/);
    assert.ok(await page.locator(".bf-fleet").nth(1).locator("li.sunk").count() === 1);

    // Keyboard only: arrows move focus around the pad and Enter fires.
    await page.evaluate(() => document.body.classList.add("reduced-motion"));
    await page.waitForFunction(() => s.match.current === 0);
    await page.waitForTimeout(400);
    const focused0 = await page.evaluate(() => document.activeElement.dataset.cell);
    // The last column has nothing to its right.
    await page.keyboard.press(focused0 % 10 === 9 ? "ArrowLeft" : "ArrowRight");
    const focused1 = await page.evaluate(() => document.activeElement.dataset.cell);
    assert.notEqual(focused0, focused1);
    const count0 = await page.evaluate(() => s.match.history.length);
    await page.keyboard.press("Enter");
    await page.waitForFunction(n => s.match.history.length > n, count0);

    // Winning shows the result screen with both fleets.
    await page.evaluate(() => {
      const F = GamesBoardFleet;
      document.body.classList.add("reduced-motion");
      let seed = 5;
      const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
      let g = F.create({ mode: "ai", level: 1, starter: 0, random });
      g = F.apply(g, { type: "shuffle", fleet: F.randomFleet(random) }).state;
      g = F.apply(g, { type: "ready" }).state;
      const enemy = g.sides[1].ships.flatMap(ship => ship.cells);
      const mine = new Set(g.sides[0].ships.flatMap(ship => ship.cells));
      const quiet = [...Array(100).keys()].filter(c => !mine.has(c));
      for (const cell of enemy.slice(0, -1)) {
        g = F.apply(g, { type: "fire", cell }).state;
        g = F.apply(g, { type: "fire", cell: quiet.shift() }).state;
      }
      window.lastCell = F.label(enemy.at(-1));
      resumeMatchSnapshot({ version: 2, game: 6, teams: 1, turn: 0, score: [F.afloat(g, 0)],
        payload: { step: 30, match: g, settings: {}, solo: false } });
    });
    await click(await page.evaluate(() => window.lastCell));
    await page.getByText("Play again", { exact: true }).waitFor({ timeout: 6000 });
    assert.match(await page.locator("main").innerText(), /Victory! You sank the whole Computer fleet/);
    assert.equal(await page.locator(".bf-mini").count(), 2);

    // Two teams on one screen: fleets stay hidden unless a team asks to look at its own.
    await page.evaluate(() => { document.body.classList.add("reduced-motion"); intro(6); start(2); });
    await page.locator("canvas").waitFor();
    assert.equal(await page.locator(".bf-private").count(), 0);
    await click("Show my fleet on this screen");
    assert.match(await page.locator(".bf-warn").innerText(), /look away/);
    await click("Show fleet now");
    await click("Shuffle");
    assert.equal(await page.locator(".bf-private .c-S").count(), 17);
    await click("Ready · hand over");
    assert.equal(await page.locator(".bf-private").count(), 0, "the fleet is hidden again after the hand-over");
    assert.match(await page.locator(".bf-banner").innerText(), /Team 2/i);
    await click("Shuffle");
    await click("Start battle");
    for (const cell of ["B2", "C3", "D4"]) {
      const first = await page.evaluate(() => s.match.current);
      await click(cell);
      assert.equal(await page.evaluate(() => s.match.current), 1 - first);
    }
    assert.equal(await page.locator(".bf-private").count(), 0);
    await page.waitForTimeout(500);
    // The table fades in once it is set out.
    await page.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await page.waitForTimeout(400);
    await page.screenshot({ path: "docs/screens/battlefleet-teams.png" });

    // Flat fallback: no WebGL, same game, canvas taps place and fire.
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl2" ? null : original.call(this, kind, ...rest);
      };
      intro(6);
      start(1);
    });
    const flat = page.locator('canvas[aria-label*="flat"]');
    await flat.waitFor();
    await click("Shuffle");
    await click("Start battle");
    await page.evaluate(() => { if (s.match.current !== 0) s.match.current = 0, s.match.left = 1; sea(); });
    const box = await flat.boundingBox();
    // Tap the A1 square of the shots board (left board, top-left of the grid).
    await flat.click({ position: { x: box.width * 0.057, y: box.height * 0.178 } });
    await page.waitForFunction(() => s.match.history.length >= 1);
    assert.deepEqual(await page.evaluate(() => s.match.history[0]), [0, 0]);
    await page.evaluate(() => { HTMLCanvasElement.prototype.getContext = HTMLCanvasElement.prototype.getContext; });
    console.log("Flat fallback taps passed");

    assert.deepEqual(errors, []);
    console.log("Battlefleet browser checks passed");
  } finally {
    await browser.close();
  }
})();
