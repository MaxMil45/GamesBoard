const GamesBoardQuiz = (() => {
  const original = `Geography|Which city sits on the River Liffey?|Dublin|York|Glasgow|Cardiff
Nature|Which animal has three hearts?|Octopus|Tiger|Eagle|Whale
Science|Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth
Music|How many keys are on a standard modern piano?|88|72|96|80
Sport|Which sport uses a shuttlecock?|Badminton|Squash|Lacrosse|Tennis
Words|What is a group of lions called?|Pride|Flock|Pack|School
History|Which ancient people built the Colosseum?|Romans|Greeks|Vikings|Egyptians
Science|What is the chemical symbol for gold?|Au|Ag|Fe|Go
Food|Which nut is used in traditional marzipan?|Almond|Walnut|Hazelnut|Cashew
Space|Which planet has the Great Red Spot?|Jupiter|Saturn|Mars|Neptune
Geography|Which country is home to Kyoto?|Japan|Vietnam|China|Thailand
Art|Who painted The Starry Night?|Van Gogh|Monet|Picasso|Turner
Nature|Which of these mammals lays eggs?|Platypus|Dolphin|Bat|Koala
Sport|How many points is a try in rugby union worth?|5|3|4|6
Numbers|How many faces does a cube have?|6|8|12|4
Books|Who wrote Pride and Prejudice?|Jane Austen|Emily Brontë|Mary Shelley|George Eliot
Music|Which instrument has pedals and strings?|Harp|Flute|Tuba|Clarinet
Science|Which gas makes up most of Earth’s atmosphere?|Nitrogen|Oxygen|Hydrogen|Carbon dioxide
Geography|What is the capital of Canada?|Ottawa|Toronto|Montreal|Vancouver
Food|Which spice comes from a crocus flower?|Saffron|Clove|Ginger|Cumin
Words|What is the opposite of nocturnal?|Diurnal|Lunar|Seasonal|Solar
Sport|How many rings are on the Olympic flag?|5|4|6|7
Space|Which was the first human to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
Numbers|How many sides does a dodecagon have?|12|10|14|20
Geography|Which ocean lies between Africa and Australia?|Indian|Pacific|Atlantic|Arctic
Nature|Which tree produces acorns?|Oak|Birch|Elm|Ash
Art|What colour comes from mixing blue and yellow paint?|Green|Purple|Orange|Red
History|In which year did the Berlin Wall fall?|1989|1985|1991|1993
Food|What is the main ingredient in hummus?|Chickpeas|Lentils|Potatoes|Peas
Science|What does a barometer measure?|Air pressure|Wind speed|Temperature|Rainfall`;
  const notes = `The Liffey flows through central Dublin into Dublin Bay.
Two hearts pump blood through the gills. The third serves the body.
Mercury travels around the Sun in just 88 Earth days.
There are 52 white keys and 36 black keys.
Feathers or a synthetic skirt give the shuttlecock its distinctive flight.
A pride usually includes related lionesses and their cubs.
The Romans also called it the Flavian Amphitheatre.
Au comes from the Latin name aurum.
Ground almonds and sugar form the base of marzipan.
The Great Red Spot is a giant storm in Jupiter’s atmosphere.
Kyoto was once Japan’s imperial capital.
Vincent van Gogh painted the swirling night sky during his stay in Saint-Rémy.
The platypus belongs to a group of egg-laying mammals called monotremes.
A successful conversion adds two points to the try.
The six square faces form three opposite pairs.
Jane Austen published the novel in 1813.
A concert harp uses pedals to change the pitch of its strings.
Nitrogen accounts for roughly 78% of dry air.
Ottawa sits in Ontario across the river from Quebec.
Saffron threads come from the flower’s red stigmas.
Diurnal animals are active during the day.
The five interlocking rings represent the union of five continents.
Armstrong stepped onto the lunar surface during Apollo 11.
A dodecagon has twelve sides and twelve corners.
The Indian Ocean stretches from East Africa to Western Australia.
An acorn is the nut of an oak.
Blue and yellow pigments typically combine to make green.
Border crossings opened on 9 November 1989.
Chickpeas are blended with tahini, lemon and garlic.
A falling barometer can signal approaching stormy weather.`.split('\n');
  const additional = `Film|What does a cinematographer primarily direct?|Photography|Costumes|Casting|Make-up|The cinematographer plans lighting and camera work.
Film|Which film technique uses many still photographs of moving models?|Stop motion|Slow motion|Dubbing|Split screen|The animator adjusts the model between exposures.
Film|Which city hosts the festival that awards the Palme d’Or?|Cannes|Venice|Berlin|Toronto|The French name means Golden Palm.
Film|Which composer wrote the score for Jaws?|John Williams|Hans Zimmer|Danny Elfman|Howard Shore|The shark’s theme famously uses two alternating notes.
Television|What does the first B in BBC stand for?|British|Broadcasting|Broadband|Bureau|BBC stands for British Broadcasting Corporation.
Television|Which UK programme awards a badge to young viewers?|Blue Peter|Newsround|Countryfile|The One Show|The badge features a sailing ship.
Television|What does HD stand for in television formats?|High definition|Home display|Horizontal division|Hybrid digital|HD offers more picture detail than standard definition.
Technology|How many bits are in a modern byte?|8|2|4|16|Eight binary digits can represent 256 different values.
Technology|What does the S in USB mean?|Serial|System|Storage|Signal|USB stands for Universal Serial Bus.
Technology|Which number system uses only zero and one?|Binary|Decimal|Hexadecimal|Octal|In base two, each place is worth twice the place to its right.
Technology|Which device converts a paper photo to a digital image?|Scanner|Printer|Monitor|Speaker|A scanner measures reflected light across the page.
Books|Who wrote Treasure Island?|Robert Louis Stevenson|Charles Dickens|Arthur Conan Doyle|H. G. Wells|Jim Hawkins narrates much of the adventure.
Books|Who wrote the novel Frankenstein?|Mary Shelley|Bram Stoker|Jane Austen|George Eliot|The book first appeared anonymously in 1818.
Books|Which poet wrote The Raven?|Edgar Allan Poe|Robert Frost|John Keats|William Blake|The poem follows a visitor tapping at a chamber door.
History|The ancient city of Pompeii lies near which volcano?|Vesuvius|Etna|Stromboli|Olympus|The eruption in AD 79 buried Pompeii in volcanic debris.
History|Which civilisation built Machu Picchu?|Inca|Maya|Aztec|Roman|The site lies high in the Andes of Peru.
History|In which country did the Renaissance begin?|Italy|Spain|Sweden|Portugal|Florence was an early centre of Renaissance art.
Music|How many strings does a standard violin have?|4|5|6|8|The strings are usually tuned to G, D, A and E.
Music|Which composer wrote The Four Seasons?|Vivaldi|Bach|Mozart|Chopin|The work consists of four violin concertos.
Music|Which marking asks a musician to get gradually louder?|Crescendo|Piano|Adagio|Staccato|A crescendo can be shown with a widening wedge.
Art|Which artist painted the ceiling of the Sistine Chapel?|Michelangelo|Raphael|Titian|Botticelli|The ceiling includes The Creation of Adam.
Art|What is the art of folding paper called?|Origami|Ikebana|Kintsugi|Bonsai|The Japanese name combines terms for folding and paper.
Sport|How many players from each side start a basketball game on court?|5|6|7|9|Substitutions let other squad members join the five.
Sport|Which event finishes a standard men’s outdoor decathlon?|1500 metres|100 metres|High jump|Discus|The 1500 metres closes the second day.
Nature|Which creature starts life as a tadpole?|Frog|Butterfly|Salmon|Bee|During metamorphosis a frog grows legs and loses its tail.
Nature|What kind of animal is a seahorse?|Fish|Reptile|Mammal|Mollusc|Seahorses breathe through gills and swim with fins.
Geography|Which country surrounds Lesotho?|South Africa|Kenya|Namibia|Botswana|Lesotho is completely enclosed by its neighbour.
Geography|What is the largest island in the Mediterranean?|Sicily|Crete|Cyprus|Malta|Sicily sits just beyond the toe of Italy.
Food|Which grain is traditionally used for risotto?|Rice|Oats|Rye|Millet|Starchy varieties such as Arborio give risotto its texture.
Food|Which bean is used to make tofu?|Soya|Kidney|Black|Broad|Tofu is made by setting soya milk into curds.
Science|Which organ produces insulin?|Pancreas|Liver|Heart|Lung|Beta cells in the pancreas release insulin.
Science|What is the SI unit of electric current?|Ampere|Watt|Volt|Ohm|An ampere is one coulomb of charge per second.
General|How many pieces does each side start with in chess?|16|12|8|20|Eight pawns stand in front of eight other pieces.
General|Which month gains an extra day in a leap year?|February|March|April|January|Leap years have a 29 February.
General|How many dots are on all faces of a standard six-sided die?|21|18|24|36|The three opposite pairs each total seven.
General|Which compass point is opposite south-east?|North-west|South-west|North-east|East|A half turn reverses both components.`.split('\n');
  const base = original.split('\n');
  const hints = new Map(base.map((line, i) => [line, notes[i]]));
  for (const row of additional) {
    const fields = row.split('|');
    const explanation = fields.pop();
    hints.set(fields.join('|'), explanation);
  }

  function validate(rows, existing = []) {
    const key = text => text.toLowerCase().replace(/[\s?!.,]+/g, '');
    const seen = new Set(existing.map(row => key(row.split('|')[1])));
    const result = [];
    for (const row of rows) {
      if (typeof row !== 'string') continue;
      const fields = row.split('|').map(x => x.trim());
      if (fields.length !== 6 || fields.some((x, i) =>
          !key(x) || x.length > [28, 120, 42, 42, 42, 42][i] || /[<>\r\n]/.test(x))) continue;
      if (new Set(fields.slice(2).map(key)).size !== 4 || seen.has(key(fields[1]))) continue;
      seen.add(key(fields[1]));
      result.push(fields.join('|'));
      if (result.length === 500) break;
    }
    return result;
  }
  const bank = validate([...hints.keys()]);
  // Editorial tiers, independent of question order. Imported packs are mixed.
  const warmUp = new Set(['Badminton', 'Pride', 'Romans', 'Japan', '6', 'Neil Armstrong',
    'Oak', 'Green', 'British', 'High definition', 'Scanner', 'Frog', 'Rice', 'February', 'North-west']);
  const challenge = new Set(['Octopus', '88', 'Saffron', 'Diurnal', 'Air pressure', 'Cannes',
    'John Williams', 'Serial', 'Robert Louis Stevenson', 'Edgar Allan Poe', 'Crescendo',
    '1500 metres', 'South Africa', 'Sicily', 'Ampere']);
  function level(line) {
    if (!hints.has(line)) return 1;
    const answer = line.split('|')[2];
    return warmUp.has(answer) ? 0 : challenge.has(answer) ? 2 : 1;
  }
  function deck(pack, history, count, randomise) {
    const recency = new Map(history.map((q, i) => [q, i]));
    const fresh = randomise(pack.filter(q => !recency.has(q)));
    const repeats = pack.filter(q => recency.has(q)).sort((a, b) => recency.get(b) - recency.get(a));
    return fresh.concat(repeats).slice(0, count).reverse();
  }
  function award(correct, risk) {
    return risk ? (correct ? 3 : -1) : Number(correct);
  }
  function rounds(pack, history, teams, randomise) {
    const sorted = deck(pack, history, teams * 5, randomise).sort((a, b) => level(b) - level(a));
    // Shuffle each round independently so its first team never gets a fixed difficulty advantage.
    const out = [];
    for (let i = 0; i < sorted.length; i += teams) out.push(...randomise(sorted.slice(i, i + teams)));
    return out;
  }
  function recordAnswer(stats, team, line, correct, risk = false, timedOut = false) {
    const category = typeof line === 'string' && line.includes('|') ? line.split('|')[0] : 'General';
    const entry = {
      team,
      category,
      level: level(line),
      correct: Boolean(correct),
      risk: Boolean(risk),
      timedOut: Boolean(timedOut),
    };
    if (Array.isArray(stats)) stats.push(entry);
    return entry;
  }
  function summarizeStats(stats = [], teamCount = 1) {
    const entries = Array.isArray(stats) ? stats : [];
    const byTeam = Array.from({ length: Math.max(1, teamCount) }, () => ({
      asked: 0, correct: 0, riskWon: 0, riskLost: 0, timedOut: 0, byCat: new Map(),
    }));
    const byCategory = new Map();
    for (const e of entries) {
      const t = byTeam[e.team];
      if (t) {
        t.asked++;
        if (e.correct) t.correct++;
        if (e.risk) {
          if (e.correct) t.riskWon++;
          else t.riskLost++;
        }
        if (e.timedOut) t.timedOut++;
        const tc = t.byCat.get(e.category) || { asked: 0, correct: 0 };
        tc.asked++;
        if (e.correct) tc.correct++;
        t.byCat.set(e.category, tc);
      }
      const c = byCategory.get(e.category) || { name: e.category, asked: 0, correct: 0 };
      c.asked++;
      if (e.correct) c.correct++;
      byCategory.set(e.category, c);
    }
    const teams = byTeam.map(t => {
      let bestCategory = null;
      for (const [name, c] of t.byCat) {
        const pct = Math.round((c.correct * 100) / c.asked);
        if (!bestCategory || pct > bestCategory.accuracy ||
            (pct === bestCategory.accuracy && c.correct > bestCategory.correct)) {
          bestCategory = { name, asked: c.asked, correct: c.correct, accuracy: pct };
        }
      }
      return {
        asked: t.asked,
        correct: t.correct,
        accuracy: t.asked ? Math.round((t.correct * 100) / t.asked) : 0,
        riskWon: t.riskWon,
        riskLost: t.riskLost,
        timedOut: t.timedOut,
        bestCategory,
      };
    });
    const categories = [...byCategory.values()]
      .map(c => ({ ...c, accuracy: c.asked ? Math.round((c.correct * 100) / c.asked) : 0 }))
      .sort((a, b) => b.accuracy - a.accuracy || b.asked - a.asked || a.name.localeCompare(b.name));
    const total = entries.length;
    const correct = entries.filter(e => e.correct).length;
    const strongest = categories[0] || null;
    const toughest = categories.length > 1 ? categories[categories.length - 1] : null;
    return {
      total,
      correct,
      accuracy: total ? Math.round((correct * 100) / total) : 0,
      teams,
      categories,
      strongest,
      toughest: toughest && strongest && toughest.name !== strongest.name ? toughest : null,
    };
  }
  return { bank, hints, validate, deck, level, rounds, award, recordAnswer, summarizeStats };
})();
globalThis.GamesBoardQuiz = GamesBoardQuiz;

