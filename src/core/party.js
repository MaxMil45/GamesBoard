// Shared by the TV and the phones: how to play each game, and the winner's confetti.
const GamesBoardParty = (() => {
  // One colour for every seat, the same on the TV and on the phones.
  const seats = ["#42d8dc","#ff8059","#ce95ff","#ffda4c","#8fe07a","#ff9fc6","#7f9dff","#f2ede0","#d09a62","#ff5d6c"];
  // Short enough to read before a match. Keys are the names on the boxes.
  // The Listen button tells the same rules in its own words. If a rule changes, change tools/voice.py too.
  const rules = {
    "Codewords": [
      ["Goal", "Find all of your team’s agents on the grid before the other team finds theirs."],
      ["Clue", "One player on each team takes the secret key on their phone and gives one word and a number."],
      ["Guess", "The rest of the team picks words, at least one and up to one more than the number. A wrong pick ends the turn."],
      ["0 and ∞", "A clue can be for 0 words, meaning none of yours fit it, or for ∞. Both let the team guess as often as they dare."],
      ["Phones", "Seats 1, 3 and 5 play together against seats 2, 4 and 6. Everyone but the clue-giver can tap the words."],
      ["Careful", "Pick the Blackout card and your team loses at once."],
      ["Themes", "Before a match, choose movies, celebrities, music, food and more, or type your own words."]],
    "Trivial Chase": [
      ["Goal", "Collect your gems, get back to the hub and answer one last question."],
      ["Turn", "Roll, choose one of up to three topics, then answer. Get it right and you roll again."],
      ["Gems", "A topic with a gem on it is worth that colour’s gem. A quick game needs three."],
      ["Phones", "Answer on your phone. Everyone else can guess along for fun."]],
    "Oligopoly": [
      ["Goal", "Be the last team with money, or the richest when the rounds run out."],
      ["Turn", "Roll two dice. Buy the city you land on or auction it to everyone. Doubles roll again."],
      ["Build", "Own a whole colour set to double its rent, then add houses and a hotel."],
      ["Deals", "Offer a trade from your phone at any time. Mortgage a deed when you are short."],
      ["Quick start", "Turn on Quick start before a match to deal each team an equal handful of deeds, paid from starting cash. Nobody starts below £300 or with a complete set."]],
    "The Road of Life": [
      ["Goal", "Retire with the most money."],
      ["Start", "College costs a loan but leads to better jobs. A career starts paying straight away."],
      ["Turn", "Spin and drive. You are paid every time you pass a Pay Day."],
      ["At the end", "Cash, your house and your children count for you. Loans count against you."]],
    "Risky Isles": [
      ["Goal", "Take over the world, or hold the most when the rounds run out."],
      ["Reinforce", "You get armies for the lands you hold, with a bonus for a whole continent."],
      ["Attack", "Roll against a neighbour, or attack until it is settled. The highest dice are compared and ties go to the defender."],
      ["Fortify", "Finish by moving armies once along your own lands."],
      ["Cards", "Conquer at least one land to earn a card. Trade sets of three for more armies."],
      ["Maps", "Before a match, choose the whole world, with extra sea routes if you like, or the Lost Isles: 48 lands and two whirlpools."]],
    "Guess Which": [
      ["Goal", "Name the other side’s mystery face first."],
      ["Turn", "Type any yes or no question. The faces it rules out flip down."],
      ["Answers", "The board answers what it can see. Anything else goes to the other team, so tell the truth."],
      ["Guess", "Instead of asking, tap a face or type a name to guess. Right wins, wrong loses."]],
    "Battlefleet": [
      ["Goal", "Sink all five enemy ships."],
      ["Set up", "Place your fleet where nobody can see it: on your phone, drag to move and tap to turn."],
      ["Turn", "Fire at one square. Red is a hit, white is a miss."],
      ["Salvo", "With Salvo on, you fire one shot for each ship you still have."]],
    "You Know": [
      ["Goal", "Get rid of all your cards first."],
      ["Turn", "Match the colour, number or symbol on the pile, or draw a card."],
      ["One card left", "Press You know! before the next player starts, or anyone can catch you."],
      ["Wild Draw Four", "Only allowed without a card in the current colour. The next player may challenge."],
      ["House rules", "Stacking, sevens and zeros, jump in and more can be switched on before a match."],
      ["Mischief Pack", "16 extra cards you can shuffle in. Lift one on your phone to read what it does."]],
    "Mafia": [
      ["Goal", "The town must vote out the Mafia. The Mafia win when they are as many as everyone else."],
      ["Night", "Everyone chooses someone on their phone at the same time, so nobody can tell who has a power."],
      ["Roles", "The Mafia pick a victim. The Doctor protects one player. The Detective learns whether one player is Mafia."],
      ["Day", "See who did not wake up, then talk. Lie if you have to. Tap a name to point at them on the TV."],
      ["Vote", "Votes stay secret until everyone has voted. The most votes leaves town, and a tie sends nobody away."],
      ["Ghosts", "Once you are out you see every role. Guess who the Mafia will visit next, and tell nobody."],
      ["Players", "Five to ten, best with a phone each. There is one Mafia player up to seven and two from eight."]],
  };

  function howTo(title) {
    if (!rules[title] || document.querySelector("dialog[open]")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "how";
    dialog.dataset.tv = "";
    const heading = document.createElement("h2"), list = document.createElement("dl"), close = document.createElement("button"), listen = document.createElement("button"), foot = document.createElement("div");
    heading.textContent = "How to play " + title;
    for (const [term, text] of rules[title]) {
      const name = document.createElement("dt"), about = document.createElement("dd");
      name.textContent = term;
      about.textContent = text;
      list.append(name, about);
    }
    close.textContent = "Got it";
    close.className = "primary";
    close.onclick = () => dialog.close();
    const quiet = () => { listen.textContent = "🔊 Listen"; listen.setAttribute("aria-pressed", false); };
    quiet();
    listen.onclick = () => {
      if (listen.getAttribute("aria-pressed") === "true") return GamesBoardVoice.stop();
      listen.textContent = "■ Stop";
      listen.setAttribute("aria-pressed", true);
      GamesBoardVoice.explain(title, quiet);
    };
    dialog.onclose = () => {
      if (listen.getAttribute("aria-pressed") === "true") GamesBoardVoice.stop();
      dialog.remove();
    };
    foot.className = "how-foot";
    foot.append(close, listen);
    dialog.append(heading, list, foot);
    document.body.append(dialog);
    dialog.showModal();
    close.focus();
  }

  // Paper rains down over the whole screen for a few seconds.
  function confetti() {
    if (document.body.matches(".low-power,.reduced-motion") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelector(".confetti")?.remove();
    const layer = document.createElement("div"), inks = ["#d8433b","#eaa51c","#2c9560","#2d6fc4","#ce95ff","#fff6e0"];
    layer.className = "confetti";
    layer.setAttribute("aria-hidden", "true");
    for (let k = 0; k < (document.body.matches(".tv-level") ? 60 : 110); k++) {
      const bit = document.createElement("i");
      bit.style.cssText = "left:" + (k * 37 % 101) + "%;background:" + inks[k % inks.length] + ";animation-delay:" + (k * 53 % 140) / 100 +
        "s;animation-duration:" + (2.4 + (k * 29 % 17) / 10) + "s;--sway:" + ((k * 71 % 21) - 10) + "vw";
      layer.append(bit);
    }
    document.body.append(layer);
    setTimeout(() => layer.remove(), 6000);
  }
  let calling;
  // Leaving a table, or reaching its result, takes any call down with it.
  function hush() {
    clearTimeout(calling);
    document.querySelector(".callout")?.remove();
  }
  // The moment everyone should look up for: a few big words on the TV, gone again by themselves.
  // They sit above the middle. An everyday one is `small`-sized, and a rare one may wait a beat
  // (`after`) so that people see the thing itself before its name covers part of the table.
  function callout(big, small = "", color = "#ffd98a", { ms = 1500, minor = false, after = 0 } = {}) {
    clearTimeout(calling);
    if (after) {
      calling = setTimeout(() => callout(big, small, color, { ms, minor }), after);
      return;
    }
    hush();
    const layer = document.createElement("div"), word = document.createElement("strong"), note = document.createElement("span");
    layer.className = "callout" + (minor ? " minor" : "");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "--ink:" + color + ";--ms:" + ms + "ms;--fit:" + Math.min(9, 72 / big.length).toFixed(2) + "vw";
    word.textContent = big;
    note.textContent = small;
    layer.append(word, ...(small ? [note] : []));
    document.body.append(layer);
    setTimeout(() => layer.remove(), ms);
  }

  // Table talk. A phone sends the number of a cheer and the TV floats it up with the sender's name.
  const cheers = [["👏","Applause"],["😂","Laugh"],["😱","Gasp"],["🔥","On fire"],["😈","Tease"],["⏰","Hurry up"]];
  function cheer(name, color, kind) {
    if (!cheers[kind]) return;
    let layer = document.querySelector(".cheers");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "cheers";
      layer.setAttribute("aria-hidden", "true");
      document.body.append(layer);
    }
    const bubble = document.createElement("div"), icon = document.createElement("i"), who = document.createElement("b");
    icon.textContent = cheers[kind][0];
    who.textContent = name;
    bubble.style.cssText = "--team:" + color + ";left:" + (28 + Math.random() * 44) + "%";
    bubble.append(icon, who);
    layer.append(bubble);
    while (layer.children.length > 12) layer.firstChild.remove();
    setTimeout(() => bubble.remove(), 2800);
  }

  // The score for the evening, by name, across every game. A gap of six hours starts a new night.
  const NIGHT = 6 * 3600 * 1000, MAX_LOG = 40;
  const cleanName = v => typeof v === "string" ? v.trim().slice(0, 40) : "";
  const cleanNames = a => Array.isArray(a) ? [...new Set(a.map(cleanName).filter(Boolean))].slice(0, 12) : [];
  const isAutoBot = name => /^Computer(?:\s+\d+)?$/.test(name);
  function cleanClose(c) {
    if (!c || typeof c !== "object" || Array.isArray(c)) return null;
    const winners = cleanNames(c.winners), runnerUp = cleanNames(c.runnerUp);
    const detail = typeof c.detail === "string" ? c.detail.trim().slice(0, 60) : "";
    const ratio = typeof c.ratio === "number" && Number.isFinite(c.ratio) && c.ratio >= 0 && c.ratio <= 1 ? c.ratio : 1;
    if (!winners.length || !runnerUp.length || !detail) return null;
    return { winners, runnerUp, detail, ratio };
  }
  function cleanEntry(e) {
    if (!e || typeof e !== "object" || Array.isArray(e)) return null;
    const players = cleanNames(e.players), winners = cleanNames(e.winners);
    if (!players.length) return null;
    const g = Number.isInteger(e.g) && e.g >= 0 && e.g < 20 ? e.g : -1;
    const title = typeof e.title === "string" ? e.title.trim().slice(0, 40) : "";
    const bots = cleanNames(e.bots), covered = cleanNames(e.covered);
    const close = cleanClose(e.close);
    return { g, title, players, winners, bots, covered, ...(close ? { close } : {}) };
  }
  function night() {
    const empty = () => ({ at:0, games:0, wins:Object.create(null), last:"", run:0, log:[] });
    try {
      const saved = JSON.parse(localStorage.getItem("gamesboard:night"));
      if (saved && typeof saved === "object" && !Array.isArray(saved) &&
          Number.isFinite(saved.at) && Date.now() - saved.at < NIGHT &&
          saved.wins && typeof saved.wins === "object" && !Array.isArray(saved.wins) &&
          Number.isInteger(saved.games) && saved.games >= 0) {
        const wins = Object.create(null);
        for (const [name, count] of Object.entries(saved.wins)) {
          if (typeof count === "number" && Number.isFinite(count) && count >= 0) wins[name] = count;
        }
        const log = Array.isArray(saved.log) ? saved.log.map(cleanEntry).filter(Boolean).slice(-MAX_LOG) : [];
        return {
          at: saved.at,
          games: saved.games,
          wins,
          last: typeof saved.last === "string" ? saved.last : "",
          run: Number.isInteger(saved.run) && saved.run >= 0 ? saved.run : 0,
          log,
        };
      }
    } catch {}
    return empty();
  }
  // `names` are the people who won, `table` everyone who played, and `info` optional public facts for awards.
  function tally(names, table, info) {
    const n = night(), unique = [...new Set(names)], sole = unique.length === 1 ? unique[0] : "";
    for (const name of table) if (!Object.hasOwn(n.wins, name)) n.wins[name] = 0;
    for (const name of unique) n.wins[name] = (Object.hasOwn(n.wins, name) ? n.wins[name] : 0) + 1;
    n.run = sole && sole === n.last ? n.run + 1 : sole ? 1 : 0;
    const entry = cleanEntry({
      g: info?.game,
      title: info?.title,
      players: table,
      winners: unique,
      bots: info?.bots,
      covered: info?.covered,
      close: info?.close,
    });
    if (entry) n.log = [...n.log, entry].slice(-MAX_LOG);
    Object.assign(n, { last:sole, games:n.games + 1, at:Date.now() });
    try { localStorage.setItem("gamesboard:night", JSON.stringify(n)); } catch {}
    return n;
  }
  function resetNight() {
    try { localStorage.removeItem("gamesboard:night"); } catch {}
    return night();
  }
  const standing = n => Object.entries(n.wins).sort((a, b) => b[1] - a[1]);

  const joinNames = list => list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " & " + list.at(-1);
  const are = list => list.length === 1 && list[0] !== "You" ? "is" : "are";
  const topKeys = map => {
    let best = 0;
    for (const v of Object.values(map)) if (v > best) best = v;
    if (best <= 0) return { best:0, names:[] };
    return { best, names:Object.keys(map).filter(k => map[k] === best).sort() };
  };
  const pickAwards = (candidates, limit) => {
    const used = new Set(), chosen = [], seenIds = new Set();
    const take = c => {
      chosen.push(c);
      seenIds.add(c.id);
      for (const w of c.winners) used.add(w);
    };
    if (candidates[0]?.id === "champion" && limit >= 2) take(candidates[0]);
    for (const c of candidates) {
      if (chosen.length >= limit) break;
      if (seenIds.has(c.id)) continue;
      if (c.winners.every(w => !used.has(w))) take(c);
    }
    if (chosen.length < Math.min(3, limit)) {
      for (const c of candidates) {
        if (chosen.length >= limit) break;
        if (seenIds.has(c.id)) continue;
        if (c.winners.some(w => !used.has(w))) take(c);
      }
    }
    if (chosen.length < Math.min(3, limit)) {
      for (const c of candidates) {
        if (chosen.length >= Math.min(3, limit)) break;
        if (!seenIds.has(c.id)) take(c);
      }
    }
    return chosen;
  };
  // Short, kind awards built strictly from tonight's recorded public facts (no hidden info, no covered seats).
  function awards(n = night()) {
    if (!n || !n.games) return { games:0, players:0, items:[], note:"No games played tonight yet." };
    const log = Array.isArray(n.log) ? n.log : [];
    const humans = new Set();
    const wins = Object.create(null);
    const plays = Object.create(null);
    const gamesPlayed = Object.create(null);
    const gamesWon = Object.create(null);
    const dry = Object.create(null);
    const bestRun = Object.create(null);
    const comeback = Object.create(null);
    const gameLabel = e => e.title || "a game";
    const inc = (obj, key) => { obj[key] = (Object.hasOwn(obj, key) ? obj[key] : 0) + 1; };
    const addSet = (obj, key, val) => {
      if (!val) return;
      if (!Object.hasOwn(obj, key)) obj[key] = new Set();
      obj[key].add(val);
    };

    if (!log.length) {
      // Old saves carry only totals (wins, games, last, run). Never invent facts not saved there.
      for (const [name, count] of Object.entries(n.wins || {})) {
        if (isAutoBot(name)) continue;
        humans.add(name);
        wins[name] = count;
      }
      const playerCount = humans.size;
      if (n.games < 2 || playerCount < 1) {
        return { games:n.games, players:playerCount, items:[], note:playerCount <= 1 ? "Play a few games with friends to unlock tonight’s awards." : "One game in — play another to unlock tonight’s awards." };
      }
      const items = [];
      const top = topKeys(wins);
      if (playerCount === 1) {
        if (n.last && !isAutoBot(n.last) && n.run >= 2) {
          items.push({ id:"streak", icon:"🔥", title:"On a Roll", winners:[n.last], line:n.run + " wins in a row. Keep that lucky seat warm." });
        }
        return { games:n.games, players:playerCount, items, note:"Play with friends for the full awards ceremony." };
      }
      if (top.best >= 1) {
        const tied = top.names.length > 1;
        items.push({
          id:"champion", icon:"👑", title:tied ? "Co-Champions" : "Night Champion", winners:top.names,
          line:tied ? "Tied on " + top.best + (top.best === 1 ? " win" : " wins") + " each. Rematch pending." : top.best + (top.best === 1 ? " win" : " wins") + " tonight. The trophy shelf just got crowded.",
        });
      }
      if (n.last && !isAutoBot(n.last) && n.run >= 2) {
        items.push({
          id:"streak", icon:"🔥", title:"On a Roll", winners:[n.last],
          line:n.run + " wins in a row. Somebody check the dice.",
        });
      }
      return { games:n.games, players:playerCount, items:pickAwards(items, 5), note:"" };
    }

    let curLast = "", curRun = 0, bestClose = null, bestSilver = null;
    for (const e of log) {
      const bots = new Set(e.bots || []);
      const cov = new Set(e.covered || []);
      const activeHumans = e.players.filter(p => !bots.has(p));
      const cleanHumans = activeHumans.filter(p => !cov.has(p));
      for (const p of activeHumans) humans.add(p);
      for (const p of cleanHumans) {
        inc(plays, p);
        addSet(gamesPlayed, p, e.title);
      }
      const cleanWinners = e.winners.filter(p => !bots.has(p) && !cov.has(p));
      const winnerSet = new Set(e.winners);
      for (const p of cleanWinners) {
        addSet(gamesWon, p, e.title);
        const wait = Object.hasOwn(dry, p) ? dry[p] : 0;
        if (wait >= 2 && (!Object.hasOwn(comeback, p) || wait > comeback[p].dry)) {
          comeback[p] = { dry:wait, title:gameLabel(e) };
        }
        dry[p] = 0;
      }
      for (const p of cleanHumans) {
        if (!winnerSet.has(p)) dry[p] = (Object.hasOwn(dry, p) ? dry[p] : 0) + 1;
      }
      const sole = e.winners.length === 1 && !bots.has(e.winners[0]) && !cov.has(e.winners[0]) ? e.winners[0] : "";
      curRun = sole && sole === curLast ? curRun + 1 : sole ? 1 : 0;
      curLast = sole;
      if (sole && curRun > (Object.hasOwn(bestRun, sole) ? bestRun[sole] : 0)) bestRun[sole] = curRun;
      if (e.close && cleanHumans.length >= 2) {
        const cw = e.close.winners.filter(p => !bots.has(p) && !cov.has(p)).sort();
        const cr = e.close.runnerUp.filter(p => !bots.has(p) && !cov.has(p)).sort();
        if (cw.length && (!bestClose || e.close.ratio < bestClose.ratio)) {
          bestClose = { winners:cw, detail:e.close.detail, title:gameLabel(e), ratio:e.close.ratio };
        }
        if (cr.length && cw.length && (!bestSilver || e.close.ratio < bestSilver.ratio)) {
          bestSilver = { winners:cr, against:joinNames(cw), detail:e.close.detail, title:gameLabel(e), ratio:e.close.ratio };
        }
      }
    }

    const playerCount = humans.size;
    if (playerCount <= 1 && n.games <= 1) {
      return { games:n.games, players:playerCount, items:[], note:"Play a few games with friends to unlock tonight’s awards." };
    }

    // Solo night across multiple games: only gentle non-competitive awards.
    if (playerCount <= 1) {
      const only = [...humans][0];
      const items = [];
      if (only && (bestRun[only] || 0) >= 2) {
        items.push({ id:"streak", icon:"🔥", title:"On a Roll", winners:[only], line:bestRun[only] + " wins in a row. Keep that lucky seat warm." });
      }
      const distinct = Object.hasOwn(gamesPlayed, only) ? gamesPlayed[only].size : 0;
      if (only && distinct >= 2) {
        items.push({ id:"variety", icon:"🎲", title:"Variety Act", winners:[only], line:"Played " + distinct + " different games tonight." });
      } else if (only && (plays[only] || 0) >= 2) {
        items.push({ id:"regular", icon:"🪑", title:"Iron Stamina", winners:[only], line:"Played " + plays[only] + " games tonight. Still smiling." });
      }
      return { games:n.games, players:playerCount, items:items.slice(0, 2), note:"Play with friends for the full awards ceremony." };
    }

    // Single game with 2+ players: at most one gentle award.
    if (n.games === 1) {
      if (bestClose) {
        return {
          games:1, players:playerCount,
          items:[{ id:"close", icon:"⚡", title:"Nerve of Steel", winners:bestClose.winners, line:"Won " + bestClose.title + " by " + bestClose.detail + "." }],
          note:"One game in — play a few more for the full ceremony.",
        };
      }
      const first = log[0];
      const firstWinners = first.winners.filter(p => !(first.bots || []).includes(p) && !(first.covered || []).includes(p)).sort();
      return {
        games:1, players:playerCount,
        items:firstWinners.length ? [{ id:"opener", icon:"🎬", title:"First on the Board", winners:firstWinners, line:"Took the opening game (" + gameLabel(first) + ")." }] : [],
        note:"One game in — play a few more for the full ceremony.",
      };
    }

    const candidates = [];
    // The champion must match the scoreboard shown under the awards, so its totals count, even for a
    // player whose phone dropped for a moment.
    const botNames = new Set(log.flatMap(e => e.bots || []));
    const board = Object.create(null);
    for (const [name, count] of Object.entries(n.wins || {})) {
      if (!isAutoBot(name) && !botNames.has(name)) board[name] = count;
    }
    const top = topKeys(board);
    if (top.best >= 1) {
      const tied = top.names.length > 1;
      candidates.push({
        id:"champion", icon:"👑", title:tied ? "Co-Champions" : "Night Champion", winners:top.names,
        line:tied ? "Tied on " + top.best + (top.best === 1 ? " win" : " wins") + " each. Rematch pending." : top.best + (top.best === 1 ? " win" : " wins") + " tonight. The trophy shelf just got crowded.",
      });
    }
    if (bestClose) {
      candidates.push({
        id:"close", icon:"⚡", title:"Nerve of Steel", winners:bestClose.winners,
        line:"Won " + bestClose.title + " by " + bestClose.detail + ". Ice in the veins.",
      });
    }
    let bestDry = 0, comebackWinners = [], comebackText = "";
    for (const [p, info] of Object.entries(comeback)) {
      if (info.dry > bestDry) {
        bestDry = info.dry;
        comebackWinners = [p];
        comebackText = info.title;
      } else if (info.dry === bestDry) {
        comebackWinners.push(p);
      }
    }
    if (bestDry >= 2 && comebackWinners.length) {
      comebackWinners.sort();
      candidates.push({
        id:"comeback", icon:"🔄", title:"Plot Twist", winners:comebackWinners,
        line:comebackWinners.length === 1
          ? "Bounced back after " + bestDry + " winless games to take " + comebackText + "."
          : "Never counted out — bounced back after " + bestDry + " winless games each.",
      });
    }
    const streakTop = topKeys(bestRun);
    if (streakTop.best >= 2) {
      candidates.push({
        id:"streak", icon:"🔥", title:"On a Roll", winners:streakTop.names,
        line:streakTop.names.length === 1
          ? streakTop.best + " wins in a row. Somebody check the dice."
          : streakTop.best + " wins in a row each. Unstoppable company.",
      });
    }
    if (top.best >= 2) {
      const leaderSet = new Set(top.names);
      const chasers = new Map();
      for (const e of log) {
        const bots = new Set(e.bots || []), cov = new Set(e.covered || []);
        const leadersPresent = top.names.every(p => e.players.includes(p) && !cov.has(p));
        if (!leadersPresent) continue;
        for (const w of e.winners) {
          if (!bots.has(w) && !cov.has(w) && !leaderSet.has(w) && !chasers.has(w)) {
            chasers.set(w, gameLabel(e));
          }
        }
      }
      if (chasers.size) {
        const names = [...chasers.keys()].sort();
        candidates.push({
          id:"crownChaser", icon:"🎯", title:"Crown Chaser", winners:names,
          line:names.length === 1
            ? "Stole a win off " + joinNames(top.names) + " in " + chasers.get(names[0]) + "."
            : "Took wins off " + joinNames(top.names) + " tonight.",
        });
      }
    }
    if (bestSilver && (!bestClose || bestSilver.winners.some(w => !bestClose.winners.includes(w)))) {
      candidates.push({
        id:"silverLining", icon:"🥈", title:"Photo Finish", winners:bestSilver.winners,
        line:"Pushed " + bestSilver.against + " right to the wire in " + bestSilver.title + " (" + bestSilver.detail + ").",
      });
    }
    const wonCounts = Object.create(null);
    for (const [p, set] of Object.entries(gamesWon)) if (set.size >= 2) wonCounts[p] = set.size;
    const allRound = topKeys(wonCounts);
    if (allRound.best >= 2) {
      candidates.push({
        id:"allRounder", icon:"🌟", title:"All-Rounder", winners:allRound.names,
        line:"Won " + allRound.best + " different games tonight. Dangerously versatile.",
      });
    }
    const playedDistinct = Object.create(null);
    for (const [p, set] of Object.entries(gamesPlayed)) if (set.size >= 2) playedDistinct[p] = set.size;
    const variety = topKeys(playedDistinct);
    if (variety.best >= 2) {
      candidates.push({
        id:"variety", icon:"🎲", title:"Variety Act", winners:variety.names,
        line:"Played " + variety.best + " different games tonight. Loves a bit of everything.",
      });
    }
    const regular = topKeys(plays);
    if (regular.best >= 2) {
      const allOf = regular.best === n.games ? "all " + regular.best : String(regular.best);
      candidates.push({
        id:"regular", icon:"🪑", title:"Iron Stamina", winners:regular.names,
        line:"Played " + allOf + " games tonight. Still smiling.",
      });
    }
    const lastEntry = log.at(-1);
    const lastWinners = lastEntry ? lastEntry.winners.filter(p => !(lastEntry.bots || []).includes(p) && !(lastEntry.covered || []).includes(p)).sort() : [];
    if (lastWinners.length && lastWinners.some(w => !top.names.includes(w))) {
      candidates.push({
        id:"closer", icon:"🎉", title:"Grand Finale", winners:lastWinners,
        line:"Signed off the night with a win in " + gameLabel(lastEntry) + ".",
      });
    }
    const firstEntry = log[0];
    const firstWinners = log.length >= 3 && firstEntry ? firstEntry.winners.filter(p => !(firstEntry.bots || []).includes(p) && !(firstEntry.covered || []).includes(p)).sort() : [];
    if (firstWinners.length && firstWinners.some(w => !top.names.includes(w))) {
      candidates.push({
        id:"opener", icon:"🎬", title:"Tone Setter", winners:firstWinners,
        line:"Won the opening game (" + gameLabel(firstEntry) + ") and set the pace.",
      });
    }

    return { games:n.games, players:playerCount, items:pickAwards(candidates, 5), note:"" };
  }
  return { seats, rules, howTo, confetti, callout, hush, cheers, cheer, night, tally, standing, resetNight, awards };
})();
