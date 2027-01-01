// The Road of Life's world: the painted ground and the buildings of each place along the road.
// Every place is baked into one mesh, so a whole town costs a single draw call.
const roadWorldSize = { x:23, z:16, scale:70 };
// The world is seen at sundown: the ground is tinted by this colour, and roadSea is the open sea after the same tint.
const roadDusk = "#a894ba", roadSea = "#1c4e80";
// The Classic edition is seen at midday instead. The settings of the light, as createScene takes them, and the open sea.
const roadLight = () => roadIsDay() ?
  { sea:"#1496c8", haze:"#7fcfee", mood:{ sun:0xfff5df, power:2.4, sky:0xcfe6ff, ground:0x7f9a68, fill:.95, room:.34, exposure:.96, height:18 } } :
  { sea:roadSea, haze:"#232a52", mood:{ sun:0xffa765, power:3.1, sky:0x9aa6f0, ground:0x5a3b58, fill:1.05, room:.4, exposure:1.1, height:13 } };
// Where the name of each place stands, as x, z, width and height.
const roadNameSpots = { college:[-16.05, -4.72, 2.5, .62], road1:[-5.75, -6.95, 2.6], road2:[13.35, -9.45, 2.5], road3:[16.65, -1.6, 2.1], risky:[5.75, 2.95, 2, .65], family:[6.75, 14.75, 2.3], road4:[-5.05, 14.75, 2.3], meadow:[-18.7, 5.45, 1.5, .5], summit:[-20.6, 1.2, 1.6, .5] };
// Both ends of the cable car, as [x, y, z] above the ground there.
const roadCable = [[17.2, 1.25, -.15], [14.3, 4.55, 1.75]];

// How high the road stands at each space. Only the look of the table: the rules never ask.
// roadSteep stretches every hill at once.
const roadSteep = 1.2;
const roadHeights = {
  start:[2], college:[1.85,1.65,1.4,1.1,.85,.7,.7,.85,1.05,1.25], career:[2.15,2.25,2.2,2.05,1.85,1.6],
  road1:[1.35,1.6,1.9,1.55,1.05,.75,1.1,1.6,1.75,1.3,.8,1.1,1.6,1.9,1.55,1.3],
  road2:[1.6,2,2.4,2.6,2.55,2.2,1.75,1.4,1.3,1.6,2.05],
  road3:[2.6,3.1,3.45,3.4,3.1,2.6,2,1.5],
  family:[1.05,.7,.45,.4,.6,1.05,1.45,1.55,1.25,.8,.65,1,1.3,1.15,.75,.5],
  risky:[1.8,2.2,2.5,2.2,1.65,1.35,1.75,2.2,1.9,1.45,1.35,1.4,1,.65],
  road4:[.75,.85,.55,.35,.3,.35,.4,.4,.4,.5,.7,.95,1.2,1.35,1.35,1.2,1.05,.95,.9,.9,.9,1.05,1.2,1.35,1.5,1.65,1.75],
  meadow:[1.65], summit:[1.95],
};
// Level ground for the big buildings: [x, z, half width, half depth, height].
const roadLevels = [
  [-20.6,-12.9,1.2,.5,2.15],[-14.4,-14.4,4.4,.9,2.3],[-15.7,-8.5,3,1.4,1.35],[-15.7,-6.2,2.6,.9,1.2],[-14.6,-.5,2.1,1.2,.8],
  [1,-14.4,10.4,1,1.9],[0,-7.8,8.6,.6,.7],[9.5,-7.4,.8,.9,.8],[17,-14.1,2,.7,2.5],[20.4,-13.4,1.2,1.1,2.6],
  [15.6,-6.6,1.8,.7,1.3],[13.8,-3.1,1.7,1.2,1.1],[14.1,1.5,2.2,1.6,1.7],[17,4.5,.7,.5,2.5],[9.3,3,2.4,1.1,1.3],[4,4.6,2.4,.7,1.2],[-1,4.5,1.1,1,.9],
  [7.4,10.3,1.6,.6,.7],[2.4,10,1,.9,.6],[15,10.6,1.8,.7,.8],[10.4,14.6,2.4,.5,.4],[-5.4,10.1,1.2,1,.7],[-11.4,14.4,1.5,.5,.2],[-15.6,10.4,2.4,.9,.5],
  [-11.6,5.1,2.4,.9,1.1],[-20.85,-.7,1.2,1.1,1.5],[-20.55,5.35,.5,.4,1.05],[-20.9,3.05,1,.8,1.75],[-9.6,-.6,2.6,.8,.7],[-8.75,-4.2,2.2,1,.45],
];
// Water and lava cut through the land, and the road crosses them on bridges: a path, the width and the height of the bed.
const roadRivers = {
  river:{ path:[[-2.1,1.3],[-3,3.2],[-3.2,6],[-3.6,8.5],[-3.4,10.5],[-3.3,12.2],[-3.2,14],[-3,16]], wide:.62, bed:0 },
  ravine:{ path:[[17.9,4.75],[18.7,4.3],[19.4,4.0],[20.5,3.8],[21.6,3.5],[23,3.3]], wide:.5, bed:.5 },
  lava:{ path:[[-.6,5.3],[.15,6.3],[.7,7.2],[1.2,7.7]], wide:.4, bed:.45 },
};
// The lie of the land: rise and slope of every space, and ground(x, z), the height of any point.
function roadLand(layout) {
  const { spaces, laneStart } = GamesBoardRoad, before = [], legs = [];
  const rise = layout.map((_, i) => roadSteep * roadHeights[spaces[i].lane][i - laneStart[spaces[i].lane]]);
  for (const sp of spaces) for (const n of sp.next) {
    (before[n] ||= []).push(sp.id);
    legs.push([layout[sp.id].x, layout[sp.id].z, layout[n].x, layout[n].z, rise[sp.id], rise[n]]);
  }
  // How much the road climbs for every unit driven, from the space before to the one after.
  const slope = layout.map((p, i) => {
    const a = before[i]?.[0] ?? i, b = spaces[i].next[0] ?? i;
    return (rise[b] - rise[a]) / (Math.hypot(layout[b].x - p.x, layout[b].z - p.z) + Math.hypot(p.x - layout[a].x, p.z - layout[a].z));
  });
  const soft = t => (t = Math.max(0, Math.min(1, t))) * t * (3 - 2 * t);
  // The lines of the road and the water, measured once: ground() is asked thousands of times while the table is built.
  const line = (ax, az, bx, bz) => ({ ax, az, dx:bx - ax, dz:bz - az, long:(bx - ax) * (bx - ax) + (bz - az) * (bz - az) });
  const roads = legs.map(([ax, az, bx, bz, from, to]) => ({ ...line(ax, az, bx, bz), from, climb:to - from }));
  const waters = Object.values(roadRivers).map(({ path, wide, bed }) => ({ wide, bed, lines:path.slice(1).map((p, i) => line(...path[i], ...p)) }));
  // How far along a line the nearest point to (x, z) lies, and then how far away that is.
  // Math.sqrt, not Math.hypot, which is several times slower.
  const along = (x, z, l) => Math.max(0, Math.min(1, ((x - l.ax) * l.dx + (z - l.az) * l.dz) / l.long));
  const away = (x, z, l, t) => {
    const u = l.ax + l.dx * t - x, v = l.az + l.dz * t - z;
    return Math.sqrt(u * u + v * v);
  };
  const lake = (x, z) => Math.max(0, Math.hypot((x - .8) / 7.7, (z + 2.2) / 4.25) - 1) * 5;
  function ground(x, z) {
    // The coast, as painted by roadPlan. Everything runs down to the sea.
    const edge = (Math.abs(x / 22.1) ** 9 + Math.abs(z / 15.2) ** 9) ** (1 / 9), shore = soft((1 - edge) / .024);
    if (!shore) return 0;
    let total = .3, high = .3 * .7;
    const pull = (far, height, strength) => {
      const w = strength / (far * far * far + .006);
      total += w;
      high += w * height;
    };
    for (const road of roads) {
      const t = along(x, z, road);
      pull(Math.max(0, away(x, z, road, t) - .95), road.from + road.climb * t - .02, 3);
    }
    for (const [cx, cz, w, d, height] of roadLevels) {
      const u = Math.max(0, Math.abs(x - cx) - w), v = Math.max(0, Math.abs(z - cz) - d);
      pull(Math.sqrt(u * u + v * v), height * roadSteep, 1);
    }
    const water = lake(x, z);
    pull(water, 0, 1.5);
    let y = high / total * shore * soft(water / .9);
    for (const { lines, wide, bed } of waters) {
      let far = 9;
      for (const l of lines) far = Math.min(far, away(x, z, l, along(x, z, l)));
      if (far < wide * 2) y = Math.min(y, bed + Math.max(0, y - bed) * soft((far - wide * .8) / (wide * .9)));
    }
    return y;
  }
  return { rise, slope, ground };
}

// A repeatable random stream, so the world looks the same every time it is built.
function roadRandom(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
}

