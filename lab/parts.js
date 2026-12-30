// The pieces characters are put together from (cast.js, originals.js): blocks, groups, and mouths the rig can move.
// Positions are measured from the waist cut (y = 0); put() turns them into the groups' own.

import { join, mirror, sheet, shell, sweep } from './shapes.js';

export const PI = Math.PI;
export const r4 = (n) => Math.round(n * 1e4) / 1e4;

// ---------- blocks ----------
export const block = (shape, size, color, p, { r = [0, 0, 0], s = [1, 1, 1], mat, ...rest } = {}) => ({ shape, size, mat: { kind: 'lambert', color, ...mat }, p, r, s, ...rest });
export const ball = (name, r, color, p, s = [1, 1, 1], extra = {}) => block('sphere', { radius: r, widthSegments: 24, heightSegments: 16 }, color, p, { name, s, ...extra });
export const pill = (name, r, h, color, p, extra = {}) => block('capsule', { radius: r, height: h, capSegments: 6, radialSegments: 14 }, color, p, { name, ...extra });
export const brick = (name, [w, h, d], radius, color, p, extra = {}) => block('rbox', { width: w, height: h, depth: d, segments: 3, radius }, color, p, { name, ...extra });
/** a fur coat's markings, clipped spots and nose point, measured from a new origin */
const moveFur = (m, c) => {
  const by = (p) => p.map((x, i) => (i < 3 ? r4(x - c[i]) : x));
  return m.kind === 'fur' ? { ...m, ...(m.marks && { marks: m.marks.map((k) => ({ ...k, at: by(k.at) })) }), ...(m.trims && { trims: m.trims.map(by) }), ...(m.flow && { flow: by(m.flow) }) } : m;
};
/** fur for a block (fur.js): give it as a block's extra. Places are in the same space as the shape */
export const coat = (color, length, o = {}) => ({ mat: { kind: 'fur', color, length, ...o } });
/** a generated mesh, its block centred on the shape so the gizmo sits in the middle of it */
export function form(name, d, color, extra = {}) {
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  d.v.forEach((x, i) => {
    lo[i % 3] = Math.min(lo[i % 3], x);
    hi[i % 3] = Math.max(hi[i % 3], x);
  });
  const c = lo.map((x, i) => r4((x + hi[i]) / 2));
  return block('mesh', { bevel: 0, smooth: 1 }, color, c, { name, mesh: { v: d.v.map((x, i) => r4(x - c[i % 3])), f: d.f }, ...extra, ...(extra.mat ? { mat: moveFur(extra.mat, c) } : {}) });
}
/** a group at p whose children were placed from the waist */
export const put = (name, p, children, extra = {}) => ({
  shape: 'group', name, p, r: [0, 0, 0], s: [1, 1, 1], ...extra,
  children: children.flat(9).filter(Boolean).map((b) => ({ ...b, p: b.p.map((x, i) => r4(x - p[i])) })),
});
export const both = (make) => [make(-1), make(1)];
export const L = (side, l, r) => (side < 0 ? l : r);
export const sided = (side, d) => (side < 0 ? mirror(d) : d);
export const character = (body, head, neckY) => ({ shape: 'group', name: 'Character', p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], children: [put('Body', [0, 0, 0], body, { role: 'body' }), put('Head', [0, neckY, 0], head, { role: 'head' })] });

export const INK = 0x1a1718;
export const GLINT = { mat: { kind: 'basic' } };

/** the lip line, modelled as a smile: half width, depth of the curve, bend back round the face. mood: how it rests */
export function lip(w, depth, tube, color, p, mood = 0.5, bend = 0) {
  const pts = [-1, -0.5, 0, 0.5, 1].map((k) => [p[0] + k * w, p[1] + depth * (k * k - 0.5), p[2] - bend * k * k]);
  return put('Mouth', p, [form('Lip line', sweep(pts, [tube * 0.7, tube, tube, tube, tube * 0.7], { n: 10 }), color)], { role: 'mouth', mood });
}
/** the open mouth, with a tongue */
export const gape = (w, h, p, color = 0x3a1218) => put('Mouth open', p, [
  ball('Inside', 1, color, p, [w, h, 0.008]),
  ball('Tongue', 1, 0xd9606a, [p[0], p[1] - h * 0.5, p[2] + 0.004], [w * 0.55, h * 0.38, 0.006]),
], { role: 'jaw' });

// ---------- mouths that hinge (Turtle, Frog) ----------
/**
 * A head split along the mouth: the lower front swings down on its hinge. lineY(u): the height of the mouth
 * line at angle u, out to ±reach at the corners. extra: blocks that ride on the lower jaw. Returns the head's two halves.
 */
export function splitHead(s, reach, lineY, top, bottom, { skin, chin, inside, extra = [] }) {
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
    put('Lower jaw', hinge, [extra, form('Chin', lower, chin), form('Mouth floor', deck(-1, 0.012), inside, { mat: { double: true } }), form('Tongue', tongue, 0xe0666a)], { role: 'hinge' }),
  ];
}
