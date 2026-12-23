// The Road of Life's world: the painted ground and the buildings of each place along the road.
// Every place is baked into one mesh, so a whole town costs a single draw call.
const roadWorldSize = { x:23, z:16, scale:70 };
// The world is seen at sundown: the ground is tinted by this colour, and roadSea is the open sea after the same tint.
const roadDusk = "#9583b0", roadSea = "#194577";

// A repeatable random stream, so the world looks the same every time it is built.
function roadRandom(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
}

// Paints the island as seen from above. The flat board uses the same picture.
function roadPlan(ctx, layout) {
  const { spaces, laneStart, laneEnd } = GamesBoardRoad, { x:ox, z:oz, scale:u } = roadWorldSize;
  const w = ox * 2 * u, h = oz * 2 * u, X = x => (x + ox) * u, Z = z => (z + oz) * u, rnd = roadRandom(11);
  const blob = (x, z, rx, rz, color, turn = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(X(x), Z(z), rx * u, rz * u, turn, 0, 7);
    ctx.fill();
  };
  // The sea, then the island with a wavering shore: shallows, sand and grass.
  ctx.fillStyle = "#2b86ad";
  ctx.fillRect(0, 0, w, h);
  const shore = inset => {
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = i / 180 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), power = .22;
      const wave = 1 + .008 * Math.sin(a * 9) + .006 * Math.sin(a * 17 + 1);
      ctx.lineTo(X(Math.sign(c) * Math.abs(c) ** power * (22.6 - inset) * wave), Z(Math.sign(s) * Math.abs(s) ** power * (15.7 - inset) * wave));
    }
  };
  for (const [inset, color] of [[-.1, "#58b4c9"], [.2, "#9ddcd8"], [.45, "#f0d9a0"], [.9, "#79c25c"]]) {
    shore(inset);
    ctx.fillStyle = color;
    ctx.fill();
  }
  // Each place colours the ground beneath its road, with a soft edge.
  const ground = (lane, color, width, extra = []) => {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = ctx.fillStyle = color;
    for (const [grow, alpha] of [[1.3, .25], [.7, .4], [0, 1]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = (width + grow) * u;
      ctx.beginPath();
      for (let i = laneStart[lane]; i <= laneEnd[lane]; i++) ctx.lineTo(X(layout[i].x), Z(layout[i].z));
      ctx.stroke();
      for (const [x, z, rx, rz] of extra) {
        ctx.beginPath();
        ctx.ellipse(X(x), Z(z), (rx + grow / 2) * u, (rz + grow / 2) * u, 0, 0, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  };
  ctx.save();
  shore(.9);
  ctx.clip();
  ground("college", "#8ecb68", 2.6, [[-15.7,-7.2,4.2,3.6]]);
  ground("career", "#c9b08a", 3.4, [[-15,-14,4.6,1.6]]);
  ground("road1", "#aab4c0", 3.6, [[-6.7,-8.8,2.4,1.6],[0,-9,2.4,1.6],[7,-8.8,2.4,1.6],[-3.4,-13,3,2],[3.4,-13,3,2],[9,-13.4,2,1.6],[-9,-13.4,2,1.6]]);
  ground("road2", "#9bd05a", 4, [[15.5,-7.4,4,3.4],[15.4,-3,2.4,2]]);
  ground("road3", "#eef5fb", 4.2, [[14.6,1.8,3.2,2.6],[21,3,1.8,5]]);
  ground("risky", "#ecc27c", 3.4, [[7,3.6,6,2.4]]);
  ground("family", "#a9dc84", 3.6, [[8,10,8,2]]);
  ground("road4", "#f3dda6", 3, [[-10,14.2,3,1.4],[-17,9.8,2.6,2]]);
  blob(-13.2, 10.5, 1.9, 1.5, "#a7cf6a");
  blob(-9, 9.4, 2, 1.6, "#6fbf5b");
  blob(-5, 8.9, 3, 2.6, "#7cc860");
  blob(-12, 5, 1.9, 1.3, "#c9b454");
  blob(-16.6, 4.6, 1.7, 1.4, "#9fce6a");
  ctx.restore();
  // Speckled turf and drifting tone keep large areas from looking flat.
  for (let i = 0; i < 1500; i++) {
    const x = (rnd() - .5) * 43, z = (rnd() - .5) * 29;
    blob(x, z, .05 + rnd() * .16, .03 + rnd() * .07, i % 2 ? "#ffffff1c" : "#1d5a2a18", rnd() * 3);
  }
  // Ploughed fields and lavender rows in the valley, vines by the coast.
  const rows = (x, z, rw, rh, colors, turn) => {
    ctx.save();
    ctx.translate(X(x), Z(z));
    ctx.rotate(turn);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-rw * u / 2, (-rh / 2 + i * rh / 8) * u, rw * u, rh / 8 * u);
    }
    ctx.restore();
  };
  rows(12.9, -6.9, 2, 2.2, ["#d9b84a","#c9a43a"], .2);
  rows(16.7, -6.5, 1.6, 1.2, ["#9a7bd0","#7fae52"], -.15);
  rows(12.6, -4.4, 2.2, 1.5, ["#7a5a34","#8d6b40"], -.1);
  rows(-13.2, 10.5, 2.2, 1.7, ["#7a9a3a","#a98a5a"], .1);
  // The running track and football pitch on campus.
  ctx.lineWidth = .3 * u;
  ctx.strokeStyle = "#c8553d";
  ctx.beginPath();
  ctx.ellipse(X(-13.7), Z(-6), 1.15 * u, .75 * u, 0, 0, 7);
  ctx.stroke();
  blob(-13.7, -6, 1, .6, "#5fae52");
  ctx.strokeStyle = "#ffffffcc";
  ctx.lineWidth = 2;
  ctx.strokeRect(X(-14.4), Z(-6.35), 1.4 * u, .7 * u);
  ctx.beginPath();
  ctx.moveTo(X(-13.7), Z(-6.35));
  ctx.lineTo(X(-13.7), Z(-5.65));
  ctx.stroke();
  // Golf green and bunker.
  blob(-9.6, 9.8, .6, .42, "#a4e07a");
  blob(-8.3, 9, .5, .3, "#f3dda6");
  // The lake in the middle of the world, with an island for the wheel.
  blob(.8, -2.2, 7.6, 4.15, "#f0d9a0");
  blob(.8, -2.2, 7.3, 3.9, "#7accd6");
  blob(.8, -2.2, 6.7, 3.45, "#3f9fc0");
  ctx.strokeStyle = "#c6f0f1aa";
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.3, r = .62 + rnd() * .3;
    ctx.beginPath();
    ctx.arc(X(.8 + Math.cos(a) * 6.6 * r), Z(-2.2 + Math.sin(a) * 3.4 * r), 14, .3, 2.8);
    ctx.stroke();
  }
  blob(.8, -2.2, 3.35, 3.05, "#f0d9a0");
  blob(.8, -2.2, 3.1, 2.8, "#79c25c");
  // Sundown falls over all of it, then the lamps along the road light the ground beside them.
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = roadDusk;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  for (const { x, z } of layout) {
    const pool = ctx.createRadialGradient(X(x), Z(z), .6 * u, X(x), Z(z), 2.1 * u);
    pool.addColorStop(0, "#ffb45a4a");
    pool.addColorStop(1, "#ffb45a00");
    ctx.fillStyle = pool;
    ctx.fillRect(X(x - 2.1), Z(z - 2.1), 4.2 * u, 4.2 * u);
  }
  ctx.restore();
  // Bed of the road, so the raised slabs sit on something.
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [width, color] of [[1.95, "#00000022"], [1.75, "#c9a56a"], [1.55, "#2a2e3c"]]) {
    ctx.lineWidth = width * u;
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (const sp of spaces) for (const n of sp.next) {
      ctx.moveTo(X(layout[sp.id].x), Z(layout[sp.id].z));
      ctx.lineTo(X(layout[n].x), Z(layout[n].z));
    }
    ctx.stroke();
  }
  const label = (text, x, z, size, color, ink) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 " + size * u + "px 'Arial Black', Arial, sans-serif";
    ctx.lineWidth = size * u * .26;
    ctx.strokeStyle = color;
    ctx.strokeText(text, X(x), Z(z));
    ctx.fillStyle = ink;
    ctx.fillText(text, X(x), Z(z));
  };
  label("THE ROAD", -9.9, -3, .85, "#0d1322", "#fff3c4");
  label("OF LIFE", -9.9, -1.9, .85, "#0d1322", "#ffd257");
}

