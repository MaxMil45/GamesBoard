// A single atlas supplies both the engraved map and the accessible flat board.
function islesTable(colors, select, onLost, map = "world", preview = false) {
  const rules = GamesBoardIsles.on(map), {territories, continents, seaLinks} = rules;
  const {tiles,outlines} = GamesBoardIsles.chart(map), size = rules.size || 1;
  const art = map === "lost" ? RiskyIslesLostArt : map === "orbit" ? {
    water:["#472978","#1f204e","#0a0d26"], names:[], compass:[900,500,.5],
    sea(ctx) {
      for (let i=1;i<=900;i++) {
        circle(ctx,20+(i*781)%1760,20+(i*i*107+i*13)%960,i%13 ? 1 : 2.5,"#d3eaffaa");
      }
      ctx.save();
      ctx.strokeStyle = "#b1dfff66";
      ctx.lineWidth = 2;
      for (const c of continents) {
        const [x,y] = c.at;
        ctx.beginPath();
        ctx.ellipse(x,y < 500 ? y+198 : y-198,239,181,0,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    },
    scenery(ctx) {
      // Panel seams and docking lights stop short of the token and its name.
      ctx.save();
      for (const [i,land] of lands.entries()) {
        ctx.save();
        ctx.clip(land);
        ctx.strokeStyle = "#08152e66";
        ctx.lineWidth = 26;
        ctx.stroke(land);
        ctx.strokeStyle = "#a0f6ff";
        ctx.lineWidth = 5;
        ctx.setLineDash([20,12,6,12]);
        ctx.stroke(land);
        const [x,y] = centers[i];
        ctx.translate(x,y);
        ctx.scale(i%4 < 2 ? 1 : -1, i%4 === 0 || i%4 === 3 ? -1 : 1);
        ctx.setLineDash([]);
        for (let k=0;k<4;k++) {
          ctx.fillStyle = "#08152e88";
          ctx.fillRect(46+k*9,-21,6,42);
          ctx.fillStyle = "#b5faff";
          ctx.fillRect(46+k*9,12,6,6);
        }
        ctx.restore();
      }
      ctx.restore();
      for (const {ids} of continents) {
        const [x,y] = centers[ids[0]], [u,v] = centers[ids[2]];
        for (const [r,colour] of [[32,ink],[25,"#95edff"],[19,"#313067"],[10,"#fff"]])
          circle(ctx,(x+u)/2,(y+v)/2,r,colour);
      }
    },
  } : RiskyIslesWorldArt;
  const centers = territories.map(t => t.center);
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
    const water = art.water || ["#227398","#164a6d","#0d2c4a"];
    [0,.7,1].forEach((stop,i) => gradient.addColorStop(stop,water[i]));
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
    art.sea(ctx);
    ctx.setLineDash([8,7]);
    for (const [a,b] of seaLinks) {
      const route = rules.route(a,b);
      for (let i=1;i<route.length;i++)
        if (Math.abs(route[i][0]-route[i-1][0])<900) line(ctx,[route[i-1],route[i]],"#ffd783",4);
    }
    ctx.setLineDash([]);
    // Compass rose, two-tone points and minute graduations.
    ctx.save();
    const [cx,cy,size] = art.compass || [1260,800,1];
    ctx.translate(cx,cy);
    ctx.scale(size,size);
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
    for (const [name,x,y] of art.names || rules.names || [["P A C I F I C",184,504],["A T L A N T I C",666,441],["I N D I A N",1280,634]]) {
      text(ctx,name,x,y,18,"#8ac1d8",art.names ? 260 : 160,"Georgia");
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
    art.scenery(ctx,lands,centers,territories.map(t => t.name));
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ffde98";
    ctx.lineWidth = 2.6;
    coasts.forEach(p => ctx.stroke(p));
    for (const c of continents) {
      const [x,y] = c.at;
      text(ctx,c.name.toUpperCase()+"  +"+c.bonus,x,y,23,brass,260,"Georgia");
    }
  }
  function names(ctx) {
    for (const t of territories) {
      const [x,y] = centers[t.id];
      text(ctx,t.name,x,y+37*size,19*(size < 1 ? .84 : 1),"#fff9e8",125*size);
    }
  }
  function routeArrows(ctx,g,from,to) {
    if (from == null || to == null) return;
    const route = g.phase === "fortify" ? rules.connected(g,from,to) : [from,to];
    for (let i=1;i<route.length;i++) arrow(ctx,route[i-1],route[i]);
  }
  function arrow(ctx,from,to) {
    const [x,y] = centers[from], [u,v] = centers[to];
    // Off one edge of the map and back on the other, or into one whirlpool and out of its twin.
    const way = rules.route(from,to), jump = way.findIndex(([a],i) => i && Math.abs(a-way[i-1][0]) > 900);
    if (jump > 0) {
      const [p,q] = way.slice(jump-1,jump+1);
      draw(x,y,p[0]-x,p[1]-y);
      draw(q[0],q[1],u-q[0],v-q[1]);
    } else draw(x,y,u-x,v-y);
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
  // Land nobody has claimed yet is bare parchment.
  const tone = owner => colors[owner] || "#d3c59c";
  // Lands in play stand bright inside a coloured outline. The rest of the world falls into shadow.
  function spotlight(ctx,lit,choices,accent) {
    if (!lit?.length || lit.length === lands.length) return;
    const on = new Set(lit), pick = new Set(choices);
    ctx.lineJoin = "round";
    lands.forEach((p,i) => {
      if (on.has(i)) return;
      ctx.fillStyle = "#04101c68";
      ctx.fill(p,"evenodd");
    });
    for (const i of on) {
      ctx.fillStyle = pick.has(i) ? "#ffffff1f" : "#ffffff12";
      ctx.fill(lands[i],"evenodd");
      ctx.save();
      ctx.clip(lands[i],"evenodd");
      ctx.strokeStyle = accent + "66";
      ctx.lineWidth = 17;
      ctx.stroke(lands[i]);
      ctx.strokeStyle = pick.has(i) || !pick.size ? "#fffbe8" : accent;
      ctx.lineWidth = 6;
      ctx.stroke(lands[i]);
      ctx.restore();
    }
  }
  // A compass pointer locates the country under the remote or mouse without committing a move.
  function pointer(ctx,i) {
    if (!centers[i]) return;
    const [x,y] = centers[i];
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    ctx.beginPath();
    ctx.moveTo(0,-28);
    ctx.lineTo(-21,-68);
    ctx.lineTo(0,-60);
    ctx.lineTo(21,-68);
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = "#ffdb48";
    ctx.fill();
    ctx.restore();
  }
  // Something has happened to these lands: rings run out from the middle of it, and every change stands over its land in big numbers.
  // Whether these lands are mostly in the top half, where a banner would hide them.
  const north = ids => ids.reduce((sum,i) => sum+centers[i][1],0)/ids.length < 460;
  function strike(ctx,changes,at,color,t) {
    const [x,y] = centers[at], out = 1-(1-t)**3;
    for (let k=0;k<3;k++) {
      const grow = Math.max(0,Math.min(1,t*1.5-k*.22));
      if (!grow || grow === 1) continue;
      ctx.beginPath();
      ctx.arc(x,y,20+grow*330,0,Math.PI*2);
      ctx.globalAlpha = 1-grow;
      ctx.strokeStyle = color;
      ctx.lineWidth = 26*(1-grow)+4;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const big = (changes.length > 6 ? 40 : changes.length > 1 ? 52 : 84)*size, pop = t < .25 ? .4+t*3.2 : 1.2-.2*Math.min(1,(t-.25)*3);
    for (const { id, change, turned } of changes) {
      const [a,b] = centers[id], label = turned ? "⚑" : (change > 0 ? "+" : "−") + Math.abs(change);
      if (!change && !turned) continue;
      // Beside its own army, so it is never read as the land above. Near the east edge it goes to the left.
      const aside = (26*size+big*.72)*Math.min(1,out*1.4);
      text(ctx,label,a+(a > 1690 ? -aside : aside),b,big*pop,color,260);
    }
  }
  function flat() {
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
    canvas.width = 1800;
    canvas.height = 1000;
    canvas.className = "ri-flat";
    const bg = document.createElement("canvas");
    bg.width = 1800;
    bg.height = 1000;
    ocean(bg.getContext("2d"));
    canvas.onclick = e => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX-rect.left)*1800/rect.width, y = (e.clientY-rect.top)*1000/rect.height;
      const token = centers.findIndex(([a,b]) => Math.hypot(x-a,y-b)<27);
      const i = token >= 0 ? token : lands.findIndex(p => ctx.isPointInPath(p,x,y,"evenodd"));
      if (i >= 0) select(i);
    };
    function update(g,from,to,choices,lit,accent) {
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(bg,0,0);
      lands.forEach((p,i) => {
        ctx.fillStyle = tone(g.owners[i]);
        ctx.fill(p,"evenodd");
      });
      chart(ctx);
      spotlight(ctx,lit,choices,accent);
      names(ctx);
      routeArrows(ctx,g,from,to);
      centers.forEach(([x,y],i) => {
        circle(ctx,x,y,23*size,ring(i,from,to,choices));
        circle(ctx,x,y,20*size,tone(g.owners[i]));
        circle(ctx,x,y,16*size,ink);
        text(ctx,g.armies[i] || "",x,y,24*size,"white",31*size);
      });
      saved = null;
    }
    let saved;
    function highlight(i) {
      if (saved) ctx.putImageData(saved.pixels,saved.x,saved.y);
      saved = null;
      if (!centers[i]) return;
      const x = Math.floor(centers[i][0]-30*size), y = Math.floor(centers[i][1]-75*size);
      saved = {x,y,pixels:ctx.getImageData(x,y,Math.ceil(60*size),Math.ceil(60*size))};
      pointer(ctx,i);
    }
    let base;
    return {canvas,north,update(...of) { base = null; update(...of); },highlight,dispose() {},strike(changes,...how) {
      if (!changes) return;
      if (!base) {
        base = document.createElement("canvas");
        base.width = 1800;
        base.height = 1000;
        base.getContext("2d").drawImage(canvas,0,0);
      }
      ctx.drawImage(base,0,0);
      strike(ctx,changes,...how);
    }};
  }
  function ring(i,from,to,choices) {
    return i === from || i === to ? "#ffdb48" : choices.includes(i) ? "#fffbea" : "#102e41";
  }
  if (preview) return flat();
  let kit;
  try {
    kit = GamesBoardTable.createScene(onLost,{width:19.1,height:10.75,yaw:0,elevation:1.22,zoom:1,slack:1.03});
    if (!kit) return flat();
    return build();
  } catch (error) {
    kit?.dispose();
    console.warn("Risky Isles is using the flat chart",error);
    return flat();
  }

  function build() {
    const {scene,box,mesh,disc,decal,print,group,paint,pickable,invalidate} = kit;
    const low = document.body.classList.contains("low-power") || (typeof localStorage !== "undefined" && localStorage.getItem("gamesboard:quality") === "Low");
    const defaultScale = low ? 1 : 2;
    // The names are the only words on the map, so a TV keeps them a little finer than the rest.
    function sheet(draw,y,alpha = false,scale = defaultScale,{live = false,tv = .55} = {}) {
      const mat = print(1800*scale,1000*scale,ctx => {
        ctx.scale(scale,scale);
        draw(ctx);
      },{live,tv});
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
      for (let i=0;i<kit.grain(22000);i++) {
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
      for (let i=0;i<kit.grain(1400);i++) {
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
    const glow = sheet(() => {},.206,true,1,{live:true});
    sheet(names,.21,true,defaultScale,{tv:.75});
    const route = sheet(() => {},.348,true,1,{live:true,tv:.7});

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
    // All lands are one mesh, coloured per corner, and so are the cliffs round them. A land's own shape stays
    // out of sight for pointing at. The cliffs alone cast the shadow: a flat top adds nothing to it.
    const white = new TableThree.Color("#ffffff"), still = new TableThree.Mesh().matrix;
    const tops = tiles.map(tile => geometry(tile,false)), cliffs = tiles.map(tile => geometry(tile,true));
    const surface = mesh(scene,kit.join(tops.map(shape => ({shape,matrix:still,color:white})),{color:true}),
      new TableThree.MeshStandardMaterial({vertexColors:true,roughness:.66}),0,0,0);
    surface.castShadow = false;
    mesh(scene,kit.join(cliffs.map(shape => ({shape,matrix:still}))),wall,0,0,0);
    cliffs.forEach(shape => shape.dispose());
    const starts = tops.reduce((list,shape) => [...list,list[list.length-1]+shape.attributes.position.count],[0]);
    function tint(i,color) {
      const attribute = surface.geometry.attributes.color, {r,g,b} = color;
      for (let k=starts[i];k<starts[i+1];k++) attribute.setXYZ(k,r,g,b);
      attribute.needsUpdate = true;
    }
    // The same four chips stand under every crown, so they are one shape of which part is drawn.
    const chip = new TableThree.CylinderGeometry(.207,.22,.048,16), lifted = j => new TableThree.Mesh().matrix.clone().setPosition(0,.066+j*.056,0);
    const pile = Array.from({length:5},(_,n) => n && kit.join(Array.from({length:n},(_,j) => ({shape:chip,matrix:lifted(j)}))));
    const models = tiles.map((tile,i) => {
      const [x,y] = centers[i];
      const land = mesh(scene,tops[i],colors[0],0,0,0);
      land.visible = false;
      const stack = group(scene,x/100-9,.21,y/100-5);
      stack.scale.setScalar(size);
      const base = disc(stack,ink,.264,.041,0,.021,0,.25);
      const chips = mesh(stack,pile[1],colors[0],0,0,0);
      const crown = group(stack);
      const rim = disc(stack,brass,.226,.035,0,0,0,.222);
      disc(crown,ink,.193,.024,0,.026,0);
      kit.fuse(crown);
      base.castShadow = !kit.tv;
      const label = print(128,128,() => {},{live:true});
      label.transparent = true;
      label.depthWrite = false;
      const face = decal(crown,label,.38,.38,0,.04,0);
      face.receiveShadow = false;
      for (const obj of [land,face,base]) pickable(obj,() => select(i));
      let previous, shown;
      return (g,from,to,choices) => {
        const count = g.armies[i], height = Math.min(count,4);
        const color = paint(tone(g.owners[i]));
        stack.visible = count > 0;
        if (shown !== color) tint(i,(shown = color).color);
        base.material = paint(ring(i,from,to,choices));
        base.scale.setScalar(i === from || i === to ? 1.22 : choices.includes(i) ? 1.12 : 1);
        chips.material = color;
        if (height) chips.geometry = pile[height];
        rim.material = color;
        rim.position.y = crown.position.y = .05+height*.056;
        if (previous === count) return;
        previous = count;
        const ctx = label.map.image.getContext("2d");
        ctx.clearRect(0,0,128,128);
        text(ctx,count,64,69,96,"#ffffff",112);
        label.map.needsUpdate = true;
      };
    });
    let highlight;
    function update(g,from,to,choices,lit,accent) {
      const light = glow.image.getContext("2d");
      light.clearRect(0,0,1800,1000);
      spotlight(light,lit,choices,accent);
      glow.needsUpdate = true;
      models.forEach(render => render(g,from,to,choices));
      const ctx = route.image.getContext("2d");
      highlight = i => {
        ctx.clearRect(0,0,1800,1000);
        routeArrows(ctx,g,from,to);
        pointer(ctx,i);
        route.needsUpdate = true;
        invalidate();
      };
      highlight(null);
    }
    function zoom(id) {
      const point = centers[id];
      kit.view(point ? {x:point[0]/100-9,z:point[1]/100-5} : null);
    }
    return {canvas:kit.canvas,north,dispose:kit.dispose,update,zoom,flat,strike(changes,...how) {
      const ctx = route.image.getContext("2d");
      ctx.clearRect(0,0,1800,1000);
      if (changes) strike(ctx,changes,...how);
      route.needsUpdate = true;
      invalidate();
    },highlight:i => highlight(i)};
  }
}

// A sample position, independent of the match RNG and saved games.
function islesPreview() {
  const map = islesMap(strategyPreferences(4));
  if (map === "world" || map === "routes") return null;
  const rules = GamesBoardIsles.on(map);
  const board = islesTable(["#28c6bc","#f27059","#ab84e9","#f2bd48"],null,null,map,true);
  board.update({
    owners:rules.territories.map(t => (t.continent + (t.id%4 === 2 ? 1 : 0)) % 4),
    armies:rules.territories.map(t => 1 + (t.id*7 % 5)),
  },null,null,[],[],null);
  board.canvas.className = "preview-atlas";
  if (map === "orbit") board.canvas.dataset.tint = "#42285e";
  board.canvas.onclick = null;
  return board.canvas;
}
