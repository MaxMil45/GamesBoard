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
  const d = (s.deduction ||= GamesBoardOdd.createDeduction(16, gameRandom));
  s.list ||= shuffle(Array.from({ length: 16 }, (_, i) => i));
  const features = GamesBoardOdd.characterFeatures;
  function play() {
    actions = [];
    const eliminated = (i) =>
      d.asked.some((k) => features(i)[k] !== d.answers[k]);
    const remaining = s.list.filter((i) => !eliminated(i)).length;
    const points = 5 - d.asked.length;
    const questions = ["Hat?", "Glasses?", "Smiling?", "Beard?"]
      .map((q, j) => {
        const key = GamesBoardOdd.features[j],
          used = d.asked.includes(key);
        return btn(
          q + (used ? (d.answers[key] ? " Yes" : " No") : ""),
          () => {
            d.answers[key] = GamesBoardOdd.askFeature(
              d,
              key,
              features(d.secret),
            );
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
          face(i) + "<small>Face " + (n + 1) + "</small>",
          () => {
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
        ),
      )
      .join("");
    draw(
      row(questions + "<b>" + remaining + " left · " + points + " pts</b>") +
        grid(8, cards, "suspects"),
    );
  }
  play();
}
