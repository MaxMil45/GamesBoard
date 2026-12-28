// The rules of the Trivial Chase quiz show. Nothing here draws or keeps time.
// Every function changes the match it is given. Chance comes from the `random` function passed in.
globalThis.GamesBoardShow = (() => {
  const LEVELS = [
    { name:"Easy", points:100, color:"#5be29c" },
    { name:"Medium", points:150, color:"#ffda4c" },
    { name:"Hard", points:200, color:"#ff9a4d" },
    { name:"Expert", points:300, color:"#ff6b8b" },
  ];
  // How many easy, medium and hard questions there are in every ten, or every six.
  const MIXES = { easy:[6, 3, 1], normal:[2, 2, 2], hard:[1, 3, 6] };
  // `items` is how many boards a round has. `seconds` is the clock for each.
  const ROUNDS = {
    quick:{ name:"Quick Fire", icon:"⚡", color:"#3b86eb", seconds:20, items:4, task:"Everyone: tap the right answer. Fast answers score more.",
      how:["Everybody answers at once. Every question is a different kind. Watch the TV!", "The faster you are right, the more you score. Three tricks can help, once each.", "The last question is the Big Bet. Stake points before you see it."] },
    grab:{ name:"Snatch!", icon:"🖐️", color:"#e8634a", seconds:40, items:2, task:"Everyone: grab the right ones first. One wrong tap and you’re out.",
      how:["Twelve answers on the board. Only six are right.", "The first to tap a right one keeps it, for 100 points. Take as many as you can.", "A wrong tap costs 50, and you are out until the next board."] },
    close:{ name:"Top of the List", icon:"🏅", color:"#9a68f0", seconds:25, items:3, task:"Everyone: take one answer. Whoever taps it first gets it.",
      how:["Eight answers. Which is the oldest, the biggest, or made the most money?", "Take one. Once it is gone, nobody else can have it.", "The best answer scores 200, the next 150, and so on down to nothing."] },
    topic:{ name:"Call the Topic", icon:"🎯", color:"#19b5a6", seconds:20, items:4, task:"Everyone: tap the right answer. It’s worth double to whoever chose the topic.",
      how:["Take turns to choose the topic. Each topic is used once.", "Right on your own topic? You score double.", "Use your tricks in the middle, and stake points on the last question."] },
    steal:{ name:"Stop, Thief!", icon:"🦝", color:"#c2489a", seconds:20, items:4, task:"Everyone: tap the right answer. The fastest gets to steal!",
      how:["Everybody answers the same question.", "The fastest right answer also steals up to 150 points. You choose who from.", "Use your tricks in the middle, and stake points on the last question."] },
    final:{ name:"The Gem Final", icon:"💎", color:"#e8ad26", seconds:10, items:24, task:"Pick one of the two. Get it wrong and you’re out until the next topic.",
      how:["Six topics, and a gem to win in each. Only two answers every time.", "One wrong answer and you’re out until the next topic. The last one standing takes the gem.", "The first to six gems wins the show."] },
  };
  const PLACE_POINTS = [200, 150, 120, 90, 60, 30, 10, 0], GRAB = 100, SLIP = 50, LOOT = 150;
  // Six gems win. Points earn the first few of them. The final hands out the rest, a topic at a time.
  const GEMS = 6, ASKS = 4, TARGETS = { short:[400, 900, 1500], long:[500, 1100, 1800, 2600] };
  const targets = g => TARGETS[g.long ? "long" : "short"];
  const quizzes = ["quick", "topic", "steal"];
  // What can be staked before a question is shown. Each player has every trick once in a show.
  const TRICKS = [
    { name:"No trick", icon:"✋", badge:"", note:"Save them for later" },
    { name:"Double Up", icon:"✖️", badge:"×2", note:"Right scores double" },
    { name:"Fifty-Fifty", icon:"✂️", badge:"✂️", note:"Two wrong answers go" },
    { name:"Big Freeze", icon:"❄️", badge:"❄️", note:"Rivals wait 3 seconds" },
  ];
  const DOUBLE = 1, FIFTY = 2, ICE = 3, FREEZE = 3000, BET = 100;
  const formats = () => globalThis.GamesBoardFormats;
  // Quick Fire opens and the final closes. The rounds between are drawn, and Snatch! is always one of them.
  function planned(count, long, random) {
    const others = mix(["close", "topic", ...(count > 1 ? ["steal"] : [])], random);
    return ["quick", ...mix(["grab", ...(long ? others : others.slice(0, 1))], random), "final"];
  }

  const extra = () => globalThis.TriviaExtra;
  const kind = g => g.plan[g.round], round = g => ROUNDS[kind(g)];
  // Everybody chooses a topic once, or twice when there are only one or two of you.
  const styleOf = g => g.ask?.style || "classic";
  // A true or false question needs less time than the rest of its round.
  const seconds = g => styleOf(g) === "truth" ? 12 : round(g).seconds;
  const items = g => kind(g) === "topic" ? (g.players.length < 3 ? 4 : g.players.length) : round(g).items;
  const mix = (list, random) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  function create(count, { long = false, slow = false, difficulty = "normal", random = Math.random } = {}) {
    if (!Number.isInteger(count) || count < 1 || count > 6) throw new RangeError("Between one and six players");
    if (!MIXES[difficulty]) throw new RangeError("Easy, normal or hard");
    return {
      show:true, long, slow, difficulty, bag:[], plan:planned(count, long, random), round:0, item:-1, phase:"intro", winner:-1, used:[], ready:[], ask:null,
      // Who is choosing, and from what: topics, or players to steal from.
      chooser:-1, choices:[], turns:[], chosen:[], final:null,
      // The kinds of question in this round, in order.
      deal:null,
      players:Array.from({ length:count }, () => ({ score:0, streak:0, best:0, asked:0, right:0, gems:[], hit:0, tricks:[DOUBLE, FIFTY, ICE],
        // Right and asked, for each topic.
        topics:Array.from({ length:GEMS }, () => [0, 0]) })),
    };
  }

  // The level of the next question. Levels come out of a shuffled bag, so the mix is kept and not left to luck.
  // A hard one is sometimes an Expert one, but never in an easy show.
  function level(g, random) {
    const mode = g.difficulty || "normal";
    if (!g.bag?.length) g.bag = mix(MIXES[mode].flatMap((n, tier) => Array(n).fill(tier)), random);
    const tier = g.bag.pop();
    return tier === 2 && random() < { easy:0, normal:.25, hard:.5 }[mode] ? 3 : tier;
  }
  // Something not seen in this match, and as long ago as possible on this TV.
  function fresh(g, list, key, random, history) {
    const unused = list.filter(x => !g.used.includes(key(x))), pool = unused.length ? unused : list;
    const age = new Map(history.map((k, i) => [k, i])), unseen = pool.filter(x => !age.has(key(x)));
    const from = unseen.length ? unseen : [...pool].sort((a, b) => age.get(key(b)) - age.get(key(a))).slice(0, Math.max(1, Math.ceil(pool.length / 4)));
    const found = from[Math.floor(random() * from.length)];
    g.used.push(key(found));
    return found;
  }

  function quickAsk(g, random, history, pack, only = null) {
    const Q = GamesBoardQuiz, topic = line => TrivialChaseData.mapCategory(line.split("|")[0]);
    const all = pack.length ? [...Q.bank, ...pack] : Q.bank, want = level(g, random), last = quizzes.includes(g.ask?.type) ? g.ask.topic : -1;
    const fits = line => only === null ? topic(line) !== last : topic(line) === only;
    let list = all.filter(line => Q.level(line) === want && fits(line));
    if (!list.length) list = all.filter(fits);
    const line = fresh(g, list, x => x, random, history), [, prompt, answer, ...wrong] = line.split("|");
    const options = mix([answer, ...wrong], random);
    return { prompt, topic:topic(line), level:Q.level(line), options, answer:options.indexOf(answer), fact:Q.hints.get(line) || "" };
  }
  // Quick Fire never asks the same kind twice. The other rounds mix in ordinary questions.
  function dealt(type, random) {
    const pictures = mix(["zoom", "flag", "emoji"], random);
    return mix(type === "quick" ? ["truth", "drip", ...pictures.slice(0, 2)] : type === "steal" ? ["classic", "truth", "drip", pictures[0]] : ["classic", "truth", "drip", ...pictures], random);
  }
  // A question of the kind that is due.
  function showAsk(g, random, history, pack, only) {
    let style = g.deal[g.item % g.deal.length];
    // Every flag is a question about the world.
    if (style === "flag" && only) style = "zoom";
    if (style === "classic" || style === "drip") return { ...quickAsk(g, random, history, pack, only), style };
    const want = level(g, random), last = quizzes.includes(g.ask?.type) ? g.ask.topic : -1, all = formats()[style];
    let list = all.filter(x => only === null ? x.topic !== last : x.topic === only);
    if (!list.length) list = all;
    const key = x => style + ": " + (x.show ? x.answer : x.prompt), unused = list.filter(x => !g.used.includes(key(x)));
    // A picture asked at a harder level takes longer to show itself, so the nearest level will do.
    const aim = Math.min(2, want), off = x => Math.abs(x.level - aim), near = Math.min(...(unused.length ? unused : list).map(off));
    const x = fresh(g, list.filter(x => off(x) === near), key, random, history);
    if (style === "truth") return { style, prompt:x.prompt, topic:x.topic, level:aim, options:["True", "False"], answer:x.yes ? 0 : 1, fact:x.fact };
    const options = mix([x.answer, ...x.wrong], random);
    return { style, show:x.show, prompt:x.prompt, topic:x.topic, level:want, options, answer:options.indexOf(x.answer), fact:x.fact };
  }
  const topicOf = name => Math.max(0, TrivialChaseData.categories.findIndex(c => c.name === name || name.startsWith("Sport") && c.name.startsWith("Sport")));
  function grabAsk(g, random, history) {
    const found = fresh(g, extra().grabs, x => x.prompt, random, history), options = mix([...found.right, ...found.wrong], random);
    return { prompt:found.prompt, topic:topicOf(found.topic), options, good:options.map(o => found.right.includes(o)) };
  }
  function closeAsk(g, random, history) {
    const found = fresh(g, extra().ranks, x => x.topic + ": " + x.prompt, random, history), list = mix(found.list, random);
    return { prompt:found.prompt, topic:topicOf(found.topic), options:list.map(x => x[0]), values:list.map(x => x[1]),
      place:list.map(x => found.list.indexOf(x)) };
  }
  // A two-way question on one topic: a written one, two from a list, or half of an ordinary question.
  function finalAsk(g, random, history, pack) {
    const topic = g.final.topics[g.final.at], roll = random(), about = x => topicOf(x.topic) === topic && !g.used.includes(x.topic + ": " + x.prompt) && !g.used.includes(x.prompt + " " + x.right);
    const duels = extra().duels.filter(about), lists = extra().ranks.filter(about);
    let found;
    if (roll < .3 && duels.length) found = fresh(g, duels, x => x.prompt + " " + x.right, random, history);
    else if (roll < .6 && lists.length) {
      const from = fresh(g, lists, x => x.topic + ": " + x.prompt, random, []);
      let a = Math.floor(random() * 6), b = a + 1 + Math.floor(random() * (7 - a));
      while (from.list[a][1] === from.list[b][1] && b < 7) b++;
      if (from.list[a][1] === from.list[b][1]) { a = 0; b = 7; }
      const [best, other] = [from.list[a], from.list[b]];
      found = { prompt:from.prompt, right:best[0], wrong:other[0], fact:`${best[0]}: ${best[1]}. ${other[0]}: ${other[1]}.` };
    } else {
      const q = quickAsk(g, random, history, pack, topic), wrong = q.options.filter((_, i) => i !== q.answer);
      found = { prompt:q.prompt, right:q.options[q.answer], wrong:wrong[Math.floor(random() * wrong.length)], fact:q.fact };
    }
    const options = mix([found.right, found.wrong], random);
    return { prompt:found.prompt, topic, options, answer:options.indexOf(found.right), fact:found.fact };
  }

  // Give a player a gem: this topic's if they lack it, or else the first one they do.
  function award(g, i, topic) {
    const p = g.players[i], gem = p.gems.includes(topic) ? [0, 1, 2, 3, 4, 5].find(n => !p.gems.includes(n)) : topic;
    if (gem === undefined) return;
    p.gems.push(gem);
    g.ask.won.push([i, gem]);
  }
  function open(g, { random, history, pack }, topic = null) {
    const type = kind(g), blank = value => Array(g.players.length).fill(value);
    g.item++;
    if (quizzes.includes(type)) g.deal ||= dealt(type, random);
    const found = type === "grab" ? grabAsk(g, random, history) : type === "close" ? closeAsk(g, random, history) :
      type === "final" ? finalAsk(g, random, history, pack) : showAsk(g, random, history, pack, topic);
    g.ask = { type, ...found, picks:blank(null), gain:blank(0), took:{}, out:[], pace:blank(0), owner:type === "topic" ? g.chooser : -1, won:[] };
    if (type === "final") g.players.forEach((_, i) => { if (!g.final.still.includes(i)) g.ask.picks[i] = -1; });
    if (type === "topic") g.chosen.push(topic);
    g.chooser = -1;
    g.choices = [];
    g.phase = "play";
    if (quizzes.includes(type)) stakes(g, random);
    return true;
  }
  // Before a question is shown the players may use a trick, or bet on the last one of a round. The first is asked at once.
  function stakes(g, random) {
    const a = g.ask;
    a.bet = g.item + 1 === items(g);
    a.stake = g.players.map(() => null);
    a.cut = a.options.length === 4 ? mix([0, 1, 2, 3].filter(n => n !== a.answer), random).slice(0, 2) : [];
    g.phase = "stake";
    pass(g, g.item ? g.players.map((_, i) => i).filter(i => offers(g, i).length < 2) : g.players.map((_, i) => i));
  }
  // What this player can stake now: the tricks they have left, or bets of so many hundreds.
  function offers(g, i) {
    const a = g.ask, p = g.players[i];
    if (g.phase !== "stake" || a.stake[i] !== null) return [];
    if (a.bet) return [0, 1, 2, 3].filter(n => n * BET <= Math.max(BET, p.score));
    return [0, ...(p.tricks || []).filter(n => n === DOUBLE || (n === FIFTY ? a.options.length === 4 : g.players.length > 1))];
  }
  function stake(g, i, value) {
    if (g.phase !== "stake" || !offers(g, i).includes(value)) return false;
    const a = g.ask, p = g.players[i];
    a.stake[i] = value;
    if (!a.bet && value) p.tricks = p.tricks.filter(n => n !== value);
    if (a.stake.every(n => n !== null)) g.phase = "play";
    return true;
  }
  const trick = (g, i) => g.ask?.stake && !g.ask.bet ? g.ask.stake[i] || 0 : 0;
  const bet = (g, i) => g.ask?.bet ? (g.ask.stake[i] || 0) * BET : 0;
  const frozen = (g, i) => g.players.some((_, n) => n !== i && trick(g, n) === ICE);
  // Answers that a Fifty-Fifty took away from this player.
  const gone = (g, i, tile) => trick(g, i) === FIFTY && g.ask.cut.includes(tile);
  // Open the next board, a choice, the next round, or the end of the show.
  function next(g, { random = Math.random, history = [], pack = [] } = {}) {
    if (["play", "choose", "stake", "over"].includes(g.phase)) return false;
    g.ready = [];
    if (g.phase === "reveal") {
      const a = g.ask, rich = i => g.players[i].score > 0;
      if (a.type === "steal" && a.fastest >= 0) {
        const others = g.players.map((_, i) => i).filter(i => i !== a.fastest && rich(i));
        if (others.length) {
          g.chooser = a.fastest;
          g.choices = others;
          g.phase = "choose";
          return true;
        }
      }
      return onward(g, { random, history, pack });
    }
    return begin(g, { random, history, pack });
  }
  // The start of a board. In one round somebody chooses the topic first.
  function begin(g, tools) {
    if (kind(g) !== "topic") return open(g, tools);
    if (!g.turns.length) {
      // Whoever is behind chooses first.
      const line = g.players.map((_, i) => i).sort((a, b) => g.players[a].score - g.players[b].score || a - b);
      g.turns = Array.from({ length:items(g) }, (_, n) => line[n % line.length]);
      g.chosen = [];
    }
    g.chooser = g.turns[g.item + 1];
    g.choices = [0, 1, 2, 3, 4, 5].filter(n => !g.chosen.includes(n));
    g.phase = "choose";
    return true;
  }
  function onward(g, tools) {
    const full = g.players.some(p => p.gems.length >= GEMS), f = g.final;
    let last = g.item + 1 >= items(g);
    if (f) {
      if (f.done) {
        f.at++;
        f.ask = 0;
        f.done = false;
        f.still = g.players.map((_, i) => i);
      }
      last = f.at >= GEMS;
    }
    if (!full && !last) return begin(g, tools);
    if (full || g.round + 1 >= g.plan.length) {
      g.phase = "over";
      g.winner = order(g)[0];
      return true;
    }
    g.round++;
    g.item = -1;
    g.ask = null;
    g.deal = null;
    g.phase = "intro";
    if (kind(g) === "final") g.final = { topics:mix([0, 1, 2, 3, 4, 5], tools.random), at:0, ask:0, still:g.players.map((_, i) => i), done:false };
    return true;
  }
  // A gem stays won, even if the points for it are lost again.
  function rewards(g, i) {
    const p = g.players[i];
    while (p.score >= targets(g)[p.hit]) {
      p.hit++;
      award(g, i, g.ask.topic);
    }
  }
  // The chooser takes a topic, or takes points from somebody. Returns how many points were taken, or true.
  function choose(g, i, value, { random = Math.random, history = [], pack = [] } = {}) {
    if (g.phase !== "choose" || i !== g.chooser || !g.choices.includes(value)) return false;
    if (kind(g) === "topic") return open(g, { random, history, pack }, value);
    const loot = Math.min(LOOT, g.players[value].score);
    g.players[value].score -= loot;
    g.players[i].score += loot;
    rewards(g, i);
    g.chooser = -1;
    g.choices = [];
    g.phase = "reveal";
    g.ask.fastest = -1;
    onward(g, { random, history, pack });
    return loot;
  }

  // Has this player nothing left to do on this board?
  function done(g, i) {
    const a = g.ask;
    if (g.phase !== "play") return true;
    return a.type === "grab" ? a.out.includes(i) : a.picks[i] !== null;
  }
  const claimed = (g, tile) => g.ask.type === "grab" || g.ask.type === "close" ? g.ask.took[tile] !== undefined : false;
  const can = (g, i, tile) => g.phase === "play" && i >= 0 && i < g.players.length && !done(g, i) &&
    Number.isInteger(tile) && tile >= 0 && tile < g.ask.options.length && !claimed(g, tile) && !gone(g, i, tile);

  // `left` is how much of the clock remains, from 1 down to 0.
  function pick(g, i, tile, left = 0) {
    if (!can(g, i, tile)) return false;
    const a = g.ask, p = g.players[i];
    if (a.type === "grab") {
      a.took[tile] = i;
      if (a.good[tile]) a.gain[i] += GRAB;
      else {
        a.gain[i] -= SLIP;
        a.out.push(i);
      }
      if (a.good.every((good, n) => !good || a.took[n] !== undefined)) reveal(g);
    } else {
      a.picks[i] = tile;
      a.pace[i] = Math.max(0, Math.min(1, left));
      if (a.type === "close") {
        a.took[tile] = i;
        a.gain[i] = PLACE_POINTS[a.place[tile]];
      } else if (quizzes.includes(a.type) && tile === a.answer) {
        a.gain[i] = Math.round(LEVELS[a.level].points * (1 + a.pace[i] / 2) / 10) * 10 + Math.min(5, p.streak) * 20;
        // Doubling up on your own topic makes three times the points, not four.
        a.gain[i] *= 1 + (a.owner === i) + (trick(g, i) === DOUBLE);
      }
    }
    if (g.phase === "play" && g.players.every((_, n) => done(g, n))) reveal(g);
    return true;
  }
  // These players ran out of time.
  function pass(g, seats) {
    if (g.phase === "stake") {
      for (const i of seats) if (g.ask.stake[i] === null) g.ask.stake[i] = 0;
      if (g.ask.stake.every(n => n !== null)) g.phase = "play";
      return;
    }
    if (g.phase !== "play") return;
    for (const i of seats) if (!done(g, i)) {
      if (g.ask.type === "grab") g.ask.out.push(i);
      else g.ask.picks[i] = -1;
    }
    if (g.players.every((_, n) => done(g, n))) reveal(g);
  }
  const hit = (a, i) => a.type === "grab" ? a.gain[i] > 0 : a.type === "close" ? a.gain[i] >= 90 : a.picks[i] === a.answer;
  function reveal(g) {
    const a = g.ask, f = g.final, played = i => a.type !== "final" || f.still.includes(i);
    g.phase = "reveal";
    a.fastest = a.type === "steal" ? g.players.map((_, i) => i).filter(i => hit(a, i)).sort((x, y) => a.pace[y] - a.pace[x] || x - y)[0] ?? -1 : -1;
    g.players.forEach((p, i) => {
      a.gain[i] = Math.max(0 - p.score, a.gain[i] + (hit(a, i) ? 1 : -1) * bet(g, i));
      p.score += a.gain[i];
      rewards(g, i);
      if ((quizzes.includes(a.type) || a.type === "final") && played(i)) {
        p.asked++;
        const about = p.topics?.[a.topic];
        if (about) {
          about[1]++;
          if (hit(a, i)) about[0]++;
        }
        if (hit(a, i)) {
          p.right++;
          p.best = Math.max(p.best, ++p.streak);
        } else p.streak = 0;
      }
    });
    if (a.type === "final") {
      const right = f.still.filter(i => hit(a, i));
      // If everybody slips together they all stay in, unless you play alone.
      a.fell = right.length || g.players.length === 1 ? f.still.filter(i => !right.includes(i)) : [];
      f.still = f.still.filter(i => !a.fell.includes(i));
      f.ask++;
      f.done = !f.still.length || f.ask >= ASKS || f.still.length === 1 && g.players.length > 1;
      if (f.done) for (const i of right) award(g, i, a.topic);
    }
  }
  // Seats from first to last: gems, then points.
  const order = g => g.players.map((_, i) => i).sort((a, b) => g.players[b].gems.length - g.players[a].gems.length || g.players[b].score - g.players[a].score || a - b);
  const total = p => p.gems.length * 100000 + p.score;

  function valid(g, count) {
    const whole = (n, max = 1e6) => Number.isInteger(n) && n >= 0 && n < max;
    const line = x => typeof x === "string" && x.length > 0 && x.length < 200;
    // A question from a pack may be 321 characters long in all: six parts and the bars between them.
    const record = x => typeof x === "string" && x.length > 0 && x.length < 322;
    if (!g || g.show !== true || !extra() || typeof g.long !== "boolean" || typeof g.slow !== "boolean") return false;
    const seats = (list, max = count) => Array.isArray(list) && list.every(i => whole(i, max)), once = list => new Set(list).size === list.length;
    const plan = g.plan, full = g.long ? (count > 1 ? 6 : 5) : 4;
    if (!Array.isArray(plan) || plan.length !== full || !once(plan) || plan[0] !== "quick" || plan[full - 1] !== "final" ||
      !plan.slice(1, -1).every(k => ["grab", "close", "topic", ...(count > 1 ? ["steal"] : [])].includes(k)) || !whole(g.round, full)) return false;
    if (!["intro", "choose", "stake", "play", "reveal"].includes(g.phase) || g.winner !== -1) return false;
    // Matches saved before there was a choice have neither of these.
    if (g.difficulty !== undefined && !Object.keys(MIXES).includes(g.difficulty) || g.bag !== undefined && !seats(g.bag, 3)) return false;
    if (!Array.isArray(g.used) || !g.used.every(record) || !Array.isArray(g.ready) || !g.ready.every(i => whole(i, count))) return false;
    if (!Array.isArray(g.players) || g.players.length !== count || !g.players.every(p => p && whole(p.score) && whole(p.streak) && whole(p.best) &&
      whole(p.asked) && whole(p.right) && p.right <= p.asked && seats(p.gems, GEMS) && once(p.gems) && whole(p.hit, targets(g).length + 1) &&
      (p.topics === undefined || Array.isArray(p.topics) && p.topics.length === GEMS && p.topics.every(x => Array.isArray(x) && whole(x[0]) && whole(x[1]) && x[0] <= x[1])))) return false;
    if (g.players.some(p => p.tricks !== undefined && !(seats(p.tricks, 4) && once(p.tricks) && !p.tricks.includes(0)))) return false;
    if (g.deal && !(Array.isArray(g.deal) && g.deal.length && g.deal.length <= 6 && g.deal.every(x => Object.hasOwn(formats().STYLES, x)))) return false;
    if (!seats(g.turns) || !seats(g.chosen, GEMS) || !Array.isArray(g.choices)) return false;
    const f = g.final;
    if (kind(g) === "final" ? !f || !seats(f.topics, GEMS) || f.topics.length !== GEMS || !once(f.topics) || !whole(f.at, GEMS) || !whole(f.ask, ASKS + 1) ||
      !seats(f.still) || !once(f.still) || typeof f.done !== "boolean" : f !== null) return false;
    if (g.phase === "choose") {
      const topic = kind(g) === "topic";
      if (!whole(g.chooser, count) || !g.choices.length || !seats(g.choices, topic ? GEMS : count) || !topic && kind(g) !== "steal") return false;
      if (topic) {
        if (g.turns.length !== items(g) || !Number.isInteger(g.item) || g.item < -1 || g.item + 1 >= items(g)) return false;
        if (g.item === -1) return true;
      } else if (g.choices.includes(g.chooser)) return false;
    } else if (g.chooser !== -1 || g.choices.length) return false;
    if (g.phase === "intro") return g.item === -1 && g.ask === null;
    const a = g.ask, size = { quick:4, topic:4, steal:4, grab:12, close:8, final:2 }[kind(g)] / (a?.style === "truth" ? 2 : 1);
    if (!whole(g.item, items(g)) || !a || a.type !== kind(g) || !line(a.prompt) || !whole(a.topic, TrivialChaseData.categories.length)) return false;
    if (!Array.isArray(a.options) || a.options.length !== size || !a.options.every(line)) return false;
    if (!Array.isArray(a.picks) || a.picks.length !== count || !a.picks.every(p => p === null || p === -1 || whole(p, size))) return false;
    if (!Array.isArray(a.gain) || a.gain.length !== count || !a.gain.every(Number.isInteger)) return false;
    if (!Array.isArray(a.out) || !a.out.every(i => whole(i, count)) || !a.took || typeof a.took !== "object" ||
      !Object.entries(a.took).every(([tile, i]) => whole(+tile, size) && whole(i, count))) return false;
    if (!Array.isArray(a.pace) || a.pace.length !== count || !a.pace.every(n => n >= 0 && n <= 1)) return false;
    if (!Array.isArray(a.won) || !a.won.every(w => Array.isArray(w) && whole(w[0], count) && whole(w[1], GEMS))) return false;
    if (a.type === "topic" ? !whole(a.owner, count) : a.owner !== -1) return false;
    if (g.phase !== "play" && g.phase !== "stake" && !(a.fastest === -1 || whole(a.fastest, count))) return false;
    if (quizzes.includes(a.type)) {
      // Matches saved before there were kinds of question and tricks have none of these.
      const old = a.style === undefined && a.stake === undefined && g.phase !== "stake", style = formats().STYLES[a.style];
      if (!old && (!Object.hasOwn(formats().STYLES, a.style) || style.picture && !(a.style === "flag" ? formats().flag.some(x => x.show === a.show) : line(a.show)) ||
        typeof a.bet !== "boolean" || !Array.isArray(a.stake) || a.stake.length !== count || !a.stake.every(n => n === null && g.phase === "stake" || whole(n, 4)) ||
        g.phase === "stake" && (!a.stake.includes(null) || a.picks.some(p => p !== null)) || !seats(a.cut, size) || a.cut.length !== (size === 4 ? 2 : 0) || a.cut.includes(a.answer))) return false;
      return whole(a.answer, size) && whole(a.level, 4) && typeof a.fact === "string";
    }
    if (g.phase === "stake") return false;
    if (a.type === "final") return (g.phase === "play" || seats(a.fell)) && whole(a.answer, 2) && typeof a.fact === "string";
    if (a.type === "grab") return Array.isArray(a.good) && a.good.length === 12 && a.good.filter(x => x === true).length === 6;
    return Array.isArray(a.place) && a.place.length === 8 && [...a.place].sort((x, y) => x - y).every((x, i) => x === i) &&
      Array.isArray(a.values) && a.values.length === 8 && a.values.every(line);
  }

  return { LEVELS, MIXES, ROUNDS, GEMS, ASKS, PLACE_POINTS, TRICKS, FREEZE, BET, targets, items, seconds, create, next, choose, offers, stake, trick, bet, frozen, gone, pick, pass, can, done, kind, round, order, total, hit, valid };
})();
