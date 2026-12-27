// Run with node tests/you-know.cjs. Plays You Know in Edge on one screen: against computers, passed between
// two people, resumed after a reload and without WebGL. Refreshes docs/screens/you-know.png and you-know-mischief.png.
const { chromium } = require("./browser.cjs");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ channel:"msedge", args:["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport:{ width:1920, height:1080 } }), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem("gamesboard:quality", "High"));
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    // Every colour and number has a picture of its own.
    assert.equal(await page.evaluate(() => new Set(GamesBoardKnow.cards.flatMap((card, id) => typeof card.face === "number" ? KnowCards.picture(id) : [])).size), 40);
    // Puts chosen hands on the table. Every other card goes to the deck.
    const deal = (hands, top, bots, extra = {}) => page.evaluate(([hands, top, bots, extra]) => {
      intro(7);
      start(hands.length, bots.length > 0, bots);
      const used = [...hands.flat(), top];
      const match = { ...s.match, hands, pile:[top], deck:GamesBoardKnow.pack(extra.rules).filter(id => !used.includes(id)), color:GamesBoardKnow.cards[top].color,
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
    await page.evaluate(() => GamesBoardLoader.all());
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

    // The Mischief Pack: a look at the cards, then a potato, a trade and a sweep from this screen.
    await page.evaluate(() => { localStorage.setItem("gamesboard:yk-rules", JSON.stringify({ mischief:true })); intro(7); });
    await page.getByRole("button", { name:/See the new cards/ }).click();
    assert.equal(await page.locator(".yk-gallery li").count(), 6);
    await page.getByRole("button", { name:"Got it" }).click();
    const rules = await page.evaluate(() => ({ ...GamesBoardKnow.RULES, mischief:true }));
    await deal([[116,28,55,3], [5,30,80], [6,31,81]], 1, [1,2], { rules });
    await card("Red Hot Potato").click();
    await page.getByText(/Pick a card to hand to/).waitFor();
    await page.evaluate(() => document.querySelector(".confetti")?.remove());
    await page.screenshot({ path:"docs/screens/you-know-mischief.png" });
    await card("Yellow 3").click();
    assert.deepEqual(await page.evaluate(() => [s.match.hands[0], s.match.hands[1].includes(28)]), [[55,3], true]);
    await deal([[122,28,55], [5,30,80], [6]], 1, [1,2], { rules });
    await card("Wild Trade").click();
    await press("Blue").click();
    await page.locator(".yk-scene").getByRole("button", { name:/ · 1$/ }).click();
    assert.deepEqual(await page.evaluate(() => [s.match.hands[0], s.match.hands[2], s.match.color]), [[6], [28,55], 3]);
    await deal([[108,2,3,55], [5,30,80]], 1, [1], { rules });
    await card("Red Clear Out").click();
    assert.deepEqual(await page.evaluate(() => s.match.hands[0]), [55]);
    await page.evaluate(() => localStorage.removeItem("gamesboard:yk-rules"));

    // How to play opens over a match and closes back onto it.
    await deal([[2,3], [5,30,80]], 1, [1]);
    await page.getByRole("button", { name:"How to play" }).click();
    await page.getByRole("heading", { name:"How to play You Know" }).waitFor();
    await page.getByRole("button", { name:"Got it" }).click();
    // The browser takes the dialog away just after the press, not during it.
    await page.locator("dialog").waitFor({ state:"detached", timeout:3000 });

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
