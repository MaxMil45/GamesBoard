// Shared 2D/3D portrait card artwork and Three.js hinged-tray tabletop for Guess Which.
// Both the WebGL2 tabletop and the flat 2D fallback share the exact same portrait frames,
// mystery card slots, and question speech-bubble placard.

let guessWhichSheetImage = null;
let guessWhichSheetPromise = null;

function loadGuessWhichSheet(onReady) {
  if (guessWhichSheetImage) {
    onReady?.(guessWhichSheetImage);
    return Promise.resolve(guessWhichSheetImage);
  }
  if (!guessWhichSheetPromise) {
    guessWhichSheetPromise = new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        guessWhichSheetImage = img;
        resolve(img);
      };
      img.onerror = () => {
        if (globalThis.GuessWhichPortraitsUri && img.src !== globalThis.GuessWhichPortraitsUri) {
          img.src = globalThis.GuessWhichPortraitsUri;
        } else {
          resolve(null);
        }
      };
      if (location.protocol === "file:" && globalThis.GuessWhichPortraitsUri) {
        img.src = globalThis.GuessWhichPortraitsUri;
      } else {
        img.src = new URL(GuessWhichData.sheet, location.href).href;
      }
    });
  }
  guessWhichSheetPromise.then(img => {
    if (img) onReady?.(img);
  });
  return guessWhichSheetPromise;
}

function guessWhichDrawPortrait(ctx, img, ch, x, y, w, h) {
  if (img && img.naturalWidth > 0) {
    const D = GuessWhichData;
    const cellW = img.naturalWidth / D.sheetCols;
    const cellH = img.naturalHeight / D.sheetRows;
    ctx.drawImage(
      img,
      ch.col * cellW,
      ch.row * cellH,
      cellW,
      cellH,
      x,
      y,
      w,
      h
    );
  } else {
    // Crisp placeholder while portrait sheet decodes
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, "#374c5c");
    grad.addColorStop(1, "#1e2c38");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#f7e6c4";
    ctx.font = `900 ${Math.round(h * 0.42)}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ch.name.slice(0, 1).toUpperCase(), x + w / 2, y + h / 2);
  }
}

function guessWhichCardFront(ctx, img, ch, sideStyle, width, height, options = {}) {
  const { highlight = false, dimmed = false } = options;
  ctx.clearRect(0, 0, width, height);

  // Warm ivory cardstock frame
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#fdf6e7");
  bg.addColorStop(1, "#ece0c4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Outer coloured frame bezel (side-tinted brass)
  ctx.strokeStyle = highlight ? "#ffd65c" : sideStyle.color;
  ctx.lineWidth = highlight ? 14 : 9;
  ctx.strokeRect(7, 7, width - 14, height - 14);

  // Portrait window
  const padX = 16;
  const padTop = 16;
  const plateH = Math.round(height * 0.22);
  const portW = width - padX * 2;
  const portH = height - padTop - plateH - 12;

  ctx.save();
  ctx.beginPath();
  ctx.rect(padX, padTop, portW, portH);
  ctx.clip();
  guessWhichDrawPortrait(ctx, img, ch, padX, padTop, portW, portH);
  ctx.restore();

  // Inner brass hairline around portrait
  ctx.strokeStyle = "#b58b47";
  ctx.lineWidth = 3;
  ctx.strokeRect(padX, padTop, portW, portH);

  // High-contrast nameplate along bottom
  const plateY = padTop + portH + 4;
  ctx.fillStyle = highlight ? "#2b210e" : "#18232d";
  ctx.fillRect(padX, plateY, portW, plateH - 4);
  ctx.fillStyle = highlight ? "#ffe896" : "#fff8e8";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 ${Math.round(plateH * 0.62)}px "Segoe UI", Arial, sans-serif`;
  ctx.fillText(ch.name.toUpperCase(), width / 2, plateY + (plateH - 4) / 2 + 1, portW - 10);

  if (dimmed) {
    ctx.fillStyle = "#08121888";
    ctx.fillRect(0, 0, width, height);
  }
}

