/* Smart Reliability (process plant with captive boiler): three 3D twins of the 50 monitored machines.
   Boiler house and coal: coal yard, five belt conveyors through the crusher house and junction tower to the bunkers,
   crusher, hammer mill, bucket elevator and screw feeder for limestone, the boiler with its FD, PA and two ID fans,
   the ESP and stack, and three boiler feed pumps under the deaerator. Utilities: four tower cells and four CW pumps,
   three air compressors, two centrifugal chillers with their pumps, the raw water and fire hydrant pumps.
   Process: four process air blowers, two reactors with agitators and vacuum pumps, the slurry mixer, two extruders
   with their gearboxes and the ETP aeration blowers, sludge and treated water pumps. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, clamp } from './twin-geo.js';
import { shed, tank, motor, pump, chiller, compressor, coolingTower, coolingTowerDyn, stackLight, conveyor, cabinet } from './twin-kit.js';
import { floorQuad, pipe, platform, reactor, reactorDyn } from './twin-process.js';
import { fan, chimney, coalPile, gallery, esp, structure, hVessel } from './twin-energy.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const ln = (L, pts, w, col, o) => mkLine(L)(pts, w, col, o);
/** Drive at a conveyor head: motor and gearbox, owned by the conveyor's asset. */
const drive = (F, L, at, a, u) => { box(F, { c: at, s: [1.0, 0.9, 0.8], col: C.green, a, u }); motor(F, L, { at: [at[0], at[1] + 1.1, at[2] + 0.4], ax: [0, 1, 0], len: 0.9, r: 0.35, a, u }); };

