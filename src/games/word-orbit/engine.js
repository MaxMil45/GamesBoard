// Pure rules engine for Codewords (classic two-team 5x5 word-spy game + optional cooperative mode).
// Requires src/games/word-orbit/board-data.js to be loaded first.
const GamesBoardOrbit = (() => {
  const data = globalThis.CodewordsData;

  function parse(text) {
    if (typeof text !== "string") return [];
    return [
      ...new Map(
        text
          .trim()
          .split(/[\s,]+/u)
          .filter(w => /^[\p{L}][\p{L}'’-]{0,13}$/u.test(w))
          .map(w => [w.toLowerCase(), w])
      ).values(),
    ];
  }

  // A pasted pack. With commas or new lines between them, words may be whole names such as "Uncle Bob".
  function parsePack(text) {
    if (!/[,\n]/.test(text)) return parse(text);
    const clean = text.split(/[,\n]+/).map(w => w.replace(/\s+/g, " ").trim()).filter(w => /^[\p{L}\p{N}][^<>]{0,21}$/u.test(w));
    return [...new Map(clean.map(w => [w.toLowerCase(), w])).values()];
  }

  function defaultShuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  const source = parse(data ? data.wordsText : "");
  const SIZE = data ? data.size : 25;
  const ROWS = data ? data.rows : 5;
  const COLS = data ? data.cols : 5;
  const CLASSIC = data ? data.classicCounts : { starter: 9, other: 8, neutral: 7, loss: 1 };
  const COOP = data ? data.coopCounts : { team: 9, neutral: 15, loss: 1, maxTurns: 9 };

  function buildKeyRoles(teams, starter) {
    if (teams === 2) {
      const other = 1 - starter;
      return [
        ...Array(CLASSIC.starter).fill(starter),
        ...Array(CLASSIC.other).fill(other),
        ...Array(CLASSIC.neutral).fill("neutral"),
        ...Array(CLASSIC.loss).fill("loss"),
      ];
    }
    return [
      ...Array(COOP.team).fill(0),
      ...Array(COOP.neutral).fill("neutral"),
      ...Array(COOP.loss).fill("loss"),
    ];
  }

  function create(options = {}) {
    const teams = options.teams ?? 2;
    if (teams !== 1 && teams !== 2) throw new RangeError("Codewords supports 2 teams (or 1 for cooperative)");
    const starter = teams === 2 ? (options.starter === 1 ? 1 : 0) : 0;
    const pool = Array.isArray(options.pool) && options.pool.length >= SIZE ? options.pool : source;
    if (pool.length < SIZE) throw new RangeError("At least 25 unique words are required");
    const randomise = typeof options.randomise === "function" ? options.randomise : defaultShuffle;
    const previous = Array.isArray(options.previous) ? options.previous : [];
    const prevSet = new Set(previous.map(w => String(w).toLowerCase()));
    const fresh = pool.filter(w => !prevSet.has(w.toLowerCase()));
    const board = randomise(fresh.length >= SIZE ? fresh : pool).slice(0, SIZE);
    if (board.length !== SIZE || new Set(board.map(w => w.toLowerCase())).size !== SIZE) {
      throw new RangeError("Word pool must provide 25 unique words");
    }
    const key = randomise(buildKeyRoles(teams, starter));
    if (key.length !== SIZE) throw new RangeError("Secret key must have 25 roles");

    return {
      teams,
      theme: options.theme || "classic",
      starter,
      current: starter,
      turnNumber: 1,
      maxTurns: teams === 1 ? COOP.maxTurns : 0,
      board,
      key,
      revealed: Array(SIZE).fill(false),
      phase: "clue",
      clue: null,
      guessesUsed: 0,
      guessesMax: 0,
      winner: -1,
      lossReason: null,
      lastReveal: null,
      history: [],
      log: [],
    };
  }

  function teamName(index) {
    const team = data?.teams?.[index];
    return team ? team.label + " (" + team.name + ")" : "Team " + (index + 1);
  }

  function remaining(state) {
    const counts = { 0: 0, 1: 0, neutral: 0, loss: 0 };
    for (let i = 0; i < state.key.length; i++) {
      if (!state.revealed[i]) counts[state.key[i]]++;
    }
    return counts;
  }

  function teamRemaining(state, team) {
    let count = 0;
    for (let i = 0; i < state.key.length; i++) {
      if (!state.revealed[i] && state.key[i] === team) count++;
    }
    return count;
  }

  function teamTotal(state, team) {
    let count = 0;
    for (let i = 0; i < state.key.length; i++) {
      if (state.key[i] === team) count++;
    }
    return count;
  }

  function guessesLeft(state) {
    if (state.phase !== "guess") return 0;
    return Math.max(0, state.guessesMax - state.guessesUsed);
  }

  // A clue of 0 ("none of ours is about this") or ∞ sets no limit on guesses. ∞ is stored as 10.
  const UNLIMITED = 10;
  const noLimit = number => number === 0 || number === UNLIMITED;
  const guessLimit = number => noLimit(number) ? SIZE : number + 1;
  const numberText = number => number === UNLIMITED ? "∞" : String(number);

  function normalizeWord(word) {
    return String(word ?? "").trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  }

  function boardTokens(entry) {
    const clean = normalizeWord(entry);
    const out = new Set();
    if (!clean) return out;
    out.add(clean);
    const noApos = clean.replace(/['’]/g, "");
    if (noApos) out.add(noApos);
    const compact = clean.replace(/['’-]/g, "");
    if (compact) out.add(compact);
    for (const chunk of clean.split(/[^\p{L}\p{N}'’]+/u)) {
      if (!chunk) continue;
      out.add(chunk);
      const stripped = chunk.replace(/['’]/g, "");
      if (stripped) out.add(stripped);
      for (const part of chunk.split(/['’]+/u)) {
        if (part.length >= 2 || chunk.length === 1) out.add(part);
      }
    }
    return out;
  }

  function clueTokens(word) {
    const clean = normalizeWord(word);
    const out = new Set([clean]);
    const stripped = clean.replace(/['’]/g, "");
    if (stripped) out.add(stripped);
    const compact = clean.replace(/['’-]/g, "");
    if (compact) out.add(compact);
    for (const part of clean.split(/-/u)) {
      if (part.length >= 2) out.add(part);
    }
    return out;
  }

  function matchesToken(a, b) {
    if (a === b) return true;
    const [short, long] = a.length < b.length ? [a, b] : [b, a];
    if (short.length < 2) return false;
    return long === short + "s" || long === short + "es";
  }

  function validateClue(state, rawWord, rawNumber) {
    if (!state || state.phase !== "clue") {
      return { ok: false, error: "A clue can only be given at the start of a turn." };
    }
    const word = String(rawWord ?? "").trim();
    if (!word) return { ok: false, error: "Enter a one-word clue." };
    if (/\s/.test(word)) return { ok: false, error: "Clue must be a single word with no spaces." };
    if (/[<>]/.test(word) || !/^[\p{L}][\p{L}'’-]{0,19}$/u.test(word)) {
      return { ok: false, error: "Use letters only for a single-word clue (max 20 characters)." };
    }
    const cTokens = clueTokens(word);
    for (let i = 0; i < state.board.length; i++) {
      if (state.revealed[i]) continue;
      // No part, diacritic variant, or trivial singular/plural of a visible board word may be the clue.
      const bTokens = boardTokens(state.board[i]);
      for (const ct of cTokens) {
        for (const bt of bTokens) {
          if (matchesToken(ct, bt)) {
            return { ok: false, error: `"${word}" is still visible on the board. Choose a different clue.` };
          }
        }
      }
    }
    const num = Number(rawNumber);
    if (!Number.isInteger(num) || num < 0 || num > UNLIMITED) {
      return { ok: false, error: "Choose a clue number from 0 to 9, or ∞." };
    }
    return { ok: true, word, number: num };
  }

  function clone(state) {
    return {
      ...state,
      board: [...state.board],
      key: [...state.key],
      revealed: [...state.revealed],
      clue: state.clue ? { ...state.clue } : null,
      lastReveal: state.lastReveal ? { ...state.lastReveal } : null,
      history: state.history.map(h => ({
        ...h,
        clue: h.clue ? { ...h.clue } : null,
        guesses: h.guesses.map(g => ({ ...g })),
      })),
      log: [...state.log],
    };
  }

  function advanceTurn(next) {
    next.clue = null;
    next.guessesUsed = 0;
    next.guessesMax = 0;
    if (next.teams === 2) {
      next.current = 1 - next.current;
      next.turnNumber += 1;
      next.phase = "clue";
    } else {
      if (next.maxTurns > 0 && next.turnNumber >= next.maxTurns) {
        next.phase = "over";
        next.winner = -2;
        next.lossReason = "outOfTurns";
        next.log.push("Out of turns — agents remain undercover.");
      } else {
        next.turnNumber += 1;
        next.phase = "clue";
      }
    }
  }

  function apply(state, action) {
    if (!action || typeof action !== "object") throw new Error("Action required");
    if (state.phase === "over") throw new Error("Match is already over");
    const next = clone(state);
    const events = [];

    if (action.type === "giveClue") {
      const check = validateClue(next, action.word, action.number);
      if (!check.ok) throw new Error(check.error);
      next.clue = { word: check.word, number: check.number, team: next.current };
      next.phase = "guess";
      next.guessesUsed = 0;
      next.guessesMax = guessLimit(check.number);
      next.history.push({
        turn: next.turnNumber,
        team: next.current,
        clue: { word: check.word, number: check.number },
        guesses: [],
      });
      next.log.push(`${teamName(next.current)} clue: ${check.word.toUpperCase()} (${numberText(check.number)})`);
      events.push({ type: "clue", word: check.word, number: check.number, team: next.current });
      return { state: next, events };
    }

    if (action.type === "guess") {
      if (next.phase !== "guess") throw new Error("Give a clue before guessing");
      let index = action.index;
      if (index === undefined && typeof action.word === "string") {
        index = next.board.findIndex(w => normalizeWord(w) === normalizeWord(action.word));
      }
      if (!Number.isInteger(index) || index < 0 || index >= next.board.length) {
        throw new Error("Invalid card index");
      }
      if (next.revealed[index]) throw new Error("Card is already revealed");

      const actingTeam = next.current;
      const word = next.board[index];
      const role = next.key[index];
      next.revealed[index] = true;
      next.guessesUsed += 1;

      let outcome;
      if (role === "loss") {
        outcome = "loss";
        next.phase = "over";
        next.winner = next.teams === 2 ? 1 - actingTeam : -2;
        next.lossReason = "lossCard";
        next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} — BLACKOUT! Instant loss.`);
      } else if (role === actingTeam) {
        outcome = "own";
        if (teamRemaining(next, actingTeam) === 0) {
          next.phase = "over";
          next.winner = actingTeam;
          next.lossReason = "allFound";
          next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} — all agents found!`);
        } else if (next.guessesUsed >= next.guessesMax) {
          next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} (agent) — guess limit reached.`);
          advanceTurn(next);
        } else {
          next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} (agent).`);
        }
      } else if (next.teams === 2 && role === 1 - actingTeam) {
        outcome = "opponent";
        const rival = 1 - actingTeam;
        if (teamRemaining(next, rival) === 0) {
          next.phase = "over";
          next.winner = rival;
          next.lossReason = "opponentFound";
          next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} — ${teamName(rival)}'s final agent!`);
        } else {
          next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} — rival agent! Turn ends.`);
          advanceTurn(next);
        }
      } else {
        outcome = "neutral";
        next.log.push(`${teamName(actingTeam)} revealed ${word.toUpperCase()} — neutral bystander. Turn ends.`);
        advanceTurn(next);
      }

      const revealInfo = { index, word, role, team: actingTeam, outcome };
      next.lastReveal = revealInfo;
      const latestTurn = next.history[next.history.length - 1];
      if (latestTurn) latestTurn.guesses.push({ index, word, role, outcome });
      events.push({ type: "reveal", ...revealInfo });
      return { state: next, events };
    }

    if (action.type === "endGuessing") {
      if (next.phase !== "guess") throw new Error("Can only end guessing during the guess phase");
      if (!next.guessesUsed) throw new Error("Make at least one guess first");
      const actingTeam = next.current;
      next.log.push(`${teamName(actingTeam)} ended guessing early.`);
      advanceTurn(next);
      events.push({ type: "pass", team: actingTeam });
      return { state: next, events };
    }

    throw new Error("Unknown Codewords action: " + action.type);
  }

  function clueSummary(state, forTeam = state.current) {
    const targetsLeft = [];
    const rivalWords = [];
    const dangerWords = [];
    const neutralWords = [];
    const key = [];
    for (let i = 0; i < state.board.length; i++) {
      const word = state.board[i];
      const role = state.key[i];
      const revealed = Boolean(state.revealed[i]);
      key.push({ index: i, word, role, revealed });
      if (revealed) continue;
      if (role === forTeam) targetsLeft.push(word);
      else if (role === "loss") dangerWords.push(word);
      else if (role === "neutral") neutralWords.push(word);
      else rivalWords.push(word);
    }
    return { targetsLeft, rivalWords, dangerWords, neutralWords, key };
  }

  function valid(state, expectedTeams) {
    if (!state || typeof state !== "object") return false;
    const teams = state.teams;
    if (teams !== 1 && teams !== 2) return false;
    if (expectedTeams !== undefined && teams !== expectedTeams) return false;
    if (state.theme !== undefined && !/^[a-z]{1,20}$/.test(state.theme)) return false;
    if (teams === 1 && state.starter !== 0) return false;
    if (teams === 2 && state.starter !== 0 && state.starter !== 1) return false;
    if (!Number.isInteger(state.current) || state.current < 0 || state.current >= teams) return false;
    if (!Number.isInteger(state.turnNumber) || state.turnNumber < 1) return false;
    if (!Array.isArray(state.board) || state.board.length !== SIZE) return false;
    if (!state.board.every(w => typeof w === "string" && w.length > 0 && w.length <= 22 && !/[<>]/.test(w))) return false;
    if (new Set(state.board.map(w => w.toLowerCase())).size !== SIZE) return false;
    if (!Array.isArray(state.key) || state.key.length !== SIZE) return false;
    if (!Array.isArray(state.revealed) || state.revealed.length !== SIZE || !state.revealed.every(r => typeof r === "boolean")) {
      return false;
    }

    const counts = { 0: 0, 1: 0, neutral: 0, loss: 0 };
    for (const role of state.key) {
      if (role !== 0 && role !== 1 && role !== "neutral" && role !== "loss") return false;
      counts[role]++;
    }
    if (teams === 2) {
      if (
        counts[state.starter] !== CLASSIC.starter ||
        counts[1 - state.starter] !== CLASSIC.other ||
        counts.neutral !== CLASSIC.neutral ||
        counts.loss !== CLASSIC.loss
      ) {
        return false;
      }
    } else {
      if (counts[0] !== COOP.team || counts[1] !== 0 || counts.neutral !== COOP.neutral || counts.loss !== COOP.loss) {
        return false;
      }
    }

    if (!["clue", "guess", "over"].includes(state.phase)) return false;
    if (state.phase === "clue") {
      if (state.clue !== null || state.guessesUsed !== 0 || state.guessesMax !== 0) return false;
    } else if (state.phase === "guess") {
      if (
        !state.clue ||
        typeof state.clue.word !== "string" ||
        !state.clue.word.length ||
        !Number.isInteger(state.clue.number) ||
        state.clue.number < 0 ||
        state.clue.number > UNLIMITED ||
        state.guessesMax !== guessLimit(state.clue.number) ||
        !Number.isInteger(state.guessesUsed) ||
        state.guessesUsed < 0 ||
        state.guessesUsed >= state.guessesMax
      ) {
        return false;
      }
    }
    return true;
  }

  return {
    rows: ROWS,
    cols: COLS,
    size: SIZE,
    counts: CLASSIC,
    coopCounts: COOP,
    teams: data ? data.teams : [],
    roles: data ? data.roles : {},
    source,
    parse,
    parsePack,
    create,
    remaining,
    teamRemaining,
    teamTotal,
    guessesLeft,
    UNLIMITED,
    noLimit,
    numberText,
    validateClue,
    apply,
    clueSummary,
    valid,
  };
})();

globalThis.GamesBoardOrbit = GamesBoardOrbit;
globalThis.GamesBoardCodewords = GamesBoardOrbit;
