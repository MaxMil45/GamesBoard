// How the Classic edition looks on the table: one bright ribbon of coloured spaces with white edges, red stop signs
// and a tall white wheel. world.js gives it daylight. The flat board uses the same ribbon and faces.
const roadIsDay = () => GamesBoardRoad.edition === "classic";
const roadRibbonHalf = .64, roadKerb = .34;
// A road belongs to the place it leaves, except out of a fork, where each way has the colour of where it goes.
const roadKerbColor = (from, to, { spaces, places } = GamesBoardRoad) => places[spaces[spaces[from].next.length > 1 ? to : from].lane].color;

// The road as smooth pieces. Each space owns the road from halfway to the space before to halfway to the next.
// legs join two spaces; tiles[i] lists the points down the middle of space i; { x, z, y, nx, nz } with n to the right.
function roadRibbon(layout, land) {
  const { spaces, kinds, trace } = GamesBoardRoad, { curves } = trace(), N = 12;
  const slab = i => kinds[spaces[i].kind].stop || spaces[i].kind === "home";
  const cubic = (a, b, u, v, t) => (2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * u + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * v;
  const legs = [], tiles = spaces.map(() => []), taken = new Set(), joined = new Set();
  for (const from of spaces) for (const to of from.next) {
    const a = layout[from.id], b = layout[to], lane = from.lane === spaces[to].lane && curves[from.lane];
    const far = Math.hypot(b.x - a.x, b.z - a.z), points = [];
    // Out of a fork the road sets off towards its own branch; into a single space it runs straight.
    const straight = Math.atan2(b.z - a.z, b.x - a.x), out = from.next.length > 1 ? straight : a.angle, into = spaces[to].kind === "home" ? straight : b.angle;
    for (let k = 0; k <= N; k++) {
      const t = k / N, spot = lane ? lane.at(a.s + (b.s - a.s) * t) : {
        x:cubic(a.x, b.x, Math.cos(out) * far, Math.cos(into) * far, t), z:cubic(a.z, b.z, Math.sin(out) * far, Math.sin(into) * far, t) };
      spot.y = land ? cubic(land.rise[from.id], land.rise[to], land.slope[from.id] * far, land.slope[to] * far, t) : 0;
      points.push(spot);
    }
    points.forEach((p, k) => {
      const before = points[Math.max(0, k - 1)], after = points[Math.min(N, k + 1)], long = Math.hypot(after.x - before.x, after.z - before.z) || 1;
      p.nx = lane ? -Math.sin(p.angle) : -(after.z - before.z) / long;
      p.nz = lane ? Math.cos(p.angle) : (after.x - before.x) / long;
    });
    // Where two roads join, the second one runs on until it meets the first.
    const joins = taken.has(to), half = N / 2;
    taken.add(to);
    legs.push({ from:from.id, to, points });
    const start = slab(from.id) ? 0 : half, stop = slab(to) || joins ? N : half;
    if (joins) joined.add(from.id);
    if (!slab(from.id)) tiles[from.id].push(...points.slice(tiles[from.id].length ? 1 : 0, stop + 1));
    if (!slab(to) && !joins) tiles[to].push(...points.slice(start));
  }
  // A sign lies on top of the road, so the spaces beside it stop at its edge. A road that joins another stops short of it.
  const signs = spaces.filter(sp => slab(sp.id)).map(sp => layout[sp.id]);
  const others = i => spaces.filter(sp => sp.lane !== spaces[i].lane && !slab(sp.id));
  tiles.forEach((points, i) => {
    let kept = points.filter(p => signs.every(s => Math.hypot(p.x - s.x, p.z - s.z) > roadSignSize * .86));
    if (joined.has(i)) {
      const near = others(i).flatMap(sp => tiles[sp.id]).filter(p => Math.hypot(p.x - layout[i].x, p.z - layout[i].z) < 5);
      kept = kept.filter(p => near.every(q => Math.hypot(p.x - q.x, p.z - q.z) > roadRibbonHalf + .1));
    }
    tiles[i] = kept;
  });
  return { legs, tiles, slab, joined };
}
// The corners of a stop sign, or of the round plot under a home.
const roadSignCorners = (r, home) => Array.from({ length:home ? 20 : 8 }, (_, k, n = home ? 20 : 8) => [Math.cos((k + .5) * 2 * Math.PI / n) * r, Math.sin((k + .5) * 2 * Math.PI / n) * r]);
const roadSignSize = .98, roadTileView = 1.5;

// One space of the ribbon: a plain colour to its very edge, so that the picture can sit on a tile of any shape.
function roadClassicFace(ctx, space, size) {
  const kind = GamesBoardRoad.kinds[space.kind], sign = kind.stop, mid = size / 2;
  ctx.save();
  ctx.fillStyle = kind.color;
  ctx.fillRect(0, 0, size, size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (sign) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 " + Math.round(size * (space.kind === "start" ? .2 : .23)) + "px 'Arial Black', Arial, sans-serif";
    ctx.fillText(space.kind === "start" ? "START" : "STOP", mid, size * .66);
    ctx.font = Math.round(size * .3) + "px " + roadEmoji;
    ctx.fillText(space.icon, mid, size * .36);
  } else if (space.kind === "payday") {
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 " + Math.round(size * .48) + "px 'Arial Black', Arial, sans-serif";
    ctx.fillText("£", mid, size * .53);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = Math.round(size * .48) + "px " + roadEmoji;
    // A white edge, like a sticker's, keeps a yellow picture clear of a yellow space.
    ctx.save();
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = size * .025;
    for (let i = 0; i < 4; i++) ctx.fillText(space.icon, mid, size * .52);
    ctx.restore();
  }
  ctx.restore();
}

// Lays the ribbon on the hills. `cell(i, u, v)` finds a point of space i's face on the shared sheet.
// Returns outline(i), the shape of the light round a chosen space.
function roadClassicTrack(kit, track, layout, land, lean, sheet, cell, onPick) {
  const T = TableThree, { spaces, places } = GamesBoardRoad, { legs, tiles, slab } = roadRibbon(layout, land), { mesh } = kit;
  // A band between two rows of [x, y, z] points, seen from the side where `a` is on the left of the way along.
  // The picture is kept in shape by crossing the band in several `rows`: only its plain edge may stretch.
  const band = (a, b, uv, rows = 1) => {
    const n = a.length - 1, shape = new T.PlaneGeometry(1, 1, n, rows), at = shape.attributes.position, map = shape.attributes.uv;
    Array.from({ length:rows + 1 }, (_, r) => a.map((p, k) => p.map((v, c) => v + (b[k][c] - v) * r / rows))).forEach((row, r) => row.forEach((p, k) => {
      at.setXYZ(r * (n + 1) + k, ...p);
      if (uv) map.setXY(r * (n + 1) + k, ...uv(p[0], p[2]));
    }));
    shape.computeVertexNormals();
    return shape;
  };
  const row = (points, side, y) => points.map(p => [p.x + p.nx * side, p.y + y, p.z + p.nz * side]);
  // A raised strip along the road: its top, both sides and both ends.
  const strip = (points, half, top, bottom, uv) => {
    const [l, r, lb, rb] = [row(points, -half, top), row(points, half, top), row(points, -half, bottom), row(points, half, bottom)], end = points.length - 1;
    return [band(l, r, uv, uv ? 7 : 1), band(r, rb, uv), band(lb, l, uv), band([r[end], l[end]], [rb[end], lb[end]], uv), band([l[0], r[0]], [lb[0], rb[0]], uv)];
  };
  // Trims `gap` off both ends, so a white line shows between two spaces.
  const trim = (points, gap) => {
    const list = points.map(p => ({ ...p }));
    for (const [i, j] of [[0, 1], [list.length - 1, list.length - 2]]) {
      const a = list[i], b = list[j], k = Math.min(.8, gap / (Math.hypot(b.x - a.x, b.z - a.z) || 1));
      for (const key of ["x", "y", "z"]) a[key] += (b[key] - a[key]) * k;
    }
    return list;
  };
  const face = i => {
    const { x, z, angle } = layout[i], turn = roadTilt(angle), view = slab(i) ? roadSignSize * 2.02 : roadTileView, c = Math.cos(turn), s = Math.sin(turn);
    const inside = n => Math.max(.04, Math.min(.96, n));
    return (px, pz) => cell(i, inside(.5 + ((px - x) * c + (pz - z) * s) / view), inside(.5 - (-(px - x) * s + (pz - z) * c) / view));
  };
  // A white line, and outside it a broad kerb in the colour of the place the road runs through.
  for (const { from, to, points } of legs) for (const [half, top, color] of [[.11, .15, "#ffffff"], [roadKerb, .1, roadKerbColor(from, to)]])
    for (const shape of strip(points, roadRibbonHalf + half, top, -.42)) mesh(track, shape, color, 0, 0, 0);
  spaces.forEach((sp, i) => {
    const pick = obj => (kit.pickable(obj, () => onPick(i)), obj);
    const uv = face(i);
    if (!slab(i)) {
      strip(trim(tiles[i], .045), roadRibbonHalf, .235, .1, uv).forEach((shape, k) => {
        const piece = mesh(track, shape, sheet, 0, 0, 0);
        if (!k) pick(piece);
      });
      return;
    }
    const a = layout[i], spot = kit.group(track, a.x, a.y, a.z), home = sp.kind === "home", sides = home ? 20 : 8, turn = roadTilt(a.angle);
    spot.quaternion.copy(lean(i));
    const plate = (color, r, h, y) => {
      const shape = new T.CylinderGeometry(r, r, h, sides, 1, false, Math.PI / sides);
      const piece = mesh(spot, shape, color, 0, y, 0);
      piece.rotation.y = -turn;
      return piece;
    };
    plate("#ffffff", roadSignSize + .13, .62, -.09);
    plate(places[sp.lane].color, roadSignSize + roadKerb, .58, -.12);
    const top = plate(sheet, roadSignSize, .14, .2), at = top.geometry.attributes.position, map = top.geometry.attributes.uv;
    const c = Math.cos(turn), s = Math.sin(turn);
    for (let k = 0; k < at.count; k++) {
      const px = at.getX(k), pz = at.getZ(k);
      map.setXY(k, ...uv(a.x + px * c - pz * s, a.z + px * s + pz * c));
    }
    pick(top);
  });
  kit.fuse(track);
  return i => {
    if (slab(i)) {
      const shape = new T.CylinderGeometry(roadSignSize + .3, roadSignSize + .3, .1, spaces[i].kind === "home" ? 20 : 8, 1, false, Math.PI / (spaces[i].kind === "home" ? 20 : 8));
      return { shape, sign:true };
    }
    const points = tiles[i], [a, b] = [points[0], points.at(-1)], ends = [[points[1], a], [points.at(-2), b]].map(([p, q]) => {
      const long = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      return { ...q, x:q.x + (q.x - p.x) / long * .16, z:q.z + (q.z - p.z) / long * .16 };
    });
    const parts = strip([ends[0], ...points, ends[1]], roadRibbonHalf + .24, .19, .02);
    return { shape:kit.join(parts.map(shape => ({ shape, matrix:new T.Mesh().matrix }))) };
  };
}

// The wheel: a white drum on a green hill, with raised arms, a domed middle and pegs round its edge.
// The coloured ring counts 1 to 10 clockwise from the top, as in the other edition.
function roadClassicWheel(kit, x, z, onSpin) {
  const T = TableThree, tau = Math.PI * 2, { group, disc, box, mesh, paint, print, pickable } = kit, white = "#ffffff";
  const colors = ["#f7c51e", "#f58a1f", "#e8402f", "#e8479c", "#9a4fd0", "#3f63d8", "#29a3e8", "#18a99a", "#38ab4b", "#9ccb2e"];
  const hill = group(kit.scene, x, 0, z);
  disc(hill, "#a39a88", 3.12, .5, 0, .2, 0, 2.98, 28);
  disc(hill, "#74bd45", 2.98, .32, 0, .6, 0, 2.62, 28);
  for (let i = 0; i < 16; i++) {
    const a = (i + .35 * (i % 3)) / 16 * tau, stone = i % 2;
    const lump = mesh(hill, new T.DodecahedronGeometry(stone ? .24 : .2, 0), stone ? "#8f8878" : "#3f9440", Math.cos(a) * 2.92, stone ? .42 : .72, Math.sin(a) * 2.92);
    lump.rotation.y = i;
  }
  const base = group(hill, 0, .74, 0);
  base.scale.setScalar(1.7);
  const drum = disc(base, white, 1.56, .42, 0, .21, 0, 1.5, 48);
  disc(base, "#dfe5ec", 1.6, .1, 0, .05, 0, 1.6, 48);
  for (let i = 0; i < 40; i++) box(base, white, .13, .16, .245, Math.cos(i * tau / 40) * 1.43, .48, Math.sin(i * tau / 40) * 1.43).rotation.y = -i * tau / 40;
  const wheel = group(base, 0, .47, 0);
  const face = print(768, 768, ctx => {
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, 768, 768);
    // A cylinder cap maps world +z to the canvas' right and +x to its top.
    ctx.translate(384, 384);
    ctx.rotate(-Math.PI / 2);
    const wedge = (color, r, line) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -Math.PI * .6, -Math.PI * .4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = white;
      ctx.lineWidth = line;
      ctx.stroke();
    };
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 5);
      wedge(colors[i], 378, 6);
      ctx.fillStyle = white;
      ctx.font = "900 112px 'Arial Black', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 12;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1b2a3c";
      ctx.strokeText(String(i + 1), 0, -306);
      ctx.fillText(String(i + 1), 0, -306);
      ctx.restore();
    }
    ctx.fillStyle = white;
    ctx.beginPath();
    ctx.arc(0, 0, 246, 0, tau);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 5);
      wedge(i % 2 ? "#2c4a78" : "#58b7e6", 228, 0.01);
      ctx.restore();
    }
  });
  const rim = mesh(wheel, new T.CylinderGeometry(1.36, 1.36, .06, 48), [paint(white), face, paint(white)], 0, 0, 0);
  // Arms stand between the numbers.
  const arms = group(wheel);
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10;
    box(arms, white, .62, .15, .075, Math.cos(a) * .54, .1, Math.sin(a) * .54, .02).rotation.y = -a;
    disc(arms, white, .028, .16, Math.cos(a) * 1.29, .1, Math.sin(a) * 1.29, .028, 8);
  }
  disc(arms, white, .34, .2, 0, .12, 0, .28, 28);
  mesh(arms, new T.DodecahedronGeometry(.25, 2), white, 0, .22, 0).scale.y = .7;
  kit.fuse(arms);
  const pointer = group(base, 0, .66, -1.5);
  mesh(pointer, new T.CylinderGeometry(0, .15, .46, 3), "#e0242c", 0, 0, .14).rotation.x = Math.PI / 2;
  box(pointer, "#e0242c", .22, .16, .34, 0, 0, -.12, .04);
  box(pointer, white, .3, .5, .16, 0, -.24, -.24, .04);
  // Beside each number: a round chip in the colour of the team whose job makes it lucky, and a square one for a share.
  const chips = Array.from({ length:10 }, (_, i) => {
    const a = i * tau / 10, at = r => [Math.sin(a) * r, .06, -Math.cos(a) * r];
    const job = group(wheel, ...at(.72)), share = group(wheel, ...at(.47));
    disc(job, white, .135, .06, 0, 0, 0, .135, 20);
    disc(share, white, .1, .05, 0, 0, 0, .1, 4);
    return { job, share, jobTop:disc(job, white, .105, .08, 0, .01, 0, .105, 20), shareTop:disc(share, white, .07, .07, 0, .01, 0, .07, 4) };
  });
  wheel.userData.mark = (players, colors) => chips.forEach((chip, i) => {
    for (const [part, top, held] of [[chip.job, chip.jobTop, p => p.lucky === i + 1], [chip.share, chip.shareTop, p => p.shares.includes(i + 1)]]) {
      const team = players.findIndex(held);
      part.visible = team >= 0;
      if (team >= 0) top.material = paint(colors[team]);
    }
  });
  for (const part of [rim, drum]) pickable(part, () => onSpin?.());  kit.fuse(base, [wheel]);
  return wheel;
}

