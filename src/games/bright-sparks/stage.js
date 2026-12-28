// The set of the Trivial Chase quiz show: the arena, the contestants, the six gems and the rule diagrams.
// Everything is drawn here as SVG, so nothing is downloaded and it is sharp on any screen.
globalThis.GamesBoardStage = (() => {
  const topics = () => GamesBoardTrivial.categories, INK = "#0d1430";
  const dice = seed => () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const n1 = x => +x.toFixed(1), at = list => list.map(p => p.map(n1).join()).join(" ");
  const poly = (list, fill, more = "") => `<polygon points="${at(list)}" fill="${fill}" ${more}/>`;
  const box = (x, y, w, h, fill, more = "") => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}" ${more}/>`;
  const dot = (x, y, r, fill, more = "") => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}" ${more}/>`;
  const line = (d, stroke, width = 3, more = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const shape = (d, fill, more = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) => `<path d="${d}" fill="${fill}" ${more}/>`;

  // Each topic's gem has its own cut: round, brilliant, hexagon, triangle, pear and square.
  const ring = (n, r, turn = 0) => Array.from({ length:n }, (_, i) => { const a = (i / n + turn) * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; });
  const cuts = [
    ring(12, 45),
    [[24,16],[50,12],[76,16],[95,38],[72,68],[50,92],[28,68],[5,38]],
    ring(6, 46),
    [[42,8],[58,8],[78,40],[95,74],[87,88],[50,92],[13,88],[5,74],[22,40]],
    [[50,4],[64,24],[80,46],[84,66],[74,84],[50,94],[26,84],[16,66],[20,46],[36,24]],
    [[26,8],[74,8],[92,26],[92,74],[74,92],[26,92],[8,74],[8,26]],
  ];
  function facets(n) {
    const rim = cuts[n], mid = rim.reduce((m, p) => [m[0] + p[0] / rim.length, m[1] + p[1] / rim.length], [0, 0]);
    const table = rim.map(([x, y]) => [mid[0] + (x - mid[0]) * .54, mid[1] + (y - mid[1]) * .54]);
    const sides = rim.map((p, i) => {
      const q = rim[(i + 1) % rim.length], a = Math.atan2((p[1] + q[1]) / 2 - mid[1], (p[0] + q[0]) / 2 - mid[0]);
      const light = Math.cos(a + 2.2) + (i % 2 ? .22 : -.12);
      return poly([p, q, table[(i + 1) % rim.length], table[i]], light > 0 ? "#fff" : "#050a22", `fill-opacity="${n1(Math.abs(light) * 5.4) / 10}"`);
    }).join("");
    return { rim, sides, top:poly(table, "#fff", 'fill-opacity=".26"') + poly([table[0], table[1], [mid[0] - 4, mid[1] + 6]], "#fff", 'fill-opacity=".38"') };
  }
  const gem = (n, color = topics()[n].color) => {
    const f = facets(n);
    return `<svg class="qs-gem" viewBox="0 0 100 100" aria-hidden="true">${poly(f.rim, color)}${f.sides}${f.top}${poly(f.rim, "none", 'stroke="#fff" stroke-width="2.5" stroke-linejoin="round" stroke-opacity=".85"')}</svg>`;
  };
  // A player's crown: a hexagon with a place for each gem.
  function crown(won, label = won.length + " of 6 gems") {
    const rim = ring(6, 46);
    return `<svg class="qs-crown" viewBox="0 0 100 100" role="img" aria-label="${label}">${poly(ring(6, 50), "#fff")}${poly(ring(6, 47), "#0a1028")}${topics().map((t, n) => {
      const a = rim[n], b = rim[(n + 1) % 6], c = [50, 50], m = [(a[0] + b[0] + 50) / 3, (a[1] + b[1] + 50) / 3];
      const small = [a, b, c].map(p => [m[0] + (p[0] - m[0]) * .87, m[1] + (p[1] - m[1]) * .87]);
      return won.includes(n) ? poly(small, t.color) + poly([small[0], small[1], m], "#fff", 'fill-opacity=".45"') + poly([small[1], small[2], m], "#050a22", 'fill-opacity=".2"')
        : poly(small, "#29325a") + poly([small[0], small[1], m], "#fff", 'fill-opacity=".07"');
    }).join("")}</svg>`;
  }

  // Six contestants, one for each seat. Each wears the colour of the seat.
  // mood: "idle", "think", "happy" or "sad".
  const eye = (x, y, mood, r = 5) => mood === "happy" ? line(`M${x - r - 1} ${y + 2}Q${x} ${y - r - 3} ${x + r + 1} ${y + 2}`, INK, 3.6)
    : dot(x, y, r, INK) + dot(x + (mood === "think" ? 2 : -1.4), y + (mood === "think" ? -2.4 : -1.8), r * .4, "#fff");
  const brow = (x, y, mood, way) => mood === "sad" ? line(`M${x - 6 * way} ${y - 3}L${x + 5 * way} ${y + 3}`, INK, 3) : mood === "think" ? line(`M${x - 6} ${y - 1}Q${x} ${y - 6} ${x + 6} ${y - 2}`, INK, 3) : "";
  const mouth = (x, y, mood, w = 8) => mood === "happy" ? shape(`M${x - w} ${y}Q${x} ${y + 2} ${x + w} ${y}Q${x + w - 1} ${y + 12} ${x} ${y + 12}T${x - w} ${y}Z`, "#8d2438", `stroke="${INK}" stroke-width="2.6"`) + shape(`M${x - 4} ${y + 10}Q${x} ${y + 5} ${x + 4} ${y + 10}Q${x} ${y + 13} ${x - 4} ${y + 10}Z`, "#ff8fa0", "")
    : mood === "sad" ? line(`M${x - w + 1} ${y + 6}Q${x} ${y - 2} ${x + w - 1} ${y + 6}`, INK, 3) : mood === "think" ? line(`M${x - 4} ${y + 4}L${x + 5} ${y + 2}`, INK, 3) : line(`M${x - w} ${y}Q${x} ${y + 9} ${x + w} ${y}`, INK, 3);
  const face = (l, r, y, my, mood, size) => eye(l, y, mood, size) + eye(r, y, mood, size) + brow(l, y - 11, mood, -1) + brow(r, y - 11, mood, 1) + (my ? mouth(60, my, mood) : "");
  const both = (d, fill) => shape(d, fill) + `<g transform="matrix(-1 0 0 1 120 0)">${shape(d, fill)}</g>`;
  const heads = [
    // Fox
    m => both("M27 46L22 8L54 26Z", "#e8763a") + both("M31 34L29 19L43 28Z", "#4a2333") + shape("M60 20C88 20 102 42 98 58C94 76 74 88 60 90C46 88 26 76 22 58C18 42 32 20 60 20Z", "#f08a45")
      + shape("M22 58C36 54 48 62 60 72C72 62 84 54 98 58C94 76 74 88 60 90C46 88 26 76 22 58Z", "#fff4e4", "") + face(43, 77, 50, 0, m) + shape("M53 64Q60 60 67 64Q66 72 60 73Q54 72 53 64Z", INK, "") + (m === "happy" ? shape("M52 77Q60 79 68 77Q66 86 60 86T52 77Z", "#8d2438", "") : line(m === "sad" ? "M53 82Q60 76 67 82" : "M60 73V77M52 78Q60 83 68 78", INK, 2.8)),
    // Penguin
    m => line("M56 16Q50 2 40 6M60 15Q60 0 66 2", INK, 4) + shape("M60 14C88 14 100 36 98 58C96 78 78 90 60 90S24 78 22 58C20 36 32 14 60 14Z", "#27376b") + shape("M60 36C66 24 88 28 88 50C88 70 74 84 60 84S32 70 32 50C32 28 54 24 60 36Z", "#f7f9ff", "")
      + face(46, 74, 50, 0, m) + (m === "happy" ? shape("M48 62Q60 54 72 62Q66 68 60 68T48 62Z", "#ffa62e") + shape("M51 67Q60 72 69 67Q66 78 60 78T51 67Z", "#f07c1c") : shape("M47 63Q60 53 73 63Q66 72 60 72T47 63Z", "#ffa62e")),
    // Owl
    m => shape("M60 22C70 22 78 18 96 8C96 24 100 40 99 56C98 78 80 90 60 90S22 78 21 56C20 40 24 24 24 8C42 18 50 22 60 22Z", "#9a6a43") + shape("M60 30L48 18L60 22L72 18Z", "#6e4527", "") + dot(42, 50, 20, "#ffeccb", `stroke="${INK}" stroke-width="3"`) + dot(78, 50, 20, "#ffeccb", `stroke="${INK}" stroke-width="3"`)
      + face(43, 77, 50, 0, m, 8) + shape("M52 62L68 62L60 76Z", "#ffb02e") + (m === "happy" ? shape("M54 77Q60 81 66 77Q64 85 60 85T54 77Z", "#8d2438", "") : ""),
    // Cat
    m => both("M25 48L20 10L52 26Z", "#8794b8") + both("M30 34L27 21L41 28Z", "#ffb3c1") + shape("M60 22C86 22 100 40 98 58C96 78 78 90 60 90S24 78 22 58C20 40 34 22 60 22Z", "#a3b0d2") + line("M60 24V36M50 25L52 34M70 25L68 34", "#5d6a92", 4)
      + shape("M60 60C70 58 78 64 77 73C76 82 68 86 60 86S44 82 43 73C42 64 50 58 60 60Z", "#f4f6ff", "") + face(42, 78, 52, 0, m, 6) + shape("M54 62H66L60 69Z", "#ff7f99", `stroke="${INK}" stroke-width="2"`) + (m === "happy" ? shape("M52 73Q60 76 68 73Q66 83 60 83T52 73Z", "#8d2438", "") : line(m === "sad" ? "M52 79Q60 72 68 79" : "M50 73Q55 79 60 73Q65 79 70 73", INK, 2.8)) + line("M32 68L16 65M32 74L17 77M88 68L104 65M88 74L103 77", INK, 2),
    // Rabbit
    m => both("M50 34C36 28 30 4 36 -4C46 -8 56 14 57 32Z", "#f3ece4") + both("M48 26C40 20 37 6 39 2C45 2 51 16 52 27Z", "#ffb3c1") + shape("M60 26C84 26 98 42 96 60C94 80 78 90 60 90S26 80 24 60C22 42 36 26 60 26Z", "#fffaf2")
      + dot(34, 68, 7, "#ffc4cc") + dot(86, 68, 7, "#ffc4cc") + face(43, 77, 54, 0, m, 6) + shape("M54 63Q60 60 66 63Q64 69 60 69T54 63Z", "#ff7f99", `stroke="${INK}" stroke-width="2"`) + (m === "sad" ? line("M52 81Q60 73 68 81", INK, 2.8) : line("M49 72Q55 79 60 72Q65 79 71 72", INK, 2.8) + box(55, 76, 10, m === "happy" ? 10 : 7, "#fff", `stroke="${INK}" stroke-width="2.2" rx="2"`)),
    // Frog
    m => dot(36, 26, 17, "#4fae57", `stroke="${INK}" stroke-width="3"`) + dot(84, 26, 17, "#4fae57", `stroke="${INK}" stroke-width="3"`) + shape("M60 26C88 24 104 44 102 62C100 80 80 90 60 90S20 80 18 62C16 44 32 24 60 26Z", "#66c96b") + shape("M24 66C34 78 48 80 60 80S86 78 96 66C94 82 78 88 60 88S26 82 24 66Z", "#d8f5b8", "")
      + dot(36, 26, 11, "#fff") + dot(84, 26, 11, "#fff") + face(36, 84, 26, 0, m, 6.5) + dot(54, 48, 2, INK) + dot(66, 48, 2, INK) + (m === "happy" ? shape("M34 58Q60 64 86 58Q82 80 60 80T34 58Z", "#8d2438") + shape("M46 76Q60 64 74 76Q60 82 46 76Z", "#ff8fa0", "") : line(m === "sad" ? "M38 72Q60 56 82 72" : m === "think" ? "M46 66Q62 70 80 60" : "M34 60Q60 76 86 60", INK, 3.4)),
  ];
  function contestant(i, color, mood = "idle") {
    return `<svg class="qs-face ${mood}" viewBox="0 -8 120 128" aria-hidden="true">${shape("M10 124C10 98 32 86 60 86S110 98 110 124Z", color)}${shape("M42 88L60 112L78 88Q60 82 42 88Z", "#fff", `stroke="${INK}" stroke-width="2.5"`)}<g class="qs-head">${heads[i % 6](mood)}</g>${shape("M60 101L45 92V110ZM60 101L75 92V110Z", "#ffd257", `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`)}${dot(60, 101, 4, "#ffe9a8", `stroke="${INK}" stroke-width="2"`)}</svg>`;
  }

  // The arena at dusk is bigger than the screen. The city and the round floor belong to the whole place.
  // Round the floor stand six sets, one for each topic, and the camera swings from one to the next.
  const picture = body => `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">${body}</svg>`;
  const fade = (id, stops, across = "x2=\"0\" y2=\"1\"") => `<linearGradient id="${id}" x1="0" y1="0" ${across}>${stops.map(([at, color, see = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${see}"/>`).join("")}</linearGradient>`;
  // The sky and the city. The right edge meets the left, so it can go round for ever.
  function far() {
    const rnd = dice(41), out = [`<defs>${fade("sky", [[0, "#0b0e33"], [.34, "#2b1f63"], [.52, "#8a3a78"], [.62, "#e9785a"]])}</defs>`, box(0, 0, 1920, 1080, "url(#sky)")];
    for (let i = 0; i < 110; i++) out.push(dot(rnd() * 1920, rnd() * 330, .7 + rnd() * 1.4, "#fff", `opacity="${n1(rnd() * 8) / 10}"`));
    for (const [tint, lit, base, tall, wide] of [["#4b2b6b", "#ffb98a", 640, 330, 74], ["#231a4c", "#ffd98a", 650, 260, 104]])
      for (let x = 0; x < 1920;) {
        const w = Math.min(1920 - x, wide * (.55 + rnd() * .8)), h = tall * (.35 + rnd() * .65);
        out.push(box(x, base - h, w, h + 440, tint));
        if (w > 30 && rnd() < .3) out.push(box(x + w / 2 - 2, base - h - 46, 4, 46, tint), dot(x + w / 2, base - h - 46, 3.5, "#ff5a6a"));
        for (let y = base - h + 12; y < base - 16; y += 17) for (let k = 9; k < w - 12; k += 14) if (rnd() < .34) out.push(box(x + k, y, 6, 8, lit, `opacity="${n1(3 + rnd() * 6) / 10}"`));
        x += w + 3;
      }
    return out.join("");
  }

  // Two giant things for each topic, one either side of the big screen. Each stands on y = 460 in a space 400 wide.
  const gold = "#ffcb52", dim = "#c78a22", edge = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;
  const flag = (x, y, color) => line(`M${x} ${y}V${y - 58}`, "#d9def7", 6) + shape(`M${x + 3} ${y - 58}L${x + 52} ${y - 44}L${x + 3} ${y - 28}Z`, color, "");
  const giants = [
    // A globe, and a tower with a balloon.
    [() => shape("M110 460L130 420H270L290 460Z", dim, edge) + line("M200 420V385", dim, 22) + line("M62 92A176 176 0 1 0 330 330", gold, 14) + dot(200, 220, 146, "#2f7fe0", edge)
      + shape("M120 130C160 84 214 96 206 132C198 160 168 150 160 182C152 214 118 214 96 196C74 180 96 150 120 130Z", "#4fc07a", "") + shape("M226 176C270 150 326 170 330 214C330 262 300 316 262 320C236 316 250 280 232 258C212 236 204 196 226 176Z", "#4fc07a", "")
      + shape("M116 254C146 246 172 270 164 300C158 328 140 336 128 318C114 300 98 264 116 254Z", "#4fc07a", "") + line("M200 74V366M54 220H346M84 134Q200 178 316 134M84 306Q200 262 316 306", "#ffffff", 3, 'opacity=".35"') + dot(150, 150, 46, "#fff", 'opacity=".16"'),
     () => line("M206 60V18", "#d9a066", 8) + shape("M192 60H220L236 190H176Z", "#b9764a", edge) + shape("M176 190H236L264 320H148Z", "#c98455", edge) + shape("M148 320H264L320 460H262Q206 330 150 460H92Z", "#d99462", edge)
      + line("M182 90L228 120M230 90L184 120M170 200L246 260M242 200L166 260M154 268L258 316M258 268L154 316M140 336L180 384M272 336L232 384", "#7a4526", 6) + box(140, 312, 132, 16, "#ffd98a") + box(168, 184, 76, 13, "#ffd98a")
      + shape("M292 62C292 14 372 14 372 62C372 96 346 112 344 128H320C318 112 292 96 292 62Z", "#e8634a", edge) + shape("M318 28C308 70 318 110 326 128H338C346 110 356 70 346 28Z", "#ffe3a0", "") + line("M322 128L326 146M342 128L338 146", "#d9def7", 3) + box(321, 144, 22, 16, "#9a6a43", 'rx="3"')],
    // A clapperboard and a film reel, and a microphone with its notes.
    [() => dot(258, 150, 118, "#3b4684", edge) + [0, 1, 2, 3, 4].map(i => dot(258 + Math.cos(i * 1.2566 - 1.57) * 68, 150 + Math.sin(i * 1.2566 - 1.57) * 68, 28, "#0d1236")).join("") + dot(258, 150, 16, gold)
      + box(30, 270, 320, 190, "#f3f5ff", `rx="12" ${edge}`) + box(30, 270, 320, 46, INK) + `<g transform="rotate(-13 34 262)">${box(30, 218, 320, 46, INK, 'rx="8"')}${[0, 1, 2, 3].map(i => poly([[52 + i * 78, 262], [84 + i * 78, 262], [104 + i * 78, 220], [72 + i * 78, 220]], "#fff")).join("")}</g>`
      + [0, 1, 2, 3].map(i => poly([[52 + i * 78, 272], [84 + i * 78, 272], [104 + i * 78, 314], [72 + i * 78, 314]], "#fff")).join("") + line("M60 356H320M60 396H230", "#9aa5d8", 8) + shape("M262 380L316 412L262 444Z", "#19b5a6", ""),
     () => shape("M110 460Q200 410 290 460Z", dim, edge) + line("M200 440V330", "#8e9bd6", 18) + line("M96 190V214A104 104 0 0 0 304 214V190", "#cdd6f2", 16) + box(126, 24, 148, 270, "#dfe5fb", `rx="74" ${edge}`) + shape("M126 98A74 74 0 0 1 274 98V166H126Z", "#19b5a6", "")
      + line("M140 66H260M130 98H270M130 130H270M158 40V164M200 28V164M242 40V164", "#0b5d57", 5) + box(120, 160, 160, 18, gold) + dot(200, 228, 13, "#ff6b6b")
      + line("M352 110V36L392 26V96", gold, 10) + dot(342, 112, 15, gold) + dot(382, 98, 15, gold) + line("M36 262V196", "#ff9bd0", 9) + line("M36 196Q62 206 60 234", "#ff9bd0", 9) + dot(26, 264, 14, "#ff9bd0")],
    // A temple, and a castle.
    [() => box(20, 424, 360, 36, "#c9bfe6", edge) + box(42, 394, 316, 32, "#ded5f5", edge) + [0, 1, 2, 3, 4].map(i => box(58 + i * 64, 190, 36, 206, "#f1ebff", edge) + line(`M${70 + i * 64} 204V386M${82 + i * 64} 204V386`, "#b4a5dd", 5) + box(50 + i * 64, 180, 52, 18, "#ded5f5", edge)).join("")
      + box(36, 146, 328, 36, "#ded5f5", edge) + shape("M24 146L200 44L376 146Z", "#c9bfe6", edge) + shape("M92 132L200 70L308 132Z", "#9a68f0", "") + dot(200, 110, 17, gold),
     () => flag(72, 128, "#9a68f0") + flag(328, 128, "#9a68f0") + flag(200, 74, gold) + box(100, 260, 200, 200, "#9b8fca", edge) + [0, 1, 2, 3].map(i => box(104 + i * 52, 232, 34, 32, "#9b8fca", edge)).join("")
      + box(146, 110, 108, 160, "#b6abdf", edge) + [0, 1, 2].map(i => box(146 + i * 39, 84, 28, 30, "#b6abdf", edge)).join("") + [22, 278].map(x => box(x, 166, 100, 294, "#b6abdf", edge) + [0, 1, 2].map(i => box(x - 4 + i * 40, 136, 28, 34, "#b6abdf", edge)).join("") + box(x + 38, 226, 24, 56, "#ffd98a", 'rx="12"')).join("")
      + box(186, 152, 28, 54, "#ffd98a", 'rx="14"') + shape("M152 460V376A48 48 0 0 1 248 376V460Z", "#3a2a63", edge) + line("M176 340V460M200 330V460M224 340V460M154 390H246M154 426H246", "#1e1640", 5)],
    // Books with a quill, and a palette with brushes.
    [() => shape("M236 180C250 100 300 30 380 14C386 86 344 150 262 196Z", "#fff6df", edge) + line("M218 236Q280 120 366 30", dim, 7) + [["#e8634a", 24, 396, 340], ["#19b5a6", 52, 334, 300], [gold, 30, 272, 310], ["#9a68f0", 74, 214, 250]].map(([c, x, y, w]) => box(x, y, w, 62, c, `rx="9" ${edge}`) + box(x + w - 26, y + 9, 28, 44, "#fff6df") + line(`M${x + 34} ${y + 6}V${y + 56}M${x + 52} ${y + 6}V${y + 56}`, "#ffffff", 5, 'opacity=".55"')).join(""),
     () => line("M150 460L196 60M250 460L204 60", "#8a5a34", 16) + line("M130 400H270", "#8a5a34", 12) + line("M286 250L352 40M250 240L276 26", "#d9a066", 14) + shape("M344 46Q344 8 372 0Q376 30 362 54Z", "#e8634a", edge) + shape("M266 30Q264 -8 288 -20Q296 8 286 34Z", "#3b86eb", edge)
      + shape("M194 150C300 140 376 200 368 280C360 360 270 392 214 378C180 368 212 332 180 320C142 308 108 356 62 330C10 296 60 160 194 150Z", "#f0cf9c", edge) + [["#e8634a", 120, 222], [gold, 184, 196], ["#36b56c", 252, 204], ["#3b86eb", 310, 246], ["#9a68f0", 302, 312]].map(([c, x, y]) => dot(x, y, 25, c, 'stroke="#fff" stroke-opacity=".5" stroke-width="4"')).join("")],
    // A rocket, and a ringed planet over a telescope.
    [() => shape("M160 400Q200 470 240 400L252 460H148Z", "#ff8a3c", "") + shape("M178 396Q200 446 222 396L216 440H184Z", "#ffe07a", "") + shape("M136 280L70 356V420L142 382Z", "#e8634a", edge) + shape("M264 280L330 356V420L258 382Z", "#e8634a", edge) + shape("M200 6C262 62 280 170 262 392H138C120 170 138 62 200 6Z", "#eef2ff", edge)
      + shape("M200 6C228 32 246 66 256 108H144C154 66 172 32 200 6Z", "#3b86eb", "") + dot(200, 178, 38, "#3b86eb", `stroke="${gold}" stroke-width="10"`) + dot(188, 166, 11, "#fff", 'opacity=".7"') + box(134, 300, 132, 20, "#3b86eb") + line("M200 330V430", "#e8634a", 16) + line("M20 460V90M20 130H60M20 210H60M20 290H60M20 370H60M60 460V90", "#7f8dc8", 7),
     () => dot(236, 130, 92, "#f0a45a", edge) + line("M150 104Q236 132 324 104M146 142Q236 172 326 142", "#c9743a", 14, 'opacity=".7"') + line("M136 178C60 220 84 238 250 172C392 114 420 66 330 90", "#ffe3a0", 14) + dot(76, 60, 20, "#cdd6f2") + dot(70, 54, 5, "#98a4d4") + dot(368, 236, 12, "#7fe0ff")
      + line("M190 350L130 460M190 350L250 460M190 350V460", "#8e9bd6", 13) + `<g transform="rotate(-28 190 330)">${box(80, 300, 200, 56, "#3b86eb", `rx="10" ${edge}`)}${box(270, 290, 44, 76, "#eef2ff", `rx="8" ${edge}`)}${box(50, 312, 40, 32, gold, `rx="6" ${edge}`)}</g>`],
    // A trophy, and a football by a giant chess rook.
    [() => line("M100 90H46Q40 210 142 220M300 90H354Q360 210 258 220", gold, 22) + shape("M92 44H308C312 170 286 262 222 288H178C114 262 88 170 92 44Z", gold, edge) + shape("M120 62H164C160 160 172 230 190 270C134 240 116 160 120 62Z", "#fff3c4", 'opacity=".6"') + shape("M178 286H222L236 372H164Z", dim, edge) + box(116, 370, 168, 40, "#8a5a34", `rx="6" ${edge}`) + box(92, 408, 216, 52, "#6b4226", `rx="6" ${edge}`)
      + poly([[200,96],[214,132],[252,134],[222,158],[232,196],[200,174],[168,196],[178,158],[148,134],[186,132]], "#fff"),
     () => shape("M196 96H234V126H262V96H300V126H328V96H366V176L342 206V372L380 420V460H182V420L220 372V206L196 176Z", "#e9edff", edge) + line("M214 206H348M206 372H356", "#9aa5d8", 10) + dot(118, 354, 104, "#fff", edge) + poly([[118,306],[160,336],[144,386],[92,386],[76,336]], INK)
      + line("M118 306V254M160 336L214 318M144 386L176 434M92 386L60 434M76 336L22 318", INK, 8) + poly([[96,252],[140,252],[118,272]], INK) + poly([[218,300],[220,348],[200,330]], INK) + poly([[18,300],[16,348],[36,330]], INK)],
  ];
  // One topic's set: the stands, the big screen, the lamps and the two giants. Its edges meet any other set's edges.
  function set(n) {
    const rnd = dice(41 + n), t = topics()[n], colors = topics().map(x => x.color), out = [];
    out.push(`<defs>${fade("wall", [[0, "#1c2a78"], [1, "#0c1238"]])}${fade("ground", [[0, "#141236"], [1, "#05071a"]])}${fade("lamp", [[0, "#dfe9ff", .5], [1, "#9db9ff", 0]])}${fade("haze", [[0, t.color, 0], [1, t.color, .5]])}
      <radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".25" stop-color="#cfe0ff" stop-opacity=".35"/><stop offset="1" stop-color="#8fb0ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="aura"><stop offset="0" stop-color="${t.color}" stop-opacity=".75"/><stop offset="1" stop-color="${t.color}" stop-opacity="0"/></radialGradient></defs>`);
    for (const [x, giant] of [[14, giants[n][0]], [1506, giants[n][1]]]) out.push(`<ellipse cx="${x + 200}" cy="420" rx="250" ry="260" fill="url(#aura)"/><g transform="translate(${x} 190)">${giant()}</g>`);
    // Stands with a crowd, either side.
    out.push(shape("M0 575C160 600 330 650 470 715V1080H0Z", "#0d0f30", ""), shape("M1920 575C1760 600 1590 650 1450 715V1080H1920Z", "#0d0f30", ""));
    for (let row = 0; row < 6; row++) for (let k = 0; k < 18; k++) for (const side of [0, 1]) {
      const x = 8 + k * 27 + (row % 2) * 13 + rnd() * 5, y = 602 + row * 30 + k * 7 + rnd() * 6;
      if (x > 470) continue;
      out.push(dot(side ? 1920 - x : x, y, 10.5, ["#34367c", "#40326f", "#2c397c"][k % 3]), box((side ? 1920 - x : x) - 13, y + 10, 26, 24, "#1f2054", 'rx="9"'));
      if (rnd() < .2) out.push(dot((side ? 1920 - x : x) + 9, y - 8, 3.4, rnd() < .5 ? t.color : colors[Math.floor(rnd() * 6)]));
    }
    out.push(box(380, 668, 1160, 90, "#0a0c28"), shape("M0 745H1920V1080H0Z", "url(#ground)", ""));
    // The big screen, a little curved, with the topic's gem all over it.
    const screen = "M452 196Q960 104 1468 196V604Q960 694 452 604Z";
    out.push(shape("M428 174Q960 78 1492 174V628Q960 720 428 628Z", "#080a22", ""), shape(screen, "url(#wall)", `stroke="${t.color}" stroke-width="7"`), `<clipPath id="in"><path d="${screen}"/></clipPath><g clip-path="url(#in)"><path d="${screen}" fill="url(#haze)"/><g opacity=".5">`);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) {
      const x = 420 + c * 98 + (r % 2) * 49, y = 112 + r * 88;
      out.push(`<g transform="translate(${x} ${y}) scale(.62)" opacity="${r % 2 ? .42 : .6}">${poly(cuts[n], t.color, 'fill-opacity=".34"')}${poly(cuts[n], "none", `stroke="${t.color}" stroke-width="4"`)}</g>`);
    }
    out.push("</g></g>");
    // The rig and its lamps. It hangs from the same height at both sides, so it runs on into the next set.
    const rig = (k, low) => [k * 80, 150 + low - 404 * (k / 24) * (1 - k / 24)];
    for (const low of [0, 40]) out.push(line("M" + at(Array.from({ length:25 }, (_, k) => rig(k, low))).replace(/ /g, "L"), "#1a1f4d", 9));
    for (let k = 0; k < 24; k++) { const [x, y] = rig(k, 0), [u, v] = rig(k + 1, 0); out.push(line(`M${n1(x)} ${n1(y)}L${n1(u)} ${n1(v + 40)}M${n1(x)} ${n1(y + 40)}L${n1(u)} ${n1(v)}`, "#1a1f4d", 4)); }
    for (const [x, y, lean] of [[210,150,260],[420,118,200],[640,92,110],[1280,92,-110],[1500,118,-200],[1710,150,-260]]) out.push(poly([[x - 12, y], [x + 12, y], [x + lean + 120, 880], [x + lean - 120, 880]], "url(#lamp)", 'opacity=".5"'), dot(x, y, 60, "url(#glow)"), dot(x, y, 11, "#fff"));
    return out.join("");
  }
  // The floor from straight above, with a place for each topic. The page lays it flat and turns it.
  function floor() {
    const spin = (a, r) => [500 + Math.cos(a) * 470 * r, 500 + Math.sin(a) * 470 * r], out = [`<defs><radialGradient id="shine"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`, dot(500, 500, 498, "#2a3278"), dot(500, 500, 482, "#0a0e2e")];
    for (let n = 0; n < 6; n++) {
      const from = n * Math.PI / 3 + .025, to = (n + 1) * Math.PI / 3 - .025, arc = r => Array.from({ length:13 }, (_, k) => spin(from + (to - from) * k / 12, r)), c = topics()[n].color, mid = spin((from + to) / 2, .66);
      out.push(poly([...arc(1), ...arc(.3).reverse()], c, 'fill-opacity=".8"'), poly([...arc(1), ...arc(.93).reverse()], "#fff", 'fill-opacity=".4"'));
      out.push(`<g transform="translate(${at([mid])}) rotate(${n * 60 - 60}) scale(1.5) translate(-50 -50)">${poly(cuts[n], c, 'stroke="#fff" stroke-opacity=".8" stroke-width="4"')}${facets(n).sides}${facets(n).top}</g>`);
    }
    out.push(dot(500, 500, 130, "#0a0e2e", 'stroke="#ffe3a0" stroke-width="8"'), dot(500, 500, 470, "url(#shine)"));
    return out.join("");
  }
  // The floor turns so that the chosen topic is at the front. Topic n starts n * 60 + 30 degrees round, and the front is at 90.
  const facing = n => 60 - n * 60;
  const url = svg => "data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, "%27");
  const kept = {}, once = (key, draw) => kept[key] ||= draw();
  const cityscape = () => once("far", () => url(picture(far())));
  const wheel = () => once("floor", () => url(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">${floor()}</svg>`));
  // Each set is painted once on its own canvas. Sliding a finished picture costs next to nothing.
  const scenery = n => once("set" + n, () => {
    const canvas = document.createElement("canvas"), small = document.body.matches(".tv-level,.low-power"), image = new Image();
    canvas.width = small ? 1280 : 1920;
    canvas.height = small ? 720 : 1080;
    image.onload = () => canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    image.src = url(picture(set(n)));
    return canvas;
  });
  // The whole arena as one still picture, for the results.
  const backdrop = (n = 0) => once("whole" + n, () => {
    const own = (body, name) => body.replace(/id="(\w+)"/g, `id="$1-${name}"`).replace(/url\(#(\w+)\)/g, `url(#$1-${name})`);
    return url(picture(own(far(), "far") + own(set(n), "set") + `<ellipse cx="960" cy="914" rx="862" ry="232" fill="#05071c"/><g transform="translate(960 892) scale(1.692 .436) rotate(${facing(n)}) translate(-500 -500)">${own(floor(), "floor")}</g>`));
  });

  // Three small drawings for each round's rules.
  const word = (x, y, text, size = 22, fill = "#fff") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-family="Picnic, sans-serif">${text}</text>`;
  const tile = (x, y, w, h, fill = "#2b3a7c", more = "") => box(x, y, w, h, fill, `rx="6" stroke="#fff" stroke-opacity=".35" stroke-width="2" ${more}`);
  const GOOD = "#23a866", BAD = "#c93c45", people = ["#42d8dc", "#ff8059", "#ffda4c"];
  const who = (x, y, n, more = "") => `<g ${more}>${dot(x, y, 9, people[n], 'stroke="#fff" stroke-width="3"')}</g>`;
  const tick = (x, y, k = 1) => line(`M${x - 8 * k} ${y}L${x - 2 * k} ${y + 7 * k}L${x + 9 * k} ${y - 7 * k}`, "#fff", 5 * k), cross = (x, y, k = 1) => line(`M${x - 7 * k} ${y - 7 * k}L${x + 7 * k} ${y + 7 * k}M${x + 7 * k} ${y - 7 * k}L${x - 7 * k} ${y + 7 * k}`, "#fff", 5 * k);
  const diamond = (good = -1, crowd = true) => box(30, 6, 140, 20, "#0a1028", 'rx="5"') + word(100, 22, "?", 17, "#ffe3a0") + [[65,34],[20,62],[110,62],[65,90]].map(([x, y], i) => tile(x, y, 70, 22, i === good ? GOOD : undefined)).join("") + (crowd ? who(34, 73, 0, 'class="a"') + who(124, 73, 1, 'class="b"') + who(80, 101, 2, 'class="c"') : "");
  const watch = (x, y, r) => dot(x, y, r, "#0a1028", 'stroke="#fff" stroke-width="5"') + `<path d="M${x} ${y}V${y - r + 6}A${r - 6} ${r - 6} 0 0 1 ${n1(x + (r - 6) * .87)} ${n1(y + (r - 6) * .5)}Z" fill="#ffd257"/>` + box(x - 5, y - r - 9, 10, 7, "#fff", 'rx="2"');
  const place = (n, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${poly(cuts[n], topics()[n].color)}${facets(n).sides}${facets(n).top}</g>`;
  const badge = (x, y, text, fill, size = 20) => dot(x, y, 19, fill, 'stroke="#fff" stroke-width="4"') + word(x, y + size * .36, text, size, INK);
  const tricks = (x, y) => badge(x, y, "×2", "#ffd257") + badge(x + 46, y, "✂️", "#ff9dbb") + badge(x + 92, y, "❄️", "#8fe0ff");
  const coins = (x, y, n) => Array.from({ length:n }, (_, i) => `<ellipse cx="${x}" cy="${y - i * 11}" rx="25" ry="10" fill="#ffd257" stroke="#8a5a05" stroke-width="3"/>`).join("");
  const drawings = {
    // A picture zooming out, true or false, a flag half hidden, and answers coming one by one.
    quick:[() => tile(12, 8, 84, 48) + dot(54, 32, 15, "none", 'stroke="#ffd257" stroke-width="7"') + line("M65 43L77 53", "#ffd257", 8) + tile(104, 8, 40, 48, "#2f7de0") + tick(124, 32) + tile(148, 8, 40, 48, "#e57f28") + cross(168, 32) +
        tile(12, 64, 84, 48, "#fff") + box(12, 80, 84, 16, "#d8433f") + box(54, 64, 42, 48, "#1a2459") + word(75, 98, "?", 26, "#ffd257") + tile(104, 64, 84, 13, "#8fa6ff") + tile(104, 81, 84, 13, "#5c70c4") + tile(104, 98, 84, 13),
      () => watch(46, 40, 27) + word(136, 40, "+150", 32, "#ffd257") + word(136, 66, "+100", 20, "#b9c5f2") + tricks(54, 96),
      () => coins(38, 104, 2) + coins(100, 104, 4) + coins(162, 104, 6) + word(38, 76, "100", 21) + word(100, 54, "200", 21) + word(162, 32, "300", 21)],
    grab:[() => Array.from({ length:12 }, (_, i) => tile(18 + i % 4 * 42, 14 + Math.floor(i / 4) * 33, 37, 27, [0, 3, 5, 6, 8, 11].includes(i) ? GOOD : undefined)).join(""),
      () => tile(48, 34, 104, 56, GOOD) + who(62, 48, 0, 'class="a"') + word(106, 74, "+100", 32), () => tile(20, 34, 88, 56, BAD) + cross(64, 62, 1.5) + word(152, 58, "−50", 30, "#ff9b94") + word(152, 86, "OUT", 24)],
    close:[() => [[8,16],[70,16],[132,16],[39,46],[101,46],[8,76],[70,76],[132,76]].map(([x, y]) => tile(x, y, 58, 25) + word(x + 29, y + 19, "?", 17, "#9fb0ea")).join(""),
      () => tile(24, 24, 152, 32, "#42d8dc") + who(42, 40, 0) + word(108, 48, "YOURS", 24, INK) + tile(24, 66, 152, 32) + who(158, 82, 1, 'class="b"'), () => [["1", 150, "200"], ["2", 116, "150"], ["3", 84, "120"]].map(([n, w, p], i) => tile(24, 12 + i * 34, w, 28, ["#ffd257", "#cdd6f2", "#e39a5b"][i]) + word(42, 33 + i * 34, n, 22, INK) + word(w + (i ? 46 : -10) + (i ? 6 : 0), 33 + i * 34, p, 21, i ? "#fff" : INK)).join("")],
    topic:[() => [2, 0, 5].map((n, i) => `<g transform="rotate(${(i - 1) * 8} ${42 + i * 58} 62)">${tile(18 + i * 58, 18, 48, 84, "#1a2459")}${box(18 + i * 58, 18, 48, 15, topics()[n].color, 'rx="4"')}${place(n, 25 + i * 58, 46, .34)}</g>`).join("") + who(100, 108, 0, 'class="a"'), () => dot(100, 62, 46, "#ffd257", 'stroke="#fff" stroke-width="5"') + word(100, 82, "×2", 54, INK), () => tricks(54, 32) + coins(100, 106, 3)],
    steal:[() => diamond(), () => tile(10, 34, 66, 56, people[1]) + word(43, 70, "−150", 23, INK) + tile(124, 34, 66, 56, people[0]) + word(157, 70, "+150", 23, INK) + line("M82 62H112M104 53L114 62L104 71", "#ffd257", 6), () => tricks(54, 32) + coins(100, 106, 3)],
    final:[() => [0, 1, 2, 3, 4, 5].map(n => place(n, 22 + n % 3 * 56, 8 + Math.floor(n / 3) * 54, .46)).join(""), () => tile(10, 34, 84, 54, GOOD) + tick(52, 62, 1.5) + tile(106, 34, 84, 54, BAD) + cross(148, 62, 1.5) + who(24, 46, 0) + who(120, 46, 1),
      () => `<g transform="translate(50 10)">${crown([0, 1, 2, 3, 4, 5]).replace("<svg ", '<svg width="100" height="100" ')}</g>`],
  };
  const drawing = (kind, n) => `<svg class="qs-drawing" viewBox="0 0 200 120" aria-hidden="true">${drawings[kind][n]()}</svg>`;

  return { gem, crown, contestant, cityscape, scenery, wheel, facing, backdrop, drawing };
})();
