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

  // Scenery: the little world around each landmark, in the same frame (within ±0.84, kept low).
  // Stage tags work as for landmarks, so a city gets busier as it is built up.
  const wheel = (stage, x, z) => part(stage, "disc", "#222222", [.05, .03, .05, 10], [x, .05, z], [Math.PI / 2, 0, 0]);
  const cypress = (stage, x, z) => [disc(stage, "#5b3a29", .02, .1, x, .05, z, .02, 6),
    disc(stage, "#2f5a34", .09, .5, x, .35, z, .012, 8)];
  const blossom = (stage, x, z) => [disc(stage, "#5b3a29", .025, .3, x, .15, z, .018, 6),
    disc(stage, "#f7b6c8", .16, .14, x, .36, z, .12, 9), disc(stage, "#fbd3df", .11, .1, x, .47, z, .05, 9)];
  const parasol = (stage, color, x, z) => [disc(stage, "#555555", .012, .4, x, .2, z, .012, 6),
    disc(stage, color, .2, .06, x, .42, z, .02, 8)];
  const cafeTable = (stage, x, z) => [disc(stage, "#3a3a3a", .015, .16, x, .08, z, .015, 6),
    disc(stage, "#f2efe8", .09, .02, x, .17, z, .09, 12),
    box(stage, "#2c3e50", .06, .12, .06, x - .14, .06, z), box(stage, "#2c3e50", .06, .12, .06, x + .14, .06, z)];
  const scenery = {
    // Rome: cypress trees, a pizza table, a mint Vespa, then a parasol, a fountain and a second table.
    33: [
      ...cypress(0, -.74, -.72), ...cypress(0, .74, -.72), ...cypress(2, -.76, -.15),
      disc(0, "#7a5634", .03, .16, .66, .08, .64), disc(0, "#f2efe8", .16, .02, .66, .17, .64),
      disc(0, "#e9b96e", .12, .02, .66, .19, .64), disc(0, "#c0392b", .1, .012, .66, .205, .64),
      disc(0, "#fff7e0", .025, .01, .63, .215, .62), disc(0, "#fff7e0", .025, .01, .7, .215, .67),
      disc(0, "#3e8e41", .018, .01, .68, .215, .6), disc(0, "#3e8e41", .018, .01, .62, .215, .68),
      box(0, "#7fd1c3", .22, .1, .09, -.64, .12, .66), box(0, "#5b3a29", .1, .03, .08, -.67, .185, .66),
      box(0, "#7fd1c3", .03, .14, .05, -.54, .17, .66), box(0, "#333333", .02, .02, .14, -.54, .25, .66),
      wheel(0, -.73, .66), wheel(0, -.55, .66),
      ...parasol(1, "#c0392b", .66, .64),
      disc(2, "#d8cbb0", .14, .08, 0, .04, .76, .15, 16), disc(2, "#5fb0d9", .11, .02, 0, .085, .76, .11, 16),
      disc(3, "#d8cbb0", .03, .16, 0, .16, .76, .03, 8),
      ...cafeTable(4, .4, .78), ...parasol(4, "#2e7d32", .4, .78),
      glow("#ffd27a", .02, .03, 0, .26, .76),
    ],
    // Paris: a café with a red parasol, a lamp post, flower boxes, then baguettes, a bench and more tables.
    39: [
      ...cafeTable(0, .64, .64), ...parasol(0, "#c0392b", .64, .64),
      disc(0, "#1f2a2e", .015, .5, -.7, .25, .66, .015, 6), box(0, "#1f2a2e", .06, .07, .06, -.7, .53, .66),
      box(0, "#6b4a35", .26, .06, .08, -.66, .03, -.74), box(0, "#e84a8a", .24, .05, .06, -.66, .085, -.74),
      box(0, "#6b4a35", .26, .06, .08, .66, .03, -.74), box(0, "#f5d142", .24, .05, .06, .66, .085, -.74),
      box(1, "#d9a45b", .16, .025, .025, .62, .195, .62, [0, .5, 0]), box(1, "#d9a45b", .16, .025, .025, .66, .195, .67, [0, -.3, 0]),
      box(2, "#3d5f3a", .28, .04, .08, -.72, .1, .1), box(2, "#3d5f3a", .28, .1, .02, -.72, .15, .06),
      ...cafeTable(3, .2, .78), ...parasol(3, "#1f4e79", .2, .78),
      box(4, "#4f7f3a", .5, .12, .08, 0, .06, -.8),
      glow("#ffd27a", .03, .04, -.7, .49, .66),
    ],
    // Tokyo: cherry blossom, a red torii gate and lanterns, then a stone lantern, a koi pond and more blossom.
    37: [
      ...blossom(0, -.7, -.66), ...blossom(0, .7, -.66),
      box(0, "#d1342f", .035, .34, .035, .54, .17, .64), box(0, "#d1342f", .035, .34, .035, .78, .17, .64),
      box(0, "#d1342f", .34, .04, .05, .66, .36, .64), box(0, "#222222", .4, .03, .06, .66, .395, .64),
      box(0, "#d1342f", .28, .025, .03, .66, .29, .64),
      disc(0, "#5b3a29", .012, .3, -.66, .15, .7, .012, 6), disc(0, "#e74c3c", .05, .08, -.66, .3, .7, .04, 10),
      disc(0, "#5b3a29", .012, .3, -.52, .15, .78, .012, 6), disc(0, "#e74c3c", .05, .08, -.52, .3, .78, .04, 10),
      box(2, "#9a9a94", .08, .05, .08, -.74, .025, .1), box(2, "#9a9a94", .04, .14, .04, -.74, .12, .1),
      box(2, "#9a9a94", .1, .04, .1, -.74, .21, .1),
      disc(3, "#3b6e8f", .16, .015, .3, .008, .76, .16, 16), disc(3, "#f39c12", .02, .012, .25, .02, .74),
      disc(3, "#ffffff", .02, .012, .34, .02, .79),
      ...blossom(4, 0, -.8),
      glow("#ffb347", .03, .05, -.66, .3, .7), glow("#ffb347", .03, .05, -.52, .3, .78),
    ],
    // Cairo: a camel, a spice stall and a water jar, then a rug, an obelisk and a second camel.
    11: [
      box(0, "#c8955a", .2, .09, .08, .62, .2, .68), box(0, "#b8854a", .08, .06, .07, .6, .27, .68),
      box(0, "#c8955a", .04, .1, .04, .73, .27, .68), box(0, "#c8955a", .07, .04, .04, .76, .32, .68),
      ...[[.54, .65], [.54, .71], [.7, .65], [.7, .71]].map(([x, z]) => box(0, "#a87b4a", .02, .15, .02, x, .075, z)),
      box(0, "#8b5a2b", .24, .1, .12, -.64, .05, .7), box(0, "#d35400", .3, .02, .18, -.64, .32, .7),
      disc(0, "#5b3a29", .01, .3, -.77, .15, .62, .01, 5), disc(0, "#5b3a29", .01, .3, -.51, .15, .62, .01, 5),
      disc(0, "#e67e22", .03, .03, -.7, .115, .7), disc(0, "#c0392b", .03, .03, -.64, .115, .7), disc(0, "#f1c40f", .03, .03, -.58, .115, .7),
      disc(1, "#a0522d", .05, .1, .2, .05, .78, .03, 10),
      box(2, "#8e44ad", .26, .01, .16, -.3, .005, .76),
      box(3, "#d9b26f", .07, .5, .07, -.76, .25, -.1), disc(3, "#ffcf5a", .05, .06, -.76, .53, -.1, .005, 4),
      box(4, "#c8955a", .18, .08, .07, .72, .18, .2), box(4, "#b8854a", .07, .05, .06, .7, .245, .2),
      box(4, "#c8955a", .04, .09, .04, .8, .24, .2),
      ...[[.65, .17], [.65, .23], [.78, .17], [.78, .23]].map(([x, z]) => box(4, "#a87b4a", .02, .14, .02, x, .07, z)),
      glow("#ffcf5a", .025, .04, -.64, .3, .7),
    ],
  };
  const has = index => !!landmarks[index];
  const parts = index => landmarks[index] || [];
  const sceneryOf = index => scenery[index] || [];
  // The ground each city's scene stands on, printed on the inner part of its space.
  const grounds = { 11:"#e3c48a", 33:"#c98b5a", 37:"#dcc9c4", 39:"#aaa59b" };
  const ground = index => grounds[index] || null;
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
    for (const p of [...parts(index), ...sceneryOf(index)]) {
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
  return { has, parts, scenery:sceneryOf, ground, stage, bounds, build };
})();
