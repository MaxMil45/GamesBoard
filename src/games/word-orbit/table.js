// Shared 2D/3D canvas card artwork and Three.js tabletop for Codewords.
// Both the WebGL2 tabletop and the flat 2D fallback share the exact same high-contrast card textures.

function codewordsRoleStyle(role) {
  const D = CodewordsData;
  if (role === 0) return D.teams[0];
  if (role === 1) return D.teams[1];
  if (role === "loss") return D.roles.loss;
  return D.roles.neutral;
}

// Big lettering on one line, or on two when a name would otherwise be too small to read from the sofa.
function codewordsLettering(ctx, label, x, y, width, height, biggest, color) {
  const font = size => { ctx.font = "900 " + size + 'px "Segoe UI", Arial, sans-serif'; };
  const parts = label.split(" ");
  const splits = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(" "), parts.slice(i + 1).join(" ")]);
  const sizeOf = (lines, most) => {
    font(100);
    return Math.min(most, width / Math.max(...lines.map(line => ctx.measureText(line).width)) * 100, height / lines.length / 1.06);
  };
  let lines = [label], size = sizeOf(lines, biggest);
  for (const pair of splits) {
    const pairSize = sizeOf(pair, biggest);
    if (size < biggest * .82 && pairSize > size) [lines, size] = [pair, pairSize];
  }
  font(size);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * 1.02 + size * .04));
}

function codewordsWordCard(ctx, word, coord, width, height, options = {}) {
  const { peekRole = null, pending = false, theme = "classic" } = options;
  const T = CodewordsThemes.of(theme), key = peekRole === null || peekRole === undefined ? null : codewordsRoleStyle(peekRole);
  const seed = [...word].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 7);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, width, height);
  // The theme's own pictures, faint behind the word.
  ctx.save();
  ctx.globalAlpha = .13;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [i, x, y, size] of [[0, .13, .76, 92], [1, .88, .8, 84], [2, .5, .52, 60]]) {
    ctx.save();
    ctx.translate(width * x, height * y);
    ctx.rotate(((seed >> i * 2) % 9 - 4) * .09);
    ctx.font = size + "px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(T.icons[(seed + i) % T.icons.length], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // The strip along the top: a grid reference, or the secret colour while a clue-giver looks.
  ctx.fillStyle = key ? key.color : T.strip;
  ctx.fillRect(0, 0, width, 62);
  ctx.textBaseline = "middle";
  ctx.fillStyle = key ? key.ink : T.ink;
  ctx.font = "900 30px 'Segoe UI', Arial, sans-serif";
  if (key) {
    ctx.textAlign = "center";
    ctx.fillText({ 0:"◆ TEAM 1", 1:"▲ TEAM 2", loss:"✕ BLACKOUT", neutral:"○ NEUTRAL" }[peekRole], width / 2, 33);
  } else {
    ctx.textAlign = "left";
    ctx.fillText(coord, 26, 33);
    ctx.textAlign = "right";
    ctx.font = "32px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillText(T.icon, width - 22, 33);
    if (theme === "movies") {
      // Film perforations.
      ctx.fillStyle = "#fffdf7";
      for (let x = 92; x < width - 92; x += 34) ctx.fillRect(x, 24, 18, 15);
    } else {
      ctx.globalAlpha = .35;
      ctx.fillRect(92, 30, width - 184, 5);
      ctx.globalAlpha = 1;
    }
  }
  codewordsLettering(ctx, word.toUpperCase(), width / 2, 62 + (height - 62) / 2, width - 60, height - 104, 84, "#121521");
  ctx.strokeStyle = key ? key.color : pending ? "#f0a91c" : "#00000026";
  ctx.lineWidth = key || pending ? 26 : 8;
  ctx.strokeRect(0, 0, width, height);
}

