// The world map comes with or without its extra sea routes.
const islesMap = prefs => prefs.map === 2 ? "orbit" : prefs.map ? "lost" : prefs.routes ? "routes" : "world";
function islesCard(id,{cards,territories}) {
  const card = cards[id];
  return card.suit + (card.territory == null ? "" : " · " + territories[card.territory].name);
}
function isles() {
  const session = s;
  const colors = ["#28c6bc","#f27059","#ab84e9","#f2bd48"];
  const prefs = s.settings ||= strategyPreferences(4);
  // The rules for this match's own map. Its cards, continents and routes come with them.
  const C = GamesBoardIsles.on(s.match ? s.match.map : islesMap(prefs));
  let g = s.match ||= autoDeploy(C.create(teams,prefs.rounds,shuffle(C.territories.map(t => t.id)),
    shuffle(C.cards.map((_,i) => i)),{ draft:!!prefs.draft, quick:!prefs.defence, wild:!!prefs.wild, even:!!prefs.even,
      missions:prefs.missions ? C.dealMissions(teams,gameRandom) : null }));
  let table, timer, from, to, amount, count, keep, trading, notice, busy = false, announced = "";
  // Each part of a turn has its own colour, sign and question, on the map and in the panel.
  const PHASES = {
    claim:{ label:"Claim", icon:"⚑", tint:"#ffd36b" }, reinforce:{ label:"Reinforce", icon:"✚", tint:"#5fd68b" },
    attack:{ label:"Attack", icon:"⚔", tint:"#ff6a55" }, fortify:{ label:"Move", icon:"⛨", tint:"#5db4ff" },
  };
  const stage = () => ({ claim:"claim", setup:"reinforce", reinforce:"reinforce", fortify:"fortify" })[g.phase] || "attack";
  let striking = null; // the surprise on show
  // While a scene plays, the map and the scores keep the old numbers.
  const unseen = () => busy || striking;
  let peeking = false; // a team at this screen is reading its own secret mission
  let past = null; // what the phones may show while the dice are still rolling
  // Teams with a phone that asked for the controls on this screen instead. It lasts until the turn moves on.
  const hereFor = new Set();
  let lastTurn = g.current;
  const name = i => C.territories[i].name;
  const armies = n => n + (n === 1 ? " army" : " armies");
  const auto = () => playsAsBot(C.actor(g));
  const onPhone = p => !hereFor.has(p) && (Boolean(phoneNames[p]) || isCovered(p)) && !(s.solo && p === 1);
  const remote = () => !auto() && onPhone(C.actor(g));
  // Log lines name teams as T1 to T4. Show the name the table uses.
  const named = text => text.replace(/\bT([1-4])\b/g,(_,n) => holder(n - 1));
  // With auto-deploy on, everyone's first armies are placed the moment the countries are settled.
  function autoDeploy(state) {
    while (prefs.deploy && state.phase === "setup") state = C.apply(state,C.ai(state,2,gameRandom));
    return state;
  }
  const claiming = () => g.phase === "claim";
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
    striking = null;
    GamesBoardCover.setBusy(false);
    s.match = g;
    if (s === session) render();
  }
  GamesBoardCover.attach(session, game, () => {
    if (s !== session || s.completed) return;
    clearTimeout(timer);
    if (isCovered(C.actor(g))) reset();
    render();
  });
  // Seat 3 is the grey neutral army in a two-team match. The array is shared with the table, so set it before drawing.
  colors[2] = teams === 2 ? "#8d939c" : "#ab84e9";
  const holder = i => teams === 2 && i === 2 ? "Neutral" : player(i);
  table = islesTable(colors,select,fallback,C.id);
  lifetime.observe($,{childList:true});

  function reset() {
    from = to = amount = count = keep = trading = notice = undefined;
  }
  function act(move) {
    if (s !== session || unseen() || GamesBoardBeat.holding(s)) return;
    const prepared = C.prepare(g,move,gameRandom);
    past = g;
    g = autoDeploy(C.apply(g,prepared));
    s.step++;
    report(move);
    reset();
    if (["claim","place","deploy","fortify"].includes(move.type)) sfx("hop");
    const battled = !!(prepared.attack || prepared.rolls);
    if (battled) {
      if (g.phase === "attack" && g.armies[g.last.from] > 1 &&
          g.owners[g.last.to] !== g.current) {
        from = g.last.from;
        to = g.last.to;
      }
      busy = !document.body.matches(".low-power,.reduced-motion") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!busy) sound(g.last.killed ? "hit" : "miss");
    }
    s.match = busy ? past : g;
    GamesBoardCover.setBusy(busy);
    render();
    if (busy) fight(prepared);
    else if (g.phase !== "over") after(move,past,battled);
  }
  // What the move did, in words. The next team starts once everyone has read it.
  let taken = [];
  // What touched each team, for its own phone, and the team whose land was last attacked.
  const heard = tidings();
  let foe = g.battle ? g.owners[g.battle.to] : null;
  function report(move) {
    const p = past.current, r = g.last, fought = r && r !== past.last;
    if (g.battle) foe = g.owners[g.battle.to];
    else if (fought) foe = past.owners[r.to];
    else if (move.type !== "advance") foe = null;
    const line = g.log[0] !== past.log[0] && g.log[0];
    if (line || move.type === "place") heard.add(p, line ? [named(line)] : []);
    if (!fought || foe === p || foe >= teams) return;
    const lost = r.blitz ? r.blitz.killed : r.killed, fell = g.owners[r.to] !== foe;
    heard.add(foe, [holder(p) + " attacked " + name(r.to) + (fell ? " and took it from you" : lost ? ". You held it, but lost " + armies(lost) : ". You held it and lost nothing")]);
  }
  function after(move, before, battled) {
    const p = before.current, last = g.last, news = battled ? conquest(before) : null, lines = [];
    const next = () => { if (!news) wonder(); }, done = () => { render(); next(); };
    const took = battled && g.owners[last.to] !== before.owners[last.to];
    if (took) {
      taken.push(name(last.to));
      lines.push(holder(p) + " took " + name(last.to) + " from " + holder(before.owners[last.to]) + "!");
    } else if (battled && move.type === "blitz") lines.push(name(last.to) + " held out. " + holder(p) + " lost " + armies(last.lost) + ".");
    if (news) lines.push(news[0] + " " + news[1] + ".");
    const over = g.current !== p && !["claim","setup"].includes(before.phase);
    if (over) {
      lines.push(taken.length ? "Took " + (taken.length > 4 ? taken.length + " lands" : taken.length > 1 ? taken.slice(0,-1).join(", ") + " and " + taken.at(-1) : taken[0]) + (before.conquered ? ", and drew a card." : ".") : "No new lands this turn.");
      if (move.type === "fortify") lines.push("Moved " + armies(move.amount) + " to " + name(move.to) + ".");
      taken = [];
    }
    const told = GamesBoardBeat.play({ session, size:news ? "big" : over ? "turn" : "short", who:holder(p) + " · " + C.owned(g,p).length + " lands", color:colors[p], icon:news ? "👑" : took ? "⚔️" : "",
      lines, next:over ? holder(g.current) + ", place your armies!" : "", nextColor:colors[g.current], done });
    if (told) return render();
    if (news) GamesBoardParty.callout(...news,colors[p],{ms:2200});
    next();
  }
  // Between actions, something may happen to the world itself.
  function wonder() {
    const event = C.surprise(g,gameRandom);
    if (!event) return;
    clearTimeout(timer);
    const before = g, told = C.tale(g,event), changes = C.effect(g,event).map(([i,n,owner]) => ({ id:i, change:n-g.armies[i], turned:owner !== g.owners[i] }));
    const good = ["aid","harvest","rally"].includes(event.kind), color = good ? "#7dffb0" : ["revolt","treaty"].includes(event.kind) ? "#ffd36b" : "#ff7a55";
    const still = document.body.matches(".low-power,.reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    past = before;
    // The match moves on at once, so a page that closes during the scene resumes after it.
    // A match that it ends keeps its last position until then, because a finished match cannot be continued.
    g = C.apply(g,event);
    s.match = g.phase === "over" ? before : g;
    s.step++;
    reset();
    striking = { title:told.title, text:named(told.text), lands:changes.map(c => c.id) };
    heard.add(-1,[],i => changes.some(c => before.owners[c.id] === i || g.owners[c.id] === i) ? striking.title + " " + striking.text : "");
    GamesBoardCover.setBusy(true);
    render();
    const at = ["harvest","winter","rally"].includes(event.kind) ? changes[0].id : event.at, banner = document.createElement("div");
    banner.className = "ri-event" + (still ? " still" : "") + (table.north(striking.lands) ? " low" : "");
    banner.style.setProperty("--tint",color);
    banner.setAttribute("role","status");
    banner.append(make("b",striking.title),make("span",striking.text));
    $.querySelector(".ri-stage").append(banner);
    // One land comes in close. A whole continent is seen from above.
    table.zoom?.(changes.length < 9 ? at : undefined);
    sfx(good ? "set" : "sink");
    const began = performance.now(), HIT = still ? 0 : 900, END = still ? 3600 : 4600;
    let landed = false;
    const frame = () => {
      if (s !== session || !striking) return;
      const t = performance.now()-began;
      if (t >= END) {
        striking = null;
        s.match = g;
        GamesBoardCover.setBusy(false);
        table.strike(null);
        table.zoom?.();
        return render();
      }
      if (t >= HIT && !landed) {
        landed = true;
        table.update(g,undefined,undefined,[],changes.map(c => c.id),color);
        if (!good) sfx("boom");
      }
      if (t >= HIT) table.strike(changes,at,color,still ? 1 : Math.min(1,(t-HIT)/1500));
      // The numbers stand still once they have landed, and a slow TV can rest.
      if (still || t-HIT > 1600) setTimeout(frame,END-t);
      else requestAnimationFrame(frame);
    };
    frame();
  }
  const make = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
  // Show the dice over the map. The map and the scores keep the old numbers until the scene ends.
  function fight(move) {
    const { from:a, to:b } = g.last, before = past, side = i => ({ name:holder(before.owners[i]), land:name(i), color:colors[before.owners[i]], armies:before.armies[i] });
    const rounds = (move.rolls || [move]).map(r => C.combat(r.attack,r.defence));
    const done = () => {
      if (!busy) return;
      busy = false;
      s.match = g;
      GamesBoardCover.setBusy(false);
      if (s !== session) return;
      render();
      if (g.phase !== "over") after(move,before,true);
    };
    islesBattle.play($.querySelector(".ri-stage"),side(a),side(b),rounds,{ taken:g.owners[b] !== before.owners[b],
      brisk:s.solo && before.current === 1, alive:() => s === session, sound:name => ["hit","miss"].includes(name) ? sound(name) : sfx(name) }).then(done,done);
  }
  // Losing the last land, or closing a continent, is news for the whole room.
  function conquest(before) {
    const p = before.current, held = (state,i) => C.owned(state,i).length, all = (state,c) => c.ids.every(i => state.owners[i] === p);
    const out = before.hands.findIndex((_,i) => i !== p && held(before,i) && !held(g,i));
    const realm = C.continents.find(c => all(g,c) && !all(before,c));
    if (out < 0 && !realm) return null;
    sfx("set");
    return out >= 0 ? [player(out)+" is out!","Swept off the map by "+player(p)] : [realm.name+"!",player(p)+" holds it all for +"+realm.bonus+" a turn"];
  }
  // Each phone has its own map, orders and cards. It sends whole orders, and the rules check every one.
  companion = {
    session,
    together:() => setup(),
    open(p) {
      if (unseen() || GamesBoardBeat.holding(s) || playsAsBot(p) || g.phase === "over" || p >= g.hands.length) return [];
      if (setup()) return g.reserve[p] ? ["deploy","auto"] : [];
      if (claiming()) return p === g.current ? ["claim","claimAll"] : [];
      if (p !== C.actor(g)) return [];
      return { reinforce:["place","trade"], attack:["aim","attack","blitz","cease"], defend:["defend"], advance:["advance"],
        fortify:["aim","fortify","end"] }[g.phase];
    },
    act(p, kind, value) {
      if (!Array.isArray(value) || !this.open(p).includes(kind)) return;
      if (kind === "aim") {
        const [a,b] = value, reach = g.owners[a] !== p ? [] : g.phase === "attack" ? C.enemies(g,a) : C.connected(g,a);
        reset();
        if (reach.length) from = a;
        if (reach.includes(b)) to = b;
        return render();
      }
      const [step,...n] = value;
      // Teams deploy at the same time, so only later orders belong to one exact step.
      if (!setup() && step !== s.step) return;
      try {
        if (kind === "place") {
          const moves = [];
          for (let i=0; i<n.length; i+=2) moves.push({type:"place",to:n[i],amount:n[i+1]});
          // Try the whole order first, so a bad one changes nothing.
          moves.reduce(C.apply,g);
          const last = moves.pop();
          g = s.match = moves.reduce(C.apply,g);
          if (last) act(last);
        } else act({
          deploy:() => ({type:"deploy",seat:p,places:n}),
          auto:() => ({...C.ai({...g,current:p},2,gameRandom),seat:p}),
          claim:() => ({type:"claim",to:n[0]}),
          claimAll:() => ({type:"claimAll"}),
          blitz:() => ({type:"blitz",from:n[0],to:n[1],keep:n[2] || 1}),
          trade:() => ({type:"trade",set:n.slice(0,3),to:n[3]}),
          attack:() => ({type:"attack",from:n[0],to:n[1],count:n[2]}),
          defend:() => ({type:"defend",count:n[0]}),
          advance:() => ({type:"advance",amount:n[0]}),
          cease:() => ({type:"cease"}),
          fortify:() => ({type:"fortify",from:n[0],to:n[1],amount:n[2]}),
          end:() => ({type:"end"}),
        }[kind]());
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        broadcast();
      }
    },
    view(p) {
      const at = unseen() ? past : g, r = g.last, land = i => C.owned(at,i);
      // A battle is for the two teams in it. Everyone else has the map, which shows who holds what.
      const b = at.battle || (busy || at.phase === "advance" ? r : null), fighting = p === at.current || p === foe;
      const touched = striking && striking.lands.some(i => past.owners[i] === p || g.owners[i] === p);
      return { kind:"isles", map:C.id, step:s.step, seat:p, busy, quick:!!at.quick, phase:at.phase, mine:this.open(p).length > 0, out:!claiming() && !land(p).length,
        current:at.current, round:at.round, limit:at.limit, owners:at.owners, armies:at.armies,
        colors, names:colors.map((_,i) => i < teams || i === teams && teams === 2 ? holder(i) : ""),
        reserve:at.reserve[p], waiting:at.reserve.flatMap((n,i) => n ? [holder(i)] : []), pool:at.pool, forced:at.forced, matched:at.matched, conquered:at.conquered,
        hand:at.hands[p], tradeValue:C.tradeValue(at.trades), aim:p === at.current || at.owners[to] === p ? [from,to].filter(i => i !== undefined) : [],
        battle:b && fighting ? [b.from,b.to] : [], dice:at.battle?.count || 0,
        last:fighting && !busy && r && ["attack","advance"].includes(at.phase) ? { attack:r.attack, defence:r.defence, lost:r.lost, killed:r.killed, blitz:r.blitz || null } : null,
        news:heard.of(p), attacked:p !== at.current && p === foe, event:striking && !touched ? { title:"News from far away", text:"It does not touch your lands.", lands:[] } : striking && { title:striking.title, text:striking.text, lands:striking.lands },
        mission:claiming() || setup() ? null : missionFor(p,at),
        players:at.hands.map((hand,i) => ({ name:holder(i), lands:land(i).length, armies:land(i).reduce((sum,j) => sum + at.armies[j],0),
          income:land(i).length ? C.reinforcements(at,i) : 0, cards:hand.length })) };
    },
  };
  function choices() {
    if (auto() || unseen() || mandatory() || trading) return [];
    if (claiming()) return C.open(g);
    if (placing()) return own();
    if (!["attack","fortify"].includes(g.phase)) return [];
    const targets = i => g.phase === "attack" ? C.enemies(g,i) : C.connected(g,i);
    return from == null ? own().filter(i => g.armies[i]>1 && targets(i).length) : targets(from);
  }
  function select(i) {
    if (s !== session || auto() || unseen() || trading) return;
    notice = undefined;
    const about = () => name(i) + (g.owners[i] < 0 ? " · Unclaimed" : " · " + holder(g.owners[i]) + " · " + armies(g.armies[i]));
    if (remote()) notice = about();
    else if (!choices().includes(i)) {
      if (from != null && i === from) reset();
      else if (g.phase === "attack" && g.owners[i] === g.current && g.armies[i]>1 && C.enemies(g,i).length) {
        reset();
        from = i;
      } else notice = about();
    } else if (claiming()) return act({type:"claim",to:i});
    else if (setup()) return act({type:"deploy",places:[i]});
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
    return '<div class="ri-list">' + options.map(i => btn(name(i)+(g.armies[i] ? " · "+g.armies[i] : ""),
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
    const cards = hand().map(i => btn((trading.includes(i) ? "✓ " : "") + islesCard(i,C),() => {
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
    const pct = Math.round(C.odds(attack,defence).hit*100), fall = Math.round(C.conquest(g.armies[a],g.armies[b])*100);
    const prompt = defending ? player(g.current)+" rolls "+attack+(attack === 1 ? " die" : " dice")+". You win every tie." :
      "One roll: "+pct+"% to beat at least one army.";
    if (!defending) {
      const allowBlitz = C.canBlitz(g,b);
      // Holding armies back is a choice for bigger forces.
      const spare = g.armies[a], stops = [["All in",1],...(spare > 4 ? [["Keep 3",3]] : []),...(spare > 7 ? [["Keep half",Math.ceil(spare/2)]] : [])];
      keep = stops.some(([,n]) => n === keep) ? keep : 1;
      return ["Attack "+name(b)+"?",prompt,matchup(a,b) +
        `<div class="ri-chance" style="--win:${fall}%"><i></i><b>${fall}% to take it</b></div>` +
        (allowBlitz ? btn("⚔ Auto-attack",() => act({type:"blitz",from:a,to:b,keep}),"ri-blitz") +
          (stops.length > 1 ? '<div class="ri-adjust">'+stops.map(([label,n]) => btn(label,() => { keep = n; render(); },n === keep ? "ri-selected" : "")).join("")+"</div>" : "") : "") +
        command("Roll once · "+max+(max === 1 ? " die" : " dice"),{type:"attack",from:a,to:b,count:max},true) + back()];
    }
    const dice = Array.from({length:max},(_,i) => btn(i ? (i+1)+" dice" : "1 die",
      () => { count = i+1; render(); },i+1 === count ? "ri-selected" : "")).join("");
    return ["Defend "+name(b),prompt,matchup(a,b) +
      (max>1 ? '<div class="ri-adjust">'+dice+'</div>' : "") +
      command("Defend with " + count + (count === 1 ? " die" : " dice"),{type:"defend",count},true)];
  }
  const matchup = (a,b) => '<div class="ri-duel">' + [a,b].map(i =>
    `<div style="--team:${colors[g.owners[i]]}"><b>${name(i)}</b><span>${armies(g.armies[i])}</span></div>`
  ).join("<strong>→</strong>") + "</div>";
  // While a team plays on its phone, this panel tells the room what is going on.
  function watchPanel() {
    const who = player(C.actor(g)), attacking = g.phase === "attack";
    const swap = "<div data-tv>" + btn("Use this screen instead",() => { hereFor.add(C.actor(g)); render(); }) + "</div>";
    if (setup()) return ["Place your armies","Everyone places at the same time.",
      '<div class="ri-waits">' + g.reserve.map((n,p) => `<div style="--team:${colors[p]}"><b>${player(p)}</b><span>${n ? n + " to place" : "Ready"}</span></div>`).join("") + "</div>" + swap];
    if (claiming()) return [who+" is choosing","One country at a time, until the world is shared out.",swap];
    if (g.phase === "defend") return [who+" defends",player(g.current)+" attacks with "+g.battle.count+(g.battle.count === 1 ? " die." : " dice."),matchup(g.battle.from,g.battle.to) + swap];
    if (g.phase === "advance") return [name(g.last.to)+" taken",who+" is moving armies in.",matchup(g.last.from,g.last.to) + swap];
    if (mandatory()) return [who+" must trade cards","Nobody may keep five.",swap];
    if (g.phase === "reinforce") return [who+" has "+armies(g.pool),"Step 1 of 3. Adding armies to their own lands.",swap];
    if (to != null) return [(attacking ? "Attack " : "Move to ")+name(to)+"?",attacking ?
      Math.round(C.odds(C.attackDice(g,from),C.defenceDice(g,to)).hit*100)+"% chance the defender loses an army." : "This ends the turn.",matchup(from,to) + swap];
    return [who+(attacking ? " is attacking" : " may move armies"),from != null ? "From "+name(from)+"." : attacking ? "Step 2 of 3. Any land with two or more armies can attack a neighbour." : "Step 3 of 3. One move between their own lands, then the turn ends.",swap];
  }
  function panelContent() {
    if (striking) return [striking.title,striking.text,""];
    if (busy) return ["Rolling dice",name(g.last.from)+" → "+name(g.last.to),""];
    if (auto()) return [isCovered(C.actor(g)) ? "Computer covering " + player(C.actor(g)) : "The computer is thinking",{ claim:"Picking its next country.", attack:"Looking for a weak border.", fortify:"Tidying up its lines." }[g.phase] || "Placing its armies.",""];
    if (remote()) return watchPanel();
    if (trading) return tradePanel();
    if (claiming()) return ["Claim a country","Pick any bare country on the map. Whole " + C.realm.toLowerCase() + "s earn bonus armies every turn.",
      btn("🎲 Deal out the rest",() => act({type:"claimAll"})) + list(C.open(g))];
    if (setup()) return ["Place your armies","Pick one of your countries to add an army, or let the computer place them all.",
      btn("Auto-deploy "+available(),() => act(C.ai(g,prefs.skill,gameRandom)),"primary") + list(own())];
    if (g.phase === "reinforce") {
      const trade = (!g.forced || mandatory()) && C.sets(hand()).length ? btn("Trade cards · +"+C.tradeValue(g.trades),() => {
        reset(); trading = []; render();
      },mandatory() ? "primary" : "") : "";
      if (mandatory()) return ["Trade required","Trade sets until you have fewer than five cards.",trade];
      if (to == null) return [armies(g.pool)+" to place",g.forced ? "Place your trade bonus before attacking again." : "Pick your countries to add armies." + income(),trade + list(own())];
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
    if (from != null) return ["From "+name(from),attacking ? "Its enemies are lit up. Pick one." :
      "Pick a country you can reach through your own land.",list(options) + back()];
    return [attacking ? "Pick an attacker" : "Move armies, or end your turn",options.length ?
      (attacking ? "Pick one of your lit countries, then an enemy next to it. Attack as often as you like, or finish." : "Move armies once from one of your countries to another, or end your turn.") :
      "No moves left.",(attacking ? command(g.conquered ? "Finish attacks · Draw card" : "Finish attacks",{type:"cease"}) :
      command("End turn",{type:"end"},true)) + list(options)];
  }

  // Where this turn's armies come from.
  function income() {
    const lands = own().length, bonus = C.continents.filter(c => C.controls(g,c,g.current));
    return `<span class="ri-income"><span>${lands} countries <b>+${Math.max(3,Math.floor(lands/3))}</b></span>${bonus.map(c => `<span>${c.name} <b>+${c.bonus}</b></span>`).join("")}</span>`;
  }
  // The question in the banner, so the room always knows what is being asked.
  function question() {
    const who = auto() || remote() ? player(turn) : "", at = unseen() ? past : g;
    if (striking) return striking.title;
    if (busy) return name(g.last.from)+" attacks "+name(g.last.to);
    if (claiming()) return who ? who+" is choosing a country" : "Which country do you want?";
    if (setup()) return remote() ? "Everyone is placing armies" : who ? who+" is placing armies" : "Where should your armies start?";
    if (at.phase === "reinforce") return who ? who+" is reinforcing" : mandatory() ? "Trade in a set of cards" : to != null ? "How many for "+name(to)+"?" : "Which countries do you want to reinforce?";
    if (at.phase === "defend") return who ? who+" must defend "+name(g.battle.to) : "How will you defend "+name(g.battle.to)+"?";
    if (at.phase === "advance") return who ? who+" took "+name(g.last.to) : "How many armies move in?";
    if (at.phase === "fortify") return who ? who+" may move armies" : from == null ? "Move armies, or end your turn?" : "Where should they go?";
    return who ? who+" is attacking" : from == null ? "Where will you attack from?" : to == null ? "Who will "+name(from)+" attack?" : "Attack "+name(to)+"?";
  }
  // The lands to light up on the map.
  function spotlit() {
    if (striking) return striking.lands;
    if (busy) return [g.last.from,g.last.to];
    if (g.phase === "defend") return [g.battle.from,g.battle.to];
    if (g.phase === "advance") return [g.last.from,g.last.to];
    if (claiming()) return auto() ? own() : C.open(g);
    if (setup() && remote()) return [];
    if (from != null) return to != null ? [from,to] : [from,...choices()];
    return own();
  }
  // A new phase sweeps across the map, so nobody misses the change.
  function announce() {
    const key = g.current+"/"+stage()+"/"+g.round;
    if (unseen() || key === announced || g.phase === "defend") return;
    const first = !announced;
    announced = key;
    if (document.body.matches(".reduced-motion,.low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches || s.solo && g.current === 1 && stage() !== "reinforce" || first && s.step > 0) return;
    const { label, icon } = PHASES[stage()], sweep = document.createElement("div");
    sweep.className = "ri-sweep";
    sweep.innerHTML = `<b>${icon} ${setup() ? "Deploy" : label}</b><span>${setup() && remote() ? "Everyone at once" : player(g.current)}${g.phase === "reinforce" ? " · "+armies(g.pool) : ""}</span>`;
    sweep.onanimationend = e => { if (e.target === sweep) sweep.remove(); };
    setTimeout(() => sweep.remove(),1800);
    $.querySelector(".ri-stage").append(sweep);
  }
  function continentsPanel() {
    const at = unseen() ? past : g;
    return `<section class="ri-realms"><div class="ri-kicker">${C.realm}s <span>Bonus a turn</span></div><div>${C.continents.map(c => {
      const mine = c.ids.filter(i => at.owners[i] === turn).length;
      return `<div class="${mine === c.ids.length ? "ri-whole" : ""}" style="--share:${mine/c.ids.length*100}%"><span>${c.name}</span><b>+${c.bonus}</b><i></i><small>${mine}/${c.ids.length}</small></div>`;
    }).join("")}</div></section>`;
  }

  function ledger(p) {
    const at = unseen() ? past : g, land = C.owned(at,p), total = land.reduce((n,i) => n+at.armies[i],0);
    const stats = claiming() ? land.length+" claimed" : land.length ? land.length+(land.length===1 ? " land · " : " lands · ")+armies(total) : "Eliminated";
    const share = C.territories.length;
    return `<div class="ri-team ${p===turn ? "ri-active" : ""}" style="--team:${colors[p]}">
      <b>${holder(p)}</b><span>${stats}</span>
      <strong>${p === g.hands.length ? "Holds" : land.length ? "+"+C.reinforcements(at,p) : "–"}</strong><i class="ri-share" style="--share:${land.length/share*100}%"></i></div>`;
  }
  function cardsPanel() {
    const cards = g.hands[turn];
    if (onPhone(turn) || isCovered(turn)) return `<section class="ri-hand"><div class="ri-kicker">${player(turn)} holds ${cards.length}${cards.length === 1 ? " card" : " cards"}
      <span>Next set +${C.tradeValue(g.trades)}</span></div></section>`;
    return `<section class="ri-hand"><div class="ri-kicker">Hand · ${cards.length}
      <span>Next set +${C.tradeValue(g.trades)}</span></div>
      <div>${cards.map(i => {
        const card = C.cards[i];
        const icon = {Anchor:"⚓︎", Crown:"♛", Star:"★", Wild:"✦"}[card.suit];
        return `<div title="${islesCard(i,C)}"><b>${icon}</b>${card.territory == null ? "Wild" : name(card.territory)}</div>`;
      }).join("") || "<small>Conquer a territory to draw one card this turn.</small>"}</div></section>`;
  }
  // One team's own mission, in words, for that team alone.
  function missionFor(p,at = g) {
    const m = C.mission(at,p);
    return m && { text:named(m.text), progress:m.left !== undefined ? m.left + (m.left === 1 ? " land" : " lands") + " to go" : m.done + " of " + m.total, done:m.total ? m.done/m.total : 0, lands:m.ids };
  }
  // Teams with a phone read theirs there. A team at this screen asks to see it, and hides it again.
  function missionPanel() {
    if (!g.missions || claiming() || setup() || unseen() || auto() || g.phase === "defend" || remote()) return "";
    const m = missionFor(g.current);
    return `<section class="ri-hand ri-mission"><div class="ri-kicker">Secret mission <span>${peeking ? m.progress : player(g.current)+" only"}</span></div>
      ${peeking ? "<p>"+m.text+"</p>" : ""}${btn(peeking ? "Hide it" : s.solo ? "Show my mission" : "🤫 Everyone else, look away",() => { peeking = !peeking; render(); })}</section>`;
  }
  function results() {
    const r = g.last;
    if (!r || busy || stage() !== "attack") return "";
    const side = (title,roll,loss) => `<div><span>${title}</span>${roll.map(n => "<b>"+n+"</b>").join("")}
      <em>${loss ? "−"+loss : "–"}</em></div>`;
    if (r.blitz) return `<section class="ri-result"><div class="ri-kicker">Auto-attack <span>${name(r.to)}</span></div>
      <p>${r.blitz.rounds} ${r.blitz.rounds === 1 ? "roll" : "rolls"} · attackers lost ${r.blitz.lost}, defenders lost ${r.blitz.killed}</p></section>`;
    return `<section class="ri-result"><div class="ri-kicker">Last roll <span>${name(r.to)}</span></div>
      ${side("Attack",r.attack,r.lost)}${side("Defence",r.defence,r.killed)}</section>`;
  }
  function render() {
    clearTimeout(timer);
    actions = [];
    turn = C.actor(g);
    if (g.current !== lastTurn) { lastTurn = g.current; hereFor.clear(); peeking = false; }
    score = g.hands.map((_,i) => C.owned(g,i).length);
    if (g.phase === "over" && !unseen()) {
      const dominated = g.hands.filter((_,i) => C.owned(g,i).length > 0).length === 1;
      if (g.winner !== undefined && !dominated) {
        score = score.map((_,i) => Number(i === g.winner));
        return finish("<small>Secret mission complete: " + named(C.mission(g,g.winner).text) + "</small>" + row(g.missions.map((_,i) =>
          `<b class="ri-told" style="--team:${colors[i]}">${player(i)} · ${C.owned(g,i).length} lands<small>${named(C.mission(g,i).text)}</small></b>`).join("")),true);
      }
      const line = dominated ? (Math.max(...score) === C.territories.length ? "World domination · All " + C.territories.length + " territories" : "World domination · All rivals defeated")
        : "Most territories after " + g.round + " rounds";
      return finish("<small>" + line + "</small>");
    }
    const [title,hint,controls] = panelContent();
    const now = stage(), { tint, icon } = PHASES[now];
    // A turn is three numbered steps. The ones behind are ticked. Claiming and deploying happen once, before the first turn.
    const order = ["reinforce","attack","fortify"];
    const steps = claiming() || setup() ? `<span class="ri-current" style="--tint:${tint}"><i>${icon}</i>${setup() ? "Deploy" : "Claim"}</span>` : order.map((key,n) =>
      `<span class="${key === now ? "ri-current" : n < order.indexOf(now) ? "ri-done" : ""}" style="--tint:${PHASES[key].tint}"><i>${n < order.indexOf(now) ? "✓" : n+1}</i>${PHASES[key].label}</span>`).join("");
    const left = !unseen() && placing() && !(remote() && setup()) ? available() : claiming() ? C.open(g).length : 0;
    const focus = g.battle || (busy || g.phase === "advance" ? g.last : {from,to});
    const camera = table.zoom ? btn("Overview",() => table.zoom()) +
      btn("Close up",() => table.zoom(focus.to ?? focus.from ?? own()[0])) : "Flat map";
    draw(`<section class="ri-game" data-phase="${now}" style="--team:${colors[turn]};--tint:${tint}">
      <aside class="ri-rail">
        <div class="ri-kicker">Round ${g.round}${g.limit ? " / "+g.limit : ""} <span>${g.missions ? "Secret missions" : g.limit ? "Most territories" : "World domination"}</span></div>
        <section class="ri-orders"><div class="ri-kicker">${remote() && setup() ? "Everyone" : player(turn)}</div>
          <h2>${title}</h2><div class="ri-prompt" aria-live="polite">${hint}${notice ? "<br>"+notice : ""}</div>
          <div class="ri-controls">${controls}</div></section>
        ${missionPanel()}${results()}${continentsPanel()}${claiming() || setup() ? "" : cardsPanel()}
        ${g.log.length ? '<div class="ri-log">'+g.log.slice(0,2).map(line => named(safeText(line))).join("<br>")+"</div>" : ""}
      </aside>
      <div class="ri-board">
        <div class="ri-banner"><div class="ri-steps">${steps}</div>
          <h2><i>${icon}</i>${question()}</h2>${left ? `<strong>${left}<small>${claiming() ? "to claim" : "to place"}</small></strong>` : ""}
          <div class="ri-tools" data-tv>${camera}</div></div>
        <div class="ri-stage"></div>
        <div class="ri-ledger">${[...g.hands.keys(), ...(teams === 2 ? [2] : [])].map(ledger).join("")}</div>
      </div>
    </section>`);
    table.canvas.setAttribute("aria-label","Map of "+C.title+". Select a territory on the map or in the controls.");
    $.querySelector(".ri-stage").append(table.canvas);
    $.querySelector(".ri-orders .ri-duel ~ .primary")?.focus({preventScroll:true});
    const options = unseen() || auto() || remote() ? [] : choices();
    table.update(unseen() ? past : g,focus.from,focus.to,options,spotlit(),tint);
    const buttons = [...$.querySelectorAll(".ri-list button")];
    const mark = button => table.highlight(options[buttons.indexOf(button)]);
    for (const button of buttons) {
      button.onfocus = button.onpointerenter = () => mark(button);
      button.onblur = () => mark(null);
      button.onpointerleave = () => mark(document.activeElement);
    }
    if (buttons.includes(document.activeElement)) mark(document.activeElement);
    announce();
    if (GamesBoardBeat.holding(s)) return;
    const hold = unseen() || setup() ? 0 : coverWait(C.actor(g));
    const deployBot = setup() ? g.reserve.findIndex((n, p) => n > 0 && playsAsBot(p)) : -1;
    if (!unseen() && deployBot >= 0) timer = setTimeout(() => {
      if (s === session && setup() && g.reserve[deployBot] > 0 && playsAsBot(deployBot))
        act({ ...C.ai({ ...g, current:deployBot }, prefs.skill, gameRandom), seat:deployBot });
    }, 620);
    else if (!unseen() && auto()) timer = setTimeout(() => { if (s === session) act(C.ai(g,prefs.skill,gameRandom)); },hold + (claiming() ? 260 : GamesBoardBeat.think(620,1200)));
  }
  render();
}
