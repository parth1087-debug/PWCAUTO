/* Navya Tyres, Chennai plant: 3D twins of press row 6 (five dual-cavity curing presses opening and closing on their
   cure cycle), the mixing hall (two Banbury mixers with batch-off), components and building (triplex extruder, steel
   cord calender, building machine and the green tyre camera), final finish (uniformity machine and sidewall camera)
   and the utilities (boiler, nitrogen, air, chilled water, power). Stack lights follow each machine's live state. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, add } from './twin-geo.js';
import { shed, conveyor, camera, cabinet, stackLight, compressor, chiller, switchgear, transformer, tank, coolingTower, coolingTowerDyn, dgSet, roofSolar } from './twin-kit.js';
import { chimney, hVessel } from './twin-energy.js';
import { pipe, floorQuad, hut } from './twin-process.js';

const RUB = [40, 40, 44], GREEN_T = [92, 88, 84];
/** Tyre lying flat (axis z) or standing (axis x) at p: rim radius r0, section half-width w. */
const tyre = (F, p, { r = 0.33, w = 0.11, a, u, col = RUB, ax = [0, 0, 1], seg = 14 }) => lathe(F, { o: add(p, ax[2] ? [0, 0, -w] : [-w, 0, 0]), ax, prof: [[r, 0], [r + 0.18, -0.02], [r + 0.3, w * 0.4], [r + 0.3, w * 1.6], [r + 0.18, w * 2 + 0.02], [r, w * 2]], seg, cap0: false, col, a, u });

