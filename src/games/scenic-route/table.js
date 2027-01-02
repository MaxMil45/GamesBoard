// Painted space faces and the WebGL2 tabletop for The Road of Life. world.js holds the scenery.
// The flat fallback reuses the same faces and positions, so both views agree.
function roadGlyph(ctx, kind, cx, cy, r, ink) {
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = (str, size, dy = 0) => {
    ctx.font = "bold " + Math.round(size) + "px Arial";
    ctx.fillText(str, cx, cy + dy);
  };
  const heart = (x, y, s) => {
    ctx.beginPath();
    ctx.moveTo(x, y + s * .9);
    ctx.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .75, y - s * 1.1, x, y - s * .35);
    ctx.bezierCurveTo(x + s * .75, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9);
    ctx.fill();
  };
  const roof = () => {
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx + r * .7, cy);
    ctx.lineTo(cx + r * .7, cy + r * .85);
    ctx.lineTo(cx - r * .7, cy + r * .85);
    ctx.lineTo(cx - r * .7, cy);
    ctx.closePath();
    ctx.fill();
  };
  const line = (...p) => {
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.stroke();
  };
  ctx.lineWidth = r * .24;
  switch (kind) {
    case "payday": text("£", r * 2.1, 3); break;
    case "action": text("?", r * 2.1, 3); break;
    case "tax": text("%", r * 1.9, 3); break;
    case "risky": text("!", r * 2.3, 3); break;
    case "moment":
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5 - Math.PI / 2, far = i % 2 ? r * .5 : r * 1.15;
        ctx.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far);
      }
      ctx.fill();
      break;
    case "baby": heart(cx, cy, r * .72); break;
    case "twins": heart(cx - r * .5, cy, r * .5); heart(cx + r * .5, cy, r * .5); break;
    case "house": case "home": roof(); break;
    case "lawsuit":
      line(cx, cy - r * .8, cx, cy + r * .8);
      line(cx - r * .8, cy - r * .5, cx + r * .8, cy - r * .5);
      line(cx - r * .45, cy + r * .8, cx + r * .45, cy + r * .8);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + s * r * .6, cy + r * .05, r * .34, 0, Math.PI);
        ctx.fill();
      }
      break;
    case "study":
      // A moon and a star: an evening at home, or an evening class.
      ctx.beginPath();
      ctx.arc(cx - r * .1, cy, r * .95, .5, Math.PI * 2 - .9);
      ctx.arc(cx + r * .28, cy - r * .12, r * .72, Math.PI * 2 - 1.05, .75, true);
      ctx.fill();
      heart(cx + r * .62, cy + r * .02, r * .36);
      break;
    case "trade":
      for (const s of [-1, 1]) {
        line(cx - s * r * .85, cy + s * r * .38, cx + s * r * .85, cy + s * r * .38);
        ctx.beginPath();
        ctx.moveTo(cx + s * r * 1.1, cy + s * r * .38);
        ctx.lineTo(cx + s * r * .55, cy + s * r * .38 - r * .38);
        ctx.lineTo(cx + s * r * .55, cy + s * r * .38 + r * .38);
        ctx.fill();
      }
      break;
    case "grad":
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * .75);
      ctx.lineTo(cx + r * 1.05, cy - r * .1);
      ctx.lineTo(cx, cy + r * .55);
      ctx.lineTo(cx - r * 1.05, cy - r * .1);
      ctx.fill();
      ctx.fillRect(cx - r * .55, cy + r * .1, r * 1.1, r * .65);
      break;
    case "marriage":
      ctx.lineWidth = r * .26;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + s * r * .42, cy + r * .1, r * .55, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    case "fork":
      ctx.lineWidth = r * .3;
      line(cx, cy + r * .95, cx, cy - r * .05, cx - r * .75, cy - r * .85);
      line(cx, cy - r * .05, cx + r * .75, cy - r * .85);
      break;
    case "start":
      ctx.fillRect(cx - r * .6, cy - r * .9, r * .2, r * 1.8);
      ctx.beginPath();
      ctx.moveTo(cx - r * .4, cy - r * .85);
      ctx.lineTo(cx + r * .9, cy - r * .35);
      ctx.lineTo(cx - r * .4, cy + r * .15);
      ctx.fill();
      break;
    case "retire":
      ctx.beginPath();
      ctx.arc(cx, cy, r * .42, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        line(cx + Math.cos(a) * r * .65, cy + Math.sin(a) * r * .65, cx + Math.cos(a) * r * 1.0, cy + Math.sin(a) * r * 1.0);
      }
      break;
  }
}

