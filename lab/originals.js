// Seventeen original characters modelled in code: five pets, a unicorn, five people and six mascots. They share a build
// (big head, small waist-up body) and are put together from the kit below; every part is an editable block.

import { join, loft, mirror, sheet, shell, stroke, surface, sweep } from './shapes.js';
import { prism } from './meshkit.js';
import { GLINT, INK, L, PI, ball, block, both, brick, character, coat, form, gape, lip, pill, put, sided, splitHead } from './parts.js';

const { abs, asin, atan2, cos, max, sin } = Math;
const WHITE = 0xfaf7f2;
const DOWNY = 0xe6dfd4; // white fur: a shade down, so its strands still show in full light
const NECK = 0.29;

// ---------- kit ----------
/** a rounded solid: centre height y, half height h, half width x, front depth z, back depth b, centre c;
 *  e squares it off seen from above, v seen from the front; pear widens the bottom */
const egg = ({ y, h, x, z, b = z, c = 0, e = 2, v = 2, pear = 0 }) =>
  surface(Array.from({ length: 13 }, (_, i) => {
    const s = sin((i / 12 - 0.5) * PI);
    const r = max(0.003, (1 - abs(s) ** v) ** (1 / v)) * (1 - pear * s);
    return [y + h * s, x * r, z * r, c, e, b * r];
  }));
/** a waist-up body: half widths at the waist, belly, chest and shoulders */
const trunk = (w, d = 0.8, e = 2.3) => surface([[0, w[0], w[0] * d, 0, e], [0.09, w[1], w[1] * d, 0, e], [0.18, w[2], w[2] * d, 0, e], [0.245, w[3], w[3] * d, 0, e], [0.29, w[3] * 0.6, w[3] * 0.5, 0, 2]]);
const disc = (y, x, z, th, { c = 0, e = 2, hole = 0.3 } = {}) => surface([[y, x * hole, z * hole, c, e], [y + th * 0.15, x * 0.985, z * 0.985, c, e], [y + th * 0.5, x, z, c, e], [y + th * 0.85, x * 0.985, z * 0.985, c, e], [y + th, x * hole, z * hole, c, e]]);
/** a group whose children keep their own coordinates */
const at = (name, p, r, children, extra = {}) => ({ shape: 'group', name, p, r, s: [1, 1, 1], ...extra, children: children.flat(9).filter(Boolean) });
/** where (x, y) lands on the front of a surface, and the turn that faces the same way */
function on(s, x, y, off = 0, turn = 1) {
  const p = s.front(x, y, off);
  const q = s.front(x, y, off + 0.01);
  const n = p.map((v, i) => (q[i] - v) / 0.01);
  return { p, r: [atan2(-n[1], n[2]) * turn, asin(Math.min(1, max(-1, n[0]))) * turn, 0] };
}
const solid = (name, o, color, extra) => form(name, loft(egg(o), 28, 14), color, extra);

/** two round shiny eyes */
const beads = (s, x, y, r, { color = 'eye', tall = 1.12, off = 0.0015 } = {}) => both((k) => {
  const { p, r: turn } = on(s, k * x, y, off, 0.8);
  return at(L(k, 'Eye L', 'Eye R'), p, turn, [
    ball('Eye', r, color, [0, 0, 0], [1, tall, 0.55]),
    ball('Glint', r * 0.3, 0xffffff, [r * 0.3, r * 0.42, r * 0.5], [1, 1, 0.5], GLINT),
    ball('Small glint', r * 0.14, 0xffffff, [-r * 0.34, -r * 0.35, r * 0.48], [1, 1, 0.5], GLINT),
  ], { role: L(k, 'eyeL', 'eyeR') });
});
/** one white eye with an iris; lid: how much of it a sleepy eyelid covers (0..1) */
const looker = (r, k, { iris = 0.6, pupil = 0.34, slit = 1, tall = 1.1, white = WHITE, color = 'eye', lid = 0, skin = 'skin', tilt = 0 } = {}) => [
  ball('White', r, white, [0, 0, 0], [1, tall, 0.5]),
  ball('Iris', r * iris, color, [-k * r * 0.14, 0, r * 0.38], [1, tall, 0.17 / iris]),
  ball('Pupil', r * pupil, INK, [-k * r * 0.15, 0, r * 0.46], [slit, slit < 1 ? 1.5 : 1.08, 0.14 / pupil]),
  ball('Glint', r * 0.17, 0xffffff, [-k * r * 0.15 + r * 0.2, r * 0.27, r * 0.565], [1, 1, 0.5], GLINT),
  lid && block('sphere', { radius: r * 1.07, widthSegments: 24, heightSegments: 12, thetaLength: PI * lid }, skin, [0, 0, 0], { name: 'Eyelid', r: [0.12, 0, k * tilt], s: [1, tall, 0.56] }),
];
const lookers = (s, x, y, r, o = {}) => both((k) => {
  const { p, r: turn } = on(s, k * x, y, o.off ?? -0.004, 0.7);
  return at(L(k, 'Eye L', 'Eye R'), p, turn, looker(r, k, o), { role: L(k, 'eyeL', 'eyeR') });
});
/** brows: tilt lowers the inner end (cross) or raises it (worried, below 0) */
const brows = (s, x, y, len, r, color = 'ink', tilt = 0, off = 0.003) => both((k) => {
  const { p, r: turn } = on(s, k * x, y, off, 0.8);
  return pill(L(k, 'Brow L', 'Brow R'), r, len, color, p, { r: [0, turn[1], PI / 2 + k * tilt], role: L(k, 'browL', 'browR') });
});
/** the open mouth and the lip line on a surface; cat: the two-curved muzzle mouth */
function mouth(s, y, { w = 0.03, d = 0.013, t = 0.0027, color = INK, mood = 0.5, cat = false, open = [0.024, 0.02], inside } = {}) {
  const p = s.front(0, y);
  const bend = max(0, p[2] - s.front(w, y)[2]);
  const q = [0, y, p[2] + 0.0045];
  const arc = (k) => sweep([0, 0.25, 0.5, 0.75, 1].map((a) => [k * a * w, y + d * (0.5 - sin(a * PI)), q[2] - bend * a * a]), [t, t, t, t, t * 0.6], { n: 8 });
  return [
    gape(open[0], open[1], [0, y - open[1] * 0.35, p[2] - 0.003], inside),
    cat ? put('Mouth', q, [form('Lip line', join(arc(1), arc(-1)), color)], { role: 'mouth', mood }) : lip(w, d, t, color, q, mood, bend),
  ];
}
const cheeks = (s, x, y, r, color, flat = 0.3) => both((k) => {
  const { p, r: turn } = on(s, k * x, y, -r * 0.12);
  return ball(L(k, 'Cheek L', 'Cheek R'), r, color, p, [1.25, 0.8, flat], { r: turn, role: L(k, 'cheekL', 'cheekR') });
});
/** an oval marking painted on a surface: centred at angle u and height y */
const spot = (s, u, y, ru, ry, off = 0.0018) => sheet((a, b) => s.at(u + ru * b * cos(-a * PI * 2), s.tAt(y + ry * b * sin(-a * PI * 2)), off), 28, 6);
/** a marking for a coat of fur, painted where spot() would paint it: (u, y) and half sizes; len: share of the coat's length */
const mark = (s, u, y, ru, ry, color, len = 1) => {
  const at = s.at(u, s.tAt(y));
  return { at, turn: u, r: [Math.hypot(at[0], at[2]) * sin(Math.min(1.4, ru)), ry, 0.09], color, len };
};
/** fur clipped short round places on the front of a face: [x, y, radius, share of the length], both sides */
const clip = (s, list) => list.flatMap(([x, y, r, k]) => (x ? [-x, x] : [0]).map((q) => [...s.front(q, y), r, k]));
/** both arms along a path drawn for the right one, ending in mittens */
const arms = (path, r, color, { skin = 'skin', hand = 0.034, thumb = true, cuff, end = [0, -0.018, 0.004], fur = 0, paw = fur * 0.6 } = {}) => both((k) => {
  const last = path[path.length - 1];
  const h = last.map((v, i) => v + end[i]);
  return [
    form(L(k, 'Arm L', 'Arm R'), sided(k, sweep(path, r)), color, fur ? coat(color, fur) : {}),
    cuff && form(L(k, 'Cuff L', 'Cuff R'), sided(k, sweep([path[path.length - 2].map((v, i) => v + (last[i] - v) * 0.72), last.map((v, i) => v + (last[i] - path[path.length - 2][i]) * 0.1)], [r[r.length - 1] * 1.22, r[r.length - 1] * 1.22])), cuff),
    hand && ball(L(k, 'Hand L', 'Hand R'), hand, skin, [k * h[0], h[1], h[2]], [0.92, 1, 0.95], paw ? coat(skin, paw) : {}),
    thumb && pill(L(k, 'Thumb L', 'Thumb R'), hand * 0.32, hand * 0.5, skin, [k * (h[0] - hand * 0.72), h[1] + hand * 0.15, h[2] + hand * 0.62], { r: [0.3, 0, k * 0.5] }),
  ];
});
const DOWN = [[0.075, 0.235, 0], [0.115, 0.2, 0.004], [0.145, 0.13, 0.012], [0.152, 0.065, 0.024]];
const DOWN_R = [0.02, 0.036, 0.034, 0.03];
/** a tapering spike from a to b */
const spike = (a, b, r, tip = 0.002) => sweep([a, a.map((v, i) => (v + b[i]) / 2), b], [r, r * 0.62, tip], { n: 14 });
/** an upright ear, local to its base; full: how far up it stays wide (0 = a plain point) */
const leafEar = (w, h, d, full = 0) => surface([[-h * 0.25, w * 0.8, d * 0.8], [0, w * 0.97, d], [h * 0.25, w * 0.95, d], [h * 0.5, w * (0.74 + full * 0.2), d * 0.85], [h * 0.75, w * (0.42 + full * 0.3), d * 0.6], [h * 0.92, w * (0.16 + full * 0.24), d * 0.35], [h, 0.003, 0.003]]);

const neck = (w = 0.045, fur = 0) => form('Neck', loft(surface([[0.24, w, w], [0.33, w, w]]), 24, 3), 'skin', fur ? coat('skin', fur) : {});

// ---------- pets ----------
/** Miso: a smug calico in a roll-neck jumper */
function cat() {
  const s = egg({ y: 0.455, h: 0.165, x: 0.2, z: 0.165, b: 0.15, e: 2.2, v: 2.25, pear: 0.1 });
  const m = egg({ y: 0.405, h: 0.042, x: 0.068, z: 0.05, c: 0.13 });
  const body = trunk([0.125, 0.135, 0.128, 0.1]);
  const ear = leafEar(0.062, 0.125, 0.026, 0.1);
  return character([
    form('Jumper', loft(body, 30, 14), 'top'),
    [0.045, 0.1, 0.155].map((y, i) => form(`Stripe ${i + 1}`, shell(body, 0, PI * 2, y, y + 0.018, { off: 0.0022, th: 0.003, nu: 36, nv: 2 }), 'accent')),
    form('Roll neck', loft(egg({ y: 0.283, h: 0.034, x: 0.098, z: 0.086, v: 3 }), 28, 10), 'top'),
    arms(DOWN, DOWN_R, 'top', { skin: DOWNY, cuff: 'accent', thumb: false, paw: 0.007 }),
  ], [
    form('Head', loft(s, 36, 20), 'skin', coat('skin', 0.013, {
      flow: [0, 0.43, 0.17],
      marks: [mark(s, 0.72, 0.568, 0.6, 0.05, 'hair'), mark(s, 2.6, 0.5, 0.5, 0.08, 'hair'), mark(s, -0.8, 0.57, 0.52, 0.045, 0x4a3f45), mark(s, -2.3, 0.42, 0.45, 0.07, 0x4a3f45), mark(s, 1.3, 0.38, 0.35, 0.05, 'skin', 2.1), mark(s, -1.3, 0.38, 0.35, 0.05, 'skin', 2.1)],
      trims: clip(s, [[0.077, 0.462, 0.036, 0.22], [0.08, 0.53, 0.014, 0.4], [0, 0.415, 0.05, 0.35]]),
    })),
    both((k) => at(L(k, 'Ear L', 'Ear R'), [k * 0.122, 0.565, -0.005], [-0.05, 0, -k * 0.38], [
      form('Ear', loft(ear, 22, 12), 'hair', coat(L(k, 0x4a3f45, 'hair'), 0.007, { marks: [{ at: [0, 0.035, 0.035], r: [0.047, 0.062, 0.036], color: 0xf2a3a8, len: 0.35 }] })),
    ])),
    lookers(s, 0.077, 0.462, 0.037, { iris: 0.8, pupil: 0.36, slit: 0.48, lid: 0.36, tilt: 0.12, off: 0.001 }),
    form('Muzzle', loft(m, 26, 12), WHITE, coat(DOWNY, 0.0042)),
    ball('Nose', 0.0135, 0xe8798a, [0, 0.427, 0.178], [1.2, 0.75, 0.6]),
    mouth(m, 0.404, { w: 0.03, d: 0.012, cat: true, open: [0.018, 0.017] }),
    both((k) => form(L(k, 'Whiskers L', 'Whiskers R'), sided(k, join(...[0.012, 0, -0.013].map((d) => sweep([[0.062, 0.407 + d * 0.5, 0.156], [0.12, 0.41 + d * 1.6, 0.15], [0.185, 0.402 + d * 3, 0.115]], [0.0016, 0.0014, 0.0006], { n: 6 })))), 0x6b5d62)),
    brows(s, 0.08, 0.53, 0.018, 0.004, 0x4a3f45, -0.1, 0.009),
  ], NECK);
}

