function sea() {
  seaShots = s.seaShots ||= seaShots;
  s.shots ||= [];
  const fleet = (s.fleet ||= GamesBoardSonar.createFleet());
  if (!fleet.ships.length) {
    if (s.ships) fleet.ships = [...s.ships];
    else GamesBoardSonar.placeFleet(fleet, fleet.lengths, gameRandom);
  }
  if (s.solo) return fleetDuel(fleet);
  const ships = fleet.ships;
  const rows = "ABCDEFG";
  const coordinate = (i) => rows[Math.floor(i / 7)] + ((i % 7) + 1);
  function play() {
    actions = [];
    const hits = s.shots.filter((i) => ships.includes(i)).length,
      left = seaShots - s.shots.length;
    const done = hits === 9 || left <= 0;
    const recon = GamesBoardSonar.tacticalRecon(fleet, s.shots);
    const sunkSet = new Set(recon.sunkCells);
    const rowInfo =
      Array.isArray(s.pulse) && s.pulse.length
        ? GamesBoardSonar.rowRecon(fleet, s.pulse[0], s.shots)
        : null;
    const board = grid(
      7,
      Array.from({ length: 49 }, (_, i) => {
        const fired = s.shots.includes(i),
          ship = ships.includes(i),
          sunk = sunkSet.has(i);
        return btn(
          fired ? (sunk ? "✕" : ship ? "✹" : "·") : done && ship ? "◆" : coordinate(i),
          () => {
            s.shots.push(i);
            s.step++;
            sound(ship ? "hit" : "miss");
            play();
            focusNextTarget(i);
          },
          fired
            ? sunk
              ? "hit sunk"
              : ship
                ? "hit"
                : "miss"
            : done && ship
              ? "primary"
              : rowInfo && !rowInfo.clear && rowInfo.row === Math.floor(i / 7)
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
          recon.sunkCount +
          "/3 sunk · " +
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
            symbol("radar")+" Sonar pulse",
            () => {
              s.scanning = true;
              play();
            },
            "primary",
          )
        : rowInfo
          ? "<b>Row " +
            rows[rowInfo.row] +
            (rowInfo.clear
              ? " · Clear (0 left)"
              : " · " +
                rowInfo.remaining +
                " left (" +
                rowInfo.west +
                " in 1–3, " +
                rowInfo.east +
                " in 4–7)") +
            "</b>"
          : "<b>Row " +
            rows[s.pulse[0]] +
            " · " +
            s.sonarResult +
            " ship cells</b>";
    const status = recon.roster
      .map(
        (ship) =>
          '<p class="vessel">' + vesselArt(ship.length) +
          ship.name +
          " &nbsp; " +
          (ship.sunk
            ? "Sunk (" + ship.length + ")"
            : "◉".repeat(ship.hits) + "○".repeat(ship.remaining)) +
          "</p>",
      )
      .join("");
    let lastReport = "";
    if (recon.lastShot) {
      const ls = recon.lastShot;
      if (ls.sunk) {
        lastReport = "<p><b>" + coordinate(ls.cell) + " · Sunk " + ls.shipName + " (" + ls.shipLength + ")!</b></p>";
      } else if (ls.hit) {
        lastReport =
          "<p>" +
          coordinate(ls.cell) +
          " · Hit" +
          (recon.bearing ? " · " + recon.bearing + " track" : "") +
          "</p>";
      } else {
        lastReport =
          "<p>" +
          coordinate(ls.cell) +
          " · Miss" +
          (recon.nearestDistance !== null
            ? " · Nearest signal: " +
              recon.nearestDistance +
              (recon.nearestDistance === 1 ? " cell" : " cells")
            : "") +
          "</p>";
      }
    }
    draw(
      '<section class="naval">' +
        chartFrame(board) +
        panel(
          "<div class=tag>FLEET REPORT</div><h2>" +
            left +
            " shots left</h2>" +
            status +
            lastReport +
            scan,
        ) +
        "</section>",
    );
  }
  play();
}
