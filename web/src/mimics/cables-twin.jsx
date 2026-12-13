/* Conductors and cables: 3D twins of the whole works. The aluminium rod mill is one continuous process (shaft
   furnace, holding furnace, casting wheel, 15-stand mill, quench and coiler). The machine shops are shown as groups of
   at most five machines: aluminium drawing and the three conductor stranders, copper drawing and bunching, the three
   insulation lines, the laying-up, armouring and sheath lines; the CCV line is drawn whole with its catenary tube, and
   the routine test bay, drum yard and utilities close the set. Cable and wire move at the live line speed. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, mkLine, frac, clamp } from './twin-geo.js';
import { shed, tank, motor, pump, compressor, chiller, transformer, switchgear, coolingTowerDyn, coolingTower, camera, cctv, cabinet, stackLight, conveyor } from './twin-kit.js';
import { structure } from './twin-energy.js';
import { floorQuad, hut } from './twin-process.js';

const ZC = 1.2; const CAB = [52, 56, 62]; const CU = [196, 120, 70]; const AL = [190, 196, 204]; const HOTROD = [240, 150, 70];
const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const sp = (V, a, tag, d, k = 1 / 60) => clamp(V.r(a, tag, d) * k, 0.15, 3);

/* ---------- shared machine parts (lines run along +x, operator side -y) ---------- */
/** Cable drum on an A-frame stand; axis along y. */
function drum(F, L, { at, r = 1.1, w = 0.9, a, u, col = C.wood, core = CAB, stand = true }) {
  const [x, y] = at; const z = r + 0.15;
  [-1, 1].forEach(s => cyl(F, [x, y + s * w / 2 - 0.05, z], [x, y + s * w / 2 + 0.05, z], r, { col, a, u }, 16));
  cyl(F, [x, y - w / 2, z], [x, y + w / 2, z], r * 0.74, { col: core, a, u }, 14);
  if (stand) { const ln = mkLine(L); [-1, 1].forEach(s => ln([[x - r * 0.8, y + s * (w / 2 + 0.25), 0], [x, y + s * (w / 2 + 0.25), z], [x + r * 0.8, y + s * (w / 2 + 0.25), 0]], 0.14, C.struct, { a, u })); }
}
/** Capstan or bull wheel: wheel on a base, axis along y. */
function capstan(F, { at, r = 0.8, a, u, col = C.green }) {
  const [x, y] = at; box(F, { c: [x, y + 0.5, 0], s: [r * 2 + 0.4, 1.2, ZC - 0.1], col, a, u });
  cyl(F, [x, y - 0.35, ZC + r * 0.3], [x, y + 0.05, ZC + r * 0.3], r, { col: C.steel, stripe: 2, a, u }, 18);
}
/** Single-screw extruder: crosshead on the cable line, barrel at right angles towards -y, gearbox, motor, hopper. */
function extruder(F, L, { at, a, u, len = 4.2, r = 0.26, col = C.blue, heat, dryer }) {
  const [x, y] = at;
  lathe(F, { o: [x - 0.6, y, ZC], ax: [1, 0, 0], prof: [[0.2, 0], [0.48, 0.25], [0.48, 0.95], [0.16, 1.2]], seg: 14, cap0: true, cap1: true, col: C.steel, a, u, heat });
  lathe(F, { o: [x, y - 0.45, ZC], ax: [0, -1, 0], prof: [[r, 0], [r, len]], seg: 12, col: C.steel, a, u, cut: true, heat });
  for (let k = 0; k < 4; k++) lathe(F, { o: [x, y - 0.8 - k * (len - 0.8) / 4, ZC], ax: [0, -1, 0], prof: [[r + 0.12, 0], [r + 0.12, 0.5]], seg: 12, cap0: true, cap1: true, col: [176, 112, 92], a, u, heat });
  box(F, { c: [x, y - 0.45 - len / 2, 0], s: [1.0, len, ZC - r - 0.05], col: C.panel, a, u });
  box(F, { c: [x, y - len - 1.1, 0], s: [1.3, 1.3, 1.9], col, a, u });
  motor(F, L, { at: [x, y - len - 1.8, ZC], ax: [0, -1, 0], len: 1.4, r: 0.45, a, u, col });
  lathe(F, { o: [x, y - len + 0.4, ZC + 0.3], prof: [[0.1, 0], [0.55, 0.7], [0.55, 1.4], [0.2, 1.6]], seg: 12, cap1: true, col: C.white, a, u });
  if (dryer) lathe(F, { o: [x + 1.4, y - len + 0.4, 0], prof: [[0.5, 0], [0.5, 2.6], [0.2, 3]], seg: 12, cap0: true, cap1: true, col: [200, 190, 160], a, u });
}
/** Water trough on legs. */
function trough(F, L, { x0, x1, y, a, u, col = [120, 160, 196], heat }) {
  box(F, { c: [(x0 + x1) / 2, y, ZC - 0.35], s: [x1 - x0, 0.7, 0.55], col, a, u, cut: true, heat });
  const ln = mkLine(L); for (let x = x0 + 0.4; x < x1; x += 3) [-0.3, 0.3].forEach(dy => ln([[x, y + dy, 0], [x, y + dy, ZC - 0.35]], 0.1, C.struct, { a, u }));
}
const ring = (F, at, r0, r1, w, opt) => lathe(F, { o: [at[0] - w / 2, at[1], ZC], ax: [1, 0, 0], prof: [[r1, 0], [r1, w]], seg: 14, cap0: true, cap1: true, ...opt });
const cable = (L, pts, w, col, o) => mkLine(L)(pts, w, col, o);
/** Moving print or wire marks along a straight run. */
const dashes = (L, x0, x1, y, z, v, t, { col = [235, 235, 240], step = 1.4, w = 0.07, a, u } = {}) => { const off = frac(t * v / step) * step; for (let x = x0 + off; x < x1 - 0.1; x += step) mkLine(L)([[x, y, z + 0.02], [Math.min(x1, x + 0.45), y, z + 0.02]], w, col, { a, u }); };
/** Rigid or tubular cage with bobbins; bobbins turn in dyn. */
function cage(F, L, { x0, x1, y, r = 1.25, a, u, col = C.blue }) {
  [x0, x1].forEach(x => lathe(F, { o: [x - 0.12, y, ZC + 0.4], ax: [1, 0, 0], prof: [[r, 0], [r, 0.24]], seg: 18, cap0: true, cap1: true, col, a, u }));
  const ln = mkLine(L); for (let k = 0; k < 6; k++) { const th = k * Math.PI / 3; ln([[x0, y + r * Math.cos(th), ZC + 0.4 + r * Math.sin(th)], [x1, y + r * Math.cos(th), ZC + 0.4 + r * Math.sin(th)]], 0.08, col, { a, u }); }
  [x0, x1].forEach(x => box(F, { c: [x, y, 0], s: [0.6, 1.8, ZC + 0.4 - r], col: C.dark, a, u }));
}
function cageDyn(F, { x0, x1, y, r = 1.25, n = 6, a, u, t, w, col = AL }) {
  const ang = t * w; const len = (x1 - x0) * 0.8;
  for (let k = 0; k < n; k++) { const th = ang + k * Math.PI * 2 / n; const yy = y + r * 0.66 * Math.cos(th), zz = ZC + 0.4 + r * 0.66 * Math.sin(th); cyl(F, [x0 + (x1 - x0 - len) / 2, yy, zz], [x1 - (x1 - x0 - len) / 2, yy, zz], 0.22, { col, a, u }, 6); }
}
/** Wire drawing machine: housing with stepped cone capstans on top, annealer and spooler after it. */
function drawMachine(F, L, { at, a, u, len = 6, col = [200, 204, 208], cones = 2, anneal = true, spool = true }) {
  const [x, y] = at;
  box(F, { c: [x + len / 2, y, 0], s: [len, 2.2, 1.5], col, a, u });
  for (let k = 0; k < cones; k++) lathe(F, { o: [x + 1.4 + k * (len - 2.8) / Math.max(1, cones - 1), y - 0.9, 1.9], ax: [0, 1, 0], prof: [[0.35, 0], [0.35, 0.35], [0.5, 0.35], [0.5, 0.7], [0.65, 0.7], [0.65, 1.05], [0.8, 1.05], [0.8, 1.4]], seg: 14, cap0: true, cap1: true, col: C.steel, a, u });
  box(F, { c: [x + len / 2, y + 1.6, 0], s: [len * 0.7, 0.8, 1.2], col: C.panel, a, u });
  if (anneal) { box(F, { c: [x + len + 1.4, y, 0], s: [2.2, 1.5, 2.2], col: [204, 150, 90], a, u }); cabinet(F, { at: [x + len + 1.4, y + 1.4, 0], s: [1.2, 0.6, 2], a, u }); }
  if (spool) { const sx = x + len + (anneal ? 4 : 1.6); box(F, { c: [sx, y, 0], s: [2, 2, 1.0], col: C.green, a, u }); cyl(F, [sx, y - 0.55, 1.6], [sx, y + 0.55, 1.6], 0.6, { col: CU, a, u }, 14); }
}

