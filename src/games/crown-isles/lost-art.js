// The Lost Isles as the TV paints them: sea monsters, whirlpools and scenery for every realm. All drawn in code.
// The rules and the phones never need this file.
globalThis.RiskyIslesLostArt = (() => {
  const ink = "#12243a";
  const { whirlpools } = RiskyIslesLost;
  // The same map every time, so nothing jumps about between matches.
  const seeded = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
  // Everything is inked like an old sea chart: pale brass on dark, with only a trace of its own colour.
  const inked = new Map();
  function engrave(hex) {
    if (hex.length < 7 || hex === ink) return hex === "#fff" ? "#f2e3bd" : hex;
    if (!inked.has(hex)) {
      const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), light = (rgb[0] * .3 + rgb[1] * .59 + rgb[2] * .11) / 255;
      inked.set(hex, "#" + rgb.map((v, i) => Math.round(v * .3 + .7 * ([26, 40, 58][i] + ([240, 214, 160][i] - [26, 40, 58][i]) * light)).toString(16).padStart(2, "0")).join(""));
    }
    return inked.get(hex);
  }
  function draw(ctx, x, y, k, parts) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineJoin = ctx.lineCap = "round";
    for (const [path, fill, stroke = ink, width = 2.4] of parts) {
      const p = new Path2D(path);
      if (stroke) { ctx.strokeStyle = engrave(stroke); ctx.lineWidth = width; ctx.stroke(p); }
      if (fill) { ctx.fillStyle = engrave(fill); ctx.fill(p); }
    }
    ctx.restore();
  }
  // Little pictures about 28 units across that stand on 0,0. Some lands have a landmark of their own.
  const pictures = {
    ice:[[["M-15 0L-3 -24L3 -17L8 -21L17 0Z", "#a9c9dd"], ["M-3 -24L-10 -10L-4 -13L0 -8L3 -17Z M8 -21L5 -11L10 -13L13 -8Z", "#ffffff", null]],
      [["M-2 0V-4M0 -26L10 -4H-10Z", "#6d93a8"], ["M0 -26L5 -15L0 -17L-5 -15Z M-7 -10L0 -13L7 -10L9 -5H-9Z", "#ffffff", null]]],
    fire:[[["M-16 0L-4 -23L4 -23L16 0Z", "#5a3b44"], ["M-4 -23L-7 -16L-3 -12L0 -17L3 -9L6 -17L4 -23Z", "#ff7a3c", null]],
      [["M-12 0L-6 -17L0 -9L6 -22L13 0Z", "#6b4950"], ["M6 -22L3 -13L8 -9L10 -10Z", "#a77b77", null]]],
    wood:[[["M0 0V-6", null, "#4a2f22", 5], ["M0 -28L9 -13H5L12 -4H-12L-5 -13H-9Z", "#2f7a4d"], ["M0 -28L-9 -13H-5L-12 -4H-3Z", "#4d9c63", null]],
      [["M0 0V-10", null, "#4a2f22", 5], ["M-3 -28C6 -32 15 -25 12 -17C17 -11 9 -5 2 -7C-6 -3 -14 -8 -12 -15C-16 -23 -10 -29 -3 -28Z", "#3f8f4f"], ["M-4 -24C-10 -22 -10 -16 -6 -13", null, "#8fd07f", 3]]],
    farm:[[["M-11 0V-10H11V0Z", "#f3e2bb"], ["M-15 -9L0 -22L15 -9Z", "#b5523c"], ["M-3 0V-7H3V0Z", "#5f4330", null]],
      [["M-14 0Q0 -12 14 0Z", "#e4c35a"], ["M-7 -3V-15M0 -5V-18M7 -3V-15", null, "#9d7a22", 3]],
      [["M0 0V-8", null, "#4a2f22", 4], ["M0 -25C10 -25 13 -15 9 -9C5 -5 -5 -5 -9 -9C-13 -15 -10 -25 0 -25Z", "#7cab4a"]]],
    sand:[[["M-17 0Q-7 -15 2 -4Q9 -13 17 0Z", "#f0cf8a"], ["M-13 -2Q-7 -9 -2 -3", null, "#c79a4e", 2]],
      [["M-3 0V-22Q0 -27 3 -22V0ZM-11 -16V-11Q-11 -8 -3 -8M11 -19V-13Q11 -10 3 -10", "#5d9a5b", ink, 2.4], ["M-11 -16V-11Q-11 -8 -4 -8M11 -19V-13Q11 -10 4 -10", null, "#5d9a5b", 4]]],
    crystal:[[["M-13 0L-16 -13L-9 -20L-3 -12L-4 0ZM3 0L4 -10L11 -15L15 -8L12 0Z", "#8f86e6"], ["M-6 0L-8 -20L0 -31L8 -20L6 0Z", "#c3b8ff"], ["M0 -31L8 -20L6 0H1Z", "#8f86e6", null], ["M-4 -18L0 -25", null, "#ffffff", 2.4]],
      [["M-10 0L-12 -9L-5 -15L1 -8L0 0Z", "#7fd6e8"], ["M1 0L0 -15L7 -22L13 -13L11 0Z", "#c8f5ff"], ["M7 -22L13 -13L11 0H7Z", "#7fd6e8", null]]],
    fen:[[["M-4 0Q-2 -8 -4 -14H4Q2 -8 5 0Z", "#f1e4c6"], ["M-15 -12Q-13 -29 0 -29Q13 -29 15 -12Q0 -7 -15 -12Z", "#c65b8a"], ["M-7 -19a3 3 0 1 0 .1 0ZM3 -24a3 3 0 1 0 .1 0ZM9 -17a2.500 2.500 0 1 0 .1 0Z", "#ffe3f0", null]],
      [["M-9 0Q-7 -14 -10 -22M0 0V-25M8 0Q7 -12 11 -18", null, ink, 5.5], ["M-9 0Q-7 -14 -10 -22M0 0V-25M8 0Q7 -12 11 -18", null, "#7fa05a", 2.6], ["M0 -28V-19M-10 -25V-17M11 -21V-14", null, "#7a4a2b", 5]],
      [["M-16 -3Q0 -11 16 -3Q0 5 -16 -3Z", "#3f8c86"], ["M-8 -4Q-3 -7 2 -4", null, "#b8f0dc", 2]]],
    palm:[[["M0 0Q4 -10 1 -20", null, ink, 7], ["M0 0Q4 -10 1 -20", null, "#a9773f", 4], ["M1 -20Q-7 -30 -16 -20Q-9 -23 -8 -15Q-3 -19 1 -20Q5 -19 9 -14Q11 -22 18 -18Q10 -31 1 -20Z", "#4fae62"]]],
  };
  const landmarks = {
    // A smoking volcano, a castle, a pyramid with an eye, an old tree, a skull, a crystal spire and a giant toadstool.
    15:[0, -25, .95, [["M-22 0L-26 -16L-15 -27L-7 -14V0ZM8 0L9 -19L18 -26L25 -13L21 0Z", "#8f86e6"], ["M-10 0L-13 -32L0 -50L13 -32L10 0Z", "#d5ccff"], ["M0 -50L13 -32L10 0H2Z", "#9d92f0", null], ["M-7 -28L0 -40", null, "#ffffff", 3]]],
    41:[0, -25, .95, [["M-8 0Q-4 -12 -7 -24H8Q4 -12 10 0Z", "#f1e4c6"], ["M-29 -21Q-26 -52 0 -52Q26 -52 29 -21Q0 -11 -29 -21Z", "#d2517d"], ["M-14 -34a5 5 0 1 0 .1 0ZM3 -44a5 5 0 1 0 .1 0ZM16 -32a4.500 4.500 0 1 0 .1 0Z", "#ffe9f3", null]]],
    8:[0, -25, .95, [["M4 -34Q-10 -44 2 -52Q-8 -62 8 -68Q24 -66 18 -56Q28 -46 14 -40Q10 -34 4 -34Z", "#4b4152"], ["M-26 0L-8 -32H12L28 0Z", "#5c343c"],
      ["M-8 -32L-12 -22L-5 -16L-2 -23L3 -10L7 -22L13 -16L12 -32Z", "#ff6a2e"], ["M-4 -32H8L4 -27Z", "#ffd34d", null]]],
    29:[0, -25, .72, [["M-22 0V-26H-12V-17H-6V-34H6V-17H12V-26H22V0Z", "#e9dfc8"], ["M-25 -25L-17 -39L-9 -25ZM9 -25L17 -39L25 -25ZM-9 -33L0 -51L9 -33Z", "#4c6fae"], ["M-4 0V-9Q0 -14 4 -9V0Z", "#5f4330", null]]],
    37:[0, -24, 1, [["M-26 0L0 -36L26 0Z", "#e9bd62"], ["M0 -36L26 0H6Z", "#bb8b3c", null], ["M-8 -13Q0 -21 8 -13Q0 -6 -8 -13Z", "#fff6da", ink, 1.6], ["M0 -15.500a2.500 2.500 0 1 0 .1 0Z", ink, null]]],
    19:[0, -24, .92, [["M-5 0Q0 -8 -5 -20H7Q2 -8 8 0Z", "#6b4529"], ["M-4 -44C10 -52 26 -42 22 -30C32 -20 18 -10 4 -15C-10 -8 -28 -16 -21 -28C-28 -40 -16 -48 -4 -44Z", "#2f7a4d"], ["M-10 -36C-16 -32 -14 -26 -8 -24M8 -38C14 -36 14 -30 10 -27", null, "#8fd07f", 3]]],
    45:[-42, 14, 1, [["M-15 -20C-15 -38 15 -38 15 -20Q15 -12 8 -10V0H-8V-10Q-15 -12 -15 -20Z", "#f4ead2"], ["M-9 -21a4 4.500 0 1 0 8 0a4 4.500 0 1 0 -8 0ZM1 -21a4 4.500 0 1 0 8 0a4 4.500 0 1 0 -8 0ZM0 -15L-2 -11H2Z", ink, null], ["M-3 0V-6M3 0V-6", null, ink, 1.8]]],
  };
  // Scenery goes anywhere in a land but under its armies and its name.
  let spots;
  function place(paths) {
    const probe = document.createElement("canvas").getContext("2d");
    return paths.map((path, id) => {
      const land = RiskyIslesLost.territories[id], [cx, cy] = land.center, random = seeded(id * 977 + 13), found = [];
      const inside = (x, y) => [[-17,2],[17,2],[-9,-27],[9,-27],[0,9]].every(([a,b]) => probe.isPointInPath(path, x + a, y + b, "evenodd"));
      const mark = landmarks[id];
      if (mark) found.push({ x:cx + mark[0], y:cy + mark[1], k:mark[2], art:mark[3], room:42 });
      for (let tries = 0; tries < 900 && found.length < 15; tries++) {
        const x = cx + (random() - .5) * 420, y = cy + (random() - .5) * 340;
        if (Math.abs(x - cx) < 66 && y > cy + 14 && y < cy + 68 || Math.hypot(x - cx, y - 12 - cy) < 40 || !inside(x, y) ||
          found.some(f => Math.hypot(f.x - x, (f.y - y) * 1.25) < (f.room || 27))) continue;
        const set = pictures[RiskyIslesLost.continents[land.continent].terrain];
        found.push({ x, y, k:.74 + random() * .26, art:set[Math.floor(random() * set.length)] });
      }
      return found.sort((a, b) => a.y - b.y);
    });
  }
  function scenery(ctx, paths) {
    spots ||= place(paths);
    spots.flat().forEach(({ x, y, k, art }) => draw(ctx, x, y, k, art));
  }
  function whirl(ctx, x, y, r = 46) {
    ctx.save();
    ctx.translate(x, y);
    const pool = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    pool.addColorStop(0, "#04121f");
    pool.addColorStop(.55, "#0d4a66");
    pool.addColorStop(1, "#0d4a6600");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.lineCap = "round";
    for (let arm = 0; arm < 4; arm++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      for (let t = 0; t < 1; t += .04) ctx.lineTo(Math.cos(t * 4.4) * (6 + t * (r - 8)), Math.sin(t * 4.4) * (6 + t * (r - 8)));
      ctx.strokeStyle = arm % 2 ? "#8ff0ea" : "#e9fffb";
      ctx.lineWidth = r / 13;
      ctx.stroke();
    }
    ctx.restore();
  }
  const ship = (sail, mark) => [["M-30 12H30Q26 30 12 30H-14Q-27 28 -30 12Z", "#8a532f"], ["M-24 19H25", null, "#d99b58", 2.500], ["M-2 12V-40M-2 -40L12 -35L-2 -31", mark],
    ["M-22 6Q-14 -12 -22 -30Q0 -36 16 -28Q24 -10 16 6Q-2 0 -22 6Z", sail], ["M-10 -14H6M-2 -22V-6", null, mark, 4]];
  const serpent = [["M-92 14Q-84 -44 -58 -42Q-34 -40 -30 14M-12 14Q-4 -26 16 -26Q36 -26 42 14M60 14Q66 -12 80 -12Q92 -12 98 14", null, ink, 25],
    ["M-92 14Q-84 -44 -58 -42Q-34 -40 -30 14M-12 14Q-4 -26 16 -26Q36 -26 42 14M60 14Q66 -12 80 -12Q92 -12 98 14", null, "#48b58a", 19],
    ["M-92 14Q-84 -40 -58 -38M-12 14Q-4 -22 16 -22M60 14Q66 -9 80 -8", null, "#a4ecb8", 5],
    ["M-104 8Q-130 -2 -140 -30Q-146 -52 -126 -58Q-108 -62 -100 -48L-84 -42Q-80 -32 -92 -30L-106 -30Q-102 -14 -86 0Z", "#48b58a"],
    ["M-126 -58L-134 -74L-117 -64ZM-140 -34L-154 -40L-143 -22Z", "#f2b04c"], ["M-120 -46L-108 -41L-117 -39Z", "#ffcf6a", ink, 2],
    ["M-112 16Q-92 8 -72 16T-32 16T8 16T48 16T104 16", null, "#bdf3f0", 5]];
  const kraken = [["M-30 6C-40 -20 -40 -44 -22 -62Q0 -86 22 -62C40 -44 40 -20 30 6Z", "#a65a9c"], ["M-18 -56Q-28 -40 -24 -18M0 -70V-46M-9 -64L-7 -48M9 -64L7 -48", null, "#e2a6d6", 3],
    ["M-24 -26Q-12 -30 -5 -16Q-18 -10 -24 -26ZM24 -26Q12 -30 5 -16Q18 -10 24 -26Z", "#ffcf6a"], ["M-14 -26V-14M14 -26V-14", null, ink, 3],
    ["M-36 10Q-70 -4 -66 -36Q-62 -54 -48 -46M36 10Q70 -4 66 -36Q62 -54 48 -46M-54 14Q-98 10 -100 -16M54 14Q98 10 100 -16", null, ink, 16],
    ["M-36 10Q-70 -4 -66 -36Q-62 -54 -48 -46M36 10Q70 -4 66 -36Q62 -54 48 -46M-54 14Q-98 10 -100 -16M54 14Q98 10 100 -16", null, "#a65a9c", 11],
    ["M-108 16Q-90 8 -72 16T-36 16T0 16T36 16T72 16T108 16", null, "#bdf3f0", 5]];
  function sea(ctx) {
    whirlpools.forEach(([x, y]) => whirl(ctx, x, y));
    draw(ctx, 1200, 880, .8, serpent);
    draw(ctx, 1552, 892, .74, kraken);
    draw(ctx, 598, 330, .72, ship("#fff1d2", "#c8463c"));
    draw(ctx, 1155, 455, .6, ship("#2b2f45", "#f4ead2"));
    ctx.strokeStyle = "#a9f0ea66";
    ctx.lineWidth = 2.4;
    const random = seeded(5);
    for (let k = 0; k < 90; k++) {
      const x = 40 + random() * 1720, y = 40 + random() * 920;
      ctx.beginPath();
      ctx.moveTo(x - 13, y);
      ctx.quadraticCurveTo(x - 6, y - 7, x, y);
      ctx.quadraticCurveTo(x + 6, y - 7, x + 13, y);
      ctx.stroke();
    }
  }
  return { sea, scenery, whirl, water:["#1f7486", "#164c6c", "#151f49"], compass:[1392, 880, .6],
    names:[["S E A   O F   W H I S P E R S", 1232, 372], ["S E R P E N T ’ S   D E E P", 1200, 938], ["K R A K E N ’ S   B E D", 1552, 950]] };
})();
