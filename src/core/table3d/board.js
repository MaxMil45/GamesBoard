// The game supplies artwork, space data, player colours and selection behaviour.
// Positions, camera, props and animation never enter the game's save payload.
GamesBoardTable.createBoard = function (options) {
  const DIE = options.diceScale || 1;
  const kit = GamesBoardTable.createScene(options.onLost, options.framing);
  if (!kit) return null;
  try {
    return build(kit);
  } catch (error) {
    kit.dispose();
    throw error;
  }

  function clothAndWood({ scene, box, disc, decal, print }, S) {
    const stud = S / 2 + .16;
    const cloth = print(512, 512, ctx => {
      ctx.fillStyle = "#174a46";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < kit.grain(90000); i++) {
        ctx.fillStyle = i % 2 ? "#a2c6ad14" : "#001f2390";
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.6, 1);
      }
    });
    cloth.map.wrapS = cloth.map.wrapT = TableThree.RepeatWrapping;
    cloth.map.repeat.set(64, 64);
    decal(scene, cloth, 240, 240, 0, -.52, 0);
    const wood = print(1024, 1024, ctx => {
      ctx.fillStyle = "#86401f";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < kit.grain(3000); i++) {
        const y = Math.random() * 1024;
        ctx.strokeStyle = i % 2 ? "#ffcc7222" : "#36170b40";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(360, y + Math.sin(y / 50) * 20, 620, y - 14, 1024, y);
        ctx.stroke();
      }
    });
    box(scene, "#46251d", S + .6, .4, S + .6, 0, -.32, 0, .14);
    box(scene, "#db9a43", S + .55, .07, S + .55, 0, -.22, 0, .03);
    box(scene, wood, S + .58, .2, S + .58, 0, -.1, 0, .09);
    box(scene, "#e4ad55", S + .18, .04, S + .18, 0, 0, 0, .02);
    for (const x of [-stud, stud]) for (const z of [-stud, stud]) {
      disc(scene, "#f6cb71", .065, .028, x, .01, z, .05);
    }
  }
  function build({ scene, disc, group, decal, animate, view }) {
    const S = options.size || 10.8;
    // A game may set its board down somewhere of its own (options.surround) instead of on cloth and wood.
    if (options.surround) kit.later(() => options.surround(kit, S / 2 + .3));
    else clothAndWood(kit, S);
    decal(scene, options.surface(kit), S + .09, S + .09, 0, .025, 0);
    const points = options.points;
    const tiles = points.map((point, i) => options.tile(kit, point, i));
    const tokens = options.colors.map((color, i) => {
      const piece = group(scene);
      if (options.token) return { piece, ring:options.token(kit, piece, color, i) };
      disc(piece, "#102635", .19, .065, 0, .032, 0);
      disc(piece, color, .18, .24, 0, .18, 0, .1);
      disc(piece, "#ffe3a5", .125, .05, 0, .32, 0);
      disc(piece, color, .14, .12, 0, .4, 0, .1);
      const ring = disc(piece, "#ffc23d", .22, .035, 0, .05, 0);
      return { piece, ring };
    });
    const dice = makeDice(kit);
    const props = options.decorate(kit);
    // Close-up roughly doubles the spaces on screen; the dice framing shows the roll and the piece together.
    const CLOSE = options.closeZoom || 2.1, DICE = 1.35;
    // options.follow(point) may aim a close view and turn it ({ point, yaw, elevation }) for each space.
    const follow = options.follow || (point => ({ point }));
    // options.heading(point) turns a piece to face its way round. options.pace() slows (> 1) or speeds up play.
    const face = (piece, point) => { if (options.heading) piece.rotation.y = options.heading(point); };
    let close = !!options.close, focus, angles = {};
    function closeUp(point, zoom = CLOSE) {
      const { point:to = point, ...turn } = point ? follow(point) : {};
      if (point) angles = turn;
      view(point ? to : null, zoom, turn);
    }
    function preset(zoom) {
      close = zoom;
      closeUp(close ? focus : null);
    }
    function update({ spaces, positions, active, highlight, values }) {
      tiles.forEach((render, i) => render(spaces[i], highlight === i));
      tokens.forEach(({ piece, ring }, i) => {
        piece.visible = positions[i] >= 0;
        if (!piece.visible) return;
        ring.visible = i === active;
        piece.scale.setScalar(i === active ? 1.12 : .94);
        const { x,z } = options.tokenPoint(points[positions[i]], i, positions);
        face(piece, points[positions[i]]);
        piece.position.set(x, .04, z);
      });
      focus = points[highlight];
      dice(values, 0);
      if (close) preset(true);
      kit.invalidate();
    }

    // Drive the complete roll, path and draw from a single clock. Slow frames
    // can skip ahead without allowing a hop to overtake a tumbling die.
    function play(events, active, done) {
      const piece = tokens[active].piece;
      const path = [], pace = options.pace?.() || 1;
      const ROLL = 950 * pace, READ = 420 * pace, HOP = 165 * pace, CARD = (options.cardTime || 2700) * pace;
      const tell = (event, ms) => options.onEvent?.(event, ms);
      let start = 0, from = piece.position.clone(), landed = null;
      for (const event of events) {
        if (event.dice) {
          dice(event.dice, ROLL);
          const origin = from;
          // Look at the dice first, long enough to read them, then pick the piece up again.
          const spot = options.diceView ? { x:0, z:2.36 * DIE } : { x:origin.x / 2, z:(origin.z + 2.36 * DIE) / 2 };
          path.push({ start, run:() => {
            tell(event, ROLL);
            view(spot, options.diceView || DICE, options.diceView ? { yaw:angles.yaw ?? 0, elevation:1.05 } : angles);
          } });
          start += ROLL + READ;
        } else if (event.deck) {
          const flip = props.flip(event);
          path.push({ start, run:() => {
            tell(event, CARD);
            if (props.cardView) view(props.cardView(event), options.diceView || DICE, { yaw:0, elevation:1.05 });
          } });
          path.push({ start, duration:CARD, tick:flip });
          start += CARD;
        } else {
          const to = options.tokenPoint(points[event.hop]), origin = from, space = points[event.hop];
          // The camera rides along with the piece so the spaces it crosses read large on a TV.
          path.push({ start, run:() => {
            tell(event, HOP);
            face(piece, space);
            closeUp(space);
          } });
          landed = space;
          path.push({ start, duration:HOP, tick:t => piece.position.set(
            origin.x + (to.x - origin.x) * t, .04 + (options.hopHeight || .33) * Math.sin(Math.PI * t),
            origin.z + (to.z - origin.z) * t) });
          from = to;
          start += HOP;
        }
      }
      const fired = new Set();
      animate(piece, start, t => {
        for (const part of path) {
          if (t * start < part.start) break;
          if (part.run) {
            if (!fired.has(part)) {
              fired.add(part);
              part.run();
            }
          } else part.tick(Math.min(1, (t * start - part.start) / part.duration));
        }
        if (t === 1) {
          // Settle on the viewer's choice: close up where the piece stopped, or the whole board.
          if (landed || path.some(part => part.run)) closeUp(close ? landed || focus : null);
          done();
        }
      });
    }
    if (close) closeUp(points[0]);
    return { canvas:kit.canvas, paint:kit.paint, dispose:kit.dispose, cameraState:kit.cameraState, points, follow, preset, update, play };
  }

  // options.diceScale sizes the dice and their spot in the centre for a larger board.
  function makeDice({ scene, group, box, print, animate, pickable }) {
    const { body = "#fff6d7", pips = "#193341", one = "#bd3625", ...finish } = options.dice || {};
    const faces = [3, 4, 1, 6, 2, 5].map(n => print(128, 128, ctx => {
      ctx.fillStyle = body;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = n === 1 ? one : pips;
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
    })).map(face => Object.assign(face, finish));
    const dice = [-1, 1].map(sign => {
      const pivot = group(scene, sign * .53 * DIE, .465 * DIE, (2.36 + sign * .1) * DIE);
      pivot.scale.setScalar(DIE);
      pivot.rotation.y = sign * .32;
      const die = box(pivot, faces, .84, .84, .84, 0, 0, 0, .12);
      pickable(die, () => options.onDice?.());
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

};
