// The start screen, the seats and the setup page. The shelf is a small 3D scene of game boxes whose
// covers are photographs of the real boards (tools/box-art.cjs). Every control is also a plain button,
// so arrow keys, a TV remote and phones all work the same way with or without WebGL.
// Shortest first, so the shelf reads from a quick round to a whole evening.
const shelfOrder = [5,7,0,3,1,8,6,4,2];
// The most phones each game can seat.
const mostPlayers = [12,12,4,4,4,2,2,6,10];
const boxColors = ["#a5283c","#51308f","#16224a","#6b2f5c","#1d5a86","#b9551c","#154770","#191c2c","#46161f"];
const boxFonts = ["Atlas","Atlas","Harbour","Picnic","Atlas","Picnic","Signal","Harbour","Atlas"];
let selectedGame = 7, shelf = null, lobbyPlayers = {}, resting = 0;

function drawCover(ctx, i, image) {
  const W = 750, H = 960, font = boxFonts[i], title = games[i][0];
  ctx.fillStyle = boxColors[i];
  ctx.fillRect(0, 0, W, H);
  if (image) {
    // The photograph sits between the title and the foot of the box, cropped to fill.
    const top = 236, tall = 610, k = Math.max(W / image.width, tall / image.height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, W, tall);
    ctx.clip();
    ctx.drawImage(image, (W - image.width * k) / 2, top + (tall - image.height * k) / 2, image.width * k, image.height * k);
    ctx.restore();
  }
  ctx.fillStyle = "#fff3d2";
  ctx.fillRect(0, 230, W, 7);
  ctx.fillRect(0, 846, W, 7);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const words = title.split(" "), lines = title.length > 9 && words.length > 1 ? [words.slice(0, -1).join(" "), words.at(-1)] : [title];
  let size = lines.length > 1 ? 108 : 168;
  const text = i === 6 ? lines.map(l => l.toUpperCase()) : lines;
  const wide = () => Math.max(...text.map(l => ctx.measureText(l).width));
  // Words grow evenly with their size, so one measurement lands next to the answer.
  ctx.font = "100px " + font + ", Georgia, serif";
  size = Math.min(size, Math.ceil((W - 90) / wide() * 100) + 3);
  do ctx.font = --size + "px " + font + ", Georgia, serif";
  while (wide() > W - 90);
  text.forEach((line, k) => ctx.fillText(line, W / 2, 118 + (k - (text.length - 1) / 2) * size * .98));
  ctx.font = "700 38px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(playersLine(i), W / 2, 908);
}
const playersLine = i => ["2 teams","1–6 teams","2–4 players","2–4 players","2–4 players","1–2 players","1–2 players","2–6 players","5–10 players"][i] + "  ·  " + minutes[i] + " min";

function createShelf(onLost) {
  const T = TableThree, kit = GamesBoardTable.createScene(onLost,
    { yaw:0, elevation:.15, zoom:1, height:4.7, width:8.6, slack:1, fov:30, haze:"#0a1418", fixed:true });
  if (!kit) return null;
  const { scene, print, box, decal, group, pickable, animate } = kit, floor = -1.72;
  const wood = print(1024, 1024, ctx => {
    ctx.fillStyle = "#5b3120";
    ctx.fillRect(0, 0, 1024, 1024);
    for (let k = 0; k < 2600; k++) {
      const y = Math.random() * 1024;
      ctx.strokeStyle = k % 2 ? "#e9a15a1c" : "#1c0b0638";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(340, y + Math.sin(y / 60) * 16, 700, y - 12, 1024, y);
      ctx.stroke();
    }
  });
  wood.roughness = .38;
  wood.map.wrapS = wood.map.wrapT = T.RepeatWrapping;
  wood.map.repeat.set(5, 5);
  decal(scene, wood, 70, 70, 0, floor, -8);
  const lamp = new T.SpotLight(0xffd9a0, 190, 26, .5, .85);
  lamp.position.set(1.5, 8, 7);
  lamp.target.position.set(0, -.6, 0);
  scene.add(lamp, lamp.target);
  // The shelf starts with small covers. A laptop then swaps in the full ones; from the sofa nobody can tell on a TV.
  const sharpen = [];
  const boxes = shelfOrder.map(i => {
    const color = kit.paint(boxColors[i]);
    let image = null;
    const front = print(750, 960, (ctx, refresh) => {
      const redraw = () => { drawCover(ctx, i, image); refresh(); };
      redraw();
      const show = src => new Promise(done => {
        const picture = new Image();
        picture.onload = () => { image = picture; done(); };
        picture.onerror = done;
        picture.src = src;
      });
      // Painted once more when both the picture and the lettering are here.
      Promise.all([show(GamesBoardBoxArt[i] || GamesBoardShelfArt[i]), document.fonts?.load("40px " + boxFonts[i]).catch(() => {})]).then(redraw);
      if (!GamesBoardQuality.tv()) sharpen.push(() => GamesBoardBoxArt[i] && show(GamesBoardBoxArt[i]).then(redraw));
    }, { now:false });
    front.roughness = .42;
    const holder = group(scene), body = box(holder, [color, color, color, color, front, color], 2.42, 3.1, .56, 0, floor + 1.55, 0, .03);
    pickable(body, () => {
      if (selectedGame === i) return intro(i);
      $.querySelector('.tile[data-game="' + i + '"]')?.focus();
    });
    return { i, holder };
  });
  const place = k => k ? { x:Math.sign(k) * (2.32 + (Math.abs(k) - 1) * 1.28), z:-1.5 - Math.abs(k) * .62, turn:-Math.sign(k) * .5 } : { x:0, z:.7, turn:-.1 };
  function select(i, instant) {
    // The shelf is a ring: the chosen box stands in the middle with the rest on either side.
    const centre = shelfOrder.indexOf(i), n7 = shelfOrder.length, half = Math.floor((n7 - 1) / 2), around = n => ((n - centre + n7 + half) % n7) - half;
    const moves = boxes.map(({ holder }, n) => ({ holder, to:place(around(n)), x:holder.position.x, z:holder.position.z, turn:holder.rotation.y }));
    animate("shelf", instant ? 0 : 420, t => {
      const k = 1 - (1 - t) ** 3;
      for (const { holder, to, x, z, turn } of moves) {
        holder.position.set(x + (to.x - x) * k, 0, z + (to.z - z) * k);
        holder.rotation.y = turn + (to.turn - turn) * k;
      }
    });
  }
  if (sharpen.length && shelfOrder.some(i => !GamesBoardBoxArt[i]))
    GamesBoardLoader.load(shelfOrder.map(i => "src/core/box-art/" + i + ".js")).then(() => sharpen.forEach(show => show()), () => {});
  return { canvas:kit.canvas, select, dispose:kit.dispose };
}
function resetShelf() {
  shelf?.dispose();
  shelf = null;
}
// The scene lives only while its canvas is on the page, so a game always has the graphics chip to itself.
function mountShelf(holder) {
  const drop = resetShelf;
  if (GamesBoardQuality.flat()) {
    drop();
    holder.classList.add("flat");
    return;
  }
  // The page comes first. The 3D code follows once the buttons are on screen and working.
  if (!globalThis.GamesBoardTable?.createScene) {
    requestAnimationFrame(() => setTimeout(() => GamesBoardLoader.load(GamesBoardLoader.three.slice(0, 3)).then(() => {
      if (holder.isConnected) mountShelf(holder);
    }, () => holder.classList.add("flat"))));
    return;
  }
  try {
    const fresh = !shelf;
    shelf ||= createShelf(() => { drop(); $.querySelector(".lobby-stage")?.classList.add("flat"); });
    if (shelf) {
      shelf.canvas.setAttribute("aria-hidden", "true");
      holder.append(shelf.canvas);
      if (fresh) new MutationObserver((_, watch) => {
        if (shelf?.canvas.isConnected) return;
        watch.disconnect();
        drop();
      }).observe($, { childList:true });
      shelf.select(selectedGame, fresh);
    }
  } catch (error) {
    console.warn("The start screen is using flat covers", error);
    drop();
  }
  holder.classList.toggle("flat", !shelf);
}