// Tiles follow the road but never turn more than 45°, so their pictures and names stay readable.
const roadTilt = angle => angle - Math.round(angle / (Math.PI / 2)) * Math.PI / 2;
const roadEmoji = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

// One space: its own picture and name on its place's colour, with the kind of space in the corner.
function roadFace(ctx, space, size) {
  if (roadIsDay()) return roadClassicFace(ctx, space, size);
  const { kinds, places } = GamesBoardRoad, kind = kinds[space.kind];
  const color = space.kind === "action" ? places[space.lane].color : kind.color;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  // A dark enamel badge lit from behind the picture by its own colour.
  ctx.fillStyle = "#0c1020c4";
  ctx.fillRect(0, 0, size, size);
  const shine = ctx.createRadialGradient(size * .5, size * .4, 0, size * .5, size * .4, size * .56);
  shine.addColorStop(0, color);
  shine.addColorStop(1, color + "00");
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, size, size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = Math.round(size * .42) + "px " + roadEmoji;
  ctx.fillText(space.icon, size * .5, size * .42);
  // Name strip: one line, or two when the name is long.
  const words = space.name.split(" "), strip = size * .35;
  ctx.fillStyle = "#0a0d18";
  ctx.fillRect(0, size - strip, size, strip);
  ctx.fillStyle = "#ffffff";
  const fits = (text, px) => (ctx.font = "800 " + px + "px Arial, sans-serif", ctx.measureText(text).width < size * .92);
  let px = size * .165;
  while (px > size * .125 && !fits(space.name, px)) px -= 1;
  if (fits(space.name, px) || words.length < 2) {
    while (!fits(space.name, px)) px -= 1;
    ctx.fillText(space.name, size / 2, size - strip * .55);
  } else {
    const lines = [words.slice(0, -1).join(" "), words.at(-1)];
    px = size * .14;
    while (!lines.every(line => fits(line, px))) px -= 1;
    ctx.fillText(lines[0], size / 2, size - strip * .77);
    ctx.fillText(lines[1], size / 2, size - strip * .37);
  }
  if (!["start","home"].includes(space.kind)) {
    ctx.beginPath();
    ctx.arc(size * .16, size * .16, size * .125, 0, 7);
    ctx.fillStyle = kind.stop ? "#d5202b" : space.kind === "action" ? "#f58c3a" : "#ffffff";
    ctx.fill();
    roadGlyph(ctx, space.kind, size * .16, size * .16, size * .062, kind.stop || space.kind === "action" ? "#ffffff" : "#1a2230");
  }
  ctx.strokeStyle = kind.stop ? "#ff3b45" : color;
  ctx.lineWidth = size * (kind.stop ? .06 : .045);
  ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, size - ctx.lineWidth, size - ctx.lineWidth);
  ctx.restore();
}

// Every space's face is one cell of a single sheet, so all spaces share one texture. The same sizes as the table's
// own print(), so that a sheet painted ahead of time can be copied over dot for dot.
const roadSheet = () => {
  const low = document.body.classList.contains("low-power") || localStorage.getItem("gamesboard:quality") === "Low";
  const cols = 12, rows = Math.ceil(GamesBoardRoad.spaces.length / cols), cell = low ? 100 : 200;
  const share = GamesBoardQuality.tv() ? .75 : 1;
  return { cols, rows, cell, share, width:cols * cell, height:rows * cell };
};
function roadFaceAt(ctx, i, { cols, cell }) {
  ctx.save();
  ctx.translate(i % cols * cell, Math.floor(i / cols) * cell);
  roadFace(ctx, GamesBoardRoad.spaces[i], cell);
  ctx.restore();
}

