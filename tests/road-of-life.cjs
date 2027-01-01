// Run with node tests/road-of-life.cjs. Plays a reproducible match to mid-game, captures the
// 3D table, then checks resume, the previous-version message and the flat fallback.
const {chromium} = require("./browser.cjs");
const {pathToFileURL} = require("node:url");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({channel:"msedge",args:["--enable-unsafe-swiftshader"]});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080}});
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", m => { if (m.type() === "warning") console.warn(m.text().slice(0,180)); });
    await page.goto(pathToFileURL(process.cwd()+"/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    const click = name => page.getByRole("button",{name,exact:true}).click({timeout:10000});
    await page.evaluate(() => {
      const R = GamesBoardRoad;
      let seed = 31;
      const spin = () => 1 + Math.floor(((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/2**32)*10);
      let match = R.create(4), step = 0;
      while (step++ < 420 && match.phase !== "over") {
        const action = R.ai(match);
        if (["spin","family"].includes(action.type) || (action.type === "retire" && action.dest)) action.spin = spin();
        const next = R.apply(match,action).state;
        // Stop on the first spin of a team that is in the middle of the board.
        if (next.phase === "spin" && next.round >= 8 && next.players.filter(p => p.house !== null).length >= 3) {
          match = next;
          break;
        }
        match = next;
      }
      resumeMatchSnapshot({version:2,game:3,turn:match.current,teams:4,score:match.players.map(p=>p.cash),
        payload:{step,match,solo:false}});
    });
    await page.locator("canvas").waitFor({timeout:6000});
    assert.ok(await page.evaluate(() => !!document.querySelector("canvas").getContext("webgl2")));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector("canvas").width > 1000);
    // The table fades in once it is set out.
    await page.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await page.waitForTimeout(400);
    await page.screenshot({path:"docs/screens/road-of-life.png"});
    console.log("Captured round",await page.evaluate(() => s.match.round));
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await click("Continue · The Road of Life");
    await click("Spin the wheel");
    await page.getByRole("button",{name:/End turn|Family road|Buy|Sue|Retire|College|Career|Surgeon|More family|Keep my job|Meadow/}).first().waitFor({timeout:12000});
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));
    await page.evaluate(() => resumeMatchSnapshot({version:1,game:3,payload:{}}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version of The Road of Life/);
    // The space faces are started on the setup page, handed to the table, and dropped if nobody starts.
    await page.evaluate(() => intro(3));
    await page.waitForFunction(() => roadAhead?.done > 3);
    await page.evaluate(() => home());
    await page.waitForFunction(() => !roadAhead);
    for (const enough of [4, 111]) {
      await page.evaluate(() => intro(3));
      await page.waitForFunction(n => roadAhead?.done >= n, enough);
      assert.equal(await page.evaluate(() => { start(2,true); return roadAhead; }), null);
      await page.waitForFunction(() => { const c = document.querySelector("canvas"); return c && !("warming" in c.dataset); });
    }
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind,...rest) {
        return kind === "webgl2" ? null : original.call(this,kind,...rest);
      };
      intro(3);
      start(2,true);
    });
    assert.equal(await page.locator("canvas[aria-label*='flat']").count(),1);
    await page.locator(".rl-pic").filter({hasText:"College"}).click();
    await page.getByRole("button",{name:"Spin the wheel",exact:true}).waitFor({timeout:5000});
    assert.ok(await page.evaluate(() => validSave(matchSnapshot())));
    assert.deepEqual(errors,[]);
    console.log("WebGL, resume, previous save and flat fallback passed");
  } finally {
    await browser.close();
  }
})();
