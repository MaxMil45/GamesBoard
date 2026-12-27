// The Road of Life rules. The board and cards live in board-data.js. Saves hold only
// indexes and counts. apply() copies its input and takes the spinner result in the
// action, so the same actions always replay to the same game.
globalThis.GamesBoardRoad = (() => {
  const D = RoadOfLifeData;
  const { spaces, careers, houses, lanes, kinds, laneStart, route, loanUnit, loanRepay } = D;
  const phases = ["fork","career","spin","road","house","lawsuit","swap","retire","end"];
  const deckSizes = { action:D.actions.length, risky:D.risky.length };
  const degreeIds = careers.flatMap((c,i) => c.degree ? [i] : []);
  const plainIds = careers.flatMap((c,i) => c.degree ? [] : [i]);
  const check = ok => {
    if (!ok) throw new RangeError("Illegal Road of Life action");
  };
  const money = n => "£" + Math.abs(n).toLocaleString("en-GB");
  const name = i => "Team " + (i + 1);

  const salary = p => p.career === null ? 0 : careers[p.career].salary + p.raise;
  const sale = p => p.house === null ? 0 : Math.max(0, houses[p.house].sale + p.houseMod);
  const memories = p => p.moments.reduce((sum, id) => sum + D.moments[id].value, 0);
  const homeBonus = p => p.home ? p.home.bonus + p.home.arrival : 0;
  function breakdown(g, i) {
    const p = g.players[i];
    const parts = { cash:p.cash, house:sale(p), children:p.kids * D.childBonus, moments:memories(p),
      retirement:homeBonus(p), loans:-p.loans * loanRepay };
    return { ...parts, total:Object.values(parts).reduce((a,b) => a + b, 0) };
  }
  const worth = (g, i) => breakdown(g, i).total;
  const finalScores = g => g.players.map((_, i) => worth(g, i));
  const actor = g => g.current;
  const passengers = p => p.kids + (p.spouse ? 1 : 0);

  function create(count, order = {}) {
    check(Number.isInteger(count) && count >= 2 && count <= 4);
    const fresh = (key, ids) => order[key]?.slice() ?? ids;
    const players = Array.from({length:count}, () => ({ pos:0, cash:D.startCash, loans:0,
      career:null, raise:0, choice:null, started:false, kids:0, spouse:false,
      house:null, houseMod:0, moments:[], home:null }));
    return { players, current:0, round:1, phase:"fork", spin:1, retired:0, offer:null, card:null,
      decks:{ action:fresh("action", D.actions.map((_, i) => i)), risky:fresh("risky", D.risky.map((_, i) => i)),
        moment:fresh("moment", D.moments.map((_, i) => i)),
        degree:fresh("degree", degreeIds), plain:fresh("plain", plainIds), house:fresh("house", houses.map((_, i) => i)) },
      log:[] };
  }
  const log = (g, message) => {
    g.log = [...g.log.slice(-4), message];
  };
  const others = (g, id = g.current) => g.players.flatMap((p, i) => i !== id && !p.home ? [i] : []);

  // A team that cannot pay takes bank loans in blocks. Each is repaid with interest at the end.
  function pay(g, from, amount, to = -1) {
    const p = g.players[from];
    let borrowed = 0;
    while (p.cash < amount) {
      p.cash += loanUnit;
      p.loans++;
      borrowed++;
    }
    p.cash -= amount;
    if (to >= 0) g.players[to].cash += amount;
    if (borrowed) log(g, name(from) + " borrowed " + money(borrowed * loanUnit) + " from the bank");
  }
  function advance(g) {
    g.offer = null;
    if (g.players.every(p => p.home)) {
      g.phase = "over";
      return;
    }
    do {
      g.current = (g.current + 1) % g.players.length;
      if (!g.current) g.round++;
    } while (g.players[g.current].home);
    g.phase = g.players[g.current].started ? "spin" : "fork";
  }
  function deal(g, deck, count) {
    return g.decks[deck].splice(0, count);
  }
  function giveBack(g, deck, cards) {
    g.decks[deck].push(...cards);
  }

  function draw(g, deck, events) {
    const list = deck === "risky" ? D.risky : D.actions, p = g.players[g.current];
    const id = g.decks[deck].shift(), card = list[id];
    g.decks[deck].push(id);
    g.card = { deck, id };
    events.push({ deck, id });
    log(g, card.text);
    if (card.cash > 0) p.cash += card.cash;
    else if (card.cash < 0) pay(g, g.current, -card.cash);
    if (card.each) {
      for (const other of others(g)) {
        if (card.each > 0) pay(g, other, card.each, g.current);
        else pay(g, g.current, -card.each, other);
      }
    }
    if (card.house && p.house !== null) p.houseMod = Math.max(-houses[p.house].sale, p.houseMod + card.house);
    if (card.raise && p.career !== null) p.raise += card.raise;
  }
  function land(g, events) {
    const p = g.players[g.current], sp = spaces[p.pos];
    g.phase = "end";
    switch (sp.kind) {
      case "action": case "risky": return draw(g, sp.kind, events);
      case "moment": {
        // A memory is kept, so the pile can run out in a long match.
        const id = g.decks.moment.shift();
        if (id === undefined) return log(g, name(g.current) + " enjoyed a quiet day");
        p.moments.push(id);
        g.card = { deck:"moment", id };
        events.push({ deck:"moment", id });
        return log(g, D.moments[id].text);
      }
      case "baby": case "twins":
        p.kids += sp.kind === "baby" ? 1 : 2;
        return log(g, name(g.current) + (sp.kind === "baby" ? " welcomed a baby" : " welcomed twins"));
      case "lawsuit":
        if (others(g).length) g.phase = "lawsuit";
        return;
      case "trade":
        if (p.career !== null && others(g).some(i => g.players[i].career !== null)) g.phase = "swap";
        return;
      case "grad":
        g.offer = { kind:"career", deck:"degree", cards:deal(g, "degree", 2), after:"end" };
        g.phase = "career";
        return;
      case "marriage": {
        p.spouse = true;
        const guests = others(g);
        for (const other of guests) pay(g, other, D.giftPerTeam, g.current);
        return log(g, name(g.current) + " got married and received " + money(guests.length * D.giftPerTeam) + " in gifts");
      }
      case "house":
        g.offer = { kind:"house", cards:deal(g, "house", 3) };
        g.phase = "house";
        return;
      case "fork": g.phase = "road"; return;
      case "retire": g.phase = "retire"; return;
    }
  }
  function move(g, steps, events) {
    const p = g.players[g.current];
    for (let i = 0; i < steps; i++) {
      const here = spaces[p.pos];
      const to = here.next.length > 1 ? here.next.find(n => spaces[n].lane === p.choice) : here.next[0];
      check(to !== undefined);
      p.pos = to;
      events.push({ hop:to });
      const sp = spaces[to];
      if (sp.kind === "payday") {
        p.cash += salary(p);
        log(g, name(g.current) + " collected " + money(salary(p)) + " on Pay Day");
      }
      if (kinds[sp.kind].stop) break;
    }
    land(g, events);
  }

  function retireBonus(dest, spin) {
    const choice = D.retirement[dest];
    return choice.bonus ?? choice.spin.find(([upTo]) => spin <= upTo)[1];
  }
  function apply(state, action) {
    const g = structuredClone(state), events = [], id = g.current, p = g.players[id], { type } = action;
    check(g.phase !== "over" && phases.includes(g.phase));
    const target = (ok = () => true) => {
      check(others(g).includes(action.target) && ok(g.players[action.target]));
      return action.target;
    };
    switch (g.phase) {
      case "fork":
        check(type === "start" && ["college","career"].includes(action.lane));
        p.started = true;
        p.choice = action.lane;
        if (action.lane === "college") {
          p.loans += D.tuitionLoans;
          log(g, name(id) + " enrolled and borrowed " + money(D.tuitionLoans * loanUnit) + " for tuition");
          g.phase = "spin";
        } else {
          g.offer = { kind:"career", deck:"plain", cards:deal(g, "plain", 2), after:"spin" };
          g.phase = "career";
        }
        break;
      case "career": {
        const { cards, deck, after } = g.offer;
        check(type === "career" && cards.includes(action.card));
        p.career = action.card;
        giveBack(g, deck, cards.filter(c => c !== action.card));
        log(g, name(id) + " became " + (/^[AEIOU]/.test(careers[p.career].name) ? "an " : "a ") + careers[p.career].name + " on " + money(salary(p)));
        g.offer = null;
        g.phase = after;
        break;
      }
      case "spin":
        check(type === "spin" && Number.isInteger(action.spin) && action.spin >= 1 && action.spin <= 10);
        g.spin = action.spin;
        events.push({ spin:g.spin });
        log(g, name(id) + " spun " + g.spin);
        move(g, g.spin, events);
        break;
      case "road":
        check(type === "road" && lanes[spaces[p.pos].lane].next.includes(action.lane));
        p.choice = action.lane;
        log(g, name(id) + " took the " + lanes[action.lane].title.toLowerCase());
        g.phase = "end";
        break;
      case "house": {
        const { cards } = g.offer;
        check(type === "house" && cards.includes(action.card));
        const house = houses[action.card];
        pay(g, id, house.price);
        p.house = action.card;
        p.houseMod = 0;
        giveBack(g, "house", cards.filter(c => c !== action.card));
        log(g, name(id) + " bought the " + house.name.toLowerCase() + " for " + money(house.price));
        g.offer = null;
        g.phase = "end";
        break;
      }
      case "lawsuit": {
        check(type === "sue");
        const to = target();
        pay(g, to, D.lawsuit, id);
        log(g, name(id) + " won " + money(D.lawsuit) + " from " + name(to));
        g.phase = "end";
        break;
      }
      case "swap":
        if (type === "keep") log(g, name(id) + " kept their career");
        else {
          check(type === "swap");
          const to = target(o => o.career !== null), other = g.players[to];
          [p.career, other.career] = [other.career, p.career];
          [p.raise, other.raise] = [other.raise, p.raise];
          log(g, name(id) + " traded careers with " + name(to));
        }
        g.phase = "end";
        break;
      case "retire": {
        check(type === "retire" && [0, 1].includes(action.dest) &&
          (action.dest === 0 || (Number.isInteger(action.spin) && action.spin >= 1 && action.spin <= 10)));
        if (action.dest) {
          g.spin = action.spin;
          events.push({ spin:g.spin });
        }
        const home = spaces[laneStart[["meadow","summit"][action.dest]]];
        p.pos = home.id;
        events.push({ hop:home.id });
        p.home = { dest:action.dest, order:g.retired,
          bonus:retireBonus(action.dest, action.spin), arrival:D.arrivalBonus[Math.min(g.retired, D.arrivalBonus.length - 1)] };
        g.retired++;
        log(g, name(id) + " retired to " + D.retirement[action.dest].name + " for " + money(homeBonus(p)));
        g.phase = "end";
        break;
      }
      default:
        check(type === "end");
        advance(g);
    }
    if (g.phase === "end" && type !== "end") g.offer = null;
    return { state:g, events };
  }

  // Four AI skill levels: 0 Beginner, 1 Casual, 2 Experienced, 3 Expert.
  // Deterministic given state `g` (unless a custom `random` is passed) so replays match identically.
  function ai(g, skill = 1, random) {
    const tier = Math.max(0, Math.min(3, skill ?? 1));
    const id = g.current, p = g.players[id];
    let seed = (Math.imul(g.round + 1, 2654435761) ^ Math.imul(id + 3, 2246822519) ^
      Math.imul(p.pos + 7, 3266489917) ^ Math.imul(g.spin + 11, 668265263) ^ Math.imul(p.cash + 13, 374761393)) >>> 0;
    const rng = random || (() => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32));
    const rivals = g.players.flatMap((_, i) => i !== id ? [worth(g, i)] : []);
    const topRival = rivals.length ? Math.max(...rivals) : 0;
    const behind = topRival - worth(g, id);
    const remainingPayDays = (pos, choice) => {
      let cur = pos, count = 0;
      for (let guard = 0; guard < spaces.length; guard++) {
        const sp = spaces[cur];
        if (!sp.next.length) break;
        const next = sp.next.length > 1 ? (sp.next.find(n => spaces[n].lane === choice) ?? sp.next[0]) : sp.next[0];
        if (spaces[next].kind === "payday") count++;
        cur = next;
      }
      return count;
    };
    const houseNet = c => houses[c].sale - houses[c].price -
      Math.ceil(Math.max(0, houses[c].price - p.cash) / loanUnit) * (loanRepay - loanUnit);
    switch (g.phase) {
      case "fork": {
        // Both starts are worth the same, so the computer mixes them.
        return { type:"start", lane:rng() < .5 ? "college" : "career" };
      }
      case "career": {
        const sorted = [...g.offer.cards].sort((a, b) => careers[b].salary - careers[a].salary);
        const card = tier === 0 && sorted.length > 1 && rng() < .45 ? sorted[1] : sorted[0];
        return { type:"career", card };
      }
      case "road": {
        if (tier === 0) return { type:"road", lane:rng() < .5 ? "family" : "risky" };
        if (tier === 1) return { type:"road", lane:"family" };
        if (tier === 2) return { type:"road", lane:behind > 40000 ? "risky" : "family" };
        // Expert: dynamic EV comparing Family (babies + mild cards) vs Risky (shorter path for arrival bonus + higher mean risky cards, penalized if low cash risks 25% loans).
        const familyPay = remainingPayDays(laneStart.family, "family");
        const riskyPay = remainingPayDays(laneStart.risky, "risky");
        const payDiff = (riskyPay - familyPay) * salary(p);
        const cashRiskPenalty = p.cash < 20000 ? 6000 : p.cash < 35000 ? 2500 : 0;
        const arrivalEdge = g.players.some((q, i) => i !== id && !q.home && q.pos >= p.pos - 8) ? 7000 : 2000;
        // Family brings children and life moments; Risky brings bigger cards, a lawsuit, a career swap and a shorter road.
        const familyEV = 18000;
        const riskyEV = 18000 + payDiff + arrivalEdge - cashRiskPenalty + (behind > 25000 ? 8000 : behind < -50000 ? -10000 : 0);
        return { type:"road", lane:riskyEV > familyEV ? "risky" : "family" };
      }
      case "house": {
        if (tier === 0) {
          const cards = g.offer.cards;
          return { type:"house", card:cards[Math.floor(rng() * cards.length)] };
        }
        if (tier === 1) {
          const affordable = g.offer.cards.filter(c => houses[c].price <= p.cash);
          const pick = affordable.length
            ? [...affordable].sort((a, b) => houses[b].sale - houses[a].sale)[0]
            : [...g.offer.cards].sort((a, b) => houses[a].price - houses[b].price)[0];
          return { type:"house", card:pick };
        }
        if (tier === 2) {
          const best = [...g.offer.cards].sort((a, b) => houseNet(b) - houseNet(a) || houses[a].price - houses[b].price)[0];
          return { type:"house", card:best };
        }
        // Expert: exact net value + cash-buffer awareness (avoids leaving £0 cash when near-tied so future bills don't force 25% loans).
        const score = c => {
          const needed = Math.max(0, houses[c].price - p.cash);
          const loans = Math.ceil(needed / loanUnit);
          const cashAfter = p.cash + loans * loanUnit - houses[c].price;
          return houseNet(c) + Math.min(cashAfter, 15000) * .12;
        };
        const best = [...g.offer.cards].sort((a, b) => score(b) - score(a) || houses[a].price - houses[b].price)[0];
        return { type:"house", card:best };
      }
      case "lawsuit": {
        const list = others(g);
        if (tier === 0) return { type:"sue", target:list[Math.floor(rng() * list.length)] };
        if (tier === 1) return { type:"sue", target:[...list].sort((a, b) => g.players[b].cash - g.players[a].cash)[0] };
        if (tier === 2) return { type:"sue", target:[...list].sort((a, b) => worth(g, b) - worth(g, a))[0] };
        // Expert: target highest net worth rival, with extra priority when suing forces them into 25%-interest bank loans.
        const sueScore = i => {
          const forcedLoans = Math.ceil(Math.max(0, D.lawsuit - g.players[i].cash) / loanUnit);
          return worth(g, i) + forcedLoans * (loanRepay - loanUnit) * 3;
        };
        return { type:"sue", target:[...list].sort((a, b) => sueScore(b) - sueScore(a))[0] };
      }
      case "swap": {
        const candidates = others(g).filter(i => g.players[i].career !== null);
        if (!candidates.length) return { type:"keep" };
        if (tier === 0) {
          if (rng() < .4) return { type:"swap", target:candidates[Math.floor(rng() * candidates.length)] };
          return { type:"keep" };
        }
        if (tier === 1) {
          const best = [...candidates].sort((a, b) => salary(g.players[b]) - salary(g.players[a]))[0];
          return salary(g.players[best]) >= salary(p) + 4000 ? { type:"swap", target:best } : { type:"keep" };
        }
        if (tier === 2) {
          const best = [...candidates].sort((a, b) => salary(g.players[b]) - salary(g.players[a]))[0];
          return salary(g.players[best]) > salary(p) ? { type:"swap", target:best } : { type:"keep" };
        }
        // Expert: swap for any strictly higher salary, favoring taking the top career from the leading rival.
        const better = candidates.filter(i => salary(g.players[i]) > salary(p));
        if (!better.length) return { type:"keep" };
        const best = better.sort((a, b) =>
          (salary(g.players[b]) + (worth(g, b) >= topRival ? 3000 : 0)) -
          (salary(g.players[a]) + (worth(g, a) >= topRival ? 3000 : 0)) || worth(g, b) - worth(g, a))[0];
        return { type:"swap", target:best };
      }
      case "retire": {
        if (tier === 0) return { type:"retire", dest:rng() < .5 ? 0 : 1 };
        if (tier === 1) return { type:"retire", dest:0 };
        const arrival = D.arrivalBonus[Math.min(g.retired, D.arrivalBonus.length - 1)];
        const mySafe = worth(g, id) + D.retirement[0].bonus + arrival;
        if (tier === 2) {
          // Experienced: Summit Estate pays more on average unless comfortably ahead.
          const retiredRivals = g.players.flatMap((q, i) => i !== id && q.home ? [worth(g, i)] : []);
          const beatsRetired = !retiredRivals.length || mySafe > Math.max(...retiredRivals);
          const comfortableLead = beatsRetired && -behind > 50000;
          return { type:"retire", dest:comfortableLead ? 0 : 1 };
        }
        // Expert: game-theoretic retirement.
        const activeRivals = g.players.flatMap((q, i) => i !== id && !q.home ? [i] : []);
        const retiredRivals = g.players.flatMap((q, i) => i !== id && q.home ? [worth(g, i)] : []);
        const maxRetired = retiredRivals.length ? Math.max(...retiredRivals) : -Infinity;
        // If Meadow Cottage already loses to a retired rival, Summit Estate is strictly required.
        if (mySafe <= maxRetired) return { type:"retire", dest:1 };
        // If everyone else already retired and Meadow Cottage guarantees 1st place, lock it in!
        if (!activeRivals.length) return { type:"retire", dest:0 };
        // Estimate active rivals' expected final net worth.
        const nextArrival = D.arrivalBonus[Math.min(g.retired + 1, D.arrivalBonus.length - 1)];
        const maxExpected = Math.max(maxRetired, ...activeRivals.map(i => {
          const q = g.players[i];
          const days = remainingPayDays(q.pos, q.choice || "family");
          return worth(g, i) + days * salary(q) + 60000 + nextArrival;
        }));
        return { type:"retire", dest:mySafe - maxExpected > 35000 ? 0 : 1 };
      }
      case "end": return { type:"end" };
      default: return { type:"spin" };
    }
  }

  // Smooth the authored route and drop each lane's spaces evenly along it.
  function layout() {
    const result = new Array(spaces.length);
    for (const [lane, points] of Object.entries(route)) {
      const n = lanes[lane].spaces.length, first = laneStart[lane];
      if (points.length === 1) {
        result[first] = { x:points[0][0], z:points[0][1], angle:0 };
        continue;
      }
      const curve = [];
      let total = 0;
      for (let i = 0; i < points.length - 1; i++) {
        const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
        for (let t = 0; t < 1 + (i === points.length - 2 ? 1e-9 : 0); t += 1 / 20) {
          const at = k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
            (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
          const x = at(0), z = at(1), prev = curve[curve.length - 1];
          if (prev) total += Math.hypot(x - prev.x, z - prev.z);
          curve.push({ x, z, s:total });
        }
      }
      for (let k = 0; k < n; k++) {
        const s = total * (k + 1) / n;
        let j = 1;
        while (j < curve.length - 1 && curve[j].s < s) j++;
        const a = curve[j - 1], b = curve[j], f = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
        result[first + k] = { x:a.x + (b.x - a.x) * f, z:a.z + (b.z - a.z) * f, angle:Math.atan2(b.z - a.z, b.x - a.x) };
      }
    }
    result[0].angle = Math.atan2(result[laneStart.career].z - result[0].z, result[laneStart.career].x - result[0].x);
    return result;
  }

  function valid(g, count) {
    const int = (n, max = 1e9) => Number.isInteger(n) && n >= 0 && n < max;
    const list = (xs, n, fn) => Array.isArray(xs) && xs.length === n && xs.every(fn);
    const whole = (xs, ids) => Array.isArray(xs) && xs.length === ids.length && new Set(xs).size === xs.length &&
      xs.every(x => ids.includes(x));
    if (!g || !Number.isInteger(count) || count < 2 || count > 4 || !phases.includes(g.phase) ||
        !int(g.current, count) || !int(g.round) || !g.round || !int(g.spin, 11) || !g.spin ||
        !int(g.retired, count + 1) || !Array.isArray(g.log) || g.log.length > 5 ||
        !g.log.every(x => typeof x === "string" && x.length < 300) ||
        !list(g.players, count, p => p && int(p.pos, spaces.length) && int(p.cash) && int(p.loans, 400) &&
          (p.career === null || int(p.career, careers.length)) && int(p.raise, 1e6) &&
          (p.choice === null || Object.hasOwn(lanes, p.choice)) && typeof p.started === "boolean" &&
          Array.isArray(p.moments) && int(p.kids, 40) && typeof p.spouse === "boolean" && (p.house === null || int(p.house, houses.length)) &&
          Number.isInteger(p.houseMod) && Math.abs(p.houseMod) < 1e6 &&
          (!p.started ? p.pos === 0 && p.career === null && !p.home : true) &&
          (p.home === null || (spaces[p.pos].kind === "home" && spaces[p.pos].dest === p.home.dest &&
            int(p.home.order, count) && int(p.home.bonus) && int(p.home.arrival)))) ||
        g.players.filter(p => p.home).length !== g.retired || (g.players[g.current].home && g.phase !== "end")) return false;
    for (const key of ["career","house"]) {
      const held = g.players.map(p => p[key]).filter(x => x !== null);
      if (new Set(held).size !== held.length) return false;
    }
    for (const [key, size] of Object.entries(deckSizes)) {
      if (!whole(g.decks?.[key], Array.from({length:size}, (_, i) => i))) return false;
    }
    if (!whole([...(Array.isArray(g.decks?.moment) ? g.decks.moment : [null]), ...g.players.flatMap(p => p.moments)], D.moments.map((_, i) => i))) return false;
    const offer = g.offer;
    if (offer && (!["career","house"].includes(offer.kind) || !list(offer.cards, offer.kind === "house" ? 3 : 2, x => int(x)))) return false;
    for (const [deck, ids, field] of [["degree", degreeIds, "career"], ["plain", plainIds, "career"],
        ["house", houses.map((_, i) => i), "house"]]) {
      const mine = g.players.map(p => p[field]).filter(x => x !== null && ids.includes(x));
      const offered = offer && (offer.kind === "house" ? deck === "house" : offer.deck === deck) ? offer.cards : [];
      if (!whole([...(Array.isArray(g.decks?.[deck]) ? g.decks[deck] : [null]), ...mine, ...offered], ids)) return false;
    }
    const p = g.players[g.current], here = spaces[p.pos];
    const needsOffer = g.phase === "career" || g.phase === "house";
    if (needsOffer !== !!offer || (offer && (offer.kind === "house") !== (g.phase === "house"))) return false;
    switch (g.phase) {
      case "fork": return !p.started && p.pos === 0;
      case "career":
        return ["spin","end"].includes(offer.after) &&
          (offer.after === "spin" ? p.started && p.pos === 0 && p.career === null && offer.deck === "plain"
            : here.kind === "grad" && offer.deck === "degree") &&
          offer.cards.every(c => (offer.deck === "degree" ? degreeIds : plainIds).includes(c)) &&
          !offer.cards.includes(p.career) && new Set(offer.cards).size === offer.cards.length;
      case "house": return here.kind === "house" && new Set(offer.cards).size === 3;
      case "road": return here.kind === "fork";
      case "lawsuit": return here.kind === "lawsuit";
      case "swap": return here.kind === "trade";
      case "retire": return here.kind === "retire";
      case "spin":
        return p.started && (here.next.length < 2 || lanes[p.choice] && here.next.some(n => spaces[n].lane === p.choice));
      default: return true;
    }
  }
  return { create, apply, valid, ai, actor, layout, salary, sale, breakdown, worth, finalScores,
    passengers, memories, retireBonus, others, ...D };
})();
