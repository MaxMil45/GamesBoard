// Clockwise, with the corners kept clear. Extra spaces go on opposite edges.
function squarePerimeter(count) {
  if (!Number.isInteger(count) || count < 4) throw new RangeError("Invalid perimeter");
  const points = [];
  for (const side of [0, 1, 2, 3]) {
    const n = Math.floor(count / 4) + Number([0, 2, 1, 3][side] < count % 4);
    for (let i = 0; i < n; ++i) {
      const offset = (i - (n - 1) / 2) * Math.min(3.35, (side % 2 ? 6.36 : 7.38) / n);
      const [x, z] = [[offset, -4.22], [4.22, offset], [-offset, 4.22], [-4.22, -offset]][side];
      points.push({ x, z, side });
    }
  }
  return points;
}

globalThis.GamesBoardTable = { squarePerimeter };

// Clockwise from the north-west corner. The same grid coordinates drive the flat view.
// `size` is the board's width and `depth` how far each space reaches in from the edge.
GamesBoardTable.squareLoop = function (count, size = 10.8, depth = 1.48) {
  const n = count / 4;
  if (!Number.isInteger(n) || n < 2) throw new RangeError("Invalid loop");
  const stride = (size - 2 * depth) / (n - 1), corner = size / 2 - depth / 2;
  const coord = i => i === 0 ? -corner : i === n ? corner : (i - n / 2) * stride;
  const span = i => (i === 0 || i === n ? depth : stride) - .025;
  return Array.from({length:count}, (_, i) => {
    const side = Math.floor(i/n), k = i % n;
    const [col,row] = [[k,0],[n,k],[n-k,n],[0,n-k]][side];
    return { x:coord(col), z:coord(row), w:span(col), d:span(row), side, col, row };
  });
};

// Wheel layout: central hub (0), clockwise outer ring (1..sectors*(between+1)),
// then spokes radiating outward from hub to each headquarters.
GamesBoardTable.wheelLayout = function (sectors = 6, between = 5, spokeLen = 4) {
  if (!Number.isInteger(sectors) || sectors < 3 || !Number.isInteger(between) || between < 1 ||
      !Number.isInteger(spokeLen) || spokeLen < 1) throw new RangeError("Invalid wheel");
  const ringCount = sectors * (between + 1);
  const ringR = 4.34, innerR = 1.45, outerR = 3.4;
  const spokeStep = spokeLen > 1 ? (outerR - innerR) / (spokeLen - 1) : 0;
  const points = [{ x:0, z:0, r:0, angle:0, rotY:0, w:1.88, d:1.88, kind:"hub", sector:-1, step:0 }];
  for (let k = 0; k < ringCount; k++) {
    const angle = -Math.PI / 2 + (k / ringCount) * Math.PI * 2;
    const hq = k % (between + 1) === 0;
    points.push({
      x: ringR * Math.cos(angle),
      z: ringR * Math.sin(angle),
      r: ringR,
      angle,
      rotY: -angle - Math.PI / 2,
      w: hq ? .72 : .61,
      d: hq ? .9 : .8,
      kind: hq ? "hq" : "ring",
      sector: Math.floor(k / (between + 1)),
      step: k % (between + 1),
    });
  }
  for (let s = 0; s < sectors; s++) {
    const angle = -Math.PI / 2 + (s / sectors) * Math.PI * 2;
    for (let step = 0; step < spokeLen; step++) {
      const r = spokeLen === 1 ? (innerR + outerR) / 2 : innerR + step * spokeStep;
      points.push({
        x: r * Math.cos(angle),
        z: r * Math.sin(angle),
        r,
        angle,
        rotY: -angle - Math.PI / 2,
        w: .64,
        d: .56,
        kind: "spoke",
        sector: s,
        step: step + 1,
      });
    }
  }
  return points;
};

// Rectangular grid layout for tabletop card games (row-major, centered on origin with optional Z shift).
GamesBoardTable.cardGrid = function (rows = 5, cols = 5, width = 10.9, depth = 7.1, gapX = 0.22, gapZ = 0.2, offsetZ = 0.48) {
  if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(cols) || cols < 1) {
    throw new RangeError("Invalid card grid");
  }
  const w = (width - gapX * (cols - 1)) / cols;
  const d = (depth - gapZ * (rows - 1)) / rows;
  const startX = -width / 2 + w / 2;
  const startZ = -depth / 2 + d / 2 + offsetZ;
  const points = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      points.push({
        index: row * cols + col,
        row,
        col,
        x: startX + col * (w + gapX),
        z: startZ + row * (d + gapZ),
        w,
        d,
      });
    }
  }
  return points;
};
