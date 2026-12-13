/* Prince Pipes: 3D twins of the pipe plant. The extrusion hall (lines L03, L05 and L07), IMM cell B, the CPD bay,
   the utilities (chillers, compressors, main incomer) and the whole plant in one model. Values come from the PLCs,
   the wall gauges and the EMS; every part opens its asset. */
import { twinBoards } from './twin3d.jsx';
import { C, mkLine, tube, box, quad, lathe, cyl } from './twin-geo.js';
import { extrusionLine, extrusionLineDyn, imm, immDyn, cpdSet, chiller, compressor, transformer, switchgear, coolingTower, coolingTowerDyn, pipeRack, tank, conveyor, stackLight, pump } from './twin-kit.js';

/* ---------------- layout ---------------- */
const LN = n => ({ ext: `EXT-L0${n}`, drv: n === 7 ? null : `DRV-L0${n}`, vac: `VAC-L0${n}`, ho: `HO-L0${n}`, utg: n === 7 ? null : `UTG-L0${n}` });
const LINES = [[3, 0, C.pvc, 0.17], [5, 8, C.pvc, 0.16], [7, 16, C.cpvc, 0.08]];
const lineIds = n => Object.values(LN(n)).filter(Boolean);
const IMMS = [['IMM-14', 4, 1.0], ['IMM-22', 16, 0.85], ['IMM-31', 28, 1.15]];
const IMM_Y = 36;
const CPD = [['CPD-03', -17, 3], ['CPD-04', -17, 12]];
const UX = 62;

/* ---------------- buildings and site, solid (no frame lines) ----------------
   In cutaway the walls drop to a low dado and the roof goes, so the machines inside show; with cutaway off
   the plant is a closed set of buildings. */
