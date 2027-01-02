import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/harbour-street/board-data.js";
import "../src/games/harbour-street/engine.js";
import "../src/core/table3d/layout.js";

const H = GamesBoardHarbour;
const act = (g, type, data = {}) => H.apply(g, { type, ...data }).state;
const roll = (g, ...dice) => act(g, "roll", {dice});
const manage = (g, type, index) => act(g, type, {index});
function grant(g, id, ...indexes) {
  for (const i of indexes) g.deeds[i].owner = id;
}
function draw(deck, id, start = deck === "Fortune" ? 4 : 14) {
  const g = H.create(2);
  g.players[0].pos = start;
  g.decks[deck].splice(id, 1);
  g.decks[deck].unshift(id);
  return roll(g,1,2);
}

test("40 spaces, eight sets, two complete decks and four larger corners", () => {
  assert.equal(H.board.length, 40);
  assert.deepEqual(H.sets.map((_, i) => H.board.filter(b => b.set === i).length), [2,3,3,3,3,3,3,2]);
  for (const [kind,count] of [["station",4],["utility",2],["tax",2],["event",6]])
    assert.equal(H.board.filter(b => b.kind === kind).length, count);
  for (const cards of Object.values(H.decks)) {
    assert.equal(cards.length, 32);
    assert.equal(new Set(cards.map(c => c.text)).size, 32);
    // The second telling changes the joke and nothing else.
    for (let i = 0; i < 16; i++) assert.deepEqual({ ...cards[i + 16], text:"" }, { ...cards[i], text:"" });
    for (const c of cards) assert.ok(c.text.length <= 190 && !/undefined|[{}]/.test(c.text), c.text);
  }
  const mixed = [...Array(16).keys()].map(i => i % 3 ? i : i + 16);
  assert.ok(H.valid(H.create(2, 0, { Fortune:mixed, Treasury:mixed.slice().reverse() }), 2));
  assert.ok(!H.valid(H.create(2, 0, { Fortune:[16, ...Array(15).keys()] }), 2), "both tellings of one card")
  const points = GamesBoardTable.squareLoop(40);
  assert.equal(points.length, 40);
  points.forEach(({x,z,w,d},i) => {
    assert.equal(w === d, i % 10 === 0);
    for (const b of points.slice(i+1))
      assert.ok(Math.abs(x-b.x) >= (w+b.w)/2 || Math.abs(z-b.z) >= (d+b.d)/2);
  });
});

test("replayable dice, one hop per step and salary once on crossing or landing", () => {
  const g = H.create(2);
  g.players[0].pos = 37;
  const result = H.apply(g,{type:"roll",dice:[1,3]});
  assert.deepEqual(result.events,[{dice:[1,3]},{hop:38},{hop:39},{hop:0},{hop:1}]);
  assert.equal(result.state.players[0].cash,1700);
  assert.equal(roll(g,1,2).players[0].cash,1700);
  assert.equal(g.players[0].cash,1500);
  assert.throws(() => roll(g,0,6));
  assert.equal(roll(H.create(2),1,3).players[0].cash,1350);
});

test("doubles keep the turn, three pairs lock up without moving, visiting is safe", () => {
  let g = H.create(2);
  for (let i = 0; i < 2; ++i) {
    g = act(act(roll(g,3,3),"buy"),"end");
    assert.equal(g.current,0);
  }
  g = roll(g,5,5);
  assert.equal(g.players[0].cell,1);
  assert.equal(g.players[0].pos,10);
  assert.equal(act(g,"end").current,1);
  assert.equal(roll(H.create(2),4,6).players[0].cell,0);
  g = H.create(2);
  g.players[0].pos = 26;
  assert.equal(roll(g,2,2).doubles,0);
  assert.equal(roll(g,2,2).players[0].cell,1);
});

test("Lock-up release by payment, doubles or a forced third fee before moving", () => {
  const g = H.create(2);
  Object.assign(g.players[0], {cell:1,pos:10});
  assert.equal(act(g,"pay").players[0].cash,1450);
  const escaped = roll(g,2,2);
  assert.deepEqual([escaped.players[0].pos,escaped.players[0].cash,escaped.doubles],[14,1500,0]);
  assert.equal(roll(g,1,2).players[0].cell,2);
  g.players[0].cell = 3;
  assert.equal(roll(g,1,2).players[0].cash,1450);
  g.players[0].cash = 20;
  grant(g,0,3);
  const held = roll(g,1,2);
  assert.equal(held.debt.amount,50);
  assert.equal(held.players[0].pos,10);
  const freed = manage(held,"mortgage",3);
  assert.equal(freed.players[0].pos,13);
  assert.equal(freed.phase,"buy");
  assert.equal(freed.players[0].cash,10);
});

