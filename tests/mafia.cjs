// Run with node tests/mafia.cjs. A whole match of Mafia in Edge with seven phones on the real relay, checking that
// no phone is ever sent another player's secret. Then a match on one shared screen, a resume and a lost phone.
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("./browser.cjs");
const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
server.stderr.pipe(process.stderr);
(async () => {
  let browser;
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), base = new URL("./", url).href, errors = [];
    browser = await chromium.launch({ channel:"msedge" });
    const watch = page => { page.setDefaultTimeout(20000); page.on("pageerror", e => errors.push(e.stack)); return page; };
    const shot = (page, name) => process.env.GAMESBOARD_CAPTURES && page.screenshot({ path:require("node:path").join(process.env.GAMESBOARD_CAPTURES, name + ".png") });
    const tv = watch(await browser.newPage({ viewport:{ width:1280, height:720 } }));
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    const people = ["Ana","Ben","Cy","Dee","Eli","Fay","Gus"], heard = people.map(() => []);
    const phones = [];
    for (const [i, name] of people.entries()) {
      const page = watch(await browser.newPage({ viewport:[{ width:360, height:740 },{ width:390, height:844 },{ width:430, height:932 }][i % 3] }));
      page.on("response", async res => { if (res.url().includes("/state?") && res.status() === 200) heard[i].push(await res.text().catch(() => "")); });
      await page.goto(base);
      await page.locator("#name").fill(name);
      await page.locator("#join").click();
      await tv.waitForFunction(n => phoneNames.includes(n), name);
      phones.push(page);
    }
    // Seven phones are seven houses, with no computers and nothing to set up.
    await tv.evaluate(() => { window.lines = []; const real = GamesBoardVoice.say; GamesBoardVoice.say = (moment, ...rest) => { lines.push(moment); real(moment, ...rest); }; });
    await tv.evaluate(() => intro(8));
    assert.equal(await tv.locator(".seat.person").count(), 7);
    assert.equal(await tv.locator(".seat.computer").count(), 0);
    await tv.getByRole("button", { name:"Start game" }).click();
    // Ana is the Mafia, Ben the Detective and Cy the Doctor.
    await tv.evaluate(() => { s.match.roles = ["mafia","detective","doctor","villager","villager","villager","villager"]; s.step++; mafia(); });
    const tap = (i, name) => phones[i].locator(".mafia").getByRole("button", { name }).click();
    const hold = async i => {
      const card = phones[i].locator(".peek");
      await card.waitFor();
      await phones[i].waitForTimeout(150);
      const box = await card.boundingBox();
      await phones[i].mouse.move(box.x + 60, box.y + 40);
      await phones[i].mouse.down();
      const text = await phones[i].locator(".peek.open").innerText();
      if (i === 0) await shot(phones[0], "mafia-role");
      await phones[i].mouse.up();
      assert.equal(await phones[i].locator(".peek.open").count(), 0);
      return text;
    };
    heard.forEach(list => list.length = 0);
    await tv.evaluate(() => broadcast());
    assert.equal(await phones[3].getByRole("button", { name:"Got it" }).isDisabled(), true);
    assert.match(await hold(0), /^Mafia/);
    assert.match(await hold(1), /^Detective/);
    for (const i of [2,3,4,5,6]) await hold(i);
    for (const i of people.keys()) await tap(i, "Got it");
    await tv.waitForFunction(() => s.match.phase === "night");
    const choose = async (i, who) => { await tap(i, new RegExp("^(\\S+ )?" + who)); await tap(i, /^Choose /); };
    await phones[0].getByText("Who should not wake up?").waitFor();
    await shot(phones[0], "mafia-night");
    await choose(0, "Dee");
    await choose(1, "Ana");
    await phones[1].locator(".answer.bad").getByText("Ana is in the Mafia.").waitFor();
    await shot(phones[1], "mafia-detective");
    await choose(2, "Eli");
    for (const i of [3,4,5]) await choose(i, "Gus");
    await shot(tv, "mafia-tv-night");
    assert.doesNotMatch(await tv.locator("main").innerText(), /Detective|Doctor|Dee chose|is in the Mafia/);
    assert.equal(await tv.evaluate(() => s.match.phase), "night");
    await choose(6, "Ana");
    await tv.waitForFunction(() => s.match.phase === "morning");
    // Nobody hears who is gone until the sun is up: not on the TV, and not on any phone.
    assert.deepEqual(await tv.evaluate(() => {
      const hit = s.match.last.hit;
      return [hit, document.querySelector(".mf-story h2").innerText, document.querySelectorAll(".mf-grave.on").length, companion.open(0).length,
        [0,1,2,3].every(p => companion.view(p).alive[hit] && !companion.view(p).out.length && companion.view(p).title === "The sun comes up")];
    }), [3, "The sun comes up", 0, 0, true]);
    await phones[3].getByText("You did not wake up").waitFor();
    // What every phone was sent, word for word: only the right ones ever knew.
    const sent = heard.map(list => list.map(text => JSON.parse(text).dashboard).filter(d => d?.kind === "mafia"));
    for (const [i, views] of sent.entries()) {
      assert.ok(views.length > 3);
      for (const d of views) {
        assert.equal(d.seat, i);
        if (d.phase === "morning" && i === 3) continue;
        for (const [j, role] of d.known.entries()) assert.ok(role === null || j === i || d.phase === "morning" && j === 3, people[i] + " was told " + people[j] + " is " + role);
        assert.ok(i === 1 || !d.checks.length);
        assert.ok(!d.partners.length);
        if (i === 1 && d.phase === "night" && d.pick === null) assert.ok(!d.checks.length);
      }
    }
    await tap(3, "Talk about it");
    await tv.waitForFunction(() => s.match.phase === "day");
    // The narrator says one line for each part of the story.
    assert.deepEqual(await tv.evaluate(() => lines.slice(-4)), ["roles","night","hit","day"]);
    await tap(1, /^\S+ Ana/);
    await tv.waitForFunction(() => document.querySelectorAll(".mf-lines path").length === 1);
    await tap(4, /^\S+ Ana/);
    await phones[0].getByText("Who do you suspect?").waitFor();
    await tv.waitForFunction(() => document.querySelectorAll(".mf-lines path").length === 2);
    assert.doesNotMatch(await phones[1].locator(".mafia").innerText(), /in the Mafia/);
    assert.match(await hold(1), /Night 1: \S+ Ana is in the Mafia/);
    await shot(phones[1], "mafia-day");
    await shot(tv, "mafia-tv-day");
    // Six are left, so four have to be ready.
    for (const i of [0,1,2]) { await tap(i, "I am ready to vote"); await phones[i].getByRole("button", { name:/^Ready/ }).waitFor(); }
    assert.equal(await tv.evaluate(() => s.match.phase), "day");
    await tap(4, "I am ready to vote");
    await tv.waitForFunction(() => s.match.phase === "vote");
    const vote = async (i, who) => { await tap(i, new RegExp("^(\\S+ )?" + who + "$")); await tap(i, /^Vote for/); };
    await vote(0, "Nobody");
    // A vote stays secret until the last one is in.
    assert.equal(await tv.locator(".mf-lines path").count(), 0);
    assert.ok(!JSON.stringify(await tv.evaluate(() => [companion.view(1), companion.view(3)])).includes("99"));
    await shot(phones[1], "mafia-vote");
    for (const i of [1,2,4]) await vote(i, "Ana");
    // Fay's phone has gone for good. The TV offers her the screen, and then to go on without her.
    await phones[5].close();
    await vote(6, "Ana");
    await tv.waitForFunction(() => s.match.votes.filter(v => v !== null).length === 5);
    await tv.evaluate(() => { phoneNames[5] = undefined; mafia(); });
    await tv.locator(".mf-bar").getByText("Fay, who should leave?").waitFor();
    await tv.locator(".mf-bar").getByRole("button", { name:"Nobody" }).click();
    await tv.waitForFunction(() => s.match.phase === "verdict");
    await tv.waitForTimeout(700);
    await shot(tv, "mafia-tv-verdict");
    await tv.getByRole("button", { name:"See who won" }).click();
    await tv.locator(".result").getByText("The town wins!").waitFor();
    await shot(tv, "mafia-result");
    await phones[1].getByText("You win!").waitFor();
    await phones[0].getByText("The town wins!").waitFor();
    console.log("Mafia on seven phones: roles, night, day, vote and win passed");

    // Two Mafia see each other and where the other is pointing. Nobody else does.
    await tv.evaluate(() => { phoneNames = ["Ana","Ben","Cy","Dee","Eli",,"Gus"]; start(8, true, [5,7]); s.match.roles = ["mafia","mafia","detective","doctor","villager","villager","villager","villager"]; s.match.phase = "night"; s.step++; mafia(); });
    await choose(0, "Dee");
    await phones[1].getByText("Ana chose this").waitFor();
    await choose(1, "Cy");
    await phones[0].getByText("Ben chose this").waitFor();
    await choose(0, "Cy");
    await tv.waitForFunction(() => s.match.picks[0] === 2 && s.match.picks[1] === 2);
    assert.deepEqual(await tv.evaluate(() => [2,3,4].flatMap(p => companion.view(p).partners)), []);
    console.log("Mafia partners passed");

    // The TV takes over from the phones and hands back, also while a role or an answer is open on it.
    const mfBar = tv.locator(".mf-bar"), swap = name => tv.getByRole("button", { name, exact:true }).click();
    const quiet = async () => {
      assert.doesNotMatch(await mfBar.innerText(), /Mafia|Detective|Doctor|Villager|Pass the screen|You chose/);
      assert.equal(await mfBar.locator("button").count(), 0);
    };
    const closed = () => tv.evaluate(() => [0,1,2,3,4,6].every(p => !companion.open(p).length));
    await quiet();
    await swap("Use this screen instead");
    await mfBar.getByRole("button", { name:/^I am (\S+ )?Cy$/ }).click();
    assert.match(await mfBar.innerText(), /Detective/);
    await phones[2].getByText("Playing on the big screen").waitFor();
    assert.ok(await closed());
    await swap("Use phones again");
    await quiet();
    await swap("Use this screen instead");
    // Cy has to say who is holding the screen again.
    await mfBar.getByRole("button", { name:/^I am (\S+ )?Cy$/ }).click();
    await mfBar.getByRole("button", { name:"Ana" }).click();
    await mfBar.getByText("Ana is in the Mafia").waitFor();
    await swap("Use phones again");
    await quiet();
    assert.doesNotMatch(await tv.locator("main").innerText(), /is in the Mafia/);
    await phones[2].locator(".answer.bad").getByText("Ana is in the Mafia.").waitFor();
    await choose(3, "Cy");
    await tv.waitForFunction(() => s.match.picks[3] === 2);
    // Everybody shares the screen for a vote, and goes back to the phones halfway.
    await tv.evaluate(() => { s.match.phase = "vote"; s.step++; mafia(); });
    await swap("Use this screen instead");
    await mfBar.getByText("Ana, who should leave?").waitFor();
    await swap("Use phones again");
    await mfBar.getByText("who should leave?").waitFor({ state:"detached" });
    await tap(0, "Nobody");
    await tap(0, /^Vote for/);
    await tv.waitForFunction(() => s.match.votes[0] !== null);
    console.log("Mafia from phones to the TV and back passed");

    // One screen, everybody sharing it. Each role presses the same number of buttons.
    const one = watch(await browser.newPage({ viewport:{ width:1280, height:720 } }));
    await one.goto(require("node:url").pathToFileURL(process.cwd() + "/index.html").href);
    await one.evaluate(() => GamesBoardLoader.all());
    await one.evaluate(() => { intro(8); localStorage.setItem("gamesboard:mf-talk", "0"); start(5, true, [3,4]); s.match.roles = ["mafia","detective","villager","doctor","villager"]; s.step++; mafia(); });
    const bar = one.locator(".mf-bar"), press = name => bar.getByRole("button", { name }).first().click();
    for (const [i, role] of [[1, "Mafia"],[2, "Detective"],[3, "Villager"]]) {
      await press("I am Player " + i);
      assert.match(await bar.innerText(), new RegExp(role));
      await press("Got it");
    }
    await one.waitForFunction(() => s.match.phase === "night");
    for (const [i, who] of [[1, "Player 3"],[2, "Player 1"],[3, "Player 1"]]) {
      assert.doesNotMatch(await bar.innerText(), /Mafia|Detective|Villager/);
      await press("I am Player " + i);
      await press(who);
      if (i === 2) assert.match(await bar.innerText(), /Player 1 is in the Mafia/);
      await press("Done, hide this");
    }
    // The game picks up where it was after a reload, day or night.
    // On a very busy computer Edge itself sometimes came back with nothing stored at all. The mark tells that
    // apart from the game losing its save, which still fails here: only then is everything put back.
    const stored = await one.evaluate(() => { localStorage.setItem("test-mark", "1"); return { ...localStorage }; });
    await one.reload();
    for (let left = 2; left && !await one.evaluate(() => localStorage.getItem("test-mark")); left--) {
      console.log("The browser lost everything it had stored, so it was put back");
      await one.evaluate(stored => Object.assign(localStorage, stored), stored);
      await one.reload();
    }
    await one.evaluate(() => GamesBoardLoader.all());
    await one.getByRole("button", { name:/Continue · Mafia/ }).click();
    await one.waitForFunction(() => s.match.phase === "morning");
    await press("Talk about it");
    await one.evaluate(() => home());
    await one.getByRole("button", { name:/Continue · Mafia/ }).click();
    assert.equal(await one.evaluate(() => s.match.phase), "day");
    assert.deepEqual(errors, []);
    console.log("Mafia on one screen, and resume, passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
