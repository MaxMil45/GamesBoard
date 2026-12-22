// You Know: the classic shedding game. Match the colour, number or symbol and be first to run out of cards.
// The rules know nothing about screens. apply() returns a new match, or throws a RangeError for an illegal action.
globalThis.GamesBoardKnow = (() => {
  // 108 cards. Each colour has one 0, two of 1 to 9, and two each of skip, reverse and draw two.
  const colors = ["Red","Yellow","Green","Blue"];
  const cards = Array.from({ length:108 }, (_, id) => {
    if (id >= 100) return { id, color:null, face:id < 104 ? "wild" : "wild4", points:50 };
    const k = id % 25, face = k < 19 ? k ? (k - 1) % 9 + 1 : 0 : ["skip","reverse","draw2"][k - 19 >> 1];
    return { id, color:Math.floor(id / 25), face, points:k < 19 ? face : 20 };
  });
  const faces = { skip:"Skip", reverse:"Reverse", draw2:"Draw Two", wild:"Wild", wild4:"Wild Draw Four" };
  const label = id => {
    const { color, face } = cards[id];
    return (color === null ? "" : colors[color] + " ") + (faces[face] ?? face);
  };
  const MAX = 6;
  // House rules. All are off in the classic game. A match keeps the ones it was started with.
  const RULES = { stack:false, sevenZero:false, drawMatch:false, force:false, jumpIn:false, hand:7 };
  const HANDS = [5,7,10];
  const rules = g => g.rules || RULES;
  const check = ok => { if (!ok) throw new RangeError("That is not allowed now"); };
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

  function shuffle(list, random) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const top = g => g.pile.at(-1);
  const after = (g, p, steps = 1) => ((p + g.dir * steps) % g.hands.length + g.hands.length) % g.hands.length;
  // Does this card go on the pile? A Wild Draw Four always can, but it is a bluff while the hand holds the colour.
  function fits(g, id) {
    const card = cards[id], on = cards[top(g)];
    // While draw cards are stacking, only another one can answer.
    if (g.phase === "stack") return card.face === "wild4" || card.face === "draw2" && on.face === "draw2";
    return card.color === null || card.color === g.color || card.face === on.face;
  }
  const bluff = (g, id, hand) => !rules(g).stack && cards[id].face === "wild4" && hand.some(i => i !== id && cards[i].color === g.color);
  function playable(g, p = g.current) {
    if (p !== g.current || !["play","drawn","stack"].includes(g.phase)) return [];
    return g.phase === "drawn" ? [g.drawn] : g.hands[p].filter(id => fits(g, id));
  }

  // Cards that may be slapped down out of turn: the exact twin of the top card.
  function jumps(g, p) {
    const on = cards[top(g)];
    if (!rules(g).jumpIn || g.phase !== "play" || p === g.current || on.color === null || on.color !== g.color) return [];
    return g.hands[p].filter(id => cards[id].color === on.color && cards[id].face === on.face);
  }

  function take(g, p, count, random) {
    const got = [];
    while (got.length < count) {
      if (!g.deck.length) {
        // The pile is turned over and shuffled, leaving its top card.
        if (g.pile.length < 2) break;
        g.deck = shuffle(g.pile.splice(0, g.pile.length - 1), random);
      }
      got.push(g.deck.pop());
    }
    g.hands[p].push(...got);
    return got;
  }
  function deal(g, random) {
    const n = g.hands.length;
    g.deck = shuffle(cards.map(c => c.id), random);
    g.hands = g.hands.map(() => g.deck.splice(-rules(g).hand));
    // The first card may not be a Wild Draw Four.
    while (cards[g.deck.at(-1)].face === "wild4") shuffle(g.deck, random);
    g.pile = [g.deck.pop()];
    const { face, color } = cards[top(g)];
    Object.assign(g, { color, pending:0, dir:1, current:(g.dealer + 1) % n, phase:"play", drawn:null, exposed:null, called:null, bluff:null, shown:null, result:null });
    const first = g.current;
    if (face === "wild") g.phase = "color";
    else if (face === "skip") g.current = after(g, first);
    else if (face === "reverse") {
      g.dir = -1;
      g.current = g.dealer;
    } else if (face === "draw2") {
      take(g, first, 2, random);
      g.current = after(g, first);
    }
    g.event = { type:"deal", seat:g.dealer };
  }
  function create(players, target = 0, random = Math.random, house = {}) {
    check(whole(players, 2, MAX) && whole(target, 0, 1000));
    const chosen = Object.fromEntries(Object.entries(RULES).map(([key, off]) => [key, house[key] ?? off]));
    check(HANDS.includes(chosen.hand));
    const g = { rules:chosen, hands:Array.from({ length:players }, () => []), scores:Array(players).fill(0), target, round:1,
      dealer:Math.floor(random() * players), tick:0, eventTick:0 };
    deal(g, random);
    return g;
  }
  function finishRound(g, p) {
    const points = g.hands.flat().reduce((sum, id) => sum + cards[id].points, 0);
    g.scores[p] += points;
    g.result = { winner:p, points };
    g.phase = g.scores[p] >= g.target ? "over" : "round";
    g.exposed = g.called = null;
  }
  // With force play a drawn card that fits must go down, unless that would be a bluff.
  const mayKeep = g => !rules(g).force || bluff(g, g.drawn, g.hands[g.current]);
  // The turn passes on, unless the last player has run out of cards.
  function pass(g, player, steps) {
    if (!g.hands[player].length) finishRound(g, player);
    else {
      g.current = after(g, player, steps);
      g.phase = "play";
    }
  }

  function apply(before, action, random = Math.random) {
    const g = structuredClone(before), jumped = action.type === "jump";
    if (jumped) {
      check(whole(action.seat, 0, g.hands.length - 1) && jumps(g, action.seat).includes(action.card));
      g.current = action.seat;
      g.called = null;
    }
    const type = jumped ? "play" : action.type, p = g.current;
    // Calling and catching happen outside turns, by whoever is quickest.
    if (type === "call") {
      const seat = action.seat;
      if (g.exposed === seat) g.exposed = null;
      else {
        check(seat === p && g.hands[p].length === 2 && playable(g).length && g.called !== p);
        g.called = p;
      }
      g.event = { type, seat };
      return g;
    }
    if (type === "catch") {
      check(g.exposed !== null && whole(action.seat, 0, g.hands.length - 1) && action.seat !== g.exposed);
      const caught = g.exposed;
      g.exposed = null;
      g.eventTick = (g.eventTick || g.tick) + 1;
      g.event = { type, seat:action.seat, from:caught, hit:caught, count:take(g, caught, 2, random).length };
      return g;
    }
    g.tick++;
    g.eventTick = Math.max(g.tick, (g.eventTick || 0) + 1);
    g.shown = null;
    if (type === "next") {
      check(g.phase === "round");
      g.round++;
      g.dealer = (g.dealer + 1) % g.hands.length;
      deal(g, random);
      return g;
    }
    // From here the next player has begun, so it is too late to catch the last one.
    if (type === "color") {
      check(g.phase === "color" && whole(action.color, 0, 3));
      g.color = action.color;
      g.phase = "play";
      g.event = { type, seat:p, color:g.color };
    } else if (type === "play") {
      const { card, color, swap } = action, hand = g.hands[p], { stack, sevenZero } = rules(g);
      check(playable(g).includes(card));
      const { face, color:own } = cards[card];
      check(own !== null || whole(color, 0, 3));
      // With sevens and zeros, hands move unless this was the last card.
      const swapping = sevenZero && face === 7 && hand.length > 1, rotating = sevenZero && face === 0 && hand.length > 1;
      check(!swapping || whole(swap, 0, g.hands.length - 1) && swap !== p);
      g.exposed = null;
      const bluffing = bluff(g, card, hand);
      hand.splice(hand.indexOf(card), 1);
      if (hand.length === 1 && g.called !== p && !action.call) g.exposed = p;
      g.called = g.drawn = null;
      g.event = { type, seat:p, card, call:hand.length === 1 && g.exposed === null && !swapping && !rotating };
      if (jumped) g.event.jump = true;
      // Nobody can be caught for a hand they were handed.
      if (swapping) {
        [g.hands[p], g.hands[swap]] = [g.hands[swap], g.hands[p]];
        g.event.swap = swap;
        g.exposed = null;
      } else if (rotating) {
        g.hands.slice().forEach((cardsHeld, i) => g.hands[after(g, i)] = cardsHeld);
        g.event.rotate = true;
        g.exposed = null;
      }
      const old = g.color;
      g.pile.push(card);
      g.color = own ?? color;
      const next = after(g, p);
      if (stack && (face === "draw2" || face === "wild4")) {
        g.pending = (g.pending || 0) + (face === "draw2" ? 2 : 4);
        if (!g.hands[p].length) {
          g.event.hit = next;
          g.event.count = take(g, next, g.pending, random).length;
          g.pending = 0;
          finishRound(g, p);
        } else {
          g.event.pending = g.pending;
          g.current = next;
          g.phase = "stack";
        }
      } else if (face === "wild4") {
        // The next player may doubt it. Remember the truth now, before the hand changes.
        g.bluff = { from:p, guilty:bluffing, color:old };
        g.current = next;
        g.phase = "challenge";
      } else if (face === "draw2") {
        g.event.hit = next;
        g.event.count = take(g, next, 2, random).length;
        pass(g, p, 2);
      } else if (face === "skip") {
        g.event.hit = next;
        pass(g, p, 2);
      } else if (face === "reverse") {
        g.dir = -g.dir;
        // With two players a reverse works as a skip.
        if (g.hands.length === 2) g.event.hit = next;
        pass(g, p, g.hands.length === 2 ? 2 : 1);
      } else pass(g, p, 1);
    } else if (type === "draw" && g.phase === "stack") {
      g.exposed = g.called = null;
      g.event = { type:"take", seat:p, count:take(g, p, g.pending, random).length };
      g.pending = 0;
      pass(g, p, 1);
    } else if (type === "draw") {
      check(g.phase === "play");
      g.exposed = g.called = null;
      let [card] = take(g, p, 1, random), count = card === undefined ? 0 : 1;
      while (rules(g).drawMatch && card !== undefined && !fits(g, card)) {
        [card] = take(g, p, 1, random);
        if (card !== undefined) count++;
      }
      g.event = { type, seat:p, count };
      if (card !== undefined && fits(g, card)) {
        g.drawn = card;
        g.phase = "drawn";
      } else pass(g, p, 1);
    } else if (type === "keep") {
      check(g.phase === "drawn" && mayKeep(g));
      g.drawn = g.called = null;
      g.event = { type, seat:p };
      pass(g, p, 1);
    } else if (type === "accept" || type === "challenge") {
      check(g.phase === "challenge");
      const { from, guilty } = g.bluff, doubted = type === "challenge";
      g.exposed = null;
      if (doubted) g.shown = { to:p, from, cards:[...g.hands[from]] };
      const loser = doubted && guilty ? from : p;
      const count = take(g, loser, doubted && !guilty ? 6 : 4, random).length;
      g.event = { type, seat:p, from, guilty:doubted && guilty, hit:loser, count };
      g.bluff = null;
      // A caught bluffer draws instead, so the player who doubted takes a normal turn.
      pass(g, from, loser === from ? 1 : 2);
    } else check(false);
    return g;
  }

  // Computer players. Level 0 plays anything that fits. Higher levels hold wilds back, keep to
  // their longest colour and use action cards on a player who is nearly out.
  function favourite(hand, random) {
    const count = [0,0,0,0];
    for (const id of hand) if (cards[id].color !== null) count[cards[id].color] += 1;
    const best = Math.max(...count), picks = [0,1,2,3].filter(c => count[c] === best);
    return picks[Math.floor(random() * picks.length)];
  }
  function ai(g, level = 1, random = Math.random) {
    const p = g.current, hand = g.hands[p];
    if (g.phase === "color") return { type:"color", color:favourite(hand, random) };
    if (g.phase === "round") return { type:"next" };
    if (g.phase === "challenge") {
      // More cards in the other hand make it likelier that one of them had the colour.
      const size = g.hands[g.bluff.from].length;
      return { type:level && random() < Math.min(.6, size * .06) * (level === 2 ? 1 : .6) ? "challenge" : "accept" };
    }
    let options = playable(g).filter(id => !bluff(g, id, hand));
    // Stacking a Draw Two is cheaper than spending a Wild Draw Four.
    if (g.phase === "stack" && options.some(id => cards[id].face === "draw2")) options = options.filter(id => cards[id].face === "draw2");
    if (!options.length) return { type:g.phase === "drawn" ? "keep" : "draw" };
    const call = random() < [.6,.9,1][level];
    const play = id => {
      const left = hand.filter(i => i !== id);
      const others = g.hands.map((h, i) => i).filter(i => i !== p);
      const swap = !level ? others[Math.floor(random() * others.length)] : others.sort((a, b) => g.hands[a].length - g.hands[b].length)[0];
      return { type:"play", card:id, call, ...(cards[id].color === null && { color:favourite(left, random) }),
        ...(rules(g).sevenZero && cards[id].face === 7 && { swap }) };
    };
    if (!level) return play(options[Math.floor(random() * options.length)]);
    const danger = Math.min(...g.hands.filter((_, i) => i !== p).map(h => h.length)) <= 3;
    const nextLow = g.hands[after(g, p)].length <= 3;
    const worth = id => {
      const { color, face, points } = cards[id], action = typeof face !== "number";
      const stay = color === null ? 0 : hand.filter(i => i !== id && cards[i].color === color).length;
      let value = stay * 3 + random();
      if (color === null) value += danger || hand.length <= 3 ? 4 : -12;
      else if (action) value += nextLow ? 14 : level === 2 ? 1 : 3;
      // Late in the round, get rid of cards that would score for somebody else.
      if (level === 2 && danger) value += points / 5;
      // A seven or a zero is worth holding until the hand on offer is smaller than this one.
      if (rules(g).sevenZero && (face === 7 || face === 0) && hand.length > 1) {
        const source = face === 0 ? g.hands.findIndex((_, i) => after(g, i) === p) : -1;
        const incoming = source >= 0 ? g.hands[source].length : Math.min(...g.hands.filter((_, i) => i !== p).map(h => h.length));
        value += (hand.length - 1 - incoming) * 5;
      }
      return value;
    };
    return play(options.map(id => [worth(id), id]).sort((a, b) => b[0] - a[0])[0][1]);
  }

  // Saved matches are checked in full before they are used.
  function valid(g, players) {
    const seat = n => whole(n, 0, players - 1), maybe = (x, ok) => x === null || ok(x);
    if (!g || !Array.isArray(g.hands) || g.hands.length !== players || !whole(players, 2, MAX)) return false;
    const piles = [...g.hands, g.deck, g.pile];
    if (!piles.every(Array.isArray) || !g.pile.length) return false;
    const all = piles.flat();
    return all.length === 108 && new Set(all).size === 108 && all.every(id => whole(id, 0, 107)) &&
      Array.isArray(g.scores) && g.scores.length === players && g.scores.every(n => whole(n, 0, 1e6)) &&
      ["color","play","drawn","challenge","stack","round","over"].includes(g.phase) &&
      (g.rules === undefined || HANDS.includes(g.rules?.hand) && Object.keys(RULES).every(key => typeof g.rules[key] === typeof RULES[key])) &&
      (g.phase === "stack" ? rules(g).stack && whole(g.pending, 2, 108) : !g.pending) &&
      (g.phase === "color" ? g.color === null : whole(g.color, 0, 3)) && [1,-1].includes(g.dir) &&
      seat(g.current) && seat(g.dealer) && whole(g.target, 0, 1000) && whole(g.round, 1, 1e4) && whole(g.tick, 0, 1e7) &&
      maybe(g.exposed, n => seat(n) && g.hands[n].length === 1) && maybe(g.called, n => n === g.current) &&
      (g.phase === "drawn" ? g.hands[g.current].includes(g.drawn) : g.drawn === null) &&
      (g.phase === "challenge" ? seat(g.bluff?.from) && typeof g.bluff.guilty === "boolean" && whole(g.bluff.color, 0, 3) : g.bluff === null) &&
      maybe(g.shown, x => seat(x.to) && seat(x.from) && Array.isArray(x.cards) && x.cards.every(id => whole(id, 0, 107))) &&
      (["round","over"].includes(g.phase) ? seat(g.result?.winner) && whole(g.result.points, 0, 1e5) : g.result === null) &&
      !!g.event && seat(g.event.seat);
  }
  return { cards, colors, faces, label, MAX, RULES, HANDS, rules, create, apply, playable, jumps, mayKeep, fits, bluff, after, top, ai, valid };
})();
