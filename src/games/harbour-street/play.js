// Settings are copied into a fresh match so a save is independent of preferences.
function strategySetup(i) {
  const prefs = strategyPreferences(i);
  const cycle = (key, count) => {
    localStorage.setItem("strategy:" + i + key, (prefs[key] + 1) % count);
    intro(i);
  };
  return row(btn(["Quick", "Standard", "Extended"][prefs.length] + " · " +
    prefs.rounds + (i === 2 ? " lots" : " rounds"), () => cycle("length", 3)) +
    btn("AI · " + ["Beginner", "Casual", "Experienced", "Expert"][prefs.skill],
      () => cycle("skill", 4)) +
    btn("Play against AI", () => start(2, true)));
}
function strategyPreferences(i) {
  const read = key => Number(localStorage.getItem("strategy:" + i + key) ?? 1);
  const length = read("length");
  return { length, skill: read("skill"), rounds: (i === 2 ? [6, 8, 12] : [6, 10, 15])[length] };
}
function auction() {
  const H = GamesBoardHarbour;
  const a = s.auction ||= H.createAuction(teams);
  const prefs = s.settings ||= strategyPreferences(2);
  // Keep the lot order, owners and rents of original eight-lot saves.
  if (!s.properties && s.lots) {
    s.properties = H.properties(s.lots.map((_, i) => i));
    s.properties.forEach((l, i) => {
      l.name = s.lots[i];
      l.rent = s.rate[i];
      l.owner = s.holdings.findIndex(list => list.includes(l.name));
    });
  }
  const lots = s.properties ||= H.properties(shuffle(Array.from({length:prefs.rounds}, (_,i) => i)));
  const visitors = s.visitors ||= lots.map(() => rand(3));
  const account = i => H.accounts(a, lots, i, visitors[s.step]);
  const name = i => s.solo && i === 1 ? "AI" : player(i);
  const badgeCode = i => s.solo && i === 1 ? "AI" : "T" + (i + 1);
  const harbourArt = new URL("src/art/harbour.webp", location.href).href;

  function act(x) {
    const result = H.applyAuctionAction(a, turn, x, teams);
    if (result.complete) {
      const bid = a.bid;
      sound(a.leader < 0 ? "miss" : "hit");
      const winner = H.closeLot(a, lots, s.step, visitors[s.step]);
      s.log = winner < 0 ? "No sale" : name(winner) + " bought " + safeText(lots[s.step].name) + " for £" + bid;
      s.managed = [];
      turn = ++s.step % teams;
      if (s.step === lots.length) {
        score = a.balances.map((_, i) => account(i).wealth);
        return finish(a.balances.map((cash,i) =>
          "<small>" + name(i) + " · £" + cash + " cash + £" + account(i).equity + " assets</small><br>").join(""));
      }
    } else {
      do next(); while (a.passed.includes(turn));
    }
    play();
  }
  function invest(lot, id) {
    H.manage(a, turn, lot, id);
    s.managed.push(turn);
    play();
  }
  function respond(accepted) {
    const { index, price, seller } = s.offer;
    if (accepted) H.trade(a, lots[index], seller, turn, price);
    s.log = name(turn) + (accepted ? " bought " : " declined ") + lots[index].name + " at £" + price;
    turn = seller;
    delete s.offer;
    play();
  }
  function signed(n) {
    return n > 0 ? "+£" + n : n < 0 ? "-£" + Math.abs(n) : "±£0";
  }

  function perimeterCoords(count) {
    if (count === 6) {
      return {
        cols: 4,
        deeds: [
          { col: 2, row: 1, edge: "top" },
          { col: 3, row: 1, edge: "top" },
          { col: 4, row: 2, edge: "side" },
          { col: 3, row: 3, edge: "bottom" },
          { col: 2, row: 3, edge: "bottom" },
          { col: 1, row: 2, edge: "side" },
        ],
        corners: true,
      };
    }
    if (count === 8) {
      return {
        cols: 5,
        deeds: [
          { col: 2, row: 1, edge: "top" },
          { col: 3, row: 1, edge: "top" },
          { col: 4, row: 1, edge: "top" },
          { col: 5, row: 2, edge: "side" },
          { col: 4, row: 3, edge: "bottom" },
          { col: 3, row: 3, edge: "bottom" },
          { col: 2, row: 3, edge: "bottom" },
          { col: 1, row: 2, edge: "side" },
        ],
        corners: true,
      };
    }
    // 12-lot (and general fallback) clockwise full perimeter on 5x3 board
    const slots = [
      { col: 1, row: 1, edge: "top" },
      { col: 2, row: 1, edge: "top" },
      { col: 3, row: 1, edge: "top" },
      { col: 4, row: 1, edge: "top" },
      { col: 5, row: 1, edge: "top" },
      { col: 5, row: 2, edge: "side" },
      { col: 5, row: 3, edge: "bottom" },
      { col: 4, row: 3, edge: "bottom" },
      { col: 3, row: 3, edge: "bottom" },
      { col: 2, row: 3, edge: "bottom" },
      { col: 1, row: 3, edge: "bottom" },
      { col: 1, row: 2, edge: "side" },
    ];
    return { cols: 5, deeds: slots.slice(0, count), corners: false };
  }

  function cornerPlaque(kind, col, rowPos, traffic) {
    const configs = {
      start: {
        cls: "hs-corner corner-start",
        tag: "QUAY HEAD",
        title: "Harbour Start",
        note: "Clockwise auction",
        svg: '<svg aria-hidden="true" viewBox="0 0 64 46"><path fill="#1e6478" d="M2 39q10-4 20 0t20 0 20 0v5H2z"/><path fill="#f2e6cf" d="M26 14h12l4 24H22z"/><path fill="#cf573a" d="M27 19h10l1 5H26zm-2 10h14l1 5H24z"/><path fill="#1d3544" d="M24 14h16l-8-8z"/><path fill="#ffd976" opacity=".82" d="M36 9l24-5v12L36 12z"/></svg>',
      },
      festival: {
        cls: "hs-corner corner-festival district" + traffic,
        tag: "VISITOR SEASON",
        title: H.districts[traffic] + " Fest",
        note: "+£1 local rent",
        svg: '<svg aria-hidden="true" viewBox="0 0 64 46"><path d="M4 12Q32 24 60 12" fill="none" stroke="#6c5132" stroke-width="1.6"/><path fill="#e36446" d="M8 14l9 2-5 11z"/><path fill="#2ca3b5" d="M21 17l10 1-5 12z"/><path fill="#e8b84b" d="M34 18l10-1-4 12z"/><path fill="#9c68cc" d="M47 16l9-2-3 12z"/><circle cx="32" cy="36" r="6" fill="#ffd976" opacity=".85"/></svg>',
      },
      bonds: {
        cls: "hs-corner corner-bonds",
        tag: "ESTATE VAULT",
        title: "Bonds & Deeds",
        note: "Build £5 · Bond +£5",
        svg: '<svg aria-hidden="true" viewBox="0 0 64 46"><rect x="13" y="10" width="38" height="27" rx="4" fill="#d9c69e" stroke="#6e5435" stroke-width="2"/><path d="M19 18h26M19 24h18M19 30h12" stroke="#6e5435" stroke-width="2" stroke-linecap="round"/><circle cx="43" cy="30" r="6.5" fill="#b43d32" stroke="#f7df9d" stroke-width="1.5"/></svg>',
      },
      bonus: {
        cls: "hs-corner corner-bonus",
        tag: "PORT CHARTER",
        title: "District Pairs",
        note: "+£1 per extra lot",
        svg: '<svg aria-hidden="true" viewBox="0 0 64 46"><circle cx="32" cy="23" r="15" fill="none" stroke="#c89e4b" stroke-width="2"/><path fill="#c89e4b" d="M32 7l3.5 12.5L48 23l-12.5 3.5L32 39l-3.5-12.5L16 23l12.5-3.5z"/><circle cx="32" cy="23" r="3.5" fill="#183244"/></svg>',
      },
    };
    const c = configs[kind];
    return `<div class="${c.cls}" style="grid-column:${col};grid-row:${rowPos}">
      <div class="corner-tag">${c.tag}</div>
      ${c.svg}
      <b>${c.title}</b>
      <span>${c.note}</span>
    </div>`;
  }

  function renderDeedCard(l, i, traffic, pos) {
    const isSale = s.step === i;
    const isFestival = l.district === traffic;
    const effectiveRent = l.bond ? 0 : l.rent + Number(l.upgraded) + Number(isFestival);
    const ownerToken = l.owner >= 0
      ? `<span class="deed-seal team${l.owner}" title="${name(l.owner)}">${badgeCode(l.owner)}</span>`
      : i < s.step
        ? `<span class="deed-unsold">Unsold</span>`
        : `<span class="deed-rent-coin">£${l.rent}</span>`;
    const stateTag = l.owner >= 0
      ? `<span class="deed-owner-name team${l.owner}">${name(l.owner)}${l.bond ? " · Bond" : ""}</span>`
      : `<span class="deed-meta">${i < s.step ? "Sold off" : "Rent £" + l.rent + " · Val £" + H.value(l)}</span>`;
    const style = pos ? `style="grid-column:${pos.col};grid-row:${pos.row}"` : "";
    const edgeCls = pos ? " edge-" + pos.edge : "";
    const sideRentCard = pos?.edge === "side"
      ? `<div class="deed-rent-table">
          <span>Base <b>£${l.rent}</b></span>
          <span>Build <b>£${l.rent + 1}</b></span>
          <span>Value <b>£${H.value(l)}</b></span>
        </div>`
      : "";
    return `<div class="deed district${l.district}${edgeCls}${isSale ? " onSale" : ""}${l.owner >= 0 ? " owned team" + l.owner : ""}${l.bond ? " bonded" : ""}${l.upgraded ? " upgraded" : ""}${isFestival ? " fest-lot" : ""}" ${style}>
      <div class="deed-band">
        <span class="deed-dist">${H.districts[l.district]}</span>
        <span class="deed-num">${isSale ? "AUCTION" : isFestival ? "★ +£1" : "#" + (i + 1)}</span>
      </div>
      <div class="deed-body">
        <div class="deed-art">${deedArt(l)}</div>
        <div class="deed-copy">
          <b>${safeText(l.name)}${l.upgraded && !l.bond ? ' <i class="deed-star" aria-hidden="true">★</i>' : ""}</b>
          ${stateTag}
        </div>
        <div class="deed-badge-col">${ownerToken}${l.owner >= 0 && !l.bond ? `<em class="deed-yield">+£${effectiveRent}</em>` : ""}</div>
        ${sideRentCard}
      </div>
      ${l.bond ? '<div class="deed-stamp">MORTGAGED</div>' : ""}
    </div>`;
  }

  function portfolio() {
    const traffic = visitors[s.step];
    const info = account(turn);
    const ownedRows = lots.map((l, index) => {
      if (l.owner !== turn) return "";
      const manageBtns = H.options(l).map(o => {
        const pm = H.previewManage(a, lots, turn, index, o.id, traffic);
        return btn(o.label + " (" + signed(pm.incomeDelta) + "/lot, " + signed(pm.wealthDelta) + " worth)",
          () => invest(l, o.id), o.id === "repay" ? "primary" : "", !pm.allowed);
      }).join("");
      const tradeBtns = l.bond ? "" : a.balances.map((cash, buyer) => {
        if (buyer === turn) return "";
        const price = H.value(l) + l.rent * 2;
        return btn("Offer to " + name(buyer) + " £" + price, () => {
          s.offer = { index, seller: turn, price };
          s.managed.push(turn);
          turn = buyer;
          play();
        }, "", cash - price < (a.leader === buyer ? a.bid : 0));
      }).join("");
      return `<article class="hs-estate-card district${l.district}${l.bond ? " bonded" : ""}${l.upgraded ? " upgraded" : ""}">
        <div class="hs-estate-deed">
          <div class="deed-band"><span class="deed-dist">${H.districts[l.district]}</span><span class="deed-num">Val £${H.value(l)}</span></div>
          <div class="hs-estate-head">
            <div class="hs-estate-art">${deedArt(l)}</div>
            <div>
              <b>${safeText(l.name)}${l.bond ? " (mortgaged)" : l.upgraded ? " ★" : ""}</b>
              <small>Rent £${l.bond ? 0 : l.rent + Number(l.upgraded)}/lot · ${H.districts[l.district]}</small>
            </div>
          </div>
        </div>
        <div class="hs-estate-actions">${manageBtns}${tradeBtns}</div>
      </article>`;
    }).join("");

    return `<section class="harbour harbour-desk">
      <div class="hs-desk-banner" style="--harbour-art:url('${harbourArt}')">
        <div class="hs-desk-head">
          <div>
            <span class="hs-eyebrow">ESTATE LEDGER · ONE DEAL PER LOT</span>
            <h2>${name(turn)} · £${a.balances[turn]} cash · £${info.wealth} worth</h2>
            <small>Build for +£1 rent and +£2 value. Mortgaging raises £5 now (-£1 worth) and suspends rent until repaid for £6 (±£0 worth).</small>
          </div>
          <div class="hs-desk-back">${btn("Back to bidding", play)}</div>
        </div>
      </div>
      <div class="hs-estate-list">${ownedRows}</div>
    </section>`;
  }

  function play() {
    actions = [];
    score = a.balances;
    const lot = lots[s.step];
    const traffic = visitors[s.step];
    const owned = lots.filter(l => l.owner === turn);
    s.managed ||= [];
    const canManage = owned.length && !s.managed.includes(turn);
    const raises = a.bid < 5 ? [1,3,5] : a.bid < 10 ? [2,4,6] : [3,5,8];
    if (s.solo && turn === 1) {
      if (s.offer) return respond(H.bidLimit(lots, s.offer.index, turn, traffic, prefs.skill) >= s.offer.price);
      const mortgaged = owned.find(l => l.bond);
      if (prefs.skill >= 1 && canManage && mortgaged && score[turn] >= 8 && lots.length - s.step >= 2)
        return invest(mortgaged, "repay");
      const site = owned.find(l => !l.upgraded && !l.bond);
      if (prefs.skill >= 2 && canManage && site && score[turn] >= 12 && lots.length - s.step >= 4)
        return invest(site, "build");
      const limit = Math.min(score[turn], H.bidLimit(lots, s.step, turn, traffic, prefs.skill));
      const choices = raises.filter(x => a.bid + x <= limit);
      return act(choices.length ? choices[rand(choices.length)] : 0);
    }
    if (s.offer) {
      const l = lots[s.offer.index];
      return draw(`<section class="harbour harbour-offer">
        <div class="hs-offer-stage" style="--harbour-art:url('${harbourArt}')">
          <div class="hs-contract">
            <span class="hs-eyebrow">PRIVATE WATERFRONT DEED OFFER</span>
            <div class="hs-contract-deed district${l.district}">
              <div class="deed-band"><span class="deed-dist">${H.districts[l.district]}</span><span class="deed-num">Val £${H.value(l)}</span></div>
              <div class="hs-contract-art">${deedArt(l)}</div>
              <b>${safeText(l.name)}</b>
              <span>Rent £${l.rent + Number(l.upgraded)} · Value £${H.value(l)}</span>
            </div>
            <h2>${name(s.offer.seller)} offers ${safeText(l.name)} for £${s.offer.price}</h2>
            <p>${H.districts[l.district]} · Rent £${l.rent + Number(l.upgraded)} · Value £${H.value(l)}</p>
            ${row(btn("Decline", () => respond(false)) +
              btn("Buy £" + s.offer.price, () => respond(true), "primary"))}
          </div>
        </div>
      </section>`);
    }

    const nextBid = a.bid + raises[0];
    const proj = H.projectWin(a, lots, s.step, turn, nextBid, traffic);
    const forecast = proj.affordable
      ? `${name(turn)} at £${nextBid}: ${signed(proj.deltaIncome)}/lot → £${proj.income}/lot · £${proj.wealth} worth (${signed(proj.deltaWealth)} vs pass)`
      : `${name(turn)} passes → £${proj.passCash} cash · £${proj.passWealth} worth`;

    const layout = perimeterCoords(lots.length);
    const perimeterSpaces = lots.map((l, i) => renderDeedCard(l, i, traffic, layout.deeds[i])).join("");
    const cornersHtml = layout.corners
      ? cornerPlaque("start", 1, 1, traffic) +
        cornerPlaque("festival", layout.cols, 1, traffic) +
        cornerPlaque("bonds", layout.cols, 3, traffic) +
        cornerPlaque("bonus", 1, 3, traffic)
      : "";

    const controlButtons = raises.map(x =>
      btn("Bid £" + (a.bid + x), () => act(x), "primary hs-bid-btn", score[turn] < a.bid + x)
    ).join("") +
      btn("Pass", () => act(0), "hs-pass-btn") +
      (canManage ? btn("Manage estate", () => { actions = []; draw(portfolio()); }, "hs-manage-btn") : "");

    const centerColSpan = `2 / ${layout.cols}`;
    const ledger = score.map((cash, i) => {
      const info = account(i);
      const pips = lots.filter(l => l.owner === i).map(l =>
        `<i class="hs-pip district${l.district}${l.bond ? " bonded" : ""}${l.upgraded ? " upgraded" : ""}" title="${safeText(l.name)}"></i>`
      ).join("");
      const passedCls = a.passed.includes(i) ? " is-passed" : "";
      const leaderCls = a.leader === i ? " is-leader" : "";
      const activeCls = turn === i ? " is-turn" : "";
      return `<div class="ledger team${i}${activeCls}${leaderCls}${passedCls}">
        <span class="ledger-seal team${i}">${badgeCode(i)}</span>
        <div class="ledger-info">
          <b>${name(i)} · £${info.wealth} worth</b>
          <span>£${cash} cash · £${info.income}/lot · £${info.equity} assets</span>
        </div>
        ${pips ? `<div class="ledger-pips">${pips}</div>` : ""}
      </div>`;
    }).join("");

    draw(`<section class="harbour hs-tabletop" data-lots="${lots.length}">
      <div class="hs-board" style="--hs-cols:${layout.cols}">
        ${cornersHtml}
        ${perimeterSpaces}
        <div class="hs-center" style="grid-column:${centerColSpan};grid-row:2;--harbour-art:url('${harbourArt}')">
          <div class="hs-center-top">
            <span class="hs-lot-pill district${lot.district}">Lot ${s.step + 1}/${lots.length} · ${H.districts[lot.district]}</span>
            <span class="hs-festival-pill district${traffic}">★ ${H.districts[traffic]} festival · +£1 local rent</span>
          </div>
          <div class="hs-auction-plinth">
            <div class="hs-sale-head">
              <div class="hs-sale-title">
                <h2>${safeText(lot.name)}</h2>
                <div class="hs-lot-specs">
                  <span class="hs-spec">£${lot.rent} rent</span>
                  <span class="hs-spec">£${H.value(lot)} value</span>
                  <span class="hs-spec-note">+£1/pair in district</span>
                </div>
              </div>
              <div class="hs-gavel-box${a.bid ? " has-leader team" + a.leader : ""}">
                <b>${a.bid ? name(a.leader) + " leads at £" + a.bid : "Opening bid £1"}</b>
                <span>${safeText(s.log) || "Most cash + assets wins"}</span>
              </div>
            </div>
            <div class="hs-forecast">${forecast}</div>
            <div class="row hs-controls">${controlButtons}</div>
          </div>
        </div>
      </div>
      <div class="ledgers hs-ledgers">${ledger}</div>
    </section>`);
  }
  play();
}

