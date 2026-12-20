function isles() {
  const C = GamesBoardIsles;
  if (!s.campaign) {
    s.campaign = C.launch(teams);
    const offset = rand(teams);
    s.campaign.owners = s.campaign.owners.map(owner => owner < 0 ? -1 : (owner + offset) % teams);
  }
  const map = s.campaign;
  const prefs = s.settings ||= strategyPreferences(4);
  map.capitals ||= [0, 19, 4, 15].slice(0, teams);
  map.supply ||= Array(teams).fill(2);
  const teamName = i => s.solo && i === 1 ? "AI" : player(i);
  const badgeCode = i => s.solo && i === 1 ? "AI" : "T" + (i + 1);
  const totals = () => map.supply.map((_, i) => C.points(map, i));
  const regionNames = ["Northern Reach", "Misty Sound", "Coral Strait", "Sunfall Sea"];
  const regionShort = ["NORTH REACH", "MISTY", "CORAL", "SUNFALL"];

  function order(i) {
    const roll = 1 + rand(6);
    const p = C.command(map, turn, i, s.boost, roll);
    const verb = p.action === "Fortify" ? "fortified" :
      p.action === "Claim" ? "settled" : p.won ? "captured" : "failed to take";
    const detail = p.action === "Attack" ? ` · ${roll} + ${p.bonus} vs ${p.target}` : "";
    s.log = teamName(turn) + " " + verb + " " + C.names[i] + detail;
    s.latest = i;
    s.boost = false;
    delete s.target;
    sound(p.won ? "hit" : "miss");
    // Reverse initiative each round to balance final attacks.
    const upcoming = s.step + 1;
    turn = Math.floor(upcoming / teams) % 2 ? teams - 1 - upcoming % teams : upcoming % teams;
    score = totals();
    if (++s.step >= teams * prefs.rounds || map.owners.every(x => x === map.owners[0]))
      return finish(score.map((_,team) => {
        const islands = map.owners.filter(owner => owner === team).length;
        return "<small>" + teamName(team) + " · " + islands + " islands + " +
          (score[team] - islands) + " bonus</small><br>";
      }).join(""));
    play(i);
  }

  function play(focus = 0) {
    actions = [];
    score = totals();
    if (s.solo && turn === 1) {
      const plan = C.planTurn(map, turn, prefs.skill, gameRandom);
      s.boost = plan.boost;
      return order(plan.i);
    }
    if (s.target !== undefined && (!Number.isInteger(s.target) || s.target < 0 ||
        s.target >= map.owners.length || !C.preview(map, turn, s.target, s.boost).allowed)) {
      delete s.target;
    }
    const targetPlan = s.target !== undefined ? C.preview(map, turn, s.target, s.boost) : null;
    const support = s.target !== undefined
      ? new Set(C.lanes(map, s.target).filter(j => map.owners[j] === turn))
      : new Set();

    let canBoost = false;
    let selected = 0;
    let enabled = 0;
    const focusAt = s.target !== undefined ? s.target : focus;
    const previews = map.owners.map((_, i) => C.preview(map, turn, i, s.boost));

    const islands = map.owners.map((owner, i) => {
      const p = previews[i];
      if (C.preview(map, turn, i, true).allowed) canBoost = true;
      if (p.allowed && i <= focusAt) selected = enabled;
      if (p.allowed) enabled++;
      const pos = CROWN_ISLAND_CHART[i];
      const isCap = map.capitals.includes(i);
      const isPort = C.ports.includes(i);
      const kind = isCap ? "♛ " : isPort ? "⚓ " : "";
      const roleCls = isCap ? " is-capital" : isPort ? " is-port" : "";
      const actionCls = !p.allowed ? " is-locked" : " act-" + p.action.toLowerCase();
      const routeCls = !p.allowed ? "" : p.route === "Landing" ? " landing" : p.linked ? " adjacent" : "";
      const pickCls = s.target === i ? " selected" : support.has(i) ? " allyLink" : "";
      const latestCls = s.latest === i ? " justMoved" : "";

      const counterHtml = owner >= 0
        ? `<span class="army-counter team${owner}" aria-hidden="true"><em>${map.armies[i]}</em></span>`
        : "";
      const statusText = owner < 0 ? "" : `${badgeCode(owner)}·${map.armies[i]}⚑`;
      const hintText = !p.allowed ? "" : p.action === "Attack" ? p.chance + "%" :
        p.action === "Fortify" ? "Fortify" : p.cost ? "Sail 3" : "Claim";
      const hintHtml = hintText
        ? `<span class="island-hint ${p.action === "Attack" ? "hint-attack" : p.action === "Fortify" ? "hint-fortify" : p.cost ? "hint-sail" : "hint-claim"}">${hintText}</span>`
        : "";

      const labelHtml = `<div class="outpost-top">${counterHtml}<b class="island-name">${kind}${C.names[i]}</b></div>` +
        `<div class="outpost-sub">${statusText ? `<span class="island-owner team${owner}">${statusText}</span>` : ""}${hintHtml || (!statusText ? `<span class="island-muted">—</span>` : "")}</div>`;

      return btn(
        labelHtml,
        () => {
          if (s.target === i) return order(i);
          s.target = i;
          play(i);
        },
        "outpost team" + owner + roleCls + actionCls + routeCls + pickCls + latestCls,
        !p.allowed,
      ).replace(
        "<button ",
        `<button style="left:${(pos.x / 10).toFixed(2)}%;top:${((pos.y + 8) / 6).toFixed(2)}%" `,
      );
    }).join("");

    const mapSvg = renderCrownChartSvg(map, turn, previews, support, targetPlan, s.target, s.latest, regionShort);

    // Regional control summary (always visible so the Admiralty ledger stays balanced and tactical)
    const regionBars = regionNames.map((rName, rIdx) => {
      const slice = map.owners.slice(rIdx * 5, rIdx * 5 + 5);
      let leader = -1;
      for (let t = 0; t < teams; t++) {
        if (slice.filter(o => o === t).length >= 3) leader = t;
      }
      const dots = slice.map(o => `<i class="reg-dot team${o}"></i>`).join("");
      return `<div class="reg-row${leader >= 0 ? " has-control team" + leader : ""}">
        <span class="reg-name">${rName}</span>
        <span class="reg-dots">${dots}</span>
        <span class="reg-tag">${leader >= 0 ? badgeCode(leader) + " +2" : "—"}</span>
      </div>`;
    }).join("");

    let planBox = "";
    if (targetPlan) {
      const isCap = map.capitals.includes(s.target);
      const isPort = C.ports.includes(s.target);
      const roleTag = isCap ? "♛ Capital (+1)" : isPort ? "⚓ Port (+1 · 2× sup)" : "Outpost";
      const routeText = targetPlan.route === "Adjacent"
        ? `Adjacent sea lane (${targetPlan.allies} ${targetPlan.allies === 1 ? "ally" : "allies"})`
        : targetPlan.route === "Landing" ? "Distant landing · 3 supplies"
        : targetPlan.route === "Exile" ? "Exile landing · free" : "Owned outpost · 1 supply";
      let oddsLine = "";
      if (targetPlan.action === "Attack") {
        const parts = [`+${targetPlan.allies} ally`];
        if (targetPlan.regional) parts.push("+1 region");
        if (s.boost) parts.push("+2 escort");
        oddsLine = `<div class="odds-meter">
            <div class="odds-head"><span>Roll ${targetPlan.needed ? targetPlan.needed + "+" : "none"} vs ${targetPlan.target}</span><b>${targetPlan.chance}%</b></div>
            <div class="odds-track"><i style="width:${targetPlan.chance}%"></i></div>
            <small class="odds-parts">${parts.join(" · ")}</small>
          </div>` +
          (!s.boost && map.supply[turn] >= 2 && targetPlan.escortChance > targetPlan.chance
            ? `<small class="escort-tip">With Escort (+2): <b>${targetPlan.escortChance}%</b></small>` : "");
      } else if (targetPlan.action === "Fortify") {
        oddsLine = `<div class="odds-fortify">Garrison ${map.armies[s.target]} → <b>3 ⚑</b></div>`;
      }
      planBox = `<div class="preview-card act-${targetPlan.action.toLowerCase()}">
        <div class="preview-head"><b>${targetPlan.action} ${C.names[s.target]}</b><span>${roleTag}</span></div>
        <small class="preview-route">${routeText}</small>
        ${oddsLine}
        ${row(btn("Confirm " + targetPlan.action, () => order(s.target), "primary") +
          btn("Cancel", () => { delete s.target; play(focusAt); }))}
      </div>`;
    }

    const supplyPips = Array.from({ length: 4 }, (_, idx) =>
      `<i class="sup-pip${idx < map.supply[turn] ? " filled" : ""}"></i>`
    ).join("");
    const roundDir = Math.floor(s.step / teams) % 2 ? "← Reverse" : "→ Forward";

    draw(`<div class="command ci-tabletop">
      <div class="archipelago-frame">
        <div class="archipelago">
          ${mapSvg}
          <div class="island-layer">${islands}</div>
        </div>
      </div>
      <aside class="ci-ledger">
        <div class="ci-ledger-head">
          <div>
            <span class="ci-eyebrow">ADMIRALTY LOG</span>
            <b>Round ${1 + Math.floor(s.step / teams)} / ${prefs.rounds}</b>
          </div>
          <span class="ci-dir">${roundDir}</span>
        </div>
        <div class="dispatch">${safeText(s.log) || "Select an island to chart its sea lane and odds, then confirm."}</div>
        ${planBox}
        <div class="ci-supply-box">
          <div class="ci-supply-head">
            <b>Supplies · ${map.supply[turn]}/4</b>
            <span class="sup-pips" aria-hidden="true">${supplyPips}</span>
          </div>
          ${btn(s.boost ? "Cancel escort" : "Escort +2 · costs 2", () => {
            s.boost = !s.boost;
            play(focusAt);
          }, s.boost ? "primary" : "", !s.boost && !canBoost)}
        </div>
        <div class="ci-regions">
          <span class="ci-eyebrow">REGIONAL CONTROL (3+ = +2 PTS &amp; +1 ATK)</span>
          ${regionBars}
        </div>
        <div class="ci-legend">
          <small><b>♛ Capital</b> &amp; <b>⚓ Port</b> +1 pt · Ports double supply · Fortify to 3⚑ (1 supply) · Failed attacks weaken forts.</small>
        </div>
      </aside>
    </div>`, 1 + selected);
  }
  play();
}

