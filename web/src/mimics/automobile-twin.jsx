/* Car plant: the whole plant in one 3D twin. The tandem press line feeds the body shop, where robot cells R12 (side
   frame to roof) and R27 (underbody) weld the body and the gap and flush station measures it; bodies wait in the
   white body store, are painted (booth, oven, defect tunnel), wait in the painted body store, then go down the trim,
   chassis and final lines past nutrunner C-07 to the end-of-line test. Bodies move along the plant at line speed;
   the robots weld. Stack lights and colours follow live state. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, mkLine, frac, add } from './twin-geo.js';
import { shed, press, pressDyn, conveyor, camera, cabinet, stackLight, transformer, switchgear } from './twin-kit.js';
import { floorQuad, hut } from './twin-process.js';

const WHITE = [214, 218, 222], PAINTS = [[176, 40, 44], [40, 70, 130], [230, 230, 230], [60, 62, 66], [150, 156, 166]];
/** Car body (or finished car) at p heading along x. */
function body(F, p, { col = WHITE, a, u, car = false }) {
  box(F, { c: add(p, [0, 0, 0]), s: [4.4, 1.8, 0.75], col, a, u });
  box(F, { c: add(p, [-0.2, 0, 0.75]), s: [2.4, 1.6, 0.6], col, a, u });
  if (car) [-1.4, 1.4].forEach(dx => [-0.85, 0.85].forEach(dy => cyl(F, add(p, [dx, dy - 0.1 * Math.sign(dy), 0.05]), add(p, [dx, dy + 0.1 * Math.sign(dy), 0.05]), 0.34, { col: [40, 40, 44], a, u }, 10)));
}
/** Six-axis robot on a base; th = waist angle, k = arm swing (0..1). */
function robot(F, L, { at, th = 0, k = 0, a, u, col = [236, 160, 40] }) {
  cyl(F, at, add(at, [0, 0, 0.6]), 0.45, { col: C.dark, a, u }, 10);
  const sh = add(at, [0, 0, 1.0]); box(F, { c: add(at, [0, 0, 0.6]), s: [0.8, 0.8, 0.6], col, a, u });
  const r1 = 1.4, el = add(sh, [r1 * Math.cos(th) * 0.6, r1 * Math.sin(th) * 0.6, r1 * 0.8]);
  const r2 = 1.6 + 0.3 * k, wr = add(el, [r2 * Math.cos(th), r2 * Math.sin(th), -0.6 - 0.5 * k]);
  mkLine(L)([sh, el], 0.32, col, { a, u }); mkLine(L)([el, wr], 0.24, col, { a, u });
  box(F, { c: add(wr, [0, 0, -0.35]), s: [0.35, 0.35, 0.4], col: C.dark, a, u }); /* weld gun */
}
const PATH = [[-62, -22], [-30, -22], [8, -22], [62, -22], [74, -22], [74, 22], [40, 22], [0, 22], [-40, 22], [-74, 22]]; /* body flow */
const ptAt = s => { const seg = PATH.slice(1).map((q, i) => Math.hypot(q[0] - PATH[i][0], q[1] - PATH[i][1])); const tot = seg.reduce((x, y) => x + y, 0); let d = s * tot;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const f = d / seg[i]; return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * f, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * f, i]; } d -= seg[i]; } return [...PATH[PATH.length - 1], seg.length - 1]; };
const CELLS = [['BW-R12', -40], ['BW-R27', -26]];

