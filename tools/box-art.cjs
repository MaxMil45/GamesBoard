// Run with node tools/box-art.cjs. Photographs each real board mid-game for the start screen's boxes,
// so the covers always show the game as it is. Writes src/core/box-art/. The pictures are embedded
// because a page opened from disk may not use image files as 3D textures.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");

// Each stage puts a believable mid-game match on the table.
const stages = {
  0: () => {
    const G = GamesBoardOrbit;
    let m = s.match;
    const act = (type, data) => { m = G.apply(m, { type, ...data }).state; };
    act("giveClue", { word:"SIGNAL", number:3 });
    for (const team of [0, 1]) {
      if (m.phase === "clue") act("giveClue", { word:"VOYAGE", number:4 });
      for (const i of m.key.map((k, i) => k === team ? i : -1).filter(i => i >= 0).slice(0, 4)) if (m.phase === "guess") act("guess", { index:i });
      if (m.phase === "guess") act("endGuessing");
    }
    return m;
  },
  // The quiz show, with half of a Snatch! board gone.
  1: () => {
    const S = GamesBoardShow;
    let seed = 8;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
    phoneNames = ["Rosa","Enzo","Gina","Tony"];
    const g = S.create(4);
    for (let k = 0; k < 60 && !(g.phase === "play" && S.kind(g) === "grab"); k++) {
      if (g.phase === "play") for (let i = 0; i < 4; i++) S.pick(g, i, (g.ask.answer + (random() < .4)) % 4, .6);
      else S.next(g, { random });
    }
    const good = g.ask.good.flatMap((x, i) => x ? [i] : []), bad = g.ask.good.flatMap((x, i) => x ? [] : [i]);
    [good[0], good[1], good[2], bad[1], good[3]].forEach((tile, k) => S.pick(g, [0, 2, 3, 1, 0][k], tile, .5));
    return g;
  },
  2: () => {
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
  7: () => {
    const K = GamesBoardKnow;
    let seed = 11;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
    let g = K.create(4, 0, random);
    for (let k = 0; k < 17; k++) {
      const next = K.apply(g, K.ai(g, 1, random), random);
      if (next.result) break;
      g = next;
    }
    return g;
  },
  // Armies going down. The map only lights the lands in play, so here every land counts.
  4: () => {
    const C = GamesBoardIsles;
    let m = s.match;
    for (let k = 0; k < 99 && m.reserve[m.current] > 2; k++) m = C.apply(m, C.ai(m, 2));
    C.owned = () => C.territories.map((_, i) => i);
    return m;
  },
  5: () => {
    let m = GamesBoardOdd.create({ random:() => .3, pack:"wacky" });
    // Some faces are down and most still stand.
    for (const id of [1, 6, 8, 13, 15, 18]) for (const side of m.sides) side.flipped[id] = true;
    return m;
  },
  6: () => {
    const F = GamesBoardFleet, random = Math.random;
    let g = F.create({ mode:"ai", level:2, starter:0, random });
    g = F.apply(g, { type:"shuffle", fleet:F.randomFleet(random) }).state;
    g = F.apply(g, { type:"ready" }).state;
    for (let k = 0; k < 34; k++) g = F.apply(g, { type:"fire", cell:F.chooseShot(g, g.current, random, 2) }).state;
    return g;
  },
  // A summer evening's accusations, or the night before them.
  8: () => {
    const M = GamesBoardMafia, random = (seed => () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32)(5);
    phoneNames = ["Rosa","Enzo","Gina","Marco","Bella","Luca","Nina","Tony"];
    let g = M.apply(M.create(8, {}, random), { type:"skip" });
    for (let k = 0; k < 3; k++) g = M.apply(g, M.ai(g, M.waiting(g)[0], random));
    return g;
  },
};
// How far to swing the camera with the mouse, and how many wheel steps closer.
const shots = { 0:[-60,-50,-2.6], 1:[0,0,0], 2:[-110,-90,0], 3:[50,-50,-2.4], 4:[40,-50,-.7], 5:[0,0,0], 6:[-30,-20,-.6], 7:[30,-30,-2.2], 8:[0,0,0] };
// Name game numbers on the command line to photograph only those.
const wanted = process.argv.slice(2).map(Number);

(async () => {
  const browser = await chromium.launch({ channel:"msedge", args:["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport:{ width:1000, height:760 }, deviceScaleFactor:1.5 });
  page.on("pageerror", e => { throw e; });
  await page.addInitScript(() => localStorage.setItem("gamesboard:quality", "High"));
  await page.goto(pathToFileURL(process.cwd() + "/index.html").href);
  await page.evaluate(() => GamesBoardLoader.all());
  await page.addStyleTag({ content:`.shoot * { visibility:hidden !important; }
    .shoot canvas { visibility:visible !important; position:fixed !important; inset:0 !important; width:100vw !important; height:100vh !important; z-index:99; }
    /* Guess Which has no camera, so its board is laid at an angle instead. */
    .shoot .mf-stage, .shoot .mf-stage :not(.mf-count, .mf-count *) { visibility:visible !important; }
    .shoot .mf-stage { position:fixed !important; inset:0; z-index:99; background:#070913; }
    .shoot .mf-town { top:-70px; transform:scale(1.36); transform-origin:50% 100%; }
    .shoot.at-odd { background:#0d0f1c; }
    .shoot.at-quiz { background:#0d0f1c; }
    .shoot .tq, .shoot .tq * { visibility:visible !important; animation:none !important; }
    .shoot .tq { position:fixed !important; inset:-20px -420px -40px -60px; z-index:99; border-radius:0; font-size:24px; transform-origin:30% 45%; transform:perspective(1700px) rotateX(16deg) rotateZ(5deg) rotateY(-9deg) scale(.98); }
    .shoot .qs-tiles { grid-template-columns:repeat(3,1fr) !important; }
    .shoot .tc-stage, .shoot .tc-stage *, .shoot .tq-who, .shoot .qs-task { visibility:hidden !important; }
    .shoot .gw-board, .shoot .gw-board * { visibility:visible !important; }
    .shoot .gw-board { position:fixed !important; inset:-90px -330px -60px 130px; z-index:99; transform:perspective(1500px) rotateX(22deg) rotateZ(9deg) rotateY(-10deg); font-size:18px; }` });
  for (const i of wanted.length ? wanted : [0,1,2,3,4,5,6,7,8]) {
    await page.evaluate(([i, stage]) => {
      document.body.classList.remove("shoot");
      intro(i);
      start([2,4,4,4,4,2,2,4,8][i]);
      if (stage) {
        const match = new Function("return (" + stage + ")()")();
        const save = matchSnapshot();
        s = { ...save.payload, match, step:1 };
        [words, quiz, oligopoly, life, isles, faces, sea, know, mafia][i]();
      }
      [...document.querySelectorAll("button")].find(b => b.innerText === "Overview" || b.innerText === "See the wheel")?.click();
      document.body.classList.add("shoot");
    }, [i, stages[i]?.toString()]);
    await page.waitForTimeout(3000);
    const [dx, dy, wheel] = shots[i];
    if (dx) {
      await page.mouse.move(500, 700);
      await page.mouse.down();
      await page.mouse.move(500 + dx, 700 + dy, { steps:4 });
      await page.mouse.up();
    }
    if (wheel) await page.mouse.wheel(0, wheel * 180);
    await page.waitForTimeout(700);
    const png = (await page.screenshot()).toString("base64");
    const webp = await page.evaluate(async src => {
      const image = new Image();
      image.src = "data:image/png;base64," + src;
      await image.decode();
      const c = document.createElement("canvas");
      c.width = 1100; c.height = 836;
      c.getContext("2d").drawImage(image, 0, 0, 1100, 836);
      return c.toDataURL("image/webp", .8).split(",")[1];
    }, png);
    fs.writeFileSync("src/core/box-art/" + i + ".js", "// Generated by tools/box-art.cjs from the real board. Do not edit.\nGamesBoardBoxArt[" + i + "] = \"data:image/webp;base64," + webp + "\";\n");
  }
  await require("./shelf-art.cjs")(browser);
  await browser.close();
})();