// Handcrafted original archipelago cartography: 20 genuinely varied organic island
// silhouettes (fjords, crescents, atolls, jagged capes, twin-lobe ridges, river deltas),
// companion skerries, topographic elevation ridges, and custom landmark anchors.
const CROWN_ISLAND_CHART = [
  // Row 0 · Northern Reach
  {
    // 0: Northwatch (Capital) — craggy northern bastion fjordland
    x: 120, y: 98, motif: "peaks", lx: 0, ly: -37,
    coast: "M-66,14 L-58,-6 L-64,-22 L-40,-34 L-22,-28 L-4,-44 L22,-36 L38,-41 L58,-22 L66,-2 L52,14 L60,26 L32,36 L8,29 L-14,38 L-44,32 L-56,22 Z",
    ridge: "M-38,-2 L-22,-22 L6,-26 L30,-16 L24,6 L-4,12 L-30,8 Z",
    islets: "M-76,24 l8,-4 6,5 -7,5 Z M68,-26 l9,-3 5,6 -10,3 Z",
  },
  {
    // 1: Haven — crescent harbour bay with sheltered cove
    x: 312, y: 112, motif: "cove", lx: -24, ly: -22,
    coast: "M-58,16 L-62,-10 L-44,-32 L-14,-37 L18,-31 L48,-24 L62,-4 L54,24 L32,32 L18,14 L-2,11 L-18,22 L-42,30 Z",
    ridge: "M-38,-2 L-18,-20 L16,-19 L38,-6 L26,4 L-12,3 Z",
    islets: "M24,26 l7,-3 5,5 -8,4 Z M-68,-18 l6,-4 5,4 -6,4 Z",
  },
  {
    // 2: Pine (Port) — broad timbered cape with deep western fjord
    x: 504, y: 90, motif: "woods", lx: 30, ly: -30,
    coast: "M-64,6 L-48,-6 L-60,-20 L-32,-38 L0,-34 L28,-42 L56,-22 L68,4 L54,24 L26,34 L-4,28 L-28,36 L-54,24 Z",
    ridge: "M-32,-4 L-10,-22 L24,-22 L42,-4 L22,12 L-14,14 Z",
    islets: "M-72,-12 l7,-4 6,4 -7,5 Z M70,18 l8,-4 4,5 -9,3 Z",
  },
  {
    // 3: Skerry — jagged rocky spine & shattered sea-stacks
    x: 696, y: 112, motif: "crags", lx: -26, ly: -20,
    coast: "M-60,18 L-48,-4 L-54,-20 L-24,-34 L-8,-22 L14,-38 L44,-26 L62,-8 L48,10 L56,24 L24,34 L-4,26 L-34,34 Z",
    ridge: "M-28,2 L-12,-14 L14,-20 L34,-8 L18,10 L-12,12 Z",
    islets: "M-74,24 l12,-5 6,7 -13,5 Z M66,-22 l10,-5 7,6 -11,5 Z M52,-34 l6,-3 4,4 -7,3 Z",
  },
  {
    // 4: Frost (Capital) — angular glacial northern headland
    x: 882, y: 94, motif: "peaks", lx: 0, ly: -37,
    coast: "M-60,14 L-66,-10 L-42,-36 L-12,-42 L14,-32 L42,-40 L64,-18 L58,10 L66,24 L36,36 L4,31 L-24,38 L-48,26 Z",
    ridge: "M-36,-4 L-12,-24 L22,-22 L40,-6 L20,12 L-18,12 Z",
    islets: "M-74,-16 l9,-4 5,5 -10,4 Z M-68,26 l7,-3 5,4 -8,4 Z",
  },
  // Row 1 · Misty Sound
  {
    // 5: Salt — long wind-carved sandbar & salt basin
    x: 126, y: 240, motif: "marsh", lx: 22, ly: -22,
    coast: "M-68,14 L-56,-8 L-34,-26 L-4,-34 L34,-30 L64,-14 L58,8 L46,24 L14,34 L-18,28 L-48,32 Z",
    ridge: "M-36,0 L-10,-16 L24,-14 L38,2 L16,12 L-22,12 Z",
    islets: "M66,20 l11,-4 5,6 -12,4 Z M-76,-4 l7,-3 5,5 -8,3 Z",
  },
  {
    // 6: Orchid (Port) — lush trilobed tropical headland
    x: 306, y: 226, motif: "woods", lx: 28, ly: -30,
    coast: "M-62,14 L-58,-12 L-38,-32 L-10,-26 L12,-40 L44,-30 L64,-8 L52,14 L58,28 L26,36 L0,26 L-28,36 L-52,26 Z",
    ridge: "M-32,2 L-12,-18 L18,-22 L38,-4 L20,14 L-16,14 Z",
    islets: "M-72,22 l8,-4 6,5 -9,4 Z M66,-22 l6,-3 5,4 -7,3 Z",
  },
  {
    // 7: Cairn — rugged central mountain massif
    x: 506, y: 246, motif: "peaks", lx: -22, ly: -26,
    coast: "M-58,18 L-64,-6 L-46,-28 L-16,-40 L16,-36 L44,-26 L62,-4 L54,20 L28,36 L-6,32 L-36,36 Z",
    ridge: "M-34,-2 L-12,-24 L18,-22 L36,-2 L16,16 L-18,14 Z",
    islets: "M68,-14 l8,-4 5,5 -9,4 Z M-70,26 l7,-3 5,4 -8,3 Z",
  },
  {
    // 8: Mist — volcanic double-lobe caldera with pinched waist
    x: 688, y: 228, motif: "crags", lx: 24, ly: -22,
    coast: "M-62,10 L-56,-18 L-30,-34 L-4,-20 L22,-36 L52,-24 L64,2 L48,26 L20,34 L-2,20 L-28,34 L-54,24 Z",
    ridge: "M-34,-4 L-16,-18 L4,-8 L26,-20 L40,-2 L22,12 L-18,12 Z",
    islets: "M-70,-18 l8,-3 5,5 -9,4 Z M64,22 l7,-3 4,4 -8,3 Z",
  },
  {
    // 9: Dawn — sweeping eastern sunrise cape
    x: 874, y: 242, motif: "cove", lx: -24, ly: -22,
    coast: "M-58,16 L-64,-8 L-42,-30 L-10,-36 L24,-32 L64,-18 L52,2 L62,20 L30,34 L-6,32 L-38,34 Z",
    ridge: "M-34,-2 L-10,-20 L24,-16 L40,2 L18,14 L-18,14 Z",
    islets: "M-72,22 l9,-4 5,5 -10,4 Z M68,-4 l7,-3 4,5 -8,2 Z",
  },
  // Row 2 · Coral Strait
  {
    // 10: Shell — spiral coral atoll wrapping a turquoise lagoon
    x: 118, y: 378, motif: "atoll", lx: 24, ly: -24,
    coast: "M-58,16 L-64,-10 L-44,-32 L-12,-38 L22,-34 L54,-18 L62,8 L44,30 L12,36 L-18,24 L-28,34 L-50,28 Z",
    ridge: "M-34,-2 L-12,-20 L22,-18 L38,0 L20,14 L-16,12 Z",
    islets: "M68,-14 l8,-4 6,5 -10,4 Z M-18,36 l10,-3 5,5 -11,3 Z",
  },
  {
    // 11: Gale — wind-sheared diagonal ridge island
    x: 314, y: 388, motif: "crags", lx: -22, ly: -22,
    coast: "M-66,22 L-54,-4 L-30,-22 L-4,-36 L34,-34 L62,-18 L56,4 L36,24 L4,34 L-32,36 Z",
    ridge: "M-36,6 L-6,-18 L28,-18 L38,-2 L12,14 L-20,16 Z",
    islets: "M-72,-12 l8,-4 5,5 -9,3 Z M64,16 l7,-3 5,5 -8,3 Z",
  },
  {
    // 12: Oak — grand woodland heartland with scalloped bays
    x: 498, y: 368, motif: "woods", lx: -26, ly: -24,
    coast: "M-66,10 L-58,-16 L-34,-36 L-2,-34 L28,-40 L58,-22 L68,4 L54,28 L24,38 L-10,34 L-40,36 L-60,24 Z",
    ridge: "M-38,-2 L-14,-22 L22,-22 L42,-2 L22,16 L-18,16 Z",
    islets: "M72,20 l8,-4 6,5 -9,4 Z M-72,-18 l6,-3 4,4 -7,3 Z",
  },
  {
    // 13: Coral (Port) — curving reef headland & outer barrier cay
    x: 698, y: 384, motif: "atoll", lx: 28, ly: -30,
    coast: "M-60,14 L-62,-10 L-40,-34 L-8,-36 L26,-32 L58,-14 L64,10 L46,32 L14,36 L-20,30 L-46,32 Z",
    ridge: "M-34,0 L-10,-20 L22,-18 L38,2 L18,14 L-18,14 Z",
    islets: "M-74,20 l12,-4 6,6 -13,4 Z M66,-22 l9,-4 5,5 -10,4 Z",
  },
  {
    // 14: Tide — carved tidal-inlet headland
    x: 880, y: 372, motif: "marsh", lx: -24, ly: -22,
    coast: "M-58,12 L-62,-12 L-36,-32 L-8,-28 L16,-36 L50,-24 L62,-2 L46,12 L56,26 L24,34 L-10,32 L-40,30 Z",
    ridge: "M-32,-2 L-8,-18 L22,-16 L36,0 L16,12 L-18,12 Z",
    islets: "M-70,-12 l7,-3 5,4 -8,4 Z M64,-24 l6,-3 4,4 -7,3 Z",
  },
  // Row 3 · Sunfall Sea
  {
    // 15: Westgate (Capital) — western bastion cliff peninsula
    x: 124, y: 514, motif: "tower", lx: 0, ly: -37,
    coast: "M-64,12 L-62,-14 L-40,-36 L-6,-40 L26,-32 L58,-20 L66,6 L50,28 L20,36 L-16,34 L-48,30 Z",
    ridge: "M-36,-2 L-10,-22 L24,-18 L40,2 L18,14 L-20,14 Z",
    islets: "M70,18 l9,-4 5,5 -10,4 Z M-72,26 l7,-3 4,4 -8,3 Z",
  },
  {
    // 16: Pearl — serene crescent lagoon & pale sandbar
    x: 304, y: 502, motif: "atoll", lx: 22, ly: -22,
    coast: "M-60,14 L-58,-12 L-36,-32 L-4,-36 L30,-30 L56,-14 L60,12 L40,30 L8,34 L-22,26 L-46,32 Z",
    ridge: "M-32,-2 L-8,-18 L22,-16 L36,2 L16,14 L-18,12 Z",
    islets: "M-72,20 l9,-4 5,5 -10,4 Z M64,-18 l6,-3 4,4 -7,3 Z",
  },
  {
    // 17: Reed (Port) — branching delta marsh & trade quay
    x: 504, y: 520, motif: "marsh", lx: 30, ly: -30,
    coast: "M-64,12 L-56,-14 L-32,-34 L-4,-30 L24,-38 L56,-22 L66,6 L52,28 L22,36 L-12,32 L-44,34 Z",
    ridge: "M-34,-2 L-10,-20 L22,-18 L40,0 L18,14 L-18,14 Z",
    islets: "M70,-16 l8,-4 5,5 -9,4 Z M-72,-8 l7,-3 4,4 -8,3 Z",
  },
  {
    // 18: Beacon — bold triangular cliff cape pointing south
    x: 690, y: 504, motif: "tower", lx: 26, ly: -28,
    coast: "M-60,8 L-56,-18 L-28,-34 L8,-38 L44,-26 L62,-4 L48,22 L14,38 L-18,32 L-46,24 Z",
    ridge: "M-32,-4 L-4,-20 L28,-14 L36,4 L8,18 L-20,10 Z",
    islets: "M-70,-16 l7,-4 5,5 -8,4 Z M54,28 l7,-3 5,4 -8,4 Z",
  },
  {
    // 19: Sunfall (Capital) — grand southeastern imperial fortress isle
    x: 878, y: 514, motif: "peaks", lx: 0, ly: -37,
    coast: "M-64,14 L-60,-14 L-38,-36 L-6,-42 L28,-34 L60,-18 L68,6 L52,28 L20,38 L-16,34 L-48,32 Z",
    ridge: "M-36,-2 L-10,-24 L26,-20 L42,2 L20,16 L-20,14 Z",
    islets: "M-74,20 l10,-4 6,6 -11,4 Z M66,-26 l7,-3 5,4 -8,3 Z",
  },
];