/* ================= aluminium rod mill: the whole CCR line ================= */
const STANDS = Array.from({ length: 15 }, (_, k) => 25 + k * 1.6);
function sceneCCR(F, L) {
  floorQuad(F, -10, -9, 82, 10, 'ccr');
  shed(F, L, { x0: -8, y0: -7, x1: 80, y1: 8, h: 12, ridge: 1.4, bay: 8, u: 'ccr', crane: true });
  /* shaft melting furnace with skip hoist */
  lathe(F, { o: [0, 0, 0], prof: [[2.4, 0], [2.4, 2.4], [2.0, 2.4], [2.0, 10], [1.5, 11.2]], seg: 18, cap0: true, cap1: true, col: [150, 96, 78], a: 'MF-01', u: 'MF-01', cut: true, heat: V => V.r('MF-01', 'bath_temp', 760) });
  for (let k = 0; k < 3; k++) cyl(F, [-2.4, -1.2 + k * 1.2, 1.4], [-3.4, -1.2 + k * 1.2, 1.4], 0.22, { col: C.dark, a: 'MF-01', u: 'MF-01' }, 8);
  lathe(F, { o: [0, 0, 11.2], prof: [[0.8, 0], [0.8, 4]], seg: 10, cap1: true, col: [176, 172, 166], a: 'MF-01', u: 'MF-01' });
  mkLine(L)([[-7, 0, 0], [-1.6, 0, 10.8]], 0.3, C.yellow, { a: 'MF-01', u: 'MF-01' });
  /* launder to the holding furnace, then to the tundish */
  cable(L, [[2.4, 0, 1.6], [6.4, 0, 1.5]], 0.32, [220, 120, 50], { a: 'HF-01', u: 'HF-01', flow: 'melt', glow: true });
  box(F, { c: [9, 0, 0.3], s: [5, 3.6, 2.8], col: [150, 96, 78], a: 'HF-01', u: 'HF-01', cut: true, heat: V => V.r('HF-01', 'metal_temp', 745) });
  box(F, { c: [9, 0, 0], s: [5.6, 4.0, 0.3], col: C.dark, a: 'HF-01', u: 'HF-01' });
  cyl(F, [9, 1.4, 3.1], [9, 1.4, 6], 0.22, { col: C.dark, a: 'HF-01', u: 'HF-01' }, 8);
  cable(L, [[11.6, 0, 2.4], [15.4, 0, 2.6]], 0.32, [220, 120, 50], { a: 'HF-01', u: 'HF-01', flow: 'melt', glow: true });
  box(F, { c: [15.8, 0, 2.0], s: [0.9, 0.9, 0.8], col: [150, 96, 78], a: 'CW-01', u: 'CW-01' });
  /* casting wheel with steel belt and cooling sprays */
  box(F, { c: [18.4, 0.4, 0], s: [6, 3.2, 1.0], col: C.dark, a: 'CW-01', u: 'CW-01' });
  cyl(F, [18.4, -0.32, 3.4], [18.4, 0.32, 3.4], 2.4, { col: [150, 156, 164], stripe: 2, a: 'CW-01', u: 'CW-01', cut: true, heat: V => V.r('CW-01', 'bar_temp', 505) + 120 }, 24);
  mkLine(L)([[16.0, -0.36, 3.4], [16.2, -0.36, 1.5], [18.4, -0.36, 0.9], [21.0, -0.36, 1.4], [22.6, -0.36, 3.6], [21.6, -0.36, 5.6], [18.4, -0.36, 5.9]], 0.12, [120, 126, 134], { a: 'CW-01', u: 'CW-01' });
  box(F, { c: [18.4, 1.6, 1.0], s: [5.2, 0.8, 4.4], col: [120, 160, 196], a: 'CW-01', u: 'CW-01' });
  /* cast bar to the shear and the mill */
  cable(L, [[20.6, 0, 1.2], [24.2, 0, 1.0]], 0.34, HOTROD, { a: 'CW-01', u: 'CW-01', glow: true });
  box(F, { c: [22.6, 0, 0], s: [1.2, 1.4, 1.6], col: C.machine, a: 'CW-01', u: 'CW-01' });
  /* 15-stand rolling mill with gearboxes and main drive */
  STANDS.forEach((x, k) => { box(F, { c: [x, 0, 0], s: [1.15, 1.7, 2.1], col: k === 6 ? [214, 176, 70] : C.machine, a: 'RM-01', u: 'RM-01' }); box(F, { c: [x, 1.8, 0], s: [1.0, 1.5, 1.3], col: [120, 126, 134], a: 'RM-01', u: 'RM-01' }); });
  box(F, { c: [37, 3.4, 0], s: [24, 1.0, 0.8], col: C.dark, a: 'RM-01', u: 'RM-01' });
  motor(F, L, { at: [49.6, 3.4, 1.1], ax: [1, 0, 0], len: 2.6, r: 0.9, a: 'RM-01', u: 'RM-01', col: C.blue });
  tank(F, L, { at: [36, 6, 0], r: 1.1, h: 2.2, roof: 0.2, col: C.white, a: 'RM-01', u: 'RM-01' });
  pump(F, L, { at: [38.5, 6, 0], a: 'RM-01', u: 'RM-01', s: 0.8 });
  mkLine(L)([[36, 4.9, 2.2], [36, 2.8, 2.6], [48, 2.8, 2.6]], 0.12, [120, 170, 210], { a: 'RM-01', u: 'RM-01', flow: 'water' });
  cable(L, [[24.2, 0, 1.0], [48.6, 0, 1.0]], 0.16, HOTROD, { a: 'RM-01', u: 'RM-01', glow: true });
  /* quench tube, laying head, coil conveyor and coil */
  cyl(F, [49, 0, 1.0], [62, 0, 1.0], 0.38, { col: C.steel, a: 'CL-01', u: 'CL-01', cut: true, heat: V => V.r('CL-01', 'rod_temp', 80) }, 12);
  mkLine(L)([[50, 0.6, 0], [50, 0.6, 1.0]], 0.12, C.struct, { a: 'CL-01', u: 'CL-01' });
  for (let x = 52; x < 62; x += 3) mkLine(L)([[x, 0, 0], [x, 0, 0.62]], 0.14, C.struct, { a: 'CL-01', u: 'CL-01' });
  lathe(F, { o: [63.2, 0, 1.6], ax: [1, 0, 0.3], prof: [[0.3, 0], [0.9, 0.9], [0.9, 1.2]], seg: 14, cap0: true, cap1: true, col: C.machine, a: 'CL-01', u: 'CL-01' });
  box(F, { c: [63.6, 0, 0], s: [1.6, 1.6, 1.6], col: C.dark, a: 'CL-01', u: 'CL-01' });
  box(F, { c: [69, 0, 0], s: [9, 2.2, 0.6], col: C.dark, a: 'CL-01', u: 'CL-01' });
  lathe(F, { o: [75, 0, 0], prof: [[1.5, 0], [1.5, 1.6], [0.7, 1.6], [0.7, 0]], seg: 18, col: AL, a: 'CL-01', u: 'CL-01' });
  [[78, -3.5], [75, -4.2], [72, -4.0]].forEach(([x, y]) => lathe(F, { o: [x, y, 0], prof: [[1.3, 0], [1.3, 1.3], [0.6, 1.3], [0.6, 0]], seg: 16, col: AL, u: 'CL-01' }));
  /* cameras: rod surface after the mill, safety at the furnace */
  mkLine(L)([[57, -2.2, 0], [57, -2.2, 3.4], [57, -0.8, 3.4]], 0.1, C.struct, { a: 'RDV-01', u: 'RDV-01' });
  camera(F, L, { p: [57, -0.7, 3.2], look: [57, 0, 1.2], a: 'RDV-01', u: 'RDV-01', fov: 0.4 });
  cctv(F, L, { at: [5, -6.4, 0], look: [4, -1, 0], a: 'SFV-01', u: 'SFV-01', h: 6, fov: 1.0 });
}
function dynCCR(F, L, t, V, motion) {
  const w = motion ? V.r('CW-01', 'wheel_speed', 13.6) / 60 / 2.4 * 2 : 0;
  for (let k = 0; k < 6; k++) { const th = t * w + k * Math.PI / 3; mkLine(L)([[18.4, -0.4, 3.4], [18.4 + 2.2 * Math.cos(th), -0.4, 3.4 + 2.2 * Math.sin(th)]], 0.1, C.dark, { a: 'CW-01', u: 'CW-01' }); }
  const h = motion ? 0.5 - 0.5 * Math.cos(t * 0.35) : 0.3; const sx = -7 + 5.2 * h, sz = 10.6 * h;
  box(F, { c: [sx, 0, sz], s: [1.2, 1.2, 0.9], col: C.machine, a: 'MF-01', u: 'MF-01' });
  const v = motion ? sp(V, 'CL-01', 'throughput', 6.2, 0.4) : 0;
  for (let k = 0; k < 6; k++) { const x = 65 + frac(k / 6 + t * v / 9) * 9; lathe(F, { o: [x, 0, 0.6], prof: [[0.9, 0], [0.9, 0.1], [0.75, 0.1], [0.75, 0]], seg: 12, col: AL, a: 'CL-01', u: 'CL-01' }); }
}
function marksCCR(V, t) {
  const m = [glow([0, 0, 1.6], 18, 0.8, '#f59a3c'), glow([18.4, -0.5, 1.2], 8, 0.7, '#f5b06a'), blue([57, 0, 1.2])];
  if (V.r('RM-01', 'gearbox_vibration', 3) > 4.5) m.push(dot([STANDS[6], 1.8, 1.6], 'Stand 7 gearbox'));
  return [...m, ...stackLight([9, -2.4, 3.6], V.st('HF-01')), ...stackLight([37, -1.2, 2.6], V.st('RM-01'))];
}
const boardCCR = {
  title: '3D twin · aluminium rod mill · melting to coil · live', note: '3D model of the continuous casting and rolling line; values from the line PLC, the furnace gas meters, the gearbox vibration sensors, the rod gauge and the lab. Thermal and cutaway colour the furnaces, wheel and quench by live temperature.',
  build: sceneCCR, dyn: dynCCR, marks: marksCCR, yaw: -0.55, pitch: 0.42, shadows: false, tmax: 1000,
  views: { all: { label: 'Rod mill', tgt: [34, 0, 3], dist: 84 }, melt: { label: 'Melting', assets: ['MF-01', 'HF-01'], distK: 1.2 }, 'CW-01': { label: 'Caster', assets: ['CW-01'], distK: 1.3 }, 'RM-01': { label: 'Mill', assets: ['RM-01'], distK: 1.0 }, 'CL-01': { label: 'Coiler', assets: ['CL-01'], distK: 0.9 }, cams: { label: 'Cameras', assets: ['RDV-01', 'SFV-01'], distK: 0.8 } },
  tags: { 'MF-01': 'Shaft melting furnace', 'HF-01': 'Holding furnace', 'CW-01': 'Casting wheel', 'RM-01': '15-stand rolling mill', 'CL-01': 'Quench and coiler' },
  calls: { all: [['MF-01', 'bath_temp', 'Bath'], ['HF-01', 'metal_temp', 'Launder metal'], ['CW-01', 'bar_temp', 'Bar to mill'], ['RM-01', 'gearbox_vibration', 'Gearbox vibration'], ['CL-01', 'rod_dia', 'Rod diameter'], ['CL-01', 'conductivity', 'Conductivity']],
    melt: [['MF-01', 'bath_temp', 'Bath'], ['MF-01', 'melt_rate', 'Melt rate'], ['MF-01', 'sp_gas', 'Gas a tonne'], ['HF-01', 'metal_temp', 'Metal'], ['HF-01', 'hydrogen', 'Hydrogen'], ['HF-01', 'level', 'Level']],
    'CW-01': [['CW-01', 'wheel_speed', 'Casting speed'], ['CW-01', 'bar_temp', 'Bar temperature'], ['CW-01', 'cw_flow', 'Cooling water'], ['CW-01', 'belt_life', 'Belt life']],
    'RM-01': [['RM-01', 'load', 'Load'], ['RM-01', 'gearbox_vibration', 'Gearbox vibration'], ['RM-01', 'gearbox_oil_temp', 'Gearbox oil'], ['RM-01', 'emulsion_temp', 'Emulsion'], ['RM-01', 'emulsion_conc', 'Emulsion strength']],
    'CL-01': [['CL-01', 'throughput', 'Output'], ['CL-01', 'rod_temp', 'Rod after quench'], ['CL-01', 'rod_dia', 'Diameter'], ['CL-01', 'uts', 'Tensile'], ['CL-01', 'conductivity', 'Conductivity']],
    cams: [['RDV-01', 'defects', 'Rod defects'], ['RDV-01', 'grease', 'Grease cover'], ['SFV-01', 'ppe_viol', 'PPE misses'], ['SFV-01', 'zone_intr', 'Zone entries']] },
  info: { all: ['Aluminium rod mill', 'Ingots and scrap melt in the shaft furnace; the holding furnace sets the metal temperature and chemistry; the wheel casts a bar that the 15-stand mill rolls to 9.5 mm rod, quenched and laid into coils.',
    [['MF-01', 'bath_temp', 'Bath'], ['HF-01', 'metal_temp', 'Launder metal'], ['CW-01', 'bar_temp', 'Bar to mill'], ['RM-01', 'gearbox_vibration', 'Gearbox vibration'], ['CL-01', 'throughput', 'Rod output'], ['CL-01', 'conductivity', 'Conductivity']]] },
  flows: [['Liquid metal', 'melt'], ['Emulsion', 'water']], flowNote: 'The wheel turns and coils move at the live casting speed and output',
  watch: { all: 'Stand 7 gearbox vibration above 4.5 mm/s with oil temperature rising is the input bearing: change it at the next stop before it causes a cobble.' },
};