function spotlight(i) {
  const moved = selectedGame !== i, info = $.querySelector(".lobby-info");
  selectedGame = i;
  if (!info) return;
  info.querySelector("p").textContent = pitches[i];
  const joined = phoneNames.filter(Boolean).length;
  info.querySelector(".meta").textContent = playersLine(i) + (joined > mostPlayers[i] ? "  ·  too few seats for " + joined : "");
  info.querySelector(".lobby-play").innerHTML = symbol("play") + " Play " + games[i][0];
  const stage = $.querySelector(".lobby-stage"), cover = () => stage.style.setProperty("--cover", "url(" + (GamesBoardBoxArt[i] || GamesBoardShelfArt[i]) + ")");
  cover();
  // Resting on a game for a moment fetches it, so that picking it feels instant.
  clearTimeout(resting);
  resting = setTimeout(() => GamesBoardLoader.prepare(i).then(() => {
    if (selectedGame === i && stage.isConnected) cover();
  }, () => {}), 450);
  $.querySelectorAll(".tile").forEach(b => b.classList.toggle("chosen", +b.dataset.game === i));
  if (moved) shelf?.select(i);
}
// Picks something for the table: a game with a seat for everyone who has joined, and not the one just shown.
function surprise() {
  const joined = phoneNames.filter(Boolean).length;
  const fits = shelfOrder.filter(i => i !== selectedGame && mostPlayers[i] >= joined);
  if (!fits.length) return;
  $.querySelector('.tile[data-game="' + fits[Math.floor(Math.random() * fits.length)] + '"]').focus();
}
// Games with too few seats for the phones at the table step back.
function markFits() {
  const joined = phoneNames.filter(Boolean).length;
  $.querySelectorAll(".tile").forEach(b => b.classList.toggle("too-small", joined > mostPlayers[+b.dataset.game]));
}
// Who leads the evening, once something has been won.
function nightLine() {
  const n = GamesBoardParty.night(), [first, second] = GamesBoardParty.standing(n);
  if (!first?.[1]) return "";
  const level = second?.[1] === first[1];
  return '<div class="lobby-night" data-tv>👑 <b>' + (level ? "It’s level tonight" : safeText(first[0]) + (first[0] === "You" ? " lead" : " leads") + " tonight") + "</b> " +
    GamesBoardParty.standing(n).filter(([, wins]) => wins).slice(0, 4).map(([name, wins]) => safeText(name) + ": " + wins).join(" · ") +
    (n.games >= 1 ? " " + btn("End night", () => showAwards("home"), "night-open") : "") + "</div>";
}
function home() {
  GamesBoardLoader.cancel();
  GamesBoardCover.reset();
  game = -1;
  s = {};
  companion = null;   // it holds the last table and everything painted for it
  actions = [];
  const favourites = readData("favourites", []), saved = readData("last-match", null);
  const tiles = shelfOrder.map(i => btn(games[i][0] + (favourites.includes(i) ? " ★" : ""), () => intro(i), "tile")
    .replace("<button", '<button data-game="' + i + '" onfocus="spotlight(' + i + ')"')).join("");
  show('<section class="lobby"><div class="lobby-stage"></div>' +
    '<div class="lobby-foot"><div class="lobby-info"><div class="meta"></div><p></p><div class="row"><span data-tv>' +
    btn("", () => intro(selectedGame), "primary lobby-play") + btn("🎲 Surprise us", surprise) + "</span>" +
    (saved && games[saved.game] ? btn(symbol("play") + " Continue · " + games[saved.game][0], () => resumeMatchSnapshot(saved)) : "") +
    "</div>" + nightLine() + '<div class="shelf"><small role="status"></small></div></div>' +
    '<div class="lobby-join" data-tv>' + (host ? joinCode() +
      '<div><b>Scan to play from your phone</b><small class="lobby-type">' + typeIt() + '</small><small class="lobby-blocked"' + (phonesStopped() ? "" : " hidden") + '>⚠ Windows may be stopping phones. Open Players to fix it.</small><div class="lobby-seats"></div></div>' :
      '<div><b>Want everyone on their own phone?</b><small>' + (location.protocol === "https:" ?
        '<a href="https://github.com/MaxMil45/GamesBoard#play-with-phones">Run GamesBoard on your own computer</a>. It shows a code to scan.' :
        "Close this and open GamesBoard from the desktop, or Play.cmd. It shows a code to scan.") + "</small></div>") + "</div></div>" +
    '<nav class="library" aria-label="Games">' + tiles + "</nav>" +
    '<div class="tools" data-tv>' + btn(symbol("settings") + " Settings", openSettings) +
    (host ? btn("✕ Close", () => hostRequest("close", "{}").catch(() => {}), "lobby-exit") : "") + "</div></section>",
  0);
  refreshSeatLabels();
  mountShelf($.querySelector(".lobby-stage"));
  spotlight(selectedGame);
  paintSeats();
  markFits();
  $.querySelector('.tile[data-game="' + selectedGame + '"]').focus();
}
// How phones reach this room. The TV page itself may be open at an address that only this laptop knows.
let network = null, networkPick = 0;
function phoneAddress() {
  const here = new URL("./", location.href), ip = network?.addresses[networkPick % network.addresses.length];
  return ip ? "http://" + ip + ":" + network.port + here.pathname : here.href;
}
// The short address and its code, for a phone that cannot scan.
function shortAddress() {
  const ip = network?.addresses[networkPick % network.addresses.length];
  return ip ? { at:ip + (network.door ? "" : ":" + network.port), code:network.code } : null;
}
async function checkNetwork() {
  try {
    const res = await hostRequest("network");
    if (!res.ok) return;
    const before = JSON.stringify(network);
    network = await res.json();
    if (JSON.stringify(network) !== before) paintJoin();
  } catch {}
}
const typeIt = () => {
  const short = shortAddress();
  return short ? "Or open <strong>" + short.at + "</strong> and type <strong>" + short.code + "</strong>" : "Same Wi-Fi. No app needed.";
};
// Once a phone has joined, Windows is clearly letting them in.
const phonesStopped = () => !phoneNames.some(Boolean) && ["blocked", "ask"].includes(network?.firewall);
function paintJoin() {
  const card = $.querySelector(".lobby-join");
  if (!card || !host) return;
  card.querySelector("svg").outerHTML = joinCode();
  card.querySelector(".lobby-type").innerHTML = typeIt();
  card.querySelector(".lobby-blocked").hidden = !phonesStopped();
  document.body.classList.toggle("in-app", !!network?.app);
}
function joinCode() {
  const code = qrcode(0, "M");
  code.addData(phoneAddress());
  code.make();
  return code.createSvgTag({ scalable:true, margin:2 });
}

