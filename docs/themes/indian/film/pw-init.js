// Rebuilds the Old India scene in one go.
export async function initPW(T, w = 1280, h = 720) {
  const v = "?v=" + Date.now();
  const { buildPW } = await import("/pw-build.js" + v); await buildPW(T);
  const { dressPW } = await import("/pw-dress.js" + v); await dressPW(T);
  const { finishPW } = await import("/pw-finish.js" + v); finishPW(T);
  const P = await import("/pw-film.js" + v); T.P = P; P.setupPW(T);
  compose(w, h);
  T.bloom.strength = 0.55; T.bloom.radius = 0.35; T.bloom.threshold = 0.92;
  T.cam.fov = 50; T.cam.near = 0.05; T.cam.far = 2000; T.cam.updateProjectionMatrix();
  T.pwReady = true;
  return T;
}
