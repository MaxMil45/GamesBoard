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
GamesBoardTable.squareLoop = function (count) {
  const n = count / 4;
  if (!Number.isInteger(n) || n < 2) throw new RangeError("Invalid loop");
  const depth = 1.48, stride = (10.8 - 2 * depth) / (n - 1);
  const coord = i => i === 0 ? -4.66 : i === n ? 4.66 : (i - n / 2) * stride;
  const span = i => (i === 0 || i === n ? depth : stride) - .025;
  return Array.from({length:count}, (_, i) => {
    const side = Math.floor(i/n), k = i % n;
    const [col,row] = [[k,0],[n,k],[n-k,n],[0,n-k]][side];
    return { x:coord(col), z:coord(row), w:span(col), d:span(row), side, col, row };
  });
};
