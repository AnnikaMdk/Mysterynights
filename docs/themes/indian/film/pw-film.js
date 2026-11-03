// Old India's opening, as a function of time: under the banyan, through
// the gateway, past the peacock and the lotus pond, and straight up the
// path to stand before the bell gate of the temple.
// Leaves drift down the whole way.

export const DURATION = 14.0;
const FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const smooth = (x) => x * x * (3 - 2 * x);
const mix = (a, b, k) => a + (b - a) * k;

export function setupPW(T) {
  const { THREE, scene } = T;
  if (T.leafField) scene.remove(T.leafField);
  // A peepal leaf, painted: heart-shaped with a drawn-out tip, a midrib
  // and a few veins, in greens and dry golds.
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.translate(64, 64);
  g.beginPath();
  g.moveTo(0, 56);
  g.bezierCurveTo(-30, 30, -52, 4, -44, -22);
  g.bezierCurveTo(-36, -46, -10, -44, 0, -30);
  g.bezierCurveTo(10, -44, 36, -46, 44, -22);
  g.bezierCurveTo(52, 4, 30, 30, 0, 56);
  g.closePath();
  const grad = g.createLinearGradient(0, -40, 0, 56);
  grad.addColorStop(0, "#8a9a3a"); grad.addColorStop(0.6, "#6a7a2a"); grad.addColorStop(1, "#c09a3a");
  g.fillStyle = grad; g.fill();
  g.strokeStyle = "rgba(240, 230, 170, 0.5)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 56); g.stroke();
  for (let k = -3; k <= 3; k++) { if (!k) continue; g.beginPath(); g.moveTo(0, k * 10); g.quadraticCurveTo(Math.sign(k) * 20, k * 10 - 8, Math.sign(k) * 36, k * 6 - 14); g.lineWidth = 1; g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const N = 420;
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 });
  const field = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.16), m, N);
  field.frustumCulled = false;
  const tint = new THREE.Color();
  T.leaves = [];
  for (let i = 0; i < N; i++) {
    T.leaves.push({ x: -10 + Math.random() * 80, y0: Math.random() * 9, z: -6 + Math.random() * 12, s: 0.6 + Math.random() * 0.6, ph: Math.random() * 6.28, spin: 0.6 + Math.random() * 1.6 });
    field.setColorAt(i, tint.setHSL(0.12 + Math.random() * 0.1, 0.5, 0.45 + Math.random() * 0.2));
  }
  scene.add(field);
  T.leafField = field;
}

function leavesAt(T, t) {
  const { THREE } = T;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  T.leaves.forEach((L, i) => {
    const y = (((L.y0 - t * 0.7 * L.s) % 9) + 9) % 9;
    p.set(L.x + Math.sin(t * 0.9 + L.ph) * 0.6 + t * 0.35, y, L.z + Math.cos(t * 0.7 + L.ph) * 0.4);
    e.set(t * L.spin + L.ph, t * L.spin * 0.6, Math.sin(t + L.ph) * 0.8);
    q.setFromEuler(e); sc.setScalar(L.s * 1.2);
    m4.compose(p, q, sc); T.leafField.setMatrixAt(i, m4);
  });
  T.leafField.instanceMatrix.needsUpdate = true;
}

export function posePW(T, t) {
  const { cam } = T;
  // Walk: under the banyan (x -6), through the gateway (16), along the
  // pond (24 to 46), up the path to the temple's bell gate (~63).
  const walk = smooth(ramp(t, 0.8, 12.8));
  const px = mix(-6, 51, walk);
  const bob = Math.sin(t * 5.2) * 0.025 * (1 - ramp(t, 12.4, 13.2));
  cam.position.set(px, 1.6 + bob, mix(0.2, 0, walk));
  // Where you look: up into the roots at first, then straight ahead, and
  // up at the temple as you reach it.
  // Straight on, no turning aside: the peacock and the pond are seen in
  // passing.
  const up = smooth(ramp(t, 10.8, 13.4));
  const roots = 1 - smooth(ramp(t, 0.2, 1.6));
  const lx = px + 20;
  const lz = 0;
  const ly = mix(1.9, 3.0, up) + roots * 4.5;
  cam.lookAt(lx, ly, lz);
  leavesAt(T, t);
  T.showSea?.(t);
}

export function framePW(T, out, t, sub = 4) {
  const g = out.getContext("2d");
  const shutter = 0.12 / FPS;
  for (let j = 0; j < sub; j++) {
    posePW(T, t + (j / sub) * shutter);
    T.composer.render();
    g.globalAlpha = 1 / (j + 1);
    g.drawImage(T.r.domElement, 0, 0, out.width, out.height);
  }
  g.globalAlpha = 1;
}

export async function stillsPW(T, w, h, n, onProgress) {
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * DURATION;
    framePW(T, out, t);
    const b = await new Promise((ok) => out.toBlob(ok, "image/webp", 0.72));
    await fetch("/save?name=pw" + String(i).padStart(3, "0") + ".webp", { method: "POST", body: b });
    onProgress?.(i / n);
  }
}
