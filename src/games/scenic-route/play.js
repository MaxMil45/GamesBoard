// Controls, phone controller buttons and the HUD for The Road of Life.
// The rules are in engine.js and every name and amount is in board-data.js.
function life() {
  const R = GamesBoardRoad, session = s;
  const colors = ["#42d8dc","#ff8059","#ce95ff","#ffda4c"].slice(0, teams);
  if (!s.match) {
    s.match = R.create(teams, { moment:shuffle(R.moments.map((_, i) => i)), action:shuffle(R.actions.map((_, i) => i)), risky:shuffle(R.risky.map((_, i) => i)),
      degree:shuffle(R.careers.flatMap((c, i) => c.degree ? [i] : [])),
      plain:shuffle(R.careers.flatMap((c, i) => c.degree ? [] : [i])),
      house:shuffle(R.houses.map((_, i) => i)) });
  }
  let g = s.match, table, timeout, bannerTimer, busy = false, prior = g, picked = g.players[g.current].pos, lastHop = 0;
  const current = () => g.players[g.current];
  const automated = () => playsAsBot(g.current);
  const money = n => (n < 0 ? "−" : "") + "£" + Math.abs(n).toLocaleString("en-GB");
  const describe = {
    start:"Choose college, with a tuition loan and better careers later, or start working now.",
    payday:"Collect your salary when you pass or land here.",
    action:"Draw an action card. You might collect or pay.",
    moment:"Collect a life moment. What it is worth stays secret until the end.",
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
        lawsuit:{ type:"sue", target:n }, swap:n === 99 ? { type:"keep" } : { type:"swap", target:n }, retire:{ type:"retire", dest:n }, end:{ type:"end" } }[g.phase] || { type:"spin" };
      try {
        act(action);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        broadcast();
      }
    },
    view(i) {
      const state = busy ? prior : g;
      return { kind:"road", step:s.step, seat:i, busy:busy || GamesBoardBeat.holding(s), current:state.current, phase:state.phase, round:state.round, bot:playsAsBot(state.current),
        offer:state.current === i ? state.offer?.cards || [] : [], card:!busy && drawn?.seat === i && state.current === i ? drawn : null,
        news:named(state.log.at(-1) || ""), players:state.players.map((p, k) => ({ ...p, moments:p.moments.length, name:player(k), color:colors[k], worth:R.worth(state, k) - R.memories(p) })) };
    },
  };
  // The rules call everyone Team 1 to Team 4. Show the names the table uses.
  const named = text => text.replace(/\bTeam ([1-4])\b/g, (_, n) => player(n - 1));

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session) return;
    clearTimeout(bannerTimer);
    if (action.type === "spin" || (action.type === "retire" && action.dest === 1)) action.spin = rand(10) + 1;
    const mover = g.current, result = R.apply(g, action);
    const card = result.events.findLast(e => e.deck);
    drawn = card ? { seat:mover, deck:card.deck, id:card.id } : null;
    prior = g;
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
    const p = g.players[mover], place = R.spaces[p.pos], big = ["career","house","retire","swap"].includes(action.type) || action.type === "spin" && ["marriage","baby","twins"].includes(place.kind);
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
    const headline = cardEv || momentEv || spinEv;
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
  let lane;
  function show(event, mover) {
    const big = $.querySelector(".rl-show"), toast = $.querySelector(".rl-toast"), wage = $.querySelector(".rl-wage");
    if (!big) return;
    const put = (name, html) => { big.className = "rl-show " + name; big.innerHTML = html; };
    if (event.spin) {
      put("rl-number", `<b>${event.spin}</b>`);
      sfx("knock");
    } else if (event.deck === "moment") {
      const memory = R.moments[event.id];
      put("rl-card rl-memory", `<article><em>Life moment</em><i>${memory.icon}</i><p>${safeText(memory.text)}</p><strong>£ ? ? ?</strong></article>`);
      sfx("set");
    } else if (event.deck) {
      const card = (event.deck === "risky" ? R.risky : R.actions)[event.id], good = [card.cash, card.each, card.house, card.raise].find(n => n) > 0;
      const place = R.spaces[g.players[mover].pos];
      put("rl-card " + (event.deck === "risky" ? "rl-risky " : "") + (good ? "rl-good" : "rl-bad"),
        `<article><em>${event.deck === "risky" ? "Risky card" : "Action card"}</em><i>${place.icon}</i><p>${safeText(card.text)}</p><strong>${
          money(Math.abs(card.cash || card.each || card.house || card.raise))} ${good ? "▲" : "▼"}</strong></article>`);
      sfx("card");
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
    info.innerHTML = `<b>${sp.icon} ${sp.name}</b><span>${sp.kind === "action" ? "" : R.kinds[sp.kind].name + " · "}${R.places[sp.lane].name}. ${describe[sp.kind]}</span>`;
    if (table) table.update(view());
    else $.querySelector(".rl-stage")?.replaceChildren(roadFlat(g, colors, inspect, picked));
  }
  const view = () => ({ players:g.players, current:g.current, highlight:picked, spin:g.spin });
  const careerLine = p => p.career === null ? "No career yet" : R.careers[p.career].icon + " " + R.careers[p.career].name + " · " + money(R.salary(p)) + " Pay Day";

  function ledger(p, i) {
    const crew = [`<i style="background:${colors[i]}" title="Driver"></i>`,
      ...(p.spouse ? ['<i style="background:#ffd45c" title="Spouse"></i>'] : []),
      ...Array.from({length:p.kids}, (_, k) => `<i style="background:${k % 2 ? "#ff88c0" : "#5ab6ff"}" title="Child"></i>`)].join("");
    return `<div class="rl-player ${i === g.current ? "rl-active" : ""}" style="--team:${colors[i]}">
      <div><b>${player(i)}</b><strong>${money(p.cash)}</strong></div>
      <span>${p.home ? "Retired · " + R.retirement[p.home.dest].name : careerLine(p)}</span>
      <span>${p.house === null ? "No house" : R.houses[p.house].icon + " " + R.houses[p.house].name + " · sells " + money(R.sale(p))}</span>
      <span>${p.loans ? "Loans " + p.loans + " · owe " + money(p.loans * R.loanRepay) : "No loans"}</span>
      <div class="rl-crew"><em>${R.passengers(p) + 1} in car</em>${crew}${p.moments.length ? `<b class="rl-stars">⭐ ${p.moments.length} life moment${p.moments.length === 1 ? "" : "s"}</b>` : ""}</div></div>`;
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
        return [g.offer.deck === "degree" ? "Graduation" : "Choose a career", "Pick one of two career cards. You earn the salary on every Pay Day.",
          g.offer.cards.map(c => command(R.careers[c].icon + " " + R.careers[c].name + " · " + money(R.careers[c].salary), "career", { card:c }, true)).join("")];
      case "road":
        return ["Fork in the road", "Family road: babies and steady Pay Days. Risky road: big card wins and losses.",
          command("🎈 Family road", "road", { lane:"family" }, true) + command("🎲 Risky road", "road", { lane:"risky" })];
      case "house":
        return ["Buy a house", "You must buy one. Anything you cannot pay today becomes a bank loan.",
          g.offer.cards.map(c => command(R.houses[c].icon + " " + R.houses[c].name + " · pay " + money(R.houses[c].price) + " · sells " + money(R.houses[c].sale),
            "house", { card:c }, true)).join("")];
      case "lawsuit":
        return ["Lawsuit", "Sue one team and collect " + money(R.lawsuit) + ".",
          others.map(i => command("Sue " + player(i) + " · " + money(g.players[i].cash), "sue", { target:i }, true)).join("")];
      case "swap":
        return ["Trade careers", "Swap career cards with another team, or keep yours.",
          others.filter(i => g.players[i].career !== null).map(i => command("Trade with " + player(i) + " · " +
            R.careers[g.players[i].career].name + " " + money(R.salary(g.players[i])), "swap", { target:i })).join("") +
          command("Keep my career", "keep", {}, true)];
      case "retire":
        return ["Retire", "Choose where to retire. Meadow Cottage is safe. Summit Estate depends on a spin.",
          command(R.retirement[0].name + " · safe " + money(R.retirement[0].bonus), "retire", { dest:0 }, true) +
          command(R.retirement[1].name + " · spin for " + R.retirement[1].note.replace("Spin · ", ""), "retire", { dest:1 })];
      case "end":
        return [b.icon + " " + b.name, last, command("End turn", "end", {}, true)];
      default:
        return ["Spin the wheel", "Spin 1–10 and drive that many spaces. You must stop at every stop sign. " +
          (p.career === null ? "No Pay Day yet." : "Pay Day collects " + money(R.salary(p)) + "."),
          command("Spin the wheel", "spin", {}, true)];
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
        const t = R.breakdown(g, i);
        return `<small><b>${player(i)}</b> · cash ${money(t.cash)} + house ${money(t.house)} + children ${money(t.children)} + ${p.moments.length} life moments ${money(t.moments)} + retirement ${money(t.retirement)} − loans ${money(-t.loans)} = <b>${money(t.total)}</b></small><br>`;
      }).join(""));
    }
    const [title, prompt, controls] = panelContent(), told = busy ? prior : g, p = told.players[g.current], b = R.spaces[p.pos];
    // While the car is moving, keep s.match on prior during render so phone dashboards don't spoil spin outcomes mid-drive.
    const log = told.log.slice(-3).reverse().map(entry => `<div>${safeText(named(entry))}</div>`).join("");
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
          <div class="rl-controls">${controls}</div>
        </section>
        <section class="rl-panel rl-history"><div class="rl-label">Turn log</div>${log || "Spin the wheel to begin."}</section>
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
          <div class="rl-bank">Loans are ${money(R.loanUnit)} each and repaid at ${money(R.loanRepay)}.</div>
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
