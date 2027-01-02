import test from "node:test";
import assert from "node:assert/strict";
import "../src/games/crown-isles/board-data.js";
import "../src/games/crown-isles/lost-data.js";
import "../src/games/crown-isles/orbit.js";
import "../src/games/crown-isles/map.js";
import "../src/games/crown-isles/lost-map.js";
import "../src/games/crown-isles/engine.js";
import "../src/core/table3d/layout.js";

const C = globalThis.GamesBoardIsles;

test("Inset perimeter spaces run clockwise without overlapping or filling corners", () => {
  for (const count of [6, 8, 12]) {
    const points = GamesBoardTable.squarePerimeter(count);
    assert.equal(points.length, count);
    assert.deepEqual([...new Set(points.map(p => p.side))], [0, 1, 2, 3]);
    points.forEach(({ x, z }, i) => {
      assert.equal(Math.max(Math.abs(x), Math.abs(z)), 4.22);
      const next = points[(i + 1) % count];
      assert.ok(x * next.z - z * next.x > 0);
      for (const other of points.slice(i + 1)) {
        assert.ok(Math.abs(other.x - x) > 2.26 || Math.abs(other.z - z) > 1.9);
      }
    });
  }
});

function battle(n=3) {
  const g = C.create(n);
  g.reserve.fill(0);
  g.phase = "attack";
  g.armies[0] = 7;
  return g;
}
function take(g,from,to) {
  return C.apply(g,{type:"attack",from,to,count:3,attack:[4,6,5],defence:[3]});
}
function give(g,p,ids) {
  g.hands[p].push(...ids);
  g.deck = g.deck.filter(i => !ids.includes(i));
}

test("Risky Isles has 42 connected, triangulated territories with symmetric routes", () => {
  const world = C.territories;
  assert.equal(world.length,42);
  assert.deepEqual(C.continents.map(c => c.bonus).sort(),[2,2,3,5,5,7]);
  assert.equal(RiskyIslesMap.tiles.length,world.length);
  const g = C.create(2);
  g.owners.fill(0);
  assert.equal(C.connected(g,0).length,41);
  for (const t of world) {
    assert.equal(new Set(t.neighbours).size,t.neighbours.length);
    assert.ok(!t.neighbours.includes(t.id));
    for (const j of t.neighbours) assert.ok(world[j].neighbours.includes(t.id));
    const m = RiskyIslesMap.tiles[t.id];
    assert.ok(m.faces.length && m.faces.every(i => i>=0 && i<m.points.length));
    assert.equal(m.ends.at(-1),m.points.length);
  }
  for (const [a,b] of C.seaLinks) assert.ok(world[a].neighbours.includes(b));
});

test("Teams can deploy at the same time by naming their seat", () => {
  let g = C.create(3);
  const all = seat => ({type:"deploy",seat,places:Array(g.reserve[seat]).fill(C.owned(g,seat)[0])});
  assert.throws(() => C.apply(g,{type:"deploy",seat:2,places:[C.owned(g,1)[0]]}));
  assert.throws(() => C.apply(g,{type:"deploy",seat:3,places:[0]}));
  g = C.apply(g,all(2));
  assert.deepEqual([g.current,g.phase,g.reserve[2]],[0,"setup",0]);
  assert.ok(C.valid(g,3));
  g = C.apply(g,all(0));
  assert.equal(g.current,1);
  g = C.apply(g,all(1));
  assert.deepEqual([g.current,g.phase],[0,"reinforce"]);
  assert.ok(C.valid(g,3));
});

test("Dealing and deployment give each team the right starting strength", () => {
  for (const n of [2,3,4]) {
    let g = C.create(n);
    const counts = g.hands.map((_,i) => C.owned(g,i).length);
    assert.ok(Math.max(...counts)-Math.min(...counts)<=1);
    assert.throws(() => C.apply(g,{type:"deploy",places:[1]}));
    assert.throws(() => C.apply(g,{type:"place",amount:1,to:0}));
    while (g.phase==="setup") {
      const places = Array(g.reserve[g.current]).fill(C.owned(g)[0]);
      g = C.apply(g,{type:"deploy",places});
    }
    assert.equal(g.phase,"reinforce");
    for (let i=0;i<n;i++) assert.equal(C.owned(g,i).reduce((s,j) => s+g.armies[j],0),[40,35,30][n-2]);
  }
});

