// Six characters modelled in code (shapes.js), after Polygonal Mind's CC0 "100 Avatars": Cappy, Biz Dude,
// Robert, Bunny, Turtle and Frog. Every part is an ordinary block, so it can be edited and recoloured.
// Positions here are measured from the waist cut (y = 0) and turned into the groups' own by put().

import { join, loft, mirror, panel, sheet, shell, stroke, surface, sweep, through } from './shapes.js';

const PI = Math.PI;
const r4 = (n) => Math.round(n * 1e4) / 1e4;

// ---------- blocks ----------
const block = (shape, size, color, p, { r = [0, 0, 0], s = [1, 1, 1], mat, ...rest } = {}) => ({ shape, size, mat: { kind: 'lambert', color, ...mat }, p, r, s, ...rest });
const ball = (name, r, color, p, s = [1, 1, 1], extra = {}) => block('sphere', { radius: r, widthSegments: 24, heightSegments: 16 }, color, p, { name, s, ...extra });
const pill = (name, r, h, color, p, extra = {}) => block('capsule', { radius: r, height: h, capSegments: 6, radialSegments: 14 }, color, p, { name, ...extra });
const brick = (name, [w, h, d], radius, color, p, extra = {}) => block('rbox', { width: w, height: h, depth: d, segments: 3, radius }, color, p, { name, ...extra });
/** a generated mesh, its block centred on the shape so the gizmo sits in the middle of it */
function form(name, d, color, extra = {}) {
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  d.v.forEach((x, i) => {
    lo[i % 3] = Math.min(lo[i % 3], x);
    hi[i % 3] = Math.max(hi[i % 3], x);
  });
  const c = lo.map((x, i) => r4((x + hi[i]) / 2));
  return block('mesh', { bevel: 0, smooth: 1 }, color, c, { name, mesh: { v: d.v.map((x, i) => r4(x - c[i % 3])), f: d.f }, ...extra });
}
/** a group at p whose children were placed from the waist */
const put = (name, p, children, extra = {}) => ({
  shape: 'group', name, p, r: [0, 0, 0], s: [1, 1, 1], ...extra,
  children: children.flat(9).filter(Boolean).map((b) => ({ ...b, p: b.p.map((x, i) => r4(x - p[i])) })),
});
const both = (make) => [make(-1), make(1)];
const L = (side, l, r) => (side < 0 ? l : r);
const sided = (side, d) => (side < 0 ? mirror(d) : d);
const character = (body, head, neckY) => ({ shape: 'group', name: 'Character', p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [put('Body', [0, 0, 0], body, { role: 'body' }), put('Head', [0, neckY, 0], head, { role: 'head' })] });

const INK = 0x1a1718;
const GLINT = { mat: { kind: 'basic' } };

/** the lip line, modelled as a smile: half width, depth of the curve, bend back round the face. mood: how it rests */
function lip(w, depth, tube, color, p, mood = 0.5, bend = 0) {
  const pts = [-1, -0.5, 0, 0.5, 1].map((k) => [p[0] + k * w, p[1] + depth * (k * k - 0.5), p[2] - bend * k * k]);
  return put('Mouth', p, [form('Lip line', sweep(pts, [tube * 0.7, tube, tube, tube, tube * 0.7], { n: 10 }), color)], { role: 'mouth', mood });
}
/** the open mouth, with a tongue */
const gape = (w, h, p, color = 0x3a1218) => put('Mouth open', p, [
  ball('Inside', 1, color, p, [w, h, 0.008]),
  ball('Tongue', 1, 0xd9606a, [p[0], p[1] - h * 0.5, p[2] + 0.004], [w * 0.55, h * 0.38, 0.006]),
], { role: 'jaw' });

