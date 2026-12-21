// A single atlas supplies both the engraved map and the accessible flat board.
function islesTable(colors, select, onLost) {
  const {territories, continents, seaLinks} = RiskyIslesData;
  const {tiles,outlines} = RiskyIslesMap;
  const xy = (lon,lat) => [900+lon*4.8,584-lat*6.1];
  const centers = territories.map(t => xy(t.lon,t.lat));
  const brass = "#f7ce81", ink = "#08263e";
  function path(rings) {
    const p = new Path2D();
    for (const ring of rings) {
      p.moveTo(ring[0][0]/10,ring[0][1]/10);
      for (const [x,y] of ring) p.lineTo(x/10,y/10);
      p.closePath();
    }
    return p;
  }
  const lands = tiles.map(({points,ends}) => path(ends.map((end,i) => points.slice(ends[i-1] || 0,end))));
  const coasts = outlines.map(path);
  function line(ctx,points,color,width) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function text(ctx,str,x,y,size,color,max = 300,font = "Arial") {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + size + "px " + font;
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.4;
    ctx.strokeText(str,x,y,max);
    ctx.fillStyle = color;
    ctx.fillText(str,x,y,max);
  }
  function circle(ctx,x,y,r,color) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function ocean(ctx) {
    ctx.lineJoin = "round";
    const gradient = ctx.createRadialGradient(890,455,20,890,455,1040);
    gradient.addColorStop(0,"#227398");
    gradient.addColorStop(.7,"#164a6d");
    gradient.addColorStop(1,"#0d2c4a");
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,1800,1000);
    for (let x=36;x<1800;x+=72) line(ctx,[[x,16],[x,984]],"#87d5f438",1);
    for (let y=35;y<990;y+=91.5) line(ctx,[[16,y],[1784,y]],"#87d5f438",1);
    for (const p of coasts) {
      for (const w of [32,20,9]) {
        ctx.strokeStyle = "#6ae8f325";
        ctx.lineWidth = w;
        ctx.stroke(p);
      }
    }
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#f3d09099";
    ctx.strokeRect(14,14,1772,972);
    for (let i=0;i<1770;i+=12) {
      const tick = i%60 ? 4 : 9;
      for (const y of [14,986]) line(ctx,[[i+18,y],[i+18,y+(y===14 ? tick : -tick)]],brass,1.4);
    }
    ctx.setLineDash([8,7]);
    for (const [a,b,...waypoints] of seaLinks) {
      const route = [centers[a],...waypoints.map(point => xy(...point)),centers[b]];
      for (let i=1;i<route.length;i++)
        if (Math.abs(route[i][0]-route[i-1][0])<900) line(ctx,[route[i-1],route[i]],"#ffd783",4);
    }
    ctx.setLineDash([]);
    // Compass rose, two-tone points and minute graduations.
    ctx.save();
    ctx.translate(1260,800);
    for (let i=0;i<72;i++) {
      line(ctx,[[0,80],[0,i%9 ? 74 : 67]],"#f0c27ada",2);
      ctx.rotate(Math.PI/36);
    }
    for (let i=0;i<8;i++) {
      const r = i%2 ? 54 : 87;
      for (const sign of [-1,1]) {
        ctx.beginPath();
        ctx.moveTo(0,0);
        ctx.lineTo(sign*13,-14);
        ctx.lineTo(0,-r);
        ctx.fillStyle = sign > 0 ? "#ba8844" : "#ffdf97";
        ctx.fill();
      }
      ctx.rotate(Math.PI/4);
    }
    circle(ctx,0,0,9,ink);
    circle(ctx,0,0,5,brass);
    text(ctx,"N",0,-103,21,brass);
    ctx.restore();
    for (const [name,x,y] of [["P A C I F I C",184,504],["A T L A N T I C",666,441],["I N D I A N",1280,634]]) {
      text(ctx,name,x,y,18,"#8ac1d8",160,"Georgia");
    }
  }
  function chart(ctx) {
    ctx.lineJoin = "round";
    // Recessed edges and a fine highlight give each cut landmass a bevel.
    for (const p of lands) {
      ctx.save();
      ctx.clip(p,"evenodd");
      for (const w of [19,11,6]) {
        ctx.strokeStyle = "#09234016";
        ctx.lineWidth = w;
        ctx.stroke(p);
      }
      ctx.translate(0,2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fff6c588";
      ctx.stroke(p);
      ctx.restore();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    lands.forEach(p => ctx.stroke(p));
    ctx.strokeStyle = "#ffde98";
    ctx.lineWidth = 2.6;
    coasts.forEach(p => ctx.stroke(p));
    for (const c of continents) {
      const [x,y] = xy(c.lon,c.lat);
      text(ctx,c.name.toUpperCase()+"  +"+c.bonus,x,y,23,brass,260,"Georgia");
    }
    for (const t of territories) {
      const [x,y] = centers[t.id];
      text(ctx,t.name,x,y+37,19,"#fff9e8",125);
    }
  }
  function routeArrows(ctx,g,from,to) {
    if (from == null || to == null) return;
    const route = g.phase === "fortify" ? GamesBoardIsles.connected(g,from,to) : [from,to];
    for (let i=1;i<route.length;i++) arrow(ctx,route[i-1],route[i]);
  }
  function arrow(ctx,from,to) {
    const [x,y] = centers[from], [u,v] = centers[to];
    const dx = u-x, dy = v-y;
    if (Math.abs(dx) > 900 && [from,to].includes(0) && [from,to].includes(29)) {
      const sign = dx > 0 ? -1 : 1;
      draw(x,y,sign*200,0);
      draw(u-sign*136,v,sign*136,0);
    } else draw(x,y,dx,dy);
    function draw(x,y,dx,dy) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(dy,dx));
      const end = Math.hypot(dx,dy)-25;
      ctx.beginPath();
      ctx.moveTo(24,-5);
      ctx.lineTo(end-16,-5);
      ctx.lineTo(end-17,-14);
      ctx.lineTo(end,0);
      ctx.lineTo(end-17,14);
      ctx.lineTo(end-16,5);
      ctx.lineTo(24,5);
      ctx.closePath();
      ctx.strokeStyle = "#4f2619";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = "#ffe265";
      ctx.fill();
      ctx.restore();
    }
  }
  function flat() {
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
    canvas.width = 3600;
    canvas.height = 2000;
    canvas.className = "ri-flat";
    canvas.onclick = e => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX-rect.left)*1800/rect.width, y = (e.clientY-rect.top)*1000/rect.height;
      const token = centers.findIndex(([a,b]) => Math.hypot(x-a,y-b)<27);
      const i = token >= 0 ? token : lands.findIndex(p => ctx.isPointInPath(p,x*2,y*2,"evenodd"));
      if (i >= 0) select(i);
    };
    function update(g,from,to,choices) {
      ctx.setTransform(2,0,0,2,0,0);
      ocean(ctx);
      lands.forEach((p,i) => {
        ctx.fillStyle = colors[g.owners[i]];
        ctx.fill(p,"evenodd");
      });
      chart(ctx);
      routeArrows(ctx,g,from,to);
      centers.forEach(([x,y],i) => {
        circle(ctx,x,y,23,ring(i,from,to,choices));
        circle(ctx,x,y,19,colors[g.owners[i]]);
        circle(ctx,x,y,16,ink);
        text(ctx,g.armies[i],x,y,24,"white",31);
      });
      if (g.last) {
        text(ctx,"Attack    " + g.last.attack.join("  "),210,762,34,brass);
        text(ctx,"Defence    " + g.last.defence.join("  "),210,827,34,"white");
      }
    }
    return {canvas,update,dispose() {}};
  }
  function ring(i,from,to,choices) {
    return i === from || i === to ? "#ffdb48" : choices.includes(i) ? "#fffbea" : "#102e41";
  }
  let kit;
  try {
    kit = GamesBoardTable.createScene(onLost,{width:19.45,height:10.2,yaw:0,elevation:1.04,zoom:1});
    if (!kit) return flat();
    return build();
  } catch (error) {
    kit?.dispose();
    console.warn("Risky Isles is using the flat chart",error);
    return flat();
  }

  function build() {
    const {scene,box,mesh,disc,decal,print,group,paint,pickable,invalidate} = kit;
    function sheet(draw,y,alpha = false,scale = 2) {
      const mat = print(1800*scale,1000*scale,ctx => {
        ctx.scale(scale,scale);
        draw(ctx);
      });
      if (alpha) {
        mat.transparent = true;
        mat.depthWrite = false;
      }
      const obj = decal(scene,mat,18,10,0,y,0);
      obj.receiveShadow = !alpha;
      return mat.map;
    }
    const cloth = print(256,256,ctx => {
      ctx.fillStyle = "#112f3e";
      ctx.fillRect(0,0,256,256);
      for (let i=0;i<22000;i++) {
        ctx.fillStyle = i%2 ? "#041d2b77" : "#77a7ad24";
        ctx.fillRect(Math.random()*256,Math.random()*256,1.4,1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = TableThree.RepeatWrapping;
    cloth.map.repeat.set(36,36);
    decal(scene,cloth,90,90,0,-.53,0);
    const wood = print(1024,512,ctx => {
      ctx.fillStyle = "#703923";
      ctx.fillRect(0,0,1024,512);
      for (let i=0;i<1400;i++) {
        const y = Math.random()*512;
        line(ctx,[[0,y],[550,y+3*Math.cos(y/8)],[1024,y-2]],i%2 ? "#fcac6233" : "#370d073d",1);
      }
    });
    box(scene,"#442219",18.85,.36,10.85,0,-.33,0,.13);
    box(scene,"#b47736",18.8,.065,10.8,0,-.18,0,.03);
    box(scene,wood,18.84,.21,10.84,0,-.07,0,.09);
    box(scene,brass,18.11,.06,10.11,0,.028,0,.025);
    for (const x of [-9.2,9.2]) for (const z of [-5.19,5.19]) {
      disc(scene,"#593320",.129,.02,x,.05,z);
      disc(scene,brass,.104,.048,x,.067,z,.09);
      box(scene,"#895632",.11,.015,.018,x,.095,z).rotation.y = .6;
    }
    sheet(ocean,.062);
    sheet(chart,.201,true);
    const route = sheet(() => {},.348,true,1);

    // Reuse the bundled PlaneGeometry attributes as indexed cap and wall buffers.
    function geometry({points,ends,faces},wall) {
      const n = points.length, geo = new TableThree.PlaneGeometry(1,1,n-1,1);
      const {position,normal} = geo.attributes;
      points.forEach(([x,y],i) => {
        position.setXYZ(i,x/1000-9,.195,y/1000-5);
        position.setXYZ(i+n,x/1000-9,.063,y/1000-5);
        normal.setXYZ(i,0,1,0);
      });
      if (!wall) geo.setIndex(faces);
      else {
        const sides = [];
        ends.forEach((end,k) => {
          const start = ends[k-1] || 0;
          for (let i=start;i<end;i++) {
            const j = i+1 === end ? start : i+1;
            sides.push(i,j,i+n,j,j+n,i+n);
          }
        });
        geo.setIndex(sides);
        geo.computeVertexNormals();
      }
      return geo;
    }
    const wall = new TableThree.MeshStandardMaterial({color:"#b48245",side:2});
    const models = tiles.map((tile,i) => {
      const [x,y] = centers[i];
      const land = mesh(scene,geometry(tile,false),colors[0],0,0,0);
      mesh(scene,geometry(tile,true),wall,0,0,0);
      const stack = group(scene,x/100-9,.21,y/100-5);
      const base = disc(stack,ink,.264,.041,0,.021,0,.25);
      const chips = Array.from({length:4},(_,j) => disc(stack,colors[0],.22,.048,0,.066+j*.056,0,.207,16));
      const crown = group(stack);
      disc(crown,brass,.215,.035,0,0,0,.205);
      disc(crown,ink,.193,.024,0,.026,0);
      const label = print(128,128,() => {});
      label.transparent = true;
      const face = decal(crown,label,.38,.38,0,.04,0);
      face.receiveShadow = false;
      for (const obj of [land,face,base]) pickable(obj,() => select(i));
      let previous;
      return (g,from,to,choices) => {
        const count = g.armies[i], height = Math.min(count,4);
        const color = paint(colors[g.owners[i]]);
        land.material = color;
        base.material = paint(ring(i,from,to,choices));
        base.scale.setScalar(i === from || i === to ? 1.22 : choices.includes(i) ? 1.12 : 1);
        chips.forEach((chip,j) => { chip.visible = j < height; chip.material = color; });
        crown.position.y = .05+height*.056;
        if (previous === count) return;
        previous = count;
        const ctx = label.map.image.getContext("2d");
        ctx.clearRect(0,0,128,128);
        text(ctx,count,64,69,96,"#ffffff",112);
        label.map.needsUpdate = true;
      };
    });
    const roll = islesDice(kit);
    function update(g,from,to,choices,tumble) {
      models.forEach(render => render(g,from,to,choices));
      const ctx = route.image.getContext("2d");
      ctx.clearRect(0,0,1800,1000);
      routeArrows(ctx,g,from,to);
      route.needsUpdate = true;
      roll(g.last,tumble);
      invalidate();
    }
    function zoom(id) {
      const point = centers[id];
      kit.view(point ? {x:point[0]/100-9,z:point[1]/100-5} : null);
    }
    return {canvas:kit.canvas,dispose:kit.dispose,update,zoom,flat};
  }
}


function islesDice({scene,group,box,disc,print,animate}) {
  const brass = "#e7ad59", wood = "#613527", slate = "#15283a";
  const tray = group(scene,-6.53,.07,3.23);
  box(tray,wood,3.94,.12,2.32,0,.06,0,.06);
  box(tray,brass,3.85,.055,2.25,0,.12,0,.025);
  box(tray,"#183737",3.72,.06,2.12,0,.15,0);
  for (const z of [-1.08,1.08]) box(tray,wood,3.86,.26,.12,0,.22,z,.04);
  for (const x of [-1.86,.31,1.86]) box(tray,wood,.1,.2,2.1,x,.21,0,.04);
  const dice = [];
  for (const defending of [false,true]) {
    const x = defending ? 1.07 : -.76;
    const tint = defending ? "#fff2cf" : "#b32f36";
    const tower = group(tray,x,.13,-.85);
    box(tower,slate,1.02,.95,.81,0,.46,0,.06);
    box(tower,brass,1.12,.08,.89,0,.85,0,.03);
    box(tower,"#030f19",.67,.58,.05,0,.32,.408,.02);
    box(tower,tint,1.04,.07,.86,0,.7,0,.02);
    box(tower,wood,.83,.06,.7,0,.126,.67,.02).rotation.x = .18;
    for (const z of [-.33,.33]) for (const a of [-.43,0,.43])
      box(tower,slate,.23,.26,.19,a,.98,z,.03);
    for (const a of [-.45,.45]) disc(tower,brass,.125,.17,a,.962,0,.1,8);
    const faces = [3,4,1,6,2,5].map(n => print(128,128,ctx => {
      ctx.fillStyle = tint;
      ctx.fillRect(0,0,128,128);
      ctx.fillStyle = defending ? slate : "#fff4dc";
      function pip(a,b) {
        ctx.beginPath();
        ctx.arc(64+a*33,64+b*33,n===1 ? 16 : 10,0,2*Math.PI);
        ctx.fill();
      }
      if (n%2) pip(0,0);
      for (const sign of [-1,1]) {
        if (n>=2) pip(sign,sign);
        if (n>=4) pip(sign,-sign);
        if (n===6) pip(sign,0);
      }
    }));
    const side = defending ? "defence" : "attack";
    for (let i=0;i<(defending ? 2 : 3);i++) {
      const die = box(tray,faces,.54,.54,.54,0,0,0,.07);
      const offset = (i-(defending ? .5 : 1))*.66;
      dice.push((last,tumble) => {
        const n = last?.[side][i];
        die.visible = !!n;
        if (!n) return;
        const [rx,rz] = [[0,0],[-1,0],[0,1],[0,-1],[1,0],[2,0]][n-1];
        animate(die,tumble ? 690 : 0,t => {
          const u = Math.max(0,t*1.24-i*.12), k = Math.min(1,u);
          const bounce = Math.abs(Math.sin(3*Math.PI*k))*(1-k);
          die.position.set(x+offset*k,.45+.48*bounce,.48-1.13*(1-k)**2);
          die.rotation.set((rx*.5+4)*Math.PI*k,0,(rz*.5-2)*Math.PI*k);
        });
      });
    }
  }
  return (last,tumble) => dice.forEach(fn => fn(last,tumble));
}
