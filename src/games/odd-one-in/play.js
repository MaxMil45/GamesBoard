// Guess Which on the TV: a wall of flip-up faces, questions the other side answers, and a loud yes or no.
const facesTeams = [{ color:"#16b8a6", deep:"#0a4f4c" }, { color:"#ff8a3d", deep:"#8a3410" }];
const facesChoices = {
  bestof:["1", "3", "5"], difficulty:["easy", "normal", "hard"], autoflip:["1", "0"], pickmode:["deal", "choose"], deck:["wacky", "cartoon", "photos"], fair:["1", "0"],
};
function facesPick(key) {
  const saved = localStorage.getItem("gamesboard:gw-" + key), all = facesChoices[key];
  return all.includes(saved) ? saved : key === "difficulty" ? "normal" : all[0];
}
function guessWhichSettings() {
  const card = (key, title, names, about) => {
    const all = facesChoices[key], now = facesPick(key);
    return btn("<b>" + title + " · " + names[all.indexOf(now)] + "</b><small>" + about[all.indexOf(now)] + "</small>", () => {
      localStorage.setItem("gamesboard:gw-" + key, all[(all.indexOf(now) + 1) % all.length]);
      intro(5);
    }, now === all[0] || key === "difficulty" ? "" : "on");
  };
  const photos = GuessWhichPhotos.list();
  return '<div class="yk-house">' +
    card("deck", "Faces", ["Wacky pack", "Classic crowd", "Your photos"], ["A yeti, a slice of toast, a shark in sunglasses and 21 more oddballs.", "24 ordinary people with hats, beards and glasses.", "Your own photos on the wall. Needs two teams."]) +
    btn("<b>Photo studio · " + (photos.length || "None") + (photos.length ? " added" : " yet") + "</b><small>Add faces from this device and name them.</small>",
      () => GuessWhichPhotos.studio(() => { if (photos.length === 0 && GuessWhichPhotos.list().length) localStorage.setItem("gamesboard:gw-deck", "photos"); intro(5); })) +
    card("bestof", "Match", ["One round", "Best of three", "Best of five"], ["Quick and sudden.", "First to two rounds.", "First to three rounds."]) +
    card("fair", "Fair start", ["On", "Off"], ["If the first player gets it right, the other has one last guess. Both right means a shoot-out.", "The first right guess takes the round, and going first helps."]) +
    card("pickmode", "Mystery face", ["Dealt", "You choose"], ["Everyone gets a surprise.", "Pick the face the others must find."]) +
    card("autoflip", "Flipping", ["Automatic", "By hand"], ["Once they answer, ruled-out faces fall by themselves.", "Knock them down yourself, mistakes and all."]) +
    card("difficulty", "Computer", ["Easy", "Normal", "Hard"], ["Asks odd questions and guesses early.", "Asks sensible questions.", "Halves the crowd every time."]) + "</div>";
}

