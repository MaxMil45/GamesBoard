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
  function text(ctx, words, x, y, size, fill = cream) {
    ctx.font = size + "px Harbour, 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = fill;
    ctx.fillText(words, x, y + size * .36);
  }
  // Symbols are drawn around 0,0 at about 100 across.
  function symbol(ctx, face, x, y, k) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.lineWidth = 15;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = ctx.fillStyle = cream;
    if (face === "skip") {
      // One arrow hops over a player.
      ctx.beginPath();
      ctx.arc(0, 12, 42, Math.PI * 1.02, Math.PI * 1.83);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(56, 22);
      ctx.lineTo(18, 6);
      ctx.lineTo(52, -26);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 30, 13, 0, 7);
      ctx.fill();
    } else {
      for (const turn of [0, Math.PI]) {
        ctx.save();
        ctx.rotate(turn);
        ctx.beginPath();
        ctx.moveTo(-40, 14);
        ctx.quadraticCurveTo(-40, -24, 4, -24);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(46, -24);
        ctx.lineTo(4, -48);
        ctx.lineTo(4, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function corner(ctx, { face, color }) {
    if (face === "skip" || face === "reverse") symbol(ctx, face, 36, 40, .42);
    else text(ctx, { draw2:"+2", wild4:"+4", wild:"?" }[face] ?? String(face), 36, 40, face === "draw2" || face === "wild4" ? 36 : 46);
    if (color === null) return;
    shape(ctx, color, 36, 82, 11);
    ctx.fillStyle = cream;
    ctx.fill();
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
    ctx.fillStyle = card && card.color !== null ? inks[card.color] : night;
    ctx.fillRect(0, 0, W, H);
    if (!card) {
      for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) {
        shape(ctx, (x + y) % 4, 22 + x * 41, 11 + y * 41, 9);
        ctx.fillStyle = "#38407a";
        ctx.fill();
      }
      ctx.fillStyle = "#ffd98a";
      ctx.fillRect(0, 112, W, 126);
      text(ctx, "YOU", W / 2, 148, 54, night);
      text(ctx, "KNOW", W / 2, 202, 54, night);
    } else if (card.color === null) {
      const r = card.face === "wild" ? 58 : 48, y = card.face === "wild" ? 175 : 142;
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([dx, dy], c) => {
        shape(ctx, c, W / 2 + dx * r * .98, y + dy * r * .98, r * .78);
        ctx.fillStyle = inks[c];
        ctx.fill();
        if (picked !== null && picked !== c) {
          ctx.fillStyle = "#1c2140cc";
          ctx.fill();
        }
      });
      if (card.face === "wild4") text(ctx, "+4", W / 2, 272, 88);
    } else {
      shape(ctx, card.color, W / 2, 178, card.color === 0 ? 104 : 92);
      ctx.fillStyle = deep[card.color];
      ctx.fill();
      if (card.face === "skip" || card.face === "reverse") symbol(ctx, card.face, W / 2, 178, 1.3);
      else if (card.face === "draw2") text(ctx, "+2", W / 2, 180, 112);
      else {
        text(ctx, String(card.face), W / 2, 180, 150);
        // 6 and 9 are told apart by a line underneath.
        if ([6,9].includes(card.face)) ctx.fillRect(W / 2 - 38, 244, 76, 9);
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
    ctx.lineWidth = 6;
    ctx.strokeStyle = card ? "#fff6e066" : "#ffd98a";
    ctx.stroke();
    ctx.restore();
  }
  const pictures = new Map();
  function picture(id) {
    const card = K.cards[id], key = card ? card.color + "/" + card.face : "back";
    if (!pictures.has(key)) {
      const sheet = document.createElement("canvas");
      sheet.width = W;
      sheet.height = H;
      paint(sheet.getContext("2d"), id, W);
      pictures.set(key, sheet.toDataURL());
    }
    return pictures.get(key);
  }
  // Pictures painted before the lettering arrived are thrown away.
  const ready = (document.fonts?.load("40px Harbour") || Promise.resolve()).then(() => pictures.clear(), () => {});
  // Hands are always sorted the same way: by colour, then number, then symbols, with wilds last.
  const rank = id => (K.cards[id].color ?? 4) * 1000 + (typeof K.cards[id].face === "number" ? K.cards[id].face : 20) * 10 + id / 1000;
  const sorted = hand => [...hand].sort((a, b) => rank(a) - rank(b));
  return { paint, picture, ready, sorted, inks };
})();
