// The Guess Which phone screen: your secret face, a box for any question, and a small board of your own.
// phone.html loads this with the faces and the question rules when a match starts.
const facesPhone = (() => {
  const { people, picture, count } = GuessWhichFaces, { understand, named } = GuessWhichQuestions, LONGEST = 60, { meant, ALOUD } = GuessWhichQuestions;
  const root = make("div", "faces");
  let d, key = "", draft = "", said = "", target = null, sent = false, hidden = false, heard = "";
  const nameOf = id => d.photos[id]?.name ?? people[id].name;
  const mine = () => d.actor === d.seat && !d.guess && d.phase !== "level";
  const mustGuess = () => d.phase === "ask" && (!!d.reply || d.finish && d.asked.length > 0);
  const other = () => d.names[1 - d.seat];

  function order(kind, ...values) {
    if (sent) return;
    // Knocking faces down is quick work, so only the other orders wait for the TV.
    sent = kind !== "toggle";
    if (sent) root.querySelectorAll("button").forEach(b => b.disabled = true);
    buzz(20);
    send(kind, [d.mark, ...values]);
    const was = key;
    if (sent) setTimeout(() => { if (key === was) { sent = false; draw(); } }, 2500);
  }
  function button(label, className, tapped) {
    const b = make("button", className, label);
    b.onclick = tapped;
    return b;
  }
  function portrait(id) {
    const photo = d.photos[id];
    if (photo && !photo.src) return make("i", "initial", photo.name[0]);
    const img = make("img");
    img.src = photo ? photo.src : picture(id);
    img.alt = "";
    return img;
  }
  function ask(text) {
    const typed = text.replace(/[<>]/g, "").trim();
    if (!typed) return;
    const chosen = d.photos.length
      ? named(typed, people.map((_, id) => nameOf(id)))
      : (understand(typed)?.guess ?? -1);
    if (chosen >= 0) {
      target = chosen;
      draft = "";
      return draw();
    }
    draft = "";
    order("ask", ...Array.from(typed.slice(0, LONGEST), c => c.codePointAt(0)));
  }

  const note = text => !text.trim() ? d.finish ? "One question, then one guess. Make it count." : "Know who it is? Tap the face to guess." : d.solo ? understand(text) ? "✓ The computer can see that." : "Keep typing. Ask about anything you can see." : other() + " will answer.";
  function asking() {
    const form = make("form"), box = make("input"), hint = make("p", "hint", d.hint || note(draft));
    Object.assign(box, { value:draft, maxLength:LONGEST, placeholder:"Type any yes or no question…", autocomplete:"off", enterKeyHint:"send" });
    box.setAttribute("aria-label", "Your question");
    box.oninput = () => { draft = box.value; hint.textContent = note(draft); };
    form.onsubmit = e => { e.preventDefault(); ask(box.value); };
    form.append(box, make("button", "primary", "Ask"));
    return [form, hint, make("div", "ideas", ...(d.solo ? [] : [button("🗣 I’ll say it out loud", "aloud", () => ask(ALOUD))]), ...d.ideas.map(text => button(text, "", () => ask(text))))];
  }
  // Answer with a big button, or in your own words. The words are read out on the TV.
  function answering() {
    const form = make("form"), box = make("input"), hint = make("p", "hint", d.hint || "Your words show on the TV.");
    const points = () => Array.from(box.value.replace(/[<>]/g, "").trim().slice(0, LONGEST), c => c.codePointAt(0));
    const reply = yes => { said = box.value; order("answer", yes ? 1 : 0, ...points()); };
    Object.assign(box, { value:said, maxLength:LONGEST, placeholder:"…or type it your way", autocomplete:"off", enterKeyHint:"send" });
    box.setAttribute("aria-label", "Your answer");
    box.oninput = () => { said = box.value; };
    form.onsubmit = e => {
      e.preventDefault();
      const yes = meant(box.value);
      if (yes === null) hint.textContent = "Start with yes or no, or tap a button.";
      else reply(yes);
    };
    form.append(box, make("button", "primary", "Send"));
    return [make("p", "", "Look at your mystery face and tell the truth."), make("div", "pair answer", button("Yes", "yes", () => reply(true)), button("No", "no", () => reply(false))), form, hint];
  }
  // The heading, and what can be done about it.
  function page() {
    if (d.busy) return ["Watch the TV!", []];
    if (d.guess) return [d.names[d.guess.winner] + (d.names[d.guess.winner] === "You" ? " take" : " takes") + " the round",
      [make("p", "", d.names[d.guess.side] + " guessed " + nameOf(d.guess.face) + (d.guess.right ? ". Correct!" : ". It was " + nameOf(d.guess.secret) + ".")), ...(d.pack ? [make("p", "", "“" + people[d.guess.secret].says + "”")] : []), button("Next round", "primary", () => order("next"))]];
    if (d.phase === "level") return ["You both " + (d.reply.right ? "got it!" : "missed!"), [make("p", "", "Shoot-out: four faces, one question and one guess each."), button("Shoot-out", "primary", () => order("next"))]];
    if (d.phase === "pick") return mine() ? ["Choose your mystery face", [make("p", "", other() + " will try to find them. Tap a face below.")]] : [d.names[d.current] + " is choosing", []];
    if (!mine()) return [d.phase === "answer" ? other() + " is answering" : d.solo ? "The computer is thinking" : other() + "’s turn", []];
    if (d.phase === "answer") return [d.pending === ALOUD ? other() + " asked out loud" : d.pending, answering()];
    if (d.phase === "flip") return [(d.last.answer ? "Yes! " : "No! ") + "Knock them down", [make("p", "", d.last.text + " Tap everyone it rules out."), button("Done", "primary", () => order("done"))]];
    if (target !== null) return ["Is it " + nameOf(target) + "?", [make("p", "", d.flipped[target] ? "Careful! " + nameOf(target) + " is already ruled out. A wrong guess loses the round." : d.finish ? "One guess each. If only one side is right, they win the round." : d.reply ? "Right makes it level. Wrong loses the round." : "Wrong loses the round."),
      make("div", "pair", button(mustGuess() ? "Pick another" : "Keep asking", "", () => { target = null; draw(); }), button("Guess " + nameOf(target), "primary", () => order("guess", target)))]];
    if (mustGuess()) return d.finish ? ["Your one guess!", [make("p", "", (d.reply ? other() + (d.reply.right ? " got it right. " : " missed. ") : "") + "Tap a face.")]] :
      ["One last guess!", [make("p", "", other() + " got it right. Tap a face to draw level.")]];
    return [d.finish ? "Shoot-out · one question" : "Your turn", asking()];
  }
  function secret() {
    if (d.secret < 0) return [];
    const card = make("div", "secret" + (hidden ? " shut" : ""), hidden ? make("i", "initial", "?") : portrait(d.secret),
      make("div", "", make("small", "", "Your mystery face"), make("b", "", hidden ? "Hidden" : nameOf(d.secret))));
    const cover = button(hidden ? "Show" : "Hide", "", () => { hidden = !hidden; draw(); });
    cover.setAttribute("aria-label", (hidden ? "Show" : "Hide") + " your mystery face");
    card.append(cover);
    return [card];
  }
  function board() {
    const live = mine() && !d.busy && ["pick", "ask", "flip"].includes(d.phase);
    return make("div", "crowd", ...Array.from({ length:count }, (_, id) => {
      const down = d.flipped[id], b = button("", (down ? "down" : "") + (id === target ? " aim" : ""), () => {
        if (d.phase === "pick") return order("pick", id);
        if (d.phase === "flip") {
          d.flipped[id] = !d.flipped[id];
          b.classList.toggle("down");
          return order("toggle", id);
        }
        if (d.finish && (down || !mustGuess())) return;
        target = target === id ? null : id;
        draw();
        root.scrollIntoView({ block:"start", behavior:"smooth" });
      });
      b.replaceChildren(portrait(id), make("span", "", nameOf(id)));
      b.setAttribute("aria-label", nameOf(id) + (down ? ", ruled out" : ""));
      b.disabled = !live;
      return b;
    }));
  }
  function draw() {
    const [title, moves] = page(), typing = root.contains(document.activeElement) && document.activeElement.matches("input");
    root.classList.toggle("mine", mine() && !d.busy);
    root.replaceChildren(make("h2", "", title), make("div", "moves", ...moves), ...secret(),
      make("div", "label", "Your board · " + d.flipped.filter(down => !down).length + " left · " + other() + " " + d.left[1 - d.seat] + " left"), board(),
      ...(d.asked.length ? [make("div", "label", "You asked"), make("ol", "", ...[...d.asked].reverse().map(q =>
        make("li", "", make("span", "", q.text), make("b", q.answer ? "yes" : "no", q.answer ? "Yes" : "No"))))] : []));
    const box = root.querySelector("form input");
    if (typing && box) {
      box.focus({ preventScroll:true });
      box.setSelectionRange(box.value.length, box.value.length);
    }
  }
  function flash(big, small, good) {
    document.querySelector(".faces-flash")?.remove();
    const node = make("div", "faces-flash " + (good ? "yes" : "no"), make("span", "", small), make("strong", "", big));
    document.body.append(node);
    setTimeout(() => node.remove(), 1800);
  }
  return {
    root,
    show(next) {
      const fresh = JSON.stringify(next), before = d;
      // The page is left alone when nothing changed, so typing is never interrupted.
      if (fresh === key) return;
      key = fresh;
      sent = false;
      d = next;
      GuessWhichFaces.use(d.pack);
      if (before?.mark !== d.mark || d.phase !== "ask") target = null;
      if (d.phase !== "answer") said = "";
      const news = d.last && d.mark + d.last.text;
      if (before && news && news !== heard && d.last.side === d.seat) {
        flash(d.last.answer ? "YES!" : "NO!", d.last.said ? "“" + d.last.said + "”" : d.last.text, d.last.answer);
        buzz(d.last.answer ? [40,40,90] : 90);
      } else if (before && mine() && !d.busy && (before.actor !== d.actor || before.busy)) buzz(35);
      heard = news || heard;
      draw();
    },
  };
})();