/** Biscuit: a scruffy pup with a spotted eye, flying ears and a bandana */
function dog() {
  const s = egg({ y: 0.465, h: 0.17, x: 0.172, z: 0.155, b: 0.15, v: 2.4, pear: -0.04 });
  const m = egg({ y: 0.405, h: 0.055, x: 0.082, z: 0.082, c: 0.115, v: 2.3 });
  const body = trunk([0.125, 0.13, 0.118, 0.092]);
  return character([
    form('Body', loft(body, 30, 14), 'skin', coat('skin', 0.016, { marks: [mark(body, 0, 0.13, 0.62, 0.105, DOWNY, 1.2)], trims: [[0, 0.225, 0.09, 0.07, 0.35], [0, 0.18, 0.1, 0.035, 0.4]] })),
    form('Bandana', loft(egg({ y: 0.27, h: 0.024, x: 0.108, z: 0.094, v: 2.6 }), 28, 8), 'top'),
    form('Bandana point', sheet((a, b) => {
      const w = 0.082 * b + 0.004;
      return [(a * 2 - 1) * w, 0.158 + b * 0.108, 0.106 - 0.012 * b - 0.18 * ((a * 2 - 1) * w) ** 2 * 10];
    }, 10, 8, 0.006, { back: true }), 'top'),
    [[-0.026, 0.236], [0.026, 0.236], [0, 0.205]].map(([x, y], i) => ball(`Dot ${i + 1}`, 0.0075, 'accent', [x, y, 0.1015], [1, 1, 0.45])),
    arms(DOWN, DOWN_R, 'skin', { skin: DOWNY, thumb: false, hand: 0.036, fur: 0.015 }),
  ], [
    // (a floppy crest on top)
    form('Head', loft(s, 34, 20), 'skin', coat('skin', 0.016, {
      flow: [0, 0.44, 0.17],
      marks: [mark(s, 0.5, 0.492, 0.36, 0.062, 'hair'), { at: [0, 0.632, 0.02], r: [0.075, 0.05, 0.085], color: 'skin', len: 2.9 }],
      trims: clip(s, [[0.066, 0.482, 0.02, 0.24], [0.066, 0.545, 0.016, 0.45], [0, 0.42, 0.055, 0.4]]),
    })),
    // one ear up and tipping over, one hanging
    form('Ear L', sweep([[-0.105, 0.585, 0], [-0.165, 0.6, 0.005], [-0.212, 0.545, 0.02], [-0.224, 0.455, 0.03], [-0.214, 0.4, 0.03], [-0.206, 0.374, 0.03]], [0.03, 0.042, 0.052, 0.056, 0.042, 0.003], { flat: 0.42, up: [0, 0, 1] }), 'hair', coat('hair', 0.017)),
    form('Ear R', sweep([[0.1, 0.59, 0], [0.148, 0.66, 0], [0.196, 0.685, 0.012], [0.234, 0.645, 0.035], [0.243, 0.61, 0.045], [0.246, 0.59, 0.049]], [0.034, 0.046, 0.048, 0.043, 0.03, 0.003], { flat: 0.42 }), 'hair', coat('hair', 0.014)),
    beads(s, 0.066, 0.482, 0.0215),
    form('Muzzle', loft(m, 28, 14), WHITE, coat(DOWNY, 0.005)),
    ball('Nose', 0.025, 0x2b2226, [0, 0.443, 0.186], [1.2, 0.85, 0.75]),
    ball('Nose shine', 0.006, 0xffffff, [-0.006, 0.452, 0.2025], [1.5, 0.8, 0.4], GLINT),
    mouth(m, 0.402, { w: 0.042, d: 0.016, cat: true, open: [0.026, 0.024], mood: 0.85 }),
    form('Tongue', sheet((a, b) => {
      const u = a * 2 - 1;
      return [0.02 + u * 0.0145 * (1 - (1 - b) ** 4 * 0.6), 0.359 + b * 0.036, 0.1905 + 0.006 * sin(b * PI) - 0.004 * u * u];
    }, 8, 8, 0.006, { back: true }), 0xef7f86),
    brows(s, 0.066, 0.545, 0.02, 0.0065, 'hair', -0.25, 0.011),
  ], NECK);
}

/** Nugget: a hamster with stuffed cheeks, hugging a sunflower seed */
function hamster() {
  const s = egg({ y: 0.44, h: 0.165, x: 0.195, z: 0.165, b: 0.155, v: 2.2, pear: 0.12 });
  const m = egg({ y: 0.398, h: 0.04, x: 0.05, z: 0.04, c: 0.145 });
  const body = trunk([0.15, 0.16, 0.142, 0.105], 0.84, 2.1);
  const seed = egg({ y: 0.128, h: 0.056, x: 0.036, z: 0.02, c: 0.158, v: 1.75, pear: 0.3 });
  return character([
    form('Body', loft(body, 32, 14), 'skin', coat('skin', 0.013, { marks: [mark(body, 0, 0.12, 0.85, 0.115, DOWNY, 0.9)], trims: [[0, 0.128, 0.13, 0.05, 0.3]] })),
    form('Seed', loft(seed, 20, 12), 0x3d3436),
    form('Seed stripes', join(...[-0.5, 0, 0.5].map((u) => shell(seed, u - 0.09, u + 0.09, 0.086, 0.172, { off: 0.0012, th: 0, nu: 3, nv: 10 }))), 0xe9dfcf),
    arms([[0.09, 0.225, 0.02], [0.142, 0.19, 0.06], [0.125, 0.142, 0.125], [0.066, 0.125, 0.162]], [0.02, 0.036, 0.034, 0.026], 'skin', { skin: 0xf6b9ae, hand: 0.026, thumb: false, fur: 0.01, paw: 0, end: [-0.014, 0, 0.004] }),
  ], [
    form('Head', loft(s, 36, 20), 'skin', coat('skin', 0.014, {
      flow: [0, 0.42, 0.17],
      marks: [mark(s, 0, 0.5, 0.17, 0.085, DOWNY)],
      trims: clip(s, [[0.08, 0.477, 0.024, 0.26], [0.08, 0.527, 0.011, 0.45], [0, 0.405, 0.036, 0.35]]),
    })),
    both((k) => at(L(k, 'Ear L', 'Ear R'), [k * 0.118, 0.582, -0.01], [0, k * 0.35, -k * 0.5], [
      ball('Ear', 0.046, 'hair', [0, 0, 0], [1, 1, 0.42], coat('hair', 0.007, { marks: [{ at: [0, -0.002, 0.022], r: [0.034, 0.034, 0.02], color: 0xf6b9ae, len: 0.3 }] })),
    ])),
    both((k) => at(L(k, 'Cheek L', 'Cheek R'), [k * 0.112, 0.383, 0.07], [0, 0, 0], [
      ball('Pouch', 0.084, WHITE, [0, 0, 0], [1.05, 0.86, 0.95], coat(DOWNY, 0.013, { marks: [{ at: [k * 0.035, 0.016, 0.0705], turn: k * 0.42, r: [0.028, 0.019, 0.05], color: 'accent', len: 0.8 }] })),
    ], { role: L(k, 'cheekL', 'cheekR') })),
    beads(s, 0.08, 0.477, 0.026),
    form('Muzzle', loft(m, 24, 12), WHITE, coat(DOWNY, 0.0035)),
    ball('Nose', 0.0105, 0xe8798a, [0, 0.42, 0.181], [1.25, 0.8, 0.6]),
    mouth(m, 0.4, { w: 0.022, d: 0.009, t: 0.0022, cat: true, open: [0.015, 0.015] }),
    both((k) => brick(L(k, 'Tooth L', 'Tooth R'), [0.0082, 0.0145, 0.005], 0.0016, 0xffffff, [k * 0.0045, 0.3865, 0.189])),
    brows(s, 0.08, 0.527, 0.012, 0.0045, 'hair', -0.3, 0.009),
  ], NECK);
}

/** Clover: a bookish lop-eared gardener rabbit in round glasses */
function rabbit() {
  const s = egg({ y: 0.45, h: 0.16, x: 0.165, z: 0.15, b: 0.145, v: 2.15, pear: 0.14 });
  const m = egg({ y: 0.398, h: 0.036, x: 0.056, z: 0.045, c: 0.126 });
  const body = trunk([0.118, 0.125, 0.112, 0.088]);
  const lens = (k) => on(s, k * 0.068, 0.468, 0.024, 0.55);
  return character([
    neck(0.06, 0.008),
    form('Shirt', loft(body, 30, 14), WHITE),
    form('Dungarees', loft(surface([[0, 0.123, 0.099, 0, 2.3], [0.06, 0.129, 0.105, 0, 2.3], [0.1, 0.13, 0.106, 0, 2.3], [0.112, 0.124, 0.1, 0, 2.3]]), 30, 6), 'top'),
    form('Bib', shell(body, -0.62, 0.62, 0.095, 0.19, { off: 0.008, nu: 14, nv: 8 }), 'top'),
    both((k) => [
      form(L(k, 'Strap L', 'Strap R'), sided(k, sweep([[0.055, 0.183, 0.099], [0.063, 0.225, 0.083], [0.062, 0.268, 0.045], [0.058, 0.275, 0], [0.05, 0.235, -0.075], [0.045, 0.11, -0.1]], [0.012, 0.012, 0.012, 0.012, 0.012, 0.012], { flat: 0.4, n: 10 })), 'top'),
      ball(L(k, 'Button L', 'Button R'), 0.0095, 'accent', [k * 0.055, 0.176, 0.103], [1, 1, 0.5]),
    ]),
    // a four-leaf clover
    [0.785, 2.356, 3.927, 5.498].map((a, i) => ball(`Leaf ${i + 1}`, 0.0135, 0x5fae58, [cos(a) * 0.0135, 0.136 + sin(a) * 0.0135, 0.1115], [1, 1, 0.35])),
    form('Stem', sweep([[0.002, 0.13, 0.1125], [0.008, 0.115, 0.1125], [0.018, 0.106, 0.111]], [0.0026, 0.0026, 0.002], { n: 6 }), 0x5fae58),
    arms(DOWN, [0.018, 0.031, 0.029, 0.026], WHITE, { cuff: 'accent', hand: 0.031, thumb: false, paw: 0.007 }),
  ], [
    form('Head', loft(s, 34, 20), 'skin', coat('skin', 0.012, {
      flow: [0, 0.42, 0.16],
      marks: [mark(s, 0.78, 0.403, 0.17, 0.02, 0xf2a7ae, 0.8), mark(s, -0.78, 0.403, 0.17, 0.02, 0xf2a7ae, 0.8)],
      trims: clip(s, [[0.068, 0.468, 0.024, 0.26], [0.07, 0.545, 0.013, 0.45], [0, 0.405, 0.04, 0.35]]),
    })),
    // long ears: one hangs, one stands and folds over
    form('Ear L', sweep([[-0.07, 0.585, -0.01], [-0.125, 0.63, -0.01], [-0.19, 0.6, 0], [-0.222, 0.5, 0.01], [-0.226, 0.385, 0.02], [-0.222, 0.34, 0.022], [-0.219, 0.312, 0.022]], [0.028, 0.036, 0.042, 0.048, 0.047, 0.035, 0.003], { flat: 0.45 }), 'skin', coat('skin', 0.011)),
    form('Ear R', sweep([[0.06, 0.59, -0.01], [0.078, 0.68, -0.012], [0.098, 0.775, 0], [0.142, 0.815, 0.03], [0.186, 0.77, 0.055], [0.2, 0.732, 0.062], [0.206, 0.708, 0.065]], [0.026, 0.036, 0.042, 0.043, 0.04, 0.028, 0.003], { flat: 0.45 }), 'skin', coat('skin', 0.009, { marks: [{ at: [0.078, 0.68, 0.02], turn: 0, r: [0.024, 0.075, 0.022], color: 'hair', len: 0.4 }] })),
    beads(s, 0.068, 0.468, 0.0215),
    both((k) => {
      const { p, r } = lens(k);
      return at(L(k, 'Lens L', 'Lens R'), p, r, [
        block('torus', { radius: 0.046, tube: 0.0042, radialSegments: 10, tubularSegments: 36 }, 'accent', [0, 0, 0], { name: 'Rim' }),
        ball('Glass', 0.045, 0xdff3ff, [0, 0, 0], [1, 1, 0.04], { mat: { kind: 'phong', color: 0xdff3ff, opacity: 0.12 } }),
      ]);
    }),
    form('Bridge', sweep([[-0.026, 0.474, 0.174], [0, 0.481, 0.18], [0.026, 0.474, 0.174]], [0.0036, 0.0036, 0.0036], { n: 8, up: [0, 1, 0] }), 'accent'),
    both((k) => form(L(k, 'Temple L', 'Temple R'), sided(k, sweep([[0.114, 0.472, 0.148], [0.156, 0.478, 0.105], [0.176, 0.48, 0.02]], [0.0032, 0.0032, 0.0032], { n: 8, up: [0, 1, 0] })), 'accent')),
    form('Muzzle', loft(m, 24, 12), WHITE, coat(DOWNY, 0.0038)),
    ball('Nose', 0.0115, 0xe58a9b, [0, 0.421, 0.166], [1.25, 0.8, 0.6]),
    mouth(m, 0.399, { w: 0.026, d: 0.01, t: 0.0023, cat: true, open: [0.016, 0.017] }),
    brick('Teeth', [0.015, 0.0145, 0.005], 0.002, 0xffffff, [0, 0.386, 0.17]),
    brows(s, 0.07, 0.545, 0.018, 0.0045, 'hair', -0.2, 0.009),
  ], NECK);
}

