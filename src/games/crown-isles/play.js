function islesCard(id) {
  const {cards,territories} = GamesBoardIsles;
  const card = cards[id];
  return card.suit + (card.territory == null ? "" : " · " + territories[card.territory].name);
}
function islesDashboards(g) {
  const C = GamesBoardIsles;
  const info = {};
  const matchup = [...$.querySelectorAll(".ri-duel b")].map(b => b.textContent).join(" → ");
  g.hands.forEach((hand,p) => {
    const count = C.owned(g,p).length;
    info[p+1] = !count ? "Eliminated" : count + " territories · " +
      (hand.map(islesCard).join(", ") || "No cards") +
      (p === C.actor(g) ? " · " + (matchup ? matchup+" · " : "") +
        ($.querySelector(".ri-prompt")?.innerText || "") : "");
  });
  return info;
}

function isles() {
  const C = GamesBoardIsles, session = s;
  const colors = ["#28c6bc","#f27059","#ab84e9","#f2bd48"];
  const prefs = s.settings ||= strategyPreferences(4);
  let g = s.match ||= C.create(teams,prefs.rounds,shuffle(C.territories.map(t => t.id)),
    shuffle(C.cards.map((_,i) => i)));
  let table, timer, from, to, amount, count, trading, notice, busy = false;
  const name = i => C.territories[i].name;
  const armies = n => n + (n === 1 ? " army" : " armies");
  const auto = () => s.solo && C.actor(g) === 1;
  const own = () => C.owned(g);
  const hand = () => g.hands[g.current];
  const setup = () => g.phase === "setup";
  const placing = () => setup() || g.phase === "reinforce";
  const mandatory = () => g.phase === "reinforce" && hand().length >= 5;
  const available = () => setup() ? g.reserve[g.current] : g.pool;
  const lifetime = new MutationObserver(() => {
    if (s !== session || !table.canvas.isConnected) {
      lifetime.disconnect();
      clearTimeout(timer);
      table.dispose();
    }
  });
  function fallback() {
    table.dispose();
    table = table.flat();
    busy = false;
    if (s === session) render();
  }
  // Seat 3 is the grey neutral army in a two-team match. The array is shared with the table, so set it before drawing.
  colors[2] = teams === 2 ? "#8d939c" : "#ab84e9";
  const holder = i => teams === 2 && i === 2 ? "Neutral" : player(i);
  table = islesTable(colors,select,fallback);
  lifetime.observe($,{childList:true});

  function reset() {
    from = to = amount = count = trading = notice = undefined;
  }
  function act(move) {
    if (s !== session || busy) return;
    const prepared = C.prepare(g,move,gameRandom);
    g = s.match = C.apply(g,prepared);
    s.step++;
    reset();
    if (prepared.attack) {
      sound(g.last.killed ? "hit" : "miss");
      if (g.phase === "attack" && g.armies[g.last.from] > 1 &&
          g.owners[g.last.to] !== g.current) {
        from = g.last.from;
        to = g.last.to;
      }
      busy = !!table.zoom && !document.body.matches(".low-power,.reduced-motion") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    render(!!prepared.attack);
  }
  function choices() {
    if (auto() || busy || mandatory() || trading) return [];
    if (placing()) return own();
    if (!["attack","fortify"].includes(g.phase)) return [];
    const targets = i => g.phase === "attack" ? C.enemies(g,i) : C.connected(g,i);
    return from == null ? own().filter(i => g.armies[i]>1 && targets(i).length) : targets(from);
  }
  function select(i) {
    if (s !== session || auto() || busy || trading) return;
    notice = undefined;
    if (!choices().includes(i)) {
      if (from != null && i === from) reset();
      else if (g.phase === "attack" && g.owners[i] === g.current && g.armies[i]>1 && C.enemies(g,i).length) {
        reset();
        from = i;
      } else notice = name(i) + " · " + holder(g.owners[i]) + " · " + armies(g.armies[i]);
    } else if (setup()) return act({type:"deploy",places:[i]});
    else if (placing()) {
      to = i;
      amount = g.pool;
    } else if (from == null) from = i;
    else {
      to = i;
      count = amount = undefined;
    }
    render();
  }
  const command = (label,move,primary = false) => btn(label,() => act(move),primary ? "primary" : "");
  const back = () => btn("Cancel",() => { reset(); render(); });
  function list(options) {
    return '<div class="ri-list">' + options.map(i => btn(name(i)+" · "+g.armies[i],
      () => select(i))).join("") + "</div>";
  }
  function adjust(min,max,value,set) {
    const change = n => () => { set(n); render(); };
    return '<div class="ri-adjust">' + btn("Min",change(min),"",value === min) +
      btn("−",change(value-1),"",value === min) + "<b>"+value+"</b>" +
      btn("+",change(value+1),"",value === max) + btn("Max",change(max),"",value === max) + "</div>";
  }
  function tradePanel() {
    const options = C.validSet(trading) ? C.matches(g,trading) : [];
    const cards = hand().map(i => btn((trading.includes(i) ? "✓ " : "") + islesCard(i),() => {
      trading = trading.includes(i) ? trading.filter(j => i!==j) : [...trading,i];
      render();
    },trading.includes(i) ? "ri-chosen" : "",trading.length===3 && !trading.includes(i))).join("");
    const extra = options.length > 1 ? "Choose a matching territory for two extra armies." : "";
    const confirm = !C.validSet(trading) ? "" : (options.length > 1 ? options : [options[0]]).map(i =>
      command("Trade for +" + C.tradeValue(g.trades) + (i == null ? "" : " · +2 " + name(i)),
        {type:"trade",set:trading,to:i},true)).join("");
    return ["Trade cards","Choose three matching symbols or one of each. A wild fills either set. " + extra,
      cards + confirm + back()];
  }
  function battlePanel(a,b,defending) {
    const max = defending ? C.defenceDice(g,b) : C.attackDice(g,a);
    count ??= max;
    const attack = defending ? g.battle.count : count;
    const defence = defending ? count : C.defenceDice(g,b);
    const pct = Math.round(C.odds(attack,defence).hit*100);
    const prompt = attack+" vs "+defence+" dice · "+pct+"% chance the defender loses at least one army" +
      (!defending && defence>1 ? " if they roll two." : ".");
    const matchup = '<div class="ri-duel">' + [a,b].map(i =>
      `<div style="--team:${colors[g.owners[i]]}"><b>${name(i)}</b><span>${armies(g.armies[i])}</span></div>`
    ).join("<strong>→</strong>") + "</div>";
    const label = defending ? "Defend" : "Attack";
    const dice = Array.from({length:max},(_,i) => btn(i ? (i+1)+" dice" : "1 die",
      () => { count = i+1; render(); },i+1 === count ? "ri-selected" : "")).join("");
    return [defending ? "Defence dice" : "Attack dice",prompt,matchup +
      (max>1 ? '<div class="ri-adjust">'+dice+'</div>' : "") +
      command(label + " with " + count + (count === 1 ? " die" : " dice"),
        defending ? {type:"defend",count} : {type:"attack",from:a,to:b,count},true) +
      (defending ? "" : back())];
  }
  function panelContent() {
    if (busy) return ["Rolling dice",name(g.last.from)+" → "+name(g.last.to),""];
    if (auto()) return ["AI · "+g.phase,"Choosing a move…",""];
    if (trading) return tradePanel();
    if (setup()) return ["Deploy armies","Your territories have one army each. Select a territory to add one, or deploy the rest automatically.",
      btn("Auto-deploy "+available(),() => act(C.ai(g,prefs.skill,gameRandom)),"primary") + list(own())];
    if (g.phase === "reinforce") {
      const trade = (!g.forced || mandatory()) && C.sets(hand()).length ? btn("Trade cards · +"+C.tradeValue(g.trades),() => {
        reset(); trading = []; render();
      },mandatory() ? "primary" : "") : "";
      if (mandatory()) return ["Trade required","Trade sets until you have fewer than five cards.",trade];
      if (to == null) return ["Reinforce",g.forced ? "Deploy your trade bonus before attacking again." :
        "Choose one of your territories to receive armies.",trade + list(own())];
      return [name(to),"Choose how many to place. You have "+armies(g.pool)+" left.",
        command("Place "+amount,{type:"place",amount,to},true) +
        adjust(1,g.pool,amount,v => amount=v) + back()];
    }
    if (g.phase === "defend") return battlePanel(g.battle.from,g.battle.to,true);
    if (g.phase === "advance") {
      const {from:a,to:b} = g.last;
      const max = g.armies[a]-1;
      amount ??= max;
      return [name(b)+" taken",g.armies[b]+" moved in. Move more from "+name(a)+" or keep the minimum.",
        adjust(0,max,amount,v => amount=v) + command("Keep "+(g.armies[b]+amount)+" in "+name(b),
          {type:"advance",amount},true)];
    }
    const attacking = g.phase === "attack";
    if (to != null) {
      if (attacking) return battlePanel(from,to,false);
      const max = g.armies[from]-1;
      amount ??= max;
      return ["Fortify "+name(to),"Move from "+name(from)+" and end your turn.",
        adjust(1,max,amount,v => amount=v) + command("Move "+amount+" · End turn",{type:"fortify",from,to,amount},true) + back()];
    }
    const options = choices();
    if (from != null) return [name(from),attacking ? "Choose a neighbouring enemy." :
      "Choose a destination connected through your own territories.",list(options) + back()];
    return [attacking ? "Attack" : "Fortify",options.length ?
      (attacking ? "Select a border territory with at least two armies." : "Move armies once along a friendly route, or end your turn.") :
      "No moves available.",(attacking ? command(g.conquered ? "Finish attacks · Draw card" : "Finish attacks",{type:"cease"}) :
      command("End turn",{type:"end"},true)) + list(options)];
  }

  function ledger(p) {
    const land = C.owned(g,p), total = land.reduce((n,i) => n+g.armies[i],0);
    const stats = land.length ? land.length+(land.length===1 ? " land · " : " lands · ")+armies(total) : "Eliminated";
    return `<div class="ri-team ${p===turn ? "ri-active" : ""}" style="--team:${colors[p]}">
      <b>${holder(p)}</b><span>${stats}</span>
      <strong>${p === g.hands.length ? "Holds" : land.length ? "+"+C.reinforcements(g,p) : "–"}</strong></div>`;
  }
  function cardsPanel() {
    const cards = g.hands[turn];
    return `<section class="ri-hand"><div class="ri-kicker">Hand · ${cards.length}
      <span>Next set +${C.tradeValue(g.trades)}</span></div>
      <div>${cards.map(i => {
        const card = C.cards[i];
        const icon = {Anchor:"⚓︎", Crown:"♛", Star:"★", Wild:"✦"}[card.suit];
        return `<div title="${islesCard(i)}"><b>${icon}</b>${card.territory == null ? "Wild" : name(card.territory)}</div>`;
      }).join("") || "<small>Conquer a territory to draw one card this turn.</small>"}</div></section>`;
  }
  function results() {
    const r = g.last;
    if (!r || busy) return "";
    const side = (title,roll,loss) => `<div><span>${title}</span>${roll.map(n => "<b>"+n+"</b>").join("")}
      <em>${loss ? "−"+loss : "–"}</em></div>`;
    return `<section class="ri-result"><div class="ri-kicker">Last roll <span>${name(r.to)}</span></div>
      ${side("Attack",r.attack,r.lost)}${side("Defence",r.defence,r.killed)}</section>`;
  }
  function render(tumble = false) {
    clearTimeout(timer);
    actions = [];
    turn = C.actor(g);
    score = g.hands.map((_,i) => C.owned(g,i).length);
    if (g.phase === "over") return finish("<small>" + (Math.max(...score)===42 ?
      "World domination · All 42 territories" : "Most territories after "+g.round+" rounds") + "</small>");
    const [title,hint,controls] = panelContent();
    const phase = setup() || placing() ? 0 : g.phase === "fortify" ? 2 : 1;
    const steps = ["Reinforce","Attack","Fortify"].map((label,i) =>
      `<span class="${i === phase ? "ri-current" : ""}">${label}</span>`).join("");
    const focus = g.battle || (busy || g.phase === "advance" ? g.last : {from,to});
    const camera = table.zoom ? btn("Overview",() => table.zoom()) +
      btn("Close up",() => table.zoom(focus.to ?? focus.from ?? own()[0])) : "Flat map";
    draw(`<section class="ri-game" style="--team:${colors[turn]}">
      <aside class="ri-rail">
        <div class="ri-kicker">Round ${g.round}${g.limit ? " / "+g.limit : ""} <span>${g.limit ? "Most territories" : "World domination"}</span></div>
        <div class="ri-steps">${steps}</div>
        <section class="ri-orders"><div class="ri-kicker">${player(turn)} <span>${available()} in reserve</span></div>
          <h2>${title}</h2><div class="ri-prompt" aria-live="polite">${hint}${notice ? "<br>"+notice : ""}</div>
          <div class="ri-controls">${controls}</div></section>
        ${results()}${cardsPanel()}
        ${g.log.length ? '<div class="ri-log">'+g.log.slice(0,2).map(safeText).join("<br>")+"</div>" : ""}
      </aside>
      <div class="ri-board">
        <div class="ri-tools" data-tv><span>${table.zoom ? "Drag to orbit · Scroll to zoom" : "Select a territory"}</span>${camera}</div>
        <div class="ri-stage"></div>
        <div class="ri-ledger">${[...g.hands.keys(), ...(teams === 2 ? [2] : [])].map(ledger).join("")}</div>
      </div>
    </section>`);
    table.canvas.setAttribute("aria-label","Risky Isles world map. Select a territory on the map or in the controls.");
    $.querySelector(".ri-stage").append(table.canvas);
    $.querySelector(".ri-orders .ri-duel ~ .primary")?.focus({preventScroll:true});
    table.update(g,focus.from,focus.to,from != null && to == null ? choices() : [],tumble);
    if (busy) timer = setTimeout(() => { busy = false; if (s === session) render(); },740);
    else if (auto()) timer = setTimeout(() => { if (s === session) act(C.ai(g,prefs.skill,gameRandom)); },530);
  }
  render();
}