// The open sea under every layer of shallows: roadPlan paints this round the island, so its sheet has no visible edge.
const roadShallows = "#55cddd";
// Shallows and lines of foam round the island, fading into the open sea.
function roadClassicSea(kit) {
  const wide = 84, deep = 64, u = 16, sea = roadLight().sea, rnd = roadRandom(23);
  kit.decal(kit.scene, kit.print(wide * u, deep * u, ctx => {
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, wide * u, deep * u);
    ctx.translate(wide * u / 2, deep * u / 2);
    for (let k = 0; k < 14; k++) {
      const grow = 10 - k * .62;
      ctx.fillStyle = "#6fe0ea14";
      ctx.beginPath();
      ctx.roundRect(-(22 + grow) * u, -(15 + grow) * u, (44 + 2 * grow) * u, (30 + 2 * grow) * u, (.5 + grow) * u);
      ctx.fill();
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 260; i++) {
      const a = rnd() * 6.3, out = 1.12 + rnd() * .62, x = Math.cos(a) * 23 * out, z = Math.sin(a) * 17 * out;
      if (Math.abs(x) < 23 && Math.abs(z) < 16.2) continue;
      const long = .5 + rnd() * 1.3;
      ctx.strokeStyle = "#e6fbff" + (i % 3 ? "3a" : "66");
      ctx.lineWidth = (.05 + rnd() * .06) * u;
      ctx.beginPath();
      ctx.moveTo((x - long) * u, z * u);
      ctx.bezierCurveTo((x - long * .4) * u, (z - .28) * u, (x + long * .3) * u, (z + .24) * u, (x + long) * u, (z - .06) * u);
      ctx.stroke();
    }
  }), wide, deep, 0, -.015, 0);
}