// ---------- Cappy ----------
function cappy() {
  const skull = surface([[0.335, 0.03, 0.05, 0.03], [0.35, 0.07, 0.085, 0.03], [0.385, 0.1, 0.097, 0.025], [0.43, 0.113, 0.1, 0.022], [0.48, 0.113, 0.1, 0.02], [0.53, 0.108, 0.098, 0.018], [0.56, 0.08, 0.075, 0.015]]);
  const cap = surface([[0.505, 0.114, 0.12, 0.008, 2.2, 0.105], [0.522, 0.126, 0.13, 0.004, 2.2, 0.124], [0.55, 0.131, 0.134, 0, 2.2, 0.13], [0.585, 0.126, 0.13, 0.002, 2.2, 0.12], [0.62, 0.103, 0.108, 0.012, 2.1, 0.098], [0.645, 0.062, 0.066, 0.022], [0.655, 0.001, 0.001, 0.025]]);
  const torso = surface([[0.012, 0.1, 0.08, 0.005, 2.6], [0.04, 0.115, 0.094, 0.005, 2.6], [0.1, 0.13, 0.102, 0.005, 2.6], [0.19, 0.128, 0.1, 0.002, 2.6], [0.27, 0.13, 0.09, -0.004, 2.6], [0.315, 0.118, 0.075, -0.01, 2.6], [0.335, 0.075, 0.055, -0.015]]);
  // the hood: a deep collar, open in a V at the front and hanging at the back
  const hood = surface([[0.235, 0.075, 0.09, 0, 2, 0.1], [0.27, 0.108, 0.1, -0.005, 2, 0.13], [0.31, 0.119, 0.1, -0.01, 2, 0.142], [0.35, 0.118, 0.094, -0.012, 2, 0.138], [0.39, 0.11, 0.088, -0.015, 2, 0.12]]);
  const rim = (u) => 0.318 + 0.05 * (0.5 - Math.cos(u) / 2);
  const low = (u) => 0.262 + 0.022 * Math.sin(u) ** 2 + 0.01 * (0.5 - Math.cos(u) / 2);
  const brim = sheet((a, b) => {
    const u = (a - 0.5) * 2.1;
    const reach = 0.012 + 0.066 * Math.cos(u * 1.44) ** 0.6;
    const p = cap.at(u, 0.09);
    const k = b * 1.1 - 0.1;
    return [p[0] + Math.sin(u) * reach * k * 0.6, 0.5165 - 0.004 * k - 0.012 * (p[0] / 0.12) ** 2, p[2] + reach * k];
  }, 20, 4, 0.007, { back: true, flip: true });
  const tri = (r, y = 0.578) => [[-0.87 * r, y - 0.5 * r], [0, y + r], [0.87 * r, y - 0.5 * r], [-0.87 * r, y - 0.5 * r]];
  const eye = (side) => {
    const p = [side * 0.055, 0.463, 0.112];
    return put(L(side, 'Eye L', 'Eye R'), p, [
      ball('White', 0.023, 0xf7f5f2, p, [1.02, 1.08, 0.5]),
      ball('Iris', 0.0165, 'eye', [p[0] - side * 0.003, p[1] - 0.001, p[2] + 0.0065], [1, 1.05, 0.42]),
      ball('Pupil', 0.0138, INK, [p[0] - side * 0.003, p[1] + 0.001, p[2] + 0.0088], [1, 1.05, 0.4]),
      ball('Glint', 0.0052, 0xffffff, [p[0] + 0.004, p[1] + 0.006, p[2] + 0.0135], [1, 1, 0.5], GLINT),
    ], { role: L(side, 'eyeL', 'eyeR'), r: [0, side * 0.32, 0] });
  };
  return character([
    form('Jeans', loft(surface([[0, 0.092, 0.074, 0.004, 2.6], [0.02, 0.096, 0.077, 0.004, 2.6]]), 24, 2), 0x27304a),
    form('Hoodie', loft(torso, 32, 14), 'top'),
    form('Hem', loft(surface([[0.012, 0.103, 0.083, 0.005, 2.6], [0.026, 0.108, 0.087, 0.005, 2.6], [0.038, 0.114, 0.092, 0.005, 2.6], [0.042, 0.106, 0.086, 0.005, 2.6]]), 32, 8, 0.0035), 'top'),
    form('Hood', shell(hood, 0, PI * 2, low, rim, { nu: 40, nv: 8, off: 0, th: 0.014, back: true }), 0xe8dfc6),
    form('Zip', stroke(hood.front, [[0, 0.265], [0, 0.315]], 0.0015, { off: 0.001, n: 8 }), INK),
    both((side) => form(L(side, 'String L', 'String R'), sided(side, sweep([[0.052, 0.262, 0.1], [0.058, 0.2, 0.1015], [0.058, 0.125, 0.105], [0.058, 0.108, 0.1055]], [0.0038, 0.0038, 0.0038, 0.0048], { n: 8 })), 0xffffff)),
    both((side) => [
      form(L(side, 'Sleeve L', 'Sleeve R'), sided(side, sweep([[0.105, 0.322, -0.01], [0.13, 0.295, -0.006], [0.168, 0.225, 0], [0.198, 0.14, 0.006], [0.213, 0.085, 0.01], [0.217, 0.066, 0.012]], [0.012, 0.042, 0.049, 0.052, 0.045, 0.024])), 0xe8dfc6),
      form(L(side, 'Cuff L', 'Cuff R'), sided(side, sweep([[0.213, 0.072, 0.012], [0.219, 0.05, 0.013]], [0.027, 0.025])), 'top'),
      ball(L(side, 'Hand L', 'Hand R'), 0.026, 'skin', [side * 0.223, 0.026, 0.016], [0.85, 1.05, 1]),
      pill(L(side, 'Thumb L', 'Thumb R'), 0.0085, 0.014, 'skin', [side * 0.204, 0.024, 0.032], { r: [0.3, 0, side * 0.35] }),
    ]),
    form('Neck', loft(surface([[0.28, 0.05, 0.05, 0], [0.37, 0.05, 0.05, 0.01]]), 20, 2), 'skin'),
  ], [
    form('Head', loft(skull, 32, 18), 'skin'),
    form('Hair', shell(skull, 1.62, PI * 2 - 1.62, (u) => 0.392 + 0.085 * Math.cos(u / 2) ** 2, 0.535, { off: 0.008, nu: 28 }), 'hair'),
    both((side) => form(L(side, 'Sideburn L', 'Sideburn R'), sided(side, shell(skull, 1.18, 1.7, 0.487, 0.53, { off: 0.005, nu: 6, nv: 4 })), 'hair')),
    both((side) => ball(L(side, 'Ear L', 'Ear R'), 0.023, 'skin', [side * 0.117, 0.458, 0.008], [0.6, 1, 0.8])),
    form('Cap', loft(cap, 36, 16), 'accent'),
    form('Cap band', shell(cap, 0, PI * 2, 0.505, 0.522, { off: 0.0015, nu: 36, nv: 2 }), 'accent'),
    form('Brim', brim, 'accent'),
    form('Badge', join(panel(cap.front, tri(0.036, 0.574), tri(0.054, 0.574), { nu: 2, per: 8, off: 0.0015, th: 0, flip: true }), panel(cap.front, [[-0.0165, 0.565], [0, 0.589]], [[0.0165, 0.565], [0, 0.589]], { off: 0.0015, th: 0 })), INK),
    both(eye),
    both((side) => brick(L(side, 'Brow L', 'Brow R'), [0.037, 0.0165, 0.014], 0.004, 0xf4b942, [side * 0.055, 0.4835, 0.122], { r: [0, side * 0.32, side * 0.3], role: L(side, 'browL', 'browR') })),
    form('Nose', loft(surface([[0.416, 0.019, 0.016, 0.126, 5], [0.42, 0.0215, 0.019, 0.126, 5], [0.45, 0.0175, 0.0155, 0.124, 5], [0.476, 0.0145, 0.01, 0.121, 5], [0.479, 0.012, 0.007, 0.12, 5]]), 24, 8), 0xf47e6a),
    gape(0.027, 0.02, [0, 0.386, 0.117]),
    lip(0.033, 0.014, 0.0026, INK, [0, 0.391, 0.123], -0.95, 0.01),
  ], 0.35);
}