/** Waffle: a corgi who is mostly ears and chest fluff, in a bow tie */
function corgi() {
  const s = egg({ y: 0.45, h: 0.15, x: 0.185, z: 0.15, b: 0.145, v: 2.2, pear: 0.16 });
  const m = egg({ y: 0.4, h: 0.046, x: 0.064, z: 0.082, c: 0.11, v: 2.2 });
  const body = trunk([0.155, 0.158, 0.14, 0.105], 0.86);
  const ear = leafEar(0.064, 0.17, 0.026, 0.62);
  return character([
    // (a long white ruff on the chest)
    form('Body', loft(body, 32, 14), 'skin', coat('skin', 0.013, { marks: [mark(body, 0, 0.13, 0.72, 0.125, DOWNY, 2.3)], trims: [[0, 0.262, 0.1, 0.05, 0.3]] })),
    neck(0.085, 0.012),
    at('Bow tie', [0, 0.262, 0.118], [-0.2, 0, 0], [
      both((k) => form(L(k, 'Loop L', 'Loop R'), sided(k, sweep([[0.004, 0, 0], [0.03, 0, 0.004], [0.058, 0, -0.004]], [0.008, 0.019, 0.026], { flat: 0.45, up: [0, 0, 1] })), 'top')),
      brick('Knot', [0.018, 0.022, 0.018], 0.006, 'accent', [0, 0, 0.006]),
    ]),
    arms([[0.09, 0.225, 0.01], [0.135, 0.18, 0.03], [0.142, 0.115, 0.05], [0.13, 0.062, 0.062]], [0.022, 0.04, 0.038, 0.034], 'skin', { skin: DOWNY, hand: 0.037, thumb: false, fur: 0.012 }),
  ], [
    form('Head', loft(s, 34, 20), 'skin', coat('skin', 0.014, {
      flow: [0, 0.43, 0.18],
      marks: [mark(s, 0, 0.52, 0.2, 0.08, DOWNY), mark(s, 0, 0.43, 0.42, 0.055, DOWNY)],
      trims: clip(s, [[0.078, 0.483, 0.02, 0.26], [0.072, 0.532, 0.013, 0.45], [0, 0.42, 0.045, 0.4]]),
    })),
    both((k) => at(L(k, 'Ear L', 'Ear R'), [k * 0.112, 0.55, -0.01], [-0.05, -k * 0.15, -k * 0.34], [
      form('Ear', loft(ear, 24, 14), 'skin', coat('skin', 0.008, { marks: [{ at: [0, 0.065, 0.035], r: [0.046, 0.08, 0.036], color: 0xf7c9bd, len: 0.45 }] })),
    ])),
    both((k) => ball(L(k, 'Cheek L', 'Cheek R'), 0.068, WHITE, [k * 0.118, 0.378, 0.052], [1, 0.75, 1], { role: L(k, 'cheekL', 'cheekR'), ...coat(DOWNY, 0.018) })),
    beads(s, 0.078, 0.483, 0.022),
    form('Muzzle', loft(m, 26, 14), WHITE, coat(DOWNY, 0.0045)),
    ball('Nose', 0.02, 0x2b2226, [0, 0.432, 0.182], [1.2, 0.85, 0.75]),
    ball('Nose shine', 0.005, 0xffffff, [-0.005, 0.439, 0.1955], [1.5, 0.8, 0.4], GLINT),
    mouth(m, 0.4, { w: 0.038, d: 0.015, cat: true, open: [0.024, 0.021], mood: 0.9 }),
    both((k) => { const { p, r } = on(s, k * 0.072, 0.532, 0.009); return ball(L(k, 'Brow L', 'Brow R'), 0.0125, WHITE, p, [1.2, 0.8, 0.35], { r, role: L(k, 'browL', 'browR') }); }),
  ], NECK);
}

/** Sherbet: a little unicorn, sitting down, with a mane and tail like melted sorbet */
function unicorn() {
  const s = egg({ y: 0.458, h: 0.156, x: 0.172, z: 0.156, b: 0.15, v: 2.12, pear: 0.09 });
  const m = egg({ y: 0.392, h: 0.04, x: 0.058, z: 0.052, c: 0.128, v: 2.1 });
  const chest = egg({ y: 0.142, h: 0.092, x: 0.074, z: 0.07, c: 0.006, pear: 0.06 });
  const RAISE = 0.028; // the head is drawn at the other characters' height, then lifted onto the longer neck
  const ear = leafEar(0.042, 0.12, 0.024, 0.4);
  const LILAC = 0xb9a2f5;
  const PALE = 0xfff1e8;
  /** a silky lock of hair that ends in a curl: size of the curl, and which way it turns (+1 toward +x) */
  const lock = (name, color, path, r, size, way) => {
    const [x, y, z] = path[path.length - 1];
    const last = r[r.length - 1];
    const turns = [1, 2, 3, 4, 5, 6].map((i) => {
      const a = PI + (i * PI) / 3.4;
      const q = size * (1 - i * 0.115);
      return [x + way * (size + cos(a) * q), y + sin(a) * q, z + i * 0.0035];
    });
    return form(name, sweep([...path, ...turns], [...r, ...turns.map((_, i) => max(0.0015, last * (1 - (i + 1) / 6)))], { n: 40, per: 4, flat: 0.72, groove: [8, 0.13] }), color);
  };
  /** a five-pointed star, facing +z */
  const star = (name, r, color, p, extra = {}) => {
    const pts = Array.from({ length: 10 }, (_, i) => [sin((i * PI) / 5) * r * (i % 2 ? 0.5 : 1), cos((i * PI) / 5) * r * (i % 2 ? 0.5 : 1)]);
    return block('mesh', { bevel: r * 0.08, smooth: 0 }, color, p, { name, mesh: prism(pts, r * 0.5), ...extra });
  };
  const eye = (k) => {
    const { p, r } = on(s, k * 0.071, 0.466, 0.0005, 0.6);
    const R = 0.048;
    const rim = (deg, out, z) => [cos((deg * PI) / 180) * R * out, sin((deg * PI) / 180) * R * 1.26 * out, z];
    return at(L(k, 'Eye L', 'Eye R'), p, r, [
      ...looker(R, k, { tall: 1.26, iris: 0.8, pupil: 0.47 }).slice(0, 2),
      ball('Iris glow', R * 0.56, 0xc4a4ff, [-k * R * 0.14, -R * 0.4, R * 0.452], [1, 0.8, 0.2]),
      ball('Pupil', R * 0.45, INK, [-k * R * 0.14, R * 0.06, R * 0.465], [1, 1.2, 0.27]),
      ball('Shine', 0.0148, 0xffffff, [-k * 0.006 + 0.01, 0.0205, 0.0272], [1, 1.15, 0.25], GLINT),
      ball('Small shine', 0.0075, 0xffffff, [-k * 0.006 - 0.011, -0.0195, 0.0265], [1, 1, 0.25], GLINT),
      form('Lashes', sided(k, join(
        sweep([rim(132, 0.98, 0.006), rim(105, 1, 0.0085), rim(75, 1.01, 0.0085), rim(45, 1.02, 0.007), rim(18, 1.04, 0.003)], [0.0012, 0.0042, 0.0052, 0.005, 0.0012], { n: 10 }),
        spike(rim(52, 1.01, 0.006), rim(50, 1.3, 0.006), 0.0042, 0.0006), spike(rim(33, 1.02, 0.004), rim(33, 1.36, 0.002), 0.0042, 0.0006),
      )), 'ink'),
      // closed: a soft curve with lashes
      form('Closed eye', sided(k, join(
        sweep([[-0.04, 0.004, 0.004], [-0.022, -0.012, 0.009], [0, -0.0175, 0.0105], [0.022, -0.012, 0.009], [0.042, 0.005, 0.003]], [0.0014, 0.0038, 0.0044, 0.0042, 0.0014], { n: 10 }),
        spike([0.012, -0.0165, 0.01], [0.017, -0.031, 0.011], 0.0034, 0.0006), spike([0.026, -0.0105, 0.008], [0.036, -0.0225, 0.008], 0.0034, 0.0006), spike([0.038, 0, 0.005], [0.052, -0.0075, 0.003], 0.0032, 0.0006),
      )), 'ink', { shut: true }),
    ], { role: L(k, 'eyeL', 'eyeR') });
  };
  return character([
    // sitting: a small chest, the back sloping down to rounded haunches
    form('Chest', loft(chest, 28, 14), 'skin', coat('skin', 0.0045, { marks: [mark(chest, 0, 0.165, 0.75, 0.05, PALE, 3)] })),
    form('Back', sweep([[0, 0.185, -0.005], [0, 0.16, -0.06], [0, 0.118, -0.125], [0, 0.088, -0.18], [0, 0.075, -0.212]], [0.05, 0.073, 0.09, 0.076, 0.012], { n: 24, up: [1, 0, 0] }), 'skin', coat('skin', 0.0045)),
    // a slender neck, arching up and back into the head
    form('Neck', sweep([[0, 0.13, -0.022], [0, 0.2, -0.004], [0, 0.255, 0.004], [0, 0.31, -0.006], [0, 0.385, -0.026]], [0.077, 0.064, 0.05, 0.045, 0.054], { n: 24, up: [1, 0, 0] }), 'skin', coat('skin', 0.004)),
    both((k) => {
      const hoof = (name, path, r) => form(`${name} ${L(k, 'L', 'R')}`, sided(k, sweep(path, r, { n: 20, up: [1, 0, 0] })), 'accent');
      return [
        form(L(k, 'Foreleg L', 'Foreleg R'), sided(k, sweep([[0.036, 0.165, 0.022], [0.042, 0.115, 0.044], [0.044, 0.068, 0.05], [0.045, 0.026, 0.052]], [0.03, 0.0255, 0.0225, 0.0275], { up: [1, 0, 0] })), 'skin', coat('skin', 0.004)),
        hoof('Front hoof', [[0.045, 0.034, 0.052], [0.0452, 0.016, 0.0535], [0.0455, 0.001, 0.055]], [0.0275, 0.0315, 0.0345]),
        ball(L(k, 'Haunch L', 'Haunch R'), 0.08, 'skin', [k * 0.074, 0.078, -0.112], [0.68, 0.98, 1.08], { r: [0.25, 0, -k * 0.12], ...coat('skin', 0.0045) }),
        form(L(k, 'Hind leg L', 'Hind leg R'), sided(k, sweep([[0.09, 0.045, -0.135], [0.106, 0.033, -0.08], [0.118, 0.026, -0.024]], [0.034, 0.029, 0.0245], { up: [1, 0, 0] })), 'skin', coat('skin', 0.004)),
        hoof('Hind hoof', [[0.1165, 0.0262, -0.032], [0.1215, 0.0268, -0.012], [0.1255, 0.0285, 0.003]], [0.0245, 0.0268, 0.0265]),
      ];
    }),
    // a ribbon with a star on it
    form('Ribbon', loft(egg({ y: 0.262, h: 0.0115, x: 0.055, z: 0.054, c: 0.004, v: 3 }), 28, 8), 'top'),
    star('Star charm', 0.0215, 'accent', [0, 0.237, 0.067], { r: [-0.25, 0, 0], mat: { kind: 'phong', color: 'accent' } }),
    // the tail, swept round to one side
    lock('Tail 1', LILAC, [[0.01, 0.1, -0.2], [0.075, 0.135, -0.235], [0.155, 0.135, -0.205], [0.205, 0.095, -0.145], [0.208, 0.06, -0.1]], [0.02, 0.043, 0.052, 0.046, 0.032], 0.036, 1),
    lock('Tail 2', 'hair', [[0.0, 0.09, -0.2], [0.065, 0.105, -0.25], [0.15, 0.1, -0.23], [0.2, 0.066, -0.165], [0.178, 0.045, -0.09]], [0.02, 0.043, 0.05, 0.045, 0.033], 0.034, 1),
    lock('Tail 3', 'top', [[0.01, 0.11, -0.195], [0.06, 0.168, -0.225], [0.13, 0.178, -0.21], [0.186, 0.145, -0.17], [0.212, 0.11, -0.135]], [0.018, 0.036, 0.043, 0.037, 0.026], 0.032, 1),
  ], [
    form('Head', loft(s, 36, 20), 'skin', coat('skin', 0.0045, {
      flow: [0, 0.41, 0.17],
      trims: clip(s, [[0.071, 0.466, 0.049, 0.35], [0, 0.4, 0.05, 0.5]]),
    })),
    form('Muzzle', loft(m, 28, 14), PALE, coat(PALE, 0.0022, { flow: [0, 0.4, 0.18] })),
    both((k) => ball(L(k, 'Nostril L', 'Nostril R'), 0.0036, 0xd98a8e, m.front(k * 0.0125, 0.41, 0.0015), [0.8, 1.15, 0.5], { r: [0, k * 0.3, k * 0.35] })),
    mouth(m, 0.386, { w: 0.023, d: 0.012, t: 0.0023, color: 'ink', mood: 0.95, open: [0.018, 0.016] }),
    both(eye),
    brows(s, 0.072, 0.551, 0.012, 0.0036, 'ink', -0.3, 0.005),
    cheeks(s, 0.12, 0.4, 0.021, 0xffb0ba, 0.34),
    // starry freckles
    both((k) => [[0.118, 0.402, 0.0085], [0.137, 0.409, 0.0055]].map(([x, y, r], i) => { const q = on(s, k * x, y, i ? 0.0075 : 0.0095); return star(`Star freckle ${i + 1} ${L(k, 'L', 'R')}`, r, 'accent', q.p, { r: q.r }); })),
    both((k) => at(L(k, 'Ear L', 'Ear R'), [k * 0.1, 0.606, 0.022], [0.05, -k * 0.1, -k * 0.4], [
      form('Ear', loft(ear, 22, 14), 'skin', coat('skin', 0.004, { marks: [{ at: [0, 0.045, 0.031], r: [0.027, 0.055, 0.031], color: 0xffa3ae, len: 0.4 }] })),
    ])),
    // the horn: a cone with a cord wound round it
    at('Horn', [0, 0.59, 0.072], [0.36, 0, 0], [
      form('Horn', join(
        loft(surface([[-0.03, 0.026, 0.026], [0, 0.0245, 0.0245], [0.05, 0.0165, 0.0165], [0.095, 0.008, 0.008], [0.12, 0.001, 0.001]]), 22, 12),
        sweep(Array.from({ length: 41 }, (_, i) => { const k = i / 40; const a = k * PI * 9; const r = 0.0245 * (1 - k * 0.93); return [sin(a) * r, -0.005 + k * 0.118, cos(a) * r]; }), Array.from({ length: 41 }, (_, i) => 0.0058 * (1 - (i / 40) * 0.8) * Math.min(1, 0.1 + i / 6)), { n: 8, per: 3, up: [0, 1, 0] }),
      ), 'accent', { mat: { kind: 'phong', color: 'accent' } }),
    ]),
    // the mane: silky ribbons of three colours, swept over the brow and down one side
    lock('Mane back 1', LILAC, [[0.03, 0.6, -0.05], [0.07, 0.56, -0.125], [0.105, 0.45, -0.15], [0.115, 0.33, -0.145], [0.1, 0.235, -0.14]], [0.03, 0.07, 0.078, 0.066, 0.044], 0.05, 1),
    lock('Mane back 2', 'top', [[-0.04, 0.595, -0.045], [-0.085, 0.55, -0.11], [-0.11, 0.44, -0.135], [-0.115, 0.33, -0.135], [-0.1, 0.245, -0.13]], [0.028, 0.064, 0.072, 0.062, 0.042], 0.045, -1),
    lock('Mane back 3', 'hair', [[-0.005, 0.61, -0.05], [-0.008, 0.565, -0.135], [-0.006, 0.44, -0.172], [0, 0.31, -0.168], [0.012, 0.2, -0.158]], [0.032, 0.074, 0.082, 0.07, 0.046], 0.05, 1),
    lock('Mane 3', 'top', [[0.0, 0.628, -0.03], [0.09, 0.628, -0.04], [0.178, 0.565, -0.035], [0.226, 0.46, -0.022], [0.226, 0.35, 0.004], [0.205, 0.265, 0.03]], [0.022, 0.048, 0.056, 0.053, 0.044, 0.033], 0.042, 1),
    lock('Mane 2', LILAC, [[-0.01, 0.632, -0.01], [0.075, 0.64, -0.01], [0.16, 0.585, -0.006], [0.207, 0.49, 0.006], [0.21, 0.39, 0.032], [0.192, 0.32, 0.056]], [0.02, 0.043, 0.05, 0.047, 0.039, 0.029], 0.036, 1),
    lock('Mane 1', 'hair', [[-0.02, 0.63, 0.018], [0.055, 0.638, 0.03], [0.132, 0.598, 0.038], [0.177, 0.52, 0.044], [0.183, 0.44, 0.058], [0.17, 0.385, 0.076]], [0.02, 0.038, 0.044, 0.04, 0.032, 0.023], 0.03, 1),
    lock('Forelock 2', 'top', [[0.04, 0.622, -0.005], [-0.03, 0.645, 0.012], [-0.115, 0.612, 0.03], [-0.178, 0.53, 0.032], [-0.196, 0.435, 0.04], [-0.184, 0.365, 0.056]], [0.02, 0.043, 0.048, 0.043, 0.034, 0.024], 0.032, -1),
    lock('Forelock 1', 'hair', [[0.045, 0.612, 0.028], [-0.012, 0.64, 0.05], [-0.082, 0.62, 0.076], [-0.142, 0.555, 0.084], [-0.166, 0.48, 0.078], [-0.163, 0.425, 0.078]], [0.02, 0.041, 0.045, 0.038, 0.029, 0.02], 0.026, -1),
  ].flat(9).filter(Boolean).map((b) => ({ ...b, p: [b.p[0], b.p[1] + RAISE, b.p[2]] })), 0.345);
}

