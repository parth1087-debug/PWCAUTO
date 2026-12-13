/* Sheet surface vision: one 3D twin per line, each with the whole set-up. The strip runs from the payoff reel through the
   process sections to the surface inspection station (top and bottom camera banks with light bars) and the recoiler.
   The vision server room and the incomer stand beside the line. Defects found by the station ride the strip downstream. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, add } from './twin-geo.js';
import { shed, tank, motor, pump, transformer, cabinet, camera } from './twin-kit.js';

const W = 1.8; /* strip width in the model */
const STRIP = [196, 200, 206];
/* strip along a polyline in the x-z plane at y = y0 */
function strip(F, path, y0, col, a, u) {
  for (let i = 0; i < path.length - 1; i++) { const [x0, z0] = path[i], [x1, z1] = path[i + 1];
    quad(F, [[x0, y0 - W / 2, z0], [x1, y0 - W / 2, z1], [x1, y0 + W / 2, z1], [x0, y0 + W / 2, z0]], { col: typeof col === 'function' ? col(x0) : col, a, u }); }
}
/* moving cross marks so the strip is seen to run */
function stripRun(L, path, y0, t, v, u) {
  const segs = []; let tot = 0; for (let i = 0; i < path.length - 1; i++) { const d = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); segs.push([path[i], path[i + 1], tot, d]); tot += d; }
  const step = 3; const off = frac(t * v / step) * step; const ln = mkLine(L);
  for (let s = off; s < tot; s += step) { const g = segs.find(q => s >= q[2] && s < q[2] + q[3]); if (!g) continue; const f = (s - g[2]) / g[3];
    const x = g[0][0] + (g[1][0] - g[0][0]) * f, z = g[0][1] + (g[1][1] - g[0][1]) * f + 0.02; ln([[x, y0 - W / 2 + 0.05, z], [x, y0 + W / 2 - 0.05, z]], 0.05, [120, 126, 134], { u, op: 0.55 }); }
}
const pathPt = (path, s) => { let acc = 0; for (let i = 0; i < path.length - 1; i++) { const d = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); if (s <= acc + d) { const f = (s - acc) / d; return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f]; } acc += d; } return path[path.length - 1]; };
const pathLen = path => path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);

