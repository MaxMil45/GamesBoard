// The town on the TV: a 1930s city street in the rain, with one house for every player, drawn in code. It stays on the page for the whole match, so
// the sun can set and rise, and it only ever shows what everybody at the table may know.
globalThis.mafiaTown = (names, colors) => {
  const n = names.length, root = document.createElement("div"), front = Math.ceil(n / 2), back = n - front;
  // Seats run along the front street and then along the hill behind it.
  const spots = names.map((_, i) => i < front ? { x:800 + (i - (front - 1) / 2) * Math.min(300, 1450 / front), y:690, k:1.06 } :
    { x:800 + (i - front - (back - 1) / 2) * Math.min(300, 1450 / front), y:428, k:.88 });
  // Brick and stone after rain, darkest first, so the players' colours are the brightest things in the street.
  const walls = ["#3b2c35","#2b3546","#43323a","#2f3b3f","#383150","#2c3c3a","#46373a","#2d3350","#443a33","#363945"];
  // Five rooflines of the 1930s: a stepped tower, a cornice with a water tank, a crown, a fan and twin blocks.
  const roofs = [
    "M-82 -168H82V-182H52V-198H24V-212H-24V-198H-52V-182H-82Z",
    "M-86 -168H86V-180H78V-190H-78V-180H-86Z",
    "M-82 -168H82V-196H64V-182H42V-200H20V-186H-20V-200H-42V-182H-64V-196H-82Z",
    "M-82 -168H82V-180H62Q48 -212 0 -212Q-48 -212 -62 -180H-82Z",
    "M-82 -168H82V-206H32V-184H-32V-206H-82Z",
  ];
  const panes = [-152,-104].flatMap(y => [-62,-13,36].map(x => [x, y, 26, 34])).concat([[-66,-46,38,34],[28,-46,38,34]]);
  const windows = panes.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join("");
  const bars = panes.map(([x, y, w, h]) => `M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`).join("");
  // What each house's neon sign shows: a hat, a cocktail, a playing card, a music note and a star.
  const signs = ["M-15 7H15M-9 7V-4Q-9 -10 0 -7Q9 -10 9 -4V7M-9 2H9","M-12 -10H12L0 3ZM0 3V13M-7 13H7M3 -5L9 -15","M-9 -13H9V13H-9ZM0 -6L5 0L0 6L-5 0Z",
    "M-7 9V-11L10 -14V6M-7 9A4 4 0 1 1 -8 6M10 6A4 4 0 1 1 9 3","M0 -14L4 -4L14 -4L6 3L9 13L0 7L-9 13L-6 3L-14 -4L-4 -4Z"];
  const at = ({ x, y, k }) => `transform="translate(${x} ${y}) scale(${k})"`;
  const order = spots.map((_, i) => i).sort((a, b) => spots[a].y - spots[b].y);
  const house = i => `<g ${at(spots[i])} class="mf-house" data-seat="${i}"><path d="M-112 4H112L96 22H-96Z" fill="#0006"/>
    ${i % 5 === 1 ? '<path d="M30 -190V-206M62 -190V-206M46 -190V-206" stroke="#14161f" stroke-width="4"/><path d="M26 -206H66V-234H26ZM22 -234L46 -250L70 -234Z" fill="#33262a"/>' : ""}
    ${i % 5 === 0 || i % 5 === 3 ? '<path d="M0 -210V-244" stroke="#9aa3b8" stroke-width="3"/>' : ""}
    <path d="${roofs[i % 5]}" fill="${walls[i]}"/><path d="${roofs[i % 5]}" fill="#fff1"/><path d="M-78 -168H78V0H-78Z" fill="${walls[i]}"/>
    <path d="M-78 -168H-70V0H-78ZM-26 -168H-24V-60H-26ZM24 -168H26V-60H24Z" fill="#fff" opacity=".1"/><path d="M40 -168H78V0H40Z" fill="#000" opacity=".22"/>
    <path d="M-84 -168H84V-161H-84Z" fill="${colors[i]}"/><path d="M-80 -64H80V-57H-80Z" fill="#c9a56a"/>
    <path d="${windows}" fill="#141a28" stroke="#0a0d16" stroke-width="3"/><path d="${windows}" fill="url(#mf-pane)"/><path d="${bars}" stroke="#0a0d16" stroke-width="2"/>
    <path d="M-17 0V-46H17V0Z" fill="#0d1018" stroke="#c9a56a" stroke-width="3"/><path d="M0 -44V0" stroke="#c9a56a" stroke-width="2"/>
    ${[-47, 47].map(x => `<path d="M${x - 24} -57H${x + 24}L${x + 28} -44H${x - 28}Z" fill="${colors[i]}"/><path d="M${x - 24} -57H${x + 24}L${x + 28} -44H${x - 28}Z" fill="#0003"/>`).join("")}</g>`;
  const neon = i => `<g ${at(spots[i])} class="mf-neon" data-seat="${i}"><path d="M78 -140H92" stroke="#12151f" stroke-width="4"/><rect x="88" y="-164" width="38" height="46" rx="6" fill="#0b0e18" stroke="${colors[i]}" stroke-width="2.500"/>
    <circle cx="107" cy="-141" r="62" fill="url(#mf-neon${i})"/><path transform="translate(107 -141)" d="${signs[i % 5]}" fill="none" stroke="${colors[i]}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g>`;
  const light = i => `<g ${at(spots[i])} class="mf-light" data-seat="${i}"><path d="${windows}" fill="#ffc766"/><path d="${windows}" fill="url(#mf-lamp)"/><path d="${bars}" stroke="#5b3a1c" stroke-width="2"/>
    <ellipse cx="0" cy="-84" rx="150" ry="120" fill="url(#mf-glow)"/><path d="M-66 24H-28L-34 78H-72ZM28 24H66L72 78H34Z" fill="url(#mf-wet)"/></g>`;
  // Boards across the windows and a stone by the door for someone who has gone.
  const grave = i => `<g ${at(spots[i])} class="mf-grave" data-seat="${i}"><path d="M-66 -150L-32 -122M-32 -150L-66 -122M32 -102L66 -74M66 -102L32 -74M-70 -44L-26 -14M26 -44L70 -14" stroke="#6b5140" stroke-width="7"/>
    <path d="M62 8V-42Q62 -66 84 -66Q106 -66 106 -42V8Z" fill="#8c94a3" stroke="#1a1f2c" stroke-width="4"/><path d="M84 -54V-30M75 -45H93" stroke="#1a1f2c" stroke-width="5"/></g>`;
  // The city behind: blocks with setbacks. The same picture every time.
  let seed = 1931;
  const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  function blocks(base, low, tall, wide) {
    let body = "", lit = "";
    for (let x = -900; x < 2500;) {
      const w = wide * (.6 + rnd() * .8), h = low + rnd() ** 2 * tall, step = w * .16;
      body += `M${x | 0} ${base}V${base - h * .7 | 0}H${x + step | 0}V${base - h * .9 | 0}H${x + 2 * step | 0}V${base - h | 0}H${x + w - 2 * step | 0}V${base - h * .9 | 0}H${x + w - step | 0}V${base - h * .7 | 0}H${x + w | 0}V${base}Z`;
      if (h > low + tall * .5) body += `M${x + w / 2 - 2 | 0} ${base - h | 0}l2 -${h * .22 | 0}l2 ${h * .22 | 0}Z`;
      for (let y = base - h * .66; y < base - 12; y += 13) for (let a = 8; a < w - 8; a += 11) if (rnd() < .3) lit += `M${x + a | 0} ${y | 0}h4v6h-4Z`;
      x += w + rnd() * 6;
    }
    return { body, lit };
  }
  const far = blocks(400, 110, 330, 92), near = blocks(424, 60, 170, 124);
  const lamp = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V-150M0 -150Q0 -170 20 -170M-7 0H7" stroke="#0b0e17" stroke-width="6" fill="none"/><path d="M12 -170H32L36 -160H8Z" fill="#0b0e17"/><g class="mf-dark"><ellipse cx="22" cy="-154" rx="8" ry="5" fill="#ffe9b8"/><path d="M14 -156H30L92 6H-48Z" fill="url(#mf-beam)"/><ellipse cx="22" cy="6" rx="84" ry="15" fill="#ffcf7a" opacity=".22"/></g></g>`;
  const car = (x, y, k, paint) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="3" rx="112" ry="9" fill="#0008"/><path d="M-104 -18Q-104 -36 -78 -38L-46 -42Q-34 -74 -8 -76H30Q52 -76 60 -42L88 -38Q106 -36 106 -16V-8H-104Z" fill="${paint}"/><path d="M-36 -44Q-28 -66 -8 -67H6V-44ZM14 -67H28Q44 -67 50 -44H14Z" fill="#7f93b066"/>
    <path d="M-104 -10Q-100 -42 -72 -42Q-46 -42 -40 -10ZM36 -10Q42 -42 70 -42Q98 -42 106 -10Z" fill="#0c0f18"/>${[-70, 70].map(c => `<circle cx="${c}" cy="-12" r="19" fill="#07090f"/><circle cx="${c}" cy="-12" r="9" fill="#c9cfdd"/>`).join("")}<path d="M-108 -14H108" stroke="#aab2c4" stroke-width="3"/>
    <g class="mf-dark"><circle cx="-104" cy="-28" r="6" fill="#fff3cf"/><path d="M-106 -32L-330 -62V22Z" fill="url(#mf-head)"/></g></g>`;
  root.className = "mf-town day";
  root.innerHTML = `<svg viewBox="0 0 1600 780" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>
    <linearGradient id="mf-day" x2="0" y2="1"><stop stop-color="#33465e"/><stop offset=".45" stop-color="#7d8596"/><stop offset=".75" stop-color="#e0ab7e"/></linearGradient>
    <linearGradient id="mf-night" x2="0" y2="1"><stop stop-color="#04060f"/><stop offset=".45" stop-color="#121534"/><stop offset=".75" stop-color="#40264a"/></linearGradient>
    <linearGradient id="mf-road" x2="0" y2="1"><stop stop-color="#3a4050"/><stop offset=".5" stop-color="#1e222e"/><stop offset="1" stop-color="#12151e"/></linearGradient>
    <linearGradient id="mf-mist" x2="0" y2="1"><stop stop-color="#e6c3a4" stop-opacity="0"/><stop offset="1" stop-color="#e6c3a4" stop-opacity=".5"/></linearGradient>
    <linearGradient id="mf-pane" x2="1" y2="1"><stop stop-color="#a9b9d0" stop-opacity=".5"/><stop offset=".6" stop-color="#a9b9d0" stop-opacity=".08"/></linearGradient>
    <linearGradient id="mf-lamp" x2="0" y2="1"><stop stop-color="#fff2c9"/><stop offset="1" stop-color="#ff9d3f" stop-opacity=".3"/></linearGradient>
    <linearGradient id="mf-wet" x2="0" y2="1"><stop stop-color="#ffc766" stop-opacity=".5"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></linearGradient>
    <linearGradient id="mf-beam" x2="0" y2="1"><stop stop-color="#ffdf9e" stop-opacity=".34"/><stop offset="1" stop-color="#ffdf9e" stop-opacity="0"/></linearGradient>
    <linearGradient id="mf-head" x1="1" x2="0"><stop stop-color="#fff0c4" stop-opacity=".5"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></linearGradient>
    <linearGradient id="mf-sky" x2="0" y1="1" y2="0"><stop stop-color="#cfd9ff" stop-opacity=".3"/><stop offset="1" stop-color="#cfd9ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="mf-glow"><stop stop-color="#ffb84d" stop-opacity=".42"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
    <radialGradient id="mf-dawn"><stop stop-color="#ffe2b4"/><stop offset=".25" stop-color="#ffcf94" stop-opacity=".7"/><stop offset="1" stop-color="#ffb074" stop-opacity="0"/></radialGradient>
    <radialGradient id="mf-halo"><stop offset=".3" stop-color="#f3e9cf" stop-opacity=".35"/><stop offset="1" stop-color="#f3e9cf" stop-opacity="0"/></radialGradient>
    ${colors.map((c, i) => `<radialGradient id="mf-neon${i}"><stop stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><marker id="mf-tip${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`).join("")}</defs>
    <rect x="-900" y="-600" width="3400" height="1400" fill="url(#mf-day)"/><g class="mf-dark"><rect x="-900" y="-600" width="3400" height="1400" fill="url(#mf-night)"/>
      <path d="M300 420L20 -500H190L330 420ZM1250 420L1330 -500H1520L1280 420Z" fill="url(#mf-sky)"/></g>
    <g class="mf-sun"><circle cx="1330" cy="250" r="260" fill="url(#mf-dawn)"/></g>
    <path d="${far.body}" fill="#56607a"/><path class="mf-dark" d="${far.body}" fill="#161a36"/><path class="mf-dark" d="${far.lit}" fill="#ffc36b" opacity=".6"/>
    <rect x="-900" y="180" width="3400" height="250" fill="url(#mf-mist)"/>
    <path d="${near.body}" fill="#343c52"/><path class="mf-dark" d="${near.body}" fill="#0c0f22"/><path class="mf-dark" d="${near.lit}" fill="#ffcf82" opacity=".8"/>
    <path d="M-900 418H2500V900H-900Z" fill="url(#mf-road)"/><path d="M-900 418H2500V434H-900Z" fill="#4b5164"/><path d="M-900 520H2500" stroke="#c9a56a" stroke-width="3" stroke-dasharray="46 40" opacity=".45"/>
    ${Array.from({ length:46 }, (_, k) => `<path d="M${-880 + k * 733 % 3380} ${450 + k * 97 % 320}h${50 + k * 37 % 130}" stroke="#c4cee2" stroke-width="2" opacity="${.05 + k % 4 * .025}"/>`).join("")}
    ${[[-20,436,.8],[1590,436,.8]].map(t => lamp(...t)).join("")}
    ${order.filter(i => i >= front).map(house).join("")}
    ${car(1790, 560, .9, "#4a1f2a")}${car(-190, 560, .9, "#22304a")}
    <path d="M-900 676H2500V700H-900Z" fill="#4b5164"/><path d="M-900 700H2500V706H-900Z" fill="#0a0c14"/>
    ${[[-60,690,1.15],[1630,690,1.15]].map(t => lamp(...t)).join("")}${order.filter(i => i < front).map(house).join("")}
    <rect class="mf-dark mf-shade" x="-900" y="-600" width="3400" height="1500" fill="#070a1f"/>
    <g class="mf-moon"><circle cx="262" cy="86" r="150" fill="url(#mf-halo)"/><circle cx="262" cy="86" r="52" fill="#f6efd9"/><path d="M240 62a13 9 0 1 0 2 0ZM274 92a18 12 0 1 0 2 0ZM282 58a7 5 0 1 0 2 0Z" fill="#d9cfb4"/></g>
    ${names.map((_, i) => light(i)).join("")}${names.map((_, i) => neon(i)).join("")}${names.map((_, i) => grave(i)).join("")}<g class="mf-lines"></g>
    ${spots.map((p, i) => `<g class="mf-name" data-seat="${i}" transform="translate(${p.x} ${p.y + 26})"><rect x="-104" y="-20" width="208" height="42" rx="6" fill="#0b0e18" stroke="${colors[i]}" stroke-width="3"/><text class="who" y="9"></text><text class="role" y="46"></text>
      <g class="mf-count" transform="translate(96 -24)"><rect x="-46" y="-25" width="92" height="50" rx="25" fill="#ffd98a" stroke="#0b0e18" stroke-width="4"/><circle r="25" fill="#d8283c" stroke="#fff" stroke-width="4"/><text y="10"></text></g></g>`).join("")}</svg><div class="mf-says"></div>`;
  const svg = root.firstChild, each = (q, fn) => root.querySelectorAll(q).forEach(node => fn(node, +node.dataset.seat));
  const says = root.querySelector(".mf-says");
  // From one house to another, over the roofs.
  function arrow(from, to) {
    const a = spots[from], b = spots[to], x1 = a.x, y1 = a.y - 70 * a.k, x2 = b.x + (from - (n - 1) / 2) * 13, y2 = b.y - 150 * b.k;
    return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 60 - Math.abs(x1 - x2) * .16} ${x2} ${y2}" stroke="${colors[from]}" marker-end="url(#mf-tip${from})"/>`;
  }
  function update(v, called, roles) {
    root.classList.toggle("day", !["night","roles"].includes(v.phase));
    each(".mf-name", (node, i) => {
      node.querySelector(".who").textContent = called[i].length > 14 ? called[i].slice(0, 13) + "…" : called[i];
      node.querySelector(".role").textContent = v.known[i] && !v.alive[i] ? roles[v.known[i]].name : "";
      node.classList.toggle("gone", !v.alive[i]);
      const pointing = v.phase === "day", votes = v.phase === "verdict" ? v.last.count[i] : pointing ? v.points.filter((to, from) => to === i && v.alive[from]).length : 0;
      node.querySelector(".mf-count").style.display = votes ? "" : "none";
      node.querySelector(".mf-count").classList.toggle("pointing", pointing);
      node.querySelector(".mf-count text").textContent = pointing ? "👉 " + votes : votes;
    });
    each(".mf-house, .mf-neon", (node, i) => node.classList.toggle("gone", !v.alive[i]));
    each(".mf-grave", (node, i) => node.classList.toggle("on", !v.alive[i]));
    // A light goes out when that player has finished for the night. In the morning they come on again one by one, for everyone who woke up.
    each(".mf-light", (node, i) => {
      node.style.transitionDelay = v.waking ? .7 + i * 1.6 / n + "s" : "";
      node.classList.toggle("on", v.alive[i] && (v.phase === "morning" ? !v.dark?.includes(i) : ["night","roles"].includes(v.phase) && !v.done[i]));
    });
    const lines = v.phase === "verdict" ? v.last.votes : v.points;
    root.querySelector(".mf-lines").innerHTML = lines.map((to, from) => to === null || to >= n ? "" : arrow(from, to)).join("");
    says.replaceChildren();
    if (v.phase !== "day") return;
    // What the computers have to say for themselves.
    const box = svg.getBoundingClientRect(), scale = Math.min(box.width / 1600, box.height / 780);
    for (const c of v.claims) {
      const bubble = document.createElement("div"), p = spots[c.from];
      bubble.textContent = "I looked into " + called[c.seat] + ". " + (c.mafia ? "Mafia!" : "Not Mafia.");
      bubble.style.left = box.width / 2 + (p.x - 800) * scale + "px";
      bubble.style.top = box.height - (780 - p.y + 222 * p.k) * scale + "px";
      says.append(bubble);
    }
  }
  return { root, update };
};
