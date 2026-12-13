/* Fertiliser complex: the whole process in one 3D twin. Natural gas is reformed (primary and secondary reformers),
   cleaned of CO2 and compressed to the ammonia converter; ammonia goes to the urea HP loop and the storage tank, CO2
   to the urea plant via the CO2 compressor. Urea melt is prilled; the NPK train granulates, dries and screens. Four
   bagging lines fill urea and NPK. Cutaway opens the reformer tubes, converter beds and drums at live temperature. */
import { twinBoards } from './twin3d.jsx';
import { C, add, box, cyl, lathe, mkLine } from './twin-geo.js';
import { shed, tank, compressor, conveyor, transformer, switchgear, coolingTower, coolingTowerDyn } from './twin-kit.js';
import { structure } from './twin-energy.js';
import { pipe, column, hx, hut, floorQuad, drumDyn } from './twin-process.js';

const REF = [-62, -16], SEC = [-44, -16], CO2R = [-34, -16], SGC = [-18, -16], NH3 = [-4, -16], TK = [-30, -40];
const CO2C = [-18, 16], UR = [-2, 16], PRL = [16, 18];
const GRN = { from: [16, -16, 3.2], to: [28, -16, 2.6], r: 2.4 }, DRY = { from: [32, -16, 3], to: [48, -16, 2.2], r: 2.2 };
const BAGS = [['BAG-01', 6], ['BAG-02', 11], ['BAG-03', 16], ['BAG-04', 21]]; const BX0 = 58, BX1 = 78;

