// The Trivial Chase quiz show on the TV: the boards, the clock, and what each phone is told.
// Players with a phone all answer at once. Players without one answer on the TV, one after another.
function playShow() {
  const S = GamesBoardShow, Stage = GamesBoardStage, session = s, colors = GamesBoardTrivial.teamColors.slice(0, teams), topics = GamesBoardTrivial.categories, STYLES = GamesBoardFormats.STYLES;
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
  const g = s.match, CHOOSING = 15000, STAKING = 10000;
  // `until` ends the clock on screen. `spent` is how long this board has been open, for the phones' speed bonus.
  // `since` is what `spent` was when the player now answering on the TV began.
  let until = 0, spent = 0, since = 0, moment = "", was = Date.now(), timer, drawn = "", hurried = false;
  // Between rounds the scores come first, then the rules. `awarded` is when the last gem was won, so a redraw carries its flight on.
  let standing = 0, waitingOn, awarded = 0;
  // While the camera swings to a new topic the question is held back, on the TV and on the phones, and no clock runs.
  const SWING = 1100, HOLD = 1900;
  let held = 0;
  const total = () => (g.phase === "choose" ? CHOOSING : g.phase === "stake" ? STAKING : S.seconds(g) * 1000) * (g.slow ? 2 : 1);
  // The final moves quickly, but lingers over a gem.
  const rest = () => (S.kind(g) === "final" ? (g.final.done ? 6500 : 4200) : S.kind(g) === "close" ? 11000 : 9000) * (g.slow ? 1.5 : 1);
  if (["play", "stake", "choose"].includes(g.phase)) until = Date.now() + (s.remainingMs > 0 && s.remainingMs <= total() ? s.remainingMs : total());
  if (g.phase === "play") spent = total() - (until - Date.now());
  if (g.phase === "reveal") until = Date.now() + rest();

  const seats = g.players.map((_, i) => i), phone = i => Boolean(phoneNames[i]);
  const taps = i => g.ask ? Object.values(g.ask.took).filter(n => n === i).length : 0;
  // Who answers on the TV now. With no phones at all, that is everyone in turn.
  const actor = () => g.phase === "choose" ? (phone(g.chooser) ? -1 : g.chooser) : g.phase === "stake" ? seats.find(i => !phone(i) && g.ask.stake[i] === null) ?? -1 : g.phase !== "play" ? -1 : seats.filter(i => !phone(i) && !S.done(g, i)).sort((a, b) => taps(a) - taps(b) || a - b)[0] ?? -1;
  const waiting = () => seats.filter(i => phone(i) && !g.ready.includes(i));
  // What a player may stake. On the TV everybody would see which answers a Fifty-Fifty took away, so that one needs a phone.
  const offers = i => S.offers(g, i).filter(n => g.ask.bet || n !== 2 || phone(i) || teams === 1);
  // How long this player still has to wait before their buttons work.
  const ice = i => g.phase === "play" && !held && S.frozen(g, i) && !S.done(g, i) ? Math.max(0, S.FREEZE - spent + (phone(i) ? 0 : since)) : 0;
  // How many answers are out. In One by One they come a moment apart.
  const PACE = 1700 * (g.slow ? 1.5 : 1), shown = () => g.ask.style !== "drip" || g.phase !== "play" ? g.ask.options.length : Math.min(4, 1 + Math.floor(Math.max(0, spent - 900) / PACE));

  function next() {
    if (s !== session || ["play", "stake", "choose", "over"].includes(g.phase)) return;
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
    const keys = g.used.slice(used);
    if (keys.length) {
      history = [...keys, ...history.filter(k => !keys.includes(k))].slice(0, 1500);
      try { localStorage.setItem("gamesboard:quiz-history", JSON.stringify(history)); } catch {}
    }
    if (g.phase === "stake") nothingToStake();
    if (g.phase === "stake") {
      hurried = false;
      until = Date.now() + total();
      if (swing(g.ask.topic)) {
        until += SWING;
        sfx("swing");
      } else sfx("card");
    } else if (g.phase === "play") {
      spent = since = 0;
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
  function nothingToStake() {
    for (const i of seats) if (g.phase === "stake" && g.ask.stake[i] === null && offers(i).length < 2) S.stake(g, i, 0);
  }
  function stake(i, value) {
    if (s !== session || g.phase !== "stake" || !offers(i).includes(value)) return;
    const before = actor();
    S.stake(g, i, value);
    sfx(value ? "lock" : "card");
    staked(before);
  }
  // Somebody has staked or run out of time. Once everybody has, the question comes out.
  function staked(before) {
    if (g.phase === "play") {
      s.step++;
      delete s.remainingMs;
      spent = since = 0;
      hurried = false;
      until = Date.now() + total();
      sfx(seats.some(i => S.frozen(g, i)) ? "freeze" : "card");
    } else if (actor() !== before && actor() >= 0) {
      until = Date.now() + total();
      hurried = false;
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
    if (s !== session || g.phase !== "play" || ice(i) || tile >= shown()) return;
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
      since = spent;
    }
    render();
  }
  function timeUp() {
    if (g.phase === "reveal") return next();
    if (g.phase === "choose") return choose(g.chooser, g.choices[Math.floor(gameRandom() * g.choices.length)]);
    const who = actor();
    if (g.phase === "stake") {
      S.pass(g, who < 0 ? seats : [who, ...seats.filter(phone)]);
      return staked(who);
    }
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
      spent = since = 0;
      until = now + total();
      return render();
    }
    const left = until - now;
    if (left <= 0) return timeUp();
    if (g.phase === "play") {
      // Another answer is out, or somebody has thawed.
      const now = stage();
      if (now !== moment) {
        if (g.ask.style === "drip" && now[0] !== moment[0]) sfx("card");
        return render();
      }
      develop();
    }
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

  const stage = () => shown() + "|" + seats.filter(ice).join();
  // Pictures come out over part of the clock: more of it for a harder question.
  const progress = () => g.phase !== "play" ? 1 : Math.max(0, Math.min(1, (spent - 800) / (total() * [.4, .5, .6, .7][g.ask.level])));
  const seed = text => [...text].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, 7);
  function develop() {
    const picture = $.querySelector(".tq:not(.qs-gone) .qs-picture"), p = progress();
    if (!picture) return;
    const kind = g.ask.style, bits = picture.querySelectorAll(".bit");
    if (kind === "zoom") bits[0].style.transform = "scale(" + (13 ** (1 - p)).toFixed(3) + ")";
    else if (kind === "flag") bits.forEach((bit, n) => bit.classList.toggle("off", (n * 5 + seed(g.ask.show)) % 12 < Math.floor(p * 12)));
    else bits.forEach((bit, n) => bit.classList.toggle("off", n >= 1 + Math.floor(p * bits.length * 1.4)));
  }
  const flags = {};
  function flagArt(country) {
    if (flags[country]) return flags[country];
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 400;
    GamesBoardFlags.paint(canvas.getContext("2d"), country, 0, 0, 600);
    return flags[country] = canvas.toDataURL();
  }
  // The studio screen in the middle of a picture question.
  function picture() {
    const a = g.ask, at = seed(a.show), art = a.style === "flag" ? `<img src="${flagArt(a.show)}" alt="" />${'<i class="bit"></i>'.repeat(12)}`
      : a.style === "zoom" ? `<b class="bit" style="transform-origin:${40 + at % 21}% ${42 + at % 17}%">${partyText(a.show)}</b>`
      : `<div class="qs-icons" style="--n:${a.show.split(" ").length}">${a.show.split(" ").map(x => `<b class="bit off">${partyText(x)}</b>`).join("")}</div>`;
    return `<div class="qs-picture ${a.style}" aria-hidden="true"><div>${art}</div></div>`;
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
    if (ice(i)) return "sad";
    if (g.phase !== "reveal") return g.phase === "play" && !S.done(g, i) ? "think" : "idle";
    if (S.kind(g) === "final" && !g.final.still.includes(i) && !g.ask.won.some(w => w[0] === i)) return "sad";
    return g.ask.won.some(w => w[0] === i) || S.hit(g.ask, i) ? "happy" : g.ask.gain[i] > 0 ? "idle" : "sad";
  }

  // What a player staked on this question, once it is out.
  const badge = i => g.phase !== "play" && g.phase !== "reveal" ? "" : S.bet(g, i) ? points(S.bet(g, i)) : S.TRICKS[S.trick(g, i)].badge;
  // Each contestant's place at the foot of the screen: face, points, the way to the next gem, and the gems so far.
  function pods() {
    const lead = Math.max(...g.players.map(p => p.score)), now = actor(), final = S.kind(g) === "final", goals = S.targets(g);
    return `<div class="qs-pods" style="--n:${teams}">${seats.map(i => {
      const p = g.players[i], done = g.phase === "play" && S.done(g, i), still = !final || g.final.still.includes(i), fell = final && g.phase === "reveal" && g.ask.fell.includes(i);
      const gain = g.phase === "reveal" ? g.ask.gain[i] : 0, fresh = g.phase === "reveal" && g.ask.won.some(w => w[0] === i);
      const note = g.phase === "stake" ? (g.ask.stake[i] !== null ? "✓ Ready" : i === now ? "Your turn" : phone(i) ? "Choosing…" : "Waiting") : g.phase === "play" ? (ice(i) ? "❄️ Frozen" : final && !still ? "Out" : done && S.kind(g) === "grab" ? "Out" : done ? "✓ Locked in" : i === now ? "Your turn" : phone(i) ? "Thinking…" : "Waiting")
        : g.phase === "choose" ? (i === g.chooser ? "Choosing…" : "") : g.phase === "reveal" && final ? (fell ? "Knocked out" : still ? "Still in" : "Out") : g.ready.includes(i) ? "✓ Ready" : "";
      const from = goals[p.hit - 1] || 0, to = goals[p.hit];
      return `<div class="qs-pod ${i === now || i === g.chooser ? "on" : ""} ${done && still ? "done" : ""} ${!still && !fell || done && S.kind(g) === "grab" ? "out" : ""} ${ice(i) ? "ice" : ""}" style="--team:${colors[i]}">
        ${Stage.contestant(i, colors[i], mood(i))}${badge(i) ? `<s class="${S.bet(g, i) ? "bet" : ""}">${badge(i)}</s>` : ""}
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
      <div class="qs-title small"><h2><span>${teams > 1 ? name(lead) + " leads the way!" : "So far, so good!"}</span></h2></div>
      ${pedestals()}
      <div class="qs-foot tc-controls">${rail()}${btn("Next round", () => { standing = 0; render(); }, "primary")}</div></section>`;
  }
  function introStage() {
    const r = S.round(g), wait = waiting(), phones = seats.some(phone);
    return `<section class="tq qs-intro" style="--band:${r.color};--ink:#fff">
      <div class="qs-title"><small>${g.round === g.plan.length - 1 ? "The last round" : "Round " + (g.round + 1) + " of " + g.plan.length}</small><h2><i>${r.icon}</i><span>${r.name}</span></h2></div>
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

  // Before a question comes out: use a trick, or bet on the last one. The TV shows what there is, and phones choose in secret.
  function stakeStage() {
    const a = g.ask, r = S.round(g), topic = topics[a.topic], now = actor(), mine = now < 0 ? [] : offers(now), key = s.step + "|stake", still = key === drawn, level = S.LEVELS[a.level];
    drawn = key;
    const card = n => {
      const why = !a.bet && n === 2 ? (a.options.length < 4 ? "Only for 4 answers" : now >= 0 && !phone(now) && teams > 1 && g.players[now].tricks?.includes(2) ? "Needs a phone" : "") : "";
      return btn(a.bet ? `<b>${n ? "💰".repeat(n) : "✋"}</b><strong>${n ? points(n * S.BET) : "0"}</strong><span>${n ? "Bet " + points(n * S.BET) : "No bet"}</span>`
        : `<b>${S.TRICKS[n].icon}</b><strong>${["–", "×2", "50:50", "3 sec"][n]}</strong><span>${S.TRICKS[n].name}</span><small>${why || S.TRICKS[n].note}</small>`, () => stake(actor(), n), "qs-card qs-stake", now >= 0 && !mine.includes(n) || now < 0)
        .replace("<button ", `<button style="--i:${n};--lean:${((n - 1.5) * 1.6).toFixed(1)}deg;--tile:${["#8794c9", "#ffd257", "#ff8fb1", "#7fdcff"][n]}" `);
    };
    const about = [r.icon + " " + r.name, `${STYLES[a.style].icon} ${STYLES[a.style].name}`, `<b style="color:${level.color}">${level.name} · ${level.points} points</b>`].join("<i>◆</i>");
    return `<section class="tq qs-choose qs-staking ${now < 0 ? "legend" : ""} ${still ? "still" : ""}" style="--band:${topic.color};--ink:${topic.ink}">
      ${bar(`<div class="qs-badge"><i>${topic.icon}</i><b>${topic.short}</b></div>`, about, a.bet ? "Big Bet on " + topic.name : "Next up: " + topic.name, clock() + dots(), "short")}
      <div class="qs-tiles choose tc-controls">${[0, 1, 2, 3].filter(n => a.bet || teams > 1 || n !== 3).map(card).join("")}</div>
      <div class="qs-slot"><p class="qs-task">${now >= 0 ? `<b style="--team:${colors[now]}">${name(now)}, choose here</b> ` : "📱 "}${a.bet ? "Right wins your bet. Wrong loses it, never below 0." : "Use a trick on this question? You have each one once."}</p></div>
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
    const show = STYLES[a.style]?.picture, truth = a.style === "truth", count = shown();
    return `<div class="qs-answers tc-controls ${a.type === "final" || truth ? "pair" : ""} ${truth ? "truth" : ""} ${show ? "pictured" : ""}">${a.options.map((option, i) => {
      const who = out ? seats.filter(n => a.picks[n] === i) : [];
      if (i >= count) return btn(`<b>${"ABCD"[i]}</b><span>…</span>`, () => {}, "qs-answer wait", true).replace("<button ", `<button style="--i:${i}" `);
      const look = !out && now >= 0 && S.gone(g, now, i) ? "cut" : a.style === "drip" && !out && i && i === count - 1 && spent - 900 - i * PACE < 450 ? "qs-new" : "";
      return btn(`<b>${out && i === a.answer ? "✓" : truth ? "👍👎".slice(i * 2, i * 2 + 2) : "ABCD"[i]}</b><span>${partyText(option)}</span>${who.length ? `<span class="qs-picks">${who.map(tag).join("")}</span>` : ""}`,
        go(i), "qs-answer " + (out ? (i === a.answer ? "right" : who.length ? "wrong" : "faded") : look), !can(i) || ice(now) > 0).replace("<button ", `<button style="--i:${i}" `);
    }).join("")}${show ? picture() : `<div class="qs-heart">${Stage.gem(a.topic)}</div>`}</div>`;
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
      <div class="qs-flash" role="status">${Stage.gem(g.ask.topic)}<h2>${topic.name}</h2><p>${S.kind(g) === "final" ? "Gem " + (g.final.at + 1) + " of 6" : r.icon + " " + r.name + " · " + (g.item + 1) + " of " + S.items(g)}</p>${g.ask.style ? `<strong>${STYLES[g.ask.style].icon} ${STYLES[g.ask.style].name}</strong>` : ""}</div>
      ${pods()}</section>`;
  }
  function playStage() {
    const a = g.ask, r = S.round(g), topic = topics[a.topic], out = g.phase === "reveal", now = actor(), level = ["quick", "topic", "steal"].includes(a.type) ? S.LEVELS[a.level] : null, final = a.type === "final";
    const size = a.prompt.length < 42 ? "short" : a.prompt.length < 75 ? "" : "long";
    const best = a.type === "close" && out ? a.options[a.place.indexOf(0)] + ": " + a.values[a.place.indexOf(0)] + "." : "";
    const hits = seats.filter(i => S.hit(a, i)), star = [...seats].sort((x, y) => g.players[y].streak - g.players[x].streak)[0], run = g.players[star].streak;
    const gem = a.won.length === 1 ? player(a.won[0][0]) + " wins the " + topics[a.won[0][1]].gem + " gem!" : a.won.length ? "Gems for " + list([...new Set(a.won.map(w => w[0]))]) + "!" : "";
    // The biggest bet, or somebody who doubled up in time.
    const brave = [...seats].sort((x, y) => S.bet(g, y) - S.bet(g, x))[0], bold = seats.find(i => S.trick(g, i) === 1 && S.hit(a, i));
    const says = gem || (final && out ? (g.final.done ? "Nobody takes this gem!" :
      a.fell.length ? list(a.fell) + (a.fell.length > 1 ? " are out!" : " is out!") : hits.length ? "Everybody is still in!" : "All wrong, so all still in!")
      : a.type === "steal" && a.fastest >= 0 ? player(a.fastest) + " was fastest!"
      : S.bet(g, brave) ? player(brave) + " bet " + S.bet(g, brave) + (S.hit(a, brave) ? " and won!" : " and lost!")
      : bold !== undefined ? player(bold) + " doubled up and got it!"
      : level && run >= 3 ? "🔥 " + run + " in a row for " + player(star) + "!"
      : level ? (hits.length === teams && teams > 1 ? "Everybody knew it!" : hits.length ? list(hits) + " got it!" : "Nobody got that one!")
      : (() => { const most = Math.max(...a.gain), who = seats.filter(i => a.gain[i] === most); return most > 0 ? list(who) + " did best: +" + most : "Nothing scored!"; })());
    const key = s.step + "|" + g.phase, still = key === drawn;
    drawn = key;
    const cold = seats.filter(i => S.trick(g, i) === 3), plain = now >= 0 && !seats.some(phone) ? r.task.replace(/^Everyone:/, "") : r.task;
    const task = !out && seats.some(ice) ? "❄️ " + (cold.length > 1 ? "A freeze fight! Everybody is frozen!" : partyText(list(cold)) + " froze everybody else!") : a.style ? STYLES[a.style].say + (a.type === "steal" ? " The fastest steals!" : "") : plain;
    const about = [final ? "Gem " + (g.final.at + 1) + " of 6" : r.icon + " " + r.name, a.style ? STYLES[a.style].icon + " " + STYLES[a.style].name : topic.name, level ? `<b style="color:${level.color}">${level.name} · ${level.points} points</b>` : "", a.owner >= 0 ? "Double for " + name(a.owner) : ""].filter(Boolean).join('<i>◆</i>');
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
    draw(`<section class="tc-scene qs-set">${scores ? standingsStage() : g.phase === "intro" ? introStage() : g.phase === "choose" ? chooseStage() : g.phase === "stake" ? stakeStage() : held ? comingStage() : playStage()}</section>`);
    arena.style.setProperty("--band", S.kind(g) === "final" || !g.ask ? S.round(g).color : topics[g.ask.topic].color);
    arena.style.setProperty("--ago", born - Date.now() + "ms");
    $.querySelector(".qs-set").prepend(arena);
    if (g.ask) {
      moment = stage();
      develop();
    }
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
      if (g.phase === "stake") return offers(i).length ? ["stake"] : [];
      if (g.phase === "play") return held || S.done(g, i) || ice(i) ? [] : ["pick"];
      return g.ready.includes(i) ? [] : ["ready"];
    },
    // A value is the step it was meant for times 100, plus the tile, so a late tap never hits the next board.
    act(i, kind, value) {
      if (!this.open(i).includes(kind) || Math.floor(value / 100) !== s.step) return;
      if (kind === "ready") ready(i);
      else if (kind === "choose") choose(i, value % 100);
      else if (kind === "stake") stake(i, value % 100);
      else tap(i, value % 100, 1 - spent / total());
    },
    view(i) {
      const a = g.ask, r = S.round(g), out = g.phase === "reveal", me = g.players[i];
      const rank = S.order(g), who = n => ({ name:player(n), color:colors[n] });
      const view = { kind:"quiz", step:s.step, phase:g.phase, type:S.kind(g), round:{ name:r.name, icon:r.icon, color:r.color, how:r.how, task:r.task, n:g.round + 1, of:g.plan.length, item:g.item + 1, items:S.items(g) },
        me:{ score:me.score, streak:me.streak, gems:me.gems, next:S.kind(g) === "final" ? 0 : S.targets(g)[me.hit] || 0, place:rank.indexOf(i) + 1, color:colors[i] }, colors:topics.map(t => t.color),
        players:rank.map(n => ({ ...who(n), score:g.players[n].score, gems:g.players[n].gems.length, out:Boolean(g.final && g.ask && !g.final.still.includes(n)), me:n === i, done:g.phase === "play" && S.done(g, n) })),
        ready:g.ready.includes(i), clock:!held && ["play", "stake", "choose"].includes(g.phase) ? { left:Math.max(0, until - Date.now()), total:total() } : null };
      if (g.phase === "choose") {
        const steal = view.type === "steal";
        view.choose = { mine:i === g.chooser, who:player(g.chooser), steal, options:g.choices.map(n => steal ? { n, name:player(n), note:points(g.players[n].score) + " points", color:colors[n] } :
          { n, name:topics[n].name, note:"", icon:topics[n].icon, color:topics[n].color }) };
      } else if (g.phase === "stake") {
        // The topic, the kind of question and what it is worth, but never the question.
        const topic = topics[a.topic], mine = offers(i), level = S.LEVELS[a.level];
        view.stake = { bet:a.bet, done:a.stake[i] !== null, topic:{ name:topic.name, icon:topic.icon, color:topic.color }, style:STYLES[a.style].icon + " " + STYLES[a.style].name, level,
          options:mine.map(n => a.bet ? { n, name:n ? "Bet " + n * S.BET : "No bet", icon:n ? "💰".repeat(n) : "✋", note:!n ? "Play it safe" : me.score === 0 ? "Win " + n * S.BET + ", nothing to lose" : me.score < n * S.BET ? "Win " + n * S.BET + ", or drop to 0" : "Win or lose " + n * S.BET } : { n, name:S.TRICKS[n].name, icon:S.TRICKS[n].icon, note:S.TRICKS[n].note }) };
      } else if (held) {
        // Only the topic goes ahead of the question.
        const topic = topics[a.topic];
        view.soon = { name:topic.name, icon:topic.icon, color:topic.color };
      } else if (a) {
        const topic = topics[a.topic], took = {};
        // Taken tiles are public, as they are on the TV. Everything else waits for the answer.
        for (const [tile, n] of Object.entries(a.took)) took[tile] = { ...who(n), me:n === i, good:a.type === "grab" ? a.good[tile] : null };
        const style = STYLES[a.style];
        view.ask = { prompt:a.prompt, options:a.options.map((x, n) => n < shown() ? x : null), style:style ? { id:a.style, name:style.icon + " " + style.name, say:style.say, picture:Boolean(style.picture) } : null,
          ice:ice(i), gone:a.cut?.filter(n => n < shown() && S.gone(g, i, n)) || [], badge:S.bet(g, i) ? "Bet " + S.bet(g, i) : S.trick(g, i) ? S.TRICKS[S.trick(g, i)].name : "", topic:{ name:topic.name, color:topic.color, ink:topic.ink, icon:topic.icon }, level:a.level === undefined ? null : S.LEVELS[a.level], double:a.owner === i,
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
