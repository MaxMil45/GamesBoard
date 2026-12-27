// The You Know cards. The TV and the phones paint the same pictures, so a card looks alike in the hand and on the table.
// Every colour also has its own shape, so nobody needs to tell the colours apart to play.
// There are no characters. Each colour has its own pattern of lines (embers, voltage, canopy and tide), and each
// number bends that pattern its own way, so all forty number cards differ.
const KnowCards = (() => {
  const K = GamesBoardKnow, W = 250, H = 350, CX = W / 2, CY = H / 2;
  const inks = ["#e2383f","#e79a08","#12a06c","#2f6bee"], deep = ["#4d0718","#5c2600","#032f2c","#0a1658"], bright = ["#ff8a5c","#ffd45e","#7df0b0","#7fd0ff"];
  const paper = "#f7f5ef", night = "#0c0e16";
  const font = size => size + "px Harbour, 'Arial Black', sans-serif";
  function shape(ctx, color, x, y, r) {
    ctx.beginPath();
    if (color === 0) {
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y + r * .78);
      ctx.lineTo(x - r, y + r * .78);
    } else if (color === 1) ctx.rect(x - r * .84, y - r * .84, r * 1.68, r * 1.68);
    else if (color === 2) ctx.arc(x, y, r, 0, 7);
    else {
      ctx.moveTo(x, y - r * 1.12);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r * 1.12);
      ctx.lineTo(x - r, y);
    }
    ctx.closePath();
  }
  function words(ctx, text, x, y, size, fill = paper, spacing = 0) {
    ctx.font = font(size);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    if ("letterSpacing" in ctx) ctx.letterSpacing = spacing + "px";
    ctx.fillStyle = fill;
    ctx.fillText(text, x + spacing / 2, y + size * .36);
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  }
  // Large lettering leans forward and stands off the card on a soft shadow.
  function bold(ctx, text, x, y, size, tint) {
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, 0, -.12, 1, 0, 0);
    ctx.shadowColor = "#0009";
    ctx.shadowBlur = size * .16;
    ctx.shadowOffsetY = size * .05;
    const fill = ctx.createLinearGradient(0, -size * .4, 0, size * .4);
    fill.addColorStop(0, "#fff");
    fill.addColorStop(.55, paper);
    fill.addColorStop(1, tint || "#d4d6e2");
    words(ctx, text, 0, 0, size, fill);
    ctx.restore();
  }
  // The lines of one colour. `n` is the card's number, or 10 and up for the action cards.
  function pattern(ctx, color, n) {
    const trace = (steps, at) => {
      ctx.beginPath();
      for (let k = 0; k <= steps; k++) ctx[k ? "lineTo" : "moveTo"](...at(k / steps));
      ctx.stroke();
    };
    ctx.lineCap = ctx.lineJoin = "round";
    const lines = 30;
    for (let i = 0; i < lines; i++) {
      const u = i / (lines - 1);
      ctx.globalAlpha = .16 + .62 * Math.sin(Math.PI * u) ** 2;
      ctx.lineWidth = .9 + 1.7 * (1 - Math.abs(2 * u - 1));
      if (color === 0) {
        // Embers: tongues of heat rising from the foot of the card.
        trace(60, t => [(t * 1.3 - .15) * W, H * (1.12 - u * .95) - Math.abs(Math.sin(t * Math.PI * (1.5 + n * .32) + u * (1.2 + n * .22) + n)) ** 1.7 * (36 + 90 * u)]);
      } else if (color === 1) {
        // Voltage: sharp parallel traces that all jump at the same places.
        const jumps = 4 + n % 5, step = [];
        for (let k = 0; k <= jumps; k++) step.push([-20 + k / jumps * (W + 40), (Math.sin(k * 7.3 + n * 2.1) * 62 + (k % 2 ? 26 : -26))]);
        ctx.beginPath();
        step.forEach(([x, y], k) => ctx[k ? "lineTo" : "moveTo"](x + (u - .5) * 46, u * (H + 90) - 45 + y * (.45 + .55 * u)));
        ctx.stroke();
      } else if (color === 2) {
        // Canopy: blades that open out from one stem.
        const lean = (u - .5) * (1.9 + n * .13), reach = 250 + 90 * Math.cos(u * Math.PI * (2 + n % 4));
        for (const side of [-1, 1]) trace(26, t => {
          const a = -Math.PI / 2 + lean + side * Math.sin(Math.PI * t) * (.1 + .018 * n), r = t * reach;
          return [CX + (n % 3 - 1) * 46 + Math.cos(a) * r, H * 1.02 + Math.sin(a) * r];
        });
      } else {
        // Tide: a swell of long waves that gathers in the middle.
        trace(64, t => {
          const swell = Math.exp(-((t - .3 - n * .045) ** 2) * 9);
          return [t * W * 1.1 - 12, u * (H + 60) - 30 + Math.sin(t * (5 + n * .7) + u * 5 + n) * (8 + 34 * swell)];
        });
      }
    }
    ctx.globalAlpha = 1;
  }
  function field(ctx, color, n) {
    const wash = ctx.createLinearGradient(0, 0, W * .75, H);
    wash.addColorStop(0, inks[color]);
    wash.addColorStop(.45, inks[color]);
    wash.addColorStop(1, deep[color]);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);
    const shine = ctx.createRadialGradient(W * .22, H * .12, 8, W * .22, H * .12, 230);
    shine.addColorStop(0, bright[color] + "b0");
    shine.addColorStop(1, bright[color] + "00");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = bright[color];
    pattern(ctx, color, n);
    // A pool of shade behind the lettering keeps it easy to read.
    const pool = ctx.createRadialGradient(CX, CY, 20, CX, CY, 150);
    pool.addColorStop(0, deep[color] + "b8");
    pool.addColorStop(1, deep[color] + "00");
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, W, H);
  }
  // A dark card for the wilds and the back: four colours of light sweep round the middle. A picked colour fills it all.
  function aurora(ctx, picked = null, x = CX, y = CY) {
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, W, H);
    if (picked !== null) {
      const flood = ctx.createRadialGradient(x, y, 20, x, y, 250);
      flood.addColorStop(0, inks[picked]);
      flood.addColorStop(1, deep[picked]);
      ctx.fillStyle = flood;
      ctx.fillRect(0, 0, W, H);
    }
    for (let i = 0; i < 44; i++) {
      const u = i / 43;
      for (let c = 0; c < 4; c++) {
        ctx.strokeStyle = picked === null ? inks[c] : bright[picked];
        ctx.globalAlpha = .16 + .74 * Math.sin(Math.PI * u) ** 2;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const from = [-.75, -.25, .25, .75][c] * Math.PI + u * 1.1;
        ctx.ellipse(x, y, 52 + u * 150, 52 + u * 190, .5, from, from + Math.PI * .56);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Signs are drawn around 0,0 at about 100 across, in one weight of line.
  const signs = {
    skip:["M40 0A40 40 0 1 1 -40 0A40 40 0 1 1 40 0M-28 28L28 -28"],
    reverse:["M-40 8Q-38 -24 34 -24M16 -44L38 -24L16 -4", "M40 -8Q38 24 -34 24M-16 44L-38 24L-16 4"],
    clear:["M-42 -26H20M-42 0H4M-42 26H-12", "M44 -40L6 42"],
    encore:["M32 -24A40 40 0 1 0 40 6M36 -46V-22H12"],
    potato:["M0 -46C10 -24 36 -14 36 14A36 34 0 0 1 -36 14C-36 0 -26 -8 -20 -20C-14 -12 -8 -10 -4 -12C-10 -26 -6 -38 0 -46Z"],
    storm:["M12 -48L-24 6H2L-12 48L26 -8H0Z"],
    trade:["M-42 -18H36M18 -38L40 -18L18 2", "M42 20H-36M-18 0L-40 20L-18 40"],
    whirl:["M4 0C14 -10 24 8 8 18C-14 30 -36 6 -20 -16C-2 -42 42 -30 42 6C42 32 18 48 -8 44"],
    spotlight:["M0 -44L11 -15L42 -14L18 5L26 35L0 18L-26 35L-18 5L-42 -14L-11 -15Z"],
    gust:["M-44 -20H12C34 -20 34 -48 14 -44", "M-44 2H30C52 2 50 34 28 30", "M-44 24H-8C10 24 10 46 -6 44"],
  };
  function sign(ctx, face, x, y, k, big = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = 13;
    ctx.strokeStyle = paper;
    if (big) { ctx.shadowColor = "#000a"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6; }
    ctx.stroke(new Path2D(signs[face].join("")));
    ctx.restore();
  }
  function corner(ctx, { face, color }) {
    if (signs[face]) sign(ctx, face, 36, 37, .3);
    else words(ctx, { draw2:"+2", wild4:"+4", wild:"W" }[face] ?? String(face), 36, 37, face === "draw2" || face === "wild4" ? 27 : 36);
    // 6 and 9 are told apart by a line underneath.
    if ([6,9].includes(face)) { ctx.fillStyle = paper; ctx.fillRect(25, 55, 22, 4); }
    if (color === null) return;
    shape(ctx, color, 36, 73, 8);
    ctx.fillStyle = paper;
    ctx.fill();
  }
  function label(ctx, text) {
    words(ctx, text, CX, 308, text.length > 9 ? 14 : 17, paper, 2);
  }
  // Glass cards in the air, for the cards that hand cards out.
  function slip(ctx, color, x, y, tilt, k = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(k, k);
    ctx.shadowColor = "#000a";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.roundRect(-38, -54, 76, 108, 10);
    const wash = ctx.createLinearGradient(-38, -54, 38, 54);
    wash.addColorStop(0, bright[color]);
    wash.addColorStop(.35, inks[color]);
    wash.addColorStop(1, deep[color]);
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffffffb0";
    ctx.stroke();
    ctx.restore();
  }
  // The Carnival cards have scenery of their own: crossed stage beams, confetti and streamers on the wind.
  function carnival(ctx, face, tints) {
    ctx.save();
    if (face === "spotlight") {
      for (const x of [-10, W + 10]) {
        const beam = ctx.createLinearGradient(x, 0, CX, CY + 70);
        beam.addColorStop(0, "#fffbe0e0");
        beam.addColorStop(1, "#fffbe018");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.lineTo(CX - 76, CY + 80);
        ctx.lineTo(CX + 76, CY + 80);
        ctx.fill();
      }
      ctx.fillStyle = "#fffbe060";
      ctx.beginPath();
      ctx.ellipse(CX, CY + 80, 78, 20, 0, 0, 7);
      ctx.fill();
    } else {
      ctx.lineCap = "round";
      ctx.lineWidth = 5;
      for (let i = 0; i < 7; i++) {
        const y = 34 + i * 47;
        ctx.strokeStyle = tints[i % tints.length] + "b0";
        ctx.beginPath();
        ctx.moveTo(-10, y + 26);
        ctx.bezierCurveTo(70, y - 44, 150, y + 58, W + 10, y - 30);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 46; i++) {
      ctx.save();
      ctx.translate(14 + i * 83 % (W - 28), 14 + i * 137 % (H - 28));
      ctx.rotate(i * 2.4);
      ctx.fillStyle = tints[i % tints.length];
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.restore();
    }
    ctx.restore();
  }
  // On the pile, only the colour that was picked for a wild stays lit.
  function wild(ctx, face, picked) {
    aurora(ctx, picked);
    if (face === "gust") carnival(ctx, face, picked === null ? inks : [bright[picked], paper]);
    if (face === "wild4") {
      [0, 1, 2, 3].forEach(c => slip(ctx, c, CX + (c - 1.5) * 34, CY + Math.abs(c - 1.5) * 9 - 6, (c - 1.5) * .22, .95));
      bold(ctx, "+4", CX, CY + 4, 104);
    } else if (signs[face]) {
      sign(ctx, face, CX, CY - 4, 1.15, true);
      label(ctx, K.faces[face].replace("Wild ", "").toUpperCase());
    } else {
      // The four shapes stand where their colours are.
      [[0, -34], [34, 0], [0, 34], [-34, 0]].forEach(([x, y], c) => {
        const lit = picked === null || picked === c;
        ctx.save();
        ctx.shadowColor = lit ? inks[c] : "transparent";
        ctx.shadowBlur = 22;
        shape(ctx, c, CX + x * 1.55, CY + y * 1.55, picked === c ? 34 : 25);
        ctx.fillStyle = picked === c ? paper : lit ? inks[c] : night + "90";
        ctx.fill();
        ctx.restore();
      });
    }
  }
  function back(ctx) {
    aurora(ctx);
    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(-.12);
    bold(ctx, "YOU", 0, -25, 56);
    bold(ctx, "KNOW", 0, 27, 56);
    ctx.restore();
  }
  // id null paints the back. A wild on the pile shows the colour that was picked.
  function paint(ctx, id, width, picked = null) {
    ctx.save();
    ctx.scale(width / W, width / W);
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.roundRect(1, 1, W - 2, H - 2, 24);
    ctx.clip();
    const card = K.cards[id];
    if (!card) back(ctx);
    else if (card.color === null) wild(ctx, card.face, picked);
    else {
      const { color, face } = card, order = Object.keys(signs).indexOf(face);
      field(ctx, color, typeof face === "number" ? face : 10 + order);
      if (face === "spotlight") carnival(ctx, face, [paper, bright[color], "#ffd98a"]);
      if (face === "draw2") {
        slip(ctx, color, CX - 26, CY - 4, -.2, 1.35);
        slip(ctx, color, CX + 26, CY + 4, .12, 1.35);
        bold(ctx, "+2", CX, CY + 4, 112, bright[color]);
      } else if (signs[face]) {
        sign(ctx, face, CX, CY - (["skip","reverse"].includes(face) ? 0 : 8), 1.45, true);
        if (!["skip","reverse"].includes(face)) label(ctx, K.faces[face].toUpperCase());
      } else {
        bold(ctx, String(face), CX, CY, 216, bright[color]);
        if ([6,9].includes(face)) { ctx.fillStyle = paper; ctx.fillRect(CX - 40, CY + 92, 64, 9); }
      }
    }
    if (card) {
      corner(ctx, card);
      ctx.save();
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
      corner(ctx, card);
      ctx.restore();
    }
    // A black edge with a hairline of light inside it.
    ctx.beginPath();
    ctx.roundRect(3, 3, W - 6, H - 6, 22);
    ctx.lineWidth = 8;
    ctx.strokeStyle = night;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(8, 8, W - 16, H - 16, 17);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = card && card.color !== null ? bright[card.color] + "c0" : "#aeb6d8b0";
    ctx.stroke();
    ctx.restore();
  }
  const pictures = new Map();
  function picture(id, picked = null) {
    const card = K.cards[id], key = card ? card.color + "/" + card.face + (card.color === null && picked !== null ? "/" + picked : "") : "back";
    if (!pictures.has(key)) {
      const sheet = document.createElement("canvas");
      sheet.width = W;
      sheet.height = H;
      paint(sheet.getContext("2d"), id, W, picked);
      pictures.set(key, sheet.toDataURL());
    }
    return pictures.get(key);
  }
  // Pictures painted before the lettering arrived are thrown away.
  let fontsLoaded = false;
  const ready = (document.fonts?.load("40px Harbour") || Promise.resolve()).then(() => {
    fontsLoaded = true;
    pictures.clear();
  }, () => { fontsLoaded = true; });
  // Hands are always sorted the same way: by colour, then number, then symbols, with wilds last.
  const rank = id => (K.cards[id].color ?? 4) * 1000 + (typeof K.cards[id].face === "number" ? K.cards[id].face : 20) * 10 + id / 1000;
  const sorted = hand => [...hand].sort((a, b) => rank(a) - rank(b));
  return { paint, picture, ready, get fontsLoaded() { return fontsLoaded; }, sorted, inks };
})();
