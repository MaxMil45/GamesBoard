// The captain receives only shot history and confirmed hits on unsunk ships.
function captainTarget(shots, contacts, random) {
  const available = Array.from({ length: 49 }, (_, i) => i).filter(
    (i) => !shots.includes(i),
  );
  const adjacent = (a, b) =>
    Math.abs((a % 7) - (b % 7)) +
      Math.abs(Math.floor(a / 7) - Math.floor(b / 7)) ===
    1;
  const priority = (cell) => {
    let weight = cell % 2 === 0 ? 1 : 0;
    for (const hit of contacts) {
      if (!adjacent(cell, hit)) continue;
      weight += 10;
      const beyond = hit + (hit - cell);
      if (contacts.includes(beyond) && adjacent(hit, beyond)) weight += 30;
    }
    return weight;
  };
  const scores = available.map(priority);
  const high = Math.max(...scores);
  const best = available.filter((_, i) => scores[i] === high);
  return best[Math.floor(random() * best.length)];
}

function defenceChart(fleet, strikes) {
  const ships = GamesBoardSonar.shipRoster(fleet, strikes);
  const overlay = ships
    .map((ship) => {
      const first = ship.cells[0],
        vertical = ship.cells[1] - first === 7;
      const length = ship.length * 100 - 12;
      return (
        '<g transform="translate(' +
        ((first % 7) * 100 + 50) +
        " " +
        (Math.floor(first / 7) * 100 + 50) +
        ") rotate(" +
        (vertical ? 90 : 0) +
        ') translate(-44 0)">' +
        '<path d="M0 -29 Q' +
        (length - 50) +
        " -47 " +
        length +
        " 0 Q" +
        (length - 50) +
        ' 47 0 29Z" stroke="#092533" stroke-width="7" fill="' +
        (ship.sunk ? "#744944" : "#b4cbc7") +
        '"/>' +
        '<path d="M12 -16H' +
        (length - 68) +
        "L" +
        (length - 34) +
        " 0 " +
        (length - 68) +
        ' 16H12Z" stroke="#416576" stroke-width="5" fill="#789aa5"/>' +
        ship.cells
          .map(
            (_, i) =>
              '<circle cx="' +
              (i * 100 + 44) +
              '" r="15" stroke="#dbe8e2" stroke-width="5" fill="#345563"/>',
          )
          .join("") +
        "</g>"
      );
    })
    .join("");
  const markers = strikes
    .map(
      (i) =>
        '<circle cx="' +
        ((i % 7) * 100 + 50) +
        '" cy="' +
        (Math.floor(i / 7) * 100 + 50) +
        '" r="21" fill="' +
        (fleet.ships.includes(i) ? "#f74726" : "#c9e9e9") +
        '" stroke="#172531" stroke-width="6"/>',
    )
    .join("");
  return chartFrame(
    '<div class="ocean home-waters"><svg viewBox="0 0 700 700" preserveAspectRatio="none">' +
      overlay +
      markers +
      "</svg></div>",
  );
}

function fleetDuel(fleet) {
  const rules = GamesBoardSonar;
  function deploy() {
    s.homeFleet = rules.placeFleet(rules.createFleet(), [4, 3, 2], gameRandom);
  }
  if (!s.homeFleet) deploy();
  const strikes = (s.strikes ||= []);
  function play() {
    actions = [];
    if (!s.step && s.placement) return arrangeShips(s.homeFleet, play);
    const report = rules.tacticalRecon(fleet, s.shots);
    const defence = rules.tacticalRecon(s.homeFleet, strikes);
    const victory = report.sunkCount === 3,
      lost = defence.sunkCount === 3;
    if (victory || lost) {
      end(
        (victory ? "Victory at sea" : "Your fleet was sunk") +
          "<br><small>" +
          s.shots.length +
          " salvos · " +
          report.sunkCount +
          " enemy ships sunk</small>",
      );
      return;
    }
    function fire(i) {
      s.shots.push(i);
      s.step++;
      sound(fleet.ships.includes(i) ? "hit" : "miss");
      if (!fleet.ships.every((cell) => s.shots.includes(cell))) {
        strikes.push(captainTarget(strikes, defence.activeHits, gameRandom));
      }
      play();
      focusNextTarget(i);
    }
    const target = grid(
      7,
      Array.from({ length: 49 }, (_, i) => {
        const fired = s.shots.includes(i),
          hit = fleet.ships.includes(i);
        return btn(
          fired
            ? hit
              ? "✹"
              : "·"
            : "ABCDEFG"[Math.floor(i / 7)] + ((i % 7) + 1),
          () => fire(i),
          fired ? (hit ? "hit" : "miss") : "",
          fired,
        );
      }).join(""),
      "compact ocean",
    );
    function outcome(r) {
      const shot = r.lastShot;
      if (!shot) return "";
      return (
        "ABCDEFG"[Math.floor(shot.cell / 7)] +
        ((shot.cell % 7) + 1) +
        " · " +
        (shot.sunk ? shot.shipName + " sunk" : shot.hit ? "Hit" : "Miss")
      );
    }
    const board = (title, r, chart, foot) =>
      '<section><div class="fleet-label"><b>' +
      title +
      "</b><span>" +
      (3 - r.sunkCount) +
      " ships afloat</span></div>" +
      chart +
      '<div class="fleet-action">' +
      foot +
      "</div></section>";
    draw(
      '<div class="fleet-duel">' +
        board(
          "Enemy waters",
          report,
          chartFrame(target),
          s.step
            ? "Your shot · " + outcome(report)
            : "Choose a square to open fire",
        ) +
        board(
          "Your fleet",
          defence,
          defenceChart(s.homeFleet, strikes),
          s.step
            ? "Captain’s shot · " + outcome(defence)
            : btn(
                "Place ships",
                () => {
                  s.placement = { cells: [], horizontal: true };
                  play();
                },
                "primary",
              ) +
                btn("Shuffle", () => {
                  deploy();
                  play();
                }),
        ) +
        "</div>",
    );
  }
  play();
}