// ---------- Biz Dude ----------
function bizdude() {
  const skull = surface([[0.483, 0.06, 0.07, 0, 4], [0.488, 0.084, 0.088, 0, 4.5], [0.505, 0.102, 0.102, 0, 5], [0.55, 0.106, 0.106, 0, 5], [0.62, 0.104, 0.105, 0, 5], [0.668, 0.1, 0.102, 0, 4.5], [0.695, 0.082, 0.09, 0, 4], [0.705, 0.04, 0.05, 0, 3], [0.707, 0.001, 0.001, 0]]);
  const zig = (u, n, d) => d * (1 - Math.abs(((((u / (PI * 2)) * n) % 1) + 1) % 1 * 2 - 1));
  const side = (u) => Math.abs(Math.atan2(Math.sin(u), Math.cos(u)));
  const shirt = surface([[0.03, 0.108, 0.07, 0, 3], [0.15, 0.108, 0.072, 0, 3], [0.3, 0.108, 0.07, 0, 3], [0.36, 0.1, 0.055, 0, 3], [0.392, 0.036, 0.034, 0, 2]]);
  const coat = surface([[0, 0.136, 0.087, 0, 2.8], [0.05, 0.127, 0.082, 0, 2.8], [0.1, 0.12, 0.079, 0, 2.8], [0.2, 0.12, 0.08, 0, 2.8], [0.3, 0.125, 0.077, 0, 2.8], [0.36, 0.138, 0.066, -0.002, 2.9], [0.388, 0.122, 0.052, -0.004, 2.8], [0.402, 0.052, 0.04, -0.004, 2]]);
  const lapel = panel(coat.front, [[0.04, 0.19], [0.041, 0.25], [0.041, 0.3], [0.041, 0.35], [0.036, 0.398]], [[0.043, 0.19], [0.071, 0.27], [0.06, 0.3], [0.076, 0.335], [0.06, 0.392]], { off: 0.005, th: 0.006, per: 3 });
  const eye = (s) => put(L(s, 'Eye L', 'Eye R'), [s * 0.043, 0.623, 0.104], [
    ball('Eye', 0.0092, INK, [s * 0.043, 0.623, 0.104], [1, 1.05, 0.55]),
    ball('Glint', 0.0024, 0xffffff, [s * 0.043 + 0.003, 0.627, 0.109], [1, 1, 0.5], GLINT),
  ], { role: L(s, 'eyeL', 'eyeR') });
  return character([
    form('Trousers', loft(surface([[0, 0.104, 0.068, 0, 3], [0.03, 0.108, 0.07, 0, 3]]), 24, 2), 0x24415c),
    form('Shirt', loft(shirt, 28, 10), 0xf8f7f4),
    form('Belt', shell(shirt, -0.7, 0.7, 0.028, 0.044, { off: 0.003, nu: 10, nv: 2 }), 0x26262c),
    brick('Buckle', [0.024, 0.017, 0.006], 0.002, 0x8f9aa8, [0, 0.036, 0.075]),
    form('Jacket', shell(coat, 0.44, PI * 2 - 0.44, 0.001, 0.4, { off: 0.002, th: 0.008, nu: 44, nv: 16, back: true }), 'top'),
    both((s) => form(L(s, 'Lapel L', 'Lapel R'), sided(s, lapel), 0x3a4a66)),
    form('Jacket collar', shell(coat, 0.75, PI * 2 - 0.75, 0.386, 0.402, { off: 0.007, th: 0.009, nu: 28, nv: 3 }), 0x3a4a66),
    both((s) => form(L(s, 'Pocket L', 'Pocket R'), sided(s, panel(coat.front, [[0.074, 0.076], [0.074, 0.084]], [[0.113, 0.078], [0.113, 0.086]], { off: 0.004, nu: 6, per: 1 })), 0x1b2433)),
    form('Tie', join(
      panel(shirt.front, [[-0.0005, 0.062], [-0.018, 0.09], [-0.0085, 0.355]], [[0.0005, 0.062], [0.018, 0.09], [0.0085, 0.355]], { off: 0.005, th: 0.006, per: 5 }),
    ), 'accent'),
    brick('Tie knot', [0.026, 0.021, 0.014], 0.006, 'accent', [0, 0.366, 0.07], { r: [-0.35, 0, 0] }),
    both((s) => form(L(s, 'Shirt collar L', 'Shirt collar R'), sided(s, sheet((a, b) => [0.004 + a * 0.036 + b * 0.002, 0.378 + b * 0.028 - (1 - b) * 0.012 * Math.sin(a * PI), 0.07 - a * a * 0.03 - b * 0.018], 6, 3, 0.005, { back: true })), 0xf8f7f4)),
    both((s) => [
      form(L(s, 'Sleeve L', 'Sleeve R'), sided(s, sweep([[0.103, 0.385, -0.004], [0.132, 0.368, -0.004], [0.165, 0.29, 0], [0.195, 0.2, 0.004], [0.222, 0.11, 0.01], [0.236, 0.062, 0.014]], [0.012, 0.03, 0.031, 0.027, 0.027, 0.031])), 'top'),
      form(L(s, 'Shirt cuff L', 'Shirt cuff R'), sided(s, sweep([[0.232, 0.07, 0.013], [0.2385, 0.049, 0.015]], [0.023, 0.0235])), 0xf8f7f4),
      ball(L(s, 'Hand L', 'Hand R'), 0.025, 'skin', [s * 0.245, 0.024, 0.017], [0.75, 1.15, 0.95]),
      pill(L(s, 'Thumb L', 'Thumb R'), 0.0075, 0.018, 'skin', [s * 0.229, 0.026, 0.032], { r: [0.25, 0, s * 0.3] }),
    ]),
    form('Neck', loft(surface([[0.36, 0.027, 0.028, 0], [0.43, 0.022, 0.024, 0], [0.49, 0.024, 0.026, 0]]), 20, 6), 'skin'),
  ], [
    form('Head', loft(skull, 36, 20), 'skin'),
    form('Hair', join(
      shell(skull, 1.42, PI * 2 - 1.42, 0.4836, 0.7072, { off: 0.0075, nu: 40, nv: 14 }),
      shell(skull, -1.6, 1.6, (u) => {
        const a = side(u);
        return (a < 0.9 ? 0.637 : 0.622) + zig(u, 17, 0.017) + 0.012 * Math.max(0, 1 - a / 0.5);
      }, 0.7072, { off: 0.0062, nu: 78, nv: 8 }),
    ), 'hair'),
    form('Beard', shell(skull, -1.75, 1.75, 0.4835, (u) => {
      const a = side(u);
      return a < 0.2 ? 0.527 + 0.033 * (a / 0.2) : a < 0.55 ? 0.56 : 0.56 + 0.016 * Math.min(1, (a - 0.55) / 0.2) - 0.012 * Math.max(0, Math.sin((a - 0.75) * 9));
    }, { off: 0.006, nu: 70, nv: 8 }), 'hair'),
    form('Chin', shell(skull, 0, PI * 2, 0.4835, 0.4905, { off: 0.0055, nu: 36, nv: 2 }), 'hair'),
    both((s) => ball(L(s, 'Ear L', 'Ear R'), 0.027, 0xeda28e, [s * 0.121, 0.6, -0.005], [0.62, 1.05, 0.6])),
    both(eye),
    both((s) => brick(L(s, 'Brow L', 'Brow R'), [0.04, 0.0115, 0.012], 0.003, 'ink', [s * 0.045, 0.6435, 0.107], { r: [0, 0, s * 0.36], role: L(s, 'browL', 'browR') })),
    both((s) => brick(L(s, 'Cheek L', 'Cheek R'), [0.036, 0.034, 0.022], 0.0105, 0xc4584f, [s * 0.052, 0.585, 0.0985], { role: L(s, 'cheekL', 'cheekR') })),
    ball('Nose', 0.0145, 0xe08a78, [0, 0.603, 0.112], [1, 0.95, 0.85]),
    gape(0.019, 0.014, [0, 0.573, 0.105], 0x231315),
    lip(0.02, 0.022, 0.0026, INK, [0, 0.58, 0.108], -0.95),
  ], 0.485);
}

