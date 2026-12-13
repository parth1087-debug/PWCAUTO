/* Geometry for the 3D twins: vectors, colours and mesh builders. Faces carry the asset they belong to (a), the view
   they belong to (u) and optional flags: cut (removed on the near side in cutaway), heat (V, s, z) => °C for the
   thermal and cutaway colours, glow (self-lit), two (both sides drawn), onlyCut (only drawn in cutaway). */

/* ---------------- vectors ---------------- */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, f) => a + (b - a) * f;
export const frac = x => x - Math.floor(x);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const cen = ps => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
/** Newell normal of a polygon (right-hand rule). */
export function newell(ps) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < ps.length; i++) { const a = ps[i], b = ps[(i + 1) % ps.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return norm([x, y, z]);
}
/** Piecewise-linear lookup: pts [[x, y], ...] sorted by x. */
export const pw = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };

/* ---------------- colours ---------------- */
export const C = {
  steel: [158, 166, 176], dark: [104, 111, 121], panel: [112, 128, 148], brick: [150, 92, 70], struct: [184, 190, 197], graphite: [66, 68, 74], rust: [146, 104, 76],
  concrete: [170, 170, 164], rail: [92, 86, 80], yellow: [196, 168, 92], copper: [184, 115, 51], machine: [205, 170, 60], white: [214, 218, 222], cream: [222, 214, 196],
  green: [92, 140, 110], blue: [72, 110, 168], navy: [44, 62, 98], orange: [214, 120, 58], red: [176, 72, 66], teal: [70, 140, 150], glass: [150, 190, 210], pvc: [120, 124, 132],
  cpvc: [208, 190, 150], water: [90, 150, 200], solar: [38, 58, 96], grass: [120, 150, 110], black: [46, 48, 52], wood: [160, 120, 80], tan: [196, 170, 130], coal: [58, 58, 60], ash: [170, 166, 158],
};
export const HOT = [[0, [24, 10, 70]], [0.3, [120, 20, 140]], [0.55, [220, 60, 60]], [0.8, [250, 160, 30]], [1, [255, 245, 200]]];
/** Ironbow colour (0…1) as [r, g, b]. */
export const iron = t0 => { const t = clamp(t0, 0, 1); let i = 0; while (i < HOT.length - 2 && t > HOT[i + 1][0]) i++; const [a0, a] = HOT[i], [b0, b] = HOT[i + 1]; const k = (t - a0) / (b0 - a0); return a.map((v, j) => v + (b[j] - v) * k); };
export const rgb = (c, k = 1) => `rgb(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))})`;
export const mixc = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
export const LIGHT = norm([-0.35, -0.55, 0.76]);

