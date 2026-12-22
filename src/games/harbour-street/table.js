// The flat and WebGL tables use the same printed spaces and centre.
// A space is a clean printed slab that reads upright from outside the board, like a real board:
// the colour band along the inner edge, then the name, with the price nearest the outer edge.
// `outer` names the edge facing out. The city itself stands on its own plot beside the track.
function oligopolyFace(ctx, b, width, height, outer = "top", scene = false) {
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
  // Draw in an upright frame: `along` wide and `deep` tall, with the outer edge at the bottom.
  const across = outer === "top" || outer === "bottom";
  const along = across ? width : height, deep = across ? height : width;
  ctx.save();
  if (outer === "top") { ctx.translate(width,height); ctx.rotate(Math.PI); }
  else if (outer === "right") { ctx.translate(0,height); ctx.rotate(-Math.PI/2); }
  else if (outer === "left") { ctx.translate(width,0); ctx.rotate(Math.PI/2); }
  const mid = along / 2, price = b.price ? "£" + b.price : b.tax ? "−£" + b.tax : "";
  if (corner) {
    // Corners read upright from their own side. On the 3D board the scene stands above the name.
    const u = along / 305;
    ctx.fillStyle = base;
    ctx.fillRect(0,0,along,deep);
    ctx.strokeStyle = "#f8cf83";
    ctx.lineWidth = 4 * u;
    ctx.strokeRect(8*u,8*u,along-16*u,deep-16*u);
    ctx.fillStyle = "#ffd27a";
    if (!scene) line(["➜","▥","☕︎","↱"][b.index/10],mid,85*u,100*u,200*u,"'Segoe UI Symbol'");
    ctx.fillStyle = ink;
    line(b.name,mid,(scene ? 224 : 190)*u,(scene ? 50 : 54)*u,280*u,"Georgia");
    ctx.fillStyle = "#ffd788";
    line(["Collect £" + salary,"Just visiting","Nothing to pay","No detours"][b.index/10],mid,(scene ? 268 : 257)*u,(scene ? 27 : 32)*u,280*u);
    ctx.restore();
    return;
  }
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
    line(icon,mid,deep*.57,Math.min(along*.55,deep*.3),along*.9,"'Segoe UI Symbol'");
  }
  ctx.fillStyle = ink;
  words.forEach((word,k) => line(word.toUpperCase(),mid,top + size*(.7 + k*1.08),size,along*.88,"Georgia"));
  if (price) line(price,mid,deep*.79,size*1.05,along*.88,"Georgia");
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