// ---------- Robert ----------
/** little flecks scattered over the front of a surface, always the same ones */
function flecks(on, n, x, y0, y1, r, seed) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return join(...Array.from({ length: n }, () => {
    const cx = (rnd() * 2 - 1) * x;
    const cy = y0 + rnd() * (y1 - y0);
    const a = rnd() * PI;
    const k = r * (0.6 + rnd() * 0.8);
    return stroke(on, [[cx - Math.cos(a) * k, cy - Math.sin(a) * k], [cx, cy], [cx + Math.cos(a) * k, cy + Math.sin(a) * k]], k * 0.7, { n: 4, off: 0.0012 });
  }));
}
function robert() {
  const skull = surface([[0.48, 0.05, 0.05, 0, 3], [0.5, 0.068, 0.078, 0.002, 3.4], [0.56, 0.073, 0.084, 0, 3.6], [0.63, 0.073, 0.083, 0, 3.6], [0.68, 0.071, 0.08, 0, 3.4], [0.71, 0.05, 0.06, 0, 3], [0.716, 0.001, 0.001, 0]]);
  const hair = surface([[0.525, 0.072, 0.05, -0.008, 3, 0.08], [0.55, 0.076, 0.05, -0.008, 3, 0.084], [0.59, 0.081, 0.07, -0.01, 3, 0.09], [0.64, 0.082, 0.086, -0.01, 3, 0.092], [0.68, 0.08, 0.1, -0.008, 3.2, 0.084], [0.712, 0.07, 0.102, -0.002, 3.2, 0.062], [0.728, 0.052, 0.08, 0.006, 3, 0.03], [0.731, 0.001, 0.001, 0.02]]);
  const beard = surface([[0.473, 0.045, 0.05, 0.012, 2.8], [0.484, 0.068, 0.076, 0.01, 3.2], [0.51, 0.079, 0.09, 0.004, 3.4], [0.55, 0.079, 0.0905, 0, 3.4], [0.6, 0.078, 0.089, 0, 3.4]]);
  const torso = surface([[0.008, 0.158, 0.1, 0, 2.8], [0.05, 0.163, 0.108, 0, 2.8], [0.13, 0.16, 0.108, 0, 2.8], [0.2, 0.146, 0.1, 0, 2.6], [0.26, 0.13, 0.09, 0, 2.5]]);
  const chest = surface([[0.185, 0.07, 0.06, 0, 2.3], [0.205, 0.128, 0.105, 0, 2.4], [0.25, 0.158, 0.13, 0, 2.5], [0.3, 0.164, 0.133, 0, 2.5], [0.35, 0.156, 0.12, 0, 2.4], [0.395, 0.125, 0.092, -0.002, 2.3], [0.428, 0.074, 0.066, -0.004]]);
  const sideOf = (u) => Math.abs(Math.atan2(Math.sin(u), Math.cos(u)));
  const eye = (s) => put(L(s, 'Eye L', 'Eye R'), [s * 0.031, 0.597, 0.082], [
    ball('Eye', 0.0088, INK, [s * 0.031, 0.597, 0.082], [0.95, 1.08, 0.6]),
    ball('Glint', 0.0022, 0xffffff, [s * 0.031 + 0.003, 0.601, 0.087], [1, 1, 0.5], GLINT),
  ], { role: L(s, 'eyeL', 'eyeR') });
  return character([
    form('Hem', loft(surface([[0, 0.153, 0.098, 0, 2.8], [0.014, 0.157, 0.101, 0, 2.8]]), 28, 2), 'accent'),
    form('T-shirt', loft(torso, 36, 12), 'top'),
    form('Chest', loft(chest, 36, 14), 'top'),
    form('Flecks', join(flecks(torso.front, 16, 0.13, 0.025, 0.17, 0.0026, 77), flecks(chest.front, 20, 0.125, 0.225, 0.39, 0.0026, 4111)), 'accent'),
    form('Neck', loft(surface([[0.4, 0.062, 0.062, -0.008], [0.43, 0.054, 0.055, -0.008], [0.5, 0.052, 0.055, -0.008]]), 24, 6), 'skin'),
    both((s) => {
      const arm = (pts, r, o) => sided(s, sweep(pts, r, { n: 20, flat: 0.95, ...o }));
      return [
        form(L(s, 'Sleeve L', 'Sleeve R'), arm([[0.095, 0.385, 0], [0.128, 0.34, 0], [0.162, 0.275, 0.002], [0.192, 0.205, 0.004], [0.197, 0.193, 0.005]], [0.03, 0.06, 0.066, 0.063, 0.058]), 'top'),
        form(L(s, 'Forearm L', 'Forearm R'), arm([[0.185, 0.225, 0.004], [0.212, 0.155, 0.01], [0.235, 0.09, 0.018], [0.246, 0.055, 0.022]], [0.05, 0.054, 0.046, 0.036]), 'skin'),
        ball(L(s, 'Fist L', 'Fist R'), 0.045, 'skin', [s * 0.253, 0.026, 0.027], [0.92, 0.95, 1.05]),
        pill(L(s, 'Thumb L', 'Thumb R'), 0.0125, 0.026, 'skin', [s * 0.232, 0.03, 0.068], { r: [0, 0, s * 1.05] }),
        form(L(s, 'Sleeve flecks L', 'Sleeve flecks R'), sided(s, join(...[[0.15, 0.31, 0.066], [0.172, 0.25, 0.068], [0.196, 0.225, 0.062], [0.14, 0.26, 0.052]].map(([x, y, z]) => sweep([[x, y - 0.003, z], [x, y, z + 0.0018], [x, y + 0.003, z]], [0.0006, 0.0024, 0.0006], { n: 6, per: 2 })))), 'accent'),
      ];
    }),
  ], [
    form('Head', loft(skull, 32, 18), 'skin'),
    form('Hair', shell(hair, 0, PI * 2, (u) => {
      const a = sideOf(u);
      return a < 0.5 ? 0.664 - 0.014 * (a / 0.5) ** 2 : a < 0.95 ? 0.65 - 0.055 * ((a - 0.5) / 0.45) : a < 1.7 ? 0.595 - 0.012 * Math.sin((a - 0.95) * 4.2) : 0.595 - 0.068 * Math.min(1, (a - 1.7) / 0.5);
    }, 0.731, { off: 0, th: 0.012, nu: 64, nv: 12 }), 'hair'),
    // the beard: one sheet from the edge of the mouth's window out to the cheeks and under the chin
    form('Beard', sheet((a, b) => {
      const th = -PI / 2 - a * PI * 2;
      const c = Math.cos(th);
      const d = Math.sin(th);
      const big = Math.max(Math.abs(c), Math.abs(d));
      const e = (Math.abs(c) ** 4 + Math.abs(d) ** 4) ** 0.25;
      const u1 = (c / big) * 2.1;
      const top = 0.572 + 0.03 * Math.max(0, (Math.abs(u1) - 0.5) / 1.6);
      const y1 = 0.538 + (d / big) * (d > 0 ? top - 0.538 : 0.061);
      const k = b ** 1.3;
      const u = (c / e) * 0.4 * (1 - k) + u1 * k;
      return beard.at(u, beard.tAt((0.538 + (d / e) * 0.0185) * (1 - k) + y1 * k), 0.0005);
    }, 72, 9, 0.009), 'hair'),
    both(eye),
    both((s) => brick(L(s, 'Brow L', 'Brow R'), [0.031, 0.0058, 0.009], 0.0025, 'ink', [s * 0.032, 0.6085, 0.084], { r: [0, 0, s * 0.05], role: L(s, 'browL', 'browR') })),
    pill('Nose', 0.0118, 0.03, 'accent', [0, 0.583, 0.094]),
    gape(0.024, 0.014, [0, 0.537, 0.0815], INK),
    lip(0.022, 0.005, 0.0062, INK, [0, 0.54, 0.084], 0.5),
  ], 0.49);
}

