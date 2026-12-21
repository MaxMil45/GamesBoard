// Painted space faces, the terrain plan and the WebGL2 tabletop for The Road of Life.
// The flat fallback reuses the same faces and positions, so both views agree.
const roadInk = { payday:"#4a3200", action:"#3b1d05", baby:"#0d3a57", twins:"#5a1241", fork:"#40382a" };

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
    case "risky": text("!", r * 2.3, 3); break;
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
function roadFace(ctx, kind, size) {
  const { kinds } = GamesBoardRoad, color = kinds[kind].color;
  const ink = roadInk[kind] || "#ffffff";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#ffffff80";
  ctx.lineWidth = size * .05;
  ctx.strokeRect(size * .07, size * .07, size * .86, size * .86);
  if (kinds[kind].stop) {
    ctx.strokeStyle = "#1b1308";
    ctx.lineWidth = size * .06;
    ctx.strokeRect(size * .015, size * .015, size * .97, size * .97);
  }
  roadGlyph(ctx, kind, size / 2, size / 2, size * .26, ink);
}

// Terrain plan, 100 pixels to a unit, covering x ±8.2 and z ±4.75.
const roadPlanSize = { w:1640, h:950, x:8.2, z:4.75 };
function roadPlan(ctx, layout) {
  const { kinds, spaces, lanes } = GamesBoardRoad, { w, h, x:ox, z:oz } = roadPlanSize;
  const X = x => (x + ox) * 100, Z = z => (z + oz) * 100;
  let seed = 11;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
  const sky = ctx.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, w * .62);
  sky.addColorStop(0, "#8fcf6a");
  sky.addColorStop(.7, "#6dba58");
  sky.addColorStop(1, "#4a9a4e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = i % 3 ? "#b9e58a30" : "#2f7b3a30";
    ctx.beginPath();
    ctx.ellipse(rnd() * w, rnd() * h, 14 + rnd() * 46, 6 + rnd() * 18, rnd() * 3, 0, 7);
    ctx.fill();
  }
  // Lake in the middle of the board.
  ctx.fillStyle = "#3f95b5";
  ctx.strokeStyle = "#e9f6c0";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(X(5.0), Z(-0.95), 125, 70, -.15, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#a4dcec";
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(X(4.8 + i * .12), Z(-0.95 + i * .05), 70 - i * 9, 36 - i * 5, -.15, 0, Math.PI);
    ctx.stroke();
  }
  // Verge and packed-earth road under the raised slabs.
  const links = [];
  spaces.forEach(sp => sp.next.forEach(n => links.push([sp.id, n])));
  for (const [width, color] of [[104, "#b7d77b"], [86, "#7a5a3a"]]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineCap = ctx.lineJoin = "round";
    for (const [a, b] of links) {
      ctx.beginPath();
      ctx.moveTo(X(layout[a].x), Z(layout[a].z));
      ctx.lineTo(X(layout[b].x), Z(layout[b].z));
      ctx.stroke();
    }
  }
  const label = (str, x, z, size = 44, color = "#fff7d6", angle = 0) => {
    ctx.save();
    ctx.translate(X(x), Z(z));
    ctx.rotate(angle);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + size + "px Georgia, serif";
    ctx.lineJoin = "round";
    ctx.lineWidth = size * .22;
    ctx.strokeStyle = "#173a22";
    ctx.strokeText(str, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(str, 0, 0);
    ctx.restore();
  };
  label("COLLEGE", -6.55, -3.0, 24);
  label("CAREER ROAD", -5.5, -4.55, 30);
  label("RISKY ROAD", 4.35, 0.75, 40, "#ffb4a8");
  label("FAMILY ROAD", 3.9, 4.5, 40, "#c9ecff");
  label("MEADOW", -4.4, -0.5, 28, "#d9f7cf");
}