test("street, full set, development, stations and utility rents transfer correctly", () => {
  let g = H.create(2);
  grant(g,1,1,5,12);
  assert.equal(H.rent(g,1),4);
  assert.equal(H.rent(g,5),25);
  assert.equal(H.rent(g,12,7),28);
  grant(g,1,3,15,25,35,28);
  assert.equal(H.rent(g,5),200);
  assert.equal(H.rent(g,12,7),70);
  assert.equal(H.rent(g,1),8);
  g.players[0].pos = 39;
  assert.deepEqual(roll(g,1,3).players.map(p => p.cash),[1688,1512]);
  g.deeds[1].level = 3;
  assert.equal(H.rent(g,1),125);
});

test("fair start gives later teams a little more, and only when it is on", () => {
  const cash = (n,opts) => H.create(n,0,{},opts).players.map(p => p.cash);
  assert.deepEqual(cash(3),[1500,1500,1500]);
  assert.deepEqual([2,3,4].map(n => cash(n,{fair:true})),[[1500,1520],[1500,1530,1560],[1500,1525,1550,1575]]);
  const g = H.create(4,0,{},{fair:true,startingCash:2000});
  assert.deepEqual(g.players.map((_,i) => H.opening(g,i)),g.players.map(p => p.cash));
  assert.ok(H.valid(g,4));
  assert.equal(H.valid({...g,fair:"yes"},4),false);
  delete g.fair;
  assert.ok(H.valid(g,4),"older saves still load");
});

test("a match begun with the old rents and house prices keeps them to the end", () => {
  const start = opts => {
    const g = H.create(2,0,{},opts);
    grant(g,0,37,39);
    g.phase = "end";
    return g;
  };
  const now = start(), old = start();
  delete old.fair;
  assert.deepEqual([now,old].map(g => H.rent(g,39)),[108,104]);
  assert.deepEqual([now,old].map(g => manage(g,"build",39).players[0].cash),[1360,1300]);
  for (const g of [now,old]) {
    const built = manage(g,"build",39);
    assert.ok(H.valid(JSON.parse(JSON.stringify(built)),2));
    assert.equal(H.worth(built,0),H.worth(g,0),"a new house is worth what it cost");
    assert.equal(manage(built,"sell",39).players[0].cash,(g === now ? 1430 : 1400));
  }
  for (const b of H.board.filter(b => b.kind === "street")) {
    assert.equal(H.rates(old,b).rents.length,6,b.name);
    assert.equal(H.rates(now,b),b);
  }
});

test("no card sends a team straight to one of the dearest cities", () => {
  for (const card of Object.values(H.decks).flat()) {
    const land = Number.isInteger(card.to) && H.board[card.to];
    if (land) assert.ok(!(land.price > 240),card.text);
  }
  assert.ok(Object.values(H.decks).flat().some(c => H.board[c.to]?.price),"the check reads real cards");
});

test("auctions include the mover, exclude passed seats and charge only the leader", () => {
  let g = act(roll(H.create(3),2,3),"auction");
  const bid = amount => act(g,"bid",{amount});
  assert.throws(() => bid(1501));
  assert.throws(() => act(g,"end"));
  g = bid(55);
  assert.throws(() => bid(54));
  g = bid(0);
  g = bid(60);
  assert.equal(H.actor(g),0);
  g = bid(65);
  assert.equal(H.actor(g),2);
  g = bid(0);
  assert.equal(g.deeds[5].owner,0);
  assert.equal(g.players[0].cash,1435);
  assert.equal(g.phase,"end");
});

test("an open auction takes bids from any solvent seat at any moment and sells on the hammer", () => {
  let g = act(roll(H.create(3),2,3),"auction");
  const bid = (seat,amount) => { g = act(g,"bid",{seat,amount}); };
  bid(2,20);
  bid(1,30);
  // Two phones tap the same price together: the first counts, the second is refused.
  assert.throws(() => act(g,"bid",{seat:0,amount:30}));
  assert.throws(() => act(g,"bid",{seat:1,amount:40}),"the leader cannot outbid itself");
  assert.throws(() => act(g,"bid",{seat:3,amount:40}));
  assert.throws(() => act(g,"bid",{seat:1,amount:0}),"the leader cannot drop out");
  bid(0,0);
  assert.throws(() => act(g,"bid",{seat:0,amount:0}));
  // A team that dropped out may come back while the lot is open.
  bid(0,45);
  assert.deepEqual(g.auction.passed,[]);
  assert.ok(H.valid(g,3));
  g = act(g,"hammer");
  assert.equal(g.deeds[5].owner,0);
  assert.equal(g.players[0].cash,1455);
  assert.equal(g.phase,"end");
  // With no bids the hammer leaves the deed with the bank.
  g = act(act(roll(H.create(2),2,3),"auction"),"hammer");
  assert.equal(g.deeds[5].owner,-1);
  assert.throws(() => act(g,"hammer"));
});