// ---------- people ----------
/** a person's head: skull, ears, nose */
const face = (s, { nose = 0.016, ears = true, earY = 0.445 } = {}) => [
  form('Head', loft(s, 34, 20), 'skin'),
  ears && both((k) => ball(L(k, 'Ear L', 'Ear R'), 0.03, 'skin', [k * (s.front(0, earY)[2] * 0 + s.at(PI / 2, s.tAt(earY))[0] + 0.004), earY, 0], [0.6, 1.05, 0.8])),
  nose && ball('Nose', nose, 'skin', [0, 0.432, s.front(0, 0.432)[2] + nose * 0.35], [1.05, 0.85, 0.9]),
];

/** Zest: a citrus-powered hero, fists on hips */
function hero() {
  const s = egg({ y: 0.455, h: 0.16, x: 0.158, z: 0.148, b: 0.145, v: 2.3, pear: 0.03 });
  const body = trunk([0.092, 0.092, 0.115, 0.1], 0.74);
  const mask = (u) => 0.03 * cos(u * 1.3);
  const slice = (r, n) => sheet((a, b) => {
    const t = (n + 0.12 + a * 0.76) * (PI / 3);
    return [sin(t) * r * (0.2 + b * 0.8), 0.19 + cos(t) * r * (0.2 + b * 0.8), 0.0965 - 0.0006 * n * 0];
  }, 5, 3);
  return character([
    form('Cape', sheet((a, b) => {
      const u = a * 2 - 1;
      const w = 0.205 - 0.105 * b ** 0.8;
      return [-u * w, 0.268 * b + 0.004, -0.094 - 0.04 * (1 - b) - 0.014 * cos(u * PI * 3) * (1 - b) + 0.045 * u * u];
    }, 28, 10, 0.006, { back: true }), 'accent'),
    form('Suit', loft(body, 30, 14), 'top'),
    form('Belt', shell(body, 0, PI * 2, 0.03, 0.056, { off: 0.004, nu: 34, nv: 3 }), 'accent'),
    brick('Buckle', [0.036, 0.032, 0.012], 0.006, WHITE, [0, 0.043, 0.073]),
    form('Cape collar', loft(egg({ y: 0.272, h: 0.02, x: 0.088, z: 0.074, v: 2.5 }), 28, 8), 'accent'),
    // an orange slice for an emblem
    at('Emblem', [0, 0, 0], [0, 0, 0], [
      ball('Rind', 0.04, 'accent', [0, 0.19, 0.083], [1, 1, 0.24]),
      ball('Pith', 0.0345, WHITE, [0, 0.19, 0.0865], [1, 1, 0.24]),
      form('Segments', join(...[0, 1, 2, 3, 4, 5].map((n) => slice(0.03, n))), 0xff9a2e),
    ]),
    arms([[0.07, 0.238, 0], [0.13, 0.215, -0.006], [0.186, 0.148, -0.004], [0.15, 0.088, 0.026], [0.118, 0.066, 0.042]], [0.018, 0.031, 0.029, 0.026, 0.026], 'top', { skin: 'accent', hand: 0.033, thumb: false, end: [-0.012, -0.004, 0.008] }),
    neck(),
  ], [
    face(s),
    form('Mask', shell(s, -1.35, 1.35, (u) => 0.44 - mask(u) * 0.3 + 0.022 * max(0, cos(u * 4.6)) * (abs(u) < 0.34 ? 1 : 0), (u) => 0.488 + mask(u) + 0.02 * max(0, abs(u) - 0.8), { off: 0.004, nu: 44, nv: 6 }), 'top'),
    lookers(s, 0.061, 0.47, 0.031, { iris: 0.62, pupil: 0.34, off: 0.0035 }),
    // a swept bob: long on one side, a flick on the other
    form('Hair', join(
      shell(s, 1.15, PI * 2 - 1.15, (u) => 0.382 + 0.022 * sin(u), 0.6145, { off: 0.014, nu: 40, nv: 12 }),
      shell(s, -1.4, 1.4, (u) => 0.545 + 0.028 * sin(u * 1.5 + 0.6), 0.6145, { off: 0.0142, nu: 30, nv: 8 }),
    ), 'hair'),
    form('Fringe', join(
      sweep([[0.07, 0.606, 0.09], [0.0, 0.6, 0.14], [-0.085, 0.555, 0.135], [-0.15, 0.475, 0.085], [-0.165, 0.4, 0.05]], [0.018, 0.036, 0.04, 0.032, 0.004], { flat: 0.55 }),
      sweep([[0.05, 0.606, 0.09], [0.105, 0.57, 0.115], [0.155, 0.5, 0.075], [0.192, 0.462, 0.05]], [0.018, 0.034, 0.028, 0.003], { flat: 0.55 }),
      spike([0.02, 0.605, 0.04], [0.075, 0.69, 0.02], 0.026), spike([-0.015, 0.61, 0.03], [0.02, 0.705, 0.0], 0.026),
    ), 'hair'),
    brows(s, 0.062, 0.529, 0.03, 0.0052, 'ink', 0.18, 0.008),
    mouth(s, 0.385, { w: 0.034, d: 0.016, mood: 0.85 }),
    cheeks(s, 0.1, 0.402, 0.017, 0xef8f7e),
  ], NECK);
}

/** Orbit: an astronaut in a glass bubble, hair puffs and all */
function astronaut() {
  const s = egg({ y: 0.45, h: 0.142, x: 0.143, z: 0.134, b: 0.13, v: 2.3 });
  const body = trunk([0.13, 0.138, 0.132, 0.108], 0.84);
  return character([
    brick('Life pack', [0.2, 0.2, 0.09], 0.028, 'accent', [0, 0.155, -0.125]),
    both((k) => pill(L(k, 'Tank L', 'Tank R'), 0.028, 0.1, WHITE, [k * 0.06, 0.16, -0.175])),
    form('Suit', loft(body, 32, 14), 'top'),
    form('Waist ring', shell(body, 0, PI * 2, 0.02, 0.042, { off: 0.005, nu: 34, nv: 3 }), 'accent'),
    form('Neck ring', loft(egg({ y: 0.277, h: 0.024, x: 0.128, z: 0.114, v: 3.4 }), 34, 10), 'accent'),
    brick('Chest panel', [0.105, 0.066, 0.02], 0.009, 0x39415a, [0, 0.155, 0.113]),
    [[-0.032, 0.17, 0xff6b5e], [-0.008, 0.17, 0xffd166], [0.016, 0.17, 0x5fd3a8]].map(([x, y, c], i) => ball(`Light ${i + 1}`, 0.0072, c, [x, y, 0.123], [1, 1, 0.5], { mat: { kind: 'phong', color: c } })),
    brick('Gauge', [0.066, 0.016, 0.006], 0.003, 0x9fe8ff, [-0.006, 0.145, 0.1225]),
    form('Hose', sweep([[0.045, 0.14, 0.12], [0.085, 0.11, 0.135], [0.13, 0.13, 0.09], [0.128, 0.17, 0.0], [0.09, 0.19, -0.09]], [0.008, 0.008, 0.008, 0.008, 0.008], { n: 10 }), 0x39415a),
    arms(DOWN, [0.026, 0.044, 0.042, 0.038], 'top', { skin: 'accent', cuff: 'accent', hand: 0.038 }),
  ], [
    face(s, { nose: 0.015 }),
    form('Hair', shell(s, 0, PI * 2, (u) => (cos(u) > 0.35 ? 0.548 + 0.02 * abs(sin(u * 5)) : 0.36 + 0.16 * max(0, cos(u) + 0.4)), 0.5915, { off: 0.011, nu: 60, nv: 12 }), 'hair'),
    both((k) => [
      ball(L(k, 'Puff L', 'Puff R'), 0.056, 'hair', [k * 0.108, 0.603, -0.02], [1, 0.95, 0.95]),
      form(L(k, 'Hair tie L', 'Hair tie R'), sided(k, sweep([[0.07, 0.571, -0.012], [0.08, 0.58, -0.014]], [0.026, 0.026])), 'accent'),
    ]),
    lookers(s, 0.056, 0.462, 0.0285, { iris: 0.7, pupil: 0.4 }),
    brows(s, 0.057, 0.512, 0.022, 0.0048, 'ink', -0.15),
    mouth(s, 0.388, { w: 0.03, d: 0.015, mood: 0.8 }),
    cheeks(s, 0.092, 0.41, 0.016, 0xd9705c),
    ball('Bubble', 0.212, 0xcfeeff, [0, 0.468, 0], [1, 0.99, 0.98], { mat: { kind: 'phong', color: 0xcfeeff, opacity: 0.14 } }),
    form('Bubble shine', sheet((a, b) => {
      const u = -0.95 + 0.42 * a;
      const t = 0.35 + 0.55 * b;
      const w = 0.2145;
      return [w * sin(u) * cos(t), 0.468 + w * sin(t), w * cos(u) * cos(t)];
    }, 8, 8), 0xffffff, { mat: { kind: 'basic', opacity: 0.55 } }),
  ], NECK);
}