const WALL = [232, 235, 238], DADO = [150, 158, 168], BAND = [38, 92, 168], ROOF = [196, 202, 208], FLOOR = [188, 200, 196], GLASS = [150, 186, 210];
function building(F, L, { x0, y0, x1, y1, h, u, floor = FLOOR, win = true, door, roof = ROOF }) {
  const t = 0.3; const w = x1 - x0, d = y1 - y0; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  box(F, { c: [cx, cy, -0.06], s: [w, d, 0.06], col: floor, u, bias: -500 });
  /* cutaway lowers every wall to its dado, like a model with the walls cut: the full wall and roof show only with cutaway off */
  const W = { shell: true, u };
  const wall = (c, s) => { box(F, { c, s: [s[0], s[1], 1.2], col: DADO, u }); box(F, { c: [c[0], c[1], 1.2], s: [s[0], s[1], h - 2.1], col: WALL, ...W }); box(F, { c: [c[0], c[1], h - 0.9], s: [s[0], s[1], 0.9], col: BAND, ...W }); };
  wall([cx, y0 + t / 2, 0], [w, t]); wall([cx, y1 - t / 2, 0], [w, t]); wall([x0 + t / 2, cy, 0], [t, d - 2 * t]); wall([x1 - t / 2, cy, 0], [t, d - 2 * t]);
  if (win) [y0 - 0.02, y1 + 0.02].forEach(y => { const n = Math.max(2, Math.round(w / 6)); for (let k = 0; k < n; k++) { const xa = x0 + 1 + k * (w - 2) / n, xb = xa + (w - 2) / n - 1.2; quad(F, [[xa, y, h * 0.55], [xb, y, h * 0.55], [xb, y, h - 1.3], [xa, y, h - 1.3]], { col: GLASS, ...W }); } });
  if (door) { const [dx, dw, dh] = door; quad(F, [[dx - dw / 2, y0 - 0.03, 0], [dx + dw / 2, y0 - 0.03, 0], [dx + dw / 2, y0 - 0.03, dh], [dx - dw / 2, y0 - 0.03, dh]], { col: [124, 132, 142], ...W }); }
  /* low-pitch roof, gone in cutaway */
  const r = h + Math.min(1.6, d * 0.06);
  quad(F, [[x0 - 0.3, y0 - 0.3, h], [x1 + 0.3, y0 - 0.3, h], [x1 + 0.3, cy, r], [x0 - 0.3, cy, r]], { col: roof, u, shell: true });
  quad(F, [[x1 + 0.3, y1 + 0.3, h], [x0 - 0.3, y1 + 0.3, h], [x0 - 0.3, cy, r], [x1 + 0.3, cy, r]], { col: mixRoof(roof), u, shell: true });
}
const mixRoof = c => c.map(v => v * 0.92);
/** Floor marking: painted walkway strip. */
const stripe = (F, x0, y0, x1, y1, u, col = [226, 190, 60]) => quad(F, [[x0, y0, 0.02], [x1, y0, 0.02], [x1, y1, 0.02], [x0, y1, 0.02]], { col, u, bias: -400 });
/** Solid pipe rack: steel posts and cross beams with the pipes on top. */
function rack(F, L, { from, to, h = 6, pipes, u }) {
  const dx = to[0] - from[0]; const n = Math.max(1, Math.round(Math.abs(dx) / 7));
  for (let i = 0; i <= n; i++) { const x = from[0] + dx * i / n; [-0.7, 0.7].forEach(o => box(F, { c: [x, from[1] + o, 0], s: [0.3, 0.3, h], col: [120, 132, 146], u })); box(F, { c: [x, from[1], h - 0.3], s: [0.3, 1.8, 0.3], col: [120, 132, 146], u }); }
  pipes.forEach(([r, col, flow], i) => mkLine(L)([[from[0], from[1] - 0.45 + i * 0.45, h + r], [to[0], from[1] - 0.45 + i * 0.45, h + r]], r * 2, col, { u, flow }));
}
/** Bundle of finished pipe on a pallet: strapped block with the pipe colour, ends showing. */
function bundle(F, { at, len = 5.6, w = 1.1, hh = 0.8, col, u, a }) {
  const [x, y, z] = at; box(F, { c: [x, y, z], s: [len * 0.9, w + 0.1, 0.14], col: C.wood, u, a });
  box(F, { c: [x, y, z + 0.14], s: [len, w, hh], col, u, a });
  [-len * 0.3, len * 0.3].forEach(o => box(F, { c: [x + o, y, z + 0.13], s: [0.12, w + 0.04, hh + 0.03], col: [60, 66, 76], u, a }));
  [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quad(F, [[x + sx * (len / 2 + 0.01), y - w / 2 + 0.06 + i * w / 4, z + 0.2 + j * hh / 3], [x + sx * (len / 2 + 0.01), y - w / 2 + 0.06 + i * w / 4 + w / 4 - 0.1, z + 0.2 + j * hh / 3], [x + sx * (len / 2 + 0.01), y - w / 2 + 0.06 + i * w / 4 + w / 4 - 0.1, z + 0.14 + (j + 1) * hh / 3], [x + sx * (len / 2 + 0.01), y - w / 2 + 0.06 + i * w / 4, z + 0.14 + (j + 1) * hh / 3]], { col: col.map(v => v * 0.55), u, a }); });
}
function forklift(F, { at, rot = 0, u }) {
  const [x, y] = at; const cs = Math.cos(rot), sn = Math.sin(rot); const P = (a, b) => [x + a * cs - b * sn, y + a * sn + b * cs];
  box(F, { c: [...P(0, 0), 0.25], s: [2.2, 1.2, 0.9], rot, col: [232, 140, 40], u });
  box(F, { c: [...P(-0.6, 0), 1.15], s: [1.0, 1.1, 0.15], rot, col: [60, 64, 70], u });
  [[-0.1, -0.5], [-0.1, 0.5], [-1.0, -0.5], [-1.0, 0.5]].forEach(([a, b]) => box(F, { c: [...P(a, b), 1.15], s: [0.08, 0.08, 1.0], rot, col: [60, 64, 70], u }));
  box(F, { c: [...P(1.2, 0), 0], s: [0.15, 1.0, 2.6], rot, col: [70, 74, 80], u });
  [-0.35, 0.35].forEach(b => box(F, { c: [...P(1.9, b), 0.1], s: [1.3, 0.14, 0.06], rot, col: [70, 74, 80], u }));
  [[0.7, -0.62], [0.7, 0.62], [-0.7, -0.62], [-0.7, 0.62]].forEach(([a, b]) => { const q = P(a, b); cyl(F, [q[0] - 0.01 * sn, q[1], 0.32], [q[0], q[1] + (b > 0 ? 0.2 : -0.2), 0.32], 0.32, { col: C.black, u }, 8); });
}
function tree(F, { at, h = 6, u }) { const [x, y] = at; cyl(F, [x, y, 0], [x, y, h * 0.35], 0.22, { col: [120, 92, 64], u }, 5); lathe(F, { o: [x, y, h * 0.28], prof: [[h * 0.26, 0], [h * 0.22, h * 0.4], [0.05, h * 0.72]], seg: 7, cap0: true, col: [92, 146, 96], u }); }
function truck(F, { at, col = [40, 90, 160], load, u }) {
  const [x, y] = at; box(F, { c: [x, y, 0.5], s: [11, 2.4, 0.4], col: [70, 74, 80], u }); box(F, { c: [x - 6.4, y, 0.5], s: [2.2, 2.4, 2.4], col, u });
  quad(F, [[x - 7.52, y - 1, 1.7], [x - 7.52, y + 1, 1.7], [x - 7.52, y + 1, 2.6], [x - 7.52, y - 1, 2.6]], { col: GLASS, u });
  [-6.2, -1.5, 3.5].forEach(o => [-1.1, 1.1].forEach(b => cyl(F, [x + o, y + b, 0.5], [x + o, y + b * 1.2, 0.5], 0.5, { col: C.black, u }, 8)));
  if (load) load.forEach(([dx, dy, dz, c]) => bundle(F, { at: [x + dx, y + dy, 0.9 + dz], len: 4.8, w: 1.0, hh: 0.7, col: c, u }));
}
function car(F, { at, col, u }) { const [x, y] = at; box(F, { c: [x, y, 0.25], s: [1.8, 4.2, 0.7], col, u }); box(F, { c: [x, y - 0.2, 0.95], s: [1.6, 2.2, 0.55], col: GLASS, u }); }

