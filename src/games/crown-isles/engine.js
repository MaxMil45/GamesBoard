// State contains only plain data. The caller supplies shuffled orders and rolls.
// The rules read everything about the map from its data, so each map gets its own set. See the end of this file.
globalThis.RiskyIslesRules = data => {
  const { territories, continents, seaLinks, cards, startingArmies, evenStart, tradeValues, tradeIncrement } = data;
  const ids = territories.map(t => t.id);
  const between = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const site = x => between(x,0,ids.length-1);
  const owned = (g,p = g.current) => ids.filter(i => g.owners[i] === p);
  const enemies = (g,i) => territories[i].neighbours.filter(j => g.owners[i] !== g.owners[j]);
  const border = (g,i) => enemies(g,i).length > 0;
  // Two-team matches add a neutral army, seated one past the last team. It never takes a turn and always defends with every die it may roll.
  const neutralSeat = g => g.hands.length === 2 ? 2 : -1;
  const neutral = (g,i) => g.owners[i] === neutralSeat(g);
  const actor = g => g.phase === "defend" ? g.owners[g.battle.to] : g.current;
  const controls = (g,c,p) => c.ids.every(i => g.owners[i] === p);
  const permutation = (a,n) => Array.isArray(a) && a.length === n && new Set(a).size === n &&
    a.every(i => between(i,0,n-1));
  // The way a ship sails between two lands: from garrison to garrison, by any waypoints on the crossing.
  function route(a,b) {
    const link = seaLinks.find(([x,y]) => x === a && y === b || x === b && y === a), way = link ? link.slice(2) : [];
    return [territories[a].center, ...(link?.[0] === b ? way.reverse() : way), territories[b].center];
  }
  function check(ok) {
    if (!ok) throw new RangeError("Illegal Risky Isles action");
  }
  // rules.draft: teams pick their lands in turns instead of being dealt them.
  // rules.wild: now and then the world itself takes a hand. See surprise().
  // rules.even: later teams start with a few more armies, because moving first is worth so much.
  // rules.quick: defenders always roll every die they may, so an attack never waits for them.
  function create(count, limit = 0, deal = ids, deck = cards.map((_,i) => i), { draft = false, quick = false, wild = false, even = false, missions = null } = {}) {
    check(between(count,2,4) && between(limit,0,1000) && permutation(deal,ids.length) &&
      permutation(deck,cards.length));
    const seats = count === 2 ? 3 : count, owners = [], reserve = Array.from({length:count},(_,i) => startingArmies[count] + (even ? evenStart[count][i] : 0));
    const armies = ids.map(() => 1);
    deal.forEach((id,i) => {
      const seat = i % seats;
      owners[id] = seat;
      if (seat === count) return;
      if (draft) { owners[id] = -1; armies[id] = 0; }
      else reserve[seat]--;
    });
    // The neutral army spreads its own starting force evenly over its territories.
    if (count === 2) deal.filter((_,i) => i % seats === 2).forEach((id,k,list) =>
      armies[id] = Math.floor(startingArmies[2]/list.length) + (k < startingArmies[2] % list.length ? 1 : 0));
    return { map:data.id, current:0, phase:draft ? "claim" : "setup", quick, round:1, limit, owners, armies, reserve,
      hands:reserve.map(() => []), deck:deck.slice(), discard:[], trades:0, pool:0,
      conquered:false, forced:false, battle:null, last:null, log:[], ...(wild ? { wild:{ calm:0 } } : {}), ...(even ? { even:true } : {}), ...(missions ? { missions:missions.map(m => ({ ...m })) } : {}) };
  }

  // Secret missions, for a match that asked for them. Each team has one, and the first to finish its own wins.
  // They are kept in the match, so whoever draws the screen must show a team only its own.
  const share = part => Math.round(ids.length*part);
  // Two teams begin with a third of the map each, so they need more of it. On the world map: 24 and 18 lands, or 28 and 23 for two.
  const many = n => share(n === 2 ? .67 : .57), strong = n => share(n === 2 ? .55 : .43);
  const pairs = continents.flatMap((a,i) => continents.slice(i+1).map((b,k) => [i,i+1+k])).filter(pair => {
    const size = pair.reduce((sum,i) => sum+continents[i].ids.length,0)/ids.length;
    return size >= .29 && size <= .45;
  });
  function dealMissions(count,random) {
    const pick = list => list.splice(Math.floor(random()*list.length),1)[0], holds = pairs.slice();
    const plain = [{ kind:"lands", count:many(count) },{ kind:"strong", count:strong(count) }];
    const targets = count > 2 ? Array.from({length:count},(_,i) => i) : [];
    return Array.from({length:count},(_,p) => {
      const rivals = targets.filter(t => t !== p), roll = random();
      if (roll < .3 && rivals.length) {
        const team = pick(rivals);
        targets.splice(targets.indexOf(team),1);
        return { kind:"defeat", team };
      }
      return roll < .45 && plain.length ? pick(plain) : { kind:"hold", ids:pick(holds) };
    });
  }
  const validMission = (m,p,n) => !!m && (m.kind === "lands" || m.kind === "strong" ? between(m.count,1,ids.length) :
    m.kind === "defeat" ? n > 2 && between(m.team,0,n-1) && m.team !== p :
    m.kind === "hold" && Array.isArray(m.ids) && m.ids.length === 2 && m.ids[0] !== m.ids[1] && m.ids.every(i => between(i,0,continents.length-1)));
  // A mission in words, and how far along it is. Teams are T1 to T4, as they are in the log.
  function mission(g,p) {
    const m = g.missions?.[p];
    if (!m) return null;
    const mine = owned(g,p), of = (done,total) => ({ done:Math.min(done,total), total, met:done >= total });
    if (m.kind === "hold") {
      const [a,b] = m.ids.map(i => continents[i]), need = [...a.ids,...b.ids];
      return { text:"Hold all of " + a.name + " and " + b.name + ".", ...of(need.filter(i => g.owners[i] === p).length,need.length), ids:need };
    }
    if (m.kind === "strong") return { text:"Hold " + m.count + " lands with at least 2 armies in each.", ...of(mine.filter(i => g.armies[i] > 1).length,m.count), ids:[] };
    if (m.kind === "lands") return { text:"Hold " + m.count + " lands.", ...of(mine.length,m.count), ids:[] };
    const left = owned(g,m.team);
    return { text:"Knock T" + (m.team+1) + " out of the match yourself.", left:left.length, met:!left.length, ids:left };
  }

  function reinforcements(g,p = g.current) {
    const base = Math.max(3, Math.floor(owned(g,p).length/3));
    return base + continents.reduce((sum,c) => sum + (controls(g,c,p) ? c.bonus : 0),0);
  }
  function connected(g,from,to) {
    if (!site(from) || g.owners[from] !== g.current) return [];
    const paths = new Map([[from,[from]]]);
    for (const [i,path] of paths) for (const j of territories[i].neighbours) {
      if (g.owners[j] !== g.current || paths.has(j)) continue;
      if (j === to) return [...path,j];
      paths.set(j,[...path,j]);
    }
    return to == null ? [...paths.keys()].slice(1) : [];
  }
  function tradeValue(n) {
    return tradeValues[n] ?? tradeValues.at(-1) + (n - tradeValues.length + 1) * tradeIncrement;
  }
  function validSet(set) {
    if (!Array.isArray(set) || set.length !== 3 || new Set(set).size !== 3 ||
        set.some(i => !between(i,0,cards.length-1))) return false;
    const suits = set.map(i => cards[i].suit).filter(s => s !== "Wild");
    return new Set(suits).size === 1 || new Set(suits).size === suits.length;
  }
  function sets(hand) {
    const result = [];
    for (let i=0; i<hand.length; i++) for (let j=i+1; j<hand.length; j++)
      for (let k=j+1; k<hand.length; k++) {
        const set = [hand[i],hand[j],hand[k]];
        if (validSet(set)) result.push(set);
      }
    return result;
  }
  // The two extra armies for a card showing your own land come once a turn, however many sets you trade.
  function matches(g,set) {
    return g.matched ? [] : set.map(i => cards[i].territory).filter(i => g.owners[i] === g.current);
  }

  const dice = (a,n) => Array.isArray(a) && between(a.length,1,n) && a.every(d => between(d,1,6));
  function combat(attack,defence) {
    check(dice(attack,3) && dice(defence,2));
    const high = a => a.slice().sort((x,y) => y-x);
    const a = high(attack), d = high(defence);
    let lost = 0, killed = 0;
    for (let i=0; i<Math.min(a.length,d.length); i++) {
      if (a[i] > d[i]) killed++;
      else lost++;
    }
    return { attack:a, defence:d, lost, killed };
  }
  // Enumerate each dice combination once, shared by the HUD and computer players.
  const cache = new Map();
  function odds(a,d) {
    check(between(a,1,3) && between(d,1,2));
    const key = 10*a+d;
    if (!cache.has(key)) {
      let hits = 0, losses = 0, kills = 0;
      const total = 6**(a+d);
      for (let n=0; n<total; n++) {
        const roll = Array.from({length:a+d},(_,i) => 1+Math.floor(n/6**i)%6);
        const {lost,killed} = combat(roll.slice(0,a),roll.slice(a));
        if (killed) hits++;
        losses += lost;
        kills += killed;
      }
      cache.set(key,{ hit:hits/total, losses:losses/total, kills:kills/total });
    }
    return cache.get(key);
  }
  // The chance that rolling every die until one side runs out takes the land.
  const dists = new Map();
  function outcomes(x,y) {
    const key = 10*x+y;
    if (!dists.has(key)) {
      const ends = new Map(), total = 6**(x+y);
      const a2Max = x >= 2 ? 6 : 1, a3Max = x === 3 ? 6 : 1, d2Max = y === 2 ? 6 : 1;
      for (let a1=1; a1<=6; a1++)
        for (let a2=1; a2<=a2Max; a2++)
          for (let a3=1; a3<=a3Max; a3++) {
            let h1 = a1, h2 = 0;
            if (x >= 2) { if (a2 > h1) { h2 = h1; h1 = a2; } else h2 = a2; }
            if (x === 3) { if (a3 > h1) { h2 = h1; h1 = a3; } else if (a3 > h2) h2 = a3; }
            for (let d1=1; d1<=6; d1++)
              for (let d2=1; d2<=d2Max; d2++) {
                let b1 = d1, b2 = 0;
                if (y === 2) { if (d2 > b1) { b2 = b1; b1 = d2; } else b2 = d2; }
                let lost = 0, killed = 0;
                if (h1 > b1) killed++; else lost++;
                if (x >= 2 && y === 2) { if (h2 > b2) killed++; else lost++; }
                const end = lost*10+killed;
                ends.set(end,(ends.get(end) || 0)+1);
              }
          }
      dists.set(key,[...ends].map(([end,ways]) => [Math.floor(end/10),end%10,ways/total]));
    }
    return dists.get(key);
  }
  const chances = new Map();
  function conquest(a,d) {
    if (d < 1) return 1;
    if (a < 2) return 0;
    const key = `${a},${d}`;
    if (chances.has(key)) return chances.get(key);
    for (let i=2; i<=a; i++) {
      for (let j=1; j<=d; j++) {
        const k = `${i},${j}`;
        if (chances.has(k)) continue;
        let sum = 0;
        for (const [lost,killed,prob] of outcomes(Math.min(3,i-1),Math.min(2,j))) {
          const ni = i-lost, nj = j-killed;
          sum += prob * (nj < 1 ? 1 : ni < 2 ? 0 : chances.get(`${ni},${nj}`));
        }
        chances.set(k,sum);
      }
    }
    return chances.get(key);
  }
  const canBlitz = (g,to) => site(to) && (g.quick || neutral(g,to) || g.armies[to] === 1);
  const attackDice = (g,i) => Math.min(3,g.armies[i]-1);
  const defenceDice = (g,i) => Math.min(2,g.armies[i]);
  function legalAttack(g,from,to,count) {
    return site(from) && site(to) && g.owners[from] === g.current &&
      enemies(g,from).includes(to) && between(count,1,attackDice(g,from));
  }
  function begin(g) {
    g.phase = "reinforce";
    g.pool = reinforcements(g);
    g.conquered = false;
    delete g.matched;
  }
  function endTurn(g) {
    do {
      g.current = (g.current+1)%g.hands.length;
      if (!g.current && g.limit && g.round === g.limit) {
        g.phase = "over";
        return;
      }
      if (!g.current) g.round++;
    } while (!g.owners.includes(g.current));
    begin(g);
  }
  function resolve(g,attack,defence) {
    const {from,to,count} = g.battle;
    check(attack?.length === count && dice(defence,defenceDice(g,to)));
    const result = combat(attack,defence);
    g.last = { from, to, ...result };
    g.battle = null;
    g.phase = "attack";
    g.armies[from] -= result.lost;
    g.armies[to] -= result.killed;
    if (g.armies[to]) return;
    // Move the compulsory minimum now, so no save ever has an empty territory.
    const defeated = g.owners[to];
    g.owners[to] = g.current;
    g.armies[from] -= count;
    g.armies[to] = count;
    g.conquered = true;
    g.log.unshift("T" + (g.current+1) + " took " + territories[to].name);
    const hand = g.hands[g.current];
    if (defeated !== neutralSeat(g) && !g.owners.includes(defeated)) {
      hand.push(...g.hands[defeated]);
      g.hands[defeated] = [];
      g.log.unshift("T" + (defeated+1) + " eliminated");
      // Another team got there first, so whoever was after them now needs a wide empire instead.
      if (g.missions) g.missions = g.missions.map((m,i) => m.kind === "defeat" && m.team === defeated && i !== g.current ? { kind:"lands", count:many(g.hands.length) } : m);
      if (g.owners.every(p => p === g.current || p === neutralSeat(g))) {
        g.phase = "over";
        return;
      }
      g.forced = hand.length >= 6;
    }
    if (g.armies[from] > 1) g.phase = "advance";
    else if (g.forced) g.phase = "reinforce";
  }
  // Surprises, for a match that asked for them. They come between actions, never in a battle, and nobody is ever knocked out by one.
  const CALM = 12, CHANCE = .06;
  const TALES = {
    world:{ storm:["Volcano!","Great storm!","Earthquake!","Wildfire!","Flash flood!"], aid:["Help arrives!","Old friends turn up!","Secret supplies!"],
      harvest:["Golden harvest!","Market day!","Summer festival!"], desert:["Deserters!","Free ferry home!","Nobody paid them!"],
      revolt:["Uprising!","A change of heart!","The people decide!"], winter:["Hard winter!","Bad mushrooms!","The boots ran out!"],
      rally:["Volunteers!","Call to arms!","Farmers with forks!"], treaty:["Land swap!","A royal wedding!","The map was upside down!"] },
    lost:{ storm:["Kraken!","Cursed fog!","Volcano!","Dragon!","Giant wave!"], aid:["The lost fleet returns!","Friendly whales!","A ghost crew signs up!"],
      harvest:["Treasure tide!","Moon feast!","Magic beans!"], desert:["Mutiny!","Mermaids!","Rum shortage!"],
      revolt:["Uprising!","New flag, who dis?","The villagers decide!"], winter:["Ice spell!","Bad mushrooms!","Sleeping curse!"],
      rally:["Volunteers!","Hidden heroes!","The goblins join in!"], treaty:["Land swap!","A royal wedding!","The map was upside down!"] },
    orbit:{ storm:["Meteor strike!","Solar flare!","Rogue comet!","Space junk!","Gravity glitch!"], aid:["Supply ship!","Friendly aliens!","Spare robots!"],
      harvest:["Power surge!","Fresh space salad!","Clone day!"], desert:["Crew walkout!","Shore leave!","Airlock left open!"],
      revolt:["Docks rebel!","Robot revolt!","The crew decides!"], winter:["Heating failure!","Bad space noodles!","Oxygen bill!"],
      rally:["Volunteers!","Cadets report in!","Robots wake up!"], treaty:["Dock swap!","A space wedding!","Wrong coordinates!"] },
  };
  const teamsLeft = g => g.hands.flatMap((_,i) => g.owners.includes(i) ? [i] : []);
  const inOrder = g => teamsLeft(g).sort((a,b) => owned(g,a).length - owned(g,b).length || a-b);
  // What an event would do, as the lands it changes: [land, armies, owner]. Null when it cannot happen now.
  function effect(g,e) {
    if (!g.wild || !["reinforce","attack","fortify"].includes(g.phase)) return null;
    const keep = (i,armies) => [i,armies,g.owners[i]], [weakest] = inOrder(g), leader = inOrder(g).at(-1);
    if (e.kind === "storm" && site(e.at)) {
      const hit = [e.at,...territories[e.at].neighbours].filter(i => g.armies[i] > 1).map(i => keep(i,Math.ceil(g.armies[i]/2)));
      return hit.reduce((sum,[i,n]) => sum + g.armies[i]-n,0) > 2 ? hit : null;
    }
    if (e.kind === "aid" && site(e.at) && g.owners[e.at] === weakest && border(g,e.at) && owned(g,weakest).length < owned(g,leader).length)
      return [keep(e.at,g.armies[e.at] + Math.min(8,3+Math.floor(g.round/2)))];
    if (e.kind === "harvest" && between(e.at,0,continents.length-1)) return continents[e.at].ids.map(i => keep(i,g.armies[i]+1));
    if (e.kind === "desert" && site(e.at) && g.owners[e.at] < g.hands.length && g.armies[e.at] > 5 && g.armies[e.at] === Math.max(...g.armies.filter((_,i) => !neutral(g,i))))
      return [keep(e.at,g.armies[e.at]-Math.floor(g.armies[e.at]/3))];
    if (e.kind === "revolt" && site(e.at) && g.owners[e.at] === leader && owned(g,leader).length > owned(g,weakest).length+2 &&
        territories[e.at].neighbours.some(i => g.owners[i] === weakest)) return [[e.at,Math.ceil(g.armies[e.at]/2),weakest]];
    // A whole continent at once: big garrisons shrink, or lonely ones get company.
    if (e.kind === "winter" && between(e.at,0,continents.length-1)) {
      const hit = continents[e.at].ids.filter(i => g.armies[i] > 3).map(i => keep(i,g.armies[i]-Math.floor(g.armies[i]/4)));
      return hit.length > 1 ? hit : null;
    }
    if (e.kind === "rally" && between(e.at,0,continents.length-1)) {
      const hit = continents[e.at].ids.filter(i => g.armies[i] === 1).map(i => keep(i,3));
      return hit.length > 1 ? hit : null;
    }
    // Two neighbours change hands, armies and all. Nobody loses a land, and a whole continent is never split up.
    if (e.kind === "treaty" && site(e.at)) {
      const loose = i => !neutral(g,i) && !controls(g,continents[territories[i].continent],g.owners[i]);
      const other = loose(e.at) ? enemies(g,e.at).find(loose) : undefined;
      return other === undefined ? null : [[e.at,g.armies[e.at],g.owners[other]],[other,g.armies[other],g.owners[e.at]]];
    }
    return null;
  }
  const WIDE = ["harvest","winter","rally"];
  // The words that go with an event. Teams are T1 to T4, as they are in the log.
  function tale(g,e) {
    const words = TALES[data.id === "routes" ? "world" : data.id], [first,second] = effect(g,e) || [], team = i => neutral(g,i) ? "The neutral army" : "T" + (g.owners[i]+1);
    const place = WIDE.includes(e.kind) ? continents[e.at].name : territories[e.at].name;
    return { title:words[e.kind][e.at%words[e.kind].length], text:{
      storm:() => place + " and its neighbours lose half their armies",
      aid:() => team(e.at) + " gets " + (first[1]-g.armies[e.at]) + " new armies in " + place,
      harvest:() => "One more army for every land in " + place,
      desert:() => team(e.at) + " loses " + (g.armies[e.at]-first[1]) + " armies in " + place,
      revolt:() => place + " leaves " + team(e.at) + " and joins T" + (first[2]+1),
      winter:() => "Every land in " + place + " with 4 or more armies loses a quarter of them",
      rally:() => "Every land in " + place + " with one army gets 2 more",
      treaty:() => place + " goes to T" + (first[2]+1) + ", and " + territories[second[0]].name + " to T" + (second[2]+1),
    }[e.kind]() };
  }
  // Perhaps something happens. Quiet at first, then a small chance after every action.
  function surprise(g,random) {
    if (!g.wild || g.wild.calm < CALM || random() >= CHANCE) return null;
    const kinds = ["storm","storm","aid","harvest","desert","revolt","winter","rally","treaty"];
    while (kinds.length) {
      const kind = kinds.splice(Math.floor(random()*kinds.length),1)[0];
      const list = (WIDE.includes(kind) ? continents.map((_,i) => i) : ids).map(at => ({ type:"event",kind,at })).filter(e => effect(g,e));
      if (list.length) return list[Math.floor(random()*list.length)];
    }
    return null;
  }
  const open = g => ids.filter(i => g.owners[i] === -1);
  function settle(g,i) {
    g.owners[i] = g.current;
    g.armies[i] = 1;
    g.reserve[g.current]--;
    g.current = (g.current+1)%g.hands.length;
    if (open(g).length) return;
    g.phase = "setup";
    g.current = 0;
  }
  function apply(state,action) {
    const g = structuredClone(state);
    const { type, from, to, amount, count, set } = action;
    const p = g.current, hand = g.hands[p];
    switch (type) {
      case "claim":
        // One land each in turn. Every claim uses an army from the reserve.
        check(g.phase === "claim" && site(to) && g.owners[to] === -1);
        settle(g,to);
        break;
      case "claimAll":
        // Deal out whatever is left. The caller supplies the order.
        check(g.phase === "claim" && Array.isArray(action.order) && permutation(action.order.map(i => open(g).indexOf(i)),open(g).length));
        for (const i of action.order) settle(g,i);
        break;
      case "deploy": {
        // Teams take turns on a shared screen. On phones they all place at once, so a deployment may name its seat.
        const seat = action.seat ?? p;
        check(g.phase === "setup" && between(seat,0,g.hands.length-1) && Array.isArray(action.places) &&
          between(action.places.length,1,g.reserve[seat]) && action.places.every(i => site(i) && g.owners[i] === seat));
        for (const i of action.places) g.armies[i]++;
        g.reserve[seat] -= action.places.length;
        if (g.reserve.some(Boolean)) {
          if (seat === p) do g.current = (g.current+1)%g.hands.length;
          while (!g.reserve[g.current]);
        } else {
          g.current = 0;
          begin(g);
        }
        break;
      }
      case "trade": {
        check(g.phase === "reinforce" && validSet(set) && set.every(i => hand.includes(i)));
        check(!g.forced || hand.length >= 5);
        const options = matches(g,set);
        if (options.length) {
          check(options.includes(to));
          g.armies[to] += 2;
          g.matched = true;
        }
        g.hands[p] = hand.filter(i => !set.includes(i));
        g.discard.push(...set);
        const bonus = tradeValue(g.trades++);
        g.pool += bonus;
        g.log.unshift("T" + (p+1) + " traded for +" + bonus);
        break;
      }
      case "place":
        check(g.phase === "reinforce" && hand.length < 5 && site(to) &&
          g.owners[to] === p && between(amount,1,g.pool));
        g.armies[to] += amount;
        g.pool -= amount;
        if (!g.pool) {
          g.forced = false;
          g.phase = "attack";
        }
        break;
      case "attack":
        check(g.phase === "attack" && legalAttack(g,from,to,count));
        g.battle = {from,to,count};
        if (g.armies[to] === 1 || neutral(g,to) || g.quick) resolve(g,action.attack,action.defence);
        else g.phase = "defend";
        break;
      case "blitz": {
        // Every die, again and again, until the land falls or the attackers are down to `keep`.
        const {rolls, keep} = action, before = [g.armies[from],g.armies[to]], owner = g.owners[to];
        check(g.phase === "attack" && canBlitz(g,to) && between(keep,1,1000000) && Array.isArray(rolls) && rolls.length && g.armies[from] > keep);
        for (const roll of rolls) {
          check(g.phase === "attack" && g.owners[to] === owner && g.armies[from] > keep && legalAttack(g,from,to,attackDice(g,from)));
          g.battle = {from,to,count:attackDice(g,from)};
          resolve(g,roll.attack,roll.defence);
        }
        const fell = g.owners[to] !== owner;
        check(fell || g.armies[from] <= keep);
        g.last.blitz = { rounds:rolls.length, killed:fell ? before[1] : before[1]-g.armies[to],
          lost:rolls.reduce((sum,roll) => sum+combat(roll.attack,roll.defence).lost,0) };
        break;
      }
      case "defend":
        check(g.phase === "defend");
        resolve(g,action.attack,action.defence);
        break;
      case "advance": {
        const origin = g.last?.from;
        check(g.phase === "advance" && between(amount,0,g.armies[origin]-1));
        g.armies[origin] -= amount;
        g.armies[g.last.to] += amount;
        g.phase = g.forced ? "reinforce" : "attack";
        break;
      }
      case "cease":
        check(g.phase === "attack");
        if (g.conquered) {
          if (!g.deck.length) {
            check(Array.isArray(action.recycle) && action.recycle.length === g.discard.length &&
              new Set(action.recycle).size === g.discard.length && action.recycle.every(i => g.discard.includes(i)));
            g.deck = action.recycle.slice();
            g.discard = [];
          }
          hand.push(g.deck.pop());
          g.log.unshift("T" + (p+1) + " drew a card");
        }
        g.phase = "fortify";
        break;
      case "fortify":
        check(g.phase === "fortify" && connected(g,from).includes(to) &&
          between(amount,1,g.armies[from]-1));
        g.armies[from] -= amount;
        g.armies[to] += amount;
        g.log.unshift("T" + (p+1) + " moved " + amount + " to " + territories[to].name);
        endTurn(g);
        break;
      case "end":
        check(g.phase === "fortify");
        endTurn(g);
        break;
      case "event": {
        const changes = effect(g,action);
        check(changes);
        const { title, text } = tale(g,action);
        for (const [i,n,owner] of changes) {
          g.armies[i] = n;
          g.owners[i] = owner;
        }
        g.log.unshift(title + " " + text);
        g.wild.calm = -1;
        break;
      }
      default: check(false);
    }
    if (g.wild && !["claim","claimAll","deploy"].includes(type)) g.wild.calm++;
    // A mission counts the moment it is done, on that team's own turn, from round 2 on. Never while dice are out or a team still has armies to place.
    if (g.missions && g.round > 1 && !["claim","setup","defend"].includes(g.phase) && !(type === "place" && g.pool)) {
      const done = (g.phase === "over" || type === "event" ? [p] : [p,g.current]).find(i => g.owners.includes(i) && mission(g,i).met);
      if (done !== undefined) {
        g.phase = "over";
        g.winner = done;
      }
    }
    g.log.length = Math.min(g.log.length,4);
    return g;
  }

  // Take randomness only when the action is committed, never during previews.
  function prepare(g,move,random) {
    const roll = n => Array.from({length:n},() => 1+Math.floor(random()*6));
    if (move.type === "blitz") {
      check(canBlitz(g,move.to));
      let a = g.armies[move.from], d = g.armies[move.to];
      const rolls = [], keep = Math.max(1,move.keep ?? 1);
      while (d > 0 && a > keep) {
        const next = { attack:roll(Math.min(3,a-1)), defence:roll(Math.min(2,d)) }, {lost,killed} = combat(next.attack,next.defence);
        rolls.push(next);
        a -= lost;
        d -= killed;
      }
      return { ...move, keep, rolls };
    }
    if (move.type === "claimAll") {
      const order = open(g);
      for (let i=order.length-1; i>0; i--) {
        const j = Math.floor(random()*(i+1));
        [order[i],order[j]] = [order[j],order[i]];
      }
      return { ...move, order };
    }
    if (move.type === "attack" && (g.armies[move.to] === 1 || neutral(g,move.to) || g.quick))
      return { ...move, attack:roll(move.count), defence:roll(defenceDice(g,move.to)) };
    if (move.type === "defend") {
      check(between(move.count,1,defenceDice(g,g.battle.to)));
      return { ...move, attack:roll(g.battle.count), defence:roll(move.count) };
    }
    if (move.type === "cease" && g.conquered && !g.deck.length) {
      const recycle = g.discard.slice();
      for (let i=recycle.length-1; i>0; i--) {
        const j = Math.floor(random()*(i+1));
        [recycle[i],recycle[j]] = [recycle[j],recycle[i]];
      }
      return { ...move, recycle };
    }
    return move;
  }


  function ai(g,skill = 1,random = Math.random) {
    const tier = Math.max(0,Math.min(3,skill ?? 1));
    const p = g.current, hand = g.hands[p], mine = owned(g), nSeat = neutralSeat(g);
    const noise = [8.5,3.2,1.1,.1][tier];
    const region = i => continents[territories[i].continent];
    const rivalEnemies = i => enemies(g,i).filter(j => g.owners[j] !== nSeat);
    const maxThreat = i => Math.max(0,...enemies(g,i).map(j => g.owners[j] === nSeat ? (tier === 3 ? 0 : g.armies[j]*.3) : g.armies[j]));
    const heldContinents = continents.filter(c => controls(g,c,p));
    // Identify best continent to pursue for Experienced/Expert.
    const continentPlan = continents.map((c,idx) => {
      const ownCount = c.ids.filter(i => g.owners[i] === p).length;
      const missing = c.ids.length - ownCount;
      const enemyArmies = c.ids.reduce((s,i) => s + (g.owners[i] === p ? 0 : g.armies[i]),0);
      const reachable = ownCount > 0 && c.ids.some(i => g.owners[i] === p && enemies(g,i).some(j => territories[j].continent === idx));
      const score = missing === 0 ? 0 : !reachable ? -10 :
        (c.bonus * 3.5 + ownCount * .6) / (1 + missing * 1.4 + enemyArmies * .35) + (missing === 1 ? 4 : missing === 2 ? 1.5 : 0) +
          (g.missions?.[p].kind === "hold" && g.missions[p].ids.includes(idx) ? 5 : 0);
      return { idx, c, ownCount, missing, enemyArmies, reachable, score };
    });
    const targetCont = continentPlan.reduce((a,b) => b.score > a.score ? b : a, continentPlan[0]);
    const isBreakTarget = i => {
      const o = g.owners[i];
      return o >= 0 && o !== p && o !== nSeat && controls(g,region(i),o);
    };
    // Expert identifies weak rivals worth eliminating (especially holding 3-4 cards for a snowball trade cascade).
    const elimTargets = new Map();
    if (tier === 3) {
      for (let q=0; q<g.hands.length; q++) {
        if (q === p) continue;
        const lands = owned(g,q);
        if (!lands.length) continue;
        const cardsHeld = g.hands[q].length;
        if (lands.length <= 5 || (cardsHeld >= 3 && lands.length <= 7)) {
          const totalDef = lands.reduce((s,i) => s + g.armies[i],0);
          const bounty = cardsHeld * 5 + (cardsHeld + hand.length >= 5 ? 11 : 0) + (lands.length === 1 ? 6 : 0);
          elimTargets.set(q,{ lands, totalDef, bounty, cardsHeld });
        }
      }
    }
    // Lands this team's own secret mission needs. It never looks at anyone else's.
    const quest = new Set(tier && g.missions ? mission(g,p).ids : []), goal = tier && g.missions?.[p];
    const contValue = i => {
      if (tier === 0) return 0;
      return landValue(i) + (quest.has(i) ? [0,2,3,4][tier] : 0);
    };
    const landValue = i => {
      const c = region(i), missing = c.ids.filter(j => g.owners[j] !== p).length;
      const base = c.bonus / (1 + missing) ** 2 + (missing === 1 ? 3.2 : 0);
      if (tier === 1) return base * .45;
      const planBoost = targetCont.score > 0 && territories[i].continent === targetCont.idx ? (tier === 3 ? 3 : 2) : 0;
      return base * (tier === 3 ? 1.4 : 1.15) + planBoost;
    };
    function best(list,score) {
      let top = -Infinity, choice;
      for (const item of list) {
        const v = score(item) + random()*noise;
        if (v > top) { top = v; choice = item; }
      }
      return choice;
    }
    const front = mine.filter(i => border(g,i));
    const activeFront = front.length ? front : mine;
    const isChoke = i => {
      const c = region(i);
      return controls(g,c,p) && border(g,i);
    };
    const reinforceScore = i => {
      if (tier === 0) return Math.min(3,enemies(g,i).length) * .4;
      if (tier === 1) return contValue(i) + Math.min(4,maxThreat(i) - g.armies[i]) * .45 + Math.max(0,...enemies(g,i).map(j => contValue(j)));
      let s = 0;
      const es = enemies(g,i);
      // Breaking a rival-held continent is urgent.
      for (const j of es) {
        if (isBreakTarget(j)) s += (tier === 3 ? 8.5 : 5.5) + region(j).bonus * (tier === 3 ? 2.1 : 1.4) - g.armies[j] * .25;
      }
      // Completing our target continent.
      if (targetCont.score > 0) {
        const hitsTarget = es.some(j => territories[j].continent === targetCont.idx);
        if (hitsTarget) s += (tier === 3 ? 6 : 4) + targetCont.c.bonus * 1.3 + (targetCont.missing === 1 ? 5.5 : targetCont.missing === 2 ? 2.5 : 0);
      }
      // Guarding held continents from rival threats.
      if (isChoke(i)) {
        const rt = maxThreat(i);
        if (rt > 0) s += (rt >= g.armies[i] - 1 ? 7 : 2.2) + region(i).bonus * .9;
      }
      // Expert: elimination staging + 2P neutral avoidance.
      if (tier === 3) {
        for (const j of es) {
          const et = elimTargets.get(g.owners[j]);
          if (et) {
            const pSweep = conquest(g.armies[i] + g.pool, et.totalDef + Math.max(0,et.lands.length - 1));
            s += et.bounty * pSweep;
          }
        }
        if (nSeat >= 0) {
          const rEs = rivalEnemies(i);
          if (!rEs.length && !es.some(j => territories[j].continent === targetCont.idx)) s -= 9;
          else if (rEs.length) s += 3.5;
        }
      }
      // Stack concentration: build a strong offensive hammer rather than scattering.
      const bestTarget = Math.max(0,...es.map(j => (g.owners[j] === nSeat && tier === 3 ? 0 : 2) + contValue(j) - g.armies[j] * .25));
      s += bestTarget + Math.min(tier === 3 ? 8 : 4, g.armies[i] * (tier === 3 ? .75 : .5));
      const rt = maxThreat(i);
      if (rt > g.armies[i]) s += Math.min(3.5,(rt - g.armies[i]) * .4);
      return s;
    };

    switch (g.phase) {
      case "claim": {
        const free = open(g);
        if (tier === 0) return {type:"claim",to:best(free,() => 0)};
        const near = i => territories[i].neighbours.filter(j => g.owners[j] === p).length;
        const share = i => { const c = region(i); return c.ids.filter(j => g.owners[j] === p).length / c.ids.length; };
        const rivalMax = i => Math.max(...g.hands.map((_,q) => q === p ? 0 : region(i).ids.filter(j => g.owners[j] === q).length / region(i).ids.length));
        const contCompact = i => (12 - region(i).ids.length) * .45 + region(i).bonus * .4;
        return {type:"claim",to:best(free,i => share(i) * (tier >= 2 ? 10 : 6) + near(i) * (tier >= 2 ? 1.4 : .8) +
          rivalMax(i) * (tier >= 2 ? 6.5 : 2.5) + contCompact(i) * (tier >= 2 ? 1.2 : .4))};
      }
      case "setup": {
        const places = [], copy = structuredClone(g);
        if (tier === 0) {
          for (let n=0; n<g.reserve[p]; n++) {
            const i = best(mine,j => -copy.armies[j] * 1.2);
            places.push(i);
            copy.armies[i]++;
          }
          return {type:"deploy",places};
        }
        for (let n=0; n<g.reserve[p]; n++) {
          const i = best(activeFront,j => {
            if (tier === 1) return contValue(j) + Math.min(4,maxThreat(j) - copy.armies[j]) * .5 - copy.armies[j] * .7;
            const c = region(j);
            const inTarget = targetCont.score > 0 && (territories[j].continent === targetCont.idx ||
              enemies(g,j).some(k => territories[k].continent === targetCont.idx));
            const hitsRival = rivalEnemies(j).length > 0;
            const cap = tier === 3 ? 11 : 6;
            return (inTarget ? (tier === 3 ? 8 : 5) + c.bonus : 0) + (hitsRival ? (tier === 3 ? 5 : 2) : (nSeat >= 0 && tier === 3 ? -7 : 0)) +
              (copy.armies[j] < cap ? copy.armies[j] * (tier === 3 ? .55 : .3) : -copy.armies[j] * .6) + contValue(j);
          });
          places.push(i);
          copy.armies[i]++;
        }
        return {type:"deploy",places};
      }
      case "reinforce": {
        const options = sets(hand);
        let shouldTrade = false;
        if (options.length) {
          if (hand.length >= 5) shouldTrade = true;
          else if (!g.forced) {
            if (tier < 2) shouldTrade = true;
            else if (tier === 2) {
              shouldTrade = g.trades >= 4 || mine.length <= 7 || (hand.length === 4 && (tradeValue(g.trades) >= 10 || random() < .45));
            } else {
              const nextBonus = tradeValue(g.trades);
              const canKill = [...elimTargets.values()].some(et => et.cardsHeld >= 2 &&
                activeFront.some(i => enemies(g,i).some(j => et.lands.includes(j)) &&
                  conquest(g.armies[i] + g.pool + nextBonus, et.totalDef + Math.max(0,et.lands.length - 1)) >= .72));
              const canComplete = targetCont.score > 0 && targetCont.missing <= 2 &&
                activeFront.some(i => enemies(g,i).some(j => territories[j].continent === targetCont.idx) &&
                  conquest(g.armies[i] + g.pool + nextBonus, targetCont.enemyArmies + targetCont.missing - 1) >= .75 &&
                  conquest(g.armies[i] + g.pool, targetCont.enemyArmies + targetCont.missing - 1) < .68);
              const inDanger = mine.length <= 6 || (hand.length === 4 && nextBonus >= 12);
              shouldTrade = g.trades >= 5 || canKill || canComplete || inDanger;
            }
          }
        }
        if (shouldTrade) {
          const set = best(options,s => (matches(g,s).length ? 4 : 0) -
            s.filter(i => cards[i].suit === "Wild").length * (tier >= 2 ? 3 : 1));
          const m = matches(g,set);
          return {type:"trade",set,to:m.length ? best(m,reinforceScore) : undefined};
        }
        // A mission that wants two armies in every land is finished one lonely land at a time.
        const lonely = goal?.kind === "strong" && mine.length >= goal.count ? mine.filter(i => g.armies[i] === 1) : [];
        if (lonely.length) return {type:"place",to:lonely[0],amount:1};
        const to = best(tier === 0 ? mine : activeFront,reinforceScore);
        const amount = tier === 0 ? Math.min(g.pool,1 + Math.floor(random() * 2))
          : tier === 1 ? Math.min(g.pool,3)
          : tier === 2 ? Math.min(g.pool,Math.max(4,Math.ceil(g.pool * .6)))
          : g.pool > 6 && heldContinents.length ? Math.min(g.pool,Math.ceil(g.pool * .75)) : g.pool;
        return {type:"place",to,amount:Math.max(1,Math.min(g.pool,amount))};
      }
      case "attack": {
        const moves = [];
        for (const from of activeFront) {
          const count = attackDice(g,from);
          if (!count) continue;
          const a = g.armies[from];
          for (const to of enemies(g,from)) {
            const d = g.armies[to];
            const isNeutral = neutral(g,to);
            const defOwner = g.owners[to];
            if (tier === 0) {
              // Beginner: noisy, ignores continent/elimination strategy, makes erratic attacks.
              const edge = a - 1 - d;
              const {hit} = odds(count,defenceDice(g,to));
              const rating = edge * .4 + hit * 2;
              if (rating > (g.conquered ? 2.4 : .9) && (a >= 3 || !g.conquered))
                moves.push({type:"attack",from,to,count,rating,keep:Math.max(1,Math.min(a - 1,2))});
              continue;
            }
            if (tier === 1) {
              // Casual: local odds and army edge, mild continent awareness.
              const {hit,kills,losses} = odds(count,defenceDice(g,to));
              const edge = a - 1 - d;
              const finish = !isNeutral && owned(g,defOwner).length === 1;
              const rating = edge * .55 + (kills - losses) * 2.5 + hit + contValue(to) + (finish ? 2.5 : 0);
              if (rating > (g.conquered ? 1.9 : .35) && (count >= 2 || !g.conquered || finish))
                moves.push({type:"attack",from,to,count,rating,keep:3});
              continue;
            }
            if (tier === 2) {
              // Experienced: strategic continent completion/breaking with solid local odds (no conquest DP or neutral avoidance).
              const {hit,kills,losses} = odds(count,defenceDice(g,to));
              const edge = a - 1 - d;
              const breaksCont = isBreakTarget(to);
              const cont = region(to);
              const completesCont = cont.ids.filter(j => g.owners[j] !== p).length === 1;
              const isLast = !isNeutral && owned(g,defOwner).length === 1;
              const rating = edge * .6 + (kills - losses) * 3 + hit + contValue(to) +
                (breaksCont ? 4.5 + cont.bonus : 0) + (completesCont ? 4 + cont.bonus : 0) +
                (isLast ? 4 + (g.hands[defOwner]?.length ?? 0) * 1.5 : 0);
              const minRating = g.conquered ? 2.0 : .3;
              if (rating > minRating && (a > d || breaksCont || completesCont || isLast) && (count >= 2 || !g.conquered || isLast))
                moves.push({type:"attack",from,to,count,rating,keep:breaksCont || completesCont || isLast ? 1 : 2});
              continue;
            }
            // Expert (3): exact conquest(a, d) probability evaluation + continent chains + elimination chains + 2P neutral discipline.
            const pWin = conquest(a,d);
            const breaksCont = isBreakTarget(to);
            const cont = region(to);
            const contMissing = cont.ids.filter(j => g.owners[j] !== p).length;
            const completesCont = contMissing === 1;
            const advancesTarget = targetCont.score > 0 && territories[to].continent === targetCont.idx;
            const et = elimTargets.get(defOwner);
            const isLast = !isNeutral && owned(g,defOwner).length === 1;

            // Lower attack thresholds on high-value strategic targets, keep tight on low-value attrition.
            let minProb = g.conquered ? .66 : .48;
            if (breaksCont) minProb = Math.min(minProb, cont.bonus >= 5 ? .40 : .48);
            if (completesCont) minProb = Math.min(minProb, .46);
            if (quest.has(to)) minProb = Math.min(minProb, .50);
            if (isLast) minProb = Math.min(minProb, .40);
            else if (et && et.cardsHeld >= 3) {
              const pChain = conquest(a, et.totalDef + Math.max(0,et.lands.length - 1));
              if (pChain >= .60) minProb = Math.min(minProb, .44);
            }
            // Neutral-army awareness in 2P: avoid wasteful Neutral attacks unless completing a continent or grabbing a cheap card.
            if (isNeutral) {
              if (completesCont) minProb = .55;
              else if (advancesTarget && targetCont.missing <= 2 && targetCont.c.ids.every(j => g.owners[j] === p || g.owners[j] === nSeat)) minProb = .65;
              else if (!g.conquered && d === 1) minProb = .72;
              else if (!g.conquered && d === 2 && a >= 5) minProb = .84;
              else minProb = .99;
            }
            if (isChoke(from) && !breaksCont && !completesCont && !isLast && g.conquered) {
              const rt = maxThreat(from);
              if (rt > 0 && a - d < rt + 2) minProb = Math.max(minProb,.86);
            }
            if (pWin < minProb) continue;

            let rating = pWin * 7.5 + Math.min(6,(a - 1 - d) * .45);
            if (breaksCont) rating += 8 + cont.bonus * 2.1;
            if (completesCont) rating += 7.5 + cont.bonus * 1.9;
            else if (advancesTarget) rating += 2.8 + cont.bonus * .6 / contMissing;
            if (isLast) rating += 8 + (g.hands[defOwner]?.length ?? 0) * 5;
            else if (et) {
              const pChain = conquest(a, et.totalDef + Math.max(0,et.lands.length - 1));
              if (pChain >= .58) rating += et.bounty * pChain;
            }
            if (isNeutral) rating -= completesCont ? .5 : advancesTarget ? 2.5 : 7;
            else rating += 2.2;
            if (quest.has(to)) rating += 5;
            if (!g.conquered) rating += 2.4;
            const keep = breaksCont || completesCont || isLast || et ? 1 : (isChoke(from) && maxThreat(from) > 0 ? Math.min(a - 1,3) : 2);
            moves.push({type:"attack",from,to,count,rating,keep});
          }
        }
        const move = best(moves,m => m.rating);
        if (!move) return {type:"cease"};
        if (canBlitz(g,move.to) && move.count === 3 && g.armies[move.from] > move.keep &&
            (tier === 3 ? conquest(g.armies[move.from],g.armies[move.to]) >= .55 : g.armies[move.from] - 1 > g.armies[move.to]))
          return {type:"blitz",from:move.from,to:move.to,keep:move.keep};
        return {type:"attack",from:move.from,to:move.to,count:move.count};
      }
      case "defend": return {type:"defend",count:defenceDice(g,g.battle.to)};
      case "advance": {
        const {from,to} = g.last;
        const max = g.armies[from] - 1;
        if (max <= 0) return {type:"advance",amount:0};
        const fromBorder = border(g,from), toBorder = border(g,to);
        if (tier === 0) {
          return {type:"advance",amount:Math.floor(max * (toBorder ? .45 : .25))};
        }
        if (tier === 1) {
          const leave = fromBorder && controls(g,region(from),p) ? Math.min(Math.ceil(maxThreat(from)),3) : 1;
          return {type:"advance",amount:toBorder ? Math.max(0,Math.min(max,g.armies[from] - leave)) : 0};
        }
        if (!fromBorder && toBorder) return {type:"advance",amount:max};
        if (fromBorder && !toBorder) return {type:"advance",amount:0};
        if (!fromBorder && !toBorder) {
          if (tier < 3) return {type:"advance",amount:Math.floor(max * .5)};
          const distToBorder = start => {
            const seen = new Set([start]), q = [[start,0]];
            while (q.length) {
              const [cur,dist] = q.shift();
              if (border(g,cur)) return dist;
              for (const nb of territories[cur].neighbours) {
                if (g.owners[nb] === p && !seen.has(nb)) { seen.add(nb); q.push([nb,dist + 1]); }
              }
            }
            return 99;
          };
          return {type:"advance",amount:distToBorder(to) <= distToBorder(from) ? max : 0};
        }
        const fromThreat = rivalEnemies(from).length ? Math.ceil(maxThreat(from)) : 0;
        const toValue = reinforceScore(to), fromValue = reinforceScore(from);
        let keep = 1;
        if (isChoke(from) && fromThreat > 0) keep = Math.min(g.armies[from] - 1, Math.max(2, Math.min(fromThreat + 1, Math.floor(g.armies[from] * .45))));
        else if (fromValue > toValue + 3 && fromThreat > 1) keep = Math.min(g.armies[from] - 1, Math.floor(g.armies[from] * .5));
        return {type:"advance",amount:Math.max(0,Math.min(max,g.armies[from] - keep))};
      }
      case "fortify": {
        if (tier === 0) {
          if (random() > .25) return {type:"end"};
          const origins = mine.filter(i => g.armies[i] > 1 && !border(g,i));
          const from = best(origins,i => g.armies[i]);
          if (from === undefined) return {type:"end"};
          const dests = connected(g,from).filter(i => border(g,i));
          if (!dests.length) return {type:"end"};
          return {type:"fortify",from,to:best(dests,() => 0),amount:Math.max(1,Math.floor((g.armies[from] - 1) * .5))};
        }
        let bestMove = null, bestScore = -Infinity;
        for (const from of mine) {
          if (g.armies[from] <= 1) continue;
          const interior = !border(g,from);
          // Expert also shifts excess armies from safe borders to threatened chokes or offensive staging grounds.
          if (!interior && tier < 3) continue;
          const reach = connected(g,from).filter(i => border(g,i));
          if (!reach.length) continue;
          const fromThreat = maxThreat(from);
          const leave = interior ? 1 : (isChoke(from) && fromThreat > 0 ? Math.max(2, Math.ceil(fromThreat * .9)) : fromThreat > 0 ? Math.max(1, Math.min(g.armies[from] - 1, Math.ceil(fromThreat * .5))) : 1);
          const spare = g.armies[from] - leave;
          if (spare <= 0) continue;
          const fromNeed = interior ? -6 : reinforceScore(from);
          for (const to of reach) {
            const toNeed = reinforceScore(to);
            if (!interior && toNeed <= fromNeed + 2.0) continue;
            const s = (interior ? 10 : 0) + spare * 1.4 + (toNeed - fromNeed) * .9 + random() * noise;
            if (s > bestScore) { bestScore = s; bestMove = {type:"fortify",from,to,amount:spare}; }
          }
        }
        return bestMove || {type:"end"};
      }
    }
  }

  function valid(g,n) {
    const integer = x => between(x,0,1000000);
    const list = (a,size,fn) => Array.isArray(a) && a.length === size && a.every(fn);
    if (!g || (g.map ?? "world") !== data.id || !between(n,2,4) || !between(g.current,0,n-1) ||
        !["claim","setup","reinforce","attack","defend","advance","fortify"].includes(g.phase) ||
        !between(g.limit,0,1000) || !between(g.round,1,g.limit || 1000000) ||
        g.quick !== undefined && typeof g.quick !== "boolean" || g.matched !== undefined && g.matched !== true ||
        g.wild !== undefined && !integer(g.wild?.calm) || g.even !== undefined && g.even !== true ||
        g.missions !== undefined && !list(g.missions,n,(m,i) => validMission(m,i,n)) ||
        !list(g.owners,ids.length,x => between(x,g.phase === "claim" ? -1 : 0,n === 2 ? 2 : n-1)) ||
        g.phase !== "claim" && !g.owners.includes(g.current) || new Set(g.owners).size < 2 && g.phase !== "claim" ||
        !list(g.armies,ids.length,(x,i) => integer(x) && (x>0) === (g.owners[i] >= 0)) ||
        !list(g.reserve,n,integer) || !list(g.hands,n,Array.isArray) ||
        !Array.isArray(g.deck) || !Array.isArray(g.discard) ||
        !permutation([...g.deck,...g.discard,...g.hands.flat()],cards.length) ||
        !integer(g.trades) || !integer(g.pool) || typeof g.conquered !== "boolean" ||
        typeof g.forced !== "boolean" || !Array.isArray(g.log) || g.log.length > 4 ||
        !g.log.every(line => typeof line === "string" && line.length < 160)) return false;
    const b = g.battle, r = g.last, start = i => startingArmies[n] + (g.even ? evenStart[n][i] : 0);
    if (g.phase === "defend" ? (!b || !legalAttack(g,b.from,b.to,b.count) ||
        g.armies[b.to] < 2) : b !== null) return false;
    if (r !== null && (!site(r?.from) || !territories[r.from].neighbours.includes(r.to) ||
        !dice(r.attack,3) || !dice(r.defence,2) || !integer(r.lost) || !integer(r.killed))) return false;
    if (g.phase === "advance" && (!r || !g.conquered || g.owners[r.from] !== g.current ||
        g.owners[r.to] !== g.current || g.armies[r.from] < 2)) return false;
    if (g.phase === "claim") return open(g).length > 0 && !g.pool && !g.last && g.owners.every((p,i) => p < 0 || p === n || g.armies[i] === 1) &&
      g.reserve.every((x,i) => x + owned(g,i).length === start(i)) &&
      owned(g,0).length - owned(g,g.current).length === (g.current ? 1 : 0);
    if (g.phase === "setup") return g.reserve[g.current] > 0 && !g.pool && !g.last &&
      g.reserve.every((x,i) => owned(g,i).reduce((sum,j) => sum+g.armies[j],x) === start(i));
    return !g.reserve.some(Boolean) && (g.phase === "reinforce" ?
      g.pool > 0 || g.hands[g.current].length >= 5 : g.pool === 0);
  }
  return { ...data, route, create, apply, prepare, ai, valid, actor, connected, owned, enemies,
    reinforcements, controls, tradeValue, validSet, sets, matches, combat, odds, conquest, canBlitz, attackDice, defenceDice, open, effect, tale, surprise, dealMissions, mission };
};
// Every map with its rules. A match remembers its map, and one saved before there was a choice is on the world map.
globalThis.GamesBoardIsles = (() => {
  const maps = { world:RiskyIslesRules(RiskyIslesData), routes:RiskyIslesRules(RiskyIslesRoutes), lost:RiskyIslesRules(RiskyIslesLost), orbit:RiskyIslesRules(RiskyIslesOrbit) };
  const on = map => maps[map ?? "world"];
  // The outlines are separate files, loaded after the rules and only where a map is drawn.
  const chart = map => ({ world:"RiskyIslesMap", routes:"RiskyIslesMap", lost:"RiskyIslesLostMap", orbit:"RiskyIslesOrbitMap" })[map];
  return { ...maps.world, maps, on, chart:map => globalThis[chart(map ?? "world")], valid:(g,n) => Object.hasOwn(maps,g?.map ?? "world") && on(g.map).valid(g,n) };
})();