/* ================= press row 6 · five dual-cavity curing presses ================= */
const PRESSES = [['CP-112', -10], ['CP-113', -5], ['CP-114', 0], ['CP-115', 5], ['CP-116', 10]];
const real = id => id === 'CP-114' || id === 'CP-115';
function press(F, L, { x, a, u }) {
  box(F, { c: [x, 0, 0], s: [4.2, 2.8, 0.6], col: C.dark, a, u });
  [-1.9, 1.9].forEach(dx => box(F, { c: [x + dx, 0.9, 0.6], s: [0.35, 0.6, 3.6], col: [190, 70, 60], a, u })); /* side frames */
  box(F, { c: [x, 0.9, 4.0], s: [4.2, 0.7, 0.5], col: [190, 70, 60], a, u }); /* crosshead beam behind */
  [-1, 1].forEach(dx => { lathe(F, { o: [x + dx, 0, 0.6], prof: [[0.82, 0], [0.82, 0.5], [0.2, 0.5]], seg: 16, cap0: true, cap1: true, col: [150, 156, 166], a, u, cut: true, heat: V => V.r(a, 'platen_temp', 172) });
    cyl(F, [x + dx, 0, 1.1], [x + dx, 0, 1.45], 0.22, { col: [90, 90, 96], a, u, onlyCut: true, heat: V => V.r(a, 'platen_temp', 172) }, 10); }); /* bladder well */
  box(F, { c: [x, -1.9, 0], s: [3.8, 1.0, 1.3], col: [200, 204, 208], a, u }); /* loader stand */
  box(F, { c: [x + 2.4, 0.6, 0], s: [0.6, 0.6, 1.8], col: [200, 204, 208], a, u }); /* PLC and valve panel */
}
function pressDyn(F, L, t, V, { x, a, u, k, motion }) {
  const cyc = 18; const ph = motion ? ((t + k * 3.7) % cyc) / cyc : 0.3; /* 0..0.12 opening, 0.12..0.2 load, 0.2..0.28 closing, then cure */
  const lift = ph < 0.12 ? ph / 0.12 : ph < 0.2 ? 1 : ph < 0.28 ? 1 - (ph - 0.2) / 0.08 : 0;
  const z = 1.1 + lift * 1.6, tilt = lift * 0.25;
  [-1, 1].forEach(dx => { lathe(F, { o: [x + dx, -tilt, z], prof: [[0.82, 0], [0.82, 0.45], [0.45, 0.7], [0.2, 0.75]], seg: 16, cap0: true, cap1: true, col: [176, 180, 188], a, u });
    if (lift > 0.2) tyre(F, [x + dx, 0, 1.25], { a, u, col: ph < 0.2 && ph > 0.12 ? GREEN_T : RUB }); });
  box(F, { c: [x, -tilt * 0.5 + 0.4, z + 0.75], s: [3.6, 0.5, 0.35], col: [190, 70, 60], a, u });
  [-1, 1].forEach(dx => mkLine(L)([[x + dx * 1.9, 0.9, 4.0], [x + dx * 1.6, -tilt * 0.5 + 0.4, z + 0.9]], 0.18, C.steel, { a, u }));
  /* loader arm with a green tyre waiting; the unloader takes the cured tyre to the belt */
  const lz = 2.2 + (ph < 0.2 && ph > 0.12 ? -0.8 : 0); tyre(F, [x - 1, -1.9, lz], { a, u, col: GREEN_T }); tyre(F, [x + 1, -1.9, lz], { a, u, col: GREEN_T });
  return { lift, ph };
}
function scenePress(F, L) {
  floorQuad(F, -16, -8, 16, 8, 'row');
  shed(F, L, { x0: -14, y0: -6, x1: 14, y1: 6, h: 9, bay: 7, u: 'row' });
  PRESSES.forEach(([id, x]) => press(F, L, { x, a: real(id) ? id : undefined, u: real(id) ? id : 'row' }));
  pipe(L, [[-13, 2.2, 5.2], [13, 2.2, 5.2]], { u: 'row', w: 0.16, col: [220, 200, 160], flow: 'steam' });
  pipe(L, [[-13, 2.6, 5.2], [13, 2.6, 5.2]], { u: 'row', w: 0.12, col: [170, 190, 210], flow: 'gas' });
  pipe(L, [[-13, 3.0, 5.2], [13, 3.0, 5.2]], { u: 'row', w: 0.12, col: [120, 140, 160], flow: 'water' });
  PRESSES.forEach(([, x]) => pipe(L, [[x, 2.2, 5.2], [x, 1.4, 4.6], [x, 1.4, 1]], { u: 'row', w: 0.08, col: [220, 200, 160] }));
  conveyor(F, L, { from: [-13, 3.6, 0.9], to: [13, 3.6, 0.9], w: 0.9, u: 'row' }); /* cured tyre take-away */
  conveyor(F, L, { from: [-13, -3.6, 0.9], to: [13, -3.6, 0.9], w: 0.9, u: 'row' }); /* green tyre supply */
}
function dynPress(F, L, t, V, motion) {
  PRESSES.forEach(([id, x], k) => pressDyn(F, L, t, V, { x, a: real(id) ? id : undefined, u: real(id) ? id : 'row', k, motion }));
  for (let i = 0; i < 6; i++) { const s = ((motion ? t * 0.06 : 0) + i / 6) % 1; tyre(F, [-13 + s * 26, 3.6, 1.2], { a: undefined, u: 'row', ax: [0, 0, 1] }); tyre(F, [13 - s * 26, -3.6, 1.2], { u: 'row', col: GREEN_T }); }
}
const marksPress = V => PRESSES.flatMap(([id, x]) => stackLight([x + 2.4, 0.6, 1.8], real(id) ? (V.st(id) === 'bad' ? 'bad' : V.st(id) === 'warn' ? 'warn' : 'good') : 'good'));
const cureCalls = id => [[id, 'platen_temp', `${id.slice(3)} platen`], [id, 'bladder_p', `${id.slice(3)} bladder`], [id, 'steam_cure', `${id.slice(3)} steam a cure`]];
const boardPress = {
  title: '3D twin · press row 6 · five dual-cavity curing presses · live', note: 'Press row 6 from the layout: CP-112 to CP-116 with the green tyre supply and the cured tyre belt. The presses open, load and close on a shortened cure cycle; CP-114 and CP-115 carry live values (the others are drawn for context). Cutaway shows the platens and bladder wells at their live temperature.',
  build: scenePress, dyn: dynPress, marks: marksPress, yaw: -0.45, pitch: 0.5, tmax: 200, shadows: false,
  views: { all: { label: 'Row 6', distK: 0.9 }, 'CP-114': { label: 'CP-114', assets: ['CP-114'], distK: 1.6 }, 'CP-115': { label: 'CP-115', assets: ['CP-115'], distK: 1.6 } },
  tags: { 'CP-114': 'Press 114 · dual cavity', 'CP-115': 'Press 115 · dual cavity' },
  calls: { all: [...cureCalls('CP-114'), ['CP-115', 'platen_temp', '115 platen'], ['CP-115', 'steam_cure', '115 steam a cure'], ['CP-114', 'cycle', '114 cure cycle']], 'CP-114': [...cureCalls('CP-114'), ['CP-114', 'cycle', 'Cure cycle']], 'CP-115': [...cureCalls('CP-115'), ['CP-115', 'cycle', 'Cure cycle']] },
  info: { all: ['Curing press row 6', 'Each dual-cavity press cures two tyres at a time: the green tyre is loaded on the bladder, the press closes, steam heats the platens and nitrogen pressurises the bladder; at the end of the cycle the press opens and the unloader takes the tyres to the belt.',
    [['CP-114', 'platen_temp', 'CP-114 platen'], ['CP-114', 'bladder_p', 'CP-114 bladder'], ['CP-114', 'steam_cure', 'CP-114 steam a cure'], ['CP-115', 'platen_temp', 'CP-115 platen'], ['CP-115', 'bladder_p', 'CP-115 bladder'], ['CP-115', 'steam_cure', 'CP-115 steam a cure']]] },
  flows: [['Steam', 'steam'], ['Nitrogen', 'gas'], ['Cooling water', 'water']],
  watch: { all: 'Steam per cure creeping up on one press with the platen temperature normal is a passing steam trap or a leaking bladder valve: check the trap before the bladder.' },
};

