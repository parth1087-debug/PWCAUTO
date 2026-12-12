/* Smart CMMS plant (polymer compounding and moulding): three 3D twins.
   Production: both twin-screw compounding lines from gearbox to pelletiser, the granule belt to the silos, the
   auto-lube unit and its lines, the moulding bay with two injection moulding machines under the EOT crane, the tool
   room VMC and the belt and safety cameras. Utilities: the compressor house, cooling tower with its gearbox fan,
   cooling water pumps, process chiller and the thermic fluid heater with its FD and ID fans. Electrical: 11 kV HT
   board, two transformers, the LT PCC with MCCs and APFC under the thermal camera, the DG set and the UPS. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, clamp } from './twin-geo.js';
import { shed, tank, motor, pump, chiller, compressor, transformer, switchgear, dgSet, coolingTower, coolingTowerDyn, camera, cabinet, stackLight, conveyor, imm, immDyn, cnc } from './twin-kit.js';
import { floorQuad, pipe } from './twin-process.js';
import { fan, chimney } from './twin-energy.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const ln = (L, pts, w, col, o) => mkLine(L)(pts, w, col, o);

/* ================= production ================= */
const EXT = [{ id: 'EXT-01', y: -9.5, s: 1 }, { id: 'EXT-02', y: -4, s: 0.8 }];
const GRAN = [230, 226, 214];
/** Twin-screw compounding line along +x from x0: main motor, gearbox, barrel with heater bands, gravimetric feeder, strand die, water bath, pelletiser. */
function compounder(F, L, { x0, y, s, a, u }) {
  const X = k => x0 + k * s;
  motor(F, L, { at: [X(0), y, 0.9 * s], ax: [1, 0, 0], len: 2.2 * s, r: 0.65 * s, a, u, col: C.blue });
  box(F, { c: [X(1.1), y, 0], s: [2.6 * s, 1.3 * s, 0.4], col: C.dark, a, u });
  box(F, { c: [X(3.6), y, 0], s: [2.2 * s, 1.8 * s, 1.9 * s], col: [96, 122, 150], a, u, cut: true, heat: V => V.r(a, 'oil_temp', 55) });
  box(F, { c: [X(10.6), y, 0], s: [12 * s, 1.2 * s, 0.9 * s], col: [200, 204, 208], a, u });
  cyl(F, [X(4.7), y, 1.35 * s], [X(16.6), y, 1.35 * s], 0.42 * s, { col: C.steel, a, u, cut: true, heat: V => V.r(a, 'melt_temp', 228) }, 14);
  for (let k = 0; k < 9; k++) cyl(F, [X(5.4 + k * 1.25), y, 1.35 * s], [X(6.2 + k * 1.25), y, 1.35 * s], 0.55 * s, { col: [180, 110, 90], a, u, heat: V => V.r(a, 'melt_temp', 228) - 10 }, 12);
  ln(L, [[X(5.6), y - 0.6 * s, 0], [X(5.6), y - 0.6 * s, 3.4 * s], [X(5.6), y + 0.6 * s, 3.4 * s], [X(5.6), y + 0.6 * s, 0]], 0.1, C.struct, { a, u });
  lathe(F, { o: [X(5.6), y, 3.4 * s], prof: [[0.2, 0], [0.8 * s, 0.9 * s], [0.8 * s, 2.2 * s]], cap1: true, seg: 12, col: C.white, a, u });
  ln(L, [[X(5.6), y, 3.4 * s], [X(5.6), y, 1.8 * s]], 0.14, C.steel, { a, u });
  box(F, { c: [X(17.1), y, 0.9 * s], s: [1.0 * s, 1.1 * s, 0.9 * s], col: C.dark, a, u, heat: V => V.r(a, 'melt_temp', 228) });
  box(F, { c: [X(21), y, 0], s: [6 * s, 1.0 * s, 0.8 * s], col: [110, 160, 200], a, u });
  box(F, { c: [X(25.2), y, 0], s: [1.8 * s, 1.4 * s, 1.6 * s], col: C.green, a, u });
}
function scenePlant(F, L) {
  floorQuad(F, -4, -18, 52, 20, 'plant');
  shed(F, L, { x0: -2, y0: -14, x1: 40, y1: 0, h: 10, ridge: 1, bay: 7, u: 'comp' });
  shed(F, L, { x0: -2, y0: 0, x1: 40, y1: 17, h: 11, ridge: 1, bay: 7, u: 'mould' });
  EXT.forEach(({ id, y, s }) => compounder(F, L, { x0: 1, y, s, a: id, u: 'comp' }));
  /* granule belt from both pelletisers up to the silos */
  conveyor(F, L, { from: [27.5, -12, 0.9], to: [27.5, -2.5, 0.9], w: 0.8, a: 'CNV-01', u: 'cnv' });
  conveyor(F, L, { from: [28.4, -2.5, 1.0], to: [41.5, -2.5, 9.0], w: 0.9, a: 'CNV-01', u: 'cnv' });
  [[44, -6.5], [44, -10.5]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.6, h: 6, cone: 1.6, legsH: 2.6, roof: 0.6, col: C.white, a: 'CNV-01', u: 'cnv' }));
  ln(L, [[41.6, -2.5, 9.0], [44, -6.5, 9.4]], 0.25, C.steel, { a: 'CNV-01', u: 'cnv' });
  camera(F, L, { p: [34, 0.4, 6.5], look: [34, -2.5, 5], a: 'VIS-02', u: 'cnv', size: 0.6, frustum: false }); ln(L, [[34, 0.6, 6.6], [34, 0.6, 0]], 0.08, C.dark, { a: 'VIS-02', u: 'cnv' });
  /* auto-lube pump and its lines to the gearboxes, barrels and conveyor pulleys */
  box(F, { c: [12, -12.8, 0], s: [1.4, 0.8, 1.4], col: C.red, a: 'LUB-01', u: 'comp' }); cyl(F, [12, -12.8, 1.4], [12, -12.8, 2.3], 0.4, { col: [220, 200, 120], a: 'LUB-01', u: 'comp' }, 12);
  [[[12, -12.8, 2.0], [12, -12.4, 3.2], [4.6, -12.4, 3.2], [4.6, -9.5, 1.9]], [[12, -12.4, 3.2], [12, -6, 3.2], [4.5, -6, 3.2], [4.5, -4, 1.6]], [[12, -12.4, 3.2], [27.5, -12.4, 3.2], [27.5, -12, 1.2]]].forEach(p => ln(L, p, 0.05, [200, 160, 60], { a: 'LUB-01', u: 'comp', dash: true }));
  /* moulding bay with crane runway; tool room in the corner */
  imm(F, L, { at: [8, 6, 0], a: 'IMM-01', u: 'mould', size: 1.2 }); imm(F, L, { at: [21, 6, 0], a: 'IMM-02', u: 'mould', size: 1.0 });
  [3, 7, 11, 15].forEach(x => box(F, { c: [x, 14, 0], s: [2.4, 1.6, 1.4], col: [176, 120, 70], a: 'CRN-01', u: 'mould' }));
  [0.4, 16.6].forEach(y => ln(L, [[-2, y, 8.6], [40, y, 8.6]], 0.3, C.rail, { a: 'CRN-01', u: 'mould' }));
  ln(L, [[29, 9, 0], [29, 17, 0], [29, 17, 3], [29, 9, 3], [29, 9, 0]], 0.08, C.struct, { u: 'tool' }); ln(L, [[29, 9, 3], [40, 9, 3]], 0.08, C.struct, { u: 'tool' });
  cnc(F, L, { at: [35, 13, 0], a: 'CNC-01', u: 'tool', kind: 'vmc', w: 3.2, d: 2.6, h: 2.8 });
  camera(F, L, { p: [-1.5, 8, 7], look: [12, 8, 0], a: 'VIS-04', u: 'mould', size: 0.7, frustum: false });
}
function dynPlant(F, L, t, V, motion) {
  immDyn(F, L, t, V, { at: [8, 6, 0], a: 'IMM-01', u: 'mould', size: 1.2, motion }); immDyn(F, L, t, V, { at: [21, 6, 0], a: 'IMM-02', u: 'mould', size: 1.0, motion });
  /* crane travels along the bay */
  const cx = 6 + (motion ? (0.5 + 0.5 * Math.sin(t * 0.08)) * 22 : 6); const ty = 8 + (motion ? 4 * Math.sin(t * 0.13) : 0);
  box(F, { c: [cx, 8.5, 8.6], s: [1.0, 16.6, 0.9], col: C.yellow, a: 'CRN-01', u: 'mould' }); box(F, { c: [cx, ty, 9.5], s: [1.6, 1.6, 0.7], col: C.dark, a: 'CRN-01', u: 'mould' });
  ln(L, [[cx, ty, 9.5], [cx, ty, 4.5]], 0.05, C.dark, { a: 'CRN-01', u: 'mould' }); box(F, { c: [cx, ty, 4.1], s: [0.5, 0.3, 0.4], col: C.yellow, a: 'CRN-01', u: 'mould' });
  /* granules on the belts */
  const sp = motion ? V.r('CNV-01', 'belt_speed', 1.2) * 0.04 : 0;
  for (let k = 0; k < 8; k++) { const f = frac(k / 8 + t * sp); box(F, { c: [27.5, -12 + f * 9.5, 1.15], s: [0.5, 0.5, 0.18], col: GRAN, a: 'CNV-01', u: 'cnv' }); }
  for (let k = 0; k < 10; k++) { const f = frac(k / 10 + t * sp * 0.8); box(F, { c: [28.4 + f * 13.1, -2.5, 1.25 + f * 8], s: [0.5, 0.5, 0.18], col: GRAN, a: 'CNV-01', u: 'cnv' }); }
  /* strands in the water bath */
  EXT.forEach(({ id, y, s }) => { for (let k = -1; k <= 1; k++) ln(L, [[1 + 17.6 * s, y + k * 0.25 * s, 1.0 * s], [1 + 24.4 * s, y + k * 0.25 * s, 0.85 * s]], 0.05, GRAN, { a: id, u: 'comp' }); });
}
function marksPlant(V, t) {
  const m = [blue([34, -2.5, 5]), blue([12, 8, 0.5]), ...stackLight([12, -12.4, 1.6], V.st('LUB-01'))];
  EXT.forEach(({ id, y, s }) => m.push(...stackLight([1 + 3.6 * s, y - 1.2, 2.2 * s], V.st(id))));
  [['IMM-01', 8, 1.2], ['IMM-02', 21, 1.0]].forEach(([id, x, s]) => m.push(...stackLight([x - 1.6 * s, 6 - 1.2 * s, 2.7 * s], V.st(id))));
  if (V.st('EXT-01') !== 'good') m.push(dot([4.6, -9.5, 2.6], 'EXT-01 gearbox oil'));
  if (V.st('CNV-01') !== 'good') m.push(dot([36, -2.5, 7], 'Belt tracking'));
  if (V.st('LUB-01') !== 'good') m.push(dot([12, -12.8, 3], 'Lube points missed', false));
  return m;
}
const plant = {
  title: '3D twin · compounding and moulding plant · live', note: '3D model of the shop floor: two twin-screw compounding lines, the granule belt to the silos, the auto-lube system, the moulding bay with two injection moulding machines and the EOT crane, and the tool room VMC. Values from the vibration, current and oil sensors and the plant cameras.',
  build: scenePlant, dyn: dynPlant, marks: marksPlant, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 400,
  views: { all: { label: 'Plant', tgt: [22, 0, 2], dist: 70 }, comp: { label: 'Compounding', assets: ['EXT-01', 'EXT-02', 'LUB-01'] }, cnv: { label: 'Belt and silos', assets: ['CNV-01', 'VIS-02'] },
    mould: { label: 'Moulding', assets: ['IMM-01', 'IMM-02', 'CRN-01'] }, tool: { label: 'Tool room', assets: ['CNC-01'], tgt: [34, 12, 1], dist: 24 } },
  tags: { comp: 'Compounding lines', cnv: 'Granule belt and silos', mould: 'Moulding bay', tool: 'Tool room' },
  calls: { all: [['EXT-01', 'oil_moist', 'EXT-01 gearbox oil water'], ['EXT-01', 'vib', 'EXT-01 vibration'], ['CNV-01', 'misalign', 'Belt misalignment'], ['LUB-01', 'missed', 'Lube points missed'], ['IMM-01', 'oil_temp', 'IMM-01 oil']],
    comp: [['EXT-01', 'oil_moist', 'Gearbox oil water'], ['EXT-01', 'oil_iso', 'Oil ISO code'], ['EXT-01', 'melt_temp', 'EXT-01 melt'], ['EXT-02', 'vib', 'EXT-02 vibration'], ['EXT-02', 'load_pct', 'EXT-02 load'], ['LUB-01', 'line_p', 'Lube line pressure']],
    cnv: [['CNV-01', 'misalign', 'Misalignment'], ['CNV-01', 'belt_damage', 'Belt damage'], ['CNV-01', 'belt_speed', 'Belt speed'], ['VIS-02', 'belt_flags', 'Camera flags'], ['CNV-01', 'brg_temp', 'Pulley bearing']],
    mould: [['IMM-01', 'oil_temp', 'IMM-01 oil'], ['IMM-01', 'cycle', 'IMM-01 cycle'], ['IMM-02', 'filter_dp', 'IMM-02 filter ΔP'], ['IMM-02', 'vib', 'IMM-02 vibration'], ['CRN-01', 'brake_wear', 'Crane brake']],
    tool: [['CNC-01', 'spindle_load', 'Spindle load'], ['CNC-01', 'vib', 'Spindle vibration'], ['CNC-01', 'lube_p', 'Way lube']] },
  info: { all: ['Compounding and moulding plant', 'Polymer and additives are compounded on two twin-screw lines, pelletised and carried by the granule belt to the silos; two moulding machines turn granules into parts under the 10 t crane. The auto-lube unit greases 48 points on the lines.',
    [['EXT-01', 'oil_moist', 'EXT-01 oil water'], ['EXT-01', 'load_pct', 'EXT-01 load'], ['EXT-02', 'load_pct', 'EXT-02 load'], ['CNV-01', 'misalign', 'Belt misalignment'], ['IMM-01', 'cycle', 'IMM-01 cycle'], ['LUB-01', 'missed', 'Lube missed']]] },
  flows: [], flowNote: 'Granules ride the belt at the live speed; mould halves open on the live cycle; dashed lines are the lube lines',
  watch: { all: 'Water creeping into gearbox oil kills the bearings within weeks: change the oil and find the cooler leak. A belt running off-centre wears its edge: the camera and the misalignment sensor see it first.' },
};

