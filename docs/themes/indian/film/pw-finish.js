// Final touches for the Old India scene: dusk levels, a ring of far trees
// so the ground never meets the sky in a hard line, and glassy water in
// the ponds.

export function finishPW(T) {
  const { THREE, scene, r } = T;
  scene.backgroundIntensity = 0.14;
  scene.environmentIntensity = 0.12;
  // The fog matches the sky at the horizon, so the ground fades into it.
  scene.fog.color.set(0x4a3242);
  scene.fog.density = 0.0095;
  r.toneMappingExposure = 0.9;
  scene.traverse((o) => { if (o.isHemisphereLight) o.intensity = 0.25; if (o.isDirectionalLight) o.intensity = 0.9; });

  // Water: dark, mirroring the dusk softly.
  scene.traverse((o) => {
    if (o.isMesh && (o.material.name === "water" || o.material.name === "riples")) {
      Object.assign(o.material, { roughness: 0.2, metalness: 0.5, envMapIntensity: 1.6 });
      o.material.color.set(0x1a1a26); o.material.needsUpdate = true;
    }
  });

  // A soft warm light over each pond, as if from the diyas and the dusk.
  if (!T.pondLights) {
    T.pondLights = T.ponds.map((p) => {
      const l = new THREE.PointLight(0xffb070, 18, 20, 1.4);
      l.position.set((p.x0 + p.x1) / 2, 6, p.zc); scene.add(l); return l;
    });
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
      if (t.position.x > T.SHORE - 6) continue;            // not in the sea
      t.traverse((c) => { if (c.isMesh) { c.castShadow = false; } });
      scene.add(t); T.farTrees.push(t);
    }
  }
}