function guessWhichCardBack(ctx, ch, sideStyle, width, height) {
  ctx.clearRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, sideStyle.color);
  grad.addColorStop(1, sideStyle.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle diagonal parlour lattice
  ctx.save();
  ctx.strokeStyle = "#ffffff18";
  ctx.lineWidth = 3;
  for (let i = -height; i < width + height; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - height * 0.55, height);
    ctx.stroke();
  }
  ctx.restore();

  // Recessed brass border
  ctx.strokeStyle = "#e7be6f99";
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  // Center side emblem
  ctx.fillStyle = "#ffffff22";
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.44, Math.min(width, height) * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffe8b3cc";
  ctx.font = `900 ${Math.round(width * 0.22)}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sideStyle.symbol, width / 2, height * 0.44 + 2);

  // Muted name along bottom so players can still identify folded-down frames in manual mode
  ctx.fillStyle = "#00000044";
  ctx.fillRect(18, height - 54, width - 36, 36);
  ctx.fillStyle = "#fff5ddcc";
  ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(ch.name.toUpperCase(), width / 2, height - 35, width - 44);
}

function guessWhichMysteryCard(ctx, img, ch, sideStyle, label, revealed, width, height) {
  ctx.clearRect(0, 0, width, height);

  if (revealed && ch) {
    guessWhichCardFront(ctx, img, ch, sideStyle, width, height, { highlight: true });
    // Top gold ribbon banner
    ctx.fillStyle = sideStyle.color;
    ctx.fillRect(14, 14, width - 28, 36);
    ctx.fillStyle = "#fff9eb";
    ctx.font = "900 20px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label.toUpperCase(), width / 2, 32, width - 36);
    return;
  }

  // Sealed mystery card back
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, sideStyle.color);
  grad.addColorStop(0.55, sideStyle.tray);
  grad.addColorStop(1, sideStyle.dark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#f2ca76";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.strokeStyle = "#ffffff33";
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Medallion "?"
  ctx.fillStyle = "#0b191e66";
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.47, width * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f5d07e";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#ffe8a6";
  ctx.font = `900 ${Math.round(width * 0.4)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", width / 2, height * 0.48);

  // Top & bottom labels
  ctx.fillStyle = "#fff4d9";
  ctx.font = "800 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(label.toUpperCase(), width / 2, 46, width - 44);
  ctx.fillStyle = sideStyle.light;
  ctx.font = "800 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("MYSTERY FACE", width / 2, height - 38, width - 44);
}

function guessWhichPlacard(ctx, state, width, height) {
  const D = GuessWhichData;
  ctx.clearRect(0, 0, width, height);

  // Speech-bubble placard body on dark walnut-slate glass
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#1c2b36");
  bg.addColorStop(1, "#0f1922");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const activeStyle = D.sides[state.current] || D.sides[0];
  const accent = state.phase === "roundOver" || state.phase === "over"
    ? (D.sides[state.roundWinner] || activeStyle).color
    : state.lastQuestion
      ? (D.sides[state.lastQuestion.side] || activeStyle).color
      : activeStyle.color;

  ctx.strokeStyle = "#e6be6c";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Coloured side indicator bar
  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 22, height - 32);

  ctx.textBaseline = "middle";

  if (state.phase === "pick") {
    const who = state.mode === "solo" ? "YOUR MYSTERY FACE" : `TEAM ${state.current + 1} · SECRET PICK`;
    ctx.textAlign = "center";
    ctx.fillStyle = activeStyle.light;
    ctx.font = "800 24px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(who, width / 2 + 10, 52);
    ctx.fillStyle = "#fff9eb";
    ctx.font = "900 44px Georgia, serif";
    ctx.fillText("CHOOSE YOUR MYSTERY FACE", width / 2 + 10, 122, width - 90);
    return;
  }

  if (state.phase === "roundOver" || state.phase === "over") {
    const lg = state.lastGuess;
    const winSide = D.sides[state.roundWinner] || D.sides[0];
    const winName = state.mode === "solo"
      ? (state.roundWinner === 0 ? "YOU WIN" : "COMPUTER WINS")
      : `TEAM ${state.roundWinner + 1} WINS`;
    ctx.textAlign = "center";
    ctx.fillStyle = winSide.light;
    ctx.font = "800 24px 'Segoe UI', Arial, sans-serif";
    const sub = lg
      ? lg.correct
        ? `GUESSED ${lg.guessedName.toUpperCase()} — SPOT ON!`
        : `GUESSED ${lg.guessedName.toUpperCase()} — WRONG! IT WAS ${lg.secretName.toUpperCase()}`
      : `ROUND ${state.round} COMPLETE`;
    ctx.fillText(sub, width / 2 + 10, 52, width - 80);
    ctx.fillStyle = "#fff8e6";
    ctx.font = "900 54px Georgia, serif";
    ctx.fillText(`${winSide.symbol} ${winName} ROUND ${state.round}!`, width / 2 + 10, 124, width - 80);
    return;
  }

  if (state.lastQuestion) {
    const q = state.lastQuestion;
    const askerStyle = D.sides[q.side] || D.sides[0];
    const asker = state.mode === "solo" ? (q.side === 0 ? "YOU ASKED" : "COMPUTER ASKED") : `TEAM ${q.side + 1} ASKED`;

    ctx.textAlign = "left";
    ctx.fillStyle = askerStyle.light;
    ctx.font = "800 23px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`${askerStyle.symbol} ${asker}`, 56, 46);

    ctx.fillStyle = "#fff9ec";
    let fontSize = 52;
    const qText = q.question.toUpperCase();
    ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
    while (ctx.measureText(qText).width > width - 275 && fontSize > 30) {
      fontSize -= 3;
      ctx.font = `900 ${fontSize}px "Segoe UI", Arial, sans-serif`;
    }
    ctx.fillText(qText, 56, 108, width - 275);

    ctx.fillStyle = "#c8dce6";
    ctx.font = "700 21px 'Segoe UI', Arial, sans-serif";
    const note = q.ruledOutCount === 0
      ? "No faces ruled out"
      : `${q.ruledOutCount} ${q.ruledOutCount === 1 ? "face" : "faces"} ruled out`;
    ctx.fillText(note, 56, 156);

    // Big YES / NO stamp on right
    const bx = width - 190, by = 26, bw = 158, bh = height - 52;
    ctx.fillStyle = q.answer ? "#1b8a6b" : "#b84539";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = q.answer ? "#aef7dc" : "#ffd0c7";
    ctx.lineWidth = 5;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 58px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(q.answer ? "YES" : "NO", bx + bw / 2, by + bh / 2 + 2);
    return;
  }

  // Opening turn before first question
  const starter = state.mode === "solo"
    ? (state.current === 0 ? "YOUR TURN" : "COMPUTER THINKING…")
    : `TEAM ${state.current + 1} TO ASK`;
  ctx.textAlign = "center";
  ctx.fillStyle = activeStyle.light;
  ctx.font = "800 25px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`${activeStyle.symbol} ${starter} · ROUND ${state.round}${state.bestOf > 1 ? " OF " + state.bestOf : ""}`, width / 2 + 10, 56);
  ctx.fillStyle = "#fff6e0";
  ctx.font = "900 46px Georgia, serif";
  ctx.fillText("ASK A TRAIT OR NAME THE FACE", width / 2 + 10, 126, width - 80);
}

