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

  const iron = "#6b4a35", bronze = "#8a6142", stone = "#c9b48f", ruby = "#a22f47", lamp = "#ffd27a";
  const eiffel = [
    // Stage 0: stone footings, four splayed legs and the great arches.
    ...[-1, 1].flatMap(sx => [-1, 1].map(sz => disc(0, stone, .1, .05, sx * .42, .025, sz * .42, .09, 8))),
    ...legs(0, iron, .42, .26, .03, .58, .085),
    ...ring(0, bronze, .33, .3),
    box(0, bronze, .5, .05, .03, 0, .46, -.29), box(0, bronze, .5, .05, .03, 0, .46, .29),
    box(0, bronze, .03, .05, .5, -.29, .46, 0), box(0, bronze, .03, .05, .5, .29, .46, 0),
    // Stage 1: the first platform deck.
    box(1, bronze, .62, .07, .62, 0, .615, 0),
    ...ring(1, iron, .3, .67, .025),
    // Stage 2: the second leg section and platform.
    ...legs(2, iron, .24, .15, .65, 1.06, .065),
    ...ring(2, bronze, .2, .86),
    box(2, bronze, .38, .06, .38, 0, 1.09, 0),
    // Stage 3: the long upper shaft with cross braces.
    ...legs(3, iron, .14, .055, 1.12, 1.76, .045),
    ...ring(3, bronze, .115, 1.3, .022), ...ring(3, bronze, .085, 1.52, .02),
    // Stage 4: the top platform and lantern.
    box(4, bronze, .18, .05, .18, 0, 1.79, 0),
    box(4, iron, .1, .13, .1, 0, 1.88, 0),
    disc(4, iron, .065, .06, 0, 1.975, 0, .02, 8),
    // Stage 5: antenna, a Ruby pennant and lamps on each platform.
    disc(5, iron, .014, .36, 0, 2.18, 0, .008, 6),
    box(5, ruby, .12, .07, .012, .065, 2.24, 0),
    ...[-1, 1].flatMap(sx => [-1, 1].flatMap(sz => [
      glow(lamp, .028, .04, sx * .29, .67, sz * .29), glow(lamp, .022, .035, sx * .18, 1.13, sz * .18)])),
    glow(lamp, .03, .05, 0, 2.03, 0),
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