// ---------- Bunny ----------
function bunny() {
  const skull = surface([[0.293, 0.001, 0.001, 0.02], [0.3, 0.045, 0.045, 0.02], [0.325, 0.082, 0.072, 0.018], [0.362, 0.101, 0.082, 0.016], [0.4, 0.088, 0.08, 0.014], [0.435, 0.062, 0.06, 0.01], [0.457, 0.033, 0.034, 0.008], [0.464, 0.001, 0.001, 0.008]]);
  const vest = surface([[0.095, 0.05, 0.04, 0.008, 2.4], [0.105, 0.086, 0.066, 0.008, 2.4], [0.14, 0.116, 0.08, 0.006, 2.4], [0.19, 0.128, 0.083, 0.002, 2.4], [0.235, 0.14, 0.076, -0.004, 2.5], [0.262, 0.142, 0.056, -0.01, 2.6], [0.272, 0.05, 0.03, -0.01, 2.2]]);
  const ear = (w, z, off) => (a, b) => {
    // a long leaf, tipping forward
    const u = a * 2 - 1;
    const x = through([0.04, 0.054, 0.066, 0.066, 0.053], b * 4) + u * through([0.012, 0.024, 0.029, 0.022, 0.005], b * 4) * w;
    return [x, 0.447 + b * 0.237, z + through([0.003, 0, 0.007, 0.028, 0.056], b * 4) - off - 0.006 * (1 - u * u) * (w < 1 ? 1 : 0.6)];
  };
  const eye = (s) => {
    const p = [s * 0.036, 0.394, 0.09];
    return put(L(s, 'Eye L', 'Eye R'), p, [
      ball('White', 0.0285, 0xffffff, [p[0], p[1], p[2] - 0.005], [0.93, 1.08, 0.45]),
      ball('Pupil', 0.0098, INK, [p[0] - s * 0.003, p[1] - 0.001, p[2] + 0.0068], [1, 1.05, 0.5]),
      ball('Glint', 0.0028, 0xffffff, [p[0] - s * 0.003 + 0.0035, p[1] + 0.0035, p[2] + 0.0118], [1, 1, 0.5], GLINT),
    ], { role: L(s, 'eyeL', 'eyeR'), r: [-0.12, s * 0.28, 0] });
  };
  return character([
    form('Trousers', loft(surface([[0, 0.066, 0.05, 0.002], [0.016, 0.067, 0.051, 0.002]]), 28, 2), 'accent'),
    form('Belt', loft(surface([[0.013, 0.069, 0.053, 0.002], [0.017, 0.074, 0.058, 0.002], [0.029, 0.074, 0.058, 0.002], [0.033, 0.069, 0.053, 0.002]]), 28, 6), 0x7a4a8c),
    form('Waist', loft(surface([[0.03, 0.063, 0.048, 0.002], [0.06, 0.066, 0.05, 0.004], [0.12, 0.085, 0.062, 0.006]]), 28, 6), 'skin'),
    form('Vest', loft(vest, 36, 18), 'top'),
    form('Vest hem', loft(surface([[0.092, 0.05, 0.04, 0.008, 2.4], [0.1, 0.082, 0.063, 0.008, 2.4], [0.112, 0.096, 0.071, 0.0078, 2.4]]), 36, 4, 0.0035), 0x5a2f68),
    both((s) => [
      form(L(s, 'Vest shoulder L', 'Vest shoulder R'), sided(s, sweep([[0.09, 0.226, -0.006], [0.128, 0.222, -0.006], [0.15, 0.213, -0.005]], [0.043, 0.047, 0.0465], { n: 24, flat: 1 })), 'top'),
      form(L(s, 'Armhole L', 'Armhole R'), sided(s, sweep([[0.148, 0.2137, -0.005], [0.1535, 0.2117, -0.005]], [0.043, 0.041], { n: 24 })), 0x3f2149),
      form(L(s, 'Arm L', 'Arm R'), sided(s, sweep([[0.132, 0.23, -0.004], [0.156, 0.197, -0.002], [0.178, 0.145, 0.002], [0.19, 0.108, 0.006], [0.2, 0.075, 0.01]], [0.03, 0.034, 0.031, 0.021, 0.02])), 'skin'),
      form(L(s, 'Glove L', 'Glove R'), sided(s, sweep([[0.193, 0.1, 0.008], [0.203, 0.07, 0.011], [0.211, 0.044, 0.014], [0.213, 0.036, 0.015]], [0.035, 0.0305, 0.026, 0.022])), 'accent'),
      form(L(s, 'Glove rim L', 'Glove rim R'), sided(s, sweep([[0.1915, 0.1045, 0.008], [0.1935, 0.0985, 0.008]], [0.0355, 0.0358])), 0xd8402a),
      ball(L(s, 'Hand L', 'Hand R'), 0.028, 'accent', [s * 0.217, 0.024, 0.017], [0.9, 1, 1.05]),
      pill(L(s, 'Thumb L', 'Thumb R'), 0.0095, 0.016, 'accent', [s * 0.197, 0.026, 0.034], { r: [0.3, 0, s * 0.5] }),
    ]),
    form('Neck', loft(surface([[0.255, 0.029, 0.029, 0.002], [0.31, 0.028, 0.028, 0.006]]), 20, 3), 'skin'),
  ], [
    form('Head', loft(skull, 32, 20), 'skin'),
    both((s) => [
      form(L(s, 'Ear L', 'Ear R'), sided(s, sheet(ear(1, 0, 0), 8, 18, 0.008, { back: true })), 'skin'),
      form(L(s, 'Ear inner L', 'Ear inner R'), sided(s, sheet((a, b) => ear(0.72, 0, -0.0042)(a, 0.05 + b * 0.89), 6, 16, 0)), 'hair'),
    ]),
    both(eye),
    both((s) => form(L(s, 'Brow L', 'Brow R'), sided(s, sweep([[0.02, 0.404, 0.1], [0.024, 0.42, 0.0945], [0.042, 0.4275, 0.084], [0.063, 0.42, 0.072]], [0.002, 0.0045, 0.0045, 0.002], { n: 10 })), 'hair', { role: L(s, 'browL', 'browR') })),
    form('Nose bridge', sweep([[0, 0.352, 0.104], [0, 0.365, 0.106], [0, 0.39, 0.0985], [0, 0.436, 0.066]], [0.006, 0.011, 0.0085, 0.008]), 'skin'),
    both((s) => ball(L(s, 'Muzzle L', 'Muzzle R'), 0.036, 0xfde6ee, [s * 0.027, 0.338, 0.077], [1.08, 0.72, 0.72], { role: L(s, 'cheekL', 'cheekR') })),
    ball('Nose', 0.0092, 0xe06a90, [0, 0.3565, 0.1115], [1.15, 0.75, 0.7]),
    gape(0.02, 0.016, [0, 0.322, 0.091]),
    lip(0.026, 0.011, 0.0018, 'ink', [0, 0.3345, 0.1055], -0.9, 0.008),
    both((s) => brick(L(s, 'Tooth L', 'Tooth R'), [0.0098, 0.021, 0.006], 0.0018, 0xffffff, [s * 0.0053, 0.3255, 0.1045])),
  ], 0.3);
}

