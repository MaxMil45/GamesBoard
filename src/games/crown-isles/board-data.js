// EDIT ME — Risky Isles atlas. Row numbers are permanent territory and card IDs.
// Columns: name, garrison longitude and latitude, Natural Earth ADM0_A3 codes,
// land neighbours (list each border once). Sea crossings are listed separately.
// CODE:west:east:south:north clips a large country. After changing groupings,
// run python src/games/crown-isles/build-map.py to rebuild the offline meshes.
globalThis.RiskyIslesAtlas = extraRoutes => {
  const spot = (lon,lat) => [900+lon*4.8,584-lat*6.1]; // degrees to the 1800 x 1000 chart
  const continents = [
    ["North America", 5, 0, -139, 82],
    ["South America", 2, 8, -28, -52],
    ["Europe", 5, 13, 3, 83],
    ["Africa", 3, 20, -13, -32],
    ["Asia", 7, 26, 80, 85],
    ["Oceania", 2, 38, 140, -49],
  ].map(([name, bonus, first, lon, lat]) => ({ name, bonus, first, at:spot(lon,lat), ids:[] }));

  const territories = [
    ["Yukon", -140, 64, "USA:-180:-130 CAN:-180:-120", [1,4]],
    ["Prairies", -105, 58, "CAN:-120:-85", [2,4,5]],
    ["Labrador", -68, 55, "CAN:-85:0", [5]],
    ["Kalaallit Nunaat", -42, 72, "GRL", []],
    ["Rockies", -114, 39, "USA:-130:-99", [5,6]],
    ["Appalachia", -84, 37, "USA:-99:0", [6]],
    ["Mesoamerica", -101, 21, "MEX BLZ GTM HND NIC SLV CRI PAN", [8]],
    ["Antilles", -74, 22, "BHS CUB JAM HTI DOM PRI TTO", []],

    ["Orinoco", -69, 5, "COL VEN GUY SUR FRA:-90:-30", [9,10]],
    ["Andes", -76, -12, "ECU PER BOL", [10,11,12]],
    ["Amazonia", -50, -9, "BRA", [11]],
    ["La Plata", -57, -26, "PRY URY ARG:-90:0:-36:0", [12]],
    ["Patagonia", -70, -43, "CHL ARG:-90:0:-90:-36 FLK", []],

    ["North Atlantic", -17, 57, "GBR IRL ISL", []],
    ["Fennoscandia", 16, 68, "NOR SWE FIN", [26]],
    ["Iberia", -6, 40, "ESP PRT", [16]],
    ["Rhine", 4, 50, "FRA:-30:30 BEL LUX NLD DEU CHE AUT", [17,18]],
    ["Balkans", 19, 40, "ITA SVN HRV BIH MNE SRB KOS MKD ALB GRC BGR ROU", [18,19,30]],
    ["Vistula", 19, 54, "DNK POL CZE SVK HUN LTU EST LVA RUS:18:23:50:56", [19,26]],
    ["Dnieper", 33, 51, "BLR UKR MDA", [26]],

    ["Maghreb", 1, 27, "MAR SAH DZA TUN LBY MRT MLI NER", [21,22,23]],
    ["Guinea Coast", -6, 8, "SEN GMB GNB GIN SLE LBR CIV BFA GHA TGO BEN NGA", [23]],
    ["Nile", 31, 24, "EGY SDN SDS", [23,24,32]],
    ["Congo", 19, -3, "CMR TCD CAF GAB GNQ COG COD AGO", [24,25]],
    ["Rift Valley", 42, 5, "ETH ERI DJI SOM SOL KEN UGA TZA BDI RWA", [25]],
    ["Kalahari", 26, -22, "NAM ZAF LSO SWZ BWA ZMB ZWE MOZ MWI MDG", []],

    ["Volga", 45, 61, "RUS:23:60", [27,30,31]],
    ["Ob Basin", 77, 61, "RUS:60:100", [28,31,34]],
    ["Lena", 117, 63, "RUS:100:138", [29,34,35,37]],
    ["Bering Sea", 156, 64, "RUS:138:180 RUS:-180:-160", []],
    ["Anatolia", 41, 34.5, "TUR CYN CYP GEO ARM AZE SYR LBN IRQ", [31,32]],
    ["Caspian", 67, 43, "IRN KAZ UZB TKM TJK KGZ AFG", [33,34]],
    ["Arabia", 49, 22, "ISR PSX JOR KWT SAU QAT ARE OMN YEM", []],
    ["Deccan", 79, 21, "PAK IND NPL BTN BGD LKA", [34,36]],
    ["Gobi", 95, 42, "MNG CHN:0:104", [35,36]],
    ["Yangtze", 116, 31, "CHN:104:180 TWN", [36,37]],
    ["Mekong", 104, 16, "MMR THA LAO KHM VNM MYS BRN", [38]],
    ["East Sea", 137, 40, "PRK KOR JPN", []],

    ["Sunda", 118, -3, "IDN TLS PHL", [40]],
    ["Kimberley", 120, -25, "AUS:0:133", [40]],
    ["Coral Sea", 146, -25, "AUS:133:180 PNG SLB", []],
    ["Tasman", 170, -42, "NZL NCL VUT FJI", []],
  ].map(([name,lon,lat,codes,borders], id) => {
    const continent = continents.findLast(c => c.first <= id);
    continent.ids.push(id);
    return { name, id, center:spot(lon,lat), codes:codes.split(" "), borders,
      continent:continents.indexOf(continent), neighbours:[] };
  });

  // Optional waypoints are longitude/latitude pairs in sailing order.
  const seaLinks = [
    [0,29,[-180,65],[180,65]], [2,3], [3,13], [5,7], [6,7], [7,8],
    [10,21,[-33,0]], [13,14], [13,16], [14,18], [15,20], [17,22],
    [24,32], [29,37,[151,47]], [37,38,[133,17]], [38,39], [40,41],
    // The option for more sea routes: across the southern oceans, the Indian Ocean, the Atlantic and the Pacific.
    ...(extraRoutes ? [
      [25,39,[75,-13.5]], [12,25,[-13,-43]], [12,41,[-180,-51],[180,-51]], [24,33], [7,15,[-45,34]], [4,37,[-180,40],[180,40]],
    ] : []),
  ].map(([a,b,...way]) => [a,b,...way.map(at => spot(...at))]);
  function connect(a,b) {
    territories[a].neighbours.push(b);
    territories[b].neighbours.push(a);
  }
  for (const t of territories) for (const b of t.borders) connect(t.id,b);
  for (const [a,b] of seaLinks) connect(a,b);

  const suits = ["Anchor", "Crown", "Star"];
  const cards = territories.map(t => ({ territory:t.id, suit:suits[t.id%3] }));
  cards.push({ suit:"Wild" }, { suit:"Wild" });
  return { id:extraRoutes ? "routes" : "world", title:"The whole world", realm:"Continent", continents, territories, seaLinks, cards,
    tradeValues:[4,6,8,10,12,15], tradeIncrement:5, startingArmies:[0,0,40,35,30], evenStart:{ 2:[0,4], 3:[0,2,4], 4:[0,2,4,2] } };
};
globalThis.RiskyIslesData = RiskyIslesAtlas(false);
globalThis.RiskyIslesRoutes = RiskyIslesAtlas(true);
