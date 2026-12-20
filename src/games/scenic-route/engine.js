const CHAPTERS = [
  [
    { id: "study", name: "Study", cost: 2, label: "Study<br>−2 coins · +2 career · +2 experience" },
    { id: "work", name: "Start work", cost: 0, label: "Start work<br>+3 coins · +1 career" },
    { id: "travel", name: "See the world", cost: 2, label: "See the world<br>−2 coins · +3 happiness · +1 experience" },
  ],
  [
    { id: "promotion", name: "Seek promotion", cost: 0, label: "Seek promotion<br>+coins from career · +1 career" },
    { id: "save", name: "Save steadily", cost: 0, label: "Save steadily<br>+2 coins" },
    { id: "travel", name: "Take a trip", cost: 2, label: "Take a trip<br>−2 coins · +3 happiness · +1 experience" },
  ],
  [
    { id: "home", name: "Buy a home", cost: 4, label: "Buy a home<br>−4 coins · +3 legacy · +1 happiness" },
    { id: "invest", name: "Invest", cost: 3, label: "Invest<br>−3 coins · +5 legacy" },
    { id: "work", name: "Work overtime", cost: 0, label: "Work overtime<br>+3 coins · +1 career" },
  ],
  [
    { id: "family", name: "Grow your family", cost: 2, label: "Grow your family<br>−2 coins · +3 happiness · +2 legacy" },
    { id: "career", name: "Build a business", cost: 2, label: "Build a business<br>−2 coins · +2 career · +2 legacy" },
    { id: "rest", name: "Take a slower pace", cost: 0, label: "Take a slower pace<br>+2 happiness" },
  ],
  [
    { id: "invest", name: "Grow investments", cost: 3, label: "Grow investments<br>−3 coins · +5 legacy" },
    { id: "travel", name: "Make a memory", cost: 2, label: "Make a memory<br>−2 coins · +3 happiness · +1 experience" },
    { id: "save", name: "Prepare for later", cost: 0, label: "Prepare for later<br>+2 coins" },
  ],
  [
    { id: "retire", name: "Retire early", cost: 0, label: "Retire early<br>+2 happiness · +1 legacy" },
    { id: "mentor", name: "Mentor someone", cost: 0, label: "Mentor someone<br>+2 happiness · +2 legacy" },
    { id: "work", name: "One last project", cost: 0, label: "One last project<br>+3 coins · +1 career" },
  ],
];

const STAT_KEYS = ["cash", "career", "experience", "happiness", "legacy"];

