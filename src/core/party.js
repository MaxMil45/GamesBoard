// Shared by the TV and the phones: how to play each game, and the winner's confetti.
const GamesBoardParty = (() => {
  // One colour for every seat, the same on the TV and on the phones.
  const seats = ["#42d8dc","#ff8059","#ce95ff","#ffda4c","#8fe07a","#ff9fc6","#7f9dff","#f2ede0","#d09a62","#ff5d6c"];
  // Short enough to read before a match. Keys are the names on the boxes.
  // The Listen button tells the same rules in its own words. If a rule changes, change tools/voice.py too.
  const rules = {
    "Codewords": [
      ["Goal", "Find all of your team’s agents on the grid before the other team finds theirs."],
      ["Clue", "One player on each team takes the secret key on their phone and gives one dictionary word and a number. Switch Names on before the match to allow names like Paris or Einstein, or to put famous people and characters on some of the cards."],
      ["Guess", "The rest of the team picks words, at least one and up to one more than the number. A wrong pick ends the turn."],
      ["0 and ∞", "A clue can be for 0 words, meaning none of yours fit it, or for ∞. Both let the team guess as often as they dare."],
      ["Phones", "Drag people into Team 1 or Team 2 before you start, up to six phones each. Guessers tap the words. If your team shares one phone, pass it back after hiding the key. My notes, under the words, is a private notepad."],
      ["Timer", "If it is on, each clue and each set of guesses has its own time. Run out and the turn ends."],
      ["Careful", "Pick the Blackout card and your team loses at once."],
      ["Themes", "Before a match, choose a topic or type your own words. Press Words for 25 or 36 cards. Mix in classic makes about half of them everyday words."]],
    "Trivial Chase": [
      ["Goal", "Collect six gems, one for each topic. Points win the first few, and the final hands out the rest."],
      ["Quick Fire", "Everyone answers at once, and faster is worth more. Every question is a different kind, from hidden pictures to true or false. A run of right answers and harder questions score more."],
      ["Tricks and bets", "In question rounds you see the topic first. Use Double Up, Fifty-Fifty or Big Freeze, once each in a show. On a round’s last question, bet up to 300 points."],
      ["Snatch!", "Grab the right answers off the board before anyone else. One wrong pick and you’re out of that board."],
      ["Top of the List", "Oldest, biggest, made the most money? Tap one answer each. The nearer the top of the list, the more points."],
      ["Call the Topic", "Take turns to choose the topic. Everybody answers, and it’s worth double to whoever chose."],
      ["Stop, Thief!", "The fastest right answer steals up to 150 points from a player of their choice."],
      ["The Gem Final", "Six topics, each with a gem to win. Pick the right one of two. One wrong answer and you’re out until the next topic. The last one standing takes the gem, or everyone who gets through four questions."],
      ["Winning", "Six gems wins on the spot. If nobody gets there, most gems wins, and points settle a tie."],
      ["Before a match", "Choose Easy, Normal or Hard questions. For the board game, change Style to Gem wheel."]],
    "Oligopoly": [
      ["Goal", "Be the last team with money, or the richest when the rounds run out."],
      ["Turn", "Roll two dice. Buy the city you land on or auction it to everyone. Doubles roll again."],
      ["Build", "Own a whole colour set to double its rent, then add houses and a hotel."],
      ["Deals", "Offer a trade from your phone at any time. Mortgage a deed when you are short."],
      ["Quick start", "Turn on Quick start before a match to deal each team an equal handful of deeds, paid from starting cash. Nobody starts below £300 or with a complete set. You can also change starting cash, double pay for landing exactly on Start or win £250 at Rest Stop."],
      ["Fair start", "Teams that move later begin with a little more cash. You can switch this off before a match."]],
    "The Road of Life": [
      ["Goal", "Retire with the most money."],
      ["Start", "College costs a loan but leads to better jobs. A career pays straight away. Both are worth about the same."],
      ["Turn", "Spin and drive. You are paid only when you reach or pass a Pay Day. Red spaces make every car stop."],
      ["Spin again", "Stop exactly on a Pay Day in our edition for a promotion and another spin. In Classic, yellow event spaces and red stops let you spin again."],
      ["Family or night school", "Halfway along you choose: spin for a baby or twins, or pay for night school and earn more every Pay Day."],
      ["Round games", "After every full round everyone plays a little game for a prize. You can switch these off before a match."],
      ["Jobs", "See what every job pays under All jobs and salaries on the TV, or on your phone."],
      ["Life moments", "Star spaces give you a memory to keep. The card shows what it is worth at the end."],
      ["Classic", "Traditional rules: insurance, shares, early loan repayment and a spin for your house. A rival who spins your job’s lucky number pays you."],
      ["Classic extras", "Before spinning, you can pay once to cover matching accident bills. A £50,000 share pays £10,000 whenever anyone spins its number, even after retirement. A slump can take it away."],
      ["Hearts, learning and skills", "A Classic option: win on points from family, study, work and money."],
      ["At the end", "Cash, house, children and life moments add up. Loans count against you."]],
    "Risky Isles": [
      ["Goal", "Take over the world, or hold the most when the rounds run out."],
      ["Reinforce", "You get armies for the lands you hold, with a bonus for a whole continent."],
      ["Attack", "Roll against a neighbour, or attack until it is settled. The highest dice are compared and ties go to the defender."],
      ["Move", "Finish by moving armies once along your own lands."],
      ["Cards", "Conquer at least one land to earn a card. Trade sets of three for more armies."],
      ["Maps", "Before a match, choose the world with optional extra crossings, the Lost Isles with whirlpools, or Starfall with 24 docks across six stations."],
      ["Fair start", "Teams that move later begin with a few extra armies. You can switch this off."],
      ["Secret missions", "Switch them on and every team gets its own goal: two whole continents, lots of land, or a rival to knock out. Yours is on your phone. Finish it on your turn, from round 2, to win."],
      ["Surprises", "Switch them on before a match and storms, uprisings or lucky breaks can strike at any time. They never knock a team out."]],
    "Guess Which": [
      ["Goal", "Name the other side’s mystery face first."],
      ["Turn", "Type a yes or no question, or say it out loud. The faces it rules out flip down."],
      ["Answers", "The other player answers: tap Yes or No, or type it in your own words. Tell the truth!"],
      ["Guess", "Instead of asking, tap a face or type a name to guess. Right wins, wrong loses."],
      ["Fair start", "If the side that went first gets it right, the other has one last guess. If both are right, a four-face shoot-out decides it. You can switch this off."]],
    "Battlefleet": [
      ["Goal", "Sink all five enemy ships."],
      ["Set up", "Place your fleet where nobody can see it: on your phone, drag to move and tap to turn."],
      ["Turn", "Fire at one square. Red is a hit, white is a miss."],
      ["Salvo", "With Salvo on, you fire one shot for each ship you still have. With Fair start, the very first turn has only three shots."],
      ["Special bombs", "When switched on, each side gets a Big blast (five squares), a Torpedo (runs along a row until it hits) and a Sonar (counts ship squares nearby), once each. Using one takes the place of a shot."]],
    "You Know": [
      ["Goal", "Get rid of all your cards first."],
      ["Turn", "Match the colour, number or symbol on the pile, or draw a card."],
      ["One card left", "Press You know! before the next player starts, or anyone can catch you."],
      ["Wild Draw Four", "Without stacking, playing it while holding the current colour is a bluff. Accept and draw four, or challenge. Catch a bluff and they draw four. Guess wrong and you draw six."],
      ["Same numbers", "Switch this house rule on to put down every card you hold of one number in a single turn. The last one sets the colour."],
      ["House rules", "Stacking, sevens and zeros, jump in and more can be switched on before a match."],
      ["Extra packs", "Mischief adds 16 cards. Carnival adds eight more. Spotlight targets the rival with fewest cards. Wild Gust passes one random card from each hand to the next."]],
    "Mafia": [
      ["Goal", "The town must vote out the Mafia. The Mafia win when they are as many as everyone else."],
      ["Night", "Everyone chooses someone on their phone at the same time, so nobody can tell who has a power."],
      ["Roles", "The Mafia pick a victim. The Doctor protects one player. The Detective learns whether one player is Mafia."],
      ["Extra roles", "Switch on more roles before a match, or make up your own with any name. Off to begin with."],
      ["Day", "See who did not wake up, then talk. Lie if you have to. Tap a name to point at them on the TV."],
      ["Vote", "Votes stay secret until everyone has voted. The most votes leaves town, and a tie sends nobody away."],
      ["Ghosts", "Once you are out you see every role. Guess who the Mafia will visit next, and tell nobody."],
      ["Players", "Five to ten, best with a phone each. There is one Mafia player up to seven and two from eight."],
      ["Balanced town", "A Bodyguard joins towns of eight or nine unless you pick your own extra roles, and early votes never win it for the Jester. You can switch this off."]],
  };

  // The same rules at a glance: a picture and a few words. Shown before a match on the TV and phones, and on top of the full rules.
  const pictures = {
    "Codewords": [["🕵️", "One clue", "Your clue-giver says one word and a number."], ["👆", "Tap your agents", "Find the words that fit the clue."],
      ["💀", "Dodge the Blackout", "Pick that card and you lose at once."], ["🏁", "Find them all", "First team to uncover every agent wins."]],
    "Trivial Chase": [["⚡", "Quick Fire", "Pictures, true or false and more. Faster scores more."], ["🫳", "Snatch!", "Grab right answers off the board before the others."],
      ["🥇", "Top of the List", "Which is oldest? Biggest? Pick the best one."], ["💎", "Win six gems", "Points win gems. Then survive the final to take the rest."]],
    "Trivial Chase wheel": [["🎲", "Roll", "Move round the wheel and pick your topic."], ["❓", "Answer", "Get it right and you roll again."],
      ["💎", "Collect gems", "Answer on a big space to win its gem."], ["🏆", "Final question", "Fill your gems, then answer one last question."]],
    "Oligopoly": [["🎲", "Roll", "Move round the world and collect pay at Start."], ["🏙️", "Buy", "Buy the city you land on, or it goes to auction."],
      ["🏨", "Build", "Own a whole colour, add houses and charge more rent."], ["💸", "Bankrupt them", "The last team with money wins."]],
    "The Road of Life": [["🎓", "College or career", "Borrow and study, or start earning now."], ["🎡", "Spin and drive", "Move your car as far as the wheel says."],
      ["💷", "Pay Day", "Pass one to collect your salary."], ["🌴", "Retire rich", "The most money at the end wins."]],
    "The Road of Life for a full life": [["🎓", "College or career", "Borrow and study, or start earning now."], ["🎡", "Spin and drive", "Avoid your rivals’ lucky numbers."],
      ["❤️", "Live a full life", "Family, learning and skills all score points."], ["🌴", "Retire happy", "The most points at the end wins."]],
    "Risky Isles": [["➕", "Reinforce", "Place your new armies on your lands."], ["⚔️", "Attack", "Roll against a neighbour. Ties go to the defender."],
      ["🚚", "Move", "Shift armies once, then end your turn."], ["🌍", "Conquer", "Take over the world, or hold the most at the end."]],
    "Guess Which": [["🤫", "Secret face", "Each side has a mystery face. Keep it hidden!"], ["🙋", "Ask", "“Do they have a hat?” The other player says yes or no."],
      ["👇", "Flip", "Faces that don’t fit go down."], ["🎯", "Guess", "Name their face first to win. Wrong loses!"]],
    "Battlefleet": [["🚢", "Hide your fleet", "Drag your ships. Tap one to turn it."], ["🎯", "Fire", "Pick a square and hope for a ship."],
      ["💥", "Hit or miss", "Red is a hit, white is a miss."], ["🌊", "Sink all five", "First to sink the whole enemy fleet wins."]],
    "You Know": [["🃏", "Match", "Play the same colour, number or symbol."], ["➕", "Can’t play?", "Draw a card from the deck."],
      ["📣", "One card left?", "Shout “You know!” or get caught."], ["🏆", "Empty your hand", "First with no cards wins."]],
    "Mafia": [["🎭", "Secret roles", "Look at your phone and tell nobody."], ["🌙", "Night", "The Mafia choose someone in secret."],
      ["🗣️", "Day", "Talk, accuse and lie. Who did it?"], ["🗳️", "Vote", "Send someone away. Catch all the Mafia to win."]],
  };
  // One picture for each box.
  const badges = { "Codewords":["🕵️","#a5283c"], "Trivial Chase":["🧠","#6a3fc0"], "Oligopoly":["🏙️","#2c4fae"], "The Road of Life":["🚗","#a34590"], "Risky Isles":["🌍","#1f7a9c"], "Guess Which":["🤔","#b9551c"], "Battlefleet":["🚢","#1d6296"], "You Know":["🃏","#b3322b"], "Mafia":["🎭","#5b2a6e"] };
  function steps(title) {
    const list = document.createElement("ol");
    list.className = "steps-at-a-glance";
    for (const [picture, name, about] of pictures[title] || []) {
      const step = document.createElement("li");
      for (const [tag, text] of [["i", picture], ["b", name], ["span", about]]) step.append(Object.assign(document.createElement(tag), { textContent:text }));
      step.firstChild.setAttribute("aria-hidden", "true");
      list.append(step);
    }
    return list;
  }

  const wheelRules = [
      ["Goal", "Collect the target number of different gems, then win a final question in the centre."],
      ["Move", "Roll and choose a highlighted destination. Roll Again spaces give you another roll."],
      ["Answer", "A correct answer keeps your turn going. A miss or a timeout passes the dice."],
      ["Gems", "Answer correctly on a large topic space for its gem. A repeat colour never counts twice."],
      ["Centre", "Before you have enough gems, choose any topic here. Once you have enough, the next player picks your final topic in a multiplayer game."],
      ["Final", "Get it right to win. Miss and you must leave the centre and return for another try."]];

  function howTo(title, guide = title) {
    if (!rules[title] || document.querySelector("dialog[open]")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "how";
    dialog.dataset.tv = "";
    const heading = document.createElement("h2"), list = document.createElement("dl"), close = document.createElement("button"), listen = document.createElement("button"), foot = document.createElement("div");
    heading.textContent = "How to play " + title;
    const wheel = guide === "Trivial Chase wheel", full = guide === "The Road of Life for a full life";
    for (const [term, text] of wheel ? wheelRules : rules[title]) {
      const name = document.createElement("dt"), about = document.createElement("dd");
      name.textContent = term;
      about.textContent = full && term === "Goal" ? "Score the most points from money, hearts, learning and skills." : text;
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
    foot.append(close);
    // The recorded quiz show guide describes a different game.
    if (!wheel) foot.append(listen);
    dialog.append(heading, steps(guide), list, foot);
    document.body.append(dialog);
    dialog.showModal();
    // A remote cannot scroll the rules, so on a big screen long ones are set a little smaller until they fit.
    if (innerWidth >= 1000) for (let size = parseFloat(getComputedStyle(dialog).fontSize); size > 13 && dialog.scrollHeight > dialog.clientHeight + 1; size -= .5) dialog.style.fontSize = size - .5 + "px";
    // The buttons stay in view at the bottom, and reading starts at the top.
    close.focus({ preventScroll:true });
    dialog.scrollTop = 0;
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
  const NIGHT = 6 * 3600 * 1000, MAX_LOG = 40, SEAT_NAME_MAX = 16;
  const seatName = name => Array.from(String(name ?? "").replace(/[<>&"'`]/g, "").trim()).slice(0, SEAT_NAME_MAX).join("") || "Player";
  const nameKey = name => String(name ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  const fitSeatName = (base, n) => {
    const suffix = " (" + n + ")";
    const keep = Array.from(base).slice(0, Math.max(0, SEAT_NAME_MAX - suffix.length)).join("").trimEnd();
    return keep + suffix;
  };
  // Assign every seat a distinct shown name. First holder (by order, then seat) keeps it plain.
  // `kept` optionally holds the labels saved with a live match so numbers never swap or vanish.
  function assignNames(entries, kept = null) {
    const list = (Array.isArray(entries) ? entries : [])
      .filter(e => e && Number.isInteger(e.seat) && e.seat >= 0 && e.seat < 12)
      .map(e => {
        const base = seatName(e.name);
        return {
          seat: e.seat,
          base,
          baseKey: nameKey(base),
          claim: typeof e.claim === "string" ? e.claim : "",
          order: Number.isFinite(e.order) ? e.order : Infinity,
        };
      })
      .sort((a, b) => a.order - b.order || a.seat - b.seat);
    const shown = [], raw = [], labels = [], used = new Set(), claimedKept = new Set(), waiting = [];
    const keptByClaim = new Map();
    if (Array.isArray(kept)) {
      for (let i = 0; i < kept.length; i++) {
        const saved = kept[i];
        if (saved && typeof saved.claim === "string" && saved.claim) keptByClaim.set(saved.claim, i);
      }
    }
    for (const entry of list) {
      raw[entry.seat] = entry.base;
      const movedFrom = entry.claim && keptByClaim.has(entry.claim) ? keptByClaim.get(entry.claim) : -1;
      const fromIndex = movedFrom >= 0 ? movedFrom : entry.seat;
      const saved = kept?.[fromIndex];
      if (saved && typeof saved.name === "string" && saved.key === entry.baseKey && !claimedKept.has(fromIndex)) {
        const savedKey = nameKey(saved.name);
        if (savedKey && !used.has(savedKey)) {
          shown[entry.seat] = saved.name;
          labels[entry.seat] = { key: entry.baseKey, name: saved.name };
          used.add(savedKey);
          claimedKept.add(fromIndex);
          continue;
        }
      }
      waiting.push(entry);
    }
    if (Array.isArray(kept)) {
      for (let i = 0; i < kept.length; i++) {
        if (claimedKept.has(i) || shown[i] !== undefined || raw[i] !== undefined) continue;
        const saved = kept[i];
        if (saved && typeof saved.name === "string") {
          const savedKey = nameKey(saved.name);
          if (savedKey) {
            used.add(savedKey);
            labels[i] = { key: saved.key, name: saved.name };
          }
        }
      }
    }
    for (const entry of waiting) {
      let label = entry.base;
      if (used.has(nameKey(label))) {
        let n = 2;
        while (used.has(nameKey(fitSeatName(entry.base, n)))) n++;
        label = fitSeatName(entry.base, n);
      }
      shown[entry.seat] = label;
      labels[entry.seat] = { key: entry.baseKey, name: label };
      used.add(nameKey(label));
    }
    return { shown, raw, labels };
  }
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
  return { seats, rules, badges, steps, howTo, confetti, callout, hush, cheers, cheer, seatName, assignNames, night, tally, standing, resetNight, awards };
})();
