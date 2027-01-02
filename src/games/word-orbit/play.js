// TV controls, offline key peek with confirm step, phone relay support and flat 2D fallback for Codewords.

// The chosen theme, "surprise" for a different one each match, or "custom" for a pasted pack.
function codewordsTheme() {
  const saved = localStorage.getItem("gamesboard:cw-theme");
  if (saved === "custom" && !localStorage.getItem("gamesboard:orbit-pack")) return "classic";
  if (!saved && localStorage.getItem("gamesboard:orbit-pack")) return "custom";
  return saved === "custom" || saved === "surprise" || Object.hasOwn(CodewordsThemes.modes, saved) || CodewordsThemes.ids.includes(saved) ? saved : "classic";
}

// Seconds for each clue, and again for each set of guesses. 0 is no limit.
const CODEWORDS_TIMES = [0, 60, 120, 180];
function codewordsTimer() {
  const saved = Number(localStorage.getItem("gamesboard:cw-timer"));
  return CODEWORDS_TIMES.includes(saved) ? saved : 0;
}

// Names: "" for dictionary words only, "clues" to allow them as clues, or "cards" to deal some of them too.
const CODEWORDS_NAMES = { "":"Off", clues:"As clues", cards:"Clues and cards" };
function codewordsNames() {
  const saved = localStorage.getItem("gamesboard:cw-names");
  return Object.hasOwn(CODEWORDS_NAMES, saved) ? saved : "";
}

// How many word cards are on the table.
function codewordsSize() {
  const saved = Number(localStorage.getItem("gamesboard:cw-size"));
  return GamesBoardOrbit.sizes.includes(saved) ? saved : GamesBoardOrbit.size;
}

// Every word dealt so far, oldest first. All the packs share it, so a word met in one does not turn up again in the next.
function codewordsSeen() {
  try {
    const saved = JSON.parse(localStorage.getItem("gamesboard:cw-seen"));
    // It used to be one list for each pack.
    const words = Array.isArray(saved) ? saved : Object.values(saved || {}).flat();
    return words.filter(w => typeof w === "string");
  } catch { return []; }
}

function orbitSettings() {
  const size = codewordsSize();
  const timer = codewordsTimer(), G = GamesBoardOrbit;
  const mix = localStorage.getItem("gamesboard:cw-mix") === "yes", names = codewordsNames();
  const now = codewordsTheme(), confirming = Boolean(localStorage.getItem("gamesboard:confirm"));
  const choose = id => () => {
    localStorage.setItem("gamesboard:cw-theme", id);
    intro(0);
  };
  const tile = (id, icon, name) => btn("<b><i>" + icon + "</i>" + name + "</b>", choose(id), now === id ? "on" : "");
  const writeOwn = () => {
    const text = prompt(
      "Make your own pack. Type at least 25 words or names (36 for the big board), with commas between them. Up to 22 characters each.",
      localStorage.getItem("gamesboard:orbit-pack") || ""
    );
    if (!text) return;
    const list = GamesBoardOrbit.parsePack(text);
    if (list.length < 25) return alert("That makes " + list.length + ". Please include at least 25 different words.");
    localStorage.setItem("gamesboard:orbit-pack", list.slice(0, 600).join(", "));
    choose("custom")();
  };
  const own = GamesBoardOrbit.parsePack(localStorage.getItem("gamesboard:orbit-pack") || "").length;
  const about = now === "surprise" ? "A different theme every match." : now === "custom" ? "Your own words and names. Press again to change them." + (own < size ? " Add " + (size - own) + " more to fill " + size + " cards." : "") : CodewordsThemes.of(now).about;
  return '<div class="yk-house cw-themes">' +
    ["classic", ...Object.keys(CodewordsThemes.modes), ...CodewordsThemes.ids.slice(1)].map(id => { const t = CodewordsThemes.of(id); return tile(id, t.icon, t.name); }).join("") +
    tile("surprise", "🎲", "Surprise me") +
    btn("<b><i>✏️</i>Your own" + (own ? " · " + own : "") + "</b>", writeOwn, "tv-only" + (now === "custom" ? " on" : "")) + "</div><p class=\"cw-about\">" + about + "</p>" +
    row((now !== "classic" && now !== "custom" && !CodewordsThemes.modes[now] ? btn("Mix in classic · " + (mix ? "On" : "Off"), () => {
      localStorage.setItem("gamesboard:cw-mix", mix ? "no" : "yes");
      intro(0);
    }) : "") + btn("Words · " + size, () => {
      localStorage.setItem("gamesboard:cw-size", G.sizes[(G.sizes.indexOf(size) + 1) % G.sizes.length]);
      intro(0);
    }, size !== G.size ? "on" : "") + btn("Timer · " + (timer ? timer / 60 + " min" : "Off"), () => {
      localStorage.setItem("gamesboard:cw-timer", CODEWORDS_TIMES[(CODEWORDS_TIMES.indexOf(timer) + 1) % CODEWORDS_TIMES.length]);
      intro(0);
    }, timer ? "on" : "") + btn("Names · " + CODEWORDS_NAMES[names], () => {
      const kinds = Object.keys(CODEWORDS_NAMES);
      localStorage.setItem("gamesboard:cw-names", kinds[(kinds.indexOf(names) + 1) % kinds.length]);
      intro(0);
    }, names ? "on" : "") + btn("Confirm · " + (confirming ? "On" : "Off"), () => {
      if (confirming) localStorage.removeItem("gamesboard:confirm");
      else localStorage.setItem("gamesboard:confirm", "yes");
      intro(0);
    }));
}

