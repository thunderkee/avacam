// Real fur for a block: the shape is drawn as a stack of thin shells, each a little further out, and every
// shell keeps only the pixels that lie inside a strand. Strands taper, lean the way the coat lies and vary
// in length and shade; markings colour each strand whole, so patches have hairy edges.
//
// mat: { kind: 'fur', color, length, marks?, trims?, flow? } in the block's own space, metres:
//   marks: [{ at: [x, y, z], turn, r: [a, b, c], color, len }]  an ellipsoid (turned about y) whose strands take
//          this colour and length (len: a share of the coat's length; above 1 for a ruff or a tuft)
//   trims: [[x, y, z, radius, share]]  clipped short round a point (eyes, nose, brows)
//   flow:  [x, y, z]  the fur lies away from here (the nose); left out, it only hangs down
import * as THREE from 'three';

const SPACING = 0.0031; // metres between strands

/** shells: a share of the full number of layers, for when there's less power to spare (the camera app) */
export const furDetail = { shells: 1 };

export const isFur = (m) => m?.kind === 'fur';
const longest = (m) => (m.length ?? 0.012) * Math.max(1, ...(m.marks ?? []).map((k) => k.len ?? 1));
const shellsFor = (m) => Math.round(Math.min(30, Math.max(9, Math.ceil(longest(m) / 0.00085))) * furDetail.shells);

/** the block's geometry, repeated once per shell */
export function furGeometry(geo, m) {
  const g = new THREE.InstancedBufferGeometry().copy(geo);
  g.instanceCount = shellsFor(m);
  g.userData = geo.userData;
  geo.dispose();
  return g;
}

/** drop some of the layers on everything furry under root */
export function thinFur(root, share) {
  root.traverse((o) => {
    const n = o.material?.userData?.shells;
    if (!n) return;
    o.geometry.instanceCount = Math.max(5, Math.round(o.geometry.instanceCount * share));
    n.value = o.geometry.instanceCount;
  });
}