// Whoever was hiding behind the word: a spy in the team's colours, a passer-by, or the Blackout.
function codewordsAgent(ctx, role, n, x, y, k) {
  const st = codewordsRoleStyle(role), loss = role === "loss", spy = role === 0 || role === 1;
  const skin = loss ? "#0b0d14" : ["#ffdcc0", "#f0b98d", "#c98b5c", "#9a6238", "#6b4226"][n % 5], dark = "#141827";
  const hair = ["#2b2018", "#7a4522", "#d9a441", "#b9bcc7"][n % 4];
  const fill = (color, path) => { ctx.fillStyle = color; ctx.fill(new Path2D(path)); };
  const line = (color, width, path) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.stroke(new Path2D(path)); };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  // Coat with its collar turned up.
  const coat = loss ? "#05060a" : spy ? dark : ["#5c7f6a", "#9a5b4a", "#4d6a94"][n % 3];
  fill(coat, "M-88 110C-86 66 -58 48 -30 44H30C58 48 86 66 88 110Z");
  fill(skin, "M-15 26H15V52L0 66L-15 52Z");
  if (spy || loss) {
    fill(loss ? "#11141f" : st.color, "M-16 50L-44 22L-52 62L-8 100L0 68ZM16 50L44 22L52 62L8 100L0 68Z");
    line("#0003", 3, "M-8 100L0 68L8 100");
  } else fill("#fff", "M-20 48L0 70L20 48L14 44L0 58L-14 44Z");
  // Head.
  if (!spy && !loss) fill(hair, n % 2 ? "M-42 4C-48 -50 48 -50 42 4L46 44H28L30 -4H-30L-28 44H-46Z" : "M-40 0C-46 -50 46 -50 40 0L32 -10H-32Z");
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 38, 0, 0, 7);
  ctx.fill();
  if (loss) {
    ctx.shadowColor = "#ff3b3b";
    ctx.shadowBlur = 22;
    fill("#ff4b4b", "M-25 -2L-6 6L-22 10ZM25 -2L6 6L22 10Z");
    ctx.shadowBlur = 0;
  } else if (spy) {
    fill(dark, "M-34 -10H34L31 4Q28 13 17 13Q5 13 3 -1H-3Q-5 13 -17 13Q-28 13 -31 4Z");
    line("#ffffffb0", 3, "M-24 -5L-18 6M10 -5L16 6");
    if (n % 3 === 0) fill(n % 4 ? hair : "#2b2018", "M0 17C10 11 20 15 25 23C14 25 6 25 0 21C-6 25 -14 25 -25 23C-20 15 -10 11 0 17Z");
    else line(n % 3 === 1 ? "#c0273a" : "#0007", n % 3 === 1 ? 6 : 4, "M-9 24Q3 30 13 20");
  } else {
    for (const at of [-13, 13]) { ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(at, 0, 4.5, 0, 7); ctx.fill(); }
    line("#0008", 4, "M-12 17Q0 28 12 17");
    fill(hair, "M-35 -6C-34 -44 34 -44 35 -6C22 -22 -10 -26 -35 -6Z");
  }
  // Hat.
  if (spy || loss) {
    const hat = loss ? "#05060a" : dark, band = loss ? "#ff4b4b" : st.color;
    if (n % 3 === 2 && spy) {
      fill(st.color, "M-46 -16C-56 -52 -6 -66 34 -52C54 -44 50 -20 40 -16C14 -30 -20 -28 -46 -16Z");
      fill(st.light, "M-3 -60h6l2 -9h-9Z");
    } else {
      fill(hat, "M-60 -14C-52 -24 52 -24 60 -14C62 -8 40 -10 0 -12C-40 -10 -62 -8 -60 -14ZM-32 -18C-34 -44 -26 -58 -12 -56C-4 -54 4 -54 12 -56C26 -58 34 -44 32 -18Z");
      fill(band, "M-33 -30H33L33 -19H-33Z");
    }
  }
  ctx.restore();
}

function codewordsRevealedCard(ctx, word, role, width, height) {
  const st = codewordsRoleStyle(role), loss = role === "loss", neutral = role === "neutral";
  const n = [...word].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) % 9973, 7);
  ctx.clearRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width / 2, 110, 20, width / 2, 130, width * .62);
  glow.addColorStop(0, loss ? "#8c1620" : neutral ? "#efe2c4" : st.light);
  glow.addColorStop(.35, loss ? "#45101a" : neutral ? "#d9c7a0" : st.color);
  glow.addColorStop(1, loss ? "#07080d" : neutral ? "#a8936c" : st.dark);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#ffffff1c";
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(width / 2, 120);
    ctx.arc(width / 2, 120, width, i * Math.PI / 7, i * Math.PI / 7 + .2);
    ctx.fill();
  }
  codewordsAgent(ctx, role, n, width / 2, 104, 1.24);
  ctx.font = "900 62px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = loss ? "#ff6e6e" : neutral ? "#352b1d" : "#fff";
  ctx.fillText(st.symbol, 58, 52);
  ctx.fillText(st.symbol, width - 58, 52);
  ctx.fillStyle = loss ? "#2b0a10" : neutral ? "#433827" : "#0e1524";
  ctx.fillRect(0, height - 88, width, 88);
  codewordsLettering(ctx, word.toUpperCase(), width / 2, height - 44, width - 50, 74, 54, loss ? "#ff9a9a" : "#fff");
  ctx.strokeStyle = loss ? "#ff4b4b" : neutral ? "#847254" : "#ffe19e";
  ctx.lineWidth = 12;
  ctx.strokeRect(0, 0, width, height);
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
    ctx.fillText(GamesBoardOrbit.numberText(state.clue.number), bx + bw / 2, by + 56);
    const left = GamesBoardOrbit.guessesLeft(state);
    ctx.fillStyle = "#fff1c9";
    ctx.font = "800 20px Arial, sans-serif";
    ctx.fillText(GamesBoardOrbit.noLimit(state.clue.number) ? "NO LIMIT" : `${left} LEFT`, bx + bw / 2, by + 114);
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

