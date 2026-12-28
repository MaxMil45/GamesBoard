// Run with node tests/oligopoly-table.cjs. Checks the board layout, trade table, auction room,
// matches against several computers, the way out for a bankrupt player and the result screen.
const {chromium} = require("./browser.cjs");
const {pathToFileURL} = require("node:url");
const assert = require("node:assert/strict");

// A CI runner without a graphics card draws very slowly, so wait long for each step.
const WAIT = 60000;
const URL = pathToFileURL(process.cwd() + "/index.html").href;
async function setup(page, mutate, dice = [], { teams = 2, solo = false, skill = 1, pace = 0 } = {}) {
  await page.evaluate(([mutate, dice, teams, solo, skill, pace]) => {
    const H = GamesBoardHarbour, g = H.create(teams, 0);
    new Function("g", "H", mutate)(g, H);
    resumeMatchSnapshot({version:3, game:2, turn:H.actor(g), teams, score:g.players.map(p => p.cash),
      payload:{step:1, match:g, settings:{skill, rounds:0, pace}, solo}});
    const queue = dice.map(d => (d - 1) / 6 + .01);
    globalThis.nextGameRandom = () => queue.length ? queue.shift() : Math.random();
  }, [mutate, dice, teams, solo, skill, pace]);
}
const own = (owner, ...list) => `for (const i of [${list}]) g.deeds[i].owner = ${owner};`;

// Messages close themselves, and computers bid, sooner than a slow runner can look or click. Keep a record of
// everything shown, and let a check hold a takeover open, or keep the computers waiting, while it reads and presses.
function watch() {
  const later = window.setTimeout, waiting = [];
  window.setTimeout = (run, ms, ...rest) => {
    // A computer takes 1.1 to 3.7 s over a bid, never a whole number of milliseconds.
    if (window.holdComputers && ms > 1100 && ms < 3700 && !Number.isInteger(ms)) return waiting.push([run, ms]) && 0;
    return later(run, window.holdTakeovers && [1500, 2500, 3000].includes(ms) ? 600000 : ms, ...rest);
  };
  // The computers kept waiting start thinking. Any asked after them wait again while holdComputers is set.
  window.askComputers = () => waiting.splice(0).forEach(([run, ms]) => later(run, ms));
  window.shown = "";
  new MutationObserver(records => {
    for (const node of records.flatMap(r => [...r.addedNodes])) if (node.nodeType === 1)
      for (const el of [node, ...node.querySelectorAll("*")]) if (el.matches(".op-takeover, .op-notice, .callout"))
        window.shown += el.className + " " + el.textContent.replace(/\s+/g, " ") + "\n";
  }).observe(document, {childList:true, subtree:true});
  // Note the cash beside a drawn card the moment it goes up. An observer hears of it later, and on a slow
  // runner the move can have ended by then.
  const append = Element.prototype.append;
  Element.prototype.append = function (...nodes) {
    append.apply(this, nodes);
    if (nodes[0]?.matches?.(".op-card")) window.drawn ||= [nodes[0].textContent, document.querySelector(".op-player").innerText];
  };
}

