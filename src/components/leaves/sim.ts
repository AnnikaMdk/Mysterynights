import type { LeafSprite } from "./paint";

/**
 * Leaves in a breeze.
 *
 * Every leaf has a depth. Near leaves are larger, faster and fully opaque;
 * far ones are small, slow and paler, and are drawn first. Each one is
 * pushed by a wind that rises and falls, pulled toward it through drag (so it
 * speeds up and slows down rather than moving at a constant rate), swings
 * side to side, turns slowly, and tumbles: its width narrows through zero and
 * the paler underside shows as it turns over.
 *
 * Stepping is fixed at 120 per second, so a given moment always looks the
 * same however fast the screen draws. `at(ms)` relies on that.
 */

export type Leaf = {
  sprite: number;
  z: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  tumble: number;
  tumbleRate: number;
  swayPhase: number;
  swayRate: number;
  born: number;
};

export type Scene = {
  leaves: Leaf[];
  t: number;
  w: number;
  h: number;
  mode: "pass" | "drift";
  seed: number;
  /** Leaf size relative to a 1280 × 800 screen, so coverage holds on any. */
  k: number;
};

const DT = 1 / 120;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How long a page transition lasts, in seconds. */
export const PASS_SECONDS = 1.6;

/**
 * How large a leaf is drawn. In a pass the near ones are big, up to about
 * half the height of a laptop screen, because together they have to cover
 * it; ambient leaves stay small.
 */
export function scaleOf(leaf: Leaf, scene: Pick<Scene, "mode" | "k">) {
  return scene.mode === "pass" ? (1.5 + leaf.z * 2.2) * scene.k : 0.45 + leaf.z * 0.6;
}

/**
 * Which leaf to paint. Sprites are painted peepal, mango, ashoka, neem, in
 * that order (see paint.ts). A pass leans on the broad ones, which cover;
 * the small neem leaflets are there for texture.
 */
function pickSprite(r: () => number, sprites: number, mode: Scene["mode"]) {
  if (mode !== "pass" || sprites < 12) return Math.floor(r() * sprites);
  const u = r();
  const band = u < 0.42 ? [0, 3] : u < 0.74 ? [3, 6] : u < 0.88 ? [6, 8] : [8, 12];
  return band[0] + Math.floor(r() * (band[1] - band[0]));
}

/**
 * The veil of page colour behind the leaves: 0 to 1. It rises as the leaves
 * arrive, holds briefly while they are thickest, and clears to show the new
 * page while they are still leaving.
 */
export function veilAt(t: number) {
  const ease = (k: number) => k * k * (3 - 2 * k);
  if (t < 0.15) return 0;
  if (t < 0.42) return ease((t - 0.15) / 0.27) * 0.92;
  if (t < 0.68) return 0.92;
  if (t < 1.1) return 0.92 * (1 - ease((t - 0.68) / 0.42));
  return 0;
}

function spawn(r: () => number, w: number, h: number, sprites: number, mode: Scene["mode"], born: number): Leaf {
  const z = Math.pow(r(), 0.8);
  let x: number;
  let y: number;
  if (mode === "pass") {
    // A deep band of foliage waiting off the left edge, taller than the
    // screen. The breeze carries the whole band across, so for a moment the
    // page is covered, and then it is carried off the right.
    x = -w * (0.08 + r() * 1.05);
    y = h * (-0.25 + r() * 1.4) - (x / w) * h * 0.12;
  } else {
    x = (r() * 1.2 - 0.2) * w;
    y = -h * (0.05 + r() * 0.2);
  }
  return {
    sprite: pickSprite(r, sprites, mode),
    z,
    x,
    y,
    // A pass begins already moving, slowly, as if the breeze had started
    // before the page changed.
    vx: mode === "pass" ? w * (1.3 + r() * 0.4) : 0,
    vy: 0,
    angle: r() * Math.PI * 2,
    spin: (r() - 0.5) * (mode === "pass" ? 2.2 : 0.8),
    tumble: r() * Math.PI * 2,
    tumbleRate: (0.6 + r() * 2.2) * (r() < 0.5 ? 1 : -1) * (mode === "pass" ? 1 : 0.5),
    swayPhase: r() * Math.PI * 2,
    swayRate: 1.2 + r() * 1.8,
    born,
  };
}

