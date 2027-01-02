// Battlefleet controls: placement, firing, the computer's turns, private fleets for two teams,
// phone relay support and the flat fallback. Rules are in engine.js, content in board-data.js.

function seaPreferences() {
  const level = Number(localStorage.getItem("battlefleet:level") ?? 1);
  return {
    level: [0, 1, 2].includes(level) ? level : 1,
    salvo: localStorage.getItem("battlefleet:salvo") === "1",
    bombs: localStorage.getItem("battlefleet:bombs") === "1",
    fair: localStorage.getItem("battlefleet:fair") !== "0",
    confirm: localStorage.getItem("battlefleet:confirm") === "1",
  };
}

// Intro buttons and settings. Everything chosen here is copied into the match when it starts.
function seaSetup() {
  const D = BattlefleetData;
  const prefs = seaPreferences();
  const change = (key, value) => {
    localStorage.setItem("battlefleet:" + key, value);
    intro(6);
  };
  return (
    row(
      btn("Computer · " + D.levels[prefs.level].name, () => change("level", (prefs.level + 1) % 3)) +
        btn("Salvo · " + (prefs.salvo ? "On" : "Off"), () => change("salvo", prefs.salvo ? "0" : "1")) +
        (prefs.salvo ? btn("Fair start · " + (prefs.fair ? "On" : "Off"), () => change("fair", prefs.fair ? "0" : "1")) : "") +
        btn("Special bombs · " + (prefs.bombs ? "On" : "Off"), () => change("bombs", prefs.bombs ? "0" : "1")) +
        btn("Confirm shots · " + (prefs.confirm ? "On" : "Off"), () => change("confirm", prefs.confirm ? "0" : "1"))
    ) +
    "<small>" +
    safeText(D.levels[prefs.level].note) +
    ". Salvo: each turn fires one shot per ship you still have afloat. " +
    (prefs.salvo && prefs.fair ? "Fair start: whoever fires first gets only three shots in their opening turn. " : "") +
    (prefs.bombs ? "Special bombs: each side gets one big blast, one torpedo and one sonar. " : "") +
    "In two-team games each team places its fleet on its own phone (or privately on this screen) and the TV only shows the shot boards.</small>"
  );
}

