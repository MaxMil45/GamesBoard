// Background music: original tunes written out below as notes and played by small synthesised instruments.
// Nothing is downloaded. A tune is worked out once into a loop, so it costs next to nothing while a game runs.
globalThis.GamesBoardMusic = (() => {
  // chords: one a bar. notes: a bar holds 8 or 16 steps, where "-" holds the note before and "." rests.
  // A tune is either one sheet played `times` over, or parts put in order by `form`.
  // lead, comp, bass and drums name an instrument or a pattern from the lists further down. Several names share the
  // tune out between them in equal sections, so the band keeps changing. swing delays every second step.
  const songs = {
    // The library: the house band warming up a crowd.
    home: { bpm:110, swing:.1, lead:"organ brass vibes brass", comp:"wah clav", bass:"slap", drums:"funk", form:"A A B A", parts:{
      A:{ chords:"Dm7 G7 Dm7 G7 Dm7 G7 Bbmaj7 A7#9",
        notes:"D5 . F5 G5 . A5 - .|. G5 . F5 D5 - . .|D5 . F5 G5 . C6 - A5|- . G5 F5 . D5 . .|D5 . F5 G5 . A5 - .|. G5 . F5 D5 - . .|D5 - F5 - A5 - C6 -|A5 - - G5 E5 . C#5 ." },
      B:{ chords:"Gm7 C7 Fmaj7 Bbmaj7 Gm7 A7 Dm7 Dm7",
        notes:"Bb5 - - G5 - - D5 -|C5 - E5 G5 - . . .|A5 - - F5 - - C5 -|D5 - F5 A5 - . . .|Bb5 - A5 G5 - F5 G5 -|A5 - - C#5 - E5 G5 -|F5 - D5 . A4 . C5 .|D5 - . . . . A4 C5" } } },
    // Codewords: a secret agent, first on tiptoe and then in a fast car.
    0: { bpm:128, swing:.12, lead:"vibes twang", comp:"stab", bass:"spy", drums:"brushes surf", times:2,
      chords:"Em Em Am Em C B7 Em B7 Em Em Am Em C B7 Em Em",
      notes:". . . . B4 - E5 -|D#5 - E5 - . . . .|. . C5 - E5 - A5 -|G5 - F#5 - E5 - . .|. . E5 G5 - E5 C5 -|D#5 - F#5 - A5 - . .|G5 - . E5 - . B4 -|. . . . . . . .|. . . . B5 - A#5 -|B5 - E5 - . . . .|. . A5 - G5 - E5 -|G5 - B4 - . . . .|C5 - E5 - G5 - B5 -|A5 - F#5 - D#5 - . .|E5 - - - - . . .|. . . . . . . ." },
    // Trivial Chase: the studio band. While the teams think, only the `layer` is heard, in time with the rest.
    1: { bpm:116, lead:"brass brass organ brass", comp:"wah clav", bass:"slap", drums:"funk", form:"A A B A", parts:{
      A:{ chords:"Fm7 Fm7 Bb7 Bb7 Dbmaj7 Eb7 Fm7 C7#9",
        notes:"F5 . . F5 . . Ab5 . . . Bb5 - Ab5 . F5 .|. . . . C5 . Eb5 . F5 - - - . . . .|F5 . . F5 . . Ab5 . . . Bb5 - B5 . C6 .|. . . . Bb5 . Ab5 . F5 - - - . . . .|Ab5 - - F5 - - Db5 - F5 - Ab5 - C6 - - -|Bb5 - - G5 - - Eb5 - G5 - Bb5 - . . . .|C6 - Ab5 - F5 . Eb5 . F5 - - - . . . .|. . . . . . . . G5 . Bb5 . C6 . E5 ." },
      B:{ chords:"Dbmaj7 Eb7 Cm7 Fm7 Bbm7 C7 Fm7 Fm7",
        notes:"F5 - Ab5 - C6 - Ab5 -|G5 - Bb5 - - - Eb5 -|G5 - Bb5 - C6 - Bb5 -|Ab5 - - F5 - - . .|Db5 - F5 - Bb5 - Ab5 -|G5 - - E5 - - C5 -|F5 . Ab5 . C6 . Eb5 .|F5 - - - . . . ." } },
      layer:{ lead:"", comp:"arp", bass:"synth", drums:"tick", loud:.55 } },
    // The Gem Final: the lights go down and it all gets faster.
    "1 final": { bpm:134, lead:"synth brass", comp:"arp stab", bass:"synth", drums:"chase", times:2, loud:.85,
      chords:"Fm Fm Db Db Bbm Bbm C7 C7",
      notes:"F5 . . F5 . . F5 .|. . Ab5 . G5 . F5 .|F5 . . F5 . . F5 .|. . Ab5 . G5 . Eb5 .|Db5 . . F5 . . Bb5 .|. . Ab5 . F5 . Db5 .|E5 . . G5 . . Bb5 .|C6 - - - Bb5 . G5 ." },
    // Oligopoly: a big band pulling off the perfect heist.
    2: { bpm:138, swing:.24, lead:"piano mute brass piano", comp:"stab hits", bass:"walk", drums:"swing", form:"A A B A", parts:{
      A:{ chords:"Gm6 Gm6 Cm7 D7 Gm6 Eb7 D7#9 Gm6",
        notes:"G4 Bb4 . D5 . . C#5 D5|. . Bb4 - G4 - . .|G4 C5 . Eb5 . . D5 Eb5|. . C5 - A4 - . .|G4 Bb4 . D5 . . G5 -|- F5 Eb5 - Db5 - Bb4 -|A4 - C5 - F5 - D5 -|G4 . . G5 . . . ." },
      B:{ chords:"Cm7 F7 Bbmaj7 Ebmaj7 Am7b5 D7 Gm6 D7",
        notes:"Eb5 - - C5 - - G5 -|F5 - Eb5 - C5 - A4 -|D5 - - Bb4 - - F5 -|G5 - F5 - D5 - Bb4 -|C5 - Eb5 - A5 - G5 -|F#5 - - - D5 - C5 -|Bb4 - D5 - G5 - Bb5 -|A5 - F#5 - D5 . . ." } } },
    // The Road of Life: windows down, open country.
    3: { bpm:112, lead:"whistle banjo", comp:"strum", bass:"two", drums:"train", times:2,
      chords:"G G C G Em C D D G B7 C Cm G D G G",
      notes:"D5 - B4 D5 - E5 D5 -|B4 - - . G4 A4 B4 -|C5 - E5 G5 - E5 C5 -|D5 - - - - . . .|E5 - G5 B5 - A5 G5 -|E5 - G5 - C5 - E5 -|D5 - E5 F#5 - E5 D5 -|A4 - - - . . D5 -|G5 - F#5 G5 - A5 B5 -|A5 - F#5 - D#5 - . .|E5 - G5 C6 - B5 G5 -|Eb5 - G5 - - . . .|D5 - G5 B5 - A5 G5 -|F#5 - A5 - D5 - E5 F#5|G5 - - - - . . .|. . . . . . . ." },
    // Risky Isles: banners, drums and a long march.
    4: { bpm:96, lead:"horn brass", comp:"strings", bass:"march", drums:"march toms", times:2,
      chords:"Dm Dm Bb C Dm Gm A A Dm F Bb C Gm A Dm Dm",
      notes:"D4 - - A4 - - G4 F4|A4 - - - . . . .|Bb4 - - D5 - - C5 Bb4|G4 - C5 - - - . .|D5 - - A4 - - F4 A4|Bb4 - A4 - G4 - D4 -|E4 - - A4 - - C#5 -|E5 - - - . . . .|F5 - - D5 - - A4 D5|C5 - A4 - F4 - . .|D5 - - F5 - - D5 Bb4|E5 - - - C5 - . .|Bb4 - D5 - G5 - F5 E5|C#5 - E5 - A4 - . .|D5 - - - - - - .|. . . . . . . ." },
    // Guess Which: nosy neighbours who all own a trombone.
    5: { bpm:146, swing:.08, lead:"marimba brass", comp:"skank", bass:"walk", drums:"ska", times:2,
      chords:"F F Gm C7 F D7 Gm C7 Bb Bdim F D7 G7 C7 F F",
      notes:"C5 . F5 . A5 . F5 .|G#5 A5 . F5 . . . .|Bb5 . G5 . D5 . G5 .|E5 . . C5 . . . .|C5 . F5 . A5 . C6 .|F#5 . . A5 . . . .|D5 . G5 . Bb5 A5 G5 .|E5 . G5 . C5 . . .|D5 F5 Bb5 . F5 . D5 .|D5 F5 G#5 . F5 . . .|C5 F5 A5 . F5 . C5 .|C5 D5 F#5 . A5 . . .|B5 . G5 . F5 . D5 .|E5 . G5 . Bb5 . . .|A5 . F5 . C5 . F5 .|F5 . . . . . . ." },
    // Battlefleet: a shanty in deep water.
    6: { bpm:104, swing:.32, lead:"accordion whistle", comp:"stab strum", bass:"two", drums:"stomp", times:2,
      chords:"Am Am G G Am Am Em Am C G Am Em F G Am Am",
      notes:"A4 - A4 B4 C5 - A4 -|E5 - C5 - A4 - . .|G4 - G4 A4 B4 - G4 -|D5 - B4 - G4 - . .|A4 - A4 B4 C5 - D5 -|E5 - A5 - E5 - C5 -|B4 - D5 - G4 - B4 -|A4 - - - . . . .|G5 - E5 - C5 - E5 -|D5 - B4 - G4 - B4 -|C5 - A4 - E5 - C5 -|B4 - G4 - E4 - . .|F4 - A4 - C5 - F5 -|D5 - B4 - G4 - B4 -|A4 - - - - . . .|. . . . . . . ." },
    // You Know: a street party, with the cards coming down fast.
    7: { bpm:104, lead:"marimba brass whistle brass", comp:"montuno", bass:"tumbao", drums:"salsa", form:"A A B A", parts:{
      A:{ chords:"Am Dm E7 Am Am Dm E7 Am",
        notes:"A5 . . E5 . . A5 . . . G5 . E5 . . .|F5 . . D5 . . F5 . . . E5 . D5 . . .|E5 . . B4 . . E5 . . . G#5 . B5 . . .|A5 - - - . . . . . . E5 . G5 . G#5 .|A5 . . E5 . . A5 . . . C6 . A5 . . .|F5 . . D5 . . F5 . . . A5 . F5 . . .|E5 . G#5 . B5 . . G#5 . . E5 . D5 . . .|C5 . E5 . B4 . D5 . A4 - - - . . . ." },
      B:{ chords:"F G Em Am Dm E7 Am E7",
        notes:"A5 - - C6 - - A5 -|B5 - - G5 - - D5 -|G5 - - B5 - - G5 -|A5 - E5 - C5 - . .|F5 - - A5 - - F5 -|E5 - G#5 - B5 - - -|C6 . A5 . E5 . C5 .|B4 . E5 . G#5 . B5 ." } } },
    // Mafia: rain on the window, one lamp still lit.
    8: { bpm:80, swing:.22, lead:"mute horn", comp:"keys", bass:"walk", drums:"trip", times:2,
      chords:"Cm Cm Fm Cm Ab7 G7 Cm G7 Cm C7 Fm Fm Ab7 G7 Cm Cm",
      notes:". . G4 - C5 - D5 -|Eb5 - - D5 C5 - . .|. . Ab4 - C5 - F5 -|Eb5 - - - . . . .|. . C5 - Eb5 - Gb5 -|F5 - - D5 B4 - . .|C5 - - - - - . .|. . . . . . . .|. . G5 - Eb5 - C5 -|Bb4 - - C5 E5 - . .|F5 - - Eb5 C5 - Ab4 -|C5 - - - . . . .|. . Gb5 - Eb5 - C5 -|B4 - - D5 F5 - . .|C5 - - - - - . .|. . . . . . . ." },
  };
  // Writes out a tune in full: every bar's chord and notes.
  function sheet(song) {
    const parts = song.form ? song.form.split(" ").map(p => song.parts[p]) : Array(song.times || 1).fill(song);
    return { chords:parts.flatMap(p => p.chords.split(" ")), notes:parts.flatMap(p => p.notes.split("|")) };
  }

  const letters = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }, bend = mark => mark === "#" ? 1 : mark === "b" ? -1 : 0;
  const midi = name => { const [, l, m, o] = name.match(/^([A-G])([#b]?)(\d)$/); return letters[l] + bend(m) + 12 * (+o + 1); };
  const hertz = n => 440 * 2 ** ((n - 69) / 12);
  const shapes = { "":[0,4,7], m:[0,3,7], 7:[0,4,7,10], m7:[0,3,7,10], maj7:[0,4,7,11], m6:[0,3,7,9], 6:[0,4,7,9], m9:[0,3,10,14], dim:[0,3,6,9], m7b5:[0,3,6,10], "7#9":[0,4,10,15] };
  function chord(name) {
    const [, l, m, kind] = name.match(/^([A-G])([#b]?)(.*)$/), root = (letters[l] + bend(m) + 12) % 12;
    // The bass sits between E1 and D#2, and the chord is folded around middle C, so chords never leap about.
    return { bass:28 + (root - 4 + 12) % 12, steps:shapes[kind], notes:shapes[kind].map(s => 55 + (root + s - 7 + 24) % 12).sort((a, b) => a - b) };
  }

  const RATE = 32000;
  // Writes one song into an offline page of sound. `out` takes the dry sound, and `room` what should echo.
  // Returns a function that adds bar `k`, counting on through every repeat.
  function compose(ctx, song) {
    const step = 30 / song.bpm, { chords, notes } = sheet(song), bars = chords.map(chord), lines = notes.map(bar => bar.trim().split(/\s+/));
    const out = ctx.createGain(), room = ctx.createGain(), delay = ctx.createDelay(1), back = ctx.createGain(), soft = ctx.createBiquadFilter();
    // TV speakers lose the bottom, so the tune must not depend on it.
    const less = ctx.createBiquadFilter(), more = ctx.createBiquadFilter();
    less.type = "lowshelf"; less.frequency.value = 170; less.gain.value = -7;
    more.type = "highshelf"; more.frequency.value = 2600; more.gain.value = 6;
    out.connect(less).connect(more).connect(ctx.destination);
    room.gain.value = .2; delay.delayTime.value = step * 1.5; back.gain.value = .3; soft.type = "lowpass"; soft.frequency.value = 2200;
    room.connect(delay); delay.connect(soft); soft.connect(out); soft.connect(back); back.connect(delay);
    const hiss = ctx.createBuffer(1, RATE, RATE), data = hiss.getChannelData(0);
    let seed = 11;
    for (let i = 0; i < data.length; i++) data[i] = ((seed = seed * 16807 % 2147483647) / 2147483647) * 2 - 1;

    // One voice: a wave shaped by a quick rise, a fall over `fade` seconds, and a release when the note ends.
    // `cut` filters it, `to` slides that filter over `sweep` seconds, which is what makes a bass pop and a guitar say "wah".
    function voice(type, f, t, length, loud, { rise = .006, fade = 0, hold = .7, release = .08, cut = 0, to = 0, sweep = .08, q = 0, band = false, wobble = 0, pan = 0, wet = 1 } = {}) {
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
      if (cut) { const filter = ctx.createBiquadFilter();
        filter.type = band ? "bandpass" : "lowpass"; filter.frequency.setValueAtTime(cut, t); if (q) filter.Q.value = q;
        if (to) filter.frequency.setTargetAtTime(to, t, sweep);
        osc.connect(filter); from = filter; }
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
    function tom(t, f, loud = .3) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.setValueAtTime(f * 1.5, t); osc.frequency.exponentialRampToValueAtTime(f, t + .08);
      gain.gain.setValueAtTime(loud, t); gain.gain.exponentialRampToValueAtTime(.001, t + .26);
      osc.connect(gain).connect(out); osc.start(t); osc.stop(t + .28);
    }
    const thump = (t, loud = .5) => { kick(t, loud); puff(t, .012, loud * .3, 3000, "bandpass"); };
    const clap = (t, loud = .16) => [0, .012, .026].forEach((d, i) => puff(t + d, i === 2 ? .14 : .02, loud, 1300, "bandpass", -.1));
    const knock = (t, f, loud, pan) => voice("sine", f, t, .02, loud, { fade:.1, pan, wet:.6 });
    const snare = (t, loud = .22) => { puff(t, .13, loud, 1700, "bandpass"); voice("triangle", 190, t, .03, loud * .7, { fade:.08, wet:0 }); };
    const hat = (t, loud = .06, length = .04) => puff(t, length, loud, 7500, "highpass", .25);

    const leads = {
      organ:(f, t, n) => [[1, .085], [2, .05], [3, .035], [4, .018]].forEach(([k, loud]) => voice("sine", f * k, t, n * .92, loud, { rise:.008, hold:1, release:.05, wobble:.005 })),
      synth:(f, t, n) => [.994, 1.006].forEach((k, i) => voice("sawtooth", f * k, t, n * .9, .06, { fade:.5, cut:4200, to:900, sweep:.12, q:3, release:.1, pan:i ? .25 : -.25 })),
      twang:(f, t, n) => { voice("sawtooth", f / 2, t, n, .13, { fade:.9, cut:3200, to:1100, q:2, release:.15, wobble:.007 }); voice("triangle", f / 2, t, n, .1, { fade:.9, release:.15, wobble:.007 }); },
      banjo:(f, t, n) => { voice("sawtooth", f, t, n, .15, { fade:.32, cut:4800, to:1400, sweep:.05, release:.08 }); voice("triangle", f, t, n, .09, { fade:.35 }); },
      mute:(f, t, n) => { voice("sawtooth", f, t, n * .92, .17, { rise:.03, cut:1500, band:true, q:1.6, release:.09, wobble:.006 }); voice("triangle", f, t, n * .92, .05, { rise:.03, release:.09, wobble:.006 }); },
      vibes:(f, t, n) => { voice("sine", f, t, n, .2, { fade:1.3, release:.4 }); voice("sine", f * 4, t, .1, .035, { fade:.25 }); },
      marimba:(f, t, n) => { voice("sine", f, t, n, .28, { fade:.42, release:.2 }); voice("sine", f * 3.9, t, .06, .08, { fade:.1 }); },
      piano:(f, t, n) => { voice("triangle", f, t, n, .17, { fade:.9, release:.14, cut:3600 }); voice("sine", f * 2, t, n, .05, { fade:.5 }); },
      brass:(f, t, n) => { voice("sawtooth", f, t, n * .9, .075, { rise:.02, cut:2300, release:.09 }); voice("sawtooth", f * 1.005, t, n * .9, .06, { rise:.02, cut:1900, release:.09 }); },
      horn:(f, t, n) => { voice("sawtooth", f, t, n, .1, { rise:.05, cut:1050, release:.18, wobble:.004 }); voice("triangle", f, t, n, .09, { rise:.05, release:.18, wobble:.004 }); },
      whistle:(f, t, n) => { voice("sine", f, t, n, .105, { rise:.03, release:.12, wobble:.006 }); voice("triangle", f, t, n, .025, { rise:.03, release:.1 }); },
      accordion:(f, t, n) => [.996, 1.004].forEach((k, i) => voice("square", f * k, t, n * .94, .055, { rise:.025, cut:2400, release:.07, pan:i ? .2 : -.2 })),
    };
    const pluck = (n, t, length, loud, pan) => voice("triangle", hertz(n), t, length, loud, { fade:length * 1.6, release:.1, pan, cut:2600 });
    const all = (notes, t, length, loud, play = pluck) => notes.forEach((n, i) => play(n, t, length, loud, (i - 1.5) * .22));
    // Each pattern is given the bar's chord, its number, the start of any step, and one step's length.
    const wah = (n, t, length, loud, pan) => voice("sawtooth", hertz(n + 12), t, length, loud, { fade:.22, cut:700, to:2600, sweep:.05, band:true, q:3, release:.04, pan:pan * .5 - .25, wet:.4 });
    const clav = (n, t, length, loud, pan) => voice("square", hertz(n), t, length, loud, { fade:.16, cut:3600, to:900, sweep:.04, q:4, release:.03, pan:pan * .5 + .25, wet:.3 });
    const comps = {
      // The guitar scratches in between its chords.
      wah:(c, b, at, six) => { (b % 2 ? [2, 5, 10, 13] : [2, 6, 11]).forEach(k => all(c.notes.slice(1), six(k), step * .55, .085, wah)); [0, 4, 7, 8, 12, 15].forEach(k => puff(six(k), .025, .035, 2600, "bandpass", -.3)); },
      clav:(c, b, at, six) => [0, 3, 6, 7, 10, 13, 14].forEach((k, i) => clav(i % 3 === 2 ? c.notes[2] : c.notes[0] + (i % 2) * 12, six(k), step * .4, .05, 0)),
      arp:(c, b, at) => [0, 1, 2, 3, 4, 5, 6, 7].forEach(k => voice("triangle", hertz(c.notes[[0, 2, 1, 3, 2, 1, 3, 2][k] % c.notes.length] + 12), at(k), step * .5, k % 4 ? .03 : .05, { fade:.3, pan:k % 2 ? .4 : -.4, wet:1.6 })),
      hits:(c, b, at) => (b % 4 === 3 ? [1, 3, 4, 7] : [3, 7]).forEach(k => c.notes.forEach((n, i) => voice("sawtooth", hertz(n + 12), at(k), step * .5, .032, { rise:.012, cut:2600, release:.06, pan:(i - 1.5) * .25 }))),
      skank:(c, b, at) => [1, 3, 5, 7].forEach(k => { all(c.notes.map(n => n + 12), at(k), step * .35, .05); all(c.notes, at(k), step * .3, .035, (n, t, length, loud, pan) => voice("square", hertz(n), t, length, loud, { cut:2000, release:.03, pan })); }),
      montuno:(c, b, at, six) => [0, 2, 3, 5, 7, 8, 10, 11, 13, 15].forEach((k, i) => { const n = c.notes[[0, 1, 2, 1][i % 4] % c.notes.length] + 12; [n, n + 12].forEach(m => pluck(m, six(k), step * .5, i % 4 ? .045 : .065, .2)); }),
      keys:(c, b, at) => { all(c.notes, at(0), step * 3, .062); all(c.notes, at(b % 2 ? 5 : 3), step * 2, .045); },
      stab:(c, b, at) => { all(c.notes, at(3), step * .7, .06); all(c.notes, at(b % 2 ? 7 : 6), step * .6, .05); },
      stride:(c, b, at) => { all(c.notes, at(2), step * .9, .07); all(c.notes, at(6), step * .9, .07); },
      strum:(c, b, at) => [0,2,3,5,6].forEach((k, i) => c.notes.concat(c.notes[0] + 12).forEach((n, j) => pluck(n, at(k) + j * .012, step * 1.6, i ? .034 : .05, (j - 1.5) * .2))),
      strings:(c, b, at) => c.notes.forEach((n, i) => voice("sawtooth", hertz(n), at(0), step * 7.6, .034, { rise:.25, hold:1, cut:1100, release:.35, pan:(i - 1) * .4 })),
      pizz:(c, b, at) => [2,4,6].forEach((k, i) => pluck(c.notes[i % c.notes.length] + 12, at(k), step * .7, .075, i * .3 - .3)),
      bossa:(c, b, at) => (b % 2 ? [1,4,6] : [0,3,6]).forEach(k => all(c.notes, at(k), step * 1.2, .05)),
    };
    const low = (n, t, length, loud = .3) => { voice("triangle", hertz(n), t, length, loud, { fade:1.2, release:.06, cut:700, wet:0 }); voice("sine", hertz(n + 12), t, length, loud * .22, { fade:.5, wet:0 }); };
    const third = c => c.bass + c.steps[1], fifth = c => c.bass + (c.steps.includes(6) ? 6 : 7), seventh = c => c.bass + (c.steps.includes(11) ? 11 : c.steps.includes(9) ? 9 : 10);
    // The thumb hits low, and the finger pops an octave up.
    const slap = (n, t, length, loud = .3) => { voice("sawtooth", hertz(n), t, length, loud * .55, { fade:.5, cut:1900, to:320, sweep:.05, q:2, release:.03, wet:0 }); voice("sine", hertz(n), t, length, loud, { fade:.7, release:.03, wet:0 }); };
    const pop = (n, t, loud = .2) => { slap(n, t, step * .3, loud); puff(t, .015, loud * .35, 3200, "bandpass"); };
    const basses = {
      slap:(c, b, at, next, six) => {
        const n = c.bass + (c.bass < 32 ? 12 : 0);
        slap(n, six(0), step * 1.3); pop(n + 12, six(3)); slap(n, six(6), step * .6, .24);
        if (b % 2) { slap(n + seventh(c) - c.bass - 12, six(8), step * .5, .24); slap(n, six(10), step * .5, .26); pop(n + 12, six(11)); slap(next.bass + (next.bass < 32 ? 12 : 0) - 1, six(14), step * .8, .26); }
        else { pop(n + 12, six(7), .16); slap(n + 7, six(10), step * .7, .24); pop(n + seventh(c) - c.bass, six(13)); }
      },
      synth:(c, b, at, next, six) => { for (let k = 0; k < 16; k++) voice("sawtooth", hertz(c.bass + 12 + (k % 8 === 6 ? 12 : 0)), six(k), step * .38, k % 4 ? .1 : .17, { fade:.3, cut:k % 4 ? 700 : 1300, to:260, sweep:.06, q:4, release:.03, wet:0 }); voice("sine", hertz(c.bass + 12), at(0), step * 7.6, .12, { hold:1, wet:0 }); },
      // Always a little ahead: the last note already belongs to the next bar.
      tumbao:(c, b, at, next, six) => { low(fifth(c), six(6), step * 1.4); low(next.bass + 12, six(12), step * 2.6, .32); },
      walk:(c, b, at, next) => [c.bass, third(c), fifth(c), next.bass + (next.bass > c.bass ? -1 : 1)].forEach((n, i) => low(n + (n < 30 ? 12 : 0), at(i * 2), step * 1.8)),
      two:(c, b, at) => { low(c.bass + 12, at(0), step * 1.6); low(fifth(c), at(4), step * 1.6, .27); },
      spy:(c, b, at) => [0, 3, 7, 8, 9, 8, 7, 3].forEach((k, i) => low(c.bass + 12 + (c.steps[1] === 3 || ![3, 8].includes(k) ? k : k + 1), at(i), step * .8, i ? .2 : .28)),
      pulse:(c, b, at) => [0,1,2,3,4,5,6,7].forEach(i => low(c.bass + (i % 2 ? 12 : 0), at(i), step * .7, i % 2 ? .17 : .27)),
      march:(c, b, at) => [0,3,4,6].forEach(i => low(c.bass + 12, at(i), step * 1.1, i ? .24 : .34)),
      bossa:(c, b, at) => { low(c.bass + 12, at(0), step * 2.6); low(fifth(c), at(3), step, .22); low(fifth(c), at(4), step * 2.6, .28); low(c.bass + 12, at(7), step, .22); },
    };
    const drums = {
      funk:(b, at, six) => {
        (b % 2 ? [0, 3, 10] : [0, 6, 10, 11]).forEach(k => thump(six(k), k ? .34 : .46));
        [4, 12].forEach(k => { snare(six(k), .23); clap(six(k), .06); }); [7, 9, 15].forEach(k => snare(six(k), .035));
        for (let k = 0; k < 16; k++) if (k !== 14) hat(six(k), k % 4 === 2 ? .07 : k % 2 ? .026 : .045, .03);
        hat(six(14), .06, .13);
        if (b % 8 === 7) [12, 13, 14, 15].forEach((k, i) => tom(six(k), [190, 160, 130, 100][i], .26));
      },
      // Thinking time: a clock, a heartbeat and very little else.
      tick:(b, at, six) => { [0, 4, 8, 12].forEach(k => knock(six(k), k % 8 ? 1500 : 1900, .06, k % 8 ? .3 : -.3)); [2, 6, 10, 14].forEach(k => hat(six(k), .03)); [0, 3].forEach(k => kick(six(k), k ? .2 : .32)); if (b % 4 === 3) clap(six(12), .07); },
      chase:(b, at, six) => { [0, 4, 8, 12].forEach(k => thump(six(k), .42)); [4, 12].forEach(k => clap(six(k), .15)); for (let k = 0; k < 16; k++) hat(six(k), k % 4 === 2 ? .08 : .03, k % 4 === 2 ? .07 : .03); if (b % 4 === 3) for (let k = 8; k < 16; k++) snare(six(k), .02 + (k - 8) * .018); },
      surf:(b, at, six) => { [0, 5].forEach(i => thump(at(i), .4)); [2, 3, 6].forEach(i => snare(at(i), i === 3 ? .13 : .2)); for (let i = 0; i < 8; i++) hat(at(i), .055, .05); if (b % 8 === 7) [8, 10, 12, 14].forEach((k, i) => tom(six(k), 200 - i * 30, .3)); },
      swing:(b, at, six) => { [0, 2, 3, 4, 6, 7].forEach(i => puff(at(i), i % 4 === 2 ? .16 : .11, i % 4 === 2 ? .06 : .04, 6500, "highpass", .25)); [2, 6].forEach(i => { hat(at(i), .06, .03); snare(at(i), .09); }); [0, 4].forEach(i => kick(at(i), .24)); if (b % 4 === 3) { snare(at(5), .12); thump(at(7), .3); } if (b % 8 === 7) [4, 5, 6].forEach((i, k) => tom(at(i), 170 - k * 30, .26)); },
      ska:(b, at, six) => { [0, 4].forEach(i => thump(at(i), .3)); [2, 6].forEach(i => { snare(at(i), .17); thump(at(i), .25); }); [1, 3, 5, 7].forEach(i => hat(at(i), .06, .06)); if (b % 8 === 7) for (let k = 12; k < 16; k++) snare(six(k), .1 + (k - 12) * .03); },
      salsa:(b, at, six) => {
        (b % 2 ? [4, 8] : [0, 6, 12]).forEach(k => knock(six(k), 2300, .09, -.35));
        [[2, 330], [6, 330], [8, 220], [10, 330], [12, 330], [14, 220], [15, 220]].forEach(([k, f]) => tom(six(k), f, .13));
        for (let k = 0; k < 16; k++) hat(six(k), k % 4 ? .022 : .045, .04);
        [0, 4, 8, 12].forEach(k => kick(six(k), .28)); [4, 12].forEach(k => clap(six(k), .05));
      },
      toms:(b, at, six) => { [0, 4].forEach(i => thump(at(i), .5)); [0, 3, 6, 8, 11, 14].forEach((k, i) => tom(six(k), [90, 120, 150][i % 3], .32)); [4, 12].forEach(k => snare(six(k), .16)); if (b % 4 === 3) for (let k = 8; k < 16; k++) snare(six(k), .04 + (k - 8) * .016); },
      trip:(b, at, six) => { [0, 7, 10].forEach(k => thump(six(k), k ? .26 : .4)); [4, 12].forEach(k => snare(six(k), .15)); for (let i = 0; i < 8; i++) puff(at(i), .06, i % 2 ? .02 : .04, 6000, "highpass", .2); if (b % 4 === 3) snare(six(15), .06); },
      brushes:(b, at) => { [0,2,3,4,6,7].forEach(i => puff(at(i), .07, i % 4 === 2 ? .085 : .045, 4800, "bandpass", .2)); [2,6].forEach(i => puff(at(i), .16, .06, 2300, "bandpass", -.2)); kick(at(0), .16); },
      disco:(b, at) => { [0,2,4,6].forEach(i => kick(at(i), .34)); [2,6].forEach(i => snare(at(i), .15)); [1,3,5,7].forEach(i => hat(at(i), .075, .07)); },
      train:(b, at) => { for (let i = 0; i < 8; i++) puff(at(i), .05, i % 4 === 2 ? .15 : .05, 2600, "bandpass"); [0,4].forEach(i => kick(at(i), .3)); },
      march:(b, at) => { [0,4].forEach(i => kick(at(i), .5)); [2,3,6].forEach(i => snare(at(i), .13)); if (b % 4 === 3) for (let i = 0; i < 6; i++) snare(at(6) + i * step / 3, .05 + i * .018); },
      clicks:(b, at) => { [2,6].forEach(i => { voice("sine", 1650, at(i), .02, .09, { fade:.05 }); }); [0,3,4,7].forEach(i => hat(at(i), .035)); kick(at(0), .2); },
      stomp:(b, at) => { [0,4].forEach(i => { kick(at(i), .48); puff(at(i), .06, .09, 500, "bandpass"); }); [2,6].forEach(i => puff(at(i), .09, .2, 1500, "bandpass")); },
      shaker:(b, at) => { for (let i = 0; i < 8; i++) hat(at(i), i % 2 ? .035 : .06, .05); [0,3,6].forEach(i => voice("sine", b % 2 ? 1250 : 1000, at(i), .02, .06, { fade:.06, pan:-.35 })); [0,4].forEach(i => kick(at(i), .26)); },
    };
    // Which of several players has bar `b`.
    const turn = (names, b) => { const list = names.split(" "); return list[Math.floor(b * list.length / bars.length)]; };
    return (b, start) => {
      const c = bars[b], late = i => i % 2 ? song.swing || 0 : 0;
      const at = i => start + (i + late(i)) * step, six = k => start + (k + late(k)) * step / 2;
      basses[turn(song.bass, b)](c, b, at, bars[(b + 1) % bars.length], six);
      comps[turn(song.comp, b)](c, b, at, six);
      drums[turn(song.drums, b)](b, at, six);
      if (!song.lead) return;
      const line = lines[b], fine = line.length === 16, one = fine ? step / 2 : step;
      line.forEach((note, i) => {
        if (note === "-" || note === ".") return;
        let n = 1;
        while (line[i + n] === "-") n++;
        leads[turn(song.lead, b)](hertz(midi(note)), (fine ? six : at)(i), one * n * .96);
      });
    };
  }

  const seconds = song => sheet(song).chords.length * 240 / song.bpm;
  // The last two bars are played first and then the whole tune, which alone is repeated,
  // so its first notes sit over the echo of its last.
  const LEAD_IN = 2;
  async function record(song) {
    const bars = sheet(song).chords.length, bar = 240 / song.bpm, ctx = new OfflineAudioContext(2, Math.ceil(RATE * (bars + LEAD_IN) * bar), RATE);
    const play = compose(ctx, song), add = k => play((k + bars - LEAD_IN) % bars, k * bar);
    // Bars are added just before they sound. Hundreds of notes waiting their turn would make this ten times slower.
    add(0);
    for (let k = 1; k < bars + LEAD_IN; k++) ctx.suspend(k * bar - .05).then(() => { add(k); ctx.resume(); });
    const page = await ctx.startRendering();
    // Every tune ends up equally loud, whatever its instruments. The sharpest drum hits are rounded off, not cut.
    let sum = 0;
    for (const side of [0, 1]) for (const v of page.getChannelData(side)) sum += v * v;
    const gain = .12 / Math.sqrt(sum / page.length / 2), knee = .55, room = .4;
    for (const side of [0, 1]) {
      const wave = page.getChannelData(side);
      for (let i = 0; i < wave.length; i++) {
        const v = wave[i] * gain, over = Math.abs(v) - knee;
        wave[i] = over > 0 ? Math.sign(v) * (knee + room * Math.tanh(over / room)) : v;
      }
    }
    return { page, level:song.loud || 1, from:LEAD_IN * bar, length:bars * bar };
  }

  // Finished recordings of the game on the TV, and what is sounding now.
  const pages = new Map();
  let playing = null, wanted = null, thinking = false, quiet = 1, master = null;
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
    // Only one game's recordings are kept, because a minute of sound is a lot of memory.
    for (const kept of pages.keys()) if (kept.split(" ")[0] !== name.split(" ")[0]) pages.delete(kept);
    const page = async (key, song) => { if (!pages.has(key)) pages.set(key, await record(song)); return pages.get(key); };
    let made;
    try { made = await page(name, songs[name]); }
    catch { return; } // a machine that cannot do this simply has no music
    if (wanted !== name) return;
    const ctx = (audioContext ||= new AudioContext());
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    }
    const old = playing, begin = ctx.currentTime + (old ? .5 : .05);
    if (old) for (const { source, gain } of old.voices) {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, .35);
      source.stop(ctx.currentTime + 2);
    }
    const now = playing = { name, voices:[] };
    // Everything that belongs to one tune runs on the same clock, so a layer that is ready later still falls in step.
    const join = ({ page, level, from, length }, layer) => {
      const source = ctx.createBufferSource(), gain = ctx.createGain(), start = Math.max(begin, ctx.currentTime + .05);
      source.buffer = page;
      source.loop = true;
      source.loopStart = from;
      source.loopEnd = from + length;
      gain.gain.value = 0;
      source.connect(gain).connect(master);
      source.start(start, from + (start - begin) % length);
      now.voices.push({ source, gain, level, layer, start });
      blend();
    };
    join(made, false);
    level(.1);
    const { layer } = songs[name];
    if (layer) page(name + " layer", { ...songs[name], ...layer }).then(more => { if (playing === now) join(more, true); }).catch(() => {});
  }
  // While the teams think, the band drops out and leaves its quiet layer playing.
  function blend() {
    if (!playing) return;
    const quietly = thinking && playing.voices.length > 1;
    for (const v of playing.voices) {
      const to = v.layer === quietly ? v.level : 0;
      if (v.to === to) continue;
      v.to = to;
      v.gain.gain.cancelScheduledValues(audioContext.currentTime);
      v.gain.gain.setTargetAtTime(to, Math.max(v.start, audioContext.currentTime), .22);
    }
  }
  // Steps back while somebody is speaking.
  function hush(on) {
    quiet = on ? .3 : 1;
    level(.2);
  }
  // The page never has to say what it shows: the tune follows it.
  function follow() {
    if (typeof game !== "number") return;
    const show = game === 1 && typeof s === "object" ? s?.match : null, final = Boolean(show?.plan) && show.plan[show.round] === "final" && show.phase !== "over";
    const think = Boolean(show?.plan) && ["choose", "stake", "play"].includes(show.phase);
    if (think !== thinking) { thinking = think; blend(); }
    tune(final ? "1 final" : songs[game] ? String(game) : "home");
  }
  if (typeof document !== "undefined") {
    setInterval(follow, 300);
    document.addEventListener("visibilitychange", () => level(.1));
  }
  return { songs, record, seconds, hush, follow, level, get layers() { return playing?.voices.length ?? 0; }, get thinking() { return thinking; }, get playing() { return playing?.name ?? null; } };
})();