/* ================= mixing hall · two Banbury mixers ================= */
const MX = [['MX-01', -6], ['MX-02', 6]];
function banbury(F, L, { x, a, u }) {
  [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([dx, dy]) => mkLine(L)([[x + dx, dy, 0], [x + dx, dy, 9]], 0.25, C.struct, { a, u }));
  [3, 6, 9].forEach(z => quad(F, [[x - 2.4, -2.4, z], [x + 2.4, -2.4, z], [x + 2.4, 2.4, z], [x - 2.4, 2.4, z]], { col: [150, 156, 164], a, u, bias: -2 }));
  box(F, { c: [x, 0, 3.2], s: [2.6, 2.2, 2.0], col: [96, 120, 150], a, u, cut: true, heat: V => V.r(a, 'batch_temp', 110) });
  [-0.5, 0.5].forEach(dx => cyl(F, [x + dx, -1.0, 4.2], [x + dx, 1.0, 4.2], 0.45, { col: C.steel, a, u, onlyCut: true, heat: V => V.r(a, 'batch_temp', 110) }, 10));
  box(F, { c: [x, 0, 5.2], s: [1.6, 1.6, 2.2], col: [96, 120, 150], a, u }); /* hopper and ram housing */
  cyl(F, [x, 0, 7.4], [x, 0, 10.5], 0.35, { col: C.steel, a, u }, 10); /* ram cylinder */
  box(F, { c: [x + 2.8, 0, 3.2], s: [1.8, 2.6, 2.0], col: C.blue, a, u }); /* gearbox and motor */
  box(F, { c: [x, 0, 0], s: [3.4, 2.4, 1.4], col: [140, 150, 160], a, u }); /* twin-screw sheeter */
  conveyor(F, L, { from: [x, -1.4, 1.4], to: [x, -8, 1.4], w: 1.2, a, u });
  box(F, { c: [x, -12, 0], s: [3, 7, 3.6], col: [200, 204, 208], a, u }); /* batch-off festoon cooler */
  for (let k = 0; k < 8; k++) quad(F, [[x - 1.2, -15 + k * 0.8, 3.7], [x + 1.2, -15 + k * 0.8, 3.7], [x + 1.2, -15 + k * 0.8, 1.2], [x - 1.2, -15 + k * 0.8, 1.2]], { col: RUB, a, u, onlyCut: true });
  conveyor(F, L, { from: [x - 2, 2.6, 9.2], to: [x - 2, 8, 11], w: 0.8, a, u, flow: 'pellet' }); /* carbon black and chemicals feed */
}
function sceneMix(F, L) {
  floorQuad(F, -14, -18, 14, 12, 'hall');
  shed(F, L, { x0: -12, y0: -16, x1: 12, y1: 10, h: 12, bay: 6.5, u: 'hall' });
  MX.forEach(([id, x]) => banbury(F, L, { x, a: id, u: id }));
  [-4, 0, 4].forEach(x => tank(F, L, { at: [x, 14, 0], r: 1.4, h: 8, cone: 1.4, roof: 0.4, col: [60, 60, 64], u: 'hall', legsH: 2 })); /* carbon black silos */
}
const dynMix = (F, L, t, V, motion) => MX.forEach(([id, x]) => { const s = motion ? (t * 0.15) % 1 : 0; for (let k = 0; k < 3; k++) box(F, { c: [x, -1.6 - ((s + k / 3) % 1) * 6.4, 1.5], s: [1.0, 1.2, 0.1], col: RUB, a: id, u: id }); });
const marksMix = V => MX.flatMap(([id, x]) => stackLight([x + 2.8, 1.3, 4.2], V.st(id)));
const mixCalls = id => [[id, 'batch_temp', 'Batch drop temp'], [id, 'kwh_batch', 'Energy a batch'], [id, 'mooney', 'Mooney'], [id, 'power', 'Motor power']];
const boardMix = {
  title: '3D twin · mixing hall · Banbury mixers MX-01 and MX-02 · live', note: 'The two internal mixers on their three-floor structure with the ram, chamber, sheeter and batch-off cooler. Cutaway opens the chamber and rotors at the live batch temperature.',
  build: sceneMix, dyn: dynMix, marks: marksMix, yaw: -0.5, pitch: 0.45, tmax: 160, shadows: false,
  views: { all: { label: 'Mixing', distK: 0.95 }, 'MX-01': { label: 'MX-01', assets: ['MX-01'], distK: 1.2 }, 'MX-02': { label: 'MX-02', assets: ['MX-02'], distK: 1.2 } },
  tags: { 'MX-01': 'MX-01 · final batch', 'MX-02': 'MX-02 · master batch' },
  calls: { all: [['MX-01', 'batch_temp', 'MX-01 drop temp'], ['MX-01', 'mooney', 'MX-01 Mooney'], ['MX-01', 'kwh_batch', 'MX-01 kWh a batch'], ['MX-02', 'batch_temp', 'MX-02 drop temp'], ['MX-02', 'mooney', 'MX-02 Mooney'], ['MX-02', 'kwh_batch', 'MX-02 kWh a batch']], 'MX-01': mixCalls('MX-01'), 'MX-02': mixCalls('MX-02') },
  info: { all: ['Mixing hall', 'Rubber, carbon black, oil and chemicals are weighed into the hopper; the ram presses them into the chamber where the rotors mix to the drop temperature. The batch drops to the twin-screw sheeter and is cooled on the batch-off festoon.',
    [['MX-01', 'batch_temp', 'MX-01 drop temp'], ['MX-01', 'mooney', 'MX-01 Mooney'], ['MX-01', 'kwh_batch', 'MX-01 energy'], ['MX-02', 'batch_temp', 'MX-02 drop temp'], ['MX-02', 'mooney', 'MX-02 Mooney'], ['MX-02', 'kwh_batch', 'MX-02 energy']]] },
  flows: [['Carbon black and chemicals', 'pellet']],
  watch: { all: 'A drop temperature above 118 °C on the final batch risks scorch: check the chamber cooling water before slowing the rotors.' },
};

