/* Copper smelter and refinery: the whole process in one 3D twin. Concentrate is flash smelted with oxygen from the
   VPSA plant; the matte is blown in the Peirce-Smith converters, fire-refined in the anode furnaces and cast on the
   twin wheel. Off-gas raises steam in the waste heat boiler and makes acid in the DCDA plant. Anodes go to the
   six-section cell house fed by two rectifiers; crane-borne thermal cameras scan the cells; cathodes are stripped and
   the CCR line casts and rolls 8 mm rod. Cutaway opens the furnaces at their live bath temperatures. */
import { twinBoards } from './twin3d.jsx';
import { C, add, box, cyl, lathe, quad, mkLine } from './twin-geo.js';
import { shed, tank, transformer, switchgear, conveyor, cabinet, camera } from './twin-kit.js';
import { structure } from './twin-energy.js';
import { pipe, column, hx, hut, floorQuad } from './twin-process.js';

const SECS = ['SEC-A', 'SEC-B', 'SEC-C', 'SEC-D', 'SEC-E', 'SEC-F']; const SY = [-13, -8, -3, 3, 8, 13]; const HX0 = -16, HX1 = 36;
const PSC = [['PSC-01', -86], ['PSC-02', -78], ['PSC-03', -70]], AF = [['AF-01', -58], ['AF-02', -51]], CW = [-40, 22];
const CRANES = [['THC-01', 0, 'SEC-A', 'SEC-B'], ['THC-02', 1, 'SEC-C', 'SEC-D'], ['THC-03', 2, 'SEC-E', 'SEC-F']];
const craneX = (k, t, motion) => HX0 + 8 + k * 16 + (motion ? 6 * Math.sin(t * 0.12 + k * 2) : 0);

