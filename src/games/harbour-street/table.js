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
  // The country's flag sits under the city's name; a hub's goes at its foot, beside its symbol.
  if (b.country) {
    const wide = band ? Math.min(along * .44, deep * .3) : along * .24;
    GamesBoardFlags.paint(ctx,b.country,band ? mid - wide / 2 : along * .08,band ? deep * .42 : deep * .5,wide);
  }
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
  oligopolyWorld(ctx);
  ctx.textAlign = "center";
  ctx.font = "bold 104px Georgia";
  ctx.fillStyle = "#08202b";
  ctx.fillText("Oligopoly",768,1172);
  ctx.fillStyle = "#ffe3a0";
  ctx.fillText("Oligopoly",768,1165);
}

// The world in the middle of the board: a chart with every country of the game coloured by its set and
// joined to its flag. The table stands real flags on the same spots. Units are centre units (about 113 px
// of the printed plan), measured from the middle of the board.
const oligopolyChart = (() => {
  const UNIT = 1536 / 33 * 20.8 / 8.6, WIDE = 6.7, MID = -1.1;
  // The land comes from the Risky Isles chart: 18000 × 10000, cut here to the inhabited latitudes.
  const place = (x, y) => [(x - 9000) / 18000 * WIDE, MID + (y - 5000) / 18000 * WIDE];
  const spot = (lon, lat) => place(9000 + lon * 48, 5840 - lat * 61);
  const homes = { Riga:[24.1,57], Sofia:[23.3,42.7], Tunis:[10.2,36.8], Rabat:[-6.8,34], Cairo:[31.2,30], Quito:[-78.5,-.2],
    Lima:[-77,-12], "Bogotá":[-74,4.7], Lisbon:[-9.1,38.7], Prague:[14.4,50.1], Vienna:[16.4,48.2], Hanoi:[105.8,21], Manila:[121,14.6],
    Bangkok:[100.5,13.7], Seoul:[127,37.5], Canberra:[149.1,-35.3], Tokyo:[139.7,35.7], Rome:[12.5,41.9], Paris:[2.3,48.9], Berlin:[13.4,52.5],
    Ottawa:[-75.7,45.4], Washington:[-77,38.9] };
  const cities = GamesBoardHarbour.board.filter(b => b.kind === "street");
  // Flags stand in two rows, by set, roughly above or below their countries.
  const rows = [[[7,6,3,0,5], -2.98], [[2,1,4], .62]], flags = [];
  for (const [order, z] of rows) {
    const list = order.flatMap((set, i) => [...(i ? [null] : []), ...cities.filter(b => b.set === set)]);
    const slots = list.map(b => b ? 1 : .45), wide = z < 0 ? 5.1 : 5.6, total = slots.reduce((x, y) => x + y, 0) - 1;
    let along = 0;
    list.forEach((b, i) => {
      if (i) along += (slots[i - 1] + slots[i]) / 2;
      if (b) flags.push({ city:b, x:(along / total - .5) * wide, z, home:spot(...homes[b.name]) });
    });
  }
  return { UNIT, place, flags, WIDE, MID };
})();
function oligopolyWorld(ctx) {
  const { UNIT, place, flags, WIDE, MID } = oligopolyChart, { sets } = GamesBoardHarbour;
  const px = ([x, z]) => [768 + x * UNIT, 768 + z * UNIT];
  ctx.save();
  // The sea, with lines of latitude and longitude.
  const [left, top] = px([-WIDE / 2 - .1, MID - 1.6]), wide = (WIDE + .2) * UNIT, tall = 3.05 * UNIT;
  ctx.beginPath();
  ctx.roundRect(left, top, wide, tall, 36);
  const sea = ctx.createLinearGradient(0, top, 0, top + tall);
  sea.addColorStop(0, "#1b6c8c"); sea.addColorStop(.5, "#2b8fae"); sea.addColorStop(1, "#1a6483");
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "#ffffff1c";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 1; i < 12; i++) { ctx.moveTo(left + wide * i / 12, top); ctx.lineTo(left + wide * i / 12, top + tall); }
  for (let i = 1; i < 6; i++) { ctx.moveTo(left, top + tall * i / 6); ctx.lineTo(left + wide, top + tall * i / 6); }
  ctx.stroke();
  const land = new Path2D(), map = globalThis.RiskyIslesMap;
  for (const outline of map?.outlines || []) for (const ring of outline) {
    ring.forEach((point, i) => land[i ? "lineTo" : "moveTo"](...px(place(...point))));
    land.closePath();
  }
  ctx.strokeStyle = "#0b3b4f66";
  ctx.lineWidth = 7;
  ctx.stroke(land);
  ctx.fillStyle = "#ecdcae";
  ctx.fill(land, "evenodd");
  ctx.strokeStyle = "#a98d55";
  ctx.lineWidth = 1.2;
  ctx.stroke(land);
  ctx.restore();
  ctx.strokeStyle = "#e3b972";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(left, top, wide, tall, 36);
  ctx.stroke();
  // Each country's thread runs to its flag in the colour of its set.
  for (const under of [true, false]) for (const { city, x, z, home } of flags) {
    const [hx, hy] = px(home), [fx, fy] = px([x, z]);
    ctx.strokeStyle = under ? "#0d2c3bb0" : sets[city.set][1];
    ctx.lineWidth = under ? 5.5 : 3;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.bezierCurveTo(hx, hy + (fy - hy) * .55, fx, hy + (fy - hy) * .5, fx, fy);
    ctx.stroke();
  }
  for (const { city, home } of flags) {
    ctx.beginPath();
    ctx.arc(...px(home), 6.5, 0, Math.PI * 2);
    ctx.fillStyle = sets[city.set][1];
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff8e4";
    ctx.stroke();
  }
  ctx.restore();
}

