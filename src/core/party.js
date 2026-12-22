// Shared by the TV and the phones: how to play each game, and the winner's confetti.
const GamesBoardParty = (() => {
  // Short enough to read aloud before a match. Keys are the names on the boxes.
  const rules = {
    "Codewords": [
      ["Goal", "Find all of your team’s agents on the grid before the other team finds theirs."],
      ["Clue", "One player on each team sees the secret key on their phone and gives one word and a number."],
      ["Guess", "The rest of the team picks words, up to one more than the number. A wrong pick ends the turn."],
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
      ["Cards", "Conquer at least one land to earn a card. Trade sets of three for more armies."]],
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
      ["House rules", "Stacking, sevens and zeros, jump in and more can be switched on before a match."]],
  };

  function howTo(title) {
    if (!rules[title] || document.querySelector("dialog[open]")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "how";
    dialog.dataset.tv = "";
    const heading = document.createElement("h2"), list = document.createElement("dl"), close = document.createElement("button");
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
    dialog.onclose = () => dialog.remove();
    dialog.append(heading, list, close);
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
    for (let k = 0; k < 110; k++) {
      const bit = document.createElement("i");
      bit.style.cssText = "left:" + (k * 37 % 101) + "%;background:" + inks[k % inks.length] + ";animation-delay:" + (k * 53 % 140) / 100 +
        "s;animation-duration:" + (2.4 + (k * 29 % 17) / 10) + "s;--sway:" + ((k * 71 % 21) - 10) + "vw";
      layer.append(bit);
    }
    document.body.append(layer);
    setTimeout(() => layer.remove(), 6000);
  }
  return { rules, howTo, confetti };
})();
