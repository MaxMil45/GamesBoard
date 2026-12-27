// Run with node tests/codewords.cjs. Capture a reproducible, legally played mid-game 1920x1080 screenshot
// and verify WebGL2 3D tabletop, card flip reveal, offline key peek confirm step, reload resume,
// previous-version v1 save message, and flat 2D fallback.
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "msedge", args: ["--enable-unsafe-swiftshader"] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on("pageerror", err => errors.push(err.message));
    page.on("console", m => {
      if (m.type() === "warning") console.warn(m.text().slice(0, 180));
    });
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());

    // Build a legal mid-game 2-team Codewords match with several Crimson, Cobalt and Neutral cards flipped
    // and Team 1 actively guessing on a crisp 3-word clue so the placard, key stand, stacks and 5x5 cards shine.
    await page.evaluate(() => {
      const G = GamesBoardOrbit;
      const curatedBoard = [
        "Anchor", "Castle", "Lantern", "Compass", "Velvet",
        "Bridge", "Falcon", "Glacier", "Harbour", "Marble",
        "Crown", "Ferry", "Orchard", "Phoenix", "Signal",
        "Coral", "Mirror", "Pillar", "Rocket", "Summit",
        "Beacon", "Dagger", "Island", "Shadow", "Voyage",
      ];
      // Ensure all 25 are clean and unique; assign balanced spatial distribution across the 5x5 grid.
      const layoutRoles = [
        0, 1, "neutral", 0, 1,
        "neutral", 0, 1, 0, "neutral",
        1, 0, "loss", 1, 0,
        0, "neutral", 1, "neutral", 0,
        1, "neutral", 0, 1, "neutral",
      ];
      let match = G.create({
        teams: 2,
        starter: 0,
        pool: curatedBoard,
        randomise: arr => [...arr],
      });
      match.board = curatedBoard;
      match.key = layoutRoles;

      const act = (type, data = {}) => {
        match = G.apply(match, { type, ...data }).state;
      };

      // Turn 1 (Team 1 - Crimson): Clue "MARITIME" (3) -> reveals Anchor (0), Harbour (8), Ferry (11), then stops early.
      act("giveClue", { word: "MARITIME", number: 3 });
      act("guess", { index: 0 });
      act("guess", { index: 8 });
      act("guess", { index: 11 });
      act("endGuessing");

      // Turn 2 (Team 2 - Cobalt): Clue "ROYAL" (2) -> reveals Castle (1), Crown (10), then hits Neutral Mirror (16).
      act("giveClue", { word: "ROYAL", number: 2 });
      act("guess", { index: 1 });
      act("guess", { index: 10 });
      act("guess", { index: 16 });

      // Turn 3 (Team 1 - Crimson): Clue "COASTLINE" (3) -> reveals Coral (15) & Island (22), still 2 guesses left!
      act("giveClue", { word: "COASTLINE", number: 3 });
      act("guess", { index: 15 });
      act("guess", { index: 22 });

      resumeMatchSnapshot({
        version: 2,
        game: 0,
        turn: match.current,
        teams: 2,
        score: [G.teamRemaining(match, 0), G.teamRemaining(match, 1)],
        payload: { step: 11, match, solo: false },
      });
    });

    await page.locator("canvas").waitFor({ timeout: 6000 });
    assert.ok(await page.evaluate(() => Boolean(document.querySelector("canvas").getContext("webgl2"))));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector("canvas").width > 1000);
    await page.waitForTimeout(300);
    // The table fades in once it is set out.
    await page.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await page.waitForTimeout(400);
    await page.screenshot({ path: "docs/screens/codewords.png" });
    console.log("Captured mid-game 1920x1080 screenshot to docs/screens/codewords.png");

    // Verify offline "Show key briefly" confirm step
    await page.getByRole("button", { name: "Show key briefly", exact: true }).click();
    assert.match(await page.locator(".cw-key-warn").innerText(), /look away/i);
    await page.getByRole("button", { name: "Reveal key now", exact: true }).click();
    assert.equal(await page.locator(".cw-mini-key span").count(), 25);
    await page.getByRole("button", { name: "Hide key", exact: true }).click();

    // Verify card reveal and reload resume
    const nextOwn = await page.evaluate(() =>
      s.match.board[s.match.key.findIndex((r, idx) => r === 0 && !s.match.revealed[idx])]
    );
    await page.locator(".cw-card-picker button", { hasText: nextOwn }).click();
    await page.waitForFunction(word => {
      const idx = s.match.board.indexOf(word);
      return s.match.revealed[idx] === true;
    }, nextOwn);

    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: "Continue · Codewords", exact: true }).click();
    assert.match(await page.locator("main").innerText(), /COASTLINE/);

    // Previous version v1 save produces clear previous-version message
    await page.evaluate(() =>
      resumeMatchSnapshot({ version: 1, game: 0, payload: { step: 1, board: [], targets: [], danger: [], used: [] } })
    );
    assert.match(await page.locator(".shelf small").innerText(), /previous version of Codewords/i);

    // Flat 2D fallback when WebGL2 is unavailable
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl2" ? null : original.call(this, kind, ...rest);
      };
      intro(0);
      start(2);
    });
    assert.equal(await page.locator("canvas[aria-label*='flat']").count(), 1);
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));

    assert.deepEqual(errors, []);
    console.log("WebGL2 3D table, key confirm step, reveal, reload resume, v1 save message and flat fallback passed");
  } finally {
    await browser.close();
  }
})();