function harbourTable(colors, onPick, onLost, onDice, { onEvent, pace } = {}) {
  const H = GamesBoardHarbour;
  const landmarks = new Map();
  // A big board: wide printed spaces on the track, and each space's city on its own plot just
  // inside it. Corners are squares as deep as a space and its plot together, like a real board's,
  // so no two plots ever share ground. The centre keeps the dice, the card decks and the skyline.
  const SIZE = 33, DEPTH = 3.5, PLOT = 2.6, CORNER = DEPTH + PLOT, CENTRE = (SIZE - 2 * CORNER) / 8.6;
  const inward = side => [[0,1],[-1,0],[0,-1],[1,0]][side];
  // Facing out from each side (top, right, bottom, left): a plot's front, and the follow camera's yaw.
  const facing = side => [Math.PI, Math.PI/2, 0, -Math.PI/2][side];
  const points = GamesBoardTable.squareLoop(40,SIZE,CORNER).map((point,i) => {
    if (i % 10 === 0) return point;
    const [ix,iz] = inward(point.side), across = point.side % 2;
    return { ...point, x:point.x - ix * PLOT / 2, z:point.z - iz * PLOT / 2,
      [across ? "w" : "d"]:DEPTH - .025 };
  });
  const board = GamesBoardTable.createBoard({
    colors, onLost, onDice, onEvent, pace, tile, token, tokenPoint, follow, close:true,
    heading:({side}) => [0,-Math.PI/2,Math.PI,Math.PI/2][side], diceView:3, hopHeight:.85,
    decorate:kit => {
      const centre = kit.group(kit.scene);
      centre.scale.setScalar(CENTRE);
      return decorate({ ...kit, scene:centre });
    },
    size:SIZE, closeZoom:3.5, points, diceScale:CENTRE,
    framing:{ yaw:0, elevation:1.02, zoom:1, maxZoom:9, height:32, width:37, bounds:SIZE/2-.05, margin:.185 },
    surface:({print}) => {
      const sharp = document.body.classList.contains("low-power") ? 1 : 2;
      return print(1536 * sharp,1536 * sharp,ctx => {
        ctx.scale(sharp,sharp);
        oligopolyPlan(ctx, Math.round(CORNER / SIZE * 1536) + 6);
      });
    },
  });
  // Landmark spaces carry the stage they show: a hub's comes from the hubs its owner holds.
  return board && { ...board, landmarks, update(view) {
    const spaces = view.spaces.map((d, i) => landmarks.has(i) ?
      { ...d, stage:GamesBoardLandmarks.levelOf(H.board, view.spaces, i), hubs:GamesBoardLandmarks.hubs(H.board, view.spaces, i) } : d);
    board.update({ ...view, spaces });
  } };

  // The close camera stands low outside the space's side and looks in across it to its plot.
  function follow({x,z,w,d,side}) {
    if (w === d) return { point:{ x, z }, yaw:facing(side) + .2, elevation:.62 };
    const [ix,iz] = inward(side), reach = DEPTH * .5 + PLOT * .3;
    return { point:{ x:x + ix * reach, z:z + iz * reach }, yaw:facing(side) + .16, elevation:.56 };
  }
  // Pieces stand on the printed space, in the gap between the name and the price.
  function tokenPoint({x,z,w,d,side}, team, positions) {
    const group = positions?.map((pos,i) => pos === positions[team] ? i : -1).filter(i => i >= 0) || [];
    const n = Math.max(0, group.indexOf(team)), count = group.length;
    const [ix,iz] = inward(side), [ax,az] = side % 2 ? [0,1] : [1,0];
    const depth = side % 2 ? w : d, corner = w === d;
    const row = count > 2 ? (Math.floor(n/2) - .5) * .9 : 0, along = count > 1 ? (n % 2 - .5) * (corner ? 1.2 : 1) : 0;
    // On a corner they stop on the road in front of the scene, clear of its name.
    const back = (corner ? .1 : .12) * depth + row;
    return { x:x - ix * back + ax * along, z:z - iz * back + az * along };
  }
  // Four travel pieces in enamel and brass: a biplane, a sailboat, a steam engine and a balloon. Each faces +x.
  function token(kit, piece, color, i) {
    const {box,disc} = kit, brass = "#e9bd62", ink = "#12283a", cream = "#fff1d2";
    const body = kit.group(piece);
    body.scale.setScalar(1.55);
    const ring = disc(piece, "#ffc23d", .53, .05, 0, .03, 0);
    disc(body, ink, .34, .05, 0, .045, 0);
    disc(body, color, .3, .04, 0, .085, 0);
    const lie = (obj, x, y = 0, z = 0) => { obj.rotation.set(x, y, z); return obj; };
    const across = Math.PI / 2;
    if (i === 0) {
      disc(body, brass, .022, .22, 0, .2, 0);
      lie(disc(body, color, .1, .56, -.02, .38, 0, .045, 16), 0, 0, across);
      lie(disc(body, brass, .1, .05, .28, .38, 0, .1, 16), 0, 0, across);
      box(body, cream, .2, .025, .74, .06, .31, 0, .01);
      box(body, color, .2, .025, .78, .06, .52, 0, .01);
      for (const z of [-.28,.28]) for (const x of [0,.12]) box(body, brass, .014, .2, .014, x, .415, z);
      box(body, cream, .1, .02, .28, -.26, .4, 0); box(body, cream, .11, .15, .02, -.27, .47, 0);
      lie(box(body, ink, .015, .36, .045, .32, .38, 0), .5);
    } else if (i === 1) {
      box(body, color, .46, .12, .2, -.02, .18, 0, .05);
      lie(box(body, color, .19, .11, .14, .22, .19, 0, .04), 0, Math.PI / 4);
      box(body, cream, .42, .025, .16, -.02, .25, 0);
      disc(body, brass, .014, .62, .02, .56, 0);
      // Two sails: thin three-sided prisms, stood upright and stretched tall.
      for (const [paint, x, y, wide, tall] of [[cream,-.12,.52,.13,.3],[color,.13,.47,.1,.25]]) {
        const sail = lie(disc(body, paint, 1, 1, x, y, 0, 1, 3), -across, x < 0 ? .12 : -.12);
        sail.scale.set(wide, .022, tall);
      }
      box(body, color, .13, .06, .012, -.04, .88, 0);
    } else if (i === 2) {
      box(body, ink, .56, .06, .22, 0, .19, 0, .02);
      lie(disc(body, color, .115, .36, .09, .32, 0, .115, 18), 0, 0, across);
      lie(disc(body, brass, .12, .03, .28, .32, 0, .12, 18), 0, 0, across);
      box(body, color, .19, .3, .25, -.17, .36, 0, .02); box(body, ink, .25, .035, .31, -.17, .53, 0, .012);
      for (const z of [-.13,.13]) box(body, cream, .1, .1, .01, -.17, .42, z);
      disc(body, ink, .04, .16, .19, .49, 0, .055); disc(body, brass, .045, .06, .04, .455, 0, .02);
      for (const x of [-.19,0,.19]) for (const z of [-.12,.12]) lie(disc(body, brass, .075, .03, x, .165, z, .075, 14), across);
      lie(box(body, brass, .13, .05, .22, .31, .15, 0), 0, 0, -.5);
    } else {
      box(body, "#a9703f", .17, .13, .17, 0, .17, 0, .02); box(body, brass, .19, .025, .19, 0, .24, 0);
      for (const x of [-.075,.075]) for (const z of [-.075,.075]) box(body, ink, .009, .17, .009, x, .32, z);
      disc(body, color, .1, .13, 0, .46, 0, .23, 20); disc(body, cream, .23, .1, 0, .575, 0, .27, 20);
      disc(body, color, .27, .1, 0, .675, 0, .25, 20); disc(body, cream, .25, .09, 0, .77, 0, .17, 20);
      disc(body, color, .17, .06, 0, .845, 0, .05, 20); disc(body, brass, .03, .03, 0, .89, 0);
    }
    return ring;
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
  function tile(kit, {x,z,w,d,side}, i) {
    const {group,box,disc,decal,paint,print,pickable,scene} = kit;
    const root = group(scene,x,.04,z), b = H.board[i], corner = i % 10 === 0;
    const edge = box(root,"#a87d47",w,.14,d,0,.07,0,.035);
    const dots = corner ? 130 : 210, width = Math.round(w*dots), height = Math.round(d*dots);
    const mat = print(width,height,ctx => oligopolyFace(ctx,b,width,height,["top","right","bottom","left"][side],true));
    const depth = side % 2 ? w : d, along = side % 2 ? d : w;
    const face = decal(root,mat,w-.022,d-.022,0,.142,0);
    pickable(edge,() => onPick(i));
    pickable(face,() => onPick(i));
    // Fittings are placed as seen from outside: x along the edge, z towards the viewer.
    const front = group(root);
    front.rotation.y = facing(side);
    if (corner) {
      // The scene fills the inner part of the corner, behind the road the pieces stop on.
      const room = depth * .56, scenery = group(front, 0, .145, -depth * .2);
      const ground = plotGround(print, GamesBoardLandmarks.ground(i), i + 60, 600, Math.round(600 * room / (along * .93)));
      const lawn = decal(scenery, ground, along * .93, room, 0, .004, 0);
      pickable(lawn,() => onPick(i));
      const land = group(scenery, 0, .006, 0);
      GamesBoardLandmarks.build(kit, land, i).root.scale.setScalar(Math.min(along * .9 / 3, room / 1.72));
      return (state, current) => {
        root.position.y = current ? .115 : .04;
        edge.material = paint(current ? "#ffb000" : "#a87d47");
      };
    }
    // The owner's colour runs along the outer edge, clear from across a room. A red sash marks a mortgage.
    const plate = box(front,"#ffffff",along*.94,.09,.3,0,.17,depth/2-.17,.03);
    const bond = group(front);
    box(bond,"#d63a34",along*.8,.05,.34,0,.19,.02,.02).rotation.y = .5;
    decal(bond,print(420,80,ctx => {
      ctx.fillStyle = "#d63a34"; ctx.fillRect(0,0,420,80);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "bold 50px Arial"; ctx.fillText("MORTGAGED",210,43,390);
    }),along*.76,.3,0,.22,.02).rotation.z = .5;
    // The plot beside the space: a raised block holding the city, hub or civic scene.
    const plot = group(front, 0, -.04, -depth / 2 - PLOT / 2), pw = along - .06, pd = PLOT - .1;
    const slab = box(plot, "#cfc6b4", pw, .1, pd, 0, .05, 0, .03);
    const lawn = decal(plot, plotGround(print, GamesBoardLandmarks.ground(i) || "#7fae5a", i, Math.round(pw*120), Math.round(pd*120)), pw - .04, pd - .04, 0, .102, 0);
    pickable(slab,() => onPick(i));
    pickable(lawn,() => onPick(i));
    const anchor = group(plot, 0, .1, 0), landmark = GamesBoardLandmarks.build(kit, anchor, i);
    landmark.root.scale.setScalar((Math.min(pw, pd) - .06) / 1.7);
    landmark.set(0);
    const city = GamesBoardLandmarks.has(i), hub = b.kind === "station";
    if (city) landmarks.set(i, landmark);
    // Little houses stand on the colour band, then one hotel. Hubs count with brass signals.
    const band = -depth / 2 + depth * .1, markers = [];
    if (city) for (let j = 0; j < (hub ? 4 : 5); j++) {
      const marker = group(front, j < 4 ? (j - 1.5) * along * .225 : 0, .145, band);
      marker.visible = false;
      let walls = [];
      if (hub) walls = [disc(marker, "#ffffff", .16, .1, 0, .05, 0), disc(marker, "#ffcf5a", .08, .13, 0, .065, 0)];
      else {
        const k = j < 4 ? 1 : 1.5, tall = j < 4 ? .24 : .46;
        walls.push(box(marker, "#ffffff", .3 * k * (j < 4 ? 1 : 1.7), tall, .3 * k, 0, tall / 2, 0, .015));
        const roof = disc(marker, j < 4 ? "#27333d" : "#ffcf5a", .27 * k, .2 * k, 0, tall + .1 * k, 0, j < 4 ? .02 : .16, 4);
        roof.rotation.y = Math.PI / 4;
        if (j === 4) roof.scale.x = roof.scale.z = 1.25;
        box(marker, "#27333d", .08 * k, .13 * k, .02, 0, .065 * k, .15 * k);
        if (j === 4) for (const wx of [-.24,.24]) for (const wy of [.16,.32]) box(marker, "#27333d", .1, .09, .02, wx, wy, .225);
      }
      markers.push({ marker, walls });
    }
    return (state, current) => {
      root.position.y = current ? .115 : .04;
      edge.material = paint(current ? "#ffb000" : "#a87d47");
      plate.visible = state.owner >= 0;
      if (plate.visible) plate.material = paint(colors[state.owner]);
      bond.visible = state.mortgaged;
      mat.color.setScalar(state.mortgaged ? .5 : 1);
      landmark.set(city ? state.stage ?? state.level : 0, state.mortgaged);
      if (!city) return;
      const count = hub ? state.hubs || 0 : state.level;
      anchor.userData.pips = count;
      markers.forEach(({ marker, walls }, j) => {
        marker.visible = !hub && count === 5 ? j === 4 : j < count;
        if (marker.visible) walls[0].material = paint(colors[state.owner]);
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
      cards[deck] = { card, front, x:sign*2.03 };
    }
    // Where the camera looks while a card turns over.
    const cardView = ({deck}) => ({ x:cards[deck].x * CENTRE, z:2.14 * CENTRE });
    return { cardView, flip({deck,id}) {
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
        const lift = Math.min(1, t*7, (1-t)*7);
        card.rotation.y = lift*Math.PI;
        card.position.y = .245 + lift*1.3;
        card.scale.setScalar(1+lift*.85);
      };
    }};
  }
}
