const covers = [
  "orbit",
  "sparks",
  "harbour",
  "route",
  "isles",
  "odd",
  "sonar",
  "world",
];
const minutes = ["5–10", "5–15", "10–20", "5–10", "10–25", "2–5", "5–10"];
const pitches = [
  "Send a coded clue across the stars. Can your crew find the right words and avoid the dangers?",
  "Step into the spotlight. Outscore your rivals in a quick-fire battle of knowledge.",
  "Buy the harbour, one deed at a time. Outbid your rivals, collect rent and build a coastal empire.",
  "Chart a life from your first big decision to retirement. What will you leave behind?",
  "Raise your banners, fortify the coast and take command of the archipelago.",
  "Sixteen suspects, one secret identity. Narrow the field with clever questions.",
  "Trade salvos with the Captain or hunt three ships together using sonar.",
];
function readData(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("gamesboard:" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function safeText(value) {
  const node = document.createElement("span");
  node.textContent = String(value);
  return node.innerHTML;
}
function cover(i, small = false) {
  const quality = localStorage.getItem("gamesboard:quality") || "Automatic";
  const low =
    document.body.classList.contains("low-power") ||
    quality === "Low" ||
    (quality === "Automatic" &&
      (innerWidth <= 1280 || navigator.deviceMemory <= 2));
  return new URL(
    "src/art/" + covers[i] + (small || low ? "-sm" : "") + ".webp",
    location.href,
  ).href;
}
let audioContext;
function sound(kind) {
  if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
  const channel = kind === "result" ? "victory" : ["select","focus"].includes(kind) ? "navigation" : "effects";
  const volume = getVolume("volume") * getVolume(channel) / 10000;
  if (!volume) return;
  const ctx = (audioContext ||= new AudioContext());
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const root = [392, 523, 330, 440, 294, 494, 220][game] || 392;
  const notes = {
    focus: [0.75],
    select: [1, 1.5],
    result: [1, 1.25, 1.5, 2],
    hit: [1, 2],
    miss: [1, 0.67],
  }[kind];
  notes.forEach((ratio, i) => {
    const t = ctx.currentTime + i * (kind === "result" ? 0.14 : 0.055);
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = game === 6 ? "sine" : "triangle";
    osc.frequency.value = root * ratio;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(
      volume * (kind === "focus" ? 0.045 : 0.16),
      t + 0.008,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      t + (kind === "result" ? 0.55 : 0.14),
    );
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}
document.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("button")) sound("select");
  },
  true,
);
let selectedGame = 2;
function spotlight(i) {
  selectedGame = i;
  const hero = $.querySelector(".hero");
  if (!hero) return;
  hero.dataset.game = i;
  hero.querySelector(".tag").innerHTML = symbol(["orbit","trophy","landmark","route","compass","drama","ship"][i])+" "+["SECRET CLUES","QUIZ NIGHT","PROPERTY TRADING","LIFE SIMULATION","TERRITORY CONTROL","FACE DEDUCTION","NAVAL STRATEGY"][i];
  hero.style.setProperty("--scene", "url(" + cover(i) + ")");
  hero.style.setProperty("--accent", games[i][2]);
  hero.querySelector("h1").textContent = games[i][0];
  hero.querySelector("p").textContent = pitches[i];
  hero.querySelector(".meta").textContent =
    games[i][1] + "   /   " + minutes[i] + " min";
  $.querySelectorAll(".tile").forEach((b) =>
    b.classList.toggle("chosen", +b.dataset.game === i),
  );
}
function home() {
  game = -1;
  s = {};
  actions = [];
  const favourites = readData("favourites", []),
    recent = readData("recents", []),
    saved = readData("last-match", null);
  const order = [2,1,4,6,3,5,0];
  const tiles = order
    .map(i =>
      btn(
        '<img alt="" src="' +
          cover(i, true) +
          '"><b>' +
          games[i][0] +
          "</b>" +
          (favourites.includes(i) ? "<em>★</em>" : ""),
        () => intro(i),
        "tile",
      ).replace(
        "<button",
        '<button data-game="' +
          i +
          '" onfocus="spotlight(' +
          i +
          ')" onmouseenter="spotlight(' +
          i +
          ')"',
      ),
    )
    .join("");
  show(
    '<section class="hero"><div class="tag">GAME NIGHT &nbsp; / &nbsp; 0' +
      (selectedGame + 1) +
      '</div><h1></h1><p></p><div class="meta"></div></section>' +
      '<div class="shelf"><strong>Game library</strong><small>Choose a game for rules &amp; setup</small></div>' +
      '<div class="library">' +
      tiles +
      '</div><div class="tools">' +
      (saved && games[saved.game]
        ? btn(
            symbol("play")+" Continue · " + games[saved.game][0],
            () => resumeMatchSnapshot(saved),
            "primary",
          )
        : "") +
      btn(symbol("shuffle")+" Shuffle", () => intro(rand(7))) +
      (recent.length || favourites.length ? btn(symbol("library")+" My games", collection) : "") +
      "<span data-tv>" +
      btn(symbol("settings")+" Game night settings", openSettings) +
      "</span></div>",
    order.indexOf(selectedGame),
  );
  spotlight(selectedGame);
}
function collection() {
  actions = [];
  const group = (label, key) =>
    "<h2>" +
    label +
    "</h2>" +
    row(
      readData(key, [])
        .filter((i) => games[i])
        .map((i) => btn(games[i][0], () => intro(i)))
        .join("") || "None yet",
    );
  show(
    "<h1>My games</h1>" +
      panel(
        group("Favourites", "favourites") + group("Recently played", "recents"),
      ) +
      btn("Library", home),
  );
}
function joinRoom() {
  const code = qrcode(0, "M"),
    url = new URL("./", location.href).href;
  code.addData(url);
  code.make();
  const dialog = document.createElement("dialog");
  dialog.className = "join";
  dialog.innerHTML =
    "<h2>Join game night</h2>Connect to the same Wi-Fi and scan with your camera." +
    code.createSvgTag({ scalable: true }) +
    "<b>" +
    safeText(url) +
    '</b><p>Choose a seat, enter your name and tap Ready.</p><button class="primary">Back to board</button>';
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.showModal();
  const roster = document.createElement("div");
  roster.className = "seat-list";
  dialog.append(roster);
  const refresh = async () => {
    try {
      const res = await hostRequest("seats");
      if (!res.ok) throw Error();
      const seats = await res.json();
      roster.replaceChildren();
      for (const player of seats) {
        const line = document.createElement("div");
        const release = document.createElement("button");
        line.textContent = "T" + player.seat + " · " + player.name +
          (player.online ? "" : " (offline)");
        release.textContent = "Release";
        release.onclick = async () => {
          if (release.textContent !== "Confirm release") {
            release.textContent = "Confirm release";
            return;
          }
          release.disabled = true;
          try {
            const response = await hostRequest("release", JSON.stringify(player));
            if (!response.ok && response.status !== 409) throw Error();
            await refresh();
            dialog.querySelector("button").focus();
          } catch {
            release.disabled = false;
            release.textContent = "Retry";
          }
        };
        line.append(release);
        roster.append(line);
      }
      const reload = document.createElement("button");
      reload.textContent = "Refresh seats";
      reload.onclick = refresh;
      roster.append(reload);
    } catch {
      roster.textContent = "Could not load seats. Reopen this panel to retry.";
    }
  };
  dialog.onkeydown = (event) => {
    const keys = ["ArrowUp","ArrowLeft","ArrowDown","ArrowRight"];
    const index = keys.indexOf(event.key);
    if (index < 0) return;
    event.preventDefault();
    const buttons = [...dialog.querySelectorAll("button:enabled")];
    buttons[(buttons.indexOf(document.activeElement)+(index<2?-1:1)+buttons.length)%buttons.length].focus();
  };
  refresh();
}
function validSave(save) {
  if (
    !save ||
    save.version !== 1 ||
    !Number.isInteger(save.game) ||
    !games[save.game]
  )
    return false;
  const { teams, turn, score, payload } = save;
  return (
    Number.isInteger(teams) &&
    teams >= 1 &&
    teams <= 4 &&
    Number.isInteger(turn) &&
    turn >= 0 &&
    turn < teams &&
    Array.isArray(score) &&
    score.length === teams &&
    score.every(Number.isFinite) &&
    Number.isInteger(payload?.step) &&
    payload.step >= 0 &&
    (payload.randomState === undefined || payload.randomState === (payload.randomState | 0)) &&
    !payload.completed &&
    validGameState(save.game, payload, teams) &&
    !/[<>]/.test(JSON.stringify(payload))
  );
}

function validGameState(id, data, teams) {
  const list = (a, n, check) => Array.isArray(a) && a.length === n && a.every(check);
  const range = n => x => Number.isInteger(x) && x >= 0 && x < n;
  const unique = a => Array.isArray(a) && new Set(a).size === a.length;
  const stats = a => list(a, teams, range(1000000));
  const owner = n => n === -1 || range(teams)(n);
  const question = line => typeof line === "string" && line.split("|").length >= 6;
  switch (id) {
    case 0: {
      const {board, used, targets, danger} = data;
      const onBoard = word => board.includes(word);
      return unique(board) && [12,16,20].includes(board.length) &&
        board.every(w => typeof w === "string" && w.length > 0) &&
        list(targets,5,onBoard) && Array.isArray(danger) && [1,3,4].includes(danger.length) &&
        danger.every(onBoard) && unique([...targets,...danger]) && unique(used) && used.every(onBoard);
    }
    case 1:
      return data.step < teams*5 && question(data.currentLine) &&
        Array.isArray(data.quizDeck) && data.quizDeck.length >= teams*5-data.step-1 &&
        data.quizDeck.every(question) &&
          (!data.reserve || (Array.isArray(data.reserve) && data.reserve.every(question))) &&
          (!data.topics || (Array.isArray(data.reserve) && Array.isArray(data.topics) && data.topics.length >= 2 &&
            data.topics.length <= 3 && data.topics.every(line=>question(line) &&
              (line===data.currentLine || data.reserve.includes(line)))));
    case 2: {
      const {auction, properties, visitors} = data;
      return teams >= 2 && stats(auction?.balances) && stats(auction.incomes) &&
        owner(auction.leader) && unique(auction.passed) && auction.passed.every(range(teams)) &&
        Array.isArray(properties) && properties.length === data.settings?.rounds &&
        data.step < properties.length && list(visitors,properties.length,range(3)) &&
        properties.every(p => owner(p?.owner) && typeof p.name === "string" && range(3)(p.district));
    }
    case 3:
      return data.step < teams*6 && ["cash","career","happiness","legacy","experience"].every(k=>stats(data.life?.[k])) &&
        list(data.route,6,range(2)) && list(data.paths,teams,path=>Array.isArray(path) && path.every(x=>typeof x==="string"));
    case 4: {
      const c = data.campaign;
      return c?.playerCount === teams && c.width === 5 && list(c.owners,20,owner) &&
        list(c.armies,20,range(1000)) && stats(c.supply) &&
        list(c.capitals,teams,range(20)) && data.step < teams*data.settings?.rounds;
    }
    case 5: {
      const validPuzzle = d => range(16)(d?.secret) && unique(d.asked) &&
        d.asked.every(k => GamesBoardOdd.features.includes(k) &&
          d.answers?.[k] === GamesBoardOdd.characterFeatures(d.secret)[k]);
      if (!list(data.list,16,range(16)) || !unique(data.list) || !validPuzzle(data.deduction)) return false;
      const duel = data.duel;
      if (!duel) return teams === 1;
      return teams === 2 && duel.count === 16 && duel.rounds === 2 &&
        range(2)(duel.turn) && range(2)(duel.round) && list(duel.scores,2,range(11)) &&
        list(duel.puzzles,2,validPuzzle) && !duel.puzzles[duel.turn].done &&
        list(duel.history,duel.round,r=>list(r,2,e=>range(6)(e?.points) && range(5)(e.asked)));
    }
    case 6: {
      const {fleet,shots,seaShots} = data;
      if (data.placement && (!data.solo || data.step !== 0 ||
          typeof data.placement.horizontal !== "boolean" || !unique(data.placement.cells) ||
          ![0,4,7].includes(data.placement.cells.length) || !data.placement.cells.every(range(49)))) return false;
      return fleet?.width===7 && fleet.size===49 && list(fleet.ships,9,range(49)) &&
        unique(fleet.ships) && list(fleet.lengths,3,(n,i)=>n===4-i) &&
        [16,22,30].includes(seaShots) && unique(shots) &&
        (data.solo ? list(data.homeFleet?.ships,9,range(49)) && unique(data.homeFleet.ships) &&
          list(data.strikes,shots.length,range(49)) && unique(data.strikes) : shots.length<seaShots) &&
        shots.every(range(49)) && (fleet.abilities?.sonar===1 ||
          (fleet.abilities?.sonar===0 && list(data.pulse,1,range(7))));
    }
    default: return false;
  }
}
