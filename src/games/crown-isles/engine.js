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
