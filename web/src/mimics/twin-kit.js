/* Equipment models for the 3D twins. Each builder takes (F, L, opts) and adds faces and lines in plant coordinates.
   Common opts: at [x, y, z] and rot (radians about z) place the unit; a binds it to its asset; u to a view.
   Units are built along +x with their front (operator side) towards -y. Moving parts have a separate *Dyn builder
   called each frame with t (s) and V (live values: V.r(asset, tag, default), V.st(asset)). */
import { C, add, mul, lerp, frac, clamp, pw, mixc, lathe, box, tube, cyl, disc, quad, mkLine, place, at3 } from './twin-geo.js';

const P = (o, f) => (F, L) => place(F, L, o, f);
const ring = (F, o, ax, r0, r1, w, opt, seg = 16) => lathe(F, { o, ax, prof: [[r1, -w / 2], [r1, w / 2]], seg, cap0: true, cap1: true, ...opt });
const legs = (Lf, x0, x1, y0, y1, z, col, opt) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => Lf([[x, y, 0], [x, y, z]], 0.12, col, opt));

/* ================= utilities ================= */
/** Building frame (portal columns and roof trusses) as thin lines. */
export function shed(F, L, { x0, y0, x1, y1, h = 9, ridge = 2, bay = 8, u, col = C.struct, crane }) {
  const ln = mkLine(L); const o = { u, frame: true }; const ym = (y0 + y1) / 2;
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / bay))) {
    [y0, y1].forEach(y => ln([[x, y, 0], [x, y, h]], 0.22, col, o));
    ln([[x, y0, h], [x, ym, h + ridge], [x, y1, h]], 0.18, col, o);
  }
  [y0, y1].forEach(y => ln([[x0, y, h], [x1, y, h]], 0.18, col, o));
  ln([[x0, ym, h + ridge], [x1, ym, h + ridge]], 0.18, col, o);
  if (crane) [y0 + 0.8, y1 - 0.8].forEach(y => ln([[x0, y, h - 1.4], [x1, y, h - 1.4]], 0.3, C.yellow, o));
}
/** Floor slab or bund. */
export const slab = (F, { c, s, col = C.concrete, u }) => box(F, { c, s, col, u });
/** Vertical tank or silo. cone: conical bottom height; legs: on a frame. */
export function tank(F, L, { at, r = 1.5, h = 5, cone = 0, roof = 0.4, col = C.white, a, u, legsH = 0, heat, cut, stripe, seg = 18 }) {
  const z0 = legsH; const prof = [];
  if (cone) prof.push([0.15, z0], [r, z0 + cone]); else prof.push([r, z0]);
  prof.push([r, z0 + cone + h]); if (roof) prof.push([r * 0.5, z0 + cone + h + roof], [0.2, z0 + cone + h + roof * 1.3]);
  lathe(F, { o: at, prof, seg, cap0: !cone, cap1: !roof, col, a, u, heat, cut, stripe });
  if (legsH) for (let k = 0; k < 4; k++) { const th = k * Math.PI / 2 + Math.PI / 4; mkLine(L)([add(at, [r * 0.85 * Math.cos(th), r * 0.85 * Math.sin(th), 0]), add(at, [r * 0.85 * Math.cos(th), r * 0.85 * Math.sin(th), z0 + cone + 0.4])], 0.16, C.dark, { a, u }); }
}
/** Electric motor along an axis, with fins and a base. */
export function motor(F, L, { at, ax = [1, 0, 0], len = 1.2, r = 0.4, a, u, col = C.blue }) {
  lathe(F, { o: at, ax, prof: [[r * 0.6, -0.05], [r, 0.08], [r, len], [r * 0.5, len + 0.12]], seg: 14, cap0: true, cap1: true, stripe: 2, col, a, u });
  box(F, { c: [at[0] + ax[0] * len / 2, at[1] + ax[1] * len / 2, 0], s: [Math.abs(ax[0]) * len + 0.3 + Math.abs(ax[1]) * r * 2, Math.abs(ax[1]) * len + 0.3 + Math.abs(ax[0]) * r * 2, Math.max(0.05, at[2] - r)], col: C.dark, a, u });
}
/** Centrifugal pump with motor (along +x). */
export function pump(F, L, { at, rot = 0, a, u, col = C.blue, s = 1 }) {
  place(F, L, { at, rot, sc: s }, (f, l) => {
    box(f, { c: [0.6, 0, 0], s: [1.9, 0.6, 0.18], col: C.dark, a, u });
    lathe(f, { o: [0.1, 0, 0.45], ax: [0, 1, 0], prof: [[0.32, -0.15], [0.32, 0.15]], cap0: true, cap1: true, seg: 14, col: C.steel, a, u });
    motor(f, l, { at: [0.5, 0, 0.45], ax: [1, 0, 0], len: 0.9, r: 0.27, a, u, col });
  });
}
/** Water-cooled screw chiller (shell-and-tube evaporator and condenser, two compressors, panel). */
export function chiller(F, L, { at, rot = 0, a, u, s = 1 }) {
  place(F, L, { at, rot, sc: s }, (f, l) => {
    box(f, { c: [2.5, 0, 0], s: [5.4, 2, 0.25], col: C.dark, a, u });
    cyl(f, [0, -0.5, 0.75], [5, -0.5, 0.75], 0.5, { col: C.steel, a, u, heat: V => V.r(a, 'supply_temp', V.r(a, 'supply', 7)) });
    cyl(f, [0, 0.55, 0.8], [5, 0.55, 0.8], 0.55, { col: C.teal, a, u, heat: () => 34 });
    [1.4, 3.4].forEach(x => { box(f, { c: [x, 0, 1.35], s: [1.2, 0.9, 0.9], col: C.blue, a, u }); cyl(f, [x - 0.4, 0, 2.25], [x + 0.4, 0, 2.25], 0.22, { col: C.dark, a, u }); });
    box(f, { c: [5.2, -0.95, 0.25], s: [0.6, 0.4, 1.8], col: C.white, a, u });
    [[0.1, -0.5], [0.1, 0.55]].forEach(([x, y], i) => cyl(f, [x - 0.6, y, 0.75 + (i ? 0.05 : 0)], [x, y, 0.75 + (i ? 0.05 : 0)], 0.18, { col: i ? C.water : [80, 170, 210], a, u }));
  });
}
/** Packaged screw compressor with receiver and dryer. */
export function compressor(F, L, { at, rot = 0, a, u, s = 1 }) {
  place(F, L, { at, rot, sc: s }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [2.6, 1.5, 1.9], col: C.green, a, u });
    box(f, { c: [-0.4, -0.76, 0.3], s: [1.2, 0.02, 1.0], col: C.dark, a, u });
    lathe(f, { o: [0.6, 0, 1.9], prof: [[0.5, 0], [0.5, 0.18]], cap1: true, seg: 14, col: C.dark, a, u });
    tank(f, l, { at: [2.3, 0.2, 0], r: 0.55, h: 2.2, roof: 0.35, col: C.white, a, u });
    box(f, { c: [2.3, -1.2, 0], s: [0.8, 0.7, 1.4], col: C.steel, a, u });
    tube(f, { path: [[1.3, 0.2, 1.5], [1.75, 0.2, 1.5]], r: 0.08, seg: 6, col: C.steel, a, u });
  });
}
/** Oil-filled transformer with radiators, bushings and conservator. */
export function transformer(F, L, { at, rot = 0, a, u, s = 1, col = [120, 134, 120] }) {
  place(F, L, { at, rot, sc: s }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [2.6, 1.6, 0.25], col: C.dark, a, u });
    box(f, { c: [0, 0, 0.25], s: [2.2, 1.3, 2.2], col, a, u, heat: V => V.r(a, 'oil_temp', 55) });
    for (let k = 0; k < 6; k++) { const x = -1.0 + k * 0.4; [-0.95, 0.95].forEach(y => box(f, { c: [x, y, 0.4], s: [0.06, 0.6, 1.8], col: mixc(col, [0, 0, 0], 0.1), a, u })); }
    [-0.6, 0, 0.6].forEach(x => { cyl(f, [x, -0.3, 2.45], [x, -0.3, 3.2], 0.09, { col: [200, 170, 140], a, u }, 8); cyl(f, [x, 0.35, 2.45], [x, 0.35, 2.9], 0.07, { col: [200, 170, 140], a, u }, 8); });
    cyl(f, [-0.9, 0.5, 2.9], [0.4, 0.5, 2.9], 0.25, { col, a, u });
    mkLine(l)([[-0.6, 0.5, 2.6], [-0.6, 0.5, 2.45]], 0.08, C.dark, { a, u });
  });
}
/** Row of switchgear panels. */
export function switchgear(F, L, { at, rot = 0, n = 6, a, u, col = [190, 196, 200] }) {
  place(F, L, { at, rot }, (f, l) => {
    for (let i = 0; i < n; i++) { box(f, { c: [i * 0.82, 0, 0], s: [0.78, 1.1, 2.3], col, a, u }); quad(f, [[i * 0.82 - 0.25, -0.56, 1.5], [i * 0.82 + 0.25, -0.56, 1.5], [i * 0.82 + 0.25, -0.56, 2.0], [i * 0.82 - 0.25, -0.56, 2.0]], { col: C.dark, a, u }); }
  });
}
/** Diesel generator set in an acoustic enclosure with exhaust. */
export function dgSet(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [5.5, 2.2, 0.3], col: C.dark, a, u });
    box(f, { c: [0, 0, 0.3], s: [5.2, 2, 2.3], col: [214, 186, 70], a, u, heat: V => 70 + V.r(a, 'load', 50) });
    cyl(f, [1.8, 0.4, 2.6], [1.8, 0.4, 4.4], 0.18, { col: C.dark, a, u, heat: () => 380 }, 8);
    for (let k = 0; k < 6; k++) mkLine(l)([[-2.4 + k * 0.25, -1.01, 0.7], [-2.4 + k * 0.25, -1.01, 2.3]], 0.05, C.dark, { a, u });
  });
}
/** Cooling tower cells (counter-flow, induced draft). */
export function coolingTower(F, L, { at, rot = 0, cells = 2, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [cells * 2.2 - 2.2, 0, 0], s: [cells * 4.4, 4.4, 0.8], col: C.concrete, a, u });
    for (let i = 0; i < cells; i++) {
      const x = i * 4.4;
      box(f, { c: [x, 0, 0.8], s: [4.2, 4.2, 3.6], col: [140, 160, 170], a, u });
      for (let k = 0; k < 7; k++) mkLine(l)([[x - 2.05, -2.11, 1.0 + k * 0.42], [x + 2.05, -2.11, 1.0 + k * 0.42]], 0.05, C.dark, { a, u });
      lathe(f, { o: [x, 0, 4.4], prof: [[1.7, 0], [1.75, 1.2]], seg: 18, col: [150, 170, 180], a, u, two: true });
    }
  });
}
export function coolingTowerDyn(F, L, t, { at, rot = 0, cells = 2, a, u, rpm = 3 }) {
  place(F, L, { at, rot }, (f) => { for (let i = 0; i < cells; i++) for (let b = 0; b < 4; b++) { const th = t * rpm + b * Math.PI / 2; const x = i * 4.4; quad(f, [[x, 0, 5.3], [x + 1.6 * Math.cos(th - 0.12), 1.6 * Math.sin(th - 0.12), 5.3], [x + 1.6 * Math.cos(th + 0.12), 1.6 * Math.sin(th + 0.12), 5.3]], { col: C.dark, a, u }); } });
}
/** Pipe rack from a to b (posts and a beam), with pipes laid on it. */
export function pipeRack(F, L, { from, to, h = 4.5, pipes = [[0.18, C.water]], u, a }) {
  const ln = mkLine(L); const d = [to[0] - from[0], to[1] - from[1], 0]; const len = Math.hypot(d[0], d[1]); const n = Math.max(1, Math.round(len / 6));
  const px = -d[1] / len, py = d[0] / len;
  for (let i = 0; i <= n; i++) { const p = [from[0] + d[0] * i / n, from[1] + d[1] * i / n, 0]; [-0.6, 0.6].forEach(o => ln([[p[0] + px * o, p[1] + py * o, 0], [p[0] + px * o, p[1] + py * o, h]], 0.14, C.struct, { u, frame: true })); ln([[p[0] - px * 0.7, p[1] - py * 0.7, h], [p[0] + px * 0.7, p[1] + py * 0.7, h]], 0.14, C.struct, { u, frame: true }); }
  pipes.forEach(([r, col, flow], i) => { const o = -0.4 + i * (0.8 / Math.max(1, pipes.length - 1)); ln([[from[0] + px * o, from[1] + py * o, h + r + 0.05], [to[0] + px * o, to[1] + py * o, h + r + 0.05]], r * 2, col, { u, a, flow }); });
}
/** Conveyor belt between two points (flat belt on a frame). */
export function conveyor(F, L, { from, to, w = 0.8, a, u, col = C.dark, legsTo = true, flow }) {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]; const len = Math.hypot(d[0], d[1]); const px = -d[1] / len * w / 2, py = d[0] / len * w / 2;
  quad(F, [[from[0] + px, from[1] + py, from[2]], [to[0] + px, to[1] + py, to[2]], [to[0] - px, to[1] - py, to[2]], [from[0] - px, from[1] - py, from[2]]], { col, a, u });
  const ln = mkLine(L); [1, -1].forEach(sg => ln([[from[0] + px * sg * 1.1, from[1] + py * sg * 1.1, from[2] - 0.05], [to[0] + px * sg * 1.1, to[1] + py * sg * 1.1, to[2] - 0.05]], 0.12, C.struct, { a, u }));
  if (legsTo) { const n = Math.max(1, Math.round(len / 3)); for (let i = 0; i <= n; i++) { const p = [from[0] + d[0] * i / n, from[1] + d[1] * i / n, from[2] + d[2] * i / n]; if (p[2] > 2.5) { if (i % 2 === 0 || i === n) box(F, { c: [p[0], p[1], 0], s: [0.4, 0.4, p[2] - 0.05], col: [150, 158, 168], a, u }); } else if (p[2] > 0.3) ln([[p[0], p[1], 0], [p[0], p[1], p[2] - 0.05]], 0.1, C.struct, { a, u }); } }
  if (flow) ln([[from[0], from[1], from[2] + 0.04], [to[0], to[1], to[2] + 0.04]], w * 0.4, col, { a, u, flow });
}
/** Control panel or MCC cabinet. */
export const cabinet = (F, { at, rot = 0, s = [1.2, 0.5, 2], col = [200, 204, 208], a, u }) => box(F, { c: at, s, rot, col, a, u });
/** Stack light (red/amber/green) on top of a machine, drawn as marks by the board. */
export const stackLight = (p, st) => [{ p: add(p, [0, 0, 0.42]), kind: 'led', r: 0.11, col: st === 'bad' ? '#e5484d' : '#5b2b2b' }, { p: add(p, [0, 0, 0.26]), kind: 'led', r: 0.11, col: st === 'warn' ? '#f5a524' : '#5b4a22' }, { p: add(p, [0, 0, 0.1]), kind: 'led', r: 0.11, col: st === 'good' ? '#30a46c' : '#22452f' }];