/* roll across the strip (axis along y), turned by rot */
const roll = (F, x, y0, z, r, { a, u, rot = 0, col = C.steel, len = W + 0.4 }) => lathe(F, { o: [x, y0 - len / 2, z], ax: [0, 1, 0], prof: [[r, 0], [r, len]], seg: 14, cap0: true, cap1: true, rot, stripe: 3, stripeCol: [120, 126, 134], col, a, u });
/* coil on a mandrel with its reel housing and drive */
function reel(F, L, x, y0, z, r, { a, u, rot = 0, col = STRIP, side = 1 }) {
  lathe(F, { o: [x, y0 - W / 2, z], ax: [0, 1, 0], prof: [[0.35, 0], [r, 0], [r, W], [0.35, W]], seg: 20, cap0: true, cap1: true, rot, stripe: 4, stripeCol: [150, 156, 164], col, a, u });
  box(F, { c: [x, y0 + side * (W / 2 + 0.9), 0], s: [2.4, 1.2, z + 1.2], col: C.blue, a, u });
}
function reelStatic(F, L, x, y0, z, { a, u, side = 1 }) {
  box(F, { c: [x, y0 - side * (W / 2 + 0.5), 0], s: [1.6, 0.6, z + 0.5], col: [90, 98, 110], a, u });
  motor(F, L, { at: [x, y0 + side * (W / 2 + 1.6), z], ax: [0, side, 0], len: 1.4, r: 0.55, a, u, col: C.blue });
}
/* 4-high or 6-high mill stand: housing posts and crossheads; rolls drawn in dyn */
function standHousing(F, L, x, y0, z, { a, u, h = 6, six = false, col = [96, 118, 150] }) {
  [-1, 1].forEach(s => [-0.8, 0.8].forEach(dx => box(F, { c: [x + dx, y0 + s * (W / 2 + 0.7), 0], s: [0.6, 0.9, z + h * 0.62], col, a, u }))); /* housing posts with the roll window between */
  box(F, { c: [x, y0, z + h * 0.62 - 0.9], s: [2.2, W + 2.3, 0.9], col, a, u });
  box(F, { c: [x, y0, 0], s: [2.2, W + 2.3, 0.6], col, a, u });
  cyl(F, [x, y0, z + h * 0.62], [x, y0, z + h * 0.62 + 0.9], 0.55, { col: C.dark, a, u }, 12); /* screwdown / HGC cylinder */
  motor(F, L, { at: [x, y0 + W / 2 + 3.4, z], ax: [0, 1, 0], len: 2.2, r: 0.75, a, u, col: C.blue }); /* main drive */
  mkLine(L)([[x, y0 + W / 2 + 1.2, z], [x, y0 + W / 2 + 3.4, z]], 0.22, C.dark, { a, u }); /* spindle */
  void six;
}
function standRolls(F, x, y0, z, { a, u, rot, six = false }) {
  const wr = 0.32, ir = 0.42, br = 0.75;
  roll(F, x, y0, z + wr, wr, { a, u, rot, col: [200, 204, 210] }); roll(F, x, y0, z - wr, wr, { a, u, rot: -rot, col: [200, 204, 210] });
  if (six) { roll(F, x, y0, z + 2 * wr + ir, ir, { a, u, rot: -rot, col: C.steel }); roll(F, x, y0, z - 2 * wr - ir, ir, { a, u, rot, col: C.steel }); }
  const o = six ? 2 * wr + 2 * ir : 2 * wr; roll(F, x, y0, z + o + br, br, { a, u, rot: rot * 0.4, col: C.dark }); roll(F, x, y0, z - o - br, br, { a, u, rot: -rot * 0.4, col: C.dark });
}
/* surface inspection station: portal, light bars, top and bottom camera banks */
function sis(F, L, x, y0, z, { sisA, top, bot, u, n = 4 }) {
  const ln = mkLine(L); const yy = W / 2 + 1;
  [-yy, yy].forEach(s => ln([[x - 1.2, y0 + s, 0], [x - 1.2, y0 + s, z + 3.2], [x + 1.2, y0 + s, z + 3.2], [x + 1.2, y0 + s, 0]], 0.2, C.struct, { a: sisA, u }));
  ln([[x - 1.2, y0 - yy, z + 3.2], [x - 1.2, y0 + yy, z + 3.2]], 0.2, C.struct, { a: sisA, u }); ln([[x + 1.2, y0 - yy, z + 3.2], [x + 1.2, y0 + yy, z + 3.2]], 0.2, C.struct, { a: sisA, u });
  box(F, { c: [x + 0.8, y0, z + 1.6], s: [0.25, W + 0.6, 0.22], col: [230, 236, 244], a: sisA, u }); /* top light bar */
  box(F, { c: [x + 0.8, y0, z - 1.2], s: [0.25, W + 0.6, 0.22], col: [230, 236, 244], a: sisA, u }); /* bottom light bar */
  box(F, { c: [x - 1.2, y0, z - 1.6], s: [0.3, W + 2.2, 0.3], col: C.struct, a: sisA, u });
  for (let k = 0; k < n; k++) { const yk = y0 - W / 2 + W * (k + 0.5) / n;
    camera(F, L, { p: [x - 0.8, yk, z + 2.6], look: [x - 0.2, yk, z], a: top, u, fov: 0.42, aspect: 0.5, size: 0.8 });
    camera(F, L, { p: [x - 0.8, yk, z - 1.5], look: [x - 0.2, yk, z - 0.02], a: bot, u, fov: 0.42, aspect: 0.5, size: 0.8, frustum: k % 2 === 0 }); }
  cabinet(F, { at: [x, y0 - yy - 1.4, 0], s: [1.4, 0.7, 2], col: [200, 204, 208], a: sisA, u });
}
const sisMarks = (V, x, y0, z, top, bot, n) => {
  const out = [{ p: [x + 0.8, y0, z + 1.45], kind: 'glow', r: 2.2, fill: 'url(#tw-blue)', o: 0.75 }, { p: [x + 0.8, y0, z - 1.05], kind: 'glow', r: 1.8, fill: 'url(#tw-blue)', o: 0.55 }];
  const led = st => st === 'bad' ? '#e5484d' : st === 'warn' ? '#f5a524' : '#30a46c';
  for (let k = 0; k < n; k++) { const yk = y0 - W / 2 + W * (k + 0.5) / n; out.push({ p: [x - 0.8, yk, z + 2.95], kind: 'led', r: 0.1, col: led(V.st(top)) }, { p: [x - 0.8, yk, z - 1.85], kind: 'led', r: 0.1, col: led(V.st(bot)) }); }
  return out;
};
/* defects found by the station ride the strip to the recoiler */
const defectMarks = (V, t, motion, path, y0, sFrom, sisA, v, lim) => {
  const L = pathLen(path); const n = Math.max(1, Math.min(9, Math.round(V.r(sisA, 'defects_k', lim * 0.5) / lim * 6))); const out = [];
  for (let k = 0; k < n; k++) { const s = sFrom + frac(k / n + (motion ? t * v / Math.max(4, L - sFrom) : 0)) * (L - sFrom - 2); const [x, z] = pathPt(path, s);
    const yy = y0 + Math.sin(k * 2.7) * W * 0.36; const sev = k === 0 && V.r(sisA, 'severe', 0) > 1; out.push({ p: [x, yy, z + 0.05], kind: 'dot', r: sev ? 4.5 : 3.2, col: sev ? [229, 72, 77] : [245, 165, 36], a: sisA }); }
  return out;
};
/* vision server room and incomer */
function services(F, L, at, { gpu, inc, u }) {
  box(F, { c: at, s: [9, 7, 3.6], col: [212, 214, 216], u, cut: true, a: gpu });
  for (let k = 0; k < 4; k++) cabinet(F, { at: add(at, [-3 + k * 1.6, 1.4, 0]), s: [0.8, 1.1, 2.2], col: [44, 48, 56], a: gpu, u });
  box(F, { c: add(at, [2.6, -1.8, 0]), s: [2.4, 1.2, 1.8], col: [120, 170, 200], a: gpu, u }); /* precision cooling unit */
  transformer(F, L, { at: add(at, [10, 0, 0]), a: inc, u: u + 'i' });
}
const svcMarks = (V, at, gpu) => { const out = []; const q = V.r(gpu, 'util', 60) / 100; for (let k = 0; k < 4; k++) out.push({ p: add(at, [-3 + k * 1.6 - 0.3, 0.84, 1.2 + (k % 2) * 0.5]), kind: 'led', r: 0.08, col: q > 0.9 ? '#f5a524' : '#30a46c' }); return out; };