/* ---------------- scenes ---------------- */
function sceneExtrusion(F, L) {
  building(F, L, { x0: -5, y0: -6, x1: 57, y1: 21.5, h: 9.5, u: 'hall', door: [52, 5, 5] });
  /* aisle markings, MCC panels on the back wall, finished pipe store with a forklift */
  stripe(F, 45.6, -5.6, 45.9, 21, 'hall'); stripe(F, 47.9, -5.6, 48.2, 21, 'hall');
  for (let k = 0; k < 8; k++) { box(F, { c: [2 + k * 1.3, 20.9, 0], s: [1.2, 0.6, 2.2], col: [214, 218, 222], u: 'hall' }); quad(F, [[1.5 + k * 1.3, 20.58, 0.3], [2.5 + k * 1.3, 20.58, 0.3], [2.5 + k * 1.3, 20.58, 2.0], [1.5 + k * 1.3, 20.58, 2.0]], { col: BAND, u: 'hall' }); }
  LINES.forEach(([n, y, col]) => [0, 1].forEach(j => [0, 1].forEach(k => bundle(F, { at: [52.5, y - 2.6 + j * 1.4, k * 0.95], col: col === C.cpvc ? [222, 196, 150] : [128, 132, 140], u: 'l0' + n }))));
  forklift(F, { at: [50.5, 10], rot: Math.PI / 2, u: 'hall' });
  LINES.forEach(([n, y, col, r]) => extrusionLine(F, L, { at: [0, y, 0], ids: LN(n), u: 'l0' + n, pipeR: r, pipeCol: col, twin: n === 7 }));
  /* chilled water header along the hall */
  mkLine(L)([[-3, -3.6, 6.4], [47, -3.6, 6.4]], 0.3, C.water, { u: 'hall', flow: 'chw' });
  LINES.forEach(([, y]) => mkLine(L)([[12, -3.6, 6.4], [12, y - 1.4, 6.4], [12, y - 1.4, 1.8]], 0.12, C.water, { u: 'hall' }));
}
const dynExtrusion = (F, L, t, V, motion) => LINES.forEach(([n, y, col, r]) => { extrusionLineDyn(F, L, t, V, { at: [0, y, 0], ids: LN(n), u: 'l0' + n, pipeR: r, pipeCol: col, motion }); if (n === 7) extrusionLineDyn(F, L, t + 3, V, { at: [0, y + 0.45, 0], ids: LN(n), u: 'l0' + n, pipeR: r, pipeCol: col, motion }); });

function sceneIMM(F, L) {
  building(F, L, { x0: -5, y0: IMM_Y - 6.5, x1: 37, y1: IMM_Y + 7.5, h: 8, u: 'cell', door: [30, 4, 4.2] });
  /* mould temperature controllers beside each machine, cartons of fittings at the end of the conveyor */
  IMMS.forEach(([a, x, s]) => { box(F, { c: [x - 1.2, IMM_Y + 2.1 * s, 0], s: [0.9, 0.7, 1.1], col: [214, 218, 222], a, u: a.toLowerCase() }); quad(F, [[x - 1.5, IMM_Y + 2.1 * s - 0.36, 0.6], [x - 0.9, IMM_Y + 2.1 * s - 0.36, 0.6], [x - 0.9, IMM_Y + 2.1 * s - 0.36, 1.0], [x - 1.5, IMM_Y + 2.1 * s - 0.36, 1.0]], { col: BAND, a, u: a.toLowerCase() }); });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(F, { c: [33.2 + i * 0.9, IMM_Y - 5 + j * 0.9, 0], s: [0.8, 0.8, 0.7 + ((i + j) % 2) * 0.7], col: [196, 160, 112], u: 'cell' });
  stripe(F, -4.6, IMM_Y - 4.6, 36.6, IMM_Y - 4.3, 'cell');
  IMMS.forEach(([a, x, s]) => imm(F, L, { at: [x, IMM_Y, 0], a, u: a.toLowerCase(), size: s, accent: a === 'IMM-22' ? C.teal : C.blue }));
  /* granulator, part bins and the chilled water header for the moulds */
  box(F, { c: [-1.5, IMM_Y + 4, 0], s: [1.6, 1.4, 1.6], col: C.green, u: 'cell' });
  [8, 20, 33].forEach(x => box(F, { c: [x, IMM_Y + 4.4, 0], s: [1.2, 1.0, 1.0], col: [80, 120, 170], u: 'cell' }));
  mkLine(L)([[-3, IMM_Y + 2.6, 5.2], [35, IMM_Y + 2.6, 5.2]], 0.26, C.water, { u: 'cell', flow: 'chw' });
  IMMS.forEach(([a, x]) => mkLine(L)([[x + 1.5, IMM_Y + 2.6, 5.2], [x + 1.5, IMM_Y + 0.6, 5.2], [x + 1.5, IMM_Y + 0.6, 2.4]], 0.08, C.water, { a, u: a.toLowerCase() }));
  conveyor(F, L, { from: [-3, IMM_Y - 3.2, 0.8], to: [35, IMM_Y - 3.2, 0.8], w: 0.7, u: 'cell' });
}
const dynIMM = (F, L, t, V, motion) => IMMS.forEach(([a, x, s]) => immDyn(F, L, t + x, V, { at: [x, IMM_Y, 0], a, u: a.toLowerCase(), size: s, motion }));
const marksIMM = V => IMMS.flatMap(([a, x, s]) => stackLight([x - 1.6 * s, IMM_Y - 1.2 * s, 2.6 * s], V.st(a)));