/* ================= vision ================= */
/** Industrial camera at p looking at target, with its field of view drawn as dashed lines. */
export function camera(F, L, { p, look, a, u, fov = 0.5, aspect = 0.75, frustum = true, col = C.dark, size = 1 }) {
  const d = [look[0] - p[0], look[1] - p[1], look[2] - p[2]]; const len = Math.hypot(...d); const dn = d.map(v => v / len);
  cyl(F, add(p, mul(dn, -0.35 * size)), add(p, mul(dn, 0.25 * size)), 0.16 * size, { col, a, u }, 10);
  cyl(F, add(p, mul(dn, 0.25 * size)), add(p, mul(dn, 0.38 * size)), 0.1 * size, { col: [30, 30, 34], a, u }, 10);
  if (!frustum) return;
  const up = Math.abs(dn[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
  const rx = [dn[1] * up[2] - dn[2] * up[1], dn[2] * up[0] - dn[0] * up[2], dn[0] * up[1] - dn[1] * up[0]]; const rl = Math.hypot(...rx); const r = rx.map(v => v / rl);
  const uu = [r[1] * dn[2] - r[2] * dn[1], r[2] * dn[0] - r[0] * dn[2], r[0] * dn[1] - r[1] * dn[0]];
  const hw = Math.tan(fov / 2) * len, hh = hw * aspect;
  const cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => add(look, add(mul(r, hw * i), mul(uu, hh * j))));
  const ln = mkLine(L);
  cs.forEach(q => ln([p, q], 0.04, [80, 150, 230], { a, u, dash: true, op: 0.7 }));
  ln([...cs, cs[0]], 0.05, [80, 150, 230], { a, u, op: 0.85 });
  quad(F, cs, { col: [120, 180, 240], a, u, glow: true, bias: -0.05 });
}
/** CCTV dome or bullet camera on a pole. */
export function cctv(F, L, { at, look, a, u, h = 6, fov = 0.9, range }) {
  mkLine(L)([at, add(at, [0, 0, h])], 0.18, C.dark, { a, u });
  camera(F, L, { p: add(at, [0, 0, h + 0.2]), look, a, u, fov, aspect: 0.6, size: 1.3 });
}

/* ================= plastics: Prince Pipes ================= */
/** PVC pipe extrusion line along +x: doser, drive, gearbox, twin-screw barrel, die, vacuum tank, spray tanks, wall gauge, haul-off, cutter, belling table. */
export function extrusionLine(F, L, { at, rot = 0, ids, u, pipeR = 0.16, pipeCol = C.pvc, twin = false, len = 44 }) {
  const { ext, drv, vac, ho, utg } = ids;
  place(F, L, { at, rot }, (f, l) => {
    const ln = mkLine(l); const zc = 1.25;
    /* doser and hopper on a frame */
    lathe(f, { o: [2.9, 0, 3.0], prof: [[0.12, 0], [0.9, 1.0], [0.9, 1.9], [0.3, 2.2]], cap1: true, seg: 16, col: C.white, a: ext, u });
    legs(ln, 2.2, 3.6, -0.7, 0.7, 3.0, C.struct, { a: ext, u });
    tube(f, { path: [[2.9, 0, 3.0], [2.9, 0, zc + 0.35]], r: 0.12, seg: 6, col: C.steel, a: ext, u });
    tube(f, { path: [[2.9, 0, 5.2], [2.9, 0, 7.4], [-6, 0, 7.4]], r: 0.1, seg: 6, col: C.steel, a: ext, u });
    /* drive motor and gearbox */
    motor(f, l, { at: [-1.4, 0, zc], ax: [1, 0, 0], len: 1.9, r: 0.58, a: drv || ext, u, col: C.blue });
    box(f, { c: [1.3, 0, 0.1], s: [1.3, 1.5, 1.9], col: C.machine, a: ext, u });
    box(f, { c: [4.9, 0, 0], s: [6.3, 1.1, zc - 0.35], col: C.panel, a: ext, u });
    /* barrel with heater bands, hot in thermal and cutaway */
    const bh = (V, x) => pw([[0, 150], [0.3, 172], [0.6, 186], [1, V.r(ext, 'barrel_z4', 185)]], x);
    lathe(f, { o: [2.0, 0, zc], ax: [1, 0, 0], prof: [[0.3, 0], [0.3, 6.0]], seg: 14, col: C.steel, a: ext, u, cut: true, heat: (V, s) => bh(V, s) });
    for (let k = 0; k < 6; k++) ring(f, [2.5 + k * 0.92, 0, zc], [1, 0, 0], 0.3, 0.42, 0.5, { col: [180, 110, 90], a: ext, u, heat: V => bh(V, k / 5) });
    /* die head and adaptor */
    lathe(f, { o: [8.0, 0, zc], ax: [1, 0, 0], prof: [[0.3, 0], [0.62, 0.35], [0.62, 1.5], [pipeR + 0.1, 1.9]], seg: 16, cap0: true, col: C.steel, a: ext, u, heat: V => V.r(ext, 'barrel_z4', 185) + 5 });
    box(f, { c: [4.2, -1.6, 0], s: [2.4, 0.6, 2.1], col: [205, 208, 212], a: ext, u });
    quad(f, [[3.6, -1.91, 1.2], [4.8, -1.91, 1.2], [4.8, -1.91, 1.9], [3.6, -1.91, 1.9]], { col: [40, 70, 110], a: ext, u });
    /* vacuum calibration tank and spray cooling tanks */
    const tanks = [[10.5, 16.5, vac, 1.3], [17.2, 23.6, vac, 1.15], [24.2, 30.6, vac, 1.15]];
    tanks.forEach(([x0, x1, a, h], i) => {
      box(f, { c: [(x0 + x1) / 2, 0, 0.55], s: [x1 - x0, 1.25, h], col: i === 0 ? [176, 186, 196] : [168, 176, 186], a, u, cut: true, heat: V => V.r(vac, 'water_temp', 22) });
      for (let k = 0; k < 3; k++) quad(f, [[x0 + 0.4 + k * (x1 - x0 - 0.8) / 3, -0.63, 0.85], [x0 + (k + 1) * (x1 - x0 - 0.8) / 3, -0.63, 0.85], [x0 + (k + 1) * (x1 - x0 - 0.8) / 3, -0.63, 0.5 + h - 0.15], [x0 + 0.4 + k * (x1 - x0 - 0.8) / 3, -0.63, 0.5 + h - 0.15]], { col: C.glass, a, u });
      legs(ln, x0 + 0.3, x1 - 0.3, -0.5, 0.5, 0.55, C.struct, { a, u });
      pump(f, l, { at: [x0 + 1.2, 1.2, 0], rot: 0, a, u, s: 0.7 });
    });
    lathe(f, { o: [11.5, 0.9, 2.0], prof: [[0.35, 0], [0.35, 1.0]], cap0: true, cap1: true, seg: 12, col: C.white, a: vac, u });
    /* ultrasonic wall gauge: ring around the pipe */
    ring(f, [31.4, 0, zc], [1, 0, 0], pipeR + 0.25, pipeR + 0.55, 0.45, { col: C.orange, a: utg, u });
    box(f, { c: [31.4, -0.9, 0], s: [0.7, 0.6, 1.4], col: C.white, a: utg, u });
    box(f, { c: [31.4, 0, 0], s: [0.5, 0.5, zc - pipeR - 0.55], col: C.dark, a: utg, u });
    /* haul-off with caterpillar tracks, cutter */
    box(f, { c: [34, 0, 0], s: [3.6, 1.6, 0.55], col: C.dark, a: ho, u });
    box(f, { c: [34, 0, 0.55], s: [3.6, 1.6, 0.45], col: C.green, a: ho, u });
    box(f, { c: [34, 0, zc + pipeR + 0.05], s: [3.2, 1.2, 0.5], col: C.dark, a: ho, u });
    box(f, { c: [34, 0, zc + pipeR + 0.55], s: [3.6, 1.6, 0.9], col: C.green, a: ho, u });
    box(f, { c: [37.6, 0, 0], s: [2.2, 1.8, 2.4], col: C.white, a: ho, u });
    quad(f, [[36.8, -0.91, 1.0], [38.4, -0.91, 1.0], [38.4, -0.91, 2.0], [36.8, -0.91, 2.0]], { col: C.glass, a: ho, u });
    /* belling and tipping table */
    box(f, { c: [len - 1.5, 0, 0], s: [2.4, 2.4, 2.0], col: C.machine, a: ho, u });
    for (let k = 0; k <= 4; k++) ln([[39.5 + k * (len - 42.7) / 4, -1.2, 0], [39.5 + k * (len - 42.7) / 4, -1.2, 0.9], [39.5 + k * (len - 42.7) / 4, 1.2, 0.9], [39.5 + k * (len - 42.7) / 4, 1.2, 0]], 0.12, C.struct, { a: ho, u });
    ln([[39.4, -1.2, 0.95], [len - 2.8, -1.2, 0.95]], 0.14, C.struct, { a: ho, u }); ln([[39.4, 1.2, 0.95], [len - 2.8, 1.2, 0.95]], 0.14, C.struct, { a: ho, u });
    /* finished pipes in the rack beside the table */
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5 - r; k++) cyl(f, [39.6, -2.4 - k * pipeR * 2.1 - r * pipeR, 0.25 + pipeR + r * pipeR * 1.8], [len - 3, -2.4 - k * pipeR * 2.1 - r * pipeR, 0.25 + pipeR + r * pipeR * 1.8], pipeR, { col: pipeCol, a: ho, u }, 8);
    ln([[39.4, -2.2, 0.2], [39.4, -4, 0.2]], 0.16, C.wood, { a: ho, u }); ln([[len - 3.2, -2.2, 0.2], [len - 3.2, -4, 0.2]], 0.16, C.wood, { a: ho, u });
    if (twin) ln([[9.9, 0.45, zc], [36.6, 0.45, zc]], pipeR * 2, pipeCol, { u });
  });
}
/** Moving parts of an extrusion line: the pipe with print marks travelling at line speed, the cut length on the table. */
export function extrusionLineDyn(F, L, t, V, { at, rot = 0, ids, u, pipeR = 0.16, pipeCol = C.pvc, len = 44, motion }) {
  const { ho } = ids; const zc = 1.25;
  const speed = V.r(ho, 'line_speed', 2.4); const v = motion ? speed / 60 * 4 : 0; // shown 4x faster
  place(F, L, { at, rot }, (f, l) => {
    const ln = mkLine(l);
    cyl(f, [9.9, 0, zc], [36.6, 0, zc], pipeR, { col: pipeCol }, 10);
    const off = frac(t * v / 1.5) * 1.5;
    for (let x = 31.9 + off; x < 36.5; x += 1.5) ln([[x, -pipeR - 0.01, zc + 0.03], [x + 0.6, -pipeR - 0.01, zc + 0.03]], 0.04, [40, 44, 60]);
    const cyc = 14; const p = motion ? frac(t / cyc) : 0.6; const piece = clamp(p * 1.4, 0, 1);
    const x0 = 36.6 + piece * (len - 42.5); cyl(f, [Math.max(38.8, x0), 0, zc - 0.1], [Math.max(38.8, x0) + (len - 42.8) * Math.min(1, 0.2 + piece), 0, zc - 0.1], pipeR, { col: pipeCol, a: ho, u }, 10);
  });
}
/** PVC compounding: hot mixer over a cooler mixer on a mezzanine, with resin and additive silos. */
export function cpdSet(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    const ln = mkLine(l);
    box(f, { c: [0, 0, 4.2], s: [6, 4.4, 0.3], col: C.concrete, a, u });
    legs(ln, -2.8, 2.8, -2.0, 2.0, 4.2, C.struct, { a, u });
    ln([[-3, -2.2, 5.5], [3, -2.2, 5.5]], 0.08, C.yellow, { a, u });
    /* hot mixer on the mezzanine */
    lathe(f, { o: [-1, 0, 4.5], prof: [[0.9, 0], [1.05, 0.3], [1.05, 1.8], [0.7, 2.2]], cap0: true, cap1: true, seg: 18, col: C.white, a, u, cut: true, heat: V => V.r(a, 'hot_temp', 118) });
    lathe(f, { o: [-1, -1.7, 4.5], prof: [[0.45, 0], [0.45, 1.3]], cap0: true, cap1: true, seg: 12, col: C.blue, a, u });
    /* cooler mixer below */
    lathe(f, { o: [0.8, 0, 0.6], prof: [[1.5, 0], [1.6, 0.4], [1.6, 1.8], [1.2, 2.2]], cap0: true, cap1: true, seg: 18, col: [196, 204, 210], a, u, cut: true, heat: V => V.r(a, 'cool_temp', 42) });
    legs(ln, -0.4, 2.0, -1.2, 1.2, 0.6, C.struct, { a, u });
    tube(f, { path: [[-1, 0.9, 4.5], [0.4, 0.9, 3.0], [0.6, 0.6, 2.8]], r: 0.2, seg: 8, col: C.steel, a, u });
    motor(f, l, { at: [2.6, 0, 1.3], ax: [1, 0, 0], len: 1.1, r: 0.4, a, u, col: C.blue });
    /* weighing hopper above the hot mixer */
    lathe(f, { o: [-1, 0, 7.2], prof: [[0.1, 0], [0.7, 0.7], [0.7, 1.4]], cap1: true, seg: 14, col: C.steel, a, u });
    tube(f, { path: [[-1, 0, 7.2], [-1, 0, 6.7]], r: 0.1, seg: 6, col: C.steel, a, u });
  });
}
/** Injection moulding machine along +x: injection unit, clamp with tie bars and mould, guard, panel, sprue picker. */
export function imm(F, L, { at, rot = 0, a, u, size = 1, col = [214, 218, 222], accent = C.blue }) {
  place(F, L, { at, rot, sc: size }, (f, l) => {
    const ln = mkLine(l);
    box(f, { c: [0, 0, 0], s: [8.4, 1.6, 0.95], col: accent, a, u });
    box(f, { c: [-2.6, 0, 0.95], s: [3.2, 1.3, 0.3], col: C.dark, a, u });
    /* injection unit: barrel with heater bands, hopper, hydraulic motor */
    cyl(f, [-3.9, 0, 1.75], [-0.9, 0, 1.75], 0.2, { col: C.steel, a, u, heat: () => 205 }, 12);
    for (let k = 0; k < 4; k++) ring(f, [-3.5 + k * 0.7, 0, 1.75], [1, 0, 0], 0.2, 0.3, 0.4, { col: [180, 110, 90], a, u, heat: () => 200 }, 12);
    box(f, { c: [-4.6, 0, 1.25], s: [1.0, 1.0, 1.0], col, a, u });
    lathe(f, { o: [-3.6, 0, 2.05], prof: [[0.1, 0], [0.45, 0.5], [0.45, 1.1]], cap1: true, seg: 12, col: C.white, a, u });
    /* clamp: stationary and rear platens, tie bars */
    box(f, { c: [-0.6, 0, 0.95], s: [0.35, 1.5, 1.8], col, a, u });
    box(f, { c: [3.8, 0, 0.95], s: [0.4, 1.5, 1.8], col, a, u });
    [[-0.55, 1.25], [0.55, 1.25], [-0.55, 2.45], [0.55, 2.45]].forEach(([y, z]) => cyl(f, [-0.6, y, z], [3.8, y, z], 0.08, { col: C.steel, a, u }, 8));
    /* guard frame and top cover */
    [[-0.9, 4.2]].forEach(([x0, x1]) => { ln([[x0, -0.85, 0.95], [x0, -0.85, 3.0], [x1, -0.85, 3.0], [x1, -0.85, 0.95]], 0.07, C.yellow, { a, u }); ln([[x0, 0.85, 3.0], [x1, 0.85, 3.0]], 0.07, C.yellow, { a, u }); });
    quad(f, [[-0.3, -0.86, 1.2], [3.5, -0.86, 1.2], [3.5, -0.86, 2.8], [-0.3, -0.86, 2.8]], { col: [170, 205, 225], a, u, bias: 0.3 });
    /* control panel and stack light post */
    box(f, { c: [-1.6, -1.2, 0], s: [0.9, 0.5, 2.0], col: [196, 200, 206], a, u });
    quad(f, [[-1.95, -1.46, 1.3], [-1.25, -1.46, 1.3], [-1.25, -1.46, 1.85], [-1.95, -1.46, 1.85]], { col: [40, 70, 110], a, u });
    ln([[-1.6, -1.2, 2.0], [-1.6, -1.2, 2.6]], 0.05, C.dark, { a, u });
    /* sprue picker gantry */
    ln([[0.2, 0.7, 3.0], [0.2, 0.7, 4.1], [3.6, 0.7, 4.1]], 0.1, C.struct, { a, u });
    /* parts conveyor and bin at the end */
    box(f, { c: [5.6, 0, 0], s: [2.6, 0.8, 0.7], col: C.dark, a, u });
    box(f, { c: [7.3, 0, 0], s: [1.0, 1.0, 0.8], col: [80, 120, 170], a, u });
  });
}
/** Moving parts of an IMM: moving platen and mould halves on the cycle, picker arm. */
export function immDyn(F, L, t, V, { at, rot = 0, a, u, size = 1, col = [214, 218, 222], motion, mouldCol = C.copper }) {
  const cyc = clamp(V.r(a, 'cycle_time', 30), 10, 60) / 3; const p = motion ? frac(t / cyc) : 0.1;
  const open = p < 0.55 ? 0 : p < 0.7 ? (p - 0.55) / 0.15 : p < 0.85 ? 1 : 1 - (p - 0.85) / 0.15;
  place(F, L, { at, rot, sc: size }, (f, l) => {
    const xm = 1.3 + open * 1.1;
    box(f, { c: [-0.15, 0, 1.15], s: [0.55, 1.1, 1.4], col: mouldCol, a, u, heat: () => 60 });
    box(f, { c: [xm - 0.62, 0, 1.15], s: [0.55, 1.1, 1.4], col: mouldCol, a, u, heat: () => 55 });
    box(f, { c: [xm, 0, 0.95], s: [0.4, 1.5, 1.8], col, a, u });
    box(f, { c: [xm + 1.0, 0, 1.5], s: [1.6, 0.5, 0.5], col: C.dark, a, u });
    const ax = 0.6 + open * 0.9; const dz = open > 0.5 ? 2.2 : 3.2;
    mkLine(l)([[ax, 0.7, 4.1], [ax, 0.2, dz]], 0.07, C.dark, { a, u });
  });
}

