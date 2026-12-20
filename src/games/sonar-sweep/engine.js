export function createFleet(shipLengths = [4, 3, 2], size = 49) {
  if (shipLengths.some((length) => length < 1)) throw new RangeError("Invalid ship");
  return { size, ships: [], shots: [], abilities: { sonar: 1 } };
}

export function placeShip(fleet, start, length, horizontal, occupied = new Set()) {
  if (!Number.isInteger(start) || start < 0 || start >= fleet.size)
    throw new RangeError("Invalid starting cell");
  const step = horizontal ? 1 : 7;
  const cells = Array.from({ length }, (_, index) => start + index * step);
  if (cells.some((cell) => cell < 0 || cell >= fleet.size || occupied.has(cell)) ||
      (horizontal && cells.some((cell) => Math.floor(cell / 7) !== Math.floor(start / 7))))
    throw new RangeError("Invalid ship placement");
  return cells;
}
