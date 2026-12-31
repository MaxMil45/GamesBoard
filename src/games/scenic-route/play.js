// Controls, phone controller buttons and the HUD for The Road of Life.
// The rules are in engine.js and every name and amount is in board-data.js.
function life() {
  const R = GamesBoardRoads.use(s.match ? s.match.edition : roadEdition()), classic = R.edition === "classic", session = s;
  const colors = ["#42d8dc","#ff8059","#ce95ff","#ffda4c"].slice(0, teams);
  if (!s.match) {
    s.match = R.create(teams, { moment:shuffle(R.moments.map((_, i) => i)), action:shuffle(R.actions.map((_, i) => i)), risky:shuffle(R.risky.map((_, i) => i)),
      degree:shuffle(R.careers.flatMap((c, i) => c.degree ? [i] : [])),
      plain:shuffle(R.careers.flatMap((c, i) => c.degree ? [] : [i])),
      house:shuffle(R.houses.map((_, i) => i)), ...(classic && { wage:shuffle(R.wages.map((_, i) => i)), lucky:shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]) }) }, roadGoal());
  }
  let g = s.match, table, timeout, bannerTimer, busy = false, prior = g, picked = g.players[g.current].pos, lastHop = 0, menu = "";
  const current = () => g.players[g.current];
  const automated = () => playsAsBot(g.current);
  const money = n => (n < 0 ? "−" : "") + "£" + Math.abs(n).toLocaleString("en-GB");
  const life = classic && g.goal === "life", strands = Object.entries(R.strands || {});
  // What a drawn card adds in a Full life match.
  const gain = (key, n) => life && key ? "+" + n + " " + R.strands[key].icon + " " + R.strands[key].name : "";
  const describe = {
    start:"Choose college, with a tuition loan and better careers later, or start working now.",
    payday:"Collect your salary when you pass or land here.",
    action:"Draw an action card. You might collect or pay.",
    moment:"Collect a life moment. It adds to your money at the end.",
    risky:"Draw a risky card: bigger wins and bigger losses.",
    baby:"A baby joins your car. Each child is worth " + money(R.childBonus) + " at the end.",
    twins:"Twins join your car. That is two children.",
    lawsuit:"Sue another team and collect " + money(R.lawsuit) + " from them.",
    trade:"Swap career cards with another team, or keep your own.",
    grad:"Stop here. Pick a degree career from two cards.",
    marriage:"Stop here. Get married and collect a " + money(R.giftPerTeam) + " gift from each other team.",
    house:"Stop here. Buy one of three houses.",
    fork:"Stop here. Choose the family road or the risky road.",
    retire:"Stop here. Choose Meadow Cottage or Summit Estate.",
    home:"A retirement home.",
    tax:"Pay half of your wage less £5,000 in tax. It goes to the accountant if a rival has that job.",
    ...(classic && {
      baby:"A baby joins your car, with a life moment. Each child is worth " + money(R.childBonus) + " at the end.",
      twins:"Twins join your car, with a life moment.",
      trade:"Swap wages with another team, or keep your own.",
      grad:"Stop here. Pick one of three jobs, then spin again.",
      marriage:"Stop here. Get married, collect a life moment, then spin again.",
      house:"Stop here. Buy one of two houses, then spin again.",
      fork:"Stop here. Choose the family road or the risky road, then spin again.",
      retire:"Stop here. Sell your house, repay your loans and choose where to retire.",
      night:"Pay " + money(R.nightFee) + " to study for a new job and a better wage, or stay as you are.",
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
    together:() => false,
    open:i => busy || GamesBoardBeat.holding(s) || g.phase === "over" || i !== g.current || playsAsBot(i) ? [] : ["go"],
    act(i, kind, value) {
      if (!this.open(i).includes(kind) || !Array.isArray(value) || value[0] !== s.step) return broadcast();
      const n = value[1];
      const action = { fork:{ type:"start", lane:LANES.fork[n] }, road:{ type:"road", lane:LANES.road[n] }, career:{ type:"career", card:n }, house:{ type:"house", card:n },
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
        offer:state.current === i ? state.offer?.cards || [] : [], card:!busy && drawn?.seat === i && state.current === i ? drawn : null,
        news:named(state.log.at(-1) || ""), players:state.players.map((p, k) => ({ ...p, moments:p.moments.length, memories:R.memories(p), name:player(k), color:colors[k], worth:R.worth(state, k), life:life ? R.lifePoints(state, k) : null })) };
    },
  };
  // The rules call everyone Team 1 to Team 4. Show the names the table uses.
  const named = text => text.replace(/\bTeam ([1-4])\b/g, (_, n) => player(n - 1));

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session) return;
    clearTimeout(bannerTimer);
    if (["spin","sell","wager"].includes(action.type) || (!classic && action.type === "retire" && action.dest === 1)) action.spin = rand(10) + 1;
    const mover = g.current, result = R.apply(g, action);
    const card = result.events.findLast(e => e.deck);
    drawn = card ? { seat:mover, deck:card.deck, id:card.id, safe:card.safe } : null;
    prior = g;
    menu = "";
    lane = R.spaces[g.players[mover].pos].lane;
    g = result.state;
    picked = g.players[g.current].pos;
    s.step++;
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
  function tell(action, mover) {
    const fresh = GamesBoardBeat.fresh(prior.log, g.log).map(named);
    turnLines.push(...fresh);
    if (g.phase === "over") return;
    const color = colors[mover], who = player(mover) + " · " + money(g.players[mover].cash);
    if (g.current !== mover) {
      GamesBoardBeat.play({ session, size:"short", who, color, lines:turnLines.slice(-2), next:player(g.current) + ", " + (g.phase === "fork" ? "choose your road!" : "spin the wheel!"), nextColor:colors[g.current], done:render });
      turnLines = [];
      return;
    }
    const news = fresh.filter(line => !/ spun \d+$/.test(line));
    if (!news.length) return;
    const p = g.players[mover], place = R.spaces[p.pos], big = ["career","house","retire","swap","study","sell","wager"].includes(action.type) || action.type === "spin" && ["marriage","baby","twins"].includes(place.kind);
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
    const headline = cardEv || momentEv || events.find(e => e.wager !== undefined || e.sold) || events.find(e => e.lucky !== undefined) || spinEv;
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
    }, 1800);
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
  const careerLine = p => p.career === null ? "No career yet" : R.careers[p.career].icon + " " + R.careers[p.career].name + " · " + money(R.salary(p)) + (classic ? "" : " Pay Day");

  function ledger(p, i) {
    const crew = [`<i style="background:${colors[i]}" title="Driver"></i>`,
      ...(p.spouse ? ['<i style="background:#ffd45c" title="Spouse"></i>'] : []),
      ...Array.from({length:p.kids}, (_, k) => `<i style="background:${k % 2 ? "#ff88c0" : "#5ab6ff"}" title="Child"></i>`)].join("");
    return `<div class="rl-player ${i === g.current ? "rl-active" : ""}" style="--team:${colors[i]}">
      <div><b>${player(i)}</b><strong>${money(p.cash)}</strong></div>
      <span>${p.home ? "Retired · " + R.retirement[p.home.dest].name : (p.lucky ? `<b class="rl-luck" title="Lucky number">${p.lucky}</b> ` : "") + careerLine(p)}</span>
      <span${p.loans ? ' class="rl-debt"' : ""}>${p.loans ? "🏦 Loans " + p.loans + " · owe " + money(p.loans * R.loanRepay) : "No loans"}</span>
      ${classic ? `<span>${[(p.cover.car || p.cover.home) && (p.cover.car ? "🚗" : "") + (p.cover.home ? "🏠" : "") + " insured", p.shares.length && "📈 Share in " + p.shares.join(" and ")].filter(Boolean).join(" · ") || "No insurance or share"}</span>` : ""}
      ${life ? `<span class="rl-life">${strands.map(([key, { icon }]) => icon + " " + p.points[key]).join(" · ")} · <b>${R.lifePoints(busy ? prior : g, i).total} points</b></span>` : ""}
      <div class="rl-crew"><em>${R.passengers(p) + 1} in car</em>${crew}${p.moments.length ? `<b class="rl-stars">⭐ ${p.moments.length}${classic ? "" : " life moment" + (p.moments.length === 1 ? "" : "s")}</b>` : ""}</div></div>`;
  }

  function panelContent() {
    const p = current(), b = R.spaces[p.pos];
    if (busy) return ["On the road", "Following " + player(g.current), " "];
    if (automated()) return [isCovered(g.current) ? "Computer covering " + player(g.current) : "Computer’s turn", "Choosing a move…", " "];
    const last = safeText(named(g.log.at(-1) || ""));
    const others = R.others(g);
    switch (g.phase) {
      case "fork":
        return ["Choose your start", "Go to college and borrow " + money(R.tuitionLoans * R.loanUnit) + " for tuition, or start a career today.",
          command("🎓 College · borrow " + money(R.tuitionLoans * R.loanUnit), "start", { lane:"college" }, true) +
          command("🧰 Career now · pick a job", "start", { lane:"career" })];
      case "career":
        return [p.career !== null ? "Night school" : g.offer.deck === "degree" ? "Graduation" : "Choose a career", classic ? "Pick a job. Its lucky number and your wage are dealt next" + (p.career !== null ? ", and you keep your old wage if it is better." : g.offer.deck === "degree" ? ", and you keep the best of " + R.wageDeal.degree + " wages." : ".") : "Pick one of two career cards. You earn the salary on every Pay Day.",
          g.offer.cards.map(c => command(R.careers[c].icon + " " + R.careers[c].name + " · " + (classic ? R.careers[c].perk : money(R.careers[c].salary)), "career", { card:c }, true)).join("") +
            (p.career === null ? "" : command("Stay a" + (/^[AEIOU]/.test(R.careers[p.career].name) ? "n " : " ") + R.careers[p.career].name.toLowerCase(), "keep"))];
      case "road":
        return ["Fork in the road", "Family road: babies and steady Pay Days. Risky road: big card wins and losses.",
          command("🎈 Family road", "road", { lane:"family" }, true) + command("🎲 Risky road", "road", { lane:"risky" })];
      case "house":
        return ["Buy a house", "You must buy one. Anything you cannot pay today becomes a bank loan." + (classic ? " A spin sets the price when you sell." : ""),
          g.offer.cards.map(c => command(R.houses[c].icon + " " + R.houses[c].name + " · pay " + money(R.houses[c].price) + " · sells " + (classic ? "for " + R.houses[c].sells.map(money).join(", ") : money(R.houses[c].sale)),
            "house", { card:c }, true)).join("")];
      case "lawsuit":
        return ["Lawsuit", "Sue one team and collect " + money(R.lawsuit) + ".",
          others.map(i => command("Sue " + player(i) + " · " + money(g.players[i].cash), "sue", { target:i }, true)).join("")];
      case "swap":
        if (classic) return ["Swap wages", "Your wage is " + money(R.salary(p)) + ". Take another team’s and give them yours, or keep it.",
          others.filter(i => g.players[i].career !== null).map(i => command("Take " + player(i) + "’s · " + money(R.salary(g.players[i])), "swap", { target:i })).join("") +
          command("Keep my wage", "keep", {}, true)];
        return ["Trade careers", "Swap career cards with another team, or keep yours.",
          others.filter(i => g.players[i].career !== null).map(i => command("Trade with " + player(i) + " · " +
            R.careers[g.players[i].career].name + " " + money(R.salary(g.players[i])), "swap", { target:i })).join("") +
          command("Keep my career", "keep", {}, true)];
      case "night":
        return ["Night school", "Study for a new job and a better wage? You keep whatever is better.",
          command("🌙 Study · " + money(R.nightFee), "study", {}, true) + command("Stay as I am", "keep")];
      case "wager":
        return ["Spin to win", "Bet " + money(R.wager.stake) + " on one number. If you spin it, you win " + money(R.wager.wins) + ".",
          `<div class="rl-grid rl-numbers">${Array.from({ length:10 }, (_, n) => command(String(n + 1), "wager", { number:n + 1 })).join("")}</div>` + command("No bet", "keep")];
      case "sell":
        return ["Sell your house", "Spin for your " + R.houses[p.house].name.toLowerCase() + ". 1 to 3 pays " + money(R.houses[p.house].sells[0]) + ", 4 to 7 pays " + money(R.houses[p.house].sells[1]) + " and 8 to 10 pays " + money(R.houses[p.house].sells[2]) + ".", command("Spin to sell", "sell", {}, true)];
      case "retire":
        if (classic) return ["Retire", "You are worth " + money(R.worth(g, g.current)) + ". Where will you live?",
          R.retirement.map((home, dest) => command((dest ? "🏰 " : "🏡 ") + home.name + "<br><small>" + home.note + "</small>", "retire", { dest }, !dest)).join("")];
        return ["Retire", "Choose where to retire. Meadow Cottage is safe. Summit Estate depends on a spin.",
          command(R.retirement[0].name + " · safe " + money(R.retirement[0].bonus), "retire", { dest:0 }, true) +
          command(R.retirement[1].name + " · spin for " + R.retirement[1].note.replace("Spin · ", ""), "retire", { dest:1 })];
      case "end":
        return [b.icon + " " + b.name, last, command("End turn", "end", {}, true)];
      default:
        const back = btn("Back", () => { menu = ""; render(); }), open = (label, name, className = "") => btn(label, () => { menu = name; render(); }, className);
        if (menu === "share") return ["Buy a share", "It costs " + money(R.share.price) + " and pays " + money(R.share.pays) + " whenever anyone spins your number.",
          `<div class="rl-grid rl-numbers">${R.freeShares(g).map(n => command(String(n), "share", { number:n })).join("")}</div>` + back];
        if (menu === "bank") return ["The bank", (p.loans ? "You have " + p.loans + (p.loans === 1 ? " loan" : " loans") + " and owe " + money(p.loans * R.loanRepay) + ". " : "You owe nothing. ") + "Each loan lends " + money(R.loanUnit) + " and costs " + money(R.loanRepay) + " to repay, now or when you retire.",
          command("Repay a loan · " + money(R.loanRepay), "repay", {}, true, !p.loans || p.cash < R.loanRepay) + command("Borrow " + money(R.loanUnit), "borrow") + back];
        const shop = classic ? ["car","home"].filter(c => R.canInsure(p, c)).map(c =>
          command(R.insurance[c].icon + " " + R.insurance[c].name.split(" ")[0] + "<br>" + money(R.coverPrice(p, c)), "insure", { cover:c })).join("") +
          (R.canShare(p) ? open("📈 Share<br>" + money(R.share.price), "share") : "") +
          open("🏦 Bank<br>" + (p.loans ? "Owe " + money(p.loans * R.loanRepay) : "No loans"), "bank", p.loans ? "rl-owing" : "") : "";
        return [classic ? (p.pos && R.kinds[b.kind].stop ? "Spin again" : "Your spin") : "Spin the wheel", (classic ? "Use the shop or the bank first if you like. " : "Spin 1–10 and drive that many spaces. You must stop at every stop sign. ") +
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
    const many = !busy && !automated() && ["house","lawsuit","swap","career","retire"].includes(g.phase) || !busy && !automated() && !!menu;
    if (busy) s.match = prior;
    try {
      draw(`<section class="rl-scene">
      <div class="rl-stage"></div>
      <div class="rl-toast" aria-hidden="true"></div>
      <div class="rl-wage" aria-hidden="true"></div>
      <div class="rl-show " aria-live="polite"></div>
      <aside class="rl-right">
        <section class="rl-panel rl-action" style="--band:${R.kinds[b.kind].color}">
          <div class="rl-label">${player(turn)} · ${money(p.cash)} cash · Round ${g.round}</div>
          <div class="rl-place" style="--place:${R.places[b.lane].color}">${R.places[b.lane].icon} ${R.places[b.lane].name}</div>
          <h2>${title}</h2>
          <div class="rl-prompt" aria-live="polite">${prompt}</div>
          <div class="rl-controls${many ? " rl-many" : ""}">${controls}</div>
        </section>
        ${many ? "" : `<section class="rl-panel rl-history"><div class="rl-label">Turn log</div>${log || "Spin the wheel to begin."}</section>`}
        <section class="rl-panel rl-camera" data-tv>
          <div class="rl-inspect" aria-live="polite"><b>${busy ? "Driving…" : "On the table"}</b>
            <span>${!table ? "Flat board · " : GamesBoardQuality.tv() ? "" : "Drag to orbit · Scroll to zoom · "}Select a space to inspect</span></div>
          ${table ? `<div class="rl-grid">${btn("Overview", () => table.preset(false))}${btn("Close up", () => table.preset(true))}</div>` : ""}
        </section>
      </aside>
      <aside class="rl-left">
        <section class="rl-panel">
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
    if (!waiting && automated()) timeout = setTimeout(() => {
      if (s === session) act(R.ai(g, s.settings?.skill ?? 1));
    }, hold + GamesBoardBeat.think(650));
  }
  render();
}
