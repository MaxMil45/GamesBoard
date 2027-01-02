function getVolume(channel) {
  const n = Number(localStorage.getItem("gamesboard:" + channel) ?? (channel === "volume" ? 70 : channel === "music" ? 80 : 100));
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 70;
}

function openSettings() {
  const existing = $.querySelector(".settings-overlay");
  const prior = existing?.querySelector(":focus")?.id;
  const dialog = existing || document.createElement("dialog");
  dialog.className = "panel settings-overlay";
  dialog.setAttribute("aria-labelledby", "settings-title");
  dialog.dataset.tv = "";
  dialog.innerHTML = `
    <div class="row"><h2 id="settings-title" aria-live="polite">Game night settings</h2>
      <button id="back-settings">Close settings</button></div>
    <div class="settings-grid"></div>
    <p class="settings-summary"></p>
    <div class="settings-grid" id="library-data"></div>
    <section id="history-list" hidden></section>
    <input id="match-import" type="file" accept=".json" hidden>
    <input id="question-import" type="file" accept=".json,.txt" hidden>`;
  const header = dialog.querySelector("h2");
  const saved = readData("last-match", null);
  const history = readData("history", []);
  const achievements = readData("achievements", {});
  const profile = localStorage.getItem("gamesboard-profile") || "Player";
  const summary = dialog.querySelector(".settings-summary");
  summary.textContent = profile + " · " + history.length + " recent matches · " +
    (achievements.soloWins || 0) + " solo wins" +
    (achievements.groupNight ? " · Group Night" : "") +
    (saved ? " · Saved game · " + (games[saved.game]?.[0] || "Unknown") : "");
  let grid = dialog.querySelector(".settings-grid");
  function control(id, label, action) {
    const button = document.createElement("button");
    button.id = id;
    button.textContent = label;
    button.onclick = () => action(button);
    grid.append(button);
    return button;
  }
  const { settings:qualities, setting:quality } = GamesBoardQuality;
  // Automatic also says what it settled on, so nobody has to guess.
  const graphics = () => "Graphics · " + quality() + (quality() === "Automatic" && GamesBoardQuality.level() !== "Automatic" ? " (" + GamesBoardQuality.level() + ")" : "");
  control("quality", graphics(), button => {
    GamesBoardQuality.choose(qualities[(qualities.indexOf(quality()) + 1) % qualities.length]);
    button.textContent = graphics();
    resetShelf();
  });
  const pace = () => "Game pace · " + GamesBoardBeat.names[GamesBoardBeat.pace()];
  control("pace", pace(), button => {
    GamesBoardBeat.choose(GamesBoardBeat.pace() + 1);
    button.textContent = pace();
  });
  for (const [key, label] of [["large-text","Large text"],["high-contrast","High contrast"],
      ["reduced-motion","Reduce motion"],["low-power","Low power"],["big-board","Close-up view"]]) {
    const update = button => {
      const on = document.body.classList.contains(key);
      button.textContent = label + (on ? " · On" : " · Off");
      button.setAttribute("aria-pressed",String(on));
    };
    update(control("toggle-"+key, label, button => {
      localStorage.setItem("gamesboard:"+key, document.body.classList.toggle(key) ? "1" : "0");
      update(button);
      if (key === "low-power") resetShelf();
    }));
  }
  for (const [key, label, cue] of [["volume","Master","hit"],["music","Music",null],["navigation","Navigation","focus"],
      ["effects","Effects","hit"],["victory","Finale","result"]]) {
    const caption = () => label + " · " + getVolume(key) + "%";
    control("mix-"+key, caption(), button => {
      localStorage.setItem("gamesboard:"+key,(getVolume(key)+20)%120);
      button.textContent = caption();
      if (cue) sound(cue);
      GamesBoardMusic.follow();
    });
  }
  grid = dialog.querySelector("#library-data");
  const resume = control("resume-save","Resume snapshot",()=>resumeMatchSnapshot(saved));
  resume.disabled = !saved;
  resume.className = "primary";
  control("export-save","Export match snapshot",exportMatchSnapshot).disabled = !saved;
  control("load-save","Import snapshot",()=>dialog.querySelector("#match-import").click());
  control("load-pack","Import trivia pack",()=>dialog.querySelector("#question-import").click());
  control("clear-pack","Clear trivia history",()=>{clearTriviaHistory(); headerMessage("Trivia history cleared");});
  control("export-history","Export game history",exportGameHistory);
  const name = document.createElement("input");
  name.id = "profile-name";
  name.maxLength = 24;
  name.setAttribute("aria-label","Player profile name");
  name.value = profile;
  grid.append(name);
  function headerMessage(message) {
    dialog.querySelector("h2").textContent = message;
  }
  control("save-profile","Save profile",()=>{
    if (!name.value.trim()) {header.textContent="Enter a player name"; return;}
    savePlayerProfile();
    headerMessage("Profile saved");
  });
  control("history","Match history",button=>{
    const list = dialog.querySelector("#history-list");
    list.hidden = !list.hidden;
    button.textContent = list.hidden ? "Match history" : "Hide history";
    if (list.hidden) return;
    list.textContent = history.length ? "" : "No matches played yet";
    for (const match of history) {
      const line = document.createElement("p");
      line.textContent = new Date(match.at).toLocaleDateString()+" · "+(games[match.game]?.[0] || match.title)+" · "+match.result;
      list.append(line);
    }
    list.tabIndex=0;
    list.focus();
  });
  if (GamesBoardParty.night().games > 0) {
    control("reset-night", "Reset tonight's score", () => {
      GamesBoardParty.resetNight();
      openSettings();
      headerMessage("Tonight's score reset");
    });
  }
  dialog.querySelector("#match-import").onchange = importMatchSnapshot;
  dialog.querySelector("#question-import").onchange = event => {
    // The question packs belong to Trivial Chase, which may not be here yet.
    const chosen = { target:{ files:[...event.target.files] } };
    GamesBoardLoader.prepare(1).then(() => importQuestionPack(chosen), () => headerMessage("Couldn't load Trivial Chase"));
  };
  dialog.querySelector("#back-settings").onclick = () => dialog.close();
  dialog.onkeydown = event => {
    if (event.target.id==="history-list") {
      if(event.key==="ArrowLeft") dialog.querySelector("#history").focus();
      return;
    }
    if (event.target===name && event.key==="Enter") {
      dialog.querySelector("#save-profile").click();
      return;
    }
    if (event.target===name && ["ArrowLeft","ArrowRight"].includes(event.key)) return;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-columns, ArrowDown:columns}[event.key];
    if (!delta) return;
    event.preventDefault();
    const items = [...dialog.querySelectorAll("button,input:not([hidden])")];
    let index = items.indexOf(document.activeElement);
    if(index===0 && delta>0) index=1;
    else index=Math.max(0,Math.min(items.length-1,index+delta));
    while(items[index]?.disabled) index+=Math.sign(delta);
    items[index]?.focus();
  };
  if (!existing) {
    $.append(dialog);
    dialog.onclose = () => {
      dialog.remove();
      home();
      $.querySelector(".tools button")?.focus();
    };
    dialog.showModal();
  }
  (document.getElementById(prior) || dialog.querySelector("#quality")).focus();
}
