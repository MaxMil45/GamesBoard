// Controls, phone controller support, question pack import and 2D flat fallback for Trivial Chase.
function partyText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function quizSettings() {
  return row(
    btn(localStorage.getItem("gamesboard:timer") ? "Timer · 20 seconds" : "Timer · Off", () => {
      if (localStorage.getItem("gamesboard:timer")) localStorage.removeItem("gamesboard:timer");
      else localStorage.setItem("gamesboard:timer", "yes");
      intro(1);
    }),
  );
}

async function importQuestionPack(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 500000) throw Error("Choose a pack smaller than 500 KB.");
    const text = await file.text();
    let rows = text.split(/\r?\n/);
    if (/\.json$/i.test(file.name)) {
      const pack = JSON.parse(text);
      rows = (Array.isArray(pack) ? pack : pack.questions || []).map(item => {
        if (typeof item === "string") return item;
        const options = item?.options || item?.choices;
        if (!Array.isArray(options)) return "";
        return [item.category, item.question, item.answer, ...options.filter(x => x !== item.answer)].join("|");
      });
    }
    const valid = GamesBoardQuiz.validate(rows, GamesBoardQuiz.bank);
    if (!valid.length) throw Error("Include a category, new question, answer and three different wrong answers.");
    localStorage.setItem("gamesboard:trivia-pack", JSON.stringify(valid));
    openSettings();
  } catch (error) {
    const title = document.querySelector(".settings-overlay h2");
    if (title) title.textContent = error.message;
  }
}