/* ================= boiler house and coal handling ================= */
const BELTS = [['BC-01', [-22, 0, 0.6], [-14, 0, 6]], ['BC-02', [-6, 0, 3], [6, 0, 14]], ['BC-03', [10, 0, 14], [21, 0, 25]], ['BC-04', [22.5, -7, 25.5], [22.5, 7, 25.5]], ['BC-05', [25.5, 7, 25.5], [25.5, -7, 25.5]]];
const IDF = [['ID-01', -4.5], ['ID-02', 4.5]];
const BFPS = [['BFP-01', 26], ['BFP-02', 31], ['BFP-03', 36]];
function sceneBoiler(F, L) {
  floorQuad(F, -42, -20, 80, 22, 'yard');
  coalPile(F, { at: [-32, 0], len: 18, w: 9, h: 4.5, u: 'coal' });
  /* crusher house: crusher and hammer mill */
  structure(F, L, { x0: -14, y0: -5, x1: -6, y1: 5, h: 9, floor: 4.5, u: 'crush' });
  box(F, { c: [-10, -2, 0], s: [3, 2.6, 2.4], col: [120, 128, 140], a: 'CR-01', u: 'crush' }); cyl(F, [-11.4, -2, 1.6], [-8.6, -2, 1.6], 0.9, { col: C.steel, a: 'CR-01', u: 'crush' }, 12); motor(F, L, { at: [-8.2, -3.6, 0.9], ax: [1, 0, 0], len: 1.4, r: 0.55, a: 'CR-01', u: 'crush' });
  box(F, { c: [-10, 2.4, 0], s: [2.4, 2.2, 2.0], col: [150, 120, 90], a: 'HM-01', u: 'crush' }); motor(F, L, { at: [-8.4, 3.6, 0.8], ax: [1, 0, 0], len: 1.2, r: 0.45, a: 'HM-01', u: 'crush' });
  /* junction tower and bunker bay */
  structure(F, L, { x0: 5, y0: -3, x1: 11, y1: 3, h: 16, floor: 5.3, u: 'BC-02' });
  structure(F, L, { x0: 20, y0: -9, x1: 28, y1: 9, h: 28, floor: 7, u: 'bunker' });
  [-5, 0, 5].forEach(y => lathe(F, { o: [24, y, 13], prof: [[0.5, 0], [2.2, 4], [2.2, 11]], seg: 4, rot: Math.PI / 4, col: [150, 156, 162], u: 'bunker' }));
  BELTS.forEach(([id, a, b], i) => { if (i < 3) gallery(F, L, { from: a, to: b, a: id, u: id }); else conveyor(F, L, { from: a, to: b, w: 1.0, a: id, u: id, legsTo: false }); drive(F, L, [b[0] + (i < 3 ? 0.6 : 0), b[1] + (i < 3 ? -1.8 : 0), b[2] + (i < 3 ? 0.4 : 0.3)], id, id); });
  /* limestone: screw feeder and bucket elevator to the junction tower */
  box(F, { c: [-3, 10, 0], s: [3, 3, 2.4], col: [190, 186, 170], a: 'SC-01', u: 'lime' });
  cyl(F, [-1.4, 10, 1.0], [2.6, 10, 1.0], 0.4, { col: C.steel, a: 'SC-01', u: 'lime' }, 10); motor(F, L, { at: [-2, 11.7, 1.0], ax: [1, 0, 0], len: 0.8, r: 0.3, a: 'SC-01', u: 'lime' });
  box(F, { c: [3.6, 10, 0], s: [1.4, 1.0, 16], col: [196, 160, 70], a: 'BE-01', u: 'lime' }); drive(F, L, [3.6, 10.8, 16], 'BE-01', 'lime');
  ln(L, [[3.6, 9.5, 15.6], [7, 3, 14.5]], 0.25, C.steel, { a: 'BE-01', u: 'lime', flow: 'coal' });
  /* boiler, coal pipes from the bunkers */
  structure(F, L, { x0: 30, y0: -9, x1: 48, y1: 9, h: 30, floor: 7.5, u: 'boiler' });
  box(F, { c: [36, 0, 0], s: [11, 12, 26], col: [196, 190, 178], u: 'boiler', cut: true, heat: () => 640 });
  box(F, { c: [44.5, 0, 10], s: [6, 10, 16], col: [186, 182, 172], u: 'boiler', cut: true, heat: () => 340 });
  hVessel(F, L, { at: [36, 0, 28], len: 10, r: 1.1, u: 'boiler', col: [170, 176, 182] });
  box(F, { c: [36, 0, 1], s: [10.6, 11.6, 0.3], col: [240, 150, 60], u: 'boiler', onlyCut: true, glow: true });
  [-4, 0, 4].forEach(y => ln(L, [[24, y, 13], [24, y, 8], [30.5, y, 8]], 0.3, C.steel, { u: 'boiler', flow: 'coal' }));
  /* air: FD to the air heater and windbox, PA carries the coal */
  fan(F, L, { at: [34, -15, 0], a: 'FD-01', u: 'fans', s: 1.3 }); fan(F, L, { at: [27, -15, 0], a: 'PA-01', u: 'fans', s: 1.0 });
  pipe(L, [[34, -13.8, 2.1], [34, -10, 2.1], [44, -10, 2.1], [44, -5, 2.1]], { a: 'FD-01', u: 'fans', flow: 'air', w: 1.0, col: [176, 182, 188] });
  pipe(L, [[27, -14, 1.6], [27, -10.5, 1.6], [30.5, -4, 7.6]], { a: 'PA-01', u: 'fans', flow: 'air', w: 0.7, col: [176, 182, 188] });
  /* flue gas: ESP, two ID fans, stack */
  esp(F, L, { at: [52, 0], u: 'esp', fields: 2 });
  pipe(L, [[47.5, 0, 12], [50, 0, 12]], { u: 'esp', flow: 'gas', w: 1.4, col: [150, 140, 130] });
  IDF.forEach(([id, y]) => { fan(F, L, { at: [62, y, 0], a: id, u: 'fans', s: 1.5 }); pipe(L, [[57.5, y * 0.6, 5], [60, y, 2.4], [61, y, 2.4]], { a: id, u: 'fans', flow: 'gas', w: 1.0, col: [150, 140, 130] }); pipe(L, [[62, y + 0.9, 2.4], [62, y + 2, 4], [68, 0, 4]], { a: id, u: 'fans', flow: 'gas', w: 1.0, col: [150, 140, 130] }); });
  chimney(F, { at: [70, 0, 0], h: 40, r: 1.6, u: 'stack' });
  /* feed pumps under the deaerator */
  platform(F, L, { x0: 24, y0: 11, x1: 38, y1: 17, z: 8, u: 'bfp' });
  hVessel(F, L, { at: [31, 14, 9.6], len: 10, r: 1.3, u: 'bfp', col: C.white });
  BFPS.forEach(([id, x]) => { pump(F, L, { at: [x - 1.2, 14, 0], a: id, u: 'bfp', s: 1.8, col: C.red }); pipe(L, [[x - 1, 14, 1.0], [x - 1, 14, 8]], { a: id, u: 'bfp', w: 0.18 }); });
  pipe(L, [[37, 14, 0.9], [40, 14, 0.9], [40, 6, 20]], { u: 'bfp', flow: 'water', w: 0.25, col: C.water });
}
function dynBoiler(F, L, t, V, motion) {
  BELTS.forEach(([id, a, b]) => { const sp = motion && V.st(id) !== 'bad' ? 0.06 : motion ? 0.03 : 0;
    for (let k = 0; k < 7; k++) { const f = frac(k / 7 + t * sp); box(F, { c: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + 0.75], s: [0.7, 0.6, 0.3], col: C.coal, a: id, u: id }); } });
  for (let k = 0; k < 6; k++) { const f = frac(k / 6 + (motion ? t * 0.05 : 0)); box(F, { c: [3.6, 9.2, 1 + f * 14], s: [0.6, 0.4, 0.4], col: [220, 214, 196], a: 'BE-01', u: 'lime' }); }
}
function marksBoiler(V, t) {
  const m = [glow([31, 0, 9], 12, 0.5 + 0.15 * Math.sin(t * 5), '#f59a3c')];
  [...IDF.map(([id, y]) => [id, [62, y - 1, 3.6]]), ['FD-01', [34, -16, 3]], ['PA-01', [27, -16, 2.6]], ...BFPS.map(([id, x]) => [id, [x, 13, 1.6]]), ['CR-01', [-10, -3.4, 2.6]], ['HM-01', [-10, 1.2, 2.2]]].forEach(([id, p]) => m.push(...stackLight(p, V.st(id))));
  if (V.st('ID-02') !== 'good') m.push(dot([62, 4.5, 5.2], 'ID-02 bearing'));
  if (V.st('BC-02') !== 'good') m.push(dot([6.6, -1.8, 16], 'BC-02 head pulley'));
  if (V.st('BFP-02') !== 'good') m.push(dot([29.8, 14, 2.6], 'BFP-02 cavitation'));
  return m;
}
const boilerBoard = {
  title: '3D twin · boiler house and coal handling · live', note: '3D model of the steam plant: coal yard, crusher house, five belt conveyors to the bunkers, the limestone elevator, the boiler with its FD, PA and two ID fans, ESP and stack, and three boiler feed pumps. Values from the wireless tri-axial vibration sensors on every machine.',
  build: sceneBoiler, dyn: dynBoiler, marks: marksBoiler, yaw: -0.5, pitch: 0.5, shadows: false, tmax: 400,
  views: { all: { label: 'Boiler house', tgt: [16, 0, 8], dist: 116 }, coal: { label: 'Coal handling', assets: ['BC-01', 'BC-02', 'BC-03', 'BC-04', 'BC-05', 'CR-01', 'HM-01'], tgt: [2, 0, 8], dist: 72 },
    lime: { label: 'Limestone', assets: ['SC-01', 'BE-01'] }, fans: { label: 'Fans', assets: ['ID-01', 'ID-02', 'FD-01', 'PA-01'], tgt: [48, -5, 3], dist: 64 }, bfp: { label: 'Feed pumps', assets: ['BFP-01', 'BFP-02', 'BFP-03'] } },
  tags: { bunker: 'Bunkers', boiler: 'Boiler', esp: 'ESP', bfp: 'Feed pumps' },
  calls: { all: [['ID-02', 'vel', 'ID-02 vibration'], ['ID-02', 'temp', 'ID-02 bearing'], ['BC-02', 'env', 'BC-02 envelope'], ['BFP-02', 'noise', 'BFP-02 noise'], ['FD-01', 'vel', 'FD fan']],
    coal: [['BC-02', 'env', 'BC-02 envelope'], ['BC-02', 'temp', 'BC-02 bearing'], ['BC-01', 'vel', 'BC-01'], ['BC-03', 'vel', 'BC-03'], ['CR-01', 'vel', 'Crusher'], ['HM-01', 'vel', 'Hammer mill']],
    lime: [['BE-01', 'vel', 'Elevator drive'], ['BE-01', 'temp', 'Elevator bearing'], ['SC-01', 'vel', 'Screw drive']],
    fans: [['ID-01', 'vel', 'ID-01'], ['ID-02', 'vel', 'ID-02'], ['ID-02', 'temp', 'ID-02 bearing'], ['FD-01', 'vel', 'FD'], ['PA-01', 'vel', 'PA'], ['ID-02', 'kw', 'ID-02 kW']],
    bfp: [['BFP-01', 'vel', 'BFP-01'], ['BFP-02', 'noise', 'BFP-02 noise'], ['BFP-02', 'acc', 'BFP-02 acceleration'], ['BFP-03', 'vel', 'BFP-03 (standby)']] },
  info: { all: ['Boiler house and coal handling', 'Coal goes from the yard through the crusher house, the junction tower and up to the bunkers on five belts; limestone is lifted by the bucket elevator. The boiler raises steam for the process with FD and PA fans in and two ID fans out to the stack; three feed pumps take water from the deaerator.',
    [['ID-02', 'vel', 'ID-02 vibration'], ['ID-01', 'vel', 'ID-01 vibration'], ['BC-02', 'env', 'BC-02 envelope'], ['BFP-02', 'noise', 'BFP-02 noise'], ['FD-01', 'vel', 'FD fan'], ['CR-01', 'vel', 'Crusher']]] },
  flows: [['Coal', 'coal'], ['Air', 'air'], ['Flue gas', 'gas'], ['Feed water', 'water']], flowNote: 'Coal lumps ride the belts; a belt in alarm slows on screen',
  watch: { all: 'Envelope readings on a conveyor pulley rise weeks before velocity does: that is the bearing outer race. On the ID fan, velocity and bearing temperature rising together mean imbalance from ash build-up or a failing bearing.' },
};