/* ================= components and building ================= */
function sceneBuild(F, L) {
  floorQuad(F, -30, -12, 30, 14, 'hall');
  shed(F, L, { x0: -28, y0: -10, x1: 28, y1: 12, h: 10, bay: 7, u: 'hall' });
  /* triplex extruder and tread line */
  [[-25, -6, 0.6], [-25, -3.5, 0.9], [-25, -1, 1.2]].forEach(([x, y, r]) => { cyl(F, [x, y, 1.6], [x + 5, -3.5, 1.6], r * 0.6, { col: [96, 120, 150], a: 'EX-01', u: 'EX-01', cut: true, heat: V => V.r('EX-01', 'melt_temp', 110) }, 12); box(F, { c: [x - 1.2, y, 0], s: [2, 1.6, 1.4], col: C.blue, a: 'EX-01', u: 'EX-01' }); });
  box(F, { c: [-19, -3.5, 0], s: [2.2, 2.2, 2.4], col: [170, 176, 184], a: 'EX-01', u: 'EX-01' }); /* triplex head */
  conveyor(F, L, { from: [-18, -3.5, 1.1], to: [4, -3.5, 1.1], w: 1.0, a: 'EX-01', u: 'EX-01' });
  box(F, { c: [-8, -3.5, 0], s: [6, 1.6, 2.2], col: [120, 170, 200], a: 'EX-01', u: 'EX-01' }); /* cooling tank */
  box(F, { c: [5, -3.5, 0], s: [1.6, 1.6, 1.8], col: [210, 120, 50], a: 'EX-01', u: 'EX-01' }); /* skiver and cutter */
  /* steel cord calender with creel */
  box(F, { c: [-20, 7, 0], s: [8, 4, 2.4], col: [200, 204, 208], a: 'CAL-01', u: 'CAL-01' }); /* creel */
  [0, 1, 2, 3].forEach(k => cyl(F, [-12, 5.6, 1.2 + k * 0.7], [-12, 8.4, 1.2 + k * 0.7], 0.32, { col: C.steel, a: 'CAL-01', u: 'CAL-01' }, 12));
  [5.4, 8.6].forEach(y => box(F, { c: [-12, y, 0], s: [1.2, 0.4, 4.2], col: [80, 130, 110], a: 'CAL-01', u: 'CAL-01' }));
  conveyor(F, L, { from: [-11, 7, 1.0], to: [-2, 7, 1.0], w: 2.4, a: 'CAL-01', u: 'CAL-01' });
  lathe(F, { o: [0, 6, 1.6], ax: [0, 1, 0], prof: [[0.4, 0], [1.2, 0], [1.2, 2.2], [0.4, 2.2]], seg: 16, cap0: true, cap1: true, col: [60, 66, 72], a: 'CAL-01', u: 'CAL-01' });
  /* building machine with servicer and green tyre camera */
  box(F, { c: [16, 4, 0], s: [3, 2.4, 2.2], col: [214, 218, 222], a: 'TBM-07', u: 'TBM-07' });
  cyl(F, [13.5, 4, 1.8], [12.0, 4, 1.8], 0.15, { col: C.steel, a: 'TBM-07', u: 'TBM-07' }, 8);
  box(F, { c: [16, 0.6, 0], s: [4, 1.6, 1.8], col: [200, 204, 208], a: 'TBM-07', u: 'TBM-07' }); /* servicer */
  conveyor(F, L, { from: [10, 4, 0.9], to: [10, -6, 0.9], w: 1.0, a: 'TBM-07', u: 'TBM-07' });
  box(F, { c: [10, -6, 0], s: [2.4, 2.4, 2.6], col: [180, 186, 192], a: 'VIS-GT-01', u: 'TBM-07', cut: true });
  camera(F, L, { p: [10, -6, 3.2], look: [10, -6, 1], a: 'VIS-GT-01', u: 'TBM-07', fov: 0.7, size: 0.6 });
  cabinet(F, { at: [20, 4, 0], s: [1.2, 0.6, 2], a: 'TBM-07', u: 'TBM-07' });
}
function dynBuild(F, L, t, V, motion) {
  const th = motion ? t * 2 : 0; lathe(F, { o: [12, 4, 1.8], ax: [-1, 0, 0], prof: [[0.5, 0], [0.62, 0], [0.62, 0.8], [0.5, 0.8]], seg: 16, cap0: true, cap1: true, rot: th, stripe: 4, col: GREEN_T, a: 'TBM-07', u: 'TBM-07' });
  for (let k = 0; k < 4; k++) { const s = ((motion ? t * 0.08 : 0) + k / 4) % 1; box(F, { c: [-18 + s * 22, -3.5, 1.15], s: [1.4, 0.4, 0.1], col: RUB, a: 'EX-01', u: 'EX-01' }); }
  const s = motion ? (t * 0.1) % 1 : 0.5; tyre(F, [10, 4 - s * 10, 1.3], { u: 'TBM-07', col: GREEN_T });
}
const marksBuild = V => [...stackLight([-19, -2, 2.4], V.st('EX-01')), ...stackLight([-20, 9.2, 2.4], V.st('CAL-01')), ...stackLight([17.6, 5.4, 2.2], V.st('TBM-07')), ...stackLight([11.4, -4.6, 2.6], V.st('VIS-GT-01'))];
const boardBuild = {
  title: '3D twin · components and building · triplex extruder, calender, building machine · live', note: 'The tread line from the triplex extruder head through the cooling tank to the skiver; the steel cord calender with its creel and wind-up; building machine 7 with the green tyre camera that checks each tyre before it goes to curing.',
  build: sceneBuild, dyn: dynBuild, marks: marksBuild, yaw: -0.5, pitch: 0.55, tmax: 140, shadows: false,
  views: { all: { label: 'Building', tgt: [-3, 1, 1], dist: 52, yaw: -0.4, pitch: 0.6 }, 'EX-01': { label: 'Extruder', assets: ['EX-01'], distK: 1.1 }, 'CAL-01': { label: 'Calender', assets: ['CAL-01'], distK: 1.2 }, 'TBM-07': { label: 'TBM-07', assets: ['TBM-07', 'VIS-GT-01'], distK: 1.3 } },
  tags: { 'EX-01': 'Triplex extruder · tread', 'CAL-01': 'Steel cord calender', 'TBM-07': 'Builder 7 and green tyre camera' },
  calls: { all: [['EX-01', 'weight', 'Tread weight'], ['EX-01', 'melt_temp', 'Melt temperature'], ['CAL-01', 'gauge', 'Calender gauge'], ['CAL-01', 'epdm', 'Ends a dm'], ['TBM-07', 'gt_weight', 'Green tyre weight'], ['VIS-GT-01', 'reject_ppm', 'Camera rejects']],
    'EX-01': [['EX-01', 'weight', 'Tread weight'], ['EX-01', 'melt_temp', 'Melt temperature'], ['EX-01', 'screw_rpm', 'Screw speed'], ['EX-01', 'splice', 'Splice']],
    'CAL-01': [['CAL-01', 'gauge', 'Gauge'], ['CAL-01', 'epdm', 'Ends a dm'], ['CAL-01', 'tension_spread', 'Tension spread']],
    'TBM-07': [['TBM-07', 'cycle', 'Cycle time'], ['TBM-07', 'gt_weight', 'Green tyre weight'], ['VIS-GT-01', 'reject_ppm', 'Camera rejects'], ['VIS-GT-01', 'confidence', 'Camera confidence']] },
  info: { all: ['Components and building', 'Tread from the triplex extruder and steel cord plies from the calender are cut and booked; the building machine lays them on the drum into a green tyre, which the camera checks before curing.',
    [['EX-01', 'weight', 'Tread weight'], ['EX-01', 'splice', 'Splice'], ['CAL-01', 'gauge', 'Calender gauge'], ['TBM-07', 'cycle', 'Builder cycle'], ['TBM-07', 'gt_weight', 'Green tyre weight'], ['VIS-GT-01', 'reject_ppm', 'Camera rejects']]] },
  watch: { all: 'Tread weight drifting with melt temperature rising means the extruder is running hot: check the barrel cooling before changing screw speed.' },
};

