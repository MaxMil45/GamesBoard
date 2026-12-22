// The battle scene over the Risky Isles map: two armies, big tumbling dice, and the losses as they fall.
// The dice are CSS cubes, so they look the same with or without WebGL.
globalThis.islesBattle = (() => {
  // Which way to turn a cube so that a number faces the room.
  const turn = { 1:[0,0], 2:[-90,0], 3:[0,-90], 4:[0,90], 5:[90,0], 6:[0,180] };
  const pips = { 1:[5], 2:[1,9], 3:[1,5,9], 4:[1,3,7,9], 5:[1,3,5,7,9], 6:[1,3,4,6,7,9] };
  const face = n => `<div class="rb-face rb-face-${n}">${Array.from({length:9},(_,i) => pips[n].includes(i+1) ? "<i></i>" : "<b></b>").join("")}</div>`;
  const cube = () => `<div class="rb-die"><div class="rb-shadow"></div><div class="rb-lift"><div class="rb-cube">${[1,2,3,4,5,6].map(face).join("")}</div></div></div>`;
  const wait = ms => new Promise(done => setTimeout(done,ms));

  // side: { name, land, color, armies }. rounds: [{attack, defence, lost, killed}], dice already sorted.
  // Resolves when the scene may close. alive() turns false when the player leaves.
  async function play(host, attacker, defender, rounds, { taken, brisk = false, alive = () => true, sound = () => {} }) {
    const scene = document.createElement("div");
    scene.className = "ri-battle" + (brisk ? " rb-brisk" : "");
    const side = (s, kind) => `<section class="rb-side rb-${kind}" style="--team:${s.color}">
      <small>${kind === "attack" ? "Attacking from" : "Defending"}</small><h3>${s.land}</h3><strong>${s.armies}</strong>
      <div class="rb-troops">${"<i></i>".repeat(Math.min(24,s.armies))}</div><p>${s.name}</p><em></em></section>`;
    scene.innerHTML = side(attacker,"attack") + `<div class="rb-arena"><div class="rb-row rb-attack" style="--die:${attacker.color}">${cube().repeat(3)}</div>
      <div class="rb-versus">VS</div><div class="rb-row rb-defence">${cube().repeat(3)}</div><div class="rb-verdict" role="status"></div></div>` + side(defender,"defence");
    host.append(scene);
    const [left, right] = scene.querySelectorAll(".rb-side"), rows = [...scene.querySelectorAll(".rb-row")];
    const verdict = scene.querySelector(".rb-verdict");
    const counts = [attacker.armies, defender.armies];
    const many = rounds.length > 1;
    // The first throw is worth watching. After that an auto-attack gathers speed.
    const pace = i => (brisk ? .5 : 1) * (many ? Math.max(.22, .75 - i * .13) : 1);
    function hit(box, i, loss, ms) {
      if (!loss) return;
      counts[i] -= loss;
      box.querySelector("strong").textContent = Math.max(0,counts[i]);
      const troops = [...box.querySelectorAll(".rb-troops i:not(.rb-gone)")];
      if (counts[i] < troops.length) troops.slice(Math.max(0,counts[i])).forEach(t => t.classList.add("rb-gone"));
      const note = box.querySelector("em");
      note.textContent = "−" + loss;
      note.animate([{ opacity:0, transform:"translateY(.4em) scale(.6)" }, { opacity:1, transform:"none", offset:.25 }, { opacity:1, offset:.7 }, { opacity:0, transform:"translateY(-.8em)" }], { duration:Math.max(500,ms), easing:"ease-out" });
      box.animate([{ transform:"none" }, { transform:`translateX(${i ? 14 : -14}px) rotate(${i ? 1.4 : -1.4}deg)` }, { transform:"none" }], { duration:260 });
    }
    for (const [i, round] of rounds.entries()) {
      if (!alive() || !scene.isConnected) break;
      const k = pace(i), roll = 1000 * k, hold = (many ? 430 : 1050) * Math.max(k,.35);
      sound("dice");
      [round.attack, round.defence].forEach((values, r) => [...rows[r].children].forEach((die, n) => {
        // Empty places keep their room, so each defending die sits under the one it meets.
        die.style.visibility = values[n] === undefined ? "hidden" : "";
        if (values[n] === undefined) return;
        die.classList.remove("rb-won","rb-lost");
        const [rx, ry] = turn[values[n]], from = r ? 1 : -1, spin = 2 + n % 2, late = n * 70 * k;
        const [shadow, lift] = die.children, options = { duration:roll - late, delay:late, fill:"both", easing:"cubic-bezier(.2,.75,.3,1)" };
        lift.firstChild.animate([
          { transform:`rotateX(${rx + 360 * spin}deg) rotateY(${ry - 360 * from}deg) rotateZ(${from * 200}deg)` },
          { transform:`rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${(n - 1) * 5}deg)` }], options);
        // Three bounces across the table, each lower than the last.
        lift.animate([[from * 420,-150],[from * 250,0],[from * 160,-90],[from * 80,0],[from * 34,-34],[from * 8,0],[0,-7],[0,0]].map(([x,y]) => ({ transform:`translate(${x * .1}em,${y * .1}em)` })), { ...options, easing:"linear" });
        shadow.animate([{ transform:`translateX(${from * 42}em) scale(.5)`, opacity:.1 }, { transform:`translateX(${from * 16}em) scale(.7)`, opacity:.3 }, { transform:"none", opacity:.55 }], options);
      }));
      await wait(roll);
      // Highest meets highest: each pair has a winner, and a tie goes to the defender.
      const pairs = Math.min(round.attack.length, round.defence.length);
      for (let n = 0; n < pairs; n++) {
        const won = round.attack[n] > round.defence[n];
        rows[0].children[n].classList.add(won ? "rb-won" : "rb-lost");
        rows[1].children[n].classList.add(won ? "rb-lost" : "rb-won");
      }
      if (i > 2 && i < rounds.length - 1) { /* The rattle of a long siege is enough. */ } else sound(round.killed ? "hit" : "miss");
      hit(left,0,round.lost,hold);
      hit(right,1,round.killed,hold);
      if (!many) verdict.textContent = round.killed && round.lost ? "One each" : round.killed ? (round.killed > 1 ? "Two" : "One") + " defending " + (round.killed > 1 ? "armies" : "army") + " lost" : (round.lost > 1 ? "Two" : "One") + " attacking " + (round.lost > 1 ? "armies" : "army") + " lost";
      await wait(hold);
    }
    if (!alive() || !scene.isConnected) return scene.remove();
    if (taken || many) {
      verdict.textContent = taken ? defender.land + " taken!" : defender.land + " holds!";
      scene.classList.add(taken ? "rb-taken" : "rb-held");
      if (taken) sound("set");
      await wait(brisk ? 500 : 1150);
    }
    scene.remove();
  }
  return { play };
})();
