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

  // A bigger board has the same mix of cards: one more agent for the team that starts, and a single Blackout.
  const LAYOUTS = {
    [SIZE]: { rows: ROWS, cols: COLS, classic: CLASSIC, coop: COOP },
    36: { rows: 6, cols: 6, classic: { starter: 13, other: 12, neutral: 10, loss: 1 }, coop: { team: 13, neutral: 22, loss: 1, maxTurns: 13 } },
  };
  const sizes = Object.keys(LAYOUTS).map(Number).sort((a, b) => a - b);
  const layout = size => LAYOUTS[size] || LAYOUTS[SIZE];

  // Deals like a pack of cards: nothing comes back until every word has been out, then the ones unseen for longest come first.
  // `seen` runs from the oldest word to the newest.
  function draw(pool, count, seen = [], previous = [], randomise = defaultShuffle) {
    const used = new Map(seen.map((w, i) => [w.toLowerCase(), i])), last = new Set(previous.map(w => w.toLowerCase()));
    const fresh = [], again = [], latest = [];
    for (const word of pool) (last.has(word.toLowerCase()) ? latest : used.has(word.toLowerCase()) ? again : fresh).push(word);
    again.sort((a, b) => used.get(a.toLowerCase()) - used.get(b.toLowerCase()));
    const half = Math.ceil(again.length / 2);
    return [...randomise(fresh), ...randomise(again.slice(0, half)), ...randomise(again.slice(half)), ...randomise(latest)].slice(0, count);
  }

  function buildKeyRoles(teams, starter, size = SIZE) {
    const { classic: CLASSIC, coop: COOP } = layout(size);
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

  // Use each family only once so a planned link never straddles teams or Blackout.
  const families = `Puppy Kitten Hamster Goldfish Rabbit
Carrot Broccoli Onion Cabbage Pea
Peach Mango Pear Plum Apricot
Shark Whale Dolphin Seal Squid
Eagle Robin Sparrow Crow Owl
Hammer Pliers Spanner Saw Drill
Guitar Piano Violin Flute Drum
Rain Hail Snow Thunder Lightning
Sun Moon Planet Comet Star
Fork Spoon Knife Bowl Plate
Cheddar Brie Gouda Feta Stilton
Cake Pudding Brownie Biscuit Doughnut
Boot Sandal Trainer Slipper Sock
Hat Scarf Glove Jacket Jumper
Train Tram Bus Taxi Lorry
Yacht Canoe Ferry Raft Dinghy
Pilot Runway Jet Airport Cockpit
King Queen Prince Palace Throne
Knight Bishop Pawn Rook Checkmate
Tennis Cricket Football Rugby Hockey
Doctor Nurse Surgeon Ward Ambulance
Teacher Pupil Classroom Homework Lesson
Magician Wand Spell Potion Wizard
Pirate Treasure Parrot Cutlass Eyepatch
Tent Campfire Lantern Marshmallow Campsite
Bucket Spade Sandcastle Beach Seashell
Rose Daisy Tulip Lily Daffodil
Bee Wasp Beetle Ant Butterfly
Cow Sheep Pig Goat Hen
Tiger Leopard Lion Cheetah Jaguar
Ruby Emerald Diamond Sapphire Opal
Copper Iron Gold Silver Zinc
Red Blue Yellow Green Purple
Triangle Circle Square Oval Pentagon
Monday Friday Tuesday Sunday Thursday
April June August March December
Breakfast Lunch Dinner Supper Brunch
Soap Shampoo Towel Shower Bath
Pillow Duvet Mattress Blanket Bed
Desk Sofa Chair Stool Cupboard
Pencil Crayon Pen Eraser Ruler
Author Chapter Novel Library Page
Actor Director Cinema Film Popcorn
Clown Acrobat Circus Trapeze Juggler
Volcano Lava Crater Magma Eruption
River Lake Pond Stream Waterfall
Battery Cable Plug Socket Charger
Police Thief Prison Handcuffs Detective
Nose Elbow Knee Shoulder Ankle
Oak Willow Birch Maple Cedar
Almond Cashew Walnut Hazelnut Pistachio
Basil Thyme Parsley Mint Rosemary
Cinnamon Nutmeg Paprika Turmeric Saffron
Spaghetti Lasagne Ravioli Macaroni Penne
Bagel Baguette Crumpet Croissant Naan
Coffee Tea Cocoa Espresso Latte
Lemonade Cola Cordial Smoothie Milkshake
Ketchup Mustard Mayonnaise Gravy Vinegar
Toffee Fudge Lollipop Liquorice Nougat
Bacon Sausage Steak Ham Mince
Pizza Burger Kebab Fries Nuggets
Snake Lizard Crocodile Tortoise Gecko
Elephant Giraffe Zebra Hippo Rhino
Badger Fox Hedgehog Squirrel Otter
Kangaroo Koala Wombat Platypus Boomerang
Gorilla Chimpanzee Baboon Orangutan Monkey
Triceratops Fossil Stegosaurus Raptor Extinct
Unicorn Dragon Mermaid Phoenix Griffin
Vampire Ghost Werewolf Zombie Mummy
Reindeer Mistletoe Tinsel Bauble Sleigh
Balloon Candle Present Party Invitation
Bride Groom Confetti Veil Bouquet
Cactus Camel Oasis Dune Mirage
Summit Climber Avalanche Peak Glacier
Moat Drawbridge Dungeon Turret Armour
Flame Smoke Ash Ember Spark
Barn Tractor Haystack Plough Scarecrow
Lawn Greenhouse Wheelbarrow Hosepipe Compost
Oven Kettle Toaster Fridge Microwave
Laundry Peg Hanger Detergent Creases
Needle Thread Thimble Button Stitch
Keyboard Laptop Printer Password Website
Waltz Tango Ballet Salsa Foxtrot
Cash Cheque Wallet Loan Coin
Envelope Stamp Parcel Postcard Letter
Metre Litre Gallon Inch Mile
Fraction Algebra Decimal Equation Multiply
Microscope Beaker Chemist Experiment Laboratory
France Brazil Japan India Canada
Mother Uncle Cousin Grandma Brother
Happy Angry Jealous Proud Nervous
Brick Cement Timber Concrete Plaster
Roof Chimney Attic Cellar Staircase
Plumber Baker Butcher Electrician Barber
Camera Lens Flash Tripod Album
Rod Bait Reel Angler Fishhook
Joker Ace Jack Dealer Shuffle
Swing Slide Seesaw Roundabout Sandpit
Teddy Puppet Kite Yoyo Doll
Cowboy Lasso Saloon Saddle Rodeo
Cape Mask Villain Sidekick Superpower
Codename Disguise Agent Gadget Undercover
Cotton Silk Velvet Denim Wool
Lipstick Mascara Perfume Blusher Eyeliner
Curl Fringe Ponytail Plait Wig
Supermarket Checkout Trolley Receipt Bargain
Noun Verb Adjective Comma Vowel
Newspaper Headline Reporter Journalist Interview
Easel Paint Canvas Sculpture Portrait
Rollercoaster Carousel Candyfloss Dodgems Funfair
Reception Lobby Suitcase Porter Luggage
Soldier Tank Medal Trench General
Engine Steering Bumper Windscreen Exhaust
Pyramid Pharaoh Sphinx Tomb Hieroglyph
Zeus Hercules Medusa Apollo Poseidon
Granite Marble Slate Chalk Limestone
Torch Lamp Bulb Chandelier Floodlight`.split("\n").map(line => line.split(" "));
  const hardWords = parse(`
    Allegiance Ambition Balance Bias Chance Charm Clarity Conflict Contrast Courage Credit
    Current Cycle Debate Decay Defence Degree Demand Destiny Doubt Drift Echo Edge Evidence
    Faith Fate Fault Focus Force Fortune Freedom Friction Grace Gravity Habit Honour Hope
    Identity Illusion Impulse Influence Interest Irony Justice Limit Logic Luck Margin Memory
    Mercy Method Mood Motion Mystery Nature Nerve Order Origin Paradox Patience Pattern Peace
    Perspective Phase Power Pressure Principle Progress Proof Purpose Reason Record Reflection
    Relief Resistance Rhythm Risk Scale Sense Shadow Shift Silence Spirit Standard State Status
    Strength Tension Theory Time Trust Truth Value Vanity Vision Weight Will Wonder Worth
    Absence Access Accident Account Action Advantage Advice Age Agreement Alarm Alert Anger Angle Answer
    Appeal Approach Argument Aspect Attack Attempt Attention Attitude Authority Average Awe Axis Barrier Base
    Beauty Belief Benefit Blame Blessing Block Boundary Break Burden Calm Capacity Care Career Case
    Cause Caution Challenge Change Chaos Character Charge Choice Claim Class Climax Code Comfort Command
    Comment Commitment Common Compromise Concept Concern Condition Confidence Confusion Connection Conscience Consequence Context Control
    Copy Cost Crisis Culture Cure Curiosity Curse Custom Damage Danger Deadline Deal Decision Delay
    Delight Denial Depth Desire Despair Detail Difference Dignity Dilemma Direction Discipline Discovery Distance Division
    Draft Duty Effect Effort Emotion Empathy Ending Energy Envy Equality Error Escape Essence Estimate
    Eternity Event Example Exchange Excuse Exercise Experience Extreme Fact Failure Fame Fantasy Favour Fear
    Feature Figure Flaw Flow Form Formula Foundation Frame Function Future Gain Gap Genius Gift
    Glory Goal Gossip Gratitude Greed Grief Grip Growth Guarantee Guess Guilt Harmony Haste Hint
    History Humour Hunger Idea Ideal Image Imagination Impact Income Infinity Innocence Instinct Intent Issue
    Journey Joy Judgement Key Kindness Knowledge Labour Lack Language Law Lead Legacy Lesson Level
    Liberty Lie Line Link Loss Love Loyalty Mark Matter Meaning Measure Merit Message Mind
    Minor Minute Mission Mistake Model Moment Motive Movement Myth Need Negative Network News Noise
    Notice Notion Number Oath Object Odds Offer Opinion Opportunity Option Panic Part Passion Past
    Pause Penalty Permission Phrase Pitch Pity Plan Play Pleasure Plot Point Policy Position Potential
    Practice Praise Prejudice Presence Pride Priority Privacy Privilege Problem Process Product Profit Promise Property
    Protest Quality Quantity Quest Question Range Rate Reality Regret Rejection Remedy Reply Report Reputation
    Request Respect Response Rest Result Return Revenge Review Reward Right Ritual Role Root Routine
    Rule Rumour Sacrifice Safety Sanity Scandal Score Search Secret Security Sequence Service Shame Share
    Shock Side Signal Skill Solution Source Spell Stability Stage Stake Start Statement Step Story
    Strategy Stress Structure Struggle Style Subject Success Sum Surprise Suspicion Symbol Sympathy System Talent
    Taste Temper Temptation Tender Term Test Theme Thought Threat Tone Topic Touch Trace Trade
    Tradition Trap Treat Trend Trial Trick Triumph Turn Twist Union Unity Urge Use Variety
    Version Victory View Virtue Voice Void Volume Vote Wait Warning Waste Way Wealth Welcome
    Whisper Wisdom Wish Word Worry Youth Zeal Zone
  `);

  // `names` go on cards outside the linked groups, so the promised links are always there.
  function linkedBoard(key, teams, width, previous, randomise, names = []) {
    const SIZE = key.length;
    const groups = randomise(families.map(group => randomise([...group]).filter(w => !previous.has(w.toLowerCase()))));
    const board = Array(SIZE);
    for (let team = 0; team < teams; team++) {
      const slots = randomise(key.map((_, i) => i).filter(i => key[i] === team));
      for (let n = 0; n < 2; n++) {
        const index = groups.findIndex(group => group.length >= width);
        if (index < 0) return [];
        const [group] = groups.splice(index, 1);
        for (const word of group.slice(0, width)) board[slots.pop()] = word;
      }
    }
    const singles = groups.filter(group => group.length).map(group => group[0]);
    const open = names.length ? randomise(key.map((_, i) => i).filter(i => !board[i])) : [];
    names.slice(0, open.length).forEach((name, i) => board[open[i]] = name);
    return Array.from(board, word => word ?? singles.pop());
  }

  function create(options = {}) {
    const teams = options.teams ?? 2;
    if (teams !== 1 && teams !== 2) throw new RangeError("Codewords supports 2 teams (or 1 for cooperative)");
    const starter = teams === 2 ? (options.starter === 1 ? 1 : 0) : 0;
    const SIZE = sizes.includes(options.size) ? options.size : sizes[0], COOP = layout(SIZE).coop;
    const pool = options.theme === "hard" ? hardWords : Array.isArray(options.pool) && options.pool.length >= SIZE ? options.pool : source;
    if (pool.length < SIZE) throw new RangeError(`At least ${SIZE} unique words are required`);
    const randomise = typeof options.randomise === "function" ? options.randomise : defaultShuffle;
    const previous = Array.isArray(options.previous) ? options.previous : [];
    const prevSet = new Set(previous.map(w => String(w).toLowerCase()));
    const seen = Array.isArray(options.seen) ? options.seen.map(String) : [];
    const width = options.theme === "easy" ? 3 : options.theme === "normal" ? 2 : 0;
    // About one card in five is a name, when names are wanted on the cards.
    const names = Array.isArray(options.names) ? draw(options.names, Math.round(SIZE / 5), seen, previous, randomise) : [];
    const taken = new Set(names.map(w => w.toLowerCase()));
    // Keep the original shuffle order for Classic.
    let board = width ? null : draw(names.length ? pool.filter(w => !taken.has(w.toLowerCase())) : pool, SIZE - names.length, seen, previous, randomise);
    if (names.length && board) board = randomise([...names, ...board]);
    const key = randomise(buildKeyRoles(teams, starter, SIZE));
    if (width) {
      // Skip as many of the latest words as still leaves enough linked ones to fill the board.
      const linked = new Set(families.flat().map(w => w.toLowerCase()));
      const met = [...new Set(seen.map(w => w.toLowerCase()).reverse())].filter(w => linked.has(w));
      board = [];
      for (let skip = Math.min(met.length, Math.floor(linked.size * .75)); board.length !== SIZE || board.includes(undefined); skip = Math.floor(skip * .85)) {
        board = linkedBoard(key, teams, width, new Set([...prevSet, ...met.slice(0, skip), ...taken]), randomise, names);
        if (!skip) break;
      }
    }
    if (board.length !== SIZE || board.includes(undefined) || new Set(board.map(w => w.toLowerCase())).size !== SIZE) {
      throw new RangeError(`Word pool must provide ${SIZE} unique words`);
    }
    if (key.length !== SIZE) throw new RangeError(`Secret key must have ${SIZE} roles`);

    return {
      teams,
      theme: options.theme || "classic",
      ...(options.nameClues && { names: true }),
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
  const guessLimit = (number, size) => noLimit(number) ? size : number + 1;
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
    const dictionary = globalThis.CodewordsDictionary;
    if (dictionary && !dictionary.has(word) && !(state.names && globalThis.CodewordsNames?.has(word))) {
      return { ok: false, error: `"${word}" is not in the dictionary${state.names ? " or a name we know" : ""}. Check the spelling or try another word.` };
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
      next.guessesMax = guessLimit(check.number, next.board.length);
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

    // The turn timer ran out, on the clue or on the guesses. Cards already found stay found.
    if (action.type === "timeUp") {
      const actingTeam = next.current, during = next.phase;
      next.log.push(`${teamName(actingTeam)} ran out of time.`);
      advanceTurn(next);
      events.push({ type: "timeUp", team: actingTeam, during });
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
    if (state.names !== undefined && state.names !== true) return false;
    if (teams === 1 && state.starter !== 0) return false;
    if (teams === 2 && state.starter !== 0 && state.starter !== 1) return false;
    if (!Number.isInteger(state.current) || state.current < 0 || state.current >= teams) return false;
    if (!Number.isInteger(state.turnNumber) || state.turnNumber < 1) return false;
    if (!Array.isArray(state.board) || !sizes.includes(state.board.length)) return false;
    const SIZE = state.board.length, { classic: CLASSIC, coop: COOP } = layout(SIZE);
    if (!state.board.every(w => typeof w === "string" && w.length > 0 && w.length <= 22 && !/[<>]/.test(w))) return false;
    if (new Set(state.board.map(w => w.toLowerCase())).size !== SIZE) return false;
    if (!Array.isArray(state.key) || state.key.length !== SIZE) return false;
    if (!Array.isArray(state.revealed) || state.revealed.length !== SIZE || !state.revealed.every(r => typeof r === "boolean")) {
      return false;
    }
    if (!Array.isArray(state.history) || !state.history.every(h => h && typeof h === "object" && Array.isArray(h.guesses))) return false;
    if (!Array.isArray(state.log) || !state.log.every(line => typeof line === "string")) return false;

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
        state.clue.word.length > 20 ||
        /[<>]/.test(state.clue.word) ||
        (state.clue.team !== undefined && state.clue.team !== 0 && state.clue.team !== 1) ||
        !Number.isInteger(state.clue.number) ||
        state.clue.number < 0 ||
        state.clue.number > UNLIMITED ||
        state.guessesMax !== guessLimit(state.clue.number, SIZE) ||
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
    sizes,
    layout,
    draw,
    counts: CLASSIC,
    coopCounts: COOP,
    teams: data ? data.teams : [],
    roles: data ? data.roles : {},
    source,
    families, hardWords,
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
