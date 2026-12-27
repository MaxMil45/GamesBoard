// Run with npm run tv-benchmark. Measures the home screen and the busiest moment of all nine games in Edge,
// at normal speed and with the CPU slowed 4x and 6x, then plays all nine in a row to see that memory comes back.
//   --root DIR     measure another copy of GamesBoard (for a before and after)
//   --cpu 1,4,6    CPU slow-down factors
//   --games 2,4    only these games ("home" for the start screen)
//   --quality TV   the graphics setting to use (default: whatever the page chooses by itself)
//   --repeat 3     runs of each screen; the middle result is kept
//   --out FILE     write the results as JSON
//   --shots DIR    save a screenshot of every screen
//   --software     draw without the graphics chip, a rough stand-in for a very weak one
//   --browser EXE  use another Chromium, such as version 85
//   --no-row       skip the nine games in a row
// The page itself is not changed: WebGL, canvases and frames are counted from outside, so any version can be
// compared. A slowed-down laptop is an estimate. It slows only the CPU, not the graphics chip or the memory.
const { chromium } = require("./browser.cjs");
const { pathToFileURL } = require("node:url");
const path = require("node:path"), fs = require("node:fs"), zlib = require("node:zlib");

const option = (name, other) => { const at = process.argv.indexOf("--" + name); return at < 0 ? other : process.argv[at + 1]; };
const flag = name => process.argv.includes("--" + name);
const root = path.resolve(option("root", "."));
const rates = option("cpu", "1,4,6").split(",").map(Number);
const wanted = option("games", "home,0,1,2,3,4,5,6,7,8").split(",").map(x => x === "home" ? x : Number(x));
const quality = option("quality"), repeat = Number(option("repeat", 1)), shots = option("shots");
const titles = ["Codewords","Trivial Chase","Oligopoly","The Road of Life","Risky Isles","Guess Which","Battlefleet","You Know","Mafia"];