// Buildings and scenery. Returns run(ms), which turns the sails and rides while a team is driving.
function roadWorld(kit, layout) {
  const T = TableThree, { scene } = kit, rnd = roadRandom(5), sites = [];
  let parts = [], glows = [], frame = new T.Group();
  // Paint loses some colour and light at sundown. Windows and lamps, in these pale yellows, are lit instead.
  const lamps = ["#ffe59a","#fff0b0"], graded = new Map();
  const lampLight = new T.MeshStandardMaterial({ color:"#ffd58a", emissive:"#ffb347", emissiveIntensity:1.5 });
  const dusk = color => {
    if (!graded.has(color)) {
      const tone = new T.Color(color), { h, s, l } = tone.getHSL({ h:0, s:0, l:0 });
      graded.set(color, "#" + tone.setHSL(h, s * .68, l * .74).getHexString());
    }
    return graded.get(color);
  };
  const add = (shape, color, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const piece = new T.Mesh(shape);
    piece.position.set(x, y, z);
    piece.rotation.set(rx, ry, rz);
    frame.add(piece);
    piece.updateWorldMatrix(true, false);
    shape.applyMatrix4(piece.matrixWorld);
    (lamps.includes(color) ? glows : parts).push({ shape, color:dusk(color), x:0, y:0, z:0 });
  };
  const box = (color, w, h, d, x, y, z, ...turn) => add(new T.BoxGeometry(w, h, d), color, x, y, z, ...turn);
  const disc = (color, r, h, x, y, z, top = r, sides = 14, ...turn) => add(new T.CylinderGeometry(top, r, h, kit.tv ? Math.min(sides, r < .1 ? 5 : r < .5 ? 7 : r < 1.2 ? 12 : 24) : sides), color, x, y, z, ...turn);
  const ball = (color, r, x, y, z, detail = 1) => add(kit.tv && r < .1 ? new T.BoxGeometry(1.5 * r, 1.5 * r, 1.5 * r) :
    new T.DodecahedronGeometry(r, kit.tv && r < .4 ? 0 : detail), color, x, y, z);
  // An upright triangle, facing along x or z. `tall` stretches it upwards.
  const gable = (color, r, thick, x, y, z, axis, tall = 1) => {
    const shape = new T.CylinderGeometry(r, r, thick, 3, 1, false, axis === "x" ? Math.PI / 2 : Math.PI);
    if (axis === "x") shape.scale(tall, 1, 1);
    else shape.scale(1, 1, tall);
    add(shape, color, x, y, z, axis === "x" ? 0 : Math.PI / 2, 0, axis === "x" ? Math.PI / 2 : 0);
  };
  const pyramid = (color, r, h, x, y, z) => disc(color, r, h, x, y, z, 0, 4, 0, Math.PI / 4);
  // Draws around (x, z), turned and scaled. `room` is the radius it needs clear of the road.
  function at(x, z, room, draw, turn = 0, size = 1) {
    if (room) sites.push([x, z, room]);
    const outer = frame;
    frame = new T.Group();
    frame.position.set(x, outer.parent ? 0 : .02, z);
    frame.rotation.y = turn;
    frame.scale.setScalar(size);
    outer.add(frame);
    draw();
    frame = outer;
  }
  // Each place is built in its own step, in order, so the page never stands still for long.
  const district = draw => kit.later(() => {
    parts = [];
    glows = [];
    draw();
    if (glows.length) kit.bake(scene, glows, lampLight).castShadow = false;
    kit.bake(scene, parts);
  });
  const free = (x, z, room) => layout.every(p => Math.hypot(p.x - x, p.z - z) > room + .85) &&
    sites.every(([sx, sz, r]) => Math.hypot(sx - x, sz - z) > r + room);
  // Fills the free ground of an area with small scenery.
  function scatter(count, x0, x1, z0, z1, room, draw) {
    for (let n = 0, tries = 0; n < count && tries < 400; tries++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (Math.abs(x) > 21.4 || Math.abs(z) > 14.6 || ((x - .8) / 7.6) ** 2 + ((z + 2.2) / 4.2) ** 2 < 1 || !free(x, z, room)) continue;
      at(x, z, room, draw, rnd() * 6, .85 + rnd() * .4);
      n++;
    }
  }

  // Small shared models.
  const tree = leaf => () => {
    disc("#7a5232", .07, .5, 0, .25, 0);
    ball(leaf, .38, 0, .75, 0);
    ball(leaf, .27, .2, .98, .08);
  };
  const pine = () => {
    disc("#6b4a2b", .07, .3, 0, .15, 0);
    for (let i = 0; i < 3; i++) {
      disc("#2f7d5a", .42 - i * .1, .42, 0, .45 + i * .27, 0, 0, 8);
      disc("#ffffff", .26 - i * .06, .22, 0, .57 + i * .27, 0, 0, 8);
    }
  };
  const palm = () => {
    for (let i = 0; i < 4; i++) disc("#a97c4c", .075 - i * .008, .28, i * i * .025, .13 + i * .26, 0, .06, 7);
    for (let i = 0; i < 7; i++) {
      const a = i * .9;
      box("#3f9a4e", .5, .03, .15, .22 + Math.cos(a) * .25, 1.1, Math.sin(a) * .25, 0, -a, 0);
    }
  };
  const cactus = () => {
    disc("#4f9a56", .1, .8, 0, .4, 0, .09, 8);
    for (const s of [-1, 1]) {
      box("#4f9a56", .2, .1, .1, s * .15, .38 + s * .06, 0);
      box("#4f9a56", .1, .3, .1, s * .24, .5 + s * .06, 0);
    }
  };
  const lamp = () => {
    disc("#2d3646", .035, .9, 0, .45, 0);
    ball("#ffe59a", .1, 0, .95, 0);
  };
  const flower = () => {
    for (let i = 0; i < 5; i++) ball(["#ff7aa8","#ffd447","#ffffff","#b18bff","#ff9254"][i], .07, Math.cos(i * 1.26) * .16, .08, Math.sin(i * 1.26) * .16, 0);
  };
  const wheels = (r, dx, dz) => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) disc("#17202b", r, .05, s * dx, r, k * dz, r, 10, Math.PI / 2);
  };
  const windows = (color, w, d, floors, step, from) => {
    for (let i = 0; i < floors; i++) box(color, w, step * .42, d, 0, from + i * step, 0);
  };
  const tower = (w, h, d, wall, glass, cap) => () => {
    const floors = Math.floor((h - .5) / .36);
    box("#7d8794", w + .2, .08, d + .2, 0, .04, 0);
    box(wall, w, h, d, 0, h / 2, 0);
    windows(glass, w + .02, d * .8, floors, .36, .45);
    windows(glass, w * .8, d + .02, floors, .36, .45);
    if (cap === "spire") {
      box(wall, w * .6, .4, d * .6, 0, h + .2, 0);
      pyramid(wall, w * .3, .9, 0, h + .8, 0);
    } else if (cap === "dome") ball(glass, w * .42, 0, h, 0);
    else {
      box("#59636f", w * .5, .16, d * .5, 0, h + .08, 0);
      disc("#59636f", .02, .6, w * .15, h + .4, 0);
    }
  };
  const house = (wall, roof, floors = 1) => () => {
    const h = .5 * floors + .1;
    box(wall, 1, h, .8, 0, h / 2, 0);
    for (const s of [-1, 1]) {
      box(roof, 1.14, .07, .62, 0, h + .17, s * .24, s * .62);
      gable(wall, .36, .02, s * .485, h, 0, "x");
    }
    box("#7a4a2c", .2, .34, .03, 0, .17, .41);
    for (let f = 0; f < floors; f++) for (const s of [-1, 1]) box("#fff0b0", .2, .2, .03, s * .3, .36 + f * .5, .41);
    box("#8b5a44", .14, .4, .14, .3, h + .34, -.12);
  };
  const awning = (color, w) => {
    for (let i = 0; i < 6; i++) box(i % 2 ? "#ffffff" : color, w / 6, .04, .4, -w / 2 + w / 12 + i * w / 6, .62, .1, .35);
  };

  // Road surface: one slab between neighbours, one pad under each space, and every tile's block.
  const { spaces, kinds, places } = GamesBoardRoad;
  district(() => {
    for (const sp of spaces) {
      const a = layout[sp.id];
      disc("#ffdf9e", .85, .1, a.x, .06, a.z, .85, 22);
      disc("#3d4254", .76, .12, a.x, .062, a.z, .76, 22);
      box(kinds[sp.kind].stop ? "#fff6dc" : places[sp.lane].color, 1.3, .14, 1.3, a.x, .17, a.z, 0, -roadTilt(a.angle));
      for (const n of sp.next) {
        const b = layout[n], len = Math.hypot(b.x - a.x, b.z - a.z), turn = -Math.atan2(b.z - a.z, b.x - a.x);
        box("#ffdf9e", len, .1, 1.7, (a.x + b.x) / 2, .06, (a.z + b.z) / 2, 0, turn);
        box("#3d4254", len, .12, 1.52, (a.x + b.x) / 2, .062, (a.z + b.z) / 2, 0, turn);
      }
    }
  });

  // Town Gate and Workshop Row.
  district(() => {
    at(-20.6, -13.6, .9, () => {
      for (const s of [-1, 1]) {
        box("#e9d8ae", .4, 1.7, .4, s * .9, .85, 0);
        pyramid("#2f9e6a", .32, .5, s * .9, 1.95, 0);
      }
      box("#2f9e6a", 2.2, .45, .3, 0, 1.5, 0);
      box("#fff6dc", 1.7, .2, .34, 0, 1.5, 0);
    }, .5);
    for (let i = 0; i < 6; i++) at(-21.3 + (i % 2) * .5, -11 + i * .3, 0, () => {
      disc("#ffffff", .012, 1, 0, .5, 0);
      ball(["#e4572e","#ffd447","#3b6fd6","#ff6fa8","#4cb86a","#8a4fd0"][i], .2, 0, 1.1, 0);
    });
    at(-17.3, -14.6, .9, () => {
      // Garage with a car at the door.
      box("#e0573a", 1.7, .9, 1, 0, .45, 0);
      box("#fff6dc", 1.74, .2, 1.04, 0, .85, 0);
      for (const s of [-1, 1]) box("#39424f", .66, .6, .04, s * .4, .3, .5);
      box("#3b6fd6", .3, .14, .5, -.4, .16, .75);
      box("#3b6fd6", .28, .12, .26, -.4, .29, .72);
      disc("#2d3646", .14, .08, .95, .06, .6);
      disc("#2d3646", .14, .08, .95, .14, .6);
    });
    at(-14.9, -14.65, .9, () => {
      // Factory with a saw-tooth roof and smoking chimneys.
      box("#b5623f", 1.8, .8, .9, 0, .4, 0);
      for (let i = 0; i < 4; i++) box("#8c96a3", .4, .06, .95, -.68 + i * .45, .95, 0, 0, 0, .6);
      for (const x of [.55, .8]) {
        disc("#8a4a30", .1, 1.7, x, .85, -.2, .08);
        ball("#f2f2f2", .16, x, 1.85, -.2);
        ball("#ffffff", .22, x + .14, 2.1, -.2);
      }
      windows("#ffe59a", 1.5, .92, 1, .4, .4);
    });
    at(-12.4, -14.1, .8, () => {
      // Tower crane over a half-built block.
      box("#c9b48f", .9, .5, .7, .1, .25, .1);
      for (const x of [-.25, .1, .45]) box("#8b929d", .06, .5, .06, x, .75, .1);
      box("#f2b01e", .12, 2.6, .12, -.5, 1.3, -.2);
      box("#f2b01e", 2.3, .1, .1, .15, 2.6, -.2);
      box("#59636f", .3, .24, .2, -.85, 2.5, -.2);
      box("#2d3646", .015, 1.1, .015, .9, 2.05, -.2);
      box("#e4572e", .3, .14, .2, .9, 1.45, -.2);
    });
  });

  // College Campus: brick hall and clock tower, domed library, science block and tree-lined quad.
  district(() => {
    at(-15.6, -9.4, 1.6, () => {
      const brick = "#b8543f", stone = "#f0e2c2", slate = "#5a6478";
      box(stone, 4, .12, 1.5, 0, .06, 0);
      box(brick, 3.6, 1.1, 1, 0, .6, 0);
      for (const s of [-1, 1]) {
        box(brick, .8, 1.4, 1.3, s * 1.65, .7, 0);
        pyramid(slate, .75, .6, s * 1.65, 1.7, 0);
        for (const y of [.45, 1]) for (const x of [-.2, .2]) box("#ffe9a8", .18, .28, .03, s * 1.65 + x, y, .66);
        box(slate, 2.6, .07, .75, 0, 1.33, s * .28, s * .6);
      }
      for (const x of [-1.05, -.7, .7, 1.05]) for (const y of [.42, .85]) box("#ffe9a8", .18, .25, .03, x, y, .52);
      for (const x of [-.36, -.12, .12, .36]) disc(stone, .055, .8, x, .5, .72, .05, 8);
      box(stone, 1, .12, .4, 0, .96, .62);
      // Clock tower.
      box(brick, .7, 2.7, .7, 0, 1.35, -.1);
      box(stone, .8, .1, .8, 0, 2.7, -.1);
      disc("#fffdf0", .22, .04, 0, 2.35, .27, .22, 18, Math.PI / 2);
      for (const s of [-1, 1]) disc("#fffdf0", .22, .04, s * .37, 2.35, -.1, .22, 18, 0, 0, Math.PI / 2);
      box("#222b3a", .03, .16, .03, 0, 2.4, .3);
      box("#222b3a", .12, .03, .03, .04, 2.34, .3);
      pyramid(slate, .56, .9, 0, 3.2, -.1);
      disc("#ffd447", .015, .4, 0, 3.8, -.1);
      box("#3b6fd6", .3, .16, .02, .16, 3.88, -.1);
    });
    at(-17.8, -6.4, .95, () => {
      const stone = "#f4ead2";
      box(stone, 1.6, .12, 1.4, 0, .06, 0);
      disc(stone, .62, .7, 0, .45, 0, .62, 20);
      for (let i = 0; i < 10; i++) disc("#ffffff", .05, .7, Math.cos(i * .63) * .74, .45, Math.sin(i * .63) * .74, .05, 6);
      disc(stone, .82, .08, 0, .84, 0, .82, 20);
      ball("#4aa08c", .6, 0, .92, 0, 2);
      disc("#ffd447", .05, .3, 0, 1.6, 0, 0, 8);
    });
    at(-15.9, -5.4, .55, () => {
      box("#dfe8ef", .9, .8, .7, 0, .4, 0);
      windows("#69c7ff", .92, .6, 2, .32, .3);
      disc("#69c7ff", .12, .26, .2, .93, 0, .05, 10);
      ball("#8be08b", .09, .2, 1.12, 0);
    }, .2);
    sites.push([-13.7, -6, .95]);
    for (const z of [-7.9, -7.3]) for (const x of [-16.4, -15.2]) at(x, z, .2, lamp);
    scatter(10, -19, -11.5, -10.6, -3.8, .35, tree("#4f9c4a"));
    scatter(5, -19, -11.5, -10.6, -3.8, .35, tree("#e88fb0"));
    scatter(12, -19, -11.5, -11, -3.8, .15, flower);
  });

  // The Big City: a skyline behind the road, cinema, courthouse, market and wedding chapel before it.
  district(() => {
    const glass = ["#bfe6ff","#ffe59a","#a9d3f2"];
    [[-10,-13,.9,3,.9,"#5f7fb8",0,"spire"],[-8.7,-14.3,.9,2.2,.7,"#c98a5a",1],[-5.4,-13.9,1,3.6,.9,"#49617f",0,"dome"],[-3.9,-12.4,.9,2.6,.8,"#d7a08a",1],
      [-2.7,-14.1,1.1,4.4,1,"#3f5c8c",2,"spire"],[-1,-13.8,.8,2.6,.8,"#e0c08a",1],[.8,-14.2,1,3.4,.9,"#7a6aa8",0],[2.7,-12.6,.9,3,.9,"#4d7f98",1,"dome"],
      [4.2,-13.6,1.1,4,1,"#5a6f9e",2,"spire"],[5.8,-14.1,.8,2.4,.8,"#c4705a",1],[7.8,-14.2,1,3.2,.8,"#53708e",0],[9.7,-13.2,.9,2.4,.9,"#d8b27a",1,"dome"]]
      .forEach(([x, z, w, h, d, wall, g, cap]) => at(x, z, .62, tower(w, h, d, wall, glass[g], cap)));
    at(-6.8, -8.3, 1.25, () => {
      // Cinema with a bulb-lit canopy and a giant film reel.
      box("#8f2f4c", 2, 1.1, 1, 0, .55, 0);
      box("#ffd447", 2.06, .12, 1.06, 0, 1.12, 0);
      box("#2d1a2a", .8, .5, .03, 0, .25, .51);
      box("#fff6dc", 1.3, .3, .1, 0, .72, .56);
      for (let i = 0; i < 8; i++) ball("#ffe59a", .05, -.7 + i * .2, .92, .56, 0);
      disc("#e8edf2", .5, .12, 0, 1.68, 0, .5, 22, Math.PI / 2);
      for (let i = 0; i < 5; i++) disc("#3a4352", .12, .14, Math.cos(i * 1.257) * .28, 1.68 + Math.sin(i * 1.257) * .28, 0, .12, 10, Math.PI / 2);
    });
    at(.1, -8.5, 1.2, () => {
      // Courthouse: steps, columns and pediment.
      const stone = "#f2ecdc";
      for (let i = 0; i < 3; i++) box("#d9d0ba", 2.2 - i * .12, .08, 1.3 - i * .1, 0, .04 + i * .08, .1);
      box(stone, 1.8, .9, .7, 0, .7, -.1);
      for (let i = 0; i < 6; i++) disc("#ffffff", .07, .85, -.75 + i * .3, .68, .42, .06, 10);
      box(stone, 2, .12, 1.1, 0, 1.18, .05);
      gable("#e4d9bf", 1.15, 1, 0, 1.37, .05, "z", .28);
    }, 0, .92);
    at(6.9, -8.2, 1.25, () => {
      // Street market under striped awnings.
      [["#e4572e",-.75,.3],["#2f9e6a",.05,.3],["#3b6fd6",.85,.3],["#f2b01e",-.35,-.5],["#8a4fd0",.5,-.5]].forEach(([color, x, z]) => at(x, z, 0, () => {
        box("#a8743f", .6, .3, .3, 0, .15, .1);
        for (let i = 0; i < 5; i++) ball(["#ff7043","#ffd447","#8bd450"][i % 3], .07, -.22 + i * .11, .34, .18, 0);
        for (const s of [-1, 1]) disc("#ffffff", .02, .6, s * .28, .3, .2);
        awning(color, .7);
      }));
    });
    at(10.3, -7.2, 1.1, () => {
      // Wedding chapel with an arch of roses.
      box("#fffaf0", 1, .9, 1.4, 0, .45, 0);
      for (const s of [-1, 1]) box("#e88fb0", .72, .07, 1.5, s * .28, 1.12, 0, 0, 0, -s * .72);
      gable("#fffaf0", .5, 1.36, 0, .98, 0, "z", .9);
      box("#fffaf0", .5, 1.6, .5, 0, .8, .7);
      pyramid("#e88fb0", .4, .9, 0, 2.05, .7);
      ball("#ffd447", .08, 0, 2.55, .7);
      box("#8a5a3a", .24, .42, .03, 0, .21, .96);
      disc("#69c7ff", .13, .03, 0, 1.1, .96, .13, 12, Math.PI / 2);
      for (let i = 0; i < 9; i++) ball(i % 2 ? "#ff6fa8" : "#ffffff", .09, Math.cos(i * .39) * .5, Math.sin(i * .39) * .75, 1.3, 0);
    });
    for (const [x, z] of [[-9,-7.6],[-4.6,-7.9],[-2.2,-8],[2.4,-8],[4.6,-7.9]]) at(x, z, .25, lamp);
    [[-8.4,-7.2,"#ffcc1a"],[3.3,-7.4,"#e4572e"],[-3.6,-7.3,"#3b6fd6"]].forEach(([x, z, color]) => at(x, z, .3, () => {
      box(color, .55, .14, .28, 0, .14, 0);
      box("#26313f", .3, .13, .25, -.03, .27, 0);
      wheels(.07, .17, .14);
    }));
    scatter(9, -10, 9, -9, -6.6, .32, tree("#5bb06a"));
  });

  // Green Valley: windmill, red barn, sheep, hay bales and the show homes.
  district(() => {
    at(14.2, -9, .8, () => {
      disc("#fff6e4", .55, 1.7, 0, .85, 0, .36, 12);
      disc("#b8543f", .44, .5, 0, 1.95, 0, 0, 12);
      box("#7a4a2c", .22, .4, .04, 0, .2, .55);
      for (const y of [.8, 1.25]) box("#69c7ff", .16, .18, .06, 0, y, .46);
    });
    at(16.9, -8.7, 1.05, () => {
      box("#c23b2e", 1.3, .8, 1, 0, .4, 0);
      for (const s of [-1, 1]) {
        box("#5e6877", .5, .06, 1.1, s * .52, .95, 0, 0, 0, -s);
        box("#5e6877", .5, .06, 1.1, s * .2, 1.22, 0, 0, 0, -s * .4);
      }
      box("#c23b2e", .8, .4, .98, 0, .95, 0);
      box("#ffffff", .5, .56, .03, 0, .28, .51);
      box("#c23b2e", .42, .48, .04, 0, .27, .515);
      disc("#d5dbe2", .26, 1.5, .98, .75, -.1);
      ball("#aeb8c4", .26, .98, 1.5, -.1);
      box("#2f9e6a", .4, .2, .24, -1, .24, .4);
      box("#2f9e6a", .18, .3, .24, -1.08, .4, .4);
      for (const [x, r] of [[-1.1,.16],[-.82,.1]]) for (const s of [-1, 1]) disc("#17202b", r, .06, x, r, .4 + s * .15, r, 10, Math.PI / 2);
    });
    [[15.7,-3.3,"#fbe9bf","#bf5842",1],[14,-3,"#dcecf3","#4d6aa8",2],[16.2,-1.5,"#f1c7a5","#7a5a9a",1]].forEach(([x, z, wall, roof, floors]) => at(x, z, .8, () => {
      house(wall, roof, floors)();
      for (let i = 0; i < 7; i++) box("#ffffff", .05, .2, .03, -.6 + i * .2, .1, .75);
      box("#ffffff", 1.3, .04, .02, 0, .14, .75);
      box("#e4572e", .3, .18, .03, .75, .5, .7);
      disc("#ffffff", .02, .5, .75, .25, .7);
    }, .1));
    scatter(9, 12, 18.5, -8, -4.4, .24, () => {
      ball("#ffffff", .2, 0, .24, 0);
      ball("#3a3440", .1, .2, .3, 0, 0);
      for (const s of [-1, 1]) for (const k of [-1, 1]) disc("#3a3440", .025, .14, s * .1, .07, k * .07, .025, 5);
    });
    scatter(6, 12, 18.5, -8.6, -4, .24, () => disc("#e2bd55", .2, .34, 0, .2, 0, .2, 14, Math.PI / 2));
    scatter(16, 11, 21.6, -14.8, -.6, .36, tree("#4f9c4a"));
    scatter(12, 11, 21, -14, -1, .15, flower);
  });

  // Snowy Peaks: mountains, ski lodge, cable car and snowmen.
  district(() => {
    const peak = (r, h) => () => {
      disc("#74829a", r, h, 0, h / 2, 0, 0, 7);
      disc("#8a98ae", r * .7, h * .62, r * .42, h * .3, r * .2, 0, 6);
      disc("#ffffff", r * .47, h * .46, 0, h * .79, 0, 0, 7);
      disc("#ffffff", r * .3, h * .27, r * .42, h * .5, r * .2, 0, 6);
    };
    at(14.4, 1.7, 1.9, peak(1.9, 3.8), .3);
    at(12, .2, 1.2, peak(1.3, 2.4), 1);
    at(21.4, 2, 1.4, peak(1.4, 3), .6);
    at(21.6, 6.8, 1.4, peak(1.4, 2.6));
    at(16.4, 4.6, .95, () => {
      // Lodge with snow on its roof.
      box("#8a5a34", 1.3, .6, .9, 0, .3, 0);
      for (const s of [-1, 1]) {
        box("#ffffff", 1.5, .12, .8, 0, .82, s * .3, s * .7);
        gable("#8a5a34", .42, .03, s * .63, .62, 0, "x", 1.1);
        box("#ffe59a", .24, .24, .03, s * .35, .36, .46);
      }
      box("#4a2f1c", .2, .36, .03, 0, .18, .46);
      box("#5e6877", .16, .6, .16, .4, 1, 0);
    }, -.3);
    // Cable car from the lodge to the summit.
    const from = [16.2, 1.4, 4.2], to = [14.6, 3.5, 1.9], mid = from.map((v, i) => (v + to[i]) / 2);
    const run = Math.hypot(to[0] - from[0], to[2] - from[2]), rise = to[1] - from[1];
    at(mid[0], mid[2], 0, () => {
      box("#2d3646", Math.hypot(run, rise), .025, .025, 0, mid[1], 0, 0, 0, Math.atan2(rise, run));
      box("#e4572e", .4, .3, .28, .1, mid[1] - .2, 0);
      box("#ffffff", .42, .1, .3, .1, mid[1] - .16, 0);
    }, -Math.atan2(to[2] - from[2], to[0] - from[0]));
    scatter(4, 13, 21.4, -1, 9.6, .25, () => {
      ball("#ffffff", .2, 0, .18, 0);
      ball("#ffffff", .14, 0, .44, 0);
      disc("#f58c3a", .03, .14, 0, .45, .16, 0, 6, Math.PI / 2);
      disc("#222b3a", .12, .03, 0, .57, 0);
      disc("#222b3a", .08, .14, 0, .64, 0);
    });
    scatter(9, 11.4, 17, -1, 4.6, .33, pine);
    scatter(9, 16.8, 21.6, -1, 9, .33, pine);
  });

  // Fortune Desert: casino strip, volcano, rocket pad, gold mine and cacti.
  district(() => {
    at(10.2, 3.5, 1.75, () => {
      disc("#7a4436", 1.9, 2.3, 0, 1.15, 0, .62, 11);
      disc("#ff6a2a", .56, .08, 0, 2.3, 0, .5, 11);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + .5;
        box("#ff8a3a", .16, 1.2, .1, Math.sin(a) * 1.02, 1.5, Math.cos(a) * 1.02, -.5, a);
      }
      ball("#6b6470", .3, .1, 2.8, 0);
      ball("#857d88", .4, .3, 3.25, 0);
      ball("#a49da6", .3, .05, 3.65, .1);
    });
    at(5.9, 3, 1.35, () => {
      // Casino: neon tower, giant die and a fan of cards on the roof.
      box("#5a2378", 2, .9, 1, 0, .45, 0);
      box("#ffd447", 2.06, .1, 1.06, 0, .92, 0);
      box("#ff4fa0", .8, .5, .04, 0, .25, .51);
      for (let i = 0; i < 9; i++) ball(i % 2 ? "#ffd447" : "#69f0ff", .06, -.88 + i * .22, .72, .53, 0);
      box("#e23a4c", .42, .42, .42, -.6, 1.19, .1);
      for (const [x, y] of [[-.1,.1],[0,0],[.1,-.1]]) ball("#ffffff", .045, -.6 + x, 1.19 + y, .31, 0);
      for (let i = 0; i < 3; i++) box(["#ffffff","#fff0c4","#ffffff"][i], .4, .6, .03, i * .2, 1.3, -.1 + i * .03, 0, 0, .3 - i * .3);
      box("#69f0ff", .34, 2, .3, .85, 1.5, -.2);
      box("#ff4fa0", .2, 1.7, .32, .85, 1.5, -.2);
      ball("#ffd447", .24, .85, 2.65, -.2);
    });
    at(2.6, 3.4, .9, () => {
      // Rocket on its pad.
      disc("#8b929d", .75, .1, 0, .05, 0, .7, 16);
      disc("#ffffff", .27, 1.4, 0, .95, 0, .24, 14);
      disc("#e4572e", .24, .5, 0, 1.9, 0, 0, 14);
      disc("#69c7ff", .1, .04, 0, 1.3, .25, .1, 12, Math.PI / 2);
      for (let i = 0; i < 3; i++) box("#e4572e", .32, .4, .05, Math.cos(i * 2.09) * .32, .42, Math.sin(i * 2.09) * .32, 0, -i * 2.09);
      box("#e08a2a", .14, 1.9, .14, -.6, .95, -.2);
      for (const y of [.8, 1.5]) box("#e08a2a", .4, .05, .06, -.38, y, -.1);
    });
    at(13.4, 9.6, .75, () => {
      // Gold mine entrance with a loaded cart.
      disc("#b98a50", .85, 1, 0, .5, -.2, .3, 8);
      box("#2a1a10", .44, .5, .3, 0, .25, .42);
      for (const s of [-1, 1]) box("#7a4a2c", .08, .6, .34, s * .26, .3, .44);
      box("#7a4a2c", .68, .1, .34, 0, .62, .44);
      box("#59636f", .34, .18, .24, .55, .2, .7);
      for (let i = 0; i < 4; i++) ball("#ffd447", .08, .46 + i * .06, .34, .7, 0);
    });
    scatter(13, 0, 17, 2.6, 8.6, .28, cactus);
    scatter(9, 0, 17, 2.6, 8.6, .28, () => {
      ball("#c98f56", .24, 0, .1, 0, 0);
      ball("#b87d48", .17, .22, .08, .08, 0);
    });
  });

  // Funfair Park: big wheel, circus tent, carousel, school, playground and bouncy castle.
  kit.later(() => { sites.push([11.4, 14.2, 1.05]); });
  district(() => {
    at(8.2, 10, 1.3, () => {
      for (const z of [-.32, .32]) for (const s of [-1, 1]) box("#ffffff", .09, 2.2, .09, s * .48, 1, z, 0, 0, s * .45);
      box("#d0609c", 1.8, .1, 1, 0, .05, 0);
    });
    at(1.6, 9.5, 1.15, () => {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        box(i % 2 ? "#ffffff" : "#e4572e", .55, .7, .06, Math.sin(a), .35, Math.cos(a), 0, a);
      }
      disc("#e4572e", 1.2, .8, 0, 1.1, 0, .12, 12);
      disc("#ffffff", .8, .1, 0, 1.13, 0, .7, 12);
      disc("#7a4a2c", .02, .5, 0, 1.75, 0);
      box("#ffd447", .32, .18, .02, .17, 1.9, 0);
      box("#3a1730", .4, .5, .05, 0, .25, 1.02);
    });
    at(15.2, 10.5, 1.1, () => {
      // School with a bell tower.
      box("#e2a04a", 1.8, .7, .8, 0, .35, 0);
      for (const s of [-1, 1]) {
        box("#4d6aa8", 1.9, .06, .56, 0, .85, s * .22, s * .6);
        gable("#e2a04a", .36, .02, s * .88, .7, 0, "x");
      }
      box("#e2a04a", .4, 1.4, .4, 0, .7, .3);
      pyramid("#4d6aa8", .34, .4, 0, 1.6, .3);
      ball("#ffd447", .09, 0, 1.25, .52);
      for (const x of [-.65, -.38, .38, .65]) box("#e6f6ff", .16, .28, .03, x, .38, .41);
      box("#2f9e6a", .2, .34, .03, 0, .17, .51);
    });
    at(4.1, 14, 1.2, () => {
      // Bouncy castle.
      box("#ffcf33", 1.8, .3, 1.2, 0, .15, 0);
      for (const x of [-.8, .8]) for (const z of [-.5, .5]) {
        disc("#e4572e", .2, 1.1, x, .75, z, .2, 12);
        disc("#3b6fd6", .26, .4, x, 1.5, z, 0, 12);
      }
      box("#4cb86a", 1.5, .7, .14, 0, .6, -.5);
      for (const s of [-1, 1]) box("#4cb86a", .14, .5, .9, s * .8, .5, 0);
      for (let i = 0; i < 4; i++) box("#ffffff", .2, .18, .16, -.6 + i * .4, 1.02, -.5);
    });
    at(18.2, 14.2, .9, () => {
      // Playground: slide and swings.
      box("#3b6fd6", .5, .06, .5, -.4, .8, 0);
      for (const x of [-.6, -.2]) for (const z of [-.2, .2]) disc("#ffd447", .03, .8, x, .4, z, .03, 6);
      box("#e4572e", 1.1, .05, .36, .22, .42, 0, 0, 0, -.78);
      for (const s of [-1, 1]) for (const k of [-1, 1]) box("#8a4fd0", .05, 1, .05, .3 + s * .45, .48, .65 + k * .12, k * -.2);
      box("#8a4fd0", 1, .05, .05, .3, .95, .65);
      for (const x of [.1, .5]) {
        box("#26313f", .015, .6, .015, x, .64, .65);
        box("#26313f", .2, .03, .12, x, .33, .65);
      }
    });
    at(4.3, 9.6, .5, () => {
      // Ice cream van.
      box("#ffb7d2", .8, .42, .4, 0, .32, 0);
      box("#ffffff", .8, .14, .42, 0, .46, 0);
      disc("#d99a55", .02, .3, .1, .68, 0, .1, 8);
      ball("#fff3f7", .15, .1, .92, 0);
      wheels(.1, .24, .2);
    });
    const flags = ["#e4572e","#ffd447","#3b6fd6","#4cb86a","#ff6fa8"];
    scatter(9, 1, 21, 9.2, 14.8, .16, () => {
      disc("#ffffff", .025, 1.1, 0, .55, 0, .025, 6);
      box(flags[Math.floor(rnd() * 5)], .34, .2, .02, .18, 1, 0);
    });
    scatter(16, 0, 21.4, 8.6, 14.8, .33, tree("#63b85a"));
    scatter(12, 1, 21, 9, 14.8, .14, flower);
  });

  // Sunset Coast: lighthouse, harbour, beach huts, vineyard, golf, bandstand park and autumn woods.
  district(() => {
    at(-20.7, 13.7, .8, () => {
      ball("#8b8478", .8, 0, 0, 0, 0);
      for (let i = 0; i < 5; i++) disc(i % 2 ? "#ffffff" : "#d83a3a", .46 - i * .05, .5, 0, .7 + i * .5, 0, .41 - i * .05, 14);
      disc("#2d3646", .34, .06, 0, 3, 0);
      disc("#ffe97a", .17, .34, 0, 3.2, 0);
      disc("#d83a3a", .28, .3, 0, 3.52, 0, 0, 14);
    });
    at(-10, 14.4, 1.35, () => {
      // Harbour with jetties and boats.
      for (const x of [-.9, 0, .9]) box("#a8743f", .16, .1, 1.3, x, .1, 0);
      box("#a8743f", 2.2, .1, .2, 0, .1, -.62);
      [[-.45,.3,"#e4572e"],[.45,.1,"#3b6fd6"],[1.2,.5,"#ffd447"]].forEach(([x, z, color]) => at(x, z, 0, () => {
        box(color, .26, .14, .62, 0, .1, 0);
        disc("#ffffff", .02, 1, 0, .6, 0, .02, 6);
        gable("#ffffff", .3, .02, .02, .5, .1, "x", 1.6);
      }));
    });
    at(-17.2, 9.8, 1.2, () => {
      // Beach huts, parasols and loungers.
      ["#ff8a5c","#5cc4d8","#ffd45c","#f58cb8"].forEach((color, i) => at(-.9 + i * .6, -.45, 0, () => {
        box(color, .44, .6, .44, 0, .3, 0);
        gable(color, .24, .42, 0, .68, 0, "z", .8);
        for (const s of [-1, 1]) box("#ffffff", .32, .04, .5, s * .13, .74, 0, 0, 0, -s * .75);
        box("#ffffff", .16, .36, .03, 0, .18, .23);
      }));
      [["#e4572e",-.7],["#3b6fd6",.1],["#2f9e6a",.85]].forEach(([color, x]) => {
        disc("#ffffff", .02, .7, x, .35, .5, .02, 6);
        disc(color, .36, .2, x, .72, .5, 0, 10);
        box("#fff6dc", .2, .03, .5, x + .3, .06, .55);
      });
    });
    at(-13.2, 10.5, .75, () => {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
        ball("#4c8a3a", .13, -.85 + i * .34, .24, -.6 + r * .4, 0);
        ball("#7a3a9a", .06, -.8 + i * .34, .16, -.48 + r * .4, 0);
      }
    }, -.1);
    at(-9, 9.4, .9, () => {
      // Golf club house and flag.
      disc("#ffffff", .02, 1, -.6, .5, .4, .02, 6);
      box("#e4572e", .34, .22, .02, -.43, .9, .4);
      ball("#ffffff", .05, -.2, .06, .5, 0);
      box("#fff6dc", .7, .45, .5, .5, .22, -.5);
      pyramid("#2f7d5a", .6, .3, .5, .6, -.5);
    });
    at(-5, 8.8, 1.1, () => {
      // Bandstand.
      disc("#f2ecdc", 1, .2, 0, .1, 0, 1, 8);
      for (let i = 0; i < 8; i++) disc("#ffffff", .045, .9, Math.cos(i * .785) * .8, .65, Math.sin(i * .785) * .8, .045, 6);
      disc("#1d93a0", 1.1, .55, 0, 1.35, 0, .1, 8);
      ball("#ffd447", .1, 0, 1.7, 0);
      for (let i = 0; i < 3; i++) {
        disc(["#e4572e","#3b6fd6","#f2b01e"][i], .1, .34, -.3 + i * .3, .37, .2, .07, 8);
        ball("#f1c7a5", .08, -.3 + i * .3, .62, .2, 0);
      }
    });
    at(-16.6, 4.6, .95, () => {
      // Antiques village.
      at(-.45, -.1, 0, house("#f1e2c4", "#6b7a52"), .2, .7);
      at(.5, .25, 0, house("#e9c3a0", "#8c4a3a"), -.2, .7);
    });
    at(-2.4, 14.5, 1, () => {
      // Cruise ship on its way out.
      box("#ffffff", 1.9, .3, .55, 0, .22, 0);
      box("#1b3a5c", 1.8, .16, .5, 0, .08, 0);
      box("#ffffff", 1.2, .22, .42, -.05, .48, 0);
      box("#69c7ff", 1.22, .07, .44, -.05, .5, 0);
      box("#ffffff", .8, .18, .36, -.05, .68, 0);
      for (const x of [-.2, .15]) disc("#e4572e", .09, .32, x, .92, 0, .08, 10);
    }, .1);
    // Meadow Cottage, thatched, with a full garden.
    at(-20.9, 2.4, 1, () => {
      house("#fff1d2", "#c9963c")();
      disc("#7a5232", .06, .5, -.85, .25, .3);
      ball("#5bb06a", .34, -.85, .75, .3);
      for (let i = 0; i < 10; i++) ball(["#ff7aa8","#ffd447","#ffffff","#b18bff"][i % 4], .08, -.6 + i * .13, .08, .72 + (i % 2) * .16, 0);
    }, .4, 1.15);
    // Summit Estate on its own hill.
    at(-20.2, -1.1, 1.7, () => {
      disc("#69b456", 1.7, .7, 0, .35, 0, 1.2, 14);
      const wall = "#f4e2b4", roof = "#7a56b8";
      box(wall, 1.6, .9, .8, 0, 1.15, 0);
      box(roof, 1.7, .1, .9, 0, 1.63, 0);
      for (const s of [-1, 1]) {
        disc(wall, .3, 1.5, s * .85, 1.4, .1, .3, 12);
        disc(roof, .38, .7, s * .85, 2.5, .1, 0, 12);
        for (const y of [1.1, 1.6]) box("#ffe59a", .13, .22, .04, s * .85, y, .4);
        box("#ffe59a", .16, .28, .03, s * .4, 1.15, .41);
      }
      box(wall, .5, 1.7, .5, 0, 1.6, -.1);
      pyramid(roof, .42, .8, 0, 2.85, -.1);
      disc("#ffffff", .015, .4, 0, 3.35, -.1);
      box("#ffd447", .3, .16, .02, .17, 3.45, -.1);
      box("#7a4a2c", .26, .42, .04, 0, .92, .41);
    });
    for (const leaf of ["#e08a2a","#cf5a2e","#e2b13c","#b8452e"]) {
      scatter(4, -14, -10.4, 3.8, 6.6, .33, tree(leaf));
      scatter(3, -8, -2.6, 5.6, 11.5, .33, tree(leaf));
    }
    scatter(12, -21.4, -2, 6, 14.7, .3, palm);
    scatter(8, -21.4, -13, -2, 6.4, .33, tree("#5bb06a"));
    sites.push([-9.9, -2.5, 2.6]);
    scatter(8, -13, -6, -7, 1.4, .33, tree("#4f9c4a"));
    scatter(9, 8.6, 13, -6.4, -1, .33, tree("#5bb06a"));
    scatter(16, -13, 13, -6.6, 3.4, .15, flower);
  });

  // A hot-air balloon and boats on the lake.
  district(() => {
    at(-3.4, 4.2, 0, () => {
      const y = 2.4;
      ball("#ff7a4a", .72, 0, y, 0, 2);
      disc("#ffd447", .73, .24, 0, y, 0, .73, 20);
      disc("#ff7a4a", .2, .5, 0, y - .75, 0, .5, 14);
      box("#8a5a34", .28, .22, .28, 0, y - 1.35, 0);
      for (const s of [-1, 1]) box("#5a3a22", .015, .4, .015, s * .12, y - 1.1, 0);
    });
    [[-4.6,-1.6,"#ffffff",.5],[5.9,-3.4,"#ffd447",-.6],[5.2,-.6,"#ff8fb8",1.8],[-3.6,-3.9,"#e4572e",2.4]].forEach(([x, z, sail, turn]) => at(x, z, 0, () => {
      box("#8a5a34", .6, .13, .26, 0, .08, 0);
      disc("#5a3a22", .02, .9, 0, .55, 0, .02, 6);
      gable(sail, .3, .02, .06, .45, 0, "z", 1.5);
    }, turn));
  });

  // Moving parts: windmill sails, the big wheel and the carousel.
  const spinner = (x, y, z, draw) => {
    parts = [];
    draw();
    const holder = kit.group(scene, x, y, z);
    kit.bake(holder, parts);
    return holder;
  };
  const sails = spinner(14.2, 1.75, -8.45, () => {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      box("#7a4a2c", .07, 1.05, .04, -Math.sin(a) * .52, Math.cos(a) * .52, 0, 0, 0, a);
      box("#fff6dc", .24, .8, .02, -Math.sin(a) * .62 + Math.cos(a) * .12, Math.cos(a) * .62 + Math.sin(a) * .12, 0, 0, 0, a);
    }
    ball("#7a4a2c", .1, 0, 0, .04, 0);
  });
  const bigWheel = spinner(8.2, 2, 10, () => {
    const n = 12, r = 1.35;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      for (const z of [-.18, .18]) {
        box("#ffffff", .06, 2 * r * Math.sin(Math.PI / n) + .03, .06, Math.cos(a) * r * .966, Math.sin(a) * r * .966, z, 0, 0, a);
        box("#ffb7d2", r, .035, .035, Math.cos(a) * r / 2, Math.sin(a) * r / 2, z, 0, 0, a);
      }
      box(["#e4572e","#ffd447","#3b6fd6","#4cb86a","#ff6fa8","#8a4fd0"][i % 6], .28, .24, .3, Math.cos(a + .26) * r, Math.sin(a + .26) * r, 0);
    }
    disc("#d0609c", .16, .5, 0, 0, 0, .16, 14, Math.PI / 2);
  });
  const carousel = spinner(11.4, .02, 14.2, () => {
    disc("#ffd447", .95, .14, 0, .07, 0, .95, 20);
    disc("#ffffff", .12, 1.1, 0, .6, 0);
    for (let i = 0; i < 10; i++) add(new T.CylinderGeometry(0, 1.05, .5, 1, 1, true, i * Math.PI / 5, Math.PI / 5), i % 2 ? "#ffffff" : "#ff6fa8", 0, 1.35, 0);
    disc("#ff6fa8", 1.02, .1, 0, 1.08, 0, 1.02, 20);
    ball("#ffd447", .1, 0, 1.65, 0);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.cos(a) * .68, z = Math.sin(a) * .68, coat = ["#ffffff","#69c7ff","#b18bff"][i % 3];
      disc("#ffd447", .015, .95, x, .6, z, .015, 5);
      box(coat, .12, .14, .32, x, .5 + (i % 2) * .14, z, 0, -a);
      box(coat, .08, .18, .1, x + Math.sin(a) * .16, .62 + (i % 2) * .14, z - Math.cos(a) * .16, 0, -a);
    }
  });
  function run(ms) {
    sails.rotation.z = -ms * .0011;
    bigWheel.rotation.z = ms * .0004;
    carousel.rotation.y = ms * .0007;
  }
  return { run, sites };
}