/* ================= aluminium drawing and conductor stranding ================= */
const STR = [['ST-01', -3, 3], ['ST-02', 4, 3], ['ST-03', 11, 3]];
const RBD = [['RBD-01', -14], ['RBD-02', -9.5]];
function sceneStrand(F, L) {
  floorQuad(F, -6, -18, 50, 16, 'str');
  shed(F, L, { x0: -4, y0: -17, x1: 48, y1: 15, h: 10, ridge: 1.2, bay: 8, u: 'str', crane: true });
  RBD.forEach(([id, y]) => { lathe(F, { o: [-1.5, y, 0], prof: [[1.1, 0], [1.1, 1.3], [0.5, 1.3], [0.5, 0]], seg: 14, col: AL, a: id, u: id }); drawMachine(F, L, { at: [1, y], a: id, u: id, len: 7, anneal: false }); cable(L, [[-1, y, 1.3], [1, y, 1.6], [10, y, 1.6]], 0.06, AL, { a: id, u: id }); });
  box(F, { c: [26, -12, 0], s: [8, 5, 3.4], col: [204, 150, 90], a: 'AF-01', u: 'AF-01', cut: true, heat: V => V.r('AF-01', 'temp', 165) });
  box(F, { c: [26, -12, 3.4], s: [8.4, 5.4, 0.4], col: C.dark, a: 'AF-01', u: 'AF-01' }); cabinet(F, { at: [31.5, -12, 0], s: [1.2, 1.4, 2.2], a: 'AF-01', u: 'AF-01' });
  [[19, -14.5], [21, -14.5], [19, -9.5]].forEach(([x, y]) => cyl(F, [x, y - 0.6, 1.0], [x, y + 0.6, 1.0], 0.9, { col: AL, u: 'AF-01' }, 14));
  STR.forEach(([id, y]) => {
    drum(F, L, { at: [0, y], a: id, u: id, col: C.wood, core: [150, 150, 156] });
    [[3, 9], [10, 16], [17, 23]].forEach(([x0, x1]) => { cage(F, L, { x0, x1, y, a: id, u: id }); box(F, { c: [x1 + 0.6, y, 0], s: [0.6, 1.0, ZC + 0.6], col: C.dark, a: id, u: id }); });
    capstan(F, { at: [28, y], r: 1.4, a: id, u: id });
    cable(L, [[0.8, y, ZC + 0.4], [44, y, ZC + 0.4]], 0.12, AL, { a: id, u: id });
    drum(F, L, { at: [36, y], r: 1.6, w: 1.4, a: 'DW-01', u: 'DW-01' });
    box(F, { c: [36, y - 1.6, 0], s: [1.4, 0.6, 1.8], col: C.white, a: 'DW-01', u: 'DW-01' });
    mkLine(L)([[23.6, y - 2, 0], [23.6, y - 2, 3.2], [23.6, y - 0.5, 3.2]], 0.1, C.struct, { a: 'STV-01', u: 'STV-01' });
    camera(F, L, { p: [23.6, y - 0.4, 3.0], look: [23.8, y, ZC + 0.4], a: 'STV-01', u: 'STV-01', fov: 0.4 });
  });
  hut(F, L, { at: [42, -12, 0], s: [8, 6, 3.4], a: 'CTL-01', u: 'CTL-01', col: [214, 218, 222] });
}
function dynStrand(F, L, t, V, motion) {
  STR.forEach(([id, y], i) => { const w = motion ? 0.6 + i * 0.15 : 0; [[3, 9], [10, 16], [17, 23]].forEach(([x0, x1], k) => cageDyn(F, { x0, x1, y, a: id, u: id, t: t + k, w: k % 2 ? -w : w }));
    dashes(L, 24, 44, y, ZC + 0.4, motion ? sp(V, id, 'line_speed', 30) : 0, t, { col: [90, 96, 104], step: 1.2, a: id, u: id }); });
  RBD.forEach(([id, y]) => dashes(L, 1, 10, y, 1.6, motion ? sp(V, id, 'speed', 24, 0.1) : 0, t, { col: [90, 96, 104], step: 0.8, a: id, u: id }));
}
const marksStrand = V => [...STR.flatMap(([id, y]) => [blue([23.8, y, ZC + 0.4]), ...stackLight([28, y - 1.2, 2.6], V.st(id))]), ...RBD.flatMap(([id, y]) => stackLight([1.2, y - 1.2, 1.6], V.st(id)))];
const stCalls = id => [[id, 'line_speed', 'Line speed'], [id, 'lay_ratio', 'Lay ratio'], [id, 'tension_dev', 'Bobbin tension'], [id, 'missing_wire', 'Missing wire'], [id, 'bearing_temp', 'Cage bearing'], [id, 'cage_vibration', 'Cage vibration']];
const boardStrand = {
  title: '3D twin · aluminium drawing and conductor stranding · live', note: '3D model of the conductor shop: two rod breakdown machines and the ageing furnace, three stranders with their bobbin cages, the drum take-ups, the wire cameras and the test lab. Cages turn and conductor moves at the live line speed.',
  build: sceneStrand, dyn: dynStrand, marks: marksStrand, yaw: -0.5, pitch: 0.5, shadows: false, tmax: 600,
  views: { all: { label: 'Stranding', tgt: [21, -1, 2], dist: 76 }, rbd: { label: 'Drawing', assets: ['RBD-01', 'RBD-02', 'AF-01'], distK: 1.0 }, 'ST-01': { label: 'ST-01', assets: ['ST-01'], distK: 0.9 }, 'ST-02': { label: 'ST-02', assets: ['ST-02'], distK: 0.9 }, 'ST-03': { label: 'ST-03', assets: ['ST-03'], distK: 0.9 }, 'DW-01': { label: 'Take-up', assets: ['DW-01', 'STV-01'], distK: 1.0 } },
  tags: { 'RBD-01': 'Rod breakdown 1 and 2', 'AF-01': 'Ageing furnace', 'ST-01': 'Strander 1 · ACSR', 'ST-02': 'Strander 2 · AAAC', 'ST-03': 'Strander 3 · HTLS', 'CTL-01': 'Conductor lab' },
  calls: { all: [['ST-02', 'lay_ratio', 'ST-02 lay ratio'], ['ST-03', 'line_speed', 'ST-03 speed'], ['ST-01', 'missing_wire', 'ST-01 missing wire'], ['RBD-01', 'breaks', 'RBD-01 breaks'], ['AF-01', 'temp', 'Ageing'], ['CTL-01', 'res_margin', 'Resistance margin']],
    rbd: [['RBD-01', 'speed', 'RBD-01 speed'], ['RBD-01', 'breaks', 'RBD-01 breaks'], ['RBD-02', 'speed', 'RBD-02 speed'], ['RBD-02', 'wire_dia', 'RBD-02 wire'], ['AF-01', 'temp', 'Ageing'], ['AF-01', 'spread', 'Spread']],
    'ST-01': stCalls('ST-01'), 'ST-02': stCalls('ST-02'), 'ST-03': stCalls('ST-03'),
    'DW-01': [['DW-01', 'length_dev', 'Length'], ['DW-01', 'traverse_faults', 'Traverse faults'], ['DW-01', 'tension', 'Tension'], ['STV-01', 'missing_wire', 'Camera missing wire'], ['STV-01', 'birdcage', 'Birdcage']] },
  info: { all: ['Conductor shop', 'Rod is drawn to wire on the breakdown machines (AAAC wire is aged); the stranders lay 37 to 61 wires round a core in turning cages; cameras check every layer at the closing die and the conductor is wound on drums.',
    [['ST-01', 'line_speed', 'ST-01 speed'], ['ST-02', 'line_speed', 'ST-02 speed'], ['ST-03', 'line_speed', 'ST-03 speed'], ['ST-02', 'lay_ratio', 'ST-02 lay ratio'], ['RBD-01', 'output', 'RBD-01 output'], ['CTL-01', 'breaking_load', 'Breaking load']]] },
  flowNote: 'Cages turn and conductor moves at the live line speed; blue cones are the wire cameras',
  watch: { all: 'A lay ratio drifting out of the 10–14 band on one strander means the capstan and cage speeds no longer match the recipe: the conductor fails the lay check at the lab.' },
};

