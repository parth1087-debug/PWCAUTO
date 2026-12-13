/* Oral solid dosage block: the whole process in one 3D twin. Granulation train 1 (RMG and fluid bed dryer), the bin
   blender, the compression suite (three tablet presses), the auto coater, two blister pack lines with vision,
   cartonator, serialisation and case packer, plus the AHUs, purified water loop, compressed air and incomer.
   Cleanroom suites are drawn as glass-walled rooms; Cutaway opens the dryer and coater at their live temperature. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, add, frac } from './twin-geo.js';
import { tank, compressor, transformer, switchgear, camera, conveyor, stackLight } from './twin-kit.js';
import { pipe, floorQuad } from './twin-process.js';

const tmp = (a, tg, d) => V => V.r(a, tg, d);
/* glass-walled cleanroom suite */
function suite(F, L, { x0, y0, x1, y1, h = 3.6, u }) {
  const ln = mkLine(L); /* walls as frames and a low kick plate, so the machines inside stay visible */
  quad(F, [[x0, y0, 0.02], [x1, y0, 0.02], [x1, y1, 0.02], [x0, y1, 0.02]], { col: [214, 222, 228], u, bias: -900 });
  [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].forEach(([a0, b0, a1, b1]) => { ln([[a0, b0, h], [a1, b1, h]], 0.08, [150, 160, 170], { u }); ln([[a0, b0, 0.3], [a1, b1, 0.3]], 0.12, [190, 200, 210], { u }); });
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => ln([[x, y, 0], [x, y, h]], 0.1, [150, 160, 170], { u }));
}
const PRESS = [['TP-01', 2, 0], ['TP-02', 7, 0], ['TP-03', 12, 0]];
function press(F, L, x, y, a, u) {
  box(F, { c: [x, y, 0], s: [1.6, 1.6, 1.1], col: [214, 218, 222], a, u });
  box(F, { c: [x, y, 2.0], s: [1.6, 1.6, 0.6], col: [214, 218, 222], a, u });
  [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]].forEach(([dx, dy]) => cyl(F, [x + dx, y + dy, 1.1], [x + dx, y + dy, 2.0], 0.06, { col: C.steel, a, u }, 6));
  lathe(F, { o: [x, y, 2.6], prof: [[0.1, 0], [0.35, 0.3], [0.35, 0.8], [0.1, 1.0]], seg: 10, cap0: true, col: C.steel, a, u }); /* hopper */
  box(F, { c: [x + 1.2, y - 0.7, 0], s: [0.6, 0.4, 1.5], col: [196, 200, 206], a, u }); /* HMI */
  box(F, { c: [x - 1.2, y, 0.4], s: [0.8, 0.5, 0.6], col: C.steel, a, u }); /* deduster and metal check */
}
function scene(F, L) {
  floorQuad(F, -26, -16, 40, 26, 'site');
  /* granulation train 1 */
  suite(F, L, { x0: -24, y0: -6, x1: -10, y1: 6, u: 'gran' });
  lathe(F, { o: [-20, 0, 0.9], prof: [[0.2, 0], [1.2, 0.3], [1.2, 1.2], [0.9, 1.5], [0.2, 1.6]], seg: 16, cap0: true, cap1: true, col: C.steel, a: 'RMG-01', u: 'gran', cut: true, heat: tmp('RMG-01', 'product_temp', 30) });
  box(F, { c: [-20, 0, 0], s: [2.8, 2.2, 0.9], col: [214, 218, 222], a: 'RMG-01', u: 'gran' }); cyl(F, [-20, 0, 2.5], [-20, 0, 3.2], 0.3, { col: C.blue, a: 'RMG-01', u: 'gran' }, 10);
  lathe(F, { o: [-14, 0, 0], prof: [[0.6, 0], [0.9, 1.2], [1.3, 2.4], [1.3, 3.4], [0.6, 3.6]], seg: 16, cap0: true, cap1: true, col: C.steel, a: 'FBD-01', u: 'gran', cut: true, heat: tmp('FBD-01', 'exhaust_temp', 40) });
  box(F, { c: [-14, 3.6, 0], s: [2.2, 1.4, 3.0], col: [180, 188, 196], a: 'FBD-01', u: 'gran' }); pipe(L, [[-14, 3, 2.6], [-14, 0, 3.6]], { a: 'FBD-01', u: 'gran', col: C.steel, flow: 'air' });
  pipe(L, [[-18.8, 0, 1.6], [-16, 0, 1.6], [-15, 0, 1.0]], { a: 'RMG-01', u: 'gran', flow: 'pulp' });
  /* blending */
  suite(F, L, { x0: -8, y0: -6, x1: -1, y1: 6, u: 'blend' });
  [-1, 1].forEach(s => box(F, { c: [-4.5, s * 1.8, 0], s: [0.5, 0.5, 2.6], col: C.dark, a: 'BB-01', u: 'blend' }));
  /* compression suite */
  suite(F, L, { x0: 0, y0: -6, x1: 15, y1: 6, u: 'comp' });
  PRESS.forEach(([a, x, y]) => press(F, L, x, y, a, 'comp'));
  /* coating */
  suite(F, L, { x0: 16, y0: -6, x1: 26, y1: 6, u: 'coat' });
  box(F, { c: [21, 0, 0], s: [3.6, 2.6, 2.6], col: [214, 218, 222], a: 'COT-01', u: 'coat' });
  box(F, { c: [21, 3.6, 0], s: [2.6, 1.4, 3.0], col: [180, 188, 196], a: 'COT-01', u: 'coat' }); pipe(L, [[21, 3, 2.8], [21, 1.2, 2.8]], { a: 'COT-01', u: 'coat', col: C.steel, flow: 'air' });
  tank(F, L, { at: [24, -3.5, 0], r: 0.5, h: 1.0, col: C.steel, a: 'COT-01', u: 'coat' });
  /* two blister pack lines */
  [['BL-01', 'VIS-01', 'CT-01', 'SER-01', 'CP-01', 12, 'pk1'], ['BL-02', 'VIS-02', 'CT-02', 'SER-02', null, 19, 'pk2']].forEach(([bl, vis, ct, ser, cp, y, u]) => {
    box(F, { c: [-8, y, 0], s: [12, 1.4, 1.3], col: [214, 218, 222], a: bl, u });
    lathe(F, { o: [-13, y - 0.4, 1.8], ax: [0, 1, 0], prof: [[0.1, 0], [0.5, 0], [0.5, 0.6], [0.1, 0.6]], seg: 12, cap0: true, cap1: true, col: [230, 232, 236], a: bl, u }); /* PVC/foil reel */
    box(F, { c: [-10, y, 1.3], s: [1.2, 1.2, 0.8], col: C.steel, a: bl, u }); box(F, { c: [-5, y, 1.3], s: [1.2, 1.2, 0.8], col: [190, 110, 90], a: bl, u, heat: tmp(bl, 'seal_temp', 165) }); /* forming and sealing stations */
    mkLine(L)([[-2.6, y - 0.9, 0], [-2.6, y - 0.9, 2.2], [-2.6, y + 0.9, 2.2], [-2.6, y + 0.9, 0]], 0.08, C.struct, { a: vis, u });
    camera(F, L, { p: [-2.6, y, 2.1], look: [-2.5, y, 1.3], a: vis, u, fov: 0.6, size: 0.5 });
    conveyor(F, L, { from: [-2, y, 1.0], to: [2, y, 1.0], w: 0.5, u, col: C.dark });
    box(F, { c: [4.5, y, 0], s: [4.6, 1.8, 1.8], col: [214, 218, 222], a: ct, u }); box(F, { c: [4.5, y + 1.6, 0], s: [2, 0.9, 1.5], col: [220, 210, 190], a: ct, u });
    box(F, { c: [9, y, 0], s: [1.8, 1.2, 1.6], col: [70, 80, 96], a: ser, u }); camera(F, L, { p: [9, y, 2.0], look: [9.01, y, 1.0], a: ser, u, fov: 0.5, size: 0.4, frustum: false });
    conveyor(F, L, { from: [8, y, 1.0], to: [12, y, 1.0], w: 0.5, u, col: C.dark });
    if (cp) { box(F, { c: [14, y, 0], s: [3, 2.2, 2.2], col: [214, 218, 222], a: cp, u }); box(F, { c: [17.6, y, 0], s: [1.4, 1.2, 0.2], col: C.wood, u }); }
  });
  /* utilities: AHUs on a mezzanine, purified water loop, compressors, incomer */
  [['AHU-03', 6], ['AHU-05', 21], ['AHU-07', -6]].forEach(([a, x]) => { box(F, { c: [x, -11, 0], s: [6, 2.4, 2.6], col: [180, 188, 196], a, u: 'hvac' }); pipe(L, [[x, -9.8, 2.6], [x, -8, 3.8], [x, -6, 3.8]], { a, u: 'hvac', col: [176, 188, 200], w: 0.3, flow: 'air' }); });
  tank(F, L, { at: [32, -10, 0], r: 1.2, h: 3.4, roof: 0.4, col: C.steel, a: 'PW-01', u: 'pw' }); pipe(L, [[32, -9, 2], [32, 8, 3], [-24, 8, 3], [-24, -9, 3], [30.8, -9, 2]], { a: 'PW-01', u: 'pw', col: [200, 210, 220], w: 0.1, flow: 'water' });
  compressor(F, L, { at: [30, 2, 0], a: 'ACP-01', u: 'air' }); compressor(F, L, { at: [30, -3, 0], a: 'ACP-02', u: 'air' });
  transformer(F, L, { at: [34, 16, 0], a: 'MDB-01', u: 'power' }); switchgear(F, L, { at: [28, 20, 0], n: 5, a: 'MDB-01', u: 'power' });
}
function dyn(F, L, t, V, motion) {
  const tt = motion ? t : 0;
  /* bin blender tumbles, RMG impeller, press turrets and coater pan turn */
  const bb = tt * V.r('BB-01', 'speed', 10) / 60 * Math.PI * 2; const c = Math.cos(bb), s = Math.sin(bb);
  const o = [-4.5, 0, 2.0]; const ax = [0, 1, 0]; void ax;
  box(F, { c: add(o, [0, 0, -1.0 + 0]), s: [0.1, 0.1, 0.1], col: C.steel, a: 'BB-01', u: 'blend' });
  lathe(F, { o: add(o, [s * -1.1, 0, c * -1.1]), ax: [s, 0, c], prof: [[0.2, 0], [1.0, 0.6], [1.0, 1.6], [0.4, 2.2]], seg: 4, cap0: true, cap1: true, col: C.steel, a: 'BB-01', u: 'blend' });
  cyl(F, [-4.5, -1.6, 2.0], [-4.5, 1.6, 2.0], 0.1, { col: C.dark, a: 'BB-01', u: 'blend' }, 6);
  PRESS.forEach(([a, x, y]) => lathe(F, { o: [x, y, 1.1], prof: [[0.62, 0], [0.62, 0.5]], seg: 14, cap1: true, rot: tt * V.r(a, 'turret_speed', 40) / 60 * Math.PI * 2, stripe: 8, col: C.steel, a, u: 'comp' }));
  lathe(F, { o: [19.2, 0, 1.3], ax: [1, 0, 0], prof: [[0.3, 0], [1.1, 0.5], [1.1, 3.1], [0.3, 3.6]], seg: 16, cap0: true, cap1: true, rot: tt * V.r('COT-01', 'pan_speed', 8) / 60 * Math.PI * 2, stripe: 6, col: [200, 204, 210], a: 'COT-01', u: 'coat', cut: true, heat: tmp('COT-01', 'exhaust_temp', 42) });
  /* blister cards travel on each pack line */
  [['BL-01', 12, 'pk1'], ['BL-02', 19, 'pk2']].forEach(([bl, y, u]) => { const off = frac(tt * 0.3) * 0.8; for (let x = -13.5 + off; x < 12; x += 0.8) { if (x > 2.2 && x < 8) continue; box(F, { c: [x, y, x < -2 ? 1.32 : 1.02], s: [0.5, 0.36, 0.06], col: x < -5 ? [210, 214, 222] : [200, 160, 120], a: x < -2 ? bl : undefined, u }); } });
}
const marks = (V, t, cut) => [...PRESS.flatMap(([a, x, y]) => stackLight([x + 0.6, y + 0.6, 2.6], V.st(a))), ...stackLight([-8, 12.6, 1.4], V.st('BL-01')), ...stackLight([-8, 19.6, 1.4], V.st('BL-02')),
  { p: [-2.5, 12, 1.5], kind: 'glow', r: 0.8, fill: 'url(#tw-blue)', o: 0.6 + 0.25 * Math.abs(Math.sin(t * 6)) }, { p: [-2.5, 19, 1.5], kind: 'glow', r: 0.8, fill: 'url(#tw-blue)', o: 0.6 + 0.25 * Math.abs(Math.sin(t * 6 + 1)) },
  ...(cut ? [{ p: [-14, 0, 2.2], kind: 'glow', r: 1.6, o: 0.4 }, { p: [21, 0, 1.3], kind: 'glow', r: 1.4, o: 0.4 }] : [])];
