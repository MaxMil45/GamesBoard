// State contains only plain data. The caller supplies shuffled orders and rolls.
globalThis.GamesBoardIsles = (() => {
  const { territories, continents, cards, startingArmies, tradeValues, tradeIncrement } = RiskyIslesData;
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
  function check(ok) {
    if (!ok) throw new RangeError("Illegal Risky Isles action");
  }
  // rules.draft: teams pick their lands in turns instead of being dealt them.
  // rules.quick: defenders always roll every die they may, so an attack never waits for them.
  function create(count, limit = 0, deal = ids, deck = cards.map((_,i) => i), { draft = false, quick = false } = {}) {
    check(between(count,2,4) && between(limit,0,1000) && permutation(deal,ids.length) &&
      permutation(deck,cards.length));
    const seats = count === 2 ? 3 : count, owners = [], reserve = Array(count).fill(startingArmies[count]);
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
    return { current:0, phase:draft ? "claim" : "setup", quick, round:1, limit, owners, armies, reserve,
      hands:reserve.map(() => []), deck:deck.slice(), discard:[], trades:0, pool:0,
      conquered:false, forced:false, battle:null, last:null, log:[] };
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
  function matches(g,set) {
    return set.map(i => cards[i].territory).filter(i => g.owners[i] === g.current);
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
  const chances = new Map();
  function conquest(a,d) {
    if (d < 1) return 1;
    if (a < 2) return 0;
    const key = a*1000+d;
    if (!chances.has(key)) {
      const x = Math.min(3,a-1), y = Math.min(2,d), total = 6**(x+y), ends = new Map();
      for (let n=0; n<total; n++) {
        const roll = Array.from({length:x+y},(_,i) => 1+Math.floor(n/6**i)%6);
        const {lost,killed} = combat(roll.slice(0,x),roll.slice(x));
        ends.set(lost*10+killed,(ends.get(lost*10+killed) || 0)+1);
      }
      let sum = 0;
      for (const [end,ways] of ends) sum += ways/total*conquest(a-Math.floor(end/10),d-end%10);
      chances.set(key,sum);
    }
    return chances.get(key);
  }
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
      if (g.owners.every(p => p === g.current || p === neutralSeat(g))) {
        g.phase = "over";
        return;
      }
      g.forced = hand.length >= 6;
    }
    if (g.armies[from] > 1) g.phase = "advance";
    else if (g.forced) g.phase = "reinforce";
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
        check(g.phase === "attack" && between(keep,1,1000000) && Array.isArray(rolls) && rolls.length && g.armies[from] > keep);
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
      default: check(false);
    }
    g.log.length = Math.min(g.log.length,4);
    return g;
  }

  // Take randomness only when the action is committed, never during previews.
  function prepare(g,move,random) {
    const roll = n => Array.from({length:n},() => 1+Math.floor(random()*6));
    if (move.type === "blitz") {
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


  function ai(g,skill,random = Math.random) {
    const p = g.current, hand = g.hands[p], mine = owned(g);
    const noise = [7,3,1,.25][skill];
    const region = i => continents[territories[i].continent];
    const pressure = i => Math.max(0,...enemies(g,i).map(j => g.armies[j]));
    const value = i => {
      const c = region(i), missing = c.ids.filter(j => g.owners[j] !== p).length;
      return c.bonus/(1+missing)**2 + (missing === 1 ? 3 : 0);
    };
    function best(list,score) {
      let top = -Infinity, choice;
      for (const item of list) {
        const v = score(item) + random()*noise;
        if (v > top) { top = v; choice = item; }
      }
      return choice;
    }
    const priority = i => value(i) + Math.min(4,pressure(i)-g.armies[i])*.6 +
      Math.max(0,...enemies(g,i).map(j => value(j)));
    const front = mine.filter(i => border(g,i));
    switch (g.phase) {
      case "claim": {
        // Finish continents that are nearly won, spoil a rival's, and stay close to home.
        const free = open(g), near = i => territories[i].neighbours.filter(j => g.owners[j] === p).length;
        const share = i => { const c = region(i); return c.ids.filter(j => g.owners[j] === p).length / c.ids.length; };
        const threat = i => Math.max(...g.hands.map((_,q) => q === p ? 0 : region(i).ids.filter(j => g.owners[j] === q).length / region(i).ids.length));
        return {type:"claim",to:best(free,i => share(i)*8 + near(i)*.9 + threat(i)*3 + (12-region(i).ids.length)*.35)};
      }
      case "setup": {
        const places = [], copy = structuredClone(g);
        for (let n=0; n<g.reserve[p]; n++) {
          const i = best(front,j => priority(j) - copy.armies[j]*.8);
          places.push(i);
          copy.armies[i]++;
        }
        return {type:"deploy",places};
      }
      case "reinforce": {
        const options = sets(hand);
        if (options.length && (hand.length >= 5 || (!g.forced && (skill < 2 || g.trades >= 4 ||
            mine.length < 7 || (hand.length === 4 && random() < .6))))) {
          const set = best(options,s => (matches(g,s).length ? 3 : 0) -
            s.filter(i => cards[i].suit === "Wild").length);
          return {type:"trade",set,to:best(matches(g,set),priority)};
        }
        const to = best(front,i => priority(i) + (g.pool >= 3 ? Math.min(3,g.armies[i]) : 0));
        return {type:"place",to,amount:Math.min(g.pool,skill > 1 ? 5 : 3)};
      }
      case "attack": {
        const moves = [];
        for (const from of front) for (const to of enemies(g,from)) {
          const count = attackDice(g,from);
          if (!count) continue;
          const {hit,kills,losses} = odds(count,defenceDice(g,to));
          const edge = g.armies[from]-1-g.armies[to];
          const finish = !neutral(g,to) && owned(g,g.owners[to]).length === 1;
          const reward = value(to) + (controls(g,region(to),g.owners[to]) ? 3 : 0) +
            (finish ? 3+(g.hands[g.owners[to]]?.length ?? 0) : 0);
          const rating = edge*.55 + (kills-losses)*3 + hit + reward;
          if (rating > (g.conquered ? 1.7 : .15) + skill*.12 && (count >= 2 || !g.conquered || finish))
            moves.push({type:"attack",from,to,count,rating});
        }
        const move = best(moves,m => m.rating);
        if (!move) return {type:"cease"};
        // With numbers on its side a computer presses on instead of rolling once at a time.
        return move.count === 3 && g.armies[move.from]-1 > g.armies[move.to] ? {type:"blitz",from:move.from,to:move.to,keep:3} : move;
      }
      case "defend": return {type:"defend",count:defenceDice(g,g.battle.to)};
      case "advance": {
        const {from,to} = g.last;
        const leave = border(g,from) && controls(g,region(from),p) ? Math.min(pressure(from),3) : 1;
        return {type:"advance",amount:border(g,to) ? Math.max(0,g.armies[from]-leave) : 0};
      }
      case "fortify": {
        const origins = mine.filter(i => g.armies[i]>1 && !border(g,i));
        const from = best(origins,i => g.armies[i]);
        if (from === undefined) return {type:"end"};
        const to = best(connected(g,from).filter(i => border(g,i)),priority);
        return {type:"fortify",from,to,amount:g.armies[from]-1};
      }
    }
  }

  function valid(g,n) {
    const integer = x => between(x,0,1000000);
    const list = (a,size,fn) => Array.isArray(a) && a.length === size && a.every(fn);
    if (!g || !between(n,2,4) || !between(g.current,0,n-1) ||
        !["claim","setup","reinforce","attack","defend","advance","fortify"].includes(g.phase) ||
        !between(g.limit,0,1000) || !between(g.round,1,g.limit || 1000000) ||
        g.quick !== undefined && typeof g.quick !== "boolean" ||
        !list(g.owners,ids.length,x => between(x,g.phase === "claim" ? -1 : 0,n === 2 ? 2 : n-1)) ||
        g.phase !== "claim" && !g.owners.includes(g.current) || new Set(g.owners).size < 2 && g.phase !== "claim" ||
        !list(g.armies,ids.length,(x,i) => integer(x) && (x>0) === (g.owners[i] >= 0)) ||
        !list(g.reserve,n,integer) || !list(g.hands,n,Array.isArray) ||
        !Array.isArray(g.deck) || !Array.isArray(g.discard) ||
        !permutation([...g.deck,...g.discard,...g.hands.flat()],cards.length) ||
        !integer(g.trades) || !integer(g.pool) || typeof g.conquered !== "boolean" ||
        typeof g.forced !== "boolean" || !Array.isArray(g.log) || g.log.length > 4 ||
        !g.log.every(line => typeof line === "string" && line.length < 160)) return false;
    const b = g.battle, r = g.last;
    if (g.phase === "defend" ? (!b || !legalAttack(g,b.from,b.to,b.count) ||
        g.armies[b.to] < 2) : b !== null) return false;
    if (r !== null && (!site(r?.from) || !territories[r.from].neighbours.includes(r.to) ||
        !dice(r.attack,3) || !dice(r.defence,2) || !integer(r.lost) || !integer(r.killed))) return false;
    if (g.phase === "advance" && (!r || !g.conquered || g.owners[r.from] !== g.current ||
        g.owners[r.to] !== g.current || g.armies[r.from] < 2)) return false;
    if (g.phase === "claim") return open(g).length > 0 && !g.pool && !g.last && g.owners.every((p,i) => p < 0 || p === n || g.armies[i] === 1) &&
      g.reserve.every((x,i) => x + owned(g,i).length === startingArmies[n]) &&
      owned(g,0).length - owned(g,g.current).length === (g.current ? 1 : 0);
    if (g.phase === "setup") return g.reserve[g.current] > 0 && !g.pool && !g.last &&
      g.reserve.every((x,i) => owned(g,i).reduce((sum,j) => sum+g.armies[j],x) === startingArmies[n]);
    return !g.reserve.some(Boolean) && (g.phase === "reinforce" ?
      g.pool > 0 || g.hands[g.current].length >= 5 : g.pool === 0);
  }
  return { ...RiskyIslesData, create, apply, prepare, ai, valid, actor, connected, owned, enemies,
    reinforcements, controls, tradeValue, validSet, sets, matches, combat, odds, conquest, attackDice, defenceDice, open };
})();
