import test from "node:test";
import assert from "node:assert/strict";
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

test("Crown routes, regional control, supply and landing costs agree", () => {
  const m = C.launch(2);
  assert.deepEqual(C.lanes(m,4),[3,9]);
  assert.equal(C.points(m,0),2);
  assert.throws(() => C.command(m,0,3,false,5));
  C.command(m,0,1,false,6);
  C.command(m,0,2,false,6);
  assert.equal(C.points(m,0),7);
  assert.equal(m.supply[0],4);
  C.command(m,0,10,false,6);
  assert.equal(m.supply[0],3);
  C.command(m,0,10,false,6);
  assert.equal(m.armies[10],3);
  assert.throws(() => C.command(m,0,10,false,6));
});

test("Crown previews match each roll, with and without escort", () => {
  const m = C.launch(2);
  m.owners[1] = 1;
  m.armies[1] = 3;
  for (const escort of [false,true]) {
    let wins = 0;
    for(let die = 1; die <= 6; die++) {
      const copy = structuredClone(m);
      if(C.command(copy,0,1,escort,die).won) wins++;
      else assert.equal(copy.armies[1],2);
    }
    assert.equal(C.preview(m,0,1,escort).chance,Math.round(100*wins/6));
  }
});

test("All Crown AI levels can finish full games without losing legal moves", () => {
  let seed = 713;
  const random = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2**32);
  for(let count=2; count<=4; count++) {
    for(let skill=0; skill<4; skill++) {
      const m = C.launch(count);
      for(let step=0;step<count*15;step++) {
        const player = step % count;
        const plan = C.planTurn(m,player,skill,random);
        assert.ok(plan);
        C.command(m,player,plan.i,plan.boost,1+Math.floor(random()*6));
        assert.ok(m.supply.every(x=>x>=0 && x<=4));
        if(m.owners.every(x=>x===player)) break;
      }
    }
  }
});
