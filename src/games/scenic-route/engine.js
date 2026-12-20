export function createLifeState(playerCount) {
  return {
    cash: Array(playerCount).fill(5),
    happiness: Array(playerCount).fill(0),
  };
}

export function chooseLifeAction(state, player, action) {
  if (action === "experience") {
    const cost = 2;
    if (state.cash[player] < cost) throw new RangeError("Not enough coins");
    state.cash[player] -= cost;
    state.happiness[player] += 4;
  } else if (action === "save") {
    state.cash[player] += 2;
  } else if (action === "work") {
    state.cash[player] += 3;
  } else {
    throw new RangeError("Unknown life action");
  }
  return state;
}