(async () => {
  const browser = await chromium.launch({channel:"msedge", args:["--enable-unsafe-swiftshader"]});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1280, height:720}});
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem("gamesboard:debug", "1"));
    page.setDefaultTimeout(WAIT);
    await page.addInitScript(watch);
    await page.goto(URL);
    await page.evaluate(() => GamesBoardLoader.all());
    const wasShown = text => page.waitForFunction(text => new RegExp(text, "i").test(window.shown), text.source, {timeout:WAIT});
    const forget = () => page.evaluate(() => { window.shown = ""; });
    const hold = on => page.evaluate(on => { window.holdTakeovers = on; }, on);
    const button = name => page.getByRole("button", {name, exact:true});
    const inView = async locator => {
      const box = await locator.boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= 720 && box.x >= 0 && box.x + box.width <= 1280, "off screen: " + JSON.stringify(box));
    };

    // No two spaces share ground, counting the plot behind each one, and the board stays quick to draw.
    await setup(page, "");
    const clash = await page.evaluate(() => {
      const boxes = __oligopolyTable.points.map(({x,z,w,d,side}, i) => {
        if (i % 10 === 0) return { x, z, w, d };
        const [ix,iz] = [[0,1],[-1,0],[0,-1],[1,0]][side], plot = 2.6;
        return { x:x + ix * plot / 2, z:z + iz * plot / 2, w:w + (side % 2 ? plot : 0), d:d + (side % 2 ? 0 : plot) };
      });
      return boxes.flatMap((a, i) => boxes.slice(i + 1).flatMap((b, k) =>
        Math.abs(a.x - b.x) < (a.w + b.w) / 2 - .001 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - .001 ? [[i, i + 1 + k]] : []));
    });
    assert.deepEqual(clash, []);
    await button("Up ahead").click();
    const stops = page.locator(".op-stop");
    assert.equal(await stops.count(), 11);
    assert.match(await stops.nth(5).innerText(), /Fortune[\s\S]*6\/36/);
    await stops.nth(1).click();
    assert.match(await page.locator(".op-peek").innerText(), /Sofia/i);
    await stops.nth(1).click();
    await button("Back").click();
    await button("Overview").click();
    // Count once the whole board is drawn. A slow runner is still setting out the table, with one thing on it.
    await page.waitForFunction(() => {
      const {calls, zoom} = __oligopolyTable.cameraState();
      return !("warming" in document.querySelector(".op-stage canvas").dataset) && Math.abs(zoom - 1) < .05 && calls > 1;
    }, null, {timeout:WAIT});
    const { calls } = await page.evaluate(() => __oligopolyTable.cameraState());
    assert.ok(calls < 900, calls + " draw calls");
    // People and traffic come with the houses, and leave a street that is mortgaged.
    const crowds = await page.evaluate(() => {
      const H = GamesBoardHarbour, table = __oligopolyTable, positions = s.match.players.map(p => p.pos);
      const show = (level, mortgaged = false) => {
        table.update({ spaces:s.match.deeds.map((_, i) => H.board[i].kind === "street" ? { owner:0, level, mortgaged } : { owner:-1, level:0, mortgaged:false }), positions, active:s.match.current, values:s.match.dice, highlight:null });
        return { ...table.streets() };
      };
      const seen = [show(0), show(1), show(5), show(5, true)];
      table.update({ spaces:s.match.deeds, positions, active:s.match.current, values:s.match.dice, highlight:null });
      return seen;
    });
    assert.ok(crowds[0].people === 0 && crowds[1].people > 0 && crowds[2].people > crowds[1].people && crowds[2].cars > crowds[1].cars && crowds[3].people === 0, "streets fill up: " + JSON.stringify(crowds));
    console.log("Layout passed ·", calls, "draw calls");

    // Trade table: picks keep the focus, cash moves, the set is announced, and it fits the screen.
    await setup(page, own(0, 37, 5) + own(1, 39, 11) + "g.phase = 'end';");
    await button("Trade").click();
    const sheet = page.locator(".op-sheet");
    await sheet.getByRole("button", {name:"Washington"}).click();
    assert.match(await page.evaluate(() => document.activeElement.innerText), /Washington/);
    assert.match(await sheet.innerText(), /Completes the Ruby set/);
    for (const name of ["+£100", "+£100", "+£10"]) await button(name).click();
    assert.match(await sheet.innerText(), /Team 1 pays £210/);
    await inView(button("Send offer"));
    await button("Send offer").click();
    assert.match(await sheet.innerText(), /Team 1 offers Team 2 a deal/);
    await forget();
    await button("Accept").click();
    assert.deepEqual(await page.evaluate(() => [s.match.deeds[39].owner, s.match.players[0].cash]), [0, 1290]);
    await wasShown(/Team 1 completes the Ruby set/);
    console.log("Trade passed");

    // Building keeps the list open for the next house.
    await button("Build").click();
    await hold(true);
    await button("Washington · House 1 £140").click();
    await button("Continue").click();
    await hold(false);
    await button("Ottawa · House 1 £140").waitFor({timeout:WAIT});
    console.log("Build list passed");

    // The auction room shows who leads, and a computer bids by itself.
    await setup(page, "g.players[0].pos = 36;", [1, 2], { teams:4, solo:true, skill:3 });
    // Hold the computers until the opening bid is in. On a slow runner one of them bids first, and £10 is gone.
    await page.evaluate(() => { window.holdComputers = true; });
    await button("Roll dice").click();
    await button("Auction").click();
    await button("£10").click();
    assert.deepEqual(await page.evaluate(() => [s.match.auction.leader, s.match.auction.bid]), [0, 10]);
    // One computer answers by itself. The next one waits while the room is read.
    await page.evaluate(() => askComputers());
    await page.waitForFunction(() => s.match.auction?.leader > 0, null, {timeout:WAIT});
    await button("Out").waitFor({timeout:WAIT});
    assert.match(await page.locator(".op-paddles").innerText(), /Computer 1[\s\S]*Leading/);
    await inView(button("Out"));
    await button("Out").click();
    await page.evaluate(() => { window.holdComputers = false; askComputers(); });
    await page.waitForFunction(() => s.match.deeds[39].owner > 0, null, {timeout:WAIT});
    console.log("Auction passed");

    // When a computer lands the takeover says what it paid. On Quick the news line does.
    const rich = own(0, 37, 39) + "g.deeds[37].level = g.deeds[39].level = 4; g.current = 1; g.players[1].pos = 36; g.players[1].cash = 3000;";
    await hold(true);
    await setup(page, rich, [1, 2], { solo:true });
    await page.locator(".op-take-ai").waitFor({timeout:WAIT});
    assert.match(await page.locator(".op-take-word").innerText(), /Paid £1,800 rent to Team 1/);
    await hold(false);
    await forget();
    await setup(page, rich, [1, 2], { solo:true, pace:1 });
    await wasShown(/op-toast.*Paid £1,800 rent to Team 1/);
    // Completing a set is announced.
    await setup(page, own(0, 37) + "g.players[0].pos = 36;", [1, 2]);
    await button("Roll dice").click();
    assert.match(await page.locator(".op-take-word").innerText(), /completes your Ruby set/);
    await forget();
    await button("Buy £420").click();
    await wasShown(/Ruby set!\s*Team 1 owns every one/);
    console.log("News passed");

    // A card is shown large while it is drawn, and cash is not given away before the piece arrives.
    // Stay on the 3D board: a slow runner drops to the flat one, where a move takes no time.
    await page.evaluate(() => localStorage.setItem("gamesboard:quality", "Standard"));
    await setup(page, "g.players[0].pos = 33; g.decks.Fortune = [8, ...g.decks.Fortune.filter(i => i !== 8)];", [1, 2]);
    await page.evaluate(() => { window.drawn = null; });
    await button("Roll dice").click();
    const drawn = await (await page.waitForFunction(() => window.drawn, null, {timeout:WAIT})).jsonValue();
    assert.match(drawn[0], /French office/);
    assert.match(drawn[1], /£1,500/);
    await button("End turn").waitFor({timeout:WAIT});
    assert.match(await page.locator(".op-player").first().innerText(), /£1,575[\s\S]*\+£75/);
    await page.evaluate(() => localStorage.removeItem("gamesboard:quality"));
    console.log("Card passed");

    // Three quick computers take their turns and hand the dice back.
    await setup(page, "g.phase = 'end';", [], { teams:4, solo:true, skill:2, pace:1 });
    await button("End turn").click();
    await page.waitForFunction(() => s.match.round === 2 && GamesBoardHarbour.actor(s.match) === 0 || s.match.offer?.to === 0 || s.match.auction, null, {timeout:180000});
    console.log("Three computers passed");

    // A bankrupt human can jump to the result, which ranks everyone and fits the screen.
    await setup(page, own(1, 37, 39) + "g.deeds[37].level = g.deeds[39].level = 3; g.players[0].pos = 36; g.players[0].cash = 10;", [1, 2], { teams:4, solo:true, skill:2 });
    // The rent screen closes itself. Hold it, so Continue is still there to press.
    await hold(true);
    await button("Roll dice").click();
    await button("Continue").click();
    await hold(false);
    await button("Declare bankruptcy").click();
    await button("See who wins").click();
    await button("Play again").waitFor({timeout:WAIT});
    assert.equal(await page.locator(".op-result li").count(), 4);
    assert.match(await page.locator(".op-result li").first().innerText(), /Computer \d/);
    assert.match(await page.locator(".op-result li").last().innerText(), /Team 1[\s\S]*Bankrupt/);
    assert.equal(await page.locator(".op-lines path").count(), 4);
    await inView(button("Play again"));
    await page.locator(".op-result svg").hover();
    assert.match(await page.locator(".op-tip").innerText(), /£/);
    const entry = await page.evaluate(() => JSON.parse(localStorage.getItem("gamesboard:history"))[0].result);
    assert.match(entry, /^Computer \d wins!$/);
    console.log("Result passed");

    assert.deepEqual(errors, []);
    console.log("Oligopoly table passed");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