/* ================= copper drawing, bunching and compacting ================= */
const CUL = [['CRB-01', -9], ['MWD-01', -3], ['MWD-02', 3]];
function sceneDraw(F, L) {
  floorQuad(F, -8, -13, 40, 15, 'drw');
  shed(F, L, { x0: -6, y0: -12, x1: 38, y1: 14, h: 9, ridge: 1, bay: 8, u: 'drw', crane: true });
  CUL.forEach(([id, y], i) => {
    if (i === 0) lathe(F, { o: [-3.5, y, 0], prof: [[1.1, 0], [1.1, 1.3], [0.5, 1.3], [0.5, 0]], seg: 14, col: CU, a: id, u: id });
    else for (let k = 0; k < 8; k++) lathe(F, { o: [-4.6 + (k % 4) * 1.1, y - 0.6 + Math.floor(k / 4) * 1.2, 0], prof: [[0.45, 0], [0.45, 0.6], [0.2, 0.6], [0.2, 0]], seg: 10, col: CU, a: id, u: id });
    drawMachine(F, L, { at: [0, y], a: id, u: id, len: i ? 8 : 7 });
    cable(L, [[-2.5, y, 1.2], [0, y, 1.6], [i ? 12.4 : 11.4, y, 1.6]], i ? 0.12 : 0.08, CU, { a: id, u: id });
    tank(F, L, { at: [4, y + 2.6, 0], r: 0.6, h: 1.2, roof: 0.15, col: C.white, a: id, u: id });
  });
  tank(F, L, { at: [24, -6, 0], r: 1.6, h: 2.6, roof: 0.3, col: C.white, u: 'drw' }); pump(F, L, { at: [27, -6, 0], s: 0.9, u: 'drw' });
  mkLine(L)([[24, -4.4, 2.8], [24, 0, 4.2], [4, 0, 4.2]], 0.12, [120, 170, 210], { u: 'drw', flow: 'water' });
  /* double-twist buncher */
  drum(F, L, { at: [-3, 10], r: 0.7, w: 0.6, a: 'BN-01', u: 'BN-01', col: [200, 190, 160], core: CU });
  box(F, { c: [3, 10, 0], s: [5, 2.6, 2.4], col: [214, 218, 222], a: 'BN-01', u: 'BN-01' });
  box(F, { c: [3, 8.68, 0.4], s: [4, 0.04, 1.6], col: C.glass, a: 'BN-01', u: 'BN-01' });
  /* compacting strander */
  drum(F, L, { at: [9, 10], r: 1.0, a: 'CS-01', u: 'CS-01', col: C.wood, core: CU });
  [[12, 17], [18.5, 23.5]].forEach(([x0, x1]) => cage(F, L, { x0, x1, y: 10, r: 1.0, a: 'CS-01', u: 'CS-01', col: [150, 110, 70] }));
  box(F, { c: [25, 10, 0], s: [1.2, 1.4, 2.0], col: C.dark, a: 'CS-01', u: 'CS-01' });
  capstan(F, { at: [28.5, 10], r: 1.2, a: 'CS-01', u: 'CS-01' });
  drum(F, L, { at: [34, 10], r: 1.4, w: 1.2, a: 'CS-01', u: 'CS-01' });
  cable(L, [[9.8, 10, ZC + 0.4], [34, 10, ZC + 0.4]], 0.14, CU, { a: 'CS-01', u: 'CS-01' });
}
function dynDraw(F, L, t, V, motion) {
  CUL.forEach(([id, y], i) => { dashes(L, 0, i ? 12.4 : 11.4, y, 1.6, motion ? sp(V, id, 'speed', 26, 0.08) : 0, t, { col: [120, 70, 40], step: 0.9, a: id, u: id });
    const sx = (i ? 8 : 7) + 4; const a0 = motion ? t * 6 : 0; for (let k = 0; k < 4; k++) { const th = a0 + k * Math.PI / 2; mkLine(L)([[sx, y - 0.58, 1.6], [sx + 0.55 * Math.cos(th), y - 0.58, 1.6 + 0.55 * Math.sin(th)]], 0.06, C.dark, { a: id, u: id }); } });
  const b = motion ? t * 9 : 0; const pts = Array.from({ length: 13 }, (_, k) => { const s = k / 12; const ph = Math.PI * s; return [1 + 4 * s, 10 + 0.9 * Math.sin(ph) * Math.cos(b), 1.3 + 0.9 * Math.sin(ph) * Math.sin(b)]; });
  mkLine(L)(pts, 0.1, C.machine, { a: 'BN-01', u: 'BN-01' });
  [[12, 17], [18.5, 23.5]].forEach(([x0, x1], k) => cageDyn(F, { x0, x1, y: 10, r: 1.0, a: 'CS-01', u: 'CS-01', t: t + k, w: motion ? (k ? -0.9 : 0.9) : 0, col: CU }));
  dashes(L, 24, 34, 10, ZC + 0.4, motion ? sp(V, 'CS-01', 'line_speed', 22) : 0, t, { col: [120, 70, 40], step: 1.1, a: 'CS-01', u: 'CS-01' });
}
const marksDraw = V => [...CUL.flatMap(([id, y], i) => stackLight([(i ? 8 : 7) - 0.4, y - 1.2, 1.5], V.st(id))), ...stackLight([5.2, 8.8, 2.4], V.st('BN-01')), ...stackLight([28.5, 8.6, 2.8], V.st('CS-01')),
  ...(V.r('MWD-01', 'breaks', 1.5) > 2.2 ? [dot([4, -3.9, 2.4], 'Wire breaks')] : [])];
const mwd = id => [[id, 'speed', 'Speed'], [id, 'breaks', 'Wire breaks'], [id, 'emulsion_conc', 'Emulsion strength'], [id, 'emulsion_temp', 'Emulsion'], [id, 'die_life', 'Die life'], [id, 'elongation', 'Elongation']];
const boardDraw = {
  title: '3D twin · copper drawing, bunching and compacting · five machines · live', note: '3D model of the cable conductor shop: the copper rod breakdown with annealer, two 16-wire drawing machines, the double-twist buncher and the compacting strander, with the emulsion system. Wire moves at the live drawing speed.',
  build: sceneDraw, dyn: dynDraw, marks: marksDraw, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Drawing', tgt: [15, 0, 2], dist: 62 }, 'CRB-01': { label: 'CRB-01', assets: ['CRB-01'], distK: 1.3 }, 'MWD-01': { label: 'MWD-01', assets: ['MWD-01'], distK: 1.3 }, 'MWD-02': { label: 'MWD-02', assets: ['MWD-02'], distK: 1.3 }, 'BN-01': { label: 'Buncher', assets: ['BN-01'], distK: 1.6 }, 'CS-01': { label: 'Compactor', assets: ['CS-01'], distK: 1.0 } },
  tags: { 'CRB-01': 'Copper rod breakdown', 'MWD-01': 'Multi-wire drawing 1', 'MWD-02': 'Multi-wire drawing 2', 'BN-01': 'Double-twist buncher', 'CS-01': 'Compacting strander' },
  calls: { all: [['MWD-01', 'breaks', 'MWD-01 breaks'], ['MWD-01', 'emulsion_conc', 'MWD-01 emulsion'], ['MWD-01', 'die_life', 'MWD-01 die life'], ['MWD-02', 'breaks', 'MWD-02 breaks'], ['CRB-01', 'elongation', 'CRB elongation'], ['CS-01', 'compact_dia', 'Compact diameter']],
    'CRB-01': [['CRB-01', 'speed', 'Speed'], ['CRB-01', 'annealer_voltage', 'Annealer'], ['CRB-01', 'elongation', 'Elongation'], ['CRB-01', 'breaks', 'Breaks'], ['CRB-01', 'emulsion_conc', 'Emulsion']],
    'MWD-01': mwd('MWD-01'), 'MWD-02': mwd('MWD-02'), 'BN-01': [['BN-01', 'speed', 'Twists'], ['BN-01', 'lay_length', 'Lay length'], ['BN-01', 'breaks', 'Breaks']],
    'CS-01': [['CS-01', 'line_speed', 'Speed'], ['CS-01', 'compact_dia', 'Diameter'], ['CS-01', 'res_margin', 'Resistance margin'], ['CS-01', 'bearing_temp', 'Bearing'], ['CS-01', 'missing_wire', 'Missing wire']] },
  info: { all: ['Copper drawing and stranding', 'Copper rod is broken down and annealed, drawn 16 wires at a time, then bunched for flexible conductor or compacted into round and sector conductor for power cable.',
    [['CRB-01', 'speed', 'CRB speed'], ['MWD-01', 'speed', 'MWD-01 speed'], ['MWD-02', 'speed', 'MWD-02 speed'], ['MWD-01', 'breaks', 'MWD-01 breaks'], ['BN-01', 'lay_length', 'Buncher lay'], ['CS-01', 'res_margin', 'Resistance margin']]] },
  flows: [['Drawing emulsion', 'water']], flowNote: 'Wire moves at the live drawing speed',
  watch: { all: 'Wire breaks rising with weak, hot emulsion and dies near end of life: top up and cool the emulsion and change the worn die sets before the next coil.' },
};

