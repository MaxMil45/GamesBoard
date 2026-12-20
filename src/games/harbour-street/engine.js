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
  if (playerCount !== state.balances.length || !Number.isSafeInteger(increment) || increment < 0)
    throw new RangeError("Invalid bid");
  if (state.leader === player) throw new RangeError("Already leading");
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


// Each licence belongs to a district. An outstanding bond suspends both
// rent and district membership, but leaves the underlying resale value.
(() => {
  const names = ["Pier", "Café", "Gallery", "Marina", "Market", "Lido",
    "Ferry", "Hotel", "Arcade", "Wharf", "Bakery", "Theatre"];
  const districts = ["Quay", "Old Town", "Riviera"];
  function properties(order) {
    return order.map(id => ({
      name: names[id], district: id % 3, rent: 1 + Math.floor(id / 3) % 3,
      owner: -1, upgraded: false, bond: false,
    }));
  }
  function value(lot) {
    return 3 + lot.rent * 2 + (lot.upgraded ? 2 : 0);
  }
  function accounts(state, lots, team, visitors) {
    const owned = lots.filter(l => l.owner === team);
    const active = owned.filter(l => !l.bond);
    const distinct = new Set(active.map(l => l.district)).size;
    const bonus = active.length - distinct;
    const income = bonus + active.reduce((total, l) =>
      total + l.rent + Number(l.upgraded) + Number(l.district === visitors), 0);
    const equity = owned.reduce((total, l) => total + value(l) - (l.bond ? 6 : 0), 0);
    return { income, bonus, equity, wealth: equity + state.balances[team] };
  }
  function options(lot) {
    if (lot.bond) return [{ id: "repay", cash: -6, label: "Repay £6" }];
    return [
      ...(!lot.upgraded ? [{ id: "build", cash: -5, label: "Build £5" }] : []),
      { id: "borrow", cash: 5, label: "Mortgage +£5" },
      { id: "sell", cash: value(lot) - 2, label: "Sell +£" + (value(lot) - 2) },
    ];
  }
  function manage(state, team, lot, action) {
    const option = options(lot).find(o => o.id === action);
    if (!option || lot.owner !== team || !Number.isInteger(team) || team < 0 ||
        team >= state.balances.length || state.balances[team] + option.cash < 0 ||
        state.passed.includes(team) || state.leader === team)
      throw new RangeError("Invalid investment");
    state.balances[team] += option.cash;
    if (action === "sell") lot.owner = -1;
    if (action === "build") lot.upgraded = true;
    lot.bond = action === "borrow";
  }
  function trade(state, lot, seller, buyer, price) {
    if (lot.owner !== seller || lot.bond || seller === buyer ||
        ![seller, buyer].every(i => Number.isInteger(i) && i >= 0 && i < state.balances.length) ||
        !Number.isSafeInteger(price) || price <= 0 ||
        state.balances[buyer] - price < (buyer === state.leader ? state.bid : 0))
      throw new RangeError("Invalid trade");
    state.balances[buyer] -= price;
    state.balances[seller] += price;
    lot.owner = buyer;
  }
  function closeLot(state, lots, index, visitors) {
    const winner = state.leader;
    lots[index].owner = winner;
    state.incomes = state.balances.map((_, team) =>
      accounts(state, lots, team, visitors).income);
    return settleAuction(state, 0);
  }
  function bidLimit(lots, index, team, visitors, skill) {
    const lot = lots[index];
    const pair = lots.some(l => l.owner === team && !l.bond && l.district === lot.district);
    const rent = lot.rent + Number(pair);
    const premium = Number(visitors === lot.district);
    return Math.floor((value(lot) + rent * (lots.length - index) + premium)
      * [0.48, 0.65, 0.81, 0.94][skill]);
  }
  function projectWin(state, lots, index, team, bid, visitors) {
    if (!Number.isInteger(index) || index < 0 || index >= lots.length ||
        !Number.isInteger(team) || team < 0 || team >= state.balances.length ||
        !Number.isSafeInteger(bid) || bid < 0)
      throw new RangeError("Invalid projection");
    const before = accounts(state, lots, team, visitors);
    const simulated = lots.map((l, i) => i === index ? { ...l, owner: team, bond: false } : l);
    const after = accounts(state, simulated, team, visitors);
    const cashAfter = state.balances[team] - bid + after.income;
    const wealth = cashAfter + after.equity;
    const passCash = state.balances[team] + before.income;
    const passWealth = passCash + before.equity;
    return {
      bid,
      affordable: state.balances[team] >= bid,
      income: after.income,
      deltaIncome: after.income - before.income,
      bonus: after.bonus,
      equity: after.equity,
      cashAfter,
      wealth,
      passCash,
      passWealth,
      deltaWealth: wealth - passWealth,
    };
  }
  function previewManage(state, lots, team, lotIndex, action, visitors) {
    if (!Number.isInteger(lotIndex) || lotIndex < 0 || lotIndex >= lots.length ||
        !Number.isInteger(team) || team < 0 || team >= state.balances.length)
      throw new RangeError("Invalid investment");
    const lot = lots[lotIndex];
    const option = options(lot).find(o => o.id === action);
    const before = accounts(state, lots, team, visitors);
    const allowed = Boolean(option) && lot.owner === team &&
      state.balances[team] + option.cash >= 0 &&
      !state.passed.includes(team) && state.leader !== team;
    if (!option) {
      return {
        id: action, label: action, allowed: false, cashDelta: 0,
        incomeDelta: 0, equityDelta: 0, wealthDelta: 0,
        nextIncome: before.income, nextWealth: before.wealth,
      };
    }
    const simBalances = state.balances.slice();
    simBalances[team] += option.cash;
    const simLots = lots.map((l, i) => i !== lotIndex ? l : {
      ...l,
      owner: action === "sell" ? -1 : l.owner,
      upgraded: action === "build" ? true : l.upgraded,
      bond: action === "borrow",
    });
    const after = accounts({ balances: simBalances }, simLots, team, visitors);
    return {
      id: option.id,
      label: option.label,
      allowed,
      cashDelta: option.cash,
      incomeDelta: after.income - before.income,
      equityDelta: after.equity - before.equity,
      wealthDelta: after.wealth - before.wealth,
      nextIncome: after.income,
      nextWealth: after.wealth,
    };
  }
  Object.assign(GamesBoardHarbour, {
    districts, properties, value, accounts, options, manage, trade, closeLot, bidLimit,
    projectWin, previewManage,
  });
})();
