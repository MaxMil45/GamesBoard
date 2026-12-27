// Run with node tests/guess-which.cjs. Plays Guess Which in a real browser: typed questions, flipping, guesses, photos,
// saves and small screens. Also captures docs/screens/guess-which.png.
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on("pageerror", err => errors.push(err.message));
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    const button = name => page.getByRole("button", { name, exact: true });
    const ask = async text => {
      await page.getByLabel("Your question", { exact: true }).fill(text);
      await page.keyboard.press("Enter");
    };
    const down = () => page.locator(".gw-card.down").count();

    // With animation: the question is read out, the answer lands, and only then do the faces fall.
    await page.evaluate(() => {
      intro(5);
      start(1, true);
      s.match.sides[0].secret = 5;
      s.match.sides[1].secret = 11;
    });
    await ask("Is their hair ginger or blonde?");
    await page.locator(".gw-show").waitFor();
    assert.equal(await down(), 0);
    await page.locator(".gw-stamp.no").waitFor();
    // The computer asks back, and waits for a person to answer it. A wrong answer is queried, not accepted.
    await page.locator(".gw-reply").waitFor({ timeout: 15000 });
    const truth = await page.evaluate(() => GamesBoardOdd.slipped(s.match, false));
    await button(truth ? "No" : "Yes").click();
    assert.match(await page.locator(".gw-hint").innerText(), /another look/i);
    await page.getByLabel("Your answer").fill(truth ? "Yep, guilty!" : "Nope, not at all");
    await page.keyboard.press("Enter");
    await page.locator(".told .gw-said").waitFor();
    await page.waitForFunction(() => s.match.current === 0 && $.querySelector("#gw-question"), null, { timeout: 15000 });
    assert.equal(await down(), await page.evaluate(() => s.match.sides[0].flipped.filter(Boolean).length));
    assert.ok(await down() > 0);
    // Letters in the box are typing, not shortcuts.
    await page.keyboard.type("freckles");
    assert.equal(await page.getByLabel("Your question", { exact: true }).inputValue(), "freckles");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.screenshot({ path: "docs/screens/guess-which.png" });

    await page.evaluate(() => document.body.classList.add("reduced-motion"));
    // The computer cannot answer what no picture shows, and asking costs nothing.
    await ask("Do they like jazz?");
    assert.match(await page.locator(".gw-hint").innerText(), /computer can only see the picture/i);
    assert.equal(await page.evaluate(() => s.match.current), 0);
    // A cheeky question is shown as typed and never becomes part of the page.
    await page.evaluate(() => { intro(5); start(2); });
    await ask('<img src=x onerror="alert(1)"> & "why"?');
    assert.equal(await page.locator(".gw-reply img").count(), 0);
    await button("Yes").click();
    // An answer from the other team leaves the flipping to you.
    await page.locator(".gw-card").nth(3).click();
    await page.locator(".gw-card").nth(4).click();
    await page.locator(".gw-card").nth(4).click();
    assert.equal(await down(), 1);
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));
    await button("Done").click();
    assert.equal(await page.evaluate(() => s.match.current), 1);
    // Said across the room: the other team only has to press a button.
    await button("I’ll say it").click();
    assert.match(await page.locator(".gw-reply").innerText(), /asked out loud/);
    await button("No").click();
    await button("Done").click();
    await page.evaluate(() => { s.match.current = 1; faces(); });
    // The mystery face is only shown after a warning.
    const secret = await page.evaluate(() => GuessWhichFaces.people[s.match.sides[1].secret].name);
    await button("Look here").click();
    assert.equal(await page.locator(".gw-secret").count(), 0);
    await button("Show it").click();
    assert.equal(await page.locator(".gw-secret b").innerText(), secret);
    await button("Hide it").click();

    // Reload, continue, and win by typing a name.
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await button("Continue · Guess Which").click();
    await page.evaluate(() => document.body.classList.add("reduced-motion"));
    const other = await page.evaluate(() => GuessWhichFaces.people[s.match.sides[0].secret].name);
    await ask("is it " + other.toLowerCase() + "?");
    await button("Guess " + other).click();
    assert.match(await page.locator("main").innerText(), /Team 2 wins!/);

    // Your own faces: add pictures, name one, and play with them on the board.
    const png = await page.evaluate(() => GuessWhichFaces.picture(2).split(",")[1]);
    await page.evaluate(() => intro(5));
    await page.getByRole("button", { name: /Photo studio/ }).click();
    await page.locator(".gw-studio input[type=file]").setInputFiles([
      { name: "big_sister.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") },
      { name: "Grandad.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") },
      { name: "notes.png", mimeType: "image/png", buffer: Buffer.from("not a picture") },
    ]);
    await page.getByText("1 of those could not be opened").waitFor();
    assert.equal(await page.getByLabel("Name for photo 1").inputValue(), "big sister");
    await page.getByLabel("Name for photo 1").fill("Sis <3");
    await button("Done").click();
    await page.getByRole("button", { name: /Faces · Your photos/ }).waitFor();
    await page.evaluate(() => start(2));
    assert.match(await page.locator(".gw-card").first().innerText(), /Sis 3/);
    assert.equal(await page.locator(".gw-card img[src^='data:image/jpeg']").count(), 2);
    await ask("Do they wear glasses?");
    assert.equal(await page.evaluate(() => s.match.phase), "answer", "people in photos are judged by people");
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));
    // Playing alone always uses the cartoon crowd.
    await page.evaluate(() => { intro(5); start(1, true); });
    assert.equal(await page.evaluate(() => s.match.photos.length), 0);

    // Choosing your own mystery face.
    await page.evaluate(() => { localStorage.setItem("gamesboard:gw-pickmode", "choose"); intro(5); start(1, true); });
    await page.locator(".gw-card").nth(7).click();
    assert.equal(await page.evaluate(() => s.match.sides[0].secret), 7);

    await page.evaluate(() => resumeMatchSnapshot({ version: 2, game: 5, payload: { step: 1 } }));
    assert.match(await page.locator(".shelf small").innerText(), /previous version of Guess Which/i);

    // Everything fits on a laptop, a small TV and a narrow window.
    for (const [width, height] of [[1366, 768], [1280, 720], [1024, 768], [600, 900]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => { localStorage.removeItem("gamesboard:gw-pickmode"); intro(5); start(2); });
      const { across, low } = await page.evaluate(() => ({ across: document.documentElement.scrollWidth - innerWidth, low: $.querySelector(".gw-ideas").getBoundingClientRect().bottom - innerHeight }));
      assert.ok(across <= 0, width + " wide scrolls sideways by " + across);
      if (width > 900) assert.ok(low <= 0, width + "x" + height + " cuts off the ideas by " + low);
    }
    assert.deepEqual(errors, []);
    console.log("Guess Which typed questions, answers, photos, saves and layouts passed");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