// The same ribbon from above, for the flat board. X and Z turn table places into canvas ones.
function roadClassicFlat(ctx, layout, X, Z, scale, highlight) {
  const { spaces, kinds } = GamesBoardRoad, { legs, tiles, slab } = roadRibbon(layout);
  const outline = (points, half) => {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(X(p.x - p.nx * half), Z(p.z - p.nz * half));
    for (const p of [...points].reverse()) ctx.lineTo(X(p.x + p.nx * half), Z(p.z + p.nz * half));
    ctx.closePath();
  };
  for (const [color, half] of [["#00000030", roadRibbonHalf + .42], [null, roadRibbonHalf + roadKerb], ["#ffffff", roadRibbonHalf + .1]]) for (const { from, to, points } of legs) {
    outline(points, half);
    ctx.fillStyle = color || roadKerbColor(from, to);
    ctx.fill();
  }
  // Signs are drawn last: they lie across the ends of their neighbours.
  for (const sp of [...spaces].sort((a, b) => slab(a.id) - slab(b.id))) {
    const a = layout[sp.id], sign = slab(sp.id), view = (sign ? roadSignSize * 2.02 : roadTileView) * scale;
    ctx.save();
    if (sign) {
      ctx.translate(X(a.x), Z(a.z));
      ctx.rotate(roadTilt(a.angle));
      ctx.beginPath();
      for (const [x, z] of roadSignCorners(roadSignSize * scale, sp.kind === "home")) ctx.lineTo(x, z);
      ctx.closePath();
    } else outline(tiles[sp.id], roadRibbonHalf);
    ctx.lineWidth = scale * (sp.id === highlight ? .3 : sign ? .24 : .09);
    ctx.lineJoin = "round";
    ctx.strokeStyle = sp.id === highlight ? "#ff9d00" : "#ffffff";
    ctx.stroke();
    ctx.fillStyle = kinds[sp.kind].color;
    ctx.fill();
    ctx.clip();
    if (!sign) {
      ctx.translate(X(a.x), Z(a.z));
      ctx.rotate(roadTilt(a.angle));
    }
    ctx.translate(-view / 2, -view / 2);
    roadClassicFace(ctx, sp, view);
    ctx.restore();
  }
}
