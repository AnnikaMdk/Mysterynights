// Repaints the PSX station's name board to read Rahasya Nagar, and hides
// its roundel signs (they read as the London Underground).
export function rename(T) {
  const { THREE } = T;
  let board = null;
  T.psx.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name.startsWith("station_sign")) o.visible = false;
    if (o.material.name === "station_board") board = o.material;
  });
  const im = board.map.image;
  const S = 1024;
  const c = document.createElement("canvas"); c.width = S; c.height = S;
  const g = c.getContext("2d");
  g.drawImage(im, 0, 0, S, S);
  // Paint over the old name with the board's own yellow, sampled nearby.
  const px = g.getImageData(Math.round(S * 0.3), Math.round(S * 0.18), 1, 1).data;
  g.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`;
  g.fillRect(S * 0.46, S * 0.02, S * 0.52, S * 0.22);
  // The texture is mirrored on the board, so the lettering is too.
  g.save();
  g.translate(S * 0.72, 0);
  g.scale(-1, 1);
  g.textAlign = "center";
  g.fillStyle = "#111";
  g.font = `bold ${Math.round(S * 0.055)}px "Nirmala UI", "Mangal", sans-serif`;
  g.fillText("रहस्य नगर", 0, S * 0.085);
  g.font = `bold ${Math.round(S * 0.058)}px Arial, sans-serif`;
  g.fillText("RAHASYA NAGAR", 0, S * 0.155);
  g.fillStyle = "#b01818";
  g.font = `bold ${Math.round(S * 0.016)}px Arial, sans-serif`;
  g.fillText("समुद्र तल से ऊँचाई 212.4 मी.   HEIGHT ABOVE M.S.L. 212.4 M", 0, S * 0.2);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = board.map.flipY;
  tex.colorSpace = board.map.colorSpace;
  tex.anisotropy = 8;
  board.map = tex;
  board.needsUpdate = true;

  // The building's back wall carries the old name too, sideways.
  let wall = null;
  T.psx.traverse((o) => { if (o.isMesh && o.material.name === "building") wall = o.material; });
  const w = document.createElement("canvas"); w.width = S; w.height = S;
  const k = w.getContext("2d");
  k.drawImage(wall.map.image, 0, 0, S, S);
  const bp = k.getImageData(Math.round(S * 0.4), Math.round(S * 0.5), 1, 1).data;
  k.fillStyle = `rgb(${bp[0]},${bp[1]},${bp[2]})`;
  k.fillRect(S * 0.075, S * 0.4, S * 0.06, S * 0.22);
  k.save();
  k.translate(S * 0.105, S * 0.51);
  k.rotate(T.wallTurn ?? -Math.PI / 2);
  if (T.wallMirror ?? true) k.scale(-1, 1);
  k.textAlign = "center"; k.textBaseline = "middle";
  k.fillStyle = "#f1e6d2";
  k.font = `bold ${Math.round(S * 0.04)}px "Nirmala UI", "Mangal", sans-serif`;
  k.fillText("रहस्य नगर", 0, 0);
  k.restore();
  const wt = new THREE.CanvasTexture(w);
  wt.flipY = wall.map.flipY; wt.colorSpace = wall.map.colorSpace; wt.anisotropy = 8;
  wall.map = wt;
  wall.needsUpdate = true;
}
