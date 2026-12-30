// Imported character models (glTF) for the 'model' block. The lab's own characters no longer use them
// (cast.js models them in code); they load only for designs saved or exported before that. Each one is a single textured mesh with
// face morph targets (Polygonal Mind's 100 Avatars, CC0, see models/CREDITS.md). At load the mesh is
// turned to face +z, scaled to lab metres with the waist at y = 0 and cut there, and skinned
// automatically to four bones: body, head, left arm, right arm. buildModel (blocks.js) binds those bones
// to the character's Body, Head and Arm groups, so the rig and the editor move them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** every model is scaled so its top is this high above the waist cut (metres), like the Adult base */
const TOP_Y = 0.85;

/**
 * Which morph target is which, per file (picked by eye in each model's target sheet).
 * blink / brow: the pair of targets for the two eyes; which is left is worked out from where they sit.
 *   A single blink number is one target that closes both eyes; it is split down the middle into two.
 * mouth: the target per viseme (Blurb's set: A E I O U FV MBP; REST has none).
 * smile: how hard the made-up smile bends the mouth (1 = default; deep drawn frowns need more).
 * lips: how tall the bent band is, in half mouth widths (face-wide mouths need a thin one to leave the eyes alone).
 * arms: how far the base turns the arms down from the T-pose (radians; long arms need less to stay above the waist).
 */
export const MODELS = {
  'models/pp-cappy.glb': { blink: [0, 1], brow: [2, 3], mouth: { A: 9, E: 8, I: 7, O: 12, U: 13, FV: 14, MBP: 16 } },
  'models/pp-bizdude.glb': { blink: [17, 18], brow: [15, 16], mouth: { A: 0, E: 3, I: 9, O: 5, U: 6, FV: 4, MBP: 10 }, smile: 1.8 },
  'models/pp-robert.glb': { blink: [16, 18], brow: [15, 17], mouth: { A: 0, E: 4, I: 8, O: 7, U: 6, FV: 11, MBP: 1 }, arms: 1.05 },
  'models/pp-bunny.glb': { blink: 15, mouth: { A: 1, E: 0, I: 12, O: 4, U: 5, FV: 9, MBP: 3 } },
  'models/pp-turtle.glb': { blink: 13, mouth: { A: 1, E: 0, I: 10, O: 4, U: 5, FV: 9, MBP: 3 }, smile: 0.72, lips: 0.42 },
  'models/pp-frog.glb': { blink: [0, 1], mouth: { A: 4, E: 10, I: 6, O: 18, U: 13, FV: 8, MBP: 14 }, smile: 0.42, lips: 0.36 },
};

const cache = new Map();
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** load and prepare the imported models these designs use (call before building them) */
export function loadModels(designs) {
  const used = new Set();
  const walk = (b) => {
    if (b?.shape === 'model' && MODELS[b.src] && !cache.has(b.src)) used.add(b.src);
    b?.children?.forEach(walk);
  };
  designs.forEach(walk);
  const loader = new GLTFLoader();
  return Promise.all(
    [...used].map((src) =>
      loader.loadAsync(src).then(
        (g) => cache.set(src, prepare(g, MODELS[src])),
        (err) => console.warn('model failed to load', src, err),
      ),
    ),
  );
}

/** the prepared model, or null while it isn't loaded */
export const modelData = (src) => cache.get(src) ?? null;

