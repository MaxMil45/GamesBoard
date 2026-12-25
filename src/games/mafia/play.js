// Mafia on the TV: the town, the narrator, and a private turn at the screen for anyone without a phone.
const mafiaTalks = [180, 300, 0, 90];
const mafiaOption = key => localStorage.getItem("gamesboard:mf-" + key);
const mafiaPrefs = () => ({ talk:mafiaTalks.includes(Number(mafiaOption("talk") ?? 180)) ? Number(mafiaOption("talk") ?? 180) : 180,
  jester:mafiaOption("jester") === "1", reveal:mafiaOption("reveal") !== "0", voice:mafiaOption("voice") !== "0" });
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
    option("reveal", +!prefs.reveal, prefs.reveal, "Show who they were · " + (prefs.reveal ? "On" : "Off"), "Tell everyone the role of each player who leaves.") +
    option("voice", +!prefs.voice, prefs.voice, "Narrator · " + (prefs.voice ? "On" : "Off"), "A friendly voice tells the story as you play.") + "</div>";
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

  const theRole = i => { const role = M.ROLES[g.roles[i]].name; return g.roles[i] === "villager" ? "a Villager" : g.roles[i] === "mafia" ? "in the Mafia" : "the " + role; };
  // The line everyone hears, and a second one to read. Never anything the table should not know.
  function story() {
    if (waking) return ["The sun comes up", "One by one, the curtains open."];
    const was = i => g.rules.reveal ? player(i) + " was " + theRole(i) + "." : "Nobody knows who they were.";
    if (g.phase === "roles") return ["Find out who you are", "Look at your secret role, and show nobody."];
    if (g.phase === "night") return ["Night " + g.night + ". The town goes to sleep", "Everybody has something to choose."];
    if (g.phase === "day") return ["Who do you suspect?", "Talk it over, and point at someone."];
    if (g.phase === "vote") return ["Time to vote", "Who should leave the town?"];
    const l = g.last;
    if (l.type === "dawn") return l.hit !== null ? [player(l.hit) + " did not wake up", was(l.hit)] :
      l.safe ? ["Everyone woke up", "The Mafia came calling, but the Doctor was there."] : ["Everyone woke up", "It was a quiet night."];
    return l.out !== null ? ["The town sends " + player(l.out) + " away", was(l.out)] :
      [l.none > Math.max(...l.count) ? "The town sends nobody away" : "The vote is tied", "Everybody stays, for now."];
  }
  // Which recorded line belongs to this moment. It gives away no more than the screen does.
  function moment() {
    const l = g.last;
    if (g.phase === "morning") return l.hit !== null ? "hit" : l.safe ? "safe" : "quiet";
    if (g.phase !== "verdict") return g.phase;
    if (l.out === null) return l.none > Math.max(...l.count) ? "nobody" : "tied";
    return !g.rules.reveal || g.roles[l.out] === "jester" ? "out" : g.roles[l.out] === "mafia" ? "outmafia" : "outtown";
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
    { ...v, waking:true, dark:g.last.hit, last:{}, out:g.out.filter(o => o.seat !== g.last.hit), alive:v.alive.map((on, i) => on || i === g.last.hit), known:v.known.map((r, i) => i === g.last.hit && v.role !== r ? null : r) };
  function wake() {
    waking = 0;
    if (s !== session || s.completed || g.phase !== "morning") return;
    news();
    render();
  }
  function news() {
    if (g.last.hit !== null) GamesBoardParty.callout(player(g.last.hit), "did not wake up", "#ff7a86", { ms:3000 });
    else GamesBoardParty.callout("Everyone woke up", g.last.safe ? "The Doctor was there" : "", "#8ff0b4", { ms:2600 });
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
    if (g.phase === "vote") sfx("gavel");
    if (g.phase === "verdict") {
      sfx("gavel");
      if (g.last.out !== null) GamesBoardParty.callout(player(g.last.out), g.rules.reveal ? "was " + theRole(g.last.out) : "has to go", g.roles[g.last.out] === "mafia" && g.rules.reveal ? "#8ff0b4" : "#ffd98a", { ms:3000, after:1200 });
    }
  }
  function done() {
    const names = M.winners(g).map(player), title = g.winner === "town" ? "The town wins!" : g.winner === "mafia" ? "The Mafia " + (names.length > 1 ? "win!" : "wins!") : names[0] + " the Jester wins!";
    const best = Math.max(...g.ghosts), ghosts = best ? seats.filter(i => g.ghosts[i] === best).map(player) : [];
    score = seats.map(i => +M.winners(g).includes(i));
    if (s.settings.voice) GamesBoardVoice.say(g.winner, 900);
    achieve(names);
    end(title + '</h2><ul class="mf-cast">' + seats.map(i => '<li style="--team:' + colors[i] + '"' + (score[i] ? ' class="won"' : "") + "><b>" + player(i) + "</b><span>" + M.ROLES[g.roles[i]].name + "</span><small>" +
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
      if (g.phase === "vote") return g.alive[p] && g.votes[p] === null ? ["vote"] : [];
      return waking ? [] : ["next"];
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
    const v = M.view(g, p), role = M.ROLES[v.role];
    const partners = M.mates(g, p).length ? " With you: " + list(M.mates(g, p).map(player)) + "." : "";
    if (g.phase === "roles") return "<h3>You are " + theRole(p) + "</h3><p>" + role.about + partners + "</p>" +
      btn("Got it", () => { turnOf = null; act({ type:"ready", seat:p }); }, "primary");
    const ask = { mafia:"Who should not wake up?", detective:"Who will you look into?", doctor:"Who will you protect?" }[v.role] || "Who do you suspect? Only you will know.";
    return "<h3>" + role.name + ". " + ask + "</h3>" + (partners ? "<p>" + partners + v.partners.filter(([, t]) => t !== null).map(([i, t]) => " " + player(i) + " chose " + player(t) + ".").join("") + "</p>" : "") +
      names(v.targets, i => {
        const guilty = g.roles[i] === "mafia";
        secret = { more:!alone, title:v.role === "detective" ? player(i) + (guilty ? " is in the Mafia" : " is not in the Mafia") : "You chose " + player(i), text:alone ? "" : "Press the button, then pass the screen on." };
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
    show(row("<h2>Mafia</h2><b class=active>" + (g.phase === "roles" ? "Before dark" : (["night","morning"].includes(g.phase) ? "Night " : "Day ") + g.night) + " · " + (living().length + (waking && g.last.hit !== null ? 1 : 0)) + " in town</b>") +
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
    town.update(shown(M.view(g, null)), seats.map(player), M.ROLES);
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
    if (["roles","night","vote"].includes(g.phase)) {
      // Only the vote waits for a sleeping phone. Naming someone at night would hint at their role.
      const hold = g.phase === "vote" ? coverWait(M.waiting(g), "vote " + stamp()) : 0;
      const bots = M.waiting(g).filter(p => playsAsBot(p) && !(hold && isCovered(p)));
      if (hold) later(render, hold);
      // A computer in the Mafia lets a person choose first.
      const ready = bots.filter(p => g.phase !== "night" || g.roles[p] !== "mafia" || !M.mates(g, p).some(i => !playsAsBot(i) && g.alive[i] && g.picks[i] === null));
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