/* ================= Aluminium: cold mill 1 and tension levelling line 1 (Bharuch) ================= */
const AL = { mY: 12, tY: -10, z: 2 };
const alMillPath = [[-44, 2.4], [-34, 2], [-12, 2], [-2, 2.4]];
const alTllPath = [[-46, 2.4], [-36, 2], [-32, 1.2], [-30, 2.6], [-28, 1.2], [-26, 2], [-18, 2], [-14, 2], [-8, 2], [4, 2], [26, 2], [34, 2.4]];
function sceneAl(F, L) {
  shed(F, L, { x0: -54, y0: -22, x1: 56, y1: 24, h: 14, bay: 11, u: 'hall', crane: true });
  quad(F, [[-55, -22, 0.01], [55, -22, 0.01], [55, 24, 0.01], [-55, 24, 0.01]], { col: [186, 188, 186], u: 'hall', bias: -1000 });
  /* cold mill 1: payoff, 6-high stand, side trimmer, tension reel */
  reelStatic(F, L, -44, AL.mY, 2.4, { a: 'ALCM-01', u: 'mill' }); standHousing(F, L, -24, AL.mY, 2, { a: 'ALCM-01', u: 'mill', h: 8, six: true });
  box(F, { c: [-24, AL.mY, 4.6], s: [4, W + 1.4, 1.2], col: [150, 160, 172], a: 'ALCM-01', u: 'mill' }); /* coolant and fume hood */
  cyl(F, [-24, AL.mY, 5.8], [-24, AL.mY, 13], 0.5, { col: C.steel, a: 'ALCM-01', u: 'mill' }, 10);
  tank(F, L, { at: [-24, AL.mY - 8, 0], r: 1.4, h: 3, col: C.white, u: 'mill', a: 'ALCM-01' }); pump(F, L, { at: [-21.4, AL.mY - 8, 0], a: 'ALCM-01', u: 'mill' });
  [-1, 1].forEach(s => { box(F, { c: [-12, AL.mY + s * (W / 2 + 0.5), 0], s: [1.6, 0.7, 2.6], col: C.green, a: 'ALTR-01', u: 'trim' }); cyl(F, [-12, AL.mY + s * (W / 2 - 0.1), 1.5], [-12, AL.mY + s * (W / 2 + 0.3), 1.5], 0.55, { col: C.steel, a: 'ALTR-01', u: 'trim' }, 16); });
  mkLine(L)([[-12, AL.mY + W / 2, 2], [-9, AL.mY + W / 2 + 3, 0.4]], 0.2, [210, 210, 214], { a: 'ALTR-01', u: 'trim' }); /* scrap edge to chopper */
  box(F, { c: [-9, AL.mY + W / 2 + 3.6, 0], s: [1.6, 1.4, 1.2], col: C.green, a: 'ALTR-01', u: 'trim' });
  reelStatic(F, L, -2, AL.mY, 2.4, { a: 'ALCM-01', u: 'mill' });
  strip(F, alMillPath, AL.mY, STRIP, 'ALCM-01', 'mill');
  /* tension levelling line: payoff, entry bridle 2 (S-wrap), degreaser, leveller, exit bridle, SIS, recoiler */
  reelStatic(F, L, -46, AL.tY, 2.4, { a: 'ALTL-01', u: 'tll' });
  box(F, { c: [-30, AL.tY, 0], s: [8, W + 2, 0.8], col: [96, 118, 150], a: 'ALBR-02', u: 'bridle' });
  [-1, 1].forEach(s => box(F, { c: [-30, AL.tY + s * (W / 2 + 0.6), 0], s: [7, 0.6, 3.2], col: [96, 118, 150], a: 'ALBR-02', u: 'bridle' }));
  [-32, -30, -28].forEach((x, i) => motor(F, L, { at: [x, AL.tY - W / 2 - 1.4, i % 2 ? 2.6 : 1.2], ax: [0, -1, 0], len: 1.2, r: 0.42, a: 'ALBR-02', u: 'bridle' }));
  box(F, { c: [-20, AL.tY, 0], s: [8, W + 2.6, 3.2], col: [170, 196, 206], a: 'ALTL-01', u: 'level', cut: true }); /* degreaser and rinse */
  tank(F, L, { at: [-20, AL.tY + 6, 0], r: 1.2, h: 2.6, col: C.white, a: 'ALTL-01', u: 'level' });
  box(F, { c: [-8, AL.tY, 0], s: [6, W + 2.2, 1.0], col: C.green, a: 'ALTL-01', u: 'level' });
  [-1, 1].forEach(s => box(F, { c: [-8, AL.tY + s * (W / 2 + 0.7), 0], s: [6, 0.7, 4.4], col: C.green, a: 'ALTL-01', u: 'level' }));
  box(F, { c: [-8, AL.tY, 3.6], s: [6, W + 2.2, 0.8], col: C.green, a: 'ALTL-01', u: 'level' });
  box(F, { c: [4, AL.tY, 0], s: [4, W + 2, 1.2], col: [96, 118, 150], a: 'ALTL-01', u: 'level' }); /* exit bridle */
  sis(F, L, 16, AL.tY, 2, { sisA: 'ALSIS-01', top: 'ALCAM-T', bot: 'ALCAM-B', u: 'vision', n: 4 });
  reelStatic(F, L, 34, AL.tY, 2.4, { a: 'ALTL-01', u: 'exit' });
  strip(F, alTllPath, AL.tY, STRIP, 'ALTL-01', 'tll');
  services(F, L, [30, 14, 0], { gpu: 'AL-GPU', inc: 'AL-INC', u: 'svc' });
  mkLine(L)([[30, 10.5, 3.6], [24, -2, 5], [16, AL.tY - W / 2 - 1.4, 2]], 0.08, [60, 120, 200], { u: 'vision', dash: true, op: 0.8 }); /* fibre to the station */
}
function dynAl(F, L, t, V, motion) {
  const vm = V.r('ALCM-01', 'speed', 600) / 60, vt = V.r('ALTL-01', 'speed', 120) / 60; const rm = motion ? t * vm * 0.4 : 0, rt = motion ? t * vt * 0.8 : 0;
  standRolls(F, -24, AL.mY, 2, { a: 'ALCM-01', u: 'mill', rot: rm, six: true });
  reel(F, L, -44, AL.mY, 2.4, 1.6, { a: 'ALCM-01', u: 'mill', rot: -rm * 0.2 }); reel(F, L, -2, AL.mY, 2.4, 1.2, { a: 'ALCM-01', u: 'mill', rot: -rm * 0.25, side: -1 });
  [[-32, 1.2], [-30, 2.6], [-28, 1.2]].forEach(([x, z], i) => roll(F, x, AL.tY, z + (i % 2 ? 0.55 : -0.55), 0.55, { a: 'ALBR-02', u: 'bridle', rot: (i % 2 ? -1 : 1) * rt, col: [178, 142, 92] }));
  for (let k = 0; k < 7; k++) roll(F, -10.4 + k * 0.8, AL.tY, 2 + (k % 2 ? 0.25 : -0.25), 0.22, { a: 'ALTL-01', u: 'level', rot: (k % 2 ? -1 : 1) * rt * 3 });
  reel(F, L, -46, AL.tY, 2.4, 1.4, { a: 'ALTL-01', u: 'tll', rot: -rt * 0.3 }); reel(F, L, 34, AL.tY, 2.4, 1.3, { a: 'ALTL-01', u: 'exit', rot: -rt * 0.3, side: -1 });
  stripRun(L, alMillPath, AL.mY, motion ? t : 0, Math.min(5, vm / 2), 'mill'); stripRun(L, alTllPath, AL.tY, motion ? t : 0, Math.min(3, vt / 2), 'tll');
}
const marksAl = (V, t, cut, motion) => [...sisMarks(V, 16, AL.tY, 2, 'ALCAM-T', 'ALCAM-B', 4), ...defectMarks(V, t, motion, alTllPath, AL.tY, 62, 'ALSIS-01', 1.2, 6.46), ...svcMarks(V, [30, 14, 0], 'AL-GPU'),
  { p: [-24, AL.mY, 6.2], kind: 'steam', r: 0.9 + 0.3 * Math.sin(t * 1.3), o: 0.4 }, { p: [-24, AL.mY, 13.6], kind: 'steam', r: 1.1, o: 0.3 }];

