function face(i) {
  return (
    '<span class="portrait" style="background-position:' +
    ((i % 4) * 100) / 3 +
    "% " +
    (Math.floor(i / 4) * 100) / 3 +
    '%"></span>'
  );
}
function faces() {
  const O = GamesBoardOdd;
  s.list ||= shuffle(Array.from({ length: 16 }, (_, i) => i));
  if (teams > 1 && !s.duel) {
    s.duel = O.createDuel(16, 2, gameRandom);
  }
  if (s.duel) {
    teams = 2;
    turn = s.duel.turn;
    score = [...s.duel.scores];
    s.deduction = s.duel.puzzles[s.duel.turn];
  } else {
    s.deduction ||= O.createDeduction(16, gameRandom);
  }
  const features = O.characterFeatures;
  const qLabels = ["Hat?", "Glasses?", "Smiling?", "Beard?"];
  function play() {
    actions = [];
    const duel = s.duel;
    if (duel) {
      teams = 2;
      turn = duel.turn;
      score = [...duel.scores];
      s.deduction = duel.puzzles[duel.turn];
    }
    const d = s.deduction;
    const eliminated = (i) =>
      d.asked.some((k) => features(i)[k] !== d.answers[k]);
    const remaining = s.list.filter((i) => !eliminated(i)).length;
    const points = 5 - d.asked.length;
    const questions = qLabels
      .map((q, j) => {
        const key = O.features[j],
          used = d.asked.includes(key);
        return btn(
          q + (used ? (d.answers[key] ? " Yes" : " No") : ""),
          () => {
            if (duel) {
              const res = O.askDuelFeature(duel, key);
              duel.lastLog =
                player(res.team) +
                " asked " +
                q +
                " " +
                (res.answer ? "Yes" : "No");
              s.step++;
            } else {
              d.answers[key] = O.askFeature(d, key, features(d.secret));
            }
            play();
          },
          used ? "hit" : "",
          used,
        );
      })
      .join("");
    const cards = s.list
      .map((i, n) =>
        btn(
          face(i) + "<small>" + portraitNames[i] + " · " + (n + 1) + "</small>",
          () => {
            if (duel) {
              const res = O.guessDuelCharacter(duel, i, gameRandom);
              s.step++;
              sound(res.won ? "hit" : "miss");
              duel.lastLog =
                player(res.team) +
                (res.won
                  ? " found Face " + (s.list.indexOf(res.secret) + 1) + " (+" + res.points + " pts)"
                  : " missed (was Face " + (s.list.indexOf(res.secret) + 1) + ")");
              score = [...duel.scores];
              if (res.matchComplete) {
                const summary = duel.history
                  .map(
                    (r, idx) =>
                      "<small>Round " +
                      (idx + 1) +
                      " · " +
                      r
                        .map(
                          (entry, t) =>
                            player(t) +
                            " " +
                            (entry.won ? "+" + entry.points : "0") +
                            " (" +
                            entry.asked +
                            "q)",
                        )
                        .join(" · ") +
                      "</small><br>",
                  )
                  .join("");
                return finish(summary);
              }
              return play();
            }
            const win = i === d.secret;
            end(
              (win
                ? "You found me! +" + points + " points"
                : "It was face " + (s.list.indexOf(d.secret) + 1)) +
                face(d.secret) +
                "<small>" +
                d.asked.length +
                " questions · " +
                remaining +
                " candidates</small>",
            );
          },
          eliminated(i) ? "suspect out" : "suspect",
          eliminated(i),
        ).replace("<button", '<button aria-label="Face '+(n+1)+'"'),
      )
      .join("");
    const meta = duel
      ? "<b>Round " +
        (duel.round + 1) +
        "/" +
        duel.rounds +
        " · " +
        remaining +
        " left · " +
        points +
        " pts</b>"
      : "<b>" +
        remaining +
        " left · " +
        points +
        " pts</b>";
    draw(
      row(questions + meta) +
        (duel && duel.lastLog ? "<small>" + safeText(duel.lastLog) + "</small>" : "") +
        grid(8, cards, "suspects"),
    );
  }
  play();
}