// The faces are the slowest thing on the table to paint: a weak TV takes several frames over every new colour emoji.
// So they are started while the players are still on the setup page, one at a time to leave the remote its turn,
// and the table takes over however many are done.
let roadAhead = null;
function roadPaintAhead() {
  if (roadAhead?.road === GamesBoardRoad || GamesBoardQuality.flat()) return;
  // The other edition was chosen: its spaces look different, so start again.
  if (roadAhead) roadAhead.canvas.width = roadAhead.canvas.height = 1;
  const sheet = roadSheet(), canvas = document.createElement("canvas");
  canvas.width = Math.round(sheet.width * sheet.share);
  canvas.height = Math.round(sheet.height * sheet.share);
  const pen = canvas.getContext("2d");
  if (sheet.share !== 1) pen.scale(sheet.share, sheet.share);
  const mine = roadAhead = { canvas, sheet, done:0, road:GamesBoardRoad };
  (function step() {
    if (roadAhead !== mine) return;
    // Left without starting: give the memory back.
    if (!document.querySelector('.setup[data-game="3"]')) {
      canvas.width = canvas.height = 1;
      roadAhead = null;
      return;
    }
    if (mine.done < GamesBoardRoad.spaces.length) roadFaceAt(pen, mine.done++, sheet);
    setTimeout(step, mine.done < GamesBoardRoad.spaces.length ? 20 : 500);
  })();
}
// Whatever was painted ahead, if it still fits the graphics setting. It is handed over once.
function roadTakeFaces(sheet) {
  const ahead = roadAhead;
  roadAhead = null;
  return ahead && ahead.road === GamesBoardRoad && ahead.sheet.cell === sheet.cell && ahead.sheet.share === sheet.share ? ahead : null;
}

