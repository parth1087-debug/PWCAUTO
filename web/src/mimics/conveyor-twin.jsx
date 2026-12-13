/* Conveyor vision: the whole raw-material handling system in one 3D twin. Wagon tippler, BC-01 to junction house 1,
   BC-02 to the stockyard and the stacker-reclaimer, BC-05 reclaim, the BC-07 trunk incline gallery, the BC-09 shuttle over
   the proportioning bins, the sinter plant with the hot tray conveyors TC-01 and TC-02, and BC-12 to the BF stock house.
   Each belt has its vision arch, idler line (Thermal shows the hottest idler) and head drive. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, add } from './twin-geo.js';
import { conveyor, camera, tank, motor } from './twin-kit.js';
import { gallery, coalPile, structure } from './twin-energy.js';

const BELTS = [
  { b: 'BC-01', vs: 'VS-01', idl: 'IDL-01', drv: 'DRV-01', from: [-54, -30, 1.2], to: [-32, -30, 7], u: 'bc01' },
  { b: 'BC-02', vs: 'VS-02', idl: 'IDL-02', drv: 'DRV-02', from: [-28, -28, 8], to: [-18, -14, 1.4], u: 'bc02', then: [36, -14, 1.4] },
  { b: 'BC-05', vs: 'VS-05', idl: 'IDL-05', drv: 'DRV-05', from: [38, -14, 1.2], to: [50, -14, 7], u: 'bc05' },
  { b: 'BC-07', vs: 'VS-07', idl: 'IDL-07', drv: 'DRV-07', from: [54, -10, 8], to: [54, 40, 30], u: 'bc07', gal: true },
  { b: 'BC-09', vs: 'VS-09', idl: 'IDL-09', drv: 'DRV-09', from: [52, 44, 31], to: [12, 44, 31], u: 'bc09' },
  { b: 'BC-12', vs: 'VS-12', idl: 'IDL-12', drv: 'DRV-12', from: [-56, 44, 1.4], to: [-80, 44, 18], u: 'bc12' },
];
const lerp3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
function belt(F, L, B) {
  const segs = B.then ? [[B.from, B.to], [B.to, B.then]] : [[B.from, B.to]];
  segs.forEach(([a, b]) => B.gal ? gallery(F, L, { from: a, to: b, w: 3, a: B.b, u: B.u, flow: 'ore' }) : conveyor(F, L, { from: a, to: b, w: 1.4, a: B.b, u: B.u, col: C.black, flow: 'ore' }));
  const [a, b] = segs[segs.length - 1]; const head = segs[segs.length - 1][1]; const tail = segs[0][0];
  /* idlers along the carrying side */
  segs.forEach(([p, q]) => { const n = Math.max(3, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3)); for (let i = 1; i < n; i++) { const c = lerp3(p, q, i / n); const hot = i === Math.round(n * 0.6); box(F, { c: add(c, [0, 0, -0.45]), s: [0.5, 1.6, 0.3], col: hot ? [120, 110, 100] : [110, 116, 124], a: B.idl, u: B.u, heat: V => hot ? V.r(B.idl, 'max_temp', 55) : 35 }); } });
  /* head drive */
  motor(F, L, { at: add(head, [0, -2.2, -0.6]), ax: [0, -1, 0], len: 1.6, r: 0.5, a: B.drv, u: B.u, col: C.blue }); box(F, { c: add(head, [0, -1.4, -1.3]), s: [1.2, 1.2, 1.0], col: [90, 96, 104], a: B.drv, u: B.u });
  /* vision arch near the tail */
  const v = lerp3(tail, segs[0][1], B.gal ? 0.12 : 0.3); const ln = mkLine(L);
  ln([add(v, [0, -1.6, -0.2]), add(v, [0, -1.6, 3]), add(v, [0, 1.6, 3]), add(v, [0, 1.6, -0.2])], 0.14, C.struct, { a: B.vs, u: B.u });
  if (Math.abs(segs[0][1][0] - tail[0]) < 1) { ln([add(v, [-1.6, 0, -0.2]), add(v, [-1.6, 0, 3]), add(v, [1.6, 0, 3]), add(v, [1.6, 0, -0.2])], 0.14, C.struct, { a: B.vs, u: B.u }); }
  camera(F, L, { p: add(v, [0, 0, 2.9]), look: add(v, [0.01, 0, 0]), a: B.vs, u: B.u, fov: 0.55, size: 1.1 });
  void a; void b;
}
const jh = (F, L, at, h, u) => { box(F, { c: at, s: [6, 6, h], col: [196, 190, 178], u }); box(F, { c: add(at, [0, 0, h]), s: [6.6, 6.6, 0.4], col: [150, 154, 160], u }); };

