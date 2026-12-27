// Mafia on the TV: the town, the narrator, and a private turn at the screen for anyone without a phone.
const mafiaTalks = [180, 300, 0, 90];
const mafiaOption = key => localStorage.getItem("gamesboard:mf-" + key);
const mafiaPrefs = () => ({ talk:mafiaTalks.includes(Number(mafiaOption("talk") ?? 180)) ? Number(mafiaOption("talk") ?? 180) : 180,
  jester:mafiaOption("jester") === "1", reveal:mafiaOption("reveal") !== "0", voice:mafiaOption("voice") !== "0", fair:mafiaOption("fair") !== "0", extras:mafiaRoles().on });
// The roles people have added: the ones they made themselves, and the ones switched on for the next match.
function mafiaRoles() {
  const M = GamesBoardMafia;
  let own = [], on = [];
  try {
    const saved = JSON.parse(mafiaOption("roles"));
    if (M.extrasOk(saved?.own)) own = saved.own.filter(e => !M.PRESETS.some(p => p.name.toLowerCase() === e.name.toLowerCase()));
    if (Array.isArray(saved?.on)) on = [...M.PRESETS, ...own].filter(e => saved.on.includes(e.name)).slice(0, M.EXTRAS);
  } catch {}
  return { own, on };
}
const mafiaNames = { town:["Baker","Fortune Teller","Night Owl","Nosy Neighbour","Granny","Lighthouse Keeper","Postie"], mafia:["Forger","Getaway Driver","Boss","Two-Face","Pickpocket"], alone:["Prankster","Tourist","Ghost Hunter","Lone Wolf","Mime"] };
// Switch roles on, or make one up: any name, a side and one power.
function mafiaRoleMaker() {
  const M = GamesBoardMafia, dialog = document.createElement("dialog"), draft = { side:"town", power:"seer" };
  let { own, on } = mafiaRoles(), names = on.map(e => e.name), said = "";
  dialog.className = "how yk-gallery mf-maker";
  dialog.dataset.tv = "";
  dialog.setAttribute("aria-label", "Roles in town");
  dialog.innerHTML = '<h2>Who else is in town?</h2><p class="mf-fit" aria-live="polite"></p><div class="mf-roles"></div><h2>Make your own role</h2><div class="mf-make"><label>Name <input maxlength="' + M.NAME + '" autocomplete="off" spellcheck="false"></label><button data-do="name">Another name</button><button data-do="side"></button><button data-do="power"></button><button data-do="add">Add this role</button></div><p class="mf-power" aria-live="polite"></p><button class="primary" data-do="done">Done</button>';
  const at = q => dialog.querySelector(q), input = at("input"), say = (q, text) => { at(q).textContent = text; };
  const taken = name => [...M.PRESETS, ...own].some(e => e.name.toLowerCase() === name.toLowerCase());
  const suggest = () => {
    const free = mafiaNames[draft.side].filter(name => !taken(name) && name !== input.value);
    input.value = free[Math.floor(Math.random() * free.length)] || "";
  };
  const store = () => localStorage.setItem("gamesboard:mf-roles", JSON.stringify({ own, on:names }));
  const card = (e, mine) => {
    const b = document.createElement("button"), title = document.createElement("b"), about = document.createElement("small"), lit = names.includes(e.name);
    title.textContent = e.name + (lit ? " · On" : "");
    about.textContent = M.SIDES[e.side] + ". " + M.POWERS[e.power].name + ".";
    b.className = e.side + (lit ? " on" : "");
    b.setAttribute("aria-pressed", lit);
    b.dataset.role = e.name;
    b.append(title, about);
    b.onclick = () => {
      if (!lit && names.length >= M.EXTRAS) return;
      names = lit ? names.filter(n => n !== e.name) : [...names, e.name];
      said = "";
      paint(e.name);
    };
    if (!mine) return [b];
    const bin = document.createElement("button");
    bin.textContent = "Remove " + e.name;
    bin.className = "bin";
    bin.onclick = () => { own = own.filter(x => x !== e); names = names.filter(n => n !== e.name); paint(); at('[data-do="add"]').focus(); };
    return [b, bin];
  };
  function paint(hold) {
    store();
    at(".mf-roles").replaceChildren(...M.PRESETS.flatMap(e => card(e)), ...own.flatMap(e => card(e, true)));
    on = mafiaRoles().on;
    const seats = $.querySelectorAll(".setup .seat:not(.open)").length, fit = M.fits(seats, mafiaPrefs().jester, on);
    say(".mf-fit", !on.length ? "Nobody extra yet. Switch on anyone you like." : fit === on.length ? "All " + on.length + " will be in a game of " + seats + "." :
      on.length + " switched on, and " + (fit || "none") + " of them can be in a game of " + seats + ". Chance decides who. The number of Mafia never changes.");
    say('[data-do="side"]', "Side · " + M.SIDES[draft.side]);
    say('[data-do="power"]', "Power · " + M.POWERS[draft.power].name);
    say(".mf-power", said || M.POWERS[draft.power].about);
    if (hold) [...dialog.querySelectorAll("[data-role]")].find(b => b.dataset.role === hold)?.focus();
  }
  const next = (list, now) => list[(list.indexOf(now) + 1) % list.length], powers = () => Object.keys(M.POWERS).filter(p => M.POWERS[p].sides.includes(draft.side));
  const add = () => {
    const role = { ...draft, name:input.value.trim().replace(/\s+/g, " ") };
    if (taken(role.name) || !M.extraOk(role)) said = role.name ? "That name is taken or cannot be used. Try another." : "Give the role a name first.";
    else if (own.length >= M.EXTRAS || names.length >= M.EXTRAS) said = "That is as many as fit. Switch one off or remove one first.";
    else {
      own = [...own, role];
      names = [...names, role.name];
      said = role.name + " has moved into town.";
      suggest();
    }
    paint();
  };
  const does = {
    name:suggest, add, done:() => dialog.close(),
    side() { const own = !mafiaNames[draft.side].includes(input.value); draft.side = next(Object.keys(M.SIDES), draft.side); draft.power = powers().find(p => p !== "none"); said = ""; if (!own || !input.value) suggest(); paint(); },
    power() { draft.power = next(powers(), draft.power); said = ""; paint(); },
  };
  dialog.querySelectorAll("[data-do]").forEach(b => { b.onclick = does[b.dataset.do]; });
  input.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); add(); } };
  dialog.onclose = () => { dialog.remove(); intro(8); };
  suggest();
  paint();
  document.body.append(dialog);
  dialog.showModal();
  at("[data-role]").focus();
}
function mafiaSettings() {
  const prefs = mafiaPrefs();
  const option = (key, value, on, title, about) => btn("<b>" + title + "</b><small>" + about + "</small>", () => {
    localStorage.setItem("gamesboard:mf-" + key, value);
    intro(8);
  }, on ? "on" : "");
  const talk = mafiaTalks[(mafiaTalks.indexOf(prefs.talk) + 1) % mafiaTalks.length];
  return '<div class="yk-house">' +
    option("talk", talk, false, "Talking time · " + (prefs.talk ? prefs.talk / 60 + " min" : "No limit"), prefs.talk ? "Then the town votes. Vote sooner if you like." : "Talk until you are ready to vote.") +
    option("jester", +!prefs.jester, prefs.jester, "Jester · " + (prefs.jester ? "On" : "Off"), "One player wins alone by getting voted out.") +
    option("fair", +!prefs.fair, prefs.fair, "Balanced town · " + (prefs.fair ? "On" : "Off"), prefs.fair ? "A Bodyguard helps towns of 8 or 9, and early votes never win it for the Jester." : "The plain roles, with no extra help for anyone.") +
    option("reveal", +!prefs.reveal, prefs.reveal, "Show who they were · " + (prefs.reveal ? "On" : "Off"), "Tell everyone the role of each player who leaves.") +
    option("voice", +!prefs.voice, prefs.voice, "Narrator · " + (prefs.voice ? "On" : "Off"), "A friendly voice tells the story as you play.") +
    btn("<b>Extra roles · " + (prefs.extras.length || "Off") + "</b><small>" + (prefs.extras.length ? prefs.extras.slice(0, 3).map(e => e.name).join(", ") + (prefs.extras.length > 3 ? " and more" : "") + "." : "Bring in a Sheriff or a Firecracker, or make up your own.") + "</small>", mafiaRoleMaker, prefs.extras.length ? "on" : "") + "</div>";
}