function guessWhichMatSurface(ctx) {
  const W = 1800, H = 1320;
  const grad = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.65);
  grad.addColorStop(0, "#1d3842");
  grad.addColorStop(0.65, "#142931");
  grad.addColorStop(1, "#0c1a21");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle brass frame & centre divider line
  ctx.strokeStyle = "#e3ba6875";
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.strokeStyle = "#e3ba6835";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = "#e3ba6844";
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(64, H / 2);
  ctx.lineTo(W - 64, H / 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function guessWhichTable(onFramePick, onLost) {
  const T = TableThree;
  const D = GuessWhichData;
  const kit = GamesBoardTable.createScene(onLost, {
    yaw: -0.025,
    elevation: 0.94,
    zoom: 1.0,
    width: 23.0,
    height: 11.4,
  });
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build({ scene, box, disc, group, decal, paint, print, animate, pickable, view, invalidate }) {
    // Deep parlour cloth surround
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#0e2229";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 75000; i++) {
        ctx.fillStyle = i % 2 ? "#80b8b614" : "#0410147a";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = T.RepeatWrapping;
    cloth.map.repeat.set(24, 24);
    decal(scene, cloth, 90, 90, 0, -0.52, 0);

    // Shift board slightly left so it centres cleanly between the 18.6% left HUD and 21.4% right HUD
    const board = group(scene, -0.24, 0, 0);

    // Walnut & brass tabletop frame
    const wood = print(1024, 1024, ctx => {
      ctx.fillStyle = "#68371f";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2600; i++) {
        const y = Math.random() * 1024;
        ctx.strokeStyle = i % 2 ? "#ffd3821c" : "#26100744";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(360, y + Math.sin(y / 50) * 18, 620, y - 14, 1024, y);
        ctx.stroke();
      }
    });
    box(board, "#351b13", 13.0, 0.4, 10.4, 0, -0.32, 0, 0.14);
    box(board, "#d99d47", 12.94, 0.07, 10.34, 0, -0.22, 0, 0.03);
    box(board, wood, 12.96, 0.2, 10.36, 0, -0.1, 0, 0.09);
    box(board, "#e1ad58", 12.56, 0.04, 9.96, 0, 0, 0, 0.02);
    decal(board, print(1800, 1320, guessWhichMatSurface), 12.44, 9.84, 0, 0.026, 0);
    for (const x of [-6.32, 6.32]) {
      for (const z of [-5.02, 5.02]) {
        disc(board, "#f5ca71", 0.07, 0.03, x, 0.012, z, 0.055);
      }
    }

    // Two facing tiered trays: Side 0 (Near / South, Emerald) & Side 1 (Far / North, Amber)
    const STANDING_ANGLE = -0.34; // Tilted slightly back toward viewer for 3 m TV clarity
    const FLIPPED_ANGLE = 1.46;   // Hinged cleanly forward flat into the tray slot

    const trays = [0, 1].map(sideIndex => {
      const style = D.sides[sideIndex];
      const zCenter = sideIndex === 0 ? 3.04 : -3.04;
      const trayRoot = group(board, 0, 0.03, zCenter);

      // Outer hardwood tray base + raised side walls + brass corner accents
      box(trayRoot, style.dark, 11.72, 0.16, 3.24, 0, 0.08, 0, 0.045);
      box(trayRoot, style.tray, 11.5, 0.14, 3.04, 0, 0.18, 0, 0.035);
      // Stepped rear tier so row 0 stands proud above row 1
      box(trayRoot, style.color, 11.24, 0.18, 1.38, 0, 0.29, -0.75, 0.025);
      box(trayRoot, style.color, 11.24, 0.08, 1.38, 0, 0.22, 0.75, 0.02);

      // Active-turn illuminated brass rail facing the centre line
      const railZ = sideIndex === 0 ? -1.56 : 1.56;
      const activeRail = box(trayRoot, "#d9a74f", 11.4, 0.06, 0.11, 0, 0.24, railZ, 0.015);

      // 16 Hinged portrait frames (8 columns x 2 rows)
      const frameW = 1.24;
      const frameH = 1.28;
      const colStep = 1.36;
      const startX = -((D.trayCols - 1) * colStep) / 2;
      const frames = [];

      for (let i = 0; i < D.count; i++) {
        const ch = D.characters[i];
        const r = Math.floor(i / D.trayCols);
        const c = i % D.trayCols;
        const x = startX + c * colStep;
        const z = r === 0 ? -0.72 : 0.78;
        const baseY = r === 0 ? 0.39 : 0.27;

        // Recessed bay bed & highlight bezel
        const bay = box(trayRoot, "#09181d", frameW + 0.06, 0.022, 1.18, x, baseY - 0.005, z + 0.36, 0.008);
        bay.castShadow = false;
        const halo = box(trayRoot, "#ffe06e", frameW + 0.12, 0.032, 0.22, x, baseY + 0.005, z, 0.01);
        halo.visible = false;

        // Brass hinge axle pin along the bottom edge of the frame
        const pin = disc(trayRoot, "#e6be6c", 0.036, frameW + 0.08, x, baseY + 0.032, z, 0.036, 12);
        pin.rotation.z = Math.PI / 2;

        // Hinge pivot group placed at the axle
        const hinge = group(trayRoot, x, baseY + 0.034, z);
        hinge.rotation.x = STANDING_ANGLE;

        // Frame slab offset upward from hinge (+Y = frameH / 2)
        const slab = box(hinge, "#efe3c7", frameW, frameH, 0.066, 0, frameH / 2, 0, 0.018);
        const frontMat = print(256, 272, ctx =>
          guessWhichCardFront(ctx, guessWhichSheetImage, ch, style, 256, 272)
        );
        const backMat = print(256, 272, ctx =>
          guessWhichCardBack(ctx, ch, style, 256, 272)
        );

        const frontPlane = new T.Mesh(new T.PlaneGeometry(frameW - 0.06, frameH - 0.06), frontMat);
        frontPlane.position.set(0, frameH / 2, 0.036);
        hinge.add(frontPlane);

        const backPlane = new T.Mesh(new T.PlaneGeometry(frameW - 0.06, frameH - 0.06), backMat);
        backPlane.position.set(0, frameH / 2, -0.036);
        backPlane.rotation.x = Math.PI;
        hinge.add(backPlane);

        const pick = () => onFramePick(sideIndex, i);
        pickable(slab, pick);
        pickable(frontPlane, pick);
        pickable(backPlane, pick);

        frames.push({
          id: i,
          ch,
          hinge,
          slab,
          halo,
          frontMat,
          backMat,
          frontSig: "",
          isDown: false,
        });
      }

      // Dedicated Mystery Card Slot projecting from each tray toward the midline
      const slotX = sideIndex === 0 ? -4.55 : 4.55;
      const slotZ = sideIndex === 0 ? 0.24 : -0.1;
      const slotRoot = group(board, slotX, 0.03, slotZ);
      slotRoot.rotation.y = sideIndex === 0 ? 0.16 : -0.16;
      box(slotRoot, style.dark, 1.72, 0.15, 0.72, 0, 0.075, 0, 0.03);
      box(slotRoot, "#e2b660", 1.62, 0.04, 0.08, 0, 0.16, 0.22, 0.01);
      const strut = box(slotRoot, style.tray, 0.18, 0.86, 0.08, 0, 0.44, -0.22, 0.015);
      strut.rotation.x = 0.36;

      const cardHolder = group(slotRoot, 0, 0.86, 0.04);
      cardHolder.rotation.x = -0.34;
      box(cardHolder, style.dark, 1.44, 1.62, 0.075, 0, 0, 0, 0.02);
      const mysteryMat = print(256, 288, () => {});
      const mysteryFace = new T.Mesh(new T.PlaneGeometry(1.36, 1.54), mysteryMat);
      mysteryFace.position.set(0, 0, 0.042);
      cardHolder.add(mysteryFace);

      return {
        sideIndex,
        style,
        trayRoot,
        activeRail,
        frames,
        slotRoot,
        cardHolder,
        mysteryMat,
        mysterySig: "",
      };
    });

    // Central Question & Answer Speech-Bubble Placard between the two trays
    const placardRoot = group(board, 0, 0.03, 0.04);
    box(placardRoot, "#4a2719", 6.55, 0.14, 0.94, 0, 0.07, 0, 0.03);
    box(placardRoot, "#e2b560", 6.45, 0.04, 0.08, 0, 0.14, 0.35, 0.01);
    // Speech-bubble directional pointer nubs (north for Side 1, south for Side 0)
    const pointerSouth = box(placardRoot, "#e2b560", 0.36, 0.08, 0.36, 0, 0.07, 0.56, 0.015);
    pointerSouth.rotation.y = Math.PI / 4;
    const pointerNorth = box(placardRoot, "#e2b560", 0.36, 0.08, 0.36, 0, 0.07, -0.56, 0.015);
    pointerNorth.rotation.y = Math.PI / 4;

    const placardHolder = group(placardRoot, 0, 0.72, 0);
    placardHolder.rotation.x = -0.44;
    box(placardHolder, "#592f1d", 6.32, 1.38, 0.12, 0, 0, 0, 0.03);
    const placardMat = print(820, 196, () => {});
    const placardFace = new T.Mesh(new T.PlaneGeometry(6.14, 1.24), placardMat);
    placardFace.position.set(0, 0, 0.065);
    placardHolder.add(placardFace);

    let lastPayload = null;
    let close = false;

    function repaintAllPortraits() {
      if (!lastPayload) {
        trays.forEach(tray => {
          tray.frames.forEach(frame => {
            const ctx = frame.frontMat.map.image.getContext("2d");
            guessWhichCardFront(ctx, guessWhichSheetImage, frame.ch, tray.style, 256, 272);
            frame.frontMat.map.needsUpdate = true;
          });
        });
        invalidate();
        return;
      }
      trays.forEach(tray => {
        tray.frames.forEach(frame => {
          frame.frontSig = "";
        });
        tray.mysterySig = "";
      });
      update(lastPayload);
    }

    loadGuessWhichSheet(() => repaintAllPortraits());

    function preset(zoom) {
      close = zoom;
      if (!close) {
        view(null);
      } else {
        const focusZ = lastPayload?.state?.current === 1 && lastPayload?.state?.mode === "duel" ? -2.2 : 2.2;
        view({ x: 0, z: focusZ });
      }
    }

    function paintPlacard(state) {
      const ctx = placardMat.map.image.getContext("2d");
      guessWhichPlacard(ctx, state, 820, 196);
      placardMat.map.needsUpdate = true;
      const qSide = state.lastQuestion ? state.lastQuestion.side : state.current;
      pointerSouth.visible = qSide === 0;
      pointerNorth.visible = qSide === 1;
    }

    function update(payload) {
      lastPayload = payload;
      const { state, peekSide = -1, guessMode = false } = payload;
      paintPlacard(state);

      const sheetTag = guessWhichSheetImage ? "img" : "wait";

      trays.forEach((tray, sideIndex) => {
        const sideState = state.sides[sideIndex];
        const isActive = state.current === sideIndex && state.phase !== "over" && state.phase !== "roundOver";
        tray.activeRail.material = paint(isActive ? "#ffe37b" : "#6c5634");

        // Update Mystery Card Slot
        const revealMystery =
          state.phase === "roundOver" ||
          state.phase === "over" ||
          (state.mode === "solo" && sideIndex === 0 && sideState.secret >= 0) ||
          peekSide === sideIndex;
        const secretChar = sideState.secret >= 0 ? D.characters[sideState.secret] : null;
        const slotLabel = state.mode === "solo"
          ? (sideIndex === 0 ? "YOUR FACE" : "COMPUTER’S")
          : `TEAM ${sideIndex + 1}`;
        const mysterySig = `${sheetTag}|${sideState.secret}|${revealMystery}|${slotLabel}`;
        if (tray.mysterySig !== mysterySig) {
          tray.mysterySig = mysterySig;
          const ctx = tray.mysteryMat.map.image.getContext("2d");
          guessWhichMysteryCard(ctx, guessWhichSheetImage, secretChar, tray.style, slotLabel, revealMystery, 256, 288);
          tray.mysteryMat.map.needsUpdate = true;
        }

        // Update 16 Hinged Frames
        const canInteract =
          isActive && (state.phase === "flip" || state.phase === "pick" || (state.phase === "ask" && guessMode));
        tray.frames.forEach(frame => {
          const down = Boolean(sideState.flipped[frame.id]);
          const isRuledHint =
            state.phase === "flip" &&
            isActive &&
            !down &&
            state.pendingFlip?.ruledOut?.includes(frame.id);
          const highlight = (canInteract && !down && (guessMode || state.phase === "pick")) || Boolean(isRuledHint);

          const frontSig = `${sheetTag}|${highlight}`;
          if (frame.frontSig !== frontSig) {
            frame.frontSig = frontSig;
            const ctx = frame.frontMat.map.image.getContext("2d");
            guessWhichCardFront(ctx, guessWhichSheetImage, frame.ch, tray.style, 256, 272, { highlight });
            frame.frontMat.map.needsUpdate = true;
          }

          frame.isDown = down;
          frame.hinge.rotation.x = down ? FLIPPED_ANGLE : STANDING_ANGLE;
          frame.halo.visible = highlight;
        });
      });

      if (close) preset(true);
      invalidate();
    }

    // Staggered hinge flip animation for one or many ruled-out frames!
    function playFlip(flipEvent, finalPayload, done) {
      const tray = trays[flipEvent.side];
      const ids = Array.isArray(flipEvent.faceIds) ? flipEvent.faceIds : [];
      if (!tray || !ids.length) {
        update(finalPayload);
        done?.();
        return;
      }

      lastPayload = finalPayload;
      paintPlacard(finalPayload.state);

      const targetDown = Boolean(flipEvent.down);
      const fromAngle = targetDown ? STANDING_ANGLE : FLIPPED_ANGLE;
      const toAngle = targetDown ? FLIPPED_ANGLE : STANDING_ANGLE;
      const perCard = 340;
      const stagger = ids.length > 1 ? Math.min(48, 260 / ids.length) : 0;
      const totalDuration = perCard + stagger * (ids.length - 1);

      const targets = ids.map((id, idx) => ({
        frame: tray.frames[id],
        start: idx * stagger,
      })).filter(entry => entry.frame);

      targets.forEach(({ frame }) => {
        frame.hinge.rotation.x = fromAngle;
      });

      animate(tray.trayRoot, totalDuration, t => {
        const now = t * totalDuration;
        for (const { frame, start } of targets) {
          const local = Math.max(0, Math.min(1, (now - start) / perCard));
          // Snappy hinge swing with subtle tactile settle at the bottom
          let ease;
          if (local < 0.82) {
            const k = local / 0.82;
            ease = k * k * (3 - 2 * k);
          } else {
            const k = (local - 0.82) / 0.18;
            ease = 1 + Math.sin(k * Math.PI) * 0.045;
          }
          frame.hinge.rotation.x = fromAngle + (toAngle - fromAngle) * ease;
        }
        if (t === 1) {
          update(finalPayload);
          done?.();
        }
      });
    }

    return { canvas: kit.canvas, dispose: kit.dispose, preset, update, playFlip };
  }
}