/* ================= Tandem cold mill (Khopoli) ================= */
const CR = { y: 0, z: 2.2 };
const STX = [-18, -10, -2, 6, 14];
const crPath = [[-74, 2.6], [-66, 2.2], [-34, 2.2], [-28, 2.2], [32, 2.2], [40, 2.6]];
function sceneCr(F, L) {
  shed(F, L, { x0: -80, y0: -16, x1: 52, y1: 18, h: 15, bay: 12, u: 'hall', crane: true });
  quad(F, [[-80, -16, 0.01], [52, -16, 0.01], [52, 18, 0.01], [-80, 18, 0.01]], { col: [186, 188, 186], u: 'hall', bias: -1000 });
  /* pickling line ahead of the mill: payoff, welder, acid tanks, rinse, dryer */
  reelStatic(F, L, -74, CR.y, 2.6, { u: 'pickle' }); box(F, { c: [-68, CR.y, 0], s: [2, W + 2, 2.2], col: C.dark, u: 'pickle' });
  for (let k = 0; k < 4; k++) box(F, { c: [-60 + k * 7, CR.y, 0], s: [6.4, W + 2.4, 2.6], col: k < 3 ? [150, 110, 140] : [150, 186, 206], u: 'pickle', cut: true });
  [-56, -46].forEach(x => tank(F, L, { at: [x, CR.y + 7, 0], r: 1.4, h: 4, col: [160, 120, 150], u: 'pickle' }));
  box(F, { c: [-31, CR.y, 0], s: [4, W + 2, 3], col: [200, 190, 170], u: 'pickle' });
  /* five stands */
  STX.forEach((x, i) => standHousing(F, L, x, CR.y, CR.z, { a: 'CRM-S' + (i + 1), u: 's' + (i + 1), h: 7.5 }));
  /* emulsion system: tanks, pumps, header to the stands */
  [-12, -4, 4].forEach(x => tank(F, L, { at: [x, CR.y - 10, 0], r: 1.8, h: 3.2, col: [226, 220, 200], a: 'CREM-01', u: 'emul', heat: V => V.r('CREM-01', 'temp', 52) }));
  [-14, -8, -2].forEach(x => pump(F, L, { at: [x, CR.y - 6.5, 0], a: 'CREM-01', u: 'emul' }));
  mkLine(L)([[-16, CR.y - 5.6, 1.2], [-16, CR.y - 3, 6.6], [16, CR.y - 3, 6.6]], 0.2, [226, 220, 200], { a: 'CREM-01', u: 'emul', flow: 'emul' });
  STX.forEach(x => mkLine(L)([[x, CR.y - 3, 6.6], [x, CR.y - 1, 4.6]], 0.12, [226, 220, 200], { a: 'CREM-01', u: 'emul' }));
  /* mill exit: SIS, shear, tension reel */
  sis(F, L, 22, CR.y, CR.z, { sisA: 'CRSIS-01', top: 'CRCAM-T', bot: 'CRCAM-B', u: 'vision', n: 4 });
  box(F, { c: [29, CR.y, 0], s: [1.6, W + 2, 2.6], col: C.dark, a: 'CRM-EX', u: 'exit' });
  reelStatic(F, L, 40, CR.y, 2.6, { a: 'CRM-EX', u: 'exit' });
  strip(F, crPath, CR.y, x => x < -34 ? [150, 140, 128] : x < -28 ? [176, 180, 186] : STRIP, null, 'line');
  services(F, L, [26, 12, 0], { gpu: 'CR-GPU', inc: 'CR-INC', u: 'svc' });
  mkLine(L)([[26, 8.5, 3.6], [22, 3, 5], [22, CR.y - W / 2 - 2.4, 2]], 0.08, [60, 120, 200], { u: 'vision', dash: true, op: 0.8 });
}
function dynCr(F, L, t, V, motion) {
  const v = V.r('CRM-EX', 'speed', 900) / 60; const r = motion ? t * v * 0.25 : 0;
  STX.forEach((x, i) => standRolls(F, x, CR.y, CR.z, { a: 'CRM-S' + (i + 1), u: 's' + (i + 1), rot: r * (1 + i * 0.35) }));
  reel(F, L, -74, CR.y, 2.6, 1.7, { u: 'pickle', rot: -r * 0.1, col: [150, 140, 128] }); reel(F, L, 40, CR.y, 2.6, 1.5, { a: 'CRM-EX', u: 'exit', rot: -r * 0.2, side: -1 });
  stripRun(L, crPath, CR.y, motion ? t : 0, Math.min(5, v / 3), 'line');
}
const marksCr = (V, t, cut, motion) => {
  const out = [...sisMarks(V, 22, CR.y, CR.z, 'CRCAM-T', 'CRCAM-B', 4), ...defectMarks(V, t, motion, crPath, CR.y, 99, 'CRSIS-01', 2, 11.02), ...svcMarks(V, [26, 12, 0], 'CR-GPU')];
  STX.forEach((x, i) => out.push({ p: [x, CR.y, CR.z + 0.4], kind: 'steam', r: 0.6 + 0.2 * Math.sin(t * 1.7 + i), o: 0.35 }));
  /* chatter marks from stand 5 repeat on the strip at the work-roll pitch */
  if (V.r('CRM-S5', 'mark_rep', 0) > 1.5) for (let k = 0; k < 4; k++) { const s = 82 + frac(k / 4 + (motion ? t * 0.08 : 0)) * 14; const [x, z] = pathPt(crPath, s); out.push({ p: [x, CR.y, z + 0.05], kind: 'led', r: 0.22, col: '#e5484d' }); }
  return out;
};