/* ================= utilities ================= */
function sceneUtil(F, L) {
  floorQuad(F, -4, -12, 60, 18, 'util');
  shed(F, L, { x0: -2, y0: -9, x1: 14, y1: 1, h: 6, ridge: 0.6, bay: 5.3, u: 'air' });
  compressor(F, L, { at: [2, -5, 0], a: 'AC-01', u: 'air', s: 1.2 }); compressor(F, L, { at: [8.5, -5, 0], a: 'AC-02', u: 'air', s: 1.2 });
  tank(F, L, { at: [12, -1.5, 0], r: 0.9, h: 3.6, roof: 0.5, col: C.white, a: 'AC-02', u: 'air' });
  pipe(L, [[2, -5, 2.4], [2, -1, 3.8], [12, -1, 3.8], [12, -1.5, 3.8]], { a: 'AC-01', u: 'air', flow: 'air', w: 0.18 });
  pipe(L, [[12, -1.5, 3.8], [12, 4, 3.8], [-3, 4, 3.8]], { a: 'AC-02', u: 'air', flow: 'air', w: 0.2 });
  /* cooling tower, its fan and the CW pumps */
  coolingTower(F, L, { at: [20, 12, 0], cells: 2, a: 'CTF-01', u: 'cw' });
  box(F, { c: [20, 12, 5.0], s: [0.7, 0.7, 0.5], col: C.dark, a: 'CTF-01', u: 'cw' }); motor(F, L, { at: [21, 12, 5.25], ax: [1, 0, 0], len: 0.9, r: 0.3, a: 'CTF-01', u: 'cw' });
  pump(F, L, { at: [19, 3, 0], a: 'CWP-01', u: 'cw', s: 1.4 }); pump(F, L, { at: [24, 3, 0], a: 'CWP-02', u: 'cw', s: 1.4 });
  pipe(L, [[20, 9.6, 0.5], [20, 6, 0.5], [18.6, 3, 0.6]], { a: 'CWP-01', u: 'cw', flow: 'water', w: 0.25, col: C.water }); pipe(L, [[24.4, 9.6, 0.5], [24.4, 6, 0.5], [23.6, 3, 0.6]], { a: 'CWP-02', u: 'cw', flow: 'water', w: 0.25, col: C.water });
  pipe(L, [[21.6, 3, 0.6], [26.6, 3, 0.6], [28, 3, 3.6], [-3, 3, 3.6]], { a: 'CWP-01', u: 'cw', flow: 'water', w: 0.3, col: C.water });
  pipe(L, [[-3, 6, 3.2], [16, 6, 3.2], [16, 12, 3.2], [17.6, 12, 3.2]], { u: 'cw', flow: 'hot', w: 0.3, col: [200, 140, 110] });
  /* process chiller */
  chiller(F, L, { at: [28, -6, 0], a: 'CH-01', u: 'ch', s: 1.2 });
  pipe(L, [[27.4, -6.6, 0.9], [26.5, -6.6, 0.9], [26.5, -6.6, 4.4], [-3, -6.6, 4.4]], { a: 'CH-01', u: 'ch', flow: 'chw', w: 0.22, col: [80, 170, 210] });
  /* thermic fluid heater: coil heater, burner with FD fan, ID fan to the stack, expansion tank */
  lathe(F, { o: [37, 4, 1.8], ax: [1, 0, 0], prof: [[1.7, 0], [1.7, 7]], seg: 18, cap0: true, cap1: true, col: [176, 92, 74], a: 'TFH-01', u: 'tfh', cut: true, heat: V => V.r('TFH-01', 'tf_out', 265) + 300 });
  box(F, { c: [37, 4, 0], s: [7, 2.8, 0.6], col: C.dark, a: 'TFH-01', u: 'tfh' }); ln(L, [[38, 4, 0.6], [38, 4, 0.1]], 0.1, C.dark, { a: 'TFH-01', u: 'tfh' });
  box(F, { c: [35.6, 4, 0.8], s: [1.2, 1.6, 2.0], col: [200, 204, 208], a: 'TFH-01', u: 'tfh' });
  fan(F, L, { at: [33, 0, 0], a: 'FDF-01', u: 'tfh', s: 0.8 }); pipe(L, [[33, 0.5, 1.3], [33, 4, 1.8], [35, 4, 1.8]], { a: 'FDF-01', u: 'tfh', flow: 'air', w: 0.5, col: [176, 182, 188] });
  fan(F, L, { at: [47, 4, 0], a: 'IDF-01', u: 'tfh', s: 1.0 }); pipe(L, [[44, 4, 1.8], [46, 4, 1.8]], { a: 'IDF-01', u: 'tfh', flow: 'gas', w: 0.7, col: [150, 140, 130] });
  pipe(L, [[47.9, 4, 1.6], [51, 4, 1.6]], { a: 'IDF-01', u: 'tfh', flow: 'gas', w: 0.7, col: [150, 140, 130] });
  chimney(F, { at: [52, 4, 0], h: 13, r: 0.8, a: 'IDF-01', u: 'stack' });
  tank(F, L, { at: [40, 9, 5], r: 0.8, h: 1.6, roof: 0.2, col: C.white, a: 'TFH-01', u: 'tfh' }); ln(L, [[39.4, 9, 0], [39.4, 9, 5], [40.6, 9, 5], [40.6, 9, 0]], 0.1, C.struct, { a: 'TFH-01', u: 'tfh' });
  pipe(L, [[44, 3, 3], [44, -2, 5.2], [-3, -2, 5.2]], { a: 'TFH-01', u: 'tfh', flow: 'oil', w: 0.25 }); pipe(L, [[-3, -3, 5.6], [34, -3, 5.6], [34, 4, 3.5], [35, 4, 3.5]], { a: 'TFH-01', u: 'tfh', flow: 'oil', w: 0.25, col: [150, 110, 80] });
  /* gauge reading camera over the pump skid */
  camera(F, L, { p: [22, -0.5, 4.5], look: [21.5, 3, 0.6], a: 'VIS-03', u: 'cw', size: 0.6, frustum: false }); ln(L, [[22, -0.5, 4.6], [22, -0.5, 0]], 0.08, C.dark, { a: 'VIS-03', u: 'cw' });
}
const dynUtil = (F, L, t, V, motion) => coolingTowerDyn(F, L, motion ? t : 0, { at: [20, 12, 0], cells: 2, a: 'CTF-01', u: 'cw', rpm: 3 * V.r('CTF-01', 'load_pct', 70) / 100 });
function marksUtil(V, t) {
  const m = [blue([21.5, 3, 0.6]), glow([35.6, 3.1, 1.6], 7, 0.5 + 0.15 * Math.sin(t * 5), '#f59a3c')];
  [['AC-01', 2], ['AC-02', 8.5]].forEach(([id, x]) => m.push(...stackLight([x - 0.8, -5.8, 2.4], V.st(id))));
  [['CWP-01', 19], ['CWP-02', 24]].forEach(([id, x]) => m.push(...stackLight([x + 0.8, 2.2, 1.1], V.st(id))));
  m.push(...stackLight([47, 3, 3.6], V.st('IDF-01')), ...stackLight([33, -0.7, 2.8], V.st('FDF-01')), ...stackLight([20, 9.5, 5.4], V.st('CTF-01')));
  if (V.st('IDF-01') !== 'good') m.push(dot([47.6, 4.6, 3.4], 'ID fan bearing'));
  if (V.st('AC-02') !== 'good') m.push(dot([8.5, -5, 3.2], 'AC-02 current unbalance'));
  return m;
}
const util = {
  title: '3D twin · plant utilities · compressed air, cooling water, chiller and thermic heater · live', note: '3D model of the utility area: two 132 kW screw compressors, the cooling tower with its gearbox fan and the cooling water pumps, the 250 TR process chiller and the 2 Mkcal/h thermic fluid heater with its FD and ID fans. Values from the vibration and current sensors and the gauge reading camera.',
  build: sceneUtil, dyn: dynUtil, marks: marksUtil, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Utilities', tgt: [26, 2, 2], dist: 68 }, air: { label: 'Compressors', assets: ['AC-01', 'AC-02'] }, cw: { label: 'Cooling water', assets: ['CTF-01', 'CWP-01', 'CWP-02', 'VIS-03'] }, ch: { label: 'Chiller', assets: ['CH-01'] }, tfh: { label: 'Thermic heater', assets: ['TFH-01', 'IDF-01', 'FDF-01'] } },
  tags: { air: 'Compressor house', cw: 'Cooling tower and pumps', ch: 'Process chiller', tfh: 'Thermic fluid heater' },
  calls: { all: [['IDF-01', 'vib', 'ID fan vibration'], ['AC-02', 'i_unbal', 'AC-02 current unbalance'], ['CTF-01', 'cw_out', 'Cold water'], ['CH-01', 'kw_tr', 'Chiller kW/TR'], ['TFH-01', 'tf_out', 'Thermic fluid out']],
    air: [['AC-01', 'load_pct', 'AC-01 load'], ['AC-01', 'pressure', 'Header'], ['AC-02', 'i_unbal', 'AC-02 unbalance'], ['AC-02', 'oil_temp', 'AC-02 oil'], ['AC-02', 'vib', 'AC-02 vibration']],
    cw: [['CTF-01', 'vib', 'Fan gearbox vibration'], ['CTF-01', 'oil_level', 'Gearbox oil'], ['CTF-01', 'cw_out', 'Cold water'], ['CWP-01', 'dp', 'CWP-01 ΔP'], ['CWP-02', 'vib', 'CWP-02 vibration'], ['VIS-03', 'gauge_out', 'Gauges out of range']],
    ch: [['CH-01', 'kw_tr', 'kW/TR'], ['CH-01', 'supply_temp', 'Supply'], ['CH-01', 'load_pct', 'Load'], ['CH-01', 'i_unbal', 'Current unbalance']],
    tfh: [['TFH-01', 'tf_out', 'Fluid out'], ['TFH-01', 'flue_o2', 'Flue O₂'], ['TFH-01', 'stack_temp', 'Stack'], ['IDF-01', 'vib', 'ID fan vibration'], ['IDF-01', 'accel', 'ID fan bearing g'], ['FDF-01', 'vib', 'FD fan vibration']] },
  info: { all: ['Plant utilities', 'Compressed air, cooling water, chilled water and thermic fluid for the compounding lines and moulding machines. The tower fan turns at its live load; Thermal colours the heater and gearboxes.',
    [['IDF-01', 'vib', 'ID fan vibration'], ['AC-02', 'i_unbal', 'AC-02 unbalance'], ['TFH-01', 'tf_out', 'Thermic fluid out'], ['TFH-01', 'flue_o2', 'Flue O₂'], ['CH-01', 'kw_tr', 'Chiller kW/TR'], ['CWP-01', 'dp', 'CW pump ΔP']]] },
  flows: [['Compressed air', 'air'], ['Cooling water', 'water'], ['Chilled water', 'chw'], ['Thermic fluid', 'oil'], ['Flue gas', 'gas']],
  watch: { all: 'Rising high-frequency acceleration on a fan bearing comes weeks before the velocity alarm: plan the bearing change at the next stop. Current unbalance on a compressor motor points to a loose contactor or a failing winding.' },
};