const LIFE_EVENTS = [
  // Chapter 0: Setting out (2 route variants; Study is untouched so Team 1 scores 9)
  {
    id: "open_road",
    chapter: 0,
    tag: "Fresh start",
    title: "The world opens up",
    summary: "Five coins in hand. Your first step shapes the opportunities ahead.",
    featured: 1,
    mods: {
      work: { note: "Signing bonus", cash: 1, happiness: 2 },
      travel: { note: "Youth grant", experience: 1 },
    },
  },
  {
    id: "college_letter",
    chapter: 0,
    tag: "New horizons",
    title: "A letter from college",
    summary: "Scholarships, apprenticeships, and rail passes all beckon at once.",
    featured: 2,
    mods: {
      work: { note: "Trade mentor", experience: 1, happiness: 1 },
      travel: { note: "Rail pass", happiness: 2, legacy: 1 },
    },
  },

  // Chapter 1: Finding your footing (3 branches from Chapter 0)
  {
    id: "graduate_track",
    chapter: 1,
    tag: "From Study",
    title: "Fast-track offer",
    summary: "Your studies caught a recruiter's eye—new doors open early.",
    mods: {
      promotion: { note: "Graduate tier", happiness: 1, legacy: 1 },
      save: { note: "Alumni stipend", cash: 2, legacy: 2 },
      travel: { note: "Research trip", career: 1, happiness: 1 },
    },
  },
  {
    id: "first_payday",
    chapter: 1,
    tag: "From Start work",
    title: "Rising through the ranks",
    summary: "Starting early built a solid nest egg and workplace trust.",
    mods: {
      promotion: { note: "Early lead", career: 1, happiness: 1 },
      save: { note: "Employer match", cash: 3, happiness: 2 },
      travel: { note: "Paid leave", costDelta: -1, happiness: 2 },
    },
  },
  {
    id: "postcards_home",
    chapter: 1,
    tag: "From Travel",
    title: "Stories from the road",
    summary: "Your travels sparked connections and a knack for adapting.",
    mods: {
      promotion: { note: "Global role", cash: 2, experience: 1 },
      save: { note: "Travel column", cash: 2, experience: 1, happiness: 1 },
      travel: { note: "Second horizon", experience: 1, happiness: 1 },
    },
  },

  // Chapter 2: Putting down roots (3 branches from Chapter 1)
  {
    id: "cottage_market",
    chapter: 2,
    tag: "From Saving",
    title: "A cottage for sale",
    summary: "Steady savings put prime property and early stakes within reach.",
    mods: {
      home: { note: "Buyer's market", costDelta: -1, happiness: 3, legacy: 2 },
      invest: { note: "Seed round", legacy: 2, experience: 1 },
      work: { note: "Lead contract", cash: 2, legacy: 2 },
    },
  },
  {
    id: "boom_town",
    chapter: 2,
    tag: "From Promotion",
    title: "A growing company",
    summary: "Career momentum brings relocation grants and equity offers.",
    mods: {
      home: { note: "Relocation aid", costDelta: -1, happiness: 2, legacy: 3 },
      invest: { note: "Company shares", career: 1, legacy: 1 },
      work: { note: "Executive sprint", cash: 2, career: 1 },
    },
  },
  {
    id: "nomad_crossroads",
    chapter: 2,
    tag: "From Travel",
    title: "Roots or wings?",
    summary: "Life on the move taught you to spot hidden value everywhere.",
    mods: {
      home: { note: "Fixer-upper", costDelta: -1, experience: 2, happiness: 2 },
      invest: { note: "Artisan co-op", costDelta: -1, happiness: 2 },
      work: { note: "Remote studio", cash: 2, experience: 1 },
    },
  },

  // Chapter 3: Midlife turning point (3 branches from Chapter 2)
  {
    id: "open_hearth",
    chapter: 3,
    tag: "From Home",
    title: "Making a home",
    summary: "A place of your own turns every gathering into a milestone.",
    mods: {
      family: { note: "Full table", happiness: 3, legacy: 3 },
      career: { note: "Home workshop", costDelta: -1, cash: 2, legacy: 2 },
      rest: { note: "Garden summer", happiness: 3, legacy: 2 },
    },
  },
  {
    id: "venture_call",
    chapter: 3,
    tag: "From Investing",
    title: "Dividends & ambition",
    summary: "Your portfolio gives you the freedom to back a bold next step.",
    mods: {
      family: { note: "Family trust", cash: 2, legacy: 2 },
      career: { note: "Backed founder", legacy: 2, experience: 1 },
      rest: { note: "Sabbatical yield", cash: 3, happiness: 1, legacy: 2 },
    },
  },
  {
    id: "change_of_pace",
    chapter: 3,
    tag: "From Overtime",
    title: "A change of pace",
    summary: "Years of steady hustle invite you to choose what matters most.",
    mods: {
      family: { note: "Reunion year", experience: 1, happiness: 2 },
      career: { note: "Solo practice", career: 1, happiness: 1 },
      rest: { note: "Deep recharge", happiness: 2, experience: 1 },
    },
  },

  // Chapter 4: The long view (3 branches from Chapter 3)
  {
    id: "family_horizon",
    chapter: 4,
    tag: "From Family",
    title: "A shared horizon",
    summary: "Family support makes big dreams and lasting plans sweeter.",
    mods: {
      invest: { note: "Legacy fund", legacy: 3, happiness: 2 },
      travel: { note: "Family voyage", happiness: 3, legacy: 2 },
      save: { note: "Rainy-day nest", cash: 4, happiness: 2, legacy: 1 },
    },
  },
  {
    id: "founder_wave",
    chapter: 4,
    tag: "From Business",
    title: "Expansion year",
    summary: "Your business reputation opens new markets and strong cashflow.",
    mods: {
      invest: { note: "Reinvest profits", costDelta: -1, legacy: 2, career: 1 },
      travel: { note: "Global summit", career: 1, experience: 1 },
      save: { note: "Profit share", cash: 4, legacy: 2 },
    },
  },
  {
    id: "second_wind",
    chapter: 4,
    tag: "From Slower pace",
    title: "A ticket around the world",
    summary: "With fresh energy and clear eyes, you plan for the decades ahead.",
    mods: {
      invest: { note: "Green bonds", happiness: 2, legacy: 2 },
      travel: { note: "Bucket list", experience: 1, happiness: 2 },
      save: { note: "Simple living", cash: 3, experience: 1, happiness: 1 },
    },
  },

  // Chapter 5: Finale & legacy (3 branches from overall trajectory)
  {
    id: "golden_coast",
    chapter: 5,
    tag: "Rich in Experience",
    title: "Life after work",
    summary: "A lifetime of rich experiences makes your final chapter glow.",
    mods: {
      retire: { note: "Golden memories", legacy: 2 },
      mentor: { note: "Storyteller", happiness: 2, legacy: 1 },
      work: { note: "Travel memoir", experience: 1, legacy: 2 },
    },
  },
  {
    id: "corner_office",
    chapter: 5,
    tag: "Career Peak",
    title: "Passing the torch",
    summary: "Peers look to your career—whether you mentor, consult, or step back.",
    mods: {
      retire: { note: "Board emeritus", legacy: 3 },
      mentor: { note: "Next generation", legacy: 3 },
      work: { note: "Flagship finale", cash: 2, career: 1, legacy: 3 },
    },
  },
  {
    id: "full_circle",
    chapter: 5,
    tag: "Balanced Journey",
    title: "Your next adventure",
    summary: "Your steady choices leave every final door wide open.",
    mods: {
      retire: { note: "Peaceful years", happiness: 1, legacy: 2 },
      mentor: { note: "Community pillar", happiness: 2, legacy: 2 },
      work: { note: "Encore project", cash: 2, career: 1, legacy: 3 },
    },
  },
];

