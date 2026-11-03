// Rebuilds everything in one go: models, scene, rain, ripples, film.
export async function init(T, w = 1280, h = 720) {
  const v = "?v=" + Date.now();
  const names = ["wam-4__indian_electric_engine_locomotive.glb", "indian_train__interior__exterior.glb", "psx-stylized_indian_railway_station_game-ready.glb", "railway_light_signals.glb", "rain_drops_circles__download__like_please.glb"];
  const [loco, coach, station, sig, rip] = await Promise.all(names.map((n) => T.load("/a/" + n)));
  T.locoG = loco.scene; T.coachG = coach.scene; T.psx = station.scene; T.sigG = sig.scene; T.ripG = rip.scene;
  const { build } = await import("/build.js" + v);
  build(T);
  const { rename } = await import("/board.js" + v);
  rename(T);
  const F = await import("/film.js" + v);
  T.F = F;
  await F.setup(T);

  // Puddle ripples on the wet ground, from the rain-circles normal map.
  const { THREE, scene } = T;
  let nm = null;
  T.ripG.traverse((o) => { if (o.isMesh && o.material.normalMap) nm = o.material.normalMap; });
  nm.wrapS = nm.wrapT = THREE.RepeatWrapping; nm.repeat.set(110, 18);
  const ground = scene.children.find((o) => o.isMesh && o.geometry.type === "PlaneGeometry");
  Object.assign(ground.material, { normalMap: nm, roughness: 0.24, metalness: 0.3 });
  ground.material.normalScale = new THREE.Vector2(0.3, 0.3);
  ground.material.needsUpdate = true;
  T.rippleAt = (t) => { const k = Math.floor(t * 12); nm.offset.set((k * 0.37) % 1, (k * 0.61) % 1); };

  compose(w, h);
  T.bloom.strength = 0.55; T.bloom.radius = 0.35; T.bloom.threshold = 0.9;
  T.ready3d = true;
  return T;
}
