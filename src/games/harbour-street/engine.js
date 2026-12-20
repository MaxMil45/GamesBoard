function createAuction(playerCount) {
  if (!Number.isInteger(playerCount) || playerCount < 2)
    throw new RangeError("Harbour Street requires at least 2 players");
  return {
    balances: Array(playerCount).fill(20),
    incomes: Array(playerCount).fill(0),
    bid: 0,
    leader: -1,
    passed: [],
  };
}

function applyAuctionAction(state, player, increment, playerCount) {
  if (!Number.isInteger(player) || player < 0 || player >= playerCount)
    throw new RangeError("Invalid player");
  if (state.passed.includes(player))
    throw new RangeError("Player has already passed");

  if (increment > 0) {
    const amount = state.bid + increment;
    if (state.balances[player] < amount)
      throw new RangeError("Insufficient funds");
    state.bid = amount;
    state.leader = player;
  } else {
    state.passed.push(player);
  }

  const complete =
    state.passed.length === playerCount ||
    (state.leader >= 0 && state.passed.length === playerCount - 1);
  return { complete };
}

function settleAuction(state, rent) {
  if (state.leader >= 0) {
    state.balances[state.leader] -= state.bid;
    state.incomes[state.leader] += rent;
  }
  state.balances = state.balances.map(
    (balance, player) => balance + state.incomes[player],
  );
  const winner = state.leader;
  state.bid = 0;
  state.leader = -1;
  state.passed = [];
  return winner;
}

globalThis.GamesBoardHarbour = {
  createAuction,
  applyAuctionAction,
  settleAuction,
};
