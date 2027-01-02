// Run with node tests/seats.cjs, or add "gaps" or "asleep" for one half. Phones in awkward seats on the real relay in Edge: gaps between the seats, sleeping
// phones and players who come and go. Nobody who has joined may be left out of a match.
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("./browser.cjs");
const part = process.argv[2];
// A silent phone counts as asleep after 7 seconds here instead of 30, to keep this quick.
const server = spawn("python", ["-u", "-c", `import server
server.ONLINE_SECONDS = 7
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
server.stderr.pipe(process.stderr);
(async () => {
  let browser;
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim(), base = new URL("./", url).href, errors = [];
    browser = await chromium.launch({ channel:"msedge" });
    const open = async (address, viewport) => {
      const page = await (await browser.newContext({ viewport })).newPage();
      page.setDefaultTimeout(30000);
      page.on("pageerror", e => errors.push(e.stack));
      await page.goto(address);
      return page;
    };
    const tv = await open(url, { width:1280, height:720 });
    await tv.evaluate(() => GamesBoardLoader.all());
    // Sits a phone down, or moves it to another seat.
    const sit = async (phone, name, seat) => {
      if (await phone.locator("#profile").isHidden()) await phone.locator("#edit").click();
      await phone.locator("#name").fill(name);
      await phone.locator(`#seats [data-seat="${seat}"]:enabled`).click();
      await phone.locator("#join").click();
      await tv.waitForFunction(([name, seat]) => roomNames().indexOf(name) === seat - 1 && roomNames().filter(n => n === name).length === 1, [name, seat]);
    };
    const start = async game => {
      await tv.evaluate(game => intro(game), game);
      await tv.locator(".setup-start").click();
      await tv.waitForFunction(() => Number.isInteger(s.step) && !s.completed);
    };
    const table = () => tv.evaluate(() => ({ teams, names:Array.from({ length:teams }, (_, i) => player(i).replace(/^\p{Extended_Pictographic} /u, "")), computers:Array.from({ length:teams }, (_, i) => i).filter(playsAsBot) }));
    // With only 7 seconds allowed, one late signal on a slow computer hands a seat to the computer until the phone is heard
    // again. So give the phones time to get their seats back; if they never do, the check after this fails.
    const settled = async computers => {
      await tv.waitForFunction(wanted => String(Array.from({ length:teams }, (_, i) => i).filter(playsAsBot)) === wanted, String(computers)).catch(() => {});
      return table();
    };
    // In the match, with this seat's own view, and not told to watch.
    const plays = (phone, seat) => phone.waitForFunction(seat => +document.body.dataset.seat === seat && !document.querySelector("#play").hidden &&
      !/Watching the match|Follow the TV/.test(document.body.innerText), seat);
    const ben = await open(base, { width:390, height:844 }), cy = await open(base, { width:390, height:844 });
    await sit(ben, "Ben", 2);

    if (part !== "asleep") {
    // Swap two occupied places, including the controllers, before a new match.
    await sit(cy, "Cy", 1);
    await tv.evaluate(() => intro(3));
    const places = tv.locator(".team-columns .place-card");
    await places.filter({ hasText:"Cy" }).click();
    await places.filter({ hasText:"Ben" }).click();
    await tv.waitForFunction(() => /Ben/.test(document.querySelector(".team-columns .place-card")?.textContent));
    await tv.locator(".setup-start").click();
    await Promise.all([plays(ben, 1), plays(cy, 2)]);
    assert.deepEqual(await settled([]), { teams:2, names:["Ben", "Cy"], computers:[] });
    console.log("Manual phone order passed");
    if (part === "order") return;
    // Trivial Chase and Guess Which have no computer for an empty seat, and Battlefleet has no third seat. Everyone moves down.
    for (const game of [1, 5, 6]) for (const seats of [[2, 3], [1, 3]]) {
      await tv.evaluate(() => home());
      await sit(cy, "Cy", 5);
      await sit(ben, "Ben", seats[0]);
      await sit(cy, "Cy", seats[1]);
      await start(game);
      assert.deepEqual(await settled([]), { teams:2, names:["Ben", "Cy"], computers:[] }, "game " + game + " seats " + seats);
      await Promise.all([plays(ben, 1), plays(cy, 2)]);
    }
    // The others keep every seat as it is, and the computer plays the empty one.
    for (const seats of [[2, 3], [1, 3]]) {
      await tv.evaluate(() => home());
      await sit(cy, "Cy", 5);
      await sit(ben, "Ben", seats[0]);
      await sit(cy, "Cy", seats[1]);
      for (const game of [2, 7, 3, 4]) {
        await start(game);
        const { teams, names, computers } = await settled([seats[0] === 1 ? 1 : 0]);
        assert.equal(teams, 3, "game " + game);
        assert.deepEqual([names[seats[0] - 1], names[2], computers], ["Ben", "Cy", [seats[0] === 1 ? 1 : 0]], "game " + game + " seats " + seats);
        await Promise.all([plays(ben, seats[0]), plays(cy, 3)]);
      }
    }
    // Continue, after the TV was reloaded, still has the computer in the empty seat.
    await tv.waitForFunction(() => readData("last-match", null)?.payload.empty?.length === 1);
    await tv.reload();
    await tv.evaluate(() => GamesBoardLoader.all());
    await tv.evaluate(() => resumeMatchSnapshot(readData("last-match", null)));
    await tv.waitForFunction(() => game === 4 && Number.isInteger(s.step) && playsAsBot(1) && !playsAsBot(0) && !playsAsBot(2));
    await tv.waitForFunction(() => roomNames().length === 3);
    // Someone on the sofa without a phone: picking the number of players keeps the computer out.
    await sit(ben, "Ben", 2);
    await tv.evaluate(() => intro(3));
    assert.match(await tv.locator(".setup-card").innerText(), /Seat 1 is empty, so the computer plays there/);
    await tv.getByRole("button", { name:"3 players" }).click();
    await tv.locator(".setup-start").click();
    await tv.waitForFunction(() => Number.isInteger(s.step));
    assert.deepEqual((await settled([])).computers, []);
    await tv.evaluate(() => { delete picked[3]; home(); });
    console.log("Gaps between the seats passed");

    // Leaving in the middle of a match: Ben watches on his own turn, comes back, and later moves to another seat.
    await sit(ben, "Ben", 1);
    await sit(cy, "Cy", 2);
    await start(3);
    await plays(ben, 1);
    assert.equal(await tv.evaluate(() => turn), 0);
    await ben.locator("#edit").click();
    await ben.evaluate(() => document.getElementById("watch").click()); // Only shown when every seat is taken.
    await tv.waitForFunction(() => isCovered(0) && !isCovered(1));
    await tv.waitForFunction(() => turn === 1); // The computer played on.
    await sit(ben, "Ben", 1);
    await tv.waitForFunction(() => !isCovered(0));
    await plays(ben, 1);
    await sit(ben, "Ben", 4);
    await tv.waitForFunction(() => isCovered(0));
    await sit(ben, "Ben", 1);
    await tv.waitForFunction(() => !isCovered(0));
    // Released by the host.
    await tv.evaluate(async () => hostRequest("release", JSON.stringify((await (await hostRequest("seats")).json()).find(p => p.name === "Ben"))));
    await tv.waitForFunction(() => isCovered(0));
    console.log("Leaving a seat in the middle of a match passed");
    }
    if (part !== "gaps") {
    await tv.evaluate(() => home());
    await sit(cy, "Cy", 3);
    await sit(ben, "Ben", 2);

    // A phone that is asleep when the match starts still has its place, and wakes up in it.
    const ana = await open(base, { width:390, height:844 }), asleep = () => tv.waitForFunction(() => !phoneNames.includes("Ana") && roomNames().includes("Ana"));
    await sit(ana, "Ana", 1);
    await ana.context().setOffline(true);
    await asleep();
    for (const game of [1, 2, 3, 4, 7]) {
      await start(game);
      const { teams, names } = await table();
      assert.deepEqual([teams, names], [3, ["Ana", "Ben", "Cy"]], "game " + game);
    }
    await ana.context().setOffline(false);
    await Promise.all([plays(ana, 1), plays(cy, 3)]);
    // Moved while asleep, then moved again: it still finds its seat, and may go back to an old one later.
    await tv.evaluate(() => home());
    await sit(ana, "Ana", 6);
    await ana.context().setOffline(true);
    await asleep();
    await start(1);
    assert.deepEqual((await table()).names, ["Ben", "Cy", "Ana"]);
    await tv.evaluate(() => home());
    await sit(ben, "Ben", 5);
    await start(1);
    assert.deepEqual((await table()).names, ["Cy", "Ana", "Ben"]);
    await ana.context().setOffline(false);
    await Promise.all([plays(ana, 2), plays(ben, 3)]);
    await sit(ana, "Ana", 6);
    console.log("Sleeping phones passed");

    // Released by mistake: the phone stays out until the host allows it back, or until a new match.
    const release = () => tv.evaluate(async () => hostRequest("release", JSON.stringify((await (await hostRequest("seats")).json()).find(p => p.name === "Ben"))));
    const stuck = ben.locator("#seats button", { hasText:"Released" }), panel = tv.locator("dialog.join"), sitting = () => tv.evaluate(async () => (await (await hostRequest("seats")).json()).some(p => p.name === "Ben"));
    await release();
    await stuck.waitFor();
    assert.ok(await stuck.isDisabled());
    await ben.reload();
    await stuck.waitFor();
    assert.equal(await sitting(), false);
    await tv.evaluate(() => joinRoom());
    await panel.getByText("Ben (released)").waitFor();
    await panel.getByRole("button", { name:"Allow back" }).click();
    await panel.getByText("Ben (released)").waitFor({ state:"detached" });
    await stuck.waitFor({ state:"detached" });
    assert.equal(await sitting(), false);
    await tv.evaluate(() => document.querySelector("dialog.join").close());
    await sit(ben, "Ben", 3);
    await release();
    await stuck.waitFor();
    await start(1);
    await stuck.waitFor({ state:"detached" });
    await sit(ben, "Ben", 3);
    console.log("Release and allow back passed");

    // Codewords: seats 1 and 3 are both on Team 1. The phones say so while choosing a seat, and the TV warns.
    const warning = tv.locator(".setup-card").getByText("Team 2 has no phone yet"), labels = () => ana.locator("#seats button").allInnerTexts();
    await tv.evaluate(() => home());
    await sit(cy, "Cy", 5);
    await sit(ana, "Ana", 1);
    await tv.evaluate(() => intro(0));
    await warning.waitFor();
    await ana.locator("#edit").click();
    await ana.locator("#seats").getByText("Team 2").first().waitFor();
    assert.deepEqual((await labels()).map(text => /Team \d/.exec(text)?.[0]), [...Array(6).fill(["Team 1","Team 2"]).flat()]);
    if (process.env.SHOTS) { await tv.screenshot({ path:process.env.SHOTS + "/tv.png" }); await ana.screenshot({ path:process.env.SHOTS + "/phone.png" }); }
    // One team together needs no labels and no warning.
    await tv.getByRole("button", { name:"Co-operative" }).click();
    await ana.locator("#seats").getByText("Team 2").first().waitFor({ state:"detached" });
    assert.equal(await warning.count(), 0);
    await tv.getByRole("button", { name:"Two teams" }).click();
    await warning.waitFor();
    // Starting is still possible, and the phones keep saying which team a seat is on.
    await start(0);
    await ana.locator("#seats").getByText("Team 2").first().waitFor();
    await sit(ana, "Ana", 2);
    await tv.evaluate(() => { home(); intro(0); });
    await warning.waitFor({ state:"detached" });
    // Three against one: dragged across on the TV, each phone plays for the column it was dropped in.
    await sit(cy, "Cy", 1);
    await sit(ben, "Ben", 3);
    await tv.evaluate(() => { home(); intro(0); });
    const column = n => tv.locator(".team-column").nth(n), card = name => tv.locator(".team-columns .place-card").filter({ hasText:name });
    await column(0).getByText("Ben").waitFor();
    const from = await card("Ben").boundingBox(), to = await column(1).locator("h3").boundingBox();
    await tv.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await tv.mouse.down();
    await tv.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps:6 });
    await tv.mouse.up();
    await column(1).getByText("Ben").waitFor();
    await card("Cy").press("Enter");
    await column(1).getByText("Cy").waitFor();
    assert.equal(await column(0).locator(".place-card").count(), 0);
    if (process.env.SHOTS) await tv.screenshot({ path:process.env.SHOTS + "/columns.png" });
    await tv.locator(".setup-start").click();
    await tv.waitForFunction(() => s.match?.board);
    const sides = await tv.evaluate(async () => Object.fromEntries((await (await hostRequest("seats")).json()).map(p => [p.name, p.seat % 2])));
    assert.deepEqual([sides.Ana, sides.Ben, sides.Cy], [0, 0, 0]);
    console.log("Codewords teams passed");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exit(1); });
