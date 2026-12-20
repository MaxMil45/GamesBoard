function sea() {
  seaShots = s.seaShots ||= seaShots;
  s.shots ||= [];
  const fleet = (s.fleet ||= GamesBoardSonar.createFleet());
  if (!fleet.ships.length) {
    if (s.ships) fleet.ships = [...s.ships];
    else GamesBoardSonar.placeFleet(fleet, fleet.lengths, gameRandom);
  }
  const ships = fleet.ships;
  const rows = "ABCDEFG";
  const coordinate = (i) => rows[Math.floor(i / 7)] + ((i % 7) + 1);
  function play() {
    actions = [];
    const hits = s.shots.filter((i) => ships.includes(i)).length,
      left = seaShots - s.shots.length;
    const done = hits === 9 || left <= 0;
    const board = grid(
      7,
      Array.from({ length: 49 }, (_, i) => {
        const fired = s.shots.includes(i),
          ship = ships.includes(i);
        return btn(
          fired ? (ship ? "✹" : "·") : done && ship ? "◆" : coordinate(i),
          () => {
            s.shots.push(i);
            s.step++;
            sound(ship ? "hit" : "miss");
            play();
          },
          fired
            ? ship
              ? "hit"
              : "miss"
            : done && ship
              ? "primary"
              : s.pulse?.includes(Math.floor(i / 7))
                ? "echo"
                : "",
          done || fired || s.scanning,
        );
      }).join(""),
      "compact ocean",
    );
    if (done) {
      end(
        (hits === 9 ? "Fleet found!" : "Out of shots") +
          " · " +
          hits +
          "/9 hits · " +
          s.shots.length +
          " shots",
      );
      $.querySelector(".result").insertAdjacentHTML("beforeend", board);
      return;
    }
    const scan = s.scanning
      ? grid(
          4,
          Array.from(rows, (letter, r) =>
            btn("Row " + letter, () => {
              s.sonarResult = GamesBoardSonar.useSonar(fleet, r);
              s.pulse = [r];
              s.scanning = false;
              play();
            }),
          ).join("") +
            btn("Cancel", () => {
              s.scanning = false;
              play();
            }),
        )
      : fleet.abilities.sonar
        ? btn(
            "Sonar pulse",
            () => {
              s.scanning = true;
              play();
            },
            "primary",
          )
        : "<b>Row " +
          rows[s.pulse[0]] +
          " · " +
          s.sonarResult +
          " ship cells</b>";
    let offset = 0;
    const status = fleet.lengths
      .map((length, i) => {
        const damage = ships
          .slice(offset, (offset += length))
          .filter((n) => s.shots.includes(n)).length;
        return (
          "<p>" +
          ["Carrier", "Cruiser", "Patrol"][i] +
          " &nbsp; " +
          (damage === length
            ? "Sunk"
            : "◉".repeat(damage) + "○".repeat(length - damage)) +
          "</p>"
        );
      })
      .join("");
    const last = s.shots[s.shots.length - 1];
    draw(
      '<section class="naval">' +
        board +
        panel(
          "<div class=tag>FLEET REPORT</div><h2>" +
            left +
            " shots left</h2>" +
            status +
            (last === undefined
              ? ""
              : "<p>" +
                coordinate(last) +
                (ships.includes(last) ? " · Hit" : " · Miss") +
                "</p>") +
            scan,
        ) +
        "</section>",
    );
  }
  play();
}
