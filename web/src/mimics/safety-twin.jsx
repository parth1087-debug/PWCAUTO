/* Safety vision: the whole plant in 3D with every camera and its field of view. Zones are tinted by their live state,
   people walk in each zone in proportion to the live occupancy, the forklift runs its aisle and the EOT crane travels. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac } from './twin-geo.js';
import { shed, press, camera, transformer, tank } from './twin-kit.js';

const ZN = { 'ZN-PRESS': [-42, 0, -2, 24], 'ZN-FAB': [2, 0, 40, 24], 'ZN-STORES': [-42, -32, -12, -8], 'ZN-GATE': [6, -46, 34, -32], 'ZN-YARD': [44, -14, 64, 14] };
const CAMS = [
  ['CAM-PS-01', [-30, 1, 7], [-30, 11, 0], 'press'], ['CAM-PS-02', [-4, 4, 7], [-6, 13, 0], 'press'], ['CAM-PS-03', [-22, 23, 7], [-20, 5, 0], 'press'],
  ['CAM-FB-01', [10, 1, 7], [12, 11, 0], 'fab'], ['CAM-FB-02', [32, 1, 7], [31, 11, 0], 'fab'], ['CAM-FB-03', [20, 23, 11], [20, 12, 8.5], 'fab'],
  ['CAM-ST-01', [-27, -9, 6], [-27, -24, 0], 'stores'], ['CAM-ST-02', [-2, -20, 4.5], [-4, -27, 0], 'stores'],
  ['CAM-GT-01', [13, -33, 5], [14, -40, 0], 'gate'], ['CAM-GT-02', [30, -33, 5], [28, -42, 0], 'gate'],
  ['CAM-PM-01', [-20, 37, 6], [-20, 29, 0], 'perim'], ['CAM-PM-02', [66, 0, 6], [54, 0, 0], 'perim'],
];
const person = (F, x, y, col, a, u) => { cyl(F, [x, y, 0], [x, y, 1.15], 0.22, { col: [60, 70, 90], a, u }, 6); cyl(F, [x, y, 1.15], [x, y, 1.55], 0.24, { col, a, u }, 6); lathe(F, { o: [x, y, 1.55], prof: [[0.18, 0], [0.2, 0.12], [0.1, 0.3]], seg: 6, cap1: true, col: [230, 190, 60], a, u }); };

function scene(F, L) {
  const ln = mkLine(L);
  ln([[-50, -50, 0], [70, -50, 0], [70, 40, 0], [-50, 40, 0], [-50, -50, 0]].map(p => [p[0], p[1], 2.2]), 0.12, [150, 156, 162], { u: 'perim' });
  for (let x = -50; x <= 70; x += 6) [-50, 40].forEach(y => ln([[x, y, 0], [x, y, 2.2]], 0.1, [150, 156, 162], { u: 'perim' }));
  for (let y = -50; y <= 40; y += 6) [-50, 70].forEach(x => ln([[x, y, 0], [x, y, 2.2]], 0.1, [150, 156, 162], { u: 'perim' }));
  /* press shop */
  shed(F, L, { x0: -42, y0: 0, x1: -2, y1: 24, h: 10, ridge: 1.4, bay: 8, u: 'press', crane: true });
  [-34, -26, -18, -10].forEach((x, i) => press(F, L, { at: [x, 13, 0], a: i === 3 ? 'CAM-PS-02' : 'ZN-PRESS', u: 'press', h: 6, col: [70, 120, 150], feeder: false }));
  [[-8, 9], [-2.5, 9], [-2.5, 17], [-8, 17]].reduce((a, b) => { ln([[a[0], a[1], 1.8], [b[0], b[1], 1.8]], 0.1, C.yellow, { a: 'CAM-PS-02', u: 'press' }); return b; }, [-8, 17]);
  box(F, { c: [-5, 13, 0], s: [1.2, 1.2, 1.0], col: C.orange, a: 'CAM-PS-02', u: 'press' });
  /* fabrication bay */
  shed(F, L, { x0: 2, y0: 0, x1: 40, y1: 24, h: 12, ridge: 1.4, bay: 9.5, u: 'fab', crane: true });
  [8, 14, 20].forEach(x => { box(F, { c: [x, 10, 0], s: [4.6, 4, 0.1], col: [90, 96, 104], a: 'ZN-FAB', u: 'fab' }); ln([[x - 2.3, 8, 2.2], [x + 2.3, 8, 2.2]], 0.05, [200, 120, 60], { a: 'ZN-FAB', u: 'fab' }); box(F, { c: [x, 12, 0], s: [1.4, 0.8, 1.0], col: C.blue, a: 'ZN-FAB', u: 'fab' }); });
  [28, 33].forEach(x => box(F, { c: [x, 12, 0], s: [2.6, 1.4, 1.1], col: [120, 128, 140], a: 'ZN-FAB', u: 'fab' }));
  /* stores and paint store */
  shed(F, L, { x0: -42, y0: -32, x1: -12, y1: -8, h: 9, ridge: 1, bay: 7.5, u: 'stores' });
  [-38, -32, -22, -16].forEach(x => box(F, { c: [x, -20, 0], s: [3, 18, 5.5], col: [200, 130, 70], a: 'ZN-STORES', u: 'stores' }));
  box(F, { c: [-4, -27, 0], s: [7, 6, 3.6], col: [200, 190, 170], a: 'CAM-ST-02', u: 'stores' }); [-6, -4, -2].forEach(x => tank(F, L, { at: [x, -23, 0], r: 0.4, h: 0.9, roof: 0, col: C.red, u: 'stores' }));
  /* gate complex */
  box(F, { c: [12, -40, 0], s: [8, 6, 3.6], col: [214, 210, 196], a: 'ZN-GATE', u: 'gate' });
  for (let k = 0; k < 4; k++) box(F, { c: [16.5, -37.5 - k * 1.2, 0], s: [0.3, 0.8, 1.0], col: C.steel, a: 'CAM-GT-01', u: 'gate' });
  ln([[24, -44, 1.0], [32, -44, 1.0]], 0.16, C.red, { a: 'CAM-GT-02', u: 'gate' }); box(F, { c: [24, -44, 0], s: [0.6, 0.6, 1.2], col: C.yellow, a: 'CAM-GT-02', u: 'gate' });
  box(F, { c: [28, -41, 0.5], s: [3, 8, 2.8], col: [80, 110, 150], a: 'CAM-GT-02', u: 'gate' }); box(F, { c: [28, -36.4, 0.5], s: [2.8, 2.2, 2.4], col: [200, 70, 60], a: 'CAM-GT-02', u: 'gate' });
  /* transformer yard and scrap yard */
  [-24, -16].forEach(x => transformer(F, L, { at: [x, 31, 0], u: 'perim', s: 1.2 }));
  [[50, -6, 2.4], [56, 4, 3], [52, 8, 1.8]].forEach(([x, y, h], i) => { quad(F, [[x - 4, y - 3, 0], [x + 4, y - 3, 0], [x, y, h]], { col: i % 2 ? C.rust : [120, 110, 100], a: 'ZN-YARD', u: 'yard' }); quad(F, [[x + 4, y + 3, 0], [x - 4, y + 3, 0], [x, y, h]], { col: [110, 96, 84], a: 'ZN-YARD', u: 'yard' }); quad(F, [[x - 4, y + 3, 0], [x - 4, y - 3, 0], [x, y, h]], { col: [128, 110, 96], a: 'ZN-YARD', u: 'yard' }); quad(F, [[x + 4, y - 3, 0], [x + 4, y + 3, 0], [x, y, h]], { col: [128, 110, 96], a: 'ZN-YARD', u: 'yard' }); });
  /* security control room */
  box(F, { c: [46, -34, 0], s: [10, 7, 4], col: [214, 214, 206], u: 'ctrl', cut: true });
  for (let k = 0; k < 3; k++) box(F, { c: [43 + k * 1.2, -34, 0], s: [0.9, 1.1, 2.4], col: C.dark, a: k ? 'NVR-01' : 'EDGE-01', u: 'ctrl', onlyCut: true });
  box(F, { c: [49, -35.5, 0], s: [3.4, 1.0, 0.9], col: [150, 150, 150], u: 'ctrl', onlyCut: true }); quad(F, [[47.5, -35, 1.0], [50.5, -35, 1.0], [50.5, -35, 2.4], [47.5, -35, 2.4]], { col: [40, 70, 110], u: 'ctrl', onlyCut: true, two: true });
  box(F, { c: [46, -34, 4], s: [1.2, 1.2, 0.4], col: C.dark, a: 'EDGE-01', u: 'ctrl' }); box(F, { c: [43, -34, 4], s: [0.6, 0.6, 0.3], col: C.dark, a: 'NVR-01', u: 'ctrl' });
  CAMS.forEach(([id, p, look, u]) => { if (p[1] !== 1 && p[1] !== 23 && u !== 'stores') ln([[p[0], p[1], 0], p], 0.12, C.struct, { a: id, u }); camera(F, L, { p, look, a: id, u, fov: id.includes('PM') ? 0.7 : 0.55, size: 1.2 }); });
}
const ZCOL = { good: [176, 214, 186], warn: [240, 210, 150], bad: [238, 170, 164], off: [210, 210, 210] };
function dyn(F, L, t, V, motion) {
  Object.entries(ZN).forEach(([z, [x0, y0, x1, y1]]) => {
    quad(F, [[x0, y0, 0.03], [x1, y0, 0.03], [x1, y1, 0.03], [x0, y1, 0.03]], { col: ZCOL[V.st(z)] || ZCOL.good, a: z, u: z === 'ZN-PRESS' ? 'press' : z === 'ZN-FAB' ? 'fab' : z === 'ZN-STORES' ? 'stores' : z === 'ZN-GATE' ? 'gate' : 'yard' });
    const n = Math.min(10, Math.round(V.r(z, 'occupancy', 6) / 3)); const viol = V.r(z, 'viol_hr', 1) > 3;
    for (let k = 0; k < n; k++) { const ph = motion ? t * 0.05 : 0; const fx = frac(0.17 * k + 0.31 + Math.sin(ph + k) * 0.08), fy = frac(0.53 * k + 0.12 + Math.cos(ph * 1.3 + k) * 0.08);
      person(F, x0 + 1.5 + fx * (x1 - x0 - 3), y0 + 1.5 + fy * (y1 - y0 - 3), viol && k === 0 ? [220, 70, 60] : [240, 150, 40], z, z === 'ZN-PRESS' ? 'press' : z === 'ZN-FAB' ? 'fab' : z === 'ZN-STORES' ? 'stores' : z === 'ZN-GATE' ? 'gate' : 'yard'); }
  });
  const fy = -28 + Math.abs(frac(motion ? t / 18 : 0.3) * 2 - 1) * 16; box(F, { c: [-27, fy, 0], s: [1.4, 2.4, 1.4], col: C.yellow, a: 'CAM-ST-01', u: 'stores' }); mkLine(L)([[-27, fy - 1.3, 0.2], [-27, fy - 1.3, 2.4]], 0.12, C.dark, { a: 'CAM-ST-01', u: 'stores' });
  const cx = 6 + Math.abs(frac(motion ? t / 30 : 0.4) * 2 - 1) * 30; box(F, { c: [cx, 12, 10.2], s: [1.2, 23, 0.9], col: C.yellow, a: 'CAM-FB-03', u: 'fab' }); box(F, { c: [cx, 14, 9.6], s: [1.6, 1.6, 0.6], col: C.dark, a: 'CAM-FB-03', u: 'fab' });
  person(F, cx, 6, V.r('CAM-FB-03', 'harness_viol', 0) > 0.5 ? [220, 70, 60] : [240, 150, 40], 'CAM-FB-03', 'fab');
}
const views = { all: { label: 'Whole plant', distK: 0.85, pitch: 0.62 }, press: { label: 'Press shop', assets: ['ZN-PRESS', 'CAM-PS-01', 'CAM-PS-02', 'CAM-PS-03'], distK: 1.05 }, fab: { label: 'Fab bay', assets: ['ZN-FAB', 'CAM-FB-01', 'CAM-FB-02', 'CAM-FB-03'], distK: 1.05 },
  stores: { label: 'Stores', assets: ['ZN-STORES', 'CAM-ST-01', 'CAM-ST-02'], distK: 1.1 }, gate: { label: 'Gates', assets: ['ZN-GATE', 'CAM-GT-01', 'CAM-GT-02'], distK: 1.2 }, perim: { label: 'Perimeter', assets: ['CAM-PM-01', 'CAM-PM-02', 'ZN-YARD'], distK: 0.9 }, ctrl: { label: 'Control room', assets: ['EDGE-01', 'NVR-01'], distK: 2.5 } };
