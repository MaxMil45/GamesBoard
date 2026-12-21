// The flat and WebGL tables use the same printed city tiles and skyline.
// A space is split across its depth: name and price on the outer part, the colour band, then an
// inner part that holds the city's scene or the space's symbol. `outer` names the edge facing out.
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
  const across = outer === "top" || outer === "bottom";
  const depth = across ? height : width;
  // A strip measured inward from the outer edge, as [x, y, w, h].
  const strip = (from, to) => {
    const a = outer === "top" || outer === "left" ? from : depth - to;
    return across ? [0,a,width,to-from] : [a,0,to-from,height];
  };
  const textEnd = depth * .42, bandEnd = depth * .5;
  const ground = GamesBoardLandmarks.ground(b.index);
  ctx.fillStyle = band ? ground || "#f6e7c8" : base;
  ctx.fillRect(0,0,width,height);
  // A hub keeps its own colour for the name and stands its scene on its ground.
  if (ground && !band) {
    ctx.fillStyle = ground;
    ctx.fillRect(...strip(bandEnd,depth));
  }
  if (band && !ground) {
    ctx.globalAlpha = .2;
    ctx.fillStyle = band;
    ctx.fillRect(...strip(bandEnd,depth));
    ctx.globalAlpha = 1;
  }
  if (ground) {
    // A light speckle so the ground reads as paving or sand rather than flat paint.
    let seed = b.index * 977;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const [gx,gy,gw,gh] = strip(bandEnd,depth);
    for (let k = 0; k < 160; k++) {
      ctx.fillStyle = k % 2 ? "#ffffff22" : "#00000018";
      ctx.fillRect(gx + rnd()*gw, gy + rnd()*gh, 4 + rnd()*6, 3 + rnd()*4);
    }
  }
  if (band) {
    ctx.fillStyle = "#ffefcd";
    ctx.fillRect(...strip(0,textEnd));
    ctx.fillStyle = band;
    ctx.fillRect(...strip(textEnd,bandEnd));
  } else {
    // Specials keep their colour and show their symbol large in the inner part.
    const icon = { Fortune:"✦", Treasury:"£", station:"⇄", utility:"ϟ", tax:"%" }[b.deck || b.kind];
    const [ix,iy,iw,ih] = strip(bandEnd,depth);
    ctx.fillStyle = "#ffd886";
    if (!ground) line(icon,ix+iw/2,iy+ih/2,Math.min(iw,ih)*.62,iw,"'Segoe UI Symbol'");
    ctx.fillStyle = "#ffffff30";
    ctx.fillRect(...strip(textEnd,textEnd+depth*.012));
  }
  const [bx,by,bw,bh] = strip(0,textEnd), cx = bx + bw/2, cy = by + bh/2;
  const price = b.price ? "£" + b.price : b.tax ? "−£" + b.tax : "";
  const words = bw < 300 ? b.name.split(" ") : [b.name];
  const size = Math.min(bh / (words.length + 1.7), bw / 4.6, 70), priceSize = size * .88;
  const total = words.length * size * 1.05 + (price ? priceSize * 1.25 : 0);
  ctx.fillStyle = ink;
  words.forEach((word,k) => line(word,cx,cy - total/2 + size*.55 + k*size*1.05,size,bw-14));
  if (price) line(price,cx,cy + total/2 - priceSize*.6,priceSize,bw-14);
}
function oligopolyPlan(ctx) {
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
  for (const pad of [220,296,305]) {
    ctx.beginPath();
    ctx.roundRect(pad,pad,1536-2*pad,1536-2*pad,60);
    ctx.stroke();
  }
  for (let i=0;i<4;i++) {
    for (let j=0;j<9;j++) {
      const x = 768 + (j-4)*123;
      ctx.fillStyle = "#fcd7889c";
      ctx.beginPath();
      ctx.moveTo(x-10,246);
      ctx.lineTo(x+9,258);
      ctx.lineTo(x-10,270);
      ctx.lineTo(x-3,258);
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
  // A larger board with deep spaces: each city space has room for its own little scene.
  const SIZE = 13, DEPTH = 2.2;
  const inward = side => [[0,1],[-1,0],[0,-1],[1,0]][side];
  const board = GamesBoardTable.createBoard({
    colors, onLost, onDice, tile, tokenPoint, decorate, close:true,
    size:SIZE, closeZoom:4, points:GamesBoardTable.squareLoop(40,SIZE,DEPTH),
    framing:{ yaw:-.036, elevation:1.08, zoom:1, height:13.36, width:14.7, bounds:SIZE/2-.05, margin:.185 },
    surface:({print}) => print(1536,1536,oligopolyPlan),
  });
  // Landmark spaces carry the stage they show: a hub's comes from the hubs its owner holds.
  return board && { ...board, landmarks, update(view) {
    const spaces = view.spaces.map((d, i) => landmarks.has(i) ?
      { ...d, stage:GamesBoardLandmarks.levelOf(H.board, view.spaces, i), hubs:GamesBoardLandmarks.hubs(H.board, view.spaces, i) } : d);
    board.update({ ...view, spaces });
  } };

  // Pieces stand on the colour band, between the name and the city's scene.
  function tokenPoint({x,z,w,d,side}, team, positions) {
    const group = positions?.map((pos,i) => pos === positions[team] ? i : -1).filter(i => i >= 0) || [];
    const n = group.indexOf(team);
    const [ix,iz] = inward(side), depth = side % 2 ? w : d;
    const dx = group.length > 1 ? (n%2-.5)*.42 : 0;
    const dz = group.length > 2 ? (Math.floor(n/2)-.5)*.42 : 0;
    return { x:x + ix * -.04 * depth + dx, z:z + iz * -.04 * depth + dz };
  }
  function tile(kit, {x,z,w,d,side}, i) {
    const {group,box,disc,decal,paint,print,pickable,scene} = kit;
    const root = group(scene,x,.04,z), b = H.board[i];
    const edge = box(root,"#a87d47",w,.14,d,0,.07,0,.035);
    const width = Math.round(w*210), height = Math.round(d*210);
    const mat = print(width,height,ctx => oligopolyFace(ctx,b,width,height,["top","right","bottom","left"][side]));
    const [ix, iz] = inward(side), [ax, az] = side % 2 ? [0,1] : [1,0], depth = side % 2 ? w : d;
    const face = decal(root,mat,w-.022,d-.022,0,.142,0);
    pickable(edge,() => onPick(i));
    pickable(face,() => onPick(i));
    const marker = group(root,-w/2+.135,.16,-d/2+.105);
    disc(marker,"#112436",.132,.054,0,.026,0);
    const enamel = disc(marker,"#ffffff",.108,.058,0,.066,0);
    const bond = box(marker,"#ed3835",.29,.04,.067,0,.11,0,.012);
    bond.rotation.y = .65;
    const houses = [];
    // Landmark cities stand their landmark and scene on the inner part of the space, and count
    // houses with pips along the scene's inner edge instead of house models.
    let landmark = null, anchor = null;
    const pips = [];
    if (GamesBoardLandmarks.has(i)) {
      anchor = group(root, ix * .25 * depth, .1, iz * .25 * depth);
      landmark = GamesBoardLandmarks.build(kit, anchor, i);
      landmark.root.scale.setScalar(Math.min(w, d, depth / 2) / 1.7);
      landmarks.set(i, landmark);
      for (let j = 0; j < 5; j++) {
        const along = j < 4 ? (j - 1.5) * .17 : 0;
        const pip = disc(root, j < 4 ? "#ffffff" : "#ffcf5a", j < 4 ? .055 : .08, .05,
          ix * .44 * depth + ax * along, .17, iz * .44 * depth + az * along);
        pip.visible = false;
        pips.push(pip);
      }
    }
    function model(hotel) {
      const part = group(root,ix * .25 * depth,.146,iz * .25 * depth);
      const h = hotel ? .34 : .16, width = hotel ? .39 : .145;
      box(part,hotel ? "#f5ba49" : "#83c4c3",width,h,.18,0,h/2,0);
      for (const sign of [-1,1]) {
        box(part,hotel ? "#972838" : "#164c56",width*.65,.04,.215,sign*width*.25,h+.028,0).rotation.z = -sign*.51;
        box(part,"#173341",.034,h*.4,.015,sign*width*.2,h*.52,.091);
      }
      return part;
    }
    return (state, current) => {
      root.position.y = current ? .115 : .04;
      edge.material = paint(current ? "#ffb000" : "#a87d47");
      marker.visible = state.owner >= 0;
      if (marker.visible) enamel.material = paint(colors[state.owner]);
      bond.visible = state.mortgaged;
      if (landmark) {
        landmark.set(state.stage ?? state.level, state.mortgaged);
        // Hub pips count the hubs the owner holds; city pips count houses, with a gold one for a hotel.
        const hub = b.kind === "station", count = hub ? state.hubs || 0 : state.level;
        anchor.userData.pips = count;
        pips.forEach((pip, j) => {
          pip.visible = !hub && count === 5 ? j === 4 : j < count;
          if (j < 4 && pip.visible) pip.material = paint(colors[state.owner]);
        });
        return;
      }
      if (state.level) {
        marker.position.set(-w/2+.13,.16,d/2-.11);
        if (state.level === 5) houses[4] ||= model(true);
        else for (let j=0;j<state.level;j++) {
          houses[j] ||= model(false);
          const along = (j-(state.level-1)/2)*.19;
          houses[j].position.set(ix * .25 * depth + ax * along, .146, iz * .25 * depth + az * along);
        }
      } else marker.position.set(-w/2+.135,.16,-d/2+.105);
      houses.forEach((mesh,j) => mesh.visible = state.level === 5 ? j === 4 : j < state.level);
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