test("Territory thirds round down with a minimum of three, plus complete continents", () => {
  const g = battle();
  g.owners.fill(1);
  g.owners[0] = 0;
  assert.equal(C.reinforcements(g),3);
  g.owners.fill(0,0,14);
  assert.equal(C.reinforcements(g),4+5+2);
  g.owners[6] = 1;
  assert.equal(C.reinforcements(g),4+2);
});

test("Dice sort independently, ties defend and the HUD odds enumerate actual rolls", () => {
  assert.deepEqual(C.combat([2,6,4],[4,5]),{attack:[6,4,2],defence:[5,4],lost:1,killed:1});
  assert.equal(C.combat([6],[6,1]).lost,1);
  assert.equal(C.odds(1,1).hit,15/36);
  assert.equal(C.odds(3,2).hit,1-2275/7776);
  assert.throws(() => C.combat([0],[6]));
  assert.throws(() => C.combat([1,1,1,1],[1]));
  const g = battle();
  g.armies[1] = 3;
  assert.throws(() => take(g,0,8));
  const d = C.apply(g,{type:"attack",from:0,to:1,count:3});
  assert.equal(C.actor(d),1);
  assert.throws(() => C.apply(d,{type:"defend",attack:[6],defence:[1]}));
  const r = C.apply(d,{type:"defend",attack:[6,5,4],defence:[6,3]});
  assert.deepEqual(r.armies.slice(0,2),[6,2]);
  assert.equal(C.actor(r),0);
  assert.equal(g.armies[0],7);
});

test("Conquest moves at least the dice rolled, leaves one, and earns a single card", () => {
  let g = take(battle(),0,1);
  assert.deepEqual(g.armies.slice(0,2),[4,3]);
  assert.equal(g.phase,"advance");
  for (const amount of [-1,4]) assert.throws(() => C.apply(g,{type:"advance",amount}));
  g = C.apply(g,{type:"advance",amount:2});
  assert.deepEqual(g.armies.slice(0,2),[2,5]);
  assert.throws(() => take(g,0,4));
  g = take(g,1,2);
  g = C.apply(g,{type:"advance",amount:0});
  assert.equal(g.hands[0].length,0);
  g = C.apply(g,{type:"cease"});
  assert.equal(g.hands[0].length,1);
  assert.throws(() => C.apply(g,{type:"cease"}));
  assert.equal(C.apply(battle(),{type:"cease"}).hands[0].length,0);
});

test("One fortification may cross several friendly borders including sea routes", () => {
  const g = C.apply(battle(),{type:"cease"});
  g.owners.fill(1);
  for (const i of [0,29,37,38,12]) g.owners[i] = 0;
  assert.deepEqual(C.connected(g,0),[29,37,38]);
  assert.deepEqual(C.connected(g,0,38),[0,29,37,38]);
  assert.deepEqual(C.connected(g,0,12),[]);
  const move = {type:"fortify",from:0,to:38,amount:6};
  assert.throws(() => C.apply(g,{...move,to:12}));
  assert.throws(() => C.apply(g,{...move,amount:7}));
  const end = C.apply(g,move);
  assert.equal(end.armies[38],7);
  assert.equal(end.current,1);
  assert.throws(() => C.apply(end,move));
});

test("Sets, wild substitutions, forced trades, matching territory and global escalation", () => {
  for (const set of [[0,3,6],[0,1,2],[0,1,42],[0,3,43],[0,42,43]]) assert.ok(C.validSet(set));
  for (const set of [[0,0,0],[1,4,3],[1,2],[4,5,99]]) assert.ok(!C.validSet(set));
  assert.deepEqual(Array.from({length:9},(_,i) => C.tradeValue(i)),[4,6,8,10,12,15,20,25,30]);
  const g = battle();
  g.phase = "reinforce";
  g.pool = 4;
  give(g,0,[0,3,6,7,8]);
  assert.throws(() => C.apply(g,{type:"place",amount:4,to:0}));
  assert.throws(() => C.apply(g,{type:"trade",set:[0,3,9],to:0}));
  assert.throws(() => C.apply(g,{type:"trade",set:[0,3,6],to:7}));
  const t = C.apply(g,{type:"trade",set:[0,3,6],to:3});
  assert.equal(t.armies[3],3);
  assert.equal(t.pool,8);
  assert.equal(t.trades,1);
  assert.deepEqual(t.hands[0],[7,8]);
  assert.deepEqual(t.discard,[0,3,6]);
});