/** colorOf(c): a mat colour (palette slot or number) as a number. scale: the block's own scale */
export function furMaterial(m, scale, colorOf) {
  const marks = m.marks ?? [];
  const trims = m.trims ?? [];
  const M = marks.length;
  const T = trims.length;
  const max = longest(m);
  const base = (m.length ?? 0.012) / max;
  const mat = new THREE.MeshStandardMaterial({ color: colorOf(m.color), roughness: 0.82 });
  const uniforms = {
    fLen: { value: max },
    fShells: { value: shellsFor(m) },
    fBase: { value: base },
    fScale: { value: new THREE.Vector3(...scale).max(new THREE.Vector3(1e-3, 1e-3, 1e-3)) },
    fFlow: { value: new THREE.Vector4(...(m.flow ?? [0, 0, 0]), m.flow ? 1 : 0) },
    fMarkAt: { value: marks.map((k) => new THREE.Vector4(...k.at, k.turn ?? 0)) },
    fMarkR: { value: marks.map((k) => new THREE.Vector4(...k.r, (k.len ?? 1) * base)) },
    fMarkC: { value: marks.map((k) => new THREE.Color(colorOf(k.color))) },
    fTrim: { value: trims.map((t) => new THREE.Vector4(...t.slice(0, 4))) },
    fTrimK: { value: trims.map((t) => t[4] ?? 0.15) },
  };
  mat.userData.shells = uniforms.fShells;
  mat.customProgramCacheKey = () => `fur-${M}-${T}`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float fLen, fShells; uniform vec3 fScale; uniform vec4 fFlow;
        varying vec3 vFur, vFurN; varying float vShell;`)
      .replace('#include <begin_vertex>', `
        vShell = float(gl_InstanceID) / (fShells - 1.0);
        vFur = position * fScale;
        vec3 fn = normalize(objectNormal / fScale);
        vFurN = fn;
        vec3 lie = vec3(0.0, -0.75, 0.0) + (fFlow.w > 0.5 ? normalize(vFur - fFlow.xyz) : vec3(0.0));
        lie -= fn * dot(lie, fn);
        lie /= max(0.35, length(lie));
        vec3 transformed = position + (fn * vShell * (1.0 - 0.32 * vShell) + lie * vShell * vShell * 0.8) * fLen / fScale;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float fLen, fBase;
        varying vec3 vFur, vFurN; varying float vShell;
        ${M ? `uniform vec4 fMarkAt[${M}]; uniform vec4 fMarkR[${M}]; uniform vec3 fMarkC[${M}];` : ''}
        ${T ? `uniform vec4 fTrim[${T}]; uniform float fTrimK[${T}];` : ''}
        vec3 fHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
        float fNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          #define FH(o) fHash(i + o).x
          return mix(mix(mix(FH(vec3(0,0,0)), FH(vec3(1,0,0)), f.x), mix(FH(vec3(0,1,0)), FH(vec3(1,1,0)), f.x), f.y),
                     mix(mix(FH(vec3(0,0,1)), FH(vec3(1,0,1)), f.x), mix(FH(vec3(0,1,1)), FH(vec3(1,1,1)), f.x), f.y), f.z);
        }
        vec3 fRnd; float fRough;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          // strands stand on a hex-ish grid laid on the side of the shape that faces it most squarely
          vec3 an = abs(vFurN);
          float ax = an.x > an.y && an.x > an.z ? 1.0 : an.y > an.z ? 2.0 : 3.0;
          vec2 q = (ax < 1.5 ? vFur.zy : ax < 2.5 ? vFur.xz : vFur.xy) / ${SPACING.toFixed(5)};
          q = mat2(0.819, 0.574, -0.574, 0.819) * q; // turned, so no row runs level with the screen
          q.x += 0.5 * mod(floor(q.y), 2.0);
          vec2 cell = floor(q);
          fRnd = fHash(vec3(cell + 211.0, ax * 17.0));
          float clump = fNoise(vFur * 58.0);
          vec3 root = vFur + (fRnd - 0.5) * min(0.011, 0.001 + fBase * fLen * 0.8);
          vec3 tint = diffuseColor.rgb;
          float tall = fBase;
          ${M ? `for (int i = 0; i < ${M}; i++) {
            vec3 d = root - fMarkAt[i].xyz;
            float c = cos(fMarkAt[i].w), k = sin(fMarkAt[i].w);
            d = vec3(c * d.x - k * d.z, d.y, k * d.x + c * d.z) / fMarkR[i].xyz;
            float e = dot(d, d);
            if (e < 1.0) { tint = fMarkC[i]; tall = mix(fBase, fMarkR[i].w, min(1.0, (1.0 - e) * 2.5)); }
          }` : ''}
          ${T ? `for (int i = 0; i < ${T}; i++) tall *= mix(fTrimK[i], 1.0, smoothstep(fTrim[i].w * 0.9, fTrim[i].w * 1.7, distance(vFur, fTrim[i].xyz)));` : ''}
          float hair = tall * (0.62 + 0.38 * fRnd.y) * (0.72 + 0.42 * clump);
          float up = vShell / max(hair, 0.001);
          if (vShell > 0.0) {
            float off = length(fract(q) - 0.5 - (fRnd.xz - 0.5) * 0.42);
            if (up >= 1.0 || off > 0.56 * sqrt(1.0 - up)) discard;
          }
          // dark at the roots, light at the tips; clipped fur is even and velvety
          float depth = smoothstep(0.003, 0.01, tall * fLen);
          tint *= mix(1.0, mix(0.4, 1.12, min(1.0, up)), depth) * mix(1.0, (0.88 + 0.24 * fRnd.z) * (0.92 + 0.16 * clump), 0.25 + 0.75 * depth);
          fRough = 0.12 + 0.88 * depth;
          diffuseColor.rgb = tint;
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (fRnd - 0.5) * 0.55 * fRough * smoothstep(0.0, 0.25, vShell));`);
  };
  return mat;
}
