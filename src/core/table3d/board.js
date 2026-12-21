// The game supplies artwork, space data, player colours and selection behaviour.
// Positions, camera, props and animation never enter the game's save payload.
GamesBoardTable.createBoard = function (options) {
  const kit = GamesBoardTable.createScene(options.onLost);
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function build({ scene, box, disc, group, decal, print, animate, pickable, view }) {
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#174a46";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90000; i++) {
        ctx.fillStyle = i % 2 ? "#a2c6ad14" : "#001f2390";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = TableThree.RepeatWrapping;
    cloth.map.repeat.set(24, 24);
    decal(scene, cloth, 90, 90, 0, -.52, 0);
    const wood = print(1024, 1024, ctx => {
      ctx.fillStyle = "#86401f";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 3000; i++) {
        const y = Math.random() * 1024;
        ctx.strokeStyle = i % 2 ? "#ffcc7222" : "#36170b40";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(360, y + Math.sin(y / 50) * 20, 620, y - 14, 1024, y);
        ctx.stroke();
      }
    });
    box(scene, "#46251d", 11.4, .4, 11.4, 0, -.32, 0, .14);
    box(scene, "#db9a43", 11.35, .07, 11.35, 0, -.22, 0, .03);
    box(scene, wood, 11.38, .2, 11.38, 0, -.1, 0, .09);
    box(scene, "#e4ad55", 10.98, .04, 10.98, 0, 0, 0, .02);
    decal(scene, options.surface(kit), 10.89, 10.89, 0, .025, 0);
    for (const x of [-5.56, 5.56]) for (const z of [-5.56, 5.56]) {
      disc(scene, "#f6cb71", .065, .028, x, .01, z, .05);
    }
    options.decorate?.(kit);
    const points = GamesBoardTable.squarePerimeter(options.spaces.length);
    const spaces = points.map(({ x, z }, i) => {
      const tile = group(scene, x, .03, z);
      const edge = box(tile, "#b28b58", 2.26, .17, 1.9, 0, .085, 0, .08);
      box(tile, "#f9e8ba", 2.19, .12, 1.83, 0, .17, 0, .055);
      const face = decal(tile, options.face(kit, options.spaces[i], i), 2.1, 1.74, 0, .232, 0);
      const marker = disc(tile, "#ffffff", .21, .13, -.84, .3, -.66, .19);
      disc(marker, "#ffe4a1", .106, .012, 0, .069, 0);
      const building = group(tile, .71, .24, -.49);
      options.building?.(kit, building);
      const bond = box(tile, "#b84228", .47, .07, .12, -.84, .39, -.66, .03);
      bond.rotation.y = -.6;
      pickable(edge, () => options.onPick(i));
      pickable(face, () => options.onPick(i));
      return { edge, tile, marker, building, bond };
    });
    const tokens = options.colors.map(color => {
      const piece = group(scene);
      disc(piece, "#102635", .245, .09, 0, .045, 0);
      disc(piece, color, .21, .22, 0, .2, 0, .14);
      disc(piece, "#fff4d9", .14, .08, 0, .35, 0, .116);
      disc(piece, color, .116, .11, 0, .445, 0, .08);
      const ring = disc(piece, "#ffc23d", .285, .052, 0, .05, 0);
      return { piece, ring };
    });
    function tokenPoint(index, team) {
      const { x, z, side } = points[index];
      const offset = (team - (tokens.length - 1) / 2) * .64;
      // Shift the whole group away from adjacent tiles near the corners.
      const limit = 2.68 - (tokens.length - 1) * .32;
      const along = Math.max(-limit, Math.min(limit, side % 2 ? z : x)) + offset;
      return side % 2 ? { x: Math.sign(x) * 2.72, z: along }
        : { x: along, z: Math.sign(z) * 2.81 };
    }

    const dice = makeDice(kit);
    const props = makeProps(kit);
    let last, close = false;
    function preset(focus) {
      close = focus;
      view(close ? tokenPoint(last.positions[last.active], last.active) : null);
    }
    function update({ spaces: data, positions, active, highlight }) {
      spaces.forEach(({ tile, marker, building, bond, edge }, i) => {
        const space = data[i];
        const current = highlight === i;
        tile.position.y = current ? .18 : .03;
        edge.material = kit.paint(current ? "#ffb000" : "#b28b58");
        marker.visible = space.owner >= 0;
        if (marker.visible) marker.material = kit.paint(options.colors[space.owner]);
        building.visible = !!space.upgraded;
        bond.visible = !!space.bond;
      });
      tokens.forEach(({ piece, ring }, i) => {
        ring.visible = i === active;
        piece.scale.setScalar(i === active ? 1.22 : 1);
        if (last?.positions[i] === positions[i]) return;
        const from = piece.position.clone(), to = tokenPoint(positions[i], i);
        animate(piece, last ? 450 + i * 65 : 0, t => {
          piece.position.set(from.x + (to.x - from.x) * t,
            .04 + Math.sin(Math.PI * t) * .8, from.z + (to.z - from.z) * t);
        });
      });
      if (last && last.highlight !== highlight) props();
      last = { positions, active, highlight };
      if (close) preset(true);
      kit.invalidate();
    }
    return { canvas: kit.canvas, dispose: kit.dispose, preset, update, roll: dice };
  }

  function makeDice({ scene, group, box, print, animate, pickable }) {
    const faces = [3, 4, 1, 6, 2, 5].map(n => print(128, 128, ctx => {
      ctx.fillStyle = "#fff6d7";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = n === 1 ? "#bd3625" : "#193341";
      function pip(x, y) {
        ctx.beginPath();
        ctx.arc(64 + x * 33, 64 + y * 33, n === 1 ? 16 : 10, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (n % 2) pip(0, 0);
      for (const sign of [1, -1]) {
        if (n >= 2) pip(sign, sign);
        if (n >= 4) pip(sign, -sign);
        if (n === 6) pip(sign, 0);
      }
    }));
    const dice = [-1, 1].map(sign => {
      const pivot = group(scene, -7.05 + sign * .52, -.09, 1.6 + sign * .33);
      pivot.rotation.y = sign * .32;
      const die = box(pivot, faces, .84, .84, .84, 0, 0, 0, .12);
      pickable(die, () => options.onDice?.(roll));
      return die;
    });
    // Box faces are +X, -X, +Y, -Y, +Z, -Z. Turn the supplied face upwards.
    function roll(values, duration = 900) {
      dice.forEach((die, i) => {
        const [x, z] = [[0,0],[-1,0],[0,1],[0,-1],[1,0],[2,0]][values[i] - 1];
        const start = die.rotation.clone();
        animate(die, duration, t => {
          const k = 1 - (1 - t) ** 2;
          const spin = (i ? -4 : 4) * Math.PI;
          die.rotation.set(start.x * (1 - k) + (x * Math.PI / 2 + spin) * k,
            0, start.z * (1 - k) + (z * Math.PI / 2 - spin / 2) * k);
          die.position.y = 1.6 * Math.abs(Math.sin(2.8 * Math.PI * t)) * (1 - t);
          die.position.z = (i ? 1 : -1) * .42 * Math.sin(Math.PI * t);
          if (t === 1) die.rotation.set(x * Math.PI / 2, 0, z * Math.PI / 2);
        });
      });
    }
    roll([5, 2], 0);
    return roll;
  }

  function makeProps({ scene, box, group, disc, decal, print, animate }) {
    const deck = group(scene, -7.45, -.52, -.96);
    deck.rotation.y = -.29;
    box(deck, "#efcf96", 1.38, .32, 1.93, 0, .16, 0, .05);
    const card = group(deck, 0, .36, 0);
    box(card, "#fff0cc", 1.38, .07, 1.93, 0, 0, 0, .03);
    decal(card, print(256, 360, ctx => {
      ctx.fillStyle = "#1a3c53";
      ctx.fillRect(0, 0, 256, 360);
      ctx.strokeStyle = ctx.fillStyle = "#f2c371";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 236, 340);
      ctx.translate(128, 180);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8);
        ctx.fillRect(-2, 51, 4, i % 2 ? 42 : 22);
      }
      ctx.font = "92px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("✦", 0, 31);
    }), 1.29, 1.83, 0, .037, 0);
    const coins = [];
    for (const [x, z, n] of [[-6.18, -.16, 5], [-6.94, .39, 3], [-6.15, .6, 1]]) {
      const stack = group(scene, x, -.52, z);
      coins.push(stack);
      for (let i = 0; i < n; i++) {
        disc(stack, i % 2 ? "#e49724" : "#ffc14c", .35, .087, 0, .05 + i * .09, 0, .335);
      }
      disc(stack, "#ffdb73", .26, .014, 0, .01 + n * .09, 0);
    }
    return () => animate(deck, 650, t => {
      card.position.y = .36 + .88 * Math.sin(Math.PI * t);
      card.rotation.y = .32 * Math.sin(Math.PI * t);
      coins.forEach((stack, i) => {
        const phase = Math.max(0, Math.min(1, t * 1.5 - i * .25));
        stack.position.y = -.52 + .44 * Math.sin(Math.PI * phase);
      });
    });
  }
};
