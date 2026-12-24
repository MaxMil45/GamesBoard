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
      ["Deals", "Offer a trade from your phone at any time. Mortgage a deed when you are short."]],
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
  const NIGHT = 6 * 3600 * 1000;
  function night() {
    const empty = () => ({ at:0, games:0, wins:Object.create(null), last:"", run:0 });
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
        return {
          at: saved.at,
          games: saved.games,
          wins,
          last: typeof saved.last === "string" ? saved.last : "",
          run: Number.isInteger(saved.run) && saved.run >= 0 ? saved.run : 0,
        };
      }
    } catch {}
    return empty();
  }
  // `names` are the people who won, and `table` everyone who played.
  function tally(names, table) {
    const n = night(), unique = [...new Set(names)], sole = unique.length === 1 ? unique[0] : "";
    for (const name of table) if (!Object.hasOwn(n.wins, name)) n.wins[name] = 0;
    for (const name of unique) n.wins[name] = (Object.hasOwn(n.wins, name) ? n.wins[name] : 0) + 1;
    n.run = sole && sole === n.last ? n.run + 1 : sole ? 1 : 0;
    Object.assign(n, { last:sole, games:n.games + 1, at:Date.now() });
    try { localStorage.setItem("gamesboard:night", JSON.stringify(n)); } catch {}
    return n;
  }
  function resetNight() {
    try { localStorage.removeItem("gamesboard:night"); } catch {}
    return night();
  }
  const standing = n => Object.entries(n.wins).sort((a, b) => b[1] - a[1]);
  return { seats, rules, howTo, confetti, callout, hush, cheers, cheer, night, tally, standing, resetNight };
})();
