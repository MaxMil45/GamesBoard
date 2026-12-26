// Shared seat-covering controller for dropped phones and host-controlled cover.
// Only games that already have a computer player able to make legal moves opt in.
globalThis.GamesBoardCover = (() => {
  // Wait this long with no heartbeat before covering a dropped phone seat.
  // Phones ping every 5 s, so 20 s ignores brief Wi-Fi flickers and quick reloads.
  const COVER_DELAY_MS = 20000;
  // The TV names a silent phone sooner, after two missed pings, so the host knows why a turn is slow.
  const MISSING_SECONDS = 10;
  // Games whose existing AI can legally cover any seat using only allowed info:
  // Oligopoly (2), The Road of Life (3), Risky Isles (4), Battlefleet (6), You Know (7), Mafia (8).
  // Excluded: Codewords (0, no AI), Trivial Chase (1, no AI), Guess Which (5, AI cannot pick/answer/flip).
  const SUPPORTED_GAMES = [2, 3, 4, 6, 7, 8];

  const supported = gameId => SUPPORTED_GAMES.includes(gameId);

  let session = null;
  let gameId = -1;
  let busy = false;
  let seats = [];          // Latest GET /seats payload: [{ seat, name, claim, online, away }]
  const known = new Map(); // 0-based seat -> { seat, name, claim, online, away }
  const auto = new Set();  // 0-based seats covered automatically because phone dropped
  const manual = new Set();// 0-based seats covered by host by hand
  const suppressed = new Set(); // 0-based seats host uncovered while still offline
  const active = new Set();// 0-based seats currently committed as covered (never changes while busy)
  const ever = new Set();  // 0-based seats that were covered at any point in this match
  let onChange = null;
  // A phone that locked itself looks just like one that left, so its player gets a moment to wake it
  // before the computer takes their turn. After missing two in a row, the computer plays straight away.
  const WAKE_MS = 12000, WAKE_TRIES = 2;
  const missed = new Map(); // 0-based seat -> turns missed since its phone was last here
  let turnKey = null, wakeSeats = [], wakeUntil = 0;

  function clearTurn() {
    turnKey = null;
    wakeSeats = [];
    wakeUntil = 0;
  }

  function reset(nextSession = null, nextGame = -1, changeFn = null) {
    session = nextSession;
    gameId = nextGame;
    onChange = typeof changeFn === "function" ? changeFn : null;
    busy = false;
    auto.clear();
    manual.clear();
    suppressed.clear();
    active.clear();
    ever.clear();
    missed.clear();
    clearTurn();
  }

  // Attach a running game's change handler without clearing covers already toggled for this match.
  function attach(nextSession, nextGame, changeFn) {
    if (session !== nextSession || gameId !== nextGame) {
      reset(nextSession, nextGame, changeFn);
      return;
    }
    onChange = typeof changeFn === "function" ? changeFn : null;
  }

  // Seats that nobody sits in when a match starts. The computer plays them until somebody does.
  function coverEmpty(indexes) {
    if (!isActiveMatch()) return;
    for (const index of indexes) auto.add(index);
    keepEmpty();
    if (syncActive()) onChange?.(covered());
  }
  const empty = () => [...auto].filter(i => !known.has(i));
  // Kept with the match, so that Continue covers the same seats.
  function keepEmpty() {
    if (isActiveMatch() && (session.empty || empty().length)) session.empty = empty();
  }

  function isActiveMatch() {
    return !!session && !session.completed && supported(gameId);
  }

  function desired(index) {
    return manual.has(index) || auto.has(index);
  }

  function syncActive() {
    if (busy) return false;
    let changed = false;
    const all = new Set([...active, ...auto, ...manual]);
    for (const index of all) {
      const should = isActiveMatch() && desired(index);
      if (should && !active.has(index)) {
        active.add(index);
        ever.add(index);
        changed = true;
      } else if (!should && active.has(index)) {
        active.delete(index);
        changed = true;
      }
    }
    return changed;
  }

  // Update from GET /seats: [{ seat (1-based), name, claim, online, away (seconds) }]
  function updateSeats(list, { isPermanentBot = () => false, inMatch = isActiveMatch(), maxSeats = 12 } = {}) {
    seats = Array.isArray(list) ? list : [];
    const delaySec = COVER_DELAY_MS / 1000;
    const present = new Set();
    for (const entry of seats) {
      const index = entry.seat - 1;
      if (!Number.isInteger(index) || index < 0 || index >= maxSeats) continue;
      present.add(index);
      const prev = known.get(index);
      const awaySec = Number.isFinite(entry.away) ? entry.away : (entry.online ? 0 : delaySec);
      const isAway = !entry.online || awaySec >= delaySec;
      const wasAway = prev ? (!prev.online || prev.away >= delaySec) : false;
      known.set(index, { seat: entry.seat, name: entry.name, claim: entry.claim, online: Boolean(entry.online), away: awaySec });

      if (!inMatch || !supported(gameId) || isPermanentBot(index)) {
        auto.delete(index);
        continue;
      }
      if (!isAway) {
        // Phone is connected again: clear auto-cover and any offline override.
        // If host covered it while the phone was away, hand it straight back on reconnect.
        // If host covered it while the phone was still connected, keep the host's choice.
        suppressed.delete(index);
        auto.delete(index);
        missed.delete(index);
        if (manual.has(index) && wasAway) manual.delete(index);
      } else if (!suppressed.has(index)) {
        auto.add(index);
      }
    }
    // A seat somebody left (Watch, Release or another seat) goes to the computer until somebody takes it.
    for (const index of [...known.keys()]) {
      if (!present.has(index)) {
        known.delete(index);
        if (inMatch && supported(gameId) && index < maxSeats && !isPermanentBot(index)) auto.add(index);
        else auto.delete(index);
        manual.delete(index);
        suppressed.delete(index);
        missed.delete(index);
      }
    }
    keepEmpty();
    if (syncActive()) onChange?.(covered());
  }

  // Host starts or stops covering a seat (0-based index) by hand.
  function setManual(index, cover) {
    if (!Number.isInteger(index) || index < 0 || !isActiveMatch()) return false;
    if (cover) {
      suppressed.delete(index);
      manual.add(index);
    } else {
      manual.delete(index);
      auto.delete(index);
      const info = known.get(index);
      // Keep an offline seat uncovered until its phone reconnects and drops again.
      if (info && (!info.online || info.away >= COVER_DELAY_MS / 1000)) suppressed.add(index);
    }
    keepEmpty();
    const changed = syncActive();
    if (changed) onChange?.(covered());
    return changed;
  }

  function setBusy(nextBusy) {
    const was = busy;
    busy = Boolean(nextBusy);
    if (was && !busy && syncActive()) onChange?.(covered());
  }

  function flush() {
    if (!busy && syncActive()) {
      onChange?.(covered());
      return true;
    }
    return false;
  }

  // Say whose turn it is each time a game draws. Returns how long the computer should still wait.
  // `key` names the turn, for phases where several seats act at once.
  function turn(who, key = who) {
    if (key !== turnKey) {
      clearTurn();
      turnKey = key;
      wakeSeats = [who].flat().filter(i => isCovered(i) && known.has(i) && auto.has(i) && !manual.has(i) && (missed.get(i) || 0) < WAKE_TRIES);
      for (const i of wakeSeats) missed.set(i, (missed.get(i) || 0) + 1);
      if (wakeSeats.length) wakeUntil = Date.now() + WAKE_MS;
    }
    return waking().length ? wakeUntil - Date.now() : 0;
  }
  // Seats whose players are being asked to wake their phone.
  const waking = () => Date.now() < wakeUntil ? wakeSeats.filter(isCovered) : [];

  const isCovered = index => isActiveMatch() && active.has(index);
  const covered = () => isActiveMatch() ? [...active].sort((a, b) => a - b) : [];
  const everCovered = () => isActiveMatch() ? [...ever].sort((a, b) => a - b) : [];
  const isManual = index => manual.has(index);
  const isAuto = index => auto.has(index);
  const reason = index => manual.has(index) ? "host" : auto.has(index) ? "away" : "";
  const isPendingReturn = index => active.has(index) && !desired(index);
  const info = index => known.get(index) || null;
  const seatList = () => seats;
  // Seats from the latest list whose phone has dropped out, whether or not this game can cover them.
  const missing = seatCount => seats.filter(p => p.seat <= seatCount && (!p.online || p.away >= MISSING_SECONDS)).map(p => p.seat - 1);
  const together = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names.at(-1);

  // What the TV tells the host. `gone` lists the seats from missing(), `name` turns a seat into a name,
  // and `playsOn` says whether the rest of that seat's team can carry on without it.
  function guidance(gone, name, playsOn = () => false) {
    const who = list => together(list.map(name)), phones = list => list.length > 1 ? " phones" : " phone";
    const dropped = list => who(list) + "’s" + phones(list) + " dropped out";
    const awake = waking(), lines = [];
    if (awake.length) {
      const others = gone.filter(i => !awake.includes(i));
      return who(awake) + ", wake your phone to play!" + (others.length ? " " + dropped(others) + " too." : "");
    }
    // The host can stop the computer covering a phone that is still away. Then the match waits here too.
    const helped = gone.filter(i => isActiveMatch() && !suppressed.has(i)), team = gone.filter(i => !helped.includes(i) && playsOn(i));
    const awaited = gone.filter(i => !helped.includes(i) && !team.includes(i));
    if (awaited.length) lines.push("Waiting for " + who(awaited) + ". Their" + phones(awaited) + " dropped out. Ask them to reopen the page on the same" + phones(awaited) + ".");
    if (helped.length) lines.push(dropped(helped) + ". The computer " + (helped.every(isCovered) ? "is playing for them. " : "will play for them soon. ") +
      (helped.length > 1 ? "They" : who(helped)) + " can rejoin with the same" + phones(helped) + ".");
    if (team.length) lines.push(dropped(team) + ". Their team can play on. " + (team.length > 1 ? "They" : who(team)) + " can rejoin with the same" + phones(team) + ".");
    // Seats nobody sits in, and seats the host gave to the computer while their phone was here.
    const others = covered().filter(i => !gone.includes(i));
    if (others.length && !lines.length) lines.push("Computer covering " + who(others));
    return lines.join(" ");
  }

  const awayName = index => isActiveMatch() ? (known.get(index)?.name || "") : "";

  return {
    COVER_DELAY_MS,
    WAKE_MS,
    SUPPORTED_GAMES,
    supported,
    reset,
    attach,
    coverEmpty,
    empty,
    updateSeats,
    setManual,
    setBusy,
    flush,
    turn,
    waking,
    isCovered,
    covered,
    everCovered,
    isManual,
    isAuto,
    reason,
    isPendingReturn,
    info,
    seatList,
    awayName,
    missing,
    guidance,
  };
})();
