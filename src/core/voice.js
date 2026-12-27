// The narrator, on the TV and the phones. A real recorded voice, so it sounds the same everywhere and works offline.
// tools/voice.py holds the words and records them into src/voice.
globalThis.GamesBoardVoice = (() => {
  // How many versions each moment of the Mafia story has.
  const story = { roles:2, night:3, hit:3, safe:2, quiet:2, day:3, vote:2, out:2, outmafia:2, outtown:2, tied:2, nobody:1, town:1, mafia:1, jester:1 };
  const guides = { "Codewords":"codewords", "Trivial Chase":"trivial-chase", "Oligopoly":"oligopoly", "The Road of Life":"road-of-life", "Risky Isles":"risky-isles",
    "Guess Which":"guess-which", "Battlefleet":"battlefleet", "You Know":"you-know", "Mafia":"mafia" };
  const said = {}; // the version each moment used last
  let audio = null, next = null, timer;
  // Phones have no volume settings of their own.
  const volume = () => typeof getVolume === "function" ? Math.min(1, getVolume("volume") * getVolume("effects") / 5000) : 1;
  // The music steps back while somebody speaks. Phones have no music.
  const hush = on => globalThis.GamesBoardMusic?.hush(on);
  function stop() {
    clearTimeout(timer);
    next = null;
    const old = audio;
    audio = null;
    if (!old) return;
    old.pause();
    hush(false);
    old.finished?.();
  }
  function play(clip, finished) {
    if (!volume()) return finished?.();
    const mine = audio = new Audio("src/voice/" + clip + ".mp3");
    mine.volume = volume();
    mine.finished = finished;
    hush(true);
    const over = () => {
      if (audio !== mine) return;
      audio = null;
      hush(false);
      finished?.();
      if (next) {
        const line = next;
        next = null;
        play(line);
      }
    };
    mine.onended = mine.onerror = over;
    // Nothing may be played before somebody has pressed a button.
    mine.play()?.catch(over);
  }
  // A line of the story. It never talks over itself: if a line is still being said, the newest one waits its turn.
  function say(moment, delay = 500) {
    if (!story[moment]) return;
    let k = Math.floor(Math.random() * story[moment]);
    if (story[moment] > 1 && k === said[moment]) k = (k + 1) % story[moment];
    said[moment] = k;
    const clip = moment + "-" + (k + 1);
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (audio) next = clip;
      else play(clip);
    }, delay);
  }
  // How to play, told out loud. `finished` runs when it ends or is stopped.
  function explain(title, finished) {
    stop();
    play("rules-" + guides[title], finished);
  }
  return { story, guides, say, explain, stop };
})();
