// Controls, phone controller buttons and the HUD for The Road of Life.
// The rules are in engine.js and every name and amount is in board-data.js.
function life() {
  const R = GamesBoardRoads.use(s.match ? s.match.edition : roadEdition()), Art = GamesBoardRoadArt, classic = R.edition === "classic", session = s;
  const colors = ["#42d8dc","#ff8059","#ce95ff","#ffda4c"].slice(0, teams);
  if (!s.match) {
    s.match = R.create(teams, { moment:shuffle(R.moments.map((_, i) => i)), action:shuffle(R.actions.map((_, i) => i)), risky:shuffle(R.risky.map((_, i) => i)),
      degree:shuffle(R.careers.flatMap((c, i) => c.degree ? [i] : [])),
      plain:shuffle(R.careers.flatMap((c, i) => c.degree ? [] : [i])),
      house:shuffle(R.houses.map((_, i) => i)), ...(classic && { lucky:shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]) }) }, roadGoal(), roadGames());
  }
  let g = s.match, table, timeout, bannerTimer, busy = false, prior = g, picked = g.players[g.current].pos, lastHop = 0, menu = "", jobs = false;
  const current = () => g.players[g.current];
  const automated = () => playsAsBot(g.current);
  const money = n => (n < 0 ? "−" : "") + "£" + Math.abs(n).toLocaleString("en-GB");
  const life = classic && g.goal === "life", strands = Object.entries(R.strands || {});
  // What a drawn card adds in a Full life match.
  const gain = (key, n) => life && key ? "+" + n + " " + R.strands[key].icon + " " + R.strands[key].name : "";
  const describe = {
    start:"Choose college, with a tuition loan and better careers later, or start working now.",
    payday:"Collect your salary when you pass. Stop right here for a promotion of " + money(R.promotion) + ", then spin again.",
    action:"Draw an action card. You might collect or pay.",
    moment:"Collect a life moment. It adds to your money at the end.",
    risky:"Draw a risky card: bigger wins and bigger losses.",
    baby:"A baby joins your car. Each child is worth " + money(R.childBonus) + " at the end.",
    twins:"Twins join your car. That is two children.",
    lawsuit:"Sue another team and collect " + money(R.lawsuit) + " from them.",
    trade:"Swap jobs with another team, or keep your own.",
    study:"Stop here. Spin for more family, or pay " + money(R.study.fee) + " for night school and earn " + money(R.study.raise) + " more every Pay Day.",
    grad:"Stop here. Pick one of three jobs that need a degree.",
    marriage:"Stop here. Get married and collect a " + money(R.giftPerTeam) + " gift from each other team.",
    house:"Stop here. Buy one of three houses.",
    fork:"Stop here. Choose the family road or the risky road.",
    retire:"Stop here. Choose Meadow Cottage or Summit Estate.",
    home:"A retirement home.",
    tax:"Pay half of your wage less £5,000 in tax. It goes to the accountant if a rival has that job.",
    ...(classic && {
      baby:"A baby joins your car, with a life moment. Each child is worth " + money(R.childBonus) + " at the end.",
      twins:"Twins join your car, with a life moment.",
      payday:"Collect your salary when you pass. Stop right here for a promotion of " + money(R.promotion) + ".",
      action:"Something happens, then you spin again.",
      study:"Stop here. Spin for more family, or pay " + money(R.study.fee) + " for night school and earn " + money(R.study.raise) + " more every Pay Day. Then spin again.",
      grad:"Stop here. Pick one of three jobs, then spin again.",
      marriage:"Stop here. Get married, collect a life moment, then spin again.",
      house:"Stop here. Buy one of two houses, then spin again.",
      fork:"Stop here. Choose the family road or the risky road, then spin again.",
      retire:"Stop here. Sell your house, repay your loans and choose where to retire.",
      night:"Pay " + money(R.nightFee) + " to retrain for a job that needs a degree, or stay as you are.",
      wager:"Bet " + money(R.wager?.stake || 0) + " on a number. If you spin it, you win " + money(R.wager?.wins || 0) + ".",
    }),
  };
  const lifetime = new MutationObserver(() => {
    if (s !== session || !table.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timeout);
      clearTimeout(bannerTimer);
      table.dispose();
    }
  });
  function fallback() {
    lifetime.disconnect();
    clearTimeout(bannerTimer);
    table?.dispose();
    table = null;
    busy = false;
    GamesBoardCover.setBusy(false);
    s.match = g;
    if (s === session) render();
  }
  GamesBoardCover.attach(session, game, () => {
    if (s !== session || s.completed) return;
    clearTimeout(timeout);
    render();
  });
  try {
    table = roadTable(colors, inspect, fallback, () => {
      if (!busy && !automated() && g.phase === "spin") act({ type:"spin" });
    });
    if (table) lifetime.observe($, { childList:true });
  } catch (error) {
    console.warn("The Road of Life is using the flat board", error);
  }

  // Each phone gets its own page: the car's money and family, and the choices when it is that team's turn.
  const LANES = { fork:["college","career"], road:["family","risky"] };
  let drawn = null; // the card just drawn, for the phone of whoever drew it
  companion = {
    session,
    // Everybody answers a round game at once. Otherwise only the team whose turn it is may choose.
    together:() => g.phase === "game" && !busy,
    open:i => busy || GamesBoardBeat.holding(s) || g.phase === "over" || playsAsBot(i) || (g.phase === "game" ? g.game.picks[i] !== null : i !== g.current) ? [] : ["go"],
    act(i, kind, value) {
      if (!this.open(i).includes(kind) || !Array.isArray(value) || value[0] !== s.step) return broadcast();
      const n = value[1];
      const action = { game:{ type:"play", seat:i, pick:n }, study:{ type:n === 1 ? "study" : "family" }, fork:{ type:"start", lane:LANES.fork[n] }, road:{ type:"road", lane:LANES.road[n] }, career:{ type:"career", card:n }, house:{ type:"house", card:n },
        night:{ type:n === 1 ? "study" : "keep" }, wager:n === 99 ? { type:"keep" } : { type:"wager", number:n }, sell:{ type:"sell" }, ...(n === 99 && { career:{ type:"keep" } }),
        lawsuit:{ type:"sue", target:n }, swap:n === 99 ? { type:"keep" } : { type:"swap", target:n }, retire:{ type:"retire", dest:n }, end:{ type:"end" },
        // Classic: 20 and 21 buy insurance, 31 to 40 buy the share in a number, 50 repays a loan and 51 takes one.
        ...(classic && n && { spin:n > 49 ? { type:n === 50 ? "repay" : "borrow" } : n > 30 ? { type:"share", number:n - 30 } : { type:"insure", cover:["car","home"][n - 20] } }) }[g.phase] || { type:"spin" };
      try {
        act(action);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        broadcast();
      }
    },
    view(i) {
      const state = busy ? prior : g;
      return { kind:"road", edition:R.edition, goal:g.goal, step:s.step, seat:i, busy:busy || GamesBoardBeat.holding(s), current:state.current, phase:state.phase, round:state.round, bot:playsAsBot(state.current),
        game:state.phase === "game" ? { kind:state.game.kind, round:state.round, mine:state.game.picks[i], done:state.game.picks.map(n => n !== null) } : null,
        offer:state.current === i ? state.offer?.cards || [] : [], card:!busy && drawn?.seat === i && state.current === i ? drawn : null,
        news:heard.of(i), players:state.players.map((p, k) => ({ ...p, moments:p.moments.length, memories:R.memories(p), name:player(k), color:colors[k], worth:R.worth(state, k), life:life ? R.lifePoints(state, k) : null })) };
    },
  };
  // The rules call everyone Team 1 to Team 4. Show the names the table uses.
  const named = text => text.replace(/\bTeam ([1-4])\b/g, (_, n) => player(n - 1));

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session) return;
    // Both the phone and the table ask the host to draw at the moment of play.
    if (action.target === 98 && (action.type === "sue" || action.type === "swap")) {
      const eligible = R.others(g).filter(i => action.type === "sue" || g.players[i].career !== null);
      action = { ...action, target:eligible[rand(eligible.length)] };
    }
    clearTimeout(bannerTimer);
    const guessed = action.type === "play" && g.game.kind === "guess" && g.game.picks.filter(n => n === null).length === 1;
    if (["spin","sell","wager","family"].includes(action.type) || guessed || (!classic && action.type === "retire" && action.dest === 1)) action.spin = rand(10) + 1;
    const mover = g.current, result = R.apply(g, action);
    const card = result.events.findLast(e => e.deck);
    drawn = card ? { seat:mover, deck:card.deck, id:card.id, safe:card.safe } : null;
    prior = g;
    menu = "";
    lane = R.spaces[g.players[mover].pos].lane;
    g = result.state;
    picked = g.players[g.current].pos;
    // Answers to a round game come in together, so the step moves on only when the last one is in.
    if (g.phase !== "game" || prior.phase !== "game") s.step++;
    if (g.phase !== "game") race = null;
    const still = !table || document.body.matches(".reduced-motion,.low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (table && result.events.length && !still) {
      busy = true;
      GamesBoardCover.setBusy(true);
      s.match = prior;
      render();
      table.play(result.events, mover, () => {
        busy = false;
        s.match = g;
        GamesBoardCover.setBusy(false);
        if (s !== session) return;
        tell(action, mover);
        render();
      }, event => {
        if (s === session) show(event, mover);
      }, roadQuick() ? .5 : 1);
    } else {
      s.match = g;
      tell(action, mover);
      render();
      if (result.events.length && s === session && g.phase !== "over") showStill(result.events, mover);
    }
  }
  // The turn in words, once the car has stopped and again as the next team takes over.
  let turnLines = [];
  const heard = tidings();
  function tell(action, mover) {
    const fresh = GamesBoardBeat.fresh(prior.log, g.log).map(named);
    turnLines.push(...fresh);
    // An event can move everyone's money without naming them, such as a birthday.
    const paid = i => g.players[i].cash - prior.players[i].cash, told = fresh.filter(line => !/ spun \d+$/.test(line));
    if (told.length) heard.add(mover, told, i => paid(i) ? player(mover) + "’s turn: you " + (paid(i) > 0 ? "received £" : "paid £") + Math.abs(paid(i)).toLocaleString("en-GB") + "." : "");
    if (g.phase === "over") return;
    const what = g.phase === "game" ? "play " + R.roundGames[g.game.kind].name + "!" : g.phase === "fork" ? "choose your road!" : "spin the wheel!";
    if (action.type === "play") {
      if (!fresh.length) return;
      const { name, icon } = R.roundGames[prior.game.kind];
      turnLines = [];
      GamesBoardBeat.play({ session, size:"turn", who:name, color:"#ffd257", icon, lines:fresh.map(line => line.replace(name + ": ", "")), next:player(g.current) + ", " + what, nextColor:colors[g.current], done:render });
      return;
    }
    const color = colors[mover], who = player(mover) + " · " + money(g.players[mover].cash);
    if (g.current !== mover) {
      GamesBoardBeat.play({ session, size:"short", who, color, lines:turnLines.slice(-2), next:(g.phase === "game" ? "Everyone" : player(g.current)) + ", " + what, nextColor:g.phase === "game" ? "#ffd257" : colors[g.current], done:render });
      turnLines = [];
      return;
    }
    const news = fresh.filter(line => !/ spun \d+$/.test(line));
    if (!news.length) return;
    const p = g.players[mover], place = R.spaces[p.pos], big = ["career","house","retire","swap","study","family","sell","wager"].includes(action.type) || action.type === "spin" && ["marriage","baby","twins"].includes(place.kind);
    GamesBoardBeat.play({ session, size:big ? "turn" : "short", who, color, icon:place.icon, lines:news, done:render });
  }
  function showStill(events, mover) {
    const spinEv = events.find(e => e.spin);
    const cardEv = events.findLast(e => e.deck);
    const hops = events.filter(e => e.hop !== undefined);
    const lastStop = hops.at(-1);
    const momentEv = lastStop && kindNews[R.spaces[lastStop.hop].kind] ? { moment:lastStop.hop } : null;
    const p = prior.players[mover];
    if (hops.length) {
      const now = performance.now();
      if (now - lastHop >= 40) { lastHop = now; sfx("hop"); }
      if (p.career !== null && hops.some(e => R.spaces[e.hop].kind === "payday")) sfx("coins");
    }
    const headline = events.find(e => e.game || e.kids || e.studied) || cardEv || events.find(e => e.promoted !== undefined) || momentEv || events.find(e => e.wager !== undefined || e.sold) || events.find(e => e.lucky !== undefined) || spinEv;
    if (!headline) return;
    show(headline, mover);
    if (spinEv && headline !== spinEv) {
      const big = $.querySelector(".rl-show");
      if (big) {
        const badge = document.createElement("div");
        badge.className = "rl-spin-tag";
        badge.textContent = "Spun " + spinEv.spin;
        big.prepend(badge);
      }
      sfx("knock");
    }
    bannerTimer = setTimeout(() => {
      const big = $.querySelector(".rl-show");
      if (s === session && big) { big.className = "rl-show "; big.innerHTML = ""; }
    }, headline.game ? 3200 : 1800);
  }
  // What the car is passing: the number spun, a new place, wages, a drawn card or a big day.
  const kindNews = {
    marriage:["💒", "Just married!", "Every other team gives " + money(R.giftPerTeam) + "."],
    grad:["🎓", "You graduated!", "Time to choose a career."],
    baby:["👶", "A new baby!", "Make room in the car."],
    twins:["👯", "It’s twins!", "Two more for the back seat."],
  };
  if (classic) {
    kindNews.marriage[2] = "A life moment to remember.";
    kindNews.grad[2] = "Time to choose a job.";
  }
  let lane;
  function show(event, mover) {
    const big = $.querySelector(".rl-show"), toast = $.querySelector(".rl-toast"), wage = $.querySelector(".rl-wage");
    if (!big) return;
    const put = (name, html) => { big.className = "rl-show " + name; big.innerHTML = html; };
    if (event.spin) {
      put("rl-number", `<b>${event.spin}</b>`);
      sfx("knock");
    } else if (event.deck === "moment") {
      const memory = R.moments[event.id], extra = gain(memory.strand, R.points?.moment);
      put("rl-card rl-memory", `<article><em>⭐ Life moment</em><i>${memory.icon}</i><p>${safeText(memory.text)}</p>${extra && `<b>${extra}</b>`}<strong>Worth ${money(memory.value)}</strong></article>`);
      sfx("set");
    } else if (event.deck) {
      const card = (event.deck === "risky" ? R.risky : R.actions)[event.id], { good, label } = R.cardResult(card, event.safe), extra = gain(card.strand, R.points?.event);
      const place = R.spaces[g.players[mover].pos];
      put("rl-card " + (good ? "rl-good" : "rl-bad"),
        `<article><em>${good ? "▲ Good news" : "▼ Bad news"}</em><i>${place.icon}</i><p>${safeText(card.text)}</p>${extra && `<b>${extra}</b>`}<strong>${label}</strong></article>`);
      sfx("card");
    } else if (event.lucky !== undefined) {
      put("rl-moment rl-lucky", `<div style="--team:${colors[event.lucky]}"><i>${R.careers[prior.players[event.lucky].career].icon}</i><b>Lucky ${event.number}!</b><span>${player(mover)} pays ${player(event.lucky)} ${money(R.luckyPays)}.</span></div>`);
      sfx("coins");
    } else if (event.wager !== undefined || event.sold) {
      put("rl-moment " + (event.wager === false ? "rl-lost" : ""), event.sold ? `<div><i>🏡</i><b>Sold for ${money(event.sold)}</b></div>` : `<div><i>🎯</i><b>${event.wager ? "You win " + money(R.wager.wins) + "!" : "No luck"}</b><span>${event.wager ? "What a spin." : "The bank keeps your " + money(R.wager.stake) + "."}</span></div>`);
      sfx(event.wager === false ? "card" : "coins");
      if (event.wager) GamesBoardParty.confetti();
    } else if (event.kids) {
      const [icon, title, note] = kindNews[event.kids === 1 ? "baby" : "twins"];
      put("rl-moment rl-kids", `<div><i>${icon}</i><b>${title}</b><span>${note} Worth ${money(R.childBonus * event.kids)} at the end.</span></div>`);
      sfx("set");
      GamesBoardParty.confetti();
    } else if (event.promoted !== undefined || event.studied) {
      const p = g.players[mover], job = R.careers[event.promoted ?? p.career];
      put("rl-moment rl-raise", `<div>${event.studied ? Art.job({ name:"Teacher", icon:"🌙" }) : Art.job(job)}<b>${event.studied ? "Night school done!" : "Promotion!"}</b><span>${money(event.studied || R.promotion)} more every Pay Day${p.career === null ? "" : ". You now earn " + money(R.salary(p))}.</span></div>`);
      sfx("coins");
    } else if (event.game) {
      const { kind, picks, pays, spin } = event.game, { name, icon } = R.roundGames[kind];
      put("rl-result", `<section><h2>${icon} ${name}</h2>${spin ? `<p>The wheel says <b>${spin}</b></p>` : ""}${picks.map((n, i) =>
        `<div class="${pays[i] ? "rl-won" : ""}" style="--team:${colors[i]}"><b>${player(i)}</b><span>${pickWords(kind, n)}</span><strong>${pays[i] ? "+" + money(pays[i]) : "—"}</strong></div>`).join("")}</section>`);
      sfx(pays.some(Boolean) ? "coins" : "card");
      if (pays.some(Boolean)) GamesBoardParty.confetti();
    } else if (event.moment !== undefined) {
      const kind = R.spaces[event.moment].kind, [icon, title, note] = kindNews[kind];
      put("rl-moment", `<div><i>${icon}</i><b>${title}</b><span>${note}</span></div>`);
      sfx("set");
      if (kind === "marriage" || kind === "grad") GamesBoardParty.confetti();
    } else if (event.clear) put("", "");
    else {
      const space = R.spaces[event.hop], place = R.places[space.lane];
      if (big.className !== "rl-show ") put("", "");
      const now = performance.now();
      if (now - lastHop >= 40) {
        lastHop = now;
        sfx("hop");
      }
      if (space.lane !== lane) {
        lane = space.lane;
        toast.innerHTML = `<i>${place.icon}</i><b>${place.name}</b><span>${place.note}</span>`;
        toast.style.setProperty("--place", place.color);
        restart(toast);
      }
      const p = prior.players[mover];
      if (space.kind === "payday" && p.career !== null) {
        wage.textContent = "💷 Pay Day +" + money(R.salary(p));
        restart(wage);
        sfx("coins");
      }
    }
  }
  function restart(element) {
    element.classList.remove("rl-on");
    void element.offsetWidth;
    element.classList.add("rl-on");
  }
  const command = (label, type, data = {}, primary = false, disabled = false) =>
    btn(label, () => act({ type, ...data }), primary ? "primary" : "", disabled);
  function inspect(index) {
    if (s !== session) return;
    picked = index;
    const info = $.querySelector(".rl-inspect"), sp = R.spaces[index];
    if (!info) return;
    info.innerHTML = `<b>${sp.icon} ${sp.name}</b><span>${sp.kind === "action" ? "" : R.kinds[sp.kind].name + " · "}${R.places[sp.lane].name}. ${sp.card === undefined ? describe[sp.kind] : (sp.kind === "risky" ? R.risky : R.actions)[sp.card].text}</span>`;
    if (table) table.update(view());
    else $.querySelector(".rl-stage")?.replaceChildren(roadFlat(g, colors, inspect, picked));
  }
  const view = () => ({ players:g.players, current:g.current, highlight:picked, spin:g.spin });
  // What a team did in a round game, in a few words.
  const pickWords = (kind, n) => ({ taps:n + " honks", guess:"Guessed " + n, light:n ? (n / 1000).toFixed(2) + " seconds" : "Too soon", share:n ? "Grabbed" : "Shared", park:"Space " + (n + 1) })[kind];
  const careerLine = p => p.career === null ? "No career yet" : R.careers[p.career].icon + " " + R.careers[p.career].name + " · " + money(R.salary(p));

  // A choice as a picture to press, in the middle of the table.
  const picture = (art, title, strong, note, action, tint = "#ffd257") =>
    btn(art + "<b>" + title + "</b><strong>" + strong + "</strong><small>" + note + "</small>", () => act(action), "rl-pic").replace("<button ", `<button style="--tint:${tint}" `);
  function pictures() {
    if (busy || automated()) return "";
    const p = current();
    if (g.phase === "career") return g.offer.cards.map(c => R.careers[c]).map((job, i) =>
      picture(Art.job(job), job.icon + " " + job.name, money(job.salary), classic ? job.perk : "every Pay Day", { type:"career", card:g.offer.cards[i] })).join("");
    if (g.phase === "house") return g.offer.cards.map(c => R.houses[c]).map((house, i) =>
      picture(Art.house(g.offer.cards[i]), house.icon + " " + house.name, money(house.price), classic ? "Sells for " + house.sells.map(money).join(", ") : "Sells for " + money(house.sale), { type:"house", card:g.offer.cards[i] }, "#4cb86a")).join("");
    if (g.phase === "swap") return picture(Art.job(R.careers[p.career]), "🎲 Random swap", "Draw a player", "With a job", { type:"swap", target:98 }, colors[g.current]) + R.others(g).filter(i => g.players[i].career !== null).map(i => {
      const job = R.careers[g.players[i].career];
      return picture(Art.job(job), "Take " + player(i) + "’s job", money(job.salary + p.raise), job.icon + " " + job.name, { type:"swap", target:i }, colors[i]);
    }).join("") + picture(Art.job(R.careers[p.career]), "Keep my job", money(R.salary(p)), R.careers[p.career].icon + " " + R.careers[p.career].name, { type:"keep" }, colors[g.current]);
    // Where the road divides, each way is a picture in its own colour, as on the board.
    const way = (lane, title, strong, note, action) => picture(Art.place(lane), R.places[lane].icon + " " + title, strong, note, action, R.places[lane].color);
    if (g.phase === "fork") return way("college", "College", "Borrow " + money(R.tuitionLoans * R.loanUnit), "Longer road. The best-paid jobs need a degree.", { type:"start", lane:"college" }) +
      way("career", "Career now", "No debt", "Pick a job today and get to Pay Day sooner.", { type:"start", lane:"career" });
    if (g.phase === "road") return way("family", "Family road", "Steady", "Babies, twins and plenty of Pay Days.", { type:"road", lane:"family" }) +
      way("risky", "Risky road", "Win big or lose big", "Fortunes are won and lost here.", { type:"road", lane:"risky" });
    if (g.phase === "retire") return R.retirement.map((home, dest) => way(dest ? "summit" : "meadow", home.name, classic ? dest ? "Play for more" : "Safe" : dest ? "Spin" : money(home.bonus),
      classic ? home.note : dest ? home.note.replace("Spin · ", "") : "Safe. No spin.", { type:"retire", dest })).join("");
    if (g.phase === "study") return picture(Art.house(1), "👶 More family", "Spin for it", "1 to " + R.study.one + " is a baby, " + (R.study.one + 1) + " to 10 is twins. You get a life moment too.", { type:"family" }, "#ff7ebb") +
      picture(Art.job({ name:"Teacher", icon:"🌙" }), "🌙 Night school", "+" + money(R.study.raise) + " a Pay Day", "Costs " + money(R.study.fee) + " today.", { type:"study" }, "#3d5fe0");
    return "";
  }
  // Every job in this edition, with what it pays and who has it.
  function jobList() {
    const list = R.careers.map((job, id) => ({ job, id, held:g.players.findIndex(p => p.career === id) })).sort((a, b) => b.job.salary - a.job.salary);
    return `<section class="rl-jobs${classic ? "" : " rl-scenic"}" role="dialog" aria-label="All jobs"><header><h2>💼 All jobs</h2><p>Pay for every Pay Day. 🎓 needs a degree.</p>${btn("Close", () => { jobs = false; render(); }, "primary")}</header><div>${list.map(({ job, held }) =>
      `<article class="${held < 0 ? "" : "rl-held"}" style="--team:${colors[held] || "#0000"}">${Art.job(job)}<b>${job.icon} ${job.name}</b><strong>${money(job.salary)}${job.degree ? " 🎓" : ""}</strong>${held < 0 ? "" : `<small>${player(held)}</small>`}${classic ? `<small>${job.perk}</small>` : ""}</article>`).join("")}</div></section>`;
  }

  // The little game after every round. Phones answer at once. Anyone without one takes a turn on this screen,
  // and the computers answer last, so nobody can copy them.
  let race = null, gameBy = 0;
  const unanswered = () => g.game.picks.flatMap((n, i) => n === null ? [i] : []);
  const answer = (seat, pick) => { race = null; act({ type:"play", seat, pick }); };
  const starter = () => unanswered().find(i => !playsAsBot(i) && !phoneNames[i]);
  // Tapping and waiting for green keep their own clock, whatever else is drawn meanwhile.
  function begin(seat) {
    const kind = g.game.kind, mine = race = { seat, kind, taps:0, green:0 };
    const later = (ms, then) => setTimeout(() => { if (race === mine && s === session && g.phase === "game") then(); }, ms);
    if (kind === "taps") later(5000, () => answer(seat, Math.min(99, mine.taps)));
    else later(1500 + Math.random() * 3000, () => {
      mine.green = performance.now();
      const light = $.querySelector(".rl-light");
      light?.classList.add("rl-go");
      if (light) light.textContent = "GO!";
      sfx("set");
      later(5000, () => answer(seat, 5000));
    });
    render();
  }
  function roundGame() {
    const { kind } = g.game, { name, icon, how, wins } = R.roundGames[kind], seat = starter(), title = icon + " " + name, rule = how + " <b>" + wins + ".</b>";
    if (seat === undefined) {
      const phones = unanswered().filter(i => !playsAsBot(i));
      return [title, rule, phones.length ? `<p class="rl-wait">📱 Waiting for ${phones.map(player).join(", ")}</p>` + btn("Don’t wait", () => skipGame()) : " "];
    }
    const hello = `<p class="rl-wait">${player(seat)}, you’re up!</p>`;
    if (kind === "taps") return [title, rule, hello + (race ? btn("📯 <b>" + race.taps + "</b>", () => {
      race.taps++;
      sfx("knock");
      $.querySelector(".rl-horn b").textContent = race.taps;
    }, "primary rl-horn") : btn("Start", () => begin(seat), "primary"))];
    if (kind === "light") return [title, rule, hello + (race ? btn(race.green ? "GO!" : "Wait…", () => answer(seat, race.green ? Math.max(1, Math.min(9999, Math.round(performance.now() - race.green))) : 0), "rl-light" + (race.green ? " rl-go" : ""))
      : btn("Start", () => begin(seat), "primary"))];
    const pick = (label, n, className = "") => btn(label, () => answer(seat, n), className), secret = g.players.length > 1 && g.game.picks.filter((_, i) => !playsAsBot(i) && !phoneNames[i]).length > 1 ? "<small>Everyone else, look away.</small>" : "";
    if (kind === "guess") return [title, rule, hello + `<div class="rl-grid rl-numbers">${Array.from({ length:10 }, (_, n) => pick(String(n + 1), n + 1)).join("")}</div>`];
    if (kind === "share") return [title, rule, hello + secret + pick("🤝 Share · " + money(R.rounds.prize) + " each", 0, "primary") + pick("✋ Grab · " + money(R.rounds.prize * 2) + " if nobody else does", 1)];
    return [title, rule, hello + secret + R.spots(g).map((pay, n) => pick("🅿️ Space " + (n + 1) + " · " + money(pay), n)).join("")];
  }
  // Somebody has wandered off: the computer answers for them, not very well.
  function skipGame() {
    const seat = unanswered()[0];
    if (seat !== undefined && g.phase === "game") answer(seat, R.gamePick(g, seat, 0));
    if (g.phase === "game" && !busy && unanswered().length) skipGame();
  }

  function ledger(p, i) {
    const crew = [`<i style="background:${colors[i]}" title="Driver"></i>`,
      ...(p.spouse ? ['<i style="background:#ffd45c" title="Spouse"></i>'] : []),
      ...Array.from({length:p.kids}, (_, k) => `<i style="background:${k % 2 ? "#ff88c0" : "#5ab6ff"}" title="Child"></i>`)].join("");
    const homes = (p.career === null ? "" : Art.job(R.careers[p.career])) + (p.house === null ? "" : Art.house(p.house));
    return `<div class="rl-player ${i === g.current ? "rl-active" : ""}" style="--team:${colors[i]}">
      <div class="rl-who"><b>${player(i)}</b><strong>${money(p.cash)}</strong></div>
      ${homes && `<div class="rl-homes">${homes}</div>`}
      <span>${p.home ? "Retired · " + R.retirement[p.home.dest].name : (p.lucky ? `<b class="rl-luck" title="Lucky number">${p.lucky}</b> ` : "") + (p.career === null ? careerLine(p) : R.careers[p.career].name + " · " + money(R.salary(p)))}</span>
      <span${p.loans ? ' class="rl-debt"' : ""}>${p.loans ? "🏦 Owes " + money(p.loans * R.loanRepay) : "No loans"}</span>
      ${classic ? `<span>${[(p.cover.car || p.cover.home) && (p.cover.car ? "🚗" : "") + (p.cover.home ? "🏠" : "") + " insured", p.shares.length && "📈 " + p.shares.join(" and ")].filter(Boolean).join(" · ") || "No insurance or share"}</span>` : ""}
      ${life ? `<span class="rl-life">${strands.map(([key, { icon }]) => icon + p.points[key]).join(" ")} · <b>${R.lifePoints(busy ? prior : g, i).total} points</b></span>` : ""}
      <div class="rl-crew"><em>${R.passengers(p) + 1} in car</em>${crew}${p.moments.length ? `<b class="rl-stars">⭐ ${p.moments.length}${classic ? "" : " life moment" + (p.moments.length === 1 ? "" : "s")}</b>` : ""}</div></div>`;
  }

  // A stop in Classic is followed by another spin, and so is a yellow space in both editions.
  const again = (p, space) => !!p.pos && (classic ? !!R.kinds[space.kind].stop || space.kind === "action" : space.kind === "payday");
  function panelContent() {
    const p = current(), b = R.spaces[p.pos];
    if (busy) return ["On the road", "Following " + player(g.current), " "];
    if (g.phase === "game") return roundGame();
    if (automated()) return [isCovered(g.current) ? "Computer covering " + player(g.current) : "Computer’s turn", "Choosing a move…", " "];
    const last = safeText(named(g.log.at(-1) || ""));
    const others = R.others(g);
    switch (g.phase) {
      case "fork":
        return ["Choose your start", "Go to college and borrow " + money(R.tuitionLoans * R.loanUnit) + " for tuition, or start a career today.", " "];
      case "career":
        return [p.career !== null ? "Retraining" : g.offer.deck === "degree" ? "Graduation" : "Choose a job", "Pick one of these jobs. You earn its salary on every Pay Day." + (classic && p.career === null ? " Your lucky number is dealt next." : ""),
          (p.career === null ? "" : command("Stay a" + (/^[AEIOU]/.test(R.careers[p.career].name) ? "n " : " ") + R.careers[p.career].name.toLowerCase(), "keep"))];
      case "road":
        return ["Fork in the road", "Family road: babies and steady Pay Days. Risky road: big wins and big losses.", " "];
      case "house":
        return ["Buy a house", "You must buy one. Anything you cannot pay today becomes a bank loan." + (classic ? " A spin sets the price when you sell." : ""), " "];
      case "study":
        return ["Family or night school?", "Would you rather have more family, or go to night school?" + (classic ? " You spin again afterwards." : ""), " "];
      case "lawsuit":
        return ["Lawsuit", "Sue one team and collect " + money(R.lawsuit) + ".",
          command("🎲 Random player", "sue", { target:98 }) + others.map(i => command("Sue " + player(i) + " · " + money(g.players[i].cash), "sue", { target:i }, true)).join("")];
      case "swap":
        return ["Swap jobs", "Take another team’s job and they get yours, or keep it." + (classic ? " The lucky number goes with the job." : "") + (p.raise ? " Your pay rises stay with you." : ""), " "];
      case "night":
        return ["Retraining", "Train for a job that needs a degree? You see three before you choose.",
          command("📒 Retrain · " + money(R.nightFee), "study", {}, true) + command("Stay as I am", "keep")];
      case "wager":
        return ["Spin to win", "Bet " + money(R.wager.stake) + " on one number. If you spin it, you win " + money(R.wager.wins) + ".",
          `<div class="rl-grid rl-numbers">${Array.from({ length:10 }, (_, n) => command(String(n + 1), "wager", { number:n + 1 })).join("")}</div>` + command("No bet", "keep")];
      case "sell":
        return ["Sell your house", "Spin for your " + R.houses[p.house].name.toLowerCase() + ". 1 to 3 pays " + money(R.houses[p.house].sells[0]) + ", 4 to 7 pays " + money(R.houses[p.house].sells[1]) + " and 8 to 10 pays " + money(R.houses[p.house].sells[2]) + ".", command("Spin to sell", "sell", {}, true)];
      case "retire":
        if (classic) return ["Retire", "You are worth " + money(R.worth(g, g.current)) + ". Where will you live?", " "];
        return ["Retire", "Choose where to retire. Meadow Cottage is safe. Summit Estate depends on a spin.", " "];
      case "end":
        return [b.icon + " " + b.name, last, command("End turn", "end", {}, true)];
      default:
        const back = btn("Back", () => { menu = ""; render(); }), open = (label, name, className = "") => btn(label, () => { menu = name; render(); }, className);
        if (menu === "car" || menu === "home") {
          const price = R.coverPrice(p, menu);
          return [R.insurance[menu].name, "Pay once to skip " + menu + " accident bills up to " + money(R.largestBill(p, menu)) + " on the road ahead. You’ll have " + money(p.cash - price) + " left.",
            command("Buy cover · " + money(price), "insure", { cover:menu }, true) + back];
        }
        if (menu === "share") return ["Buy a share", "It costs " + money(R.share.price) + " and pays " + money(R.share.pays) + " on anyone’s matching spin, even after retirement. " + Math.ceil(R.share.price / R.share.pays) + " hits recover the cost.",
          `<div class="rl-grid rl-numbers">${R.freeShares(g).map(n => command(String(n), "share", { number:n })).join("")}</div>` + back];
        if (menu === "bank") return ["The bank", (p.loans ? "You have " + p.loans + (p.loans === 1 ? " loan" : " loans") + " and owe " + money(p.loans * R.loanRepay) + ". " : "You owe nothing. ") + "Each loan lends " + money(R.loanUnit) + " and costs " + money(R.loanRepay) + " to repay, now or when you retire.",
          command("Repay a loan · " + money(R.loanRepay), "repay", {}, true, !p.loans || p.cash < R.loanRepay) + command("Borrow " + money(R.loanUnit), "borrow", {}, false, !R.canBorrow(p)) + back];
        const shop = classic ? ["car","home"].filter(c => R.canInsure(p, c)).map(c =>
          open(R.insurance[c].icon + " " + R.insurance[c].name.split(" ")[0] + " cover<br>" + money(R.coverPrice(p, c)), c)).join("") +
          (R.canShare(p) && R.freeShares(g).length ? open("📈 Share<br>" + money(R.share.price), "share") : "") +
          open("🏦 Bank<br>" + (p.loans ? "Owe " + money(p.loans * R.loanRepay) : "No loans"), "bank", p.loans ? "rl-owing" : "") : "";
        return [again(p, b) ? "Spin again!" : classic ? "Your spin" : "Spin the wheel", (classic ? "Spin now or check optional extras below. " : "Spin 1–10 and drive that many spaces. You must stop at every stop sign. ") +
          (p.career === null ? "No Pay Day yet." : "Pay Day collects " + money(R.salary(p)) + "."),
          command("Spin the wheel", "spin", {}, true) + (shop && '<div class="rl-grid rl-shop">' + shop + "</div>")];
    }
  }

  function render() {
    clearTimeout(timeout);
    actions = [];
    turn = g.current;
    score = g.players.map(p => p.cash);
    if (g.phase === "over") {
      score = R.finalScores(g);
      return finish(g.players.map((p, i) => {
        const t = R.breakdown(g, i), points = life && R.lifePoints(g, i);
        if (classic) return `<small><b>${player(i)}</b> · cash ${money(t.cash)} + children ${money(t.children)} + ${p.moments.length} life moment${p.moments.length === 1 ? "" : "s"} ${money(t.moments)}${t.retirement ? " + Summit Estate " + money(t.retirement) : ""}${t.loans ? " − loans " + money(-t.loans) : ""} = <b>${money(t.total)}</b>${
          points ? `<br>💷 ${points.wealth} + ${strands.map(([key, { icon }]) => icon + " " + points[key]).join(" + ")} = <b>${points.total} points</b>` : ""}</small><br>`;        return `<small><b>${player(i)}</b> · cash ${money(t.cash)} + house ${money(t.house)} + children ${money(t.children)} + ${p.moments.length} life moment${p.moments.length === 1 ? "" : "s"} ${money(t.moments)} + retirement ${money(t.retirement)} − loans ${money(-t.loans)} = <b>${money(t.total)}</b></small><br>`;
      }).join(""));
    }
    const [title, prompt, controls] = panelContent(), told = busy ? prior : g, p = told.players[g.current], b = R.spaces[p.pos];
    // While the car is moving, keep s.match on prior during render so phone dashboards don't spoil spin outcomes mid-drive.
    const log = told.log.slice(-3).reverse().map(entry => `<div>${safeText(named(entry))}</div>`).join("");
    // A long list of choices takes the turn log's place.
    const many = !busy && !automated() && g.phase === "lawsuit" || !busy && !automated() && !!menu;
    const choices = pictures(), playing = !busy && g.phase === "game";
    // A round game is for everyone, so it fills the middle of the table, with a tick for each team that has answered.
    const everyone = playing && `<div class="rl-show rl-ask"><section><h2>${title}</h2><p>${prompt}</p>${controls.trim() && `<div class="rl-controls">${controls}</div>`}<ul>${g.players.map((_, i) =>
      `<li style="--team:${colors[i]}"${g.game.picks[i] === null ? "" : ' class="rl-in"'}>${g.game.picks[i] === null ? "…" : "✔"} ${player(i)}</li>`).join("")}</ul></section></div>`;
    if (busy) s.match = prior;
    try {
      draw(`<section class="rl-scene">
      <div class="rl-stage"></div>
      <div class="rl-toast" aria-hidden="true"></div>
      <div class="rl-wage" aria-hidden="true"></div>
      <div class="rl-show " aria-live="polite"></div>
      ${jobs ? jobList() : everyone || choices && `<div class="rl-pictures">${choices}</div>`}
      <aside class="rl-right">
        <section class="rl-panel rl-action" style="--band:${R.kinds[b.kind].color}">
          <div class="rl-label">${g.phase === "game" && !busy ? "Round game · " + (g.round - 1) : player(turn) + " · " + money(p.cash) + " cash · Round " + g.round}</div>
          <div class="rl-place" style="--place:${R.places[b.lane].color}">${R.places[b.lane].icon} ${R.places[b.lane].name}</div>
          <h2>${playing ? "Everyone plays" : title}</h2>
          <div class="rl-prompt" aria-live="polite">${playing ? "A little game after every round. Then " + player(g.current) + " takes the next turn." : prompt}</div>
          <div class="rl-controls${many ? " rl-many" : ""}">${playing ? "" : controls}</div>
        </section>
        ${many ? "" : `<section class="rl-panel rl-history"><div class="rl-label">Turn log</div>${log || "Spin the wheel to begin."}</section>`}
        <section class="rl-panel rl-camera" data-tv>
          <div class="rl-inspect" aria-live="polite"><b>${busy ? "Driving…" : "On the table"}</b>
            <span>${!table ? "Flat board · " : GamesBoardQuality.tv() ? "" : "Drag to orbit · Scroll to zoom · "}Select a space to inspect</span></div>
          ${table ? `<div class="rl-grid">${btn("Overview", () => table.preset(false))}${btn("Close up", () => table.preset(true))}</div>` : ""}
          <div class="rl-grid">${btn("💼 All jobs and salaries", () => { jobs = !jobs; render(); }, "rl-wide")}</div>
        </section>
      </aside>
      <aside class="rl-left">
        <section class="rl-panel${told.players.length > 3 ? " rl-full" : ""}">
          <div class="rl-label">Teams</div>
          ${told.players.map(ledger).join("")}
          <div class="rl-bank">Loans are ${money(R.loanUnit)} each and repaid at ${money(R.loanRepay)}.${classic ? " A job’s number is lucky: rivals who spin it pay its owner " + money(R.luckyPays) + "." : ""}${life ? " Every " + money(R.points.wealth) + " is 1 point." : ""}</div>
        </section>
      </aside>
    </section>`);
    } finally {
      s.match = busy ? prior : g;
    }
    const stage = $.querySelector(".rl-stage");
    if (table) {
      table.canvas.setAttribute("aria-label", "The Road of Life board. Drag to orbit or select a space to inspect.");
      stage.append(table.canvas);
      if (!busy) table.update(view());
    } else stage.append(roadFlat(g, colors, inspect, picked));
    const waiting = busy || GamesBoardBeat.holding(s), hold = waiting ? 0 : coverWait(g.current);
    if (!waiting && g.phase === "game") {
      // Computers answer once every person has. A phone that says nothing is answered for after a while.
      const left = unanswered(), people = left.filter(i => !playsAsBot(i));
      gameBy ||= performance.now() + 30000;
      const waitFor = people.length ? starter() === undefined ? Math.max(0, gameBy - performance.now()) : 0 : GamesBoardBeat.think(500);
      if (starter() === undefined || !people.length) timeout = setTimeout(() => {
        if (s !== session) return;
        if (people.length) skipGame();
        else answer(left[0], R.gamePick(g, left[0], s.settings?.skill ?? 1));
      }, waitFor);
      return;
    }
    gameBy = 0;
    if (!waiting && automated()) timeout = setTimeout(() => {
      if (s === session) act(R.ai(g, s.settings?.skill ?? 1));
    }, hold + GamesBoardBeat.think(650));
  }
  render();
}
