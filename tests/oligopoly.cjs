// Run with node tests/oligopoly.cjs. Capture a reproducible, legally played match.
const {chromium} = require("playwright");
const {pathToFileURL} = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({channel:"msedge",args:["--enable-unsafe-swiftshader"]});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080}});
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", m => { if (m.type() === "warning") console.warn(m.text().slice(0,180)); });
    await page.addInitScript(() => localStorage.setItem("gamesboard:debug","1"));
    await page.goto(pathToFileURL(process.cwd()+"/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    const click = name => page.getByRole("button",{name,exact:true}).click({timeout:10000});
    await page.evaluate(() => {
      const H = GamesBoardHarbour;
      let seed = 40;
      const die = () => 1 + Math.floor(((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/2**32)*6);
      let match = H.create(3,24), step = 0;
      while (step++ < 400) {
        const action = H.ai(match,2);
        if (action.type === "roll") action.dice = [die(),die()];
        match = H.apply(match,action).state;
        if (match.phase === "buy" && H.supply(match).houses < 30 &&
            H.board[match.players[match.current].pos].cost && match.players[match.current].cash > 400) break;
      }
      resumeMatchSnapshot({version:3,game:2,turn:H.actor(match),teams:3,score:match.players.map(p=>p.cash),
        payload:{step,match,settings:{skill:2},solo:false}});
    });
    await page.locator("canvas").waitFor({timeout:6000});
    assert.ok(await page.evaluate(() => !!document.querySelector("canvas").getContext("webgl2")));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector("canvas").width > 1000);
    // The table fades in once it is set out.
    await page.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await page.waitForTimeout(400);
    await page.screenshot({path:"docs/screens/oligopoly.png"});
    console.log("Captured round",await page.evaluate(() => s.match.round));
    // Landmarks stand on every city tile, show house pips and stay inside the triangle budget.
    const tiles = await page.evaluate(() => {
      const table = globalThis.__oligopolyTable, g = s.match;
      const show = (index, level) => {
        const spaces = structuredClone(g.deeds);
        spaces[index] = { ...spaces[index], owner:0, level, mortgaged:false };
        table.update({ spaces, positions:g.players.map(p => p.pos), active:g.current, highlight:0, values:g.dice });
      };
      show(39, 2);
      const pips = table.landmarks.get(39).root.parent.userData.pips;
      // Every city's hotel stays inside the triangle budget.
      let worst = { index:-1, triangles:0 };
      for (const [index, landmark] of table.landmarks) {
        show(index, 5);
        let triangles = 0;
        landmark.root.traverse(o => {
          if (!o.isMesh || !o.visible) return;
          triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        });
        if (triangles > worst.triangles) worst = { index, triangles };
      }
      show(39, g.deeds[39].level);
      return { keys:[...table.landmarks.keys()].sort((a,b) => a-b), pips, worst };
    });
    assert.deepEqual(tiles.keys,[1,3,5,6,8,9,11,13,14,15,16,18,19,21,23,24,25,26,27,29,31,32,34,35,37,39]);
    assert.equal(tiles.pips,2);
    assert.ok(tiles.worst.triangles < 3000,"City " + tiles.worst.index + " hotel uses " + tiles.worst.triangles + " triangles");
    // Say what was on screen if the button is not there: this has only happened on a runner without a graphics chip.
    await click("Auction").catch(async error => {
      console.log(await page.evaluate(() => JSON.stringify({ level:GamesBoardQuality.level(), phase:s.match.phase, step:s.step, game,
        scene:document.querySelector("main section")?.className, buttons:[...document.querySelectorAll("main button")].map(b => b.innerText.replace(/\s+/g, " ") + (b.disabled ? " (off)" : "")) })));
      console.log(errors);
      throw error;
    });
    // Without phones each team has its own paddle on this screen. A resumed auction starts its clock afresh.
    const paddle = (team, name) => page.locator(".op-paddle").nth(team).getByRole("button",{name,exact:true}).click({timeout:10000});
    await paddle(0,"£10");
    await paddle(1,"Out");
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await click("Continue · Oligopoly");
    await paddle(2,"Out");
    assert.equal(await page.evaluate(() => s.match.phase),"end");
    await page.getByRole("button",{name:/^(Next roll|End turn)$/}).click({timeout:10000});
    await page.evaluate(() => {
      // A 1 + 2 from 33 reaches Fortune. Use a cash card for a short animation.
      s.match.players[s.match.current].pos = 33;
      s.match.decks.Fortune.sort((a,b) => Number(b === 8) - Number(a === 8));
      s.randomState = 19;
    });
    await click("Roll dice");
    await page.getByRole("button",{name:"End turn",exact:true}).waitFor({timeout:12000});
    assert.match(await page.locator(".op-history").innerText(),/mural/);
    await page.evaluate(() => resumeMatchSnapshot({version:2,game:2,payload:{auction:{}}}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version/);
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind,...rest) {
        return kind === "webgl2" ? null : original.call(this,kind,...rest);
      };
      intro(2);
      start(2);
    });
    assert.equal(await page.locator("canvas[aria-label*='flat']").count(),1);
    await click("Roll dice");
    assert.ok(await page.evaluate(() => validSave(matchSnapshot()) && s.match.phase !== "roll"));
    assert.deepEqual(errors,[]);
    console.log("WebGL, auction resume, previous save and flat roll passed");
  } finally {
    await browser.close();
  }
})();