// Phones at the table, shown on the start screen and in every game's header.
const seatBadges = ["🦊","🐼","🐸","🐯","🐳","🦉"];
// The badge each person chose, by seat, so that two players with the same name never overwrite each other.
const seatFaces = new Map();
const seatFace = (name, i) => {
  if (Number.isInteger(i)) {
    if (lobbyPlayers[i + 1]) return seatBadges[lobbyPlayers[i + 1].badge] || "";
    if (seatFaces.has(i)) return seatBadges[seatFaces.get(i)] || "";
  }
  return "";
};
// A name with its owner's badge in front, the way games show players on the TV and on the phones.
const faced = (name, i) => name ? (seatFace(name, i) + " " + name).trim() : "";
const seatName = name => GamesBoardParty.seatName(name);
const rawSeatName = i => rawSeatNames[i] || "";
function seatPills() {
  const pills = Object.entries(lobbyPlayers).map(([seat, p]) => {
    const idx = Number(seat) - 1, covered = game >= 0 && !s.completed && isCovered(idx);
    return '<span class="seat-pill' + (covered ? " covered" : "") + '" style="--team:' + GamesBoardParty.seats[idx % 10] + '">' +
      "<i>" + seatBadges[p.badge] + "</i> " + (phoneNames[idx] || seatNames[idx] || seatName(p.name)) + (covered ? " · Computer covering" : "") + "</span>";
  });
  if (game >= 0 && !s.completed) {
    for (const idx of GamesBoardCover.covered()) {
      if (lobbyPlayers[idx + 1]) continue;
      pills.push('<span class="seat-pill covered" style="--team:' + GamesBoardParty.seats[idx % 10] + '">' +
        "🤖 " + (plainName(idx) || player(idx)) + " · Computer covering</span>");
    }
  }
  return pills.join("");
}
function paintCoverBar() {
  const old = document.querySelector(".cover-bar");
  const live = game >= 0 && Number.isInteger(s.step) && !s.completed;
  const gone = live ? GamesBoardCover.missing(companion?.session === s && companion.seats || teams).filter(i => !isBot(i)) : [];
  // Only Codewords shares a team between phones, and there a teammate can take over.
  const text = live ? GamesBoardCover.guidance(gone, i => seatNames[i] || player(i), i => !phoneNames[i] && crew(i % teams).length > 0) : "";
  if (!text) {
    old?.remove();
    return;
  }
  const bar = old || document.createElement("div");
  bar.className = "cover-bar";
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  bar.classList.toggle("waking", GamesBoardCover.waking().length > 0);
  if (bar.textContent !== text) bar.textContent = text;
  if (!old) document.body.append(bar);
}
// Games call this when they draw a turn, and add the wait to their computer's thinking time.
function coverWait(who, key) {
  const wait = GamesBoardCover.turn(who, key);
  paintCoverBar();
  return wait;
}
function paintSeats() {
  const list = $.querySelector(".lobby-seats"), header = $.querySelector("header");
  paintCoverBar();
  if (list) list.innerHTML = seatPills() || "<small>Nobody has joined yet</small>";
  const blocked = $.querySelector(".lobby-blocked");
  if (blocked) blocked.hidden = !phonesStopped();
  header.querySelector(".lobby-status")?.remove();
  if (!host || list) return;
  const strip = document.createElement("div");
  strip.className = "lobby-status";
  strip.innerHTML = seatPills();
  header.append(strip);
}
// Everyone with a seat in the room, by seat. A phone that has gone to sleep keeps its seat.
let seatNames = [], rawSeatNames = [], seatClaims = [], seatOrders = [], lastSeatEntries = null, lastSeatLabels = [], lastSeatSig = "{}";
const roomNames = () => Array.from({ length:Math.max(phoneNames.length, seatNames.length) }, (_, k) => phoneNames[k] || seatNames[k] || "");
const currentSeatLabels = () => Array.from(lastSeatLabels, x => x || null);
// Work out the names again without drawing anything, as a match may be half opened.
function refreshSeatLabels() {
  if (lastSeatEntries || Object.keys(lobbyPlayers).length) nameSeats(lobbyPlayers, lastSeatEntries || undefined);
}
function nameSeats(players, seats) {
  const prevClaims = [...seatClaims];
  // The seats are asked for after the phones, so a phone that changed seats in between is still listed in its old one.
  if (seats) players = Object.fromEntries(Object.entries(players).filter(([n]) => seats.some(({ seat }) => seat === +n)));
  lobbyPlayers = players;
  if (seats) {
    lastSeatEntries = seats;
    seatClaims = [];
    seatOrders = [];
    const present = new Set();
    for (const { seat, claim, order } of seats) {
      seatClaims[seat - 1] = claim;
      seatOrders[seat - 1] = order;
      present.add(seat - 1);
    }
    for (const k of [...seatFaces.keys()]) if (!present.has(k)) seatFaces.delete(k);
  }
  const entryMap = new Map();
  // When the room could not say who holds seats, sleeping phones keep the names it gave last time.
  for (const { seat, name, claim, order } of lastSeatEntries || []) entryMap.set(seat - 1, { seat:seat - 1, name, claim, order });
  for (const [seat, p] of Object.entries(players)) {
    const idx = Number(seat) - 1;
    if (!entryMap.has(idx)) entryMap.set(idx, { seat:idx, name:p.name, claim:seatClaims[idx], order:seatOrders[idx] });
    seatFaces.set(idx, p.badge);
  }
  const inMatch = game >= 0 && Number.isInteger(s.step) && !s.completed;
  const kept = inMatch && Array.isArray(s.seatLabels)
    ? s.seatLabels.map((x, i) => x ? { ...x, ...(prevClaims[i] ? { claim:prevClaims[i] } : {}) } : null)
    : null;
  const assigned = GamesBoardParty.assignNames([...entryMap.values()], kept);
  seatNames = assigned.shown;
  rawSeatNames = assigned.raw;
  lastSeatLabels = assigned.labels;
  if (inMatch && assigned.labels.some(Boolean)) s.seatLabels = Array.from(assigned.labels, x => x || null);
  phoneNames = [];
  for (const [seat] of Object.entries(players)) {
    const idx = Number(seat) - 1;
    phoneNames[idx] = seatNames[idx];
  }
  lastSeatSig = JSON.stringify([players, seatNames, rawSeatNames, inMatch ? s.seatLabels : null]);
}
function seatsChanged(players, seats) {
  const before = lastSeatSig, named = phoneNames.join(), prevSeats = seatNames.join();
  nameSeats(players, seats);
  // Teammates and duplicate numbers can change while a match or lobby is open; keep phones in step.
  const same = lastSeatSig === before;
  if (companion?.seats && companion.session === s && !s.completed && phoneNames.join() !== named) broadcast();
  if (same && ($.querySelector(".lobby-status") || $.querySelector(".lobby-seats"))) return;
  if ($.querySelector(".lobby")) {
    markFits();
    spotlight(selectedGame);
  }
  // A new player takes an open seat on the setup page at once.
  if ($.querySelector(".setup") && !same && !document.querySelector("dialog[open]")) return intro(game);
  paintSeats();
  if (host && !same && (phoneNames.join() !== named || seatNames.join() !== prevSeats)) broadcast();
}

