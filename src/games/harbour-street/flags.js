// Country flags for the Oligopoly board, drawn on a canvas. Windows has no flag emoji, and pictures
// would have to be downloaded. Emblems are simplified so that they still read when a flag is small.
globalThis.GamesBoardFlags = (() => {
  const RATIO = 1.5;
  // Every painter works on a 150 × 100 flag.
  const rows = (...bands) => ctx => {
    const total = bands.reduce((sum, [, size]) => sum + size, 0);
    let y = 0;
    for (const [color, size] of bands) {
      ctx.fillStyle = color;
      ctx.fillRect(0, y, 150, size / total * 100 + .5);
      y += size / total * 100;
    }
  };
  const columns = (...bands) => ctx => {
    const total = bands.reduce((sum, [, size]) => sum + size, 0);
    let x = 0;
    for (const [color, size] of bands) {
      ctx.fillStyle = color;
      ctx.fillRect(x, 0, size / total * 150 + .5, 100);
      x += size / total * 150;
    }
  };
  const fill = color => rows([color, 1]);
  const shape = (color, ...points) => ctx => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
  };
  const disc = (color, x, y, r) => ctx => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const box = (color, x, y, w, h) => ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const star = (color, x, y, r, points = 5, inner = .4, turn = 0) =>
    shape(color, ...Array.from({ length:points * 2 }, (_, i) => {
      const a = turn - Math.PI / 2 + i * Math.PI / points, d = i % 2 ? r * inner : r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }));
  // Crosses of the Nordic and union kind.
  const cross = (color, x, y, wide) => ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(x - wide / 2, 0, wide, 100);
    ctx.fillRect(0, y - wide / 2, 150, wide);
  };
  const saltire = (color, wide) => ctx => {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(-10, -6.7); ctx.lineTo(160, 106.7);
    ctx.moveTo(160, -6.7); ctx.lineTo(-10, 106.7);
    ctx.stroke();
  };
  const union = [fill("#012169"), saltire("#ffffff", 19), saltire("#c8102e", 7), cross("#ffffff", 75, 50, 32), cross("#c8102e", 75, 50, 19)];
  const andes = [["#ffd100", 2], ["#0a3a8c", 1], ["#ce1126", 1]];
  // Three short bars, as in the corners of South Korea's flag.
  const bars = (x, y, turn, broken) => ctx => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.fillStyle = "#15171a";
    for (const k of [0, 1, 2]) {
      ctx.fillRect(-11, -7 + k * 5.5, 22, 3.6);
      if (broken[k]) ctx.clearRect(-1.4, -7.4 + k * 5.5, 2.8, 4.4);
    }
    ctx.restore();
  };

  const flags = {
    Latvia:[rows(["#9e3039", 2], ["#ffffff", 1], ["#9e3039", 2])],
    Bulgaria:[rows(["#ffffff", 1], ["#00966e", 1], ["#d62612", 1])],
    Tunisia:[fill("#e70013"), disc("#ffffff", 75, 50, 27), disc("#e70013", 75, 50, 20), disc("#ffffff", 81, 50, 16), star("#e70013", 82, 50, 11, 5, .4, -Math.PI / 2)],
    Morocco:[fill("#c1272d"), star("#006233", 75, 51, 27), star("#c1272d", 75, 51, 17)],
    Egypt:[rows(["#ce1126", 1], ["#ffffff", 1], ["#15171a", 1]), shape("#c09300", [66, 40], [75, 45], [84, 40], [82, 58], [78, 61], [72, 61], [68, 58])],
    Ecuador:[rows(...andes), disc("#7a4a20", 75, 50, 17), disc("#7fc4ea", 75, 51, 12), shape("#ffffff", [65, 58], [75, 44], [85, 58]), shape("#5b3a22", [54, 34], [75, 41], [96, 34], [82, 28], [68, 28])],
    Peru:[columns(["#d91023", 1], ["#ffffff", 1], ["#d91023", 1])],
    Colombia:[rows(...andes)],
    Portugal:[columns(["#046a38", 2], ["#da291c", 3]), disc("#ffe900", 60, 50, 20), shape("#da291c", [49, 38], [71, 38], [71, 54], [60, 64], [49, 54]), shape("#ffffff", [53, 42], [67, 42], [67, 53], [60, 59], [53, 53]), disc("#002d72", 60, 49, 4)],
    Czechia:[rows(["#ffffff", 1], ["#d7141a", 1]), shape("#11457e", [0, 0], [75, 50], [0, 100])],
    Austria:[rows(["#c8102e", 1], ["#ffffff", 1], ["#c8102e", 1])],
    Vietnam:[fill("#da251d"), star("#ffff00", 75, 52, 31)],
    Philippines:[rows(["#0038a8", 1], ["#ce1126", 1]), shape("#ffffff", [0, 0], [86, 50], [0, 100]), star("#fcd116", 28, 50, 18, 8, .5), disc("#fcd116", 28, 50, 8), star("#fcd116", 9, 15, 6), star("#fcd116", 9, 85, 6), star("#fcd116", 71, 50, 6)],
    Thailand:[rows(["#a51931", 1], ["#f4f5f8", 1], ["#2d2a4a", 2], ["#f4f5f8", 1], ["#a51931", 1])],
    "South Korea":[bars(35, 24, -.98, [0, 0, 0]), bars(115, 76, -.98, [1, 1, 1]), bars(115, 24, .98, [0, 1, 0]), bars(35, 76, .98, [1, 0, 1]),
      ctx => { ctx.globalCompositeOperation = "destination-over"; fill("#ffffff")(ctx); ctx.globalCompositeOperation = "source-over"; },
      ctx => {
        ctx.save();
        ctx.translate(75, 50);
        ctx.rotate(.59);
        for (const [color, from, to, x] of [["#cd2e3a", Math.PI, 0, -12], ["#0047a0", 0, Math.PI, 12]]) {
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(0, 0, 24, from, to); ctx.fill();
        }
        ctx.fillStyle = "#cd2e3a"; ctx.beginPath(); ctx.arc(-12, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0047a0"; ctx.beginPath(); ctx.arc(12, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }],
    Australia:[fill("#012169"), ctx => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 75, 50); ctx.clip(); ctx.scale(.5, .5); union.forEach(draw => draw(ctx)); ctx.restore(); },
      star("#ffffff", 37, 75, 14, 7, .45), ...[[112, 17, 7], [94, 44, 7], [130, 38, 7], [112, 82, 7], [120, 55, 4]].map(([x, y, r]) => star("#ffffff", x, y, r, 7, .45))],
    Japan:[fill("#ffffff"), disc("#bc002d", 75, 50, 30)],
    Italy:[columns(["#008c45", 1], ["#f4f5f0", 1], ["#cd212a", 1])],
    France:[columns(["#0055a4", 1], ["#ffffff", 1], ["#ef4135", 1])],
    Germany:[rows(["#15171a", 1], ["#dd0000", 1], ["#ffce00", 1])],
    Canada:[columns(["#d80621", 1], ["#ffffff", 2], ["#d80621", 1]), shape("#d80621", [75, 14], [81, 27], [89, 23], [86, 41], [95, 33], [97, 39], [108, 37], [103, 50], [108, 54], [91, 67], [93, 73],
      [77, 71], [77, 87], [73, 87], [73, 71], [57, 73], [59, 67], [42, 54], [47, 50], [42, 37], [53, 39], [55, 33], [64, 41], [61, 23], [69, 27])],
    "United States":[rows(...Array.from({ length:13 }, (_, i) => [i % 2 ? "#ffffff" : "#b22234", 1])), box("#3c3b6e", 0, 0, 62, 53.8),
      ...Array.from({ length:5 }, (_, r) => Array.from({ length:6 }, (_, c) => star("#ffffff", 6 + c * 10, 6 + r * 10.4, 3.6))).flat()],
    Qatar:[fill("#8a1538"), shape("#ffffff", [0, 0], ...Array.from({ length:19 }, (_, i) => [i % 2 ? 61 : 46, i * 100 / 18]), [0, 100])],
    Norway:[fill("#ba0c2f"), cross("#ffffff", 54, 50, 25), cross("#00205b", 54, 50, 12.5)],
    Ireland:[columns(["#169b62", 1], ["#ffffff", 1], ["#ff883e", 1])],
    "United Kingdom":union,
  };

  function paint(ctx, country, x, y, width) {
    const draws = flags[country];
    if (!draws) return;
    // Drawn on its own canvas first, since some flags rub parts out.
    const side = document.createElement("canvas"), k = Math.max(1, width / 150);
    side.width = Math.ceil(150 * k);
    side.height = Math.ceil(100 * k);
    const art = side.getContext("2d");
    art.scale(k, k);
    draws.forEach(draw => draw(art));
    ctx.drawImage(side, x, y, width, width / RATIO);
    ctx.save();
    ctx.strokeStyle = "#10243455";
    ctx.lineWidth = Math.max(1, width * .014);
    ctx.strokeRect(x, y, width, width / RATIO);
    ctx.restore();
  }
  const urls = {};
  // The flag as an <img>, for deed cards and phones.
  function image(country) {
    if (!flags[country]) return "";
    if (!urls[country]) {
      const canvas = document.createElement("canvas");
      canvas.width = 150;
      canvas.height = 100;
      paint(canvas.getContext("2d"), country, 0, 0, 150);
      urls[country] = canvas.toDataURL();
    }
    return `<img class="flag" src="${urls[country]}" alt="${country}" title="${country}">`;
  }
  return { countries:Object.keys(flags), has:country => !!flags[country], paint, image, RATIO };
})();
