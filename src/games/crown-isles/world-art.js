// Scenery for the world map: peaks, woods, dunes and one landmark for most lands, with ships and beasts at sea.
// All drawn in code. It keeps clear of the armies, the names and the borders.
globalThis.RiskyIslesWorldArt = (() => {
  const INK = "#132536";
  // EDIT ME — what grows in each land (several words mix together) and the landmark that stands there. Rows are land numbers.
  const LANDS = [
    ["pine peak pine", "cabin"], ["pine", "mill"], ["pine", "cabin"], ["snow", "igloo"], ["peak cactus", ""], ["leaf", "city"],
    ["palm", "steps"], ["palm", ""], ["palm leaf", "falls"], ["peak", "steps"], ["palm leaf palm", "falls"], ["leaf grass", ""], ["peak snow", ""],
    ["grass", "light"], ["pine peak", "cabin"], ["leaf", "castle"], ["leaf", "tower"], ["leaf", "temple"], ["pine", "castle"], ["grass leaf", "mill"],
    ["dune dune palm", "tent"], ["palm", "hut"], ["dune", "pyramid"], ["palm leaf", "hut"], ["acacia", "volcano"], ["acacia grass", "hut"],
    ["pine leaf", "onion"], ["pine", "yurt"], ["pine snow", "cabin"], ["peak pine", "volcano"], ["peak", "dome"], ["grass peak", "dome"], ["dune", "city"],
    ["palm peak", "dome"], ["dune peak", "yurt"], ["leaf peak", "pagoda"], ["palm", "pagoda"], ["leaf", "pagoda"],
    ["palm", "volcano"], ["dune grass", "rock"], ["acacia", "rock"], ["peak leaf", ""],
  ];
  function tools(ctx) {
    const shape = (fill, ...points) => {
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };
    const round = (fill, x, y, rx, ry = rx, from = 0, to = Math.PI * 2) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, from, to);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };
    const box = (fill, x, y, w, h) => shape(fill, x, y, x + w, y, x + w, y + h, x, y + h);
    const pen = (...points) => {
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.stroke();
    };
    return { shape, round, box, pen };
  }
  // Every picture stands on y = 0 and is about 20 tall for scenery, 34 for a landmark.
  const PICTURES = {
    pine({ shape, box }) { box("#77502f", -1.5, -4, 3, 4); shape("#2f7a55", -7, -4, 0, -13, 7, -4); shape("#43976a", -5, -10, 0, -20, 5, -10); },
    leaf({ round, box }) { box("#77502f", -1.5, -7, 3, 7); round("#5fae4e", 0, -12, 7); round("#7cc763", -2, -14, 3.4); },
    palm({ round, pen, shape }) { pen(0, 0, 1, -7, 3, -13); for (const [x, y] of [[-6, -13], [-3, -19], [8, -19], [12, -13]]) shape("#4fae5c", 3, -14, x, y - 2, x, y + 2); round("#c68a45", 3, -13, 1.8); },
    acacia({ round, pen }) { pen(0, 0, 0, -8, -5, -12); pen(0, -8, 5, -12); round("#8fa845", 0, -13, 10, 3.6); },
    cactus({ box }) { box("#4d9a58", -2, -17, 4, 17); box("#4d9a58", -8, -12, 3, 7); box("#4d9a58", -8, -7, 6, 3); box("#4d9a58", 5, -14, 3, 6); box("#4d9a58", 2, -10, 6, 3); },
    grass({ pen }) { pen(-6, 0, -8, -7); pen(-2, 0, -2, -9); pen(2, 0, 5, -8); pen(6, 0, 10, -5); },
    dune({ round }) { round("#edc877", 5, 0, 9, 6, Math.PI, 0); round("#f7dc95", -4, 0, 10, 8, Math.PI, 0); },
    snow({ round, shape }) { round("#dff1f8", 5, 0, 8, 5, Math.PI, 0); shape("#f6fcff", -11, 0, -4, -13, 2, 0); },
    peak({ shape }) { shape("#6d7885", 0, 0, 8, -14, 16, 0); shape("#8b96a1", -12, 0, -1, -21, 10, 0); shape("#f6fbff", -5, -13.4, -1, -21, 3, -13.4, 0, -11.5, -2, -14); },
    // Landmarks
    cabin({ shape, box }) { box("#a8683a", -12, -13, 24, 13); shape("#6b3b28", -16, -12, 0, -26, 16, -12); box("#ffd977", -3, -9, 6, 9); box("#77838f", 6, -27, 4, 9); },
    mill({ shape, pen, round }) { shape("#f1e6cd", -8, 0, -5, -20, 5, -20, 8, 0); shape("#a8483a", -7, -19, 0, -28, 7, -19); for (const [x, y] of [[11, 9], [-9, 11], [-11, -9], [9, -11]]) { pen(0, -20, x, y - 20); shape("#fffbe8", x * .3, y * .3 - 20, x, y - 20, x - y * .3, y + x * .3 - 20); } round("#77502f", 0, -20, 2); },
    igloo({ round, pen, box }) { round("#f2fbff", 0, 0, 16, 18, Math.PI, 0); pen(-15, -6, 15, -6); pen(-11, -12, 11, -12); round("#30576d", 0, 0, 5, 8, Math.PI, 0); },
    city({ box, shape }) { box("#8fa9bc", -16, -18, 9, 18); box("#c4d3dc", -6, -29, 9, 29); shape("#c4d3dc", -4, -29, -1.5, -38, 1, -29); box("#7793a8", 4, -23, 11, 23); for (let y = -25; y < -4; y += 5) box("#ffe28a", -4, y, 5, 1.4); },
    steps({ box }) { for (let i = 0; i < 4; i++) box(i % 2 ? "#d9b878" : "#c69f5d", -18 + i * 4, -6 - i * 6, 36 - i * 8, 6); box("#efdcae", -3, -30, 6, 30); box("#8c6637", -5, -31, 10, 7); },
    falls({ shape, round, pen }) { shape("#5d8a4b", -18, 0, -16, -22, 16, -22, 18, 0); shape("#a7e4f6", -7, 0, -6, -22, 6, -22, 7, 0); pen(-2, -18, -2, -4); pen(3, -16, 3, -5); round("#e9fbff", 0, 0, 12, 4); },
    light({ shape, box, round }) { shape("#fffaf0", -6, 0, -4, -25, 4, -25, 6, 0); shape("#d8443c", -5.4, -8, -4.8, -15, 4.8, -15, 5.4, -8); box("#ffe27a", -4, -31, 8, 6); shape("#d8443c", -6, -31, 0, -37, 6, -31); },
    castle({ box, shape, round }) { box("#c3bba9", -12, -15, 24, 15); for (const x of [-17, 9]) { box("#d8d1c0", x, -22, 8, 22); shape("#b8483f", x - 2, -22, x + 4, -33, x + 10, -22); } round("#5b4632", 0, 0, 4, 8, Math.PI, 0); for (const x of [-7, -2, 3]) box("#c3bba9", x, -18, 4, 4); },
    tower({ shape, pen }) { shape("#a9713f", -13, 0, -3, -20, -1, -38, 1, -38, 3, -20, 13, 0, 8, 0, 0, -10, -8, 0); pen(-7, -11, 7, -11); pen(-4, -19, 4, -19); },
    temple({ shape, box }) { box("#efe7d3", -17, -4, 34, 4); for (const x of [-14, -6.6, 1, 9]) box("#fffaf0", x, -18, 5, 14); shape("#efe7d3", -18, -18, 0, -29, 18, -18); },
    tent({ shape }) { shape("#e8c27a", -17, 0, -4, -22, 10, 0); shape("#b8483f", -4, -22, 10, 0, 17, -3); shape("#4a3226", -8, 0, -4, -12, 0, 0); },
    hut({ box, shape }) { box("#d8a765", -10, -13, 20, 13); shape("#a97a3a", -16, -11, 0, -28, 16, -11); box("#4a3226", -3, -9, 6, 9); },
    pyramid({ shape, pen }) { shape("#c79c55", 6, 0, 17, -17, 28, 0); shape("#f0cf86", -20, 0, -2, -29, 6, 0); shape("#c79c55", -2, -29, 16, 0, 6, 0); pen(-15, -8, 4, -8); pen(-9, -18, 1, -18); },
    volcano({ shape, round }) { round("#dfe6ea", 2, -34, 6, 4); round("#f4f7f9", -3, -31, 5, 3.4); shape("#6b5a57", -20, 0, -5, -26, 5, -26, 20, 0); shape("#ff7a3d", -5, -26, 5, -26, 3, -18, 0, -21, -3, -13); },
    onion({ box, shape, round }) { for (const [x, h, c] of [[-13, 12, "#43976a"], [13, 12, "#e2a83b"], [0, 20, "#d8443c"]]) { box("#f7eedb", x - 5, -h, 10, h); round(c, x, -h - 5, 6.4, 6); shape(c, x - 4, -h - 9, x, -h - 18, x + 4, -h - 9); } },
    yurt({ box, round, shape }) { shape("#e2d5bb", -16, -13, 0, -24, 16, -13); box("#fbf4e2", -15, -13, 30, 13); box("#c8493f", -15, -13, 30, 3); box("#c97a35", -3.5, -9, 7, 9); },
    dome({ box, round, shape }) { box("#f8f3e6", -13, -12, 26, 12); round("#5bb6c9", 0, -13, 9, 11, Math.PI, 0); shape("#f2bd48", -1.5, -23, 0, -31, 1.5, -23); for (const x of [-18, 14]) { box("#f8f3e6", x, -24, 4, 24); round("#f2bd48", x + 2, -25, 2.8, 4); } round("#30576d", 0, 0, 4, 8, Math.PI, 0); },
    pagoda({ box, shape }) { for (let i = 0; i < 3; i++) { const w = 12 - i * 3, y = -i * 11; box("#f7e7c8", -w + 3, y - 8, w * 2 - 6, 8); shape("#c33f3a", -w - 4, y - 7, -w + 2, y - 13, w - 2, y - 13, w + 4, y - 7); } box("#f2bd48", -1, -42, 2, 7); },
    rock({ shape }) { shape("#c4623a", -20, 0, -16, -11, -7, -15, 9, -14, 17, -9, 21, 0); shape("#dd7d4c", -16, -11, -7, -15, 9, -14, 4, -10); },
  };
  let places; // worked out once: [land, picture, x, y, size]
  function plan(paths, centers, names) {
    const W = 900, canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = 500;
    const ctx = canvas.getContext("2d", { willReadFrequently:true });
    ctx.scale(.5, .5);
    // Each land in its own shade of red, so a colour says whose ground a point is.
    paths.forEach((p, i) => { ctx.fillStyle = `rgb(${(i + 1) * 5},0,0)`; ctx.fill(p, "evenodd"); });
    const data = ctx.getImageData(0, 0, W, 500).data;
    const own = (x, y, i) => { const at = (Math.round(y / 2) * W + Math.round(x / 2)) * 4; return data[at] === (i + 1) * 5 && data[at + 3] === 255; };
    const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
    const free = (x, top, bottom, half, i) => {
      for (const px of [x - half, x, x + half]) for (const py of [top, (top + bottom) / 2, bottom]) if (!own(px, py, i)) return false;
      return centers.every(([cx, cy], n) => !(Math.abs(x - cx) < 27 + half && bottom > cy - 27 && top < cy + 27) &&
        !(Math.abs(x - cx) < Math.min(66, names[n].length * 5.6) + half && bottom > cy + 25 && top < cy + 50));
    };
    const list = [];
    paths.forEach((path, i) => {
      const [grows, landmark] = LANDS[i], kinds = grows.split(" "), [cx, cy] = centers[i], spots = [];
      for (let y = Math.max(20, cy - 330); y < Math.min(980, cy + 330); y += 9) for (let x = Math.max(20, cx - 330); x < Math.min(1780, cx + 330); x += 9)
        if (own(x, y, i)) spots.push([x + hash(x, y) * 5, y + hash(y, x) * 5]);
      const mine = [];
      const clear = (x, y, gap) => mine.every(([, , a, b]) => Math.hypot(x - a, (y - b) * 1.2) > gap);
      const near = spots.slice().sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
      const home = landmark && (near.find(([x, y]) => free(x, y - 38, y + 3, 20, i)) || near.find(([x, y]) => free(x, y - 27, y + 2, 13, i)));
      if (home) mine.push([i, landmark, home[0], home[1], free(home[0], home[1] - 38, home[1] + 3, 20, i) ? 1 : .7]);
      const mixed = spots.sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1]));
      for (const [x, y] of mixed) {
        if (mine.length > 13) break;
        if (free(x, y - 21, y + 2, 10, i) && clear(x, y, home && mine.length && Math.hypot(x - home[0], y - home[1]) < 46 ? 46 : 31))
          mine.push([i, kinds[Math.floor(hash(x, i) * kinds.length)], x, y, .85 + hash(y, i) * .3]);
      }
      list.push(...mine);
    });
    return list.sort((a, b) => a[3] - b[3]);
  }
  function put(ctx, picture, x, y, size, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * flip, size);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    picture(tools(ctx), ctx);
    ctx.restore();
  }
  const SEA = {
    ship({ shape, pen, round }) { pen(0, -4, 0, -34); pen(-13, -4, -13, -26); shape("#fff5dc", -1, -31, 13, -24, -1, -9); shape("#fff5dc", 1, -29, -10, -20, 1, -9); shape("#ffe2b0", -14, -24, -23, -16, -14, -9); shape("#d8443c", 0, -34, 9, -37, 0, -40); shape("#8a5230", -24, -7, 20, -7, 14, 4, -17, 4); round("#ffd977", -8, -2, 1.6); round("#ffd977", 0, -2, 1.6); round("#ffd977", 8, -2, 1.6); },
    whale({ round, shape, pen }) { shape("#4a83a8", 18, -4, 31, -17, 34, -9, 41, -8, 22, 3); round("#4a83a8", 0, 0, 25, 13, Math.PI, 0); round("#d9edf5", -4, 0, 18, 4, 0, Math.PI); round("#fff", -14, -5, 1.8); pen(-6, -14, -8, -23, -14, -25); pen(-6, -14, -4, -23, 2, -25); },
    serpent({ round, shape }, ctx) { for (const x of [26, 6]) { ctx.beginPath(); ctx.arc(x, 0, 8, Math.PI, 0); ctx.lineWidth = 9; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = "#4fae7d"; ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; } shape("#4fae7d", -18, 0, -19, -20, -31, -20, -32, -26, -20, -31, -11, -26, -10, 0); round("#fff", -20, -26, 2); shape("#e2a83b", -11, -26, -5, -24, -11, -20); shape("#d8443c", -31, -21, -38, -19, -32, -19); },
    berg({ shape }) { shape("#eaf8ff", -20, 0, -12, -19, -4, -13, 5, -27, 19, 0); shape("#a9dbee", 5, -27, 19, 0, 4, 0); },
    turtle({ round }) { for (const [x, y] of [[-11, -6], [11, -6], [-10, 7], [10, 7]]) round("#7cc78c", x, y, 5, 3); round("#7cc78c", 0, -13, 4, 5); round("#8a7a3f", 0, 0, 11, 10); round("#b8a558", 0, 0, 5, 5); },
    wave(_, ctx) { ctx.strokeStyle = "#a7e0f266"; ctx.lineWidth = 2; ctx.beginPath(); for (const x of [-14, 0, 14]) ctx.arc(x, 0, 7, Math.PI, 0); ctx.stroke(); },
  };
  // EDIT ME — what swims and sails where on the 1800 x 1000 chart: picture, x, y, size and 1 or -1 for the way it faces.
  const AFLOAT = [["ship", 330, 640, 1.15, 1], ["whale", 185, 735, 1.15, 1], ["serpent", 790, 665, 1, 1], ["ship", 690, 372, .8, -1], ["ship", 1195, 575, .9, -1],
    ["whale", 1610, 905, .9, -1], ["turtle", 1600, 500, .95, 1], ["turtle", 400, 800, .8, 1], ["berg", 905, 948, 1.1, 1], ["berg", 330, 945, .9, -1], ["berg", 1190, 950, .8, 1], ["serpent", 1710, 590, .75, -1],
    ...[[90, 360], [230, 430], [110, 560], [420, 720], [150, 870], [300, 860], [640, 520], [700, 860], [850, 890], [1010, 860], [1150, 660], [1390, 720], [1380, 890], [1500, 950], [1700, 470], [1650, 690], [600, 330]].map(([x, y]) => ["wave", x, y, 1, 1])];
  return {
    sea(ctx) { for (const [kind, x, y, size, flip] of AFLOAT) put(ctx, SEA[kind], x, y, size, flip); },
    scenery(ctx, paths, centers, names) {
      places ||= plan(paths, centers, names);
      for (const [, kind, x, y, size] of places) put(ctx, PICTURES[kind], x, y, size);
    },
  };
})();
