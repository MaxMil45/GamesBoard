export function createDeduction(count = 8) {
  if (!Number.isInteger(count) || count < 2) throw new RangeError("Invalid character count");
  return { secret: Math.floor(Math.random() * count), asked: [], eliminated: [] };
}

export function askFeature(state, feature, secretFeatures) {
  if (state.asked.includes(feature)) throw new RangeError("Feature already asked");
  state.asked.push(feature);
  return Boolean(secretFeatures[feature]);
}
