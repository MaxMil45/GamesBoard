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

const SHIP_NAMES = ["Carrier", "Cruiser", "Patrol"];

function shipRoster(fleet, shots = []) {
  const shotSet = new Set(shots);
  let offset = 0;
  return fleet.lengths.map((length, index) => {
    const cells = fleet.ships.slice(offset, offset + length);
    offset += length;
    const hits = cells.filter((cell) => shotSet.has(cell)).length;
    return {
      index,
      name: SHIP_NAMES[index] || "Ship " + (index + 1),
      length,
      cells,
      hits,
      remaining: length - hits,
      sunk: hits === length,
    };
  });
}

function evaluateShot(fleet, shots, cell) {
  const roster = shipRoster(fleet, shots.includes(cell) ? shots : [...shots, cell]);
  const ship = roster.find((entry) => entry.cells.includes(cell));
  if (!ship) {
    return {
      cell,
      hit: false,
      sunk: false,
      shipName: null,
      shipIndex: -1,
      shipLength: 0,
      shipCells: [],
    };
  }
  return {
    cell,
    hit: true,
    sunk: ship.sunk,
    shipName: ship.name,
    shipIndex: ship.index,
    shipLength: ship.length,
    shipCells: ship.cells,
  };
}

function rowRecon(fleet, row, shots = []) {
  if (!Number.isInteger(row) || row < 0 || row >= fleet.width)
    throw new RangeError("Invalid sonar row");
  const shotSet = new Set(shots);
  const split = Math.floor(fleet.width / 2);
  const cells = fleet.ships.filter(
    (cell) => Math.floor(cell / fleet.width) === row,
  );
  const unhit = cells.filter((cell) => !shotSet.has(cell));
  const west = unhit.filter((cell) => cell % fleet.width < split).length;
  const east = unhit.length - west;
  return {
    row,
    total: cells.length,
    found: cells.length - unhit.length,
    remaining: unhit.length,
    west,
    east,
    clear: unhit.length === 0,
  };
}

function tacticalRecon(fleet, shots = []) {
  const shotSet = new Set(shots);
  const roster = shipRoster(fleet, shots);
  const sunkSet = new Set(roster.filter((s) => s.sunk).flatMap((s) => s.cells));
  const unhit = fleet.ships.filter((cell) => !shotSet.has(cell));
  const activeHits = shots.filter(
    (cell) => fleet.ships.includes(cell) && !sunkSet.has(cell),
  );
  let bearing = null;
  if (activeHits.length >= 2) {
    const sameRow = activeHits.every(
      (c) => Math.floor(c / fleet.width) === Math.floor(activeHits[0] / fleet.width),
    );
    const sameCol = activeHits.every(
      (c) => c % fleet.width === activeHits[0] % fleet.width,
    );
    if (sameRow) bearing = "Horizontal";
    else if (sameCol) bearing = "Vertical";
  }
  const last = shots.length ? shots[shots.length - 1] : undefined;
  const lastShot = last === undefined ? null : evaluateShot(fleet, shots, last);
  let nearestDistance = null;
  if (last !== undefined && unhit.length) {
    const lr = Math.floor(last / fleet.width);
    const lc = last % fleet.width;
    nearestDistance = Math.min(
      ...unhit.map(
        (c) => Math.abs(Math.floor(c / fleet.width) - lr) + Math.abs((c % fleet.width) - lc),
      ),
    );
  }
  return {
    roster,
    sunkCount: roster.filter((s) => s.sunk).length,
    sunkCells: [...sunkSet],
    activeHits,
    bearing,
    lastShot,
    nearestDistance,
  };
}

globalThis.GamesBoardSonar = {
  createFleet,
  placeShip,
  placeFleet,
  useSonar,
  shipRoster,
  evaluateShot,
  rowRecon,
  tacticalRecon,
};
