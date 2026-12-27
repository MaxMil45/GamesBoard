// Six orbital stations. Generate the 2D outlines and 3D triangles from the same dock plans.
globalThis.RiskyIslesOrbit = (() => {
  const territories = [], tiles = [], outlines = [];
  const stations = [
    ["Aurora", "Frost Halo Dawn Prism"], ["Zenith", "Apex Vega Relay Quasar"],
    ["Ember", "Spark Flare Forge Nova"], ["Mirage", "Echo Dune Oasis Dust"],
    ["Horizon", "Pulse Beacon Rift Atlas"], ["Eclipse", "Umbra Shade Luna Tides"],
  ];
  const continents = stations.map(([name, docks], sector) => {
    const x = 325 + 575*(sector%3), y = sector < 3 ? 275 : 725;
    const ids = [], outer = [];
    // Each quarter turns clockwise from the northern spoke. Coordinates are tenths of a chart unit.
    for (const [k, dock] of docks.split(" ").entries()) {
      const id = territories.length;
      const point = (a,b) => {
        const [u,v] = [[a,b],[-b,a],[-a,-b],[b,-a]][k];
        return [10*x+u*13,10*y+v*10];
      };
      const points = [[0,0],[0,-155],[95,-155],[155,-95],[155,0]].map(pair => point(...pair));
      outer.push(...points.slice(1,-1));
      tiles.push({points,ends:[5],faces:[0,2,1,0,3,2,0,4,3]});
      const center = point(72,-78).map(n => n/10);
      territories.push({id,name:dock,center,continent:sector,neighbours:[]});
      ids.push(id);
    }
    outlines.push([outer]);
    return {name,ids,at:[x,y+(sector < 3 ? -198 : 198)],bonus:sector%3 === 1 ? 3 : 2};
  });
  const connect = (a,b) => {
    territories[a].neighbours.push(b);
    territories[b].neighbours.push(a);
  };
  for (const {ids} of continents) ids.forEach((id,k) => connect(id,ids[(k+1)%4]));
  // Two routes across each row, with narrow north/south crossings between the stations.
  const seaLinks = [[0,7],[1,6],[4,11],[5,10],[12,19],[13,18],[16,23],[17,22],
    [2,15],[5,16],[6,19],[9,20]];
  for (const [a,b] of seaLinks) connect(a,b);
  const cards = territories.map(({id}) => ({territory:id,suit:["Anchor","Crown","Star"][id%3]}));
  cards.push({suit:"Wild"},{suit:"Wild"});
  globalThis.RiskyIslesOrbitMap = {tiles,outlines};
  return {id:"orbit",title:"Starfall",realm:"Station",continents,territories,seaLinks,cards,
    startingArmies:[0,0,22,20,17], evenStart:{ 2:[0,2], 3:[0,1,2], 4:[0,1,2,1] }, tradeValues:[3,4,5,6,8,10],tradeIncrement:3};
})();
