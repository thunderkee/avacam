// Procedural shapes for characters: each function returns a polygon mesh ({ v, f }, meshkit.js) made
// from a few numbers, for a 'mesh' block. Metres, facing +z.

const lerp = (a, b, t) => a + (b - a) * t;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** a smooth value through a list of numbers, k = 0..list.length-1 */
export const through = (list, k) => {
  const i = Math.min(list.length - 2, Math.max(0, Math.floor(k)));
  const at = (j) => list[Math.min(list.length - 1, Math.max(0, j))];
  return catmull(at(i - 1), at(i), at(i + 1), at(i + 2), k - i);
};

/**
 * A body of revolution with an oval or squarish section that changes with height.
 * rings, bottom to top: [y, half width, front depth, z centre = 0, squareness = 2 (oval; 4 = rounded box), back depth = front].
 * at(u, t, off): the point at angle u (0 = front, toward +x) and t = 0..1 up the rings, `off` metres outside.
 */
export function surface(rings) {
  const cols = [0, 1, 2, 3, 4, 5].map((c) => rings.map((r) => r[c] ?? [0, 0, 0, 0, 2, r[2]][c]));
  const point = (u, t) => {
    const k = Math.min(1, Math.max(0, t)) * (rings.length - 1);
    const [y, rx, rf, z, e, rb] = cols.map((c) => through(c, k));
    const s = Math.sin(u);
    const c = Math.cos(u);
    const rz = Math.max(1e-5, c > 0 ? rf : rb);
    const r = (Math.abs(s / Math.max(1e-5, rx)) ** e + Math.abs(c / rz) ** e) ** (-1 / e);
    return [r * s, y, z + r * c];
  };
  const at = (u, t, off = 0) => {
    const p = point(u, t);
    if (!off) return p;
    const h = 0.004;
    const n = unit(cross(sub(point(u + h, t), point(u - h, t)), sub(point(u, Math.min(1, t + h)), point(u, Math.max(0, t - h)))));
    return p.map((x, i) => x + n[i] * off);
  };
  /** t for a height (the rings must climb) */
  const tAt = (y) => {
    let a = 0;
    let b = 1;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (through(cols[0], m * (rings.length - 1)) < y) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  /** the surface point straight behind (x, y) as seen from the front, or from the back */
  const view = (back) => (x, y, off = 0) => {
    const t = tAt(y);
    let a = 0;
    let b = Math.PI / 2;
    for (let i = 0; i < 20; i++) {
      const m = (a + b) / 2;
      if (point(m, t)[0] < Math.abs(x)) a = m;
      else b = m;
    }
    const u = (back ? Math.PI - a : a) * (x < 0 ? -1 : 1);
    return at(u, t, off);
  };
  return { at, tAt, front: view(false), back: view(true) };
}

/** close the end of a tube whose rim starts at vertex `from` (a narrow border first, so the rim shades with the side) */
function cap(v, f, from, n, top) {
  const c = [0, 0, 0];
  for (let i = 0; i < n * 3; i++) c[i % 3] += v[from * 3 + i] / n;
  const o = v.length / 3;
  for (let i = 0; i < n * 3; i++) v.push(lerp(v[from * 3 + i], c[i % 3], 0.06));
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    f.push(top ? [from + i, from + k, o + k, o + i] : [from + k, from + i, o + i, o + k]);
  }
  f.push(Array.from({ length: n }, (_, i) => o + (top ? i : n - 1 - i)));
}

/** the whole surface, closed at both ends */
export function loft(s, n = 32, m = 16, off = 0) {
  const v = [];
  const f = [];
  const O = typeof off === 'function' ? off : () => off;
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) v.push(...s.at((i / n) * Math.PI * 2, j / m, O(j / m)));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    f.push([j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i]);
  }
  cap(v, f, 0, n, false);
  cap(v, f, m * n, n, true);
  return { v, f };
}

/**
 * A sheet from fn(a, b) → point (a, b in 0..1; a to the right and b up as seen from outside), `th` thick:
 * the edges turn inward by that much. back: also close the inside.
 */
export function sheet(fn, nu, nv, th = 0, { back = false, flip = false } = {}) {
  const v = [];
  const f = [];
  const w = nu + 1;
  const P = (i, j) => fn(i / nu, j / nv);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) v.push(...P(i, j));
  const quad = (q) => f.push(flip ? q.reverse() : q);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) quad([j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i]);
  if (th > 0) {
    const pt = (i, j) => v.slice((j * w + i) * 3, (j * w + i) * 3 + 3);
    const inner = (i, j) => {
      const n = unit(cross(sub(pt(Math.min(nu, i + 1), j), pt(Math.max(0, i - 1), j)), sub(pt(i, Math.min(nv, j + 1)), pt(i, Math.max(0, j - 1)))));
      const s = flip ? 1 : -1;
      return pt(i, j).map((x, k) => x + n[k] * th * s);
    };
    const loop = [];
    for (let i = 0; i < nu; i++) loop.push([i, 0]);
    for (let j = 0; j < nv; j++) loop.push([nu, j]);
    for (let i = nu; i > 0; i--) loop.push([i, nv]);
    for (let j = nv; j > 0; j--) loop.push([0, j]);
    const id = new Map();
    const add = (i, j) => {
      const key = j * w + i;
      if (!id.has(key)) {
        id.set(key, v.length / 3);
        v.push(...inner(i, j));
      }
      return id.get(key);
    };
    loop.forEach(([i, j], k) => {
      const [i2, j2] = loop[(k + 1) % loop.length];
      quad([add(i, j), add(i2, j2), j2 * w + i2, j * w + i]);
    });
    if (back) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) quad([add(i, j), add(i, j + 1), add(i + 1, j + 1), add(i + 1, j)]);
  }
  return { v, f };
}

