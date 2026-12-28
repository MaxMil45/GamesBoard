// The Trivial Chase quiz show on a phone: what to do now, big buttons, and how you did.
const quizPhone = (() => {
  const root = make("div", "quiz");
  let d, sent = -1, shown = "";

  function order(kind, tile = 0) {
    if (sent === tile + d.step * 100) return;
    sent = tile + d.step * 100;
    buzz(20);
    send(kind, sent);
    const was = sent;
    // If the TV never heard it, let the player try again.
    setTimeout(() => { if (sent === was) { sent = -1; draw(); } }, 2500);
    draw();
  }
  const points = n => n.toLocaleString("en-GB");
  const place = n => n + (["th", "st", "nd", "rd"][n % 10 > 3 || Math.floor(n % 100 / 10) === 1 ? 0 : n % 10]);

  function mine() {
    const wheel = make("i", "gems");
    wheel.setAttribute("aria-label", d.me.gems.length + " of 6 gems");
    wheel.style.background = "conic-gradient(" + d.colors.map((c, n) => `${d.me.gems.includes(n) ? c : "#4a5272"} ${n * 60 + 3}deg ${n * 60 + 57}deg,#0b1024 ${n * 60 + 57}deg ${n * 60 + 63}deg`).join(",") + ")";
    return make("div", "mine", wheel, make("b", "", points(d.me.score) + " points", d.me.next ? make("small", "", "Next gem at " + points(d.me.next)) : ""),
      make("span", "", d.players.length > 1 ? place(d.me.place) : ""), make("span", "", d.me.streak > 1 ? "🔥 " + d.me.streak : ""));
  }
  function table() {
    if (d.players.length < 2) return "";
    return make("ol", "ranks", ...d.players.map(p => {
      const li = make("li", p.me ? "me" : "", make("span", "", p.name), make("b", "", (p.gems ? "💎 " + p.gems + " · " : "") + points(p.score)));
      li.style.setProperty("--team", p.color);
      return li;
    }));
  }
  function intro() {
    const go = make("button", "primary go", d.ready ? "Waiting for the others…" : "I’m ready");
    go.disabled = d.ready;
    go.onclick = () => order("ready");
    return [make("div", "round", make("i", "", d.round.icon), make("small", "", "Round " + d.round.n + " of " + d.round.of), make("h2", "", d.round.name)),
      make("ol", "how", ...d.round.how.map(line => make("li", "", line))), go, table()];
  }
  function tile(option, i) {
    const a = d.ask, r = d.result, took = a.took[i], ours = took ? took.me : a.picked === i;
    let look = "tile";
    if (r) look += r.right.includes(i) ? " right" : ours ? " wrong" : " faded";
    else if (took) look += took.good === null ? (took.me ? " picked" : " gone") : took.good ? " right" : " wrong";
    else if (ours || sent === d.step * 100 + i) look += " picked";
    else if (a.done) look += " faded";
    const note = r?.notes ? r.notes[i] : "";
    if (option === null) look += " wait";
    else if (a.gone.includes(i)) look += " cut";
    const b = make("button", look, make("span", "", option ?? "…"), note ? make("small", "", note) : "", took ? make("em", "", took.me ? "Yours" : took.name) : "");
    if (took) b.style.setProperty("--team", took.color);
    b.disabled = Boolean(r || took || a.done || a.ice || option === null || a.gone.includes(i));
    // Act as the finger lands. The first tap wins, so waiting for it to lift would be unfair.
    b.onpointerdown = e => { if (e.isPrimary && !b.disabled) order("pick", i); };
    b.onclick = () => { if (!b.disabled) order("pick", i); };
    return b;
  }
  // Choose a topic, or who to steal from. Everybody else waits.
  function choosing() {
    const c = d.choose;
    if (!c.mine) return [make("div", "round", make("i", "", d.round.icon), make("small", "", d.round.name), make("h2", "", c.who + (c.steal ? " is choosing who to steal from…" : " is choosing the topic…"))), table()];
    return [clock(), make("h2", "ask", c.steal ? "You were fastest! Steal from…" : "Choose a topic"),
      make("p", "task", c.steal ? "Take up to 150 points." : "You score double if you get it right."),
      make("div", "tiles choose", ...c.options.map(o => {
        const b = make("button", "tile" + (sent === d.step * 100 + o.n ? " picked" : ""), o.icon ? make("i", "", o.icon) : "", make("span", "", o.name), o.note ? make("small", "", o.note) : "");
        b.style.setProperty("--tile", o.color);
        b.onclick = () => order("choose", o.n);
        return b;
      }))];
  }
  // Before the question: use a trick, or bet on the last one of the round.
  function staking() {
    const k = d.stake, head = make("div", "round small", make("i", "", k.topic.icon), make("small", "", k.style + " · " + k.level.name + " · " + k.level.points + " points"), make("h2", "", k.topic.name));
    if (k.done) return [head, make("p", "task done", "Ready. The question comes out when everybody has chosen."), table()];
    return [clock(), head, make("p", "task", k.bet ? "The Big Bet! How sure are you?" : "Use a trick on this question?"),
      make("div", "tiles choose stakes", ...k.options.map(o => {
        const b = make("button", "tile" + (sent === d.step * 100 + o.n ? " picked" : ""), make("i", "", o.icon), make("span", "", o.name), make("small", "", o.note));
        b.style.setProperty("--tile", ["#c3cbee", "#ffd257", "#ff9dbb", "#8fe0ff"][o.n]);
        b.onclick = () => order("stake", o.n);
        return b;
      }))];
  }
  // The camera is still on its way to the next question.
  const coming = () => [make("div", "round", make("i", "", d.soon.icon), make("small", "", d.round.name + (d.type === "final" ? "" : " · " + d.round.item + " of " + d.round.items)), make("h2", "", d.soon.name)),
    make("p", "task", "Look at the TV. The question is coming.")];
  function verdict() {
    const r = d.result, n = r.gems.length || r.gain, f = d.final;
    const word = r.gems.length ? "💎 You won the " + r.gems.join(" and ") + " gem!" : f ? (f.fell ? "Out until the next topic" : !f.still ? "Watch the others" : f.done ? "No gem this time" : r.hit ? "Right! Still in" : "All wrong, so still in")
      : n > 0 ? "+" + n + " points" : n < 0 ? "−" + -n + " points" : d.ask.level ? (d.ask.picked === -1 ? "Out of time" : "Not this time") : "Nothing this time";
    const go = make("button", "primary go", d.ready ? "Waiting for the others…" : "Next");
    go.disabled = d.ready;
    go.onclick = () => order("ready");
    return make("div", "verdict " + (n > 0 || f && r.hit ? "good" : "bad"), make("h2", "", word), d.ask.badge ? make("b", "", d.ask.badge + (r.hit ? " paid off!" : d.ask.badge.startsWith("Bet") ? " lost" : " used")) : "", r.fact ? make("p", "", r.fact) : "", go);
  }
  function play() {
    const a = d.ask, r = d.result;
    const task = a.out && d.type === "grab" ? "Wrong one! You’re out until the next board." : d.final && !d.final.still ? "You’re out until the next topic." : a.done ? "Locked in. Watch the TV." : a.ice ? "❄️ You’re frozen! Get ready…" : a.style ? (a.style.picture ? "📺 " : "") + a.style.say + (d.type === "steal" ? " The fastest steals!" : "") : d.round.task.replace("Everyone: ", "").replace(/^./, c => c.toUpperCase());
    const top = make("div", "head", make("span", "", a.topic.icon + " " + (a.style ? a.style.name + " · " + d.round.item + " of " + d.round.items : d.final ? d.final.topic + " · Gem " + d.final.gem + " of 6" : d.round.name + " · " + d.round.item + " of " + d.round.items)));
    if (a.level) {
      const level = make("b", "level", a.level.name + " · " + a.level.points + (a.double ? " ×2" : ""));
      level.style.setProperty("--level", a.level.color);
      top.append(level);
    }
    if (a.badge && !r) top.append(make("b", "level staked", a.badge));
    return [top, r ? "" : clock(), make("h2", "ask", a.prompt), r ? verdict() : make("p", "task" + (a.done ? " done" : ""), task),
      make("div", "tiles " + d.type + (a.style ? " as-" + a.style.id : "") + (a.ice ? " ice" : ""), ...a.options.map(tile)), r ? table() : ""];
  }
  function clock() {
    const bar = make("div", "bar", make("i"));
    const left = Math.max(0, clockEnds - performance.now()), fill = bar.firstChild;
    fill.style.animation = `quiz-clock ${clockTotal}ms linear ${left - clockTotal}ms both`;
    return bar;
  }
  function draw() {
    root.style.setProperty("--band", d.stake ? d.stake.topic.color : d.soon ? d.soon.color : d.ask ? d.ask.topic.color : d.round.color);
    root.style.setProperty("--me", d.me.color);
    const held = root.querySelector("button:focus")?.textContent;
    root.replaceChildren(...[mine(), ...(d.phase === "intro" ? intro() : d.phase === "choose" ? choosing() : d.stake ? staking() : d.soon ? coming() : play())].filter(Boolean));
    if (held) [...root.querySelectorAll("button:enabled")].find(b => b.textContent === held)?.focus({ preventScroll:true });
  }
  return {
    root,
    show(view) {
      const key = view.step + view.phase + (view.soon ? "soon" : "");
      d = view;
      root.dataset.step = view.step;
      if (key !== shown) {
        sent = -1;
        if (view.result) buzz(view.result.gain > 0 || view.result.gems.length || view.final && view.result.hit ? [40, 50, 90] : 200);
        else if (view.phase === "play" && !view.soon || view.choose?.mine || view.stake && !view.stake.done) buzz(35);
        root.classList.remove("fresh");
        void root.offsetWidth;
        root.classList.add("fresh");
        if (shown) scrollTo(0, 0);
        shown = key;
      }
      draw();
    },
  };
})();
