export function shuffle(values, random = Math.random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function nextPlayer(current, playerCount) {
  return playerCount > 0 ? (current + 1) % playerCount : 0;
}

export function highestScoringPlayers(scores) {
  const high = Math.max(...scores);
  return scores
    .map((score, player) => (score === high ? player : -1))
    .filter((player) => player >= 0);
}
