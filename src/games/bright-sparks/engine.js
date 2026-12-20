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
  const hints = new Map(base.map((line,i) => [line,notes[i]]));
  for (const row of additional) {
    const fields = row.split('|');
    const explanation = fields.pop();
    hints.set(fields.join('|'),explanation);
  }

  function validate(rows, existing = []) {
    const key = text => text.toLowerCase().replace(/[\s?!.,]+/g,'');
    const seen = new Set(existing.map(row => key(row.split('|')[1])));
    const result = [];
    for (const row of rows) {
      if (typeof row !== 'string') continue;
      const fields = row.split('|').map(x => x.trim());
      if (fields.length !== 6 || fields.some((x,i) =>
          !key(x) || x.length > [28,120,42,42,42,42][i] || /[<>\r\n]/.test(x))) continue;
      if (new Set(fields.slice(2).map(key)).size !== 4 || seen.has(key(fields[1]))) continue;
      seen.add(key(fields[1]));
      result.push(fields.join('|'));
      if (result.length === 500) break;
    }
    return result;
  }
  const bank = validate([...hints.keys()]);
  // Editorial tiers, independent of question order. Imported packs are mixed.
  const warmUp = new Set(['Badminton','Pride','Romans','Japan','6','Neil Armstrong',
    'Oak','Green','British','High definition','Scanner','Frog','Rice','February','North-west']);
  const challenge = new Set(['Octopus','88','Saffron','Diurnal','Air pressure','Cannes',
    'John Williams','Serial','Robert Louis Stevenson','Edgar Allan Poe','Crescendo',
    '1500 metres','South Africa','Sicily','Ampere']);
  function level(line) {
    if (!hints.has(line)) return 1;
    const answer = line.split('|')[2];
    return warmUp.has(answer) ? 0 : challenge.has(answer) ? 2 : 1;
  }
  function deck(pack, history, count, randomise) {
    const recency = new Map(history.map((q,i) => [q,i]));
    const fresh = randomise(pack.filter(q => !recency.has(q)));
    const repeats = pack.filter(q => recency.has(q)).sort((a,b) => recency.get(b)-recency.get(a));
    return fresh.concat(repeats).slice(0,count).reverse();
  }
  function award(correct, risk) {
    return risk ? (correct ? 3 : -1) : Number(correct);
  }
  function rounds(pack, history, teams, randomise) {
    const sorted = deck(pack,history,teams*5,randomise).sort((a,b) => level(b)-level(a));
    // Shuffle each round independently so its first team never gets a fixed difficulty advantage.
    const out = [];
    for (let i = 0; i < sorted.length; i += teams) out.push(...randomise(sorted.slice(i,i+teams)));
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
    const byTeam = Array.from({length: Math.max(1, teamCount)}, () => ({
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
        const tc = t.byCat.get(e.category) || {asked: 0, correct: 0};
        tc.asked++;
        if (e.correct) tc.correct++;
        t.byCat.set(e.category, tc);
      }
      const c = byCategory.get(e.category) || {name: e.category, asked: 0, correct: 0};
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
          bestCategory = {name, asked: c.asked, correct: c.correct, accuracy: pct};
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
      .map(c => ({...c, accuracy: c.asked ? Math.round((c.correct * 100) / c.asked) : 0}))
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
  return {bank, hints, validate, deck, level, rounds, award, recordAnswer, summarizeStats};
})();
globalThis.GamesBoardQuiz = GamesBoardQuiz;

function partyText(value) {
  return String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function quizSettings() {
  return row(btn(localStorage.getItem('gamesboard:quick-quiz') ? 'Quick draw' : 'Choose categories', () => {
    if (localStorage.getItem('gamesboard:quick-quiz')) localStorage.removeItem('gamesboard:quick-quiz');
    else localStorage.setItem('gamesboard:quick-quiz','yes');
    intro(1);
  }) + btn(localStorage.getItem('gamesboard:timer') ? 'Timer · 20 seconds' : 'Timer · Off', () => {
    if (localStorage.getItem('gamesboard:timer')) localStorage.removeItem('gamesboard:timer');
    else localStorage.setItem('gamesboard:timer','yes');
    intro(1);
  }));
}

async function importQuestionPack(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 500000) throw Error('Choose a pack smaller than 500 KB.');
    const text = await file.text();
    let rows = text.split(/\r?\n/);
    if (/\.json$/i.test(file.name)) {
      const pack = JSON.parse(text);
      rows = (Array.isArray(pack) ? pack : pack.questions || []).map(item => {
        if (typeof item === 'string') return item;
        const options = item?.options || item?.choices;
        if (!Array.isArray(options)) return '';
        return [item.category,item.question,item.answer,...options.filter(x => x !== item.answer)].join('|');
      });
    }
    const valid = GamesBoardQuiz.validate(rows,GamesBoardQuiz.bank);
    if (!valid.length) throw Error('Include a category, new question, answer and three different wrong answers.');
    localStorage.setItem('gamesboard:trivia-pack',JSON.stringify(valid));
    openSettings();
  } catch (error) {
    const title = document.querySelector('.settings-overlay h2');
    if (title) title.textContent = error.message;
  }
}
function quiz() {
  const rules = GamesBoardQuiz;
  function stored(key) {
    try {
      const list = JSON.parse(localStorage.getItem('gamesboard:' + key));
      if (Array.isArray(list)) return list;
    } catch {}
    return [];
  }
  let history = stored('quiz-history');
  if (!s.quizDeck) {
    const extra = rules.validate(stored('trivia-pack'), rules.bank);
    s.quizDeck = rules.rounds([...rules.bank,...extra], history, teams, shuffle);
    s.timed = !!localStorage.getItem('gamesboard:timer');
    if (!localStorage.getItem('gamesboard:quick-quiz')) {
      // Keep the scheduled difficulty, with alternate topics outside the main deck.
      const reserve = [...rules.bank,...extra].filter(line => !s.quizDeck.includes(line));
      s.reserve = rules.deck(reserve,history,60,shuffle).reverse();
    }
  }

  function play() {
    actions = [];
    if (!s.currentLine) {
      s.currentLine = s.quizDeck.pop();
      if (s.reserve) {
        const level = rules.level(s.currentLine);
        const topics = new Map([[s.currentLine.split('|')[0], s.currentLine]]);
        for (const line of s.reserve) {
          const topic = line.split('|')[0];
          if (rules.level(line) === level && !topics.has(topic)) topics.set(topic,line);
          if (topics.size === 3) break;
        }
        if (topics.size > 1) s.topics = [...topics.values()];
      }
    }
    if (s.topics) {
      const number = Math.floor(s.step / teams) + 1;
      const options = s.topics.map(line => btn(partyText(line.split('|')[0]), () => {
        if (line !== s.currentLine) {
          s.reserve.splice(s.reserve.indexOf(line),1);
          s.reserve.push(s.currentLine);
          s.currentLine = line;
        }
        delete s.topics;
        play();
      })).join('');
      draw('<div class="sparks">'+quizDial(number)+'<div class="panel"><b class="spark-label">Round '+number+
        ' of 5</b><h2>Pick your category</h2><div class="topic-cards">'+options+'</div></div></div>');
      return;
    }
    if (!s.recorded) {
      s.recorded = true;
      history = [s.currentLine,...history.filter(line => line !== s.currentLine)].slice(0,500);
      try { localStorage.setItem('gamesboard:quiz-history',JSON.stringify(history)); } catch {}
    }
    const [category,question,right,...wrong] = s.currentLine.split('|');
    const round = Math.floor(s.step / teams) + 1;
    const title = '<div class="sparks">' + quizDial(round) + '<div class="panel"><b class="spark-label">' +
      partyText(category) + '　·　' + ['Warm-up','Standard','Challenge'][rules.level(s.currentLine)] +
      '　·　Round ' + round + '/5</b>';
    const close = '</div></div>';
    function wager(risk) {
      s.risk = risk;
      play();
    }
    if (round === 5 && s.risk === undefined && s.answered === undefined) {
      draw(title + '<h2>Final challenge</h2><p>Choose your stakes before seeing the question.</p>' +
        grid(2,btn('Safe · win 1', () => wager(false)) +
          btn('Risk · win 3 or lose 1', () => wager(true), 'primary',score[turn] < 1)) +
        (score[turn] ? '' : '<small>You need one star to risk a wager.</small>') + close);
      return;
    }
    if (s.answered !== undefined) {
      const hit = s.answered === right;
      const change = rules.award(hit,s.risk);
      draw(title + '<h2 class="' + (hit ? 'right' : 'wrong') + '">' +
        (s.answered === null ? 'Time up! ' : '') +
        (hit ? 'Correct! ' : 'Answer · ') + partyText(right) +
        (change ? '　' + (change > 0 ? '+' : '') + change + ' ★' : '') +
        '</h2><p>' + partyText(rules.hints.get(s.currentLine) || question) + '</p>' +
        btn('Continue', () => {
          for (const key of ['currentLine','currentOptions','answered','risk','deadline','recorded']) delete s[key];
          next();
          if (++s.step === teams * 5) {
            const summary = rules.summarizeStats(s.stats || [], teams);
            const teamLines = summary.teams.map((t, i) =>
              '<small>' + partyText(player(i)) + ' · ' + t.correct + '/' + t.asked + ' (' + t.accuracy + '%)' +
              (t.riskWon ? ' · Risk +3' : t.riskLost ? ' · Risk -1' : '') +
              (t.timedOut ? ' · ' + t.timedOut + ' timed out' : '') + '</small>'
            ).join('');
            const catLines = summary.categories.length
              ? '<small><b>Categories (' + summary.correct + '/' + summary.total + ' · ' + summary.accuracy + '%)</b> · ' +
                summary.categories.map(c => partyText(c.name) + ' ' + c.correct + '/' + c.asked + ' (' + c.accuracy + '%)').join(' · ') +
                '</small>'
              : '';
            const highlight = summary.strongest && summary.toughest
              ? '<small>Strongest: ' + partyText(summary.strongest.name) + ' (' + summary.strongest.accuracy + '%) · Toughest: ' +
                partyText(summary.toughest.name) + ' (' + summary.toughest.accuracy + '%)</small>'
              : '';
            finish(summary.total ? '<div class="spark-stats">' + teamLines + catLines + highlight + '</div>' : '');
          } else play();
        }, 'primary') + close);
      return;
    }
    s.currentOptions ||= shuffle([right,...wrong]);
    let timeout;
    function answer(value) {
      if (s.answered !== undefined) return;
      clearTimeout(timeout);
      s.answered = s.timed && Date.now() >= s.deadline ? null : value;
      const hit = s.answered === right;
      score[turn] += rules.award(hit,s.risk);
      s.stats ||= [];
      rules.recordAnswer(s.stats, turn, s.currentLine, hit, Boolean(s.risk), s.answered === null);
      if (typeof sound === 'function') sound(hit ? 'hit' : 'miss');
      play();
    }
    let clock = '';
    if (s.timed) {
      s.deadline ||= Date.now()+20000;
      clock = '<span class="spark-clock"></span>';
    }
    draw(title + clock + '<h2>' + partyText(question) + '</h2>' +
      grid(2,s.currentOptions.map(a => btn(partyText(a), () => answer(a))).join('')) +
      (s.risk ? '<b>★ Win three or lose one</b>' : '') + close);
    if (s.timed) {
      const counter = $.querySelector('.spark-clock');
      function tick() {
        if (!counter.isConnected) return;
        const remaining = s.deadline - Date.now();
        if (remaining <= 0) return answer(null);
        counter.textContent = Math.ceil(remaining / 1000) + ' s';
        timeout = setTimeout(tick, remaining % 1000 || 1000);
      }
      tick();
    }
  }
  play();
}
