/**
 * The local train for modern India: its coaches, the people in them, and
 * the station around it, painted onto offscreen canvases.
 *
 * Painting is the expensive part, so each coach is painted once per screen
 * height and kept. TrainPass.tsx only ever draws these images, moved along
 * the track.
 *
 * Plain JavaScript on purpose: it is canvas drawing from end to end, and
 * the shapes are easier to read without a type on every number.
 */

/** Where the train sits on the screen, as fractions of its height. */
export const ROOF = 0.085;
export const FLOOR = 0.885;

/**
 * The faces the app loaded with next/font. Their family names are hashed,
 * so the canvas has to ask the CSS variable for the real name.
 */
function face(variable, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// ---- The people on the train -------------------------------------
//
// A late local carries everyone: office workers going home, women in
// sarees and in salwar with a dupatta, an old man in a cap, a student
// with earphones, a mother with a child. Each is drawn as seen through a
// window at night: lit from the tube light above, so the top of the head
// and the shoulders catch the light and the face falls into shadow, with
// the warm interior glowing round them. Colours are real but muted, as
// clothes are under a single tube at one in the morning.

let crowdSeed = 1;
const crowdRnd = () => ((crowdSeed = (crowdSeed * 16807) % 2147483647) / 2147483647);
const pickOf = (list) => list[Math.floor(crowdRnd() * list.length)];

const SKIN = ["#5a3b2b", "#6e4a35", "#7d5640", "#8a6248", "#9a6f52", "#a87c5c", "#4a3024"];
const SHIRT = ["#3d4f63", "#6b2f36", "#c9bea6", "#4c5a3a", "#2b2a35", "#8a7a5a", "#5b4a6a", "#9a5a3a"];
const SAREE = ["#8a2a4a", "#b0782a", "#2a6a66", "#6a2a7a", "#a04a2a", "#3a5a8a"];
const HAIR = ["#120c0b", "#1c1311", "#2a1d18"];

// The kinds of passenger, and how often each turns up.
const KINDS = ["man", "man", "woman_saree", "woman_saree", "woman_salwar", "woman_salwar", "elder", "elder_woman", "student", "worker", "child"];

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c * k)));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

/**
 * One passenger. (x, y) is the centre of the head; `s` is the height of
 * the figure from the crown to the bottom of the frame they stand in.
 * `lean` turns the head a little. `who` picks the kind; left out, one is
 * chosen.
 */