/* ================= final finish ================= */
function sceneFinish(F, L) {
  floorQuad(F, -16, -8, 16, 8, 'fin');
  shed(F, L, { x0: -14, y0: -6, x1: 14, y1: 6, h: 8, bay: 7, u: 'fin' });
  conveyor(F, L, { from: [-14, 0, 0.9], to: [-4, 0, 0.9], w: 1.0, u: 'fin' });
  box(F, { c: [-1, 0, 0], s: [5, 3.2, 3.4], col: [214, 218, 222], a: 'UF-03', u: 'UF-03', cut: true });
  [-1, 1].forEach(dy => box(F, { c: [-1, dy * 2.1, 0], s: [1.4, 0.8, 2.2], col: C.blue, a: 'UF-03', u: 'UF-03' }));
  box(F, { c: [-1, 0, 3.4], s: [2, 1.4, 0.9], col: C.dark, a: 'UF-03', u: 'UF-03' });
  conveyor(F, L, { from: [2, 0, 0.9], to: [14, 0, 0.9], w: 1.0, u: 'fin' });
  box(F, { c: [8, 0, 0], s: [3, 3, 3], col: [180, 186, 192], a: 'VIS-SW-01', u: 'VIS-SW-01', cut: true });
  camera(F, L, { p: [8, -1.4, 2.4], look: [8, 0, 1.2], a: 'VIS-SW-01', u: 'VIS-SW-01', fov: 0.6, size: 0.5 });
  camera(F, L, { p: [8, 1.4, 2.4], look: [8, 0, 1.2], a: 'VIS-SW-01', u: 'VIS-SW-01', fov: 0.6, size: 0.5 });
  conveyor(F, L, { from: [10, 0, 0.9], to: [12, -5, 0.6], w: 0.9, u: 'fin' }); /* reject spur */
}
function dynFinish(F, L, t, V, motion) {
  for (let k = 0; k < 6; k++) { const s = ((motion ? t * 0.05 : 0) + k / 6) % 1; const x = -14 + s * 28; if (x > -3.6 && x < 1.6) continue; tyre(F, [x, 0, 1.2], { u: 'fin' }); }
  tyre(F, [-1, 0, 1.8], { a: 'UF-03', u: 'UF-03', ax: [0, 1, 0], seg: 16 }); /* tyre spinning on the uniformity rig (seen in Cutaway) */
}
const marksFinish = V => [...stackLight([1.2, 1.4, 3.4], V.st('UF-03')), ...stackLight([9.4, 1.4, 3], V.st('VIS-SW-01'))];
const boardFinish = {
  title: '3D twin · final finish line 1 · uniformity and sidewall camera · live', note: 'Cured tyres run through uniformity and balance machine UF-03, then the sidewall and DOT code camera; rejects go down the spur.',
  build: sceneFinish, dyn: dynFinish, marks: marksFinish, yaw: -0.5, pitch: 0.5, tmax: 80, shadows: false,
  views: { all: { label: 'Finish', distK: 0.9 }, 'UF-03': { label: 'UF-03', assets: ['UF-03'], distK: 1.4 }, 'VIS-SW-01': { label: 'Camera', assets: ['VIS-SW-01'], distK: 1.6 } },
  tags: { 'UF-03': 'Uniformity and balance', 'VIS-SW-01': 'Sidewall and DOT camera' },
  calls: { all: [['UF-03', 'rfv', 'Radial force variation'], ['UF-03', 'conicity', 'Conicity'], ['UF-03', 'reject_pct', 'UF rejects'], ['VIS-SW-01', 'reject_ppm', 'Camera rejects'], ['VIS-SW-01', 'confidence', 'Camera confidence'], ['VIS-SW-01', 'false_rej', 'False rejects']],
    'UF-03': [['UF-03', 'rfv', 'RFV'], ['UF-03', 'conicity', 'Conicity'], ['UF-03', 'reject_pct', 'Rejects']], 'VIS-SW-01': [['VIS-SW-01', 'reject_ppm', 'Rejects'], ['VIS-SW-01', 'confidence', 'Confidence'], ['VIS-SW-01', 'false_rej', 'False rejects']] },
  info: { all: ['Final finish line 1', 'Every tyre is spun on the uniformity machine for radial force and conicity, balanced, then imaged on both sidewalls for blemishes and the DOT code before dispatch.',
    [['UF-03', 'rfv', 'RFV'], ['UF-03', 'conicity', 'Conicity'], ['UF-03', 'reject_pct', 'UF rejects'], ['VIS-SW-01', 'reject_ppm', 'Camera rejects'], ['VIS-SW-01', 'confidence', 'Camera confidence'], ['VIS-SW-01', 'false_rej', 'False rejects']]] },
  watch: { all: 'Conicity rejects in a run from one press point to a mould or bladder problem on that press, not to the uniformity machine.' },
};

