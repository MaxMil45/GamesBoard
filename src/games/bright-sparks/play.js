// Controls, phone controller support, question pack import and 2D flat fallback for Trivial Chase.
function partyText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function quizLevel() {
  const level = localStorage.getItem("gamesboard:quiz-level");
  return level === "easy" || level === "hard" ? level : "normal";
}

function quizSettings() {
  const wheel = localStorage.getItem("gamesboard:quiz-style") === "wheel", long = localStorage.getItem("gamesboard:quiz-long"), slow = localStorage.getItem("gamesboard:quiz-slow");
  const timer = localStorage.getItem("gamesboard:timer"), short = localStorage.getItem("gamesboard:quiz-goal") !== "6";
  const toggle = (key, value) => () => {
    if (value === null) localStorage.removeItem("gamesboard:" + key);
    else localStorage.setItem("gamesboard:" + key, value);
    intro(1);
  };
  const style = btn("<b>Style · " + (wheel ? "Gem wheel" : "Quiz show") + "</b><small>" + (wheel ? "The board game. Roll, move round the wheel and collect gems." :
    "Everyone plays at once. Win six gems over a mix of rounds.") + "</small>", toggle("quiz-style", wheel ? null : "wheel"), wheel ? "" : "on");
  const level = quizLevel(), questions = btn("<b>Questions · " + { easy:"Easy", normal:"Normal", hard:"Hard" }[level] + "</b><small>" + {
    easy:"60% easy, 30% medium, 10% hard.", normal:"A third easy, a third medium, a third hard.", hard:"10% easy, 30% medium, 60% hard." }[level] + "</small>",
    toggle("quiz-level", { easy:null, normal:"hard", hard:"easy" }[level]), level === "normal" ? "" : "on");
  if (!wheel) return '<div class="yk-house">' + style + questions +
    btn("<b>Length · " + (long ? "Long" : "Short") + "</b><small>" + (long ? "Six rounds. About 20 minutes." : "Four rounds. About 10 minutes.") + "</small>", toggle("quiz-long", long ? null : "yes"), long ? "on" : "") +
    btn("<b>Clock · " + (slow ? "Relaxed" : "Normal") + "</b><small>" + (slow ? "Twice as long to answer." : "20 seconds for most questions, 10 in the final.") + "</small>", toggle("quiz-slow", slow ? null : "yes"), slow ? "on" : "") + "</div>";
  return '<div class="yk-house">' + style + questions +
    btn("<b>Gems to win · " + (short ? "Three" : "All six") + "</b><small>" + (short ? "A quick show. Any three gems, then the final question." :
      "The full chase. One gem from every topic, then the final question.") + "</small>", toggle("quiz-goal", short ? "6" : null), short ? "on" : "") +
    btn("<b>Timer · " + (timer ? "20 seconds" : "Off") + "</b><small>" + (timer ? "Answer before the bar runs out." : "Take as long as you like over each question.") + "</small>",
      toggle("timer", timer ? null : "yes"), timer ? "on" : "") + "</div>";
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
    const title = document.querySelector(".settings-overlay h2");
    if (title) title.textContent = `Imported ${valid.length} custom ${valid.length === 1 ? "question" : "questions"}`;
  } catch (error) {
    const title = document.querySelector(".settings-overlay h2");
    if (title) title.textContent = error.message;
  } finally {
    event.target.value = "";
  }
}

