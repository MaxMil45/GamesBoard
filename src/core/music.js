// Background music: ten original tunes written out below as notes and played by small synthesised instruments.
// Nothing is downloaded. A tune is worked out once into a loop, so it costs next to nothing while a game runs.
globalThis.GamesBoardMusic = (() => {
  // chords: one a bar. lead: eight steps a bar, where "-" holds the note before and "." rests.
  // swing delays every second step. The parts name an instrument or a pattern from the lists further down.
  const songs = {
    home: { bpm:112, swing:.3, lead:"vibes", comp:"keys", bass:"walk", drums:"brushes",
      chords:"Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7 Fmaj7 Fm6 Em7 A7 Dm7 G7 C6 G7",
      notes:"E5 - G5 . B5 - A5 G5|E5 - C5 . . . . .|D5 - F5 . A5 - G5 F5|D5 - B4 . . . G4 A4|B4 - D5 . G5 - F#5 G5|C#5 - E5 . . . G5 -|F5 - E5 D5 A4 - C5 -|B4 - - . . . . .|A5 - . A5 G5 - E5 -|F5 - D5 . C5 - . .|G5 - . G5 E5 - D5 -|E5 - C#5 . A4 - . .|D5 E5 F5 A5 - G5 F5 -|D5 - B4 . D5 - F5 -|E5 - C5 . G4 - A4 -|B4 - G4 - . . . ." },
    // Codewords: a secret agent tiptoeing down a corridor.
    0: { bpm:116, swing:.24, lead:"vibes", comp:"stab", bass:"spy", drums:"brushes",
      chords:"Em Em Am Em C B7 Em B7 Em Em Am Em C B7 Em Em",
      notes:". . . . B4 - E5 -|D#5 - E5 - . . . .|. . C5 - E5 - A5 -|G5 - F#5 - E5 - . .|. . E5 G5 - E5 C5 -|D#5 - F#5 - A5 - . .|G5 - . E5 - . B4 -|. . . . . . . .|. . . . B5 - A#5 -|B5 - E5 - . . . .|. . A5 - G5 - E5 -|G5 - B4 - . . . .|C5 - E5 - G5 - B5 -|A5 - F#5 - D#5 - . .|E5 - - - - . . .|. . . . . . . ." },
    // Trivial Chase: a bright studio with the clock running.
    1: { bpm:120, lead:"brass", comp:"stab", bass:"pulse", drums:"disco",
      chords:"Fm Fm Db Eb Fm Fm Bbm C7 Fm Fm Db Eb Ab Eb Bbm C7",
      notes:"F5 . . C5 . . Eb5 -|F5 . . . . . . .|Ab5 . . F5 . . Eb5 -|Bb4 - Eb5 - . . . .|F5 . . C5 . . Eb5 -|F5 - Ab5 - G5 - F5 -|Db5 . F5 . Bb5 . Ab5 .|G5 - E5 - . . . .|C5 . F5 . Ab5 . G5 F5|C5 . . . . . . .|Db5 . F5 . Ab5 . G5 F5|Eb5 - G5 - . . . .|C6 . . Ab5 . . Eb5 -|Bb5 . . G5 . . Eb5 -|Db5 - F5 - Bb5 - Ab5 -|G5 - - - . . . ." },
    // Oligopoly: a stride piano in a very grand lobby.
    2: { bpm:126, swing:.2, lead:"piano", comp:"stride", bass:"two", drums:"brushes",
      chords:"C C G7 G7 C A7 D7 G7 C C7 F Fm6 C A7 G7 C",
      notes:"G4 A#4 B4 E5 - C5 E5 -|G5 - E5 C5 - . . .|G4 A#4 B4 F5 - D5 F5 -|A5 - F5 D5 - . . .|G4 A#4 B4 E5 - C5 E5 -|G5 - A5 C#5 - E5 - .|F#5 - D5 A4 - C5 D5 -|B4 - D5 G4 - . . .|E5 F5 F#5 G5 - E5 C5 -|A#5 - G5 E5 - . . .|A5 - F5 C5 - A5 C6 -|Ab5 - F5 D5 - . . .|G5 - E5 C5 - G5 E5 -|C#5 - E5 G5 - . . .|F5 E5 D5 B4 - G4 B4 -|C5 - G5 - C6 - . ." },
    // The Road of Life: windows down, open country.
    3: { bpm:108, lead:"whistle", comp:"strum", bass:"two", drums:"train",
      chords:"G G C G Em C D D G B7 C Cm G D G G",
      notes:"D5 - B4 D5 - E5 D5 -|B4 - - . G4 A4 B4 -|C5 - E5 G5 - E5 C5 -|D5 - - - - . . .|E5 - G5 B5 - A5 G5 -|E5 - G5 - C5 - E5 -|D5 - E5 F#5 - E5 D5 -|A4 - - - . . D5 -|G5 - F#5 G5 - A5 B5 -|A5 - F#5 - D#5 - . .|E5 - G5 C6 - B5 G5 -|Eb5 - G5 - - . . .|D5 - G5 B5 - A5 G5 -|F#5 - A5 - D5 - E5 F#5|G5 - - - - . . .|. . . . . . . ." },
    // Risky Isles: banners, drums and a long march.
    4: { bpm:92, lead:"horn", comp:"strings", bass:"march", drums:"march",
      chords:"Dm Dm Bb C Dm Gm A A Dm F Bb C Gm A Dm Dm",
      notes:"D4 - - A4 - - G4 F4|A4 - - - . . . .|Bb4 - - D5 - - C5 Bb4|G4 - C5 - - - . .|D5 - - A4 - - F4 A4|Bb4 - A4 - G4 - D4 -|E4 - - A4 - - C#5 -|E5 - - - . . . .|F5 - - D5 - - A4 D5|C5 - A4 - F4 - . .|D5 - - F5 - - D5 Bb4|E5 - - - C5 - . .|Bb4 - D5 - G5 - F5 E5|C#5 - E5 - A4 - . .|D5 - - - - - - .|. . . . . . . ." },
    // Guess Which: nosy neighbours on tiptoe.
    5: { bpm:120, swing:.16, lead:"marimba", comp:"pizz", bass:"two", drums:"clicks",
      chords:"F F Gm C7 F D7 Gm C7 Bb Bdim F D7 G7 C7 F F",
      notes:"C5 . F5 . A5 . F5 .|G#5 A5 . F5 . . . .|Bb5 . G5 . D5 . G5 .|E5 . . C5 . . . .|C5 . F5 . A5 . C6 .|F#5 . . A5 . . . .|D5 . G5 . Bb5 A5 G5 .|E5 . G5 . C5 . . .|D5 F5 Bb5 . F5 . D5 .|D5 F5 G#5 . F5 . . .|C5 F5 A5 . F5 . C5 .|C5 D5 F#5 . A5 . . .|B5 . G5 . F5 . D5 .|E5 . G5 . Bb5 . . .|A5 . F5 . C5 . F5 .|F5 . . . . . . ." },
    // Battlefleet: a shanty in deep water.
    6: { bpm:100, swing:.32, lead:"accordion", comp:"stab", bass:"two", drums:"stomp",
      chords:"Am Am G G Am Am Em Am C G Am Em F G Am Am",
      notes:"A4 - A4 B4 C5 - A4 -|E5 - C5 - A4 - . .|G4 - G4 A4 B4 - G4 -|D5 - B4 - G4 - . .|A4 - A4 B4 C5 - D5 -|E5 - A5 - E5 - C5 -|B4 - D5 - G4 - B4 -|A4 - - - . . . .|G5 - E5 - C5 - E5 -|D5 - B4 - G4 - B4 -|C5 - A4 - E5 - C5 -|B4 - G4 - E4 - . .|F4 - A4 - C5 - F5 -|D5 - B4 - G4 - B4 -|A4 - - - - . . .|. . . . . . . ." },
    // You Know: a beach bar with the cards coming down fast.
    7: { bpm:124, lead:"marimba", comp:"bossa", bass:"bossa", drums:"shaker",
      chords:"Dm9 G7 Cmaj7 A7 Dm9 G7 Cmaj7 C6 Fmaj7 Fm6 Em7 A7 Dm9 G7 C6 A7",
      notes:". F5 . A5 - . E5 -|. D5 . F5 - . B4 -|. E5 . G5 - . B4 -|C#5 - . E5 - . . .|. F5 . A5 - . C6 -|. B5 . A5 - . F5 -|G5 - . E5 - . D5 -|C5 - - . . . . .|. A5 . C6 - . A5 -|. Ab5 . F5 - . D5 -|. G5 . B5 - . G5 -|G5 - . E5 - . C#5 -|F5 . E5 . D5 . A4 .|B4 . D5 . F5 . A5 .|G5 - . E5 - . C5 -|. . . . . . . ." },
    // Mafia: rain on the window, one lamp still lit.
    8: { bpm:78, swing:.3, lead:"horn", comp:"keys", bass:"walk", drums:"brushes",
      chords:"Cm Cm Fm Cm Ab7 G7 Cm G7 Cm C7 Fm Fm Ab7 G7 Cm Cm",
      notes:". . G4 - C5 - D5 -|Eb5 - - D5 C5 - . .|. . Ab4 - C5 - F5 -|Eb5 - - - . . . .|. . C5 - Eb5 - Gb5 -|F5 - - D5 B4 - . .|C5 - - - - - . .|. . . . . . . .|. . G5 - Eb5 - C5 -|Bb4 - - C5 E5 - . .|F5 - - Eb5 C5 - Ab4 -|C5 - - - . . . .|. . Gb5 - Eb5 - C5 -|B4 - - D5 F5 - . .|C5 - - - - - . .|. . . . . . . ." },
  };

  const letters = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }, bend = mark => mark === "#" ? 1 : mark === "b" ? -1 : 0;
  const midi = name => { const [, l, m, o] = name.match(/^([A-G])([#b]?)(\d)$/); return letters[l] + bend(m) + 12 * (+o + 1); };
  const hertz = n => 440 * 2 ** ((n - 69) / 12);
  const shapes = { "":[0,4,7], m:[0,3,7], 7:[0,4,7,10], m7:[0,3,7,10], maj7:[0,4,7,11], m6:[0,3,7,9], 6:[0,4,7,9], m9:[0,3,10,14], dim:[0,3,6,9] };
  function chord(name) {
    const [, l, m, kind] = name.match(/^([A-G])([#b]?)(.*)$/), root = (letters[l] + bend(m) + 12) % 12;
    // The bass sits between E1 and D#2, and the chord is folded around middle C, so chords never leap about.
    return { bass:28 + (root - 4 + 12) % 12, steps:shapes[kind], notes:shapes[kind].map(s => 55 + (root + s - 7 + 24) % 12).sort((a, b) => a - b) };
  }

  const RATE = 32000;
  // Writes one song into an offline page of sound. `out` takes the dry sound, and `room` what should echo.
  // Returns a function that adds bar `k`, counting on through every repeat.
  function compose(ctx, song) {
    const step = 30 / song.bpm, bars = song.chords.split(" ").map(chord), lines = song.notes.split("|").map(bar => bar.trim().split(/\s+/));
    const out = ctx.createGain(), room = ctx.createGain(), delay = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter();
    out.connect(ctx.destination);
    room.gain.value = .2; delay.delayTime.value = step * 1.5; back.gain.value = .3; soft.type = "lowpass"; soft.frequency.value = 2200;
    room.connect(delay); delay.connect(soft); soft.connect(out); soft.connect(back); back.connect(delay);
    const hiss = ctx.createBuffer(1, RATE, RATE), data = hiss.getChannelData(0);
    let seed = 11;
    for (let i = 0; i < data.length; i++) data[i] = ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;

    // One voice: a wave shaped by a quick rise, a fall over `fade` seconds, and a release when the note ends.
    function voice(type, f, t, length, loud, { rise = .006, fade = 0, hold = .7, release = .08, cut = 0, wobble = 0, pan = 0, wet = 1 } = {}) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), side = ctx.createStereoPanner();
      osc.type = type;
      osc.frequency.value = f;
      if (wobble) {
        const lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 5.2; depth.gain.value = f * wobble;
        lfo.connect(depth).connect(osc.frequency); lfo.start(t); lfo.stop(t + length + release);
      }
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(loud, t + rise);
      if (fade) gain.gain.setTargetAtTime(0, t + rise, fade / 3);
      else gain.gain.setTargetAtTime(loud * hold, t + rise, .12);
      gain.gain.setTargetAtTime(0, t + length, release / 3);
      side.pan.value = pan;
      let from = osc;
      if (cut) { const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = cut; osc.connect(filter); from = filter; }
      from.connect(gain).connect(side).connect(out);
      if (wet) { const send = ctx.createGain(); send.gain.value = wet; side.connect(send).connect(room); }
      osc.start(t);
      osc.stop(t + length + release * 2 + .02);
    }
    function puff(t, length, loud, f, type = "highpass", pan = 0) {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), side = ctx.createStereoPanner();
      source.buffer = hiss;
      filter.type = type; filter.frequency.value = f; side.pan.value = pan;
      gain.gain.setValueAtTime(loud, t);
      gain.gain.exponentialRampToValueAtTime(.0005, t + length);
      source.connect(filter).connect(gain).connect(side).connect(out);
      source.start(t, (t * 7.3) % .5, length);
    }
    function kick(t, loud = .5) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.setValueAtTime(120, t); osc.frequency.exponentialRampToValueAtTime(42, t + .1);
      gain.gain.setValueAtTime(loud, t); gain.gain.exponentialRampToValueAtTime(.001, t + .22);
      osc.connect(gain).connect(out); osc.start(t); osc.stop(t + .24);
    }
    const snare = (t, loud = .22) => { puff(t, .13, loud, 1700, "bandpass"); voice("triangle", 190, t, .03, loud * .7, { fade:.08, wet:0 }); };
    const hat = (t, loud = .06, length = .04) => puff(t, length, loud, 7500, "highpass", .25);

    const leads = {
      vibes:(f, t, n) => { voice("sine", f, t, n, .2, { fade:1.3, release:.4 }); voice("sine", f * 4, t, .1, .035, { fade:.25 }); },
      marimba:(f, t, n) => { voice("sine", f, t, n, .28, { fade:.42, release:.2 }); voice("sine", f * 3.9, t, .06, .08, { fade:.1 }); },
      piano:(f, t, n) => { voice("triangle", f, t, n, .17, { fade:.9, release:.14, cut:3600 }); voice("sine", f * 2, t, n, .05, { fade:.5 }); },
      brass:(f, t, n) => { voice("sawtooth", f, t, n * .9, .075, { rise:.02, cut:2300, release:.09 }); voice("sawtooth", f * 1.005, t, n * .9, .06, { rise:.02, cut:1900, release:.09 }); },
      horn:(f, t, n) => { voice("sawtooth", f, t, n, .1, { rise:.05, cut:1050, release:.18, wobble:.004 }); voice("triangle", f, t, n, .09, { rise:.05, release:.18, wobble:.004 }); },
      whistle:(f, t, n) => { voice("sine", f, t, n, .17, { rise:.03, release:.12, wobble:.006 }); voice("triangle", f, t, n, .03, { rise:.03, release:.1 }); },
      accordion:(f, t, n) => [.996, 1.004].forEach((k, i) => voice("square", f * k, t, n * .94, .045, { rise:.025, cut:2400, release:.07, pan:i ? .2 : -.2 })),
    };
    const pluck = (n, t, length, loud, pan) => voice("triangle", hertz(n), t, length, loud, { fade:length * 1.6, release:.1, pan, cut:2600 });
    const all = (notes, t, length, loud, play = pluck) => notes.forEach((n, i) => play(n, t, length, loud, (i - 1.5) * .22));
    // Each pattern is given the bar's chord, its number, the start of any step, and one step's length.
    const comps = {
      keys:(c, b, at) => { all(c.notes, at(0), step * 3, .062); all(c.notes, at(b % 2 ? 5 : 3), step * 2, .045); },
      stab:(c, b, at) => { all(c.notes, at(3), step * .7, .06); all(c.notes, at(b % 2 ? 7 : 6), step * .6, .05); },
      stride:(c, b, at) => { all(c.notes, at(2), step * .9, .07); all(c.notes, at(6), step * .9, .07); },
      strum:(c, b, at) => [0,2,3,5,6].forEach((k, i) => c.notes.concat(c.notes[0] + 12).forEach((n, j) => pluck(n, at(k) + j * .012, step * 1.6, i ? .034 : .05, (j - 1.5) * .2))),
      strings:(c, b, at) => c.notes.forEach((n, i) => voice("sawtooth", hertz(n), at(0), step * 7.6, .034, { rise:.25, hold:1, cut:1100, release:.35, pan:(i - 1) * .4 })),
      pizz:(c, b, at) => [2,4,6].forEach((k, i) => pluck(c.notes[i % c.notes.length] + 12, at(k), step * .7, .075, i * .3 - .3)),
      bossa:(c, b, at) => (b % 2 ? [1,4,6] : [0,3,6]).forEach(k => all(c.notes, at(k), step * 1.2, .05)),
    };
    const low = (n, t, length, loud = .3) => { voice("triangle", hertz(n), t, length, loud, { fade:1.2, release:.06, cut:700, wet:0 }); voice("sine", hertz(n + 12), t, length, loud * .22, { fade:.5, wet:0 }); };
    const third = c => c.bass + c.steps[1], fifth = c => c.bass + c.steps[2] % 12;
    const basses = {
      walk:(c, b, at, next) => [c.bass, third(c), fifth(c), next.bass + (next.bass > c.bass ? -1 : 1)].forEach((n, i) => low(n + (n < 30 ? 12 : 0), at(i * 2), step * 1.8)),
      two:(c, b, at) => { low(c.bass + 12, at(0), step * 1.6); low(fifth(c), at(4), step * 1.6, .27); },
      spy:(c, b, at) => [0, 3, 7, 8, 9, 8, 7, 3].forEach((k, i) => low(c.bass + 12 + (c.steps[1] === 3 || ![3, 8].includes(k) ? k : k + 1), at(i), step * .8, i ? .2 : .28)),
      pulse:(c, b, at) => [0,1,2,3,4,5,6,7].forEach(i => low(c.bass + (i % 2 ? 12 : 0), at(i), step * .7, i % 2 ? .17 : .27)),
      march:(c, b, at) => [0,3,4,6].forEach(i => low(c.bass + 12, at(i), step * 1.1, i ? .24 : .34)),
      bossa:(c, b, at) => { low(c.bass + 12, at(0), step * 2.6); low(fifth(c), at(3), step, .22); low(fifth(c), at(4), step * 2.6, .28); low(c.bass + 12, at(7), step, .22); },
    };
    const drums = {
      brushes:(b, at) => { [0,2,3,4,6,7].forEach(i => puff(at(i), .07, i % 4 === 2 ? .085 : .045, 4800, "bandpass", .2)); [2,6].forEach(i => puff(at(i), .16, .06, 2300, "bandpass", -.2)); kick(at(0), .16); },
      disco:(b, at) => { [0,2,4,6].forEach(i => kick(at(i), .34)); [2,6].forEach(i => snare(at(i), .15)); [1,3,5,7].forEach(i => hat(at(i), .075, .07)); },
      train:(b, at) => { for (let i = 0; i < 8; i++) puff(at(i), .05, i % 4 === 2 ? .15 : .05, 2600, "bandpass"); [0,4].forEach(i => kick(at(i), .3)); },
      march:(b, at) => { [0,4].forEach(i => kick(at(i), .5)); [2,3,6].forEach(i => snare(at(i), .13)); if (b % 4 === 3) for (let i = 0; i < 6; i++) snare(at(6) + i * step / 3, .05 + i * .018); },
      clicks:(b, at) => { [2,6].forEach(i => { voice("sine", 1650, at(i), .02, .09, { fade:.05 }); }); [0,3,4,7].forEach(i => hat(at(i), .035)); kick(at(0), .2); },
      stomp:(b, at) => { [0,4].forEach(i => { kick(at(i), .48); puff(at(i), .06, .09, 500, "bandpass"); }); [2,6].forEach(i => puff(at(i), .09, .2, 1500, "bandpass")); },
      shaker:(b, at) => { for (let i = 0; i < 8; i++) hat(at(i), i % 2 ? .035 : .06, .05); [0,3,6].forEach(i => voice("sine", b % 2 ? 1250 : 1000, at(i), .02, .06, { fade:.06, pan:-.35 })); [0,4].forEach(i => kick(at(i), .26)); },
    };
    return k => {
      const b = k % bars.length, c = bars[b], start = k * 8 * step, at = i => start + (i + (i % 2 ? song.swing || 0 : 0)) * step;
      basses[song.bass](c, b, at, bars[(b + 1) % bars.length]);
      comps[song.comp](c, b, at);
      drums[song.drums](b, at);
      lines[b].forEach((note, i) => {
        if (note === "-" || note === ".") return;
        let n = 1;
        while (lines[b][i + n] === "-") n++;
        leads[song.lead](hertz(midi(note)), at(i), step * n * .96);
      });
    };
  }

  const seconds = song => song.chords.split(" ").length * 240 / song.bpm;
  // The tune is written twice and only the second time round is repeated, so its first notes sit over the echo of its last.
  async function record(name) {
    const song = songs[name], ctx = new OfflineAudioContext(2, Math.ceil(RATE * seconds(song) * 2), RATE);
    const add = compose(ctx, song), bars = song.chords.split(" ").length * 2, bar = 240 / song.bpm;
    // Bars are added just before they sound. Hundreds of notes waiting their turn would make this ten times slower.
    add(0);
    for (let k = 1; k < bars; k++) ctx.suspend(k * bar - .05).then(() => { add(k); ctx.resume(); });
    const page = await ctx.startRendering();
    // Every tune ends up equally loud, whatever its instruments.
    let sum = 0, peak = 0;
    for (const side of [0, 1]) for (const v of page.getChannelData(side)) { sum += v * v; peak = Math.max(peak, Math.abs(v)); }
    const level = Math.min(.13 / Math.sqrt(sum / page.length / 2), .95 / peak);
    return { page, level };
  }

  let ready = null, playing = null, wanted = null, quiet = 1, master = null;
  const loudness = () => document.hidden ? 0 : getVolume("volume") * getVolume("music") / 10000 * quiet;
  function level(time = .4) {
    if (!master) return;
    master.gain.cancelScheduledValues(audioContext.currentTime);
    master.gain.setTargetAtTime(loudness(), audioContext.currentTime, time);
  }
  // A browser tab needs a press first. The app window does not.
  const mayPlay = () => navigator.userActivation?.hasBeenActive || (typeof network === "object" && network?.app);
  // Starts, changes or leaves the tune alone, whichever the page on the TV calls for.
  async function tune(name) {
    if (!window.AudioContext || !mayPlay() || !loudness()) return level();
    level();
    if (wanted === name) return;
    wanted = name;
    if (ready?.name !== name) {
      try {
        const made = await record(name);
        ready = { name, ...made };
      } catch {
        return; // a machine that cannot do this simply has no music
      }
    }
    if (wanted !== name) return;
    const ctx = (audioContext ||= new AudioContext()), now = ctx.currentTime;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    }
    if (playing) {
      playing.gain.gain.setTargetAtTime(0, now, .35);
      playing.source.stop(now + 2);
    }
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = ready.page;
    source.loop = true;
    source.loopStart = ready.page.duration / 2;
    source.loopEnd = ready.page.duration;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setTargetAtTime(ready.level, now + (playing ? .5 : 0), .5);
    source.connect(gain).connect(master);
    source.start(now + (playing ? .5 : 0));
    playing = { name, source, gain };
    level(.1);
  }
  // Steps back while somebody is speaking.
  function hush(on) {
    quiet = on ? .3 : 1;
    level(.2);
  }
  // The page never has to say what it shows: the tune follows it.
  function follow() {
    if (typeof game === "number") tune(songs[game] ? String(game) : "home");
  }
  if (typeof document !== "undefined") {
    setInterval(follow, 700);
    document.addEventListener("visibilitychange", () => level(.1));
  }
  return { songs, record, seconds, hush, follow, level, get playing() { return playing?.name ?? null; } };
})();