test("building and selling are even, hotels exchange four houses, supplies are finite", () => {
  let g = H.create(2);
  grant(g,0,1,3);
  g = manage(g,"build",1);
  assert.throws(() => manage(g,"build",1));
  assert.throws(() => manage(g,"mortgage",3));
  for (let i=1; i<9; i++) g = manage(g,"build",i%2 ? 3 : 1);
  assert.deepEqual(H.supply(g),{houses:28,hotels:11});
  assert.throws(() => manage(g,"sell",3));
  g = manage(g,"sell",1);
  assert.deepEqual(H.supply(g),{houses:24,hotels:12});
  const others = H.board.filter(b => b.set > 0);
  for (const b of others.slice(0,12)) Object.assign(g.deeds[b.index],{owner:1,level:5});
  assert.throws(() => manage(g,"build",1));
  for (const b of others.slice(0,6)) g.deeds[b.index].level = 4;
  g.deeds[1].level = g.deeds[3].level = 0;
  for (const b of others.slice(6,8)) g.deeds[b.index].level = 4;
  assert.equal(H.supply(g).houses,0);
  assert.throws(() => manage(g,"build",1));
});

test("mortgage suspends rent and construction and redemption costs principal plus 10%", () => {
  let g = H.create(2);
  grant(g,0,1,3);
  g = manage(g,"mortgage",3);
  assert.equal(H.rent(g,3),0);
  assert.equal(g.players[0].cash,1540);
  assert.throws(() => manage(g,"build",1));
  assert.throws(() => manage(g,"mortgage",3));
  g = manage(g,"redeem",3);
  assert.equal(g.players[0].cash,1496);
  assert.equal(H.rent(g,3),12);
});

test("cash and deed exchanges require consent, resume and preserve the mover", () => {
  let g = H.create(2);
  grant(g,0,3);
  grant(g,1,5);
  const offer = {give:3,take:5,to:1,cash:100};
  assert.throws(() => act(g,"trade",{...offer,cash:1600}));
  g = act(g,"trade",offer);
  assert.equal(H.actor(g),1);
  assert.equal(act(g,"decline").deeds[3].owner,0);
  g = act(JSON.parse(JSON.stringify(g)),"accept");
  assert.deepEqual(g.players.map(p => p.cash),[1400,1600]);
  assert.deepEqual([g.deeds[3].owner,g.deeds[5].owner,H.actor(g)],[1,0,0]);
});

test("a team can offer a deal out of turn, take it back, and waits a turn after a refusal", () => {
  let g = H.create(3);
  grant(g,1,5);
  grant(g,2,6);
  const offer = {from:2,to:1,gives:[6],takes:[5],cash:50};
  g = act(g,"trade",offer);
  assert.ok(H.valid(g,3));
  assert.equal(H.actor(g),1);
  const done = act(JSON.parse(JSON.stringify(g)),"accept");
  assert.deepEqual([done.deeds[5].owner,done.deeds[6].owner],[2,1]);
  assert.deepEqual(done.players.map(p => p.cash),[1500,1550,1450]);
  assert.deepEqual([done.current,done.phase,done.traded],[0,"roll",false]);
  assert.equal(act(g,"withdraw").offer,undefined);
  g = act(g,"decline");
  assert.throws(() => act(g,"trade",offer));
  assert.ok(H.valid(g,3));
  // The team whose turn it is may still offer, and the next turn clears the refusal.
  assert.ok(act(g,"trade",{to:1,gives:[],takes:[5],cash:80}).offer);
  g.phase = "end";
  g = act(g,"end");
  assert.ok(act(g,"trade",offer).offer);
  for (const bad of [{from:1},{from:5},{from:-1},{from:0}]) assert.throws(() => act(g,"trade",{...offer,...bad}));
});

test("bankruptcy transfers cash, mortgaged deeds and held cards to the creditor", () => {
  let g = draw("Fortune",7);
  g.phase = "roll";
  g.players[0].pos = 35;
  g.players[0].cash = 4;
  grant(g,0,1);
  grant(g,1,37,39);
  g = roll(g,1,3);
  assert.throws(() => act(g,"bankrupt"));
  g = act(manage(g,"mortgage",1),"bankrupt");
  assert.equal(g.deeds[1].owner,1);
  // £34 left over, less £3 to the bank for the £30 mortgage.
  assert.equal(g.players[1].cash,1531);
  assert.deepEqual(g.players[1].cards,["Fortune"]);
  assert.equal(g.players[0].out,true);
  assert.equal(g.phase,"over");
  assert.deepEqual(H.finalScores(g),[-1,1531 + 360 + 420 + 30]);
});

test("bank repossessions auction each deed to surviving players then skip the debtor", () => {
  let g = H.create(3);
  grant(g,0,1,3);
  g.players[0].cash = 0;
  g = roll(g,1,3);
  for (const i of [1,3]) g = manage(g,"mortgage",i);
  g = act(g,"bankrupt");
  for (const i of [1,3]) {
    assert.equal(H.actor(g),1);
    assert.ok(H.valid(g,3));
    g = act(act(g,"bid",{amount:10}),"bid",{amount:0});
    assert.equal(g.deeds[i].owner,1);
    assert.equal(g.deeds[i].mortgaged,false);
  }
  assert.equal(g.current,1);
});

