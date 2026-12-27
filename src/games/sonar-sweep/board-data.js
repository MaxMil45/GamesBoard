// Edit the ship names, fleet sizes, side names/colours and AI names below. Rules live in engine.js.
// Classic naval battle: a 10x10 grid (rows A-J, columns 1-10) and five ships of length 5, 4, 3, 3 and 2.
globalThis.BattlefleetData = (() => {
  const size = 10; // grid is size x size
  const letters = "ABCDEFGHIJ".slice(0, size);

  // Fleet in placement order. Names are generic ship classes, kept short so they fit a phone.
  const ships = [
    { id: "carrier", name: "Carrier", length: 5 },
    { id: "battleship", name: "Battleship", length: 4 },
    { id: "cruiser", name: "Cruiser", length: 3 },
    { id: "submarine", name: "Submarine", length: 3 },
    { id: "destroyer", name: "Destroyer", length: 2 },
  ];

  // Two sides. `label` is what the TV and phones call them in two-team games.
  const sides = [
    { id: 0, label: "Team 1", name: "Blue", color: "#3f9bff", light: "#cfe6ff", ink: "#04162b", symbol: "●" },
    { id: 1, label: "Team 2", name: "Amber", color: "#ffb347", light: "#ffe6bf", ink: "#2a1600", symbol: "■" },
  ];

  // Computer opponent. Index = level used by the engine (0 random, 1 hunt/target, 2 probability density).
  const levels = [
    { name: "Easy", note: "Fires at random" },
    { name: "Normal", note: "Hunts, then finishes off ships it finds" },
    { name: "Hard", note: "Works out the likeliest hiding places" },
  ];
  // Optional special weapons. Each side may use each one once. They replace a normal shot.
  const bombs = [
    { id: "blast", name: "Big blast", icon: "💥", note: "Hits a plus shape of five squares" },
    { id: "torpedo", name: "Torpedo", icon: "🚀", note: "Runs along a row from the left until it hits a ship" },
    { id: "sonar", name: "Sonar", icon: "📡", note: "Counts the ship squares hiding in a 3×3 area" },
  ];
  const aiName = "Computer";
  const humanName = "You";

  // Peg and marker colours used by the 3D table and the flat fallback.
  const markers = { hit: "#e0392f", miss: "#f5f7fa", sunk: "#6b1a16" };

  return { size, cells: size * size, letters, ships, sides, levels, bombs, aiName, humanName, markers };
})();
