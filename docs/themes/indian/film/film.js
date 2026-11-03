// The opening shot, as a function of time, and its encoding to video.
// Each output frame averages several renders across the shutter, for real
// motion blur.

const FPS = 30;
export const DURATION = 13.8;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const smooth = (x) => x * x * (3 - 2 * x);

export async function setup(T) {
  const { makeRain } = await import("/rain.js?v=" + Date.now());
  makeRain(T);
  // The headlamp shows through the haze long before the engine does.
  T.headBulb.material.fog = false;
}

/** Puts the scene where it is at time t. */
export function pose(T, t, jitter = true) {
  const { cam, r } = T;
  // Eyes adjusting to the dark.
  r.toneMappingExposure = 0.15 + 1.1 * smooth(ramp(t, 0.2, 1.6));

  // Signal: red, a stillness, then green; back to red once the line is clear.
  const red = ramp(t, 0.7, 1.2) * (1 - ramp(t, 2.45, 2.5)) + ramp(t, 9.0, 9.15);
  const green = ramp(t, 2.55, 2.75) * (1 - ramp(t, 8.95, 9.0));
  T.sigRed.material.color.setRGB(0.13 + 0.87 * red, 0.02 + 0.2 * red, 0.02 + 0.15 * red);
  T.sigGreen.material.color.setRGB(0.02 + 0.2 * green, 0.12 + 0.88 * green, 0.05 + 0.5 * green);
  T.sigRedL.intensity = 10 * red;
  T.sigGreenL.intensity = 10 * green;

  // The train's front: far off at 3 s, reaching the camera at 6.4 s, then
  // its length rushes past.
  const CAM_X = -8;
  let front;
  if (t < 3.0) front = 420;
  else if (t < 6.4) { const k = (t - 3.0) / 3.4; front = 420 - (420 - CAM_X) * (0.55 * k + 0.45 * k * k); }
  else front = CAM_X - (t - 6.4) * 80;
  T.train.position.x = front;
  T.headBulb.visible = t > 2.9;
  T.head.intensity = 60 * ramp(t, 2.9, 3.4);

  // The camera: low, by the line; a tremor as the train comes close.
  const near = clamp(1 - Math.abs(front - CAM_X + T.trainLen / 2) / (T.trainLen / 2 + 40));
  const shake = jitter ? (t > 5.6 && t < 8.6 ? 0.03 * near : 0) : 0;
  // Once the line is clear, cross it and come up onto the platform,
  // under the canopy, looking down it: the station of the desk.
  // Walk along the line, past the signal, toward the station. Cross the
  // rails to the right, looking at the name board (x 47) as it comes up;
  // step onto the platform just before it, pass it, and turn to look down
  // the line, waiting.
  const walk = smooth(ramp(t, 9.2, 11.5)), cross = smooth(ramp(t, 11.4, 12.6)), on = smooth(ramp(t, 12.6, 13.5));
  const side = smooth(ramp(t, 11.4, 12.4)), up = smooth(ramp(t, 11.95, 12.75));
  const px = -8 + 44 * walk + 10 * cross + 8 * on;
  const pz = T.TZ - 4.2 + 7.2 * side;
  const py = 1.5 + 2.2 * up + Math.sin(Math.PI * up) * 0.2;
  cam.position.set(px + (Math.random() - 0.5) * shake, py + (Math.random() - 0.5) * shake, pz);
  const look = (x, y, z, w, o) => { o[0] += (x - o[0]) * w; o[1] += (y - o[1]) * w; o[2] += (z - o[2]) * w; return o; };
  const tgt = [px + 40, 2.0, T.TZ + 2.0];
  look(47, 3.9, T.TZ + 5.3, smooth(ramp(t, 11.1, 11.7)) * (1 - smooth(ramp(t, 12.0, 12.95))), tgt);
  look(px + 40, 3.0, T.TZ + 4.0, smooth(ramp(t, 12.1, 13.0)) * (1 - smooth(ramp(t, 13.0, 13.7))), tgt);
  look(px + 30, 1.4, T.TZ - 3, smooth(ramp(t, 13.0, 13.7)), tgt);
  cam.lookAt(tgt[0], tgt[1], tgt[2]);
  T.rainAt(t);
  T.rippleAt?.(t);
}

/** Renders the frame at time t into the 2D canvas, motion-blurred. */
export function frame(T, out, t, sub = 6) {
  const g = out.getContext("2d");
  // A long shutter for the rushing train; almost none for the walk after.
  const shutter = (t < 8.8 ? 0.5 : 0.08) / FPS;
  for (let j = 0; j < sub; j++) {
    pose(T, t + (j / sub) * shutter);
    T.composer.render();
    g.globalAlpha = 1 / (j + 1);
    g.drawImage(T.r.domElement, 0, 0, out.width, out.height);
  }
  g.globalAlpha = 1;
}

/** Encodes the whole shot; returns the webm and mp4 bytes. */
export async function film(T, w, h, onProgress) {
  const { Muxer: WebmMuxer, ArrayBufferTarget: WebmTarget } = await import("https://cdn.jsdelivr.net/npm/webm-muxer@5.0.3/+esm");
  const { Muxer: Mp4Muxer, ArrayBufferTarget: Mp4Target } = await import("https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/+esm");
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  const wm = new WebmMuxer({ target: new WebmTarget(), video: { codec: "V_VP9", width: w, height: h, frameRate: FPS } });
  const mm = new Mp4Muxer({ target: new Mp4Target(), video: { codec: "avc", width: w, height: h }, fastStart: "in-memory" });
  const ew = new VideoEncoder({ output: (c, m) => wm.addVideoChunk(c, m), error: (e) => console.error(e) });
  ew.configure({ codec: "vp09.00.31.08", width: w, height: h, bitrate: 3_500_000, framerate: FPS });
  const em = new VideoEncoder({ output: (c, m) => mm.addVideoChunk(c, m), error: (e) => console.error(e) });
  em.configure({ codec: "avc1.640028", width: w, height: h, bitrate: 4_000_000, framerate: FPS });
  const n = Math.round(DURATION * FPS);
  for (let i = 0; i < n; i++) {
    frame(T, out, i / FPS);
    const vf = new VideoFrame(out, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    const key = i % 60 === 0;
    ew.encode(vf, { keyFrame: key });
    em.encode(vf, { keyFrame: key });
    vf.close();
    if (ew.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
    onProgress?.(i / n);
  }
  await ew.flush(); await em.flush();
  wm.finalize(); mm.finalize();
  // The last frame, as the poster.
  frame(T, out, DURATION - 1 / FPS);
  const poster = await new Promise((ok) => out.toBlob(ok, "image/webp", 0.82));
  return { webm: wm.target.buffer, mp4: mm.target.buffer, poster };
}

/** Renders the shot as still frames for the scroll, posting each one. */
export async function stills(T, w, h, n, onProgress) {
  const out = document.createElement("canvas"); out.width = w; out.height = h;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (DURATION - 0.05);
    frame(T, out, t, 8);
    const b = await new Promise((ok) => out.toBlob(ok, "image/webp", 0.72));
    await fetch("/save?name=f" + String(i).padStart(3, "0") + ".webp", { method: "POST", body: b });
    onProgress?.(i / n);
  }
}