test("event cards move, pay, collect, detain and circulate only after release", () => {
  assert.equal(draw("Fortune",0).players[0].cash,1700);
  assert.equal(draw("Fortune",4).players[0].cash,1350);
  assert.equal(draw("Fortune",3).players[0].pos,15);
  assert.equal(draw("Treasury",1).players[0].cash,1550);
  assert.equal(draw("Treasury",7).players[0].cash,1660);
  assert.equal(draw("Fortune",6).players[0].cell,1);
  let g = draw("Treasury",5);
  assert.equal(g.decks.Treasury.length,15);
  g.phase = "roll";
  Object.assign(g.players[0],{pos:10,cell:1});
  g = act(g,"card");
  assert.equal(g.players[0].cell,0);
  assert.deepEqual(g.players[0].cards,[]);
  assert.equal(g.decks.Treasury.at(-1),5);
  assert.ok(H.valid(g,2));
  g.decks.Treasury.push(5);
  assert.equal(H.valid(g,2),false);
});

test("round limits count complete turns and value cash plus assets", () => {
  let g = H.create(2,1);
  g = act(act(roll(g,2,3),"buy"),"end");
  assert.equal(H.worth(g,0),1500);
  g = act(roll(g,1,3),"end");
  assert.equal(g.phase,"over");
  assert.deepEqual(H.finalScores(g),[1500,1350]);
});

