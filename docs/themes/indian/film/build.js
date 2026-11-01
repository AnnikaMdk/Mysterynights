// Builds the night scene in the render page. Units are metres; the line
// runs along +x, the platform lies on +z of the track.
export function build(T) {
  const { THREE, scene } = T;
  scene.clear();
  scene.background = new THREE.Color(0x07040a);
  scene.fog = new THREE.FogExp2(0x120a12, 0.011);
  const TZ = -8.4; // track centre
  const RAIL = 0.0; // top of rail
  T.TZ = TZ;

  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0, ...o });

  // Ground: wet, dark, catches the lamps.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 200), mat(0x0d0a0b, { roughness: 0.32, metalness: 0.2 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(300, -0.32, TZ); ground.receiveShadow = true; scene.add(ground);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1200, 0.2, 3.6), mat(0x231d1c, { roughness: 0.95 }));
  bed.position.set(300, -0.24, TZ); bed.receiveShadow = true; scene.add(bed);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.16, 2.6), mat(0x3a3330, { roughness: 0.9 }), 2000);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 2000; i++) { m4.makeTranslation(-300 + i * 0.6, -0.12, TZ); sl.setMatrixAt(i, m4); }
  sl.receiveShadow = true; scene.add(sl);
  for (const dz of [-0.84, 0.84]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1200, 0.15, 0.075), mat(0x9a948e, { roughness: 0.22, metalness: 0.9 }));
    rail.position.set(300, -0.03, TZ + dz); scene.add(rail);
  }

  // The station: a whole small Indian station (the PSX model), its own
  // train and ground hidden, moved so its line is ours. Its rail top is at
  // y = -2 and its line at z = -12.3; its platform runs x -25..25.
  const st = T.psx;
  st.traverse((o) => {
    if (!o.isMesh) return;
    const n = (o.material.name || "") + " " + o.name;
    if (/train|window|trainend|main_engine|joints|antenna|^ground/i.test(o.material.name || "")) { o.visible = false; return; }
    o.castShadow = o.receiveShadow = true;
    if (o.material.map) o.material.map.anisotropy = 8;
  });
  st.position.set(70, 2.0, TZ + 12.3);
  scene.add(st);
  st.updateMatrixWorld(true);
  T.stBox = new THREE.Box3(new THREE.Vector3(45, 0, TZ + 2.3), new THREE.Vector3(95, 8.5, TZ + 30));
  // Sodium lamps under the canopy, and tubes over the stall.
  T.lamps = [];
  for (let x = 50; x <= 90; x += 8) {
    for (const dz of [5.5, 13.0]) {
      const p = new THREE.PointLight(0xff9440, 18, 14, 1.6); p.position.set(x, 6.4, TZ + dz); scene.add(p); T.lamps.push(p);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc070 })); bulb.position.copy(p.position); scene.add(bulb);
    }
  }
  for (const x of [62, 78]) { const p = new THREE.PointLight(0xfff0d8, 10, 9, 1.8); p.position.set(x, 4.8, TZ + 14); scene.add(p); }

  // Masts and the overhead wire, on the far side of the line.
  const mastM = mat(0x2a2427, { roughness: 0.6, metalness: 0.6 });
  for (let x = -120; x < 700; x += 36) {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.2, 0.3), mastM); mast.position.set(x, 3.4, TZ - 6.6); mast.castShadow = true; scene.add(mast);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 7.0), mastM); arm.position.set(x, 6.6, TZ - 3.2); scene.add(arm);
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), mastM); drop.position.set(x, 6.1, TZ); scene.add(drop);
  }
  for (const y of [5.6, 6.6]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 820, 4), mat(0x3a3436, { metalness: 0.7, roughness: 0.4 }));
    w.rotation.z = Math.PI / 2; w.position.set(290, y, TZ); scene.add(w);
  }

  // The signal, on the near side, with two lamps.
  // The signals model: two masts, faces toward +z; turned to face the
  // camera down the line. Its own lamps are dimmed; ours sit over the left
  // head's lamps, red, then green above it.
  const sig = new THREE.Group(); sig.position.set(30, 0, TZ - 7.4); sig.rotation.y = -Math.PI / 2;
  const sm = T.sigG;
  sm.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name;
    o.castShadow = true;
    if (n === "paint1") o.material = mat(0xe8e4dc, { roughness: 0.6 });
    else if (n === "paint2" || n === "paint3" || n === "paint4") o.material = mat(0x141314, { roughness: 0.5 });
    else if (n.startsWith("swiatlo")) o.material = mat(0x151214, { roughness: 0.3 });
  });
  sig.add(sm);
  const lens = (y, c) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ color: c })); l.position.set(-1.15, y, 0.14); sig.add(l); return l; };
  T.sigRed = lens(5.5, 0x220606); T.sigGreen = lens(6.2, 0x06200e);
  T.sigRedL = new THREE.PointLight(0xff3020, 0, 9, 2); T.sigRedL.position.set(-1.15, 5.5, 0.8); sig.add(T.sigRedL);
  T.sigGreenL = new THREE.PointLight(0x30ff90, 0, 9, 2); T.sigGreenL.position.set(-1.15, 6.2, 0.8); sig.add(T.sigGreenL);
  scene.add(sig); T.sig = sig;

  // The train: the engine, then six coaches, running toward -x.
  const train = new THREE.Group(); scene.add(train); T.train = train;
  const loco = T.locoG; loco.scale.setScalar(0.01); loco.rotation.set(0, Math.PI / 2, 0); loco.position.set(0, 0, 0);
  loco.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name || "";
    o.castShadow = true;
    if (n.includes("lambert6")) o.material = mat(0x7a1c17, { roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide });
    else if (n.includes("lambert1SG")) o.material = mat(0x1b1819, { roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide });
    else if (n.includes("lambert2")) o.material = mat(0x4a4648, { roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide });
    else if (n.includes("lambert3")) o.material = mat(0x0b0c10, { roughness: 0.08, metalness: 0.9, side: THREE.DoubleSide });
    else o.material = mat(0x2a2628, { side: THREE.DoubleSide });
    o.material.name = n;
  });
  loco.updateMatrixWorld(true);
  const lb = new THREE.Box3().setFromObject(loco);
  loco.position.set(-lb.min.x, RAIL - lb.min.y, TZ - (lb.min.z + lb.max.z) / 2);
  train.add(loco);
  T.locoLen = lb.max.x - lb.min.x;
  T.head = new THREE.SpotLight(0xfff1d6, 0, 260, 0.12, 0.7, 1.2); T.head.position.set(-0.2, 4.1, TZ); T.head.target.position.set(-80, 0, TZ); train.add(T.head); train.add(T.head.target);
  T.headBulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfff6e0 })); T.headBulb.position.set(-0.1, 4.12, TZ); train.add(T.headBulb);
  for (const dz of [-0.95, 0.95]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfff0d0 })); b.position.set(-0.1, 1.35, TZ + dz); train.add(b); }

  // Coaches: the model, painted ICF blue, lit from inside, on bogies.
  const blue = mat(0x1d3a78, { roughness: 0.42, metalness: 0.35 });
  const warm = (m) => { const c = m.clone(); c.emissive = new THREE.Color(0xffb870); c.emissiveMap = m.map; c.emissiveIntensity = 0.85; return c; };
  let x = T.locoLen + 1.0;
  T.coaches = [];
  for (let i = 0; i < 6; i++) {
    const c = T.coachG.clone(true);
    c.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      if (o.material.name === "Outside") o.material = blue;
      else if (["Inside", "Wall", "Seats_001", "bathroom", "Gates", "Outergate"].includes(o.material.name)) o.material = warm(o.material);
    });
    c.rotation.y = Math.PI / 2;
    c.updateMatrixWorld(true);
    const cb = new THREE.Box3().setFromObject(c);
    c.position.set(x - cb.min.x, RAIL + 1.05 - cb.min.y, TZ - (cb.min.z + cb.max.z) / 2);
    train.add(c); T.coaches.push(c);
    const len = cb.max.x - cb.min.x;
    for (const bx of [x + 3.2, x + len - 3.2]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 2.0), mat(0x141213, { metalness: 0.5, roughness: 0.6 })); frame.position.set(bx, 0.62, TZ); train.add(frame);
      for (const wx of [bx - 1.1, bx + 1.1]) for (const dz of [-0.84, 0.84]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 20), mat(0x2a2626, { metalness: 0.8, roughness: 0.35 }));
        wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.46, TZ + dz); train.add(wh);
      }
    }
    for (const fx of [0.25, 0.75]) { const p = new THREE.PointLight(0xffc27a, 9, 9, 1.8); p.position.set(x + len * fx, 2.9, TZ); train.add(p); }
    x += len + 0.9;
  }
  T.trainLen = x;

  // Night light: a dim plum sky, a faint moon from behind the station.
  scene.add(new THREE.HemisphereLight(0x3a2a52, 0x0a0608, 0.5));
  // Sodium lamp posts along the near side of the line.
  const pm = mat(0x221d20, { metalness: 0.5, roughness: 0.5 });
  for (let x = -40; x < 420; x += 26) {
    const g = new THREE.Group(); g.position.set(x, 0, TZ - 5.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6.5, 8), pm); pole.position.y = 3.25; g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.6), pm); arm.position.set(0, 6.4, 0.8); g.add(arm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffb060 })); bulb.position.set(0, 6.3, 1.55); g.add(bulb);
    const p = new THREE.PointLight(0xff9a48, 55, 26, 1.4); p.position.set(0, 6.1, 1.6); g.add(p);
    scene.add(g);
  }
  return T;
}