// Paints the island as seen from above. The flat board uses the same picture.
// The table leaves out the road, which stands on the hills there.
function roadPlan(ctx, layout, flat = true) {
  const { spaces, laneStart, laneEnd } = GamesBoardRoad, { x:ox, z:oz, scale:u } = roadWorldSize;
  const w = ox * 2 * u, h = oz * 2 * u, X = x => (x + ox) * u, Z = z => (z + oz) * u, rnd = roadRandom(11);
  const blob = (x, z, rx, rz, color, turn = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(X(x), Z(z), rx * u, rz * u, turn, 0, 7);
    ctx.fill();
  };
  // The sea, then the island with a wavering shore: shallows, sand and grass.
  const day = roadIsDay(), sea = day ? roadShallows : "#2b86ad", grass = day ? "#62b83e" : "#79c25c", pool = day ? "#1fa0d0" : "#3f9fc0";
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);
  const shore = inset => {
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = i / 180 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), power = .22;
      const wave = 1 + .008 * Math.sin(a * 9) + .006 * Math.sin(a * 17 + 1);
      ctx.lineTo(X(Math.sign(c) * Math.abs(c) ** power * (22.6 - inset) * wave), Z(Math.sign(s) * Math.abs(s) ** power * (15.7 - inset) * wave));
    }
  };
  for (const [inset, color] of [[-.1, day ? "#5fcfe6" : "#58b4c9"], [.2, day ? "#b5f0ee" : "#9ddcd8"], [.45, "#f0d9a0"], [.9, grass]]) {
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
  ground("college", day ? "#e9c79a" : "#8ecb68", 2.6, [[-15.7,-7.2,4.2,3.6]]);
  ground("career", day ? "#d9a24e" : "#c3bdb4", 3.4, [[-15,-14,4.6,1.6]]);
  ground("road1", day ? "#a9b7c9" : "#aab4c0", 3.6, [[-6.7,-8.8,2.4,1.6],[0,-9,2.4,1.6],[7,-8.8,2.4,1.6],[-3.4,-13,3,2],[3.4,-13,3,2],[9,-13.4,2,1.6],[-9,-13.4,2,1.6]]);
  ground("road2", day ? "#9fe03c" : "#9bd05a", 4, [[15.5,-7.4,4,3.4],[15.4,-3,2.4,2]]);
  ground("road3", "#eef5fb", 4.2, [[14.6,1.8,3.2,2.6],[21,3,1.8,5]]);
  ground("risky", day ? "#f2a04a" : "#e8a45e", 3.4, [[7,3.6,6,2.4]]);
  ground("family", day ? "#f9b7d3" : "#a6e3b4", 3.6, [[8,10,8,2]]);
  ground("road4", day ? "#f6dc9c" : "#f3dda6", 3, [[-10,14.2,3,1.4],[-17,9.8,2.6,2]]);
  if (day) {
    // The two homes at the end: a flower meadow, and lilac lawns below the castle.
    for (const [k, alpha] of [[1.25, .3], [1.1, .5], [1, 1]]) {
      ctx.globalAlpha = alpha;
      blob(-20.2, 4.2, 2.1 * k, 1.7 * k, "#8fe3b4");
      blob(-20.2, .3, 2.1 * k, 1.7 * k, "#cdb4ee");
    }
    ctx.globalAlpha = 1;
  }
  // Speckled turf and drifting tone keep large areas from looking flat.
  for (let i = 0; i < 1500; i++) {
    const x = (rnd() - .5) * 43, z = (rnd() - .5) * 29;
    blob(x, z, .05 + rnd() * .16, .03 + rnd() * .07, i % 2 ? "#ffffff1c" : "#1d5a2a18", rnd() * 3);
  }
  const line = (color, width, points, dash = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * u;
    ctx.setLineDash(dash.map(d => d * u));
    ctx.beginPath();
    for (const [x, z] of points) ctx.lineTo(X(x), Z(z));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const bar = (color, x, z, bw, bh) => {
    ctx.fillStyle = color;
    ctx.fillRect(X(x), Z(z), bw * u, bh * u);
  };
  // Paints only inside the outline of `points`, or inside an ellipse given as [x, z, rx, rz].
  const within = (points, draw) => {
    ctx.save();
    ctx.beginPath();
    if (Array.isArray(points[0])) for (const [x, z] of points) ctx.lineTo(X(x), Z(z));
    else ctx.ellipse(X(points[0]), Z(points[1]), points[2] * u, points[3] * u, 0, 0, 7);
    ctx.closePath();
    ctx.clip();
    draw();
    ctx.restore();
  };
  // Paving stones, each a slightly different shade.
  const paving = (x0, z0, x1, z1, size, shades) => {
    for (let z = z0, row = 0; z < z1; z += size, row++) for (let x = x0 - row % 2 * size / 2; x < x1; x += size) {
      bar(shades[Math.floor(rnd() * shades.length)], x + .02, z + .02, size - .04, size - .04);
    }
  };
  // Town Gate: cream cobbles in rings, with a compass rose for people setting out.
  for (let ring = 7; ring > 0; ring--) blob(-20.7, -11.9, ring * .27, ring * .22, ring % 2 ? "#e9d6a8" : "#d6bd88");
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, far = i % 2 ? .45 : .85, side = a + Math.PI / 2;
    ctx.fillStyle = i % 2 ? "#c99a4e" : "#b8543f";
    ctx.beginPath();
    ctx.moveTo(X(-20.7 + Math.cos(a) * far), Z(-11.9 + Math.sin(a) * far));
    for (const s of [-1, 1]) ctx.lineTo(X(-20.7 + Math.cos(side) * s * .12), Z(-11.9 + Math.sin(side) * s * .12));
    ctx.fill();
  }
  // Workshop Row: concrete slabs, yellow loading bays and tyre marks.
  within([-14.2, -14.2, 5, 1.35], () => {
    paving(-19.3, -15.6, -9, -12.8, .7, ["#b9b4ac","#c4beb4","#aea9a3"]);
    for (let i = 0; i < 4; i++) line("#f2c230", .07, [[-12.9 + i * .75,-14.7],[-12.7 + i * .75,-13.5]]);
    for (const k of [0, .3]) line("#6a665f88", .08, [[-17.8,-13.55 + k],[-15,-13.4 + k],[-12.4,-13.7 + k],[-10,-13.3 + k]]);
  });
  // College Campus: a mown lawn with pale paths meeting at the fountain.
  within([-15.7, -6.6, 3.15, 2.45], () => {
    for (let i = 0; i < 16; i++) bar(i % 2 ? "#84c565" : "#9ad678", -19 + i * .42, -9.4, .42, 5.4);
    for (const [x, z] of [[-18.6,-4.4],[-12.8,-4.4],[-18.8,-7.2],[-12.6,-7.2],[-15.7,-9]]) line("#efdfb4", .34, [[-15.7,-6.25],[x, z]]);
  });
  blob(-15.7, -6.25, 1.05, .85, "#efdfb4");
  blob(-15.7, -6.25, .78, .62, "#b8543f");
  blob(-15.7, -6.25, .7, .55, "#f6ebcb");
  // The running track, with its lanes and a football pitch inside.
  blob(-14.6, -.35, 1.8, .95, "#c8553d");
  ctx.strokeStyle = "#ffffffb0";
  ctx.lineWidth = .03 * u;
  for (const k of [0, .13, .26]) {
    ctx.beginPath();
    ctx.ellipse(X(-14.6), Z(-.35), (1.72 - k) * u, (.87 - k) * u, 0, 0, 7);
    ctx.stroke();
  }
  blob(-14.6, -.35, 1.36, .52, "#6cbb58");
  ctx.strokeRect(X(-15.4), Z(-.68), 1.6 * u, .66 * u);
  line("#ffffffb0", .03, [[-14.6,-.68],[-14.6,-.02]]);
  // The Big City: slate paving, a promenade under the towers and zebra crossings.
  within([[-9.8,-14.9],[11,-14.9],[11.4,-12.2],[9,-12.2],[7.3,-12.6],[5.4,-12],[3.2,-10.8],[.6,-12.5],[-1.4,-12.4],[-3.4,-10.8],[-5,-11.3],[-7.4,-12.6],[-9.4,-11.4]],
    () => paving(-10, -15, 11.6, -10.6, .62, ["#9aa4b2","#a6b0bd","#8f99a8"]));
  for (const [x, z, rx, rz] of [[-6.6,-7.9,2.4,1.1],[-.6,-7.9,2.6,.95],[4.6,-7.8,2.6,1],[9.4,-7.6,1.6,1.15]])
    within([x, z, rx, rz], () => paving(x - rx, z - rz, x + rx, z + rz, .5, ["#b4a9c0","#c2b8cb","#a89db6"]));
  for (const [x, z] of [[-3.4,-12],[3.1,-12.1],[6,-12.1]]) for (let i = 0; i < 5; i++) bar("#f4f1e8", x - .5 + i * .22, z - .3, .12, .6);
  // Green Valley: a patchwork of fields, each with its own crop and a hedge round it.
  for (const [points, colors, turn] of [
    [[[11.1,-8.6],[13.4,-8.9],[13.9,-7.3],[11.6,-6.4]], ["#e0bf52","#cfa93f"], .25],
    [[[13.7,-8.9],[17.1,-8.5],[16.9,-7.4],[14.2,-7.2]], ["#a5d85e","#93c94e"], -.1],
    [[[11.7,-6.1],[13.9,-7],[14.6,-5.2],[12.2,-4.7]], ["#9a7bd0","#7fae52"], .3],
    [[[14.3,-5.4],[17,-5.5],[16.4,-4.7],[14.7,-4.7]], ["#8a6238","#a07a48"], -.15],
    [[[10.6,-5.8],[11.4,-6],[11.8,-4.4],[11.2,-3.2]], ["#e88f5a","#7fae52"], .1],
  ]) {
    within(points, () => {
      const [cx, cz] = points[0];
      ctx.translate(X(cx), Z(cz));
      ctx.rotate(turn);
      for (let i = -14; i < 26; i++) {
        ctx.fillStyle = colors[(i + 14) % 2];
        ctx.fillRect(-3 * u, i * .2 * u, 9 * u, .2 * u);
      }
    });
    line("#3f8a3c", .16, [...points, points[0], points[1]]);
  }
  // Snowy Peaks: ski runs down from the summit, blue hollows and a line of footprints.
  for (const [x, z, rx, rz] of [[16.3,2.7,.9,.4],[20.9,.6,.7,.4],[21,4.6,.6,.9],[17,5.5,.9,.35],[20.9,7.4,.6,.35]]) blob(x, z, rx, rz, "#c9def0", .3);
  for (const k of [0, .16]) line("#a9c8e4", .05, [[15.6 + k,1.2],[16.4 + k,1.9],[15.9 + k,2.7],[16.7 + k,3.4],[16.2 + k,4]]);
  line("#9dbbd8", .1, [[20.9,.2],[21.2,1.4],[20.9,2.8],[21.3,4.2],[20.9,5.6]], [.08, .16]);
  // Fortune Desert: a dry riverbed and cracked earth.
  line("#d18a48", .55, [[-.4,5.8],[1.4,3.5],[3.3,3.1],[5.6,3.9],[6.8,4.6]]);
  line("#c47a3c", .3, [[-.4,5.8],[1.4,3.5],[3.3,3.1],[5.6,3.9],[6.8,4.6]]);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 14 - .5, z = 2.4 + rnd() * 5.8, a = rnd() * 6.3;
    for (const turn of [-.9, 0, 1.1]) line("#b86f3a88", .035, [[x, z],[x + Math.cos(a + turn) * .2, z + Math.sin(a + turn) * .14],[x + Math.cos(a + turn + .5) * .42, z + Math.sin(a + turn + .5) * .3]]);
  }
  // Funfair Park: a pink and cream promenade past the rides.
  within([[.9,9.5],[4,9.7],[7.4,9.9],[11,10.1],[17.6,9.9],[17,11.2],[14.6,11.6],[12.2,10.3],[10.4,10.5],[7,11.6],[4.6,10.2],[2.2,10.6]], () => {
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 ? "#ffc2d8" : "#fff1d6";
      ctx.beginPath();
      for (const [x, z] of [[0,9],[.5,9],[1.1,12],[.6,12]]) ctx.lineTo(X(x + i * .5 - 1), Z(z));
      ctx.fill();
    }
  });
  // Sunset Coast: gardens behind the beach, the golf green, and an autumn wood with its fallen leaves.
  for (const [x, z, rx, rz, color] of [[-5.2,8.4,2.9,2.4,"#7cc860"],[-13.9,10.3,1.5,1.1,"#a7cf6a"],[-17.1,9.1,1.3,.75,"#7fce62"],[-17,9.2,.8,.45,"#a4e88a"],[-16.1,9.6,.4,.22,"#fff0c4"],[-11.6,5.2,2.6,1.25,"#c9a24c"]]) blob(x, z, rx, rz, color);
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.3, k = Math.sqrt(rnd());
    blob(-11.6 + Math.cos(a) * 2.5 * k, 5.2 + Math.sin(a) * 1.2 * k, .07, .045, ["#e08a2a","#cf5a2e","#e8c04a"][i % 3], a);
  }
  // Wet sand in scallops along the beach.
  for (let i = 0; i < 17; i++) {
    ctx.strokeStyle = "#dcbc80";
    ctx.lineWidth = .06 * u;
    ctx.beginPath();
    ctx.arc(X(-19.4 + i * 1.02), Z(14.75), .5 * u, Math.PI * .1, Math.PI * .9);
    ctx.stroke();
  }
  // Meadow Cottage: a gravel path through wildflowers. Summit Estate: a sweeping drive.
  line("#efdcae", .34, [[-20.7,4],[-20.2,4.5],[-19.6,4.3],[-18.9,3.7]]);
  for (let i = 0; i < 60; i++) blob(-21.9 + rnd() * 2.6, 3.9 + rnd() * 1.2, .05, .04, ["#ffffff","#ff9ac0","#ffd447","#b18bff"][i % 4]);
  line("#c9b07a", .62, [[-20.5,.6],[-19.5,1.2],[-18.5,1],[-17.8,.3]]);
  line("#f3e4bb", .48, [[-20.5,.6],[-19.5,1.2],[-18.5,1],[-17.8,.3]]);
  ctx.restore();
  const flow = ({ path, wide }, ...coats) => {
    for (const [grow, color] of coats) line(color, wide * 2 * grow, path);
  };
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.save();
  shore(.1);
  ctx.clip();
  flow(roadRivers.river, [1.5, "#f0d9a0"], [1.15, day ? "#6fd3e8" : "#7accd6"], [.8, pool]);
  ctx.restore();
  // The lake in the middle of the world, with an island for the wheel.
  blob(.8, -2.2, 7.6, 4.15, "#f0d9a0");
  blob(.8, -2.2, 7.3, 3.9, day ? "#8fe3ee" : "#7accd6");
  blob(.8, -2.2, 6.7, 3.45, pool);
  ctx.strokeStyle = "#c6f0f1aa";
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.3, r = .62 + rnd() * .3;
    ctx.beginPath();
    ctx.arc(X(.8 + Math.cos(a) * 6.6 * r), Z(-2.2 + Math.sin(a) * 3.4 * r), 14, .3, 2.8);
    ctx.stroke();
  }
  blob(.8, -2.2, 3.35, 3.05, "#f0d9a0");
  blob(.8, -2.2, 3.1, 2.8, grass);
  // The river runs out of the lake, and a stream falls from the mountains.
  line(pool, 1, [[-1.6,.3],[-2.3,1.6],[-2.9,3]]);
  flow(roadRivers.ravine, [1.6, "#8d99ad"], [1.1, "#a8e4f0"], [.7, "#5cb8d6"]);
  // Sundown falls over all of it, then the lamps along the road light the ground beside them.
  ctx.save();
  if (!day) {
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
  }
  ctx.restore();
  // Lava makes its own light.
  flow(roadRivers.lava, [1.7, "#5a2a22"], [1.15, "#e0421c"], [.75, "#ff8a2a"], [.3, "#ffe08a"]);
  // Bed of the road, for the flat board.
  ctx.lineCap = ctx.lineJoin = "round";
  if (flat && !day) for (const [width, color] of [[1.95, "#00000022"], [1.75, "#c9a56a"], [1.55, "#2a2e3c"]]) {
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
  label("THE ROAD", -8.75, -4.75, .74, "#0d1322", "#fff3c4");
  label("OF LIFE", -8.75, -3.75, .74, "#0d1322", "#ffd257");
}

// One name board: cream letters on dark enamel, in its place's colour.
function roadBoard(ctx, icon, text, color, w, h) {
  // By day boards are pale. The ones that point the way at a choice are filled with the colour of that road.
  const pale = roadIsDay() && !/[←→↑↓]/.test(text);
  ctx.fillStyle = pale ? "#fff9e8" : roadIsDay() ? color : "#101524";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = pale || !roadIsDay() ? color : "#ffffff";
  ctx.lineWidth = h * .09;
  ctx.strokeRect(h * .045, h * .045, w - h * .09, h * .91);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const pad = h * .16, mark = icon ? h * .72 : 0;
  const font = size => ctx.font = "900 " + size + "px 'Arial Black', Arial, sans-serif", room = w - 2 * pad - mark;
  font(h * .62);
  const full = ctx.measureText(text).width, fit = Math.min(1, room / full);
  if (fit < 1) font(h * .62 * fit);
  const start = (w - full * fit - mark) / 2;
  ctx.fillStyle = pale ? "#203653" : roadIsDay() ? "#ffffff" : "#fff3cf";
  ctx.fillText(text, start + mark, h * .53);
  if (icon) {
    ctx.font = h * .5 + "px " + roadEmoji;
    ctx.fillText(icon, start, h * .54);
  }
}

