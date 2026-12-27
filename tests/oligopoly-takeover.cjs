// Run with node tests/oligopoly-takeover.cjs. Checks the full-screen city takeover on landmark cities.
// Set GAMESBOARD_CAPTURES to a directory to save one takeover per pilot landmark at 0, 2 and 5 houses.
const {chromium} = require("./browser.cjs");
const {pathToFileURL} = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");

// A CI runner without a graphics card draws very slowly, so wait long for each step.
const WAIT = 60000;
const URL = pathToFileURL(process.cwd() + "/index.html").href;
const PILOT = [11, 31, 37, 39];

// Start a two-team match with `mutate(g)` applied, and queue dice for the next roll.
async function setup(page, mutate, dice) {
  await page.evaluate(([mutate, dice]) => {
    const H = GamesBoardHarbour, g = H.create(2, 0);
    new Function("g", "H", mutate)(g, H);
    resumeMatchSnapshot({version:3, game:2, turn:H.actor(g), teams:2, score:g.players.map(p => p.cash),
      payload:{step:1, match:g, settings:{skill:1, rounds:0}, solo:false}});
    // Each die is floor(value × 6) + 1, so 1 → 0.01 and 2 → 0.2.
    const queue = dice.map(d => (d - 1) / 6 + .01);
    globalThis.nextGameRandom = () => queue.length ? queue.shift() : Math.random();
  }, [mutate, dice]);
}
// Give `owner` every city in `index`'s colour set at `level`, so the build-evenly rule holds.
const ownSet = (index, owner, level) =>
  `for (const c of H.board) if (c.set === H.board[${index}].set) Object.assign(g.deeds[c.index], {owner:${owner}, level:${level}});`;
const takeover = page => page.locator(".op-takeover");
const inTakeover = (page, name) => takeover(page).getByRole("button", {name, exact:true});
// The same filter the TV uses when it publishes controls to phones.
const phoneLabels = page => page.evaluate(() => [...$.querySelectorAll("button")]
  .filter(b => !b.closest("[data-tv], .tv-only, header") && !b.hidden).map(b => b.innerText.trim()));

// Some messages close themselves sooner than a slow runner can look. Keep a record of everything shown,
// and let a check hold a takeover open while it reads and presses it.
function watch() {
  const later = window.setTimeout;
  window.setTimeout = (run, ms, ...rest) => later(run, window.holdTakeovers && [1500, 2500, 3000].includes(ms) ? 600000 :
    // 950 ms is the wait for the dice total. One check makes it late, as a busy machine does.
    window.lateTotal && ms === 950 ? 2500 : ms, ...rest);
  window.shown = "";
  new MutationObserver(records => {
    for (const node of records.flatMap(r => [...r.addedNodes])) if (node.nodeType === 1)
      for (const el of [node, ...node.querySelectorAll("*")]) if (el.matches(".op-takeover, .op-notice, .callout"))
        window.shown += el.className + " " + el.textContent.replace(/\s+/g, " ") + "\n";
  }).observe(document, {childList:true, subtree:true});
}

