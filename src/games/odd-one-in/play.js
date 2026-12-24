// Guess Which on the TV: a wall of flip-up faces, a box to type any question in, and a loud yes or no.
const facesTeams = [{ color:"#16b8a6", deep:"#0a4f4c" }, { color:"#ff8a3d", deep:"#8a3410" }];
const facesChoices = {
  bestof:["1", "3", "5"], difficulty:["easy", "normal", "hard"], autoflip:["1", "0"], pickmode:["deal", "choose"], deck:["cartoon", "photos"],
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
    card("deck", "Faces", ["Cartoon crowd", "Your photos"], ["24 characters. The board answers what you type.", "Your own photos. The other team answers yes or no. Needs two teams."]) +
    btn("<b>Photo studio · " + (photos.length || "None") + (photos.length ? " added" : " yet") + "</b><small>Add faces from this device and name them.</small>",
      () => GuessWhichPhotos.studio(() => { if (photos.length === 0 && GuessWhichPhotos.list().length) localStorage.setItem("gamesboard:gw-deck", "photos"); intro(5); })) +
    card("bestof", "Match", ["One round", "Best of three", "Best of five"], ["Quick and sudden.", "First to two rounds.", "First to three rounds."]) +
    card("pickmode", "Mystery face", ["Dealt", "You choose"], ["Everyone gets a surprise.", "Pick the face the others must find."]) +
    card("autoflip", "Flipping", ["Automatic", "By hand"], ["Ruled-out faces fall by themselves.", "Knock them down yourself, mistakes and all."]) +
    card("difficulty", "Computer", ["Easy", "Normal", "Hard"], ["Asks odd questions and guesses early.", "Asks sensible questions.", "Halves the crowd every time."]) + "</div>";
}

