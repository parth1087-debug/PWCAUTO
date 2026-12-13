/* Forge shop (digital logbook demo): two 3D twins.
   Forge shop: the whole flow in one model. Billet yard and shear, the two press lines (induction heater, forging
   press, trimming press), the harden, quench and temper line, shot blast and magnetic particle crack detection, and
   the machining cell. Billets glow out of the heaters, presses stroke at the live rate and forgings change colour
   through the heat treatment. Utilities and lab: 11 kV incomer, compressor, cooling tower and the metallurgy lab. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, clamp } from './twin-geo.js';
import { shed, tank, motor, pump, compressor, transformer, switchgear, coolingTower, coolingTowerDyn, cabinet, stackLight, conveyor, press, pressDyn, billetHeater, billetHeaterDyn, cnc, camera } from './twin-kit.js';
import { floorQuad, pipe } from './twin-process.js';
import { chimney } from './twin-energy.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const ln = (L, pts, w, col, o) => mkLine(L)(pts, w, col, o);
const hotCol = T => T > 900 ? [255, 150, 60] : T > 500 ? [210, 90, 50] : [110, 112, 118];

/* ================= forge shop ================= */
const LINES = [{ n: 1, y: -6, fp: 'FP-01', tp: 'TP-01', ih: 'IH-01', h: 7, col: C.green }, { n: 2, y: 6, fp: 'FP-02', tp: 'TP-02', ih: 'IH-02', h: 8.5, col: [70, 110, 90] }];
const XH = -12, XF = 3, XT = 10;
const HT = { x0: 18, hf: [18, 30], qt: [31, 35], tf: [37, 49] };
const CELL = [['CNC-01', 'lathe', -7], ['CNC-02', 'lathe', -2], ['VMC-01', 'vmc', 3]];
function sceneForge(F, L) {
  floorQuad(F, -36, -14, 74, 14, 'shop');
  shed(F, L, { x0: -34, y0: -12, x1: 72, y1: 12, h: 11, ridge: 1, bay: 10.6, u: 'shop' });
  /* billet yard and shear */
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) cyl(F, [-32, -9 + r * 3 + k * 0.4, 0.25 + (k % 2) * 0.3], [-24, -9 + r * 3 + k * 0.4, 0.25 + (k % 2) * 0.3], 0.2, { col: [120, 120, 126], u: 'yard' }, 6);
  box(F, { c: [-20, 0, 0], s: [3, 2.4, 2.6], col: C.machine, a: 'BS-01', u: 'BS-01' }); box(F, { c: [-20, 0, 2.6], s: [1.2, 1.6, 1.4], col: C.dark, a: 'BS-01', u: 'BS-01' });
  conveyor(F, L, { from: [-25, 0, 0.9], to: [-21.6, 0, 0.9], w: 0.8, a: 'BS-01', u: 'BS-01' });
  LINES.forEach(({ y, ih }) => conveyor(F, L, { from: [-18.4, 0, 0.9], to: [XH - 3.4, y, 0.9], w: 0.6, a: ih, u: 'BS-01' }));
  /* two press lines */
  LINES.forEach(({ y, fp, tp, ih, h, col }) => {
    billetHeater(F, L, { at: [XH, y, 0], a: ih, u: ih });
    press(F, L, { at: [XF, y, 0], a: fp, u: fp, h, col, feeder: false });
    box(F, { c: [XF, y + 3.2 * Math.sign(y), 0], s: [2.4, 1.6, 1.8], col: [150, 160, 170], a: fp, u: fp });
    press(F, L, { at: [XT, y, 0], a: tp, u: tp, h: 5, col: C.blue, feeder: false });
    conveyor(F, L, { from: [XT + 2, y, 0.9], to: [HT.x0 - 0.5, y * 0.2, 0.9], w: 0.7, a: tp, u: tp });
    ln(L, [[(XF + XT) / 2, y - 1.6 * Math.sign(y), 0], [(XF + XT) / 2, y - 1.6 * Math.sign(y), 3.2], [XF + 0.5, y, 3.2]], 0.15, C.orange, { a: tp, u: tp });
  });
  /* harden, quench and temper line on one mesh belt */
  box(F, { c: [(HT.x0 + HT.tf[1]) / 2, 0, 0], s: [HT.tf[1] - HT.x0 + 2, 1.6, 0.8], col: C.dark, u: 'ht' });
  box(F, { c: [(HT.hf[0] + HT.hf[1]) / 2, 0, 0.8], s: [HT.hf[1] - HT.hf[0], 3, 3.2], col: [176, 92, 74], a: 'HF-01', u: 'ht', cut: true, heat: V => V.r('HF-01', 'zone2_temp', 870) });
  for (let k = 0; k < 5; k++) cyl(F, [HT.hf[0] + 1.4 + k * 2.3, -1.5, 3.2], [HT.hf[0] + 1.4 + k * 2.3, -2.2, 3.2], 0.18, { col: C.orange, a: 'HF-01', u: 'ht' }, 8);
  chimney(F, { at: [HT.hf[0] + 2, 1, 4], h: 4, r: 0.35, a: 'HF-01', u: 'ht' });
  box(F, { c: [(HT.qt[0] + HT.qt[1]) / 2, 0, 0], s: [HT.qt[1] - HT.qt[0], 3.4, 2.0], col: [90, 96, 104], a: 'QT-01', u: 'ht', cut: true, heat: V => V.r('QT-01', 'oil_temp', 65) });
  motor(F, L, { at: [HT.qt[0] + 1, 1.9, 1.6], ax: [0, 0, 1], len: 0.9, r: 0.3, a: 'QT-01', u: 'ht' });
  box(F, { c: [(HT.tf[0] + HT.tf[1]) / 2, 0, 0.8], s: [HT.tf[1] - HT.tf[0], 3, 2.8], col: [184, 120, 90], a: 'TF-01', u: 'ht', cut: true, heat: V => V.r('TF-01', 'temp', 580) });
  cabinet(F, { at: [HT.hf[0] + 4, -3.2, 0], s: [2.4, 0.8, 2.2], a: 'HF-01', u: 'ht' });
  /* finishing: shot blast and MPI booth */
  box(F, { c: [55, -7, 0], s: [4, 3.4, 4], col: [150, 156, 166], a: 'SB-01', u: 'fin' }); tank(F, L, { at: [55, -10.6, 0], r: 0.8, h: 4.4, cone: 0.8, legsH: 1.2, roof: 0.3, col: C.white, a: 'SB-01', u: 'fin' });
  conveyor(F, L, { from: [HT.tf[1] + 1, 0, 0.9], to: [53, -5, 0.9], w: 0.7, a: 'SB-01', u: 'fin' });
  box(F, { c: [55, 6, 0], s: [4.4, 3.6, 3.0], col: [60, 64, 80], a: 'MPI-01', u: 'fin', cut: true }); box(F, { c: [55, 6, 0.8], s: [2.4, 0.8, 0.8], col: [80, 80, 110], a: 'MPI-01', u: 'fin' });
  conveyor(F, L, { from: [55, -4.8, 0.9], to: [55, 3.8, 0.9], w: 0.7, a: 'MPI-01', u: 'fin' });
  /* machining cell */
  CELL.forEach(([id, kind, y]) => cnc(F, L, { at: [65, y, 0], rot: Math.PI / 2, a: id, u: 'cell', kind, w: 3.0, d: 2.4, h: 2.6 }));
  conveyor(F, L, { from: [57.6, 6, 0.9], to: [62, 6, 0.9], w: 0.6, a: 'CNC-01', u: 'cell' });
}
function dynForge(F, L, t, V, motion) {
  LINES.forEach(({ y, fp, tp, ih, h }) => { billetHeaterDyn(F, L, t, V, { at: [XH, y, 0], a: ih, u: ih, motion }); pressDyn(F, L, t, V, { at: [XF, y, 0], a: fp, u: fp, h, motion }); pressDyn(F, L, t, V, { at: [XT, y, 0], a: tp, u: tp, h: 5, motion }); });
  /* forgings through hardening (glow), quench (dark), temper (warm) */
  const sp = motion ? V.r('HF-01', 'belt_speed', 210) / 210 * 0.025 : 0;
  for (let k = 0; k < 16; k++) { const f = frac(k / 16 + t * sp); const x = HT.x0 + f * (HT.tf[1] - HT.x0); const T = x < HT.hf[1] ? 300 + (x - HT.x0) / (HT.hf[1] - HT.x0) * 600 : x < HT.qt[1] ? 120 : x < HT.tf[0] ? 90 : 560;
    box(F, { c: [x, (k % 2 ? 0.35 : -0.35), 0.85], s: [0.7, 0.5, 0.35], col: hotCol(T), a: x < HT.hf[1] ? 'HF-01' : x < HT.qt[1] ? 'QT-01' : 'TF-01', u: 'ht', heat: () => T }); }
}
function marksForge(V, t) {
  const m = [glow([55, 6, 1.6], 8, 0.5, '#8a6bff')];
  LINES.forEach(({ y, fp, tp, ih, h }) => m.push(...stackLight([XF + 2.2, y - 1.8, h], V.st(fp)), ...stackLight([XT + 2.2, y - 1.8, 5], V.st(tp)), ...stackLight([XH + 3.2, y + 1.6, 2.4], V.st(ih))));
  [['HF-01', [HT.hf[0] + 4, -3.2, 2.4]], ['QT-01', [HT.qt[0] + 0.5, -1.8, 2.2]], ['TF-01', [HT.tf[0] + 1, -1.6, 3.8]], ['SB-01', [56.8, -5.4, 4]], ['MPI-01', [56.8, 4.4, 3]], ['BS-01', [-18.6, -1.2, 2.8]]].forEach(([id, p]) => m.push(...stackLight(p, V.st(id))));
  if (V.st('FP-02') !== 'good') m.push(dot([XF, 6, 9.2], 'FP-02 hydraulic oil'));
  if (V.st('QT-01') !== 'good') m.push(dot([33, 0, 2.6], 'Quench oil hot'));
  if (V.st('TP-01') !== 'good') m.push(dot([XT, -6, 5.8], 'TP-01 clutch and brake', false));
  if (V.st('TF-01') !== 'good') m.push(dot([43, 0, 4.2], 'Temper temperature', false));
  return m;
}
const forge = {
  title: '3D twin · forge shop · billet to finished forging · live', note: '3D model of the whole shop: billet yard and shear, two press lines with induction heaters, forging and trimming presses, the harden, quench and temper line, shot blast, crack detection and the machining cell. Values from the machine PLCs and the digital logsheets.',
  build: sceneForge, dyn: dynForge, marks: marksForge, yaw: -0.5, pitch: 0.55, shadows: false, tmax: 400,
  views: { all: { label: 'Forge shop', tgt: [18, 0, 2], dist: 90 }, l1: { label: 'Press line 1', assets: ['IH-01', 'FP-01', 'TP-01'] }, l2: { label: 'Press line 2', assets: ['IH-02', 'FP-02', 'TP-02'] },
    ht: { label: 'Heat treatment', assets: ['HF-01', 'QT-01', 'TF-01'] }, fin: { label: 'Finishing', assets: ['SB-01', 'MPI-01', 'CNC-01', 'CNC-02', 'VMC-01'] } },
  tags: { 'BS-01': 'Billet shear', 'IH-01': 'Press line 1', 'IH-02': 'Press line 2', ht: 'Harden, quench, temper', fin: 'Shot blast and MPI', cell: 'Machining cell' },
  calls: { all: [['FP-02', 'oil_temp', 'FP-02 oil'], ['QT-01', 'oil_temp', 'Quench oil'], ['TF-01', 'temp', 'Temper'], ['TP-01', 'clutch_air', 'TP-01 clutch air'], ['IH-01', 'billet_temp', 'IH-01 billet']],
    l1: [['IH-01', 'billet_temp', 'Billet'], ['IH-01', 'coil_water_out', 'Coil water'], ['FP-01', 'hyd_pressure', 'FP-01 pressure'], ['FP-01', 'die_temp', 'Die'], ['TP-01', 'clutch_air', 'Clutch air'], ['TP-01', 'brake_angle', 'Brake angle']],
    l2: [['IH-02', 'billet_temp', 'Billet'], ['FP-02', 'oil_temp', 'FP-02 oil'], ['FP-02', 'hyd_pressure', 'FP-02 pressure'], ['FP-02', 'die_temp', 'Die'], ['TP-02', 'stroke_rate', 'TP-02 strokes']],
    ht: [['HF-01', 'zone2_temp', 'Hardening zone 2'], ['HF-01', 'carbon_pot', 'Carbon potential'], ['QT-01', 'oil_temp', 'Quench oil'], ['QT-01', 'agitator_current', 'Agitator'], ['TF-01', 'temp', 'Temper'], ['TF-01', 'soak_time', 'Soak']],
    fin: [['SB-01', 'almen', 'Almen'], ['SB-01', 'dust_dp', 'Dust filter ΔP'], ['MPI-01', 'uv_intensity', 'UV'], ['MPI-01', 'bath_conc', 'Bath'], ['CNC-01', 'spindle_load', 'CNC-01 spindle'], ['VMC-01', 'coolant_conc', 'VMC coolant']] },
  info: { all: ['Forge shop', 'Billets are sheared, heated to about 1,200 °C and forged on the 1,600 t and 2,500 t presses, trimmed, hardened, quenched in oil and tempered, then shot blasted, crack tested and machined. Presses stroke at the live rate; forgings glow through the furnace and darken in the quench.',
    [['IH-01', 'billet_temp', 'IH-01 billet'], ['FP-02', 'oil_temp', 'FP-02 oil'], ['HF-01', 'zone2_temp', 'Hardening'], ['QT-01', 'oil_temp', 'Quench oil'], ['TF-01', 'temp', 'Temper'], ['MPI-01', 'uv_intensity', 'MPI UV']]] },
  flows: [], flowNote: 'Billets, press rams and forgings move live; Thermal shows the furnaces and the quench oil',
  watch: { all: 'Quench oil running hot with the tower supply warm gives soft forgings: the hardness check after temper catches it a shift late. A press hydraulic oil climbing with the cooling water warm needs the tower before the next shift.' },
};