/** Captain Brine: a pirate whose beard curls like surf, with a fishbone on the hat */
function pirate() {
  const s = egg({ y: 0.45, h: 0.15, x: 0.158, z: 0.146, b: 0.14, v: 2.4 });
  const body = trunk([0.125, 0.135, 0.138, 0.112], 0.76);
  const hat = egg({ y: 0.585, h: 0.085, x: 0.15, z: 0.14, v: 2.6 });
  // the brim folds up at the front and sweeps out to points at the sides
  const fold = (z) => sheet((a, b) => {
    const u = a * 2 - 1;
    const x = u * (0.255 + 0.02 * b);
    return [z * x, 0.548 + 0.02 * u * u + b * (0.128 * (1 - abs(u) ** 2.2) + 0.012), z * (0.168 - 0.15 * abs(u) ** 2.1 + 0.03 * b)];
  }, 28, 8, 0.012, { back: true });
  const curl = (x, y, z, k, r = 0.03) => sweep([[x - k * r * 1.2, y + r * 1.7, z - 0.018], [x - k * r * 0.4, y + r * 0.3, z + 0.004], [x + k * r * 0.5, y - r * 0.35, z + 0.01], [x + k * r * 1.15, y + r * 0.25, z + 0.012], [x + k * r * 0.85, y + r * 0.85, z + 0.014]], [r * 0.55, r * 0.8, r * 0.62, r * 0.42, r * 0.1], { n: 12 });
  return character([
    form('Shirt', loft(trunk([0.112, 0.12, 0.122, 0.1], 0.74), 28, 12), WHITE),
    form('Coat', shell(body, 0.42, PI * 2 - 0.42, 0.001, 0.284, { off: 0.003, th: 0.012, nu: 44, nv: 14, back: true }), 'top'),
    both((k) => form(L(k, 'Coat trim L', 'Coat trim R'), sided(k, shell(body, 0.4, 0.54, 0.001, 0.262, { off: 0.0065, th: 0.008, nu: 4, nv: 14 })), 'accent')),
    [0.07, 0.125, 0.18].map((y, i) => both((k) => { const p = body.at(k * 0.72, body.tAt(y), 0.005); return ball(`Button ${i + 1} ${L(k, 'L', 'R')}`, 0.0095, 'accent', p, [1, 1, 0.6], { r: [0, k * 0.72, 0] }); })),
    form('Sash', shell(body, 0, PI * 2, 0.012, 0.048, { off: 0.007, th: 0.009, nu: 36, nv: 3 }), 0xb63a3a),
    arms(DOWN, [0.022, 0.04, 0.038, 0.036], 'top', { cuff: 'accent', hand: 0 , thumb: false }),
    ball('Hand L', 0.034, 'skin', [-0.153, 0.036, 0.03], [0.92, 1, 0.95]),
    pill('Thumb L', 0.011, 0.017, 'skin', [-0.129, 0.041, 0.051], { r: [0.3, 0, -0.5] }),
    ball('Hook cup', 0.03, 0x6a4a35, [0.153, 0.05, 0.027], [1, 0.8, 1]),
    form('Hook', sweep([[0.154, 0.035, 0.028], [0.155, 0.012, 0.03], [0.146, -0.016, 0.034], [0.122, -0.018, 0.038], [0.112, 0.004, 0.04]], [0.008, 0.0078, 0.0074, 0.006, 0.0015], { n: 10 }), 0xc9d0d8, { mat: { kind: 'phong' } }),
  ], [
    face(s, { nose: 0.024 }),
    form('Hat', loft(hat, 32, 14), 'hair'),
    form('Hat brim', join(fold(1), fold(-1)), 'hair'),
    form('Hat trim', sweep(Array.from({ length: 11 }, (_, i) => {
      const u = (i / 5 - 1) * 0.97;
      return [u * 0.275, 0.561 + 0.02 * u * u + 0.128 * (1 - abs(u) ** 2.2), 0.2 - 0.15 * abs(u) ** 2.1];
    }), Array(11).fill(0.006), { n: 8, per: 3, up: [0, 1, 0] }), 'accent'),
    // fishbone badge
    form('Fishbone', join(
      sweep([[-0.038, 0.617, 0.2], [0, 0.617, 0.2045], [0.034, 0.617, 0.2]], [0.0035, 0.004, 0.0035], { n: 8, up: [0, 1, 0] }),
      ...[-0.02, -0.004, 0.012].map((x, i) => sweep([[x - 0.006, 0.617 + 0.019 - i * 0.003, 0.203], [x, 0.617, 0.205], [x - 0.006, 0.617 - 0.019 + i * 0.003, 0.203]], [0.0025, 0.0034, 0.0025], { n: 8 })),
      sweep([[0.028, 0.617, 0.2], [0.043, 0.633, 0.199]], [0.004, 0.0035], { n: 8 }), sweep([[0.028, 0.617, 0.2], [0.043, 0.601, 0.199]], [0.004, 0.0035], { n: 8 }),
    ), WHITE),
    ball('Fish skull', 0.0165, WHITE, [-0.047, 0.617, 0.199], [1.1, 1, 0.55]),
    ball('Fish eye', 0.0045, INK, [-0.05, 0.62, 0.208], [1, 1, 0.5]),
    lookers(s, 0.06, 0.474, 0.029, { lid: 0.24, tilt: -0.1 }),
    brows(s, 0.062, 0.525, 0.03, 0.0095, 'ink', 0.22, 0.004),
    form('Back hair', shell(s, 1.6, PI * 2 - 1.6, (u) => 0.345 + 0.012 * cos(u * 9), 0.56, { off: 0.0145, nu: 48, nv: 10 }), 0x8fc4d6),
    // surf beard: rows of curls
    form('Beard', join(
      shell(s, -1.75, 1.75, 0.3035, (u) => 0.362 + 0.065 * Math.min(1, abs(u) / 1.2) ** 1.6, { off: 0.014, nu: 32, nv: 6 }),
      ...[[-0.108, 0.345, 0.095], [-0.066, 0.318, 0.128], [-0.022, 0.302, 0.142]].flatMap(([x, y, z]) => [curl(x, y, z, -1), mirror(curl(x, y, z, -1))]),
      ...[[-0.13, 0.39, 0.075], [-0.044, 0.342, 0.142]].flatMap(([x, y, z]) => [curl(x, y, z, -1, 0.025), mirror(curl(x, y, z, -1, 0.025))]),
    ), 0x8fc4d6),
    both((k) => form(L(k, 'Moustache L', 'Moustache R'), sided(k, sweep([[0.002, 0.411, 0.156], [0.035, 0.404, 0.158], [0.075, 0.402, 0.142], [0.1, 0.424, 0.125], [0.092, 0.436, 0.13]], [0.012, 0.016, 0.0125, 0.008, 0.002], { n: 12 })), 0xa9d6e4)),
    mouth(s, 0.38, { w: 0.022, d: 0.01, open: [0.022, 0.016] }),
    block('torus', { radius: 0.014, tube: 0.0032, radialSegments: 8, tubularSegments: 24 }, 'accent', [0.166, 0.405, 0.01], { name: 'Earring', r: [0, 0.5, 0], mat: { kind: 'phong' } }),
  ], NECK);
}

/** Count Plum: a dapper vampire with a widow's peak and bat-wing hair */
function vampire() {
  const s = egg({ y: 0.46, h: 0.168, x: 0.145, z: 0.138, b: 0.135, v: 2.3, pear: -0.07 });
  const body = trunk([0.108, 0.108, 0.115, 0.095], 0.74);
  return character([
    form('Cape', sheet((a, b) => {
      const u = a * 2 - 1;
      const w = 0.2 - 0.08 * b;
      return [-u * w, 0.27 * b + 0.002, -0.108 + 0.1 * u * u + 0.01 * cos(u * PI * 3) * (1 - b)];
    }, 28, 10, 0.007, { back: true }), 'hair'),
    form('Waistcoat', loft(body, 30, 14), 'top'),
    form('Shirt front', shell(body, -0.36, 0.36, 0.13, 0.27, { off: 0.0025, nu: 10, nv: 8 }), WHITE),
    [0.05, 0.09].map((y, i) => ball(`Button ${i + 1}`, 0.0085, 'accent', body.front(0, y, 0.001), [1, 1, 0.5])),
    form('Cravat', join(...[[-0.021, 0.225, 0.02], [0.021, 0.225, 0.02], [-0.013, 0.198, 0.019], [0.014, 0.198, 0.019], [0, 0.172, 0.016]].map(([x, y, r]) => sweep([[x * 0.3, y + 0.03, 0.082], [x, y, 0.094], [x * 1.4, y - 0.016, 0.092]], [r * 0.45, r, r * 0.3], { n: 12, flat: 0.55 }))), WHITE),
    ball('Ruby', 0.0135, 'accent', [0, 0.247, 0.099], [1, 1.15, 0.6], { mat: { kind: 'phong' } }),
    // the tall collar
    both((k) => form(L(k, 'Collar L', 'Collar R'), sided(k, sheet((a, b) => {
      const t = 0.62 + a * 2.545;
      const r = 0.098 + 0.095 * b;
      return [sin(t) * r * (1 + 0.04 * b), 0.245 + b * (0.105 + 0.075 * sin(a * PI) * (1 - a * 0.4) + 0.03 * a), cos(t) * r * 0.82 - 0.018];
    }, 18, 8, 0.007, { back: true })), 'hair')),
    both((k) => form(L(k, 'Collar lining L', 'Collar lining R'), sided(k, sheet((a, b) => {
      const t = 0.66 + a * 2.49;
      const r = 0.092 + 0.09 * b;
      return [sin(t) * r, 0.248 + b * (0.1 + 0.07 * sin(a * PI) * (1 - a * 0.4) + 0.03 * a), cos(t) * r * 0.82 - 0.0165];
    }, 18, 8, 0, { flip: true })), 'accent')),
    arms(DOWN, [0.018, 0.031, 0.029, 0.026], 'hair', { cuff: WHITE, hand: 0.031 }),
    neck(),
  ], [
    face(s, { nose: 0.014, ears: false }),
    both((k) => form(L(k, 'Ear L', 'Ear R'), sided(k, sweep([[0.13, 0.445, 0.005], [0.162, 0.462, -0.002], [0.198, 0.505, -0.014]], [0.022, 0.024, 0.002], { flat: 0.5 })), 'skin')),
    form('Hair', shell(s, 0, PI * 2, (u) => {
      const a = abs(atan2(sin(u), cos(u)));
      return a < 0.95 ? 0.548 + 0.04 * sin((a / 0.95) * PI) ** 1.1 - 0.02 * (1 - a / 0.95) : a < 1.35 ? 0.548 - 0.1 * ((a - 0.95) / 0.4) : 0.448 - 0.05 * Math.min(1, (a - 1.35) / 0.8);
    }, 0.6275, { off: 0.009, nu: 72, nv: 12 }), 'hair'),
    // two swept wings of hair
    both((k) => form(L(k, 'Hair wing L', 'Hair wing R'), sided(k, join(
      sweep([[0.03, 0.6, 0.05], [0.09, 0.625, 0.03], [0.15, 0.62, -0.01], [0.205, 0.655, -0.03]], [0.026, 0.036, 0.026, 0.002], { flat: 0.6 }),
      sweep([[0.09, 0.59, 0.02], [0.145, 0.58, 0.0], [0.19, 0.592, -0.025]], [0.03, 0.026, 0.002], { flat: 0.6 }),
    )), 'hair')),
    lookers(s, 0.056, 0.468, 0.0285, { iris: 0.58, pupil: 0.3, lid: 0.32, tilt: -0.14 }),
    both((k) => { const { p, r } = on(s, k * 0.057, 0.4405, -0.0045); return ball(L(k, 'Eye shadow L', 'Eye shadow R'), 0.021, 0xb39ac6, p, [1.1, 0.4, 0.3], { r }); }),
    brows(s, 0.06, 0.52, 0.03, 0.005, 'ink', 0.32),
    mouth(s, 0.389, { w: 0.033, d: 0.013, mood: 0.75, open: [0.026, 0.018] }),
    both((k) => form(L(k, 'Fang L', 'Fang R'), sided(k, spike([0.0185, 0.391, s.front(0.0185, 0.39)[2] + 0.004], [0.0175, 0.371, s.front(0.0175, 0.372)[2] + 0.007], 0.0048, 0.0006)), 0xffffff)),
  ], NECK);
}

/** Wick: an old wizard with a candle for a hat tip */
function wizard() {
  const s = egg({ y: 0.445, h: 0.148, x: 0.152, z: 0.142, b: 0.14, v: 2.3 });
  const body = trunk([0.155, 0.145, 0.128, 0.098], 0.8);
  const hatPath = [[0, 0.535, -0.01], [0, 0.6, -0.012], [0.012, 0.68, -0.018], [0.05, 0.755, -0.02], [0.104, 0.785, -0.012]];
  const hatR = [0.168, 0.128, 0.082, 0.048, 0.027];
  const lock = (x, y0, len, r, w = 0) => sweep([[x * 0.75, y0, 0.108], [x, y0 - len * 0.35, 0.15 - abs(x) * 0.35], [x * 0.9 + w, y0 - len * 0.75, 0.152 - abs(x) * 0.3], [x * 0.55 - w, y0 - len, 0.15]], [r * 0.7, r, r * 0.72, r * 0.05], { n: 12 });
  const star = (x, y, z, r) => ball('Star', r, 'accent', [x, y, z], [1, 1, 0.4]);
  return character([
    form('Robe', loft(body, 32, 14), 'top'),
    form('Robe hem', loft(surface([[0, 0.158, 0.127, 0, 2.3], [0.012, 0.16, 0.129, 0, 2.3], [0.026, 0.157, 0.127, 0, 2.3], [0.03, 0.148, 0.119, 0, 2.3]]), 32, 6), 'accent'),
    form('Mantle', shell(body, 0, PI * 2, (u) => 0.19 + 0.012 * cos(u * 8), 0.287, { off: 0.012, nu: 64, nv: 6 }), 'hair'),
    // wide sleeves
    arms([[0.075, 0.232, 0], [0.122, 0.19, 0.012], [0.146, 0.12, 0.035], [0.147, 0.062, 0.056]], [0.02, 0.04, 0.05, 0.06], 'top', { hand: 0 , thumb: false }),
    both((k) => [
      form(L(k, 'Sleeve trim L', 'Sleeve trim R'), sided(k, sweep([[0.147, 0.07, 0.0535], [0.147, 0.056, 0.058]], [0.0605, 0.0625])), 'accent'),
      ball(L(k, 'Hand L', 'Hand R'), 0.032, 'skin', [k * 0.146, 0.034, 0.066], [0.92, 1, 0.95]),
    ]),
  ], [
    face(s, { nose: 0.027 }),
    form('Hat', sweep(hatPath, hatR, { n: 30, per: 6 }), 'top'),
    form('Hat brim', loft(disc(0.522, 0.255, 0.225, 0.02, { c: 0.0 }), 40, 8), 'top'),
    form('Hat band', sweep([[0, 0.543, -0.01], [0, 0.572, -0.011]], [0.166, 0.151], { n: 30 }), 'accent'),
    // a candle on the bent tip
    pill('Candle', 0.0155, 0.032, WHITE, [0.116, 0.805, -0.01], { r: [0, 0, -0.12] }),
    form('Flame', loft(surface([[0.836, 0.002, 0.002, -0.01], [0.844, 0.0115, 0.0115, -0.01], [0.855, 0.011, 0.011, -0.01], [0.878, 0.001, 0.001, -0.01]]), 16, 10), 0xffa733, { mat: { kind: 'basic' }, p: [0.119, 0.857, -0.01] }),
    [[-0.062, 0.622, 0.099, 0.011], [0.052, 0.606, 0.104, 0.008], [0.012, 0.668, 0.066, 0.009], [-0.02, 0.61, 0.118, 0.006]].map((a) => star(...a)),
    lookers(s, 0.057, 0.465, 0.026, { iris: 0.66, pupil: 0.38, lid: 0.2 }),
    both((k) => form(L(k, 'Brow L', 'Brow R'), sided(k, sweep([[0.022, 0.501, 0.146], [0.055, 0.514, 0.146], [0.1, 0.506, 0.13], [0.142, 0.482, 0.108]], [0.008, 0.0145, 0.012, 0.002], { n: 12 })), WHITE, { role: L(k, 'browL', 'browR') })),
    form('Back hair', shell(s, 1.6, PI * 2 - 1.6, (u) => 0.315 + 0.014 * cos(u * 11), 0.55, { off: 0.0125, nu: 60, nv: 10 }), WHITE),
    form('Beard', join(
      shell(s, -1.7, 1.7, 0.302, (u) => 0.36 + 0.075 * Math.min(1, abs(u) / 1.2) ** 1.5, { off: 0.012, nu: 30, nv: 6 }),
      lock(0, 0.35, 0.25, 0.046, 0.01), ...[1, -1].flatMap((k) => [lock(k * 0.05, 0.355, 0.2, 0.038, k * 0.008), lock(k * 0.095, 0.365, 0.14, 0.032, 0)]),
    ), WHITE),
    both((k) => form(L(k, 'Moustache L', 'Moustache R'), sided(k, sweep([[0.002, 0.407, 0.155], [0.04, 0.4, 0.16], [0.085, 0.375, 0.147], [0.118, 0.332, 0.125]], [0.013, 0.02, 0.016, 0.002], { n: 12 })), WHITE)),
    mouth(s, 0.376, { w: 0.02, d: 0.009, open: [0.022, 0.016] }),
    cheeks(s, 0.1, 0.425, 0.017, 0xec9a86),
  ], NECK);
}