// Counts what the page asks of the graphics chip, and how evenly its frames arrive.
function probe(quality) {
  let seed = 20261223;
  Math.random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
  try {
    if (quality) localStorage.setItem("gamesboard:quality", quality);
    localStorage.setItem("gamesboard:quiz-style", "wheel");
    localStorage.setItem("gamesboard:mf-talk", "0");
    localStorage.setItem("gamesboard:codewords-starter", "0");
  } catch {}
  const bytes = new Map(), canvases = new Set();
  const now = { calls:0, triangles:0 }, P = globalThis.__probe = {
    gaps:[], drawn:[], calls:0, triangles:0, renders:0, long:[], recording:false,
    gpu:() => [...bytes.values()].reduce((a, b) => a + b, 0) + [...canvases].reduce((sum, ref) => {
      const c = ref.deref();
      // A drawing buffer keeps four samples of colour and depth, and one finished picture.
      return sum + (c?.gl && !c.gl.isContextLost() ? c.width * c.height * 36 : 0);
    }, 0),
    canvas:() => [...canvases].reduce((sum, ref) => { const c = ref.deref(); return sum + (c?.flat ? c.width * c.height * 4 : 0); }, 0),
    contexts:() => [...canvases].filter(ref => { const c = ref.deref(); return c?.gl && !c.gl.isContextLost(); }).length,
    reset() { P.gaps = []; P.drawn = []; P.long = []; P.calls = P.triangles = P.renders = 0; },
  };
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const context = getContext.call(this, kind, ...rest);
    if (context && !this.gl && !this.flat) {
      if (kind === "2d") this.flat = true;
      else this.gl = context;
      canvases.add(new WeakRef(this));
    }
    return context;
  };
  const W = globalThis.WebGL2RenderingContext?.prototype;
  if (W) {
    const wrap = (name, before) => {
      const real = W[name];
      if (real) W[name] = function (...a) { before.call(this, a); return real.apply(this, a); };
    };
    const bound = new WeakMap(), of = gl => bound.get(gl) || bound.set(gl, { unit:0, tex:{}, buf:{} }).get(gl);
    const texture = (gl, target) => of(gl).tex[of(gl).unit + ":" + (target > 34068 && target < 34075 ? 34067 : target)];
    const count = (mode, n, times = 1) => { now.calls++; if (mode === 4) now.triangles += n / 3 * times; };
    wrap("drawElements", ([m, n]) => count(m, n));
    wrap("drawArrays", ([m, , n]) => count(m, n));
    wrap("drawElementsInstanced", ([m, n, , , k]) => count(m, n, k));
    wrap("drawArraysInstanced", ([m, , n, k]) => count(m, n, k));
    wrap("activeTexture", function ([unit]) { of(this).unit = unit; });
    wrap("bindTexture", function ([target, t]) { of(this).tex[of(this).unit + ":" + target] = t; });
    wrap("bindBuffer", function ([target, b]) { of(this).buf[target] = b; });
    wrap("bindRenderbuffer", function ([, b]) { of(this).rb = b; });
    wrap("bufferData", function ([target, data]) { bytes.set(of(this).buf[target], typeof data === "number" ? data : data?.byteLength || 0); });
    // RGBA8 is four bytes. Half floats, which the reflections use, are eight. A full set of mipmaps adds a third.
    const size = format => ({ 34842:8, 34836:16, 33189:2, 33321:1, 35056:4, 36012:4 })[format] || 4;
    wrap("texStorage2D", function ([target, levels, format, w, h]) {
      bytes.set(texture(this, target), w * h * size(format) * (levels > 1 ? 4 / 3 : 1) * (target === 34067 ? 6 : 1));
    });
    wrap("texImage2D", function (a) {
      if (a[1]) return;
      const [w, h] = a.length > 6 ? [a[3], a[4]] : [a[5]?.width, a[5]?.height];
      if (w && h) bytes.set(texture(this, a[0]), w * h * size(a[2]));
    });
    wrap("renderbufferStorage", function ([, format, w, h]) { bytes.set(of(this).rb, w * h * size(format)); });
    wrap("renderbufferStorageMultisample", function ([, n, format, w, h]) { bytes.set(of(this).rb, w * h * size(format) * Math.max(1, n)); });
    for (const name of ["deleteTexture","deleteBuffer","deleteRenderbuffer"]) wrap(name, ([x]) => bytes.delete(x));
    const extension = W.getExtension;
    W.getExtension = function (name) {
      const found = extension.call(this, name);
      if (found && name === "WEBGL_lose_context" && !found.counted) {
        const lose = found.loseContext;
        found.counted = true;
        found.loseContext = () => { bytes.clear(); lose.call(found); };
      }
      return found;
    };
  }
  let last = 0;
  // The page's own frames run first, so a frame's draws are all counted by the time this looks.
  const raf = globalThis.requestAnimationFrame.bind(globalThis);
  const look = t => {
    const drew = now.calls > 0;
    if (P.recording) {
      if (last) {
        P.gaps.push(t - last);
        if (P.drew) P.drawn.push(t - last);
      }
      P.calls = Math.max(P.calls, now.calls);
      P.triangles = Math.max(P.triangles, now.triangles);
      raf(look);
    }
    if (drew) P.renders++;
    P.drew = drew;
    now.calls = now.triangles = 0;
    last = t;
  };
  P.record = on => { P.recording = on; P.drew = false; last = now.calls = now.triangles = 0; if (on) raf(look); };
  // While nothing should be moving, count the frames the page asks for.
  P.asked = 0;
  globalThis.requestAnimationFrame = f => { P.asked++; return raf(f); };
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) P.long.push(Math.round(e.duration)); }).observe({ type:"longtask", buffered:true }); } catch {}
}