function sceneCPD(F, L) {
  building(F, L, { x0: -25, y0: -4, x1: -8.5, y1: 19, h: 12.5, u: 'bay', door: [-12, 4, 4.5] });
  /* resin bags on pallets for the bag dump, glass-fronted control room */
  [[-22.4, 16.4], [-20.8, 16.4]].forEach(([x, y]) => { box(F, { c: [x, y, 0], s: [1.3, 1.1, 0.14], col: C.wood, u: 'bay' }); box(F, { c: [x, y, 0.14], s: [1.2, 1.0, 1.1], col: [236, 236, 230], u: 'bay' }); });
  box(F, { c: [-22, -1.6, 0], s: [4, 3, 3], col: [226, 230, 234], u: 'bay' }); quad(F, [[-20.1, -0.08, 1.0], [-23.9, -0.08, 1.0], [-23.9, -0.08, 2.6], [-20.1, -0.08, 2.6]], { col: GLASS, u: 'bay' });
  CPD.forEach(([a, x, y]) => cpdSet(F, L, { at: [x, y, 0], a, u: a.toLowerCase() }));
  /* resin silos outside, bag dump station, conveying lines to the extruders */
  [[-29, 2], [-29, 8], [-29, 14]].forEach(([x, y], i) => tank(F, L, { at: [x, y, 0], r: 2, h: 9, cone: 2.6, roof: 0.6, col: i === 2 ? C.cream : C.white, legsH: 2.4, u: 'bay' }));
  [[-29, 2], [-29, 8], [-29, 14]].forEach(([x, y]) => mkLine(L)([[x, y, 2.6], [-24, y, 2.6], [-20, y < 8 ? 3 : 12, 7.4]], 0.18, C.steel, { u: 'bay', flow: 'air' }));
  box(F, { c: [-12, 8, 0], s: [2, 2, 1.8], col: C.yellow, u: 'bay' });
  CPD.forEach(([a, x, y]) => mkLine(L)([[x + 2.4, y, 1.4], [-10, y, 1.4], [-10, y, 7.4], [-6, y < 8 ? 0 : 8, 7.4]], 0.16, C.steel, { a, u: a.toLowerCase(), flow: 'product' }));
}

function sceneUtil(F, L, whole) {
  const ux = UX;
  box(F, { c: [ux + 9, 9.5, -0.1], s: [28, 31, 0.1], col: [176, 178, 172], u: 'util', bias: -600 });
  /* chiller house */
  building(F, L, { x0: ux - 3.5, x1: ux + 9, y0: -4.5, y1: 8, h: 6, u: 'chillers', win: false, door: [ux + 4, 3, 3.6] });
  chiller(F, L, { at: [ux - 1, -0.5, 0], a: 'CH-02', u: 'chillers', s: 1.1 });
  chiller(F, L, { at: [ux - 1, 4.5, 0], a: 'CH-05', u: 'chillers', s: 0.95 });
  pump(F, L, { at: [ux + 6.5, -1.5, 0], a: 'CH-02', u: 'chillers' }); pump(F, L, { at: [ux + 6.5, 4.0, 0], a: 'CH-05', u: 'chillers' });
  coolingTower(F, L, { at: [ux + 14, -1, 0], cells: 2, u: 'chillers' });
  tube(F, { path: [[ux + 7.5, -0.5, 1.0], [ux + 11.8, -0.5, 1.0]], r: 0.16, col: C.water, u: 'chillers' });
  /* compressor room */
  building(F, L, { x0: ux - 3.5, x1: ux + 9, y0: 10.5, y1: 20.5, h: 5.2, u: 'air', win: false, door: [ux + 4, 3, 3.4] });
  compressor(F, L, { at: [ux, 13.8, 0], a: 'AC-01', u: 'air' });
  compressor(F, L, { at: [ux, 17.4, 0], a: 'AC-02', u: 'air' });
  tank(F, L, { at: [ux + 6.4, 15.5, 0], r: 0.9, h: 3.4, roof: 0.5, col: C.white, u: 'air' });
  /* substation: 33 kV incomer, transformer, switchgear */
  transformer(F, L, { at: [ux + 15, 15, 0], a: 'MDB-01', u: 'power', s: 1.3 });
  switchgear(F, L, { at: [ux + 12, 21.5, 0], n: 7, a: 'MDB-01', u: 'power' });
  /* transformer yard: gravel bed and a low solid wall */
  box(F, { c: [ux + 15, 15, -0.04], s: [7, 7, 0.08], col: [150, 146, 138], u: 'power', bias: -450 });
  [[ux + 15, 11.5, 7, 0.2], [ux + 15, 18.5, 7, 0.2], [ux + 18.5, 15, 0.2, 7]].forEach(([x, y, w, d]) => box(F, { c: [x, y, 0], s: [w, d, 1.6], col: [206, 206, 200], u: 'power' }));
  mkLine(L)([[ux + 15, 12, 0], [ux + 15, 12, 7], [ux + 15, 4, 7]], 0.2, C.dark, { a: 'MDB-01', u: 'power' });
  [[ux + 14.3, 12], [ux + 15.7, 12]].forEach(([x, y]) => mkLine(L)([[x, y, 7], [x, y, 7.6]], 0.12, [200, 170, 140], { a: 'MDB-01', u: 'power' }));
  /* headers to the plant */
  rack(F, L, { from: [ux - 4, 2, 0], to: [whole ? 57 : ux - 12, 2, 0], h: 6, pipes: [[0.2, C.water, 'chw'], [0.15, C.water], [0.12, C.steel, 'air']], u: 'util' });
}
const dynUtil = (F, L, t) => coolingTowerDyn(F, L, t, { at: [UX + 14, -1, 0], cells: 2, u: 'chillers' });

