export function createCampaign(playerCount, size = 20) {
  if (size < 1) throw new RangeError("Invalid map size");
  return { owners: Array(size).fill(-1), armies: Array(size).fill(0), playerCount };
}

export function resolveIslandAction(campaign, player, island, roll, allies = 0) {
  const owner = campaign.owners[island];
  if (owner === player) throw new RangeError("Cannot claim an owned island");
  const won = owner < 0 || roll + allies >= 4;
  if (won) {
    campaign.owners[island] = player;
    campaign.armies[island] = Math.max(1, campaign.armies[island] + 1);
  }
  return won;
}
