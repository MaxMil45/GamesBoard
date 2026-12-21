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