// Who plays. Oligopoly, You Know and Mafia seat people and computers side by side; the others offer their own line-ups.
const lineUps = {
  0: [["Two teams",2],["Co-operative",1]],
  1: [["Solo",1],["2 teams",2],["3 teams",3],["4 teams",4],["5 teams",5],["6 teams",6]],
  3: [["2 players",2],["3 players",3],["4 players",4],["Against the computer",2,true]],
  4: [["2 players",2],["3 players",3],["4 players",4],["Against the computer",2,true]],
  5: [["Against the computer",1,true],["2 players",2]],
  6: [["Against the computer",1],["2 players",2]],
};
const picked = {};
const seatPlans = { 2:["person","computer"], 7:["person","computer","computer"], 8:["person","computer","computer","computer","computer","computer"] }, mostSeats = { 2:4, 7:6, 8:10 }, fewestSeats = { 2:2, 7:2, 8:5 };
function roadSkill() {
  const raw = localStorage.getItem("strategy:3skill");
  const n = raw === null ? 1 : Number(raw);
  return Number.isInteger(n) && n >= 0 && n < 4 ? n : 1;
}
const roadQuick = () => localStorage.getItem("strategy:3pace") === "1";
const roadEdition = () => localStorage.getItem("strategy:3edition") === "classic" ? "classic" : "scenic";
// How a Classic match is won: on money alone, or on points for a full life.
const roadGoal = () => localStorage.getItem("strategy:3goal") === "life" ? "life" : "rich";
// The little games after every round.
const roadGames = () => localStorage.getItem("strategy:3games") !== "0";
function roadSetup() {
  const skill = roadSkill(), quick = roadQuick(), edition = roadEdition();
  GamesBoardRoads.use(edition);
  const choose = (id, title, about) => btn("<b>" + title + "</b><small>" + about + "</small>", () => {
    localStorage.setItem("strategy:3edition", id);
    intro(3);
  }, edition === id ? "on" : "");
  return '<div class="yk-house">' + choose("scenic", "Our edition", "Action cards, Pay Day promotions and a risky road.") +
    choose("classic", "Classic", "The traditional rules: lucky numbers, loans, shares and insurance.") + "</div>" + row((edition === "classic" ? btn("Hearts, learning and skills · " + (roadGoal() === "life" ? "On" : "Off"), () => {
    localStorage.setItem("strategy:3goal", roadGoal() === "life" ? "rich" : "life");
    intro(3);
  }) : "") + btn("Round games · " + (roadGames() ? "On" : "Off"), () => {
    localStorage.setItem("strategy:3games", roadGames() ? 0 : 1);
    intro(3);
  }) + btn("Driving · " + (quick ? "Quick" : "Full"), () => {
    localStorage.setItem("strategy:3pace", quick ? 0 : 1);
    intro(3);
  }) + btn("Computer · " + ["Beginner", "Casual", "Experienced", "Expert"][skill], () => {
    localStorage.setItem("strategy:3skill", (skill + 1) % 4);
    intro(3);
  }));
}
// Phones that can play at once. Codewords has six seats for each of its two teams.
const phoneRoom = i => i === 0 ? CODEWORDS_SEATS : seatPlans[i] ? mostSeats[i] : Math.max(...lineUps[i].map(([, n]) => n));
// The players in seat order. Trivial Chase and Guess Which have no computer to play an empty seat, so there everyone
// moves down to fill it. The other games do that only when a seat is beyond the last one they have.
function tableNames(i, room = phoneRoom(i)) {
  const names = roomNames();
  return [1, 5].includes(i) || names.length > room ? names.filter(Boolean) : names;
}
// Who sits where, arranged on the setup page by dragging people between columns. The draft is local to setup: the relay and
// existing saves stay untouched until Start. `order` holds, for every place, who sits there: an index into `ids`, or -1.
// In Codewords with phones, the even places are Team 1 and the odd ones Team 2. Places from `count` on are only watching.
const CODEWORDS_SEATS = 12;
let orderDraft = null;
function draftOrder(i, count, bots = [], empty = []) {
  const names = tableNames(i), room = roomNames(), sides = i === 0 && count === 2 && names.some(Boolean);
  const size = sides ? CODEWORDS_SEATS : Math.max(count, names.length);
  const claims = names.length === room.length ? seatClaims : seatClaims.filter((_, k) => room[k]);
  const physical = names.length === room.length ? room.map((_, k) => k) : room.flatMap((name, k) => name ? [k] : []);
  const ids = Array.from({ length:size }, (_, k) => names[k] ? "phone:" + (claims[k] || names[k]) : sides || k >= count ? "" : "seat:" + k);
  const signature = JSON.stringify([i, count, ids, names, bots, empty]), before = orderDraft;
  if (before?.signature === signature) return;
  const initial = ids.map((id, k) => id ? k : -1);
  let order = [...initial];
  // Somebody joined, left or changed seat: everyone who was already placed stays where they were put.
  if (before?.i === i && before.sides === sides && orderChanged()) {
    const left = new Set(initial.filter(k => k >= 0));
    order = Array(size).fill(-1);
    before.order.forEach((old, k) => {
      const now = old < 0 || k >= size ? -1 : ids.indexOf(before.ids[old]);
      if (!left.has(now) || sides && now !== old) return;
      order[k] = now;
      left.delete(now);
    });
    for (const old of left) {
      const free = sides && !before.ids.includes(ids[old]) ? smallerSide(order) : order[old] < 0 ? old : order.indexOf(-1);
      order[free] = old;
    }
    // Nobody watches while a place in the match is empty.
    if (!sides) for (let k = 0; k < count; k++) if (order[k] < 0) {
      const from = order.findLastIndex(old => old >= 0);
      [order[k], order[from]] = [order[from], -1];
    }
  }
  orderDraft = { i, count, signature, ids, initial, order, sides, selected:-1,
    phone:old => Boolean(names[old]), name:old => names[old] ? faced(names[old], physical[old] ?? old) :
      bots.includes(old) || empty.includes(old) ? "Computer" : (i > 6 ? "Player " : "Team ") + (old + 1) };
}
const orderChanged = () => orderDraft.order.some((old, k) => old !== orderDraft.initial[k]);
const sidePlaces = team => Array.from({ length:CODEWORDS_SEATS / 2 }, (_, k) => k * 2 + team);
const smallerSide = order => {
  const free = [0, 1].map(team => sidePlaces(team).filter(k => order[k] < 0));
  return free[1].length > free[0].length ? free[1][0] : free[0][0];
};
function arrange(order) {
  orderDraft.order = order;
  orderDraft.selected = -1;
  intro(orderDraft.i);
}
function swapPlaces(a, b) {
  const order = [...orderDraft.order];
  [order[a], order[b]] = [order[b], order[a]];
  arrange(order);
}
// Moves a player to the end of the other team. Six phones fit in each.
function joinSide(from, team) {
  const free = sidePlaces(team).find(k => orderDraft.order[k] < 0);
  if (from % 2 !== team && free !== undefined) swapPlaces(from, free);
  else intro(orderDraft.i);
}
function mixPlaces() {
  const { order, count, sides } = orderDraft, people = shuffle(order.filter(old => old >= 0));
  if (!sides) return arrange(order.map((_, k) => people[k] ?? -1));
  // Two even teams. With an odd number, the extra player lands on either one.
  const first = Math.floor(gameRandom() * 2), mixed = Array(order.length).fill(-1);
  people.forEach((old, k) => mixed[k - k % 2 + (k + first) % 2] = old);
  arrange(mixed);
}
// With a remote or keyboard: choose one person, then whoever they swap with. In two teams one press moves them across.
function pickPlace(k) {
  const { sides, selected, i } = orderDraft;
  if (sides) return joinSide(k, 1 - k % 2);
  if (selected >= 0 && selected !== k) return swapPlaces(selected, k);
  orderDraft.selected = selected === k ? -1 : k;
  intro(i);
}
const placeCard = (k, label, go = () => pickPlace(k), kind = "") => btn(label, go, "place-card " + kind + (orderDraft.selected === k ? " picked" : ""))
  .replace("<button", '<button data-place="' + k + '" aria-pressed="' + (orderDraft.selected === k) + '"');