function faces() {
  const G = GamesBoardOdd, session = s;
  if (!s.match) {
    const mode = s.solo || teams === 1 ? "solo" : "duel";
    s.match = G.create({ mode, difficulty:facesPick("difficulty"), bestOf:+facesPick("bestof"), autoFlip:facesPick("autoflip") === "1", pickMode:facesPick("pickmode"),
      photos:facesPick("deck") === "photos" ? GuessWhichPhotos.list().map(p => p.name) : [], random:gameRandom });
  }
  let g = s.match, shownView = g, busy = false, thumbsPending = false, draft = "", target = null, hint = "", look = 0, shift = 0;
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
  const mark = () => g.round * 1000 + g.sides[0].asked.length + g.sides[1].asked.length;

  function act(action) {
    if (busy || s !== session || s.completed) return;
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
    hint = "";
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
      return render();
    }
    if (calm()) {
      sound((ask ? ask.answer : guess.right) ? "hit" : "miss");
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
    }, ask ? 900 : 1700);
    later(() => {
      const ids = flip && (!solo || flip.side === 0) ? flip.ids : [];
      $.querySelector(".gw-show")?.classList.add("gone");
      const cards = $.querySelectorAll(".gw-card");
      ids.forEach((id, k) => later(() => { cards[id]?.classList.add("down"); if (k % 2 === 0) sfx("card"); }, k * 85));
      later(() => {
        busy = false;
        const needThumbs = thumbsPending;
        thumbsPending = false;
        render();
        if (needThumbs && s === session && !s.completed) broadcast();
      }, guess ? 60 : 400 + ids.length * 85 + (ids.length ? 350 : 0));
    }, ask ? 2350 : 4000);
  }
  const askShow = e => '<div class="gw-show" style="--team:' + facesTeams[e.side].color + '"><div class="gw-bubble"><small>' + name(e.side) + (name(e.side) === "You" ? " ask" : " asks") +
    "</small><p>" + safeText(e.text) + '</p></div><strong class="gw-stamp ' + (e.answer ? "yes" : "no") + '">' + (e.answer ? "YES!" : "NO!") + "</strong></div>";
  const guessShow = e => '<div class="gw-show gw-drama" style="--team:' + facesTeams[e.side].color + '"><div class="gw-bubble"><small>' + name(e.side) + (name(e.side) === "You" ? " say" : " says") +
    "</small><p>Is it " + faceName(e.face) + '?</p></div><div class="gw-portrait">' + portrait(e.face) + '</div><strong class="gw-stamp ' + (e.right ? "yes" : "no") + '">' + (e.right ? "YES!" : "NO!") + "</strong></div>";

  // Typing something works out who will answer it, and a name on its own lines up a guess.
  function ask(text) {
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
      hint = "The computer can only see the picture. Try hair, eyes, hats, glasses, beards, clothes, smiles, names or background colours.";
      return render();
    }
    act({ type:"ask", text:typed });
  }
  function tap(id) {
    if (busy) return;
    if (g.phase === "pick") return act({ type:"pick", face:id });
    if (g.phase === "flip") return act({ type:"toggle", face:id });
    if (g.phase !== "ask" || solo && g.current === 1) return;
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
      if (busy || g.phase === "over") return [];
      if (g.phase === "roundOver") return ["next"];
      if (p !== G.actor(g)) return [];
      return { pick:["pick"], ask:["ask", "guess"], answer:["answer"], flip:["toggle", "done"] }[g.phase];
    },
    act(p, kind, value) {
      if (!this.open(p).includes(kind) || !Array.isArray(value) || value[0] !== mark()) return;
      if (kind === "ask") return ask(String.fromCodePoint(...value.slice(1).filter(n => n > 31 && n < 0x110000)));
      act({ type:kind, face:value[1], yes:value[1] === 1 });
    },
    view(p) {
      const v = shownView, side = v.sides[p], over = v.phase === "roundOver", q = v.last;
      return { kind:"faces", mark:v.round * 1000 + v.sides[0].asked.length + v.sides[1].asked.length, busy, solo, phase:v.phase, seat:p, current:v.current, actor:G.actor(v), names:[name(0), name(1)], round:v.round, bestOf:v.bestOf, scores:v.scores,
        secret:side.secret, photos:v.photos.map((label, id) => ({ name:label, src:GuessWhichPhotos.thumb(photoOf(id)?.src) || "" })),
        flipped:side.flipped, left:[0, 1].map(i => G.standing(v, i).length), asked:side.asked.slice(-6).map(({ text, answer }) => ({ text, answer })), ideas:!busy && p === v.current && v.phase === "ask" ? suggestions(p, 4) : [],
        pending:v.pending, last:q && { side:q.side, text:q.text, answer:q.answer, out:q.out }, hint:!busy && p === v.current ? hint : "", guess:!busy && over ? v.guess : null };
    },
  };

  const doing = action => () => act(action);
  function plate(view, side) {
    const left = G.standing(view, side), turnNow = G.actor(view) === side && !["roundOver", "over"].includes(view.phase);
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
  function controls() {
    if (busy) return "";
    const side = g.current;
    if (g.phase === "pick") return '<div class="gw-line"><p>Tap the face you want ' + (solo ? "the computer" : rival(1 - side)) + " to hunt for." + (solo ? "" : phone(side) ? " Your phone keeps it private." : " Everyone else, look away!") + "</p></div>";
    if (g.phase === "answer") return '<div class="gw-line gw-reply"><p>' + name(1 - side) + ", think of your mystery face. <b>" + safeText(g.pending) + "</b></p>" +
      btn("Yes", doing({ type:"answer", yes:true }), "gw-yes") + btn("No", doing({ type:"answer", yes:false }), "gw-no") + "</div>";
    if (g.phase === "flip") return '<div class="gw-line"><p>' + safeText(g.last.text) + ' <b class="' + (g.last.answer ? "yes" : "no") + '">' + (g.last.answer ? "Yes!" : "No!") + "</b> Knock down everyone it rules out.</p>" +
      btn("Done", doing({ type:"done" }), "primary") + "</div>";
    if (g.phase === "roundOver") return "";
    if (solo && side === 1) return '<div class="gw-line"><p class="gw-think">The computer is thinking<i></i><i></i><i></i></p></div>';
    if (target !== null) return '<div class="gw-line gw-final"><p>Is it <b>' + faceName(target) + "</b>? Right wins the round. Wrong loses it.</p>" +
      btn("Guess " + faceName(target), doing({ type:"guess", face:target }), "primary") + btn("Keep asking", () => { target = null; render(); }) + "</div>";
    return '<div class="gw-ask"><input id="gw-question" maxlength="' + G.LONGEST + '" autocomplete="off" spellcheck="false" aria-label="Your question" placeholder="Type any yes or no question…" value="' + safeText(draft).replace(/"/g, "&quot;") + '">' +
      btn("Ask", () => ask(draft), "primary") + "</div>" + '<p class="gw-hint" role="status">' + (safeText(hint) || "Know who it is? Tap the face to guess.") + '</p><div class="gw-ideas">' +
      suggestions(side, 5).map(text => btn(text, doing({ type:"ask", text }))).join("") + btn("More ideas", () => { shift++; render(); }, "gw-more") + "</div>";
  }
  function headlineText(view) {
    const side = view.current;
    if (view.phase === "pick") return name(side) + (name(side) === "You" ? " choose" : " chooses") + " a mystery face";
    if (view.phase === "answer") return name(1 - side) + ", answer truthfully";
    if (view.phase === "roundOver") return "Round " + view.round + " is over";
    return name(side) === "You" ? "Who is the computer’s mystery face?" : name(side) + (solo ? "’s turn" : ", who is " + rival(1 - side) + "’s mystery face?");
  }
  // Both mystery faces, side by side, once a round is decided.
  function reveal() {
    const { side, face, right, winner } = g.guess;
    return "<p>" + name(side) + " guessed " + faceName(face) + (right ? ". Correct!" : ", and it was " + faceName(g.guess.secret) + ".") + '</p><div class="gw-pair">' + [0, 1].map(i =>
      '<figure class="' + (i === winner ? "won" : "") + '" style="--team:' + facesTeams[i].color + '">' + portrait(g.sides[i].secret) + "<figcaption><small>" + (name(i) === "You" ? "Your" : name(i) + "’s") + " face</small><b>" + faceName(g.sides[i].secret) + "</b></figcaption></figure>").join("") + "</div>";
  }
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
    turn = solo ? 0 : view.phase === "roundOver" ? view.guess.winner : G.actor(view);
    score = g.scores.slice(0, teams);
    if (view.phase === "over") return done();
    const side = solo ? 0 : view.current, team = facesTeams[view.current], board = view.sides[side];
    const live = !busy && (["pick", "flip"].includes(g.phase) || g.phase === "ask" && !(solo && g.current === 1));
    draw('<section class="gw-scene' + (live ? " live" : "") + (target !== null ? " aiming" : "") + '" data-tv style="--team:' + team.color + ";--deep:" + team.deep + '">' +
      '<div class="gw-top">' + plate(view, 0) + '<p class="gw-news" aria-live="polite">' + headlineText(view) + (g.bestOf > 1 ? "<small>Round " + view.round + " · best of " + g.bestOf + "</small>" : "") + "</p>" + plate(view, 1) + "</div>" +
      '<aside class="gw-side">' + mystery(view) + history(view, side) + "</aside>" +
      '<div class="gw-board" role="group" aria-label="' + (solo ? "Your" : name(side) + "’s") + ' board" style="--team:' + facesTeams[side].color + ";--deep:" + facesTeams[side].deep + '">' + Array.from({ length:G.count }, (_, id) =>
        btn('<span class="gw-flip"><span class="gw-front">' + portrait(id) + "<b>" + faceName(id) + '</b></span><span class="gw-back"><b>' + faceName(id) + "</b></span></span>", () => tap(id),
          "gw-card" + (board.flipped[id] ? " down" : "") + (id === target ? " aim" : ""), !live)).join("") + "</div>" +
      '<div class="gw-controls">' + controls() + "</div>" + show +
      (g.phase === "roundOver" && !busy ? '<div class="gw-round"><h2>' + name(g.guess.winner) + (name(g.guess.winner) === "You" ? " take" : " takes") + " the round</h2>" + reveal() + btn("Next round", doing({ type:"next" }), "primary") + "</div>" : "") + "</section>");
    const box = $.querySelector("#gw-question");
    if (box) {
      box.oninput = () => {
        draft = box.value;
        const found = G.understand(draft), note = $.querySelector(".gw-hint");
        note.textContent = !draft.trim() ? "Know who it is? Tap the face to guess." : found && !g.photos.length ? "✓ The board can answer that." :
          solo ? "Keep typing. The computer answers anything you can see." : rival(1 - g.current) + " will answer that one.";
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
    if (!busy && solo && g.current === 1 && g.phase === "ask") {
      const move = () => act(G.ai(g, gameRandom));
      if (calm()) move();
      else later(move, 1100);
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
  if (id >= GuessWhichFaces.count) return;
  GuessWhichFaces.picture(id);
  setTimeout(draw, 20, id + 1);
}, 20, 0);
