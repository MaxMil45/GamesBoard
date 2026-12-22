// TV controls, grouped trait question picker, manual/auto flipping, AI opponent,
// private phone mystery flow and flat 2D fallback for Guess Which.

function face(i) {
  return (
    '<span class="portrait" style="background-position:' +
    ((i % 4) * 100) / 3 +
    "% " +
    (Math.floor(i / 4) * 100) / 3 +
    '%"></span>'
  );
}

function guessWhichPrefs() {
  const bestOf = Number(localStorage.getItem("gamesboard:gw-bestof"));
  const diff = localStorage.getItem("gamesboard:gw-difficulty");
  const autoFlip = localStorage.getItem("gamesboard:gw-autoflip");
  const pickMode = localStorage.getItem("gamesboard:gw-pickmode");
  return {
    bestOf: [1, 3, 5].includes(bestOf) ? bestOf : 1,
    difficulty: ["easy", "normal", "hard"].includes(diff) ? diff : "normal",
    autoFlip: autoFlip === null ? true : autoFlip === "1",
    pickMode: pickMode === "choose" ? "choose" : "deal",
  };
}

function guessWhichSettings() {
  const D = GuessWhichData;
  const prefs = guessWhichPrefs();
  const roundBtns = D.roundOptions
    .map(opt =>
      btn(
        opt.label,
        () => {
          localStorage.setItem("gamesboard:gw-bestof", String(opt.bestOf));
          intro(5);
        },
        prefs.bestOf === opt.bestOf ? "primary" : ""
      )
    )
    .join("");
  const diffBtns = D.difficulties
    .map(opt =>
      btn(
        "Computer · " + opt.label,
        () => {
          localStorage.setItem("gamesboard:gw-difficulty", opt.id);
          intro(5);
        },
        prefs.difficulty === opt.id ? "primary" : ""
      )
    )
    .join("");
  const flipBtn = btn(
    prefs.autoFlip ? "Flipping · Auto-flip" : "Flipping · Manual",
    () => {
      localStorage.setItem("gamesboard:gw-autoflip", prefs.autoFlip ? "0" : "1");
      intro(5);
    }
  );
  const pickBtn = btn(
    prefs.pickMode === "choose" ? "Mystery · Pick secretly" : "Mystery · Dealt",
    () => {
      localStorage.setItem("gamesboard:gw-pickmode", prefs.pickMode === "choose" ? "deal" : "choose");
      intro(5);
    }
  );
  return (
    row(roundBtns) +
    row(diffBtns) +
    row(flipBtn + pickBtn) +
    "<small>Classic rules: ask yes/no trait questions to eliminate faces, or name the opponent's mystery face — right wins, wrong loses immediately.</small>"
  );
}

function guessWhichDashboards(match) {
  const G = GamesBoardOdd;
  const boards = {};
  const count = match.mode === "solo" ? 1 : 2;
  for (let i = 0; i < count; i++) {
    const sum = G.mysterySummary(match, i);
    const rivalLeft = G.standingFaces(match, 1 - i).length;
    if (sum.faceId < 0) {
      boards[i + 1] = `Secret mystery · Choose your mystery face · ${sum.standingCount} faces standing`;
    } else {
      const traitText = sum.traits.length ? ` (${sum.traits.join(", ")})` : "";
      boards[i + 1] = `Your mystery face · ${sum.name}${traitText} · You: ${sum.standingCount} left · Rival: ${rivalLeft} left`;
    }
  }
  return boards;
}