/* ---------------- boards ---------------- */
const lineView = n => ({ label: `Line L0${n}`, assets: lineIds(n), yaw: -0.5, pitch: 0.42 });
const lineCalls = n => {
  const i = LN(n); const out = [[i.ext, 'barrel_z4', 'Barrel zone 4'], [i.ext, 'melt_pressure', 'Melt pressure'], [i.ext, 'throughput', 'Throughput'], [i.vac, 'vacuum', 'Calibrator vacuum'], [i.vac, 'water_temp', 'Spray water'], [i.ho, 'line_speed', 'Line speed']];
  if (i.drv) out.push([i.drv, 'vel_rms', 'Drive vibration']);
  if (i.utg) out.push([i.utg, 'wall_min', 'Min wall'], [i.utg, 'weight_m', 'Weight per metre']);
  return out;
};
const lineInfo = n => {
  const i = LN(n);
  const title = { 3: 'Line L03 · PVC-U pressure pipe 90–160 mm', 5: 'Line L05 · PVC-U pressure pipe 110 mm', 7: 'Line L07 · CPVC hot and cold water, twin strand' }[n];
  const tiles = [[i.ext, 'throughput', 'Throughput'], [i.ext, 'melt_pressure', 'Melt pressure'], [i.ext, 'barrel_z4', 'Barrel zone 4'], [i.vac, 'vacuum', 'Calibrator vacuum']];
  tiles.push(...(i.utg ? [[i.utg, 'weight_m', 'Weight per metre'], [i.utg, 'wall_min', 'Min wall']] : [[i.ho, 'line_speed', 'Line speed'], [i.ho, 'cycle_time', 'Cut cycle']]));
  return [title, 'Dry blend from the CPD bay is fed to the twin-screw extruder, sized in the vacuum calibrator, cooled in the spray tanks, gauged ultrasonically, pulled by the haul-off and cut and belled to length.', tiles];
};
const watchLine = n => V => { const i = LN(n); return `Melt pressure ${Math.round(V.r(i.ext, 'melt_pressure', 230))} bar and barrel zone 4 at ${Math.round(V.r(i.ext, 'barrel_z4', 185))} °C set how the melt reaches the die. ${i.utg ? `The wall gauge reads ${V.r(i.utg, 'weight_m', 1.86).toFixed(3)} kg/m against a 1.80–1.93 band: every 0.01 kg/m over the minimum is resin given away.` : 'The twin haul-off pulls both strands; a cut length drift shows first in the cut cycle.'} Cutaway shows the barrel and the water in the calibrator.`; };

