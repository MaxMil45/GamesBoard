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

  // Cairo: the Pyramids of Giza. Each house lays more stepped courses on the great pyramid.
  const sand = "#d9b26f", sandstone = "#c29a58", amethyst = "#9670d6", gold = "#ffcf5a", palm = "#4f8a3c";
  // Courses i0..i1 (inclusive) of a stepped pyramid with `n` courses, base half-width b, course height h.
  function courses(stage, x, z, b, n, h, i0, i1) {
    const out = [];
    for (let i = i0; i <= i1; i++) {
      const w = 2 * b * (1 - i / n);
      out.push(box(stage, i % 2 ? sandstone : sand, w, h, w, x, h * (i + .5), z));
    }
    return out;
  }
  const palmTree = (stage, x, z) => [disc(stage, "#7a5634", .018, .3, x, .15, z, .014, 6),
    disc(stage, palm, .09, .05, x, .31, z, .02, 7)];
  const giza = [
    box(0, "#e8cf96", 1.08, .02, 1.04, 0, .01, 0),
    ...courses(0, -.12, .05, .35, 10, .1, 0, 2), ...courses(0, .33, -.28, .15, 5, .06, 0, 1),
    ...courses(1, -.12, .05, .35, 10, .1, 3, 4), ...courses(1, .33, -.28, .15, 5, .06, 2, 4),
    ...courses(2, -.12, .05, .35, 10, .1, 5, 6), ...courses(2, .36, .3, .11, 4, .055, 0, 3),
    ...courses(3, -.12, .05, .35, 10, .1, 7, 8), ...palmTree(3, .12, .46), ...palmTree(3, -.44, -.42),
    ...courses(4, -.12, .05, .35, 10, .1, 9, 9), ...palmTree(4, .44, .02),
    disc(5, "#5b4633", .012, .9, .3, .45, -.47, .012, 6),
    box(5, amethyst, .16, .1, .012, .38, .83, -.47),
    glow(gold, .035, .06, -.12, 1.03, .05),
    glow(lamp, .02, .03, .33, .31, -.28), glow(lamp, .018, .03, .36, .23, .3),
  ];

  // Rome: the Colosseum as a ring of arched bays. It starts as a broken arc and closes as it grows.
  const travertine = "#e3d3b4", shade = "#7a6449", sapphire = "#397bcd", arena = "#cdb184";
  const BAYS = 16, R = .45;
  function storey(stage, y, h, from, to, attic = false) {
    const out = [];
    for (let i = from; i < to; i++) {
      const a = (i + .5) / BAYS * 2 * Math.PI, x = R * Math.sin(a), z = R * Math.cos(a);
      out.push(box(stage, travertine, .18, h, .05, x, y + h / 2, z, [0, a, 0]));
      if (!attic) out.push(box(stage, shade, .085, h * .62, .02, x * 1.06, y + h * .4, z * 1.06, [0, a, 0]));
    }
    return out;
  }
  const colosseum = [
    disc(0, arena, .4, .03, 0, .015, 0, .4, 20),
    ...storey(0, 0, .2, 0, 9),
    ...storey(1, 0, .2, 9, BAYS), disc(1, "#b89c72", .4, .1, 0, .08, 0, .25, 20),
    ...storey(2, .2, .2, 0, BAYS), disc(2, "#a88e66", .43, .16, 0, .25, 0, .3, 20),
    ...storey(3, .4, .2, 0, BAYS),
    ...storey(4, .6, .14, 0, 9, true),
    ...storey(5, .6, .14, 9, BAYS, true),
    ...[0, 2, 4, 6, 8, 10, 12, 14].map(i => {
      const a = (i + .5) / BAYS * 2 * Math.PI;
      return disc(5, "#5b4633", .01, .12, R * Math.sin(a), .8, R * Math.cos(a), .01, 5);
    }),
    disc(5, "#5b4633", .012, .3, 0, .89, R, .012, 6),
    box(5, sapphire, .15, .09, .012, .08, .98, R),
    ...[1, 5, 9, 13].map(i => {
      const a = (i + .5) / BAYS * 2 * Math.PI;
      return glow("#ffa64a", .025, .04, R * 1.08 * Math.sin(a), .22, R * 1.08 * Math.cos(a));
    }),
  ];

  // Tokyo: a lattice tower in international orange and white bands with two observation decks.
  const orange = "#e8562a", white = "#f2efe8", glass = "#3d5f7a";
  const tokyo = [
    ...legs(0, orange, .4, .27, 0, .46, .075), ...ring(0, white, .33, .24), ...ring(0, orange, .27, .45, .035),
    ...legs(1, white, .26, .18, .46, .8, .06), ...ring(1, orange, .22, .63),
    box(2, white, .38, .08, .38, 0, .84, 0), box(2, glass, .34, .07, .34, 0, .915, 0), box(2, orange, .38, .03, .38, 0, .965, 0),
    ...legs(3, orange, .15, .09, .98, 1.4, .05), ...ring(3, white, .12, 1.18, .025),
    box(4, white, .16, .06, .16, 0, 1.43, 0), box(4, glass, .14, .05, .14, 0, 1.485, 0),
    ...legs(4, white, .075, .035, 1.51, 1.82, .035),
    disc(5, orange, .022, .5, 0, 2.07, 0, .009, 8), disc(5, white, .03, .08, 0, 1.92, 0, .03, 8),
    glow("#ff3b30", .025, .04, 0, 2.33, 0),
    ...[-1, 1].flatMap(sx => [-1, 1].map(sz => glow("#ff3b30", .02, .03, sx * .19, .99, sz * .19))),
    glow(lamp, .02, .03, 0, 1.52, .07),
  ];

  const landmarks = { 11: giza, 33: colosseum, 37: tokyo, 39: eiffel };
  const has = index => !!landmarks[index];
  const parts = index => landmarks[index] || [];
  const stage = level => Math.max(0, Math.min(5, level | 0));
  // Height and widest half-extent of the parts shown at a house level, for framing a landmark.
  function bounds(index, level) {
    const shown = parts(index).filter(p => p.stage <= stage(level));
    const top = Math.max(0, ...shown.map(p => p.at[1] + p.size[1] / 2));
    const half = Math.max(0, ...shown.map(p => Math.max(Math.abs(p.at[0]), Math.abs(p.at[2])) +
      (p.shape === "box" ? Math.max(p.size[0], p.size[2]) / 2 : p.size[0])));
    return { top, half };
  }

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
  return { has, parts, stage, bounds, build };
})();
