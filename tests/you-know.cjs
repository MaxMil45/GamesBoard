// Run with node tests/you-know.cjs. Plays You Know in Edge on one screen: against computers, passed between
// two people, resumed after a reload and without WebGL. Refreshes docs/screens/you-know.png.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ channel:"msedge", args:["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport:{ width:1920, height:1080 } }), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem("gamesboard:quality", "High"));
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    // Puts chosen hands on the table. Every other card goes to the deck.
    const deal = (hands, top, bots, extra = {}) => page.evaluate(([hands, top, bots, extra]) => {
      intro(7);
      start(hands.length, bots.length > 0, bots);
      const used = [...hands.flat(), top];
      const match = { ...s.match, hands, pile:[top], deck:GamesBoardKnow.cards.map(c => c.id).filter(id => !used.includes(id)), color:GamesBoardKnow.cards[top].color,
        dir:1, current:0, phase:"play", drawn:null, exposed:null, called:null, bluff:null, shown:null, result:null, ...extra };
      s = { ...s, match };
      know();
      if (!validSave(matchSnapshot())) throw Error("The dealt match is not valid");
    }, [hands, top, bots, extra]);
    const card = name => page.locator(".yk-cards").getByRole("button", { name, exact:true });
    const press = name => page.locator(".yk-scene").getByRole("button", { name, exact:true });

    // One person against three computers, who take their turns without help.
    await deal([[2,3,27,54,19,100,104], [5,30,80,81,56,23,60], [6,7,8,33,34,60 + 1,90], [10,11,12,35,36,62,91]], 1, [1,2,3]);
    assert.equal(await page.locator(".yk-stage canvas[aria-label='The card table']").count(), 1);
    assert.ok(await card("Yellow 2").isDisabled());
    await page.waitForTimeout(700);
    await page.screenshot({ path:"docs/screens/you-know.png" });
    await card("Red 2").click();
    // While the others play, Enter must not press the Library button.
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "BODY");
    await page.waitForFunction(() => s.match.tick >= 4 || s.match.current === 0, null, { timeout:30000 });

    // A wild asks for its colour, and the match survives a reload.
    await deal([[100,2,3], [5,30,80]], 1, [1]);
    await card("Wild").click();
    await press("Green").click();
    assert.deepEqual(await page.evaluate(() => [s.match.color, s.match.current]), [2, 1]);
    await page.reload();
    await page.getByRole("button", { name:/Continue · You Know/ }).click();
    assert.equal(await page.evaluate(() => game === 7 && s.match.hands[0].length), 2);

    // Two people share the screen, so each hand waits to be turned over.
    await deal([[2,27,55], [5,30,80]], 1, []);
    assert.equal(await page.locator(".yk-card").count(), 0);
    await press("Show my cards").click();
    await card("Red 2").click();
    assert.equal(await page.locator(".yk-card").count(), 0);
    await page.getByText("Pass the screen to Player 2.").waitFor();

    // Shouting on this screen, then going out.
    await deal([[2,3], [5,30,80]], 1, [1]);
    await press("You know!").click();
    await card("Red 2").click();
    assert.equal(await page.evaluate(() => s.match.exposed), null);
    await deal([[2], [5,30,80]], 1, [1]);
    await card("Red 2").click();
    await page.getByText("Player 1 wins!").waitFor({ timeout:8000 });
    assert.equal(await page.locator(".confetti i").count(), 110);

    // How to play opens over a match and closes back onto it.
    await deal([[2,3], [5,30,80]], 1, [1]);
    await page.getByRole("button", { name:"How to play" }).click();
    await page.getByRole("heading", { name:"How to play You Know" }).waitFor();
    await page.getByRole("button", { name:"Got it" }).click();
    assert.equal(await page.locator("dialog").count(), 0);

    // The shelf runs from short games to long ones, and Surprise us picks another one.
    await page.evaluate(() => home());
    assert.deepEqual(await page.locator(".library .tile").first().innerText(), "Guess Which");
    const shown = await page.evaluate(() => selectedGame);
    await page.getByRole("button", { name:/Surprise us/ }).click();
    assert.notEqual(await page.evaluate(() => selectedGame), shown);

    // Flat cards without WebGL
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind === "webgl2" ? null : original.call(this, kind, ...rest); };
    });
    await deal([[2,3,4], [5,30,80]], 1, [1]);
    assert.equal(await page.locator(".yk-flat img[alt='Red 1']").count(), 1);
    await card("Red 3").click();
    assert.equal(await page.locator(".yk-flat img[alt='Red 3']").count(), 1);
    assert.deepEqual(errors, []);
    console.log("You Know against computers, shared screen, resume, shout, win and flat fallback passed");
  } finally {
    await browser.close();
  }
})();
