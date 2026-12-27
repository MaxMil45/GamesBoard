// The Trivial Chase quiz show on the TV: the boards, the clock, and what each phone is told.
// Players with a phone all answer at once. Players without one answer on the TV, one after another.
function playShow() {
  const S = GamesBoardShow, session = s, colors = GamesBoardTrivial.teamColors.slice(0, teams), topics = GamesBoardTrivial.categories;
  const stored = key => {
    try {
      const list = JSON.parse(localStorage.getItem("gamesboard:" + key));
      if (Array.isArray(list)) return list;
    } catch {}
    return [];
  };
  const pack = GamesBoardQuiz.validate(stored("trivia-pack"), GamesBoardQuiz.bank);
  let history = stored("quiz-history");
  s.match ||= S.create(teams, { long:Boolean(localStorage.getItem("gamesboard:quiz-long")), slow:Boolean(localStorage.getItem("gamesboard:quiz-slow")), random:gameRandom });
  const g = s.match, CHOOSING = 15000;
  // `until` ends the clock on screen. `spent` is how long this board has been open, for the phones' speed bonus.
  let until = 0, spent = 0, was = Date.now(), timer, drawn = "", hurried = false;
  const total = () => (g.phase === "choose" ? CHOOSING : S.round(g).seconds * 1000) * (g.slow ? 2 : 1);
  // The final moves quickly, but lingers over a gem.
  const rest = () => (S.kind(g) === "final" ? (g.final.done ? 6500 : 4200) : S.kind(g) === "close" ? 11000 : 9000) * (g.slow ? 1.5 : 1);
  if (g.phase === "play" || g.phase === "choose") until = Date.now() + (s.remainingMs > 0 && s.remainingMs <= total() ? s.remainingMs : total());
  if (g.phase === "reveal") until = Date.now() + rest();

  const seats = g.players.map((_, i) => i), phone = i => Boolean(phoneNames[i]);
  const taps = i => g.ask ? Object.values(g.ask.took).filter(n => n === i).length : 0;
  // Who answers on the TV now. With no phones at all, that is everyone in turn.
  const actor = () => g.phase === "choose" ? (phone(g.chooser) ? -1 : g.chooser) : g.phase !== "play" ? -1 : seats.filter(i => !phone(i) && !S.done(g, i)).sort((a, b) => taps(a) - taps(b) || a - b)[0] ?? -1;
  const waiting = () => seats.filter(i => phone(i) && !g.ready.includes(i));

  function next() {
    if (s !== session || ["play", "choose", "over"].includes(g.phase)) return;
    const used = g.used.length;
    S.next(g, { random:gameRandom, history, pack });
    opened(used);
  }
  // Somebody chose a topic, or who to steal from.
  function choose(i, value) {
    if (s !== session) return;
    const steal = S.kind(g) === "steal", used = g.used.length, done = S.choose(g, i, value, { random:gameRandom, history, pack });
    if (done === false) return;
    if (steal) {
      sfx("coins");
      GamesBoardParty.callout("🦝 " + done + " points!", player(i) + " stole them from " + player(value), colors[i], { ms:2200 });
    }
    opened(used);
  }
  // Something new is on the screen: a board, a choice, a round card or the end.
  function opened(used) {
    s.step++;
    delete s.remainingMs;
    if (g.phase === "play") {
      const keys = g.used.slice(used);
      history = [...keys, ...history.filter(k => !keys.includes(k))].slice(0, 1500);
      try { localStorage.setItem("gamesboard:quiz-history", JSON.stringify(history)); } catch {}
      spent = 0;
      hurried = false;
      until = Date.now() + total();
      sfx("card");
    } else if (g.phase === "choose") {
      hurried = false;
      until = Date.now() + total();
      sfx("card");
    } else if (g.phase === "intro") sfx("set");
    render();
  }
  function ready(i) {
    if (!["intro", "reveal"].includes(g.phase) || g.ready.includes(i)) return;
    g.ready.push(i);
    // The last phone to say so moves the show on, unless someone without a phone still has to read the screen.
    if (!waiting().length && (g.phase === "reveal" || seats.every(phone))) next();
    else render();
  }
  function tap(i, tile, left) {
    if (s !== session || g.phase !== "play") return;
    const before = actor(), type = S.kind(g);
    if (!S.pick(g, i, tile, left)) return;
    if (type === "grab") sound(g.ask.good[tile] ? "hit" : "miss");
    else if (g.phase === "play") sfx("card");
    settle(before);
  }
  // After a tap or a timeout: show the answer, or hand the TV to the next player without a phone.
  function settle(before) {
    if (g.phase === "reveal") {
      s.step++;
      delete s.remainingMs;
      until = Date.now() + rest();
      const type = S.kind(g), hits = seats.filter(i => S.hit(g.ask, i));
      if (type !== "grab") sound(hits.length ? "hit" : "miss");
      const star = [...seats].sort((a, b) => g.players[b].streak - g.players[a].streak)[0], run = g.players[star].streak;
      const won = g.ask.won;
      if (won.length) {
        const [i, gem] = won[0], who = [...new Set(won.map(w => player(w[0])))].join(" & ");
        const six = seats.some(n => g.players[n].gems.length >= S.GEMS);
        sound("result");
        GamesBoardParty.callout(six ? "💎 All six gems!" : won.length > 1 ? "💎 Gems won!" : "💎 " + topics[gem].gem + " gem!", who, won.length > 1 ? "#ffd257" : colors[i], { ms:2300 });
      } else if (["quick", "topic", "steal"].includes(type) && run >= 3) GamesBoardParty.callout("🔥 " + run + " in a row!", player(star) + " is on fire. Harder questions are coming.", colors[star], { ms:1900 });
    } else if (actor() !== before && actor() >= 0) {
      const wanted = S.kind(g) === "grab" ? 12000 : total();
      until = Math.max(S.kind(g) === "grab" ? until : 0, Date.now() + wanted);
      hurried = false;
    }
    render();
  }
  function timeUp() {
    if (g.phase === "reveal") return next();
    if (g.phase === "choose") return choose(g.chooser, g.choices[Math.floor(gameRandom() * g.choices.length)]);
    const who = actor();
    // On the snatch board the clock belongs to everybody. Elsewhere each player on the TV gets their own.
    S.pass(g, S.kind(g) === "grab" || who < 0 ? seats : [who, ...seats.filter(phone)]);
    settle(who);
  }
  function tick() {
    clearTimeout(timer);
    if (s !== session || g.phase === "over" || g.phase === "intro") return;
    const now = Date.now(), gap = now - was;
    was = now;
    if (document.querySelector("dialog[open]")) until += gap;
    else if (g.phase === "play") spent += gap;
    const left = until - now;
    if (left <= 0) return timeUp();
    if (g.phase !== "reveal") {
      s.remainingMs = Math.max(1000, Math.min(total(), Math.round(left)));
      const bar = $.querySelector(".tq-clock i"), text = $.querySelector(".tq-clock b");
      if (bar) bar.style.transform = `scaleX(${Math.min(1, left / total())})`;
      if (text) text.textContent = Math.ceil(left / 1000);
      if (left < 5000 && !hurried) {
        hurried = true;
        $.querySelector(".tq-clock")?.classList.add("hurry");
        sfx("hurry");
      }
    } else {
      const label = $.querySelector(".qs-auto");
      if (label) label.textContent = "Moves on in " + Math.ceil(left / 1000);
    }
    timer = setTimeout(tick, 200);
  }

  const name = i => partyText(player(i));
  const place = n => n + (["st", "nd", "rd"][n - 1] || "th");
  const points = n => n.toLocaleString("en-GB");
  const plus = i => (g.ask.gain[i] > 0 ? "+" : "") + (g.ask.gain[i] || "0");
  // Six slots, one a topic. A gem fills its slot.
  const gems = (i, big = "") => `<i class="qs-gems ${big}" aria-label="${g.players[i].gems.length} of 6 gems" style="background:conic-gradient(${topics.map((t, n) =>
    `${g.players[i].gems.includes(n) ? t.color : "#39405e"} ${n * 60 + 3}deg ${n * 60 + 57}deg,#0b1024 ${n * 60 + 57}deg ${n * 60 + 63}deg`).join(",")})"></i>`;
  const goal = i => {
    const want = S.targets(g)[g.players[i].hit];
    return S.kind(g) === "final" || want === undefined ? "" : `<small>Next gem ${points(want)}</small>`;
  };
  function strip() {
    const lead = Math.max(...g.players.map(p => p.score)), now = actor();
    const crowd = seats.length > 4;
    return `<div class="tq-players qs-players ${crowd ? "crowd" : ""}">${seats.map(i => {
      const p = g.players[i], done = g.phase === "play" && S.done(g, i), out = done && g.ask.type === "grab";
      const final = S.kind(g) === "final" && g.ask, still = final && g.final.still.includes(i), fell = final && g.phase === "reveal" && g.ask.fell.includes(i);
      const note = final ? `<em class="${still ? "up" : "down"}">${fell ? "Knocked out" : !still ? "Out" : g.phase === "play" && done ? "✓ Locked in" : "Still in"}</em>` : g.phase === "choose" ? (i === g.chooser ? "<em>Choosing…</em>" : "") : g.phase === "reveal" ? `<em class="${g.ask.gain[i] > 0 ? "up" : g.ask.gain[i] < 0 ? "down" : ""}">${plus(i)}</em>` :
        g.phase === "play" ? `<em>${out ? "Out" : done ? "✓ Locked in" : i === now ? "Your turn" : phone(i) ? "Thinking…" : "Waiting"}</em>` :
        g.ready.includes(i) ? "<em>✓ Ready</em>" : "";
      return `<div class="tq-player ${i === now || done ? "on" : ""} ${final && !still && !fell ? "out" : ""}" style="--team:${colors[i]}">${gems(i)}<div><b>${lead && p.score === lead ? "👑 " : ""}${name(i)}</b><span><strong>${points(p.score)}</strong>${p.streak > 1 ? ` 🔥${p.streak}` : ""}</span>${crowd && note ? "" : goal(i)}</div>${note}</div>`;
    }).join("")}</div>`;
  }
  const rings = '<div class="tq-drift" aria-hidden="true"><i></i><i></i><i></i></div>';
  const tag = i => `<i class="qs-tag" style="--team:${colors[i]}">${name(i)}</i>`;

  function introStage() {
    const r = S.round(g), wait = waiting();
    const phones = seats.some(phone);
    return `<section class="tq qs-intro" style="--band:${r.color};--ink:#fff">${rings}
      <div class="tq-top"><span class="tq-cat">Round ${g.round + 1} of ${g.plan.length}</span></div>
      <div class="qs-title"><i>${r.icon}</i><h2>${r.name}</h2></div>
      <ol class="qs-how">${r.how.map((line, n) => `<li style="--i:${n}"><b>${n + 1}</b><span>${line}</span></li>`).join("")}</ol>
      <div class="qs-foot tc-controls">${btn("Start the round", next, "primary")}
        <span>${phones && wait.length ? "Waiting for " + wait.map(name).join(", ") + " to tap Ready" : phones ? "Everyone’s ready" : "No phones? Answer on this screen, one after another."}</span></div>
      ${strip()}</section>`;
  }

  // Choose a topic, or a player to steal from.
  function chooseStage() {
    const r = S.round(g), steal = S.kind(g) === "steal", now = actor(), who = name(g.chooser), left = Math.max(0, until - Date.now());
    const still = s.step + "|choose" === drawn;
    drawn = s.step + "|choose";
    return `<section class="tq qs-choose ${still ? "still" : ""}" style="--band:${r.color};--ink:#fff">${rings}
      <div class="tq-top"><span class="tq-cat"><i>${r.icon}</i>${r.name}</span><span></span><span class="tq-who" style="--team:${colors[g.chooser]}">${now >= 0 ? who + ", choose here" : who + ", use your phone"}</span></div>
      <h2 class="tq-ask short">${steal ? who + " was fastest! Steal from…" : who + ", choose a topic"}</h2>
      <p class="qs-task">${steal ? "Up to 150 points change hands." : "Everybody answers. " + who + " can score double."}</p>
      <div class="qs-tiles choose tc-controls" style="--across:${[1, 2, 3, 2][g.choices.length - 1] || 3}">${g.choices.map((n, i) => btn(steal ? `<span>${name(n)}</span><small>${points(g.players[n].score)} points</small>` : `<i>${topics[n].icon}</i><span>${topics[n].name}</span>`,
        () => choose(g.chooser, n), "qs-tile", now < 0).replace("<button ", `<button style="--i:${i};--tile:${steal ? colors[n] : topics[n].color}" `)).join("")}</div>
      <div class="tq-clock ${left < 5000 ? "hurry" : ""}"><i style="transform:scaleX(${Math.min(1, left / total())})"></i><b>${Math.ceil(left / 1000)}</b></div>
      ${strip()}</section>`;
  }

  function board(now) {
    const a = g.ask, out = g.phase === "reveal", can = i => now >= 0 && S.can(g, now, i);
    const go = i => () => tap(actor(), i, (until - Date.now()) / total());
    if (a.type === "grab" || a.type === "close") {
      return `<div class="qs-tiles ${a.type} tc-controls">${a.options.map((option, i) => {
        const who = a.took[i], taken = who !== undefined;
        const look = a.type === "grab" ? (taken || out ? (a.good[i] ? "right" : "wrong") : "") : out ? (a.place[i] < 3 ? "right" : "") : taken ? "locked" : "";
        const note = a.type === "close" && out ? `<small>${place(a.place[i] + 1)} · ${partyText(a.values[i])}</small>` : "";
        return btn(`<span>${partyText(option)}</span>${note}${taken ? tag(who) : ""}`, go(i), `qs-tile ${look} ${out && !taken ? "left" : ""}`, !can(i))
          .replace("<button ", `<button style="--i:${i};${taken ? "--team:" + colors[who] : ""}" `);
      }).join("")}</div>`;
    }
    return `<div class="tq-answers tc-controls ${a.type === "final" ? "qs-pair" : ""}">${a.options.map((option, i) => {
      const who = out ? seats.filter(n => a.picks[n] === i) : [];
      return btn(`<b>${out && i === a.answer ? "✓" : "ABCD"[i]}</b><span>${partyText(option)}</span>${who.length ? `<span class="tq-picks">${who.map(tag).join("")}</span>` : ""}`,
        go(i), "tc-choice " + (out ? (i === a.answer ? "right" : who.length ? "wrong" : "faded") : ""), !can(i));
    }).join("")}</div>`;
  }
  // The final's six topics: which is on now, and who took the gems so far.
  const track = () => `<div class="qs-track">${g.final.topics.map((n, i) => `<span class="${i < g.final.at ? "past" : i === g.final.at ? "now" : ""}" style="--tile:${topics[n].color}"><i>${topics[n].icon}</i>${topics[n].short}</span>`).join("")}</div>`;

  function playStage() {
    const a = g.ask, r = S.round(g), topic = topics[a.topic], out = g.phase === "reveal", now = actor(), level = ["quick", "topic", "steal"].includes(a.type) ? S.LEVELS[a.level] : null, final = a.type === "final";
    const alive = final ? seats.filter(i => g.final.still.includes(i)) : seats;
    const left = Math.max(0, until - Date.now());
    const size = a.type === "grab" || a.type === "close" ? "tight" : a.prompt.length < 42 ? "short" : a.prompt.length < 75 ? "" : "long";
    const best = a.type === "close" && out ? a.options[a.place.indexOf(0)] + ": " + a.values[a.place.indexOf(0)] + "." : "";
    const hits = seats.filter(i => S.hit(a, i));
    const says = final && out ? (a.won.length ? hits.map(i => player(i)).join(" & ") + (hits.length > 1 ? " win " : " wins ") + "the topic!" : g.final.done ? "Nobody takes this gem!" :
      a.fell.length ? a.fell.map(i => player(i)).join(" & ") + (a.fell.length > 1 ? " are out!" : " is out!") : hits.length ? "Everybody is still in!" : "All wrong, so all still in!")
      : a.type === "steal" && a.fastest >= 0 ? player(a.fastest) + " was fastest!"
      : level ? (hits.length === teams && teams > 1 ? "Everybody knew it!" : hits.length ? hits.map(i => player(i)).join(" & ") + " got it!" : "Nobody got that one!")
      : (() => { const most = Math.max(...a.gain), who = seats.filter(i => a.gain[i] === most); return most > 0 ? who.map(i => player(i)).join(" & ") + " did best: +" + most : "Nothing scored!"; })();
    const key = s.step + "|" + g.phase, still = key === drawn;
    drawn = key;
    return `<section class="tq qs-${a.type} ${still ? "still" : ""} ${out ? "tq-hit" : ""}" style="--band:${topic.color};--ink:${topic.ink}">${rings}
      <div class="tq-top"><span class="tq-cat"><i>${topic.icon}</i>${final ? topic.name + " · Gem " + (g.final.at + 1) + " of 6" : r.name + " · " + (g.item + 1) + " of " + S.items(g)}</span>
        ${level ? `<span class="qs-level" style="--level:${level.color}">${level.name} · ${level.points}${a.owner >= 0 ? " · double for " + name(a.owner) : ""}</span>` : "<span></span>"}
        <span class="tq-who" style="--team:${now >= 0 ? colors[now] : "#ffe3a0"}">${out ? "The answer" : now >= 0 ? name(now) + ", tap here" : "Use your phones"}</span></div>
      <h2 class="tq-ask ${size}">${a.type === "grab" ? "Grab the " + partyText(a.prompt[0].toLowerCase() + a.prompt.slice(1)).replace(/^real/, "real") : partyText(a.prompt)}</h2>
      ${out ? "" : `<p class="qs-task">${now >= 0 && !seats.some(phone) ? r.task.replace(/^Everyone:/, name(now) + ":") : final && alive.length < teams ? "Still in: " + alive.map(name).join(", ") : r.task}</p>`}
      ${final ? track() : ""}
      ${board(now)}
      ${out ? `<div class="tq-result" aria-live="polite"><div><h3>${partyText(says)}</h3><p>${partyText(a.fact || best || "Green answers were right.")}</p></div>
        <div class="qs-next">${btn("Next", next, "primary")}<small class="qs-auto"></small></div></div>`
        : `<div class="tq-clock ${left < 5000 ? "hurry" : ""}"><i style="transform:scaleX(${Math.min(1, left / total())})"></i><b>${Math.ceil(left / 1000)}</b></div>`}
      ${strip()}</section>`;
  }

  function render() {
    clearTimeout(timer);
    actions = [];
    turn = Math.max(0, actor());
    if (g.phase === "over") {
      score = g.players.map(S.total);
      const rows = S.order(g).map((i, n) => `<li style="--team:${colors[i]}"><b>${n + 1}</b><span>${name(i)}</span><strong>${gems(i)} ${g.players[i].gems.length} gem${g.players[i].gems.length === 1 ? "" : "s"} · ${points(g.players[i].score)}</strong><small>${g.players[i].right} of ${g.players[i].asked} right${g.players[i].best > 1 ? " · best run " + g.players[i].best : ""}</small></li>`).join("");
      return finish(`<ol class="qs-podium">${rows}</ol>`, true);
    }
    score = g.players.map(p => p.score);
    was = Date.now();
    draw(`<section class="tc-scene"><div class="tc-stage"></div>${g.phase === "intro" ? introStage() : g.phase === "choose" ? chooseStage() : playStage()}</section>`);
    tick();
  }

  companion = {
    session,
    together:() => true,
    open(i) {
      if (g.phase === "over") return [];
      if (g.phase === "choose") return i === g.chooser ? ["choose"] : [];
      if (g.phase === "play") return S.done(g, i) ? [] : ["pick"];
      return g.ready.includes(i) ? [] : ["ready"];
    },
    // A value is the step it was meant for times 100, plus the tile, so a late tap never hits the next board.
    act(i, kind, value) {
      if (!this.open(i).includes(kind) || Math.floor(value / 100) !== s.step) return;
      if (kind === "ready") ready(i);
      else if (kind === "choose") choose(i, value % 100);
      else tap(i, value % 100, 1 - spent / total());
    },
    view(i) {
      const a = g.ask, r = S.round(g), out = g.phase === "reveal", me = g.players[i];
      const rank = S.order(g), who = n => ({ name:player(n), color:colors[n] });
      const view = { kind:"quiz", step:s.step, phase:g.phase, type:S.kind(g), round:{ name:r.name, icon:r.icon, color:r.color, how:r.how, task:r.task, n:g.round + 1, of:g.plan.length, item:g.item + 1, items:S.items(g) },
        me:{ score:me.score, streak:me.streak, gems:me.gems, next:S.kind(g) === "final" ? 0 : S.targets(g)[me.hit] || 0, place:rank.indexOf(i) + 1, color:colors[i] }, colors:topics.map(t => t.color),
        players:rank.map(n => ({ ...who(n), score:g.players[n].score, gems:g.players[n].gems.length, out:Boolean(g.final && g.ask && !g.final.still.includes(n)), me:n === i, done:g.phase === "play" && S.done(g, n) })),
        ready:g.ready.includes(i), clock:g.phase === "play" || g.phase === "choose" ? { left:Math.max(0, until - Date.now()), total:total() } : null };
      if (g.phase === "choose") {
        const steal = view.type === "steal";
        view.choose = { mine:i === g.chooser, who:player(g.chooser), steal, options:g.choices.map(n => steal ? { n, name:player(n), note:points(g.players[n].score) + " points", color:colors[n] } :
          { n, name:topics[n].name, note:"", icon:topics[n].icon, color:topics[n].color }) };
      } else if (a) {
        const topic = topics[a.topic], took = {};
        // Taken tiles are public, as they are on the TV. Everything else waits for the answer.
        for (const [tile, n] of Object.entries(a.took)) took[tile] = { ...who(n), me:n === i, good:a.type === "grab" ? a.good[tile] : null };
        view.ask = { prompt:a.prompt, options:a.options, topic:{ name:topic.name, color:topic.color, ink:topic.ink, icon:topic.icon }, level:a.level === undefined ? null : S.LEVELS[a.level], double:a.owner === i,
          picked:a.picks[i], took, out:a.out.includes(i), done:S.done(g, i) };
        if (view.type === "final") view.final = { gem:g.final.at + 1, still:g.final.still.includes(i), fell:out && a.fell.includes(i), done:g.final.done, topic:topic.name };
        if (out) view.result = { gems:a.won.filter(w => w[0] === i).map(w => topics[w[1]].gem), hit:S.hit(a, i), gain:a.gain[i], fact:a.fact || "",
          right:a.type === "grab" ? a.good.flatMap((x, n) => x ? [n] : []) : a.type === "close" ? [a.place.indexOf(0)] : [a.answer],
          notes:a.type === "close" ? a.options.map((_, n) => `${place(a.place[n] + 1)} · ${a.values[n]}`) : null };
      }
      return view;
    },
  };
  render();
}