// Keep remote focus next to the last salvo, even after several adjacent hits.
function focusNextTarget(last) {
  const cells = [...document.querySelectorAll(".chart .ocean button")];
  const distance = (i) =>
    Math.abs((i % 7) - (last % 7)) +
    Math.abs(Math.floor(i / 7) - Math.floor(last / 7));
  const available = cells
    .map((cell, i) => ({ cell, i }))
    .filter((item) => !item.cell.disabled);
  available.sort((a, b) => distance(a.i) - distance(b.i));
  available[0]?.cell.focus({ preventScroll: true });
}

function arrangeShips(fleet, render) {
  const draft = s.placement;
  const ship = [0, 4, 7].indexOf(draft.cells.length);
  const size = fleet.lengths[ship];
  const occupied = new Set(draft.cells);
  const footprints = Array.from({ length: 49 }, (_, i) => {
    try {
      return GamesBoardSonar.placeShip(
        fleet,
        i,
        size,
        draft.horizontal,
        occupied,
      );
    } catch (e) {
      if (e instanceof RangeError) return null;
      throw e;
    }
  });
  const spaces = grid(
    7,
    footprints
      .map((cells, i) =>
        btn(
          occupied.has(i) ? "◆" : "ABCDEFG"[Math.floor(i / 7)] + ((i % 7) + 1),
          () => {
            draft.cells.push(...cells);
            if (ship === 2) {
              fleet.ships = draft.cells;
              delete s.placement;
            }
            render();
          },
          occupied.has(i) ? "deployed" : "",
          !cells,
        ),
      )
      .join(""),
    "compact ocean",
  );
  const tools =
    btn(
      draft.horizontal ? "Direction · Right" : "Direction · Down",
      () => {
        draft.horizontal = !draft.horizontal;
        render();
      },
      "primary",
    ) +
    btn(
      "Undo",
      () => {
        draft.cells.splice(-fleet.lengths[ship - 1]);
        render();
      },
      "",
      !ship,
    ) +
    btn("Cancel", () => {
      delete s.placement;
      render();
    });
  draw(
    '<section class="naval">' +
      chartFrame(spaces) +
      panel(
        '<div class="tag">DEPLOYMENT · ' +
          (ship + 1) +
          " / 3</div><h2>Place your " +
          ["carrier", "cruiser", "patrol boat"][ship] +
          "</h2>" +
          '<p class="vessel">' +
          vesselArt(size) +
          size +
          " squares</p><p>Choose the first square. The ship extends " +
          (draft.horizontal ? "right" : "down") +
          " from there.</p>" +
          row(tools),
      ) +
      "</section>",
  );
  const buttons = [...$.querySelectorAll(".chart button")];
  function highlight(i) {
    buttons.forEach((b, j) =>
      b.classList.toggle("footprint", !!footprints[i]?.includes(j)),
    );
  }
  buttons.forEach((button, i) => {
    button.onfocus = button.onmouseenter = () => highlight(i);
    button.onblur = button.onmouseleave = () =>
      highlight(buttons.indexOf(document.activeElement));
  });
  highlight(buttons.indexOf(document.activeElement));
}
