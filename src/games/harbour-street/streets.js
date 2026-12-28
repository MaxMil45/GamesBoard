// Street life round the Oligopoly board. An empty lot is quiet. The first house brings a few people out, every
// further house brings more, and a hotel fills its block. The road round the middle gets busier with them.
// Everyone is worked out from the clock alone, so a slow screen skips ahead and nobody has to be remembered.
// Each kind of figure is one mesh with many places, so the whole crowd costs a handful of draw calls.
// `place(i)` gives a space's plot: its middle, its half width and depth, and the way it faces.
function oligopolyStreets(kit, { board, points, place, quay }) {
  const T = TableThree, { tv, bake, disc } = kit;
  const low = document.body.classList.contains("low-power") || localStorage.getItem("gamesboard:quality") === "Low";
  const share = tv || low ? .55 : 1;
  // People by houses, 0 to 5 (a hotel): on the plot, on the pavement behind it and on the promenade in front.
  const ON_PLOT = [0, 2, 4, 6, 8, 12], BEHIND = [0, 1, 2, 3, 4, 6], IN_FRONT = [0, 1, 2, 2, 3, 5];
  const ROAD = 9.42, LANE = .3, WALK = 10.2, CORNER = 1.3;
  let seed = 5150;
  const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647), pick = list => list[Math.floor(rnd() * list.length)];

  // ---- The figures ----
  const block = kit.block, tube = (top, r, h, sides) => new T.CylinderGeometry(top, r, h, tv ? Math.min(sides, 5) : sides);
  const figure = (parts, material) => {
    const model = bake(kit.scene, parts, material);
    model.removeFromParent();
    return model.geometry;
  };
  const cloth = new T.MeshStandardMaterial({ vertexColors:true, roughness:.8 });
  // White takes the colour of whoever wears it; the dark parts stay dark.
  const torso = figure([
    { shape:tube(.034, .05, .125, 8), color:"#ffffff", x:0, y:.182, z:0 },
    { shape:tube(.02, .036, .02, 8), color:"#ffffff", x:0, y:.254, z:0 },
    { shape:block(.018, .1, .022), color:"#d8d8d8", x:-.052, y:.185, z:0, turn:[0, 0, -.2] },
    { shape:block(.018, .1, .022), color:"#d8d8d8", x:.052, y:.185, z:0, turn:[0, 0, .2] },
    { shape:tube(.075, .075, .004, 10), color:"#0b0d14", x:0, y:.004, z:0 },
  ]);
  const head = figure([
    { shape:new T.DodecahedronGeometry(.042, tv ? 0 : 1), color:"#ffffff", x:0, y:.3, z:0 },
    { shape:new T.DodecahedronGeometry(.041, tv ? 0 : 1), color:"#4a3428", x:0, y:.313, z:-.02 },
  ]);
  const leg = figure([{ shape:block(.026, .125, .03), color:"#ffffff", x:0, y:-.06, z:0 }, { shape:block(.028, .02, .046), color:"#16181f", x:0, y:-.118, z:.008 }]);
  const wheel = (x, z) => ({ shape:tube(.052, .052, .03, 10), color:"#0c0d12", x, y:.052, z, turn:[0, 0, Math.PI / 2] });
  const wheels = (x, z) => [wheel(-x, -z), wheel(x, -z), wheel(-x, z), wheel(x, z)];
  const car = figure([
    { shape:new T.RoundedBoxGeometry(.27, .1, .6, 1, .03), color:"#ffffff", x:0, y:.1, z:0 },
    { shape:new T.RoundedBoxGeometry(.235, .085, .3, 1, .03), color:"#1b2230", x:0, y:.18, z:-.03 },
    { shape:block(.2, .012, .22), color:"#ffffff", x:0, y:.224, z:-.03 },
    ...wheels(.125, .18)]);
  const bus = figure([
    { shape:new T.RoundedBoxGeometry(.31, .16, 1.02, 1, .025), color:"#ffffff", x:0, y:.13, z:0 },
    { shape:block(.315, .085, .96), color:"#ffd48a", x:0, y:.25, z:0 },
    { shape:new T.RoundedBoxGeometry(.31, .05, 1.02, 1, .02), color:"#ffffff", x:0, y:.31, z:0 },
    ...[-.33, -.11, .11, .33].map(z => ({ shape:block(.32, .09, .02), color:"#ffffff", x:0, y:.25, z })),
    ...wheels(.14, .32)]);
  const glow = (color, power) => new T.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:power });
  const pair = (z, y, x, color) => [-x, x].map(at => ({ shape:block(.05, .03, .02), color, x:at, y, z }));
  // Headlights lie on the road as a soft fan of light.
  const beamPrint = kit.print(64, 96, ctx => {
    const image = ctx.createImageData(64, 96);
    for (let y = 0; y < 96; y++) for (let x = 0; x < 64; x++) {
      const far = 1 - y / 95, spread = .16 + far * .8, off = Math.abs(x - 31.5) / 31.5 / spread;
      image.data.set([255, 224, 170, 200 * Math.max(0, 1 - off * off) * (1 - far) ** 1.5 * Math.min(1, far * 9)], (y * 64 + x) * 4);
    }
    ctx.putImageData(image, 0, 0);
  }, { tv:1 });
  Object.assign(beamPrint, { transparent:true, depthWrite:false, emissive:new T.Color("#ffffff"), emissiveMap:beamPrint.map, emissiveIntensity:.9 });
  const flat = new T.Mesh(new T.PlaneGeometry(.62, 1.1), beamPrint);
  // `print` draws top to bottom and the fan opens forwards, along +z.
  const fan = flat.geometry, spots = fan.attributes.position;
  for (let k = 0; k < spots.count; k++) spots.setXYZ(k, spots.getX(k), .012, spots.getY(k) + .82);
  for (let k = 0; k < fan.attributes.normal.count; k++) fan.attributes.normal.setXYZ(k, 0, 1, 0);
  fan.setIndex([0, 1, 2, 2, 1, 3]);

  // ---- Who lives where ----
  // Everyone has a path (a rounded loop), a place on it, a pace and an outfit. `from` is how developed the space
  // must be before they come out.
  const coats = ["#e4572e", "#f3a712", "#2fa4a0", "#4f7cff", "#d94f8c", "#8a5bd6", "#f1efe6", "#7ab648", "#c23b3b", "#3e5c9a", "#ffce5c", "#e9e2d0"];
  const skins = ["#f2cda9", "#e0ac7e", "#c58a5c", "#a06a46", "#74492f"], trousers = ["#232a3d", "#3a4666", "#5b4636", "#1c1f29", "#6a6f7d"];
  const people = [], cars = [];
  const person = (space, from, path) => people.push({ space, from, path, at:rnd() * path.long, way:rnd() < .5 ? 1 : -1, pace:.17 + rnd() * .15,
    aside:(rnd() - .5) * path.wide, drift:rnd() * 7, size:.92 + rnd() * .22, coat:pick(coats), skin:skins[people.length * 7 % 5], legs:pick(trousers), came:-1 });
  // A rectangle of half size a by b round (x, z), turned to face a side, with its corners cut round.
  function loop(x, z, a, b, turn, y, wide, r = .16) {
    const c = Math.cos(turn), s = Math.sin(turn), sides = [2 * (a - r), 2 * (b - r)], bend = Math.PI / 2 * r;
    return { y, wide, long:2 * (sides[0] + sides[1]) + 4 * bend, spot(d, aside, out) {
      d = (d % this.long + this.long) % this.long;
      let k = 0;
      while (d > sides[k % 2] + bend) d -= sides[k++ % 2] + bend;
      const [w, h] = k % 2 ? [b, a] : [a, b], straight = d <= sides[k % 2], angle = straight ? 0 : (d - sides[k % 2]) / r;
      // Along the near edge first, then turning; each further edge is the same, a quarter turn on.
      let px = straight ? -w + r + d : w - r + Math.sin(angle) * (r + aside), pz = straight ? h + aside : h - r + Math.cos(angle) * (r + aside);
      const q = [[px, pz], [pz, -px], [-px, -pz], [-pz, px]][k % 4], dir = Math.PI / 2 + angle + k * Math.PI / 2;
      out.x = x + q[0] * c + q[1] * s;
      out.z = z - q[0] * s + q[1] * c;
      out.turn = dir + turn;
    } };
  }
  points.forEach((point, i) => {
    const b = board[i];
    if (i % 10 === 0 || !b.price || b.kind === "utility") return;
    const { x, z, a, d, turn, ox, oz } = place(i), away = point.side % 2 ? Math.abs(x) : Math.abs(z);
    const across = far => [x - ox * (away - far), z - oz * (away - far)];
    const plot = loop(x, z, a - .13, d - .15, turn, .1, .1), behind = loop(...across(WALK), a + .5, .07, turn, .03, .02, .06);
    const front = loop(...across(quay), a + 1.1, .36, turn, -.37, .3, .3);
    for (const [path, counts] of [[plot, ON_PLOT], [behind, BEHIND], [front, IN_FRONT]])
      for (let level = 1; level < 6; level++) for (let n = counts[level - 1]; n < counts[level]; n++)
        if (share === 1 || n < 2 || rnd() < share) person(i, level, path);
  });
  // The road is one-way, in the direction of play, with two lanes.
  const lanes = [-LANE, LANE].map(off => loop(0, 0, ROAD + off, ROAD + off, 0, .03, 0, CORNER + off));
  const MOST = tv || low ? 18 : 36, paints = ["#e9edf5", "#d23c3c", "#2f6fd6", "#f2b233", "#1f2638", "#39a37a", "#8c94a8", "#e9edf5", "#ff7a3d"];
  for (let n = 0; n < MOST; n++) {
    const lane = lanes[n % 2], isBus = n % 9 === 4;
    // Cars in a lane share one speed, so none drives through another, and each rolls a little within its gap.
    // Newcomers fill the widest gaps first: halves, then quarters.
    let k = n >> 1, spread = 0;
    for (let step = .5; k; k >>= 1, step /= 2) if (k & 1) spread += step;
    cars.push({ lane, bus:isBus, at:(spread + n % 2 * .07) * lane.long, pace:n % 2 ? .95 : 1.2, drift:rnd() * 7, color:isBus ? "#c8313a" : pick(paints), came:-1 });
  }

  const coaches = cars.filter(c => c.bus), saloons = cars.filter(c => !c.bus);
  const crowd = {
    torso:kit.troop(torso, cloth, people.length), head:kit.troop(head, cloth, people.length), leg:kit.troop(leg, cloth, people.length * 2),
    car:kit.troop(car, new T.MeshStandardMaterial({ vertexColors:true, roughness:.32, metalness:.25 }), saloons.length), bus:kit.troop(bus, cloth, coaches.length),
    front:kit.troop(figure([...pair(.305, .1, .09, "#fff")]), glow("#fff0cf", 2.6), cars.length),
    back:kit.troop(figure([...pair(-.305, .11, .09, "#fff")]), glow("#ff2f2f", 1.9), cars.length),
    shade:kit.troop(figure([{ shape:block(.33, .004, .68), color:"#07080d", x:0, y:.006, z:0 }]), cloth, cars.length),
    beam:kit.troop(fan, beamPrint, cars.length),
  };
  const tint = new T.Color(), dye = (mesh, k, color) => mesh.setColorAt(k, tint.set(color));

  // ---- The clock ----
  let levels = points.map(() => 0), lifted = -1, traffic = 0, out = [], driving = [], clock = 0, moving = true;
  const spot = { x:0, z:0, turn:0 };
  // Writes a place straight into the mesh: turned by `turn`, then swung forwards by `swing`, at scale k.
  function put(mesh, n, x, y, z, turn, k, swing = 0, long = 1) {
    const m = mesh.instanceMatrix.array, c = Math.cos(turn), s = Math.sin(turn), u = Math.cos(swing), v = Math.sin(swing), o = n * 16;
    m[o] = c * k; m[o + 1] = 0; m[o + 2] = -s * k; m[o + 3] = 0;
    m[o + 4] = s * v * k; m[o + 5] = u * k; m[o + 6] = c * v * k; m[o + 7] = 0;
    m[o + 8] = s * u * k * long; m[o + 9] = -v * k; m[o + 10] = c * u * k * long; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
  }
  // Newcomers grow to full size as they arrive.
  const grown = came => {
    if (!moving) return 1;
    const t = Math.min(1, Math.max(0, (clock - came) / .6)); return t * (2 - t); };
  function step(now, on) {
    clock = now / 1000;
    moving = on;
    out.forEach((p, n) => {
      // Nobody keeps an even pace: they slow to look at things, and hurry on.
      p.path.spot(p.at + p.way * (clock * p.pace + .5 * Math.sin(clock * .25 + p.drift)), p.aside, spot);
      const turn = spot.turn + (p.way < 0 ? Math.PI : 0), k = p.size * grown(p.came), beat = clock * 9 * (p.pace / .25) + p.drift;
      const y = p.path.y + (p.space === lifted && p.path.y > .05 ? .075 : 0), hop = Math.abs(Math.cos(beat)) * .01 * k;
      put(crowd.torso, n, spot.x, y + hop, spot.z, turn, k);
      put(crowd.head, n, spot.x, y + hop, spot.z, turn, k);
      const c = Math.cos(turn) * .021 * k, s = Math.sin(turn) * .021 * k, swing = Math.sin(beat) * .55;
      put(crowd.leg, 2 * n, spot.x + c, y + hop + .126 * k, spot.z - s, turn, k, swing);
      put(crowd.leg, 2 * n + 1, spot.x - c, y + hop + .126 * k, spot.z + s, turn, k, -swing);
    });
    let bus = 0, car = 0;
    driving.forEach((v, n) => {
      v.lane.spot(v.at + clock * v.pace + .35 * Math.sin(clock * .4 + v.drift), 0, spot);
      const k = 1.12 * grown(v.came);
      put(v.bus ? crowd.bus : crowd.car, v.bus ? bus++ : car++, spot.x, .03, spot.z, spot.turn, k);
      // The lamps are set for a car; a bus carries them further out.
      const reach = v.bus ? .205 * k : 0, fx = Math.sin(spot.turn) * reach, fz = Math.cos(spot.turn) * reach;
      put(crowd.front, n, spot.x + fx, .03, spot.z + fz, spot.turn, k);
      put(crowd.back, n, spot.x - fx, .03, spot.z - fz, spot.turn, k);
      put(crowd.shade, n, spot.x, .03, spot.z, spot.turn, k, 0, v.bus ? 1.6 : 1);
      put(crowd.beam, n, spot.x + fx, .03, spot.z + fz, spot.turn, k);
    });
    for (const mesh of Object.values(crowd)) mesh.instanceMatrix.needsUpdate = true;
  }
  // Call with every space's level (0 to 5) whenever the board changes, and the space that stands raised.
  function settle(next, raised) {
    levels = next;
    lifted = tv ? -1 : raised;
    // Sums the houses on the board: a dozen already make a road worth watching.
    const built = levels.reduce((a, b) => a + b, 0);
    traffic = Math.min(MOST, Math.ceil(built * (tv || low ? .3 : .5)));
    const now = clock || performance.now() / 1000;
    out = people.filter(p => {
      const here = levels[p.space] >= p.from;
      if (!here) p.came = -1;
      else if (p.came < 0) p.came = now + rnd() * 1.6;
      return here;
    });
    driving = cars.filter((v, n) => {
      if (n >= traffic) v.came = -1;
      else if (v.came < 0) v.came = now + n * .05;
      return n < traffic;
    });
    out.forEach((p, n) => {
      dye(crowd.torso, n, p.coat); dye(crowd.head, n, p.skin);
      dye(crowd.leg, 2 * n, p.legs); dye(crowd.leg, 2 * n + 1, p.legs);
    });
    let bus = 0, car = 0;
    for (const v of driving) dye(v.bus ? crowd.bus : crowd.car, v.bus ? bus++ : car++, v.color);
    crowd.torso.count = crowd.head.count = out.length;
    crowd.leg.count = 2 * out.length;
    crowd.bus.count = bus;
    crowd.car.count = car;
    crowd.front.count = crowd.back.count = crowd.shade.count = crowd.beam.count = driving.length;
    for (const mesh of Object.values(crowd)) {
      mesh.visible = mesh.count > 0;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    kit.amble(out.length || driving.length ? step : null);
  }
  return { settle, census:() => ({ people:out.length, cars:driving.length }) };
}
