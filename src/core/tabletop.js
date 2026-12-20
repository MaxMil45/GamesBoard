// Static SVG artwork with live markers. All input remains on native controls.
const portraitNames = [
  "Ada",
  "Mei",
  "Iris",
  "Noor",
  "Zoe",
  "Bea",
  "Rose",
  "June",
  "Leo",
  "Finn",
  "Otis",
  "Hugo",
  "Felix",
  "Raj",
  "Ken",
  "Amir",
];

function chartFrame(board) {
  return (
    '<div class="chart"><div class="longitude">' +
    Array.from("1234567", (n) => "<b>" + n + "</b>").join("") +
    '</div><div class="latitude">' +
    Array.from("ABCDEFG", (n) => "<b>" + n + "</b>").join("") +
    "</div>" +
    board +
    "</div>"
  );
}

function vesselArt(size) {
  const shapes = {
    4: "M2 24h149l-14 14H17z M2 19h153v4H2z M92 18V9h10V4h2v5h9v9z M15 18l9-5 4-6h3l-1 6 24 3v2z",
    3: "M9 25l138-4-10 16H22z M31 24V18h17v6 M55 24V13h12V6h4v7h13v10 M87 22V10h8v12 M104 22v-6h12v6z M44 19l-17-6v2l17 6 M113 18l21-6v2l-21 7",
    2: "M28 26h97l-13 11H39z M61 26l5-12h24l7 12z M79 16V5h3v11 M103 25v-6h8v6z",
  };
  return (
    '<svg aria-hidden="true" viewBox="0 0 158 44"><path fill="currentColor" d="' +
    shapes[size] +
    '"/><path d="M5 40h146M31 42h56" stroke="currentColor" opacity=".55"/></svg>'
  );
}

function quizDial(round) {
  const colors = ["#10aeca", "#b755cc", "#ed5a86", "#e68030", "#299679"];
  const history = (s.stats || []).filter((entry) => entry.team === turn);
  const point = (a, r) =>
    [160 + r * Math.sin(a), 160 - r * Math.cos(a)].join(",");
  const arc = (Math.PI * 2) / 5;
  let wedges = "";
  for (let i = 0; i < 5; i++) {
    const start = (i - 0.5) * arc + 0.014,
      end = (i + 0.5) * arc - 0.014;
    const current = i === round - 1;
    const mark = history[i] ? (history[i].correct ? "✓" : "×") : i + 1;
    wedges +=
      '<path fill="' +
      colors[i] +
      '" stroke="' +
      (current ? "white" : "#341d55") +
      '" stroke-width="' +
      (current ? 4 : 1) +
      '" d="M' +
      point(start, 135) +
      " A135 135 0 0 1 " +
      point(end, 135) +
      " L" +
      point(end, 82) +
      " A82 82 0 0 0 " +
      point(start, 82) +
      'Z"/>' +
      '<text x="' +
      (160 + 108 * Math.sin(i * arc)) +
      '" y="' +
      (169 - 108 * Math.cos(i * arc)) +
      '" font-size="28">' +
      mark +
      "</text>";
  }
  const bulbs = Array.from(
    { length: 50 },
    (_, i) =>
      '<circle cx="' +
      (160 + 147 * Math.sin((i * arc) / 10)) +
      '" cy="' +
      (160 - 147 * Math.cos((i * arc) / 10)) +
      '" r="2.7" fill="#fff5c1"/>',
  ).join("");
  return (
    '<div class="quiz-dial"><svg viewBox="0 0 320 320" role="img" aria-label="Round ' +
    round +
    ' of five"><circle cx="160" cy="160" r="155" fill="#281944" stroke="#ffcf69" stroke-width="5"/>' +
    bulbs +
    '<g text-anchor="middle" font-weight="900" fill="white">' +
    wedges +
    '<circle cx="160" cy="160" r="76" stroke="#f2be67" stroke-width="3" fill="#13143c"/><text x="160" y="132" font-size="15" fill="#ffdc88" letter-spacing="2">TEAM ' +
    (turn + 1) +
    '</text><text x="160" y="185" font-size="53">' +
    score[turn] +
    '</text><text x="160" y="208" font-size="14" letter-spacing="3">POINTS</text></g>' +
    '<path transform="rotate(' +
    (round - 1) * 72 +
    ' 160 160)" d="M146 2H174L160 31Z" fill="#ffdf76" stroke="#633112" stroke-width="2"/></svg></div>'
  );
}

function routeMap(chapter) {
  const stops = [
    [59, 107],
    [235, 57],
    [410, 117],
    [610, 50],
    [788, 109],
    [946, 52],
  ];
  const path =
    "M59 107 C112 104 150 47 235 57 S332 134 410 117 S530 38 610 50 S706 119 788 109 S868 45 946 52";
  const [x, y] = stops[chapter];
  return (
    '<div class="route-map"><svg viewBox="0 0 1000 165" aria-label="Journey through six chapters">' +
    '<path d="' +
    path +
    '" fill="none" stroke="#593619" stroke-width="22"/><path d="' +
    path +
    '" fill="none" stroke="#fff1c5" stroke-width="17"/><path d="' +
    path +
    '" fill="none" stroke="#c77c46" stroke-width="11" stroke-dasharray="2 22"/>' +
    stops
      .map(
        ([cx, cy], i) =>
          '<circle cx="' +
          cx +
          '" cy="' +
          cy +
          '" r="19" fill="' +
          (i < chapter ? "#1c715b" : "#fff5d4") +
          '" stroke="#583217" stroke-width="4"/><text x="' +
          cx +
          '" y="' +
          (cy + 7) +
          '" fill="' +
          (i < chapter ? "white" : "#56381b") +
          '" font-size="21" font-weight="900" text-anchor="middle">' +
          (i < chapter ? "✓" : i + 1) +
          "</text>",
      )
      .join("") +
    '<g transform="translate(' +
    x +
    " " +
    y +
    ')" stroke="#48291c" stroke-width="3"><path d="M-32 4v-26q0-7 8-7h40l15 16V4Z" fill="#ffac24"/><path fill="#d4f4ff" d="M-25-23h14v11h-14zM-5-23H6v11H-5zM12-23h3l10 11H12z"/><circle cx="-18" cy="5" r="7" fill="#413447"/><circle cx="19" cy="5" r="7" fill="#413447"/></g></svg></div>'
  );
}