/* ---------------- mesh builders ---------------- */
/** Push one face, oriented so its normal points away from ref (outward). */
export function face(out, pts, o, ref, extra) {
  let p = pts; let n = newell(p); const c = cen(p);
  if (ref && dot(n, sub(c, ref)) < 0) { p = [...p].reverse(); n = mul(n, -1); }
  out.push({ p, n, c, col: o.col || C.steel, a: o.a, u: o.u, cut: o.cut, two: o.two, glow: o.glow, onlyCut: o.onlyCut, heat: o.heat, bias: o.bias, plain: o.plain, shell: o.shell, ...extra });
}
/** Basis perpendicular to an axis. */
export const basis = ax => { const u = norm(cross(ax, Math.abs(ax[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return [u, cross(ax, u)]; };
/** Surface of revolution: profile [[r, z], ...] around axis ax from origin o. heat(V, s, z) gets s = 0…1 along the profile. */
export function lathe(out, { o, ax = [0, 0, 1], prof, seg = 20, cap0, cap1, rot = 0, stripe, stripeCol, ...opt }) {
  const axn = norm(ax); const [u, v] = basis(axn);
  const P = (r, z, j) => { const th = rot + (j / seg) * Math.PI * 2; return add(add(o, mul(axn, z)), add(mul(u, r * Math.cos(th)), mul(v, r * Math.sin(th)))); };
  const z0 = prof[0][1], z1 = prof[prof.length - 1][1];
  for (let i = 0; i < prof.length - 1; i++) {
    const [ra, za] = prof[i], [rb, zb] = prof[i + 1]; const zm = (za + zb) / 2; const s = (zm - z0) / ((z1 - z0) || 1);
    for (let j = 0; j < seg; j++) {
      const pts = ra < 1e-6 ? [P(ra, za, j), P(rb, zb, j + 1), P(rb, zb, j)] : rb < 1e-6 ? [P(ra, za, j), P(ra, za, j + 1), P(rb, zb, j)] : [P(ra, za, j), P(ra, za, j + 1), P(rb, zb, j + 1), P(rb, zb, j)];
      const dark = stripe && j % stripe === 0;
      face(out, pts, { ...opt, col: dark ? (stripeCol || mixc(opt.col || C.steel, [40, 40, 44], 0.35)) : opt.col, heat: opt.heat && (V => opt.heat(V, s, zm)) }, add(o, mul(axn, zm)), { s });
    }
  }
  const cap = (r, z, sgn) => { if (r < 1e-6) return; const pts = Array.from({ length: seg }, (_, j) => P(r, z, j)); face(out, pts, { ...opt, heat: opt.heat && (V => opt.heat(V, sgn < 0 ? 0 : 1, z)) }, add(o, mul(axn, z - sgn)), { s: sgn < 0 ? 0 : 1 }); };
  if (cap0) cap(prof[0][0], z0, -1);
  if (cap1) cap(prof[prof.length - 1][0], z1, 1);
}
/** Plain cylinder from point a to point b. */
export const cyl = (out, a, b, r, opt = {}, seg = 14) => { const d = sub(b, a); lathe(out, { o: a, ax: d, prof: [[r, 0], [r, Math.hypot(...d)]], cap0: true, cap1: true, seg, ...opt }); };
/** Box standing on c = [x, y, z0] with size s = [w, d, h]; rot turns it about z. skip: face indices to leave out. */
export function box(out, { c, s, rot = 0, skip, ...opt }) {
  const [w, d, h] = [s[0] / 2, s[1] / 2, s[2]]; const cs = Math.cos(rot), sn = Math.sin(rot);
  const Q = (x, y, z) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, c[2] + z];
  const v = [Q(-w, -d, 0), Q(w, -d, 0), Q(w, d, 0), Q(-w, d, 0), Q(-w, -d, h), Q(w, -d, h), Q(w, d, h), Q(-w, d, h)];
  const ref = Q(0, 0, h / 2);
  [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].forEach((f, i) => { if (!skip || !skip.includes(i)) face(out, f.map(k => v[k]), opt, ref); });
}
/** Pipe or duct along a path, as short cylinders. */
export function tube(out, { path, r, seg = 8, ...opt }) {
  for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1]; const d = sub(b, a); const L = Math.hypot(...d); if (L < 1e-6) continue; lathe(out, { o: a, ax: d, prof: [[r, -r * 0.15], [r, L + r * 0.15]], seg, ...opt }); }
}
/** Flat round plate facing ax (both sides drawn). */
export const disc = (out, o, r, seg, opt, ax = [0, 0, 1]) => { const [u, v] = basis(norm(ax)); face(out, Array.from({ length: seg }, (_, j) => { const th = j / seg * Math.PI * 2; return add(o, add(mul(u, r * Math.cos(th)), mul(v, r * Math.sin(th)))); }), { two: true, ...opt }); };
/** Flat quad, both sides drawn. */
export const quad = (out, pts, opt) => face(out, pts, { two: true, ...opt });
/** Lines: thin parts drawn as strokes (rails, frames, arms, conveyors). opt: a, u, flow, glow, frame, dash. */
export const mkLine = L => (pts, w, col, o = {}) => L.push({ pts, w, col, ...o });

/** Build parts in local coordinates, then place them at `at` turned by rot about z (and optionally scaled). */
export function place(F, L, { at = [0, 0, 0], rot = 0, sc = 1 }, build) {
  const f = [], l = [];
  build(f, l);
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const T = p => [at[0] + sc * (p[0] * cs - p[1] * sn), at[1] + sc * (p[0] * sn + p[1] * cs), at[2] + sc * p[2]];
  const R = n => [n[0] * cs - n[1] * sn, n[0] * sn + n[1] * cs, n[2]];
  for (const x of f) F.push({ ...x, p: x.p.map(T), c: T(x.c), n: R(x.n) });
  for (const x of l) L.push({ ...x, pts: x.pts.map(T), w: x.w * sc });
}
/** Turn a local point the same way place() does. */
export const at3 = ({ at = [0, 0, 0], rot = 0, sc = 1 }, p) => { const cs = Math.cos(rot), sn = Math.sin(rot); return [at[0] + sc * (p[0] * cs - p[1] * sn), at[1] + sc * (p[0] * sn + p[1] * cs), at[2] + sc * p[2]]; };
