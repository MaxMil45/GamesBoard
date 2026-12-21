// Battlefleet controls: placement, firing, the computer's turns, private fleets for two teams,
// phone relay support and the flat fallback. Rules are in engine.js, content in board-data.js.

function seaPreferences() {
  const level = Number(localStorage.getItem("battlefleet:level") ?? 1);
  return {
    level: [0, 1, 2].includes(level) ? level : 1,
    salvo: localStorage.getItem("battlefleet:salvo") === "1",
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
    row(btn("Play the Computer", () => start(1), "primary") + btn("Two teams", () => start(2))) +
    row(
      btn("Computer · " + D.levels[prefs.level].name, () => change("level", (prefs.level + 1) % 3)) +
        btn("Salvo · " + (prefs.salvo ? "On" : "Off"), () => change("salvo", prefs.salvo ? "0" : "1")) +
        btn("Confirm shots · " + (prefs.confirm ? "On" : "Off"), () => change("confirm", prefs.confirm ? "0" : "1"))
    ) +
    "<small>" +
    safeText(D.levels[prefs.level].note) +
    ". Salvo: each turn fires one shot per ship you still have afloat. " +
    "In two-team games each team places its fleet on its own phone (or privately on this screen) and the TV only shows the shot boards.</small>"
  );
}

// Private per-seat view for the phones: each team sees only its own fleet.
function seaDashboards(match) {
  const F = GamesBoardFleet;
  const D = BattlefleetData;
  const out = {};
  if (match.mode !== "teams") return out;
  [0, 1].forEach(side => {
    const fleet = F.fleetStatus(match, side);
    const afloat = fleet.filter(ship => ship.placed && !ship.sunk).length;
    let note;
    if (match.phase === "place") {
      const todo = fleet.filter(ship => !ship.placed).map(ship => ship.name + " (" + ship.length + ")");
      note = match.placing === side
        ? (todo.length ? "Place: " + todo.join(", ") : "Fleet ready · press Ready")
        : side < match.placing ? "Fleet ready" : "Waiting for " + D.sides[match.placing].label + " to place";
    } else {
      note = afloat + " of " + fleet.length + " ships afloat" +
        (match.phase === "battle" && match.current === side ? " · your turn" : "");
    }
    out[side + 1] = { rows: F.fleetRows(match, side), note: D.sides[side].label + " · " + note };
  });
  return out;
}

