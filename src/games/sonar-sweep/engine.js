// Pure rules for Battlefleet: the classic two-player naval battle. No DOM, no randomness of its own.
// Every function that needs chance takes a `random()` that returns [0, 1).
//
// State (plain JSON, saved as-is):
//   mode      "ai" (side 1 is the computer) or "teams"
//   level     computer skill 0 easy, 1 normal, 2 hard
//   salvo     true: each turn fires as many shots as you have ships afloat
//   phase     "place" | "battle" | "over"
//   placing   side placing ships on the shared screen (teams take turns there)
//   ready     optional [bool, bool]: sides that have finished placing. On phones both place at once,
//             so placement actions may name their `side`; without one they mean `placing`
//   current   side firing now, starter the side that fired first, left shots still to fire this turn
//   sides     [{ships:[null | {cells:[...]}]}, ...] in the fleet order of BattlefleetData.ships
//   history   [[side, cell], ...] every shot in order; shots are never stored twice
//   bombs     optional true: special bombs are on
//   used      with bombs: [[side, kind, cell, at, count], ...] where `at` is the history length before
//             the bomb and `count` how many shots it added (for sonar 0; its answer is worked out again)
//   winner    -1 until the battle is over
// Cells are row * 10 + column. Rows are letters A-J down the grid, columns are numbers 1-10 across.
globalThis.GamesBoardFleet = (() => {
  const D = globalThis.BattlefleetData;
  const SIZE = D.size;
  const CELLS = D.cells;
  const SHIPS = D.ships;
  const other = side => 1 - side;
  const clone = value => JSON.parse(JSON.stringify(value));
  const isCell = value => Number.isInteger(value) && value >= 0 && value < CELLS;
  const row = cell => Math.floor(cell / SIZE);
  const col = cell => cell % SIZE;
  const inside = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  const label = cell => D.letters[row(cell)] + (col(cell) + 1);
  const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

  // "b7" -> 16, anything else -> -1
  function parse(text) {
    const match = /^([A-Za-z])\s*(\d{1,2})$/.exec(String(text).trim());
    if (!match) return -1;
    const r = D.letters.indexOf(match[1].toUpperCase());
    const c = Number(match[2]) - 1;
    return r >= 0 && inside(r, c) ? r * SIZE + c : -1;
  }

  // ---- Placement ---------------------------------------------------------------------------

  // Cells a ship of `length` would cover when its first (top or left) cell is `cell`, or null off the grid.
  function footprint(cell, length, horizontal) {
    if (!isCell(cell) || !Number.isInteger(length) || length < 1) return null;
    if (horizontal ? col(cell) + length > SIZE : row(cell) + length > SIZE) return null;
    return Array.from({ length }, (_, k) => cell + k * (horizontal ? 1 : SIZE));
  }

  function occupancy(ships, skip = -1) {
    const grid = new Array(CELLS).fill(-1);
    ships.forEach((ship, k) => {
      if (ship && k !== skip) for (const cell of ship.cells) grid[cell] = k;
    });
    return grid;
  }

  // Ships may touch each other but never overlap. Re-placing a ship ignores its own old position.
  function canPlace(ships, k, cell, horizontal) {
    if (!Number.isInteger(k) || k < 0 || k >= SHIPS.length) return { ok: false, reason: "Unknown ship" };
    if (typeof horizontal !== "boolean") return { ok: false, reason: "Choose across or down" };
    const cells = footprint(cell, SHIPS[k].length, horizontal);
    if (!cells) return { ok: false, reason: "The " + SHIPS[k].name + " would hang off the grid" };
    const taken = occupancy(ships, k);
    const clash = cells.find(c => taken[c] >= 0);
    if (clash !== undefined) return { ok: false, reason: "That overlaps the " + SHIPS[taken[clash]].name };
    return { ok: true, cells };
  }

  const emptyFleet = () => SHIPS.map(() => null);
  const fleetComplete = ships => ships.length === SHIPS.length && ships.every(Boolean);

  function randomFleet(random = Math.random) {
    const ships = emptyFleet();
    SHIPS.forEach((_, k) => {
      const options = [];
      for (const horizontal of [true, false]) {
        for (let cell = 0; cell < CELLS; cell++) {
          const check = canPlace(ships, k, cell, horizontal);
          if (check.ok) options.push(check.cells);
        }
      }
      ships[k] = { cells: pick(options, random) };
    });
    return ships;
  }

  // Shape check used by saves: right lengths, straight lines, on the grid, no overlaps.
  function fleetOk(ships, complete) {
    if (!Array.isArray(ships) || ships.length !== SHIPS.length) return false;
    const seen = new Set();
    for (let k = 0; k < SHIPS.length; k++) {
      const ship = ships[k];
      if (ship === null) {
        if (complete) return false;
        continue;
      }
      if (!ship || !Array.isArray(ship.cells) || ship.cells.length !== SHIPS[k].length) return false;
      if (!ship.cells.every(isCell)) return false;
      const horizontal = ship.cells[1] - ship.cells[0] === 1;
      const expected = footprint(ship.cells[0], SHIPS[k].length, horizontal);
      if (!expected || expected.some((c, i) => c !== ship.cells[i])) return false;
      for (const cell of ship.cells) {
        if (seen.has(cell)) return false;
        seen.add(cell);
      }
    }
    return true;
  }

  // ---- Shots and results -------------------------------------------------------------------

  const shotsOf = (state, side) => state.history.filter(entry => entry[0] === side).map(entry => entry[1]);

  // What a shot by `shooter` at `cell` does to the other side's fleet. `fired` are the shooter's earlier shots.
  function resolve(state, shooter, cell, fired = shotsOf(state, shooter)) {
    const ships = state.sides[other(shooter)].ships;
    const k = ships.findIndex(ship => ship && ship.cells.includes(cell));
    if (k < 0) return { result: "miss", ship: -1, name: "", cells: [] };
    const set = new Set(fired);
    set.add(cell);
    const sunk = ships[k].cells.every(c => set.has(c));
    return {
      result: sunk ? "sunk" : "hit",
      ship: k,
      name: SHIPS[k].name,
      cells: sunk ? ships[k].cells.slice() : [],
    };
  }

  // ---- Special bombs -----------------------------------------------------------------------

  const BOMBS = D.bombs.map(bomb => bomb.id);
  const around = (cell, spots) => spots.map(([r, c]) => [row(cell) + r, col(cell) + c])
    .filter(([r, c]) => inside(r, c)).map(([r, c]) => r * SIZE + c);
  const PLUS = [[0, 0], [-1, 0], [0, -1], [0, 1], [1, 0]];
  const NINE = [-1, 0, 1].flatMap(r => [-1, 0, 1].map(c => [r, c]));
  // Every square a bomb aimed at `cell` might touch. A torpedo stops at the first ship it meets.
  const bombArea = (kind, cell) => kind === "blast" ? around(cell, PLUS) : kind === "sonar" ? around(cell, NINE) :
    kind === "torpedo" ? Array.from({ length: SIZE }, (_, c) => row(cell) * SIZE + c) : [cell];
  const bombsLeft = (state, side) => state.bombs ? BOMBS.filter(kind => !state.used.some(u => u[0] === side && u[1] === kind)) : [];
  // Turns and shots so far. Phones send it back so that a late tap cannot count twice.
  const moves = state => state.history.length + (state.used ? state.used.length : 0);

  function sonar(state, side, cell) {
    const enemy = occupancy(state.sides[other(side)].ships);
    return bombArea("sonar", cell).filter(c => enemy[c] >= 0).length;
  }
  const scans = (state, side) => (state.used || []).filter(u => u[0] === side && u[1] === "sonar")
    .map(u => ({ cell: u[2], found: sonar(state, side, u[2]) }));

  // The bomb that made the latest news, or null if that was an ordinary shot.
  function lastBomb(state) {
    const u = state.used?.[state.used.length - 1];
    if (!u || u[3] + u[4] !== state.history.length) return null;
    const [side, kind, cell, at, count] = u;
    if (kind === "sonar") return { side, kind, cell, found: sonar(state, side, cell), cells: bombArea(kind, cell), hits: 0, sunk: [] };
    const cells = state.history.slice(at, at + count).map(entry => entry[1]);
    const before = state.history.slice(0, at).filter(entry => entry[0] === side).map(entry => entry[1]);
    const results = cells.map(c => { const r = resolve(state, side, c, before); before.push(c); return r; });
    return { side, kind, cell, cells, hits: results.filter(r => r.result !== "miss").length,
      struck: [...new Set(results.filter(r => r.result !== "miss").map(r => r.name))],
      sunk: results.filter(r => r.result === "sunk").map(r => r.name) };
  }

  // Per ship: how many times it has been hit and whether it has sunk (by shots from the other side).
  function fleetStatus(state, side) {
    const incoming = new Set(shotsOf(state, other(side)));
    return SHIPS.map((def, index) => {
      const ship = state.sides[side].ships[index];
      const hits = ship ? ship.cells.filter(c => incoming.has(c)).length : 0;
      return {
        index,
        id: def.id,
        name: def.name,
        length: def.length,
        placed: Boolean(ship),
        cells: ship ? ship.cells.slice() : [],
        hits,
        sunk: Boolean(ship) && hits === def.length,
      };
    });
  }

  const afloat = (state, side) => fleetStatus(state, side).filter(s => s.placed && !s.sunk).length;
  const defeated = (state, side) => {
    const fleet = fleetStatus(state, side);
    return fleet.every(s => s.placed) && fleet.every(s => s.sunk);
  };

  // Shots to fire this turn: one, or in the salvo variant one per ship still afloat.
  function volleySize(state, side) {
    if (!state.salvo) return 1;
    return Math.max(1, Math.min(afloat(state, side), CELLS - shotsOf(state, side).length));
  }

  // The shooter's tracking grid: 0 unknown, 1 miss, 2 hit on a ship still afloat, 3 part of a sunk ship.
  function targetView(state, shooter) {
    const view = new Array(CELLS).fill(0);
    const fired = shotsOf(state, shooter);
    const status = fleetStatus(state, other(shooter));
    const sunkCells = new Set(status.filter(s => s.sunk).flatMap(s => s.cells));
    const shipCells = new Set(status.flatMap(s => s.cells));
    for (const cell of fired) view[cell] = sunkCells.has(cell) ? 3 : shipCells.has(cell) ? 2 : 1;
    return view;
  }

  // Ten strings for a phone: . water, S ship, H hit, M enemy miss, K sunk ship.
  function fleetRows(state, side) {
    const incoming = new Set(shotsOf(state, other(side)));
    const status = fleetStatus(state, side);
    const grid = new Array(CELLS).fill(".");
    for (const ship of status) {
      for (const cell of ship.cells) grid[cell] = ship.sunk ? "K" : incoming.has(cell) ? "H" : "S";
    }
    for (const cell of incoming) if (grid[cell] === ".") grid[cell] = "M";
    return Array.from({ length: SIZE }, (_, r) => grid.slice(r * SIZE, r * SIZE + SIZE).join(""));
  }

  function counts(state, side) {
    const view = targetView(state, side);
    const shots = shotsOf(state, side).length;
    const hits = view.filter(v => v >= 2).length;
    return { shots, hits, misses: shots - hits };
  }

  function resultText(event) {
    if (!event || event.type !== "shot") return "";
    if (event.result === "sunk") return label(event.cell) + " · Sunk the " + event.name + "!";
    return label(event.cell) + " · " + (event.result === "hit" ? "Hit!" : "Miss");
  }

  const OPENING = 3; // shots in the opening salvo of a fair start

  // ---- Game flow ---------------------------------------------------------------------------

  function create(options = {}) {
    const random = options.random || Math.random;
    const mode = options.mode === "teams" ? "teams" : "ai";
    const level = [0, 1, 2].includes(options.level) ? options.level : 1;
    return {
      mode,
      level,
      salvo: Boolean(options.salvo),
      // fair: the first salvo of the battle is a short one, because firing first is worth so much.
      ...(options.salvo && options.fair ? { fair: true } : {}),
      phase: "place",
      placing: 0,
      current: 0,
      starter: options.starter === 0 || options.starter === 1 ? options.starter : random() < 0.5 ? 0 : 1,
      left: 0,
      sides: [{ ships: emptyFleet() }, { ships: mode === "ai" ? randomFleet(random) : emptyFleet() }],
      history: [],
      ...(options.bombs ? { bombs: true, used: [] } : {}),
      winner: -1,
    };
  }

  // Returns {state, events}. A rejected action returns the same state and one {type:"invalid"} event.
  function apply(state, action) {
    const reject = reason => ({ state, events: [{ type: "invalid", reason }] });
    if (!action || typeof action !== "object") return reject("Unknown action");
    const g = clone(state);
    const events = [];

    if (action.type === "place" || action.type === "unplace" || action.type === "shuffle" ||
        action.type === "clear" || action.type === "ready") {
      if (g.phase !== "place") return reject("Ships can only be placed before the battle");
      const side = action.side ?? g.placing;
      if (side !== 0 && side !== 1 || g.mode === "ai" && side) return reject("That is not a side in this game");
      const ready = g.ready || [g.placing === 1, false];
      if (ready[side]) return reject("That fleet is already in position");
      const ships = g.sides[side].ships;
      if (action.type === "place") {
        const check = canPlace(ships, action.ship, action.cell, action.horizontal);
        if (!check.ok) return reject(check.reason);
        ships[action.ship] = { cells: check.cells };
        events.push({ type: "placed", side, ship: action.ship });
      } else if (action.type === "unplace") {
        if (!Number.isInteger(action.ship) || !ships[action.ship]) return reject("That ship is not on the grid");
        ships[action.ship] = null;
      } else if (action.type === "shuffle") {
        const fleet = action.fleet;
        if (!fleetOk(fleet, true)) return reject("That is not a legal fleet");
        g.sides[side].ships = clone(fleet);
        events.push({ type: "shuffled", side });
      } else if (action.type === "clear") {
        g.sides[side].ships = emptyFleet();
      } else {
        if (!fleetComplete(ships)) return reject("Place all " + SHIPS.length + " ships first");
        ready[side] = true;
        g.ready = ready;
        if (g.mode === "teams" && !ready[other(side)]) {
          g.placing = other(side);
          events.push({ type: "handoff", side: g.placing });
        } else {
          g.phase = "battle";
          g.current = g.starter;
          g.left = g.fair ? Math.min(OPENING, volleySize(g, g.current)) : volleySize(g, g.current);
          events.push({ type: "start", side: g.current, shots: g.left });
        }
      }
      return { state: g, events };
    }

    if (action.type === "fire") {
      if (g.phase !== "battle") return reject("The battle is not under way");
      if (!isCell(action.cell)) return reject("That is not a square on the grid");
      const side = g.current;
      const fired = shotsOf(g, side);
      const kind = action.bomb;
      let targets = [action.cell];
      if (kind) {
        if (!bombsLeft(g, side).includes(kind)) return reject("That bomb is not available");
        const area = bombArea(kind, action.cell);
        targets = kind === "sonar" ? [] : area.filter(cell => !fired.includes(cell));
        if (kind !== "sonar" && !targets.length) return reject("Everything there has already been fired at");
        if (kind === "sonar" && area.every(cell => fired.includes(cell))) return reject("Everything there has already been fired at");
        if (kind === "torpedo") {
          const enemy = occupancy(g.sides[other(side)].ships);
          const stop = targets.findIndex(cell => enemy[cell] >= 0);
          if (stop >= 0) targets = targets.slice(0, stop + 1);
        }
        g.used.push([side, kind, action.cell, g.history.length, targets.length]);
        events.push({ type: "bomb", side, kind, cell: action.cell, found: kind === "sonar" ? sonar(g, side, action.cell) : 0 });
      } else if (fired.includes(action.cell)) return reject(label(action.cell) + " has already been fired at");
      let sank = false;
      for (const cell of targets) {
        const res = resolve(g, side, cell, shotsOf(g, side));
        g.history.push([side, cell]);
        events.push({ type: "shot", side, cell, result: res.result, ship: res.ship, name: res.name, cells: res.cells });
        sank ||= res.result === "sunk";
      }
      g.left = Math.min(g.left, CELLS - shotsOf(g, side).length + 1);
      if (sank && defeated(g, other(side))) {
        g.phase = "over";
        g.winner = side;
        g.left = 0;
        events.push({ type: "win", side });
      } else if (--g.left <= 0) {
        g.current = other(side);
        g.left = volleySize(g, g.current);
        events.push({ type: "turn", side: g.current, shots: g.left });
      }
      return { state: g, events };
    }
    return reject("Unknown action");
  }

  // ---- Computer opponent -------------------------------------------------------------------
  // The computer only reads what a human would see on a tracking grid: misses, hits, and which
  // ships have been announced as sunk. It never looks at the unsunk part of the enemy fleet.

  const DIRECTIONS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function huntTarget(view, open, hits, random) {
    if (hits.length) {
      const wounded = new Set(hits);
      const along = [];
      const beside = [];
      for (const hit of hits) {
        for (const [dr, dc] of DIRECTIONS) {
          const r = row(hit) + dr;
          const c = col(hit) + dc;
          if (!inside(r, c) || view[r * SIZE + c] !== 0) continue;
          const behindR = row(hit) - dr;
          const behindC = col(hit) - dc;
          const inLine = inside(behindR, behindC) && wounded.has(behindR * SIZE + behindC);
          (inLine ? along : beside).push(r * SIZE + c);
        }
      }
      if (along.length) return pick(along, random);
      if (beside.length) return pick(beside, random);
    }
    const checker = open.filter(cell => (row(cell) + col(cell)) % 2 === 0);
    return pick(checker.length ? checker : open, random);
  }

  // Counts every way the remaining ships could still lie and fires at the busiest square.
  function density(view, lengths, targeting) {
    const heat = new Array(CELLS).fill(0);
    for (const length of lengths) {
      for (const horizontal of [true, false]) {
        for (let start = 0; start < CELLS; start++) {
          const cells = footprint(start, length, horizontal);
          if (!cells) continue;
          let covered = 0;
          let fits = true;
          for (const cell of cells) {
            if (view[cell] === 1 || view[cell] === 3) {
              fits = false;
              break;
            }
            if (view[cell] === 2) covered++;
          }
          if (!fits || (targeting && !covered)) continue;
          const weight = targeting ? 4 ** (covered - 1) : 1;
          for (const cell of cells) if (view[cell] === 0) heat[cell] += weight;
        }
      }
    }
    return heat;
  }

  function probability(view, lengths, open, hits, random) {
    let targeting = hits.length > 0;
    let heat = density(view, lengths, targeting);
    if (targeting && !open.some(cell => heat[cell] > 0)) {
      targeting = false;
      heat = density(view, lengths, false);
    }
    let candidates = open;
    if (!targeting && lengths.length) {
      // Parity: the smallest ship still afloat must cover one square of every lattice of that spacing.
      const step = Math.min(...lengths);
      const mass = new Array(step).fill(0);
      for (const cell of open) mass[(row(cell) + col(cell)) % step] += heat[cell];
      const best = mass.indexOf(Math.max(...mass));
      const lattice = open.filter(cell => (row(cell) + col(cell)) % step === best);
      if (lattice.length) candidates = lattice;
    }
    const top = Math.max(...candidates.map(cell => heat[cell]));
    return pick(candidates.filter(cell => heat[cell] === top), random);
  }

  // Cell the computer fires at for `side`, or -1 if nothing is left to shoot at.
  function chooseShot(state, side, random = Math.random, level = state.level) {
    const view = targetView(state, side);
    const open = [];
    const hits = [];
    view.forEach((value, cell) => {
      if (value === 0) open.push(cell);
      else if (value === 2) hits.push(cell);
    });
    if (!open.length) return -1;
    if (level <= 0) return pick(open, random);
    if (level === 1) return huntTarget(view, open, hits, random);
    const lengths = fleetStatus(state, other(side)).filter(s => !s.sunk).map(s => s.length);
    return probability(view, lengths, open, hits, random);
  }

  // What the computer does with its turn: usually chooseShot, now and then a special bomb.
  // Like chooseShot it only uses the tracking grid (and its own sonar answers).
  function chooseAction(state, side, random = Math.random, level = state.level) {
    const cell = chooseShot(state, side, random, level);
    const ready = bombsLeft(state, side);
    if (cell < 0 || !ready.length || random() > 0.22) return { type: "fire", cell };
    const view = targetView(state, side);
    // A wounded ship is finished off with plain shots, unless the blast can help.
    const kind = view.includes(2) ? (ready.includes("blast") ? "blast" : "") : pick(ready, random);
    if (!kind) return { type: "fire", cell };
    const fresh = at => bombArea(kind, at).filter(c => view[c] === 0).length;
    let aim = cell;
    if (kind !== "blast" && level > 0) for (let c = 0; c < CELLS; c++) if (fresh(c) > fresh(aim)) aim = c;
    return { type: "fire", cell: aim, bomb: kind };
  }

  // Bombs used so far must match the shots they left behind.
  function bombsOk(state) {
    const { bombs, used, history } = state;
    if (bombs === undefined) return used === undefined;
    if (bombs !== true || !Array.isArray(used) || used.length > 2 * BOMBS.length) return false;
    const seen = new Set();
    let from = 0;
    for (const u of used) {
      if (!Array.isArray(u) || u.length !== 5) return false;
      const [side, kind, cell, at, count] = u;
      if (side !== 0 && side !== 1 || !BOMBS.includes(kind) || !isCell(cell) || seen.has(side + kind)) return false;
      if (!Number.isInteger(at) || !Number.isInteger(count) || at < from || at + count > history.length) return false;
      if (kind === "sonar" ? count !== 0 : count < 1) return false;
      const area = bombArea(kind, cell);
      if (history.slice(at, at + count).some(entry => entry[0] !== side || !area.includes(entry[1]))) return false;
      seen.add(side + kind);
      from = at + count;
    }
    return true;
  }
  // How many times a side has fired, counting a bomb once however many squares it hit.
  const turnsOf = (state, side) => shotsOf(state, side).length +
    (state.used || []).filter(u => u[0] === side).reduce((sum, u) => sum + 1 - u[4], 0);

  // ---- Saves -------------------------------------------------------------------------------

  function valid(state, teams) {
    if (!state || typeof state !== "object") return false;
    const { mode, level, salvo, phase, placing, current, starter, left, winner, history, sides } = state;
    if (mode === "ai" ? teams !== 1 : mode === "teams" ? teams !== 2 : true) return false;
    if (![0, 1, 2].includes(level) || typeof salvo !== "boolean") return false;
    if (!["place", "battle", "over"].includes(phase)) return false;
    if (![0, 1].includes(placing) || ![0, 1].includes(current) || ![0, 1].includes(starter)) return false;
    if (!Number.isInteger(left) || left < 0 || left > SHIPS.length) return false;
    if (!Array.isArray(sides) || sides.length !== 2 || !sides.every(side => side && fleetOk(side.ships, false))) return false;
    if (!Array.isArray(history) || history.length > 2 * CELLS) return false;
    const seen = new Set();
    for (const entry of history) {
      if (!Array.isArray(entry) || entry.length !== 2 || (entry[0] !== 0 && entry[0] !== 1) || !isCell(entry[1])) return false;
      const key = entry[0] * CELLS + entry[1];
      if (seen.has(key)) return false;
      seen.add(key);
    }
    if (!bombsOk(state)) return false;
    const complete = sides.map(side => fleetComplete(side.ships));
    const { ready } = state;
    if (ready !== undefined && (!Array.isArray(ready) || ready.length !== 2 ||
        !ready.every((done, side) => typeof done === "boolean" && (!done || complete[side])))) return false;
    if (phase === "place") {
      if (history.length || state.used?.length || winner !== -1 || left !== 0) return false;
      if (mode === "ai") return placing === 0 && complete[1];
      return ready ? !ready[placing] && ready[other(placing)] : placing === 0 || complete[0];
    }
    if (!complete[0] || !complete[1]) return false;
    const beaten = [defeated(state, 0), defeated(state, 1)];
    if (phase === "battle") {
      if (winner !== -1 || beaten[0] || beaten[1] || left < 1 || left > volleySize(state, current)) return false;
      if (!salvo) {
        const first = turnsOf(state, starter);
        const second = turnsOf(state, other(starter));
        if (first !== second + (current === starter ? 0 : 1)) return false;
      }
      return true;
    }
    return (winner === 0 || winner === 1) && beaten[other(winner)] && !beaten[winner] && left === 0;
  }

  return {
    size: SIZE,
    cells: CELLS,
    ships: SHIPS,
    label,
    parse,
    row,
    col,
    footprint,
    canPlace,
    occupancy,
    emptyFleet,
    fleetComplete,
    randomFleet,
    fleetOk,
    shotsOf,
    resolve,
    fleetStatus,
    afloat,
    defeated,
    volleySize,
    targetView,
    fleetRows,
    counts,
    resultText,
    create,
    apply,
    chooseShot,
    chooseAction,
    bombArea,
    bombsLeft,
    lastBomb,
    scans,
    moves,
    valid,
  };
})();
