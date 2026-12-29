// Waits until the TV has used a phone's move.
// Playwright's waitForFunction looks only when the page draws, and its time limit keeps running while the
// page is busy. Drawing the first 3D table without a graphics card can take longer than that limit, so a move
// that was already played looked lost. This asks the TV directly and counts only the time the TV was free.
const pause = ms => new Promise(done => setTimeout(done, ms));

// seen(arg) runs on the TV page. act is the interrupted request, used to say what went wrong.
// limit is the free time the TV gets. stuck is the longest wait in all, for a TV that never comes back.
async function landed(tv, seen, arg, { act = null, limit = 15000, stuck = 120000, every = 200 } = {}) {
  const began = Date.now();
  let free = 0, slowest = 0, timer;
  const late = new Promise((_, fail) => {
    timer = setTimeout(() => fail(Error(`The TV page was too busy to tell whether the move arrived: ${stuck / 1000} s passed, and it was free for ${free / 1000} s of them`)), stuck);
  });
  const ask = async (what, value) => {
    const asked = Date.now();
    const answer = await Promise.race([tv.evaluate(what, value), late]);
    slowest = Math.max(slowest, Date.now() - asked);
    return answer;
  };
  try {
    while (!await ask(seen, arg)) {
      if (free >= limit) {
        const state = await ask(id => ({
          read: Array.isArray(s.seenActs) && s.seenActs.includes(id),
          step: s.step, phase: s.match?.phase, covered: GamesBoardCover.covered(),
        }), act ? act.body.seat + ":" + act.body.id : "");
        const why = typeof act?.body.id !== "string" ? "The move never appeared on the table"
          : state.read ? "The TV read the move but did not play it" : "The TV never read the move";
        throw Error(why + ": " + JSON.stringify({ ...state, move: act?.body, waited: Date.now() - began, slowestAnswer: slowest }));
      }
      await pause(every);
      free += every;
    }
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { landed };
