// Loads the Old India models. Some use the old spec-gloss material
// extension, which three.js no longer reads; for those, the diffuse
// picture is put back on by hand.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";

const EXT = "KHR_materials_pbrSpecularGlossiness";

export async function loadModel(T, name) {
  const { THREE } = T;
  const g = await new Promise((ok, no) => new GLTFLoader().load("/p/" + name, ok, undefined, no));
  const p = g.parser, json = p.json;
  const jobs = [];
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      const a = p.associations.get(m);
      const def = a && a.materials !== undefined ? json.materials[a.materials] : null;
      const sg = def && def.extensions && def.extensions[EXT];
      if (!sg) continue;
      if (sg.diffuseFactor) m.color.setRGB(sg.diffuseFactor[0], sg.diffuseFactor[1], sg.diffuseFactor[2]);
      if (sg.diffuseTexture) {
        jobs.push(p.getDependency("texture", sg.diffuseTexture.index).then((tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          m.map = tex;
          if (def.alphaMode === "MASK" || def.alphaMode === "BLEND") { m.alphaTest = def.alphaCutoff ?? 0.5; m.transparent = false; m.side = THREE.DoubleSide; }
          m.needsUpdate = true;
        }));
      }
      m.metalness = 0; m.roughness = 0.85;
    }
  });
  await Promise.all(jobs);
  // Very large pictures (the scanned path has 8192-pixel ones) are shrunk
  // to 2048, or the graphics card runs out of memory.
  const seen = new Set();
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"]) {
      const t = m[k];
      if (!t || seen.has(t) || !t.image || t.image.width <= 2048) continue;
      seen.add(t);
      const c = document.createElement("canvas"); c.width = c.height = 2048;
      c.getContext("2d").drawImage(t.image, 0, 0, 2048, 2048);
      t.image = c; t.needsUpdate = true;
    }
  });
  return g.scene;
}

export async function loadSky(T, name) {
  const { THREE, r } = T;
  const tex = await new Promise((ok, no) => new EXRLoader().load("/p/" + name, ok, undefined, no));
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromEquirectangular(tex).texture;
  return { tex, env };
}