function scene(F, L) {
  /* tippler with a wagon */
  box(F, { c: [-64, -30, 0], s: [12, 10, 1], col: C.concrete, a: 'WT-01', u: 'tip' }); mkLine(L)([[-76, -31, 1.1], [-52, -31, 1.1]], 0.12, C.rail, { u: 'tip' }); mkLine(L)([[-76, -29, 1.1], [-52, -29, 1.1]], 0.12, C.rail, { u: 'tip' });
  structure(F, L, { x0: -70, y0: -36, x1: -58, y1: -24, h: 12, floor: 12, u: 'tip', a: 'WT-01' });
  jh(F, L, [-30, -30, 0], 10, 'bc01'); jh(F, L, [52, -14, 0], 10, 'bc05'); jh(F, L, [54, 44, 0], 34, 'bc07');
  BELTS.forEach(B => belt(F, L, B));
  coalPile(F, { at: [10, -6], len: 50, w: 10, h: 6, a: 'SR-01', u: 'yard' }); coalPile(F, { at: [10, -22], len: 50, w: 10, h: 6, a: 'SR-01', u: 'yard' });
  [-18, -10].forEach(y => mkLine(L)([[-20, y - 4.2, 0.2], [38, y - 4.2, 0.2]], 0.12, C.rail, { u: 'yard' }));
  /* proportioning bins under the shuttle, sinter plant, tray conveyors */
  for (let k = 0; k < 7; k++) tank(F, L, { at: [16 + k * 5, 44, 14], r: 2, h: 12, cone: 4, roof: 0, col: [176, 170, 160], u: 'bc09' });
  structure(F, L, { x0: 12, y0: 40, x1: 50, y1: 48, h: 30, floor: 15, u: 'bc09' });
  box(F, { c: [-8, 44, 0], s: [26, 14, 18], col: [190, 176, 160], u: 'sinter' }); cyl(F, [-14, 44, 18], [-14, 44, 46], 1.6, { col: [170, 166, 160], u: 'sinter' }, 12);
  [['CHN-01', 'TRV-01', 41.5, 'tc01'], ['CHN-02', 'TRV-02', 47.5, 'tc02']].forEach(([ch, tv, y, u]) => {
    box(F, { c: [-36, y, 0], s: [36, 2.6, 1.2], col: [100, 104, 112], a: ch, u }); motor(F, L, { at: [-54.5, y + 2, 0.8], ax: [0, 1, 0], len: 1.2, r: 0.5, a: ch, u });
    const v = [-42, y, 1.8]; mkLine(L)([add(v, [0, -1.8, -1.8]), add(v, [0, -1.8, 3.4]), add(v, [0, 1.8, 3.4]), add(v, [0, 1.8, -1.8])], 0.14, C.struct, { a: tv, u });
    camera(F, L, { p: add(v, [0, 0, 3.2]), look: add(v, [0.01, 0, 0]), a: tv, u, fov: 0.6, size: 1.1 });
  });
  box(F, { c: [-86, 44, 0], s: [10, 12, 22], col: [176, 180, 186], u: 'bc12' });
}
function dyn(F, L, t, V, motion) {
  /* tippler drum turns slowly while tipping */
  const th = motion ? Math.sin(t * 0.25) * 1.2 : 0.4;
  lathe(F, { o: [-70, -30, 6], ax: [1, 0, 0], prof: [[4.5, 0], [4.5, 0.6]], seg: 18, cap0: true, cap1: true, rot: th, stripe: 3, col: [120, 128, 140], a: 'WT-01', u: 'tip' });
  lathe(F, { o: [-58.6, -30, 6], ax: [1, 0, 0], prof: [[4.5, 0], [4.5, 0.6]], seg: 18, cap0: true, cap1: true, rot: th, stripe: 3, col: [120, 128, 140], a: 'WT-01', u: 'tip' });
  box(F, { c: [-64, -30 + Math.sin(th) * 2, 3.6 - Math.abs(Math.sin(th)) * 1.5], s: [10, 3, 3], col: [150, 90, 60], a: 'WT-01', u: 'tip' });
  /* stacker-reclaimer travels on its rails */
  const sx = -14 + frac(motion ? t / 80 : 0.4) * 48; const sxx = sx < 34 ? sx : 34; box(F, { c: [sxx, -14, 0.4], s: [6, 6, 2], col: C.yellow, a: 'SR-01', u: 'yard' });
  cyl(F, [sxx, -14, 2.4], [sxx, -14, 8], 0.9, { col: C.yellow, a: 'SR-01', u: 'yard' }, 10);
  mkLine(L)([[sxx, -14, 7], [sxx + 4, -4, 4]], 0.6, C.yellow, { a: 'SR-01', u: 'yard' });
  lathe(F, { o: [sxx + 4.4, -3.2, 4], ax: [1, 0.4, 0], prof: [[2.2, 0], [2.2, 0.5]], seg: 16, cap0: true, cap1: true, rot: motion ? t : 0, stripe: 4, col: [200, 160, 60], a: 'SR-01', u: 'yard' });
  /* hot sinter trays move on the chain */
  [['CHN-01', 'TRV-01', 41.5, 'tc01', -1], ['CHN-02', 'TRV-02', 47.5, 'tc02', 1]].forEach(([ch, tv, y, u, dir]) => {
    const sp = V.r(ch, 'speed', 9) / 60 * 2; const T0 = V.r(tv, 'tray_temp', 420);
    for (let k = 0; k < 12; k++) { const f = frac(k / 12 + (motion ? dir * t * sp / 36 : 0)); const x = -53 + f * 34;
      box(F, { c: [x, y, 1.2], s: [2.4, 2.2, 0.5], col: [150, 110, 90], a: tv, u, heat: () => T0 - (dir < 0 ? f : 1 - f) * 200 }); }
  });
}
const views = { all: { label: 'RMHS', distK: 0.85, pitch: 0.55 } };
const tags = {};
[['tip', 'Tippler', ['WT-01'], 'Wagon tippler'], ['bc01', 'BC-01', ['BC-01', 'VS-01', 'DRV-01'], 'BC-01 tippler belt'], ['bc02', 'BC-02', ['BC-02', 'VS-02', 'DRV-02'], 'BC-02 yard feed'], ['yard', 'Yard', ['SR-01'], 'Stockyard and stacker-reclaimer'],
  ['bc05', 'BC-05', ['BC-05', 'VS-05', 'IDL-05', 'DRV-05'], 'BC-05 reclaim'], ['bc07', 'BC-07', ['BC-07', 'VS-07', 'DRV-07'], 'BC-07 trunk incline'], ['bc09', 'BC-09', ['BC-09', 'VS-09', 'DRV-09'], 'BC-09 bin shuttle'],
  ['trays', 'Trays', ['CHN-01', 'TRV-01', 'CHN-02', 'TRV-02'], 'Hot sinter tray conveyors'], ['bc12', 'BC-12', ['BC-12', 'VS-12', 'DRV-12'], 'BC-12 to BF stock house']]
  .forEach(([k, l, a, tg]) => { views[k] = { label: l, assets: a, distK: 1.1 }; tags[k] = tg; });
