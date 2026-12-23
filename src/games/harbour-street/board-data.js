// Edit names in board order below. city(name, country, set index, price, base rent,
// rents for 1–4 houses, hotel rent). Each set lists its name, colour, build cost and region.
// Flags are drawn in flags.js by country name.
// Keep the order for saved matches. Travel cards insert the destination name
// at {city}. Change deck display names in deckNames and card wording in decks.
globalThis.OligopolyData = (() => {
  const salary = 200, fee = 50;
  const stationRents = [25,50,100,200], utilityRates = [4,10];
  const deckNames = { Fortune:"Fortune", Treasury:"Treasury" };
  const sets = [
    ["Copper", "#ce6841", 50, "Eastern Europe"], ["Jade", "#6a9f35", 50, "North Africa"],
    ["Amethyst", "#9670d6", 100, "The Andes"], ["Turquoise", "#15aaa3", 100, "Historic Europe"],
    ["Rose", "#e24e81", 150, "South-East Asia"], ["Amber", "#e9a413", 150, "Asia-Pacific"],
    ["Sapphire", "#397bcd", 200, "Western Europe"], ["Ruby", "#a22f47", 200, "North America"],
  ];
  const city = (name, country, set, price, ...rents) => ({ name, country, kind:"street", set, price, rents, cost:sets[set][2] });
  const station = (name, country) => ({ name, country, kind:"station", price:180 });
  const utility = name => ({ name, kind:"utility", price:160 });
  const event = deck => ({ name:deckNames[deck], kind:"event", deck });
  // Each set is one part of the world, and a dearer set is a richer one: Eastern Europe, North Africa,
  // the Andes, historic Europe, South-East Asia, Asia-Pacific, Western Europe, North America.
  const board = [
    { name:"Start", kind:"start" },
    city("Riga", "Latvia", 0, 60, 3,14,42,110,175,265),
    event("Treasury"),
    city("Sofia", "Bulgaria", 0, 80, 5,24,68,180,265,350),
    { name:"Civic Tax", kind:"tax", tax:150 },
    station("Doha Hub", "Qatar"),
    city("Tunis", "Tunisia", 1, 100, 7,32,94,255,345,445),
    event("Fortune"),
    city("Rabat", "Morocco", 1, 100, 7,32,94,255,345,445),
    city("Cairo", "Egypt", 1, 120, 9,42,120,310,415,525),
    { name:"Lock-up", kind:"cell" },
    city("Quito", "Ecuador", 2, 140, 11,52,152,415,550,665),
    utility("Power Grid"),
    city("Lima", "Peru", 2, 140, 11,52,152,415,550,665),
    city("Bogotá", "Colombia", 2, 160, 13,62,184,475,610,730),
    station("Oslo Hub", "Norway"),
    city("Lisbon", "Portugal", 3, 180, 15,72,215,530,695,850),
    event("Treasury"),
    city("Prague", "Czechia", 3, 180, 15,72,215,530,695,850),
    city("Vienna", "Austria", 3, 200, 17,85,245,590,765,930),
    { name:"Rest Stop", kind:"rest" },
    city("Hanoi", "Vietnam", 4, 220, 19,95,275,665,820,975),
    event("Fortune"),
    city("Manila", "Philippines", 4, 220, 19,95,275,665,820,975),
    city("Bangkok", "Thailand", 4, 240, 21,110,315,715,895,1060),
    station("Dublin Hub", "Ireland"),
    city("Seoul", "South Korea", 5, 260, 23,115,345,780,945,1110),
    city("Canberra", "Australia", 5, 260, 23,115,345,780,945,1110),
    utility("Water Network"),
    city("Tokyo", "Japan", 5, 280, 25,130,380,840,1010,1180),
    { name:"To Lock-up", kind:"arrest" },
    city("Rome", "Italy", 6, 300, 27,135,410,905,1090,1275),
    city("Paris", "France", 6, 300, 27,135,410,905,1090,1275),
    event("Treasury"),
    city("Berlin", "Germany", 6, 320, 30,155,460,980,1190,1400),
    station("London Hub", "United Kingdom"),
    event("Fortune"),
    city("Ottawa", "Canada", 7, 360, 37,185,530,1120,1360,1610),
    { name:"Estate Tax", kind:"tax", tax:100 },
    city("Washington", "United States", 7, 420, 52,210,625,1380,1710,2050),
  ].map((space, index) => ({ ...space, index }));
  const travel = (to, text) => ({ to, text:text.replace("{city}",board[to].name) });
  const cell = board[10].name;
  const cash = (text, amount) => ({ text:text + (amount < 0 ? " Pay " : " Collect ") + "£" + Math.abs(amount) + ".", amount });
  const decks = {
    Fortune: [
      travel(0, "Lead the parade to {city}. Take your salary."),
      travel(24, "Fly to {city} for opening night."),
      travel(39, "Join the state dinner in {city}."),
      { text:"Your train is due. Advance to the next rail hub. If it is taken, pay double rent.", next:"station" },
      { text:"Take a shortcut. Step back three spaces.", steps:-3 },
      { text:"Join the fun run. Advance five spaces.", steps:5 },
      { text:"A mix-up at the registry. Report directly to " + cell + ".", arrest:true },
      { text:"Keep this witness statement to leave " + cell + ".", release:true },
      cash("Your mural wins a prize.", 75), cash("A film crew rents your garden.", 120),
      cash("An antique sells at market.", 60), cash("Your orchard has a bumper crop.", 95),
      cash("Repair a broken shop window.", -45), cash("A missed train means a taxi.", -25),
      cash("Sponsor a local concert.", -80), cash("Replace a leaking roof.", -110),
    ],
    Treasury: [
      travel(0, "Collect your salary at {city}. Advance there now."),
      travel(4, "Advance to {city}. Pay the levy."),
      { text:"Survey the next utility. Advance to it. If it is taken, pay 10 times the dice.", next:"utility" },
      travel(11, "Visit the flower show in {city}."),
      { text:"Unfiled permits. Report directly to " + cell + ".", arrest:true },
      { text:"Keep this court order to leave " + cell + ".", release:true },
      { text:"Street lighting levy. Pay £20 per house and £85 per hotel.", repairs:{house:20,hotel:85} },
      cash("A bond reaches maturity.", 160), cash("The council refunds a deposit.", 55),
      cash("Your solar panels earn a rebate.", 90), cash("Design grant approved.", 100),
      { text:"It is your birthday. Collect £10 from every team.", each:10 }, cash("Dividend from the town trust.", 70),
      cash("Renew your trading licence.", -65), cash("Contribute to the park fund.", -50),
      cash("Settle an insurance premium.", -125),
    ],
  };

  return { board, sets, decks, deckNames, stationRents, utilityRates, salary, fee };
})();