/* ================= utilities and lab ================= */
function sceneUtil(F, L) {
  floorQuad(F, -10, -12, 40, 14, 'site');
  transformer(F, L, { at: [-5, -6, 0], a: 'EM-01', u: 'em', s: 1.6 }); switchgear(F, L, { at: [-7, 1, 0], n: 5, a: 'EM-01', u: 'em' });
  ln(L, [[-9, -6, 5.6], [-5, -6, 4.4]], 0.08, [90, 90, 96], { a: 'EM-01', u: 'em', flow: 'power' }); ln(L, [[-3, -6, 2.6], [-3, 1, 2.6], [-3, 1, 2.3]], 0.3, [170, 150, 110], { a: 'EM-01', u: 'em', flow: 'power' });
  shed(F, L, { x0: 2, y0: -10, x1: 12, y1: -2, h: 5, ridge: 0.4, bay: 5, u: 'ac' });
  compressor(F, L, { at: [6, -6, 0], a: 'AC-01', u: 'ac', s: 1.4 }); pipe(L, [[9.4, -6, 3.4], [14, -6, 3.4], [14, 8, 3.4]], { a: 'AC-01', u: 'ac', flow: 'air', w: 0.18 });
  coolingTower(F, L, { at: [18, -6, 0], cells: 2, a: 'CT-01', u: 'ct' });
  pump(F, L, { at: [17, -1, 0], a: 'CT-01', u: 'ct', s: 1.3 }); pipe(L, [[19.6, -1, 0.7], [26, -1, 0.7], [26, 10, 0.7]], { a: 'CT-01', u: 'ct', flow: 'water', w: 0.25, col: C.water }); pipe(L, [[27, 10, 1.2], [27, -6, 4.8], [24.6, -6, 4.8]], { a: 'CT-01', u: 'ct', flow: 'hot', w: 0.25, col: [200, 140, 110] });
  /* lab: spectrometer, hardness tester, CMM */
  shed(F, L, { x0: 0, y0: 3, x1: 24, y1: 12, h: 4.5, ridge: 0.3, bay: 6, u: 'lab' });
  box(F, { c: [4, 7.5, 0], s: [2.6, 1.4, 1.2], col: [214, 218, 222], a: 'SPM-01', u: 'lab' }); box(F, { c: [4, 7.5, 1.2], s: [1.2, 1.0, 0.6], col: [60, 80, 120], a: 'SPM-01', u: 'lab' }); cyl(F, [5.6, 8.6, 0], [5.6, 8.6, 1.5], 0.25, { col: [120, 160, 200], a: 'SPM-01', u: 'lab' }, 10);
  box(F, { c: [10, 7.5, 0], s: [1.4, 1.0, 0.9], col: C.blue, a: 'HBT-01', u: 'lab' }); box(F, { c: [10, 8.0, 0.9], s: [1.2, 0.4, 2.0], col: C.blue, a: 'HBT-01', u: 'lab' }); box(F, { c: [10, 7.6, 2.5], s: [1.0, 1.0, 0.4], col: C.blue, a: 'HBT-01', u: 'lab' }); cyl(F, [10, 7.4, 2.5], [10, 7.4, 1.6], 0.08, { col: C.steel, a: 'HBT-01', u: 'lab' }, 8);
  box(F, { c: [18, 7.5, 0], s: [4.4, 3, 0.9], col: [70, 72, 78], a: 'CMM-01', u: 'lab' }); [[16.2, 6.2], [16.2, 8.8]].forEach(([x, y]) => box(F, { c: [x, y, 0.9], s: [0.3, 0.3, 2.0], col: C.white, a: 'CMM-01', u: 'lab' })); box(F, { c: [16.2, 7.5, 2.9], s: [0.4, 3, 0.3], col: C.white, a: 'CMM-01', u: 'lab' }); cyl(F, [16.2, 7.5, 2.9], [16.2, 7.5, 1.4], 0.1, { col: C.steel, a: 'CMM-01', u: 'lab' }, 8);
  box(F, { c: [20.5, 7.5, 0], s: [1.2, 1.2, 0.8], col: [176, 120, 70], a: 'CMM-01', u: 'lab' });
}
const dynUtil = (F, L, t, V, motion) => coolingTowerDyn(F, L, motion ? t : 0, { at: [18, -6, 0], cells: 2, a: 'CT-01', u: 'ct', rpm: 3 * clamp(V.r('CT-01', 'fan_current', 20) / 28, 0.2, 1) });
function marksUtil(V) {
  const m = [...stackLight([4.4, -7, 2.6], V.st('AC-01')), ...stackLight([-4, 1.6, 2.4], V.st('EM-01'))];
  if (V.st('CT-01') !== 'good') m.push(dot([20, -6, 6.4], 'Tower supply warm'));
  if (V.st('HBT-01') !== 'good') m.push(dot([10, 7.6, 3.4], 'Hardness out of spec'));
  return m;
}
const utilBoard = {
  title: '3D twin · utilities and lab · incomer, compressor, cooling tower, metallurgy lab · live', note: '3D model of the utility block and the lab: the 11 kV incomer, the air compressor, the cooling tower for the press hydraulics and heaters, and the spectrometer, hardness tester and CMM. Values from the meters, the tower and the lab instruments.',
  build: sceneUtil, dyn: dynUtil, marks: marksUtil, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Utilities and lab', tgt: [12, 0, 1], dist: 60 }, em: { label: 'Incomer', assets: ['EM-01'] }, ac: { label: 'Compressor', assets: ['AC-01'] }, ct: { label: 'Cooling tower', assets: ['CT-01'] }, lab: { label: 'Lab', assets: ['SPM-01', 'HBT-01', 'CMM-01'] } },
  tags: { em: '11 kV incomer', ac: 'Compressor', ct: 'Cooling tower', lab: 'Metallurgy and metrology lab' },
  calls: { all: [['CT-01', 'supply_temp', 'Tower supply'], ['HBT-01', 'hardness', 'Hardness'], ['EM-01', 'kva', 'Demand'], ['AC-01', 'pressure', 'Air header'], ['SPM-01', 'carbon', 'Carbon']],
    em: [['EM-01', 'kva', 'Demand'], ['EM-01', 'kw', 'Load'], ['EM-01', 'pf', 'Power factor']], ac: [['AC-01', 'pressure', 'Header'], ['AC-01', 'oil_temp', 'Oil'], ['AC-01', 'kw', 'kW']],
    ct: [['CT-01', 'supply_temp', 'Supply'], ['CT-01', 'return_temp', 'Return'], ['CT-01', 'fan_current', 'Fan current']],
    lab: [['SPM-01', 'carbon', 'Carbon'], ['SPM-01', 'cr', 'Chromium'], ['HBT-01', 'hardness', 'Hardness'], ['HBT-01', 'tat', 'Turnaround'], ['CMM-01', 'cpk', 'Cpk'], ['CMM-01', 'queue', 'CMM queue']] },
  info: { all: ['Utilities and lab', 'The 11 kV incomer feeds the shop; the compressor serves the press clutches and the shot blast; the cooling tower cools the press hydraulics and the heater coils. The lab checks chemistry, hardness and dimensions of every heat and batch.',
    [['CT-01', 'supply_temp', 'Tower supply'], ['EM-01', 'kva', 'Demand'], ['EM-01', 'pf', 'Power factor'], ['AC-01', 'pressure', 'Air header'], ['HBT-01', 'hardness', 'Hardness'], ['CMM-01', 'cpk', 'Cpk']]] },
  flows: [['Power', 'power'], ['Compressed air', 'air'], ['Cooling water', 'water'], ['Return water', 'hot']],
  watch: { all: 'A warm tower supply shows up first as hot press oil and hot quench oil, then as soft forgings at the hardness tester a shift later.' },
};

export default twinBoards({ 'twin-log-forge': forge, 'twin-log-util': utilBoard });