/* ================= LV insulation lines ================= */
const EXL = [['EX-01', -6, C.blue], ['EX-02', 0, C.navy], ['EX-03', 6, C.navy]];
function sceneInsul(F, L) {
  floorQuad(F, -6, -16, 44, 10, 'ins');
  shed(F, L, { x0: -4, y0: -15, x1: 42, y1: 9, h: 9, ridge: 1, bay: 8, u: 'ins', crane: true });
  EXL.forEach(([id, y, col], i) => {
    drum(F, L, { at: [-1, y], r: 1.0, a: id, u: id, core: CU });
    box(F, { c: [3, y, 0], s: [1.2, 1.0, ZC], col: [200, 160, 90], a: id, u: id });
    extruder(F, L, { at: [6, y], a: id, u: id, col, len: 3.4, dryer: i === 1, heat: V => 140 + V.r(id, 'melt_pressure', 260) * 0.1 });
    trough(F, L, { x0: 8, x1: 24, y, a: id, u: id, heat: V => V.r(id, 'trough_temp', 28) });
    ring(F, [25.4, y], 0.2, 0.5, 0.5, { col: C.orange, a: id, u: id }); box(F, { c: [25.4, y, 0], s: [0.5, 0.5, ZC - 0.5], col: C.dark, a: id, u: id });
    box(F, { c: [27.4, y, 0.2], s: [1.4, 0.9, 1.6], col: [176, 72, 66], a: id, u: id });
    capstan(F, { at: [31, y], r: 0.9, a: id, u: id });
    drum(F, L, { at: [37, y], r: 1.3, w: 1.1, a: id, u: id });
    cable(L, [[-0.2, y, ZC], [5.4, y, ZC]], 0.09, CU, { a: id, u: id });
    cable(L, [[6.6, y, ZC], [37, y, ZC]], 0.14, i ? CAB : [60, 70, 140], { a: id, u: id });
  });
}
function dynInsul(F, L, t, V, motion) { EXL.forEach(([id, y]) => dashes(L, 25.8, 37, y, ZC, motion ? sp(V, id, 'line_speed', 120, 1 / 40) : 0, t, { step: 1.0, a: id, u: id })); }
function marksInsul(V) {
  const m = EXL.flatMap(([id, y]) => [...stackLight([6, y - 1.2, 2.2], V.st(id))]);
  if (V.r('EX-02', 'spark_faults', 2) > 5) m.push(dot([27.4, 0, 2.0], 'Spark faults'));
  return m;
}
const exCalls = id => [[id, 'line_speed', 'Line speed'], [id, 'melt_pressure', 'Melt pressure'], [id, 'giveaway', 'Give-away'], [id, 'eccentricity', 'Eccentricity'], [id, 'spark_faults', 'Spark faults'], [id, 'compound_moisture', 'Compound moisture']];
const boardInsul = {
  title: '3D twin · LV insulation lines 1 to 3 · live', note: '3D model of the three insulation lines: pay-off, preheater, extruder and crosshead, cooling trough, diameter gauge, spark tester, capstan and take-up. Insulated core moves at the live line speed.',
  build: sceneInsul, dyn: dynInsul, marks: marksInsul, yaw: -0.5, pitch: 0.5, shadows: false, tmax: 400,
  views: { all: { label: 'Insulation', tgt: [17, -3, 1], dist: 60 }, 'EX-01': { label: 'EX-01', assets: ['EX-01'], distK: 0.9 }, 'EX-02': { label: 'EX-02', assets: ['EX-02'], distK: 0.9 }, 'EX-03': { label: 'EX-03', assets: ['EX-03'], distK: 0.9 } },
  tags: { 'EX-01': 'Line 1 · PVC', 'EX-02': 'Line 2 · XLPE', 'EX-03': 'Line 3 · XLPE' },
  calls: { all: [['EX-02', 'spark_faults', 'EX-02 spark faults'], ['EX-02', 'compound_moisture', 'EX-02 moisture'], ['EX-01', 'giveaway', 'EX-01 give-away'], ['EX-03', 'giveaway', 'EX-03 give-away'], ['EX-01', 'line_speed', 'EX-01 speed'], ['EX-03', 'line_speed', 'EX-03 speed']],
    'EX-01': exCalls('EX-01'), 'EX-02': exCalls('EX-02'), 'EX-03': exCalls('EX-03') },
  info: { all: ['LV insulation', 'PVC or XLPE is extruded on the conductor, cooled in the trough, gauged for diameter and eccentricity and spark tested before the core is wound on the drum.',
    [['EX-01', 'line_speed', 'EX-01 speed'], ['EX-02', 'line_speed', 'EX-02 speed'], ['EX-03', 'line_speed', 'EX-03 speed'], ['EX-02', 'spark_faults', 'EX-02 spark faults'], ['EX-01', 'giveaway', 'EX-01 give-away'], ['EX-03', 'giveaway', 'EX-03 give-away']]] },
  flowNote: 'Core moves at the live line speed',
  watch: { all: 'Spark faults rising with compound moisture above 300 ppm on an XLPE line is the hopper dryer: dry the compound and change the screen pack.' },
};

