// Run with node tests/guess-which.cjs. Captures a reproducible, legally played mid-game 1920x1080
// screenshot to docs/screens/guess-which.png and verifies WebGL2 3D hinged trays, manual/auto flipping,
// reload resume, previous-version v1 save message, and flat 2D fallback.
const { chromium } = require("playwright");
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

    // Build a legal mid-game Solo vs Hard AI Best-of-3 match with several hinged frames down on BOTH trays
    // and a vivid YES question displayed on the central speech-bubble placard.
    await page.evaluate(() => {
      const G = GamesBoardOdd;
      let showcase = G.create({
        mode: "solo",
        teams: 1,
        difficulty: "hard",
        bestOf: 3,
        autoFlip: true,
        pickMode: "deal",
        starter: 0,
      });
      showcase.sides[0].secret = 5;  // Bea (yellow straw hat, blonde, smiling)
      showcase.sides[1].secret = 11; // Hugo (green plaid cap, glasses, beard, grey hair, orange scarf)
      // Turn 1 (You): Ask "Hat?" -> YES (8 standing, 8 hinged flat down on Emerald tray)
      showcase = G.apply(showcase, { type: "ask", trait: "hat" }).state;
      // Turn 2 (AI): Ask "Smiling?" -> YES (8 standing, 8 hinged flat down on Amber tray)
      showcase = G.apply(showcase, { type: "ask", trait: "smiling" }).state;

      resumeMatchSnapshot({
        version: 2,
        game: 5,
        turn: 0,
        teams: 1,
        score: [0],
        payload: { step: 2, match: showcase, solo: true },
      });
    });

    await page.locator("canvas").waitFor({ timeout: 6000 });
    assert.ok(await page.evaluate(() => Boolean(document.querySelector("canvas").getContext("webgl2"))));
    await page.evaluate(() => document.fonts.ready);
    // Ensure portrait sprite sheet has decoded and painted onto the 3D frame textures
    await page.waitForFunction(() => Boolean(guessWhichSheetImage && guessWhichSheetImage.naturalWidth === 960));
    await page.waitForTimeout(350);
    await page.screenshot({ path: "docs/screens/guess-which.png" });
    console.log("Captured mid-game 1920x1080 screenshot to docs/screens/guess-which.png");

    // Verify manual flipping + auto-flip ruled out
    await page.evaluate(() => document.body.classList.add("reduced-motion"));
    await page.getByRole("button", { name: "Auto-flip · On", exact: true }).click();
    await page.getByRole("button", { name: "Auto-flip · Off", exact: true }).waitFor();
    await page.getByRole("button", { name: "Beard?", exact: true }).click();
    await page.getByRole("button", { name: /Auto-flip ruled out/ }).click();
    await page.getByRole("button", { name: "End turn", exact: true }).click();
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));

    // Reload and resume
    await page.reload();
    await page.getByRole("button", { name: "Continue · Guess Which", exact: true }).click();
    assert.match(await page.locator("main").innerText(), /Beard · Yes/);

    // Previous version v1 save produces clear previous-version message
    await page.evaluate(() =>
      resumeMatchSnapshot({ version: 1, game: 5, payload: { step: 1, list: [], deduction: {} } })
    );
    assert.match(await page.locator(".shelf small").innerText(), /previous version of Guess Which/i);

    // Flat 2D fallback when WebGL2 is unavailable
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl2" ? null : original.call(this, kind, ...rest);
      };
      intro(5);
      start(2);
    });
    assert.equal(await page.locator("canvas[aria-label*='flat']").count(), 1);
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));

    assert.deepEqual(errors, []);
    console.log("WebGL2 3D trays, manual/auto flip, reload resume, v1 save message and flat fallback passed");
  } finally {
    await browser.close();
  }
})();