// The wheel sits on an island in the lake. onEvent tells the screen what the car is passing.
function roadTable(colors, onPick, onLost, onSpin) {
  const R = GamesBoardRoad, { spaces } = R, plan = R.layout(), land = roadLand(plan), layout = plan.map((p, i) => ({ ...p, y:land.rise[i], slope:land.slope[i] })), T = TableThree, { x:halfX, z:halfZ } = roadWorldSize;
  const CLOSE = 3.45;
  const kit = GamesBoardTable.createScene(onLost, { width:69, height:28, yaw:0, elevation:.92, zoom:1.03, bounds:22.5, margin:.19, maxZoom:6, big:{ width:60, height:24.4, margin:.16 }, ...roadLight() });
  if (!kit) return null;
  try {
    return build();
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build() {
    const { scene, box, disc, group, decal, print, animate, pickable, mesh, paint, invalidate } = kit;
    const tau = Math.PI * 2;
    const low = document.body.classList.contains("low-power") ||
      (typeof localStorage !== "undefined" && localStorage.getItem("gamesboard:quality") === "Low");
    const texScale = low ? .5 : 1;
    decal(scene, paint(roadLight().sea), 240, 240, 0, -.03, 0);
    if (roadIsDay()) roadClassicSea(kit);
    const map = print(Math.round(halfX * 2 * roadWorldSize.scale * texScale), Math.round(halfZ * 2 * roadWorldSize.scale * texScale), ctx => {
      if (texScale !== 1) ctx.scale(texScale, texScale);
      roadPlan(ctx, layout, false);
    }, { tv:.6 });
    // The land: the painted map laid over hills and valleys. Steep banks show bare rock.
    map.vertexColors = true;
    kit.later(function* () {
      const across = kit.tv ? 104 : 138, down = kit.tv ? 72 : 96, shape = new T.PlaneGeometry(halfX * 2, halfZ * 2, across, down), at = shape.attributes.position;
      const shade = at.clone();
      for (let i = 0; i < at.count; i++) {
        at.setZ(i, land.ground(at.getX(i), -at.getY(i)));
        if (i % 700 === 699) yield;
      }
      shape.computeVertexNormals();
      const up = shape.attributes.normal;
      for (let i = 0; i < at.count; i++) {
        const rock = Math.max(0, Math.min(1, (.86 - up.getZ(i)) * 3.2));
        shade.setXYZ(i, 1 - rock * .32, 1 - rock * .5, 1 - rock * .52);
      }
      shape.setAttribute("color", shade);
      const hills = mesh(scene, shape, map, 0, 0, 0);
      hills.rotation.x = -Math.PI / 2;
      hills.castShadow = false;
    });
    const world = roadWorld(kit, layout, land);

    const faces = roadSheet(), { cols:COLS, rows:ROWS } = faces, ahead = roadTakeFaces(faces);
    const sheet = print(faces.width, faces.height, function* (ctx) {
      if (ahead) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(ahead.canvas, 0, 0);
        ctx.restore();
        ahead.canvas.width = ahead.canvas.height = 1;
      }
      for (let i = ahead?.done || 0; i < spaces.length; i++) {
        roadFaceAt(ctx, i, faces);
        yield;
      }
    }, { tv:faces.share });
    const track = group(scene), day = roadIsDay();
    const cellAt = (i, u, v) => [(i % COLS + u) / COLS, 1 - (Math.floor(i / COLS) + 1 - v) / ROWS];
    const outline = day ? roadClassicTrack(kit, track, layout, land, world.lean, sheet, cellAt, onPick) : null;
    if (!day) spaces.forEach((sp, i) => {
      const a = layout[i], spot = group(track, a.x, a.y, a.z);
      spot.quaternion.copy(world.lean(i));
      const face = decal(spot, sheet, 1.22, 1.22, 0, .245, 0), uv = face.geometry.attributes.uv;
      face.rotation.z = -roadTilt(a.angle);
      for (let k = 0; k < uv.count; k++)
        uv.setXY(k, ...cellAt(i, .01 + uv.getX(k) * .98, .01 + uv.getY(k) * .98));
      pickable(face, () => onPick(i));
    });
    if (!day) kit.fuse(track);
    const marker = group(scene), glow = box(marker, "#ffb000", 1.52, .1, 1.52, 0, .16, 0, .04);

    // The wheel. Numbers 1–10 are painted clockwise from the top; the pointer sits at the top.
    const wheelX = .8, wheelZ = -2.2;
    const wheel = day ? roadClassicWheel(kit, wheelX, wheelZ, onSpin) : dialWheel();
    function dialWheel() {
      const wheelColors = ["#e4572e", "#f2c230", "#4cb86a", "#3b6fd6", "#8a4fd0", "#1fb5b0", "#ff6fa8", "#f58c3a", "#69c7ff", "#c4282d"];
      const base = group(scene, wheelX, .02, wheelZ);
      base.scale.setScalar(1.7);
      disc(base, "#141824", 1.55, .22, 0, .11, 0, 1.6, 40);
      disc(base, "#c9a56a", 1.42, .06, 0, .25, 0, 1.42, 40);
      const wheel = group(base, 0, .3, 0);
      const wheelFace = print(768, 768, ctx => {
        ctx.fillStyle = "#fff3cf";
        ctx.fillRect(0, 0, 768, 768);
        // A cylinder cap maps world +z to the canvas' right and +x to its top.
        ctx.translate(384, 384);
        ctx.rotate(-Math.PI / 2);
        for (let i = 0; i < 10; i++) {
          ctx.save();
          ctx.rotate(i * Math.PI / 5);
          ctx.fillStyle = wheelColors[i];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 369, -Math.PI / 2 - Math.PI / 10, -Math.PI / 2 + Math.PI / 10);
          ctx.fill();
          ctx.strokeStyle = "#fff3cf";
          ctx.lineWidth = 7;
          ctx.stroke();
          ctx.fillStyle = i === 1 || i === 8 ? "#1b1308" : "#ffffff";
          ctx.font = "bold 126px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(i + 1), 0, -279);
          ctx.restore();
        }
        ctx.fillStyle = "#fff3cf";
        ctx.beginPath();
        ctx.arc(0, 0, 78, 0, tau);
        ctx.fill();
      });
      const rim = mesh(wheel, new T.CylinderGeometry(1.3, 1.3, .1, 48), [paint("#fff3cf"), wheelFace, paint("#fff3cf")], 0, 0, 0);
      disc(wheel, "#c9a56a", .2, .16, 0, .1, 0, .17, 20);
      for (let i = 0; i < 20; i++) disc(base, i % 2 ? "#ffe59a" : "#ff6fa8", .045, .08, Math.cos(i * tau / 20) * 1.5, .25, Math.sin(i * tau / 20) * 1.5, .045, 8);
      const pointer = group(base, 0, .46, -1.5);
      const tip = mesh(pointer, new T.CylinderGeometry(0, .17, .5, 3), "#d52b2b", 0, 0, .12);
      tip.rotation.x = Math.PI / 2;
      box(pointer, "#d52b2b", .2, .12, .4, 0, 0, -.18, .03);
      pickable(rim, () => onSpin?.());
      pickable(base.children[0], () => onSpin?.());
      kit.fuse(base, [wheel]);
      return wheel;
    }
    let wheelAngle = 0, wheelShown = false, lastSpin = null;
    function spinWheel(n, duration) {
      const target = ((n - 1) * Math.PI / 5), start = wheelAngle;
      const delta = ((target - start) % tau + tau) % tau + tau * 3;
      wheelAngle = start + delta;
      animate(wheel, duration, t => {
        wheel.rotation.y = start + delta * (1 - (1 - t) ** 3);
      });
    }

    // Cars with peg seats: driver, spouse and children. Share one peg head geometry across all cars.
    const pegColors = ["#ffffff", "#ffd45c", "#5ab6ff", "#ff88c0"];
    const pegHeadGeo = new T.DodecahedronGeometry(.045, 1);
    const cars = colors.map((color, index) => {
      const piece = group(scene, 0, .2, 0), body = group(piece, 0, .05, 0);
      const ring = disc(piece, "#ffc23d", .38, .03, 0, .01, 0, .38, 28);
      box(body, color, .52, .1, .26, 0, .09, 0, .035);
      box(body, color, .15, .06, .25, -.17, .16, 0, .025);
      box(body, "#102635", .3, .03, .2, .02, .145, 0, .01);
      box(body, "#d5f1ff", .02, .1, .22, .15, .19, 0, .008).rotation.z = .35;
      for (const z of [-.08, .08]) {
        box(body, "#ffe9a8", .03, .04, .06, .255, .1, z, .01);
        box(body, "#ff4a4a", .02, .03, .05, -.26, .11, z, .008);
      }
      for (const x of [-.15, .16]) for (const z of [-.135, .135]) {
        disc(body, "#17202b", .07, .05, x, .06, z, .07, 14).rotation.x = Math.PI / 2;
        disc(body, "#dfe6ee", .035, .055, x, .06, z, .035, 10).rotation.x = Math.PI / 2;
      }
      const seats = [];
      for (let row = 0; row < 4; row++) for (const col of [-1, 1]) {
        const peg = group(body, .1 - row * .075, .17, col * .06);
        disc(peg, "#ffffff", .028, .1, 0, .06, 0, .028, 8);
        const head = mesh(peg, pegHeadGeo, "#ffffff", 0, .135, 0);
        seats.push({ peg, head });
      }
      kit.fuse(body, seats.map(seat => seat.peg));
      return { piece, ring, seats, index };
    });
    function seatPegs(car, player) {
      car.player = player;
      const list = ["#ffffff"];
      if (player.spouse) list.push(pegColors[1]);
      for (let i = 0; i < player.kids; i++) list.push(pegColors[2 + i % 2]);
      car.seats.forEach(({ peg, head }, i) => {
        peg.visible = i < list.length;
        if (!peg.visible) return;
        head.material = peg.children[0].material = paint(list[i]);
      });
    }

    // A new child floats down to the car in a basket under three balloons. There are two, for twins.
    const baskets = [0, 1].map(n => {
      const all = group(scene), ball = new T.DodecahedronGeometry(.2, 2);
      for (const [k, color] of [n ? "#ff88c0" : "#5ab6ff", "#ffd45c", "#ffffff"].entries()) {
        const x = (k - 1) * .24, y = 1.05 + (k % 2) * .16;
        mesh(all, ball, color, x, y, k % 2 ? -.08 : .08).scale.y = 1.2;
        const string = disc(all, "#fff3cf", .008, .62, x / 2, y - .5, 0, .008, 5);
        string.rotation.z = -x * .8;
      }
      disc(all, "#b9824a", .2, .2, 0, .3, 0, .15, 16);
      disc(all, "#fff6e0", .215, .05, 0, .41, 0, .215, 16);
      mesh(all, new T.DodecahedronGeometry(.11, 2), "#f6cfa8", 0, .47, 0);
      disc(all, n ? "#ff88c0" : "#5ab6ff", .07, .05, 0, .57, 0, .1, 12);
      all.visible = false;
      return all;
    });

    let focus = layout[0], close = true;
    // Aims at the point of the table behind which a raised space appears.
    const inside = p => ({ x:p.x, z:Math.max(-11, Math.min(10.5, p.z)) - (p.y || 0) * .7 });
    const look = (point, zoom = CLOSE) => kit.view(point && inside(point), zoom);
    function preset(zoom) {
      close = zoom;
      look(close ? focus : null);
    }
    function carPoint(spaceId, team, positions) {
      const a = layout[spaceId], mates = positions.map((pos, i) => pos === spaceId ? i : -1).filter(i => i >= 0);
      const n = mates.indexOf(team), count = mates.length;
      const normal = [-Math.sin(a.angle), Math.cos(a.angle)], tangent = [Math.cos(a.angle), Math.sin(a.angle)];
      const side = count > 1 ? (n % 2 - .5) * .72 : 0, along = count > 2 ? (Math.floor(n / 2) - .5) * .7 : 0;
      return { x:a.x + normal[0] * side + tangent[0] * along, z:a.z + normal[1] * side + tangent[1] * along, y:a.y + a.slope * along, pitch:Math.atan(a.slope), angle:a.angle, scale:count > 2 ? .66 : count > 1 ? .8 : 1 };
    }
    let placed = false;
    function update({ players, current:active, highlight, spin }) {
      const positions = players.map(p => p.pos), chosen = layout[highlight];
      wheel.userData.mark?.(players, colors);      marker.visible = !!chosen;
      if (chosen) {
        // The ribbon's light has the shape of its space, and a stretch of road is already in its place.
        const lit = outline?.(highlight), loose = !lit || lit.sign;
        if (lit) {
          if (glow.userData.own) glow.geometry.dispose();
          glow.userData.own = true;
          glow.geometry = lit.shape;
          glow.position.y = lit.sign ? .16 : 0;
        }
        marker.position.set(...loose ? [chosen.x, chosen.y, chosen.z] : [0, 0, 0]);
        marker.quaternion.identity();
        if (loose) marker.quaternion.copy(world.lean(highlight));
        glow.rotation.y = loose ? -roadTilt(chosen.angle) : 0;
      }
      cars.forEach((car, i) => {
        const p = players[i], pt = carPoint(p.pos, i, positions);
        car.piece.position.set(pt.x, pt.y + .24, pt.z);
        car.piece.rotation.set(0, -pt.angle, pt.pitch);
        car.piece.scale.setScalar(pt.scale * (i === active ? 2.1 : 1.8));
        car.ring.visible = i === active;
        seatPegs(car, p);
      });
      const next = layout[players[active].pos], moved = next !== focus;
      focus = next;
      if (!wheelShown || spin !== lastSpin) {
        wheelShown = true;
        lastSpin = spin;
        spinWheel(spin, 0);
      }
      if (close && (moved || !placed)) look(focus);
      placed = true;
      invalidate();
    }

    // One clock drives spin, hops, cards and moments so frames cannot overtake each other.
    // `pace` shortens the spin, drive and moments, never the time to read a card.
    // onEvent hears { spin }, { hop }, { deck, id }, { moment } and { clear } as each one happens.
    const moments = ["marriage", "grad"];
    function play(events, active, done, onEvent = () => {}, pace = 1) {
      const { piece } = cars[active], path = [];
      let time = 0, from = { x:piece.position.x, y:piece.position.y - .24, z:piece.position.z };
      const say = (event, start) => path.push({ start, run:() => onEvent(event) });
      for (const event of events) {
        if (event.spin) {
          path.push({ start:time, run:() => {
            look({ x:wheelX, z:wheelZ, y:day ? 1.5 : 0 }, day ? 4 : 4.6);
            spinWheel(event.spin, 1500 * pace);
          } });
          say({ spin:event.spin }, time + 1450 * pace);
          time += 2100 * pace;
        } else if (event.lucky !== undefined || event.wager !== undefined || event.sold) {
          // Classic: somebody's lucky number, a bet, or a house sold on the wheel.
          say(event, time);
          time += 1900;
          say({ clear:true }, time);
        } else if (event.kids) {
          // Down float the balloons, and a new peg pops up in the car for each child.
          const car = cars[active], first = 1 + (car.player.spouse ? 1 : 0) + car.player.kids, at = from, fall = 1700;
          const after = { ...car.player, kids:car.player.kids + event.kids };
          say({ clear:true }, time);
          path.push({ start:time, run:() => look(at, CLOSE * 1.35) });
          baskets.slice(0, event.kids).forEach((basket, n) => {
            const begins = time + n * 450, side = event.kids > 1 ? (n - .5) * .9 : 0;
            path.push({ start:begins, duration:fall, tick:t => {
              const k = 1 - (1 - t) ** 2;
              basket.visible = t < 1;
              basket.position.set(at.x + side * (1 - k) + Math.sin(t * 9) * .16 * (1 - t), at.y + .25 + 4.2 * (1 - k), at.z);
              basket.rotation.z = Math.sin(t * 9) * .14 * (1 - t);
              basket.scale.setScalar(1.5 - .6 * k);
            } });
            const seat = car.seats[first + n];
            path.push({ start:begins + fall, duration:520, tick:t => {
              if (!seat.peg.visible) seatPegs(car, { ...after, kids:after.kids - event.kids + n + 1 });
              seat.peg.scale.setScalar(t < 1 ? 1 + 1.6 * Math.sin(Math.PI * t) * (1 - t) : 1);
              piece.position.y = at.y + .24 + .22 * Math.abs(Math.sin(Math.PI * 2 * t)) * (1 - t);
            } });
          });
          time += fall + (event.kids - 1) * 450 - 200;
          say(event, time);
          time += 2300;
          say({ clear:true }, time);
        } else if (event.promoted !== undefined || event.studied) {
          say(event, time);
          time += 2400;
          say({ clear:true }, time);
        } else if (event.game) {
          say(event, time);
          time += 4200;
          say({ clear:true }, time);
        } else if (event.deck) {
          say(event, time);
          time += 2600;
          say({ clear:true }, time);
        } else if (event.hop !== undefined) {
          const to = layout[event.hop], origin = from, turn = -Math.atan2(to.z - origin.z, to.x - origin.x);
          const pitch = Math.atan2(to.y - origin.y, Math.hypot(to.x - origin.x, to.z - origin.z));
          say({ hop:event.hop }, time);
          path.push({ start:time, duration:230 * pace, tick:(t, gap) => {
            piece.position.set(origin.x + (to.x - origin.x) * t, origin.y + (to.y - origin.y) * t + .24 + .5 * Math.sin(Math.PI * t), origin.z + (to.z - origin.z) * t);
            piece.rotation.set(0, turn, pitch);
            kit.track(inside({ x:piece.position.x, y:origin.y + (to.y - origin.y) * t, z:piece.position.z }), CLOSE, 1 - Math.exp(-gap / 160));
          } });
          from = { x:to.x, y:to.y, z:to.z };
          time += 230 * pace;
          if (event === events.findLast(e => e.hop !== undefined) && moments.includes(spaces[event.hop].kind)) {
            say({ moment:event.hop }, time);
            time += 1900 * pace;
            say({ clear:true }, time);
          }
        }
      }
      const fired = new Set();
      let before = 0;
      animate(piece, Math.max(1, time), t => {
        const now = t * time, gap = now - before;
        before = now;
        world.run(now);
        path.forEach((part, i) => {
          if (now < part.start || fired.has(i)) return;
          part.run?.();
          part.tick?.(Math.min(1, (now - part.start) / part.duration), gap);
          if (!part.tick || now >= part.start + part.duration) fired.add(i);
        });
        if (t === 1) {
          // Settle back to the viewer's chosen framing: overview, or close up on where the car stopped.
          focus = from;
          look(close ? from : null);
          done();
        }
      });
    }
    if (localStorage.getItem("gamesboard:debug") === "1") globalThis.__roadTable = { kit, world, layout };
    return { canvas:kit.canvas, dispose:kit.dispose, preset, update, play, layout };
  }
}

