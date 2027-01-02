const minutes = ["5–10", "10–20", "25–90", "5–10", "10–25", "2–5", "10–25", "5–15", "10–25"];
const pitches = [
  "Give a one-word clue and a number across a 5×5 grid. Uncover all your team's agents first and dodge the Blackout card.",
  "Race to answer, snatch, rank and steal your way to six gems. Everyone plays at once, and a hot streak brings harder questions.",
  "Buy world capitals, trade for a complete colour set and build hotels. Can you afford the next rent bill?",
  "Spin and drive one winding road: college or career, Pay Days, a wedding, a house, children, a risky fork and a retirement gamble. Most wealth wins.",
  "Lead your armies across six continents. Trade cards, defend your borders and take the world.",
  "A wall of 24 wacky characters. Ask any yes/no question, flip down ruled-out faces and name the mystery face first.",
  "Place five ships on a 10×10 grid and trade shots. A red peg is a hit, white is a miss. Sink the whole enemy fleet to win.",
  "Match colours and numbers, spring a Draw Four and empty your hand first. Forget to shout on your last card and somebody will catch you.",
  "Somebody at this table is in the Mafia. Choose in secret at night, argue by day and vote them out before the town is empty.",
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
  return node.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
let audioContext;
function sound(kind) {
  if (!window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
  const channel = kind === "result" ? "victory" : ["select","focus"].includes(kind) ? "navigation" : "effects";
  const volume = getVolume("volume") * getVolume(channel) / 10000;
  if (!volume) return;
  const ctx = (audioContext ||= new AudioContext());
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const root = [392, 523, 330, 440, 294, 494, 220, 587][game] || 392;
  const notes = {
    focus: [0.75],
    select: [1, 1.5],
    result: [1, 1.25, 1.5, 2],
    hit: [1, 2],
    miss: [1, 0.67],
  }[kind];
  if (!notes) return;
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
  // Banknotes counted from one hand to another.
  notes: [0, .09, .18, .27, .36].map((t, i) => [t, .06, 3000 + i * 260, 5200, .2, "noise"]).concat([[.95, .07, 1500, 600, .3, "noise"]]),
  card: [[0, .16, 700, 3800, .3, "noise"], [.16, .16, 880, 880, .14, "sine"], [.24, .24, 1318, 1318, .14, "sine"]],
  build: [[0, .05, 1700, 500, .45, "noise"], [.14, .05, 1900, 500, .45, "noise"], [.28, .05, 2100, 500, .45, "noise"],
    [.4, .12, 784, 784, .18, "triangle"], [.5, .26, 1175, 1175, .18, "triangle"]],
  set: [[0, .16, 659, 659, .2, "triangle"], [.12, .16, 784, 784, .2, "triangle"], [.24, .16, 988, 988, .2, "triangle"], [.36, .5, 1319, 1319, .24, "triangle"]],
  gavel: [[0, .06, 420, 160, .6, "triangle"], [0, .05, 1200, 300, .5, "noise"],
    [.2, .08, 420, 140, .6, "triangle"], [.2, .05, 1200, 300, .5, "noise"]],
  bid: [[0, .05, 1400, 700, .3, "noise"], [.02, .16, 740, 1110, .22, "triangle"]],
  // Battlefleet: a gun and a falling whistle, then water or fire, and a ship going down.
  shell: [[0, .16, 260, 60, .6, "noise"], [0, .14, 130, 45, .5, "triangle"], [.12, .72, 1750, 420, .09, "sine"]],
  sonar: [[0, .9, 1180, 1160, .3, "sine"], [.5, .9, 1180, 1160, .16, "sine"], [1, .8, 1180, 1160, .08, "sine"]],
  splash: [[0, .1, 900, 300, .4, "noise"], [.05, .5, 2600, 700, .28, "noise"]],
  boom: [[0, .5, 420, 60, .8, "noise"], [0, .42, 120, 36, .7, "triangle"], [.08, .3, 1800, 300, .25, "noise"]],
  sink: [[0, .6, 420, 50, .8, "noise"], [0, .5, 110, 32, .7, "triangle"], [.35, .6, 300, 70, .45, "noise"],
    [.75, .5, 147, 147, .3, "square"], [1.3, .7, 110, 104, .3, "square"]],
  // Codewords: a held breath while the card is in the air, then what it was.
  hush: [[0, .3, 180, 260, .14, "triangle"], [.1, .3, 600, 2400, .1, "noise"]],
  found: [[0, .12, 659, 659, .2, "triangle"], [.09, .14, 880, 880, .2, "triangle"], [.18, .3, 1319, 1319, .2, "triangle"]],
  wrong: [[0, .16, 294, 262, .24, "triangle"], [.14, .3, 220, 175, .24, "triangle"]],
  blackout: [[0, .7, 300, 40, .8, "noise"], [0, .9, 98, 41, .5, "square"], [.25, .9, 103, 36, .4, "square"]],
  // The quiz show: a gem won, with a fanfare, and a hall full of clapping hands.
  gem: [[0, .5, 500, 5200, .16, "noise"], ...[523, 659, 784, 1047, 1319, 1568].map((n, i) => [.5 + i * .07, .3, n, n, .16, "triangle"]),
    ...[523, 659, 784].flatMap(n => [[1, .12, n, n, .12, "square"], [1.16, .12, n, n, .12, "square"], [1.32, .6, n * 1.335, n * 1.335, .12, "square"]])],
  applause: Array.from({ length:44 }, (_, i) => [i * .038 + (i * 7 % 5) * .009, .035, 1300 + i * 577 % 1500, 800, .34 * Math.min(1, (i + 1) / 8, (44 - i) / 16), "noise"]),
  // Mafia: an owl and a falling chord at dusk, and a bell with birds in the morning.
  dusk: [[0, .5, 392, 370, .16, "sine"], [.35, .6, 311, 294, .16, "sine"], [.75, 1, 196, 185, .2, "triangle"], [1.500, .22, 520, 440, .1, "sine"], [1.800, .4, 470, 400, .1, "sine"]],
  dawn: [[0, 1.200, 523, 520, .22, "triangle"], [0, 1.200, 1046, 1040, .08, "sine"], [.7, .08, 2600, 3300, .07, "sine"], [.85, .08, 2800, 3500, .07, "sine"], [1.150, .1, 2500, 3400, .07, "sine"]],
  // Ice creeps over everybody's buttons.
  freeze: [[0, .5, 5200, 1800, .22, "noise"], ...[2093, 2637, 1976, 3136, 2349, 1568].map((n, i) => [.06 + i * .07, .4, n, n * .98, .13, "sine"])],
  // The camera swings round to the next question, and lands with a ping.
  swing: [[0, .5, 260, 900, .4, "noise"], [.45, .6, 900, 240, .3, "noise"], [1.050, .35, 784, 780, .16, "sine"], [1.150, .5, 1175, 1170, .14, "sine"]],
  // Table talk from the phones.
  pop: [[0, .07, 420, 900, .16, "sine"]],
  hurry: [[0, .04, 1900, 1500, .22, "triangle"], [.18, .04, 1500, 1200, .22, "triangle"], [.36, .04, 1900, 1500, .22, "triangle"], [.54, .04, 1500, 1200, .22, "triangle"]],
  knock: [[0, .06, 420, 170, .5, "triangle"], [0, .04, 1200, 300, .4, "noise"]],
  lock: [[0, .16, 220, 110, .4, "square"], [.02, .1, 900, 200, .5, "noise"], [.26, .3, 165, 82, .35, "square"]],
};
function sfx(name) {
  if (!foley[name] || !window.AudioContext || !navigator.userActivation?.hasBeenActive) return;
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
function joinRoom() {
  const dialog = document.createElement("dialog");
  dialog.className = "join";
  dialog.innerHTML =
    '<h2>Players</h2><div class="join-how"></div><p>Type your name and tap Join.</p><button class="primary">Back to board</button>' +
    '<button class="join-help">A phone won’t connect?</button>';
  const how = dialog.querySelector(".join-how");
  let helping = false;
  const paintHow = () => {
    const short = shortAddress(), many = network?.addresses.length > 1;
    how.innerHTML = helping ?
      "<ol><li>Put the phone on the <b>same Wi-Fi</b> as this laptop. A guest network will not work.</li>" +
      "<li>Turn off <b>mobile data</b> and any <b>VPN</b> on the phone.</li>" +
      "<li>" + (network?.firewall === "ok" ? "Windows is letting phones in. ✓" : "Windows may be stopping phones. Press the button, then Yes on the laptop.") + "</li>" +
      (many ? "<li>This laptop has " + network.addresses.length + " addresses. Try the next one.</li>" : "") + "</ol>" :
      "Connect to the same Wi-Fi and scan with your camera." + joinCode() +
      (short ? "No camera? Open <b>" + short.at + "</b> and type <b>" + short.code + "</b>" : "<b>" + safeText(phoneAddress()) + "</b>");
    if (!helping) return;
    const add = (text, action) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.onclick = () => action(b);
      how.append(b);
    };
    if (network && network.firewall !== "ok") add("Let phones in", async b => {
      b.disabled = true;
      b.textContent = "Look for the question on the laptop…";
      await hostRequest("firewall", "{}").catch(() => {});
      await checkNetwork();
      paintHow();
      dialog.querySelector(".join-help").focus();
    });
    if (many) add("Try the next address", () => {
      networkPick++;
      helping = false;
      dialog.querySelector(".join-help").textContent = "A phone won’t connect?";
      paintHow();
      paintJoin();
    });
  };
  paintHow();
  checkNetwork().then(paintHow);
  dialog.querySelector(".join-help").onclick = e => {
    helping = !helping;
    e.target.textContent = helping ? "Show the code" : "A phone won’t connect?";
    paintHow();
  };
  document.body.append(dialog);
  let refreshTimer = 0, lastSeats = "";
  dialog.onclose = () => {
    clearInterval(refreshTimer);
    dialog.remove();
  };
  dialog.querySelector(".primary").onclick = () => dialog.close();
  dialog.showModal();
  dialog.querySelector(".primary").focus();
  const roster = document.createElement("div");
  roster.className = "seat-list";
  dialog.append(roster);
  const refresh = async (force = true) => {
    if (!force && [...roster.querySelectorAll("button")].some(b => b.disabled || b.textContent === "Confirm release" || b.textContent === "Retry")) return;
    try {
      const res = await hostRequest("seats");
      if (!res.ok) throw Error();
      const seats = await res.json();
      const blocked = await hostRequest("blocked").then(r => r.ok ? r.json() : [], () => []);
      const inMatch = game >= 0 && Number.isInteger(s.step) && !s.completed;
      const canCover = inMatch && GamesBoardCover.supported(game);
      if (inMatch) GamesBoardCover.updateSeats(seats, {
        isPermanentBot: isBot,
        inMatch,
        maxSeats: teams,
      });
      const sig = JSON.stringify([seats, blocked, canCover ? GamesBoardCover.covered() : []]);
      if (!force && sig === lastSeats) return;
      lastSeats = sig;
      roster.replaceChildren();
      const seenSeats = new Set();
      dialog.classList.toggle("seated", seats.length > 0 || blocked.length > 0 || canCover);
      const coverButton = (seatIndex) => {
        const covered = isCovered(seatIndex);
        const toggle = document.createElement("button");
        toggle.textContent = covered ? "Stop cover" : "Cover";
        toggle.onclick = () => {
          GamesBoardCover.setManual(seatIndex, !covered);
          paintSeats();
          refresh(true);
        };
        return toggle;
      };
      for (const playerEntry of seats) {
        const idx = playerEntry.seat - 1;
        seenSeats.add(idx);
        const line = document.createElement("div");
        const status = canCover && isCovered(idx)
          ? " (computer covering)"
          : playerEntry.online ? "" : " (offline)";
        line.textContent = "T" + playerEntry.seat + " · " + (plainName(idx) || playerEntry.name) + status;
        if (canCover && idx < teams && !isBot(idx)) line.append(coverButton(idx));
        const release = document.createElement("button");
        release.textContent = "Release";
        release.onclick = async () => {
          if (release.textContent === "Release") {
            release.textContent = "Confirm release";
            return;
          }
          release.disabled = true;
          try {
            const response = await hostRequest("release", JSON.stringify(playerEntry));
            if (!response.ok && response.status !== 409) throw Error();
            await refresh(true);
            dialog.querySelector(".primary").focus();
          } catch {
            release.disabled = false;
            release.textContent = "Retry";
          }
        };
        line.append(release);
        roster.append(line);
      }
      if (canCover) {
        for (let idx = 0; idx < teams; idx++) {
          if (seenSeats.has(idx) || isBot(idx)) continue;
          const line = document.createElement("div");
          line.textContent = "T" + (idx + 1) + " · " + player(idx) + (isCovered(idx) ? " (computer covering)" : "");
          line.append(coverButton(idx));
          roster.append(line);
        }
      }
      for (const { id, name } of blocked) {
        const line = document.createElement("div"), allow = document.createElement("button");
        line.textContent = name + " (released)";
        allow.textContent = "Allow back";
        allow.onclick = async () => {
          allow.disabled = true;
          try {
            if (!(await hostRequest("allow", JSON.stringify({ id }))).ok) throw Error();
            await refresh(true);
            dialog.querySelector(".primary").focus();
          } catch {
            allow.disabled = false;
            allow.textContent = "Retry";
          }
        };
        line.append(allow);
        roster.append(line);
      }
      const reload = document.createElement("button");
      reload.textContent = "Refresh seats";
      reload.onclick = () => refresh(true);
      roster.append(reload);
    } catch {
      if (force) roster.textContent = "Could not load seats. Reopen this panel to retry.";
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
  refresh(true);
  refreshTimer = setInterval(() => refresh(false), 2000);
}
function saveVersion(id) {
  return [2,2,3,2,2,3,2,1,1][id];
}
function previousVersion(save) {
  return Number.isInteger(save?.version) && save.version > 0 && save.version < saveVersion(save.game);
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
    teams <= (save.game === 8 ? 10 : [1,7].includes(save.game) ? 6 : 4) &&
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
  if (data.localOrder !== undefined && !(Array.isArray(data.localOrder) && data.localOrder.length <= 12 && data.localOrder.every(range(12)))) return false;
  if (data.seatLabels !== undefined && !(Array.isArray(data.seatLabels) && data.seatLabels.length <= 12 && data.seatLabels.every(x => x === null || (x && typeof x === "object" && typeof x.key === "string" && x.key.length <= 32 && typeof x.name === "string" && x.name.length <= 24)))) return false;
  const stats = a => list(a, teams, range(1000000));
  const question = line => typeof line === "string" && line.split("|").length >= 6;
  switch (id) {
    case 0:
      return GamesBoardOrbit.valid(data.match, teams);
    case 1:
      return GamesBoardTrivial.valid(data.match, teams);
    case 2:
      return range(4)(data.settings?.skill) && GamesBoardHarbour.valid(data.match, teams) &&
        (data.bots === undefined || unique(data.bots) && data.bots.every(range(teams)) && data.bots.length < teams);
    case 3:
      return GamesBoardRoads.of(data.match).valid(data.match, teams) && (!data.solo || teams === 2) &&
        (data.settings === undefined || (data.settings && typeof data.settings === "object" && (data.settings.skill === undefined || range(4)(data.settings.skill))));
    case 4:
      return range(4)(data.settings?.skill) && GamesBoardIsles.valid(data.match, teams) && (!data.solo || teams === 2);
    case 5:
      return GamesBoardOdd.valid(data.match, teams);
    case 6:
      return GamesBoardFleet.valid(data.match, teams);
    case 7:
      return range(3)(data.settings?.level) && GamesBoardKnow.valid(data.match, teams) &&
        (data.bots === undefined || unique(data.bots) && data.bots.every(range(teams)) && data.bots.length < teams);
    case 8:
      return [0,90,180,300].includes(data.settings?.talk) && typeof data.settings.voice === "boolean" && GamesBoardMafia.valid(data.match, teams) &&
        (data.bots === undefined || unique(data.bots) && data.bots.every(range(teams)) && data.bots.length < teams);
    default: return false;
  }
}