const board = {
  title: '3D twin · oral solid dosage block · granulation to case · live', note: '3D model of the block from the layout; values from the machines, BMS and EMS. Presses, blender and coater turn at their live speed; blister cards move on both pack lines. Cutaway opens the granulator, fluid bed dryer and coater.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.6, tmax: 180, shadows: false,
  views: { all: { label: 'Block', distK: 0.85 }, gran: { label: 'Granulate', assets: ['RMG-01', 'FBD-01'], distK: 1.3 }, blend: { label: 'Blending', assets: ['BB-01'], distK: 2.2 }, comp: { label: 'Presses', assets: ['TP-01', 'TP-02', 'TP-03'], distK: 1.3 },
    coat: { label: 'Coating', assets: ['COT-01'], distK: 1.8 }, pk1: { label: 'Pack 1', assets: ['BL-01', 'VIS-01', 'CT-01', 'SER-01', 'CP-01'], distK: 1.0 }, pk2: { label: 'Pack 2', assets: ['BL-02', 'VIS-02', 'CT-02', 'SER-02'], distK: 1.0 },
    util: { label: 'Utilities', assets: ['AHU-03', 'AHU-05', 'AHU-07', 'PW-01', 'ACP-01', 'ACP-02', 'MDB-01'], distK: 0.9 } },
  tags: { gran: 'Granulation train 1', blend: 'Bin blender', comp: 'Compression suite', coat: 'Auto coater', pk1: 'Pack line 1 · Alu-PVC', pk2: 'Pack line 2 · Alu-Alu', hvac: 'AHUs', pw: 'Purified water', air: 'Oil-free air', power: 'Incomer 2.5 MVA' },
  calls: {
    all: [['TP-02', 'weight_rsd', 'TP-02 weight RSD'], ['TP-02', 'main_force', 'TP-02 main force'], ['COT-01', 'exhaust_temp', 'Coater exhaust'], ['BL-01', 'seal_temp', 'BL-01 seal temp'], ['VIS-01', 'reject_rate', 'Vision rejects'], ['FBD-01', 'lod', 'FBD LOD']],
    gran: [['RMG-01', 'impeller_power', 'Impeller power'], ['RMG-01', 'binder_rate', 'Binder rate'], ['FBD-01', 'inlet_temp', 'Inlet'], ['FBD-01', 'exhaust_temp', 'Exhaust'], ['FBD-01', 'lod', 'LOD']],
    blend: [['BB-01', 'speed', 'Speed'], ['BB-01', 'blend_rsd', 'Blend RSD'], ['BB-01', 'power', 'Power']],
    comp: [['TP-01', 'weight_rsd', 'TP-01 weight RSD'], ['TP-02', 'weight_rsd', 'TP-02 weight RSD'], ['TP-02', 'main_force', 'TP-02 force'], ['TP-02', 'hardness', 'TP-02 hardness'], ['TP-03', 'turret_speed', 'TP-03 turret']],
    coat: [['COT-01', 'inlet_temp', 'Inlet'], ['COT-01', 'exhaust_temp', 'Exhaust'], ['COT-01', 'spray_rate', 'Spray rate'], ['COT-01', 'pan_speed', 'Pan speed'], ['COT-01', 'airflow', 'Airflow']],
    pk1: [['BL-01', 'seal_temp', 'Seal temp'], ['BL-01', 'oee', 'OEE'], ['VIS-01', 'reject_rate', 'Vision rejects'], ['CT-01', 'microstops', 'Cartonator stops'], ['SER-01', 'read', 'Code read']],
    pk2: [['BL-02', 'seal_temp', 'Seal temp'], ['BL-02', 'oee', 'OEE'], ['VIS-02', 'reject_rate', 'Vision rejects'], ['CT-02', 'microstops', 'Cartonator stops'], ['SER-02', 'agg_err', 'Aggregation errors']],
    util: [['AHU-03', 'room_dp', 'Compression room dP'], ['AHU-05', 'rh', 'Coating room RH'], ['PW-01', 'conductivity', 'PW conductivity'], ['PW-01', 'toc', 'PW TOC'], ['ACP-01', 'dew_point', 'Air dew point'], ['MDB-01', 'load', 'Plant load']],
  },
  info: { all: ['Oral solid dosage block', 'Wet granulation in the RMG and fluid bed dryer, blending in the bin blender, compression on three presses, film coating, and blister packing on two lines with vision, serialisation and case packing. Cleanroom suites run under their own AHUs.',
    [['TP-02', 'weight_rsd', 'TP-02 weight RSD'], ['COT-01', 'exhaust_temp', 'Coater exhaust'], ['BL-01', 'oee', 'Pack line 1 OEE'], ['BL-02', 'oee', 'Pack line 2 OEE'], ['PW-01', 'conductivity', 'PW conductivity'], ['AHU-03', 'room_dp', 'Compression room dP']]] },
  flows: [['Air', 'air'], ['Purified water', 'water'], ['Granules', 'pulp']],
  watch: { all: 'Tablet weight RSD rising with main force swinging is poor flow from the hopper: check the granule LOD from the fluid bed first. Coater exhaust falling below its band with spray rate steady makes sticky, twinned tablets.' },
};
export default twinBoards({ 'twin-osd': board });
