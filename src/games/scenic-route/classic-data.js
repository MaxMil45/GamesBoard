// EDIT ME. The Classic edition of The Road of Life: the same world and roads as board-data.js, with the
// traditional rules. Every space tells you what happens on it, every job has a salary and a lucky number on the
// wheel, and teams can use the bank, buy insurance and buy a share in a number.
// - Lanes use the letters of board-data.js, plus K tax bill, N retraining and W spin to win.
//   Each lane keeps the same number of spaces, because the hills and landmarks are built around them.
// - events lists the A and R spaces of a lane in travel order: picture | name | what happens | pounds | extras.
//   Extras, split by commas: "car" or "home" if that insurance covers it, a job if whoever holds that job is
//   paid, "hearts", "learning" or "skills" for a point-scoring moment in a Full life match, "boom" for a free
//   share, "slump" to lose one, "sacked" for a new job.
// All wording is original to this game.
globalThis.RoadOfLifeClassic = (() => {
  const base = RoadOfLifeData;
  const spacesOf = {
    start:"S", college:"AAOAAAOAAG", career:"APAOAP", road1:"AOAPAWAAKPANAPAM", road2:"AOAPAQAAPAH", road3:"AOPAKALF",
    family:"BAOPATABAPAOABPB", risky:"RWRPRORXRPRORP", road4:"APAAOKAPAAAAAPAAOLAPAKAOAPE", meadow:"D", summit:"D",
  };
  const events = {
    college:["🎉|Freshers’ party|You buy crisps for the entire corridor.|-5000|hearts", "🚲|Rusty bicycle|The bell works beautifully. The brakes less so.|-5000",
      "🧪|Lab assistant|A whole term washing somebody else’s test tubes.|10000|learning", "☕|Café shifts|Your tea is famous. Your coffee is infamous.|10000|skills",
      "🦷|Toffee trouble|One stubborn toffee takes a filling with it.|-5000|Dentist", "🎸|Campus concert|Your band sells out the union hall. Both rows.|15000|skills",
      "📝|Essay prize|Four thousand words on the British sandwich.|20000|learning"],
    career:["🥾|First work boots|They should fit beautifully by Christmas.|-5000|skills", "🚌|Season ticket|You now know every stop on the number nine.|-5000|Bus driver",
      "🏅|Bright idea|Your invention saves the firm a fortune in staples.|10000|skills"],
    road1:["🔑|First flat|The landlord calls the cupboard a second bedroom.|-5000", "🎬|Film extra|You play a passer-by. Twice, in different hats.|10000|skills",
      "💇|First date trim|The fringe is shorter than the conversation.|-5000|Hairdresser,hearts", "🚗|Parking prang|The bollard wins by a considerable margin.|-15000|car",
      "🎺|Hire a band|You asked for a trio. They brought a tuba.|-10000|Musician", "🎂|Wedding cake|Seven tiers and a rather nervous little bridegroom.|-10000|Baker,hearts",
      "💍|Ring shop prize|You are the jeweller’s thousandth customer.|10000", "💐|Bridal bouquet|Enough roses to fill the back of the car.|-10000|Gardener,hearts"],
    road2:["🧳|Honeymoon prize|Your holiday snap wins a travel competition.|20000|hearts", "🚐|Camper trouble|Halfway up the hill, the engine takes the day off.|-15000|car",
      "🐑|Poorly lamb|You offered to mind the farm for one afternoon.|-10000|Vet", "📈|Shares soar|Everybody wants umbrellas. You happen to own some.|0|boom",
      "🏚️|Barn repairs|Your attempt at opening the gate takes out a wall.|-15000|Builder", "📦|Moving sale|Someone actually buys the ornamental duck.|20000"],
    road3:["🎿|Ski lessons|You master the art of sitting down at speed.|-10000|skills", "📷|Summit portrait|A perfect view and a woolly hat over both eyes.|-15000|Photographer,hearts",
      "🧊|Burst pipes|You come home to an indoor skating rink.|-40000|home"],
    family:["🎈|Birthday bash|Thirty invitations. Thirty-one children arrive.|-15000|hearts", "🚙|Car park bump|The bumper meets a concrete flowerpot.|-15000|car",
      "⚽|Cup final hero|Your winning goal earns a local sponsorship deal.|30000|skills", "📸|Family portrait|Everyone smiles. Even the dog.|-20000|Photographer,hearts",
      "🎡|Fairground prize|You guess the weight of the mayor’s marrow.|40000|learning", "🐶|Puppy trouble|The sofa, the curtains and half the carpet go.|-25000|home"],
    risky:["🎰|Jackpot bells|Three golden camels light up the machine.|100000", "🪂|Parachute mishap|You land neatly in a rather expensive marquee.|-50000|skills",
      "🐪|Camel stakes|Your favourite stops for a very long drink.|-65000|learning", "⛏️|Strike gold|The only glittering thing for miles is yours.|150000",
      "🚀|Rocket trouble|The rocket takes off. The company closes down.|-60000", "🏎️|Dune rally|You finish the race on the back of a lorry.|-25000|car,skills",
      "💎|Hidden gems|Your souvenir stone turns out to be a sapphire.|100000|learning"],
    road4:["⛵|Buy a dinghy|The previous owner forgot to mention the leak.|-30000|skills", "🐟|Fish and chips|You offer to treat the whole coach party.|-25000|hearts",
      "🏖️|Beach hut rent|Even the deckchairs are booked until September.|60000", "📰|Local celebrity|You commission a full-page story about yourself.|-35000|Journalist",
      "💊|Sea legs|The ferry has barely left the harbour.|-25000|Doctor", "📉|Shares slump|The umbrella company did not plan for sunshine.|0|slump",
      "📦|Clear your desk|The firm replaces you with a very large spreadsheet.|0|sacked", "📜|Make a will|The cat gets the armchair in writing.|-30000|Lawyer",
      "🌪️|Freak storm|Your roof is last seen heading out to sea.|-100000|home",
      "🍇|Prize vineyard|Your first vintage wins a county medal.|80000|skills", "🚓|Runaway caravan|It took four officers and a sheepdog to stop it.|-20000|Police officer",
      "📐|Dream extension|You want a sunroom. The plans include a turret.|-45000|Architect", "🚗|Harbour scrape|You reverse into a very solid mooring post.|-20000|car",
      "📚|Evening classes|You finally discover what algebra was for.|-20000|Teacher,learning", "🎁|Leaving collection|The office has been passing the hat round for weeks.|50000|hearts"],
  };
  const plain = { payday:"💷|Pay Day", moment:"⭐|Life moment", baby:"👶|New baby", twins:"👯|Twins", lawsuit:"⚖️|Day in court", trade:"💼|Swap jobs", study:"🌙|Family or night school",
    tax:"🧾|Tax bill", night:"📒|Retraining", wager:"🎯|Spin to win", start:"🏁|Start", grad:"🎓|Graduation", marriage:"💒|Wedding", house:"🏡|Buy a house",
    fork:"🔀|The fork", retire:"🌅|Retire" };
  const letters = { ...base.letters, K:"tax", N:"night", W:"wager" };
  const kinds = Object.fromEntries(Object.entries({ ...base.kinds, tax:{ name:"Tax bill" }, night:{ name:"Retraining" }, wager:{ name:"Spin to win" } }).map(([kind, value]) => [kind, { ...value }]));
  kinds.action.name = "Event";
  kinds.risky.name = "Risky event";
  kinds.trade.name = "Swap jobs";
  // Every kind of space has its own bright colour, and everywhere a car must stop is red.
  Object.entries({ start:"#23955a", payday:"#2fa84f", action:"#ffd21f", moment:"#9ad43c", risky:"#f26a21", baby:"#4db8f5", twins:"#ff7ebb",
    lawsuit:"#9a5bd6", trade:"#21b5ab", tax:"#8c9db5", night:"#3d5fe0", wager:"#c23bd6", home:"#17a398" }).forEach(([kind, color]) => kinds[kind].color = color);
  for (const kind of Object.keys(kinds)) if (kinds[kind].stop && kind !== "start") kinds[kind].color = "#dc2430";

  // The ways to score in a Full life match, besides money.
  const strands = { hearts:{ name:"Hearts", icon:"❤️" }, learning:{ name:"Learning", icon:"📚" }, skills:{ name:"Skills", icon:"🛠️" } };
  const actions = [], risky = [], scenes = {}, lanes = {};
  const covers = { car:"Car insurance covers this.", home:"Home insurance covers this." };
  const turns = { boom:{ text:"Take a free share.", label:"Free share", good:true }, slump:{ text:"Lose one share, if you have any.", label:"Lose a share" },
    sacked:{ text:"You are dealt a new job.", label:"New job" } };
  for (const [name, letterList] of Object.entries(spacesOf)) {
    let n = 0;
    lanes[name] = { ...base.lanes[name], spaces:letterList };
    scenes[name] = [...letterList].map(letter => {
      const kind = letters[letter];
      if (kind === "home") return base.places[name].icon + "|" + base.places[name].name;
      if (kind !== "action" && kind !== "risky") return plain[kind];
      const [icon, title, text, pounds, extra = ""] = events[name][n++].split("|"), cash = Number(pounds), extras = extra.split(",").filter(Boolean);
      const find = set => extras.find(x => x in set) || null, cover = find(covers), turn = find(turns), strand = find(strands);
      const job = extras.find(x => !(x in covers) && !(x in turns) && !(x in strands)) || null;
      (kind === "risky" ? risky : actions).push({ text:text + (turn ? " " + turns[turn].text : (cash < 0 ? " Pay £" : " Collect £") + Math.abs(cash).toLocaleString("en-GB") +
        (job ? " to the " + job.toLowerCase() : "") + ".") + (cover ? " " + covers[cover] : ""), cash, cover, job, strand, turn, ...(turn && { label:turns[turn].label, good:!!turns[turn].good }) });
      return icon + "|" + title;
    });
    if (n !== (events[name] || []).length) throw new Error("Classic " + name + " has " + n + " event spaces for " + events[name].length + " events");
  }
  const built = base.build(lanes, scenes, letters);
  // Every event belongs to one space, so there is no pile to shuffle.
  const seen = { action:0, risky:0 };
  for (const space of built.spaces) if (space.kind in seen) space.card = seen[space.kind]++;

  const luckyPays = 10000;
  const careers = [
    // A job that collects big fees from the other teams has a smaller salary.
    ["Vet", "🐾", 80000], ["Dentist", "🦷", 85000], ["Lawyer", "⚖️", 85000], ["Architect", "📐", 80000],
    ["Journalist", "📰", 80000], ["Doctor", "🩺", 90000], ["Teacher", "🍎", 80000], ["Accountant", "🧮", 75000],
    ["Baker", "🥐", 65000], ["Gardener", "🌻", 65000], ["Bus driver", "🚌", 65000], ["Builder", "🧱", 70000],
    ["Musician", "🎺", 65000], ["Hairdresser", "💇", 70000], ["Photographer", "📸", 60000], ["Police officer", "👮", 60000],
  ].map(([name, icon, salary], i) => {
    const degree = i < 8;
    const fees = actions.filter(card => card.job === name).reduce((sum, card) => sum - card.cash, 0);
    return { name, icon, degree, salary, fees:name === "Accountant" ? 40000 : name === "Teacher" ? fees + 20000 : fees,
      perk:name === "Accountant" ? "Collects every rival’s tax bill" : name === "Teacher" ? "Collects retraining, night school and class fees" : name === "Police officer" ? "Collects when a rival spins 10" :
        "Rivals pay up to £" + fees.toLocaleString("en-GB") + " in fees" };
  });

  // What a house sells for depends on a spin: 1 to 3, 4 to 7, or 8 to 10.
  const houses = [["Studio flat","🏢",40000], ["Terraced cottage","🏘️",60000], ["Garden maisonette","🌷",80000], ["Town semi","🏠",100000],
    ["Farmhouse","🐄",120000], ["Lakeside lodge","🛶",140000], ["Clifftop villa","🌴",160000], ["Country manor","🏛️",200000]]
    .map(([name, icon, price]) => ({ name, icon, price, sells:[.8, 1.2, 1.6].map(x => price * x), sale:price * 1.2, insurance:price / 4 }));

  // Bigger memories than in our edition, in five sizes. The letters say which part of life each one is: hearts, learning or skills.
  const order = base.moments.map((m, i) => i).sort((a, b) => base.moments[a].value - base.moments[b].value || a - b);
  const moments = base.moments.map((moment, i) => ({ ...moment, value:10000 * (1 + Math.floor(order.indexOf(i) / 6)),
    strand:{ h:"hearts", l:"learning", s:"skills" }["shlshlsshhsllsllhssshlhlhhsllh"[i]] }));

  return { ...base, ...built, edition:"classic", letters, kinds, lanes, actions, risky, careers, houses, moments, strands, luckyPays,
    loanUnit:20000, loanRepay:25000, tuitionLoans:2, lawsuit:50000, nightFee:20000, childBonus:10000, giftPerTeam:0,
    promotion:5000, study:{ fee:20000, raise:8000, one:5 },
    rounds:{ ...base.rounds, prize:10000, spots:[16000, 12000, 8000, 4000, 2000] },
    insurance:{ car:{ name:"Car insurance", icon:"🚗", price:10000 }, home:{ name:"Home insurance", icon:"🏠" } },
    share:{ price:50000, pays:10000 }, wager:{ stake:10000, wins:100000 }, police:10, estateMoments:4,
    // Points in a Full life match. Money counts too: one point for every `wealth` pounds.
    points:{ wealth:20000, wedding:10, child:2, college:10, early:10, night:8, job:5, payday:1, event:5, moment:5 },
    retirement:[
      { name:"Meadow Cottage", note:"One more life moment, and nobody can take yours." },
      { name:"Summit Estate", note:"The richest team here at the end wins 4 hidden life moments." },
    ] };
})();