function harbourTable(colors, onPick, onLost, onDice, { onEvent, pace } = {}) {
  const H = GamesBoardHarbour;
  const landmarks = new Map(), stands = {};
  let mortgagedMat;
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
    for (const [i, { stand, set }] of Object.entries(stands))
      stand.material = board.paint(view.spaces[i].owner < 0 ? set : colors[view.spaces[i].owner]);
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
    let plate = null, bond = null;
    if (b.price) {
      plate = box(front,"#ffffff",along*.94,.09,.3,0,.17,depth/2-.17,.03);
      bond = group(front);
      box(bond,"#d63a34",along*.8,.05,.34,0,.19,.02,.02).rotation.y = .5;
      mortgagedMat ||= print(420,80,ctx => {
        ctx.fillStyle = "#d63a34"; ctx.fillRect(0,0,420,80);
        ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "bold 50px Arial"; ctx.fillText("MORTGAGED",210,43,390);
      });
      decal(bond,mortgagedMat,along*.76,.3,0,.22,.02).rotation.z = .5;
    }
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
      if (plate) {
        plate.visible = state.owner >= 0;
        if (plate.visible) plate.material = paint(colors[state.owner]);
        bond.visible = state.mortgaged;
        mat.color.setScalar(state.mortgaged ? .5 : 1);
      }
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
  function decorate({group,disc,box,scene,decal,print,paint}) {
    const ivory = "#f9de9e", slate = "#17364b", brass = "#e9bd62", white = "#f6f1e4";
    // Every country's flag flies over the chart. Its stand takes the owner's colour.
    for (const { city, x, z } of oligopolyChart.flags) {
      const pole = group(scene, x, .03, z), set = H.sets[city.set][1];
      disc(pole, set, .125, .05, 0, .025, 0, .11, 20);
      const stand = disc(pole, set, .085, .06, 0, .075, 0, .075, 20);
      disc(pole, brass, .013, .5, 0, .32, 0, .011, 8);
      disc(pole, brass, .026, .03, 0, .58, 0, .01, 8);
      const cloth = print(180, 120, ctx => GamesBoardFlags.paint(ctx, city.country, 0, 0, 180));
      box(pole, [white, white, white, white, cloth, cloth].map(paint), .3, .2, .014, .155, .45, 0);
      stands[city.index] = { stand, set };
    }
    // Four little districts fill the corners: finance, the airport, the docks and the fair.
    const district = (x, z, ground) => {
      const root = group(scene, x * 3.45, .03, z * 3.45);
      box(root, "#e0af5a", 1.56, .07, 1.56, 0, .035, 0, .03);
      box(root, ground, 1.48, .07, 1.48, 0, .06, 0, .03);
      return group(root, 0, .095, 0);
    };
    const finance = district(-1, -1, "#33515a");
    for (const [x,z,w,h,color] of [[-.5,-.45,.3,.75,"#d56b45"],[0,-.5,.32,1.3,"#77b6aa"],[.48,-.42,.3,1,ivory],
        [-.48,.12,.34,1.05,"#77b6aa"],[.5,.14,.3,.7,"#d56b45"],[0,.02,.4,1.62,ivory]]) {
      const block = group(finance,x,0,z);
      box(block,color,w,h,w,0,h/2,0,.015);
      box(block,slate,w+.04,.05,w+.04,0,h,0,.012);
      box(block,color,w*.66,.1,w*.66,0,h+.07,0,.012);
      for (let j=.14; j<h-.1; j+=.17) box(block,slate,w*.76,.07,w+.012,0,j,0);
      for (let j=.14; j<h-.1; j+=.17) box(block,slate,w+.012,.07,w*.76,0,j,0);
      if (!x && z > 0) { disc(block,"#20726c",.2,.3,0,h+.27,0,.02,4).rotation.y = Math.PI/4; disc(block,brass,.018,.2,0,h+.48,0); }
    }
    for (const x of [-.55,-.18,.18,.55]) { disc(finance,"#795333",.02,.12,x,.06,.56); disc(finance,"#3c9257",.09,.24,x,.22,.56,.01,8); }

    const airport = district(1, -1, "#7fa866");
    const plane = (parent, x, y, z, color, turn, size = 1) => {
      const jet = group(parent, x, y, z);
      jet.rotation.y = turn;
      jet.scale.setScalar(size);
      const flat = obj => { obj.rotation.z = Math.PI / 2; return obj; };
      flat(disc(jet, white, .055, .5, 0, .08, 0, .055, 14));
      flat(disc(jet, white, .055, .1, -.3, .08, 0, .012, 14)); flat(disc(jet, color, .018, .09, .295, .08, 0, .055, 14));
      box(jet, white, .13, .014, .6, 0, .07, 0); box(jet, white, .07, .012, .24, .28, .1, 0); box(jet, color, .08, .16, .014, .28, .18, 0);
      for (const z2 of [-.15,.15]) flat(disc(jet, color, .024, .1, -.03, .045, z2, .024, 10));
      return jet;
    };
    box(airport, "#4a545c", 1.36, .012, .36, 0, .006, .42);
    for (let i = -4; i <= 4; i++) box(airport, white, .08, .006, .025, i * .145, .015, .42);
    box(airport, "#dfe7ea", .86, .2, .3, -.2, .1, -.48, .02); box(airport, "#5aa9c9", .82, .09, .305, -.2, .12, -.475);
    box(airport, "#d56b45", .9, .035, .34, -.2, .215, -.48, .01);
    disc(airport, white, .06, .62, .5, .31, -.48, .05, 14); disc(airport, "#5aa9c9", .09, .13, .5, .68, -.48, .13, 12); disc(airport, "#d56b45", .14, .04, .5, .765, -.48, .1, 12);
    plane(airport, -.3, 0, -.12, "#e24e81", .2, .85); plane(airport, .34, 0, -.1, "#e9a413", -.25, .85); plane(airport, .1, 0, .42, "#397bcd", 0, 1);
    // One jet is up over the ocean, on a thin stand.
    disc(scene, "#cfe6ee", .008, .9, -1.75, .45, -.9, .008, 6);
    plane(scene, -1.75, .86, -.9, "#ce6841", .5, 1.15);

    const docks = district(-1, 1, "#2b86a6");
    box(docks, "#b9ad95", 1.46, .09, .5, 0, .045, -.48, .015);
    const crates = ["#ce6841","#6a9f35","#397bcd","#e9a413","#9670d6"];
    for (let i = 0; i < 9; i++) box(docks, crates[i * 3 % 5], .2, .1, .1, -.52 + i % 5 * .22, .14 + (i > 4 ? .1 : 0), -.6);
    const crane = group(docks, .42, .09, -.36);
    for (const x of [-.13,.13]) for (const z of [-.1,.1]) box(crane, "#e2622f", .025, .6, .025, x, .3, z);
    box(crane, "#e2622f", .3, .04, .24, 0, .6, 0); box(crane, "#e2622f", .05, .04, .95, 0, .66, .26); box(crane, slate, .1, .08, .1, 0, .6, .26);
    disc(crane, slate, .006, .3, 0, .5, .62);
    const ship = group(docks, -.12, 0, .22);
    box(ship, "#a22f47", 1.02, .13, .27, 0, .065, 0, .02); box(ship, white, 1.03, .02, .28, 0, .13, 0);
    box(ship, white, .15, .24, .2, .36, .25, 0, .01); box(ship, slate, .155, .04, .205, .355, .3, 0); disc(ship, "#e2622f", .035, .14, .4, .43, 0);
    for (let i = 0; i < 12; i++) box(ship, crates[(i * 2 + (i > 5)) % 5], .17, .09, .105, -.37 + i % 3 * .19, .185 + (i > 5 ? .09 : 0), i % 6 < 3 ? -.06 : .06);
    const light = group(docks, .56, 0, .5);
    disc(light, "#8b8172", .15, .09, 0, .045, 0, .12, 10);
    for (let i = 0; i < 5; i++) disc(light, i % 2 ? "#d1342f" : white, .078 - i * .007, .12, 0, .15 + i * .12, 0, .071 - i * .007, 16);
    disc(light, "#ffd27a", .035, .09, 0, .735, 0); disc(light, "#d1342f", .06, .07, 0, .815, 0, .01, 14);
    const boat = group(docks, .1, 0, .6); boat.rotation.y = .4;
    box(boat, white, .22, .05, .09, 0, .03, 0, .02); disc(boat, "#7a5634", .007, .3, 0, .19, 0); box(boat, "#e9a413", .1, .2, .008, .055, .2, 0);

    const fair = district(1, 1, "#79a94f");
    const hub = group(fair, -.24, .6, -.3), cabin = ["#e24e81","#ffcf5a","#42b3c8","#f07b3f","#9670d6","#6a9f35"];
    hub.rotation.y = Math.PI / 4;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, next = a + Math.PI / 12;
      box(hub, white, .27, .018, .018, Math.cos(next) * .47, Math.sin(next) * .47, 0).rotation.z = next + Math.PI / 2;
      if (i < 6) box(hub, "#cfd8dc", .96, .01, .01, 0, 0, 0).rotation.z = a;
      box(hub, cabin[i % 6], .085, .08, .1, Math.cos(a) * .49, Math.sin(a) * .49 - .05, 0, .015);
    }
    for (const x of [-.18,.18]) box(hub, "#8d56a0", .03, .66, .03, x, -.29, x > 0 ? .06 : -.06).rotation.z = x > 0 ? .55 : -.55;
    disc(hub, brass, .05, .12, 0, 0, 0).rotation.x = Math.PI / 2;
    const top = group(fair, .4, 0, .3);
    disc(top, "#fff0d2", .27, .22, 0, .11, 0, .27, 16); disc(top, "#c0392b", .31, .22, 0, .33, 0, .02, 16); disc(top, brass, .02, .1, 0, .47, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(top, "#c0392b", .06, .22, .06, Math.cos(a) * .25, .11, Math.sin(a) * .25).rotation.y = -a; }
    for (const [x,z,c] of [[-.52,.38,"#397bcd"],[-.25,.52,"#e9a413"],[-.58,.6,"#e24e81"]]) {
      box(fair, white, .17, .12, .14, x, .06, z, .01); disc(fair, c, .15, .1, x, .2, z, .02, 4).rotation.y = Math.PI / 4;
    }
    for (const [x,z] of [[.5,-.55],[.28,-.62],[.62,-.28],[.02,.12],[.62,.62]]) { disc(fair,"#795333",.02,.12,x,.06,z); disc(fair,"#3c8a4a",.1,.2,x,.2,z,.04,9); }
    // A balloon over the fair.
    const balloon = group(fair, .3, .92, -.25);
    disc(balloon, "#a9703f", .05, .07, 0, 0, 0, .06, 10); disc(balloon, "#e9a413", .06, .12, 0, .16, 0, .17, 18);
    disc(balloon, "#e24e81", .17, .1, 0, .27, 0, .19, 18); disc(balloon, "#e9a413", .19, .09, 0, .365, 0, .14, 18); disc(balloon, "#e24e81", .14, .05, 0, .435, 0, .03, 18);
    disc(fair, "#d8cbb0", .005, .9, .3, .45, -.25);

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
