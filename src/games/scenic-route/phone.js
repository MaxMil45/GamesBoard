// The Road of Life phone screen: your money, job, home and family, with the choices when it is your turn.
// phone.html loads this with the board, the cards and the rules when a match starts.
const roadPhone = (() => {
  const R = GamesBoardRoad, root = make("div", "road");
  const cash = n => (n < 0 ? "−" : "") + "£" + Math.abs(n).toLocaleString("en-GB");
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
  // A card to choose: a picture, a name and what it means for you.
  function choice(n, icon, title, note, tint) {
    const b = make("button", "life-card", make("i", "", icon), make("b", "", title), make("small", "", note));
    if (tint) b.style.setProperty("--tint", tint);
    b.onclick = () => order(n);
    return b;
  }
  function wheel() {
    const b = make("button", "spin", make("b", "", "SPIN"));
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
  function drawnCard() {
    if (!d.card) return [];
    const card = (d.card.deck === "risky" ? R.risky : R.actions)[d.card.id];
    const amount = card.cash || card.each || card.house || card.raise;
    return [make("div", "drawn " + (amount > 0 ? "good" : "bad"), make("small", "", d.card.deck === "risky" ? "Risky card" : "Action card"), make("p", "", card.text))];
  }
  // The heading, and what can be done about it.
  function page(me, place) {
    if (d.busy) return ["Watch the TV!", []];
    if (d.current !== d.seat) return [d.players[d.current].name + (d.phase === "spin" ? " is about to spin" : " is choosing"), [make("p", "", d.news || "The journey is about to begin.")]];
    const homes = R.retirement, others = d.players.map((p, i) => [p, i]).filter(([p, i]) => i !== d.seat && !p.home);
    switch (d.phase) {
      case "fork": return ["Choose your start", [make("div", "life-cards",
        choice(0, "🎓", "College", "Borrow " + cash(R.tuitionLoans * R.loanUnit) + ". Better careers later.", R.places.college.color),
        choice(1, "🧰", "Career now", "No debt. Pick a job today.", R.places.career.color))]];
      case "career": return ["Pick a career", [make("div", "life-cards", ...d.offer.map(c =>
        choice(c, R.careers[c].icon, R.careers[c].name, cash(R.careers[c].salary) + " every Pay Day", "#3b6fd6")))]];
      case "road": return ["Fork in the road", [make("div", "life-cards",
        choice(0, "🎡", "Family road", "Babies and steady Pay Days.", R.places.family.color), choice(1, "🎰", "Risky road", "Big wins and big losses.", R.places.risky.color))]];
      case "house": return ["Buy a house", [make("p", "", "You must buy one. The bank lends whatever you are short."), make("div", "life-cards list", ...d.offer.map(c =>
        choice(c, R.houses[c].icon, R.houses[c].name, "Pay " + cash(R.houses[c].price) + " · sells for " + cash(R.houses[c].sale) +
          (me.cash < R.houses[c].price ? " · needs " + Math.ceil((R.houses[c].price - me.cash) / R.loanUnit) + " more loans" : ""), "#4cb86a")))]];
      case "lawsuit": return ["Who will you sue?", [make("p", "", "They pay you " + cash(R.lawsuit) + "."), make("div", "life-cards list", ...others.map(([p, i]) => choice(i, "⚖️", p.name, cash(p.cash) + " in cash", p.color)))]];
      case "swap": return ["Trade careers?", [make("div", "life-cards list", ...others.filter(([p]) => p.career !== null).map(([p, i]) =>
        choice(i, R.careers[p.career].icon, "Take " + p.name + "’s job", R.careers[p.career].name + " · " + cash(R.salary(p)), p.color)),
        choice(99, R.careers[me.career].icon, "Keep my career", R.careers[me.career].name + " · " + cash(R.salary(me))))]];
      case "retire": return ["Time to retire", [make("div", "life-cards", choice(0, "🏡", homes[0].name, homes[0].note, R.places.meadow.color), choice(1, "🏰", homes[1].name, homes[1].note, R.places.summit.color))]];
      case "end": {
        const done = make("button", "primary", "End turn");
        done.onclick = () => order();
        return [place.icon + " " + place.name, [...(d.card ? drawnCard() : [make("p", "", d.news)]), done]];
      }
      default: return ["Your turn", [wheel(), make("p", "", me.career === null ? "Tap or flick the wheel." : "Tap or flick the wheel. Pay Day is worth " + cash(R.salary(me)) + ".")]];
    }
  }
  const fact = (icon, title, note) => make("div", "fact", make("i", "", icon), make("b", "", title), make("small", "", note));
  function draw() {
    const me = d.players[d.seat], place = R.spaces[me.pos], [title, moves] = page(me, place), job = R.careers[me.career], house = R.houses[me.house];
    root.classList.toggle("mine", d.current === d.seat && !d.busy);
    const crew = ["🙂", ...(me.spouse ? ["💍"] : []), ...Array(me.kids).fill("👶")].join("");
    root.replaceChildren(make("h2", "", title), make("div", "moves", ...moves),
      make("div", "purse", make("small", "", "Your cash"), make("strong", "", cash(me.cash)), make("span", "", "Net worth " + cash(me.worth))),
      make("div", "facts", fact(job?.icon || "🔎", job?.name || "No career yet", job ? cash(R.salary(me)) + " every Pay Day" : "Pay Day pays nothing"),
        fact(house?.icon || "🔑", house?.name || "No house yet", house ? "Sells for " + cash(R.sale(me)) : "You buy one on the way"),
        fact("🏦", me.loans ? me.loans + (me.loans === 1 ? " loan" : " loans") : "No loans", me.loans ? "Owe " + cash(me.loans * R.loanRepay) + " at the end" : "Nothing owed"),
        fact("🚗", crew, R.passengers(me) ? R.passengers(me) + (R.passengers(me) === 1 ? " passenger" : " passengers") : "Just you so far")),
      make("p", "where", me.home ? "Retired to " + R.retirement[me.home.dest].name + "." : R.places[place.lane].icon + " " + R.places[place.lane].name + " · " + place.name),
      make("div", "label", "Everyone else"), ...d.players.map((p, i) => [p, i]).filter(([, i]) => i !== d.seat).map(([p, i]) => {
        const row = make("div", "rival" + (i === d.current ? " now" : ""), make("b", "", p.name), make("strong", "", cash(p.cash)),
          make("small", "", p.home ? "Retired to " + R.retirement[p.home.dest].name : [R.careers[p.career]?.name || "No career", R.houses[p.house]?.name || "no house", p.loans ? p.loans + (p.loans === 1 ? " loan" : " loans") : ""].filter(Boolean).join(" · ")));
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
      const mine = v => v && v.current === v.seat && !v.busy;
      if (before && mine(d) && !mine(before)) buzz(d.card ? [40,40,90] : 35);
      draw();
    },
  };
})();