// ---------- mascots ----------
/** Tock: a wind-up alarm clock robot */
function robot() {
  const s = surface([[0.3, 0.09, 0.07, 0, 3], [0.315, 0.14, 0.1, 0, 3], [0.37, 0.178, 0.118, 0, 2.8], [0.46, 0.192, 0.122, 0, 2.7], [0.55, 0.178, 0.118, 0, 2.8], [0.605, 0.14, 0.1, 0, 3], [0.62, 0.09, 0.07, 0, 3]]);
  const metal = { mat: { kind: 'phong' } };
  const F = 0.131;
  return character([
    form('Body', loft(surface([[0, 0.112, 0.09, 0, 3.4], [0.02, 0.122, 0.1, 0, 3.4], [0.12, 0.128, 0.104, 0, 3.4], [0.21, 0.122, 0.1, 0, 3.4], [0.236, 0.09, 0.075, 0, 3.2]]), 36, 14), 'top'),
    form('Neck', loft(surface([[0.225, 0.042, 0.042], [0.32, 0.042, 0.042]]), 20, 2), 0x8d97a5, metal),
    [0.248, 0.268, 0.288].map((y, i) => block('torus', { radius: 0.045, tube: 0.007, radialSegments: 8, tubularSegments: 28 }, 0x6d7685, [0, y, 0], { name: `Neck ring ${i + 1}`, r: [PI / 2, 0, 0] })),
    // a window onto the gears
    ball('Window', 0.056, 0x2c3346, [0, 0.125, 0.09], [1, 1, 0.3]),
    block('torus', { radius: 0.055, tube: 0.007, radialSegments: 10, tubularSegments: 40 }, 'accent', [0, 0.125, 0.1035], { name: 'Window ring', ...metal }),
    [[-0.016, 0.137, 0.022, 9, 'accent'], [0.02, 0.108, 0.0165, 7, 0xc9d0d8]].map(([x, y, r, n, c], i) => at(`Gear ${i + 1}`, [x, y, 0.1065], [0, 0, i * 0.2], [
      block('cylinder', { radiusTop: r * 0.82, radiusBottom: r * 0.82, height: 0.006, radialSegments: 24 }, c, [0, 0, 0], { name: 'Wheel', r: [PI / 2, 0, 0] }),
      Array.from({ length: n }, (_, j) => brick(`Tooth ${j + 1}`, [r * 0.3, r * 0.34, 0.006], 0.001, c, [sin((j / n) * PI * 2) * r * 0.92, cos((j / n) * PI * 2) * r * 0.92, 0], { r: [0, 0, -(j / n) * PI * 2] })),
      ball('Hub', r * 0.25, 0x2c3346, [0, 0, 0.002], [1, 1, 0.5]),
    ])),
    // the winding key on the back
    at('Key', [0, 0.14, -0.1], [0, 0, 0.35], [
      block('cylinder', { radiusTop: 0.009, radiusBottom: 0.009, height: 0.06, radialSegments: 14 }, 'accent', [0, 0, -0.02], { name: 'Shaft', r: [PI / 2, 0, 0] }),
      both((k) => block('torus', { radius: 0.03, tube: 0.01, radialSegments: 10, tubularSegments: 28 }, 'accent', [k * 0.037, 0, -0.055], { name: L(k, 'Wing L', 'Wing R'), ...metal })),
    ]),
    both((k) => [
      ball(L(k, 'Shoulder L', 'Shoulder R'), 0.031, 'accent', [k * 0.137, 0.198, 0], [1, 1, 1], metal),
      [0, 1, 2, 3].map((i) => { const a = i / 3; return block('torus', { radius: 0.019, tube: 0.0085, radialSegments: 8, tubularSegments: 22 }, 0x8d97a5, [k * (0.152 + 0.016 * sin(a * PI * 0.6)), 0.168 - a * 0.066, 0.006 + a * 0.02], { name: `Arm coil ${i + 1} ${L(k, 'L', 'R')}`, r: [PI / 2 - 0.25, 0, 0] }); }),
      ball(L(k, 'Hand L', 'Hand R'), 0.033, 'top', [k * 0.167, 0.063, 0.034], [1, 1, 1]),
      form(L(k, 'Claw L', 'Claw R'), sided(k, join(...[-1, 1].map((q) => sweep([[0.167 + q * 0.018, 0.05, 0.038], [0.167 + q * 0.03, 0.022, 0.044], [0.167 + q * 0.01, -0.002, 0.048]], [0.0105, 0.011, 0.006], { n: 10 })))), 'accent'),
    ]),
  ], [
    form('Case', loft(s, 40, 18), 'skin'),
    block('cylinder', { radiusTop: 0.153, radiusBottom: 0.156, height: 0.04, radialSegments: 56 }, 'accent', [0, 0.46, F - 0.025], { name: 'Bezel back', r: [PI / 2, 0, 0], s: [1.03, 1, 0.92], ...metal }),
    block('cylinder', { radiusTop: 0.148, radiusBottom: 0.148, height: 0.04, radialSegments: 56 }, WHITE, [0, 0.46, F - 0.02], { name: 'Dial', r: [PI / 2, 0, 0], s: [1.03, 1, 0.92] }),
    block('torus', { radius: 0.148, tube: 0.011, radialSegments: 12, tubularSegments: 56 }, 'accent', [0, 0.46, F - 0.003], { name: 'Bezel', s: [1.03, 0.92, 1], ...metal }),
    // hour marks round the face
    Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2; return pill(`Hour ${i || 12}`, i % 3 ? 0.0026 : 0.0042, i % 3 ? 0.006 : 0.011, 'ink', [sin(a) * 0.129 * 1.03, 0.46 + cos(a) * 0.129 * 0.92, F + 0.0008], { r: [0, 0, -a] }); }),
    both((k) => at(L(k, 'Eye L', 'Eye R'), [k * 0.056, 0.487, F + 0.006], [0, 0, 0], [
      ball('Lamp', 0.0275, 0x2c3346, [0, 0, 0], [1, 1.1, 0.4]),
      ball('Glow', 0.0205, 'eye', [0, 0, 0.0055], [1, 1.12, 0.36], { mat: { kind: 'basic' } }),
      ball('Glint', 0.0055, 0xffffff, [0.006, 0.009, 0.0125], [1, 1, 0.4], GLINT),
    ], { role: L(k, 'eyeL', 'eyeR') })),
    // the clock's hands are its moustache
    both((k) => form(L(k, 'Clock hand L', 'Clock hand R'), sided(k, sweep([[0.004, 0.44, F + 0.012], [0.05, L(k, 0.436, 0.443), F + 0.011], [L(k, 0.082, 0.066), L(k, 0.449, 0.462), F + 0.008]], [0.006, 0.0085, 0.001], { n: 10, flat: 0.5 })), 'ink')),
    ball('Pivot', 0.0125, 'accent', [0, 0.441, F + 0.013], [1, 1, 0.7], metal),
    both((k) => brick(L(k, 'Brow L', 'Brow R'), [0.04, 0.009, 0.01], 0.003, 'ink', [k * 0.057, 0.5325, F + 0.004], { r: [0, 0, -k * 0.12], role: L(k, 'browL', 'browR') })),
    gape(0.026, 0.021, [0, 0.396, F + 0.007], 0x2c3346),
    lip(0.036, 0.014, 0.0036, 'ink', [0, 0.401, F + 0.0145], 0.7),
    // bells and hammer
    both((k) => at(L(k, 'Bell L', 'Bell R'), [k * 0.093, 0.628, 0], [0, 0, -k * 0.42], [
      block('cylinder', { radiusTop: 0.008, radiusBottom: 0.008, height: 0.04, radialSegments: 12 }, 0x6d7685, [0, -0.012, 0], { name: 'Post' }),
      block('sphere', { radius: 0.06, widthSegments: 30, heightSegments: 14, thetaLength: PI / 2 }, 'accent', [0, 0.002, 0], { name: 'Bell', mat: { kind: 'phong', color: 'accent', double: true }, s: [1, 0.95, 1] }),
      ball('Knob', 0.0105, 'accent', [0, 0.062, 0], [1, 1, 1], metal),
    ])),
    pill('Hammer arm', 0.0055, 0.05, 0x6d7685, [0, 0.65, 0]),
    pill('Hammer', 0.0135, 0.03, 'top', [0, 0.687, 0], { r: [0, 0, PI / 2] }),
  ], NECK);
}

/** Zib: a freckled alien whose eyes ride on stalks */
function alien() {
  const s = egg({ y: 0.435, h: 0.15, x: 0.17, z: 0.15, b: 0.145, v: 2.1, pear: 0.2 });
  const body = trunk([0.082, 0.092, 0.098, 0.078], 0.8);
  const stalk = (k) => sided(k, sweep([[0.06, 0.55, 0.01], [0.08, 0.61, 0.012], [0.092, 0.665, 0.02], [0.096, 0.695, 0.025]], [0.04, 0.026, 0.022, 0.024]));
  return character([
    form('Suit', loft(body, 28, 14), 'top'),
    form('Suit stripe', shell(body, -0.2, 0.2, 0.001, 0.225, { off: 0.0022, th: 0, nu: 6, nv: 12 }), 'accent'),
    form('Collar', loft(disc(0.236, 0.158, 0.138, 0.03, { hole: 0.45 }), 36, 8), 'accent'),
    Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.5; return ball(`Collar light ${i + 1}`, 0.0095, 'eye', [sin(a) * 0.158, 0.251, cos(a) * 0.138], [1, 1, 1], { mat: { kind: 'phong', color: 'eye' } }); }),
    // long wavy arms with three round fingers
    arms([[0.07, 0.21, 0], [0.13, 0.196, 0.004], [0.178, 0.135, 0.014], [0.166, 0.07, 0.03], [0.185, 0.034, 0.04]], [0.016, 0.026, 0.0225, 0.0205, 0.019], 'skin', { hand: 0, thumb: false }),
    both((k) => [-1, 0, 1].map((f) => at(`Finger ${f + 2} ${L(k, 'L', 'R')}`, [k * 0.187, 0.03, 0.041], [f * 0.2, 0, k * 0.15 + f * 0.6], [
      pill('Finger', 0.0085, 0.02, 'skin', [0, -0.014, 0]), ball('Tip', 0.0135, 'hair', [0, -0.032, 0]),
    ]))),
  ], [
    form('Head', loft(s, 36, 20), 'skin'),
    both((k) => [
      form(L(k, 'Stalk L', 'Stalk R'), stalk(k), 'skin'),
      ball(L(k, 'Socket L', 'Socket R'), 0.049, 'skin', [k * 0.097, 0.716, 0.021], [1, 1, 0.92]),
      at(L(k, 'Eye L', 'Eye R'), [k * 0.098, 0.717, 0.043], [-0.05, k * 0.12, 0], looker(0.044, k, { iris: 0.62, pupil: 0.34, tall: 1 }).map((b) => b && { ...b, s: b.name === 'White' ? [1, 1, 0.78] : b.s, p: [b.p[0], b.p[1], b.name === 'White' ? 0 : b.p[2] + 0.0125] }), { role: L(k, 'eyeL', 'eyeR') }),
      pill(L(k, 'Brow L', 'Brow R'), 0.0065, 0.026, 'hair', [k * 0.097, 0.776, 0.038], { r: [0, 0, PI / 2 - k * 0.2], role: L(k, 'browL', 'browR') }),
    ]),
    // a crest between the stalks and gills at the sides
    form('Crest', join(...[[0, 0.576, 0.05, 0.075], [0, 0.584, 0.0, 0.085], [0, 0.566, -0.055, 0.07]].map(([x, y, z, h]) => spike([x, y, z], [x, y + h, z - 0.02], 0.02, 0.002))), 'hair'),
    both((k) => form(L(k, 'Gills L', 'Gills R'), sided(k, join(...[-0.045, 0, 0.045].map((d, i) => sweep([[0.155, 0.4 + d * 0.7, -0.01], [0.2, 0.405 + d * 1.2, -0.015], [0.236 - abs(d) * 0.4, 0.42 + d * 1.9, -0.022]], [0.013, 0.0135, 0.0045], { n: 10 })))), 'hair')),
    form('Freckles', join(...[[-0.105, 0.455], [-0.082, 0.471], [-0.121, 0.478], [0.105, 0.455], [0.082, 0.471], [0.121, 0.478], [-0.02, 0.53], [0.03, 0.522], [0.0, 0.545]].map(([x, y]) => { const u = asin(x / 0.17) * 1.02; return spot(s, u, y, 0.045, 0.0068); })), 'hair'),
    both((k) => ball(L(k, 'Nostril L', 'Nostril R'), 0.0042, 'ink', s.front(k * 0.0125, 0.448, -0.001), [0.8, 1.3, 0.6])),
    mouth(s, 0.392, { w: 0.062, d: 0.026, t: 0.0032, color: 'ink', mood: 0.75, open: [0.046, 0.03] }),
    brick('Tooth', [0.013, 0.012, 0.006], 0.003, 0xffffff, [0.022, 0.3795, s.front(0.022, 0.38)[2] + 0.004]),
    cheeks(s, 0.128, 0.412, 0.018, 0xff8f7a),
  ], NECK);
}