/** Top-fired primary reformer: radiant box with catalyst tube rows, convection section and stack. */
function reformer(F, L, { at, a, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 0], s: [20, 10, 13], col: [200, 194, 182], a, u, cut: true, heat: V => V.r(a, 'out', 790) });
  for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++) cyl(F, [x - 8 + k * 2, y - 3 + row * 3, 1], [x - 8 + k * 2, y - 3 + row * 3, 13.5], 0.16, { col: [170, 90, 70], a, u, onlyCut: true, heat: V => V.r(a, 'skin', 900) - (row === 1 ? 0 : 25) }, 6);
  box(F, { c: [x, y, 13], s: [21, 11, 1.2], col: [160, 160, 160], a, u });
  box(F, { c: [x + 15, y, 0], s: [8, 7, 18], col: [186, 182, 174], a, u, cut: true, heat: () => 450 });
  lathe(F, { o: [x + 15, y, 18], prof: [[1.5, 0], [1.2, 18]], seg: 12, col: [176, 172, 166], a, u, heat: () => 160 });
  for (let k = 0; k < 4; k++) cyl(F, [x - 8 + k * 5.3, y + 5.2, 13.5], [x - 8 + k * 5.3, y + 5.2, 15.5], 0.3, { col: C.orange, a, u }, 8); /* burner rows */
}
/** Ammonia converter: thick-walled vertical vessel with three catalyst beds and the waste-heat boiler. */
function converter(F, L, { at, a, u }) {
  lathe(F, { o: at, prof: [[0.4, 0], [2.2, 1], [2.2, 20], [1.2, 21.4], [0.4, 21.8]], seg: 16, cap0: true, cap1: true, col: [140, 150, 160], a, u, cut: true, heat: V => V.r(a, 'bed', 500) });
  [5, 10, 15].forEach((z, k) => lathe(F, { o: add(at, [0, 0, z]), prof: [[2.0, 0], [2.0, 3.2]], seg: 14, cap0: true, cap1: true, col: [110, 100, 80], a, u, onlyCut: true, heat: V => V.r(a, 'bed', 500) - k * 15 }));
  hx(F, L, { at: add(at, [6, 0, 0]), len: 8, r: 1.2, a, u });
  structure(F, L, { x0: at[0] - 3, y0: at[1] - 3, x1: at[0] + 3, y1: at[1] + 3, h: 21, floor: 7, u, a });
}
/** Refrigerated ammonia tank: double wall with dome roof and flare. */
function nh3Tank(F, L, { at, a, u }) {
  lathe(F, { o: at, prof: [[10, 0], [10, 14], [8, 16.5], [4, 17.6], [0.3, 18]], seg: 24, cap0: true, cap1: true, col: [222, 222, 216], a, u, cut: true, heat: () => -33 });
  cyl(F, add(at, [13, 0, 0]), add(at, [13, 0, 26]), 0.4, { col: C.steel, a, u }, 8);
  for (let z = 4; z <= 14; z += 5) mkLine(L)(Array.from({ length: 25 }, (_, j) => { const th = j / 24 * Math.PI * 2; return add(at, [10.05 * Math.cos(th), 10.05 * Math.sin(th), z]); }), 0.06, [200, 200, 196], { a, u });
}
/** Urea HP synthesis on its structure: reactor, stripper, carbamate condenser and scrubber. */
function ureaHP(F, L, { at, a, u }) {
  const [x, y] = at;
  structure(F, L, { x0: x - 6, y0: y - 5, x1: x + 8, y1: y + 5, h: 36, floor: 9, u, a });
  lathe(F, { o: [x - 3, y, 6], prof: [[0.4, 0], [1.8, 0.8], [1.8, 28], [0.4, 29]], seg: 16, cap0: true, cap1: true, col: C.white, a, u, cut: true, heat: () => 185 });
  for (let k = 1; k < 10; k++) lathe(F, { o: [x - 3, y, 6 + k * 2.8], prof: [[1.7, 0], [1.7, 0.1]], seg: 12, cap0: true, col: C.steel, a, u, onlyCut: true, heat: () => 185 });
  lathe(F, { o: [x + 3, y - 2, 2], prof: [[0.3, 0], [1.2, 0.6], [1.2, 14], [0.3, 14.6]], seg: 14, cap0: true, cap1: true, col: [196, 200, 206], a, u, cut: true, heat: V => 150 + V.r(a, 'strip', 80) * 0.5 });
  lathe(F, { o: [x - 1, y + 3, 24], ax: [1, 0, 0], prof: [[0.2, -0.3], [1.1, 0], [1.1, 8], [0.2, 8.3]], seg: 14, cap0: true, cap1: true, col: [196, 200, 206], a, u });
  tank(F, L, { at: [x + 5, y + 2, 30], r: 0.9, h: 5, roof: 0.4, col: C.white, a, u });
  pipe(L, [[x - 3, y, 35], [x - 3, y, 37], [x + 3, y - 2, 37], [x + 3, y - 2, 16.6]], { a, u, col: C.steel, flow: 'chem' });
}
/** Prilling tower: tall concrete shaft, bucket at the top, scraper and belt at the base. */
function prillTower(F, L, { at, a, u }) {
  lathe(F, { o: at, prof: [[6, 0], [6, 4], [5.4, 6], [5.4, 52], [4.6, 54], [2.2, 55.5]], seg: 22, cap1: true, col: [208, 206, 198], a, u, cut: true, heat: () => 60 });
  box(F, { c: add(at, [0, 0, 55.5]), s: [5, 5, 3], col: [170, 170, 166], a, u });
  for (let k = 0; k < 4; k++) { const th = k * Math.PI / 2; box(F, { c: add(at, [6.4 * Math.cos(th), 6.4 * Math.sin(th), 0]), s: [1.4, 1.4, 4], col: C.concrete, a, u }); }
  cyl(F, add(at, [0, 0, 47]), add(at, [0, 0, 51]), 0.9, { col: C.steel, a, u, onlyCut: true }, 10);
}
/** Granulation screens and crusher block. */
function screens(F, L, { at, a, u }) {
  structure(F, L, { x0: at[0] - 4, y0: at[1] - 3, x1: at[0] + 4, y1: at[1] + 3, h: 14, floor: 7, u, a });
  [7.4, 10.4].forEach(z => box(F, { c: add(at, [0, 0, z]), s: [7, 4.6, 1.2], col: [150, 170, 140], a, u, rot: 0 }));
  box(F, { c: add(at, [0, 0, 1]), s: [3, 3, 3], col: C.blue, a, u });
}
/** Bagging line: surge hopper, valve packer, checkweigher, conveyor to the truck. */
function bagLine(F, L, { y, a, u, col }) {
  tank(F, L, { at: [BX0 + 2, y, 4], r: 1.1, h: 2.4, cone: 1.4, roof: 0.3, col, a, u, legsH: 0 });
  box(F, { c: [BX0 + 2, y, 0], s: [2.6, 2.2, 3.6], col: [214, 218, 222], a, u });
  conveyor(F, L, { from: [BX0 + 3.4, y, 1.0], to: [BX1 - 1, y, 1.0], w: 1.1, a, u });
  box(F, { c: [BX0 + 9, y, 0], s: [1.6, 1.8, 0.95], col: C.blue, a, u }); /* checkweigher */
  box(F, { c: [BX0 + 13, y + 1.3, 0], s: [1.0, 0.6, 1.8], col: C.dark, a, u }); /* bag camera and kicker */
}
function scene(F, L) {
  floorQuad(F, -78, -56, 86, 36, 'site');
  /* ammonia */
  reformer(F, L, { at: REF, a: 'REF-01', u: 'nh3' });
  lathe(F, { o: [...SEC, 0], prof: [[0.4, 0], [2.4, 1.2], [2.4, 13], [1.4, 14.6], [0.5, 15.2]], seg: 16, cap0: true, cap1: true, col: [200, 196, 188], a: 'SEC-01', u: 'nh3', cut: true, heat: V => V.r('SEC-01', 'out', 1000) });
  column(F, L, { at: [...CO2R, 0], r: 1.8, h: 30, a: 'CO2R-01', u: 'nh3', trays: 6, cond: false, heat: () => 70 });
  column(F, L, { at: [CO2R[0] + 6, CO2R[1], 0], r: 1.6, h: 26, a: 'CO2R-01', u: 'nh3', trays: 6, cond: false, heat: () => 120 });
  shed(F, L, { x0: SGC[0] - 7, y0: SGC[1] - 5, x1: SGC[0] + 7, y1: SGC[1] + 5, h: 10, bay: 7, u: 'nh3', crane: true });
  compressor(F, L, { at: [SGC[0] - 2, SGC[1], 1.2], a: 'SGC-01', u: 'nh3', s: 1.8 });
  cyl(F, [SGC[0] + 2.5, SGC[1], 2.6], [SGC[0] + 6, SGC[1], 2.6], 1.3, { col: [190, 150, 90], a: 'SGC-01', u: 'nh3' }, 14); /* steam turbine drive */
  box(F, { c: [SGC[0], SGC[1], 0], s: [13, 4, 1.2], col: C.concrete, a: 'SGC-01', u: 'nh3' });
  converter(F, L, { at: [...NH3, 0], a: 'NH3-01', u: 'nh3' });
  nh3Tank(F, L, { at: [...TK, 0], a: 'TK-01', u: 'store' });
  pipe(L, [[REF[0] + 10, REF[1], 7], [SEC[0] - 2.4, SEC[1], 7]], { a: 'REF-01', u: 'nh3', w: 0.4, col: [190, 150, 120], flow: 'hot' });
  pipe(L, [[SEC[0], SEC[1], 15.2], [SEC[0], SEC[1], 17], [CO2R[0], CO2R[1] + 4, 17], [CO2R[0], CO2R[1] + 2, 6]], { a: 'SEC-01', u: 'nh3', w: 0.35, flow: 'gas' });
  pipe(L, [[CO2R[0], CO2R[1], 31], [CO2R[0], CO2R[1], 32], [SGC[0] - 4, SGC[1], 32], [SGC[0] - 4, SGC[1], 3]], { a: 'CO2R-01', u: 'nh3', w: 0.35, flow: 'gas' });
  pipe(L, [[SGC[0] + 1, SGC[1] - 1, 3], [SGC[0] + 1, SGC[1] - 7, 3], [NH3[0], NH3[1] - 7, 3], [NH3[0], NH3[1] - 2.2, 3]], { a: 'SGC-01', u: 'nh3', w: 0.35, flow: 'gas' });
  pipe(L, [[NH3[0] + 2, NH3[1] - 2, 1], [NH3[0] + 2, -40, 1], [TK[0] + 10, -40, 1]], { a: 'NH3-01', u: 'nh3', w: 0.3, col: [180, 200, 220], flow: 'chw' });
  /* urea */
  compressor(F, L, { at: [...CO2C, 0], a: 'CO2C-01', u: 'urea', s: 1.8 });
  box(F, { c: [CO2C[0], CO2C[1], 0], s: [10, 4, 0.6], col: C.concrete, a: 'CO2C-01', u: 'urea' });
  ureaHP(F, L, { at: UR, a: 'UR-01', u: 'urea' });
  prillTower(F, L, { at: [...PRL, 0], a: 'PRL-01', u: 'urea' });
  pipe(L, [[CO2R[0] + 6, CO2R[1], 27], [CO2R[0] + 6, 4, 27], [CO2C[0] - 4, 4, 2], [CO2C[0] - 4, CO2C[1], 2]], { a: 'CO2R-01', u: 'nh3', w: 0.3, col: [190, 190, 190], flow: 'gas' });
  pipe(L, [[CO2C[0] + 4, CO2C[1], 2.5], [UR[0] - 6, UR[1], 2.5], [UR[0] - 3, UR[1], 6]], { a: 'CO2C-01', u: 'urea', w: 0.3, col: [190, 190, 190], flow: 'gas' });
  pipe(L, [[NH3[0] + 2, NH3[1] + 2, 4], [NH3[0] + 2, UR[1] - 4, 4], [UR[0] - 3, UR[1] - 4, 7]], { a: 'NH3-01', u: 'nh3', w: 0.25, col: [180, 200, 220], flow: 'chw' });
  pipe(L, [[UR[0] + 3, UR[1] - 2, 2], [UR[0] + 6, UR[1] - 6, 30], [PRL[0], PRL[1] - 2.5, 56]], { a: 'UR-01', u: 'urea', w: 0.3, col: [214, 210, 196], flow: 'product' });
  conveyor(F, L, { from: [PRL[0] + 6, PRL[1], 1], to: [BX0 - 2, 16, 8], w: 1.2, a: 'PRL-01', u: 'urea', flow: 'product' });
  conveyor(F, L, { from: [BX0 - 2, 16, 8], to: [BX0 + 2, 9, 6.5], w: 1.0, a: 'PRL-01', u: 'urea', flow: 'product' });
  /* NPK granulation */
  box(F, { c: [8, -16, 0], s: [6, 5, 7], col: [190, 186, 176], a: 'GRN-01', u: 'npk' }); /* pre-neutraliser and feed */
  [0, 1, 2].forEach(k => tank(F, L, { at: [2, -22 + k * 3, 0], r: 1.2, h: 5, roof: 0.4, col: C.white, a: 'GRN-01', u: 'npk' }));
  [GRN.from[0] + 2, GRN.to[0] - 2].forEach(x => box(F, { c: [x, -16, 0], s: [1.2, GRN.r * 2.4, 1.2], col: C.dark, a: 'GRN-01', u: 'npk' }));
  [DRY.from[0] + 3, DRY.to[0] - 3].forEach(x => box(F, { c: [x, -16, 0], s: [1.2, DRY.r * 2.4, 1.0], col: C.dark, a: 'DRY-01', u: 'npk' }));
  box(F, { c: [DRY.from[0] - 1.5, -16, 0], s: [3, 4, 5], col: [180, 120, 80], a: 'DRY-01', u: 'npk' }); /* hot gas generator */
  lathe(F, { o: [DRY.to[0] + 3, -22, 0], prof: [[1.6, 0], [1.6, 10], [0.8, 12]], seg: 12, cap1: true, col: [200, 200, 196], a: 'DRY-01', u: 'npk' }); /* cyclone and scrubber */
  screens(F, L, { at: [52, -16, 0], a: 'GRN-01', u: 'npk' });
  conveyor(F, L, { from: [DRY.to[0] + 0.5, -16, 2.2], to: [52, -16, 13], w: 1.0, a: 'DRY-01', u: 'npk', flow: 'product' });
  conveyor(F, L, { from: [52, -12, 2], to: [BX0 + 2, 0, 6.5], w: 1.0, a: 'GRN-01', u: 'npk', flow: 'product' });
  conveyor(F, L, { from: [48, -20, 6], to: [12, -20, 6], w: 0.8, a: 'GRN-01', u: 'npk', flow: 'green' }); /* recycle */
  /* bagging */
  shed(F, L, { x0: BX0 - 2, y0: 2, x1: BX1 + 2, y1: 26, h: 9, bay: 6, u: 'bag' });
  BAGS.forEach(([id, y], k) => bagLine(F, L, { y, a: id, u: 'bag', col: k < 2 ? [226, 226, 220] : [200, 214, 200] }));
  /* utilities */
  coolingTower(F, L, { at: [-48, 18, 0], cells: 3, a: 'NH3-01', u: 'util' });
  transformer(F, L, { at: [-62, 22, 0], a: 'GRID-01', u: 'util' }); switchgear(F, L, { at: [-56, 22, 0], n: 5, a: 'GRID-01', u: 'util' });
  hut(F, L, { at: [-64, 12, 0], s: [6, 4, 3], a: 'GRID-01', u: 'util', col: [210, 206, 196] });
  hut(F, L, { at: [30, 26, 0], s: [14, 8, 4.5], u: 'site' }); /* control room */
}
function dyn(F, L, t, V, motion) {
  drumDyn(F, t, { ...GRN, a: 'GRN-01', u: 'npk', rpm: 8, col: [150, 156, 150], cut: true, heat: () => 85, motion });
  drumDyn(F, t, { ...DRY, a: 'DRY-01', u: 'npk', rpm: 4, col: [176, 170, 160], cut: true, heat: V2 => V2.r('DRY-01', 'temp', 45) + 60, motion });
  coolingTowerDyn(F, L, t, { at: [-48, 18, 0], cells: 3, a: 'NH3-01', u: 'util', rpm: motion ? 3 : 0 });
  BAGS.forEach(([id, y]) => { const sp = motion ? V.r(id, 'rate', 1100) / 1100 * 1.4 : 0; const len = BX1 - BX0 - 5; const rej = V.st(id) === 'bad';
    for (let k = 0; k < 5; k++) { const s = ((t * sp / len + k / 5) % 1 + 1) % 1; const x = BX0 + 4 + s * len;
      box(F, { c: [x, y, 1.1], s: [1.0, 0.6, 0.35], col: rej && k === 2 ? [200, 90, 80] : (y > 13 ? [200, 214, 200] : [232, 232, 226]), a: id, u: 'bag' }); } });
}
const marks = (V, t, cut) => cut ? [] : [{ p: [REF[0] + 15, REF[1], 37], kind: 'steam', r: 1.4 + 0.3 * Math.sin(t), o: 0.3 }, { p: [-48, 18, 10], kind: 'steam', r: 3 + 0.4 * Math.sin(t), o: 0.35 }, { p: [PRL[0], PRL[1], 60], kind: 'steam', r: 2 + 0.3 * Math.sin(t * 1.3), o: 0.3 }, { p: [DRY.to[0] + 3, -22, 13], kind: 'steam', r: 1.2, o: 0.25 }];
const board = {
  title: '3D twin · fertiliser complex · gas to bagged urea and NPK · live', note: '3D model of the complex from the plot plan (pipe routes simplified); values from the DCS, the granule camera and the bagging PLCs. Cutaway opens the reformer tubes, converter beds, urea reactor and drums at their live temperatures; drums turn and bags move at line speed.',
  build: scene, dyn, marks, yaw: -0.55, pitch: 0.55, tmax: 1000, shadows: false,
  views: {
    all: { label: 'Complex', tgt: [2, -6, 8], dist: 175 },
    nh3: { label: 'Ammonia', assets: ['REF-01', 'SEC-01', 'CO2R-01', 'SGC-01', 'NH3-01'], distK: 0.95 },
    ref: { label: 'Reformer', assets: ['REF-01', 'SEC-01'], distK: 1.2 },
    sgc: { label: 'Syngas', assets: ['SGC-01'], distK: 1.6 },
    urea: { label: 'Urea', assets: ['CO2C-01', 'UR-01', 'PRL-01'], tgt: [2, 14, 22], dist: 120, pitch: 0.3, yaw: -0.25 },
    npk: { label: 'NPK', assets: ['GRN-01', 'DRY-01'], distK: 1.0 },
    bag: { label: 'Bagging', assets: ['BAG-01', 'BAG-02', 'BAG-03', 'BAG-04'], distK: 1.3, pitch: 0.7 },
    store: { label: 'NH₃ tank', assets: ['TK-01'], distK: 1.4 },
    util: { label: 'Power', assets: ['GRID-01'], distK: 1.6 },
  },
  tags: { nh3: 'Ammonia plant', urea: 'Urea and prilling', npk: 'NPK granulation', bag: 'Bagging hall', store: 'Ammonia storage' },
  calls: {
    all: [['GRN-01', 'onspec', 'NPK on-spec'], ['GRN-01', 'recycle', 'Recycle ratio'], ['SGC-01', 'vib', 'Syngas compressor vib'], ['REF-01', 'skin', 'Reformer tube skin'], ['PRL-01', 'dust', 'Prill tower dust'], ['BAG-02', 'rej', 'Line 2 rejects']],
    nh3: [['REF-01', 'out', 'Reformer outlet'], ['SEC-01', 'slip', 'Methane slip'], ['CO2R-01', 'slip', 'CO₂ slip'], ['SGC-01', 'vib', 'Compressor vib'], ['NH3-01', 'bed', 'Converter bed'], ['NH3-01', 'nh3', 'Ammonia make']],
    ref: [['REF-01', 'skin', 'Tube skin max'], ['REF-01', 'out', 'Outlet'], ['REF-01', 'sc', 'Steam to carbon'], ['SEC-01', 'out', 'Secondary outlet'], ['SEC-01', 'slip', 'Methane slip']],
    sgc: [['SGC-01', 'vib', 'Shaft vibration'], ['SGC-01', 'axial', 'Axial position'], ['SGC-01', 'brg', 'Bearing temp'], ['SGC-01', 'speed', 'Speed']],
    urea: [['UR-01', 'nc', 'N/C ratio'], ['UR-01', 'conv', 'CO₂ conversion'], ['UR-01', 'strip', 'Stripper efficiency'], ['UR-01', 'rate', 'Urea rate'], ['PRL-01', 'dust', 'Tower dust'], ['CO2C-01', 'vib', 'CO₂ compressor vib']],
    npk: [['GRN-01', 'onspec', 'On-spec'], ['GRN-01', 'over', 'Oversize'], ['GRN-01', 'recycle', 'Recycle ratio'], ['GRN-01', 'mr', 'Mole ratio'], ['DRY-01', 'moist', 'Moisture'], ['DRY-01', 'temp', 'Product temp']],
    bag: [['BAG-01', 'oee', 'Line 1 OEE'], ['BAG-02', 'oee', 'Line 2 OEE'], ['BAG-02', 'rej', 'Line 2 rejects'], ['BAG-03', 'oee', 'Line 3 OEE'], ['BAG-04', 'oee', 'Line 4 OEE'], ['BAG-02', 'wsd', 'Line 2 weight SD']],
    store: [['TK-01', 'level', 'Level'], ['TK-01', 'press', 'Pressure'], ['TK-01', 'leak', 'NH₃ detector']],
    util: [['GRID-01', 'gas', 'Gas per tonne NH₃'], ['GRID-01', 'load', 'Load']],
  },
  info: { all: ['Fertiliser complex · gas to bags', 'Gas is reformed, shifted and stripped of CO₂, compressed and converted to ammonia. Ammonia and CO₂ meet in the urea HP loop; the melt is prilled. The NPK train granulates, dries and screens; four bagging lines fill urea and NPK.',
    [['NH3-01', 'nh3', 'Ammonia make'], ['UR-01', 'rate', 'Urea rate'], ['GRN-01', 'rate', 'NPK rate'], ['GRN-01', 'onspec', 'NPK on-spec'], ['GRID-01', 'gas', 'Gas per tonne NH₃'], ['BAG-02', 'oee', 'Line 2 OEE']]] },
  flows: [['Process gas', 'gas'], ['Ammonia', 'chw'], ['Urea and NPK', 'product'], ['Recycle', 'green']],
  watch: { all: 'NPK recycle ratio rising with oversize and the mole ratio drifting high means the granulator is too wet: trim the scrubber liquor before the dryer runs out of capacity. Syngas compressor vibration climbing with the axial position moving is a thrust bearing, not balance.' },
};
export default twinBoards({ 'twin-complex': board });
