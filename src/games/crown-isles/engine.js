function createCampaign(playerCount, size = 20) {
  if (!Number.isInteger(playerCount) || playerCount < 1)
    throw new RangeError("Invalid player count");
  if (!Number.isInteger(size) || size < 1 || size % 5 !== 0)
    throw new RangeError("Invalid map size");
  return {
    owners: Array(size).fill(-1),
    armies: Array(size).fill(0),
    playerCount,
    width: 5,
  };
}

function attackBonus(campaign, player, island) {
  if (!Number.isInteger(island) || island < 0 || island >= campaign.owners.length)
    throw new RangeError("Invalid island");
  const adjacent = [-campaign.width, campaign.width];
  if (island % campaign.width > 0) adjacent.push(-1);
  if (island % campaign.width < campaign.width - 1) adjacent.push(1);
  const allies = adjacent.filter(
    (offset) => campaign.owners[island + offset] === player,
  ).length;
  const region = Math.floor(island / campaign.width);
  const regional = campaign.owners.filter(
    (owner, position) =>
      owner === player && Math.floor(position / campaign.width) === region,
  ).length >= 3
    ? 1
    : 0;
  return allies + regional;
}

function resolveIslandAction(campaign, player, island, roll) {
  if (!Number.isInteger(player) || player < 0 || player >= campaign.playerCount)
    throw new RangeError("Invalid player");
  if (!Number.isInteger(roll) || roll < 1 || roll > 6)
    throw new RangeError("Invalid roll");
  const owner = campaign.owners[island];
  if (owner === player) throw new RangeError("Cannot claim an owned island");
  const bonus = attackBonus(campaign, player, island);
  const won = owner < 0 || roll + bonus >= 4;
  if (won) {
    campaign.owners[island] = player;
    campaign.armies[island] = Math.max(1, campaign.armies[island] + 1);
  }
  return { won, bonus };
}

globalThis.GamesBoardIsles = {
  createCampaign,
  attackBonus,
  resolveIslandAction,
};

(() => {
  const names = ["Northwatch", "Haven", "Pine", "Skerry", "Frost",
    "Salt", "Orchid", "Cairn", "Mist", "Dawn",
    "Shell", "Gale", "Oak", "Coral", "Tide",
    "Westgate", "Pearl", "Reed", "Beacon", "Sunfall"];
  const ports = [2, 6, 13, 17];
  function launch(count) {
    if (![2, 3, 4].includes(count)) throw new RangeError("Invalid fleet count");
    const map = createCampaign(count);
    map.capitals = [0, 19, 4, 15].slice(0, count);
    map.supply = Array(count).fill(2);
    map.capitals.forEach((island, player) => {
      map.owners[island] = player;
      map.armies[island] = 2;
    });
    return map;
  }
  function lanes(map, i) {
    return [i - 1, i + 1, i - map.width, i + map.width].filter(j =>
      j >= 0 && j < map.owners.length &&
      (Math.abs(j - i) === map.width || Math.floor(i / map.width) === Math.floor(j / map.width)));
  }
  function points(map, player) {
    let total = 0;
    for (let i = 0; i < map.owners.length; i += map.width) {
      const region = map.owners.slice(i, i + map.width).filter(owner => owner === player);
      total += region.length + (region.length >= 3 ? 2 : 0);
    }
    for (const i of [...map.capitals, ...ports])
      if (map.owners[i] === player) total++;
    return total;
  }
  function preview(map, player, i, boost = false) {
    if (!Number.isInteger(i) || i < 0 || i >= map.owners.length ||
        !Number.isInteger(player) || player < 0 || player >= map.playerCount)
      throw new RangeError("Unknown territory or player");
    const owner = map.owners[i];
    const supply = map.supply[player];
    const adj = lanes(map, i);
    const allies = adj.filter(j => map.owners[j] === player).length;
    const linked = allies > 0;
    const region = Math.floor(i / map.width);
    const regional = map.owners.filter(
      (o, pos) => o === player && Math.floor(pos / map.width) === region,
    ).length >= 3 ? 1 : 0;
    if (owner === player)
      return {
        action: "Fortify", allowed: !boost && map.armies[i] < 3 && supply > 0, cost: 1,
        linked, allies, regional, route: "Own",
      };
    const exile = !map.owners.includes(player);
    if (owner < 0)
      return {
        action: "Claim", allowed: !boost && (linked || exile || supply >= 3),
        cost: linked || exile ? 0 : 3,
        linked, allies, regional,
        route: linked ? "Adjacent" : exile ? "Exile" : "Landing",
      };
    const cost = boost ? 2 : 0;
    const baseBonus = attackBonus(map, player, i);
    const bonus = baseBonus + cost;
    const target = 3 + map.armies[i];
    const rawNeeded = target - bonus;
    const needed = rawNeeded > 6 ? null : Math.max(1, rawNeeded);
    const escortChance = Math.round(Math.min(6, Math.max(0, 7 - target + baseBonus + 2)) * 100 / 6);
    return {
      action: "Attack", allowed: (linked || exile) && supply >= cost, bonus, target, cost,
      chance: Math.round(Math.min(6, Math.max(0, 7 - target + bonus)) * 100 / 6),
      needed, escortChance, linked, allies, regional,
      route: linked ? "Adjacent" : exile ? "Exile" : "Blocked",
    };
  }
  function command(map, player, i, boost, die) {
    const plan = preview(map, player, i, boost);
    if (!plan.allowed || !Number.isInteger(die) || die < 1 || die > 6)
      throw new RangeError("Invalid command");
    map.supply[player] -= plan.cost;
    const won = plan.action !== "Attack" || die + plan.bonus >= plan.target;
    if (plan.action === "Fortify") map.armies[i] = 3;
    else if (won) {
      map.owners[i] = player;
      map.armies[i] = 1;
    } else map.armies[i] = Math.max(1, map.armies[i] - 1);
    map.supply[player] = Math.min(4, map.supply[player] + 1 +
      Number(ports.some(j => map.owners[j] === player)));
    return { ...plan, won };
  }
  function planTurn(map, player, skill, random = Math.random) {
    let best = -Infinity;
    let move;
    for (const i of map.owners.keys()) {
      for (const boost of [false, true]) {
        const p = preview(map, player, i, boost);
        if (!p.allowed) continue;
        // Value gains and denied points including region swings.
        const owner = map.owners[i];
        const gain = m => points(m, player) - (owner < 0 ? 0 : points(m, owner));
        const future = { ...map, owners: map.owners.slice() };
        future.owners[i] = player;
        const benefit = p.action === "Fortify" ? 0.4 : gain(future) - gain(map);
        const utility = benefit * (p.chance ?? 100) / 100 - p.cost * 0.09 +
          (ports.includes(i) ? 0.22 : 0) + random() * [20, 3, 1, 0.2][skill];
        if (utility > best) {
          best = utility;
          move = { i, boost };
        }
      }
    }
    return move;
  }
  Object.assign(GamesBoardIsles, { launch, lanes, points, preview, command, planTurn, names, ports });
})();
