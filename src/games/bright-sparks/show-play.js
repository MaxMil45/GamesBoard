// The Trivial Chase quiz show on the TV: the boards, the clock, and what each phone is told.
// Players with a phone all answer at once. Players without one answer on the TV, one after another.
function playShow() {
  const S = GamesBoardShow, Stage = GamesBoardStage, session = s, colors = GamesBoardTrivial.teamColors.slice(0, teams), topics = GamesBoardTrivial.categories;
  const stored = key => {
    try {
      const list = JSON.parse(localStorage.getItem("gamesboard:" + key));
      if (Array.isArray(list)) return list;
    } catch {}
    return [];
  };
  const pack = GamesBoardQuiz.validate(stored("trivia-pack"), GamesBoardQuiz.bank);
  let history = stored("quiz-history");
  s.match ||= S.create(teams, { long:Boolean(localStorage.getItem("gamesboard:quiz-long")), slow:Boolean(localStorage.getItem("gamesboard:quiz-slow")), difficulty:quizLevel(), random:gameRandom });
  const g = s.match, CHOOSING = 15000;
  // `until` ends the clock on screen. `spent` is how long this board has been open, for the phones' speed bonus.
  let until = 0, spent = 0, was = Date.now(), timer, drawn = "", hurried = false;
  // Between rounds the scores come first, then the rules. `awarded` is when the last gem was won, so a redraw carries its flight on.
  let standing = 0, waitingOn, awarded = 0;
  // While the camera swings to a new topic the question is held back, on the TV and on the phones, and no clock runs.
  const SWING = 1100, HOLD = 1900;
  let held = 0;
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
    const steal = S.kind(g) === "steal", used = g.used.length, had = g.players[i].gems.length, done = S.choose(g, i, value, { random:gameRandom, history, pack });
    if (done === false) return;
    if (steal) {
      sfx("coins");
      const won = g.players[i].gems.slice(had).map(n => topics[n].gem);
      GamesBoardParty.callout("🦝 " + done + " points!", player(i) + " stole them from " + player(value) + (won.length ? " and won the " + won.join(" and ") + (won.length > 1 ? " gems!" : " gem!") : ""), colors[i], { ms:1700, minor:true });
    }
    opened(used);
  }
  // Something new is on the screen: a board, a choice, a round card or the end.
  function opened(used) {
    s.step++;
    delete s.remainingMs;
    standing = 0;
    awarded = 0;
    if (g.phase === "play") {
      const keys = g.used.slice(used);
      history = [...keys, ...history.filter(k => !keys.includes(k))].slice(0, 1500);
      try { localStorage.setItem("gamesboard:quiz-history", JSON.stringify(history)); } catch {}
      spent = 0;
      hurried = false;
      until = Date.now() + total();
      if (swing(g.ask.topic)) {
        held = Date.now() + HOLD;
        until += HOLD;
        sfx("swing");
      } else sfx("card");
    } else if (g.phase === "choose") {
      hurried = false;
      until = Date.now() + total();
      sfx("card");
    } else if (g.phase === "intro") {
      standing = Date.now() + (g.slow ? 14000 : 9000);
      sfx("applause");
    }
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
      if (g.ask.won.length) {
        awarded = Date.now();
        sfx("gem");
      } else if (hits.length === teams && teams > 1) sfx("applause");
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
    if (document.querySelector("dialog[open]")) {
      until += gap;
      if (held) held += gap;
    } else if (g.phase === "play") spent += gap;
    if (held && now >= held) {
      // The question is out, and only now does the clock start.
      held = 0;
      spent = 0;
      until = now + total();
      return render();
    }
    const left = until - now;
    if (left <= 0) return timeUp();
    if (g.phase !== "reveal") {
      s.remainingMs = Math.max(1000, Math.min(total(), Math.round(left)));
      const hand = $.querySelector(".qs-clock .hand"), text = $.querySelector(".qs-clock b");
      if (hand) hand.style.strokeDashoffset = RIM * (1 - Math.min(1, left / total()));
      if (text) text.textContent = Math.ceil(left / 1000);
      if (left < 5000 && !hurried) {
        hurried = true;
        $.querySelector(".qs-clock")?.classList.add("hurry");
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
  const RIM = 2 * Math.PI * 41;
  const share = (n, of) => Math.round(Math.max(0, Math.min(1, n / of)) * 100);
  const tag = i => `<i class="qs-tag" style="--team:${colors[i]}">${name(i)}</i>`;
  const list = who => who.length < 3 ? who.map(i => player(i)).join(" & ") : who.slice(0, -1).map(i => player(i)).join(", ") + " & " + player(who[who.length - 1]);
  // Has this player any reason to smile?
  function mood(i) {
    if (g.phase !== "reveal") return g.phase === "play" && !S.done(g, i) ? "think" : "idle";
    if (S.kind(g) === "final" && !g.final.still.includes(i) && !g.ask.won.some(w => w[0] === i)) return "sad";
    return g.ask.won.some(w => w[0] === i) || S.hit(g.ask, i) ? "happy" : g.ask.gain[i] > 0 ? "idle" : "sad";
  }

  // Each contestant's place at the foot of the screen: face, points, the way to the next gem, and the gems so far.
  function pods() {
    const lead = Math.max(...g.players.map(p => p.score)), now = actor(), final = S.kind(g) === "final", goals = S.targets(g);
    return `<div class="qs-pods" style="--n:${teams}">${seats.map(i => {
      const p = g.players[i], done = g.phase === "play" && S.done(g, i), still = !final || g.final.still.includes(i), fell = final && g.phase === "reveal" && g.ask.fell.includes(i);
      const gain = g.phase === "reveal" ? g.ask.gain[i] : 0, fresh = g.phase === "reveal" && g.ask.won.some(w => w[0] === i);
      const note = g.phase === "play" ? (final && !still ? "Out" : done && S.kind(g) === "grab" ? "Out" : done ? "✓ Locked in" : i === now ? "Your turn" : phone(i) ? "Thinking…" : "Waiting")
        : g.phase === "choose" ? (i === g.chooser ? "Choosing…" : "") : g.phase === "reveal" && final ? (fell ? "Knocked out" : still ? "Still in" : "Out") : g.ready.includes(i) ? "✓ Ready" : "";
      const from = goals[p.hit - 1] || 0, to = goals[p.hit];
      return `<div class="qs-pod ${i === now || i === g.chooser ? "on" : ""} ${done && still ? "done" : ""} ${!still && !fell || done && S.kind(g) === "grab" ? "out" : ""}" style="--team:${colors[i]}">
        ${Stage.contestant(i, colors[i], mood(i))}
        <div class="qs-tally"><b>${lead && p.score === lead ? "👑 " : ""}${name(i)}</b><strong>${points(p.score)}${p.streak > 1 ? `<small>🔥${p.streak}</small>` : ""}</strong>
          ${to === undefined ? `<span class="qs-way full"><i></i></span><small>${p.gems.length} of 6 gems</small>` : `<span class="qs-way"><i style="width:${share(p.score - from, to - from)}%"></i></span><small>${teams > 4 ? "💎" : "Gem"} at ${points(to)}</small>`}</div>
        <div class="qs-won ${fresh ? "fresh" : ""}">${Stage.crown(p.gems)}</div>
        ${note ? `<em>${note}</em>` : ""}${gain ? `<u class="${gain > 0 ? "up" : "down"}">${plus(i)}</u>` : ""}</div>`;
    }).join("")}</div>`;
  }
  // The rounds of the show in a row. A star marks the final.
  const rail = () => `<div class="qs-rail">${g.plan.map((k, n) => `<span class="${n < g.round ? "past" : n === g.round ? "now" : ""}" style="--tile:${S.ROUNDS[k].color}"><i>${S.ROUNDS[k].icon}</i><b>${n < g.round ? "✓" : n === g.plan.length - 1 ? "Final" : "Round " + (n + 1)}</b></span>`).join("")}</div>`;
  function clock() {
    const left = Math.max(0, until - Date.now());
    return `<div class="qs-clock ${left < 5000 ? "hurry" : ""}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41"/><circle class="hand" cx="50" cy="50" r="41" transform="rotate(-90 50 50)" style="stroke-dasharray:${RIM};stroke-dashoffset:${RIM * (1 - Math.min(1, left / total()))}"/></svg><b>${Math.ceil(left / 1000)}</b></div>`;
  }

  // Everybody on a pedestal. The better you are doing, the higher you stand.
  function pedestals(rows) {
    const order = S.order(g), top = Math.max(1, ...g.players.map(p => p.score));
    return `<div class="qs-steps" style="--n:${teams}">${seats.map(i => {
      const at = order.indexOf(i), p = g.players[i], tall = teams < 2 ? 100 : 34 + 66 * (teams - 1 - at) / (teams - 1);
      return `<div class="qs-step ${at ? "" : "first"}" style="--team:${colors[i]};--tall:${Math.round(tall)}%;--i:${teams - at}">
        <div class="qs-riser">${Stage.contestant(i, colors[i], at === 0 && top > 1 ? "happy" : at === teams - 1 && teams > 2 && rows ? "sad" : "idle")}<div class="qs-block"><span class="qs-rank">${place(at + 1)}</span><b>${name(i)}</b><strong>${points(p.score)}</strong>${Stage.crown(p.gems)}${rows ? rows(i) : ""}</div></div></div>`;
    }).join("")}</div>`;
  }
  function standingsStage() {
    const lead = S.order(g)[0];
    return `<section class="tq qs-standings" style="--band:${S.round(g).color};--ink:#fff">
      <div class="qs-title small"><h2>${teams > 1 ? name(lead) + " leads the way!" : "So far, so good!"}</h2></div>
      ${pedestals()}
      <div class="qs-foot tc-controls">${rail()}${btn("Next round", () => { standing = 0; render(); }, "primary")}</div></section>`;
  }
  function introStage() {
    const r = S.round(g), wait = waiting(), phones = seats.some(phone);
    return `<section class="tq qs-intro" style="--band:${r.color};--ink:#fff">
      <div class="qs-title"><small>${g.round === g.plan.length - 1 ? "The last round" : "Round " + (g.round + 1) + " of " + g.plan.length}</small><h2><i>${r.icon}</i>${r.name}</h2></div>
      <ol class="qs-how">${r.how.map((line, n) => `<li style="--i:${n}"><b>${n + 1}</b>${Stage.drawing(S.kind(g), n)}<span>${line}</span></li>`).join("")}</ol>
      <div class="qs-foot tc-controls">${btn("Start the round", next, "primary")}
        <span>${phones && wait.length ? "Waiting for " + wait.map(name).join(", ") + " to tap Ready" : phones ? "Everyone’s ready" : "No phones? Answer on this screen, one after another."}</span></div>
      ${pods()}</section>`;
  }

  // The bar across the top: the topic, the question and the clock.
  const bar = (badge, small, words, side, size = "") => `<div class="qs-ask">${badge}<div class="qs-words"><small>${small}</small><h2 class="${size}">${words}</h2></div><div class="qs-side">${side}</div></div>`;
  const dots = () => { const all = S.items(g); return S.kind(g) === "final" ? "" : `<div class="qs-dots" aria-label="${g.item + 1} of ${all}">${Array.from({ length:all }, (_, n) => `<i class="${n < g.item ? "past" : n === g.item ? "now" : ""}"></i>`).join("")}</div>`; };

  // Choose a topic, or a player to steal from.
  function chooseStage() {
    const r = S.round(g), steal = S.kind(g) === "steal", now = actor(), who = name(g.chooser);
    const still = s.step + "|choose" === drawn;
    drawn = s.step + "|choose";
    const card = (n, i) => btn(steal ? `${Stage.contestant(n, colors[n], "sad")}<span>${name(n)}</span><small>${points(g.players[n].score)} points</small>` : `<b>${topics[n].icon}</b>${Stage.gem(n)}<span>${topics[n].name}</span>`,
      () => choose(g.chooser, n), "qs-card", now < 0).replace("<button ", `<button style="--i:${i};--lean:${((i - (g.choices.length - 1) / 2) * 2.2).toFixed(1)}deg;--tile:${steal ? colors[n] : topics[n].color}" `);
    return `<section class="tq qs-choose ${still ? "still" : ""}" style="--band:${r.color};--ink:#fff">
      ${bar(`<div class="qs-badge face">${Stage.contestant(g.chooser, colors[g.chooser], "happy")}</div>`, r.icon + " " + r.name, steal ? who + " was fastest! Steal from…" : who + ", choose a topic", clock(), "short")}
      <div class="qs-tiles choose tc-controls">${g.choices.map(card).join("")}</div>
      <div class="qs-slot"><p class="qs-task">${steal ? "Up to 150 points change hands." : "Everybody answers, but " + who + " can score double."} <b>${now >= 0 ? "Choose here" : "Choose on your phone"}</b></p></div>
      ${pods()}</section>`;
  }

  function board(now) {
    const a = g.ask, out = g.phase === "reveal", can = i => now >= 0 && S.can(g, now, i);
    const go = i => () => tap(actor(), i, (until - Date.now()) / total());
    // The list in its right order, with who took what.
    if (a.type === "close" && out) return `<ol class="qs-list">${a.options.map((_, i) => i).sort((x, y) => a.place[x] - a.place[y]).map((i, n) => {
      const who = a.took[i];
      return `<li class="${who === undefined ? "" : "mine"}" style="--i:${n};${who === undefined ? "" : "--team:" + colors[who]}"><b>${n + 1}</b><span>${partyText(a.options[i])}</span><small>${partyText(a.values[i])}</small>${who === undefined ? "<i></i>" : tag(who)}<strong>${S.PLACE_POINTS[n] || "–"}</strong></li>`;
    }).join("")}</ol>`;
    if (a.type === "grab" || a.type === "close") {
      return `<div class="qs-tiles ${a.type} tc-controls">${a.options.map((option, i) => {
        const who = a.took[i], taken = who !== undefined;
        const look = a.type === "grab" ? (taken || out ? (a.good[i] ? "right" : "wrong") : "") : taken ? "locked" : "";
        return btn(`<span>${partyText(option)}</span>${taken ? tag(who) : ""}`, go(i), `qs-tile ${look} ${out && !taken ? "left" : ""}`, !can(i))
          .replace("<button ", `<button style="--i:${i};${taken ? "--team:" + colors[who] : ""}" `);
      }).join("")}</div>`;
    }
    return `<div class="qs-answers tc-controls ${a.type === "final" ? "pair" : ""}">${a.options.map((option, i) => {
      const who = out ? seats.filter(n => a.picks[n] === i) : [];
      return btn(`<b>${out && i === a.answer ? "✓" : "ABCD"[i]}</b><span>${partyText(option)}</span>${who.length ? `<span class="qs-picks">${who.map(tag).join("")}</span>` : ""}`,
        go(i), "qs-answer " + (out ? (i === a.answer ? "right" : who.length ? "wrong" : "faded") : ""), !can(i)).replace("<button ", `<button style="--i:${i}" `);
    }).join("")}<div class="qs-heart">${Stage.gem(a.topic)}</div></div>`;
  }
  // The final's six gems: which is on now, and which have gone.
  const track = () => `<div class="qs-track">${g.final.topics.map((n, i) => `<span class="${i < g.final.at ? "past" : i === g.final.at ? "now" : ""}" style="--tile:${topics[n].color}">${Stage.gem(n)}${topics[n].short}</span>`).join("")}</div>`;
  // A gem fills the stage, then flies to whoever won it.
  function award() {
    const ago = Date.now() - awarded, won = g.ask.won;
    if (!awarded || ago > 3900) return "";
    return `<div class="qs-award" style="--ago:-${ago}ms" aria-hidden="true"><i class="rays"></i><div>${won.map(([i, n]) => `<span data-to="${i}" style="--team:${colors[i]}">${Stage.gem(n)}<b>${topics[n].gem} gem!</b><em>${name(i)}</em></span>`).join("")}</div></div>`;
  }

  // The big screen says what is coming.
  function comingStage() {
    const topic = topics[g.ask.topic], r = S.round(g);
    return `<section class="tq qs-coming" style="--band:${topic.color};--ink:${topic.ink};--since:${HOLD - Math.max(0, held - Date.now())}ms">
      <div class="qs-flash" role="status">${Stage.gem(g.ask.topic)}<h2>${topic.name}</h2><p>${S.kind(g) === "final" ? "Gem " + (g.final.at + 1) + " of 6" : r.icon + " " + r.name + " · " + (g.item + 1) + " of " + S.items(g)}</p></div>
      ${pods()}</section>`;
  }
  function playStage() {
    const a = g.ask, r = S.round(g), topic = topics[a.topic], out = g.phase === "reveal", now = actor(), level = ["quick", "topic", "steal"].includes(a.type) ? S.LEVELS[a.level] : null, final = a.type === "final";
    const size = a.prompt.length < 42 ? "short" : a.prompt.length < 75 ? "" : "long";
    const best = a.type === "close" && out ? a.options[a.place.indexOf(0)] + ": " + a.values[a.place.indexOf(0)] + "." : "";
    const hits = seats.filter(i => S.hit(a, i)), star = [...seats].sort((x, y) => g.players[y].streak - g.players[x].streak)[0], run = g.players[star].streak;
    const gem = a.won.length === 1 ? player(a.won[0][0]) + " wins the " + topics[a.won[0][1]].gem + " gem!" : a.won.length ? "Gems for " + list([...new Set(a.won.map(w => w[0]))]) + "!" : "";
    const says = gem || (final && out ? (g.final.done ? "Nobody takes this gem!" :
      a.fell.length ? list(a.fell) + (a.fell.length > 1 ? " are out!" : " is out!") : hits.length ? "Everybody is still in!" : "All wrong, so all still in!")
      : a.type === "steal" && a.fastest >= 0 ? player(a.fastest) + " was fastest!"
      : level && run >= 3 ? "🔥 " + run + " in a row for " + player(star) + "!"
      : level ? (hits.length === teams && teams > 1 ? "Everybody knew it!" : hits.length ? list(hits) + " got it!" : "Nobody got that one!")
      : (() => { const most = Math.max(...a.gain), who = seats.filter(i => a.gain[i] === most); return most > 0 ? list(who) + " did best: +" + most : "Nothing scored!"; })());
    const key = s.step + "|" + g.phase, still = key === drawn;
    drawn = key;
    const task = now >= 0 && !seats.some(phone) ? r.task.replace(/^Everyone:/, "") : r.task;
    const about = [final ? "Gem " + (g.final.at + 1) + " of 6" : r.icon + " " + r.name, topic.name, level ? `<b style="color:${level.color}">${level.name} · ${level.points} points</b>` : "", a.owner >= 0 ? "Double for " + name(a.owner) : ""].filter(Boolean).join('<i>◆</i>');
    return `<section class="tq qs-play qs-${a.type} ${still ? "still" : ""} ${out ? "qs-out" : ""}" style="--band:${topic.color};--ink:${topic.ink}">
      ${bar(`<div class="qs-badge"><i>${topic.icon}</i><b>${topic.short}</b></div>`, about, a.type === "grab" ? "Grab the " + partyText(a.prompt[0].toLowerCase() + a.prompt.slice(1)) : partyText(a.prompt), (out ? '<div class="qs-clock done"><b>✓</b></div>' : clock()) + dots(), size)}
      ${final ? track() : ""}
      ${board(now)}
      <div class="qs-slot">${out ? `<div class="qs-result" aria-live="polite"><div><h3>${partyText(says)}</h3><p>${partyText(a.fact || best || "Green answers were right.")}</p></div>
        <div class="qs-next">${btn("Next", next, "primary")}<small class="qs-auto"></small></div></div>`
        : `<p class="qs-task">${now >= 0 ? `<b style="--team:${colors[now]}">${name(now)}, choose here</b> ` : "📱 "}${task}</p>`}</div>
      ${pods()}${out ? award() : ""}</section>`;
  }

  // The arena is made once and kept for the whole show, so a redraw never has to paint it again.
  const arena = document.createElement("div"), born = Date.now();
  arena.className = "qs-arena";
  arena.innerHTML = `<div class="qs-world"><div class="qs-far"><img src="${Stage.cityscape()}" alt="" /><img src="${Stage.cityscape()}" alt="" /></div><b class="qs-shade"></b><div class="qs-floor"><img src="${Stage.wheel()}" alt="" /></div></div><i></i><i></i><i></i><i></i>`;
  const world = arena.firstChild, city = world.querySelector(".qs-far"), floor = world.querySelector(".qs-floor img");
  // Where the camera is: the topic it faces, how far the floor has turned, and how far along the city it looks.
  let facing = g.ask ? g.ask.topic : Math.floor(Math.random() * topics.length), turned = Stage.facing(facing), along = 0;
  const still = () => document.body.matches(".low-power,.reduced-motion,.high-contrast") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const settleArena = () => {
    floor.style.transform = `rotate(${turned}deg)`;
    city.style.transform = `translateX(${along}%)`;
  };
  city.after(Stage.scenery(facing));
  settleArena();
  // Paint the other sets one at a time while nothing is happening, so that none has to be painted in mid swing.
  (function paint(n) {
    if (s !== session || n >= topics.length) return;
    Stage.scenery(n);
    setTimeout(paint, 250, n + 1);
  })(0);
  // Swing round to a topic. Returns false when there is nothing to see: already there, or no movement wanted.
  function swing(topic) {
    if (still()) {
      if (topic !== facing) Stage.scenery(facing).replaceWith(Stage.scenery(topic));
      facing = topic;
      turned = Stage.facing(topic);
      settleArena();
      return false;
    }
    if (topic === facing) return S.kind(g) !== "final";
    const old = Stage.scenery(facing), fresh = Stage.scenery(topic), ease = { duration:SWING, easing:"cubic-bezier(.6,0,.2,1)" };
    const from = turned, start = along <= -50 ? 0 : along;
    facing = topic;
    // The floor goes the same way as the set in front of it, at least a sixth of a turn.
    turned = from + 60 + (((Stage.facing(topic) - from - 60) % 360) + 360) % 360;
    // The city is far away, so it moves less. Its two copies are alike, so half way along is the start again.
    along = start - 12.5;
    old.after(fresh);
    settleArena();
    old.animate([{ transform:"none" }, { transform:"translateX(-100%)" }], ease).onfinish = () => { if (facing !== topic || old !== fresh) old.remove(); };
    fresh.animate([{ transform:"translateX(100%)" }, { transform:"none" }], ease);
    city.animate([{ transform:`translateX(${start}%)` }, { transform:`translateX(${along}%)` }], ease);
    floor.animate([{ transform:`rotate(${from}deg)` }, { transform:`rotate(${turned}deg)` }], ease);
    world.animate([{ transform:"scale(1.07)" }, { transform:"scale(1)" }, { transform:"scale(1.07)" }], { duration:SWING, easing:"ease-in-out" });
    // The last question leaves with its set.
    const gone = $.querySelector(".qs-out");
    if (gone) {
      gone.querySelectorAll(".qs-slot,.qs-pods,.qs-award").forEach(x => { x.style.visibility = "hidden"; });
      gone.querySelectorAll("button").forEach(b => { b.disabled = true; });
      gone.classList.add("still", "qs-gone");
      gone.setAttribute("aria-hidden", "true");
      gone.setAttribute("data-tv", "");
      arena.append(gone);
      gone.animate([{ transform:"none" }, { transform:"translateX(-100%)" }], ease).onfinish = () => gone.remove();
    }
    return true;
  }

  function results() {
    const bars = i => `<small>${g.players[i].right} of ${g.players[i].asked} right${g.players[i].best > 1 ? "<br>Best run " + g.players[i].best : ""}</small>${g.players[i].topics ? `<div class="qs-bars">${topics.map((t, n) => {
      const [right, asked] = g.players[i].topics[n];
      return `<span title="${t.name}: ${right} of ${asked}" style="--tile:${t.color}"><i style="height:${asked ? Math.max(6, share(right, asked)) : 0}%"></i><b>${t.icon}</b></span>`;
    }).join("")}</div>` : ""}`;
    return `<div class="qs-finals"><img class="qs-hall" src="${Stage.backdrop(facing)}" alt="" />${pedestals(bars)}</div>`;
  }

  function render() {
    clearTimeout(timer);
    clearTimeout(waitingOn);
    actions = [];
    turn = Math.max(0, actor());
    if (g.phase === "over") {
      score = g.players.map(S.total);
      finish(results(), true);
      $.querySelector(".result")?.classList.add("qs-over");
      return;
    }
    score = g.players.map(p => p.score);
    was = Date.now();
    const scores = g.phase === "intro" && standing > Date.now();
    draw(`<section class="tc-scene qs-set">${scores ? standingsStage() : g.phase === "intro" ? introStage() : g.phase === "choose" ? chooseStage() : held ? comingStage() : playStage()}</section>`);
    arena.style.setProperty("--band", S.kind(g) === "final" || !g.ask ? S.round(g).color : topics[g.ask.topic].color);
    arena.style.setProperty("--ago", born - Date.now() + "ms");
    $.querySelector(".qs-set").prepend(arena);
    // Tell each gem where its new owner sits.
    $.querySelectorAll(".qs-award [data-to]").forEach(span => {
      const to = $.querySelectorAll(".qs-won")[span.dataset.to].getBoundingClientRect(), from = span.querySelector("svg"), box = span.getBoundingClientRect();
      span.style.setProperty("--dx", to.left + to.width / 2 - box.left - box.width / 2 + "px");
      span.style.setProperty("--dy", to.top + to.height / 2 - box.top - from.clientHeight / 2 + "px");
    });
    if (scores) {
      const rules = () => {
        if (s !== session || !standing) return;
        if (document.querySelector("dialog[open]")) return void (waitingOn = setTimeout(rules, 1000));
        standing = 0;
        sfx("set");
        render();
      };
      waitingOn = setTimeout(rules, standing - Date.now());
    }
    tick();
  }

  companion = {
    session,
    together:() => true,
    open(i) {
      if (g.phase === "over") return [];
      if (g.phase === "choose") return i === g.chooser ? ["choose"] : [];
      if (g.phase === "play") return held || S.done(g, i) ? [] : ["pick"];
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
        ready:g.ready.includes(i), clock:!held && (g.phase === "play" || g.phase === "choose") ? { left:Math.max(0, until - Date.now()), total:total() } : null };
      if (g.phase === "choose") {
        const steal = view.type === "steal";
        view.choose = { mine:i === g.chooser, who:player(g.chooser), steal, options:g.choices.map(n => steal ? { n, name:player(n), note:points(g.players[n].score) + " points", color:colors[n] } :
          { n, name:topics[n].name, note:"", icon:topics[n].icon, color:topics[n].color }) };
      } else if (held) {
        // Only the topic goes ahead of the question.
        const topic = topics[a.topic];
        view.soon = { name:topic.name, icon:topic.icon, color:topic.color };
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