test("The two extra armies for a matching territory come once a turn", () => {
  const g = battle();
  g.phase = "reinforce";
  g.pool = 4;
  give(g,0,[0,3,6,1,4,7]);
  let t = C.apply(g,{type:"trade",set:[0,3,6],to:3});
  assert.deepEqual(C.matches(t,[1,4,7]),[]);
  t.hands[0].push(t.deck.pop(),t.deck.pop());
  t = C.apply(t,{type:"trade",set:[1,4,7]});
  assert.deepEqual([t.pool,t.trades],[14,2]);
  assert.ok(C.valid(t,g.hands.length));
  t = C.apply(C.apply(t,{type:"place",amount:14,to:0}),{type:"cease"});
  t = C.apply(t,{type:"end"});
  assert.equal(t.matched,undefined);
});

test("Eliminating a rival transfers their hand, forces a large hand to trade and skips them", () => {
  const g = battle();
  g.owners.fill(2);
  g.owners[0]=0;
  g.owners[1]=1;
  give(g,0,[0,1,2]);
  give(g,1,[3,4,5]);
  let r = take(g,0,1);
  assert.deepEqual(r.hands[0],[0,1,2,3,4,5]);
  assert.deepEqual(r.hands[1],[]);
  r = C.apply(r,{type:"advance",amount:0});
  assert.equal(r.phase,"reinforce");
  assert.throws(() => C.apply(r,{type:"cease"}));
  r = C.apply(r,{type:"trade",set:[0,1,2],to:1});
  r = C.apply(r,{type:"place",amount:4,to:0});
  r = C.apply(C.apply(r,{type:"cease"}),{type:"end"});
  assert.equal(r.current,2);
});

test("Domination is immediate. A round limit ends after the last surviving player acts", () => {
  const g = battle();
  g.owners.fill(0);
  g.owners[1] = 1;
  const won = take(g,0,1);
  assert.equal(won.phase,"over");
  assert.equal(C.owned(won).length,42);
  const timed = battle();
  timed.limit = 1;
  timed.current = 1;
  timed.owners = timed.owners.map(p => p===2 ? 0 : p);
  const end = C.apply(C.apply(timed,{type:"cease"}),{type:"end"});
  assert.equal(end.phase,"over");
  assert.equal(C.owned(end,0).length,28);
});

test("All four AI levels play legal games, including JSON round trips and card recycling", () => {
  let seed = 713;
  const random = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2**32);
  for (const count of [2,3,4]) for (let skill=0;skill<4;skill++) {
    let g = C.create(count,40);
    for (let i=0;i<15000 && g.phase!=="over";i++) {
      assert.ok(C.valid(g,count),g.phase);
      if (i%5===0) g = JSON.parse(JSON.stringify(g));
      g = C.apply(g,C.prepare(g,C.ai(g,skill,random),random));
    }
    assert.equal(g.phase,"over");
  }
  const g = battle();
  g.conquered = true;
  g.discard = g.deck.splice(0);
  const r = C.apply(g,C.prepare(g,{type:"cease"},random));
  assert.equal(r.deck.length,43);
  assert.equal(r.discard.length,0);
  assert.ok(C.valid(r,3));
  r.deck[0] = r.deck[1];
  assert.ok(!C.valid(r,3));
});

