// Run with node tests/music.cjs. Listens to what the TV really plays: every game has its own tune,
// it steps back for the voice, and it goes silent at 0%.
const assert = require("node:assert/strict");
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ channel:"msedge" });
  try {
    const page = await browser.newPage({ viewport:{ width:1280, height:720 } }), errors = [];
    page.setDefaultTimeout(20000);
    page.on("pageerror", e => errors.push(e.stack));
    // Whatever goes to the speakers also goes to a meter.
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function(to, ...rest) {
        if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) {
          globalThis.meter ||= new AnalyserNode(this.context, { fftSize:32768 });
          connect.call(this, globalThis.meter);
        }
        return connect.call(this, to, ...rest);
      };
      globalThis.loud = () => {
        if (!globalThis.meter) return 0;
        const wave = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(wave);
        return Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
      };
    });
    await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await page.evaluate(() => GamesBoardLoader.all());
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => GamesBoardMusic.playing === "home" && loud() > .01);

    for (let i = 0; i < 9; i++) {
      await page.evaluate(i => intro(i), i);
      await page.waitForFunction(i => GamesBoardMusic.playing === String(i), i);
      await page.waitForTimeout(1600);
      const level = await page.evaluate(() => loud());
      assert.ok(level > .008 && level < .3, "game " + i + " can be heard and does not shout: " + level);
    }
    // In the quiz show the band leaves a quiet layer while the teams think, and the final has its own tune.
    await page.evaluate(() => { intro(1); s.match = GamesBoardShow.create(4); s.match.phase = "intro"; });
    await page.waitForFunction(() => GamesBoardMusic.playing === "1" && GamesBoardMusic.layers === 2 && !GamesBoardMusic.thinking);
    await page.waitForTimeout(2500);
    const band = await page.evaluate(() => loud());
    await page.evaluate(() => { s.match.phase = "play"; });
    await page.waitForFunction(() => GamesBoardMusic.thinking);
    await page.waitForTimeout(2500);
    const thinking = await page.evaluate(() => loud());
    assert.ok(thinking > .005 && thinking < band * .85, "the band drops out while the teams think: " + band + " to " + thinking);
    await page.evaluate(() => { s.match.round = s.match.plan.length - 1; });
    await page.waitForFunction(() => GamesBoardMusic.playing === "1 final");
    await page.evaluate(() => intro(8));
    await page.waitForFunction(() => GamesBoardMusic.playing === "8");
    await page.waitForTimeout(1600);
    // The average over a second or two, because music has gaps.
    const average = async () => {
      let sum = 0;
      for (let k = 0; k < 6; k++) { await page.waitForTimeout(350); sum += await page.evaluate(() => loud()); }
      return sum / 6;
    };
    const full = await average();
    await page.evaluate(() => GamesBoardMusic.hush(true));
    await page.waitForTimeout(1500);
    const under = await average();
    assert.ok(under < full * .6, "the tune steps back for the voice: " + full + " to " + under);
    await page.evaluate(() => { GamesBoardMusic.hush(false); localStorage.setItem("gamesboard:music", "0"); GamesBoardMusic.level(); });
    await page.waitForFunction(() => loud() < .0005);
    await page.evaluate(() => { localStorage.setItem("gamesboard:music", "100"); GamesBoardMusic.level(); });
    await page.waitForFunction(() => loud() > .01);

    // The app window is allowed to play straight away.
    const app = await browser.newPage();
    await app.addInitScript(() => { globalThis.made = 0; const Real = AudioContext; globalThis.AudioContext = class extends Real { constructor(...a) { super(...a); made++; } }; });
    await app.goto(pathToFileURL(process.cwd() + "/index.html").href);
    await app.evaluate(() => { network = { app:true, addresses:[] }; });
    await app.waitForFunction(() => GamesBoardMusic.playing === "home" && made > 0);
    assert.deepEqual(errors, []);
    console.log("Music plays, changes with the game, steps back for the voice and turns off.");
  } finally { await browser.close(); }
})();
