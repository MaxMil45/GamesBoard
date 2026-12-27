// EDIT ME — The Lost Isles, an invented map for Risky Isles. Row numbers are permanent territory and card IDs.
// Columns: name, garrison x and y on the 1800 x 1000 chart, coast radius, land neighbours (list each border once).
// After moving anything, run python src/games/crown-isles/build-lost-map.py. It checks the borders below.
globalThis.RiskyIslesLost = (() => {
  // Columns: name, bonus, first land, label x and y, scenery, then capes that give the coast its outline (x, y, radius).
  const continents = [
    ["Frostfang", 4, 0, 322, 40, "ice", [[82,238,34],[62,290,22],[585,215,34],[632,238,22]]],
    ["Dragonspine", 4, 7, 1495, 40, "fire", [[1158,212,36],[1120,250,24],[1660,250,34],[1690,310,28],[1682,352,18]]],
    ["Moonglass", 3, 14, 1048, 54, "crystal", [[690,150,28],[1040,185,30]]],
    ["Thornwood", 4, 18, 142, 368, "wood", [[78,520,34],[70,580,24],[548,440,34],[470,640,30],[500,680,18]]],
    ["The Old Kingdom", 6, 25, 880, 300, "farm", [[655,400,28],[640,585,36],[596,620,22],[1108,410,34],[1145,376,20],[1070,655,32],[1112,684,18]]],
    ["Sunscar", 4, 33, 1350, 416, "sand", [[1225,560,34],[1190,605,24],[1690,520,34],[1712,470,20],[1610,745,34],[1400,735,30]]],
    ["Gloomfen", 2, 40, 285, 962, "fen", [[430,800,24]]],
    ["Skull Coast", 2, 44, 830, 958, "palm", []],
  ].map(([name, bonus, first, x, y, terrain, capes]) => ({ name, bonus, first, at:[x,y], terrain, capes, ids:[] }));

  const territories = [
    ["Hoarfrost", 150, 165, 71, [1,3]],
    ["Wolfjaw", 268, 130, 71, [2,3,4]],
    ["Icewhistle", 388, 132, 71, [4,5,6]],
    ["Palehorn", 205, 262, 69, [4]],
    ["Mammoth Rest", 330, 245, 69, [5]],
    ["Sledgeway", 450, 245, 69, [6]],
    ["Aurora Point", 508, 142, 67, []],

    ["Cinderfall", 1235, 158, 69, [8,11]],
    ["Dragon’s Maw", 1355, 130, 71, [9,11,12]],
    ["Ashgate", 1478, 132, 71, [10,12,13]],
    ["Wyrmtooth", 1600, 160, 71, [13]],
    ["Emberhold", 1290, 268, 69, [12]],
    ["Obsidian Reach", 1415, 252, 69, [13]],
    ["Smoulder", 1540, 262, 69, []],

    ["Silverwane", 760, 142, 67, [15,17]],
    ["Stargazer", 862, 108, 67, [16,17]],
    ["Shardspire", 965, 142, 67, [17]],
    ["Echo Hollow", 862, 208, 65, []],

    ["Mossgate", 132, 455, 69, [19,22]],
    ["Elderbough", 252, 450, 69, [20,22,23]],
    ["Briar Deep", 372, 440, 69, [21,23,24]],
    ["Foxglove", 482, 465, 67, [24]],
    ["Fernhollow", 175, 575, 71, [23]],
    ["Owlwatch", 298, 565, 69, [24]],
    ["Thistledown", 418, 572, 69, []],

    ["Kingsbridge", 728, 400, 69, [26,28,29]],
    ["Lanternfield", 850, 385, 69, [27,29]],
    ["Ravenmoor", 975, 395, 69, [30]],
    ["Stonewatch", 715, 520, 71, [29,31]],
    ["Highcastle", 842, 500, 69, [30,31,32]],
    ["Millbrook", 1010, 510, 73, [32]],
    ["Barleyrow", 775, 635, 71, [32]],
    ["Goldmere", 920, 625, 71, []],

    ["Mirage", 1300, 520, 69, [34,37]],
    ["Saltpan", 1420, 500, 69, [35,37,38]],
    ["Vulture Rock", 1540, 505, 69, [36,38]],
    ["Scorpion Flats", 1625, 588, 70, [38,39]],
    ["Sphinx’s Rest", 1348, 640, 71, [38]],
    ["Sunken Temple", 1485, 614, 71, [39]],
    ["Palm Haven", 1582, 700, 72, []],

    ["Toadstool", 210, 768, 65, [41,42]],
    ["Witchlight", 330, 782, 65, [42,43]],
    ["Croaker’s Mire", 242, 868, 65, [43]],
    ["Bogmother", 356, 882, 65, []],

    ["Cutlass Cay", 565, 800, 56, []],
    ["Smugglers’ Cove", 700, 868, 58, []],
    ["Rumrunner Bay", 862, 790, 56, []],
    ["Gallows Point", 990, 868, 58, []],
  ].map(([name, x, y, radius, borders], id) => {
    const continent = continents.findLast(c => c.first <= id);
    continent.ids.push(id);
    return { name, id, center:[x,y], radius, borders, continent:continents.indexOf(continent), neighbours:[] };
  });

  // Sea crossings, with optional waypoints. A ship that enters one whirlpool comes out of the other.
  const whirlpools = [[78,700],[1718,880]];
  const seaLinks = [
    [6,14], [16,7], [17,26], [3,19], [21,25], [27,11], [13,35], [30,33], [22,39,...whirlpools], [23,41],
    [24,44], [31,46], [43,44], [44,45], [45,46], [45,47], [46,47], [47,37],
  ];
  const connect = (a,b) => { territories[a].neighbours.push(b); territories[b].neighbours.push(a); };
  for (const t of territories) for (const b of t.borders) connect(t.id,b);
  for (const [a,b] of seaLinks) connect(a,b);

  const suits = ["Anchor","Crown","Star"];
  const cards = territories.map(t => ({ territory:t.id, suit:suits[t.id%3] }));
  cards.push({ suit:"Wild" }, { suit:"Wild" });
  return { id:"lost", title:"The Lost Isles", realm:"Realm", continents, territories, seaLinks, whirlpools, cards,
    // Armies and names are drawn a little smaller to fit. A few more lands need a few more armies.
    size:.84,
    tradeValues:[4,6,8,10,12,15], tradeIncrement:5, startingArmies:[0,0,45,39,33], evenStart:{ 2:[0,4], 3:[0,2,6], 4:[0,3,5,3] } };
})();
