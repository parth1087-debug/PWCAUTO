/* Cement: two 3D twins. Pyro line: raw mill, homogenising silo, 5-stage preheater with calciner, rotary kiln
   (turns live; Thermal follows the shell scanner; Cutaway shows the flame and coating), grate cooler, coal mill, AFR feed,
   ID fan, WHR and stack with the cameras. Grinding unit: clinker silo, two ball mills (Cutaway shows the media charge at the
   live fill), separators and bag filters, cement silos, rotary packers and truck loading with the bag camera. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, mkLine, frac, quad, add, place } from './twin-geo.js';
import { tank, conveyor, camera, motor } from './twin-kit.js';
import { chimney, fan, bowlMill, esp } from './twin-energy.js';
import { building, office, lawn, pad, road, treeRow, tree, parking, gate, truck, tanker, stockpile, tower, pallet, forklift } from './twin-site.js';

const KA = [9, 0, 11], KB = [66, 0, 6.4], KR = 2.3;
const kpt = s => [KA[0] + (KB[0] - KA[0]) * s, KA[1], KA[2] + (KB[2] - KA[2]) * s];
const cyclone = (F, L, { at, r = 2.2, a, u, heat }) => { lathe(F, { o: at, prof: [[0.4, -r * 2.2], [r, -0.2], [r, r * 1.3], [r * 0.5, r * 1.6]], seg: 16, cap1: true, col: [196, 190, 180], a, u, heat }); cyl(F, add(at, [0, 0, r * 1.6]), add(at, [0, 0, r * 2.2]), r * 0.4, { col: [170, 166, 160], a, u }, 10); };
const STG = [[1, 54, 330], [2, 44, 520], [3, 34, 680], [4, 24, 800], [5, 14, 880]];

/* pyro site: lawns, roads, limestone and coal stockpiles with dumpers, central control room, trees */
function sitePyro(F, L) {
  const u = 'site';
  lawn(F, { x0: -66, y0: -34, x1: 132, y1: 52, u });
  road(F, { from: [-66, -28], to: [132, -28], w: 6, u }); road(F, { from: [-60, -34], to: [-60, 52], w: 5, u }); road(F, { from: [126, -34], to: [126, 52], w: 5, u });
  pad(F, { x0: -50, y0: -24, x1: 122, y1: 44, u });
  stockpile(F, { at: [-40, 30], len: 26, w: 11, h: 6, col: [204, 198, 182], u: 'raw' });
  stockpile(F, { at: [84, 34], len: 20, w: 9, h: 5, col: [70, 70, 74], u: 'coal' });
  truck(F, { at: [-22, 40], col: [232, 160, 40], body: [[186, 180, 166], 1.6], u: 'raw' });
  office(F, { x0: 92, y0: -22, x1: 112, y1: -12, h: 7.5, u });
  parking(F, { x: 92, y: -32.5, n: 7, u }); gate(F, { at: [-56, -32], u });
  treeRow(F, { from: [-64, -32], to: [130, -32], step: 18, u }); treeRow(F, { from: [-64, 49], to: [130, 49], step: 18, u });
  [[-50, 44], [-50, -20], [116, 44], [118, 0]].forEach(at => tree(F, { at, u }));
}
function scenePyro(F, L) {
  sitePyro(F, L);
  const p = mkLine(L);
  /* raw mill and homogenising silo */
  bowlMill(F, L, { at: [-44, -16, 0], a: 'RM-01', u: 'raw' }); box(F, { c: [-44, -16, 5.4], s: [3, 3, 3], col: [150, 156, 164], a: 'RM-01', u: 'raw' });
  fan(F, L, { at: [-36, -16, 0], a: 'RMF-01', u: 'raw', s: 1.3 });
  tank(F, L, { at: [-30, 4, 0], r: 6, h: 26, roof: 1.6, col: [214, 210, 200], u: 'raw' });
  p([[-44, -16, 8.4], [-44, -16, 14], [-30, -4, 26]], 0.4, C.steel, { a: 'RM-01', u: 'raw', flow: 'product' });
  p([[-24, 4, 2], [-12, 4, 2], [-12, 4, 58], [-3, 3, 58]], 0.5, [150, 156, 164], { u: 'ph', flow: 'product' });
  box(F, { c: [-13.3, 4, 0], s: [1.6, 2.4, 60], col: [176, 182, 190], u: 'ph' }); box(F, { c: [-13.3, 4, 60], s: [2.4, 3, 1.8], col: [150, 158, 168], u: 'ph' }); // bucket elevator casing
  /* preheater tower */
  tower(F, { x0: -7.5, y0: -7.5, x1: 7.5, y1: 7.5, h: 64, floor: 10, u: 'ph' });
  box(F, { c: [-9.6, 4.5, 0], s: [3.2, 3.2, 66], col: [180, 178, 172], u: 'ph' }); box(F, { c: [-9.6, 4.5, 66], s: [3.6, 3.6, 0.6], col: [38, 92, 168], u: 'ph' });
  STG.forEach(([n, z, T]) => { const ys = n === 1 ? [-3, 3] : [0]; ys.forEach(y => cyclone(F, L, { at: [n % 2 ? -2.5 : 2.5, y, z], r: n === 1 ? 1.8 : 2.4, a: 'PH-01', u: 'ph', heat: V => n === 5 ? V.r('PH-01', 'c5_outlet_temp', T) : n === 4 ? V.r('PH-01', 'c4_cone', T) : T })); });
  for (let k = 0; k < 4; k++) p([[k % 2 ? 2.5 : -2.5, 0, STG[k + 1][1] + 4], [k % 2 ? -2.5 : 2.5, 0, STG[k][1] - 4]], 1.2, [186, 180, 170], { a: 'PH-01', u: 'ph', flow: 'gasf' });
  cyl(F, [5.5, -4.5, 10], [5.5, -4.5, 38], 2.0, { col: [190, 184, 174], a: 'PH-01', u: 'ph', heat: () => 900 }, 16);
  p([[5.5, -4.5, 9], [8.5, 0, 11]], 2.2, [186, 180, 170], { a: 'PH-01', u: 'ph', flow: 'gasf' });
  /* AFR to the calciner */
  conveyor(F, L, { from: [22, -16, 1], to: [6, -6, 22], w: 1.2, a: 'AFR-01', u: 'ph' }); box(F, { c: [24, -17, 0], s: [4, 4, 3], col: [130, 140, 120], a: 'AFR-01', u: 'ph' });
  /* gas: C1 → ID fan → WHR → bag house → stack */
  p([[-2.5, 3, 60], [-2.5, 3, 63], [-14, 14, 63], [-18, 18, 12]], 1.6, [186, 180, 170], { a: 'ID-01', u: 'ph', flow: 'gasf' });
  box(F, { c: [-20, 24, 0], s: [8, 6, 22], col: [196, 170, 140], a: 'WHR-01', u: 'whr', heat: V => V.r('WHR-01', 'steam_temp', 360) });
  fan(F, L, { at: [-20, 32, 0], rot: Math.PI / 2, a: 'ID-01', u: 'ph', s: 1.6 });
  esp(F, L, { at: [-8, 32], a: 'ID-01', u: 'ph', fields: 2 });
  chimney(F, { at: [6, 36, 0], h: 62, r: 2.2, a: 'CEMS-01', u: 'ph' }); box(F, { c: [6, 33.4, 40], s: [1.4, 1.0, 1.4], col: C.white, a: 'CEMS-01', u: 'ph' });
  /* kiln piers, tyres, drive (the shell is drawn in dyn so it turns) */
  [0.18, 0.5, 0.82].forEach(s => { const q = kpt(s); box(F, { c: [q[0], 0, 0], s: [2.4, 6, q[2] - KR - 0.8], col: C.concrete, u: 'kiln' }); });
  const g = kpt(0.62); motor(F, L, { at: [g[0], -4.4, 1.6], ax: [1, 0, 0], len: 2, r: 0.7, a: 'KL-01', u: 'kiln' }); box(F, { c: [g[0] + 2.6, -3.6, 0], s: [1.6, 1.6, 3.2], col: [90, 96, 104], a: 'KL-01', u: 'kiln' });
  /* hood, burner, kiln camera */
  box(F, { c: [KB[0] + 2.2, 0, 1.4], s: [4, 7, 9], col: [176, 168, 156], a: 'CL-01', u: 'cooler', cut: true, heat: () => 1200 });
  cyl(F, [KB[0] + 4.5, 0, 6.4], [KB[0] - 1, 0, 6.6], 0.35, { col: C.dark, a: 'CML-01', u: 'kiln' }, 10);
  camera(F, L, { p: [KB[0] + 4.4, -2.6, 9], look: [KB[0] - 14, 0, 7], a: 'KCAM-01', u: 'kiln', fov: 0.35, size: 1.4 });
  /* grate cooler with fans and clinker conveyor */
  box(F, { c: [KB[0] + 13, 0, 0], s: [18, 8, 6], col: [170, 166, 160], a: 'CL-01', u: 'cooler', cut: true, heat: V => V.r('CL-01', 'clinker_temp', 120) + 200 });
  for (let k = 0; k < 4; k++) quad(F, [[KB[0] + 4.4 + k * 4.2, -3.8, 1.6 - k * 0.2], [KB[0] + 8.4 + k * 4.2, -3.8, 1.4 - k * 0.2], [KB[0] + 8.4 + k * 4.2, 3.8, 1.4 - k * 0.2], [KB[0] + 4.4 + k * 4.2, 3.8, 1.6 - k * 0.2]], { col: [230, 130, 60], a: 'CL-01', u: 'cooler', onlyCut: true, heat: () => 1150 - k * 260 });
  for (let k = 0; k < 4; k++) fan(F, L, { at: [KB[0] + 6 + k * 4, 7, 0], rot: Math.PI, a: 'CL-01', u: 'cooler', s: 0.6, col: [120, 160, 130] });
  camera(F, L, { p: [KB[0] + 5, -4.4, 7.4], look: [KB[0] + 7, 0, 1.6], a: 'CCAM-01', u: 'cooler', fov: 0.5 });
  conveyor(F, L, { from: [KB[0] + 22, 0, 1.2], to: [KB[0] + 40, 0, 16], w: 1.4, a: 'CL-01', u: 'cooler', flow: 'product' });
  tank(F, L, { at: [KB[0] + 46, 0, 0], r: 7, h: 22, roof: 1.6, col: [200, 196, 188], u: 'cooler' });
  /* coal mill and bag filter */
  bowlMill(F, L, { at: [60, 18, 0], a: 'CML-01', u: 'coal' }); box(F, { c: [68, 18, 0], s: [5, 4, 12], col: [180, 184, 190], a: 'CML-01', u: 'coal', heat: V => V.r('CML-01', 'outlet_temp', 72) });
  tank(F, L, { at: [68, 10, 6], r: 1.6, h: 4, cone: 2, roof: 0.4, col: C.dark, u: 'coal' });
  p([[68, 10, 6], [KB[0] + 4.5, 0, 6.4]], 0.3, C.coal, { a: 'CML-01', u: 'coal', flow: 'coal' });
}
const dynPyro = (F, L, t, V, motion) => {
  const rot = motion ? t * 0.35 : 0; const sh = V.r('KL-01', 'shell_temp', 300);
  lathe(F, { o: KA, ax: [KB[0] - KA[0], 0, KB[2] - KA[2]], prof: [[KR, 0], [KR, 58]], seg: 20, rot, stripe: 3, stripeCol: [150, 140, 128], col: [170, 160, 150], a: 'KL-01', u: 'kiln', cut: true, heat: (V2, s) => 160 + (sh - 160) * Math.exp(-Math.pow((s - 0.78) / 0.22, 2)) });
  lathe(F, { o: KA, ax: [KB[0] - KA[0], 0, KB[2] - KA[2]], prof: [[KR * 0.7, 2], [KR * 0.7, 56]], seg: 16, rot, col: [120, 70, 50], a: 'KL-01', u: 'kiln', onlyCut: true, heat: (V2, s) => 700 + 700 * s });
  [0.18, 0.5, 0.82].forEach(s => { const q = kpt(s); lathe(F, { o: add(q, [-0.4, 0, 0]), ax: [1, 0, -0.07], prof: [[KR + 0.35, 0], [KR + 0.35, 0.8]], seg: 20, cap0: true, cap1: true, col: C.dark, a: 'KL-01', u: 'kiln' }); });
  const g = kpt(0.62); lathe(F, { o: add(g, [-0.5, 0, 0]), ax: [1, 0, -0.07], prof: [[KR + 0.6, 0], [KR + 0.6, 0.6]], seg: 24, cap0: true, cap1: true, rot, stripe: 2, col: [120, 110, 70], a: 'KL-01', u: 'kiln' });
};
const marksPyro = (V, t, cut, motion) => { const out = []; const fl = V.r('KCAM-01', 'flame_len', 22) / 28;
  if (cut) for (let k = 0; k < 5; k++) { const s = 1 - k * 0.07 * fl * 1.6; out.push({ p: kpt(s), kind: 'glow', r: 5 - k * 0.6, o: 0.9 }); }
  for (let k = 0; k < 5; k++) { const f = frac((motion ? t * 0.25 : 0) + k / 5); out.push({ p: [6 + f * 3, 36, 64 + f * 8], kind: 'steam', r: 1 + f * 2.5, o: 0.35 * (1 - f) }); }
  return out; };
