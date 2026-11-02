// Old India's opening scene: a grove under a banyan at dusk, a stone
// gateway, a lotus pond with floating diyas and a peacock at its edge,
// and a temple at the end of a stone path. Units are metres; the walk
// runs along +x on z = 0.

export async function buildPW(T) {
  const { THREE, scene } = T;
  const L = await import("/pw-load.js?v=" + Date.now());
  T.L = L;
  scene.clear();

  const sky = await L.loadSky(T, "qwantani_dusk_2_puresky_4k.exr");
  scene.background = sky.tex;
  scene.environment = sky.env;
  scene.backgroundIntensity = 0.55;
  scene.environmentIntensity = 0.45;
  scene.fog = new THREE.FogExp2(0x3a2a34, 0.012);

  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0, ...o });
  const place = (obj, s, x, y, z, ry = 0) => {
    obj.scale.setScalar(s); obj.rotation.y = ry; obj.position.set(0, 0, 0);
    obj.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(obj);
    obj.position.set(x - (b.min.x + b.max.x) / 2, y - b.min.y, z - (b.min.z + b.max.z) / 2);
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(obj);
    obj.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(obj);
  };

  // Ground: dusty earth, and a path of worn stone slabs to the temple.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(0x3b3024, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // The path: a scanned cobblestone path (Stone Path Kotor). It was
  // scanned on a hillside, so it is tilted level (it rose 8.7 degrees
  // along its length); its stones run 12 m across in the scan, so it is
  // scaled to a third, centred on the walk, laid in five lengths, and
  // trimmed to 4 m wide so the broken edges of the scan never show.
  const scan = await L.loadModel(T, "stone_path_kotor.glb");
  T.r.localClippingEnabled = true;
  let x0 = -8;
  for (let i = 0; i < 5; i++) {
    const s = scan.clone(true);
    s.rotation.x = 0.1511;
    const run = new THREE.Group();
    run.add(s);
    run.rotation.y = Math.PI / 2;
    run.scale.setScalar(0.33);
    run.updateMatrixWorld(true);
    const mid = s.localToWorld(new THREE.Vector3(5.2, 0, 0));
    const bb = new THREE.Box3().setFromObject(run);
    run.position.set(x0 - bb.min.x, 0.05, -mid.z - 1.2);
    run.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.material = o.material.clone();
      o.material.roughness = 0.9;
      o.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 2.2), new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.2)];
    });
    scene.add(run);
    x0 += bb.max.x - bb.min.x - 0.4;
  }

  // The banyan, over the start of the path on the right.
  T.treeBox = place(await L.loadModel(T, "chinese_banyan_ficus_microcarpa.glb"), 1.0, 4, 0, 7);
  // A second, turned, on the left further on.
  const tree2 = (await L.loadModel(T, "chinese_banyan_ficus_microcarpa.glb"));
  place(tree2, 0.85, 6, 0, -17, 2.1);

  // The stone gateway, its opening across the path.
  const arch = await L.loadModel(T, "temple_arch-3dview.glb");
  arch.traverse((o) => { if (o.isMesh) o.material = mat(0xb89a74, { roughness: 0.92 }); });
  T.archBox = place(arch, 0.3, 16, 0, 0, Math.PI / 2);

  // The lotus pond on the left of the path.
  const pond = await L.loadModel(T, "pond_with_waterfalls.glb");
  T.pondBox = place(pond, 0.012, 36, -1.95, -12);

  // The temple at the end of the path, facing back along it.
  const temple = await L.loadModel(T, "hindu_temple.glb");
  T.templeBox = place(temple, 1.0, 76, 0, 0, -Math.PI / 2);

  // A peacock by the path, at the pond's edge.
  const pea = await L.loadModel(T, "indian_peacock__fanned_tail_bird.glb");
  T.peaBox = place(pea, 1.5, 23.5, 0.05, -2.3, 0.6);

  return T;
}