/** Bramble: a bear in a mushroom-cap beanie and a leaf scarf */
function bear() {
  const s = egg({ y: 0.45, h: 0.158, x: 0.18, z: 0.155, b: 0.15, v: 2.4, pear: 0.06 });
  const m = egg({ y: 0.398, h: 0.05, x: 0.07, z: 0.062, c: 0.128, v: 2.2 });
  const body = trunk([0.155, 0.165, 0.152, 0.115], 0.84);
  let beanie;
  return character([
    form('Body', loft(body, 32, 14), 'skin', coat('skin', 0.02, { marks: [mark(body, 0, 0.11, 0.72, 0.105, 'hair', 0.8)], trims: [[0.052, 0.19, 0.125, 0.045, 0.2], [0.05, 0.13, 0.13, 0.035, 0.2]] })),
    // a scarf with a leaf pin
    form('Scarf', loft(egg({ y: 0.268, h: 0.032, x: 0.132, z: 0.116, v: 2.7 }), 32, 10), 'top'),
    form('Scarf tail', sheet((a, b) => [0.052 + (a - 0.5) * 0.052 + (1 - b) * 0.012, 0.118 + b * 0.14, 0.137 - 0.012 * b + 0.004 * sin(b * 7)], 6, 10, 0.012, { back: true }), 'top'),
    form('Scarf fringe', join(...[0, 1, 2, 3].map((i) => sweep([[0.045 + i * 0.0125, 0.12, 0.131], [0.046 + i * 0.013, 0.1, 0.133]], [0.0045, 0.0035], { n: 8 }))), 'accent'),
    at('Leaf pin', [0.03, 0.268, 0.124], [-0.05, 0.2, 0.6], [
      form('Leaf', loft(egg({ y: 0.018, h: 0.026, x: 0.014, z: 0.0045, v: 1.5 }), 16, 10), 0x6fae4e),
      pill('Vein', 0.0014, 0.03, 0x4c8438, [0, 0.016, 0.0046]),
    ]),
    arms([[0.095, 0.23, 0], [0.152, 0.19, 0.01], [0.178, 0.118, 0.028], [0.168, 0.062, 0.05]], [0.024, 0.048, 0.046, 0.042], 'skin', { hand: 0.044, thumb: false, fur: 0.018, paw: 0.01 }),
    both((k) => [-1, 0, 1].map((f) => pill(`Claw ${f + 2} ${L(k, 'L', 'R')}`, 0.0048, 0.01, 'ink', [k * 0.168 + f * 0.0165, 0.018 + abs(f) * 0.004, 0.097 - abs(f) * 0.004], { r: [0.7, 0, 0] }))),
  ], [
    form('Head', loft(s, 34, 20), 'skin', coat('skin', 0.018, {
      flow: [0, 0.43, 0.18],
      marks: [mark(s, 0.86, 0.415, 0.16, 0.02, 0xe08a6c, 0.6), mark(s, -0.86, 0.415, 0.16, 0.02, 0xe08a6c, 0.6)],
      trims: clip(s, [[0.07, 0.476, 0.019, 0.2], [0.072, 0.525, 0.017, 0.4], [0, 0.42, 0.045, 0.4]]),
    })),
    both((k) => at(L(k, 'Ear L', 'Ear R'), [k * 0.15, 0.558, -0.01], [0, k * 0.2, -k * 0.6], [
      ball('Ear', 0.05, 'skin', [0, 0.012, 0], [1, 1, 0.55], coat('skin', 0.012, { marks: [{ at: [0, 0, 0.03], r: [0.034, 0.034, 0.026], color: 'hair', len: 0.5 }] })),
    ])),
    // the beanie: a toadstool cap
    form('Beanie', loft(beanie = surface([[0.558, 0.12, 0.112, 0.0], [0.566, 0.152, 0.142, 0], [0.585, 0.16, 0.15, 0], [0.62, 0.142, 0.134, 0], [0.655, 0.095, 0.09, 0], [0.676, 0.04, 0.038, 0], [0.68, 0.002, 0.002, 0]]), 36, 16), 'accent'),
    form('Beanie rib', loft(surface([[0.545, 0.132, 0.126, 0], [0.55, 0.146, 0.138, 0], [0.57, 0.15, 0.142, 0], [0.578, 0.14, 0.13, 0]]), 36, 6), WHITE),
    form('Beanie dots', join(...[[-0.5, 0.612, 0.022], [0.3, 0.638, 0.019], [1.0, 0.602, 0.021], [-1.25, 0.6, 0.017], [-0.02, 0.598, 0.013], [2.2, 0.618, 0.024], [-2.4, 0.61, 0.021], [3.1, 0.6, 0.015]].map(([u, y, r]) => spot(beanie, u, y, r / 0.135, r * 0.8, 0.0022))), WHITE),
    beads(s, 0.07, 0.476, 0.02),
    form('Muzzle', loft(m, 26, 14), 'hair', coat('hair', 0.0055)),
    ball('Nose', 0.023, 0x2b2226, [0, 0.427, 0.18], [1.25, 0.8, 0.7]),
    ball('Nose shine', 0.0055, 0xffffff, [-0.006, 0.434, 0.1935], [1.5, 0.8, 0.4], GLINT),
    mouth(m, 0.393, { w: 0.03, d: 0.013, cat: true, open: [0.022, 0.019] }),
    brows(s, 0.072, 0.525, 0.02, 0.0072, 'ink', -0.2, 0.011),
  ], NECK);
}

/** fur: rows of tufts round a surface, tips hanging down */
const fur = (s, rows, { len = 0.05, r = 0.017, skip = () => false } = {}) => join(...rows.flatMap(([y, n], j) => Array.from({ length: n }, (_, i) => {
  const u = ((i + (j % 2) * 0.5) / n) * PI * 2;
  if (skip(atan2(sin(u), cos(u)), y)) return null;
  const a = s.at(u, s.tAt(y), -r * 0.5);
  const b = s.at(u, s.tAt(y - len * 0.45), r * 0.55);
  const c = s.at(u, s.tAt(max(y - len, 0.001)), r * 0.9);
  return sweep([a, b, [c[0], y - len, c[2]]], [r * 0.7, r, r * 0.08], { n: 7, per: 2, flat: 0.6, up: [sin(u), 0, cos(u)] });
}).filter(Boolean)));

/** Grumble: a shaggy monster with an underbite */
function monster() {
  const s = surface([[0.27, 0.12, 0.1, 0, 2.6], [0.29, 0.168, 0.142, 0.004, 2.7], [0.34, 0.198, 0.17, 0.006, 2.8], [0.42, 0.202, 0.17, 0.002, 2.8], [0.5, 0.19, 0.155, 0, 2.7], [0.565, 0.165, 0.132, 0, 2.5], [0.61, 0.11, 0.09, 0, 2.2], [0.625, 0.003, 0.003, 0]]);
  const lineY = (u) => 0.388 + 0.018 * (abs(u) / 1.2) ** 2;
  const body = trunk([0.17, 0.18, 0.17, 0.14], 0.82);
  const tusk = (k, x, h, r) => { const p = s.at(k * x, s.tAt(lineY(x)), -0.011); return form(`Tusk ${L(k, 'L', 'R')}`, spike([p[0], p[1] - 0.012, p[2]], [p[0] * 1.05, p[1] + h, p[2] + 0.024], r, 0.002), WHITE); };
  return character([
    form('Body', loft(body, 32, 12), 'skin'),
    form('Fur', fur(body, [[0.25, 15], [0.2, 17], [0.15, 18], [0.1, 18], [0.055, 18]], { skip: (u, y) => abs(u) < 0.62 && y < 0.24 }), 'skin'),
    form('Belly', spot(body, 0, 0.12, 0.66, 0.11, 0.003), 'top'),
    [0.075, 0.118, 0.16].map((y, i) => form(`Belly fold ${i + 1}`, stroke(body.front, [[-0.06, y + 0.006], [0, y], [0.06, y + 0.006]], 0.003, { off: 0.0055 }), 0xd9966e)),
    arms([[0.12, 0.225, 0], [0.18, 0.185, 0.008], [0.208, 0.11, 0.028], [0.2, 0.05, 0.05]], [0.026, 0.05, 0.05, 0.05], 'skin', { hand: 0.053, thumb: false }),
    both((k) => [
      form(L(k, 'Arm fur L', 'Arm fur R'), sided(k, join(...[[0.185, 0.15, 0.0], [0.205, 0.11, 0.02], [0.206, 0.075, 0.035]].flatMap(([x, y, z], j) => [0, 1, 2, 3, 4, 5].map((i) => { const a = (i + (j % 2) / 2) * (PI / 3); return sweep([[x + sin(a) * 0.044, y + 0.025, z + cos(a) * 0.044], [x + sin(a) * 0.056, y, z + cos(a) * 0.056], [x + sin(a) * 0.06, y - 0.03, z + cos(a) * 0.06]], [0.01, 0.015, 0.001], { n: 7, per: 2, up: [sin(a), 0, cos(a)] }); })))), 'skin'),
      [-1, 0, 1].map((f) => form(`Claw ${f + 2} ${L(k, 'L', 'R')}`, sided(k, spike([0.2 + f * 0.022, 0.018, 0.087], [0.2 + f * 0.026, -0.016, 0.098], 0.0085)), WHITE)),
    ]),
  ], [
    splitHead(s, 1.2, lineY, 0.6248, 0.271, { skin: 'skin', chin: 'skin', inside: 0x5a2038, extra: [both((k) => [tusk(k, 0.42, 0.042, 0.0155), tusk(k, 0.8, 0.034, 0.0125)]), form('Bottom teeth', join(...[-0.16, 0.16].map((u) => { const p = s.at(u, s.tAt(lineY(u)), -0.009); return spike([p[0], p[1] - 0.012, p[2]], [p[0], p[1] + 0.018, p[2] + 0.012], 0.0095, 0.003); })), WHITE)] }),
    form('Lip', sweep(Array.from({ length: 13 }, (_, i) => { const u = (i / 6 - 1) * 1.2; return s.at(u, s.tAt(lineY(u) + 0.002), 0.001); }), Array.from({ length: 13 }, (_, i) => (i % 12 ? 0.0035 : 0.0015)), { n: 8, up: [0, 1, 0] }), 'accent'),
    form('Head fur', fur(s, [[0.6, 9], [0.56, 14], [0.51, 17], [0.46, 18], [0.41, 18], [0.36, 18], [0.31, 16]], { len: 0.056, r: 0.019, skip: (u, y) => abs(u) < (y > 0.55 ? 0.35 : 1.32) }), 'skin'),
    form('Topknot', join(...[[-0.05, 0.07], [-0.02, 0.105], [0.015, 0.11], [0.05, 0.075]].map(([x, h]) => sweep([[x * 0.5, 0.6, 0.02], [x, 0.6 + h * 0.6, 0.035], [x * 1.9, 0.6 + h, 0.02]], [0.024, 0.021, 0.002], { n: 10 }))), 'hair'),
    both((k) => [
      form(L(k, 'Horn L', 'Horn R'), sided(k, sweep([[0.125, 0.55, 0], [0.185, 0.592, -0.002], [0.222, 0.65, 0.004], [0.212, 0.71, 0.014]], [0.038, 0.034, 0.024, 0.003], { n: 18 })), 'accent'),
      form(L(k, 'Horn rings L', 'Horn rings R'), sided(k, join(sweep([[0.176, 0.584, -0.002], [0.19, 0.598, -0.002]], [0.0375, 0.0355], { n: 18 }), sweep([[0.21, 0.624, 0.0], [0.218, 0.64, 0.002]], [0.0315, 0.029], { n: 18 }))), 'hair'),
    ]),
    lookers(s, 0.07, 0.488, 0.045, { iris: 0.52, pupil: 0.28, lid: 0.3, tilt: -0.2 }),
    both((k) => form(L(k, 'Brow L', 'Brow R'), sided(k, sweep([[0.012, 0.516, 0.168], [0.055, 0.54, 0.166], [0.105, 0.553, 0.146], [0.148, 0.545, 0.118]], [0.009, 0.018, 0.015, 0.002], { n: 12 })), 'hair', { role: L(k, 'browL', 'browR') })),
    ball('Nose', 0.024, 'hair', [0, 0.439, 0.178], [1.35, 0.85, 0.7]),
  ], NECK);
}

