const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
    });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      require("node:url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    console.log(
      await page.evaluate(() => [
        document.body.scrollHeight,
        document.querySelector("footer").getBoundingClientRect().bottom,
      ]),
    );
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector("footer").getBoundingClientRect().bottom <=
          innerHeight,
      ),
    );
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("h1").innerText(), "Bright Sparks");
    for (let i = 0; i < 7; i++) {
      let result = await page.evaluate((i) => {
        intro(i);
        start(i > 0 && i < 5 ? 4 : 1);
        let height = document
          .querySelector("footer")
          .getBoundingClientRect().bottom;
        for (let j = 0; j < 160; j++) {
          let b = [...document.querySelectorAll("button:enabled")].slice(1);
          if (b.some((x) => x.innerText == "Play again")) return [i, j, height];
          if (!b.length) throw Error("No moves " + i);
          b[i === 0 ? 1 : 0].click();
        }
        throw Error("Stuck " + i);
      }, i);
      console.log(result);
    }
    if (process.argv[2]) {
      let base = process.argv[2];
      await page.goto(base + "tv");
      let a = await browser.newPage(),
        b = await browser.newPage();
      await Promise.all([a.goto(base), b.goto(base)]);
      await b.locator("select").selectOption("2");
      await a.getByText(/Harbour Street/).click({ timeout: 5000 });
      await a.getByText("Play with 2 teams").click({ timeout: 5000 });
      await a
        .getByText("Bid \u00a31", { exact: true })
        .click({ timeout: 5000 });
      await b.getByText("Pass").click({ timeout: 5000 });
      await page.getByText(/Lot 2/).waitFor({ timeout: 5000 });
      await page.evaluate(() => {
        intro(0);
        start(1);
      });
      await a.getByText(/Secret targets/).waitFor({ timeout: 5000 });
      await b.locator("button").first().waitFor({ timeout: 5000 });
      assert.equal(await b.getByText(/Secret targets/).count(), 0);
      console.log("Two controllers passed");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
