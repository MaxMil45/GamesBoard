// EDIT ME. Everything you can change about The Road of Life lives in this file.
// - Each lane below is a string, one letter per space, in travel order. Keep the order
//   for saved matches: a save only stores positions, never names.
//     S start    P pay day   A action card   R risky-road action card
//     O life moment (a memory to keep, counted at the end)
//     B baby     T twins     L lawsuit       X trade careers
//     Q family or night school (stop)
//     G graduation (stop)    M marriage (stop)    H buy a house (stop)
//     F fork in the road (stop)    E retirement choice (stop)    D retirement home
// - "next" joins lanes. A lane with two entries is a visible split in the road.
// - route holds the drawing sketch (x, z) of each lane on the table. Spaces are spread
//   evenly along the line, so a longer line only spaces them out more.
// - places names and colours each part of the world; scenes gives every space its picture and name.
// - Careers, houses, action cards and money amounts follow. Amounts are whole pounds.
// All wording is original to this game.
globalThis.RoadOfLifeData = (() => {
  const startCash = 10000, loanUnit = 10000, loanRepay = 12500;
  const tuitionLoans = 5, giftPerTeam = 3000, lawsuit = 20000, childBonus = 10000;
  // First, second, third and later teams home collect these bonuses.
  const arrivalBonus = [30000, 20000, 10000, 0];
  // The safe home pays a fixed amount. The grand estate depends on the spinner (1–10).
  const retirement = [
    { name:"Meadow Cottage", note:"Safe · £50,000", bonus:50000 },
    { name:"Summit Estate", note:"Spin · £10,000 to £200,000",
      spin:[[4,10000],[9,75000],[10,200000]] },
  ];

  const kinds = {
    start:{ name:"Start", color:"#2f9e6a", stop:true },
    payday:{ name:"Pay Day", color:"#f2c230" },
    action:{ name:"Action card", color:"#f58c3a" },
    moment:{ name:"Life moment", color:"#9bd45a" },
    risky:{ name:"Risky card", color:"#c4282d" },
    baby:{ name:"Baby", color:"#69c7ff" },
    twins:{ name:"Twins", color:"#ff86c8" },
    lawsuit:{ name:"Lawsuit", color:"#8a4fd0" },
    trade:{ name:"Trade careers", color:"#1fb5b0" },
    study:{ name:"Family or night school", color:"#ff8f5a", stop:true },
    grad:{ name:"Graduation", color:"#3b6fd6", stop:true },
    marriage:{ name:"Wedding", color:"#ff6fa8", stop:true },
    house:{ name:"Buy a house", color:"#4cb86a", stop:true },
    fork:{ name:"Fork in the road", color:"#f4f0e4", stop:true },
    retire:{ name:"Retirement choice", color:"#17a398", stop:true },
    home:{ name:"Retirement home", color:"#17a398" },
  };
  const letters = { S:"start", P:"payday", A:"action", O:"moment", R:"risky", B:"baby", T:"twins",
    L:"lawsuit", X:"trade", Q:"study", G:"grad", M:"marriage", H:"house", F:"fork", E:"retire", D:"home" };

  // `next` names the lane(s) that follow. Two names means the road splits.
  const lanes = {
    start:   { spaces:"S", next:["college","career"], title:"Start" },
    college: { spaces:"OAAOAOAAOG", next:["road1"], title:"College road" },
    career:  { spaces:"AOAPOA", next:["road1"], title:"Career road" },
    road1:   { spaces:"AOAPALOAOAXPAOAM", next:["road2"], title:"High street" },
    road2:   { spaces:"OAPAQOAOAAH", next:["road3"], title:"Rolling hills" },
    road3:   { spaces:"OAAPAOLF", next:["family","risky"], title:"Hill road" },
    family:  { spaces:"BOAPTOAOABPOAOPA", next:["road4"], title:"Family road" },
    risky:   { spaces:"RORLPORXRRPROR", next:["road4"], title:"Risky road" },
    road4:   { spaces:"OAPABOAAOXPAOAOAPLAOABAPOAE", next:["meadow","summit"], title:"Homeward road" },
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
    college: ["🎉|Freshers’ week","🛏️|Halls","📚|Library","🧪|Science lab","☕|Union café","🏃|Sports day","🎨|Art studio","📝|Exam hall","🎸|Open mic","🎓|Graduation"],
    career:  ["👔|Interview","🚌|First commute","🧰|Tool shop",pay,"🥇|First big job","🥾|New boots"],
    road1:   ["🔑|Flat hunt","🎬|Cinema","🧺|Market",pay,"🏋️|City gym","⚖️|Courthouse","🎤|Concert","🌮|Food trucks","🐕|Dog park","🚇|Rush hour","💼|Job fair",pay,"🛋️|Flat-pack sofa","🍝|First date","💍|Ring shop","💒|Wedding"],
    road2:   ["✈️|Honeymoon","🚐|Road trip",pay,"🐑|Sheep farm","🌙|Family or night school","🌾|Windmill","🧀|Picnic","🎪|Village fête","☔|Muddy walk","📦|Moving day","🏡|Buy a house"],
    road3:   ["🚡|Cable car","⛷️|Ski lesson","☕|Hot cocoa",pay,"⛄|Snowball fight","🌌|Northern lights","⚖️|Ski-slope row","🔀|The fork"],
    family:  ["👶|New baby","🤸|Playground","🚸|School run",pay,"👯|Twins","🦒|Zoo trip","⚽|Football club","🎭|School play","🎂|Birthday","🍼|New baby",pay,"🎡|Big wheel","🍦|Ice creams","🐶|New puppy",pay,"🏰|Bouncy castle"],
    risky:   ["🎰|Casino","🪂|Skydive","🃏|Poker night","⚖️|Contract row",pay,"🐪|Camel trek","⛏️|Gold rush","💼|Headhunter","🚀|Rocket launch","🏎️|Race day",pay,"🎲|Lucky dice","🌋|Volcano tour","📈|Stock tip"],
    road4:   ["⛵|Harbour","🐟|Fish supper",pay,"🏖️|Beach hut","👶|New baby","🌊|Lighthouse","🎨|Art class","🥕|Allotment","🏅|Half marathon","💼|New career",pay,"⛳|Golf club","🍇|Vineyard","🏺|Antiques fair","🥂|Reunion","🚲|Bike ride",pay,"⚖️|Fence dispute","🧳|Lost luggage","🛳️|Cruise","📖|Book club","🧸|Adoption day","🎺|Bandstand",pay,"🎈|Balloon ride","🎁|Leaving party","🌅|Retire"],
    meadow:  ["🏡|Meadow Cottage"],
    summit:  ["🏰|Summit Estate"],
  };

  // Landing exactly on Pay Day is a promotion: this much more on every Pay Day to come.
  const promotion = 1000;
  // The choice in Green Valley. Night school costs a fee and adds to every later Pay Day. Family is a spin:
  // up to `one` is one child, higher is twins, and a life moment comes too.
  const study = { fee:10000, raise:4000, one:5 };
  // The little games after a full round, in turn, and what they pay.
  const rounds = { prize:5000, spots:[8000, 6000, 4000, 2000, 1000], kinds:["taps","guess","light","share","park"] };
  const roundGames = {
    taps:{ name:"Horn race", icon:"📯", how:"Tap the horn as fast as you can for five seconds.", wins:"Most honks wins" },
    guess:{ name:"Guess the wheel", icon:"🎡", how:"Pick a number. Then the wheel spins.", wins:"Closest wins" },
    light:{ name:"Green light", icon:"🚦", how:"Wait for green, then tap. Too soon and you are out.", wins:"Fastest wins" },
    share:{ name:"Share or grab", icon:"🤝", how:"If everyone shares, everyone is paid. One grabber takes it all. Two grabbers and nobody is paid.", wins:"Choose in secret" },
    park:{ name:"Parking spot", icon:"🅿️", how:"Pick a space in secret. If two cars pick the same one, neither is paid.", wins:"Have a space to yourself" },
  };

  // Building the board once keeps the engine, table and tests in step.
  function build(lanes, scenes, letters) {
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
    return { spaces, laneStart, laneEnd };
  }
  const { spaces, laneStart, laneEnd } = build(lanes, scenes, letters);

  // Salary is paid on every Pay Day passed or landed on. A degree is needed for the first deck.
  const careers = [
    { name:"Surgeon", icon:"🩺", salary:43000, degree:true }, { name:"Barrister", icon:"⚖️", salary:45000, degree:true },
    { name:"Pilot", icon:"✈️", salary:42000, degree:true }, { name:"Engineer", icon:"🏗️", salary:41000, degree:true },
    { name:"Architect", icon:"📐", salary:40000, degree:true }, { name:"Accountant", icon:"🧮", salary:39000, degree:true },
    { name:"Teacher", icon:"🍎", salary:46000, degree:true }, { name:"Librarian", icon:"📚", salary:44000, degree:true },
    { name:"Electrician", icon:"💡", salary:33000, degree:false }, { name:"Plumber", icon:"🔧", salary:32000, degree:false },
    { name:"Chef", icon:"🍳", salary:31000, degree:false }, { name:"Carpenter", icon:"🪚", salary:31000, degree:false },
    { name:"Mechanic", icon:"🚗", salary:30000, degree:false }, { name:"Farmer", icon:"🚜", salary:29000, degree:false },
    { name:"Postal worker", icon:"📮", salary:28000, degree:false }, { name:"Shop assistant", icon:"🛍️", salary:27000, degree:false },
  ];
  // House cards: what you pay now, and the sale value counted when you retire.
  const houses = [
    { name:"Studio flat", icon:"🏢", price:30000, sale:45000 }, { name:"Terraced cottage", icon:"🏘️", price:45000, sale:65000 },
    { name:"Garden maisonette", icon:"🌷", price:60000, sale:80000 }, { name:"Town semi", icon:"🏠", price:75000, sale:100000 },
    { name:"Farmhouse", icon:"🐄", price:100000, sale:120000 }, { name:"Lakeside lodge", icon:"🛶", price:120000, sale:150000 },
    { name:"Clifftop villa", icon:"🌴", price:150000, sale:180000 }, { name:"Country manor", icon:"🏛️", price:200000, sale:240000 },
  ];

  // cash: you collect (+) or pay (−). each: every other team pays you (+) or you pay each (−).
  // house: changes your house's sale value if you own one. raise: changes your salary.
  const cash = (text, cash) => ({ text:text + (cash < 0 ? " Pay " : " Collect ") + "£" + Math.abs(cash).toLocaleString("en-GB") + ".", cash });
  const each = (text, each) => ({ text:text + (each < 0 ? " Pay each other team " : " Every other team gives you ") + "£" + Math.abs(each).toLocaleString("en-GB") + ".", each });
  const actions = [
    cash("Your marrows win first prize at the village show.", 5000),
    cash("A distant cousin leaves you a small inheritance.", 12000),
    cash("A loft clear-out sells well at the car boot.", 2000),
    cash("Your handmade candles go viral.", 8000),
    cash("You win the pub quiz jackpot.", 4000),
    cash("The landlord returns an old deposit.", 6000),
    cash("Neighbours pay you to tutor their children.", 3000),
    cash("Your photograph wins a county contest.", 5000),
    cash("Your employer pays a surprise bonus.", 10000),
    cash("You find a forgotten savings bond.", 8000),
    each("It is your birthday and the party is a hit.", 1000),
    each("Your charity quiz night is a sell-out.", 1000),
    cash("The roof of your garden shed blows away.", -2000),
    cash("You need new tyres before the long drive.", -2000),
    cash("A speeding camera catches you.", -1000),
    cash("The boiler gives up in midwinter.", -5000),
    cash("A family day at the theme park.", -4000),
    each("You treat everyone to a restaurant dinner.", -1000),
    cash("Your vintage camera hobby gets expensive.", -6000),
    cash("The taxman finds a mistake in your return.", -8000),
    cash("A burst pipe floods the kitchen.", -4000),
    { text:"If you own a house, a new kitchen adds £8,000 to its sale value.", house:8000 },
    { text:"If you own a house, storm damage takes £5,000 off its sale value.", house:-5000 },
    { text:"Your manager notices your hard work. Your salary rises by £2,000.", raise:2000 },
    { text:"A training course pays off. Your salary rises by £1,000.", raise:1000 },
    cash("Your sourdough stall wins a regional award.", 4000),
  ];
  const risky = [
    cash("A bold venture pays off handsomely.", 44000),
    cash("Your risky investment collapses.", -20000),
    cash("You back a start-up that soars.", 60000),
    cash("A late night at the casino goes badly.", -16000),
    cash("A scratch card pays out big.", 32000),
    cash("Your insurer refuses a large claim.", -14000),
    each("Your lottery syndicate wins a share.", 4000),
    cash("A fraudster empties your account.", -24000),
    cash("A vintage car you restored sells at auction.", 40000),
    cash("A business partner vanishes with the deposit.", -24000),
    cash("A venture capitalist buys into your idea.", 50000),
    cash("A speculative flat flip goes wrong.", -18000),
  ];

  // Life moments: memories you collect face down. Everyone sees the story, and nobody sees what it is
  // worth until the end of the match. Each one can be collected once.
  const moments = [
    ["🏔️","You climbed a mountain. You mention it weekly.",12000], ["🐬","You swam with dolphins. One of them winked.",8000],
    ["📕","You wrote a novel. Your mum loved it.",14000], ["🎻","You learned the violin. The neighbours moved.",5000],
    ["🐈","A stray cat adopted you and took your chair.",6000], ["🌍","You went around the world with one sock.",15000],
    ["🥧","Your pie recipe became famous.",10000], ["🏆","You won the egg-and-spoon race at last.",5000],
    ["🌳","You planted a wood. It has owls now.",12000], ["💃","You danced on a table. The table survived.",7000],
    ["🚣","You rowed across a very large lake.",9000], ["🔭","You found a comet and named it Kevin.",15000],
    ["🧩","You finished the 5,000-piece jigsaw.",6000], ["🎙️","Your podcast found its eleventh listener.",5000],
    ["🐝","You keep bees. They mostly keep you.",8000], ["🚀","You touched a rocket that went to space.",13000],
    ["🧓","You saved a stranger’s day and never told anyone.",15000], ["🍜","You ate the hottest noodles in town.",7000],
    ["🛶","You built a canoe. It floats, mostly.",9000], ["🎨","A gallery hung your painting the right way up.",11000],
    ["📸","You took the photograph everyone remembers.",10000], ["🦜","You taught a parrot good manners.",6000],
    ["🏕️","You camped under a thousand stars.",8000], ["🎬","You were an extra. You still say your line.",10000],
    ["🧁","You baked for the whole street.",7000], ["⛸️","You skated on a frozen lake at dawn.",9000],
    ["🎹","You wrote a song people hum in shops.",13000], ["🌻","You grew the tallest sunflower in the county.",6000],
    ["🚂","You rode the night train and saw the sunrise.",11000], ["🕊️","You ended a family feud over a trifle.",12000],
  ].map(([icon, text, value]) => ({ icon, text, value }));

  return { moments, startCash, loanUnit, loanRepay, tuitionLoans, giftPerTeam, lawsuit, childBonus, promotion, study, rounds, roundGames,
    arrivalBonus, retirement, kinds, letters, lanes, route, places, spaces, laneStart, laneEnd, build,
    careers, houses, actions, risky };
})();
