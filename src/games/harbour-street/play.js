// Settings are copied into a fresh match so a save is independent of preferences.
function strategySetup(i) {
  const prefs = strategyPreferences(i);
  const cycle = (key, count) => {
    localStorage.setItem("strategy:" + i + key, (prefs[key] + 1) % count);
    intro(i);
  };
  return row(btn(["Quick", "Standard", "Extended"][prefs.length] + " · " +
    prefs.rounds + (i === 2 ? " lots" : " rounds"), () => cycle("length", 3)) +
    btn("AI · " + ["Beginner", "Casual", "Experienced", "Expert"][prefs.skill],
      () => cycle("skill", 4)) +
    btn("Play against AI", () => start(2, true)));
}
function strategyPreferences(i) {
  const read = key => Number(localStorage.getItem("strategy:" + i + key) ?? 1);
  const length = read("length");
  return { length, skill: read("skill"), rounds: (i === 2 ? [6, 8, 12] : [6, 10, 15])[length] };
}
function auction() {
  const H = GamesBoardHarbour;
  const a = s.auction ||= H.createAuction(teams);
  const prefs = s.settings ||= strategyPreferences(2);
  // Keep the lot order, owners and rents of original eight-lot saves.
  if (!s.properties && s.lots) {
    s.properties = H.properties(s.lots.map((_, i) => i));
    s.properties.forEach((l, i) => {
      l.name = s.lots[i];
      l.rent = s.rate[i];
      l.owner = s.holdings.findIndex(list => list.includes(l.name));
    });
  }
  const lots = s.properties ||= H.properties(shuffle(Array.from({length:prefs.rounds}, (_,i) => i)));
  const visitors = s.visitors ||= lots.map(() => rand(3));
  const account = i => H.accounts(a, lots, i, visitors[s.step]);
  const name = i => s.solo && i === 1 ? "AI" : player(i);
  function act(x) {
    const result = H.applyAuctionAction(a, turn, x, teams);
    if (result.complete) {
      const bid = a.bid;
      sound(a.leader < 0 ? "miss" : "hit");
      const winner = H.closeLot(a, lots, s.step, visitors[s.step]);
      s.log = winner < 0 ? "No sale" : name(winner) + " bought " + safeText(lots[s.step].name) + " for £" + bid;
      s.managed = [];
      turn = ++s.step % teams;
      if (s.step === lots.length) {
        score = a.balances.map((_, i) => account(i).wealth);
        return finish(a.balances.map((cash,i) =>
          "<small>" + name(i) + " · £" + cash + " cash + £" + account(i).equity + " assets</small><br>").join(""));
      }
    } else {
      do next(); while (a.passed.includes(turn));
    }
    play();
  }
  function invest(lot, id) {
    H.manage(a, turn, lot, id);
    s.managed.push(turn);
    play();
  }
  function respond(accepted) {
    const { index, price, seller } = s.offer;
    if (accepted) H.trade(a, lots[index], seller, turn, price);
    s.log = name(turn) + (accepted ? " bought " : " declined ") + lots[index].name + " at £" + price;
    turn = seller;
    delete s.offer;
    play();
  }
  function signed(n) {
    return n > 0 ? "+£" + n : n < 0 ? "-£" + Math.abs(n) : "±£0";
  }
  function portfolio() {
    const traffic = visitors[s.step];
    const info = account(turn);
    return panel("<h2>One deal per lot · " + name(turn) + " · £" + a.balances[turn] +
      " cash · £" + info.wealth + " worth</h2>Build for +£1 rent and +£2 value. Mortgaging raises £5 now (-£1 worth) and suspends rent until repaid for £6 (±£0 worth)." +
      row(btn("Back to bidding", play)) +
      lots.map((l, index) => l.owner !== turn ? "" :
        row("<b>" + safeText(l.name) + " · " + H.districts[l.district] + " · £" + H.value(l) +
          (l.bond ? " (mortgaged)" : "") + "</b>" +
          H.options(l).map(o => {
            const pm = H.previewManage(a, lots, turn, index, o.id, traffic);
            return btn(o.label + " (" + signed(pm.incomeDelta) + "/lot, " + signed(pm.wealthDelta) + " worth)",
              () => invest(l, o.id), o.id === "repay" ? "primary" : "", !pm.allowed);
          }).join("") +
          (l.bond ? "" : a.balances.map((cash, buyer) => {
            if (buyer === turn) return "";
            const price = H.value(l) + l.rent * 2;
            return btn("Offer to " + name(buyer) + " £" + price, () => {
              s.offer = { index, seller: turn, price };
              s.managed.push(turn);
              turn = buyer;
              play();
            }, "", cash - price < (a.leader === buyer ? a.bid : 0));
          }).join("")))).join(""));
  }
  function play() {
    actions = [];
    score = a.balances;
    const lot = lots[s.step];
    const traffic = visitors[s.step];
    const owned = lots.filter(l => l.owner === turn);
    s.managed ||= [];
    const canManage = owned.length && !s.managed.includes(turn);
    const raises = a.bid < 5 ? [1,3,5] : a.bid < 10 ? [2,4,6] : [3,5,8];
    if (s.solo && turn === 1) {
      if (s.offer) return respond(H.bidLimit(lots, s.offer.index, turn, traffic, prefs.skill) >= s.offer.price);
      const mortgaged = owned.find(l => l.bond);
      if (prefs.skill >= 1 && canManage && mortgaged && score[turn] >= 8 && lots.length - s.step >= 2)
        return invest(mortgaged, "repay");
      const site = owned.find(l => !l.upgraded && !l.bond);
      if (prefs.skill >= 2 && canManage && site && score[turn] >= 12 && lots.length - s.step >= 4)
        return invest(site, "build");
      const limit = Math.min(score[turn], H.bidLimit(lots, s.step, turn, traffic, prefs.skill));
      const choices = raises.filter(x => a.bid + x <= limit);
      return act(choices.length ? choices[rand(choices.length)] : 0);
    }
    if (s.offer) {
      const l = lots[s.offer.index];
      return draw(panel("<h2>" + name(s.offer.seller) + " offers " + safeText(l.name) + " for £" +
        s.offer.price + "</h2><p>" + H.districts[l.district] + " · Rent £" +
        (l.rent + Number(l.upgraded)) + " · Value £" + H.value(l) + "</p>" +
        row(btn("Decline", () => respond(false)) +
          btn("Buy £" + s.offer.price, () => respond(true), "primary"))));
    }
    const nextBid = a.bid + raises[0];
    const proj = H.projectWin(a, lots, s.step, turn, nextBid, traffic);
    const forecast = proj.affordable
      ? `${name(turn)} at £${nextBid}: ${signed(proj.deltaIncome)}/lot → £${proj.income}/lot · £${proj.wealth} worth (${signed(proj.deltaWealth)} vs pass)`
      : `${name(turn)} passes → £${proj.passCash} cash · £${proj.passWealth} worth`;
    const strip = lots.map((l, i) =>
      `<div class="deed district${l.district} ${s.step === i ? "onSale" : ""}">
        ${deedArt(l)}<b>${safeText(l.name)}</b><span>${l.owner < 0 ? (i < s.step ? "Sold off" : "£"+l.rent) :
          name(l.owner) + (l.bond ? " −" : l.upgraded ? " +" : "")}</span></div>`).join("");
    const ledger = score.map((cash, i) => {
      const info = account(i);
      return `<div class="ledger team${i}"><b>${name(i)} · £${info.wealth} worth</b>
        <span>£${cash} cash · £${info.income}/lot · £${info.equity} assets</span></div>`;
    }).join("");
    draw(`<section class="harbour">
      <div class="deeds" style="--count:${lots.length > 8 ? 6 : lots.length}">${strip}</div>
      <div class="sale"><div>
      Lot ${s.step + 1}/${lots.length} · ${H.districts[lot.district]}
      <h2>${safeText(lot.name)} · £${lot.rent} rent · £${H.value(lot)} value</h2>
      ${a.bid ? name(a.leader) + " leads at £" + a.bid : "Opening bid £1"} · ${safeText(s.log) || "Most cash + assets wins"}
      <br><small>${forecast}</small>
      </div><div class="visitors"><b>${H.districts[traffic]} festival</b><br>+£1 rent per local site<br>+£1 per extra site in each district</div></div>
      ${row(raises.map(x => btn("Bid £" + (a.bid+x), () => act(x), "primary", score[turn] < a.bid+x)).join("") +
        btn("Pass", () => act(0)) +
        (canManage ? btn("Manage estate", () => { actions = []; draw(portfolio()); }) : ""))}
      <div class="ledgers">${ledger}</div></section>`);
  }
  play();
}

