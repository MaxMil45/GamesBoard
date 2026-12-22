// The You Know cards. The TV and the phones paint the same pictures, so a card looks alike in the hand and on the table.
// Every colour also has its own shape, so nobody needs to tell the colours apart to play.
const KnowCards = (() => {
  const K = GamesBoardKnow, W = 250, H = 350;
  const inks = ["#d8433b","#eaa51c","#2c9560","#2d6fc4"], deep = ["#a92c2b","#c27f08","#1d7048","#1d509a"];
  const cream = "#fff6e0", night = "#1c2140";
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
  function text(ctx, words, x, y, size, fill = cream, edge = 0) {
    ctx.font = size + "px Harbour, 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    // Lettering stands off the card on a thick dark block.
    if (edge) {
      ctx.lineJoin = "round";
      ctx.lineWidth = edge;
      ctx.strokeStyle = ctx.fillStyle = night;
      for (let drop = edge * .38; drop >= 0; drop -= 2) ctx.strokeText(words, x, y + size * .36 + drop);
    }
    ctx.fillStyle = fill;
    ctx.fillText(words, x, y + size * .36);
  }
  const blob = (ctx, fill, path) => {
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(path));
  };
  const ring = (ctx, x, y, r, fill, squash = 1) => {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * squash, 0, 0, 7);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const line = (ctx, path, width, color = night) => {
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke(new Path2D(path));
  };

  // The four Knowits. Each colour's creature has the outline of its shape: a flame, a bolt box, a sprout and a splash.
  const bodies = [
    ["M0 -62C8 -46 22 -48 26 -66C46 -40 60 -12 60 16C60 46 34 60 0 60C-34 60 -60 46 -60 16C-60 -6 -50 -22 -36 -38C-34 -26 -26 -22 -20 -26C-22 -42 -12 -54 0 -62Z", "M0 -6C14 4 36 10 36 30C36 48 20 56 0 56C-20 56 -36 48 -36 30C-36 12 -10 8 0 -6Z", "#ff9a4d"],
    ["M-40 -50H40Q54 -50 54 -36V44Q54 58 40 58H-40Q-54 58 -54 44V-36Q-54 -50 -40 -50Z", "M-26 14H26Q36 14 36 24V44Q36 52 26 52H-26Q-36 52 -36 44V24Q-36 14 -26 14Z", "#ffe48a"],
    ["M0 -48C34 -48 58 -24 58 6C58 38 34 60 0 60C-34 60 -58 38 -58 6C-58 -24 -34 -48 0 -48Z", "M0 12C20 12 34 22 34 36C34 48 20 56 0 56C-20 56 -34 48 -34 36C-34 22 -20 12 0 12Z", "#a9e58a"],
    ["M0 -72Q10 -58 24 -40Q50 -8 58 6Q62 14 56 22Q38 46 10 60Q0 65 -10 60Q-38 46 -56 22Q-62 14 -58 6Q-50 -8 -24 -40Q-10 -58 0 -72Z", "M0 8Q26 14 34 22Q22 42 0 54Q-22 42 -34 22Q-26 14 0 8Z", "#a5dcff"],
  ];
  const skins = ["#ff5a3c","#ffc93d","#43bf6c","#3f92f0"];
  const moods = ["shock","happy","wink","grin","cross","cool","tongue","smug","dizzy","sleepy"];
  function knowit(ctx, color, x, y, k, mood, tilt = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(k, k);
    // Extras behind the body.
    if (color === 1) blob(ctx, "#fff0a8", "M-18 -48L-34 -72L-20 -70L-26 -92L-2 -66L-14 -66L-6 -48ZM18 -48L22 -70L10 -70L34 -94L28 -74L40 -74L30 -48Z");
    if (color === 2) {
      line(ctx, "M0 -46Q2 -60 -2 -68", 7, "#1d7048");
      blob(ctx, "#8fe07a", "M-2 -66C-14 -92 -40 -88 -48 -78C-40 -60 -16 -56 -2 -66ZM-2 -66C6 -92 34 -94 44 -84C38 -64 14 -56 -2 -66Z");
    }
    const [body, belly, light] = bodies[color];
    line(ctx, body, 11);
    blob(ctx, skins[color], body);
    ctx.globalAlpha = .55;
    blob(ctx, light, belly);
    ctx.globalAlpha = 1;
    line(ctx, "M-38 0Q-36 -16 -26 -24", 6, "#ffffff80");
    const eye = (side, r, look = 0) => {
      ring(ctx, side * 19, -6, r + 3.5, night);
      ring(ctx, side * 19, -6, r, "#fff");
      ring(ctx, side * 19 + look, -4, r * .52, night);
      ring(ctx, side * 19 + look + 2.5, -8, r * .2, "#fff");
    };
    const smile = "M-16 20Q0 36 16 20";
    if (mood === "happy") { eye(-1, 14); eye(1, 14); line(ctx, smile, 6); }
    else if (mood === "shock") { eye(-1, 16); eye(1, 16); ring(ctx, 0, 28, 10, night, 1.25); ring(ctx, 0, 33, 6, "#ff7b8a", .8); }
    else if (mood === "wink") { eye(-1, 15); line(ctx, "M8 -4Q19 -14 30 -4", 6); line(ctx, smile, 6); }
    else if (mood === "grin") {
      eye(-1, 13); eye(1, 13);
      blob(ctx, night, "M-24 16H24Q22 42 0 42Q-22 42 -24 16Z");
      blob(ctx, "#fff", "M-19 19H19V26H-19Z");
    } else if (mood === "cross") { eye(-1, 14, 3); eye(1, 14, -3); line(ctx, "M-36 -28L-8 -16M36 -28L8 -16", 8); line(ctx, "M-14 28Q0 16 14 28", 6); }
    else if (mood === "cool") {
      blob(ctx, night, "M-44 -20H44L40 0Q36 12 20 12Q6 12 3 -6H-3Q-6 12 -20 12Q-36 12 -40 0Z");
      line(ctx, "M-32 -12L-24 2M10 -12L18 2", 4, "#ffffffa0");
      line(ctx, "M-12 28Q6 34 18 22", 6);
    } else if (mood === "tongue") {
      eye(-1, 15, 3); eye(1, 11, -3);
      blob(ctx, "#ff7b8a", "M-4 26H16V38Q16 48 6 48Q-4 48 -4 38Z");
      line(ctx, "M-18 20Q2 32 20 22", 6);
    } else if (mood === "smug") { eye(-1, 14, 5); eye(1, 14, 5); blob(ctx, skins[color], "M-38 -26H38V-9H-38Z"); line(ctx, "M-36 -9H-4M4 -9H36", 5); line(ctx, "M-8 28Q8 30 18 18", 6); }
    else if (mood === "dizzy") {
      for (const at of [-19, 19]) { ring(ctx, at, -6, 17, night); ring(ctx, at, -6, 14, "#fff"); line(ctx, "M" + at + " -6q4 -4 5 1q0 7 -7 6q-7 -3 -5 -10q5 -8 13 -4", 3.5); }
      line(ctx, "M-18 26q6 -8 12 0t12 0t12 0", 5);
    } else { line(ctx, "M-32 -4Q-20 8 -8 -4M8 -4Q20 8 32 -4", 6); ring(ctx, 2, 26, 7, night); }
    ctx.restore();
  }
  // Every colour has its own weather behind the creature.
  const scenes = [
    ["M0 350V262C14 250 18 226 16 206C38 224 40 246 52 256C62 238 62 220 56 200C86 222 90 248 98 262C114 246 118 226 112 204C142 226 146 250 152 262C166 250 172 232 168 210C192 228 196 248 204 258C216 246 222 230 220 214C236 228 244 246 250 262V350Z",
      "M0 350V300C16 292 22 276 20 262C44 276 46 296 58 304C74 294 78 278 74 262C102 278 106 298 118 306C134 296 140 282 136 266C164 280 166 298 178 306C192 296 198 284 196 268C222 280 236 294 250 306V350Z"],
    ["M0 350V236L34 210L50 236L92 196L104 230L146 204L160 236L206 198L216 228L250 208V350Z", "M0 350V290L40 262L58 288L98 258L116 290L160 260L176 288L220 262L250 286V350Z"],
    ["M0 350V240C20 214 44 214 56 238C68 206 100 204 112 236C126 206 156 206 166 236C180 208 210 210 220 236C230 222 242 220 250 226V350Z", "M0 350V296C24 270 46 274 60 294C78 266 106 268 120 294C140 266 166 270 180 294C200 270 226 272 250 292V350Z"],
    ["M0 350V232C24 206 52 208 62 232C66 214 84 204 104 212C126 220 124 240 146 238C170 236 168 206 196 208C222 210 226 232 250 226V350Z", "M0 350V292C28 266 56 272 66 292C86 268 112 268 128 290C150 268 176 270 190 290C210 270 232 272 250 286V350Z"],
  ];
  function backdrop(ctx, color) {
    const glow = ctx.createRadialGradient(W / 2, 140, 10, W / 2, 160, 250);
    glow.addColorStop(0, skins[color]);
    glow.addColorStop(.55, inks[color]);
    glow.addColorStop(1, deep[color]);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff1f";
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2, 140);
      ctx.arc(W / 2, 140, 330, i * Math.PI / 6 + .1, i * Math.PI / 6 + .36);
      ctx.fill();
    }
    ctx.globalAlpha = .55;
    blob(ctx, deep[color], scenes[color][0]);
    ctx.globalAlpha = 1;
  }
  // The nearest row of flames, bolts, leaves or waves hides the creature's feet.
  function front(ctx, color) {
    ctx.save();
    ctx.translate(0, 26);
    blob(ctx, deep[color], scenes[color][1]);
    ctx.restore();
  }

  // Symbols are drawn around 0,0 at about 100 across.
  function symbol(ctx, face, x, y, k) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    const draw = (width, color, dy = 0) => {
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = width;
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.save();
      ctx.translate(0, dy);
      if (face === "skip") {
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, 7);
        ctx.moveTo(-27, 27);
        ctx.lineTo(27, -27);
        ctx.stroke();
      } else for (const turn of [0, Math.PI]) {
        ctx.save();
        ctx.rotate(turn);
        ctx.beginPath();
        ctx.moveTo(-42, 10);
        ctx.quadraticCurveTo(-40, -24, 4, -24);
        ctx.stroke();
        const tip = new Path2D("M48 -24L6 -46V-2Z");
        ctx.fill(tip);
        if (width > 16) { ctx.lineWidth = width - 15; ctx.stroke(tip); }
        ctx.restore();
      }
      ctx.restore();
    };
    for (let drop = 8; drop >= 0; drop -= 2) draw(27, night, drop);
    draw(15, cream);
    ctx.restore();
  }
  function corner(ctx, { face, color }) {
    if (face === "skip" || face === "reverse") symbol(ctx, face, 37, 38, .42);
    else text(ctx, { draw2:"+2", wild4:"+4", wild:"?" }[face] ?? String(face), 37, 40, face === "draw2" || face === "wild4" ? 34 : 46, cream, 8);
    if (color === null) return;
    shape(ctx, color, 37, 84, 11);
    ctx.lineWidth = 6;
    ctx.strokeStyle = night;
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.fill();
  }
  // Little cards held up by the creature on a Draw Two and thrown about by a Wild Draw Four.
  function smallCard(ctx, color, x, y, tilt, k = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(k, k);
    ctx.beginPath();
    ctx.roundRect(-30, -42, 60, 84, 9);
    ctx.fillStyle = inks[color];
    ctx.lineWidth = 15;
    ctx.strokeStyle = night;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = cream;
    ctx.stroke();
    ctx.fill();
    shape(ctx, color, 0, 0, 17);
    ctx.fillStyle = cream;
    ctx.fill();
    ctx.restore();
  }
  // A wild is all four worlds at once. On the pile, only the colour that was picked stays lit.
  function wild(ctx, face, picked) {
    const cx = W / 2, cy = 175, spots = [[cx, 62], [198, cy], [cx, 292], [52, cy]];
    const wedge = i => new Path2D("M" + cx + " " + cy + ["L-60 -90H310Z", "L310 -90V440Z", "L310 440H-60Z", "L-60 440V-90Z"][i]);
    [0, 1, 2, 3].forEach(c => {
      ctx.fillStyle = inks[c];
      ctx.fill(wedge(c));
      ctx.save();
      ctx.clip(wedge(c));
      ctx.fillStyle = "#ffffff1f";
      for (let i = 0; i < 16; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 330, i * Math.PI / 8, i * Math.PI / 8 + .19);
        ctx.fill();
      }
      ctx.restore();
      const [x, y] = spots[c];
      knowit(ctx, c, x, y, c % 2 ? .62 : .68, face === "wild" ? ["grin","cool","tongue","wink"][c] : ["cross","shock","dizzy","shock"][c], [0, .12, 0, -.12][c]);
      if (picked !== null && picked !== c) {
        ctx.fillStyle = "#0f1230c4";
        ctx.fill(wedge(c));
      }
    });
    if (face === "wild4") {
      [0, 1, 2, 3].forEach(c => smallCard(ctx, c, cx + (c - 1.5) * 27, cy + Math.abs(c - 1.5) * 9 - 4, (c - 1.5) * .24, .82));
      text(ctx, "+4", cx, cy + 16, 78, "#ffe06b", 16);
    } else {
      ring(ctx, cx, cy, 44, night);
      [0, 1, 2, 3].forEach(c => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 36, c * Math.PI / 2 - Math.PI * .75, c * Math.PI / 2 - Math.PI * .25);
        ctx.fillStyle = picked === null || picked === c ? skins[c] : "#3a3f66";
        ctx.fill();
      });
      ring(ctx, cx, cy, 14, cream);
    }
  }
  function back(ctx) {
    const glow = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 230);
    glow.addColorStop(0, "#4b3f9e");
    glow.addColorStop(1, night);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff12";
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2, H / 2);
      ctx.arc(W / 2, H / 2, 330, i * Math.PI / 7, i * Math.PI / 7 + .22);
      ctx.fill();
    }
    knowit(ctx, 0, 72, 74, .66, "grin", -.15);
    knowit(ctx, 1, 182, 78, .62, "cool", .15);
    knowit(ctx, 3, 70, 282, .64, "wink", .12);
    knowit(ctx, 2, 182, 286, .66, "tongue", -.12);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-.1);
    text(ctx, "YOU", 0, -24, 62, "#ffe06b", 18);
    text(ctx, "KNOW", 0, 30, 62, cream, 18);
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
      const { color, face } = card;
      backdrop(ctx, color);
      if (face === "draw2") {
        smallCard(ctx, color, 74, 190, -.3, 1.05);
        smallCard(ctx, color, 176, 190, .3, 1.05);
        knowit(ctx, color, W / 2, 264, .95, "grin");
        front(ctx, color);
        text(ctx, "+2", W / 2, 92, 104, cream, 20);
      } else if (face === "skip") {
        knowit(ctx, color, W / 2, 254, 1.05, "cross");
        front(ctx, color);
        symbol(ctx, face, W / 2, 104, 1.25);
      } else if (face === "reverse") {
        knowit(ctx, color, W / 2, 256, 1.05, "dizzy", .16);
        front(ctx, color);
        symbol(ctx, face, W / 2, 104, 1.25);
      } else {
        knowit(ctx, color, W / 2, 258, .98, moods[face]);
        front(ctx, color);
        text(ctx, String(face), W / 2, 104, 150, cream, 22);
        // 6 and 9 are told apart by a line underneath.
        if ([6,9].includes(face)) {
          ctx.fillStyle = night;
          ctx.fillRect(W / 2 - 48, 163, 96, 20);
          ctx.fillStyle = cream;
          ctx.fillRect(W / 2 - 41, 166, 82, 10);
        }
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
    ctx.beginPath();
    ctx.roundRect(5, 5, W - 10, H - 10, 20);
    ctx.lineWidth = 9;
    ctx.strokeStyle = card ? cream : "#ffe06b";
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