function roadTable(colors, onPick, onLost, onSpin) {
  const R = GamesBoardRoad, { spaces, kinds } = R, layout = R.layout(), T = TableThree;
  const kit = GamesBoardTable.createScene(onLost, { width:27.4, height:12.5, yaw:0, elevation:1.0, zoom:1 });
  if (!kit) return null;
  try {
    return build();
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build() {
    const { scene, box, disc, group, decal, print, animate, pickable, view, mesh, paint, invalidate } = kit;
    const tau = Math.PI * 2;
    // Table cloth and the wooden board.
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#2c4a67";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60000; i++) {
        ctx.fillStyle = i % 2 ? "#a6c2e214" : "#00102a60";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = T.RepeatWrapping;
    cloth.map.repeat.set(24, 24);
    decal(scene, cloth, 90, 90, 0, -.52, 0);
    box(scene, "#46251d", 17.4, .4, 10.6, 0, -.32, 0, .14);
    box(scene, "#db9a43", 17.35, .07, 10.55, 0, -.22, 0, .03);
    box(scene, "#86401f", 17.3, .2, 10.5, 0, -.1, 0, .09);
    box(scene, "#4a9a4e", 16.4, .04, 9.5, 0, 0, 0, .02);
    decal(scene, print(1640, 950, ctx => roadPlan(ctx, layout)), 16.4, 9.5, 0, .025, 0);
    // Raised road: a slab between neighbouring spaces and a round pad under each.
    const road = group(scene, 0, 0, 0), slab = "#c9a36a", edge = "#8d6a41";
    for (const sp of spaces) {
      const a = layout[sp.id];
      disc(road, edge, .33, .08, a.x, .06, a.z, .33, 20);
      for (const n of sp.next) {
        const b = layout[n], len = Math.hypot(b.x - a.x, b.z - a.z);
        const piece = group(road, (a.x + b.x) / 2, .06, (a.z + b.z) / 2);
        piece.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        box(piece, edge, len, .08, .66, 0, 0, 0, .02);
        box(piece, slab, len, .09, .54, 0, .005, 0, .02);
      }
    }
    // Colour-coded space tiles.
    const faces = {};
    const faceFor = kind => faces[kind] ||= print(128, 128, ctx => roadFace(ctx, kind, 128));
    const tiles = spaces.map(sp => {
      const a = layout[sp.id], stop = kinds[sp.kind].stop, size = stop ? .6 : .46;
      const root = group(scene, a.x, .1, a.z);
      root.rotation.y = -a.angle;
      const base = box(root, stop ? "#2b1d0f" : "#5b4126", size + .05, .06, size + .05, 0, 0, 0, .02);
      const top = decal(root, faceFor(sp.kind), size, size, 0, .033, 0);
      pickable(base, () => onPick(sp.id));
      pickable(top, () => onPick(sp.id));
      return { root, base };
    });
    // Signposts, homes and scenery are placed clear of the road.
    const firstOf = lane => R.laneStart[lane];
    function sign(x, z, turn, color) {
      const post = group(scene, x, .02, z);
      post.rotation.y = turn;
      disc(post, "#6b4a2b", .04, .75, 0, .38, 0);
      box(post, color, .62, .2, .05, 0, .72, 0, .015);
      box(post, "#fff7d6", .5, .09, .06, 0, .72, 0);
    }
    const f = layout[firstOf("road3") + 7], s0 = layout[0];
    sign(f.x + .55, f.z - .15, .6, "#ffb347");
    sign(s0.x - .5, s0.z + .5, -.5, "#5aa7ff");
    const dest = [layout[firstOf("meadow")], layout[firstOf("summit")]];
    function cottage(x, z, scale, wall, roofColor, tall = 1) {
      const h = group(scene, x, .06, z);
      h.scale.setScalar(scale);
      box(h, wall, .7, .4 * tall, .5, 0, .2 * tall, 0, .02);
      for (const s of [-1, 1]) box(h, roofColor, .46, .05, .6, s * .18, .4 * tall + .12, 0, .01).rotation.z = -s * .62;
      box(h, "#5a3a1e", .12, .2, .02, 0, .1, .26);
      box(h, "#fff1b8", .1, .1, .02, -.22, .26 * tall, .26);
      box(h, "#fff1b8", .1, .1, .02, .22, .26 * tall, .26);
      return h;
    }
    cottage(dest[0].x + .85, dest[0].z - .15, 1.5, "#fbe9bf", "#bf5842");
    const manor = cottage(dest[1].x + .05, dest[1].z + 1.75, 1.4, "#f4dfa6", "#5a4a8c", 1.7);
    for (const s of [-1, 1]) {
      disc(manor, "#f4dfa6", .11, .95, s * .44, .48, 0);
      disc(manor, "#5a4a8c", .15, .24, s * .44, 1.07, 0, 0, 8);
    }
    const reserved = [[-.25, -.95, 1.75], [3.6, -2.35, 1.45], [5.0, -.95, 1.5], [-6.1, -1.1, .9], [-7.35, -2.6, .7], [-6.0, -3.0, 1.0],
      [6.1, -2.1, 1.3], [1.8, -1.9, 1.0], [-3.0, -1.2, 1.1],
      [3.5, .75, .8], [5.2, .75, .8], [-5.5, -4.5, .8], [-7.4, .3, 1.0], [-4.4, -.5, .7], [3.9, 4.5, 1.1]];
    let seed = 5;
    const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
    const clear = (x, z, margin) => Math.abs(x) < 8 && Math.abs(z) < 4.5 &&
      layout.every(p => Math.hypot(p.x - x, p.z - z) > margin) &&
      reserved.every(([rx, rz, rr]) => Math.hypot(rx - x, rz - z) > rr + margin * .6);
    const scatter = (count, margin, place) => {
      for (let n = 0, tries = 0; n < count && tries < 4000; tries++) {
        const x = (rnd() - .5) * 16, z = (rnd() - .5) * 9.2, size = rnd();
        if (clear(x, z, margin + size * .5)) {
          place(x, z, size);
          n++;
        }
      }
    };
    const greens = ["#5fae52", "#4f9c4a", "#73bb5c", "#8cc766"];
    scatter(14, .95, (x, z, size) => {
      const r = .4 + size * .5, hill = mesh(scene, new T.DodecahedronGeometry(r, 1), greens[Math.floor(rnd() * 4)], x, .02, z);
      hill.scale.set(1.3, .42, 1.1);
      hill.rotation.y = rnd() * 3;
    });
    scatter(46, .82, (x, z) => {
      const tree = group(scene, x, .02, z), h = .42 + rnd() * .3;
      disc(tree, "#6b4a2b", .05, h * .5, 0, h * .25, 0);
      disc(tree, "#2f7d3a", .26, h, 0, h * .85, 0, 0, 7);
      disc(tree, "#3f9a45", .2, h * .75, 0, h * 1.35, 0, 0, 7);
    });
    scatter(7, 1.0, (x, z) => cottage(x, z, .75 + rnd() * .35, ["#fbe9bf", "#f1c7a5", "#dcecf3"][Math.floor(rnd() * 3)],
      ["#bf5842", "#4d6aa8", "#7a5a9a"][Math.floor(rnd() * 3)]).rotation.y = (rnd() - .5) * .8);
    for (const [x, z, s] of [[6.1, -2.1, 1.2], [1.8, -1.9, .85], [-3.0, -1.2, 1.0]]) {
      const m = group(scene, x, .02, z);
      disc(m, "#7d879e", .75 * s, 1.3 * s, 0, .65 * s, 0, 0, 6);
      disc(m, "#f4f7ff", .26 * s, .46 * s, 0, 1.1 * s, 0, 0, 6);
    }
    // The wheel. Numbers 1–10 are painted clockwise from the top; the pointer sits at the top.
    const wheelX = -.25, wheelZ = -.95;
    const wheelColors = ["#e4572e", "#f2c230", "#4cb86a", "#3b6fd6", "#8a4fd0", "#1fb5b0", "#ff6fa8", "#f58c3a", "#69c7ff", "#c4282d"];
    const base = group(scene, wheelX, .02, wheelZ);
    disc(base, "#46251d", 1.55, .22, 0, .11, 0, 1.6, 40);
    disc(base, "#db9a43", 1.42, .06, 0, .25, 0, 1.42, 40);
    const wheel = group(base, 0, .3, 0);
    const wheelFace = print(512, 512, ctx => {
      ctx.fillStyle = "#fff3cf";
      ctx.fillRect(0, 0, 512, 512);
      // A cylinder cap maps world +z to the canvas' right and +x to its top.
      ctx.translate(256, 256);
      ctx.rotate(-Math.PI / 2);
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI / 5);
        ctx.fillStyle = wheelColors[i];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 246, -Math.PI / 2 - Math.PI / 10, -Math.PI / 2 + Math.PI / 10);
        ctx.fill();
        ctx.strokeStyle = "#fff3cf";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = i === 1 || i === 8 ? "#1b1308" : "#ffffff";
        ctx.font = "bold 84px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), 0, -186);
        ctx.restore();
      }
      ctx.fillStyle = "#fff3cf";
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, tau);
      ctx.fill();
    });
    const rim = mesh(wheel, new T.CylinderGeometry(1.3, 1.3, .1, 48), [paint("#fff3cf"), wheelFace, paint("#fff3cf")], 0, 0, 0);
    disc(wheel, "#db9a43", .2, .16, 0, .1, 0, .17, 20);
    const pointer = group(base, 0, .46, -1.5);
    const tip = mesh(pointer, new T.CylinderGeometry(0, .17, .5, 3), "#d52b2b", 0, 0, .12);
    tip.rotation.x = Math.PI / 2;
    box(pointer, "#d52b2b", .2, .12, .4, 0, 0, -.18, .03);
    pickable(rim, () => onSpin?.());
    pickable(base.children[0], () => onSpin?.());
    let wheelAngle = 0, wheelShown = false;
    function spinWheel(n, duration) {
      const target = ((n - 1) * Math.PI / 5), start = wheelAngle;
      const delta = ((target - start) % tau + tau) % tau + tau * 3;
      wheelAngle = start + delta;
      animate(wheel, duration, t => {
        const k = 1 - (1 - t) ** 3;
        wheel.rotation.y = start + delta * k;
      });
    }

    // Action and risky decks.
    const cards = {};
    [["action", -.8, "#f58c3a", "Action"], ["risky", .8, "#c4282d", "Risky"]].forEach(([deck, dx, color, title]) => {
      const stack = group(scene, 3.6 + dx * 1.0, .03, -2.35);
      stack.rotation.y = dx * .12;
      box(stack, "#fbe9bf", 1.1, .2, 1.5, 0, .1, 0, .04);
      const card = group(stack, 0, .24, 0);
      box(card, "#fbe9bf", 1.1, .06, 1.5, 0, 0, 0, .027);
      decal(card, print(256, 340, ctx => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 256, 340);
        ctx.strokeStyle = ctx.fillStyle = "#fff0b8";
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, 236, 320);
        ctx.textAlign = "center";
        ctx.font = "bold 150px Georgia";
        ctx.fillText(deck === "risky" ? "!" : "?", 128, 205);
        ctx.font = "bold 40px Georgia";
        ctx.fillText(title, 128, 290);
      }), 1.04, 1.44, 0, .032, 0);
      const front = print(256, 340, () => {});
      const face = decal(card, front, 1.04, 1.44, 0, -.032, 0);
      face.rotation.x = Math.PI / 2;
      face.rotation.z = Math.PI;
      cards[deck] = { card, front, title };
    });
    function flip({ deck, id }) {
      const { card, front, title } = cards[deck];
      const ctx = front.map.image.getContext("2d");
      ctx.fillStyle = "#fff0c5";
      ctx.fillRect(0, 0, 256, 340);
      ctx.fillStyle = "#2a1b0a";
      ctx.textAlign = "center";
      ctx.font = "bold 34px Georgia";
      ctx.fillText(title, 128, 50);
      ctx.font = "bold 23px Arial";
      let line = "", y = 104;
      for (const word of (deck === "risky" ? R.risky : R.actions)[id].text.split(" ")) {
        if (ctx.measureText(line + word).width > 220) {
          ctx.fillText(line.trim(), 128, y);
          line = "";
          y += 30;
        }
        line += word + " ";
      }
      ctx.fillText(line.trim(), 128, y);
      front.map.needsUpdate = true;
      return t => {
        const lift = Math.min(1, t * 4, (1 - t) * 4);
        card.rotation.y = lift * Math.PI;
        card.position.y = .24 + lift * 1.3;
        card.scale.setScalar(1 + lift * .85);
      };
    }

    // Cars with peg seats: driver, spouse and children.
    const pegColors = ["#ffffff", "#ffd45c", "#5ab6ff", "#ff88c0"];
    const cars = colors.map(color => {
      const piece = group(scene, 0, .1, 0), body = group(piece, 0, .05, 0);
      const ring = disc(piece, "#ffc23d", .34, .03, 0, .01, 0, .34, 28);
      box(body, color, .46, .09, .24, 0, .09, 0, .035);
      box(body, color, .22, .07, .24, -.09, .17, 0, .03);
      box(body, "#102635", .3, .03, .2, .02, .15, 0, .01);
      box(body, "#ffe9a8", .04, .04, .2, .24, .1, 0, .01);
      for (const x of [-.14, .15]) for (const z of [-.13, .13]) {
        const wheel = disc(body, "#17202b", .065, .05, x, .06, z, .065, 14);
        wheel.rotation.x = Math.PI / 2;
      }
      const seats = [];
      for (let row = 0; row < 4; row++) for (const col of [-1, 1]) {
        const peg = group(body, .16 - row * .075, .17, col * .055);
        disc(peg, "#ffffff", .026, .1, 0, .06, 0, .026, 8);
        const head = mesh(peg, new T.DodecahedronGeometry(.04, 0), "#ffffff", 0, .13, 0);
        seats.push({ peg, head });
      }
      return { piece, ring, seats, color, kind:-1 };
    });
    function seatPegs(car, player) {
      const list = [{ c:colors[car.index], ring:true }];
      if (player.spouse) list.push({ c:pegColors[1] });
      for (let i = 0; i < player.kids; i++) list.push({ c:pegColors[2 + i % 2] });
      car.seats.forEach(({ peg, head }, i) => {
        peg.visible = i < list.length;
        if (!peg.visible) return;
        head.material = paint(list[i].c);
        peg.children[0].material = paint(list[i].c);
      });
    }
    cars.forEach((car, i) => car.index = i);

    // Team mats along the front: banknotes, bank loans, career and house cards.
    const mats = colors.map((color, i) => {
      const x = (i - (colors.length - 1) / 2) * 4.0, root = group(scene, x, 0, 5.95);
      const tray = box(root, "#6b4222", 3.7, .14, .95, 0, -.02, 0, .04);
      box(root, color, 3.7, .06, .12, 0, .06, .42, .02);
      const notes = group(root, -1.45, .06, -.02), chips = group(root, -.65, .06, -.02);
      const noteMat = "#8fd1a0";
      const cardFace = () => print(380, 240, () => {});
      const career = cardFace(), house = cardFace();
      const place = (mat, cx) => {
        const holder = group(root, cx, .06, -.02);
        box(holder, "#fff3cf", .95, .03, .6, 0, 0, 0, .01);
        decal(holder, mat, .9, .55, 0, .02, 0);
      };
      place(career, .35);
      place(house, 1.4);
      return { root, tray, notes, chips, career, house, key:"", noteMat, color };
    });
    function wrapText(ctx, text, x, y, max, step) {
      let line = "";
      for (const word of text.split(" ")) {
        if (ctx.measureText(line + word).width > max) {
          ctx.fillText(line.trim(), x, y);
          line = "";
          y += step;
        }
        line += word + " ";
      }
      ctx.fillText(line.trim(), x, y);
    }
    function paintCard(mat, bg, title, line1, line2) {
      const ctx = mat.map.image.getContext("2d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 380, 240);
      ctx.strokeStyle = "#ffffffaa";
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 360, 220);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 40px Arial";
      wrapText(ctx, title, 190, 70, 330, 44);
      ctx.font = "bold 36px Arial";
      ctx.fillText(line1, 190, 160);
      ctx.font = "30px Arial";
      ctx.fillText(line2, 190, 204);
      mat.map.needsUpdate = true;
    }
    function updateMat(mat, p, active) {
      const key = JSON.stringify([p.cash > 0 ? Math.min(20, Math.ceil(p.cash / 20000)) : 0, Math.min(10, p.loans), p.career, p.raise, p.house, p.houseMod]);
      mat.tray.material = paint(active ? "#b58a2c" : "#6b4222");
      if (key === mat.key) return;
      mat.key = key;
      for (const holder of [mat.notes, mat.chips]) {
        holder.children.forEach(child => child.geometry.dispose());
        holder.clear();
      }
      const count = Math.min(20, Math.ceil(Math.max(0, p.cash) / 20000));
      for (let n = 0; n < count; n++) {
        const note = box(mat.notes, mat.noteMat, .66, .035, .36, ((n * 7) % 5 - 2) * .012, n * .036 + .02, ((n * 3) % 5 - 2) * .012, .008);
        note.rotation.y = ((n * 11) % 7 - 3) * .03;
      }
      for (let n = 0; n < Math.min(10, p.loans); n++) disc(mat.chips, "#c4282d", .17, .05, 0, n * .052 + .026, 0, .17, 16);
      if (p.career === null) paintCard(mat.career, "#5a6b86", "No career yet", "—", "Pay Day £0");
      else paintCard(mat.career, "#3b6fd6", R.careers[p.career].name, "£" + R.salary(p).toLocaleString("en-GB"), "per Pay Day");
      if (p.house === null) paintCard(mat.house, "#6d7a63", "No house yet", "—", "Sale value £0");
      else paintCard(mat.house, "#3f9b5d", R.houses[p.house].name, "Sale £" + R.sale(p).toLocaleString("en-GB"), "Cost £" + R.houses[p.house].price.toLocaleString("en-GB"));
    }

    let focus = layout[0], close = false, current = 0, hover = -1;
    function preset(zoom) {
      close = zoom;
      view(close ? focus : null);
    }
    function carPoint(spaceId, team, positions) {
      const a = layout[spaceId], mates = positions.map((pos, i) => pos === spaceId ? i : -1).filter(i => i >= 0);
      const n = mates.indexOf(team), count = mates.length, home = spaces[spaceId].kind === "home";
      const normal = [-Math.sin(a.angle), Math.cos(a.angle)], tangent = [Math.cos(a.angle), Math.sin(a.angle)];
      const side = count > 1 ? (n % 2 - (count > 1 ? .5 : 0)) * (home ? .6 : .36) : 0;
      const along = count > 2 ? (Math.floor(n / 2) - .5) * (home ? .6 : .3) : 0;
      return { x:a.x + normal[0] * side + tangent[0] * along, z:a.z + normal[1] * side + tangent[1] * along, angle:a.angle, scale:count > 2 ? .82 : 1 };
    }
    function update({ players, current:active, highlight, spin }) {
      current = active;
      const positions = players.map(p => p.pos);
      tiles.forEach(({ root, base }, i) => {
        root.position.y = i === highlight ? .16 : .1;
        base.material = paint(i === highlight ? "#ffb000" : kinds[spaces[i].kind].stop ? "#2b1d0f" : "#5b4126");
      });
      cars.forEach((car, i) => {
        const p = players[i], pt = carPoint(p.pos, i, positions);
        car.piece.position.set(pt.x, .1, pt.z);
        car.piece.rotation.y = -pt.angle;
        car.piece.scale.setScalar(pt.scale * (i === active ? 1.1 : .94));
        car.ring.visible = i === active;
        seatPegs(car, p);
      });
      mats.forEach((mat, i) => updateMat(mat, players[i], i === active));
      focus = layout[players[active].pos];
      if (!wheelShown) {
        wheelShown = true;
        spinWheel(spin, 0);
      }
      if (close) preset(true);
      invalidate();
    }

    // One clock drives spin, hops and card flips so frames cannot overtake each other.
    function play(events, active, done) {
      const car = cars[active], piece = car.piece, path = [];
      let time = 0, from = piece.position.clone();
      for (const event of events) {
        if (event.spin) {
          const n = event.spin;
          path.push({ start:time, duration:1500, run:() => spinWheel(n, 1500) });
          time += 1500;
        } else if (event.deck) {
          path.push({ start:time, duration:1250, tick:flip(event) });
          time += 1250;
        } else if (event.hop !== undefined) {
          const to = layout[event.hop], origin = from, far = Math.hypot(to.x - origin.x, to.z - origin.z) > .9;
          // The camera rides along with the moving car so the spaces it crosses are readable on a TV.
          path.push({ start:time, run:() => view(to) });
          const length = far ? 420 : 125;
          path.push({ start:time, duration:length, tick:t => {
            piece.position.set(origin.x + (to.x - origin.x) * t, .1 + (far ? .55 : .3) * Math.sin(Math.PI * t), origin.z + (to.z - origin.z) * t);
            if (t < 1 || far) piece.rotation.y = -Math.atan2(to.z - origin.z, to.x - origin.x);
          } });
          from = { x:to.x, z:to.z };
          time += length;
        }
      }
      const fired = new Set();
      animate(piece, Math.max(1, time), t => {
        const now = t * time;
        path.forEach((part, i) => {
          if (now < part.start) return;
          if (part.run && !fired.has(i)) {
            fired.add(i);
            part.run();
          }
          if (part.tick) part.tick(Math.min(1, (now - part.start) / part.duration));
        });
        if (t === 1) {
          // Settle back to the viewer's chosen framing: overview, or close up on where the car stopped.
          if (path.some(part => part.run && !part.duration)) view(close ? from : null);
          done();
        }
      });
    }
    return { canvas:kit.canvas, dispose:kit.dispose, preset, update, play, layout };
  }
}