/* ================= Colour coating line 1 (Ranjangaon) ================= */
const CC = { y: 0 };
const PAINT = [70, 108, 150];
const ccPath = [[-66, 2.6], [-58, 2], [-54, 2], [-54, 8], [-50, 8], [-50, 2], [-24, 2], [-20, 2.4], [-16, 2.4], [-2, 2.4], [2, 2.4], [36, 2.4], [42, 2], [64, 2], [64, 8], [68, 8], [68, 2], [74, 2.6]];
function sceneCc(F, L) {
  shed(F, L, { x0: -72, y0: -14, x1: 80, y1: 18, h: 13, bay: 12, u: 'hall' });
  quad(F, [[-72, -14, 0.01], [80, -14, 0.01], [80, 18, 0.01], [-72, 18, 0.01]], { col: [186, 188, 186], u: 'hall', bias: -1000 });
  reelStatic(F, L, -66, CC.y, 2.6, { u: 'entry' });
  mkLine(L)([[-55, CC.y, 0], [-55, CC.y, 9], [-49, CC.y, 9], [-49, CC.y, 0]], 0.2, C.struct, { u: 'entry' }); /* entry accumulator tower */
  /* cleaning and pretreatment: alkali spray, brush, rinse, chem coater, dryer */
  ['alk', 'alk', 'rin', 'rin', 'chem'].forEach((k, i) => box(F, { c: [-44 + i * 4.4, CC.y, 0], s: [4, W + 2.4, 3], col: k === 'alk' ? [190, 200, 160] : k === 'rin' ? [150, 186, 206] : [200, 170, 140], a: 'CCCL-01', u: 'clean', cut: true }));
  tank(F, L, { at: [-40, CC.y + 6.5, 0], r: 1.3, h: 3, col: [200, 206, 170], a: 'CCCL-01', u: 'clean' }); tank(F, L, { at: [-34, CC.y + 6.5, 0], r: 1.3, h: 3, col: [170, 196, 210], a: 'CCCL-01', u: 'clean' });
  /* primer coater and primer oven */
  box(F, { c: [-20, CC.y, 0], s: [3, W + 2, 1.6], col: C.dark, u: 'prime' }); box(F, { c: [-9, CC.y, 0.8], s: [14, W + 2.6, 3.6], col: [206, 196, 180], u: 'prime', cut: true });
  /* finish coater (3-roll reverse coater with pick-up pan) */
  box(F, { c: [0, CC.y, 0], s: [3.4, W + 2.4, 1.3], col: C.green, a: 'CCFC-01', u: 'coat' });
  [-1, 1].forEach(s => box(F, { c: [0, CC.y + s * (W / 2 + 0.7), 0], s: [3.4, 0.6, 4], col: C.green, a: 'CCFC-01', u: 'coat' }));
  box(F, { c: [0, CC.y + W / 2 + 2.2, 0], s: [1.6, 1.6, 1.4], col: PAINT, a: 'CCFC-01', u: 'coat' }); /* paint drum and pump */
  /* finish oven: four zones, catenary strip inside; Cutaway shows zone heat */
  for (let k = 0; k < 4; k++) box(F, { c: [6 + k * 7.6 + 3.8, CC.y, 0.8], s: [7.4, W + 3, 3.6], col: [214, 206, 192], a: 'CCOV-02', u: 'oven', cut: true, heat: V => [V.r('CCOV-02', 'zone3', 320) - 90, V.r('CCOV-02', 'zone3', 320) - 40, V.r('CCOV-02', 'zone3', 320), V.r('CCOV-02', 'pmt', 232) + 20][k] });
  [10, 26].forEach(x => { cyl(F, [x, CC.y + 1.4, 4.4], [x, CC.y + 1.4, 12], 0.5, { col: C.steel, a: 'CCOV-02', u: 'oven' }, 10); });
  box(F, { c: [20, CC.y + 7, 0], s: [6, 3, 3.4], col: [170, 176, 184], a: 'CCOV-02', u: 'oven' }); /* RTO incinerator */
  box(F, { c: [39, CC.y, 0], s: [3, W + 2.4, 2.4], col: [150, 186, 206], u: 'cool', cut: true }); /* water quench */
  /* colour and film gauge */
  mkLine(L)([[44.6, CC.y - W / 2 - 1, 0], [44.6, CC.y - W / 2 - 1, 4.4], [44.6, CC.y + W / 2 + 1, 4.4], [44.6, CC.y + W / 2 + 1, 0]], 0.2, C.orange, { a: 'CCSP-01', u: 'colour' });
  box(F, { c: [44.6, CC.y, 3.4], s: [0.8, 0.8, 0.8], col: [60, 64, 72], a: 'CCSP-01', u: 'colour' });
  sis(F, L, 52, CC.y, 2, { sisA: 'CCSIS-01', top: 'CCCAM-T', bot: 'CCCAM-B', u: 'vision', n: 3 });
  mkLine(L)([[63, CC.y, 0], [63, CC.y, 9], [69, CC.y, 9], [69, CC.y, 0]], 0.2, C.struct, { a: 'CCEX-01', u: 'exit' }); /* exit accumulator */
  reelStatic(F, L, 74, CC.y, 2.6, { a: 'CCEX-01', u: 'exit' });
  strip(F, ccPath, CC.y, x => x < -24 ? STRIP : x < 0 ? [176, 186, 176] : PAINT, null, 'line');
  services(F, L, [52, 11, 0], { gpu: 'CC-GPU', inc: 'CC-INC', u: 'svc' });
  mkLine(L)([[52, 7.5, 3.6], [52, CC.y - W / 2 - 2.4, 2]], 0.08, [60, 120, 200], { u: 'vision', dash: true, op: 0.8 });
}
function dynCc(F, L, t, V, motion) {
  const v = V.r('CCEX-01', 'speed', 120) / 60; const r = motion ? t * v * 0.9 : 0;
  roll(F, -0.8, CC.y, 2.4 + 0.42, 0.42, { a: 'CCFC-01', u: 'coat', rot: -r * 1.3, col: [60, 62, 66] }); roll(F, 0.4, CC.y, 2.4 + 0.42, 0.42, { a: 'CCFC-01', u: 'coat', rot: r * 1.3, col: PAINT });
  roll(F, 0.4, CC.y, 1.3 + 0.38, 0.38, { a: 'CCFC-01', u: 'coat', rot: -r, col: C.steel }); roll(F, 0.6, CC.y, 2.4 - 0.5, 0.48, { a: 'CCFC-01', u: 'coat', rot: r, col: [180, 120, 80] });
  reel(F, L, -66, CC.y, 2.6, 1.5, { u: 'entry', rot: -r * 0.3 }); reel(F, L, 74, CC.y, 2.6, 1.4, { a: 'CCEX-01', u: 'exit', rot: -r * 0.3, side: -1, col: PAINT });
  stripRun(L, ccPath, CC.y, motion ? t : 0, Math.min(3, v / 2), 'line');
}
const marksCc = (V, t, cut, motion) => [...sisMarks(V, 52, CC.y, 2, 'CCCAM-T', 'CCCAM-B', 3), ...defectMarks(V, t, motion, ccPath, CC.y, 124, 'CCSIS-01', 1.2, 4.94), ...svcMarks(V, [52, 11, 0], 'CC-GPU'),
  ...(cut ? [0, 1, 2, 3].map(k => ({ p: [6 + k * 7.6 + 3.8, CC.y, 2.6], kind: 'glow', r: 3.2 + k * 0.3, o: 0.55 + k * 0.1 })) : []),
  { p: [10, CC.y + 1.4, 12.6], kind: 'steam', r: 0.9, o: 0.25 }, { p: [26, CC.y + 1.4, 12.6], kind: 'steam', r: 0.9, o: 0.25 }];

