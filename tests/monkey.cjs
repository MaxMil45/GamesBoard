// Run with node tests/monkey.cjs [presses] [game…]. Presses random buttons in every game and reports
// errors, dead ends (nothing to press and nothing happening) and matches whose save no longer loads.
const { chromium } = require("./browser.cjs"), { pathToFileURL } = require("node:url");
(async () => {
  const presses = Number(process.argv[2] || 600), wanted = process.argv.slice(3).map(Number);
  const b = await chromium.launch({ channel:"msedge" });
  let problems = 0;
  await Promise.all((wanted.length ? wanted : [0,1,2,3,4,5,6,7,8]).map(async game => {
    const p = await (await b.newContext({ viewport:{ width:1280, height:720 }, reducedMotion:"reduce" })).newPage();
    const seen = new Set();
    const report = text => { if (!seen.has(text) && seen.size < 6) { seen.add(text); problems++; console.log("game", game, text); } };
    p.on("pageerror", e => report("ERROR " + (e.stack || e.message).split("\n").slice(0, 3).join(" | ")));
    p.on("console", m => m.type() === "error" && report("CONSOLE " + m.text().slice(0, 200)));
    await p.addInitScript(() => localStorage.setItem("gamesboard:quality", "Low"));
    await p.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await p.evaluate(() => GamesBoardLoader.all());
    let matches = 0, idle = 0, last = "", seed = game * 7919 + 1;
    const random = n => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) % n;
    await p.evaluate(game => intro(game), game);
    for (let n = 0; n < presses; n++) {
      const state = await p.evaluate(([pick, game]) => {
        const main = document.querySelector("main");
        if (main.querySelector(".result")) return "over";
        if (main.querySelector(".setup")) {
          const choices = [...main.querySelectorAll(".setup-card button:not(.setup-start)")].filter(x => !/favourite|Custom words/i.test(x.textContent) && !x.disabled);
          if (pick % 3 && choices.length) choices[pick % choices.length].click();
          else main.querySelector(".setup-start").click();
          return "setup";
        }
        if (!main.querySelector("section, .panel, button:not(header button)")) return "lost";
        const buttons = [...main.querySelectorAll("button:enabled")].filter(x => !x.closest("header") && x.offsetParent &&
          !/Library|Settings|Players|Use this screen|Overview|Close up/i.test(x.textContent));
        const input = main.querySelector("input[type=text], input:not([type])");
        if (input && !input.value) { input.value = "Zephyr" + pick % 99; input.dispatchEvent(new Event("input", { bubbles:true })); }
        if (!buttons.length) return "wait";
        buttons[pick % buttons.length].click();
        if (s.match && !s.completed && Number.isInteger(s.step) && !validSave(matchSnapshot())) return "badsave";
        return "pressed";
      }, [random(1e6), game]);
      if (state === "over") { matches++; await p.evaluate(game => intro(game), game); }
      if (state === "badsave") { report("save no longer valid: " + await p.evaluate(() => JSON.stringify(s.match).slice(0, 300))); await p.evaluate(game => intro(game), game); }
      if (state === "lost") { report("left the game page: " + await p.evaluate(() => document.querySelector("main").innerText.slice(0, 200))); await p.evaluate(game => intro(game), game); }
      if (state === "wait") {
        await p.waitForTimeout(250);
        // Several computers may play in a row; that is not a dead end while the screen keeps changing.
        const now = await p.evaluate(() => document.querySelector("main").innerText);
        if (now !== last) idle = 0;
        last = now;
        if (++idle > 60) { report("DEAD END: " + await p.evaluate(() => document.querySelector("main").innerText.replace(/\s+/g, " ").slice(0, 400))); idle = 0; await p.evaluate(game => intro(game), game); }
      } else idle = 0;
    }
    console.log("game", game, "done,", matches, "matches finished");
  }));
  await b.close();
  console.log(problems, "problems");
  process.exitCode = problems ? 1 : 0;
})();