// The columns: one for each team, and one for anybody without a seat in this match.
function teamColumns() {
  const { order, count, sides, phone, name } = orderDraft, colors = GamesBoardParty.seats;
  // With no phones in the room, everybody is on this screen and nobody needs telling.
  const phones = order.some(old => old >= 0 && phone(old));
  const who = k => "<b>" + name(order[k]) + "</b>" + (phone(order[k]) || !phones && name(order[k]) !== "Computer" ? "" : "<small>" + (name(order[k]) === "Computer" ? "No phone here" : "On this screen") + "</small>");
  const column = (title, color, places, drop, none = "") => '<div class="team-column" data-drop="' + drop + '" style="--team:' + color + '"><h3>' + title + "</h3>" +
    (places.map(k => placeCard(k, who(k))).join("") || "<p>" + none + "</p>") + "</div>";
  const watching = order.flatMap((old, k) => !sides && k >= count && old >= 0 ? [k] : []);
  const columns = sides ? CodewordsData.teams.map((team, t) => column(team.symbol + " Team " + (t + 1), team.color, sidePlaces(t).filter(k => order[k] >= 0), t,
    "Team " + (t + 1) + " has no phone yet. Drag somebody here, or play this team on the TV.")) :
    Array.from({ length:count }, (_, k) => column(k + 1, colors[k % 10], [k], k));
  if (watching.length) columns.push(column("👀 Watching", "#7f979c", watching, watching[0]));
  return '<div class="team-columns' + (sides || columns.length > 4 ? "" : " in-line") + '" style="--n:' + columns.length + '">' + columns.join("") + "</div>";
}
// Beside the heading above the places. Where a press on a place changes who plays there, moving needs a button of its own.
function placeTools(changes = false) {
  const { order, sides, selected } = orderDraft;
  if (order.filter(old => old >= 0).length < 2) return "";
  return '<div class="row place-tools">' + btn("🎲 Shuffle", mixPlaces, "place-mix") + (orderChanged() ? btn("Put back", () => arrange([...orderDraft.initial]), "place-reset") : "") +
    (changes ? btn(selected !== -1 ? "Cancel" : "Swap seats", () => { orderDraft.selected = selected === -1 ? -2 : -1; intro(orderDraft.i); }, "place-swap") : "") +
    "<small>" + (selected === -2 ? "Now select who to move." : selected >= 0 ? "Now select who to swap with." : sides ? "Drag people across, or select one to switch team." : "Drag one onto another to swap.") + "</small></div>";
}
// Dragging with a mouse or a finger. A press that hardly moves is still an ordinary press.
let dragged = false;
addEventListener("click", e => {
  // A remote or keyboard press has no detail, and never ends a drag.
  if (!dragged || !e.detail) return;
  dragged = false;
  if (e.target.closest?.(".setup")) {
    e.stopPropagation();
    e.preventDefault();
  }
}, true);
addEventListener("pointerdown", e => {
  const card = e.target.closest?.(".setup [data-place]"), draft = orderDraft;
  dragged = false;
  if (!card || e.button || !draft) return;
  const signature = draft.signature, from = +card.dataset.place, { clientX:x, clientY:y, pointerId } = e, live = new AbortController();
  let moving = false, target = null;
  const aim = e => {
    const over = document.elementFromPoint(e.clientX, e.clientY), next = over?.closest(".setup [data-place], .setup [data-drop]");
    if (next === target) return;
    target?.classList.remove("drop-here");
    target = next && next !== card ? next : null;
    target?.classList.add("drop-here");
  };
  const end = drop => e => {
    if (e.pointerId !== pointerId) return;
    live.abort();
    if (!moving) return;
    if (drop) aim(e);
    dragged = drop;
    setTimeout(() => { dragged = false; });
    target?.classList.remove("drop-here");
    card.classList.remove("dragging");
    card.style.translate = "";
    // Someone may have joined meanwhile, which draws the page again and can move people.
    if (!drop || !target || !card.isConnected || orderDraft?.signature !== signature) return;
    if (draft.sides) return joinSide(from, +(target.closest("[data-drop]").dataset.drop));
    const to = +(target.dataset.place ?? target.dataset.drop);
    if (to !== from) swapPlaces(from, to);
  };
  addEventListener("pointermove", e => {
    if (e.pointerId !== pointerId || !moving && Math.hypot(e.clientX - x, e.clientY - y) < 8) return;
    moving = true;
    card.classList.add("dragging");
    card.style.translate = e.clientX - x + "px " + (e.clientY - y) + "px";
    aim(e);
  }, { signal:live.signal });
  addEventListener("pointerup", end(true), { signal:live.signal });
  addEventListener("pointercancel", end(false), { signal:live.signal });
});

