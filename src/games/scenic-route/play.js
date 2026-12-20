const milestones = [
  [
    "The world opens up",
    "First pay day",
    "A place of your own",
    "Making time",
    "The long view",
    "Your next adventure",
  ],
  [
    "A letter from college",
    "A growing company",
    "A cottage for sale",
    "A change of pace",
    "A ticket around the world",
    "Life after work",
  ],
];
function life() {
  const L = GamesBoardLife,
    state = (s.life ||= L.createLifeState(teams));
  s.route ||= Array.from({ length: 6 }, () => rand(2));
  s.paths ||= Array.from({ length: teams }, () => []);
  function play() {
    actions = [];
    const chapter = Math.floor(s.step / teams),
      path = s.paths[turn];
    const offers = L.lifeOptions(chapter);
    const bonus = s.route[chapter] === 0 ? 1 : 2;
    function choose(choice, index) {
      L.chooseLifeAction(state, turn, choice.id, chapter);
      if (index === bonus) state.happiness[turn] += 2;
      if (choice.id === "mentor")
        state.legacy[turn] += Math.floor(state.career[turn] / 2);
      if (choice.id === "retire")
        state.happiness[turn] += state.experience[turn];
      if (choice.id === "work" && path.includes("home")) state.cash[turn] += 3;
      path.push(choice.id);
      score[turn] = L.lifeScore(state, turn);
      next();
      if (++s.step === 6 * teams) finish();
      else play();
    }
    draw(
      panel(
        "<div class=tag>CHAPTER " +
          (chapter + 1) +
          " / 6</div><h2>" +
          milestones[s.route[chapter]][chapter] +
          "</h2>" +
          row(
            ["cash", "career", "experience", "happiness", "legacy"]
              .map(
                (k) =>
                  "<b>" +
                  k[0].toUpperCase() +
                  k.slice(1) +
                  " " +
                  state[k][turn] +
                  "</b>",
              )
              .join(""),
          ) +
          grid(
            3,
            offers
              .map((c, i) => {
                let extra = i === bonus ? "<br>+2 happiness today" : "";
                if (c.id === "mentor")
                  extra +=
                    "<br>+" +
                    Math.floor(state.career[turn] / 2) +
                    " legacy from career";
                if (c.id === "retire")
                  extra +=
                    "<br>+" +
                    state.experience[turn] +
                    " happiness from experience";
                if (c.id === "work" && path.includes("home"))
                  extra += "<br>+3 coins from home";
                return btn(
                  c.label + extra,
                  () => choose(c, i),
                  i === bonus ? "primary" : "",
                  state.cash[turn] < c.cost,
                );
              })
              .join(""),
            "journey",
          ) +
          "<small>" +
          (path.length
            ? path.join(" → ")
            : "Every two coins score one point. Career and experience count double.") +
          "</small>",
      ),
    );
  }
  play();
}