const extrusion = {
  title: '3D twin · extrusion hall · lines L03, L05, L07 · live', note: '3D model from the hall layout; values from the line PLCs, wall gauges and EMS',
  build: sceneExtrusion, dyn: dynExtrusion, yaw: -0.55, pitch: 0.5, tmax: 260, cutaway: true,
  views: { all: { label: 'Overview' }, l03: lineView(3), l05: lineView(5), l07: lineView(7) },
  tags: { l03: 'L03 · PVC-U 90–160 mm', l05: 'L05 · PVC-U 110 mm', l07: 'L07 · CPVC twin strand' },
  calls: { all: [['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['VAC-L05', 'vacuum', 'L05 calibrator vacuum'], ['EXT-L07', 'barrel_z4', 'L07 barrel zone 4'], ['HO-L03', 'line_speed', 'L03 line speed'], ['EXT-L05', 'throughput', 'L05 throughput']],
    l03: lineCalls(3), l05: lineCalls(5), l07: lineCalls(7) },
  info: { all: ['Extrusion hall · three lines', 'PVC-U and CPVC pipe from dry blend to belled lengths. Every machine on the line is bound to its asset in the UNS: click one for its tags, double-click to fly to the line.',
    [['EXT-L03', 'throughput', 'L03 throughput'], ['EXT-L05', 'throughput', 'L05 throughput'], ['EXT-L07', 'throughput', 'L07 throughput'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['VAC-L05', 'vacuum', 'L05 calibrator vacuum']]],
    l03: lineInfo(3), l05: lineInfo(5), l07: lineInfo(7) },
  watch: { all: 'Weight per metre above the band is resin given away; below it the pipe fails the pressure class. Vacuum and spray water temperature set ovality. Melt pressure rising at the same speed points to a blocked screen pack.', l03: watchLine(3), l05: watchLine(5), l07: watchLine(7) },
  flows: [['Chilled water', 'chw']], flowNote: 'Pipe moves at the live line speed (shown 4× faster)',
};

const immView = (a, s) => ({ label: a.replace('IMM-', 'IMM '), assets: [a], yaw: -0.45, pitch: 0.4, distK: 1.1 });
const immInfo = (a, txt) => [txt, 'The injection unit melts the compound and fills the mould; the clamp holds it while the part cools, then opens and the picker takes the sprue. Cycle time is mostly cooling time.',
  [[a, 'cycle_time', 'Cycle time'], [a, 'cool_time', 'Cooling time'], [a, 'inj_time', 'Injection time'], [a, 'shots_h', 'Shots per hour'], [a, 'kwh_shot', 'Energy per shot']]];
const immCalls = a => [[a, 'cycle_time', 'Cycle time'], [a, 'cool_time', 'Cooling time'], [a, 'inj_time', 'Injection time'], [a, 'kwh_shot', 'Energy per shot'], [a, 'shots_h', 'Shots per hour']];
const immCell = {
  title: '3D twin · IMM cell B · PVC and CPVC fittings · live', note: '3D model from the cell layout; values from the machine controllers and EMS',
  build: sceneIMM, dyn: dynIMM, marks: marksIMM, yaw: -0.5, pitch: 0.5, tmax: 260, cutaway: true,
  views: { all: { label: 'Overview' }, 'imm-14': immView('IMM-14'), 'imm-22': immView('IMM-22'), 'imm-31': immView('IMM-31') },
  tags: { 'imm-14': 'IMM 14 · 250 T', 'imm-22': 'IMM 22 · 180 T', 'imm-31': 'IMM 31 · 350 T' },
  calls: { all: [['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['IMM-22', 'cycle_time', 'IMM 22 cycle'], ['IMM-31', 'cycle_time', 'IMM 31 cycle'], ['IMM-14', 'cool_time', 'IMM 14 cooling time']],
    'imm-14': immCalls('IMM-14'), 'imm-22': immCalls('IMM-22'), 'imm-31': immCalls('IMM-31') },
  info: { all: ['IMM cell B · three machines', 'Tees, elbows and couplers for the PVC and CPVC ranges. The moving platen and the picker follow each machine’s live cycle; the stack light shows its state.',
    [['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['IMM-22', 'cycle_time', 'IMM 22 cycle'], ['IMM-31', 'cycle_time', 'IMM 31 cycle'], ['IMM-14', 'shots_h', 'IMM 14 shots/h'], ['IMM-22', 'shots_h', 'IMM 22 shots/h'], ['IMM-31', 'shots_h', 'IMM 31 shots/h']]],
    'imm-14': immInfo('IMM-14', 'IMM 14 · 250 T · 110 mm tee mould'), 'imm-22': immInfo('IMM-22', 'IMM 22 · 180 T · CPVC elbow, 4 cavities'), 'imm-31': immInfo('IMM-31', 'IMM 31 · 350 T · 160 mm coupler') },
  watch: { all: 'Cooling time is most of the cycle: mould water temperature and flow from the chiller header decide it. A cycle above 38 s on the tee mould costs about 90 shots a shift.' },
  flows: [['Mould chilled water', 'chw']], flowNote: 'Platen and picker follow the live cycle (shown 3× faster)',
};

const cpdInfo = (a, n) => [`CPD set ${n} · hot mixer 500 L and cooler 1,500 L`, 'Resin, stabiliser, filler and lubricants are weighed into the hot mixer, heated by friction to about 120 °C, dropped into the cooler and cooled to below 45 °C before the dry blend goes to the extruders.',
  [[a, 'hot_temp', 'Hot mixer drop temp'], [a, 'cool_temp', 'Cooler discharge'], [a, 'batch_cycle', 'Batch cycle'], [a, 'heat_duty', 'Heat duty'], [a, 'power', 'Power']]];
const cpd = {
  title: '3D twin · CPD bay · PVC compounding · live', note: '3D model from the bay layout; values from the mixer PLCs and EMS',
  build: sceneCPD, yaw: 2.3, pitch: 0.5, tmax: 260, cutaway: true,
  views: { all: { label: 'Overview' }, 'cpd-03': { label: 'CPD set 3', assets: ['CPD-03'] }, 'cpd-04': { label: 'CPD set 4', assets: ['CPD-04'] } },
  tags: { 'cpd-03': 'CPD set 3', 'cpd-04': 'CPD set 4' },
  calls: { all: [['CPD-03', 'hot_temp', 'Set 3 hot mixer'], ['CPD-03', 'batch_cycle', 'Set 3 batch cycle'], ['CPD-04', 'hot_temp', 'Set 4 hot mixer'], ['CPD-04', 'cool_temp', 'Set 4 cooler']],
    'cpd-03': [['CPD-03', 'hot_temp', 'Hot mixer'], ['CPD-03', 'cool_temp', 'Cooler'], ['CPD-03', 'batch_cycle', 'Batch cycle'], ['CPD-03', 'power', 'Power']], 'cpd-04': [['CPD-04', 'hot_temp', 'Hot mixer'], ['CPD-04', 'cool_temp', 'Cooler'], ['CPD-04', 'batch_cycle', 'Batch cycle'], ['CPD-04', 'power', 'Power']] },
  info: { all: ['CPD bay · dry blend for the extruders', 'Resin from the silos and additives from the bag dump station are mixed in two hot and cooler sets; the dry blend is conveyed to the extruder hoppers in the hall.',
    [['CPD-03', 'hot_temp', 'Set 3 hot mixer'], ['CPD-04', 'hot_temp', 'Set 4 hot mixer'], ['CPD-03', 'batch_cycle', 'Set 3 batch cycle'], ['CPD-04', 'batch_cycle', 'Set 4 batch cycle'], ['CPD-03', 'cool_temp', 'Set 3 cooler'], ['CPD-04', 'cool_temp', 'Set 4 cooler']]],
    'cpd-03': cpdInfo('CPD-03', 3), 'cpd-04': cpdInfo('CPD-04', 4) },
  watch: { all: 'A drop temperature below 110 °C leaves the stabiliser undispersed; above 126 °C the blend starts to degrade. A cooler discharge above 48 °C makes the blend lump in the silo. Cutaway shows both vessels.' },
  flows: [['Resin by air', 'air'], ['Dry blend to the lines', 'product']],
};

const util = {
  title: '3D twin · utilities · chillers, compressors and the main incomer · live', note: '3D model from the utility layout; values from the EMS and the chiller and compressor controllers',
  build: (F, L) => sceneUtil(F, L, false), dyn: dynUtil, yaw: -0.7, pitch: 0.5, tmax: 150, cutaway: true,
  views: { all: { label: 'Overview' }, chillers: { label: 'Chillers', assets: ['CH-02', 'CH-05'] }, air: { label: 'Compressed air', assets: ['AC-01', 'AC-02'] }, power: { label: 'Main incomer', assets: ['MDB-01'] } },
  tags: { chillers: 'Chiller house', air: 'Compressor room', power: '33 kV incomer' },
  calls: { all: [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'starts_h', 'AC-02 starts'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']],
    chillers: [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-02', 'delta_t', 'CH-02 ΔT'], ['CH-02', 'power', 'CH-02 power'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['CH-05', 'delta_t', 'CH-05 ΔT'], ['CH-05', 'power', 'CH-05 power']],
    air: [['AC-01', 'load_factor', 'AC-01 load'], ['AC-01', 'starts_h', 'AC-01 starts'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'load_factor', 'AC-02 load'], ['AC-02', 'starts_h', 'AC-02 starts'], ['AC-02', 'power', 'AC-02 power']],
    power: [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']] },
  info: { all: ['Utilities · water, air and power', 'Chiller 2 serves the extrusion header and chiller 5 the moulding header; two 90 kW screw compressors feed the air ring; the plant is fed at 33 kV through a 5 MVA transformer.',
    [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'load_factor', 'AC-02 load'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']]],
    chillers: ['Chillers · 120 TR and 80 TR', 'Water-cooled screw chillers with the cooling tower on the roof line. A ΔT below 3 °C means more flow than the load needs: pump energy wasted.', [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-02', 'delta_t', 'CH-02 ΔT'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['CH-05', 'delta_t', 'CH-05 ΔT'], ['CH-02', 'power', 'CH-02 power'], ['CH-05', 'power', 'CH-05 power']]],
    air: ['Compressed air · 2 × 90 kW screw', 'Load/unload screw compressors with a common receiver. More than 8 starts an hour means the pressure band is too narrow for the receiver.', [['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'load_factor', 'AC-02 load'], ['AC-01', 'starts_h', 'AC-01 starts'], ['AC-02', 'starts_h', 'AC-02 starts'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'power', 'AC-02 power']]],
    power: ['Main incomer · 33 kV, 5 MVA', 'Grid supply through the main transformer to the plant switchboard. Power factor below 0.95 is billed as a penalty.', [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']]] },
  flows: [['Chilled water', 'chw'], ['Process water', 'water'], ['Compressed air', 'air']],
};

/* site: lawns, roads, trees, admin block, gate, parking and a truck at the finished goods door */
function site(F, L) {
  const u = 'site';
  box(F, { c: [26, 14, -0.2], s: [140, 82, 0.1], col: [150, 182, 130], u, bias: -1000 });
  quad(F, [[-44, -13, -0.08], [96, -13, -0.08], [96, -8, -0.08], [-44, -8, -0.08]], { col: [92, 96, 104], u, bias: -900 });
  quad(F, [[-44, 24.5, -0.08], [96, 24.5, -0.08], [96, 28.5, -0.08], [-44, 28.5, -0.08]], { col: [92, 96, 104], u, bias: -900 });
  quad(F, [[-36, -8, -0.08], [-32, -8, -0.08], [-32, 54, -0.08], [-36, 54, -0.08]], { col: [92, 96, 104], u, bias: -900 });
  for (let x = -40; x < 94; x += 6) quad(F, [[x, -10.6, -0.06], [x + 3, -10.6, -0.06], [x + 3, -10.4, -0.06], [x, -10.4, -0.06]], { col: [236, 236, 230], u, bias: -850 });
  box(F, { c: [8, -21, 0], s: [22, 9, 7.5], col: WALL, u }); box(F, { c: [8, -21, 7.5], s: [22.4, 9.4, 0.5], col: BAND, u });
  [1.2, 3.8].forEach(z => quad(F, [[-2.8, -25.52, z], [18.8, -25.52, z], [18.8, -25.52, z + 1.8], [-2.8, -25.52, z + 1.8]], { col: GLASS, u }));
  box(F, { c: [8, -26.8, 3], s: [5, 2.6, 0.3], col: BAND, u });
  box(F, { c: [-30, -11.4, 0], s: [2.6, 2.2, 2.6], col: WALL, u }); box(F, { c: [-30, -11.4, 2.6], s: [3, 2.6, 0.25], col: BAND, u });
  [[24, [196, 60, 50]], [26.4, [230, 232, 236]], [28.8, [60, 66, 76]], [31.2, [70, 110, 170]], [33.6, [200, 200, 196]]].forEach(([x, col]) => car(F, { at: [x, -20.5], col, u }));
  truck(F, { at: [50, -10.5], u, load: [[-1.2, -0.55, 0, [128, 132, 140]], [-1.2, 0.55, 0, [128, 132, 140]], [-1.2, 0, 0.8, [222, 196, 150]]] });
  [[-40, -18], [-24, -18], [-14, -18], [40, -18], [62, -18], [74, -18], [88, -18], [-40, 6], [-40, 20], [-40, 34], [92, 6], [92, 30], [44, 46], [60, 46], [76, 46]].forEach(([x, y], i) => tree(F, { at: [x, y], h: 5 + (i % 3), u }));
}
function scenePlant(F, L) { site(F, L); sceneCPD(F, L); sceneExtrusion(F, L); sceneIMM(F, L); sceneUtil(F, L, true); }
const plant = {
  title: '3D twin · Prince Pipes plant · compounding to finished pipe and fittings · live', note: '3D model from the plant layout; values from PLCs, gauges and EMS',
  build: scenePlant, dyn: (F, L, t, V, mo) => { dynExtrusion(F, L, t, V, mo); dynIMM(F, L, t, V, mo); dynUtil(F, L, t); }, marks: marksIMM, tmax: 260, yaw: -0.6, pitch: 0.62, spin: true, cutaway: true,
  views: { all: { label: 'Overview' }, cpd: { label: 'CPD bay', assets: ['CPD-03', 'CPD-04'] }, hall: { label: 'Extrusion', assets: [...lineIds(3), ...lineIds(5), ...lineIds(7)] }, imm: { label: 'IMM cell', assets: IMMS.map(x => x[0]) }, util: { label: 'Utilities', assets: ['CH-02', 'CH-05', 'AC-01', 'AC-02', 'MDB-01'] } },
  tags: { cpd: 'CPD bay', hall: 'Extrusion hall', imm: 'IMM cell B', util: 'Utilities' },
  calls: { all: [['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['CPD-03', 'hot_temp', 'CPD 3 hot mixer'], ['CH-02', 'supply_temp', 'Chiller 2 supply'], ['MDB-01', 'load', 'Plant load']],
    cpd: [['CPD-03', 'hot_temp', 'Set 3 hot mixer'], ['CPD-04', 'hot_temp', 'Set 4 hot mixer'], ['CPD-03', 'cool_temp', 'Set 3 cooler'], ['CPD-04', 'cool_temp', 'Set 4 cooler']],
    hall: [['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['VAC-L05', 'vacuum', 'L05 vacuum'], ['EXT-L07', 'barrel_z4', 'L07 barrel zone 4'], ['HO-L03', 'line_speed', 'L03 line speed']],
    imm: [['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['IMM-22', 'cycle_time', 'IMM 22 cycle'], ['IMM-31', 'cycle_time', 'IMM 31 cycle']],
    util: [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['AC-01', 'load_factor', 'AC-01 load'], ['MDB-01', 'load', 'Plant load']] },
  info: { all: ['Plant · from resin to pipe and fittings', 'Dry blend from the CPD bay feeds three extrusion lines; IMM cell B moulds the fittings; chillers, compressors and the 33 kV incomer serve them. Double-click an area to fly to it.',
    [['EXT-L03', 'throughput', 'L03 throughput'], ['EXT-L05', 'throughput', 'L05 throughput'], ['IMM-14', 'shots_h', 'IMM 14 shots/h'], ['CPD-03', 'batch_cycle', 'CPD 3 batch cycle'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']]] },
  flows: [['Resin by air', 'air'], ['Dry blend', 'product'], ['Chilled water', 'chw']],
};

export default twinBoards({ 'twin-plant': plant, 'twin-extrusion': extrusion, 'twin-imm': immCell, 'twin-cpd': cpd, 'twin-utilities': util });
