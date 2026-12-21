// Shared wheel artwork and 3D tabletop for Trivial Chase.
// Both the WebGL2 table and the 2D flat fallback use the same plan and tile faces.
function trivialTileFace(ctx, space, width, height, flip = false) {
  const { categories } = GamesBoardTrivial;
  const cat = space.category >= 0 ? categories[space.category] : null;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  if (flip) {
    ctx.translate(width / 2, height / 2);
    ctx.rotate(Math.PI);
    ctx.translate(-width / 2, -height / 2);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const midX = width / 2, midY = height / 2;

  if (space.kind === "rollAgain") {
    ctx.fillStyle = "#f9edd0";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#d19b3f";
    ctx.lineWidth = Math.max(4, width * 0.05);
    ctx.strokeRect(width * 0.07, height * 0.06, width * 0.86, height * 0.88);
    ctx.fillStyle = "#9c4f1d";
    ctx.font = "bold " + Math.round(Math.min(width, height) * 0.44) + "px 'Segoe UI Symbol', Arial";
    ctx.fillText("↻", midX, height * 0.42);
    ctx.fillStyle = "#2b1c12";
    ctx.font = "bold " + Math.round(width * 0.21) + "px Arial";
    ctx.fillText("ROLL", midX, height * 0.77, width * 0.84);
    ctx.restore();
    return;
  }

  if (space.kind === "hq" && cat) {
    ctx.fillStyle = cat.color;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#ffe296";
    ctx.lineWidth = Math.max(6, width * 0.065);
    ctx.strokeRect(width * 0.06, height * 0.05, width * 0.88, height * 0.9);
    ctx.strokeStyle = "#ffffff55";
    ctx.lineWidth = 2;
    ctx.strokeRect(width * 0.13, height * 0.11, width * 0.74, height * 0.78);
    // Keep the HQ band on the inner side (away from the outer-rim crystal) while keeping text upright.
    const bandY = flip ? height * 0.14 : height * 0.63;
    const bandH = height * 0.25;
    const symY = flip ? height * 0.62 : height * 0.4;
    ctx.fillStyle = cat.ink;
    ctx.font = "bold " + Math.round(width * 0.4) + "px 'Segoe UI Symbol', Arial";
    ctx.fillText(cat.symbol, midX, symY);
    ctx.fillStyle = "#16192c";
    ctx.fillRect(width * 0.14, bandY, width * 0.72, bandH);
    ctx.fillStyle = "#ffe59e";
    ctx.font = "bold " + Math.round(width * 0.22) + "px Georgia, serif";
    ctx.fillText("HQ", midX, bandY + bandH * 0.54);
    ctx.restore();
    return;
  }

  if (cat) {
    ctx.fillStyle = cat.color;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#ffffff18";
    ctx.fillRect(width * 0.08, height * 0.08, width * 0.84, height * 0.36);
    ctx.strokeStyle = "#0e152844";
    ctx.lineWidth = Math.max(3, width * 0.04);
    ctx.strokeRect(width * 0.04, height * 0.04, width * 0.92, height * 0.92);
    ctx.fillStyle = cat.ink;
    ctx.font = "bold " + Math.round(Math.min(width, height) * 0.48) + "px 'Segoe UI Symbol', Arial";
    ctx.fillText(cat.symbol, midX, midY + 2);
  }
  ctx.restore();
}

function trivialHubFace(ctx, size) {
  const { categories } = GamesBoardTrivial;
  const cx = size / 2, cy = size / 2, r = size * 0.48;
  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  grad.addColorStop(0, "#fff4d6");
  grad.addColorStop(0.68, "#ecd39d");
  grad.addColorStop(1, "#c79a4d");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Six faceted gem diamonds around the inner rosette (not wedges).
  categories.forEach((cat, i) => {
    const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    const gx = cx + Math.cos(a) * r * 0.68;
    const gy = cy + Math.sin(a) * r * 0.68;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = cat.color;
    ctx.strokeStyle = "#171d33";
    ctx.lineWidth = size * 0.015;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.19);
    ctx.lineTo(r * 0.14, 0);
    ctx.lineTo(0, r * 0.19);
    ctx.lineTo(-r * 0.14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = "#16203a";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f2c972";
  ctx.lineWidth = size * 0.022;
  ctx.stroke();

  ctx.fillStyle = "#ffe8ae";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + Math.round(size * 0.16) + "px Georgia, serif";
  ctx.fillText("HUB", cx, cy + 2);
}

function trivialPlan(ctx) {
  const { categories } = GamesBoardTrivial;
  const cx = 768, cy = 768;
  const wash = ctx.createRadialGradient(cx, cy, 40, cx, cy, 780);
  wash.addColorStop(0, "#2b2957");
  wash.addColorStop(0.62, "#191c3e");
  wash.addColorStop(1, "#0d1128");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1536, 1536);

  // Subtle celestial starburst radiating from the hub.
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 72; i++) {
    ctx.rotate(Math.PI / 36);
    ctx.fillStyle = "#f6d78a0a";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-28, -685);
    ctx.lineTo(0, -685);
    ctx.fill();
  }
  ctx.restore();

  // Outer board border hairline.
  ctx.strokeStyle = "#e3b97288";
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 1484, 1484);

  // Main wheel backing disc and gilded track rings.
  const pxPerUnit = 1536 / 10.89;
  const wheelOuter = 4.92 * pxPerUnit;
  const ringInner = 3.84 * pxPerUnit;
  const wheelGrad = ctx.createRadialGradient(cx, cy, 60, cx, cy, wheelOuter);
  wheelGrad.addColorStop(0, "#232550");
  wheelGrad.addColorStop(0.75, "#151a39");
  wheelGrad.addColorStop(1, "#101530");
  ctx.fillStyle = wheelGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, wheelOuter, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#e5be74";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, wheelOuter, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#e5be7499";
  ctx.lineWidth = 3;
  for (const rad of [wheelOuter - 14, ringInner, ringInner - 14, 1.12 * pxPerUnit]) {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Six spoke rails & subtle category crests in the open wheel bays.
  for (let s = 0; s < 6; s++) {
    const a = -Math.PI / 2 + (s / 6) * Math.PI * 2;
    ctx.strokeStyle = "#e5be7477";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    ctx.lineTo(cx + Math.cos(a) * 570, cy + Math.sin(a) * 570);
    ctx.stroke();

    // Subtle sector bay watermark between spokes.
    const midA = a + Math.PI / 6;
    const cat = categories[s];
    const bx = cx + Math.cos(midA) * 355;
    const by = cy + Math.sin(midA) * 355;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = cat.color + "1c";
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cat.color + "55";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = cat.color + "66";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 52px 'Segoe UI Symbol', Arial";
    ctx.fillText(cat.symbol, 0, -4);
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillStyle = "#f2d69977";
    ctx.fillText(cat.short.toUpperCase(), 0, 42);
    ctx.restore();
  }

  // Top corner title crests.
  ctx.textAlign = "left";
  ctx.fillStyle = "#f7d991";
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText("TRIVIAL", 56, 98);
  ctx.font = "bold 24px Arial";
  ctx.fillStyle = "#b8c6e2";
  ctx.fillText("SIX-GEM WHEEL", 58, 134);

  ctx.textAlign = "right";
  ctx.fillStyle = "#f7d991";
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText("CHASE", 1480, 98);
  ctx.font = "bold 24px Arial";
  ctx.fillStyle = "#b8c6e2";
  ctx.fillText("RACE TO THE HUB", 1478, 134);
}