function mafia() {
  const M = GamesBoardMafia, session = s, colors = GamesBoardParty.seats.slice(0, teams), seats = Array.from({ length:teams }, (_, i) => i);
  s.settings ||= mafiaPrefs();
  let g = s.match ||= M.create(teams, s.settings, gameRandom);
  const town = mafiaTown(seats.map(player), colors);
  // `turnOf` is who holds the screen, and `secret` is what only they may read.
  let turnOf = null, secret = null, here = false, late = false, spoken = -1, ends = 0, timers = [], tick, lateTimer, stage = "", waking = 0;
  const humans = seats.filter(i => !isBot(i)), living = () => M.living(g), stamp = () => g.night * 10 + ["roles","night","morning","day","vote","verdict"].indexOf(g.phase);
  const sharing = () => humans.filter(p => !isCovered(p) && (here || !phoneNames[p]));
  const list = who => who.length < 2 ? who.join("") : who.slice(0, -1).join(", ") + " and " + who.at(-1);
  const later = (fn, ms) => timers.push(setTimeout(() => { if (s === session && !s.completed) fn(); }, ms));
  const calm = () => { timers.forEach(clearTimeout); timers = []; };
  new MutationObserver((_, watch) => {
    if (s === session && !s.completed && town.root.isConnected) return;
    watch.disconnect();
    // The last line may finish over the result.
    if (s !== session) GamesBoardVoice.stop();
    calm();
    clearInterval(tick);
    clearTimeout(waking);
    clearTimeout(lateTimer);
  }).observe($, { childList:true });
  GamesBoardCover.attach(session, game, () => {
    if (s !== session || s.completed) return;
    if (turnOf !== null && isCovered(turnOf)) {
      turnOf = null;
      secret = null;
    }
    calm();
    clearInterval(tick);
    clearTimeout(lateTimer);
    render();
  });

  const roleOf = i => M.role(g.rules, g.roles[i]), roles = Object.fromEntries([...Object.keys(M.ROLES), ...(g.rules.extras || []).map((_, i) => "extra" + i)].map(id => [id, M.role(g.rules, id)]));
  const theRole = i => g.roles[i] === "villager" ? "a Villager" : g.roles[i] === "mafia" ? "in the Mafia" : "the " + roleOf(i).name + (M.bad(g, i) ? ", in the Mafia" : "");
  // With other protectors or a tough character about, nobody can say it was the Doctor.
  const doctorOnly = !g.rules.extras?.some(e => ["guard","tough"].includes(e.power));
  // The line everyone hears, and a second one to read. Never anything the table should not know.
  function story() {
    if (waking) return ["The sun comes up", "One by one, the curtains open."];
    const was = i => g.rules.reveal ? player(i) + " was " + theRole(i) + "." : "Nobody knows who they were.";
    if (g.phase === "roles") return ["Find out who you are", g.rules.extras ? "Perhaps in town tonight: " + list(g.rules.extras.map(e => e.name)) + "." : "Look at your secret role, and show nobody."];
    if (g.phase === "night") return ["Night " + g.night + ". The town goes to sleep", "Everybody has something to choose."];
    if (g.phase === "day") return ["Who do you suspect?", "Talk it over, and point at someone."];
    if (g.phase === "vote") return ["Time to vote", "Who should leave the town?"];
    const l = g.last;
    if (l.type === "dawn") return l.also !== undefined ? [player(l.hit) + " and " + player(l.also) + " did not wake up", g.rules.reveal ? was(l.hit) + " " + was(l.also) : "One of them took the other along."] :
      l.hit !== null ? [player(l.hit) + " did not wake up", was(l.hit)] :
      l.safe ? ["Everyone woke up", doctorOnly ? "The Mafia came calling, but the Doctor was there." : "The Mafia came calling, but nobody was hurt."] : ["Everyone woke up", "It was a quiet night."];
    return l.out !== null ? ["The town sends " + player(l.out) + " away", was(l.out)] :
      [l.none > Math.max(...l.count) ? "The town sends nobody away" : "The vote is tied", "Everybody stays, for now."];
  }
  // Which recorded line belongs to this moment. It gives away no more than the screen does.
  function moment() {
    const l = g.last;
    if (g.phase === "morning") return l.hit !== null ? "hit" : l.safe ? doctorOnly ? "safe" : "" : "quiet";
    if (g.phase !== "verdict") return g.phase;
    if (l.out === null) return l.none > Math.max(...l.count) ? "nobody" : "tied";
    return !g.rules.reveal || M.does(g, l.out) === "outed" ? "out" : M.bad(g, l.out) ? "outmafia" : "outtown";
  }
  function act(action) {
    if (s !== session || s.completed) return;
    const before = g.phase;
    g = s.match = M.apply(g, action);
    if (g.phase === "over") return done();
    s.step++;
    if (g.phase !== before) changed();
    render();
  }
  // At dawn the lights come on house by house, and for a moment nobody says whose stays dark.
  const DAWN = 3200;
  const shown = v => !waking || g.last.hit === null ? { ...v, waking:!!waking } :
    { ...v, waking:true, dark:lost(), last:{}, out:g.out.filter(o => !lost().includes(o.seat)), alive:v.alive.map((on, i) => on || lost().includes(i)), known:v.known.map((r, i) => lost().includes(i) && v.role !== r ? null : r) };
  const lost = () => [g.last.hit, g.last.also].filter(i => i !== null && i !== undefined);
  function wake() {
    waking = 0;
    if (s !== session || s.completed || g.phase !== "morning") return;
    news();
    render();
  }
  // Big news holds the room for a moment. It says no more than the story on the screen does.
  const tell = (icon, color, next, tint) => GamesBoardBeat.play({ session, size:"big", icon, color, lines:story(), next, nextColor:tint, done:render });
  function news() {
    const quiet = g.last.hit === null;
    if (tell(quiet ? "☀️" : "🕯️", quiet ? "#8ff0b4" : "#ff7a86", "")) return;
    if (g.last.also !== undefined) GamesBoardParty.callout(player(g.last.hit) + " and " + player(g.last.also), "did not wake up", "#ff7a86", { ms:3400 });
    else if (g.last.hit !== null) GamesBoardParty.callout(player(g.last.hit), "did not wake up", "#ff7a86", { ms:3000 });
    else GamesBoardParty.callout("Everyone woke up", g.last.safe ? doctorOnly ? "The Doctor was there" : "The Mafia got nobody" : "", "#8ff0b4", { ms:2600 });
  }
  // Every new part of the story starts here.
  function changed() {
    calm();
    clearInterval(tick);
    late = false;
    turnOf = null;
    if (g.phase === "night") sfx("dusk");
    if (g.phase === "morning") {
      sfx("dawn");
      // Without the sunrise there is nothing to wait for.
      if (document.body.matches(".reduced-motion,.low-power") || matchMedia("(prefers-reduced-motion: reduce)").matches) news();
      else waking = setTimeout(wake, DAWN);
    }
    if (g.phase === "day" && s.settings.talk) ends = performance.now() + s.settings.talk * 1000;
    if (g.phase === "vote") {
      sfx("gavel");
      GamesBoardBeat.play({ session, size:"short", icon:"🗳️", lines:["Talking time is over."], next:"Everyone, vote!", done:render });
    }
    if (g.phase === "verdict") {
      sfx("gavel");
      const caught = g.last.out !== null && g.rules.reveal && M.bad(g, g.last.out);
      if (!tell("⚖️", caught ? "#8ff0b4" : "#ffd98a", "") && g.last.out !== null) GamesBoardParty.callout(player(g.last.out), g.rules.reveal ? "was " + theRole(g.last.out) : "has to go", M.bad(g, g.last.out) && g.rules.reveal ? "#8ff0b4" : "#ffd98a", { ms:3000, after:1200 });
    }
  }
  function done() {
    const names = M.winners(g).map(player), title = g.winner === "town" ? "The town wins!" : g.winner === "mafia" ? "The Mafia " + (g.roles.filter((_, i) => M.bad(g, i)).length > 1 ? "win!" : "wins!") : ((i) => player(i) + " the " + roleOf(i).name + " wins!")(g.roles.indexOf(g.winner));
    const best = Math.max(...g.ghosts), ghosts = best ? seats.filter(i => g.ghosts[i] === best).map(player) : [];
    score = seats.map(i => +M.winners(g).includes(i));
    if (s.settings.voice) GamesBoardVoice.say(g.winner, 900);
    achieve(names);
    end(title + '</h2><ul class="mf-cast">' + seats.map(i => '<li style="--team:' + colors[i] + '"' + (score[i] ? ' class="won"' : "") + "><b>" + player(i) + "</b><span>" + roleOf(i).name + "</span><small>" +
      (g.alive[i] ? "Still here" : (g.out.find(o => o.seat === i).how === "night" ? "Lost on night " : "Voted out on day ") + g.out.find(o => o.seat === i).night) + "</small></li>").join("") + "</ul>" +
      (ghosts.length ? "<p>👻 Best ghost: " + list(ghosts) + ", who saw " + best + " coming.</p>" : "") + "<h2>", title, M.winners(g));
  }

  companion = {
    session, seats:teams,
    together:() => true,
    open(p) {
      if (p >= teams || playsAsBot(p) || here) return [];
      if (g.phase === "roles") return g.ready[p] ? [] : ["ready"];
      if (g.phase === "night") return M.mayPick(g, p) ? ["pick"] : [];
      if (g.phase === "day") return g.alive[p] ? ["point","ready"] : [];
      if (g.phase === "vote") return g.alive[p] && g.votes[p] === null && !GamesBoardBeat.holding(s) ? ["vote"] : [];
      return waking || GamesBoardBeat.holding(s) ? [] : ["next"];
    },
    act(p, kind, value) {
      // Each order carries the moment it belongs to, so a late tap cannot count towards the next one.
      if (!Array.isArray(value) || value[0] !== stamp() || !this.open(p).includes(kind)) return;
      try {
        act({ type:kind, seat:p, target:value[1] });
        if (kind === "ready" && g.phase === "day") keen();
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        broadcast();
      }
    },
    view(p) {
      const [title, text] = story(), clock = g.phase === "day" && s.settings.talk ? { left:Math.max(0, Math.round(ends - performance.now())), total:s.settings.talk * 1000 } : null;
      return { kind:"mafia", seat:p, stamp:stamp(), ...shown(M.view(g, p)), names:seats.map(player), colors, title, text, clock, elsewhere:here,
        waiting:M.waiting(g).length, needed:Math.floor(humans.filter(i => !isCovered(i) && g.alive[i]).length / 2) + 1 };
    },
  };
  // More than half of the people still in it want to vote.
  function keen() {
    const people = humans.filter(i => !isCovered(i) && g.alive[i]);
    if (g.phase === "day" && people.filter(i => g.ready[i]).length * 2 > people.length) act({ type:"call" });
  }

  const names = (targets, pick, mark = () => "") => '<div class="mf-names">' + targets.map(i => btn("<i></i>" + player(i) + mark(i), () => pick(i)).replace("<button", '<button style="--team:' + colors[i] + '"')).join("") + "</div>";
  // One person at a time takes the screen. Everyone presses the same number of buttons, whatever their role.
  function shared() {
    if (secret) return "<h3>" + secret.title + "</h3><p>" + secret.text + "</p>" + btn(secret.more ? "Done, hide this" : "Continue", () => { secret = null; turnOf = null; render(); }, "primary");
    const mine = sharing(), queue = M.waiting(g).filter(p => mine.includes(p));
    if (!queue.length) return "";
    const p = queue.includes(turnOf) ? turnOf : queue[0], alone = humans.length === 1;
    if (g.phase === "vote") return "<h3>" + player(p) + ", who should leave?</h3>" + names(M.targets(g, p), i => act({ type:"vote", seat:p, target:i })) +
      btn("Nobody", () => act({ type:"vote", seat:p, target:M.NOBODY }));
    if (!alone && turnOf !== p) return "<h3>Pass the screen to " + player(p) + "</h3><p>Everybody else, look away.</p>" + btn("I am " + player(p), () => { turnOf = p; render(); }, "primary");
    const v = M.view(g, p), role = roleOf(p);
    const partners = M.mates(g, p).length ? " With you: " + list(M.mates(g, p).map(player)) + "." : "";
    if (g.phase === "roles") return "<h3>You are " + theRole(p) + "</h3><p>" + role.about + (v.spent ? " You have already got away once." : "") + partners + "</p>" +
      btn("Got it", () => { turnOf = null; act({ type:"ready", seat:p }); }, "primary");
    const ask = M.bad(g, p) ? "Who should not wake up?" : { seer:"Who will you look into?", guard:"Who will you protect?", drag:"Who would you take with you?" }[role.power] || "Who do you suspect? Only you will know.";
    return "<h3>" + role.name + ". " + ask + "</h3>" + (partners ? "<p>" + partners + v.partners.filter(([, t]) => t !== null).map(([i, t]) => " " + player(i) + " chose " + player(t) + ".").join("") + "</p>" : "") +
      names(v.targets, i => {
        const guilty = M.looks(g, i);
        secret = { more:!alone, title:role.power === "seer" ? player(i) + (guilty ? " is in the Mafia" : " is not in the Mafia") : "You chose " + player(i), text:alone ? "" : "Press the button, then pass the screen on." };
        turnOf = p;
        act({ type:"pick", seat:p, target:i });
      });
  }
  function controls() {
    const private_ = shared();
    if (private_) return private_;
    if (waking) return "";
    if (["morning","verdict"].includes(g.phase)) return btn(g.winner ? "See who won" : g.phase === "morning" ? "Talk about it" : "Go to sleep", () => act({ type:"next" }), "primary");
    if (g.phase === "day") return '<div class="mf-clock" hidden><i></i><b></b></div>' + btn("Vote now", () => act({ type:"call" }), "primary");
    const left = M.waiting(g), ghosts = humans.filter(p => !g.alive[p] && phoneNames[p]);
    return "<p>" + (left.length === 1 ? "One player is" : left.length + " players are") + (g.phase === "night" ? " still awake." : g.phase === "vote" ? " still to vote." : " still reading.") +
      (g.phase === "night" && ghosts.length ? " Ghosts, guess who is next." : "") + "</p>" + (late ? btn("Do not wait for " + list(left.map(player)), () => act({ type:"skip" })) : "");
  }
  function render() {
    if (s !== session || s.completed) return;
    actions = [];
    const held = stage === g.phase + turnOf + !!secret ? [...$.querySelectorAll(".mf-bar button")].indexOf(document.activeElement) : -1;
    stage = g.phase + turnOf + !!secret;
    const [title, text] = story(), hide = secret !== null || turnOf !== null;
    show(row("<h2>Mafia</h2><b class=active>" + (g.phase === "roles" ? "Before dark" : (["night","morning"].includes(g.phase) ? "Night " : "Day ") + g.night) + " · " + (living().length + (waking ? lost().length : 0)) + " in town</b>") +
      '<section class="mf-scene' + (hide ? " mf-hidden" : "") + '" data-tv><div class="mf-stage"></div><div class="mf-story"><h2 aria-live="polite">' + title + "</h2><p>" + text + '</p></div><div class="mf-bar">' + controls() + "</div>" +
      (humans.some(p => phoneNames[p]) ? '<div class="yk-swap">' + btn(here ? "Use phones again" : "Use this screen instead", () => {
        here = !here;
        // A role that is open on this screen goes back to its player's phone.
        if (turnOf === null || phoneNames[turnOf]) turnOf = secret = null;
        render();
      }) + "</div>" : "") + "</section>");
    $.querySelector(".mf-stage").append(town.root);
    // Settle the old scene first, so the change from night to day is seen.
    town.root.getBoundingClientRect();
    town.update(shown(M.view(g, null)), seats.map(player), roles);
    const buttons = [...$.querySelectorAll(".mf-bar button")];
    (buttons[held] || buttons.find(b => b.matches(".primary")) || buttons[0])?.focus({ preventScroll:true });
    if (!buttons.length) document.activeElement?.blur();
    if (!waking) {
      if (spoken !== stamp() && s.settings.voice) GamesBoardVoice.say(moment());
      spoken = stamp();
    }
    plan();
  }
  function plan() {
    calm();
    clearInterval(tick);
    clearTimeout(lateTimer);
    if (GamesBoardBeat.holding(s)) return;
    if (["roles","night","vote"].includes(g.phase)) {
      // Only the vote waits for a sleeping phone. Naming someone at night would hint at their role.
      const hold = g.phase === "vote" ? coverWait(M.waiting(g), "vote " + stamp()) : 0;
      const bots = M.waiting(g).filter(p => playsAsBot(p) && !(hold && isCovered(p)));
      if (hold) later(render, hold);
      // A computer in the Mafia lets a person choose first.
      const ready = bots.filter(p => g.phase !== "night" || !M.bad(g, p) || !M.mates(g, p).some(i => !playsAsBot(i) && g.alive[i] && g.picks[i] === null));
      if (ready.length) later(() => act(M.ai(g, ready[Math.floor(gameRandom() * ready.length)], gameRandom)), g.phase === "roles" ? 60 : 700 + Math.random() * 900);
      if (!late) lateTimer = setTimeout(() => { if (s === session && !s.completed) { late = true; render(); } }, 30000);
    }
    if (g.phase === "day") {
      const speaker = living().find(p => playsAsBot(p) && M.speaks(g, p)), quiet = living().filter(p => playsAsBot(p) && g.points[p] === null);
      if (speaker !== undefined) later(() => { sfx("pop"); act({ type:"claim", seat:speaker }); }, 1600);
      else if (quiet.length) later(() => { sfx("pop"); act(M.ai(g, quiet[Math.floor(gameRandom() * quiet.length)], gameRandom)); }, 1500 + Math.random() * 1200);
      else if (!humans.some(p => !isCovered(p) && g.alive[p])) later(() => act({ type:"call" }), 3000);
      const clock = $.querySelector(".mf-clock");
      if (s.settings.talk) {
        // A resumed match starts its talk again.
        ends ||= performance.now() + s.settings.talk * 1000;
        clock.hidden = false;
        let last = 99;
        const beat = () => {
          if (s !== session || s.completed || g.phase !== "day") return clearInterval(tick);
          const left = Math.max(0, ends - performance.now()), secs = Math.ceil(left / 1000);
          clock.firstChild.style.transform = "scaleX(" + left / (s.settings.talk * 1000) + ")";
          clock.lastChild.textContent = Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
          clock.classList.toggle("soon", secs <= 10);
          if (secs <= 5 && secs < last && secs > 0) sfx("hop");
          last = secs;
          if (!left) act({ type:"call" });
        };
        beat();
        tick = setInterval(beat, 200);
      }
    }
  }
  render();
}
