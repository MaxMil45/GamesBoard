// Three phones on a real relay. What a phone says about a turn is only what touches its own player or team.
// Run with node tests/phone-news.cjs. SHOTS=folder keeps a picture of each.
const { spawn } = require("node:child_process"), assert = require("node:assert/strict"), { chromium } = require("./browser.cjs");
const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
(async () => {
  let browser;
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), errors = [], phones = [];
    browser = await chromium.launch({ channel:"msedge" });
    const open = async (address, viewport) => {
      const page = await (await browser.newContext({ viewport, reducedMotion:"reduce" })).newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", e => errors.push(e.stack));
      await page.goto(address);
      return page;
    };
    const tv = await open(url, { width:1280, height:720 });
    await tv.evaluate(() => { localStorage.setItem("gamesboard:quality", "Low"); return GamesBoardLoader.all(); });
    for (const name of ["Sam", "Jo", "Max"]) {
      const page = await open(new URL("./", url).href, { width:390, height:844 });
      await page.locator("#name").fill(name);
      await page.locator("#join").click();
      await tv.waitForFunction(n => phoneNames.includes(n), name);
      phones.push(page);
    }
    const shot = async name => { if (process.env.SHOTS) for (const [i, p] of phones.entries()) await p.screenshot({ path:process.env.SHOTS + "/" + name + "-" + (i + 1) + ".png" }); };
    const names = ["Sam", "Jo", "Max"];
    // "Sam B" is somebody else, and news of them is not news for Sam.
    const about = await tv.evaluate(() => {
      const before = phoneNames[1];
      teams = 3;
      phoneNames[1] = "Sam B";
      const read = text => [0, 1, 2].filter(i => globalThis.names ? globalThis.names(text, i) : names(text, i));
      const heard = [read("Sam B drew a card"), read("Sam paid Sam B"), read("Sam rolled")];
      phoneNames[1] = before;
      return heard;
    });
    assert.deepEqual(about, [[1], [0, 1], [0]]);
    // Starts a match, then sets the table up as the check needs it.
    const play = async (game, teams, ready = "") => {
      await tv.evaluate(([game, teams]) => { intro(game); start(teams); }, [game, teams]);
      await tv.waitForFunction(() => Number.isInteger(s.step) && companion?.session === s);
      await tv.evaluate(ready => { new Function("g", "s", ready)(s.match, s); resumeMatchSnapshot(matchSnapshot()); }, ready);
      await tv.waitForFunction(() => companion?.session === s);
      // A press on a phone that still shows the match before would be out of date.
      await tv.evaluate(() => broadcast());
      await phones[0].waitForTimeout(400);
    };
    const has = (i, text) => phones[i].locator("main").getByText(text).first().waitFor().catch(() => { throw Error(names[i] + "’s phone should say " + text); });
    const lacks = async (i, pattern) => assert.doesNotMatch(await phones[i].locator("main").innerText(), pattern, names[i]);
    // Everybody has read the news over the table, so what is left on each phone is the game itself.
    const settle = async () => {
      await tv.waitForFunction(() => { if (GamesBoardBeat.holding(s)) document.querySelector(".beat-carry, .beat button:last-child")?.click(); return !GamesBoardBeat.holding(s) && companion.view(0).step === s.step || GamesBoardBeat.stop(); }, null, { timeout:20000 }).catch(() => {});
      await tv.evaluate(() => broadcast());
      await phones[0].waitForTimeout(300);
    };

    // Oligopoly: Sam rolls a three and pays Jo rent. Both keep that news, and Max never hears it.
    await play(2, 3, 'g.current = 0; g.phase = "roll"; g.players[0].pos = 0; g.deeds[1].owner = g.deeds[3].owner = 1;');
    await tv.evaluate(() => {
      for (let x = 1; ; x++) { const trial = { randomState:x }, roll = () => Math.floor(nextGameRandom(trial) * 6); if (roll() === 0 && roll() === 1) { s.randomState = x; break; } }
    });
    await phones[0].getByRole("button", { name:/^Roll/i }).first().click();
    await tv.waitForFunction(() => s.match.log.some(line => /rent/.test(line)), null, { timeout:8000 }).catch(async e => { console.log(await tv.evaluate(() => JSON.stringify({ log:s.match.log, d:s.match.dice, p:s.match.phase, c:s.match.current, pos:s.match.players.map(p=>p.pos), own:s.match.deeds.slice(0,4), step:s.step, beat:GamesBoardBeat.holding(s) }))); throw e; });
    await settle();
    await has(1, /Sam: Paid £\d+ rent to .*Jo/);
    // The news is still there after the TV reloads.
    await tv.evaluate(() => resumeMatchSnapshot(JSON.parse(JSON.stringify(matchSnapshot()))));
    assert.match(await tv.evaluate(() => companion.view(1).news), /rent to .*Jo/);
    await lacks(2, /rent to/);
    await shot("oligopoly");

    // Risky Isles: Sam attacks Jo. Jo is told, and Max sees neither the battle nor the dice.
    await play(4, 3, 'g.reserve.fill(0); g.phase = "attack"; g.current = 0; g.pool = 0; g.quick = true; g.owners[0] = 0; g.owners[1] = 1; g.armies[0] = 9; g.armies[1] = 9;');
    await tv.evaluate(() => companion.act(0, "attack", [s.step, 0, 1, 3]));
    await settle();
    await has(1, "⚔ You were attacked");
    await has(1, /Sam attacked Prairies/);
    await has(0, /Attack/);
    await phones[1].locator(".rolled").waitFor();
    assert.equal(await phones[2].locator(".rolled, .duel").count(), 0);
    await lacks(2, /Prairies|attacked/);
    await shot("isles");
    // When the defender picks the dice, only the defender is told to defend.
    await play(4, 3, 'g.reserve.fill(0); g.phase = "attack"; g.current = 0; g.pool = 0; g.quick = false; g.owners[0] = 0; g.owners[1] = 1; g.armies[0] = 9; g.armies[1] = 9;');
    await tv.evaluate(() => companion.act(0, "attack", [s.step, 0, 1, 3]));
    await has(1, "⛊ Defend");
    await has(0, /You attack Prairies/);
    for (const i of [0, 2]) await lacks(i, /⛊ Defend/);
    await shot("isles-defend");
    // The TV reloads with the attack still waiting: Jo can still defend, and Max is still left out of it.
    await tv.evaluate(() => resumeMatchSnapshot(JSON.parse(JSON.stringify(matchSnapshot()))));
    await tv.waitForFunction(() => companion?.session === s && companion.view(1).attacked);
    await has(1, "⛊ Defend");
    await lacks(2, /⛊ Defend|Prairies/);

    // A surprise that wins the match can still be resumed while it plays, and the match then ends.
    await play(4, 3, 'g.reserve.fill(0); g.phase = "attack"; g.current = 0; g.pool = 0; g.round = 3; g.quick = true; g.wild = { calm:0 }; g.armies.fill(1); g.owners = g.owners.map((_, i) => GamesBoardIsles.territories[i].continent === 0 ? 0 : 1 + i % 2); g.missions = [{ kind:"strong", count:5 }, { kind:"lands", count:42 }, { kind:"lands", count:42 }];');
    await tv.evaluate(() => {
      const rules = GamesBoardIsles.maps.world, usual = rules.surprise;
      rules.surprise = () => { rules.surprise = usual; return { type:"event", kind:"rally", at:0 }; };
      companion.act(0, "cease", [s.step]);
    });
    await tv.waitForFunction(() => { if (GamesBoardBeat.holding(s)) document.querySelector(".beat-carry, .beat button:last-child")?.click(); return !!document.querySelector(".ri-event"); });
    assert.ok(await tv.evaluate(() => validSave(matchSnapshot())), "a match can be resumed during its last surprise");
    assert.match(await tv.evaluate(() => companion.view(0).news), /one army gets 2 more/);
    assert.doesNotMatch(await tv.evaluate(() => companion.view(1).news), /one army gets 2 more/);
    await tv.waitForFunction(() => s.match.phase === "over" || s.completed);

    // A secret mission opens only on the phone of the team it belongs to.
    await play(4, 3, 'g.reserve.fill(0); g.phase = "attack"; g.current = 0; g.pool = 0; g.missions = [{ kind:"lands", count:24 }, { kind:"strong", count:18 }, { kind:"hold", ids:[0, 1] }];');
    await has(1, "Your secret mission");
    await lacks(1, /Hold 18 lands/);
    await phones[1].getByRole("button", { name:"Show my mission" }).click();
    await has(1, "Hold 18 lands with at least 2 armies in each.");
    await shot("mission");
    await phones[1].getByRole("button", { name:"Hide it" }).click();
    await lacks(1, /Hold 18 lands/);
    for (const i of [0, 1, 2]) assert.ok(!/mission(s)?":\[/.test(await tv.evaluate(i => JSON.stringify(companion.view(i)), i)), "no phone is sent every mission");

    // The Road of Life: Sam's own event is not told to the others as if it were theirs.
    await play(3, 3, 'g.current = 0;');
    const told = () => tv.evaluate(() => [0, 1, 2].map(i => companion.view(i).news || ""));
    for (let k = 0; k < 6; k++) {
      const before = await told(), mover = await tv.evaluate(() => {
        const i = s.match.current, v = companion.view(i);
        companion.act(i, "go", [s.step, v.phase === "career" ? v.offer[0] : 0]);
        return i;
      });
      await tv.waitForTimeout(400);
      await settle();
      const after = await told();
      for (const i of [0, 1, 2].filter(i => i !== mover)) assert.ok(after[i] === before[i] || !after[i] || after[i].includes(names[i]) || /: you |\byou\b/.test(after[i]), names[i] + ": " + after[i]);
    }
    await shot("road");

    // You Know: what Sam plays is not news for a player it does nothing to.
    // A wild card on top has no colour until somebody picks one, and a turn cannot be played without it.
    await play(7, 3, 'g.current = 1; g.phase = "play"; g.color ??= 0; g.event = { type:"draw", seat:0, count:1 };');
    await lacks(2, /Sam drew/);
    await has(0, /Sam drew a card/);
    await shot("know");

    // Codewords: a team-mate is told it is the team's turn, and the other team does not get the clue.
    await play(0, 2, 'g.phase = "guess"; g.current = 0; g.clue = { word:"Zephyr", number:2, team:0 }; g.guessesMax = 3; g.guessesUsed = 0;');
    const sides = await tv.evaluate(() => [0, 1, 2].map(i => companion.view(i).team));
    for (const i of [0, 1, 2]) {
      const text = await phones[i].locator("#whose").innerText();
      if (sides[i] === 0) { assert.match(text, /Your (team’s )?turn/, names[i]); await has(i, /zephyr/i); }
      else { assert.match(text, /Not your turn/, names[i]); await lacks(i, /zephyr/i); assert.doesNotMatch(text, /&/); }
    }
    await shot("codewords");
    // Mafia: the line at the top never says who else the game is waiting for.
    await tv.evaluate(() => { intro(8); start(5); });
    await tv.waitForFunction(() => Number.isInteger(s.step) && companion?.session === s);
    const waits = await tv.evaluate(() => {
      const views = Object.fromEntries([0, 1, 2, 3, 4].map(i => [i + 1, companion.view(i)])), moment = whoseMoment(views, 1);
      return [0, 1, 2, 3, 4].map(i => moment(i)).filter(m => m.who.length || !["all", "ghost"].includes(m.is));
    });
    assert.deepEqual(waits, []);
    assert.deepEqual(errors, []);
    console.log("Every phone keeps to its own news");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
