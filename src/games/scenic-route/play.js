function formatLifeDeltas(choice) {
  const parts = [];
  if (choice.delta.cash > 0)
    parts.push("+" + choice.delta.cash + (choice.delta.cash === 1 ? " coin" : " coins"));
  if (choice.delta.career > 0) parts.push("+" + choice.delta.career + " career");
  if (choice.delta.experience > 0) parts.push("+" + choice.delta.experience + " exp");
  if (choice.delta.happiness > 0) parts.push("+" + choice.delta.happiness + " happiness");
  if (choice.delta.legacy > 0) parts.push("+" + choice.delta.legacy + " legacy");
  return parts.join(" · ");
}

function formatLifeCost(choice) {
  if (choice.cost === 0) return "Free";
  const unit = choice.cost === 1 ? " coin" : " coins";
  if (!choice.affordable) return "Need " + choice.cost + unit;
  if (choice.cost < choice.baseCost)
    return "−" + choice.cost + unit + " (was " + choice.baseCost + ")";
  return "−" + choice.cost + unit;
}

function formatLifeBreakdown(L, state, paths, count) {
  return Array.from({ length: count }, (_, i) => {
    const info = L.lifeBreakdown(state, i, paths[i]);
    const p = info.points;
    const summary =
      "Cash " +
      p.cash +
      " · Career " +
      p.career +
      " · Exp " +
      p.experience +
      " · Happiness " +
      p.happiness +
      " · Legacy " +
      p.legacy;
    const journey = info.pathNames.length ? " · " + info.pathNames.join(" → ") : "";
    return (
      "<small><b>" +
      player(i) +
      " · " +
      info.archetype +
      "</b> — " +
      summary +
      journey +
      "</small><br>"
    );
  }).join("");
}

function life() {
  const L = GamesBoardLife,
    state = (s.life ||= L.createLifeState(teams));
  s.route ||= Array.from({ length: 6 }, () => rand(2));
  s.paths ||= Array.from({ length: teams }, () => []);

  function play() {
    actions = [];
    const chapter = Math.floor(s.step / teams),
      path = s.paths[turn],
      view = L.lifeChapterView(state, turn, chapter, s.route[chapter], path),
      ev = view.event;

    function choose(choice) {
      L.applyLifeTurn(state, turn, choice.id, chapter, s.route[chapter], path);
      score[turn] = L.lifeScore(state, turn);
      next();
      if (++s.step === 6 * teams) {
        finish(formatLifeBreakdown(L, state, s.paths, teams));
      } else {
        play();
      }
    }

    const journeyText = path.length
      ? L.lifeBreakdown(state, turn, path).pathNames.join(" → ")
      : "2 coins = 1 pt · Career & experience count double · Earlier choices unlock later events.";

    draw(
      routeMap(chapter) + panel(
        "<div class=tag>CHAPTER " +
          (chapter + 1) +
          " / 6 · " +
          ev.tag.toUpperCase() +
          "</div><h2>" +
          ev.title +
          "</h2><small>" +
          ev.summary +
          "</small>" +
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
            view.choices
              .map((c) => {
                const pts = (c.scoreDelta >= 0 ? "+" : "") + c.scoreDelta + " pts";
                const tag = c.notes.length ? " · " + c.notes.join(" · ") : "";
                const label =
                  "<b>" +
                  c.name +
                  "</b><br>" +
                  formatLifeCost(c) +
                  " · " +
                  pts +
                  "<br>" +
                  formatLifeDeltas(c) +
                  (tag ? "<br><small>" + tag.slice(3) + "</small>" : "");
                return btn(
                  label,
                  () => choose(c),
                  c.isSpotlight ? "primary" : "",
                  !c.affordable,
                );
              })
              .join(""),
            "journey",
          ) +
          "<small>" +
          journeyText +
          "</small>",
      ),
    );
  }
  play();
}
