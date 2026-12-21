// Shared 2D/3D canvas card artwork and Three.js tabletop for Codewords.
// Both the WebGL2 tabletop and the flat 2D fallback share the exact same high-contrast card textures.

function codewordsRoleStyle(role) {
  const D = CodewordsData;
  if (role === 0) return D.teams[0];
  if (role === 1) return D.teams[1];
  if (role === "loss") return D.roles.loss;
  return D.roles.neutral;
}

function codewordsWordCard(ctx, word, coord, width, height, options = {}) {
  const { peekRole = null, pending = false, selectable = false } = options;
  ctx.clearRect(0, 0, width, height);

  // Warm ivory cardstock gradient for maximum legibility at 3 m on a TV.
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#fdf8ec");
  bg.addColorStop(0.55, "#f7eed8");
  bg.addColorStop(1, "#ede0c2");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Crisp inner card border.
  ctx.strokeStyle = pending ? "#d99b1e" : "#bfa67a";
  ctx.lineWidth = pending ? 16 : 8;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Top dossier strip with coordinate badge.
  ctx.fillStyle = "#e6d6b5";
  ctx.fillRect(24, 24, width - 48, 44);
  ctx.fillStyle = "#6c5737";
  ctx.font = "700 24px Consolas, 'Courier New', monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(coord, 38, 46);

  // Subtle decorative dossier divider dot on right.
  ctx.fillStyle = selectable ? "#8a6d3f" : "#b09973";
  ctx.beginPath();
  ctx.arc(width - 46, 46, 7, 0, Math.PI * 2);
  ctx.fill();

  // If offline TV peek is active, paint a clear colour-coded spy key band and emblem.
  if (peekRole !== null && peekRole !== undefined) {
    const st = codewordsRoleStyle(peekRole);
    ctx.fillStyle = st.color;
    ctx.fillRect(24, 24, width - 48, 44);
    ctx.strokeStyle = st.color;
    ctx.lineWidth = 18;
    ctx.strokeRect(13, 13, width - 26, height - 26);
    ctx.fillStyle = st.ink;
    ctx.font = "800 25px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tag = peekRole === 0 ? "◆ TEAM 1" : peekRole === 1 ? "▲ TEAM 2" : peekRole === "loss" ? "✕ BLACKOUT" : "○ NEUTRAL";
    ctx.fillText(tag, width / 2, 46);
  }

  // Word nameplate recessed cream box for clean separation.
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(30, 84, width - 60, height - 114);
  ctx.strokeStyle = "#d8c6a3";
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 84, width - 60, height - 114);

  // Extra-large, bold, ultra-high-contrast uppercase word centered cleanly.
  const label = String(word).toUpperCase();
  ctx.fillStyle = "#121521";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let fontSize = 74;
  if (label.length >= 11) fontSize = 54;
  else if (label.length >= 9) fontSize = 62;
  else if (label.length >= 7) fontSize = 68;
  ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
  while (ctx.measureText(label).width > width - 92 && fontSize > 36) {
    fontSize -= 4;
    ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
  }
  ctx.fillText(label, width / 2, 84 + (height - 114) / 2 + 2, width - 84);
}