// Buildings and scenery. Returns run(ms), which turns the sails and rides while a team is driving.
function roadWorld(kit, layout, land) {
  const T = TableThree, { scene } = kit, rnd = roadRandom(5), sites = [];
  let parts = [], glows = [], frame = new T.Group();
  // Paint loses some colour and light at sundown. Windows and lamps, in these pale yellows, are lit instead.
  const lamps = ["#ffe59a","#fff0b0"], graded = new Map();
  const lampLight = new T.MeshStandardMaterial({ color:"#ffd58a", emissive:"#ffb347", emissiveIntensity:1.5 });
  const day = roadIsDay();
  const dusk = color => {
    // By day paint keeps its colour, and windows and lamps only catch the sky.
    if (day) return lamps.includes(color) ? "#cdeefb" : color;
    if (!graded.has(color)) {
      const tone = new T.Color(color), { h, s, l } = tone.getHSL({ h:0, s:0, l:0 });
      graded.set(color, "#" + tone.setHSL(h, s * .82, l * .8).getHexString());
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
    (!day && lamps.includes(color) ? glows : parts).push({ shape, color:dusk(color), x:0, y:0, z:0 });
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
  // The ground under something that needs `room`: near its lowest corner, so nothing hangs in the air or sinks.
  const base = (x, z, room = 0) => Math.max(land.ground(x, z) - .16, room < .5 ? land.ground(x, z) :
    Math.min(land.ground(x, z), ...[[1,0],[-1,0],[0,1],[0,-1]].map(([a, b]) => land.ground(x + a * room * .6, z + b * room * .6)))) + .02;
  // Draws around (x, z), turned and scaled. `room` is the radius it needs clear of the road.
  function at(x, z, room, draw, turn = 0, size = 1, y = null) {
    if (room) sites.push([x, z, room]);
    const outer = frame;
    frame = new T.Group();
    frame.position.set(x, y ?? (outer.parent ? 0 : base(x, z, room)), z);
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
  // Classic's stop signs and homes are wider than a space, and need more room.
  const signs = day ? layout.filter((p, i) => GamesBoardRoad.spaces[i].kind === "home" || GamesBoardRoad.kinds[GamesBoardRoad.spaces[i].kind].stop) : [];
  const free = (x, z, room) => layout.every(p => Math.hypot(p.x - x, p.z - z) > room + .85) &&
    (!day || !Object.values(roadNameSpots).some(([sx, sz, w]) => Math.abs(sx - x) < w / 2 + .35 + room && z > sz - .3 && z < sz + 1.8 + room)) &&
    signs.every(p => Math.hypot(p.x - x, (p.z - z) * (z > p.z ? .65 : 1)) > room + 1.35) &&
    sites.every(([sx, sz, r]) => Math.hypot(sx - x, sz - z) > r + room);
  // Trees and the like must not stand between a space and the people on the sofa.
  const inTheWay = (x, z, room) => room >= .25 && layout.some(p => Math.abs(p.x - x) < 1.1 && z > p.z && z - p.z < 2);
  // Fills the free ground of an area with small scenery.
  function scatter(count, x0, x1, z0, z1, room, draw) {
    for (let n = 0, tries = 0; n < count && tries < 400; tries++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (Math.abs(x) > 21.4 || Math.abs(z) > 14.6 || ((x - .8) / 7.6) ** 2 + ((z + 2.2) / 4.2) ** 2 < 1 || !free(x, z, room) || inTheWay(x, z, room)) continue;
      at(x, z, room, () => draw(x, z), rnd() * 6, .85 + rnd() * .4);
      n++;
    }
  }

  const cable = [[17.2, -.15, .5], [14.1, 1.5, 2.25]].map(([x, z, room], i) => [roadCable[i][0], roadCable[i][1] + base(x, z, room), roadCable[i][2]]);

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

  // Road surface. Every place has its own: [road, kerb, the bars laid across it].
  const { spaces, kinds, places } = GamesBoardRoad;
  const surfaces = {
    start:["#7d2f45","#ffd447",["#a8405c"]], college:["#8f4a3a","#f4e7c8",["#b5654f","#a55a46"]], career:["#5c6068","#f2c230",["#f2c230","#2d3038"]],
    road1:["#3d4254","#ffdf9e",["#4d5369","#ffdf9e","#4d5369"]], road2:["#8f7444","#7fae52",["#b59a64","#a3874f"]], road3:["#a9c8de","#ffffff",["#dcecf8","#8fb6d2"]],
    family:["#6a3f74","#ffc2d8",["#ff6f7f","#ffb347","#ffe45c","#5fd08a","#5ab6ff","#b18bff"]], risky:["#7a3426","#ffc23d",["#ffc23d","#a8482c"]],
    road4:["#8a5f3a","#fff3d8",["#c49262","#b07f50"]], meadow:["#a8936a","#e88fb0",["#d9c9a2"]], summit:["#4a2f80","#ffd447",["#7a56b8"]],
  };
  // Lays something at a space, level with the road there. Tilted ground leans it, whichever way it faces.
  const lean = i => {
    const a = layout[i].angle, up = new T.Vector3(-Math.cos(a) * land.slope[i], 1, -Math.sin(a) * land.slope[i]).normalize();
    return new T.Group().quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up);
  };
  const crossing = (x, z) => Object.values(roadRivers).some(({ path }) => path.some(([px, pz], i) => {
    const [qx, qz] = path[i + 1] || [px, pz];
    for (let k = 0; k <= 4; k++) if (Math.hypot(px + (qx - px) * k / 4 - x, pz + (qz - pz) * k / 4 - z) < .75) return true;
  }));
  district(() => {
    for (const sp of spaces) {
      const a = layout[sp.id], y = land.rise[sp.id], [road, kerb] = surfaces[sp.lane];
      // Classic lays its own road: see roadClassicTrack.
      if (!day) at(a.x, a.z, 0, () => {
        frame.quaternion.copy(lean(sp.id));
        disc(kerb, .85, .3, 0, -.07, 0, .85, 22);
        disc(road, .76, .3, 0, -.03, 0, .76, 22);
        box(kinds[sp.kind].stop ? "#fff6dc" : places[sp.lane].color, 1.3, .14, 1.3, 0, .17, 0, 0, -roadTilt(a.angle));
      }, 0, 1, y);
      for (const n of sp.next) {
        const b = layout[n], climb = land.rise[n] - y, flat = Math.hypot(b.x - a.x, b.z - a.z), len = Math.hypot(flat, climb);
        const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, [slab, edge, bars] = surfaces[spaces[n].lane], rail = day ? "#d93a2b" : edge;
        if (!day || crossing(x, z)) at(x, z, 0, () => {
          frame.rotation.z = Math.atan2(climb, flat);
          const count = Math.max(3, bars.length);
          if (!day) {
            box(edge, len, .3, 1.7, 0, -.04, 0);
            box(slab, len, .3, 1.52, 0, -.038, 0);
            for (let i = 0; i < count; i++) box(bars[i % bars.length], .34 / count, .02, 1.4, (i - (count - 1) / 2) * .42 / count, .114, 0);
          }
          if (!crossing(x, z)) return;
          // A bridge: rails, posts with lanterns, and an arch below that shows on the near side.
          for (const s of [-1, 1]) {
            box(rail, 1.7, .07, .08, 0, .44, s * .84);
            for (const k of [-1, 0, 1]) box(rail, .1, .42, .1, k * .75, .28, s * .84);
            for (const k of [-1, 1]) ball("#ffe59a", .1, k * .75, .56, s * .84);
            for (let i = 0; i < 7; i++) {
              const t = (i + .5) / 7 * Math.PI;
              box("#b8a27c", .34, .16, .2, Math.cos(t) * .8, -.62 + Math.sin(t) * .42, s * .7, 0, 0, t + Math.PI / 2);
            }
          }
        }, -Math.atan2(b.z - a.z, b.x - a.x), 1, (y + land.rise[n]) / 2);
      }
    }
  });

  // Lettering for every board and shop front. All of it is painted on one sheet and drawn in one go at the end.
  const lettering = [], wording = [];
  // A board of width w, four times as wide as it is high, leaning back to face the people on the sofa.
  function sign(text, x, y, z, w, { icon = "", color = "#ffd257", lean = .55, posts = false, turn = 0 } = {}) {
    const key = [icon, text, color].join("|");
    if (!wording.includes(key)) wording.push(key);
    at(x, z, 0, () => {
      box(color, w + .1, w / 4 + .1, .07, 0, y, 0, -lean);
      const post = day ? y : y + w / 12;
      if (posts) for (const s of [-1, 1]) box("#4a3324", .09, post, .09, s * w * .38, post / 2, -.08);
      const face = new T.Mesh(new T.PlaneGeometry(w, w / 4));
      face.position.set(0, y + Math.sin(lean) * .04, Math.cos(lean) * .04);
      face.rotation.x = -lean;
      frame.add(face);
      face.updateWorldMatrix(true, false);
      face.geometry.applyMatrix4(face.matrixWorld);
      lettering.push({ shape:face.geometry, matrix:new T.Mesh().matrix, cell:wording.indexOf(key) });
    }, turn);
  }
  // The name of a place, on two posts.
  const nameBoard = (lane, [x, z, w, y = .75] = roadNameSpots[lane]) => sign(places[lane].name.toUpperCase(), x, day ? lane === "road3" ? 2.1 : Math.max(y, y < .6 ? 1.05 : 0) : y, z, day && GamesBoardRoad.spaces[layout.findIndex((p, i) => GamesBoardRoad.spaces[i].lane === lane)].kind === "home" ? 2.2 : w, { icon:places[lane].icon, color:places[lane].color, posts:true });
  // A hoop of short bars, standing up and facing the camera.
  const hoop = (color, r, thick, x, y, z, n = 16) => {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      box(color, thick, 2 * r * Math.sin(Math.PI / n) + thick * .4, thick, x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, a);
    }
  };
  const person = (coat, x, z, y = 0, hat) => {
    disc(coat, .09, .3, x, y + .15, z, .05, 8);
    ball("#f1c7a5", .075, x, y + .37, z, 0);
    if (hat) box(hat, .2, .025, .2, x, y + .45, z, 0, .6);
  };
  const parasol = (color, x, z) => {
    disc("#ffffff", .02, .7, x, .35, z, .02, 6);
    disc(color, .38, .2, x, .74, z, 0, 10);
    disc("#fff6dc", .16, .03, x, .3, z, .16, 10);
  };
  const easel = (color, spot, x, z) => at(x, z, 0, () => {
    for (const s of [-1, 1]) box("#7a5232", .03, .6, .03, s * .13, .3, 0, 0, 0, s * -.12);
    box("#fffaf0", .42, .34, .03, 0, .48, .03, -.25);
    box(color, .34, .12, .02, 0, .43, .055, -.25);
    ball(spot, .06, .06, .56, .03, 0);
  });
  const pram = (color, x, z) => at(x, z, .3, () => {
    box(color, .4, .2, .26, 0, .3, 0);
    ball(color, .16, -.1, .42, 0);
    ball("#f1c7a5", .07, .06, .44, 0, 0);
    wheels(.09, .14, .13);
    box("#dfe6ee", .03, .3, .24, .28, .46, 0, 0, 0, -.6);
  }, .3);
  const bush = (x, z, r = .22, leaf = "#3f8f4a") => ball(leaf, r, x, r * .7, z);
  const cloud = (x, y, z, k = 1) => {
    ball("#ffffff", .5 * k, x, y, z);
    ball("#ffffff", .38 * k, x + .5 * k, y - .05, z);
    ball("#ffffff", .34 * k, x - .5 * k, y - .08, z + .05);
  };

  // Water, lava and the title on the ground are kept clear.
  for (const { path } of Object.values(roadRivers)) path.forEach(([x, z], i) => {
    const [nx, nz] = path[i + 1] || [x, z];
    sites.push([x, z, .7], [(x + nx) / 2, (z + nz) / 2, .7]);
  });
  sites.push([-8.75, -4.25, 2.6]);
  // By day so are the duck pond, which is dug after the first trees are planted, and the ground in front of it.
  if (day) sites.push([-20.55, 5.35, .7], [-20.55, 6.4, .7]);
  // Town Gate: a stone arch over the start, and two big boards for the first choice.
  district(() => {
    at(-20.6, -12.9, 1.3, () => {
      const stone = "#efe0b8";
      for (const s of [-1, 1]) {
        box("#cdb98a", .86, .2, .86, s * 1.15, .1, 0);
        box(stone, .7, 2, .7, s * 1.15, 1.05, 0);
        box("#cdb98a", .82, .12, .82, s * 1.15, 2.05, 0);
        pyramid("#1f9a6a", .62, .8, s * 1.15, 2.5, 0);
        ball("#ffd447", .09, s * 1.15, 2.95, 0);
        box("#ffe59a", .16, .32, .03, s * 1.15, 1.35, .36);
      }
      box("#1f9a6a", 1.7, .6, .34, 0, 1.75, 0);
      for (let i = 0; i < 8; i++) box(i % 2 ? "#ffffff" : "#20242e", .2, .12, .36, -.7 + i * .2, 2.1, 0);
      sign("START", 0, 1.74, .22, 1.6, { icon:"🏁", color:"#1f9a6a", lean:.25 });
    }, .12);
    for (let i = 0; i < 8; i++) at(-21.7 + (i % 3) * .3, -11.2 + i * .13, 0, () => {
      disc("#ffffff", .012, 1.1 + i % 3 * .2, 0, .55, 0);
      ball(["#e4572e","#ffd447","#3b6fd6","#ff6fa8","#4cb86a","#8a4fd0"][i % 6], .22, 0, 1.2 + i % 3 * .2, 0);
    });
    sites.push([-21.6, -10.8, .7]);
    sign("COLLEGE ↓", -17.75, .8, -10.35, day ? 2.4 : 1.8, { icon:"🎓", color:"#b8543f", posts:true });
    sign("CAREER →", -17.7, .95, -14.15, day ? 2.5 : 2, { icon:"🧰", color:"#d08a2c", posts:true });
    sites.push([-18, -10.3, .8], [-17.7, -14.2, .9]);
  });

  // Workshop Row: one enormous works with a turning cog, and the tools of every trade.
  district(() => {
    at(-14.6, -14.5, 1.1, () => {
      const brick = "#d08a2c";
      box("#8d8f96", 4.1, .1, 1.5, 0, .05, 0);
      box(brick, 3.8, 1.3, 1.1, 0, .7, 0);
      for (let i = 0; i < 3; i++) {
        box("#39b3b0", .1, .6, 1, -.72 + i * 1.2, 1.6, 0);
        box("#6d3f24", 1.25, .08, 1.14, -1.27 + i * 1.2, 1.62, 0, 0, 0, .47);
        box(brick, .1, .55, 1.08, -.66 + i * 1.2, 1.55, 0);
      }
      for (const x of [-1.5, -.95, .95, 1.5]) box("#ffe59a", .36, .3, .03, x, .95, .56);
      box("#39424f", 1.1, .72, .04, 0, .46, .56);
      for (let i = 0; i < 4; i++) box("#8d97a5", 1.1, .03, .05, 0, .22 + i * .17, .57);
      for (let i = 0; i < 6; i++) disc(i % 2 ? "#ffffff" : "#d8402c", .24 - i * .012, .52, -1.6, 1.3 + i * .5, -.3, .23 - i * .012, 14);
      ball("#f2f2f2", .3, -1.5, 4.4, -.3);
      ball("#ffffff", .4, -1.2, 4.85, -.3);
      ball("#f2f2f2", .3, -.8, 5.2, -.3);
    });
    sign("WORKSHOP ROW", -14.6, .5, -13.5, 2.3, { icon:"🧰", color:"#d08a2c" });
    // A spanner as big as a van, stuck in the ground outside the tool shop.
    at(-17.2, -11, .3, () => {
      box("#aeb9c6", .14, .9, .08, 0, .45, 0);
      for (const s of [-1, 1]) box("#aeb9c6", .13, .3, .08, s * .13, 1.02, 0, 0, 0, s * -.3);
    }, .2);
    at(-11.9, -14.1, .8, () => {
      // The wages van.
      box("#3b6fd6", .9, .5, .5, -.1, .42, 0);
      box("#ffffff", .3, .34, .48, .48, .34, 0);
      box("#26313f", .05, .18, .4, .62, .42, 0);
      disc("#ffd447", .17, .04, -.1, .44, .26, .17, 14, Math.PI / 2);
      wheels(.12, .34, .24);
    }, -.2);
    at(-10.6, -12.9, .7, () => {
      // One very big new boot.
      box("#3a2417", .95, .12, .46, .1, .06, 0);
      box("#a8642c", .9, .3, .42, .1, .26, 0);
      ball("#a8642c", .24, .46, .32, 0);
      box("#a8642c", .44, .8, .42, -.16, .62, 0);
      box("#ffd447", .48, .12, .46, -.16, 1.04, 0);
      for (let i = 0; i < 4; i++) box("#fff6dc", .05, .04, .32, .09 - i * .005, .5 + i * .14, 0);
    }, .25);
    for (let i = 0; i < 5; i++) at(-16.6 + i * .16, -13.5, 0, () => disc("#e4572e", .06, .2, 0, .1, 0, .01, 8));
  });

  // College Campus: the great university. It is the widest and proudest building in the world.
  district(() => {
    sites.push([-17.6, -8.3, 1.4], [-15.7, -8.3, 1.5], [-13.8, -8.3, 1.4]);
    at(-15.7, -8.4, 0, () => {
      const brick = "#b5472f", dark = "#8f3524", stone = "#f4e7c8", slate = "#4a5266";
      box("#d9c9a2", 6.1, .12, 2.5, 0, .06, .1);
      // The long hall and its two wings, with a row of dormers along the roof.
      box(brick, 4.4, 1.5, 1.1, 0, .85, -.4);
      for (const s of [-1, 1]) box(slate, 4.5, .09, .86, 0, 1.83, -.4 + s * .32, s * .62);
      for (const x of [-1.75, -1.2, 1.2, 1.75]) {
        box(brick, .26, .3, .3, x, 1.86, .06);
        box("#ffe59a", .16, .18, .02, x, 1.87, .22);
        gable(slate, .2, .34, x, 2.06, .06, "z", .7);
      }
      for (const x of [-1.95, -1.6, -1.25, 1.25, 1.6, 1.95]) for (const y of [.42, .88, 1.32]) {
        box(stone, .25, .32, .03, x, y, .16);
        box("#ffe59a", .17, .25, .04, x, y, .165);
      }
      box(stone, 4.44, .06, 1.14, 0, 1.1, -.4);
      for (const s of [-1, 1]) at(s * 2.4, .3, 0, () => {
        box(brick, 1.1, 1.9, 2, 0, 1.05, 0);
        for (const c of [-1, 1]) for (let i = 0; i < 6; i++) box(stone, .14, .15, .14, c * .52, .25 + i * .3, .97);
        box(stone, 1.2, .1, 2.1, 0, 2.02, 0);
        for (const c of [-1, 1]) box(slate, .84, .09, 2.1, c * .3, 2.32, 0, 0, 0, -c * .72);
        gable(brick, .6, .06, 0, 2.28, .98, "z", .85);
        disc(stone, .17, .04, 0, 2.35, 1.02, .17, 14, Math.PI / 2);
        disc("#ffd447", .1, .05, 0, 2.35, 1.03, .1, 12, Math.PI / 2);
        for (const x of [-.28, .28]) for (const y of [.5, 1.02, 1.55]) {
          box(stone, .28, .36, .03, x, y, 1.01);
          box("#ffe59a", .19, .28, .04, x, y, 1.015);
        }
      }, 0, .86);
      // Steps, six columns and a pediment with an open book in gold.
      for (let i = 0; i < 4; i++) box(i % 2 ? "#e9dab4" : stone, 2.3 - i * .1, .1, 1.1 - i * .16, 0, .05 + i * .09, .85 - i * .08);
      box(dark, 1.7, 1.1, .06, 0, .95, .2);
      box("#4a2a18", .4, .66, .05, 0, .72, .25);
      for (let i = 0; i < 6; i++) {
        const x = -.9 + i * .36;
        disc("#fffaf0", .085, 1.12, x, .95, .75, .07, 12);
        box("#fffaf0", .22, .08, .22, x, .42, .75);
        box("#fffaf0", .22, .08, .22, x, 1.52, .75);
      }
      box(stone, 2.3, .34, .8, 0, 1.72, .5);
      gable(stone, 1.24, .74, 0, 2.08, .5, "z", .38);
      gable(brick, .92, .76, 0, 2.06, .51, "z", .34);
      for (const s of [-1, 1]) box("#ffd447", .2, .16, .03, s * .1, 2.1, .91, 0, 0, s * .2);
      sign("UNIVERSITY", 0, 1.72, .93, 1.36, { color:"#b8543f", lean:.12 });
      // The clock tower.
      box(brick, 1.05, 2, 1.05, 0, 1.15, -.45);
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(stone, .16, 2, .16, x * .5, 1.15, -.45 + z * .5);
      box(stone, 1.24, .12, 1.24, 0, 2.16, -.45);
      box(brick, .92, .95, .92, 0, 2.65, -.45);
      disc("#ffd447", .42, .04, 0, 2.65, .02, .42, 24, Math.PI / 2);
      disc("#fff0b0", .36, .05, 0, 2.65, .03, .36, 24, Math.PI / 2);
      box("#1a2030", .045, .28, .03, 0, 2.76, .07);
      box("#1a2030", .2, .045, .03, .08, 2.65, .07);
      for (const s of [-1, 1]) disc("#fff0b0", .33, .04, s * .47, 2.65, -.45, .33, 20, 0, 0, Math.PI / 2);
      box(stone, 1.06, .1, 1.06, 0, 3.16, -.45);
      for (let i = 0; i < 8; i++) disc("#fffaf0", .05, .42, Math.cos(i * .785) * .36, 3.4, -.45 + Math.sin(i * .785) * .36, .05, 8);
      disc("#3f9c86", .5, .08, 0, 3.62, -.45, .5, 16);
      ball("#3f9c86", .44, 0, 3.66, -.45, 2);
      disc("#ffd447", .06, .5, 0, 4.25, -.45, 0, 8);
    });
    nameBoard("college");
    sites.push([-16, -4.8, 1.2]);
    // The founder stands in the middle of the lawn with a fountain round their feet.
    at(-15.7, -6.25, .55, () => {
      disc("#e9dab4", .5, .14, 0, .07, 0, .5, 18);
      disc("#69c7ff", .42, .04, 0, .14, 0, .42, 18);
      box("#e9dab4", .24, .4, .24, 0, .3, 0);
      person("#c9a14a", 0, 0, .48, "#c9a14a");
    });
    // Library: a domed reading room with a book left open on the step.
    at(-18, -6.2, .85, () => {
      const stone = "#f4ead2";
      disc("#d9c9a2", .9, .1, 0, .05, 0, .9, 20);
      disc(stone, .6, .72, 0, .45, 0, .6, 20);
      for (let i = 0; i < 10; i++) disc("#ffffff", .05, .72, Math.cos(i * .63) * .72, .45, Math.sin(i * .63) * .72, .05, 6);
      disc(stone, .82, .1, 0, .86, 0, .82, 20);
      ball("#3f9c86", .6, 0, .94, 0, 2);
      disc("#ffd447", .05, .3, 0, 1.62, 0, 0, 8);
      for (const s of [-1, 1]) box("#ffffff", .3, .05, .4, s * .14, .16, .9, .35, 0, s * .2);
      box("#b5472f", .66, .03, .46, 0, .11, .9, .35);
    }, 0, .9);
    // Halls: a tall thin house of bedrooms with the washing out.
    at(-21.7, -8, .75, () => {
      box("#c9643f", .9, 2, 1.5, 0, 1, 0);
      box("#4a5266", 1, .12, 1.6, 0, 2.06, 0);
      for (let y = 0; y < 4; y++) {
        for (const z of [-.5, 0, .5]) box((y + z * 2) % 3 ? "#ffe59a" : "#9fd6f2", .03, .24, .24, .46, .4 + y * .45, z);
        for (const x of [-.22, .22]) box((y + x) > 1 ? "#ffe59a" : "#9fd6f2", .22, .24, .03, x, .4 + y * .45, .76);
      }
      box("#ffffff", .02, .02, 1.3, .8, 1, .1);
      ["#e4572e","#ffd447","#3b6fd6","#ff6fa8"].forEach((c, i) => box(c, .03, .26, .2, .8, .86, -.35 + i * .3));
    });
    // Freshers' week: a striped welcome tent.
    at(-21.6, -9.75, .55, () => {
      for (let i = 0; i < 8; i++) box(i % 2 ? "#ffffff" : "#b8543f", .36, .45, .05, Math.sin(i * .785) * .42, .23, Math.cos(i * .785) * .42, 0, i * .785);
      disc("#b8543f", .58, .5, 0, .7, 0, 0, 8);
      box("#ffd447", .26, .14, .02, .13, 1.05, 0);
    });
    // Science lab: a glasshouse and a flask that is definitely going to bubble over.
    at(-21.35, -5.5, .85, () => {
      box("#d9e6ee", 1.1, .6, .7, -.2, .3, -.3);
      for (const s of [-1, 1]) box("#8fd8ee", 1.12, .05, .5, -.2, .76, -.3 + s * .19, s * .7);
      for (let i = 0; i < 4; i++) box("#69c7ff", .2, .4, .03, -.6 + i * .26, .32, .06);
      disc("#aee9ff", .42, .62, .35, .36, .5, .12, 14);
      disc("#5fe08a", .4, .26, .35, .17, .5, .3, 14);
      disc("#aee9ff", .13, .4, .35, .84, .5, .13, 12);
      for (const [x, y] of [[.3,1.12],[.45,1.3],[.32,1.5]]) ball("#8bf0a8", .11, x, y, .5);
    });
    // Union café.
    at(-17.35, -1.75, .65, () => {
      parasol("#e4572e", -.32, -.1);
      parasol("#2f9e6a", .34, .1);
      person("#3b6fd6", -.02, -.22);
      person("#ff6fa8", .05, .34);
    });
    // Sports day: stands and flags round the running track, which is painted on the ground.
    at(-14.6, -1.65, .4, () => {
      for (let i = 0; i < 3; i++) box(["#d9dfe6","#b8c2cd","#d9dfe6"][i], 2.4, .14, .22, 0, .1 + i * .13, -.05 - i * .2);
      for (let i = 0; i < 11; i++) ball(["#e4572e","#ffd447","#3b6fd6","#ff6fa8","#4cb86a"][i % 5], .075, -1.05 + i * .21, .28 + i % 3 * .13, -.05 - i % 3 * .2, 0);
    });
    sites.push([-14.6, -.35, 1.75]);
    for (const [x, c] of [[-15.3,"#e4572e"],[-14.9,"#3b6fd6"],[-14.4,"#ffd447"]]) at(x, .1, 0, () => person(c, 0, 0));
    // Art studio, then an open mic night.
    easel("#3b6fd6", "#ffd447", -14.4, -5.7);
    easel("#e4572e", "#69c7ff", -13.8, -5.95);
    sites.push([-14.1, -5.8, .55]);
    at(-11, -2.15, .75, () => {
      box("#c08a52", 1.3, .2, .8, 0, .1, 0);
      box("#e0568f", 1.3, .9, .06, 0, .6, -.4);
      for (let i = 0; i < 5; i++) box("#b83a72", .07, .9, .08, -.52 + i * .26, .6, -.39);
      for (const s of [-1, 1]) {
        box("#20242e", .24, .5, .24, s * .55, .45, -.12);
        disc("#8d97a5", .08, .03, s * .55, .5, .02, .08, 10, Math.PI / 2);
      }
      person("#ffd447", 0, 0, .2);
      disc("#20242e", .012, .36, .12, .38, .14, .012, 5);
      ball("#ffe59a", .06, -.35, 1.05, -.34);
      ball("#ffe59a", .06, .35, 1.05, -.34);
    });
    // Graduation: a mortarboard as big as a bus.
    at(-9.4, -6.75, .95, () => {
      disc("#efe0b8", .72, .24, 0, .12, 0, .62, 18);
      disc("#26304e", .4, .4, 0, .44, 0, .44, 16);
      box("#26304e", 1.35, .09, 1.35, 0, .72, 0, .1, .785, 0);
      ball("#ffd447", .08, 0, .82, 0);
      box("#ffd447", .6, .03, .04, .32, .8, .12, 0, -.3, -.04);
      box("#ffd447", .05, .42, .05, .64, .56, .24);
      for (const s of [-1, 1]) person("#26304e", s * .95, .35, 0, "#26304e");
    });
    for (const z of [-6.85, -5.5]) for (const x of [-16.75, -14.65]) at(x, z, .15, lamp);
    for (const x of [-16.9, -14.5]) at(x, -6.6, .2, () => { for (let i = 0; i < 7; i++) ball(["#ff7aa8","#ffd447","#ffffff"][i % 3], .08, Math.cos(i) * .2, .08, Math.sin(i) * .2, 0); });
    scatter(7, -13.6, -11, -10.6, -4, .3, tree("#e88fb0"));
    scatter(4, -22, -20.8, -7, -3.6, .3, tree("#4f9c4a"));
  });

  // The Big City: two towers joined by a bridge of light, a few neighbours, and a shop front for every space.
  district(() => {
    at(1.2, -14.1, 2.1, () => {
      const night = "#2c4478", steel = "#415f9c", bright = "#ffe59a";
      const stack = (x, w, tiers) => {
        let y = 0;
        tiers.forEach(([h, k]) => {
          const side = w * k;
          box(night, side, h, side, x, y + h / 2, 0);
          for (let i = 0; i < Math.floor(h / .27); i++) {
            box(i % 4 === 2 ? "#8fd0f5" : bright, side * .84, .12, side + .03, x, y + .2 + i * .27, 0);
            box(steel, side + .04, .03, side + .04, x, y + .32 + i * .27, 0);
          }
          y += h;
          box("#ffd447", side + .1, .06, side + .1, x, y, 0);
        });
        return y;
      };
      box("#59636f", 4.3, .1, 1.7, 0, .05, 0);
      const left = stack(-1.2, 1.25, [[2.6, 1],[1.3, .78]]), right = stack(1.2, 1.25, [[3, 1],[1.5, .78],[.7, .5]]);
      box("#ffe59a", 1.5, .34, .5, 0, 2.3, 0);
      box("#ffd447", 1.6, .07, .6, 0, 2.5, 0);
      box("#ffd447", 1.6, .07, .6, 0, 2.1, 0);
      disc("#cfd9e6", .09, 1.3, 1.2, right + .65, 0, 0, 8);
      ball("#ffe59a", .07, 1.2, right + 1.3, 0);
      ball("#69c7ff", .36, -1.2, left, 0);
    });
    const glass = ["#bfe6ff","#ffe59a","#a9d3f2"];
    [[-8.5,-14.6,.95,2.6,.7,"#c98a5a",1],[-6.6,-14.7,1,3.7,.8,"#49617f",0,"dome"],[-4.6,-14.5,.95,2.7,.8,"#b56a8a",1],[-3,-14.6,.9,3.6,.8,"#5f7fb8",1,"spire"],
      [4.6,-14.5,.95,3.3,.9,"#7a6aa8",1],[7,-14.6,1,3.9,.8,"#4d7f98",1,"spire"],[10.1,-14.5,1,2.6,.8,"#d8b27a",0,"dome"]]
      .forEach(([x, z, w, h, d, wall, g, cap]) => at(x, z, .55, tower(w, h, d, wall, glass[g], cap)));
    // Flat hunt: a block of flats with a balcony each.
    at(-7.7, -8.35, .8, () => {
      box("#e0876a", 1.2, 1.5, .8, 0, .75, 0);
      box("#7a4a5a", 1.3, .08, .9, 0, 1.54, 0);
      for (let f = 0; f < 3; f++) for (const x of [-.32, .32]) {
        box("#ffe59a", .3, .26, .03, x, .4 + f * .45, .41);
        box("#ffffff", .42, .1, .2, x, .24 + f * .45, .5);
        if (f) bush(x, .52, .07);
      }
      sign("TO LET", 0, 1.76, .3, .95, { icon:"🔑", color:"#e4572e" });
    });
    // Market stalls.
    [["#e4572e",-8.1],["#2f9e6a",-7.35],["#f2b01e",-6.6]].forEach(([color, x]) => at(x, -13.1, .3, () => {
      box("#a8743f", .6, .3, .3, 0, .15, .1);
      for (let i = 0; i < 5; i++) ball(["#ff7043","#ffd447","#8bd450"][i % 3], .07, -.22 + i * .11, .34, .18, 0);
      for (const s of [-1, 1]) disc("#ffffff", .02, .6, s * .28, .3, .2);
      awning(color, .7);
    }));
    // City gym: a dumbbell nobody can lift.
    at(-5.2, -12.9, .6, () => {
      disc("#c9d2dc", .07, 1, 0, .4, 0, .07, 10, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) {
        disc("#20242e", .4, .16, s * .42, .4, 0, .4, 18, 0, 0, Math.PI / 2);
        disc("#e4572e", .28, .12, s * .57, .4, 0, .28, 16, 0, 0, Math.PI / 2);
      }
    }, .15);
    at(-3.5, -7.75, 1.1, () => {
      // Courthouse: steps, columns and pediment, with the scales on top.
      const stone = "#f2ecdc";
      for (let i = 0; i < 3; i++) box("#d9d0ba", 2.2 - i * .12, .08, 1.3 - i * .1, 0, .04 + i * .08, .1);
      box(stone, 1.8, .9, .7, 0, .7, -.1);
      for (let i = 0; i < 6; i++) disc("#ffffff", .07, .85, -.75 + i * .3, .68, .42, .06, 10);
      box(stone, 2, .12, 1.1, 0, 1.18, .05);
      gable("#e4d9bf", 1.15, 1, 0, 1.37, .05, "z", .28);
      disc("#ffd447", .03, .5, 0, 1.85, 0, .03, 6);
      box("#ffd447", .7, .04, .04, 0, 2.02, 0);
      for (const s of [-1, 1]) disc("#ffd447", .05, .06, s * .33, 1.88, 0, .14, 10);
    }, 0, .9);
    at(-.7, -8.35, 1.05, () => {
      // Cinema with a bulb-lit canopy and a giant film reel.
      box("#8f2f4c", 1.9, 1.1, .9, 0, .55, 0);
      box("#ffd447", 1.96, .1, .96, 0, 1.12, 0);
      box("#2d1a2a", .8, .4, .03, 0, .2, .46);
      for (let i = 0; i < 10; i++) for (const y of [.45, .95]) ball("#ffe59a", .045, -.82 + i * .182, y, .56, 0);
      sign("CINEMA", 0, .7, .56, 1.4, { icon:"🎬", color:"#ffd447", lean:.2 });
      disc("#e8edf2", .42, .12, .5, 1.6, 0, .42, 22, Math.PI / 2);
      for (let i = 0; i < 5; i++) disc("#3a4352", .1, .14, .5 + Math.cos(i * 1.257) * .24, 1.6 + Math.sin(i * 1.257) * .24, 0, .1, 10, Math.PI / 2);
      box("#20242e", .5, .34, .04, -.45, 1.36, .1);
      box("#ffffff", .52, .1, .05, -.45, 1.6, .1, 0, 0, .25);
    });
    // Food trucks, each with its supper on the roof.
    [[-1.9,"#ff8a3a",() => { disc("#e2a04a", .2, .06, 0, .78, 0, .2, 12); disc("#6a3a1c", .19, .06, 0, .84, 0, .19, 12); ball("#e2a04a", .17, 0, .9, 0); }],
      [4.05,"#2fb5a8",() => { for (let i = 0; i < 3; i++) ball(["#fff3f7","#ff9ac0","#8a5a3a"][i], .11, -.14 + i * .14, .84, 0); }]].forEach(([x, color, top]) => at(x, -12.95, .5, () => {
      box(color, .95, .42, .42, 0, .34, 0);
      box("#fff6dc", .5, .2, .03, -.08, .4, .22);
      box("#ffffff", .6, .03, .2, -.08, .58, .3, .3);
      wheels(.1, .28, .2);
      top();
    }));
    // Concert: a stage, speakers and beams of light.
    at(2.1, -8.35, .95, () => {
      box("#2a2438", 1.7, .22, .9, 0, .11, 0);
      box("#5a2f8a", 1.7, 1, .06, 0, .7, -.42);
      for (const s of [-1, 1]) {
        box("#15171f", .3, .8, .3, s * .72, .62, -.2);
        for (const y of [.42, .72]) disc("#8d97a5", .1, .03, s * .72, y, -.04, .1, 10, Math.PI / 2);
      }
      box("#8d97a5", 1.8, .06, .06, 0, 1.3, -.3);
      ["#ff4fa0","#ffe59a","#69f0ff","#ffe59a"].forEach((c, i) => disc(c, .09, .14, -.6 + i * .4, 1.2, -.26, .04, 8));
      person("#ff4fa0", -.3, .1, .22);
      person("#69f0ff", 0, .2, .22);
      person("#ffd447", .3, .1, .22);
      for (let i = 0; i < 9; i++) ball(["#e4572e","#3b6fd6","#4cb86a"][i % 3], .07, -.72 + i * .18, .16, .62 + i % 2 * .12, 0);
    });
    at(4.35, -7.8, .5, () => {
      // Job fair desk.
      box("#1fb5b0", .8, .4, .3, 0, .2, 0);
      person("#26304e", 0, -.25);
      sign("JOBS", 0, .95, -.12, .95, { icon:"💼", color:"#1fb5b0", posts:true });
    });
    // Dog park.
    at(6.4, -8.1, .8, () => {
      for (const s of [-1, 1]) {
        box("#ffffff", 1.4, .05, .03, 0, .22, s * .55);
        for (let i = 0; i < 6; i++) box("#ffffff", .04, .28, .04, -.7 + i * .28, .14, s * .55);
      }
      for (const [x, z, coat] of [[-.35,.1,"#a8642c"],[.3,-.15,"#fff6dc"]]) {
        box(coat, .34, .17, .16, x, .24, z);
        ball(coat, .11, x + .2, .38, z, 0);
        box(coat, .04, .16, .04, x - .18, .38, z, 0, 0, .5);
        for (const s of [-1, 1]) for (const k of [-1, 1]) disc(coat, .025, .16, x + s * .12, .08, z + k * .05, .025, 5);
      }
      disc("#e4572e", .08, .3, .6, .15, .3, .08, 8);
      ball("#e4572e", .08, .6, .32, .3, 0);
    });
    // First date: a table for two and a very obvious heart.
    at(5.8, -12.9, .55, () => {
      disc("#ffffff", .3, .05, 0, .36, 0, .3, 14);
      disc("#e8edf2", .04, .36, 0, .18, 0, .04, 6);
      disc("#ffe59a", .025, .16, 0, .46, 0, .02, 5);
      person("#3b6fd6", -.42, 0);
      person("#e4572e", .42, 0);
      ball("#ff4f7a", .15, -.1, .98, 0);
      ball("#ff4f7a", .15, .1, .98, 0);
      disc("#ff4f7a", 0, .26, 0, .8, 0, .2, 8);
    });
    // Ring shop: the ring itself.
    at(8.5, -12.95, .6, () => {
      box("#5a2f8a", .8, .16, .5, 0, .08, 0);
      hoop("#ffd447", .38, .1, 0, .56, 0, 18);
      disc("#c8f3ff", 0, .26, 0, 1.02, 0, .26, 8);
      disc("#ffffff", .26, .12, 0, 1.21, 0, .15, 8);
    });
    at(9.55, -7.75, 1, () => {
      // Wedding chapel with an arch of roses.
      box("#fffaf0", 1.1, .9, 1.3, 0, .45, 0);
      for (const s of [-1, 1]) box("#e88fb0", .78, .07, 1.4, s * .3, 1.12, 0, 0, 0, -s * .72);
      gable("#fffaf0", .54, 1.26, 0, .98, 0, "z", .9);
      box("#fffaf0", .5, 1.5, .5, 0, .75, .6);
      pyramid("#e88fb0", .42, .9, 0, 1.95, .6);
      ball("#ffd447", .08, 0, 2.45, .6);
      box("#8a5a3a", .24, .42, .03, 0, .21, .86);
      disc("#ffe59a", .13, .03, 0, 1.05, .86, .13, 12, Math.PI / 2);
      for (let i = 0; i < 11; i++) ball(i % 2 ? "#ff6fa8" : "#ffffff", .1, Math.cos(i * .314) * .6, Math.sin(i * .314) * .85, 1.15, 0);
      person("#20242e", -.12, 1.3);
      person("#ffffff", .12, 1.3);
    });
    nameBoard("road1");
    sites.push([-5.7, -7, 1.3]);
    for (const [x, z] of [[-2,-7.1],[.8,-7.1],[3.3,-7],[7.8,-7.2]]) at(x, z, .2, lamp);
    // Honeymoon: a plane climbing away over a heart of roses.
    at(12, -13.6, .9, () => {
      box("#ffffff", 1.2, .24, .24, 0, 1.6, 0, 0, 0, .28);
      ball("#ffffff", .13, .58, 1.77, 0);
      box("#ff6fa8", .34, .05, 1.3, .02, 1.58, 0, 0, 0, .28);
      box("#ff6fa8", .05, .36, .05, -.54, 1.62, 0, 0, 0, .28);
      box("#ff6fa8", .2, .04, .5, -.52, 1.5, 0, 0, 0, .28);
      for (let i = 0; i < 14; i++) {
        const a = i * .4488;
        ball(i % 2 ? "#ff4f7a" : "#ff9ac0", .11, .045 * 16 * Math.sin(a) ** 3, .1, -.045 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + .2, 0);
      }
    });
    scatter(5, -10, 12, -6.5, -6, .25, tree("#5bb06a"));
  });

  // Green Valley: the great windmill over patchwork fields.
  district(() => {
    at(20.4, -13.5, 1.2, () => {
      disc("#cdb98a", 1.15, .16, 0, .08, 0, 1.15, 18);
      disc("#fff6e4", .92, 2.7, 0, 1.45, 0, .58, 14);
      for (const y of [.95, 1.75]) disc("#d9c9a2", .84 - y * .1, .07, 0, y, 0, .84 - y * .1, 14);
      disc("#c23b2e", .72, .75, 0, 3.15, 0, .1, 14);
      ball("#ffd447", .09, 0, 3.6, 0);
      box("#7a4a2c", .34, .62, .05, 0, .42, .9);
      for (const [x, y] of [[-.36,1.35],[.36,1.35],[0,2.05]]) box("#ffe59a", .2, .26, .06, x, y, .74 - (y - 1.3) * .14);
      at(-1.5, .35, 0, house("#f1e2c4", "#a8473a"), .2, .8);
      for (let i = 0; i < 3; i++) ball("#e9d8ae", .17, .85 + i * .16, .15, .8 - i * .1);
    });
    at(13.6, -13.5, .85, () => {
      // Road trip: a camper with surfboards on the roof.
      box("#fff6dc", 1.3, .36, .6, 0, .66, 0);
      box("#2fb5a8", 1.34, .32, .62, 0, .34, 0);
      for (const x of [-.4, 0, .4]) box("#8fd0f5", .28, .2, .63, x, .68, 0);
      box("#8fd0f5", .03, .22, .5, .66, .68, 0);
      box("#ff8a3a", 1.1, .05, .18, 0, .9, -.12);
      box("#ffd447", 1.1, .05, .18, 0, .9, .12);
      wheels(.14, .4, .3);
    }, -.1);
    at(17, -14.1, 1.1, () => {
      // Barn and silo.
      box("#c23b2e", 1.5, .85, 1, 0, .43, 0);
      for (const s of [-1, 1]) {
        box("#5e6877", .55, .06, 1.1, s * .6, 1, 0, 0, 0, -s);
        box("#5e6877", .58, .06, 1.1, s * .24, 1.3, 0, 0, 0, -s * .4);
      }
      box("#c23b2e", .92, .4, .98, 0, 1, 0);
      box("#ffffff", .5, .56, .03, 0, .28, .51);
      box("#c23b2e", .42, .48, .04, 0, .27, .515);
      for (const s of [-1, 1]) box("#ffffff", .05, .62, .05, 0, .28, .53, 0, 0, s * .75);
      disc("#d5dbe2", .3, 1.8, 1.12, .9, -.1);
      ball("#aeb8c4", .3, 1.12, 1.8, -.1);
    });
    const sheep = () => {
      ball("#ffffff", .2, 0, .24, 0);
      ball("#3a3440", .1, .2, .3, 0, 0);
      for (const s of [-1, 1]) for (const k of [-1, 1]) disc("#3a3440", .025, .14, s * .1, .07, k * .07, .025, 5);
    };
    // The flock, in its fold beside the farm.
    at(16.4, -9.7, 1.1, () => {
      for (const s of [-1, 1]) {
        for (const y of [.14, .26]) box("#a8743f", 2, .04, .03, 0, y, s * .7);
        for (let i = 0; i < 6; i++) box("#8a5a34", .05, .34, .05, -1 + i * .4, .17, s * .7);
      }
      [[-.7,-.3,0],[-.2,.2,2],[.35,-.25,1],[.75,.25,3],[-.6,.35,4]].forEach(([x, z, turn]) => at(x, z, 0, sheep, turn));
    });
    pram("#69c7ff", 18.3, -9.1);
    at(21.5, -8.1, .5, () => {
      // Picnic.
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) box((i + k) % 2 ? "#e4572e" : "#ffffff", .22, .03, .22, -.33 + i * .22, .03, -.33 + k * .22);
      box("#a8743f", .26, .16, .2, .1, .12, -.1);
      ball("#ffd447", .09, -.15, .12, .1, 0);
      disc("#e4572e", .05, .14, .2, .1, .2, .05, 8);
    }, .2);
    at(15.7, -6.5, 1.1, () => {
      // Village fête marquee with bunting.
      for (let i = 0; i < 6; i++) box(i % 2 ? "#ffffff" : "#4cb86a", .32, .55, .9, -.8 + i * .32, .28, 0);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(i % 2 ? "#ffffff" : "#4cb86a", .32, .05, .62, -.8 + i * .32, .74, s * .24, s * .72);
      for (const s of [-1, 1]) {
        disc("#ffffff", .025, 1.2, s * 1.05, .6, .5, .025, 6);
        box("#ffd447", .24, .14, .02, s * 1.05 + .12, 1.13, .5);
      }
      for (let i = 0; i < 9; i++) gable(["#e4572e","#ffd447","#3b6fd6"][i % 3], .1, .02, -.9 + i * .225, 1 - .16 * Math.sin((i + .5) / 9 * Math.PI), .5, "z", -1);
    });
    // Muddy walk: a pair of wellies left by the puddles.
    at(16.7, -3.9, .4, () => {
      for (const x of [-.14, .14]) {
        disc("#2f9e6a", .1, .42, x, .24, 0, .11, 10);
        ball("#2f9e6a", .12, x, .1, .1);
      }
    }, .3);
    // Buy a house: a little street of show homes.
    [[14.2,-4,"#fbe9bf","#bf5842",1],[12.7,-3,"#dcecf3","#4d6aa8",2],[14.6,-2.3,"#f1c7a5","#7a5a9a",1]].forEach(([x, z, wall, roof, floors]) => at(x, z, .8, () => {
      house(wall, roof, floors)();
      for (let i = 0; i < 7; i++) box("#ffffff", .05, .2, .03, -.6 + i * .2, .1, .75);
      box("#ffffff", 1.3, .04, .02, 0, .14, .75);
    }, .1));
    at(21.5, -3.1, .6, house("#fff1d2", "#2f7d8a"), -.2, .85);
    sign("FOR SALE", 21.3, .5, -1.75, 1.1, { icon:"🏡", color:"#4cb86a", posts:true });
    nameBoard("road2");
    sites.push([13.3, -9.5, 1.3], [21.3, -1.8, .5]);
    scatter(7, 11, 18, -8.7, -4.5, .24, () => disc("#e2bd55", .22, .36, 0, .22, 0, .22, 14, Math.PI / 2));
    scatter(4, 11, 15.5, -8.5, -5, .24, sheep);
    scatter(12, 11, 22, -15, -1.8, .33, tree("#4f9c4a"));
  });

  // Snowy Peaks: one mountain bigger than everything round it, with a station on top.
  district(() => {
    const peak = (r, h, lean = .42) => () => {
      disc("#6f7f9c", r, h, 0, h / 2, 0, 0, 7);
      disc("#8a9ab5", r * .7, h * .62, r * lean, h * .3, r * .2, 0, 6);
      disc("#7a8aa6", r * .62, h * .5, -r * lean, h * .24, r * .3, 0, 6);
      disc("#ffffff", r * .47, h * .46, 0, h * .79, 0, 0, 7);
      disc("#ffffff", r * .3, h * .27, r * lean, h * .5, r * .2, 0, 6);
      disc("#ffffff", r * .26, h * .21, -r * lean, h * .4, r * .3, 0, 6);
    };
    at(14.1, 1.5, 2.25, () => {
      peak(2.3, 4.9)();
      box("#d8342c", .8, .34, .5, .1, 4.5, .1);
      box("#ffffff", .9, .1, .6, .1, 4.72, .1);
      box("#ffe59a", .5, .16, .02, .1, 4.5, .36);
      disc("#ffffff", .02, .7, .1, 5.1, .1, .02, 6);
      box("#d8342c", .34, .2, .02, .28, 5.32, .1);
    }, .15);
    at(11.3, .3, 1, peak(1.1, 2.3), 1);
    at(21.8, 1.9, 1.1, peak(1.15, 2.9), .6);
    // The cable from the foot of the hill to the summit. The gondola itself moves.
    at(17.2, -.15, .5, () => {
      box("#d8342c", .7, .5, .5, 0, .25, 0);
      box("#ffffff", .8, .1, .6, 0, .54, 0);
      box("#59636f", .1, 1.1, .1, 0, .7, 0);
    });
    const [low, high] = cable, run = Math.hypot(high[0] - low[0], high[2] - low[2]), rise = high[1] - low[1];
    at((low[0] + high[0]) / 2, (low[2] + high[2]) / 2, 0, () => box("#1b2230", Math.hypot(run, rise), .03, .03, 0, (low[1] + high[1]) / 2, 0, 0, 0, Math.atan2(rise, run)),
      -Math.atan2(high[2] - low[2], high[0] - low[0]), 1, 0);
    // Ski lesson: slalom gates and a brave beginner.
    for (const [i, x, z] of [[0,15.3,4.1],[1,14.7,4.6],[2,15.5,5]]) at(x, z, .15, () => {
      for (const s of [-1, 1]) disc(i % 2 ? "#3b6fd6" : "#e4572e", .02, .5, s * .16, .25, 0, .02, 6);
      box(i % 2 ? "#3b6fd6" : "#e4572e", .32, .16, .02, 0, .42, 0);
    });
    at(16.95, 4.55, .95, () => {
      // Cocoa chalet, with the cup on the roof.
      box("#8a5a34", 1.3, .6, .9, 0, .3, 0);
      for (const s of [-1, 1]) {
        box("#ffffff", 1.5, .12, .8, 0, .82, s * .3, s * .7);
        gable("#8a5a34", .42, .03, s * .63, .62, 0, "x", 1.1);
        box("#ffe59a", .24, .24, .03, s * .35, .36, .46);
      }
      box("#4a2f1c", .2, .36, .03, 0, .18, .46);
      disc("#e4572e", .22, .42, 0, 1.4, 0, .26, 14);
      disc("#5a3320", .22, .03, 0, 1.61, 0, .22, 14);
      for (const s of [-1, 1]) ball("#ffffff", .09, s * .08, 1.65, 0, 0);
      hoop("#e4572e", .13, .05, .3, 1.4, 0, 8);
    }, -.1);
    // Snowball fight: two forts and plenty of ammunition.
    at(20.95, 6.4, .75, () => {
      for (let y = 0; y < 3; y++) for (let i = 0; i < 5 - y; i++) box(y % 2 ? "#dcecf8" : "#ffffff", .25, .18, .22, -.5 + y * .12 + i * .26, .1 + y * .18, 0);
      person("#e4572e", -.2, -.3);
      person("#3b6fd6", .25, -.3);
      for (let i = 0; i < 6; i++) ball("#ffffff", .09, -.3 + i % 3 * .16, .08 + (i > 2) * .13, .4, 0);
    });
    at(16.9, 6.5, .4, () => {
      // Crossed skis for the row on the slope.
      for (const s of [-1, 1]) {
        box(s > 0 ? "#e4572e" : "#3b6fd6", .12, 1.1, .04, 0, .55, s * .04, 0, 0, s * .4);
        box("#ffffff", .12, .1, .05, s * -.2, 1.02, s * .04, 0, 0, s * .4);
      }
    });
    const snowman = () => {
      ball("#ffffff", .2, 0, .18, 0);
      ball("#ffffff", .14, 0, .44, 0);
      disc("#f58c3a", .03, .14, 0, .45, .16, 0, 6, Math.PI / 2);
      disc("#222b3a", .12, .03, 0, .57, 0);
      disc("#222b3a", .08, .14, 0, .64, 0);
    };
    nameBoard("road3");
    sites.push([16, -1.4, 1.2]);
    // The fork: two boards on one tall post.
    at(21.35, 9.1, .9, () => {
      box("#4a3324", .14, 2.1, .14, 0, 1.05, -.1);
      sign("← RISKY", -.1, day ? 1.95 : 1.75, 0, day ? 2.6 : 1.9, { icon:"🎲", color:day ? places.risky.color : "#d8342c" });
      sign("FAMILY ↓", .1, 1.1, .1, day ? 2.6 : 1.9, { icon:"🎈", color:day ? places.family.color : "#ff6fa8" });
      ["#ff6fa8","#ffd447","#69c7ff"].forEach((c, i) => ball(c, .17, .75 + i * .12, (day ? 2.5 : 2.15) + i % 2 * .2, 0));
      box("#ffffff", .3, .3, .3, -.75, day ? 2.5 : 2.2, 0, .3, .5, .2);
    });
    // The snow melts into a waterfall that feeds the lake, under a rainbow of its own.
    at(9.5, -.9, 1, () => {
      for (const [x, z, k] of [[-.55,-.3,.62],[.6,-.35,.7],[0,-.55,.8],[-.75,.15,.4],[.75,.2,.42]]) ball(k > .6 ? "#7d8aa3" : "#8f9cb4", k, x, k * .8, z, 0);
      box("#9fe0f2", .62, 1.5, .1, 0, .75, .18, -.16);
      for (const x of [-.18, .06, .22]) box("#ffffff", .06, 1.46, .1, x, .76, .2, -.16);
      for (let i = 0; i < 6; i++) ball("#ffffff", .15, -.4 + i * .16, .06, .42 + i % 2 * .1, 0);
      ["#ff6f7f","#ffb347","#ffe45c","#5fd08a","#5ab6ff","#b18bff"].forEach((c, k) => {
        for (let i = 0; i < 14; i++) {
          const a = (i + .5) / 14 * Math.PI, far = 1.95 - k * .09;
          box(c, .09, far * Math.PI / 14 + .03, .08, Math.cos(a) * far, Math.sin(a) * far, .5, 0, 0, a);
        }
      });
    }, -.35);
    scatter(4, 12, 22, -.6, 7.6, .25, snowman);
    scatter(8, 11, 17, -.6, 5, .33, pine);
    scatter(9, 16.8, 22, -.6, 9, .33, pine);
  });

  // Fortune Desert: a casino cut into a golden canyon.
  district(() => {
    at(9.3, 3, 1.9, () => {
      const layers = ["#b5502c","#d97a3c","#c4622f","#e59a55"];
      for (const s of [-1, 1]) layers.forEach((c, i) => box(c, 1.2 - i * .16, .62 - i * .05, 1.7 - i * .22, s * 1.6, .3 + i * .58, -.15, 0, s * .12));
      box("#c4622f", 2.4, 1.5, .8, 0, .75, -.6);
      box("#15121c", 2.1, 1.5, 1.1, 0, .75, .1);
      for (const x of [-1, -.6, .6, 1]) box("#ffd447", .1, 1.5, .1, x, .75, .67);
      box("#ffd447", 2.3, .14, 1.2, 0, 1.55, .1);
      box("#7a1f3c", .7, .75, .04, 0, .38, .67);
      for (let i = 0; i < 12; i++) ball("#ffe59a", .06, -1 + i * .182, 1.55, .73, 0);
      sign("CASINO", 0, 1.12, .74, 1.3, { icon:"🎰", color:"#ffd447", lean:.15 });
      // Dice on the roof and a star that can be seen from the harbour.
      for (const [x, turn, c] of [[-.55,.35,"#e23a4c"],[.6,-.3,"#ffffff"]]) at(x, .15, 0, () => {
        box(c, .62, .62, .62, 0, 1.95, 0);
        for (const [a, b] of [[-.16,.16],[0,0],[.16,-.16]]) ball(c === "#ffffff" ? "#20242e" : "#ffffff", .065, a, 1.95 + b, .31, 0);
        for (const [a, b] of [[-.15,-.15],[.15,.15]]) ball(c === "#ffffff" ? "#20242e" : "#ffffff", .065, a, 2.27, b, 0);
      }, turn);
      disc("#8a5a34", .06, 1.6, 0, 2.3, -.35, .06, 6);
      for (let i = 0; i < 5; i++) disc("#ffe59a", .18, .55, Math.sin(i * 1.257) * .3, 3.2 + Math.cos(i * 1.257) * .3, -.35, 0, 4, 0, 0, -i * 1.257);
      ball("#ffe59a", .24, 0, 3.2, -.35);
    });
    at(4.4, 4.85, .9, () => {
      // Rocket launch.
      disc("#8b929d", .8, .12, 0, .06, 0, .74, 16);
      disc("#ffffff", .32, 1.7, 0, 1.15, 0, .27, 14);
      for (const y of [.75, 1.55]) disc("#20242e", .315, .12, 0, y, 0, .3, 14);
      disc("#e4572e", .28, .62, 0, 2.3, 0, 0, 14);
      disc("#69c7ff", .12, .04, 0, 1.75, .29, .12, 12, Math.PI / 2);
      for (let i = 0; i < 3; i++) box("#e4572e", .38, .5, .05, Math.cos(i * 2.09) * .38, .45, Math.sin(i * 2.09) * .38, 0, -i * 2.09);
      box("#e08a2a", .14, 2.3, .14, -.65, 1.15, -.2);
      for (const y of [.8, 1.4, 2]) box("#e08a2a", .4, .05, .06, -.42, y, -.1);
      for (let i = 0; i < 5; i++) ball("#f7efe4", .18, Math.cos(i * 1.25) * .6, .16, Math.sin(i * 1.25) * .5);
    });
    at(-1, 4.5, 1.35, () => {
      // Volcano tour.
      disc("#7a4436", 1.4, 1.7, 0, .85, 0, .46, 11);
      disc("#ff6a2a", .42, .08, 0, 1.7, 0, .38, 11);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + .5;
        box("#ff8a3a", .14, .9, .1, Math.sin(a) * .78, 1.1, Math.cos(a) * .78, -.5, a);
      }
      ball("#6b6470", .24, .08, 2.1, 0);
      ball("#857d88", .32, .24, 2.5, 0);
    });
    at(2.05, 4.15, .75, () => {
      // Race day: a chequered gantry and two cars on the line.
      for (const s of [-1, 1]) box("#d8342c", .1, 1.1, .1, s * .7, .55, 0);
      for (let i = 0; i < 9; i++) for (const y of [0, 1]) box((i + y) % 2 ? "#ffffff" : "#20242e", .16, .14, .06, -.64 + i * .16, 1 + y * .14, 0);
      for (const [x, c] of [[-.28,"#ffd447"],[.28,"#3b6fd6"]]) at(x, .3, 0, () => {
        box(c, .2, .1, .5, 0, .1, 0);
        ball("#ffffff", .07, 0, .2, 0, 0);
        for (const s of [-1, 1]) for (const k of [-1, 1]) disc("#17202b", .07, .06, s * .13, .07, k * .16, .07, 10, 0, 0, Math.PI / 2);
      });
    });
    at(7.6, 7.75, .8, () => {
      // Gold rush: a mine with a loaded cart.
      disc("#b9743f", .85, .9, 0, .45, -.15, .35, 8);
      box("#1a100a", .44, .5, .3, 0, .25, .42);
      for (const s of [-1, 1]) box("#7a4a2c", .08, .6, .34, s * .26, .3, .44);
      box("#7a4a2c", .68, .1, .34, 0, .62, .44);
      box("#59636f", .38, .2, .28, .6, .2, .5);
      for (let i = 0; i < 5; i++) ball("#ffd447", .09, .48 + i * .06, .34, .5, 0);
    }, -.2);
    at(11.15, 5.8, .65, () => {
      // Poker night: a fan of cards.
      [["#ffffff","#d8342c"],["#fffaf0","#20242e"],["#ffffff","#d8342c"]].forEach(([c, pip], i) => at((i - 1) * .36, i * .06, 0, () => {
        box("#20242e", .52, .76, .03, 0, .45, -.012, -.3, 0, (1 - i) * .25);
        box(c, .48, .72, .04, 0, .45, 0, -.3, 0, (1 - i) * .25);
        ball(pip, .1, 0, .47, .03, 0);
      }));
      for (let i = 0; i < 4; i++) disc(i % 2 ? "#3b6fd6" : "#e4572e", .14, .06, .7, .03 + i * .06, .3, .14, 12);
    });
    at(13, 4.75, .5, () => {
      // Skydive: coming in to land.
      ball("#ff8a3a", .55, 0, 1.55, 0, 2);
      disc("#fff6dc", .56, .1, 0, 1.42, 0, .56, 16);
      for (const s of [-1, 1]) box("#ffffff", .015, .75, .015, s * .22, 1, 0, 0, 0, s * -.5);
      person("#3b6fd6", 0, 0, .4);
    });
    at(17.25, 10.7, .5, () => {
      // Casino: a slot machine showing three sevens.
      box("#d8342c", .7, .9, .4, 0, .45, 0);
      box("#ffd447", .76, .12, .44, 0, .94, 0);
      ball("#ffe59a", .12, 0, 1.08, 0);
      for (const x of [-.19, 0, .19]) box("#ffffff", .16, .24, .02, x, .6, .21);
      for (const x of [-.19, 0, .19]) box("#d8342c", .08, .14, .03, x, .6, .215, 0, 0, -.2);
      box("#8d97a5", .04, .4, .04, .42, .62, 0);
      ball("#ffd447", .07, .42, .86, 0, 0);
    });
    at(-2.6, 9.9, .5, () => {
      // Stock tip: the bars go up.
      [.3,.45,.4,.75,1.05].forEach((h, i) => box(i === 2 ? "#d8342c" : "#35c27a", .16, h, .16, -.4 + i * .2, h / 2, 0));
      box("#ffd447", 1, .05, .05, 0, .95, .12, 0, 0, .55);
    });
    nameBoard("risky");
    sites.push([6, 3, 1]);
    // A sandstone wall keeps the sand out of the funfair, strung with fairground lights.
    [[-.1,8.35],[1,8.35],[2.1,8.4],[3.2,8.6],[4.3,8.75],[5.4,8.75],[6.5,8.85],[7.6,8.85],[8.7,8.85],[9.8,9],[10.9,9.05],[12,8.9],[13.1,8.75],[14.2,8.9],[15.1,9.35]].forEach(([x, z], i, all) => {
      const next = all[i + 1];
      at(x, z, .18, () => {
        box("#c98f56", .26, .6, .26, 0, .3, 0);
        ball(["#ff6fa8","#ffe59a","#69c7ff"][i % 3], .11, 0, .7, 0);
      });
      if (!next) return;
      const dx = next[0] - x, dz = next[1] - z;
      at(x + dx / 2, z + dz / 2, 0, () => box("#d9a05f", Math.hypot(dx, dz), .3, .18, 0, .15, 0), -Math.atan2(dz, dx));
    });
    scatter(13, -.5, 17, 2.6, 8.4, .26, cactus);
    scatter(9, -.5, 17, 2.6, 8.4, .26, () => {
      ball("#c9743f", .24, 0, .1, 0, 0);
      ball("#a85a30", .17, .22, .08, .08, 0);
    });
  });

  // Funfair Park: the big wheel, with something to queue for beside every space.
  kit.later(() => { sites.push([11.4, 14.2, 1.05], [7.4, 10.3, 1.9]); });
  district(() => {
    at(7.4, 10.3, 0, () => {
      for (const z of [-.42, .42]) for (const s of [-1, 1]) box("#ffffff", .13, 2.75, .13, s * .62, 1.2, z, 0, 0, s * .47);
      box("#d0609c", 2.8, .14, 1.3, 0, .07, 0);
      for (let i = 0; i < 9; i++) ball("#ffe59a", .06, -1.25 + i * .31, .2, .62, 0);
    }, 0, .88);
    at(2.35, 10, 1.15, () => {
      // Circus tent.
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        box(i % 2 ? "#ffffff" : "#e4572e", .55, .7, .06, Math.sin(a), .35, Math.cos(a), 0, a);
        add(new T.CylinderGeometry(.1, 1.22, .85, 1, 1, true, a - Math.PI / 12, Math.PI / 6), i % 2 ? "#ffffff" : "#e4572e", 0, 1.12, 0);
      }
      disc("#7a4a2c", .02, .6, 0, 1.8, 0);
      box("#ffd447", .36, .2, .02, .19, 1.98, 0);
      box("#3a1730", .4, .5, .05, 0, .25, 1.02);
    });
    at(15, 10.75, 1.1, () => {
      // School with a bell tower.
      box("#e2a04a", 1.8, .7, .8, 0, .35, 0);
      for (const s of [-1, 1]) {
        box("#4d6aa8", 1.9, .06, .56, 0, .85, s * .22, s * .6);
        gable("#e2a04a", .36, .02, s * .88, .7, 0, "x");
      }
      box("#e2a04a", .4, 1.4, .4, 0, .7, .3);
      pyramid("#4d6aa8", .34, .4, 0, 1.6, .3);
      ball("#ffd447", .09, 0, 1.25, .52);
      for (const x of [-.65, -.38, .38, .65]) box("#ffe59a", .16, .28, .03, x, .38, .41);
      box("#2f9e6a", .2, .34, .03, 0, .17, .51);
    });
    at(16.9, 14.75, .75, () => {
      // The school bus.
      box("#ffc21a", 1.3, .5, .5, 0, .42, 0);
      box("#ffffff", 1.1, .06, .44, -.05, .7, 0);
      for (let i = 0; i < 4; i++) box("#26313f", .22, .18, .52, -.45 + i * .28, .5, 0);
      box("#ffc21a", .22, .28, .46, .72, .3, 0);
      box("#20242e", 1.32, .04, .52, 0, .3, 0);
      wheels(.13, .42, .24);
    });
    at(20.6, 12.4, .95, () => {
      // Playground: slide and swings.
      box("#3b6fd6", .5, .06, .5, -.4, .8, 0);
      for (const x of [-.6, -.2]) for (const z of [-.2, .2]) disc("#ffd447", .03, .8, x, .4, z, .03, 6);
      pyramid("#e4572e", .42, .34, -.4, 1.25, 0);
      for (const x of [-.6, -.2]) disc("#ffd447", .025, .32, x, .95, 0, .025, 6);
      box("#e4572e", 1.1, .05, .36, .22, .42, 0, 0, 0, -.78);
      for (const s of [-1, 1]) for (const k of [-1, 1]) box("#8a4fd0", .05, 1, .05, .3 + s * .45, .48, .65 + k * .12, k * -.2);
      box("#8a4fd0", 1, .05, .05, .3, .95, .65);
      for (const x of [.1, .5]) {
        box("#26313f", .015, .6, .015, x, .64, .65);
        box("#26313f", .2, .03, .12, x, .33, .65);
      }
      person("#ff6fa8", .5, .65, .34);
    });
    at(14.1, 14.75, .5, () => {
      // Twins: a buggy for two.
      for (const s of [-1, 1]) {
        box(s > 0 ? "#69c7ff" : "#ff86c8", .32, .24, .34, s * .18, .34, 0);
        ball(s > 0 ? "#69c7ff" : "#ff86c8", .18, s * .18, .52, -.1);
        ball("#f1c7a5", .08, s * .18, .52, .08, 0);
      }
      wheels(.1, .26, .16);
      box("#dfe6ee", .7, .04, .04, 0, .66, -.34);
    });
    at(12.55, 9.95, .8, () => {
      // Zoo trip: a giraffe looking over its fence.
      for (let i = 0; i < 10; i++) disc("#a8743f", .03, .34, Math.cos(i * .628) * .7, .17, Math.sin(i * .628) * .55, .03, 5);
      const hide = "#f0b23c";
      for (const x of [-.18, .18]) for (const z of [-.08, .08]) disc(hide, .04, .5, x, .25, z, .04, 6);
      box(hide, .56, .28, .26, 0, .62, 0);
      box(hide, .13, .85, .13, .32, 1.1, 0, 0, 0, -.2);
      box(hide, .3, .14, .15, .48, 1.55, 0);
      for (const s of [-1, 1]) disc("#7a4a2c", .02, .14, .4, 1.68, s * .05, .02, 5);
      for (const [x, y, z] of [[-.12,.66,.13],[.08,.58,.13],[.3,.95,.07],[.36,1.25,.07],[-.2,.55,.13]]) ball("#8a4f22", .055, x, y, z, 0);
    }, -.15);
    at(10.3, 10, .75, () => {
      // Football club: a goal, a keeper and the ball.
      for (const s of [-1, 1]) disc("#ffffff", .03, .6, s * .5, .3, -.3, .03, 6);
      disc("#ffffff", .03, 1.05, 0, .6, -.3, .03, 6, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) box("#dfe6ee", .012, .6, .012, -.42 + i * .17, .3, -.5, .3);
      person("#ffd447", 0, -.2);
      ball("#ffffff", .1, .25, .1, .35);
      person("#e4572e", .45, .4);
    });
    at(9.3, 14.4, .75, () => {
      // Birthday cake.
      disc("#f7efe4", .72, .06, 0, .03, 0, .72, 20);
      disc("#ff9ac0", .6, .42, 0, .27, 0, .6, 20);
      disc("#ffffff", .62, .08, 0, .5, 0, .6, 20);
      disc("#ffe0ec", .4, .34, 0, .7, 0, .4, 18);
      disc("#ffffff", .42, .07, 0, .88, 0, .4, 18);
      for (let i = 0; i < 10; i++) ball("#e4572e", .06, Math.cos(i * .628) * .52, .57, Math.sin(i * .628) * .52, 0);
      for (let i = 0; i < 5; i++) {
        const x = Math.cos(i * 1.257) * .24, z = Math.sin(i * 1.257) * .24;
        disc(["#69c7ff","#ffd447","#4cb86a"][i % 3], .03, .26, x, 1.03, z, .03, 6);
        ball("#ffe59a", .05, x, 1.2, z, 0);
      }
    });
    at(4.75, 9.75, .6, () => {
      // Ice creams: the kiosk is the cone.
      disc("#e2a04a", .16, 1, 0, .5, 0, .46, 12);
      disc("#c9812f", .47, .08, 0, 1, 0, .47, 12);
      ball("#ffd9e6", .42, 0, 1.22, 0);
      ball("#fff6dc", .3, .06, 1.55, 0);
      ball("#e4572e", .1, .08, 1.86, 0);
      box("#8a5a3a", .07, .5, .07, -.24, 1.62, 0, 0, 0, .4);
      box("#ffffff", .4, .22, .04, 0, .72, .38, -.2);
    });
    at(4.65, 13.65, .5, () => {
      // New puppy, new kennel.
      box("#d8402c", .6, .4, .5, 0, .2, 0);
      for (const s of [-1, 1]) box("#7a4a2c", .44, .05, .6, s * .17, .52, 0, 0, 0, -s * .7);
      box("#20120a", .22, .28, .02, 0, .14, .26);
      box("#e2a04a", .24, .13, .12, .42, .17, .3);
      ball("#e2a04a", .09, .54, .28, .34, 0);
    });
    at(1.35, 14.75, 1.05, () => {
      // Bouncy castle.
      box("#ffcf33", 1.8, .3, 1.2, 0, .15, 0);
      for (const x of [-.8, .8]) for (const z of [-.5, .5]) {
        disc("#e4572e", .2, .9, x, .65, z, .2, 12);
        disc("#3b6fd6", .26, .4, x, 1.3, z, 0, 12);
      }
      box("#4cb86a", 1.5, .6, .14, 0, .55, -.5);
      for (const s of [-1, 1]) box("#4cb86a", .14, .4, .9, s * .8, .45, 0);
      for (let i = 0; i < 4; i++) box("#ffffff", .2, .16, .16, -.6 + i * .4, .92, -.5);
      person("#ff6fa8", -.3, .1, .45);
      person("#69c7ff", .3, 0, .55);
    }, 0, .9);
    pram("#ff86c8", 20.9, 10.7);
    nameBoard("family");
    sites.push([6.7, 14.7, 1.1]);
    const flags = ["#e4572e","#ffd447","#3b6fd6","#4cb86a","#ff6fa8"];
    scatter(12, 1, 21.6, 9.4, 15, .16, () => {
      disc("#ffffff", .025, 1.1, 0, .55, 0, .025, 6);
      box(flags[Math.floor(rnd() * 5)], .34, .2, .02, .18, 1, 0);
    });
    scatter(7, 0, 22, 9.4, 15, .3, tree("#63b85a"));
  });

  // Sunset Coast: a great lighthouse on the rocks, then a seaside town all the way to the vineyards.
  district(() => {
    at(-5.4, 10.1, 1.5, () => {
      for (let i = 0; i < 9; i++) ball(i % 2 ? "#8b8478" : "#a39b8c", .38 + i % 3 * .08, Math.cos(i * .7) * 1.05, .06, Math.sin(i * .7) * .9, 0);
      disc("#a39b8c", 1.1, .3, 0, .15, 0, .95, 12);
      for (let i = 0; i < 6; i++) disc(i % 2 ? "#fff6e4" : "#d8342c", .72 - i * .06, .56, 0, .58 + i * .56, 0, .66 - i * .06, 18);
      disc("#26304e", .58, .1, 0, 3.7, 0, .58, 16);
      for (let i = 0; i < 10; i++) disc("#ffffff", .015, .24, Math.cos(i * .628) * .53, 3.86, Math.sin(i * .628) * .53, .015, 5);
      disc("#ffe59a", .28, .46, 0, 3.98, 0, .28, 14);
      disc("#d8342c", .44, .42, 0, 4.4, 0, 0, 14);
      ball("#ffd447", .07, 0, 4.64, 0);
      box("#26304e", .26, .42, .06, 0, .5, .72);
      for (const y of [1.5, 2.5]) box("#ffe59a", .16, .24, .05, 0, y, .74 - y * .1);
      at(1, .45, 0, house("#fffaf0", "#d8342c"), -.3, .62);
    });
    at(-2.5, 14.35, 1.2, () => {
      // Harbour with jetties and boats.
      for (const x of [-.9, 0, .9]) box("#a8743f", .16, .1, 1.5, x, .1, .2);
      box("#a8743f", 2.2, .1, .22, 0, .1, -.5);
      [[-.45,.5,"#e4572e"],[.45,.3,"#3b6fd6"],[1.25,.6,"#ffd447"]].forEach(([x, z, color]) => at(x, z, 0, () => {
        box(color, .28, .16, .7, 0, .1, 0);
        disc("#ffffff", .02, 1.1, 0, .65, 0, .02, 6);
        gable("#ffffff", .32, .02, .02, .55, .1, "x", 1.6);
      }));
    });
    at(-7.75, 10.75, .75, () => {
      // Fish supper: the catch of the day on the roof.
      box("#fff6dc", 1.1, .7, .8, 0, .35, 0);
      box("#1d93a0", 1.2, .08, .9, 0, .74, 0);
      box("#ffe59a", .7, .26, .03, 0, .32, .41);
      awning("#1d93a0", 1);
      ball("#ff8a5c", .26, -.05, 1.06, 0);
      ball("#ff8a5c", .2, .2, 1.06, 0);
      gable("#ff8a5c", .22, .06, -.42, 1.06, 0, "z");
      ball("#20242e", .04, .3, 1.12, .16, 0);
      sign("CHIPS", 0, .66, .52, .8, { icon:"🍟", color:"#1d93a0", lean:.2 });
    });
    pram("#69c7ff", -9.3, 13.9);
    at(-11.4, 14.3, 1.05, () => {
      // Beach huts, parasols and loungers.
      ["#ff8a5c","#5cc4d8","#ffd45c","#f58cb8"].forEach((color, i) => at(-.9 + i * .6, -.3, 0, () => {
        box(color, .44, .6, .44, 0, .3, 0);
        gable(color, .24, .42, 0, .68, 0, "z", .8);
        for (const s of [-1, 1]) box("#ffffff", .32, .04, .5, s * .13, .74, 0, 0, 0, -s * .75);
        box("#ffffff", .16, .36, .03, 0, .18, .23);
      }));
      [["#e4572e",-.7],["#3b6fd6",.1],["#2f9e6a",.85]].forEach(([color, x]) => {
        disc("#ffffff", .02, .7, x, .35, .55, .02, 6);
        disc(color, .36, .2, x, .72, .55, 0, 10);
        box("#fff6dc", .2, .03, .5, x + .3, .06, .6);
      });
    });
    easel("#1d93a0", "#ff8a3a", -14.9, 14.95);
    easel("#ff9ac0", "#ffd447", -14.2, 15);
    sites.push([-14.5, 14.9, .5]);
    at(-16.4, 10.85, .9, () => {
      // Allotment: rows of vegetables and a scarecrow.
      for (let r = 0; r < 4; r++) {
        box("#6b4a2b", 1.5, .08, .2, 0, .04, -.55 + r * .36);
        for (let i = 0; i < 6; i++) ball(["#ff7a2a","#5fae3a","#d8342c","#8bd450"][r], .09, -.62 + i * .25, .14, -.55 + r * .36, 0);
      }
      box("#7a4a2c", .04, .8, .04, .5, .4, -.8);
      box("#3b6fd6", .5, .12, .1, .5, .56, -.8);
      ball("#e9d8ae", .11, .5, .78, -.8);
      disc("#c9963c", .16, .14, .5, .9, -.8, 0, 8);
    });
    at(-21.35, 11.5, .8, () => {
      // Half marathon: the finish line.
      for (const s of [-1, 1]) box("#3b6fd6", .1, 1.1, .1, s * .6, .55, 0);
      sign("FINISH", 0, 1.05, .06, 1.3, { icon:"🏅", color:"#3b6fd6", lean:.25 });
      person("#ffd447", -.2, .3);
      person("#ff6fa8", .2, .5);
    }, .1);
    at(-21.35, 7.1, .95, () => {
      // Vineyard on its terraces.
      for (let r = 0; r < 4; r++) {
        box("#a98a5a", 1.5, .14 + (3 - r) * .14, .38, 0, .07 + (3 - r) * .07, -.6 + r * .4);
        for (let i = 0; i < 5; i++) {
          ball("#4c8a3a", .14, -.6 + i * .3, .28 + (3 - r) * .14, -.6 + r * .4, 0);
          ball("#7a3a9a", .07, -.52 + i * .3, .22 + (3 - r) * .14, -.46 + r * .4, 0);
        }
      }
      disc("#8a5a34", .2, .4, .95, .2, .5, .2, 12, 0, 0, Math.PI / 2);
    });
    at(-17.2, 9, .75, () => {
      // Golf club: flag, ball and buggy.
      disc("#ffffff", .02, 1.1, -.3, .55, -.1, .02, 6);
      box("#e4572e", .36, .24, .02, -.12, .98, -.1);
      ball("#ffffff", .07, .1, .07, .2, 0);
      person("#ffd447", .35, .15);
    });
    at(-13.95, 10.35, .85, () => {
      // Antiques fair.
      house("#e9c3a0", "#8c4a3a")();
      disc("#ffd447", .16, .3, .75, .2, .35, .08, 10);
      disc("#ffd447", .09, .1, .75, .38, .35, .13, 10);
      box("#7a4a2c", .26, .7, .18, -.75, .35, .3);
      disc("#fff6dc", .09, .02, -.75, .56, .4, .09, 12, Math.PI / 2);
    }, .1);
    at(-10.9, 9.45, .6, () => {
      // Fence dispute: one fence, two opinions.
      for (let i = 0; i < 7; i++) box(i < 3 ? "#ffffff" : "#8a5a34", .13, .4, .04, -.5 + i * .17, .2, 0, 0, 0, i === 3 ? .45 : 0);
      person("#e4572e", -.3, .35);
      person("#3b6fd6", .3, -.3);
    });
    at(-9, 8.6, .55, () => {
      // Cruise: an anchor from an old liner.
      box("#efe0b8", .8, .14, .5, 0, .07, 0);
      box("#3a4a66", .1, .9, .1, 0, .6, 0);
      box("#3a4a66", .5, .09, .09, 0, .86, 0);
      hoop("#3a4a66", .12, .05, 0, 1.12, 0, 8);
      for (const s of [-1, 1]) box("#3a4a66", .5, .1, .1, s * .22, .28, 0, 0, 0, s * .55);
    }, .1);
    at(-4.55, 3.55, .7, () => {
      // Book club.
      box("#b8432e", 1.25, .06, .86, 0, .12, 0, .35);
      for (const s of [-1, 1]) {
        box("#fffaf0", .58, .1, .8, s * .3, .2, 0, .35, 0, s * .12);
        for (let i = 0; i < 4; i++) box("#8d97a5", .4, .02, .04, s * .3, .33 - i * .055, -.24 + i * .15, .35, 0, s * .12);
      }
    }, .1);
    at(-9.1, 4.25, .7, () => {
      // Adoption day: a bear hug.
      const fur = "#b9743f";
      ball(fur, .42, 0, .42, 0);
      ball("#e9c79a", .25, 0, .42, .22);
      ball(fur, .3, 0, .98, 0);
      ball("#e9c79a", .13, 0, .92, .24);
      ball("#20242e", .05, 0, .96, .36, 0);
      for (const s of [-1, 1]) {
        ball(fur, .12, s * .22, 1.22, 0);
        ball("#20242e", .035, s * .1, 1.05, .27, 0);
        ball(fur, .17, s * .42, .6, .12);
        ball(fur, .19, s * .26, .15, .3);
      }
      box("#e4572e", .3, .1, .06, 0, .72, .26);
    });
    at(-9.1, -.4, 1.05, () => {
      // Bandstand.
      disc("#f2ecdc", 1, .2, 0, .1, 0, 1, 8);
      for (let i = 0; i < 8; i++) disc("#ffffff", .045, .9, Math.cos(i * .785) * .8, .65, Math.sin(i * .785) * .8, .045, 6);
      disc("#1d93a0", 1.1, .55, 0, 1.35, 0, .1, 8);
      ball("#ffd447", .1, 0, 1.7, 0);
      for (let i = 0; i < 3; i++) person(["#e4572e","#3b6fd6","#f2b01e"][i], -.3 + i * .3, .3, .2);
    });
    at(-12.2, .85, .5, () => {
      // Balloon ride.
      ball("#ff7a4a", .78, 0, 2.3, 0, 2);
      disc("#ffd447", .79, .24, 0, 2.3, 0, .79, 20);
      disc("#ff7a4a", .22, .5, 0, 1.55, 0, .54, 14);
      box("#8a5a34", .34, .26, .34, 0, .9, 0);
      for (const s of [-1, 1]) box("#5a3a22", .02, .4, .02, s * .14, 1.2, 0);
    });
    at(-13.3, 4.4, .6, () => {
      // Leaving party: presents.
      for (const [x, z, w, c, r] of [[-.25,0,.6,"#8a4fd0","#ffd447"],[.35,.1,.42,"#e4572e","#ffffff"]]) {
        box(c, w, w * .8, w, x, w * .4, z);
        box(r, w * .18, w * .82, w + .03, x, w * .41, z);
        box(r, w + .03, w * .82, w * .18, x, w * .41, z);
        for (const s of [-1, 1]) ball(r, w * .16, x + s * w * .16, w * .88, z, 0);
      }
    }, .2);
    nameBoard("road4");
    sites.push([-5, 14.7, 1.1]);
    for (const leaf of ["#e08a2a","#cf5a2e","#e2b13c"]) scatter(3, -13, -9.8, 3.8, 6.6, .33, tree(leaf));
    scatter(10, -22, -3, 5, 15, .3, palm);
  });

  // The two homes at the end of the road.
  district(() => {
    at(-20.9, 3.05, 1.2, () => {
      // Meadow Cottage: butter walls under far too much thatch.
      box("#fff0c4", .01, .01, .01, 0, 0, 0);
      box("#f7e3a8", 1.9, .75, 1.1, 0, .38, 0);
      for (const s of [-1, 1]) {
        box("#c9963c", 2.2, .2, .95, 0, 1.03, s * .34, s * .68);
        gable("#f7e3a8", .56, .04, s * .94, .92, 0, "x", 1);
      }
      box("#a87a2c", 2.24, .14, .24, 0, 1.36, 0);
      box("#3b6fd6", .32, .54, .04, 0, .27, .57);
      for (const s of [-1, 1]) {
        box("#ffe59a", .32, .28, .03, s * .58, .42, .57);
        for (let i = 0; i < 3; i++) ball(["#ff6fa8","#ffffff","#e4572e"][i], .07, s * .58 - .1 + i * .1, .24, .62, 0);
      }
      // Courses of straw, and two windows peeping out from under it.
      for (let i = 0; i < 4; i++) box(i % 2 ? "#b8842f" : "#dba94c", 2.24, .05, .1, 0, .82 + i * .145, .78 - i * .18, .68);
      for (const s of [-1, 1]) {
        box("#f7e3a8", .42, .34, .4, s * .5, 1.12, .48);
        box("#ffe59a", .26, .2, .03, s * .5, 1.12, .69);
        for (const k of [-1, 1]) box("#c9963c", .36, .08, .56, s * .5 + k * .14, 1.33, .46, 0, 0, -k * .6);
      }
      box("#a8584a", .24, .6, .24, .7, 1.4, -.2, 0, 0, .06);
      ball("#ffffff", .13, .74, 1.82, -.2);
      hoop("#e88fb0", .34, .1, 0, .36, .95, 12);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box("#ffffff", .06, .26, .04, s * (.5 + i * .16), .13, .95);
    }, .1);
    at(-20.55, 5.35, .7, () => {
      // Duck pond.
      disc("#8fd0c8", .62, .04, 0, .03, 0, .62, 18);
      for (const [x, z] of [[-.2,.1],[.15,-.15],[.25,.2]]) {
        ball("#ffffff", .1, x, .1, z, 0);
        ball("#ffffff", .06, x + .09, .2, z, 0);
        box("#ff8a3a", .06, .02, .03, x + .16, .2, z);
      }
    });
    nameBoard("meadow");
    sites.push([-18.7, 5.7, 1.2]);
    at(-20.85, -.75, 1.5, () => {
      // Summit Estate: terraces, turrets and a staircase.
      const wall = "#fbeecb", roof = "#7a4fc4";
      [["#5fae52",1.75,.34],["#efe0b8",1.5,.62],["#69b456",1.45,.68],["#efe0b8",1.2,.92]].forEach(([c, r, h]) => disc(c, r, h, 0, h / 2, 0, r - .06, 20));
      box(wall, 1.6, 1.05, .8, 0, 1.44, -.1);
      box(roof, 1.7, .1, .9, 0, 2, -.1);
      for (const s of [-1, 1]) {
        disc(wall, .32, 1.8, s * .88, 1.8, .05, .32, 14);
        disc(roof, .42, .85, s * .88, 3.1, .05, 0, 14);
        ball("#ffd447", .06, s * .88, 3.55, .05, 0);
        for (const y of [1.35, 1.95]) box("#ffe59a", .15, .26, .04, s * .88, y, .36);
        for (const y of [1.25, 1.7]) box("#ffe59a", .17, .26, .03, s * .38, y, .31);
        for (let i = 0; i < 3; i++) disc("#2f7d4a", .1, .36, s * (.45 + i * .28), .85, 1.15 - i * .25, 0, 8);
      }
      box(wall, .56, 2.3, .56, 0, 2.05, -.2);
      pyramid(roof, .5, 1, 0, 3.7, -.2);
      disc("#ffd447", .02, .4, 0, 4.3, -.2, .02, 5);
      box("#ffd447", .3, .16, .02, .17, 4.42, -.2);
      box("#6b3f24", .3, .5, .04, 0, 1.17, .32);
      for (let i = 0; i < 8; i++) box(i % 2 ? "#fffaf0" : "#e9dab4", .6, .12, .16, 0, .9 - i * .11, .85 + i * .13);
    }, 0, .82);
    // A limousine at the gates.
    at(-18.3, 1.45, .4, () => {
      box("#20242e", 1.15, .17, .34, 0, .17, 0);
      box("#20242e", .7, .15, .3, -.05, .32, 0);
      box("#ffe59a", .6, .08, .31, -.05, .33, 0);
      wheels(.08, .4, .16);
    }, .1);
    nameBoard("summit");
    sites.push([-20.6, 1.2, .8], [-19.6, 1.3, .6]);
    scatter(4, -22, -17.5, 1.5, 6.4, .28, tree("#5bb06a"));
    scatter(5, -13, -6, -6, 1, .33, tree("#4f9c4a"));
    scatter(4, 8.8, 12, -6, -1.6, .33, tree("#5bb06a"));
    scatter(22, -22, 22, -15, 15, .14, flower);
    // Fireflies.
    scatter(26, -21, 21, -10, 14, .1, () => ball("#ffe59a", .05, 0, .7 + rnd() * .7, 0, 0));
  });

  // By day the open ground fills up with woods in every green, a few autumn trees, and homes among them.
  if (day) district(() => {
    for (const [wall, roof] of [["#fff6e4","#c8412f"],["#f3e3c3","#3d5f9e"],["#ffffff","#4a5568"],["#ffe9c9","#8a4a2f"]]) {
      scatter(3, -21, 9, -7, 1.5, .62, house(wall, roof));
      scatter(3, -20, -5, 3, 14, .62, house(wall, roof));
      scatter(1, 9, 21, -9, -1, .62, house(wall, roof));
    }
    // Each place grows its own trees: blossom at college, autumn in Workshop Row, palms on the coast and so on.
    const woods = { college:["#f79fc4","#ffc4dc","#e86fa4"], career:["#d9902f","#c4562f","#e8b13a"], road1:["#2f8f7a","#3aa88c"], road2:["#57ad3f","#7cbf3a","#3f9440"],
      family:["#ff8fc0","#ffd447","#7fdcc0","#b795f2"], road4:[palm, palm, "#57ad3f"], risky:[cactus], road3:[pine] };
    let planted = 0;
    const local = leaf => (x, z) => {
      const near = layout.reduce((best, p, i) => Math.hypot(p.x - x, p.z - z) < best[0] ? [Math.hypot(p.x - x, p.z - z), i] : best, [3.6, -1])[1];
      const own = near < 0 ? null : woods[GamesBoardRoad.spaces[near].lane], pick = own ? own[planted++ % own.length] : leaf;
      (typeof pick === "string" ? tree(pick) : pick)();
    };
    for (const leaf of ["#3f9440","#57ad3f","#2f7f43","#7cbf3a","#4aa04a"]) {
      const many = leaf === "#4aa04a" ? .8 : 1;
      scatter(Math.round(12 * many), -21.4, 9, -5.6, 2, .28, local(leaf));
      scatter(Math.round(12 * many), -21, -4, 3, 14.4, .28, local(leaf));
      scatter(Math.round(8 * many), 1, 21.4, 9, 14.4, .28, local(leaf));
      scatter(Math.round(6 * many), 9, 21.4, -14, -2, .28, local(leaf));
    }
    scatter(16, -21, 9, -7.5, 2, .2, () => { bush(0, 0); bush(.24, .1, .16, "#57ad3f"); });
  });

  // Out at sea: islets, boats, a whale and a line of buoys, so the world does not stop at the beach.
  district(() => {
    const islet = (x, z, r, draw) => at(x, z, 0, () => {
      disc("#f0d9a0", r, .16, 0, .02, 0, r * .92, 16);
      disc("#6fbf5b", r * .74, .24, 0, .06, 0, r * .66, 14);
      draw();
    });
    islet(27.5, 7, 1.8, () => { at(0, 0, 0, pine, 0, 1.5); at(.7, .3, 0, pine, 1, 1.1); at(-.7, .3, 0, pine, 2, 1.2); });
    islet(-27.5, 9.5, 1.5, () => { at(0, 0, 0, house("#fffaf0", "#3b6fd6")); at(.8, .4, 0, palm); });
    islet(-9.5, -19, 1.4, () => { at(0, 0, 0, tree("#4f9c4a"), 0, 1.4); at(.6, .3, 0, tree("#5bb06a")); });
    islet(14, -19.4, 1.5, () => { ball("#8b8478", .7, 0, .3, 0); at(.6, .4, 0, tree("#4f9c4a")); });
    [[-25.5,1,"#ffffff",.4],[25.6,1.5,"#ffd447",-.5],[-3,-18.6,"#ff8fb8",.2],[25.8,12.5,"#ffffff",2.6],[6,-18.8,"#e4572e",2.9]].forEach(([x, z, sail, turn]) => at(x, z, 0, () => {
      box("#8a5a34", 1, .2, .4, 0, .1, 0);
      disc("#5a3a22", .03, 1.5, 0, .9, 0, .03, 6);
      gable(sail, .5, .03, .1, .75, 0, "z", 1.5);
      box("#dff5f7", 1.5, .02, .1, -.8, .01, .22, 0, .2);
      box("#dff5f7", 1.5, .02, .1, -.8, .01, -.22, 0, -.2);
    }, turn));
    at(-26, 15.2, 0, () => {
      // A whale, coming up for a look.
      ball("#4a78a8", .9, 0, .1, 0, 2);
      ball("#4a78a8", .6, -.9, .05, 0);
      for (const s of [-1, 1]) box("#4a78a8", .5, .1, .3, -1.6, .55, s * .22, 0, s * .5, .5);
      disc("#dff5f7", .05, .6, .2, 1.3, 0, .12, 8);
      for (const s of [-1, 1]) ball("#dff5f7", .14, .2 + s * .2, 1.65, 0);
    }, -.4);
    for (let i = 0; i < 9; i++) at(5 + i * 2.1, 17.4 + Math.sin(i) * .3, 0, () => ball(i % 2 ? "#ffffff" : "#e4572e", .16, 0, .06, 0, 0));
    [[-4.6,-1.6,"#ffffff",.5],[5.9,-3.4,"#ffd447",-.6],[5.2,-.6,"#ff8fb8",1.8],[-3.6,-3.9,"#e4572e",2.4]].forEach(([x, z, sail, turn]) => at(x, z, 0, () => {
      box("#8a5a34", .6, .13, .26, 0, .08, 0);
      disc("#5a3a22", .02, .9, 0, .55, 0, .02, 6);
      gable(sail, .3, .02, .06, .45, 0, "z", 1.5);
    }, turn));
    // Three islands that never came down to earth, each with a waterfall into the clouds.
    const floating = (x, y, z, r, draw) => at(x, z, 0, () => {
      disc("#6fbf5b", r, .22, 0, 0, 0, r * .94, 14);
      disc("#8a6a4c", r * .97, .5, 0, -.35, 0, r * .99, 9);
      disc("#75583f", .12, r * 1.5, 0, -.6 - r * .75, 0, r * .86, 7);
      for (const s of [-1, 1]) disc("#75583f", .05, r * .7, s * r * .5, -.6 - r * .3, .2, r * .3, 6);
      box("#9fe0f2", .34, r * 1.5, .08, r * .45, -r * .72, r * .86);
      box("#ffffff", .1, r * 1.4, .1, r * .45, -r * .7, r * .87);
      disc("#69c7ff", r * .26, .04, r * .42, .12, r * .55, r * .26, 12);
      cloud(r * .5, -r * 1.55, r * .9, .7);
      cloud(-r * .9, -r * .6, r * .3, .6);
      draw();
    }, 0, 1, y);
    floating(-26.6, 5, -3.6, 1.9, () => {
      box("#fbeecb", .9, .9, .6, -.3, .5, -.3);
      for (const s of [-1, 1]) {
        disc("#fbeecb", .22, 1.3, -.3 + s * .5, .7, -.3, .22, 12);
        disc("#ff8fb8", .3, .7, -.3 + s * .5, 1.7, -.3, 0, 12);
      }
      box("#ffe59a", .2, .3, .03, -.3, .5, .02);
      at(.9, -.6, 0, tree("#e88fb0"));
    });
    floating(26.2, 5.2, -4.4, 1.7, () => { at(-.5, -.3, 0, house("#fff6e4", "#8a4fd0", 2)); at(.7, -.5, 0, tree("#ffd45c"), 0, 1.3); at(-1.1, .5, 0, tree("#5bb06a")); });
    floating(-17.5, 3.6, -19.6, 1.4, () => { at(0, -.2, 0, tree("#e88fb0"), 0, 1.7); at(-.7, .3, 0, flower); });
    cloud(-24.5, 4.2, -13.5, 1.5);
    cloud(24.8, 4, -15.5, 1.7);
    cloud(-30, 4, 2.5, 1.3);
  });

  // Every board's lettering, on one sheet.
  kit.later(() => {
    const COLS = 4, ROWS = Math.ceil(wording.length / COLS), W = 512, H = 128;
    const sheet = kit.print(COLS * W, ROWS * H, function* (ctx) {
      for (const [i, key] of wording.entries()) {
        const [icon, text, color] = key.split("|");
        ctx.save();
        ctx.translate(i % COLS * W, Math.floor(i / COLS) * H);
        roadBoard(ctx, icon, text, color, W, H);
        ctx.restore();
        yield;
      }
    }, { tv:.6 });
    for (const { shape, cell } of lettering) {
      const uv = shape.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (cell % COLS + .004 + uv.getX(k) * .992) / COLS, 1 - (Math.floor(cell / COLS) + .985 - uv.getY(k) * .97) / ROWS);
    }
    kit.mesh(scene, kit.join(lettering, { uv:true }), sheet, 0, 0, 0).castShadow = false;
  });

  // Moving parts.
  const spinner = (x, y, z, draw) => {
    parts = [];
    glows = [];
    draw();
    const holder = kit.group(scene, x, y, z);
    kit.bake(holder, parts.concat(glows));
    return holder;
  };
  const sails = spinner(20.4, 3 + base(20.4, -13.5, 1.2), -12.65, () => {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      box("#7a4a2c", .1, 1.8, .05, -Math.sin(a) * .9, Math.cos(a) * .9, 0, 0, 0, a);
      box("#fff6dc", .42, 1.4, .03, -Math.sin(a) * 1.05 + Math.cos(a) * .2, Math.cos(a) * 1.05 + Math.sin(a) * .2, 0, 0, 0, a);
      for (const k of [.55, 1, 1.45]) box("#7a4a2c", .42, .04, .05, -Math.sin(a) * k + Math.cos(a) * .2, Math.cos(a) * k + Math.sin(a) * .2, 0, 0, 0, a);
    }
    ball("#c23b2e", .17, 0, 0, .06, 0);
  });
  const bigWheel = spinner(7.4, 2.11 + base(7.4, 10.3), 10.3, () => {
    const n = 12, r = 1.75;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      for (const z of [-.24, .24]) {
        box("#ffffff", .1, 2 * r * Math.sin(Math.PI / n) + .05, .08, Math.cos(a) * r * .966, Math.sin(a) * r * .966, z, 0, 0, a);
        box("#ff6fa8", r, .05, .05, Math.cos(a) * r / 2, Math.sin(a) * r / 2, z, 0, 0, a);
        ball("#ffe59a", .07, Math.cos(a) * r, Math.sin(a) * r, z * 1.3, 0);
      }
      box(["#e4572e","#ffd447","#3b6fd6","#4cb86a","#ff6fa8","#8a4fd0"][i % 6], .38, .32, .38, Math.cos(a + .26) * r, Math.sin(a + .26) * r, 0);
    }
    disc("#ffd447", .24, .7, 0, 0, 0, .24, 14, Math.PI / 2);
  });
  bigWheel.scale.setScalar(.88);
  const carousel = spinner(11.4, base(11.4, 14.2, .9), 14.2, () => {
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
  const cog = spinner(-13.2, 2.35 + base(-14.6, -14.5, 1.1), -13.95, () => {
    disc("#ffd447", .62, .16, 0, 0, 0, .62, 20, Math.PI / 2);
    disc("#6d3f24", .3, .2, 0, 0, 0, .3, 16, Math.PI / 2);
    for (let i = 0; i < 10; i++) box("#ffd447", .22, .2, .16, Math.cos(i * .628) * .68, Math.sin(i * .628) * .68, 0, 0, 0, i * .628);
  });
  const gondola = spinner(0, 0, 0, () => {
    box("#1b2230", .03, .24, .03, 0, -.12, 0);
    box("#ffd447", .5, .36, .36, 0, -.42, 0);
    box("#8fd0f5", .52, .16, .38, 0, -.38, 0);
  });
  const liner = spinner(-8, 0, 18.3, () => {
    box("#1b3a5c", 3.4, .34, .9, 0, .16, 0);
    box("#ffffff", 3.5, .24, .94, 0, .44, 0);
    box("#ffffff", 2.4, .34, .74, -.1, .72, 0);
    box("#ffe59a", 2.42, .1, .76, -.1, .72, 0);
    box("#ffffff", 1.7, .28, .6, -.1, 1.02, 0);
    box("#8fd0f5", 1.72, .1, .62, -.1, 1.02, 0);
    for (const x of [-.55, -.05, .45]) {
      disc("#e4572e", .16, .5, x, 1.4, 0, .15, 12);
      disc("#20242e", .165, .12, x, 1.62, 0, .16, 12);
    }
    box("#dff5f7", 2.4, .02, .14, -2.6, .02, .4, 0, .16);
    box("#dff5f7", 2.4, .02, .14, -2.6, .02, -.4, 0, -.16);
  });
  const pennant = spinner(-15.7, 4.5 + base(-15.7, -8.4), -8.85, () => {
    disc("#ffd447", .025, .8, 0, .1, 0, .025, 6);
    box("#8a1f35", .66, .3, .03, .34, .32, 0);
    box("#ffd447", .12, .3, .035, .34, .32, 0);
  });
  // The lamp of the lighthouse sweeps the coast.
  const beam = kit.group(scene, -5.4, 4 + base(-5.4, 10.1, 1.5), 10.1);
  const ray = new T.CylinderGeometry(.1, .85, 5, 12, 1, true);
  ray.rotateZ(Math.PI / 2);
  ray.translate(2.7, 0, 0);
  kit.mesh(beam, ray, new T.MeshStandardMaterial({ color:"#ffe9a8", emissive:"#ffd58a", emissiveIntensity:1, transparent:true, opacity:.2, depthWrite:false }), 0, 0, 0).castShadow = false;
  function run(ms) {
    sails.rotation.z = -ms * .0011;
    bigWheel.rotation.z = ms * .0004;
    carousel.rotation.y = ms * .0007;
    cog.rotation.z = ms * .0009;
    beam.rotation.y = .5 + ms * .0008;
    pennant.rotation.y = .15 + Math.sin(ms * .004) * .25;
    liner.position.x = -8 + Math.sin(ms * .00012) * 6;
    const t = .5 - .5 * Math.cos(ms * .0006 + 1.2), [low, high] = cable;
    gondola.position.set(...low.map((v, i) => v + (high[i] - v) * t));
  }
  run(0);
  return { run, sites, lean };
}
