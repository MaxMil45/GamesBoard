// Loads a game's code when it is picked, so a TV starts with the home screen alone.
// Plain script tags are used because they also work when index.html is opened from a folder.
// Each game has two parts: what its setup page needs, and what its table needs.
const GamesBoardLoader = (() => {
  const G = "src/games/", three = ["src/vendor/three/table-three.min.js", "src/core/table3d/layout.js", "src/core/table3d/scene.js", "src/core/table3d/board.js"];
  const files = (folder, setup, table) => ({ setup:setup.map(f => f.includes("/") ? f : G + folder + "/" + f + ".js"),
    table:table && [...three, ...table.map(f => f.includes("/") ? f : G + folder + "/" + f + ".js")] });
  // In game order. A file listed twice is loaded once.
  const games = [
    files("word-orbit", ["board-data", "themes", "names", "engine", "src/vendor/words/english.js", "dictionary", "play"], ["table"]),
    files("bright-sparks", ["board-data", "questions", "more-questions", "engine", "src/games/harbour-street/flags.js", "formats", "show", "stage", "show-play", "play"], ["table"]),
    files("harbour-street", ["board-data", "flags", "engine", "src/core/strategy.js", "play"],
      [G + "crown-isles/map.js", "landmarks", "takeover", "metropolis", "streets", "table"]),
    files("scenic-route", ["board-data", "classic-data", "engine", "art", "play"], ["world", "classic-table", "table"]),
    files("crown-isles", ["board-data", "lost-data", "orbit", "engine", "map", "lost-map", "src/core/strategy.js", "battle", "play"], ["lost-art", "world-art", "table"]),
    files("odd-one-in", ["creatures", "faces", "questions", "engine", "photos", "play"]),
    files("sonar-sweep", ["board-data", "engine", "play"], ["table"]),
    files("last-card", ["engine", "cards", "play"], ["table"]),
    files("mafia", ["engine", "town", "play"]),
  ];
  games.forEach((game, i) => game.setup.push("src/core/box-art/" + i + ".js"));
  games[3].setup.push("src/core/box-art/3-classic.js");

  const loading = new Map(), done = new Set();
  function file(src) {
    if (!loading.has(src)) loading.set(src, new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = src;
      tag.async = false;   // scripts run in the order they are asked for
      tag.onload = () => { done.add(src); resolve(); };
      tag.onerror = () => {
        // Forget it, so that pressing the button again tries once more.
        loading.delete(src);
        tag.remove();
        reject(new Error("Could not load " + src));
      };
      document.head.append(tag);
    }));
    return loading.get(src);
  }
  const load = list => Promise.all(list.map(file));
  const wanted = (i, table) => [...games[i].setup, ...(table && games[i].table || [])];
  const ready = (i, table = false) => wanted(i, table).every(src => done.has(src));
  const prepare = (i, table = false) => load(wanted(i, table));

  // Runs `then` once a game is here. Only the latest wish counts: going Home or picking another game drops it.
  let wish = null, slow = 0;
  function note(text, failed) {
    let pill = document.querySelector(".table-loading");
    if (!text) return pill?.remove();
    if (!pill) {
      pill = document.createElement("div");
      pill.setAttribute("role", "status");
      document.body.append(pill);
    }
    pill.className = "table-loading" + (failed ? " failed" : "");
    pill.textContent = text;
  }
  function cancel() {
    wish = null;
    clearTimeout(slow);
    note("");
  }
  function open(i, table, then) {
    cancel();
    const mine = wish = {}, name = gameTitle(i);
    // Most games are here before anyone could read a message.
    slow = setTimeout(() => note((table ? "Setting out " : "Opening ") + name + "…"), 250);
    prepare(i, table).then(() => {
      if (wish !== mine) return;
      cancel();
      then();
    }, error => {
      if (wish !== mine) return;
      cancel();
      console.warn(error);
      note("Couldn’t open " + name + ". Check the connection, then try again.", true);
      slow = setTimeout(note, 6000);
    });
  }
  return { file, load, three, ready, prepare, open, cancel, note, all:() => Promise.all(games.map((_, i) => prepare(i, true))) };
})();
