// The city takeover's 3D stage: one landmark on a transparent canvas over a CSS sky.
// Returns null without WebGL 2, in which case the takeover shows text over the sky only.
function oligopolyLandmarkStage(onLost) {
  const kit = GamesBoardTable.createScene(onLost, { alpha:true, yaw:-.42, elevation:.2, zoom:1, height:3.1, width:5.4 });
  if (!kit) return null;
  // The landmark stands on a plinth between the title and the deal panel, sized to fill that gap.
  const BASE = -1.12, HEIGHT = 1.85, WIDTH = 2.8;
  const holder = kit.group(kit.scene, 0, BASE, 0);
  kit.disc(holder, "#0b1e2a", .64, .05, 0, -.03, 0, .6, 40);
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
        Object.assign(faint, { transparent:true, opacity:.22, depthWrite:false });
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
    // Frame for the finished landmark, so each house visibly adds to it.
    const { top, half } = GamesBoardLandmarks.bounds(index, 5);
    holder.scale.setScalar(Math.max(.6, Math.min(3.2, HEIGHT / top, WIDTH / (2 * half))));
    kit.animate("rise", 1500, t => {
      const k = ease(t);
      holder.position.y = BASE - 3 * (1 - k);
      holder.rotation.y = -.7 * (1 - k);
      if (grow && t >= .5) main.set(level, mortgaged);
    });
  }
  return { canvas:kit.canvas, show, dispose:kit.dispose };
}
