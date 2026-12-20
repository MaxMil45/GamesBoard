const CHAPTERS = [
  [
    { id: "study", cost: 2, label: "Study<br>−2 coins · +2 career · +2 experience" },
    { id: "work", cost: 0, label: "Start work<br>+3 coins · +1 career" },
    { id: "travel", cost: 2, label: "See the world<br>−2 coins · +3 happiness · +1 experience" },
  ],
  [
    { id: "promotion", cost: 0, label: "Seek promotion<br>+coins from career · +1 career" },
    { id: "save", cost: 0, label: "Save steadily<br>+2 coins" },
    { id: "travel", cost: 2, label: "Take a trip<br>−2 coins · +3 happiness · +1 experience" },
  ],
  [
    { id: "home", cost: 4, label: "Buy a home<br>−4 coins · +3 legacy · +1 happiness" },
    { id: "invest", cost: 3, label: "Invest<br>−3 coins · +5 legacy" },
    { id: "work", cost: 0, label: "Work overtime<br>+3 coins · +1 career" },
  ],
  [
    { id: "family", cost: 2, label: "Grow your family<br>−2 coins · +3 happiness · +2 legacy" },
    { id: "career", cost: 2, label: "Build a business<br>−2 coins · +2 career · +2 legacy" },
    { id: "rest", cost: 0, label: "Take a slower pace<br>+2 happiness" },
  ],
  [
    { id: "invest", cost: 3, label: "Grow investments<br>−3 coins · +5 legacy" },
    { id: "travel", cost: 2, label: "Make a memory<br>−2 coins · +3 happiness · +1 experience" },
    { id: "save", cost: 0, label: "Prepare for later<br>+2 coins" },
  ],
  [
    { id: "retire", cost: 0, label: "Retire early<br>+2 happiness · +1 legacy" },
    { id: "mentor", cost: 0, label: "Mentor someone<br>+2 happiness · +2 legacy" },
    { id: "work", cost: 0, label: "One last project<br>+3 coins · +1 career" },
  ],
];

function createLifeState(playerCount) {
  return {
    cash: Array(playerCount).fill(5),
    happiness: Array(playerCount).fill(0),
    experience: Array(playerCount).fill(0),
    career: Array(playerCount).fill(0),
    legacy: Array(playerCount).fill(0),
  };
}

function lifeOptions(chapter) {
  if (!Number.isInteger(chapter) || chapter < 0 || chapter >= CHAPTERS.length)
    throw new RangeError("Invalid life chapter");
  return CHAPTERS[chapter].map((choice) => ({ ...choice }));
}

function chooseLifeAction(state, player, action, chapter) {
  if (!Number.isInteger(player) || player < 0 || player >= state.cash.length)
    throw new RangeError("Invalid player");
  const choice = lifeOptions(chapter).find((item) => item.id === action);
  if (!choice) {
    if (CHAPTERS.some((options) => options.some((item) => item.id === action)))
      throw new RangeError("Action unavailable in this chapter");
    throw new RangeError("Unknown life action");
  }

  const costs = {
    study: 2,
    travel: 2,
    home: 4,
    invest: 3,
    family: 2,
    career: 2,
  };
  const cost = costs[action] || 0;
  if (state.cash[player] < cost) throw new RangeError("Not enough coins");
  state.cash[player] -= cost;

  switch (action) {
    case "study":
      state.career[player] += 2;
      state.experience[player] += 2;
      break;
    case "work":
      state.cash[player] += 3;
      state.career[player] += 1;
      break;
    case "promotion":
      state.cash[player] += 2 + state.career[player];
      state.career[player] += 1;
      break;
    case "save":
      state.cash[player] += 2;
      break;
    case "travel":
      state.happiness[player] += 3;
      state.experience[player] += 1;
      break;
    case "home":
      state.legacy[player] += 3;
      state.happiness[player] += 1;
      break;
    case "invest":
      state.legacy[player] += 5;
      break;
    case "family":
      state.happiness[player] += 3;
      state.legacy[player] += 2;
      break;
    case "career":
      state.career[player] += 2;
      state.legacy[player] += 2;
      break;
    case "rest":
    case "retire":
      state.happiness[player] += 2;
      if (action === "retire") state.legacy[player] += 1;
      break;
    case "mentor":
      state.happiness[player] += 2;
      state.legacy[player] += 2;
      break;
  }
  return state;
}

function lifeScore(state, player) {
  return (
    Math.floor(state.cash[player] / 2) +
    state.happiness[player] +
    state.experience[player] * 2 +
    state.career[player] * 2 +
    state.legacy[player]
  );
}

globalThis.GamesBoardLife = {
  createLifeState,
  lifeOptions,
  chooseLifeAction,
  lifeScore,
};
