// Pure rules for Guess Which, the two-sided face-guessing game.
// A question is free text and the player on the other side answers it, in their own words if they like.
// Only the computer's own answers come from the rules. What the rules know about the picture is used
// to catch a slip by the player answering, and to knock down the right faces afterwards.
globalThis.GamesBoardOdd = (() => {
  const { people, count } = GuessWhichFaces;
  // A match names its pack of faces, and everything about that match is read from that pack.
  const packOf = g => GuessWhichFaces.use(g.pack);
  const understand = GuessWhichQuestions.understand;
  const LONGEST = 60, LINEUP = 4;
  const check = (ok, why) => { if (!ok) throw new RangeError(why); };
  const tidy = text => String(text).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, LONGEST);

  // Photos come first on the board, and the cartoon crowd fills the rest.
  const nameOf = (g, id) => { packOf(g); return g.photos[id] ?? people[id].name; };
  const names = g => people.map((_, id) => nameOf(g, id));
  const actor = g => g.phase === "answer" ? 1 - g.current : g.current;
  const standing = (g, side) => g.sides[side].flipped.flatMap((down, id) => down ? [] : [id]);

  function deal(pickMode, random) {
    const first = Math.floor(random() * count), other = Math.floor(random() * (count - 1));
    const secrets = pickMode === "choose" ? [-1, -1] : [first, other + (other >= first)];
    return secrets.map(secret => ({ secret, flipped:Array(count).fill(false), asked:[] }));
  }
  // The shoot-out: four faces and a fresh mystery face each. Both sides ask one question, then both guess.
  function finish(random) {
    const faces = people.map((_, id) => id);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [faces[i], faces[j]] = [faces[j], faces[i]];
    }
    const lineup = faces.slice(0, LINEUP);
    return { lineup, sides:[0, 1].map(i => ({ secret:lineup[i], flipped:people.map((_, id) => !lineup.includes(id)), asked:[] })) };
  }
  // fair: whoever starts has a turn more, so a right guess by them leaves the rival one last guess.
  // If that is right too, the round is level and a shoot-out decides it.
  function create({ mode = "duel", difficulty = "normal", bestOf = 1, autoFlip = true, pickMode = "deal", photos = [], pack = "crowd", starter = 0, fair = false, random = Math.random } = {}) {
    const solo = mode === "solo";
    GuessWhichFaces.use(photos.length && !solo ? "crowd" : pack);
    return { mode:solo ? "solo" : "duel", teams:solo ? 1 : 2, difficulty, bestOf, autoFlip, pickMode, photos:solo ? [] : photos.map(name => tidy(name) || "Photo").slice(0, count), ...(GuessWhichFaces.pack === "crowd" ? {} : { pack:GuessWhichFaces.pack }),
      round:1, starter, current:pickMode === "choose" ? 0 : starter, phase:pickMode === "choose" ? "pick" : "ask", scores:[0, 0], sides:deal(pickMode, random),
      pending:null, last:null, guess:null, winner:-1, ...(fair ? { fair:true, reply:null, lineup:null, finishes:0 } : {}) };
  }

  // Everyone still standing on `side`'s board that a truthful answer rules out.
  const ruledOut = (g, side, yes, answer) => standing(g, side).filter(id => yes.includes(id) !== answer);

  // What the rules can tell from the pictures. Nothing at all about people in photos.
  const known = (g, text) => { packOf(g); return g.photos.length ? null : understand(text); };
  // The answer to the question on the table that the rival's own picture gives, or null when it cannot say.
  const truth = g => known(g, g.pending)?.yes.includes(g.sides[1 - g.current].secret) ?? null;
  const slipped = (g, yes) => truth(g) !== null && truth(g) !== yes;

  function apply(state, action, random = Math.random) {
    const g = structuredClone(state), events = [], me = g.current, side = g.sides[me];
    const face = id => check(Number.isInteger(id) && id >= 0 && id < count, "Unknown face");
    const during = phase => check(g.phase === phase, "Not now");
    const pass = () => { g.current = 1 - me; g.phase = "ask"; g.pending = null; };
    function settle(text, answer, yes, by = "rival", said = "") {
      const out = yes ? ruledOut(g, me, yes, answer) : [];
      side.asked.push({ text, answer, yes });
      g.last = { side:me, text, answer, out:out.length, by, said };
      events.push({ type:"ask", side:me, text, answer, said });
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
      check(!g.reply && !(g.lineup && side.asked.length), "Tap a face to guess");
      const text = tidy(action.text), found = known(g, text);
      check(text, "Type a question first");
      check(!found || found.guess === undefined, "Naming a face is a guess");
      if (g.mode === "solo" && me === 0) {
        check(found, "The computer cannot tell that from a picture");
        settle(text, found.yes.includes(g.sides[1].secret), found.yes, "rules");
      } else {
        g.pending = text;
        g.phase = "answer";
        events.push({ type:"query", side:me, text });
      }
    } else if (action.type === "answer") {
      during("answer");
      const yes = !!action.yes, found = known(g, g.pending), slip = slipped(g, yes);
      check(!slip || g.mode !== "solo", "Take another look at your mystery face");
      settle(g.pending, yes, slip || !found ? null : found.yes, "rival", tidy(action.said ?? ""));
    } else if (action.type === "toggle") {
      during("flip");
      face(action.face);
      check(!g.lineup || g.lineup.includes(action.face), "They are not in the shoot-out");
      side.flipped[action.face] = !side.flipped[action.face];
    } else if (action.type === "done") {
      during("flip");
      pass();
    } else if (action.type === "guess") {
      during("ask");
      face(action.face);
      check(!g.lineup || g.lineup.includes(action.face), "They are not in the shoot-out");
      check(!g.lineup || side.asked.length, "Ask your question first");
      const secret = g.sides[1 - me].secret, right = action.face === secret, winner = right ? me : 1 - me;
      if (g.lineup ? !g.reply || g.reply.right === right : g.fair && right && (g.reply || me === g.starter)) {
        events.push({ type:"guess", side:me, face:action.face, secret, right, winner:-1 });
        if (g.reply) g.phase = "level";
        else {
          g.reply = { side:me, face:action.face, right };
          pass();
        }
        return { state:g, events };
      }
      g.scores[winner]++;
      g.guess = { side:me, face:action.face, secret, right, winner };
      g.phase = g.scores[winner] > g.bestOf / 2 ? "over" : "roundOver";
      if (g.phase === "over") g.winner = winner;
      events.push({ type:"guess", ...g.guess });
    } else if (action.type === "next" && g.phase === "level") {
      g.starter = 1 - g.starter;
      Object.assign(g, finish(random), { finishes:g.finishes + 1, reply:null, last:null, phase:"ask", current:g.starter });
    } else if (action.type === "next") {
      during("roundOver");
      g.round++;
      g.starter = 1 - g.starter;
      g.sides = deal(g.pickMode, random);
      g.phase = g.pickMode === "choose" ? "pick" : "ask";
      g.current = g.phase === "pick" ? 0 : g.starter;
      g.last = g.guess = null;
      if (g.fair) g.reply = g.lineup = null;
    } else check(false, "Unknown move");
    return { state:g, events };
  }

  // Faces that fit every answer the rules have given this side.
  const fits = (g, side) => standing(g, side).filter(id => g.sides[side].asked.every(q => !q.yes || q.yes.includes(id) === q.answer));

  function ai(g, random = Math.random) {
    if (g.phase === "answer") return { type:"answer", yes:truth(g) ?? random() < .5 };
    const left = fits(g, g.current), any = list => list[Math.floor(random() * list.length)];
    if (g.lineup ? g.sides[g.current].asked.length : g.reply || left.length === 1 || g.difficulty === "easy" && left.length < 4 && random() < .3) return { type:"guess", face:any(left) };
    packOf(g);
    const ideas = GuessWhichQuestions.ideas, useful = ideas.map(text => {
      const yes = understand(text).yes.filter(id => left.includes(id)).length;
      return { text, yes, gap:Math.abs(yes - left.length / 2) };
    }).filter(q => q.yes > 0 && q.yes < left.length).sort((a, b) => a.gap - b.gap);
    if (!useful.length && g.lineup) return { type:"ask", text:ideas[0] };
    if (!useful.length) return { type:"guess", face:any(left) };
    const pool = g.difficulty === "hard" ? useful.filter(q => q.gap === useful[0].gap) : g.difficulty === "easy" ? useful : useful.slice(0, 5);
    return { type:"ask", text:any(pool).text };
  }

  function valid(g, teams) {
    const facesIn = list => Array.isArray(list) && list.length === LINEUP && new Set(list).size === LINEUP && list.every(id => whole(id, 0, count - 1));
    const text = (x, longest) => typeof x === "string" && x.length <= longest && !/[<>]/.test(x), bit = n => n === 0 || n === 1;
    const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
    try {
      return ["solo","duel"].includes(g.mode) && (g.pack === undefined || g.pack === "wacky" && !g.photos.length) && g.teams === (g.mode === "solo" ? 1 : 2) && (teams === undefined || teams === g.teams) &&
        ["easy","normal","hard"].includes(g.difficulty) && [1, 3, 5].includes(g.bestOf) && typeof g.autoFlip === "boolean" && ["deal","choose"].includes(g.pickMode) &&
        Array.isArray(g.photos) && g.photos.length <= count && g.photos.every(name => text(name, LONGEST)) && (g.mode === "duel" || !g.photos.length) &&
        whole(g.round, 1, g.bestOf) && bit(g.starter) && bit(g.current) && ["pick","ask","answer","flip","level","roundOver","over"].includes(g.phase) &&
        (g.fair === undefined ? g.phase !== "level" && !g.reply && !g.lineup : g.fair === true && whole(g.finishes, 0, 1000) &&
          (g.reply === null ? g.phase !== "level" : bit(g.reply.side) && whole(g.reply.face, 0, count - 1) && (g.reply.right === true || g.reply.right === false && g.lineup !== null) && g.reply.right === (g.reply.face === g.sides[1 - g.reply.side].secret) && ["ask","level","roundOver","over"].includes(g.phase)) &&
          (g.lineup === null || facesIn(g.lineup) && g.sides.every(side => g.lineup.includes(side.secret) && side.flipped.every((down, id) => down || g.lineup.includes(id))))) &&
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
  return { create, apply, ai, valid, actor, slipped, nameOf, names, standing, fits, understand, get ideas() { return GuessWhichQuestions.ideas; }, count, LONGEST };
})();