test("all AI levels settle matches and preserve save invariants", () => {
  let seed = 421;
  const die = () => 1 + Math.floor(((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/2**32)*6);
  for (let skill=0; skill<4; skill++) {
    let g = H.create(2 + skill%3,60);
    for (let i=0; i<1400 && g.phase !== "over"; i++) {
      assert.ok(H.valid(g,g.players.length));
      const action = H.ai(g,skill);
      if (action.type === "roll") action.dice = [die(),die()];
      g = H.apply(g,action).state;
    }
    assert.equal(g.phase,"over");
  }
});

test("catalogue supplies matching card destinations, prices and rent schedules", () => {
  const sites = H.board.filter(b => b.price);
  assert.equal(new Set(sites.map(b => b.name)).size, 28);
  assert.equal(new Set(H.sets.map(set => set[1])).size, 8);
  for (const city of sites.filter(b => b.kind === "street")) {
    assert.equal(city.rents.length, 6);
    assert.ok(city.rents.every((n,i,a) => n > 0 && (!i || n > a[i-1])));
    assert.equal(city.cost,H.sets[city.set][2]);
  }
  for (const card of Object.values(H.decks).flat()) {
    if (card.to !== undefined) assert.ok(card.text.includes(H.board[card.to].name));
  }
});

test("packages of several deeds swap together and reject duplicates or deeds the team does not hold", () => {
  let g = H.create(3);
  for (const i of [1,3]) grant(g,0,i);
  for (const i of [6,8,9]) grant(g,1,i);
  assert.throws(() => act(g,"trade",{to:1,gives:[1,1],takes:[],cash:0}));
  assert.throws(() => act(g,"trade",{to:1,gives:[6],takes:[],cash:0}));
  assert.throws(() => act(g,"trade",{to:1,gives:[],takes:[],cash:50}));
  assert.throws(() => act(g,"trade",{to:1,gives:[7],takes:[],cash:0}));
  g = act(g,"trade",{to:1,gives:[1,3],takes:[6,8,9],cash:-40});
  g = act(g,"accept");
  assert.deepEqual([1,3,6,8,9].map(i => g.deeds[i].owner),[1,1,0,0,0]);
  assert.deepEqual(g.players.slice(0,2).map(p => p.cash),[1540,1460]);
});
test("AI seeks the missing deed, builds on acceptance and mortgages to cover a bill", () => {
  let g = H.create(2);
  grant(g,0,1);
  grant(g,1,3);
  g.phase = "end";
  const offer = H.ai(g,3);
  assert.equal(offer.type,"trade");
  g = act(H.apply(g,offer).state,"accept");
  assert.equal(H.ai(g,3).type,"build");
  g.phase = "roll";
  g.players[0].cash = 130;
  g = roll(g,1,3);
  const action = H.ai(g,3);
  assert.equal(action.type,"mortgage");
  g = H.apply(g,action).state;
  assert.ok(!g.debt && g.players[0].cash >= 0);
});

test("saves reject impossible ownership, uneven development and invalid bids", () => {
  const g = H.create(2);
  grant(g,0,1);
  g.deeds[1].level = 1;
  assert.equal(H.valid(g,2),false);
  grant(g,0,3);
  assert.equal(H.valid(g,2),true);
  g.deeds[1].level = 2;
  assert.equal(H.valid(g,2),false);
  const sale = act(roll(H.create(2),2,3),"auction");
  assert.equal(H.valid(sale,2),true);
  sale.auction.leader = 2;
  assert.equal(H.valid(sale,2),false);
  Object.assign(sale.auction,{leader:0,bid:1501});
  assert.equal(H.valid(sale,2),false);
});

// Play whole matches with one skill level per seat and count the wins.
function duel(a, b, matches) {
  let seed = 97, wins = 0;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/2**32, die = () => 1 + Math.floor(random()*6);
  const shuffled = cards => cards.map((_,i) => [random(),i]).sort((x,y) => x[0]-y[0]).map(x => x[1]);
  for (let m = 0; m < matches; m++) {
    const skills = m % 2 ? [a,b] : [b,a];
    let g = H.create(2,60,Object.fromEntries(Object.entries(H.decks).map(([key,cards]) => [key,shuffled(cards.slice(0,16))])));
    while (g.phase !== "over") {
      const action = H.ai(g,skills[H.actor(g)]);
      if (action.type === "roll") action.dice = [die(),die()];
      g = H.apply(g,action).state;
    }
    const [x,y] = H.finalScores(g);
    if (skills[x > y ? 0 : 1] === a) wins++;
  }
  return wins;
}

test("no AI level gives valuable deeds away, and each still takes a clear gift", () => {
  for (let skill = 0; skill < 4; skill++) {
    const g = H.create(2);
    grant(g,0,1);
    grant(g,1,37,39);
    g.phase = "end";
    const answer = offer => H.ai(act(g,"trade",{to:1,...offer}),skill).type;
    assert.equal(answer({gives:[],takes:[37],cash:0}),"decline");
    assert.equal(answer({gives:[1],takes:[37,39],cash:0}),"decline");
    assert.equal(answer({gives:[1],takes:[],cash:100}),"accept");
  }
});

test("a mortgaged deed can be traded, and its new owner pays the bank 10% of the loan", () => {
  let g = H.create(2);
  grant(g,0,6);
  grant(g,1,39);
  g.deeds[39].mortgaged = true;
  g.phase = "end";
  assert.equal(H.transferFee(g,[6,39]),21);
  const offer = {to:1,gives:[6],takes:[39],cash:100};
  g.players[0].cash = 120;
  assert.throws(() => act(g,"trade",offer));
  g.players[0].cash = 121;
  g = act(act(g,"trade",offer),"accept");
  assert.deepEqual(g.players.map(p => p.cash),[0,1600]);
  assert.deepEqual([g.deeds[39].owner,g.deeds[39].mortgaged],[0,true]);
  assert.ok(H.valid(g,2));
});

test("debt trades require net positive cash after mortgage transfer fees, and AI accounts for transfer fees", () => {
  let g = H.create(2);
  grant(g,0,6);
  grant(g,1,39);
  g.deeds[39].mortgaged = true; // transferFee = 21
  g.phase = "end";
  g.players[0].cash = 100;
  g.debt = { amount:200, creditor:-1, move:0 };
  // Debtor proposes: gets £20 cash but pays £21 transferFee -> net -£1 -> illegal!
  assert.equal(H.legalOffer(g,{to:1,gives:[6],takes:[39],cash:-20}),false);
  // Debtor proposes: gets £21 cash and pays £21 transferFee -> net £0 -> illegal!
  assert.equal(H.legalOffer(g,{to:1,gives:[6],takes:[39],cash:-21}),false);
  // Debtor proposes: gets £22 cash and pays £21 transferFee -> net +£1 -> legal!
  assert.equal(H.legalOffer(g,{to:1,gives:[6],takes:[39],cash:-22}),true);
  // Rival proposes to debtor with mortgaged deed (transferFee 21): £20 cash gives debtor net -£1 -> illegal!
  assert.equal(H.legalOffer(g,{from:1,to:0,gives:[39],takes:[6],cash:20}),false);
  assert.equal(H.legalOffer(g,{from:1,to:0,gives:[39],takes:[6],cash:22}),true);
  // AI affordability accounts for transferFee on incoming mortgaged deeds.
  const a = H.create(2);
  grant(a,0,37,39);
  a.deeds[37].mortgaged = true; // fee 18
  a.deeds[39].mortgaged = true; // fee 21 -> total 39
  a.phase = "end";
  a.players[1].cash = 50; // below skill 2 keep (70), and netCash = 0 - 39 = -39 -> cash + netCash = 11 < 70
  const offered = act(a,"trade",{to:1,gives:[37,39],takes:[],cash:0});
  assert.equal(H.ai(offered,2).type,"decline");
});

test("a stronger AI level wins more often", () => {
  // Over 400 shuffled matches each step wins 59–73%. The margins here allow for a smaller sample.
  for (const [a,b,least] of [[1,0,96],[2,1,82],[3,2,82],[3,0,104]]) {
    const wins = duel(a,b,150);
    assert.ok(wins >= least * 150 / 160, `level ${a} beat level ${b} in ${wins} of 150`);
  }
});

test("a refused AI offer is not repeated straight away", () => {
  let g = H.create(2);
  grant(g,1,1);
  grant(g,0,3);
  g.current = 1;
  g.phase = "end";
  const offer = H.ai(g,3);
  assert.equal(offer.type,"trade");
  g = act(H.apply(g,offer).state,"decline");
  g.traded = false;
  assert.notEqual(H.ai(g,3).type,"trade");
  g.round += 5;
  assert.equal(H.ai(g,3).type,"trade");
  assert.ok(H.valid(g,2) && !/[<>]/.test(JSON.stringify(g)));
});

test("matches record rent earned and net worth per round, and saves without them still load", () => {
  let g = H.create(2);
  grant(g,1,6);
  g = act(roll(g,2,4),"end");
  assert.deepEqual(g.earned,{6:6});
  g = act(roll(g,4,6),"end");
  assert.deepEqual(g.history,[[1494,1606]]);
  assert.ok(H.valid(g,2));
  const older = structuredClone(g);
  delete older.earned; delete older.history; delete older.snubs;
  assert.ok(H.valid(older,2));
  assert.equal(H.valid({...g,history:[["x",1]]},2),false);
  assert.equal(H.valid({...g,earned:{5:"x"}},2),false);
});

test("every set is one part of the world, dearer ones richer, and every city and hub has a flag", async () => {
  await import("../src/games/harbour-street/flags.js");
  const places = H.board.filter(b => ["street","station"].includes(b.kind));
  assert.equal(new Set(places.map(b => b.country)).size, 26);
  for (const b of places) assert.ok(GamesBoardFlags.has(b.country), b.country);
  assert.equal(new Set(H.sets.map(set => set[3])).size, 8);
  // Rough output of each country in billions of dollars. A set's total rises along the board.
  const output = { Latvia:44, Bulgaria:102, Tunisia:49, Morocco:144, Egypt:396, Ecuador:119, Peru:267, Colombia:364,
    Portugal:289, Czechia:343, Austria:512, Vietnam:430, Philippines:437, Thailand:515, "South Korea":1713, Australia:1728,
    Japan:4204, Italy:2301, France:3052, Germany:4526, Canada:2142, "United States":27721 };
  const cities = H.board.filter(b => b.kind === "street");
  for (const [i, city] of cities.entries()) if (i && cities[i - 1].set === city.set)
    assert.ok(output[city.country] > output[cities[i - 1].country], city.name);
  const totals = H.sets.map((_, set) => cities.filter(b => b.set === set).reduce((sum, b) => sum + output[b.country], 0));
  totals.forEach((sum, i) => assert.ok(!i || sum > totals[i - 1], H.sets[i][0]));
  // The usual board: a tax on the fourth space and one before the last, hubs every ten, corners on the tens.
  assert.deepEqual(H.board.filter(b => b.kind === "tax").map(b => b.index), [4, 38]);
  assert.deepEqual(H.board.filter(b => b.kind === "station").map(b => b.index), [5, 15, 25, 35]);
});

test("cards to a hub pay double, to a utility ten times the dice, and a birthday is paid by all", () => {
  const visit = (deck, id, start, ...taken) => {
    const g = H.create(3);
    g.players[0].pos = start;
    grant(g, 1, ...taken);
    g.players[2].cash = 4;
    g.decks[deck].splice(id, 1);
    g.decks[deck].unshift(id);
    return roll(g,1,2).players.map(p => p.cash);
  };
  // From 7 the next hub is 15, and from 17 the next utility is 28.
  assert.deepEqual(visit("Fortune",3,4,15), [1450,1550,4]);
  assert.deepEqual(visit("Fortune",3,4,5,15), [1400,1600,4]);
  assert.deepEqual(visit("Treasury",2,14,28), [1470,1530,4]);
  const birthday = H.decks.Treasury.findIndex(c => c.each);
  assert.deepEqual(visit("Treasury",birthday,14), [1514,1490,0]);
});

test("quick start deals equal deeds, charges printed prices, keeps £300, avoids complete sets and passes save checks", () => {
  const hasFullSet = (g, id) => {
    const owned = H.owned(g, id);
    return owned.some(b => {
      const group = H.board.filter(x => b.kind === "street" ? x.set === b.set : x.kind === b.kind);
      return group.every(x => g.deeds[x.index].owner === id);
    });
  };
  const makeRng = seed => {
    let s = seed >>> 0;
    return () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 2**32);
  };
  // Quick start off matches the original start exactly.
  for (const count of [2, 3, 4]) {
    for (const limit of [0, 12, 24]) {
      const plain = H.create(count, limit);
      assert.deepEqual(H.create(count, limit, {}, { quick: false }), plain);
      assert.ok(plain.deeds.every(d => d.owner === -1 && d.level === 0 && !d.mortgaged));
      assert.ok(plain.players.every(p => p.cash === 1500));
      assert.deepEqual(plain.log, []);
    }
  }
  // Many random seeds for 2, 3 and 4 teams, plus degenerate constant RNGs that exercise the fallback.
  const expected = { 2:5, 3:4, 4:3 };
  const sources = [
    ...Array.from({ length: 120 }, (_, i) => makeRng(1000 + i * 7919)),
    () => 0,
    () => 0.999999,
  ];
  for (const count of [2, 3, 4]) {
    for (const [k, rng] of sources.entries()) {
      const limit = [0, 12, 24][k % 3];
      const g = H.create(count, limit, {}, { quick: true, random: rng });
      assert.equal(g.limit, limit);
      assert.ok(H.valid(g, count));
      assert.ok(H.valid(JSON.parse(JSON.stringify(g)), count));
      const allDealt = [];
      for (let id = 0; id < count; id++) {
        const mine = H.owned(g, id);
        assert.equal(mine.length, expected[count]);
        const spent = mine.reduce((sum, b) => sum + b.price, 0);
        assert.equal(g.players[id].cash, 1500 - spent);
        assert.ok(g.players[id].cash >= 300, `team ${id} had cash ${g.players[id].cash}`);
        assert.equal(H.worth(g, id), 1500);
        assert.equal(hasFullSet(g, id), false);
        for (const b of mine) {
          assert.ok(b.price > 0);
          assert.equal(g.deeds[b.index].level, 0);
          assert.equal(g.deeds[b.index].mortgaged, false);
          allDealt.push(b.index);
        }
      }
      assert.equal(new Set(allDealt).size, count * expected[count]);
      assert.equal(g.log.length, count);
      for (let id = 0; id < count; id++) {
        assert.ok(g.log[id].startsWith("T" + (id + 1) + " dealt "));
      }
    }
  }
  // Same random seed reproduces the exact same opening deal.
  const a = H.create(3, 12, {}, { quick: true, random: makeRng(77) });
  const b = H.create(3, 12, {}, { quick: true, random: makeRng(77) });
  assert.deepEqual(a, b);
  // Computers play a quick-start match to completion with valid saved states throughout.
  const rng = makeRng(2026);
  const die = () => 1 + Math.floor(rng() * 6);
  let g = H.create(4, 12, {}, { quick: true, random: rng });
  for (let i = 0; i < 1200 && g.phase !== "over"; i++) {
    assert.ok(H.valid(g, 4));
    const action = H.ai(g, 2);
    if (action.type === "roll") action.dice = [die(), die()];
    g = H.apply(g, action).state;
  }
  assert.equal(g.phase, "over");
});

