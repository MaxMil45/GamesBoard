const GamesBoardOrbit = (() => {
  const library = `Apple Bank Forest Bridge Moon Ring Plate Glass Cloud Watch Light Horse Torch Lake Button Castle Lion Piano Board Bell Snow Gate Pipe Spring Plant Star Wind Tower Window Fan Robot Dragon Doctor Orange Ice School Space Shell Crown Storm Diamond Mouse Key Rock Boat Pilot Train Match Heart Cake Knight Gold Wave Fire Palm River Book Bird King Hospital Queen Ball Bear Spider Anchor Coral Desert Echo Garden Island Jacket Kettle Lantern Market Meadow Needle Ocean Pocket Rocket Saddle Theatre Velvet Zebra
Airport Balloon Basket Beach Bee Bicycle Biscuit Blanket Bloom Bone Boot Bowl Brick Brush Camera Candle Carpet Cat Cave Chain Chair Cheese Cherry Chicken Chocolate Circle Clock Compass Cookie Cotton Crab Crane Crystal Cup Curtain Dance Dawn Deer Dinosaur Dog Dolphin Door Dream Drum Duck Dust Eagle Earth Egg Elephant Envelope Feather Ferry Field Fish Flag Flower Flute Fog Fork Fountain Fox Frog Fruit Ghost Giraffe Goat Goose Grass Guitar Hammer Hand Harbour Hat Hawk Hill Honey Horn House Ink Jungle Kite Ladder Lamp Leaf Lemon Letter Library Lighthouse Lock Magnet Mask Milk Mirror Monkey Mountain Music Night Nurse Nut Owl Paint Palace Panda Paper Park Peach Pearl Pen Penguin Pepper Petal Phone Picture Pine Pirate Pizza Plane Planet Plum Pond Pool Potato Prince Pumpkin Rabbit Rain Rainbow Road Roof Rose Sail Salt Sand Scarf Scissors Sea Seed Shark Sheep Ship Shoe Shop Silver Sky Snake Sock Spoon Square Stone Sun Sword Table Tiger Tomato Tree Turtle Umbrella Volcano Wall Water Wheel Whale Wing Wolf Wood Wool World
Acorn Arrow Artist Atlas Bakery Barrel Bat Belt Bench Bolt Bottle Box Butterfly Cabin Camel Camp Captain Carrot Chef Chess Circus Clay Cliff Coast Comet Concert Copper Corn Cow Cushion Daisy Dock Donkey Engine Fairy Farm Fence Flame Flood Flour Football Frost Galaxy Globe Grain Helmet Hero Honeycomb Hotel Iron Jam Jewel Judge Kangaroo Keyboard Lighthouse Lily Lime Lion Lobster Map Marble Maze Melon Microphone Mint Museum Necklace Nest Olive Orchard Otter Paddle Parrot Path Pear Pencil Pepper Pillow Pin Pipe Polar Post Puzzle Radio Railway Raven Reef Rope Ruby Salad Sandwich School Scooter Shadow Shield Shirt Skate Slide Smoke Soap Solar Soup Spider Spring Stamp Station Steam Steel Stick Straw Stream Sugar Suitcase Swan Tea Tent Ticket Toast Tractor Tunnel Valley Violin Volcano Waterfall Web Whale Woodworm Yacht`;
  function parse(text) {
    return [...new Map(text.trim().split(/[\s,]+/u)
      .filter(w => /^[\p{L}][\p{L}'’-]{0,13}$/u.test(w))
      .map(w => [w.toLowerCase(), w])).values()];
  }
  const source = parse(library);
  function deal(mode, pool, randomise, previous = []) {
    const [size, danger] = mode === 'easy' ? [12,1] : mode === 'expert' ? [20,4] : [16,3];
    const fresh = pool.filter(w => !previous.includes(w));
    const board = randomise(fresh.length >= size ? fresh : pool).slice(0,size);
    const roles = randomise(board);
    return {mode, board, targets: roles.slice(0,5), danger: roles.slice(5,5+danger),
      lastWord: null, used: [], peek: false, roundOver: false, dangerHit: false, pendingWord: null};
  }
  function status(state) {
    const hits = state.used.filter(w => state.targets.includes(w)).length;
    const misses = state.used.length - hits - Number(!!state.dangerHit);
    const done = hits >= 5 || misses >= 3 || state.dangerHit;
    return {hits, misses, done, points: hits*2 + (hits === 5 ? 3-misses : 0)};
  }
  function guess(state, w) {
    if (!state.board.includes(w) || state.used.includes(w) || state.peek || status(state).done) return false;
    state.lastWord = w;
    state.used.push(w);
    state.pendingWord = null;
    state.dangerHit = state.danger.includes(w);
    state.roundOver = status(state).done;
    return true;
  }
  function publicRisk(state) {
    const st = status(state);
    const unrevealed = Math.max(0, state.board.length - state.used.length);
    const dangerCount = state.dangerHit ? Math.max(0, state.danger.length - 1) : state.danger.length;
    const dangerPct = unrevealed > 0 ? Math.round((dangerCount * 100) / unrevealed) : 0;
    return {
      unrevealed,
      dangerCount,
      dangerPct,
      missesLeft: Math.max(0, 3 - st.misses),
      targetsLeft: Math.max(0, 5 - st.hits),
    };
  }
  function clueSummary(state) {
    return {
      targetsLeft: state.targets.filter(w => !state.used.includes(w)),
      dangerWords: state.danger.filter(w => !state.used.includes(w)),
    };
  }
  return {source, parse, deal, status, guess, publicRisk, clueSummary};
})();
globalThis.GamesBoardOrbit = GamesBoardOrbit;

function orbitSettings() {
  const saved = localStorage.getItem('gamesboard:orbit-pack');
  return row(btn(localStorage.getItem('gamesboard:confirm') ? 'Confirm guesses · On' : 'Confirm guesses · Off', () => {
    if (localStorage.getItem('gamesboard:confirm')) localStorage.removeItem('gamesboard:confirm');
    else localStorage.setItem('gamesboard:confirm','yes');
    intro(0);
  }) + btn(saved ? 'Use built-in words' : 'Custom words', () => {
    if (saved) localStorage.removeItem('gamesboard:orbit-pack');
    else {
      const text = prompt('Paste 20 or more different words, separated by commas or spaces. Maximum 14 letters each.');
      if (!text) return;
      const list = GamesBoardOrbit.parse(text);
      if (list.length < 20) return alert('Please include at least 20 unique, valid words.');
      localStorage.setItem('gamesboard:orbit-pack',list.slice(0,500).join(' '));
    }
    intro(0);
  }, 'tv-only'));
}

function words() {
  const orbit = GamesBoardOrbit;
  function newBoard() {
    const previous = (localStorage.getItem('gamesboard:last-words') || '').split(' ');
    Object.assign(s, orbit.deal(s.mode || wordMode, s.pack || orbit.source, shuffle, previous), {handoff: false});
    localStorage.setItem('gamesboard:last-words', s.board.join(' '));
  }
  if (!s.board) {
    const pack = orbit.parse(localStorage.getItem('gamesboard:orbit-pack') || '');
    if (pack.length >= 20) s.pack = pack;
    s.confirm = !!localStorage.getItem('gamesboard:confirm');
    newBoard();
  }
  function play() {
    actions = [];
    const {hits, misses, done, points} = orbit.status(s);
    score[turn] = points;
    const result = s.dangerHit ? 'Danger word!' : hits === 5 ? 'All found!' : 'Out of guesses';
    if (done && teams === 1) {
      end(result + ' · ' + hits + '/5 · ' + points + ' points</h2><p>Targets · ' +
          s.targets.map(partyText).join(', ') + '</p><p>Danger · ' +
          s.danger.map(partyText).join(', ') + '</p><h2>');
      return;
    }
    function reveal(word) {
      if (orbit.guess(s, word) && typeof sound === 'function') {
        sound(s.targets.includes(word) ? 'hit' : 'miss');
      }
      play();
    }
    const toolbar = done
      ? btn(turn + 1 < teams ? 'Next team' : 'See results', () => {
          if (turn + 1 < teams) {
            next();
            newBoard();
            play();
          } else finish();
        }, 'primary')
      : s.pendingWord
        ? btn('Confirm ' + partyText(s.pendingWord), () => {
            reveal(s.pendingWord);
          }, 'primary') + btn('Cancel', () => { s.pendingWord = null; play(); })
        : btn(s.peek ? 'Hide targets' : 'Show targets on TV', () => {
            if (s.peek) s.handoff = true;
            s.peek = !s.peek;
            play();
          }, 'tv-only');
    const risk = orbit.publicRisk(s);
    const clue = s.peek ? orbit.clueSummary(s) : null;
    const banner = s.peek
      ? '<div class="orbit-banner clue-view"><b>Clue-giver only (' + partyText(player()) +
        ') · Guessers look away!</b><span>✦ Targets (' + clue.targetsLeft.length + '): ' +
        clue.targetsLeft.map(partyText).join(', ') + '</span><span class="danger-note">× Avoid danger (' +
        clue.dangerWords.length + '): ' + clue.dangerWords.map(partyText).join(', ') + '</span></div>'
      : done
        ? (turn + 1 < teams
            ? '<div class="orbit-banner">Pass clue-giver role to <b>' + partyText(player((turn + 1) % teams)) +
              '</b> for the next board.</div>'
            : '')
        : s.pendingWord
          ? '<div class="orbit-banner warn">Confirm <b>' + partyText(s.pendingWord) + '</b>? · ' +
            risk.missesLeft + ' ' + (risk.missesLeft === 1 ? 'miss' : 'misses') + ' left · ' +
            risk.dangerCount + ' danger hidden (' + risk.dangerPct + '% blind risk)</div>'
          : !s.handoff && s.used.length === 0
            ? '<div class="orbit-banner">Clue-giver handoff (' + partyText(player()) +
              ') · Check your phone or tap Show targets on TV while guessers look away · ' +
              risk.dangerCount + ' danger hidden</div>'
            : '<div class="orbit-banner">Guessing open · ' + risk.targetsLeft + ' targets left · ' +
              risk.missesLeft + ' ' + (risk.missesLeft === 1 ? 'miss' : 'misses') + ' left · ' +
              risk.dangerCount + ' danger hidden (' + risk.dangerPct + '% blind risk)</div>';
    const cards = s.board.map(w => {
      const used = s.used.includes(w);
      const visible = used || done || s.peek;
      const role = s.targets.includes(w) ? 'target' : s.danger.includes(w) ? 'danger' : 'blank';
      const css = visible ? role + (used ? ' used' : '') : s.pendingWord === w ? 'pending' : '';
      return btn(partyText(w), () => {
        if (!s.confirm) return reveal(w);
        s.pendingWord = w;
        play();
      }, css + (s.lastWord === w ? ' reveal' : ''), used || done || s.peek || !!s.pendingWord);
    }).join('');
    draw('<div class="orbit">' + row('<b>' +
      (done ? result + ' · ' + points + ' points' : 'Found ' + hits + '/5 · Misses ' + misses + '/3') +
      '</b>' + toolbar) + banner + grid(s.board.length === 20 ? 5 : 4,cards) +
      '<small>' + (s.peek || done ? '✦ Target　 × Danger　 — Neutral' :
      'Give a spoken clue. Find five targets and avoid danger words.') + '</small></div>',
      done || s.peek || s.pendingWord ? 1 : 2);
  }
  play();
}
