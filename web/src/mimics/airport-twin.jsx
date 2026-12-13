/* Airport terminal: four 3D twins.
   Terminal: the whole building cut open. Check-in hall with its islands and the collector belt to the baggage hall,
   escalators and lifts up to the departure level, security lanes with the live queue, departure lounge, the gates
   pier with travelators and aircraft on stand, the arrivals hall with the reclaim carousels, the AHUs and VRF units
   on the roof and the apron masts. Chiller plant: four chillers, the secondary pumps and four tower cells.
   Power: 33 kV incomer, transformers, LT PCC, bus ducts to their loads, the DG house and the UPS rooms.
   Water and fire: raw water tank, RO plant, overhead tank, fire pump house and the hydrant ring main. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, clamp, place, add, sub, mul, norm } from './twin-geo.js';
import { shed, tank, pump, chiller, coolingTower, coolingTowerDyn, transformer, switchgear, dgSet, camera, cabinet, stackLight, conveyor } from './twin-kit.js';
import { platform, floorQuad, pipe } from './twin-process.js';
import { switchyard, structure } from './twin-energy.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const ln = (L, pts, w, col, o) => mkLine(L)(pts, w, col, o);

/* ---------------- shared pieces ---------------- */
/** Escalator from p0 (bottom) to p1 (top): step band, glass balustrades and truss. */
function escalator(F, L, { p0, p1, w = 1.2, a, u }) {
  const d = sub(p1, p0); const h = norm([d[0], d[1], 0]); const sd = [-h[1], h[0], 0]; const o = mul(sd, w / 2);
  quad(F, [add(p0, o), add(p1, o), sub(p1, o), sub(p0, o)], { col: C.dark, a, u });
  quad(F, [add(add(p0, o), [0, 0, -0.6]), add(add(p1, o), [0, 0, -0.6]), add(sub(p1, o), [0, 0, -0.6]), add(sub(p0, o), [0, 0, -0.6])], { col: [176, 180, 186], a, u });
  [o, mul(o, -1)].forEach(k => { const q0 = add(p0, k), q1 = add(p1, k); quad(F, [add(q0, [0, 0, -0.6]), add(q1, [0, 0, -0.6]), add(q1, [0, 0, 1]), add(q0, [0, 0, 1])], { col: C.glass, a, u });
    ln(L, [add(q0, [0, 0, 1]), add(q1, [0, 0, 1])], 0.08, C.dark, { a, u }); });
}
function escDyn(F, t, { p0, p1, w = 1.2, a, u, dir = 1, motion }) {
  const d = sub(p1, p0); const h = norm([d[0], d[1], 0]); const sd = [-h[1], h[0], 0];
  for (let k = 0; k < 6; k++) { const f = frac(k / 6 + (motion ? dir * t * 0.12 : 0)); const c = add(p0, mul(d, f)); quad(F, [add(c, mul(sd, w * 0.45)), add(add(c, mul(sd, w * 0.45)), mul(norm(d), 0.25)), add(sub(c, mul(sd, w * 0.45)), mul(norm(d), 0.25)), sub(c, mul(sd, w * 0.45))].map(p => add(p, [0, 0, 0.03])), { col: [220, 200, 90], a, u }); }
}
/** Glass lift shaft with a car between z0 and z1. */
function liftShaft(F, L, { at, z0 = 0, z1, a, u }) {
  const [x, y] = at; const s = 1.1;
  [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([dx, dy]) => ln(L, [[x + dx, y + dy, z0], [x + dx, y + dy, z1 + 1]], 0.1, C.dark, { a, u }));
  [z0, z1 + 1].forEach(z => ln(L, [[x - s, y - s, z], [x + s, y - s, z], [x + s, y + s, z], [x - s, y + s, z], [x - s, y - s, z]], 0.08, C.dark, { a, u }));
  box(F, { c: [x, y, z1 + 1], s: [2.4, 2.4, 0.6], col: C.dark, a, u });
}
function liftDyn(F, t, V, { at, z0 = 0, z1, a, u, ph = 0, motion }) {
  const f = motion ? 0.5 + 0.5 * Math.sin(t * 0.35 + ph) : 0.2; const st = V.st(a);
  box(F, { c: [at[0], at[1], z0 + 0.05 + f * (z1 - z0)], s: [1.9, 1.9, 2.3], col: st === 'bad' ? [210, 90, 80] : st === 'warn' ? [220, 170, 70] : [196, 206, 214], a, u });
}
/** Flat moving walkway along x. */
function travelator(F, L, { x0, x1, y, z, a, u }) {
  box(F, { c: [(x0 + x1) / 2, y, z], s: [x1 - x0, 1.6, 0.2], col: C.dark, a, u });
  [-0.8, 0.8].forEach(dy => { quad(F, [[x0, y + dy, z + 0.2], [x1, y + dy, z + 0.2], [x1, y + dy, z + 1.1], [x0, y + dy, z + 1.1]], { col: C.glass, a, u }); ln(L, [[x0, y + dy, z + 1.1], [x1, y + dy, z + 1.1]], 0.07, C.dark, { a, u }); });
}
function travDyn(F, t, { x0, x1, y, z, a, u, motion, dir = 1 }) {
  for (let k = 0; k < 10; k++) { const x = x0 + frac(k / 10 + (motion ? dir * t * 0.05 : 0)) * (x1 - x0); quad(F, [[x, y - 0.65, z + 0.22], [x + 0.3, y - 0.65, z + 0.22], [x + 0.3, y + 0.65, z + 0.22], [x, y + 0.65, z + 0.22]], { col: [220, 200, 90], a, u }); }
}
/** Rooftop air handling unit with a supply duct dropping into the space. */
function ahu(F, L, { at, a, u, drop = 4 }) {
  box(F, { c: at, s: [5.4, 2.4, 2.2], col: [200, 204, 208], a, u });
  box(F, { c: [at[0] - 1.8, at[1] - 1.21, at[2] + 0.4], s: [1.2, 0.02, 1.4], col: C.dark, a, u });
  cyl(F, [at[0] + 1.6, at[1], at[2] + 2.2], [at[0] + 1.6, at[1], at[2] + 2.5], 0.8, { col: [150, 156, 164], a, u }, 12);
  box(F, { c: [at[0] - 0.8, at[1], at[2] - drop], s: [1.2, 1.2, drop], col: [176, 182, 188], a, u });
}
const person = (F, x, y, z, a, u, col = [70, 96, 140]) => { cyl(F, [x, y, z], [x, y, z + 1.2], 0.22, { col, a, u }, 6); cyl(F, [x, y, z + 1.25], [x, y, z + 1.6], 0.16, { col: [214, 180, 150], a, u }, 6); };
/** Narrow-body aircraft, nose at the origin, pointing along -x in local space. */
function aircraft(F, L, { at, rot, u, tail = C.blue }) {
  place(F, L, { at, rot }, (f) => {
    lathe(f, { o: [0, 0, 2.2], ax: [1, 0, 0], prof: [[0.15, 0], [1.0, 1.0], [1.4, 3.0], [1.4, 17], [0.9, 21], [0.25, 23]], seg: 14, cap1: true, col: [236, 238, 240], u });
    quad(f, [[8, -1.2, 1.9], [12.5, -1.2, 1.9], [14, -9.5, 2.3], [12.4, -9.5, 2.3]], { col: [210, 214, 220], u }); quad(f, [[8, 1.2, 1.9], [12.5, 1.2, 1.9], [14, 9.5, 2.3], [12.4, 9.5, 2.3]], { col: [210, 214, 220], u });
    [-4, 4].forEach(y => cyl(f, [8.2, y, 1.3], [10.6, y, 1.3], 0.6, { col: [190, 194, 200], u }, 12));
    quad(f, [[18.5, 0, 3.3], [22.5, 0, 3.3], [23.2, 0, 7.0], [21.6, 0, 7.0]], { col: tail, u });
    quad(f, [[20.5, -0.4, 3.0], [22.6, -0.4, 3.0], [23.2, -3.6, 3.2], [22.2, -3.6, 3.2]], { col: [210, 214, 220], u }); quad(f, [[20.5, 0.4, 3.0], [22.6, 0.4, 3.0], [23.2, 3.6, 3.2], [22.2, 3.6, 3.2]], { col: [210, 214, 220], u });
    [[2, 0], [10, -1.8], [10, 1.8]].forEach(([x, y]) => cyl(f, [x, y, 0], [x, y, 1.2], 0.12, { col: C.dark, u }, 6));
  });
}