// ---------- mouths that hinge (Turtle, Frog) ----------
/**
 * A head split along the mouth: the lower front swings down on its hinge. lineY(u): the height of the mouth
 * line at angle u, out to ±reach at the corners. Returns the head's two halves.
 */
function splitHead(s, reach, lineY, top, bottom, { skin, chin, inside }) {
  const nu = 36;
  const corner1 = lineY(reach);
  // (the pieces share their edge points, so the head shades as one surface)
  const upper = join(
    shell(s, -reach, reach, lineY, top, { off: 0, th: 0, nu, nv: 14 }),
    shell(s, reach, PI * 2 - reach, corner1, top, { off: 0, th: 0, nu: 30, nv: 14 }),
    shell(s, reach, PI * 2 - reach, bottom, corner1, { off: 0, th: 0, nu: 30, nv: 10 }),
  );
  const lower = shell(s, -reach, reach, bottom, lineY, { off: 0, th: 0, nu, nv: 10 });
  // inside the cheeks: covers the gap behind the jaw's edge when it swings down
  const cheek = shell(s, reach - 0.45, reach + 0.15, corner1 - 0.045, corner1, { off: -0.012, th: 0, nu: 6, nv: 6 });
  const corner = s.at(reach, s.tAt(lineY(reach)));
  // the roof and floor of the mouth: the line's outline filled in to the hinge, where they cross to close the back
  const deck = (sign, dent) => sheet((a, b) => {
    const u = (a * 2 - 1) * reach;
    const p = s.at(u, s.tAt(lineY(u)), -0.0002);
    const z = p[2] + (corner[2] - p[2]) * b;
    return [p[0], p[1] + sign * (dent * Math.sin(b * PI) * Math.cos(u / reach * PI / 2) - 0.002 * b), z];
  }, nu, 6, 0, { flip: sign > 0 });
  const hinge = [0, r4(corner[1]), r4(corner[2])];
  const tongue = sheet((a, b) => {
    const x = (a * 2 - 1) * corner[0] * 0.4 * Math.sqrt(Math.max(0.01, 1 - (b * 1.9 - 0.95) ** 2 * 0.9));
    const f = s.at(0, s.tAt(lineY(0)));
    return [x, corner[1] + (f[1] - corner[1]) * (1 - b) - 0.004, f[2] - 0.022 + (corner[2] + 0.02 - f[2]) * b];
  }, 8, 8, 0.004);
  return [
    form('Head', upper, skin),
    form('Mouth roof', join(deck(1, 0.012), cheek, mirror(cheek)), inside, { mat: { double: true } }),
    put('Lower jaw', hinge, [form('Chin', lower, chin), form('Mouth floor', deck(-1, 0.012), inside, { mat: { double: true } }), form('Tongue', tongue, 0xe0666a)], { role: 'hinge' }),
  ];
}

