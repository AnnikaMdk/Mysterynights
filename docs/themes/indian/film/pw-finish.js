// Final touches for the Old India scene: dusk levels, a ring of far trees
// so the ground never meets the sky in a hard line, and the pond's reeds
// darkened and cleared on the path side so the lotuses show.

export function finishPW(T) {
  const { THREE, scene, r } = T;
  scene.backgroundIntensity = 0.14;
  scene.environmentIntensity = 0.12;
  // The fog matches the sky at the horizon, so the ground fades into it.
  scene.fog.color.set(0x4a3242);
  scene.fog.density = 0.014;
  r.toneMappingExposure = 0.9;
  scene.traverse((o) => { if (o.isHemisphereLight) o.intensity = 0.25; if (o.isDirectionalLight) o.intensity = 0.9; });

  // Reeds: darker, and none between the water and the path.
  const pb = T.pondBox;
  scene.traverse((o) => {
    if (!o.isMesh || o.material.name !== "Material.006") return;
    o.material.color.multiplyScalar(0.55);
    const b = new THREE.Box3().setFromObject(o);
    if (b.max.y - b.min.y > 0.5 && (b.min.z + b.max.z) / 2 > pb.max.z - 5) o.visible = false;
  });

  // Water: dark and glassy, mirroring the dusk.
  scene.traverse((o) => {
    if (o.isMesh && (o.material.name === "water" || o.material.name === "riples")) {
      Object.assign(o.material, { roughness: 0.06, metalness: 0.7, envMapIntensity: 3 });
      o.material.color.set(0x2a2a3a); o.material.needsUpdate = true;
    }
  });

  // A soft warm light over the pond, as if from the diyas and the dusk.
  if (!T.pondLight) {
    T.pondLight = new THREE.PointLight(0xffb070, 60, 22, 1.4);
    T.pondLight.position.set(36, 4.5, -10); scene.add(T.pondLight);
  }

  // Far trees: the banyan again, smaller and turned, all the way round.
  const tree = scene.children.find((o) => { let f = false; o.traverse((c) => { if (c.material && c.material.name === "BanyanTreeBark") f = true; }); return f; });
  if (tree && !T.farTrees) {
    T.farTrees = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + Math.random() * 0.2;
      const d = 95 + Math.random() * 45;
      const t = tree.clone(true);
      const s = 0.8 + Math.random() * 0.7;
      t.scale.setScalar(s); t.rotation.y = Math.random() * 6;
      t.position.set(38 + Math.cos(a) * d, 0, Math.sin(a) * d * 0.8);
      t.traverse((c) => { if (c.isMesh) { c.castShadow = false; } });
      scene.add(t); T.farTrees.push(t);
    }
  }
}