/** part of a surface as a shell sitting `off` outside it: angles u0..u1, heights lo(u)..hi(u) */
export function shell(s, u0, u1, lo, hi, { off = 0.004, th = off + 0.003, nu = 24, nv = 8, ...rest } = {}) {
  const val = (g, u) => (typeof g === 'function' ? g(u) : g);
  return sheet((a, b) => {
    const u = lerp(u0, u1, a);
    return s.at(u, lerp(s.tAt(val(lo, u)), s.tAt(val(hi, u)), b), off);
  }, nu, nv, th, rest);
}

/** a point along a polyline, k = 0..1 over its points */
const along = (pts, k) => {
  const x = k * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(x));
  return pts[i].map((p, c) => lerp(p, pts[i + 1][c], x - i));
};

/**
 * A panel laid on a surface, between two edges drawn as [x, y] points seen from the front (A left, B right,
 * the same number of points each, bottom to top). `on` is surface().front or .back.
 */
export function panel(on, A, B, { off = 0.003, th = off + 0.002, nu = 4, per = 4, ...rest } = {}) {
  return sheet((a, b) => {
    const p = along(A, b);
    const q = along(B, b);
    return on(lerp(p[0], q[0], a), lerp(p[1], q[1], a), off);
  }, nu, (A.length - 1) * per, th, rest);
}

/** a round-ended brush stroke of half width w laid on a surface through [x, y] points */
export function stroke(on, pts, w, { off = 0.002, th = 0, n = 24, flip = false } = {}) {
  const line = (k) => [through(pts.map((p) => p[0]), k * (pts.length - 1)), through(pts.map((p) => p[1]), k * (pts.length - 1))];
  let len = 0;
  for (let i = 0; i < 40; i++) len += Math.hypot(...[0, 1].map((c) => line((i + 1) / 40)[c] - line(i / 40)[c]));
  return sheet((a, b) => {
    // samples crowd at the ends, where the width rounds off
    const k = 0.5 - Math.cos(b * Math.PI) / 2;
    const [x, y] = line(k);
    const [x0, y0] = line(Math.max(0, k - 0.01));
    const [x1, y1] = line(Math.min(1, k + 0.01));
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const end = Math.min(k, 1 - k) * len;
    const half = w * Math.sqrt(Math.max(0.002, 1 - Math.max(0, 1 - end / w) ** 2));
    const o = (a * 2 - 1) * half;
    return on(x + ((y1 - y0) / l) * o, y - ((x1 - x0) / l) * o, off);
  }, 4, n, th, { flip });
}

/**
 * A tube along a path of [x, y, z] points with a radius at each (0 closes an end to a tip).
 * flat: depth of the section as a share of its width. closed: joins the end to the start.
 * groove: [count, depth] furrows running along it, like combed hair.
 */
export function sweep(path, radii, { n = 16, per = 4, closed = false, flat = 1, up = [0, 0, 1], groove } = {}) {
  const pts = closed ? [...path, path[0]] : path;
  const R = closed ? [...radii, radii[0]] : radii;
  const m = (pts.length - 1) * per;
  const at = (k) => {
    if (!closed) return [0, 1, 2].map((c) => through(pts.map((p) => p[c]), k));
    const N = path.length;
    const i = Math.floor(k);
    return [0, 1, 2].map((c) => catmull(...[-1, 0, 1, 2].map((d) => path[(i + d + N) % N][c]), k - i));
  };
  const v = [];
  const f = [];
  const rows = closed ? m : m + 1;
  for (let j = 0; j < rows; j++) {
    const k = (j / m) * (pts.length - 1);
    const c = at(k);
    const last = pts.length - 1;
    const d = unit(sub(closed ? at((k + 0.02) % last) : at(Math.min(last, k + 0.02)), closed ? at((k - 0.02 + last) % last) : at(Math.max(0, k - 0.02))));
    const side = unit(cross(up, d));
    const fwd = cross(d, side);
    const r = Math.max(1e-4, through(R, k));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const g = groove ? 1 - groove[1] * (0.5 - Math.cos(a * groove[0]) / 2) : 1;
      const x = Math.cos(a) * r * g;
      const z = Math.sin(a) * r * flat * g;
      v.push(...[0, 1, 2].map((q) => c[q] + side[q] * x + fwd[q] * z));
    }
  }
  for (let j = 0; j < (closed ? rows : rows - 1); j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const up1 = ((j + 1) % rows) * n;
    f.push([j * n + i, j * n + k, up1 + k, up1 + i]);
  }
  if (!closed) {
    cap(v, f, 0, n, false);
    cap(v, f, (rows - 1) * n, n, true);
  }
  return { v, f };
}

/** several meshes as one */
export function join(...parts) {
  const v = [];
  const f = [];
  for (const d of parts) {
    const o = v.length / 3;
    v.push(...d.v);
    for (const q of d.f) f.push(q.map((i) => i + o));
  }
  return { v, f };
}

/** the same shape on the other side (x flipped, faces kept outward) */
export const mirror = (d) => ({ v: d.v.map((x, i) => (i % 3 ? x : -x)), f: d.f.map((q) => [...q].reverse()) });
