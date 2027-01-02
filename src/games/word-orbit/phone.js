// The Codewords phone screen. The clue-giver gets the secret key and a place to write the clue, and everyone
// else gets the board to point at. phone.html loads this with the team colours when a match starts.
const wordsPhone = (() => {
  const { teams, roles } = CodewordsData, NUMBERS = ["0","1","2","3","4","5","6","7","8","9","∞"];
  // The notes sit beside the page, so news from the TV never closes the keyboard on somebody writing.
  const main = make("div"), notes = make("details", "notes", make("summary", "", "📝 My notes", make("small", "", "Only on this phone"))), pad = make("textarea");
  const root = make("div", "codewords", main, notes);
  Object.assign(pad, { rows:4, maxLength:1000, placeholder:"Clues, hunches, words to avoid…", spellcheck:false });
  pad.setAttribute("aria-label", "My notes");
  notes.append(pad);
  let d, key = "", sent = false, draft = "", number = 2, target = null, covered = false;
  const style = role => typeof role === "number" ? teams[role] : roles[role === "loss" ? "loss" : "neutral"];
  const can = kind => d.moves.includes(kind) && !sent;
  const side = team => d.teams === 1 ? "Your team" : teams[team].symbol + " " + teams[team].name;

  function order(kind, ...values) {
    if (sent) return;
    sent = true;
    root.querySelectorAll("button").forEach(b => b.disabled = true);
    buzz(20);
    send(kind, [d.step, ...values]);
    const was = key;
    setTimeout(() => { if (key === was) { sent = false; draw(); } }, 2500);
  }
  function button(label, className, tapped, off = false) {
    const b = make("button", className, label);
    b.onclick = tapped;
    b.disabled = off;
    return b;
  }

  // Notes are kept for one board: they survive a locked screen or a reload, and a new match starts clean.
  let noted = "";
  const NOTES = "gamesboard:cw-notes";
  pad.oninput = () => { try { localStorage.setItem(NOTES, JSON.stringify([noted, pad.value])); } catch {} };
  function openNotes() {
    const board = d.board.join("|");
    if (board === noted) return;
    noted = board;
    let kept;
    try { kept = JSON.parse(localStorage.getItem(NOTES)); } catch {}
    pad.value = Array.isArray(kept) && kept[0] === board ? String(kept[1]) : "";
    notes.open = !!pad.value;
  }

  function writing() {
    const form = make("form"), box = make("input"), row = make("div", "numbers");
    Object.assign(box, { value:draft, maxLength:20, placeholder:"One word", autocomplete:"off", autocapitalize:"characters", spellcheck:false, enterKeyHint:"done" });
    box.setAttribute("aria-label", "Your clue");
    box.oninput = () => { draft = box.value; give.disabled = !draft.trim(); };
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "How many words it is for");
    NUMBERS.forEach((label, n) => {
      const b = button(label, "", () => { number = n; row.querySelectorAll("button").forEach((x, i) => x.setAttribute("aria-pressed", i === n)); hint.textContent = about(); });
      b.type = "button";
      b.setAttribute("aria-pressed", n === number);
      if (n === 10) b.setAttribute("aria-label", "No limit");
      row.append(b);
    });
    const about = () => number === 0 ? "None of your words fit this clue. Your team may guess as often as they like." :
      number === 10 ? "Your team may guess as often as they like." : "For " + number + (number === 1 ? " word" : " words") + ". Your team gets " + (number + 1) + " guesses.";
    const hint = make("p", "", about()), give = make("button", "primary", "Give clue");
    give.disabled = !draft.trim();
    form.onsubmit = e => {
      e.preventDefault();
      if (draft.trim()) order("clue", number, ...Array.from(draft.trim(), c => c.codePointAt(0)));
    };
    form.append(box, row, hint, ...(d.error ? [make("p", "problem", d.error)] : []), give);
    return form;
  }
  function lead(label) {
    return make("div", "lead", make("p", "", (d.away ? d.away + " has left the table. " : "") + "One of you sees the secret key and gives the clues. Whoever takes the key stays with it for the whole match."),
      button(label, "primary", () => order("lead"), !can("lead")));
  }
  // The heading, and what can be done about it.
  function page() {
    const mine = d.team === d.current, playing = d.names[d.current];
    if (d.busy) return ["Watch the TV!", []];
    const clue = d.clue && make("div", "clue", make("strong", "", d.clue.word.toUpperCase()), make("b", "", d.clue.number), make("small", "", d.clue.left));
    const take = !d.giver && d.moves.includes("lead") ? [lead("I’ll give the clues")] : [];
    if (!mine) return [playing + (d.several ? " are " : " is ") + (d.phase === "clue" ? "thinking of a clue" : "guessing"), take];
    if (d.phase === "clue") return d.giver === "me" ? ["Give your team a clue", [writing()]] :
      d.giver ? [d.giver + " is thinking of a clue", [make("p", "", "No talking about the board until it arrives.")]] : ["Who gives the clues?", take];
    if (!d.moves.includes("guess")) return ["Your team is guessing", [clue, make("p", "", "Keep a straight face. They tap the words on their own phones.")]];
    return [d.giver === "me" ? "Tap what your team picks" : "Find your agents", [clue, ...take,
      make("div", "pair", target === null ? make("p", "", "Talk it over, then tap a word.") : button("Reveal " + d.board[target], "primary", () => order("guess", target), !can("guess")),
        button("End guessing", "", () => order("stop"), !can("stop")))]];
  }
  function board() {
    const live = d.moves.includes("guess") && !d.busy, own = d.giver === "me" && !covered;
    return make("div", "words" + (own ? " open" : "") + (d.board.length > 25 ? " many" : ""), ...d.board.map((word, i) => {
      const role = d.revealed[i] || own ? d.roles[i] : null, look = role === null ? null : style(role);
      const b = button("", (d.revealed[i] ? "seen" : "") + (target === i ? " aim" : "") + (role === "loss" ? " loss" : ""), () => {
        target = target === i ? null : i;
        draw();
      }, !live || d.revealed[i] || sent);
      b.append(make("span", "", word), ...(look ? [make("i", "", look.symbol)] : []));
      if (look) {
        b.style.setProperty("--role", look.color);
        b.style.setProperty("--ink", look.ink);
      }
      // Long names step down in size, so every card stays the same shape.
      const longest = Math.max(...word.split(/[ -]/).map(part => part.length));
      b.style.setProperty("--fit", Math.min(1, 7.6 / longest).toFixed(2));
      b.setAttribute("aria-label", word + (look ? ", " + (typeof role === "number" ? look.name + " agent" : look.name) : "") + (d.revealed[i] ? ", revealed" : ""));
      b.setAttribute("aria-pressed", target === i);
      return b;
    }));
  }
  // The TV keeps the real time. This counts down between its messages.
  const timer = make("div", "timer");
  timer.setAttribute("role", "timer");
  function tick() {
    if (!d?.clock) return;
    const secs = Math.ceil(Math.max(0, d.clock.paused ? d.clock.left : clockEnds - performance.now()) / 1000);
    timer.textContent = "⏱ " + Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
    timer.classList.toggle("soon", secs <= 10);
  }
  setInterval(() => { if (root.isConnected) tick(); }, 250);
  function draw() {
    const typing = root.contains(document.activeElement) && document.activeElement.matches("input"), [title, moves] = page(), mine = d.team === d.current && !d.busy;
    root.classList.toggle("mine", mine);
    root.style.setProperty("--team", teams[d.team].color);
    const score = make("div", "score", ...d.left.map((left, team) => {
      const chip = make("div", team === d.team ? "us" : "", make("span", "", side(team)), make("b", "", left), make("small", "", "to find"));
      chip.style.setProperty("--role", teams[team].color);
      return chip;
    }));
    const crew = d.giver === "me" ? "You give the clues" : d.giver ? d.giver + " gives the clues" : "";
    tick();
    const status = make("div", "status", make("b", "", "Round " + d.round), ...(d.teams === 2 ? [make("span", "", mine ? "Your team’s turn" : side(d.current) + "’s turn")] : []), ...(d.clock ? [timer] : []));
    status.style.setProperty("--role", teams[d.current].color);
    status.style.setProperty("--ink", teams[d.current].ink);
    main.replaceChildren(status, make("h2", "", title), make("div", "moves", ...moves), score,
      ...(d.giver === "me" ? [button(covered ? "Show the key" : "Hide the key", "cover", () => { covered = !covered; draw(); })] : []), board(),
      make("p", "crew", [d.teams === 1 ? "Round " + d.turn + " of " + d.maxTurns : "You are on " + side(d.team), d.mates.length ? "with " + d.mates.join(" and ") : "", crew].filter(Boolean).join(" · ") + "."),
      ...(d.teams === 2 && !d.mates.length ? [make("p", "crew", "Odd seats play " + side(0) + ". Even seats play " + side(1) + ". Tap Edit to change seat.")] : []));
    const box = root.querySelector("form input");
    if (typing && box) {
      box.focus({ preventScroll:true });
      box.setSelectionRange(draft.length, draft.length);
    }
  }
  return {
    root,
    show(next) {
      const fresh = JSON.stringify({ ...next, clock:!!next.clock }), before = d;
      // The page is left alone when nothing changed, so typing is never interrupted.
      if (fresh === key) {
        d.clock = next.clock;
        return tick();
      }
      key = fresh;
      sent = false;
      d = next;
      openNotes();
      if (before?.step !== d.step) {
        target = null;
        if (d.phase !== "clue" || d.current !== d.team) draft = "";
      }
      const ready = d.moves.some(kind => kind !== "lead"), was = before?.moves.some(kind => kind !== "lead");
      if (before && ready && !was) buzz(35);
      if (d.error && d.error !== before?.error) buzz(90);
      draw();
    },
  };
})();