test("Two-team matches deal a third of the world to a neutral army that defends at full strength and never plays", () => {
  let g = C.create(2);
  const neutral = C.owned(g,2);
  assert.deepEqual([0,1,2].map(i => C.owned(g,i).length),[14,14,14]);
  assert.equal(neutral.reduce((s,j) => s+g.armies[j],0),40);
  assert.ok(C.valid(g,2));
  while (g.phase==="setup") g = C.apply(g,{type:"deploy",places:Array(g.reserve[g.current]).fill(C.owned(g)[0])});
  assert.equal(g.current,0);
  // Attacks on neutral land resolve at once, with the neutral rolling both defence dice.
  const from = C.owned(g,0).find(i => C.enemies(g,i).some(j => g.owners[j]===2));
  const to = C.enemies(g,from).find(j => g.owners[j]===2);
  g.armies[from] = 10; g.armies[to] = 3; g.pool = 0; g.phase = "attack";
  // Attack dice come first: three sixes against two ones.
  const rigged = () => { let n = 0; return () => n++ < 3 ? .99 : 0; };
  const move = C.prepare(g,{type:"attack",from,to,count:3},rigged());
  assert.equal(move.defence.length,2);
  const r = C.apply(g,move);
  assert.equal(r.phase,"attack");
  assert.equal(r.armies[to],1);
  assert.equal(r.owners[to],2);
  // Taking every rival territory wins even while neutral land remains.
  const w = structuredClone(r);
  w.owners = w.owners.map(o => o===1 ? 0 : o);
  const last = C.owned(r,1)[0];
  w.owners[last] = 1; w.armies[last] = 1;
  const attacker = C.territories[last].neighbours[0];
  w.owners[attacker] = 0; w.armies[attacker] = 5;
  const end = C.apply(w,C.prepare(w,{type:"attack",from:attacker,to:last,count:3},rigged()));
  assert.equal(end.phase,"over");
  assert.ok(end.owners.includes(2));
});

test("Teams may choose their lands in turns, or deal out what is left, before deploying", () => {
  const order = [...C.territories.keys()].reverse();
  for (const n of [2,3,4]) {
    let g = C.create(n,0,order,undefined,{draft:true});
    assert.equal(g.phase,"claim");
    assert.equal(C.open(g).length,n === 2 ? 28 : 42);
    assert.ok(C.valid(g,n));
    assert.throws(() => C.apply(g,{type:"deploy",places:[0]}));
    for (let i=0; i<7; i++) {
      const move = C.ai(g,i%4,() => .5), next = C.apply(g,move);
      assert.equal(move.type,"claim");
      assert.equal(next.owners[move.to],g.current);
      assert.throws(() => C.apply(next,move));
      assert.ok(C.valid(next,n));
      g = next;
    }
    assert.throws(() => C.apply(g,{type:"claimAll",order:C.open(g).slice(1)}));
    g = C.apply(g,C.prepare(g,{type:"claimAll"},() => .3));
    assert.deepEqual([g.phase,g.current],["setup",0]);
    assert.ok(C.valid(g,n));
    const counts = g.hands.map((_,p) => C.owned(g,p).length);
    assert.ok(Math.max(...counts)-Math.min(...counts) <= 1);
  }
});

test("Auto-attack rolls until the land falls or the attackers reach their limit", () => {
  let seed = 5;
  const random = () => (seed = (seed*16807)%2147483647)/2147483647;
  let won = 0;
  for (let i=0; i<200; i++) {
    const g = {...battle(),quick:true};
    g.armies[0] = 9;
    g.armies[1] = 4;
    const move = C.prepare(g,{type:"blitz",from:0,to:1,keep:i%2 ? 1 : 4},random), end = C.apply(g,move);
    const {blitz} = end.last;
    assert.equal(blitz.rounds,move.rolls.length);
    if (end.owners[1] === 0) {
      assert.equal(blitz.killed,4);
      assert.equal(end.armies[0]+end.armies[1],9-blitz.lost);
      if (i%2) won++;
    } else {
      assert.ok(end.armies[0] <= (i%2 ? 1 : 4));
      assert.equal(end.phase,"attack");
    }
    assert.throws(() => C.apply(g,{...move,rolls:move.rolls.slice(0,-1)}));
    assert.throws(() => C.apply(g,{...move,rolls:[...move.rolls,move.rolls[0]]}));
  }
  assert.ok(Math.abs(won/100-C.conquest(9,4)) < .12, won + " vs " + C.conquest(9,4));
  assert.equal(C.conquest(1,3),0);
  assert.equal(C.conquest(2,1),15/36);
  // Blitz is blocked when defender chooses dice and has >1 army on a non-neutral territory.
  const manual = battle();
  manual.armies[0] = 9; manual.armies[1] = 3;
  assert.equal(C.canBlitz(manual,1),false);
  assert.throws(() => C.prepare(manual,{type:"blitz",from:0,to:1,keep:1},random));
  manual.armies[1] = 1;
  assert.equal(C.canBlitz(manual,1),true);
  assert.doesNotThrow(() => C.apply(manual,C.prepare(manual,{type:"blitz",from:0,to:1,keep:1},random)));
});

