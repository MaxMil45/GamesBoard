const { chromium } = require("./tests/browser.cjs"),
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
    await page.evaluate(() => GamesBoardLoader.all());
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
    assert.deepEqual(await page.evaluate(()=>shuffle([])), []);
    const settingsButton = page.getByRole("button", {name:"Settings"});
    await settingsButton.click();
    const focused = () => page.evaluate(() => document.activeElement.id);
    assert.equal(await focused(), "quality");
    assert.ok(await page.locator(".settings-overlay").evaluate(el =>
      el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1));
    for (const key of ["ArrowDown","ArrowDown","ArrowDown","ArrowRight","Enter"])
      await page.keyboard.press(key);
    assert.equal(await focused(), "mix-effects");
    assert.equal(await page.locator("#mix-effects").innerText(), "Effects · 0%");
    await page.keyboard.press("ArrowDown");
    assert.equal(await focused(), "load-save");
    await page.keyboard.press("ArrowDown");
    assert.equal(await focused(), "export-history");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await focused(), "clear-pack");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await focused(), "load-pack");
    await page.keyboard.press("Escape");
    await page.locator(".settings-overlay").waitFor({state:"detached"});
    assert.ok(await settingsButton.evaluate(button=>document.activeElement===button));
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    assert.equal(await page.evaluate(()=>getVolume("effects")),0);
    await page.evaluate(()=>localStorage.removeItem("gamesboard:effects"));
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("h1").innerText(), "Codewords");
    for (let i = 0; i < 9; i++) {
      let result = await page.evaluate((i) => {
        intro(i);
        if (i === 0 || i === 1 || i === 5 || i === 6 || i === 7) document.body.classList.add("reduced-motion");
        if (i === 4) localStorage.setItem("strategy:4length","0");
        if (i === 2) { localStorage.setItem("strategy:2length","0"); document.body.classList.add("reduced-motion"); }
        // The little games between rounds run on a clock, so tests/round-games plays them.
        if (i === 3) { localStorage.setItem("strategy:3games", "0"); document.body.classList.add("reduced-motion"); }
        if (i === 8) localStorage.setItem("gamesboard:mf-talk", "0");
        // The last guess can end level by luck, so tests/guess-which plays that rule.
        if (i === 5) localStorage.setItem("gamesboard:gw-fair", "0");
        start(i > 0 && i < 5 ? 4 : i === 8 ? 5 : i === 7 ? 3 : i === 6 ? 2 : 1);
        let height = document
          .querySelector("footer")
          .getBoundingClientRect().bottom;
        for (let j = 0; j < 1500; j++) {
          if (!s.completed && !validSave(matchSnapshot())) throw Error("Rejected live save " + i + " move " + j);
          if (!j && validSave({...matchSnapshot(),payload:{step:0}})) throw Error("Accepted empty game");
          // A hand in You Know and a role in Mafia are hidden again after a resume, so compare before it is shown.
          if (j === (i >= 7 ? 0 : 1) && !s.completed) {
            const controls = () => [...document.querySelectorAll("button")].map(
              button => [button.innerText, button.disabled]
            );
            // The Oligopoly city takeover is screen-only and never saved, so close it before comparing controls.
            [...document.querySelectorAll(".op-takeover button")]
              .find(button => /^(Continue|Back to board)$/.test(button.innerText))?.click();
            const before = JSON.stringify(controls());
            const saved = JSON.parse(localStorage.getItem("gamesboard:last-match"));
            home();
            resumeMatchSnapshot(saved);
            if (game !== i || JSON.stringify(controls()) !== before)
              throw Error("Controls changed after resume for game " + i);
          }
          let b = [...document.querySelectorAll("button:enabled")].filter(x => !x.closest("header"));
          if (b.some((x) => x.innerText == "Play again")) return [i, j, height];
          if (!b.length) throw Error("No moves " + i);
          // Give a valid clue and reveal cards cleanly in Codewords.
          if (i === 0) {
            if (s.match.phase === "clue") {
              const clueWord = ["SIGNAL", "VOYAGE", "BEACON", "CIPHER"].find(
                w => !s.match.board.some(c => c.toLowerCase() === w.toLowerCase())
              );
              const input = document.querySelector("#cw-clue-word");
              if (input) input.value = clueWord;
              b.find(x => x.innerText === "Give clue").click();
            } else {
              const targetIdx = j <= 2
                ? s.match.key.findIndex((role, idx) => role === s.match.current && !s.match.revealed[idx])
                : s.match.key.indexOf("loss");
              const targetWord = s.match.board[targetIdx];
              (b.find(x => x.innerText === targetWord) || b[0]).click();
            }
          }
          else if (i === 1 && j === 6 && !s.match.show) {
            s.match.players[s.match.current].tokens = [0,1,2,3,4,5];
            s.match.players[s.match.current].pos = 37;
            s.match.phase = "choose";
            s.match.die = 1;
            s.match.question = null;
            s.match.result = null;
            resumeMatchSnapshot(matchSnapshot());
          }
          else if (i === 1 && s.match.phase === "question") {
            const right = s.match.question.line.split("|")[2];
            (b.find(x => x.innerText.includes(right)) || b[0]).click();
          }
          else if (i === 6) {
            const press = pattern => b.find(x => pattern.test(x.innerText));
            if (s.match.phase === "place") {
              if (!GamesBoardFleet.fleetComplete(s.match.sides[s.match.placing].ships)) press(/^Shuffle$/).click();
              else press(/^(Ready|Start battle)/).click();
            } else b.find(x => x.matches(".bf-cell")).click();
          }
          // The last person offered, so a mark or a vote is never stuck on one house.
          else if (i === 8) [...$.querySelectorAll(".mf-bar button:enabled")].at(-1).click();
          else if (i === 7) ($.querySelector(".yk-colors button") || $.querySelector(".yk-card:enabled") || b[0]).click();
          else if (i === 2 && s.match.auction) (b.find(x => x.innerText === "Pass") || b[0]).click();
          else if (i === 5) {
            const { phase, sides, current } = s.match;
            if (phase === "answer") $.querySelector(GamesBoardOdd.ai(s.match).yes ? ".gw-yes" : ".gw-no").click();
            else if (j === 0) $.querySelector(".gw-ideas button").click();
            else {
              b.filter(x => x.matches(".gw-card"))[sides[1 - current].secret].click();
              $.querySelector(".gw-final button").click();
            }
          }
          else b[i === 0 ? 1 : 0].click();
        }
        throw Error("Stuck " + i);
      }, i);
      console.log(result);
    }
    await page.evaluate(() => resumeMatchSnapshot({game:4,version:1}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version of Risky Isles/);
    await page.evaluate(() => resumeMatchSnapshot({game:0,version:1}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version of Codewords/);
    await page.evaluate(() => resumeMatchSnapshot({game:5,version:1}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version of Guess Which/);
    await page.evaluate(() => resumeMatchSnapshot({game:3,version:1}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version of The Road of Life/);
    await page.evaluate(() => resumeMatchSnapshot({game:6,version:1}));
    assert.match(await page.locator(".shelf small").innerText(),/previous version of Battlefleet/);
    await page.evaluate(() => {
      intro(3);
      start(2);
    });
    await page.getByRole("button", { name: /College/ }).click();
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.getByRole("button", { name: /Resume snapshot/ }).click();
    assert.match(await page.locator("main").innerText(), /Team 1\s+£10,000/);
    await page.getByRole("button", { name: "Spin the wheel", exact: true }).click();
    // The spin may land on a bill that adds a loan, so only the tuition loans are certain.
    assert.match(await page.locator("main").innerText(), /Owes £[6-9]/);
    await page.evaluate(() => {
      document.body.classList.add("reduced-motion");
      localStorage.setItem("gamesboard:quiz-style", "wheel");
      intro(1);
      start(2);
    });
    await page.getByRole("button", { name: "Roll die", exact: true }).click();
    await page.locator(".tc-dest").first().click();
    if (await page.locator(".tc-choice").count()) await page.locator(".tc-choice").first().click();
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.getByRole("button", { name: /Resume snapshot/ }).click();
    assert.match(await page.locator("main").innerText(), /Correct|Not this time|wins the|Roll the die/);
    await page.evaluate(() => {
      document.body.classList.add("reduced-motion");
      localStorage.setItem("gamesboard:gw-bestof", "1");
      localStorage.setItem("gamesboard:gw-fair", "0");
      localStorage.setItem("gamesboard:gw-autoflip", "1");
      localStorage.setItem("gamesboard:gw-pickmode", "deal");
      intro(5);
      start(1, true);
    });
    const askFace = async text => {
      await page.getByLabel("Your question", { exact: true }).fill(text);
      await page.getByRole("button", { name: "Ask", exact: true }).click();
    };
    await askFace("Is there a hat on their head?");
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.getByRole("button", { name: /Resume snapshot/ }).click();
    assert.match(await page.locator(".gw-asked").innerText(), /Is there a hat on their head\?\s+(Yes|No)/);
    await page.evaluate(() => document.body.classList.add("reduced-motion"));
    const aiSecretName = await page.evaluate(() => GuessWhichFaces.people[s.match.sides[1].secret].name);
    // The computer asks a question of its own, and it needs a true answer before the next turn.
    const answer = await page.evaluate(() => GamesBoardOdd.ai(s.match)?.yes);
    const reply = page.locator(answer ? ".gw-yes" : ".gw-no");
    await reply.or(page.getByLabel("Your question", { exact: true })).first().waitFor();
    if (await reply.count()) await reply.click();
    await askFace("Is it " + aiSecretName + "?");
    await page.getByRole("button", { name: "Guess " + aiSecretName, exact: true }).click();
    assert.match(await page.locator("main").innerText(), /You win!/);
    await page.evaluate(() => {
      document.body.classList.add("reduced-motion");
      localStorage.setItem("gamesboard:codewords-starter", "0");
      intro(0);
      start(2);
    });
    await page.getByRole("button", { name: "Show key briefly", exact: true }).click();
    await page.getByRole("button", { name: "Reveal key now", exact: true }).click();
    assert.equal(
      await page.getByRole("button", { name: "Hide key", exact: true }).count(),
      1,
    );
    await page.getByRole("button", { name: "Hide key", exact: true }).click();
    const smokeClue = await page.evaluate(() =>
      ["SIGNAL", "VOYAGE", "BEACON", "CIPHER"].find(
        w => !s.match.board.some(c => c.toLowerCase() === w.toLowerCase())
      ),
    );
    await page.locator("#cw-clue-word").fill(smokeClue);
    await page.getByRole("button", { name: "Give clue", exact: true }).click();
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.getByRole("button", { name: /Resume snapshot/ }).click();
    assert.match(await page.locator("main").innerText(), new RegExp(smokeClue));
    const lossWord = await page.evaluate(() => s.match.board[s.match.key.indexOf("loss")]);
    await page.locator(".cw-card-picker").getByText(lossWord, { exact: true }).click();
    assert.match(await page.locator("main").innerText(), /Blackout/i);
    await page.evaluate(() => {
      document.body.classList.add("reduced-motion");
      localStorage.setItem("gamesboard:gw-bestof", "3");
      localStorage.setItem("gamesboard:gw-fair", "1");
      localStorage.setItem("gamesboard:gw-autoflip", "1");
      localStorage.setItem("gamesboard:gw-pickmode", "deal");
      intro(5);
    });
    await page.getByRole("button", { name: "2 players" }).click();
    await page.getByRole("button", { name: "Start game" }).click();
    await askFace("glasses");
    await page.getByRole("button", { name: await page.evaluate(() => GamesBoardOdd.ai(s.match).yes ? "Yes" : "No"), exact: true }).click();
    await page.reload();
    await page.evaluate(() => GamesBoardLoader.all());
    await page.getByRole("button", { name: /Continue · Guess Which/ }).click();
    await page.evaluate(() => document.body.classList.add("reduced-motion"));
    assert.equal(await page.evaluate(() => turn), 1);
    // Win Round 1 and Round 2 as Team 2 via correct guesses in Best of 3
    for (let r = 0; r < 2; r++) {
      if (r === 1) {
        await page.getByRole("button", { name: "Next round", exact: true }).click();
      }
      const targetName = await page.evaluate(() => {
        if (!validSave(matchSnapshot())) throw Error("Invalid Guess Which duel save");
        return GuessWhichFaces.people[s.match.sides[1 - s.match.current].secret].name;
      });
      await askFace(targetName);
      await page.getByRole("button", { name: "Guess " + targetName, exact: true }).click();
      // Round 2 is Team 2's to start, so Team 1 has one last guess. It misses.
      if (r === 1) {
        const missed = await page.evaluate(() => s.match.sides[0].flipped.findIndex((down, id) => !down && id !== s.match.sides[1].secret));
        await page.locator(".gw-card").nth(missed).click();
        await page.getByRole("button", { name: /^Guess / }).click();
      }
    }
    assert.equal(await page.getByText("Play again",{exact:true}).count(),1);
    if (process.argv[2]) {
      let base = new URL("./", process.argv[2]).href;
      await page.goto(process.argv[2]);
      await page.evaluate(() => GamesBoardLoader.all());
      await page.evaluate(() => {
        intro(3);
        start(2);
      });
      const savedSnapshot = page.waitForResponse(
        (response) =>
          response.url().endsWith("/save") &&
          response.request().method() === "POST",
      );
      await page.getByRole("button", { name: /College/ }).click();
      await savedSnapshot;
      await page.evaluate(() =>
        localStorage.removeItem("gamesboard:last-match"),
      );
      await page.reload();
      await page.evaluate(() => GamesBoardLoader.all());
      await page.waitForFunction(() => {
        let snapshot = JSON.parse(
          localStorage.getItem("gamesboard:last-match") || "null",
        );
        return snapshot?.payload?.match?.players?.[0]?.loans === 3;
      });
      await page.getByRole("button", { name: /Settings/ }).click();
      await page.getByRole("button", { name: /Resume snapshot/ }).click();
      assert.match(await page.locator("main").innerText(), /Team 1\s+£10,000/);
      await page.evaluate(() => home());
      let a = await browser.newPage(),
        b = await browser.newPage();
      await Promise.all([a.goto(base), b.goto(base)]);
      for (const [phone, name] of [[a, "Ana"], [b, "Ben"]]) {
        await phone.locator("#name").fill(name);
        // Joining takes a name and one tap: the first free seat is already chosen.
        await phone.locator("#join").click();
        await page.waitForFunction(n => document.querySelector(".lobby-seats")?.textContent.includes(n), name, { timeout:10000 });
      }
      await a.getByText("Oligopoly", {exact:true}).click({ timeout: 5000 });
      await a.getByText("Start game").click({ timeout: 5000 });
      await page.waitForFunction(() => s.match);
      assert.equal(await page.evaluate(() => s.bots.length), 0);
      await a.getByText("Roll dice", {exact:true}).click({ timeout:5000 });
      await page.waitForFunction(() => s.match.phase !== "roll");
      if (await page.evaluate(() => s.match.phase === "buy")) {
        await a.getByText("Auction", {exact:true}).click();
        await a.getByText("Bid £10", {exact:true}).click();
        await b.locator("#out").click();
      }
      await page.waitForFunction(() => s.match.phase === "end");
      await page.evaluate(() => {
        localStorage.setItem("gamesboard:codewords-starter", "0");
        intro(0);
        start(2);
      });
      await a.getByRole("button", { name: "I’ll give the clues" }).click({ timeout: 5000 });
      await a.getByLabel("Your clue").waitFor({ timeout: 5000 });
      await b.locator(".codewords h2").getByText("Ana is thinking of a clue").waitFor({ timeout: 5000 });
      assert.equal(await b.getByLabel("Your clue").count(), 0);
      console.log("Two controllers passed");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
