function oligopoly() {
  const H = GamesBoardHarbour, session = s;
  const colors = ["#42d8dc","#ff8059","#ce95ff","#ffda4c"].slice(0,teams);
  const pieces = ["✈️","⛵","🚂","🎈"];
  const prefs = s.settings ||= strategyPreferences(2);
  if (!s.match) {
    const order = {};
    // Each card has two tellings of the same joke slot. Pick one, so no two evenings read alike.
    for (const key of Object.keys(H.decks)) order[key] = shuffle(Array.from({length:16},(_,i) => i + (gameRandom() < .5 ? 16 : 0)));
    s.match = H.create(teams, prefs.rounds, order, { quick: !!prefs.quick, random: gameRandom,
      startingCash:[1500,2000,2500][prefs.cash], doubleStart:prefs.doubleStart, bonus:prefs.bonus, fair:prefs.fair });
  }
  let g = s.match, table, cityStage, staged = false, timeout, menu, draft, busy = false;
  // The city takeover is screen-only state: it is never saved, so a resumed match shows the normal panel.
  let takeover = null;
  // Also screen-only: the state on show while a move plays out, the deed being inspected, the last
  // auction lot staged, a passing announcement, and the cash changes to flash on the ledger.
  let past = null, inspected = null, stagedLot = null, watching = false;
  let notice = null, noticeTimer, rollTimer, flash = null, lastHop = 0;
  const current = () => g.players[g.current];
  const target = () => g.auction?.lots[0] ?? current().pos;
  const bots = g.players.map((_,i) => i).filter(isBot), people = g.players.map((_,i) => i).filter(i => !isBot(i));
  const botSeats = () => g.players.map((_,i) => i).filter(playsAsBot);
  // Everyone acts at once in an auction, so it is never one computer's turn. See runSale.
  const automated = () => !g.auction && playsAsBot(H.actor(g));
  const brisk = () => !!prefs.pace && bots.length > 0;
  const color = b => H.sets[b.set]?.[1] || "#e2bf74";
  const money = amount => "£" + amount.toLocaleString("en-GB");
  // Log lines name teams as T1–T4. Show the name the table uses, in the team's colour.
  const named = text => safeText(text).replace(/\bT([1-4])\b/g,
    (_, n) => `<b style="color:${colors[n - 1]}">${player(n - 1)}</b>`)
    .replace(/£(\d{4,})/g, (_, n) => money(Number(n)));
  const lifetime = new MutationObserver(() => {
    if (s !== session || !table.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timeout);
      clearTimeout(noticeTimer);
      stopSale();
      table.dispose();
      cityStage?.dispose();
    }
  });
  function fallback() {
    lifetime.disconnect();
    table?.dispose();
    cityStage?.dispose();
    table = cityStage = null;
    busy = false;
    GamesBoardCover.setBusy(false);
    past = null;
    if (s === session) render();
  }
  GamesBoardCover.attach(session, game, () => {
    if (s !== session || s.completed) return;
    clearTimeout(timeout);
    if (isCovered(H.actor(g))) {
      menu = draft = null;
      if (takeover && takeover.kind !== "auction") takeover = null;
    }
    if (sale) syncSaleBots();
    render();
  });
  try {
    table = harbourTable(colors, inspect, fallback, () => {
      if (!busy && !GamesBoardBeat.holding(s) && !menu && !automated() && !g.offer && g.phase === "roll") act({type:"roll"});
    }, { onEvent:stageEvent, pace:() => brisk() && past && isBot(H.actor(past)) ? .45 : 1 });
    if (table) lifetime.observe($, {childList:true});
    if (localStorage.getItem("gamesboard:debug") === "1") globalThis.__oligopolyTable = table;
    // A laptop has the takeover's stage ready beforehand. A TV has less memory, so it waits for the first takeover.
    if (table && !GamesBoardQuality.tv()) raiseStage();
  } catch (error) {
    console.warn("Oligopoly is using the flat board", error);
  }

  function raiseStage() {
    staged = true;
    cityStage = oligopolyLandmarkStage(() => { cityStage?.dispose(); cityStage = null; });
  }

  // The board reports each step of a move as it happens on screen.
  function stageEvent(event, ms) {
    if (s !== session) return;
    if (event.dice) {
      sfx("dice");
      const [x, y] = event.dice, still = document.body.matches(".reduced-motion, .low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches;
      rollTimer = setTimeout(() => {
        // Without motion the move is already over, so the total only gives way to other news.
        if (s === session && (busy || still && !notice)) announce(`<b>${x} + ${y} = ${x + y}</b>${x === y ? "<span>Doubles!</span>" : ""}`, "op-rolled", still ? 2000 : 1300);
      }, still ? 0 : ms);
    } else if (event.deck) showCard(event, ms);
    else {
      // Without motion every step lands at once: one sound stands for the lot.
      const now = performance.now();
      if (event.hop && now - lastHop < 40) return;
      lastHop = now;
      sfx(event.hop ? "hop" : "coins");
    }
  }
  function showCard({ deck, id }, ms) {
    sfx("card");
    // A card can be drawn before a slow machine has got round to showing the total. The total must not replace it.
    clearTimeout(rollTimer);
    announce(`<small>${H.deckNames[deck]}</small><p>${H.decks[deck][id].text}</p>`, "op-card op-card-" + deck.toLowerCase(), ms);
  }
  function announce(html, kind, ms) {
    clearTimeout(noticeTimer);
    notice = { html, kind };
    paintNotice();
    noticeTimer = setTimeout(() => {
      notice = null;
      paintNotice();
    }, ms);
  }
  function paintNotice() {
    if (s !== session) return;
    const scene = $.querySelector(".op-scene"), old = scene?.querySelector(".op-notice");
    old?.remove();
    if (!notice || !scene) return;
    // A redraw keeps the announcement in place without playing its entrance again.
    const box = document.createElement("div");
    box.className = "op-notice " + notice.kind + (notice.drawn ? " op-settled" : "");
    box.setAttribute("role","status");
    box.innerHTML = notice.html;
    notice.drawn = true;
    scene.append(box);
  }

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session) return;
    if (action.type === "roll") action.dice = [rand(6)+1, rand(6)+1];
    const before = g, mover = g.current, from = g.players[mover].pos, auto = automated(), result = H.apply(g,action);
    const page = menu;
    menu = draft = inspected = takeover = null;
    // An offer opens where announcements appear, so the last one gives way.
    if (action.type === "trade") {
      notice = null;
      offerId = action.offerId ?? nextOfferId();
    }
    past = before;
    g = s.match = result.state;
    s.step++;
    const settle = () => {
      busy = false;
      past = null;
      GamesBoardCover.setBusy(false);
      if (s !== session) return;
      const fresh = GamesBoardBeat.fresh(before.log, g.log);
      takeover = landing(action,mover,from,auto,fresh);
      const change = g.players.map((p,i) => p.cash - before.players[i].cash);
      // Money that went straight from one team to another travels across the ledger.
      if (change.some(Boolean)) flash = { change, at:0, rent:fresh.map(line => /^Paid £\d+ rent to T(\d)/.exec(line)).filter(Boolean).map(m => [mover, m[1] - 1]).at(-1) ||
        (change.reduce((a, b) => a + b, 0) === 0 && change.filter(x => x < 0).length === 1 && change.filter(x => x > 0).length === 1 ? [change.findIndex(x => x < 0), change.findIndex(x => x > 0)] : null) };
      // Building or raising money usually takes several steps, so the list stays open between them.
      if (Array.isArray(page) && page.includes(action.type) && !auto && !(before.debt && !g.debt) &&
        H.owned(g,g.current).some(b => H.options(g,b.index).some(type => page.includes(type)))) menu = page;
      react(action, before, fresh, auto);
      tell(action, before, mover, fresh);
      render();
    };
    if (table && result.events.length) {
      busy = true;
      GamesBoardCover.setBusy(true);
      render();
      table.play(result.events,mover,settle);
    } else {
      // Without the moving table the card would only reach the log, so show it here.
      const card = result.events.filter(e => e.deck).at(-1);
      settle();
      if (card && s === session && g.phase !== "over") showCard(card,4500);
    }
  }
  // Sound and a short announcement for what just happened.
  function react(action, before, fresh, auto) {
    const said = pattern => fresh.find(line => pattern.test(line));
    const whole = (state, id) => H.sets.flatMap(([name], set) =>
      H.board.every(b => b.set !== set || state.deeds[b.index].owner === id) ? [name] : []);
    const sets = g.phase === "over" || said(/bankruptcy/) ? [] : g.players.flatMap((_,i) => {
      const had = whole(before, i);
      return whole(g, i).filter(name => !had.includes(name)).map(name => "★ T" + (i + 1) + " completes the " + name + " set");
    });
    const news = sets.length ? sets.join(" · ") : said(/bankruptcy|accepted the trade|declined the trade| won | went unsold/) ||
      auto && (said(/ bought |Mortgaged|Redeemed|Sold|Released/) ||
        brisk() && said(/^Paid|^Sent to|built$/));
    if (sets.length) {
      sfx("set");
      const gained = i => whole(g, i).filter(name => !whole(before, i).includes(name)), owner = g.players.findIndex((_, i) => gained(i).length);
      GamesBoardParty.callout(gained(owner)[0] + " set!", player(owner) + " owns every one", colors[owner], { ms:2200 });
    }
    else if (said(/^(Rest Stop · Won £250|Start · Collected £400)$/)) {
      const rest = H.board[g.players[before.current].pos].kind === "rest";
      GamesBoardParty.callout(rest ? "Rest Stop bonus!" : "Double payday!",
        player(before.current) + (rest ? " wins £250" : " collects £400"), "#ffda4c", {ms:1650,minor:true});
    }
    else if (said(/^Sent to/)) sfx("lock");
    else if (said(/bankruptcy|declined/)) sfx("pay");
    else if (before.auction && fresh.length) sfx("gavel");
    else if (action.type === "bid" && action.amount) sfx("bid");
    else if (action.type === "build") sfx("build");
    else if (["buy","accept","sell","clear","mortgage"].includes(action.type)) sfx("coins");
    else if (said(/^Paid/)) sfx("pay");
    // A set that changed hands in a trade still needs its line. A simple purchase has had its big call.
    if (news && !(sets.length === 1 && action.type === "buy")) announce(named(news), "op-toast", 2600);
  }
  // A roll that ends on a deed, a house built, or a hub bought, takes over the screen.
  function landing(action, mover, from, auto, fresh) {
    if (g.phase === "over" || auto && brisk()) return null;
    if (action.type === "build") return { index:action.index, kind:"grow" };
    const index = g.players[mover].pos;
    if (action.type === "buy" && H.board[index].kind === "station" &&
      g.deeds[index].owner === mover) return { index, kind:"grow" };
    if (action.type !== "roll" || index === from || !H.board[index].price) return null;
    const owner = g.deeds[index].owner;
    const kind = auto ? "ai" : g.phase === "buy" && g.current === mover ? "buy" : owner === mover ? "own" : "rent";
    return { index, kind, fresh };
  }
  // The turn in words: what each move did, and again as the next team takes over. Buying, bidding and offers are left alone.
  let turnLines = [];
  const heard = tidings();
  function tell(action, before, mover, fresh) {
    const news = fresh.filter(line => !/ rolled | dealt /.test(line)).map(line => plain(named(line)));
    turnLines.push(...news);
    // Cards such as a birthday take money from everyone without naming them.
    const gain = i => g.players[i].cash - before.players[i].cash;
    const tradeSeats = ["accept", "decline"].includes(action.type) && before.offer ? [H.proposer(before, before.offer), before.offer.to] : null;
    if (tradeSeats) {
      const [from, to] = tradeSeats, line = player(to) + (action.type === "accept" ? " accepted the trade with " : " declined the trade with ") + player(from);
      heard.add(to, [line]);
      if (from !== to) heard.add(from, [line]);
    } else if (news.length) heard.add(mover, news, i => action.type === "roll" && gain(i) ? player(mover) + "’s card: you " + (gain(i) > 0 ? "collected " : "paid ") + money(Math.abs(gain(i))) + "." : "");
    if (g.phase === "over" || g.auction || g.offer || g.phase === "buy" && g.current === mover) return;
    const done = () => {
      if (takeover && takeover.kind !== "auction") takeover = null;
      render();
    }, who = player(mover) + " · " + money(g.players[mover].cash), color = colors[mover];
    if (g.current !== mover) {
      const lines = turnLines.length ? turnLines.slice(-2) : [player(mover) + " has finished."];
      turnLines = [];
      return GamesBoardBeat.play({ session, size:"short", who, color, icon:pieces[mover], lines, next:player(g.current) + ", roll the dice!", nextColor:colors[g.current], done });
    }
    const paid = Math.max(0, ...fresh.map(line => Number(/^Paid £(\d+) rent/.exec(line)?.[1] || 0)));
    const size = paid >= 500 || fresh.some(line => /bankruptcy/.test(line)) ? "big" : action.type === "roll" || action.type === "accept" ? "turn" : "short";
    GamesBoardBeat.play({ session, size, who, color, icon:pieces[mover], lines:news, done });
  }
  function closeTakeover() {
    takeover = null;
    render();
  }
  // Hubs share one rent table, streets a set and utilities a pair.
  const kin = b => H.board.filter(c => b.kind === "street" ? c.set === b.set : c.kind === b.kind);
  // A deed's full price list, with the rent now in force picked out.
  function deedCard(space) {
    const b = H.rates(g, space);
    const d = g.deeds[b.index], peers = kin(b);
    const line = (label, value, on) => `<div${on ? ' class="op-now"' : ""}><span>${label}</span><b>${value}</b></div>`;
    const held = d.owner < 0 ? 0 : peers.filter(c => g.deeds[c.index].owner === d.owner).length;
    const live = d.owner >= 0 && !d.mortgaged, whole = held === peers.length;
    const rows = b.kind === "station" ?
      H.stationRents.map((rent,i) => line((i + 1) + (i ? " hubs held" : " hub held"),money(rent),live && held === i + 1)) :
      b.kind === "utility" ?
      H.utilityRates.map((rate,i) => line(i ? "Both utilities" : "One utility","dice × " + rate,live && held === i + 1)) :
      b.rents.flatMap((rent,i) => [
        line(["Rent","1 house","2 houses","3 houses","4 houses","Hotel"][i],money(rent),live && d.level === i && (i || !whole)),
        ...(i ? [] : [line("Full set, no houses",money(rent * 2),live && !d.level && whole)])]);
    const owner = d.owner < 0 ? "Available" :
      `<i style="--team:${colors[d.owner]}"></i>` + player(d.owner) + (d.mortgaged ? " · Mortgaged" : "");
    return `<article class="op-deed ${d.mortgaged ? "op-lapsed" : ""}" style="--band:${color(b)}">
      <header><small>${b.kind === "street" ? H.sets[b.set][0] + " set · " + H.sets[b.set][3] : b.kind === "station" ? "Rail hub" : "Utility"}</small><b>${GamesBoardFlags.image(b.country)}${b.name}</b></header>
      ${b.blurb ? `<em>${b.blurb}</em>` : ""}${rows.join("")}
      <footer><span>Price <b>${money(b.price)}</b></span>${b.cost ? `<span>House <b>${money(b.cost)}</b></span>` : ""}<span>Mortgage <b>${money(H.loan(b))}</b></span></footer>
      <p>${owner}</p></article>`;
  }
  // Hills and towers on the horizon behind a city, different for each space but always the same for it.
  function skyline(index) {
    let seed = index * 7919 + 17;
    const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
    const ridge = (base, rise) => {
      let d = "M0 300 V" + base;
      for (let x = 0; x < 1600; x += 160)
        d += ` Q${x + 80} ${(base - rise * (.3 + rnd())) | 0} ${x + 160} ${(base - rise * .25 * rnd()) | 0}`;
      return d + " V300 Z";
    };
    let towers = "", panes = "";
    for (let x = 0; x < 1600; x += 26 + rnd() * 26) {
      const h = 24 + rnd() * rnd() * 130, w = 18 + rnd() * 26;
      towers += `M${x | 0} 300 V${(252 - h) | 0} h${w | 0} V300 Z `;
      for (let y = 258 - h; y < 262; y += 7) for (let wx = 4; wx < w - 4; wx += 6) if (rnd() < .42) panes += `M${(x + wx) | 0} ${y | 0}h3v3h-3z`;
    }
    return `<svg class="op-take-land" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true">
      <path class="op-far" d="${ridge(170,120)}"/><path class="op-mid" d="${towers}"/><path class="op-panes" d="${panes}"/><path class="op-near" d="${ridge(268,46)}"/></svg>`;
  }
  // The auction room. Bids arrive from every phone at any moment. Each one restarts a short clock,
  // and when it runs out the hammer falls. The clock is screen-only: a resumed match starts it afresh.
  const OPENING = 14000, RAISE = 7500, STEPS = [10,50,100];
  let sale = null, saleTimer;
  function stopSale() {
    clearInterval(saleTimer);
    sale?.thinking.forEach(clearTimeout);
    sale = null;
  }
  function syncSaleBots() {
    const a = g.auction;
    if (!a || !sale) return;
    const mine = sale, current = new Set(botSeats());
    for (const [id, handle] of mine.thinking) {
      if (!current.has(id) || g.players[id].out || id === a.leader || a.passed.includes(id)) {
        clearTimeout(handle);
        mine.thinking.delete(id);
      }
    }
    for (const id of current) {
      if (mine.thinking.has(id) || g.players[id].out || id === a.leader || a.passed.includes(id)) continue;
      mine.thinking.set(id, setTimeout(() => {
        mine.thinking.delete(id);
        if (s === session && sale === mine && playsAsBot(id)) act(H.ai(g,prefs.skill,id));
      }, (brisk() && isBot(id) ? 300 : 1100) + Math.random() * (brisk() && isBot(id) ? 500 : 2600)));
    }
  }
  function runSale() {
    const a = g.auction;
    if (!a || stranded()) return stopSale();
    const lot = a.lots[0], same = sale?.lot === lot;
    if (same && sale.bid === a.bid) {
      syncSaleBots();
      return;
    }
    const calls = same ? sale.calls : [];
    if (a.bid) calls.unshift({ seat:a.leader, amount:a.bid });
    stopSale();
    const total = a.bid ? RAISE : OPENING, mine = sale = { lot, bid:a.bid, calls, total, ends:performance.now() + total, call:0, thinking:new Map() };
    // Each computer makes up its own mind, in its own time.
    syncSaleBots();
    let last = performance.now();
    saleTimer = setInterval(() => {
      if (s !== session) return stopSale();
      const now = performance.now();
      // Nobody loses a lot while the join code or the settings are open. Nor does time pass while a slow
      // TV is frozen and cannot take a bid: only a quarter of a second counts for any one gap.
      const gap = now - last, frozen = document.querySelector("dialog[open]") ? gap : Math.max(0, gap - 250);
      mine.ends += frozen;
      last = now;
      // The phones run their own countdown, so send them the time again after a long freeze.
      if (gap > 1000) broadcast();
      const left = mine.ends - now, call = !g.auction?.bid && left > 4000 ? 0 : left < 2000 ? 2 : left < 4200 ? 1 : 0;
      if (left <= 0) return act({type:"hammer"});
      if (call > mine.call) sfx("knock");
      mine.call = call;
      paintClock();
    }, 80);
  }
  function paintClock() {
    const clock = $.querySelector(".op-clock");
    if (!clock || !sale) return;
    clock.style.setProperty("--left", Math.max(0, (sale.ends - performance.now()) / sale.total));
    clock.dataset.call = sale.call;
    clock.querySelector("b").textContent = g.auction.bid ? ["Taking bids","Going once…","Going twice…"][sale.call] :
      ["Who will open the bidding?","Any bids at all?","Last chance…"][sale.call];
  }
  function saleRoom() {
    const a = g.auction, b = H.board[a.lots[0]];
    const calls = (sale?.calls || []).slice(1,4).map(c => `<li style="--team:${colors[c.seat]}">${player(c.seat)} <b>${money(c.amount)}</b></li>`).join("");
    const paddles = g.players.map((p,i) => {
      if (p.out) return "";
      const leads = i === a.leader, passed = a.passed.includes(i);
      const word = leads ? "Leading" : passed ? "Out" : playsAsBot(i) ? "Thinking…" : phoneNames[i] ? "Bidding by phone" : "";
      // A team without a phone bids with the buttons on this screen.
      const buttons = playsAsBot(i) || phoneNames[i] || leads ? "" : `<div>` + STEPS.map(n =>
        command(money(a.bid + n),"bid",{seat:i,auction:a.id ?? 0,lot:a.lots[0],amount:a.bid + n},false,p.cash < a.bid + n)).join("") +
        (passed ? "" : command("Out","bid",{seat:i,auction:a.id ?? 0,lot:a.lots[0],amount:0})) + `</div>`;
      return `<section class="op-paddle ${leads ? "op-leads" : passed ? "op-passed" : ""}" style="--team:${colors[i]}">
        <b>${pieces[i]} ${player(i)}</b><span>${money(p.cash)}</span><em>${word}</em>${buttons}</section>`;
    }).join("");
    return `<div class="op-lot">
        <div class="op-price" style="--team:${a.bid ? colors[a.leader] : "#ffe2a3"}"><small>${a.bid ? "Highest bid" : "List price " + money(b.price)}</small>
          <strong>${a.bid ? money(a.bid) : "No bids"}</strong><span>${a.bid ? pieces[a.leader] + " " + player(a.leader) : ""}</span></div>
        <div class="op-clock"><i></i><b></b></div>
        <ol class="op-calls">${calls}</ol>${deedCard(b)}
        ${a.lots.length > 1 ? `<small>${a.lots.length - 1} more to follow</small>` : ""}</div>
      <div class="op-paddles" data-tv>${paddles}</div>`;
  }

  // What each phone shows. It is its own screen, not a copy of the TV: this team's cash, deeds and chances.
  const plain = html => String(html).replace(/<br>/g,"\n").replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").trim();
  let panel = ["","",""];
  function deedFacts(b, id, state = g) {
    const d = state.deeds[b.index], peers = kin(b);
    return { index:b.index, free:H.tradable(state,d.owner).includes(b), name:b.name, country:b.country || "", color:color(b), group:b.kind === "street" ? H.sets[b.set][0] + " set" : b.kind === "station" ? "Rail hub" : "Utility",
      blurb:b.blurb, price:b.price, level:d.level, mortgaged:d.mortgaged, rent:b.kind === "utility" ? 0 : H.rent(state,b.index), loan:H.loan(b), cost:H.rates(state,b).cost || 0,
      held:peers.filter(c => c.index !== b.index && state.deeds[c.index].owner === id).length, total:peers.length,
      table:b.kind === "station" ? H.stationRents.map((r,i) => [(i + 1) + (i ? " hubs" : " hub"),money(r)]) :
        b.kind === "utility" ? H.utilityRates.map((r,i) => [i ? "Both utilities" : "One utility","dice × " + r]) :
        H.rates(state,b).rents.map((r,i) => [["Rent","1 house","2 houses","3 houses","4 houses","Hotel"][i],money(r)]) };
  }
  // Offers sent from phones. Each waits here until the table is free: no dice rolling, no lot open.
  // A reply can arrive for the first time after the deal has changed. Keep the same
  // number from queue to table, and start a fresh sequence on a new or restored TV.
  let serial = crypto.getRandomValues(new Uint32Array(1))[0];
  const nextOfferId = () => ++serial % 100000000;
  let offerId = nextOfferId();
  const asks = {}, lapsed = {}, warnedLegacy = new Set();
  function nextAsk() {
    if (busy || GamesBoardBeat.holding(s) || g.offer || draft || g.phase === "over" || !H.funding(g) || takeover && takeover.kind !== "buy") return false;
    for (const seat of Object.keys(asks)) {
      const offer = asks[seat];
      delete asks[seat];
      if (H.legalOffer(g,offer) && H.mayOffer(g,offer.from)) {
        act({type:"trade",...offer});
        return true;
      }
      lapsed[seat] = s.step;
    }
    return false;
  }
  companion = {
    session,
    together:() => !!g.auction && !busy,
    open(i) {
      if (!g.players[i] || g.players[i].out || playsAsBot(i) || g.phase === "over") return [];
      const free = !busy && !GamesBoardBeat.holding(s), o = free && g.offer, kinds = free && g.auction && i !== g.auction.leader ? ["bid","pass"] : [];
      const own = o && H.proposer(g,o) === i;
      if (o && o.to === i) kinds.push("accept","decline");
      if (own || asks[i]) kinds.push("withdraw");
      else if (H.mayOffer(g,i)) kinds.push("trade");
      return kinds;
    },
    act(i, kind, value) {
      if (!this.open(i).includes(kind)) return;
      if (kind === "trade") {
        // [to, cash paid, cash asked, deeds given..., 40, deeds wanted...]
        if (!Array.isArray(value)) return;
        const [to, pays, asked, ...deeds] = value, split = deeds.indexOf(40);
        if (split < 0) return;
        asks[i] = { offerId:nextOfferId(), from:i, to, cash:pays - asked, gives:deeds.slice(0,split), takes:deeds.slice(split + 1) };
        if (!nextAsk()) broadcast();
        return;
      }
      if (["accept","decline","withdraw"].includes(kind)) {
        const queued = kind === "withdraw" && asks[i];
        if (value !== (queued ? queued.offerId : offerId)) {
          if (value == null && !warnedLegacy.has("trade:" + i)) {
            warnedLegacy.add("trade:" + i);
            announce(safeText(player(i)) + "’s phone page is out of date. Ask them to reload it before answering a trade.", "op-toast", 4500);
          }
          return broadcast();
        }
      }
      if (kind === "withdraw" && asks[i]) {
        delete asks[i];
        return broadcast();
      }
      if (kind === "bid" || kind === "pass") {
        // Older phone pages omit the auction and lot identifier. Refuse safely and tell the host once.
        if (!Array.isArray(value) || value.length !== (kind === "bid" ? 3 : 2)) {
          const key = (g.auction.id ?? 0) + ":" + i;
          if (!warnedLegacy.has(key)) {
            warnedLegacy.add(key);
            announce(player(i) + "’s phone page is out of date. Ask them to reload it before bidding or passing.", "op-toast", 4500);
          }
          broadcast();
          return;
        }
        const [auctionId, lot, amount] = value;
        if (auctionId !== (g.auction.id ?? 0) || lot !== g.auction.lots[0]) {
          broadcast();
          return;
        }
        try {
          act({type:"bid",seat:i,auction:auctionId,lot,amount:kind === "pass" ? 0 : amount > 0 ? amount : -1});
        } catch (error) {
          // Someone else's bid landed first. The phone already has the new price.
          if (!(error instanceof RangeError)) throw error;
        }
        return;
      }
      try {
        act({type:kind});
      } catch (error) {
        // Someone else's bid landed first. The phone already has the new price.
        if (!(error instanceof RangeError)) throw error;
      }
    },
    view(i) {
      const view = busy ? past : g, p = view.players[i], a = !busy && g.auction, active = H.actor(view);
      const buying = !busy && g.phase === "buy" && i === g.current, o = !busy && g.offer, from = o && H.proposer(g,o);
      const side = list => list.map(n => deedFacts(H.board[n],i,view));
      return { kind:"oligopoly", cash:p.cash, worth:H.worth(view,i), out:p.out, place:H.board[p.pos].name, locked:p.cell > 0, keys:p.cards.length,
        color:colors[i], piece:pieces[i], active:player(active), mine:active === i && !a, title:plain(panel[0]), prompt:plain(panel[1]),
        deeds:H.owned(view,i).map(b => deedFacts(b,i,view)), rivals:view.players.flatMap((r,j) => j === i ? [] :
          [{ seat:j, name:player(j), piece:pieces[j], color:colors[j], cash:r.cash, out:r.out, deeds:H.owned(view,j).map(b => deedFacts(b,i,view)) }]),
        asking:!!asks[i], queuedId:asks[i]?.offerId, lapsed:lapsed[i] === s.step, trades:H.mayOffer(view,i),
        offer:o && (o.to === i || from === i) ? { id:offerId, mine:from === i, other:player(from === i ? o.to : from),
          get:side(from === i ? o.takes : o.gives), give:side(from === i ? o.gives : o.takes),
          cash:from === i ? -o.cash : o.cash, fee:H.transferFee(view,from === i ? o.takes : o.gives),
          sets:completed(i,o) } : null,
        buying:buying ? deedFacts(H.board[p.pos],i,view) : null, news:heard.of(i),
        sale:a ? { id:a.id ?? 0, lot:a.lots[0], deed:deedFacts(H.board[a.lots[0]],i,view), bid:a.bid, steps:STEPS, leading:a.leader === i, passed:a.passed.includes(i),
          leader:a.bid ? player(a.leader) : "", color:a.bid ? colors[a.leader] : "", left:sale ? Math.round(sale.ends - performance.now()) : 0, total:sale?.total || 1 } : null };
    },
  };
  function takeoverView() {
    const {index,kind} = takeover, b = H.board[index], d = g.deeds[index], peers = kin(b), total = peers.length;
    const held = d.owner >= 0 ? peers.filter(c => g.deeds[c.index].owner === d.owner).length : 0;
    const group = b.kind === "street" ? H.sets[b.set][0] + " set" : b.kind === "station" ? "Hub" : "Utility";
    const status = kind === "auction" ? "Auction" : d.owner < 0 ? "Available" : held + " of " + total + " owned by " + player(d.owner);
    let prompt = "", controls = btn("Continue",closeTakeover,"primary");
    if (kind === "rent" || kind === "ai") {
      const paid = takeover.fresh.find(entry => /^Paid .*rent/i.test(entry));
      const owed = g.debt && g.debt.creditor === d.owner ? g.debt : null;
      prompt = d.mortgaged ? "Mortgaged · No rent due" :
        owed ? "Owes " + money(owed.amount) + " rent to " + player(owed.creditor) : paid ? named(paid) :
        d.owner < 0 ? player() + " may buy it for " + money(b.price) : d.owner === turn ? "Home ground · No rent to pay" : "";
    } else if (kind === "grow") {
      prompt = b.kind === "station" ? "Rent is now " + money(H.rent(g,index)) + " at each of " + player(d.owner) + "’s hubs" :
        (d.level === 5 ? "Hotel open" : "House " + d.level + " built") + " · Rent is now " + money(H.rent(g,index));
    } else if (kind === "own") prompt = "Home ground · No rent to pay";
    else if (kind === "buy") {
      const cash = current().cash, mine = peers.filter(c => g.deeds[c.index].owner === g.current).length;
      prompt = cash < b.price ? "You have " + money(cash) + ", " + money(b.price - cash) + " short" :
        mine === total - 1 && b.kind === "street" ? "<b>This completes your " + H.sets[b.set][0] + " set</b>" + moneyAfter(cash, b.price) :
        moneyAfter(cash, b.price) + (mine ? " · You hold " + mine + " of " + total : "");
      // "Back to board" lets a short team mortgage or trade first; the normal panel then offers Buy and Auction.
      controls = command("Buy " + money(b.price),"buy",{},true,cash < b.price) + command("Auction","auction") +
        btn("Back to board",closeTakeover);
    }
    return `<section class="op-takeover op-take-${kind} ${takeover.shown ? "op-settled" : ""}" style="--band:${color(b)}">
      ${skyline(index)}
      <div class="op-take-stage"></div>
      <div class="op-take-title"><small>${group} · ${status}</small>
        <h2>${GamesBoardFlags.image(b.country)}${b.name.toUpperCase()}</h2></div>
      ${kind === "auction" ? saleRoom() + "</section>" : `
      <div class="op-take-deal">${deedCard(b)}<div class="op-take-word">${prompt}</div><div class="op-controls">${controls}</div></div>
    </section>`}`;
  }
  function navigate(page) {
    menu = page;
    render();
  }
  function command(label, type, data = {}, primary = false, disabled = false) {
    return btn(label, () => act({type,...data}), primary ? "primary" : "", disabled);
  }
  // What the purse would hold before and after paying.
  const moneyAfter = (cash, price) => '<span class="op-after"><small>Your cash</small> ' + money(cash) + " → <b>" + money(cash - price) + "</b></span>";
  const choice = (label, page) => btn(label,() => navigate(page));
  const back = () => choice("Back",null);

  function describe(b) {
    const d = g.deeds[b.index];
    if (!b.price) return ({start:g.doubleStart ? "£400 on Start · £200 passing" : "Collect " + money(H.salary) + " each lap",cell:"Visiting is free",
      arrest:"Report directly to " + H.board[10].name,rest:g.bonus ? "Win £250" : "No payment due",tax:"Pay £" + b.tax,
      event:"Draw a " + b.name + " card"})[b.kind];
    const status = d.owner < 0 ? "Available" : player(d.owner) + (d.mortgaged ? " · Mortgaged" :
      d.level === 5 ? " · Hotel" : d.level ? " · " + d.level + (d.level === 1 ? " house" : " houses") : "");
    const rate = d.mortgaged ? "No rent · Redeem " + money(H.redemption(b)) : b.kind === "utility" ? "Rent · dice × " + H.utilityRates.join(" or × ") :
      b.kind === "station" ? "Rent · " + H.stationRents.map(money).join(" / ") :
      "Rent " + money(d.owner >= 0 ? H.rent(g,b.index) : H.rates(g,b).rents[0]) + " · Build " + money(H.rates(g,b).cost);
    return status + " · " + money(b.price) + "<br>" + rate;
  }
  function inspect(index) {
    if (s !== session) return;
    inspected = inspected === index ? null : index;
    paintInspect();
  }
  function paintInspect() {
    const info = $.querySelector(".op-inspect"), scene = $.querySelector(".op-scene");
    scene?.querySelector(".op-peek")?.remove();
    if (!info) return;
    const b = H.board[inspected];
    info.innerHTML = b ? `<b>${GamesBoardFlags.image(b.country)}${b.name}</b><span>${b.price ? "Select it again to put the deed away" : describe(b)}</span>` :
      `<b>${busy ? "Rolling…" : "On the table"}</b><span>${table && !GamesBoardQuality.tv() ? "Drag to turn · Scroll to zoom<br>" : ""}Select a space to see its deed</span>`;
    if (!b?.price) return;
    const peek = document.createElement("div");
    peek.className = "op-peek";
    peek.innerHTML = deedCard(b);
    scene.append(peek);
  }
  // A few banknotes fly from the team that paid to the team that was paid.
  function sendNotes(from, to) {
    const cards = $.querySelectorAll(".op-player"), a = cards[from]?.getBoundingClientRect(), b = cards[to]?.getBoundingClientRect();
    if (!a?.width || !b?.width || from === to || document.body.matches(".reduced-motion,.low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sfx("notes");
    for (let k = 0; k < 5; k++) {
      const note = document.createElement("div");
      note.className = "op-note";
      note.setAttribute("aria-hidden", "true");
      note.textContent = "£";
      note.style.left = a.right - a.width * .3 + "px";
      note.style.top = a.top + a.height * .3 + "px";
      document.body.append(note);
      const fall = b.top - a.top, bow = a.width * (.28 + k * .05);
      note.animate([{ transform:"scale(.4)", opacity:0 }, { transform:`translate(${bow}px,${fall * .5}px) rotate(${k * 40 - 80}deg)`, opacity:1, offset:.5 },
        { transform:`translate(0,${fall}px) rotate(${k * 9 - 18}deg) scale(.7)`, opacity:0 }], { duration:850, delay:k * 90, easing:"ease-in-out", fill:"both" }).onfinish = () => note.remove();
    }
  }
  // Every set as a small stack, one bar per deed: colour for a deed held, dark for one still to get.
  const stacks = [...H.sets.map((_,i) => b => b.set === i), b => b.kind === "station", b => b.kind === "utility"]
    .map(pick => H.board.filter(pick));
  function ledger(view, p, i) {
    const lots = H.owned(view,i), now = performance.now();
    const moved = flash?.at && now - flash.at < 2600 && !busy ? flash.change[i] : 0;
    const sets = stacks.map(list => {
      const mine = list.map(b => view.deeds[b.index]).map(d => d.owner === i ? (d.mortgaged ? "op-owed" : "op-held") : "");
      return `<span class="${mine.every(Boolean) ? "op-full" : ""}" style="--band:${color(list[0])}">${mine.map(c => `<i class="${c}"></i>`).join("")}</span>`;
    }).join("");
    return `<div class="op-player ${i === H.actor(view) ? "op-active" : ""} ${p.out ? "op-out" : ""}" style="--team:${colors[i]}">
      <div><b>${pieces[i]} ${player(i)}</b><strong>${p.out ? "Bankrupt" : money(p.cash)}</strong></div>
      ${moved ? `<em class="${moved > 0 ? "op-up" : "op-down"}" style="animation-delay:${Math.round(flash.at - now)}ms">${moved > 0 ? "+" : "−"}${money(Math.abs(moved))}</em>` : ""}
      ${p.out ? "" : `<span>${lots.length} deed${lots.length === 1 ? "" : "s"} · ${money(H.worth(view,i))} worth${p.cell ? " · Locked up" : ""}${p.cards.length ? " · 🔑" : ""}</span>
        <div class="op-sets" aria-hidden="true">${sets}</div>`}</div>`;
  }

  // The trade table: each side's deeds in its own column, the cash between them and what the deal would do.
  function completed(id, offer) {
    const o = H.terms(offer), after = i => o.gives.includes(i) ? o.to : o.takes.includes(i) ? H.proposer(g,o) : g.deeds[i].owner;
    return H.sets.flatMap(([name], set) => {
      const list = H.board.filter(b => b.set === set);
      return list.every(b => after(b.index) === id) && !list.every(b => g.deeds[b.index].owner === id) ? [name] : [];
    });
  }
  // The side panel's wording is also what phones show, so it spells out the whole deal.
  function terms(offer) {
    const o = H.terms(offer);
    const side = (deeds,cash) => [...deeds.map(i => H.board[i].name), cash > 0 && money(cash)].filter(Boolean).join(" + ") || "nothing";
    return player(H.proposer(g,o)) + " gives " + side(o.gives,o.cash) + "<br>" +
      player(o.to) + " gives " + side(o.takes,-o.cash);
  }
  function tradeSheet() {
    const offer = g.offer || draft, o = H.terms(offer), editing = !g.offer, from = H.proposer(g,o), seats = [from,o.to];
    const chosen = [o.gives,o.takes], pays = [Math.max(0,o.cash),Math.max(0,-o.cash)];
    const chip = (b, on, key) => {
      const label = `<i style="--band:${color(b)}"></i>${on && editing ? "✓ " : ""}${b.name}${g.deeds[b.index].mortgaged ? " · Mortgaged" : ""}`;
      return editing ? btn(label, () => {
        draft[key] = on ? draft[key].filter(i => i !== b.index) : [...draft[key], b.index];
        render();
      }, "op-chip" + (on ? " op-picked" : "")) : `<div class="op-chip op-picked">${label} · ${money(b.price)}</div>`;
    };
    const column = side => {
      const id = seats[side], key = side ? "takes" : "gives";
      const deeds = editing ? H.tradable(g,id) : chosen[side].map(i => H.board[i]);
      const fee = H.transferFee(g,chosen[1 - side]);
      const sets = completed(id,offer).map(name => `<p class="op-gain">★ Completes the ${name} set</p>`).join("");
      return `<section style="--team:${colors[id]}"><h3>${pieces[id]} ${player(id)} gives</h3>
        <div class="op-chips">${deeds.map(b => chip(b,chosen[side].includes(b.index),key)).join("") ||
          "<small>" + (editing ? "No deeds free to trade" : "No deeds") + "</small>"}</div>
        ${pays[side] ? `<p class="op-pays">+ ${money(pays[side])} cash</p>` : ""}${fee ? `<p class="op-fee">Also pays the bank ${money(fee)} for the mortgage taken on</p>` : ""}${sets}</section>`;
    };
    let controls;
    if (editing) {
      const shifts = [-100,-10,10,100].map(amount => btn((amount > 0 ? "+" : "−") + money(Math.abs(amount)), () => {
        draft.cash += amount;
        render();
      }, "", draft.cash + amount > current().cash || draft.cash + amount < -g.players[draft.to].cash)).join("");
      controls = `<div class="op-cash"><span>${draft.cash ? player(draft.cash > 0 ? g.current : draft.to) + " pays " + money(Math.abs(draft.cash)) : "No cash either way"}</span>${shifts}</div>
        <div class="op-controls">${command("Send offer","trade",draft,true,!H.legalOffer(g,draft))}${btn("Back",() => { draft = menu = null; render(); })}</div>`;
    } else controls = automated() ? `<div class="op-controls"><em>${player(o.to)} is thinking it over…</em></div>` :
      `<div class="op-controls">${command("Accept","accept",{},true)}${command("Decline","decline")}</div>`;
    return `<section class="op-sheet"><h2>${editing ? "Make an offer" : player(from) + " offers " + player(o.to) + " a deal"}</h2>
      <div class="op-sides">${column(0)}${column(1)}</div>${controls}</section>`;
  }
  function openTrade() {
    const others = g.players.flatMap((p,i) => i === g.current || p.out ? [] : [i]);
    menu = "trade";
    draft = others.length === 1 ? { to:others[0], gives:[], takes:[], cash:0 } : null;
    render();
  }

  // Every person is out and nobody has yet chosen to watch the computers finish.
  const stranded = () => bots.length > 0 && people.every(i => g.players[i].out) && !watching;
  function panelContent() {
    const p = current(), b = H.board[target()];
    const assets = H.owned(g,g.current);
    const moves = assets.flatMap(site => H.options(g,site.index).map(type => ({site,type})));
    const labels = {build:"Build",redeem:"Redeem",mortgage:"Mortgage",sell:"Sell",clear:"Sell set buildings"};
    if (busy) return [player(past.current),"On the move…"," "];
    if (stranded()) return [people.length > 1 ? "Everyone is out" : "You are out","The computers can settle the rest between them.",
      btn("See who wins",settleUp,"primary") + btn("Keep watching",() => { watching = true; render(); })];
    if (takeover) return [H.board[takeover.index].name,takeover.kind !== "auction" ? describe(H.board[takeover.index]) :
      "Auction · " + (g.auction.bid ? player(g.auction.leader) + " leads at " + money(g.auction.bid) : "All teams may bid")," "];
    if (g.offer || draft) return ["Trade",terms(g.offer || draft)," "];
    if (automated()) return [isCovered(turn) ? "Computer covering " + player(turn) : player(turn),"Choosing a move…"," "];
    if (menu === "trade") return ["Trade","Who with?", g.players.map((p,to) =>
      to === g.current || p.out ? "" : btn(pieces[to] + " " + player(to) + " · " + money(p.cash), () => {
        draft = { to, gives:[], takes:[], cash:0 };
        render();
      })).join("") + back()];
    if (menu === "route") {
      const stops = Array.from({length:11}, (_,i) => {
        const roll = i + 2, site = H.board[(p.pos + roll) % H.board.length];
        const deed = g.deeds[site.index];
        const cost = site.kind === "rest" && g.bonus ? "Win £250" :
          site.kind === "start" ? money(g.doubleStart ? 400 : 200) : site.kind === "tax" ? "Tax " + money(site.tax) : !site.price ? "" :
          deed.owner < 0 ? "Buy " + money(site.price) : deed.mortgaged ? "Mortgaged" :
          deed.owner === g.current ? "Yours" : "Rent " + money(H.rent(g,site.index,roll));
        // The number of ordered dice pairs for each total, out of 36.
        const ways = 6 - Math.abs(7 - roll);
        return btn(`<b style="--band:${color(site)}">${roll}</b><span>${site.name}<small>${cost}</small></span><small class="op-odds" style="--ways:${ways}">${ways}/36</small>`,
          () => inspect(site.index), "op-stop");
      });
      return ["Up ahead","Dice totals and odds. Select a stop to inspect it.",
        '<div class="op-list">' + stops.join("") + '</div>' + back()];
    }
    if (menu === "deeds") return ["Your deeds","Select one to see its card",`<div class="op-list">${assets.map(site =>
      btn(`<i style="--band:${color(site)}"></i>` + site.name + (g.deeds[site.index].mortgaged ? " · Mortgaged" :
        site.kind === "utility" ? "" : " · " + money(H.rent(g,site.index)) + " rent"),
        () => inspect(site.index), "op-chip")).join("")}</div>` + back()];
    if (menu) {
      const list = moves.filter(m => menu.includes(m.type));
      const buttons = list.map(({site,type}) => {
        const level = g.deeds[site.index].level;
        const { cost:house } = H.rates(g,site), cost = {build:house, sell:house/2, mortgage:H.loan(site), redeem:H.redemption(site)}[type];
        const label = type === "build" ? (level === 4 ? "Hotel" : "House " + (level+1)) : labels[type];
        return command(site.name + " · " + label + (cost ? " " + money(cost) : ""), type, {index:site.index});
      });
      const hint = menu.includes("mortgage") ? "Mortgaged deeds earn no rent. Redeem for the loan plus 10%." :
        "Build and sell evenly across each colour set.";
      const title = menu.includes("mortgage") ? "Mortgage" : menu.includes("build") ? "Build" : "Sell buildings";
      return [title,hint,`<div class="op-list">${buttons.join("")}</div>` + back()];
    }
    let title = b.name, prompt = describe(b), controls = "";
    if (g.debt) {
      const {amount,creditor} = g.debt;
      title = "Payment due";
      prompt = "Owe " + money(amount) + " to " + (creditor < 0 ? "the bank" : player(creditor)) +
        ". Raise " + money(amount - p.cash) + " more.";
      if (!moves.length) controls = command("Declare bankruptcy","bankrupt");
    } else if (g.phase === "roll") {
      title = p.cell ? "Locked up" : g.doubles ? "Roll again" : "Your roll";
      prompt = p.cell ? "Attempt " + p.cell + " of 3. Roll doubles or pay to leave." :
        (g.doubles ? "Doubles! " : "") + "Standing on " + b.name;
      controls = command(p.cell ? "Try doubles" : "Roll dice","roll",{},true);
      if (p.cell) controls += command("Pay " + money(H.fee),"pay",{},false,p.cash < H.fee) +
        (p.cards.length ? command("Use release card","card") : "");
    } else if (g.phase === "buy") {
      if (p.cash >= b.price) prompt = moneyAfter(p.cash, b.price);
      controls = command("Buy " + money(b.price),"buy",{},true,p.cash < b.price) + command("Auction","auction");
    } else {
      if (p.cell) {
        const left = 4 - p.cell;
        prompt = "In " + b.name + " · " + left + (left === 1 ? " attempt left" : " attempts left");
      }
      controls = command(g.doubles ? "Next roll" : "End turn","end",{},true);
    }
    let links = g.phase === "roll" && !g.debt && !p.cell && g.doubles < 2 ? choice("Up ahead","route") : "";
    for (const [name,types] of [["Build",["build"]],["Sell",["sell","clear"]],["Mortgage",["mortgage","redeem"]]]) {
      if (moves.some(m => types.includes(m.type))) links += choice(name,types);
    }
    if (g.players.some((_,i) => H.tradable(g,i).length)) links += btn("Trade",openTrade);
    if (assets.length) links += choice("My deeds", "deeds");
    if (links) controls += `<div class="op-grid">${links}</div>`;
    return [title,prompt,controls];
  }
  // Play the computers' remaining turns at once when the only human is out.
  function settleUp() {
    for (let i = 0; i < 20000 && g.phase !== "over"; i++) {
      const action = H.ai(g,prefs.skill);
      if (action.type === "roll") action.dice = [rand(6)+1, rand(6)+1];
      g = H.apply(g,action).state;
      s.step++;
    }
    s.match = g;
    takeover = null;
    watching = true;
    render();
  }

  // The result screen: final placings, how net worth moved round by round, and the best earner.
  function result() {
    score = H.finalScores(g);
    // Bankrupt teams place by how long they lasted.
    const lasted = i => (g.history || []).filter(row => row[i] > 0).length;
    const order = g.players.map((_,i) => i).sort((a,b) => score[b] - score[a] || lasted(b) - lasted(a));
    const places = order.map((i,at) => `<li style="--team:${colors[i]}"><i>${at + 1}</i><b>${pieces[i]} ${player(i)}</b>
      <span>${g.players[i].out ? "Bankrupt" : H.owned(g,i).length + " deeds"}</span><strong>${score[i] < 0 ? "" : money(score[i])}</strong></li>`).join("");
    const best = Object.entries(g.earned || {}).sort((a,b) => b[1] - a[1])[0];
    const played = g.history?.length || 0;
    const rounds = [g.players.map((_,i) => H.opening(g,i)), ...(g.history || [])];
    // A knock-out ends mid-round, so add where everyone finished.
    if (!g.limit || g.round <= g.limit) rounds.push(g.players.map((p,i) => p.out ? 0 : H.worth(g,i)));
    const confetti = Array.from({length:36}, (_, i) => `<i style="--x:${i * 37 % 100}%;--late:${i * 53 % 17 / 10}s;--spin:${i % 2 ? 1 : -1};background:${i % 3 ? colors[order[0]] : "#ffe2a3"}"></i>`).join("");
    finish(`<div class="op-confetti" aria-hidden="true">${confetti}</div><div class="op-result"><ol>${places}</ol>${worthChart(rounds)}</div>` +
      `<p class="op-fact">${played} full round${played === 1 ? "" : "s"}${best ? " · Best earner: " + H.board[best[0]].name + ", " + money(best[1]) + " in rent" : ""}</p>`, true);
    chartHover(rounds);
  }
  const plot = { w:640, h:270, left:58, right:104, top:14, bottom:30 };
  const plotX = (i, n) => plot.left + i / Math.max(1, n - 1) * (plot.w - plot.left - plot.right);
  function worthChart(rounds) {
    const top = Math.max(1500, ...rounds.flat()), step = [500,1000,2000,2500,5000,10000,20000].find(n => top / n <= 4) || 50000;
    const ceiling = Math.ceil(top / step) * step, y = v => plot.h - plot.bottom - v / ceiling * (plot.h - plot.top - plot.bottom);
    let marks = "";
    for (let v = 0; v <= ceiling; v += step) marks += `<path class="op-rule" d="M${plot.left} ${y(v)}H${plot.w - plot.right}"/>` +
      `<text x="${plot.left - 8}" y="${y(v) + 4}" text-anchor="end">${v >= 1000 ? "£" + v / 1000 + "k" : "£" + v}</text>`;
    // End labels are nudged apart so close finishes stay readable.
    const last = rounds.at(-1), labels = last.map((v,i) => ({ i, y:y(v) })).sort((a,b) => a.y - b.y);
    labels.forEach((l,k) => { if (k) l.y = Math.max(l.y, labels[k - 1].y + 17); });
    let floor = plot.h - plot.bottom;
    for (const l of [...labels].reverse()) {
      l.y = Math.min(l.y, floor);
      floor = l.y - 17;
    }
    const lines = last.map((_,i) => `<path style="stroke:${colors[i]}" d="M${rounds.map((r,k) =>
      plotX(k,rounds.length).toFixed(1) + " " + y(r[i]).toFixed(1)).join("L")}"/>`).join("");
    const ends = labels.map(l => `<circle cx="${plot.w - plot.right}" cy="${y(last[l.i])}" r="4" fill="${colors[l.i]}"/>` +
      `<text class="op-end" x="${plot.w - plot.right + 10}" y="${l.y + 4}">${pieces[l.i]} ${player(l.i)}</text>`).join("");
    return `<figure><figcaption>Net worth by round</figcaption><svg viewBox="0 0 ${plot.w} ${plot.h}" role="img" aria-label="Net worth of each team by round">
      ${marks}<text x="${plot.left}" y="${plot.h - 8}">Start</text><text x="${plot.w - plot.right}" y="${plot.h - 8}" text-anchor="end">Finish</text>
      <g class="op-lines">${lines}</g><path class="op-cross"/>${ends}</svg><div class="op-tip" hidden></div></figure>`;
  }
  function chartHover(rounds) {
    const svg = $.querySelector(".op-result svg"), tip = $.querySelector(".op-tip"), n = rounds.length;
    svg.onpointermove = e => {
      const box = svg.getBoundingClientRect(), x = (e.clientX - box.left) / box.width * plot.w;
      const i = Math.max(0, Math.min(n - 1, Math.round((x - plot.left) / (plot.w - plot.left - plot.right) * (n - 1))));
      svg.querySelector(".op-cross").setAttribute("d", `M${plotX(i,n)} ${plot.top}V${plot.h - plot.bottom}`);
      tip.hidden = false;
      tip.style.left = Math.min(62, plotX(i,n) / plot.w * 100 + 2) + "%";
      tip.innerHTML = `<b>${i === n - 1 ? "Finish" : i ? "Round " + i : "Start"}</b>` +
        rounds[i].map((v,t) => `<span><i style="--team:${colors[t]}"></i>${player(t)} <b>${money(v)}</b></span>`).join("");
    };
    svg.onpointerleave = () => {
      tip.hidden = true;
      svg.querySelector(".op-cross").removeAttribute("d");
    };
  }

  function render() {
    clearTimeout(timeout);
    actions = [];
    const view = busy ? past : g, spot = busy ? past.players[past.current].pos : target();
    turn = H.actor(view);
    score = view.players.map(p => p.cash);
    if (!busy && g.phase === "over") return result();
    if (nextAsk()) return;
    // An auction takes the screen too. It stays up between bids, so its entrance plays once per lot.
    if (!busy && g.auction && !stranded()) {
      takeover = { index:g.auction.lots[0], kind:"auction", shown:stagedLot === g.auction.lots[0] };
    } else stagedLot = null;
    // Redraws put the remote's focus back on the button that was pressed.
    const focused = document.activeElement, held = focused?.closest?.(".op-sheet, .op-list") && focused.innerText.replace("✓ ","").trim();
    const [title,prompt,controls] = panel = panelContent();
    // Bids redraw the room, so keep the remote on the same paddle button.
    const paddle = focused ? [...$.querySelectorAll(".op-paddles button")].indexOf(focused) : -1;
    if (!busy) runSale();
    const bank = H.supply(view), b = H.board[spot];
    const log = view.log.slice(-4).reverse().map(entry => `<div>${named(entry)}</div>`).join("");
    const sheet = !busy && !takeover && !stranded() && !!(g.offer || draft);
    // A city on the screen hides the ledger, so the money waits until people can see it move.
    const paying = flash && !flash.at && !busy && !takeover;
    if (paying) flash.at = performance.now();
    draw(`<section class="op-scene">
      <div class="op-stage"></div>
      ${takeover ? takeoverView() : ""}
      ${sheet ? tradeSheet() : ""}
      <aside class="op-right">
        <section class="op-panel op-action" style="--band:${color(b)}">
          <div class="op-label">${pieces[turn]} ${player(turn)} · ${money(view.players[turn].cash)}</div>
          <h2>${title}</h2>
          <div class="op-prompt" aria-live="polite">${prompt}</div>
          <div class="op-controls">${controls}</div>
        </section>
        <section class="op-panel op-history"><div class="op-label">Turn log</div>
          ${log || "Roll two dice to begin."}</section>
      </aside>
      <aside class="op-left">
        <section class="op-panel op-teams">
          <div class="op-label op-round"><b>Round ${Math.min(view.round, view.limit || view.round)}${view.limit ? " / " + view.limit : ""}</b>
            <span title="Left in the bank">Bank ${bank.houses} 🏠 ${bank.hotels} 🏨</span></div>
          ${view.players.map((p,i) => ledger(view,p,i)).join("")}
        </section>
        <section class="op-panel op-camera" data-tv>
          <div class="op-inspect" aria-live="polite"></div>
          ${table ? `<div class="op-grid">${btn("Overview",() => table.preset(false))}${btn("Close up",() => table.preset(true))}</div>` : ""}
        </section>
      </aside>
    </section>`);
    if (takeover?.kind === "auction") $.querySelector("h2 + .active").textContent = "Everyone bids";
    const stage = $.querySelector(".op-stage");
    if (table) {
      table.canvas.setAttribute("aria-label","Oligopoly board. Drag to orbit or select a space to inspect.");
      stage.append(table.canvas);
      if (!busy) table.update({ spaces:g.deeds, positions:g.players.map(p => p.out ? -1 : p.pos),
        active:g.current, highlight:spot, values:g.dice });
    } else stage.append(oligopolyFlat(view,colors,inspect,spot));
    paintNotice();
    paintInspect();
    if (paying && flash.rent) sendNotes(...flash.rent);
    if (takeover) {
      const scene = $.querySelector(".op-takeover"), d = g.deeds[takeover.index];
      if (table && !staged) raiseStage();
      if (cityStage) {
        scene.querySelector(".op-take-stage").append(cityStage.canvas);
        if (!takeover.shown) cityStage.show(takeover.index, GamesBoardLandmarks.levelOf(H.board, g.deeds, takeover.index), d.mortgaged,
          { outline:["buy","auction"].includes(takeover.kind), grow:takeover.kind === "grow" });
      }
      takeover.shown = true;
      scene.querySelector("button.primary:enabled, button:enabled")?.focus();
      if (takeover.kind === "auction") {
        paintClock();
        const places = [...scene.querySelectorAll(".op-paddles button")];
        if (paddle >= 0) (places[paddle] && !places[paddle].disabled ? places[paddle] : places.find(x => !x.disabled))?.focus();
      } else {
        const wait = { rent:3000, own:1500, grow:1500, ai:2500 }[takeover.kind];
        // Count from when it is on the screen: a slow machine can take seconds to draw it. Two frames, because
        // the first one is asked for before anything is painted.
        if (wait && !GamesBoardBeat.holding(s)) requestAnimationFrame(() => requestAnimationFrame(() => {
          if (scene.isConnected) timeout = setTimeout(() => { if (s === session && takeover) closeTakeover(); }, wait);
        }));
        return;
      }
      stagedLot = takeover.index;
    } else {
      cityStage?.stop?.();
      if (sheet || Array.isArray(menu) || held) {
        const places = [...$.querySelectorAll(sheet ? ".op-sheet button:enabled" : ".op-action .op-controls button:enabled")];
        (places.find(x => x.innerText.replace("✓ ","").trim() === held) || places[0])?.focus();
      }
    }
    if (GamesBoardBeat.holding(s)) return;
    const hold = busy || g.auction ? 0 : coverWait(H.actor(g));
    if (!busy && automated() && !stranded()) timeout = setTimeout(() => {
      if (s === session) act(H.ai(g,prefs.skill));
    }, hold + (brisk() ? 300 : GamesBoardBeat.think(g.offer ? 1000 : 650)));
  }
  render();
}

function oligopolyFlat(g, colors, inspect, highlight) {
  const H = GamesBoardHarbour, canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  canvas.setAttribute("aria-label","Oligopoly flat board. Select a space to inspect.");
  const ctx = canvas.getContext("2d"), points = GamesBoardTable.squareLoop(40);
  oligopolyPlan(ctx);
  const pill = (text, y, size) => {
    ctx.save();
    ctx.font = "bold " + size + "px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = Math.min(720, ctx.measureText(text).width + 64), h = size + 28;
    ctx.fillStyle = "#08202bd8";
    ctx.strokeStyle = "#e3b972";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(768 - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffedc9";
    ctx.fillText(text, 768, y + 2, w - 32);
    ctx.restore();
  };
  pill(H.board[highlight].name, 378, 46);
  pill(g.dice[0] + " + " + g.dice[1] + " = " + (g.dice[0] + g.dice[1]), 960, 56);
  const scale = 1536 / 10.8;
  points.forEach(({x,z,w,d},i) => {
    ctx.save();
    ctx.translate(768+(x-w/2)*scale,768+(z-d/2)*scale);
    ctx.scale(scale/210,scale/210);
    oligopolyFace(ctx,H.board[i],w*210,d*210,["top","right","bottom","left"][points[i].side]);
    if (i === highlight) {
      ctx.lineWidth = 12;
      ctx.strokeStyle = "#ffb600";
      ctx.strokeRect(0,0,w*210,d*210);
    }
    const deed = g.deeds[i];
    if (deed.owner >= 0) {
      ctx.fillStyle = colors[deed.owner];
      ctx.fillRect(0,0,80,44);
      ctx.fillStyle = "#142435";
      ctx.font = "bold 34px Arial";
      ctx.fillText(deed.mortgaged ? "M" : deed.level === 5 ? "H" : deed.level || "✓",40,23);
    }
    ctx.restore();
  });
  g.players.forEach((p,i) => {
    if (p.out) return;
    const pt = points[p.pos];
    const mates = g.players.flatMap((q,j) => !q.out && q.pos === p.pos ? [j] : []);
    const slot = mates.indexOf(i);
    const cols = Math.min(2, mates.length), rows = Math.ceil(mates.length / 2);
    const ox = cols > 1 ? ((slot % 2) - .5) * Math.min(36, pt.w * scale * .36) : 0;
    const oy = rows > 1 ? (Math.floor(slot / 2) - .5) * Math.min(36, pt.d * scale * .36) : 0;
    ctx.beginPath();
    ctx.arc(768 + pt.x * scale + ox, 768 + pt.z * scale + oy, 16, 0, Math.PI*2);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.strokeStyle = i === g.current ? "#ffdf80" : "#102433";
    ctx.lineWidth = 5;
    ctx.stroke();
  });
  canvas.onclick = e => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX-rect.left)/rect.width-.5)*10.8, z = ((e.clientY-rect.top)/rect.height-.5)*10.8;
    const index = points.findIndex(b => Math.abs(b.x-x) <= b.w/2 && Math.abs(b.z-z) <= b.d/2);
    if (index >= 0) inspect(index);
  };
  return canvas;
}