function sea() {
  const F = GamesBoardFleet;
  const D = BattlefleetData;
  const session = s;
  const ai = teams === 1;
  const prefs = seaPreferences();

  if (!s.match) {
    s.match = F.create({ mode: ai ? "ai" : "teams", level: prefs.level, salvo: prefs.salvo, fair: prefs.fair, bombs: prefs.bombs, random: gameRandom });
  }

  let g = s.match;
  let table = null;
  let busy = false;
  let timer = 0;
  let resultReady = g.phase === "over";
  let message = "";
  let lastPlacing = g.placing;
  let selected = F.fleetStatus(g, g.placing).findIndex(ship => !ship.placed);
  let horizontal = true;
  let cursor = -1;
  let pending = -1;
  let peekStep = 0; // teams: 0 hidden, 1 asking everyone else to look away, 2 fleet shown on screen
  let peekSide = -1;
  let flat = null;
  let past = g; // what every screen may show while a shell is still in the air
  let bomb = ""; // the special bomb picked on this screen, if any
  let incoming = null; // that shell: who fired it and where
  let here = false; // a team with a phone has asked for the controls on this screen instead

  const confirmShots = prefs.confirm;
  const name = side => (ai ? (side === 0 ? D.humanName : D.aiName) : player(side));
  const isReady = side => g.phase !== "place" || Boolean(g.ready?.[side]) || (!g.ready && side < g.placing);
  // A side that plays on its phone does not need a second set of controls on the TV.
  const onPhone = side => !here && (Boolean(phoneNames[side]) || isCovered(side));
  const automated = () => g.phase === "battle" && (ai ? g.current === 1 : isCovered(g.current));
  const coverPlace = () => !ai && g.phase === "place" ? ([0, 1].find(side => isCovered(side) && !isReady(side)) ?? -1) : -1;
  const shooter = () => g.current;
  // Where fleets are visible on this screen: always for a single player, only on request for teams.
  const fleetVisible = () => ai || peekStep === 2;

  const lifetime = new MutationObserver(() => {
    if (s !== session || (table && !table.canvas.isConnected)) {
      lifetime.disconnect();
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      table?.dispose();
    }
  });

  let cutShort = null; // finishes a shot whose picture stopped halfway
  function fallback() {
    const ending = cutShort;
    table?.dispose();
    table = null;
    if (ending) return ending();
    busy = false;
    GamesBoardCover.setBusy(false);
    if (s === session) render();
  }
  GamesBoardCover.attach(session, game, () => {
    if (s !== session || s.completed) return;
    clearTimeout(timer);
    timer = 0;
    if (peekStep && isCovered(peekSide)) {
      peekStep = 0;
      peekSide = -1;
    }
    render();
  });

  try {
    table = battlefleetTable(g.mode, onCell, fallback);
  } catch (error) {
    console.warn("Battlefleet is using the flat board", error);
  }
  lifetime.observe($, { childList: true });

  // ---- Phones ----

  companion = {
    session,
    together: () => !ai && g.phase === "place",
    open(side) {
      if (busy || GamesBoardBeat.holding(s) || side > (ai ? 0 : 1) || playsAsBot(side)) return [];
      if (g.phase === "battle") return side === g.current ? ["fire"] : [];
      if (g.phase !== "place" || isReady(side)) return [];
      return F.fleetComplete(g.sides[side].ships) ? ["place", "shuffle", "ready"] : ["place", "shuffle"];
    },
    // place: ship * 1000 + square * 10 + 1 if it lies across. fire: shots so far * 100 + square,
    // so a late tap from an earlier turn is ignored. A special bomb adds its number (from 1) * 100000.
    act(side, kind, value) {
      if (!this.open(side).includes(kind)) return;
      if (kind === "fire") {
        const kind = D.bombs[Math.floor(value / 100000) - 1]?.id, at = value % 100;
        if (Math.floor(value % 100000 / 100) !== F.moves(g) || value >= 100000 && !F.bombsLeft(g, side).includes(kind)) return;
        if (!kind && F.shotsOf(g, side).includes(at)) return;
        cursor = at;
        act({ type: "fire", cell: at, ...(kind ? { bomb: kind } : {}) });
        return;
      }
      if (kind === "place") {
        const move = { ship: Math.floor(value / 1000), cell: Math.floor(value / 10) % 100, horizontal: value % 10 === 1 };
        // Checked here so that a bad drop never puts a message, or a ship's position, on the TV.
        if (!F.canPlace(g.sides[side].ships, move.ship, move.cell, move.horizontal).ok) return broadcast();
        act({ type: "place", side, ...move });
      } else if (kind === "shuffle") act({ type: "shuffle", side, fleet: F.randomFleet(gameRandom) });
      else act({ type: "ready", side });
    },
    view(side) {
      const at = busy ? past : g, foe = 1 - side, shot = !busy && lastShot(), special = !busy && F.lastBomb(at);
      return {
        kind: "fleet", phase: at.phase, mine: this.open(side).length > 0, busy, ready: isReady(side), foeReady: isReady(foe),
        me: { name: name(side), color: D.sides[side].color }, foe: { name: ai ? D.aiName : name(foe), color: D.sides[foe].color },
        rows: F.fleetRows(at, side), target: F.targetView(at, side).join(""), shots: F.moves(at),
        bombs: at.bombs ? D.bombs.map((b, k) => ({ value: k + 1, id: b.id, name: b.name, icon: b.icon, note: b.note, left: F.bombsLeft(at, side).includes(b.id) })) : [],
        scans: F.scans(at, side),
        ships: F.fleetStatus(at, side).map(({ name, length, cells, sunk }) =>
          ({ name, length, sunk, cell: cells[0] ?? -1, across: cells.length ? cells[1] - cells[0] === 1 : true })),
        foes: F.fleetStatus(at, foe).map(({ name, length, sunk }) => ({ name, length, sunk })),
        left: at.salvo && at.phase === "battle" && at.current === side ? at.left : 0,
        last: special ? { mine: special.side === side, cell: special.cell, square: F.label(special.cell), cells: special.cells,
          bomb: D.bombs.find(b => b.id === special.kind).name, sonar: special.kind === "sonar", found: special.found || 0, hits: special.hits,
          result: special.sunk.length ? "sunk" : special.hits ? "hit" : "miss",
          ship: special.sunk.length ? special.sunk.join(" and ") : special.side === side ? "" : (special.struck || []).join(" and ") } : shot ? { mine: shot.side === side, cell: shot.cell, square: F.label(shot.cell), result: shot.result,
          ship: shot.side === side ? (shot.result === "sunk" ? shot.name : "") : at.sides[side].ships.map((ship, k) => ship?.cells.includes(shot.cell) ? D.ships[k].name : "").join("") } : null,
      };
    },
  };

  // ---- Actions ----

  function act(action) {
    if (busy || s !== session) return;
    const res = F.apply(g, action);
    const bad = res.events.find(e => e.type === "invalid");
    if (bad) {
      message = bad.reason;
      sound("miss");
      render();
      return;
    }
    past = g;
    g = s.match = res.state;
    s.step++;
    message = "";
    pending = -1;
    const shots = res.events.filter(e => e.type === "shot");
    const special = res.events.find(e => e.type === "bomb");
    if (special) bomb = "";
    // The gun fires now. Whether it hit is only heard, and shown, when the shell comes down.
    const land = shot => {
      sfx(shot.result === "miss" ? "splash" : shot.result === "sunk" ? "sink" : "boom");
      if (shot.result === "miss" || s !== session) return;
      const color = D.sides[shot.side].color, sunk = shot.result === "sunk";
      fireball(sunk);
      if (sunk) GamesBoardParty.callout("Sunk!", (ai ? (shot.side ? "The Computer got your " : "You got the ") : name(shot.side) + " got the ") + shot.name, color, { ms: 2300, after: 450 });
      else GamesBoardParty.callout("Hit!", F.label(shot.cell), "#ffb347", { ms: 1300 });
    };
    const ping = () => {
      sfx("sonar");
      GamesBoardParty.callout(String(special.found), "Sonar at " + F.label(special.cell) + " · " + (special.found === 1 ? "ship square" : "ship squares") + " nearby", "#7dffc8", { ms: 2300 });
    };
    if (table && (shots.length || special)) {
      busy = true;
      GamesBoardCover.setBusy(true);
      incoming = special || shots[0];
      if (shots.length) sfx("shell");
      if (special && shots.length) GamesBoardParty.callout(D.bombs.find(b => b.id === special.kind).name + "!", name(special.side), D.sides[special.side].color, { ms: 900, minor: true });
      render();
      const started = performance.now();
      const finish = () => {
        cutShort = null;
        busy = false;
        GamesBoardCover.setBusy(false);
        if (s !== session) return;
        if (g.phase === "over" && performance.now() - started < 50) {
          resultReady = true; // reduced motion: nothing to wait for
          render();
        } else if (g.phase === "over") {
          timer = setTimeout(() => {
            resultReady = true;
            if (s === session) render();
          }, 1100);
          render();
        } else {
          tell(shots, special, action);
          render();
        }
      };
      // A bomb lands square by square, quicker after the first.
      let landed = 0;
      // The result is still called out and told when the flat board takes over in the middle of it.
      cutShort = () => {
        const left = shots.slice(landed), best = left.find(shot => shot.result === "sunk") || left.find(shot => shot.result === "hit") || left[0];
        if (best) land(best);
        else if (!shots.length && !landed) ping();
        finish();
      };
      const next = k => {
        if (s !== session || !cutShort) return;
        if (k >= shots.length) return finish();
        table.playShot(shots[k], g, () => { landed = k + 1; land(shots[k]); }, () => (k + 1 < shots.length ? setTimeout(next, 0, k + 1) : finish()), k > 0);
      };
      if (shots.length) next(0);
      else table.playPing(special, () => { landed = 1; ping(); }, finish);
    } else {
      if (shots.length) land(shots.find(shot => shot.result === "sunk") || shots.find(shot => shot.result === "hit") || shots[0]);
      else if (special) ping();
      if (g.phase === "over") resultReady = true;
      else tell(shots, special, action);
      render();
    }
  }
  // What the shot did, in words, before the other side answers.
  let volley = [];
  function tell(shots, special, action) {
    if (g.phase !== "battle" || !shots.length && !special) return;
    const side = past.current, foe = 1 - side, sunk = shots.filter(shot => shot.result === "sunk"), who = name(side), them = ai && foe ? D.aiName : name(foe);
    volley.push(...shots);
    const turned = g.current !== side, afloat = F.fleetStatus(g, foe).filter(ship => !ship.sunk).length;
    const hits = volley.filter(shot => shot.result !== "miss").length;
    if (!turned && !sunk.length) return;
    const first = special ? who + " used the " + D.bombs.find(b => b.id === special.kind).name + " on " + F.label(special.cell) + "." :
      volley.length > 1 ? who + " fired " + volley.length + " shots." : who + " fired at " + F.label(volley[0].cell) + ".";
    const last = sunk.length ? "Sunk! " + them + " lost the " + sunk.map(shot => shot.name).join(" and the ") + ". " + afloat + (afloat === 1 ? " ship" : " ships") + " left." :
      special?.kind === "sonar" ? special.found + (special.found === 1 ? " ship square" : " ship squares") + " nearby." :
      hits ? (volley.length > 1 ? hits + (hits === 1 ? " hit!" : " hits!") : "It’s a hit!") : "Splash! Nothing but water.";
    if (turned) volley = [];
    GamesBoardBeat.play({ session, size:sunk.length ? "big" : hits || special ? "turn" : "short", icon:sunk.length ? "🌊" : hits ? "💥" : special?.kind === "sonar" ? "📡" : "💦", who, color:D.sides[side].color,
      lines:[first, last], next:!turned ? "" : (ai && g.current ? D.aiName : name(g.current)) + ", take aim!", nextColor:D.sides[g.current].color, done:render });
  }

  // The whole TV lights up: a flash, a shockwave and flying fire. A sinking is bigger and lasts longer.
  function fireball(sunk) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelector(".bf-fireball")?.remove();
    const layer = document.createElement("div");
    layer.className = "bf-fireball" + (sunk ? " sunk" : "");
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = "<b></b><i></i><i></i>" + Array.from({ length: sunk ? 22 : 12 }, (_, k) =>
      `<u style="--a:${Math.round(k * 360 / (sunk ? 22 : 12))}deg;--far:${22 + k * 7 % 26}vw;--wait:${k % 4 * 40}ms"></u>`).join("");
    document.body.append(layer);
    setTimeout(() => layer.remove(), sunk ? 2200 : 1100);
  }

  function aiShot() {
    timer = 0;
    if (s !== session || s.completed || busy || !automated()) return;
    const action = F.chooseAction(g, g.current, gameRandom);
    if (action.cell >= 0) {
      cursor = action.cell;
      act(action);
    }
  }
  function aiPlace() {
    timer = 0;
    if (s !== session || s.completed || busy) return;
    const side = coverPlace();
    if (side < 0) return;
    if (!F.fleetComplete(g.sides[side].ships)) {
      g = s.match = F.apply(g, { type: "shuffle", side, fleet: F.randomFleet(gameRandom) }).state;
      s.step++;
    }
    act({ type: "ready", side });
  }

  function placeAt(cell) {
    if (busy || g.phase !== "place") return;
    if (selected < 0) {
      message = "All ships are placed. Pick a ship to move it, or start the battle.";
      render();
      return;
    }
    const ship = selected;
    act({ type: "place", ship, cell, horizontal });
    if (message) return;
    const next = F.fleetStatus(g, g.placing).findIndex(entry => !entry.placed);
    selected = next;
    // Two teams share this screen, so it only says where a ship went when its fleet is on show.
    message = D.ships[ship].name + " placed" + (fleetVisible() ? " at " + F.label(g.sides[g.placing].ships[ship].cells[0]) +
      "–" + F.label(g.sides[g.placing].ships[ship].cells.at(-1)) : "");
    render();
  }

  function fire(cell) {
    if (busy || g.phase !== "battle" || automated() || s.completed) return;
    act({ type: "fire", cell, ...(bomb ? { bomb } : {}) });
  }

  function onCell(boardIndex, cell) {
    if (s !== session || busy) return;
    if (g.phase === "place") {
      if (ai && boardIndex === 1) padPress(cell);
      return;
    }
    if (g.phase === "battle" && boardIndex === g.current && !automated()) padPress(cell);
  }

  function padPress(cell) {
    cursor = cell;
    if (g.phase === "place") return placeAt(cell);
    if (g.phase !== "battle" || busy || automated()) return;
    if (confirmShots) {
      pending = cell;
      render();
    } else fire(cell);
  }

  function rotate() {
    horizontal = !horizontal;
    message = "Ships now run " + (horizontal ? "across" : "down");
    render();
  }

  function setPeek(step) {
    const active = g.phase === "place" ? g.placing : g.current;
    if (step && isCovered(active)) return;
    peekStep = step;
    peekSide = step ? active : -1;
    render();
  }

  function onKey(event) {
    if (s !== session || s.completed) return window.removeEventListener("keydown", onKey);
    if (event.target.matches?.("input,textarea,select") || document.querySelector("dialog[open]")) return;
    if (event.key.toLowerCase() === "r" && g.phase === "place" && !busy) rotate();
  }
  window.addEventListener("keydown", onKey);

  // ---- Drawing ----

  const counts = side => F.counts(g, side);

  function boardSpecs() {
    const lidSpec = side => {
      const c = counts(side);
      return {
        title: ai ? "Your shots" : name(side) + " · shots",
        right: c.shots ? c.hits + "/" + c.shots + " hit" : "",
        color: D.sides[side].color,
        active: g.phase === "battle" && g.current === side,
        scans: F.scans(g, side),
      };
    };
    if (ai) {
      return [
        lidSpec(0),
        {
          title: "Your fleet",
          right: F.afloat(g, 0) + " afloat",
          color: D.sides[0].color,
          active: g.phase === "battle" && g.current === 1,
        },
      ];
    }
    return [lidSpec(0), lidSpec(1)];
  }

  function ghostFor() {
    if (g.phase !== "place" || cursor < 0 || selected < 0 || !ai) return null;
    const ships = g.sides[g.placing].ships;
    const check = F.canPlace(ships, selected, cursor, horizontal);
    if (check.ok) return { board: 1, cells: check.cells, ok: true };
    const length = D.ships[selected].length;
    const cells = [];
    for (let k = 0; k < length; k++) {
      const row = F.row(cursor) + (horizontal ? 0 : k);
      const col = F.col(cursor) + (horizontal ? k : 0);
      if (row < 10 && col < 10) cells.push(row * 10 + col);
    }
    return { board: 1, cells, ok: false };
  }

  function cursorFor() {
    if (cursor < 0 || onPhone(g.phase === "place" ? g.placing : g.current)) return null;
    if (g.phase === "place") return ai ? { board: 1, cell: cursor } : null;
    if (g.phase !== "battle") return null;
    return { board: g.current, cell: pending >= 0 ? pending : cursor };
  }

  function flatSpec() {
    const specs = boardSpecs();
    const ghost = ghostFor();
    const cur = cursorFor();
    const kinds = ai ? ["lid", "fleet"] : ["lid", "lid"];
    return {
      boards: specs.map((spec, i) => {
        const contents = fleetContents(g, kinds[i], i);
        return {
          ...spec,
          pegs: contents.pegs,
          ships: kinds[i] === "fleet" || contents.ships.length ? contents.ships : [],
          ghost: ghost && ghost.board === i ? ghost : null,
          cursor: cur && cur.board === i ? cur.cell : -1,
        };
      }),
    };
  }

  function lastShot(index = g.history.length - 1) {
    const entry = g.history[index];
    if (!entry) return null;
    const [side, cell] = entry;
    const before = F.shotsOf({ history: g.history.slice(0, index + 1) }, side);
    const res = F.resolve(g, side, cell, before);
    return { type: "shot", side, cell, result: res.result, name: res.name };
  }

  function fleetPanel(side) {
    const status = F.fleetStatus(g, side);
    const afloat = status.filter(ship => ship.placed && !ship.sunk).length;
    const own = ai && side === 0;
    const rows = status
      .map(ship => {
        const pips = Array.from({ length: ship.length }, (_, k) => {
          const hit = own ? k < ship.hits : ship.sunk;
          return `<i class="${hit ? "hit" : ""}"></i>`;
        }).join("");
        const state = ship.sunk ? "sunk" : ship.placed || g.phase === "battle" ? "" : "unplaced";
        return `<li class="${state}"><span>${safeText(ship.name)}</span><span class="bf-pips">${pips}</span></li>`;
      })
      .join("");
    const heading = ai ? (side === 0 ? "Your fleet" : "Computer fleet") : name(side) + " · " + D.sides[side].name;
    const active = (g.phase === "battle" && g.current === side) || (g.phase === "place" && g.placing === side);
    return `<section class="bf-panel bf-fleet ${active ? "bf-active" : ""}" style="--team:${D.sides[side].color}">
      <div class="bf-label"><span>${D.sides[side].symbol} ${safeText(heading)}</span><span>${afloat}/${status.length} afloat</span></div>
      <ul>${rows}</ul>
    </section>`;
  }

  function resultLine(event) {
    if (busy) return `<div class="bf-shot"><small>${safeText(name(incoming.side))} fired</small><b>${safeText(F.label(incoming.cell))} …</b></div>`;
    const special = F.lastBomb(g);
    if (special) {
      const what = D.bombs.find(b => b.id === special.kind);
      const text = special.kind === "sonar" ? special.found + (special.found === 1 ? " ship square" : " ship squares") + " near " + F.label(special.cell) :
        special.sunk.length ? "Sunk the " + special.sunk.join(" and the ") + "!" : special.hits ? special.hits + (special.hits === 1 ? " hit!" : " hits!") : "No hits";
      return `<div class="bf-shot bf-${special.sunk.length ? "sunk" : special.hits ? "hit" : "miss"}"><small>${safeText(name(special.side))} · ${what.icon} ${what.name}</small><b>${safeText(text)}</b></div>`;
    }
    if (!event) return "";
    const text = event.result === "sunk" ? `${safeText(F.label(event.cell))} · Sunk the ${safeText(event.name)}!` :
      `${safeText(F.label(event.cell))} · ${event.result === "hit" ? "Hit!" : "Miss"}`;
    return `<div class="bf-shot bf-${event.result}"><small>${safeText(name(event.side))} fired</small><b>${text}</b></div>`;
  }

  function logPanel() {
    const lines = [];
    for (let i = g.history.length - 1; i >= 0 && lines.length < 5; i--) {
      const event = lastShot(i);
      lines.push(`<div class="bf-${event.result}"><span>${safeText(name(event.side))}</span> ${safeText(F.resultText(event))}</div>`);
    }
    return `<section class="bf-panel bf-log"><div class="bf-label">Shot log</div>${
      lines.join("") || "<div>No shots fired yet.</div>"
    }</section>`;
  }

  function privateMap() {
    if (ai || peekStep !== 2 || isCovered(peekSide)) return "";
    const rows = F.fleetRows(g, peekSide);
    const cells = ["<i></i>"];
    for (let c = 1; c <= 10; c++) cells.push(`<b>${c}</b>`);
    rows.forEach((row, r) => {
      cells.push(`<b>${D.letters[r]}</b>`);
      [...row].forEach(ch => cells.push(`<i class="c-${ch}"></i>`));
    });
    return `<section class="bf-panel bf-private" data-tv style="--team:${D.sides[peekSide].color}">
      <div class="bf-label"><span>${safeText(name(peekSide))} · private fleet</span><span>Look away!</span></div>
      <div class="bf-map">${cells.join("")}</div>
      ${btn("Hide fleet", () => setPeek(0), "primary")}
    </section>`;
  }

  function peekControls() {
    if (ai) return "";
    const who = g.phase === "place" ? g.placing : g.current;
    if (isCovered(who)) return "";
    if (peekStep === 1) {
      return `<div class="bf-peek" data-tv>
        <div class="bf-warn">Everyone except ${safeText(name(who))}: look away from the screen.</div>
        ${btn("Show fleet now", () => setPeek(2), "primary")}${btn("Cancel", () => setPeek(0))}
      </div>`;
    }
    if (peekStep === 2) return "";
    return `<div class="bf-peek" data-tv>${btn("Show my fleet on this screen", () => setPeek(1))}
      <small>Or place and check your fleet privately on your phone.</small></div>`;
  }

  function shipButtons() {
    const status = F.fleetStatus(g, g.placing);
    return status
      .map(ship =>
        btn(
          `${ship.name} · ${ship.length}${ship.placed ? " ✓" : ""}`,
          () => {
            selected = ship.index;
            message = "Tap a square for the " + ship.name + "'s " + (horizontal ? "left end" : "top end");
            render();
          },
          selected === ship.index ? "primary" : "",
        ),
      )
      .join("");
  }

  function pad() {
    const view = g.phase !== "place" ? F.targetView(g, g.current) : null;
    const taken = g.phase === "place" && fleetVisible() ? F.occupancy(g.sides[g.placing].ships) : null;
    const blocked = busy || s.completed || g.phase === "over" || (g.phase === "battle" && automated());
    const cells = [`<i></i>`];
    for (let c = 1; c <= 10; c++) cells.push(`<b class="bf-axis">${c}</b>`);
    for (let r = 0; r < 10; r++) {
      cells.push(`<b class="bf-axis">${D.letters[r]}</b>`);
      for (let c = 0; c < 10; c++) {
        const i = r * 10 + c;
        let cls = "bf-cell";
        let off = blocked;
        if (view) {
          const v = view[i];
          if (v) {
            cls += v === 1 ? " miss" : v === 2 ? " hit" : " hit sunk";
            off = !bomb;
          }
          if (bomb && cursor >= 0 && F.bombArea(bomb, cursor).includes(i)) cls += " bf-area";
          if (pending === i) cls += " bf-pending";
        } else if (taken && taken[i] >= 0) cls += " bf-ship";
        cells.push(
          btn(F.label(i), () => padPress(i), cls, off).replace("<button", `<button data-cell="${i}" aria-label="${F.label(i)}"`),
        );
      }
    }
    return `<div class="bf-pad">${cells.join("")}</div>`;
  }

  function bombButtons() {
    if (!g.bombs || g.phase !== "battle") return "";
    const ready = F.bombsLeft(g, g.current);
    return `<div class="bf-ships bf-bombs">` + D.bombs.map(b => btn(b.icon + " " + b.name + (ready.includes(b.id) ? "" : " ✓"), () => {
      bomb = bomb === b.id ? "" : b.id;
      message = bomb ? b.note + "." : "";
      render();
    }, bomb === b.id ? "primary" : "", busy || !ready.includes(b.id))).join("") + "</div>";
  }

  const left = n => n + (n === 1 ? " shot" : " shots") + " left this turn";

  function actionPanel() {
    const side = g.phase === "place" ? g.placing : g.current;
    const color = D.sides[side].color;
    const notice = message ? `<div class="bf-note" role="alert">${safeText(message)}</div>` : "";
    if (!ai && isCovered(side)) {
      return `<section class="bf-panel bf-action bf-remote" style="--team:${color}">
        <h2>Computer covering ${safeText(player(side))}</h2>
        <p>${busy ? "Shell in the air…" : g.phase === "place" ? "Finishing fleet placement secretly." : "Choosing the next shot…"}</p>
      </section>`;
    }
    if (onPhone(side) && !automated()) {
      const rows = [0, 1].slice(0, ai ? 1 : 2).map(k => {
        const placed = F.fleetStatus(g, k).filter(ship => ship.placed).length;
        return `<li style="--team:${D.sides[k].color}"><b>${safeText(ai ? player(0) : name(k))}</b><span>${isReady(k) ? "Ready" : placed + " of 5 placed"}</span></li>`;
      }).join("");
      return `<section class="bf-panel bf-action bf-remote" style="--team:${color}">
        <h2>${g.phase === "place" ? "Hide your ships" : safeText(player(side)) + " is aiming"}</h2>
        <p>${busy ? "Shell in the air…" : g.phase === "place" ? "Drag them into place on your phone." : g.salvo ? left(g.left) : "Pick a square on your phone, then fire."}</p>
        ${g.phase === "place" ? `<ul>${rows}</ul>` : ""}
        <div data-tv>${btn("Use this screen instead", () => { here = true; render(); })}</div>
      </section>`;
    }
    if (g.phase === "place") {
      const ready = F.fleetComplete(g.sides[g.placing].ships);
      const last = !ai && !isReady(1 - side) ? "Ready · hand over" : "Start battle";
      const hint = selected < 0
        ? "Fleet in position. Pick a ship to move it."
        : `${D.ships[selected].name} (${D.ships[selected].length}): pick its ${horizontal ? "left" : "top"} square, then rotate if needed.`;
      return `<section class="bf-panel bf-action" style="--team:${color}">
        <div class="bf-label"><span>${D.sides[side].symbol} ${safeText(ai ? "Place your fleet" : name(side) + " places")}</span><span>Setup</span></div>
        <div class="bf-prompt">${safeText(hint)}</div>
        ${notice}
        <div class="bf-ships">${shipButtons()}</div>
        <div class="bf-controls">
          ${btn("Rotate · " + (horizontal ? "Across" : "Down"), rotate)}
          ${btn("Shuffle", () => { selected = -1; act({ type: "shuffle", fleet: F.randomFleet(gameRandom) }); })}
          ${btn("Clear", () => { selected = 0; act({ type: "clear" }); })}
          ${btn(last, () => { peekStep = 0; peekSide = -1; act({ type: "ready" }); }, "primary bf-ready", !ready)}
        </div>
        ${pad()}
        ${peekControls()}
      </section>`;
    }
    const who = automated() ? "Computer is firing…" : ai ? "Your shot" : name(side) + " fires";
    const volley = g.salvo ? "Salvo · " + left(g.left) : "One shot per turn";
    const confirm = confirmShots
      ? btn(pending >= 0 ? (bomb ? D.bombs.find(b => b.id === bomb).name : "Fire") + " at " + F.label(pending) : "Choose a square", () => fire(pending), "primary", pending < 0 || busy)
      : "";
    return `<section class="bf-panel bf-action" style="--team:${color}">
      <div class="bf-label"><span>${D.sides[side].symbol} ${safeText(who)}</span><span>${safeText(volley)}</span></div>
      <div class="bf-prompt">${busy ? "Shell in the air…" : automated() ? "Wait for the Computer's shot." : "Tap a square on the grid, or use the arrow keys and Enter."}</div>
      ${notice}${automated() ? "" : bombButtons()}${confirm}
      ${pad()}
      ${peekControls()}
    </section>`;
  }

  function banner() {
    const side = g.phase === "place" ? g.placing : g.current;
    const color = D.sides[side];
    let text;
    if (g.phase === "place") {
      text = ai
        ? `<em>${color.symbol} Setup</em> Place your fleet · ${F.fleetStatus(g, 0).filter(x => x.placed).length}/5 ships in position`
        : `<em>${color.symbol} ${safeText(name(side))}</em> ${phoneNames[0] && phoneNames[1] && !here ? "and " + safeText(name(1 - side)) + " are hiding their fleets" : "places a fleet in secret"}`;
    } else if (automated()) {
      text = `<em>■ Computer</em> is taking aim${g.salvo ? " · " + g.left + " shots" : ""}`;
    } else {
      text = `<em>${color.symbol} ${safeText(name(side))}</em> ${ai ? "fire when ready" : "to fire"}${g.salvo ? " · " + g.left + " " + (g.left === 1 ? "shot" : "shots") + " left" : ""}`;
    }
    return `<div class="bf-banner" style="--team:${color.color};--ink:${color.ink}" aria-live="polite">${text}</div>`;
  }

  function finishMatch() {
    const w = g.winner;
    const headline = ai
      ? w === 0 ? "Victory! You sank the whole Computer fleet" : "Defeat. The Computer sank your fleet"
      : `${D.sides[w].symbol} ${safeText(name(w))} (${D.sides[w].name}) wins!`;
    const stat = side => {
      const c = counts(side);
      return `${safeText(name(side))}: ${c.hits} hits from ${c.shots} shots (${c.shots ? Math.round((100 * c.hits) / c.shots) : 0}%)`;
    };
    const reveal = side => {
      const rows = F.fleetRows(g, side);
      return `<div class="bf-reveal"><b>${safeText(ai ? (side === 0 ? "Your fleet" : "Computer fleet") : name(side) + " fleet")}</b>
        <div class="bf-map bf-mini">${rows.map(r => [...r].map(ch => `<i class="c-${ch}"></i>`).join("")).join("")}</div></div>`;
    };
    try {
      const achievements = JSON.parse(localStorage.getItem("gamesboard:achievements") || "{}");
      achievements.matches = (achievements.matches || 0) + 1;
      achievements.games = { ...(achievements.games || {}), 6: ((achievements.games || {})[6] || 0) + 1 };
      if (ai && w === 0) achievements.soloWins = (achievements.soloWins || 0) + 1;
      localStorage.setItem("gamesboard:achievements", JSON.stringify(achievements));
    } catch {}
    end(
      `${headline}</h2><div class="bf-result"><p><b>${stat(0)} · ${stat(1)}</b></p>` +
        `<div class="bf-reveals">${reveal(0)}${reveal(1)}</div></div><h2>`,
      undefined,
      [w],
    );
  }

  // While a shell is in the air the screen keeps to what was known before it was fired.
  function render() {
    const live = g;
    if (busy) g = past;
    try {
      paintScreen();
    } finally {
      g = live;
    }
  }
  function paintScreen() {
    actions = [];
    if (g.phase === "over" && !busy && resultReady) return finishMatch();
    const active = g.phase === "place" ? g.placing : g.current;
    if (peekSide >= 0 && peekSide !== active) {
      peekStep = 0;
      peekSide = -1;
    }
    if (g.phase === "place" && lastPlacing !== g.placing) {
      lastPlacing = g.placing;
      selected = F.fleetStatus(g, g.placing).findIndex(ship => !ship.placed);
    }
    const focused = document.activeElement;
    const focusIndex = Math.max(1, [...$.querySelectorAll("button:enabled")].indexOf(focused));
    const onPad = focused?.dataset?.cell !== undefined;
    turn = ai ? 0 : g.phase === "place" ? g.placing : g.current;
    score = ai ? [F.afloat(g, 0)] : [F.afloat(g, 0), F.afloat(g, 1)];
    if (g.phase === "battle" && cursor < 0) cursor = 44;

    const toss = g.phase === "battle" && !F.moves(g)
      ? `<div class="bf-note">Coin toss: ${name(g.starter) === "You" ? "You fire" : safeText(name(g.starter)) + " fires"} first.</div>` : "";
    const last = lastShot();
    const both = [0, 1].map(fleetPanel).join("");
    draw(`<section class="bf-scene">
      <div class="bf-stage"></div>
      ${banner()}
      <aside class="bf-left">
        ${privateMap()}
        ${both}
        ${logPanel()}
      </aside>
      <aside class="bf-right">${actionPanel()}</aside>
      <div class="bf-callout" aria-live="polite">${resultLine(last)}${toss}</div>
    </section>`, focusIndex);

    const stage = $.querySelector(".bf-stage");
    const spec = { state: g, boards: boardSpecs(), ghost: ghostFor(), cursor: cursorFor() };
    if (table) {
      table.canvas.setAttribute("aria-label", "Battlefleet ocean boards. Select a square to place a ship or fire.");
      stage.append(table.canvas);
      if (!busy) table.update(spec);
    } else {
      flat = fleetFlat(flatSpec(), (board, cell) => onCell(board, cell), flat || undefined);
      stage.append(flat);
    }

    $.querySelectorAll(".bf-pad button[data-cell]").forEach(button => {
      button.onmouseenter = button.onfocus = () => {
        const cell = Number(button.dataset.cell);
        if (cursor === cell) return;
        cursor = cell;
        if (bomb) $.querySelectorAll(".bf-pad button[data-cell]").forEach(b => b.classList.toggle("bf-area", F.bombArea(bomb, cell).includes(Number(b.dataset.cell))));
        if (table && !busy) table.update({ state: g, boards: boardSpecs(), ghost: ghostFor(), cursor: cursorFor() });
        else if (!table && flat) fleetFlat(flatSpec(), (board, c) => onCell(board, c), flat);
      };
    });
    if (g.phase === "battle" || onPad) focusPad();
    const waiting = busy || GamesBoardBeat.holding(s), hold = waiting || g.phase !== "battle" ? 0 : coverWait(g.current);
    if (automated() && !waiting && !timer) timer = setTimeout(aiShot, hold + GamesBoardBeat.think(850));
    else if (coverPlace() >= 0 && !busy && !timer) timer = setTimeout(aiPlace, 850);
  }

  // Keep remote focus near the last square used, even after neighbouring squares are taken.
  function focusPad() {
    if (cursor < 0 || busy) return;
    const buttons = [...$.querySelectorAll(".bf-pad button[data-cell]:enabled")];
    if (!buttons.length) return;
    const dist = b => {
      const cell = Number(b.dataset.cell);
      return Math.abs(F.row(cell) - F.row(cursor)) + Math.abs(F.col(cell) - F.col(cursor));
    };
    buttons.sort((a, b) => dist(a) - dist(b));
    buttons[0].focus({ preventScroll: true });
  }

  render();
}