function renderCrownChartSvg(map, turn, previews, support, targetPlan, selectedIdx, latestIdx, regionShort) {
  const C = GamesBoardIsles;
  const landGradId = owner => owner < 0 ? "ci-land-unclaimed" : "ci-land-t" + owner;

  // Regional bands (subtle maritime chart latitude sectors, labels clear of vertical sea lanes)
  const regionBands = [0, 1, 2, 3].map(r => {
    const slice = map.owners.slice(r * 5, r * 5 + 5);
    let leader = -1;
    for (let t = 0; t < map.playerCount; t++) {
      if (slice.filter(o => o === t).length >= 3) leader = t;
    }
    const y0 = [22, 168, 306, 442][r];
    const h = [146, 138, 136, 136][r];
    const divider = r > 0 ? `<line x1="20" y1="${y0}" x2="980" y2="${y0}" class="chart-lat-line"/>` : "";
    const tint = leader >= 0
      ? `<rect x="18" y="${y0 + 2}" width="964" height="${h - 4}" class="chart-reg-tint team${leader}"/>`
      : "";
    const label = `<text x="26" y="${y0 + 16}" class="chart-reg-label${leader >= 0 ? " owned team" + leader : ""}">${["I", "II", "III", "IV"][r]} · ${regionShort[r]}</text>`;
    return tint + divider + label;
  }).join("");

  // Curved nautical sea lanes strictly matching C.lanes(map, i) adjacency
  const lanesMarkup = [];
  const activeLanesMarkup = [];
  for (let i = 0; i < map.owners.length; i++) {
    for (const j of C.lanes(map, i)) {
      if (j <= i) continue;
      const a = CROWN_ISLAND_CHART[i];
      const b = CROWN_ISLAND_CHART[j];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const horiz = Math.abs(dx) > Math.abs(dy);
      const bend = ((i + j) % 2 ? 1 : -1) * (horiz ? 15 : 12);
      const cx = mx + (horiz ? 0 : bend);
      const cy = my + (horiz ? bend : 0);
      const isSupportLane =
        (selectedIdx === i && support.has(j)) ||
        (selectedIdx === j && support.has(i));
      const isTurnLinked =
        (map.owners[i] === turn && previews[j].allowed) ||
        (map.owners[j] === turn && previews[i].allowed);

      if (isSupportLane) {
        const from = selectedIdx === i ? b : a;
        const to = selectedIdx === i ? a : b;
        const vx = to.x - cx;
        const vy = to.y - cy;
        const vlen = Math.hypot(vx, vy) || 1;
        const tx = to.x - (vx / vlen) * 48;
        const ty = to.y - (vy / vlen) * 34;
        const dArrow = `M${from.x},${from.y} Q${cx},${cy} ${tx.toFixed(1)},${ty.toFixed(1)}`;
        const isAtk = targetPlan?.action === "Attack";
        activeLanesMarkup.push(
          `<path d="${dArrow}" class="sea-lane-glow ${isAtk ? "is-attack" : "is-claim"}"/>` +
          `<path d="${dArrow}" class="sea-lane-active ${isAtk ? "is-attack" : "is-claim"}" marker-end="url(#${isAtk ? "ci-arrow-atk" : "ci-arrow-ally"})"/>`
        );
      } else {
        const d = `M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`;
        lanesMarkup.push(`<path d="${d}" class="sea-lane${isTurnLinked ? " sea-lane-live" : ""}"/>`);
      }
    }
  }

  // Distant landing armada arc when player selects a non-adjacent Landing island
  let landingArc = "";
  if (selectedIdx !== undefined && targetPlan?.route === "Landing") {
    let nearest = -1;
    let bestDist = Infinity;
    const targetPos = CROWN_ISLAND_CHART[selectedIdx];
    for (let i = 0; i < map.owners.length; i++) {
      if (map.owners[i] !== turn) continue;
      const p = CROWN_ISLAND_CHART[i];
      const dist = Math.hypot(p.x - targetPos.x, p.y - targetPos.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = i;
      }
    }
    if (nearest >= 0) {
      const from = CROWN_ISLAND_CHART[nearest];
      const mx = (from.x + targetPos.x) / 2;
      const my = (from.y + targetPos.y) / 2 - 52;
      const d = `M${from.x},${from.y} Q${mx},${my} ${targetPos.x},${targetPos.y}`;
      landingArc = `<path d="${d}" class="sea-lane-landing-glow"/><path d="${d}" class="sea-lane-landing" marker-end="url(#ci-arrow-ally)"/>`;
    }
  }

  // Render the 20 handcrafted organic islands with coastal shoals, terrain, and landmarks
  const islandsSvg = map.owners.map((owner, i) => {
    const pos = CROWN_ISLAND_CHART[i];
    const p = previews[i];
    const isCap = map.capitals.includes(i);
    const isPort = C.ports.includes(i);
    const isSelected = selectedIdx === i;
    const isSupport = support.has(i);
    const isLatest = latestIdx === i;
    const isActionable = p.allowed;
    const isAttack = isActionable && p.action === "Attack";
    const isLanding = isActionable && p.route === "Landing";

    let landmark = "";
    if (isCap) {
      landmark = `<g class="isle-landmark isle-keep" transform="translate(${pos.lx - 14},${pos.ly - 12})">
        <path fill="#f3e7c9" stroke="#222d36" stroke-width="1.35" d="M2,19 V7 h4 v3 h4 V3 h8 v7 h4 V7 h4 v12 Z"/>
        <path fill="#222d36" d="M12,19 v-5.5 a2,2 0 0,1 4,0 v5.5 Z"/>
        <path stroke="#222d36" stroke-width="1.4" d="M14,3 V-6"/>
        <path fill="currentColor" stroke="#222d36" stroke-width=".6" d="M14,-6 l11,3.5 -11,3.5 Z"/>
      </g>`;
    } else if (isPort) {
      landmark = `<g class="isle-landmark isle-port" transform="translate(${pos.lx - 4},${pos.ly - 10})">
        <path fill="#6d4c31" stroke="#241a12" stroke-width=".8" d="M-5,16 h20 v3.5 H-5 Z"/>
        <path fill="#fff6da" stroke="#243844" stroke-width="1.1" d="M6,1 l-9,13 h9 Z"/>
        <path fill="#d86442" d="M8,5 v9 h7 Z"/>
        <circle cx="-2" cy="19" r="2.2" fill="#ffd976"/>
      </g>`;
    } else if (pos.motif === "peaks") {
      landmark = `<path class="isle-terrain-ink" d="M-28,-16 l10,-14 7,10 6,-9 11,13 M14,-15 l8,-11 9,11"/>`;
    } else if (pos.motif === "woods") {
      landmark = `<path class="isle-terrain-trees" d="M-34,-12 l4.5,-9 4.5,9zm9,-2 l4.5,-9 4.5,9zm24,-2 l4.5,-9 4.5,9zm9,2 l4.5,-9 4.5,9z"/>`;
    } else if (pos.motif === "tower") {
      landmark = `<g class="isle-landmark" transform="translate(${pos.lx - 4},${pos.ly - 8})">
        <path fill="#f5ead0" stroke="#26343d" stroke-width="1.15" d="M0,18 L2.5,3 h6 l2.5,15 Z"/>
        <circle cx="5.5" cy="1" r="3" fill="#ffdf76"/>
      </g>`;
    } else if (pos.motif === "crags") {
      landmark = `<path class="isle-terrain-ink" d="M-28,-12 l7,-11 5,8 6,-10 7,13 M16,-11 l6,-8 7,8"/>`;
    } else if (pos.motif === "atoll") {
      landmark = `<ellipse cx="-4" cy="-16" rx="16" ry="5.5" fill="#187b8e" opacity=".46" stroke="#f0f4d2" stroke-width="1.1"/>`;
    } else {
      landmark = `<path class="isle-terrain-ink" d="M-28,-14 q8,-5 16,0 t16,0 M12,-15 q7,-4 14,0"/>`;
    }

    const aura = isSelected
      ? `<path d="${pos.coast}" class="isle-aura-selected${isAttack ? " is-attack" : ""}"/>`
      : isSupport
        ? `<path d="${pos.coast}" class="isle-aura-ally"/>`
        : isAttack
          ? `<path d="${pos.coast}" class="isle-aura-attack"/>`
          : isLanding
            ? `<path d="${pos.coast}" class="isle-aura-landing"/>`
            : isActionable
              ? `<path d="${pos.coast}" class="isle-aura-claim"/>`
              : "";

    const latestRing = isLatest
      ? `<path d="${pos.coast}" class="isle-latest-ring"/>`
      : "";

    const cls = [
      "svg-island",
      "team" + owner,
      isActionable ? "is-live" : "is-calm",
      isSelected ? "is-selected" : "",
      isSupport ? "is-support" : "",
      isLatest ? "is-latest" : "",
    ].filter(Boolean).join(" ");

    return `<g class="${cls}" transform="translate(${pos.x},${pos.y})">
      <path d="${pos.coast}" class="isle-shoal-outer"/>
      <path d="${pos.coast}" class="isle-shoal-inner"/>
      ${aura}
      ${latestRing}
      <path d="${pos.coast}" class="isle-cliff" transform="translate(0,5)"/>
      <path d="${pos.coast}" fill="url(#${landGradId(owner)})" class="isle-land"/>
      <path d="${pos.coast}" fill="url(#ci-land-hatch)" class="isle-texture"/>
      <path d="${pos.ridge}" class="isle-ridge"/>
      <path d="${pos.islets}" class="isle-islets"/>
      ${landmark}
    </g>`;
  }).join("");

  // Subtle decorative chart border ticks
  const ticks = [];
  for (let x = 60; x <= 940; x += 80) {
    ticks.push(`<line x1="${x}" y1="10" x2="${x}" y2="17"/><line x1="${x}" y1="583" x2="${x}" y2="590"/>`);
  }
  for (let y = 60; y <= 540; y += 80) {
    ticks.push(`<line x1="10" y1="${y}" x2="17" y2="${y}"/><line x1="983" y1="${y}" x2="990" y2="${y}"/>`);
  }

  return `<svg class="crown-chart-svg" aria-hidden="true" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="ci-ocean" cx="48%" cy="44%" r="68%">
        <stop offset="0%" stop-color="#1e7288"/>
        <stop offset="56%" stop-color="#124c64"/>
        <stop offset="100%" stop-color="#08293c"/>
      </radialGradient>
      <pattern id="ci-sea-waves" width="44" height="22" patternUnits="userSpaceOnUse">
        <path d="M2,11 Q11,7 22,11 T42,11" fill="none" stroke="#96e0ea" stroke-opacity=".09" stroke-width="1"/>
        <path d="M12,20 Q20,17 28,20" fill="none" stroke="#c8f2f6" stroke-opacity=".065" stroke-width=".9"/>
      </pattern>
      <pattern id="ci-land-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <line x1="0" y1="0" x2="0" y2="7" stroke="#1b2d2c" stroke-opacity=".1" stroke-width="1"/>
      </pattern>
      <linearGradient id="ci-land-unclaimed" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f3e8c9"/>
        <stop offset="100%" stop-color="#cfbc8c"/>
      </linearGradient>
      <linearGradient id="ci-land-t0" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8ae3ce"/>
        <stop offset="100%" stop-color="#40aa94"/>
      </linearGradient>
      <linearGradient id="ci-land-t1" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffb89e"/>
        <stop offset="100%" stop-color="#d56c4e"/>
      </linearGradient>
      <linearGradient id="ci-land-t2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e4b8ff"/>
        <stop offset="100%" stop-color="#9e6bce"/>
      </linearGradient>
      <linearGradient id="ci-land-t3" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffe77f"/>
        <stop offset="100%" stop-color="#d19a30"/>
      </linearGradient>
      <marker id="ci-arrow-atk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M1,1.2 L9.2,5 L1,8.8 L3.2,5 Z" fill="#ff7c63"/>
      </marker>
      <marker id="ci-arrow-ally" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M1,1.2 L9.2,5 L1,8.8 L3.2,5 Z" fill="#ffe27a"/>
      </marker>
    </defs>

    <!-- Textured Maritime Ocean -->
    <rect x="0" y="0" width="1000" height="600" fill="url(#ci-ocean)"/>
    <rect x="0" y="0" width="1000" height="600" fill="url(#ci-sea-waves)"/>

    <!-- Antique Rhumb Lines & Nautical Compass Rose -->
    <g class="chart-rhumbs" stroke="#d5f3f5" stroke-opacity=".085" stroke-width="1">
      <line x1="406" y1="168" x2="20" y2="20"/>
      <line x1="406" y1="168" x2="980" y2="20"/>
      <line x1="406" y1="168" x2="980" y2="410"/>
      <line x1="406" y1="168" x2="720" y2="585"/>
      <line x1="406" y1="168" x2="20" y2="470"/>
      <line x1="406" y1="168" x2="406" y2="585"/>
      <line x1="406" y1="168" x2="406" y2="15"/>
      <line x1="406" y1="168" x2="980" y2="168"/>
      <line x1="406" y1="168" x2="20" y2="168"/>
    </g>
    <g class="chart-compass" transform="translate(406,168)" opacity=".4">
      <circle r="24" fill="none" stroke="#f2dca0" stroke-width="1.2"/>
      <circle r="18" fill="none" stroke="#f2dca0" stroke-width=".7" stroke-dasharray="2 3"/>
      <path fill="#f2dca0" d="M0,-28 L4,-5 L28,0 L4,5 L0,28 L-4,5 L-28,0 L-4,-5 Z"/>
      <path fill="#144b62" d="M0,-14 L2.5,-2.5 L14,0 L2.5,2.5 L0,14 L-2.5,2.5 L-14,0 L-2.5,-2.5 Z"/>
      <text x="0" y="-31" text-anchor="middle" fill="#f7e3ab" font-size="9" font-weight="800">N</text>
    </g>

    <!-- Subtle Hand-Inked Nautical Galleon Etchings in Open Channels -->
    <g opacity=".22" fill="#e9dca8" transform="translate(206,302) scale(.75)">
      <path d="M-14,8 h28 l-5,7 h-18 Z"/>
      <path d="M-2,8 V-11 M-2,-9 q12,4 2,13 q-8,-4 -2,-13 Z M-9,-5 q7,3 2,10 q-6,-2 -2,-10 Z"/>
      <path d="M-18,16 q6,-2 12,0 t12,0 t12,0" fill="none" stroke="#e9dca8" stroke-width="1.2"/>
    </g>
    <g opacity=".2" fill="#e9dca8" transform="translate(788,308) scale(-.68,.68)">
      <path d="M-14,8 h28 l-5,7 h-18 Z"/>
      <path d="M-2,8 V-11 M-2,-9 q12,4 2,13 q-8,-4 -2,-13 Z M-9,-5 q7,3 2,10 q-6,-2 -2,-10 Z"/>
      <path d="M-18,16 q6,-2 12,0 t12,0 t12,0" fill="none" stroke="#e9dca8" stroke-width="1.2"/>
    </g>

    <!-- Regional Latitude Bands -->
    <g class="chart-regions">${regionBands}</g>

    <!-- Sea-Lane Adjacency Routes -->
    <g class="chart-lanes">${lanesMarkup.join("")}</g>
    <g class="chart-lanes-active">${landingArc}${activeLanesMarkup.join("")}</g>

    <!-- 20 Handcrafted Archipelago Islands -->
    <g class="chart-islands">${islandsSvg}</g>

    <!-- Engraved Nautical Chart Frame & Degree Ticks -->
    <rect x="10" y="10" width="980" height="580" fill="none" stroke="#e5cf96" stroke-opacity=".44" stroke-width="1.5" rx="8"/>
    <rect x="17" y="17" width="966" height="566" fill="none" stroke="#e5cf96" stroke-opacity=".2" stroke-width=".9" rx="5"/>
    <g stroke="#e5cf96" stroke-opacity=".44" stroke-width="1.1">${ticks.join("")}</g>
  </svg>`;
}