function quiz() {
  const G = GamesBoardTrivial, Q = GamesBoardQuiz, session = s;
  const colors = G.teamColors.slice(0, teams);
  function stored(key) {
    try {
      const list = JSON.parse(localStorage.getItem("gamesboard:" + key));
      if (Array.isArray(list)) return list;
    } catch {}
    return [];
  }
  let history = stored("quiz-history");
  if (!s.match) {
    const decks = G.buildDecks(stored("trivia-pack"), history, shuffle);
    s.match = G.create(teams, { timed: Boolean(localStorage.getItem("gamesboard:timer")), decks });
  }
  let g = s.match, table, timerId, busy = false;
  // `locked` is the answer just given, held for a beat before the reveal.
  // `guesses` are what everyone else tapped on their phones. They are for fun and never touch the score.
  let locked = null, guesses = {};
  const lifetime = new MutationObserver(() => {
    if (s !== session || !table?.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timerId);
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
    table = trivialTable(colors, onTilePick, fallback, () => {
      if (!busy && g.phase === "roll") act({ type: "roll" });
    });
    if (table) lifetime.observe($, { childList: true });
  } catch (error) {
    console.warn("Trivial Chase is using the flat board", error);
  }

  function recordQuestionHistory(line) {
    if (!line) return;
    history = [line, ...history.filter(item => item !== line)].slice(0, 500);
    try {
      localStorage.setItem("gamesboard:quiz-history", JSON.stringify(history));
    } catch {}
  }

  function act(action) {
    if (busy || s !== session) return;
    clearTimeout(timerId);
    const mover = g.current;
    const payload = { ...action };
    if (payload.type === "roll") payload.die = rand(6) + 1;
    if (payload.type === "move") {
      payload.optionsOrder = shuffle([0, 1, 2, 3]);
      if (payload.to === 0 && g.players[g.current].tokens.length === G.categories.length && g.players.length === 1) {
        payload.category = rand(G.categories.length);
      }
    }
    if (payload.type === "pickCategory") payload.optionsOrder = shuffle([0, 1, 2, 3]);

    const res = G.apply(g, payload);
    g = s.match = res.state;
    s.step++;
    if (payload.type === "answer" && typeof sound === "function") {
      sound(g.result?.hit ? "hit" : "miss");
    }
    // The clock starts in render(), once the question is really on the screen.
    delete s.deadline;
    if (g.phase === "question") {
      recordQuestionHistory(g.question?.line);
      guesses = {};
    }

    if (table && res.events.length && payload.type !== "answer") {
      busy = true;
      render();
      table.play(res.events, mover, g, () => {
        busy = false;
        if (s === session) render();
      });
    } else {
      render();
    }
  }

  function answer(i) {
    if (busy || s !== session || g.phase !== "question" || locked !== null) return;
    clearTimeout(timerId);
    locked = i;
    // Mark the answer in place, so nothing on the screen moves before the reveal.
    $.querySelectorAll(".tc-choice").forEach((b, n) => b.classList.add(n === i ? "locked" : "faded"));
    broadcast();
    const reveal = () => {
      if (s !== session) return;
      locked = null;
      act({ type: "answer", choice: g.question.options[i] });
    };
    if (document.body.classList.contains("reduced-motion")) reveal();
    else setTimeout(reveal, 1100);
  }

  // Who may roll from the reveal: the same player after a right answer, otherwise the next one.
  const roller = () => g.phase === "reveal" && !g.result.hit ? (g.current + 1) % teams : g.current;

  function roll() {
    if (g.phase === "reveal") act({ type: "continue" });
    act({ type: "roll" });
  }

  // Each phone gets its own screen. The TV shows the question; phones answer it.
  companion = {
    session,
    together: () => false,
    open(i) {
      if (busy || locked !== null || g.phase === "over") return [];
      if (g.phase === "question") return i === g.current ? ["answer"] : i in guesses ? [] : ["guess"];
      if (g.phase === "roll" || g.phase === "reveal") return i === roller() ? ["roll"] : [];
      return i === G.actor(g) ? [g.phase === "choose" ? "move" : "pick"] : [];
    },
    // A value is the step it was meant for times 100, plus the choice, so a late tap never hits the next question.
    act(i, kind, value) {
      if (!this.open(i).includes(kind) || Math.floor(value / 100) !== s.step) return;
      const pick = value % 100;
      if (kind === "roll") roll();
      else if (kind === "answer") { if (pick < 4) answer(pick); }
      else if (kind === "pick") { if (G.categories[pick]) act({ type: "pickCategory", category: pick }); }
      else if (kind === "move") {
        if (G.reachable(g.players[g.current].pos, g.die).some(t => t.to === pick)) act({ type: "move", to: pick });
      } else if (pick < 4) {
        guesses[i] = pick;
        const strip = $.querySelector(".tq-players");
        if (strip) strip.innerHTML = playerStrip();
        broadcast();
      }
    },
    view(i) {
      const q = busy ? null : g.question, r = busy ? null : g.result, phase = busy ? "moving" : g.phase;
      const mine = this.open(i).some(kind => kind !== "guess"), cat = q && G.categories[q.category];
      return {
        kind: "trivial", phase, mine, step: s.step, active: player(g.current), chooser: player(G.actor(g)), next: player(roller()),
        answering: i === g.current, die: g.die, space: G.board[g.players[g.current].pos].name,
        categories: G.categories.map(({ name, gem, color, ink, symbol }) => ({ name, gem, color, ink, symbol })),
        players: g.players.map((p, n) => ({ name: player(n), color: colors[n], gems: p.tokens, me: n === i })),
        moves: mine && phase === "choose" ? destinations().map(d => ({ to: d.to, name: d.name, tag: d.gem || d.tag, color: d.color, ink: d.ink, prize: d.prize })) : [],
        ask: q && {
          prompt: q.line.split("|")[1], options: q.options, category: cat.id, stake: stake(q),
          picked: i === g.current ? (r ? q.options.indexOf(r.choice) : locked ?? -1) : guesses[i] ?? -1,
        },
        clock: q && !r && g.timed && locked === null ? { left: Math.max(0, (s.deadline || Date.now() + 20000) - Date.now()), total: 20000 } : null,
        result: r && { hit: r.hit, timedOut: r.timedOut, right: q.options.indexOf(r.right), hint: r.hint, title: verdict(r), final: r.final },
      };
    },
  };

  function onTilePick(index) {
    if (s !== session) return;
    if (!busy && g.phase === "choose") {
      const targets = G.reachable(g.players[g.current].pos, g.die);
      if (targets.some(t => t.to === index)) {
        act({ type: "move", to: index });
        return;
      }
    }
    inspect(index);
  }

  function describeSpace(space) {
    if (space.kind === "hub") return "Central Hub · Collect all 6 gems, then land here to win.";
    if (space.kind === "rollAgain") return "Roll Again · Keep your turn with a bonus die roll.";
    const cat = G.categories[space.category];
    if (space.kind === "hq") return cat.name + " Headquarters · Answer right to slot the " + cat.gem + " gem.";
    return cat.name + (space.spoke ? " · Spoke space" : " · Ring space") + " · Answer right to roll again.";
  }

  function inspect(index) {
    if (s !== session) return;
    const space = G.board[index];
    const box = $.querySelector(".tc-inspect");
    if (!box || !space) return;
    box.innerHTML = `<b>${partyText(space.name)}</b><span>${partyText(describeSpace(space))}</span>`;
  }

  function destinationLabel(target) {
    const space = G.board[target.to];
    if (space.kind === "hub") {
      const ready = g.players[g.current].tokens.length === G.categories.length;
      return ["Central Hub", ready ? "FINAL" : "Pick any", "#f4c85b"];
    }
    if (space.kind === "rollAgain") return ["Roll Again", "Bonus roll", "#f3be5a"];
    const cat = G.categories[space.category];
    const hasGem = g.players[g.current].tokens.includes(space.category);
    if (space.kind === "hq") return [cat.symbol + " " + cat.name, hasGem ? "HQ" : "HQ · GEM", cat.color];
    const viaHub = target.path.includes(0) ? "via Hub" : space.spoke ? "Spoke" : "Ring";
    return [cat.symbol + " " + cat.name, viaHub, cat.color];
  }

  function destinations() {
    const owned = g.players[g.current].tokens;
    return G.reachable(g.players[g.current].pos, g.die).map(target => {
      const space = G.board[target.to], cat = G.categories[space.category];
      const [name, tag, color] = destinationLabel(target);
      const prize = space.kind === "hq" && !owned.includes(space.category) || space.kind === "hub" && owned.length === 6;
      return { to: target.to, name, tag, color, ink: cat?.ink || "#1c1403", prize, gem: prize && cat ? cat.gem + " gem" : "" };
    }).sort((a, b) => b.prize - a.prize);
  }

  function stake(q) {
    if (q.final) return "Final question · Answer right to win";
    const gem = G.categories[q.category].gem;
    if (q.hq && !g.players[g.current].tokens.includes(q.category)) return "For the " + gem + " gem";
    return "Answer right to roll again";
  }

  function verdict(r) {
    if (r.earnedToken) return player(g.current) + " wins the " + G.categories[r.category].gem + " gem";
    return r.hit ? "Correct" : r.timedOut ? "Out of time" : "Not this time";
  }

  // One chip per player: gems so far, and a tick once their phone has an answer in.
  function playerStrip() {
    const r = g.phase === "reveal" ? g.result : null, right = r && g.question.options.indexOf(r.right);
    return g.players.map((p, i) => {
      const mark = i === g.current ? "" : r ? (i in guesses ? (guesses[i] === right ? "✓ Knew it" : "✗ Missed") : "") : i in guesses ? "Locked in" : "";
      const gems = G.categories.map(cat => `<i class="${p.tokens.includes(cat.id) ? "on" : ""} ${r?.earnedToken && i === g.current && cat.id === r.category ? "new" : ""}" style="--cat:${cat.color}"></i>`).join("");
      return `<div class="tq-player ${i === g.current ? "on" : ""}" style="--team:${colors[i]}"><b>${partyText(player(i))}</b><span aria-label="${p.tokens.length} of 6 gems">${gems}</span>${mark ? "<em>" + mark + "</em>" : ""}</div>`;
    }).join("");
  }

  // The question takes the whole screen. The board waits behind it.
  function questionStage() {
    const q = g.question, r = g.phase === "reveal" ? g.result : null, cat = G.categories[q.category];
    const prompt = q.line.split("|")[1], right = r && q.options.indexOf(r.right), chosen = r && q.options.indexOf(r.choice);
    const size = prompt.length < 42 ? "short" : prompt.length < 75 ? "" : "long";
    const answers = q.options.map((option, i) => {
      const look = r ? (i === right ? "right" : i === chosen ? "wrong" : "faded") : "";
      const mark = r && i === right ? "✓" : r && i === chosen ? "✗" : "ABCD"[i];
      return btn(`<b>${mark}</b><span>${partyText(option)}</span>`, () => answer(i), "tc-choice " + look, Boolean(r));
    }).join("");
    const again = r && (r.hit || teams === 1);
    return `<section class="tq ${q.final ? "tq-final" : ""} ${r ? (r.hit ? "tq-hit" : "tq-miss") : ""}" style="--band:${cat.color};--ink:${cat.ink}">
      <div class="tq-top">
        <span class="tq-cat"><i>${cat.symbol}</i>${partyText(cat.name)}</span>
        <span class="tq-stake">${r ? "" : partyText(stake(q))}</span>
        <span class="tq-who" style="--team:${colors[g.current]}">${partyText(player(g.current))}</span>
      </div>
      <h2 class="tq-ask ${size}">${partyText(prompt)}</h2>
      <div class="tq-answers tc-controls">${answers}</div>
      ${r ? `<div class="tq-result" aria-live="polite">
        <div><h3>${partyText(verdict(r))}</h3><p>${partyText(r.hint)}${!r.hit && r.final ? " Leave the Hub and come back to try again." : ""}</p></div>
        ${btn(r.hit ? "Roll again" : again ? "Next roll" : partyText(player(roller())) + "’s turn", again ? roll : () => act({ type: "continue" }), "primary")}
      </div>` : `<div class="tq-clock" ${g.timed ? "" : "hidden"}><i></i><b class="tc-clock"></b></div>`}
      <div class="tq-players">${playerStrip()}</div>
    </section>`;
  }

  function categoryStage() {
    const final = g.phase === "finalCategory", owned = g.players[g.current].tokens;
    const cards = G.categories.map(cat =>
      btn(`<i>${cat.symbol}</i><span>${partyText(cat.name)}</span>`, () => act({ type: "pickCategory", category: cat.id }), "tc-cat")
        .replace('class="tc-cat"', `class="tc-cat" style="--cat:${cat.color};--ink:${cat.ink}"`)).join("");
    return `<section class="tq tq-pick ${final ? "tq-final" : ""}" style="--band:#e8ad26;--ink:#1c1403">
      <div class="tq-top"><span class="tq-cat"><i>★</i>${final ? "Final question" : "Central Hub"}</span>
        <span class="tq-who" style="--team:${colors[G.actor(g)]}">${partyText(player(G.actor(g)))}</span></div>
      <h2 class="tq-ask">${final ? `Pick the last category for ${partyText(player(g.current))}` : "Pick any category"}</h2>
      <div class="tq-cats tc-controls">${cards}</div>
      <div class="tq-players">${playerStrip()}</div>
    </section>`;
  }

  function teamCard(p, i) {
    const earned = new Set(p.tokens);
    const gems = G.categories.map(cat => {
      const has = earned.has(cat.id);
      return `<span class="tc-gem ${has ? "earned" : ""}" style="--cat:${cat.color};--ink:${cat.ink}" title="${partyText(cat.name)}: ${has ? "Collected" : "Needed"}">${cat.symbol}</span>`;
    }).join("");
    return `<div class="tc-player ${i === g.current ? "tc-active" : ""}" style="--team:${colors[i]}">
      <div class="tc-player-head"><b>${partyText(player(i))}</b><strong>${p.tokens.length}/6 gems</strong></div>
      <div class="tc-gems" aria-label="${partyText(player(i))} has ${p.tokens.length} of 6 gems">${gems}</div>
    </div>`;
  }

  function actionPanel() {
    const cur = g.players[g.current];
    const space = G.board[cur.pos];
    const activeCat = space.category >= 0 ? G.categories[space.category] : null;
    const band = activeCat ? activeCat.color : "#e8ad26";
    const ink = activeCat ? activeCat.ink : "#14182a";

    if (busy) {
      return {
        band, ink, badge: "Moving",
        title: player(g.current),
        prompt: "Following the turn on the wheel…",
        controls: "",
      };
    }

    if (g.phase === "roll") {
      const readyForHub = cur.tokens.length === G.categories.length;
      return {
        band, ink,
        badge: readyForHub ? "All 6 gems · Reach the Hub!" : space.name,
        title: "Roll the die",
        prompt: readyForHub
          ? "Navigate back to the Central Hub with an exact roll for your Final Question."
          : describeSpace(space),
        controls: btn("Roll die", () => act({ type: "roll" }), "primary"),
      };
    }

    if (g.phase === "choose") {
      const buttons = destinations().map(d =>
        btn(
          `<span>${partyText(d.name)}</span><small>${partyText(d.tag)}</small>`,
          () => act({ type: "move", to: d.to }),
          "tc-dest",
        ).replace('class="tc-dest"', `class="tc-dest" style="--cat:${d.color}"`),
      ).join("");
      return {
        band: "#f2c14e", ink: "#14182a",
        badge: "Rolled " + g.die,
        title: "Choose a space",
        prompt: "Select a highlighted space on the wheel or choose a destination below.",
        controls: buttons,
      };
    }

    return { band, ink, badge: "", title: "", prompt: "", controls: "" };
  }

  function finishMatch() {
    const summary = Q.summarizeStats(g.stats || [], teams);
    const teamLines = summary.teams.map((t, i) =>
      `<small>${partyText(player(i))} · ${g.players[i].tokens.length}/6 gems · ${t.correct}/${t.asked} correct (${t.accuracy}%)${t.timedOut ? " · " + t.timedOut + " timed out" : ""}</small>`,
    ).join("");
    const catLines = summary.categories.length
      ? `<small><b>Overall (${summary.correct}/${summary.total} · ${summary.accuracy}%)</b></small>`
      : "";
    score = g.players.map((p, i) => (i === g.winner ? 7 : p.tokens.length));
    const winHint = g.result?.hint ? `<small>Winning answer: ${partyText(g.result.right)} — ${partyText(g.result.hint)}</small>` : "";
    return finish(`<div class="spark-stats">${winHint}${teamLines}${catLines}</div>`);
  }

  function render() {
    clearTimeout(timerId);
    actions = [];
    turn = G.actor(g);
    score = g.players.map(p => p.tokens.length);
    if (g.phase === "over") return finishMatch();

    // Set before draw(), because draw() also tells the phones how long is left.
    if (!busy && g.phase === "question" && g.timed) s.deadline ||= Date.now() + 20000;
    const card = actionPanel();
    const log = g.log.slice(-3).reverse().map(entry => `<div>${partyText(entry)}</div>`).join("");
    const legend = G.categories.map(cat =>
      `<span><i style="--cat:${cat.color}"></i>${partyText(cat.name)}</span>`,
    ).join("");

    const asking = !busy && !["roll", "choose"].includes(g.phase);
    draw(`<section class="tc-scene">
      <div class="tc-stage"></div>
      ${asking ? (g.question ? questionStage() : categoryStage()) : `<aside class="tc-right">
        <section class="tc-panel tc-action" style="--band:${card.band};--ink:${card.ink}">
          <div class="tc-label">
            <span>${partyText(player(turn))} · ${g.players[g.current].tokens.length}/6 gems</span>
          </div>
          ${card.badge ? `<div class="tc-badge">${partyText(card.badge)}</div>` : ""}
          <h2>${card.title}</h2>
          <div class="tc-prompt" aria-live="polite">${card.prompt}</div>
          <div class="tc-controls">${card.controls}</div>
        </section>
        <section class="tc-panel tc-history">
          <div class="tc-label">Turn log</div>
          ${log || "<div>Roll the die to start the chase.</div>"}
        </section>
      </aside>
      <aside class="tc-left">
        <section class="tc-panel">
          <div class="tc-label"><span>Round ${g.round}</span><span>Die · ${g.die}</span></div>
          <div class="tc-teams">${g.players.map(teamCard).join("")}</div>
          <div class="tc-legend">${legend}</div>
        </section>
        <section class="tc-panel tc-camera" data-tv>
          <div class="tc-inspect" aria-live="polite">
            <b>${busy ? "In motion…" : "On the wheel"}</b>
            <span>${table ? "Drag to orbit · Scroll to zoom" : "Flat wheel"}<br>Select any space to inspect or move</span>
          </div>
          ${table ? `<div class="tc-grid">${btn("Overview", () => table.preset(false))}${btn("Close up", () => table.preset(true))}</div>` : ""}
        </section>
      </aside>`}
    </section>`);

    const reachableIds = g.phase === "choose"
      ? G.reachable(g.players[g.current].pos, g.die).map(t => t.to)
      : [];
    const stage = $.querySelector(".tc-stage");
    if (table) {
      table.canvas.setAttribute("aria-label", "Trivial Chase wheel board. Drag to orbit or select a highlighted space.");
      stage.append(table.canvas);
      if (!busy) {
        table.update({
          positions: g.players.map(p => p.pos),
          tokensByTeam: g.players.map(p => p.tokens),
          active: g.current,
          reachable: reachableIds,
          question: g.phase === "question" || g.phase === "reveal" ? g.question : null,
          die: g.die,
        });
      }
    } else {
      stage.append(trivialFlat(g, colors, reachableIds, onTilePick));
    }

    if (asking && g.phase === "question" && g.timed) {
      const clockEl = $.querySelector(".tc-clock"), bar = $.querySelector(".tq-clock i");
      function tick() {
        if (!clockEl || !clockEl.isConnected || s !== session || g.phase !== "question") return;
        const left = s.deadline - Date.now();
        if (left <= 0) {
          act({ type: "answer", choice: null });
          return;
        }
        clockEl.textContent = Math.ceil(left / 1000) + " s";
        bar.style.transform = `scaleX(${left / 20000})`;
        timerId = setTimeout(tick, (left % 1000) || 1000);
      }
      tick();
    }
  }
  render();
}

function trivialFlat(g, colors, reachableIds, onPick) {
  const G = GamesBoardTrivial;
  const points = GamesBoardTable.wheelLayout(G.sectors, G.between, G.spokeLen);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  canvas.setAttribute("aria-label", "Trivial Chase flat wheel board. Select a space to move or inspect.");
  const ctx = canvas.getContext("2d");
  const reachSet = new Set(reachableIds);
  const scale = 1536 / 10.89;

  trivialPlan(ctx);

  // Draw all 61 spaces using the shared tile and hub artwork.
  points.forEach((pt, i) => {
    const space = G.board[i];
    const px = 768 + pt.x * scale;
    const py = 768 + pt.z * scale;
    ctx.save();
    ctx.translate(px, py);
    if (space.kind === "hub") {
      const size = pt.w * scale;
      ctx.save();
      ctx.translate(-size / 2, -size / 2);
      trivialHubFace(ctx, size);
      ctx.restore();
      if (reachSet.has(i)) {
        ctx.strokeStyle = "#ffd64a";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.51, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.rotate(-pt.rotY);
      const pw = pt.w * scale, ph = pt.d * scale;
      ctx.translate(-pw / 2, -ph / 2);
      trivialTileFace(ctx, space, pw, ph, Math.sin(pt.angle) > 0.22);
      if (reachSet.has(i)) {
        ctx.strokeStyle = "#ffd64a";
        ctx.lineWidth = 11;
        ctx.strokeRect(-4, -4, pw + 8, ph + 8);
      }
    }
    ctx.restore();
  });

  // Draw die readout in bottom-right corner.
  ctx.fillStyle = "#fff4d4";
  ctx.strokeStyle = "#d9a44b";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(1300, 1290, 150, 150, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#18293d";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 88px Georgia, serif";
  ctx.fillText(String(g.die), 1375, 1368);

  // Draw player movers with visible mini gem dots around each mover.
  g.players.forEach((p, idx) => {
    const pt = points[p.pos];
    const mates = g.players.map((x, j) => (x.pos === p.pos ? j : -1)).filter(j => j >= 0);
    const slot = mates.indexOf(idx);
    let ox = 0, oy = 0;
    if (mates.length > 1) {
      const a = -Math.PI / 2 + (slot / mates.length) * Math.PI * 2;
      const r = p.pos === 0 ? 58 : 26;
      ox = Math.cos(a) * r;
      oy = Math.sin(a) * r;
    }
    const mx = 768 + pt.x * scale + ox;
    const my = 768 + pt.z * scale + oy;
    ctx.beginPath();
    ctx.arc(mx, my, idx === g.current ? 30 : 25, 0, Math.PI * 2);
    ctx.fillStyle = colors[idx];
    ctx.fill();
    ctx.lineWidth = idx === g.current ? 6 : 4;
    ctx.strokeStyle = idx === g.current ? "#ffe066" : "#111a2e";
    ctx.stroke();
    p.tokens.forEach(catId => {
      const ga = -Math.PI / 2 + (catId / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(mx + Math.cos(ga) * 16, my + Math.sin(ga) * 16, 6, 0, Math.PI * 2);
      ctx.fillStyle = G.categories[catId].color;
      ctx.fill();
      ctx.strokeStyle = "#12182b";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  });

  canvas.onclick = e => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10.89;
    const z = ((e.clientY - rect.top) / rect.height - 0.5) * 10.89;
    let best = -1, bestDist = 0.95;
    points.forEach((pt, i) => {
      const dist = Math.hypot(pt.x - x, pt.z - z);
      const limit = i === 0 ? 1.05 : 0.58;
      if (dist <= limit && dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    if (best >= 0) onPick(best);
  };
  return canvas;
}