function faces() {
  const G = GamesBoardOdd;
  const D = GuessWhichData;
  const session = s;

  if (!s.match) {
    const prefs = guessWhichPrefs();
    const isSolo = Boolean(s.solo) || teams === 1;
    teams = isSolo ? 1 : 2;
    s.solo = isSolo;
    s.match = G.create({
      mode: isSolo ? "solo" : "duel",
      teams,
      difficulty: prefs.difficulty,
      bestOf: prefs.bestOf,
      autoFlip: prefs.autoFlip,
      pickMode: prefs.pickMode,
      starter: 0,
      random: gameRandom,
    });
  }

  let g = s.match;
  teams = g.teams;
  s.solo = g.mode === "solo";

  if (s.guessMode === undefined) s.guessMode = false;
  if (s.peekStep === undefined) s.peekStep = 0; // 0 hidden, 1 confirm, 2 visible (2-team TV peek)

  let table = null;
  let busy = false;
  let aiTimer = null;

  const isReducedMotion = () =>
    document.body.classList.contains("reduced-motion") ||
    document.body.classList.contains("low-power") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  const lifetime = new MutationObserver(() => {
    if (s !== session || !table?.canvas.isConnected) {
      clearTimeout(aiTimer);
      lifetime.disconnect();
      table?.dispose();
    }
  });

  function fallback() {
    clearTimeout(aiTimer);
    lifetime.disconnect();
    table?.dispose();
    table = null;
    busy = false;
    if (s === session) render();
  }

  try {
    table = guessWhichTable(onFramePick, fallback);
    if (table) lifetime.observe($, { childList: true });
  } catch (error) {
    console.warn("Guess Which is using the flat board", error);
  }

  function sideName(sideIndex) {
    if (g.mode === "solo") return sideIndex === 0 ? "You" : "Computer (" + g.difficulty + ")";
    return "Team " + (sideIndex + 1);
  }

  function sideShort(sideIndex) {
    if (g.mode === "solo") return sideIndex === 0 ? "You" : "Computer";
    return "Team " + (sideIndex + 1);
  }

  function setPeek(step) {
    s.peekStep = step;
    s.peek = step === 2;
    render();
  }

  function onFramePick(sideIndex, faceId) {
    if (busy || s !== session || s.peek) return;
    if (g.mode === "solo" && g.current === 1) return;
    if (sideIndex !== g.current) return;

    if (g.phase === "pick") {
      act({ type: "pickSecret", faceId });
      return;
    }
    if (g.phase === "flip") {
      act({ type: "toggleFace", faceId });
      return;
    }
    if (g.phase === "ask" && s.guessMode) {
      act({ type: "guess", faceId });
    }
  }

  function maybeScheduleAi() {
    clearTimeout(aiTimer);
    if (s !== session || busy) return;
    if (g.mode !== "solo" || g.current !== 1) return;
    if (g.phase !== "ask" && g.phase !== "flip") return;

    const runAi = () => {
      if (s !== session || busy || g.mode !== "solo" || g.current !== 1) return;
      if (g.phase !== "ask" && g.phase !== "flip") return;
      const move = G.chooseAiAction(g, gameRandom);
      act(move);
    };

    if (isReducedMotion()) {
      runAi();
    } else {
      aiTimer = setTimeout(runAi, 760);
    }
  }

  function act(action) {
    if (busy || s !== session) return;
    clearTimeout(aiTimer);
    const res = G.apply(g, action, gameRandom);
    g = s.match = res.state;
    s.step++;
    s.guessMode = false;
    s.peekStep = 0;
    s.peek = false;

    const guessEv = res.events.find(e => e.type === "guess");
    const askEv = res.events.find(e => e.type === "ask");
    const flipEv = res.events.find(e => e.type === "flip");

    if (typeof sound === "function") {
      if (guessEv) sound(guessEv.correct ? "hit" : "miss");
      else if (askEv) sound(askEv.answer ? "hit" : "select");
    }

    if (table && flipEv && flipEv.faceIds.length && !isReducedMotion()) {
      busy = true;
      render();
      table.playFlip(
        flipEv,
        { state: g, peekSide: -1, guessMode: false },
        () => {
          busy = false;
          if (s === session) {
            render();
            maybeScheduleAi();
          }
        }
      );
    } else {
      render();
      maybeScheduleAi();
    }
  }

  function sideCardHtml(sideIndex) {
    const style = D.sides[sideIndex];
    const standing = G.standingFaces(g, sideIndex).length;
    const pct = Math.round((standing / D.count) * 100);
    const active = g.current === sideIndex && g.phase !== "roundOver" && g.phase !== "over";
    const roundsHtml = g.bestOf > 1
      ? `<div class="gw-rounds"><span>Rounds:</span>${Array.from(
          { length: g.targetWins },
          (_, k) => `<b class="${k < g.scores[sideIndex] ? "won" : ""}"></b>`
        ).join("")}<span>${g.scores[sideIndex]}/${g.targetWins}</span></div>`
      : "";
    return `<div class="gw-side ${active ? "gw-active" : ""}" style="--side:${style.color};--light:${style.light}">
      <div class="gw-side-head">
        <span class="gw-side-name">${style.symbol} ${safeText(sideName(sideIndex))}</span>
        <span class="gw-side-count">${standing}<small>left</small></span>
      </div>
      <div class="gw-bar" aria-label="${safeText(sideShort(sideIndex))}: ${standing} of ${D.count} faces remaining">
        <i style="width:${pct}%"></i>
      </div>
      ${roundsHtml}
    </div>`;
  }

  function mysteryPanelHtml() {
    if (g.mode === "solo") {
      const sum = G.mysterySummary(g, 0);
      const card = sum.faceId >= 0
        ? `<div class="gw-mystery-card">
            ${face(sum.faceId)}
            <div class="gw-mystery-meta">
              <strong>${safeText(sum.name)}</strong>
              <small>${safeText(sum.traits.join(" · ") || "No accessories")}</small>
            </div>
          </div>`
        : `<div class="gw-note">Pick your mystery face to start.</div>`;
      return `<section class="gw-panel gw-mystery" data-tv>
        <div class="gw-label"><span>Your mystery face</span><span>Computer’s target</span></div>
        ${card}
        ${btn(g.autoFlip ? "Auto-flip · On" : "Auto-flip · Off", () => act({ type: "setAutoFlip", enabled: !g.autoFlip }))}
        ${table ? `<div class="gw-btn-row">${btn("Overview", () => table.preset(false))}${btn("Close up", () => table.preset(true))}</div>` : ""}
      </section>`;
    }

    // Two-team mode: phones privately show each team's own mystery face; TV offers confirm-guarded peek.
    const activeName = sideShort(g.current);
    if (s.peekStep === 1) {
      return `<section class="gw-panel gw-mystery" data-tv>
        <div class="gw-label"><span>${safeText(activeName)} mystery</span><span>Confirm</span></div>
        <div class="gw-warn">Ask ${safeText(sideShort(1 - g.current))} to look away from the TV before revealing!</div>
        <div class="gw-btn-row">
          ${btn("Reveal now", () => setPeek(2), "primary")}
          ${btn("Cancel", () => setPeek(0))}
        </div>
      </section>`;
    }
    if (s.peekStep === 2) {
      const sum = G.mysterySummary(g, g.current);
      return `<section class="gw-panel gw-mystery" data-tv>
        <div class="gw-label"><span>${safeText(activeName)} secret</span><span>Visible</span></div>
        ${sum.faceId >= 0
          ? `<div class="gw-mystery-card">
              ${face(sum.faceId)}
              <div class="gw-mystery-meta">
                <strong>${safeText(sum.name)}</strong>
                <small>${safeText(sum.traits.join(" · ") || "No accessories")}</small>
              </div>
            </div>`
          : `<div class="gw-note">Not chosen yet.</div>`}
        ${btn("Hide mystery", () => setPeek(0), "primary")}
      </section>`;
    }

    return `<section class="gw-panel gw-mystery" data-tv>
      <div class="gw-label"><span>Mystery cards</span><span>Private</span></div>
      <div class="gw-note">Each team sees its own mystery face privately on its phone, or peek briefly on TV.</div>
      ${btn(`Peek ${activeName} face`, () => setPeek(1))}
      ${btn(g.autoFlip ? "Auto-flip · On" : "Auto-flip · Off", () => act({ type: "setAutoFlip", enabled: !g.autoFlip }))}
      ${table ? `<div class="gw-btn-row">${btn("Overview", () => table.preset(false))}${btn("Close up", () => table.preset(true))}</div>` : ""}
    </section>`;
  }

  function actionPanelHtml() {
    const activeStyle = D.sides[g.current] || D.sides[0];

    if (busy || (g.mode === "solo" && g.current === 1 && (g.phase === "ask" || g.phase === "flip"))) {
      return `<section class="gw-panel gw-action" style="--side:${activeStyle.color};--ink:${activeStyle.ink}">
        <div class="gw-label"><span>${activeStyle.symbol} ${safeText(sideShort(g.current))}</span><span>In motion</span></div>
        <div class="gw-prompt">${busy ? "Flipping frames on the tray…" : "The computer is weighing the remaining faces…"}</div>
      </section>`;
    }

    if (g.phase === "pick") {
      const faceBtns = D.characters
        .map(ch => btn(safeText(ch.name), () => act({ type: "pickSecret", faceId: ch.id })))
        .join("");
      return `<section class="gw-panel gw-action" style="--side:${activeStyle.color};--ink:${activeStyle.ink}">
        <div class="gw-label"><span>${activeStyle.symbol} ${safeText(sideShort(g.current))}</span><span>Secret pick</span></div>
        <div class="gw-prompt">Choose your secret mystery face (the one your opponent must deduce).</div>
        <div class="gw-face-grid" aria-label="Choose mystery face">${faceBtns}</div>
      </section>`;
    }

    if (g.phase === "roundOver") {
      const lg = g.lastGuess;
      const winStyle = D.sides[g.roundWinner] || D.sides[0];
      const msg = lg.correct
        ? `${sideShort(lg.side)} correctly named ${lg.guessedName}!`
        : `${sideShort(lg.side)} guessed ${lg.guessedName} — wrong! It was ${lg.secretName}.`;
      return `<section class="gw-panel gw-action" style="--side:${winStyle.color};--ink:${winStyle.ink}">
        <div class="gw-label"><span>Round ${g.round} complete</span><span>${g.scores[0]}–${g.scores[1]}</span></div>
        <div class="gw-prompt"><b>${safeText(sideShort(g.roundWinner))} wins Round ${g.round}!</b> ${safeText(msg)}</div>
        <div class="gw-note">First to ${g.targetWins} wins the match.</div>
        ${btn("Start Round " + (g.round + 1), () => act({ type: "nextRound" }), "primary")}
      </section>`;
    }

    if (g.phase === "flip") {
      const pf = g.pendingFlip;
      const side = g.sides[g.current];
      const trait = G.traitById(pf.trait);
      const remainingRuled = pf.ruledOut.filter(id => !side.flipped[id]).length;
      const faceBtns = D.characters
        .map(ch => {
          const flipped = side.flipped[ch.id];
          const ruled = !flipped && pf.ruledOut.includes(ch.id);
          const cls = flipped ? "gw-flipped" : ruled ? "gw-ruled" : "";
          return btn(safeText(ch.name), () => act({ type: "toggleFace", faceId: ch.id }), cls);
        })
        .join("");
      return `<section class="gw-panel gw-action" style="--side:${activeStyle.color};--ink:${activeStyle.ink}">
        <div class="gw-label"><span>${activeStyle.symbol} ${safeText(sideShort(g.current))}</span><span>Flip down</span></div>
        <div class="gw-qa-callout">
          <span>${safeText(trait.question)}</span>
          <strong class="${pf.answer ? "gw-badge-yes" : "gw-badge-no"}">${pf.answer ? "YES" : "NO"}</strong>
        </div>
        <div class="gw-prompt">Tap frames on your tray (or names below) to flip ruled-out faces down.</div>
        <div class="gw-face-grid" aria-label="Flip tray faces">${faceBtns}</div>
        <div class="gw-btn-row">
          ${btn("Auto-flip ruled out" + (remainingRuled ? ` (${remainingRuled})` : ""), () => act({ type: "autoFlip" }), "", remainingRuled === 0)}
          ${btn("End turn", () => act({ type: "endFlip" }), "primary")}
        </div>
      </section>`;
    }

    // Ask phase — either Naming a Face (guessMode) or asking a Grouped Trait Question
    if (s.guessMode) {
      const standing = G.standingFaces(g, g.current);
      const pool = standing.length ? standing : D.characters.map(c => c.id);
      const faceBtns = pool
        .map(id => {
          const ch = D.characters[id];
          return btn(safeText(ch.name), () => act({ type: "guess", faceId: id }));
        })
        .join("");
      return `<section class="gw-panel gw-action" style="--side:${activeStyle.color};--ink:${activeStyle.ink}">
        <div class="gw-label"><span>${activeStyle.symbol} ${safeText(sideShort(g.current))}</span><span>Name a face</span></div>
        <div class="gw-warn">Classic rule: guess right to win the round — guess wrong and you lose immediately!</div>
        <div class="gw-face-grid" aria-label="Guess a face">${faceBtns}</div>
        ${btn("Back to questions", () => { s.guessMode = false; render(); })}
      </section>`;
    }

    const side = g.sides[g.current];
    const groupsHtml = D.traitGroups
      .map(group => {
        const buttons = group.traits
          .map(trait => {
            const asked = side.asked.includes(trait.id);
            const ans = side.answers[trait.id];
            const label = asked ? `${trait.short} · ${ans ? "Yes" : "No"}` : trait.label;
            const cls = asked ? (ans ? "gw-asked-yes" : "gw-asked-no") : "";
            return btn(label, () => act({ type: "ask", trait: trait.id }), cls, asked);
          })
          .join("");
        return `<div><div class="gw-group-title">${safeText(group.label)}</div><div class="gw-trait-grid">${buttons}</div></div>`;
      })
      .join("");

    return `<section class="gw-panel gw-action" style="--side:${activeStyle.color};--ink:${activeStyle.ink}">
      <div class="gw-label"><span>${activeStyle.symbol} ${safeText(sideShort(g.current))}</span><span>Ask or Guess</span></div>
      ${btn("Guess a face", () => { s.guessMode = true; render(); }, "gw-guess-btn")}
      <div class="gw-groups" aria-label="Trait questions">${groupsHtml}</div>
    </section>`;
  }

  function finishMatch() {
    clearTimeout(aiTimer);
    const winStyle = D.sides[g.winner] || D.sides[0];
    const winName = sideShort(g.winner);
    const lg = g.lastGuess;
    const headline = `${winStyle.symbol} ${winName} ${g.mode === "solo" && g.winner === 0 ? "win" : "wins"}!`;
    let detail = "";
    if (lg) {
      detail = lg.correct
        ? `${sideShort(lg.side)} correctly named ${lg.guessedName}!`
        : `${sideShort(lg.side)} guessed ${lg.guessedName} — wrong! It was ${lg.secretName}.`;
    }
    const scoreLine = g.bestOf > 1
      ? `Final score (Best of ${g.bestOf}): ${sideShort(0)} ${g.scores[0]} – ${g.scores[1]} ${sideShort(1)}`
      : `Questions asked: ${sideShort(0)} ${g.sides[0].asked.length} · ${sideShort(1)} ${g.sides[1].asked.length}`;

    const revealCards = [0, 1]
      .map(i => {
        const ch = D.characters[g.sides[i].secret];
        const st = D.sides[i];
        return `<div class="gw-result-card" style="--side:${st.color}">
          ${face(ch.id)}
          <div><small>${safeText(sideShort(i))}'s mystery face</small><br><b>${safeText(ch.name)}</b></div>
        </div>`;
      })
      .join("");

    try {
      const achievements = JSON.parse(localStorage.getItem("gamesboard:achievements") || "{}");
      achievements.matches = (achievements.matches || 0) + 1;
      achievements.games = { ...(achievements.games || {}), 5: ((achievements.games || {})[5] || 0) + 1 };
      if (g.mode === "solo" && g.winner === 0) achievements.soloWins = (achievements.soloWins || 0) + 1;
      localStorage.setItem("gamesboard:achievements", JSON.stringify(achievements));
    } catch {}

    end(
      `${headline}</h2><p>${safeText(detail)}</p><p><b>${safeText(scoreLine)}</b></p><div class="gw-result-reveal">${revealCards}</div><h2>`
    );
  }

  function render() {
    actions = [];
    teams = g.teams;
    turn = g.mode === "solo" ? 0 : (g.phase === "roundOver" ? g.roundWinner : g.current);
    score = g.mode === "solo" ? [g.scores[0]] : [g.scores[0], g.scores[1]];

    if (g.phase === "over") return finishMatch();

    const activeStyle = D.sides[g.current] || D.sides[0];
    let bannerText;
    if (s.peek) {
      bannerText = `<em>PEEKING</em> ${safeText(sideShort(1 - g.current))} look away!`;
    } else if (g.phase === "pick") {
      bannerText = `<em>${activeStyle.symbol} ${safeText(sideShort(g.current))}</em> Choose your secret mystery face`;
    } else if (g.phase === "roundOver") {
      const wStyle = D.sides[g.roundWinner] || activeStyle;
      bannerText = `<em>${wStyle.symbol} ROUND ${g.round}</em> ${safeText(sideShort(g.roundWinner))} takes the round (${g.scores[0]}–${g.scores[1]})`;
    } else if (g.phase === "flip") {
      bannerText = `<em>${activeStyle.symbol} ${safeText(sideShort(g.current))}</em> Flip down ruled-out faces, then End turn`;
    } else if (g.mode === "solo" && g.current === 1) {
      bannerText = `<em>${activeStyle.symbol} Computer</em> Choosing next question…`;
    } else if (s.guessMode) {
      bannerText = `<em>${activeStyle.symbol} ${safeText(sideShort(g.current))}</em> Name the opponent's mystery face`;
    } else {
      bannerText = `<em>${activeStyle.symbol} ${safeText(sideShort(g.current))}</em> Ask a trait question or guess the face`;
    }

    const logLines = g.log
      .slice(-3)
      .reverse()
      .map(line => `<div>${safeText(line)}</div>`)
      .join("");

    draw(`<section class="gw-scene">
      <div class="gw-stage"></div>
      <div class="gw-banner ${s.peek ? "gw-banner-peek" : ""}" style="--side:${activeStyle.color};--ink:${activeStyle.ink}" aria-live="polite">${bannerText}</div>
      <aside class="gw-left">
        <section class="gw-panel">
          <div class="gw-label"><span>Faces remaining</span><span>${g.bestOf > 1 ? `Round ${g.round}/${g.bestOf}` : "Classic"}</span></div>
          <div class="gw-scores">
            ${sideCardHtml(0)}
            ${sideCardHtml(1)}
          </div>
        </section>
        ${mysteryPanelHtml()}
      </aside>
      <aside class="gw-right">
        ${actionPanelHtml()}
        <section class="gw-panel gw-history">
          <div class="gw-label">Question log</div>
          ${logLines || "<div>Ask a yes/no question to narrow down the mystery face.</div>"}
        </section>
      </aside>
    </section>`);

    const stage = $.querySelector(".gw-stage");
    const peekSide = s.peek ? g.current : -1;
    if (table) {
      table.canvas.setAttribute("aria-label", "Guess Which two facing trays of 16 hinged portrait frames.");
      stage.append(table.canvas);
      if (!busy) {
        table.update({ state: g, peekSide, guessMode: Boolean(s.guessMode) });
      }
    } else {
      stage.append(guessWhichFlat(g, peekSide, Boolean(s.guessMode), onFramePick));
    }
  }

  render();
  maybeScheduleAi();
}

