// One canvas per play surface. Render only when input, textures or tweens change.
GamesBoardTable.createScene = function (onLost, framing = {}) {
  const T = TableThree;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, alpha: !!framing.alpha });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context });
  // A transparent scene lets the page behind show through, e.g. a painted sky.
  if (framing.alpha) renderer.setClearColor(0x000000, 0);
  const low = document.body.classList.contains("low-power");
  let sharpness = low ? 1 : Math.min(devicePixelRatio, 1.6);
  renderer.setPixelRatio(sharpness);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  // A long lens: enough perspective for depth, little enough that the far spaces stay readable.
  const LENS = Math.tan((framing.fov || 26) * Math.PI / 360);
  const camera = new T.PerspectiveCamera(framing.fov || 26, 1, 1, 200);
  // Half the width and height, in table units, of what the camera frames at zoom 1.
  const frameHalf = { x:10, y:5 };
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.06;
  // Soft reflections of a lit room give paint, brass and lacquer their sheen.
  let room;
  if (!low) {
    const maker = new T.PMREMGenerator(renderer);
    room = maker.fromScene(new T.RoomEnvironment(), .04);
    maker.dispose();
    scene.environment = room.texture;
    scene.environmentIntensity = .42;
  }
  // The table fades into the dark of the room instead of ending at a line.
  if (!framing.alpha) {
    scene.background = new T.Color(framing.haze || "#0c1f24");
    scene.fog = { isFog:true, name:"", color:scene.background, near:60, far:140 };
  }
  const sun = new T.DirectionalLight(0xffdcae, 2.7);
  sun.position.set(-6, 12, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: .5, far: 34 });
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.00018;
  sun.shadow.radius = 3;
  // On a board wider than the shadow map (framing.bounds) the light travels with the camera,
  // so shadows reach every edge and stay crisp close up.
  function followLight() {
    if (!framing.bounds) return;
    const reach = Math.min(1.5 * framing.bounds, Math.max(6, .75 * Math.hypot(frameHalf.x, frameHalf.y) / zoom * 1.5));
    const x = Math.round(target.x * 2) / 2, z = Math.round(target.z * 2) / 2;
    sun.position.set(x - 12, 24, z + 10);
    sun.target.position.set(x, 0, z);
    Object.assign(sun.shadow.camera, { left:-reach, right:reach, top:reach, bottom:-reach, far:72 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .0011 * reach;
  }
  scene.add(sun, sun.target, new T.HemisphereLight(0xfff4e2, 0x8fa6c8, low ? 1.85 : 1.15));

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tweens = new Map();
  let frame, disposed = false;
  // A TV or an old laptop may not keep up at full sharpness. While something moves, count slow frames
  // and trade resolution for smoothness. Choosing High graphics in settings turns this off.
  const pinned = localStorage.getItem("gamesboard:quality") === "High";
  let lastFrame = 0, slow = 0;
  function pacing(now) {
    const gap = now - lastFrame;
    lastFrame = now;
    if (pinned || gap > 400) return;
    slow = Math.max(0, slow + (gap > 34 ? 1 : -.5));
    if (slow < 14 || sharpness <= .6) return;
    slow = 0;
    sharpness = Math.max(.6, sharpness * .78);
    renderer.setPixelRatio(sharpness);
  }
  function invalidate() {
    if (!disposed && !frame) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    for (const [key, { start, duration, update }] of tweens) {
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
      update(progress);
      if (progress === 1) tweens.delete(key);
    }
    renderer.render(scene, camera);
    if (tweens.size) {
      pacing(now);
      invalidate();
    } else lastFrame = 0;
  }
  function animate(key, duration, update) {
    if (!duration || low || motion.matches || document.body.classList.contains("reduced-motion")) {
      tweens.delete(key);
      update(1);
    } else {
      tweens.set(key, { start: performance.now(), duration, update });
    }
    invalidate();
  }

  // Small primitives and painted top faces are shared by game-specific models.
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
    const shape = bevel ? new T.RoundedBoxGeometry(w, h, d, 2, bevel) : new T.BoxGeometry(w, h, d);
    return mesh(parent, shape, color, x, y, z);
  }
  function disc(parent, color, r, h, x, y, z, top = r, sides = 32) {
    return mesh(parent, new T.CylinderGeometry(top, r, h, sides), color, x, y, z);
  }
  function print(width, height, draw) {
    const sheet = document.createElement("canvas");
    sheet.width = width;
    sheet.height = height;
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    draw(sheet.getContext("2d"), () => {
      texture.needsUpdate = true;
      invalidate();
    });
    return new T.MeshStandardMaterial({ map: texture, roughness: .87 });
  }
  function decal(parent, material, w, d, x, y, z) {
    const face = mesh(parent, new T.PlaneGeometry(w, d), material, x, y, z);
    face.rotation.x = -Math.PI / 2;
    face.castShadow = false;
    return face;
  }

  // Bake a model's static parts into one mesh, coloured per vertex, so a detailed building costs a
  // single draw call. Each part is { shape, color, x, y, z, turn } with an unplaced geometry.
  let painted;
  function bake(parent, parts, material) {
    const dummy = new T.Mesh(), arrays = { position:[], normal:[], color:[] };
    for (const { shape, color, x, y, z, turn } of parts) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(...(turn || [0, 0, 0]));
      dummy.updateMatrix();
      const flat = shape.index ? shape.toNonIndexed() : shape;
      flat.applyMatrix4(dummy.matrix);
      const { r, g, b } = paint(color).color, { position, normal } = flat.attributes;
      for (const v of position.array) arrays.position.push(v);
      for (const v of normal.array) arrays.normal.push(v);
      for (let i = 0; i < position.count; i++) arrays.color.push(r, g, b);
    }
    // The bundle exports only finished shapes; their base classes are the generic geometry and attribute.
    const Geometry = Object.getPrototypeOf(T.BoxGeometry), whole = new Geometry();
    const Attribute = Object.getPrototypeOf(new T.BoxGeometry().attributes.position.constructor);
    for (const [name, values] of Object.entries(arrays)) whole.setAttribute(name, new Attribute(new Float32Array(values), 3));
    painted ||= new T.MeshStandardMaterial({ vertexColors:true, roughness:.7 });
    return mesh(parent, whole, material || painted, 0, 0, 0);
  }

  const overview = { yaw: -.115, elevation: .89, zoom: .91, ...framing };
  let { yaw, elevation, zoom } = overview;
  // Slack leaves room for the near edge of a board, which perspective draws larger.
  const fit = (width, height) => 1 / (framing.slack || 1.09) *
    Math.min(height / (framing.height || 10.5), width / (framing.width || (width / height < 1.24 ? 12 : 21.8)));
  const target = new T.Vector3();
  function position() {
    const away = frameHalf.y / zoom / LENS, r = away * Math.cos(elevation);
    camera.position.set(r * Math.sin(yaw), away * Math.sin(elevation), r * Math.cos(yaw)).add(target);
    camera.lookAt(target);
    camera.near = Math.max(.3, away * .1);
    camera.far = away + 190;
    if (scene.fog) Object.assign(scene.fog, framing.fixed ? { near:away * 1.12, far:away * 2.6 } : { near:away * 1.35 + 6, far:away * 2.2 + 46 });
    camera.updateProjectionMatrix();
    followLight();
    invalidate();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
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
      position();
    });
  }

  const picks = [], ray = new T.Raycaster();
  function pickable(obj, select) {
    obj.userData.select = select;
    picks.push(obj);
  }
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({ x: 2 * (e.clientX - r.left) / r.width - 1,
      y: 1 - 2 * (e.clientY - r.top) / r.height }, camera);
    return ray.intersectObjects(picks, false)[0]?.object;
  }
  let drag;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    tweens.delete(camera);
    drag = { x: e.clientX, y: e.clientY, yaw, elevation };
  };
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  canvas.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!drag) {
      canvas.style.cursor = hit(e) ? "pointer" : "grab";
      return;
    }
    if (framing.fixed) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    canvas.style.cursor = "grabbing";
    yaw = drag.yaw + clamp(-dx * .006, -1.45, 1.45);
    elevation = clamp(drag.elevation + dy * .005, .38, 1.52);
    position();
  };
  canvas.onpointerup = e => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved) hit(e)?.userData.select();
    drag = null;
    canvas.style.cursor = "grab";
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onwheel = e => {
    if (e.ctrlKey || framing.fixed) return;
    e.preventDefault();
    tweens.delete(camera);
    zoom = clamp(zoom * Math.exp(-e.deltaY * .001), .72, framing.maxZoom || 2.6);
    position();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", onLost);
  function dispose() {
    disposed = true;
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener("webglcontextlost", onLost);
    const materials = new Set();
    scene.traverse(obj => {
      obj.geometry?.dispose();
      if (obj.material) for (const mat of [obj.material].flat()) materials.add(mat);
    });
    materials.forEach(mat => { mat.map?.dispose(); mat.dispose(); });
    sun.shadow.dispose();
    room?.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }
  // Where the camera settled, and the point it was asked to frame before staying over the board.
  const cameraState = () => ({ calls:renderer.info.render.calls, triangles:renderer.info.render.triangles, zoom, yaw, elevation, x:target.x, z:target.z, aimX:aim.x, aimZ:aim.z });
  return { scene, canvas, animate, invalidate, group, box, disc, decal, mesh, bake, print, paint,
    pickable, view, track, cameraState, dispose };
};