/** Flash smelting furnace: reaction shaft, settler, uptake into the waste heat boiler. */
function flashFurnace(F, L, { at, a, whb, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 0], s: [26, 9, 5.5], col: [150, 120, 100], a, u, cut: true, heat: V => V.r(a, 'slag_temp', 1270) });
  quad(F, [[x - 12.6, y - 4.2, 2.2], [x + 12.6, y - 4.2, 2.2], [x + 12.6, y + 4.2, 2.2], [x - 12.6, y + 4.2, 2.2]], { col: [240, 140, 50], a, u, onlyCut: true, heat: V => V.r(a, 'slag_temp', 1270) });
  lathe(F, { o: [x - 8, y, 5.5], prof: [[3.6, 0], [3.6, 10], [1.4, 11.5], [0.6, 12.4]], seg: 18, cap1: true, col: [160, 130, 110], a, u, cut: true, heat: V => V.r(a, 'slag_temp', 1270) + 60 });
  box(F, { c: [x - 8, y, 18], s: [3, 3, 2.4], col: C.dark, a, u }); /* concentrate burner and feed */
  conveyor(F, L, { from: [x - 26, y, 2], to: [x - 9.5, y, 19.5], w: 1.2, a, u, flow: 'ore' });
  box(F, { c: [x + 10, y, 5.5], s: [5, 6, 11], col: [160, 130, 110], a, u, cut: true, heat: () => 1250 });
  box(F, { c: [x + 21, y, 0], s: [10, 8, 20], col: [190, 186, 180], a: whb, u, cut: true, heat: V => 200 + V.r(whb, 'drum_p', 58) * 4 });
  box(F, { c: [x + 12.5, y, 13], s: [6, 4, 3.5], col: [160, 130, 110], a, u }); /* uptake to boiler */
  lathe(F, { o: [x + 21, y + 1, 21], ax: [1, 0, 0], prof: [[0.2, -2.4], [1.1, -2], [1.1, 2], [0.2, 2.4]], seg: 12, cap0: true, cap1: true, col: [200, 204, 208], a: whb, u });
  box(F, { c: [x + 32, y, 0], s: [9, 9, 10], col: [176, 182, 188], a: whb, u }); /* ESP */
  [-6, 0, 6].forEach(dx => box(F, { c: [x + dx, y - 5.6, 0], s: [1.2, 2, 1.0], col: [220, 120, 50], a, u })); /* tap holes and launders */
}
/** Peirce-Smith converter: horizontal barrel on riding rings, mouth hood above. */
function converter(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y - 5, 3.2], ax: [0, 1, 0], prof: [[1.4, -0.4], [2.6, 0], [2.6, 10], [1.4, 10.4]], seg: 18, cap0: true, cap1: true, col: [120, 118, 116], a, u, cut: true, heat: V => V.r(a, 'bath', 1210) });
  [-3.6, 3.6].forEach(dy => { lathe(F, { o: [x, y + dy - 0.3, 3.2], ax: [0, 1, 0], prof: [[2.9, 0], [2.9, 0.6]], seg: 18, cap0: true, cap1: true, col: C.dark, a, u }); box(F, { c: [x, y + dy, 0], s: [4, 1.2, 1.0], col: C.concrete, a, u }); });
  box(F, { c: [x, y, 6.2], s: [4.5, 4.5, 3], col: [176, 180, 186], a, u });
  pipe(L, [[x, y, 9.2], [x, y, 12], [x + 4, y - 8, 12]], { a, u, w: 0.9, col: [176, 180, 186], flow: 'gasf' });
  box(F, { c: [x - 3, y + 6, 0], s: [1.4, 1.4, 2], col: C.blue, a, u }); /* tilt drive */
}
/** Rotary anode furnace. */
function anodeFurnace(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y - 5, 2.8], ax: [0, 1, 0], prof: [[1.2, -0.3], [2.2, 0], [2.2, 10], [1.2, 10.3]], seg: 18, cap0: true, cap1: true, col: [128, 120, 114], a, u, cut: true, heat: V => V.r(a, 'temp', 1190) });
  [-3, 3].forEach(dy => box(F, { c: [x, y + dy, 0], s: [3.4, 1.2, 0.8], col: C.concrete, a, u }));
  cyl(F, [x, y + 5.5, 2.8], [x, y + 7, 2.8], 0.5, { col: C.orange, a, u }, 10); /* burner */
}
/** Twin anode casting wheel: rotating table of moulds, take-off and anode stacks. */
function castWheel(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y, 0], prof: [[6.4, 0], [6.4, 1.2]], seg: 28, cap1: true, col: [130, 130, 128], a, u });
  box(F, { c: [x - 8, y, 0], s: [2.2, 2.2, 3.2], col: [200, 120, 60], a, u }); /* ladle and tundish */
  box(F, { c: [x + 8, y, 0], s: [3, 3, 2.4], col: C.blue, a, u }); /* take-off and weigher */
  [[x + 8, y - 4], [x + 8, y + 4]].forEach(p => box(F, { c: [...p, 0], s: [1.2, 1.4, 1.6], col: C.copper, a, u }));
}
const wheelDyn = (F, t, { at, a, u, motion, rate }) => { const th = motion ? t * rate / 60 * Math.PI * 2 / 28 : 0;
  for (let k = 0; k < 14; k++) { const ang = th + k / 14 * Math.PI * 2; const p = [at[0] + 4.8 * Math.cos(ang), at[1] + 4.8 * Math.sin(ang), 1.22];
    box(F, { c: p, s: [1.2, 1.4, 0.12], rot: ang, col: k % 3 ? C.copper : [230, 130, 60], a, u }); } };