function guessWhichFlat(state, peekSide, guessMode, onFramePick) {
  const D = GuessWhichData;
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1320;
  canvas.setAttribute("aria-label", "Guess Which flat two-tray board. Select a portrait frame.");
  const ctx = canvas.getContext("2d");
  const rects = [];

  function drawAll(img) {
    rects.length = 0;
    guessWhichMatSurface(ctx);

    // Draw Far Tray (side 1, top) and Near Tray (side 0, bottom)
    const trayConfigs = [
      { side: 1, y: 46 },
      { side: 0, y: 820 },
    ];
    const trayW = 1660, trayH = 452, trayX = 70;
    const cols = D.trayCols, rows = D.trayRows;
    const padX = 24, padY = 20, gapX = 14, gapY = 14;
    const cardW = (trayW - padX * 2 - gapX * (cols - 1)) / cols;
    const cardH = (trayH - padY * 2 - gapY * (rows - 1)) / rows;

    for (const cfg of trayConfigs) {
      const style = D.sides[cfg.side];
      const sideState = state.sides[cfg.side];
      const isActive = state.current === cfg.side && state.phase !== "over" && state.phase !== "roundOver";

      ctx.fillStyle = style.tray;
      ctx.fillRect(trayX, cfg.y, trayW, trayH);
      ctx.strokeStyle = isActive ? "#ffe37b" : style.dark;
      ctx.lineWidth = isActive ? 8 : 5;
      ctx.strokeRect(trayX, cfg.y, trayW, trayH);

      for (let i = 0; i < D.count; i++) {
        const ch = D.characters[i];
        const r = Math.floor(i / cols);
        const c = i % cols;
        const x = trayX + padX + c * (cardW + gapX);
        const y = cfg.y + padY + r * (cardH + gapY);
        const down = Boolean(sideState.flipped[i]);
        const highlight =
          isActive &&
          !down &&
          (guessMode || state.phase === "pick" || (state.phase === "flip" && state.pendingFlip?.ruledOut?.includes(i)));

        ctx.save();
        ctx.translate(x, y);
        if (down) guessWhichCardBack(ctx, ch, style, cardW, cardH);
        else guessWhichCardFront(ctx, img, ch, style, cardW, cardH, { highlight });
        ctx.restore();

        rects.push({ side: cfg.side, id: i, x, y, w: cardW, h: cardH });
      }
    }

    // Middle lane: Side 0 Mystery Card (left), Question Placard (center), Side 1 Mystery Card (right)
    const midY = 532;
    const mysW = 224, mysH = 252;
    const reveal0 = state.phase === "roundOver" || state.phase === "over" || state.mode === "solo" || peekSide === 0;
    const reveal1 = state.phase === "roundOver" || state.phase === "over" || peekSide === 1;

    ctx.save();
    ctx.translate(92, midY);
    guessWhichMysteryCard(
      ctx, img, state.sides[0].secret >= 0 ? D.characters[state.sides[0].secret] : null,
      D.sides[0], state.mode === "solo" ? "YOUR FACE" : "TEAM 1", reveal0, mysW, mysH
    );
    ctx.restore();

    ctx.save();
    ctx.translate(360, midY + 18);
    guessWhichPlacard(ctx, state, 1080, 216);
    ctx.restore();

    ctx.save();
    ctx.translate(1800 - 92 - mysW, midY);
    guessWhichMysteryCard(
      ctx, img, state.sides[1].secret >= 0 ? D.characters[state.sides[1].secret] : null,
      D.sides[1], state.mode === "solo" ? "COMPUTER’S" : "TEAM 2", reveal1, mysW, mysH
    );
    ctx.restore();
  }

  drawAll(guessWhichSheetImage);
  if (!guessWhichSheetImage) {
    loadGuessWhichSheet(img => drawAll(img));
  }

  canvas.onclick = e => {
    const bounds = canvas.getBoundingClientRect();
    const px = ((e.clientX - bounds.left) / bounds.width) * canvas.width;
    const py = ((e.clientY - bounds.top) / bounds.height) * canvas.height;
    for (const r of rects) {
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        onFramePick(r.side, r.id);
        break;
      }
    }
  };
  return canvas;
}