test("conquest(30, 30) is fast and exact, and AI tiers separate monotonically", () => {
  const t0 = performance.now();
  const p = C.conquest(30,30);
  assert.ok(performance.now() - t0 < 50, "conquest(30, 30) should be fast");
  assert.ok(Math.abs(p - 0.633266) < 0.0001, "conquest(30, 30) probability");
  const play = (s0,s1,seed) => {
    let st = seed >>> 0;
    const rng = () => ((st = Math.imul(st,1664525) + 1013904223 >>> 0) / 2**32);
    const shuf = a => { const b = a.slice(); for (let i=b.length-1;i>0;i--) { const j=Math.floor(rng()*(i+1)); [b[i],b[j]]=[b[j],b[i]]; } return b; };
    let g = C.create(2,35,shuf(C.territories.map(t => t.id)),shuf(C.cards.map((_,i) => i)),{quick:true});
    for (let i=0; i<3000 && g.phase !== "over"; i++) {
      const sk = C.actor(g) === 0 ? s0 : s1;
      g = C.apply(g,C.prepare(g,C.ai(g,sk,rng),rng));
    }
    const a = C.owned(g,0).length, b = C.owned(g,1).length;
    return a > b ? 1 : b > a ? -1 : 0;
  };
  for (const [hi,lo,minWins] of [[3,2,7],[2,1,8],[1,0,9],[3,0,10]]) {
    let wins = 0;
    for (let i=0; i<12; i++) {
      const swap = i % 2 === 1;
      const r = play(swap ? lo : hi, swap ? hi : lo, 500 + i * 29);
      if ((swap ? -r : r) > 0) wins++;
    }
    assert.ok(wins >= minWins, `Expected L${hi} to beat L${lo} at least ${minWins}/12, got ${wins}/12`);
  }
});

test("With automatic defence an attack is settled at once", () => {
  const g = {...battle(),quick:true};
  g.armies[1] = 3;
  const move = C.prepare(g,{type:"attack",from:0,to:1,count:3},() => .99);
  const end = C.apply(g,move);
  assert.deepEqual([end.phase,end.last.defence.length,end.armies[0]],["attack",2,5]);
});

test("The Lost Isles are a complete second map with rules of their own", () => {
  const L = C.on("lost"), chart = RiskyIslesLostMap;
  assert.deepEqual([L.territories.length,L.continents.length,L.cards.length,chart.tiles.length],[48,8,50,48]);
  assert.deepEqual(L.continents.flatMap(c => c.ids),L.territories.map(t => t.id));
  for (const t of L.territories) {
    assert.equal(new Set(t.neighbours).size,t.neighbours.length);
    for (const j of t.neighbours) assert.ok(L.territories[j].neighbours.includes(t.id));
    // The garrison stands on its own land, and lands that share a border share points of the coast.
    const {points,ends,faces} = chart.tiles[t.id], [x,y] = t.center.map(n => n*10);
    assert.ok(faces.length && faces.every(i => points[i]) && ends.at(-1) === points.length);
    let inside = false;
    for (let i=0,j=ends[0]-1; i<ends[0]; j=i++) {
      const [a,b] = points[i], [c,d] = points[j];
      if (b > y !== d > y && x < (c-a)*(y-b)/(d-b)+a) inside = !inside;
    }
    assert.ok(inside,t.name);
    const own = new Set(points.map(String));
    for (const j of t.borders) assert.ok(chart.tiles[j].points.filter(p => own.has(String(p))).length >= 2,t.name+" and "+L.territories[j].name);
  }
  const g = L.create(2);
  g.owners.fill(0);
  assert.equal(L.connected(g,0).length,47);
  // Into one whirlpool and out of the other, whichever way you sail.
  assert.ok(L.territories[22].neighbours.includes(39));
  assert.deepEqual(L.route(39,22),L.route(22,39).reverse());
  assert.deepEqual(L.route(22,39).slice(1,3),L.whirlpools);
});