const pyro = {
  title: '3D twin · kiln line 1 · raw mill, preheater, kiln, cooler and coal mill · live', note: '3D model from the pyro layout; values from the DCS, kiln shell scanner, cameras, CEMS and WHR. Kiln turns live; Thermal shows the shell scan.',
  build: scenePyro, dyn: dynPyro, marks: marksPyro, yaw: -0.5, pitch: 0.4, tmax: 1450, cutaway: true,
  views: { all: { label: 'Kiln line', distK: 0.85 }, ph: { label: 'Preheater', assets: ['PH-01', 'ID-01', 'CEMS-01', 'AFR-01'], distK: 1.15 }, kiln: { label: 'Kiln', assets: ['KL-01', 'KCAM-01'], distK: 1.1 }, cooler: { label: 'Cooler', assets: ['CL-01', 'CCAM-01'], distK: 1.5, yaw: -0.9 }, coal: { label: 'Coal mill', assets: ['CML-01'], distK: 1.3 }, raw: { label: 'Raw mill', assets: ['RM-01', 'RMF-01'], distK: 1.3 }, whr: { label: 'WHR', assets: ['WHR-01'], distK: 1.4 } },
  tags: { ph: 'Preheater 5-stage with calciner', kiln: 'Rotary kiln', cooler: 'Grate cooler', coal: 'Coal mill', raw: 'Raw mill', whr: 'WHR 12 MW' },
  calls: { all: [['PH-01', 'c4_draft', 'C4 draft'], ['KL-01', 'shell_temp', 'Kiln shell max'], ['KL-01', 'free_lime', 'Free lime'], ['CL-01', 'clinker_temp', 'Clinker out'], ['CML-01', 'co_ppm', 'Coal mill CO'], ['CCAM-01', 'red_river', 'Red river']],
    ph: [['PH-01', 'c4_draft', 'C4 draft'], ['PH-01', 'c4_cone', 'C4 cone temp'], ['PH-01', 'c5_outlet_temp', 'C5 outlet'], ['PH-01', 'jam_index', 'Jam index'], ['AFR-01', 'tsr', 'Thermal substitution'], ['CEMS-01', 'nox', 'Stack NOx']],
    kiln: [['KL-01', 'feed', 'Kiln feed'], ['KL-01', 'shell_temp', 'Shell max'], ['KL-01', 'burning_zone', 'Burning zone'], ['KL-01', 'torque', 'Kiln torque'], ['KCAM-01', 'flame_len', 'Flame length'], ['KCAM-01', 'coating_idx', 'Coating index']],
    cooler: [['CL-01', 'clinker_temp', 'Clinker out'], ['CL-01', 'grate_pressure', 'Grate pressure'], ['CCAM-01', 'red_river', 'Red river'], ['CCAM-01', 'inlet_build', 'Inlet build-up']],
    coal: [['CML-01', 'outlet_temp', 'Outlet temp'], ['CML-01', 'co_ppm', 'Bag filter CO'], ['CML-01', 'feed', 'Coal feed']], raw: [['RM-01', 'feed', 'Feed'], ['RM-01', 'dp', 'Mill ΔP'], ['RM-01', 'residue', 'Residue'], ['RMF-01', 'vibration', 'Fan vibration']],
    whr: [['WHR-01', 'power_mw', 'WHR power'], ['WHR-01', 'steam_temp', 'Steam temp']] },
  info: { all: ['Kiln line 1 · pyro section', 'Raw meal from the VRM and the homogenising silo goes up to the 5-stage preheater and calciner, through the rotary kiln to the grate cooler. Kiln gas goes through the WHR boiler, ID fan and bag house to the stack.',
    [['KL-01', 'feed', 'Kiln feed'], ['HB-01', 'sph', 'Specific heat'], ['KL-01', 'free_lime', 'Free lime'], ['PH-01', 'c4_draft', 'C4 draft'], ['AFR-01', 'tsr', 'Thermal substitution'], ['WHR-01', 'power_mw', 'WHR power']]],
    kiln: ['Rotary kiln', 'Thermal shows the shell scanner profile; Cutaway shows the flame and the coating. Shell above 350 °C in the burning zone means thin coating or lost refractory.', [['KL-01', 'shell_temp', 'Shell max'], ['KL-01', 'burning_zone', 'Burning zone'], ['KL-01', 'torque', 'Torque'], ['KCAM-01', 'flame_len', 'Flame length'], ['KCAM-01', 'coating_idx', 'Coating index'], ['KCAM-01', 'hot_zone', 'Hot zone']]] },
  flows: [['Raw meal and clinker', 'product'], ['Kiln gas', 'gasf'], ['Coal', 'coal']], flowNote: 'Kiln turns at the live speed',
  watch: { all: 'C4 draft rising toward -18 mbar with a falling cone temperature is a cyclone jam building. Free lime above 1.5 % with a long flame and red river at the cooler inlet points to an unstable burning zone.' },
};