/* ================= terminal ================= */
const ZDEP = 5;
const ISL = [5, 10, 15];
const LANES = [-14, -11, -8, -5];
const CAR = [['BAG-02', 12], ['BAG-03', 28]];
const LIFTS = [['LFT-01', [19.5, -9], 0, ZDEP + 3, 0], ['LFT-02', [19.5, -12.5], 0, ZDEP + 3, 1.7], ['LFT-03', [46, 4], 0, ZDEP + 3, 0.6], ['LFT-04', [74.5, -6.5], 0, ZDEP + 3, 2.4], ['LFT-05', [-6, -21], 0, 11, 1.1], ['LFT-06', [47.5, -13.5], 0, ZDEP + 3, 3.1]];
const ESCS = [['ESC-01', [14, -2.6, 0], [21.6, -2.6, ZDEP], 1], ['ESC-02', [14, -4.6, 0], [21.6, -4.6, ZDEP], -1], ['ESC-03', [40, 6.5, 0], [40, -0.6, ZDEP], -1], ['ESC-04', [71, -11, 0], [71, -4.6, ZDEP], -1]];
const TRV = [['TRV-01', 54, 69], ['TRV-02', 76, 91]];
const PLANES = [[61, 6, Math.PI / 2], [83, 6, Math.PI / 2], [61, -6, -Math.PI / 2], [83, -6, -Math.PI / 2]];
const ROOF = [['AHU-D1', [4.5, -8, 12]], ['AHU-D2', [11.5, -8, 12]], ['AHU-D3', [18.5, -8, 12]], ['AHU-S1', [28, -8, 12]], ['AHU-A1', [12, 9, 12]], ['AHU-A2', [28, 9, 12]], ['AHU-G1', [62, 0, 10]]];
const MASTS = [[72, 22], [72, -22], [98, 0]];
const loopPt = (cx, cy, f) => { const Ls = 6, R = 2.2, P = 2 * Ls + 2 * Math.PI * R; let s = frac(f) * P;
  if (s < Ls) return [cx - Ls / 2 + s, cy - R]; s -= Ls; if (s < Math.PI * R) { const th = -Math.PI / 2 + s / R; return [cx + Ls / 2 + R * Math.cos(th), cy + R * Math.sin(th)]; } s -= Math.PI * R;
  if (s < Ls) return [cx + Ls / 2 - s, cy + R]; s -= Ls; const th = Math.PI / 2 + s / R; return [cx - Ls / 2 + R * Math.cos(th), cy + R * Math.sin(th)]; };

