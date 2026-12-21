// Settings are copied into a fresh match so a save is independent of preferences.
function strategySetup(i) {
  const prefs = strategyPreferences(i);
  const cycle = (key, count) => {
    localStorage.setItem("strategy:" + i + key, (prefs[key] + 1) % count);
    intro(i);
  };
  const length = i === 2 ? (prefs.rounds ? prefs.rounds + " rounds" : "Last solvent team") :
    (prefs.rounds ? prefs.rounds + " rounds · Most territories" : "World domination");
  return row(btn(length, () => cycle("length", 3)) +
    btn("AI · " + ["Beginner", "Casual", "Experienced", "Expert"][prefs.skill],
      () => cycle("skill", 4)) +
    btn("Play against AI", () => start(2, true)));
}
function strategyPreferences(i) {
  const read = key => Number(localStorage.getItem("strategy:" + i + key) ?? 1);
  const length = read("length");
  return { length, skill:read("skill"), rounds:(i === 2 ? [12,0,24] : [6,0,15])[length] };
}

function oligopoly() {
  const H = GamesBoardHarbour, session = s;
  const colors = ["#42d8dc","#ff8059","#ce95ff","#ffda4c"].slice(0,teams);
  const prefs = s.settings ||= strategyPreferences(2);
  if (!s.match) {
    const order = {};
    for (const [key, cards] of Object.entries(H.decks)) order[key] = shuffle(cards.map((_,i) => i));
    s.match = H.create(teams, prefs.rounds, order);
  }
  let g = s.match, table, cityStage, timeout, menu, draft, busy = false;
  // The city takeover is screen-only state: it is never saved, so a resumed match shows the normal panel.
  let takeover = null;
  const current = () => g.players[g.current];
  const target = () => g.auction?.lots[0] ?? current().pos;
  const automated = () => s.solo && H.actor(g) === 1;
  const color = b => H.sets[b.set]?.[1] || "#e2bf74";
  const money = amount => "£" + amount.toLocaleString("en-GB");
  const lifetime = new MutationObserver(() => {
    if (s !== session || !table.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timeout);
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
    if (s === session) render();
  }
  try {
    table = harbourTable(colors, inspect, fallback, () => {
      if (!busy && !menu && !automated() && !g.offer && g.phase === "roll") act({type:"roll"});
    });
    if (table) lifetime.observe($, {childList:true});
    if (localStorage.getItem("gamesboard:debug") === "1") globalThis.__oligopolyTable = table;
    if (table) cityStage = oligopolyLandmarkStage(() => { cityStage?.dispose(); cityStage = null; });
  } catch (error) {
    console.warn("Oligopoly is using the flat board", error);
  }

  function act(action) {
    if (busy || s !== session) return;
    if (action.type === "roll") action.dice = [rand(6)+1, rand(6)+1];
    const mover = g.current, from = g.players[mover].pos, auto = automated(), before = g.log, result = H.apply(g,action);
    menu = draft = null;
    takeover = null;
    g = s.match = result.state;
    s.step++;
    if (table && result.events.length) {
      busy = true;
      render();
      table.play(result.events,mover,() => {
        busy = false;
        takeover = landing(action,mover,from,auto,before);
        if (s === session) render();
      });
    } else {
      takeover = landing(action,mover,from,auto,before);
      render();
    }
  }
  // A roll that ends on a landmark space, a house built on a city, or a hub bought, takes over the screen.
  function landing(action, mover, from, auto, before) {
    if (action.type === "build") return GamesBoardLandmarks.has(action.index) ? { index:action.index, kind:"grow" } : null;
    const index = g.players[mover].pos;
    if (action.type === "buy" && H.board[index].kind === "station" && GamesBoardLandmarks.has(index) &&
      g.deeds[index].owner === mover) return { index, kind:"grow" };
    if (action.type !== "roll" || index === from || !GamesBoardLandmarks.has(index)) return null;
    const owner = g.deeds[index].owner;
    const kind = auto ? "ai" : g.phase === "buy" && g.current === mover ? "buy" : owner === mover ? "own" : "rent";
    return { index, kind, fresh:freshLog(before, g.log) };
  }
  // The log keeps its last five lines, so this turn's lines are the ones past the old tail.
  function freshLog(before, after) {
    for (let k = 0; k <= after.length; k++) {
      const kept = after.slice(0, after.length - k);
      if (kept.every((line, i) => line === before[before.length - kept.length + i])) return after.slice(after.length - k);
    }
    return after;
  }
  function closeTakeover() {
    takeover = null;
    render();
  }
  function takeoverView() {
    const {index,kind} = takeover, b = H.board[index], d = g.deeds[index];
    const peers = H.board.filter(c => b.kind === "street" ? c.set === b.set : c.kind === b.kind);
    const held = d.owner >= 0 ? peers.filter(c => g.deeds[c.index].owner === d.owner).length : 0, total = peers.length;
    const group = b.kind === "street" ? H.sets[b.set][0] + " set" : "Hub";
    const status = d.owner < 0 ? "Available" : held + " of " + total + " owned by " + player(d.owner);
    let prompt = describe(b);
    if (kind === "rent") {
      const paid = takeover.fresh.find(entry => /^Paid .*rent/i.test(entry));
      const owed = g.debt && g.debt.creditor === d.owner ? g.debt : null;
      prompt = d.mortgaged ? "Mortgaged · No rent due" :
        owed ? "Owes " + money(owed.amount) + " rent to " + player(owed.creditor) : paid ? safeText(paid) : prompt;
    }
    // "Back to board" lets a short team mortgage or trade first; the normal panel then offers Buy and Auction.
    const controls = kind === "buy" ?
      command("Buy " + money(b.price),"buy",{},true,current().cash < b.price) + command("Auction","auction") +
        btn("Back to board",closeTakeover) :
      btn("Continue",closeTakeover,"primary");
    return `<section class="op-takeover op-take-${kind}" style="--band:${color(b)}">
      <img src="src/art/oligopoly/${index}.webp" alt="" onerror="this.remove()">
      <div class="op-take-stage"></div>
      <div class="op-take-title"><small>${group} · ${status}</small>
        <h2>${b.name.toUpperCase().split("").join(" ")}</h2></div>
      <div class="op-take-deal"><p>${prompt}</p><div class="op-controls">${controls}</div></div>
    </section>`;
  }
  function navigate(page) {
    menu = page;
    render();
  }
  function command(label, type, data = {}, primary = false, disabled = false) {
    return btn(label, () => act({type,...data}), primary ? "primary" : "", disabled);
  }
  const choice = (label, page) => btn(label,() => navigate(page));
  const back = () => choice("Back",null);

  function describe(b) {
    const d = g.deeds[b.index];
    if (!b.price) return ({start:"Collect " + money(H.salary) + " each lap",cell:"Visiting is free",
      arrest:"Report directly to " + H.board[10].name,rest:"No payment due",tax:"Pay £" + b.tax,
      event:"Draw a " + b.name + " card"})[b.kind];
    const status = d.owner < 0 ? "Available" : player(d.owner) + (d.mortgaged ? " · Mortgaged" :
      d.level === 5 ? " · Hotel" : d.level ? " · " + d.level + (d.level === 1 ? " house" : " houses") : "");
    const rate = d.mortgaged ? "No rent · Redeem " + money(H.redemption(b)) : b.kind === "utility" ? "Rent · dice × " + H.utilityRates.join(" or × ") :
      b.kind === "station" ? "Rent · " + H.stationRents.map(money).join(" / ") :
      "Rent " + money(d.owner >= 0 ? H.rent(g,b.index) : b.rents[0]) + " · Build " + money(b.cost);
    return status + " · " + money(b.price) + "<br>" + rate;
  }
  function inspect(index) {
    if (s !== session) return;
    const b = H.board[index], info = $.querySelector(".op-inspect");
    if (!info) return;
    info.innerHTML = `<b>${b.name}${b.cost ? " · " + H.sets[b.set][0] : ""}</b>
      <span>${describe(b)}</span>${b.rents ? "<span>1–4 houses, hotel<br>" + b.rents.slice(1).map(money).join(" / ") + "</span>" : ""}`;
  }
  function ledger(p,i) {
    const lots = H.owned(g,i);
    const pips = lots.map(b => `<i style="--band:${color(b)}" title="${b.name}"></i>`).join("");
    return `<div class="op-player ${i === turn ? "op-active" : ""}" style="--team:${colors[i]}">
      <div><b>${player(i)}</b><strong>${p.out ? "Bankrupt" : money(p.cash)}</strong></div>
      ${p.out ? "" : `<span>${lots.length} deeds · ${money(H.worth(g,i))} worth${p.cell ? " · Locked" : ""}</span>
        <div class="op-pips">${pips}</div>`}</div>`;
  }

  function terms(offer) {
    const o = H.terms(offer);
    const side = (deeds,cash) => [...deeds.map(i => H.board[i].name), cash > 0 && money(cash)].filter(Boolean).join(" + ") || "Nothing";
    return player(g.current) + " gives " + side(o.gives,o.cash) + "<br>" +
      player(o.to) + " gives " + side(o.takes,-o.cash);
  }
  function tradePanel() {
    if (!draft) return ["Trade","Choose another team", g.players.map((p,to) =>
      to === g.current || p.out ? "" : btn(player(to) + " · " + money(p.cash), () => {
        draft = { to, gives:[], takes:[], cash:0 };
        render();
      })).join("") + back()];
    // Each deed is a toggle, so a package of several deeds plus cash can change hands at once.
    const picks = (key,id,label) => {
      const deeds = H.tradable(g,id);
      return `<small>${label}</small>` + (deeds.length ? `<div class="op-grid op-trade">${deeds.map(b => {
        const on = draft[key].includes(b.index);
        return btn((on ? "✓ " : "") + b.name, () => {
          draft[key] = on ? draft[key].filter(i => i !== b.index) : [...draft[key], b.index];
          render();
        }, on ? "op-picked" : "");
      }).join("")}</div>` : "<small>No tradable deeds</small>");
    };
    const shifts = [-100,-10,10,100].map(amount =>
      btn((amount > 0 ? "+" : "−") + money(Math.abs(amount)), () => {
        draft.cash += amount;
        render();
      }, "", draft.cash + amount > current().cash || draft.cash + amount < -g.players[draft.to].cash)).join("");
    return ["Trade",terms(draft),picks("gives",g.current,"You give") + picks("takes",draft.to,player(draft.to) + " gives") +
      `<small>${draft.cash < 0 ? "Receive" : "Pay"} ${money(Math.abs(draft.cash))} · Adjust your payment</small>` +
      `<div class="op-grid">${shifts}</div>` +
      command("Send offer","trade",draft,true,!H.legalOffer(g,draft)) + btn("Back",() => {draft = null;render();})];
  }

  function panelContent() {
    const p = current(), b = H.board[target()], a = g.auction;
    const assets = H.owned(g,g.current);
    const moves = assets.flatMap(site => H.options(g,site.index).map(type => ({site,type})));
    const labels = {build:"Build",redeem:"Redeem",mortgage:"Mortgage",sell:"Sell",clear:"Sell set buildings"};
    if (busy) return ["In motion","Following " + player(g.current)," "];
    if (takeover) return [H.board[takeover.index].name,"In the city"," "];
    if (automated()) return ["AI turn","Choosing a move…"," "];
    if (g.offer) return ["Trade offer",terms(g.offer),command("Accept","accept",{},true)+command("Decline","decline")];
    if (a) return [b.name, "Auction · " + (a.bid ? player(a.leader) + " leads at " + money(a.bid) : "All teams may bid"),
      [1,10,50].map(n => command("Bid " + money(a.bid+n),"bid",{amount:a.bid+n},true,g.players[turn].cash < a.bid+n)).join("") +
      command("Pass","bid",{amount:0})];
    if (menu === "trade") return tradePanel();
    if (menu === "deeds") return ["Owned deeds","Select a deed to inspect it",assets.map(site =>
      btn(site.name + (g.deeds[site.index].mortgaged ? " · Mortgaged" : " · " + money(H.rent(g,site.index)) + " rent"),
        () => inspect(site.index))).join("") + back()];
    if (menu) {
      const list = moves.filter(m => menu.includes(m.type));
      const buttons = list.map(({site,type}) => {
        const level = g.deeds[site.index].level;
        const cost = {build:site.cost, sell:site.cost/2, mortgage:H.loan(site), redeem:H.redemption(site)}[type];
        const label = type === "build" ? (level === 4 ? "Hotel" : "House " + (level+1)) : labels[type];
        return command(site.name + " · " + label + (cost ? " " + money(cost) : ""), type, {index:site.index});
      });
      const hint = menu.includes("mortgage") ? "Mortgaged deeds earn no rent. Redeem for the loan plus 10%." :
        "Build and sell evenly across each colour set.";
      return ["Manage deeds",hint,buttons.join("") + back()];
    }
    let title = b.name, prompt = describe(b), controls = "";
    if (g.debt) {
      const {amount,creditor} = g.debt;
      title = "Payment due";
      prompt = "Owe " + money(amount) + " to " + (creditor < 0 ? "the bank" : player(creditor)) +
        ". Raise " + money(amount - p.cash) + " more.";
      if (!moves.length) controls = command("Declare bankruptcy","bankrupt");
    } else if (g.phase === "roll") {
      if (p.cell) prompt = b.name + " · Attempt " + p.cell + " of 3. Roll doubles or pay to leave.";
      else if (g.doubles) prompt = "Doubles · Roll again";
      controls = command(p.cell ? "Try doubles" : "Roll dice","roll",{},true);
      if (p.cell) controls += command("Pay " + money(H.fee),"pay",{},false,p.cash < H.fee) +
        (p.cards.length ? command("Use release card","card") : "");
    } else if (g.phase === "buy") {
      controls = command("Buy " + money(b.price),"buy",{},true,p.cash < b.price) + command("Auction","auction");
    } else {
      if (p.cell) prompt = "In " + b.name + " · " + (4-p.cell) + " attempts left";
      controls = command(g.doubles ? "Next roll" : "End turn","end",{},true);
    }
    let links = "";
    for (const [name,types] of [["Build",["build"]],["Sell",["sell","clear"]],["Mortgage",["mortgage","redeem"]]]) {
      if (moves.some(m => types.includes(m.type))) links += choice(name,types);
    }
    if (g.players.some((_,i) => H.tradable(g,i).length))
      links += btn("Trade",() => {draft = null;navigate("trade");});
    if (assets.length) links += choice("My deeds", "deeds");
    if (links) controls += `<div class="op-grid">${links}</div>`;
    return [title,prompt,controls];
  }

  function render() {
    clearTimeout(timeout);
    actions = [];
    turn = H.actor(g);
    score = g.players.map(p => p.cash);
    if (g.phase === "over") {
      score = H.finalScores(g);
      return finish("<small>Net worth in pounds · Bankrupt teams are eliminated.</small>");
    }
    const [title,prompt,controls] = panelContent();
    const bank = H.supply(g), b = H.board[target()];
    const log = g.log.slice(-3).reverse().map(entry => `<div>${safeText(entry)}</div>`).join("");
    draw(`<section class="op-scene">
      <div class="op-stage"></div>
      ${takeover ? takeoverView() : ""}
      <aside class="op-right">
        <section class="op-panel op-action" style="--band:${color(b)}">
          <div class="op-label">${player(turn)} · ${money(g.players[turn].cash)} cash</div>
          <h2>${title}</h2>
          <div class="op-prompt" aria-live="polite">${prompt}</div>
          <div class="op-controls">${controls}</div>
        </section>
        <section class="op-panel op-history"><div class="op-label">Turn log</div>
          ${log || "Roll two dice to begin."}</section>
      </aside>
      <aside class="op-left">
        <section class="op-panel">
          <div class="op-label">Round ${g.round}${g.limit ? " / " + g.limit : ""}</div>
          ${g.players.map(ledger).join("")}
          <div class="op-bank">Bank · ${bank.houses} houses · ${bank.hotels} hotels</div>
        </section>
        <section class="op-panel op-camera" data-tv>
          <div class="op-inspect" aria-live="polite"><b>${busy ? "Rolling…" : "On the table"}</b>
            <span>${table ? "Drag to orbit · Scroll to zoom" : "Flat board"}<br>Select a space to inspect</span></div>
          ${table ? `<div class="op-grid">${btn("Overview",() => table.preset(false))}${btn("Close up",() => table.preset(true))}</div>` : ""}
        </section>
      </aside>
    </section>`);
    const stage = $.querySelector(".op-stage");
    if (table) {
      table.canvas.setAttribute("aria-label","Oligopoly board. Drag to orbit or select a space to inspect.");
      stage.append(table.canvas);
      if (!busy) table.update({ spaces:g.deeds, positions:g.players.map(p => p.out ? -1 : p.pos),
        active:g.current, highlight:target(), values:g.dice });
    } else stage.append(oligopolyFlat(g,colors,inspect,target()));
    if (takeover) {
      const view = $.querySelector(".op-takeover"), d = g.deeds[takeover.index];
      if (cityStage) {
        view.querySelector(".op-take-stage").append(cityStage.canvas);
        if (!takeover.shown) cityStage.show(takeover.index, GamesBoardLandmarks.levelOf(H.board, g.deeds, takeover.index), d.mortgaged,
          { outline:takeover.kind === "buy", grow:takeover.kind === "grow" });
      }
      takeover.shown = true;
      view.querySelector("button.primary:enabled, button:enabled")?.focus();
      const wait = { rent:3000, own:1500, grow:1500, ai:2500 }[takeover.kind];
      if (wait) timeout = setTimeout(() => { if (s === session && takeover) closeTakeover(); }, wait);
      return;
    }
    if (!busy && automated()) timeout = setTimeout(() => {
      if (s === session) act(H.ai(g,prefs.skill));
    }, 650);
  }
  render();
}

function oligopolyFlat(g, colors, inspect, highlight) {
  const H = GamesBoardHarbour, canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  canvas.setAttribute("aria-label","Oligopoly flat board. Select a space to inspect.");
  const ctx = canvas.getContext("2d"), points = GamesBoardTable.squareLoop(40);
  oligopolyPlan(ctx);
  ctx.fillStyle = "#ffedc9";
  ctx.font = "bold 76px Georgia";
  ctx.fillText(g.dice.join("  +  "),768,1100);
  ctx.font = "bold 58px Georgia";
  ctx.fillText(H.board[highlight].name,768,577);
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
    const {col,row} = points[p.pos];
    ctx.beginPath();
    ctx.arc(768+(col-5)*102+(i%2-.5)*33,
      768+(row-5)*102+(Math.floor(i/2)-.5)*33,16,0,Math.PI*2);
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