function quiz() {
  // The quiz show is the usual game. A saved wheel game carries on as one.
  if (s.match ? s.match.show : localStorage.getItem("gamesboard:quiz-style") !== "wheel") return playShow();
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
    s.match = G.create(teams, { timed: Boolean(localStorage.getItem("gamesboard:timer")), decks, difficulty:quizLevel(),
      goal: localStorage.getItem("gamesboard:quiz-goal") === "6" ? 6 : 3, starter:Math.floor(gameRandom() * teams) });
  }
  let g = s.match, table, timerId, animTimer, busy = false;
  let deadline = null;
  // Reconstruct local countdown from saved remainingMs (never an expired epoch deadline).
  delete s.deadline;
  if (g.phase === "question" && g.timed) {
    const ms = Number.isFinite(s.remainingMs) && s.remainingMs > 0 && s.remainingMs <= 20000 ? s.remainingMs : 20000;
    deadline = Date.now() + ms;
  }
  // This is a question show: the wheel turns behind it, and comes to the front only while a piece moves
  // or when someone asks to see it.
  let wheel = false;
  const goal = G.goal(g);
  // `locked` is the answer just given, held for a beat before the reveal.
  // `guesses` are what everyone else tapped on their phones. They are for fun and never touch the score.
  let locked = null, guesses = {};
  const lifetime = new MutationObserver(() => {
    if (s !== session || !table?.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timerId);
      clearTimeout(animTimer);
      table?.dispose();
    }
  });
  function fallback() {
    lifetime.disconnect();
    // An answer already given still has its reveal on the way.
    if (locked === null) clearTimeout(animTimer);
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
    history = [line, ...history.filter(item => item !== line)].slice(0, 1500);
    try {
      localStorage.setItem("gamesboard:quiz-history", JSON.stringify(history));
    } catch {}
  }

  function syncTable(state) {
    if (!table) return;
    const reachableIds = state.phase === "choose" ? G.choices(state).map(t => t.to) : [];
    table.update({
      positions: state.players.map(p => p.pos),
      tokensByTeam: state.players.map(p => p.tokens),
      active: state.current,
      reachable: reachableIds,
      question: state.phase === "question" || state.phase === "reveal" ? state.question : null,
      die: state.die,
    });
  }

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session) return;
    clearTimeout(timerId);
    clearTimeout(animTimer);
    const before = g, mover = g.current;
    wheel = false;
    const payload = { ...action };
    if (payload.type === "roll") payload.die = rand(6) + 1;
    if (payload.type === "move") {
      payload.optionsOrder = shuffle([0, 1, 2, 3]);
      if (payload.to === 0 && G.ready(g) && g.players.length === 1) {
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
    deadline = null;
    if (g.result?.earnedToken) {
      const cat = G.categories[g.result.category];
      sfx("set");
      GamesBoardParty.callout(cat.gem + " gem!", player(mover) + " now has " + g.players[mover].tokens.length + " of " + G.goal(g), cat.color, { ms: 1700 });
    }
    delete s.remainingMs;
    delete s.deadline;
    if (g.phase === "question") {
      recordQuestionHistory(g.question?.line);
      guesses = {};
    }

    const still = document.body.matches(".reduced-motion,.low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (payload.type === "roll" && !still) {
      busy = "roll";
      render();
      tumble();
    } else if (payload.type === "move" && table && !still) {
      busy = "move";
      render();
      syncTable(before);
      table.play(res.events, mover, g, () => {
        if (s === session) splash();
      });
    } else {
      // The answer stays up long enough to be enjoyed before anyone can spin again.
      if (payload.type === "answer" && g.phase === "reveal") GamesBoardBeat.play({ session, size:g.result.earnedToken ? "turn" : "short", who:player(mover), color:colors[mover], icon:g.result.earnedToken ? "💎" : g.result.hit ? "✅" : "❌",
        lines:[verdict(g.result) + (g.result.hit ? "!" : ". It was " + g.result.right + ".")], next:g.result.hit ? "" : player(roller()) + ", you’re up!", nextColor:colors[roller()], done:render });
      render();
    }
  }

  // The die spins on screen and lands on the number the rules already know.
  function tumble() {
    sfx("dice");
    let left = 9;
    const turn = () => {
      const face = $.querySelector(".tq-die");
      if (s !== session || !face) return;
      face.innerHTML = pips(--left ? 1 + (g.die + left) % 6 : g.die);
      if (left) {
        animTimer = setTimeout(turn, 60 + (9 - left) * 12);
        return;
      }
      face.classList.add("landed");
      animTimer = setTimeout(() => {
        busy = false;
        if (s === session) render();
      }, 620);
    };
    turn();
  }

  // The topic fills the screen for a moment before its question.
  function splash() {
    const scene = $.querySelector(".tc-scene");
    if (!g.question || !scene) {
      busy = false;
      return render();
    }
    const cat = G.categories[g.question.category];
    scene.insertAdjacentHTML("beforeend", `<div class="tq-splash" style="--band:${cat.color};--ink:${cat.ink}"><i>${cat.icon}</i><b>${partyText(cat.name)}</b><span>${partyText(stake(g.question))}</span></div>`);
    sfx("card");
    animTimer = setTimeout(() => {
      busy = false;
      if (s === session) render();
    }, 1150);
  }

  function answer(i) {
    if (busy || s !== session || g.phase !== "question" || locked !== null) return;
    clearTimeout(timerId);
    clearTimeout(animTimer);
    locked = i;
    // Mark the answer in place, so nothing on the screen moves before the reveal.
    $.querySelectorAll(".tc-choice").forEach((b, n) => b.classList.add(n === i ? "locked" : "faded"));
    broadcast();
    const reveal = () => {
      if (s !== session) return;
      locked = null;
      act({ type: "answer", choice: g.question.options[i] });
    };
    if (document.body.matches(".reduced-motion,.low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches) reveal();
    else animTimer = setTimeout(reveal, 1100);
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
      if (busy || GamesBoardBeat.holding(s) || locked !== null || g.phase === "over") return [];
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
        if (G.choices(g).some(t => t.to === pick)) act({ type: "move", to: pick });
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
        goal, categories: G.categories.map(({ name, gem, color, ink, icon }) => ({ name, gem, color, ink, symbol: icon })),
        players: g.players.map((p, n) => ({ name: player(n), color: colors[n], gems: p.tokens, me: n === i })),
        moves: mine && phase === "choose" ? destinations().map(d => ({ to: d.to, icon: d.icon, name: d.name, tag: d.gem || d.tag, color: d.color, ink: d.ink, prize: d.prize })) : [],
        ask: q && {
          prompt: q.line.split("|")[1], options: q.options, category: cat.id, stake: stake(q),
          picked: i === g.current ? (r ? q.options.indexOf(r.choice) : locked ?? -1) : guesses[i] ?? -1,
        },
        clock: q && !r && g.timed && locked === null ? { left: Math.max(0, (deadline || Date.now() + 20000) - Date.now()), total: 20000 } : null,
        result: r && { hit: r.hit, timedOut: r.timedOut, right: q.options.indexOf(r.right), hint: r.hint, title: verdict(r), final: r.final },
      };
    },
  };

  function onTilePick(index) {
    if (s !== session) return;
    if (!busy && g.phase === "choose") {
      if (G.choices(g).some(t => t.to === index)) {
        act({ type: "move", to: index });
        return;
      }
    }
  }

  // One card per topic on offer: what it is, and why you might want it.
  function destinations() {
    return G.choices(g).map(({ to, prize, gap }) => {
      const space = G.board[to], cat = G.categories[space.category];
      const near = G.ready(g) ? "the Final Question" : "a gem";
      const steps = gap === 1 ? "1 step from " + near : gap + " steps from " + near;
      if (space.kind === "hub") return { to, prize, icon: prize ? "👑" : "🎯", name: prize ? "Central Hub" : "Any topic", tag: prize ? "Final Question!" : "You choose", color: "#f4c85b", ink: "#1c1403" };
      if (space.kind === "rollAgain") return { to, prize, icon: "🎲", name: "Roll again", tag: "Free roll · " + steps, color: "#f3be5a", ink: "#1c1403" };
      return { to, prize, icon: cat.icon, name: cat.name, tag: prize ? "Win the " + cat.gem + " gem" : steps, color: cat.color, ink: cat.ink, gem: prize ? cat.gem + " gem" : "" };
    });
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
      return `<div class="tq-player ${i === g.current ? "on" : ""}" style="--team:${colors[i]}"><b>${partyText(player(i))}</b><span aria-label="${p.tokens.length} of ${goal} gems">${gems}</span>${mark ? "<em>" + mark + "</em>" : ""}</div>`;
    }).join("");
  }

  // After the reveal, everyone who tapped an answer is shown beside it. Being wrong is more fun in company.
  function picked(i, chosen) {
    if (!Object.keys(guesses).length) return "";
    const who = g.players.map((_, n) => n).filter(n => (n === g.current ? chosen : guesses[n]) === i);
    return who.length ? `<span class="tq-picks">${who.map((n, k) => `<i style="--team:${colors[n]};--k:${k}">${partyText(player(n))}</i>`).join("")}</span>` : "";
  }
  // The question takes the whole screen. The board waits behind it.
  function questionStage() {
    const q = g.question, r = g.phase === "reveal" ? g.result : null, cat = G.categories[q.category];
    const prompt = q.line.split("|")[1], right = r && q.options.indexOf(r.right), chosen = r && q.options.indexOf(r.choice);
    const size = prompt.length < 42 ? "short" : prompt.length < 75 ? "" : "long";
    const answers = q.options.map((option, i) => {
      const look = r ? (i === right ? "right" : i === chosen ? "wrong" : "faded") : "";
      const mark = r && i === right ? "✓" : r && i === chosen ? "✗" : "ABCD"[i];
      return btn(`<b>${mark}</b><span>${partyText(option)}</span>${r ? picked(i, chosen) : ""}`, () => answer(i), "tc-choice " + look, Boolean(r));
    }).join("");
    const again = r && (r.hit || teams === 1);
    return `<section class="tq ${q.final ? "tq-final" : ""} ${r ? (r.hit ? "tq-hit" : "tq-miss") : ""}" style="--band:${cat.color};--ink:${cat.ink}">
      ${backdrop}
      <div class="tq-top">
        <span class="tq-cat"><i>${cat.icon}</i>${partyText(cat.name)}</span>
        <span class="tq-stake">${r ? "" : partyText(stake(q))}</span>
        <span class="tq-who" style="--team:${colors[g.current]}">${partyText(player(g.current))}</span>
      </div>
      <h2 class="tq-ask ${size}">${partyText(prompt)}</h2>
      <div class="tq-answers tc-controls">${answers}</div>
      ${r ? `<div class="tq-result" aria-live="polite">
        <div><h3>${partyText(verdict(r))}</h3><em>${partyText(quip(r))}</em><p>${partyText(r.hint)}${!r.hit && r.final ? " Leave the Hub and come back to try again." : ""}</p></div>
        ${btn(r.hit ? "Roll again" : again ? "Next roll" : partyText(player(roller())) + "’s turn", again ? roll : () => act({ type: "continue" }), "primary")}
      </div>` : `<div class="tq-clock" ${g.timed ? "" : "hidden"}><i></i><b class="tc-clock"></b></div>`}
      <div class="tq-players">${playerStrip()}</div>
    </section>`;
  }

  function categoryStage() {
    const final = g.phase === "finalCategory";
    const cards = G.categories.map(cat =>
      btn(`<i>${cat.icon}</i><span>${partyText(cat.name)}</span>`, () => act({ type: "pickCategory", category: cat.id }), "tc-cat")
        .replace('class="tc-cat"', `class="tc-cat" style="--cat:${cat.color};--ink:${cat.ink}"`)).join("");
    return `<section class="tq tq-pick ${final ? "tq-final" : ""}" style="--band:#e8ad26;--ink:#1c1403">
      <div class="tq-top"><span class="tq-cat"><i>★</i>${final ? "Final question" : "Central Hub"}</span>
        <span class="tq-who" style="--team:${colors[G.actor(g)]}">${partyText(player(G.actor(g)))}</span></div>
      <h2 class="tq-ask">${final ? `Pick the last category for ${partyText(player(g.current))}` : "Pick any category"}</h2>
      <div class="tq-cats tc-controls">${cards}</div>
      <div class="tq-players">${playerStrip()}</div>
    </section>`;
  }

  // Slow rings of light behind the question, in the colour of the topic or the team.
  const backdrop = '<div class="tq-drift" aria-hidden="true"><i></i><i></i><i></i></div>';
  const pips = n => Array.from({ length: 9 }, (_, i) => `<i class="${{ 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n].includes(i) ? "on" : ""}"></i>`).join("");

  // How many this team has answered correctly in a row, up to now.
  function streak(i) {
    const own = g.stats.filter(e => e.team === i);
    let run = 0;
    while (run < own.length && own[own.length - 1 - run].correct) run++;
    return run;
  }
  // The host has something to say about every answer.
  function quip(r) {
    const run = streak(g.current), knew = Object.values(guesses).filter(n => n === g.question.options.indexOf(r.right)).length;
    const lines = r.hit ? (run >= 3 ? [run + " in a row. Somebody stop them!", run + " on the trot. Unstoppable!"] : ["Spot on!", "No hesitation there.", "Textbook.", "The crowd goes wild."])
      : r.timedOut ? ["Tick, tock. Too late!", "The clock wins this one."]
      : knew ? [knew === 1 ? "Someone on the sofa knew that one." : knew + " people on the sofa knew that one."]
      : ["Ooh, so close.", "Brave guess.", "That one fooled everybody.", "Back to the books."];
    return lines[g.stats.length % lines.length];
  }

  // Six slices, one for each topic. Won gems light up; the rest wait in outline.
  function gemWheel(p, i) {
    const slice = (cat, k) => {
      const at = (r, turn) => `${(100 + r * Math.sin(turn)).toFixed(1)} ${(100 - r * Math.cos(turn)).toFixed(1)}`, a = (k - .5) * Math.PI / 3 + .03, b = (k + .5) * Math.PI / 3 - .03, mid = k * Math.PI / 3;
      const won = p.tokens.includes(cat.id), [x, y] = at(58, mid).split(" ");
      return `<g class="${won ? "won" : ""}" style="--cat:${cat.color}"><path d="M${at(16, a)}L${at(92, a)}A92 92 0 0 1 ${at(92, b)}L${at(16, b)}Z"/><text x="${x}" y="${y}">${cat.icon}</text></g>`;
    };
    return `<svg class="tq-gems" viewBox="0 0 200 200" role="img" aria-label="${partyText(player(i))} has ${p.tokens.length} of ${goal} gems" style="--team:${colors[i]}"><circle cx="100" cy="100" r="98"/>${G.categories.map(slice).join("")}<circle class="hub" cx="100" cy="100" r="15"/></svg>`;
  }

  function showTop(label) {
    return `<div class="tq-top"><span class="tq-cat">${label}</span><span class="tq-stake">Round ${g.round}</span>
      <span class="tq-who" style="--team:${colors[turn]}">${partyText(player(turn))}</span></div>`;
  }

  function rollStage() {
    const p = g.players[g.current], final = G.ready(g), run = streak(g.current), left = goal - p.tokens.length;
    const news = busy ? "Here it comes…" : final ? "Every gem is home. Reach the Central Hub for the Final Question." :
      p.tokens.length ? `${left} more ${left === 1 ? "gem" : "gems"} to go.` : "Roll, pick a topic, answer. Collect " + (goal === 6 ? "all six gems." : goal + " gems.");
    return `<section class="tq tq-roll" style="--band:${colors[g.current]};--ink:#10142d">
      ${backdrop}
      ${showTop("<i>🎲</i>Trivial Chase")}
      <div class="tq-duo">
        ${gemWheel(p, g.current)}
        <div class="tq-call">
          <h2>${partyText(player(g.current))}${busy ? " rolls" : ", you’re up!"}</h2>
          <p aria-live="polite">${news}</p>
          ${run > 1 ? `<p class="tq-streak">🔥 ${run} right in a row</p>` : ""}
          <div class="tq-go"><span class="tq-die">${pips(g.die)}</span>
            ${busy ? "" : `<div class="tc-controls">${btn("Roll die", () => act({ type: "roll" }), "primary")}</div>`}</div>
        </div>
      </div>
      <div class="tq-players">${playerStrip()}</div>
      ${busy ? "" : wheelButton()}
    </section>`;
  }

  function topicStage() {
    const cards = destinations();
    return `<section class="tq tq-topics" style="--band:${colors[g.current]};--ink:#10142d">
      ${showTop(`<span class="tq-die small">${pips(g.die)}</span>Rolled ${g.die}`)}
      <h2 class="tq-ask">${cards.length > 1 ? "Pick your topic" : "Only one way to go"}</h2>
      <div class="tq-cats tc-controls" style="--n:${cards.length}">${cards.map((d, i) =>
        btn(`<i>${d.icon}</i><b>${partyText(d.name)}</b><small>${partyText(d.tag)}</small>`, () => act({ type: "move", to: d.to }), "tc-dest")
          .replace('class="tc-dest"', `class="tc-dest${d.prize ? " prize" : ""}" style="--cat:${d.color};--ink:${d.ink};--i:${i}"`)).join("")}</div>
      <div class="tq-players">${playerStrip()}</div>
      ${wheelButton()}
    </section>`;
  }
  const wheelButton = () => btn("See the wheel", () => { wheel = true; render(); }, "tq-peek");

  function finishMatch() {
    const summary = Q.summarizeStats(g.stats || [], teams);
    const teamLines = summary.teams.map((t, i) =>
      `<small>${partyText(player(i))} · ${g.players[i].tokens.length}/${goal} gems · ${t.correct}/${t.asked} correct (${t.accuracy}%)${t.timedOut ? " · " + t.timedOut + " timed out" : ""}</small>`,
    ).join("");
    const catLines = summary.categories.length
      ? `<small><b>Overall (${summary.correct}/${summary.total} · ${summary.accuracy}%)</b></small>`
      : "";
    score = g.players.map((p, i) => (i === g.winner ? goal + 1 : p.tokens.length));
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
    if (!busy && g.phase === "question" && g.timed && locked === null) {
      if (deadline === null) deadline = Date.now() + 20000;
      s.remainingMs = Math.max(1000, Math.min(20000, Math.round(deadline - Date.now())));
    }
    const moving = busy === "move";
    const stageHtml = moving || wheel ? `<div class="tq-moving">${moving ? "<b>" + partyText(player(g.current)) + " is on the move</b>" :
        "<b>" + partyText(player(turn)) + " · " + partyText(G.board[g.players[g.current].pos].name) + "</b>" + btn("Back to the show", () => { wheel = false; render(); }, "primary")}
        <div class="tq-players">${playerStrip()}</div></div>`
      : g.question && !busy ? questionStage() : g.phase === "roll" || busy ? rollStage() : g.phase === "choose" ? topicStage() : categoryStage();
    draw(`<section class="tc-scene"><div class="tc-stage"></div>${stageHtml}</section>`);

    const reachableIds = g.phase === "choose"
      ? G.choices(g).map(t => t.to)
      : [];
    const stage = $.querySelector(".tc-stage");
    if (table) {
      table.canvas.setAttribute("aria-label", "Trivial Chase wheel board. Drag to orbit or select a highlighted space.");
      stage.append(table.canvas);
      // Skip updating the hidden 3D wheel while .tq covers the screen.
      if (!busy && wheel) syncTable(g);
    } else {
      stage.append(trivialFlat(g, colors, reachableIds, onTilePick));
    }

    if (!busy && g.phase === "question" && g.timed && locked === null) {
      const clockEl = $.querySelector(".tc-clock"), bar = $.querySelector(".tq-clock i");
      let lastTick = Date.now();
      function tick() {
        if (!clockEl || !clockEl.isConnected || s !== session || g.phase !== "question" || locked !== null) return;
        const now = Date.now();
        const gap = now - lastTick;
        lastTick = now;
        if (document.querySelector("dialog[open]")) {
          deadline += gap;
          s.remainingMs = Math.max(1000, Math.min(20000, Math.round(deadline - now)));
          timerId = setTimeout(tick, 200);
          return;
        }
        const left = deadline - now;
        if (left <= 0) {
          deadline = null;
          delete s.remainingMs;
          act({ type: "answer", choice: null });
          return;
        }
        s.remainingMs = Math.max(1000, Math.min(20000, Math.round(left)));
        clockEl.textContent = Math.ceil(left / 1000) + " s";
        bar.style.transform = `scaleX(${Math.max(0, Math.min(1, left / 20000))})`;
        timerId = setTimeout(tick, Math.min(250, (left % 1000) || 250));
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