/* ================= electrical ================= */
function pccRow(F, { x0, y, a, u, n }) { for (let i = 0; i < n; i++) { box(F, { c: [x0 + i * 0.9, y, 0], s: [0.86, 1.4, 2.3], col: [196, 200, 204], a, u, cut: true }); quad(F, [[x0 + i * 0.9 - 0.25, y - 0.71, 1.4], [x0 + i * 0.9 + 0.25, y - 0.71, 1.4], [x0 + i * 0.9 + 0.25, y - 0.71, 1.9], [x0 + i * 0.9 - 0.25, y - 0.71, 1.9]], { col: C.dark, a, u }); } }
const bars = (F, { x0, x1, y, a, u }) => ['bb_r', 'bb_y', 'bb_b'].forEach((tg, k) => box(F, { c: [(x0 + x1) / 2, y - 0.3 + k * 0.3, 2.0], s: [x1 - x0, 0.1, 0.12], col: C.copper, a, u, onlyCut: true, heat: V => V.r(a, tg, 60) }));
function sceneElec(F, L) {
  floorQuad(F, -6, -14, 58, 14, 'elec');
  shed(F, L, { x0: -3, y0: -11, x1: 8, y1: -2, h: 5, ridge: 0.4, bay: 5.5, u: 'ht' });
  switchgear(F, L, { at: [0, -6.5, 0], n: 6, a: 'HT-01', u: 'ht', col: [176, 186, 200] });
  ln(L, [[-6, -6.5, 0.3], [-1, -6.5, 0.3]], 0.25, C.dark, { a: 'HT-01', u: 'ht', flow: 'power' });
  transformer(F, L, { at: [14, -7, 0], a: 'TR-01', u: 'tr', s: 1.5 }); transformer(F, L, { at: [14, 1, 0], a: 'TR-02', u: 'tr', s: 1.3 });
  [[-7, 'TR-01'], [1, 'TR-02']].forEach(([y, a]) => { ln(L, [[4, -6.5, 0.3], [10, y, 0.3], [12.5, y, 0.3]], 0.15, C.dark, { a, u: 'tr', flow: 'power' }); ln(L, [[15.6, y, 3.4], [18, y, 3.6], [22, y, 3.6], [22, -4, 2.5]], 0.35, [170, 150, 110], { a, u: 'tr', flow: 'power' }); });
  shed(F, L, { x0: 20, y0: -10, x1: 42, y1: 8, h: 5, ridge: 0.5, bay: 5.5, u: 'lt' });
  pccRow(F, { x0: 22, y: -4, a: 'PCC-01', u: 'lt', n: 16 }); bars(F, { x0: 21.6, x1: 36.2, y: -4, a: 'PCC-01', u: 'lt' });
  pccRow(F, { x0: 22, y: 2, a: 'MCC-01', u: 'lt', n: 7 }); bars(F, { x0: 21.6, x1: 27.8, y: 2, a: 'MCC-01', u: 'lt' });
  pccRow(F, { x0: 29, y: 2, a: 'MCC-02', u: 'lt', n: 5 }); bars(F, { x0: 28.6, x1: 33, y: 2, a: 'MCC-02', u: 'lt' });
  pccRow(F, { x0: 35, y: 2, a: 'APFC-01', u: 'lt', n: 4 });
  camera(F, L, { p: [29, -8.8, 4.2], look: [29, -4, 1.6], a: 'VIS-01', u: 'lt', size: 0.6, frustum: false }); ln(L, [[29, -9.4, 4.2], [29, -9.4, 0]], 0.08, C.dark, { a: 'VIS-01', u: 'lt' });
  dgSet(F, L, { at: [50, -5, 0], a: 'DG-01', u: 'dg' }); ln(L, [[47.4, -5, 1.5], [42, -5, 1.5]], 0.2, [60, 60, 66], { a: 'DG-01', u: 'dg', flow: 'power' });
  box(F, { c: [48, 4, 0], s: [2.4, 1.2, 2.0], col: [214, 218, 222], a: 'UPS-01', u: 'ups' });
  for (let r = 0; r < 2; r++) box(F, { c: [51.5, 2.6 + r * 2.4, 0], s: [2.6, 1, 1.8], col: [96, 100, 108], a: 'UPS-01', u: 'ups', heat: V => V.r('UPS-01', 'batt_temp', 25) });
  ln(L, [[46.8, 4, 1.2], [42, 4, 1.2]], 0.12, [60, 60, 66], { a: 'UPS-01', u: 'ups', flow: 'power' });
}
function marksElec(V, t) {
  const m = [blue([29, -4, 1.6]), ...stackLight([5, -7.4, 2.4], V.st('HT-01')), ...stackLight([52.6, -6.1, 2.6], V.st('DG-01')), ...stackLight([49, 3.4, 2.0], V.st('UPS-01'))];
  if (V.st('PCC-01') !== 'good') { m.push(dot([31, -4, 2.8], 'PCC Y-phase joint')); m.push(glow([31, -4, 2], 9, 0.5 + 0.2 * Math.sin(t * 6), '#f59a3c')); }
  if (V.st('HT-01') !== 'good') m.push(dot([3, -6.5, 2.8], 'HT partial discharge'));
  return m;
}
const elec = {
  title: '3D twin · electrical · HT board, transformers, PCC, MCCs and backup · live', note: '3D model of the electrical system: the 11 kV HT board, two transformers, the LT PCC with the MCCs and the APFC under the thermal camera, the DG set and the UPS. Cutaway with Thermal shows the busbars coloured by the live joint temperatures.',
  build: sceneElec, marks: marksElec, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Electrical', tgt: [24, -2, 1], dist: 70 }, ht: { label: 'HT and transformers', assets: ['HT-01', 'TR-01', 'TR-02'] }, lt: { label: 'PCC and MCCs', assets: ['PCC-01', 'MCC-01', 'MCC-02', 'APFC-01', 'VIS-01'] }, dg: { label: 'DG and UPS', assets: ['DG-01', 'UPS-01'] } },
  tags: { ht: '11 kV HT board', lt: 'LT PCC and MCCs', ups: 'DG and UPS' },
  calls: { all: [['PCC-01', 'bb_y', 'PCC Y-phase bus'], ['VIS-01', 'max_rise', 'Thermal camera rise'], ['HT-01', 'pd', 'HT partial discharge'], ['TR-01', 'oil_temp', 'TR-01 oil'], ['APFC-01', 'pf', 'Power factor']],
    ht: [['HT-01', 'pd', 'Partial discharge'], ['HT-01', 'pd_count', 'PD pulses'], ['HT-01', 'chamber_rh', 'Cable chamber RH'], ['TR-01', 'wdg_temp', 'TR-01 winding'], ['TR-01', 'h2', 'TR-01 H₂'], ['TR-02', 'oil_temp', 'TR-02 oil']],
    lt: [['PCC-01', 'bb_y', 'PCC Y bus'], ['PCC-01', 'bb_r', 'PCC R bus'], ['VIS-01', 'max_rise', 'Hottest rise'], ['MCC-01', 'bb_y', 'MCC-01 Y bus'], ['APFC-01', 'pf', 'Power factor'], ['APFC-01', 'thd_v', 'Voltage THD']],
    dg: [['DG-01', 'batt_v', 'DG battery'], ['DG-01', 'fuel', 'DG fuel'], ['UPS-01', 'batt_temp', 'UPS battery'], ['UPS-01', 'cell_dev', 'Cell deviation']] },
  info: { all: ['Electrical system', 'The 11 kV HT board feeds 2.5 and 1.6 MVA transformers into the main LT PCC, which feeds MCC-1 for the compounding and moulding motors, MCC-2 for the utilities and the detuned APFC. A 1,010 kVA DG set and a 60 kVA UPS back up the plant and the controls.',
    [['PCC-01', 'bb_y', 'PCC Y-phase bus'], ['PCC-01', 'current', 'PCC current'], ['HT-01', 'pd', 'HT partial discharge'], ['TR-01', 'oil_temp', 'TR-01 oil'], ['APFC-01', 'pf', 'Power factor'], ['UPS-01', 'batt_temp', 'UPS battery']]] },
  flows: [['Power', 'power']],
  watch: { all: 'One busbar phase running hotter than the other two at the same current is a loose joint; the thermal camera and the joint sensor should agree. Partial discharge rising with chamber humidity means the cable termination is tracking: dry the chamber and plan a shutdown.' },
};

export default twinBoards({ 'twin-cmms-plant': plant, 'twin-cmms-util': util, 'twin-cmms-elec': elec });