function person(g, x, y, s, lean, who, floor) {
  const kind = who || pickOf(KINDS);
  if (floor) legs(g, x + lean * 0.3, y, s, kind, floor);
  const child = kind === "child";
  const old = kind === "elder" || kind === "elder_woman";
  const woman = kind.startsWith("woman") || kind === "elder_woman";
  const k = child ? 0.7 : 1;                       // a child is smaller, with a bigger head for its size
  const hr = s * (child ? 0.15 : 0.12);           // head radius
  const sw = s * (child ? 0.32 : woman ? 0.46 : 0.54) * k;   // shoulder width
  const skin = pickOf(SKIN);
  const cloth = woman && kind !== "woman_salwar" && kind !== "elder_woman" ? pickOf(SAREE) : pickOf(SHIRT);
  const hair = old ? (crowdRnd() > 0.4 ? "#bdb6ad" : "#8e8780") : pickOf(HAIR);
  const stoop = old ? s * 0.03 : 0;
  const hx = x + lean, hy = y + stoop;
  const neckY = hy + hr * 0.95, shY = hy + hr * 1.55;

  // The arm raised to the overhead rail, for some of the standing ones.
  const reaching = !child && crowdRnd() > 0.55;
  if (reaching) {
    g.strokeStyle = shade(cloth, 0.55); g.lineWidth = s * 0.07; g.lineCap = "round";
    g.beginPath(); g.moveTo(hx + sw * 0.4, shY + s * 0.02); g.quadraticCurveTo(hx + sw * 0.55, hy - hr * 0.5, hx + sw * 0.42, hy - hr * 3.2); g.stroke();
    g.fillStyle = shade(skin, 0.7); g.beginPath(); g.arc(hx + sw * 0.42, hy - hr * 3.3, s * 0.035, 0, Math.PI * 2); g.fill();
  }

  // Long hair and a braid fall behind the shoulders, so they go first.
  if (woman && !old && kind === "woman_salwar" && crowdRnd() > 0.4) {
    g.fillStyle = hair; g.beginPath(); g.ellipse(hx - lean * 0.3, hy + hr * 1.6, hr * 1.05, hr * 1.9, 0, 0, Math.PI * 2); g.fill();
  }

  // Body: shoulders and chest, the cloth darker below where the light falls off.
  const body = g.createLinearGradient(0, shY, 0, y + s);
  body.addColorStop(0, shade(cloth, 0.95)); body.addColorStop(1, shade(cloth, 0.4));
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(hx - sw / 2, y + s);
  g.quadraticCurveTo(hx - sw / 2 - s * 0.02, shY + s * 0.04, hx - sw * 0.28, shY);
  g.quadraticCurveTo(hx, shY - s * 0.025, hx + sw * 0.28, shY);
  g.quadraticCurveTo(hx + sw / 2 + s * 0.02, shY + s * 0.04, hx + sw / 2, y + s);
  g.closePath(); g.fill();

  // Neck.
  g.fillStyle = shade(skin, 0.55); g.fillRect(hx - hr * 0.38, neckY - hr * 0.2, hr * 0.76, shY - neckY + hr * 0.3);

  // What they are wearing.
  if (kind === "woman_saree" || (kind === "elder_woman" && crowdRnd() > 0.3)) {
    // The pallu: a band across the body and over the left shoulder, with a
    // border catching the light.
    const pallu = kind === "elder_woman" ? "#d8d0c0" : shade(cloth, 1.15);
    g.fillStyle = pallu;
    g.beginPath(); g.moveTo(hx + sw * 0.5, y + s * 0.95); g.lineTo(hx - sw * 0.05, shY - s * 0.01); g.lineTo(hx - sw * 0.34, shY + s * 0.01); g.lineTo(hx + sw * 0.25, y + s); g.closePath(); g.fill();
    g.strokeStyle = "rgba(230, 190, 110, 0.8)"; g.lineWidth = Math.max(1, s * 0.012);
    g.beginPath(); g.moveTo(hx + sw * 0.5, y + s * 0.95); g.lineTo(hx - sw * 0.05, shY - s * 0.01); g.stroke();
    if (kind === "elder_woman") {             // drawn up over the head
      g.fillStyle = pallu; g.beginPath(); g.ellipse(hx, hy - hr * 0.1, hr * 1.25, hr * 1.2, 0, Math.PI, 0); g.fill();
    }
  } else if (kind === "woman_salwar") {
    // A dupatta across both shoulders, in a V.
    g.strokeStyle = shade(pickOf(SAREE), 1.05); g.lineWidth = s * 0.06; g.lineCap = "round";
    g.beginPath(); g.moveTo(hx - sw * 0.42, shY + s * 0.03); g.quadraticCurveTo(hx, shY + s * 0.2, hx + sw * 0.42, shY + s * 0.03); g.stroke();
  } else if (kind === "man" || kind === "worker" || kind === "elder") {
    // A collar opening at the neck, and on some a pocket.
    g.fillStyle = shade(skin, 0.5);
    g.beginPath(); g.moveTo(hx - hr * 0.45, shY - s * 0.01); g.lineTo(hx, shY + s * 0.09); g.lineTo(hx + hr * 0.45, shY - s * 0.01); g.fill();
    g.strokeStyle = shade(cloth, 1.25); g.lineWidth = Math.max(1, s * 0.01);
    g.beginPath(); g.moveTo(hx - hr * 0.55, shY - s * 0.015); g.lineTo(hx - hr * 0.1, shY + s * 0.06); g.moveTo(hx + hr * 0.55, shY - s * 0.015); g.lineTo(hx + hr * 0.1, shY + s * 0.06); g.stroke();
    if (kind === "worker") {                  // a bag across the chest
      g.strokeStyle = "#2a1e18"; g.lineWidth = s * 0.035;
      g.beginPath(); g.moveTo(hx - sw * 0.35, shY); g.lineTo(hx + sw * 0.4, y + s * 0.9); g.stroke();
    }
  } else if (kind === "student") {
    // A hood behind the neck and the straps of a backpack.
    g.fillStyle = shade(cloth, 0.7); g.beginPath(); g.ellipse(hx, shY - s * 0.005, sw * 0.3, s * 0.05, 0, Math.PI, 0); g.fill();
    g.strokeStyle = "#1a1418"; g.lineWidth = s * 0.04;
    g.beginPath(); g.moveTo(hx - sw * 0.3, shY); g.lineTo(hx - sw * 0.32, y + s); g.moveTo(hx + sw * 0.3, shY); g.lineTo(hx + sw * 0.32, y + s); g.stroke();
  } else if (child) {
    // A school bag strap.
    g.strokeStyle = "#3a5a8a"; g.lineWidth = s * 0.03;
    g.beginPath(); g.moveTo(hx + sw * 0.3, shY); g.lineTo(hx + sw * 0.32, y + s); g.stroke();
  }

  // Head: the face mostly in shadow, the light on the crown.
  const face = g.createLinearGradient(0, hy - hr, 0, hy + hr);
  face.addColorStop(0, shade(skin, 1.05)); face.addColorStop(0.55, shade(skin, 0.7)); face.addColorStop(1, shade(skin, 0.5));
  g.fillStyle = face;
  g.beginPath(); g.ellipse(hx, hy, hr * 0.86, hr, 0, 0, Math.PI * 2); g.fill();
  // Ears.
  g.fillStyle = shade(skin, 0.6);
  g.beginPath(); g.ellipse(hx - hr * 0.86, hy + hr * 0.05, hr * 0.14, hr * 0.24, 0, 0, Math.PI * 2); g.ellipse(hx + hr * 0.86, hy + hr * 0.05, hr * 0.14, hr * 0.24, 0, 0, Math.PI * 2); g.fill();

  // Hair, by kind.
  g.fillStyle = hair;
  if (kind === "elder" && crowdRnd() > 0.5) {
    // Bald on top, a band of white at the sides; on some a cap instead.
    if (crowdRnd() > 0.5) { g.fillStyle = "#e8e2d6"; g.beginPath(); g.ellipse(hx, hy - hr * 0.55, hr * 0.9, hr * 0.5, 0, Math.PI, 0); g.fill(); g.fillRect(hx - hr * 0.9, hy - hr * 0.58, hr * 1.8, hr * 0.18); }
    else { g.beginPath(); g.ellipse(hx - hr * 0.72, hy - hr * 0.05, hr * 0.2, hr * 0.42, 0, 0, Math.PI * 2); g.ellipse(hx + hr * 0.72, hy - hr * 0.05, hr * 0.2, hr * 0.42, 0, 0, Math.PI * 2); g.fill(); }
  } else if (kind === "elder_woman") {
    g.beginPath(); g.ellipse(hx, hy - hr * 0.45, hr * 0.88, hr * 0.6, 0, Math.PI, 0); g.fill();
  } else if (woman) {
    // Parted hair, drawn down at the sides; a bun at the back with jasmine.
    g.beginPath(); g.ellipse(hx, hy - hr * 0.3, hr * 0.95, hr * 0.82, 0, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(hx + hr * 0.92, hy + hr * 0.25); g.lineTo(hx + hr * 0.7, hy - hr * 0.1); g.lineTo(hx - hr * 0.7, hy - hr * 0.1); g.lineTo(hx - hr * 0.92, hy + hr * 0.25); g.closePath(); g.fill();
    g.strokeStyle = shade(skin, 0.9); g.lineWidth = Math.max(1, hr * 0.06); g.beginPath(); g.moveTo(hx, hy - hr * 1.05); g.lineTo(hx, hy - hr * 0.55); g.stroke();
    if (kind === "woman_saree" && crowdRnd() > 0.35) {
      g.fillStyle = hair; g.beginPath(); g.arc(hx + hr * 0.75 * Math.sign(lean || 1), hy - hr * 0.55, hr * 0.42, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f4efe2";
      for (let f = 0; f < 5; f++) { g.beginPath(); g.arc(hx + hr * (0.5 + f * 0.12) * Math.sign(lean || 1), hy - hr * (0.95 - f * 0.08), hr * 0.07, 0, Math.PI * 2); g.fill(); }
    }
    // A bindi, small, catching the light.
    if (crowdRnd() > 0.4) { g.fillStyle = "#a0202a"; g.beginPath(); g.arc(hx, hy - hr * 0.28, hr * 0.06, 0, Math.PI * 2); g.fill(); }
  } else if (kind === "worker" && crowdRnd() > 0.4) {
    // A cap with a brim.
    g.fillStyle = pickOf(["#2a3a5a", "#5a2a2a", "#3a3a2a"]);
    g.beginPath(); g.ellipse(hx, hy - hr * 0.45, hr * 0.92, hr * 0.62, 0, Math.PI, 0); g.fill();
    g.fillRect(hx - hr * 0.2, hy - hr * 0.5, hr * 1.35, hr * 0.14);
  } else {
    // Short hair, a little off the forehead.
    g.beginPath(); g.ellipse(hx, hy - hr * 0.42, hr * 0.92, hr * 0.66, 0, Math.PI, 0); g.fill();
    g.beginPath(); g.ellipse(hx + lean * 0.2, hy - hr * 0.55, hr * 0.8, hr * 0.3, 0, 0, Math.PI); g.fill();
  }

  // A moustache on some of the men.
  if ((kind === "man" || kind === "elder" || kind === "worker") && crowdRnd() > 0.45) {
    g.fillStyle = old ? "#c8c2b8" : hair;
    g.beginPath(); g.ellipse(hx, hy + hr * 0.42, hr * 0.34, hr * 0.09, 0, 0, Math.PI * 2); g.fill();
  }
  // Spectacles on the old, and on a few others.
  if (old || crowdRnd() > 0.85) {
    g.strokeStyle = "rgba(230, 215, 190, 0.75)"; g.lineWidth = Math.max(1, hr * 0.07);
    g.beginPath(); g.arc(hx - hr * 0.33, hy + hr * 0.05, hr * 0.22, 0, Math.PI * 2); g.moveTo(hx + hr * 0.55, hy + hr * 0.05); g.arc(hx + hr * 0.33, hy + hr * 0.05, hr * 0.22, 0, Math.PI * 2); g.stroke();
  }

  // Earphones on the student; a phone lighting the face from below on others.
  if (kind === "student") {
    g.strokeStyle = "rgba(240, 240, 240, 0.8)"; g.lineWidth = Math.max(1, hr * 0.05);
    g.beginPath(); g.moveTo(hx - hr * 0.8, hy + hr * 0.2); g.quadraticCurveTo(hx - hr * 0.6, shY + s * 0.04, hx - hr * 0.1, shY + s * 0.12); g.stroke();
  }
  if (!child && !reaching && crowdRnd() > 0.7) {
    const px = hx + hr * 0.2, py = shY + s * 0.06;
    g.fillStyle = "#cfe8ff"; g.fillRect(px - hr * 0.25, py, hr * 0.5, hr * 0.75);
    const glow = g.createRadialGradient(px, py, 0, px, py, hr * 1.6);
    glow.addColorStop(0, "rgba(190, 225, 255, 0.35)"); glow.addColorStop(1, "rgba(190, 225, 255, 0)");
    g.fillStyle = glow; g.fillRect(px - hr * 1.6, py - hr * 1.8, hr * 3.2, hr * 3.2);
  }

  // The tube light above: a rim of light along the crown and shoulders.
  g.strokeStyle = "rgba(255, 236, 200, 0.55)"; g.lineWidth = Math.max(1, s * 0.012);
  g.beginPath(); g.ellipse(hx, hy, hr * 0.88, hr * 1.02, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  g.beginPath(); g.moveTo(hx - sw * 0.28, shY); g.quadraticCurveTo(hx, shY - s * 0.025, hx + sw * 0.28, shY); g.stroke();
}

/**
 * Below the waist, for someone standing full length in a doorway: a
 * saree falls to the floor in pleats, a kurta reaches the knee over
 * trousers, men stand in trousers, a child in shorts. Drawn first, so the
 * body sits over it.
 */
function legs(g, x, y, s, kind, floor) {
  const waist = y + s * 0.95;
  if (floor <= waist) return;
  const woman = kind.startsWith("woman") || kind === "elder_woman";
  const child = kind === "child";
  const w = s * (child ? 0.26 : woman ? 0.4 : 0.42);
  const cloth = kind === "woman_saree" || kind === "elder_woman" ? pickOf(SAREE) : pickOf(SHIRT);
  if (kind === "woman_saree" || kind === "elder_woman") {
    const sk = g.createLinearGradient(0, waist, 0, floor);
    sk.addColorStop(0, shade(cloth, 0.8)); sk.addColorStop(1, shade(cloth, 0.35));
    g.fillStyle = sk;
    g.beginPath(); g.moveTo(x - w * 0.5, waist); g.lineTo(x - w * 0.62, floor); g.lineTo(x + w * 0.62, floor); g.lineTo(x + w * 0.5, waist); g.closePath(); g.fill();
    g.strokeStyle = shade(cloth, 1.2); g.lineWidth = Math.max(1, s * 0.01);
    for (let p = -2; p <= 2; p++) { g.beginPath(); g.moveTo(x + p * w * 0.08, waist + (floor - waist) * 0.35); g.lineTo(x + p * w * 0.12, floor); g.stroke(); }   // the pleats
    g.strokeStyle = "rgba(230, 190, 110, 0.7)"; g.beginPath(); g.moveTo(x - w * 0.62, floor - 3); g.lineTo(x + w * 0.62, floor - 3); g.stroke();   // the border
    return;
  }
  const trouser = woman ? pickOf(["#d8cfc0", "#c9bea6", "#e2d8c8"]) : pickOf(["#2a2630", "#3a3540", "#4a4038", "#1e1c22"]);
  const knee = woman ? waist + (floor - waist) * 0.45 : child ? waist + (floor - waist) * 0.4 : waist;
  // two legs, a gap between them, darker toward the floor
  const lg = g.createLinearGradient(0, waist, 0, floor);
  lg.addColorStop(0, shade(trouser, 0.85)); lg.addColorStop(1, shade(trouser, 0.4));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(x - w * 0.46, waist); g.lineTo(x - w * 0.4, floor); g.lineTo(x - w * 0.06, floor); g.lineTo(x - w * 0.02, waist + (floor - waist) * 0.12); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x + w * 0.46, waist); g.lineTo(x + w * 0.4, floor); g.lineTo(x + w * 0.06, floor); g.lineTo(x + w * 0.02, waist + (floor - waist) * 0.12); g.closePath(); g.fill();
  if (child) {                       // bare legs below shorts
    g.fillStyle = shade(pickOf(SKIN), 0.55); g.fillRect(x - w * 0.36, knee, w * 0.22, floor - knee); g.fillRect(x + w * 0.14, knee, w * 0.22, floor - knee);
  }
  if (woman) {                       // a kurta down to the knee
    g.fillStyle = shade(cloth, 0.7);
    g.beginPath(); g.moveTo(x - w * 0.5, waist); g.lineTo(x - w * 0.58, knee); g.lineTo(x + w * 0.58, knee); g.lineTo(x + w * 0.5, waist); g.closePath(); g.fill();
  }
  // feet: sandals, dark
  g.fillStyle = "#140d0c"; g.fillRect(x - w * 0.46, floor - 4, w * 0.4, 4); g.fillRect(x + w * 0.06, floor - 4, w * 0.4, 4);
}

/**
 * A mother and her child together in a doorway or a window: the child in
 * front, lower down.
 */
function pair(g, x, y, s, floor) {
  person(g, x, y, s, -2, pickOf(["woman_saree", "woman_salwar"]), floor);
  person(g, x + s * 0.16, y + s * 0.7, s * 0.6, 2, "child", floor);
}

/**
 * One coach, `h` tall. `nose` puts a driving cab at one end: a rounded
 * front, a windscreen, a destination board, and either headlights or red
 * tail lamps (`lamps`). `flip` puts that end on the right. The shapes
 * are mirrored; the lettering never is.
 */
function coach(h, nose, seed, flip = false, lamps = "head") {
  const w = Math.round(h * 2.25);
  const d = Math.min(1.5, devicePixelRatio || 1);
  const c = document.createElement("canvas");
  c.width = w * d; c.height = h * d;
  const g = c.getContext("2d"); g.scale(d, d);
  if (flip) { g.translate(w, 0); g.scale(-1, 1); }
  // Lettering is drawn unmirrored, at the mirrored place.
  const text = (str, x, y) => {
    g.save(); g.setTransform(d, 0, 0, d, 0, 0);
    const tw = g.measureText(str).width;
    g.fillText(str, flip ? w - x - tw : x, y);
    g.restore();
  };
  let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  crowdSeed = seed * 7919 + 13;          // the same people every time this coach is painted

  const top = h * 0.07, bot = h * 0.86, roofR = h * 0.09;
  const noseW = nose ? w * 0.13 : 0;

  // The body outline: a curved roof, and on a cab a nose that rounds
  // over at the top and slopes back at the windscreen.
  const body = new Path2D();
  if (nose) {
    body.moveTo(noseW, top);
    body.lineTo(w - roofR, top); body.quadraticCurveTo(w, top, w, top + roofR);
    body.lineTo(w, bot); body.lineTo(w * 0.012, bot);
    body.lineTo(0, h * 0.62);
    body.quadraticCurveTo(-w * 0.004, h * 0.3, noseW * 0.45, h * 0.13);
    body.quadraticCurveTo(noseW * 0.7, top, noseW, top);
  } else {
    body.moveTo(roofR, top); body.lineTo(w - roofR, top); body.quadraticCurveTo(w, top, w, top + roofR);
    body.lineTo(w, bot); body.lineTo(0, bot); body.lineTo(0, top + roofR); body.quadraticCurveTo(0, top, roofR, top);
  }

  // Roof: dark, with a pantograph base and ventilators.
  g.fillStyle = "#170f12"; g.fill(body);
  g.save(); g.clip(body);

  // The painted steel, lit from the platform lamps above: lighter at the
  // top, falling into shadow toward the floor.
  const paintG = g.createLinearGradient(0, top, 0, bot);
  paintG.addColorStop(0, "#6a3349"); paintG.addColorStop(0.12, "#55263a");
  paintG.addColorStop(0.7, "#45202f"); paintG.addColorStop(1, "#2e1520");
  g.fillStyle = paintG; g.fillRect(0, top + h * 0.035, w, bot - top);
  // Panel seams and ribbing, then a sheen where the lamps catch the curve.
  for (let x = noseW + h * 0.02; x < w; x += h * 0.028) {
    g.fillStyle = "rgba(255,255,255,0.03)"; g.fillRect(x, top, 1.2, bot - top);
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x + 2, top, 1, bot - top);
  }
  for (const px of [0.2, 0.47, 0.74]) { g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(w * px, top + h * 0.04, 1.5, bot - top); }
  const sheen = g.createLinearGradient(0, top, 0, top + h * 0.12);
  sheen.addColorStop(0, "rgba(255, 220, 190, 0.32)"); sheen.addColorStop(1, "rgba(255, 220, 190, 0)");
  g.fillStyle = sheen; g.fillRect(0, top, w, h * 0.12);
  // Rain gutter, livery band and a thin cream line.
  g.fillStyle = "#1f0d16"; g.fillRect(0, top + h * 0.045, w, 3);
  g.fillStyle = "#d8902f"; g.fillRect(0, h * 0.63, w, h * 0.05);
  g.fillStyle = "rgba(255, 230, 190, 0.35)"; g.fillRect(0, h * 0.63, w, 1.5);
  g.fillStyle = "#e9dcc2"; g.fillRect(0, h * 0.695, w, h * 0.01);

  // The light inside this coach: each one a little different.
  const warmth = 0.82 + rnd() * 0.25;
  const lit = (y0, y1, a = 1) => {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, `rgba(255, 238, 200, ${a * warmth})`);
    gr.addColorStop(0.25, `rgba(244, 196, 120, ${a * warmth})`);
    gr.addColorStop(1, `rgba(150, 88, 44, ${a})`);
    return gr;
  };

  // Doorways, open as on a local, with people standing in them.
  const doors = nose ? [w * 0.24, w * 0.83] : [w * 0.06, w * 0.82];
  for (const dx of doors) {
    const dw = w * 0.11, dy = h * 0.18;
    g.fillStyle = lit(dy, bot); g.fillRect(dx, dy, dw, bot - dy);
    g.fillStyle = "rgba(255,255,255,0.95)"; g.fillRect(dx + dw * 0.1, dy + 4, dw * 0.8, 3);  // tube light
    g.fillStyle = "#cbbca8"; g.fillRect(dx + dw * 0.48, dy, 3, bot - dy);                    // the pole
    // Two or three standing in the doorway, as on any local at night;
    // sometimes a mother with her child.
    // Full length, standing on the coach floor. s is sized from the
    // door so a figure is about seven heads tall.
    const fl = bot - 2, fs = Math.max(0, fl - dy) * 0.42;
    if (rnd() > 0.7) pair(g, dx + dw * 0.34, dy + (fl - dy) * 0.14, fs, fl);
    else if (rnd() > 0.15) person(g, dx + dw * 0.3, dy + (fl - dy) * 0.13, fs, -3, undefined, fl);
    if (rnd() > 0.3) person(g, dx + dw * 0.74, dy + (fl - dy) * 0.17, fs * 0.95, 3, undefined, fl);
    g.strokeStyle = "#1c0b14"; g.lineWidth = 4; g.strokeRect(dx, dy, dw, bot - dy);
    g.fillStyle = "rgba(255, 230, 190, 0.25)"; g.fillRect(dx - 3, dy, 2, bot - dy);           // the lit edge of the frame
  }

  // Windows: barred, each its own rectangle of light, passengers behind.
  const first = nose ? 0.38 : 0.2, step = 0.11;
  for (let i = 0; i < 5; i++) {
    const wx = w * (first + i * step);
    if (doors.some((dx) => wx + w * 0.09 > dx - 4 && wx < dx + w * 0.11 + 4)) continue;
    const wy = h * 0.25, ww = w * 0.085, wh = h * 0.25;
    g.fillStyle = lit(wy, wy + wh); rr(g, wx, wy, ww, wh, 5); g.fill();
    g.save(); rr(g, wx, wy, ww, wh, 5); g.clip();
    // Head and shoulders filling the window, as you see people on a
    // train that is passing close.
    if (rnd() > 0.12) person(g, wx + ww * 0.3, wy + wh * 0.4, wh * 1.25, -2);
    if (rnd() > 0.35) person(g, wx + ww * 0.76, wy + wh * 0.48, wh * 1.1, 2);
    g.restore();
    g.strokeStyle = "#1c0b14"; g.lineWidth = 2.4;
    for (let k = 1; k <= 4; k++) { g.beginPath(); g.moveTo(wx, wy + (wh * k) / 5); g.lineTo(wx + ww, wy + (wh * k) / 5); g.stroke(); }
    g.lineWidth = 5; rr(g, wx, wy, ww, wh, 5); g.stroke();
    g.fillStyle = "rgba(255, 235, 200, 0.18)"; g.fillRect(wx + 3, wy + wh + 3, ww - 6, 2);   // light spilling onto the sill
  }

  // Number and name, painted on.
  g.fillStyle = "#ebdfc8"; g.font = `700 ${Math.round(h * 0.032)}px ${face("--font-mukta", "sans-serif")}`;
  text(`MN ${3011 + Math.floor(rnd() * 80)}`, w * (nose ? 0.4 : 0.22), h * 0.78);
  text("रहस्य लोकल", w * 0.56, h * 0.78);

  if (nose) {
    // Windscreen, raked back, with the driver against the cab light and a
    // streak of reflected lamp across the glass.
    const ws = new Path2D();
    ws.moveTo(noseW * 0.3, h * 0.2); ws.lineTo(noseW * 1.05, h * 0.17); ws.lineTo(noseW * 1.05, h * 0.47); ws.lineTo(w * 0.006, h * 0.5); ws.closePath();
    const glass = g.createLinearGradient(0, h * 0.17, 0, h * 0.5);
    glass.addColorStop(0, "#2a2430"); glass.addColorStop(1, "#141018");
    g.fillStyle = glass; g.fill(ws);
    g.save(); g.clip(ws); person(g, noseW * 0.8, h * 0.31, h * 0.2, 0, "worker"); g.restore();
    g.strokeStyle = "rgba(255, 240, 220, 0.35)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(noseW * 0.4, h * 0.42); g.lineTo(noseW * 1.0, h * 0.22); g.stroke();
    g.strokeStyle = "#1c0b14"; g.lineWidth = 4; g.stroke(ws);
    // Destination board, amber, above the windscreen.
    g.fillStyle = "#0a0608"; rr(g, noseW * 0.42, h * 0.095, noseW * 0.8, h * 0.055, 3); g.fill();
    g.fillStyle = "#ffb347"; g.font = `700 ${Math.round(h * 0.03)}px ${face("--font-courier-prime", "monospace")}`;
    text(lamps === "head" ? "RAHASYA NGR" : "LOCAL", noseW * 0.47, h * 0.137);
    // The cab's side window and door.
    g.fillStyle = "#231a20"; rr(g, noseW * 1.3, h * 0.22, w * 0.06, h * 0.2, 4); g.fill();
    g.strokeStyle = "#1c0b14"; g.lineWidth = 3; g.strokeRect(noseW * 1.2, h * 0.17, w * 0.085, bot - h * 0.17);
    // Headlights low on the nose and a marker lamp above, or, at the
    // back of the train, the same places burning red.
    for (const [lx, ly, r] of [[w * 0.012, h * 0.58, h * 0.03], [noseW * 0.5, h * 0.12, h * 0.012]]) {
      if (lamps === "head") {
        g.fillStyle = "#fffbe8"; g.beginPath(); g.arc(lx + r, ly, r, 0, Math.PI * 2); g.fill();
      } else {
        const red = g.createRadialGradient(lx + r, ly, 0, lx + r, ly, r * 2.2);
        red.addColorStop(0, "rgba(255, 80, 60, 1)"); red.addColorStop(1, "rgba(255, 40, 30, 0)");
        g.fillStyle = red; g.fillRect(lx - r * 1.4, ly - r * 2.2, r * 4.4, r * 4.4);
      }
    }
  }
  g.restore();

  // Underframe: boxes, pipes, two bogies with wheels and springs.
  g.fillStyle = "#120b0e"; g.fillRect(nose ? w * 0.02 : 0, bot, nose ? w * 0.98 : w, h * 0.06);
  for (let x = w * 0.3; x < w * 0.7; x += w * 0.09) { g.fillStyle = "#1d1417"; g.fillRect(x, bot + h * 0.01, w * 0.06, h * 0.045); }
  g.strokeStyle = "#3a3032"; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.1, bot + h * 0.055); g.lineTo(w * 0.9, bot + h * 0.055); g.stroke();
  for (const bx of [w * 0.17, w * 0.83]) {
    g.fillStyle = "#1d1417"; g.fillRect(bx - w * 0.085, bot + h * 0.025, w * 0.17, h * 0.06);
    for (const wx of [bx - w * 0.048, bx + w * 0.048]) {
      g.fillStyle = "#0a0607"; g.beginPath(); g.arc(wx, bot + h * 0.1, h * 0.052, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#8a7f78"; g.lineWidth = 2.5; g.beginPath(); g.arc(wx, bot + h * 0.1, h * 0.046, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#3a3230"; g.beginPath(); g.arc(wx, bot + h * 0.1, h * 0.013, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = "#4a3e3a"; g.lineWidth = 3; g.beginPath();
    for (let k = 0; k < 6; k++) g.lineTo(bx - 7 + (k % 2) * 14, bot + h * 0.03 + k * h * 0.006);
    g.stroke();
  }
  return { c, w, h };
}

/**
 * The train, listed from its front. Going forward it runs right to left,
 * so the front cab has its nose on the left; going back it runs the
 * other way and every cab is turned round.
 */
let paint = null, paintedFor = 0;

export function train(H, dir) {
  // Never smaller than a doorway can be drawn in; a zero height made
  // negative sizes.
  const h = Math.max(120, Math.round(H * (FLOOR - ROOF)));
  if (!paint || paintedFor !== h) {
    const mids = [11, 23, 37, 41, 53].map((sd) => coach(h, false, sd));
    paint = {
      1: [coach(h, true, 7, false, "head"), ...mids, coach(h, true, 7, true, "tail")],
      [-1]: [coach(h, true, 7, true, "head"), ...mids, coach(h, true, 7, false, "tail")],
    };
    paintedFor = h;
  }
  return paint[dir];
}

// The station around the train: roof and tube lights above, the wet
// platform below. Painted once per screen size.
let scene = null, sceneFor = "";
export function station(W, H) {
  const key = `${W}x${H}`;
  if (scene && sceneFor === key) return scene;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#0b0709"; g.fillRect(0, 0, W, H);
  // the roof: steel underside, girders, and a run of tube lights
  const roofH = H * ROOF;
  g.fillStyle = "#120c0f"; g.fillRect(0, 0, W, roofH);
  for (let x = 0; x < W; x += 120) { g.fillStyle = "#1f161a"; g.fillRect(x, 0, 6, roofH); }
  g.fillStyle = "#241a1f"; g.fillRect(0, roofH - 6, W, 6);
  for (let x = 40; x < W; x += 260) {
    g.fillStyle = "#fff3d8"; g.fillRect(x, roofH * 0.55, 110, 5);
    const gl = g.createRadialGradient(x + 55, roofH * 0.6, 0, x + 55, roofH * 0.6, 120);
    gl.addColorStop(0, "rgba(255, 236, 200, 0.22)"); gl.addColorStop(1, "rgba(255, 236, 200, 0)");
    g.fillStyle = gl; g.fillRect(x - 70, 0, 250, roofH + 60);
  }
  // the platform edge below: yellow line, then wet stone
  const fy = H * FLOOR;
  g.fillStyle = "#1a1316"; g.fillRect(0, fy, W, H - fy);
  g.fillStyle = "#c99a26"; g.fillRect(0, fy + (H - fy) * 0.08, W, Math.max(4, (H - fy) * 0.12));
  scene = { c, roofH, fy };
  sceneFor = key;
  return scene;
}