function prepare(gltf, cfg) {
  let mesh = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  const geo = mesh.geometry.clone();
  delete geo.morphAttributes.normal;
  geo.morphTargetsRelative = true;
  const pos = geo.attributes.position;
  const morphs = geo.morphAttributes.position ?? [];
  const n = pos.count;

  // 1. into a working space that faces +z: the files face +x, so turn -90 degrees about y
  const turn = new THREE.Matrix4().makeRotationY(-Math.PI / 2).multiply(mesh.matrixWorld);
  geo.applyMatrix4(turn);
  const lin = new THREE.Matrix3().setFromMatrix4(turn);
  const v = new THREE.Vector3();
  for (const m of morphs) {
    for (let i = 0; i < n; i++) m.setXYZ(i, ...v.fromBufferAttribute(m, i).applyMatrix3(lin).toArray());
  }

  // 2. find the mouth (the vertices the mouth shapes move) and the neck below it
  const mouthIdx = Object.values(cfg.mouth);
  const moved = (m, i) => Math.abs(m.getX(i)) + Math.abs(m.getY(i)) + Math.abs(m.getZ(i)) > 1e-7;
  const mouth = new THREE.Vector3();
  let mouthN = 0;
  for (let i = 0; i < n; i++) {
    if (mouthIdx.some((k) => moved(morphs[k], i))) {
      mouth.add(v.fromBufferAttribute(pos, i));
      mouthN++;
    }
  }
  mouth.divideScalar(mouthN);
  geo.computeBoundingBox();
  const top = geo.boundingBox.max.y;
  const H = top - geo.boundingBox.min.y;
  // the arms: the T-pose's far reach
  const cx = mouth.x;
  let reach = 0;
  for (let i = 0; i < n; i++) reach = Math.max(reach, Math.abs(pos.getX(i) - cx));
  let armY0 = 0;
  let armN = 0;
  for (let i = 0; i < n; i++) {
    if (Math.abs(pos.getX(i) - cx) > reach * 0.6) {
      armY0 += pos.getY(i);
      armN++;
    }
  }
  armY0 /= armN;
  // the neck: the narrowest slice between the arms and the mouth (the arms left out)
  const slice = H * 0.005;
  const u = top - mouth.y;
  let neck = mouth.y - 0.5 * u;
  let narrowest = Infinity;
  for (let y = mouth.y - 0.15 * u; y > Math.max(armY0, mouth.y - 1.5 * u); y -= slice) {
    let w = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.abs(pos.getX(i) - cx);
      if (Math.abs(pos.getY(i) - y) < slice && x < reach * 0.4) w = Math.max(w, x);
    }
    if (w > 0 && w < narrowest) {
      narrowest = w;
      neck = y;
    }
  }

  // the middle of the neck in depth, so the head turns about it
  let neckZ = 0;
  let neckN = 0;
  for (let i = 0; i < n; i++) {
    if (Math.abs(pos.getY(i) - neck) < slice * 1.5) {
      neckZ += pos.getZ(i);
      neckN++;
    }
  }
  neckZ = neckN ? neckZ / neckN : mouth.z;

  // 3. the crotch (where no triangle crosses the middle any more, walking down from the arms) and the
  //    waist cut a little above it
  const tris = geo.index;
  const crosses = (y) => {
    for (let t = 0; t < tris.count; t += 3) {
      const ids = [tris.getX(t), tris.getX(t + 1), tris.getX(t + 2)];
      const xs = ids.map((i) => pos.getX(i) - cx);
      const ys = ids.map((i) => pos.getY(i));
      if (Math.min(...xs) <= 0 && Math.max(...xs) >= 0 && Math.min(...ys) <= y && Math.max(...ys) >= y) return true;
    }
    return false;
  };
  let crotch = geo.boundingBox.min.y;
  for (let y = armY0; y > geo.boundingBox.min.y; y -= slice) {
    if (!crosses(y)) {
      crotch = y;
      break;
    }
  }
  const cut = crotch + 0.12 * (neck - crotch);

  // 4. scale so the waist cut is at y = 0 and the top at TOP_Y, the neck centred on x = z = 0
  const k = TOP_Y / (top - cut);
  const fit = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-cx, -cut, -neckZ));
  geo.applyMatrix4(fit);
  for (const m of morphs) for (let i = 0; i < n; i++) m.setXYZ(i, m.getX(i) * k, m.getY(i) * k, m.getZ(i) * k);
  // one target for both eyes: split it into a left and a right half
  if (!Array.isArray(cfg.blink)) {
    const both = morphs[cfg.blink];
    const half = (s) => {
      const m = both.clone();
      for (let i = 0; i < n; i++) if (pos.getX(i) * s < 0) m.setXYZ(i, 0, 0, 0);
      return morphs.push(m) - 1;
    };
    cfg = { ...cfg, blink: [half(-1), half(1)] };
  }
  const neckY = (neck - cut) * k;
  const armY = (armY0 - cut) * k;
  // the armpits: the arm's half thickness below its middle; the chest's half width just under them
  let armLo = Infinity;
  let armHi = -Infinity;
  for (let i = 0; i < n; i++) {
    if (Math.abs(pos.getX(i)) > reach * k * 0.6) {
      armLo = Math.min(armLo, pos.getY(i));
      armHi = Math.max(armHi, pos.getY(i));
    }
  }
  const armpit = armY - (armHi - armLo) * 0.65;
  let torso = 0;
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i);
    if (y > armpit - 0.07 && y < armpit) torso = Math.max(torso, Math.abs(pos.getX(i)));
  }
  const shoulder = torso;

  // 5. skin weights: head above the neck (a short blend), arms past the shoulders, body the rest
  const skinIndex = new Uint16Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // the sleeves can rise above the neck line, so inside the arms' height band the arms come first
    const arm = smooth(shoulder - 0.01, shoulder + 0.03, Math.abs(x)) * (y > armpit - 0.02 && y < armHi + 0.01 ? 1 : 0);
    const head = (1 - arm) * smooth(neckY - 0.03, neckY + 0.025, y);
    skinIndex.set([0, 1, x < 0 ? 2 : 3, 0], i * 4);
    skinWeight.set([1 - head - arm, head, arm, 0], i * 4);
  }
  // the head's box, for the Face camera
  const headBox = new THREE.Box3();
  for (let i = 0; i < n; i++) if (skinWeight[i * 4 + 1] > 0.5) headBox.expandByPoint(v.fromBufferAttribute(pos, i));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));

  // 6. a smile and a frown: bend the mouth area (corners up or down), as two extra morph targets.
  //    The lips are the vertices the mouth shapes move most (some files move half the face a little).
  const disp = new Float32Array(n);
  for (const t of mouthIdx) for (let i = 0; i < n; i++) disp[i] = Math.max(disp[i], v.fromBufferAttribute(morphs[t], i).length());
  const most = disp.reduce((a, b) => Math.max(a, b), 0);
  const lips = [];
  for (let i = 0; i < n; i++) if (disp[i] > most * 0.3) lips.push(i);
  const mc = new THREE.Vector3();
  for (const i of lips) mc.add(v.fromBufferAttribute(pos, i));
  mc.divideScalar(lips.length);
  let half = 0;
  for (const i of lips) half = Math.max(half, Math.abs(pos.getX(i) - mc.x));
  const smile = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const dx = pos.getX(i) - mc.x;
    const dy = pos.getY(i) - mc.y;
    // only the front of the face, fading out around the mouth
    if (pos.getZ(i) < mc.z - half * 0.8) continue;
    const w = Math.max(0, 1 - (dx / (half * 1.35)) ** 2 - (dy / (half * (cfg.lips ?? 0.95))) ** 2);
    if (!w) continue;
    const u = dx / half;
    smile[i * 3] = dx * 0.12 * w;
    smile[i * 3 + 1] = half * 1.1 * (cfg.smile ?? 1) * (u * u - 0.3) * w;
  }
  const frown = smile.map((d, i) => (i % 3 === 1 ? -d : d * -0.5));
  morphs.push(new THREE.Float32BufferAttribute(smile, 3), new THREE.Float32BufferAttribute(frown, 3));
  geo.morphAttributes.position = morphs;

  // 7. cut at the waist: drop the triangles wholly below it
  const index = geo.index;
  const keep = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t);
    const b = index.getX(t + 1);
    const c = index.getX(t + 2);
    if (Math.max(pos.getY(a), pos.getY(b), pos.getY(c)) > -0.01) keep.push(a, b, c);
  }
  geo.setIndex(keep);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  // which of each pair is the left (-x) one
  const side = (t) => {
    let sx = 0;
    let c = 0;
    for (let i = 0; i < n; i++) {
      if (moved(morphs[t], i)) {
        sx += pos.getX(i);
        c++;
      }
    }
    return c ? sx / c : 0;
  };
  const pair = ([a, b]) => (side(a) < side(b) ? { L: a, R: b } : { L: b, R: a });
  const material = mesh.material;
  material.metalness = 0;
  material.roughness = 0.6;
  // waist-up like every character: the hanging hands are cut at the waist line too
  // (needs renderer.localClippingEnabled)
  material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.005)];
  return {
    geometry: geo,
    material,
    face: { blink: pair(cfg.blink), brow: cfg.brow ? pair(cfg.brow) : null, mouth: cfg.mouth, smile: morphs.length - 2, frown: morphs.length - 1, count: morphs.length },
    // where the base's groups should sit to match the skinning
    // the arm groups pivot half an arm's thickness outside the chest, so the sleeves hang clear of it
    joints: { neck: neckY, shoulder: shoulder + (armHi - armLo) * 0.25, armY: armY + (armHi - armLo) * 0.15 },
    headBox,
    arms: cfg.arms ?? 1.25,
  };
}