// Pure wheel-trivia rules for Trivial Chase.
// apply() copies its input and takes explicit die/category/option order, so actions replay deterministically.
globalThis.GamesBoardTrivial = (() => {
  function data() {
    if (!globalThis.TrivialChaseData) throw new Error("TrivialChaseData must be loaded first");
    return globalThis.TrivialChaseData;
  }
  function check(ok) {
    if (!ok) throw new RangeError("Illegal Trivial Chase action");
  }
  const questionLine = line => typeof line === "string" && line.split("|").length === 6;

  function buildDecks(extraPack = [], history = [], randomise = list => [...list]) {
    const { categories, mapCategory } = data();
    const extra = GamesBoardQuiz.validate(Array.isArray(extraPack) ? extraPack : [], GamesBoardQuiz.bank);
    const pool = [...GamesBoardQuiz.bank, ...extra];
    const recency = new Map((Array.isArray(history) ? history : []).map((q, i) => [q, i]));
    const buckets = Array.from({ length: categories.length }, () => []);
    for (const line of pool) {
      const cat = mapCategory(line.split("|")[0]);
      buckets[cat].push(line);
    }
    return buckets.map(bucket => {
      const fresh = randomise(bucket.filter(q => !recency.has(q)));
      const repeats = bucket.filter(q => recency.has(q)).sort((a, b) => recency.get(b) - recency.get(a));
      return fresh.concat(repeats).reverse();
    });
  }

  function reachable(start, steps) {
    const { board } = data();
    check(Number.isInteger(start) && start >= 0 && start < board.length);
    check(Number.isInteger(steps) && steps >= 1 && steps <= 6);
    const found = new Map();
    const visited = new Set([start]);
    const path = [];
    function dfs(node, left) {
      if (left === 0) {
        if (!found.has(node)) found.set(node, [...path]);
        return;
      }
      for (const next of board[node].neighbors) {
        if (visited.has(next)) continue;
        visited.add(next);
        path.push(next);
        dfs(next, left - 1);
        path.pop();
        visited.delete(next);
      }
    }
    dfs(start, steps);
    return [...found.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([to, hops]) => ({ to, path: hops }));
  }

  function actor(g) {
    return g.phase === "finalCategory" ? g.chooser : g.current;
  }

  function create(count, options = {}) {
    const { categories } = data();
    check(Number.isInteger(count) && count >= 1 && count <= 6);
    const decks = options.decks
      ? options.decks.map(list => [...list])
      : buildDecks(options.extraPack, options.history);
    check(Array.isArray(decks) && decks.length === categories.length && decks.every(d => d.length > 0));
    const players = Array.from({ length: count }, () => ({
      pos: 0,
      tokens: [],
      asked: 0,
      correct: 0,
    }));
    return {
      players,
      current: 0,
      chooser: 0,
      round: 1,
      phase: "roll",
      die: 1,
      timed: Boolean(options.timed),
      decks,
      used: [],
      question: null,
      result: null,
      winner: -1,
      stats: [],
      log: [],
    };
  }

  function log(g, message) {
    g.log = [...g.log.slice(-4), message];
  }

  function drawQuestion(g, category, meta, optionsOrder, events) {
    const { categories, mapCategory } = data();
    check(Number.isInteger(category) && category >= 0 && category < categories.length);
    if (!g.decks[category].length) {
      const recycled = [];
      const remainingUsed = [];
      for (const line of g.used) {
        if (mapCategory(line.split("|")[0]) === category) recycled.push(line);
        else remainingUsed.push(line);
      }
      g.used = remainingUsed;
      if (recycled.length) {
        g.decks[category] = recycled.reverse();
      } else {
        g.decks[category] = GamesBoardQuiz.bank.filter(line => mapCategory(line.split("|")[0]) === category).reverse();
      }
    }
    const line = g.decks[category].pop();
    check(questionLine(line));
    g.used.push(line);
    const parts = line.split("|");
    const rawOptions = parts.slice(2, 6);
    let options = rawOptions;
    if (optionsOrder) {
      check(Array.isArray(optionsOrder) && optionsOrder.length === 4 &&
        new Set(optionsOrder).size === 4 &&
        optionsOrder.every(n => Number.isInteger(n) && n >= 0 && n < 4));
      options = optionsOrder.map(i => rawOptions[i]);
    }
    g.question = {
      category,
      line,
      options,
      hq: Boolean(meta.hq),
      final: Boolean(meta.final),
    };
    g.phase = "question";
    events.push({ deck: category, line });
  }

  function apply(state, action) {
    const { board, categories } = data();
    const g = structuredClone(state);
    const events = [];
    check(g.phase !== "over");
    check(action && typeof action === "object");
    const p = g.players[g.current];
    const teamTag = "T" + (g.current + 1);

    if (g.phase === "roll") {
      check(action.type === "roll");
      check(Number.isInteger(action.die) && action.die >= 1 && action.die <= 6);
      g.die = action.die;
      g.phase = "choose";
      events.push({ die: g.die });
      log(g, teamTag + " rolled a " + g.die);
    } else if (g.phase === "choose") {
      check(action.type === "move");
      const targets = reachable(p.pos, g.die);
      const chosen = targets.find(t => t.to === action.to);
      check(!!chosen);
      p.pos = chosen.to;
      for (const hop of chosen.path) events.push({ hop });
      const space = board[p.pos];
      if (space.kind === "rollAgain") {
        g.phase = "roll";
        log(g, teamTag + " landed on Roll Again — roll once more!");
      } else if (space.kind === "hub") {
        if (p.tokens.length === categories.length) {
          if (g.players.length === 1) {
            const cat = action.category === undefined ? 0 : action.category;
            check(Number.isInteger(cat) && cat >= 0 && cat < categories.length);
            log(g, teamTag + " reached the Hub for the Final Question (" + categories[cat].name + ")!");
            drawQuestion(g, cat, { hq: false, final: true }, action.optionsOrder, events);
          } else {
            g.chooser = (g.current + 1) % g.players.length;
            g.phase = "finalCategory";
            log(g, teamTag + " reached the Hub! T" + (g.chooser + 1) + " chooses the final category.");
          }
        } else {
          g.phase = "hubCategory";
          log(g, teamTag + " reached the Central Hub — pick any category.");
        }
      } else {
        drawQuestion(g, space.category, { hq: space.kind === "hq", final: false }, action.optionsOrder, events);
      }
    } else if (g.phase === "hubCategory" || g.phase === "finalCategory") {
      check(action.type === "pickCategory");
      const cat = action.category;
      check(Number.isInteger(cat) && cat >= 0 && cat < categories.length);
      const final = g.phase === "finalCategory";
      log(g, (final ? "Final category · " : teamTag + " picked ") + categories[cat].name);
      drawQuestion(g, cat, { hq: false, final }, action.optionsOrder, events);
    } else if (g.phase === "question") {
      check(action.type === "answer");
      const q = g.question;
      check(action.choice === null || q.options.includes(action.choice));
      const [, prompt, right] = q.line.split("|");
      const hit = action.choice === right;
      const timedOut = action.choice === null;
      p.asked++;
      if (hit) p.correct++;
      GamesBoardQuiz.recordAnswer(g.stats, g.current, q.line, hit, q.final, timedOut);
      const result = {
        choice: action.choice,
        right,
        hit,
        timedOut,
        hint: GamesBoardQuiz.hints.get(q.line) || prompt,
        category: q.category,
        hq: q.hq,
        final: q.final,
        earnedToken: false,
        won: false,
      };
      if (hit && q.final) {
        result.won = true;
        g.result = result;
        g.winner = g.current;
        g.phase = "over";
        log(g, teamTag + " answered the Final Question and won!");
      } else if (hit) {
        if (q.hq && !p.tokens.includes(q.category)) {
          p.tokens = [...p.tokens, q.category].sort((a, b) => a - b);
          result.earnedToken = true;
          events.push({ token: q.category, team: g.current });
          log(g, teamTag + " earned the " + categories[q.category].name + " gem!");
        } else {
          log(g, teamTag + " answered correctly — roll again!");
        }
        g.result = result;
        g.phase = "reveal";
      } else {
        g.result = result;
        g.phase = "reveal";
        if (q.final) {
          log(g, teamTag + " missed the Final Question — must leave the Hub and try again.");
        } else {
          log(g, teamTag + (timedOut ? " ran out of time — turn passes." : " missed — turn passes."));
        }
      }
    } else if (g.phase === "reveal") {
      check(action.type === "continue");
      const keepTurn = Boolean(g.result?.hit);
      g.question = null;
      g.result = null;
      if (!keepTurn) {
        g.current = (g.current + 1) % g.players.length;
        if (g.current === 0) g.round++;
      }
      g.phase = "roll";
    } else {
      check(false);
    }
    return { state: g, events };
  }

  function valid(g, count) {
    if (!globalThis.TrivialChaseData || !g || typeof g !== "object") return false;
    const { board, categories } = data();
    const integer = (n, max = 1e8) => Number.isInteger(n) && n >= 0 && n < max;
    const list = (xs, n, fn) => Array.isArray(xs) && xs.length === n && xs.every(fn);
    if (!integer(count, 7) || count < 1) return false;
    if (!integer(g.current, count) || !integer(g.chooser, count) || !integer(g.round) || g.round < 1) return false;
    if (!integer(g.die, 7) || g.die < 1) return false;
    if (!["roll", "choose", "hubCategory", "finalCategory", "question", "reveal"].includes(g.phase)) return false;
    if (typeof g.timed !== "boolean" || g.winner !== -1) return false;
    if (!Array.isArray(g.log) || !g.log.every(x => typeof x === "string")) return false;
    if (!Array.isArray(g.used) || !g.used.every(questionLine)) return false;
    if (!Array.isArray(g.stats)) return false;
    if (!list(g.decks, categories.length, d => Array.isArray(d) && d.every(questionLine))) return false;
    const validPlayer = p =>
      p && integer(p.pos, board.length) &&
      Array.isArray(p.tokens) && p.tokens.length <= categories.length &&
      new Set(p.tokens).size === p.tokens.length &&
      p.tokens.every(t => integer(t, categories.length)) &&
      integer(p.asked) && integer(p.correct) && p.correct <= p.asked;
    if (!list(g.players, count, validPlayer)) return false;
    const cur = g.players[g.current];
    if (g.phase === "hubCategory") {
      if (cur.pos !== 0 || cur.tokens.length >= categories.length) return false;
    }
    if (g.phase === "finalCategory") {
      if (count < 2 || cur.pos !== 0 || cur.tokens.length !== categories.length || g.chooser === g.current) return false;
    }
    if (g.phase === "question" || g.phase === "reveal") {
      const q = g.question;
      if (!q || !integer(q.category, categories.length) || !questionLine(q.line) ||
          !list(q.options, 4, x => typeof x === "string" && x.length > 0) ||
          new Set(q.options).size !== 4 || !q.options.includes(q.line.split("|")[2]) ||
          typeof q.hq !== "boolean" || typeof q.final !== "boolean") return false;
      if (g.phase === "reveal") {
        const r = g.result;
        if (!r || typeof r.hit !== "boolean" || typeof r.right !== "string" ||
            typeof r.hint !== "string" || !integer(r.category, categories.length)) return false;
      } else if (g.result !== null) {
        return false;
      }
    } else if (g.question !== null || g.result !== null) {
      return false;
    }
    return true;
  }

  const api = { create, apply, valid, actor, reachable, buildDecks };
  Object.defineProperties(api, {
    board: { enumerable: true, get: () => data().board },
    categories: { enumerable: true, get: () => data().categories },
    teamColors: { enumerable: true, get: () => data().teamColors },
    sectors: { enumerable: true, get: () => data().sectors },
    between: { enumerable: true, get: () => data().between },
    spokeLen: { enumerable: true, get: () => data().spokeLen },
    mapCategory: { enumerable: true, get: () => data().mapCategory },
  });
  return api;
})();
