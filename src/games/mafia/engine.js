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
  // Roles people add themselves. Each is a name, a side and one power, so any name can be played fairly.
  const SIDES = { town:"The town", mafia:"The Mafia", alone:"On their own" };
  const POWERS = {
    none:{ sides:["town","mafia"], name:"No power", about:"You have no special power." },
    seer:{ sides:["town"], name:"Looks into players", about:"Each night, look into one player and learn whether they are Mafia." },
    guard:{ sides:["town"], name:"Protects players", about:"Each night, protect one player, even yourself. Never the same one twice in a row." },
    loud:{ sides:["town","mafia"], name:"Votes twice", about:"Your vote counts twice. The town may notice when it adds them up." },
    tough:{ sides:["town"], name:"Hard to get", about:"The first time the Mafia come for you, you get away." },
    drag:{ sides:["town"], name:"Goes out with a bang", about:"If the Mafia get you, the player you chose that night leaves with you." },
    hidden:{ sides:["mafia"], name:"Looks innocent", about:"Anyone who looks into you is told you are not Mafia." },
    outed:{ sides:["alone"], name:"Wants to be voted out", about:"You win alone if the town votes you out." },
    last:{ sides:["alone"], name:"Wants to last", about:"You win if you are still in town at the end, whoever else wins." },
  };
  const PRESETS = [
    { name:"Sheriff", side:"town", power:"seer" }, { name:"Bodyguard", side:"town", power:"guard" },
    { name:"Mayor", side:"town", power:"loud" }, { name:"Tough Nut", side:"town", power:"tough" },
    { name:"Firecracker", side:"town", power:"drag" }, { name:"Godparent", side:"mafia", power:"hidden" },
    { name:"Smooth Talker", side:"mafia", power:"loud" }, { name:"Drama Queen", side:"alone", power:"outed" },
    { name:"Stray Cat", side:"alone", power:"last" },
  ];
  // A name goes on the TV as it is, so it may not hold anything a page would read as markup.
  const EXTRAS = 12, NAME = 16;
  const extraOk = e => !!e && typeof e.name === "string" && e.name === e.name.trim() && e.name.length > 0 && e.name.length <= NAME && !/[<>&]/.test(e.name) &&
    Object.hasOwn(SIDES, e.side) && Object.hasOwn(POWERS, e.power) && POWERS[e.power].sides.includes(e.side) &&
    !Object.values(ROLES).some(r => r.name.toLowerCase() === e.name.toLowerCase());
  const extrasOk = list => Array.isArray(list) && list.length > 0 && list.length <= EXTRAS && list.every(extraOk) && new Set(list.map(e => e.name.toLowerCase())).size === list.length;
  // Added roles are called extra0, extra1 and so on. Someone on their own is a side of one.
  function role(rules, id) {
    const late = power => rules.fair && power === "outed" ? rules.fair === 2 ? " The first two votes do not count." : " The first vote does not count." : "";
    if (Object.hasOwn(ROLES, id)) {
      const power = { detective:"seer", doctor:"guard", jester:"outed" }[id] || "none";
      return { power, ...ROLES[id], about:ROLES[id].about + late(power) };
    }
    const e = rules.extras[+id.slice(5)], goal = { mafia:"You are in the Mafia. Each night, agree on someone to get rid of. ", town:"You are with the town. ", alone:"" }[e.side];
    return { name:e.name, side:e.side === "alone" ? id : e.side, power:e.power, about:goal + POWERS[e.power].about + late(e.power) };
  }
  const isExtra = id => id.startsWith("extra");
  const between = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const check = ok => { if (!ok) throw new RangeError("Illegal Mafia action"); };
  const blank = g => g.roles.map(() => null);
  const living = g => g.alive.flatMap((ok, i) => ok ? [i] : []);
  // Who joins a balanced town.
  const helpers = { 8:["Bodyguard"], 9:["Bodyguard"] };
  // In a balanced town, the first votes cannot make a Jester win. Bigger towns vote more often.
  const early = n => n > 7 ? 2 : 1;
  const mafiaFor = n => n > 7 ? 2 : 1;
  const does = (g, p) => role(g.rules, g.roles[p]).power, bad = (g, p) => role(g.rules, g.roles[p]).side === "mafia";
  // What anyone who looks into this player is told.
  const looks = (g, p) => bad(g, p) && does(g, p) !== "hidden";
  const checksOf = (g, p) => does(g, p) === "seer" ? g.checks.filter(c => g.roles[p] === "detective" ? c.by === undefined : c.by === p) : [];
  const guarded = (g, p) => g.roles[p] === "doctor" ? g.saved : g.guards?.[p] ?? null;
  const mates = (g, p) => bad(g, p) ? g.roles.flatMap((_, i) => bad(g, i) && i !== p ? [i] : []) : [];
  // How many added roles fit at a table of n. Mafia ones take a Mafia place, and the rest take a Villager's.
  const room = (n, jester) => ({ mafia:mafiaFor(n), others:n - mafiaFor(n) - 2 - !!jester });
  function fits(n, jester, extras = []) {
    const { mafia, others } = room(n, jester), evil = extras.filter(e => e.side === "mafia").length;
    return Math.min(mafia, evil) + Math.min(others, extras.length - evil);
  }

  function create(n, { jester = false, reveal = true, extras = [], fair = false } = {}, random = Math.random) {
    check(between(n, MIN, MAX));
    check(!extras.length || extrasOk(extras));
    // Two Mafia are a lot for eight or nine players. A balanced town without added roles gets help.
    if (fair && !extras.length) extras = PRESETS.filter(e => (helpers[n] || []).includes(e.name));
    const shuffle = list => {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    };
    // With more added roles than places, chance decides who comes to town.
    const places = room(n, jester), drawn = shuffle(extras.map((_, i) => i));
    const pick = (evil, most) => drawn.filter(i => (extras[i].side === "mafia") === evil).slice(0, most).map(i => "extra" + i);
    const gang = pick(true, places.mafia);
    while (gang.length < places.mafia) gang.push("mafia");
    const roles = [...gang, "detective", "doctor", ...(jester ? ["jester"] : []), ...pick(false, places.others)];
    while (roles.length < n) roles.push("villager");
    shuffle(roles);
    return { phase:"roles", night:1, rules:{ jester:!!jester, reveal:!!reveal, ...(fair ? { fair:early(n) } : {}), ...(extras.length ? { extras:extras.map(({ name, side, power }) => ({ name, side, power })) } : {}) }, roles, alive:roles.map(() => true),
      ready:roles.map(() => false), picks:roles.map(() => null), order:[], points:roles.map(() => null), votes:roles.map(() => null),
      saved:null, checks:[], claims:[], out:[], ballots:[], ghosts:roles.map(() => 0), last:null, winner:null };
  }
  // Who has won, if anyone. The Mafia need only be as many as everyone else.
  function victor(g) {
    const left = living(g), gang = left.filter(i => bad(g, i)).length;
    return !gang ? "town" : gang * 2 >= left.length ? "mafia" : null;
  }
  const winners = g => g.roles.flatMap((r, i) => role(g.rules, r).side === g.winner || does(g, i) === "last" && g.alive[i] ? [i] : []);
  // The people a player may choose now. A ghost guesses who the Mafia will visit.
  function targets(g, p) {
    const left = living(g);
    if (g.phase === "vote" || g.phase === "day") return g.alive[p] ? left.filter(i => i !== p) : [];
    if (g.phase !== "night") return [];
    if (!g.alive[p] || bad(g, p)) return left.filter(i => !bad(g, i));
    if (does(g, p) === "guard") return left.filter(i => i !== guarded(g, p));
    return left.filter(i => i !== p);
  }
  // A choice is final, except that the Mafia may change theirs to agree with each other.
  const mayPick = (g, p) => g.phase === "night" && (g.picks[p] === null || g.alive[p] && bad(g, p));
  const waiting = g => g.phase === "roles" ? g.ready.flatMap((ok, i) => ok ? [] : [i]) :
    ["night","vote"].includes(g.phase) ? living(g).filter(i => (g.phase === "night" ? g.picks : g.votes)[i] === null) : [];
  function leave(g, seat, how) {
    g.alive[seat] = false;
    g.out.push({ seat, how, night:g.night });
  }
  function dawn(g) {
    // If the Mafia differ, whoever chose last decides.
    const left = living(g), hit = g.order.filter(i => bad(g, i) && g.alive[i]).map(i => g.picks[i]).at(-1) ?? null;
    const guards = left.filter(i => does(g, i) === "guard"), dodged = hit !== null && does(g, hit) === "tough" && !g.spent?.includes(hit);
    const saved = hit !== null && guards.some(i => g.picks[i] === hit), safe = saved || dodged;
    for (const i of left) if (does(g, i) === "seer" && g.picks[i] !== null)
      g.checks.push({ night:g.night, seat:g.picks[i], mafia:looks(g, g.picks[i]), ...(g.roles[i] === "detective" ? {} : { by:i }) });
    g.ghosts = g.ghosts.map((n, i) => !g.alive[i] && hit !== null && g.picks[i] === hit ? n + 1 : n);
    const doctor = guards.find(i => g.roles[i] === "doctor");
    g.saved = doctor === undefined ? null : g.picks[doctor];
    if (guards.some(i => isExtra(g.roles[i]))) g.guards = g.roles.map((r, i) => isExtra(r) && guards.includes(i) ? g.picks[i] : null);
    // An escape is used up only when nobody was standing guard.
    if (dodged && !saved) g.spent = [...g.spent || [], hit];
    g.last = { type:"dawn", hit:safe ? null : hit, safe };
    if (hit !== null && !safe) {
      const also = does(g, hit) === "drag" ? g.picks[hit] : null;
      leave(g, hit, "night");
      if (also !== null) {
        leave(g, also, "night");
        g.last.also = also;
      }
    }
    g.winner = victor(g);
    g.phase = "morning";
    g.points = blank(g);
  }
  function tally(g) {
    const votes = to => g.votes.reduce((n, v, i) => v === to ? n + (does(g, i) === "loud" ? 2 : 1) : n, 0);
    const count = g.roles.map((_, i) => votes(i)), none = votes(NOBODY), most = Math.max(...count);
    const top = count.flatMap((n, i) => n === most && n > 0 ? [i] : []), out = top.length === 1 && most > none ? top[0] : null;
    g.ballots.push({ night:g.night, votes:[...g.votes], out });
    g.last = { type:"verdict", out, count, none, votes:[...g.votes] };
    if (out !== null) leave(g, out, "vote");
    // In a balanced town the first vote is too much of a guess to win by.
    g.winner = out !== null && does(g, out) === "outed" && !(g.rules.fair && g.night <= g.rules.fair) ? role(g.rules, g.roles[out]).side : victor(g);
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
      check(g.phase === "day" && g.alive[seat] && checksOf(g, seat).length > 0);
      const mine = checksOf(g, seat), found = mine.filter(c => g.alive[c.seat]).findLast(c => c.mafia) || mine.at(-1);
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
    const mine = checksOf(g, p);
    return g.roles.map((_, i) => {
      let n = random() * .9;
      for (const c of mine) if (c.seat === i) n += c.mafia ? 20 : -20;
      for (const c of g.claims) if (c.seat === i && g.alive[c.from]) n += c.mafia ? 5 : -3;
      if (g.claims.some(c => c.from === i)) n -= 3;
      n += g.points.filter((t, who) => t === i && who !== p && g.alive[who]).length * .4;
      if (g.rules.reveal) for (const b of g.ballots) {
        const v = b.votes[i];
        if (v === null || v === NOBODY || g.alive[v]) continue;
        n += bad(g, v) ? -.9 : .35;
      }
      return n;
    });
  }
  const most = (list, score) => list.reduce((best, i) => best === null || score[i] > score[best] ? i : best, null);
  function ai(g, p, random = Math.random) {
    const list = targets(g, p), evil = bad(g, p), power = does(g, p), any = () => list[Math.floor(random() * list.length)], score = suspicion(g, p, random);
    if (g.phase === "roles") return { type:"ready", seat:p };
    if (g.phase === "night") {
      let target = null;
      const known = g.claims.map(c => c.from).filter(i => list.includes(i));
      if (!g.alive[p]) target = any();
      else if (evil) {
        // Follow a partner who has chosen. Otherwise silence whoever knows too much.
        target = mates(g, p).filter(i => g.alive[i] && g.picks[i] !== null).map(i => g.picks[i])[0] ?? (known.length && random() < .7 ? known[0] : any());
      } else if (power === "guard") target = known.length ? known[0] : random() < .3 && list.includes(p) ? p : any();
      else if (power === "seer") {
        const fresh = list.filter(i => !checksOf(g, p).some(c => c.seat === i));
        target = most(fresh.length ? fresh : list, score);
      } else target = most(list, score);
      return { type:"pick", seat:p, target };
    }
    if (power === "outed") return { type:g.phase === "day" ? "point" : "vote", seat:p, target:any() };
    // The Mafia never point at each other, unless one of them is already lost.
    const lost = i => g.claims.some(c => c.seat === i && c.mafia && g.alive[c.from]);
    const choice = evil ? list.filter(i => !mates(g, p).includes(i) || lost(i)) : list;
    const target = most(choice.length ? choice : list, score);
    if (g.phase === "vote") return { type:"vote", seat:p, target:!evil && score[target] < .5 ? NOBODY : target };
    return { type:"point", seat:p, target };
  }
  // A detective speaks up about a guilty player, or once there is a second name to clear.
  const speaks = (g, p) => g.phase === "day" && g.alive[p] && !g.claims.some(c => c.night === g.night && c.from === p) &&
    (checksOf(g, p).some(c => c.mafia && g.alive[c.seat]) || checksOf(g, p).length > 2 && checksOf(g, p).length > g.claims.filter(c => c.from === p).length);

  // Everything one seat may know. Pass null for the TV, which knows only what everyone knows.
  function view(g, p) {
    const role = p === null ? null : g.roles[p], evil = p !== null && bad(g, p), power = p === null ? null : does(g, p), over = g.phase === "over", ghost = p !== null && !g.alive[p];
    const known = g.roles.map((r, i) => over || ghost || i === p || evil && bad(g, i) || !g.alive[i] && g.rules.reveal ? r : null);
    // The Mafia see where their partners are pointing in the dark.
    const partners = evil && g.phase === "night" && !ghost ? mates(g, p).filter(i => g.alive[i]).map(i => [i, g.picks[i]]) : [];
    const { phase, night, alive, last, winner, rules, points } = g;
    return { phase, night, alive, last, winner, rules, known, partners, points:phase === "day" ? points : blank(g), out:g.out,
      done:phase === "roles" || phase === "day" ? g.ready : (phase === "night" ? g.picks : phase === "vote" ? g.votes : blank(g)).map(x => x !== null),
      claims:g.claims.filter(c => c.night === night), role, pick:p === null ? null : phase === "vote" ? g.votes[p] : phase === "night" ? g.picks[p] : phase === "day" ? points[p] : null,
      targets:p === null ? [] : targets(g, p), saved:power === "guard" ? guarded(g, p) : null,
      ...(p !== null && g.spent?.includes(p) ? { spent:true } : {}),
      // The detective learns the answer the moment the question is asked.
      checks:power === "seer" ? [...checksOf(g, p), ...(phase === "night" && !ghost && g.picks[p] !== null ? [{ night, seat:g.picks[p], mafia:looks(g, g.picks[p]) }] : [])] : [],
      guesses:p === null ? 0 : g.ghosts[p] };
  }
  function valid(g, n) {
    const seat = x => between(x, 0, n - 1), list = (a, ok) => Array.isArray(a) && a.length === n && a.every(ok), flag = x => typeof x === "boolean";
    const maybe = x => x === null || seat(x), vote = x => maybe(x) || x === NOBODY, some = (a, ok) => Array.isArray(a) && a.length <= 60 && a.every(x => x && ok(x));
    if (!g || !between(n, MIN, MAX) || !["roles","night","morning","day","vote","verdict"].includes(g.phase) || !between(g.night, 1, 40)) return false;
    if (!g.rules || !flag(g.rules.jester) || !flag(g.rules.reveal) || g.rules.fair !== undefined && g.rules.fair !== early(g.roles.length)) return false;
    const extras = g.rules.extras || [], places = room(n, g.rules.jester), evil = extras.filter(e => e?.side === "mafia").length;
    if (g.rules.extras !== undefined && !extrasOk(g.rules.extras)) return false;
    if (!list(g.roles, r => typeof r === "string" && (Object.hasOwn(ROLES, r) || extras.some((_, i) => r === "extra" + i))) || !list(g.alive, flag) || !list(g.ready, flag) || !list(g.picks, maybe) || !list(g.points, maybe) || !list(g.votes, vote)) return false;
    const has = r => g.roles.filter(x => x === r).length;
    const added = g.roles.filter(isExtra), gang = g.roles.filter((_, i) => bad(g, i)).length;
    if (new Set(added).size !== added.length || gang !== mafiaFor(n) || gang - has("mafia") !== Math.min(evil, gang) || added.length - (gang - has("mafia")) !== Math.min(extras.length - evil, places.others)) return false;
    if (g.guards !== undefined && !list(g.guards, maybe) || g.spent !== undefined && !(Array.isArray(g.spent) && g.spent.length <= n && g.spent.every(seat))) return false;
    if (has("detective") !== 1 || has("doctor") !== 1 || has("jester") !== +g.rules.jester) return false;
    if (!list(g.ghosts, x => between(x, 0, 40)) || !maybe(g.saved) || !Array.isArray(g.order) || new Set(g.order).size !== g.order.length || !g.order.every(seat)) return false;
    if (!some(g.checks, c => seat(c.seat) && (c.by === undefined || seat(c.by)) && flag(c.mafia) && between(c.night, 1, 40)) || !some(g.claims, c => seat(c.from) && seat(c.seat) && flag(c.mafia) && between(c.night, 1, 40))) return false;
    if (!some(g.out, o => seat(o.seat) && ["night","vote"].includes(o.how) && between(o.night, 1, 40))) return false;
    if (g.out.length !== g.alive.filter(x => !x).length || !g.out.every(o => !g.alive[o.seat])) return false;
    if (!some(g.ballots, b => maybe(b.out) && list(b.votes, vote))) return false;
    if (![null,"town","mafia",...g.roles.filter((_, i) => does(g, i) === "outed")].includes(g.winner) || g.winner && !["morning","verdict"].includes(g.phase)) return false;
    if (!g.winner && victor(g)) return false;
    if (["night","vote"].includes(g.phase) && !waiting(g).length) return false;
    const l = g.last;
    if (g.phase === "morning") return !!l && l.type === "dawn" && maybe(l.hit) && flag(l.safe) && (l.also === undefined || seat(l.also));
    if (g.phase === "verdict") return !!l && l.type === "verdict" && maybe(l.out) && list(l.count, x => between(x, 0, n * 2)) && between(l.none, 0, n * 2) && list(l.votes, vote);
    return true;
  }
  return { MIN, MAX, NOBODY, ROLES, SIDES, POWERS, PRESETS, EXTRAS, NAME, role, bad, looks, does, fits, extraOk, extrasOk, create, apply, ai, speaks, view, valid, living, waiting, targets, mayPick, mates, winners, mafiaFor };
})();
