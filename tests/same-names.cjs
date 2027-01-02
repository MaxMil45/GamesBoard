// Three phones on a real relay, two of them called Sam.
// Every screen, trade, news item, sleep/return, TV reload, rejoin, and old save
// must keep the two Sams distinct and keep each player's identity attached to their seat.
// Run with node tests/same-names.cjs. SHOTS=folder keeps pictures of the lobby, a trade, and long names.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("./browser.cjs");

const server = spawn("python", ["-u", "-c", `import server
server.ONLINE_SECONDS = 7
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
server.stderr.pipe(process.stderr);

(async () => {
  let browser;
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim();
    const base = new URL("./", url).href;
    const errors = [], phones = [];
    browser = await chromium.launch({ channel:"msedge" });
    const open = async (address, viewport) => {
      const page = await (await browser.newContext({ viewport, reducedMotion:"reduce" })).newPage();
      page.setDefaultTimeout(20000);
      page.on("pageerror", e => errors.push(e.stack));
      await page.goto(address);
      return page;
    };
    const shot = async (page, file) => {
      if (!process.env.SHOTS) return;
      fs.mkdirSync(process.env.SHOTS, { recursive:true });
      await page.screenshot({ path:process.env.SHOTS + "/" + file });
    };

    const tv = await open(url, { width:1280, height:720 });
    await tv.evaluate(() => { localStorage.setItem("gamesboard:quality", "Low"); return GamesBoardLoader.all(); });

    // Join three phones: Sam (badge 0), Sam (badge 1), Jo (badge 2).
    const sit = async (page, name, badge, seat) => {
      if (await page.locator("#profile").isHidden()) await page.locator("#edit").click();
      await page.locator("#name").fill(name);
      await page.locator("#badges button").nth(badge).click();
      if (seat) await page.locator(`#seats [data-seat="${seat}"]:enabled`).click();
      await page.locator("#join").click();
    };
    for (const [i, [name, badge]] of [["Sam", 0], ["Sam", 1], ["Jo", 2]].entries()) {
      const page = await open(base, { width:390, height:844 });
      await sit(page, name, badge, i + 1);
      await tv.waitForFunction(count => roomNames().filter(Boolean).length >= count, i + 1);
      phones.push(page);
    }

    // 1. Lobby & phone headers show distinct names ("Sam", "Sam (2)", "Jo").
    await tv.waitForFunction(() => JSON.stringify(roomNames().slice(0, 3)) === JSON.stringify(["Sam", "Sam (2)", "Jo"]));
    assert.deepEqual(await tv.evaluate(() => roomNames().slice(0, 3)), ["Sam", "Sam (2)", "Jo"]);
    await tv.locator(".lobby-seats").getByText("Sam (2)").waitFor();
    await phones[0].locator("#identity", { hasText:/^Sam$/ }).waitFor();
    await phones[1].locator("#identity", { hasText:/^Sam \(2\)$/ }).waitFor();
    await phones[2].locator("#identity", { hasText:/^Jo$/ }).waitFor();
    await shot(tv, "lobby-tv.png");
    await shot(phones[1], "lobby-sam2.png");

    // Seat picker on phone shows distinct names for other seats.
    await phones[2].locator("#edit").click();
    await phones[2].locator("#seats [data-seat='2']", { hasText:"Sam (2)" }).waitFor();
    await phones[2].locator("#join").click();

    // Players dialog on TV shows distinct names.
    await tv.evaluate(() => joinRoom());
    await tv.locator("dialog.join").getByText("T2 · Sam (2)").waitFor();
    await tv.evaluate(() => document.querySelector("dialog.join").close());

    // Helper: start a match and configure board state deterministically.
    const play = async (game, count, ready = "") => {
      await tv.evaluate(([game, count]) => { intro(game); start(count); }, [game, count]);
      await tv.waitForFunction(() => Number.isInteger(s.step) && companion?.session === s);
      if (ready) {
        await tv.evaluate(ready => { new Function("g", "s", ready)(s.match, s); resumeMatchSnapshot(matchSnapshot()); }, ready);
        await tv.waitForFunction(() => companion?.session === s);
      }
      await tv.evaluate(() => broadcast());
      const step = await tv.evaluate(() => s.step);
      for (const p of phones) await p.waitForFunction(expected => !document.querySelector("#play").hidden && document.querySelector("#whose") && !document.querySelector("#whose").hidden, step);
    };
    const settle = async () => {
      await tv.waitForFunction(() => {
        if (GamesBoardBeat.holding(s)) document.querySelector(".beat-carry, .beat button:last-child")?.click();
        return !GamesBoardBeat.holding(s) && companion.view(0).step === s.step || !GamesBoardBeat.holding(s);
      }, null, { timeout:20000 }).catch(() => {});
      await tv.evaluate(() => broadcast());
    };
    const has = (i, text) => phones[i].locator("main").getByText(text).first().waitFor().catch(() => {
      throw new Error("Seat " + (i + 1) + " should show " + text);
    });
    const lacks = async (i, pattern) => assert.doesNotMatch(await phones[i].locator("main").innerText(), pattern, "Seat " + (i + 1));

    // Setup team columns show both Sams distinctly.
    await tv.evaluate(() => intro(2));
    await tv.locator(".setup .place-card").filter({ hasText:"Sam (2)" }).waitFor();

    // 2. Oligopoly: trade between Sam and Sam (2) is unambiguous and goes by seat.
    await play(2, 3, 'g.current = 0; g.phase = "roll"; g.deeds[1].owner = 0; g.deeds[3].owner = 1; g.deeds[6].owner = 2;');
    await has(0, "Sam (2)");
    await has(1, /\bSam\b/);
    // Sam sends a trade offer specifically to Sam (2).
    await phones[0].getByRole("button", { name:/Trade with .*Sam \(2\)/ }).click();
    await phones[0].locator("#deal h2", { hasText:/Trade with .*Sam \(2\)/ }).waitFor();
    await phones[0].locator("#deal .pick button").first().click();
    await shot(phones[0], "trade-compose.png");
    await phones[0].getByRole("button", { name:"Send offer" }).click();
    await tv.waitForFunction(() => s.match.offer && s.match.offer.to === 1);
    await phones[1].locator("#deal h2", { hasText:/Sam offers a deal/ }).waitFor();
    await shot(phones[1], "trade-offer.png");
    await phones[1].getByRole("button", { name:"Accept" }).click();
    await tv.waitForFunction(() => !s.match.offer && s.match.deeds[3].owner === 0);
    await settle();
    await tv.waitForFunction(() => /Sam \(2\) accepted the trade/.test(companion.view(0).news) && /Sam \(2\) accepted the trade/.test(companion.view(1).news) && !/accepted the trade/.test(companion.view(2).news));

    // 3. Oligopoly rent news reaches ONLY the right Sam.
    await play(2, 3, 'g.current = 2; g.phase = "roll"; g.players[2].pos = 0; g.deeds[1].owner = g.deeds[3].owner = 1;');
    await tv.evaluate(() => {
      for (let x = 1; ; x++) {
        const trial = { randomState:x }, roll = () => Math.floor(nextGameRandom(trial) * 6);
        if (roll() === 0 && roll() === 1) { s.randomState = x; break; }
      }
    });
    await phones[2].getByRole("button", { name:/^Roll/i }).first().click();
    await tv.waitForFunction(() => s.match.log.some(line => /rent/.test(line)));
    await settle();
    await has(1, /Jo: Paid £\d+ rent to .*Sam \(2\)/);
    await lacks(0, /rent to/);

    // 4. Whose moment & beat news: Sam (2)'s beat never lights up plain Sam's phone.
    await play(3, 3, 'g.current = 1;');
    await phones[0].locator("#whose").filter({ hasText:/Not your turn/ }).filter({ hasText:"Sam (2)" }).waitFor();
    await phones[1].locator("#whose").filter({ hasText:/Your turn/ }).waitFor();
    await phones[2].locator("#whose").filter({ hasText:/Not your turn/ }).filter({ hasText:"Sam (2)" }).waitFor();
    await tv.evaluate(() => {
      localStorage.setItem("gamesboard:pace", "0");
      GamesBoardBeat.play({ session:s, size:"big", who:player(1), lines:[player(1) + " bought a house."], next:player(1) + ", spin the wheel!", done() {} });
      broadcast();
    });
    await phones[1].locator("#beat", { hasText:"About you" }).waitFor();
    await phones[1].locator("#beat", { hasText:"You! Spin the wheel!" }).waitFor();
    await phones[0].locator("#beat").waitFor({ state:"hidden" });
    await phones[2].locator("#beat").waitFor({ state:"hidden" });
    await tv.evaluate(() => GamesBoardBeat.stop());

    // 5. Sleeping Sam keeps their seat, badge and number; Sam (2) does NOT become plain Sam.
    const sam0BadgeBefore = await tv.evaluate(() => player(0));
    await phones[0].context().setOffline(true);
    await tv.waitForFunction(() => !phoneNames[0] && roomNames()[0] === "Sam" && roomNames()[1] === "Sam (2)");
    // Badge stays tied to seat 0 (🦊), NOT overwritten by Sam (2)'s badge (🐼).
    assert.equal(await tv.evaluate(() => player(0)), sam0BadgeBefore);
    assert.match(await tv.evaluate(() => player(1)), /Sam \(2\)/);
    assert.match(await phones[1].locator("#identity").innerText(), /^Sam \(2\)$/);
    // A phone choosing a seat still sees that the sleeping one is away.
    await phones[2].locator("#edit").click();
    await phones[2].locator("#seats [data-seat='1'] small", { hasText:/^Away$/ }).waitFor();
    await phones[2].locator("#seats [data-seat='2'] small", { hasText:/^Sam \(2\)$/ }).waitFor();
    await phones[2].locator("#join").click();
    // One failed check of who holds the seats must not lose the sleeping player's name.
    assert.deepEqual(await tv.evaluate(() => { seatsChanged(lobbyPlayers); return roomNames().slice(0, 3); }), ["Sam", "Sam (2)", "Jo"]);
    await phones[0].context().setOffline(false);
    await tv.waitForFunction(() => phoneNames[0] === "Sam" && phoneNames[1] === "Sam (2)");

    // 6. TV reload mid-match preserves shown names.
    await play(2, 3, 'g.current = 1; g.phase = "roll";');
    await tv.waitForFunction(() => readData("last-match", null)?.game === 2);
    await tv.reload();
    await tv.evaluate(() => GamesBoardLoader.all());
    await tv.evaluate(() => resumeMatchSnapshot(readData("last-match", null)));
    await tv.waitForFunction(() => game === 2 && Number.isInteger(s.step) && player(0).includes("Sam") && player(1).includes("Sam (2)"));
    assert.ok(!await tv.evaluate(() => player(0).includes("Sam (2)")));

    // Opening a match from the setup page must not draw that page again halfway through.
    assert.deepEqual(await tv.evaluate(() => {
      const snap = matchSnapshot(), draw = intro;
      let drawn = 0;
      intro(2);
      seatsChanged(lobbyPlayers, lastSeatEntries); // As the setup page does every second.
      intro = i => { drawn++; return draw(i); };
      try { resumeMatchSnapshot(snap); } finally { intro = draw; }
      return [drawn, game, Number.isInteger(s.step), player(1).includes("Sam (2)")];
    }), [0, 2, true, true]);

    // A phone heard in its old seat and its new one is one person, not "Sam" and "Sam (2)".
    assert.deepEqual(await tv.evaluate(() => {
      const players = lobbyPlayers, seats = lastSeatEntries, view = s;
      s = {};
      seatsChanged({ 1:{ name:"Ana", badge:0 }, 2:{ name:"Ben", badge:1 } }, [{ seat:2, name:"Ben", claim:"b", order:1 }, { seat:6, name:"Ana", claim:"a", order:2 }]);
      const names = roomNames();
      s = view;
      seatsChanged(players, seats);
      return Array.from(names, name => name || "");
    }), ["", "Ben", "", "", "", "Ana"]);

    // 7. Rejoin keeps raw saved name on phone (never "Sam (2) (2)").
    await phones[1].reload();
    await phones[1].locator("#identity", { hasText:/^Sam \(2\)$/ }).waitFor();
    await phones[1].locator("#edit").click();
    assert.equal(await phones[1].locator("#name").inputValue(), "Sam");
    assert.equal(await phones[1].evaluate(() => localStorage.getItem("gamesboard-name")), "Sam");
    await phones[1].locator("#join").click();
    await tv.waitForFunction(() => phoneNames[1] === "Sam (2)");

    // 8. Old save (Codewords without s.seatLabels, giver saved with raw name "Sam" in seat 1) opens and keeps role.
    await play(0, 2);
    await tv.evaluate(() => {
      const snap = JSON.parse(JSON.stringify(matchSnapshot()));
      delete snap.payload.seatLabels;
      snap.payload.givers = { 1: { seat: 1, name: "Sam" } };
      resumeMatchSnapshot(snap);
    });
    await tv.waitForFunction(() => companion?.session === s && companion.view(1).giver === "me");
    assert.equal(await tv.evaluate(() => companion.view(0).rivalGiver.includes("Sam (2)")), true);
    assert.equal(await tv.evaluate(() => companion.view(1).giver), "me");
    // A newcomer in that seat reads that Sam has left, not that they have left themselves.
    const newcomer = await tv.evaluate(() => {
      seatsChanged({ ...lobbyPlayers, 2:{ ...lobbyPlayers[2], name:"Max" } }, lastSeatEntries.map(x => x.seat === 2 ? { ...x, name:"Max", claim:"newcomer", order:99 } : x));
      const { giver, away } = companion.view(1);
      return { giver, away, name:phoneNames[1] };
    });
    assert.equal(newcomer.name, "Max");
    assert.equal(newcomer.giver, "");
    assert.match(newcomer.away, /^Sam/);
    await tv.waitForFunction(() => phoneNames[1]?.startsWith("Sam"));
    // A name made only of emoji takes two places a letter, and its match must still open again.
    assert.equal(await tv.evaluate(() => {
      const snap = JSON.parse(JSON.stringify(matchSnapshot())), name = GamesBoardParty.seatName("🦊".repeat(20));
      snap.payload.seatLabels = [{ key:name, name }, null, null];
      return validSave(snap);
    }), true);

    // 8b. Mafia cast and results keep both Sams distinct, and award celebration targets only the winner.
    await play(8, 5);
    assert.ok(await tv.evaluate(() => [0, 1, 2].map(i => player(i)).every(Boolean)));
    assert.match(await tv.evaluate(() => player(1)), /Sam \(2\)/);
    await tv.evaluate(() => {
      GamesBoardParty.resetNight();
      GamesBoardParty.tally(["Sam (2)"], ["Sam", "Sam (2)", "Jo"], { game: 2, title: "Oligopoly" });
      showAwards();
    });
    await phones[1].locator("main > h2", { hasText:"You got an award!" }).waitFor();
    await phones[0].waitForFunction(() => document.querySelector("main > h2").textContent === "Tonight’s Awards");

    // 8c. Same badge chosen by both Sams: rent news and beat still target ONLY the right Sam.
    await sit(phones[1], "Sam", 0, 2);
    await tv.waitForFunction(() => player(0) === player(1).replace(" (2)", ""));
    await play(2, 3, 'g.current = 2; g.phase = "roll"; g.players[2].pos = 0; g.deeds[1].owner = g.deeds[3].owner = 1;');
    await tv.evaluate(() => {
      for (let x = 1; ; x++) {
        const trial = { randomState:x }, roll = () => Math.floor(nextGameRandom(trial) * 6);
        if (roll() === 0 && roll() === 1) { s.randomState = x; break; }
      }
    });
    await phones[2].getByRole("button", { name:/^Roll/i }).first().click();
    await tv.waitForFunction(() => s.match.log.some(line => /rent/.test(line)));
    await settle();
    await has(1, /Jo: Paid £\d+ rent to .*Sam \(2\)/);
    await lacks(0, /rent to/);

    // 8d. Higher seat joined first keeps plain "Sam"; lower seat joined later gets "Sam (2)".
    await tv.evaluate(async () => {
      for (const p of await (await hostRequest("seats")).json()) {
        await hostRequest("release", JSON.stringify(p));
      }
      await hostRequest("allow", "{}");
      home();
    });
    await tv.waitForFunction(() => roomNames().filter(Boolean).length === 0);
    await sit(phones[1], "Sam", 1, 2);
    await tv.waitForFunction(() => roomNames()[1] === "Sam");
    await sit(phones[0], "Sam", 0, 1);
    await tv.waitForFunction(() => roomNames()[0] === "Sam (2)" && roomNames()[1] === "Sam");
    // Put them back in seats 1, 2, 3 for the final checks.
    await tv.evaluate(async () => {
      for (const p of await (await hostRequest("seats")).json()) {
        await hostRequest("release", JSON.stringify(p));
      }
      await hostRequest("allow", "{}");
      home();
    });
    await tv.waitForFunction(() => roomNames().filter(Boolean).length === 0);
    await sit(phones[0], "Sam", 0, 1);
    await tv.waitForFunction(() => roomNames()[0] === "Sam");
    await sit(phones[1], "Sam", 1, 2);
    await tv.waitForFunction(() => roomNames()[1] === "Sam (2)");

    // 9. Literal "Sam (2)" typed by Jo: all three shown names still differ!
    await sit(phones[2], "Sam (2)", 2, 3);
    await tv.evaluate(() => home());
    await tv.waitForFunction(() => new Set(roomNames().slice(0, 3)).size === 3);
    const three = await tv.evaluate(() => roomNames().slice(0, 3));
    assert.equal(three[0], "Sam");
    assert.equal(three[1], "Sam (2)");
    assert.notEqual(three[2], "Sam");
    assert.notEqual(three[2], "Sam (2)");

    // 10. Longest names (16 chars) with duplicate keep "(2)" and fit on TV and phone.
    const longName = "AlexandriaSmithX";
    await sit(phones[0], longName, 0, 1);
    await tv.waitForFunction(expected => roomNames()[0] === expected, longName);
    await sit(phones[1], longName, 1, 2);
    await tv.waitForFunction(() => roomNames()[1]?.endsWith(" (2)"));
    await sit(phones[2], "alexandriasmithx", 2, 3);
    await tv.waitForFunction(() => roomNames()[2]?.endsWith(" (3)"));
    const longs = await tv.evaluate(() => roomNames().slice(0, 3));
    assert.equal(longs[0], "AlexandriaSmithX");
    assert.equal(longs[1], "AlexandriaSm (2)");
    assert.equal(longs[2], "alexandriasm (3)");
    assert.ok(longs.every(n => n.length <= 16));
    await tv.locator(".lobby-seats").getByText(longs[1]).waitFor();
    await phones[1].locator("#identity", { hasText:longs[1] }).waitFor();
    await shot(tv, "long-tv.png");
    await shot(phones[1], "long-phone.png");

    // Verify no horizontal overflow on TV or phone with long duplicate names.
    const tvOverflow = await tv.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    const phoneOverflow = await phones[1].evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(tvOverflow, false, "TV must not overflow horizontally with long names");
    assert.equal(phoneOverflow, false, "Phone must not overflow horizontally with long names");

    assert.deepEqual(errors, []);
    console.log("Same names passed everywhere");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