// District silhouettes are monochrome prints on the deeds.
function deedArt(lot) {
  const boats = '<path fill="#196178" d="M18 27h58l-9 8H27z"/><path fill="#da7252" d="M45 1L21 24H45z"/><path fill="#3997a4" d="M49 6v18h19zM4 38q10-5 21 0t21 0 21 0 21 0v2H4z"/>';
  const market = '<path fill="#bb603c" d="M23 12h46v25H23z"/><path fill="#e1964b" d="M24 5h44l9 16H15z"/><path fill="#fff3cf" d="M30 5h6l-4 16H23zm13 0h6l1 16h-8zm13 0h6l7 16h-9zM28 25h9v8h-9zm27 0h9v8h-9z"/><path fill="#724d4a" d="M42 25h8v12h-8z"/>';
  const hall = '<path fill="#695688" d="M46 1L13 14h66zM20 17h52v3H20zM16 35h60v3H16z"/><path fill="#a485bd" d="M23 20h7v15h-7zm13 0h7v15h-7zm13 0h7v15h-7zm13 0h7v15h-7z"/><circle cx="46" cy="9" r="3" fill="#ead5ff"/>';
  const flag = '<path d="M78 29V1" stroke="#163541" stroke-width="2"/><path d="M79 1l11 5-11 5" fill="#ce4233"/>';
  return `<svg aria-hidden="true" viewBox="0 0 92 40">${[boats,market,hall][lot.district]}${lot.upgraded ? flag : ""}</svg>`;
}

