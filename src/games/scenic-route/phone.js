// The Road of Life phone screen: what to do now, the road ahead, your money, and your life so far.
// phone.html loads this with the board, the cards and the rules when a match starts.
const roadPhone = (() => {
  let R = GamesBoardRoad;
  const root = make("div", "road");
  const cash = n => (n < 0 ? "−\u2060" : "") + "£" + Math.abs(n).toLocaleString("en-GB");
  let d, key = "", sent = false;

  function order(n = 0) {
    if (sent) return;
    sent = true;
    root.querySelectorAll("button").forEach(b => b.disabled = true);
    buzz(20);
    send("go", [d.step, n]);
    const was = key;
    setTimeout(() => { if (key === was) { sent = false; draw(); } }, 2500);
  }
  // Our own drawings of houses and workplaces. They are fixed text from art.js, never anything a player typed.
  const Art = GamesBoardRoadArt;
  const picture = svg => { const box = make("span", "art"); box.innerHTML = svg; return box; };
  const symbol = icon => icon.startsWith("<svg") ? picture(icon) : make("i", "", icon);
  // A card to choose: a picture, a name and what it means for you.
  function choice(n, icon, title, note, tint) {
    const b = make("button", "life-card", symbol(icon), make("b", "", title), make("small", "", note));
    if (tint) b.style.setProperty("--tint", tint);
    b.onclick = () => order(n);
    return b;
  }
  function wheel() {
    // In Classic the wheel is the TV's, and a dot marks a number that is lucky for somebody's job.
    const b = make("button", "spin" + (R.edition ? " classic" : ""), ...Array.from({ length:10 }, (_, i) => {
      const owner = R.edition && d.players.find(p => p.lucky === i + 1), n = make("i", owner ? "held" : "", String(i + 1));
      if (owner) n.style.setProperty("--owner", owner.color);
      n.style.transform = `rotate(${i * 36 + (R.edition ? 0 : 18)}deg)`;
      return n;
    }), make("b", "", "SPIN"));
    b.setAttribute("aria-label", "Spin the wheel");
    let from = null;
    b.onpointerdown = e => { from = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); };
    // A flick across the wheel spins it, and so does a tap.
    b.onpointermove = e => {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 45) return;
      from = null;
      b.classList.add("going");
      order();
    };
    b.onpointerup = b.onpointercancel = () => { from = null; };
    b.onclick = () => { b.classList.add("going"); order(); };
    return b;
  }
  // What a card adds in a Full life match.
  const gain = (key, n) => d.goal === "life" && key ? [make("b", "", "+" + n + " " + R.strands[key].icon + " " + R.strands[key].name)] : [];
  function drawnCard(place) {
    if (d.card.deck === "moment") {
      const memory = R.moments[d.card.id];
      return make("div", "drawn memory", make("small", "", "⭐ Life moment"), make("i", "", memory.icon), make("p", "", memory.text),
        ...gain(memory.strand, R.points?.moment), make("strong", "", "Worth " + cash(memory.value)));
    }
    const card = (d.card.deck === "risky" ? R.risky : R.actions)[d.card.id], { good, label } = R.cardResult(card, d.card.safe);
    return make("div", "drawn " + (good ? "good" : "bad"), make("small", "", good ? "▲ Good news" : "▼ Bad news"), make("i", "", place.icon), make("p", "", card.text),
      ...gain(card.strand, R.points?.event), make("strong", "", label));
  }
  // The spaces a spin could reach. Every car halts at the first red stop.
  function road(me) {
    if (me.home || !me.started) return [];
    const list = [];
    let pay = 0, stop = 0, skipped = false;
    for (let roll = 1; roll <= 10; roll++) {
      const path = R.drive(d.players, d.seat, roll), sp = path.at(-1);
      if (!sp) break;
      if (!pay && path.some(space => space.kind === "payday")) pay = roll;
      if (path.length > roll) skipped = true;
      list.push(sp);
      if (R.kinds[sp.kind].stop) { stop = roll; break; }
    }
    if (!list.length) return [];
    const hint = [pay && "💷 Pay Day on " + pay + "+", stop && "🛑 Stop on " + stop + "+",
      skipped && "You drive past occupied spaces."].filter(Boolean).join(" · ");
    return [make("div", "label", "Your road ahead"), make("div", "ahead", ...list.map((sp, i) => {
      const last = stop && i === list.length - 1;
      const card = R.edition && sp.card !== undefined && (sp.kind === "risky" ? R.risky : R.actions)[sp.card], safe = card && (card.cover && me.cover[card.cover] ? "Insured" : card.job && R.careers[me.career]?.name === card.job ? "Own job" : ""),
        good = card && R.cardResult(card, safe).good;
      const tile = make("div", "tile" + (last ? " stop" : card ? good ? " good" : " bad" : ""), make("small", "", last && i < 9 ? i + 1 + "+" : String(i + 1)), make("i", "", sp.icon), make("b", "", card ? sp.name : R.kinds[sp.kind].name), ...(card?.cash ? [make("em", "", safe || (good ? "+" : "−") + "£" + Math.abs(card.cash) / 1000 + "k")] : []));
      tile.style.setProperty("--tint", sp.kind === "action" && !R.edition ? R.places[sp.lane].color : R.kinds[sp.kind].color);
      return tile;
    })), ...(hint ? [make("p", "hint", hint)] : [])];
  }
  // Your car from above, with a peg for everybody in it.
  function car(me) {
    const seats = [me.color, ...(me.spouse ? ["#ffd45c"] : []), ...Array.from({ length:me.kids }, (_, k) => k % 2 ? "#ff88c0" : "#5ab6ff")];
    const body = make("div", "car", ...Array.from({ length:Math.max(6, seats.length + seats.length % 2) }, (_, i) => {
      const peg = make("i", !seats[i] ? "empty" : arrived() && i >= seats.length - arrival.kids ? "born" : "");
      if (seats[i]) peg.style.background = seats[i];
      return peg;
    }));
    body.style.setProperty("--tint", me.color);
    body.setAttribute("role", "img");
    body.setAttribute("aria-label", seats.length + (seats.length === 1 ? " person" : " people") + " in your car");
    return body;
  }
  // A new child floats in under a balloon, then pops up in the car.
  let arrival = { kids:0, until:0 };
  const arrived = () => performance.now() < arrival.until;
  const balloons = () => arrived() ? [make("div", "arrival", ...Array.from({ length:Math.min(2, arrival.kids) }, () => make("span", "", "🎈", make("br"), "👶")),
    make("b", "", arrival.kids > 1 ? "Twins! Welcome aboard" : "A new baby! Welcome aboard"))] : [];

  // The little game after every round. Everyone answers at once on their own phone.
  // A tapping race or a wait for green keeps its own clock, and nothing else is drawn over it.
  let race = null, answered = null;
  const pickWords = (kind, n) => ({ taps:n + " honks", guess:"You guessed " + n, light:n ? (n / 1000).toFixed(2) + " seconds" : "Too soon!", share:n ? "You grabbed" : "You shared", park:"You chose space " + (n + 1) })[kind];
  function answer(n) {
    const mine = answered = { round:d.game.round, n };
    race = null;
    order(n);
    draw();
    setTimeout(() => { if (answered === mine && d.game?.mine === null) { answered = null; sent = false; draw(); } }, 3000);
  }
  function begin(kind) {
    const mine = race = { round:d.game.round, taps:0, green:0 };
    const later = (ms, then) => setTimeout(() => { if (race === mine) then(); }, ms);
    draw();
    const big = root.querySelector(".big");
    if (kind === "taps") {
      later(5000, () => answer(Math.min(99, mine.taps)));
      big.onpointerdown = () => { big.replaceChildren("📯 ", String(++mine.taps)); buzz(12); };
      big.onclick = e => { if (!e.detail) big.onpointerdown(); };
    } else {
      big.onpointerdown = () => answer(mine.green ? Math.max(1, Math.min(9999, Math.round(performance.now() - mine.green))) : 0);
      big.onclick = e => { if (!e.detail) big.onpointerdown(); };
      later(1500 + Math.random() * 3000, () => {
        mine.green = performance.now();
        big.classList.add("go");
        big.textContent = "GO!";
        buzz(40);
        later(5000, () => answer(5000));
      });
    }
  }
  function roundGame() {
    const { kind, done } = d.game, { name, icon, how, wins } = R.roundGames[kind], title = icon + " " + name;
    const mine = d.game.mine ?? (answered?.round === d.game.round ? answered.n : null);
    if (mine !== null) {
      const left = d.players.filter((_, i) => !done[i] && i !== d.seat).map(p => p.name);
      return [title, [make("p", "big-answer", pickWords(kind, mine)), make("p", "soft", left.length ? "Waiting for " + left.join(", ") + "." : "Watch the TV!")]];
    }
    if (race) return [title, [make("button", "big " + kind, kind === "taps" ? "📯 Honk!" : "Wait…")]];
    const rule = make("p", "", how + " ", make("b", "", wins + ".")), pick = (text, n, className = "primary") => { const b = make("button", className, text); b.onclick = () => answer(n); return b; };
    if (kind === "taps" || kind === "light") { const go = make("button", "primary", "Start"); go.onclick = () => begin(kind); return [title, [rule, go]]; }
    if (kind === "guess") return [title, [rule, make("div", "numbers", ...Array.from({ length:10 }, (_, i) => pick(String(i + 1), i + 1, "")))]];
    if (kind === "share") return [title, [rule, pick("🤝 Share · " + cash(R.rounds.prize) + " each", 0), pick("✋ Grab · " + cash(R.rounds.prize * 2) + " if nobody else does", 1)]];
    return [title, [rule, ...R.spots({ players:d.players }).map((pay, n) => pick("🅿️ Space " + (n + 1) + " · " + cash(pay), n))]];
  }
  // Every job with its salary, whenever you want to look.
  let jobsOpen = false;
  function jobs() {
    const list = R.careers.map((job, id) => ({ job, held:d.players.find(p => p.career === id) })).sort((a, b) => b.job.salary - a.job.salary);
    const box = make("details", "jobs", make("summary", "", "💼 All jobs and salaries"), ...list.map(({ job, held }) => {
      const row = make("div", "job", picture(Art.job(job)), make("b", "", job.icon + " " + job.name), make("strong", "", cash(job.salary)),
        make("small", "", [held ? (held === d.players[d.seat] ? "Your job" : held.name + " has this job") : job.degree ? "🎓 Needs a degree" : "No degree needed", job.perk].filter(Boolean).join(" · ")));
      if (held) row.style.setProperty("--tint", held.color);
      return row;
    }));
    box.open = jobsOpen;
    box.ontoggle = () => { jobsOpen = box.open; };
    return box;
  }
  // How long until this seat drives again, skipping cars that are already home.
  function wait() {
    let turns = 0;
    for (let i = d.current; i !== d.seat && turns < 4; i = (i + 1) % d.players.length) if (!d.players[i].home) turns++;
    return d.players[d.seat].home ? "over. Enjoy your retirement" : turns <= 1 ? "next" : "in " + turns + " turns";
  }
  // The heading, and what can be done about it.
  function page(me, place) {
    if (d.busy) return ["Watch the TV!", []];
    if (d.game) return roundGame();
    if (d.current !== d.seat) return [d.players[d.current].name + (d.phase === "spin" ? " is about to spin" : " is choosing"), [...(d.news ? [make("p", "", d.news)] : []), make("p", "soft", "Your turn is " + wait() + ".")]];
    const homes = R.retirement, others = d.players.map((p, i) => [p, i]).filter(([p, i]) => i !== d.seat && !p.home);
    switch (d.phase) {
      case "fork": return ["Choose your start", [make("div", "life-cards",
        choice(0, Art.place("college"), "🎓 College", "Borrow " + cash(R.tuitionLoans * R.loanUnit) + ". Better careers later.", R.places.college.color),
        choice(1, Art.place("career"), "🧰 Career now", "No debt. Pick a job today.", R.places.career.color))]];
      case "career": return ["Pick a career", [make("div", "life-cards", ...d.offer.map(c =>
        choice(c, Art.job(R.careers[c]), R.careers[c].name, cash(R.careers[c].salary) + " every Pay Day" + (R.edition ? ". " + R.careers[c].perk : ""), "#3b6fd6")),
        ...(me.career === null ? [] : [choice(99, Art.job(R.careers[me.career]), "Keep my job", R.careers[me.career].name + " · " + cash(R.salary(me)), me.color)])),
        ...(R.edition && me.career === null ? [make("p", "", "Your lucky number is dealt next.")] : [])]];
      case "study": return ["Family or night school?", [make("p", "", "Would you rather have more family, or go to night school?"), make("div", "life-cards",
        choice(0, Art.house(1), "👶 More family", "Spin 1 to " + R.study.one + " for a baby, " + (R.study.one + 1) + " to 10 for twins. You get a life moment too.", "#ff7ebb"),
        choice(1, Art.job({ name:"Teacher", icon:"🌙" }), "🌙 Night school", "Pay " + cash(R.study.fee) + " and earn " + cash(R.study.raise) + " more every Pay Day.", "#3d5fe0"))]];
      case "night": return ["Retraining", [make("p", "", "Train for a job that needs a degree? You see three before you choose."), make("div", "life-cards", choice(1, "📒", "Retrain", "Pay " + cash(R.nightFee), "#3d5fe0"), choice(99, "🛋️", "Not today", "Stay as I am", me.color))]];
      case "wager": return ["Spin to win", [make("p", "", "Bet " + cash(R.wager.stake) + " on a number. If you spin it, you win " + cash(R.wager.wins) + "."), numbers(Array.from({ length:10 }, (_, i) => i + 1), 0),
        button("No bet", 99, "")]];
      case "sell": {
        const house = R.houses[me.house];
        return ["Sell your house", [make("p", "", "Spin the wheel for the price of your " + house.name.toLowerCase() + ":"), make("p", "", "1 to 3 " + cash(house.sells[0]) + " · 4 to 7 " + cash(house.sells[1]) + " · 8 to 10 " + cash(house.sells[2])), wheel()]];
      }
      case "road": return ["Fork in the road", [make("div", "life-cards",
        choice(0, Art.place("family"), "🎡 Family road", "Babies and steady Pay Days.", R.places.family.color), choice(1, Art.place("risky"), "🎰 Risky road", "Big wins and big losses.", R.places.risky.color))]];
      case "house": return ["Buy a house", [make("p", "", "You must buy one. The bank lends whatever you are short."), make("div", "life-cards", ...d.offer.map(c =>
        choice(c, Art.house(c), R.houses[c].name, "Pay " + cash(R.houses[c].price) + " · sells for " + (R.edition ? cash(R.houses[c].sells[0]) + " to " + cash(R.houses[c].sells[2]) : cash(R.houses[c].sale)) +
          (me.cash < R.houses[c].price ? " · needs " + Math.ceil((R.houses[c].price - me.cash) / R.loanUnit) + (Math.ceil((R.houses[c].price - me.cash) / R.loanUnit) === 1 ? " more loan" : " more loans") : ""), "#4cb86a")))]];
      case "lawsuit": return ["Who will you sue?", [make("p", "", "They pay you " + cash(R.lawsuit) + "."), make("div", "life-cards list", choice(98, "🎲", "Random player", "Draw a name", me.color), ...others.map(([p, i]) => choice(i, "⚖️", p.name, cash(p.cash) + " in cash", p.color)))]];
      case "swap": return ["Swap jobs?", [make("p", "", "They get your job in return." + (R.edition ? " The lucky number goes with the job." : "") + (me.raise ? " Your pay rises stay with you." : "")), make("div", "life-cards", choice(98, "🎲", "Random swap", "Draw a player with a job", me.color), ...others.filter(([p]) => p.career !== null).map(([p, i]) =>
        choice(i, Art.job(R.careers[p.career]), "Take " + p.name + "’s job", R.careers[p.career].name + " · " + cash(R.careers[p.career].salary + (me.raise || 0)), p.color)),
        choice(99, Art.job(R.careers[me.career]), "Keep my job", R.careers[me.career].name + " · " + cash(R.salary(me))))]];
      case "retire": return ["Time to retire", [make("div", "life-cards", choice(0, Art.place("meadow"), homes[0].name, homes[0].note, R.places.meadow.color), choice(1, Art.place("summit"), homes[1].name, homes[1].note, R.places.summit.color))]];
      case "end": {
        const done = make("button", "primary", "End turn");
        done.onclick = () => order();
        return [place.icon + " " + place.name, [...(d.card ? [drawnCard(place)] : []), ...(d.card && (!R.edition || (d.card.deck === "moment" ? R.moments : d.card.deck === "risky" ? R.risky : R.actions)[d.card.id].text === d.news) ? [] : [make("p", "", d.news)]), done]];
      }
      default: return [me.pos && (R.edition ? R.kinds[place.kind].stop || place.kind === "action" : place.kind === "payday") ? "Spin again!" : "Your turn: spin!", [...(d.card ? [drawnCard(place)] : []), wheel(), make("p", "", "Tap or flick the wheel."), ...shop(me)]];
    }
  }
  const button = (text, n, className = "primary", disabled = false) => {
    const b = make("button", className, text);
    b.disabled = disabled;
    b.onclick = () => order(n);
    return b;
  };
  const numbers = (list, from) => make("div", "numbers", ...list.map(n => button(String(n), from + n, "")));
  // Classic: loans, which can be taken or repaid before any spin.
  function bank(me, mine) {
    const box = make("div", "bank" + (me.loans ? " owing" : ""), make("b", "", me.loans ? "🏦 You owe " + cash(me.loans * R.loanRepay) : "🏦 No loans"),
      make("p", "", me.loans ? me.loans + (me.loans === 1 ? " loan" : " loans") + (R.edition ? ", " : ". Each is repaid with ") + cash(R.loanRepay) + (R.edition ? " each to repay. Pay early or when you retire." : " at the end.") : "The bank lends " + cash(R.loanUnit) + ", and you repay " + cash(R.loanRepay) + "."));
    if (mine) box.append(make("div", "", button("Repay " + cash(R.loanRepay), 50, "", !me.loans || me.cash < R.loanRepay), button("Borrow " + cash(R.loanUnit), 51, "", !R.canBorrow(me))));
    return box;
  }
  // Classic: insurance, and a share in one number of the wheel.
  function shop(me) {
    if (!R.edition) return [];
    const covers = ["car","home"].filter(c => R.canInsure(me, c)).map(c => {
      const price = R.coverPrice(me, c);
      return choice(c === "car" ? 20 : 21, R.insurance[c].icon, "Buy " + R.insurance[c].name,
        cash(price) + " once · Skip " + c + " accident bills up to " + cash(R.largestBill(me, c)) + ". Leaves " + cash(me.cash - price) + ".", "#3b6fd6");
    });
    const free = R.freeShares(d), offer = R.canShare(me) && free.length;
    const shop = make("details", "shop", make("summary", "", "Bank & extras · Optional", make("small", "", cash(me.cash) + " cash · " + (me.loans ? "You owe " + cash(me.loans * R.loanRepay) : "No debt"))),
      ...(covers.length ? [make("div", "life-cards list", ...covers)] : []),
      ...(offer ? [make("details", "shares", make("summary", "", "📈 Buy a share · " + cash(R.share.price)),
        make("p", "", "Tap a number to buy it. Each time anyone spins it, even after you retire, you get " + cash(R.share.pays) + ". You need " + Math.ceil(R.share.price / R.share.pays) + " hits to recover the cost. A slump can take it away."),
        numbers(free, 30))] : []), bank(me, true));
    // A redraw leaves open what this player had open.
    for (const box of [shop, shop.querySelector(".shares")]) if (box) box.open = !!root.querySelector("." + box.className + "[open]") && root.dataset.owner === String(d.seat);
    root.dataset.owner = d.seat;
    return [shop];
  }
  // Classic: the number that makes every rival pay you.
  const lucky = me => me.lucky ? [make("div", "lucky", make("strong", "", String(me.lucky)), make("b", "", "Your lucky number"), make("small", "", "Anyone else who spins it pays you " + cash(R.luckyPays) + "."))] : [];
  // A Full life match: what each part of life is worth so far.
  const life = me => me.life ? [make("div", "life", ...[["💷", "Money", me.life.wealth], ...Object.entries(R.strands).map(([key, { icon, name }]) => [icon, name, me.life[key]])].map(([icon, name, n]) =>
    make("div", "", make("i", "", icon), make("b", "", String(n)), make("small", "", name))), make("p", "", me.life.total + " points so far"))] : [];
  const fact = (icon, title, note) => make("div", "fact", symbol(icon), make("b", "", title), make("small", "", note));
  function draw() {
    const me = d.players[d.seat], place = R.spaces[me.pos], [title, moves] = page(me, place), job = R.careers[me.career], house = R.houses[me.house];
    root.style.setProperty("--place", R.places[place.lane].color);
    root.classList.toggle("mine", !d.busy && (d.game ? d.game.mine === null : d.current === d.seat));
    root.replaceChildren(...balloons(), make("h2", "", title), make("div", "moves", ...moves), ...road(me),
      make("div", "purse", car(me), make("small", "", "Your cash"), make("strong", "", cash(me.cash)), make("span", "", (me.worth < 0 ? "In debt overall: " : "Worth so far ") + cash(me.worth))),
      ...(me.home || d.current === d.seat && !d.busy && d.phase === "spin" && R.edition ? [] : [bank(me, false)]), ...life(me), ...lucky(me),
      make("div", "facts", fact(job ? Art.job(job) : (me.home ? "🌅" : "🔎"), job?.name || (me.home ? "Retired" : "No career yet"), job ? cash(R.salary(me)) + " every Pay Day" : me.home ? "No more Pay Days" : "Pay Day pays nothing"),
        fact(house ? Art.house(me.house) : "🔑", house?.name || (me.home || place.kind === "retire" ? "House sold" : "No house yet"), house ? (R.edition ? "Cost " + cash(house.price) + ". A spin sets the sale price" : "Sells for " + cash(R.sale(me))) : me.home || place.kind === "retire" ? "The money is in your cash" : "You buy one on the way"),
        fact("⭐", me.moments + (me.moments === 1 ? " life moment" : " life moments"), me.moments ? "Worth " + cash(me.memories) + " at the end" : "Land on a star to collect one"),
        fact("👪", me.kids ? me.kids + (me.kids === 1 ? " child" : " children") : me.spouse ? "Married" : "Just you so far", me.kids ? "Worth " + cash(me.kids * R.childBonus) + " at the end" : "Your family rides in the car"),
        ...(R.edition ? [fact("🛡️", ["car","home"].filter(c => me.cover[c]).map(c => R.insurance[c].name).join(" and ") || "No insurance", me.home ? "Cover ends at retirement" : "Only matching accident bills are covered"),
          fact("📈", me.shares.length ? "Share in " + me.shares.join(" and ") : "No share", me.shares.length ? "Pays " + cash(R.share.pays) + " on any matching spin" : "A share pays when its number comes up")] : [])),
      jobs(), make("p", "where", me.home ? "Retired to " + R.retirement[me.home.dest].name + "." : R.places[place.lane].icon + " " + R.places[place.lane].name + " · " + place.name),
      make("div", "label", "Everyone else"), ...d.players.map((p, i) => [p, i]).filter(([, i]) => i !== d.seat).map(([p, i]) => {
        const row = make("div", "rival" + (i === d.current ? " now" : ""), make("b", "", p.name), make("strong", "", cash(p.cash)),
          make("small", "", p.home ? "Retired to " + R.retirement[p.home.dest].name : [R.careers[p.career]?.name || "No career", R.houses[p.house]?.name || "no house", p.lucky ? "lucky " + p.lucky : "", p.life ? p.life.total + " points" : ""].filter(Boolean).join(" · ")), ...(p.loans ? [make("em", "", "Owes " + cash(p.loans * R.loanRepay))] : []));
        row.style.setProperty("--tint", p.color);
        return row;
      }));
  }
  return {
    root,
    show(next) {
      const fresh = JSON.stringify(next), before = d;
      if (fresh === key) return;
      key = fresh;
      sent = false;
      d = next;
      // Once the TV has this answer, or the game is over, forget it, so the next game starts unanswered.
      if (d.game?.mine !== null) answered = null;
      R = GamesBoardRoads.use(d.edition);
      const mine = v => v && !v.busy && (v.game ? v.game.mine === null : v.current === v.seat);
      const had = before?.seat === d.seat ? before.players[d.seat].kids : d.players[d.seat].kids, now = d.players[d.seat].kids;
      if (now > had) {
        arrival = { kids:now - had, until:performance.now() + 3200 };
        setTimeout(() => { if (!arrived() && !race) draw(); }, 3300);
      }
      // Somebody else answering must not disturb a race in progress.
      if (race && d.game?.round === race.round && d.game.mine === null && !d.busy) return;
      race = null;
      if (before && mine(d) && !mine(before)) buzz(d.card ? [40,40,90] : 35);
      draw();
    },
  };
})();
