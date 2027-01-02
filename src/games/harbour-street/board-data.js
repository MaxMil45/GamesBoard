// Edit names in board order below. city(name, country, set index, price, base rent,
// rents for 1–4 houses, hotel rent). Each set lists its name, colour, build cost and region.
// Flags are drawn in flags.js by country name.
// Keep the order for saved matches. Travel cards insert the destination name
// at {city}. Change deck display names in deckNames and card wording in decks.
globalThis.OligopolyData = (() => {
  const salary = 200, fee = 50;
  // Moving first is worth a little, so with Fair start each later team begins with this much more, for 2, 3 or 4 teams.
  // This and the prices below were tuned over thousands of computer matches: every seat wins about equally often.
  const headStart = { 2:20, 3:30, 4:25 };
  const stationRents = [25,50,100,200], utilityRates = [4,10];
  const deckNames = { Fortune:"Fortune", Treasury:"Treasury" };
  const sets = [
    ["Copper", "#ce6841", 50, "Eastern Europe"], ["Jade", "#6a9f35", 60, "North Africa"],
    ["Amethyst", "#9670d6", 90, "The Andes"], ["Turquoise", "#15aaa3", 100, "Historic Europe"],
    ["Rose", "#e24e81", 110, "South-East Asia"], ["Amber", "#e9a413", 120, "Asia-Pacific"],
    ["Sapphire", "#397bcd", 130, "Western Europe"], ["Ruby", "#a22f47", 140, "North America"],
  ];
  const city = (name, country, set, price, ...rents) => ({ name, country, kind:"street", set, price, rents, cost:sets[set][2] });
  const station = (name, country) => ({ name, country, kind:"station", price:180 });
  const utility = name => ({ name, kind:"utility", price:160 });
  const event = deck => ({ name:deckNames[deck], kind:"event", deck });
  // One true thing about each place, for its deed. The two utilities only have a joke.
  const blurbs = {
    Riga:"Hundreds of Art Nouveau buildings line its streets.", Sofia:"Hot mineral springs still feed public taps in the centre.",
    "Doha Hub":"Its national museum is shaped like a desert rose.", Tunis:"Ancient Carthage stood just along the shore.",
    Rabat:"Its great unfinished minaret has stood since the 1190s.", Cairo:"The Giza pyramids begin where the city ends.",
    Quito:"One of the highest capitals in the world, close to the equator.", "Power Grid":"One big switch, and nobody admits to touching it.",
    Lima:"A desert capital beside the ocean, where it hardly ever rains.", Bogotá:"On Sundays the main roads close to cars and fill with bicycles.",
    "Oslo Hub":"The metro runs all the way up to the ski trails.", Lisbon:"Small yellow trams climb its steep hills.",
    Prague:"Its astronomical clock has been ticking since 1410.", Vienna:"Home of the oldest zoo still open, from 1752.",
    Hanoi:"One of its trains squeezes past front doors with no room to spare.", Manila:"Its Chinatown, from 1594, is the oldest in the world.",
    Bangkok:"Its full ceremonial name has more than 160 letters.", "Dublin Hub":"Its name comes from the Irish for a black pool.",
    Seoul:"Five grand palaces stand among its skyscrapers.", Canberra:"Built from scratch because Sydney and Melbourne both wanted to be the capital.",
    "Water Network":"Every dripping tap on the board leads back here.", Tokyo:"At one crossing, over a thousand people can set off on a single green light.",
    Rome:"A whole country, Vatican City, fits inside it.", Paris:"The Eiffel Tower was only meant to stay up for 20 years.",
    Berlin:"It has more bridges than Venice.", "London Hub":"The world’s first underground railway opened here in 1863.",
    Ottawa:"In winter its canal becomes one giant skating rink.", Washington:"Tall buildings are not allowed, so the monuments stand out.",
  };
  // Each set is one part of the world, and a dearer set is a richer one: Eastern Europe, North Africa,
  // the Andes, historic Europe, South-East Asia, Asia-Pacific, Western Europe, North America.
  const board = [
    { name:"Start", kind:"start" },
    city("Riga", "Latvia", 0, 60, 4,16,48,125,190,275),
    event("Treasury"),
    city("Sofia", "Bulgaria", 0, 80, 6,26,75,190,275,360),
    { name:"Civic Tax", kind:"tax", tax:150 },
    station("Doha Hub", "Qatar"),
    city("Tunis", "Tunisia", 1, 100, 6,28,78,205,300,410),
    event("Fortune"),
    city("Rabat", "Morocco", 1, 100, 6,28,78,205,300,410),
    city("Cairo", "Egypt", 1, 120, 8,36,98,250,360,480),
    { name:"Lock-up", kind:"cell" },
    city("Quito", "Ecuador", 2, 140, 10,48,140,380,500,610),
    utility("Power Grid"),
    city("Lima", "Peru", 2, 140, 10,48,140,380,500,610),
    city("Bogotá", "Colombia", 2, 160, 12,56,165,430,560,680),
    station("Oslo Hub", "Norway"),
    city("Lisbon", "Portugal", 3, 180, 14,66,195,490,640,780),
    event("Treasury"),
    city("Prague", "Czechia", 3, 180, 14,66,195,490,640,780),
    city("Vienna", "Austria", 3, 200, 16,76,220,540,700,850),
    { name:"Rest Stop", kind:"rest" },
    city("Hanoi", "Vietnam", 4, 220, 19,95,280,670,830,1000),
    event("Fortune"),
    city("Manila", "Philippines", 4, 220, 19,95,280,670,830,1000),
    city("Bangkok", "Thailand", 4, 240, 21,110,320,730,910,1080),
    station("Dublin Hub", "Ireland"),
    city("Seoul", "South Korea", 5, 260, 24,130,380,830,1010,1180),
    city("Canberra", "Australia", 5, 260, 24,130,380,830,1010,1180),
    utility("Water Network"),
    city("Tokyo", "Japan", 5, 280, 26,145,420,900,1080,1260),
    { name:"To Lock-up", kind:"arrest" },
    city("Rome", "Italy", 6, 300, 28,165,490,1020,1220,1420),
    city("Paris", "France", 6, 300, 28,165,490,1020,1220,1420),
    event("Treasury"),
    city("Berlin", "Germany", 6, 320, 32,185,540,1110,1320,1540),
    station("London Hub", "United Kingdom"),
    event("Fortune"),
    city("Ottawa", "Canada", 7, 360, 40,220,640,1280,1530,1780),
    { name:"Estate Tax", kind:"tax", tax:100 },
    city("Washington", "United States", 7, 420, 54,260,740,1500,1800,2100),
  ].map((space, index) => ({ ...space, index, ...(blurbs[space.name] && { blurb:blurbs[space.name] }) }));
  // Matches begun before rents and house prices were evened out keep the old ones to the end. They have no `fair` setting.
  const before = {
    costs:[50,50,100,100,150,150,200,200],
    rents:{
      Riga:[3,14,42,110,175,265], Sofia:[5,24,68,180,265,350], Tunis:[7,32,94,255,345,445],
      Rabat:[7,32,94,255,345,445], Cairo:[9,42,120,310,415,525], Quito:[11,52,152,415,550,665],
      Lima:[11,52,152,415,550,665], Bogotá:[13,62,184,475,610,730], Lisbon:[15,72,215,530,695,850],
      Prague:[15,72,215,530,695,850], Vienna:[17,85,245,590,765,930], Hanoi:[19,95,275,665,820,975],
      Manila:[19,95,275,665,820,975], Bangkok:[21,110,315,715,895,1060], Seoul:[23,115,345,780,945,1110],
      Canberra:[23,115,345,780,945,1110], Tokyo:[25,130,380,840,1010,1180], Rome:[27,135,410,905,1090,1275],
      Paris:[27,135,410,905,1090,1275], Berlin:[30,155,460,980,1190,1400], Ottawa:[37,185,530,1120,1360,1610],
      Washington:[52,210,625,1380,1710,2050],
    },
  };
  const rates = (g, b) => b.kind === "street" && g.fair === undefined ? { ...b, cost:before.costs[b.set], rents:before.rents[b.name] } : b;
  const travel = (to, text) => ({ to, text:text.replace("{city}",board[to].name) });
  const cell = board[10].name;
  const cash = (text, amount) => ({ text:text + (amount < 0 ? " Pay " : " Collect ") + "£" + Math.abs(amount) + ".", amount });
  // Every card is a joke about a country and its people, told with affection. The move or the money comes last.
  const decks = {
    Fortune: [
      travel(0, "The Swiss say you are three seconds late. Run to {city} and take your salary."),
      travel(24, "The cook says “only a little spicy”. Fly to {city} and find out."),
      cash("You order a small drink in America. It comes in a bucket, so you open a paddling pool.", 50),
      { text:"A German train is late. The nation weeps. Go to the next rail hub. If it is taken, pay double rent.", next:"station" },
      { text:"A Canadian holds the door. No, after you. No, after YOU. Step back three spaces.", steps:-3 },
      { text:"An Italian grandad is driving. Hold on tight! Advance five spaces.", steps:5 },
      { text:"You put pineapple on a pizza in Naples. Report directly to " + cell + ".", arrest:true },
      { text:"An Irish mammy told the judge you are an angel. Keep this card to leave " + cell + ".", release:true },
      cash("You kiss a whole French office hello. It takes all day. Overtime!", 75), cash("You queue so beautifully that the British give you a medal.", 120),
      cash("An Australian calls a giant spider “a little fella”. You win the bet.", 60), cash("Your Colombian coffee is so strong you finish Friday on Monday.", 95),
      cash("You snap the spaghetti in front of an Italian. Damages.", -45), cash("You ask a Paris chef for ketchup. He needs a lie down.", -25),
      cash("Dinner in Spain is at eight. It starts at eleven. Taxi home.", -80), cash("You try to outlast a Finn in the sauna. New eyebrows are not cheap.", -110),
    ],
    Treasury: [
      travel(0, "A Japanese train leaves 20 seconds early and says sorry. Ride it to {city} for your salary."),
      travel(4, "Sweden sends a flat-pack tax form with one screw missing. Advance to {city}. Pay the levy."),
      { text:"Half time! All of Britain puts the kettle on. Go to the next utility. If it is taken, pay 10 times the dice.", next:"utility" },
      travel(11, "Surprise! Panama hats come from Ecuador. Go to {city} and buy one."),
      { text:"You cross on a red man in Berlin at 3am. A pensioner tuts. Report directly to " + cell + ".", arrest:true },
      { text:"Your Canadian guard says sorry for the trouble. Keep this card to leave " + cell + ".", release:true },
      { text:"The Dutch put bike lanes in your hallways. Pay £20 per house and £85 per hotel.", repairs:{house:20,hotel:85} },
      cash("You haggle in Morocco until the rug seller pays you.", 160), cash("A stranger chats to you on a Norwegian bus. It makes the news.", 55),
      cash("A waiter in Vienna almost smiles. You sell the photo.", 90), cash("Your Eurovision song has a wind machine and a goat. Twelve points!", 100),
      { text:"The Philippines throws you a birthday karaoke party. Collect £10 from every team.", each:10 }, cash("An Egyptian grandma feeds you four dinners. You save on shopping.", 70),
      cash("“Just one custard tart,” you say in Lisbon. You eat nineteen.", -65), cash("You call a Scot English. Buy everyone a drink.", -50),
      cash("A New Zealander says the hike is “a gentle stroll”. Helicopter home.", -125),
    ],
  };

  // A second telling of every card: number 16 does exactly what number 0 does, and so on. Each match picks one of the two
  // for every card, so a full deck is still sixteen cards with the same moves, however the jokes fall.
  const again = {
    Fortune: [
      "Iceland sells you a jumper so warm you melt. Slide to {city} and take your salary.",
      "Everyone in Brazil is dancing, even the dentist. Samba all the way to {city}.",
      "A Texan lends you a hat. You rent out the shade.",
      "India fits one more person on the train, then forty more. Go to the next rail hub. If it is taken, pay double rent.",
      "You ask for directions in Ireland. “Well, I wouldn’t start from here.” Step back three spaces.",
      "A Bangkok tuk-tuk driver knows a short cut through a wedding. Advance five spaces.",
      "You put the milk in first. The British have a special court for this. Report directly to {cell}.",
      "A Greek aunt brings the guards so much food that they fall asleep. Keep this card to leave {cell}.",
      "You win a staring match with a guard in London. He is paid by the hour. So are you.",
      "You say a whole Welsh village name in one breath. The crowd goes wild.",
      "A kangaroo takes your sandwich. The video is a hit.",
      "You eat breakfast in Turkey. There are forty-one dishes. You sell the leftovers.",
      "You clap when the plane lands in Madrid. The pilot does it again. Encore fee.",
      "You order a cappuccino after lunch in Rome. The whole café goes quiet.",
      "A Dane sells you a very simple chair. It is so simple that it has no seat.",
      "You join a Swiss cheese race. The cheese wins. So does the hospital.",
    ],
    Treasury: [
      "A German sets your alarm for you. You are early for everything. March to {city} for your salary.",
      "You find a tax office in Belgium behind another tax office. Advance to {city}. Pay the levy.",
      "A Russian grandma says you will catch a cold and turns everything on. Go to the next utility. If it is taken, pay 10 times the dice.",
      "You only came for a quick coffee in Ethiopia. Three hours later you own the pot. Go to {city} and lie down.",
      "You chew gum in Singapore. It pops very loudly. Report directly to {cell}.",
      "The Swedish cell has a sofa, a sauna and a book club. You are asked to leave. Keep this card to leave {cell}.",
      "Gaudí’s grandson redraws your roofs. Nothing is straight now. Pay £20 per house and £85 per hotel.",
      "You sell sand in Dubai. Nobody knows how, least of all you.",
      "Your llama is Peru’s employee of the month.",
      "A Parisian says your French is “not the worst”. You frame it and charge for entry.",
      "You out-sing a whole Welsh rugby crowd. In the away end.",
      "It is your name day in Poland. Nobody told you, but there is cake. Collect £10 from every team.",
      "A Nigerian auntie finds you a job, a tailor and a husband by lunch. You keep the job.",
      "You try every free cheese in a Dutch shop. It was not free.",
      "You tell a Neapolitan that pizza is from New York. Flowers for the family.",
      "You rent a tiny car in Italy. You park it well. Nobody has ever done that, so they tow it.",
    ],
  };
  for (const [key, list] of Object.entries(decks)) list.push(...list.map((card, i) => {
    const text = again[key][i].replace("{city}",board[card.to]?.name).replace("{cell}",cell);
    return { ...card, text:card.amount === undefined ? text : cash(text,card.amount).text };
  }));

  return { board, sets, decks, deckNames, stationRents, utilityRates, salary, fee, headStart, rates };
})();