function faces() {
  const G = GamesBoardOdd, session = s;
  if (!s.match) {
    const mode = s.solo || teams === 1 ? "solo" : "duel";
    s.match = G.create({ mode, difficulty:facesPick("difficulty"), bestOf:+facesPick("bestof"), autoFlip:facesPick("autoflip") === "1", pickMode:facesPick("pickmode"), fair:facesPick("fair") === "1",
      photos:facesPick("deck") === "photos" ? GuessWhichPhotos.list().map(p => p.name) : [], pack:facesPick("deck") === "wacky" ? "wacky" : "crowd", random:gameRandom });
  }
  GuessWhichFaces.use(s.match.pack);
  let g = s.match, shownView = g, busy = false, thumbsPending = false, draft = "", target = null, hint = "", said = "", doubted = "", look = 0, shift = 0;
  const solo = g.mode === "solo", photos = GuessWhichPhotos.list(), timers = new Set();
  teams = g.teams;
  s.solo = solo;
  s.peek = false;
  const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (s === session && !s.completed) fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const lifetime = new MutationObserver(() => {
    if (s !== session || s.completed) {
      lifetime.disconnect();
      clearTimers();
    }
  });
  lifetime.observe($, { childList:true });
  const calm = () => document.body.matches(".low-power,.reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const name = side => solo ? ["You", "Computer"][side] : player(side);
  const rival = side => solo && side === 1 ? "the computer" : name(side);
  const faceName = id => safeText(G.nameOf(g, id));
  // A photo removed from the studio since this match began becomes a plain tile with an initial.
  const photoOf = id => photos.find((p, i) => p.name === g.photos[id] && i === id) || photos.find(p => p.name === g.photos[id]);
  const portrait = id => {
    const src = g.photos[id] === undefined ? GuessWhichFaces.picture(id) : photoOf(id)?.src;
    return src ? '<img alt="" src="' + src + '">' : '<i class="gw-initial">' + faceName(id)[0] + "</i>";
  };
  const people = n => n + (n === 1 ? " face" : " faces");
  const phone = side => !!phoneNames[side];
  const markOf = v => v.round * 100000 + (v.finishes || 0) % 90 * 1000 + (v.reply ? 500 : 0) + v.sides[0].asked.length + v.sides[1].asked.length, mark = () => markOf(g);

  function act(action) {
    if (busy || GamesBoardBeat.holding(s) || s !== session || s.completed) return;
    clearTimers();
    const before = g;
    let events;
    try {
      ({ state:g, events } = G.apply(g, action, gameRandom));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      hint = error.message + ".";
      return render();
    }
    s.match = g;
    s.step++;
    target = null;
    hint = said = doubted = "";
    look = shift = 0;
    s.peek = false;
    if (action.type === "ask") draft = "";
    if (action.type === "toggle") {
      sfx("card");
      shownView = g;
      const down = g.sides[g.current].flipped[action.face];
      $.querySelectorAll(".gw-card")[action.face]?.classList.toggle("down", down);
      const leftEl = $.querySelectorAll(".gw-left")[g.current];
      if (leftEl) leftEl.textContent = G.standing(g, g.current).length;
      $.querySelectorAll(".gw-mini")[g.current]?.children[action.face]?.classList.toggle("off", down);
      if (typeof persistLocalSnapshot === "function") persistLocalSnapshot();
      return broadcast();
    }
    const event = type => events.find(e => e.type === type), ask = event("ask"), flip = event("flip"), guess = event("guess");
    if (!ask && !guess) {
      sfx("card");
      tell(before);
      return render();
    }
    if (calm()) {
      sound((ask ? ask.answer : guess.right) ? "hit" : "miss");
      tell(before, ask);
      return render();
    }
    // The question or the guess is read out first, then the answer lands, then the faces fall.
    busy = true;
    render(before, ask ? askShow(ask) : guessShow(guess));
    later(() => {
      sound((ask ? ask.answer : guess.right) ? "hit" : "miss");
      sfx("gavel");
      $.querySelector(".gw-show")?.classList.add("told");
      dress();
    }, slow(ask ? 900 : 1700));
    later(() => {
      const ids = flip && (!solo || flip.side === 0) ? flip.ids : [];
      $.querySelector(".gw-show")?.classList.add("gone");
      const cards = $.querySelectorAll(".gw-card");
      ids.forEach((id, k) => later(() => { cards[id]?.classList.add("down"); if (k % 2 === 0) sfx("card"); }, k * 85));
      later(() => {
        busy = false;
        const needThumbs = thumbsPending;
        thumbsPending = false;
        tell(before, ask);
        render();
        if (needThumbs && s === session && !s.completed) broadcast();
      }, guess ? 60 : 400 + ids.length * 85 + (ids.length ? 350 : 0));
    }, slow(ask ? 2350 : 4000));
  }
  const slow = ms => GamesBoardBeat.off() ? ms : ms * [1.4, 1, .75][GamesBoardBeat.pace()];
  // How the turn went, once the faces have fallen, before the other side starts.
  let began = [0, 1].map(i => G.standing(g, i).length), heard = null;
  function tell(before, ask) {
    const side = before.current, left = G.standing(g, side).length;
    // A right guess has had its own moment, and only a last guess can follow it.
    if (g.reply && !before.reply) {
      began = [0, 1].map(i => G.standing(g, i).length);
      heard = null;
      if (g.current === side || g.phase !== "ask") return;
      return GamesBoardBeat.play({ session, size:"turn", who:name(side), color:facesTeams[side].color, icon:g.reply.right ? "🎯" : "❌", lines:[g.reply.right ? "Got it right!" : "That guess was wrong."],
        next:name(g.current) + (g.lineup ? ", your turn" : ", one last guess") + "!", nextColor:facesTeams[g.current].color, done:render });
    }
    if (!["ask", "answer", "flip"].includes(before.phase)) {
      began = [0, 1].map(i => G.standing(g, i).length);
      heard = null;
    }
    if (ask) heard = ask;
    if (g.current === side || !["ask", "answer"].includes(g.phase) || before.phase === "pick") return;
    const out = began[side] - left;
    GamesBoardBeat.play({ session, size:"turn", who:name(side), color:facesTeams[side].color, icon:heard ? heard.answer ? "👍" : "👎" : "", lines:[heard ? "“" + heard.text + "” " + (heard.answer ? "Yes!" : "No!") : "", (out > 0 ? "That rules out " + people(out) + ". " : "Nobody ruled out. ") + left + " left."],
      next:g.current && solo ? "The computer asks" : name(g.current) + (solo ? ", ask away!" : ", ask a question!"), nextColor:facesTeams[g.current].color, done:render });
    began = [0, 1].map(i => G.standing(g, i).length);
    heard = null;
  }
  // Player two says yes or no, in any words. A slip against their own picture is queried once, then taken as said.
  function answer(yes, words = "") {
    if (busy || g.phase !== "answer") return;
    if (G.slipped(g, yes) && (solo || doubted !== g.pending)) {
      doubted = g.pending;
      said = words;
      hint = "Take another look at your mystery face. Is it really “" + (yes ? "yes" : "no") + "”?";
      return render();
    }
    act({ type:"answer", yes, said:words });
  }
  // "yeah, loads of it" is a yes. Anything that does not start like an answer waits for a button.
  const meant = GuessWhichQuestions.meant;
  function answerTyped() {
    const yes = meant(said);
    if (yes !== null) return answer(yes, said);
    hint = "Start with yes or no, or press a button.";
    render();
  }
  const askShow = e => '<div class="gw-show" style="--team:' + facesTeams[e.side].color + '"><div class="gw-bubble"><small>' + name(e.side) + (name(e.side) === "You" ? " ask" : " asks") +
    "</small><p>" + safeText(e.text) + '</p></div><strong class="gw-stamp ' + (e.answer ? "yes" : "no") + '">' + (e.answer ? "YES!" : "NO!") + "</strong>" + (e.said ? '<p class="gw-said">“' + safeText(e.said) + "” <small>" + name(1 - e.side) + "</small></p>" : "") + "</div>";
  const guessShow = e => '<div class="gw-show gw-drama" style="--team:' + facesTeams[e.side].color + '"><div class="gw-bubble"><small>' + name(e.side) + (name(e.side) === "You" ? " say" : " says") +
    "</small><p>Is it " + faceName(e.face) + '?</p></div><div class="gw-portrait">' + portrait(e.face) + '</div><strong class="gw-stamp ' + (e.right ? "yes" : "no") + '">' + (e.right ? "YES!" : "NO!") + "</strong></div>";

  // A name on its own lines up a guess. Anything else is put to the other side.
  function ask(text) {
    if (mustGuess()) return;
    const typed = String(text).trim();
    if (!typed) {
      hint = "Type a yes or no question first.";
      return render();
    }
    const found = g.photos.length ? null : G.understand(typed);
    const named = g.photos.length ? GuessWhichQuestions.named(typed, G.names(g)) : found?.guess ?? -1;
    if (named >= 0) {
      draft = "";
      target = named;
      hint = "";
      return render();
    }
    if (solo && !found) {
      draft = typed;
      hint = "The computer can only see the picture. Try " + (g.pack ? "horns, fangs, masks, skin colour, dead or alive, human or animal, hats or names." : "hair, eyes, hats, glasses, beards, clothes, smiles, names or background colours.");
      return render();
    }
    act({ type:"ask", text:typed });
  }
  function tap(id) {
    if (busy) return;
    if (g.phase === "pick") return act({ type:"pick", face:id });
    if (g.phase === "flip") return act({ type:"toggle", face:id });
    if (g.phase !== "ask" || solo && g.current === 1 || g.lineup && (!mustGuess() || !g.lineup.includes(id))) return;
    target = target === id ? null : id;
    render();
  }

  // Ideas that still split the faces left standing, a few at a time.
  function suggestions(side, n) {
    const asked = g.sides[side].asked.map(q => q.text), left = G.standing(g, side);
    const useful = G.ideas.filter(text => {
      if (asked.includes(text)) return false;
      if (g.photos.length) return !/name|background/.test(text);
      const yes = G.understand(text).yes.filter(id => left.includes(id)).length;
      return yes > 0 && yes < left.length;
    });
    const from = (g.round * 7 + asked.length * 5 + side * 3 + shift * n) % Math.max(1, useful.length);
    return Array.from({ length:Math.min(n, useful.length) }, (_, i) => useful[(from + i) % useful.length]);
  }

  companion = {
    session,
    together:() => false,
    open(p) {
      if (busy || GamesBoardBeat.holding(s) || g.phase === "over") return [];
      if (["roundOver", "level"].includes(g.phase)) return ["next"];
      if (p !== G.actor(g)) return [];
      if (g.phase === "ask" && (g.reply || g.lineup)) return g.lineup && !g.sides[p].asked.length ? ["ask"] : ["guess"];
      return { pick:["pick"], ask:["ask", "guess"], answer:["answer"], flip:["toggle", "done"] }[g.phase];
    },
    act(p, kind, value) {
      if (!this.open(p).includes(kind) || !Array.isArray(value) || value[0] !== mark()) return;
      if (kind === "ask") return ask(String.fromCodePoint(...value.slice(1).filter(n => n > 31 && n < 0x110000)));
      const words = String.fromCodePoint(...value.slice(2).filter(n => n > 31 && n < 0x110000));
      if (kind === "answer") return answer(value[1] === 1, words);
      act({ type:kind, face:value[1] });
    },
    view(p) {
      const v = shownView, side = v.sides[p], over = v.phase === "roundOver", q = v.last;
      return { kind:"faces", pack:v.pack, mark:markOf(v), reply:v.reply, finish:!!v.lineup, busy, solo, phase:v.phase, seat:p, current:v.current, actor:G.actor(v), names:[name(0), name(1)], round:v.round, bestOf:v.bestOf, scores:v.scores,
        secret:side.secret, photos:v.photos.map((label, id) => ({ name:label, src:GuessWhichPhotos.thumb(photoOf(id)?.src) || "" })),
        flipped:side.flipped, left:[0, 1].map(i => G.standing(v, i).length), asked:side.asked.slice(-6).map(({ text, answer }) => ({ text, answer })), ideas:!busy && p === v.current && v.phase === "ask" ? suggestions(p, 4) : [],
        pending:v.pending, last:q && { side:q.side, text:q.text, answer:q.answer, out:q.out, said:q.said || "" }, hint:!busy && p === G.actor(v) ? hint : "", guess:!busy && over ? v.guess : null };
    },
  };

  // A last guess, or the guess that ends a shoot-out turn. Until then a shoot-out allows only a question.
  const mustGuess = () => !!g.reply || !!g.lineup && g.sides[g.current].asked.length > 0;
  const doing = action => () => act(action);
  function plate(view, side) {
    const left = G.standing(view, side), turnNow = G.actor(view) === side && !["roundOver", "level", "over"].includes(view.phase);
    const need = Math.ceil(g.bestOf / 2), pips = g.bestOf > 1 ? '<span class="gw-pips" aria-label="' + view.scores[side] + ' rounds won">' +
      Array.from({ length:need }, (_, i) => "<i" + (i < view.scores[side] ? ' class="won"' : "") + "></i>").join("") + "</span>" : "";
    return '<section class="gw-plate' + (turnNow ? " now" : "") + '" style="--team:' + facesTeams[side].color + ";--deep:" + facesTeams[side].deep + '"><div><h2>' + name(side) + "</h2>" + pips +
      '</div><p><b class="gw-left">' + left.length + "</b><small>left</small></p>" +
      '<div class="gw-mini" aria-hidden="true">' + Array.from({ length:G.count }, (_, id) => "<i" + (view.sides[side].flipped[id] ? ' class="off"' : "") + "></i>").join("") + "</div></section>";
  }
  function mystery(view) {
    if (view.phase === "pick") return "";
    const side = solo ? 0 : G.actor(view), id = g.sides[side].secret;
    const card = '<div class="gw-secret">' + portrait(id) + "<b>" + faceName(id) + "</b></div>";
    if (solo) return '<section class="gw-panel"><h3>Your mystery face</h3>' + card + "</section>";
    if (look === 2) return '<section class="gw-panel"><h3>' + name(side) + "’s mystery face</h3>" + card + btn("Hide it", () => { look = 0; s.peek = false; render(); }, "primary") + "</section>";
    if (look === 1) return '<section class="gw-panel"><h3>Everyone else, look away!</h3><p>' + name(side) + "’s face is about to appear.</p>" +
      btn("Show it", () => { look = 2; s.peek = true; render(); }, "primary") + btn("Cancel", () => { look = 0; render(); }) + "</section>";
    return '<section class="gw-panel"><h3>' + name(side) + "’s mystery face</h3>" + (phone(side) ? "<p>It is on their phone.</p>" : "<p>Join on a phone to keep it private, or look here.</p>") +
      btn("Look here", () => { look = 1; render(); }, "", busy) + "</section>";
  }
  function history(view, side) {
    const asked = view.sides[side].asked.slice(-7).reverse();
    return '<section class="gw-panel gw-asked"><h3>' + (solo ? "Your questions" : name(side) + "’s questions") + "</h3>" + (asked.length ? "<ol>" + asked.map(q =>
      "<li><span>" + safeText(q.text) + '</span><b class="' + (q.answer ? "yes" : "no") + '">' + (q.answer ? "Yes" : "No") + "</b></li>").join("") + "</ol>" : "<p>Nothing asked yet.</p>") + "</section>";
  }
  const ALOUD = GuessWhichQuestions.ALOUD;
  const idle = () => g.lineup ? "One question, then one guess. Make it count." : "Know who it is? Tap the face to guess.";
  function controls() {
    if (busy) return "";
    const side = g.current;
    if (g.phase === "pick") return '<div class="gw-line"><p>Tap the face you want ' + (solo ? "the computer" : rival(1 - side)) + " to hunt for." + (solo ? "" : phone(side) ? " Your phone keeps it private." : " Everyone else, look away!") + "</p></div>";
    if (g.phase === "answer") return '<div class="gw-line gw-reply"><p><small>' + name(side) + (g.pending === ALOUD ? " asked out loud" : " asks") + "</small><b>" + (g.pending === ALOUD ? "What do you say, " + name(1 - side) + "?" : safeText(g.pending)) + "</b></p>" +
      btn("Yes", () => answer(true, said), "gw-yes") + btn("No", () => answer(false, said), "gw-no") + "</div>" +
      '<div class="gw-ask gw-say"><input id="gw-answer" maxlength="' + G.LONGEST + '" autocomplete="off" spellcheck="false" aria-label="Your answer" placeholder="…or type it your way: “Nope, not a whisker!”" value="' + safeText(said) + '">' +
      btn("Answer", answerTyped, "primary") + '</div><p class="gw-hint" role="status">' + ((!phone(1 - side) && safeText(hint)) || (solo ? "The computer is waiting for you. Look at your mystery face." : phone(1 - side) ? "Answer on your phone, or say it and press a button here." : "Say it out loud and press a button, or type it.")) + "</p>";
    if (g.phase === "flip") return '<div class="gw-line"><p>' + safeText(g.last.text) + ' <b class="' + (g.last.answer ? "yes" : "no") + '">' + (g.last.answer ? "Yes!" : "No!") + "</b> Knock down everyone it rules out.</p>" +
      btn("Done", doing({ type:"done" }), "primary") + "</div>";
    if (["roundOver", "level"].includes(g.phase)) return "";
    if (solo && side === 1) return '<div class="gw-line"><p class="gw-think">The computer is thinking<i></i><i></i><i></i></p></div>';
    if (target !== null) return '<div class="gw-line gw-final"><p>' + (g.sides[side].flipped[target] ? "<strong>Careful! " + faceName(target) + " is already ruled out.</strong> A wrong guess loses the round." :
      "Is it <b>" + faceName(target) + "</b>? " + (g.lineup ? "One guess each. If only one side is right, they win the round." : g.reply ? "Right makes it level. Wrong loses the round." : "Right " + (g.fair && side === g.starter ? "leaves " + rival(1 - side) + " one last guess" : "wins the round") + ". Wrong loses it.")) + "</p>" +
      btn("Guess " + faceName(target) + (g.sides[side].flipped[target] ? " anyway" : ""), doing({ type:"guess", face:target }), "primary") + btn(mustGuess() ? "Pick another" : "Keep asking", () => { target = null; render(); }) + "</div>";
    if (mustGuess()) return '<div class="gw-line gw-final"><p>' + (g.lineup ? "<b>Your one guess!</b> " + (g.reply ? name(1 - side) + (g.reply.right ? " got it right. " : " missed. ") : "") + "Tap a face." :
      "<b>One last guess!</b> " + name(1 - side) + " got it right. Tap a face to draw level.") + "</p></div>";
    return '<div class="gw-ask"><input id="gw-question" maxlength="' + G.LONGEST + '" autocomplete="off" spellcheck="false" aria-label="Your question" placeholder="Type any yes or no question…" value="' + safeText(draft).replace(/"/g, "&quot;") + '">' +
      btn("Ask", () => ask(draft), "primary") + (solo ? "" : btn("I’ll say it", () => act({ type:"ask", text:ALOUD }))) + "</div>" + '<p class="gw-hint" role="status">' + (safeText(hint) || idle()) + '</p><div class="gw-ideas">' +
      suggestions(side, 5).map(text => btn(text, doing({ type:"ask", text }))).join("") + btn("More ideas", () => { shift++; render(); }, "gw-more") + "</div>";
  }
  function headlineText(view) {
    const side = view.current;
    if (view.phase === "pick") return name(side) + (name(side) === "You" ? " choose" : " chooses") + " a mystery face";
    if (view.phase === "answer") return name(1 - side) + (name(1 - side) === "You" ? ": the computer has a question" : ", what’s your answer?");
    if (view.phase === "roundOver") return "Round " + view.round + " is over";
    if (view.phase === "level") return "It’s level!";
    if (view.reply && !view.lineup) return name(side) + (name(side) === "You" ? " have" : " has") + " one last guess";
    return name(side) === "You" ? "Who is the computer’s mystery face?" : name(side) + (solo ? "’s turn" : ", who is " + rival(1 - side) + "’s mystery face?");
  }
  // Both mystery faces, side by side, once a round is decided.
  function reveal() {
    const { side, face, right, winner } = g.guess;
    return "<p>" + name(side) + " guessed " + faceName(face) + (right ? ". Correct!" : ", and it was " + faceName(g.guess.secret) + ".") + "</p>" + pair(winner) + line(g.guess.secret);
  }
  // The oddballs have something to say for themselves once they are found.
  const line = id => g.pack && GuessWhichFaces.people[id].says ? '<p class="gw-says">“' + safeText(GuessWhichFaces.people[id].says) + "” <small>" + faceName(id) + "</small></p>" : "";
  const pair = winner => '<div class="gw-pair">' + [0, 1].map(i =>
      '<figure class="' + (i === winner ? "won" : "") + '" style="--team:' + facesTeams[i].color + '">' + portrait(g.sides[i].secret) + "<figcaption><small>" + (name(i) === "You" ? "Your" : name(i) + "’s") + " face</small><b>" + faceName(g.sides[i].secret) + "</b></figcaption></figure>").join("") + "</div>";
  function done() {
    try {
      const achievements = JSON.parse(localStorage.getItem("gamesboard:achievements") || "{}");
      achievements.matches = (achievements.matches || 0) + 1;
      achievements.games = { ...(achievements.games || {}), 5:((achievements.games || {})[5] || 0) + 1 };
      if (solo && g.winner === 0) achievements.soloWins = (achievements.soloWins || 0) + 1;
      localStorage.setItem("gamesboard:achievements", JSON.stringify(achievements));
    } catch {}
    const line = name(g.winner) + (name(g.winner) === "You" ? " win!" : " wins!");
    end(line + "</h2>" + (g.bestOf > 1 ? "<p>" + g.scores[g.winner] + " rounds to " + g.scores[1 - g.winner] + "</p>" : "") + reveal() + "<h2>", line, [g.winner]);
  }
  function render(view = g, show = "") {
    clearTimers();
    shownView = view;
    actions = [];
    turn = solo ? 0 : view.phase === "level" ? view.starter : view.phase === "roundOver" ? view.guess.winner : G.actor(view);
    score = g.scores.slice(0, teams);
    if (view.phase === "over") return done();
    const side = solo ? 0 : view.current, team = facesTeams[view.current], board = view.sides[side];
    const live = !busy && (["pick", "flip"].includes(g.phase) || g.phase === "ask" && !(solo && g.current === 1));
    draw('<section class="gw-scene' + (live ? " live" : "") + (target !== null ? " aiming" : "") + '" data-tv style="--team:' + team.color + ";--deep:" + team.deep + '">' +
      '<div class="gw-top">' + plate(view, 0) + '<p class="gw-news" aria-live="polite">' + headlineText(view) + (g.bestOf > 1 ? "<small>Round " + view.round + " · best of " + g.bestOf + (view.lineup ? " · Shoot-out" : "") + "</small>" : view.lineup ? "<small>Shoot-out</small>" : "") + "</p>" + plate(view, 1) + "</div>" +
      '<aside class="gw-side">' + mystery(view) + history(view, side) + "</aside>" +
      '<div class="gw-board" role="group" aria-label="' + (solo ? "Your" : name(side) + "’s") + ' board" style="--team:' + facesTeams[side].color + ";--deep:" + facesTeams[side].deep + '">' + Array.from({ length:G.count }, (_, id) =>
        btn('<span class="gw-flip"><span class="gw-front">' + portrait(id) + "<b>" + faceName(id) + '</b></span><span class="gw-back"><b>' + faceName(id) + "</b></span></span>", () => tap(id),
          "gw-card" + (board.flipped[id] ? " down" : "") + (id === target ? " aim" : ""), !live)).join("") + "</div>" +
      '<div class="gw-controls">' + controls() + "</div>" + show +
      (g.phase === "roundOver" && !busy ? '<div class="gw-round"><h2>' + name(g.guess.winner) + (name(g.guess.winner) === "You" ? " take" : " takes") + " the round</h2>" + reveal() + btn("Next round", doing({ type:"next" }), "primary") + "</div>" : "") +
      (g.phase === "level" && !busy ? '<div class="gw-round"><h2>You both ' + (g.reply.right ? "got it" : "missed") + "!</h2><p>Shoot-out: four faces, one question and one guess each.</p>" + pair(-1) + btn("Shoot-out", doing({ type:"next" }), "primary") + "</div>" : "") + "</section>");
    const box = $.querySelector("#gw-question"), reply = $.querySelector("#gw-answer");
    if (reply) {
      reply.oninput = () => { said = reply.value; };
      reply.onkeydown = e => {
        if (e.key === "Enter" && !e.repeat) {
          e.preventDefault();
          answerTyped();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          $.querySelector(".gw-yes").focus();
        }
      };
    }
    if (box) {
      box.oninput = () => {
        draft = box.value;
        const found = G.understand(draft), note = $.querySelector(".gw-hint");
        note.textContent = !draft.trim() ? idle() : solo ? found ? "✓ The computer can see that." : "Keep typing. Ask about anything you can see." : rival(1 - g.current) + " will answer.";
      };
      box.onkeydown = e => {
        if (e.key === "Enter" && !e.repeat) {
          e.preventDefault();
          ask(draft);
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          (e.key === "ArrowDown" ? $.querySelector(".gw-ideas button") : [...$.querySelectorAll(".gw-card:not(.down)")].pop() || $.querySelector(".gw-card"))?.focus();
        }
      };
      box.focus({ preventScroll:true });
      box.setSelectionRange(draft.length, draft.length);
    } else ($.querySelector(".gw-round button") || $.querySelector(".gw-controls button") || (live ? $.querySelector(".gw-card") : null) || document.activeElement).focus({ preventScroll:true });
    if (!busy && !GamesBoardBeat.holding(s) && solo && g.current === 1 && g.phase === "ask") {
      const move = () => act(G.ai(g, gameRandom));
      if (calm()) move();
      else later(move, GamesBoardBeat.think(1100));
    }
  }
  render();
  if (g.photos.length) GuessWhichPhotos.shrink().then(() => {
    if (s !== session || s.completed) return;
    if (busy) thumbsPending = true;
    else broadcast();
  }).catch(() => {});
}

// Drawing two dozen faces at once would hold up a TV, so they are drawn one at a time while people choose options.
setTimeout(function draw(id = 0) {
  const pack = facesPick("deck") === "wacky" ? "wacky" : "crowd";
  // A match in play has its own pack, and draws what it needs.
  if (id >= GuessWhichFaces.count || s?.match) return;
  GuessWhichFaces.use(pack);
  GuessWhichFaces.picture(id);
  setTimeout(draw, 20, id + 1);
}, 20, 0);
