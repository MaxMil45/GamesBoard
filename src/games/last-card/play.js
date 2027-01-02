// You Know on the TV: the table, the news, and a hand for anyone who plays without a phone.
const knowTargets = [0,200,500], knowLevels = ["Easy","Normal","Hard"];
const knowOption = (key, fallback) => {
  const n = Number(localStorage.getItem("gamesboard:yk-" + key) ?? fallback);
  return [0,1,2].includes(n) ? n : fallback;
};
// House rules anyone can switch on before a match.
const knowRules = [
  ["same", "Same numbers", "Holding three 5s? Put them all down in one turn. The last one sets the colour."],
  ["stack", "Stacking", "Answer a draw card with another and the next player takes the lot. No challenges."],
  ["sevenZero", "Sevens and zeros", "Play a 7 to swap hands with someone. Play a 0 and every hand moves on."],
  ["drawMatch", "Draw until you can", "Keep drawing until a card fits."],
  ["force", "Force play", "A drawn card that fits has to be played."],
  ["jumpIn", "Jump in", "Holding the very same card? Play it, even out of turn."],
  ["mischief", "Mischief Pack", "Shuffle in 16 new cards: sweep a colour, hand on a potato, start a storm."],
  ["carnival", "Carnival Pack", "Shuffle in 8 new cards: put a rival in the spotlight, or raise a gust."],
];
function knowHouse() {
  const house = { ...GamesBoardKnow.RULES };
  try {
    const saved = JSON.parse(localStorage.getItem("gamesboard:yk-rules"));
    for (const [key] of knowRules) house[key] = saved?.[key] === true;
    if (GamesBoardKnow.HANDS.includes(saved?.hand)) house.hand = saved.hand;
  } catch {}
  return house;
}
function knowSettings() {
  const house = knowHouse();
  const set = changes => () => {
    localStorage.setItem("gamesboard:yk-rules", JSON.stringify({ ...house, ...changes }));
    intro(7);
  };
  const step = (key, fallback) => () => {
    localStorage.setItem("gamesboard:yk-" + key, (knowOption(key, fallback) + 1) % 3);
    intro(7);
  };
  const target = knowTargets[knowOption("target", 0)];
  return row(btn(target ? "First to " + target + " points" : "One round", step("target", 0)) +
    btn("Computers · " + knowLevels[knowOption("level", 1)], step("level", 1)) + btn("See the new cards", knowGallery)) +
    '<h2>House rules</h2><div class="yk-house">' +
    knowRules.map(([key, name, about]) => btn("<b>" + name + " · " + (house[key] ? "On" : "Off") + "</b><small>" + about + "</small>",
      set({ [key]:!house[key] }), house[key] ? "on" : "")).join("") +
    btn("<b>" + house.hand + " cards each</b><small>The size of the first hand.</small>",
      set({ hand:GamesBoardKnow.HANDS[(GamesBoardKnow.HANDS.indexOf(house.hand) + 1) % GamesBoardKnow.HANDS.length] })) + "</div>";
}
// The extra packs on show, one of each card: those switched on, or all of them when none is.
function knowGallery() {
  const dialog = document.createElement("dialog"), K = GamesBoardKnow, house = knowHouse();
  const on = Object.keys(K.packs).filter(pack => house[pack]), packs = on.length ? on : Object.keys(K.packs);
  dialog.className = "how yk-gallery";
  dialog.dataset.tv = "";
  KnowCards.ready.then(() => {
    const faces = [...new Set(K.cards.filter(c => packs.includes(c.pack)).map(c => c.face))];
    dialog.innerHTML = "<h2>" + (packs.length === 1 ? "The " + K.packs[packs[0]] : "The extra packs") + "</h2><ul>" + faces.map((face, i) => {
      // The coloured cards are shown in different colours.
      const all = K.cards.filter(c => c.face === face), card = all.find(c => c.color === i % 4) || all[0];
      return '<li><img alt="" src="' + KnowCards.picture(card.id) + '"><b>' + K.faces[face] + "</b><span>" + K.about[face] + "</span></li>";
    }).join("") + '</ul><button class="primary">Got it</button>';
    const close = dialog.querySelector("button");
    close.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    close.focus();
  });
}