/* ================= CCV line ================= */
const CAT = Array.from({ length: 25 }, (_, k) => { const s = k / 24; return [4 + 70 * s, 0, 15.5 - 14 * Math.pow(s, 1.5)]; });
const ZONES = [[0, 4, 'zone1_temp', 420], [4, 8, 'zone2_temp', 400], [8, 12, 'zone3_temp', 380], [12, 16, 'zone4_temp', 350]];
function sceneCCV(F, L) {
  floorQuad(F, -16, -12, 92, 12, 'ccv');
  shed(F, L, { x0: -14, y0: -10, x1: 90, y1: 10, h: 20, ridge: 1.5, bay: 10, u: 'ccv' });
  drum(F, L, { at: [-12, 0], r: 1.6, w: 1.3, a: 'CCV-EXT', u: 'CCV-EXT', core: CU });
  capstan(F, { at: [-7.5, 0], r: 1.1, a: 'CCV-EXT', u: 'CCV-EXT' });
  structure(F, L, { x0: -3, y0: -3, x1: 5, y1: 3, h: 14, floor: 7, u: 'CCV-EXT', a: 'CCV-EXT' });
  box(F, { c: [1, 0, 14], s: [8.4, 6.4, 0.3], col: C.concrete, a: 'CCV-EXT', u: 'CCV-EXT' });
  cable(L, [[-11, 0, 2.6], [-7.5, 0, 2.2], [-2.8, 0, 15.4], [3.4, 0, 15.5]], 0.14, CU, { a: 'CCV-EXT', u: 'CCV-EXT' });
  /* triple head: insulation extruder and two screen extruders */
  lathe(F, { o: [2.2, 0, 15.5], ax: [1, 0, 0], prof: [[0.3, 0], [0.7, 0.3], [0.7, 1.4], [0.3, 1.8]], seg: 14, cap0: true, cap1: true, col: C.steel, a: 'CCV-EXT', u: 'CCV-EXT', heat: V => V.r('CCV-EXT', 'melt_temp', 128) });
  [[-1, -4.2, 0.36, C.navy], [0.4, 3.2, 0.22, C.blue], [-0.2, -3, 0.22, C.blue]].forEach(([dx, dy, r, col], k) => {
    const sgn = Math.sign(dy); lathe(F, { o: [2.8 + dx * 0, 0.4 * sgn, 15.5 + (k === 2 ? 0.9 : 0)], ax: [0, sgn, 0], prof: [[r, 0], [r, Math.abs(dy)]], seg: 12, col: C.steel, a: 'CCV-EXT', u: 'CCV-EXT', heat: V => V.r('CCV-EXT', 'melt_temp', 128) });
    box(F, { c: [2.8, dy + sgn * 0.9, 14.3 + (k === 2 ? 0.9 : 0)], s: [1.1, 1.4, 1.4], col, a: 'CCV-EXT', u: 'CCV-EXT' });
    lathe(F, { o: [2.8, dy - sgn * 0.4, 15.9 + (k === 2 ? 0.9 : 0)], prof: [[0.1, 0], [0.45, 0.6], [0.45, 1.1]], seg: 10, cap1: true, col: C.white, a: 'CCV-EXT', u: 'CCV-EXT' });
  });
  /* catenary tube: four heated zones, then the cooling section */
  for (let k = 0; k < CAT.length - 1; k++) {
    const z = ZONES.find(([a, b]) => k >= a && k < b); const a = z ? 'CCV-TUBE' : 'CCV-COOL';
    cyl(F, CAT[k], CAT[k + 1], z ? 0.55 : 0.48, { col: z ? [196, 150, 100] : [150, 176, 200], a, u: a, cut: true, heat: z ? V => V.r('CCV-TUBE', z[2], z[3]) : V => V.r('CCV-COOL', 'water_temp', 30) }, 12);
    if (k % 2 === 0) mkLine(L)([[CAT[k][0], 0, 0], [CAT[k][0], 0, CAT[k][2] - 0.5]], 0.14, C.struct, { a, u: a });
  }
  box(F, { c: [75, 0, 0], s: [2, 2, 2.4], col: C.dark, a: 'CCV-COOL', u: 'CCV-COOL' });
  box(F, { c: [79, 0, 0.3], s: [3.4, 1.4, 1.4], col: C.green, a: 'CCV-COOL', u: 'CCV-COOL' });
  drum(F, L, { at: [86, 0], r: 1.9, w: 1.5, a: 'CCV-COOL', u: 'CCV-COOL', core: [40, 40, 44] });
  cable(L, [[74, 0, 1.4], [86, 0, 1.4]], 0.2, [40, 40, 44], { a: 'CCV-COOL', u: 'CCV-COOL' });
  /* nitrogen header from the N2 plant */
  tank(F, L, { at: [14, 7, 0], r: 1.0, h: 5, roof: 0.6, col: C.white, a: 'CCV-TUBE', u: 'CCV-TUBE' });
  mkLine(L)([[14, 6, 5], [14, 1, 9], [14, 0.4, 13.9]], 0.12, [150, 170, 220], { a: 'CCV-TUBE', u: 'CCV-TUBE', flow: 'gas' });
  hut(F, L, { at: [-8, -7, 0], s: [6, 4, 3], col: [214, 218, 222], u: 'CCV-EXT' });
}
function dynCCV(F, L, t, V, motion) {
  dashes(L, 76.5, 86, 0, 1.4, motion ? 0.6 * sp(V, 'CCV-TUBE', 'line_speed', 3.6, 1 / 4) : 0, t, { step: 1.2, a: 'CCV-COOL', u: 'CCV-COOL' });
  const a0 = motion ? t * 0.4 : 0; for (let k = 0; k < 4; k++) { const th = a0 + k * Math.PI / 2; mkLine(L)([[86, -0.8, 2.05], [86 + 1.8 * Math.cos(th), -0.8, 2.05 + 1.8 * Math.sin(th)]], 0.1, C.dark, { a: 'CCV-COOL', u: 'CCV-COOL' }); }
}
function marksCCV(V) {
  const m = [...stackLight([2.8, -2.4, 17.2], V.st('CCV-EXT'))];
  if (V.r('CCV-TUBE', 'zone3_temp', 380) < 365) m.push(dot(CAT[10], 'Zone 3 low'));
  ZONES.forEach(([a, b], k) => m.push(glow(CAT[Math.round((a + b) / 2)], 7, 0.35, '#f5b06a')));
  return m;
}
const boardCCV = {
  title: '3D twin · CCV line · MV XLPE up to 33 kV · live', note: '3D model of the catenary continuous vulcanisation line: pay-off and metering capstan, triple extrusion head on the tower, the catenary curing tube with four heated zones under nitrogen, the cooling section, caterpillar and take-up. Thermal colours each zone by its live temperature.',
  build: sceneCCV, dyn: dynCCV, marks: marksCCV, yaw: -0.45, pitch: 0.3, shadows: false, tmax: 600,
  views: { all: { label: 'CCV line', tgt: [37, 0, 6], dist: 105 }, 'CCV-EXT': { label: 'Head', assets: ['CCV-EXT'], distK: 1.1 }, 'CCV-TUBE': { label: 'Curing', assets: ['CCV-TUBE'], distK: 0.9 }, 'CCV-COOL': { label: 'Cooling', assets: ['CCV-COOL'], distK: 0.9 } },
  tags: { 'CCV-EXT': 'Triple extrusion head', 'CCV-TUBE': 'Curing tube · 4 zones', 'CCV-COOL': 'Cooling and take-up' },
  calls: { all: [['CCV-TUBE', 'zone3_temp', 'Zone 3'], ['CCV-TUBE', 'n2_pressure', 'Nitrogen'], ['CCV-TUBE', 'hot_set', 'Hot set'], ['CCV-EXT', 'ins_thickness', 'Insulation'], ['CCV-EXT', 'eccentricity', 'Eccentricity'], ['CCV-COOL', 'sag', 'Catenary sag']],
    'CCV-EXT': [['CCV-EXT', 'melt_pressure', 'Melt pressure'], ['CCV-EXT', 'melt_temp', 'Melt'], ['CCV-EXT', 'ins_thickness', 'Insulation'], ['CCV-EXT', 'eccentricity', 'Eccentricity'], ['CCV-EXT', 'giveaway', 'Give-away']],
    'CCV-TUBE': [['CCV-TUBE', 'line_speed', 'Line speed'], ['CCV-TUBE', 'zone1_temp', 'Zone 1'], ['CCV-TUBE', 'zone2_temp', 'Zone 2'], ['CCV-TUBE', 'zone3_temp', 'Zone 3'], ['CCV-TUBE', 'zone4_temp', 'Zone 4'], ['CCV-TUBE', 'n2_pressure', 'Nitrogen']],
    'CCV-COOL': [['CCV-COOL', 'water_temp', 'Water'], ['CCV-COOL', 'exit_temp', 'Cable exit'], ['CCV-COOL', 'sag', 'Sag']] },
  info: { all: ['CCV line', 'Conductor screen, XLPE insulation and insulation screen go on in one triple head; the core cures under 10 bar nitrogen in the heated catenary tube, is cooled under water and wound on the drum.',
    [['CCV-TUBE', 'line_speed', 'Line speed'], ['CCV-TUBE', 'zone3_temp', 'Zone 3'], ['CCV-TUBE', 'n2_pressure', 'Nitrogen'], ['CCV-TUBE', 'hot_set', 'Hot set'], ['CCV-EXT', 'ins_thickness', 'Insulation'], ['CCV-COOL', 'exit_temp', 'Cable exit']]] },
  flows: [['Nitrogen', 'gas']],
  watch: { all: 'A curing zone below its minimum at the present line speed gives under-cured XLPE: slow the line or repair the heater bank, and hold the drums for hot-set test.' },
};