test("auction bids and passes are tied to the auction id and lot, including repeated auctions of the same deed", () => {
  // Multi-lot bankruptcy auction: lot A then lot B get distinct auction ids.
  let g = H.create(3);
  grant(g, 0, 1, 3);
  g.players[0].cash = 0;
  g = roll(g, 1, 3);
  for (const i of [1, 3]) g = manage(g, "mortgage", i);
  g = act(g, "bankrupt");
  assert.equal(g.auction.lots[0], 1);
  assert.equal(g.auction.id, 1);
  assert.equal(g.auctionSeq, 1);
  assert.ok(H.valid(g, 3));

  // Fresh bid with matching auction id and lot succeeds.
  const idA = g.auction.id, lotA = g.auction.lots[0];
  g = act(g, "bid", { seat: 1, auction: idA, lot: lotA, amount: 25 });
  assert.deepEqual([g.auction.bid, g.auction.leader], [25, 1]);

  // Duplicate/lower bid on the same auction still throws.
  assert.throws(() => act(g, "bid", { seat: 2, auction: idA, lot: lotA, amount: 25 }));
  // Wrong lot on the right auction id throws.
  assert.throws(() => act(g, "bid", { seat: 2, auction: idA, lot: 3, amount: 30 }));
  // Computer player still bids cleanly on the current auction.
  const aiBid = H.ai(g, 2, 2);
  assert.equal(aiBid.type, "bid");
  assert.doesNotThrow(() => H.apply(g, aiBid));

  // Hammer lot A -> opens lot B with a new auction id.
  g = act(g, "hammer");
  assert.equal(g.auction.lots[0], 3);
  assert.equal(g.auction.id, 2);
  assert.equal(g.auctionSeq, 2);
  const beforeLotB = structuredClone(g);

  // Late bid and late pass from lot A delivered during lot B throw and change nothing.
  assert.throws(() => act(g, "bid", { seat: 2, auction: idA, lot: lotA, amount: 40 }));
  assert.throws(() => act(g, "bid", { seat: 2, auction: idA, lot: lotA, amount: 0 }));
  assert.throws(() => act(g, "bid", { seat: 2, auction: idA, lot: 3, amount: 40 }));
  assert.throws(() => act(g, "bid", { seat: 2, auction: 2, lot: lotA, amount: 40 }));
  assert.deepEqual(g, beforeLotB);

  // Player can immediately bid on lot B with the current id and lot.
  g = act(g, "bid", { seat: 2, auction: 2, lot: 3, amount: 15 });
  assert.deepEqual([g.auction.bid, g.auction.leader], [15, 2]);

  // Same property auctioned twice: lot 5 goes unsold once, then is auctioned again.
  let s = act(roll(H.create(2), 2, 3), "auction");
  const firstId = s.auction.id, sameLot = s.auction.lots[0];
  assert.equal(sameLot, 5);
  assert.equal(firstId, 1);
  s = act(s, "hammer");
  assert.equal(s.deeds[5].owner, -1);
  s.phase = "buy";
  s.players[0].pos = 5;
  s = act(s, "auction");
  assert.equal(s.auction.lots[0], 5);
  assert.equal(s.auction.id, 2);
  assert.equal(s.auctionSeq, 2);
  const beforeSecond = structuredClone(s);
  assert.throws(() => act(s, "bid", { seat: 1, auction: firstId, lot: sameLot, amount: 20 }));
  assert.throws(() => act(s, "bid", { seat: 1, auction: firstId, lot: sameLot, amount: 0 }));
  assert.deepEqual(s, beforeSecond);
  // Fresh bid on the second auction of the same deed succeeds once.
  s = act(s, "bid", { seat: 1, auction: 2, lot: sameLot, amount: 20 });
  assert.deepEqual([s.auction.bid, s.auction.leader], [20, 1]);
  assert.equal(s.players[1].cash, 1500);
  // TV / direct call without auction/lot still works.
  s = act(s, "bid", { seat: 0, amount: 30 });
  assert.deepEqual([s.auction.bid, s.auction.leader], [30, 0]);
});