/* ================= boards ================= */
const camCalls = (sisA, top, bot) => [[sisA, 'defects_k', 'Defects /1,000 m²'], [sisA, 'severe', 'Severe per coil'], [sisA, 'edge_def', 'Edge defects'], [sisA, 'latency', 'Latency'], [top, 'conf', 'Top bank confidence'], [bot, 'conf', 'Bottom bank confidence'], [bot, 'lens', 'Bottom lens fouling'], [top, 'illum', 'Top illumination']];
const svcCalls = (gpu, inc) => [[gpu, 'util', 'GPU load'], [gpu, 'temp', 'GPU temp'], [gpu, 'queue', 'Frame queue'], [inc, 'load', 'Incomer load'], [inc, 'pf', 'Power factor']];
const al = {
  title: '3D twin · aluminium cold mill 1 and tension levelling line 1 · Bharuch · live', note: '3D model from the line layout (lengths shortened); values from the mill, bridle, leveller, inspection station and cameras. Strip runs at line speed; defects found by the station ride the strip to the recoiler.',
  build: sceneAl, dyn: dynAl, marks: marksAl, yaw: -0.35, pitch: 0.7, tmax: 120, shadows: false, flowCol: { strip: '#c4c8ce', emul: '#e2dcc8' },
  views: { all: { label: 'Both lines', tgt: [6, 1, 2], dist: 118 }, mill: { label: 'Cold mill', assets: ['ALCM-01'], tgt: [-24, 12, 3], dist: 34, yaw: 2.85, pitch: 0.32 }, trim: { label: 'Trimmer', assets: ['ALTR-01'], distK: 1.3 }, bridle: { label: 'Bridle 2', assets: ['ALBR-02'], distK: 1.2 },
    level: { label: 'Leveller', assets: ['ALTL-01'], distK: 1.0 }, vision: { label: 'Vision', assets: ['ALSIS-01', 'ALCAM-T', 'ALCAM-B'], distK: 1.4, yaw: -0.9, pitch: 0.35 }, svc: { label: 'Server', assets: ['AL-GPU', 'AL-INC'], distK: 1.1 } },
  tags: { mill: 'Cold mill 1 · 6-high', trim: 'Side trimmer', tll: 'Levelling line payoff', bridle: 'Entry bridle 2', level: 'Degreaser and leveller', vision: 'Surface inspection', exit: 'Recoiler', svc: 'Vision server', svci: 'Incomer 33 kV' },
  calls: { all: [['ALCM-01', 'mark_rep', 'Mill roll marks'], ['ALBR-02', 'slip', 'Bridle 2 slip'], ['ALSIS-01', 'defects_k', 'Defect density'], ['ALSIS-01', 'edge_def', 'Edge defects'], ['ALTR-01', 'burr', 'Trim burr'], ['ALTL-01', 'speed', 'Line speed']],
    mill: [['ALCM-01', 'speed', 'Mill speed'], ['ALCM-01', 'force', 'Roll force'], ['ALCM-01', 'oil_conc', 'Rolling oil'], ['ALCM-01', 'mark_rep', 'Roll marks']], trim: [['ALTR-01', 'burr', 'Burr'], ['ALTR-01', 'clearance', 'Knife clearance'], ['ALTR-01', 'trim', 'Trim width']],
    bridle: [['ALBR-02', 'slip', 'Slip'], ['ALBR-02', 'current', 'Drive current'], ['ALBR-02', 'vib', 'Vibration']], level: [['ALTL-01', 'speed', 'Speed'], ['ALTL-01', 'tension', 'Tension'], ['ALTL-01', 'thick', 'Thickness'], ['ALTL-01', 'width', 'Width']],
    vision: camCalls('ALSIS-01', 'ALCAM-T', 'ALCAM-B'), svc: svcCalls('AL-GPU', 'AL-INC') },
  info: { all: ['Aluminium sheet · Bharuch', 'Cold mill 1 (6-high, 1,850 mm) rolls to gauge and trims the edges; the tension levelling line degreases and flattens the strip. The surface inspection station at the levelling line exit has four top and four bottom cameras under LED light bars.',
    [['ALSIS-01', 'defects_k', 'Defect density'], ['ALSIS-01', 'severe', 'Severe per coil'], ['ALBR-02', 'slip', 'Bridle 2 slip'], ['ALCM-01', 'mark_rep', 'Mill roll marks'], ['ALTR-01', 'burr', 'Trim burr'], ['AL-GPU', 'util', 'GPU load']]] },
  flows: [['Strip', 'strip']], flowNote: 'Blue cones: camera fields of view; amber and red dots: defects found on the strip',
  watch: { all: 'Bridle slip leaves scratch bands that the station reports as rising defect density in one lane. Edge defects with a rising burr point at worn trimmer knives. Roll marks repeating at the work-roll pitch mean a roll change on the mill.' },
};
const cr = {
  title: '3D twin · pickling line and 5-stand tandem cold mill · Khopoli · live', note: '3D model from the line layout (lengths shortened); values from the stands, emulsion system, mill exit and inspection station. Stand rolls turn faster stand by stand as the strip thins.',
  build: sceneCr, dyn: dynCr, marks: marksCr, yaw: -0.3, pitch: 0.7, tmax: 120, shadows: false, flowCol: { strip: '#c4c8ce', emul: '#e2dcc8' },
  views: { all: { label: 'Line', tgt: [-12, 0, 2], dist: 138 }, stands: { label: 'Stands', assets: STX.map((x, i) => 'CRM-S' + (i + 1)), distK: 1.0 }, s5: { label: 'Stand 5', assets: ['CRM-S5'], distK: 2.0, yaw: -0.25, pitch: 0.3 }, emul: { label: 'Emulsion', assets: ['CREM-01'], distK: 1.1 },
    vision: { label: 'Vision', assets: ['CRSIS-01', 'CRCAM-T', 'CRCAM-B'], distK: 1.4, yaw: -0.9, pitch: 0.35 }, exit: { label: 'Exit', assets: ['CRM-EX'], distK: 1.3 }, svc: { label: 'Server', assets: ['CR-GPU', 'CR-INC'], distK: 1.1 } },
  tags: { pickle: 'Pickling line', s1: 'Stand 1', s3: 'Stand 3', s5: 'Stand 5 · finishing', emul: 'Emulsion system', vision: 'Surface inspection', exit: 'Tension reel', svc: 'Vision server', svci: 'Incomer 132 kV' },
  calls: { all: [['CRM-S5', 'mark_rep', 'Stand 5 roll marks'], ['CRM-S5', 'vib', 'Stand 5 vibration'], ['CRSIS-01', 'defects_k', 'Defect density'], ['CRCAM-B', 'lens', 'Bottom lens fouling'], ['CREM-01', 'conc', 'Emulsion'], ['CRM-EX', 'speed', 'Exit speed']],
    stands: STX.map((x, i) => ['CRM-S' + (i + 1), 'force', 'S' + (i + 1) + ' force']), s5: [['CRM-S5', 'force', 'Roll force'], ['CRM-S5', 'vib', 'Vibration'], ['CRM-S5', 'mark_rep', 'Roll marks']],
    emul: [['CREM-01', 'conc', 'Concentration'], ['CREM-01', 'temp', 'Temperature'], ['CREM-01', 'iron', 'Iron fines']], exit: [['CRM-EX', 'speed', 'Speed'], ['CRM-EX', 'thick', 'Thickness'], ['CRM-EX', 'tension', 'Tension'], ['CRM-EX', 'width', 'Width']],
    vision: camCalls('CRSIS-01', 'CRCAM-T', 'CRCAM-B'), svc: svcCalls('CR-GPU', 'CR-INC') },
  info: { all: ['Cold rolled steel · Khopoli', 'Hot band is pickled in three acid tanks, rinsed and dried, then reduced in five 4-high stands with emulsion cooling. The inspection station between stand 5 and the tension reel has four top and four bottom cameras.',
    [['CRSIS-01', 'defects_k', 'Defect density'], ['CRM-S5', 'mark_rep', 'Stand 5 roll marks'], ['CRM-S5', 'vib', 'Stand 5 vibration'], ['CRCAM-B', 'conf', 'Bottom bank confidence'], ['CREM-01', 'iron', 'Emulsion iron'], ['CRM-EX', 'speed', 'Exit speed']]] },
  flows: [['Strip', 'strip'], ['Emulsion', 'emul']], flowNote: 'Red marks on the strip: roll marks repeating from stand 5',
  watch: { all: 'Marks repeating at the work-roll circumference come from one stand: the repeat length names it. Rising stand vibration with roll marks is chatter. A fouled bottom lens shows as falling confidence on the bottom bank only; purge air pressure is the first check.' },
};
const cc = {
  title: '3D twin · colour coating line 1 · 2-coat 2-bake · Ranjangaon · live', note: '3D model from the line layout (lengths shortened); values from cleaning, coater, oven, colour gauge, inspection station and cameras. Cutaway opens the cleaning section and the oven zones.',
  build: sceneCc, dyn: dynCc, marks: marksCc, yaw: -0.3, pitch: 0.7, tmax: 360, shadows: false, flowCol: { strip: '#c4c8ce', emul: '#e2dcc8' },
  views: { all: { label: 'Line', tgt: [6, 2, 2], dist: 150 }, clean: { label: 'Cleaning', assets: ['CCCL-01'], distK: 1.1 }, coat: { label: 'Coater', assets: ['CCFC-01'], distK: 1.4 }, oven: { label: 'Oven', assets: ['CCOV-02'], distK: 1.0 },
    colour: { label: 'Colour', assets: ['CCSP-01'], distK: 1.5 }, vision: { label: 'Vision', assets: ['CCSIS-01', 'CCCAM-T', 'CCCAM-B'], distK: 1.4, yaw: -0.9, pitch: 0.35 }, exit: { label: 'Exit', assets: ['CCEX-01'], distK: 1.1 }, svc: { label: 'Server', assets: ['CC-GPU', 'CC-INC'], distK: 1.1 } },
  tags: { entry: 'Entry and accumulator', clean: 'Cleaning and pretreatment', prime: 'Primer coat and oven', coat: 'Finish coater', oven: 'Finish oven', colour: 'Colour gauge', vision: 'Surface inspection', exit: 'Exit and recoiler', svc: 'Vision server', svci: 'Incomer 33 kV' },
  calls: { all: [['CCSP-01', 'delta_e', 'Colour ΔE'], ['CCOV-02', 'pmt', 'Peak metal temp'], ['CCOV-02', 'zone3', 'Oven zone 3'], ['CCSP-01', 'gloss', 'Gloss'], ['CCSIS-01', 'defects_k', 'Defect density'], ['CCEX-01', 'speed', 'Line speed']],
    clean: [['CCCL-01', 'alkali', 'Alkali'], ['CCCL-01', 'rinse_cond', 'Rinse conductivity'], ['CCCL-01', 'cleanliness', 'Cleanliness']], coat: [['CCFC-01', 'app_ratio', 'Applicator ratio'], ['CCFC-01', 'visc', 'Paint viscosity'], ['CCFC-01', 'nip', 'Nip load']],
    oven: [['CCOV-02', 'pmt', 'Peak metal temp'], ['CCOV-02', 'zone3', 'Zone 3'], ['CCOV-02', 'lel', 'Solvent LEL'], ['CCOV-02', 'gas', 'Gas']], colour: [['CCSP-01', 'delta_e', 'ΔE'], ['CCSP-01', 'gloss', 'Gloss'], ['CCSP-01', 'dft', 'Film thickness']],
    exit: [['CCEX-01', 'speed', 'Speed'], ['CCEX-01', 'thick', 'Thickness'], ['CCEX-01', 'tension', 'Tension']], vision: camCalls('CCSIS-01', 'CCCAM-T', 'CCCAM-B').slice(0, 6), svc: svcCalls('CC-GPU', 'CC-INC') },
  info: { all: ['Colour coating line 1 · Ranjangaon', 'Galvanised strip is cleaned and pretreated, primed and baked, then finish-coated on a reverse roll coater and cured in a four-zone oven. The colour gauge reads ΔE, gloss and film thickness; the inspection station has three top and three bottom cameras.',
    [['CCSP-01', 'delta_e', 'Colour ΔE'], ['CCOV-02', 'pmt', 'Peak metal temp'], ['CCSP-01', 'gloss', 'Gloss'], ['CCFC-01', 'visc', 'Paint viscosity'], ['CCSIS-01', 'defects_k', 'Defect density'], ['CC-GPU', 'util', 'GPU load']]] },
  flows: [['Strip', 'strip']], flowNote: 'Strip turns blue after the finish coater; amber and red dots are defects found by the station',
  watch: { all: 'Colour drift with peak metal temperature falling is under-cure: gloss rises and ΔE follows. Viscosity drift at the coater shows as film thickness first. Defect clusters in one lane after the oven are usually pick-up from a dirty roll.' },
};
export default twinBoards({ 'twin-al': al, 'twin-crm': cr, 'twin-ccl': cc });