function codewordsKeyCover(ctx, state, width, height) {
  const { starter, teams } = state, agents = GamesBoardOrbit.teamTotal(state, starter);
  const starterStyle = CodewordsData.teams[starter] || CodewordsData.teams[0];
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#171f2e";
  ctx.fillRect(0, 0, width, height);

  // Four starting-team edge lights (classic indicator of which team starts, with one card more).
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
  ctx.fillText(teams === 1 ? agents + " AGENTS" : `${starterStyle.symbol} ${starterStyle.label.toUpperCase()} · ${agents}`, width / 2, height * 0.74);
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
  const { cols } = GamesBoardOrbit.layout(state.key.length), cell = (width - pad * 2 - gap * (cols - 1)) / cols;
  for (let i = 0; i < state.key.length; i++) {
    const r = Math.floor(i / cols), c = i % cols;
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

function codewordsMatSurface(ctx, theme = "classic") {
  const W = 1800, H = 1320, [near, far] = CodewordsThemes.of(theme).mat;
  const grad = ctx.createRadialGradient(W / 2, H * 0.54, 60, W / 2, H * 0.54, W * 0.65);
  grad.addColorStop(0, near);
  grad.addColorStop(1, far);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Fine espionage briefing grid lines.
  ctx.strokeStyle = "#ffffff12";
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

function codewordsTable(onPick, onLost, theme = "classic", size = CodewordsData.size) {
  const T = TableThree;
  const D = CodewordsData;
  const shape = GamesBoardOrbit.layout(size);
  const points = GamesBoardTable.cardGrid(shape.rows, shape.cols, 11.2, 6.75, 0.2, 0.18, 0.88);
  const kit = GamesBoardTable.createScene(onLost, {
    // Nearly overhead and square on, because the words are the game.
    yaw: 0,
    elevation: 1.2,
    zoom: 1.0,
    width: 20.6,
    height: 9.9,
    big: { width: 17.6, height: 8.7 },
  });
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build({ scene, box, disc, group, decal, paint, print, animate, pickable, view, invalidate, shake }) {
    // The tabletop cloth, in the theme's colour.
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = CodewordsThemes.of(theme).cloth;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < kit.grain(80000); i++) {
        ctx.fillStyle = i % 2 ? "#ffffff12" : "#00000040";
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
      for (let i = 0; i < kit.grain(2800); i++) {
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
    decal(scene, print(1800, 1320, ctx => codewordsMatSurface(ctx, theme), { tv:.75 }), 12.06, 8.92, 0, 0.026, 0);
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
    const keyCoverMat = print(320, 320, () => {}, { live:true });
    const keyGridMat = print(320, 320, () => {}, { live:true });
    const keyFrontPlane = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), keyCoverMat);
    keyFrontPlane.position.set(0, 0, 0.033);
    keyTile.add(keyFrontPlane);
    const keyBackPlane = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), keyGridMat);
    keyBackPlane.position.set(0, 0, -0.033);
    keyBackPlane.rotation.y = Math.PI;
    keyBackPlane.visible = false;
    keyTile.add(keyBackPlane);

    // Current Clue Table Placard (north-center, tilted cleanly toward camera).
    const placardRoot = group(scene, 0.48, 0.03, -3.58);
    box(placardRoot, "#4a2719", 5.9, 0.14, 0.92, 0, 0.07, 0, 0.03);
    box(placardRoot, "#d9a74f", 5.82, 0.04, 0.08, 0, 0.14, 0.36, 0.01);
    const placardHolder = group(placardRoot, 0, 0.64, 0.02);
    placardHolder.rotation.x = -0.44;
    box(placardHolder, "#592f1d", 5.64, 1.24, 0.12, 0, 0, 0, 0.03);
    const placardMat = print(768, 192, () => {}, { live:true });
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
      const chips = Array.from({ length: shape.classic.starter }, (_, k) =>
        box(tray, team.color, 0.78, 0.052, 0.48, 0, 0.11 + k * 0.056, 0, 0.012)
      );
      return { tray, chips };
    });

    // Tactile 3D word cards in a grid.
    const cols = "ABCDEF";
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
      const topMat = print(512, 300, () => {}, { live:true });
      const bottomMat = print(512, 300, () => {}, { live:true });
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

    let marked = null;
    function highlight(index) {
      const next = cards[index];
      if (marked === next) return;
      if (marked) {
        marked.root.position.y = baseY;
        marked.halo.visible = false;
      }
      marked = next;
      if (marked) {
        marked.root.position.y = baseY + .09;
        marked.halo.material = paint("#ffd859");
        marked.halo.visible = true;
      }
      invalidate();
    }

    let close = false;
    let focus = { x: 0, z: 0.6 };
    let lastPeek = false;

    function preset(zoom) {
      close = zoom;
      view(close ? focus : null);
    }

    function paintKeyStand(state, peek = false) {
      const coverCtx = keyCoverMat.map.image.getContext("2d");
      codewordsKeyCover(coverCtx, state, 320, 320);
      keyCoverMat.map.needsUpdate = true;

      const gridCtx = keyGridMat.map.image.getContext("2d");
      if (peek) codewordsKeyGrid(gridCtx, state, 320, 320);
      else codewordsKeyCover(gridCtx, state, 320, 320);
      keyGridMat.map.needsUpdate = true;
      keyBackPlane.visible = !!peek;
    }

    function paintPlacard(state) {
      const ctx = placardMat.map.image.getContext("2d");
      codewordsPlacardFace(ctx, state, 768, 192);
      placardMat.map.needsUpdate = true;
    }

    function update({ state, peek = false, pendingIndex = -1 }) {
      marked = null;
      paintKeyStand(state, peek);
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

      cards.forEach((card, i) => {
        const word = state.board[i];
        const role = state.key[i];
        const isRevealed = state.revealed[i];
        const isPending = pendingIndex === i;
        const isLast = state.lastReveal?.index === i;

        const peekRole = peek && !isRevealed ? role : null;
        const topSig = `${word}|${peekRole}|${isPending}`;
        if (card.topKey !== topSig) {
          card.topKey = topSig;
          const ctx = card.topMat.map.image.getContext("2d");
          codewordsWordCard(ctx, word, card.coord, 512, 300, {
            peekRole,
            pending: isPending,
            theme,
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

    // `turned` is called once, as the hidden side comes up.
    function playReveal(revealEvent, finalState, turned, done) {
      highlight(null);
      const card = cards[revealEvent.index];
      if (!card) {
        turned();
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
      const duration = isLoss ? 1500 : 900;
      let shown = false;
      const peakLift = isLoss ? 1.5 : 0.9;
      card.halo.visible = true;
      card.halo.material = paint("#ffd859");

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
        if (!shown && flipT >= 0.8) {
          shown = true;
          card.halo.material = paint(isLoss ? "#ff4747" : codewordsRoleStyle(revealEvent.role).color);
          turned();
          if (isLoss) shake(0.34, 800);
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

    return { canvas: kit.canvas, dispose: kit.dispose, preset, update, highlight, playReveal };
  }
}

// Only show examples from a published pack. Custom words stay off the shared setup screen.
function wordsPreview() {
  const theme = codewordsTheme(), pack = CodewordsThemes.of(theme);
  if (!pack.words) return null;
  const tray = document.createElement("div");
  tray.className = "preview-words";
  tray.dataset.tint = pack.mat[0];
  tray.style.background = "radial-gradient(ellipse," + pack.mat.join(",") + ")";
  for (let i=0;i<9;i++) {
    const card = document.createElement("canvas");
    card.width = 512;
    card.height = 300;
    const classic = i%2 && localStorage.getItem("gamesboard:cw-mix") === "yes";
    const words = classic ? GamesBoardOrbit.source : pack.words;
    const word = words[Math.floor(i*words.length/9)];
    codewordsWordCard(card.getContext("2d"),word,"ABC"[i%3]+(Math.floor(i/3)+1),512,300,{theme});
    tray.append(card);
  }
  return tray;
}