function codewordsRevealedCard(ctx, word, role, width, height) {
  const st = codewordsRoleStyle(role);
  const isLoss = role === "loss";
  const isNeutral = role === "neutral";
  ctx.clearRect(0, 0, width, height);

  // Rich enamel gradient background.
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  if (isLoss) {
    bg.addColorStop(0, "#242736");
    bg.addColorStop(0.5, "#141620");
    bg.addColorStop(1, "#0a0c12");
  } else if (isNeutral) {
    bg.addColorStop(0, "#d7c7a5");
    bg.addColorStop(1, "#b4a07c");
  } else {
    bg.addColorStop(0, st.color);
    bg.addColorStop(1, st.dark);
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle geometric dossier line texture.
  ctx.save();
  ctx.strokeStyle = isLoss ? "#ff5c5c26" : isNeutral ? "#3c2f1d16" : "#ffffff1c";
  ctx.lineWidth = 3;
  for (let i = -height; i < width + height; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - height * 0.45, height);
    ctx.stroke();
  }
  ctx.restore();

  // Outer brass / accent border.
  ctx.strokeStyle = isLoss ? "#f0b443" : isNeutral ? "#847254" : "#ffe19e";
  ctx.lineWidth = isLoss ? 14 : 10;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Central geometric agency emblem (original, no third-party art).
  const cx = width / 2, cy = height * 0.4;
  ctx.save();
  ctx.translate(cx, cy);
  if (isLoss) {
    // Octagonal hazard seal
    ctx.fillStyle = "#2b1318";
    ctx.strokeStyle = "#ff5c5c";
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rx = Math.cos(a) * 64, ry = Math.sin(a) * 64;
      if (k === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff6e6e";
    ctx.font = "900 72px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✕", 0, 3);
  } else if (role === 0) {
    // Crimson diamond seal
    ctx.fillStyle = "#ffffff22";
    ctx.strokeStyle = "#ffe5a8";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(66, 0);
    ctx.lineTo(0, 62);
    ctx.lineTo(-66, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff8ee";
    ctx.font = "900 62px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("◆", 0, 3);
  } else if (role === 1) {
    // Cobalt chevron / triangle shield
    ctx.fillStyle = "#ffffff22";
    ctx.strokeStyle = "#d9ecff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(64, 48);
    ctx.lineTo(-64, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2f8ff";
    ctx.font = "900 54px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("▲", 0, 12);
  } else {
    // Neutral bystander ring
    ctx.fillStyle = "#ffffff24";
    ctx.strokeStyle = "#5c4d35";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#352b1d";
    ctx.font = "900 58px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("○", 0, 2);
  }
  ctx.restore();

  // Lower ribbon showing the role + original word so players still know what was uncovered.
  ctx.fillStyle = isLoss ? "#2b1318" : isNeutral ? "#433827" : "#0e1524cc";
  ctx.fillRect(24, height - 96, width - 48, 72);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isLoss ? "#ff7d7d" : isNeutral ? "#f2e5cb" : "#ffe6a6";
  ctx.font = "800 21px Arial, sans-serif";
  const roleTag = isLoss ? "BLACKOUT · LOSS" : isNeutral ? "BYSTANDER" : (role === 0 ? "TEAM 1 AGENT" : "TEAM 2 AGENT");
  ctx.fillText(roleTag, width / 2, height - 76);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(String(word).toUpperCase(), width / 2, height - 43, width - 76);
}

function codewordsPlacardFace(ctx, state, width, height) {
  const D = CodewordsData;
  ctx.clearRect(0, 0, width, height);

  // Dark walnut-slate placard face with brass hairline frame.
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#1c2433");
  bg.addColorStop(1, "#0f1520");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const activeTeam = state.phase === "over" && state.winner >= 0 ? D.teams[state.winner] : D.teams[state.current] || D.teams[0];
  const isLossEnd = state.phase === "over" && state.lossReason === "lossCard";

  ctx.strokeStyle = isLossEnd ? "#ff5c5c" : "#e3b969";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Left team colour accent strip.
  ctx.fillStyle = isLossEnd ? "#ff5c5c" : activeTeam.color;
  ctx.fillRect(16, 16, 26, height - 32);

  ctx.textBaseline = "middle";
  if (state.phase === "over") {
    ctx.textAlign = "center";
    ctx.fillStyle = isLossEnd ? "#ff9898" : "#ffe296";
    ctx.font = "800 26px Arial, sans-serif";
    const sub = state.lossReason === "lossCard"
      ? "BLACKOUT CARD REVEALED"
      : state.lossReason === "outOfTurns"
        ? "OUT OF TURNS"
        : "ALL AGENTS UNCOVERED";
    ctx.fillText(sub, width / 2 + 12, 54);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 56px Georgia, serif";
    const headline = state.winner >= 0
      ? `${activeTeam.symbol} ${activeTeam.label.toUpperCase()} WINS!`
      : "MISSION FAILED";
    ctx.fillText(headline, width / 2 + 12, 126, width - 80);
    return;
  }

  if (state.phase === "guess" && state.clue) {
    // Current clue + large number badge + guesses left.
    ctx.textAlign = "left";
    ctx.fillStyle = activeTeam.light;
    ctx.font = "800 24px Arial, sans-serif";
    const teamTag = state.teams === 1
      ? `TURN ${state.turnNumber}/${state.maxTurns} · CURRENT CLUE`
      : `${activeTeam.symbol} ${activeTeam.label.toUpperCase()} (${activeTeam.name.toUpperCase()}) · CURRENT CLUE`;
    ctx.fillText(teamTag, 64, 46);

    ctx.fillStyle = "#fff9ec";
    let clueSize = 74;
    const clueWord = state.clue.word.toUpperCase();
    ctx.font = `900 ${clueSize}px "Segoe UI", Arial, sans-serif`;
    while (ctx.measureText(clueWord).width > width - 270 && clueSize > 40) {
      clueSize -= 4;
      ctx.font = `900 ${clueSize}px "Segoe UI", Arial, sans-serif`;
    }
    ctx.fillText(clueWord, 64, 124, width - 270);

    // Clue number medallion on right.
    const bx = width - 168, by = 28, bw = 134, bh = 136;
    ctx.fillStyle = activeTeam.color;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#ffe5a3";
    ctx.lineWidth = 5;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 74px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(state.clue.number), bx + bw / 2, by + 56);
    const left = GamesBoardOrbit.guessesLeft(state);
    ctx.fillStyle = "#fff1c9";
    ctx.font = "800 20px Arial, sans-serif";
    ctx.fillText(`${left} LEFT`, bx + bw / 2, by + 114);
    return;
  }

  // Clue phase: awaiting clue-giver.
  ctx.textAlign = "center";
  ctx.fillStyle = activeTeam.light;
  ctx.font = "800 26px Arial, sans-serif";
  const header = state.teams === 1
    ? `COOPERATIVE · TURN ${state.turnNumber} OF ${state.maxTurns}`
    : `${activeTeam.symbol} ${activeTeam.label.toUpperCase()} · ${activeTeam.name.toUpperCase()}`;
  ctx.fillText(header, width / 2 + 12, 58);

  ctx.fillStyle = "#fff6e0";
  ctx.font = "900 50px Georgia, serif";
  ctx.fillText("CLUE-GIVER PREPARING CLUE", width / 2 + 12, 126, width - 90);
}

function codewordsKeyCover(ctx, starter, teams, width, height) {
  const starterStyle = CodewordsData.teams[starter] || CodewordsData.teams[0];
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#171f2e";
  ctx.fillRect(0, 0, width, height);

  // Four starting-team edge lights (classic indicator of which team starts with 9 cards).
  ctx.fillStyle = starterStyle.color;
  ctx.fillRect(width * 0.25, 10, width * 0.5, 18);
  ctx.fillRect(width * 0.25, height - 28, width * 0.5, 18);
  ctx.fillRect(10, height * 0.25, 18, height * 0.5);
  ctx.fillRect(width - 28, height * 0.25, 18, height * 0.5);

  ctx.strokeStyle = "#d9af5f";
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f5d384";
  ctx.font = "900 44px Georgia, serif";
  ctx.fillText("SECRET", width / 2, height * 0.38);
  ctx.fillText("KEY", width / 2, height * 0.54);

  ctx.fillStyle = starterStyle.light;
  ctx.font = "800 22px Arial, sans-serif";
  ctx.fillText(teams === 1 ? "9 AGENTS" : `${starterStyle.symbol} ${starterStyle.label.toUpperCase()} · 9`, width / 2, height * 0.74);
}

function codewordsKeyGrid(ctx, state, width, height) {
  const starterStyle = CodewordsData.teams[state.starter] || CodewordsData.teams[0];
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#121722";
  ctx.fillRect(0, 0, width, height);

  // Starting-team border indicators.
  ctx.fillStyle = starterStyle.color;
  ctx.fillRect(width * 0.22, 8, width * 0.56, 14);
  ctx.fillRect(width * 0.22, height - 22, width * 0.56, 14);
  ctx.fillRect(8, height * 0.22, 14, height * 0.56);
  ctx.fillRect(width - 22, height * 0.22, 14, height * 0.56);

  const pad = 34;
  const gap = 8;
  const cell = (width - pad * 2 - gap * 4) / 5;
  for (let i = 0; i < 25; i++) {
    const r = Math.floor(i / 5), c = i % 5;
    const x = pad + c * (cell + gap), y = pad + r * (cell + gap);
    const st = codewordsRoleStyle(state.key[i]);
    ctx.fillStyle = st.color;
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = state.key[i] === "loss" ? "#ff5c5c" : "#ffffff44";
    ctx.lineWidth = state.key[i] === "loss" ? 4 : 2;
    ctx.strokeRect(x, y, cell, cell);
    if (state.revealed[i]) {
      ctx.fillStyle = "#00000077";
      ctx.fillRect(x, y, cell, cell);
      ctx.fillStyle = "#ffffffcc";
      ctx.font = "900 28px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✓", x + cell / 2, y + cell / 2 + 1);
    } else if (state.key[i] === "loss") {
      ctx.fillStyle = "#ff7070";
      ctx.font = "900 30px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✕", x + cell / 2, y + cell / 2 + 1);
    }
  }
}