/* ---------------- grinding unit ---------------- */
const MILLS = [['CM-01', 'MCH-01', -6], ['CM-02', 'MCH-02', 8]];
function siteGrind(F, L) {
  const u = 'site';
  lawn(F, { x0: -66, y0: -30, x1: 108, y1: 34, u });
  road(F, { from: [-66, -22], to: [108, -22], w: 6, u }); road(F, { from: [102, -30], to: [102, 34], w: 6, u });
  pad(F, { x0: -56, y0: -18, x1: 98, y1: 20, u });
  stockpile(F, { at: [-46, 26], len: 16, w: 7, h: 4, col: [70, 66, 64], u: 'feed' });
  office(F, { x0: 30, y0: 22, x1: 48, y1: 30, h: 7, u }); parking(F, { x: 52, y: 26, n: 6, u });
  tanker(F, { at: [70, -25], u }); tanker(F, { at: [84, -25], cab: [40, 90, 160], u });
  treeRow(F, { from: [-64, -28], to: [106, -28], step: 17, u }); treeRow(F, { from: [-64, 32], to: [26, 32], step: 15, u });
}
function sceneGrind(F, L) {
  siteGrind(F, L);
  const p = mkLine(L);
  tank(F, L, { at: [-46, 0, 0], r: 8, h: 24, roof: 1.8, col: [200, 196, 188], u: 'feed' });
  [[-30, -6, 'Clinker'], [-30, 0, 'Gypsum'], [-30, 6, 'Fly ash']].forEach(([x, y]) => tank(F, L, { at: [x, y, 8], r: 2, h: 6, cone: 3, roof: 0.3, col: [180, 184, 190], u: 'feed' }));
  conveyor(F, L, { from: [-40, 0, 2], to: [-30, 0, 18], w: 1.2, u: 'feed', flow: 'product' });
  building(F, L, { x0: -24, y0: -12, x1: 22.5, y1: 16, h: 15, u: 'mills', door: [-18, 5, 6] });
  MILLS.forEach(([id, ch, y]) => {
    [-15, 15].forEach(x => box(F, { c: [x, y, 0], s: [3, 6, 3.2], col: C.concrete, u: 'mills' }));
    box(F, { c: [-15, y, 3.2], s: [2.2, 2.4, 1.6], col: [120, 128, 140], a: id, u: 'mills', heat: V => V.r(id, 'bearing_temp', 65) });
    box(F, { c: [15, y, 3.2], s: [2.2, 2.4, 1.6], col: [120, 128, 140], a: id, u: 'mills', heat: V => V.r(id, 'bearing_temp', 65) });
    motor(F, L, { at: [19, y - 3.6, 2.2], ax: [1, 0, 0], len: 3, r: 1.1, a: id, u: 'mills' }); box(F, { c: [17.5, y - 3.6, 0], s: [2.4, 2.4, 2.2], col: [90, 96, 104], a: id, u: 'mills' });
    p([[-30, 0, 8], [-18, y, 8], [-16, y, 5]], 0.4, C.steel, { u: 'mills', flow: 'product' });
    p([[16, y, 5], [24, y, 4], [24, y, 26], [26, y + 2, 26]], 0.5, [160, 166, 174], { u: 'mills', flow: 'product' });
    cyclone(F, L, { at: [27, y + 2, 22], r: 2.4, u: 'mills' });
    box(F, { c: [34, y + 2, 10], s: [5, 4, 10], col: [180, 184, 190], u: 'mills' });
  });
  [[48, -6], [48, 8]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 5, h: 26, roof: 1.2, col: [214, 210, 202], u: 'pack' }));
  p([[27, -4, 14], [40, -4, 26], [46, -6, 26]], 0.6, [160, 166, 174], { u: 'pack', flow: 'product' }); p([[27, 10, 14], [40, 10, 26], [46, 8, 26]], 0.6, [160, 166, 174], { u: 'pack', flow: 'product' });
  building(F, L, { x0: 56, y0: -14, x1: 82, y1: 14, h: 11, u: 'pack', door: [74, 6, 5] });
  /* bagged cement on pallets, a forklift, bulk tanker loading under the silos */
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) pallet(F, { at: [70 + i * 1.6, -11.5 + j * 1.4], col: [214, 200, 170], u: 'pack' });
  forklift(F, { at: [75, -9], rot: Math.PI, u: 'pack' });
  tanker(F, { at: [49, 1], u: 'pack' });
  [['PK-01', 62, -6], ['PK-02', 62, 8]].forEach(([id, x, y]) => { tank(F, L, { at: [x, y, 6], r: 1.4, h: 3, cone: 1.4, roof: 0.3, col: C.steel, u: 'pack' }); box(F, { c: [x, y, 0], s: [3, 3, 1.2], col: C.dark, a: id, u: 'pack' }); conveyor(F, L, { from: [x + 2.6, y, 1.2], to: [80, y, 1.2], w: 1.0, a: id, u: 'pack' }); });
  [[90.5, -6], [90.5, 8]].forEach(([x, y]) => { truck(F, { at: [x, y], col: [200, 70, 60], u: 'pack' }); box(F, { c: [x + 1.5, y, 0.9], s: [6, 2.2, 0.6], col: [214, 200, 170], u: 'pack' }); });
  /* truck loading canopy and the bag camera mast */
  [[84, -12], [97, -12], [84, 14], [97, 14]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [0.5, 0.5, 7], col: [150, 158, 168], u: 'pack' }));
  quad(F, [[83.5, -12.5, 7], [97.5, -12.5, 7], [97.5, 14.5, 7.6], [83.5, 14.5, 7.6]], { col: [196, 202, 208], u: 'pack', shell: true });
  box(F, { c: [84, 1.6, 0], s: [0.3, 0.3, 8.8], col: [150, 158, 168], a: 'BCAM-01', u: 'pack' });
  camera(F, L, { p: [84, 1, 8.8], look: [88, 1, 1.2], a: 'BCAM-01', u: 'pack', fov: 0.9, size: 1.4 });
}
const dynGrind = (F, L, t, V, motion) => {
  MILLS.forEach(([id, ch, y], i) => { const rot = motion ? t * 1.6 + i : i;
    lathe(F, { o: [-14, y, 6], ax: [1, 0, 0], prof: [[1.2, -0.8], [3.0, 0], [3.0, 28], [1.2, 28.8]], seg: 22, cap0: true, cap1: true, rot, stripe: 4, stripeCol: [150, 156, 162], col: [176, 182, 190], a: id, u: 'mills', cut: true, heat: () => 105 });
    const fill = V.r(ch, 'fill', 30) / 100; const hh = 6 * fill;
    box(F, { c: [0, y, 6 - 3 + 0.1], s: [27.6, 4.6, hh + 0.3], col: [110, 114, 120], a: ch, u: 'mills', onlyCut: true, heat: () => 105 });
    lathe(F, { o: [14.4, y, 6], ax: [1, 0, 0], prof: [[3.4, 0], [3.4, 0.5]], seg: 28, cap0: true, cap1: true, rot, stripe: 2, col: [120, 110, 70], a: id, u: 'mills' }); });
  [['PK-01', 62, -6], ['PK-02', 62, 8]].forEach(([id, x, y], i) => { const r = motion ? t * 1.2 : 0; place(F, L, { at: [x, y, 1.2], rot: r + i }, f => { for (let k = 0; k < 8; k++) { const th = k * Math.PI / 4; box(f, { c: [1.6 * Math.cos(th), 1.6 * Math.sin(th), 0], s: [0.5, 0.5, 2.2], col: C.blue, a: id, u: 'pack' }); } lathe(f, { o: [0, 0, 0], prof: [[1.9, 0], [1.9, 0.3]], seg: 16, cap1: true, col: C.steel, a: id, u: 'pack' }); });
    for (let k = 0; k < 4; k++) { const xx = x + 3 + frac((motion ? t * 0.12 : 0) + k / 4) * 15; box(F, { c: [xx, y, 1.25], s: [0.8, 0.5, 0.3], col: [214, 200, 170], a: id, u: 'pack' }); } });
};
const grind = {
  title: '3D twin · grinding unit · cement mills, silos and packing · live', note: '3D model from the grinding unit layout; values from the mill DCS, the mill charge model, packer PLCs and the bag camera. Mills turn live; Cutaway shows the media charge at the live fill.',
  build: sceneGrind, dyn: dynGrind, yaw: -0.5, pitch: 0.48, tmax: 150, cutaway: true,
  views: { all: { label: 'Grinding unit', distK: 0.72 }, mills: { label: 'Cement mills', assets: ['CM-01', 'CM-02', 'MCH-01', 'MCH-02'], distK: 1.1 }, pack: { label: 'Packing', assets: ['PK-01', 'PK-02', 'BCAM-01'], distK: 1.1 } },
  tags: { mills: 'Cement mills 1 and 2', pack: 'Packing and truck loading' },
  calls: { all: [['CM-02', 'bearing_temp', 'CM-2 bearing'], ['CM-01', 'feed', 'CM-1 feed'], ['MCH-01', 'kwh_t', 'CM-1 kWh/t'], ['BCAM-01', 'bursts', 'Bag bursts'], ['PK-01', 'bags', 'Packer 1']],
    mills: [['CM-01', 'feed', 'CM-1 feed'], ['CM-01', 'blaine', 'CM-1 Blaine'], ['CM-02', 'bearing_temp', 'CM-2 bearing'], ['MCH-01', 'fill', 'CM-1 charge fill'], ['MCH-02', 'wear', 'CM-2 media wear'], ['MCH-02', 'kwh_t', 'CM-2 kWh/t']],
    pack: [['PK-01', 'bags', 'Packer 1'], ['PK-02', 'bags', 'Packer 2'], ['PK-02', 'weight_sd', 'Packer 2 weight SD'], ['BCAM-01', 'bursts', 'Bursts'], ['BCAM-01', 'spill', 'Spillage'], ['BCAM-01', 'ppe_viol', 'PPE violations']] },
  info: { all: ['Grinding unit', 'Clinker, gypsum and fly ash are dosed from the bins into two ball mills; the separators send fines to the cement silos and the rotary packers fill bags onto the truck loaders under the bag camera.',
    [['CM-01', 'feed', 'CM-1 feed'], ['CM-02', 'feed', 'CM-2 feed'], ['MCH-01', 'kwh_t', 'CM-1 kWh/t'], ['MCH-02', 'kwh_t', 'CM-2 kWh/t'], ['CM-02', 'bearing_temp', 'CM-2 bearing'], ['BCAM-01', 'bursts', 'Bag bursts']]] },
  flows: [['Clinker and cement', 'product']], flowNote: 'Mills and packers turn at the live speed',
  watch: { all: 'kWh/t rising with a falling charge fill means the media needs a top-up. A mill bearing 10 °C above its twin points to lubrication or alignment.' },
};

export default twinBoards({ 'twin-kiln': pyro, 'twin-grinding': grind });