/* ================= laying-up, armouring and sheathing ================= */
const FL = { lu: -12, sh1: -4, ar: 4, sh2: 12 };
function sceneFinish(F, L) {
  floorQuad(F, -8, -17, 44, 17, 'fin');
  shed(F, L, { x0: -6, y0: -16, x1: 42, y1: 16, h: 10, ridge: 1.2, bay: 8, u: 'fin', crane: true });
  /* drum twister laying-up */
  [[-2, -1.4], [1, 0], [4, 1.4]].forEach(([x, dy]) => drum(F, L, { at: [x, FL.lu + dy], r: 1.0, a: 'LU-01', u: 'LU-01' }));
  box(F, { c: [8.5, FL.lu, 0], s: [1, 1.2, ZC + 0.4], col: C.dark, a: 'LU-01', u: 'LU-01' });
  [12, 24].forEach(x => box(F, { c: [x, FL.lu, 0], s: [1.2, 3.6, 3.6], col: C.green, a: 'LU-01', u: 'LU-01' }));
  cable(L, [[0, FL.lu, ZC + 0.6], [8.5, FL.lu, ZC + 0.6], [18, FL.lu, 2.4]], 0.18, CAB, { a: 'LU-01', u: 'LU-01' });
  /* sheath lines */
  [['SH-01', FL.sh1], ['SH-02', FL.sh2]].forEach(([id, y]) => {
    drum(F, L, { at: [-1, y], r: 1.4, w: 1.2, a: id, u: id });
    extruder(F, L, { at: [6, y], a: id, u: id, col: C.navy, len: 4.0, r: 0.32, heat: V => V.r(id, 'melt_temp', 168) });
    trough(F, L, { x0: 8, x1: 26, y, a: id, u: id });
    ring(F, [27.4, y], 0.3, 0.6, 0.5, { col: C.orange, a: id, u: id }); box(F, { c: [27.4, y, 0], s: [0.5, 0.5, ZC - 0.6], col: C.dark, a: id, u: id });
    capstan(F, { at: [33, y], r: 1.0, a: id, u: id });
    drum(F, L, { at: [39, y], r: 1.8, w: 1.4, a: id, u: id });
    cable(L, [[0.2, y, ZC], [39, y, ZC]], 0.26, CAB, { a: id, u: id });
  });
  /* armouring: pay-off, wire cage, closing die, bull wheel, take-up */
  drum(F, L, { at: [-1, FL.ar], r: 1.4, w: 1.2, a: 'AR-01', u: 'AR-01' });
  cage(F, L, { x0: 4, x1: 16, y: FL.ar, r: 1.6, a: 'AR-01', u: 'AR-01', col: [150, 110, 70] });
  box(F, { c: [17.2, FL.ar, 0], s: [0.8, 1.2, ZC + 0.6], col: C.dark, a: 'AR-01', u: 'AR-01' });
  capstan(F, { at: [25, FL.ar], r: 1.8, a: 'AR-01', u: 'AR-01' });
  drum(F, L, { at: [34, FL.ar], r: 1.8, w: 1.4, a: 'AR-01', u: 'AR-01' });
  cable(L, [[0.2, FL.ar, ZC + 0.4], [34, FL.ar, ZC + 0.4]], 0.24, CAB, { a: 'AR-01', u: 'AR-01' });
  /* surface and print camera after sheath line 2 */
  box(F, { c: [29.6, FL.sh2, 0], s: [1.4, 1.4, ZC - 0.5], col: C.dark, a: 'CSV-01', u: 'CSV-01' });
  ring(F, [29.6, FL.sh2], 0.35, 0.8, 0.9, { col: [214, 218, 222], a: 'CSV-01', u: 'CSV-01' });
  [[0, -1], [0, 1], [1, 0]].forEach(([dz, dy]) => camera(F, L, { p: [29.6, FL.sh2 + dy * 1.4, ZC + dz * 1.4], look: [29.6, FL.sh2, ZC], a: 'CSV-01', u: 'CSV-01', fov: 0.4, size: 0.6, frustum: false }));
  cabinet(F, { at: [29.6, FL.sh2 + 2.2, 0], s: [1.0, 0.6, 1.8], a: 'CSV-01', u: 'CSV-01' });
}
function dynFinish(F, L, t, V, motion) {
  /* drum twister: the cradle turns about the cable axis with the take-up drum in it */
  const th = motion ? t * 0.8 : 0.4; const yc = FL.lu, zc = 2.4; const R = 1.6;
  const rp = (dx, dy, dz) => [dx, yc + dy * Math.cos(th) - dz * Math.sin(th), zc + dy * Math.sin(th) + dz * Math.cos(th)];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => mkLine(L)([rp(12.6, a * R, b * R), rp(23.4, a * R, b * R)], 0.12, C.green, { a: 'LU-01', u: 'LU-01' }));
  cyl(F, rp(18, -0.7, 0), rp(18, 0.7, 0), 1.25, { col: C.wood, a: 'LU-01', u: 'LU-01' }, 14);
  cageDyn(F, { x0: 4, x1: 16, y: FL.ar, r: 1.6, n: 10, a: 'AR-01', u: 'AR-01', t, w: motion ? 0.5 : 0, col: [170, 170, 176] });
  [['SH-01', FL.sh1], ['SH-02', FL.sh2]].forEach(([id, y]) => dashes(L, 27.8, 39, y, ZC + 0.13, motion ? sp(V, id, 'line_speed', 18, 1 / 12) : 0, t, { step: 1.3, w: 0.08, a: id, u: id }));
  dashes(L, 17.6, 34, FL.ar, ZC + 0.52, motion ? sp(V, 'AR-01', 'line_speed', 14, 1 / 12) : 0, t, { col: [150, 150, 156], step: 0.6, a: 'AR-01', u: 'AR-01' });
}
function marksFinish(V) {
  const m = [blue([29.6, FL.sh2, ZC]), ...stackLight([6, FL.sh1 - 1.2, 2.4], V.st('SH-01')), ...stackLight([6, FL.sh2 - 1.2, 2.4], V.st('SH-02')), ...stackLight([25, FL.ar - 1.4, 3.6], V.st('AR-01')), ...stackLight([24, FL.lu - 2.2, 3.8], V.st('LU-01'))];
  if (V.r('SH-02', 'giveaway', 5) > 7) m.push(dot([6, FL.sh2 + 0.6, 2.2], 'Thick sheath'));
  return m;
}
const shCalls = id => [[id, 'line_speed', 'Line speed'], [id, 'screw_speed', 'Screw'], [id, 'melt_pressure', 'Melt pressure'], [id, 'dia_dev', 'Diameter'], [id, 'giveaway', 'Give-away'], [id, 'surface_defects', 'Surface defects']];
const boardFinish = {
  title: '3D twin · laying-up, armouring and sheath lines · live', note: '3D model of the finishing shop: the drum twister laying-up machine, sheath line 1 (inner sheath), the armouring machine and sheath line 2 (outer sheath) with the surface and print camera. The twister and the armour cage turn, and cable moves at the live line speed.',
  build: sceneFinish, dyn: dynFinish, marks: marksFinish, yaw: -0.5, pitch: 0.5, shadows: false, tmax: 400,
  views: { all: { label: 'Finishing', tgt: [17, 0, 2], dist: 72 }, 'LU-01': { label: 'Lay-up', assets: ['LU-01'], distK: 1.0 }, 'SH-01': { label: 'SH-01', assets: ['SH-01'], distK: 0.9 }, 'AR-01': { label: 'Armour', assets: ['AR-01'], distK: 0.9 }, 'SH-02': { label: 'SH-02', assets: ['SH-02', 'CSV-01'], distK: 0.9 }, 'CSV-01': { label: 'Camera', assets: ['CSV-01'], distK: 2.2 } },
  tags: { 'LU-01': 'Drum twister laying-up', 'SH-01': 'Sheath line 1 · inner', 'AR-01': 'Armouring machine', 'SH-02': 'Sheath line 2 · outer', 'CSV-01': 'Surface and print camera' },
  calls: { all: [['SH-02', 'giveaway', 'SH-02 give-away'], ['SH-02', 'dia_dev', 'SH-02 diameter'], ['SH-01', 'giveaway', 'SH-01 give-away'], ['AR-01', 'coverage', 'Armour cover'], ['LU-01', 'lay_length', 'Lay length'], ['CSV-01', 'defects_km', 'Defects a km']],
    'LU-01': [['LU-01', 'line_speed', 'Line speed'], ['LU-01', 'lay_length', 'Lay length'], ['LU-01', 'efficiency', 'Efficiency']], 'SH-01': shCalls('SH-01'), 'SH-02': shCalls('SH-02'),
    'AR-01': [['AR-01', 'line_speed', 'Line speed'], ['AR-01', 'coverage', 'Coverage'], ['AR-01', 'missing_wire', 'Missing wire'], ['AR-01', 'bearing_temp', 'Bearing']],
    'CSV-01': [['CSV-01', 'defects_km', 'Defects a km'], ['CSV-01', 'lumps', 'Lumps'], ['CSV-01', 'print_ok', 'Print read'], ['CSV-01', 'conf', 'Confidence']] },
  info: { all: ['Laying-up, armouring and sheathing', 'Insulated cores are laid up on the drum twister, given an inner sheath, armoured with galvanised wire or strip and sheathed again; the camera checks surface and print on every metre.',
    [['LU-01', 'line_speed', 'Lay-up speed'], ['SH-01', 'line_speed', 'SH-01 speed'], ['AR-01', 'line_speed', 'Armour speed'], ['SH-02', 'line_speed', 'SH-02 speed'], ['SH-02', 'giveaway', 'SH-02 give-away'], ['CSV-01', 'defects_km', 'Defects a km']]] },
  flowNote: 'Twister and armour cage turn; cable moves at the live line speed',
  watch: { all: 'Give-away above 7 % on a sheath line after a size change usually means the diameter loop was left in manual: put it back in automatic and return to the recipe.' },
};

/* ================= routine test, packing and drum yard ================= */
const YARD = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) YARD.push([20 + k * 3.6, 2 + r * 3.4]);
function sceneDispatch(F, L) {
  floorQuad(F, -6, -14, 62, 18, 'dsp');
  shed(F, L, { x0: -4, y0: -13, x1: 16, y1: 10, h: 9, ridge: 1, bay: 7, u: 'dsp' });
  /* HV test bay: fenced cage, test transformer, coupling capacitor and the drum on test */
  [[0, -11], [12, -11], [12, -3], [0, -3], [0, -11]].reduce((p, q) => { mkLine(L)([[p[0], p[1], 2.2], [q[0], q[1], 2.2]], 0.1, C.yellow, { a: 'HV-01', u: 'HV-01' }); mkLine(L)([[q[0], q[1], 0], [q[0], q[1], 2.2]], 0.1, C.yellow, { a: 'HV-01', u: 'HV-01' }); return q; });
  box(F, { c: [3, -8, 0], s: [2.4, 2.4, 2.0], col: [120, 134, 120], a: 'HV-01', u: 'HV-01' });
  lathe(F, { o: [3, -8, 2.0], prof: [[0.5, 0], [0.5, 3.2], [0.2, 3.2]], seg: 12, col: [200, 180, 150], stripe: 5, a: 'HV-01', u: 'HV-01' });
  lathe(F, { o: [3, -8, 5.2], prof: [[0.2, -0.3], [0.9, 0], [0.2, 0.3]], seg: 16, cap0: true, cap1: true, col: C.steel, a: 'HV-01', u: 'HV-01' });
  drum(F, L, { at: [8.5, -7], r: 1.8, w: 1.4, a: 'HV-01', u: 'HV-01' });
  mkLine(L)([[3, -8, 5.2], [7, -7.6, 4.2], [8.5, -7, 2.0]], 0.06, C.copper, { a: 'HV-01', u: 'HV-01' });
  hut(F, L, { at: [6, -1, 0], s: [5, 2.6, 2.8], a: 'HV-01', u: 'HV-01', col: [214, 218, 222] });
  hut(F, L, { at: [27, -9, 0], s: [10, 6, 3.4], a: 'LAB-01', u: 'LAB-01', col: [214, 218, 222] });
  /* packing: drums are lagged and labelled */
  [[1.5, 5], [5.5, 5], [9.5, 5]].forEach(([x, y], k) => { drum(F, L, { at: [x, y], r: 1.6, w: 1.4, a: 'PK-01', u: 'PK-01', stand: false, col: k === 2 ? [176, 140, 96] : C.wood }); });
  box(F, { c: [5.5, 8.4, 0], s: [8, 1.4, 1.2], col: C.wood, a: 'PK-01', u: 'PK-01' });
  /* drum yard, loading bay and truck */
  YARD.forEach(([x, y], k) => drum(F, L, { at: [x, y], r: 1.3 + (k % 3) * 0.15, w: 1.1, u: 'YD-01', a: 'YD-01', stand: false, col: k % 5 ? C.wood : [176, 140, 96] }));
  box(F, { c: [52, -4, 0], s: [8, 2.6, 1.3], col: C.dark, a: 'YD-01', u: 'YD-01' }); box(F, { c: [57.4, -4, 0], s: [2.4, 2.4, 2.8], col: C.blue, a: 'YD-01', u: 'YD-01' });
  [[50, -4], [53, -4]].forEach(([x, y]) => drum(F, L, { at: [x, y], r: 1.2, w: 1.0, u: 'YD-01', stand: false }));
  [[18, 0], [46, 0], [46, 15]].forEach(([x, y]) => { mkLine(L)([[x, y, 0], [x, y, 7]], 0.18, C.dark, { a: 'DWV-01', u: 'DWV-01' }); camera(F, L, { p: [x, y, 7.2], look: [33, 8, 0], a: 'DWV-01', u: 'DWV-01', size: 1.3, frustum: false }); });
}
function dynDispatch(F, L, t, V, motion) {
  const p = motion ? frac(t / 30) : 0.3; const path = [[16, -1], [44, -1], [44, 12.5], [16, 12.5]];
  const seg = Math.floor(p * 4), f = p * 4 - seg; const a = path[seg], b = path[(seg + 1) % 4]; const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
  box(F, { c: [x, y, 0], s: [2.2, 1.3, 1.4], col: C.machine, a: 'YD-01', u: 'YD-01' }); mkLine(L)([[x, y, 1.4], [x, y, 2.8]], 0.12, C.dark, { a: 'YD-01', u: 'YD-01' });
}
const marksDispatch = V => [...stackLight([12, -11, 2.8], V.st('HV-01')), ...(V.r('HV-01', 'pd', 3) > 5 ? [dot([8.5, -7, 3.8], 'PD high')] : [])];
const boardDispatch = {
  title: '3D twin · routine test, packing and drum yard · live', note: '3D model of the HV test bay, the cable lab, drum packing and the drum yard with the loading bay and the yard cameras. The forklift moves drums round the yard.',
  build: sceneDispatch, dyn: dynDispatch, marks: marksDispatch, yaw: -0.5, pitch: 0.55, shadows: false,
  views: { all: { label: 'Dispatch', tgt: [26, 0, 1], dist: 78 }, 'HV-01': { label: 'HV test', assets: ['HV-01'], distK: 1.1 }, 'LAB-01': { label: 'Lab', assets: ['LAB-01'], distK: 1.8 }, 'PK-01': { label: 'Packing', assets: ['PK-01'], distK: 1.3 }, 'YD-01': { label: 'Yard', assets: ['YD-01', 'DWV-01'], distK: 0.9 } },
  tags: { 'HV-01': 'Routine test bay · HV and PD', 'LAB-01': 'Cable lab', 'PK-01': 'Drum packing', 'YD-01': 'Drum yard and loading' },
  calls: { all: [['HV-01', 'fpy', 'First pass'], ['HV-01', 'pd', 'Partial discharge'], ['LAB-01', 'hot_set', 'Hot set'], ['PK-01', 'label_mismatch', 'Label mismatch'], ['YD-01', 'otif', 'On time in full'], ['DWV-01', 'label_ocr', 'Label OCR']],
    'HV-01': [['HV-01', 'fpy', 'First pass'], ['HV-01', 'pd', 'Partial discharge'], ['HV-01', 'rework', 'Rework'], ['HV-01', 'drums', 'Drums tested']],
    'LAB-01': [['LAB-01', 'res_margin', 'Resistance margin'], ['LAB-01', 'hot_set', 'Hot set'], ['LAB-01', 'min_thickness', 'Minimum thickness'], ['LAB-01', 'elongation', 'Elongation']],
    'PK-01': [['PK-01', 'drums', 'Drums packed'], ['PK-01', 'length_dev', 'Length'], ['PK-01', 'label_mismatch', 'Label mismatch']],
    'YD-01': [['YD-01', 'drums_in_yard', 'Drums in yard'], ['YD-01', 'locate_time', 'Time to locate'], ['YD-01', 'trucks', 'Trucks'], ['YD-01', 'otif', 'OTIF'], ['DWV-01', 'located', 'Drums located']] },
  info: { all: ['Routine test and dispatch', 'Every drum is HV and partial-discharge tested, samples go to the lab, drums are lagged and labelled, and the yard cameras read every label so a drum can be found in minutes.',
    [['HV-01', 'fpy', 'First pass'], ['HV-01', 'pd', 'Partial discharge'], ['LAB-01', 'hot_set', 'Hot set'], ['PK-01', 'drums', 'Drums packed'], ['YD-01', 'drums_in_yard', 'Drums in yard'], ['YD-01', 'otif', 'OTIF']]] },
  watch: { all: 'First pass yield falling at the HV bay with rework rising points back to the line: check the CCV curing zones and the insulation spark faults for the same drums.' },
};