function sceneTerm(F, L) {
  floorQuad(F, -24, -32, 104, 30, 'apron', [196, 198, 196]);
  box(F, { c: [16, -22, 0], s: [60, 5, 0.06], col: [110, 114, 120], u: 'land' });
  for (let k = 0; k < 10; k++) quad(F, [[-12 + k * 6, -22, 0.08], [-10 + k * 6, -22, 0.08], [-10 + k * 6, -21.8, 0.08], [-12 + k * 6, -21.8, 0.08]], { col: [240, 240, 236], u: 'land' });
  /* car park and link lift */
  structure(F, L, { x0: -22, y0: -32, x1: -10, y1: -24, h: 11, floor: 3.6, u: 'LFT-05' });
  box(F, { c: [-8, -22.5, 10.6], s: [4.4, 2, 0.3], col: [176, 182, 188], u: 'LFT-05' });
  /* main building and pier frames */
  floorQuad(F, 0, -16, 50, 16, 'check', [214, 210, 200]);
  shed(F, L, { x0: 0, y0: -16, x1: 50, y1: 16, h: 12, ridge: 0.6, bay: 10, u: 'check' });
  shed(F, L, { x0: 50, y0: -4.5, x1: 92, y1: 4.5, h: 10, ridge: 0.4, bay: 7, u: 'pier' });
  /* baggage hall */
  shed(F, L, { x0: -12, y0: -16, x1: 0, y1: 12, h: 7, ridge: 0.4, bay: 7, u: 'BAG-01' });
  conveyor(F, L, { from: [-9, -12, 1.2], to: [-9, 8, 1.2], w: 1.0, a: 'BAG-01', u: 'BAG-01' }); conveyor(F, L, { from: [-4, 8, 1.2], to: [-4, -12, 1.2], w: 1.0, a: 'BAG-01', u: 'BAG-01' });
  [-9, -4].forEach(x => box(F, { c: [x, -2, 0], s: [1.6, 2.4, 2.4], col: [200, 206, 214], a: 'BAG-01', u: 'BAG-01' }));
  /* check-in islands and collector belt */
  ISL.forEach(x => { box(F, { c: [x, -9, 0], s: [1.8, 9, 1.1], col: [200, 204, 210], a: 'BAG-01', u: 'check' }); conveyor(F, L, { from: [x, -5, 0.7], to: [x, -14.6, 0.7], w: 0.6, a: 'BAG-01', u: 'check' });
    for (let k = 0; k < 4; k++) person(F, x + 1.6, -6.5 - k * 2, 0, 'PAX-CK', 'check'); });
  conveyor(F, L, { from: [17, -15, 0.7], to: [-4, -15, 1.2], w: 0.8, a: 'BAG-01', u: 'check' });
  camera(F, L, { p: [6, -14, 4], look: [6, -15, 0.8], a: 'BAG-01', u: 'check', size: 0.6, frustum: false }); ln(L, [[6, -13.6, 4], [6, -13.6, 0]], 0.08, C.dark, { a: 'BAG-01', u: 'check' });
  camera(F, L, { p: [10, -8, 10.5], look: [10, -8, 0], a: 'PAX-CK', u: 'check', size: 0.8, frustum: false }); ln(L, [[10, -8, 10.8], [10, -8, 12]], 0.08, C.dark, { a: 'PAX-CK', u: 'check' });
  /* departure level: security and lounge */
  platform(F, L, { x0: 22, y0: -16, x1: 50, y1: 0, z: ZDEP, u: 'sec' });
  LANES.forEach(y => { conveyor(F, L, { from: [27, y, ZDEP + 0.8], to: [32, y, ZDEP + 0.8], w: 0.7, a: 'PAX-SEC', u: 'sec', legsTo: false }); box(F, { c: [29.5, y, ZDEP + 0.4], s: [2.2, 1.1, 1.3], col: [190, 196, 204], a: 'PAX-SEC', u: 'sec' });
    [[33, y - 1.0], [33, y + 0.2]].forEach(([x, yy]) => ln(L, [[x, yy, ZDEP], [x, yy, ZDEP + 2.2], [x, yy + 0.8, ZDEP + 2.2], [x, yy + 0.8, ZDEP]], 0.12, C.dark, { a: 'PAX-SEC', u: 'sec' })); });
  for (let k = 0; k < 4; k++) ln(L, [[22.6, -15 + k * 3.5, ZDEP + 0.9], [26, -15 + k * 3.5, ZDEP + 0.9]], 0.05, C.yellow, { a: 'PAX-SEC', u: 'sec', dash: true });
  camera(F, L, { p: [24.5, -8, 10.5], look: [24.5, -8, ZDEP], a: 'PAX-SEC', u: 'sec', size: 0.8, frustum: false }); ln(L, [[24.5, -8, 10.8], [24.5, -8, 12]], 0.08, C.dark, { a: 'PAX-SEC', u: 'sec' });
  for (let r = 0; r < 4; r++) [37, 43].forEach(x => box(F, { c: [x, -13.5 + r * 3, ZDEP], s: [4.8, 0.7, 0.5], col: [70, 96, 140], a: 'IAQ-DP', u: 'lounge' }));
  [[47, -9], [47, -4]].forEach(([x, y]) => box(F, { c: [x, y, ZDEP], s: [3, 3, 2.6], col: [214, 200, 170], a: 'IAQ-DP', u: 'lounge' }));
  /* pier, travelators, gates and stands */
  platform(F, L, { x0: 50, y0: -4.5, x1: 92, y1: 4.5, z: ZDEP, u: 'pier' });
  TRV.forEach(([id, x0, x1]) => travelator(F, L, { x0, x1, y: 0, z: ZDEP, a: id, u: 'pier' }));
  [56, 64, 80, 88].forEach(x => [-3.6, 3.6].forEach(y => box(F, { c: [x, y, ZDEP], s: [5, 0.7, 0.5], col: [70, 96, 140], a: 'PAX-GT', u: 'pier' })));
  camera(F, L, { p: [72, 0, 9.4], look: [72, 0, ZDEP], a: 'PAX-GT', u: 'pier', size: 0.8, frustum: false });
  PLANES.forEach(([x, y, r], i) => { aircraft(F, L, { at: [x, y + Math.sign(y) * 1.5, 0], rot: r, u: 'stands', tail: [C.blue, C.red, C.teal, C.navy][i] });
    box(F, { c: [x - 1.8, y + Math.sign(y) * 0.2, ZDEP - 1.6], s: [1.6, 3.6, 2.2], col: [170, 176, 184], u: 'stands' }); });
  MASTS.forEach(([x, y]) => { ln(L, [[x, y, 0], [x, y, 18]], 0.25, C.struct, { a: 'LGT-AP', u: 'stands' }); box(F, { c: [x, y, 18], s: [2.4, 1.2, 0.8], col: C.dark, a: 'LGT-AP', u: 'stands' }); });
  /* arrivals: reclaim carousels fed from the baggage hall */
  CAR.forEach(([id, cx]) => { const pts = Array.from({ length: 33 }, (_, k) => [...loopPt(cx, 8, k / 32), 0.9]);
    box(F, { c: [cx, 8, 0], s: [9, 3.6, 0.8], col: [176, 180, 186], a: id, u: 'arr' }); ln(L, pts, 1.0, C.dark, { a: id, u: 'arr' });
    conveyor(F, L, { from: [-4, 8 + (cx > 20 ? 2.6 : 0), 1.2], to: [cx - 4, 8 + (cx > 20 ? 2.6 : 0), 0.9], w: 0.8, a: id, u: 'arr' });
    camera(F, L, { p: [cx - 4, 5, 4], look: [cx - 4.4, 6.2, 0.9], a: id, u: 'arr', size: 0.6, frustum: false }); ln(L, [[cx - 4, 5, 4], [cx - 4, 5, 0]], 0.08, C.dark, { a: id, u: 'arr' });
    for (let k = 0; k < 6; k++) person(F, cx - 4 + k * 1.6, 12.6, 0, 'IAQ-AR', 'arr', [110, 90, 120]); });
  /* lifts and escalators */
  LIFTS.forEach(([id, at, z0, z1]) => liftShaft(F, L, { at, z0, z1, a: id, u: id === 'LFT-04' ? 'pier' : id === 'LFT-05' ? 'LFT-05' : 'vt' }));
  ESCS.forEach(([id, p0, p1]) => escalator(F, L, { p0, p1, a: id, u: id === 'ESC-04' ? 'pier' : 'vt' }));
  /* roof plant */
  ROOF.forEach(([id, at]) => ahu(F, L, { at, a: id, u: 'roof', drop: id === 'AHU-G1' ? 3 : 4 }));
  [['VRF-01', 40], ['VRF-02', 45.5]].forEach(([id, x]) => [0, 2.2].forEach(dy => { box(F, { c: [x, 9 + dy, 12], s: [4, 1.6, 1.6], col: [220, 222, 224], a: id, u: 'roof' }); [-1, 1].forEach(dx => cyl(F, [x + dx, 9 + dy, 13.6], [x + dx, 9 + dy, 13.7], 0.6, { col: C.dark, a: id, u: 'roof' }, 10)); }));
  for (let k = 0; k < 6; k++) box(F, { c: [4 + k * 7.5, 17.3, 0], s: [1.6, 0.8, 1.2], col: [220, 222, 224], a: 'SAC-F', u: 'arr' });
  /* zone air sensors on columns */
  [['IAQ-CK', [10, -0.6, 2], 'check'], ['IAQ-SH', [28, -0.6, ZDEP + 2], 'sec'], ['IAQ-DP', [42, -0.6, ZDEP + 2], 'lounge'], ['IAQ-GT', [84, 4.1, ZDEP + 2], 'pier'], ['IAQ-AR', [20, 15.6, 2], 'arr']].forEach(([id, c, u]) => {
    box(F, { c, s: [0.7, 0.3, 0.9], col: [236, 238, 240], a: id, u }); ln(L, [[c[0], c[1], c[2] - 2], [c[0], c[1], c[2]]], 0.08, C.dark, { a: id, u }); });
}
function dynTerm(F, L, t, V, motion) {
  LIFTS.forEach(([id, at, z0, z1, ph]) => liftDyn(F, t, V, { at, z0, z1, a: id, u: id === 'LFT-04' ? 'pier' : id === 'LFT-05' ? 'LFT-05' : 'vt', ph, motion: motion && V.st(id) !== 'bad' }));
  ESCS.forEach(([id, p0, p1, dir]) => escDyn(F, t, { p0, p1, a: id, u: id === 'ESC-04' ? 'pier' : 'vt', dir, motion }));
  TRV.forEach(([id, x0, x1], i) => travDyn(F, t, { x0, x1, y: 0, z: ZDEP, a: id, u: 'pier', motion, dir: i ? -1 : 1 }));
  /* the security queue grows with the live queue time */
  const n = Math.round(clamp(V.r('PAX-SEC', 'queue', 8) * 2.2, 4, 40));
  for (let k = 0; k < n; k++) { const row = k % 4, i = Math.floor(k / 4); const x = 25.6 - frac(i / 10 + (motion ? t * 0.01 : 0)) * 3; person(F, x, -14 + row * 3.5 + 0.9, ZDEP, 'PAX-SEC', 'sec', V.st('PAX-SEC') === 'good' ? [70, 96, 140] : [150, 90, 60]); }
  for (let k = 0; k < 6; k++) { const x = 54 + frac(k / 6 + (motion ? t * 0.05 : 0)) * 15; person(F, x, 0.2, ZDEP + 0.2, 'TRV-01', 'pier'); }
  /* bags on the reclaim loops; belt 2 slows when the merge jams */
  CAR.forEach(([id, cx]) => { const sp = motion ? (V.st(id) === 'good' ? 0.03 : 0.012) : 0;
    for (let k = 0; k < 10; k++) { const [x, y] = loopPt(cx, 8, k / 10 + t * sp); box(F, { c: [x, y, 1.0], s: [0.6, 0.4, 0.35], col: [[60, 60, 70], [140, 50, 50], [50, 90, 140]][k % 3], a: id, u: 'arr' }); } });
  for (let k = 0; k < 8; k++) { const x = 17 - frac(k / 8 + (motion ? t * 0.04 : 0)) * 21; box(F, { c: [x, -15, 0.8 + 0.5 * clamp((17 - x) / 21, 0, 1)], s: [0.6, 0.4, 0.35], col: [[60, 60, 70], [140, 50, 50]][k % 2], a: 'BAG-01', u: 'check' }); }
}
function marksTerm(V, t) {
  const m = [blue([10, -8, 0.5]), blue([24.5, -8, ZDEP + 0.3]), blue([72, 0, ZDEP + 0.3]), blue([6, -15, 0.9]), ...CAR.map(([, cx]) => blue([cx - 4.4, 6.2, 0.9]))];
  const on = V.r('LGT-AP', 'on', 60) / 100; MASTS.forEach(([x, y]) => m.push(glow([x, y, 17.4], 6, 0.3 + 0.6 * on, '#ffd76a')));
  [['IAQ-CK', [10, -8, 3]], ['IAQ-SH', [28, -8, ZDEP + 2]], ['IAQ-DP', [42, -8, ZDEP + 2]], ['IAQ-GT', [84, 0, ZDEP + 2]], ['IAQ-AR', [20, 8, 3]]].forEach(([id, p]) => { const st = V.st(id); if (st !== 'good') m.push(glow(p, 16, 0.45 + 0.1 * Math.sin(t * 3), st === 'bad' ? '#e5484d' : '#f5a524')); });
  ROOF.forEach(([id, at]) => m.push(...stackLight([at[0] + 2.4, at[1] - 1, at[2] + 2.2], V.st(id))));
  if (V.st('AHU-D2') !== 'good') m.push(dot([11.5, -8, 15], 'AHU-D2 fan bearing'));
  if (V.st('LFT-04') !== 'good') m.push(dot([74.5, -6.5, 9.4], 'Lift 4 doors'));
  if (V.st('BAG-02') !== 'good') m.push(dot([8, 6, 2.2], 'Belt 2 merge'));
  if (V.st('PAX-SEC') !== 'good') m.push(dot([24, -1.5, ZDEP + 2.4], 'Security queue'));
  if (V.st('SAC-F') !== 'good') m.push(dot([26, 17.3, 1.8], 'ACs on after hours', false));
  return m;
}
const term = {
  title: '3D twin · terminal building · check-in, security, gates and reclaim · live', note: '3D model of the terminal cut open: check-in hall and baggage hall, departure level with security and the lounge, the gates pier with aircraft on stand, the arrivals hall with the reclaim carousels, lifts and escalators, and the roof plant. Values from the BMS, lift and escalator controllers and the terminal cameras.',
  build: sceneTerm, dyn: dynTerm, marks: marksTerm, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 1200,
  views: { all: { label: 'Terminal', tgt: [36, -2, 3], dist: 112 },
    check: { label: 'Check-in', assets: ['PAX-CK', 'BAG-01', 'LFT-01', 'LFT-02', 'ESC-01', 'ESC-02', 'LFT-05'], tgt: [8, -8, 1], dist: 56 },
    sec: { label: 'Security', assets: ['PAX-SEC', 'IAQ-SH', 'IAQ-DP', 'LFT-06'], tgt: [35, -8, 5], dist: 54 },
    pier: { label: 'Pier', assets: ['PAX-GT', 'TRV-01', 'TRV-02', 'ESC-04', 'LFT-04', 'AHU-G1', 'LGT-AP'], tgt: [74, 0, 4], dist: 72 },
    arr: { label: 'Reclaim', assets: ['BAG-02', 'BAG-03', 'IAQ-AR', 'ESC-03', 'LFT-03', 'SAC-F'], tgt: [22, 7, 1], dist: 58 },
    roof: { label: 'Roof', assets: ['AHU-D1', 'AHU-D2', 'AHU-D3', 'AHU-S1', 'AHU-A1', 'AHU-A2', 'VRF-01', 'VRF-02'], tgt: [24, 0, 11], dist: 68 } },
  tags: { 'BAG-01': 'Baggage hall', sec: 'Security', pier: 'Gates pier', arr: 'Reclaim hall' },
  calls: { all: [['PAX-SEC', 'queue', 'Security queue'], ['AHU-D2', 'vel', 'AHU-D2 vibration'], ['IAQ-SH', 'co2', 'Security hold CO₂'], ['LFT-04', 'door', 'Lift 4 door faults'], ['BAG-02', 'jams', 'Belt 2 jams'], ['IAQ-DP', 'temp', 'Lounge temperature']],
    check: [['PAX-CK', 'pph', 'Check-in passengers'], ['PAX-CK', 'queue', 'Check-in queue'], ['BAG-01', 'bph', 'Bags to the hall'], ['IAQ-CK', 'temp', 'Hall temperature'], ['ESC-01', 'avail', 'ESC-01 availability'], ['LFT-01', 'trips', 'Lift 1 trips']],
    sec: [['PAX-SEC', 'queue', 'Queue time'], ['PAX-SEC', 'pph', 'Screened'], ['PAX-SEC', 'density', 'Density'], ['IAQ-SH', 'co2', 'Hold room CO₂'], ['IAQ-DP', 'temp', 'Lounge'], ['IAQ-DP', 'co2', 'Lounge CO₂']],
    pier: [['PAX-GT', 'pph', 'Pier passengers'], ['LFT-04', 'door', 'Lift 4 door faults'], ['LFT-04', 'avail', 'Lift 4 availability'], ['TRV-01', 'avail', 'Travelator 1'], ['AHU-G1', 'sat', 'Pier supply air'], ['LGT-AP', 'lux', 'Apron lux']],
    arr: [['BAG-02', 'jams', 'Belt 2 jams'], ['BAG-02', 'bph', 'Belt 2 bags'], ['BAG-03', 'bph', 'Belt 3 bags'], ['IAQ-AR', 'temp', 'Hall temperature'], ['ESC-03', 'avail', 'ESC-03'], ['SAC-F', 'afterh', 'ACs after hours']],
    roof: [['AHU-D2', 'vel', 'AHU-D2 vibration'], ['AHU-D2', 'sat', 'AHU-D2 supply air'], ['AHU-D1', 'vfd', 'AHU-D1 fan'], ['AHU-S1', 'fa', 'AHU-S1 fresh air'], ['AHU-A1', 'filter', 'AHU-A1 filter'], ['VRF-02', 'kw', 'VRF-02 kW']] },
  info: { all: ['Terminal building', 'Passengers check in, drop bags onto the collector belt to the baggage hall, ride up to security and the lounge and walk the pier to the stands. Arriving bags come round the reclaim carousels. Seven AHUs on the roof hold the halls; the security queue grows on screen with the live queue time.',
    [['PAX-SEC', 'queue', 'Security queue'], ['PAX-SEC', 'pph', 'Screened per hour'], ['IAQ-SH', 'co2', 'Security hold CO₂'], ['AHU-D2', 'vel', 'AHU-D2 vibration'], ['LFT-04', 'avail', 'Lift 4 availability'], ['BAG-02', 'jams', 'Belt 2 jams']]] },
  flows: [], flowNote: 'People, bags, lift cars, escalator steps and travelators move live; a zone glows when its air is out of range',
  watch: { all: 'A long security queue with the hold room CO₂ climbing means the AHU is on its minimum fresh air: open more lanes and raise fresh air before the lounge fills.' },
};