// Handcrafted illustrated coastal vignettes for every waterfront property.
function deedArt(lot) {
  const byName = {
    Pier: '<path fill="#206d84" d="M2 34q11-4 22 0t22 0 22 0 22 0v6H2z"/><path fill="#7c5234" d="M12 24h68v4H12zm8 4h5v9h-5zm18 0h5v9h-5zm18 0h5v9h-5zm14 0h5v9h-5z"/><path fill="#d75f40" d="M44 5L24 22h20z"/><path fill="#f5ead2" d="M47 9v13h16z"/><rect x="44" y="4" width="2" height="19" fill="#3a281d"/>',
    "Café": '<path fill="#e7c391" d="M16 14h60v23H16z"/><path fill="#c85334" d="M12 12h68l5 9H7z"/><path fill="#fff4d8" d="M20 12h8l-3 9h-8zm16 0h8l-1 9h-8zm16 0h8l1 9h-8zm16 0h7l3 9h-8z"/><rect x="23" y="25" width="12" height="8" rx="1" fill="#3b5e6f"/><rect x="57" y="25" width="12" height="8" rx="1" fill="#3b5e6f"/><path fill="#6d4332" d="M41 24h10v13H41z"/><circle cx="78" cy="31" r="4" fill="#d94662"/>',
    Gallery: '<path fill="#694d8c" d="M46 4L14 15h64zM18 16h56v3H18zM15 34h62v4H15z"/><path fill="#b79ad3" d="M22 19h7v15h-7zm13 0h7v15h-7zm15 0h7v15h-7zm13 0h7v15h-7z"/><circle cx="46" cy="10" r="3.2" fill="#f7e3a1"/><path fill="#3d2b57" d="M42 25h8v9h-8z"/>',
    Marina: '<path fill="#1b6e84" d="M2 33q11-4 22 0t22 0 22 0 22 0v7H2z"/><path fill="#d86848" d="M27 8l-15 19h15z"/><path fill="#fff1cf" d="M30 11v16h12z"/><path fill="#2d95a6" d="M62 6l-13 21h13z"/><path fill="#f7cf72" d="M65 11v16h13z"/><path fill="#214252" d="M10 28h36l-5 5H15zm38 0h34l-5 5H53z"/>',
    Market: '<path fill="#c45c38" d="M10 15l7-9h58l7 9z"/><path fill="#f5d59c" d="M16 15h60v22H16z"/><path fill="#e39a44" d="M20 6h9l-4 9h-9zm17 0h9l-1 9h-9zm17 0h9l2 9h-9zm15 0h6l5 9h-8z"/><rect x="22" y="23" width="14" height="9" fill="#d96b43"/><rect x="40" y="23" width="12" height="9" fill="#46967a"/><rect x="56" y="23" width="14" height="9" fill="#e5b14c"/><path fill="#7b4832" d="M14 35h64v3H14z"/>',
    Lido: '<path fill="#26879c" d="M4 31h84v8H4z"/><path fill="#71d1d9" d="M10 34h72v2H10z"/><path fill="#7d59a8" d="M18 16q14-12 28 0zM48 16q14-12 28 0z"/><path fill="#f5e6c4" d="M25 16q7-9 14 0zM55 16q7-9 14 0z"/><path stroke="#6c4d3a" stroke-width="2" d="M32 16v15M62 16v15"/><circle cx="79" cy="9" r="5" fill="#f7cb5e"/>',
    Ferry: '<path fill="#1b6b82" d="M2 34q11-4 22 0t22 0 22 0 22 0v6H2z"/><path fill="#1f4c63" d="M10 24h70l-8 10H18z"/><path fill="#f7ecd2" d="M20 14h48v10H20z"/><path fill="#d86142" d="M51 6h9v8h-9z"/><rect x="25" y="17" width="8" height="4" rx="1" fill="#2c8ca0"/><rect x="37" y="17" width="8" height="4" rx="1" fill="#2c8ca0"/><rect x="49" y="17" width="8" height="4" rx="1" fill="#2c8ca0"/>',
    Hotel: '<path fill="#d9874c" d="M18 10h56v27H18z"/><path fill="#b84a31" d="M14 10L46 2l32 8z"/><path fill="#fff3d6" d="M24 14h8v6h-8zm13 0h8v6h-8zm13 0h8v6h-8zm13 0h6v6h-6zm-39 9h8v6h-8zm13 0h8v6h-8zm13 0h8v6h-8zm13 0h6v6h-6z"/><path fill="#6d3e2d" d="M41 30h10v7H41z"/><path fill="#f4cb6a" d="M38 29h16v2H38z"/>',
    Arcade: '<path fill="#8460ab" d="M14 9h64v28H14z"/><path fill="#5d3f80" d="M10 7h72v4H10z"/><path fill="#f5e6c8" d="M20 37V22a6 6 0 0 1 12 0v15zm20 0V22a6 6 0 0 1 12 0v15zm20 0V22a6 6 0 0 1 12 0v15z"/><circle cx="26" cy="14" r="2.2" fill="#f7d678"/><circle cx="46" cy="14" r="2.2" fill="#f7d678"/><circle cx="66" cy="14" r="2.2" fill="#f7d678"/>',
    Wharf: '<path fill="#1b6b82" d="M2 34q11-4 22 0t22 0 22 0 22 0v6H2z"/><path fill="#b45a3a" d="M14 18h30v16H14z"/><path fill="#7c422c" d="M12 18l17-8 17 8z"/><path fill="#284c5c" d="M56 34V11h4v23zm0-22l22-5 1 3-23 5z"/><path stroke="#284c5c" stroke-width="1.6" d="M74 9v12"/><rect x="68" y="21" width="12" height="8" fill="#e5a748" stroke="#6c4527" stroke-width="1.2"/>',
    Bakery: '<path fill="#e3a960" d="M17 13h58v24H17z"/><path fill="#ba5335" d="M13 13l7-8h52l7 8z"/><path fill="#6f412e" d="M38 23h16v14H38z"/><path fill="#fff3d4" d="M22 20h11v9H22zm37 0h11v9H59z"/><path fill="#f7d382" d="M46 6q5 0 6 4H40q1-4 6-4z"/><circle cx="27" cy="25" r="3" fill="#c97435"/><circle cx="64" cy="25" r="3" fill="#c97435"/>',
    Theatre: '<path fill="#6d4b94" d="M12 10h68v27H12z"/><path fill="#a37ac9" d="M18 10q28-10 56 0z"/><path fill="#c83f44" d="M22 14h24v23H22q10-12 0-23zm48 0H46v23h24q-10-12 0-23z"/><path fill="#fae3a0" d="M32 33h28v4H32z"/><circle cx="46" cy="9" r="3" fill="#fae3a0"/>',
  };
  const fallback = [
    byName.Marina,
    byName.Market,
    byName.Gallery,
  ][lot.district] || byName.Marina;
  const flag = '<path d="M81 30V4" stroke="#183240" stroke-width="2.2"/><path d="M82 4l10 4.5L82 13z" fill="#d94534"/>';
  return `<svg aria-hidden="true" viewBox="0 0 94 40">${byName[lot.name] || fallback}${lot.upgraded ? flag : ""}</svg>`;
}
