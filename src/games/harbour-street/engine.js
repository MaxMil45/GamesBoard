// The board and card catalogue are static. Saves contain only indexes and match state.
// apply() copies its input and takes explicit dice, so identical actions replay exactly.
globalThis.GamesBoardHarbour = (() => {
  const { board, decks, deckNames, stationRents, utilityRates, salary, fee, rates } = OligopolyData;
  const group = space => board.filter(b => space.kind === "street" ? b.set === space.set : b.kind === space.kind);
  const owned = (g, id) => board.filter(b => g.deeds[b.index].owner === id);
  // Teams still able to raise the bid: solvent, not leading, not out of this lot.
  const contenders = g => g.players.flatMap((p,i) =>
    p.out || i === g.auction.leader || g.auction.passed.includes(i) ? [] : [i]);
  // An auction is open to everyone at once. The actor is only whom to ask next when nobody is racing.
  function actor(g) {
    if (g.offer) return g.offer.to;
    if (!g.auction) return g.current;
    const open = contenders(g), from = g.auction.leader < 0 ? g.current : g.auction.leader + 1;
    return open.find(i => i >= from) ?? open[0] ?? g.current;
  }
  const full = (g, space, id) => group(space).every(b => g.deeds[b.index].owner === id);
  const loan = b => b.price / 2;
  const redemption = b => loan(b) + loan(b) / 10;
  function check(ok) {
    if (!ok) throw new RangeError("Illegal Oligopoly action");
  }
  const dealSize = count => ({ 2:5, 3:4, 4:3 })[count];
  function dealDeeds(count, random = Math.random) {
    const per = dealSize(count), pool = board.filter(b => b.price);
    const hasSet = hand => {
      const ids = new Set(hand.map(b => b.index));
      return hand.some(b => group(b).every(x => ids.has(x.index)));
    };
    const withinBudget = hand => hand.reduce((sum, b) => sum + b.price, 0) <= 1200;
    for (let attempt = 0; attempt < 200; attempt++) {
      const deck = pool.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      const hands = Array.from({length:count}, (_, i) => deck.slice(i * per, (i + 1) * per));
      if (hands.every(hand => withinBudget(hand) && !hasSet(hand))) return hands;
    }
    // Deterministic fallback if a caller's random source keeps failing the constraints.
    const buckets = new Map();
    for (const b of pool) {
      const key = b.kind === "street" ? b.set : b.kind;
      buckets.set(key, [...(buckets.get(key) || []), b]);
    }
    const lists = [...buckets.values()], longest = Math.max(...lists.map(list => list.length));
    const interleaved = [];
    for (let k = 0; k < longest; k++) for (const list of lists) if (list[k]) interleaved.push(list[k]);
    return Array.from({length:count}, (_, i) => interleaved.slice(0, count * per).filter((_, k) => k % count === i));
  }
  // What a team began with. Fair start gives later teams a little more.
  const opening = (g, id) => (g.startingCash ?? 1500) + (g.fair ? id * OligopolyData.headStart[g.players.length] : 0);
  function create(count, limit = 0, order = {}, opts = {}) {
    check(Number.isInteger(count) && count >= 2 && count <= 4 && Number.isInteger(limit) && limit >= 0);
    const startingCash = opts.startingCash ?? 1500;
    check([1500,2000,2500].includes(startingCash));
    const players = Array.from({length:count}, (_, i) => ({ cash:opening({startingCash, fair:opts.fair, players:{length:count}}, i), pos:0, cell:0, cards:[], out:false }));
    const decksInPlay = {};
    for (const key of Object.keys(decks)) decksInPlay[key] = order[key]?.slice() ?? decks[key].slice(0,16).map((_, i) => i);
    const g = { players, startingCash, fair:!!opts.fair, doubleStart:!!opts.doubleStart, bonus:!!opts.bonus, limit, decks:decksInPlay, round:1, current:0, phase:"roll", doubles:0,
      dice:[1,1], deeds:board.map(() => ({ owner:-1, level:0, mortgaged:false })),
      log:[], traded:false, history:[], earned:{}, snubs:{} };
    if (opts.quick) {
      dealDeeds(count, opts.random || Math.random).forEach((hand, id) => {
        players[id].cash -= hand.reduce((sum, b) => sum + b.price, 0);
        for (const b of hand) g.deeds[b.index].owner = id;
        log(g, "T" + (id + 1) + " dealt " + hand.map(b => b.name).join(", "));
      });
    }
    return g;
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
    const b = rates(g, board[index]), { owner, level, mortgaged } = g.deeds[index];
    if (owner < 0 || mortgaged) return 0;
    const count = group(b).filter(x => g.deeds[x.index].owner === owner).length;
    if (b.kind === "station") return stationRents[count - 1];
    if (b.kind === "utility") return roll * utilityRates[count - 1];
    return b.rents[level] * (!level && full(g, b, owner) ? 2 : 1);
  }
  function worth(g, id) {
    return owned(g, id).reduce((sum, b) => {
      const d = g.deeds[b.index];
      return sum + (d.mortgaged ? loan(b) : b.price) + d.level * (rates(g, b).cost || 0);
    }, g.players[id].cash);
  }
  // Eliminated teams rank below even a solvent team with no assets.
  const finalScores = g => g.players.map((p,i) => p.out ? -1 : worth(g,i));
  const funding = g => ["roll","buy","end"].includes(g.phase) && !g.offer;
  function options(g, index) {
    const b = rates(g, board[index]), d = g.deeds[index], p = g.players[g.current];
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
  // Mortgaged deeds may change hands. Whoever receives one pays the bank 10% of its loan at once.
  const tradable = (g, id) => owned(g, id).filter(b => group(b).every(x => !g.deeds[x.index].level));
  // Offers carry deed lists. Single give/take indexes from earlier saves still read as one-deed lists.
  // `from` names a team that offers out of turn. Without it the offer is from the team whose turn it is.
  const proposer = (g, o) => o.from ?? g.current;
  function terms(o) {
    const list = (many, one) => Array.isArray(many) ? many : one === null || one === undefined ? [] : [one];
    return { ...(o?.from !== undefined && { from:o.from }), to:o?.to, cash:o?.cash, gives:list(o?.gives, o?.give), takes:list(o?.takes, o?.take) };
  }
  const transferFee = (g, list) => list.reduce((sum, i) => sum + (g.deeds[i].mortgaged ? loan(board[i]) / 10 : 0), 0);
  function legalOffer(g, offer) {
    const o = terms(offer), from = proposer(g, o), p = g.players[from], other = g.players[o.to];
    const holds = (id, xs) => xs.every(i => tradable(g, id).some(b => b.index === i)) && new Set(xs).size === xs.length;
    return Number.isInteger(from) && !!p && !p.out && !!other && !other.out && o.to !== from && Number.isInteger(o.to) &&
      o.gives.length + o.takes.length > 0 && holds(from, o.gives) && holds(o.to, o.takes) &&
      Number.isInteger(o.cash) && o.cash + transferFee(g, o.takes) <= p.cash && transferFee(g, o.gives) - o.cash <= other.cash &&
      // Whoever owes money may only deal for net positive cash after mortgage transfer fees.
      (!g.debt || (from === g.current ? o.cash + transferFee(g, o.takes) < 0 : o.to !== g.current || o.cash - transferFee(g, o.gives) > 0));
  }
  // Any team may offer at any time between moves. One that is turned down out of turn waits for the next turn.
  const mayOffer = (g, id) => id === g.current || !g.refused?.includes(id);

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
      if (!g.current) {
        // Net worth after each full round draws the match's story on the result screen.
        (g.history ||= []).push(g.players.map((p,i) => p.out ? 0 : worth(g,i)));
        g.round++;
      }
    } while (g.players[g.current].out);
    g.phase = g.limit && g.round > g.limit ? "over" : "roll";
    g.doubles = 0;
    g.traded = false;
    delete g.refused;
  }
  // Keep an unpaid bill separate until sale, mortgage or trade proceeds cover it.
  function charge(g, amount, creditor = -1, move = 0) {
    const p = g.players[g.current];
    if (p.cash < amount) {
      g.debt = { amount, creditor, move };
      return;
    }
    p.cash -= amount;
    if (creditor >= 0) {
      g.players[creditor].cash += amount;
      g.earned ||= {};
      g.earned[p.pos] = (g.earned[p.pos] || 0) + amount;
    }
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
  // Every card comes in two tellings, sixteen apart, and a match holds one of each pair.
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
    else if (card.each) {
      // A team with less than its share gives what it has. Nobody goes broke over a present.
      for (const other of g.players) if (other !== p && !other.out) {
        const gift = Math.min(card.each, other.cash);
        other.cash -= gift;
        p.cash += gift;
      }
    }
    else {
      let steps = card.steps ?? (card.to - p.pos + 40) % 40;
      if (card.next) {
        steps = 1;
        while (board[(p.pos + steps) % 40].kind !== card.next) steps++;
      }
      move(g, steps, events, card.next);
    }
  }
  // `sent` is the kind of space a card sent the team to, where it pays more than the usual rent.
  function move(g, steps, events, sent) {
    const p = g.players[g.current], direction = Math.sign(steps);
    for (let i = 0; i < Math.abs(steps); i++) {
      p.pos = (p.pos + direction + 40) % 40;
      events.push({ hop:p.pos });
      if (!p.pos && direction > 0) {
        const pay = g.doubleStart && i === steps-1 ? salary*2 : salary;
        p.cash += pay;
        log(g, board[0].name + " · Collected £" + pay);
      }
    }
    const b = board[p.pos], d = g.deeds[p.pos];
    if (b.kind === "arrest") return lock(g, events);
    if (b.kind === "event") return drawCard(g, b.deck, events);
    if (b.kind === "rest" && g.bonus) {
      p.cash += 250;
      log(g, "Rest Stop · Won £250");
    }
    if (b.tax) charge(g, b.tax);
    if (b.price && d.owner < 0) g.phase = "buy";
    else if (d.owner >= 0 && d.owner !== g.current && !d.mortgaged) {
      const due = sent === "station" ? 2 * rent(g, p.pos) : sent === "utility" ? 10 * (g.dice[0] + g.dice[1]) : rent(g, p.pos);
      charge(g, due, d.owner);
    }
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
    g.auctionSeq = (g.auctionSeq || 0) + 1;
    g.auction = { id:g.auctionSeq, lots, leader:-1, bid:0, passed:[] };
  }
  // Any team may bid at any moment, and a team that dropped out may change its mind.
  // The lot closes when the hammer falls or when nobody is left to raise.
  function bid(g, id, amount, auctionId, lot) {
    const a = g.auction, p = g.players[id];
    if (auctionId !== undefined) check(auctionId === (a.id ?? 0));
    if (lot !== undefined) check(lot === a.lots[0]);
    check(p && !p.out && id !== a.leader);
    if (amount === 0) {
      check(!a.passed.includes(id));
      a.passed.push(id);
    } else {
      check(Number.isInteger(amount) && amount > a.bid && amount <= p.cash);
      a.passed = a.passed.filter(i => i !== id);
      a.bid = amount;
      a.leader = id;
    }
    if (!contenders(g).length) hammer(g);
  }
  function hammer(g) {
    const a = g.auction, index = a.lots.shift();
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
    const lots = owned(g, id), fee = transferFee(g, lots.map(b => b.index));
    for (const b of lots) {
      const d = g.deeds[b.index];
      p.cash += d.level * (rates(g, b).cost || 0) / 2;
      d.owner = creditor;
      d.level = 0;
      if (creditor < 0) d.mortgaged = false;
    }
    if (creditor >= 0) {
      // Mortgages cost their new owner 10%, as in a trade, but never more than the cash it has.
      const heir = g.players[creditor];
      heir.cash += p.cash;
      heir.cash -= Math.min(fee, heir.cash);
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
    const b = rates(g, board[index]), d = g.deeds[index], p = g.players[g.current];
    if (type === "mortgage" || type === "redeem") {
      d.mortgaged = type === "mortgage";
      p.cash += d.mortgaged ? loan(b) : -redemption(b);
    } else if (type === "clear") {
      for (const x of group(b)) {
        p.cash += g.deeds[x.index].level * rates(g, x).cost / 2;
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
      check(["accept","decline","withdraw"].includes(type));
      const { gives, takes, to, cash } = terms(g.offer), from = proposer(g, g.offer);
      if (type === "accept") {
        check(legalOffer(g, g.offer));
        gives.forEach(i => g.deeds[i].owner = to);
        takes.forEach(i => g.deeds[i].owner = from);
        g.players[from].cash -= cash + transferFee(g, takes);
        g.players[to].cash += cash - transferFee(g, gives);
      } else {
        if (type === "decline") (g.snubs ||= {})[snub(from,to,takes)] = g.round;
        if (from !== g.current) g.refused = [...(g.refused || []), from];
      }
      log(g, type === "withdraw" ? "T" + (from + 1) + " took back the offer" :
        "T" + (to + 1) + (type === "accept" ? " accepted the trade" : " declined the trade"));
      delete g.offer;
    } else if (g.auction) {
      check(type === "bid" || type === "hammer");
      if (type === "bid") bid(g, action.seat ?? actor(g), action.amount, action.auction, action.lot);
      else hammer(g);
    } else if (type === "trade") {
      check(funding(g) && legalOffer(g, action) && mayOffer(g, proposer(g, action)));
      g.offer = terms(action);
      if (proposer(g, action) === g.current) g.traded = true;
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

  // Computer opponents. The four levels differ in what they notice, never in the rules or the dice.
  //   keep: cash held back when buying       reserve: cash held back when building
  //   bid: share of a deed's value they bid  rival: how much a rival's gain counts against a deal
  //   floors: how far they build             deals: 0 none, 1 cash offers, 2 swaps as well
  const levels = [
    { keep:600, reserve:900, bid:.35, rival:0,   floors:2, deals:0 },
    { keep:250, reserve:400, bid:.7,  rival:.25, floors:4, deals:1 },
    { keep:70,  reserve:160, bid:1,   rival:.4,  floors:5, deals:2 },
    { keep:60,  reserve:40,  bid:1.1, rival:.55, floors:5, deals:2, looksAhead:true },
  ];
  const snub = (from, to, takes) => [from, to, ...takes].join("-");
  // What a team's deeds are worth to it, with `owner(index)` saying who holds each one.
  // Beginners add up list prices. Everyone else sees that sets, hubs and pairs are worth more together.
  function estate(g, id, skill, owner = i => g.deeds[i].owner) {
    let sum = 0;
    const kinds = new Map();
    for (const b of board) {
      if (!b.price || owner(b.index) !== id) continue;
      const d = g.deeds[b.index];
      sum += (d.mortgaged ? loan(b) : b.price) + d.level * (rates(g, b).cost || 0);
      const key = b.kind === "street" ? b.set : b.kind;
      kinds.set(key, [...(kinds.get(key) || []), b]);
    }
    if (!skill) return sum;
    for (const list of kinds.values()) {
      const n = list.length, total = group(list[0]).length;
      const price = list.reduce((x, b) => x + b.price, 0);
      if (list[0].kind === "station") sum += [0,20,110,260,480][n];
      else if (list[0].kind === "utility") sum += n === 2 ? 70 : -20;
      else if (n === total) sum += price * 1.2;
      else if (n === total - 1) sum += price * .15;
    }
    return sum;
  }
  // Each side's change in estate value if the deeds in an offer change hands.
  function swing(g, from, { to, gives, takes }, skill) {
    const after = i => gives.includes(i) ? to : takes.includes(i) ? from : g.deeds[i].owner;
    return [from, to].map((id, side) => estate(g, id, skill, after) - estate(g, id, skill) - transferFee(g, side ? gives : takes));
  }
  const gainFrom = (g, id, b, skill) =>
    estate(g, id, skill, i => i === b.index ? id : g.deeds[i].owner) - estate(g, id, skill);
  // The rent waiting within one roll: the worst bill, softened by how likely it is.
  function danger(g, id) {
    let worst = 0;
    for (let sum = 2; sum <= 12; sum++) {
      const i = (g.players[id].pos + sum) % 40, d = g.deeds[i];
      if (d.owner < 0 || d.owner === id) continue;
      worst = Math.max(worst, rent(g, i, sum) * (.45 + (6 - Math.abs(7 - sum)) / 12));
    }
    return worst;
  }
  function propose(g, id, skill, spare) {
    const { rival, deals } = levels[skill], mine = tradable(g, id);
    let best = null;
    for (const [to, other] of g.players.entries()) {
      if (to === id || other.out) continue;
      for (const target of tradable(g, to)) {
        if (target.kind !== "street" || !group(target).every(b => b === target || g.deeds[b.index].owner === id)) continue;
        const takes = [target.index], last = g.snubs?.[snub(id, to, takes)];
        // A team that said no is left in peace for a few rounds.
        if (last !== undefined && g.round - last < 5) continue;
        const packs = [[], ...(deals > 1 ? mine.filter(b => b.set !== target.set).map(b => [b.index]) : [])];
        for (const gives of packs) {
          const [me, them] = swing(g, id, { to, gives, takes }, skill);
          // The least cash that leaves the other side better off, counting my gain against them.
          const fair = (rival * me - them) / (1 + rival);
          const cash = Math.ceil(Math.max(gives.length ? fair : Math.max(fair, target.price * 1.1), -other.cash) / 10) * 10;
          const score = me - cash - rival * (them + cash);
          if (cash > spare || cash < -other.cash || score < 40 || best && best.score >= score) continue;
          const offer = { type:"trade", to, gives, takes, cash };
          if (legalOffer(g, offer)) best = { score, offer };
        }
      }
    }
    return best?.offer;
  }

  // An offer's cash is signed from the proposer's perspective. Positive means paying.
  // In an auction any seat may be asked, since they all bid at once.
  function ai(g, skill, id = actor(g)) {
    const p = g.players[id], level = levels[skill];
    const completes = b => b.kind === "street" && group(b).every(x => x === b || g.deeds[x.index].owner === id);
    if (g.offer) {
      const o = terms(g.offer), [them, me] = swing(g, proposer(g, o), o, skill);
      const score = me + o.cash - level.rival * (them - o.cash);
      const netCash = o.cash - transferFee(g, o.gives);
      const affordable = netCash >= 0 || p.cash + netCash >= level.keep;
      return { type:score >= 0 && affordable ? "accept" : "decline" };
    }
    if (g.auction) {
      const b = board[g.auction.lots[0]];
      // Stronger levels also pay to keep a deed away from a rival it would help.
      const denial = Math.max(0, ...g.players.map((x, i) => i === id || x.out ? 0 : gainFrom(g, i, b, skill) - b.price));
      const worthIt = (gainFrom(g, id, b, skill) + level.rival * denial * .6) * level.bid;
      const limit = Math.floor(Math.min(p.cash - level.keep / 2, worthIt));
      const amount = Math.min(limit, g.auction.bid + Math.max(10, Math.round(b.price / 50) * 10));
      return { type:"bid", seat:id, amount:amount > g.auction.bid ? amount : 0 };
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
      return { type:p.cash >= b.price + (completes(b) ? 0 : level.keep) ? "buy" : "auction" };
    }
    const threat = danger(g, id), reserve = level.looksAhead ? Math.max(level.reserve, threat) : level.reserve;
    if (g.phase === "roll") {
      if (p.cell && p.cards.length) return { type:"card" };
      // Early on it pays to get out and buy. Later, a quiet spell out of the rent is worth keeping.
      const free = board.filter(b => b.price && g.deeds[b.index].owner < 0).length;
      const leave = level.looksAhead ? free > 6 : g.round < 12;
      if (p.cell && p.cash > level.keep + fee && (leave || p.cell === 3)) return { type:"pay" };
      return { type:"roll" };
    }
    const lift = b => {
      const { level:n } = g.deeds[b.index];
      return (b.rents[n + 1] - rent(g, b.index)) / b.cost;
    };
    const sites = assets.filter(can("build")).filter(b => g.deeds[b.index].level < level.floors).map(b => rates(g, b))
      .sort((a,b) => level.looksAhead ? lift(b) - lift(a) : b.rents[3]/b.cost - a.rents[3]/a.cost);
    const build = sites.find(b => p.cash >= reserve + b.cost);
    if (build) return { type:"build", index:build.index };
    // An expert mortgages stray deeds to reach three houses, where rents jump.
    const early = level.looksAhead && assets.some(b => b.kind === "street" && full(g, b, id) && g.deeds[b.index].level < 3);
    if (early && sites.length) {
      const stray = assets.filter(can("mortgage")).filter(b => b.kind !== "station" && !full(g, b, id))
        .sort((a,b) => a.price - b.price)[0];
      if (stray) return { type:"mortgage", index:stray.index };
    }
    const redeem = !early && assets.filter(can("redeem")).sort((a,b) => Number(full(g,b,id)) - Number(full(g,a,id)))
      .find(b => p.cash >= reserve + redemption(b) + (level.looksAhead ? 150 : 0));
    if (redeem) return { type:"redeem", index:redeem.index };
    const offer = !g.traded && level.deals && propose(g, id, skill, p.cash - level.keep);
    return offer || { type:"end" };
  }

  function valid(g, count) {
    const integer = (n, max = 1e8) => Number.isInteger(n) && n >= 0 && n < max;
    const list = (xs, n, fn) => Array.isArray(xs) && xs.length === n && xs.every(fn);
    const seat = n => integer(n, count);
    const live = n => seat(n) && !g.players[n].out;
    if (count < 2 || !seat(g?.current) ||
        ![undefined,1500,2000,2500].includes(g.startingCash) ||
        ![g.bonus,g.doubleStart,g.fair].every(v => v === undefined || typeof v === "boolean") || !integer(g.limit) || !integer(g.round) || !g.round ||
        !integer(g.doubles,3) || !["roll","buy","auction","end"].includes(g.phase) ||
        !list(g.dice,2,n => integer(n,7) && n > 0) || !Array.isArray(g.log) || !g.log.every(x => typeof x === "string") ||
        !list(g.players,count,p => integer(p?.pos,40) && integer(p.cash) && integer(p.cell,4) &&
          (!p.cell || p.pos === 10) && typeof p.out === "boolean" && Array.isArray(p.cards) &&
          p.cards.every(key => Object.hasOwn(decks,key))) ||
        g.players.filter(p => !p.out).length < 2 ||
        !list(g.deeds,40,(d,i) => integer(d?.level,6) && typeof d.mortgaged === "boolean" &&
          (d.owner === -1 ? !d.level && !d.mortgaged : live(d.owner) && board[i].price &&
            (!d.level || (board[i].cost && !d.mortgaged))))) return false;
    const counts = (o, max) => o === undefined || !!o && typeof o === "object" && !Array.isArray(o) &&
      Object.values(o).every(n => integer(n,max));
    if (!counts(g.earned) || !counts(g.snubs) || g.history !== undefined &&
        !(Array.isArray(g.history) && g.history.every(row => list(row,count,n => integer(n))))) return false;
    if (g.refused !== undefined && !(Array.isArray(g.refused) && g.refused.every(seat))) return false;
    const {houses, hotels} = supply(g);
    if (houses < 0 || hotels < 0 || g.deeds.some((d,i) => d.level && group(board[i]).some(b => {
      const other = g.deeds[b.index];
      return other.owner !== d.owner || other.mortgaged || Math.abs(other.level - d.level) > 1;
    }))) return false;
    for (const [key, cards] of Object.entries(decks)) {
      if (!Array.isArray(g.decks?.[key])) return false;
      const held = g.players.flatMap(p => p.cards.filter(k => k === key).map(() => cards.findIndex(c => c.release)));
      const ids = g.decks[key].concat(held);
      if (!list(ids,16,n => integer(n,cards.length)) || new Set(ids.map(n => n % 16)).size !== 16) return false;
    }
    if (g.auctionSeq !== undefined && !integer(g.auctionSeq)) return false;
    const p = g.players[g.current], a = g.auction, debt = g.debt;
    if (g.phase === "auction") return !!a && !g.offer && !debt &&
      (a.id === undefined || integer(a.id) && a.id > 0 && (g.auctionSeq === undefined || a.id <= g.auctionSeq)) &&
      Array.isArray(a.lots) && a.lots.length > 0 && new Set(a.lots).size === a.lots.length &&
      a.lots.every(i => integer(i,40) && board[i].price && g.deeds[i].owner < 0) &&
      Array.isArray(a.passed) && a.passed.every(live) && new Set(a.passed).size === a.passed.length &&
      (a.leader === -1 ? a.bid === 0 : live(a.leader) && !a.passed.includes(a.leader) &&
        integer(a.bid) && a.bid > 0 && a.bid <= g.players[a.leader].cash) && contenders(g).length > 0;
    return !a && !p.out && (!g.offer || legalOffer(g,g.offer)) &&
      (g.phase !== "buy" || (!!board[p.pos].price && g.deeds[p.pos].owner === -1)) &&
      (!debt || (g.phase === "end" && integer(debt.amount) && debt.amount > p.cash &&
        (debt.creditor === -1 || live(debt.creditor)) && integer(debt.move,13)));
  }
  return { create, opening, apply, valid, ai, actor, ...OligopolyData, owned, tradable,
    legalOffer, mayOffer, funding, proposer, transferFee, terms, options, estate, rent, worth, finalScores, loan, redemption, supply };
})();