test("pre-change mid-auction saves remain valid and advance to numbered auctions", () => {
  const g = H.create(3);
  g.phase = "auction";
  g.auction = { lots: [5, 15], leader: -1, bid: 0, passed: [] };
  assert.equal(g.auctionSeq, undefined);
  assert.equal(g.auction.id, undefined);
  assert.ok(H.valid(g, 3));

  // Phone view tags old mid-auction saves with auction id 0; stale id 1 is refused.
  assert.throws(() => act(g, "bid", { seat: 0, auction: 1, lot: 5, amount: 20 }));
  const bidded = act(g, "bid", { seat: 0, auction: 0, lot: 5, amount: 20 });
  assert.deepEqual([bidded.auction.bid, bidded.auction.leader], [20, 0]);

  // After hammering lot 5, lot 15 gets id 1 and rejects the old auction id 0.
  const next = act(bidded, "hammer");
  assert.equal(next.auctionSeq, 1);
  assert.equal(next.auction.id, 1);
  assert.equal(next.auction.lots[0], 15);
  assert.ok(H.valid(next, 3));
  assert.throws(() => act(next, "bid", { seat: 1, auction: 0, lot: 5, amount: 30 }));
  assert.throws(() => act(next, "bid", { seat: 1, auction: 0, lot: 15, amount: 30 }));
  assert.equal(act(next, "bid", { seat: 1, auction: 1, lot: 15, amount: 30 }).auction.leader, 1);

  // Invalid auctionSeq or auction.id values are rejected by valid().
  for (const badSeq of [-1, 1.5, "1", null]) {
    assert.equal(H.valid({ ...next, auctionSeq: badSeq }, 3), false);
  }
  for (const badId of [0, -1, 1.5, "1", null, 2]) {
    assert.equal(H.valid({ ...next, auction: { ...next.auction, id: badId } }, 3), false);
  }
});

test("Optional landing rewards and budgets survive a save and leave passing Start unchanged", () => {
  const g = H.create(2,6,{}, {startingCash:2000,doubleStart:true,bonus:true});
  assert.ok(H.valid(JSON.parse(JSON.stringify(g)),2));
  assert.equal(g.players[0].cash,2000);
  g.players[0].pos = 35;
  assert.equal(roll(g,2,3).players[0].cash,2400);
  assert.equal(roll(g,3,3).players[0].cash,2200);
  g.players[0].pos = 15;
  assert.equal(roll(g,2,3).players[0].cash,2250);
  assert.ok(!H.valid({...g,bonus:"yes"},2));
  const legacy = H.create(2);
  delete legacy.startingCash;
  delete legacy.doubleStart;
  delete legacy.bonus;
  legacy.players[0].pos = 15;
  assert.ok(H.valid(legacy,2));
  assert.equal(roll(legacy,2,3).players[0].cash,1500);
});
