// Oligopoly city and hub landmarks, keyed by board index so renaming a space keeps its landmark.
// Each landmark is a list of primitive parts tagged with the growth stage (0–5) at which it
// appears: 0 = no houses, 1–4 = houses, 5 = hotel. A hub's stage is the hubs its owner holds (see levelOf). Units: footprint within ±0.55, base at y = 0.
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
    // Stage 5: antenna, a Sapphire pennant and lamps on each platform.
    disc(5, iron, .013, .3, 0, 2.24, 0, .007, 6),
    box(5, "#397bcd", .12, .07, .012, .065, 2.29, 0),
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
    disc(0, arena, .4, .03, 0, .015, 0, .4, 16),
    ...storey(0, 0, .2, 0, 9),
    ...storey(1, 0, .2, 9, BAYS), disc(1, "#b89c72", .4, .1, 0, .08, 0, .25, 16),
    ...storey(2, .2, .2, 0, BAYS), disc(2, "#a88e66", .43, .16, 0, .25, 0, .3, 16),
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


  // ---- The rest of the world. Shared shapes first. ----
  // A gable roof of two sloping slabs over a block `len` long and `width` deep, eaves at height y.
  // The ridge runs along x, or along z when alongZ is set. The ridge rises 0.342 · width above the eaves.
  function gable(stage, color, len, width, x, y, z, alongZ = false) {
    const w = width * .606, rise = y + width * .171, q = width / 4;
    return alongZ
      ? [box(stage, color, w, .025, len, x + q, rise, z, [0, 0, -.6]), box(stage, color, w, .025, len, x - q, rise, z, [0, 0, .6])]
      : [box(stage, color, len, .025, w, x, rise, z + q, [.6, 0, 0]), box(stage, color, len, .025, w, x, rise, z - q, [-.6, 0, 0])];
  }
  // An onion-ish dome of radius r standing at height y; its top is at y + 1.15 r.
  const dome = (stage, color, r, x, y, z) => [
    disc(stage, color, r, .45 * r, x, y + .225 * r, z, .8 * r, 12),
    disc(stage, color, .8 * r, .4 * r, x, y + .65 * r, z, .45 * r, 12),
    disc(stage, color, .45 * r, .3 * r, x, y + r, z, .05 * r, 10)];
  // A square spire or roof turned to line up with the walls below it.
  const spire = (stage, color, r, h, x, y, z) => part(stage, "disc", color, [r, h, .008, 4], [x, y + h / 2, z], [0, Math.PI / 4, 0]);
  // A flag on a pole in the city's set colour, raised at the hotel stage. Keep x ≤ 0.41.
  const pennant = (color, x, y, z, h = .3) => [disc(5, "#5b4633", .01, h, x, y + h / 2, z, .01, 6),
    box(5, color, .13, .08, .012, x + .07, y + h - .05, z)];
  const verd = "#5fa58b", cream = "#ece2c8", whitewash = "#f4f1ea", water = "#3f7fa8", dark = "#3a2a20";

  // Riga (Copper): a brick church whose tower climbs through three green copper spire tiers.
  const brick = "#9c4a33";
  const riga = [
    box(0, brick, .62, .3, .34, -.17, .18, 0), box(0, "#8f8578", .7, .03, .42, -.17, .015, 0),
    ...gable(0, "#7a2e22", .62, .34, -.17, .33, 0),
    box(0, brick, .22, .48, .22, .3, .27, 0),
    box(1, brick, .2, .3, .2, .3, .66, 0), box(1, "#f2efe8", .08, .08, .01, .3, .66, .105),
    box(1, brick, .2, .18, .1, -.2, .12, .22), ...gable(1, "#7a2e22", .2, .1, -.2, .21, .22),
    box(2, "#b75a40", .18, .16, .18, .3, .89, 0), disc(2, verd, .13, .08, .3, 1.01, 0, .1, 8),
    disc(3, verd, .1, .26, .3, 1.18, 0, .05, 8), disc(3, verd, .07, .05, .3, 1.335, 0, .07, 8),
    disc(4, verd, .06, .26, .3, 1.49, 0, .03, 8), disc(4, verd, .04, .08, .3, 1.66, 0, .04, 8),
    disc(5, verd, .03, .42, .3, 1.91, 0, .004, 6), box(5, gold, .06, .05, .012, .3, 2.15, 0),
    ...pennant("#ce6841", -.42, .2, -.12),
    glow(lamp, .025, .04, .3, .66, .13), glow(lamp, .02, .03, -.3, .2, .18), glow(lamp, .02, .03, -.05, .2, .18),
  ];

  // Sofia (Copper): a cream cathedral crowned with green domes and a central gold dome.
  const domeGreen = "#4f9a7a";
  const sofia = [
    box(0, cream, .7, .3, .56, 0, .18, -.05), box(0, cream, .3, .22, .2, 0, .14, .33),
    box(0, domeGreen, .32, .05, .22, 0, .275, .33), box(0, "#d8cfb8", .74, .03, .78, 0, .015, .04),
    disc(1, cream, .14, .22, -.37, .14, -.05, .14, 12), disc(1, cream, .14, .22, .37, .14, -.05, .14, 12),
    ...dome(1, domeGreen, .12, -.37, .25, -.05), ...dome(1, domeGreen, .12, .37, .25, -.05),
    ...[-1, 1].flatMap(sx => [-1, 1].flatMap(sz => dome(2, domeGreen, .08, sx * .24, .33, -.05 + sz * .18))),
    disc(2, cream, .2, .24, 0, .45, -.05, .2, 12),
    ...dome(3, gold, .22, 0, .57, -.05),
    box(4, cream, .15, .42, .15, 0, .46, .33), ...dome(4, gold, .09, 0, .67, .33),
    disc(4, gold, .045, .12, 0, .89, -.05, .045, 8),
    disc(5, gold, .01, .28, 0, 1.09, -.05, .01, 6), box(5, gold, .1, .014, .014, 0, 1.16, -.05),
    disc(5, gold, .008, .16, 0, .85, .33, .008, 6),
    ...pennant("#ce6841", -.36, .33, .3),
    glow(lamp, .02, .03, -.2, .2, .24), glow(lamp, .02, .03, .2, .2, .24), glow(lamp, .03, .04, 0, .45, .16),
  ];

  // Lima (Amethyst): an ochre cathedral front with twin towers that rise storey by storey.
  const ochre = "#e3c27a", trim = "#f4efe2", wood = "#5b3a29";
  const lima = [
    box(0, ochre, .48, .32, .66, 0, .16, -.1), ...gable(0, "#a0522d", .66, .48, 0, .32, -.1, true),
    box(0, ochre, .2, .36, .2, -.32, .18, .3), box(0, ochre, .2, .36, .2, .32, .18, .3),
    box(1, ochre, .44, .46, .08, 0, .23, .3), box(1, wood, .1, .17, .01, 0, .085, .345),
    box(1, trim, .22, .04, .22, -.32, .38, .3), box(1, trim, .22, .04, .22, .32, .38, .3),
    ...[-1, 1].flatMap(s => [box(2, ochre, .18, .2, .18, s * .32, .5, .3), box(2, trim, .2, .03, .2, s * .32, .615, .3)]),
    box(2, trim, .22, .12, .06, 0, .52, .3),
    ...[-1, 1].flatMap(s => [box(3, ochre, .16, .18, .16, s * .32, .72, .3), box(3, dark, .06, .1, .165, s * .32, .72, .3)]),
    ...[-1, 1].flatMap(s => [...dome(4, "#d9b46a", .08, s * .32, .81, .3), disc(4, trim, .03, .08, s * .32, .94, .3, .03, 8)]),
    ...[-1, 1].flatMap(s => [disc(5, "#3a3a3a", .008, .16, s * .32, 1.06, .3, .008, 6), box(5, "#3a3a3a", .06, .01, .01, s * .32, 1.1, .3)]),
    ...pennant("#9670d6", 0, .58, .3),
    glow(lamp, .02, .03, -.32, .72, .39), glow(lamp, .02, .03, .32, .72, .39), glow(lamp, .025, .03, 0, .3, .35),
  ];

  // Quito (Amethyst): a grey neo-gothic basilica whose twin front spires come last.
  const gothic = "#a3a7ab", slate = "#4d5359";
  const quito = [
    box(0, gothic, .36, .3, .78, 0, .15, -.1), ...gable(0, slate, .78, .36, 0, .3, -.1, true),
    box(1, gothic, .17, .5, .17, -.2, .25, .38), box(1, gothic, .17, .5, .17, .2, .25, .38),
    box(1, gothic, .24, .36, .06, 0, .18, .38), part(1, "disc", "#7d4fa0", [.06, .01, .06, 12], [0, .28, .415], [Math.PI / 2, 0, 0]),
    box(2, gothic, .8, .26, .2, 0, .13, -.18), ...gable(2, slate, .8, .2, 0, .26, -.18),
    box(2, gothic, .15, .3, .15, -.2, .65, .38), box(2, gothic, .15, .3, .15, .2, .65, .38),
    box(3, gothic, .14, .3, .14, 0, .52, -.18), spire(3, slate, .1, .3, 0, .67, -.18),
    ...[-1, 1].flatMap(s => [-1, 1].flatMap(t => [disc(3, gothic, .025, .12, s * .2 + t * .06, .86, .38 + .06, .005, 6),
      disc(3, gothic, .025, .12, s * .2 + t * .06, .86, .38 - .06, .005, 6)])),
    spire(4, slate, .09, .55, -.2, .8, .38), spire(4, slate, .09, .55, .2, .8, .38),
    ...[-1, 1].flatMap(s => [disc(5, "#3a3a3a", .008, .14, s * .2, 1.42, .38, .008, 6), box(5, "#3a3a3a", .05, .01, .01, s * .2, 1.45, .38)]),
    ...pennant("#9670d6", .3, .26, -.18),
    glow("#b58cff", .03, .02, 0, .28, .42), glow(lamp, .02, .03, -.2, .55, .47), glow(lamp, .02, .03, .2, .55, .47),
  ];

  // Bogotá (Amethyst): Monserrate — a green mountain that grows, a white church on top and a cable car.
  const bogota = [
    disc(0, "#4f7d3a", .52, .25, 0, .125, 0, .4, 12),
    disc(1, "#5f8f45", .38, .25, -.04, .375, -.04, .26, 12),
    ...[[.3, .22, .2], [.12, .38, .26], [-.2, .3, .22]].map(([x, y, z]) => box(1, "#d8cfb8", .1, .015, .04, x, y, z, [0, .7, 0])),
    disc(2, "#6fa152", .25, .22, -.06, .61, -.06, .13, 10),
    box(3, whitewash, .16, .12, .1, -.06, .78, -.06), ...gable(3, "#b5452f", .16, .1, -.06, .84, -.06),
    box(4, whitewash, .045, .2, .045, -.12, .82, .0), box(4, whitewash, .045, .2, .045, 0, .82, .0),
    disc(4, "#b5452f", .035, .06, -.12, .95, 0, .005, 4), disc(4, "#b5452f", .035, .06, 0, .95, 0, .005, 4),
    box(4, "#2b2b2b", .647, .008, .008, .255, .55, .2, [0, 0, -.884]),
    box(4, "#d92b2b", .06, .06, .05, .3, .46, .2), box(4, "#d8d4c8", .1, .1, .1, .44, .2, .2),
    disc(5, whitewash, .008, .16, -.06, 1.0, -.06, .008, 6), box(5, whitewash, .06, .01, .01, -.06, 1.04, -.06),
    ...pennant("#9670d6", .2, .45, -.2),
    glow(lamp, .02, .03, -.06, .78, .0), glow(lamp, .02, .03, .3, .46, .23), glow(lamp, .02, .03, .44, .2, .25),
  ];

  // Tunis (Jade): a whitewashed prayer hall and a square limestone minaret with green bands.
  const limestone = "#d8c39a", tileGreen = "#3f8f5e";
  const tunis = [
    box(0, whitewash, .6, .2, .34, -.15, .1, -.2),
    ...[-.39, -.27, -.15, -.03, .09].map(x => box(0, "#7a6449", .06, .11, .01, x, .075, -.025)),
    box(1, limestone, .22, .4, .22, .3, .2, .28),
    box(2, limestone, .22, .38, .22, .3, .59, .28), box(2, tileGreen, .23, .04, .23, .3, .5, .28),
    ...dome(2, whitewash, .1, -.15, .2, -.2),
    box(3, limestone, .22, .26, .22, .3, .91, .28), box(3, tileGreen, .23, .04, .23, .3, .88, .28),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => box(3, limestone, .05, .06, .05, .3 + s * .085, 1.07, .28 + t * .085))),
    box(4, limestone, .11, .18, .11, .3, 1.13, .28), spire(4, tileGreen, .09, .14, .3, 1.22, .28),
    ...dome(4, whitewash, .07, -.38, .2, -.2), ...dome(4, whitewash, .07, .08, .2, -.2),
    disc(5, gold, .022, .04, .3, 1.39, .28, .022, 8), disc(5, gold, .02, .04, .3, 1.44, .28, .02, 8),
    disc(5, gold, .016, .04, .3, 1.49, .28, .016, 8), box(5, gold, .04, .03, .01, .3, 1.535, .28),
    ...pennant("#6a9f35", -.4, .2, -.2),
    glow(lamp, .02, .03, .3, .95, .4), glow(lamp, .02, .03, -.15, .1, -.02),
  ];

  // Rabat (Jade): the unfinished red sandstone tower beside a field of white column stumps.
  const ochreRed = "#c07a4a", marble = "#e9e1d0";
  const rabat = [
    box(0, "#e7dcc6", 1.0, .02, 1.0, 0, .01, 0),
    ...[-.42, -.27, -.12].flatMap(x => [.12, .27, .42].map(z => disc(0, marble, .035, .12, x, .08, z, .035, 8))),
    box(0, ochreRed, .34, .2, .34, .25, .12, -.25),
    box(1, ochreRed, .34, .3, .34, .25, .37, -.25), box(1, "#6e3b22", .06, .12, .01, .25, .37, -.075),
    ...[[.1, .15], [.25, .15], [.4, .15]].map(([x, z]) => disc(1, marble, .035, .2, x, .12, z, .035, 8)),
    box(2, "#b86f40", .34, .32, .34, .25, .68, -.25),
    box(2, "#8e4e2c", .2, .2, .01, .25, .68, -.075), box(2, "#8e4e2c", .01, .2, .2, .425, .68, -.25),
    box(3, ochreRed, .34, .26, .34, .25, .97, -.25), box(3, "#8e4e2c", .2, .14, .01, .25, .97, -.075),
    box(4, marble, .26, .2, .26, -.27, .12, -.27), spire(4, "#2f7d55", .2, .14, -.27, .22, -.27),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => box(4, ochreRed, .06, .07, .06, .25 + s * .13, 1.135, -.25 + t * .13))),
    ...pennant("#6a9f35", .25, 1.1, -.25, .35),
    glow(lamp, .02, .03, -.42, .16, .42), glow(lamp, .02, .03, -.12, .16, .12), glow(lamp, .02, .03, .25, .55, -.07),
  ];

  // Hanoi (Rose): a little lacquered shrine standing on one pillar in a lotus pond.
  const roofTile = "#4a4a44";
  const hanoi = [
    box(0, "#3b6e8f", .9, .04, .9, 0, .02, 0),
    box(0, "#9a948a", .98, .06, .05, 0, .03, .465), box(0, "#9a948a", .98, .06, .05, 0, .03, -.465),
    box(0, "#9a948a", .05, .06, .88, .465, .03, 0), box(0, "#9a948a", .05, .06, .88, -.465, .03, 0),
    disc(0, "#bfb7a5", .06, .25, 0, .125, 0, .06, 10),
    ...[[-.25, .2], [.22, -.28], [-.3, -.25], [.28, .25]].map(([x, z]) => disc(0, "#4f8a3c", .05, .01, x, .045, z, .05, 10)),
    disc(1, "#bfb7a5", .055, .25, 0, .375, 0, .055, 10),
    disc(1, "#f29bb8", .025, .03, -.25, .065, .2, .035, 8), disc(1, "#f29bb8", .025, .03, .28, .065, .25, .035, 8),
    box(2, "#7a4a2a", .32, .04, .32, 0, .52, 0), box(2, "#7a4a2a", .04, .04, .3, 0, .48, 0), box(2, "#7a4a2a", .3, .04, .04, 0, .48, 0),
    box(3, "#8b3a2a", .24, .16, .24, 0, .62, 0), box(3, "#d4a537", .08, .1, .01, 0, .6, .125),
    box(4, roofTile, .38, .03, .38, 0, .715, 0), spire(4, roofTile, .24, .12, 0, .73, 0),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => disc(4, roofTile, .02, .05, s * .18, .755, t * .18, .005, 6))),
    box(4, "#9a948a", .1, .02, .54, 0, .28, .315, [.957, 0, 0]),
    disc(5, gold, .02, .08, 0, .89, 0, .005, 6),
    ...pennant("#e24e81", .38, .06, -.38),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => glow("#ffb347", .02, .03, s * .14, .56, t * .14))),
  ];

  // Bangkok (Rose): a porcelain temple whose central spire rises tier by tier.
  const porcelain = "#ebe6dc", blush = "#d9a7a0", sky = "#9fc5d8";
  const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const bangkok = [
    box(0, "#d6cfc2", 1.0, .08, 1.0, 0, .04, 0), box(0, porcelain, .8, .08, .8, 0, .12, 0),
    disc(0, porcelain, .22, .2, 0, .26, 0, .2, 8),
    ...corners.map(([s, t]) => disc(1, porcelain, .07, .22, s * .42, .19, t * .42, .05, 8)),
    disc(1, blush, .2, .2, 0, .46, 0, .17, 8),
    ...corners.map(([s, t]) => disc(2, blush, .05, .2, s * .42, .4, t * .42, .008, 8)),
    disc(2, porcelain, .17, .22, 0, .67, 0, .13, 8),
    disc(3, sky, .13, .22, 0, .89, 0, .1, 8),
    ...[[0, .3], [0, -.3], [.3, 0], [-.3, 0]].flatMap(([x, z]) => [box(3, porcelain, .08, .1, .08, x, .21, z),
      disc(3, blush, .05, .12, x, .32, z, .005, 4)]),
    disc(4, porcelain, .1, .22, 0, 1.11, 0, .07, 8), disc(4, blush, .07, .22, 0, 1.33, 0, .035, 8),
    disc(5, gold, .03, .1, 0, 1.49, 0, .015, 8), disc(5, gold, .01, .3, 0, 1.69, 0, .004, 6),
    ...pennant("#e24e81", -.2, .16, .42),
    ...corners.map(([s, t]) => glow(gold, .018, .03, s * .42, .52, t * .42)),
  ];

  // Manila (Rose): a Romanesque cathedral with a green dome and a corner bell tower.
  const adobe = "#e3d5b8", adobeDark = "#d4c3a0", greenDome = "#3e8a6a";
  const manila = [
    box(0, adobe, .4, .32, .72, -.08, .16, -.08), ...gable(0, "#8c5a3c", .72, .4, -.08, .32, -.08, true),
    box(1, adobeDark, .46, .5, .08, -.08, .25, .32),
    part(1, "disc", "#7d4fa0", [.07, .01, .07, 12], [-.08, .34, .365], [Math.PI / 2, 0, 0]),
    box(1, wood, .1, .16, .01, -.08, .08, .365),
    box(2, adobeDark, .2, .55, .2, .34, .275, .25),
    disc(3, adobe, .15, .2, -.08, .55, -.18, .15, 12),
    box(3, adobe, .18, .2, .18, .34, .65, .25), box(3, dark, .06, .1, .185, .34, .65, .25),
    ...dome(4, greenDome, .17, -.08, .65, -.18), ...dome(4, greenDome, .09, .34, .75, .25),
    disc(5, adobe, .04, .1, -.08, .9, -.18, .04, 8), disc(5, gold, .008, .18, -.08, 1.04, -.18, .008, 6),
    box(5, gold, .06, .01, .01, -.08, 1.08, -.18), disc(5, gold, .008, .14, .34, .92, .25, .008, 6),
    ...pennant("#e24e81", .25, 0, -.4),
    glow("#b58cff", .03, .02, -.08, .34, .38), glow(lamp, .02, .03, .34, .65, .35),
  ];

  // Lisbon (Turquoise): a limestone river fort — the bastion first, then the tower and its little turrets.
  const lioz = "#e9e0c9";
  const lisbon = [
    box(0, water, 1.04, .03, 1.04, 0, .015, 0),
    box(0, lioz, .5, .18, .42, 0, .12, .08), part(0, "disc", lioz, [.21, .18, .21, 4], [0, .12, .29], [0, Math.PI / 4, 0]),
    ...[-.18, -.06, .06, .18].map(x => box(1, lioz, .05, .07, .03, x, .245, .29)),
    ...[-1, 1].flatMap(s => [.0, .15].map(z => box(1, lioz, .03, .07, .05, s * .235, .245, z))),
    box(2, lioz, .26, .64, .26, 0, .35, -.2),
    box(3, lioz, .24, .22, .24, 0, .78, -.2), box(3, "#6b6b6b", .16, .08, .01, 0, .6, -.065),
    ...corners.flatMap(([s, t]) => [disc(4, lioz, .03, .1, s * .13, .94, -.2 + t * .13, .03, 8),
      disc(4, lioz, .035, .05, s * .13, 1.015, -.2 + t * .13, .006, 8)]),
    ...[-1, 1].flatMap(s => [disc(4, lioz, .03, .1, s * .22, .26, .26, .03, 8), disc(4, lioz, .035, .05, s * .22, .335, .26, .006, 8)]),
    ...pennant("#15aaa3", 0, .89, -.2, .35),
    glow(lamp, .02, .03, 0, .6, -.05), glow(lamp, .02, .03, -.22, .25, .3), glow(lamp, .02, .03, .22, .25, .3),
  ];

  // Vienna (Turquoise): a giant Ferris wheel — legs, then the hub, the rim in two halves, spokes and cabins.
  const vienna = (() => {
    const steel = "#5c6670", CY = 1.12, RR = .48, out = [
      box(0, "#d8cbb0", .5, .14, .26, 0, .07, .26), box(0, "#8c3b2f", .54, .04, .3, 0, .16, .26)];
    const lean = Math.atan2(.34, CY), len = Math.hypot(.34, CY);
    for (const sx of [-1, 1]) for (const z of [-.12, .12]) {
      out.push(box(0, steel, .035, len / 2, .035, sx * .34 * .75, CY * .25, z, [0, 0, sx * lean]));
      out.push(box(1, steel, .035, len / 2, .035, sx * .34 * .25, CY * .75, z, [0, 0, sx * lean]));
    }
    out.push(part(1, "disc", steel, [.06, .3, .06, 12], [0, CY, 0], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 16; i++) {
      const a = (i + .5) / 16 * 2 * Math.PI;
      out.push(box(i < 8 ? 2 : 3, "#b23a3a", 2 * RR * Math.sin(Math.PI / 16) + .01, .035, .06,
        RR * Math.sin(a), CY + RR * Math.cos(a), 0, [0, 0, -a]));
    }
    for (let k = 0; k < 8; k++) {
      const b = k * Math.PI / 4, c = (k + .5) * Math.PI / 4;
      out.push(box(3, steel, RR, .015, .015, RR / 2 * Math.sin(b), CY + RR / 2 * Math.cos(b), 0, [0, 0, Math.PI / 2 - b]));
      out.push(box(4, "#c0392b", .09, .08, .07, RR * Math.sin(c), CY + RR * Math.cos(c) - .07, 0));
      out.push(glow(lamp, .015, .025, RR * Math.sin(c), CY + RR * Math.cos(c) - .07, .04));
    }
    out.push(...pennant("#15aaa3", 0, CY + RR, 0, .25));
    return out;
  })();

  // Prague (Turquoise): a stone bridge over the river, its statues, then the gothic bridge tower.
  const pragueStone = "#8a7d6a", bridgeStone = "#9b8f7d", slateDark = "#353a40";
  const prague = [
    box(0, "#4a7fa0", 1.04, .03, .5, 0, .015, .15), box(0, bridgeStone, 1.04, .06, .18, 0, .27, .15),
    ...[-.12, .16, .44].map(x => box(0, bridgeStone, .08, .21, .2, x, .135, .15)),
    box(1, bridgeStone, .8, .04, .02, .1, .32, .07), box(1, bridgeStone, .8, .04, .02, .1, .32, .23),
    ...[-.1, .15, .4].flatMap(x => [box(1, "#3b3b3b", .035, .1, .035, x, .39, .07), box(1, "#3b3b3b", .035, .1, .035, x, .39, .23)]),
    box(2, pragueStone, .28, .56, .26, -.37, .28, .15), box(2, "#2b2b2b", .285, .16, .1, -.37, .33, .15),
    box(3, pragueStone, .26, .3, .24, -.37, .71, .15), box(3, slateDark, .3, .03, .28, -.37, .875, .15),
    spire(4, slateDark, .19, .46, -.37, .89, .15),
    ...corners.map(([s, t]) => disc(4, slateDark, .03, .2, -.37 + s * .11, .99, .15 + t * .1, .004, 6)),
    disc(5, gold, .015, .1, -.37, 1.4, .15, .004, 6),
    ...pennant("#15aaa3", .3, 0, -.3),
    ...[.03, .28].map(x => glow(lamp, .018, .03, x, .38, .07)),
  ];

  // Ottawa (Ruby): a sandstone parliament with copper roofs and a clock tower with a copper spire.
  const gothicSand = "#d8c9a3";
  const ottawa = [
    box(0, gothicSand, .9, .26, .32, 0, .13, -.2), box(0, verd, .86, .08, .28, 0, .3, -.2),
    ...[-1, 1].flatMap(s => [box(1, gothicSand, .2, .24, .34, s * .35, .12, .15), box(1, verd, .18, .07, .32, s * .35, .275, .15)]),
    box(2, gothicSand, .2, .6, .2, 0, .3, .05),
    box(3, gothicSand, .18, .38, .18, 0, .79, .05), box(3, "#f4efe2", .09, .09, .01, 0, .86, .145),
    spire(4, verd, .13, .5, 0, .98, .05),
    ...corners.map(([s, t]) => disc(4, verd, .02, .14, s * .08, 1.05, .05 + t * .08, .004, 6)),
    ...pennant("#a22f47", 0, 1.48, .05),
    glow(lamp, .03, .02, 0, .86, .16), glow(lamp, .02, .03, -.3, .14, -.03), glow(lamp, .02, .03, .3, .14, -.03),
  ];

  // Canberra (Amber): a low grass-roofed parliament under a great four-legged steel flagmast.
  const mast = "#c9d1d8";
  const canberra = [
    box(0, "#7fae5a", 1.0, .06, .72, 0, .03, 0), box(0, "#ece8de", .78, .12, .4, 0, .12, 0),
    box(1, "#d6d2c6", .1, .16, .6, -.45, .08, 0), box(1, "#d6d2c6", .1, .16, .6, .45, .08, 0),
    box(2, "#b8644a", .4, .02, .14, 0, .01, .43), box(2, "#ece8de", .36, .03, .08, 0, .2, .25),
    ...[-.16, -.08, 0, .08, .16].map(x => box(2, "#ffffff", .02, .14, .02, x, .13, .27)),
    box(2, "#8fbe68", .5, .03, .3, 0, .195, 0),
    ...legs(3, mast, .3, .16, .18, .95, .035),
    ...legs(4, mast, .16, .03, .95, 1.75, .03),
    disc(5, mast, .012, .4, 0, 1.95, 0, .006, 6), box(5, "#e9a413", .2, .11, .01, .1, 2.08, 0),
    glow(lamp, .02, .03, -.2, .12, .21), glow(lamp, .02, .03, .2, .12, .21), glow(lamp, .02, .03, 0, 1.76, 0),
  ];

  // Seoul (Amber): a tower on a green hill — the shaft, then the round observation deck, then the mast.
  const seoul = [
    disc(0, "#4f7d3a", .52, .22, 0, .11, 0, .38, 12), disc(0, "#5f8f45", .36, .2, 0, .32, 0, .2, 10),
    disc(1, "#d8d8d8", .07, .32, 0, .58, 0, .055, 10),
    box(1, "#a33b2d", .08, .07, .08, .3, .255, .25), disc(1, "#3a3a3a", .08, .05, .3, .315, .25, .01, 4),
    disc(2, "#e8e8e8", .05, .42, 0, .95, 0, .045, 10),
    disc(3, white, .08, .06, 0, 1.19, 0, .15, 12), disc(3, glass, .15, .1, 0, 1.27, 0, .15, 12),
    disc(3, white, .15, .05, 0, 1.345, 0, .07, 12),
    disc(4, "#e8e8e8", .035, .24, 0, 1.49, 0, .025, 8), disc(4, "#d1342f", .02, .32, 0, 1.77, 0, .012, 8),
    disc(5, white, .01, .2, 0, 2.03, 0, .004, 6), glow("#ff3b30", .02, .03, 0, 2.15, 0),
    ...pennant("#e9a413", .25, .22, -.3, .25),
    ...[[.15, 0], [-.15, 0], [0, .15], [0, -.15]].map(([x, z]) => glow(lamp, .02, .03, x, 1.27, z)),
  ];

  const PIERS = [-.45, -.27, -.09, .09, .27, .45];

  // Berlin (Sapphire): a columned gate — two rows of columns, the entablature, the attic and the chariot.
  const sandBerlin = "#e0d2b0", quadriga = "#4f8f78";
  const berlin = [
    box(0, "#cfc4ae", 1.06, .03, .36, 0, .015, 0),
    ...PIERS.map(x => disc(0, sandBerlin, .035, .45, x, .255, .1, .035, 10)),
    ...PIERS.map(x => disc(1, sandBerlin, .035, .45, x, .255, -.1, .035, 10)),
    box(1, sandBerlin, .04, .45, .3, -.5, .255, 0), box(1, sandBerlin, .04, .45, .3, .5, .255, 0),
    box(2, "#d8c9a6", 1.06, .1, .32, 0, .53, 0),
    box(3, sandBerlin, .64, .14, .28, 0, .65, 0), box(3, sandBerlin, .32, .07, .24, 0, .755, 0),
    box(4, quadriga, .12, .09, .08, 0, .835, -.04),
    ...[-.09, -.03, .03, .09].flatMap(x => [box(4, quadriga, .035, .08, .13, x, .83, .06), box(4, quadriga, .03, .05, .04, x, .895, .13)]),
    disc(5, quadriga, .03, .16, 0, .96, -.05, .015, 8), disc(5, quadriga, .008, .3, .04, 1.03, -.05, .008, 6),
    disc(5, gold, .03, .01, .04, 1.18, -.05, .03, 10),
    ...pennant("#397bcd", -.4, .03, -.14),
    ...[-.18, 0, .18].map(x => glow(lamp, .02, .03, x, .3, 0)),
  ];

  // ---- Hubs. These grow with the number of hubs their owner holds: 1–3, then the full landmark at 4. ----
  const hubGold = "#e2bf74";

  // London Hub: a great white observation wheel leaning on an A-frame over the river.
  const london = (() => {
    const frame = "#f4f6f8", cable = "#c9d1d8", CY = 1.25, RR = .46, out = [
      box(0, water, 1.04, .03, .42, 0, .015, .3), box(0, "#b9b2a4", 1.04, .08, .12, 0, .04, .04),
      box(0, "#c9b48f", .5, .2, .22, 0, .1, -.4), box(0, glass, .52, .05, .24, 0, .225, -.4)];
    // The A-frame leans back to the bank: two legs from z = -0.46 up to the hub.
    const lean = Math.atan2(.4, CY), len = Math.hypot(.4, CY);
    for (const sx of [-1, 1]) {
      out.push(box(0, frame, .04, len / 2, .04, sx * .14, CY * .25, -.36, [lean, 0, 0]));
      out.push(box(1, frame, .04, len / 2, .04, sx * .14, CY * .75, -.16, [lean, 0, 0]));
    }
    out.push(part(1, "disc", "#5c6670", [.06, .2, .06, 12], [0, CY, -.03], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 16; i++) {
      const a = (i + .5) / 16 * 2 * Math.PI, chord = 2 * Math.sin(Math.PI / 16);
      out.push(box(i < 8 ? 2 : 3, frame, RR * chord + .01, .03, .04, RR * Math.sin(a), CY + RR * Math.cos(a), 0, [0, 0, -a]));
      out.push(box(3, frame, (RR - .07) * chord + .01, .02, .03, (RR - .07) * Math.sin(a), CY + (RR - .07) * Math.cos(a), 0, [0, 0, -a]));
    }
    for (let k = 0; k < 12; k++) {
      const b = k * Math.PI / 6, c = b + Math.PI / 12, r = RR + .045;
      out.push(box(3, cable, RR, .008, .008, RR / 2 * Math.sin(b), CY + RR / 2 * Math.cos(b), 0, [0, 0, Math.PI / 2 - b]));
      out.push(part(4, "disc", glass, [.035, .07, .035, 10], [r * Math.sin(c), CY + r * Math.cos(c), 0], [Math.PI / 2, 0, 0]));
      out.push(glow("#7fd3ff", .012, .02, RR * Math.sin(c), CY + RR * Math.cos(c), .03));
    }
    out.push(...pennant(hubGold, 0, CY + RR + .02, 0, .25));
    return out;
  })();

  // Doha Hub: a stepped stone museum on its own island, square and diamond tiers turning as they climb.
  const museum = "#e8dcc4";
  const doha = [
    box(0, water, 1.04, .03, 1.04, 0, .015, 0), box(0, "#d9cdb4", .9, .05, .7, 0, .055, -.1),
    box(0, museum, .7, .2, .5, 0, .18, -.12),
    box(1, museum, .42, .18, .42, 0, .37, -.12, [0, Math.PI / 4, 0]),
    box(1, "#cfc2a6", .9, .02, .14, 0, .09, .32),
    box(2, museum, .36, .16, .36, 0, .54, -.12),
    box(3, museum, .3, .16, .3, 0, .7, -.12, [0, Math.PI / 4, 0]),
    box(4, museum, .2, .2, .2, 0, .88, -.12),
    box(4, dark, .05, .02, .01, -.04, .92, -.015), box(4, dark, .05, .02, .01, .04, .92, -.015),
    box(4, glass, .3, .18, .01, 0, .17, .135),
    disc(5, museum, .05, .06, 0, 1.01, -.12, .02, 8),
    ...pennant(hubGold, .35, .08, .2),
    glow(lamp, .03, .03, 0, .17, .15), glow(lamp, .02, .03, -.3, .1, .32), glow(lamp, .02, .03, .3, .1, .32),
  ];

  // Oslo Hub: white marble roofs sloping down into the fjord, a glass foyer and a metal stage tower.
  const marbleWhite = "#eef0f0", aluminium = "#c4c9cc";
  const oslo = [
    box(0, "#4a7fa0", 1.04, .03, .5, 0, .015, .27),
    box(0, marbleWhite, .5, .03, .5, -.15, .12, .18, [.45, 0, 0]),
    box(0, marbleWhite, .8, .22, .4, 0, .11, -.3),
    box(1, marbleWhite, .4, .03, .4, .3, .2, -.05, [0, 0, -.4]),
    box(1, glass, .6, .16, .2, -.05, .3, -.2),
    box(2, marbleWhite, .82, .03, .46, 0, .395, -.27),
    box(3, aluminium, .3, .3, .26, .1, .56, -.32),
    ...[-.08, 0, .08].map(dx => box(3, "#aeb4b8", .02, .28, .265, .1 + dx, .56, -.32)),
    box(4, aluminium, .26, .2, .22, .1, .81, -.32),
    ...pennant(hubGold, -.3, .41, -.3),
    glow(lamp, .03, .03, -.2, .3, -.09), glow(lamp, .03, .03, .1, .3, -.09),
  ];

  // Dublin Hub: a white cast-iron footbridge arching over the river, with the coloured quays behind.
  const iron2 = "#f2f2ee", quay = "#8c8579";
  // The deck climbs from each quay (z = ±0.29 / 0.39, y = 0.14) to a flat crown at y = 0.45.
  const ramp = Math.atan2(.31, .24), rampLen = Math.hypot(.24, .31), LAMPS = [-.03, .05, .13];
  const deck = (stage, color, w, h, x, lift = 0) => [box(stage, color, w, h, .2, x, .45 + lift, .05),
    box(stage, color, w, h, rampLen, x, .295 + lift, -.17, [-ramp, 0, 0]), box(stage, color, w, h, rampLen, x, .295 + lift, .27, [ramp, 0, 0])];
  const dublin = [
    box(0, "#3f6f80", 1.04, .03, .6, 0, .015, .05),
    box(0, quay, 1.04, .14, .08, 0, .07, -.29), box(0, quay, 1.04, .14, .08, 0, .07, .39),
    ...deck(1, iron2, .24, .03, 0),
    ...[-1, 1].flatMap(s => deck(2, iron2, .02, .07, s * .12, .05)),
    box(2, "#c8553d", .2, .5, .14, -.36, .25, -.43), box(2, "#e3c16f", .18, .56, .14, -.14, .28, -.43),
    ...LAMPS.flatMap(z => [box(3, iron2, .02, .3, .02, -.12, .615, z), box(3, iron2, .02, .3, .02, .12, .615, z),
      box(3, iron2, .26, .025, .025, 0, .77, z)]),
    box(3, "#3e6e8e", .18, .46, .14, .08, .23, -.43),
    ...LAMPS.map(z => disc(4, "#2b2b2b", .03, .06, 0, .81, z, .02, 8)),
    box(4, "#ece6d8", .22, .62, .14, .34, .31, -.43), ...dome(4, verd, .07, .34, .62, -.43),
    ...pennant(hubGold, -.36, .5, -.43),
    ...LAMPS.map(z => glow(lamp, .022, .03, 0, .86, z)),
  ];

  // Washington (Ruby): a white domed capitol — the steps and wings, the portico, the drum, then the dome and its statue.
  const capitol = "#f3f1ea", capShade = "#dcd8cc";
  const washington = [
    box(0, capShade, 1.08, .04, .6, 0, .02, 0), box(0, capitol, .34, .22, .34, -.36, .15, -.06), box(0, capitol, .34, .22, .34, .36, .15, -.06),
    box(0, capitol, .42, .26, .36, 0, .17, -.06),
    ...[-.48, -.4, -.32, -.24, .24, .32, .4, .48].map(x => disc(0, "#ffffff", .016, .2, x, .14, .13, .016, 8)),
    ...[0, 1, 2].map(k => box(1, capShade, .36 - k * .02, .03, .07, 0, .055 + k * .03, .34 - k * .07)),
    ...[-.15, -.09, -.03, .03, .09, .15].map(x => disc(1, "#ffffff", .018, .22, x, .24, .17, .018, 8)),
    box(1, capitol, .4, .04, .16, 0, .37, .12), ...gable(1, capShade, .4, .16, 0, .39, .12),
    box(1, capShade, .36, .03, .36, -.36, .275, -.06), box(1, capShade, .36, .03, .36, .36, .275, -.06),
    disc(2, capShade, .2, .1, 0, .43, -.06, .2, 20), disc(2, capitol, .155, .22, 0, .59, -.06, .155, 20),
    ...Array.from({ length:12 }, (_, i) => disc(2, "#ffffff", .014, .2, .18 * Math.cos(i * Math.PI / 6), .58, -.06 + .18 * Math.sin(i * Math.PI / 6), .014, 6)),
    disc(3, capShade, .205, .04, 0, .72, -.06, .205, 20), disc(3, capitol, .17, .08, 0, .78, -.06, .17, 20),
    disc(4, capitol, .165, .12, 0, .88, -.06, .14, 20), disc(4, capitol, .14, .1, 0, .99, -.06, .085, 20), disc(4, capitol, .085, .05, 0, 1.065, -.06, .04, 16),
    disc(4, "#ffffff", .04, .1, 0, 1.14, -.06, .036, 10),
    disc(5, "#4a5f56", .02, .13, 0, 1.255, -.06, .008, 8), ...pennant("#a22f47", -.36, .29, -.06), ...pennant("#a22f47", .3, .29, -.06),
    glow(lamp, .03, .04, 0, 1.13, -.02), ...[-.36, .36].map(x => glow(lamp, .02, .03, x, .16, .115)),
  ];

  // The square and stages are fixed to a space, so renaming a city keeps its landmark.
  const landmarks = { 1: riga, 3: sofia, 5: doha, 6: tunis, 8: rabat, 9: giza, 11: quito, 13: lima, 14: bogota,
    15: oslo, 16: lisbon, 18: prague, 19: vienna, 21: hanoi, 23: manila, 24: bangkok, 25: dublin, 26: seoul,
    27: canberra, 29: tokyo, 31: colosseum, 32: eiffel, 34: berlin, 35: london, 37: ottawa, 39: washington };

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
  const tree = (stage, x, z, leaf = "#3f7d3a", trunk = "#5b3a29") => [disc(stage, trunk, .02, .2, x, .1, z, .016, 6),
    disc(stage, leaf, .13, .2, x, .3, z, .07, 8)];
  const pine = (stage, x, z, leaf = "#2f5a34") => [disc(stage, "#5b3a29", .02, .08, x, .04, z, .016, 6),
    disc(stage, leaf, .12, .36, x, .26, z, .005, 8)];
  const post = (stage, x, z, color = "#1f2a2e") => [disc(stage, color, .012, .42, x, .21, z, .012, 6),
    box(stage, color, .05, .06, .05, x, .45, z), glow(lamp, .022, .035, x, .41, z)];
  const flowers = (stage, bloom, x, z, w = .24) => [box(stage, "#6b4a35", w, .05, .08, x, .025, z),
    box(stage, bloom, w - .02, .04, .06, x, .07, z)];
  const vehicle = (stage, color, x, z, long = .22, top = color) => [box(stage, color, long, .07, .1, x, .085, z),
    box(stage, top, long * .55, .06, .09, x - long * .05, .15, z),
    wheel(stage, x - long * .32, z - .05), wheel(stage, x + long * .32, z - .05),
    wheel(stage, x - long * .32, z + .05), wheel(stage, x + long * .32, z + .05)];
  const house = (stage, wall, roof, x, z, door) => [box(stage, wall, .18, .16, .14, x, .08, z),
    ...gable(stage, roof, .2, .16, x, .16, z), ...(door ? [box(stage, door, .04, .08, .01, x, .04, z + .075)] : [])];
  const animal = (stage, color, x, z, neck = .12) => [box(stage, color, .16, .08, .07, x, .17, z),
    box(stage, color, .03, neck, .03, x + .07, .17 + neck / 2, z), box(stage, color, .06, .04, .04, x + .09, .19 + neck, z),
    ...[[-.06, -.025], [-.06, .025], [.06, -.025], [.06, .025]].map(([dx, dz]) => box(stage, color, .02, .13, .02, x + dx, .065, z + dz))];
  const stall = (stage, body, awning, x, z) => [box(stage, body, .26, .12, .12, x, .06, z),
    disc(stage, "#5b3a29", .01, .3, x - .12, .15, z - .06, .01, 5), disc(stage, "#5b3a29", .01, .3, x + .12, .15, z - .06, .01, 5),
    box(stage, awning, .3, .02, .18, x, .31, z)];
  const bush = (stage, x, z) => [disc(stage, "#2e5e2a", .08, .14, x, .07, z, .05, 8),
    disc(stage, "#c0392b", .015, .015, x + .04, .1, z + .05), disc(stage, "#c0392b", .015, .015, x - .05, .09, z + .03)];
  const bike = (stage, color, x, z) => [box(stage, color, .14, .03, .03, x, .1, z), box(stage, "#333333", .07, .025, .04, x - .02, .13, z),
    box(stage, "#333333", .01, .07, .08, x + .07, .13, z), wheel(stage, x - .06, z), wheel(stage, x + .06, z)];
  const tuktuk = (stage, color, x, z) => [box(stage, color, .18, .08, .11, x, .09, z), box(stage, "#222222", .2, .02, .13, x, .23, z),
    box(stage, "#cccccc", .01, .1, .01, x - .09, .175, z - .06), box(stage, "#cccccc", .01, .1, .01, x - .09, .175, z + .06),
    wheel(stage, x + .07, z), wheel(stage, x - .06, z - .05), wheel(stage, x - .06, z + .05)];
  const kangaroo = (stage, x, z, c = "#a0673a") => [box(stage, c, .06, .14, .05, x, .14, z, [0, 0, -.3]),
    box(stage, c, .14, .025, .025, x - .08, .05, z, [0, 0, .3]), box(stage, c, .05, .04, .03, x + .05, .24, z),
    box(stage, c, .1, .03, .05, x, .015, z)];
  const train = (stage, color, x, z) => [box(stage, "#9a948a", .5, .04, .14, x, .02, z),
    box(stage, color, .2, .12, .1, x - .11, .1, z), box(stage, color, .2, .12, .1, x + .11, .1, z),
    box(stage, "#f4efe2", .42, .02, .102, x, .12, z)];
  const scenery = {
    // Washington: a tall stone needle, a long pool and cherry trees, then a yellow school bus, a food truck and flowers.
    39: [
      box(0, "#efece2", .08, .66, .08, -.7, .33, -.66), spire(0, "#efece2", .056, .09, -.7, .66, -.66),
      box(0, "#d8d2c0", .52, .02, .2, -.5, .01, .72), box(0, water, .46, .012, .14, -.5, .024, .72),
      ...blossom(0, .7, -.68), ...blossom(1, .74, -.2),
      ...vehicle(2, "#f2b632", .56, .74, .3), ...stall(3, "#ffffff", "#397bcd", .1, .76),
      ...flowers(4, "#c0392b", -.76, .1, .14), ...flowers(4, "#ffffff", -.76, .2, .14),
    ],
    // London Hub: a train at the platform and a red phone box, then a red bus, a black cab, a plane tree and a lamp.
    35: [
      ...train(0, "#3b5c8c", .45, -.76), box(0, "#c0392b", .07, .22, .07, -.76, .11, .3), box(0, "#f4d03f", .05, .03, .072, -.76, .18, .3),
      box(1, "#c0392b", .28, .1, .11, .62, .1, .7), box(1, "#c0392b", .28, .09, .11, .62, .2, .7), box(1, "#2b3a44", .26, .03, .112, .62, .21, .7),
      wheel(1, .53, .65), wheel(1, .71, .65), wheel(1, .53, .75), wheel(1, .71, .75),
      ...vehicle(2, "#1c1c1c", -.66, .72, .2), ...tree(3, -.72, -.6, "#4f7f3a"), ...post(4, .76, .1),
    ],
    // Doha Hub: a metro train, a wooden dhow and palms, then a lantern stall, a slim tower and a falcon on its perch.
    5: [
      ...train(0, "#7d2c3b", -.45, -.76), ...palmTree(0, .72, -.7), ...palmTree(0, -.76, .1),
      box(0, water, .34, .012, .2, .66, .006, .7), box(0, "#8b5a2b", .26, .05, .08, .66, .04, .7),
      disc(0, "#5b3a29", .008, .3, .64, .2, .7, .008, 5), box(0, "#f4efe2", .02, .2, .14, .64, .22, .7, [0, .3, 0]),
      ...stall(1, "#7a5634", "#2a6f6f", -.68, .72), disc(2, "#6a8fa8", .08, .7, .74, .35, .05, .05, 10),
      box(3, "#5b3a29", .02, .2, .02, .1, .1, .78), box(3, "#8a6a4a", .05, .05, .04, .1, .22, .78),
      glow(lamp, .02, .03, -.68, .25, .78),
    ],
    // Oslo Hub: a blue tram and pines, a little sailboat, then a floating sauna, a bike and a lamp.
    15: [
      ...train(0, "#2f5d9c", .45, -.76), ...pine(0, -.72, -.7), ...pine(0, -.76, -.4),
      box(0, "#4a7fa0", .34, .012, .22, .66, .006, .7), box(0, "#f4f4f4", .22, .04, .07, .66, .03, .7),
      disc(0, "#8b5a2b", .008, .34, .66, .2, .7, .008, 5), box(0, "#f4efe2", .01, .22, .12, .66, .2, .66, [0, 0, 0]),
      box(1, "#a3352a", .2, .14, .14, -.66, .09, .72), ...gable(1, "#2b2b2b", .22, .16, -.66, .16, .72),
      ...bike(2, "#e9a413", 0, .78), ...pine(3, .76, .05), ...post(4, -.2, .78, "#2c3e50"),
    ],
    // Dublin Hub: a green coastal train, painted front doors and a green postbox, then a pub with flower baskets, a bike and a tree.
    25: [
      ...train(0, "#2e7d4f", -.45, -.76), box(0, "#9c4a33", .34, .28, .06, .66, .14, .76),
      ...[["#c0392b", .56], ["#2a6fb5", .66], ["#f1c40f", .76]].map(([c, x]) => box(0, c, .05, .1, .01, x, .05, .725)),
      disc(0, "#2e7d4f", .035, .16, -.76, .08, .3, .035, 10), disc(0, "#2e7d4f", .04, .03, -.76, .175, .3, .02, 10),
      box(1, "#1f4d3a", .26, .2, .14, -.68, .1, .72), box(1, "#c0392b", .2, .03, .03, -.68, .17, .8),
      ...bike(2, "#c0392b", .7, .05), ...tree(3, .72, -.68, "#4f8a3c"), ...post(4, 0, .78),
    ],
    // Riga: pines, an amber stall, then flowers, a market hall and a lamp.
    1: [
      ...pine(0, -.72, -.7), ...pine(0, .72, -.7), ...pine(3, -.76, -.1),
      ...stall(0, "#7a5634", "#e9a413", .66, .68),
      disc(0, "#f0a830", .025, .02, .6, .13, .68), disc(0, "#d9822b", .025, .02, .66, .13, .68), disc(0, "#ffcc4d", .025, .02, .72, .13, .68),
      part(2, "disc", "#8c9aa3", [.12, .32, .12, 12], [-.66, 0, .7], [0, 0, Math.PI / 2]),
      ...flowers(1, "#d94f70", 0, .78), ...post(4, .3, .78),
    ],
    // Sofia: rose beds, a linden tree and a fountain, then a bench and a lamp.
    3: [
      ...flowers(0, "#e24e81", -.68, -.74), ...flowers(0, "#c0392b", .68, -.74), ...tree(0, -.7, .66, "#5e9a3a"),
      disc(0, "#cfc6b4", .14, .08, .68, .04, .66, .15, 16), disc(0, "#6fb7d9", .11, .02, .68, .085, .66),
      disc(1, "#cfc6b4", .03, .18, .68, .17, .66, .02, 8),
      box(2, "#7a5634", .26, .04, .08, -.72, .1, .1), box(2, "#7a5634", .26, .1, .02, -.72, .15, .06),
      ...flowers(3, "#f5a6c0", .74, .05, .2), ...post(4, 0, .78, "#2c3e50"),
    ],
    // Lima: palms, a wall with a carved wooden balcony and a bronze fountain, then a taxi.
    13: [
      ...palmTree(0, -.7, -.7), ...palmTree(0, .72, -.68),
      box(0, "#e8b04a", .3, .3, .06, -.68, .15, .76), box(0, "#4a2c1a", .22, .1, .07, -.68, .2, .7),
      disc(0, "#8a6a3a", .13, .07, .68, .035, .68, .14, 14), disc(0, "#4aa3c8", .1, .02, .68, .075, .68),
      disc(1, "#8a6a3a", .025, .2, .68, .17, .68, .02, 8),
      ...vehicle(2, "#f2c12e", 0, .78), ...palmTree(3, .76, 0), glow(lamp, .02, .03, .68, .28, .68),
    ],
    // Quito: a snowy volcano, a llama and a white house, then a second llama, flowers and a lamp.
    11: [
      disc(0, "#6b5a4a", .22, .42, -.66, .21, -.66, .05, 10), disc(0, "#f4f4f4", .055, .06, -.66, .45, -.66, .02, 8),
      ...animal(0, "#efe6d6", .64, .68), ...house(0, whitewash, "#b5452f", .68, -.7, "#3e8a5a"),
      ...animal(2, "#8b6b4a", -.7, .64), ...flowers(3, "#e74c3c", 0, .78), ...post(4, -.76, .05),
    ],
    // Bogotá: coffee bushes, sacks of beans and a yellow house, then a painted bus.
    14: [
      ...bush(0, -.7, -.72), ...bush(0, -.76, -.46), ...bush(0, .72, -.72),
      box(0, "#b89a6a", .08, .1, .06, .62, .05, .7), box(0, "#b89a6a", .08, .1, .06, .72, .05, .7), box(0, "#a8895a", .08, .1, .06, .67, .15, .7),
      ...house(0, "#f2d16b", "#b5452f", -.68, .7, "#2e7d4f"),
      ...vehicle(3, "#f1c40f", .1, .78, .3, "#2e86de"), box(3, "#e74c3c", .3, .015, .102, .1, .1, .78),
      ...bush(4, .76, .05),
    ],
    // Tunis: a white house with a blue door, an olive tree, a date palm and pots, then a domed house.
    6: [
      box(0, "#f7f4ec", .2, .18, .16, -.68, .09, .7), box(0, "#2a6fb5", .05, .09, .01, -.68, .045, .785),
      box(0, "#2a6fb5", .04, .04, .01, -.62, .12, .785),
      ...tree(0, .7, -.7, "#8a9a5b", "#6b5a45"), ...palmTree(0, -.72, -.72),
      disc(0, "#c8643a", .04, .08, .64, .04, .7, .03, 8), disc(0, "#2a6fb5", .035, .07, .72, .035, .74, .025, 8),
      disc(1, "#3f7d3a", .06, .08, .76, .04, .62, .04, 8), disc(1, "#ffffff", .02, .02, .76, .085, .62),
      box(3, "#f7f4ec", .18, .22, .14, .74, .11, .05), ...dome(3, "#2a6fb5", .06, .74, .22, .05),
      ...tree(4, 0, -.78, "#8a9a5b", "#6b5a45"),
    ],
    // Rabat: a tagine stall, a tiled fountain and a palm, then a lamp, a rug and a cart.
    8: [
      box(0, "#7a5634", .28, .12, .12, .66, .06, .7),
      ...[.58, .66, .74].flatMap(x => [disc(0, "#b5532d", .04, .02, x, .13, .7, .04, 10), disc(0, "#c8643a", .035, .06, x, .17, .7, .004, 10)]),
      box(0, "#2e8b7a", .28, .3, .06, -.7, .15, .76), box(0, "#f2efe8", .08, .12, .01, -.7, .18, .725),
      box(0, "#1f6f8b", .2, .05, .1, -.7, .025, .68), ...palmTree(0, .72, -.7),
      ...post(1, -.76, -.05, "#8a6142"), box(2, "#b0302c", .26, .01, .16, 0, .005, .76),
      box(4, "#8b5a2b", .2, .06, .12, .74, .13, .05), wheel(4, .74, -.02), wheel(4, .74, .12),
    ],
    // Hanoi: a banana plant, a motorbike and conical hats, then a street-food stool set, lanterns and a second bike.
    21: [
      disc(0, "#7a8a3a", .025, .25, -.7, .125, -.7, .02, 6),
      box(0, "#5f9a3a", .3, .02, .08, -.7, .28, -.7, [0, .6, .4]), box(0, "#5f9a3a", .3, .02, .08, -.7, .28, -.7, [0, -.9, -.4]),
      ...bike(0, "#c0392b", .66, .7),
      disc(0, "#e8d8a8", .07, .05, -.66, .025, .72, .004, 10), disc(0, "#e8d8a8", .07, .05, -.5, .025, .78, .004, 10),
      box(1, "#8a8a8a", .12, .06, .08, 0, .03, .76), box(2, "#e74c3c", .04, .04, .04, -.1, .02, .76), box(2, "#2e86de", .04, .04, .04, .1, .02, .76),
      disc(3, "#5b3a29", .01, .4, .74, .2, -.7, .01, 6), disc(3, "#f4b400", .045, .08, .74, .36, -.7, .045, 10),
      ...bike(4, "#2e86de", .68, .05), glow("#f4b400", .03, .04, .74, .3, -.7),
    ],
    // Bangkok: a tuk-tuk, a long-tail boat on a canal and a golden spirit house, then a palm, a cart and a second tuk-tuk.
    24: [
      ...tuktuk(0, "#1f8a70", .66, .7),
      box(0, water, .5, .012, .16, -.6, .006, .74), box(0, "#8b4a2b", .34, .04, .06, -.6, .03, .74), box(0, "#e74c3c", .04, .06, .04, -.45, .07, .74),
      box(0, "#d4a537", .04, .2, .04, .7, .1, -.7), box(0, "#e8c25a", .12, .08, .1, .7, .24, -.7), disc(0, "#d4a537", .08, .08, .7, .32, -.7, .005, 4),
      ...palmTree(1, -.72, -.7), box(2, "#c0392b", .16, .1, .1, 0, .08, -.78), wheel(2, -.05, -.72), wheel(2, .05, -.72),
      ...tuktuk(4, "#2a5fa8", -.7, .05), glow("#ffcf5a", .02, .03, .7, .3, -.64),
    ],
    // Manila: a jeepney, fiesta bunting and coconut palms, then a corner shop and a tricycle.
    23: [
      ...vehicle(0, "#d9d9d9", .6, .72, .3, "#f4f4f4"), box(0, "#e74c3c", .3, .015, .102, .6, .1, .72),
      box(0, "#2e86de", .3, .015, .102, .6, .12, .72), box(0, "#d4a537", .02, .04, .02, .74, .15, .72),
      disc(0, "#5b3a29", .01, .5, -.8, .25, -.76, .01, 5), disc(0, "#5b3a29", .01, .5, -.3, .25, -.76, .01, 5),
      box(0, "#5b3a29", .5, .006, .006, -.55, .48, -.76),
      ...["#e74c3c", "#f1c40f", "#2e86de", "#ffffff", "#2ecc71"].map((c, i) => box(0, c, .05, .06, .005, -.75 + i * .1, .44, -.76)),
      ...palmTree(0, .72, -.7), ...palmTree(2, .78, -.2),
      box(1, "#3e8a5a", .24, .18, .14, -.7, .09, .7), box(1, "#d9a45b", .28, .02, .2, -.7, .2, .72), box(1, "#f4d03f", .14, .06, .01, -.7, .11, .775),
      box(3, "#2e86de", .12, .1, .1, 0, .1, .78), wheel(3, -.04, .73), wheel(3, .05, .83),
    ],
    // Lisbon: a yellow tram, a blue-tiled wall and a jacaranda, then a pink house, a sardine grill and a yellow house.
    16: [
      box(0, "#f2c12e", .3, .14, .12, .62, .12, .72), box(0, "#f4efe2", .3, .03, .12, .62, .205, .72),
      box(0, "#3d5f7a", .24, .05, .122, .62, .15, .72), wheel(0, .52, .72), wheel(0, .72, .72),
      box(0, "#333333", .01, .16, .01, .62, .29, .72, [0, 0, .5]),
      box(0, "#f4f4f4", .3, .26, .05, -.7, .13, .76),
      ...[[-.78, .08], [-.66, .08], [-.72, .18], [-.6, .18]].map(([x, y]) => box(0, "#2a5fa8", .06, .06, .01, x, y, .73)),
      ...tree(0, .72, -.7, "#9b6fd0"), ...house(2, "#f29bb8", "#c0552d", -.7, -.7),
      box(3, "#333333", .16, .1, .08, 0, .05, .78),
      ...[-.04, 0, .04].map(x => box(3, "#b8c4cc", .015, .01, .05, x, .105, .78)),
      ...house(4, "#f2d16b", "#c0552d", -.76, -.2),
    ],
    // Vienna: a horse carriage and chestnut trees, then a café table with a chocolate cake, a lamp and a bench.
    19: [
      box(0, "#1c1c1c", .16, .1, .12, .74, .14, .7), box(0, "#1c1c1c", .18, .02, .14, .74, .22, .7),
      wheel(0, .69, .63), wheel(0, .79, .63), wheel(0, .69, .77), wheel(0, .79, .77),
      ...animal(0, "#6b4a35", .56, .7, .08),
      ...tree(0, -.72, -.7, "#4f8a3c"), ...tree(0, .72, -.7, "#4f8a3c"),
      ...cafeTable(1, -.66, .7), disc(1, "#3b2418", .04, .04, -.66, .2, .7),
      ...post(2, -.76, .1, "#2e3b2e"),
      box(3, "#2e5b3a", .26, .04, .08, .2, .1, .78), box(3, "#2e5b3a", .26, .1, .02, .2, .15, .82),
      ...tree(4, .76, 0, "#5a9a46"),
    ],
    // Prague: red-roofed houses and a statue, then a second statue, a lamp, a pastry stall and a tree.
    18: [
      ...house(0, "#f2e2b8", "#a63a2a", -.7, -.7, "#5b3a29"), ...house(0, "#e8c4a0", "#a63a2a", -.4, -.74),
      box(0, bridgeStone, .08, .1, .08, .66, .05, .7), box(0, "#3b3b3b", .04, .14, .04, .66, .17, .7),
      box(1, bridgeStone, .08, .1, .08, -.66, .05, .7), box(1, "#3b3b3b", .04, .14, .04, -.66, .17, .7),
      ...house(2, "#f0d6d0", "#a63a2a", .7, -.72),
      ...post(1, .76, .1), box(3, "#7a5634", .2, .12, .1, 0, .06, .78), disc(3, "#d9a45b", .025, .12, 0, .18, .78, .025, 8),
      ...tree(4, -.76, .1, "#4f7d3a"),
    ],
    // Ottawa: red maples, a canoe on the water and tulips, then more tulips, a bench and a pine.
    37: [
      ...tree(0, -.72, -.7, "#c0392b"), ...tree(0, .72, -.7, "#e67e22"),
      box(0, water, .4, .012, .2, .62, .006, .72), box(0, "#b23a1e", .3, .04, .07, .62, .03, .72),
      box(0, "#c8a165", .02, .01, .18, .62, .06, .72, [0, .6, 0]),
      ...flowers(0, "#e24e81", -.66, .72), ...flowers(1, "#f1c40f", -.66, .6),
      box(2, "#5b3a29", .07, .04, .24, .76, .1, .05), ...pine(3, -.76, -.1), ...flowers(4, "#ffffff", 0, .78),
    ],
    // Canberra: a kangaroo, gum trees and a lake, then a water jet, flowers and a second kangaroo.
    27: [
      ...kangaroo(0, .66, .7),
      disc(0, "#e8e2d6", .018, .3, -.72, .15, -.7, .014, 6), disc(0, "#8fa89a", .12, .16, -.72, .36, -.7, .06, 8),
      disc(1, "#e8e2d6", .018, .3, .72, .15, -.7, .014, 6), disc(1, "#8fa89a", .12, .16, .72, .36, -.7, .06, 8),
      box(0, water, .5, .012, .2, -.6, .006, .72), disc(3, "#e8f4fa", .012, .6, -.6, .3, .72, .03, 6),
      ...flowers(2, "#d35400", 0, .78), ...kangaroo(4, -.76, .05, "#8a5a32"),
    ],
    // Seoul: a tiled-roof house, a fence of padlocks and a pine, then a second pine, a street cart and a lantern.
    26: [
      box(0, "#f2ece0", .24, .14, .14, -.68, .07, .7), ...gable(0, "#3a3f45", .3, .2, -.68, .14, .7),
      box(0, "#5c6670", .26, .02, .02, .66, .18, .74), box(0, "#5c6670", .02, .18, .02, .54, .09, .74), box(0, "#5c6670", .02, .18, .02, .78, .09, .74),
      ...["#e74c3c", "#f1c40f", "#e84a8a", "#2e86de", "#2ecc71"].map((c, i) => box(0, c, .025, .03, .015, .58 + i * .04, .15, .75)),
      ...pine(0, .72, -.7, "#2d5a3c"), ...pine(2, -.72, -.7, "#2d5a3c"),
      box(3, "#c0392b", .18, .1, .1, 0, .1, .78), box(3, "#e74c3c", .2, .02, .12, 0, .26, .78),
      ...post(4, -.76, .05, "#5b3a29"),
    ],
    // Berlin: a little two-stroke car, a sausage stand, a painted wall slab and a lime tree, then a crossing light and a bike.
    34: [
      ...vehicle(0, "#9fc5d8", .66, .7, .2, "#f4efe2"),
      box(0, "#e9e2d0", .2, .16, .12, -.68, .08, .72), box(0, "#c0392b", .22, .04, .13, -.68, .18, .72),
      box(0, "#9a9a94", .06, .32, .24, .76, .16, -.6), box(0, "#e84a8a", .065, .08, .12, .76, .12, -.62), box(0, "#2ecc71", .065, .06, .08, .76, .24, -.56),
      ...tree(0, -.72, -.7, "#6a9a3a"),
      disc(1, "#333333", .012, .36, 0, .18, -.78, .012, 6), box(1, "#222222", .05, .1, .04, 0, .4, -.78),
      glow("#e74c3c", .015, .02, 0, .42, -.76), glow("#2ecc71", .015, .02, 0, .38, -.76),
      ...bike(3, "#2e86de", -.66, .05), ...tree(4, .76, .1, "#6a9a3a"),
    ],
    // Rome: cypress trees, a pizza table, a mint Vespa, then a parasol, a fountain and a second table.
    31: [
      ...cypress(0, -.74, -.72), ...cypress(0, .74, -.72), ...cypress(2, -.76, -.15),
      disc(0, "#7a5634", .03, .16, .66, .08, .64), disc(0, "#f2efe8", .16, .02, .66, .17, .64),
      disc(0, "#e9b96e", .12, .02, .66, .19, .64), disc(0, "#c0392b", .1, .012, .66, .205, .64),
      disc(0, "#fff7e0", .025, .01, .63, .215, .62, .025, 6), disc(0, "#fff7e0", .025, .01, .7, .215, .67, .025, 6),
      disc(0, "#3e8e41", .018, .01, .68, .215, .6, .018, 6), disc(0, "#3e8e41", .018, .01, .62, .215, .68, .018, 6),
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
    32: [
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
    29: [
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
    9: [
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
  // Scenes for the spaces without a landmark, in the same frame. They never grow.
  // Corners are wider: their scenes reach ±1.5 along the board's edge.
  const at0 = props => props.flat().map(p => ({ ...p, stage:0 }));
  const steel = "#7d8f99", concrete = "#d5d2c8", hazard = "#f2b632", navy = "#27405c", pavement = "#c9c2b2";
  const column = (x, z, h, r = .035) => disc(0, "#f6f0e0", r, h, x, .12 + h / 2, z, r * .9, 10);
  // A round tent with coloured gores, for the Fortune fairgrounds.
  function tent(x, z, r, color, trim) {
    const out = [disc(0, trim, r, .34, x, .17, z, r, 12), disc(0, color, r * 1.12, .3, x, .49, z, .03, 12),
      disc(0, "#5b4633", .012, .22, x, .73, z, .012, 6), box(0, color, .13, .07, .012, x + .07, .8, z)];
    for (let i = 0; i < 12; i += 2) {
      const a = i / 12 * 2 * Math.PI;
      out.push(box(0, color, r * .46, .33, .02, x + r * .99 * Math.sin(a), .17, z + r * .99 * Math.cos(a), [0, a, 0]));
    }
    return out;
  }
  function bigWheel(x, z, r, color) {
    const y = r + .16, out = [box(0, steel, .03, y * 1.04, .03, x - .16, y / 2, z, [0, 0, -.3]), box(0, steel, .03, y * 1.04, .03, x + .16, y / 2, z, [0, 0, .3])];
    const cabins = ["#e24e81", "#ffcf5a", "#42b3c8", "#f07b3f"];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 2 * Math.PI, cx = x + r * Math.cos(a), cy = y + r * Math.sin(a);
      out.push(box(0, color, .54 * r, .025, .03, cx, cy, z, [0, 0, a + Math.PI / 2]));
      if (i < 6) out.push(box(0, "#efe7d6", 2 * r, .014, .014, x, y, z, [0, 0, a]));
      out.push(box(0, cabins[i % 4], .09, .09, .09, cx, cy - .06, z + .05));
    }
    return [...out, part(0, "disc", gold, [.05, .1, .05, 10], [x, y, z], [Math.PI / 2, 0, 0])];
  }
  // A columned hall with a pediment, shared by the Treasury and the tax offices.
  function hall(wall, roof, w) {
    const out = [box(0, "#bfb7a6", w + .2, .06, .74, 0, .03, 0), box(0, "#d8d0bf", w + .1, .06, .64, 0, .09, 0),
      box(0, wall, w, .52, .42, 0, .38, -.08), box(0, "#f6f0e0", w + .06, .07, .58, 0, .67, 0),
      ...gable(0, roof, w + .08, .6, 0, .7, 0)];
    for (let i = 0; i < 5; i++) out.push(column((i - 2) * (w - .1) / 4, .24, .5));
    return [...out, box(0, dark, .13, .28, .02, 0, .26, .14)];
  }
  const coins = (x, z, n) => Array.from({ length:n }, (_, i) => disc(0, i % 2 ? gold : "#e0a63a", .075, .035, x + (i % 3 - 1) * .008, .018 + i * .036, z, .075, 14));
  const fairground = [bigWheel(-.3, -.35, .46, "#8d56a0"), tent(.45, .12, .27, "#8d4aa0", "#fff0d2"), stall(0, "#c0504d", gold, -.5, .6),
    flowers(0, "#e24e81", .15, .74), post(0, .76, .7), tree(0, .7, -.6)];
  const vault = [hall("#ece2c8", "#1d7a70", 1), coins(-.62, .6, 7), coins(-.44, .7, 4), coins(.6, .62, 5), bush(0, .3, .72), post(0, -.76, -.5), post(0, .76, -.5)];
  const cooling = (x, z, h, r) => [disc(0, concrete, r, h * .6, x, h * .3, z, r * .66, 18), disc(0, "#e4e1d8", r * .66, h * .4, x, h * .8, z, r * .78, 18),
    disc(0, "#5d6668", r * .7, .012, x, h, z, r * .7, 18), disc(0, "#ffffff", r * .55, .1, x + .05, h + .12, z, r * .7, 9), disc(0, "#ffffff", r * .6, .12, x + .16, h + .25, z, r * .4, 9)];
  const turbine = (x, z, h, turn) => [disc(0, "#f4f4f0", .025, h, x, h / 2, z, .014, 8), box(0, "#e6e6e0", .05, .05, .1, x, h, z),
    ...[0, 1, 2].map(k => { const a = turn + k * 2 * Math.PI / 3; return box(0, "#ffffff", .035, .34, .012, x - .17 * Math.sin(a), h + .17 * Math.cos(a), z + .06, [0, 0, a]); })];
  const specials = Object.fromEntries(Object.entries({
    // Start: a dark gantry with a lit frame over a road, with bunting, a kiosk and a camper setting off.
    0: [box(0, "#59626a", 2.9, .02, .5, 0, .01, .22), ...[-1.2, -.8, -.4, 0, .4, .8, 1.2].map(x => box(0, "#fff3cf", .2, .012, .03, x, .026, .22)),
      ...[-.72, .72].flatMap(x => [box(0, "#1c2233", .13, 1.1, .16, x, .55, .22), box(0, gold, .2, .05, .24, x, .035, .22), part(0, "glow", "#5fffc0", [.012, .92, .012, 6], [x, .56, .306])]),
      box(0, "#1c2233", 1.57, .2, .2, 0, 1.04, .22), box(0, gold, 1.6, .025, .22, 0, 1.15, .22),
      ...[.96, 1.12].map(y => part(0, "glow", "#5fffc0", [.012, 1.5, .012, 6], [0, y, .325], [0, 0, Math.PI / 2])),
      ...Array.from({ length:22 }, (_, i) => box(0, (i + (i > 10)) % 2 ? "#0c0f18" : "#f1f3f8", .06, .06, .02, (i % 11 - 5) * .06, i > 10 ? 1.01 : 1.07, .325)),
      ...Array.from({ length:11 }, (_, i) => box(0, ["#e24e81", gold, "#42b3c8"][i % 3], .07, .08, .012, (i - 5) * .27, .56 - .0055 * (25 - (i - 5) ** 2), -.4)),
      ...[-1.42, 1.42].map(x => disc(0, "#5b4633", .016, .62, x, .31, -.4, .016, 6)),
      vehicle(0, "#e8562a", 1.08, .24, .34, "#fff3cf"), stall(0, "#c0504d", "#ffe3a0", -1.15, -.55), tree(0, 1.2, -.62), tree(0, .8, -.7, "#5c9a45"), flowers(0, "#e24e81", -.4, .72, .5), flowers(0, gold, .4, .72, .5)],
    // Lock-up: a stone gaol with barred windows, corner towers and a yard wall.
    10: [box(0, "#8b8172", 1.7, .06, 1, 0, .03, -.2), box(0, "#d8c6a4", 1.3, .62, .56, 0, .37, -.3), box(0, "#8b7a62", 1.38, .07, .64, 0, .7, -.3),
      ...[-.74, .74].flatMap(x => [disc(0, "#a39278", .2, .92, x, .49, -.3, .18, 12), disc(0, "#6d4a3a", .25, .26, x, 1.08, -.3, .01, 12)]),
      ...[-.42, .42].flatMap(x => [box(0, "#20262a", .24, .22, .02, x, .45, -.015), ...[-.07, 0, .07].map(d => box(0, "#d9d4c6", .018, .23, .03, x + d, .45, -.005))]),
      box(0, "#4a3527", .24, .38, .03, 0, .25, -.01), box(0, gold, .035, .035, .03, .07, .24, .01),
      ...[-1.15, 1.15].map(x => box(0, "#a39278", .56, .3, .09, x, .15, -.3)), box(0, "#c9bda4", .5, .02, .7, 0, .01, .42), post(0, -.42, .3), post(0, .42, .3),
      vehicle(0, navy, -1.05, .5, .34, "#f4f1ea"), tree(0, 1.25, .5), bush(0, .85, .62)],
    // Rest Stop: a timber café, parasols and a picnic lawn beside a pond.
    20: [box(0, "#a9764a", .95, .46, .5, -.62, .23, -.42), ...gable(0, "#b5432f", 1.05, .62, -.62, .46, -.42), box(0, "#dff1f5", .28, .2, .02, -.86, .27, -.165), box(0, dark, .17, .32, .02, -.42, .16, -.165),
      box(0, "#fff3cf", .9, .03, .24, -.62, .4, -.06, [.25, 0, 0]), box(0, "#e2c79a", 1.15, .025, .62, -.62, .012, .16),
      parasol(0, "#e24e81", -1, .24), cafeTable(0, -1, .24), parasol(0, "#1f8a86", -.36, .28), cafeTable(0, -.36, .28),
      disc(0, water, .42, .02, .78, .012, .28, .42, 22), box(0, "#f4efe2", .1, .05, .06, .7, .05, .24), box(0, "#f4efe2", .1, .05, .06, .95, .05, .36),
      tree(0, 1.3, -.4), tree(0, .4, -.6), tree(0, .85, -.62, "#5c9a45"), pine(0, 1.3, .1), flowers(0, gold, .1, .7, .4), bush(0, 1.25, .7)],
    // To Lock-up: a patrol office with a barrier across the road, cones and a van.
    30: [box(0, "#59626a", 2.9, .02, .52, 0, .01, .28), ...[-1.2, -.7, -.2, .3, .8, 1.3].map(x => box(0, "#fff3cf", .2, .012, .03, x, .026, .28)),
      box(0, "#e9e2d2", .9, .42, .46, -.75, .21, -.45), box(0, navy, .98, .08, .54, -.75, .46, -.45), box(0, "#3d5f7a", .5, .16, .02, -.66, .26, -.215), box(0, dark, .13, .28, .02, -1.08, .14, -.215),
      disc(0, "#5a6b74", .02, .3, -.75, .64, -.45), disc(0, "#d8443a", .05, .07, -.75, .81, -.45, .05, 10),
      box(0, "#f4f1ea", .09, .4, .09, .1, .2, -.06), ...Array.from({ length:8 }, (_, i) => box(0, i % 2 ? "#d8443a" : "#f7f2e6", .13, .05, .05, .17 + i * .125, .38, -.06)), box(0, "#f4f1ea", .06, .36, .06, 1.12, .18, -.06),
      ...[-.2, .05, .3].flatMap(x => [disc(0, "#f07b3f", .05, .14, x, .08, .68, .01, 10), box(0, "#f07b3f", .12, .015, .12, x, .008, .68)]),
      vehicle(0, navy, .72, .3, .42, "#f4f1ea"), disc(0, "#d8443a", .025, .05, .66, .205, .3), tree(0, 1.25, -.6), tree(0, .75, -.65), post(0, .3, -.6)],
    7: fairground, 22: fairground, 36: fairground, 2: vault, 17: vault, 33: vault,
    // Civic Tax: a town hall with a clock tower.
    4: [hall("#d9a38f", "#6d2f28", 1.1), box(0, "#d9a38f", .24, .42, .24, 0, 1.02, -.05), box(0, "#f6f0e0", .29, .05, .29, 0, 1.24, -.05), spire(0, "#6d2f28", .2, .3, 0, 1.26, -.05),
      part(0, "disc", "#fff6d8", [.08, .02, .08, 16], [0, 1.05, .08], [Math.PI / 2, 0, 0]), box(0, dark, .012, .06, .01, 0, 1.075, .095), box(0, dark, .045, .012, .01, .02, 1.05, .095), coins(.6, .66, 6), post(0, -.6, .66), bush(0, -.2, .72)],
    // Estate Tax: a manor behind clipped hedges.
    38: [box(0, "#e6d3ae", 1.05, .46, .4, 0, .23, -.36), ...gable(0, "#5d6f7d", 1.15, .5, 0, .46, -.36), ...[-.42, .42].flatMap(x => [box(0, "#e6d3ae", .26, .6, .48, x, .3, -.32), spire(0, "#5d6f7d", .25, .24, x, .6, -.32)]),
      ...[-.42, -.17, .17, .42].map(x => box(0, "#3d5f7a", .09, .14, .02, x, .3, Math.abs(x) > .3 ? -.075 : -.155)), box(0, dark, .12, .24, .02, 0, .12, -.155),
      box(0, "#e8dcc0", .2, .015, .9, 0, .01, .35), ...[-.45, .45].flatMap(x => [box(0, "#3f7d3a", .5, .1, .08, x, .05, .12), box(0, "#3f7d3a", .5, .1, .08, x, .05, .62), box(0, "#3f7d3a", .08, .1, .5, x + Math.sign(x) * .24, .05, .37), disc(0, "#4f8f45", .1, .3, x, .15, .37, .01, 10)]),
      coins(.16, .76, 4)],
    // Power Grid: cooling towers with steam, a pylon and wind turbines.
    12: [cooling(-.42, -.34, .78, .28), cooling(.1, -.46, .66, .24), box(0, "#8d6f5b", .5, .24, .28, -.3, .12, .26), box(0, hazard, .5, .03, .285, -.3, .2, .26), disc(0, "#c25b45", .045, .5, -.02, .25, .28, .035, 10), disc(0, "#fff3cf", .042, .07, -.02, .42, .28, .04, 10),
      turbine(.62, -.4, .9, .3), turbine(.7, .18, .72, 1), ...legs(0, steel, .13, .03, 0, .6, .018).map(q => ({ ...q, at:[q.at[0] + .32, q.at[1], q.at[2] + .58] })), box(0, steel, .4, .02, .02, .32, .48, .58), box(0, steel, .28, .02, .02, .32, .58, .58), glow(lamp, .025, .04, -.45, .27, .41)],
    // Water Network: a dam with spillways, a reservoir and a water tower.
    28: [box(0, water, 1.6, .24, .5, 0, .12, -.55), box(0, concrete, 1.62, .42, .14, 0, .21, -.25), ...[-.6, -.2, .2, .6].map(x => box(0, "#b9b5a9", .08, .46, .24, x, .23, -.2)),
      ...[-.4, 0, .4].map(x => box(0, "#d8eef5", .26, .34, .03, x, .16, -.14, [-.2, 0, 0])), box(0, "#8fc7dc", 1.5, .02, .34, 0, .012, .08), box(0, "#f7fcff", 1.3, .02, .06, 0, .026, -.04), box(0, water, .34, .02, .6, -.4, .012, .5),
      ...legs(0, steel, .17, .13, 0, .5, .025).map(q => ({ ...q, at:[q.at[0] + .5, q.at[1], q.at[2] + .5] })), disc(0, "#4f93b8", .22, .3, .5, .65, .5, .22, 16), disc(0, "#2f6c8f", .24, .14, .5, .87, .5, .02, 16),
      pine(0, .05, .66), pine(0, -.72, .7), tree(0, .1, .38)],
  }).map(([index, props]) => [index, at0(props)]));
  const special = index => specials[index] || [];
  const has = index => !!landmarks[index];
  const parts = index => landmarks[index] || [];
  const sceneryOf = index => scenery[index] || [];
  // The ground each city's scene stands on, printed on the inner part of its space.
  const grounds = { 0:"#8fb36a", 1:"#b9a48a", 2:"#cfc8b6", 3:"#e8cf6a", 4:"#c9bfae", 5:"#e2d3b0", 6:"#ece4d2", 7:"#a9bf7a", 8:"#d9a77a", 9:"#e3c48a",
    10:"#b9ad95", 11:"#b3a98e", 12:"#a7ad8c", 13:"#d9b98a", 14:"#8fb36a", 15:"#c9d0d4", 16:"#e8e2d4", 17:"#cfc8b6", 18:"#a8a096", 19:"#c8c2b4",
    20:"#8fbf6a", 21:"#9fbf8a", 22:"#a9bf7a", 23:"#c9b48a", 24:"#e6cf9a", 25:"#9c9a92", 26:"#b8b0a2", 27:"#c9b27a", 28:"#8fb36a", 29:"#dcc9c4",
    30:"#c3b9a6", 31:"#c98b5a", 32:"#aaa59b", 33:"#cfc8b6", 34:"#b5b0a8", 35:"#b7b1a6", 36:"#a9bf7a", 37:"#9fbf7a", 38:"#8fb36a", 39:"#a9c088" };
  const ground = index => grounds[index] || null;
  const stage = level => Math.max(0, Math.min(5, level | 0));
  // Hubs held by a hub's owner (0 when nobody owns it).
  const hubs = (board, deeds, index) => deeds[index].owner < 0 ? 0 :
    board.filter((b, i) => b.kind === "station" && deeds[i].owner === deeds[index].owner).length;
  // The stage a space's landmark shows: a city follows its houses, a hub the hubs its owner holds (all four = finished).
  function levelOf(board, deeds, index) {
    if (board[index].kind !== "station") return deeds[index].level;
    const held = hubs(board, deeds, index);
    return held >= 4 ? 5 : held;
  }
  // Height and widest half-extent of the parts shown at a house level, for framing a landmark.
  function bounds(index, level) {
    const shown = [...parts(index), ...special(index)].filter(p => p.stage <= stage(level));
    const top = Math.max(0, ...shown.map(p => p.at[1] + p.size[1] / 2));
    const half = Math.max(0, ...shown.map(p => Math.max(Math.abs(p.at[0]), Math.abs(p.at[2])) +
      (p.shape === "box" ? Math.max(p.size[0], p.size[2]) / 2 : p.size[0])));
    return { top, half };
  }

  // The solid parts bake into one painted mesh, in order of growth, so a stage is simply how much of it is drawn.
  // Lamps are one mesh per colour and only shown at the hotel stage.
  function build(kit, parent, index) {
    const T = TableThree, root = kit.group(parent);
    let finish = null, wish = null;
    kit.later(() => {
      finish = raise();
      if (wish) finish(...wish);
    });
    return { root, set(level, mortgaged = false) {
      wish = [level, mortgaged];
      if (finish) finish(level, mortgaged);
    } };

    function raise() {
      const meshes = [], lamps = new Map(), solid = [];
      const grey = kit.paint("#8a8f96");
      // Stone, brick and leaf as they look after dark: less colour and a touch deeper.
      const dusk = color => {
        const tone = new T.Color(color), { h, s, l } = tone.getHSL({ h:0, s:0, l:0 });
        return "#" + tone.setHSL(h, s * .78, l * .86).getHexString();
      };
      // On a TV round parts have fewer sides, which nobody can count from the sofa.
      const sides = n => kit.tv ? Math.max(5, Math.min(n, 8)) : n;
      for (const p of [...parts(index), ...sceneryOf(index), ...special(index)].sort((a, b) => a.stage - b.stage)) {
        const shape = p.shape === "box" ? (p.turn ? new T.BoxGeometry(...p.size) : kit.block(...p.size)) :
          new T.CylinderGeometry(p.size[2], p.size[0], p.size[1], sides(p.size[3]));
        const glows = p.shape === "glow", part = { stage:p.stage, shape, color:glows ? p.color : dusk(p.color), x:p.at[0], y:p.at[1], z:p.at[2], turn:p.turn };
        if (!glows) solid.push(part);
        else if (lamps.has(p.color)) lamps.get(p.color).push(part);
        else lamps.set(p.color, [part]);
      }
      const reach = Array(6).fill(0);
      for (const { stage:from, shape } of solid) for (let n = from; n < 6; n++) reach[n] += (shape.index || shape.attributes.position).count;
      const add = (list, lit) => {
        if (!list.length) return null;
        const obj = kit.bake(root, list, lit);
        if (lit) obj.castShadow = false;
        obj.userData.material = obj.material;
        meshes.push(obj);
        return obj;
      };
      const body = add(solid);
      const lights = [...lamps].map(([color, list]) => add(list, new T.MeshStandardMaterial({ color, emissive:color, emissiveIntensity:1.4 })));
      return (level, mortgaged) => {
        const n = stage(level);
        if (body) {
          body.visible = reach[n] > 0;
          body.geometry.setDrawRange(0, reach[n]);
        }
        for (const lamp of lights) lamp.visible = n === 5;
        for (const obj of meshes) obj.material = mortgaged ? grey : obj.userData.material;
        kit.invalidate?.();
      };
    }
  }
  return { has, parts, scenery:sceneryOf, special, ground, stage, hubs, levelOf, bounds, build };
})();