/* ================= utilities ================= */
function sceneUtil(F, L) {
  floorQuad(F, -10, -10, 42, 12, 'utl');
  box(F, { c: [3, 0, 0], s: [16, 9, 0.2], col: C.concrete, u: 'CMP-01' });
  [-2, 2.5, 7].forEach((x, k) => compressor(F, L, { at: [x, -1, 0.2], a: 'CMP-01', u: 'CMP-01', s: 1.3 }));
  tank(F, L, { at: [7, 3.2, 0], r: 0.9, h: 3.4, roof: 0.4, col: C.white, a: 'CMP-01', u: 'CMP-01' });
  mkLine(L)([[-3, 1.2, 2.6], [9, 1.2, 2.6], [9, 3.2, 3.8], [11, 3.2, 3.8]], 0.12, [180, 190, 200], { u: 'CMP-01', flow: 'air' });
  [[18, -2], [18, 3]].forEach(([x, y]) => chiller(F, L, { at: [x, y, 0], a: 'CHL-01', u: 'CHL-01', s: 1.2 }));
  coolingTower(F, L, { at: [26, 7, 0], cells: 2, a: 'CHL-01', u: 'CHL-01' });
  mkLine(L)([[20, 0.5, 2.0], [24, 0.5, 2.0], [24, 6, 3]], 0.12, C.water, { a: 'CHL-01', u: 'CHL-01', flow: 'chw' });
  [[-6, -7], [-4.6, -7]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 0.55, h: 3.2, roof: 0.3, col: [150, 170, 200], a: 'N2-01', u: 'N2-01' }));
  tank(F, L, { at: [-1.5, -7, 0], r: 0.9, h: 3.8, roof: 0.5, col: C.white, a: 'N2-01', u: 'N2-01' });
  box(F, { c: [-5.3, -4.8, 0], s: [3.2, 1.4, 1.6], col: C.blue, a: 'N2-01', u: 'N2-01' });
  transformer(F, L, { at: [30, -5, 0], a: 'TR-01', u: 'TR-01', s: 1.5 }); transformer(F, L, { at: [35, -5, 0], a: 'TR-01', u: 'TR-01', s: 1.5 });
  switchgear(F, L, { at: [32, 1, 0], n: 8, a: 'TR-01', u: 'TR-01' });
}
const dynUtil = (F, L, t, V, motion) => coolingTowerDyn(F, L, motion ? t : 0, { at: [26, 7, 0], cells: 2, a: 'CHL-01', u: 'CHL-01' });
const marksUtil = V => [...stackLight([-2, -2.4, 2.4], V.st('CMP-01')), ...stackLight([18, -3.4, 2.4], V.st('CHL-01')), ...stackLight([-1.5, -8, 4.8], V.st('N2-01'))];
const boardUtil = {
  title: '3D twin · utilities · air, chilled water, nitrogen and power · live', note: '3D model of the compressor house, the chillers and cooling tower, the nitrogen plant for the CCV line and the 33 kV incomer with its transformers.',
  build: sceneUtil, dyn: dynUtil, marks: marksUtil, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Utilities', tgt: [14, 0, 1], dist: 56 }, 'CMP-01': { label: 'Air', assets: ['CMP-01'], distK: 1.2 }, 'CHL-01': { label: 'Chillers', assets: ['CHL-01'], distK: 1.1 }, 'N2-01': { label: 'Nitrogen', assets: ['N2-01'], distK: 1.6 }, 'TR-01': { label: 'Power', assets: ['TR-01'], distK: 1.2 } },
  tags: { 'CMP-01': 'Screw compressors 1–3', 'CHL-01': 'Chillers and tower', 'N2-01': 'Nitrogen plant', 'TR-01': '33 kV incomer' },
  calls: { all: [['CMP-01', 'specific_energy', 'Air kWh/Nm³'], ['CMP-01', 'pressure', 'Header'], ['CHL-01', 'kw_tr', 'Chiller kW/TR'], ['N2-01', 'purity', 'N₂ purity'], ['TR-01', 'md', 'Max demand'], ['TR-01', 'pf', 'Power factor']],
    'CMP-01': [['CMP-01', 'specific_energy', 'Specific energy'], ['CMP-01', 'pressure', 'Pressure'], ['CMP-01', 'power', 'Power']], 'CHL-01': [['CHL-01', 'kw_tr', 'kW/TR'], ['CHL-01', 'supply_temp', 'Supply'], ['CHL-01', 'load', 'Load'], ['CHL-01', 'power', 'Power']],
    'N2-01': [['N2-01', 'purity', 'Purity'], ['N2-01', 'pressure', 'Pressure'], ['N2-01', 'flow', 'Flow']], 'TR-01': [['TR-01', 'load', 'Load'], ['TR-01', 'pf', 'Power factor'], ['TR-01', 'md', 'Max demand'], ['TR-01', 'thd', 'THD']] },
  info: { all: ['Utilities', 'Three screw compressors feed the plant header, the chillers cool the extruders, drawing emulsion and casting wheel, the PSA plant gives the CCV line its nitrogen and the 33 kV incomer feeds the works.',
    [['CMP-01', 'power', 'Air power'], ['CHL-01', 'power', 'Chiller power'], ['N2-01', 'flow', 'N₂ flow'], ['N2-01', 'pressure', 'N₂ pressure'], ['TR-01', 'load', 'Works load'], ['TR-01', 'pf', 'Power factor']]] },
  flows: [['Compressed air', 'air'], ['Chilled water', 'chw']],
  watch: { all: 'Nitrogen pressure below 12 bar at the CCV line lets steam voids form in the XLPE: start the standby PSA bed before the line slows.' },
};

export default twinBoards({ 'twin-cable-rod': boardCCR, 'twin-cable-strand': boardStrand, 'twin-cable-draw': boardDraw, 'twin-cable-insul': boardInsul, 'twin-cable-ccv': boardCCV, 'twin-cable-finish': boardFinish, 'twin-cable-dispatch': boardDispatch, 'twin-cable-util': boardUtil });
