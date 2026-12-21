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
  // The table is about 16 wide (x) and 9 deep (z). Negative z is towards the top.
  const route = {
    start:   [[-7.25,-3.7]],
    college: [[-7.25,-3.7],[-7.65,-2.75],[-7,-1.85],[-5.85,-1.95],[-5.3,-2.85],[-4.75,-3.4]],
    career:  [[-7.25,-3.7],[-6.55,-4.1],[-5.55,-3.7],[-4.65,-4.15]],
    road1:   [[-4.65,-3.7],[-3.65,-3.95],[-2.65,-3.3],[-1.55,-3.95],[-0.45,-3.25],[0.75,-3.95],[1.95,-3.25],[3.25,-3.9]],
    road2:   [[3.25,-3.9],[4.45,-3.3],[5.65,-3.95],[6.95,-3.5],[7.65,-2.6],[7.25,-1.8],[7.6,-0.9]],
    road3:   [[7.6,-0.9],[7.15,-0.1],[7.65,0.6],[7.15,1.3],[7.55,2.0],[7.25,2.7]],
    family:  [[7.25,2.7],[6.45,3.45],[5.25,3.9],[4.15,3.3],[2.95,3.9],[1.85,3.3],[0.75,3.8]],
    risky:   [[7.25,2.7],[6.15,2.15],[5.05,1.6],[3.95,2.05],[2.95,1.5],[1.85,2.25],[0.75,3.1]],
    road4:   [[0.75,3.5],[-0.45,3.95],[-1.75,3.4],[-3.05,3.9],[-4.35,3.4],[-5.55,3.9],[-6.65,3.2],
              [-7.15,2.1],[-5.75,1.55],[-4.15,1.75],[-3.25,0.75],[-4.35,0.15],[-5.75,0.1],[-6.75,-0.55]],
    meadow:  [[-6.75,-0.55],[-5.65,-1.25]],
    summit:  [[-6.75,-0.55],[-7.5,-1.45]],
  };

  // Building the board once keeps the engine, table and tests in step.
  const spaces = [], laneStart = {}, laneEnd = {};
  for (const [name, lane] of Object.entries(lanes)) {
    laneStart[name] = spaces.length;
    [...lane.spaces].forEach((letter, k) => spaces.push({ id:spaces.length, kind:letters[letter],
      lane:name, k, next:[], ...(lane.dest !== undefined ? { dest:lane.dest } : {}) }));
    laneEnd[name] = spaces.length - 1;
  }
  for (const [name, lane] of Object.entries(lanes)) {
    const last = spaces[laneEnd[name]];
    last.next = lane.next.map(n => laneStart[n]);
    for (let i = laneStart[name]; i < laneEnd[name]; i++) spaces[i].next = [i + 1];
  }

  // Salary is paid on every Pay Day passed or landed on. A degree is needed for the first deck.
  const careers = [
    { name:"Surgeon", salary:90000, degree:true }, { name:"Barrister", salary:80000, degree:true },
    { name:"Pilot", salary:75000, degree:true }, { name:"Engineer", salary:70000, degree:true },
    { name:"Architect", salary:65000, degree:true }, { name:"Accountant", salary:60000, degree:true },
    { name:"Teacher", salary:50000, degree:true }, { name:"Librarian", salary:42000, degree:true },
    { name:"Electrician", salary:55000, degree:false }, { name:"Plumber", salary:52000, degree:false },
    { name:"Chef", salary:46000, degree:false }, { name:"Carpenter", salary:44000, degree:false },
    { name:"Mechanic", salary:42000, degree:false }, { name:"Farmer", salary:38000, degree:false },
    { name:"Postal worker", salary:34000, degree:false }, { name:"Shop assistant", salary:30000, degree:false },
  ];
  // House cards: what you pay now, and the sale value counted when you retire.
  const houses = [
    { name:"Studio flat", price:60000, sale:80000 }, { name:"Terraced cottage", price:90000, sale:120000 },
    { name:"Garden maisonette", price:120000, sale:150000 }, { name:"Town semi", price:150000, sale:200000 },
    { name:"Farmhouse", price:200000, sale:240000 }, { name:"Lakeside lodge", price:240000, sale:300000 },
    { name:"Clifftop villa", price:300000, sale:350000 }, { name:"Country manor", price:400000, sale:500000 },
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
    arrivalBonus, retirement, kinds, letters, lanes, route, spaces, laneStart, laneEnd,
    careers, houses, actions, risky };
})();
