// The rules of Mafia. State is plain data, and the caller supplies the randomness.
// Nothing here is safe to show: view() is the only thing a phone or the TV may read a secret from.
globalThis.GamesBoardMafia = (() => {
  const MIN = 5, MAX = 10, NOBODY = 99;
  const ROLES = {
    mafia:{ name:"Mafia", side:"mafia", about:"Each night, agree on someone to get rid of. By day, act innocent." },
    detective:{ name:"Detective", side:"town", about:"Each night, look into one player and learn whether they are Mafia." },
    doctor:{ name:"Doctor", side:"town", about:"Each night, protect one player, even yourself. Never the same one twice in a row." },
    jester:{ name:"Jester", side:"jester", about:"You win alone if the town votes you out." },
    villager:{ name:"Villager", side:"town", about:"You have no special power. Work out who the Mafia are and vote them out." },
  };
  const between = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const check = ok => { if (!ok) throw new RangeError("Illegal Mafia action"); };
  const blank = g => g.roles.map(() => null);
  const living = g => g.alive.flatMap((ok, i) => ok ? [i] : []);
  const mafiaFor = n => n > 7 ? 2 : 1;
  const mates = (g, p) => g.roles[p] === "mafia" ? g.roles.flatMap((r, i) => r === "mafia" && i !== p ? [i] : []) : [];

  function create(n, { jester = false, reveal = true } = {}, random = Math.random) {
    check(between(n, MIN, MAX));
    const roles = [...Array(mafiaFor(n)).fill("mafia"), "detective", "doctor", ...(jester ? ["jester"] : [])];
    while (roles.length < n) roles.push("villager");
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [roles[i], roles[j]] = [roles[j], roles[i]];
    }
    return { phase:"roles", night:1, rules:{ jester:!!jester, reveal:!!reveal }, roles, alive:roles.map(() => true),
      ready:roles.map(() => false), picks:roles.map(() => null), order:[], points:roles.map(() => null), votes:roles.map(() => null),
      saved:null, checks:[], claims:[], out:[], ballots:[], ghosts:roles.map(() => 0), last:null, winner:null };
  }
  // Who has won, if anyone. The Mafia need only be as many as everyone else.
  function victor(g) {
    const left = living(g), bad = left.filter(i => g.roles[i] === "mafia").length;
    return !bad ? "town" : bad * 2 >= left.length ? "mafia" : null;
  }
  const winners = g => g.roles.flatMap((r, i) => ROLES[r].side === g.winner ? [i] : []);
  // The people a player may choose now. A ghost guesses who the Mafia will visit.
  function targets(g, p) {
    const left = living(g);
    if (g.phase === "vote" || g.phase === "day") return g.alive[p] ? left.filter(i => i !== p) : [];
    if (g.phase !== "night") return [];
    if (!g.alive[p]) return left.filter(i => g.roles[i] !== "mafia");
    if (g.roles[p] === "mafia") return left.filter(i => g.roles[i] !== "mafia");
    if (g.roles[p] === "doctor") return left.filter(i => i !== g.saved);
    return left.filter(i => i !== p);
  }
  // A choice is final, except that the Mafia may change theirs to agree with each other.
  const mayPick = (g, p) => g.phase === "night" && (g.picks[p] === null || g.alive[p] && g.roles[p] === "mafia");
  const waiting = g => g.phase === "roles" ? g.ready.flatMap((ok, i) => ok ? [] : [i]) :
    ["night","vote"].includes(g.phase) ? living(g).filter(i => (g.phase === "night" ? g.picks : g.votes)[i] === null) : [];
  function leave(g, seat, how) {
    g.alive[seat] = false;
    g.out.push({ seat, how, night:g.night });
  }
  function dawn(g) {
    const of = role => living(g).filter(i => g.roles[i] === role), doctor = of("doctor")[0], detective = of("detective")[0];
    // If the Mafia differ, whoever chose last decides.
    const hit = g.order.filter(i => g.roles[i] === "mafia" && g.alive[i]).map(i => g.picks[i]).at(-1) ?? null;
    const guard = doctor === undefined ? null : g.picks[doctor], safe = hit !== null && hit === guard;
    if (detective !== undefined && g.picks[detective] !== null) g.checks.push({ night:g.night, seat:g.picks[detective], mafia:g.roles[g.picks[detective]] === "mafia" });
    g.ghosts = g.ghosts.map((n, i) => !g.alive[i] && hit !== null && g.picks[i] === hit ? n + 1 : n);
    g.saved = guard;
    g.last = { type:"dawn", hit:safe ? null : hit, safe };
    if (hit !== null && !safe) leave(g, hit, "night");
    g.winner = victor(g);
    g.phase = "morning";
    g.points = blank(g);
  }
  function tally(g) {
    const count = g.roles.map((_, i) => g.votes.filter(v => v === i).length), none = g.votes.filter(v => v === NOBODY).length, most = Math.max(...count);
    const top = count.flatMap((n, i) => n === most && n > 0 ? [i] : []), out = top.length === 1 && most > none ? top[0] : null;
    g.ballots.push({ night:g.night, votes:[...g.votes], out });
    g.last = { type:"verdict", out, count, none, votes:[...g.votes] };
    if (out !== null) leave(g, out, "vote");
    g.winner = out !== null && g.roles[out] === "jester" ? "jester" : victor(g);
    g.phase = "verdict";
  }
  function apply(state, action) {
    const g = structuredClone(state), { type, seat, target } = action;
    check(g.phase !== "over");
    if (type === "ready") {
      check(between(seat, 0, g.roles.length - 1) && ["roles","day"].includes(g.phase) && g.alive[seat]);
      g.ready[seat] = g.phase === "roles" || !g.ready[seat];
      if (g.phase === "roles" && g.ready.every(Boolean)) g.phase = "night";
    } else if (type === "pick") {
      check(between(seat, 0, g.roles.length - 1) && mayPick(g, seat) && targets(g, seat).includes(target));
      g.picks[seat] = target;
      g.order = [...g.order.filter(i => i !== seat), seat];
      if (!waiting(g).length) dawn(g);
    } else if (type === "point") {
      // Fingers may move as often as people like while they talk.
      check(g.phase === "day" && targets(g, seat).includes(target));
      g.points[seat] = g.points[seat] === target ? null : target;
    } else if (type === "claim") {
      // A computer detective tells the town what it found.
      check(g.phase === "day" && g.alive[seat] && g.roles[seat] === "detective" && g.checks.length > 0);
      const found = g.checks.filter(c => g.alive[c.seat]).findLast(c => c.mafia) || g.checks.at(-1);
      g.claims.push({ from:seat, seat:found.seat, mafia:found.mafia, night:g.night });
    } else if (type === "vote") {
      check(g.phase === "vote" && g.alive[seat] && g.votes[seat] === null && (target === NOBODY || targets(g, seat).includes(target)));
      g.votes[seat] = target;
      if (!waiting(g).length) tally(g);
    } else if (type === "skip") {
      // The table does not wait for ever for someone who has wandered off.
      check(["roles","night","vote"].includes(g.phase));
      if (g.phase === "roles") g.phase = "night";
      else if (g.phase === "night") dawn(g);
      else { g.votes = g.votes.map((v, i) => g.alive[i] ? v ?? NOBODY : null); tally(g); }
    } else if (type === "call") {
      check(g.phase === "day");
      g.phase = "vote";
      g.votes = blank(g);
    } else if (type === "next") {
      check(["morning","verdict"].includes(g.phase));
      if (g.winner) g.phase = "over";
      else if (g.phase === "morning") {
        g.phase = "day";
        g.ready = g.ready.map(() => false);
      } else {
        g.phase = "night";
        g.night++;
        g.picks = blank(g);
        g.order = [];
      }
    } else check(false);
    return g;
  }

  // How guilty everyone looks to one computer player, from what it could honestly know.
  function suspicion(g, p, random) {
    const mine = g.roles[p] === "detective" ? g.checks : [];
    return g.roles.map((_, i) => {
      let n = random() * .9;
      for (const c of mine) if (c.seat === i) n += c.mafia ? 20 : -20;
      for (const c of g.claims) if (c.seat === i && g.alive[c.from]) n += c.mafia ? 5 : -3;
      if (g.claims.some(c => c.from === i)) n -= 3;
      n += g.points.filter((t, who) => t === i && who !== p && g.alive[who]).length * .4;
      if (g.rules.reveal) for (const b of g.ballots) {
        const v = b.votes[i];
        if (v === null || v === NOBODY || g.alive[v]) continue;
        n += g.roles[v] === "mafia" ? -.9 : .35;
      }
      return n;
    });
  }
  const most = (list, score) => list.reduce((best, i) => best === null || score[i] > score[best] ? i : best, null);
  function ai(g, p, random = Math.random) {
    const list = targets(g, p), role = g.roles[p], any = () => list[Math.floor(random() * list.length)], score = suspicion(g, p, random);
    if (g.phase === "roles") return { type:"ready", seat:p };
    if (g.phase === "night") {
      let target = null;
      const known = g.claims.map(c => c.from).filter(i => list.includes(i));
      if (!g.alive[p]) target = any();
      else if (role === "mafia") {
        // Follow a partner who has chosen. Otherwise silence whoever knows too much.
        target = mates(g, p).filter(i => g.alive[i] && g.picks[i] !== null).map(i => g.picks[i])[0] ?? (known.length && random() < .7 ? known[0] : any());
      } else if (role === "doctor") target = known.length ? known[0] : random() < .3 && list.includes(p) ? p : any();
      else if (role === "detective") {
        const fresh = list.filter(i => !g.checks.some(c => c.seat === i));
        target = most(fresh.length ? fresh : list, score);
      } else target = most(list, score);
      return { type:"pick", seat:p, target };
    }
    if (role === "jester") return { type:g.phase === "day" ? "point" : "vote", seat:p, target:any() };
    // The Mafia never point at each other, unless one of them is already lost.
    const lost = i => g.claims.some(c => c.seat === i && c.mafia && g.alive[c.from]);
    const choice = role === "mafia" ? list.filter(i => !mates(g, p).includes(i) || lost(i)) : list;
    const target = most(choice.length ? choice : list, score);
    if (g.phase === "vote") return { type:"vote", seat:p, target:role !== "mafia" && score[target] < .5 ? NOBODY : target };
    return { type:"point", seat:p, target };
  }
  // A detective speaks up about a guilty player, or once there is a second name to clear.
  const speaks = (g, p) => g.phase === "day" && g.alive[p] && g.roles[p] === "detective" && !g.claims.some(c => c.night === g.night) &&
    (g.checks.some(c => c.mafia && g.alive[c.seat]) || g.checks.length > 2 && g.checks.length > g.claims.length);

  // Everything one seat may know. Pass null for the TV, which knows only what everyone knows.
  function view(g, p) {
    const role = p === null ? null : g.roles[p], over = g.phase === "over", ghost = p !== null && !g.alive[p];
    const known = g.roles.map((r, i) => over || ghost || i === p || role === "mafia" && r === "mafia" || !g.alive[i] && g.rules.reveal ? r : null);
    // The Mafia see where their partners are pointing in the dark.
    const partners = role === "mafia" && g.phase === "night" && !ghost ? mates(g, p).filter(i => g.alive[i]).map(i => [i, g.picks[i]]) : [];
    const { phase, night, alive, last, winner, rules, points } = g;
    return { phase, night, alive, last, winner, rules, known, partners, points:phase === "day" ? points : blank(g), out:g.out,
      done:phase === "roles" || phase === "day" ? g.ready : (phase === "night" ? g.picks : phase === "vote" ? g.votes : blank(g)).map(x => x !== null),
      claims:g.claims.filter(c => c.night === night), role, pick:p === null ? null : phase === "vote" ? g.votes[p] : phase === "night" ? g.picks[p] : phase === "day" ? points[p] : null,
      targets:p === null ? [] : targets(g, p), saved:role === "doctor" ? g.saved : null,
      // The detective learns the answer the moment the question is asked.
      checks:role === "detective" ? [...g.checks, ...(phase === "night" && !ghost && g.picks[p] !== null ? [{ night, seat:g.picks[p], mafia:g.roles[g.picks[p]] === "mafia" }] : [])] : [],
      guesses:p === null ? 0 : g.ghosts[p] };
  }
  function valid(g, n) {
    const seat = x => between(x, 0, n - 1), list = (a, ok) => Array.isArray(a) && a.length === n && a.every(ok), flag = x => typeof x === "boolean";
    const maybe = x => x === null || seat(x), vote = x => maybe(x) || x === NOBODY, some = (a, ok) => Array.isArray(a) && a.length <= 60 && a.every(x => x && ok(x));
    if (!g || !between(n, MIN, MAX) || !["roles","night","morning","day","vote","verdict"].includes(g.phase) || !between(g.night, 1, 40)) return false;
    if (!g.rules || !flag(g.rules.jester) || !flag(g.rules.reveal)) return false;
    if (!list(g.roles, r => Object.hasOwn(ROLES, r)) || !list(g.alive, flag) || !list(g.ready, flag) || !list(g.picks, maybe) || !list(g.points, maybe) || !list(g.votes, vote)) return false;
    const has = r => g.roles.filter(x => x === r).length;
    if (has("mafia") !== mafiaFor(n) || has("detective") !== 1 || has("doctor") !== 1 || has("jester") !== +g.rules.jester) return false;
    if (!list(g.ghosts, x => between(x, 0, 40)) || !maybe(g.saved) || !Array.isArray(g.order) || new Set(g.order).size !== g.order.length || !g.order.every(seat)) return false;
    if (!some(g.checks, c => seat(c.seat) && flag(c.mafia) && between(c.night, 1, 40)) || !some(g.claims, c => seat(c.from) && seat(c.seat) && flag(c.mafia) && between(c.night, 1, 40))) return false;
    if (!some(g.out, o => seat(o.seat) && ["night","vote"].includes(o.how) && between(o.night, 1, 40))) return false;
    if (g.out.length !== g.alive.filter(x => !x).length || !g.out.every(o => !g.alive[o.seat])) return false;
    if (!some(g.ballots, b => maybe(b.out) && list(b.votes, vote))) return false;
    if (![null,"town","mafia","jester"].includes(g.winner) || g.winner && !["morning","verdict"].includes(g.phase)) return false;
    if (!g.winner && victor(g)) return false;
    if (["night","vote"].includes(g.phase) && !waiting(g).length) return false;
    const l = g.last;
    if (g.phase === "morning") return !!l && l.type === "dawn" && maybe(l.hit) && flag(l.safe);
    if (g.phase === "verdict") return !!l && l.type === "verdict" && maybe(l.out) && list(l.count, x => between(x, 0, n)) && between(l.none, 0, n) && list(l.votes, vote);
    return true;
  }
  return { MIN, MAX, NOBODY, ROLES, create, apply, ai, speaks, view, valid, living, waiting, targets, mayPick, mates, winners, mafiaFor };
})();
