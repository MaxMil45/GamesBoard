// The city around the Oligopoly board. The board is an island: a lamp-lit promenade, then dark water with boats,
// then a riverside road and a city at night. Everything is worked out from a fixed seed, so it never changes.
// Buildings share one mesh for their windows and one for their dark parts, so the whole city costs a few draw calls.
// `half` is the distance from the middle of the board to the edge of its frame.
// It pauses now and then (yield), so that building it never holds up the page.
function* oligopolyMetropolis(kit, half) {
  const T = TableThree, { scene, group, box, print, decal, bake, tv } = kit;
  const low = document.body.classList.contains("low-power") || localStorage.getItem("gamesboard:quality") === "Low";
  const QUAY = half + 2.7, BANK = QUAY + 4.6, TOWN = BANK + 1.9, PITCH = 4.4, FLOOR = -1.55;
  let seed = 90210;
  const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647), pick = list => list[Math.floor(rnd() * list.length)];
  const root = group(scene);
  const warm = "#ffc877", cool = "#8fd8ff", rose = "#ff5d8f", gold = "#c9a56a";
  const glow = color => new T.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:2.6 });
  // Parts of the same kind are gathered here and joined at the end.
  const solids = [], lights = new Map();
  const solid = (color, w, h, d, x, y, z, turn) => solids.push({ shape:kit.block(w, h, d), color, x, y, z, turn });
  const round = (color, r, h, x, y, z, top = r, sides = 12, turn) => solids.push({ shape:new T.CylinderGeometry(top, r, h, tv ? Math.min(sides, 6) : sides), color, x, y, z, turn });
  const strip = (color, w, h, d, x, y, z, turn) => {
    if (!lights.has(color)) lights.set(color, []);
    lights.get(color).push({ shape:kit.block(w, h, d), color, x, y, z, turn });
  };
  const bulb = (color, size, x, y, z) => strip(color, size, size, size, x, y, z);
  // A point given for the south side, turned to side k.
  const turned = (k, x, z) => [[x, z], [-z, x], [-x, -z], [z, -x]][k];
  const selfLit = (mat, power, extra) => Object.assign(mat, { emissive:new T.Color("#ffffff"), emissiveMap:mat.map, emissiveIntensity:power, ...extra });

  // Every block of the town. The four corners belong to the big sights.
  const span = 150, blocks = [], sights = [[1, 1], [1, -1], [-1, -1], [-1, 1]], sightAt = TOWN + 5.6;
  for (let gx = -16; gx <= 16; gx++) for (let gz = -16; gz <= 16; gz++) {
    const x = gx * PITCH, z = gz * PITCH, r = Math.max(Math.abs(x), Math.abs(z));
    if (r < TOWN + PITCH / 2 || r > (tv ? 56 : span / 2 - 4)) continue;
    if (sights.some(([sx, sz]) => Math.abs(x - sx * sightAt) < 7 && Math.abs(z - sz * sightAt) < 7)) continue;
    blocks.push({ x, z, r, park:rnd() < .09 });
  }

  // The ground seen from above: water, streets full of headlights, and dark blocks.
  function pool(ctx, x, y, r, color, strength) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color + strength);
    light.addColorStop(1, color + "00");
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // Traffic as a long exposure sees it: white one way, red the other.
  function trails(ctx, reach, y, wide) {
    for (const [side, color] of [[-1, "#ffe2b0"], [1, "#ff4a4a"]]) for (let x = -reach + rnd() * 3; x < reach;) {
      const dash = .5 + rnd() * 3.4, off = side * wide * (.16 + rnd() * .16);
      ctx.fillStyle = color;
      ctx.globalAlpha = .25 + rnd() * .6;
      ctx.fillRect(x, y + off, Math.min(dash, reach - x), .05 + rnd() * .06);
      x += dash + .6 + rnd() * 4;
    }
    ctx.globalAlpha = 1;
  }
  const square = (ctx, r, color) => {
    ctx.beginPath();
    ctx.roundRect(-r, -r, 2 * r, 2 * r, 1.2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  function* plan(ctx, size, wide) {
    seed = 4711;
    ctx.scale(size / wide, size / wide);
    ctx.translate(wide / 2, wide / 2);
    ctx.fillStyle = "#1a1d2b";
    ctx.fillRect(-wide / 2, -wide / 2, wide, wide);
    for (const flip of [0, 1]) for (let i = -17; i <= 17; i++) {
      const at = (i + .5) * PITCH;
      ctx.save();
      if (flip) ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#3a2f33";
      ctx.fillRect(-span / 2, at - .5, span, 1);
      for (let x = -span / 2; x < span / 2; x += tv ? 2.9 : 1.45) pool(ctx, x, at, tv ? 1.1 : .75, "#ffb95e", "66");
      trails(ctx, span / 2, at, 1);
      ctx.restore();
      yield;
    }
    for (const { x, z, park } of blocks) {
      ctx.fillStyle = park ? "#17362f" : "#262a3a";
      ctx.fillRect(x - 1.7, z - 1.7, 3.4, 3.4);
    }
    ctx.fillStyle = "#1d2433";
    for (const [sx, sz] of sights) ctx.fillRect(sx * sightAt - 6.4, sz * sightAt - 6.4, 12.8, 12.8);
    // The riverside road is the brightest.
    square(ctx, TOWN, "#30303f");
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      for (let x = -TOWN; x < TOWN; x += 1.1) pool(ctx, x, BANK + .3, 1.1, "#ffcf8a", "8a");
      for (let n = 0; n < 3; n++) trails(ctx, TOWN - 1, BANK + 1, 1.7);
      yield;
    }
    // Water, with the lights of both banks drawn out across it.
    square(ctx, BANK, "#0d273e");
    ctx.save();
    ctx.clip();
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      // Each light on a bank leaves a column of short ripples that fades as it nears the middle.
      for (let x = -BANK; x < BANK; x += .5 + rnd() * .9) for (const near of [0, 1]) {
        if (near && Math.abs(x) > QUAY) continue;
        ctx.fillStyle = near ? warm : pick([warm, warm, warm, cool, rose, "#ffe9c9", "#6d8cff"]);
        const reach = near ? 1.5 : 1.4 + rnd() * 2.2, wide = .08 + rnd() * .16;
        for (let far = 0; far < reach; far += (.03 + rnd() * .07) * (tv ? 2.5 : 1)) {
          ctx.globalAlpha = .22 * (1 - far / reach) ** 1.4 * (.5 + rnd() * .5);
          const w = wide * (.6 + rnd() * 2);
          ctx.fillRect(x - w / 2 + (rnd() - .5) * .08, near ? QUAY + far : BANK - far, w, .025);
        }
      }
      ctx.fillStyle = "#9fd2ff";
      for (let n = 0; n < (tv ? 300 : 900); n++) {
        ctx.globalAlpha = .02 + rnd() * .06;
        ctx.fillRect((rnd() * 2 - 1) * BANK, QUAY + rnd() * (BANK - QUAY), .3 + rnd() * .9, .03);
      }
      yield;
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  const lay = (pixels, wide, y) => decal(root, selfLit(print(pixels, pixels, ctx => plan(ctx, pixels, wide), { tv:.5 }), .75, { roughness:.5 }), wide, wide, 0, y, 0);
  lay(low ? 1024 : 2048, span, FLOOR - .02);
  lay(low ? 2048 : tv ? 3072 : 4096, 2 * (TOWN + 10), FLOOR);
  seed = 1933;

  // The island: a stepped quay with a promenade of inlaid stone round the board.
  box(root, "#1b1f2c", 2 * QUAY, 1.2, 2 * QUAY, 0, FLOOR + .55, 0, .12);
  box(root, "#3a4055", 2 * QUAY - .3, .16, 2 * QUAY - .3, 0, -.46, 0, .05);
  const pixels = low ? 1024 : 2048;
  const walk = print(pixels, pixels, ctx => {
    ctx.scale(pixels / (2 * QUAY), pixels / (2 * QUAY));
    ctx.translate(QUAY, QUAY);
    ctx.fillStyle = "#2b3042";
    ctx.fillRect(-QUAY, -QUAY, 2 * QUAY, 2 * QUAY);
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      for (let i = 0; i * .55 < 2 * QUAY; i++) for (let row = 0; row < 5; row++) {
        ctx.fillStyle = (i + row) % 2 ? "#2f3447" : "#2a2f41";
        ctx.fillRect(i * .55 - QUAY, half + row * .55, .52, .52);
      }
      ctx.fillStyle = gold;
      for (const at of [half + .32, QUAY - .38]) ctx.fillRect(-at, at, 2 * at, .05);
      for (let x = -half; x <= half; x += 2.36) pool(ctx, x, QUAY - .75, 1.5, "#ffcf8a", "b0");
    }
  });
  decal(root, selfLit(walk, .35, { roughness:.55 }), 2 * QUAY - .4, 2 * QUAY - .4, 0, -.375, 0);
  for (let k = 0; k < 4; k++) {
    for (let x = -half; x <= half; x += 2.36) {
      const [px, pz] = turned(k, x, QUAY - .55), [tx, tz] = turned(k, x + 1.18, QUAY - .95);
      round("#0d0f17", .035, 1.05, px, .15, pz, .025, 6);
      bulb(warm, .13, px, .72, pz);
      // Clipped trees in stone tubs stand between the lamps.
      if (x + 1.18 > half) continue;
      solid("#565a68", .3, .2, .3, tx, -.28, tz);
      round("#3a2c26", .03, .4, tx, 0, tz, .03, 6);
      solids.push({ shape:new T.DodecahedronGeometry(.25, tv ? 0 : 2), color:"#1b4a3c", x:tx, y:.32, z:tz });
    }
    // A line of light along the water's edge.
    const long = 2 * QUAY - .5, across = k % 2, [ex, ez] = turned(k, 0, QUAY + .01);
    strip(cool, across ? .03 : long, .035, across ? long : .03, ex, -.62, ez);
  }

  // One picture of lit windows covers every building. It is eight units tall and repeats.
  const F = low ? 512 : 1024;
  const facade = print(F, F, ctx => {
    const cells = 40, cell = F / cells;
    ctx.fillStyle = "#141926";
    ctx.fillRect(0, 0, F, F);
    for (let y = 0; y < cells; y++) {
      const awake = rnd();
      for (let x = 0; x < cells; x++) {
        const on = rnd() < .16 + awake * .42;
        ctx.fillStyle = pick(on ? ["#ffd591", "#ffc56b", "#ffe8c2", "#ffb558", "#bfe3ff", "#e9f3ff"] : ["#1c2333", "#202a3d", "#181e2c"]);
        ctx.globalAlpha = on ? .45 + rnd() * .55 : 1;
        ctx.fillRect((x + .14) * cell, (y + .2) * cell, cell * .72, cell * .56);
        ctx.globalAlpha = 1;
      }
    }
  }, { now:true });
  facade.map.wrapS = facade.map.wrapT = T.RepeatWrapping;
  selfLit(facade, .85, { roughness:.32, metalness:.35 });
  const walls = { position:[], normal:[], uv:[] };
  function windows(x, y, z, w, h, d) {
    const shift = Math.floor(rnd() * 40) / 40, lift = Math.floor(rnd() * 40) / 40, X = w / 2, Z = d / 2;
    for (const [ax, az, bx, bz, nx, nz, long] of [[-X, Z, X, Z, 0, 1, w], [X, Z, X, -Z, 1, 0, d], [X, -Z, -X, -Z, 0, -1, w], [-X, -Z, -X, Z, -1, 0, d]]) {
      const u = Math.max(1, Math.round(long * 5)) / 40, v = Math.max(1, Math.round(h * 5)) / 40;
      for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        walls.position.push(x + ax + (bx - ax) * s, y + h * t, z + az + (bz - az) * s);
        walls.normal.push(nx, 0, nz);
        walls.uv.push(shift + u * s, lift + v * t);
      }
    }
  }
  // A tower of one to three stages, each set back from the one below. The tall ones have a lit crown or a mast.
  function tower(x, z, w, d, h) {
    const style = rnd(), stages = h < 2.4 ? [1] : h < 5 ? [.68, .32] : [.5, .32, .18];
    let y = FLOOR, wide = w, deep = d;
    for (const share of stages) {
      windows(x, y, z, wide, h * share, deep);
      y += h * share;
      solid(pick(["#2a3044", "#333a52", "#242938"]), wide + .06, .08, deep + .06, x, y + .02, z);
      if (h > 5 && style > (tv ? .7 : .55)) for (const s of [-1, 1]) {
        const trim = style > .8 ? cool : warm;
        strip(trim, wide + .08, .035, .03, x, y + .05, z + s * (deep / 2 + .03));
        strip(trim, .03, .035, deep + .08, x + s * (wide / 2 + .03), y + .05, z);
      }
      wide *= .74;
      deep *= .74;
    }
    if (h > 6 && style < .55) {
      round("#2a3044", .05, h * .22, x, y + h * .11, z, .015, 6);
      bulb("#ff3b3b", .12, x, y + h * .22, z);
    } else if (h < 3 && !(tv && Math.max(Math.abs(x), Math.abs(z)) > TOWN + 7)) {
      // Plant on the low roofs, which the close camera looks down on.
      solid("#3a4055", w * .26, .16, d * .2, x - w * .16, y + .12, z + d * .14);
      solid("#454c66", w * .14, .24, d * .14, x + w * .22, y + .14, z - d * .2);
      if (rnd() < .3) strip(pick([rose, cool, "#7dffce"]), w * .6, .18, .04, x, y + .22, z + d / 2);
    }
  }
  yield;
  let raised = 0;
  for (const { x, z, r, park } of blocks) {
    if (++raised % 60 === 0) yield;
    if (park) {
      for (let i = 0; i < 9; i++) round(pick(["#163e34", "#1d4d3f", "#12332c"]), .26 + rnd() * .16, .5 + rnd() * .4, x + (rnd() - .5) * 3, FLOOR + .3, z + (rnd() - .5) * 3, .05, 7);
      bulb(warm, .1, x, FLOOR + .5, z);
      continue;
    }
    // Low along the river, so nothing hides the board, with tall centres further out.
    const away = r - TOWN, peak = Math.exp(-((x - 8) ** 2 + (Math.abs(z) - 52) ** 2) / 500) + Math.exp(-((Math.abs(x) - 54) ** 2 + (z + 6) ** 2) / 420);
    const most = away < 9 ? 1.9 : away < 15 ? 3.2 : 4.5 + 10 * Math.min(1, peak);
    // Far out a TV gets one building to a block: they are small, dim and half in the haze.
    if (away > 15 && (rnd() < .5 || tv)) tower(x, z, 2.2 + rnd(), 2.2 + rnd(), most * (.6 + rnd() * .4));
    else for (const dx of [-.85, .85]) for (const dz of [-.85, .85]) if (rnd() < .93)
      tower(x + dx, z + dz, 1.15 + rnd() * .4, 1.15 + rnd() * .4, .7 + most * (.2 + rnd() * .7));
  }

  yield;
  const place = ([sx, sz]) => [sx * (sightAt - 1), sz * (sightAt - 1)];
  // South-east: an observation wheel, all lights.
  function wheel([x, z]) {
    const y = FLOOR + 4.1, R = 3.5, face = -Math.PI / 4;
    const at = (a, r, off = 0) => [x + Math.cos(a) * r * Math.cos(face) + off * Math.sin(face), y + Math.sin(a) * r, z - Math.cos(a) * r * Math.sin(face) + off * Math.cos(face)];
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * 2 * Math.PI;
      for (const off of [-.16, .16]) strip(i % 4 ? "#b07bff" : cool, .57, .05, .05, ...at(a, R, off), [0, face, a + Math.PI / 2]);
      if (i % 2) continue;
      solid("#e9eefb", .3, .26, .34, ...at(a, R + .28));
      bulb(warm, .16, ...at(a, R + .28, .14));
      if (i % 4 === 0) solid("#8f98b8", 2 * R, .025, .025, ...at(a, 0), [0, face, a]);
    }
    for (const side of [-1, 1]) for (const lean of [-1, 1]) solid("#dfe5f7", .12, 4.4, .12, ...at(-Math.PI / 2 + lean * .3, 2.05, side * .3), [0, face, lean * .3]);
    windows(x + 2.6, FLOOR, z + 2.6, 5, 1, 2.2);
    solid("#333a52", 5.1, .1, 2.3, x + 2.6, FLOOR + 1.04, z + 2.6);
  }
  // North-east: a stadium on match night.
  function stadium([x, z]) {
    const n = 44;
    for (let tier = 0; tier < 4; tier++) for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * 2 * Math.PI, rx = 3.1 + tier * .42, rz = 2.4 + tier * .42, turn = [0, Math.atan2(Math.cos(a) / rx, Math.sin(a) / rz), 0];
      solid(["#43507a", "#3b4669", "#343d5b", "#cdd6ee"][tier], .56 + tier * .05, .5 + tier * .4, .4, x + Math.cos(a) * rx, FLOOR + .25 + tier * .2, z + Math.sin(a) * rz, turn);
      if (tier === 3) strip("#7de0ff", .7, .05, .05, x + Math.cos(a) * (rx + .23), FLOOR + 1.35, z + Math.sin(a) * (rz + .23), turn);
    }
    strip("#2fae62", 4.3, .04, 2.9, x, FLOOR + .06, z);
    for (const s of [-1, 0, 1]) strip("#eafff0", .04, .045, 2.7, x + s * 2, FLOOR + .065, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      solid("#59627f", .1, 3, .1, x + sx * 3.6, FLOOR + 1.5, z + sz * 3.1);
      strip("#ffffff", .7, .34, .08, x + sx * 3.6, FLOOR + 3.05, z + sz * 3.1, [0, sx * sz * Math.PI / 4, 0]);
    }
  }
  // North-west: an opera house of white shells on the waterfront.
  function opera([x, z]) {
    solid("#4a5168", 8.4, .5, 6.4, x, FLOOR + .25, z);
    solid("#5a627c", 7.6, .3, 5.6, x, FLOOR + .6, z);
    for (const row of [0, 1]) for (let i = 0; i < 4; i++) {
      const size = [1.5, 1.95, 1.6, 1.05][i], sx = x - 2.8 + i * 1.75 + row * .3, dz = row ? 1.35 : -1.35;
      const shell = kit.disc(root, "#eef1fa", size * .72, size * 1.9, sx, FLOOR + .75 + size * .72, z + dz, .02, 24);
      shell.scale.z = .62;
      shell.rotation.z = -.42;
    }
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) bulb(warm, .1, x - 4 + i * .73, FLOOR + .58, z + s * 3.1);
  }
  // South-west: a container port with cranes.
  function port([x, z]) {
    const crates = ["#b8452f", "#1f6f8f", "#c98a1c", "#3c7d55", "#7a4a9c", "#8b93a8"];
    for (let i = 0; i < 42; i++) for (let up = Math.floor(rnd() * 3); up >= 0; up--) solid(pick(crates), .9, .33, .4, x - 3.4 + i % 7 * 1.1, FLOOR + .17 + up * .35, z + 1.1 + Math.floor(i / 7) * .56);
    for (const dx of [-3, 0, 3]) {
      for (const a of [-.55, .55]) for (const b of [-.6, .6]) solid("#e0662c", .1, 3, .1, x + dx + a, FLOOR + 1.5, z - 1 + b);
      solid("#e0662c", 1.3, .16, 1.4, x + dx, FLOOR + 3, z - 1);
      solid("#e0662c", .18, .16, 6, x + dx, FLOOR + 3.2, z - 2.6);
      solid("#e0662c", .1, 1.2, .1, x + dx, FLOOR + 3.8, z - .9);
      bulb("#ff3b3b", .13, x + dx, FLOOR + 4.45, z - .9);
      bulb("#ffffff", .16, x + dx, FLOOR + 3.05, z - 3.6);
    }
  }
  [wheel, stadium, opera, port].forEach((build, i) => build(place(sights[i])));

  // On the water. A vessel is drawn along +x and points along its own stretch of river.
  function vessel(k, along, off, make) {
    const [x, z] = turned(k, along, (QUAY + BANK) / 2 + off), angle = -k * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
    const put = part => (color, w, h, d, dx, y, dz = 0) => part(color, w, h, d, x + dx * c + dz * s, FLOOR + y, z - dx * s + dz * c, [0, angle, 0]);
    make(put(solid), put(strip));
  }
  const white = "#eef1f8", cabin = "#ffdca0";
  const ferry = (hull, light) => {
    hull("#101622", 3.6, .3, .95, 0, .15); hull(white, 3.5, .1, .9, 0, .34);
    light(cabin, 2.7, .14, .74, -.1, .46); hull(white, 2.8, .06, .8, -.1, .56);
    light(cabin, 1.9, .13, .6, -.15, .65); hull(white, 2, .06, .66, -.15, .75);
    hull("#c8343c", .22, .4, .22, -.6, .95); light("#7dff9a", .09, .09, .09, 1.6, .5, .4); light("#ff3b3b", .09, .09, .09, 1.6, .5, -.4);
  };
  const yacht = (hull, light) => {
    hull(white, 1.3, .16, .36, 0, .1); hull("#7b5436", 1, .03, .26, 0, .2); hull(white, .03, 1.7, .03, .05, 1);
    for (let i = 0; i < 7; i++) { hull("#f7f8fc", .56 - i * .075, .2, .012, -.25 + i * .035, .42 + i * .2); hull("#dfe5f7", .4 - i * .052, .18, .012, .3 - i * .026, .38 + i * .18); }
    light(warm, .08, .08, .08, .05, 1.88);
  };
  const launch = (hull, light) => { hull("#7a2430", 1, .16, .32, 0, .1); hull("#d9b98a", .5, .05, .26, .12, .2); light(cabin, .3, .12, .24, -.2, .26); light("#ffffff", .08, .08, .08, .5, .24); };
  const liner = (hull, light) => {
    hull("#0f1a2e", 6.4, .5, 1.3, 0, .25); hull(white, 6, .12, 1.24, 0, .55);
    for (let i = 0; i < 3; i++) { light(cabin, 4.6 - i * .9, .15, 1.04 - i * .14, -.2 - i * .1, .69 + i * .24); hull(white, 4.8 - i * .9, .08, 1.12 - i * .14, -.2 - i * .1, .81 + i * .24); }
    hull("#d9a13a", .5, .5, .4, -1, 1.55); light("#ff3b3b", .09, .09, .09, 2.8, .75);
  };
  for (const [k, along, off, make] of [[0, -10, .5, ferry], [0, 3.2, -1.1, yacht], [0, 5.4, -1.2, yacht], [0, 12.6, .8, launch], [0, -3, 1.4, launch],
    [1, -7, .3, liner], [1, 6.5, -1, launch], [1, 12, .6, yacht], [2, -11, 0, yacht], [2, -2, .7, ferry], [2, 9, -1.1, launch], [2, 13.5, .9, yacht],
    [3, -12, -.9, launch], [3, -4, .8, yacht], [3, 8.5, .2, liner]]) vessel(k, along, off, make);

  // Four bridges, near the ends of the sides so they stay out of the way.
  for (let k = 0; k < 4; k++) {
    const along = k % 2 ? 15.5 : -15.5, across = k % 2, long = BANK - QUAY + .9, start = QUAY - .3;
    const beam = (part, color, wide, tall, x, y, off = long / 2, reach = long) => {
      const [px, pz] = turned(k, x, start + off);
      part(color, across ? reach : wide, tall, across ? wide : reach, px, y, pz);
    };
    beam(solid, "#4a5168", 1.1, .12, along, -.62);
    for (const s of [-1, 1]) {
      beam(strip, warm, .04, .05, along + s * .54, -.52);
      for (const off of [1.4, long - 1.4]) {
        beam(solid, "#e8ecf7", .13, 2.4, along + s * .5, .3, off, .13);
        beam(strip, "#ff3b3b", .09, .09, along + s * .5, 1.54, off, .09);
      }
      // The main cable hangs between the pylons as short straight pieces, with hangers down to the deck.
      const drop = u => .1 + 1.3 * (2 * u - 1) ** 2, inner = long - 2.8;
      for (let i = 0; i <= 10; i++) beam(solid, "#cdd5ea", .03, drop(i / 10) + .55, along + s * .5, (drop(i / 10) - .55) / 2, 1.4 + inner * i / 10, .03);
      for (let i = 0; i < 24; i++) beam(strip, "#ffe9c9", .04, .04, along + s * .5, drop((i + .5) / 24), 1.4 + inner * (i + .5) / 24, .1);
    }
  }

  const Geometry = Object.getPrototypeOf(T.BoxGeometry), Attribute = Object.getPrototypeOf(new T.BoxGeometry().attributes.position.constructor);
  const whole = new Geometry();
  for (const [name, values] of Object.entries(walls)) whole.setAttribute(name, new Attribute(new Float32Array(values), name === "uv" ? 2 : 3));
  // Nothing out here needs a shadow of its own, so the sun's shadows are kept for the board.
  const quiet = mesh => { mesh.castShadow = mesh.receiveShadow = false; };
  quiet(kit.mesh(root, whole, facade, 0, 0, 0));
  yield;
  quiet(bake(root, solids));
  yield;
  for (const [color, list] of lights) quiet(bake(root, list, glow(color)));

  // The board's own frame: black lacquer with two lines of brass.
  const lacquer = new T.MeshStandardMaterial({ color:"#11141d", roughness:.42, metalness:.2 }), brass = new T.MeshStandardMaterial({ color:gold, roughness:.25, metalness:.95 });
  const S = 2 * half;
  box(scene, lacquer, S, .5, S, 0, -.24, 0, .1);
  box(scene, brass, S + .04, .045, S + .04, 0, -.13, 0, .02);
  box(scene, brass, S - .44, .04, S - .44, 0, 0, 0, .02);
}