/* ================= utilities ================= */
const CTF = [['CTF-01', 0], ['CTF-02', 4.4], ['CTF-03', 8.8], ['CTF-04', 13.2]];
const CWPS = [['CWP-01', 0], ['CWP-02', 4], ['CWP-03', 8], ['CWP-04', 12]];
const ACS = [['AC-01', 26], ['AC-02', 31], ['AC-03', 36]];
function sceneUtil(F, L) {
  floorQuad(F, -8, -16, 56, 24, 'util');
  CTF.forEach(([id, x]) => coolingTower(F, L, { at: [x, 16, 0], cells: 1, a: id, u: 'ct' }));
  shed(F, L, { x0: -3, y0: 4, x1: 16, y1: 10, h: 6, ridge: 0.5, bay: 4.75, u: 'cwp' });
  CWPS.forEach(([id, x]) => { pump(F, L, { at: [x, 7, 0], a: id, u: 'cwp', s: 1.9 }); pipe(L, [[x + 0.2, 7.6, 0.9], [x + 0.2, 13.6, 0.6]], { a: id, u: 'cwp', flow: 'water', w: 0.3, col: C.water }); });
  pipe(L, [[16, 7, 3.6], [-6, 7, 3.6], [-6, -10, 3.6]], { u: 'cwp', flow: 'water', w: 0.5, col: C.water }); pipe(L, [[-7, -10, 4.4], [-7, 18, 4.4], [15, 18, 4.4]], { u: 'cwp', flow: 'hot', w: 0.5, col: [200, 140, 110] });
  /* compressors */
  shed(F, L, { x0: 23, y0: 3, x1: 40, y1: 11, h: 6, ridge: 0.5, bay: 5.6, u: 'air' });
  ACS.forEach(([id, x]) => compressor(F, L, { at: [x, 6, 0], a: id, u: 'air', s: 1.3 }));
  tank(F, L, { at: [43, 7, 0], r: 1.1, h: 4.5, roof: 0.6, col: C.white, u: 'air' }); pipe(L, [[26, 8, 3.4], [43, 8, 3.4], [43, 7, 4.8]], { u: 'air', flow: 'air', w: 0.22 });
  /* chillers and CHW pumps */
  shed(F, L, { x0: 3, y0: -14, x1: 30, y1: -2, h: 7, ridge: 0.6, bay: 6.75, u: 'chw' });
  chiller(F, L, { at: [6, -11, 0], a: 'CH-01', u: 'chw', s: 1.5 }); chiller(F, L, { at: [6, -5, 0], a: 'CH-02', u: 'chw', s: 1.5 });
  pump(F, L, { at: [20, -11, 0], a: 'CHWP-01', u: 'chw', s: 1.5 }); pump(F, L, { at: [20, -5, 0], a: 'CHWP-02', u: 'chw', s: 1.5 });
  pipe(L, [[5.2, -11.8, 1.1], [3.6, -11.8, 1.1], [3.6, -11.8, 5.6], [18, -11.8, 5.6], [18, -11, 0.8], [19.6, -11, 0.8]], { a: 'CH-01', u: 'chw', flow: 'chw', w: 0.3, col: [80, 170, 210] });
  pipe(L, [[5.2, -5.8, 1.1], [3.6, -5.8, 1.1], [3.6, -5.8, 5.6], [18, -5.8, 5.6], [18, -5, 0.8], [19.6, -5, 0.8]], { a: 'CH-02', u: 'chw', flow: 'chw', w: 0.3, col: [80, 170, 210] });
  pipe(L, [[23, -11, 0.8], [26, -11, 0.8], [26, -8, 5], [34, -8, 5]], { a: 'CHWP-01', u: 'chw', flow: 'chw', w: 0.35, col: [80, 170, 210] }); pipe(L, [[23, -5, 0.8], [26, -5, 0.8], [26, -8, 5]], { a: 'CHWP-02', u: 'chw', w: 0.35, col: [80, 170, 210] });
  /* raw water reservoir and pump, fire hydrant pump */
  box(F, { c: [40, -9, 0], s: [10, 8, 1.4], col: C.concrete, u: 'water' }); box(F, { c: [40, -9, 1.0], s: [9.4, 7.4, 0.3], col: [110, 170, 210], u: 'water' });
  pump(F, L, { at: [46.5, -11, 0], a: 'RWP-01', u: 'water', s: 1.4 }); pump(F, L, { at: [46.5, -6, 0], a: 'FHP-01', u: 'water', s: 1.5, col: C.red });
  pipe(L, [[45, -11, 0.7], [46.3, -11, 0.7]], { a: 'RWP-01', u: 'water', flow: 'water', w: 0.25, col: C.water }); pipe(L, [[49, -6, 0.7], [52, -6, 0.7], [52, 4, 0.7]], { a: 'FHP-01', u: 'water', w: 0.3, col: C.red });
}
const dynUtil = (F, L, t, V, motion) => CTF.forEach(([id, x]) => coolingTowerDyn(F, L, motion ? t : 0, { at: [x, 16, 0], cells: 1, a: id, u: 'ct', rpm: V.st(id) === 'bad' ? 1.6 : 2.6 }));
function marksUtil(V, t) {
  const m = [];
  CTF.forEach(([id, x]) => m.push(...stackLight([x + 1.8, 14, 5.8], V.st(id)))); CWPS.forEach(([id, x]) => m.push(...stackLight([x + 1.4, 6.2, 1.3], V.st(id))));
  ACS.forEach(([id, x]) => m.push(...stackLight([x - 1, 5, 2.8], V.st(id)))); [['CH-01', -11], ['CH-02', -5]].forEach(([id, y]) => m.push(...stackLight([14, y - 1.5, 3], V.st(id))));
  if (V.st('CWP-03') !== 'good') m.push(dot([8, 7, 2.6], 'CWP-03 bearing'));
  if (V.st('CTF-02') !== 'good') m.push(dot([4.4, 16, 6.6], 'CTF-02 imbalance'));
  if (V.st('AC-02') !== 'good') m.push(dot([31, 6, 3.4], 'AC-02 temperature', false));
  return m;
}
const utilBoard = {
  title: '3D twin · utilities · cooling water, compressed air, chilled water and raw water · live', note: '3D model of the utility area: four cooling tower cells and four CW pumps, three 250 kW compressors, two 800 TR centrifugal chillers with their pumps, the raw water and fire hydrant pumps. Every machine carries a wireless vibration sensor.',
  build: sceneUtil, dyn: dynUtil, marks: marksUtil, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Utilities', tgt: [18, 3, 2], dist: 84 }, cw: { label: 'Cooling water', assets: ['CTF-01', 'CTF-02', 'CTF-03', 'CTF-04', 'CWP-01', 'CWP-02', 'CWP-03', 'CWP-04'] }, air: { label: 'Compressors', assets: ['AC-01', 'AC-02', 'AC-03'] },
    chw: { label: 'Chillers', assets: ['CH-01', 'CH-02', 'CHWP-01', 'CHWP-02'] }, water: { label: 'Raw water and fire', assets: ['RWP-01', 'FHP-01'], tgt: [44, -8, 1], dist: 30 } },
  tags: { ct: 'Cooling tower', cwp: 'CW pump house', air: 'Compressor house', chw: 'Chiller plant', water: 'Raw water and fire' },
  calls: { all: [['CWP-03', 'vel', 'CWP-03 vibration'], ['CWP-03', 'temp', 'CWP-03 bearing'], ['CTF-02', 'vel', 'CTF-02 vibration'], ['AC-02', 'temp', 'AC-02 temperature'], ['CH-01', 'vel', 'CH-01 vibration']],
    cw: [['CWP-01', 'vel', 'CWP-01'], ['CWP-03', 'vel', 'CWP-03'], ['CWP-03', 'temp', 'CWP-03 bearing'], ['CTF-01', 'vel', 'CTF-01'], ['CTF-02', 'vel', 'CTF-02'], ['CTF-02', 'acc', 'CTF-02 g']],
    air: [['AC-01', 'vel', 'AC-01'], ['AC-02', 'vel', 'AC-02'], ['AC-02', 'temp', 'AC-02 temperature'], ['AC-03', 'kw', 'AC-03 kW']],
    chw: [['CH-01', 'vel', 'CH-01'], ['CH-02', 'vel', 'CH-02'], ['CHWP-01', 'vel', 'CHWP-01'], ['CHWP-02', 'temp', 'CHWP-02 bearing']], water: [['RWP-01', 'vel', 'Raw water pump'], ['FHP-01', 'vel', 'Fire hydrant pump']] },
  info: { all: ['Utilities', 'Cooling water for the process and condensers, compressed air, chilled water for the reactors and raw water for the plant, each machine on a wireless tri-axial sensor. Tower fans turn slower on screen when in alarm.',
    [['CWP-03', 'vel', 'CWP-03 vibration'], ['CTF-02', 'vel', 'CTF-02 vibration'], ['AC-02', 'temp', 'AC-02 temperature'], ['CH-01', 'vel', 'CH-01'], ['CH-02', 'vel', 'CH-02'], ['RWP-01', 'vel', 'Raw water pump']]] },
  flows: [['Cooling water', 'water'], ['Return water', 'hot'], ['Chilled water', 'chw'], ['Compressed air', 'air']],
  watch: { all: 'A tower fan with 1× vibration rising is out of balance (blade pitch or deposits); a pump with bearing temperature and envelope rising together needs grease or a bearing before it seizes.' },
};

