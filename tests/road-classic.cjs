// Run with node tests/road-classic.cjs. Chooses the Classic edition on the setup page, then checks the TV, a phone,
// the bank, insurance and share choices, good and bad cards, every kind of choice, and that a saved match keeps its edition.
const {spawn} = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path");
const {chromium} = require("./browser.cjs");
const shots = process.env.GAMESBOARD_CAPTURES;
const capture = (page, name) => shots ? page.screenshot({path:path.join(shots, name + ".png")}) : null;
const server = spawn("python", ["-u","-c",`import server
http = server.RoomServer(('127.0.0.1',0),server.Relay)
print(f'http://127.0.0.1:{http.server_port}{server.ROOM}tv#{server.HOST_KEY}')
http.serve_forever()`], {windowsHide:true});
server.stderr.pipe(process.stderr);

(async () => {
  let browser;
  const errors = [], crowded = [];
  // A phone's move has twice gone missing on a slow machine, so say what both screens showed and what was sent.
  const sent = [];
  const explain = (tv, phone) => async error => {
    console.error(await tv.evaluate(() => ({ phase:s.match.phase, step:s.step, cash:s.match.players[0].cash, loans:s.match.players[0].loans, holding:GamesBoardBeat.holding(s), covered:isCovered(0), open:companion.open(0) })),
      sent.slice(-4), (await phone.locator("body").innerText()).slice(0, 300));
    throw error;
  };
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim();
    browser = await chromium.launch({channel:"msedge", args:["--enable-unsafe-swiftshader"]});
    const tv = await browser.newPage({viewport:{width:1920,height:1080}});
    const phone = await browser.newPage({viewport:{width:390,height:844}});
    for (const page of [tv, phone]) {
      page.setDefaultTimeout(20000);
      page.on("pageerror", error => errors.push(error.message));
    }
    phone.on("response", reply => { if (reply.url().endsWith("/acts")) sent.push(reply.status() + " " + reply.request().postData()); });
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    await phone.goto(new URL("./", url).href);
    await phone.waitForFunction(() => document.querySelector("#connection").title === "Connected");
    await phone.locator("#name").fill("Ana");
    await phone.locator('[data-seat="1"]').last().click();
    await phone.locator("#join").click();
    await tv.waitForFunction(() => phoneNames[0] === "Ana");

    await phone.setViewportSize({ width:320, height:568 });
    await phone.locator("#pad .box small").first().waitFor();
    assert.equal(await phone.locator("#pad .box small").count(), 9);
    const wideGuides = await phone.evaluate(() => Object.keys(GamesBoardParty.rules).filter(title => {
      GamesBoardParty.howTo(title);
      const dialog = document.querySelector("dialog.how");
      const wide = dialog.scrollWidth > dialog.clientWidth;
      dialog.close();
      dialog.remove();
      return wide;
    }));
    assert.deepEqual(wideGuides, [], "every guide fits a small phone");
    await tv.evaluate(() => { localStorage.setItem("gamesboard:quiz-style", "wheel"); intro(1); });
    await phone.locator(".waiting").getByText("Final question").waitFor();
    await phone.locator("#rules").click();
    await phone.getByText(/A repeat colour never counts twice/).waitFor();
    assert.ok(await phone.locator("dialog.how").evaluate(el => el.scrollWidth <= el.clientWidth));
    await phone.getByRole("button", {name:"Got it"}).click();
    await phone.setViewportSize({ width:390, height:844 });
    await tv.evaluate(() => intro(3));
    await tv.waitForFunction(() => roadAhead?.done > 2);
    await tv.getByRole("button", {name:/^Classic/}).click();
    await tv.waitForFunction(() => roadAhead?.road === GamesBoardRoads.classic && roadAhead.done > 2);
    const gap = await tv.evaluate(() => { const cards = document.querySelector(".setup .yk-house"); return cards.nextElementSibling.getBoundingClientRect().top - cards.getBoundingClientRect().bottom; });
    assert.ok(gap >= 6, "the edition cards stand clear of the buttons below (" + gap + "px)");
    // Winning on points instead of cash is a switch.
    await tv.getByRole("button", {name:/Hearts, learning and skills/}).click();
    await tv.getByRole("button", {name:/Hearts, learning and skills.*On/}).waitFor();
    await phone.locator(".waiting").getByText("Retire happy").waitFor();
    await phone.locator("#rules").click();
    await phone.getByText(/Score the most points from money/).waitFor();
    await phone.getByRole("button", {name:"Got it"}).click();
    await capture(tv, "classic-setup");
    await tv.evaluate(() => { document.body.classList.add("reduced-motion"); start(2, true); });
    assert.deepEqual(await tv.evaluate(() => [s.match.edition, s.match.goal]), ["classic", "life"]);
    // Each way to go is a picture on both screens.
    for (const screen of [tv.locator(".rl-pic"), phone.locator(".road .life-card")]) {
      await screen.filter({hasText:"College"}).locator("svg").waitFor();
      assert.equal(await screen.count(), 2);
    }
    await capture(tv, "classic-start");
    await capture(phone, "classic-start-phone");
    await phone.locator(".road").getByRole("button", {name:/Career now/}).click();
    await tv.waitForFunction(() => s.match.phase === "career");
    await phone.locator(".road .life-card").filter({hasText:/£[\d,]+ every Pay Day/}).first().waitFor();
    await capture(phone, "classic-jobs");
    await phone.locator(".road .life-card").first().click();
    await tv.waitForFunction(() => s.match.phase === "spin" && s.match.players[0].career !== null).catch(explain(tv, phone));

    // Set out the middle of a match, with cash to spend.
    await tv.evaluate(() => {
      const m = structuredClone(s.match), R = GamesBoardRoad;
      Object.assign(m.players[0], {pos:R.laneStart.road3, cash:90000, house:2});
      m.players[0].loans = 2;
      m.decks.house.splice(m.decks.house.indexOf(2), 1);
      if (!R.valid(m, 2)) throw new Error("The prepared match is not valid");
      s = {match:m, step:9, randomState:5};
      life();
    });
    await tv.getByRole("button", {name:/Car.*£10,000/}).waitFor();
    await tv.getByRole("button", {name:/Car cover/}).click();
    await tv.getByRole("button", {name:/Buy cover/}).waitFor();
    assert.equal(await tv.evaluate(() => s.match.players[0].cash), 90000, "reading about cover is free");
    await tv.locator(".rl-action").getByRole("button", {name:"Back"}).click();
    const hidden = await tv.evaluate(() => { const panel = document.querySelector(".rl-action"); return panel.scrollHeight - panel.clientHeight; });
    assert.ok(hidden <= 2, "every purchase fits in the turn panel (" + hidden + "px hidden)");
    await tv.locator("canvas").waitFor();
    await tv.waitForFunction(() => { const c = document.querySelector("canvas"); return !("warming" in c.dataset) && getComputedStyle(c).opacity === "1"; }, null, {timeout:40000});
    await tv.waitForTimeout(600);
    await capture(tv, "classic-table");
    const own = phone.locator(".road");
    await own.locator(".shop > summary").filter({hasText:"£90,000 cash"}).click();
    await own.locator(".bank.owing").filter({hasText:"You owe £50,000"}).waitFor();
    await own.getByRole("button", {name:/Repay £25,000/}).click();
    await tv.waitForFunction(() => s.match.players[0].loans === 1 && s.match.players[0].cash === 65000).catch(explain(tv, phone));
    await own.locator(".bank.owing").filter({hasText:"You owe £25,000"}).waitFor();
    await own.getByRole("button", {name:/Borrow £20,000/}).click();
    await tv.waitForFunction(() => s.match.players[0].loans === 2 && s.match.players[0].cash === 85000);
    await own.getByRole("button", {name:/Car insurance/}).click();
    await tv.waitForFunction(() => s.match.players[0].cover.car);
    await own.getByRole("button", {name:/Home insurance/}).click();
    await tv.waitForFunction(() => s.match.players[0].cover.home);
    await own.locator("summary").filter({hasText:"Buy a share"}).click();
    await capture(phone, "classic-shares");
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await own.locator(".numbers").getByRole("button", {name:"7", exact:true}).click();
    await tv.waitForFunction(() => s.match.players[0].shares.includes(7));
    assert.equal(await tv.evaluate(() => s.match.players[0].cash), 5000);
    await own.getByRole("button", {name:"Spin the wheel"}).click();
    await tv.waitForFunction(from => s.match.players[0].pos > from, await tv.evaluate(() => GamesBoardRoad.laneStart.road3));
    await capture(phone, "classic-after");

    // The busiest screens still show every button and every team: a house to buy, the whole shop, and four full cards.
    const middle = await tv.evaluate(() => structuredClone(s.match));
    for (const [width, height, level] of [[1920,1080,"Automatic"], [1366,768,"Automatic"], [1366,768,"TV"]]) {
      await tv.setViewportSize({width, height});
      await tv.evaluate(level => GamesBoardQuality.choose(level), level);
      for (const scene of ["house", "shop", "lawsuit", "swap", "career", "wager", "night", "sell", "fork", "retire", "study", "game", "jobs", "good", "bad"]) {
        const cut = await tv.evaluate(scene => {
          const R = GamesBoardRoad, take = (deck, id) => m.decks[deck].splice(m.decks[deck].indexOf(id), 1)[0];
          teams = 4;
          const m = structuredClone(R.create(4));
          m.players.forEach((p, i) => {
            const job = [8,9,10,11][i];
            Object.assign(p, {started:true, choice:"career", pos:R.laneStart.road3 + i, cash:185000, loans:2, spouse:true, kids:4, shares:[i + 7], points:{hearts:20, learning:15, skills:22}, cover:{car:true, home:true},
              career:take(R.careers[job].degree ? "degree" : "plain", job), lucky:take("lucky", i + 1), degree:true, house:take("house", i), moments:[m.decks.moment.shift(), m.decks.moment.shift()]});
          });
          const me = m.players[0];
          m.goal = "life";
          m.phase = "spin";
          if (scene === "shop") Object.assign(me, {shares:[], cover:{car:false, home:false}});
          if (scene === "lawsuit") Object.assign(m, {phase:"lawsuit"}), me.pos = R.spaces.find(sp => sp.kind === "lawsuit").id;
          if (scene === "swap") Object.assign(m, {phase:"swap"}), me.pos = R.spaces.find(sp => sp.kind === "trade").id;
          if (scene === "house") {
            m.decks.house.push(me.house);
            Object.assign(me, {house:null, pos:R.spaces.find(sp => sp.kind === "house").id, cover:{car:true, home:false}});
            Object.assign(m, {phase:"house", offer:{kind:"house", cards:m.decks.house.splice(0, 2)}});
          }
          const at = kind => me.pos = R.spaces.find(sp => sp.kind === kind).id;
          if (scene === "career") Object.assign(m, {phase:"career", offer:{kind:"career", deck:"degree", cards:m.decks.degree.splice(0, 3), after:"end"}}), at("night");
          if (scene === "study") m.phase = scene, at("study");
          if (scene === "game") Object.assign(m, {phase:"game", game:{kind:"share", picks:[null, null, null, null]}});
          if (scene === "wager" || scene === "night") m.phase = scene, at(scene);
          if (scene === "sell") m.phase = "sell", at("retire");
          if (scene === "fork") m.phase = "road", at("fork");
          if (scene === "retire") m.phase = "retire", at("retire"), m.decks.house.push(me.house), me.house = null, me.cover.home = false;
          if (scene === "good" || scene === "bad") {
            const sp = R.spaces.find(sp => sp.kind === "action" && R.actions[sp.card].strand && R.cardResult(R.actions[sp.card]).good === (scene === "good"));
            me.pos = sp.id - 1;
          }
          if (!R.valid(m, 4)) return ["the prepared " + scene + " scene is not valid"];
          m.log = ["Team 2 spun 7", "Team 2 collected £28,000 on Pay Day", "Team 2 bought the lakeside lodge for £120,000"];
          s = {match:m, step:20, randomState:5};
          life();
          // Good and bad cards are drawn by driving one space.
          if (scene === "good" || scene === "bad") {
            const { floor } = Math;
            Math.floor = () => 0;
            try { companion.act(0, "go", [s.step, 0]); } finally { Math.floor = floor; }
          }
          if (scene === "jobs") [...document.querySelectorAll(".rl-camera button")].find(b => /All jobs/.test(b.textContent)).click();
          const out = [];
          // The pictures to choose from, and the list of jobs, stay between the side panels.
          const [from, to] = [".rl-left", ".rl-right"].map(side => document.querySelector(side).getBoundingClientRect());
          for (const item of document.querySelectorAll(".rl-pic, .rl-jobs, .rl-ask section")) {
            const box = item.getBoundingClientRect();
            if (box.top < 0 || box.bottom > innerHeight + 1 || box.left < from.right || box.right > to.left) out.push("picture " + item.textContent.trim().slice(0, 30));
          }
          const list = document.querySelector(".rl-jobs > div");
          if (list && list.scrollHeight > list.clientHeight + 1) out.push("the list of jobs is cut by " + (list.scrollHeight - list.clientHeight) + "px");
          if (scene === "jobs" && document.querySelectorAll(".rl-jobs article").length !== R.careers.length) out.push("a job is missing from the list");
          for (const panel of document.querySelectorAll(".rl-right .rl-panel, .rl-left .rl-panel")) {
            const edge = Math.min(innerHeight, panel.getBoundingClientRect().bottom) + 1;
            for (const item of panel.querySelectorAll("button, .rl-player, .rl-bank")) {
              const over = item.getBoundingClientRect().bottom - edge;
              if (over > 0) out.push(item.textContent.trim().slice(0, 30) + " by " + Math.round(over) + "px");
            }
          }
          return out;
        }, scene);
        await capture(tv, "classic-full-" + scene + "-" + height + "-" + level);
        // The phone shows the same choice, with nothing unfinished on it and nothing off the side.
        if (height === 1080) {
          const heading = {house:"Buy a house", shop:"Spin again!", lawsuit:"Who will you sue?", swap:"Swap jobs?", career:"Pick a career", wager:"Spin to win",
            night:"Retraining", study:"Family or night school?", game:"Share or grab", jobs:"", sell:"Sell your house", fork:"Fork in the road", retire:"Time to retire", good:"", bad:""}[scene];
          await phone.locator(".road h2").filter({hasText:heading || /./}).waitFor();
          if (scene === "good" || scene === "bad") {
            const card = phone.locator(".road .drawn." + scene);
            await card.waitFor();
            const [red, green] = (await card.evaluate(node => getComputedStyle(node).backgroundImage)).match(/\d+/g).map(Number);
            assert.equal(red > green, scene === "bad", "a bad card is red and a good one is green");
          }
          const text = await phone.locator(".road").innerText();
          assert.doesNotMatch(text, /\?\s\?|undefined|NaN|null/, scene);
          assert.match(text, /You owe £50,000/, scene);
          assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), scene + " fits the phone");
          if (shots) await phone.screenshot({path:path.join(shots, "classic-phone-" + scene + ".png"), fullPage:true});
        }
        if (scene === "lawsuit" || scene === "swap") {
          const label = scene === "lawsuit" ? "Random player" : "Random swap";
          const screen = height === 1080 ? phone : tv;
          await screen.getByText(label, {exact:screen === phone}).first().click();
          await tv.waitForFunction(phase => s.match.phase !== phase, scene);
        }
        if (cut.length) crowded.push(scene + " at " + height + " " + level + ": " + cut.join(", "));
      }
    }
    assert.deepEqual(crowded, []);
    await tv.evaluate(() => GamesBoardQuality.choose("Automatic"));
    await tv.setViewportSize({width:1920, height:1080});
    await tv.evaluate(m => { teams = 2; s = {match:m, step:30, randomState:5}; life(); }, middle);

    // A saved Classic match stays Classic, even after the other edition is chosen.
    const saved = await tv.evaluate(() => {
      const snap = matchSnapshot();
      localStorage.setItem("strategy:3edition", "scenic");
      intro(3);
      return {ok:validSave(snap), other:GamesBoardRoad.edition || "scenic", snap};
    });
    assert.deepEqual([saved.ok, saved.other], [true, "scenic"]);
    assert.ok(await tv.evaluate(() => coverArt(3) === GamesBoardBoxArt[3] && coverArt(3) !== GamesBoardBoxArt["3-classic"]), "each edition has its own cover");
    await tv.evaluate(snap => resumeMatchSnapshot(snap), saved.snap);
    assert.deepEqual(await tv.evaluate(() => [s.match.edition, GamesBoardRoad.edition]), ["classic", "classic"]);
    assert.deepEqual(errors, []);
    console.log("Classic edition: setup, phone choices, bank, insurance, share, every choice and resume passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
