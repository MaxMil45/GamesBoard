// The You Know phone screen: a private hand, the pile, and buttons for everything that can be done now.
// phone.html loads this with the rules and the card art when a match starts.
const knowPhone = (() => {
  const K = GamesBoardKnow, root = make("div", "know");
  const lower = c => K.colors[c].toLowerCase();
  let d, key = "", pick = null, more = [], ink = null, sent = false, along = 0, drawnSeen = null;

  function order(kind, ...values) {
    if (sent) return;
    sent = true;
    root.querySelectorAll("button").forEach(b => b.disabled = true);
    buzz(25);
    send(kind, values);
    // If nothing has changed by then, the order was not taken, so offer the buttons again.
    const was = key;
    setTimeout(() => { if (key === was) { sent = false; draw(); } }, 2500);
  }
  function button(label, className, tapped, quick) {
    const b = make("button", className, label);
    b.onclick = tapped;
    // Shouting is a race, so it counts from the moment the finger lands.
    if (quick) b.onpointerdown = tapped;
    return b;
  }
  const inks = go => make("div", "inks", ...K.colors.map((name, c) => {
    const b = button(name, "", () => go(c));
    b.style.background = KnowCards.inks[c];
    return b;
  }));
  // Out of turn, only the twin of the top card may go down.
  const jumping = () => d.jumps.length > 0;
  const needsSwap = id => (d.rules.sevenZero && K.cards[id].face === 7 || K.cards[id].face === "trade") && d.hand.length > 1;
  const needsPass = id => K.cards[id].face === "potato" && d.hand.length > 2;
  const needsChoice = id => K.cards[id].color === null || needsPass(id) || needsSwap(id) && d.players.length > 2;
  // The other cards of the same number that can go down with this one.
  const mates = id => mine() ? K.mates(match(), id, d.seat) : [];
  function play(id, { color, swap, pass } = {}) {
    if (more.length) return order("play", d.tick, id, 0, swap ?? 1 - Math.min(1, d.seat), 0, ...more);
    if (pass !== undefined) return order("play", d.tick, id, 0, 0, pass);
    if (swap === undefined && needsSwap(id)) swap = 1 - d.seat;
    if (jumping()) return order("jump", d.tick, id, ...(swap === undefined ? [] : [swap]));
    order("play", d.tick, id, ...(swap === undefined ? color === undefined ? [] : [color] : [color ?? 0, swap]));
  }
  // A tap on a card that needs a colour or a partner lifts it and shows the choices.
  function throwCard(id) {
    if (!needsChoice(id) && (pick === id || !mates(id).length)) return play(id);
    if (pick !== id) more = [];
    pick = id;
    ink = null;
    draw();
  }
  function picture(id, picked = null) {
    const img = make("img");
    img.src = KnowCards.picture(id, picked);
    img.alt = K.label(id);
    img.draggable = false;
    return img;
  }
  // The rules work on a whole match. This phone only knows its own hand, which is all they look at here.
  const match = () => ({ rules:d.rules, phase:d.phase, current:d.current, color:d.color, pile:[d.top], drawn:d.drawn, hands:d.players.map((_, i) => i === d.seat ? d.hand : []) });
  const mine = () => d.current === d.seat && !d.result;

  // The heading and the buttons under the thumb.
  function page() {
    if (d.result) return [d.result.winner === d.seat ? "You win the round!" : d.players[d.result.winner].name + " wins the round",
      d.phase === "round" ? [button("Next round", "primary", () => order("next", d.tick))] : []];
    // Choosing a colour or somebody to swap with, for the lifted card.
    const choices = () => {
      const words = K.about[K.cards[pick].face], help = words ? [make("div", "", words)] : [];
      if (needsPass(pick)) return [...help, button("Put it back", "", () => { pick = null; draw(); })];
      if (K.cards[pick].color === null && ink === null) return [...help,
        ...(K.bluff(match(), pick, d.hand) ? [make("div", "", "You still hold " + lower(d.color) + ". If they challenge, you draw 4.")] : []),
        inks(color => {
          if (!needsSwap(pick) || d.players.length === 2) return play(pick, { color });
          ink = color;
          draw();
        })];
      const same = mates(pick);
      if (same.length && ink !== "ready") return [
        make("div", "", more.length ? "Finishes on " + K.label(more[more.length - 1]) + "." : "Tap your other " + K.cards[pick].face + "s to add them. The last one sets the colour."),
        ...(more.length < same.length ? [button("Add all " + (same.length + 1), "", () => { more = [...more, ...same.filter(i => !more.includes(i))]; draw(); })] : []),
        button(more.length ? "Play " + (more.length + 1) + " cards" : "Play just this one", "primary", () => {
          if (!needsSwap(pick) || d.players.length === 2 || d.hand.length === more.length + 1) return play(pick);
          ink = "ready";
          draw();
        })];
      if (needsSwap(pick) && d.players.length > 2) return [make("div", "", "Swap hands with"),
        make("div", "pair", ...d.players.map((p, i) => i === d.seat ? null : button(p.name + " · " + p.cards, "", () => play(pick, { swap:i, color:typeof ink === "number" ? ink : undefined }))).filter(Boolean))];
      return [...help, button((jumping() ? "Jump in with " : "Play ") + K.label(pick), "primary", () => play(pick))];
    };
    if (!mine()) {
      if (!jumping()) return [d.players[d.current].name + "’s turn", []];
      return ["Jump in!", pick === null ? [button("Jump in with " + K.label(d.jumps[0]), "shout", () => throwCard(d.jumps[0]), !needsChoice(d.jumps[0]))] : choices()];
    }
    if (d.phase === "color") return ["Pick the first colour", [inks(c => order("color", d.tick, c))]];
    if (pick !== null && needsPass(pick)) return ["Tap a card to hand to " + d.players[((d.seat + d.dir) % d.players.length + d.players.length) % d.players.length].name, choices()];
    if (d.doubt) return ["Draw 4, or challenge?", [
      make("div", "", d.doubt.name + " may only play it without a " + lower(d.doubt.color) + " card in hand. If you are right they draw 4. If you are wrong you draw 6."),
      make("div", "pair", button("Draw 4", "", () => order("accept", d.tick)), button("Challenge", "primary", () => order("challenge", d.tick)))]];
    const moves = pick === null ? [] : choices();
    if (d.phase === "drawn") {
      if (pick === null) moves.push(button("Play it", "primary", () => throwCard(d.drawn)));
      if (d.mayKeep) moves.push(button("Keep it", "", () => order("keep", d.tick)));
      return ["You drew " + K.label(d.drawn), moves];
    }
    if (d.phase === "stack") {
      moves.push(button("Pick up " + d.pending, K.playable(match(), d.seat).length ? "" : "primary", () => order("draw", d.tick)));
      return [d.pending + " cards coming! Stack or pick up", moves];
    }
    const count = K.playable(match(), d.seat).length;
    if (pick === null) moves.push(button("Draw a card", count ? "" : "primary", () => order("draw", d.tick)));
    return [pick === null ? K.matchHint(match(), count) : "Your turn", moves];
  }
  // With a hot potato lifted, any other card can be handed over.
  const handing = id => pick !== null && pick !== id && mine() && needsPass(pick);
  const adding = id => pick !== null && pick !== id && ink === null && mates(pick).includes(id);
  function card(id, can) {
    const b = make("button", (can ? "" : "off") + (id === d.drawn ? " new" : ""), picture(id));
    b.setAttribute("aria-label", K.label(id));
    b.setAttribute("aria-pressed", id === pick || more.includes(id));
    b.disabled = !can;
    // Flick a card up to throw it at the table.
    let from = null, flicked = false;
    b.onpointerdown = e => {
      from = { x:e.clientX, y:e.clientY };
      flicked = false;
      // A finger stays with its card. A mouse needs telling.
      b.setPointerCapture(e.pointerId);
    };
    b.onpointerup = e => {
      if (!from || from.y - e.clientY < 45 || Math.abs(e.clientX - from.x) > from.y - e.clientY) return;
      flicked = true;
      buzz(30);
      if (handing(id)) return play(pick, { pass:id });
      if (more.length && (id === pick || more.includes(id)) && !needsChoice(pick)) return play(pick);
      throwCard(id);
    };
    b.onclick = () => {
      if (flicked) return;
      if (handing(id)) return play(pick, { pass:id });
      if (adding(id)) {
        more = more.includes(id) ? more.filter(i => i !== id) : [...more, id];
        buzz(12);
        return draw();
      }
      // Tap once to lift a card and again to play it.
      if (pick === id && !needsChoice(id)) return play(id);
      pick = pick === id ? null : id;
      more = [];
      ink = null;
      buzz(12);
      draw();
    };
    return b;
  }
  function fan(ids, across, item) {
    const node = make("div", "fan", ...KnowCards.sorted(ids).map(item));
    node.style.setProperty("--n", across);
    return node;
  }
  // The hand is one long row to swipe through. It stays where it was left.
  function strip(can) {
    const node = make("div", "strip", ...KnowCards.sorted(d.hand).map(id => card(id, can.includes(id) || handing(id) || adding(id))));
    node.onscroll = () => along = node.scrollLeft;
    return node;
  }
  // Something happened to you: the whole screen says so for a moment.
  function flash(big, small, ink) {
    const node = make("div", "know-flash", make("strong", "", big), make("span", "", small));
    node.style.setProperty("--fx", ink);
    document.querySelector(".know-flash")?.remove();
    document.body.append(node);
    setTimeout(() => node.remove(), 1600);
  }
  function draw() {
    const [title, moves] = page(), can = jumping() ? d.jumps : K.playable(match(), d.seat), n = d.players.length, shouts = [];
    if (d.canCall) shouts.push(button("You know!", "shout", () => order("call", d.tick), true));
    if (d.exposed !== null && d.exposed !== d.seat) shouts.push(button("Catch " + d.players[d.exposed].name + "!", "grab", () => order("catch", d.exposed), true));
    const pile = make("figure", "", picture(d.top, d.phase !== "color" ? d.color : null), make("figcaption", "", d.color === null ? "Any colour" : K.colors[d.color]));
    pile.style.setProperty("--ink-now", d.color === null ? "#1c2140" : KnowCards.inks[d.color]);
    // Everyone in playing order, starting after you.
    const others = make("div", "others", ...Array.from({ length:n }, (_, k) => {
      const i = ((d.seat + d.dir * (k + 1)) % n + n) % n, p = d.players[i];
      const line = make("div", (i === d.current && !d.result ? "now" : "") + (p.cards === 1 ? " one" : ""),
        make("span", "", (i === d.seat ? "You" : p.name) + (d.target ? " · " + p.score : "")), make("b", "", String(p.cards)));
      line.style.setProperty("--seat", p.color);
      return line;
    }));
    root.classList.toggle("mine", mine());
    root.replaceChildren(make("h2", "", title), ...(d.news ? [make("p", "news", d.news)] : []), make("div", "middle", pile, others),
      ...(d.shown ? [make("div", "label", d.shown.name + "’s hand, only for you"), fan(d.shown.cards, 6, id => picture(id))] : []),
      make("div", "label", "Your hand · " + d.hand.length + (d.hand.length > 3 ? " · swipe along, flick up to play" : "")), strip(can),
      make("div", "moves", ...shouts, ...moves));
    const hand = root.querySelector(".strip");
    hand.scrollLeft = along;
    // A card just drawn may be off the side, so bring it into view once.
    if (d.drawn !== drawnSeen) {
      drawnSeen = d.drawn;
      hand.querySelector(".new")?.scrollIntoView({ inline:"center", block:"nearest" });
    }
  }
  return {
    root,
    show(next) {
      const fresh = JSON.stringify(next), before = d;
      // The page is left alone when nothing changed, so a tap in progress is never lost.
      if (fresh === key) return;
      const turned = before?.tick !== next.tick, exposed = next.exposed !== null && before?.exposed !== next.exposed;
      const ev = next.event, evChanged = Boolean(before && (ev ? before.event?.tick !== ev.tick : turned));
      if (evChanged && ev?.hit === next.seat && ev.penalty > 0) buzz([90,50,90]);
      else if (exposed) buzz([40,30,40]);
      else if (turned && next.current === next.seat && !next.result) buzz(35);
      key = fresh;
      sent = false;
      d = next;
      if (turned || !d.hand.includes(pick)) {
        pick = ink = null;
        more = [];
      }
      draw();
      // A fresh deal is not news about you.
      if (evChanged && before.round === d.round && ev && ev.type !== "deal") {
        const ink = d.color === null ? "#ffd98a" : KnowCards.inks[d.color];
        if (ev.hit === d.seat && ev.penalty > 0) flash("+" + ev.penalty, ev.type === "catch" ? "You were caught!" : "These are yours now", "#d8433b");
        else if (ev.gust && typeof ev.passed === "number") flash("≋", "The gust brought you " + K.label(ev.passed), ink);
        else if (typeof ev.passed === "number") flash("Hot!", d.players[ev.seat].name + " handed you " + K.label(ev.passed), "#c98d52");
        else if (ev.hit === d.seat) flash("⊘", "You are skipped", "#d8433b");
        else if (ev.rotate || (ev.swap !== null && (ev.seat === d.seat || ev.swap === d.seat))) flash("⇄", "Your hand changed", ink);
      }
    },
  };
})();