function sea() {
  const F = GamesBoardFleet;
  const D = BattlefleetData;
  const session = s;
  const ai = teams === 1;
  const prefs = seaPreferences();

  if (!s.match) {
    s.match = F.create({ mode: ai ? "ai" : "teams", level: prefs.level, salvo: prefs.salvo, random: gameRandom });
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

  const confirmShots = prefs.confirm;
  const name = side => (ai ? (side === 0 ? D.humanName : D.aiName) : D.sides[side].label);
  const automated = () => ai && g.phase === "battle" && g.current === 1;
  const shooter = () => g.current;
  // Where fleets are visible on this screen: always for a single player, only on request for teams.
  const fleetVisible = () => ai || peekStep === 2;

  const lifetime = new MutationObserver(() => {
    if (s !== session || !table?.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timer);
      table?.dispose();
    }
  });

  function fallback() {
    lifetime.disconnect();
    table?.dispose();
    table = null;
    busy = false;
    if (s === session) render();
  }

  try {
    table = battlefleetTable(g.mode, onCell, fallback);
    if (table) lifetime.observe($, { childList: true });
  } catch (error) {
    console.warn("Battlefleet is using the flat board", error);
  }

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
    g = s.match = res.state;
    s.step++;
    message = "";
    pending = -1;
    const shot = res.events.find(e => e.type === "shot");
    if (shot) sound(shot.result === "miss" ? "miss" : "hit");
    if (shot && table) {
      busy = true;
      render();
      const started = performance.now();
      table.playShot(shot, g, boardSpecs(), () => {
        busy = false;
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
        } else render();
      });
    } else {
      if (g.phase === "over") resultReady = true;
      render();
    }
  }

  function aiShot() {
    timer = 0;
    if (s !== session || s.completed || busy || !automated()) return;
    const cell = F.chooseShot(g, 1, gameRandom);
    if (cell >= 0) {
      cursor = cell;
      act({ type: "fire", cell });
    }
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
    message = D.ships[ship].name + " placed at " + F.label(g.sides[g.placing].ships[ship].cells[0]) +
      "–" + F.label(g.sides[g.placing].ships[ship].cells.at(-1));
    render();
  }

  function fire(cell) {
    if (busy || g.phase !== "battle" || automated() || s.completed) return;
    act({ type: "fire", cell });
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
    peekStep = step;
    peekSide = step ? (g.phase === "place" ? g.placing : g.current) : -1;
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
        title: ai ? "Your shots" : D.sides[side].label + " · shots",
        right: c.shots ? c.hits + "/" + c.shots + " hit" : "",
        color: D.sides[side].color,
        active: g.phase === "battle" && g.current === side,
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
    if (cursor < 0) return null;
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
    const heading = ai ? (side === 0 ? "Your fleet" : "Computer fleet") : D.sides[side].label + " · " + D.sides[side].name;
    const active = (g.phase === "battle" && g.current === side) || (g.phase === "place" && g.placing === side);
    return `<section class="bf-panel bf-fleet ${active ? "bf-active" : ""}" style="--team:${D.sides[side].color}">
      <div class="bf-label"><span>${D.sides[side].symbol} ${safeText(heading)}</span><span>${afloat}/${status.length} afloat</span></div>
      <ul>${rows}</ul>
    </section>`;
  }

  function resultLine(event) {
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
    if (ai || peekStep !== 2) return "";
    const rows = F.fleetRows(g, peekSide);
    const cells = ["<i></i>"];
    for (let c = 1; c <= 10; c++) cells.push(`<b>${c}</b>`);
    rows.forEach((row, r) => {
      cells.push(`<b>${D.letters[r]}</b>`);
      [...row].forEach(ch => cells.push(`<i class="c-${ch}"></i>`));
    });
    return `<section class="bf-panel bf-private" data-tv style="--team:${D.sides[peekSide].color}">
      <div class="bf-label"><span>${safeText(D.sides[peekSide].label)} · private fleet</span><span>Look away!</span></div>
      <div class="bf-map">${cells.join("")}</div>
      ${btn("Hide fleet", () => setPeek(0), "primary")}
    </section>`;
  }

  function peekControls() {
    if (ai) return "";
    const who = g.phase === "place" ? g.placing : g.current;
    if (peekStep === 1) {
      return `<div class="bf-peek" data-tv>
        <div class="bf-warn">Everyone except ${safeText(D.sides[who].label)}: look away from the screen.</div>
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
    const view = g.phase === "battle" ? F.targetView(g, g.current) : null;
    const taken = g.phase === "place" && fleetVisible() ? F.occupancy(g.sides[g.placing].ships) : null;
    const blocked = busy || s.completed || (g.phase === "battle" && automated());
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
            off = true;
          }
          if (pending === i) cls += " bf-pending";
        } else if (taken && taken[i] >= 0) cls += " bf-ship";
        cells.push(
          btn(F.label(i), () => padPress(i), cls, off).replace("<button", `<button data-cell="${i}" aria-label="${F.label(i)}"`),
        );
      }
    }
    return `<div class="bf-pad">${cells.join("")}</div>`;
  }

  function actionPanel() {
    const side = g.phase === "place" ? g.placing : g.current;
    const color = D.sides[side].color;
    const notice = message ? `<div class="bf-note" role="alert">${safeText(message)}</div>` : "";
    if (g.phase === "place") {
      const ready = F.fleetComplete(g.sides[g.placing].ships);
      const last = !ai && g.placing === 0 ? "Ready · hand over" : "Start battle";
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
    const left = g.left;
    const who = automated() ? "Computer is firing…" : ai ? "Your shot" : name(side) + " fires";
    const volley = g.salvo ? `Salvo · ${left} ${left === 1 ? "shot" : "shots"} left this turn` : "One shot per turn";
    const confirm = confirmShots
      ? btn(pending >= 0 ? "Fire at " + F.label(pending) : "Choose a square", () => fire(pending), "primary", pending < 0 || busy)
      : "";
    return `<section class="bf-panel bf-action" style="--team:${color}">
      <div class="bf-label"><span>${D.sides[side].symbol} ${safeText(who)}</span><span>${safeText(volley)}</span></div>
      <div class="bf-prompt">${busy ? "Shell in the air…" : automated() ? "Wait for the Computer's shot." : "Tap a square on the grid, or use the arrow keys and Enter."}</div>
      ${notice}${confirm}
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
        : `<em>${color.symbol} ${safeText(color.label)}</em> places its fleet in secret`;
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
      : `${D.sides[w].symbol} ${D.sides[w].label} (${D.sides[w].name}) wins!`;
    const stat = side => {
      const c = counts(side);
      return `${safeText(name(side))}: ${c.hits} hits from ${c.shots} shots (${c.shots ? Math.round((100 * c.hits) / c.shots) : 0}%)`;
    };
    const reveal = side => {
      const rows = F.fleetRows(g, side);
      return `<div class="bf-reveal"><b>${safeText(ai ? (side === 0 ? "Your fleet" : "Computer fleet") : D.sides[side].label + " fleet")}</b>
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
    );
  }

  function render() {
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

    const toss = g.phase === "battle" && !g.history.length
      ? `<div class="bf-note">Coin toss: ${safeText(name(g.starter))} fires first.</div>` : "";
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
      flat = fleetFlat(flatSpec(), (board, cell) => onCell(board, cell));
      stage.append(flat);
    }

    $.querySelectorAll(".bf-pad button[data-cell]").forEach(button => {
      button.onmouseenter = button.onfocus = () => {
        const cell = Number(button.dataset.cell);
        if (cursor === cell) return;
        cursor = cell;
        if (table && !busy) table.update({ state: g, boards: boardSpecs(), ghost: ghostFor(), cursor: cursorFor() });
        else if (!table) {
          const fresh = fleetFlat(flatSpec(), (board, c) => onCell(board, c));
          flat.replaceWith(fresh);
          flat = fresh;
        }
      };
    });
    if (g.phase === "battle" || onPad) focusPad();
    if (automated() && !busy && !timer) timer = setTimeout(aiShot, 850);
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
