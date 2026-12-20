const FEATURES = ["hat", "glasses", "smiling", "beard"];

function createDeduction(count = 16, random = Math.random) {
  if (!Number.isInteger(count) || count < 2)
    throw new RangeError("Invalid character count");
  return {
    secret: Math.floor(random() * count),
    asked: [],
    answers: {},
    eliminated: [],
  };
}

function characterFeatures(character) {
  return {
    hat: Boolean(character & 1),
    glasses: Boolean(character & 2),
    smiling: Boolean(character & 4),
    beard: Boolean(character & 8),
  };
}

function askFeature(state, feature, secretFeatures) {
  if (!FEATURES.includes(feature)) throw new RangeError("Unknown feature");
  if (state.asked.includes(feature))
    throw new RangeError("Feature already asked");
  state.asked.push(feature);
  return Boolean(secretFeatures[feature]);
}

globalThis.GamesBoardOdd = {
  createDeduction,
  characterFeatures,
  askFeature,
  features: FEATURES,
};
