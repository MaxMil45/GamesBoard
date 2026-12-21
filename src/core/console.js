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
const minutes = ["5–10", "5–15", "25–90", "5–10", "10–25", "2–5", "10–25"];
const pitches = [
  "Give a one-word clue and a number across a 5×5 grid. Uncover all your team's agents first and dodge the Blackout card.",
  "Roll the die around the six-spoke trivia wheel, slot all six gems into your mover and win the final question at the hub.",
  "Buy world capitals, trade for a complete colour set and build hotels. Can you afford the next rent bill?",
  "Spin and drive one winding road: college or career, Pay Days, a wedding, a house, children, a risky fork and a retirement gamble. Most wealth wins.",
  "Lead your armies across six continents. Trade cards, defend your borders and take the world.",
  "Two facing trays of 16 characters. Ask yes/no trait questions, flip down ruled-out faces and name the mystery face first.",
  "Place five ships on a 10×10 grid and trade shots. A red peg is a hit, white is a miss. Sink the whole enemy fleet to win.",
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
// Table sounds, built from short tones and filtered noise so nothing has to be downloaded.
// Each step is [delay, length, pitch, end pitch, loudness, shape]. A "noise" step uses pitch as its filter.
const foley = {
  dice: [...[0, .07, .15, .21, .3, .42, .55, .72].map((t, i) => [t, .045, 2600 - i * 130, 900, .5 - i * .035, "noise"]),
    [.78, .06, 1500, 500, .5, "noise"], [.86, .05, 1300, 400, .35, "noise"]],
  hop: [[0, .07, 520, 300, .22, "triangle"], [0, .025, 2400, 1200, .12, "noise"]],
  coins: [[0, .09, 1568, 1568, .2, "sine"], [.07, .1, 1976, 1976, .2, "sine"], [.14, .22, 2349, 2349, .2, "sine"]],
  pay: [[0, .12, 660, 520, .2, "triangle"], [.1, .2, 440, 330, .2, "triangle"]],
  card: [[0, .16, 700, 3800, .3, "noise"], [.16, .16, 880, 880, .14, "sine"], [.24, .24, 1318, 1318, .14, "sine"]],
  build: [[0, .05, 1700, 500, .45, "noise"], [.14, .05, 1900, 500, .45, "noise"], [.28, .05, 2100, 500, .45, "noise"],
    [.4, .12, 784, 784, .18, "triangle"], [.5, .26, 1175, 1175, .18, "triangle"]],
  set: [[0, .16, 659, 659, .2, "triangle"], [.12, .16, 784, 784, .2, "triangle"], [.24, .16, 988, 988, .2, "triangle"], [.36, .5, 1319, 1319, .24, "triangle"]],
  gavel: [[0, .06, 420, 160, .6, "triangle"], [0, .05, 1200, 300, .5, "noise"],
    [.2, .08, 420, 140, .6, "triangle"], [.2, .05, 1200, 300, .5, "noise"]],
  lock: [[0, .16, 220, 110, .4, "square"], [.02, .1, 900, 200, .5, "noise"], [.26, .3, 165, 82, .35, "square"]],
};
function sfx(name) {
  if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
  const volume = getVolume("volume") * getVolume("effects") / 10000;
  if (!volume) return;
  const ctx = (audioContext ||= new AudioContext());
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  for (const [delay, length, from, to, loud, shape] of foley[name]) {
    const t = ctx.currentTime + delay, gain = ctx.createGain();
    let source, pitch;
    if (shape === "noise") {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      pitch = filter.frequency;
      source.connect(filter).connect(gain);
    } else {
      source = ctx.createOscillator();
      source.type = shape;
      pitch = source.frequency;
      source.connect(gain);
    }
    pitch.setValueAtTime(from, t);
    pitch.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume * loud, t + .004);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    gain.connect(ctx.destination);
    source.start(t);
    source.stop(t + length + .02);
  }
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
function saveVersion(id) {
  return [0,1,2,3,4,5,6].includes(id) ? 2 : 1;
}
function previousVersion(save) {
  return save?.version === 1 && saveVersion(save.game) === 2;
}
function saveError(save) {
  return previousVersion(save)
    ? "This save is from the previous version of " + games[save.game][0] + ". Start a new match to play."
    : "This save is incompatible.";
}
function validSave(save) {
  if (
    !save ||
    save.version !== saveVersion(save.game) ||
    !Number.isInteger(save.game) ||
    !games[save.game]
  )
    return false;
  const { teams, turn, score, payload } = save;
  return (
    Number.isInteger(teams) &&
    teams >= 1 &&
    teams <= (save.game === 1 ? 6 : 4) &&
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
  const question = line => typeof line === "string" && line.split("|").length >= 6;
  switch (id) {
    case 0:
      return GamesBoardOrbit.valid(data.match, teams);
    case 1:
      return GamesBoardTrivial.valid(data.match, teams);
    case 2:
      return range(4)(data.settings?.skill) && GamesBoardHarbour.valid(data.match, teams);
    case 3:
      return GamesBoardRoad.valid(data.match, teams) && (!data.solo || teams === 2);
    case 4:
      return range(4)(data.settings?.skill) && GamesBoardIsles.valid(data.match,teams);
    case 5:
      return GamesBoardOdd.valid(data.match, teams);
    case 6:
      return GamesBoardFleet.valid(data.match, teams);
    default: return false;
  }
}