function trivialTable(colors, onPick, onLost, onDice) {
  const T = TableThree;
  const G = GamesBoardTrivial;
  const points = GamesBoardTable.wheelLayout(G.sectors, G.between, G.spokeLen);
  const kit = GamesBoardTable.createScene(onLost, {
    yaw: -0.028,
    elevation: 1.09,
    zoom: 0.97,
    height: 11.2,
    width: 12.6,
  });
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build({ scene, box, disc, group, decal, mesh, paint, print, animate, pickable, view, invalidate }) {
    // Rich midnight-indigo baize felt.
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#1c193c";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 80000; i++) {
        ctx.fillStyle = i % 2 ? "#8e96d812" : "#07071a80";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = T.RepeatWrapping;
    cloth.map.repeat.set(24, 24);
    decal(scene, cloth, 90, 90, 0, -0.52, 0);

    // Walnut & brushed-brass square frame holding the wheel.
    const wood = print(1024, 1024, ctx => {
      ctx.fillStyle = "#6e3820";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2800; i++) {
        const y = Math.random() * 1024;
        ctx.strokeStyle = i % 2 ? "#ffd17a1e" : "#2b120844";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(360, y + Math.sin(y / 50) * 18, 620, y - 14, 1024, y);
        ctx.stroke();
      }
    });
    box(scene, "#3a1e17", 11.4, 0.4, 11.4, 0, -0.32, 0, 0.14);
    box(scene, "#db9f48", 11.35, 0.07, 11.35, 0, -0.22, 0, 0.03);
    box(scene, wood, 11.38, 0.2, 11.38, 0, -0.1, 0, 0.09);
    box(scene, "#e4b25c", 10.98, 0.04, 10.98, 0, 0, 0, 0.02);
    decal(scene, print(1536, 1536, trivialPlan), 10.89, 10.89, 0, 0.025, 0);
    for (const x of [-5.56, 5.56]) for (const z of [-5.56, 5.56]) {
      disc(scene, "#f6cb71", 0.065, 0.028, x, 0.01, z, 0.05);
    }

    // Raised brass spoke rails connecting hub to each HQ.
    for (let s = 0; s < G.sectors; s++) {
      const a = -Math.PI / 2 + (s / G.sectors) * Math.PI * 2;
      const rail = group(scene, Math.cos(a) * 2.45, 0.045, Math.sin(a) * 2.45);
      rail.rotation.y = -a - Math.PI / 2;
      box(rail, "#cfa252", 0.16, 0.045, 3.05, 0, 0, 0, 0.012);
    }

    // Faceted gem materials (shared per category for HQ monuments and mover crystal slots).
    const gemMats = G.categories.map(cat => new T.MeshStandardMaterial({
      color: cat.color,
      emissive: cat.color,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.14,
    }));
    const emptySocketMat = new T.MeshStandardMaterial({
      color: "#2b2a3d",
      roughness: 0.72,
      metalness: 0.25,
    });
    const gemGeo = new T.DodecahedronGeometry(0.066, 0);
    const hqGemGeo = new T.DodecahedronGeometry(0.115, 0);

    // Build all 61 spaces (hub + 36 ring + 24 spokes).
    const tiles = points.map((pt, i) => {
      const space = G.board[i];
      const root = group(scene, pt.x, 0.035, pt.z);
      root.rotation.y = pt.rotY;

      if (space.kind === "hub") {
        const plinth = disc(root, "#d4a44e", 0.99, 0.14, 0, 0.07, 0, 0.95, 36);
        const halo = disc(root, "#ffe066", 1.12, 0.04, 0, 0.03, 0, 1.1, 36);
        halo.visible = false;
        const mat = print(384, 384, ctx => trivialHubFace(ctx, 384));
        const top = mesh(root, new T.CylinderGeometry(0.91, 0.91, 0.015, 36), mat, 0, 0.145, 0);
        top.castShadow = false;
        // Align CylinderGeometry cap UV cleanly by using a circular plane decal instead.
        top.visible = false;
        const face = decal(root, mat, 1.82, 1.82, 0, 0.144, 0);
        face.material.transparent = true;
        pickable(plinth, () => onPick(i));
        pickable(face, () => onPick(i));
        return (isReachable, isCurrent) => {
          root.position.y = isReachable ? 0.12 : isCurrent ? 0.07 : 0.035;
          plinth.material = paint(isReachable ? "#ffcf40" : isCurrent ? "#f0c164" : "#c99846");
          halo.visible = isReachable;
        };
      }

      const h = space.kind === "hq" ? 0.165 : 0.125;
      const baseColor = space.kind === "hq" ? "#cfa049" : "#7c6548";
      const edge = box(root, baseColor, pt.w, h, pt.d, 0, h / 2, 0, 0.028);
      const pw = Math.round(pt.w * 240), ph = Math.round(pt.d * 240);
      const flip = Math.sin(pt.angle) > 0.22;
      const mat = print(pw, ph, ctx => trivialTileFace(ctx, space, pw, ph, flip));
      const face = decal(root, mat, pt.w - 0.03, pt.d - 0.03, 0, h + 0.003, 0);
      const beacon = box(root, "#ffdf66", pt.w + 0.08, 0.036, pt.d + 0.08, 0, 0.02, 0, 0.014);
      beacon.visible = false;

      if (space.kind === "hq") {
        // Miniature faceted category crystal mounted at the outer rim of each HQ space.
        const plinth = disc(root, "#1a2038", 0.125, 0.06, 0, h + 0.03, -pt.d * 0.44, 0.1, 16);
        plinth.castShadow = true;
        const crystal = mesh(root, hqGemGeo, gemMats[space.category], 0, h + 0.145, -pt.d * 0.44);
        crystal.rotation.set(0.4, 0.6, 0.2);
      }

      pickable(edge, () => onPick(i));
      pickable(face, () => onPick(i));
      return (isReachable, isCurrent) => {
        root.position.y = isReachable ? 0.135 : isCurrent ? 0.075 : 0.035;
        edge.material = paint(isReachable ? "#ffcf40" : isCurrent ? "#f0c164" : baseColor);
        beacon.visible = isReachable;
      };
    });

    // Build custom player movers (1-6 teams) with 6 visible faceted crystal gem slots.
    const movers = colors.map(color => {
      const piece = group(scene, 0, 0.18, 0);
      const ring = disc(piece, "#ffd447", 0.29, 0.036, 0, 0.04, 0, 0.28, 28);
      disc(piece, "#131e33", 0.23, 0.06, 0, 0.03, 0, 0.22, 24);
      disc(piece, color, 0.2, 0.25, 0, 0.18, 0, 0.14, 24);
      // Brushed-brass 6-socket crown gallery holding the 6 faceted category gems.
      disc(piece, "#dfb05a", 0.25, 0.055, 0, 0.31, 0, 0.24, 24);
      disc(piece, "#19253f", 0.18, 0.04, 0, 0.34, 0, 0.16, 18);
      // Central team spire finial.
      disc(piece, color, 0.085, 0.18, 0, 0.43, 0, 0.035, 16);
      disc(piece, "#ffe6a6", 0.048, 0.045, 0, 0.53, 0, 0.04, 12);

      const gems = G.categories.map((cat, slot) => {
        const a = -Math.PI / 2 + (slot / 6) * Math.PI * 2;
        const gx = Math.cos(a) * 0.185;
        const gz = Math.sin(a) * 0.185;
        disc(piece, "#9c742e", 0.055, 0.025, gx, 0.34, gz, 0.048, 10);
        const crystal = mesh(piece, gemGeo, emptySocketMat, gx, 0.39, gz);
        crystal.rotation.set(0.35, a, 0.25);
        crystal.scale.setScalar(0.42);
        return crystal;
      });
      return { piece, ring, gems };
    });

    // Single recessed brass-and-leather die tray & 3D ivory die in bottom-right corner.
    const dieTray = group(scene, 4.3, 0.03, 4.18);
    disc(dieTray, "#d6a44e", 0.88, 0.06, 0, 0.03, 0, 0.86, 32);
    disc(dieTray, "#2b1c17", 0.78, 0.07, 0, 0.035, 0, 0.78, 32);
    const dieFaces = [3, 4, 1, 6, 2, 5].map(n => print(128, 128, ctx => {
      ctx.fillStyle = "#fff6d9";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = n === 1 ? "#c6382b" : "#182c3f";
      function pip(px, py) {
        ctx.beginPath();
        ctx.arc(64 + px * 33, 64 + py * 33, n === 1 ? 16 : 10, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (n % 2) pip(0, 0);
      for (const sign of [1, -1]) {
        if (n >= 2) pip(sign, sign);
        if (n >= 4) pip(sign, -sign);
        if (n === 6) pip(sign, 0);
      }
    }));
    const diePivot = group(scene, 4.3, 0.49, 4.18);
    diePivot.rotation.y = -0.28;
    const dieMesh = box(diePivot, dieFaces, 0.82, 0.82, 0.82, 0, 0, 0, 0.12);
    pickable(dieMesh, () => onDice?.());

    function rollDie(value, duration = 620) {
      const [rx, rz] = [[0, 0], [-1, 0], [0, 1], [0, -1], [1, 0], [2, 0]][(value || 1) - 1];
      const start = dieMesh.rotation.clone();
      animate(dieMesh, duration, t => {
        const k = 1 - (1 - t) ** 2;
        const spin = 4 * Math.PI;
        dieMesh.rotation.set(
          start.x * (1 - k) + (rx * Math.PI / 2 + spin) * k,
          0,
          start.z * (1 - k) + (rz * Math.PI / 2 - spin / 2) * k
        );
        dieMesh.position.y = 1.55 * Math.abs(Math.sin(2.8 * Math.PI * t)) * (1 - t);
        dieMesh.position.z = 0.25 * Math.sin(Math.PI * t);
        if (t === 1) {
          dieMesh.rotation.set(rx * Math.PI / 2, 0, rz * Math.PI / 2);
          dieMesh.position.set(0, 0, 0);
        }
      });
    }
    rollDie(1, 0);

    // Brass-framed Question Card Deck & Rising 3D Question Card in bottom-left corner.
    const deckRoot = group(scene, -4.34, 0.03, 4.08);
    deckRoot.rotation.y = 0.24;
    box(deckRoot, "#c79744", 1.44, 0.08, 1.84, 0, 0.04, 0, 0.03);
    box(deckRoot, "#f7e8c6", 1.28, 0.22, 1.66, 0, 0.16, 0, 0.035);
    const risingCard = group(deckRoot, 0, 0.3, 0);
    box(risingCard, "#faf0d4", 1.28, 0.055, 1.66, 0, 0, 0, 0.024);
    const backMat = print(256, 340, ctx => {
      ctx.fillStyle = "#1d274b";
      ctx.fillRect(0, 0, 256, 340);
      ctx.strokeStyle = "#f2ca74";
      ctx.lineWidth = 5;
      ctx.strokeRect(10, 10, 236, 320);
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 216, 300);
      ctx.fillStyle = "#f7d47c";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 92px Georgia, serif";
      ctx.fillText("✦", 128, 138);
      ctx.font = "bold 34px Georgia, serif";
      ctx.fillText("TRIVIAL", 128, 224);
      ctx.fillText("CHASE", 128, 266);
    });
    decal(risingCard, backMat, 1.22, 1.6, 0, 0.03, 0);
    // Paint at 3x the layout size so the card stays crisp on a TV. Layout below is in 288x380 card units.
    const CARD_SCALE = 3;
    const frontMat = print(288 * CARD_SCALE, 380 * CARD_SCALE, () => {});
    const frontFace = decal(risingCard, frontMat, 1.22, 1.6, 0, -0.03, 0);
    frontFace.rotation.x = Math.PI / 2;
    frontFace.rotation.z = Math.PI;

    // Largest font (in card units) that fits the prompt in the space below the header.
    function fitPrompt(ctx, prompt, top) {
      const words = prompt.split(/\s+/).filter(Boolean);
      for (let size = 34; size >= 16; size -= 2) {
        ctx.font = "bold " + size + "px Georgia, serif";
        const rows = [];
        let row = "";
        for (const word of words) {
          const next = row ? row + " " + word : word;
          if (row && ctx.measureText(next).width > 250) { rows.push(row); row = word; }
          else row = next;
        }
        if (row) rows.push(row);
        const lead = Math.round(size * 1.28);
        if (top + rows.length * lead <= 360 && rows.every(r => ctx.measureText(r).width <= 260)) return { rows, lead };
      }
      return { rows: [prompt], lead: 22 };
    }

    function paintQuestionCard(category, line, isHq, isFinal) {
      const cat = G.categories[category] || G.categories[0];
      const ctx = frontMat.map.image.getContext("2d");
      ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);
      ctx.fillStyle = "#fff5dc";
      ctx.fillRect(0, 0, 288, 380);
      ctx.fillStyle = cat.color;
      ctx.fillRect(0, 0, 288, 86);
      ctx.strokeStyle = "#d9a94e";
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 276, 368);
      ctx.fillStyle = cat.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 30px Arial";
      ctx.fillText(cat.symbol + " " + cat.short.toUpperCase(), 144, 46, 254);

      if (isFinal || isHq) {
        ctx.fillStyle = "#16203a";
        ctx.fillRect(40, 98, 208, 34);
        ctx.fillStyle = "#ffe084";
        ctx.font = "bold 20px Georgia, serif";
        ctx.fillText(isFinal ? "FINAL QUESTION" : "HEADQUARTERS", 144, 116);
      }

      const prompt = typeof line === "string" ? line.split("|")[1] || "" : "";
      const top = isFinal || isHq ? 146 : 104;
      const { rows, lead } = fitPrompt(ctx, prompt, top);
      ctx.fillStyle = "#162138";
      const start = top + (360 - top - rows.length * lead) / 2 + lead / 2;
      rows.forEach((r, k) => ctx.fillText(r, 144, start + k * lead, 260));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      frontMat.map.needsUpdate = true;
    }

    function poseCard(lift) {
      // lift in [0..1]: rises off the deck, turns face-up toward camera, and hovers cleanly.
      risingCard.position.set(lift * 0.35, 0.3 + lift * 1.4, -lift * 0.3);
      risingCard.rotation.set(lift * 0.18, -lift * 0.14, lift * Math.PI);
      risingCard.scale.setScalar(1 + lift * 0.42);
    }
    poseCard(0);

    function tokenPoint(spaceIdx, team, positions) {
      const pt = points[spaceIdx];
      const baseY = spaceIdx === 0 ? 0.18 : G.board[spaceIdx].kind === "hq" ? 0.2 : 0.16;
      const mates = positions
        ? positions.map((pos, idx) => pos === spaceIdx ? idx : -1).filter(idx => idx >= 0)
        : [team];
      const slot = Math.max(0, mates.indexOf(team));
      if (spaceIdx === 0) {
        if (mates.length <= 1) return { x: 0, y: baseY, z: 0 };
        const a = -Math.PI / 2 + (slot / mates.length) * Math.PI * 2;
        const r = mates.length === 2 ? 0.38 : 0.5;
        return { x: Math.cos(a) * r, y: baseY, z: Math.sin(a) * r };
      }
      if (mates.length <= 1) return { x: pt.x, y: baseY, z: pt.z };
      const a = -Math.PI / 2 + (slot / mates.length) * Math.PI * 2;
      const r = 0.22;
      return { x: pt.x + Math.cos(a) * r, y: baseY, z: pt.z + Math.sin(a) * r };
    }

    let close = false, focus = points[0];
    function preset(zoom) {
      close = zoom;
      view(close ? focus : null);
    }

    function update({ positions, tokensByTeam, active, reachable, question, die }) {
      const reachSet = new Set(reachable || []);
      const curPos = positions[active] ?? 0;
      tiles.forEach((renderTile, i) => renderTile(reachSet.has(i), curPos === i));

      movers.forEach(({ piece, ring, gems }, i) => {
        const pos = positions[i];
        piece.visible = pos >= 0;
        if (!piece.visible) return;
        ring.visible = i === active;
        piece.scale.setScalar(i === active ? 1.12 : 0.94);
        const pt = tokenPoint(pos, i, positions);
        piece.position.set(pt.x, pt.y, pt.z);
        const earned = new Set(tokensByTeam[i] || []);
        gems.forEach((crystal, catId) => {
          const has = earned.has(catId);
          crystal.material = has ? gemMats[catId] : emptySocketMat;
          crystal.scale.setScalar(has ? 1.1 : 0.42);
        });
      });

      if (question) {
        paintQuestionCard(question.category, question.line, question.hq, question.final);
        poseCard(1);
      } else {
        poseCard(0);
      }

      focus = points[curPos];
      rollDie(die, 0);
      if (close) preset(true);
      invalidate();
    }

    function play(events, active, finalState, done) {
      const mover = movers[active];
      const piece = mover.piece;
      const steps = [];
      let total = 0;
      let from = piece.position.clone();

      for (const ev of events) {
        if (ev.die) {
          rollDie(ev.die, 620);
          total += 620;
        } else if (ev.hop !== undefined) {
          const to = tokenPoint(ev.hop, active, null);
          const origin = from;
          steps.push({
            start: total,
            duration: 125,
            tick: t => {
              piece.position.set(
                origin.x + (to.x - origin.x) * t,
                origin.y + (to.y - origin.y) * t + 0.38 * Math.sin(Math.PI * t),
                origin.z + (to.z - origin.z) * t
              );
            },
          });
          from = to;
          total += 125;
        } else if (ev.deck !== undefined) {
          const q = finalState.question;
          paintQuestionCard(ev.deck, ev.line, q?.hq, q?.final);
          steps.push({
            start: total,
            duration: 540,
            tick: t => {
              const ease = 1 - (1 - t) ** 3;
              poseCard(ease);
            },
          });
          total += 540;
        } else if (ev.token !== undefined) {
          const crystal = movers[ev.team]?.gems[ev.token];
          if (crystal) {
            crystal.material = gemMats[ev.token];
            steps.push({
              start: total,
              duration: 420,
              tick: t => {
                const pop = 1.1 + 0.65 * Math.sin(Math.PI * t);
                crystal.scale.setScalar(pop);
              },
            });
            total += 420;
          }
        }
      }

      if (!total) {
        done();
        return;
      }
      if (close) preset(false);
      animate(piece, total, t => {
        const now = t * total;
        for (const part of steps) {
          if (now < part.start) break;
          part.tick(Math.min(1, (now - part.start) / part.duration));
        }
        if (t === 1) done();
      });
    }

    return { canvas: kit.canvas, dispose: kit.dispose, preset, update, play };
  }
}