test("Extra sea routes add six crossings to the same 42 lands and leave the classic map alone", () => {
  const W = C.on("world"), R = C.on("routes"), link = ([a,b]) => [a,b].sort((x,y) => x-y).join();
  const named = (map,name) => map.territories.find(t => t.name === name).id;
  const [south,west] = [named(R,"Kalahari"),named(R,"Kimberley")];
  assert.ok(R.territories[south].neighbours.includes(west) && R.territories[west].neighbours.includes(south));
  assert.ok(!W.territories[south].neighbours.includes(west));
  assert.deepEqual([W.territories.length,R.territories.length,W.seaLinks.length,R.seaLinks.length],[42,42,17,23]);
  assert.equal(new Set(R.seaLinks.map(link)).size,23);
  for (const t of R.territories) {
    assert.equal(new Set(t.neighbours).size,t.neighbours.length,t.name);
    assert.ok(W.territories[t.id].neighbours.every(i => t.neighbours.includes(i)));
  }
  assert.equal(C.chart("routes"),C.chart("world"));
  // An attack sails the new route, and the same order is refused on the classic map.
  for (const [map,ok] of [[R,true],[W,false]]) {
    const g = map.create(2,0,undefined,undefined,{quick:true});
    g.reserve.fill(0);
    g.phase = "attack";
    g.owners[south] = 0;
    g.owners[west] = 1;
    g.armies[south] = 9;
    assert.equal(map.enemies(g,south).includes(west),ok);
    assert.ok(C.valid(g,2));
  }
  for (const n of [2,3,4]) {
    let g = R.create(n,6,undefined,undefined,{quick:true});
    for (let k=0; g.phase !== "over"; k++) {
      assert.ok(k < 5000 && C.valid(g,n));
      g = R.apply(g,R.prepare(g,R.ai(g,2),Math.random));
    }
  }
});

test("Each match keeps to its own map, and older saves stay on the world map", () => {
  const world = C.create(3), lost = C.on("lost").create(3);
  assert.deepEqual([world.map,lost.map],["world","lost"]);
  assert.ok(C.valid(world,3) && C.valid(lost,3));
  delete world.map;
  assert.ok(C.valid(world,3));
  assert.ok(!C.valid({...lost,map:"world"},3) && !C.valid({...lost,map:"moon"},3) && !C.valid({...lost,map:"toString"},3));
  assert.deepEqual([2,3,4].map(n => C.on("lost").create(n).reserve[0]),[29,23,21]);
});

test("Computers finish matches on the Lost Isles", () => {
  const L = C.on("lost");
  let seed = 9;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  for (let k=0; k<18; k++) {
    const n = 2+k%3;
    let g = L.create(n,k%2 ? 6 : 0,undefined,undefined,{draft:k%4 > 1,quick:k%5 > 0}), steps = 0;
    while (g.phase !== "over" && steps++ < 9000) {
      g = L.apply(g,L.prepare(g,L.ai(g,1+k%3,random),random));
      assert.ok(g.phase === "over" || C.valid(g,n));
    }
    assert.equal(g.phase,"over");
  }
});

