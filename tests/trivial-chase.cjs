// Run with node tests/trivial-chase.cjs. Set up a reproducible, legally played mid-game match
// and verify WebGL, gem award, reload resume, previous-version save, flat fallback and phone play.
const { spawn } = require("node:child_process");
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

// A runner without a graphics chip draws so slowly that each step can take far longer than usual.
const WAIT = 60000;
// The whole answer, as "C" is also a letter on a button and a part of "Ca" and "Cl".
const exactly = text => new RegExp("^\\s*" + text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*$");

(async () => {
  const browser = await chromium.launch({ channel: "msedge", args: ["--enable-unsafe-swiftshader"] });
  const errors = [];
  let server;
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", m => { if (m.type() === "warning") console.warn(m.text().slice(0, 180)); });
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());

    // Play a legal 4-team match into Round 2 so every team is out on the wheel with gems slotted
    // and the active team is answering an HQ question with the 3D card risen from the deck.
    await page.evaluate(() => {
      const G = GamesBoardTrivial;
      let match = G.create(4, { timed: false });
      const act = (type, data = {}) => { match = G.apply(match, { type, ...data }).state; };
      const right = () => match.question.line.split("|")[2];
      const wrong = () => match.question.line.split("|")[3];

      // Round 1
      // Team 1 (0): Hub -> HQ 0 (5, Coral) -> HQ 1 (6, Teal) -> spoke 1 step 3 (43) & misses
      act("roll", { die: 5 }); act("move", { to: 1 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 6 }); act("move", { to: 7 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 2 }); act("move", { to: 43 }); act("answer", { choice: wrong() }); act("continue");

      // Team 2 (1): Hub -> HQ 2 (5, Amethyst) -> HQ 3 (6, Marigold) -> space 20 (1) & misses
      act("roll", { die: 5 }); act("move", { to: 13 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 6 }); act("move", { to: 19 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 1 }); act("move", { to: 20 }); act("answer", { choice: wrong() }); act("continue");

      // Team 3 (2): Hub -> HQ 4 (5, Sapphire) -> HQ 5 (6, Jade) -> space 32 (1) & misses
      act("roll", { die: 5 }); act("move", { to: 25 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 6 }); act("move", { to: 31 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 1 }); act("move", { to: 32 }); act("answer", { choice: wrong() }); act("continue");

      // Team 4 (3): Hub -> HQ 5 (5, Jade) -> spoke 5 step 3 (59) & misses -> Round 2!
      act("roll", { die: 5 }); act("move", { to: 31 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 2 }); act("move", { to: 59 }); act("answer", { choice: wrong() }); act("continue");

      // Round 2
      // Team 1 (0): spoke 1 -> HQ 1 (2) -> space 8 (1) & misses
      act("roll", { die: 2 }); act("move", { to: 7 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 1 }); act("move", { to: 8 }); act("answer", { choice: wrong() }); act("continue");

      // Team 2 (1): space 20 -> space 22 (2) -> misses
      act("roll", { die: 2 }); act("move", { to: 22 }); act("answer", { choice: wrong() }); act("continue");

      // Team 3 (2): space 32 -> HQ 0 (5, Coral) -> HQ 1 (6, Screen & Sound HQ) — active question!
      act("roll", { die: 5 }); act("move", { to: 1 }); act("answer", { choice: right() }); act("continue");
      act("roll", { die: 6 }); act("move", { to: 7, optionsOrder: [2, 0, 3, 1] });

      resumeMatchSnapshot({
        version: 2,
        game: 1,
        turn: G.actor(match),
        teams: 4,
        score: match.players.map(p => p.tokens.length),
        payload: { step: 34, match, solo: false },
      });
    });

    await page.locator("canvas").waitFor({ timeout: WAIT });
    assert.ok(await page.evaluate(() => !!document.querySelector("canvas").getContext("webgl2")));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector("canvas").width > 1000);
    await page.waitForTimeout(250);
    // The table fades in once it is set out.
    await page.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; });
    await page.waitForTimeout(400);
    console.log("Checked the table at round", await page.evaluate(() => s.match.round));

    // Answer the active HQ question correctly -> earn 4th gem!
    const correctAnswer = await page.evaluate(() => s.match.question.line.split("|")[2]);
    await page.locator(".tc-controls button span", { hasText: exactly(correctAnswer) }).click();
    await page.getByRole("button", { name: "Roll again", exact: true }).waitFor({ timeout: WAIT });
    assert.equal(await page.evaluate(() => s.match.players[2].tokens.length), 4);

    // Reload and resume from localStorage snapshot
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: "Continue · Trivial Chase", exact: true }).click();
    // One press goes straight from the answer to the next roll.
    await page.getByRole("button", { name: "Roll again", exact: true }).click();
    await page.locator(".tc-dest").first().waitFor({ timeout: WAIT });
    await page.locator(".tc-dest").first().click();
    await page.waitForFunction(() => s.match.phase === "question" || s.match.phase === "roll" || s.match.phase === "hubCategory", null, { timeout: WAIT });

    // Previous version v1 save yields clear previous version message
    await page.evaluate(() => resumeMatchSnapshot({ version: 1, game: 1, payload: { step: 0, quizDeck: [] } }));
    assert.match(await page.locator(".shelf small").innerText(), /previous version/i);

    // Flat 2D fallback when WebGL2 is unavailable
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind === "webgl2" ? null : original.call(this, kind, ...rest);
      };
      localStorage.setItem("gamesboard:quiz-style", "wheel");
      intro(1);
      start(2);
    });
    assert.equal(await page.locator("canvas[aria-label*='flat']").count(), 1);
    await page.getByRole("button", { name: "Roll die", exact: true }).click();
    assert.ok(await page.evaluate(() => validSave(matchSnapshot()) && s.match.phase === "choose"));

    // Verify phone controller flow (roll, move, answer + opponent final-category choice on phone 2)
    server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide: true });
    const tvUrl = (await new Promise(resolve => server.stdout.once("data", resolve))).toString().trim();
    const base = new URL("./", tvUrl).href;
    const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    tv.on("pageerror", error => errors.push(error.message));
    await tv.goto(tvUrl);
    await tv.evaluate(() => GamesBoardLoader.all());
    const phones = await Promise.all([1, 2].map(async seatNum => {
      const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
      p.on("pageerror", error => errors.push(error.message));
      await p.goto(base);
      await p.waitForFunction(() => document.querySelector("#connection").title === "Connected");
      await p.locator(`#seats [data-seat="${seatNum}"]`).click();
      await p.locator("#join").click();
      return p;
    }));
    // The TV learns the players' names a moment after they join.
    await tv.waitForFunction(() => phoneNames[0] && phoneNames[1]);
    await tv.evaluate(() => {
      document.body.classList.add("reduced-motion");
      localStorage.setItem("gamesboard:quiz-style", "wheel");
      intro(1);
      start(2);
      // Put Team 1 one step from Hub with all 6 gems so phone 2 chooses the final category and phone 1 wins!
      s.match.current = 0;
      s.match.players[0].pos = 37;
      s.match.players[0].tokens = [0, 1, 2, 3, 4, 5];
      s.match.phase = "choose";
      s.match.die = 1;
      resumeMatchSnapshot(matchSnapshot());
    });
    await phones[0].locator(".choices button", { hasText: "Central Hub" }).click({ timeout: WAIT });
    // Phone 2 (opponent) receives the 6 category buttons for the Final Question
    await phones[1].locator(".choices button", { hasText: "Science & Nature" }).click({ timeout: WAIT });
    await tv.waitForFunction(() => s.match.phase === "question", null, { timeout: WAIT });
    const finalRight = await tv.evaluate(() => s.match.question.line.split("|")[2]);
    // Everyone else can guess too. A guess shows on the TV and changes nothing in the match.
    const before = await tv.evaluate(() => JSON.stringify(s.match));
    // The question stays off a phone it is not for until its player asks to join in.
    assert.equal(await phones[1].locator(".choices").count(), 0);
    await phones[1].locator("#along").click({ timeout: WAIT });
    await phones[1].locator(".choices button span", { hasText: exactly(finalRight) }).click({ timeout: WAIT });
    await tv.locator(".tq-player em", { hasText: "Locked in" }).waitFor({ timeout: WAIT });
    assert.equal(await tv.evaluate(() => JSON.stringify(s.match)), before);
    // The phone is never told the answer early, and a tap meant for an older question is ignored.
    assert.equal(await tv.evaluate(() => companion.view(0).result), null);
    await tv.evaluate(() => companion.act(0, "answer", (s.step - 1) * 100));
    assert.equal(await tv.evaluate(() => s.match.phase), "question");
    await phones[0].locator(".choices button span", { hasText: exactly(finalRight) }).click({ timeout: WAIT });
    await tv.waitForFunction(() => s.completed === true, null, { timeout: WAIT });
    assert.match(await tv.locator("main").innerText(), /Player 1 wins!/);

    assert.deepEqual(errors, []);
    console.log("WebGL, gem award, reload resume, previous-version save, flat fallback and phone final passed");
  } finally {
    await browser.close();
    server?.kill();
  }
})();