// A believable mid-game match for each game, and what makes its screen busiest.
const people = [2,6,4,4,4,1,1,4,8], bots = [null,null,null,null,null,true,null,[1,2,3],[1,2,3,4,5,6,7]];
const stages = {
  0:() => {
    const G = GamesBoardOrbit;
    let m = s.match;
    const act = (type, data) => { m = G.apply(m, { type, ...data }).state; };
    act("giveClue", { word:"SIGNAL", number:4 });
    for (const i of m.key.map((k, i) => k === m.current ? i : -1).filter(i => i >= 0).slice(0, 3)) act("guess", { index:i });
    return m;
  },
  2:() => {
    const H = GamesBoardHarbour;
    let seed = 25, m = H.create(4, 0);
    const die = () => 1 + Math.floor(((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32) * 6);
    for (let k = 0; k < 900 && (H.supply(m).houses > 21 || m.phase !== "roll" || m.offer); k++) {
      const a = H.ai(m, 3);
      if (a.type === "roll") a.dice = [die(), die()];
      const next = H.apply(m, a).state;
      if (next.phase === "over") break;
      m = next;
    }
    return m;
  },
  4:() => {
    const C = GamesBoardIsles.on(s.match.map);
    let m = s.match;
    for (let k = 0; k < 400 && m.phase !== "attack"; k++) m = C.apply(m, C.ai(m, 2, Math.random));
    // Two big armies face each other, for the longest battle.
    const from = C.owned(m).find(i => C.enemies(m, i).length), to = C.enemies(m, from)[0], armies = [...m.armies];
    armies[from] = 24;
    armies[to] = 18;
    return { ...m, armies };
  },
  6:() => {
    const F = GamesBoardFleet, random = Math.random;
    let g = F.create({ mode:"ai", level:2, starter:0, random });
    g = F.apply(g, { type:"shuffle", fleet:F.randomFleet(random) }).state;
    g = F.apply(g, { type:"ready" }).state;
    for (let k = 0; k < 60 || g.current !== 0; k++) g = F.apply(g, { type:"fire", cell:F.chooseShot(g, g.current, random, 0) }).state;
    return g;
  },
};
const press = pattern => {
  const b = [...document.querySelectorAll("main button:enabled")].find(b => new RegExp(pattern).test(b.innerText));
  b?.click();
  return !!b;
};
const busiest = {
  home:async (page) => { for (let k = 0; k < 9; k++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(450); } },
  0:async page => {
    await page.evaluate(() => { const g = s.match; [...document.querySelectorAll(".cw-card-picker button")][g.key.findIndex((k, i) => k === g.current && !g.revealed[i])].click(); });
    await page.waitForTimeout(2200);
  },
  1:async page => { await page.evaluate(press, "^Roll"); await page.waitForTimeout(2500); await page.evaluate(() => (document.querySelector(".tc-dest") || document.querySelector(".tc-choice"))?.click()); await page.waitForTimeout(3000); },
  2:async page => { await page.evaluate(press, "^Roll dice"); await page.waitForTimeout(5500); },
  3:async page => { for (let k = 0; k < 2; k++) { await page.evaluate(press, "^(Spin|Career|Start a career|Straight|Keep|Continue|OK)"); await page.waitForTimeout(3200); } },
  4:async page => {
    await page.evaluate(() => { const C = GamesBoardIsles.on(s.match.map), m = s.match, from = m.armies.findIndex((n, i) => n === 24 && m.owners[i] === m.current);
      const pick = i => [...document.querySelectorAll(".ri-list button")].find(b => b.innerText.startsWith(C.territories[i].name + " ")).click();
      const to = C.enemies(m, from).find(i => m.armies[i] === 18); pick(from); pick(to); document.querySelector(".ri-blitz").click(); });
    await page.waitForTimeout(6000);
  },
  5:async page => { await page.evaluate(() => document.querySelector(".gw-ideas button").click()); await page.waitForTimeout(3000); },
  6:async page => { await page.evaluate(() => { const F = GamesBoardFleet, shot = new Set(F.shotsOf(s.match, 0)), cell = s.match.sides[1].ships.flatMap(x => x.cells).find(c => !shot.has(c));
    document.querySelector('[data-cell="' + cell + '"]').click(); }); await page.waitForTimeout(3500); },
  7:async page => { for (let k = 0; k < 3; k++) { await page.evaluate(() => (document.querySelector(".yk-colors button:enabled") || document.querySelector(".yk-card:enabled") || [...document.querySelectorAll("main button:enabled")].find(b => /Draw|Keep|Play/.test(b.innerText)))?.click()); await page.waitForTimeout(2200); } },
  8:async page => { for (let k = 0; k < 3; k++) { await page.evaluate(() => [...document.querySelectorAll(".mf-bar button:enabled")].pop()?.click()); await page.waitForTimeout(1800); } },
};

const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const mb = n => Math.round(n / 1048576 * 10) / 10;

(async () => {
  const args = ["--enable-precise-memory-info", ...(flag("software") ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=d3d11", "--enable-gpu"])];
  const browser = await chromium.launch(option("browser") ? { executablePath:option("browser"), args } : { channel:"msedge", args });
  const sizes = new Map(), out = { made:new Date().toISOString(), root, browser:browser.version(), quality:quality || "page's own choice", viewport:"1920x1080", rates:{} };

  async function open(rate) {
    const context = await browser.newContext({ viewport:{ width:1920, height:1080 }, deviceScaleFactor:1 });
    const page = await context.newPage(), files = new Set(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => { if (r.url().startsWith("file:")) files.add(new URL(r.url()).pathname); });
    await page.addInitScript(probe, quality);
    // The board game is the heavier half of Trivial Chase: the quiz show has no 3D table.
    await page.addInitScript(() => localStorage.setItem("gamesboard:quiz-style", "wheel"));
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const metric = async name => (await cdp.send("Performance.getMetrics")).metrics.find(m => m.name === name).value;
    const settle = async () => { for (let k = 0; k < 2; k++) { await cdp.send("HeapProfiler.collectGarbage"); await page.waitForTimeout(120); } };
    const weight = () => [...files].reduce((sum, f) => {
      if (!sizes.has(f)) { const body = fs.readFileSync(decodeURIComponent(f).replace(/^\/(\w:)/, "$1")); sizes.set(f, [body.length, zlib.gzipSync(body).length]); }
      return [sum[0] + sizes.get(f)[0], sum[1] + sizes.get(f)[1]];
    }, [0, 0]);
    const memory = async () => {
      await settle();
      const [gpu, canvas, contexts] = await page.evaluate(() => [__probe.gpu(), __probe.canvas(), __probe.contexts()]);
      return { heap:mb(await metric("JSHeapUsedSize")), graphics:mb(gpu), canvas:mb(canvas), contexts };
    };
    // CPU time used in two quiet seconds, and the frames the page asked for in them.
    const idle = async () => {
      await page.waitForTimeout(900);
      const asked = await page.evaluate(() => __probe.asked), from = await metric("TaskDuration"), t = Date.now();
      await page.waitForTimeout(2000);
      return { cpu:Math.round((await metric("TaskDuration") - from) / (Date.now() - t) * 1e5) / 100, frames:await page.evaluate(() => __probe.asked) - asked };
    };
    const moving = async (key) => {
      await page.evaluate(() => { __probe.reset(); __probe.record(true); });
      if (key !== "home") {
        // Every table with a camera is swung in and out again before its busiest moment.
        if (await page.evaluate(press, "^Close up")) { await page.waitForTimeout(900); await page.evaluate(press, "^(Overview|See the wheel)"); await page.waitForTimeout(900); }
      }
      await busiest[key](page);
      const p = await page.evaluate(() => { __probe.record(false); const { gaps, drawn, long, calls, triangles } = __probe; return { gaps, drawn, long, calls, triangles }; });
      if (shots) {
        const folder = path.join(shots, rate + "x");
        fs.mkdirSync(folder, { recursive:true });
        const name = key === "home" ? "home" : titles[key].toLowerCase().replaceAll(" ", "-");
        await page.screenshot({ path:path.join(folder, name + ".png") });
      }
      const frames = p.drawn.length > 20 ? p.drawn : p.gaps;
      return { median:Math.round(middle(frames) * 10) / 10, worst:Math.round(Math.max(0, ...p.gaps)), slow:Math.round(frames.filter(g => g > 50).length / Math.max(1, frames.length) * 1000) / 10,
        freezes:p.long.filter(n => n > 200).length, longest:Math.max(0, ...p.long), calls:p.calls, triangles:Math.round(p.triangles) };
    };
    const home = async () => {
      const t = Date.now();
      await page.goto(pathToFileURL(path.join(root, "index.html")).href);
      await page.waitForFunction(() => document.activeElement?.matches(".tile"));
      const ready = await page.evaluate(() => new Promise(done => requestAnimationFrame(() => setTimeout(() => done(performance.now())))));
      return { ready:Math.round(ready), wall:Date.now() - t };
    };
    // From choosing a game on the shelf to its table standing there, ready to play.
    const enter = async i => {
      const pick = await page.evaluate(async i => {
        const t = performance.now();
        intro(i);
        while (!document.querySelector(".setup")) await new Promise(done => setTimeout(done, 4));
        await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
        return performance.now() - t;
      }, i);
      const table = await page.evaluate(async ([n, solo]) => {
        __probe.long.length = 0;
        const t = performance.now();
        start(n, !!solo, Array.isArray(solo) ? solo : null);
        while (!document.querySelector("main").dataset.table || document.querySelector(".table-loading, canvas[data-warming]")) await new Promise(done => setTimeout(done, 4));
        await new Promise(done => requestAnimationFrame(() => setTimeout(done)));
        const ms = performance.now() - t;
        await new Promise(done => setTimeout(done, 300));
        return [ms, Math.max(0, ...__probe.long)];
      }, [people[i], bots[i]]);
      if (i === 3) await page.evaluate(press, "^(Start a career|Career|Straight)|College");
      if (stages[i]) await page.evaluate(async ([i, stage]) => {
        const match = new Function("return (" + stage + ")()")(), save = matchSnapshot();
        s = { ...save.payload, match, step:1, solo:false };
        if (typeof playGame === "function") playGame();
        else [words, quiz, oligopoly, life, isles, faces, sea, know, mafia][i]();
        while (document.querySelector(".table-loading, canvas[data-warming]")) await new Promise(done => setTimeout(done, 20));
      }, [i, stages[i].toString()]);
      await page.waitForTimeout(1500);
      return { pick:Math.round(pick), open:Math.round(table[0]), freeze:table[1] };
    };
    return { page, home, enter, idle, moving, memory, weight, errors, close:() => context.close() };
  }

  const gpu = await browser.newPage();
  out.graphics = await gpu.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"); const x = gl?.getExtension("WEBGL_debug_renderer_info"); return gl ? gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : "none"; });
  await gpu.close();
  console.log(out.graphics + " · Chromium " + out.browser + " · " + root);

  for (const rate of rates) {
    const rows = out.rates[rate] = {};
    console.log("\nCPU slowed " + rate + "x");
    for (const key of wanted) {
      const tries = [];
      for (let k = 0; k < repeat; k++) {
        const x = await open(rate);
        try {
          const load = await x.home(), row = { load:load.ready };
          if (key === "home") Object.assign(row, { kb:Math.round(x.weight()[0] / 1024), gz:Math.round(x.weight()[1] / 1024) });
          else {
            const before = x.weight();
            Object.assign(row, await x.enter(key));
            row.kb = Math.round((x.weight()[0] - before[0]) / 1024);
          }
          if (key === "home") await x.page.waitForTimeout(1500);
          Object.assign(row, await x.moving(key), { idle:await x.idle(), memory:await x.memory(), tier:await x.page.evaluate(() => typeof GamesBoardQuality === "undefined" ? "" : GamesBoardQuality.level() + " " + GamesBoardQuality.pace().toFixed(1) + " ms") });
          if (x.errors.length) row.errors = x.errors;
          tries.push(row);
        } catch (error) {
          tries.push({ failed:error.message.split("\n")[0], errors:x.errors });
        }
        await x.close();
      }
      tries.sort((a, b) => (a.median ?? 1e9) - (b.median ?? 1e9) || a.worst - b.worst);
      const row = rows[key] = tries[Math.floor((tries.length - 1) / 2)];
      console.log((key === "home" ? "Home" : titles[key]).padEnd(17) + (row.failed ? "FAILED " + row.failed + " " + row.errors : [
        "load " + row.load, key === "home" ? "" : "pick " + row.pick, key === "home" ? "" : "open " + row.open + " (freeze " + row.freeze + ")", "median " + row.median, "worst " + row.worst, "over50 " + row.slow + "%", "freezes " + row.freezes + "/" + row.longest,
        "calls " + row.calls, "tris " + row.triangles, "idle " + row.idle.cpu + "%/" + row.idle.frames, "heap " + row.memory.heap, "gfx " + row.memory.graphics, "canvas " + row.memory.canvas, "KB " + row.kb, row.tier, row.errors ? "ERRORS " + row.errors : ""].filter(Boolean).join("  ")));
    }
  }
  if (!flag("no-row")) {
    console.log("\nAll nine games in a row, back on the start screen after each one");
    const x = await open(1);
    await x.home();
    await x.page.waitForTimeout(1500);
    const start = await x.memory(), row = [];
    console.log("Before".padEnd(17), JSON.stringify(start));
    for (let i = 0; i < 9; i++) {
      await x.enter(i);
      await busiest[i](x.page);
      const during = await x.memory();
      await x.page.evaluate(() => home());
      await x.page.waitForTimeout(1500);
      const after = await x.memory();
      row.push({ game:titles[i], during, after });
      console.log(titles[i].padEnd(17), "during", JSON.stringify(during), "after", JSON.stringify(after));
    }
    out.row = { start, row, errors:x.errors };
    await x.close();
  }
  if (option("out")) { fs.mkdirSync(path.dirname(path.resolve(option("out"))), { recursive:true }); fs.writeFileSync(option("out"), JSON.stringify(out, null, 1) + "\n"); }
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
