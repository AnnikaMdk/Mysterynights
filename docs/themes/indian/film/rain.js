// Rain that shows only where it is lit, as it does at night: bright in
// the lamp cones and in the headlamp, almost nothing in the dark between.
// Drops are short; the shutter blur in film.js draws them into streaks.

export function makeRain(T) {
  const { THREE, scene } = T;
  const N = 5200;
  const pos = new Float32Array(N * 6);
  const col = new Float32Array(N * 6);
  const seeds = [];
  for (let i = 0; i < N; i++) {
    seeds.push({ x: Math.random() * 70 - 7, y0: Math.random() * 12, z: T.TZ - 7.5 + Math.random() * 12, s: 0.75 + Math.random() * 0.5, a: 0.4 + Math.random() * 0.6 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const rain = new THREE.LineSegments(geo, m);
  rain.frustumCulled = false;
  scene.add(rain);
  T.rainObj = rain;

  // The lamps that light it: line-side posts and the canopy lamps.
  const lights = [];
  scene.traverse((o) => { if (o.isPointLight && o.color.r > 0.9 && o.color.b < 0.4) lights.push(o); });
  const wp = new THREE.Vector3();

  T.rainAt = (t) => {
    const ls = lights.map((l) => { l.getWorldPosition(wp); return [wp.x, wp.y, wp.z, l.intensity]; });
    const hx = T.train.position.x, hy = 4.1, hz = T.TZ, hOn = T.head.intensity / 60;
    for (let i = 0; i < N; i++) {
      const d = seeds[i];
      const y = (((d.y0 - t * 9 * d.s) % 12) + 12) % 12;
      const x = d.x - y * 0.06; // a little wind
      pos.set([x, y, d.z, x + 0.015, y - 0.22 * d.s, d.z], i * 6);
      // Light from the sodium lamps.
      let wr = 0, wg = 0, wb = 0;
      for (const [lx, ly, lz, li] of ls) {
        const q = (x - lx) ** 2 + (y - ly) ** 2 + (d.z - lz) ** 2;
        if (q > 120) continue;
        const k = (li / 55) / (1 + q * 0.18);
        wr += k; wg += k * 0.62; wb += k * 0.3;
      }
      // Light from the headlamp: a cone down the line toward the camera.
      if (hOn > 0 && x < hx) {
        const along = hx - x;
        const off = Math.hypot(y - hy, d.z - hz);
        const cone = Math.max(0, 1 - off / (0.6 + along * 0.14));
        const k = (hOn * cone * cone * 3) / (1 + along * 0.02);
        wr += k; wg += k * 0.96; wb += k * 0.86;
      }
      const a = d.a * 0.34;
      const r = Math.min(1, wr * a), g = Math.min(1, wg * a), b = Math.min(1, wb * a);
      col.set([r, g, b, r * 0.4, g * 0.4, b * 0.4], i * 6);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
}
