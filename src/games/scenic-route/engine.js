// The Road of Life rules. The board and cards live in board-data.js. Saves hold only
// indexes and counts. apply() copies its input and takes the spinner result in the
// action, so the same actions always replay to the same game.
// There are two editions, with the same moves. GamesBoardRoad is the one being played.
function roadRules(D) {
  const { spaces, careers, houses, lanes, kinds, laneStart, route, loanUnit, loanRepay } = D;
  const classic = D.edition === "classic";
  const phases = ["fork","career","spin","road","house","lawsuit","swap","retire","end","study","game", ...(classic ? ["night","wager","sell"] : [])];
  const deckSizes = { action:D.actions.length, risky:D.risky.length };
  const degreeIds = careers.flatMap((c,i) => c.degree ? [i] : []);
  // How many cards are dealt to choose from.
  const dealt = classic ? { plain:3, degree:3, house:2 } : { plain:3, degree:3, house:3 };
  const again = classic ? "spin" : "end"; // in Classic a stop is followed by another spin
  const plainIds = careers.flatMap((c,i) => c.degree ? [] : [i]);
  const check = ok => {
    if (!ok) throw new RangeError("Illegal Road of Life action");
  };
  const money = n => "£" + Math.abs(n).toLocaleString("en-GB");
  const name = i => "Team " + (i + 1);

  const salary = p => p.career === null ? 0 : careers[p.career].salary + p.raise;
  // What makes one job better than another when choosing: its salary, and in Classic a little for the fees it can collect.
  const appeal = c => careers[c].salary + (classic ? careers[c].fees / 10 : 0);
  const tax = p => Math.max(0, salary(p) / 2 - 5000);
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
  // A Full life match is won on points: money, hearts, learning and skills.
  function lifePoints(g, i) {
    const parts = { wealth:Math.floor(worth(g, i) / D.points.wealth), ...g.players[i].points };
    return { ...parts, total:Object.values(parts).reduce((a, b) => a + b, 0) };
  }
  const finalScores = g => g.players.map((_, i) => g.goal === "life" ? lifePoints(g, i).total : worth(g, i));
  const actor = g => g.current;
  const passengers = p => p.kids + (p.spouse ? 1 : 0);

  function create(count, order = {}, goal = "rich", games = false) {
    check(Number.isInteger(count) && count >= 2 && count <= 4);
    const fresh = (key, ids) => (order[key] ?? ids).slice();
    const moments = fresh("moment", D.moments.map((_, i) => i));
    const players = Array.from({length:count}, () => ({ pos:0, cash:D.startCash, loans:0,
      career:null, raise:0, choice:null, started:false, kids:0, spouse:false,
      house:null, houseMod:0, moments:[], home:null, ...(classic && { lucky:null, degree:false, cover:{ car:false, home:false }, shares:[],
        points:{ hearts:0, learning:0, skills:0 } }) }));
    return { ...(classic && { edition:"classic", rules:3, goal }), ...(games && { games:true }), players, current:0, round:1, phase:"fork", spin:1, retired:0, offer:null, card:null,
      decks:{ action:fresh("action", D.actions.map((_, i) => i)), risky:fresh("risky", D.risky.map((_, i) => i)),
        moment:classic ? moments.slice(0, -D.estateMoments) : moments,
        degree:fresh("degree", degreeIds), plain:fresh("plain", plainIds), house:fresh("house", houses.map((_, i) => i)),
        ...(classic && { estate:moments.slice(-D.estateMoments), lucky:fresh("lucky", [1, 2, 3, 4, 5, 6, 7, 8, 9]) }) },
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
      if (classic) settleEstate(g);
      return;
    }
    const round = g.round;
    do {
      g.current = (g.current + 1) % g.players.length;
      if (!g.current) g.round++;
    } while (g.players[g.current].home);
    // After a full round everybody plays a little game, retired teams too.
    if (g.games && g.round !== round) {
      g.game = { kind:D.rounds.kinds[(round - 1) % D.rounds.kinds.length], picks:g.players.map(() => null) };
      g.phase = "game";
    } else g.phase = g.players[g.current].started ? "spin" : "fork";
  }
  // What a team may answer: honks, a number on the wheel, thousandths of a second (0 is out), share or grab, a space.
  const spots = g => D.rounds.spots.slice(0, g.players.length + 1);
  function legalPick(g, pick) {
    const [low, high] = { taps:[0, 99], guess:[1, 10], light:[0, 9999], share:[0, 1], park:[0, g.players.length] }[g.game.kind];
    return Number.isInteger(pick) && pick >= low && pick <= high;
  }
  // Who won a finished round game, as pounds for each team.
  function gamePays(g, spin) {
    const { kind, picks } = g.game, { prize } = D.rounds, best = scores => {
      const top = Math.max(...scores);
      return scores.map(score => score === top && top > -Infinity ? prize : 0);
    };
    if (kind === "taps") return best(picks.map(n => n || -Infinity));
    if (kind === "guess") return best(picks.map(n => -Math.abs(n - spin)));
    if (kind === "light") return best(picks.map(ms => ms ? -ms : -Infinity));
    if (kind === "park") return picks.map((n, i) => picks.some((other, j) => j !== i && other === n) ? 0 : spots(g)[n]);
    const grabbers = picks.filter(Boolean).length;
    return picks.map(n => !grabbers ? prize : grabbers === 1 && n ? prize * 2 : 0);
  }
  function finishGame(g, events) {
    const { kind, picks } = g.game, pays = gamePays(g, g.spin), won = pays.flatMap((n, i) => n ? [i] : []);
    pays.forEach((n, i) => g.players[i].cash += n);
    events.push({ game:{ kind, picks, pays, ...(kind === "guess" && { spin:g.spin }) } });
    const about = D.roundGames[kind].name;
    log(g, !won.length ? about + ": nobody won" : new Set(won.map(i => pays[i])).size === 1
      ? about + ": " + won.map(name).join(" and ") + " won " + money(pays[won[0]]) + (won.length > 1 ? " each" : "")
      : about + ": " + won.map(i => name(i) + " won " + money(pays[i])).join(", "));
    delete g.game;
    g.phase = g.players[g.current].started ? "spin" : "fork";
  }
  // Children arrive in the car, for the count and for the table to show.
  function welcome(g, count, events) {
    const p = g.players[g.current];
    p.kids += count;
    if (classic) p.points.hearts += D.points.child * count;
    events.push({ kids:count });
    log(g, name(g.current) + (count === 1 ? " welcomed a baby" : " welcomed twins"));
  }
  function deal(g, deck, count) {
    return g.decks[deck].splice(0, count);
  }
  function giveBack(g, deck, cards) {
    g.decks[deck].push(...cards);
  }

  // Classic: the richest team at Summit Estate opens the life moments set aside there. A tie shares them.
  function settleEstate(g) {
    const there = g.players.flatMap((p, i) => p.home.dest === 1 ? [i] : []);
    if (!there.length) return;
    const top = Math.max(...there.map(i => worth(g, i))), winners = there.filter(i => worth(g, i) === top);
    const bonus = Math.floor(g.decks.estate.reduce((sum, id) => sum + D.moments[id].value, 0) / winners.length);
    for (const i of winners) g.players[i].home.bonus = bonus;
    log(g, winners.map(name).join(" and ") + " won " + money(bonus) + (winners.length > 1 ? " each" : "") + " at Summit Estate");
  }
  // Classic: a job comes with a lucky number. Any other team that spins it pays the holder.
  function takeJob(g, p, card) {
    p.career = card;
    p.lucky = careers[card].name === "Police officer" ? D.police : g.decks.lucky.shift();
    p.points.skills += D.points.job;
  }
  function leaveJob(g, p) {
    if (p.career === null) return;
    giveBack(g, careers[p.career].degree ? "degree" : "plain", [p.career]);
    if (p.lucky !== D.police) giveBack(g, "lucky", [p.lucky]);
    p.career = p.lucky = null;
  }
  // A memory is kept, so the pile can run out. In Classic one is then taken from the richest rival who has not
  // retired to the safe home.
  function takeMoment(g, events) {
    const p = g.players[g.current];
    let id = g.decks.moment.shift();
    if (id === undefined && classic) {
      const from = g.players.flatMap((q, i) => i !== g.current && q.moments.length && q.home?.dest !== 0 ? [i] : []).sort((a, b) => worth(g, b) - worth(g, a))[0];
      if (from !== undefined) {
        id = g.players[from].moments.pop();
        g.players[from].points[D.moments[id].strand] -= D.points.moment;
        log(g, name(g.current) + " took a life moment from " + name(from));
      }
    }
    if (id === undefined) return log(g, name(g.current) + " enjoyed a quiet day");
    p.moments.push(id);
    if (classic) p.points[D.moments[id].strand] += D.points.moment;
    g.card = { deck:"moment", id };
    events.push({ deck:"moment", id });
    log(g, D.moments[id].text + " Worth " + money(D.moments[id].value) + ".");
  }
  function drawTurn(g, card) {
    const p = g.players[g.current];
    if (card.turn === "boom") {
      const free = freeShares(g), number = free[(g.spin * 3 + g.round) % free.length];
      p.shares.push(number);
      return log(g, name(g.current) + " was given a share in number " + number);
    }
    if (card.turn === "slump") return log(g, p.shares.length ? name(g.current) + " lost the share in number " + p.shares.pop() : name(g.current) + " had no shares to lose");
    const deck = p.degree ? "degree" : "plain", [next] = deal(g, deck, 1);
    leaveJob(g, p);
    takeJob(g, p, next);
    log(g, name(g.current) + " became " + article(careers[next].name) + " on " + money(salary(p)));
  }
  // What a drawn card did, for the screens: good or bad news, and the result in a few words.
  function cardResult(card, safe) {
    const amount = card.cash || card.each || card.house || card.raise, good = !!safe || (card.turn ? card.good : amount > 0);
    const label = safe || card.label || (card.house ? "House " : card.raise ? "Salary " : "") + (card.house || card.raise ? (good ? "+" : "−") : good ? "You collect " : "You pay ") + money(amount) + (card.each ? " each" : "");
    return { good, label };
  }
  const article = word => (/^[AEIOU]/.test(word) ? "an " : "a ") + word;

  function draw(g, deck, events) {
    const list = deck === "risky" ? D.risky : D.actions, p = g.players[g.current];
    // In Classic the event is printed on the space.
    const id = classic ? spaces[p.pos].card : g.decks[deck].shift(), card = list[id];
    if (!classic) g.decks[deck].push(id);
    g.card = { deck, id };
    const owner = card.job ? g.players.findIndex(q => !q.home && q.career !== null && careers[q.career].name === card.job) : -1;
    const safe = card.cover && p.cover[card.cover] ? "Insured: nothing to pay" : card.turn === "slump" && !p.shares.length ? "No shares: nothing to lose" : owner === g.current ? "Your own job: nothing to pay" : "";
    events.push({ deck, id, ...(safe && { safe }) });
    log(g, card.text);
    if (card.strand) p.points[card.strand] += D.points.event;
    if (card.turn) return drawTurn(g, card);
    if (safe) return log(g, name(g.current) + (owner === g.current ? " did the job themselves and paid nothing" : " was insured and paid nothing"));
    if (owner >= 0) {
      pay(g, g.current, -card.cash, owner);
      return log(g, name(owner) + " earned a " + money(card.cash) + " fee");
    }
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
  // Classic: every spin of the wheel pays the shares in its number, for retired players too. It also costs
  // the spinner a fee if it is the lucky number of a rival's job.
  function wheelPays(g, events) {
    if (!classic) return;
    g.players.forEach((q, i) => {
      if (!q.shares.includes(g.spin)) return;
      q.cash += D.share.pays;
      log(g, name(i) + "’s share paid " + money(D.share.pays));
    });
    const holder = others(g).find(i => g.players[i].lucky === g.spin);
    if (holder === undefined) return;
    pay(g, g.current, D.luckyPays, holder);
    events.push({ lucky:holder, number:g.spin });
    log(g, name(g.current) + " paid " + name(holder) + " " + money(D.luckyPays) + " for spinning lucky number " + g.spin);
  }
  function land(g, events) {
    const p = g.players[g.current], sp = spaces[p.pos];
    g.phase = "end";
    switch (sp.kind) {
      case "action": case "risky":
        // A yellow space is followed by another spin: events in Classic, Pay Day in our edition.
        if (classic && sp.kind === "action") g.phase = "spin";
        return draw(g, sp.kind, events);
      case "payday":
        if (!classic) g.phase = "spin";
        if (p.career === null) return;
        p.raise += D.promotion;
        events.push({ promoted:p.career });
        log(g, name(g.current) + " stopped on Pay Day and was promoted: " + money(D.promotion) + " more every Pay Day");
        return;
      case "study": g.phase = "study"; return;
      case "moment": return takeMoment(g, events);
      case "tax": {
        const accountant = others(g).find(i => careers[g.players[i].career]?.name === "Accountant") ?? -1, bill = tax(p);
        if (careers[p.career]?.name === "Accountant") return log(g, name(g.current) + " did their own accounts and paid no tax");
        pay(g, g.current, bill, accountant);
        return log(g, name(g.current) + " paid " + money(bill) + " in tax" + (accountant < 0 ? "" : " to " + name(accountant) + ", the accountant"));
      }
      case "night": g.phase = "night"; return;
      case "wager": g.phase = "wager"; return;
      case "baby": case "twins":
        welcome(g, sp.kind === "baby" ? 1 : 2, events);
        if (classic) takeMoment(g, events);
        return;
      case "lawsuit":
        if (others(g).length) g.phase = "lawsuit";
        return;
      case "trade":
        if (p.career !== null && others(g).some(i => g.players[i].career !== null)) g.phase = "swap";
        return;
      case "grad":
        g.offer = { kind:"career", deck:"degree", cards:deal(g, "degree", dealt.degree), after:again };
        if (classic) {
          p.degree = true;
          p.points.learning += D.points.college;
        }
        g.phase = "career";
        return;
      case "marriage": {
        p.spouse = true;
        if (classic) {
          p.points.hearts += D.points.wedding;
          g.phase = again;
          log(g, name(g.current) + " got married");
          return takeMoment(g, events);
        }
        const guests = others(g);
        for (const other of guests) pay(g, other, D.giftPerTeam, g.current);
        return log(g, name(g.current) + " got married and received " + money(guests.length * D.giftPerTeam) + " in gifts");
      }
      case "house":
        g.offer = { kind:"house", cards:deal(g, "house", dealt.house) };
        g.phase = "house";
        return;
      case "fork": g.phase = "road"; return;
      case "retire": g.phase = classic && p.house !== null ? "sell" : "retire"; return;
    }
  }
  // The controller and the game use the same route, including occupied spaces.
  function drive(players, seat, steps) {
    const p = players[seat], path = [];
    let at = p.pos;
    const taken = () => classic && players.some((q, i) => i !== seat && q.pos === at);
    while (path.length < steps || taken()) {
      const next = spaces[at].next;
      at = next.length > 1 ? next.find(n => spaces[n].lane === p.choice) : next[0];
      if (at === undefined) break; // waiting for a fork or retirement decision
      path.push(spaces[at]);
      if (kinds[spaces[at].kind].stop) break;
    }
    return path;
  }
  function move(g, steps, events) {
    const p = g.players[g.current], path = drive(g.players, g.current, steps);
    check(path.length >= steps || kinds[path.at(-1)?.kind]?.stop);
    for (const sp of path) {
      p.pos = sp.id;
      events.push({ hop:p.pos });
      if (sp.kind === "payday") {
        p.cash += salary(p);
        if (classic) p.points.skills += D.points.payday;
        log(g, name(g.current) + " collected " + money(salary(p)) + " on Pay Day");
      }
    }
    land(g, events);
  }

  // Classic extras, bought before a spin and only with cash in hand.
  // Classic bills are printed on the board. Follow the chosen fork, then consider
  // both roads at future forks. A policy cannot protect a space already passed.
  function largestBill(p, cover) {
    const seen = new Set(), ahead = [...spaces[p.pos].next];
    const chosen = ahead.find(id => spaces[id].lane === p.choice);
    if (chosen !== undefined) ahead.splice(0, ahead.length, chosen);
    let bill = 0;
    for (const id of ahead) {
      if (seen.has(id)) continue;
      seen.add(id);
      const sp = spaces[id], card = (sp.kind === "risky" ? D.risky : D.actions)[sp.card];
      if (card?.cover === cover) bill = Math.max(bill, -card.cash);
      ahead.push(...sp.next);
    }
    return bill;
  }
  const canBorrow = p => p.loans < 40;
  const canInsure = (p, cover) => ["car","home"].includes(cover) && !p.cover[cover] && (cover === "car" || p.house !== null) && p.cash >= coverPrice(p, cover) && largestBill(p, cover) > 0;
  const coverPrice = (p, cover) => cover === "home" ? houses[p.house].insurance : D.insurance.car.price;
  const freeShares = g => Array.from({ length:10 }, (_, i) => i + 1).filter(n => !g.players.some(p => p.shares.includes(n)));
  const canShare = p => !p.shares.length && p.cash >= D.share.price;
  const houseSells = (house, spin) => houses[house].sells[spin < 4 ? 0 : spin < 8 ? 1 : 2];
  function retireBonus(dest, spin) {
    const choice = D.retirement[dest];
    return choice.bonus ?? choice.spin.find(([upTo]) => spin <= upTo)[1];
  }
  function apply(state, action) {
    const g = structuredClone(state), events = [], id = g.current, p = g.players[id], { type } = action;
    check(g.phase !== "over" && phases.includes(g.phase));
    const spun = () => {
      check(Number.isInteger(action.spin) && action.spin >= 1 && action.spin <= 10);
      g.spin = action.spin;
      events.push({ spin:g.spin });
    };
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
          g.offer = { kind:"career", deck:"plain", cards:deal(g, "plain", dealt.plain), after:"spin" };
          if (classic) p.points.skills += D.points.early;
          g.phase = "career";
        }
        break;
      case "career": {
        const { cards, deck, after } = g.offer;
        const night = p.career !== null;
        check(type === "career" && cards.includes(action.card) || night && type === "keep");
        if (classic) {
          if (type === "career") {
            leaveJob(g, p);
            takeJob(g, p, action.card);
          }
        } else p.career = action.card;
        giveBack(g, deck, cards.filter(c => c !== action.card));
        log(g, name(id) + (type === "keep" ? " is still " : " became ") + article(careers[p.career].name) + " on " + money(salary(p)) + (classic ? ", lucky number " + p.lucky : ""));
        g.offer = null;
        g.phase = after;
        break;
      }
      case "spin":
        if (classic && type === "insure") {
          check(canInsure(p, action.cover));
          pay(g, id, coverPrice(p, action.cover));
          p.cover[action.cover] = true;
          log(g, name(id) + " bought " + D.insurance[action.cover].name.toLowerCase());
          break;
        }
        if (classic && type === "share") {
          check(freeShares(g).includes(action.number) && canShare(p));
          pay(g, id, D.share.price);
          p.shares.push(action.number);
          log(g, name(id) + " bought the share in number " + action.number);
          break;
        }
        if (classic && type === "repay") {
          check(p.loans && p.cash >= loanRepay);
          p.cash -= loanRepay;
          p.loans--;
          log(g, name(id) + " repaid a loan with " + money(loanRepay));
          break;
        }
        if (classic && type === "borrow") {
          check(canBorrow(p));
          p.cash += loanUnit;
          p.loans++;
          log(g, name(id) + " borrowed " + money(loanUnit) + " from the bank");
          break;
        }
        check(type === "spin");
        spun();
        log(g, name(id) + " spun " + g.spin);
        wheelPays(g, events);
        move(g, g.spin, events);
        break;
      case "road":
        check(type === "road" && lanes[spaces[p.pos].lane].next.includes(action.lane));
        p.choice = action.lane;
        log(g, name(id) + " took the " + lanes[action.lane].title.toLowerCase());
        g.phase = again;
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
        g.phase = again;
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
          // The job moves, with its lucky number in Classic. Pay rises stay with whoever earned them.
          [p.career, other.career] = [other.career, p.career];
          if (classic) [p.lucky, other.lucky] = [other.lucky, p.lucky];
          log(g, name(id) + " swapped jobs with " + name(to) + " and is now " + article(careers[p.career].name) + " on " + money(salary(p)));
        }
        g.phase = "end";
        break;
      case "study":
        g.phase = again;
        if (type === "study") {
          pay(g, id, D.study.fee, others(g).find(i => careers[g.players[i].career]?.name === "Teacher") ?? -1);
          p.raise += D.study.raise;
          if (classic) p.points.learning += D.points.night;
          events.push({ studied:D.study.raise });
          log(g, name(id) + " went to night school: " + money(D.study.raise) + " more every Pay Day");
          break;
        }
        check(type === "family");
        spun();
        wheelPays(g, events);
        welcome(g, g.spin <= D.study.one ? 1 : 2, events);
        takeMoment(g, events);
        break;
      case "game": {
        const { picks } = g.game;
        check(type === "play" && Number.isInteger(action.seat) && picks[action.seat] === null && legalPick(g, action.pick));
        picks[action.seat] = action.pick;
        if (picks.includes(null)) break;
        // The wheel only spins once every guess is in.
        if (g.game.kind === "guess") spun();
        finishGame(g, events);
        break;
      }
      case "night":
        g.phase = "end";
        if (type === "keep") {
          log(g, name(id) + " turned the course down");
          break;
        }
        check(type === "study");
        pay(g, id, D.nightFee, others(g).find(i => careers[g.players[i].career]?.name === "Teacher") ?? -1);
        log(g, name(id) + " paid " + money(D.nightFee) + " to retrain");
        p.degree = true;
        p.points.learning += D.points.night;
        g.offer = { kind:"career", deck:"degree", cards:deal(g, "degree", dealt.degree), after:"end" };
        g.phase = "career";
        break;
      case "wager": {
        g.phase = "end";
        if (type === "keep") {
          log(g, name(id) + " kept their money");
          break;
        }
        check(type === "wager" && Number.isInteger(action.number) && action.number >= 1 && action.number <= 10);
        pay(g, id, D.wager.stake);
        spun();
        log(g, name(id) + " bet on " + action.number + " and spun " + g.spin);
        wheelPays(g, events);
        const won = g.spin === action.number;
        if (won) p.cash += D.wager.wins;
        events.push({ wager:won });
        log(g, name(id) + (won ? " won " + money(D.wager.wins) : " lost the " + money(D.wager.stake) + " bet"));
        break;
      }
      case "sell": {
        check(type === "sell");
        spun();
        wheelPays(g, events);
        const got = houseSells(p.house, g.spin);
        p.cash += got;
        events.push({ sold:got });
        log(g, name(id) + " spun " + g.spin + " and sold the " + houses[p.house].name.toLowerCase() + " for " + money(got));
        giveBack(g, "house", [p.house]);
        p.house = null;
        p.cover.home = false;
        g.phase = "retire";
        break;
      }
      case "retire": {
        check(type === "retire" && [0, 1].includes(action.dest));
        const home = spaces[laneStart[["meadow","summit"][action.dest]]];
        if (classic) {
          const owed = p.loans;
          while (p.loans && p.cash >= loanRepay) {
            p.cash -= loanRepay;
            p.loans--;
          }
          if (owed > p.loans) log(g, name(id) + " repaid " + (owed - p.loans) + (owed - p.loans === 1 ? " loan" : " loans"));
          leaveJob(g, p);
          p.cover = { car:false, home:false };
          p.pos = home.id;
          events.push({ hop:home.id });
          log(g, name(id) + " retired to " + D.retirement[action.dest].name);
          p.home = { dest:action.dest, order:g.retired, bonus:0, arrival:0 };
          if (!action.dest) takeMoment(g, events);
          g.retired++;
          g.phase = "end";
          break;
        }
        if (action.dest) spun();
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

  // A computer's answer to a round game. Better players tap faster and grab a little more often.
  function gamePick(g, seat, tier = 1, random = Math.random) {
    const within = (low, high) => low + Math.floor(random() * (high - low + 1));
    switch (g.game.kind) {
      case "taps": return within(16 + tier * 4, 30 + tier * 4);
      case "guess": return tier ? within(3, 8) : within(1, 10);
      case "light": return tier < 2 && random() < .1 ? 0 : within(300 - tier * 30, 560 - tier * 50);
      case "share": return random() < .25 + tier * .05 ? 1 : 0;
      default: return within(0, g.players.length);
    }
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
    const base = i => careers[g.players[i].career].salary;
    switch (g.phase) {
      case "game": {
        const seat = g.game.picks.indexOf(null);
        return { type:"play", seat, pick:gamePick(g, seat, tier, rng) };
      }
      case "study": {
        // A bigger family is worth the same on the day. Night school pays back over every Pay Day still ahead.
        if (tier < 2) return { type:rng() < .5 ? "study" : "family" };
        const gain = remainingPayDays(p.pos, "family") * D.study.raise - D.study.fee - (p.cash < D.study.fee ? loanRepay - loanUnit : 0);
        return { type:gain > (classic ? 45000 : 24000) ? "study" : "family" };
      }
      case "fork": {
        // Both starts are worth the same, so the computer mixes them.
        return { type:"start", lane:rng() < .5 ? "college" : "career" };
      }
      case "career": {
        const sorted = [...g.offer.cards].sort((a, b) => appeal(b) - appeal(a));
        if (p.career !== null && appeal(p.career) >= appeal(sorted[0])) return { type:"keep" };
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
        if (classic) return { type:"road", lane:behind > 60000 ? "risky" : "family" };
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
          const best = [...candidates].sort((a, b) => base(b) - base(a))[0];
          return base(best) >= base(id) + 4000 ? { type:"swap", target:best } : { type:"keep" };
        }
        if (tier === 2) {
          const best = [...candidates].sort((a, b) => base(b) - base(a))[0];
          return base(best) > base(id) ? { type:"swap", target:best } : { type:"keep" };
        }
        // Expert: swap for any strictly higher salary, favoring taking the top career from the leading rival.
        const better = candidates.filter(i => base(i) > base(id));
        if (!better.length) return { type:"keep" };
        const best = better.sort((a, b) =>
          (base(b) + (worth(g, b) >= topRival ? 3000 : 0)) -
          (base(a) + (worth(g, a) >= topRival ? 3000 : 0)) || worth(g, b) - worth(g, a))[0];
        return { type:"swap", target:best };
      }
      case "night": return { type:p.cash >= D.nightFee && (tier ? !careers[p.career].degree : rng() < .5) ? "study" : "keep" };
      case "wager": return p.cash >= D.wager.stake * 3 && rng() < .6 ? { type:"wager", number:1 + Math.floor(rng() * 10) } : { type:"keep" };
      case "sell": return { type:"sell" };
      case "retire": {
        if (classic && tier) {
          // The estate only pays the richest team there, so it is for whoever is ahead.
          const rich = g.players.every((q, i) => i === id || q.home?.dest === 0 || worth(g, i) + (q.home || tier < 2 ? 0 : remainingPayDays(q.pos, q.choice) * salary(q)) < worth(g, id));
          return { type:"retire", dest:rich ? 1 : 0 };
        }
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
      default: {
        // Insurance and a share pay off over a long road, so they are bought early and never with the last of the cash.
        if (classic && tier && laneStart.road4 + 8 > p.pos) {
          const cover = ["car","home"].find(c => canInsure(p, c) && p.cash >= coverPrice(p, c) + 10000 && coverPrice(p, c) <= 30000);
          if (cover) return { type:"insure", cover };
          // A share needs about fifty more spins, by everyone together, to earn its price back.
          const spins = g.players.reduce((sum, q) => sum + (q.home ? 0 : Math.max(0, laneStart.meadow - q.pos) / 5), 0);
          if (tier > 1 && canShare(p) && p.cash >= D.share.price + 15000 && spins * D.share.pays / 10 > D.share.price) {
            const free = freeShares(g);
            if (free.length) return { type:"share", number:free[Math.floor(rng() * free.length)] };
          }
        }
        return { type:"spin" };
      }
    }
  }

  // Smooth the authored route and drop each lane's spaces evenly along it.
  const layout = () => trace().points;
  // The places of all spaces, and each lane's curve: at(s) is the point s along it. A space keeps its own s.
  function trace() {
    const result = new Array(spaces.length), curves = {};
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
      const at = s => {
        let j = 1;
        while (j < curve.length - 1 && curve[j].s < s) j++;
        const a = curve[j - 1], b = curve[j], f = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
        return { x:a.x + (b.x - a.x) * f, z:a.z + (b.z - a.z) * f, angle:Math.atan2(b.z - a.z, b.x - a.x) };
      };
      curves[lane] = { at };
      for (let k = 0; k < n; k++) result[first + k] = { ...at(total * (k + 1) / n), s:total * (k + 1) / n };
    }
    result[0].angle = Math.atan2(result[laneStart.career].z - result[0].z, result[laneStart.career].x - result[0].x);
    return { points:result, curves };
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
    if (classic) {
      const bool = x => typeof x === "boolean";
      if (g.edition !== "classic" || g.rules !== 3 || !["rich","life"].includes(g.goal) || !g.players.every(p => (p.career === null ? p.lucky === null :
          int(p.lucky, 11) && (p.lucky === D.police) === (careers[p.career].name === "Police officer")) &&
          bool(p.degree) && p.cover && bool(p.cover.car) && bool(p.cover.home) && Array.isArray(p.shares) && p.shares.every(n => int(n, 11) && n > 0) &&
          p.points && Object.keys(D.strands).every(key => int(p.points[key], 1e4)))) return false;
      const shares = g.players.flatMap(p => p.shares), pile = key => Array.isArray(g.decks?.[key]) ? g.decks[key] : [null];
      if (new Set(shares).size !== shares.length || pile("estate").length !== D.estateMoments ||
        !whole([...pile("lucky"), ...g.players.map(p => p.lucky).filter(n => n !== null && n !== D.police)], [1, 2, 3, 4, 5, 6, 7, 8, 9])) return false;
    } else if (g.edition !== undefined) return false;
    for (const key of ["career","house"]) {
      const held = g.players.map(p => p[key]).filter(x => x !== null);
      if (new Set(held).size !== held.length) return false;
    }
    for (const [key, size] of Object.entries(deckSizes)) {
      if (!whole(g.decks?.[key], Array.from({length:size}, (_, i) => i))) return false;
    }
    if (!whole([...(Array.isArray(g.decks?.moment) ? g.decks.moment : [null]), ...(classic ? g.decks.estate : []), ...g.players.flatMap(p => p.moments)], D.moments.map((_, i) => i))) return false;
    const offer = g.offer;
    if (offer && (!["career","house"].includes(offer.kind) || !Array.isArray(offer.cards) || !offer.cards.every(x => int(x)) ||
        // An older match of our edition was dealt two jobs to choose from.
        offer.cards.length !== (offer.kind === "house" ? dealt.house : dealt[offer.deck]) && !(!classic && offer.kind === "career" && offer.cards.length === 2))) return false;
    for (const [deck, ids, field] of [["degree", degreeIds, "career"], ["plain", plainIds, "career"],
        ["house", houses.map((_, i) => i), "house"]]) {
      const mine = g.players.map(p => p[field]).filter(x => x !== null && ids.includes(x));
      const offered = offer && (offer.kind === "house" ? deck === "house" : offer.deck === deck) ? offer.cards : [];
      if (!whole([...(Array.isArray(g.decks?.[deck]) ? g.decks[deck] : [null]), ...mine, ...offered], ids)) return false;
    }
    const p = g.players[g.current], here = spaces[p.pos];
    const needsOffer = g.phase === "career" || g.phase === "house";
    if (needsOffer !== !!offer || (offer && (offer.kind === "house") !== (g.phase === "house"))) return false;
    if (g.games !== undefined && g.games !== true) return false;
    if ((g.phase === "game") !== !!g.game) return false;
    if (g.game && !(D.rounds.kinds.includes(g.game.kind) && list(g.game.picks, count, n => n === null || legalPick(g, n)) && g.game.picks.includes(null))) return false;
    switch (g.phase) {
      case "study": return here.kind === "study";
      case "fork": return !p.started && p.pos === 0;
      case "career":
        return ["spin","end"].includes(offer.after) &&
          (offer.after === "spin" && !p.pos ? p.started && p.pos === 0 && p.career === null && offer.deck === "plain"
            : here.kind === "grad" && offer.deck === "degree" && offer.after === again || here.kind === "night" && offer.after === "end" && p.career !== null) &&
          offer.cards.every(c => (offer.deck === "degree" ? degreeIds : plainIds).includes(c)) &&
          !offer.cards.includes(p.career) && new Set(offer.cards).size === offer.cards.length;
      case "house": return here.kind === "house" && new Set(offer.cards).size === dealt.house;
      case "road": return here.kind === "fork";
      case "lawsuit": return here.kind === "lawsuit";
      case "swap": return here.kind === "trade";
      case "night": return here.kind === "night";
      case "wager": return here.kind === "wager";
      case "sell": return here.kind === "retire" && p.house !== null;
      case "retire": return here.kind === "retire" && (!classic || p.house === null);
      case "spin":
        return p.started && (here.next.length < 2 || lanes[p.choice] && here.next.some(n => spaces[n].lane === p.choice));
      default: return true;
    }
  }
  return { gamePick, gamePays, spots, create, apply, valid, ai, actor, layout, trace, salary, sale, breakdown, worth, finalScores,
    drive, passengers, memories, retireBonus, others, tax, canBorrow, largestBill, canInsure, coverPrice, canShare, freeShares, houseSells, lifePoints, cardResult, ...D };
}
globalThis.GamesBoardRoads = {
  scenic:roadRules(RoadOfLifeData), classic:roadRules(RoadOfLifeClassic),
  // The rules a match was started with, and the way to switch to an edition.
  of(match) { return match?.edition === "classic" ? this.classic : this.scenic; },
  use(edition) { return globalThis.GamesBoardRoad = edition === "classic" ? this.classic : this.scenic; },
};
GamesBoardRoads.use("scenic");