const safety = {
  title: '3D twin · plant safety vision · zones, people and camera views · live', note: '3D model from the plant layout; zones, people counts, violations and camera health from I/O Vision analytics. Blue cones are each camera’s field of view; Cutaway opens the control room.',
  build: scene, dyn, views, yaw: -0.45, pitch: 0.62, tmax: 100, shadows: false,
  tags: { press: 'Press shop', fab: 'Fabrication bay', stores: 'Stores and paint store', gate: 'Gate complex', perim: 'Perimeter cameras', ctrl: 'Security control room' },
  calls: { all: [['ZN-FAB', 'compliance', 'Fab bay PPE compliance'], ['CAM-PS-02', 'intrusions', 'Robot cell intrusions'], ['ZN-GATE', 'occ_pct', 'Gate occupancy'], ['CAM-ST-02', 'smoke_score', 'Paint store smoke'], ['CAM-PM-02', 'breaches', 'East fence breaches'], ['NVR-01', 'cams_online', 'Cameras online']],
    press: [['CAM-PS-01', 'ppe_viol', 'Operator side PPE'], ['CAM-PS-02', 'intrusions', 'Robot cell intrusions'], ['CAM-PS-02', 'dwell_s', 'Dwell in cell'], ['CAM-PS-03', 'fork_prox', 'Forklift proximity'], ['ZN-PRESS', 'near_miss', 'Near misses']],
    fab: [['CAM-FB-01', 'helmet_viol', 'Welding bay helmets'], ['CAM-FB-01', 'compliance', 'Welding bay compliance'], ['CAM-FB-02', 'ppe_viol', 'Grinding PPE'], ['CAM-FB-03', 'harness_viol', 'Harness at height'], ['ZN-FAB', 'viol_hr', 'Violations per hour']],
    stores: [['CAM-ST-01', 'walkway_viol', 'Aisle walkway'], ['CAM-ST-01', 'fork_prox', 'Forklift proximity'], ['CAM-ST-02', 'smoke_score', 'Smoke score'], ['ZN-STORES', 'compliance', 'Compliance']],
    gate: [['CAM-GT-01', 'headcount', 'Turnstile headcount'], ['CAM-GT-01', 'overcrowd_min', 'Overcrowding'], ['CAM-GT-02', 'veh_count', 'Vehicles'], ['CAM-GT-02', 'anpr_conf', 'ANPR confidence'], ['ZN-GATE', 'occ_pct', 'Occupancy']],
    perim: [['CAM-PM-01', 'breaches', 'North fence breaches'], ['CAM-PM-02', 'breaches', 'East fence breaches'], ['CAM-PM-02', 'material_move', 'Material movement'], ['ZN-YARD', 'occupancy', 'Yard occupancy']],
    ctrl: [['EDGE-01', 'gpu_util', 'GPU'], ['EDGE-01', 'latency', 'Latency'], ['NVR-01', 'cams_online', 'Cameras online'], ['NVR-01', 'storage_pct', 'Storage']] },
  info: { all: ['Plant safety vision', 'Twelve analytics cameras cover the press shop, fabrication bay, stores, gates and perimeter. Zones are tinted by their live state; people stand in each zone in proportion to its occupancy and turn red when violations are high.',
    [['ZN-FAB', 'compliance', 'Fab bay compliance'], ['ZN-PRESS', 'compliance', 'Press shop compliance'], ['ZN-GATE', 'occ_pct', 'Gate occupancy'], ['CAM-PS-02', 'intrusions', 'Robot cell intrusions'], ['NVR-01', 'cams_online', 'Cameras online'], ['EDGE-01', 'latency', 'Analytics latency']]] },
  flowNote: 'Blue cones: camera fields of view · zone tint: live state',
  watch: { all: 'A camera whose confidence or uptime falls is a blind spot: its zone reads safe because nobody is being seen. Check the cameras list in each view before trusting a green zone.' },
};
export default twinBoards({ 'twin-plant': safety });
