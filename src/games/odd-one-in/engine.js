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

function createDuelPuzzle(count, random) {
  return {
    ...createDeduction(count, random),
    done: false,
    won: false,
    points: 0,
  };
}

function createDuel(count = 16, rounds = 2, random = Math.random) {
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 6)
    throw new RangeError("Invalid round count");
  return {
    count,
    rounds,
    round: 0,
    turn: 0,
    scores: [0, 0],
    history: [],
    puzzles: [createDuelPuzzle(count, random), createDuelPuzzle(count, random)],
    lastLog: "",
  };
}

function advanceDuel(duel, random = Math.random) {
  if (duel.puzzles.every((p) => p.done)) {
    duel.history.push(
      duel.puzzles.map((p) => ({
        secret: p.secret,
        asked: p.asked.length,
        won: p.won,
        points: p.points,
      })),
    );
    duel.round++;
    if (duel.round >= duel.rounds) {
      return { roundComplete: true, matchComplete: true };
    }
    duel.puzzles = [
      createDuelPuzzle(duel.count, random),
      createDuelPuzzle(duel.count, random),
    ];
    duel.turn = duel.round % 2;
    return { roundComplete: true, matchComplete: false };
  }
  const other = 1 - duel.turn;
  duel.turn = duel.puzzles[other].done ? duel.turn : other;
  return { roundComplete: false, matchComplete: false };
}

function askDuelFeature(duel, feature) {
  const team = duel.turn;
  const puzzle = duel.puzzles[team];
  if (puzzle.done) throw new RangeError("Team already finished this round");
  const answer = askFeature(puzzle, feature, characterFeatures(puzzle.secret));
  puzzle.answers[feature] = answer;
  const other = 1 - team;
  duel.turn = duel.puzzles[other].done ? team : other;
  return { team, feature, answer, nextTurn: duel.turn };
}

function guessDuelCharacter(duel, character, random = Math.random) {
  if (!Number.isInteger(character) || character < 0 || character >= duel.count)
    throw new RangeError("Invalid character");
  const team = duel.turn;
  const puzzle = duel.puzzles[team];
  if (puzzle.done) throw new RangeError("Team already finished this round");
  const won = character === puzzle.secret;
  const points = won ? 5 - puzzle.asked.length : 0;
  puzzle.done = true;
  puzzle.won = won;
  puzzle.points = points;
  duel.scores[team] += points;
  const progress = advanceDuel(duel, random);
  return {
    team,
    won,
    points,
    secret: puzzle.secret,
    nextTurn: duel.turn,
    ...progress,
  };
}

globalThis.GamesBoardOdd = {
  createDeduction,
  characterFeatures,
  askFeature,
  createDuel,
  askDuelFeature,
  guessDuelCharacter,
  features: FEATURES,
};