/** Peep: one enormous eye, a heavy lid and no idea what is going on */
function oneEye() {
  const s = egg({ y: 0.45, h: 0.18, x: 0.185, z: 0.17, b: 0.16, v: 2.3, pear: 0.1 });
  const body = trunk([0.1, 0.105, 0.105, 0.09], 0.85, 2);
  const E = [0, 0.494, 0.088];
  const R = 0.106;
  /** a disc lying on the eyeball, a radians across from its middle */
  const dot = (name, k, a, color) => block('sphere', { radius: R * k, widthSegments: 40, heightSegments: 8, thetaLength: a }, color, [0, 0, 0], { name, r: [PI / 2, 0, 0] });
  return character([
    form('Body', loft(body, 28, 12), 'skin'),
    form('Belly', spot(body, 0, 0.1, 0.7, 0.09), 'top'),
    // tentacle arms, curling up at the tips, with suckers
    both((k) => [
      form(L(k, 'Tentacle L', 'Tentacle R'), sided(k, sweep([[0.06, 0.2, 0], [0.125, 0.185, 0.006], [0.17, 0.115, 0.018], [0.205, 0.052, 0.03], [0.255, 0.052, 0.034], [0.262, 0.1, 0.034], [0.238, 0.112, 0.034]], [0.026, 0.035, 0.031, 0.027, 0.022, 0.0155, 0.004])), 'skin'),
      [[0.147, 0.127, 0.042, 0.0085], [0.176, 0.073, 0.051, 0.008], [0.214, 0.047, 0.056, 0.007], [0.249, 0.06, 0.054, 0.0055]].map(([x, y, z, r], i) => ball(`Sucker ${i + 1} ${L(k, 'L', 'R')}`, r, 'top', [k * x, y, z], [1, 1, 0.45])),
    ]),
  ], [
    form('Head', loft(s, 38, 22), 'skin'),
    form('Spots', join(spot(s, 2.1, 0.52, 0.2, 0.034), spot(s, 2.6, 0.43, 0.15, 0.026), spot(s, -2.2, 0.5, 0.22, 0.036), spot(s, -2.75, 0.4, 0.14, 0.024), spot(s, 1.55, 0.41, 0.11, 0.019), spot(s, -1.5, 0.39, 0.12, 0.02), spot(s, 3.1, 0.56, 0.3, 0.03)), 'hair'),
    at('Eye', E, [0, 0, 0], [
      ball('White', R, WHITE, [0, 0, 0]),
      dot('Iris', 1.004, 0.5, 'eye'), dot('Iris ring', 1.008, 0.35, 'accent'), dot('Pupil', 1.012, 0.265, INK),
      ball('Glint', 0.0115, 0xffffff, [0.018, 0.022, 0.1035], [1, 1, 0.35], GLINT),
      ball('Small glint', 0.005, 0xffffff, [-0.014, -0.015, 0.1052], [1, 1, 0.35], GLINT),
    ], { role: 'eyeL' }),
    // the lid sits back over the top of the eye and swings down on a blink
    at('Eyelid', E, [-0.35, 0, 0], [
      block('sphere', { radius: R * 1.075, widthSegments: 34, heightSegments: 18, thetaLength: PI * 0.5 }, 'skin', [0, 0, 0], { name: 'Lid', mat: { kind: 'lambert', color: 'skin', double: true } }),
      form('Lashes', join(...[-0.7, -0.35, 0, 0.35, 0.7].map((a) => sweep([[sin(a) * R * 1.05, 0.004, cos(a) * R * 1.05], [sin(a) * R * 1.15, 0.006, cos(a) * R * 1.15], [sin(a) * R * 1.23, 0.02, cos(a) * R * 1.21]], [0.005, 0.0042, 0.001], { n: 8, up: [0, 1, 0] }))), 'ink'),
    ], { role: 'lidL' }),
    form('Brow', sweep([[-0.055, 0.61, 0.085], [0, 0.625, 0.092], [0.055, 0.61, 0.085]], [0.006, 0.0115, 0.006], { n: 12, up: [0, 1, 0] }), 'ink', { role: 'browL' }),
    // a sprout of three antennae
    [[-0.055, 0.7, 0.62], [0, 0.735, 0.63], [0.055, 0.7, 0.62]].map(([x, y, y0], i) => [
      form(`Antenna ${i + 1}`, sweep([[x * 0.5, y0 - 0.012, -0.03], [x * 0.8, (y + y0) / 2, -0.034], [x * 1.5, y, -0.03]], [0.008, 0.006, 0.005], { n: 10 }), 'skin'),
      ball(`Antenna tip ${i + 1}`, 0.0155, 'accent', [x * 1.52, y + 0.008, -0.03]),
    ]),
    mouth(s, 0.346, { w: 0.04, d: 0.014, t: 0.003, color: 'ink', mood: 0.35, open: [0.027, 0.02] }),
    brick('Tooth', [0.014, 0.0135, 0.006], 0.003, 0xffffff, [-0.014, 0.3355, s.front(0.014, 0.336)[2] + 0.005]),
    cheeks(s, 0.125, 0.365, 0.02, 0xf08bb0),
  ], NECK);
}

/** Dumpling: a sleepy panda wearing a bamboo steamer for a hat */
function panda() {
  const s = egg({ y: 0.45, h: 0.16, x: 0.19, z: 0.16, b: 0.152, v: 2.3, pear: 0.1 });
  const m = egg({ y: 0.398, h: 0.038, x: 0.052, z: 0.045, c: 0.137 });
  const body = trunk([0.15, 0.158, 0.145, 0.11], 0.84);
  const ring = (y, x, h, c, name) => form(name, loft(surface([[y, x * 0.94, x * 0.94, -0.01], [y + h * 0.1, x, x, -0.01], [y + h * 0.9, x, x, -0.01], [y + h, x * 0.94, x * 0.94, -0.01]]), 36, 6), c);
  return character([
    neck(0.075, 0.01),
    // a wrap jacket crossing over the chest
    form('Jacket', loft(body, 32, 14), 'top'),
    form('Lapel', join(stroke(body.front, [[-0.045, 0.1], [0.012, 0.175], [0.054, 0.262]], 0.0125, { off: 0.0055, th: 0.005, n: 24 }), mirror(stroke(body.front, [[0.003, 0.162], [0.03, 0.21], [0.054, 0.262]], 0.0125, { off: 0.004, th: 0.004, n: 20 }))), WHITE),
    form('Sash', shell(body, 0, PI * 2, 0.05, 0.088, { off: 0.005, nu: 36, nv: 4 }), 'accent'),
    brick('Sash knot', [0.034, 0.03, 0.018], 0.008, 'accent', [0.05, 0.069, 0.132], { r: [0, 0.3, 0] }),
    form('Sash ends', join(sweep([[0.048, 0.06, 0.136], [0.04, 0.036, 0.142], [0.036, 0.008, 0.142]], [0.0075, 0.011, 0.0125], { flat: 0.4 }), sweep([[0.056, 0.06, 0.134], [0.066, 0.038, 0.138], [0.07, 0.016, 0.136]], [0.0075, 0.011, 0.0125], { flat: 0.4 })), 'accent'),
    arms(DOWN, [0.024, 0.043, 0.042, 0.042], 'top', { cuff: WHITE, skin: 'hair', hand: 0.038, thumb: false, paw: 0.009 }),
  ], [
    form('Head', loft(s, 36, 20), 'skin', coat('skin', 0.016, {
      flow: [0, 0.42, 0.18],
      marks: [mark(s, 0.52, 0.462, 0.26, 0.043, 'hair', 0.6), mark(s, 0.62, 0.436, 0.2, 0.032, 'hair', 0.7), mark(s, -0.52, 0.462, 0.26, 0.043, 'hair', 0.6), mark(s, -0.62, 0.436, 0.2, 0.032, 'hair', 0.7), mark(s, 0.92, 0.397, 0.14, 0.017, 0xf2a08f, 0.8), mark(s, -0.92, 0.397, 0.14, 0.017, 0xf2a08f, 0.8)],
      trims: clip(s, [[0.077, 0.466, 0.023, 0.2], [0.075, 0.53, 0.012, 0.45], [0, 0.41, 0.036, 0.35]]),
    })),
    both((k) => ball(L(k, 'Ear L', 'Ear R'), 0.05, 'hair', [k * 0.152, 0.563, -0.015], [1, 1, 0.6], coat('hair', 0.012))),
    lookers(s, 0.077, 0.466, 0.0235, { off: 0.0015, iris: 0.72, pupil: 0.42, lid: 0.42, tilt: 0.12, skin: 'hair' }),
    form('Muzzle', loft(m, 24, 12), 'skin', coat('skin', 0.004)),
    ball('Nose', 0.0145, 0x2b2226, [0, 0.42, 0.178], [1.3, 0.8, 0.65]),
    mouth(m, 0.398, { w: 0.024, d: 0.01, cat: true, open: [0.017, 0.018] }),
    brows(s, 0.075, 0.53, 0.014, 0.005, 'hair', -0.35, 0.01),
    // the steamer: basket, woven bands and a lid with a loop
    ring(0.582, 0.108, 0.044, 0xdcb476, 'Steamer basket'),
    [0.588, 0.612].map((y, i) => ring(y, 0.1105, 0.009, 0xb98a4b, `Steamer band ${i + 1}`)),
    form('Steamer lid', loft(surface([[0.626, 0.104, 0.104, -0.01], [0.63, 0.114, 0.114, -0.01], [0.64, 0.113, 0.113, -0.01], [0.654, 0.085, 0.085, -0.01], [0.662, 0.045, 0.045, -0.01], [0.664, 0.002, 0.002, -0.01]]), 36, 12), 0xe6c48b),
    block('torus', { radius: 0.017, tube: 0.0052, radialSegments: 10, tubularSegments: 24, arc: PI }, 0xb98a4b, [0, 0.661, -0.01], { name: 'Lid loop' }),
    // puffs of steam
    [[-0.05, 0.712, 0, 0.017], [-0.03, 0.732, 0.002, 0.0125], [0.052, 0.7, -0.01, 0.014], [0.068, 0.722, -0.01, 0.0105]].map(([x, y, z, r], i) => ball(`Steam ${i + 1}`, r, 0xffffff, [x, y, z], [1, 1, 1], { mat: { kind: 'lambert', color: 0xffffff, opacity: 0.8 } })),
  ], NECK);
}

export const ORIGINALS = [
  { id: 'og-cat', name: 'Miso', sub: 'Smug calico cat', palette: { skin: 0xeee3d3, hair: 0xeb9a4c, top: 0x2f8f8a, accent: 0xf4d58d, eye: 0x9fc24a, ink: 0x4a3f45 }, blueprint: cat },
  { id: 'og-dog', name: 'Biscuit', sub: 'Scruffy pup', palette: { skin: 0xe3b27a, hair: 0x7a4a30, top: 0xd8453e, accent: 0xfaf0dc, eye: 0x2a1c1a, ink: 0x4a2c20 }, blueprint: dog },
  { id: 'og-hamster', name: 'Nugget', sub: 'Hamster with full cheeks', palette: { skin: 0xf0ad5a, hair: 0xc97b34, top: 0xfaf7f2, accent: 0xf59a8c, eye: 0x241a1c, ink: 0x6a3d1c }, blueprint: hamster },
  { id: 'og-rabbit', name: 'Clover', sub: 'Lop-eared gardener rabbit', palette: { skin: 0xb9b2cf, hair: 0x8f84b0, top: 0x4b6fa8, accent: 0xe9b04a, eye: 0x2a2438, ink: 0x4d4468 }, blueprint: rabbit },
  { id: 'og-corgi', name: 'Waffle', sub: 'Corgi in a bow tie', palette: { skin: 0xe8944a, hair: 0xb8662a, top: 0x3a6fc4, accent: 0xf6c945, eye: 0x2a1c1a, ink: 0x5a3218 }, blueprint: corgi },
  { id: 'og-unicorn', name: 'Sherbet', sub: 'Unicorn with a sorbet mane', full: true, palette: { skin: 0xffdfd3, hair: 0xff86ad, top: 0x74d4d6, accent: 0xffc94d, eye: 0x7a5bd6, ink: 0x7a3f6e }, blueprint: unicorn },
  { id: 'og-hero', name: 'Zest', sub: 'Citrus superhero', palette: { skin: 0xf0be98, hair: 0xf0662c, top: 0x6b3fa0, accent: 0xffc93c, eye: 0x3b9a5c, ink: 0xa8431a }, blueprint: hero },
  { id: 'og-astronaut', name: 'Orbit', sub: 'Astronaut', palette: { skin: 0xa8694a, hair: 0x32221f, top: 0xf1f3f6, accent: 0xff7a3c, eye: 0x5a3420, ink: 0x2a1a18 }, blueprint: astronaut },
  { id: 'og-pirate', name: 'Captain Brine', sub: 'Pirate with a beard of surf', palette: { skin: 0xd99a72, hair: 0x2c3a55, top: 0x2f5d6b, accent: 0xe8b84a, eye: 0x2f7f95, ink: 0x5f9fb5 }, blueprint: pirate },
  { id: 'og-vampire', name: 'Count Plum', sub: 'Dapper vampire', palette: { skin: 0xd9cbe6, hair: 0x2f2138, top: 0x6a2f6e, accent: 0xc42f4c, eye: 0xc9364a, ink: 0x2f2138 }, blueprint: vampire },
  { id: 'og-wizard', name: 'Wick', sub: 'Candle-hat wizard', palette: { skin: 0xf0c3a2, hair: 0x2b3a78, top: 0x4453a8, accent: 0xf2c14e, eye: 0x4a7fc0, ink: 0x8a8f9c }, blueprint: wizard },
  { id: 'og-robot', name: 'Tock', sub: 'Alarm clock robot', palette: { skin: 0xe4604e, hair: 0x8d97a5, top: 0x3d8f98, accent: 0xe7b24a, eye: 0x7ff0ff, ink: 0x2c3346 }, blueprint: robot },
  { id: 'og-alien', name: 'Zib', sub: 'Alien with eyes on stalks', palette: { skin: 0xffb59a, hair: 0xe0506e, top: 0x3f4a8c, accent: 0xc8d2e6, eye: 0x35c2a8, ink: 0x7a2b44 }, blueprint: alien },
  { id: 'og-bear', name: 'Bramble', sub: 'Bear in a toadstool beanie', palette: { skin: 0x8a5a3c, hair: 0xe2bd92, top: 0x4d7f5a, accent: 0xd8463c, eye: 0x1f1614, ink: 0x4a2c1c }, blueprint: bear },
  { id: 'og-monster', name: 'Grumble', sub: 'Shaggy monster', palette: { skin: 0xc94f78, hair: 0x5a2a5e, top: 0xf6cfa8, accent: 0xf3e3c3, eye: 0x4fae8c, ink: 0x3f1c3a }, blueprint: monster },
  { id: 'og-peep', name: 'Peep', sub: 'One-eyed tentacle blob', palette: { skin: 0x9a7be0, hair: 0x7657c4, top: 0xf6c6dc, accent: 0x8ff0c8, eye: 0x27a58c, ink: 0x3d2a72 }, blueprint: oneEye },
  { id: 'og-panda', name: 'Dumpling', sub: 'Sleepy panda in a steamer hat', palette: { skin: 0xe9e4da, hair: 0x2f2d33, top: 0x4f9a78, accent: 0xd8483e, eye: 0x6b4630, ink: 0x2f2d33 }, blueprint: panda },
];