/* ================= process ================= */
const BLS = [['BL-01', 0], ['BL-02', 4], ['BL-03', 8], ['BL-04', 12]];
const MXS = [['MX-01', 22, 'VP-01'], ['MX-02', 30, 'VP-02']];
const EXS = [['EX-01', 'GB-EX1', -6], ['EX-02', 'GB-EX2', -11]];
function sceneProc(F, L) {
  floorQuad(F, -6, -16, 62, 18, 'proc');
  /* blower house */
  shed(F, L, { x0: -3, y0: 4, x1: 15, y1: 11, h: 5, ridge: 0.4, bay: 4.5, u: 'bl' });
  BLS.forEach(([id, x]) => { box(F, { c: [x, 7.5, 0], s: [2.6, 1.8, 1.7], col: [92, 120, 150], a: id, u: 'bl' }); motor(F, L, { at: [x - 0.6, 9.2, 0.9], ax: [0, 1, 0], len: 1.2, r: 0.45, a: id, u: 'bl' }); cyl(F, [x, 7.5, 1.7], [x, 7.5, 3.4], 0.45, { col: C.steel, a: id, u: 'bl' }, 10); });
  pipe(L, [[0, 7.5, 3.4], [12, 7.5, 3.4], [18, 7.5, 3.4], [18, 0, 6], [32, 0, 6]], { u: 'bl', flow: 'air', w: 0.4, col: [176, 182, 188] });
  /* reactor bay */
  platform(F, L, { x0: 18, y0: -4, x1: 34, y1: 4, z: 3.5, u: 'rx' });
  MXS.forEach(([id, x, vp]) => { reactor(F, L, { at: [x, 0, 3.5], r: 2.0, h: 3.6, a: id, u: 'rx', heat: () => 140 }); pump(F, L, { at: [x - 1, 6, 0], a: vp, u: 'rx', s: 1.3, col: C.teal });
    pipe(L, [[x + 0.8, 0.6, 9.2], [x + 0.8, 6, 9.2], [x - 0.6, 6, 1.0]], { a: vp, u: 'rx', flow: 'gas', w: 0.15 }); });
  tank(F, L, { at: [40, 0, 0], r: 2.4, h: 4.2, roof: 0, col: [200, 200, 196], a: 'MX-03', u: 'rx' }); box(F, { c: [40, 0, 4.2], s: [5.2, 0.6, 0.3], col: C.struct, a: 'MX-03', u: 'rx' });
  motor(F, L, { at: [40, 0, 4.5], ax: [0, 0, 1], len: 1.2, r: 0.4, a: 'MX-03', u: 'rx' });
  pipe(L, [[34, 0, 4.5], [37.6, 0, 3.6]], { a: 'MX-03', u: 'rx', flow: 'chem', w: 0.2 });
  /* extrusion: motor, gearbox, barrel */
  EXS.forEach(([ex, gb, y]) => { motor(F, L, { at: [0, y, 1.0], ax: [1, 0, 0], len: 2.4, r: 0.75, a: ex, u: 'ext' }); box(F, { c: [3.8, y, 0], s: [2.4, 2.0, 2.0], col: [96, 122, 150], a: gb, u: 'ext', heat: V => V.r(gb, 'temp', 60) });
    box(F, { c: [11, y, 0], s: [12, 1.3, 0.9], col: [200, 204, 208], a: ex, u: 'ext' }); cyl(F, [5, y, 1.4], [17, y, 1.4], 0.45, { col: C.steel, a: ex, u: 'ext', heat: () => 220 }, 12);
    for (let k = 0; k < 8; k++) cyl(F, [5.6 + k * 1.45, y, 1.4], [6.5 + k * 1.45, y, 1.4], 0.6, { col: [180, 110, 90], a: ex, u: 'ext' }, 10);
    lathe(F, { o: [6, y, 1.9], prof: [[0.2, 0], [0.8, 0.9], [0.8, 2.0]], cap1: true, seg: 12, col: C.white, a: ex, u: 'ext' });
    box(F, { c: [19, y, 0], s: [3, 1.4, 1.2], col: C.green, a: ex, u: 'ext' }); });
  /* ETP: aeration basin, blowers, clarifier, sludge and treated water pumps */
  box(F, { c: [36, -10, 0], s: [14, 8, 1.6], col: C.concrete, u: 'etp' }); box(F, { c: [36, -10, 1.2], s: [13.4, 7.4, 0.3], col: [120, 150, 110], u: 'etp' });
  [['AB-01', 26], ['AB-02', 28.5]].forEach(([id, x]) => { box(F, { c: [x, -15, 0], s: [2, 1.4, 1.3], col: [92, 120, 150], a: id, u: 'etp' }); motor(F, L, { at: [x, -13.6, 0.7], ax: [0, 1, 0], len: 0.8, r: 0.35, a: id, u: 'etp' });
    pipe(L, [[x, -15, 1.3], [x, -15, 2.4], [31, -15, 2.4], [31, -10, 1.6]], { a: id, u: 'etp', flow: 'air', w: 0.2, col: [176, 182, 188] }); });
  lathe(F, { o: [50, -10, 0], prof: [[4, 0], [4, 2.4]], seg: 22, cap0: true, col: C.concrete, u: 'etp', two: true }); disc50(F);
  pump(F, L, { at: [44, -15, 0], a: 'SP-01', u: 'etp', s: 1.2 }); pump(F, L, { at: [54, -15, 0], a: 'TP-01', u: 'etp', s: 1.3 });
  pipe(L, [[43, -10, 1.4], [46, -10, 1.4]], { u: 'etp', flow: 'water', w: 0.25, col: C.water }); pipe(L, [[50, -14, 0.6], [45.6, -15, 0.6]], { a: 'SP-01', u: 'etp', w: 0.2, col: [120, 100, 80] }); pipe(L, [[54, -10, 2.2], [54, -14.4, 0.7]], { a: 'TP-01', u: 'etp', flow: 'water', w: 0.22, col: C.water });
}
function disc50(F) { box(F, { c: [50, -10, 2.0], s: [7, 0.4, 0.3], col: C.struct, u: 'etp' }); cyl(F, [50, -10, 1.8], [50, -10, 1.9], 3.8, { col: [110, 160, 190], u: 'etp' }, 22); }
function dynProc(F, L, t, V, motion) {
  MXS.forEach(([id, x]) => reactorDyn(F, L, t, { at: [x, 0, 3.5], r: 2.0, h: 3.6, a: id, u: 'rx', rpm: 30, motion }));
  /* bubbles in the aeration basin with the blowers running */
  for (let k = 0; k < 18; k++) { const f = frac(k / 18 + (motion ? t * 0.15 : 0)); box(F, { c: [30 + (k * 37 % 12), -13 + (k * 13 % 6), 1.4 + f * 0.25], s: [0.25, 0.25, 0.08], col: [230, 236, 240], u: 'etp' }); }
}
function marksProc(V, t) {
  const m = [];
  BLS.forEach(([id, x]) => m.push(...stackLight([x + 1.1, 6.8, 1.7], V.st(id)))); MXS.forEach(([id, x]) => m.push(...stackLight([x + 0.4, -0.4, 10.6], V.st(id))));
  EXS.forEach(([ex, gb, y]) => m.push(...stackLight([3.8, y - 0.8, 2.0], V.st(gb)), ...stackLight([1.6, y - 0.6, 1.8], V.st(ex))));
  if (V.st('BL-04') !== 'good') m.push(dot([12, 7.5, 3.8], 'BL-04 vibration'));
  if (V.st('GB-EX1') !== 'good') m.push(dot([3.8, -6, 2.8], 'GB-EX1 gear mesh'));
  if (V.st('MX-02') !== 'good') m.push(dot([30, 0, 11.2], 'MX-02 bearing'));
  return m;
}
const procBoard = {
  title: '3D twin · process area · blowers, reactors, extruders and ETP · live', note: '3D model of the process area: four process air blowers, two jacketed reactors with agitators and vacuum pumps, the slurry mixer, two extruders with their gearboxes and the effluent treatment plant. Every motor, gearbox and pump carries a wireless vibration sensor; Cutaway shows the agitators turning.',
  build: sceneProc, dyn: dynProc, marks: marksProc, yaw: -0.55, pitch: 0.55, shadows: false, tmax: 200,
  views: { all: { label: 'Process', tgt: [24, -2, 2], dist: 82 }, bl: { label: 'Blowers', assets: ['BL-01', 'BL-02', 'BL-03', 'BL-04'] }, rx: { label: 'Reactors', assets: ['MX-01', 'MX-02', 'MX-03', 'VP-01', 'VP-02'] },
    ext: { label: 'Extruders', assets: ['EX-01', 'EX-02', 'GB-EX1', 'GB-EX2'] }, etp: { label: 'ETP', assets: ['AB-01', 'AB-02', 'SP-01', 'TP-01'], tgt: [42, -11, 1], dist: 44 } },
  tags: { bl: 'Blower house', rx: 'Reactor bay', ext: 'Extrusion', etp: 'Effluent treatment' },
  calls: { all: [['BL-04', 'vel', 'BL-04 vibration'], ['GB-EX1', 'acc', 'GB-EX1 acceleration'], ['MX-02', 'env', 'MX-02 envelope'], ['EX-01', 'temp', 'EX-01 motor'], ['AB-01', 'vel', 'Aeration blower 1']],
    bl: [['BL-01', 'vel', 'BL-01'], ['BL-02', 'vel', 'BL-02'], ['BL-03', 'vel', 'BL-03'], ['BL-04', 'vel', 'BL-04'], ['BL-04', 'temp', 'BL-04 bearing']],
    rx: [['MX-01', 'vel', 'MX-01'], ['MX-02', 'env', 'MX-02 envelope'], ['MX-02', 'temp', 'MX-02 bearing'], ['MX-03', 'vel', 'Slurry mixer'], ['VP-01', 'vel', 'VP-01'], ['VP-02', 'vel', 'VP-02']],
    ext: [['EX-01', 'vel', 'EX-01 motor'], ['GB-EX1', 'acc', 'GB-EX1 g'], ['GB-EX1', 'temp', 'GB-EX1 oil'], ['EX-02', 'vel', 'EX-02 motor'], ['GB-EX2', 'vel', 'GB-EX2']],
    etp: [['AB-01', 'vel', 'AB-01'], ['AB-02', 'vel', 'AB-02'], ['SP-01', 'vel', 'Sludge pump'], ['TP-01', 'vel', 'Treated water pump']] },
  info: { all: ['Process area', 'Blowers feed process air to the reactors; agitated reactors run under vacuum, the slurry mixer holds the batch for the extruders, and the ETP aerates and settles the effluent. Each machine is watched for imbalance, misalignment, bearing and gear faults.',
    [['BL-04', 'vel', 'BL-04 vibration'], ['GB-EX1', 'acc', 'GB-EX1 acceleration'], ['MX-02', 'env', 'MX-02 envelope'], ['MX-01', 'vel', 'MX-01'], ['EX-02', 'vel', 'EX-02 motor'], ['AB-01', 'vel', 'Aeration blower 1']]] },
  flows: [['Process air', 'air'], ['Vacuum', 'gas'], ['Slurry', 'chem'], ['Effluent', 'water']],
  watch: { all: 'High-frequency acceleration on a gearbox with sidebands round the gear mesh frequency is tooth wear: check the oil for metal and plan the gear set. An agitator bearing shows in the envelope spectrum first.' },
};

export default twinBoards({ 'twin-pdm-boiler': boilerBoard, 'twin-pdm-util': utilBoard, 'twin-pdm-proc': procBoard });