function know() {
  const K = GamesBoardKnow, session = s;
  const colors = ["#42d8dc","#ff8059","#ce95ff","#ffda4c","#8fe07a","#ff9fc6"].slice(0, teams);
  s.settings ||= { level:knowOption("level", 1) };
  let g = s.match ||= K.create(teams, knowTargets[knowOption("target", 0)], gameRandom, knowHouse());
  let table, timer, catcher, jumper, chosen = null, more = [], ink = null, shownTo = null, shownDismissed = -1, peeked = -1, effect = null;
  let here = false; // someone with a phone has asked to play on this screen instead
  const seats = Array.from({ length:teams }, (_, i) => i);
  const sharing = () => seats.filter(p => !playsAsBot(p) && (here || !phoneNames[p]));
  const pendingShown = () => Boolean(g.shown && sharing().includes(g.shown.to) && g.shown.to !== g.current && shownDismissed !== g.tick);
  const count = (n, one) => n + " " + one + (n === 1 ? "" : "s");
  const inkName = c => K.colors[c].toLowerCase();
  const calm = () => document.body.matches(".low-power,.reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canCall = p => g.exposed === p || g.current === p && g.called !== p && g.hands[p].length === 2 && K.playable(g).length > 0;
  const canCatch = p => g.exposed !== null && g.exposed !== p;

  function seatTable() {
    const names = seats.map(player), flat = () => knowFlat(names, colors);
    table?.dispose();
    table = null;
    try {
      table = knowTable(names, colors, () => {
        table.dispose();
        table = flat();
        table.names = names.join();
        if (s === session && !s.completed) render();
      });
    } catch (error) {
      console.warn("The table is using flat cards", error);
    }
    table ||= flat();
    table.names = names.join();
  }
  seatTable();
  new MutationObserver((_, watch) => {
    if (s === session && table.canvas.isConnected) return;
    watch.disconnect();
    clearTimeout(timer);
    clearTimeout(catcher);
    clearTimeout(jumper);
    table.dispose();
  }).observe($, { childList:true });
  GamesBoardCover.attach(session, game, () => {
    if (s !== session || s.completed) return;
    clearTimeout(timer);
    clearTimeout(catcher);
    clearTimeout(jumper);
    render();
  });

  // What just happened, in a sentence for the room.
  function story() {
    const { type, seat, card, hit, count:n, from, guilty, color } = g.event, who = player(seat);
    if (type === "deal") return who + " dealt. The first card is " + K.label(K.top(g)) + ".";
    if (type === "color") return who + " picked " + inkName(color) + ".";
    if (type === "draw") return n ? who + " drew " + (n === 1 ? "a card." : n + " cards.") : "There are no cards left to draw.";
    if (type === "take") return who + " picks up " + n + " and misses a turn.";
    if (type === "keep") return who + " kept the card.";
    if (type === "call") return who + (g.hands[seat].length === 1 ? " has one card, you know!" : " is about to have one card, you know!");
    if (type === "catch") return who + " caught " + player(from) + ", who draws " + n + ".";
    if (type === "accept") return who + " draws " + n + " and misses a turn.";
    if (type === "challenge") return guilty ? who + " doubted it and was right. " + player(hit) + " draws " + n + "." :
      who + " doubted it and was wrong, so draws " + n + ".";
    const { face, color:own } = K.cards[card];
    const played = who + (g.event.jump ? " jumped in with " : " played ") + K.label(card);
    if (g.event.also) return who + " put down " + (g.event.also + 1) + " " + face + "s at once and finished on " + K.label(K.top(g)) + "." +
      (g.event.swap !== undefined ? " Then swapped hands with " + player(g.event.swap) + "." : g.event.rotate ? " Every hand moves on." : "");
    const { swept, to, storm, whirl, gust } = g.event, picked = own === null ? " and picked " + inkName(g.color) : "";
    if (g.event.swap !== undefined) return played + picked + (picked ? ", then swapped" : " and swapped") + " hands with " + player(g.event.swap) + ".";
    if (whirl) return played + picked + ". Every hand is shuffled and dealt again.";
    if (storm) return played + picked + ". Everyone else draws a card.";
    if (gust) return played + picked + ". Everyone passed one card.";
    if (face === "spotlight") return played + ". " + player(hit) + " is in the spotlight and draws " + n + ".";
    if (swept !== undefined) return played + (swept ? " and swept out " + count(swept, "more card") + "." : ".");
    if (to !== undefined) return played + " and handed " + player(to) + " a card.";
    if (face === "encore") return played + " and goes again.";
    if (g.event.rotate) return played + ". Every hand moves on.";
    if (g.event.pending) return played + (own === null ? ", picked " + inkName(g.color) : "") + ". " + g.event.pending + " cards are waiting.";
    return played + (own === null ? " and picked " + inkName(g.color) + "." :
      face === "skip" ? ". " + player(hit) + " misses a turn." :
      face === "draw2" ? ". " + player(hit) + " draws " + n + " and misses a turn." :
      face === "reverse" && teams > 2 ? ". The direction changes." : ".");
  }
  function act(action) {
    if (s !== session || s.completed) return;
    if (GamesBoardBeat.holding(s) && !["jump","call","catch"].includes(action.type)) return;
    const before = g;
    g = s.match = K.apply(g, action, gameRandom);
    s.step++;
    chosen = ink = null;
    more = [];
    const { type, call, count:n } = g.event;
    effect = effectFor();
    sfx(type === "catch" || n > 1 ? "pay" : type === "call" || call ? "set" : effect ? "knock" : "card");
    tell(type, before.current);
    render();
    effect = null;
  }
  // Everyone reads what the card did before the next player goes. Calling, catching and jumping in never wait.
  function tell(type, was) {
    if (g.result || !["play","jump","color","draw","keep","take","accept","challenge","catch"].includes(type) || ["color","drawn"].includes(g.phase)) return;
    const again = g.current === was, seat = g.event.seat;
    GamesBoardBeat.play({ session, size:effect && effect.kind !== "wild" ? "turn" : "short", who:g.hands[seat].length + (g.hands[seat].length === 1 ? " card left" : " cards left"), color:colors[seat], lines:[story()],
      next:player(g.current) + (g.phase === "challenge" ? ", draw or challenge!" : g.phase === "stack" ? ", " + g.pending + " cards are coming!" : again && type !== "catch" ? ", go again!" : ", your turn!"), nextColor:colors[g.current], done:render });
  }
  // The big moment a card deserves: what to shout across the TV, and in which colour.
  function effectFor() {
    const { type, card, hit, count:n, call, jump, swap, rotate, pending } = g.event;
    const ink = g.color === null ? "#ffd98a" : KnowCards.inks[g.color];
    const fx = (kind, big, small = "") => ({ kind, big, small, ink });
    if (type === "catch") return fx("shout", "Caught!", player(g.event.from) + " draws " + n);
    if (type === "call") return fx("shout", "You know!");
    if (type === "take") return fx("hit", "+" + n, player(g.event.seat) + " picks them up");
    if (type === "color") return fx("wild", K.colors[g.color]);
    if (type === "challenge") return fx("hit", "+" + n, player(hit) + (g.event.guilty ? " was bluffing" : " doubted wrongly"));
    if (type === "accept") return fx("hit", "+" + n, player(g.event.seat) + " draws");
    if (type !== "play") return null;
    const { face } = K.cards[card];
    const { swept, to, storm, whirl, gust } = g.event;
    if (whirl) return fx("swap", "↻", "All hands shuffled!");
    if (storm) return fx("two", "Storm!", "Everyone else draws one");
    if (gust) return fx("gust", "Gust!", "Every hand passed a card");
    if (face === "spotlight") return fx("spotlight", "Spotlight!", player(hit) + " draws " + n);
    if (swept) return fx("wild", "Clear out!", swept + 1 + " cards gone");
    if (to !== undefined) return fx("wild", "Hot potato!", player(to) + " gets a card");
    if (face === "encore") return fx("wild", "Encore!", player(g.event.seat) + " goes again");
    if (swap !== undefined) return fx("swap", "⇄", "Hands swapped!");
    if (rotate) return fx("swap", "↻", "Every hand moves on!");
    if (g.event.also) return fx("wild", "×" + (g.event.also + 1), g.event.also + 1 + " " + face + "s at once!");
    if (face === "wild4") return fx("four", "+4", player(g.current) + ": " + (pending ? "stack or draw " + pending : "draw four or challenge"));
    if (face === "draw2") return fx("two", "+2", pending ? pending + " waiting" : hit === undefined ? "" : player(hit) + " draws " + n);
    if (face === "skip" || face === "reverse" && teams === 2) return fx("skip", "⊘", hit === undefined ? "Skipped!" : player(hit) + " is skipped");
    if (face === "reverse") return fx("reverse", "⟲", "Reverse!");
    if (face === "wild") return fx("wild", K.colors[g.color], "Colour change");
    if (jump) return fx("shout", "Jump in!");
    return call ? fx("shout", "You know!") : null;
  }
  const effectArt = ({ kind, big, small, ink }) => '<div class="yk-fx yk-fx-' + kind + '" style="--fx:' + ink + '" aria-hidden="true"><i></i><i></i><i></i>' +
    Array.from({ length:28 }, (_, k) => '<u style="--a:' + k * 360 / 28 + 'deg;--d:' + (k * 37 % 11) * 25 + 'ms;--far:' + (22 + k * 53 % 27) + 'vmin;--bit:' +
      (kind === "wild" || kind === "four" || kind === "gust" ? KnowCards.inks[k % 4] : ink) + '"></u>').join("") +
    "<strong>" + big + "</strong>" + (small ? "<em>" + small + "</em>" : "") + "</div>";
  companion = {
    session,
    together:() => false,
    open(p) {
      if (playsAsBot(p) || g.phase === "over") return [];
      if (g.phase === "round") return ["next"];
      const turnMoves = { play:["play","draw"], stack:["play","draw"], drawn:K.mayKeep(g) ? ["play","keep"] : ["play"], color:["color"], challenge:["accept","challenge"] };
      const mine = p !== g.current ? [] : [...turnMoves[g.phase]];
      // While the last card is being talked about only the races are open.
      if (GamesBoardBeat.holding(s)) mine.length = 0;
      return [...mine, ...(K.jumps(g, p).length ? ["jump"] : []), ...(canCall(p) ? ["call"] : []), ...(canCatch(p) ? ["catch"] : [])];
    },
    act(p, kind, value) {
      if (!this.open(p).includes(kind) || !Array.isArray(value)) return;
      const [mark, a, b, c, d, ...also] = value;
      // Calls and catches race each other. Everything else belongs to one exact turn.
      if (kind === "catch" ? mark !== g.exposed : kind !== "call" && mark !== g.tick) return;
      try {
        act({ type:kind, seat:p, ...(kind === "play" ? { card:a, color:b, swap:c, pass:d, also } : kind === "jump" ? { card:a, swap:b } : kind === "color" ? { color:a } : {}) });
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        broadcast();
      }
    },
    view(p) {
      // A move by somebody else is only news here when it names this player or reaches every hand.
      const concerns = p => { const { type, seat, whirl, gust, storm, rotate } = g.event; return seat === p || type === "deal" || !!(whirl || gust || storm || rotate) || names(story(), p); };
      const { tick, phase, current, dir, color, exposed, round, target, result, event } = g;
      const struck = event.storm && p !== event.seat;
      const evHit = struck ? p : event.hit ?? (event.type === "catch" ? event.from : event.type === "take" ? event.seat : null);
      const penalty = struck ? event.storm[p] : ["catch","take","accept","challenge"].includes(event.type) ||
        (event.type === "play" && event.hit !== undefined && (event.count || 0) > 0) ? (event.count || 0) : 0;
      return { kind:"know", seat:p, rules:K.rules(g), pending:g.pending || 0, jumps:K.jumps(g, p), mayKeep:phase === "drawn" && p === current && K.mayKeep(g),
        hit:evHit, tick, phase, current, dir, color, exposed, round, target, result, top:K.top(g), hand:g.hands[p],
        drawn:p === current ? g.drawn : null, canCall:canCall(p), called:g.called === p, news:concerns(p) ? story() : "", count:event.count || 0,
        event:{ tick:g.eventTick ?? s.step, type:event.type, seat:event.seat, hit:evHit, swap:event.swap ?? null, rotate:Boolean(event.rotate || event.whirl), gust:Boolean(event.gust), penalty,
          // Only the player who was handed the card may see which one it was.
          passed:event.gust ? event.gust[p] : event.to === p ? event.passed : null },
        // Only the player who doubted may see the other hand.
        shown:g.shown?.to === p ? { name:player(g.shown.from), cards:g.shown.cards } : null,
        doubt:phase === "challenge" && p === current ? { name:player(g.bluff.from), color:g.bluff.color } : null,
        players:seats.map(i => ({ name:player(i), cards:g.hands[i].length, score:g.scores[i], color:colors[i] })) };
    },
  };

  const doing = action => () => act(action);
  function handPanel() {
    const people = sharing();
    if (!people.length || g.result) return "";
    const otherHumans = people.length === 1 && seats.some(i => i !== people[0] && !isBot(i));
    const needGate = people.length > 1 || otherHumans;
    const caller = people.find(canCall), hunter = people.find(canCatch);
    const shouts = (caller !== undefined ? btn("You know!", doing({ type:"call", seat:caller }), "yk-shout") : "") +
      (hunter !== undefined ? btn("Catch " + player(g.exposed), doing({ type:"catch", seat:hunter }), "yk-shout") : "");
    // Several people can see this screen, so the hand waits until the one who may look says so.
    if (pendingShown() && needGate && peeked !== g.tick) return '<div class="yk-hand"><p>Pass the screen to ' + player(g.shown.to) + ". Only they may see " + player(g.shown.from) + "’s hand.</p>" +
      '<div class="yk-moves">' + btn("Show me the hand", () => { peeked = g.tick; render(); }, "primary") + btn("Skip", () => { shownDismissed = g.tick; render(); }) + shouts + "</div></div>";
    if (pendingShown()) {
      const seenCards = KnowCards.sorted(g.shown.cards).map(id =>
        '<span class="yk-card"><img alt="' + K.label(id) + '" src="' + KnowCards.picture(id) + '"></span>'
      ).join("");
      return '<div class="yk-hand"><p>' + player(g.shown.from) + "’s hand (for " + player(g.shown.to) + " only): " +
        g.shown.cards.map(K.label).join(", ") + '.</p><div class="yk-moves">' +
        btn("Continue", () => { shownDismissed = g.tick; render(); }, "primary") + shouts +
        '</div><div class="yk-cards">' + seenCards + "</div></div>";
    }
    // One human alone against computers always sees their hand. With any other human (on TV or a phone), hide between turns.
    const p = needGate ? g.current : people[0], mine = p === g.current;
    if (!people.includes(p)) return '<div class="yk-hand"><p>' + player(p) + " is playing.</p>" +
      (shouts ? '<div class="yk-moves">' + shouts + "</div>" : "") + "</div>";
    if (needGate && shownTo !== p) return '<div class="yk-hand"><p>Pass the screen to ' + player(p) + ".</p>" +
      '<div class="yk-moves">' + btn("Show my cards", () => { shownTo = p; render(); }, "primary") + shouts + "</div></div>";
    const jumps = K.jumps(g, p), can = mine ? K.playable(g) : jumps;
    const needsSwap = id => (K.rules(g).sevenZero && K.cards[id].face === 7 || K.cards[id].face === "trade") && g.hands[p].length > 1;
    const needsPass = id => K.cards[id].face === "potato" && g.hands[p].length > 2;
    const passing = chosen !== null && needsPass(chosen);
    // Building a run of the same number: the first card has to fit, and the rest can be any colour.
    const mates = chosen !== null && mine ? K.mates(g, chosen, p) : [], building = mates.length > 0 && ink !== "ready";
    const throwAll = () => {
      if (!needsSwap(chosen) || g.hands[p].length === more.length + 1) return move(chosen, { also:more });
      if (teams === 2) return move(chosen, { also:more, swap:1 - p });
      ink = "ready";
      render();
    };
    const move = (card, more = {}) => act({ type:mine ? "play" : "jump", seat:p, card, ...more });
    const picks = make => '<div class="yk-colors">' + K.colors.map((name, c) => btn(name, doing(make(c)), "yk-ink" + c)).join("") + "</div>";
    let line = "Waiting for " + player(g.current) + ".", extra = "";
    if (mine && g.phase === "color") {
      line = "Pick the first colour.";
      extra = picks(color => ({ type:"color", color }));
    } else if (mine && g.phase === "challenge") {
      line = player(g.bluff.from) + " may only play this without a " + inkName(g.bluff.color) + " card in hand. If you are right they draw 4. If you are wrong you draw 6.";
      extra = btn("Draw 4", doing({ type:"accept" })) + btn("Challenge", doing({ type:"challenge" }));
    } else if (chosen !== null && can.includes(chosen)) {
      if (building) {
        line = "Pick your other " + K.cards[chosen].face + "s to put them down too. " + (more.length ? "It finishes on " + K.label(more[more.length - 1]) + "." : "The last one sets the colour.");
        extra = btn(more.length ? "Play " + (more.length + 1) + " cards" : "Play just this one", throwAll, "primary");
      } else if (passing) line = "Hot potato! Pick a card to hand to " + player(K.after(g, p)) + ".";
      else if (K.cards[chosen].color === null && ink === null) {
        line = "Which colour next?" + (K.bluff(g, chosen, g.hands[p]) ? " You still hold " + inkName(g.color) + ", so a challenge would cost you 4." : "");
        extra = !needsSwap(chosen) ? picks(color => ({ type:"play", card:chosen, color })) :
          '<div class="yk-colors">' + K.colors.map((name, c) => btn(name, () => {
            if (teams === 2) return move(chosen, { color:c, swap:1 - p });
            ink = c;
            render();
          }, "yk-ink" + c)).join("") + "</div>";
      } else {
        line = "Swap hands with whom?";
        extra = seats.filter(i => i !== p).map(i => btn(player(i) + " · " + g.hands[i].length, () => move(chosen, { swap:i, also:more, ...(typeof ink === "number" && { color:ink }) }))).join("");
      }
      extra += btn("Back", () => { chosen = ink = null; more = []; render(); });
    } else if (mine && g.phase === "drawn") {
      line = "You drew " + K.label(g.drawn) + (K.mayKeep(g) ? ". Play it or keep it." : ". Force play: it has to go down.");
      if (K.mayKeep(g)) extra = btn("Keep it", doing({ type:"keep" }));
    } else if (mine && g.phase === "stack") {
      line = g.pending + " cards are waiting. Stack another draw card, or pick them up.";
      extra = btn("Draw " + g.pending, doing({ type:"draw" }));
    } else if (mine) {
      line = K.matchHint(g, can.length);
      extra = btn("Draw a card", doing({ type:"draw" }));
    }
    extra += shouts;
    if (!mine && jumps.length && chosen === null) line = "You hold the same card. Jump in!";
    if (g.shown?.to === p) line = player(g.shown.from) + " held " + g.shown.cards.map(K.label).join(", ") + ". " + line;
    const tip = id => mine && g.phase === "play" && chosen === null && K.about[K.cards[id].face] ?
      ' aria-description="' + K.about[K.cards[id].face] + '"' : "";
    const cards = KnowCards.sorted(g.hands[p]).map(id => btn('<img' + tip(id) + ' alt="' + K.label(id) + '" src="' + KnowCards.picture(id) + '">', () => {
      if (passing) return move(chosen, { pass:id });
      if (building) {
        if (id === chosen) return throwAll();
        more = more.includes(id) ? more.filter(i => i !== id) : [...more, id];
        return render();
      }
      if (mine && K.mates(g, id, p).length) {
        chosen = id;
        more = [];
        return render();
      }
      if (K.cards[id].color !== null && !needsSwap(id) && !needsPass(id)) return move(id);
      // With one other player there is nobody to choose between.
      if (K.cards[id].color !== null && needsSwap(id) && teams === 2) return move(id, { swap:1 - p });
      chosen = id;
      render();
    }, "yk-card" + (id === g.drawn ? " new" : "") + (building && (id === chosen || more.includes(id)) ? " up" : ""), building ? id !== chosen && !mates.includes(id) : passing ? id === chosen : !can.includes(id) || chosen !== null)).join("");
    return '<div class="yk-hand"><p>' + line + '</p><div class="yk-moves">' + extra + '</div><div class="yk-cards">' + cards + "</div></div>";
  }
  function done() {
    // A round can be won with nothing left to score, so the winner always stays ahead.
    score = g.scores.map((n, i) => i === g.result.winner ? Math.max(1, n) : n);
    finish("<small>" + (g.target ? "First to " + g.target + " after " + count(g.round, "round") :
      "Out of cards first, with " + count(g.result.points, "point") + " left around the table") + "</small>", !g.target);
  }
  function render() {
    clearTimeout(timer);
    clearTimeout(catcher);
    clearTimeout(jumper);
    actions = [];
    turn = g.result ? g.result.winner : g.current;
    score = [...g.scores];
    if (g.phase === "over" && calm()) return done();
    if (table.names !== seats.map(player).join()) seatTable();
    if (shownTo !== g.current) shownTo = null;
    const status = g.result ? "" : g.phase === "challenge" ? player() + " can draw 4 or challenge" :
      g.phase === "color" ? player() + " picks the colour" : g.phase === "stack" ? player() + " faces " + g.pending + " cards" : player() + "’s turn";
    const house = knowRules.filter(([key]) => K.rules(g)[key]).map(([, name]) => name);
    draw('<section class="yk-scene' + (sharing().length ? " yk-shared" : "") + (effect && ["two","four","hit"].includes(effect.kind) ? " yk-shake" : "") + '" data-tv style="--ink:' + (g.color === null ? "#fff6e0" : KnowCards.inks[g.color]) + '">' +
      '<div class="yk-stage"></div><div class="yk-news"><p aria-live="polite">' + story() + "</p>" +
      (status ? "<b>" + (g.color === null ? "" : "<i></i>" + K.colors[g.color] + " · ") + status + "</b>" : "") + "</div>" +
      (effect ? effectArt(effect) : "") + (house.length ? '<div class="yk-on">' + house.join(" · ") + "</div>" : "") +
      (g.target ? '<ol class="yk-scores"><li>Round ' + g.round + " · first to " + g.target + "</li>" +
        seats.map(i => '<li style="--team:' + colors[i] + '"><span>' + player(i) + "</span><b>" + g.scores[i] + "</b></li>").join("") + "</ol>" : "") +
      (g.phase === "round" ? '<div class="yk-round"><h2>' + player(g.result.winner) + " wins the round</h2><p>" + count(g.result.points, "point") + "</p>" +
        btn("Next round", doing({ type:"next" }), "primary") + "</div>" : "") + handPanel() +
      (!here && seats.some(p => !isBot(p) && phoneNames[p]) ? '<div class="yk-swap">' + btn("Use this screen instead", () => { here = true; render(); }) + "</div>" : "") + "</section>");
    $.querySelector(".yk-stage").append(table.canvas);
    table.show(g);
    const hint = $.querySelector(".yk-hand p");
    if (hint && !g.shown) {
      const original = [...hint.childNodes];
      const explain = card => {
        const image = card?.querySelector("img[aria-description]");
        if (image) hint.textContent = image.alt + " · " + image.getAttribute("aria-description");
        else hint.replaceChildren(...original);
      };
      for (const card of $.querySelectorAll("button.yk-card:enabled")) {
        const help = card.querySelector("img")?.getAttribute("aria-description");
        if (help) card.setAttribute("aria-description",help);
        card.onfocus = card.onpointerenter = () => explain(card);
        card.onblur = () => explain(null);
        card.onpointerleave = () => explain(document.activeElement.closest(".yk-card"));
      }
    }
    // With nothing to do here, nothing is chosen, so an early Enter cannot leave the game.
    const next = [".yk-round button", ".yk-hand > .primary", ".yk-hand .primary", ".yk-colors button", ".yk-card:enabled", ".yk-moves button"].map(q => $.querySelector(q)).find(Boolean);
    if (next) next.focus({ preventScroll:true });
    else document.activeElement.blur();
    if (g.phase === "over") timer = setTimeout(() => { if (s === session) done(); }, 1900);
    else plan();
  }
  // Computers take their time, so people can follow, and leave a gap for someone to shout.
  function plan() {
    if (g.result || pendingShown() || GamesBoardBeat.holding(s)) return;
    const level = s.settings.level;
    const hunters = seats.filter(p => playsAsBot(p) && canCatch(p));
    if (hunters.length && Math.random() < [.3,.6,.9][level]) catcher = setTimeout(() => {
      if (s === session && g.exposed !== null) act({ type:"catch", seat:hunters[Math.floor(Math.random() * hunters.length)] });
    }, 1500 + Math.random() * 1300);
    const hold = coverWait(g.current);
    if (playsAsBot(g.current)) timer = setTimeout(() => { if (s === session) act(K.ai(g, level, gameRandom)); },
      hold + (g.exposed !== null ? 3000 : effect || g.event.count > 1 ? GamesBoardBeat.off() ? 2300 : 1500 : GamesBoardBeat.think(1350, 1500)));
    const botJumpCard = p => {
      const options = K.jumps(g, p);
      if (!options.length) return null;
      const card = options[0];
      if (K.rules(g).sevenZero && K.cards[card].face === 7 && g.hands[p].length > 1 && level > 0) {
        const smallest = Math.min(...seats.filter(i => i !== p).map(i => g.hands[i].length));
        if (g.hands[p].length - 1 < smallest) return null;
      }
      return card;
    };
    const twins = seats.filter(p => playsAsBot(p) && botJumpCard(p) !== null);
    if (twins.length && Math.random() < [.25,.55,.85][level]) jumper = setTimeout(() => {
      const p = twins.find(i => botJumpCard(i) !== null);
      if (s !== session || p === undefined) return;
      const card = botJumpCard(p);
      const swap = seats.filter(i => i !== p).sort((a, b) => g.hands[a].length - g.hands[b].length)[0];
      const call = g.hands[p].length === 2 && gameRandom() < [.6,.9,1][level];
      act({ type:"jump", seat:p, card, call, ...(K.rules(g).sevenZero && K.cards[card].face === 7 && g.hands[p].length > 1 && { swap }) });
    }, 700 + Math.random() * 500);
  }
  render();
  KnowCards.ready.then(() => {
    if (s !== session || s.completed) return;
    if (sharing().length) render();
    else table?.show?.(g);
  });
}

function knowPreview() {
  const rules = knowHouse();
  if (!rules.mischief && !rules.carnival) return null;
  const fan = document.createElement("div");
  fan.className = "preview-hand";
  const ids = rules.carnival ? [rules.mischief ? 116 : 126,128,124] : [108,122,117];
  for (const id of ids) {
    const card = document.createElement("img");
    card.alt = "";
    card.src = KnowCards.picture(id);
    fan.append(card);
  }
  return fan;
}