function codewordsMatSurface(ctx) {
  const W = 1800, H = 1320;
  const grad = ctx.createRadialGradient(W / 2, H * 0.54, 60, W / 2, H * 0.54, W * 0.65);
  grad.addColorStop(0, "#1c3f46");
  grad.addColorStop(0.65, "#142f36");
  grad.addColorStop(1, "#0d1f25");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Fine espionage briefing grid lines.
  ctx.strokeStyle = "#8fd4c918";
  ctx.lineWidth = 2;
  for (let x = 60; x < W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x, H - 28);
    ctx.stroke();
  }
  for (let y = 60; y < H; y += 90) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(W - 28, y);
    ctx.stroke();
  }

  // Brass inner border & corner brackets.
  ctx.strokeStyle = "#e0b76888";
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.strokeStyle = "#e0b76840";
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);
}

function codewordsTable(onPick, onLost) {
  const T = TableThree;
  const D = CodewordsData;
  const points = GamesBoardTable.cardGrid(D.rows, D.cols, 11.2, 6.75, 0.2, 0.18, 0.88);
  const kit = GamesBoardTable.createScene(onLost, {
    yaw: -0.04,
    elevation: 1.07,
    zoom: 1.0,
    width: 20.6,
    height: 10.2,
  });
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build({ scene, box, disc, group, decal, paint, print, animate, pickable, view, invalidate }) {
    // Deep smoked-teal baize tabletop cloth.
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#10272e";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 80000; i++) {
        ctx.fillStyle = i % 2 ? "#7fb9b814" : "#04111578";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = T.RepeatWrapping;
    cloth.map.repeat.set(24, 24);
    decal(scene, cloth, 90, 90, 0, -0.52, 0);

    // Walnut & brushed-brass rectangular briefing frame.
    const wood = print(1024, 1024, ctx => {
      ctx.fillStyle = "#6c3921";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2800; i++) {
        const y = Math.random() * 1024;
        ctx.strokeStyle = i % 2 ? "#ffd3821c" : "#27100744";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(360, y + Math.sin(y / 50) * 18, 620, y - 14, 1024, y);
        ctx.stroke();
      }
    });
    box(scene, "#371d15", 12.6, 0.4, 9.45, 0, -0.32, 0, 0.14);
    box(scene, "#d99d47", 12.54, 0.07, 9.39, 0, -0.22, 0, 0.03);
    box(scene, wood, 12.56, 0.2, 9.41, 0, -0.1, 0, 0.09);
    box(scene, "#e1ad58", 12.16, 0.04, 9.01, 0, 0, 0, 0.02);
    decal(scene, print(1800, 1320, codewordsMatSurface), 12.06, 8.92, 0, 0.026, 0);
    for (const x of [-6.12, 6.12]) {
      for (const z of [-4.54, 4.54]) {
        disc(scene, "#f5ca71", 0.07, 0.03, x, 0.012, z, 0.055);
      }
    }

    // Physical Key Card Stand near the clue-giver side (north-left).
    const keyStand = group(scene, -4.35, 0.03, -3.55);
    keyStand.rotation.y = 0.24;
    box(keyStand, "#4a2719", 1.86, 0.12, 0.72, 0, 0.06, 0, 0.028);
    box(keyStand, "#d9a74f", 1.78, 0.04, 0.1, 0, 0.13, 0.22, 0.01);
    // Rear easel prop strut.
    const strut = box(keyStand, "#5d311f", 0.16, 0.9, 0.08, 0, 0.44, -0.24, 0.015);
    strut.rotation.x = 0.42;
    const keyPivot = group(keyStand, 0, 0.76, 0.04);
    keyPivot.rotation.x = -0.36;
    const keyTile = group(keyPivot, 0, 0, 0);
    box(keyTile, "#2a2018", 1.48, 1.48, 0.06, 0, 0, 0, 0.02);
    const keyCoverMat = print(320, 320, () => {});
    const keyGridMat = print(320, 320, () => {});
    const keyFrontPlane = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), keyCoverMat);
    keyFrontPlane.position.set(0, 0, 0.033);
    keyTile.add(keyFrontPlane);
    const keyBackPlane = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), keyGridMat);
    keyBackPlane.position.set(0, 0, -0.033);
    keyBackPlane.rotation.y = Math.PI;
    keyTile.add(keyBackPlane);

    // Current Clue Table Placard (north-center, tilted cleanly toward camera).
    const placardRoot = group(scene, 0.48, 0.03, -3.58);
    box(placardRoot, "#4a2719", 5.9, 0.14, 0.92, 0, 0.07, 0, 0.03);
    box(placardRoot, "#d9a74f", 5.82, 0.04, 0.08, 0, 0.14, 0.36, 0.01);
    const placardHolder = group(placardRoot, 0, 0.64, 0.02);
    placardHolder.rotation.x = -0.44;
    box(placardHolder, "#592f1d", 5.64, 1.24, 0.12, 0, 0, 0, 0.03);
    const placardMat = print(768, 192, () => {});
    const placardFace = new T.Mesh(new T.PlaneGeometry(5.46, 1.12), placardMat);
    placardFace.position.set(0, 0, 0.065);
    placardHolder.add(placardFace);

    // Physical Team Agent Tile Stacks (north-right trays showing remaining agent tiles).
    const stacks = [0, 1].map(teamId => {
      const team = D.teams[teamId];
      const sx = 4.2 + teamId * 1.15;
      const tray = group(scene, sx, 0.03, -3.56);
      box(tray, "#2e1a13", 0.96, 0.07, 0.68, 0, 0.035, 0, 0.02);
      box(tray, "#d9a74f", 0.9, 0.02, 0.62, 0, 0.075, 0, 0.006);
      const chips = Array.from({ length: 9 }, (_, k) =>
        box(tray, team.color, 0.78, 0.052, 0.48, 0, 0.11 + k * 0.056, 0, 0.012)
      );
      return { tray, chips };
    });

    // 25 Tactile 3D Word Cards arranged in a 5x5 grid.
    const cols = ["A", "B", "C", "D", "E"];
    const baseY = 0.085;
    const cards = points.map((pt, i) => {
      const coord = cols[pt.col] + (pt.row + 1);
      // Recessed subtle dark bay under each card.
      const bay = box(scene, "#0d1f24", pt.w + 0.05, 0.022, pt.d + 0.05, pt.x, 0.032, pt.z, 0.008);
      bay.castShadow = false;
      const halo = box(scene, "#ffd86b", pt.w + 0.11, 0.032, pt.d + 0.11, pt.x, 0.036, pt.z, 0.012);
      halo.visible = false;

      const root = group(scene, pt.x, baseY, pt.z);
      const slab = box(root, "#dfd0b0", pt.w, 0.088, pt.d, 0, 0, 0, 0.024);
      const topMat = print(512, 300, () => {});
      const bottomMat = print(512, 300, () => {});
      const topFace = decal(root, topMat, pt.w - 0.03, pt.d - 0.03, 0, 0.047, 0);
      const bottomFace = decal(root, bottomMat, pt.w - 0.03, pt.d - 0.03, 0, -0.047, 0);
      bottomFace.rotation.x = Math.PI / 2;

      pickable(slab, () => onPick(i));
      pickable(topFace, () => onPick(i));
      pickable(bottomFace, () => onPick(i));

      return {
        index: i,
        pt,
        coord,
        root,
        slab,
        halo,
        topMat,
        bottomMat,
        topKey: "",
        bottomKey: "",
      };
    });

    let close = false;
    let focus = { x: 0, z: 0.6 };
    let lastPeek = false;

    function preset(zoom) {
      close = zoom;
      view(close ? focus : null);
    }

    function paintKeyStand(state) {
      const coverCtx = keyCoverMat.map.image.getContext("2d");
      codewordsKeyCover(coverCtx, state.starter, state.teams, 320, 320);
      keyCoverMat.map.needsUpdate = true;

      const gridCtx = keyGridMat.map.image.getContext("2d");
      codewordsKeyGrid(gridCtx, state, 320, 320);
      keyGridMat.map.needsUpdate = true;
    }

    function paintPlacard(state) {
      const ctx = placardMat.map.image.getContext("2d");
      codewordsPlacardFace(ctx, state, 768, 192);
      placardMat.map.needsUpdate = true;
    }

    function update({ state, peek = false, pendingIndex = -1 }) {
      paintKeyStand(state);
      paintPlacard(state);

      // Animate key card stand flip smoothly when toggling offline TV peek.
      if (peek !== lastPeek) {
        const fromY = keyTile.rotation.y;
        const toY = peek ? Math.PI : 0;
        lastPeek = peek;
        animate(keyTile, 380, t => {
          const ease = t * t * (3 - 2 * t);
          keyTile.rotation.y = fromY + (toY - fromY) * ease;
          keyTile.position.y = 0.2 * Math.sin(Math.PI * t);
        });
      } else {
        keyTile.rotation.y = peek ? Math.PI : 0;
      }

      // Update agent stacks on the north-right trays.
      const rem = GamesBoardOrbit.remaining(state);
      stacks.forEach(({ tray, chips }, teamId) => {
        tray.visible = teamId < state.teams;
        if (!tray.visible) return;
        const left = rem[teamId] || 0;
        chips.forEach((chip, k) => {
          chip.visible = k < left;
        });
      });

      const selectable = state.phase === "guess" && !peek;
      cards.forEach((card, i) => {
        const word = state.board[i];
        const role = state.key[i];
        const isRevealed = state.revealed[i];
        const isPending = pendingIndex === i;
        const isLast = state.lastReveal?.index === i;

        const peekRole = peek && !isRevealed ? role : null;
        const topSig = `${word}|${peekRole}|${isPending}|${selectable}`;
        if (card.topKey !== topSig) {
          card.topKey = topSig;
          const ctx = card.topMat.map.image.getContext("2d");
          codewordsWordCard(ctx, word, card.coord, 512, 300, {
            peekRole,
            pending: isPending,
            selectable,
          });
          card.topMat.map.needsUpdate = true;
        }

        const bottomSig = `${word}|${role}`;
        if (card.bottomKey !== bottomSig) {
          card.bottomKey = bottomSig;
          const ctx = card.bottomMat.map.image.getContext("2d");
          codewordsRevealedCard(ctx, word, role, 512, 300);
          card.bottomMat.map.needsUpdate = true;
        }

        card.root.position.set(card.pt.x, isPending ? baseY + 0.14 : baseY, card.pt.z);
        card.root.rotation.set(isRevealed ? Math.PI : 0, 0, 0);
        card.slab.material = paint(
          isRevealed
            ? role === "loss"
              ? "#181a24"
              : codewordsRoleStyle(role).dark
            : "#dfd0b0"
        );

        if (isPending) {
          card.halo.visible = true;
          card.halo.material = paint("#ffd859");
        } else if (isLast && isRevealed) {
          card.halo.visible = true;
          card.halo.material = paint(role === "loss" ? "#ff5252" : "#ffe084");
        } else {
          card.halo.visible = false;
        }
      });

      if (state.lastReveal) {
        const pt = points[state.lastReveal.index];
        if (pt) focus = { x: pt.x, z: pt.z };
      }
      if (close) preset(true);
      invalidate();
    }

    function playReveal(revealEvent, finalState, done) {
      const card = cards[revealEvent.index];
      if (!card) {
        done();
        return;
      }
      // Make sure revealed bottom texture is painted before flipping.
      const bottomSig = `${revealEvent.word}|${revealEvent.role}`;
      if (card.bottomKey !== bottomSig) {
        card.bottomKey = bottomSig;
        const ctx = card.bottomMat.map.image.getContext("2d");
        codewordsRevealedCard(ctx, revealEvent.word, revealEvent.role, 512, 300);
        card.bottomMat.map.needsUpdate = true;
      }

      const isLoss = revealEvent.role === "loss";
      const duration = isLoss ? 1150 : 680;
      const peakLift = isLoss ? 1.5 : 0.9;
      card.halo.visible = true;
      card.halo.material = paint(isLoss ? "#ff4747" : codewordsRoleStyle(revealEvent.role).color);

      animate(card.root, duration, t => {
        // Dramatic beat: quick rise, hang/beat at the apex (especially for Blackout!), then flip & settle.
        let flipT;
        if (isLoss) {
          // 0..0.32 rise & half-turn, 0.32..0.62 dramatic suspense beat, 0.62..1.0 slam reveal
          if (t < 0.32) flipT = (t / 0.32) * 0.45;
          else if (t < 0.62) flipT = 0.45 + ((t - 0.32) / 0.3) * 0.1;
          else flipT = 0.55 + ((t - 0.62) / 0.38) * 0.45;
        } else {
          // Smooth S-curve with brief apex beat
          flipT = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
        }
        const arc = Math.sin(Math.PI * t);
        const wobble = isLoss && t > 0.3 && t < 0.64 ? Math.sin(t * 60) * 0.04 : 0;
        card.root.position.set(card.pt.x + wobble, baseY + peakLift * arc, card.pt.z);
        card.root.rotation.set(flipT * Math.PI, 0, isLoss ? 0.08 * arc : 0);
        card.halo.scale.setScalar(1 + (isLoss ? 0.14 : 0.06) * arc);

        if (t === 1) {
          card.root.position.set(card.pt.x, baseY, card.pt.z);
          card.root.rotation.set(Math.PI, 0, 0);
          card.halo.scale.setScalar(1);
          paintPlacard(finalState);
          done();
        }
      });
    }

    return { canvas: kit.canvas, dispose: kit.dispose, preset, update, playReveal };
  }
}