(async () => {
  const browser = await chromium.launch({channel:"msedge", args:["--enable-unsafe-swiftshader"]});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1920, height:1080}});
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem("gamesboard:debug", "1"));
    page.setDefaultTimeout(WAIT);
    await page.addInitScript(watch);
    await page.goto(URL);
    await page.evaluate(() => GamesBoardLoader.all());
    const wasShown = text => page.waitForFunction(text => new RegExp(text, "i").test(window.shown), text.source, {timeout:WAIT});
    const forget = () => page.evaluate(() => { window.shown = ""; });
    const hold = on => page.evaluate(on => { window.holdTakeovers = on; }, on);
    const roll = () => page.getByRole("button", {name:"Roll dice", exact:true}).click();

    // Camera: close up on the active piece by default, looking in across its space from that side,
    // follow the move, and keep an Overview choice.
    const camera = () => page.evaluate(() => __oligopolyTable.cameraState());
    // The camera glides, so wait for it to arrive instead of pausing for a fixed time.
    const arrives = (check, arg) => page.waitForFunction(check, arg, {timeout:WAIT}).then(() => true, () => false);
    const near = i => arrives(i => {
      const table = __oligopolyTable, cam = table.cameraState(), {point, yaw} = table.follow(table.points[i]);
      const turned = Math.abs(Math.atan2(Math.sin(cam.yaw - yaw), Math.cos(cam.yaw - yaw))) < .05;
      return Math.hypot(cam.aimX - point.x, cam.aimZ - point.z) < .5 && turned && Math.abs(cam.x) <= 16.5 && Math.abs(cam.z) <= 16.5;
    }, i);
    const zoomed = z => arrives(z => Math.abs(__oligopolyTable.cameraState().zoom - z) < .05, z);
    await setup(page, "", [1, 3]);
    // With every city built the first frame can take a while on the software renderer; wait for the close-up.
    assert.ok(await zoomed(3.5), "close-up zoom " + (await camera()).zoom);
    assert.ok(await near(0), "starts on Start");
    await roll();
    await page.getByRole("button", {name:"End turn", exact:true}).waitFor({timeout:WAIT});
    assert.ok(await near(4), "follows the piece to Civic Tax");
    await page.getByRole("button", {name:"Overview", exact:true}).click();
    assert.ok(await zoomed(1), "overview zoom");
    await page.evaluate(() => { const q = [.01, .35]; globalThis.nextGameRandom = () => q.length ? q.shift() : Math.random(); });
    await page.getByRole("button", {name:"End turn", exact:true}).click();
    await page.getByRole("button", {name:"Roll dice", exact:true}).click();
    await page.getByRole("button", {name:"End turn", exact:true}).waitFor({timeout:WAIT});
    assert.ok(await zoomed(1), "overview kept after a roll");
    console.log("Camera passed");

    // Buy: an unowned Washington opens the takeover with Buy and Auction inside it, and nowhere else.
    await setup(page, "g.players[0].pos = 36;", [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    assert.match(await takeover(page).locator("h2").innerText(), /W\s*A\s*S\s*H\s*I\s*N\s*G\s*T\s*O\s*N/i);
    await inTakeover(page, "Auction").waitFor();
    assert.equal(await page.locator(".op-action .op-controls button").count(), 0);
    const labels = await phoneLabels(page);
    assert.equal(labels.filter(l => l === "Buy £420").length, 1, "phones get Buy exactly once");
    await inTakeover(page, "Buy £420").click();
    await takeover(page).waitFor({state:"detached", timeout:WAIT});
    assert.equal(await page.evaluate(() => s.match.deeds[39].owner), 0);
    console.log("Buy passed");

    // Resume: reloading mid-takeover returns to the normal panel with the decision still available.
    await setup(page, "g.players[0].pos = 36;", [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", {name:"Continue · Oligopoly", exact:true}).click();
    assert.equal(await takeover(page).count(), 0);
    await page.locator(".op-action").getByRole("button", {name:"Buy £420", exact:true}).waitFor();
    console.log("Resume passed");

    // Rent: another team's Washington shows the rent and continues by itself.
    await setup(page, "g.players[0].pos = 36;" + ownSet(39, 1, 1), [1, 2]);
    await forget();
    await roll();
    await wasShown(/op-take-rent.*rent/);
    await takeover(page).waitFor({state:"detached", timeout:WAIT});
    console.log("Rent passed");

    await hold(true);
    // Rent text is this turn's payment: exact when paid, "owes" when short, none when mortgaged.
    await setup(page, "g.players[0].pos = 36; g.log = ['Paid £99 rent to T1'];" + ownSet(39, 1, 1), [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    assert.match(await takeover(page).innerText(), /Paid £210 rent/);
    await inTakeover(page, "Continue").click();
    await setup(page, "g.players[0].pos = 36; g.log = ['Paid £99 rent to T1'];" + ownSet(39, 1, 0) +
      "g.deeds[39].mortgaged = true;", [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    const mortgaged = await takeover(page).innerText();
    assert.doesNotMatch(mortgaged, /£99/);
    assert.match(mortgaged, /mortgaged/i);
    await inTakeover(page, "Continue").click();
    await setup(page, "g.players[0].pos = 36; g.players[0].cash = 100;" + ownSet(39, 1, 1) + ownSet(6, 0, 0), [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    assert.match(await takeover(page).innerText(), /Owes? £210 rent/i);
    await inTakeover(page, "Continue").click();
    await hold(false);
    console.log("Rent text passed");

    // Short of cash: the buy takeover can step back to the board to mortgage, then buy.
    await setup(page, "g.players[0].pos = 36; g.players[0].cash = 300;" + ownSet(6, 0, 0), [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    assert.equal(await inTakeover(page, "Buy £420").isDisabled(), true);
    // Arrow keys stay inside the takeover instead of wandering to buttons hidden beneath it.
    for (const key of ["ArrowLeft", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"]) {
      await page.keyboard.press(key);
      assert.ok(await page.evaluate(() => !!document.activeElement.closest(".op-takeover")), "focus left the takeover on " + key);
    }
    await inTakeover(page, "Back to board").click();
    await takeover(page).waitFor({state:"detached", timeout:WAIT});
    await page.locator(".op-action").getByRole("button", {name:"Mortgage", exact:true}).waitFor();
    assert.equal((await phoneLabels(page)).filter(l => l === "Buy £420").length, 1);
    console.log("Back to board passed");

    // Card: Fortune card 2 sends the piece on to Washington, which opens the takeover too.
    await setup(page, "g.players[0].pos = 33; g.decks.Fortune = [2, ...g.decks.Fortune.filter(i => i !== 2)];", [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    assert.match(await takeover(page).locator("h2").innerText(), /W\s*A\s*S\s*H\s*I\s*N\s*G\s*T\s*O\s*N/i);
    assert.equal(await page.evaluate(() => s.match.players[0].pos), 39);
    console.log("Card passed");

    // Doubles: after deciding, the next roll is offered and the takeover does not come back.
    await setup(page, "g.players[0].pos = 37;", [1, 1]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    await inTakeover(page, "Buy £420").click();
    await page.getByRole("button", {name:"Next roll", exact:true}).waitFor({timeout:WAIT});
    await page.waitForTimeout(500);
    assert.equal(await takeover(page).count(), 0);
    console.log("Doubles passed");

    // Grow: building a house on Washington opens a short takeover that closes by itself.
    await setup(page, "g.players[0].pos = 20;" + ownSet(39, 0, 0), []);
    await page.getByRole("button", {name:"Build", exact:true}).click();
    await forget();
    await page.getByRole("button", {name:"Washington · House 1 £200", exact:true}).click();
    await wasShown(/op-take-grow/);
    await takeover(page).waitFor({state:"detached", timeout:WAIT});
    assert.equal(await page.evaluate(() => s.match.deeds[39].level), 1);
    console.log("Grow passed");

    // Slow machines: drawing can stall for seconds. A record of what was shown cannot tell a message people read
    // from one that was gone at once, so make the stall happen.
    // A card can be up before the dice total has been shown. A late total must not replace it.
    // Only the 3D board shows a total, and a slow runner drops to the flat one unless told not to.
    await page.evaluate(() => localStorage.setItem("gamesboard:quality", "Standard"));
    await setup(page, "g.players[0].pos = 33; g.decks.Fortune = [8, ...g.decks.Fortune.filter(i => i !== 8)];", [1, 2]);
    await forget();
    await page.evaluate(() => { window.lateTotal = true; });
    await roll();
    await page.getByRole("button", {name:"End turn", exact:true}).waitFor({timeout:WAIT});
    await page.evaluate(() => { window.lateTotal = false; });
    await wasShown(/op-card/);
    assert.doesNotMatch(await page.evaluate(() => window.shown), /op-card[\s\S]*op-rolled/);
    await page.evaluate(() => localStorage.removeItem("gamesboard:quality"));
    // A screen that closes itself gets its full time, counted from when it has been drawn.
    await setup(page, "g.players[0].pos = 36;" + ownSet(39, 0, 0), [1, 2]);
    await page.evaluate(() => {
      let box, painted;
      window.onScreen = null;
      new MutationObserver((_, observer) => {
        const found = document.querySelector(".op-take-own");
        if (found && !box) {
          box = found;
          // Longer to draw than this screen's 1.5 s.
          for (const end = performance.now() + 2000; performance.now() < end;);
          requestAnimationFrame(() => requestAnimationFrame(() => { painted = box.isConnected && performance.now(); }));
        } else if (!found && box) {
          observer.disconnect();
          window.onScreen = painted ? performance.now() - painted : 0;
        }
      }).observe($, {childList:true, subtree:true});
    });
    await roll();
    await page.waitForFunction(() => window.onScreen !== null, null, {timeout:WAIT});
    const onScreen = await page.evaluate(() => window.onScreen);
    assert.ok(onScreen > 1400, "the screen was up for " + Math.round(onScreen) + " ms");
    console.log("Slow drawing passed");

    // Hub: landing on London Hub opens the takeover; buying it plays the hub's growth and the pips count hubs held.
    await setup(page, "g.players[0].pos = 32; g.deeds[5].owner = 0;", [1, 2]);
    await roll();
    await takeover(page).waitFor({timeout:WAIT});
    assert.match(await takeover(page).locator("h2").innerText(), /L\s*O\s*N\s*D\s*O\s*N/i);
    assert.match(await takeover(page).locator(".op-take-title small").innerText(), /hub.*available/i);
    await forget();
    await inTakeover(page, "Buy £180").click();
    await wasShown(/op-take-grow/);
    await takeover(page).waitFor({state:"detached", timeout:WAIT});
    const hub = await page.evaluate(() => {
      const table = __oligopolyTable, pips = table.landmarks.get(35).root.parent.userData.pips;
      return { owner:s.match.deeds[35].owner, pips };
    });
    assert.deepEqual(hub, { owner:0, pips:2 });
    console.log("Hub passed");

    // Review captures: each pilot landmark at 0, 2 and 5 houses, owned by the other team.
    if (process.env.GAMESBOARD_CAPTURES) {
      await page.evaluate(() => document.body.classList.add("reduced-motion"));
      for (const index of PILOT) for (const level of [0, 2, 5]) {
        await setup(page, `g.players[0].pos = ${index - 4};` + ownSet(index, 1, level), [1, 3]);
        await roll();
        await takeover(page).waitFor({timeout:WAIT});
        await page.waitForTimeout(400);
        await page.screenshot({path:path.join(process.env.GAMESBOARD_CAPTURES, `takeover-${index}-${level}.png`)});
        await inTakeover(page, "Continue").click();
      }
      await page.evaluate(() => document.body.classList.remove("reduced-motion"));
      console.log("Captures saved");
    }

    // No WebGL 2: the takeover still names the city and offers the decision, with no canvas.
    const flat = await browser.newPage({viewport:{width:1920, height:1080}});
    flat.on("pageerror", error => errors.push(error.message));
    await flat.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl2" ? null : original.call(this, kind, ...rest);
      };
    });
    await flat.goto(URL);
    await flat.evaluate(() => GamesBoardLoader.all());
    await setup(flat, "g.players[0].pos = 36;", [1, 2]);
    await flat.getByRole("button", {name:"Roll dice", exact:true}).click();
    await takeover(flat).waitFor({timeout:WAIT});
    assert.match(await takeover(flat).locator("h2").innerText(), /W\s*A\s*S\s*H\s*I\s*N\s*G\s*T\s*O\s*N/i);
    assert.equal(await takeover(flat).locator("canvas").count(), 0);
    await inTakeover(flat, "Buy £420").waitFor();
    console.log("No WebGL passed");

    assert.deepEqual(errors, []);
    console.log("Oligopoly takeover passed");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
