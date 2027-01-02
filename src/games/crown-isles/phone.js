// The Risky Isles phone screen. phone.html loads this with the board data, rules and map when a match starts.
// Choices are made here and sent as whole orders. The TV checks each one against the rules and follows the aim.
const islesPhone = (() => {
  // The TV says which map this match is on.
  let C, lands, centers, shapes;
  const outline = ({ points, ends }) => {
    const p = new Path2D();
    let first = 0;
    for (const end of ends) {
      points.slice(first, end).forEach(([x, y], i) => i ? p.lineTo(x / 10, y / 10) : p.moveTo(x / 10, y / 10));
      p.closePath();
      first = end;
    }
    return p;
  };
  function useMap(map) {
    if (C?.id === map) return;
    C = GamesBoardIsles.on(map);
    lands = C.territories;
    centers = lands.map(t => t.center);
    shapes = GamesBoardIsles.chart(map).tiles.map(outline);
    view = WORLD;
    framed = "";
    canvas.setAttribute("aria-label", "Map of " + C.title + ". The same lands are listed below it.");
  }
  // The same three phases as the TV, in the same colours.
  const PHASES = { claim:["⚑ Claim","#ffd36b"], setup:["✚ Deploy","#5fd68b"], reinforce:["Reinforce","#5fd68b"], attack:["Attack","#ff6a55"],
    advance:["Attack","#ff6a55"], defend:["⛊ Defend","#ff6a55"], fortify:["Move","#5db4ff"] };
  // A turn is three steps, numbered here and on the TV.
  const STEPS = [["reinforce"],["attack","advance"],["fortify"]];
  const icons = { Anchor:"⚓︎", Crown:"♛", Star:"★", Wild:"✦" };
  const armies = n => n + (n === 1 ? " army" : " armies");
  const name = i => lands[i].name;

  // d is the latest news from the TV. The rest is what this player is putting together.
  let d, g, key = "", from = null, to = null, draft = [], count = null, amount = null, cards = [];
  const head = make("div"), orders = make("div", "orders"), rest = make("div");
  const canvas = make("canvas"), whole = make("button", "", "Whole map"), bubble = make("p", "bubble");
  const root = make("div", "isles", head, make("div", "world", canvas, whole, bubble), orders, rest);

  // ---- Map: drag to move, pinch to zoom, tap a land to choose it ----

  const ctx = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const WORLD = { x:900, y:470, w:1800 };
  let view = WORLD, framed = "", frame = 0, W = 390, H = 300;
  const scale = () => W / view.w;
  const width = w => Math.max(330, Math.min(1800, w));
  function clamp(v) {
    const w = width(v.w), h = w * H / W;
    const keep = (n, size, total) => size >= total ? total / 2 : Math.max(size / 2, Math.min(total - size / 2, n));
    return { w, x:keep(v.x, w, 1800), y:keep(v.y, h, 1000) };
  }
  function look(ids, tag) {
    if (framed === tag) return;
    framed = tag;
    if (!ids.length) return travel(WORLD);
    const xs = ids.map(i => centers[i][0]), ys = ids.map(i => centers[i][1]);
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // A crossing off the edge or through the whirlpools needs both ends of the map in view.
    if (ids.length === 2 && right - left > 900) return travel(WORLD);
    travel({ x:(left + right) / 2, y:(top + bottom) / 2, w:Math.max(430, right - left + 170, (bottom - top + 150) * W / H) });
  }
  function travel(next) {
    const goal = clamp(next), start = view, begun = performance.now();
    cancelAnimationFrame(frame);
    const step = now => {
      const t = calm.matches ? 1 : Math.max(0, Math.min(1, (now - begun) / 380)), e = 1 - (1 - t) ** 3;
      view = { x:start.x + (goal.x - start.x) * e, y:start.y + (goal.y - start.y) * e, w:start.w + (goal.w - start.w) * e };
      paint();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  function paint() {
    if (!d || !canvas.isConnected) return;
    const dpr = Math.min(3, devicePixelRatio || 1);
    W = canvas.clientWidth || W;
    H = canvas.clientHeight || H;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    whole.hidden = view.w > 1700;
    const k = scale(), X = x => (x - view.x) * k + W / 2, Y = y => (y - view.y) * k + H / 2;
    const pair = d.battle.length ? d.battle : d.mine ? [from, to] : d.aim;
    const open = choices(), focus = pair.filter(i => i !== null);
    // Some crossings leave one side of the map and come back on the other, so nothing is drawn in between.
    const line = (a, b) => {
      ctx.beginPath();
      let last = null;
      for (const [x, y] of C.route(a, b)) {
        if (last === null || Math.abs(x - last) > 900) ctx.moveTo(X(x), Y(y));
        else ctx.lineTo(X(x), Y(y));
        last = x;
      }
      ctx.stroke();
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = C.id === "orbit" ? "#171539" : "#164a6d";
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - view.x * k), dpr * (H / 2 - view.y * k));
    ctx.lineJoin = "round";
    shapes.forEach((p, i) => {
      // Lands that cannot be chosen now stay in the background.
      ctx.globalAlpha = !open.length || open.includes(i) || focus.includes(i) ? 1 : .3;
      ctx.fillStyle = d.colors[g.owners[i]] || "#d3c59c";
      ctx.fill(p, "evenodd");
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.6 / k;
      ctx.strokeStyle = "#08263e";
      ctx.stroke(p);
    });
    for (const i of open) {
      ctx.lineWidth = 2.6 / k;
      ctx.strokeStyle = PHASES[d.phase]?.[1] || "#fff";
      ctx.stroke(shapes[i]);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#ffd783aa";
    ctx.lineWidth = 1.5;
    for (const [a, b] of C.seaLinks) line(a, b);
    ctx.setLineDash([]);
    for (const [x, y] of C.whirlpools || []) {
      ctx.strokeStyle = "#a9f0ea";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let t = 0; t < 15; t += .3) ctx.lineTo(X(x + Math.cos(t) * t * 2.4), Y(y + Math.sin(t) * t * 2.4));
      ctx.stroke();
    }
    if (focus.length > 1) {
      ctx.strokeStyle = "#ffe265";
      ctx.lineWidth = 6;
      line(...focus);
    }
    const r = Math.max(6.5, Math.min(16, 27 * k));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    centers.forEach(([cx, cy], i) => {
      const x = X(cx), y = Y(cy), more = added(i);
      if (x < -40 || y < -40 || x > W + 40 || y > H + 40) return;
      const disc = (size, fill) => { ctx.beginPath(); ctx.arc(x, y, size, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
      disc(r + (r < 9 ? 1.5 : 3), focus.includes(i) ? "#ffdb48" : open.includes(i) ? "#fff" : "#08263e");
      disc(r, more ? "#ffd977" : "#0b1d25");
      ctx.fillStyle = more ? "#0b1d25" : "#fff";
      ctx.font = "bold " + Math.round(r * 1.15) + "px system-ui";
      ctx.fillText(g.armies[i] + more || "", x, y + .5);
      if (k < .5) return;
      ctx.font = "bold 12px system-ui";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#08263e";
      ctx.strokeText(name(i), x, y + r + 11);
      ctx.fillStyle = "#fff9e8";
      ctx.fillText(name(i), x, y + r + 11);
    });
  }
  const touches = new Map();
  let pressed = null;
  const spot = e => { const b = canvas.getBoundingClientRect(); return { x:e.clientX - b.left, y:e.clientY - b.top }; };
  const middle = list => ({ x:list.reduce((n, p) => n + p.x, 0) / list.length, y:list.reduce((n, p) => n + p.y, 0) / list.length });
  const spread = list => list.length > 1 ? Math.max(1, Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y)) : 1;
  // Not every phone can buzz, so a tap that does nothing says why.
  let hush;
  bubble.hidden = true;
  bubble.setAttribute("role", "status");
  function say(text) {
    bubble.textContent = text;
    bubble.hidden = false;
    clearTimeout(hush);
    hush = setTimeout(() => bubble.hidden = true, 2600);
  }
  canvas.onpointerdown = e => {
    // A first finger means no other is down. One whose lift was never reported must not turn every later tap into a pinch.
    if (e.isPrimary) touches.clear();
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    cancelAnimationFrame(frame);
    touches.set(e.pointerId, spot(e));
    pressed = touches.size === 1 ? spot(e) : null;
  };
  canvas.onpointermove = e => {
    if (!touches.has(e.pointerId)) return;
    const before = [...touches.values()], now = spot(e);
    if (pressed && Math.hypot(now.x - pressed.x, now.y - pressed.y) < 15) return;
    pressed = null;
    touches.set(e.pointerId, now);
    const after = [...touches.values()], a = middle(before), b = middle(after), k = scale();
    // The point of the world under the fingers stays under them.
    const wx = view.x + (a.x - W / 2) / k, wy = view.y + (a.y - H / 2) / k, w = width(view.w * spread(before) / spread(after));
    view = clamp({ w, x:wx - (b.x - W / 2) * w / W, y:wy - (b.y - H / 2) * w / W });
    paint();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    touches.delete(e.pointerId);
    if (!pressed || e.type !== "pointerup") return;
    const k = scale(), wx = view.x + (pressed.x - W / 2) / k, wy = view.y + (pressed.y - H / 2) / k;
    pressed = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const near = centers.map(([x, y], i) => ({ i, far:Math.hypot(x - wx, y - wy) * k })).sort((a, b) => a.far - b.far);
    const under = near[0].far < 13 ? near[0].i : shapes.findIndex(p => ctx.isPointInPath(p, wx, wy, "evenodd"));
    // Lands that can be chosen now pull the finger in, so a near miss still counts.
    const open = usable(), close = near.filter(n => n.far < 44 && open.includes(n.i));
    // Where those are packed too tightly for a finger, the first tap moves in closer.
    if (close.length > 1 && close[1].far < 30 && close[1].far - close[0].far < 9 && view.w > 620) {
      say("Closer now. Tap your choice.");
      return travel({ x:wx, y:wy, w:Math.max(430, view.w / 2.6) });
    }
    const hit = open.includes(under) ? under : close.length ? close[0].i : under;
    if (hit >= 0) tap(hit);
  };
  whole.onclick = () => travel(WORLD);
  addEventListener("resize", paint);

  // ---- Orders ----

  const added = i => draft.filter(n => n === i).length;
  const placing = () => d.mine && (d.phase === "setup" || d.phase === "reinforce" && d.hand.length < 5);
  const budget = () => (d.phase === "setup" ? d.reserve : d.pool) - draft.length;
  const targets = i => d.phase === "attack" ? C.enemies(g, i) : C.connected(g, i);
  const movable = i => g.owners[i] === d.seat && g.armies[i] > 1 && targets(i).length > 0;
  function choices() {
    if (!d.mine) return [];
    if (d.phase === "claim") return C.open(g);
    if (placing()) return budget() ? C.owned(g) : [];
    if (d.phase !== "attack" && d.phase !== "fortify") return [];
    return from === null ? C.owned(g).filter(movable) : to === null ? targets(from) : [];
  }
  // An enemy can be tapped straight away. The strongest land beside it attacks.
  const attacker = i => g.owners[i] === d.seat ? undefined : C.owned(g).filter(n => movable(n) && targets(n).includes(i)).sort((a, b) => g.armies[b] - g.armies[a])[0];
  // Everything a tap could mean now, which is more than what is lit.
  function usable() {
    if (!d.mine || d.phase !== "attack" && d.phase !== "fortify") return choices();
    return [...new Set([...choices(), ...C.owned(g).filter(movable), ...(from === null ? [] : targets(from))])];
  }
  function refuse(text) {
    buzz(60);
    say(text);
  }
  function tap(i) {
    if (d.busy || d.event) return;
    if (!d.mine) return refuse(d.phase === "setup" ? "Your armies are placed." : "It is not your turn yet.");
    if (d.phase === "claim") return g.owners[i] === -1 ? order("claim", i) : refuse(name(i) + " is taken.");
    if (placing()) {
      if (g.owners[i] !== d.seat) return refuse(name(i) + " is not yours. Tap a bright land.");
      if (!budget()) return refuse(d.phase === "setup" ? "All placed. Press Deploy." : "All placed. Press Confirm.");
      draft.push(i);
    } else if (d.phase === "attack" || d.phase === "fortify") {
      const attacking = d.phase === "attack", strongest = attacking ? attacker(i) : undefined;
      if (i === from) from = to = null;
      else if (from !== null && targets(from).includes(i)) to = i;
      else if (movable(i)) { from = i; to = null; }
      else if (strongest !== undefined) { from = strongest; to = i; }
      else return refuse(g.owners[i] !== d.seat ? (attacking ? "None of your lands can reach " + name(i) + "." : name(i) + " is not yours.") :
        g.armies[i] < 2 ? name(i) + " has one army, and it must stay." : attacking ? name(i) + " has no enemy next to it." : name(i) + " has no land of yours to move to.");
      aim();
    } else return;
    count = amount = null;
    buzz(12);
    draw();
  }
  // The TV points its arrow at whatever is chosen here, so the room can follow.
  const aim = () => send("aim", [from, to].filter(i => i !== null));
  function order(kind, ...values) {
    root.querySelectorAll("button, input").forEach(b => b.disabled = true);
    buzz(25);
    send(kind, [d.step, ...values]);
    // If nothing has changed by then, the order was not taken, so offer the buttons again.
    const sent = key;
    setTimeout(() => { if (key === sent) draw(); }, 2500);
  }
  function button(label, className, tapped, off = false) {
    const b = make("button", className, label);
    b.onclick = tapped;
    b.disabled = off;
    return b;
  }
  const tint = (node, i) => { node.style.setProperty("--seat", d.colors[g.owners[i]]); return node; };
  const chooser = ids => make("div", "lands", ...ids.map(i =>
    tint(button(name(i), "", () => tap(i)), i)).map((b, n) => { b.append(make("b", "", d.phase === "claim" ? "+" + C.continents[lands[ids[n]].continent].bonus : String(g.armies[ids[n]] + added(ids[n])))); return b; }));
  const side = i => tint(make("div", "", name(i), make("strong", "", String(g.armies[i])), make("small", "", d.names[g.owners[i]])), i);
  const duel = (a, b) => make("div", "duel", side(a), "→", side(b));
  function dicePicker(max, label, go) {
    count = Math.min(count ?? max, max);
    const picks = make("div", "dice", ...Array.from({ length:max }, (_, n) => {
      const b = button(n ? n + 1 + " dice" : "1 die", "", () => { count = n + 1; draw(); });
      b.setAttribute("aria-pressed", count === n + 1);
      return b;
    }));
    return [max > 1 ? picks : null, button(label, "primary big", go)];
  }
  function slider(min, max, words) {
    amount = Math.max(min, Math.min(max, amount ?? max));
    const bar = make("input"), text = make("div", "split");
    Object.assign(bar, { type:"range", min, max, value:amount });
    bar.setAttribute("aria-label", "Armies to move");
    const set = n => {
      amount = Math.max(min, Math.min(max, n));
      bar.value = amount;
      text.replaceChildren(...words().map(x => make("span", "", x)));
    };
    bar.oninput = () => set(Number(bar.value));
    set(amount);
    return [text, make("div", "slide", button("−", "", () => set(amount - 1)), bar, button("+", "", () => set(amount + 1)))];
  }
  function rolled() {
    const r = d.last;
    if (!r) return null;
    if (r.blitz) return make("div", "rolled", "Auto-attack, " + r.blitz.rounds + (r.blitz.rounds === 1 ? " roll" : " rolls") + ": attackers lost " + r.blitz.lost + ", defenders lost " + r.blitz.killed + ".");
    const line = (label, dice, loss, className) => make("div", className, make("span", "", label), ...dice.map(n => make("b", "", String(n))), make("em", "", loss ? "Lost " + loss : "Lost none"));
    return make("div", "rolled", line("Attack", r.attack, r.lost, ""), line("Defence", r.defence, r.killed, "def"));
  }

  // Each branch gives the heading, the hint, the lands to frame and the orders.
  function page() {
    if (d.out) return ["Your armies are gone", "Thanks for playing.", [], []];
    if (d.event) return [d.event.title, d.event.text, d.event.lands, []];
    if (d.busy && d.battle.length) return [d.attacked ? "You’re under attack!" : "Dice are rolling", name(d.battle[0]) + " → " + name(d.battle[1]), d.battle, [duel(...d.battle)]];
    if (!d.mine) return waiting();
    if (d.phase === "claim") {
      const open = C.open(g), near = i => lands[i].neighbours.filter(j => g.owners[j] === d.seat).length;
      return ["Claim a country", open.length + " left. Tap a bare one. A whole " + C.realm.toLowerCase() + " earns bonus armies.", [],
        [button("Deal out the rest", "", () => order("claimAll")), chooser(open.sort((a, b) => near(b) - near(a)))]];
    }
    if (placing()) return placePage();
    if (d.phase === "defend") {
      const [a, b] = d.battle;
      return [d.names[d.current] + " attacks " + name(b), "They roll " + d.dice + (d.dice === 1 ? " die" : " dice") + ". Choose yours. You win ties.", d.battle,
        [duel(a, b), ...dicePicker(C.defenceDice(g, b), "Defend", () => order("defend", count))]];
    }
    if (d.phase === "reinforce") return ["Trade your cards", "You hold five or more, so a set must go in.", [], []];
    if (d.phase === "advance") {
      const [a, b] = d.battle;
      return ["You took " + name(b), "How many more armies follow?", d.battle, [
        ...slider(0, g.armies[a] - 1, () => [name(a) + " " + (g.armies[a] - amount), name(b) + " " + (g.armies[b] + amount)]),
        button("Move in", "primary big", () => order("advance", amount)), rolled()]];
    }
    return movePage();
  }
  function waiting() {
    if (d.phase === "setup") return ["Armies placed", "Waiting for " + d.waiting.join(" and ") + ".", [], []];
    const me = d.seat === d.current;
    if (me && d.phase === "defend") return ["You attack " + name(d.battle[1]), d.names[g.owners[d.battle[1]]] + " chooses how many dice to roll.", d.battle, [duel(...d.battle)]];
    const word = { claim:" is choosing a country", reinforce:" is placing armies", attack:" is attacking", defend:" is attacking", advance:(d.battle.length ? " took " + name(d.battle[1]) : " is attacking"), fortify:" may move armies" }[d.phase];
    const shown = d.battle.length ? d.battle : d.aim;
    return [d.names[d.current] + word, d.news, shown, [d.attacked ? make("p", "struck", "⚔ You were attacked") : null, shown.length > 1 ? duel(...shown) : null, rolled()]];
  }
  function placePage() {
    const left = budget(), last = draft.at(-1), set = d.phase === "setup";
    const front = C.owned(g).sort((a, b) => C.enemies(g, b).length - C.enemies(g, a).length);
    const second = last !== undefined && left ? button("All to " + name(last), "", () => { draft.push(...Array(left).fill(last)); draw(); }) :
      set ? button("Place for me", "", () => order("auto")) : button("Clear", "", () => { draft = []; draw(); }, !draft.length);
    return [set ? "Place your armies" : "Reinforce", left ? armies(left) + " left. Tap your bright lands, one tap for each army." : "All placed. Press " + (set ? "Deploy." : "Confirm."), C.owned(g), [
      make("div", "two", button("Undo", "", () => { draft.pop(); draw(); }, !draft.length), second),
      button(set ? "Deploy" : "Confirm", "primary big", () => {
        if (set) order("deploy", ...draft);
        else order("place", ...[...new Set(draft)].flatMap(i => [i, added(i)]));
      }, left > 0), chooser(front)]];
  }
  function movePage() {
    const attacking = d.phase === "attack";
    const done = attacking ? button(d.conquered ? "Done attacking · draw a card" : "Done attacking", "", () => order("cease")) :
      button("End turn", from === null ? "primary big" : "", () => order("end"));
    if (from === null) {
      const open = choices().sort((a, b) => g.armies[b] - g.armies[a]);
      return [attacking ? "Attack" : "Move armies", !open.length ? "No moves left." : attacking ? "Tap an enemy next to your land, or one of your bright lands first. Attack as often as you like." : "Tap a land to move armies out of. You get one move, or just end your turn.", attacking ? [...new Set(open.flatMap(i => [i, ...targets(i)]))] : open,
        [rolled(), done, chooser(open)]];
    }
    if (to === null) {
      const open = targets(from).sort((a, b) => (g.armies[a] - g.armies[b]) * (attacking ? 1 : -1));
      return [name(from) + " · " + armies(g.armies[from]), attacking ? "Tap the land to attack." : "Tap where they should go.", [from, ...open],
        [rolled(), chooser(open), button("Back", "", () => { from = null; aim(); draw(); })]];
    }
    const back = button("Change target", "", () => { to = null; aim(); draw(); });
    if (!attacking) return ["Move to " + name(to), "This ends your turn.", [from, to], [
      ...slider(1, g.armies[from] - 1, () => [name(from) + " " + (g.armies[from] - amount), name(to) + " " + (g.armies[to] + amount)]),
      button("Move and end turn", "primary big", () => order("fortify", from, to, amount)), back]];
    const max = C.attackDice(g, from), fall = Math.round(C.conquest(g.armies[from], g.armies[to]) * 100);
    const chance = make("div", "chance", make("i"), make("b", "", fall + "% to take it"));
    chance.style.setProperty("--win", fall + "%");
    const allowBlitz = d.quick || (d.players.length === 2 && g.owners[to] === 2) || g.armies[to] === 1;
    const some = allowBlitz && g.armies[from] > 4 ? button("Keep 3 back", "", () => order("blitz", from, to, 3)) : null;
    return ["Attack " + name(to), allowBlitz ? "Auto-attack keeps rolling until it falls or you run out." : "Defender chooses their dice after each roll.", [from, to],
      [duel(from, to), chance, allowBlitz ? button("⚔ Auto-attack", "blitz big", () => order("blitz", from, to, 1)) : null,
        make("div", some ? "two" : "", button("Roll once", allowBlitz ? "" : "primary big", () => order("attack", from, to, max)), some), rolled(), make("div", "two", back, done)]];
  }
  function handBox() {
    if (d.out || ["claim","setup"].includes(d.phase)) return [];
    const trading = d.mine && d.phase === "reinforce" && (!d.forced || d.hand.length >= 5) && !draft.length;
    const box = make("div", "hand", ...d.hand.map(i => {
      const card = C.cards[i], b = button("", "", () => {
        cards = cards.includes(i) ? cards.filter(n => n !== i) : [...cards, i].slice(-3);
        buzz(12);
        draw();
      }, !trading);
      b.replaceChildren(make("b", "", icons[card.suit]), card.territory === undefined ? "Wild" : name(card.territory), ...(card.territory === undefined ? [] : [make("small", "", (C.continents.find(c => c.ids.includes(card.territory)) || {}).name || "")]));
      b.setAttribute("aria-pressed", cards.includes(i));
      return b;
    }));
    const ready = trading && C.validSet(cards), spots = ready ? C.matches(g, cards) : [];
    const trades = !ready ? [] : (spots.length ? spots : [null]).map(i =>
      button("Trade for " + d.tradeValue + " armies" + (i === null ? "" : ", 2 more in " + name(i)), "primary", () => order("trade", ...cards, ...(i === null ? [] : [i]))));
    const help = !d.hand.length ? "Take a land on your turn to draw one." : !trading ? "Only you can see these." :
      C.sets(d.hand).length ? "You have a set: three alike, or one of each. Tap three to trade for " + d.tradeValue + " armies." : "No set yet. You need three alike, or one of each.";
    return [make("div", "label", "Your cards"), box, make("p", "hint", help), make("div", "orders", ...trades)];
  }
  // The secret mission stays covered until its owner asks, because people sit close together.
  let told = false;
  function missionBox() {
    const m = d.mission;
    if (!m || d.out) return [];
    const show = button(told ? "Hide it" : "Show my mission", "", () => { told = !told; draw(); });
    show.setAttribute("aria-expanded", told);
    const bar = make("div", "chance", make("i"), make("b", "", m.progress));
    bar.style.setProperty("--win", Math.round(m.done * 100) + "%");
    return [make("div", "label", "Your secret mission"), make("div", "mission", ...(told ? [make("p", "", m.text), bar, ...(m.lands.length ? [button("See it on the map", "", () => { look(m.lands, "mission" + d.step); paint(); canvas.scrollIntoView({ block:"center" }); })] : [])] : []), show)];
  }
  function ledger() {
    return [make("div", "label", "Round " + d.round + (d.limit ? " of " + d.limit : "")), ...d.players.map((p, i) => {
      const holds = p.lands ? p.lands + (p.lands === 1 ? " land · " : " lands · ") + armies(p.armies) + (p.cards ? " · " + p.cards + (p.cards === 1 ? " card" : " cards") : "") : "Out";
      const line = make("div", "rival", make("div", "", make("b", "", p.name + (i === d.seat ? " (you)" : "")), make("br"), make("small", "", holds)), make("strong", "", p.income ? "+" + p.income : ""));
      line.style.setProperty("--seat", d.colors[i]);
      return line;
    })];
  }
  function draw() {
    const [title, hint, shown, controls] = page();
    root.classList.toggle("alarm", d.mine && d.phase === "defend");
    const [phase, tint] = d.phase === "defend" && !d.mine ? ["⚔ Attack", PHASES.attack[1]] : PHASES[d.phase] || [];
    root.style.setProperty("--tint", tint || "#fff");
    const who = d.mine ? "Your move" : d.phase === "setup" ? "Everyone" : d.names[d.current], at = STEPS.findIndex(list => list.includes(d.phase));
    const strip = at < 0 ? make("div", "phase", make("b", "", phase || ""), make("span", "", who)) :
      make("div", "", make("div", "turnsteps", ...STEPS.map(([key], n) => {
        const step = make("div", n === at ? "now" : n < at ? "done" : "", make("b", "", n < at ? "✓" : String(n + 1)), PHASES[key][0]);
        step.style.setProperty("--tint", PHASES[key][1]);
        if (n === at) step.setAttribute("aria-current", "step");
        return step;
      })), d.mine ? make("div", "label", who) : "");
    head.replaceChildren(...(phase && !d.out ? [strip] : []), make("h2", "", title), make("p", "hint", hint));
    whole.disabled = false;
    orders.replaceChildren(...controls.filter(Boolean));
    rest.replaceChildren(...missionBox(), ...handBox(), ...ledger());
    look(shown, shown.join() || "world");
    paint();
  }
  return {
    root,
    // Where a land's army stands on the canvas, so the checks can tap it.
    at:i => [(centers[i][0] - view.x) * scale() + W / 2, (centers[i][1] - view.y) * scale() + H / 2],
    show(next) {
      const fresh = [next.step, next.phase, next.mine, next.busy, !!next.event].join("/");
      const woke = next.mine && !(d?.mine && d.phase === next.phase);
      // Other teams deploying at the same time must not wipe the armies being placed here.
      const keep = d?.phase === "setup" && next.phase === "setup" && d.reserve === next.reserve && d.mine === next.mine;
      const changed = next.map !== d?.map || (fresh !== key && !keep);
      useMap(next.map);
      d = next;
      g = { ...next, hands:[] };
      // Every question the rules answer here is about this player, except whose turn it is.
      g.current = next.seat;
      if (changed) {
        [from = null, to = null] = next.mine ? next.aim : [];
        draft = [];
        cards = cards.filter(i => next.hand.includes(i));
        count = amount = null;
        if (woke) {
          buzz(next.phase === "defend" ? [180,60,180] : 35);
          scrollTo(0, 0);
        }
      }
      key = fresh;
      draw();
    },
  };
})();