test("Starfall has six connected stations and works with two to four teams", () => {
  const R = C.on("orbit");
  assert.equal(C.chart("orbit").tiles.length,24);
  const whole = R.create(2);
  whole.owners.fill(0);
  assert.equal(R.connected(whole,0).length,23);
  for (const t of R.territories)
    for (const j of t.neighbours) assert.ok(R.territories[j].neighbours.includes(t.id));
  let seed = 31;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  for (const n of [2,3,4]) {
    let g = R.create(n,6,undefined,undefined,{draft:n===3,quick:n!==4});
    for (let i=0;i<3000 && g.phase!=="over";i++) {
      assert.ok(C.valid(g,n));
      g = R.apply(g,R.prepare(g,R.ai(g,2,random),random));
    }
    assert.equal(g.phase,"over");
  }
});

test("Surprises are off until asked for, and never break a match or knock a team out", () => {
  let seed = 9;
  const random = () => (seed = Math.imul(seed,1664525)+1013904223>>>0)/2**32;
  assert.equal(GamesBoardIsles.on("world").create(3).wild,undefined);
  assert.equal(GamesBoardIsles.on("world").surprise(GamesBoardIsles.on("world").create(3),() => 0),null);
  const seen = {};
  for (const map of ["world","routes","lost","orbit"]) for (let k=0;k<12;k++) {
    const C = GamesBoardIsles.on(map), n = 2+k%3, shuffled = list => list.map(x => [random(),x]).sort((a,b) => a[0]-b[0]).map(x => x[1]);
    let g = C.create(n,8,shuffled(C.territories.map(t => t.id)),shuffled(C.cards.map((_,i) => i)),{quick:k%2>0,wild:true}), steps = 0;
    while (g.phase !== "over") {
      assert.ok(++steps < 6000);
      g = C.apply(g,C.prepare(g,C.ai(g,1,random),random));
      if (g.phase === "over") break;
      const event = C.surprise(g,random);
      if (!event) continue;
      const {title,text} = C.tale(g,event), alive = g.hands.map((_,i) => g.owners.includes(i)), next = C.apply(g,event);
      seen[map+event.kind] = true;
      assert.ok(title && !/undefined|NaN/.test(title+text),text);
      assert.ok(C.valid(next,n),JSON.stringify(event));
      assert.deepEqual(next.hands.map((_,i) => next.owners.includes(i)),alive);
      assert.deepEqual([next.current,next.phase,next.pool,next.wild.calm],[g.current,g.phase,g.pool,0]);
      assert.notDeepEqual([next.armies,next.owners],[g.armies,g.owners]);
      // The next one has to wait, and one like it cannot be made up.
      assert.equal(C.surprise(next,() => 0),null);
      g = next;
    }
  }
  // Every kind of surprise turns up on every map.
  for (const kind of ["storm","aid","harvest","desert","revolt","winter","rally","treaty"])
    for (const map of ["world","routes","lost","orbit"]) assert.ok(seen[map+kind],map+" "+kind);
  const quiet = GamesBoardIsles.on("world").create(3);
  assert.throws(() => GamesBoardIsles.on("world").apply({...quiet,phase:"attack"},{type:"event",kind:"harvest",at:0}),RangeError);
});

test("fair start gives later teams a few extra armies on every map, and only when asked", () => {
  for (const id of ["world", "routes", "lost", "orbit"]) {
    const M = C.on(id), lands = M.territories.map(t => t.id), deck = M.cards.map((_, i) => i);
    for (const n of [2, 3, 4]) {
      const plain = M.create(n, 0, lands, deck), fair = M.create(n, 0, lands, deck, { even:true });
      const extra = fair.reserve.map((r, i) => r - plain.reserve[i]);
      assert.equal(extra[0], 0, id + " first team");
      assert.ok(extra[1] > 0 && extra.every(e => e >= 0 && e <= 6), id + " " + extra);
      assert.ok(M.valid(fair, n), id + " can be saved");
      assert.equal(plain.even, undefined);
    }
  }
});