// Which phone took the clues. Kept out of the save, as every phone gets a new claim when the room restarts.
const giverClaims = new WeakMap();
function words() {
  const G = GamesBoardOrbit;
  const D = CodewordsData;
  const session = s;

  if (!s.match) {
    const choice = codewordsTheme(), ids = CodewordsThemes.ids;
    const fresh = ids.filter(id => id !== localStorage.getItem("gamesboard:cw-surprise"));
    const theme = choice === "surprise" ? fresh[Math.floor(gameRandom() * fresh.length)] : choice === "custom" ? "classic" : choice;
    let pack = choice === "custom" ? G.parsePack(localStorage.getItem("gamesboard:orbit-pack")) : CodewordsThemes.of(theme).words || G.source;
    // A pack of your own that is too short for the big board still fills the usual one.
    const size = choice === "custom" && pack.length < codewordsSize() ? G.size : codewordsSize();
    const seen = codewordsSeen();
    const previous = (localStorage.getItem("gamesboard:last-words") || "").split("|");
    const mixed = choice !== "custom" && theme !== "classic" && !CodewordsThemes.modes[theme] && localStorage.getItem("gamesboard:cw-mix") === "yes";
    if (mixed) {
      const topic = G.draw(pack, Math.ceil(size / 2), seen, previous, shuffle);
      const used = new Set(pack.map(w => w.toLowerCase()));
      pack = topic.concat(G.draw(G.source.filter(w => !used.has(w.toLowerCase())), size - topic.length, seen, previous, shuffle));
    }
    let starter = 0;
    if (teams === 2) {
      starter = localStorage.getItem("gamesboard:codewords-starter") === "1" ? 1 : 0;
      try {
        localStorage.setItem("gamesboard:codewords-starter", String(1 - starter));
      } catch {}
    }
    s.confirm = Boolean(localStorage.getItem("gamesboard:confirm"));
    s.timer = codewordsTimer();
    s.match = G.create({
      teams,
      starter,
      theme,
      size,
      pool: pack.length >= size ? pack : G.source,
      // Your own pack stays your own.
      names: codewordsNames() === "cards" && choice !== "custom" ? CodewordsNames.cards : undefined,
      nameClues: Boolean(codewordsNames()),
      randomise: shuffle,
      previous,
      seen,
    });
    try {
      localStorage.setItem("gamesboard:last-words", s.match.board.join("|"));
      if (choice === "surprise") localStorage.setItem("gamesboard:cw-surprise", theme);
      const board = new Set(s.match.board);
      localStorage.setItem("gamesboard:cw-seen", JSON.stringify([...seen.filter(w => !board.has(w)), ...board].slice(-8000)));
    } catch {}
  }

  let g = s.match, past = g;
  const shape = G.layout(g.board.length);
  let table = null;
  let busy = false;
  let endTimer = 0;
  if (s.draftNumber === undefined) s.draftNumber = 2;
  if (s.draftClue === undefined) s.draftClue = "";
  if (s.peekStep === undefined) s.peekStep = 0; // 0 = hidden, 1 = confirm, 2 = visible
  if (s.pendingIndex === undefined) s.pendingIndex = -1;

  // The time left is saved with the match, so a reload carries on from the same place.
  const limit = CODEWORDS_TIMES.includes(s.timer) ? s.timer * 1000 : 0;
  if (!(s.clockLeft > 0 && s.clockLeft <= limit)) s.clockLeft = limit;

  // Odd seats are the first team and even seats the second. A co-op team takes every seat.
  // One player on each team takes the clues, and only that phone is ever sent the key.
  const SEATS = CODEWORDS_SEATS;
  const teamOf = seat => g.teams === 1 ? 0 : seat % 2;
  const members = team => Array.from({ length: SEATS }, (_, i) => i).filter(i => teamOf(i) === team && phoneNames[i]);
  s.givers ||= {};
  function giverOf(team) {
    const giver = s.givers[team];
    if (!giver || !phoneNames[giver.seat]) return -1;
    // If a seat changed hands after a release, a newcomer with the same name must not inherit the key.
    const claim = giverClaims.get(giver);
    if (claim && seatClaims[giver.seat]) return seatClaims[giver.seat] === claim ? giver.seat : -1;
    // Old saves stored the raw typed name before duplicate numbering.
    if (phoneNames[giver.seat] !== giver.name && rawSeatName(giver.seat) !== giver.name) return -1;
    return giver.seat;
  }
  const phoneError = {}; // why a phone's clue was turned down, by seat
  const left = state => G.noLimit(state.clue.number) ? "no limit" : G.guessesLeft(state) + (G.guessesLeft(state) === 1 ? " guess left" : " guesses left");
  companion = {
    session,
    seats: SEATS,
    members,
    together: () => false,
    open(i) {
      if (busy || GamesBoardBeat.holding(s) || g.phase === "over") return [];
      const team = teamOf(i), giver = giverOf(team), kinds = giver < 0 ? ["lead"] : [];
      if (team !== g.current) return kinds;
      if (g.phase === "clue") return giver === i ? ["clue"] : kinds;
      // A team sharing one phone hands it round, so its clue-giver may tap for the others.
      // Every clue needs at least one guess, so stopping comes after the first card.
      return giver !== i || members(team).length === 1 ? [...kinds, "guess", ...(g.guessesUsed ? ["stop"] : [])] : kinds;
    },
    act(i, kind, value) {
      const mine = Array.isArray(value) && this.open(i).includes(kind) && value[0] === s.step;
      if (!mine) return broadcast();
      if (kind === "lead") {
        const giver = { seat: i, name: phoneNames[i] };
        giverClaims.set(giver, seatClaims[i]);
        s.givers = { ...s.givers, [teamOf(i)]: giver };
        return render();
      }
      if (kind === "clue") {
        const word = String.fromCodePoint(...value.slice(2).filter(n => n > 31 && n < 0x110000)), check = G.validateClue(g, word, value[1]);
        phoneError[i] = check.ok ? "" : check.error;
        if (!check.ok) return broadcast();
        s.draftClue = "";
        hideKey();
        return act({ type: "giveClue", word: check.word, number: check.number });
      }
      if (kind === "guess" && (!Number.isInteger(value[1]) || value[1] < 0 || value[1] >= g.board.length || g.revealed[value[1]])) return broadcast();
      hideKey();
      act(kind === "guess" ? { type: "guess", index: value[1] } : { type: "endGuessing" });
    },
    view(i) {
      const state = busy ? past : g, team = teamOf(i), giver = giverOf(team), mine = giver === i;
      return {
        kind: "codewords", step: s.step, seat: i, busy, team, teams: g.teams, current: state.current, phase: state.phase, several: members(state.current).length > 1,
        turn: state.turnNumber, round: roundOf(state), maxTurns: state.maxTurns, theme: CodewordsThemes.of(g.theme).name,
        names: Array.from({ length: g.teams }, (_, t) => player(t)), mates: members(team).filter(k => k !== i).map(k => faced(phoneNames[k], k)),
        giver: mine ? "me" : giver < 0 ? "" : faced(phoneNames[giver], giver), away: giver < 0 && s.givers[team] ? plainName(s.givers[team].seat) || s.givers[team].name : "",
        rivalGiver: g.teams === 2 && giverOf(1 - team) >= 0 ? faced(phoneNames[giverOf(1 - team)], giverOf(1 - team)) : "",
        clue: state.clue ? { word: state.clue.word, number: G.numberText(state.clue.number), left: left(state) } : null,
        left: Array.from({ length: g.teams }, (_, t) => G.teamRemaining(state, t)),
        board: state.board, revealed: state.revealed, roles: state.key.map((role, n) => mine || state.revealed[n] ? role : null),
        last: state.lastReveal ? { word: state.lastReveal.word, role: state.lastReveal.role, team: state.lastReveal.team } : null,
        error: phoneError[i] || "", moves: this.open(i),
        ...(limit && !busy && g.phase !== "over" ? { clock: { left: Math.round(s.clockLeft), total: limit, paused: clockStopped() } } : {}),
      };
    },
  };
  function hideKey() {
    s.peekStep = 0;
    s.peek = false;
  }

  // The clock waits for the news, a turning card, an open window, and a clue-giver whose phone has dropped out.
  function clockStopped() {
    return busy || GamesBoardBeat.holding(s) || Boolean(document.querySelector("dialog[open]")) ||
      g.phase === "clue" && !s.clueHere && GamesBoardCover.missing(SEATS).includes(giverOf(g.current));
  }
  // A round is one turn for each team. Each turn opens with big words in that team's colour.
  const roundOf = state => state.teams === 2 ? Math.ceil(state.turnNumber / 2) : state.turnNumber;
  function announce() {
    if (GamesBoardBeat.off() || s !== session || g.phase !== "clue") return;
    const team = D.teams[g.current], opens = g.teams === 1 || g.turnNumber % 2 === 1;
    GamesBoardParty.callout(opens ? "Round " + roundOf(g) : team.symbol + " " + team.name + "’s turn", (g.teams === 2 ? team.symbol + " " + player(g.current) + ", give" : "Give") + " a clue", team.light, { ms: 1900 });
  }
  const clockText = () => {
    const secs = Math.ceil(s.clockLeft / 1000);
    return Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
  };
  if (limit) {
    const screen = companion;
    let before = performance.now(), stopped = true, last = 99;
    const ticking = setInterval(() => {
      if (s !== session || companion !== screen || s.completed || g.phase === "over") return clearInterval(ticking);
      // A laptop that slept or a hidden tab does not use up the turn.
      const now = performance.now(), gap = Math.min(2000, now - before), still = clockStopped();
      before = now;
      if (still !== stopped) {
        stopped = still;
        if (!busy) broadcast();
      }
      if (still) return;
      s.clockLeft = Math.max(0, s.clockLeft - gap);
      const secs = Math.ceil(s.clockLeft / 1000), clock = $.querySelector(".cw-clock");
      if (clock) {
        clock.textContent = "⏱ " + clockText();
        clock.classList.toggle("soon", secs <= 10);
      }
      if (secs <= 5 && secs < last && secs > 0) sfx("hop");
      last = secs;
      if (!s.clockLeft) {
        hideKey();
        s.draftClue = "";
        sfx("wrong");
        act({ type: "timeUp" });
      }
    }, 200);
  }

  const lifetime = new MutationObserver(() => {
    if (s !== session || !table?.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(endTimer);
      endTimer = 0;
      table?.dispose();
    }
  });

  function fallback() {
    lifetime.disconnect();
    clearTimeout(endTimer);
    endTimer = 0;
    table?.dispose();
    table = null;
    busy = false;
    if (s === session) render();
  }

  try {
    table = codewordsTable(onCardPick, fallback, g.theme, g.board.length);
    if (table) lifetime.observe($, { childList: true });
  } catch (error) {
    console.warn("Codewords is using the flat board", error);
  }

  function setPeek(step) {
    if (g.phase === "over" || busy) return;
    s.peekStep = step;
    s.peek = step === 2;
    s.pendingIndex = -1;
    render();
  }

  function submitClue(overrideWord, overrideNumber) {
    if (busy || s !== session || g.phase !== "clue") return;
    const input = $.querySelector("#cw-clue-word");
    const word = overrideWord !== undefined ? overrideWord : (input ? input.value : s.draftClue);
    const num = overrideNumber !== undefined ? overrideNumber : s.draftNumber;
    s.draftClue = String(word ?? "");
    const check = G.validateClue(g, word, num);
    if (!check.ok) {
      s.clueError = check.error;
      if (typeof sound === "function") sound("miss");
      render();
      return;
    }
    s.clueError = "";
    s.draftClue = "";
    hideKey();
    s.pendingIndex = -1;
    act({ type: "giveClue", word: check.word, number: check.number });
  }

  function onCardPick(index) {
    if (busy || GamesBoardBeat.holding(s) || s !== session || g.phase !== "guess" || s.peek) return;
    if (g.revealed[index]) return;
    if (s.confirm) {
      s.pendingIndex = index;
      render();
      return;
    }
    act({ type: "guess", index });
  }

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session) return;
    const res = G.apply(g, action);
    GamesBoardParty.hush();
    past = g;
    g = s.match = res.state;
    // A fresh clock for every clue and every set of guesses, but not for each card.
    if (g.phase !== past.phase || g.turnNumber !== past.turnNumber) s.clockLeft = limit;
    s.step++;
    s.pendingIndex = -1;
    s.clueError = "";
    s.clueHere = false;

    const revealEv = res.events.find(e => e.type === "reveal");
    // Nobody hears or reads what the card was until it has turned over.
    const turned = () => {
      if (s !== session) return;
      const own = revealEv.outcome === "own", loss = revealEv.role === "loss", who = player(past.current);
      sfx(loss ? "blackout" : own ? "found" : "wrong");
      if (loss) GamesBoardParty.callout("Blackout!", who + " touched " + revealEv.word, "#ff5c5c", { ms: 1700, after: 650 });
      else if (own) GamesBoardParty.callout("Agent found!", revealEv.word, D.teams[past.current].light, { ms: 1200, minor: true });
      else if (typeof revealEv.role === "number") GamesBoardParty.callout("Wrong team!", revealEv.word + " helps the other side", D.teams[revealEv.role].light, { ms: 1500, minor: true });
    };

    if (table && revealEv) {
      busy = true;
      sfx("hush");
      render();
      table.playReveal(revealEv, g, turned, () => {
        // The last card stays on show for a moment before the result.
        const calm = document.body.matches(".low-power,.reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
        const show = () => {
          endTimer = 0;
          busy = false;
          if (s !== session || s.completed) return;
          tell(res.events);
          render();
        };
        if (g.phase === "over" && !calm) {
          clearTimeout(endTimer);
          endTimer = setTimeout(show, 2100);
        } else {
          show();
        }
      });
    } else {
      if (revealEv) turned();
      tell(res.events);
      render();
    }
  }

  // The clue, the card or the stop, in words, before anyone carries on.
  function tell(events) {
    if (g.phase === "over") return;
    const team = past.current, card = events.find(e => e.type === "reveal"), clue = events.find(e => e.type === "clue"), late = events.find(e => e.type === "timeUp"), turned = g.phase === "clue", to = G.teamRemaining(g, team);
    const lines = late ? ["Time’s up!", late.during === "clue" ? "No clue this turn." : to + " still to find."] : clue ? ["The clue is " + clue.word + ", " + G.numberText(clue.number) + "."] : !card ? ["They stop there. " + to + " still to find."] :
      [player(team) + " picked " + card.word + ".", card.outcome === "own" ? "That’s one of theirs! " + to + " to go." : card.outcome === "opponent" ? "It belongs to " + player(1 - team) + ". A free point!" : "Nobody’s agent. The turn is over."];
    GamesBoardBeat.play({ session, size:turned ? "turn" : "short", who:player(team), color:D.teams[team].light, icon:late ? "⏱️" : clue ? "💬" : !card ? "✋" : { own:"✅", opponent:"🎁" }[card.outcome] || "🤷", lines,
      next:clue ? player(team) + ", start guessing!" : turned ? g.teams === 1 ? "On to the next clue!" : player(g.current) + ", give a clue!" : "", nextColor:D.teams[g.current].light, done() {
        render();
        if (turned) announce();
      } });
  }

  function teamScoreCard(teamId) {
    const team = D.teams[teamId];
    const total = G.teamTotal(g, teamId);
    const left = G.teamRemaining(g, teamId);
    const found = total - left;
    const pips = Array.from({ length: total }, (_, k) => `<i class="${k < found ? "found" : ""}"></i>`).join("");
    return `<div class="cw-team ${g.current === teamId ? "cw-active" : ""}" style="--team:${team.color};--light:${team.light}">
      <div class="cw-team-head">
        <span class="cw-team-name">${team.symbol} ${safeText(player(teamId))} · ${team.name}</span>
        <span class="cw-team-count">${left}<small>left</small></span>
      </div>
      <div class="cw-pips" aria-label="${safeText(player(teamId))}: ${left} of ${total} remaining">${pips}</div>
    </div>`;
  }

  function keyCardPanel() {
    if (s.peekStep === 1) {
      return `<section class="cw-panel cw-key-panel" data-tv>
        <div class="cw-label"><span>Secret Key Card</span><span>Confirm</span></div>
        <div class="cw-key-warn">Ask all guessers to look away from the TV before revealing the key!</div>
        <div class="cw-btn-row">
          ${btn("Reveal key now", () => setPeek(2), "primary")}
          ${btn("Cancel", () => setPeek(0))}
        </div>
      </section>`;
    }

    if (s.peekStep === 2) {
      const starterColor = D.teams[g.starter]?.color || "#d9a74f";
      const cells = g.key
        .map((role, i) => {
          const st = codewordsRoleStyle(role);
          const sym = role === 0 ? "◆" : role === 1 ? "▲" : role === "loss" ? "✕" : "○";
          return `<span class="${g.revealed[i] ? "rev" : ""}" style="--cell:${st.color};--ink:${st.ink}" title="${safeText(g.board[i])}">${sym}</span>`;
        })
        .join("");
      return `<section class="cw-panel cw-key-panel" data-tv>
        <div class="cw-label"><span>Secret Key Visible</span><span>Clue-giver only</span></div>
        <div class="cw-mini-key" style="--starter:${starterColor};--cols:${shape.cols}">${cells}</div>
        <div class="cw-key-note">◆ Team 1 · ▲ Team 2 · ○ Neutral · ✕ Blackout</div>
        ${btn("Hide key", () => setPeek(0), "primary")}
      </section>`;
    }

    return `<section class="cw-panel cw-key-panel" data-tv>
      <div class="cw-label"><span>Secret Key Card</span><span>On this TV</span></div>
      <div class="cw-key-note">Clue-givers see the key privately on their phone, or reveal it briefly on TV.</div>
      ${btn("Show key briefly", () => setPeek(1))}
      ${table ? `<div class="cw-btn-row">${btn("Overview", () => table.preset(false))}${btn("Close up", () => table.preset(true))}</div>` : ""}
    </section>`;
  }

  function actionPanel() {
    const activeTeam = D.teams[g.current] || D.teams[0];
    if (busy) {
      return `<section class="cw-panel cw-action" style="--team:${activeTeam.color};--ink:${activeTeam.ink}">
        <div class="cw-label"><span>${activeTeam.symbol} ${safeText(player(g.current))}</span><span>Revealing</span></div>
        <div class="cw-prompt">Flipping card on the table…</div>
      </section>`;
    }

    if (g.phase === "clue") {
      const giver = giverOf(g.current);
      if (giver >= 0 && !s.clueHere) {
        return `<section class="cw-panel cw-action" style="--team:${activeTeam.color};--ink:${activeTeam.ink}">
          <div class="cw-label"><span>${activeTeam.symbol} ${safeText(player(g.current))}</span><span>Clue phase</span></div>
          <div class="cw-prompt"><b>${safeText(faced(phoneNames[giver], giver))}</b> is thinking of a clue. The key is on their phone.</div>
          <div class="cw-controls">${btn("Type the clue here instead", () => { s.clueHere = true; render(); })}</div>
        </section>`;
      }
      const numButtons = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, G.UNLIMITED]
        .map(n =>
          btn(
            G.numberText(n),
            () => {
              const input = $.querySelector("#cw-clue-word");
              if (input) s.draftClue = input.value;
              s.draftNumber = n;
              render();
            },
            s.draftNumber === n ? "selected" : ""
          )
        )
        .join("");
      return `<section class="cw-panel cw-action" style="--team:${activeTeam.color};--ink:${activeTeam.ink}">
        <div class="cw-label"><span>${activeTeam.symbol} ${safeText(player(g.current))}</span><span>Clue phase</span></div>
        <div class="cw-prompt">Clue-giver: enter <b>one dictionary word${g.names ? " or name" : ""}</b> (not a visible board word) and choose a number. 0 and ∞ let your team guess as often as they like.</div>
        <div class="cw-clue-form">
          <input id="cw-clue-word" class="cw-clue-input" type="text" maxlength="20" autocomplete="off"
            placeholder="One-word clue" aria-label="One-word clue" value="${safeText(s.draftClue || "")}">
          <div class="cw-num-grid" role="group" aria-label="Clue number">${numButtons}</div>
          ${s.clueError ? `<div class="cw-error" role="alert">${safeText(s.clueError)}</div>` : ""}
          ${btn("Give clue", () => submitClue(), "primary cw-give-clue")}
        </div>
      </section>`;
    }

    // Guess phase
    // With a guesser on a phone, the small word buttons make way for what was just found.
    const onPhones = !s.pickHere && members(g.current).some(i => i !== giverOf(g.current)), found = g.lastReveal;
    const pendingWord = s.pendingIndex >= 0 ? g.board[s.pendingIndex] : null;
    const confirmControls = pendingWord
      ? `<div class="cw-controls">
          ${btn("Confirm " + safeText(pendingWord), () => act({ type: "guess", index: s.pendingIndex }), "primary")}
          ${btn("Cancel", () => { s.pendingIndex = -1; render(); })}
        </div>`
      : `<div class="cw-controls">
          ${btn("End guessing", () => act({ type: "endGuessing" }), "cw-end-btn", !g.guessesUsed)}
        </div>`;

    const cardButtons = g.board
      .map((word, i) => {
        const rev = g.revealed[i];
        const role = g.key[i];
        const cls = rev ? `cw-rev-${role}` : s.pendingIndex === i ? "cw-pending" : "";
        const disabled = rev || s.peek || s.pendingIndex >= 0;
        return btn(safeText(word), () => onCardPick(i), cls, disabled);
      })
      .join("");

    return `<section class="cw-panel cw-action" style="--team:${activeTeam.color};--ink:${activeTeam.ink}">
      <div class="cw-label"><span>${activeTeam.symbol} ${safeText(player(g.current))}</span><span>Guessing</span></div>
      <div class="cw-clue-box">
        <span class="cw-clue-word">${safeText(g.clue.word.toUpperCase())}</span>
        <span class="cw-clue-num">${G.numberText(g.clue.number)}</span>
      </div>
      <div class="cw-guesses-left" aria-live="polite">${G.noLimit(g.clue.number) ? "No limit on guesses this turn" : `${left(g)} (up to ${g.clue.number}+1)`}</div>
      <div class="cw-prompt">${pendingWord ? `Confirm revealing <b>${safeText(pendingWord)}</b>?` : onPhones ? "Tap the words on your phone, or on the table." : "Tap a card on the table or pick a word below."}</div>
      ${confirmControls}
      ${onPhones ? `${found ? `<div class="cw-found cw-rev-${found.role}"><small>Last card</small><b>${safeText(found.word)}</b><span>${found.role === "neutral" ? "Nobody’s agent" : found.role === "loss" ? "Blackout!" : safeText(player(+found.role)) + "’s agent"}</span></div>` : ""}
        <div class="cw-controls">${btn("Pick words here instead", () => { s.pickHere = true; render(); })}</div>` :
      `<div class="cw-card-picker${shape.cols > 5 ? " many" : ""}" style="--cols:${shape.cols}" aria-label="Word cards">${cardButtons}</div>`}
    </section>`;
  }

  function finishMatch() {
    if (s.completed) return;
    const rem = G.remaining(g);
    const total0 = G.teamTotal(g, 0);
    const total1 = g.teams === 2 ? G.teamTotal(g, 1) : 0;
    const found0 = total0 - rem[0];
    const found1 = total1 - rem[1];
    const winTeam = g.winner >= 0 ? D.teams[g.winner] : null;
    let headline;
    let detail;

    if (g.teams === 1) {
      if (g.winner === 0) {
        headline = "Mission complete! All " + total0 + " agents found";
        detail = `Completed in ${g.turnNumber} ${g.turnNumber === 1 ? "turn" : "turns"}.`;
      } else if (g.lossReason === "lossCard") {
        headline = `Blackout! ${safeText(g.lastReveal?.word || "")} ended the mission`;
        detail = `Found ${found0} of ${total0} agents before hitting the instant-loss card.`;
      } else {
        headline = "Out of turns — agents remain undercover";
        detail = `Found ${found0} of ${total0} agents in ${g.maxTurns} turns.`;
      }
    } else {
      headline = `${winTeam.symbol} ${safeText(player(g.winner))} (${winTeam.name}) ${members(g.winner).length > 1 ? "win" : "wins"}!`;
      if (g.lossReason === "lossCard") {
        const loser = 1 - g.winner;
        detail = `${safeText(player(loser))} revealed the Blackout card (${safeText(g.lastReveal?.word || "")}) for an instant loss.`;
      } else if (g.lossReason === "opponentFound") {
        detail = `${safeText(player(1 - g.winner))} uncovered ${safeText(player(g.winner))}'s final agent!`;
      } else {
        detail = `Uncovered all ${G.teamTotal(g, g.winner)} agents first.`;
      }
    }

    const scoreLine = g.teams === 2
      ? `${D.teams[0].symbol} ${safeText(player(0))}: ${found0}/${total0} found (${rem[0]} left) · ${D.teams[1].symbol} ${safeText(player(1))}: ${found1}/${total1} found (${rem[1]} left)`
      : `Agents found: ${found0}/${total0}`;

    const keyGridHtml = g.board
      .map((word, i) => {
        const st = codewordsRoleStyle(g.key[i]);
        return `<div class="cw-result-cell ${g.revealed[i] ? "" : "unrev"}" style="--cell:${st.color};--ink:${st.ink}">${st.symbol} ${safeText(word)}</div>`;
      })
      .join("");

    // Record match in achievements (same contract as finish()).
    try {
      const achievements = JSON.parse(localStorage.getItem("gamesboard:achievements") || "{}");
      achievements.matches = (achievements.matches || 0) + 1;
      achievements.games = { ...(achievements.games || {}), 0: ((achievements.games || {})[0] || 0) + 1 };
      localStorage.setItem("gamesboard:achievements", JSON.stringify(achievements));
    } catch {}

    end(
      `${headline}</h2><div class="cw-result-summary"><p>${detail}</p><p><b>${scoreLine}</b></p><div class="cw-result-grid" style="--cols:${shape.cols}">${keyGridHtml}</div></div><h2>`,
      undefined,
      g.teams === 2 ? [g.winner] : undefined
    );
  }

  // While a card is in the air the screen keeps to what was known before it was touched.
  function render() {
    const live = g;
    if (busy) g = s.match = past;
    try {
      paintScreen();
    } finally {
      g = s.match = live;
    }
  }
  function paintScreen() {
    actions = [];
    turn = g.current;
    const rem = G.remaining(g);
    score = Array.from({ length: teams }, (_, i) => rem[i]);
    if (g.phase === "over") return finishMatch();

    const activeTeam = D.teams[g.current] || D.teams[0];
    const bannerText = s.peek
      ? `<em>KEY VISIBLE</em> Guessers look away! · ${safeText(player(g.current))} clue-giver`
      : g.phase === "clue"
        ? `<em>${activeTeam.symbol} ${safeText(player(g.current))}</em> Give a one-word clue and a number`
        : `<em>${activeTeam.symbol} ${safeText(player(g.current))}</em> Clue: ${safeText(g.clue.word.toUpperCase())} (${G.numberText(g.clue.number)}) · ${left(g)}`;

    const logLines = g.log
      .slice(-4)
      .reverse()
      .map(line => `<div>${safeText(line)}</div>`)
      .join("");

    draw(`<section class="cw-scene" style="--turn:${activeTeam.color}">
      <div class="cw-stage"></div>
      <div class="cw-banner ${s.peek ? "cw-banner-peek" : ""}" style="--team:${activeTeam.color};--ink:${activeTeam.ink}" aria-live="polite">${bannerText}${limit ? `<span class="cw-clock ${s.clockLeft <= 10000 ? "soon" : ""}" role="timer" aria-live="off">⏱ ${clockText()}</span>` : ""}</div>
      <aside class="cw-left">
        <section class="cw-panel">
          <div class="cw-label"><span>${CodewordsThemes.of(g.theme).icon} ${CodewordsThemes.of(g.theme).name}</span><span class="cw-round">Round ${roundOf(g)}${g.maxTurns ? "/" + g.maxTurns : ""}</span></div>
          <div class="cw-scores">
            ${Array.from({ length: g.teams }, (_, i) => teamScoreCard(i)).join("")}
          </div>
          <div class="cw-meta-row">
            <span>○ Neutral: ${rem.neutral}</span>
            <span>✕ Blackout: ${rem.loss}</span>
          </div>
        </section>
        ${keyCardPanel()}
      </aside>
      <aside class="cw-right">
        ${actionPanel()}
        <section class="cw-panel cw-history">
          <div class="cw-label">Mission log</div>
          ${logLines || "<div>Give the opening clue to begin the operation.</div>"}
        </section>
      </aside>
    </section>`);

    const clueInput = $.querySelector("#cw-clue-word");
    if (clueInput) {
      clueInput.addEventListener("input", () => {
        s.draftClue = clueInput.value;
      });
      clueInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          submitClue();
        }
      });
    }

    const stage = $.querySelector(".cw-stage");
    if (table) {
      table.canvas.setAttribute("aria-label", `Codewords ${shape.rows} by ${shape.cols} briefing table. Select a word card to reveal it.`);
      stage.append(table.canvas);
      if (!busy) {
        table.update({ state: g, peek: Boolean(s.peek), pendingIndex: s.pendingIndex });
      }
    } else {
      stage.append(codewordsFlat(g, Boolean(s.peek), s.pendingIndex, onCardPick));
    }
    // Mirror remote focus on the table without selecting a guess or showing a role.
    const board = table || stage.querySelector("canvas");
    const picker = $.querySelector(".cw-card-picker");
    if (picker && !busy && !s.peek && s.pendingIndex < 0) {
      const buttons = [...picker.querySelectorAll("button")];
      const mark = button => board.highlight(buttons.indexOf(button));
      for (const button of buttons) {
        if (button.disabled) continue;
        button.onfocus = button.onpointerenter = () => mark(button);
        button.onblur = () => mark(null);
        button.onpointerleave = () => mark(document.activeElement);
      }
      mark(document.activeElement);
    }
  }

  render();
  announce();
}

