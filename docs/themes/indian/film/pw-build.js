// Old India's opening scene: a grove under a banyan at dusk, a stone
// gateway, a lotus pond on each side of the path with floating diyas, a
// peacock on a kerb, a temple at the end of the path, and the sea behind
// it. Units are metres; the walk runs along +x on z = 0.

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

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
  // It ends at the shore behind the temple (x = SHORE); past it is the sea.
  const SHORE = 89;
  T.SHORE = SHORE;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SHORE + 300, 600), mat(0x3b3024, { roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.x = (SHORE - 300) / 2; ground.receiveShadow = true; scene.add(ground);
  // The path: a scanned cobblestone path (Stone Path Kotor). It was
  // scanned on a hillside, so it is tilted level (it rose 8.7 degrees
  // along its length, and leans 5 degrees across it); its stones run
  // 12 m across in the scan, so it is scaled to a third and laid in
  // lengths that overlap, since each scan thins out at its far end. The
  // stones sit to one side of the scan, so each length is moved across
  // to centre them on the walk, and trimmed to 3.5 m so the scan's
  // broken edges and the rocks along them never show. It stops at the
  // temple's platform.
  const scan = await L.loadModel(T, "stone_path_kotor.glb");
  T.r.localClippingEnabled = true;
  T.PATH_HALF = 1.75;
  let x0 = -8;
  for (let i = 0; i < 6; i++) {
    const s = scan.clone(true);
    s.rotation.x = 0.1511;
    const run = new THREE.Group();
    run.add(s);
    run.rotation.y = Math.PI / 2;
    run.scale.setScalar(0.33);
    const lay = new THREE.Group();
    lay.add(run);
    lay.rotation.x = 0.09;
    lay.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(lay);
    lay.position.set(x0 - bb.min.x, 0.05, 1.45);
    lay.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.material = o.material.clone();
      o.material.roughness = 0.9;
      o.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), T.PATH_HALF), new THREE.Plane(new THREE.Vector3(0, 0, -1), T.PATH_HALF), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 65.9)];
    });
    scene.add(lay);
    x0 += bb.max.x - bb.min.x - 2.8;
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

  // A lotus pond on each side of the path, between the gateway and the
  // temple: still water in a low sandstone kerb.
  const kerb = mat(0x9a7e5e, { roughness: 0.95 });
  const water = new THREE.MeshStandardMaterial({ name: "water", color: 0x2a2a3a, roughness: 0.06, metalness: 0.7 });
  T.ponds = [];
  for (const side of [-1, 1]) {
    const x0p = 21, x1p = 49, zn = 2.8, zf = 10, k = 0.45, hgt = 0.28;
    const zc = side * (zn + zf) / 2, len = x1p - x0p, wid = zf - zn;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), water);
    sheet.rotation.x = -Math.PI / 2; sheet.position.set((x0p + x1p) / 2, 0.08, zc); sheet.receiveShadow = true;
    scene.add(sheet);
    const slab = (w, d, x, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), kerb); b.position.set(x, hgt / 2, z); b.castShadow = b.receiveShadow = true; scene.add(b); };
    slab(len + k * 2, k, (x0p + x1p) / 2, side * (zn - k / 2));
    slab(len + k * 2, k, (x0p + x1p) / 2, side * (zf + k / 2));
    slab(k, wid, x0p - k / 2, zc);
    slab(k, wid, x1p + k / 2, zc);
    T.ponds.push({ x0: x0p, x1: x1p, zn: side * zn, zf: side * zf, zc });
  }
  T.pondBox = new THREE.Box3(new THREE.Vector3(21, 0, -10), new THREE.Vector3(49, 0.3, -2.8));

  // The temple at the end of the path, facing back along it.
  const temple = await L.loadModel(T, "hindu_temple.glb");
  T.templeBox = place(temple, 1.0, 76, 0, 0, -Math.PI / 2);

  // The sea behind the temple: the water of "Sea Waves In The Ball", out
  // of its glass ball. It is a disc of waves 206 units across, one mesh
  // for each of its 432 frames; it is spread to 500 m and its waves
  // flattened to about 2 m, and its 14.4 s of waves play with the walk.
  // Its own animation switches each frame on and never off, so the film
  // shows one frame at a time itself (T.showSea). Its surface faces down,
  // so it is drawn from the back.
  // Its crests stay under the land, so the shore is a low bank and the
  // disc's edge, which starts well inland, never shows. A dark sea bed
  // under it fills in past the disc's far sides.
  // It mirrors the whole sunset sky, sun and all, and takes no fog, so it
  // reads as water out to the horizon.
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(0x0c0d14, { roughness: 1 }));
  bed.rotation.x = -Math.PI / 2; bed.position.set(SHORE + 300, -4, 0); scene.add(bed);
  const seaG = await new Promise((ok, no) => new GLTFLoader().load("/p/sea_waves_in_the_ball.glb", ok, undefined, no));
  const sea = seaG.scene;
  const seaMat = new THREE.MeshStandardMaterial({ name: "sea", color: 0xffffff, roughness: 0.15, metalness: 1, envMap: sky.env, envMapIntensity: 0.14, fog: false, side: THREE.BackSide });
  const seaFrames = [];
  sea.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === "SphereShape") { o.visible = false; return; }
    o.material = seaMat; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
    o.parent.scale.setScalar(1);
    seaFrames.push(o);
  });
  sea.scale.set(2.4, 0.22, 2.4);
  sea.position.set(60 + 2.4 * 103, -2.45, 0);
  scene.add(sea);
  T.seaMat = seaMat;
  T.showSea = (t) => {
    const k = Math.floor(t * 30) % seaFrames.length;
    seaFrames.forEach((o, i) => { o.visible = i === k; });
  };

  // A peacock on the kerb of the left pond.
  const pea = await L.loadModel(T, "indian_peacock__fanned_tail_bird.glb");
  T.peaBox = place(pea, 1.5, 22.5, 0.28, -2.6, 0.6);

  return T;
}