// ---------- Turtle ----------
function turtle() {
  const skull = surface([[0.488, 0.05, 0.05, 0.035], [0.5, 0.08, 0.085, 0.042], [0.535, 0.106, 0.106, 0.05], [0.58, 0.12, 0.119, 0.054, 2, 0.12], [0.625, 0.119, 0.121, 0.054, 2, 0.12], [0.665, 0.101, 0.1, 0.05, 2, 0.107], [0.693, 0.064, 0.062, 0.045, 2, 0.068], [0.705, 0.001, 0.001, 0.043]]);
  const lineY = (u) => 0.619 - 0.019 * (Math.abs(u) / 1.35) ** 2;
  const belly = surface([[0.005, 0.06, 0.05, 0, 2.2], [0.035, 0.135, 0.088, 0, 2.3], [0.1, 0.172, 0.112, 0, 2.4], [0.19, 0.181, 0.118, 0, 2.4], [0.28, 0.172, 0.11, 0, 2.4], [0.36, 0.148, 0.092, -0.004, 2.4], [0.41, 0.125, 0.074, -0.008, 2.3], [0.436, 0.08, 0.05, -0.012]]);
  const C = [0, 0.232, -0.105];
  const dome = (x, y, off = 0) => {
    const R = [0.205 + off, 0.24 + off, 0.185 + off];
    const k = 1 - (x / R[0]) ** 2 - ((y - C[1]) / R[1]) ** 2;
    return [x, y, C[2] - R[2] * Math.sqrt(Math.max(0, k))];
  };
  const seam = (a, b) => stroke(dome, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], 0.0034, { off: 0.003, n: 14, flip: true });
  const hex = Array.from({ length: 6 }, (_, i) => [0.08 * Math.cos((i * PI) / 3), C[1] + 0.085 * Math.sin((i * PI) / 3)]);
  const out = hex.map(([x, y]) => [x * 1.95, C[1] + (y - C[1]) * 2.1]);
  const edge = hex.map(([x, y]) => {
    const k = 0.985 / Math.hypot(x / 0.205, (y - C[1]) / 0.24);
    return [x * k, C[1] + (y - C[1]) * k];
  });
  const seams = join(...hex.flatMap((p, i) => [seam(p, hex[(i + 1) % 6]), seam(p, out[i]), seam(out[i], out[(i + 1) % 6]), seam(out[i], edge[i])]));
  const eye = (s) => {
    const p = [s * 0.079, 0.6455, 0.137];
    return put(L(s, 'Eye L', 'Eye R'), p, [
      ball('Eye', 0.0165, 0x26262a, p, [0.95, 1.08, 0.55]),
      ball('Glint', 0.0042, 0xffffff, [p[0] + 0.004, p[1] + 0.006, p[2] + 0.0082], [1, 1, 0.5], GLINT),
    ], { role: L(s, 'eyeL', 'eyeR'), r: [-0.25, s * 0.72, 0] });
  };
  return character([
    block('sphere', { radius: 1, widthSegments: 36, heightSegments: 24 }, 'hair', C, { name: 'Shell', s: [0.205, 0.24, 0.185] }),
    form('Shell plates', seams, 'accent'),
    form('Shell rim', sweep(Array.from({ length: 20 }, (_, i) => [0.205 * Math.sin((i / 20) * PI * 2), C[1] + 0.236 * Math.cos((i / 20) * PI * 2), -0.092]), Array(20).fill(0.027), { closed: true, per: 2, n: 14, flat: 1 }), 'accent'),
    form('Belly', loft(belly, 36, 56, (t) => -0.006 * (1 - Math.abs(Math.sin(t * PI * 6.5)) ** 0.55)), 'top'),
    both((s) => pill(L(s, 'Leg L', 'Leg R'), 0.034, 0.02, 'accent', [s * 0.068, 0.012, 0.012], { s: [1.1, 0.7, 1] })),
    form('Neck', sweep([[0, 0.395, -0.022], [0, 0.44, -0.012], [0, 0.49, 0.015], [0, 0.53, 0.038]], [0.066, 0.062, 0.061, 0.066], { n: 24, up: [1, 0, 0] }), 'skin'),
    both((s) => [
      form(L(s, 'Shoulder L', 'Shoulder R'), sided(s, sweep([[0.135, 0.348, 0.0], [0.17, 0.347, 0.0], [0.2, 0.345, 0]], [0.026, 0.027, 0.026])), 'accent'),
      form(L(s, 'Arm L', 'Arm R'), sided(s, sweep([[0.185, 0.35, 0], [0.215, 0.33, 0.002], [0.248, 0.285, 0.006], [0.265, 0.225, 0.012], [0.281, 0.15, 0.02]], [0.012, 0.021, 0.02, 0.0185, 0.0185])), 'skin'),
      form(L(s, 'Glove L', 'Glove R'), sided(s, sweep([[0.281, 0.148, 0.02], [0.286, 0.12, 0.023], [0.291, 0.09, 0.026], [0.293, 0.07, 0.028], [0.294, 0.058, 0.029]], [0.024, 0.0215, 0.0235, 0.0245, 0.014], { flat: 1.15 })), 'accent'),
      form(L(s, 'Glove cuff L', 'Glove cuff R'), sided(s, sweep([[0.279, 0.16, 0.019], [0.2815, 0.147, 0.02], [0.283, 0.137, 0.021]], [0.0275, 0.0305, 0.028])), 'accent'),
      [-1, 0, 1].map((k) => pill(`Finger ${k + 2} ${L(s, 'L', 'R')}`, 0.0078, 0.024, 'accent', [s * 0.297, 0.044, 0.029 + k * 0.0165], { r: [-k * 0.18, 0, s * 0.08] })),
      pill(L(s, 'Thumb L', 'Thumb R'), 0.0075, 0.02, 'accent', [s * 0.272, 0.064, 0.041], { r: [0.2, 0, -s * 0.55] }),
    ]),
  ], [
    splitHead(skull, 1.35, lineY, 0.7048, 0.4885, { skin: 'skin', chin: 'skin', inside: 0x5a2030 }),
    form('Upper lip', shell(skull, -1.38, 1.38, (u) => lineY(u) + 0.0005, (u) => lineY(u) + 0.0105 * Math.sqrt(Math.max(0.02, 1 - (u / 1.4) ** 2)), { off: 0.005, th: 0.008, nu: 32, nv: 4 }), 'accent'),
    both((s) => ball(L(s, 'Eye patch L', 'Eye patch R'), 0.027, 'accent', [s * 0.0785, 0.6455, 0.1325], [1.15, 0.92, 0.28], { r: [-0.3, s * 0.72, 0] })),
    both(eye),
    both((s) => ball(L(s, 'Nostril L', 'Nostril R'), 0.0026, 'ink', [s * 0.012, 0.644, 0.1685], [1, 1, 0.6])),
  ], 0.5);
}

