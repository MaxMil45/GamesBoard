// Pure rules engine for Guess Which (classic two-sided face-guessing game).
// Requires src/games/odd-one-in/board-data.js for full trait & character metadata
// (also retains legacy compatibility exports for standalone unit tests).
const GamesBoardOdd = (() => {
  const LEGACY_FEATURES = ["hat", "glasses", "smiling", "beard"];

  function getData() {
    if (globalThis.GuessWhichData) return globalThis.GuessWhichData;
    // Minimal fallback if engine.js is loaded standalone without board-data.js.
    const traits = [
      { id: "hat", group: "accessories", label: "Hat?", question: "Are they wearing a hat?", short: "Hat" },
      { id: "glasses", group: "accessories", label: "Glasses?", question: "Are they wearing glasses?", short: "Glasses" },
      { id: "smiling", group: "face", label: "Smiling?", question: "Are they smiling?", short: "Smiling" },
      { id: "beard", group: "face", label: "Beard?", question: "Do they have a beard?", short: "Beard" },
    ];
    const names = [
      "Ada", "Mei", "Iris", "Noor", "Zoe", "Bea", "Rose", "June",
      "Leo", "Finn", "Otis", "Hugo", "Felix", "Raj", "Ken", "Amir",
    ];
    const characters = names.map((name, id) => ({
      id,
      name,
      col: id % 4,
      row: Math.floor(id / 4),
      traits: {
        hat: Boolean(id & 1),
        glasses: Boolean(id & 2),
        smiling: Boolean(id & 4),
        beard: Boolean(id & 8),
      },
    }));
    return {
      count: 16,
      sides: [
        { id: 0, name: "Emerald", label: "Team 1", symbol: "◆" },
        { id: 1, name: "Amber", label: "Team 2", symbol: "▲" },
      ],
      traits,
      traitGroups: [{ id: "all", label: "Traits", traits }],
      characters,
    };
  }

  function traitById(traitId) {
    return getData().traits.find(t => t.id === traitId) || null;
  }

  function characterById(faceId) {
    const chars = getData().characters;
    if (!Number.isInteger(faceId) || faceId < 0 || faceId >= chars.length) return null;
    return chars[faceId];
  }

  function sideLabel(state, sideIndex) {
    if (state.mode === "solo") return sideIndex === 0 ? "You" : "Computer";
    return "Team " + (sideIndex + 1);
  }

  function dealSecrets(count, random) {
    const first = Math.floor(random() * count);
    let second = Math.floor(random() * (count - 1));
    if (second >= first) second += 1;
    return [first, second];
  }

  function freshSides(count, pickMode, random) {
    const secrets = pickMode === "choose" ? [-1, -1] : dealSecrets(count, random);
    return [0, 1].map(i => ({
      secret: secrets[i],
      flipped: Array(count).fill(false),
      asked: [],
      answers: {},
    }));
  }

  function create(options = {}) {
    const data = getData();
    const count = data.count;
    const teams = options.teams === 1 ? 1 : options.mode === "solo" ? 1 : 2;
    const mode = options.mode === "solo" || teams === 1 ? "solo" : "duel";
    const difficulty = ["easy", "normal", "hard"].includes(options.difficulty)
      ? options.difficulty
      : "normal";
    const bestOf = [1, 3, 5].includes(options.bestOf) ? options.bestOf : 1;
    const autoFlip = options.autoFlip === undefined ? true : Boolean(options.autoFlip);
    const pickMode = options.pickMode === "choose" ? "choose" : "deal";
    const starter = options.starter === 1 ? 1 : 0;
    const random = typeof options.random === "function" ? options.random : Math.random;

    const sides = freshSides(count, pickMode, random);
    // In solo + choose mode, let Player 1 pick first; AI picks right after Player 1 confirms.
    const initialCurrent = pickMode === "choose" && mode === "solo" ? 0 : starter;

    return {
      mode,
      teams,
      difficulty,
      bestOf,
      targetWins: Math.ceil(bestOf / 2),
      autoFlip,
      pickMode,
      round: 1,
      roundStarter: starter,
      current: initialCurrent,
      turnNumber: 1,
      phase: pickMode === "choose" ? "pick" : "ask",
      scores: [0, 0],
      sides,
      pendingFlip: null,
      lastQuestion: null,
      lastGuess: null,
      roundWinner: -1,
      roundReason: null,
      winner: -1,
      roundHistory: [],
      log: [],
    };
  }

  function clone(state) {
    return {
      ...state,
      scores: [...state.scores],
      sides: state.sides.map(side => ({
        secret: side.secret,
        flipped: [...side.flipped],
        asked: [...side.asked],
        answers: { ...side.answers },
      })),
      pendingFlip: state.pendingFlip
        ? { ...state.pendingFlip, ruledOut: [...state.pendingFlip.ruledOut] }
        : null,
      lastQuestion: state.lastQuestion ? { ...state.lastQuestion } : null,
      lastGuess: state.lastGuess ? { ...state.lastGuess } : null,
      roundHistory: state.roundHistory.map(r => ({
        ...r,
        secrets: [...r.secrets],
        questions: [...r.questions],
      })),
      log: [...state.log],
    };
  }

  function answerTrait(faceId, traitId) {
    const ch = characterById(faceId);
    if (!ch) throw new RangeError("Invalid face id: " + faceId);
    if (!traitById(traitId)) throw new RangeError("Unknown trait: " + traitId);
    return Boolean(ch.traits[traitId]);
  }

  function standingFaces(state, sideIndex) {
    const side = state.sides[sideIndex];
    if (!side) throw new RangeError("Invalid side index");
    const out = [];
    for (let i = 0; i < side.flipped.length; i++) {
      if (!side.flipped[i]) out.push(i);
    }
    return out;
  }

  function consistentFaces(state, sideIndex) {
    const data = getData();
    const side = state.sides[sideIndex];
    if (!side) throw new RangeError("Invalid side index");
    const out = [];
    for (let i = 0; i < data.count; i++) {
      const ok = side.asked.every(traitId => answerTrait(i, traitId) === side.answers[traitId]);
      if (ok) out.push(i);
    }
    return out;
  }

  function ruledOutByAnswer(state, sideIndex, traitId, answer) {
    const standing = standingFaces(state, sideIndex);
    return standing.filter(id => answerTrait(id, traitId) !== Boolean(answer));
  }

  function inconsistentStanding(state, sideIndex) {
    const side = state.sides[sideIndex];
    return standingFaces(state, sideIndex).filter(id =>
      side.asked.some(traitId => answerTrait(id, traitId) !== side.answers[traitId])
    );
  }

  function pickDistinctRandom(count, exclude, random) {
    let pick = Math.floor(random() * (count - 1));
    if (pick >= exclude) pick += 1;
    return pick;
  }

  function apply(state, action, random = Math.random) {
    if (!action || typeof action !== "object") throw new Error("Action required");
    const data = getData();
    const count = data.count;
    const next = clone(state);
    const events = [];

    if (action.type === "setAutoFlip") {
      if (next.phase === "over") throw new Error("Match is already over");
      next.autoFlip = Boolean(action.enabled);
      if (next.autoFlip && next.phase === "flip") {
        const acting = next.current;
        const toFlip = inconsistentStanding(next, acting);
        for (const id of toFlip) next.sides[acting].flipped[id] = true;
        next.pendingFlip = null;
        next.current = 1 - acting;
        next.turnNumber += 1;
        next.phase = "ask";
        if (toFlip.length) events.push({ type: "flip", side: acting, faceIds: toFlip, down: true });
        events.push({ type: "turn", side: next.current });
      }
      return { state: next, events };
    }

    if (next.phase === "over") throw new Error("Match is already over");

    if (action.type === "pickSecret") {
      if (next.phase !== "pick") throw new Error("Not in secret selection phase");
      const faceId = action.faceId;
      if (!Number.isInteger(faceId) || faceId < 0 || faceId >= count) {
        throw new RangeError("Invalid face id");
      }
      const acting = next.current;
      next.sides[acting].secret = faceId;
      events.push({ type: "pickSecret", side: acting, faceId });

      if (next.mode === "solo" && next.sides[1].secret < 0) {
        const aiSecret = pickDistinctRandom(count, faceId, random);
        next.sides[1].secret = aiSecret;
        events.push({ type: "pickSecret", side: 1, faceId: aiSecret });
      }

      if (next.sides[0].secret >= 0 && next.sides[1].secret >= 0) {
        next.phase = "ask";
        next.current = next.roundStarter;
        next.log.push(`Round ${next.round}: both mystery faces locked in.`);
        events.push({ type: "turn", side: next.current });
      } else {
        next.current = 1 - acting;
      }
      return { state: next, events };
    }

    if (action.type === "ask") {
      if (next.phase !== "ask") throw new Error("Can only ask a question during the ask phase");
      const trait = traitById(action.trait);
      if (!trait) throw new RangeError("Unknown trait: " + action.trait);
      const acting = next.current;
      const opponent = 1 - acting;
      const side = next.sides[acting];
      if (side.asked.includes(trait.id)) throw new RangeError("Trait already asked");

      const answer = answerTrait(next.sides[opponent].secret, trait.id);
      side.asked.push(trait.id);
      side.answers[trait.id] = answer;

      const ruledOut = ruledOutByAnswer(next, acting, trait.id, answer);
      next.lastQuestion = {
        side: acting,
        trait: trait.id,
        label: trait.label,
        question: trait.question,
        answer,
        ruledOutCount: ruledOut.length,
        turn: next.turnNumber,
      };
      next.log.push(
        `${sideLabel(next, acting)} asked "${trait.label}" — ${answer ? "Yes" : "No"}${
          ruledOut.length ? ` (${ruledOut.length} ruled out)` : ""
        }.`
      );
      events.push({ type: "ask", side: acting, trait: trait.id, answer, ruledOut });

      const auto = next.autoFlip || (next.mode === "solo" && acting === 1);
      if (auto) {
        for (const id of ruledOut) side.flipped[id] = true;
        if (ruledOut.length) {
          events.push({ type: "flip", side: acting, faceIds: ruledOut, down: true });
        }
        next.pendingFlip = null;
        next.current = opponent;
        next.turnNumber += 1;
        next.phase = "ask";
        events.push({ type: "turn", side: next.current });
      } else {
        next.phase = "flip";
        next.pendingFlip = {
          side: acting,
          trait: trait.id,
          answer,
          ruledOut,
        };
      }
      return { state: next, events };
    }

    if (action.type === "toggleFace") {
      if (next.phase !== "flip") throw new Error("Can only flip faces manually during the flip phase");
      const faceId = action.faceId;
      if (!Number.isInteger(faceId) || faceId < 0 || faceId >= count) {
        throw new RangeError("Invalid face id");
      }
      const acting = next.current;
      const down = !next.sides[acting].flipped[faceId];
      next.sides[acting].flipped[faceId] = down;
      events.push({ type: "flip", side: acting, faceIds: [faceId], down });
      return { state: next, events };
    }

    if (action.type === "autoFlip") {
      if (next.phase !== "flip") throw new Error("Auto-flip can only be used during the flip phase");
      const acting = next.current;
      const toFlip = inconsistentStanding(next, acting);
      for (const id of toFlip) next.sides[acting].flipped[id] = true;
      if (toFlip.length) {
        events.push({ type: "flip", side: acting, faceIds: toFlip, down: true });
      }
      return { state: next, events };
    }

    if (action.type === "endFlip") {
      if (next.phase !== "flip") throw new Error("Not in flip phase");
      const acting = next.current;
      next.pendingFlip = null;
      next.current = 1 - acting;
      next.turnNumber += 1;
      next.phase = "ask";
      events.push({ type: "turn", side: next.current });
      return { state: next, events };
    }

    if (action.type === "guess") {
      if (next.phase !== "ask") throw new Error("Can only guess a face on your turn");
      const faceId = action.faceId;
      if (!Number.isInteger(faceId) || faceId < 0 || faceId >= count) {
        throw new RangeError("Invalid face id");
      }
      const acting = next.current;
      const opponent = 1 - acting;
      const secret = next.sides[opponent].secret;
      const correct = faceId === secret;
      const roundWinner = correct ? acting : opponent;
      const reason = correct ? "correctGuess" : "wrongGuess";
      const guessedName = characterById(faceId).name;
      const secretName = characterById(secret).name;

      next.scores[roundWinner] += 1;
      next.roundWinner = roundWinner;
      next.roundReason = reason;
      next.lastGuess = {
        side: acting,
        faceId,
        guessedName,
        secret,
        secretName,
        correct,
        roundWinner,
      };
      next.roundHistory.push({
        round: next.round,
        winner: roundWinner,
        reason,
        secrets: [next.sides[0].secret, next.sides[1].secret],
        questions: [next.sides[0].asked.length, next.sides[1].asked.length],
        guessedBy: acting,
        guessedFace: faceId,
      });

      if (correct) {
        next.log.push(`${sideLabel(next, acting)} guessed ${guessedName} — Correct! Wins Round ${next.round}.`);
      } else {
        next.log.push(
          `${sideLabel(next, acting)} guessed ${guessedName} — Wrong (it was ${secretName})! ${sideLabel(next, opponent)} wins Round ${next.round}.`
        );
      }

      if (next.scores[roundWinner] >= next.targetWins) {
        next.phase = "over";
        next.winner = roundWinner;
      } else {
        next.phase = "roundOver";
      }

      events.push({
        type: "guess",
        side: acting,
        faceId,
        secret,
        correct,
        roundWinner,
        matchOver: next.phase === "over",
      });
      return { state: next, events };
    }

    if (action.type === "nextRound") {
      if (next.phase !== "roundOver") throw new Error("Round is not finished");
      next.round += 1;
      next.roundStarter = 1 - next.roundStarter;
      next.current = next.pickMode === "choose" && next.mode === "solo" ? 0 : next.roundStarter;
      next.turnNumber = 1;
      next.phase = next.pickMode === "choose" ? "pick" : "ask";
      next.sides = freshSides(count, next.pickMode, random);
      next.pendingFlip = null;
      next.lastQuestion = null;
      next.lastGuess = null;
      next.roundWinner = -1;
      next.roundReason = null;
      next.log.push(`Round ${next.round} begins.`);
      events.push({ type: "newRound", round: next.round, starter: next.roundStarter });
      return { state: next, events };
    }

    throw new Error("Unknown Guess Which action: " + action.type);
  }

  function chooseAiAction(state, random = Math.random) {
    const data = getData();
    const aiSide = state.current;
    if (state.phase === "pick") {
      const taken = state.sides[1 - aiSide].secret;
      const faceId = taken >= 0
        ? pickDistinctRandom(data.count, taken, random)
        : Math.floor(random() * data.count);
      return { type: "pickSecret", faceId };
    }
    if (state.phase === "flip") {
      return { type: "endFlip" };
    }
    if (state.phase === "roundOver") {
      return { type: "nextRound" };
    }
    if (state.phase !== "ask") {
      throw new Error("No AI action available in phase: " + state.phase);
    }

    const side = state.sides[aiSide];
    const standing = standingFaces(state, aiSide);
    const consistent = consistentFaces(state, aiSide);
    const candidates = consistent.filter(id => !side.flipped[id]);
    const pool = candidates.length ? candidates : standing.length ? standing : [0];

    if (pool.length <= 1) {
      return { type: "guess", faceId: pool[0] };
    }

    const unasked = data.traits.filter(t => !side.asked.includes(t.id));
    const scored = unasked
      .map(t => {
        let yesCount = 0;
        for (const id of pool) {
          if (answerTrait(id, t.id)) yesCount++;
        }
        const noCount = pool.length - yesCount;
        const splits = yesCount > 0 && noCount > 0;
        const distance = Math.abs(yesCount - pool.length / 2);
        return { trait: t.id, yesCount, noCount, splits, distance };
      })
      .filter(entry => entry.splits);

    if (!scored.length) {
      const pick = pool[Math.floor(random() * pool.length)];
      return { type: "guess", faceId: pick };
    }

    if (state.difficulty === "easy") {
      if (pool.length === 2 && random() < 0.35) {
        return { type: "guess", faceId: pool[Math.floor(random() * pool.length)] };
      }
      const chosen = scored[Math.floor(random() * scored.length)];
      return { type: "ask", trait: chosen.trait };
    }

    scored.sort((a, b) => a.distance - b.distance);

    if (state.difficulty === "hard") {
      const bestDist = scored[0].distance;
      const best = scored.filter(entry => entry.distance === bestDist);
      const chosen = best[Math.floor(random() * best.length)];
      return { type: "ask", trait: chosen.trait };
    }

    // Normal: pick from top 3 splitting questions for smart, varied play.
    const top = scored.slice(0, Math.min(3, scored.length));
    const chosen = top[Math.floor(random() * top.length)];
    return { type: "ask", trait: chosen.trait };
  }

  function mysterySummary(state, sideIndex) {
    const data = getData();
    const side = state.sides[sideIndex];
    if (!side) return null;
    const standingCount = standingFaces(state, sideIndex).length;
    const ch = characterById(side.secret);
    if (!ch) {
      return {
        side: sideIndex,
        faceId: -1,
        name: "Not chosen yet",
        traits: [],
        standingCount,
      };
    }
    const trueTraits = data.traits
      .filter(t => Boolean(ch.traits[t.id]))
      .map(t => t.short);
    return {
      side: sideIndex,
      faceId: ch.id,
      name: ch.name,
      traits: trueTraits,
      standingCount,
    };
  }

  function valid(state, expectedTeams) {
    const data = getData();
    const count = data.count;
    if (!state || typeof state !== "object") return false;
    if (state.mode !== "solo" && state.mode !== "duel") return false;
    const expectedModeTeams = state.mode === "solo" ? 1 : 2;
    if (state.teams !== expectedModeTeams) return false;
    if (expectedTeams !== undefined && state.teams !== expectedTeams) return false;
    if (!["easy", "normal", "hard"].includes(state.difficulty)) return false;
    if (![1, 3, 5].includes(state.bestOf)) return false;
    if (state.targetWins !== Math.ceil(state.bestOf / 2)) return false;
    if (typeof state.autoFlip !== "boolean") return false;
    if (state.pickMode !== "deal" && state.pickMode !== "choose") return false;
    if (!Number.isInteger(state.round) || state.round < 1 || state.round > state.bestOf) return false;
    if (state.roundStarter !== 0 && state.roundStarter !== 1) return false;
    if (state.current !== 0 && state.current !== 1) return false;
    if (!Number.isInteger(state.turnNumber) || state.turnNumber < 1) return false;
    if (!["pick", "ask", "flip", "roundOver", "over"].includes(state.phase)) return false;
    if (
      !Array.isArray(state.scores) ||
      state.scores.length !== 2 ||
      !state.scores.every(n => Number.isInteger(n) && n >= 0 && n <= state.targetWins)
    ) {
      return false;
    }
    if (state.scores[0] + state.scores[1] > state.bestOf) return false;
    if (state.phase === "over") {
      if (state.winner !== 0 && state.winner !== 1) return false;
      if (state.scores[state.winner] < state.targetWins) return false;
    } else if (state.winner !== -1) {
      return false;
    }
    if (!Array.isArray(state.sides) || state.sides.length !== 2) return false;

    const validTraitSet = new Set(data.traits.map(t => t.id));
    for (let i = 0; i < 2; i++) {
      const side = state.sides[i];
      if (!side || typeof side !== "object") return false;
      if (state.phase === "pick") {
        if (!Number.isInteger(side.secret) || side.secret < -1 || side.secret >= count) return false;
      } else {
        if (!Number.isInteger(side.secret) || side.secret < 0 || side.secret >= count) return false;
      }
      if (
        !Array.isArray(side.flipped) ||
        side.flipped.length !== count ||
        !side.flipped.every(v => typeof v === "boolean")
      ) {
        return false;
      }
      if (!Array.isArray(side.asked) || new Set(side.asked).size !== side.asked.length) return false;
      if (!side.answers || typeof side.answers !== "object") return false;
      for (const traitId of side.asked) {
        if (!validTraitSet.has(traitId)) return false;
        if (typeof side.answers[traitId] !== "boolean") return false;
      }
    }

    // Verify all recorded answers truthfully match the opponent's secret mystery face.
    if (state.phase !== "pick") {
      for (let i = 0; i < 2; i++) {
        const oppSecret = state.sides[1 - i].secret;
        for (const traitId of state.sides[i].asked) {
          if (state.sides[i].answers[traitId] !== answerTrait(oppSecret, traitId)) return false;
        }
      }
    }

    if (state.phase === "flip") {
      const pf = state.pendingFlip;
      if (
        !pf ||
        pf.side !== state.current ||
        !validTraitSet.has(pf.trait) ||
        typeof pf.answer !== "boolean" ||
        !Array.isArray(pf.ruledOut)
      ) {
        return false;
      }
    } else if (state.pendingFlip !== null) {
      return false;
    }

    if (!Array.isArray(state.log) || !state.log.every(line => typeof line === "string" && !/[<>]/.test(line))) {
      return false;
    }
    return true;
  }

  // --- Legacy compatibility helpers preserved for existing unit tests ---
  function createDeduction(count = 16, random = Math.random) {
    if (!Number.isInteger(count) || count < 2) throw new RangeError("Invalid character count");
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
    if (!LEGACY_FEATURES.includes(feature)) throw new RangeError("Unknown feature");
    if (state.asked.includes(feature)) throw new RangeError("Feature already asked");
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
    if (!Number.isInteger(rounds) || rounds < 1 || rounds > 6) throw new RangeError("Invalid round count");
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
    if (duel.puzzles.every(p => p.done)) {
      duel.history.push(
        duel.puzzles.map(p => ({
          secret: p.secret,
          asked: p.asked.length,
          won: p.won,
          points: p.points,
        }))
      );
      duel.round++;
      if (duel.round >= duel.rounds) return { roundComplete: true, matchComplete: true };
      duel.puzzles = [createDuelPuzzle(duel.count, random), createDuelPuzzle(duel.count, random)];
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
    if (!Number.isInteger(character) || character < 0 || character >= duel.count) {
      throw new RangeError("Invalid character");
    }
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

  return {
    create,
    apply,
    answerTrait,
    standingFaces,
    consistentFaces,
    ruledOutByAnswer,
    chooseAiAction,
    mysterySummary,
    valid,
    traitById,
    characterById,
    // Legacy compatibility exports
    features: LEGACY_FEATURES,
    createDeduction,
    characterFeatures,
    askFeature,
    createDuel,
    askDuelFeature,
    guessDuelCharacter,
  };
})();

globalThis.GamesBoardOdd = GamesBoardOdd;
globalThis.GamesBoardGuessWhich = GamesBoardOdd;