test("Secret missions are dealt fairly, stay private to their team and win the match", () => {
  const seen = new Set();
  for (const map of ["world","routes","lost","orbit"]) {
    const M = GamesBoardIsles.on(map);
    for (const n of [2,3,4]) for (let k = 0; k < 40; k++) {
      let seed = k*997+n;
      const random = () => (seed = (seed*16807)%2147483647)/2147483647;
      const missions = M.dealMissions(n,random), g = M.create(n,0,undefined,undefined,{missions});
      assert.equal(missions.length,n);
      assert.ok(M.valid(g,n),map+" "+JSON.stringify(missions));
      const targets = missions.flatMap(m => m.kind === "defeat" ? [m.team] : []);
      assert.equal(new Set(targets).size,targets.length,"nobody is hunted twice");
      missions.forEach((m,p) => {
        seen.add(m.kind);
        assert.ok(m.kind !== "defeat" || n > 2 && m.team !== p);
        const told = M.mission(g,p);
        assert.ok(told.text && !told.met,"no mission starts finished");
      });
    }
  }
  assert.deepEqual([...seen].sort(),["defeat","hold","lands","strong"]);

  // Matches without missions, and saves from before there were any, carry on as they were.
  const plain = C.create(3);
  assert.equal(plain.missions,undefined);
  assert.equal(C.mission(plain,0),null);
  assert.ok(C.valid(plain,3));
  for (const bad of [[], [{kind:"lands",count:24}], [{kind:"defeat",team:0},{kind:"lands",count:24},{kind:"lands",count:24}], [{kind:"hold",ids:[1,1]},{kind:"lands",count:24},{kind:"lands",count:24}]])
    assert.ok(!C.valid({...plain,missions:bad},3),JSON.stringify(bad));
});

test("Finishing a secret mission ends the match from round two, and a stolen target becomes a land count", () => {
  const start = (round,missions) => {
    const g = C.create(3,0,undefined,undefined,{quick:true,missions});
    Object.assign(g,{phase:"attack",round,reserve:[0,0,0],pool:0});
    return g;
  };
  const lands = C.territories.map(t => t.id), others = [{kind:"lands",count:40},{kind:"lands",count:40}];
  // Team 1 holds 23 lands and is about to take one more.
  const near = round => {
    const g = start(round,[{kind:"lands",count:24},...others]);
    lands.forEach(i => { g.owners[i] = i < 23 ? 0 : 1+i%2; g.armies[i] = 1; });
    const from = lands.find(i => g.owners[i] === 0 && C.enemies(g,i).length), to = C.enemies(g,from)[0];
    g.armies[from] = 9;
    const roll = C.prepare(g,{type:"attack",from,to,count:3},() => .5);
    return C.apply(g,{...roll,attack:[6,6,6],defence:[1]});
  };
  const won = near(2);
  assert.deepEqual([won.phase,won.winner],["over",0]);
  assert.notEqual(near(1).phase,"over","a lucky first round is not a win");

  // Placing armies can finish a mission too, but only once all of them are down: a phone sends the whole lot as one order.
  let laying = start(2,[{kind:"strong",count:3},...others]);
  Object.assign(laying,{phase:"reinforce",pool:3});
  lands.forEach(i => { laying.owners[i] = i%3; laying.armies[i] = 1; });
  const spots = lands.filter(i => laying.owners[i] === 0);
  for (const i of [0,3,6].map(i => spots.indexOf(i))) laying.armies[spots[i]] = i < 2 ? 2 : 1;
  laying = C.apply(laying,{type:"place",to:6,amount:1});
  assert.equal(laying.phase,"reinforce","two armies are still in hand");
  laying = C.apply(laying,{type:"place",to:0,amount:2});
  assert.deepEqual([laying.phase,laying.winner],["over",0]);

  // Team 2 finishes off team 3, which team 1 was sent after.
  const g = start(2,[{kind:"defeat",team:2},...others]);
  g.current = 1;
  lands.forEach(i => { g.owners[i] = i % 2; g.armies[i] = 1; });
  const to = lands.find(i => C.territories[i].neighbours.some(j => g.owners[j] === 1)), from = C.territories[to].neighbours.find(j => g.owners[j] === 1);
  g.owners[to] = 2;
  g.armies[from] = 9;
  const next = C.apply(g,{...C.prepare(g,{type:"attack",from,to,count:3},() => .5),attack:[6,6,6],defence:[1]});
  assert.equal(next.missions[0].kind,"lands");
  assert.notEqual(next.phase,"over");
  assert.equal(next.winner ?? null,null);
});
