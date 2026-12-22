// Pure rules for Guess Which, the two-sided face-guessing game.
// A question is free text. When the cartoon crowd can answer it, the rules do so truthfully. Otherwise,
// and always when a team plays with its own photos, the rival answers yes or no.
globalThis.GamesBoardOdd = (() => {
  const { people, count } = GuessWhichFaces, { understand, ideas } = GuessWhichQuestions;
  const LONGEST = 60;
  const check = (ok, why) => { if (!ok) throw new RangeError(why); };
  const tidy = text => String(text).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, LONGEST);

  // Photos come first on the board, and the cartoon crowd fills the rest.
  const nameOf = (g, id) => g.photos[id] ?? people[id].name;
  const names = g => people.map((_, id) => nameOf(g, id));
  const actor = g => g.phase === "answer" ? 1 - g.current : g.current;
  const standing = (g, side) => g.sides[side].flipped.flatMap((down, id) => down ? [] : [id]);

  function deal(pickMode, random) {
    const first = Math.floor(random() * count), other = Math.floor(random() * (count - 1));
    const secrets = pickMode === "choose" ? [-1, -1] : [first, other + (other >= first)];
    return secrets.map(secret => ({ secret, flipped:Array(count).fill(false), asked:[] }));
  }
  function create({ mode = "duel", difficulty = "normal", bestOf = 1, autoFlip = true, pickMode = "deal", photos = [], starter = 0, random = Math.random } = {}) {
    const solo = mode === "solo";
    return { mode:solo ? "solo" : "duel", teams:solo ? 1 : 2, difficulty, bestOf, autoFlip, pickMode, photos:solo ? [] : photos.map(name => tidy(name) || "Photo").slice(0, count),
      round:1, starter, current:pickMode === "choose" ? 0 : starter, phase:pickMode === "choose" ? "pick" : "ask", scores:[0, 0], sides:deal(pickMode, random),
      pending:null, last:null, guess:null, winner:-1 };
  }

  // Everyone still standing on `side`'s board that a truthful answer rules out.
  const ruledOut = (g, side, yes, answer) => standing(g, side).filter(id => yes.includes(id) !== answer);

  function apply(state, action, random = Math.random) {
    const g = structuredClone(state), events = [], me = g.current, side = g.sides[me];
    const face = id => check(Number.isInteger(id) && id >= 0 && id < count, "Unknown face");
    const during = phase => check(g.phase === phase, "Not now");
    const pass = () => { g.current = 1 - me; g.phase = "ask"; g.pending = null; };
    function settle(text, answer, yes) {
      const out = yes ? ruledOut(g, me, yes, answer) : [];
      side.asked.push({ text, answer, yes });
      g.last = { side:me, text, answer, out:out.length, by:yes ? "rules" : "rival" };
      events.push({ type:"ask", side:me, text, answer });
      if (yes && (g.autoFlip || g.mode === "solo" && me === 1)) {
        out.forEach(id => { side.flipped[id] = true; });
        if (out.length) events.push({ type:"flip", side:me, ids:out });
        pass();
      } else {
        g.phase = "flip";
        g.pending = null;
      }
    }

    if (action.type === "pick") {
      during("pick");
      face(action.face);
      side.secret = action.face;
      if (g.mode === "solo") g.sides[1].secret = (action.face + 1 + Math.floor(random() * (count - 1))) % count;
      if (g.sides.every(s => s.secret >= 0)) {
        g.phase = "ask";
        g.current = g.starter;
      } else g.current = 1 - me;
    } else if (action.type === "ask") {
      during("ask");
      const text = tidy(action.text), found = g.photos.length ? null : understand(text);
      check(text, "Type a question first");
      check(!found || found.guess === undefined, "Naming a face is a guess");
      if (found) settle(text, found.yes.includes(g.sides[1 - me].secret), found.yes);
      else {
        check(g.mode !== "solo", "The computer cannot tell that from a picture");
        g.pending = text;
        g.phase = "answer";
        events.push({ type:"query", side:me, text });
      }
    } else if (action.type === "answer") {
      during("answer");
      settle(g.pending, !!action.yes, null);
    } else if (action.type === "toggle") {
      during("flip");
      face(action.face);
      side.flipped[action.face] = !side.flipped[action.face];
    } else if (action.type === "done") {
      during("flip");
      pass();
    } else if (action.type === "guess") {
      during("ask");
      face(action.face);
      const secret = g.sides[1 - me].secret, right = action.face === secret, winner = right ? me : 1 - me;
      g.scores[winner]++;
      g.guess = { side:me, face:action.face, secret, right, winner };
      g.phase = g.scores[winner] > g.bestOf / 2 ? "over" : "roundOver";
      if (g.phase === "over") g.winner = winner;
      events.push({ type:"guess", ...g.guess });
    } else if (action.type === "next") {
      during("roundOver");
      g.round++;
      g.starter = 1 - g.starter;
      g.sides = deal(g.pickMode, random);
      g.phase = g.pickMode === "choose" ? "pick" : "ask";
      g.current = g.phase === "pick" ? 0 : g.starter;
      g.last = g.guess = null;
    } else check(false, "Unknown move");
    return { state:g, events };
  }

  // Faces that fit every answer the rules have given this side.
  const fits = (g, side) => standing(g, side).filter(id => g.sides[side].asked.every(q => !q.yes || q.yes.includes(id) === q.answer));

  function ai(g, random = Math.random) {
    const left = fits(g, g.current), any = list => list[Math.floor(random() * list.length)];
    if (left.length === 1 || g.difficulty === "easy" && left.length < 4 && random() < .3) return { type:"guess", face:any(left) };
    const useful = ideas.map(text => {
      const yes = understand(text).yes.filter(id => left.includes(id)).length;
      return { text, yes, gap:Math.abs(yes - left.length / 2) };
    }).filter(q => q.yes > 0 && q.yes < left.length).sort((a, b) => a.gap - b.gap);
    if (!useful.length) return { type:"guess", face:any(left) };
    const pool = g.difficulty === "hard" ? useful.filter(q => q.gap === useful[0].gap) : g.difficulty === "easy" ? useful : useful.slice(0, 5);
    return { type:"ask", text:any(pool).text };
  }

  function valid(g, teams) {
    const text = (x, longest) => typeof x === "string" && x.length <= longest && !/[<>]/.test(x), bit = n => n === 0 || n === 1;
    const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
    try {
      return ["solo","duel"].includes(g.mode) && g.teams === (g.mode === "solo" ? 1 : 2) && (teams === undefined || teams === g.teams) &&
        ["easy","normal","hard"].includes(g.difficulty) && [1, 3, 5].includes(g.bestOf) && typeof g.autoFlip === "boolean" && ["deal","choose"].includes(g.pickMode) &&
        Array.isArray(g.photos) && g.photos.length <= count && g.photos.every(name => text(name, LONGEST)) && (g.mode === "duel" || !g.photos.length) &&
        whole(g.round, 1, g.bestOf) && bit(g.starter) && bit(g.current) && ["pick","ask","answer","flip","roundOver","over"].includes(g.phase) &&
        g.scores.length === 2 && g.scores.every(n => whole(n, 0, g.bestOf)) && (g.phase === "over") === (g.winner !== -1) && whole(g.winner, -1, 1) &&
        (g.phase === "answer") === text(g.pending, LONGEST) &&
        g.sides.length === 2 && g.sides.every((side, i) => whole(side.secret, g.phase === "pick" ? -1 : 0, count - 1) &&
          side.flipped.length === count && side.flipped.every(down => typeof down === "boolean") && Array.isArray(side.asked) &&
          // Answers given by the rules must still be true of the rival's face.
          side.asked.every(q => text(q.text, LONGEST) && typeof q.answer === "boolean" && (q.yes === null ||
            q.yes.every(id => whole(id, 0, count - 1)) && q.yes.includes(g.sides[1 - i].secret) === q.answer)));
    } catch {
      return false;
    }
  }
  return { create, apply, ai, valid, actor, nameOf, names, standing, fits, understand, ideas, count, LONGEST };
})();