// Flat fallback with the same faces and positions.
function roadFlat(g, colors, inspect, highlight) {
  const R = GamesBoardRoad, layout = R.layout(), canvas = document.createElement("canvas");
  const { x:halfX, z:halfZ, scale } = roadWorldSize;
  canvas.width = halfX * 2 * scale;
  canvas.height = halfZ * 2 * scale;
  canvas.setAttribute("aria-label", "The Road of Life flat board. Select a space to inspect.");
  const ctx = canvas.getContext("2d");
  roadPlan(ctx, layout);
  const X = x => (x + halfX) * scale, Z = z => (z + halfZ) * scale, size = 1.24 * scale;
  if (roadIsDay()) roadClassicFlat(ctx, layout, X, Z, scale, highlight);
  else R.spaces.forEach(sp => {
    const a = layout[sp.id];
    ctx.save();
    ctx.translate(X(a.x), Z(a.z));
    ctx.rotate(roadTilt(a.angle));
    ctx.translate(-size / 2, -size / 2);
    roadFace(ctx, sp, size);
    if (sp.id === highlight) {
      ctx.strokeStyle = "#ffb000";
      ctx.lineWidth = 9;
      ctx.strokeRect(-6, -6, size + 12, size + 12);
    }
    ctx.restore();
  });
  g.players.forEach((p, i) => {
    const mates = g.players.map((q, j) => q.pos === p.pos ? j : -1).filter(j => j >= 0), a = layout[p.pos];
    const off = (mates.indexOf(i) - (mates.length - 1) / 2) * 40;
    ctx.beginPath();
    ctx.arc(X(a.x) - Math.sin(a.angle) * off, Z(a.z) + Math.cos(a.angle) * off, 28, 0, Math.PI * 2);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = i === g.current ? "#ffdf80" : "#102433";
    ctx.stroke();
  });
  canvas.onclick = e => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * halfX * 2 - halfX;
    const z = (e.clientY - rect.top) / rect.height * halfZ * 2 - halfZ;
    let best = -1, near = .9;
    layout.forEach((a, i) => {
      const d = Math.hypot(a.x - x, a.z - z);
      if (d < near) {
        near = d;
        best = i;
      }
    });
    if (best >= 0) inspect(best);
  };
  return canvas;
}
