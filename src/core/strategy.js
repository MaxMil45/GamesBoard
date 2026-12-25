// The options that Oligopoly and Risky Isles share on their setup pages.
// Settings are copied into a fresh match so a save is independent of preferences.
function strategySetup(i) {
  const prefs = strategyPreferences(i);
  const cycle = (key, count) => {
    localStorage.setItem("strategy:" + i + key, (prefs[key] + 1) % count);
    intro(i);
  };
  const length = i === 2 ? (prefs.rounds ? "Ends after " + prefs.rounds + " rounds" : "Ends with the last one standing") :
    (prefs.rounds ? prefs.rounds + " rounds · Most territories" : "World domination");
  const level = "Computer · " + ["Beginner", "Casual", "Experienced", "Expert"][prefs.skill];
  // Each map shows its own coastline, so nobody has to guess what they are choosing.
  const picture = chart => '<svg viewBox="0 0 1800 1000" aria-hidden="true"><path d="' + chart.outlines.flat().map(ring =>
    "M" + ring.filter((_, k) => k % 3 === 0 || ring.length < 30).map(([x, y]) => Math.round(x / 10) + " " + Math.round(y / 10)).join("L") + "Z").join("") + '"/></svg>';
  const map = (n, chart, about) => btn(picture(chart) + "<b>" + GamesBoardIsles.on(n ? "lost" : "world").title + "</b><small>" + about + "</small>",
    () => { localStorage.setItem("strategy:4map", n); intro(4); }, prefs.map === n ? "on" : "");
  if (i === 4) return '<div class="ri-maps">' + map(0, RiskyIslesMap, "42 lands. The classic.") +
    map(1, RiskyIslesLostMap, "48 lands in eight realms, two whirlpools and sea monsters.") + "</div>" + row(btn(length, () => cycle("length", 3)) + btn(level, () => cycle("skill", 4))) +
    '<h2>Setting up</h2><div class="yk-house' + (prefs.map ? "" : " four") + '">' + [
      ...(prefs.map ? [] : [["routes", "Sea routes · ", ["Classic", "Extra routes"], ["The usual crossings between continents.", "Six more, such as South Africa to Australia."]]]),
      ["draft", "Countries · ", ["Dealt at random", "Choose your own"], ["Everyone starts with a random share of the world.", "Take turns to claim a country, one at a time."]],
      ["deploy", "Starting armies · ", ["Place them yourself", "Auto-deploy"], ["You decide where your first armies stand.", "The first armies are placed for everyone. Straight to the action."]],
      ["defence", "Defence dice · ", ["Automatic", "You choose"], ["Defenders always roll all they can, so attacks never wait.", "The defending team picks its dice every time."]],
    ].map(([key, label, names, about]) => btn("<b>" + label + names[prefs[key]] + "</b><small>" + about[prefs[key]] + "</small>",
      () => cycle(key, 2), prefs[key] ? "on" : "")).join("") + "</div>";
  return row(btn(length, () => cycle("length", 3)) +
    (i === 2 ? btn("Quick start · " + ["Off", "On"][prefs.quick], () => cycle("quick", 2)) : "") +
    btn(level, () => cycle("skill", 4)) +
    (i === 2 ? btn("Computer turns · " + ["Full", "Quick"][prefs.pace], () => cycle("pace", 2)) : ""));
}
function strategyPreferences(i) {
  const read = (key, other = 1) => Number(localStorage.getItem("strategy:" + i + key) ?? other);
  const length = read("length");
  return { length, skill:read("skill"), pace:read("pace", 0), rounds:(i === 2 ? [12,0,24] : [6,0,15])[length],
    ...(i === 2 && { quick:read("quick", 0) ? 1 : 0 }),
    ...(i === 4 && { map:read("map", 0) ? 1 : 0, routes:read("routes", 0) ? 1 : 0, draft:read("draft", 0), deploy:read("deploy", 0), defence:read("defence", 0) }) };
}
