// The You Know table in 3D: a hand of face-down cards at every seat, the deck, the pile and a ring in the colour
// being played, with arrows for the direction. It is told the new match and works out what to move.
function knowTable(names, colors, onLost) {
  const n = names.length;
  const kit = GamesBoardTable.createScene(onLost, { yaw:0, elevation:1.02, zoom:1, height:14, width:22.5, slack:1, big:{ height:12.6, width:20.2 }, haze:"#0b0c13" });
  if (!kit) return null;
  const T = TableThree, { scene, print, disc, decal, group, animate } = kit;
  const CW = 1.3, CH = 1.82, flat = new T.PlaneGeometry(CW, CH);

  // Table
  const felt = print(1024, 1024, ctx => {
    const glow = ctx.createRadialGradient(512, 512, 60, 512, 512, 560);
    glow.addColorStop(0, "#2a2e40");
    glow.addColorStop(1, "#0e1019");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 1024);
    // A stitched border and alternating foil diamonds around the felt.
    ctx.save();
    ctx.translate(512,512);
    ctx.strokeStyle = "#ffe6af70";
    ctx.lineWidth = 2;
    ctx.setLineDash([7,6]);
    ctx.beginPath();
    ctx.arc(0,0,487,0,Math.PI*2);
    ctx.stroke();
    for (let i = 0; i < 80; i++) {
      ctx.rotate(Math.PI/40);
      ctx.fillStyle = i % 4 ? "#ffe6af40" : "#ffe6afaa";
      ctx.beginPath();
      ctx.moveTo(0,-478);
      ctx.lineTo(4,-469);
      ctx.lineTo(0,-460);
      ctx.lineTo(-4,-469);
      ctx.fill();
    }
    ctx.restore();
    for (let k = 0; k < 26000; k++) {
      ctx.fillStyle = k % 2 ? "#ffffff0b" : "#00000014";
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }
  });
  felt.roughness = .95;
  const board = group(scene);
  board.scale.set(1.74, 1, 1.08);
  const rim = new T.MeshStandardMaterial({ color:"#1a1c26", roughness:.3, metalness:.7 }), edge = new T.MeshStandardMaterial({ color:"#c9a56a", roughness:.28, metalness:.9 });
  disc(board, rim, 6.55, .5, 0, -.3, 0, 6.4, 96);
  disc(board, edge, 6.13, .1, 0, -.03, 0, 6.1, 96);
  disc(board, felt, 6, .1, 0, 0, 0, 5.98, 96);

  // Cards. A paper texture with see-through corners gives them their round shape.
  const papers = new Map();
  function paper(id, picked = null) {
    const card = GamesBoardKnow.cards[id], key = card ? card.color + "/" + card.face + "/" + (card.color === null ? picked : "") : "back";
    if (!papers.has(key)) {
      const sheet = print(500, 700, (ctx, refresh) => {
        KnowCards.paint(ctx, id, 500, picked);
        if (!KnowCards.fontsLoaded) KnowCards.ready.then(() => { KnowCards.paint(ctx, id, 500, picked); refresh(); });
      });
      sheet.alphaTest = .5;
      sheet.roughness = .5;
      papers.set(key, sheet);
    }
    return papers.get(key);
  }
  function face(parent, material, up) {
    const side = kit.mesh(parent, flat, material, 0, up ? .006 : -.006, 0);
    side.rotation.x = up ? -Math.PI / 2 : Math.PI / 2;
    return side;
  }
  // A card with two sides, for the pile and for cards in the air.
  function wholeCard() {
    const node = group(scene);
    node.front = face(node, paper(null), true);
    face(node, paper(null), false);
    node.visible = false;
    return node;
  }

  // Seats run clockwise from the near side of the table.
  const seats = names.map((_, i) => {
    const t = 2 * Math.PI * i / n, x = -Math.sin(t), z = Math.cos(t);
    const holder = group(scene, x * 8.4, .08, z * 5);
    holder.rotation.y = Math.atan2(x, z);
    const backs = Array.from({ length:24 }, () => {
      const card = face(holder, paper(null), true);
      card.visible = false;
      return card;
    });
    // Name plates always face the camera.
    let pen;
    const plate = print(640, 200, (ctx, refresh) => { pen = { ctx, refresh }; });
    plate.alphaTest = .4;
    decal(scene, plate, 3.2, 1, x * 5.1, .42, z * 3.35);
    return { backs, pen, x:x * 8.4, z:z * 5, turn:holder.rotation.y };
  });
  function plateArt({ ctx, refresh }, i, count, active) {
    ctx.clearRect(0, 0, 640, 200);
    ctx.beginPath();
    ctx.roundRect(8, 8, 624, 184, 44);
    ctx.fillStyle = active ? "#f7f5ef" : "#0b0d15";
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = colors[i];
    ctx.stroke();
    ctx.fillStyle = active ? "#1c2140" : "#fff6e0";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    let size = 78;
    do ctx.font = "700 " + --size + "px 'Segoe UI', Arial, sans-serif";
    while (ctx.measureText(names[i]).width > 420);
    ctx.fillText(names[i], 44, 104);
    ctx.textAlign = "right";
    ctx.font = "96px Harbour, 'Arial Black', sans-serif";
    if (count === 1) ctx.fillStyle = active ? "#b3261e" : "#ff7f6e";
    ctx.fillText(count, 596, 108);
    refresh();
  }

  // The ring
  let ringPen, ringState = "";
  const ring = print(1024, 1024, (ctx, refresh) => { ringPen = { ctx, refresh }; });
  ring.transparent = true;
  const ringFace = decal(scene, ring, 6, 6, 0, .06, 0);
  function ringArt(color, dir) {
    const { ctx, refresh } = ringPen;
    ctx.clearRect(0, 0, 1024, 1024);
    ctx.save();
    ctx.translate(512, 512);
    ctx.scale(dir, 1);
    ctx.strokeStyle = ctx.fillStyle = color === null ? "#fff6e0" : KnowCards.inks[color];
    ctx.lineWidth = 16;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 34;
    for (let k = 0; k < 3; k++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.arc(0, 0, 440, .2, 1.72);
      ctx.stroke();
      // Clockwise as seen from above.
      ctx.save();
      ctx.rotate(1.72);
      ctx.beginPath();
      ctx.moveTo(402, -4);
      ctx.lineTo(478, -4);
      ctx.lineTo(440, 62);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    refresh();
  }

  // Deck and pile
  const deckBody = kit.box(scene, "#1b1e2b", CW * 1.3 - .06, 1, CH * 1.3 - .06, -1.3, .5, 0);
  const deckTop = face(scene, paper(null), true);
  deckTop.scale.setScalar(1.3);
  const pile = Array.from({ length:7 }, wholeCard), flying = Array.from({ length:12 }, wholeCard);
  const jitter = id => (id * 7919 % 101) / 101 - .5;
  pile.concat(flying).forEach(node => node.scale.setScalar(1.3));
  const restOf = id => ({ x:1.3 + jitter(id) * .22, z:jitter(id + 37) * .22, turn:jitter(id + 11) * .5 });

  // A card thrown across the table goes up in an arc and, when it is played, turns over on the way.
  function fly(key, node, from, to, delay, flip, done) {
    const total = 430 + delay;
    animate(key, total, t => {
      const k = Math.max(0, (t * total - delay) / 430), e = 1 - (1 - k) ** 2.4;
      node.visible = k > 0;
      node.position.set(from.x + (to.x - from.x) * e, .2 + (to.y - .2) * e + Math.sin(Math.PI * e) * 1.6, from.z + (to.z - from.z) * e);
      node.rotation.set(0, from.turn + (to.turn - from.turn) * e, flip ? Math.PI * (1 - e) : 0);
      if (t === 1) done?.();
    });
  }
  let seen = null;
  function show(g) {
    const { event } = g, key = [g.tick, event.type, event.seat, g.hands.map(h => h.length)].join();
    const fresh = seen !== null && seen !== key;
    seen = key;
    seats.forEach(({ backs, pen }, i) => {
      const count = Math.min(24, g.hands[i].length), gap = Math.min(.62, 4 / Math.max(1, count - 1));
      backs.forEach((card, k) => {
        const off = (k - (count - 1) / 2) * gap;
        card.visible = k < count;
        card.position.set(off, .012 * k, off * off * .05);
        card.rotation.z = -off * .09;
      });
      plateArt(pen, i, g.hands[i].length, i === g.current && !g.result);
    });
    const tall = Math.max(.02, g.deck.length * .011);
    deckBody.scale.y = tall;
    deckBody.position.y = tall / 2 + .05;
    deckTop.position.set(-1.3, tall + .06, 0);
    deckTop.visible = deckBody.visible = g.deck.length > 0;
    const cards = g.pile.slice(-pile.length), last = cards.length - 1;
    // Stop a card still in the air before it is given a new place.
    pile.forEach((_, k) => animate("pile" + k, 0, () => {}));
    // A Clear Out throws down several cards, one after the other.
    const thrown = fresh && event.type === "play" ? 1 + Math.min(last, event.swept || event.also || 0) : 0;
    pile.forEach((node, k) => {
      const id = cards[k];
      node.visible = k <= last;
      if (k > last) return;
      // Only the top wild shows its colour, since older ones no longer matter.
      node.front.material = paper(id, k === last && g.phase !== "color" ? g.color : null);
      const rest = { ...restOf(id), y:.07 + k * .014 };
      if (last - k < thrown) fly("pile" + k, node, seats[event.seat], rest, (thrown - 1 - last + k) * 120, true);
      else {
        node.position.set(rest.x, rest.y, rest.z);
        node.rotation.set(0, rest.turn, 0);
      }
    });
    // Cards taken from the deck
    const taker = seats[event.hit ?? (event.type === "catch" ? event.from : event.seat)], count = fresh && event.count || 0;
    const deck = { x:-1.3, z:0, turn:0 }, middle = { x:0, z:0, turn:2 };
    // Each card in the air: where from, where to and how long to wait.
    const flights = !fresh ? [] : event.storm ? seats.flatMap((seat, i) => event.storm[i] ? [[deck, seat, 380 + i * 90]] : []) :
      event.to !== undefined ? [[seats[event.seat], seats[event.to], 300]] :
      event.gust ? seats.map((seat, i) => [seat, seats[(i + g.dir + n) % n], 300 + i * 60]) :
      event.whirl ? [...seats.map((seat, i) => [seat, middle, 250 + i * 50]), ...seats.map((seat, i) => [middle, seat, 800 + i * 50])] :
      Array.from({ length:count }, (_, k) => [deck, taker, k * 110 + (event.type === "play" ? 380 : 0)]);
    flying.forEach((node, k) => {
      animate("take" + k, 0, () => { node.visible = false; });
      const [from, to, delay] = flights[k] || [];
      if (from) fly("take" + k, node, from, { ...to, y:.3 }, delay, false,
        () => { node.visible = false; });
    });
    const state = g.color + "/" + g.dir;
    if (state !== ringState) ringArt(g.color, g.dir);
    ringState = state;
    if (fresh) {
      const third = Math.PI * 2 / 3, from = ringFace.rotation.z % third;
      animate("ring", 700, t => { ringFace.rotation.z = from - g.dir * third * (1 - (1 - t) ** 3); });
    }
    kit.invalidate();
  }
  function dispose() {
    papers.forEach(sheet => { sheet.map.dispose(); sheet.dispose(); });
    kit.dispose();
  }
  kit.canvas.setAttribute("aria-label", "The card table");
  return { canvas:kit.canvas, show, dispose };
}
// Without WebGL the deck and the pile are plain pictures, with the players listed above them.
function knowFlat(names, colors) {
  const canvas = document.createElement("div");
  canvas.className = "yk-flat";
  return { canvas, dispose() {}, show(g) {
    const top = GamesBoardKnow.top(g), picked = g.phase !== "color" ? g.color : null;
    canvas.style.setProperty("--ink", g.color === null ? "#fff6e0" : KnowCards.inks[g.color]);
    canvas.innerHTML = '<ul>' + names.map((name, i) => '<li style="--team:' + colors[i] + '" class="' + (i === g.current ? "now" : "") + '">' + safeText(name) + " <b>" + g.hands[i].length + "</b></li>").join("") +
      '</ul><div>' + (g.deck.length ? '<img alt="Deck" src="' + KnowCards.picture(null) + '">' : "") + '<img alt="' + GamesBoardKnow.label(top) + '" src="' + KnowCards.picture(top, picked) + '"></div>';
  } };
}
