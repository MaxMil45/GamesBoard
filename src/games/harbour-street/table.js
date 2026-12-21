// The flat and WebGL tables use the same printed city tiles and skyline.
function oligopolyFace(ctx, b, width, height) {
  const {sets,salary} = GamesBoardHarbour;
  const corner = b.index % 10 === 0, side = width > height;
  const band = sets[b.set]?.[1];
  const special = { Fortune:"#663a73", Treasury:"#14655f", station:"#274263",
    utility:"#467081", tax:"#963c34", start:"#1d6554", arrest:"#803948",
    rest:"#244d6a", cell:"#654b38" };
  const base = special[b.deck] || special[b.kind];
  const ink = band ? "#102434" : "#fff5db";
  ctx.fillStyle = band ? "#ffefcd" : base;
  ctx.fillRect(0,0,width,height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  const line = (text, x, y, size, max = width - 12, font = "Arial") => {
    ctx.font = "bold " + size + "px " + font;
    ctx.fillText(text,x,y,max);
  };
  const mid = width / 2;
  if (corner) {
    ctx.strokeStyle = "#f8cf83";
    ctx.lineWidth = 4;
    ctx.strokeRect(8,8,width-16,height-16);
    ctx.fillStyle = "#ffd27a";
    line(["➜","▥","☕︎","↱"][b.index/10],mid,85,100,200,"'Segoe UI Symbol'");
    ctx.fillStyle = ink;
    line(b.name,mid,190,54,width-25,"Georgia");
    ctx.fillStyle = "#ffd788";
    line(["+£" + salary,"Visiting","No fee","Direct"][b.index/10],mid,257,39);
    return;
  }
  if (band) {
    ctx.fillStyle = band;
    ctx.fillRect(0,0,width,side ? 34 : 58);
    ctx.fillStyle = ink;
  }
  const price = b.price ? "£" + b.price : b.tax ? "−£" + b.tax : "";
  const icon = { Fortune:"✦", Treasury:"£", station:"⇄", utility:"ϟ", tax:"%" };
  if (side) {
    if (!band) {
      ctx.fillStyle = "#ffd886";
      line(icon[b.deck] || icon[b.kind],52,91,65,75,"'Segoe UI Symbol'");
      ctx.fillStyle = ink;
    }
    line(b.name,band ? mid : 192,band ? 78 : price ? 62 : 90,48,band ? width-14 : 220);
    line(price,band ? mid : 192,135,42);
  } else {
    if (!band) {
      ctx.fillStyle = "#ffdc8d";
      line(icon[b.deck] || icon[b.kind],mid,64,72,126,"'Segoe UI Symbol'");
      ctx.fillStyle = ink;
    }
    const words = b.name.split(" ");
    const spacing = Math.min(49,120/words.length);
    words.forEach((word,i) => line(word,mid,(band ? 140 : 165)+(i-(words.length-1)/2)*spacing,spacing,width-10));
    line(price,mid,255,44);
  }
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
  const board = GamesBoardTable.createBoard({
    colors, onLost, onDice, tile, tokenPoint, decorate, close:true,
    points:GamesBoardTable.squareLoop(40),
    framing:{ yaw:-.036, elevation:1.08, zoom:1, height:11.1, width:12.2, bounds:5.5, margin:.185 },
    surface:({print}) => print(1536,1536,oligopolyPlan),
  });
  return board && { ...board, landmarks };

  function tokenPoint({col,row}, team, positions) {
    const group = positions?.map((pos,i) => pos === positions[team] ? i : -1).filter(i => i >= 0) || [];
    const n = group.indexOf(team);
    const dx = group.length > 1 ? (n%2-.5)*.38 : 0;
    const dz = group.length > 2 ? (Math.floor(n/2)-.5)*.38 : 0;
    return { x:(col-5)*.72 + dx, z:(row-5)*.72 + dz };
  }
  function tile(kit, {x,z,w,d,side}, i) {
    const {group,box,disc,decal,paint,print,pickable,scene} = kit;
    const root = group(scene,x,.04,z), b = H.board[i];
    const edge = box(root,"#a87d47",w,.14,d,0,.07,0,.035);
    const width = Math.round(w*210), height = Math.round(d*210);
    const mat = print(width,height,ctx => oligopolyFace(ctx,b,width,height));
    const face = decal(root,mat,w-.022,d-.022,0,.142,0);
    pickable(edge,() => onPick(i));
    pickable(face,() => onPick(i));
    const marker = group(root,-w/2+.135,.16,-d/2+.105);
    disc(marker,"#112436",.132,.054,0,.026,0);
    const enamel = disc(marker,"#ffffff",.108,.058,0,.066,0);
    const bond = box(marker,"#ed3835",.29,.04,.067,0,.11,0,.012);
    bond.rotation.y = .65;
    const houses = [];
    // Landmark cities stand their landmark just inside the tile's inner edge, facing outward,
    // and count houses with small pips on the tile instead of house models.
    let landmark = null, anchor = null;
    const pips = [];
    if (GamesBoardLandmarks.has(i)) {
      const [ix, iz] = [[0,1],[-1,0],[0,-1],[1,0]][side], reach = (side % 2 ? w : d) / 2;
      anchor = group(root, ix * (reach + .44), .1, iz * (reach + .44));
      anchor.rotation.y = Math.atan2(-ix, -iz);
      landmark = GamesBoardLandmarks.build(kit, anchor, i);
      landmark.root.scale.setScalar(.62);
      landmarks.set(i, landmark);
      const [ax, az] = side % 2 ? [0,1] : [1,0], edge = reach - .11;
      for (let j = 0; j < 5; j++) {
        const along = j < 4 ? (j - 1.5) * .15 : 0;
        const pip = disc(root, j < 4 ? "#ffffff" : "#ffcf5a", j < 4 ? .05 : .075, .05,
          ix * edge + ax * along, .17, iz * edge + az * along);
        pip.visible = false;
        pips.push(pip);
      }
    }
    function model(hotel) {
      const part = group(root,0,.146,-d/2+.12);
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
        landmark.set(state.level, state.mortgaged);
        anchor.userData.pips = state.level;
        pips.forEach((pip, j) => {
          pip.visible = state.level === 5 ? j === 4 : j < state.level;
          if (j < 4 && pip.visible) pip.material = paint(colors[state.owner]);
        });
        return;
      }
      if (state.level) {
        marker.position.set(-w/2+.13,.16,d/2-.11);
        if (state.level === 5) houses[4] ||= model(true);
        else for (let j=0;j<state.level;j++) {
          houses[j] ||= model(false);
          houses[j].position.x = (j-(state.level-1)/2)*.19;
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