// Flat fallback with the same faces and positions.
function roadFlat(g, colors, inspect, highlight) {
  const R = GamesBoardRoad, layout = R.layout(), canvas = document.createElement("canvas");
  canvas.width = 1640;
  canvas.height = 950;
  canvas.setAttribute("aria-label", "The Road of Life flat board. Select a space to inspect.");
  const ctx = canvas.getContext("2d");
  roadPlan(ctx, layout);
  const face = document.createElement("canvas");
  face.width = face.height = 128;
  const X = x => (x + roadPlanSize.x) * 100, Z = z => (z + roadPlanSize.z) * 100;
  R.spaces.forEach(sp => {
    const a = layout[sp.id], size = R.kinds[sp.kind].stop ? 56 : 42;
    roadFace(face.getContext("2d"), sp.kind, 128);
    ctx.save();
    ctx.translate(X(a.x), Z(a.z));
    ctx.rotate(a.angle);
    ctx.drawImage(face, -size / 2, -size / 2, size, size);
    if (sp.id === highlight) {
      ctx.strokeStyle = "#ffb000";
      ctx.lineWidth = 6;
      ctx.strokeRect(-size / 2 - 4, -size / 2 - 4, size + 8, size + 8);
    }
    ctx.restore();
  });
  g.players.forEach((p, i) => {
    const mates = g.players.map((q, j) => q.pos === p.pos ? j : -1).filter(j => j >= 0), a = layout[p.pos];
    const off = (mates.indexOf(i) - (mates.length - 1) / 2) * 20;
    ctx.beginPath();
    ctx.arc(X(a.x) - Math.sin(a.angle) * off, Z(a.z) + Math.cos(a.angle) * off, 15, 0, Math.PI * 2);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = i === g.current ? "#ffdf80" : "#102433";
    ctx.stroke();
  });
  canvas.onclick = e => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 1640) / 100 - roadPlanSize.x;
    const z = ((e.clientY - rect.top) / rect.height * 950) / 100 - roadPlanSize.z;
    let best = -1, near = .4;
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
