// Dresses the Old India scene: earth, lotuses and diyas on the pond, diyas
// along the path and the temple steps, and dusk light with the sunset
// behind the temple.

export async function dressPW(T) {
  const { THREE, scene, L } = T;
  const WATER = 0.05;

  // The sunset sits behind the temple (+x): find the sky's brightest
  // column and turn the sky so it faces there.
  const img = scene.background.image;
  const { width: w, height: h, data } = img;
  let best = 0, bu = 0;
  for (let x = 0; x < w; x += 4) {
    let s = 0;
    for (let y = Math.floor(h * 0.3); y < Math.floor(h * 0.5); y += 4) { const i = (y * w + x) * 4; s += data[i] + data[i + 1]; }
    if (s > best) { best = s; bu = x / w; }
  }
  // Equirect u = 0.5 looks down -z in three.js; +x is at u = 0.75.
  const turn = (0.75 - bu) * Math.PI * 2;
  scene.backgroundRotation = new THREE.Euler(0, turn, 0);
  scene.environmentRotation = new THREE.Euler(0, turn, 0);
  T.skyTurn = turn;

  // Earth: dusty ground with patches of dry grass, painted once and tiled.
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#4a3a28"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() * 14;
    const grass = Math.random() < 0.45;
    g.fillStyle = grass ? `rgba(${70 + Math.random() * 40}, ${80 + Math.random() * 40}, ${40 + Math.random() * 20}, 0.35)` : `rgba(${80 + Math.random() * 50}, ${60 + Math.random() * 30}, ${40 + Math.random() * 20}, 0.3)`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(90, 90); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ground = scene.children.find((o) => o.isMesh && o.geometry.type === "PlaneGeometry");
  ground.material.map = tex; ground.material.color.set(0xffffff); ground.material.needsUpdate = true;

  // Lotuses on the water.
  const lotus = await L.loadModel(T, "lotus.glb");
  lotus.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  const spots = [[31, -8], [34, -11], [37, -7.5], [40, -13], [30.5, -14], [42.5, -9], [35.5, -15.5], [38.5, -10.5]];
  for (const [x, z] of spots) {
    const l = lotus.clone(true);
    l.scale.setScalar(0.9 + Math.random() * 0.5); l.rotation.y = Math.random() * Math.PI * 2;
    l.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(l);
    l.position.set(x - (b.min.x + b.max.x) / 2, WATER - b.min.y - 0.01, z - (b.min.z + b.max.z) / 2);
    scene.add(l);
  }

  // Diyas: one model of three, the floor dropped, scaled to life.
  const diyaSrc = await L.loadModel(T, "diya_in_blender.glb");
  diyaSrc.traverse((o) => {
    if (!o.isMesh) return;
    const b = new THREE.Box3().setFromObject(o);
    if (b.max.x - b.min.x > 20) o.visible = false;              // the floor
    if (o.material.name === "Material.001") { o.material.emissive = new THREE.Color(0xffa040); o.material.emissiveIntensity = 6; o.material.color.set(0xffd080); }
  });
  T.diyas = [];
  const putDiya = (x, y, z, light) => {
    const d = diyaSrc.clone(true);
    d.scale.setScalar(0.06); d.rotation.y = Math.random() * 6;
    d.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(d);
    d.position.set(x - (b.min.x + b.max.x) / 2, y - b.min.y, z - (b.min.z + b.max.z) / 2);
    scene.add(d); T.diyas.push(d);
    if (light) { const p = new THREE.PointLight(0xff9a40, light, 7, 1.6); p.position.set(x, y + 0.35, z); scene.add(p); }
  };
  // On the water, among the lotuses.
  for (const [x, z] of [[32.5, -9.5], [36, -12.5], [39.5, -8.5], [33, -13.5], [41, -11.5], [37.5, -6.5]]) putDiya(x, WATER, z, 2.2);
  // Along the path, every few slabs, both sides, from the gateway on.
  for (let x = 19; x < 64; x += 4) { putDiya(x, 0.07, -1.25, x % 8 < 4 ? 2.5 : 0); putDiya(x + 2, 0.07, 1.25, x % 8 < 4 ? 0 : 2.5); }
  // On the temple steps.
  const tb = T.templeBox;
  for (let k = -3; k <= 3; k++) putDiya(tb.min.x + 1.2, 0.25, k * 0.9, k % 2 ? 0 : 3);

  // Light: a dim dusk sky, the last of the sun behind the temple, and a
  // warm lamp inside the sanctum.
  scene.add(new THREE.HemisphereLight(0x8a6a9a, 0x2a1810, 0.35));
  const sun = new THREE.DirectionalLight(0xff8a50, 1.1);
  sun.position.set(140, 18, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 40, bottom: -40, near: 1, far: 300 });
  sun.target.position.set(40, 0, 0); scene.add(sun); scene.add(sun.target);
  const sanctum = new THREE.PointLight(0xffb060, 30, 16, 1.5); sanctum.position.set((tb.min.x + tb.max.x) / 2, 4.2, 0); scene.add(sanctum);
  // A little lamp light on the peacock, so it is seen as you pass.
  const pk = T.peaBox;
  const onPea = new THREE.PointLight(0xffc080, 9, 5, 1.6); onPea.position.set((pk.min.x + pk.max.x) / 2 - 0.8, 1.8, (pk.min.z + pk.max.z) / 2 + 1.2); scene.add(onPea);
  const porch = new THREE.PointLight(0xffa050, 18, 12, 1.5); porch.position.set(tb.min.x + 3, 3.5, 0); scene.add(porch);
  T.r.shadowMap.enabled = true;
  return T;
}
