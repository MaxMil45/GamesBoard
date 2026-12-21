// The board and card catalogue are static. Saves contain only indexes and match state.
// apply() copies its input and takes explicit dice, so identical actions replay exactly.
globalThis.GamesBoardHarbour = (() => {
  const { board, decks, deckNames, stationRents, utilityRates, salary, fee } = OligopolyData;
  const group = space => board.filter(b => space.kind === "street" ? b.set === space.set : b.kind === space.kind);
  const owned = (g, id) => board.filter(b => g.deeds[b.index].owner === id);
  const actor = g => g.offer?.to ?? g.auction?.bidder ?? g.current;
  const full = (g, space, id) => group(space).every(b => g.deeds[b.index].owner === id);
  const loan = b => b.price / 2;
  const redemption = b => loan(b) + loan(b) / 10;
  function check(ok) {
    if (!ok) throw new RangeError("Illegal Oligopoly action");
  }
  function create(count, limit = 0, order = {}) {
    check(Number.isInteger(count) && count >= 2 && count <= 4 && Number.isInteger(limit) && limit >= 0);
    const players = Array.from({length:count}, () => ({ cash:1500, pos:0, cell:0, cards:[], out:false }));
    const decksInPlay = {};
    for (const key of Object.keys(decks)) decksInPlay[key] = order[key]?.slice() ?? decks[key].map((_, i) => i);
    return { players, limit, decks:decksInPlay, round:1, current:0, phase:"roll", doubles:0,
      dice:[1,1], deeds:board.map(() => ({ owner:-1, level:0, mortgaged:false })),
      log:[], traded:false };
  }
  function supply(g) {
    let houses = 32, hotels = 12;
    for (const {level} of g.deeds) {
      if (level === 5) hotels--;
      else houses -= level;
    }
    return { houses, hotels };
  }
  function rent(g, index, roll = g.dice[0] + g.dice[1]) {
    const b = board[index], { owner, level, mortgaged } = g.deeds[index];
    if (owner < 0 || mortgaged) return 0;
    const count = group(b).filter(x => g.deeds[x.index].owner === owner).length;
    if (b.kind === "station") return stationRents[count - 1];
    if (b.kind === "utility") return roll * utilityRates[count - 1];
    return b.rents[level] * (!level && full(g, b, owner) ? 2 : 1);
  }
  function worth(g, id) {
    return owned(g, id).reduce((sum, b) => {
      const d = g.deeds[b.index];
      return sum + (d.mortgaged ? loan(b) : b.price) + d.level * (b.cost || 0);
    }, g.players[id].cash);
  }
  // Eliminated teams rank below even a solvent team with no assets.
  const finalScores = g => g.players.map((p,i) => p.out ? -1 : worth(g,i));
  const funding = g => ["roll","buy","end"].includes(g.phase) && !g.offer;
  function options(g, index) {
    const b = board[index], d = g.deeds[index], p = g.players[g.current];
    if (!funding(g) || d.owner !== g.current) return [];
    if (d.mortgaged) return p.cash >= redemption(b) && !g.debt ? ["redeem"] : [];
    const deeds = group(b).map(x => g.deeds[x.index]);
    const result = [];
    if (deeds.every(x => !x.level)) result.push("mortgage");
    if (b.kind !== "street" || !full(g, b, g.current)) return result;
    const {houses, hotels} = supply(g);
    if (!g.debt && d.level < 5 && p.cash >= b.cost && (d.level === 4 ? hotels : houses) > 0 &&
        deeds.every(x => !x.mortgaged && x.level >= d.level)) result.push("build");
    if (d.level && deeds.every(x => x.level <= d.level) && (d.level < 5 || houses >= 4)) result.push("sell");
    // A scarce bank cannot exchange a hotel for four houses. Allow a whole-set sale.
    if (d.level === 5 && houses < 4) result.push("clear");
    return result;
  }
  const tradable = (g, id) => owned(g, id).filter(b =>
    !g.deeds[b.index].mortgaged && group(b).every(x => !g.deeds[x.index].level));
  // Offers carry deed lists. Single give/take indexes from earlier saves still read as one-deed lists.
  function terms(o) {
    const list = (many, one) => Array.isArray(many) ? many : one === null || one === undefined ? [] : [one];
    return { to:o?.to, cash:o?.cash, gives:list(o?.gives, o?.give), takes:list(o?.takes, o?.take) };
  }
  function legalOffer(g, offer) {
    const o = terms(offer), p = g.players[g.current], other = g.players[o.to];
    const holds = (id, xs) => xs.every(i => tradable(g, id).some(b => b.index === i)) && new Set(xs).size === xs.length;
    return !!other && !other.out && o.to !== g.current && Number.isInteger(o.to) &&
      o.gives.length + o.takes.length > 0 && holds(g.current, o.gives) && holds(o.to, o.takes) &&
      Number.isInteger(o.cash) && o.cash <= p.cash && -o.cash <= other.cash &&
      (!g.debt || o.cash < 0);
  }

  function log(g, message) {
    g.log = [...g.log.slice(-4), message];
  }
  function advance(g) {
    if (g.players.filter(p => !p.out).length === 1) {
      g.phase = "over";
      return;
    }
    do {
      g.current = (g.current + 1) % g.players.length;
      if (!g.current) g.round++;
    } while (g.players[g.current].out);
    g.phase = g.limit && g.round > g.limit ? "over" : "roll";
    g.doubles = 0;
    g.traded = false;
  }
  // Keep an unpaid bill separate until sale, mortgage or trade proceeds cover it.
  function charge(g, amount, creditor = -1, move = 0) {
    const p = g.players[g.current];
    if (p.cash < amount) {
      g.debt = { amount, creditor, move };
      return;
    }
    p.cash -= amount;
    if (creditor >= 0) g.players[creditor].cash += amount;
    log(g, creditor >= 0 ? "Paid £" + amount + " rent to T" + (creditor + 1) : "Paid £" + amount + " to the bank");
  }
  function lock(g, events) {
    const p = g.players[g.current];
    p.pos = 10;
    p.cell = 1;
    g.doubles = 0;
    g.phase = "end";
    events.push({ hop:10 });
    log(g, "Sent to " + board[10].name);
  }
  function drawCard(g, deck, events) {
    const id = g.decks[deck].shift(), card = decks[deck][id], p = g.players[g.current];
    events.push({ deck, id });
    log(g, deckNames[deck] + " · " + card.text);
    if (card.release) {
      p.cards.push(deck);
      return;
    }
    g.decks[deck].push(id);
    if (card.arrest) return lock(g, events);
    if (card.repairs) {
      const sum = owned(g, g.current).reduce((n, b) => {
        const level = g.deeds[b.index].level;
        return n + (level === 5 ? card.repairs.hotel : level * card.repairs.house);
      }, 0);
      charge(g, sum);
    } else if (card.amount < 0) charge(g, -card.amount);
    else if (card.amount) p.cash += card.amount;
    else {
      let steps = card.steps ?? (card.to - p.pos + 40) % 40;
      if (card.next) {
        steps = 1;
        while (board[(p.pos + steps) % 40].kind !== card.next) steps++;
      }
      move(g, steps, events);
    }
  }
  function move(g, steps, events) {
    const p = g.players[g.current], direction = Math.sign(steps);
    for (let i = 0; i < Math.abs(steps); i++) {
      p.pos = (p.pos + direction + 40) % 40;
      events.push({ hop:p.pos });
      if (!p.pos && direction > 0) {
        p.cash += salary;
        log(g, board[0].name + " · Collected £" + salary);
      }
    }
    const b = board[p.pos], d = g.deeds[p.pos];
    if (b.kind === "arrest") return lock(g, events);
    if (b.kind === "event") return drawCard(g, b.deck, events);
    if (b.tax) charge(g, b.tax);
    if (b.price && d.owner < 0) g.phase = "buy";
    else if (d.owner >= 0 && d.owner !== g.current && !d.mortgaged) charge(g, rent(g, p.pos), d.owner);
  }
  function roll(g, dice, events) {
    check(Array.isArray(dice) && dice.length === 2 && dice.every(n => Number.isInteger(n) && n >= 1 && n <= 6));
    g.dice = [...dice];
    events.push({ dice:g.dice });
    const p = g.players[g.current], pair = dice[0] === dice[1], steps = dice[0] + dice[1];
    log(g, "T" + (g.current + 1) + " rolled " + dice.join(" + "));
    g.phase = "end";
    if (p.cell) {
      if (!pair && p.cell < 3) {
        p.cell++;
        return log(g, "Still in " + board[10].name);
      }
      p.cell = 0;
      if (!pair) charge(g, fee, -1, steps);
      if (g.debt) return;
    } else {
      g.doubles = pair ? g.doubles + 1 : 0;
      if (g.doubles === 3) return lock(g, events);
    }
    move(g, steps, events);
  }
  function auction(g, lots) {
    g.phase = "auction";
    g.auction = { lots, bidder:g.current, leader:-1, bid:0, passed:[] };
    while (g.players[g.auction.bidder].out) {
      g.auction.bidder = (g.auction.bidder + 1) % g.players.length;
    }
  }
  function bid(g, amount) {
    const a = g.auction, id = a.bidder;
    if (amount === 0) a.passed.push(id);
    else {
      check(Number.isInteger(amount) && amount > a.bid && amount <= g.players[id].cash);
      a.bid = amount;
      a.leader = id;
    }
    for (let step = 1; step <= g.players.length; step++) {
      const next = (id + step) % g.players.length;
      if (!g.players[next].out && next !== a.leader && !a.passed.includes(next)) {
        a.bidder = next;
        return;
      }
    }
    const index = a.lots.shift();
    if (a.leader >= 0) {
      g.deeds[index].owner = a.leader;
      g.players[a.leader].cash -= a.bid;
      log(g, "T" + (a.leader + 1) + " won " + board[index].name + " for £" + a.bid);
    } else log(g, board[index].name + " went unsold");
    delete g.auction;
    if (a.lots.length) auction(g, a.lots);
    else if (g.players[g.current].out) advance(g);
    else g.phase = "end";
  }
  function returnCard(g, deck) {
    g.decks[deck].push(decks[deck].findIndex(c => c.release));
  }
  function bankrupt(g) {
    const id = g.current, p = g.players[id], {creditor} = g.debt;
    const lots = owned(g, id);
    for (const b of lots) {
      const d = g.deeds[b.index];
      p.cash += d.level * (b.cost || 0) / 2;
      d.owner = creditor;
      d.level = 0;
      if (creditor < 0) d.mortgaged = false;
    }
    if (creditor >= 0) {
      g.players[creditor].cash += p.cash;
      g.players[creditor].cards.push(...p.cards);
    } else for (const deck of p.cards) returnCard(g, deck);
    Object.assign(p, { cash:0, out:true, cards:[] });
    delete g.debt;
    log(g, "T" + (id + 1) + " declared bankruptcy");
    if (creditor < 0 && lots.length && g.players.filter(x => !x.out).length > 1) {
      auction(g, lots.map(b => b.index));
    } else advance(g);
  }
  function manage(g, type, index) {
    check(options(g, index).includes(type));
    const b = board[index], d = g.deeds[index], p = g.players[g.current];
    if (type === "mortgage" || type === "redeem") {
      d.mortgaged = type === "mortgage";
      p.cash += d.mortgaged ? loan(b) : -redemption(b);
    } else if (type === "clear") {
      for (const x of group(b)) {
        p.cash += g.deeds[x.index].level * x.cost / 2;
        g.deeds[x.index].level = 0;
      }
    } else {
      d.level += type === "build" ? 1 : -1;
      p.cash += type === "build" ? -b.cost : b.cost / 2;
    }
    log(g, b.name + " · " + ({ mortgage:"Mortgaged", redeem:"Redeemed", clear:"Set sold down",
      build:d.level === 5 ? "Hotel built" : "House built", sell:"Sold one level" })[type]);
  }

  function apply(state, action) {
    const g = structuredClone(state), events = [];
    const p = g.players[g.current], { type } = action;
    check(g.phase !== "over");
    if (g.offer) {
      check(type === "accept" || type === "decline");
      const { gives, takes, to, cash } = terms(g.offer);
      if (type === "accept") {
        check(legalOffer(g, g.offer));
        gives.forEach(i => g.deeds[i].owner = to);
        takes.forEach(i => g.deeds[i].owner = g.current);
        p.cash -= cash;
        g.players[to].cash += cash;
      }
      log(g, "T" + (to + 1) + (type === "accept" ? " accepted the trade" : " declined the trade"));
      delete g.offer;
    } else if (g.auction) {
      check(type === "bid");
      bid(g, action.amount);
    } else if (type === "trade") {
      check(funding(g) && legalOffer(g, action));
      g.offer = terms(action);
      g.traded = true;
    } else if (["mortgage","redeem","build","sell","clear"].includes(type)) {
      manage(g, type, action.index);
    } else if (g.debt) {
      check(type === "bankrupt" && !owned(g, g.current).some(b => options(g, b.index).length));
      bankrupt(g);
    } else if (g.phase === "roll") {
      if (type === "roll") roll(g, action.dice, events);
      else {
        check(p.cell && (type === "pay" || type === "card"));
        if (type === "pay") {
          check(p.cash >= fee);
          charge(g, fee);
        } else {
          check(p.cards.length);
          returnCard(g, p.cards.shift());
        }
        p.cell = 0;
        log(g, "Released from " + board[10].name);
      }
    } else if (g.phase === "buy") {
      const b = board[p.pos];
      if (type === "auction") auction(g, [p.pos]);
      else {
        check(type === "buy" && p.cash >= b.price);
        p.cash -= b.price;
        g.deeds[p.pos].owner = g.current;
        log(g, "T" + (g.current + 1) + " bought " + b.name + " for £" + b.price);
        g.phase = "end";
      }
    } else {
      check(type === "end");
      if (g.doubles) g.phase = "roll";
      else advance(g);
    }
    if (g.debt && !g.offer && p.cash >= g.debt.amount) {
      const bill = g.debt;
      delete g.debt;
      charge(g, bill.amount, bill.creditor);
      if (bill.move) move(g, bill.move, events);
    }
    return { state:g, events };
  }

  // An offer's cash is signed from the proposer's perspective. Positive means paying.
  function ai(g, skill) {
    const id = actor(g), p = g.players[id], reserve = [270,180,130,95][skill];
    const completes = b => b.kind === "street" && group(b).every(x => x === b || g.deeds[x.index].owner === id);
    const value = b => !b ? 0 : b.price * (completes(b) ? 1.6 : b.kind === "station" ? 1.15 : 1);
    if (g.offer) {
      const {give, take, cash} = g.offer;
      const gain = value(board[give]) + cash - value(board[take]);
      return { type:gain >= 0 && (cash >= 0 || p.cash + cash >= reserve) ? "accept" : "decline" };
    }
    if (g.auction) {
      const b = board[g.auction.lots[0]];
      const limit = Math.floor(Math.min(p.cash - reserve / 2, value(b) * (.76 + skill * .1)));
      const amount = Math.min(limit, g.auction.bid + Math.max(10, Math.floor(b.price / 5)));
      return { type:"bid", amount:amount > g.auction.bid ? amount : 0 };
    }
    const assets = owned(g, id), can = type => b => options(g, b.index).includes(type);
    if (g.debt) {
      for (const type of ["mortgage","sell","clear"]) {
        const b = assets.filter(can(type)).sort((a,b) => rent(g,a.index) - rent(g,b.index))[0];
        if (b) return { type, index:b.index };
      }
      return { type:"bankrupt" };
    }
    if (g.phase === "buy") {
      const b = board[p.pos];
      return { type:p.cash >= b.price + (completes(b) ? 0 : reserve / 2) ? "buy" : "auction" };
    }
    if (g.phase === "roll") {
      if (p.cell && p.cards.length) return { type:"card" };
      if (p.cell && p.cash > reserve + fee && (g.round < 12 || p.cell === 3)) return { type:"pay" };
      return { type:"roll" };
    }
    const build = assets.filter(can("build")).filter(b => p.cash >= reserve + b.cost)
      .sort((a,b) => b.rents[3]/b.cost - a.rents[3]/a.cost)[0];
    if (build) return { type:"build", index:build.index };
    const redeem = assets.find(b => can("redeem")(b) && p.cash >= reserve + redemption(b));
    if (redeem) return { type:"redeem", index:redeem.index };
    if (!g.traded) {
      for (const [to, other] of g.players.entries()) {
        if (to === id || other.out) continue;
        const target = tradable(g, to).find(b => completes(b) && p.cash >= reserve + b.price * 1.25);
        if (target) return { type:"trade", to, gives:[], takes:[target.index], cash:target.price * 1.25 };
      }
    }
    return { type:"end" };
  }

  function valid(g, count) {
    const integer = (n, max = 1e8) => Number.isInteger(n) && n >= 0 && n < max;
    const list = (xs, n, fn) => Array.isArray(xs) && xs.length === n && xs.every(fn);
    const seat = n => integer(n, count);
    const live = n => seat(n) && !g.players[n].out;
    if (count < 2 || !seat(g?.current) || !integer(g.limit) || !integer(g.round) || !g.round ||
        !integer(g.doubles,3) || !["roll","buy","auction","end"].includes(g.phase) ||
        !list(g.dice,2,n => integer(n,7) && n > 0) || !Array.isArray(g.log) || !g.log.every(x => typeof x === "string") ||
        !list(g.players,count,p => integer(p?.pos,40) && integer(p.cash) && integer(p.cell,4) &&
          (!p.cell || p.pos === 10) && typeof p.out === "boolean" && Array.isArray(p.cards) &&
          p.cards.every(key => Object.hasOwn(decks,key))) ||
        g.players.filter(p => !p.out).length < 2 ||
        !list(g.deeds,40,(d,i) => integer(d?.level,6) && typeof d.mortgaged === "boolean" &&
          (d.owner === -1 ? !d.level && !d.mortgaged : live(d.owner) && board[i].price &&
            (!d.level || (board[i].cost && !d.mortgaged))))) return false;
    const {houses, hotels} = supply(g);
    if (houses < 0 || hotels < 0 || g.deeds.some((d,i) => d.level && group(board[i]).some(b => {
      const other = g.deeds[b.index];
      return other.owner !== d.owner || other.mortgaged || Math.abs(other.level - d.level) > 1;
    }))) return false;
    for (const [key, cards] of Object.entries(decks)) {
      if (!Array.isArray(g.decks?.[key])) return false;
      const held = g.players.flatMap(p => p.cards.filter(k => k === key).map(() => cards.findIndex(c => c.release)));
      const ids = g.decks[key].concat(held);
      if (!list(ids,16,n => integer(n,16)) || new Set(ids).size !== 16) return false;
    }
    const p = g.players[g.current], a = g.auction, debt = g.debt;
    if (g.phase === "auction") return !!a && !g.offer && !debt && live(a.bidder) &&
      Array.isArray(a.lots) && a.lots.length > 0 && new Set(a.lots).size === a.lots.length &&
      a.lots.every(i => integer(i,40) && board[i].price && g.deeds[i].owner < 0) &&
      Array.isArray(a.passed) && a.passed.every(live) && !a.passed.includes(a.bidder) &&
      (a.leader === -1 ? a.bid === 0 : live(a.leader) && a.bidder !== a.leader && !a.passed.includes(a.leader) &&
        integer(a.bid) && a.bid <= g.players[a.leader].cash);
    return !a && !p.out && (!g.offer || legalOffer(g,g.offer)) &&
      (g.phase !== "buy" || (!!board[p.pos].price && g.deeds[p.pos].owner === -1)) &&
      (!debt || (g.phase === "end" && integer(debt.amount) && debt.amount > p.cash &&
        (debt.creditor === -1 || live(debt.creditor)) && integer(debt.move,13)));
  }
  return { create, apply, valid, ai, actor, ...OligopolyData, owned, tradable,
    legalOffer, terms, options, rent, worth, finalScores, loan, redemption, supply };
})();
