// Run with node tests/round-games.cjs. Plays each little round game of The Road of Life with one team on a phone,
// one on the TV and one computer, then checks the prizes, and that a silent phone does not hold up the match.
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
  const errors = [];
  try {
    const url = (await new Promise(done => server.stdout.once("data", done))).toString().trim();
    browser = await chromium.launch({channel:"msedge", args:["--enable-unsafe-swiftshader"]});
    const tv = await browser.newPage({viewport:{width:1366,height:768}});
    const phone = await browser.newPage({viewport:{width:390,height:844}});
    for (const page of [tv, phone]) {
      page.setDefaultTimeout(20000);
      page.on("pageerror", error => errors.push(error.message));
    }
    await tv.goto(url);
    await tv.evaluate(() => GamesBoardLoader.all());
    await phone.goto(new URL("./", url).href);
    await phone.waitForFunction(() => document.querySelector("#connection").title === "Connected");
    await phone.locator("#name").fill("Ana");
    await phone.locator('[data-seat="1"]').last().click();
    await phone.locator("#join").click();
    await tv.waitForFunction(() => phoneNames[0] === "Ana");
    await tv.evaluate(() => {
      localStorage.setItem("gamesboard:pace", "off");
      localStorage.setItem("strategy:3edition", "scenic");
      document.body.classList.add("reduced-motion");
      intro(3);
    });
    await tv.getByRole("button", {name:"Round games · On"}).waitFor();
    await tv.evaluate(() => start(2, false));
    assert.equal(await tv.evaluate(() => s.match.games), true);

    const own = phone.locator(".road"), ask = tv.locator(".rl-ask");
    let step = 50;
    const play = async kind => {
      step += 10;
      await tv.evaluate(([kind, step]) => {
        const m = structuredClone(GamesBoardRoad.create(2, {}, "rich", true));
        m.players.forEach(p => Object.assign(p, {started:true, choice:"career", cash:1000}));
        Object.assign(m, {phase:"game", round:3, game:{kind, picks:[null, null]}});
        if (!GamesBoardRoad.valid(m, 2)) throw new Error("The prepared " + kind + " game is not valid");
        s = {match:m, step, randomState:5};
        life();
      }, [kind, step]);
      await ask.waitFor();
      await own.locator("h2").filter({hasText:await tv.evaluate(kind => GamesBoardRoad.roundGames[kind].name, kind)}).waitFor();
    };
    const cash = async () => { await tv.waitForFunction(() => s.match.phase === "spin"); return tv.evaluate(() => s.match.players.map(p => p.cash - 1000)); };

    await play("guess");
    await capture(tv, "round-guess");
    await own.getByRole("button", {name:"5", exact:true}).click();
    await own.locator(".big-answer").filter({hasText:"You guessed 5"}).waitFor();
    await ask.locator(".rl-in").filter({hasText:"Ana"}).waitFor();
    await ask.getByRole("button", {name:"5", exact:true}).click();
    assert.deepEqual(await cash(), [5000, 5000], "the same guess shares the win");

    await play("share");
    await own.getByRole("button", {name:/Share/}).click();
    await ask.getByRole("button", {name:/Grab/}).click();
    assert.deepEqual(await cash(), [0, 10000], "one grabber takes it all");

    await play("park");
    await capture(phone, "round-phone-park");
    await own.getByRole("button", {name:/Space 1/}).click();
    await ask.getByRole("button", {name:/Space 2/}).click();
    assert.deepEqual(await cash(), [8000, 6000], "two cars in two spaces are both paid");

    // Both play the tapping race at the same time. One finishing must not disturb the other.
    await play("taps");
    await own.getByRole("button", {name:"Start"}).click();
    await ask.getByRole("button", {name:"Start"}).click();
    // All at once: the race lasts five seconds, which a slow machine can spend on a single click.
    await own.locator(".big").evaluate(horn => { for (let i = 0; i < 6; i++) horn.click(); });
    await ask.locator(".rl-horn").evaluate(() => { for (let i = 0; i < 2; i++) document.querySelector(".rl-horn").click(); });
    await capture(phone, "round-phone-taps");
    await capture(tv, "round-taps");
    assert.deepEqual(await cash(), [5000, 0], "most honks wins");
    assert.match(await tv.evaluate(() => s.match.log.at(-1)), /^Horn race: Team 1 won £5,000$/);

    await play("light");
    await ask.getByRole("button", {name:"Start"}).click();
    await ask.locator(".rl-light").click();
    await own.getByRole("button", {name:"Start"}).click();
    await own.locator(".big.go").click();
    assert.deepEqual(await cash(), [5000, 0], "pressing before green is out");

    // A phone that says nothing can be skipped.
    await play("park");
    await ask.getByRole("button", {name:/Space 1/}).click();
    await ask.getByText(/Waiting for .*Ana/).waitFor();
    await ask.getByRole("button", {name:"Don’t wait"}).click();
    await cash();
    await own.locator(".spin").waitFor();
    assert.deepEqual(errors, []);
    console.log("Round games: phone and TV answers, prizes, both races and skipping a silent phone passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