/* ================= metal parts: LGB ================= */
/** CNC machine (hobber, lathe or VMC) in its enclosure, with door window, chip conveyor and control pendant. */
export function cnc(F, L, { at, rot = 0, a, u, w = 2.8, d = 2.2, h = 2.4, col = [214, 218, 222], accent = C.blue, kind = 'hob' }) {
  place(F, L, { at, rot }, (f, l) => {
    const ln = mkLine(l);
    box(f, { c: [0, 0, 0], s: [w, d, 0.4], col: C.dark, a, u });
    box(f, { c: [0, 0, 0.4], s: [w, d, h - 0.4], col, a, u });
    box(f, { c: [0, 0, h], s: [w, d, 0.12], col: accent, a, u });
    quad(f, [[-w * 0.35, -d / 2 - 0.01, 0.9], [w * 0.15, -d / 2 - 0.01, 0.9], [w * 0.15, -d / 2 - 0.01, h - 0.3], [-w * 0.35, -d / 2 - 0.01, h - 0.3]], { col: [110, 150, 175], a, u });
    ln([[-w * 0.35, -d / 2 - 0.02, 0.5], [w * 0.15, -d / 2 - 0.02, 0.5]], 0.05, accent, { a, u });
    box(f, { c: [w / 2 + 0.25, -d / 2 + 0.3, 0.9], s: [0.5, 0.15, 0.8], col: C.dark, a, u });
    quad(f, [[w / 2 + 0.05, -d / 2 + 0.22, 1.0], [w / 2 + 0.45, -d / 2 + 0.22, 1.0], [w / 2 + 0.45, -d / 2 + 0.22, 1.6], [w / 2 + 0.05, -d / 2 + 0.22, 1.6]], { col: [40, 80, 130], a, u });
    box(f, { c: [-w / 2 - 0.9, 0.2, 0], s: [1.8, 0.6, 0.7], col: C.dark, a, u });
    box(f, { c: [-w / 2 - 1.7, 0.2, 0], s: [0.6, 0.8, 0.9], col: [90, 96, 104], a, u });
    box(f, { c: [w / 2 + 0.35, d / 2 - 0.4, 0], s: [0.7, 0.8, 1.6], col: [196, 200, 206], a, u });
    if (kind === 'hob') { cyl(f, [-0.3, 0.3, h], [-0.3, 0.3, h + 0.5], 0.3, { col: accent, a, u }); }
  });
}
/** Stack light position of a cnc() placed with the same opts. */
export const cncLight = (o, w = 2.8, d = 2.2, h = 2.4) => at3(o, [w / 2 - 0.2, d / 2 - 0.2, h + 0.15]);
/** Induction hardening machine: generator cabinet, coil station, quench tank, part handling. */
export function inductionCell(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [-2, 0.4, 0], s: [1.6, 1.2, 2.2], col: [196, 200, 206], a, u });
    box(f, { c: [0.6, 0, 0], s: [2.4, 1.8, 1.0], col: C.blue, a, u });
    box(f, { c: [0.6, 0, 1.0], s: [2.0, 1.4, 1.5], col: [214, 218, 222], a, u });
    quad(f, [[-0.3, -0.71, 1.2], [1.5, -0.71, 1.2], [1.5, -0.71, 2.3], [-0.3, -0.71, 2.3]], { col: [110, 150, 175], a, u, bias: 0.2 });
    ring(f, [0.6, 0, 1.6], [0, 0, 1], 0.2, 0.32, 0.25, { col: C.copper, a, u, heat: V => 400 + 0.5 * V.r(a, 'coil_power', 400) }, 14);
    box(f, { c: [2.6, 0, 0], s: [1.4, 1.4, 0.9], col: [100, 140, 170], a, u, heat: () => 35 });
    tube(f, { path: [[-2, 0.4, 2.2], [-2, 0.4, 2.6], [0.6, 0.4, 2.6], [0.6, 0.2, 1.9]], r: 0.08, seg: 6, col: C.copper, a, u });
  });
}
/** Sealed quench (integral quench) furnace: charge car, vestibule, heating chamber, quench tank, endo generator. */
export function sealedQuench(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    const ln = mkLine(l);
    box(f, { c: [0, 0, 0], s: [3.4, 3.2, 1.8], col: C.dark, a, u, heat: V => 70 });
    box(f, { c: [0, 0, 1.8], s: [3.2, 3.0, 2.4], col: [160, 170, 180], a, u, cut: true, heat: V => V.r(a, 'zone_temp', 920) });
    box(f, { c: [-2.6, 0, 0], s: [1.8, 2.8, 3.2], col: [170, 178, 186], a, u, heat: () => 160 });
    box(f, { c: [-2.6, 0, 0], s: [1.6, 2.6, 1.6], col: [90, 130, 160], a, u, cut: true, heat: () => 80 });
    box(f, { c: [-3.6, 0, 3.2], s: [0.5, 2.0, 0.9], col: C.dark, a, u });
    for (let k = 0; k < 4; k++) cyl(f, [-0.9 + k * 0.6, 1.6, 2.8], [-0.9 + k * 0.6, 2.1, 2.8], 0.16, { col: C.orange, a, u, heat: V => V.r(a, 'zone_temp', 920) - 200 }, 8);
    box(f, { c: [1.2, 0, 4.2], s: [0.8, 0.8, 0.6], col: C.blue, a, u });
    ln([[-5.5, -0.6, 0.15], [-9, -0.6, 0.15]], 0.15, C.rail, { a, u }); ln([[-5.5, 0.6, 0.15], [-9, 0.6, 0.15]], 0.15, C.rail, { a, u });
    box(f, { c: [-6.6, 0, 0.2], s: [1.8, 1.6, 0.9], col: C.machine, a, u });
    box(f, { c: [-6.6, 0, 1.1], s: [1.3, 1.2, 0.8], col: [110, 110, 116], a, u });
    tank(f, l, { at: [3.4, 2.4, 0], r: 0.6, h: 2.6, roof: 0.3, col: C.white, a, u });
    tube(f, { path: [[3.4, 2.4, 2.9], [3.4, 2.4, 3.6], [1.6, 1.2, 3.6], [1.6, 1.2, 3.0]], r: 0.08, seg: 6, col: C.steel, a, u });
  });
}
/** Mesh belt hardening line: loader, muffle furnace, oil quench, washer, tempering furnace. */
export function meshBelt(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    const ln = mkLine(l);
    box(f, { c: [-1, 0, 0], s: [2.2, 1.8, 1.1], col: C.machine, a, u });
    box(f, { c: [5, 0, 0], s: [9, 2.4, 1.0], col: C.dark, a, u });
    box(f, { c: [5, 0, 1.0], s: [9, 2.2, 1.6], col: [168, 176, 186], a, u, cut: true, heat: V => V.r(a, 'zone_temp', 920) });
    for (let k = 0; k < 6; k++) cyl(f, [1.5 + k * 1.4, -1.1, 1.8], [1.5 + k * 1.4, -1.6, 1.8], 0.14, { col: C.orange, a, u, heat: V => V.r(a, 'zone_temp', 920) - 250 }, 8);
    lathe(f, { o: [5, 0, 2.6], prof: [[0.25, 0], [0.25, 1.6]], cap1: true, seg: 10, col: C.dark, a, u, heat: () => 300 });
    box(f, { c: [10.8, 0, 0], s: [2.6, 2.4, 1.4], col: [90, 96, 104], a, u, cut: true, heat: () => 70 });
    box(f, { c: [13.6, 0, 0], s: [2.6, 2.0, 2.0], col: [180, 196, 210], a, u });
    box(f, { c: [18.2, 0, 0.6], s: [5.8, 2.2, 1.8], col: [180, 160, 140], a, u, cut: true, heat: () => 240 });
    ln([[-2, 0, 1.15], [22, 0, 1.15]], 0.5, [120, 124, 130], { a, u });
  });
}
/** Mechanical or hydraulic press with crown, columns, bed, flywheel and coil feeder. */
export function press(F, L, { at, rot = 0, a, u, h = 6, col = C.green, feeder = true }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [3.6, 2.8, 1.4], col, a, u });
    [[-1.4, -1.0], [1.4, -1.0], [-1.4, 1.0], [1.4, 1.0]].forEach(([x, y]) => box(f, { c: [x, y, 1.4], s: [0.7, 0.7, h - 2.6], col, a, u }));
    box(f, { c: [0, 0, h - 1.2], s: [3.8, 2.9, 1.6], col, a, u });
    lathe(f, { o: [0, 1.6, h - 0.4], ax: [0, 1, 0], prof: [[0.9, 0], [0.9, 0.3]], cap0: true, cap1: true, seg: 18, col: C.dark, a, u });
    box(f, { c: [0, 0, 1.4], s: [2.4, 2.0, 0.3], col: C.dark, a, u });
    box(f, { c: [2.6, -1.6, 0], s: [0.8, 0.5, 2.0], col: [196, 200, 206], a, u });
    if (feeder) { lathe(f, { o: [-5.5, 0, 1.4], ax: [0, 1, 0], prof: [[0.3, -0.4], [1.2, -0.4], [1.2, 0.4], [0.3, 0.4]], cap0: true, cap1: true, seg: 18, col: [150, 156, 162], a, u }); box(f, { c: [-5.5, 0, 0], s: [1.2, 1.2, 0.3], col: C.dark, a, u }); box(f, { c: [-2.9, 0, 0], s: [1.4, 1.4, 1.5], col: C.machine, a, u }); mkLine(l)([[-5.5, 0, 2.6], [-3.6, 0, 1.55], [-1.2, 0, 1.75]], 0.06, [190, 196, 204], { a, u }); }
  });
}
export function pressDyn(F, L, t, V, { at, rot = 0, a, u, h = 6, motion }) {
  const spm = V.r(a, 'spm', 40); const p = motion ? frac(t * spm / 60 / 3) : 0.2; const z = 2.0 + 0.6 * (0.5 + 0.5 * Math.cos(p * Math.PI * 2));
  place(F, L, { at, rot }, (f) => { box(f, { c: [0, 0, z], s: [2.2, 1.8, h - 3.4 - z + 1.4], col: [150, 156, 162], a, u }); });
}
/** Induction billet heater with bar feeder and exit conveyor (billets glow when hot). */
export function billetHeater(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [-2.2, 0, 0], s: [2.4, 2.2, 1.0], col: C.machine, a, u });
    for (let k = 0; k < 6; k++) cyl(f, [-3.2, -0.8 + k * 0.32, 1.15], [-1.2, -0.8 + k * 0.32, 1.15], 0.12, { col: [140, 140, 146], a, u }, 8);
    box(f, { c: [2.2, 0, 0], s: [5.6, 1.4, 0.9], col: C.dark, a, u });
    lathe(f, { o: [-0.5, 0, 1.3], ax: [1, 0, 0], prof: [[0.45, 0], [0.45, 5.4]], cap0: true, cap1: true, seg: 14, col: C.copper, stripe: 3, a, u, cut: true, heat: (V, s) => 200 + s * (V.r(a, 'exit_temp', 1190) - 200) });
    box(f, { c: [3.2, 1.6, 0], s: [1.6, 1.0, 2.2], col: [196, 200, 206], a, u });
    box(f, { c: [6.8, 0, 0], s: [2.6, 0.7, 0.9], col: C.dark, a, u });
  });
}
export function billetHeaterDyn(F, L, t, V, { at, rot = 0, a, u, motion }) {
  const T0 = V.r(a, 'exit_temp', 1190); const p = motion ? frac(t / 3) : 0.4;
  place(F, L, { at, rot }, (f) => { const x = 5.6 + p * 2.4; cyl(f, [x, 0, 1.05], [x + 0.6, 0, 1.05], 0.12, { col: [255, 160, 60], glow: true, a, u, heat: () => T0 }, 8); });
}
/** Chain assembly machine: pre-assembly stations, press stations and output reel. */
export function chainLine(F, L, { at, rot = 0, a, u, len = 14 }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [len / 2, 0, 0], s: [len, 1.6, 0.9], col: [196, 200, 206], a, u });
    for (let k = 0; k < 5; k++) { box(f, { c: [1.5 + k * 2.4, 0, 0.9], s: [1.4, 1.2, 1.4], col: k % 2 ? C.blue : [214, 218, 222], a, u }); lathe(f, { o: [1.5 + k * 2.4 + 0.5, 0.75, 2.0], prof: [[0.1, 0], [0.35, 0.4], [0.35, 0.8]], cap1: true, seg: 10, col: C.white, a, u }); }
    lathe(f, { o: [len + 1.2, 0, 1.4], ax: [0, 1, 0], prof: [[0.2, -0.3], [1.1, -0.3], [1.1, 0.3], [0.2, 0.3]], cap0: true, cap1: true, seg: 18, col: [150, 156, 162], a, u });
    box(f, { c: [len + 1.2, 0, 0], s: [1.0, 1.0, 0.4], col: C.dark, a, u });
    box(f, { c: [-0.8, -1.2, 0], s: [0.8, 0.5, 1.9], col: [196, 200, 206], a, u });
  });
}
export function chainLineDyn(F, L, t, V, { at, rot = 0, a, u, len = 14, motion }) {
  const v = motion ? V.r(a, 'speed', 60) / 60 * 0.4 : 0;
  place(F, L, { at, rot }, (f, l) => { const ln = mkLine(l); const off = frac(t * v / 0.3) * 0.3; for (let x = off; x < len + 0.4; x += 0.3) ln([[x, 0, 1.0], [x + 0.18, 0, 1.0]], 0.09, [70, 74, 80], { a, u }); });
}
/** Gauge station (frame with a measuring head). */
export function gaugeStation(F, L, { at, rot = 0, a, u }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [1.6, 1.2, 1.0], col: [214, 218, 222], a, u });
    mkLine(l)([[-0.6, 0, 1.0], [-0.6, 0, 2.2], [0.4, 0, 2.2]], 0.1, C.struct, { a, u });
    box(f, { c: [0.3, 0, 1.6], s: [0.4, 0.4, 0.6], col: C.orange, a, u });
  });
}
/** Rooftop solar on a flat-roofed building. */
export function roofSolar(F, L, { at, w = 30, d = 16, h = 7, a, u, rows = 6 }) {
  box(F, { c: at, s: [w, d, h], col: [196, 196, 190], u });
  for (let r = 0; r < rows; r++) { const y = at[1] - d / 2 + 1.2 + r * (d - 2.4) / (rows - 1); const z = at[2] + h + 0.3;
    quad(F, [[at[0] - w / 2 + 1, y - 0.6, z], [at[0] + w / 2 - 1, y - 0.6, z], [at[0] + w / 2 - 1, y + 0.6, z + 0.5], [at[0] - w / 2 + 1, y + 0.6, z + 0.5]], { col: C.solar, a, u }); }
}