function scene(F, L) {
  floorQuad(F, -108, -38, 92, 38, 'site');
  /* press shop */
  shed(F, L, { x0: -106, y0: -32, x1: -72, y1: -12, h: 14, bay: 8.5, u: 'press', crane: true });
  for (let k = 0; k < 4; k++) press(F, L, { at: [-100 + k * 7, -22, 0], a: 'PR-01', u: 'press', h: k ? 7.5 : 9, col: [70, 110, 150], feeder: !k });
  conveyor(F, L, { from: [-76, -22, 1.2], to: [-64, -22, 1.2], w: 1.6, a: 'PR-01', u: 'press' });
  [0, 1, 2].forEach(k => box(F, { c: [-80 + k * 3, -28, 0], s: [2.4, 1.8, 0.8 + k * 0.3], col: [150, 156, 166], u: 'press' })); /* panel racks */
  /* body shop */
  shed(F, L, { x0: -66, y0: -32, x1: 2, y1: -12, h: 11, bay: 8.5, u: 'biw' });
  conveyor(F, L, { from: [-62, -22, 0.8], to: [8, -22, 0.8], w: 2.2, u: 'biw' });
  CELLS.forEach(([id, x]) => { mkLine(L)([[x - 4, -26, 0.02], [x + 4, -26, 0.02], [x + 4, -18, 0.02], [x - 4, -18, 0.02], [x - 4, -26, 0.02]], 0.12, C.yellow, { a: id, u: id }); cabinet(F, { at: [x, -29, 0], s: [3, 0.8, 2], a: id, u: id }); box(F, { c: [x + 3.4, -16.8, 0], s: [1, 1, 1.6], col: [200, 160, 60], a: id, u: id }); });
  mkLine(L)([[-14, -26, 0], [-14, -26, 4.2], [-14, -18, 4.2], [-14, -18, 0]], 0.3, [90, 120, 160], { a: 'BW-GF', u: 'BW-GF' });
  camera(F, L, { p: [-14, -25, 3.8], look: [-14, -22, 1.2], a: 'BW-GF', u: 'BW-GF', fov: 0.5, size: 0.6 }); camera(F, L, { p: [-14, -19, 3.8], look: [-14, -22, 1.2], a: 'BW-GF', u: 'BW-GF', fov: 0.5, size: 0.6 });
  /* white body store: high-bay rack */
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { mkLine(L)([[-6 + i * 4, -31, 0], [-6 + i * 4, -31, 9]], 0.12, C.struct, { u: 'BUF-WBS' }); if (i < 3) body(F, [-4 + i * 4, -30.8, 0.4 + j * 3], { a: 'BUF-WBS', u: 'BUF-WBS' }); }
  /* paint shop */
  shed(F, L, { x0: 10, y0: -32, x1: 66, y1: -12, h: 12, bay: 8, u: 'paint' });
  box(F, { c: [24, -22, 0], s: [22, 6, 5], col: [190, 214, 228], a: 'PT-BOOTH', u: 'PT-BOOTH', cut: true, heat: V => V.r('PT-BOOTH', 'temp', 23) });
  box(F, { c: [24, -22, 5], s: [22, 6, 1.6], col: [160, 170, 180], a: 'PT-BOOTH', u: 'PT-BOOTH' }); /* plenum */
  box(F, { c: [46, -22, 0], s: [16, 5.4, 4.2], col: [200, 186, 170], a: 'PT-OVEN', u: 'PT-OVEN', cut: true, heat: V => V.r('PT-OVEN', 'zone', 146) });
  mkLine(L)([[58, -25.5, 0], [58, -25.5, 4], [58, -18.5, 4], [58, -18.5, 0]], 0.4, [230, 230, 200], { a: 'PT-INSP', u: 'PT-INSP' });
  mkLine(L)([[60, -25.5, 0], [60, -25.5, 4], [60, -18.5, 4], [60, -18.5, 0]], 0.4, [230, 230, 200], { a: 'PT-INSP', u: 'PT-INSP' });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { mkLine(L)([[66 + i * 4, -31, 0], [66 + i * 4, -31, 9]], 0.12, C.struct, { u: 'BUF-PBS' }); if (i < 2) body(F, [68 + i * 4, -30.8, 0.4 + j * 3], { a: 'BUF-PBS', u: 'BUF-PBS', col: PAINTS[(i + j) % 5] }); }
  conveyor(F, L, { from: [10, -22, 0.8], to: [74, -22, 0.8], w: 2.2, u: 'paint' });
  /* assembly hall */
  shed(F, L, { x0: -86, y0: 12, x1: 80, y1: 32, h: 10, bay: 8.3, u: 'asm' });
  conveyor(F, L, { from: [74, -22, 0.8], to: [74, 22, 0.8], w: 2.2, u: 'asm' });
  [['ASM-TRIM', 40, 74], ['ASM-CHS', 0, 40], ['ASM-FIN', -40, 0]].forEach(([id, x0, x1]) => { conveyor(F, L, { from: [x1, 22, 0.8], to: [x0, 22, 0.8], w: 2.4, a: id, u: id });
    for (let x = x0 + 4; x < x1; x += 8) [-1, 1].forEach(s => cabinet(F, { at: [x, 22 + s * 2.6, 0], s: [1.6, 0.6, 1.2], col: [200, 160, 70], a: id, u: id })); });
  [16, 24].forEach(x => { box(F, { c: [x, 27, 0], s: [4, 3, 1], col: [80, 84, 90], a: 'ASM-CHS', u: 'ASM-CHS' }); }); /* powertrain sub-assembly */
  mkLine(L)([[-20, 19.4, 0], [-20, 19.4, 2.4], [-20, 21.2, 2.4]], 0.12, C.struct, { a: 'TQ-07', u: 'TQ-07' }); box(F, { c: [-20, 18.6, 0], s: [1, 0.8, 1.6], col: C.blue, a: 'TQ-07', u: 'TQ-07' });
  conveyor(F, L, { from: [-40, 22, 0.8], to: [-74, 22, 0.8], w: 2.4, u: 'EOL-01' });
  box(F, { c: [-64, 22, 0], s: [8, 5, 3.6], col: [190, 200, 210], a: 'EOL-01', u: 'EOL-01', cut: true });
  [-61, -67].forEach(x => cyl(F, [x, 20.6, 0.2], [x, 23.4, 0.2], 0.3, { col: C.dark, a: 'EOL-01', u: 'EOL-01' }, 10));
  /* power */
  transformer(F, L, { at: [-100, 26, 0], a: 'GRID-01', u: 'grid', s: 1.5 }); switchgear(F, L, { at: [-94, 26, 0], n: 5, a: 'GRID-01', u: 'grid' });
  hut(F, L, { at: [-96, 0, 0], s: [12, 7, 4], u: 'site' });
}
function dyn(F, L, t, V, motion) {
  const jph = V.r('ASM-FIN', 'jph', 60); const v = motion ? jph / 60 / 900 : 0;
  for (let k = 0; k < 26; k++) { const s = frac(k / 26 + t * v); const [x, y, seg] = ptAt(s);
    if ((x > -44 && x < -36 && seg === 0) || (x > -30 && x < -22 && seg === 0)) continue; /* the cells hold their own body */
    const painted = seg >= 2 && x > 36 || seg >= 3; const car = seg >= 7; const col = painted ? PAINTS[k % 5] : WHITE;
    const u = seg <= 1 ? 'biw' : seg <= 3 ? 'paint' : seg <= 5 ? 'ASM-TRIM' : seg === 6 ? 'ASM-CHS' : seg === 7 ? 'ASM-FIN' : 'EOL-01';
    body(F, [x, y, 1.0], { col, u, car }); }
  CELLS.forEach(([id, x], c) => { body(F, [x, -22, 1.0], { a: id, u: id });
    [[-2.6, -3.2, 0.9], [2.6, -3.2, 2.2], [-2.6, 3.2, -0.9], [2.6, 3.2, -2.2]].forEach(([dx, dy, th0], r) => { const ph = motion ? Math.sin(t * 1.6 + r + c) : 0; robot(F, L, { at: [x + dx, -22 + dy, 0], th: th0 + Math.PI / 2 * Math.sign(-dy) * 0.6 + ph * 0.35, k: (ph + 1) / 2, a: id, u: id }); }); });
  for (let k = 0; k < 3; k++) { const x = -102 + frac(k / 3 + (motion ? t * 0.08 : 0)) * 26; box(F, { c: [x, -22, 1.3], s: [2.2, 1.4, 0.05], col: [170, 176, 184], a: 'PR-01', u: 'press' }); }
}
function marks(V, t, cut, motion) {
  const out = [];
  CELLS.forEach(([id, x], c) => { if (!cut && motion && Math.sin(t * 9 + c * 2) > 0.3) out.push({ p: [x - 0.6, -22.4, 2.0], kind: 'glow', r: 4, o: 0.9, fill: '#ffd27a' }); out.push(...stackLight([x + 3.4, -16.8, 1.6], V.st(id))); });
  [['ASM-TRIM', 72], ['ASM-CHS', 38], ['ASM-FIN', -2]].forEach(([id, x]) => out.push(...stackLight([x, 25, 2.6], V.st(id))));
  out.push({ p: [59, -22, 1.8], kind: 'glow', r: 6, fill: 'url(#tw-blue)', o: 0.6 });
  return out;
}
const board = {
  title: '3D twin · car plant · press to end-of-line · live', note: '3D model of the plant from the layout (each shop simplified); values from the press, weld, paint and assembly PLCs, the gap and flush station, the defect tunnel and the nutrunners. Bodies move at the live final line rate; robots weld in the R12 and R27 cells.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.6, tmax: 160, shadows: false,
  views: {
    all: { label: 'Plant', tgt: [-12, 0, 2], dist: 175 },
    press: { label: 'Press', assets: ['PR-01'], distK: 1.0 },
    biw: { label: 'Body shop', assets: ['BW-R12', 'BW-R27', 'BW-GF', 'BUF-WBS'], distK: 1.0, pitch: 0.65 },
    cell: { label: 'R12 cell', assets: ['BW-R12'], distK: 1.3, pitch: 0.6 },
    paint: { label: 'Paint', assets: ['PT-BOOTH', 'PT-OVEN', 'PT-INSP', 'BUF-PBS'], distK: 1.0 },
    asm: { label: 'Assembly', assets: ['ASM-TRIM', 'ASM-CHS', 'ASM-FIN', 'TQ-07'], distK: 0.9, pitch: 0.65 },
    eol: { label: 'EOL', assets: ['EOL-01', 'TQ-07'], distK: 1.2 },
  },
  tags: { press: 'Tandem press line 1', biw: 'Body-in-white', paint: 'Paint shop', asm: 'Trim, chassis and final', eol: 'End-of-line test' },
  calls: {
    all: [['BW-R12', 'expel', 'R12 expulsion'], ['PT-INSP', 'dpu', 'Paint DPU'], ['TQ-07', 'nok', 'C-07 NOK'], ['BW-GF', 'flush', 'Flush'], ['ASM-FIN', 'jph', 'Final line JPH'], ['PR-01', 'spm', 'Press SPM']],
    press: [['PR-01', 'spm', 'Strokes a minute'], ['PR-01', 'load', 'Load'], ['PR-01', 'oee', 'OEE'], ['PR-01', 'change', 'Die change']],
    biw: [['BW-R12', 'expel', 'R12 expulsion'], ['BW-R12', 'tip', 'R12 tip wear'], ['BW-R27', 'current', 'R27 current'], ['BW-GF', 'gap', 'Gap'], ['BW-GF', 'flush', 'Flush'], ['BUF-WBS', 'bodies', 'WBS bodies']],
    cell: [['BW-R12', 'current', 'Weld current'], ['BW-R12', 'expel', 'Expulsion'], ['BW-R12', 'tip', 'Tip wear'], ['BW-R12', 'dress', 'Tip dress quality']],
    paint: [['PT-BOOTH', 'temp', 'Booth temp'], ['PT-BOOTH', 'rh', 'Booth RH'], ['PT-BOOTH', 'down', 'Downdraft'], ['PT-OVEN', 'zone', 'Oven zone'], ['PT-INSP', 'dirt', 'Dirt DPU'], ['PT-INSP', 'ftr', 'First time right']],
    asm: [['ASM-TRIM', 'jph', 'Trim JPH'], ['ASM-CHS', 'jph', 'Chassis JPH'], ['ASM-FIN', 'jph', 'Final JPH'], ['ASM-FIN', 'stops', 'Final stops'], ['ASM-FIN', 'andon', 'Andon calls'], ['TQ-07', 'nok', 'C-07 NOK']],
    eol: [['EOL-01', 'ftt', 'First time through'], ['EOL-01', 'leak', 'Water leak'], ['EOL-01', 'roll', 'Roll test'], ['TQ-07', 'nm', 'C-07 torque'], ['TQ-07', 'angle', 'C-07 angle']],
  },
  info: { all: ['Car plant · press to end-of-line', 'Panels are pressed, welded into a body by the robot cells and measured for gap and flush; the body is painted, then trimmed, married to the powertrain and finished, and every car is tested at end of line.',
    [['PR-01', 'oee', 'Press OEE'], ['BW-GF', 'ok', 'Gap and flush OK'], ['PT-INSP', 'ftr', 'Paint first time right'], ['ASM-FIN', 'jph', 'Final JPH'], ['EOL-01', 'ftt', 'EOL first time through'], ['GRID-01', 'kwhcar', 'kWh a car']]] },
  watch: { all: 'Expulsion rising in R12 with tip wear above 80 % and dress quality falling is the tip dresser, not the weld schedule: change the dresser cutter before raising current.' },
  flowNote: 'Bodies move at the live final line rate',
};
export default twinBoards({ 'twin-car-plant': board });