const vsCalls = (b, vs, idl, drv) => [[vs, 'rip_len', 'Rip length'], [vs, 'mistrack', 'Mistracking'], [vs, 'edge_loss', 'Edge loss'], [vs, 'splice_gap', 'Splice gap'], [idl, 'max_temp', 'Hottest idler'], [drv, 'motor_current', 'Drive current'], [b, 'load', 'Belt load']];
const calls = { all: [['VS-07', 'rip_len', 'BC-07 rip'], ['VS-09', 'mistrack', 'BC-09 mistracking'], ['IDL-05', 'max_temp', 'BC-05 hottest idler'], ['VS-12', 'splice_gap', 'BC-12 splice gap'], ['TRV-01', 'cracked', 'TC-01 cracked trays'], ['BC-07', 'load', 'Trunk belt load']],
  tip: [['WT-01', 'rate', 'Tipping rate'], ['WT-01', 'power', 'Power']], yard: [['SR-01', 'rate', 'Stacker-reclaimer rate'], ['SR-01', 'power', 'Power']], trays: [['TRV-01', 'cracked', 'TC-01 cracked'], ['TRV-01', 'missing', 'TC-01 missing'], ['TRV-01', 'tray_temp', 'TC-01 tray temp'], ['CHN-01', 'elongation', 'TC-01 chain stretch'], ['TRV-02', 'bent', 'TC-02 bent'], ['CHN-02', 'drive_current', 'TC-02 drive']] };
BELTS.forEach(B => { calls[B.u] = vsCalls(B.b, B.vs, B.idl, B.drv).slice(0, 6); views[B.u].assets = [B.b, B.vs, B.idl, B.drv]; });
const rmhs = {
  title: '3D twin · raw material handling · tippler to blast furnace · live', note: '3D model from the RMHS layout (belt lengths shortened); values from the belt vision stations, idler sensors, drives and tray vision. Material moves on every running belt.',
  build: scene, dyn, views, tags, calls, yaw: -0.55, pitch: 0.55, tmax: 600, shadows: false,
  info: { all: ['Raw material handling system', 'Ore and coal from the wagon tippler go by BC-01 and BC-02 to the stockyard; the stacker-reclaimer feeds BC-05, the 1.2 km BC-07 trunk incline and the BC-09 shuttle over the proportioning bins. Hot sinter goes on the tray conveyors and BC-12 to the blast furnace.',
    [['BC-07', 'load', 'Trunk belt load'], ['VS-07', 'rip_len', 'BC-07 rip length'], ['VS-09', 'mistrack', 'BC-09 mistracking'], ['IDL-05', 'max_temp', 'BC-05 hottest idler'], ['VS-12', 'splice_gap', 'BC-12 splice gap'], ['TRV-01', 'cracked', 'TC-01 cracked trays']]] },
  flows: [['Ore and sinter', 'ore']], flowNote: 'Each belt has a vision arch (blue cone), idler line and head drive',
  watch: { all: 'A rip found early is a splice job; found late it is a new 1.2 km belt. Idlers above 85 °C with rising acoustic level fail within days and can set the belt on fire. Mistracking with edge loss on the same belt is a training idler or a skewed load chute.' },
};
export default twinBoards({ 'twin-rmhs': rmhs });
