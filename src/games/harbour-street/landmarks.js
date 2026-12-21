// Oligopoly city landmarks, keyed by board index so renaming a city keeps its landmark.
// Each landmark is a list of primitive parts tagged with the growth stage (0–5) at which it
// appears: 0 = no houses, 1–4 = houses, 5 = hotel. Units: footprint within ±0.55, base at y = 0.
//   box:  size [w, h, d]          disc/glow: size [r, h, top = r, sides = 16]
//   turn: optional [rx, ry, rz] rotation. glow parts light up and are only shown at the hotel stage.
globalThis.GamesBoardLandmarks = (() => {
  const part = (stage, shape, color, size, at, turn) => ({ stage, shape, color, size, at, ...(turn && { turn }) });
  const box = (stage, color, w, h, d, x, y, z, turn) => part(stage, "box", color, [w, h, d], [x, y, z], turn);
  const disc = (stage, color, r, h, x, y, z, top = r, sides = 16) => part(stage, "disc", color, [r, h, top, sides], [x, y, z]);
  const glow = (color, r, h, x, y, z) => part(5, "glow", color, [r, h, r, 10], [x, y, z]);

  // Four legs leaning in from a square of half-width `from` at y0 to `to` at y1.
  function legs(stage, color, from, to, y0, y1, thick) {
    const rise = y1 - y0, lean = Math.atan2(from - to, rise), length = Math.hypot(rise, (from - to) * Math.SQRT2);
    const mid = (from + to) / 2, out = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      out.push(box(stage, color, thick, length, thick, sx * mid, (y0 + y1) / 2, sz * mid, [sz * -lean, 0, sx * lean]));
    return out;
  }
  // A square ring of four beams at height y with half-width r.
  function ring(stage, color, r, y, thick = .03) {
    return [box(stage, color, 2 * r, thick, thick, 0, y, -r), box(stage, color, 2 * r, thick, thick, 0, y, r),
      box(stage, color, thick, thick, 2 * r, -r, y, 0), box(stage, color, thick, thick, 2 * r, r, y, 0)];
  }

  // A shallow arch on each face, at half-width r: a crown beam with two sloping haunches.
  function arches(stage, color, r) {
    const out = [], slope = .6, t = .03;
    for (const s of [-1, 1]) {
      out.push(box(stage, color, .22, t, t, 0, .3, s * r), box(stage, color, t, t, .22, s * r, .3, 0));
      for (const h of [-1, 1]) {
        out.push(box(stage, color, .23, t, t, h * .205, .235, s * r, [0, 0, -h * slope]));
        out.push(box(stage, color, t, t, .23, s * r, .235, h * .205, [h * slope, 0, 0]));
      }
    }
    return out;
  }

  const iron ="#6b4a35", bronze = "#8a6142", stone = "#c9b48f", ruby = "#a22f47", lamp = "#ffd27a";
  const eiffel = [
    // Stage 0: stone footings, four splayed legs and the great arches.
    ...[-1, 1].flatMap(sx => [-1, 1].map(sz => disc(0, stone, .1, .05, sx * .42, .025, sz * .42, .09, 8))),
    ...legs(0, iron, .42, .25, .03, .41, .08),
    ...arches(0, bronze, .3),
    // Stage 1: the first platform deck.
    box(1, bronze, .56, .06, .56, 0, .43, 0),
    ...ring(1, iron, .27, .48, .025),
    // Stage 2: the second leg section and platform.
    ...legs(2, iron, .22, .14, .46, .86, .06),
    ...ring(2, bronze, .18, .66),
    box(2, bronze, .34, .05, .34, 0, .885, 0),
    // Stage 3: the long, slender upper shaft with cross braces.
    ...legs(3, iron, .13, .05, .91, 1.87, .042),
    ...ring(3, bronze, .105, 1.15, .022), ...ring(3, bronze, .08, 1.45, .02), ...ring(3, bronze, .06, 1.7, .018),
    // Stage 4: the top platform and lantern.
    box(4, bronze, .16, .05, .16, 0, 1.89, 0),
    box(4, iron, .09, .12, .09, 0, 1.975, 0),
    disc(4, iron, .06, .05, 0, 2.06, 0, .018, 8),
    // Stage 5: antenna, a Ruby pennant and lamps on each platform.
    disc(5, iron, .013, .3, 0, 2.24, 0, .007, 6),
    box(5, ruby, .12, .07, .012, .065, 2.29, 0),
    ...[-1, 1].flatMap(sx => [-1, 1].flatMap(sz => [
      glow(lamp, .026, .04, sx * .26, .48, sz * .26), glow(lamp, .02, .035, sx * .16, .91, sz * .16)])),
    glow(lamp, .028, .05, 0, 2.1, 0),
  ];

  const landmarks = { 39: eiffel };
  const has = index => !!landmarks[index];
  const parts = index => landmarks[index] || [];
  const stage = level => Math.max(0, Math.min(5, level | 0));

  function build(kit, parent, index) {
    const T = TableThree, root = kit.group(parent), meshes = [];
    const grey = kit.paint("#8a8f96");
    for (const p of parts(index)) {
      let obj;
      if (p.shape === "box") obj = kit.box(root, p.color, ...p.size, ...p.at);
      else if (p.shape === "disc") obj = kit.disc(root, p.color, p.size[0], p.size[1], ...p.at, p.size[2], p.size[3]);
      else {
        const lit = new T.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.4 });
        obj = kit.mesh(root, new T.CylinderGeometry(p.size[2], p.size[0], p.size[1], p.size[3]), lit, ...p.at);
        obj.castShadow = false;
      }
      if (p.turn) obj.rotation.set(...p.turn);
      obj.userData.stage = p.stage;
      obj.userData.material = obj.material;
      meshes.push(obj);
    }
    return { root, set(level, mortgaged = false) {
      const n = stage(level);
      for (const obj of meshes) {
        obj.visible = obj.userData.stage <= n;
        obj.material = mortgaged ? grey : obj.userData.material;
      }
      kit.invalidate?.();
    } };
  }
  return { has, parts, stage, build };
})();