/* ================= chiller plant ================= */
const CHS = [['CH-01', -10.5], ['CH-02', -3.5], ['CH-03', 3.5], ['CH-04', 10.5]];
const CTS = [['CT-01', 0], ['CT-02', 5], ['CT-03', 10], ['CT-04', 15]];
const CWP = [['CHWP-01', -5], ['CHWP-02', 0], ['CHWP-03', 5]];
function sceneChw(F, L) {
  floorQuad(F, -8, -18, 46, 34, 'cup');
  shed(F, L, { x0: -4, y0: -14, x1: 26, y1: 14, h: 8, ridge: 1, bay: 7, u: 'plant' });
  CHS.forEach(([id, y]) => chiller(F, L, { at: [0, y, 0], a: id, u: 'plant', s: 1.25 }));
  CWP.forEach(([id, y]) => pump(F, L, { at: [15, y, 0], a: id, u: 'pumps', s: 1.5 }));
  cabinet(F, { at: [20, -9, 0], s: [3.2, 0.8, 2.2], a: 'CHWP-01', u: 'pumps' });
  /* chilled water: chillers to the supply header, pumps, out to the terminal; return back */
  CHS.forEach(([id, y]) => { pipe(L, [[-0.7, y - 0.6, 0.95], [-2, y - 0.6, 0.95], [-2, y - 0.6, 6]], { a: id, u: 'plant', flow: 'chw', w: 0.3, col: [80, 170, 210] }); pipe(L, [[-0.7, y + 0.7, 1.0], [-3, y + 0.7, 1.0], [-3, y + 0.7, 5]], { a: id, u: 'plant', flow: 'water', w: 0.3, col: C.water }); });
  pipe(L, [[-2, -11, 6], [-2, 11, 6]], { u: 'plant', flow: 'chw', w: 0.45, col: [80, 170, 210] });
  pipe(L, [[-2, 0, 6], [12, 0, 6], [12, -5, 6], [12, 5, 6]], { u: 'pumps', flow: 'chw', w: 0.45, col: [80, 170, 210] });
  CWP.forEach(([id, y]) => pipe(L, [[12, y, 6], [12, y, 0.7], [14.6, y, 0.7]], { a: id, u: 'pumps', flow: 'chw', w: 0.3, col: [80, 170, 210] }));
  pipe(L, [[17.2, -5, 0.7], [22, -5, 0.7], [22, -5, 6.5], [40, -5, 6.5]], { a: 'CHWP-01', u: 'pumps', flow: 'chw', w: 0.45, col: [80, 170, 210] });
  pipe(L, [[17.2, 0, 0.7], [22, 0, 0.7]], { a: 'CHWP-02', u: 'pumps', flow: 'chw', w: 0.3, col: [80, 170, 210] }); pipe(L, [[17.2, 5, 0.7], [22, 5, 0.7], [22, -5, 0.7]], { a: 'CHWP-03', u: 'pumps', w: 0.3, col: [80, 170, 210] });
  pipe(L, [[40, 5, 5.5], [24, 5, 5.5], [24, 12.5, 5.5], [1, 12.5, 5.5]], { u: 'plant', flow: 'chw', w: 0.45, col: [120, 190, 220] });
  /* condenser water to the tower cells */
  pipe(L, [[-3, -11, 5], [-3, 11, 5], [-3, 18, 5], [17, 18, 5]], { u: 'towers', flow: 'water', w: 0.45, col: C.water });
  CTS.forEach(([id, x]) => pipe(L, [[x, 18, 5], [x, 21.6, 5]], { a: id, u: 'towers', flow: 'water', w: 0.3, col: C.water }));
  pipe(L, [[18, 24, 0.5], [22, 24, 0.5], [22, 16, 0.5], [6, 16, 0.5], [6, 13.5, 0.5]], { u: 'towers', flow: 'water', w: 0.45, col: C.water });
  CTS.forEach(([id, x]) => coolingTower(F, L, { at: [x, 24, 0], cells: 1, a: id, u: 'towers' }));
  /* terminal AHUs at the end of the chilled water loop */
  box(F, { c: [46, 0, 0], s: [12, 18, 7], col: [206, 210, 214], u: 'term', cut: true });
  for (let k = 0; k < 3; k++) box(F, { c: [43 + k * 3, 0, 7], s: [2.4, 5, 1.6], col: [190, 196, 204], u: 'term' });
}
const dynChw = (F, L, t, V, motion) => CTS.forEach(([id, x]) => coolingTowerDyn(F, L, motion ? t : 0, { at: [x, 24, 0], cells: 1, a: id, u: 'towers', rpm: 3 * V.r(id, 'fan', 70) / 100 }));
function marksChw(V, t) {
  const m = [];
  CHS.forEach(([id, y]) => m.push(...stackLight([6.6, y - 1.2, 2.4], V.st(id))));
  CWP.forEach(([id, y]) => m.push(...stackLight([16, y - 0.8, 1.2], V.st(id))));
  if (V.st('CH-02') !== 'good') m.push(dot([3, -3.5, 3.6], 'CH-02 kW/TR'));
  if (V.st('CT-02') !== 'good') m.push(dot([5, 24, 6.4], 'CT-02 approach'));
  return m;
}
const chwBoard = {
  title: '3D twin · central chiller plant · chillers, pumps and cooling towers · live', note: '3D model of the central utility plant: four 1,200 TR chillers, three secondary chilled water pumps and four cooling tower cells feeding the terminal AHUs. Values from the chiller controllers, the BMS and the vibration sensors.',
  build: sceneChw, dyn: dynChw, marks: marksChw, yaw: -0.6, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Chiller plant', tgt: [18, 4, 2], dist: 76 }, plant: { label: 'Chillers', assets: ['CH-01', 'CH-02', 'CH-03', 'CH-04'] }, pumps: { label: 'CHW pumps', assets: ['CHWP-01', 'CHWP-02', 'CHWP-03'] }, towers: { label: 'Cooling towers', assets: ['CT-01', 'CT-02', 'CT-03', 'CT-04'] } },
  tags: { plant: 'Chillers 4 × 1,200 TR', pumps: 'Secondary pumps', towers: 'Cooling tower cells', term: 'Terminal AHUs' },
  calls: { all: [['CH-02', 'kwtr', 'CH-02 kW/TR'], ['CT-02', 'approach', 'CT-02 approach'], ['CH-01', 'chws', 'Chilled water supply'], ['CH-02', 'load', 'CH-02 load'], ['CHWP-01', 'dp', 'Loop ΔP']],
    plant: [['CH-01', 'kwtr', 'CH-01 kW/TR'], ['CH-02', 'kwtr', 'CH-02 kW/TR'], ['CH-03', 'kwtr', 'CH-03 kW/TR'], ['CH-02', 'load', 'CH-02 load'], ['CH-01', 'chws', 'CHW supply'], ['CH-02', 'vel', 'CH-02 vibration']],
    pumps: [['CHWP-01', 'dp', 'Loop ΔP'], ['CHWP-01', 'kw', 'CHWP-01 kW'], ['CHWP-02', 'kw', 'CHWP-02 kW'], ['CHWP-01', 'vel', 'CHWP-01 vibration'], ['CHWP-03', 'vel', 'CHWP-03 (standby)']],
    towers: [['CT-01', 'approach', 'CT-01 approach'], ['CT-02', 'approach', 'CT-02 approach'], ['CT-02', 'fan', 'CT-02 fan'], ['CT-03', 'approach', 'CT-03 approach'], ['CT-02', 'vel', 'CT-02 vibration']] },
  info: { all: ['Central chiller plant', 'Three 1,200 TR chillers run with one on standby. Secondary pumps on VFDs hold the loop ΔP to the seven terminal AHUs, and four tower cells take the condenser heat. Tower fans turn at the live speed.',
    [['CH-02', 'kwtr', 'CH-02 kW/TR'], ['CH-01', 'kwtr', 'CH-01 kW/TR'], ['CH-01', 'chws', 'CHW supply'], ['CT-02', 'approach', 'CT-02 approach'], ['CT-01', 'approach', 'CT-01 approach'], ['CHWP-01', 'dp', 'Loop ΔP']]] },
  flows: [['Chilled water', 'chw'], ['Condenser water', 'water']],
  watch: { all: 'A chiller drawing more kW per TR while its tower cell approach climbs is fighting a fouled condenser or a weak tower fan: clean the tubes or check the fan before summer peak.' },
};

