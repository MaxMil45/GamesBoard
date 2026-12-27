// The Mafia phone screen: a secret role to peek at, a choice for every night, a finger to point and a vote.
// The TV sends each phone only what its own player may know.
const mafiaPhone = (() => {
  const { NOBODY, role:look } = GamesBoardMafia;
  const root = make("div", "mafia");
  let d, key = "", target = null, sent = false, seen = false, peeking = false, clock;
  const role = id => look(d.rules, id), mine = () => role(d.role), evil = () => mine().side === "mafia";
  const name = i => i === d.seat ? "You" : d.names[i];
  const list = who => who.length < 2 ? who.join("") : who.slice(0, -1).join(", ") + " and " + who.at(-1);
  function order(kind, to = 0) {
    if (sent) return;
    sent = true;
    buzz(20);
    send(kind, [d.stamp, to]);
    draw();
    const was = key;
    setTimeout(() => { if (key === was) { sent = false; draw(); } }, 2500);
  }
  function button(label, className, tapped, off = false) {
    const b = make("button", className, label);
    b.onclick = tapped;
    b.disabled = off || sent;
    return b;
  }
  // Only while a finger is on it. Nobody can read it by picking the phone up off the table.
  function peek() {
    const own = mine(), b = make("button", "peek"), partners = d.known.flatMap((r, i) => r && i !== d.seat && evil() && role(r).side === "mafia" ? [d.names[i]] : []);
    const paint = () => {
      b.classList.toggle("open", peeking);
      b.replaceChildren(...(peeking ? [make("b", "", own.name), make("span", "", own.about + (d.spent ? " You have already got away once." : "") + (partners.length ? " With you: " + list(partners) + "." : "")), ...answers()] :
        [make("b", "", "Hold to see your role"), make("span", "", d.checks.length ? "Your answers are on it too. It hides again when you let go." : "It hides again when you let go.")]));
    };
    const open = on => {
      if (peeking === on) return;
      peeking = on;
      if (on) buzz(15);
      paint();
      if (on && !seen) {
        seen = true;
        const got = root.querySelector("[data-got]");
        if (got) got.disabled = false;
      }
    };
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); open(true); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = b.onblur = () => open(false);
    b.onkeydown = e => { if ([" ","Enter"].includes(e.key)) { e.preventDefault(); open(true); } };
    b.onkeyup = () => open(false);
    b.oncontextmenu = e => e.preventDefault();
    paint();
    return b;
  }
  function people(targets, chosen, tapped, note = () => "") {
    return make("div", "people", ...targets.map(i => {
      const b = button(name(i), "", () => tapped(i));
      if (note(i)) b.append(make("small", "", note(i)));
      b.style.setProperty("--seat", d.colors[i]);
      b.setAttribute("aria-pressed", chosen === i);
      return b;
    }));
  }
  const cast = () => make("div", "people", ...d.names.map((_, i) => {
    const line = make("div", d.alive[i] ? "" : "gone", name(i), make("small", "", d.known[i] ? role(d.known[i]).name : d.alive[i] ? "In town" : "Gone"));
    line.style.setProperty("--seat", d.colors[i]);
    return line;
  }));
  // What the detective learned stays on the card, where a neighbour cannot read it.
  const answers = () => d.checks.map(c => make("span", "", "Night " + c.night + ": " + name(c.seat) + (c.mafia ? " is in the Mafia." : " is not in the Mafia.")));
  const say = (title, text) => [make("h2", "", title), ...(text ? [make("p", "", text)] : [])];

  function night() {
    const alive = d.alive[d.seat], chose = d.pick !== null, may = d.pick === null || alive && evil(), power = mine().power;
    if (!alive) return [...say("You are a ghost", chose ? "You think it will be " + d.names[d.pick] + "." : "You see everything now. Who will the Mafia visit tonight?"),
      ...(chose ? [] : [people(d.targets, target, i => { target = i; draw(); }), button(target === null ? "Pick someone" : "Guess " + name(target), "primary", () => order("pick", target), target === null)]), cast()];
    const ask = evil() ? "Who should not wake up?" : { seer:"Who will you look into?", guard:"Who will you protect?", drag:"Who would you take with you?" }[power] || "Who do you suspect?";
    const last = d.checks.at(-1), answer = power === "seer" && chose ? [make("div", "answer" + (last.mafia ? " bad" : ""), name(last.seat) + (last.mafia ? " is in the Mafia." : " is not in the Mafia."))] : [];
    const partner = i => d.partners.filter(([, t]) => t === i).map(([p]) => d.names[p]).join(", ");
    const hint = evil() ? d.partners.length ? "Agree with your partner. If you differ, the last choice counts." : "Choose one person." : { seer:"You learn at once if they are in the Mafia.",
      drag:"If the Mafia get you tonight, this player leaves with you.", guard:d.saved !== null ? "Not " + d.names[d.saved] + " again tonight." : "You may choose yourself." }[power] || "Only you will know. Everyone taps, so nobody can hear who has a power.";
    if (!may) return [...say("Go back to sleep", "You chose " + (d.pick === d.seat ? "yourself" : d.names[d.pick]) + ". " + (d.waiting === 1 ? "One player is still awake." : d.waiting + " players are still awake.")), ...answer];
    const chosen = target ?? d.pick;
    return [...say(ask, hint), people(d.targets, chosen, i => { target = i; draw(); }, i => partner(i) && partner(i) + " chose this"),
      button(chosen === null ? "Pick someone" : chosen === d.pick ? "You chose " + name(chosen) : "Choose " + (chosen === d.seat ? "yourself" : name(chosen)), "primary", () => order("pick", chosen), chosen === null || chosen === d.pick)];
  }
  function day() {
    const bar = make("i"), tick = () => { bar.style.transform = "scaleX(" + Math.max(0, clockEnds - performance.now()) / d.clock.total + ")"; };
    const timer = d.clock ? [make("div", "drain", bar)] : [];
    if (d.clock) { tick(); clock = setInterval(tick, 200); }
    if (!d.alive[d.seat]) return [...say("You are a ghost", "Listen, but tell them nothing."), ...timer, cast()];
    const pointed = i => d.points.flatMap((t, p) => t === i && p !== d.seat ? [d.names[p]] : []).join(", ");
    return [...say("Who do you suspect?", "Tap someone to point at them on the TV."), ...timer, people(d.targets, d.pick, i => order("point", i), i => pointed(i) && "👉 " + pointed(i)),
      button(d.done[d.seat] ? "Ready. Tap to keep talking" : "I am ready to vote", d.done[d.seat] ? "" : "primary", () => order("ready")),
      make("p", "", "The vote starts when " + d.needed + " of you " + (d.needed === 1 ? "is" : "are") + " ready.")];
  }
  function vote() {
    if (!d.alive[d.seat]) return [...say("You are a ghost", "The living are voting."), cast()];
    if (d.pick !== null) return say("Your vote is in", "You voted for " + (d.pick === NOBODY ? "nobody" : d.names[d.pick]) + ". " + (d.waiting === 1 ? "One vote is missing." : d.waiting + " votes are missing."));
    const pick = i => { target = i; draw(); }, none = button("Nobody", "", () => pick(NOBODY));
    none.setAttribute("aria-pressed", target === NOBODY);
    const page = people(d.targets, target, pick);
    page.append(none);
    return [...say("Who should leave?", "Votes stay secret until everyone has voted. A tie sends nobody away."), page,
      button(target === null ? "Pick someone" : "Vote for " + (target === NOBODY ? "nobody" : name(target)), "primary", () => order("vote", target), target === null)];
  }
  function news() {
    const me = [d.last.hit, d.last.also, d.last.out].includes(d.seat);
    return [...say(me ? (d.phase === "morning" ? "You did not wake up" : "The town sent you away") : d.title, me ? "You are a ghost now. You know every secret, so keep a straight face." : d.text),
      ...(d.waking ? [] : [button(d.winner ? "See who won" : d.phase === "morning" ? "Talk about it" : "Go to sleep", "primary", () => order("next"))]), ...(d.alive[d.seat] ? [] : [cast()])];
  }
  function draw() {
    if (peeking) return;
    clearInterval(clock);
    const got = d.phase === "roles" && !d.done[d.seat] ? button("Got it", "primary", () => order("ready"), !seen) : null;
    if (got) got.dataset.got = "";
    const page = d.elsewhere ? say("Playing on the big screen", "Take your turn there.") : d.phase === "roles" ? [...say("Your secret role", "Hold the card to read it. Show nobody."), ...(got ? [got] : [make("p", "", "Waiting for the others.")]), ...(d.rules.extras ? [make("p", "", "Perhaps in town: " + list(d.rules.extras.map(e => e.name + " (" + (e.side === "alone" ? "alone" : e.side) + ")")) + ".")] : [])] :
      { night, day, vote, morning:news, verdict:news }[d.phase]();
    // The card sits first while roles are dealt, and out of the way after that.
    const card = d.elsewhere || !d.alive[d.seat] ? [] : [peek()];
    root.replaceChildren(...(d.phase === "roles" ? [...page.slice(0, 2), ...card, ...page.slice(2)] : [...page, ...card]));
  }
  return {
    root,
    show(next) {
      const fresh = JSON.stringify({ ...next, clock:!!next.clock });
      if (fresh === key) return;
      const before = d;
      key = fresh;
      sent = false;
      d = next;
      if (before?.stamp !== d.stamp || before.alive.length !== d.alive.length) {
        target = null;
        if (d.phase === "roles") seen = false;
        // Everyone's phone buzzes together, so it tells nobody anything.
        buzz(d.phase === "night" ? [60,80,60] : 40);
        scrollTo(0, 0);
      }
      if (target !== null && target !== NOBODY && !d.targets.includes(target)) target = null;
      draw();
    },
  };
})();
