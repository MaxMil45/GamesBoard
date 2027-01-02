// Set up every game with its first two places swapped by hand.
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel:"msedge" });
  try {
    const page = await browser.newPage({ viewport:{ width:1280, height:720 }, reducedMotion:"reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(10000);
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    for (let i = 0; i < 9; i++) {
      await page.evaluate(i => {
        home();
        if (lineUps[i]) picked[i] = lineUps[i].findIndex(([,n,solo]) => n === 2 && !solo);
        intro(i);
      }, i);
      const controls = page.locator(".setup .place-card"), places = () => page.evaluate(() => orderDraft.order.slice(0, 2));
      // Codewords with nobody's phone has no people to move.
      if (i === 0) {
        assert.equal(await controls.count(), 0);
        continue;
      }
      await page.locator(".place-mix").click();
      assert.equal(await page.evaluate(() => new Set(orderDraft.order).size === orderDraft.order.length), true);
      if (await page.locator(".place-reset").count()) await page.locator(".place-reset").click();
      assert.deepEqual(await places(), [0, 1]);
      // By hand: dropped on each other they swap, and dropped on nothing they go back.
      const from = await controls.nth(0).boundingBox(), to = await controls.nth(1).boundingBox();
      const drag = async (x, y) => {
        const at = await controls.nth(0).boundingBox();
        await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
        await page.mouse.down();
        await page.mouse.move(x, y, { steps:6 });
        await page.mouse.up();
      };
      const plan = await page.evaluate(i => JSON.stringify(seatPlans[i]), i);
      await drag(from.x + from.width / 2, 2);
      assert.deepEqual(await places(), [0, 1]);
      await drag(to.x + to.width / 2, to.y + to.height / 2);
      assert.deepEqual(await places(), [1, 0], "dragged " + i);
      assert.equal(await page.evaluate(i => JSON.stringify(seatPlans[i]), i), plan, "a drag is not a press");
      // With a remote: one, then the other. Where a press changes a seat instead, Swap seats comes first.
      {
        const button = page.locator(".place-swap");
        assert.equal(await button.count(), await page.evaluate(i => seatPlans[i] ? 1 : 0, i));
        for (const wanted of [[0, 1], [1, 0]]) {
          if (await button.count()) await button.press("Enter");
          await controls.nth(0).press("Enter");
          await controls.nth(1).press("Enter");
          assert.deepEqual(await places(), wanted);
          assert.equal(await page.evaluate(i => JSON.stringify(seatPlans[i]), i), plan, "moving changes nobody");
        }
      }
      if (process.env.SHOTS) await page.screenshot({ path:process.env.SHOTS + "/order-" + i + ".png" });
      await page.locator(".setup-start").click();
      await page.waitForFunction(() => Number.isInteger(s.step));
      assert.deepEqual(await page.evaluate(() => s.localOrder.slice(0, 2)), [1, 0]);
      assert.equal(await page.evaluate(() => validGameState(game, s, teams)), true, "save " + i);
      console.log("Order passed", i);
    }
    for (const mode of ["Easy", "Normal", "Hard", "Classic"]) {
      await page.evaluate(() => { home(); intro(0); });
      await page.locator(".cw-themes button").filter({hasText:mode}).first().click();
      await page.locator(".setup-start").click();
      await page.waitForFunction(() => s.match?.board?.length === 25);
      assert.equal(await page.evaluate(() => s.match.theme), mode.toLowerCase());
      console.log("Words passed", mode);
    }
    // The bigger board gives the cards more of the screen, is remembered, and can be switched off again.
    const stage = async () => {
      await page.evaluate(() => { home(); intro(0); });
      await page.locator(".setup-start").click();
      await page.waitForFunction(() => s.match?.board?.length === 25);
      return page.evaluate(() => $.querySelector(".cw-right").getBoundingClientRect().left - $.querySelector(".cw-left").getBoundingClientRect().right);
    };
    const normal = await stage();
    await page.evaluate(() => { home(); intro(0); });
    await page.locator(".setup-board").click();
    assert.match(await page.locator(".setup-board").textContent(), /Close-up/);
    assert.ok(await stage() > normal * 1.1, "The side panels make room");
    await page.reload();
    assert.equal(await page.evaluate(() => document.body.classList.contains("big-board")), true);
    await page.evaluate(() => GamesBoardLoader.all());
    await page.evaluate(() => intro(0));
    await page.locator(".setup-board").click();
    assert.match(await page.locator(".setup-board").textContent(), /Normal/);
    console.log("Close-up view passed");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
