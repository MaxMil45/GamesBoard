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
  const totals = () => map.supply.map((_, i) => C.points(map, i));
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
    const islands = map.owners.map((owner, i) => {
      const p = C.preview(map, turn, i, s.boost);
      if (C.preview(map, turn, i, true).allowed) canBoost = true;
      if (p.allowed && i <= focusAt) selected = enabled;
      if (p.allowed) enabled++;
      const status = owner < 0 ? "" : `T${owner+1} · ${map.armies[i]} ⚑`;
      const hint = !p.allowed ? "—" : p.action === "Attack" ? p.chance + "%" :
        p.action === "Fortify" ? "Fortify" : p.cost ? "Sail 3" : "Claim";
      const kind = map.capitals.includes(i) ? "♛ " : C.ports.includes(i) ? "⚓ " : "";
      const routeCls = !p.allowed ? "" : p.route === "Landing" ? " landing" : p.linked ? " adjacent" : "";
      const pickCls = s.target === i ? " selected" : support.has(i) ? " allyLink" : "";
      return btn(islandArt(i) + `<b>${kind}${C.names[i]}</b><span>${status} ${hint}</span>`,
        () => {
          if (s.target === i) return order(i);
          s.target = i;
          play(i);
        }, "outpost team" + owner + routeCls + pickCls + (s.latest === i ? " justMoved" : ""), !p.allowed);
    }).join("");
    let planBox = "";
    if (targetPlan) {
      const routeText = targetPlan.route === "Adjacent"
        ? `Adjacent sea lane (${targetPlan.allies} ${targetPlan.allies === 1 ? "ally" : "allies"})`
        : targetPlan.route === "Landing" ? "Distant landing · 3 supplies"
        : targetPlan.route === "Exile" ? "Exile landing · free" : "Owned outpost · 1 supply";
      let oddsLine = "";
      if (targetPlan.action === "Attack") {
        const parts = [`+${targetPlan.allies} ally`];
        if (targetPlan.regional) parts.push("+1 region");
        if (s.boost) parts.push("+2 escort");
        oddsLine = `<div>Roll ${targetPlan.needed ? targetPlan.needed + "+" : "none"} vs ${targetPlan.target} (${parts.join(", ")}) · <b>${targetPlan.chance}%</b></div>` +
          (!s.boost && map.supply[turn] >= 2 && targetPlan.escortChance > targetPlan.chance
            ? `<small>With Escort (+2): ${targetPlan.escortChance}%</small>` : "");
      } else if (targetPlan.action === "Fortify") {
        oddsLine = `<div>${map.armies[s.target]} → 3 flags</div>`;
      }
      planBox = `<div class="preview-card"><b>${targetPlan.action} ${C.names[s.target]}</b><small>${routeText}</small>${oddsLine}` +
        row(btn("Confirm " + targetPlan.action, () => order(s.target), "primary") +
          btn("Cancel", () => { delete s.target; play(focusAt); })) + `</div>`;
    }
    draw(`<div class="command">
      <div class="archipelago">${islands}</div>
      <aside><b>Round ${1 + Math.floor(s.step / teams)} / ${prefs.rounds} · ${Math.floor(s.step/teams)%2 ? "←" : "→"}</b>
      <div class="dispatch">${safeText(s.log) || "Select an island to inspect its sea lane and odds, then confirm."}</div>
      ${planBox}
      <b>Supplies · ${map.supply[turn]}/4</b>
      ${btn(s.boost ? "Cancel escort" : "Escort +2 · costs 2", () => {
        s.boost = !s.boost;
        play(focusAt);
      }, s.boost ? "primary" : "", !s.boost && !canBoost)}
      ${targetPlan ? "" : `<small>Fortify to 3 flags for 1 supply. Attack odds include allied neighbours. A failed attack weakens forts.</small>
      <small>1 per island · ♛ capital or ⚓ port +1 · control 3 in a row +2. Ports double supply recovery.</small>`}
      </aside></div>`, 1 + selected);
  }
  play();
}

// Four shoreline silhouettes and three terrain types share one coordinate frame.
function islandArt(i) {
  const coast = [
    "M8 41L23 19 48 13 59 17 77 6 107 15 115 27 140 32 150 49 134 65 108 64 99 73 58 68 39 74 26 57Z",
    "M5 44L28 19 51 19 67 9 86 14 97 8 114 20 141 26 154 41 143 58 122 59 114 73 83 67 55 73 41 61 13 58Z",
    "M7 35L40 15 68 18 84 7 100 12 123 10 136 28 154 45 141 59 115 67 93 61 74 73 36 66 30 55 18 57Z",
    "M5 42L21 31 43 29 46 16 74 6 92 17 106 10 134 24 147 48 139 63 111 63 87 75 56 65 42 71 19 58Z",
  ][i % 4];
  return `<svg aria-hidden="true" viewBox="0 0 160 80" preserveAspectRatio="none">
    <path d="${coast}" stroke="#afe9e5" stroke-opacity=".3" stroke-width="7" fill="#123345" transform="translate(0 2)"/>
    <path d="${coast}" stroke="#fff0b0" stroke-width="2" fill="currentColor"/>
    <path d="M16 41l10-18 9 16 6-8 9 14zM107 56l11-17 4 8 6-8 11 15z" fill="#163834" opacity=".23"/>
    <path d="M61 14l10-12 6 7 6-7 11 13z" fill="#fae6bc" stroke="#274946"/>
    </svg>`;
}