/* ================= power ================= */
const DGS = [['DG-01', -23], ['DG-02', -18.5], ['DG-03', -14]];
const UPSS = [['UPS-01', 7], ['UPS-02', 11.5], ['UPS-03', 16], ['UPS-04', 20.5]];
const BDS = [['BD-01', -5, 'HVAC plant room'], ['BD-02', 0, 'Baggage handling'], ['BD-03', 5, 'Terminal rising main']];
const bdHeat = id => V => Math.max(V.r(id, 'tr', 50), V.r(id, 'ty', 50), V.r(id, 'tb', 50));
function scenePower(F, L) {
  floorQuad(F, -26, -30, 64, 26, 'grid');
  switchyard(F, L, { at: [-15, 0], w: 14, d: 12, bays: 2, a: 'PCC-01', ptr: null, u: 'grid' });
  [-4, 4].forEach(y => { transformer(F, L, { at: [-3, y, 0], a: 'PCC-01', u: 'grid', s: 1.4 }); ln(L, [[-8, y * 0.4, 6.2], [-3, y, 4.4]], 0.08, [90, 90, 96], { a: 'PCC-01', u: 'grid', flow: 'power' }); ln(L, [[-1.4, y, 2.6], [5, y, 2.6]], 0.3, [170, 150, 110], { a: 'PCC-01', u: 'grid', flow: 'power' }); });
  shed(F, L, { x0: 4, y0: -8, x1: 24, y1: 8, h: 5, ridge: 0.5, bay: 5, u: 'pcc' });
  switchgear(F, L, { at: [6, -4, 0], n: 21, a: 'PCC-01', u: 'pcc' }); switchgear(F, L, { at: [6, 3, 0], n: 21, a: 'PCC-01', u: 'pcc' });
  /* bus ducts from the PCC to the loads; thermal colours each run by its hottest phase joint */
  BDS.forEach(([id, y]) => { box(F, { c: [24 + 13, y, 3.8], s: [26, 0.7, 0.5], col: [176, 160, 120], a: id, u: 'bd', heat: bdHeat(id) });
    box(F, { c: [24.4, y, 2.3], s: [0.6, 0.7, 2], col: [176, 160, 120], a: id, u: 'bd', heat: bdHeat(id) });
    for (let k = 0; k < 5; k++) ln(L, [[27 + k * 5.5, y, 0], [27 + k * 5.5, y, 3.5]], 0.12, C.struct, { a: id, u: 'bd' });
    box(F, { c: [54, y, 0], s: [6, 4, 5], col: [204, 208, 212], a: id, u: 'bd', cut: true }); });
  box(F, { c: [48, -2.5, 3.5], s: [0.9, 1, 0.9], col: [200, 120, 80], a: 'BD-02', u: 'bd', onlyCut: true });
  /* DG house */
  shed(F, L, { x0: 4, y0: -27, x1: 24, y1: -11, h: 6, ridge: 0.6, bay: 5, u: 'dg' });
  DGS.forEach(([id, y]) => { dgSet(F, L, { at: [14, y, 0], a: id, u: 'dg' }); tank(F, L, { at: [20.5, y, 0], r: 0.7, h: 1.6, roof: 0.2, col: C.white, a: id, u: 'dg' });
    ln(L, [[11, y, 2.6], [8, y, 4.2], [8, -8, 4.2]], 0.2, [60, 60, 66], { a: id, u: 'dg', flow: 'power' }); });
  /* UPS rooms with battery racks */
  shed(F, L, { x0: 4, y0: 11, x1: 24, y1: 23, h: 4.5, ridge: 0.4, bay: 5, u: 'ups' });
  UPSS.forEach(([id, x]) => { box(F, { c: [x, 13.2, 0], s: [2.8, 1.2, 2.1], col: [214, 218, 222], a: id, u: 'ups' }); box(F, { c: [x - 0.6, 12.59, 1.2], s: [0.9, 0.02, 0.6], col: C.dark, a: id, u: 'ups' });
    for (let r = 0; r < 3; r++) box(F, { c: [x, 16 + r * 2, 0], s: [3, 1, 1.9], col: [96, 100, 108], a: id, u: 'ups', cut: true, heat: V => V.r(id, 'btemp', 24) });
    ln(L, [[x, 13.2, 2.1], [x, 9.5, 4.2], [x, 3, 4.2]], 0.12, [60, 60, 66], { a: id, u: 'ups', flow: 'power' }); });
}
function marksPower(V, t) {
  const m = [];
  DGS.forEach(([id, y]) => m.push(...stackLight([16.4, y - 1.1, 2.6], V.st(id))));
  UPSS.forEach(([id, x]) => m.push(...stackLight([x + 1.1, 12.6, 2.1], V.st(id))));
  if (V.st('BD-02') !== 'good') { m.push(dot([48, 0, 4.8], 'BD-02 Y joint')); m.push(glow([48, 0, 3.9], 9, 0.5 + 0.2 * Math.sin(t * 6), '#f59a3c')); }
  if (V.st('UPS-03') !== 'good') m.push(dot([16, 18, 2.8], 'UPS-03 battery'));
  return m;
}
const power = {
  title: '3D twin · terminal power · 33 kV incomer, PCC, bus ducts, DG sets and UPS · live', note: '3D model of the electrical plant: 33 kV yard and transformers, the main LT PCC, three bus ducts to their loads, three 2,000 kVA DG sets and four UPS rooms. Values from the incomer meter, bus duct joint sensors, DG controllers and UPS monitoring.',
  build: scenePower, marks: marksPower, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Power', tgt: [18, -2, 2], dist: 92 }, grid: { label: 'Incomer and PCC', assets: ['PCC-01'] }, bd: { label: 'Bus ducts', assets: ['BD-01', 'BD-02', 'BD-03'] }, dg: { label: 'DG sets', assets: ['DG-01', 'DG-02', 'DG-03'] }, ups: { label: 'UPS rooms', assets: ['UPS-01', 'UPS-02', 'UPS-03', 'UPS-04'] } },
  tags: { 'BD-01': 'HVAC plant', 'BD-02': 'Baggage handling', 'BD-03': 'Rising main', dg: 'DG house', ups: 'UPS rooms' },
  calls: { all: [['BD-02', 'ty', 'BD-02 Y joint'], ['BD-02', 'tr', 'BD-02 R joint'], ['UPS-03', 'backup', 'UPS-03 backup'], ['PCC-01', 'load', 'Terminal load'], ['PCC-01', 'pf', 'Power factor']],
    grid: [['PCC-01', 'load', 'Load'], ['PCC-01', 'pf', 'Power factor']],
    bd: [['BD-01', 'ty', 'BD-01 hottest'], ['BD-02', 'ty', 'BD-02 Y'], ['BD-02', 'tr', 'BD-02 R'], ['BD-02', 'amps', 'BD-02 current'], ['BD-03', 'ty', 'BD-03 Y']],
    dg: [['DG-01', 'fuel', 'DG-01 fuel'], ['DG-02', 'batt', 'DG-02 battery'], ['DG-03', 'coolant', 'DG-03 coolant'], ['DG-01', 'hrs', 'Days since run']],
    ups: [['UPS-01', 'backup', 'UPS-01 backup'], ['UPS-03', 'backup', 'UPS-03 backup'], ['UPS-03', 'btemp', 'UPS-03 battery room'], ['UPS-02', 'load', 'UPS-02 load'], ['UPS-04', 'load', 'UPS-04 load']] },
  info: { all: ['Terminal power', 'The 33 kV incomer feeds two transformers and the main LT PCC. Bus ducts run to the HVAC plant room, the baggage handling system and the terminal rising main; three DG sets and four UPS systems carry the critical loads. Thermal colours the bus ducts by their hottest joint and the batteries by room temperature.',
    [['PCC-01', 'load', 'Terminal load'], ['PCC-01', 'pf', 'Power factor'], ['BD-02', 'ty', 'BD-02 Y joint'], ['UPS-03', 'backup', 'UPS-03 backup'], ['UPS-03', 'btemp', 'UPS-03 battery room'], ['DG-01', 'fuel', 'DG-01 fuel']]] },
  flows: [['Power', 'power']],
  watch: { all: 'One phase joint running far hotter than the other two at the same current is a loose joint: it only gets worse. A UPS backup time falling with a warm battery room means the batteries are ageing faster.' },
};