function codewordsFlat(state, peek, pendingIndex, onPick) {
  const { rows, cols } = GamesBoardOrbit.layout(state.board.length);
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1320;
  canvas.setAttribute("aria-label", `Codewords flat ${rows} by ${cols} board. Select a word card to reveal it.`);
  const ctx = canvas.getContext("2d");

  codewordsMatSurface(ctx, state.theme);

  // Draw top-left Key Card & top-center Clue Placard on the flat mat.
  ctx.save();
  ctx.translate(105, 58);
  ctx.scale(210 / 320, 210 / 320);
  if (peek) codewordsKeyGrid(ctx, state, 320, 320);
  else codewordsKeyCover(ctx, state, 320, 320);
  ctx.restore();

  ctx.save();
  ctx.translate(360, 66);
  codewordsPlacardFace(ctx, state, 1080, 194);
  ctx.restore();

  // Draw the word cards using the exact shared card artwork.
  const gridLeft = 105, gridTop = 304, gapX = 22, gapY = 22;
  const cardW = (1800 - gridLeft * 2 - gapX * (cols - 1)) / cols;
  const cardH = (1320 - gridTop - 88 - gapY * (rows - 1)) / rows;

  // Artwork shares the 3D textures' coordinate system, including fixed-size portraits.
  function paintCard(i, highlighted) {
    const r = Math.floor(i / cols), c = i % cols;
    const x = gridLeft + c * (cardW + gapX);
    const y = gridTop + r * (cardH + gapY);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(cardW / 512, cardH / 300);
    ctx.beginPath();
    ctx.rect(0, 0, 512, 300);
    ctx.clip();
    if (state.revealed[i]) {
      codewordsRevealedCard(ctx, state.board[i], state.key[i], 512, 300);
    } else {
      codewordsWordCard(ctx, state.board[i], "ABCDEF"[c] + (r + 1), 512, 300, {
        peekRole: peek ? state.key[i] : null,
        pending: highlighted || pendingIndex === i,
        theme: state.theme,
      });
    }
    ctx.restore();
    return { x, y, w: cardW, h: cardH };
  }
  const rects = Array.from({length:state.board.length}, (_,i) => paintCard(i, false));
  let marked = -1;
  canvas.highlight = i => {
    if (marked === i) return;
    if (marked >= 0) paintCard(marked, false);
    if (i >= 0) paintCard(i, true);
    marked = i;
  };

  canvas.onclick = e => {
    const bounds = canvas.getBoundingClientRect();
    const px = ((e.clientX - bounds.left) / bounds.width) * canvas.width;
    const py = ((e.clientY - bounds.top) / bounds.height) * canvas.height;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        onPick(i);
        break;
      }
    }
  };
  return canvas;
}
