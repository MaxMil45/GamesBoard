// "Oh, this is what happened." After a move the TV and every phone say it in words, and the next
// player waits until people have had time to read it. Then it says whose turn it is.
// The rules never see this: the match has already moved on, so a page that closes here loses nothing.
const GamesBoardBeat = (() => {
  const names = ["Relaxed", "Normal", "Quick"], thinking = [1.9, 1, .6];
  // How long a result stays up, then how long the handover to the next player takes.
  const results = { short:[1500, 900, 400], turn:[3000, 2000, 1000], big:[4600, 3200, 1800] }, handover = [1300, 850, 450];
  const about = ["Time to see what happened and laugh about it.", "A short look at each move.", "For people who know the game."];
  // A press that was already on its way when the news appeared must not wipe it out.
  const GRACE = 1000;
  const stored = () => localStorage.getItem("gamesboard:pace");
  const off = () => stored() === "off"; // the automatic checks play without the pauses
  const pace = () => ["0", "1", "2"].includes(stored()) ? Number(stored()) : 0;
  const choose = n => localStorage.setItem("gamesboard:pace", n % names.length);
  let now = null, timer, turnTimer, readyTimer;
  const holding = session => !!now && now.session === session;
  function stop() {
    clearTimeout(timer);
    clearTimeout(turnTimer);
    clearTimeout(readyTimer);
    now = null;
    document.querySelector(".beat")?.remove();
  }
  function finish() {
    const ended = now;
    stop();
    // A table that has been left, or has its result, has nothing more to say.
    if (ended && s === ended.session && !s.completed) ended.done();
  }
  const make = (tag, name, text = "") => Object.assign(document.createElement(tag), { className:name, textContent:text });
  // lines: what happened, newest last. next: who plays now and what they do, or nothing when the same person carries on.
  function card({ who, color, icon, lines, next, nextColor }) {
    const box = make("div", "beat-card"), told = make("div", "beat-told"), words = make("div", "beat-words");
    box.style.setProperty("--who", color || "#ffd98a");
    if (icon) told.append(make("i", "beat-icon", icon));
    if (who) words.append(make("small", "", who));
    for (const line of lines.slice(-3)) words.append(make("p", "", line));
    told.append(words);
    if (lines.length) box.append(told);
    if (next) {
      const turn = make("div", "beat-next");
      turn.style.setProperty("--who", nextColor || "#ffd98a");
      // Whoever is next is told by the badge they chose, as big as the news allows.
      const [, face, words] = next.match(/^(\p{Extended_Pictographic}) (.+)$/u) || [, "", next];
      if (face) turn.append(make("i", "beat-face", face));
      turn.append(make("span", "", "Next up"), make("b", "", words));
      box.append(turn);
    }
    return box;
  }
  // Starts the pause and returns true, or returns false when there is nothing to wait for.
  // size: "short" while the same person carries on, "turn" at the end of a turn, "big" for a moment to enjoy.
  function play({ session, size = "turn", done, ...news }) {
    stop();
    news.lines = (news.lines || []).filter(Boolean).map(line => String(line).replace(/[<>]/g, ""));
    if (off() || !news.lines.length) return false;
    const result = results[size][pace()], wait = result + (news.next ? handover[pace()] : 0);
    now = { session, done, news, at:performance.now(), wait, result, paused:false };
    const layer = make("div", "beat beat-" + size), box = card(news), foot = make("div", "beat-foot");
    layer.style.setProperty("--ms", wait + "ms");
    layer.setAttribute("role", "status");
    if (size !== "short") {
      const carry = make("button", "beat-carry", "Continue ▸"), hold = make("button", "beat-hold", "Pause");
      carry.onclick = () => { if (performance.now() - layer.shownAt > GRACE) finish(); };
      hold.onclick = () => {
        now.paused = !now.paused;
        layer.classList.toggle("paused", now.paused);
        hold.textContent = now.paused ? "Paused" : "Pause";
        clearTimeout(timer);
        clearTimeout(turnTimer);
        if (!now.paused) run(layer, now.left);
        else {
          now.left = Math.max(600, now.wait - performance.now() + now.at);
          if (typeof broadcast === "function") broadcast();
        }
      };
      foot.append(hold, carry);
      box.append(foot);
    }
    box.append(make("u", "beat-bar"));
    layer.shownAt = performance.now();
    layer.append(box);
    document.body.append(layer);
    run(layer, wait);
    // The game has just drawn itself and given a button the focus. A remote should land on Continue instead.
    if (size !== "short") readyTimer = setTimeout(() => layer.querySelector(".beat-carry")?.focus({ preventScroll:true }), 60);
    return true;
  }
  function run(layer, left) {
    now.at = performance.now() - now.wait + left;
    timer = setTimeout(finish, left);
    if (now.news.next) turnTimer = setTimeout(() => layer.classList.add("handing"), Math.max(0, left - now.wait + now.result));
  }
  // What a phone needs to tell the same story.
  const view = session => {
    if (!holding(session)) return null;
    const { who = "", color = "", icon = "", lines, next = "", nextColor = "" } = now.news;
    return { who, color, icon, lines:lines.slice(-3), next, nextColor, total:now.wait, left:now.paused ? 600000 : Math.max(0, Math.round(now.wait - performance.now() + now.at)) };
  };
  // While the news is up a press on the table does nothing. Continue on the TV moves on early.
  // The header, windows and a hand of cards, where a shout or a jump is a race, work as usual.
  function guard(event) {
    if (!now) return;
    const at = event.target, main = document.querySelector("main");
    if (!(at instanceof Element) || !main || !main.contains(at) || at.closest("header, dialog, .yk-hand")) return;
    event.preventDefault();
    event.stopPropagation();
  }
  if (typeof document !== "undefined") for (const type of ["click", "pointerdown", "pointerup"]) document.addEventListener(type, guard, true);
  // How long a computer thinks before it moves, and any other wait that follows the pace.
  const think = (ms, most = 1500) => off() ? ms : Math.min(Math.max(ms, most), Math.round(ms * thinking[pace()]));
  // The lines a log gained. It drops its oldest, so look for the longest tail the two share.
  function fresh(before, after) {
    for (let k = 0; k <= after.length; k++) {
      const kept = after.slice(0, after.length - k);
      if (kept.every((line, i) => line === before[before.length - kept.length + i])) return after.slice(after.length - k);
    }
    return after;
  }
  return { names, about, pace, choose, play, stop, holding, view, card, think, fresh, off };
})();
globalThis.GamesBoardBeat = GamesBoardBeat;