const ACTION_NAMES = {
  study: "Study",
  work: "Work",
  travel: "Travel",
  promotion: "Promotion",
  save: "Save",
  home: "Home",
  invest: "Invest",
  family: "Family",
  career: "Business",
  rest: "Rest",
  retire: "Retire",
  mentor: "Mentor",
};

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

function lifeEvents() {
  return LIFE_EVENTS.map((ev) => ({
    ...ev,
    mods: Object.fromEntries(
      Object.entries(ev.mods).map(([k, v]) => [k, { ...v }]),
    ),
  }));
}

function baseActionDelta(state, player, action) {
  const delta = { cash: 0, career: 0, experience: 0, happiness: 0, legacy: 0 };
  switch (action) {
    case "study":
      delta.career += 2;
      delta.experience += 2;
      break;
    case "work":
      delta.cash += 3;
      delta.career += 1;
      break;
    case "promotion":
      delta.cash += 2 + state.career[player];
      delta.career += 1;
      break;
    case "save":
      delta.cash += 2;
      break;
    case "travel":
      delta.happiness += 3;
      delta.experience += 1;
      break;
    case "home":
      delta.legacy += 3;
      delta.happiness += 1;
      break;
    case "invest":
      delta.legacy += 5;
      break;
    case "family":
      delta.happiness += 3;
      delta.legacy += 2;
      break;
    case "career":
      delta.career += 2;
      delta.legacy += 2;
      break;
    case "rest":
      delta.happiness += 2;
      break;
    case "retire":
      delta.happiness += 2;
      delta.legacy += 1;
      break;
    case "mentor":
      delta.happiness += 2;
      delta.legacy += 2;
      break;
  }
  return delta;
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

  const cost = choice.cost || 0;
  if (state.cash[player] < cost) throw new RangeError("Not enough coins");
  state.cash[player] -= cost;

  const delta = baseActionDelta(state, player, action);
  for (const key of STAT_KEYS) {
    state[key][player] += delta[key];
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

function findEvent(id) {
  return LIFE_EVENTS.find((ev) => ev.id === id);
}

function selectLifeEvent(state, player, chapter, routeBit = 0, path = []) {
  if (!Number.isInteger(chapter) || chapter < 0 || chapter >= CHAPTERS.length)
    throw new RangeError("Invalid life chapter");
  if (!Number.isInteger(player) || player < 0 || player >= state.cash.length)
    throw new RangeError("Invalid player");
  const bit = routeBit ? 1 : 0;
  const history = Array.isArray(path) ? path : [];

  switch (chapter) {
    case 0:
      return findEvent(bit === 0 ? "open_road" : "college_letter");
    case 1:
      if (history[0] === "study") return findEvent("graduate_track");
      if (history[0] === "work") return findEvent("first_payday");
      if (history[0] === "travel") return findEvent("postcards_home");
      return findEvent(bit === 0 ? "first_payday" : "postcards_home");
    case 2:
      if (history[1] === "save") return findEvent("cottage_market");
      if (history[1] === "promotion") return findEvent("boom_town");
      if (history[1] === "travel") return findEvent("nomad_crossroads");
      if (state.cash[player] >= 8) return findEvent("cottage_market");
      return findEvent(bit === 0 ? "boom_town" : "nomad_crossroads");
    case 3:
      if (history[2] === "home" || history.includes("home"))
        return findEvent("open_hearth");
      if (history[2] === "invest" || history.includes("invest"))
        return findEvent("venture_call");
      return findEvent("change_of_pace");
    case 4:
      if (history[3] === "family" || history.includes("family"))
        return findEvent("family_horizon");
      if (history[3] === "career" || history.includes("career"))
        return findEvent("founder_wave");
      return findEvent("second_wind");
    case 5: {
      const exp = state.experience[player];
      const car = state.career[player];
      if (exp >= 4 && (exp >= car || bit === 1))
        return findEvent("golden_coast");
      if (car >= 5 || history.includes("career"))
        return findEvent("corner_office");
      return findEvent("full_circle");
    }
    default:
      throw new RangeError("Invalid life chapter");
  }
}

function previewLifeChoice(state, player, action, chapter, routeBit = 0, path = []) {
  if (!Number.isInteger(player) || player < 0 || player >= state.cash.length)
    throw new RangeError("Invalid player");
  const options = lifeOptions(chapter);
  const index = options.findIndex((item) => item.id === action);
  if (index < 0) {
    if (CHAPTERS.some((list) => list.some((item) => item.id === action)))
      throw new RangeError("Action unavailable in this chapter");
    throw new RangeError("Unknown life action");
  }

  const choice = options[index];
  const bit = routeBit ? 1 : 0;
  const history = Array.isArray(path) ? path : [];
  const event = selectLifeEvent(state, player, chapter, bit, history);
  const mod = (event.mods && event.mods[action]) || {};
  const spotlightIndex = chapter === 0 ? event.featured : bit === 0 ? 1 : 2;
  const isSpotlight = index === spotlightIndex;
  const cost = Math.max(0, (choice.cost || 0) + (mod.costDelta || 0));
  const affordable = state.cash[player] >= cost;

  const delta = baseActionDelta(state, player, action);
  for (const key of STAT_KEYS) {
    if (mod[key]) delta[key] += mod[key];
  }

  const notes = [];
  if (mod.note) notes.push(mod.note);
  if (mod.costDelta < 0) notes.push("−" + Math.abs(mod.costDelta) + " coin discount");

  if (chapter > 0 && isSpotlight) {
    delta.happiness += 2;
    notes.push("Spotlight +2 happiness");
  }

  if (chapter === 5) {
    if (action === "mentor") {
      const bonus = Math.floor(state.career[player] / 2);
      if (bonus > 0) {
        delta.legacy += bonus;
        notes.push("+" + bonus + " legacy from career");
      }
    } else if (action === "retire") {
      const bonus = state.experience[player];
      if (bonus > 0) {
        delta.happiness += bonus;
        notes.push("+" + bonus + " happiness from experience");
      }
    } else if (action === "work" && history.includes("home")) {
      delta.cash += 3;
      notes.push("+3 coins from home");
    }
  }

  const netCash = delta.cash - cost;
  const nextCash = state.cash[player] + netCash;
  const currentScore = lifeScore(state, player);
  const projectedScore =
    Math.floor(Math.max(0, nextCash) / 2) +
    (state.happiness[player] + delta.happiness) +
    (state.experience[player] + delta.experience) * 2 +
    (state.career[player] + delta.career) * 2 +
    (state.legacy[player] + delta.legacy);

  return {
    id: choice.id,
    name: choice.name,
    index,
    eventId: event.id,
    cost,
    baseCost: choice.cost || 0,
    affordable,
    isSpotlight,
    delta,
    netCash,
    scoreDelta: projectedScore - currentScore,
    projectedScore,
    notes,
  };
}

function lifeChapterView(state, player, chapter, routeBit = 0, path = []) {
  const bit = routeBit ? 1 : 0;
  const event = selectLifeEvent(state, player, chapter, bit, path);
  const choices = lifeOptions(chapter).map((choice) =>
    previewLifeChoice(state, player, choice.id, chapter, bit, path),
  );
  return { event, choices };
}

function applyLifeTurn(state, player, action, chapter, routeBit = 0, path = []) {
  const preview = previewLifeChoice(state, player, action, chapter, routeBit, path);
  if (!preview.affordable) throw new RangeError("Not enough coins");

  state.cash[player] = state.cash[player] - preview.cost + preview.delta.cash;
  state.career[player] += preview.delta.career;
  state.experience[player] += preview.delta.experience;
  state.happiness[player] += preview.delta.happiness;
  state.legacy[player] += preview.delta.legacy;

  if (Array.isArray(path)) path.push(action);

  const totalScore = lifeScore(state, player);
  return {
    ...preview,
    totalScore,
  };
}

function lifeArchetype(state, player, path = []) {
  const history = Array.isArray(path) ? path : [];
  const cashPts = Math.floor(state.cash[player] / 2);
  const careerPts = state.career[player] * 2;
  const expPts = state.experience[player] * 2;
  const hapPts = state.happiness[player];
  const legPts = state.legacy[player];

  if (history.includes("career") && careerPts >= expPts) return "Founder";
  if (history.includes("home") && history.includes("family")) return "Homesteader";
  if (expPts >= careerPts && expPts >= legPts && state.experience[player] >= 4)
    return "Trailblazer";
  if (careerPts >= expPts && careerPts >= legPts && state.career[player] >= 5)
    return "Executive";
  if (legPts >= careerPts && legPts >= expPts) return "Patron";
  if (hapPts >= legPts && hapPts >= careerPts) return "Free Spirit";
  if (cashPts >= 6) return "Saver";
  return "Balanced Life";
}

function lifeBreakdown(state, player, path = []) {
  if (!Number.isInteger(player) || player < 0 || player >= state.cash.length)
    throw new RangeError("Invalid player");
  const history = Array.isArray(path) ? path : [];
  const cash = state.cash[player];
  const career = state.career[player];
  const experience = state.experience[player];
  const happiness = state.happiness[player];
  const legacy = state.legacy[player];

  const points = {
    cash: Math.floor(cash / 2),
    career: career * 2,
    experience: experience * 2,
    happiness,
    legacy,
  };
  const total = lifeScore(state, player);
  const archetype = lifeArchetype(state, player, history);
  const pathNames = history.map((id) => ACTION_NAMES[id] || id);

  return {
    archetype,
    stats: { cash, career, experience, happiness, legacy },
    points,
    total,
    pathNames,
  };
}

globalThis.GamesBoardLife = {
  createLifeState,
  lifeOptions,
  lifeEvents,
  chooseLifeAction,
  lifeScore,
  selectLifeEvent,
  previewLifeChoice,
  lifeChapterView,
  applyLifeTurn,
  lifeBreakdown,
};
