// Run with node tests/quiz-show.cjs. Plays a whole quiz show with two phones and one player at the TV.
// Set SHOTS to a folder to keep a picture of every kind of screen.
const { spawn } = require("node:child_process");
const { chromium } = require("./browser.cjs");
const assert = require("node:assert/strict");

(async () => {
  const shots = process.env.SHOTS, errors = [], seen = new Set();
  const server = spawn("python", ["-u", "-c", `import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], { windowsHide:true });
  const browser = await chromium.launch({ channel:"msedge" });
  try {
    const url = (await new Promise(resolve => server.stdout.once("data", resolve))).toString().trim();
    const tv = await browser.newPage({ viewport:{ width:1920, height:1080 } });
    tv.on("pageerror", e => errors.push("TV: " + e.message));
    await tv.addInitScript(() => localStorage.setItem("gamesboard:quality", "TV"));
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    const phones = [];
    for (const [i, name] of ["Rosa", "Christopher"].entries()) {
      const p = await browser.newPage({ viewport:{ width:390, height:844 }, hasTouch:true });
      p.on("pageerror", e => errors.push(name + ": " + e.message));
      await p.goto(new URL("./", url).href);
      await p.waitForFunction(() => document.querySelector("#connection").title === "Connected");
      await p.locator(`#seats [data-seat="${i + 1}"]`).click();
      await p.locator("#name").fill(name);
      await p.locator("#join").click();
      phones.push(p);
    }
    await tv.waitForFunction(() => phoneNames[0] && phoneNames[1]);
    await tv.evaluate(() => {
      localStorage.setItem("gamesboard:quiz-long", "yes");
      intro(1);
      start(3);
      document.querySelectorAll(".callout").forEach(x => x.remove());
    });
    const fits = async (page, what) => {
      const bad = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll(".tq button,.tq h2,.qs-pod,.qs-tally,.qs-how li,.qs-block,.qs-result,.quiz button,.quiz h2,.quiz p"))
          if (el.scrollWidth > el.clientWidth + 2 || el.closest(".tq") && el.tagName !== "H2" && el.scrollHeight > el.clientHeight + 6) out.push(el.className + ": " + el.textContent.slice(0, 50));
        const tq = document.querySelector(".tq");
        if (tq && tq.getBoundingClientRect().bottom > innerHeight + 1) out.push("runs off the bottom");
        for (const pod of document.querySelectorAll(".qs-pod"))
          if (pod.getBoundingClientRect().bottom > innerHeight + 1) out.push("pod off the bottom: " + pod.textContent.trim().slice(0, 30));
        if (document.documentElement.scrollWidth > innerWidth + 1) out.push("wider than the screen");
        return out;
      });
      assert.deepEqual(bad, [], what);
    };
    const picture = async tag => {
      if (seen.has(tag)) return;
      seen.add(tag);
      await tv.waitForTimeout(1900);
      if (shots) {
        await tv.screenshot({ path:`${shots}/${tag}-tv.png` });
        await phones[0].screenshot({ path:`${shots}/${tag}-phone.png` });
        await phones[1].screenshot({ path:`${shots}/${tag}-phone2.png` });
      }
      if (/^quick-(zoom|flag|emoji)-reveal$/.test(tag) && !seen.has("docs") && seen.add("docs")) await tv.screenshot({ path:"docs/screens/trivial-chase.png" });
      await fits(tv, tag + " on the TV");
      for (const p of phones) await fits(p, tag + " on a phone");
    };
    const state = () => tv.evaluate(() => ({ step:s.step, phase:s.match.phase, type:s.match.plan[s.match.round], a:s.match.ask, chooser:s.match.chooser, still:s.match.final?.still, ready:s.match.ready }));
    const synced = p => tv.evaluate(() => s.step).then(step => p.waitForFunction(step => +document.querySelector(".quiz")?.dataset.step === step, step, { timeout:10000 }));
    const styles = new Set();
    let turns = 0, swings = 0, staked = 0, hidden = 0, stolen = false, chosen = false;
    for (;;) {
      assert.ok(++turns < 220, "the show ends");
      const now = await state();
      if (now.phase === "over") break;
      await Promise.all(phones.map(synced));
      // A match saved at any moment can be picked up again.
      assert.ok(await tv.evaluate(() => validSave(matchSnapshot())), "saves at " + now.phase + " " + now.type);
      const style = now.a?.style, tag = now.type + "-" + (now.phase === "stake" ? (now.a.bet ? "bet" : "tricks") : (style ? style + "-" : "") + now.phase);
      if (style) styles.add(style);
      // The camera swings to a new topic first. Nobody sees the question early and the clock waits.
      if (now.phase === "play" && await tv.locator(".qs-coming").count()) {
        if (!swings++) {
          const soon = await phones[0].evaluate(() => document.querySelector(".quiz").innerText);
          assert.match(soon, /Look at the TV/);
          assert.equal(soon.includes(now.a.prompt), false, "the question stays hidden");
          assert.equal(await tv.locator(".tq:not(.qs-gone)").innerText().then(t => t.includes(now.a.prompt)), false);
          assert.ok(await tv.evaluate(() => validSave(matchSnapshot())), "saves in mid swing");
        }
        if (shots && swings < 4) for (const n of [1, 2, 3]) { await tv.screenshot({ path:`${shots}/swing-${swings}-${n}.png` }); await tv.waitForTimeout(150); }
        await tv.locator(".qs-play").waitFor();
        const left = await tv.evaluate(() => s.remainingMs / GamesBoardShow.seconds(s.match) / 1000);
        assert.ok(left > .9, "the clock waited: " + left);
      }
      if (now.phase === "choose") {
        await picture(tag + (now.chooser === 2 ? "-tv" : now.chooser === 0 ? "" : "-other"));
        const at = now.chooser < 2 ? phones[now.chooser].locator(".quiz .choose button").first() : tv.locator(".qs-tiles.choose button").first();
        await at.click();
        await tv.waitForFunction(step => s.step !== step, now.step);
        if (now.type === "steal") stolen = true; else chosen = true;
        continue;
      }
      if (now.phase === "stake") {
        // The topic is out, but not the question. Phones choose in secret, then the player at the TV.
        for (const p of [...phones, tv]) assert.equal(await p.evaluate(() => document.querySelector(".quiz,.tq:not(.qs-gone)").innerText).then(t => t.includes(now.a.prompt)), false, "the question stays hidden");
        if (!now.a.bet && await tv.evaluate(() => !phoneNames[2] && s.match.ask.stake[0] !== null && s.match.ask.stake[1] !== null && s.match.players[2].tricks?.includes(2)))
          assert.match(await tv.locator(".qs-stake").nth(2).innerText(), now.a.options.length < 4 ? /Only for 4 answers/ : /Needs a phone/);
        await picture(tag);
        for (const i of [0, 1]) {
          const offers = phones[i].locator(".quiz .stakes button");
          if (await offers.count()) await (i || !now.a.bet ? offers.nth(1) : offers.last()).tap();
        }
        await tv.waitForFunction(() => s.match.phase !== "stake" || s.match.ask.stake[0] !== null && s.match.ask.stake[1] !== null);
        if (await tv.evaluate(() => s.match.phase === "stake")) {
          if (!now.a.bet && await tv.evaluate(() => s.match.players[2].tricks?.includes(2)))
            assert.match(await tv.locator(".qs-stake").nth(2).innerText(), now.a.options.length < 4 ? /Only for 4 answers/ : /Needs a phone/);
          await tv.locator(".qs-stake:enabled").nth(1).click();
        }
        await tv.waitForFunction(step => s.step !== step, now.step);
        staked++;
        continue;
      }
      if (now.phase !== "play") {
        // Between rounds the scores come first.
        if (now.phase === "intro" && await tv.locator(".qs-standings").count()) {
          await picture("standings");
          if (await tv.locator(".qs-standings").count()) await tv.locator(".tq .primary").click();
          await tv.locator(".qs-intro").waitFor();
        }
        if (now.phase === "reveal" && now.a.won.length && !seen.has("gem-won")) {
          seen.add("gem-won");
          await tv.waitForTimeout(1900);
          if (shots) await tv.screenshot({ path:`${shots}/gem-won-tv.png` });
        }
        await picture(tag);
        await tv.locator(".tq .primary").click();
        await tv.waitForFunction(step => s.step !== step, now.step);
        continue;
      }
      if (now.type === "quick" || now.type === "steal" || now.type === "topic")
        for (const p of phones) assert.equal(await p.evaluate(() => /"answer"|"pace"/.test(JSON.stringify(quizPhone))), false);
      // One by One keeps the answers that are still to come from the phones too, including which ones Fifty-Fifty cuts.
      if (style === "drip") for (const p of phones) {
        const [waits, cutWaits, text] = await p.evaluate(() => [document.querySelectorAll(".quiz .tile.wait").length, document.querySelectorAll(".quiz .tile.wait.cut").length, document.querySelector(".quiz .tiles").innerText]);
        if (waits) hidden++;
        assert.equal(cutWaits, 0, "hidden answers must not show as cut");
        assert.equal(text.includes(now.a.options[3]), !waits, "the last answer comes last");
      }
      await picture(tag);
      // Rosa mostly knows it, Christopher sometimes, and the one at the TV rarely.
      const right = now.a.answer, good = now.a.good?.flatMap((x, i) => x ? [i] : []);
      const want = i => now.type === "grab" ? good[i] : now.type === "close" ? now.a.place.indexOf(i) : i === 0 || (i === 1 && turns % 3) ? right : now.a.options.findIndex((_, n) => n !== right && !now.a.cut?.includes(n));
      const live = i => now.type !== "final" || now.still.includes(i);
      for (const i of [0, 1]) if (live(i)) await phones[i].locator(".quiz .tile").nth(want(i)).tap();
      await tv.waitForFunction(ids => s.match.phase !== "play" || ids.every(i => s.match.ask.picks[i] !== null || Object.values(s.match.ask.took).includes(i)), [0, 1]);
      if (live(2)) await tv.locator(".tq .tc-controls button:not(.primary)").nth(want(2)).click();
      if (now.type === "grab") {
        await picture("grab-some");
        for (const tile of good.slice(3)) await phones[0].locator(".quiz .tile").nth(tile).tap();
      }
      await tv.waitForFunction(() => s.match.phase === "reveal");
    }
    assert.ok(stolen && chosen, "the long show has every round");
    assert.ok(swings > 5, "the camera swung " + swings + " times");
    assert.ok(staked > 4 && hidden && styles.size > 4, [staked, hidden, ...styles].join());
    await tv.waitForFunction(() => s.completed === true);
    if (shots) { await tv.waitForTimeout(1500); await tv.screenshot({ path:`${shots}/over-tv.png` }); await phones[0].screenshot({ path:`${shots}/over-phone.png` }); }
    assert.equal(await tv.evaluate(() => s.match.winner), 0);
    assert.ok(await tv.evaluate(() => s.match.players[0].gems.length >= 5));
    assert.deepEqual(errors, []);
    console.log("A whole quiz show passed in " + turns + " steps");
  } catch (e) {
    if (errors.length) console.error(errors);
    throw e;
  } finally {
    await browser.close();
    server.kill();
  }
})().catch(e => { console.error(e); process.exit(1); });
