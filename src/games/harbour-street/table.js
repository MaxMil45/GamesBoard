// The flat and WebGL tables use the same printed spaces and centre.
// A space is a clean printed slab that reads upright from outside the board, like a real board:
// the colour band along the inner edge, then the name, with the price nearest the outer edge.
// `outer` names the edge facing out. The city itself stands on its own plot beside the track.
function oligopolyFace(ctx, b, width, height, outer = "top") {
  const {sets,salary} = GamesBoardHarbour;
  const corner = b.index % 10 === 0;
  const band = sets[b.set]?.[1];
  const special = { Fortune:"#663a73", Treasury:"#14655f", station:"#274263",
    utility:"#467081", tax:"#963c34", start:"#1d6554", arrest:"#803948",
    rest:"#244d6a", cell:"#654b38" };
  const base = special[b.deck] || special[b.kind];
  const ink = band ? "#102434" : "#fff5db";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const line = (text, x, y, size, max, font = "Arial") => {
    ctx.font = "bold " + Math.round(size) + "px " + font;
    ctx.fillText(text,x,y,max);
  };
  if (corner) {
    ctx.fillStyle = base;
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.scale(width/305,height/305);
    const mid = 152.5;
    ctx.strokeStyle = "#f8cf83";
    ctx.lineWidth = 4;
    ctx.strokeRect(8,8,289,289);
    ctx.fillStyle = "#ffd27a";
    line(["➜","▥","☕︎","↱"][b.index/10],mid,85,100,200,"'Segoe UI Symbol'");
    ctx.fillStyle = ink;
    line(b.name,mid,190,54,280,"Georgia");
    ctx.fillStyle = "#ffd788";
    line(["+£" + salary,"Visiting","No fee","Direct"][b.index/10],mid,257,39,280);
    ctx.restore();
    return;
  }
  // Draw in an upright frame: `along` wide and `deep` tall, with the outer edge at the bottom.
  const across = outer === "top" || outer === "bottom";
  const along = across ? width : height, deep = across ? height : width;
  ctx.save();
  if (outer === "top") { ctx.translate(width,height); ctx.rotate(Math.PI); }
  else if (outer === "right") { ctx.translate(0,height); ctx.rotate(-Math.PI/2); }
  else if (outer === "left") { ctx.translate(width,0); ctx.rotate(Math.PI/2); }
  const mid = along / 2, price = b.price ? "£" + b.price : b.tax ? "−£" + b.tax : "";
  const words = b.name.split(" "), size = Math.min(along / 5.2, deep / 7.5);
  ctx.fillStyle = band ? "#f7ecd4" : base;
  ctx.fillRect(0,0,along,deep);
  ctx.strokeStyle = band ? "#d9c49a" : "#ffffff40";
  ctx.lineWidth = Math.max(3, along * .012);
  ctx.strokeRect(along*.03,deep*.02,along*.94,deep*.96);
  let top = deep * .08;
  if (band) {
    ctx.fillStyle = band;
    ctx.fillRect(0,0,along,deep*.2);
    top = deep * .26;
  } else {
    // Specials keep their colour and show their symbol between the name and the price.
    const icon = { Fortune:"✦", Treasury:"£", station:"⇄", utility:"ϟ", tax:"%" }[b.deck || b.kind];
    ctx.fillStyle = "#ffd886";
    line(icon,mid,deep*.6,Math.min(along*.55,deep*.3),along*.9,"'Segoe UI Symbol'");
  }
  ctx.fillStyle = ink;
  words.forEach((word,k) => line(word.toUpperCase(),mid,top + size*(.7 + k*1.08),size,along*.88,"Georgia"));
  if (price) line(price,mid,deep*.86,size*1.05,along*.88,"Georgia");
  ctx.restore();
}
// `inner` is the distance in pixels (of 1536) from the board's edge to where the centre art may start.
function oligopolyPlan(ctx, inner = 210) {
  const shift = inner - 210, spread = (1536 - 2 * inner) / 1116;
  const wash = ctx.createRadialGradient(768,690,40,768,768,740);
  wash.addColorStop(0,"#227685");
  wash.addColorStop(.68,"#114454");
  wash.addColorStop(1,"#0c293b");
  ctx.fillStyle = wash;
  ctx.fillRect(0,0,1536,1536);
  ctx.save();
  ctx.translate(768,675);
  for (let i=0; i<72; i++) {
    ctx.rotate(Math.PI/36);
    ctx.fillStyle = "#f7d3810a";
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.lineTo(-32,-590);
    ctx.lineTo(0,-590);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = "#e3b972";
  ctx.lineWidth = 3;
  for (const pad of [220,296,305].map(p => p + shift)) {
    ctx.beginPath();
    ctx.roundRect(pad,pad,1536-2*pad,1536-2*pad,60);
    ctx.stroke();
  }
  for (let i=0;i<4;i++) {
    for (let j=0;j<9;j++) {
      const x = 768 + (j-4)*123*spread, y = 258 + shift;
      ctx.fillStyle = "#fcd7889c";
      ctx.beginPath();
      ctx.moveTo(x-10,y-12);
      ctx.lineTo(x+9,y);
      ctx.lineTo(x-10,y+12);
      ctx.lineTo(x-3,y);
      ctx.fill();
    }
    ctx.translate(1536,0);
    ctx.rotate(Math.PI/2);
  }
  ctx.textAlign = "center";
  ctx.font = "bold 138px Georgia";
  ctx.fillStyle = "#08202b";
  ctx.fillText("Oligopoly",768,867);
  ctx.fillStyle = "#ffe3a0";
  ctx.fillText("Oligopoly",768,858);
  for (const y of [714,913]) for (const sign of [-1,1]) {
    ctx.fillStyle = "#e1ba74";
    ctx.fillRect(768+sign*18,y,sign*350,3);
    ctx.fillRect(768+sign*30,y+8,sign*325,2);
  }
  for (const y of [714,916]) {
    ctx.save();
    ctx.translate(768,y);
    ctx.rotate(Math.PI/4);
    ctx.fillRect(-9,-9,18,18);
    ctx.restore();
  }
}

function harbourTable(colors, onPick, onLost, onDice) {
  const H = GamesBoardHarbour;
  const landmarks = new Map();
  // A big board: wide printed spaces on the track, and each space's city on its own plot just
  // inside it. The centre keeps the dice, the card decks and the skyline, scaled to its room.
  const SIZE = 30, DEPTH = 3.6, PLOT = 3.2, CENTRE = (SIZE - 2 * (DEPTH + PLOT)) / 8.6;
  const inward = side => [[0,1],[-1,0],[0,-1],[1,0]][side];
  // Facing out from each side (top, right, bottom, left): a plot's front, and the follow camera's yaw.
  const facing = side => [Math.PI, Math.PI/2, 0, -Math.PI/2][side];
  const points = GamesBoardTable.squareLoop(40,SIZE,DEPTH);
  const board = GamesBoardTable.createBoard({
    colors, onLost, onDice, tile, tokenPoint, follow, close:true,
    decorate:kit => {
      // Parks fill the four inner corners between the plots.
      const c = SIZE / 2 - DEPTH - PLOT / 2;
      for (const [sx, sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const corner = kit.group(kit.scene, sx * c, 0, sz * c), size = PLOT - .12;
        kit.box(corner, "#cfc6b4", size, .1, size, 0, .05, 0, .03);
        kit.decal(corner, plotGround(kit.print, "#7fae5a", 100 + sx + 3 * sz, 260, 260), size - .04, size - .04, 0, .102, 0);
        park(kit, corner, 50 + sx + 3 * sz, size, size);
      }
      const centre = kit.group(kit.scene);
      centre.scale.setScalar(CENTRE);
      return decorate({ ...kit, scene:centre });
    },
    size:SIZE, closeZoom:6, points, diceScale:CENTRE,
    framing:{ yaw:-.036, elevation:1.08, zoom:1, height:30.6, width:33.7, bounds:SIZE/2-.05, margin:.185 },
    surface:({print}) => print(1536,1536,ctx => oligopolyPlan(ctx, Math.round((DEPTH + PLOT) / SIZE * 1536) + 6)),
  });
  // Landmark spaces carry the stage they show: a hub's comes from the hubs its owner holds.
  return board && { ...board, landmarks, update(view) {
    const spaces = view.spaces.map((d, i) => landmarks.has(i) ?
      { ...d, stage:GamesBoardLandmarks.levelOf(H.board, view.spaces, i), hubs:GamesBoardLandmarks.hubs(H.board, view.spaces, i) } : d);
    board.update({ ...view, spaces });
  } };

  // The close camera stands low outside the space's side and looks in across it to its plot.
  function follow({x,z,side}) {
    const [ix,iz] = inward(side), reach = DEPTH * .5 + PLOT * .3;
    return { point:{ x:x + ix * reach, z:z + iz * reach }, yaw:facing(side), elevation:.5 };
  }
  // Pieces stand on the printed space, in the gap between the name and the price.
  function tokenPoint({x,z,w,d,side}, team, positions) {
    const group = positions?.map((pos,i) => pos === positions[team] ? i : -1).filter(i => i >= 0) || [];
    const n = group.indexOf(team);
    const [ix,iz] = inward(side), depth = side % 2 ? w : d;
    const dx = group.length > 1 ? (n%2-.5)*.6 : 0;
    const dz = group.length > 2 ? (Math.floor(n/2)-.5)*.6 : 0;
    return { x:x - ix * .12 * depth + dx, z:z - iz * .12 * depth + dz };
  }
  // A plot's printed ground: paving or sand with a light speckle, edged with a kerb.
  function plotGround(print, color, seedFrom, width, height) {
    return print(width, height, ctx => {
      ctx.fillStyle = color;
      ctx.fillRect(0,0,width,height);
      let seed = seedFrom * 977 + 1;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < 260; k++) {
        ctx.fillStyle = k % 2 ? "#ffffff22" : "#00000018";
        ctx.fillRect(rnd()*width, rnd()*height, 4 + rnd()*7, 3 + rnd()*5);
      }
      ctx.strokeStyle = "#e8dfcc";
      ctx.lineWidth = 10;
      ctx.strokeRect(5,5,width-10,height-10);
    });
  }
  // A little park for plots without a landmark: lawn and a few trees.
  function park(kit, parent, seedFrom, w, d) {
    let seed = seedFrom * 7919 + 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 7; k++) {
      const tx = (rnd() - .5) * (w - .4), tz = (rnd() - .5) * (d - .4), h = .24 + rnd() * .18;
      kit.disc(parent, "#5b3a29", .025, h * .5, tx, .1 + h * .25, tz, .02, 6);
      kit.disc(parent, k % 2 ? "#3f7d3a" : "#4f8f45", .12 + rnd() * .04, h, tx, .1 + h, tz, .04, 8);
    }
  }
  function tile(kit, {x,z,w,d,side}, i) {
    const {group,box,disc,decal,paint,print,pickable,scene} = kit;
    const root = group(scene,x,.04,z), b = H.board[i];
    const edge = box(root,"#a87d47",w,.14,d,0,.07,0,.035);
    const width = Math.round(w*210), height = Math.round(d*210);
    const mat = print(width,height,ctx => oligopolyFace(ctx,b,width,height,["top","right","bottom","left"][side]));
    const [ix, iz] = inward(side), [ax, az] = side % 2 ? [0,1] : [1,0], depth = side % 2 ? w : d;
    const along = side % 2 ? d : w;
    const face = decal(root,mat,w-.022,d-.022,0,.142,0);
    pickable(edge,() => onPick(i));
    pickable(face,() => onPick(i));
    const marker = group(root,-w/2+.135,.16,-d/2+.105);
    disc(marker,"#112436",.132,.054,0,.026,0);
    const enamel = disc(marker,"#ffffff",.108,.058,0,.066,0);
    const bond = box(marker,"#ed3835",.29,.04,.067,0,.11,0,.012);
    bond.rotation.y = .65;
    // The plot beside the space: a raised block holding the city or hub, or a small park.
    let landmark = null, anchor = null;
    const pips = [];
    if (i % 10) {
      const reach = depth / 2 + PLOT / 2, pw = along - .08, pd = PLOT - .12;
      const plot = group(scene, x + ix * reach, 0, z + iz * reach);
      plot.rotation.y = facing(side);
      const ground = GamesBoardLandmarks.ground(i);
      const slab = box(plot, "#cfc6b4", pw, .1, pd, 0, .05, 0, .03);
      const lawn = decal(plot, plotGround(print, ground || "#7fae5a", i, Math.round(pw*120), Math.round(pd*120)), pw - .04, pd - .04, 0, .102, 0);
      pickable(slab,() => onPick(i));
      pickable(lawn,() => onPick(i));
      if (GamesBoardLandmarks.has(i)) {
        anchor = group(plot, 0, .1, 0);
        landmark = GamesBoardLandmarks.build(kit, anchor, i);
        landmark.root.scale.setScalar((Math.min(pw, pd) - .06) / 1.7);
        landmarks.set(i, landmark);
      } else park(kit, plot, i, pw, pd);
    }
    // Pips on the colour band count houses (gold for a hotel), or the hubs a hub's owner holds.
    if (landmark) for (let j = 0; j < 5; j++) {
      const at = j < 4 ? (j - 1.5) * .42 : 0, inset = depth / 2 - depth * .1;
      const pip = disc(root, j < 4 ? "#ffffff" : "#ffcf5a", j < 4 ? .12 : .17, .07,
        ix * inset + ax * at, .17, iz * inset + az * at);
      pip.visible = false;
      pips.push(pip);
    }
    return (state, current) => {
      root.position.y = current ? .115 : .04;
      edge.material = paint(current ? "#ffb000" : "#a87d47");
      marker.visible = state.owner >= 0;
      if (marker.visible) enamel.material = paint(colors[state.owner]);
      bond.visible = state.mortgaged;
      if (!landmark) return;
      landmark.set(state.stage ?? state.level, state.mortgaged);
      const hub = b.kind === "station", count = hub ? state.hubs || 0 : state.level;
      anchor.userData.pips = count;
      pips.forEach((pip, j) => {
        pip.visible = !hub && count === 5 ? j === 4 : j < count;
        if (j < 4 && pip.visible) pip.material = paint(colors[state.owner]);
      });
    };
  }
  function decorate({group,disc,box,scene,decal,print}) {
    // A little civic skyline in painted wood, with stepped roofs and a clock.
    const city = group(scene,0,.05,-1.65);
    box(city,"#e0af5a",5.1,.09,1.59,0,.045,0,.04);
    box(city,"#284f55",5,.09,1.49,0,.125,0,.04);
    const ivory = "#f9de9e", slate = "#17364b";
    for (const [x,z,w,h,color] of [[-1.76,0,.61,.77,"#d56b45"],[-1.12,-.21,.58,1.25,"#77b6aa"],
        [-.65,.32,.53,.68,ivory],[.66,.19,.58,.98,"#d56b45"],[1.15,-.21,.53,1.39,ivory],
        [1.77,.07,.62,.73,"#77b6aa"],[0,0,.74,1.86,ivory]]) {
      const block = group(city,x,.16,z);
      box(block,color,w,h,.65,0,h/2,0,.025);
      box(block,slate,w+.06,.09,.71,0,h,0,.02);
      box(block,color,w*.73,.14,.48,0,h+.09,0,.025);
      for (let j=.17; j<h-.12; j+=.28) {
        if (x === 0 && j>1.1) break;
        for (const dx of [-.21,.21]) box(block,slate,.085,.15,.025,w*dx,j,.33);
      }
      if (!x) {
        disc(block,"#20726c",.45,.57,0,h+.34,0,.05,4).rotation.y = Math.PI/4;
        disc(block,"#ffbb44",.043,.32,0,h+.72,0);
        disc(block,slate,.27,.07,0,1.48,.34).rotation.x = Math.PI/2;
        disc(block,"#fff0b4",.223,.085,0,1.48,.35).rotation.x = Math.PI/2;
        box(block,slate,.025,.17,.02,0,1.55,.4);
        box(block,slate,.14,.025,.02,.06,1.48,.4);
      }
    }
    for (const x of [-2.25,-1.25,1.42,2.21]) {
      disc(city,"#795333",.045,.4,x,.35,.49);
      disc(city,"#3c9257",.22,.62,x,.69,.49,.018,7);
    }

    const cards = {};
    for (const [i,deck] of Object.keys(H.decks).entries()) {
      const sign = i ? 1 : -1, color = i ? "#127060" : "#713961";
      const stack = group(scene,sign*2.03,.03,2.14);
      stack.rotation.y = -sign*.09;
      box(stack,ivory,1.24,.205,1.63,0,.106,0,.04);
      const card = group(stack,0,.245,0);
      box(card,ivory,1.24,.06,1.63,0,0,0,.027);
      decal(card,print(256,340,ctx => {
        ctx.fillStyle = color;
        ctx.fillRect(0,0,256,340);
        ctx.lineWidth = 4;
        ctx.strokeStyle = ctx.fillStyle = "#ffdf91";
        for (const pad of [9,18]) ctx.strokeRect(pad,pad,256-2*pad,340-2*pad);
        ctx.textAlign = "center";
        ctx.font = "112px Georgia";
        ctx.fillText(sign === 1 ? "£" : "✦",128,180);
        ctx.font = "bold 43px Georgia";
        ctx.fillText(H.deckNames[deck],128,260,207);
      }),1.18,1.57,0,.032,0);
      const front = print(256,340,() => {});
      const face = decal(card,front,1.18,1.57,0,-.032,0);
      face.rotation.x = Math.PI/2;
      face.rotation.z = Math.PI;
      cards[deck] = { card, front };
    }
    return { flip({deck,id}) {
      const {card,front} = cards[deck];
      const ctx = front.map.image.getContext("2d");
      ctx.fillStyle = "#fff0c5";
      ctx.fillRect(0,0,256,340);
      ctx.fillStyle = slate;
      ctx.textAlign = "center";
      ctx.font = "bold 36px Georgia";
      ctx.fillText(H.deckNames[deck],128,54);
      ctx.font = "bold 24px Arial";
      const words = H.decks[deck][id].text.split(" ");
      let line = "", y = 110;
      for (const word of words) {
        if (ctx.measureText(line + word).width > 225) {
          ctx.fillText(line.trim(),128,y);
          line = "";
          y += 31;
        }
        line += word + " ";
      }
      ctx.fillText(line.trim(),128,y);
      front.map.needsUpdate = true;
      return t => {
        const lift = Math.min(1, t*4, (1-t)*4);
        card.rotation.y = lift*Math.PI;
        card.position.y = .245 + lift*1.3;
        card.scale.setScalar(1+lift*.85);
      };
    }};
  }
}