/* ================= water and fire ================= */
const HYD = [[34, 8], [70, 8], [70, 34], [34, 34]];
function sceneWater(F, L) {
  floorQuad(F, -20, -12, 76, 40, 'water');
  /* underground raw water tank: open pit seen from above */
  [[6, -6.3, 12.6, 0.6], [6, 6.3, 12.6, 0.6], [-0.3, 0, 0.6, 12.6], [12.3, 0, 0.6, 12.6]].forEach(([x, y, w, d]) => box(F, { c: [x, y, -3], s: [w, d, 3.4], col: C.concrete, a: 'UGT-01', u: 'ugt' }));
  box(F, { c: [6, 0, -3.1], s: [12.6, 12.6, 0.1], col: [120, 120, 116], a: 'UGT-01', u: 'ugt' });
  [[16, -1.5], [16, 1.5]].forEach(([x, y]) => pump(F, L, { at: [x, y, 0], a: 'UGT-01', u: 'ugt', s: 1.2 }));
  pipe(L, [[11, 0, 0.5], [15.5, -1.5, 0.5]], { a: 'UGT-01', u: 'ugt', flow: 'water', w: 0.25, col: C.water });
  /* water treatment and RO */
  shed(F, L, { x0: 20, y0: -8, x1: 36, y1: 8, h: 6, ridge: 0.6, bay: 5, u: 'wtp' });
  [[23, -4], [23, 0]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.1, h: 3.4, roof: 0.6, col: [120, 150, 190], a: 'WTP-01', u: 'wtp' }));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) cyl(F, [27, -5 + c * 1.0, 0.8 + r * 0.8], [33, -5 + c * 1.0, 0.8 + r * 0.8], 0.3, { col: C.white, a: 'WTP-01', u: 'wtp' }, 10);
  [[29, 4.5], [31.5, 4.5], [34, 4.5]].forEach(([x, y], i) => tank(F, L, { at: [x, y, 0], r: 0.7, h: 1.6, roof: 0.2, col: i === 1 ? [230, 220, 140] : C.white, a: 'WTP-01', u: 'wtp' }));
  pipe(L, [[17.5, 0, 0.5], [23, 1.4, 0.5], [23, 1.4, 1]], { u: 'wtp', flow: 'water', w: 0.25, col: C.water });
  /* overhead tank */
  [[-2, -2], [2, -2], [2, 2], [-2, 2]].forEach(([dx, dy]) => ln(L, [[44 + dx, dy, 0], [44 + dx * 0.7, dy * 0.7, 14]], 0.3, C.concrete, { a: 'OHT-01', u: 'oht' }));
  tank(F, L, { at: [44, 0, 14], r: 4, h: 4, roof: 0.6, col: [200, 200, 196], a: 'OHT-01', u: 'oht' });
  pipe(L, [[34, 0, 1], [40, 0, 1], [40, 0, 15], [41, 0, 15]], { a: 'WTP-01', u: 'wtp', flow: 'water', w: 0.25, col: C.water });
  pipe(L, [[46, 1, 14], [46, 1, 1], [52, 6, 1], [52, 10, 1]], { a: 'OHT-01', u: 'oht', flow: 'water', w: 0.25, col: C.water });
  /* fire: water tank, pump house, ring main round the terminal with hydrants, alarm panel */
  box(F, { c: [-10, 22, 0], s: [10, 10, 4], col: [196, 190, 182], a: 'FP-01', u: 'fp', cut: true });
  shed(F, L, { x0: 0, y0: 16, x1: 18, y1: 28, h: 5, ridge: 0.5, bay: 6, u: 'fp' });
  pump(F, L, { at: [4, 19, 0], a: 'FP-01', u: 'fp', s: 1.7, col: C.red }); pump(F, L, { at: [4, 23, 0], a: 'FP-01', u: 'fp', s: 1.7, col: C.red });
  box(F, { c: [9, 23, 0], s: [2.6, 1.4, 1.6], col: [214, 186, 70], a: 'FP-01', u: 'fp' }); pump(F, L, { at: [12, 19, 0], a: 'FP-01', u: 'fp', s: 0.9, col: C.red });
  tank(F, L, { at: [15, 25, 0], r: 0.7, h: 3, roof: 0.4, col: C.red, a: 'FP-01', u: 'fp' });
  pipe(L, [[-5, 20, 0.8], [3.8, 19, 0.8]], { a: 'FP-01', u: 'fp', flow: 'water', w: 0.3, col: C.red });
  pipe(L, [[7.2, 21, 0.8], [18, 21, 0.8], [34, 21, 0.8]], { a: 'FP-01', u: 'fp', flow: 'water', w: 0.35, col: C.red });
  pipe(L, [...HYD, HYD[0]].map(([x, y]) => [x, y, 0.5]), { a: 'FP-01', u: 'ring', flow: 'water', w: 0.35, col: C.red });
  for (let k = 0; k < 4; k++) { const [x0, y0] = HYD[k], [x1, y1] = HYD[(k + 1) % 4]; for (let j = 1; j < 4; j++) { const x = x0 + (x1 - x0) * j / 4, y = y0 + (y1 - y0) * j / 4; cyl(F, [x, y, 0], [x, y, 1.0], 0.25, { col: C.red, a: 'FP-01', u: 'ring' }, 8); } }
  box(F, { c: [52, 21, 0], s: [30, 18, 6], col: [214, 216, 218], u: 'ring', cut: true });
  cabinet(F, { at: [37.5, 14, 0], s: [1.6, 0.8, 2.2], col: [196, 70, 66], a: 'FAP-01', u: 'ring' });
}
function dynWater(F, L, t, V) {
  const lv = clamp(V.r('UGT-01', 'level', 70) / 100, 0.05, 1);
  box(F, { c: [6, 0, -3.0], s: [11.6, 11.6, 3.2 * lv], col: [110, 170, 210], a: 'UGT-01', u: 'ugt' });
  const lo = clamp(V.r('OHT-01', 'level', 70) / 100, 0.05, 1);
  box(F, { c: [48.3, 0, 14.2], s: [0.4, 1.2, 3.6 * lo], col: [110, 170, 210], a: 'OHT-01', u: 'oht' });
  const lt = clamp(V.r('FP-01', 'tank', 90) / 100, 0.05, 1);
  box(F, { c: [-10, 16.8, 0.1], s: [8, 0.3, 3.6 * lt], col: [110, 170, 210], a: 'FP-01', u: 'fp' });
}
function marksWater(V, t) {
  const m = [...stackLight([5, 17.6, 1.6], V.st('FP-01')), ...stackLight([37.5, 13.4, 2.4], V.st('FAP-01')), ...stackLight([31, 3.6, 2.2], V.st('WTP-01'))];
  if (V.r('FP-01', 'jockey', 4) > 8) { m.push(dot([12, 19, 2.4], 'Jockey pump starting often')); m.push(glow([70, 21, 1], 12, 0.4 + 0.2 * Math.sin(t * 4), '#e5484d')); }
  if (V.st('WTP-01') !== 'good') m.push(dot([31.5, 4.5, 3], 'Free chlorine', false));
  return m;
}
const water = {
  title: '3D twin · water and fire · raw water, RO plant, overhead tank and fire pumps · live', note: '3D model of the water and fire systems: the underground raw water tank, the treatment and RO plant, the overhead domestic tank, the fire water tank and pump house and the hydrant ring main round the terminal. Values from the level transmitters, water analysers and the fire pump controller.',
  build: sceneWater, dyn: dynWater, marks: marksWater, yaw: -0.55, pitch: 0.6, shadows: false, tmax: 200,
  views: { all: { label: 'Water and fire', tgt: [28, 12, 2], dist: 98 }, ugt: { label: 'Raw water', assets: ['UGT-01'] }, wtp: { label: 'RO plant', assets: ['WTP-01'] }, oht: { label: 'Overhead tank', assets: ['OHT-01'] }, fp: { label: 'Fire pumps', assets: ['FP-01', 'FAP-01'], tgt: [8, 22, 1], dist: 40 } },
  tags: { ugt: 'Raw water tank', wtp: 'Water treatment and RO', oht: 'Overhead tank', fp: 'Fire pump house', ring: 'Hydrant ring main' },
  calls: { all: [['FP-01', 'jockey', 'Jockey starts'], ['FP-01', 'hdr', 'Ring main pressure'], ['WTP-01', 'cl', 'Free chlorine'], ['UGT-01', 'level', 'Raw water level'], ['OHT-01', 'level', 'Overhead tank']],
    ugt: [['UGT-01', 'level', 'Level'], ['UGT-01', 'flow', 'Flow out']], wtp: [['WTP-01', 'cl', 'Free chlorine'], ['WTP-01', 'tds', 'TDS'], ['WTP-01', 'ph', 'pH'], ['WTP-01', 'turb', 'Turbidity']],
    oht: [['OHT-01', 'level', 'Level'], ['OHT-01', 'flow', 'Draw']], fp: [['FP-01', 'jockey', 'Jockey starts'], ['FP-01', 'hdr', 'Ring main'], ['FP-01', 'fuel', 'Diesel pump fuel'], ['FP-01', 'tank', 'Fire water tank'], ['FAP-01', 'faults', 'Alarm faults']] },
  info: { all: ['Water and fire', 'Raw water is pumped from the underground tank through filters and RO, dosed with chlorine and lifted to the overhead tank. The fire pump house holds the main and diesel pumps and the jockey pump that keeps the hydrant ring pressurised. Water levels move with the live readings.',
    [['FP-01', 'jockey', 'Jockey starts'], ['FP-01', 'hdr', 'Ring main'], ['FP-01', 'tank', 'Fire water tank'], ['WTP-01', 'cl', 'Free chlorine'], ['UGT-01', 'level', 'Raw water'], ['OHT-01', 'level', 'Overhead tank']]] },
  flows: [['Water', 'water']], flowNote: 'Tank levels move with the live readings',
  watch: { all: 'A jockey pump starting far more often than normal with the fire water tank dropping is a leak on the hydrant ring: walk the ring before the main pump is needed.' },
};

export default twinBoards({ 'twin-air-terminal': term, 'twin-air-chw': chwBoard, 'twin-air-power': power, 'twin-air-water': water });