export function makeScene(w: number, h: number, sprites: number, mode: Scene["mode"], seed = 11): Scene {
  const r = rng(seed);
  const area = (w * h) / (1280 * 800);
  const count = mode === "pass" ? 110 : Math.round(5 + 4 * Math.min(1.2, area));
  const k = Math.min(1.5, Math.max(0.55, Math.sqrt(area)));
  const leaves: Leaf[] = [];
  for (let i = 0; i < count; i++) {
    const leaf = spawn(r, w, h, sprites, mode, 0);
    if (mode === "drift") leaf.y = (r() * 1.1 - 0.1) * h; // already in the air
    leaves.push(leaf);
  }
  leaves.sort((a, b) => a.z - b.z);
  return { leaves, t: 0, w, h, mode, seed, k };
}

/** The breeze at a moment: mostly sideways, gusting. */
function wind(scene: Scene, t: number) {
  const { w, h } = scene;
  if (scene.mode === "pass") {
    // Rises quickly, then eases back a little, then picks up to clear them.
    const rise = 0.7 + 0.3 * Math.min(1, t / 0.3);
    const gust = rise * (0.9 + 0.14 * Math.sin(t * 4.2 - 1));
    return { x: w * 1.9 * gust, y: h * 0.18 * gust };
  }
  return { x: w * (0.035 + 0.025 * Math.sin(t * 0.37)), y: h * 0.03 };
}

function step(scene: Scene, r: () => number) {
  const t = scene.t;
  const wv = wind(scene, t);
  for (const leaf of scene.leaves) {
    // Far leaves are pushed less and fall slower. In a pass the spread is
    // narrower, or the far ones would still be on screen at the end.
    const depth = scene.mode === "pass" ? 0.78 + leaf.z * 0.44 : 0.4 + leaf.z * 0.8;
    const drag = 2.2 + leaf.z * 1.4;
    const sway = Math.sin(t * leaf.swayRate + leaf.swayPhase);
    // A leaf edge-on to the wind slips sideways; flat to it, it floats.
    const flat = Math.abs(Math.cos(leaf.tumble));
    const swing = scene.mode === "pass" ? 0.32 : 0.18;
    const ax = drag * (wv.x * depth - leaf.vx) + sway * scene.w * swing * depth * (1 - flat * 0.5);
    const ay = drag * (wv.y * depth - leaf.vy) + scene.h * 0.05 * depth * (1 - flat * 0.6) + Math.cos(t * leaf.swayRate * 0.7 + leaf.swayPhase) * scene.h * 0.12;
    leaf.vx += ax * DT;
    leaf.vy += ay * DT;
    leaf.x += leaf.vx * DT;
    leaf.y += leaf.vy * DT;
    leaf.angle += (leaf.spin + sway * 0.35) * DT;
    leaf.tumble += leaf.tumbleRate * (0.6 + 0.4 * Math.abs(sway)) * DT;

    if (scene.mode === "drift") {
      const s = scaleOf(leaf, scene);
      const gone = leaf.x > scene.w + 220 * s || leaf.y > scene.h + 220 * s;
      if (gone) Object.assign(leaf, spawn(r, scene.w, scene.h, 12, "drift", t), { sprite: leaf.sprite, z: leaf.z });
    }
  }
  scene.t += DT;
}

export function advance(scene: Scene, seconds: number) {
  const r = rng(scene.seed + Math.floor(scene.t * 10));
  const end = scene.t + seconds;
  while (scene.t < end) step(scene, r);
}

/**
 * Draw a scene. `veil` is the page colour to lay under the leaves; `dpr` is
 * the device pixel ratio the canvas was sized for.
 */
export function draw(
  g: CanvasRenderingContext2D,
  scene: Scene,
  sprites: LeafSprite[],
  veil: string | null,
  dpr: number,
) {
  const { w, h, t } = scene;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  if (veil && scene.mode === "pass") {
    const v = veilAt(t);
    if (v > 0) {
      g.globalAlpha = v;
      g.fillStyle = veil;
      g.fillRect(0, 0, w, h);
    }
  }
  for (const leaf of scene.leaves) {
    const sp = sprites[leaf.sprite % sprites.length];
    const s = scaleOf(leaf, scene);
    // Fade in as they appear, out at the end of a pass.
    let a = Math.min(1, (t - leaf.born) / 0.25);
    if (scene.mode === "pass") a *= 1 - Math.max(0, (t - (PASS_SECONDS - 0.35)) / 0.35);
    // Far leaves are paler, as through air. Near ones in a pass are solid.
    a *= scene.mode === "pass" ? 0.72 + leaf.z * 0.28 : 0.5 + leaf.z * 0.5;
    if (a <= 0.01) continue;
    const c = Math.cos(leaf.tumble);
    const sx = Math.sign(c || 1) * Math.max(0.12, Math.abs(c));
    g.globalAlpha = a;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(leaf.x, leaf.y);
    g.rotate(leaf.angle);
    g.scale(s * sx, s);
    g.drawImage(c >= 0 ? sp.face : sp.back, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
}
