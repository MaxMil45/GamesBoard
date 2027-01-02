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
  const map = (n, chart, about) => btn(picture(chart) + "<b>" + GamesBoardIsles.on(["world","lost","orbit"][n]).title + "</b><small>" + about + "</small>",
    () => { localStorage.setItem("strategy:4map", n); intro(4); }, prefs.map === n ? "on" : "");
  if (i === 4) return '<div class="ri-maps">' + map(0, RiskyIslesMap, "42 lands. The classic.") +
    map(1, RiskyIslesLostMap, "48 lands, eight realms and whirlpools.") + map(2, RiskyIslesOrbitMap, "24 docks. Race for six space stations.") + "</div>" + row(btn(length, () => cycle("length", 3)) + btn(level, () => cycle("skill", 4))) +
    '<h2>Setting up</h2><div class="yk-house' + (prefs.map ? " four" : "") + '">' + [
      ...(prefs.map ? [] : [["routes", "Sea routes · ", ["Classic", "Extra routes"], ["The usual crossings between continents.", "Six more, such as South Africa to Australia."]]]),
      ["draft", "Countries · ", ["Dealt at random", "Choose your own"], ["Everyone starts with a random share of the world.", "Take turns to claim a country, one at a time."]],
      ["deploy", "Starting armies · ", ["Place them yourself", "Auto-deploy"], ["You decide where your first armies stand.", "The first armies are placed for everyone. Straight to the action."]],
      ["defence", "Defence dice · ", ["Automatic", "You choose"], ["Defenders always roll all they can, so attacks never wait.", "The defending team picks its dice every time."]],
      ["even", "Fair start · ", ["Off", "On"], ["Every team starts with the same number of armies.", "Teams that move later get a few extra armies to make up for it."]],
      ["missions", "Secret missions · ", ["Off", "On"], ["Win by taking over the world, or by holding the most.", "Every team gets a secret goal. The first to finish its own wins."]],
      ["wild", "Surprises · ", ["Off", "On"], ["Nothing happens unless a team makes it happen.", "Storms, uprisings and lucky breaks can strike at any time."]],
    ].map(([key, label, names, about]) => btn("<b>" + label + names[prefs[key]] + "</b><small>" + about[prefs[key]] + "</small>",
      () => cycle(key, 2), prefs[key] ? "on" : "")).join("") + "</div>";
  return row(btn(length, () => cycle("length", 4)) +
    btn("Quick start · " + ["Off", "On"][prefs.quick], () => cycle("quick", 2)) +
    btn(level, () => cycle("skill", 4)) +
    btn("Computer turns · " + ["Full", "Quick"][prefs.pace], () => cycle("pace", 2))) +
    row(btn("Starting cash · £" + [1500,2000,2500][prefs.cash].toLocaleString("en-GB"), () => cycle("cash", 3)) +
      btn("Land on Start · " + (prefs.doubleStart ? "£400" : "£200"), () => cycle("doubleStart", 2)) +
      btn("Rest Stop · " + (prefs.bonus ? "Win £250" : "Free"), () => cycle("bonus", 2)) +
      btn("Fair start · " + ["Off", "On"][prefs.fair], () => cycle("fair", 2)));
}
function strategyPreferences(i) {
  const read = (key, other = 1) => Number(localStorage.getItem("strategy:" + i + key) ?? other);
  const length = read("length", i === 2 ? 0 : 1);
  return { length, skill:read("skill"), pace:read("pace", 0), rounds:(i === 2 ? [12,0,24,6] : [6,0,15])[length],
    ...(i === 2 && { quick:read("quick", 0) ? 1 : 0, cash:read("cash",0), doubleStart:read("doubleStart",0), bonus:read("bonus",0), fair:read("fair") ? 1 : 0 }),
    ...(i === 4 && { map:read("map", 0) === 2 ? 2 : read("map", 0) ? 1 : 0, routes:read("routes", 0) ? 1 : 0, draft:read("draft", 0), deploy:read("deploy", 0), defence:read("defence", 0), wild:read("wild", 0) ? 1 : 0, missions:read("missions", 0) ? 1 : 0, even:read("even") ? 1 : 0 }) };
}