/* ================= utilities ================= */
function sceneUtil(F, L) {
  floorQuad(F, -30, -14, 30, 16, 'yard');
  hVessel(F, L, { at: [-20, 0, 2.6], len: 9, r: 1.9, a: 'BLR-01', u: 'BLR-01', col: [200, 196, 188], heat: () => 190, cut: true });
  box(F, { c: [-26, 0, 0], s: [2.4, 3, 3.6], col: [180, 120, 80], a: 'BLR-01', u: 'BLR-01' });
  chimney(F, { at: [-14, 3.5, 0], h: 18, r: 0.8, a: 'BLR-01', u: 'BLR-01' });
  [-1.2, 1.2].forEach(dx => tank(F, L, { at: [-4 + dx, -8, 0], r: 0.9, h: 4.4, roof: 0.4, col: C.white, a: 'N2-02', u: 'N2-02' }));
  tank(F, L, { at: [0, -8, 0], r: 1.2, h: 5, roof: 0.6, col: [170, 196, 220], a: 'N2-02', u: 'N2-02' });
  compressor(F, L, { at: [8, -8, 0], a: 'AC-01', u: 'AC-01', s: 1.3 });
  chiller(F, L, { at: [8, 4, 0], a: 'CH-01', u: 'CH-01', s: 1.3 });
  coolingTower(F, L, { at: [16, 10, 0], cells: 2, a: 'CT-01', u: 'CH-01' });
  transformer(F, L, { at: [22, -8, 0], a: 'TR-01', u: 'power', s: 1.3 }); switchgear(F, L, { at: [27, -8, 0], n: 4, a: 'INC-01', u: 'power' });
  dgSet(F, L, { at: [22, 0, 0], a: 'DG-01', u: 'power' });
  roofSolar(F, L, { at: [-8, 10, 0], w: 18, d: 8, h: 6, a: 'PV-01', u: 'PV-01', rows: 4 });
  pipe(L, [[-20, 0, 5], [-20, 6, 6], [30, 6, 6]], { a: 'BLR-01', u: 'BLR-01', col: [220, 200, 160], flow: 'steam' });
  pipe(L, [[0, -8, 5], [0, -4, 6.4], [30, -4, 6.4]], { a: 'N2-02', u: 'N2-02', col: [170, 190, 210], flow: 'gas' });
  pipe(L, [[8, -8, 2.4], [8, -4.6, 5.8], [30, -4.6, 5.8]], { a: 'AC-01', u: 'AC-01', col: [180, 190, 200], flow: 'air' });
  pipe(L, [[8, 4, 2.4], [8, 2, 5.4], [30, 2, 5.4]], { a: 'CH-01', u: 'CH-01', col: [79, 179, 217], flow: 'chw' });
}
const dynUtil = (F, L, t, V, motion) => coolingTowerDyn(F, L, t, { at: [16, 10, 0], cells: 2, a: 'CT-01', u: 'CH-01', rpm: motion ? 3 : 0 });
const marksUtil = (V, t, cut) => cut ? [] : [{ p: [-14, 3.5, 19], kind: 'steam', r: 1 + 0.2 * Math.sin(t), o: 0.3 }, { p: [16, 10, 6.5], kind: 'steam', r: 2 + 0.3 * Math.sin(t), o: 0.3 }];
const boardUtil = {
  title: '3D twin · Chennai utilities · steam, nitrogen, air, chilled water and power · live', note: 'Boiler 1 and the steam header to the presses, the PSA nitrogen plant for the bladders, the VSD screw compressor, the 400 TR chiller and cooling tower, the incomer, transformer, DG set and the rooftop solar.',
  build: sceneUtil, dyn: dynUtil, marks: marksUtil, yaw: -0.5, pitch: 0.55, tmax: 220, shadows: false,
  views: { all: { label: 'Utilities', distK: 0.85 }, 'BLR-01': { label: 'Boiler', assets: ['BLR-01'], distK: 1.2 }, 'N2-02': { label: 'Nitrogen', assets: ['N2-02'], distK: 1.5 }, 'AC-01': { label: 'Air', assets: ['AC-01'], distK: 1.8 }, 'CH-01': { label: 'Chiller', assets: ['CH-01', 'CT-01'], distK: 1.2 }, power: { label: 'Power', assets: ['TR-01', 'INC-01', 'DG-01'], distK: 1.2 }, 'PV-01': { label: 'Solar', assets: ['PV-01'], distK: 1.2 } },
  tags: { 'BLR-01': 'Boiler 1 · 16 t/h', 'N2-02': 'PSA nitrogen', 'CH-01': 'Chiller and tower', power: 'Incomer, TR and DG', 'PV-01': 'Rooftop solar 4 MWp' },
  calls: { all: [['BLR-01', 'efficiency', 'Boiler efficiency'], ['BLR-01', 'condensate', 'Condensate return'], ['N2-02', 'purity', 'N₂ purity'], ['AC-01', 'kw_cfm', 'Air kW/cfm'], ['CH-01', 'cop', 'Chiller COP'], ['TR-01', 'load', 'Transformer load']],
    'BLR-01': [['BLR-01', 'steam', 'Steam'], ['BLR-01', 'efficiency', 'Efficiency'], ['BLR-01', 'condensate', 'Condensate return'], ['BLR-01', 'o2', 'Flue O₂']],
    'N2-02': [['N2-02', 'flow', 'Flow'], ['N2-02', 'purity', 'Purity'], ['N2-02', 'kwh_nm3', 'kWh/Nm³']], 'AC-01': [['AC-01', 'pressure', 'Pressure'], ['AC-01', 'load', 'Load'], ['AC-01', 'kw_cfm', 'kW/cfm']],
    'CH-01': [['CH-01', 'supply', 'Supply'], ['CH-01', 'cop', 'COP'], ['CT-01', 'approach', 'Tower approach']], power: [['INC-01', 'kva', 'Demand'], ['INC-01', 'pf', 'Power factor'], ['TR-01', 'oil_temp', 'TR oil'], ['DG-01', 'load', 'DG load']],
    'PV-01': [['PV-01', 'power', 'Solar power'], ['PV-01', 'pr', 'Performance ratio']] },
  info: { all: ['Chennai utilities', 'Steam cures the tyres and nitrogen fills the bladders; compressed air and chilled water serve the whole plant. The grid incomer, rooftop solar and the DG set supply power.',
    [['BLR-01', 'steam', 'Steam'], ['BLR-01', 'efficiency', 'Boiler efficiency'], ['N2-02', 'flow', 'Nitrogen'], ['AC-01', 'power', 'Air power'], ['CH-01', 'kw', 'Chiller power'], ['INC-01', 'kva', 'Demand']]] },
  flows: [['Steam', 'steam'], ['Nitrogen', 'gas'], ['Air', 'air'], ['Chilled water', 'chw']],
  watch: { all: 'Boiler efficiency falling with condensate return below 65 % is lost condensate from the press row: survey the traps before tuning the burner.' },
};

export default twinBoards({ 'twin-cure': boardPress, 'twin-mix': boardMix, 'twin-build': boardBuild, 'twin-finish': boardFinish, 'twin-tyre-util': boardUtil });
