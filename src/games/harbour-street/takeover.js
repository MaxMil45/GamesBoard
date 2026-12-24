// The city takeover's 3D stage: one landmark on a transparent canvas over a CSS sky.
// Returns null without WebGL 2, in which case the takeover shows text over the sky only.
function oligopolyLandmarkStage(onLost) {
  const kit = GamesBoardTable.createScene(onLost, { alpha:true, mood:{ sun:0xffd9a6, power:2.3, sky:0x9db4ff, ground:0x2a2440, fill:1, room:.5, exposure:1.1 }, yaw:-.42, elevation:.3, zoom:1, height:3.1, width:5.4 });
  if (!kit) return null;
  // The landmark stands on a plinth between the title and the deal panel, sized to fill that gap.
  const BASE = -1.05, HEIGHT = 1.95, WIDTH = 2.9;
  const holder = kit.group(kit.scene, 0, BASE, 0);
  kit.box(holder, "#c9a56a", 1.78, .1, 1.78, 0, -.055, 0, .03);
  kit.box(holder, "#141926", 1.86, .08, 1.86, 0, -.13, 0, .03);
  const lawn = kit.decal(holder, kit.paint("#39434f"), 1.7, 1.7, 0, -.003, 0);
  lawn.material = lawn.material.clone();
  const built = new Map();
  const ease = t => t * t * (3 - 2 * t);

  function landmark(index) {
    if (!built.has(index)) {
      const main = GamesBoardLandmarks.build(kit, holder, index);
      // A faint hotel-stage copy shows what an unowned city could become.
      const ghost = GamesBoardLandmarks.build(kit, holder, index);
      ghost.root.traverse(obj => {
        if (!obj.isMesh) return;
        const faint = obj.userData.material.clone();
        Object.assign(faint, { transparent:true, opacity:.3, depthWrite:false });
        obj.userData.material = faint;
        obj.castShadow = false;
      });
      ghost.set(5);
      built.set(index, { main, ghost });
    }
    return built.get(index);
  }

  function show(index, level, mortgaged, { outline = false, grow = false } = {}) {
    for (const { main, ghost } of built.values()) main.root.visible = ghost.root.visible = false;
    const { main, ghost } = landmark(index);
    main.root.visible = true;
    ghost.root.visible = outline;
    main.set(grow ? Math.max(0, level - 1) : level, mortgaged);
    lawn.material.color.set(GamesBoardLandmarks.ground(index) || "#7fae5a").lerp(new TableThree.Color("#1a2238"), .6);
    // Frame for the finished landmark, so each house visibly adds to it.
    const { top } = GamesBoardLandmarks.bounds(index, 5);
    holder.scale.setScalar(Math.max(.6, Math.min(WIDTH / 2.2, HEIGHT / top)));
    // Then a slow turn, so every side of the scene is seen. It stops by itself.
    kit.animate("turn", 14000, t => { holder.rotation.y = .5 * Math.sin(t * Math.PI * 2) * (1 - t); });
    kit.animate("rise", 1100, t => {
      const k = ease(t);
      holder.position.y = BASE - 3 * (1 - k);
      if (grow && t >= .5) main.set(level, mortgaged);
    });
  }
  function stop() {
    if (kit.stop) kit.stop();
    else {
      kit.animate("turn", 0, () => {});
      kit.animate("rise", 0, () => {});
    }
  }
  return { canvas:kit.canvas, show, stop, dispose:kit.dispose };
}
