// The finest still picture a table draws: a 4K screen's worth.
const MOST_PIXELS = 3840 * 2160;
// A TV's browser draws its pages at 1080p whatever the panel, so its tables never draw more than that.
const TV_PIXELS = 1920 * 1080;
// One canvas per play surface. Render only when input, textures or tweens change.
GamesBoardTable.createScene = function (onLost, framing = {}) {
  // Every game answers null with its flat board.
  if (GamesBoardQuality.flat()) return null;
  const T = TableThree, tv = GamesBoardQuality.tv();
  // With "Close-up view" on, a game frames its table closer (framing.big) between slimmer panels: see big-board.css.
  if (framing.big && document.body.classList.contains("big-board") && innerWidth > innerHeight * 4 / 3) framing = { ...framing, ...framing.big };
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, alpha: !!framing.alpha });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  // Reading the shaders' logs makes the browser wait for each one. They are only of use when changing three.js.
  renderer.debug.checkShaderErrors = false;
  // A transparent scene lets the page behind show through, e.g. a painted sky.
  if (framing.alpha) renderer.setClearColor(0x000000, 0);
  const quality = GamesBoardQuality.setting();
  // Low graphics draws less. Only the low-power setting also stops things moving.
  const lowPower = document.body.classList.contains("low-power");
  const low = lowPower || quality === "Low";
  // The room's reflections take a moment to prepare. On a TV a stage that comes up in mid-game goes without.
  const matte = low || tv && !!framing.alpha;
  const standard = !low && quality === "Standard";
  const base = low || tv ? 1 : Math.min(devicePixelRatio, 1.6);
  let sharpness = base, drawn = base;
  renderer.setPixelRatio(sharpness);
  renderer.shadowMap.enabled = true;
  // Shadows only change when a piece or the light moves, so turning the camera reuses the last ones.
  renderer.shadowMap.autoUpdate = false;
  let shadowsStale = true;
  renderer.shadowMap.type = tv ? 1 : T.PCFSoftShadowMap;   // 1 is the plain filter, which reads the map a quarter as often
  const scene = new T.Scene();
  // A long lens: enough perspective for depth, little enough that the far spaces stay readable.
  const LENS = Math.tan((framing.fov || 26) * Math.PI / 360);
  const camera = new T.PerspectiveCamera(framing.fov || 26, 1, 1, 200);
  // Half the width and height, in table units, of what the camera frames at zoom 1.
  const frameHalf = { x:10, y:5 };
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = framing.mood?.exposure || 1.06;
  // Soft reflections of a lit room give paint, brass and lacquer their sheen.
  let room;
  if (!matte) {
    const maker = new T.PMREMGenerator(renderer), env = new T.RoomEnvironment();
    room = maker.fromScene(env, .04);
    env.dispose();
    maker.dispose();
    scene.environment = room.texture;
    scene.environmentIntensity = framing.mood?.room ?? .42;
  }
  // The table fades into the dark of the room instead of ending at a line.
  if (!framing.alpha) {
    scene.background = new T.Color(framing.haze || "#0c1f24");
    scene.fog = { isFog:true, name:"", color:scene.background, near:60, far:140 };
  }
  // A game sets its time of day with framing.mood: { sun, power, sky, ground, fill, room, exposure, height }.
  // height is how high the sun stands over a wide board; a low one throws long shadows.
  const sun = new T.DirectionalLight(framing.mood?.sun || 0xffdcae, framing.mood?.power || 2.7);
  sun.position.set(-6, 12, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low || tv ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: .5, far: 34 });
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.00018;
  sun.shadow.radius = 3;
  // On a board wider than the shadow map (framing.bounds) the light travels with the camera,
  // so shadows reach every edge and stay crisp close up.
  let lit = "";
  function followLight() {
    if (!framing.bounds) return;
    const reach = Math.min(1.5 * framing.bounds, Math.max(6, .75 * Math.hypot(frameHalf.x, frameHalf.y) / zoom * 1.5));
    const x = Math.round(target.x * 2) / 2, z = Math.round(target.z * 2) / 2, spot = [x, z, reach.toFixed(3)].join();
    if (spot === lit) return;
    lit = spot;
    shadowsStale = true;
    sun.position.set(x - 12, framing.mood?.height || 24, z + 10);
    sun.target.position.set(x, 0, z);
    Object.assign(sun.shadow.camera, { left:-reach, right:reach, top:reach, bottom:-reach, far:72 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .0011 * reach;
  }
  scene.add(sun, sun.target, new T.HemisphereLight(framing.mood?.sky || 0xfff4e2, framing.mood?.ground || 0x8fa6c8, (framing.mood?.fill || 1.15) * (matte ? 1.6 : 1)));

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const reducedMotion = () => motion.matches || document.body.classList.contains("reduced-motion");
  const tweens = new Map();
  let frame, disposed = false;
  // A TV or an old laptop may not keep up at full sharpness. While something moves, count slow frames
  // and trade resolution for smoothness. Choosing High or Standard graphics in settings turns this off.
  const pinned = quality === "High" || standard;
  // At its lowest, a table that still crawls asks for the next level down: the TV level for the next table,
  // and from there the flat board at once.
  let lastFrame = 0, slow = 0, crawl = 0;
  const SOFTEST = tv ? .67 : .6, SLOW = tv ? 42 : 34;
  function pacing(now) {
    const gap = now - lastFrame;
    // Longer than that, and the TV was asleep.
    if (pinned || gap > 8000) return;
    // A very slow frame counts for more, or a table at three frames a second would take a minute to give in.
    slow = Math.max(0, slow + (gap > SLOW ? Math.min(5, gap / SLOW) : -.5));
    if (sharpness <= SOFTEST) {
      crawl = Math.max(0, crawl + (gap > 70 ? Math.min(6, gap / 70) : -1));
      if (crawl < 24) return;
      crawl = 0;
      if (GamesBoardQuality.struggle(tv)) giveUp();
      return;
    }
    if (slow < 14) return;
    slow = 0;
    sharpness = Math.max(SOFTEST, sharpness * .78);
  }
  // Fade out, then let the game carry on with the same match on its flat board.
  function giveUp() {
    canvas.style.transition = "opacity .35s";
    canvas.style.opacity = "0";
    setTimeout(() => { if (!disposed) onLost(); }, 360);
  }
  // Most of a board game is a still picture. Once the table settles it is drawn once more in finer detail,
  // so words read clearly from the sofa. A machine that struggled only gets its normal sharpness back.
  let settling = 0, roaming = 0;
  function maxRatio() {
    const pixels = canvas.clientWidth * canvas.clientHeight;
    return pixels ? Math.sqrt((tv ? TV_PIXELS : MOST_PIXELS) / pixels) : 2;
  }
  function resolution(ratio) {
    if (Math.abs(ratio - drawn) < .01) return;
    drawn = ratio;
    renderer.setPixelRatio(ratio);
  }
  function settle() {
    if (disposed || tweens.size || frame || !canvas.clientWidth || !canvas.clientHeight) return;
    const cap = maxRatio(), steady = Math.min(base, cap);
    const fine = tv || sharpness < base ? steady : Math.min(2, steady * 1.5, cap);
    if (Math.abs(fine - drawn) < .01) return;
    resolution(fine);
    draw();
  }
  // While something moves on a TV its shadow catches up every third frame. That saves drawing the table twice.
  let behind = 0;
  // Life on the table that goes on between moves, such as people walking about: `ambient(now)` puts everyone in
  // place. It only fills in the meshes from troop(), so it costs one drawing of the table and no new shadows.
  // It runs at a gentle rate, slows down on a screen that finds it hard, and there stops altogether: the people
  // then stand where they are and move only when the table does.
  let ambient = null, ambling = 0, breather = 0, stuck = 0, ambled = 0, ticked = 0, tired = false, strain = 0, rest = tv || low ? 66 : 33, stillAt = 0;
  // Time spent in the background is not the drawing's fault.
  const away = () => { ticked = 0; };
  document.addEventListener("visibilitychange", away);
  const wander = () => !tired && !lowPower && !reducedMotion();
  function amble(now) {
    ambling = 0;
    if (disposed || !canvas.isConnected || !ambient || !wander()) return;
    if (!now) return void (ambling = requestAnimationFrame(amble));
    // How long the last drawing held up the page.
    if (ticked && ambled === ticked) {
      const gap = now - ticked, limit = tv ? 60 : 45;
      // Without a graphics chip one drawing can take seconds. Let the page catch up, then try once more.
      if (gap > 400) {
        ticked = strain = 0;
        tired = ++stuck > 1.5;
        if (tired) return;
        ambling = -1;
        breather = setTimeout(amble, 5000, 0);
        return;
      }
      // A single hiccup is forgotten after a few smooth seconds.
      stuck = Math.max(0, stuck - .01);
      strain = Math.max(0, strain + (gap > limit ? Math.min(5, gap / limit) : -.5));
      if (strain > 12) {
        strain = 0;
        rest *= 1.6;
        tired = rest > 120;
      }
    }
    ticked = now;
    if (!tweens.size && !frame && now - ambled > rest - 8 && canvas.clientWidth && warmth === "warm") {
      ambled = now;
      draw();
    }
    ambling = requestAnimationFrame(amble);
  }
  // The same figure in many places, moved by the game itself. Give it to amble() to keep it moving.
  const troops = [];
  function troop(shape, material, most) {
    const many = new (crowdClass())(shape, material, Math.max(1, most));
    Object.assign(many, { castShadow:false, receiveShadow:false, frustumCulled:false, count:0 });
    scene.add(many);
    troops.push(many);
    return many;
  }
  function draw() {
    if (ambient) {
      // Those who stand still do so from the moment they stopped.
      if (wander() || !stillAt) stillAt = performance.now();
      ambient(stillAt, wander());
    }
    if (changed) gather();
    else scene.updateMatrixWorld();
    const now = shadowsStale && !(tv && tweens.size && behind++ % 3);
    renderer.shadowMap.needsUpdate = now;
    if (now) shadowsStale = false;
    renderer.render(scene, camera);
  }
  // Many pieces share a shape: spaces, chips, houses, windows. Whenever the table changes, every shape used three
  // times or more is drawn once for all its places, each in its own colour. The pieces themselves stay where they
  // are, out of the camera's sight on layer 1, so games move, hide, recolour and point at them as before.
  scene.matrixWorldAutoUpdate = false;
  const UNSEEN = 1, crowds = new Map();
  let changed = true, Crowd, white;
  // The bundle has no name for this class, but its lit room is built with one.
  function crowdClass() {
    if (!Crowd) new T.RoomEnvironment().traverse(obj => { if (obj.isInstancedMesh) Crowd = obj.constructor; });
    return Crowd;
  }
  function gather() {
    changed = false;
    scene.updateMatrixWorld();
    const flat = new Set(paints.values()), found = new Map();
    (function look(obj) {
      if (!obj.visible) return;
      if (obj.isMesh && !obj.isInstancedMesh && obj.geometry !== nothing && !Array.isArray(obj.material) && !obj.material.transparent) {
        const key = obj.geometry.uuid + (flat.has(obj.material) ? "" : obj.material.uuid) + obj.castShadow + obj.receiveShadow;
        if (!found.has(key)) found.set(key, []);
        found.get(key).push(obj);
      }
      for (const child of obj.children) look(child);
    })(scene);
    for (const [key, list] of found) {
      const many = list.length > 2;
      for (const obj of list) obj.layers.set(many ? UNSEEN : 0);
      if (!many) continue;
      const { geometry, material, castShadow, receiveShadow } = list[0], tinted = flat.has(material);
      let crowd = crowds.get(key);
      if (!crowd || crowd.instanceMatrix.count < list.length) {
        if (crowd) {
          crowd.removeFromParent();
          crowd.dispose();
          if (!tinted) crowd.material.dispose();
        }
        white ||= new T.MeshStandardMaterial({ roughness:.66 });
        crowd = new (crowdClass())(geometry, tinted ? white : material.clone(), list.length + 4);
        Object.assign(crowd, { castShadow, receiveShadow, frustumCulled:false });
        scene.add(crowd);
        crowds.set(key, crowd);
      }
      list.forEach((obj, i) => {
        crowd.setMatrixAt(i, obj.matrixWorld);
        if (tinted) crowd.setColorAt(i, obj.material.color);
      });
      if (!tinted) {
        crowd.material.color.copy(material.color);
        crowd.material.emissiveIntensity = material.emissiveIntensity;
      }
      crowd.count = list.length;
      crowd.instanceMatrix.needsUpdate = true;
      if (tinted) crowd.instanceColor.needsUpdate = true;
    }
    for (const [key, crowd] of crowds) crowd.visible = found.get(key)?.length > 2;
  }
  // Setting the table out. Painting sheets, building scenery and preparing the graphics chip take a moment, so
  // they run in short steps and the page keeps answering the remote. The table then fades in, complete.
  // A job may be a generator, which can pause wherever it says yield.
  const jobs = [];
  let warmth = "cold", notice = 0;
  function later(work) {
    if (warmth === "warm") {
      const steps = work();
      if (steps?.next) for (const _ of steps);
    } else jobs.push(work);
  }
  function warm() {
    if (disposed) return;
    const until = performance.now() + 12;
    while (jobs.length && performance.now() < until) {
      if (jobs[0].next) {
        if (jobs[0].next().done) jobs.shift();
      } else {
        const steps = jobs.shift()();
        if (steps?.next) jobs.unshift(steps);
      }
    }
    if (jobs.length) return void setTimeout(warm);
    const ready = () => {
      if (disposed) return;
      warmth = "warm";
      lastFrame = 0;
      clearTimeout(notice);
      if (notice === "shown") GamesBoardLoader.note("");
      delete canvas.dataset.warming;
      canvas.style.opacity = "1";
      // Whatever began to move meanwhile starts now, when people can see it.
      for (const tween of tweens.values()) tween.start = performance.now();
      request();
    };
    // Pictures go to the graphics chip one at a time as well.
    const pictures = new Set();
    scene.traverse(obj => {
      for (const mat of [obj.material || []].flat()) for (const map of [mat.map, mat.emissiveMap]) if (map) pictures.add(map);
    });
    const send = () => {
      if (disposed) return;
      const until = performance.now() + 12;
      for (const map of pictures) {
        renderer.initTexture(map);
        pictures.delete(map);
        if (performance.now() > until) return void setTimeout(send);
      }
      ready();
    };
    gather();
    const shaders = renderer.compile(scene, camera);
    (function wait() {
      if (disposed) return;
      shaders.forEach(mat => { if (renderer.properties.get(mat).currentProgram?.isReady() !== false) shaders.delete(mat); });
      if (shaders.size) setTimeout(wait, 10);
      else send();
    })();
  }
  function request() {
    if (disposed || frame) return;
    if (warmth === "warm") {
      frame = requestAnimationFrame(render);
      return;
    }
    if (warmth === "warming") return;
    warmth = "warming";
    canvas.dataset.warming = "";
    canvas.style.opacity = "0";
    canvas.style.transition = "opacity .3s";
    if (!framing.fixed && !framing.alpha) notice = setTimeout(() => {
      notice = "shown";
      GamesBoardLoader.note("Setting out the table…");
    }, 700);
    setTimeout(warm);
  }
  function stop() {
    tweens.clear();
    clearTimeout(settling);
    cancelAnimationFrame(frame);
    frame = 0;
  }
  // Games call this after changing what is on the table. Moving only the camera uses request().
  function invalidate() {
    shadowsStale = changed = true;
    request();
  }
  function render(now) {
    frame = 0;
    if (disposed || !canvas.isConnected) {
      lastFrame = 0;
      return;
    }
    if (tweens.size && lastFrame) pacing(now);
    for (const [key, { start, duration, update }] of tweens) {
      const progress = reducedMotion() ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
      update(progress);
      if (key !== camera && key !== shaking) shadowsStale = changed = true;
      if (progress === 1) tweens.delete(key);
    }
    // Drop to the lighter resolution only while something moves, never for a single change.
    if (tweens.size || now - roaming < 120) resolution(Math.min(sharpness, maxRatio()));
    draw();
    if (tweens.size && canvas.isConnected) {
      lastFrame = now;
      request();
    } else lastFrame = 0;
    if (!low && !standard && canvas.isConnected) {
      clearTimeout(settling);
      settling = setTimeout(settle, 220);
    }
    if (ambient && !ambling && wander()) {
      ticked = 0;
      ambling = requestAnimationFrame(amble);
    }
  }
  // A knock to the table: the camera jolts and comes to rest. Strength is in table units.
  const shaking = {};
  function shake(strength = .12, duration = 420) {
    if (lowPower || reducedMotion()) return;
    animate(shaking, duration, t => {
      position(false);
      const reach = strength * (1 - t) ** 2;
      camera.position.x += reach * Math.sin(t * 47);
      camera.position.y += reach * Math.cos(t * 39);
    });
  }
  function animate(key, duration, update) {
    if (!duration || lowPower || reducedMotion()) {
      tweens.delete(key);
      update(1);
    } else {
      // The wait for the first frame counts as well: the slowest screens have no second one.
      lastFrame ||= performance.now();
      tweens.set(key, { start: performance.now(), duration, update });
    }
    if (key === camera || key === shaking) request();
    else invalidate();
  }

  // Small primitives and painted top faces are shared by game-specific models. Boxes and discs of the
  // same size share one shape on the graphics chip, so they must not be edited after they are made.
  const shapes = new Map();
  function shared(key, make) {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
  }
  const paints = new Map();
  function paint(color) {
    if (typeof color !== "string") return color;
    if (!paints.has(color)) paints.set(color, new T.MeshStandardMaterial({ color, roughness: .66 }));
    return paints.get(color);
  }
  function add(parent, obj, x, y, z) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    return add(parent, new T.Group(), x, y, z);
  }
  function mesh(parent, shape, color, x, y, z) {
    const obj = new T.Mesh(shape, paint(color));
    obj.castShadow = obj.receiveShadow = true;
    return add(parent, obj, x, y, z);
  }
  function box(parent, color, w, h, d, x, y, z, bevel = 0) {
    return mesh(parent, shared("box" + [w, h, d, bevel], () => bevel ? new T.RoundedBoxGeometry(w, h, d, tv ? 1 : 2, bevel) : new T.BoxGeometry(w, h, d)), color, x, y, z);
  }
  function disc(parent, color, r, h, x, y, z, top = r, sides = 32) {
    return mesh(parent, shared("disc" + [top, r, h, sides], () => new T.CylinderGeometry(top, r, h, sides)), color, x, y, z);
  }
  // The canvas is given back as soon as the graphics chip has its copy, which halves a table's memory.
  // Set `live` for a sheet that is painted again later, unless it does so through `refresh`.
  // A TV gets smaller sheets: `tv` is their share of the full size.
  const sheets = new Set();
  // `now` paints at once, for a sheet whose random pattern others follow on from.
  function print(width, height, draw, { live = draw.length > 1, now = live, tv:share = Math.max(width, height) >= 1000 ? .6 : Math.max(width, height) > 256 ? .75 : 1 } = {}) {
    const sheet = document.createElement("canvas"), k = tv ? share : 1;
    sheet.width = Math.round(width * k);
    sheet.height = Math.round(height * k);
    const texture = new T.CanvasTexture(sheet), pen = sheet.getContext("2d");
    if (k !== 1) pen.scale(k, k);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(tv ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    if (live) sheets.add(sheet);
    else texture.onUpdate = () => { sheet.width = sheet.height = 1; };
    const paintIt = () => draw(pen, () => {
      texture.needsUpdate = true;
      invalidate();
    });
    if (!now) later(paintIt);
    else {
      const steps = paintIt();
      if (steps?.next) for (const _ of steps);
    }
    return new T.MeshStandardMaterial({ map: texture, roughness: .87 });
  }
  function decal(parent, material, w, d, x, y, z) {
    const face = mesh(parent, new T.PlaneGeometry(w, d), material, x, y, z);
    face.rotation.x = -Math.PI / 2;
    face.castShadow = false;
    return face;
  }

  // Join shapes into one geometry, so that a detailed model costs a single draw call.
  // Each item is { shape, matrix, color } with an unplaced geometry.
  // The bundle exports only finished shapes; their base classes are the generic geometry and attribute.
  const Geometry = Object.getPrototypeOf(T.BoxGeometry), Attribute = Object.getPrototypeOf(new T.BoxGeometry().attributes.position.constructor);
  function join(items, { color = false, uv = false } = {}) {
    let points = 0, corners = 0;
    for (const { shape } of items) {
      points += shape.attributes.position.count;
      corners += shape.index ? shape.index.count : shape.attributes.position.count;
    }
    const position = new Float32Array(points * 3), normal = new Float32Array(points * 3), index = new Uint32Array(corners);
    const colors = color && new Float32Array(points * 3), uvs = uv && new Float32Array(points * 2);
    let at = 0, corner = 0;
    for (const { shape, matrix, color:tint } of items) {
      const p = shape.attributes.position.array, n = shape.attributes.normal.array, count = p.length / 3, e = matrix.elements;
      // Normals turn with the inverse transpose; the cofactors give the same direction. A mirrored part keeps its outside out.
      const c = [e[5]*e[10]-e[6]*e[9], e[6]*e[8]-e[4]*e[10], e[4]*e[9]-e[5]*e[8], e[2]*e[9]-e[1]*e[10], e[0]*e[10]-e[2]*e[8],
        e[1]*e[8]-e[0]*e[9], e[1]*e[6]-e[2]*e[5], e[2]*e[4]-e[0]*e[6], e[0]*e[5]-e[1]*e[4]];
      for (let i = 0; i < count; i++) {
        const x = p[i*3], y = p[i*3+1], z = p[i*3+2], u = n[i*3], v = n[i*3+1], w = n[i*3+2], k = (at + i) * 3;
        position[k] = e[0]*x + e[4]*y + e[8]*z + e[12];
        position[k+1] = e[1]*x + e[5]*y + e[9]*z + e[13];
        position[k+2] = e[2]*x + e[6]*y + e[10]*z + e[14];
        const a = c[0]*u + c[3]*v + c[6]*w, b = c[1]*u + c[4]*v + c[7]*w, d = c[2]*u + c[5]*v + c[8]*w, long = Math.sqrt(a*a + b*b + d*d) || 1;
        normal[k] = a / long;
        normal[k+1] = b / long;
        normal[k+2] = d / long;
        if (colors) {
          colors[k] = tint.r;
          colors[k+1] = tint.g;
          colors[k+2] = tint.b;
        }
      }
      if (uvs) uvs.set(shape.attributes.uv.array, at * 2);
      const order = shape.index?.array, total = order ? order.length : count;
      for (let i = 0; i < total; i++) index[corner++] = at + (order ? order[i] : i);
      at += count;
    }
    const whole = new Geometry();
    whole.setAttribute("position", new Attribute(position, 3));
    whole.setAttribute("normal", new Attribute(normal, 3));
    if (colors) whole.setAttribute("color", new Attribute(colors, 3));
    if (uvs) whole.setAttribute("uv", new Attribute(uvs, 2));
    whole.setIndex(new Attribute(index, 1));
    return whole;
  }

  // Bake a model's static parts into one mesh, coloured per vertex. Each part is { shape, color, x, y, z, turn }.
  let painted;
  function bake(parent, parts, material) {
    const dummy = new T.Mesh();
    painted ||= new T.MeshStandardMaterial({ vertexColors:true, roughness:.7 });
    return mesh(parent, join(parts.map(({ shape, color, x, y, z, turn }) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(...(turn || [0, 0, 0]));
      dummy.updateMatrix();
      return { shape, matrix:dummy.matrix.clone(), color:paint(color).color };
    }), { color:true }), material || painted, 0, 0, 0);
  }

  // Join everything under a group that never changes by itself: one mesh for all plain colours and one for each
  // other material. Skip anything that moves, hides or is recoloured later by listing it in `keep`.
  // A part people can point at stays, unseen, because pointing looks at shapes and not at what is drawn.
  let plain;
  function fuse(root, keep = []) {
    const kept = new Set(keep), batches = new Map(), flat = new Set(paints.values());
    root.updateMatrixWorld(true);
    const home = root.matrixWorld.clone().invert();
    (function look(obj) {
      if (kept.has(obj) || !obj.visible) return;
      for (const child of obj.children) look(child);
      if (!obj.isMesh || Array.isArray(obj.material) || obj.material.transparent) return;
      const tinted = flat.has(obj.material), key = (tinted ? "" : obj.material.uuid) + obj.castShadow + obj.receiveShadow;
      if (!batches.has(key)) batches.set(key, { tinted, like:obj, list:[] });
      batches.get(key).list.push(obj);
    })(root);
    for (const { tinted, like, list } of batches.values()) {
      if (list.length < 2) continue;
      plain ||= new T.MeshStandardMaterial({ vertexColors:true, roughness:.66 });
      const whole = mesh(root, join(list.map(obj => ({ shape:obj.geometry, matrix:home.clone().multiply(obj.matrixWorld), color:obj.material.color })),
        { color:tinted, uv:!tinted && !!like.geometry.attributes.uv }), tinted ? plain : like.material, 0, 0, 0);
      whole.castShadow = like.castShadow;
      whole.receiveShadow = like.receiveShadow;
      for (const obj of list) {
        if (obj.userData.select) obj.visible = false;
        else if (obj.children.length) {
          obj.geometry = nothing;
          obj.layers.set(UNSEEN);
        }
        else obj.removeFromParent();
      }
    }
    return root;
  }
  const nothing = new Geometry();
  nothing.setAttribute("position", new Attribute(new Float32Array(9), 3));
  nothing.setAttribute("normal", new Attribute(new Float32Array(9), 3));

  const overview = { yaw: -.115, elevation: .89, zoom: .91, ...framing };
  let { yaw, elevation, zoom } = overview;
  // Slack leaves room for the near edge of a board, which perspective draws larger.
  const fit = (width, height) => 1 / (framing.slack || 1.09) *
    Math.min(height / (framing.height || 10.5), width / (framing.width || (width / height < 1.24 ? 12 : 21.8)));
  const target = new T.Vector3();
  function position(redraw = true) {
    const away = frameHalf.y / zoom / LENS, r = away * Math.cos(elevation);
    camera.position.set(r * Math.sin(yaw), away * Math.sin(elevation), r * Math.cos(yaw)).add(target);
    camera.lookAt(target);
    camera.near = Math.max(.3, away * .1);
    camera.far = away + 190;
    if (scene.fog) Object.assign(scene.fog, framing.fixed ? { near:away * 1.12, far:away * 2.6 } : { near:away * 1.35 + 6, far:away * 2.2 + 46 });
    camera.updateProjectionMatrix();
    followLight();
    if (redraw) request();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    roaming = performance.now();
    resolution(Math.min(sharpness, maxRatio()));
    renderer.setSize(width, height, false);
    const scale = fit(width, height);
    frameHalf.x = width / (2 * scale);
    frameHalf.y = height / (2 * scale);
    camera.aspect = width / height;
    position();
  }
  // Ease to a point at `zoomTo`, or back to the overview framing when no point is given.
  // With framing.bounds (the board's half-size) a close view stays over the board, and with
  // framing.margin (the share of the width each side panel covers) its edge meets the panels.
  function clampToBoard(value, visibleHalf, edgeGap) {
    const limit = framing.bounds - visibleHalf + edgeGap;
    return limit > 0 ? Math.max(-limit, Math.min(limit, value)) : 0;
  }
  let aim = { x:0, z:0 };
  function overBoard(point, zoomTo) {
    const to = new T.Vector3(point.x, 0, point.z), { clientWidth:width, clientHeight:height } = canvas;
    if (!framing.bounds || !width) return to;
    const perUnit = fit(width, height) * zoomTo;
    to.x = clampToBoard(to.x, width / 2 / perUnit, (framing.margin || 0) * width / perUnit);
    to.z = clampToBoard(to.z, height / 2 / perUnit / Math.sin(.8), 0);
    return to;
  }
  // Glide after a moving piece: call every frame with the share of the way to close, 0 to 1.
  function track(point, zoomTo, share) {
    roaming = performance.now();
    const to = overBoard(point, zoomTo);
    tweens.delete(camera);
    aim = { x:point.x, z:point.z };
    yaw -= yaw * share;
    elevation += (.8 - elevation) * share;
    zoom += (zoomTo - zoom) * share;
    target.lerp(to, share);
    position();
  }
  // `angles` may give a close view its own { yaw, elevation }, to look across the board from any side.
  // Such a view is aimed by the caller and is not clamped to the board.
  function view(point, zoomTo = 2, angles = {}) {
    const from = target.clone(), to = point && angles.yaw === undefined ? overBoard(point, zoomTo) : new T.Vector3(point?.x || 0, 0, point?.z || 0);
    aim = { x:point?.x || 0, z:point?.z || 0 };
    const angle = yaw, height = elevation, size = zoom;
    // Turn the short way round, so following a piece round a corner swings by a quarter turn.
    const goal = point ? angles.yaw ?? 0 : overview.yaw;
    const turn = ((goal - angle) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    const tilt = point ? angles.elevation ?? .8 : overview.elevation;
    animate(camera, 420, t => {
      const k = t * t * (3 - 2 * t);
      yaw = angle + turn * k;
      elevation = height + (tilt - height) * k;
      zoom = size + ((point ? zoomTo : overview.zoom) - size) * k;
      target.lerpVectors(from, to, k);
      position(false);
    });
  }

  const picks = [], ray = new T.Raycaster();
  ray.layers.enable(UNSEEN);
  function pickable(obj, select) {
    obj.userData.select = select;
    picks.push(obj);
  }
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    ray.setFromCamera({ x: 2 * (e.clientX - r.left) / r.width - 1,
      y: 1 - 2 * (e.clientY - r.top) / r.height }, camera);
    return ray.intersectObjects(picks, false)[0]?.object;
  }
  const restCursor = framing.fixed ? "default" : "grab";
  canvas.style.cursor = restCursor;
  let drag;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    tweens.delete(camera);
    drag = { x: e.clientX, y: e.clientY, yaw, elevation };
  };
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  // A mouse can report far more often than the screen draws, so look under it once a frame.
  let hover = 0, under;
  canvas.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!drag) {
      under = e;
      hover ||= requestAnimationFrame(() => {
        hover = 0;
        if (!disposed && !drag) canvas.style.cursor = hit(under) ? "pointer" : restCursor;
      });
      return;
    }
    if (framing.fixed) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    roaming = performance.now();
    canvas.style.cursor = "grabbing";
    yaw = drag.yaw + clamp(-dx * .006, -1.45, 1.45);
    elevation = clamp(drag.elevation + dy * .005, .38, 1.52);
    position();
  };
  canvas.onpointerup = e => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved) hit(e)?.userData.select();
    drag = null;
    canvas.style.cursor = restCursor;
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onwheel = e => {
    if (e.ctrlKey || framing.fixed) return;
    e.preventDefault();
    tweens.delete(camera);
    roaming = performance.now();
    zoom = clamp(zoom * Math.exp(-e.deltaY * .001), .72, framing.maxZoom || 2.6);
    position();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", onLost);
  function dispose() {
    if (disposed) return;
    disposed = true;
    jobs.length = 0;
    clearTimeout(notice);
    if (notice === "shown") GamesBoardLoader.note("");
    observer.disconnect();
    tweens.clear();
    // Shapes joined into others are no longer in the scene, so the shared ones are freed from their own list.
    shapes.forEach(shape => shape.dispose());
    shapes.clear();
    paints.clear();
    clearTimeout(settling);
    cancelAnimationFrame(hover);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(ambling);
    clearTimeout(breather);
    document.removeEventListener("visibilitychange", away);
    ambient = null;
    for (const many of troops) many.dispose();
    canvas.removeEventListener("webglcontextlost", onLost);
    const materials = new Set();
    for (const crowd of crowds.values()) crowd.dispose();
    crowds.clear();
    scene.traverse(obj => {
      obj.geometry?.dispose();
      if (obj.material) for (const mat of [obj.material].flat()) materials.add(mat);
      if (obj.userData?.material) for (const mat of [obj.userData.material].flat()) materials.add(mat);
    });
    materials.forEach(mat => { mat.map?.dispose(); mat.emissiveMap?.dispose(); mat.dispose(); });
    for (const sheet of sheets) sheet.width = sheet.height = 1;
    sheets.clear();
    sun.shadow.dispose();
    room?.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }
  // Where the camera settled, and the point it was asked to frame before staying over the board.
  const cameraState = () => ({ calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, zoom, yaw, elevation, x:target.x, z:target.z, aimX:aim.x, aimZ:aim.z });
  // A plain block for a model that is baked. A TV leaves out the underside, which stands on the ground.
  function block(w, h, d) {
    const shape = new T.BoxGeometry(w, h, d);
    if (tv) shape.setIndex([...shape.index.array].filter((_, k) => k < 18 || k > 23));
    return shape;
  }
  // How many specks of cloth or grain to paint. A TV paints a fifth, at a size that covers the same.
  const grain = n => tv ? Math.round(n / 5) : n;
  return { scene, canvas, tv, grain, join, block, later, animate, invalidate, stop, group, box, disc, decal, mesh, bake, fuse, print, paint,
    troop, amble:step => { ambient = step; request(); }, pickable, view, track, shake, cameraState, dispose };
};
