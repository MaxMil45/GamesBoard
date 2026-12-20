function createFleet(shipLengths = [4, 3, 2], size = 49) {
  const width = Math.sqrt(size);
  if (
    size < 1 ||
    !Number.isInteger(width) ||
    shipLengths.some((length) => !Number.isInteger(length) || length < 1)
  )
    throw new RangeError("Invalid fleet configuration");
  return {
    size,
    width,
    lengths: [...shipLengths],
    ships: [],
    shots: [],
    abilities: { sonar: 1 },
  };
}

function placeShip(fleet, start, length, horizontal, occupied = new Set()) {
  if (
    !Number.isInteger(start) ||
    start < 0 ||
    start >= fleet.size ||
    !Number.isInteger(length) ||
    length < 1
  )
    throw new RangeError("Invalid ship placement");
  const step = horizontal ? 1 : fleet.width;
  const cells = Array.from({ length }, (_, index) => start + index * step);
  if (
    cells.some((cell) => cell >= fleet.size || occupied.has(cell)) ||
    (horizontal &&
      cells.some(
        (cell) =>
          Math.floor(cell / fleet.width) !==
          Math.floor(start / fleet.width),
      ))
  )
    throw new RangeError("Invalid ship placement");
  return cells;
}

function placeFleet(fleet, shipLengths = fleet.lengths, random = Math.random) {
  if (fleet.ships.length) return fleet;
  const occupied = new Set();
  for (const length of shipLengths) {
    const candidates = [];
    for (let start = 0; start < fleet.size; start++) {
      for (const horizontal of [true, false]) {
        try {
          candidates.push(
            placeShip(fleet, start, length, horizontal, occupied),
          );
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
        }
      }
    }
    if (!candidates.length) throw new RangeError("Fleet cannot fit on map");
    const cells = candidates[Math.floor(random() * candidates.length)];
    for (const cell of cells) {
      occupied.add(cell);
      fleet.ships.push(cell);
    }
  }
  return fleet;
}

function useSonar(fleet, row) {
  if (!Number.isInteger(row) || row < 0 || row >= fleet.width)
    throw new RangeError("Invalid sonar row");
  if (fleet.abilities.sonar < 1)
    throw new RangeError("Sonar ability already used");
  fleet.abilities.sonar--;
  return fleet.ships.filter(
    (cell) => Math.floor(cell / fleet.width) === row,
  ).length;
}

globalThis.GamesBoardSonar = {
  createFleet,
  placeShip,
  placeFleet,
  useSonar,
};