let closing = false;
async function startOrdered(i, room, n, solo, bots = null, empty = []) {
  if (closing) return;
  const { order, sides } = orderDraft;
  if (!orderChanged()) return begin(i, room, () => start(n, solo, bots, empty));
  const names = roomNames();
  const physical = names.map((name, k) => name ? k + 1 : 0);
  const seats = tableNames(i).length === names.length ? physical : physical.filter(Boolean);
  const arranged = order.map(old => seats[old] || 0);
  if (host && names.some(Boolean)) {
    closing = true;
    try {
      const response = await hostRequest("seats", JSON.stringify({ order:arranged, claims:seatClaims.filter(Boolean) }));
      if (!response.ok) throw new Error("Line-up changed");
      const [lobby, held] = await Promise.all([fetch("lobby", { cache:"no-store" }), hostRequest("seats")]);
      seatsChanged((await lobby.json()).players, await held.json());
    } catch {
      orderDraft = null;
      if (game === i && $.querySelector(".setup")) {
        intro(i);
        alert("Could not move everyone to their new places. Check the players and try again.");
      }
      return;
    } finally {
      closing = false;
    }
    if (game !== i || !$.querySelector(".setup")) return;
  }
  const moved = list => list && order.flatMap((old, k) => k < n && list.includes(old) ? [k] : []);
  start(n, solo, moved(bots), moved(empty), sides ? null : order.slice(0, n));
}
async function begin(i, room, go) {
  if (closing) return;
  const names = roomNames(), gap = names.includes("");
  if (!host || !gap || tableNames(i, room).length === names.length) return go();
  closing = true;
  try {
    await hostRequest("seats", "{}");
    const [lobby, seats] = await Promise.all([fetch("lobby", { cache:"no-store" }), hostRequest("seats")]);
    seatsChanged((await lobby.json()).players, await seats.json());
  } catch (error) {
    console.warn("Could not close the gaps between the seats", error);
  } finally {
    closing = false;
  }
  if (game === i && $.querySelector(".setup")) go();
}
// Two teams or one, in the match or on the setup page. In two teams, odd seats play for Team 1 and even seats for Team 2.
const codewordsTeams = () => Number.isInteger(s.step) ? teams : lineUps[0][picked[0] ?? 0][1];
function lineUp(i) {
  const names = tableNames(i), joined = names.length;
  if (!seatPlans[i]) {
    const list = lineUps[i];
    // Until someone chooses, follow the number of phones at the table.
    // Teams share seats when there are more phones than teams.
    const seats = Math.min(Math.max(joined, 1), Math.max(...list.map(([, n]) => n)));
    const match = list.findIndex(([, n, solo]) => n === seats && (joined > 1 ? !solo : solo || n === 1 && i !== 0));
    const at = picked[i] ?? Math.max(0, match);
    const [, n, solo] = list[at], room = i === 0 ? CODEWORDS_SEATS : solo ? 1 : n;
    // Whoever picks a number of players is counting people who share this screen.
    const empty = picked[i] === undefined && GamesBoardCover.supported(i) ? [...names.keys()].filter(k => k < n && !names[k]) : [];
    const note = empty.length ? "<p>" + (empty.length > 1 ? "Seats " : "Seat ") + empty.map(k => k + 1).join(" and ") + (empty.length > 1 ? " are" : " is") +
      " empty, so the computer plays there. Somebody without a phone? Select " + list[at][0] + " and they play on this screen.</p>" : "";
    draftOrder(i, solo ? 1 : n, [], empty);
    return { html:'<div class="choices">' + list.map(([label], k) => btn(label, () => { picked[i] = k; intro(i); }, k === at ? "on" : "")).join("") + "</div>" + (orderDraft.sides || orderDraft.ids.filter(Boolean).length > 1 && i !== 0 ? teamColumns() : "") + note,
      begin:() => startOrdered(i, room, n, !!solo, null, empty) };
  }
  // Mafia is for people: once there are enough phones, the computers stay out unless somebody asks for them.
  const people = i === 8 && !picked[8] && joined >= fewestSeats[8];
  const needed = Math.max(people ? 0 : seatPlans[i].length, Math.min(mostSeats[i], joined));
  const plan = Array.from({ length: needed }, (_, k) => names[k] ? "person" : k < joined && !picked[i] ? "computer" : (seatPlans[i][k] || "person"));
  if (!plan.includes("person")) plan[0] = "person";
  const pieces = (i === 8 ? Array(10).fill("🏠") : ["✈️","⛵","🚂","🎈","🚲","🛹"]).slice(0, mostSeats[i]), colors = GamesBoardParty.seats;
  const bots = plan.flatMap((kind, k) => kind === "computer" ? [k] : []);
  draftOrder(i, plan.length, bots);
  const swapping = orderDraft.selected !== -1;
  // Each tile is a place at the table, and `at` is whoever has been put there.
  const tiles = pieces.map((piece, k) => {
    if (k > plan.length) return "";
    const open = k === plan.length, at = open ? k : orderDraft.order[k], phone = names[at], kind = at < plan.length ? plan[at] : "person";
    const last = at === plan.length - 1 && at >= fewestSeats[i];
    const next = () => {
      picked[i] = true;
      if (open) seatPlans[i] = [...plan, "computer"];
      else if (kind === "person" && !(plan.filter(x => x === "person").length === 1)) seatPlans[i] = plan.with(at, "computer");
      else if (kind === "computer" && last) seatPlans[i] = plan.slice(0, -1);
      else seatPlans[i] = plan.with(at, "person");
      intro(i);
    };
    const room = roomNames(), physical = names.length === room.length ? room.map((_, idx) => idx) : room.flatMap((name, idx) => name ? [idx] : []);
    const words = open ? "<b>Add a seat</b><small>Up to " + ({ 4:"four", 6:"six", 10:"ten" })[mostSeats[i]] + "</small>" :
      "<b>" + (phone ? faced(phone, physical[at] ?? at) : kind === "person" ? "Player " + (at + 1) : "Computer") + "</b><small>" +
      (swapping ? orderDraft.selected === k ? "Moving" : orderDraft.selected < 0 ? "Move" : "Swap with" : phone ? "On their phone" : kind === "person" ? "Shares this screen" : last ? "Select to remove" : "Select to change") + "</small>";
    const face = "<i>" + (open ? "+" : piece) + "</i>" + words;
    return (open ? btn(face, next, "seat open") : placeCard(k, face, swapping || phone ? () => pickPlace(k) : next, "seat " + kind))
      .replace("<button", '<button style="--team:' + colors[k] + '"');
  }).join("");
  return { html:'<div class="seats">' + tiles + "</div>", changes:true, begin:() => startOrdered(i, plan.length, plan.length, bots.length > 0, bots) };
}
// The full cover. The Classic edition of The Road of Life has its own.
const coverArt = i => GamesBoardBoxArt[i === 3 && globalThis.GamesBoardRoad?.edition === "classic" ? "3-classic" : i];
function intro(i) {
  if (!GamesBoardLoader.ready(i)) return GamesBoardLoader.open(i, false, () => intro(i));
  GamesBoardLoader.cancel();
  // Changing an option redraws the page, so the remote stays on the button that was pressed.
  const buttons = () => [...$.querySelectorAll(".setup button")];
  const held = $.querySelector(".setup")?.dataset.game === String(i) ? buttons().indexOf(document.activeElement) : -1;
  if (!$.querySelector(".setup")) orderDraft = null;
  selectedGame = game = i;
  s = {};
  actions = [];
  const favourite = readData("favourites", []).includes(i), { html, begin, changes } = lineUp(i);
  const options = [() => orbitSettings(), () => quizSettings(), () => strategySetup(2), roadSetup, () => strategySetup(4), () => guessWhichSettings(), () => seaSetup(), () => knowSettings(), () => mafiaSettings()][i]();
  show('<section class="setup" data-game="' + i + '" style="--cover:url(' + coverArt(i) + ');--box:' + boxColors[i] + '"><div class="setup-card">' +
    '<div class="meta">' + playersLine(i) + "</div><h1>" + games[i][0] + "</h1><p>" + (typeof games[i][3] === "function" ? games[i][3]() : games[i][3]) + "</p>" +
    '<div class="setup-who"><h2>Who’s playing</h2>' + (html.includes("data-place") ? placeTools(changes) : "") + "</div>" + html + (options ? '<h2>Options</h2><div class="options">' + options + "</div>" : "") +
    '<div class="row setup-go">' + btn("Start game", begin, "primary setup-start") +
    btn(symbol("star") + (favourite ? " Favourite" : " Add favourite"), () => toggleFavourite(i)) + btn("⏱ Pace: " + GamesBoardBeat.names[GamesBoardBeat.pace()], () => {
      GamesBoardBeat.choose(GamesBoardBeat.pace() + 1);
      intro(i);
    }, "setup-pace").replace("<button", '<button title="' + GamesBoardBeat.about[GamesBoardBeat.pace()] + '"') +
    // Mafia and the quiz show fill the screen already.
    (i === 8 || i === 1 && localStorage.getItem("gamesboard:quiz-style") !== "wheel" ? "" : btn("⤢ View: " + (document.body.classList.contains("big-board") ? "Close-up" : "Normal"), () => {
      localStorage.setItem("gamesboard:big-board", document.body.classList.toggle("big-board") ? "1" : "0");
      intro(i);
    }, "setup-board")) +
    "</div></div>" +
    '<aside class="setup-steps"><h2>How it works</h2></aside></section>', 1);
  $.querySelector(".setup-steps").append(GamesBoardParty.steps(games[i][0] + (i === 1 && localStorage.getItem("gamesboard:quiz-style") === "wheel" ? " wheel" : "") + (i === 3 && roadEdition() === "classic" && roadGoal() === "life" ? " for a full life" : "")));
  paintSeats();
  // A remote cannot scroll, so on a big screen a long page is set closer together, then a little smaller, until it fits.
  const card = $.querySelector(".setup-card");
  if (innerWidth >= 1000) card.classList.toggle("tight", card.scrollHeight > card.clientHeight + 1);
  if (innerWidth >= 1000) for (let size = parseFloat(getComputedStyle(card).fontSize), least = Math.max(11, size * .76); size > least && card.scrollHeight > card.clientHeight + 1; size -= .5) card.style.fontSize = size - .5 + "px";
  (buttons()[held] || $.querySelector(".setup-start")).focus();
  // Fetch the table while people choose, after this page has been drawn. The Road of Life also starts its pictures.
  const setup = $.querySelector(".setup");
  requestAnimationFrame(() => setTimeout(() => GamesBoardLoader.prepare(i, true).then(() => {
    if (i === 3) roadPaintAhead();
    if (!setup?.isConnected || innerWidth <= 700 || matchMedia("(max-aspect-ratio: 4/3)").matches) return;
    const preview = i === 4 ? islesPreview() : i === 0 ? wordsPreview() : i === 7 ? knowPreview() : null;
    if (!preview) return;
    preview.classList.add("setup-preview");
    preview.setAttribute("aria-hidden","true");
    if (preview.dataset.tint) setup.style.setProperty("--box",preview.dataset.tint);
    setup.classList.add("has-preview");
    setup.prepend(preview);
  }, () => {}), 60));
}
