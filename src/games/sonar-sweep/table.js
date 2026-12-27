// Battlefleet artwork: the ocean board paint shared by the 3D table and the flat fallback,
// miniature ships, pegs, and the Three.js tabletop. Game rules never live here.

const BF = { cs: 0.64, rim: 0.45, head: 0.5, size: 7.3 }; // world units; the grid is 10 * cs wide
const BF_TOTAL_H = BF.size + BF.head;

// Ocean board with letters down the left (rows A-J) and numbers across the top (columns 1-10).
// `spec` = {title, right, color, active, pegs, ships, ghost, cursor}. The 3D table passes art only;
// the flat fallback also passes pegs and ships to draw on top.
function fleetBoardArt(ctx, ox, oy, u, spec = {}) {
  const D = BattlefleetData;
  const cs = BF.cs * u;
  const gx = ox + BF.rim * u;
  const gy = oy + (BF.head + BF.rim) * u;
  const w = BF.size * u;
  const h = BF_TOTAL_H * u;
  const color = spec.color || "#3f9bff";

  ctx.save();
  ctx.fillStyle = "#0b2038";
  ctx.fillRect(ox, oy, w, h);
  // Header band
  ctx.fillStyle = color;
  ctx.fillRect(ox, oy, w, BF.head * u);
  ctx.fillStyle = "#04162b";
  ctx.font = `900 ${BF.head * u * 0.58}px "Segoe UI", Arial, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(spec.title || "", ox + 0.2 * u, oy + BF.head * u * 0.54, w * 0.62);
  ctx.textAlign = "right";
  ctx.fillText(spec.right || "", ox + w - 0.2 * u, oy + BF.head * u * 0.54, w * 0.34);
  if (spec.active) {
    ctx.strokeStyle = "#fff6c6";
    ctx.lineWidth = Math.max(3, u * 0.05);
    ctx.strokeRect(ox + 2, oy + 2, w - 4, h - 4);
  }
  // Water
  const sea = ctx.createLinearGradient(gx, gy, gx + cs * 10, gy + cs * 10);
  sea.addColorStop(0, "#2a86c4");
  sea.addColorStop(0.5, "#1c64a3");
  sea.addColorStop(1, "#154c86");
  ctx.fillStyle = sea;
  ctx.fillRect(gx, gy, cs * 10, cs * 10);
  ctx.strokeStyle = "#ffffff14";
  ctx.lineWidth = Math.max(1, u * 0.012);
  for (let k = 0; k < 14; k++) {
    ctx.beginPath();
    const y = gy + (k + 0.5) * cs * 0.72;
    for (let x = 0; x <= cs * 10; x += cs * 0.25) {
      const yy = y + Math.sin(x / (cs * 0.4) + k) * cs * 0.05;
      if (x === 0) ctx.moveTo(gx + x, yy);
      else ctx.lineTo(gx + x, yy);
    }
    ctx.stroke();
  }
  // Grid
  ctx.strokeStyle = "#cfe9ffcc";
  ctx.lineWidth = Math.max(2, u * 0.022);
  for (let k = 0; k <= 10; k++) {
    ctx.beginPath();
    ctx.moveTo(gx + k * cs, gy);
    ctx.lineTo(gx + k * cs, gy + 10 * cs);
    ctx.moveTo(gx, gy + k * cs);
    ctx.lineTo(gx + 10 * cs, gy + k * cs);
    ctx.stroke();
  }
  // Peg holes
  ctx.fillStyle = "#0a2f57";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      ctx.beginPath();
      ctx.arc(gx + (c + 0.5) * cs, gy + (r + 0.5) * cs, cs * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Labels
  ctx.fillStyle = "#f2f8ff";
  ctx.font = `900 ${cs * 0.5}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let k = 0; k < 10; k++) {
    ctx.fillText(D.letters[k], ox + BF.rim * u * 0.5, gy + (k + 0.5) * cs + 2);
    ctx.fillText(String(k + 1), gx + (k + 0.5) * cs, oy + (BF.head + BF.rim * 0.5) * u + 2);
  }
  ctx.restore();

  const at = cell => ({ x: gx + ((cell % 10) + 0.5) * cs, y: gy + (Math.floor(cell / 10) + 0.5) * cs });
  // Sonar answers: a green box with the number of ship squares found in it.
  for (const scan of spec.scans || []) {
    const p = at(scan.cell), r0 = Math.max(0, Math.floor(scan.cell / 10) - 1), c0 = Math.max(0, scan.cell % 10 - 1);
    const r1 = Math.min(9, Math.floor(scan.cell / 10) + 1), c1 = Math.min(9, scan.cell % 10 + 1);
    ctx.fillStyle = "#45ffb52e";
    ctx.fillRect(gx + c0 * cs, gy + r0 * cs, (c1 - c0 + 1) * cs, (r1 - r0 + 1) * cs);
    ctx.strokeStyle = "#7dffc8";
    ctx.lineWidth = Math.max(3, cs * 0.07);
    ctx.strokeRect(gx + c0 * cs, gy + r0 * cs, (c1 - c0 + 1) * cs, (r1 - r0 + 1) * cs);
    ctx.fillStyle = "#d8fff0";
    ctx.font = `900 ${cs * 0.8}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(scan.found), p.x, p.y + 2);
  }
  if (spec.ghost) {
    ctx.fillStyle = spec.ghost.ok ? "#5dff9a99" : "#ff5d5d99";
    for (const cell of spec.ghost.cells) {
      const p = at(cell);
      ctx.fillRect(p.x - cs / 2 + 2, p.y - cs / 2 + 2, cs - 4, cs - 4);
    }
  }
  for (const ship of spec.ships || []) fleetShipFlat(ctx, ship, at, cs);
  for (const peg of spec.pegs || []) {
    const p = at(peg.cell);
    ctx.beginPath();
    ctx.arc(p.x, p.y, cs * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = peg.kind === "hit" ? D.markers.hit : D.markers.miss;
    ctx.fill();
    ctx.lineWidth = Math.max(2, cs * 0.06);
    ctx.strokeStyle = peg.kind === "hit" ? "#ffd2cc" : "#7b8ea3";
    ctx.stroke();
  }
  if (spec.cursor !== undefined && spec.cursor >= 0) {
    const p = at(spec.cursor);
    ctx.strokeStyle = "#ffe36b";
    ctx.lineWidth = Math.max(4, cs * 0.1);
    ctx.strokeRect(p.x - cs / 2 + 2, p.y - cs / 2 + 2, cs - 4, cs - 4);
  }
  return { gx, gy, cs };
}

// Top-down ship silhouette for the flat board and result screens.
function fleetShipFlat(ctx, ship, at, cs) {
  const first = at(ship.cells[0]);
  const last = at(ship.cells[ship.cells.length - 1]);
  const horizontal = ship.cells.length < 2 || ship.cells[1] - ship.cells[0] === 1;
  const x0 = Math.min(first.x, last.x) - cs * 0.44;
  const y0 = Math.min(first.y, last.y) - cs * 0.34;
  const length = (horizontal ? Math.abs(last.x - first.x) : Math.abs(last.y - first.y)) + cs * 0.88;
  const beam = cs * 0.68;
  ctx.save();
  ctx.translate(x0, y0);
  if (!horizontal) {
    // Rotate so the model runs down the grid with its bow at the bottom.
    ctx.translate(beam, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fillStyle = ship.sunk ? "#3c4650" : "#a7b4c1";
  ctx.strokeStyle = ship.sunk ? "#1b2128" : "#2d3b49";
  ctx.lineWidth = Math.max(2, cs * 0.05);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length - beam * 0.7, 0);
  ctx.lineTo(length, beam / 2);
  ctx.lineTo(length - beam * 0.7, beam);
  ctx.lineTo(0, beam);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ship.sunk ? "#2a323a" : "#e8edf1";
  ctx.fillRect(length * 0.3, beam * 0.22, length * 0.24, beam * 0.56);
  ctx.fillStyle = ship.sunk ? "#2a323a" : "#6c7886";
  ctx.fillRect(length * 0.66, beam * 0.3, length * 0.1, beam * 0.4);
  ctx.restore();
}

// Flat canvas used when WebGL is unavailable. `spec` is the same description the 3D table paints from.
function fleetFlat(spec, onPick, canvas = document.createElement("canvas")) {
  const u = 126;
  const gap = 44;
  const bw = BF.size * u;
  const bh = BF_TOTAL_H * u;
  const boards = spec.boards;
  const width = Math.round(boards.length * bw + (boards.length + 1) * gap);
  const height = Math.round(bh + 2 * gap);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  canvas.setAttribute("aria-label", "Battlefleet flat ocean boards. Select a square to place or fire.");
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, "#0e2a3e");
  bg.addColorStop(1, "#071622");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const hits = [];
  boards.forEach((board, i) => {
    const ox = gap + i * (bw + gap);
    const m = fleetBoardArt(ctx, ox, gap, u, board);
    hits.push({ board: i, gx: m.gx, gy: m.gy, cs: m.cs });
  });
  canvas.onclick = e => {
    const r = canvas.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * canvas.width;
    const py = ((e.clientY - r.top) / r.height) * canvas.height;
    for (const b of hits) {
      const c = Math.floor((px - b.gx) / b.cs);
      const row = Math.floor((py - b.gy) / b.cs);
      if (c >= 0 && c < 10 && row >= 0 && row < 10) {
        onPick(b.board, row * 10 + c);
        return;
      }
    }
  };
  return canvas;
}

// Pegs and ships a board shows. Lids show their shooter's pegs plus enemy ships once sunk;
// the fleet board shows side 0's ships and the other side's pegs.
function fleetContents(state, kind, index) {
  const F = GamesBoardFleet;
  const pegs = [];
  const ships = [];
  if (kind === "lid") {
    F.targetView(state, index).forEach((v, cell) => v && pegs.push({ cell, kind: v === 1 ? "miss" : "hit" }));
    F.fleetStatus(state, 1 - index).forEach(s => s.sunk && ships.push({ k: s.index, cells: s.cells, sunk: true, side: 1 - index }));
  } else {
    const own = F.fleetStatus(state, 0);
    const mine = new Set(own.flatMap(s => s.cells));
    for (const cell of F.shotsOf(state, 1)) pegs.push({ cell, kind: mine.has(cell) ? "hit" : "miss" });
    own.forEach(s => s.placed && ships.push({ k: s.index, cells: s.cells, sunk: s.sunk, side: 0 }));
  }
  return { pegs, ships };
}

function battlefleetTable(mode, onCell, onLost) {
  const T = TableThree;
  const D = BattlefleetData;
  const F = GamesBoardFleet;
  const kit = GamesBoardTable.createScene(onLost, {
    yaw: -0.02,
    elevation: 0.74,
    zoom: 1,
    width: 18.2,
    height: 10.6,
  });
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build({ scene, box, disc, group, decal, mesh, paint, print, animate, pickable, invalidate, shake }) {
    const cs = BF.cs;
    const cellX = c => (c - 4.5) * cs;
    const cellZ = r => (r - 4.5) * cs;
    const cellPos = cell => ({ x: cellX(cell % 10), z: cellZ(Math.floor(cell / 10)) });

    // Dark teal baize under everything.
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#0f2733";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < kit.grain(70000); i++) {
        ctx.fillStyle = i % 2 ? "#8fc4d614" : "#02101a70";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = T.RepeatWrapping;
    cloth.map.repeat.set(24, 24);
    decal(scene, cloth, 90, 90, 0, -0.52, 0);
    // Long walnut chart table with brass trim.
    const wood = print(1024, 512, ctx => {
      ctx.fillStyle = "#6a3a22";
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < kit.grain(2200); i++) {
        const y = Math.random() * 512;
        ctx.strokeStyle = i % 2 ? "#ffd3821c" : "#27100744";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(300, y + Math.sin(y / 40) * 12, 620, y - 10, 1024, y);
        ctx.stroke();
      }
    });
    const slab = { w: 16.6, d: 10.4 };
    box(scene, "#2e1a12", slab.w, 0.4, slab.d, 0, -0.32, 0, 0.14);
    box(scene, "#d99d47", slab.w - 0.06, 0.07, slab.d - 0.06, 0, -0.22, 0, 0.03);
    box(scene, wood, slab.w - 0.04, 0.2, slab.d - 0.04, 0, -0.1, 0, 0.09);
    box(scene, "#d9a550", slab.w - 0.5, 0.04, slab.d - 0.5, 0, 0, 0, 0.02);
    const felt = print(512, 512, ctx => {
      ctx.fillStyle = "#143b4a";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < kit.grain(60000); i++) {
        ctx.fillStyle = i % 2 ? "#a2d4de10" : "#04141c60";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1);
      }
    });
    felt.map.wrapS = felt.map.wrapT = T.RepeatWrapping;
    felt.map.repeat.set(8, 4);
    decal(scene, felt, slab.w - 0.7, slab.d - 0.7, 0, 0.026, 0);

    const shipPalette = {
      hull: "#7f8e9d",
      hullDark: "#3d4a5a",
      deck: "#b7c1ca",
      boot: "#a23a35",
      white: "#eef2f5",
      gun: "#59626d",
      sub: "#34414f",
    };

    const shipGeos = new Map();
    const shipGeo = (key, make) => {
      if (!shipGeos.has(key)) shipGeos.set(key, make());
      return shipGeos.get(key);
    };

    // ---- Miniature ships. Built along local +x with the bow at +x, sitting on y = 0. ----
    function buildShip(parent, k, tint) {
      const length = D.ships[k].length * cs - 0.1;
      const beam = k === 4 ? 0.36 : k === 0 ? 0.46 : 0.42;
      const root = group(parent);
      const body = group(root);
      const addTurret = (x, y, scale = 1, face = 1) => {
        disc(body, shipPalette.gun, 0.1 * scale, 0.07 * scale, x, y, 0, 0.09 * scale, 14);
        box(body, shipPalette.gun, 0.3 * scale, 0.034 * scale, 0.034 * scale, x + 0.16 * scale * face, y + 0.01, 0.03 * scale);
        box(body, shipPalette.gun, 0.3 * scale, 0.034 * scale, 0.034 * scale, x + 0.16 * scale * face, y + 0.01, -0.03 * scale);
      };
      if (k === 3) {
        // Submarine: a rounded cylinder hull, conning tower and periscope.
        const hull = disc(body, shipPalette.sub, 0.17, length * 0.8, 0, 0.14, 0, 0.17, 18);
        hull.rotation.z = Math.PI / 2;
        const capGeo = shipGeo("sub-cap", () => new T.DodecahedronGeometry(0.17, 0));
        for (const side of [-1, 1]) {
          const cap = mesh(body, capGeo, shipPalette.sub, side * length * 0.4, 0.14, 0);
          cap.scale.set(1.2, 1, 1);
        }
        box(body, shipPalette.hull, 0.3, 0.2, 0.14, length * 0.04, 0.3, 0, 0.03);
        disc(body, shipPalette.gun, 0.014, 0.2, length * 0.08, 0.5, 0, 0.014, 8);
        box(body, tint, 0.1, 0.03, 0.02, length * 0.04, 0.42, 0.08);
        box(body, shipPalette.boot, length * 0.5, 0.02, 0.06, -length * 0.05, 0.06, 0.16);
        kit.fuse(body);
        return { root, body, length };
      }
      const hullLen = length * 0.74;
      box(body, shipPalette.hull, hullLen, 0.17, beam, -length * 0.13, 0.095, 0, 0.03);
      box(body, shipPalette.boot, hullLen + 0.01, 0.045, beam + 0.012, -length * 0.13, 0.03, 0);
      const R = beam / 1.732;
      const bowLen = length * 0.26;
      const bowScale = bowLen / (1.5 * R);
      const bow = group(body, length * 0.24 + 0.5 * R * bowScale, 0.095, 0);
      bow.rotation.y = Math.PI / 2;
      const prism = mesh(bow, shipGeo("bow-hull-" + beam, () => new T.CylinderGeometry(R, R, 0.17, 3)), shipPalette.hull, 0, 0, 0);
      prism.scale.z = bowScale;
      const stripe = mesh(bow, shipGeo("bow-boot-" + beam, () => new T.CylinderGeometry(R * 1.01, R * 1.01, 0.045, 3)), shipPalette.boot, 0, -0.065, 0);
      stripe.scale.z = bowScale;
      box(body, shipPalette.deck, hullLen - 0.04, 0.02, beam * 0.86, -length * 0.13, 0.19, 0);

      if (k === 0) {
        // Carrier: wide flight deck, island, aircraft.
        box(body, "#59646f", length * 0.86, 0.05, beam * 1.2, -length * 0.02, 0.22, 0, 0.015);
        box(body, shipPalette.white, length * 0.66, 0.012, 0.035, -length * 0.04, 0.25, 0);
        box(body, tint, 0.12, 0.014, 0.04, length * 0.34, 0.25, 0);
        box(body, shipPalette.white, 0.3, 0.3, 0.13, length * 0.1, 0.4, beam * 0.55, 0.02);
        box(body, shipPalette.hullDark, 0.2, 0.05, 0.15, length * 0.1, 0.57, beam * 0.55);
        disc(body, shipPalette.gun, 0.012, 0.18, length * 0.1, 0.68, beam * 0.55, 0.012, 8);
        for (const [x, z] of [[-length * 0.3, 0.09], [-length * 0.2, -0.1]]) {
          box(body, "#d9dde1", 0.2, 0.03, 0.05, x, 0.275, z);
          box(body, "#d9dde1", 0.05, 0.02, 0.22, x - 0.01, 0.275, z);
        }
      } else if (k === 1) {
        // Battleship: two fore turrets, one aft, tower and funnel.
        addTurret(length * 0.3, 0.255, 1.1);
        addTurret(length * 0.15, 0.285, 1.1);
        addTurret(-length * 0.36, 0.255, 1.1, -1);
        box(body, shipPalette.white, 0.32, 0.26, 0.26, -length * 0.06, 0.34, 0, 0.02);
        box(body, shipPalette.hullDark, 0.22, 0.07, 0.3, -length * 0.06, 0.5, 0);
        disc(body, "#7a8a99", 0.07, 0.22, -length * 0.22, 0.31, 0, 0.06, 14);
        disc(body, shipPalette.gun, 0.014, 0.28, -length * 0.06, 0.66, 0, 0.014, 8);
      } else if (k === 2) {
        // Cruiser: bridge, funnel, two turrets.
        addTurret(length * 0.28, 0.25);
        addTurret(-length * 0.34, 0.25, 1, -1);
        box(body, shipPalette.white, 0.3, 0.22, 0.24, length * 0.0, 0.31, 0, 0.02);
        box(body, shipPalette.hullDark, 0.2, 0.06, 0.27, length * 0.0, 0.44, 0);
        disc(body, "#7a8a99", 0.065, 0.2, -length * 0.17, 0.29, 0, 0.055, 14);
        disc(body, shipPalette.gun, 0.012, 0.22, length * 0.0, 0.56, 0, 0.012, 8);
      } else {
        // Destroyer: slim, one turret, small bridge, mast.
        addTurret(length * 0.24, 0.25, 0.9);
        box(body, shipPalette.white, 0.22, 0.18, 0.2, -length * 0.08, 0.29, 0, 0.02);
        disc(body, "#7a8a99", 0.05, 0.16, -length * 0.28, 0.27, 0, 0.045, 12);
        disc(body, shipPalette.gun, 0.01, 0.26, -length * 0.08, 0.5, 0, 0.01, 8);
      }
      box(body, tint, 0.14, 0.03, 0.012, -length * 0.4, 0.22, beam * 0.43);
      kit.fuse(body);
      return { root, body, length };
    }

    // ---- Pegs and effects ----
    function buildPeg(parent, kind) {
      const peg = group(parent);
      const color = kind === "hit" ? D.markers.hit : D.markers.miss;
      disc(peg, color, 0.045, 0.3, 0, 0.15, 0, 0.045, 12);
      disc(peg, color, 0.1, 0.07, 0, 0.32, 0, 0.1, 14);
      if (kind === "hit") disc(peg, "#ff9e8f", 0.06, 0.02, 0, 0.36, 0, 0.06, 12);
      kit.fuse(peg);
      return peg;
    }

    const glow = (color, emissive, opacity = 0) =>
      new T.MeshStandardMaterial({ color, emissive, emissiveIntensity: 1.8, transparent: true, opacity, roughness: 0.4 });

    const fxParts = fx => [fx.flash, fx.ring, ...fx.drops, ...fx.sparks, ...fx.blasts, ...fx.smoke];

    // ---- Boards ----
    // Lid boards stand upright facing the camera; the fleet board lies flat.
    const tilt = 1.3;
    const half = (BF.size + 0.2) / 2;
    const boards = [];
    const specs = mode === "ai"
      ? [{ kind: "lid", x: -4.15 }, { kind: "fleet", x: 4.15 }]
      : [{ kind: "lid", x: -4.15 }, { kind: "lid", x: 4.15 }];

    specs.forEach((spec, index) => {
      const lid = spec.kind === "lid";
      const root = group(scene, spec.x, 0.03, lid ? 3.8 : 0.55);
      const pivot = group(root, 0, lid ? half * Math.sin(tilt) + 0.18 : 0.3, 0);
      if (lid) pivot.rotation.x = tilt;
      const bodyZ = -BF.head / 2;
      box(pivot, "#3a2418", BF.size + 0.2, 0.3, BF_TOTAL_H + 0.2, 0, -0.17, bodyZ, 0.05);
      box(pivot, "#d9a550", BF.size + 0.16, 0.05, BF_TOTAL_H + 0.16, 0, -0.025, bodyZ);
      const art = print(1024, Math.round(1024 * BF_TOTAL_H / BF.size), () => {}, { live:true, tv:1 });
      decal(pivot, art, BF.size, BF_TOTAL_H, 0, 0.012, bodyZ);
      art.map.anisotropy = 8;
      if (lid) {
        // Rear easel legs and a foot rail.
        // A shelf at the foot of the lid so it reads as standing on the table.
        box(root, "#3a2418", BF.size + 0.5, 0.22, 0.7, 0, 0.11, half * Math.cos(tilt) + 0.05, 0.05);
        box(root, "#d9a550", BF.size + 0.46, 0.04, 0.5, 0, 0.23, half * Math.cos(tilt) + 0.05);
        for (const sx of [-2.6, 2.6]) {
          const leg = box(root, "#4a2a1a", 0.26, 4.6, 0.2, sx, 2.1, -2.2, 0.03);
          leg.rotation.x = -0.52;
        }
      }

      if (lid) root.traverse(o => { o.castShadow = false; });
      const board = {
        index,
        kind: spec.kind,
        pivot,
        art,
        artKey: "",
        pegs: new Map(),
        ships: new Map(),
        ghost: [],
        cursor: group(pivot, 0, 0.03, 0),
        picks: [],
      };
      // Cursor frame
      for (const [w, d, x, z] of [[cs * 0.96, 0.05, 0, -cs * 0.46], [cs * 0.96, 0.05, 0, cs * 0.46], [0.05, cs * 0.96, -cs * 0.46, 0], [0.05, cs * 0.96, cs * 0.46, 0]]) {
        box(board.cursor, "#ffe36b", w, 0.05, d, x, 0, z);
      }
      board.cursor.visible = false;
      const okMat = glow("#5dff9a", "#1fae56", 0.55);
      const badMat = glow("#ff5d5d", "#b01f1f", 0.55);
      board.ghostMats = { ok: okMat, bad: badMat };
      for (let k = 0; k < 5; k++) {
        const g = mesh(pivot, new T.BoxGeometry(cs * 0.92, 0.04, cs * 0.92), okMat, 0, 0.03, 0);
        g.visible = false;
        g.castShadow = false;
        board.ghost.push(g);
      }
      // One invisible pick plane per square.
      const tile = new T.PlaneGeometry(cs, cs);
      for (let cell = 0; cell < 100; cell++) {
        const p = cellPos(cell);
        const pick = mesh(pivot, tile, "#ffffff", p.x, 0.05, p.z);
        pick.rotation.x = -Math.PI / 2;
        pick.visible = false;
        pickable(pick, () => onCell(index, cell));
      }
      // Effects
      const flashMat = glow("#ffd27a", "#ff7a14");
      const ringMat = glow("#e9f6ff", "#7fb8e8");
      const dropMat = glow("#dff1ff", "#7fb8e8");
      const sparkMat = glow("#ffb347", "#ff6a00");
      const smokeMat = new T.MeshStandardMaterial({ color: "#2b2f36", transparent: true, opacity: 0, roughness: 1 });
      const shell = group(pivot);
      disc(shell, "#d4a84f", 0.055, 0.28, 0, 0.22, 0, 0.055, 12);
      disc(shell, "#5a636e", 0.015, 0.14, 0, 0.03, 0, 0.055, 12);
      shell.visible = false;
      shell.traverse(o => { o.castShadow = false; });
      board.fx = {
        shell,
        flash: mesh(pivot, new T.DodecahedronGeometry(0.3, 0), flashMat, 0, 0.2, 0),
        ring: mesh(pivot, new T.CylinderGeometry(0.5, 0.5, 0.02, 32), ringMat, 0, 0.04, 0),
        drops: Array.from({ length: 7 }, () => mesh(pivot, new T.DodecahedronGeometry(0.05, 0), dropMat, 0, 0, 0)),
        blasts: Array.from({ length: 5 }, () => mesh(pivot, new T.DodecahedronGeometry(0.3, 1), glow("#ffb84d", "#ff4a00"), 0, 0, 0)),
        smoke: Array.from({ length: 9 }, () => mesh(pivot, new T.DodecahedronGeometry(0.22, 1), smokeMat, 0, 0, 0)),
        sparks: Array.from({ length: 18 }, () => mesh(pivot, new T.BoxGeometry(0.06, 0.06, 0.06), sparkMat, 0, 0, 0)),
        mats: { flashMat, ringMat, dropMat, sparkMat, smokeMat },
      };
      for (const m of fxParts(board.fx)) {
        m.visible = false;
        m.castShadow = false;
      }
      const frame = glow("#ffffff", "#ffffff", 0.95);
      board.struck = group(pivot);
      for (const side of [-0.47, 0.47]) {
        box(board.struck, frame, 1.04, 0.07, 0.1, 0, 0, side);
        box(board.struck, frame, 0.1, 0.07, 1.04, side, 0, 0);
      }
      board.struck.traverse(o => { o.castShadow = false; });
      board.struck.frame = frame;
      board.struck.visible = false;
      boards.push(board);
    });

    const tint = side => D.sides[side].color;

    // A peg tray in front of each board with a few spare pegs.
    specs.forEach(spec => {
      const tray = group(scene, spec.x, 0.03, 4.7);
      box(tray, "#3a2418", 3.2, 0.14, 0.7, 0, 0.07, 0, 0.04);
      box(tray, "#d9a550", 3.1, 0.03, 0.6, 0, 0.15, 0);
      for (let k = 0; k < 8; k++) {
        const peg = buildPeg(tray, k % 2 ? "hit" : "miss");
        peg.position.set(-1.2 + k * 0.34, 0.16, 0);
        peg.scale.setScalar(0.85);
        peg.rotation.z = (k % 3 - 1) * 0.06;
      }
    });

    // ---- Board contents ----
    function sinkPose(entry, p) {
      const e = p * p * (3 - 2 * p);
      entry.model.body.position.y = entry.lift * (1 - e) - 0.2 * e;
      entry.model.body.rotation.z = 0.5 * e * entry.roll;
      entry.model.body.rotation.x = 0.14 * e * entry.roll;
    }

    function placeShip(board, k, cells, sunk, tintSide, lift = 0) {
      let entry = board.ships.get(k);
      const key = cells.join();
      if (entry && entry.key !== key) {
        entry.model.root.parent.remove(entry.model.root);
        board.ships.delete(k);
        entry = null;
      }
      if (!entry) {
        const model = buildShip(board.pivot, k, tint(tintSide));
        const first = cellPos(cells[0]);
        const last = cellPos(cells[cells.length - 1]);
        const horizontal = cells.length < 2 || cells[1] - cells[0] === 1;
        model.root.position.set((first.x + last.x) / 2, 0.02, (first.z + last.z) / 2);
        model.root.rotation.y = horizontal ? 0 : -Math.PI / 2;
        entry = { model, key, cells, sunk: false, lift, roll: k % 2 ? -1 : 1 };
        board.ships.set(k, entry);
        sinkPose(entry, 0);
      }
      entry.model.root.visible = true;
      if (sunk && !entry.sunk && !entry.animating) {
        entry.sunk = true;
        sinkPose(entry, 1);
      }
      return entry;
    }

    function addPeg(board, cell, kind) {
      const old = board.pegs.get(cell);
      if (old) {
        if (old.kind === kind) return old;
        old.peg.parent.remove(old.peg);
      }
      const peg = buildPeg(board.pivot, kind);
      const p = cellPos(cell);
      peg.position.set(p.x, 0, p.z);
      const entry = { peg, kind };
      board.pegs.set(cell, entry);
      return entry;
    }

    function sync(board, state) {
      const contents = fleetContents(state, board.kind, board.index);
      const want = { pegs: new Map(contents.pegs.map(p => [p.cell, p.kind])), ships: contents.ships };
      for (const [cell, entry] of board.pegs) {
        if (want.pegs.get(cell) !== entry.kind) {
          entry.peg.parent.remove(entry.peg);
          board.pegs.delete(cell);
        }
      }
      for (const [cell, kind] of want.pegs) if (!board.pegs.has(cell)) addPeg(board, cell, kind);
      const keep = new Set(want.ships.map(s => s.k));
      for (const [k, entry] of board.ships) if (!keep.has(k)) entry.model.root.visible = false;
      for (const s of want.ships) placeShip(board, s.k, s.cells, s.sunk, s.side);
    }

    function paintArt(board, spec) {
      const key = JSON.stringify([spec.title, spec.right, spec.color, spec.active, spec.scans]);
      if (board.artKey === key) return;
      board.artKey = key;
      const canvas = board.art.map.image;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      fleetBoardArt(ctx, 0, 0, canvas.width / BF.size, spec);
      board.art.map.needsUpdate = true;
    }

    function update({ state, boards: specsNow, ghost, cursor }) {
      boards.forEach((board, i) => {
        sync(board, state);
        paintArt(board, specsNow[i]);
        const g = ghost && ghost.board === i ? ghost : null;
        board.ghost.forEach((mesh3d, k) => {
          const on = g && k < g.cells.length;
          mesh3d.visible = Boolean(on);
          if (!on) return;
          const p = cellPos(g.cells[k]);
          mesh3d.position.set(p.x, 0.045, p.z);
          mesh3d.material = g.ok ? board.ghostMats.ok : board.ghostMats.bad;
        });
        const c = cursor && cursor.board === i ? cursor.cell : -1;
        board.cursor.visible = c >= 0;
        if (c >= 0) {
          const p = cellPos(c);
          board.cursor.position.set(p.x, 0.035, p.z);
        }
      });
      invalidate();
    }

    // Neutral shell drop, peg reveal + splash or flash on impact, then (for a sinking) the ship goes under.
    // `landed` is called once, at the moment the shell comes down.
    function playShot(event, finalState, landed, done, quick = false) {
      boards.forEach(b => { animate("struck" + boards.indexOf(b), 0, () => {}); b.struck.visible = false; });
      const board = boards[mode === "ai" ? (event.side === 0 ? 0 : 1) : event.side];
      const kind = event.result === "miss" ? "miss" : "hit";
      const p = cellPos(event.cell);
      const peg = addPeg(board, event.cell, kind);
      peg.peg.visible = false;
      peg.peg.position.y = 0;
      let down = false;
      const fx = board.fx;
      const sunk = event.result === "sunk";
      let entry = null;
      if (sunk) {
        const side = mode === "ai" ? (event.side === 0 ? 1 : 0) : 1 - event.side;
        entry = placeShip(board, event.ship, event.cells, false, side, board.kind === "lid" ? 0.35 : 0);
        entry.animating = true;
        if (board.kind === "lid") entry.model.root.visible = false;
      }
      const drop = quick ? 220 : 850;
      const impact = kind === "hit" ? (quick ? 620 : 950) : quick ? 240 : 520;
      const total = drop + impact + (sunk ? 1700 : 0);
      fx.shell.visible = false;
      for (const m of fxParts(fx)) m.visible = false;
      const seeds = fx.drops.map((_, i) => ({ a: (i / fx.drops.length) * Math.PI * 2 + 0.4, v: 1.6 + (i % 3) * 0.5 }));
      animate(board, total, t => {
        const ms = t * total;
        if (ms < drop) {
          const k = ms / drop;
          fx.shell.visible = true;
          fx.shell.position.set(p.x, 3.4 * (1 - k * k), p.z);
          // A ring closes on the square while everyone waits.
          fx.ring.visible = true;
          fx.ring.position.set(p.x, 0.05, p.z);
          fx.ring.scale.set(2.6 - 2 * k, 1, 2.6 - 2 * k);
          fx.mats.ringMat.opacity = 0.35 * k;
        } else {
          fx.shell.visible = false;
          peg.peg.visible = true;
          peg.peg.position.y = 0;
          if (!down) {
            down = true;
            fx.ring.visible = false;
            landed();
            if (kind === "hit") shake(sunk ? 0.55 : 0.28, sunk ? 1300 : 560);
          }
        }
        if (ms >= drop && ms < drop + impact) {
          const k = (ms - drop) / impact;
          if (kind === "hit") {
            fx.flash.visible = true;
            fx.flash.position.set(p.x, 0.25, p.z);
            fx.flash.scale.setScalar(0.6 + 4.2 * Math.sqrt(k));
            fx.mats.flashMat.opacity = 1 - k;
            fx.sparks.forEach((s, i) => {
              s.visible = true;
              const a = (i / fx.sparks.length) * Math.PI * 2;
              const far = 1.3 + (i % 4) * 0.45;
              s.position.set(p.x + Math.cos(a) * far * k, 0.25 + (1.2 + (i % 3) * 0.6) * Math.sin(Math.PI * k), p.z + Math.sin(a) * far * k);
              s.scale.setScalar(2.4 - k * 2);
            });
            // Smoke rolls up out of the fire and a shockwave runs across the water.
            fx.smoke.forEach((m, i) => {
              m.visible = true;
              const a = i * 2.4;
              m.position.set(p.x + Math.cos(a) * 0.55 * k, 0.3 + (1.1 + (i % 3) * 0.4) * k, p.z + Math.sin(a) * 0.55 * k);
              m.scale.setScalar(0.5 + 2.2 * k);
            });
            fx.mats.smokeMat.opacity = 0.75 * Math.sin(Math.PI * k);
            fx.ring.visible = true;
            fx.ring.position.set(p.x, 0.05, p.z);
            fx.ring.scale.set(0.4 + 5 * k, 1, 0.4 + 5 * k);
            fx.mats.ringMat.opacity = 0.55 * (1 - k);
            fx.mats.sparkMat.opacity = 1 - k;
          } else {
            fx.ring.visible = true;
            fx.ring.position.set(p.x, 0.05, p.z);
            fx.ring.scale.set(0.3 + 1.5 * k, 1, 0.3 + 1.5 * k);
            fx.mats.ringMat.opacity = 0.9 * (1 - k);
            fx.drops.forEach((d, i) => {
              d.visible = true;
              const s = seeds[i];
              d.position.set(p.x + Math.cos(s.a) * 0.5 * k, 0.05 + s.v * k - 2.6 * k * k, p.z + Math.sin(s.a) * 0.5 * k);
              d.scale.setScalar(1 - 0.4 * k);
            });
            fx.mats.dropMat.opacity = 1 - 0.7 * k;
          }
        } else if (ms >= drop + impact) {
          for (const m of fxParts(fx)) m.visible = false;
        }
        if (sunk && ms >= drop + 250) {
          const k = Math.min(1, (ms - drop - 250) / (total - drop - 250));
          // One explosion after another along the hull, then she goes down.
          event.cells.forEach((cell, i) => {
            const blast = fx.blasts[i], at = cellPos(cell), b = (ms - drop - 300 - i * 230) / 650;
            blast.visible = b > 0 && b < 1;
            if (!blast.visible) return;
            blast.position.set(at.x, 0.3 + 0.5 * b, at.z);
            blast.scale.setScalar(0.4 + 2.6 * Math.sqrt(b));
            blast.material.opacity = 1 - b;
          });
          entry.model.root.visible = true;
          sinkPose(entry, k);
        }
        if (t === 1) {
          fx.shell.visible = false;
          peg.peg.visible = true;
          peg.peg.position.y = 0;
          for (const m of fxParts(fx)) m.visible = false;
          if (entry) {
            entry.animating = false;
            entry.sunk = true;
            entry.model.root.visible = true;
            sinkPose(entry, 1);
          }
          // The square stays ringed until the next shot, so nobody has to ask where it landed.
          const at = kind === "hit" ? "#ff5a3c" : "#e9f6ff";
          board.struck.position.set(p.x, 0.12, p.z);
          board.struck.frame.color.set(at);
          board.struck.frame.emissive.set(at);
          board.struck.visible = true;
          animate("struck" + boards.indexOf(board), 2600, k => board.struck.scale.setScalar(1 + 0.3 * Math.abs(Math.sin(k * Math.PI * 4)) * (1 - k)));
          done();
        }
      });
    }

    // Sonar: three rings spread over the area, then the answer.
    function playPing(event, landed, done) {
      const board = boards[mode === "ai" ? (event.side === 0 ? 0 : 1) : event.side], fx = board.fx, p = cellPos(event.cell);
      let heard = false;
      animate(board, 1500, t => {
        const k = (t * 3) % 1;
        fx.ring.visible = t < 1;
        fx.ring.position.set(p.x, 0.05, p.z);
        fx.ring.scale.set(0.3 + 3.4 * k, 1, 0.3 + 3.4 * k);
        fx.mats.ringMat.opacity = 0.7 * (1 - k);
        if (!heard) { heard = true; landed(); }
        if (t === 1) done();
      });
    }

    function dispose() {
      kit.dispose();
      shipGeos.forEach(geo => geo.dispose());
      shipGeos.clear();
    }

    return { canvas: kit.canvas, dispose, update, playShot, playPing };
  }
}
