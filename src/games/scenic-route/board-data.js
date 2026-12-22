// EDIT ME. Everything you can change about The Road of Life lives in this file.
// - Each lane below is a string, one letter per space, in travel order. Keep the order
//   for saved matches: a save only stores positions, never names.
//     S start    P pay day   A action card   R risky-road action card
//     B baby     T twins     L lawsuit       X trade careers
//     G graduation (stop)    M marriage (stop)    H buy a house (stop)
//     F fork in the road (stop)    E retirement choice (stop)    D retirement home
// - "next" joins lanes. A lane with two entries is a visible split in the road.
// - route holds the drawing sketch (x, z) of each lane on the table. Spaces are spread
//   evenly along the line, so a longer line only spaces them out more.
// - places names and colours each part of the world; scenes gives every space its picture and name.
// - Careers, houses, action cards and money amounts follow. Amounts are whole pounds.
// All wording is original to this game.
globalThis.RoadOfLifeData = (() => {
  const startCash = 10000, loanUnit = 20000, loanRepay = 25000;
  const tuitionLoans = 3, giftPerTeam = 10000, lawsuit = 50000, childBonus = 30000;
  // First, second, third and later teams home collect these bonuses.
  const arrivalBonus = [60000, 40000, 20000, 0];
  // The safe home pays a fixed amount. The grand estate depends on the spinner (1–10).
  const retirement = [
    { name:"Meadow Cottage", note:"Safe · £150,000", bonus:150000 },
    { name:"Summit Estate", note:"Spin · £20,000 to £500,000",
      spin:[[4,20000],[9,250000],[10,500000]] },
  ];

  const kinds = {
    start:{ name:"Start", color:"#2f9e6a", stop:true },
    payday:{ name:"Pay Day", color:"#f2c230" },
    action:{ name:"Action card", color:"#f58c3a" },
    risky:{ name:"Risky card", color:"#c4282d" },
    baby:{ name:"Baby", color:"#69c7ff" },
    twins:{ name:"Twins", color:"#ff86c8" },
    lawsuit:{ name:"Lawsuit", color:"#8a4fd0" },
    trade:{ name:"Trade careers", color:"#1fb5b0" },
    grad:{ name:"Graduation", color:"#3b6fd6", stop:true },
    marriage:{ name:"Wedding", color:"#ff6fa8", stop:true },
    house:{ name:"Buy a house", color:"#4cb86a", stop:true },
    fork:{ name:"Fork in the road", color:"#f4f0e4", stop:true },
    retire:{ name:"Retirement choice", color:"#17a398", stop:true },
    home:{ name:"Retirement home", color:"#17a398" },
  };
  const letters = { S:"start", P:"payday", A:"action", R:"risky", B:"baby", T:"twins",
    L:"lawsuit", X:"trade", G:"grad", M:"marriage", H:"house", F:"fork", E:"retire", D:"home" };

  // `next` names the lane(s) that follow. Two names means the road splits.
  const lanes = {
    start:   { spaces:"S", next:["college","career"], title:"Start" },
    college: { spaces:"AAAAAAAAAG", next:["road1"], title:"College road" },
    career:  { spaces:"APAAPA", next:["road1"], title:"Career road" },
    road1:   { spaces:"APAAPLAAPAXAAPAM", next:["road2"], title:"High street" },
    road2:   { spaces:"AAPABAAPAAH", next:["road3"], title:"Rolling hills" },
    road3:   { spaces:"APAAPALF", next:["family","risky"], title:"Hill road" },
    family:  { spaces:"BAPATAAPABAPAAPA", next:["road4"], title:"Family road" },
    risky:   { spaces:"RPRLRPRXRPRRPR", next:["road4"], title:"Risky road" },
    road4:   { spaces:"APAABAPAAXAPAAPAALAPABAPAAE", next:["meadow","summit"], title:"Homeward road" },
    meadow:  { spaces:"D", next:[], title:"Meadow Cottage", dest:0 },
    summit:  { spaces:"D", next:[], title:"Summit Estate", dest:1 },
  };

  // Drawing sketch. The first point is where the lane begins, the last is its final space.
  // The world is about 44 wide (x) and 30 deep (z). Negative z is towards the top.
  const route = {
    start:   [[-19.6,-11.2]],
    college: [[-19.6,-11.2],[-20,-8],[-19.4,-4.6],[-16.4,-3],[-13,-4.2],[-11.4,-7]],
    career:  [[-19.6,-11.2],[-17,-12.8],[-14,-12.4],[-11.4,-10.9]],
    road1:   [[-11.2,-9.2],[-9.4,-9.4],[-7,-11.6],[-3.6,-9.6],[0,-11.7],[3.6,-9.6],[7,-11.6],[10,-10]],
    road2:   [[10,-10],[12.6,-11.2],[16,-12],[19,-10.6],[20,-7.4],[17.8,-4.8],[19.8,-2.2]],
    road3:   [[19.8,-2.2],[19.8,0],[17.6,2],[19.8,4.4],[18.2,6.8],[19.4,9.2]],
    family:  [[19.4,9.2],[18.4,12],[15.2,13.2],[11.6,11.4],[8,13.2],[4.2,11.4],[0.4,13]],
    risky:   [[19.4,9.2],[16.4,8.6],[14,6],[10.6,7.8],[7.4,5.4],[4,7.4],[0.8,5.8],[-1.2,8.4],[-0.6,10.8]],
    road4:   [[-0.6,12.2],[-3,12],[-6.4,13.4],[-10,11.6],[-14,13.2],[-18,12.2],[-20,9.2],[-17.4,6.8],
              [-13.4,8.4],[-9.6,7],[-6.4,4.8],[-8.6,1.8],[-12.6,2.8],[-16,2]],
    meadow:  [[-16,2],[-18.8,3.4]],
    summit:  [[-16,2],[-17.6,0]],
  };

  // The world is split into places. Every lane belongs to one; its colour paints that lane's
  // action spaces and the ground around them.
  const places = {
    start:   { name:"Town Gate", icon:"🏁", color:"#2f9e6a", note:"Every journey starts here." },
    college: { name:"College Campus", icon:"🎓", color:"#b8543f", note:"Lectures, late nights and one big exam." },
    career:  { name:"Workshop Row", icon:"🧰", color:"#d08a2c", note:"Straight to work, straight to wages." },
    road1:   { name:"The Big City", icon:"🏙️", color:"#4d6fc4", note:"Bright lights, first flats and first dates." },
    road2:   { name:"Green Valley", icon:"🐑", color:"#5c9c3a", note:"Farms, fêtes and a place of your own." },
    road3:   { name:"Snowy Peaks", icon:"🏔️", color:"#5a9cc4", note:"Mind the slopes. A big choice is ahead." },
    family:  { name:"Funfair Park", icon:"🎡", color:"#d0609c", note:"Babies, birthdays and sticky fingers." },
    risky:   { name:"Fortune Desert", icon:"🎰", color:"#b8452e", note:"Win big or lose big." },
    road4:   { name:"Sunset Coast", icon:"⛵", color:"#1d93a0", note:"The long, lovely drive home." },
    meadow:  { name:"Meadow Cottage", icon:"🏡", color:"#17a398", note:"Quiet, safe and yours." },
    summit:  { name:"Summit Estate", icon:"🏰", color:"#7a56b8", note:"One last spin for a fortune." },
  };
  // One entry for every space, in travel order: a picture and a short name.
  const pay = "💷|Pay Day";
  const scenes = {
    start:   ["🏁|Start"],
    college: ["🎉|Freshers’ week","🛏️|Halls","📚|Library","🧪|Science lab","☕|Union café","🏃|Sports day","🎨|Art studio","🎸|Open mic","📝|Exam hall","🎓|Graduation"],
    career:  ["👔|Interview",pay,"🧰|Tool shop","⏰|Early shift",pay,"🥾|New boots"],
    road1:   ["🔑|Flat hunt",pay,"🧺|Market","🏋️|City gym",pay,"⚖️|Courthouse","🎬|Cinema","🌮|Food trucks",pay,"🎤|Concert","💼|Job fair","🐕|Dog park","🍝|First date",pay,"💍|Ring shop","💒|Wedding"],
    road2:   ["✈️|Honeymoon","🚐|Road trip",pay,"🐑|Sheep farm","👶|New baby","🌾|Windmill","🧀|Picnic",pay,"🎪|Village fête","☔|Muddy walk","🏡|Buy a house"],
    road3:   ["🚡|Cable car",pay,"⛷️|Ski lesson","☕|Hot cocoa",pay,"⛄|Snowball fight","⚖️|Ski-slope row","🔀|The fork"],
    family:  ["👶|New baby","🤸|Playground",pay,"🚸|School run","👯|Twins","🦒|Zoo trip","⚽|Football club",pay,"🎂|Birthday","🍼|New baby","🎡|Big wheel",pay,"🍦|Ice creams","🐶|New puppy",pay,"🏰|Bouncy castle"],
    risky:   ["🎰|Casino",pay,"🪂|Skydive","⚖️|Contract row","🃏|Poker night",pay,"⛏️|Gold rush","💼|Headhunter","🚀|Rocket launch",pay,"🏎️|Race day","🌋|Volcano tour",pay,"📈|Stock tip"],
    road4:   ["⛵|Harbour",pay,"🌊|Lighthouse","🐟|Fish supper","👶|New baby","🏖️|Beach hut",pay,"🎨|Art class","🥕|Allotment","💼|New career","🏅|Half marathon",pay,"🍇|Vineyard","⛳|Golf club",pay,"🏺|Antiques fair","🥂|Reunion","⚖️|Fence dispute","🛳️|Cruise",pay,"📖|Book club","🧸|Adoption day","🎺|Bandstand",pay,"🎈|Balloon ride","🎁|Leaving party","🌅|Retire"],
    meadow:  ["🏡|Meadow Cottage"],
    summit:  ["🏰|Summit Estate"],
  };

  // Building the board once keeps the engine, table and tests in step.
  const spaces = [], laneStart = {}, laneEnd = {};
  for (const [name, lane] of Object.entries(lanes)) {
    laneStart[name] = spaces.length;
    [...lane.spaces].forEach((letter, k) => spaces.push({ id:spaces.length, kind:letters[letter],
      lane:name, k, next:[], icon:scenes[name][k].split("|")[0], name:scenes[name][k].split("|")[1], ...(lane.dest !== undefined ? { dest:lane.dest } : {}) }));
    laneEnd[name] = spaces.length - 1;
  }
  for (const [name, lane] of Object.entries(lanes)) {
    const last = spaces[laneEnd[name]];
    last.next = lane.next.map(n => laneStart[n]);
    for (let i = laneStart[name]; i < laneEnd[name]; i++) spaces[i].next = [i + 1];
  }

  // Salary is paid on every Pay Day passed or landed on. A degree is needed for the first deck.
  const careers = [
    { name:"Surgeon", icon:"🩺", salary:90000, degree:true }, { name:"Barrister", icon:"⚖️", salary:80000, degree:true },
    { name:"Pilot", icon:"✈️", salary:75000, degree:true }, { name:"Engineer", icon:"🏗️", salary:70000, degree:true },
    { name:"Architect", icon:"📐", salary:65000, degree:true }, { name:"Accountant", icon:"🧮", salary:60000, degree:true },
    { name:"Teacher", icon:"🍎", salary:50000, degree:true }, { name:"Librarian", icon:"📚", salary:42000, degree:true },
    { name:"Electrician", icon:"💡", salary:55000, degree:false }, { name:"Plumber", icon:"🔧", salary:52000, degree:false },
    { name:"Chef", icon:"🍳", salary:46000, degree:false }, { name:"Carpenter", icon:"🪚", salary:44000, degree:false },
    { name:"Mechanic", icon:"🚗", salary:42000, degree:false }, { name:"Farmer", icon:"🚜", salary:38000, degree:false },
    { name:"Postal worker", icon:"📮", salary:34000, degree:false }, { name:"Shop assistant", icon:"🛍️", salary:30000, degree:false },
  ];
  // House cards: what you pay now, and the sale value counted when you retire.
  const houses = [
    { name:"Studio flat", icon:"🏢", price:60000, sale:80000 }, { name:"Terraced cottage", icon:"🏘️", price:90000, sale:120000 },
    { name:"Garden maisonette", icon:"🌷", price:120000, sale:150000 }, { name:"Town semi", icon:"🏠", price:150000, sale:200000 },
    { name:"Farmhouse", icon:"🐄", price:200000, sale:240000 }, { name:"Lakeside lodge", icon:"🛶", price:240000, sale:300000 },
    { name:"Clifftop villa", icon:"🌴", price:300000, sale:350000 }, { name:"Country manor", icon:"🏛️", price:400000, sale:500000 },
  ];

  // cash: you collect (+) or pay (−). each: every other team pays you (+) or you pay each (−).
  // house: changes your house's sale value if you own one. raise: changes your salary.
  const cash = (text, cash) => ({ text:text + (cash < 0 ? " Pay " : " Collect ") + "£" + Math.abs(cash).toLocaleString("en-GB") + ".", cash });
  const each = (text, each) => ({ text:text + (each < 0 ? " Pay each other team " : " Every other team gives you ") + "£" + Math.abs(each).toLocaleString("en-GB") + ".", each });
  const actions = [
    cash("Your marrows win first prize at the village show.", 10000),
    cash("A distant cousin leaves you a small inheritance.", 25000),
    cash("A loft clear-out sells well at the car boot.", 5000),
    cash("Your handmade candles go viral.", 15000),
    cash("You win the pub quiz jackpot.", 8000),
    cash("The landlord returns an old deposit.", 12000),
    cash("Neighbours pay you to tutor their children.", 6000),
    cash("Your photograph wins a county contest.", 10000),
    cash("Your employer pays a surprise bonus.", 20000),
    cash("You find a forgotten savings bond.", 15000),
    each("It is your birthday and the party is a hit.", 3000),
    each("Your charity quiz night is a sell-out.", 2000),
    cash("The roof of your garden shed blows away.", -5000),
    cash("You need new tyres before the long drive.", -5000),
    cash("A speeding camera catches you.", -3000),
    cash("The boiler gives up in midwinter.", -10000),
    cash("A family day at the theme park.", -8000),
    each("You treat everyone to a restaurant dinner.", -2000),
    cash("Your vintage camera hobby gets expensive.", -12000),
    cash("The taxman finds a mistake in your return.", -15000),
    cash("A burst pipe floods the kitchen.", -7500),
    { text:"If you own a house, a new kitchen adds £15,000 to its sale value.", house:15000 },
    { text:"If you own a house, storm damage takes £10,000 off its sale value.", house:-10000 },
    { text:"Your manager notices your hard work. Your salary rises by £3,000.", raise:3000 },
    { text:"A training course pays off. Your salary rises by £2,000.", raise:2000 },
    cash("Your sourdough stall wins a regional award.", 9000),
  ];
  const risky = [
    cash("A bold venture pays off handsomely.", 90000),
    cash("Your risky investment collapses.", -50000),
    cash("You back a start-up that soars.", 120000),
    cash("A late night at the casino goes badly.", -40000),
    cash("A scratch card pays out big.", 60000),
    cash("Your insurer refuses a large claim.", -35000),
    each("Your lottery syndicate wins a share.", 10000),
    cash("A fraudster empties your account.", -70000),
    cash("A vintage car you restored sells at auction.", 80000),
    cash("A business partner vanishes with the deposit.", -60000),
    cash("A venture capitalist buys into your idea.", 100000),
    cash("A speculative flat flip goes wrong.", -45000),
  ];

  return { startCash, loanUnit, loanRepay, tuitionLoans, giftPerTeam, lawsuit, childBonus,
    arrivalBonus, retirement, kinds, letters, lanes, route, places, spaces, laneStart, laneEnd,
    careers, houses, actions, risky };
})();