/** DCDA acid plant: converter, absorbing towers, stack and storage. */
function acidPlant(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y, 0], prof: [[4.4, 0], [4.4, 16], [2, 18], [0.6, 18.6]], seg: 18, cap1: true, col: [190, 196, 204], a, u, cut: true, heat: V => V.r(a, 'bed1', 425) });
  [3, 7, 11, 15].forEach((z, k) => lathe(F, { o: [x, y, z - 2], prof: [[4.2, 0], [4.2, 0.8]], seg: 14, cap0: true, cap1: true, col: [150, 120, 80], a, u, onlyCut: true, heat: V => V.r(a, 'bed1', 425) - k * 40 }));
  column(F, L, { at: [x + 9, y - 3, 0], r: 2, h: 14, a, u, trays: 4, cond: false, col: [220, 220, 210], heat: () => 80 });
  column(F, L, { at: [x + 9, y + 4, 0], r: 2, h: 14, a, u, trays: 4, cond: false, col: [220, 220, 210], heat: () => 80 });
  lathe(F, { o: [x + 16, y, 0], prof: [[1.5, 0], [1.2, 46], [1.1, 46.4]], seg: 14, col: [186, 182, 176], a, u, heat: () => 70 });
  [0, 1, 2].forEach(k => tank(F, L, { at: [x - 8, y - 6 + k * 6, 0], r: 2.4, h: 6, roof: 0.4, col: [200, 170, 120], a, u }));
  [-1, 1].forEach(s => hx(F, L, { at: [x + 2, y + s * 7, 0], len: 6, r: 0.9, a, u }));
}
/** Cell section: a row of 40 cells with anode tops, busbar and the walkway. */
function cellRow(F, L, { y, a, u }) {
  box(F, { c: [(HX0 + HX1) / 2, y, 0], s: [HX1 - HX0, 3.2, 1.6], col: [96, 110, 100], a, u });
  box(F, { c: [(HX0 + HX1) / 2, y, 1.6], s: [HX1 - HX0 - 0.4, 2.8, 0.18], col: [70, 120, 120], a, u, bias: 0.05 });
  const ln = mkLine(L);
  for (let k = 0; k <= 40; k++) { const x = HX0 + k * (HX1 - HX0) / 40; ln([[x, y - 1.6, 1.62], [x, y + 1.6, 1.62]], 0.08, [60, 66, 62], { a, u }); }
  ln([[HX0, y - 1.75, 1.75], [HX1, y - 1.75, 1.75]], 0.22, C.copper, { a, u, flow: 'power' });
  for (let k = 0; k < 40; k += 2) { const x = HX0 + (k + 0.5) * (HX1 - HX0) / 40; ln([[x, y - 1.2, 1.95], [x, y + 1.2, 1.95]], 0.12, C.copper, { a, u }); }
}
/** CCR line: shaft furnace, holding furnace, casting wheel, rolling mill and coiler. */
function ccr(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y, 0], prof: [[2.2, 0], [2.2, 14], [1.6, 15]], seg: 16, cap1: true, col: [150, 140, 130], a, u, cut: true, heat: () => 1150 });
  conveyor(F, L, { from: [x - 9, y, 0.6], to: [x - 1.5, y, 13], w: 1.4, a, u, flow: 'product' });
  box(F, { c: [x + 5, y, 0], s: [5, 4, 3], col: [150, 130, 120], a, u, cut: true, heat: () => 1120 });
  lathe(F, { o: [x + 10, y - 0.6, 2.6], ax: [0, 1, 0], prof: [[2.2, 0], [2.2, 1.2]], seg: 20, cap0: true, cap1: true, col: [170, 120, 80], a, u });
  for (let k = 0; k < 8; k++) box(F, { c: [x + 15 + k * 2.2, y, 0], s: [1.4, 2.6, 2.4 - k * 0.08], col: k % 2 ? C.blue : [96, 120, 160], a, u });
  pipe(L, [[x + 12, y, 1.4], [x + 33, y, 1.4]], { a, u, w: 0.3, col: C.copper, flow: 'melt' });
  box(F, { c: [x + 35, y, 0], s: [3.4, 3.4, 2.6], col: [130, 140, 150], a, u });
  lathe(F, { o: [x + 35, y + 4, 0], prof: [[1.4, 0], [1.4, 1.6], [0.5, 1.6]], seg: 18, cap1: true, col: C.copper, a, u });
}
function scene(F, L) {
  floorQuad(F, -118, -44, 120, 40, 'site');
  /* smelter */
  flashFurnace(F, L, { at: [-92, 0], a: 'FSF-01', whb: 'WHB-01', u: 'smelt' });
  structure(F, L, { x0: -106, y0: -6, x1: -78, y1: 6, h: 24, floor: 8, u: 'smelt', a: 'FSF-01' });
  tank(F, L, { at: [-104, -22, 0], r: 2.4, h: 14, roof: 0.6, col: C.white, a: 'OXY-01', u: 'smelt' }); tank(F, L, { at: [-98, -22, 0], r: 2.4, h: 14, roof: 0.6, col: C.white, a: 'OXY-01', u: 'smelt' });
  box(F, { c: [-90, -22, 0], s: [6, 4, 3.5], col: C.blue, a: 'OXY-01', u: 'smelt' }); tank(F, L, { at: [-84, -22, 0], r: 1.8, h: 8, roof: 0.8, col: [190, 210, 230], a: 'OXY-01', u: 'smelt' });
  pipe(L, [[-84, -20, 6], [-84, -8, 6], [-100, -8, 18], [-100, 0, 18]], { a: 'OXY-01', u: 'smelt', w: 0.3, col: [190, 210, 230], flow: 'air' });
  /* converting, anode furnaces, casting */
  shed(F, L, { x0: -94, y0: 12, x1: -32, y1: 32, h: 16, bay: 8, u: 'conv', crane: true });
  PSC.forEach(([id, x]) => converter(F, L, { at: [x, 22], a: id, u: 'conv' }));
  AF.forEach(([id, x]) => anodeFurnace(F, L, { at: [x, 22], a: id, u: 'anode' }));
  castWheel(F, L, { at: CW, a: 'CW-01', u: 'anode' });
  pipe(L, [[-82, 14, 12], [-82, 8, 12], [-60, 8, 12], [-60, -10, 12]], { a: 'PSC-01', u: 'conv', w: 1.0, col: [176, 180, 186], flow: 'gasf' });
  /* acid plant */
  acidPlant(F, L, { at: [-56, -26], a: 'ACP-01', u: 'acid' });
  pipe(L, [[-55, 0, 6], [-55, -14, 6], [-56, -21, 10]], { a: 'WHB-01', u: 'smelt', w: 1.2, col: [176, 180, 186], flow: 'gasf' });
  /* refinery: rectifiers, electrolyte, cell house */
  [['RECT-01', -12], ['RECT-02', 12]].forEach(([id, y]) => { transformer(F, L, { at: [-34, y, 0], a: id, u: 'dc', s: 1.4 }); [0, 1, 2].forEach(k => cabinet(F, { at: [-27, y - 2 + k * 2, 0], s: [1.8, 1.6, 2.6], col: [190, 196, 200], a: id, u: 'dc' })); });
  pipe(L, [[-26, -12, 3], [HX0 - 1, -12, 3], [HX0 - 1, -13, 1.8]], { a: 'RECT-01', u: 'dc', w: 0.5, col: C.copper, flow: 'power' }); pipe(L, [[-26, 12, 3], [HX0 - 1, 12, 3], [HX0 - 1, 13, 1.8]], { a: 'RECT-02', u: 'dc', w: 0.5, col: C.copper, flow: 'power' });
  [0, 1, 2, 3].forEach(k => tank(F, L, { at: [-30 + (k % 2) * 5, -2 + (k > 1 ? 4 : 0) - 2, 0], r: 1.8, h: 4, roof: 0.2, col: [120, 170, 190], a: 'ELC-01', u: 'cells' }));
  hx(F, L, { at: [-22, 6, 0], len: 4, r: 0.6, a: 'ELC-01', u: 'cells' });
  pipe(L, [[-22, 0, 2], [HX0, 0, 2], [HX1, 0, 2]], { a: 'ELC-01', u: 'cells', w: 0.25, col: [120, 170, 190], flow: 'chw' });
  shed(F, L, { x0: HX0 - 2, y0: -17, x1: HX1 + 2, y1: 17, h: 14, bay: 6.5, u: 'cells' });
  [-16.2, 16.2].forEach(y => mkLine(L)([[HX0 - 2, y, 11.5], [HX1 + 2, y, 11.5]], 0.4, C.yellow, { u: 'cells', frame: true }));
  SECS.forEach((id, k) => cellRow(F, L, { y: SY[k], a: id, u: 'cells' }));
  /* cathode handling and CCR */
  box(F, { c: [46, -6, 0], s: [8, 5, 4], col: [214, 218, 222], a: 'CSM-01', u: 'strip' });
  conveyor(F, L, { from: [HX1 + 2, -6, 1], to: [42, -6, 1.2], w: 1.4, a: 'CSM-01', u: 'strip', flow: 'product' });
  [0, 1, 2].forEach(k => box(F, { c: [52 + k * 2.4, -10, 0], s: [1.6, 1.4, 1.2 + k * 0.2], col: C.copper, a: 'CSM-01', u: 'strip' }));
  ccr(F, L, { at: [68, 18], a: 'ROD-01', u: 'rod' });
  conveyor(F, L, { from: [56, -6, 1.2], to: [59, 18, 0.6], w: 1.2, a: 'CSM-01', u: 'strip', flow: 'product' });
  transformer(F, L, { at: [-110, 30, 0], a: 'GRID-01', u: 'grid', s: 1.6 }); switchgear(F, L, { at: [-100, 30, 0], n: 6, a: 'GRID-01', u: 'grid' });
  hut(F, L, { at: [20, 32, 0], s: [14, 7, 4.5], u: 'site' });
}
function dyn(F, L, t, V, motion) {
  wheelDyn(F, t, { at: CW, a: 'CW-01', u: 'anode', motion, rate: V.r('CW-01', 'rate', 80) });
  /* cranes with thermal cameras travel along the hall */
  CRANES.forEach(([id, k]) => { const x = craneX(k, t, motion);
    box(F, { c: [x, 0, 11.2], s: [1.4, 33, 1.0], col: [214, 180, 70], a: id, u: 'cells' });
    box(F, { c: [x, SY[k * 2] + 2.5, 9.6], s: [2, 2, 1.4], col: C.dark, a: id, u: 'cells' });
    camera(F, L, { p: [x, SY[k * 2] + 2.5, 9.4], look: [x, SY[k * 2] + 2.5, 1.6], a: id, u: 'cells', fov: 0.9, aspect: 1.4, size: 0.8 }); });
}
function marks(V, t, cut, motion) {
  const out = [];
  if (!cut) SECS.forEach((id, k) => { const n = Math.min(10, Math.round(V.r(id, 'shorts', 2))); const hot = V.st(id) === 'bad';
    for (let j = 0; j < n; j++) { const cell = (j * 7 + k * 11 + 3) % 40; out.push({ p: [HX0 + (cell + 0.5) * (HX1 - HX0) / 40, SY[k], 2.1], kind: 'dot', r: 4, col: hot ? [229, 72, 77] : [245, 165, 36], a: id }); } });
  if (cut) { out.push({ p: [-100, 0, 9], kind: 'glow', r: 9, o: 0.85 }); PSC.forEach(([, x]) => out.push({ p: [x, 22, 3.2], kind: 'glow', r: 5, o: 0.8 })); }
  else out.push({ p: [-40, -26, 48], kind: 'steam', r: 1.4, o: 0.25 }, { p: [-71, 1, 22], kind: 'steam', r: 1.2 + 0.3 * Math.sin(t), o: 0.3 });
  return out;
}
const board = {
  title: '3D twin · copper smelter and refinery · concentrate to rod · live', note: '3D model of the complex from the plot plan (pipe and gas routes simplified); values from the DCS, the rectifiers, the crane thermal cameras and the CCR PLC. Dots on the cells are the shorts the thermal cameras see now; the cranes travel the hall and the casting wheel turns at its anode rate.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.55, tmax: 1300, shadows: false,
  views: {
    all: { label: 'Complex', tgt: [-10, 0, 6], dist: 190 },
    smelt: { label: 'Smelter', assets: ['FSF-01', 'WHB-01', 'OXY-01'], distK: 0.95 },
    conv: { label: 'PSC', assets: ['PSC-01', 'PSC-02', 'PSC-03'], distK: 1.5, pitch: 0.6, yaw: 2.7 },
    anode: { label: 'Anodes', assets: ['AF-01', 'AF-02', 'CW-01'], distK: 1.6, pitch: 0.65, yaw: 2.7 },
    acid: { label: 'Acid', assets: ['ACP-01'], distK: 1.2 },
    cells: { label: 'Cells', assets: SECS, distK: 1.0, pitch: 0.75 },
    dc: { label: 'DC', assets: ['RECT-01', 'RECT-02', 'ELC-01'], distK: 1.3 },
    strip: { label: 'Stripping', assets: ['CSM-01'], distK: 1.8 },
    rod: { label: 'CCR', assets: ['ROD-01'], distK: 1.1 },
  },
  tags: { smelt: 'Flash smelting', conv: 'Converter aisle', acid: 'Acid plant', cells: 'Cell house · 240 cells', rod: 'CCR rod line' },
  calls: {
    all: [['SEC-C', 'shorts', 'Section C shorts'], ['FSF-01', 'matte_grade', 'Matte grade'], ['PSC-02', 'shell', 'PSC-02 shell'], ['ACP-01', 'stack', 'Acid stack SO₂'], ['CW-01', 'wt_dev', 'Anode weight dev'], ['ROD-01', 'o_ppm', 'Rod oxygen']],
    smelt: [['FSF-01', 'feed', 'Concentrate feed'], ['FSF-01', 'matte_grade', 'Matte grade'], ['FSF-01', 'slag_temp', 'Slag temperature'], ['FSF-01', 'slag_cu', 'Cu in slag'], ['WHB-01', 'steam', 'Boiler steam'], ['OXY-01', 'purity', 'O₂ purity']],
    conv: [['PSC-01', 'bath', 'PSC-01 bath'], ['PSC-02', 'bath', 'PSC-02 bath'], ['PSC-02', 'shell', 'PSC-02 shell'], ['PSC-02', 'blow', 'PSC-02 blowing'], ['PSC-01', 'so2', 'PSC-01 SO₂'], ['PSC-03', 'bath', 'PSC-03 bath']],
    anode: [['AF-01', 'temp', 'AF-01 bath'], ['AF-01', 'o_ppm', 'AF-01 oxygen'], ['AF-02', 's_ppm', 'AF-02 sulphur'], ['CW-01', 'rate', 'Casting rate'], ['CW-01', 'wt_dev', 'Weight deviation'], ['CW-01', 'mould_temp', 'Mould temperature']],
    acid: [['ACP-01', 'conv', 'Conversion'], ['ACP-01', 'stack', 'Stack SO₂'], ['ACP-01', 'bed1', 'Bed 1 inlet'], ['ACP-01', 'acid', 'Acid strength'], ['ACP-01', 'make', 'Acid make']],
    cells: [['SEC-C', 'shorts', 'C shorts'], ['SEC-C', 'hot_max', 'C hottest cell'], ['SEC-C', 'ce', 'C current efficiency'], ['SEC-A', 'ce', 'A current efficiency'], ['THC-02', 'hot', 'Crane 2 hot cells'], ['SEC-F', 'cell_v', 'F cell voltage']],
    dc: [['RECT-01', 'amps', 'Rectifier 1 current'], ['RECT-01', 'oil', 'Rectifier 1 oil'], ['RECT-02', 'amps', 'Rectifier 2 current'], ['ELC-01', 'cu', 'Electrolyte Cu'], ['ELC-01', 'thio', 'Thiourea'], ['ELC-01', 'flow', 'Cell flow']],
    strip: [['CSM-01', 'rate', 'Stripping rate'], ['CSM-01', 'reject', 'Rejects'], ['CSM-01', 'weight', 'Cathode weight']],
    rod: [['ROD-01', 'speed', 'Rod rate'], ['ROD-01', 'o_ppm', 'Oxygen'], ['ROD-01', 'cond', 'Conductivity'], ['ROD-01', 'surface', 'Surface defects']],
  },
  info: { all: ['Copper complex · concentrate to rod', 'Concentrate is flash smelted to matte, blown to blister in the Peirce-Smith converters, fire-refined and cast to anodes. The anodes are electro-refined in 240 cells; cathodes are stripped and cast and rolled into 8 mm rod. SO₂ goes to the acid plant.',
    [['FSF-01', 'feed', 'Concentrate feed'], ['FSF-01', 'matte_grade', 'Matte grade'], ['ACP-01', 'conv', 'Acid plant conversion'], ['SEC-C', 'ce', 'Section C efficiency'], ['RECT-01', 'amps', 'Cell current'], ['ROD-01', 'cond', 'Rod conductivity']]] },
  flows: [['Concentrate', 'ore'], ['Off-gas and SO₂', 'gasf'], ['DC current', 'power'], ['Electrolyte', 'chw']],
  watch: { all: 'Shorts clustering in one section with thiourea low and cell voltage falling are nodules from the additive, not anode alignment. A converter shell hot spot over 300 °C on the scanner at the tuyere line means refractory loss: move blowing to the standby converter.' },
};
export default twinBoards({ 'twin-complex': board });