// ---------- Frog ----------
function frog() {
  const skull = surface([[0.3, 0.075, 0.05, -0.012, 2, 0.075], [0.33, 0.108, 0.088, -0.01, 2, 0.09], [0.37, 0.133, 0.133, -0.008, 2.1, 0.1], [0.412, 0.144, 0.165, -0.006, 2.1, 0.103], [0.45, 0.138, 0.146, -0.006, 2.1, 0.1], [0.49, 0.115, 0.108, -0.008, 2, 0.09], [0.522, 0.074, 0.07, -0.008, 2, 0.062], [0.538, 0.001, 0.001, -0.008]]);
  const lineY = (u) => 0.427 - 0.011 * (Math.abs(u) / 1.4) ** 2;
  const trunk = surface([[0, 0.079, 0.052, 0, 2.3], [0.08, 0.081, 0.055, 0, 2.3], [0.17, 0.088, 0.06, -0.002, 2.3], [0.25, 0.112, 0.068, -0.006, 2.3], [0.3, 0.12, 0.066, -0.01, 2.2], [0.335, 0.095, 0.055, -0.012, 2]]);
  // the hip marking wraps the side, so it's drawn round the trunk: x is the distance along the skin
  const aroundSide = (x, y, o) => trunk.at(x / 0.075, trunk.tAt(y), o);
  const hip = [[0.066, 0.03], [0.074, 0.056], [0.098, 0.084]];
  /** black marking with a yellow heart */
  const mark = (name, on, lines, w, o = {}) => [
    form(name, join(...lines.map((l) => stroke(on, l, w, { off: 0.0016, ...o }))), 'hair'),
    form(`${name} centre`, join(...lines.map((l) => stroke(on, l, w * 0.42, { off: 0.0028, ...o }))), 0xf4e62a),
  ];
  const eye = (s) => {
    const p = [s * 0.108, 0.494, 0.06];
    return put(L(s, 'Eye L', 'Eye R'), p, [
      ball('Rim', 0.046, 'top', [p[0] - s * 0.002, p[1], p[2] - 0.0095], [0.98, 1, 0.9]),
      ball('Eye', 0.041, 'eye', p, [0.95, 1.02, 0.95]),
      ball('Slit', 0.0275, INK, [p[0], p[1], p[2] + 0.0165], [0.46, 1.16, 0.9]),
      ball('Glint', 0.0052, 0xffffff, [p[0] + 0.012, p[1] + 0.016, p[2] + 0.036], [1, 1, 0.6], GLINT),
    ], { role: L(s, 'eyeL', 'eyeR'), r: [0, s * 0.5, 0] });
  };
  const arm = [[0.108, 0.315, -0.012], [0.135, 0.3, -0.01], [0.16, 0.24, -0.004], [0.18, 0.185, 0], [0.198, 0.115, 0.008], [0.214, 0.05, 0.016]];
  const armR = [0.014, 0.0275, 0.0265, 0.0265, 0.021, 0.0165];
  const onArm = (k) => [0, 1, 2].map((c) => {
    const i = Math.min(arm.length - 2, Math.floor(k));
    return arm[i][c] + (arm[i + 1][c] - arm[i][c]) * (k - i);
  });
  const band = (k0, k1, grow) => {
    const ks = [k0, (k0 + k1) / 2, k1];
    const r = (k) => armR[Math.floor(k)] + (armR[Math.min(5, Math.floor(k) + 1)] - armR[Math.floor(k)]) * (k % 1) + grow;
    return sweep(ks.map(onArm), ks.map(r), { n: 20, per: 3 });
  };
  return character([
    form('Trunk', loft(trunk, 32, 16), 'skin'),
    form('Belly', shell(trunk, -0.98, 0.98, 0.001, 0.334, { off: 0.0018, nu: 18, nv: 14 }), 'top'),
    both((s) => [
      form(L(s, 'Hip marking L', 'Hip marking R'), sided(s, stroke(aroundSide, hip, 0.0125)), 'hair'),
      form(L(s, 'Hip marking centre L', 'Hip marking centre R'), sided(s, stroke(aroundSide, hip, 0.0052, { off: 0.0032 })), 0xf4e62a),
    ]),
    mark('Back stripes', trunk.back, [-1, 1].map((s) => [[s * 0.045, 0.31], [s * 0.034, 0.25], [s * 0.044, 0.19], [s * 0.026, 0.12], [s * 0.03, 0.06]]), 0.0125, { flip: true }),
    both((s) => [
      form(L(s, 'Arm L', 'Arm R'), sided(s, sweep(arm, armR)), 'skin'),
      form(L(s, 'Arm bands L', 'Arm bands R'), sided(s, join(band(1.55, 2.1, 0.0025), band(3.35, 3.8, 0.0025))), 'hair'),
      form(L(s, 'Arm band centre L', 'Arm band centre R'), sided(s, band(1.73, 1.92, 0.0042)), 0xf4e62a),
      form(L(s, 'Hand L', 'Hand R'), sided(s, sweep([[0.208, 0.068, 0.013], [0.216, 0.044, 0.017], [0.2215, 0.026, 0.02], [0.2235, 0.018, 0.021]], [0.0172, 0.019, 0.0215, 0.012], { flat: 1.25 })), 'accent'),
      [-1, 0, 1].map((k) => [
        pill(`Finger ${k + 2} ${L(s, 'L', 'R')}`, 0.0062, 0.026, 'accent', [s * (0.226 + Math.abs(k) * -0.002), 0.006, 0.021 + k * 0.018], { r: [-k * 0.35, 0, s * 0.12] }),
        ball(`Finger pad ${k + 2} ${L(s, 'L', 'R')}`, 0.0108, 'accent', [s * 0.228, -0.013, 0.021 + k * 0.025], [1, 0.85, 1]),
      ]),
    ]),
  ], [
    splitHead(skull, 1.4, lineY, 0.5378, 0.301, { skin: 'skin', chin: 'top', inside: 0xd8484a }),
    form('Lip', sweep(Array.from({ length: 13 }, (_, i) => {
      const u = (i / 6 - 1) * 1.4;
      return skull.at(u, skull.tAt(lineY(u) + 0.001), 0.0006);
    }), Array.from({ length: 13 }, (_, i) => (i % 12 ? 0.0024 : 0.0012)), { n: 8, up: [0, 1, 0] }), 0xb8342c),
    both((s) => [
      ball(L(s, 'Eye bulge L', 'Eye bulge R'), 0.05, 'skin', [s * 0.094, 0.4935, 0.034], [0.95, 0.99, 0.95]),
    ]),
    both(eye),
    mark('Brow stripe', skull.front, [[[0, 0.45], [0, 0.475], [0, 0.505]], ...[-1, 1].map((s) => [[0, 0.497], [s * 0.016, 0.517], [s * 0.04, 0.5255]])], 0.0145),
    mark('Nape marking', skull.back, [[[0, 0.51], [0, 0.465], [0, 0.415]]], 0.021, { flip: true }),
    both((s) => ball(L(s, 'Nostril L', 'Nostril R'), 0.0028, 'ink', [s * 0.022, 0.4445, 0.1385], [1, 1, 0.6])),
  ], 0.31);
}
export const CAST = [
  { id: 'pp-cappy', name: 'Cappy', palette: { skin: 0xf7dcb6, hair: 0xe79a45, top: 0x5d877c, accent: 0xe8452b, eye: 0xc8402f, ink: 0x2a1d18 }, blueprint: cappy },
  { id: 'pp-bizdude', name: 'Biz Dude', palette: { skin: 0xf2c6ae, hair: 0x9a5f4c, top: 0x2c5672, accent: 0xb84a44, eye: 0x1a1718, ink: 0x5c3a30 }, blueprint: bizdude },
  { id: 'pp-robert', name: 'Robert', palette: { skin: 0xf48fe4, hair: 0xdb35c6, top: 0x1f4038, accent: 0x3fe6ea, eye: 0x1a1718, ink: 0xb8279f }, blueprint: robert },
  { id: 'pp-bunny', name: 'Bunny', palette: { skin: 0xf7b3cb, hair: 0xe58bae, top: 0x9b58aa, accent: 0xf2921c, eye: 0x1a1718, ink: 0x8a3a58 }, blueprint: bunny },
  { id: 'pp-turtle', name: 'Turtle', palette: { skin: 0x68e070, hair: 0x274f2c, top: 0xf0dc6c, accent: 0x3f944a, eye: 0x26262a, ink: 0x1f5a28 }, blueprint: turtle },
  { id: 'pp-frog', name: 'Frog', palette: { skin: 0x22cc22, hair: 0x1c1c1c, top: 0xc3c4d2, accent: 0xf29a2a, eye: 0xf0484a, ink: 0x0f5a14 }, blueprint: frog },
];
