/* Factory OEE: 3D twins of the bottle line (rinser to case packer with both cameras, in one twin), the CNC cell
   (five machines), the moulding bay (four IMMs and the part camera), the packaging line (flow-wrapper to robot
   palletiser), the two pipe extrusion lines and the utilities. Stack lights follow each machine's live state. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, add, disc } from './twin-geo.js';
import { shed, cnc, cncLight, imm, immDyn, extrusionLine, extrusionLineDyn, conveyor, camera, cabinet, stackLight, compressor, chiller, switchgear, transformer, tank } from './twin-kit.js';

const floor = (F, x0, y0, x1, y1, u) => quad(F, [[x0, y0, 0.01], [x1, y0, 0.01], [x1, y1, 0.01], [x0, y1, 0.01]], { col: [188, 190, 188], u, bias: -1000 }); /* always drawn first */
const led = st => st === 'bad' ? '#e5484d' : st === 'warn' ? '#f5a524' : '#30a46c';
const ZB = 1.0; /* conveyor top height */

/* ================= bottle line 1 · 1 L PET, 250 bpm ================= */
const BL = { rin: [-20, 2.2], fil: [-12, 2.9], cap: [-5, 1.5], lab: [3, 2.0], cpk: [14, 0] };
const BLY = 0; /* carousel centres on y = 0; the line conveyor runs along y = -CY */
const CY = 3.2;
const bottle = (F, p, { col, a, u, capCol, label }) => {
  lathe(F, { o: p, prof: [[0.13, 0], [0.13, 0.34], [0.06, 0.48], [0.045, 0.56]], seg: 6, cap0: true, cap1: !capCol, col, a, u });
  if (capCol) cyl(F, add(p, [0, 0, 0.55]), add(p, [0, 0, 0.62]), 0.055, { col: capCol, a, u }, 6);
  if (label) lathe(F, { o: add(p, [0, 0, 0.12]), prof: [[0.135, 0], [0.135, 0.14]], seg: 6, col: label, a, u });
};
const EMPTY = [206, 222, 232], FULL = [150, 186, 120], CAPC = [196, 52, 48], LABC = [60, 96, 170];
function carousel(F, L, c, r, { a, u, top, h = 2.2, guard = true }) {
  const [x, R] = c; void R;
  lathe(F, { o: [x, BLY, 0], prof: [[r + 0.3, 0], [r + 0.3, 0.8], [r + 0.5, 0.8], [r + 0.5, 0.9]], seg: 20, cap1: true, col: [210, 214, 218], a, u }); /* base */
  if (top) lathe(F, { o: [x, BLY, h], prof: [[0.2, 0], [top, 0.1], [top, 0.8], [0.2, 0.9]], seg: 16, cap0: true, cap1: true, col: C.steel, a, u });
  cyl(F, [x, BLY, 0.9], [x, BLY, h], 0.25, { col: C.steel, a, u }, 10);
  if (guard) { const ln = mkLine(L); const gr = r + 0.8; for (let k = 0; k < 8; k++) { const th = k / 8 * Math.PI * 2; ln([[x + gr * Math.cos(th), BLY + gr * Math.sin(th), 0.9], [x + gr * Math.cos(th), BLY + gr * Math.sin(th), h + 1.1]], 0.05, C.struct, { a, u, op: 0.7 }); }
    lathe(F, { o: [x, BLY, h + 1.1], prof: [[gr, 0], [gr, 0.08]], seg: 16, col: C.struct, a, u }); }
}
function sceneBottle(F, L) {
  shed(F, L, { x0: -30, y0: -10, x1: 26, y1: 10, h: 8, bay: 7, u: 'hall' }); floor(F, -30, -10, 26, 10, 'hall');
  /* infeed air conveyor and line conveyor along the front */
  const ln = mkLine(L);
  ln([[-30, -CY, 3.4], [-24, -CY, 3.4], [-23, -CY, ZB + 0.6]], 0.5, [200, 206, 212], { u: 'infeed' });
  conveyor(F, L, { from: [-23, -CY, ZB], to: [10, -CY, ZB], w: 0.5, u: 'conv', col: C.dark });
  /* transfer starwheels between the conveyor and each carousel */
  Object.entries(BL).forEach(([k, [x, r]]) => { if (k === 'cpk') return; [-1, 1].forEach(s => cyl(F, [x + s * (r * 0.7), -CY + 1.0, ZB - 0.1], [x + s * (r * 0.7), -CY + 1.0, ZB], 0.7, { col: [230, 236, 240], u: 'conv' }, 12)); });
  carousel(F, L, BL.rin, BL.rin[1], { a: 'RIN-01', u: 'rin', top: 1.2, h: 2.4 });
  tank(F, L, { at: [BL.rin[0], 3.6, 0], r: 0.6, h: 1.6, col: C.white, a: 'RIN-01', u: 'rin' });
  carousel(F, L, BL.fil, BL.fil[1], { a: 'FIL-01', u: 'fil', top: 1.4, h: 3.2 });
  for (let k = 0; k < 20; k++) { const th = k / 20 * Math.PI * 2; const r = BL.fil[1] - 0.15; cyl(F, [BL.fil[0] + r * Math.cos(th), BLY + r * Math.sin(th), 1.75], [BL.fil[0] + r * Math.cos(th), BLY + r * Math.sin(th), 3.2], 0.07, { col: C.steel, a: 'FIL-01', u: 'fil' }, 5); }
  tank(F, L, { at: [BL.fil[0] - 1, 5.5, 0], r: 1.1, h: 3, roof: 0.4, col: C.white, a: 'FIL-01', u: 'fil' }); /* product buffer tank */
  ln([[BL.fil[0] - 1, 5.5, 3.4], [BL.fil[0] - 1, 5.5, 4.8], [BL.fil[0], BLY, 4.8], [BL.fil[0], BLY, 4.1]], 0.12, C.steel, { a: 'FIL-01', u: 'fil', flow: 'water' });
  carousel(F, L, BL.cap, BL.cap[1], { a: 'CAP-01', u: 'cap', top: 0.9, h: 2.6 });
  box(F, { c: [BL.cap[0] + 0.4, 3.0, 0], s: [1.2, 1.2, 3.6], col: [210, 214, 218], a: 'CAP-01', u: 'cap' }); /* cap sorter */
  lathe(F, { o: [BL.cap[0] + 0.4, 3.0, 3.6], prof: [[0.2, 0], [0.9, 0.5], [0.9, 0.8]], seg: 14, cap0: true, col: CAPC, a: 'CAP-01', u: 'cap' });
  ln([[BL.cap[0] + 0.4, 2.4, 3.4], [BL.cap[0], 0.6, 2.8]], 0.1, C.steel, { a: 'CAP-01', u: 'cap' });
  carousel(F, L, BL.lab, BL.lab[1], { a: 'LAB-01', u: 'lab', top: 1.0, h: 2.2 });
  [[-0.6, 3.0], [0.8, 3.0]].forEach(([dx, y]) => { box(F, { c: [BL.lab[0] + dx, y, 0], s: [0.9, 0.9, 1.2], col: C.blue, a: 'LAB-01', u: 'lab' }); lathe(F, { o: [BL.lab[0] + dx, y, 1.2], prof: [[0.1, 0], [0.55, 0], [0.55, 0.25], [0.1, 0.25]], seg: 14, cap0: true, cap1: true, col: [238, 240, 244], a: 'LAB-01', u: 'lab' }); });
  /* camera tunnels: VIS-01 after the capper (fill level and cap), VIS-02 after the labeller (label and code) */
  [['VIS-01', -1.5, 'vis1'], ['VIS-02', 7, 'vis2']].forEach(([a, x, u]) => {
    ln([[x - 0.6, -CY - 1, 0], [x - 0.6, -CY - 1, 2.4], [x - 0.6, -CY + 1, 2.4], [x - 0.6, -CY + 1, 0]], 0.1, C.struct, { a, u }); ln([[x + 0.6, -CY - 1, 0], [x + 0.6, -CY - 1, 2.4], [x + 0.6, -CY + 1, 2.4], [x + 0.6, -CY + 1, 0]], 0.1, C.struct, { a, u });
    camera(F, L, { p: [x, -CY - 1.6, ZB + 0.5], look: [x, -CY, ZB + 0.35], a, u, fov: 0.55, size: 0.6 });
    camera(F, L, { p: [x, -CY, 2.2], look: [x + 0.01, -CY, ZB + 0.6], a, u, fov: 0.45, size: 0.6 });
    box(F, { c: [x + 1.2, -CY - 0.9, 0], s: [0.5, 0.4, 1.3], col: C.dark, a, u }); /* reject pusher */
    box(F, { c: [x + 1.2, -CY - 1.9, 0], s: [1.2, 1.2, 0.6], col: [176, 72, 66], a, u }); /* reject bin */
    cabinet(F, { at: [x, -CY - 3.2, 0], s: [0.9, 0.5, 1.8], a, u });
  });
  /* case packer and case out-feed */
  conveyor(F, L, { from: [10, -CY, ZB], to: [11, -1, ZB], w: 0.5, u: 'conv', col: C.dark });
  box(F, { c: [14, 0, 0], s: [5, 3.2, 2.8], col: [214, 218, 222], a: 'CPK-01', u: 'cpk' });
  quad(F, [[11.6, -1.61, 1.0], [16.4, -1.61, 1.0], [16.4, -1.61, 2.6], [11.6, -1.61, 2.6]], { col: [160, 200, 222], a: 'CPK-01', u: 'cpk', bias: 0.3 });
  box(F, { c: [14, 2.6, 0], s: [3, 1.6, 2], col: [196, 168, 120], a: 'CPK-01', u: 'cpk' }); /* blank magazine */
  conveyor(F, L, { from: [16.6, 0, ZB], to: [24, 0, ZB], w: 0.9, u: 'cpk', col: C.dark });
  box(F, { c: [24, -3.5, 0], s: [1.6, 1.4, 0.2], col: C.wood, u: 'cpk' });
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) box(F, { c: [23.6 + i * 0.8, -4 + j * 0.5, 0.2], s: [0.7, 0.45, 0.5], col: [196, 168, 120], u: 'cpk' });
}
/* bottles travel with the line: along the conveyor and round each carousel */
function dynBottle(F, L, t, V, motion) {
  const bpm = V.r('FIL-01', 'bpm', 240); const v = motion ? bpm / 60 * 0.12 : 0; const tt = motion ? t : 0;
  /* conveyor bottles: state changes after each machine */
  const pitch = 0.6; const off = frac(tt * v / pitch) * pitch;
  for (let x = -22.8 + off; x < 10.4; x += pitch) {
    const filled = x > BL.fil[0], capped = x > BL.cap[0], labelled = x > BL.lab[0];
    if ([BL.rin, BL.fil, BL.cap, BL.lab].some(([cx, r]) => Math.abs(x - cx) < r * 0.6)) continue; /* bottle is on the carousel there */
    bottle(F, [x, -CY, ZB + 0.02], { col: filled ? FULL : EMPTY, capCol: capped ? CAPC : null, label: labelled ? LABC : null });
  }
  [['RIN-01', BL.rin, 10, EMPTY, null, null], ['FIL-01', BL.fil, 16, FULL, null, null], ['CAP-01', BL.cap, 8, FULL, CAPC, null], ['LAB-01', BL.lab, 10, FULL, CAPC, LABC]].forEach(([a, [cx, r], n, col, capCol, label], i) => {
    const w = (motion ? t * v / r : 0) * (i % 2 ? -1 : 1);
    for (let k = 0; k < n; k++) { const th = k / n * Math.PI * 2 + w; if (Math.sin(th) < -0.82) continue; bottle(F, [cx + (r - 0.25) * Math.cos(th), BLY + (r - 0.25) * Math.sin(th), 0.92], { col, capCol, label, a, u: a.toLowerCase().slice(0, 3) }); }
    lathe(F, { o: [cx, BLY, 0.88], prof: [[r, 0], [r, 0.04]], seg: 16, cap1: true, rot: w, stripe: 4, col: [226, 230, 234], a, u: a.toLowerCase().slice(0, 3) }); /* turret plate */
  });
  /* cases on the out-feed */
  const coff = frac(tt * V.r('CPK-01', 'cpm', 20) / 60 / 2) * 2;
  for (let x = 17 + coff; x < 23.6; x += 2) box(F, { c: [x, 0, ZB + 0.05], s: [0.8, 0.6, 0.55], col: [196, 168, 120], a: 'CPK-01', u: 'cpk' });
}
const marksBottle = (V, t) => [...stackLight([BL.fil[0], -2.2, 4.4], V.st('FIL-01')), ...stackLight([BL.cap[0] + 0.4, 2.4, 3.8], V.st('CAP-01')), ...stackLight([BL.lab[0], 2.0, 3.4], V.st('LAB-01')), ...stackLight([BL.rin[0], -1.8, 3.6], V.st('RIN-01')), ...stackLight([16, -1.4, 2.9], V.st('CPK-01')),
  { p: [-1.5, -CY, ZB + 0.6], kind: 'glow', r: 1.2, fill: 'url(#tw-blue)', o: 0.55 + 0.25 * Math.abs(Math.sin(t * 6)) }, { p: [7, -CY, ZB + 0.6], kind: 'glow', r: 1.2, fill: 'url(#tw-blue)', o: 0.55 + 0.25 * Math.abs(Math.sin(t * 6 + 1)) },
  { p: [-1.5, -CY - 1.6, ZB + 0.8], kind: 'led', r: 0.08, col: led(V.st('VIS-01')) }, { p: [7, -CY - 1.6, ZB + 0.8], kind: 'led', r: 0.08, col: led(V.st('VIS-02')) }];
const bottleBoard = {
  title: '3D twin · bottle line 1 · 1 L PET at 250 bpm · rinser to case packer · live', note: '3D model of the whole line from the layout; bottles move at filler speed, fill, get a cap and a label on the way; values from the machines and both camera stations.',
  build: sceneBottle, dyn: dynBottle, marks: marksBottle, yaw: -0.5, pitch: 0.55, tmax: 80, shadows: false,
  views: { all: { label: 'Whole line', distK: 0.95 }, rin: { label: 'Rinser', assets: ['RIN-01'], distK: 1.4 }, fil: { label: 'Filler', assets: ['FIL-01'], distK: 1.2 }, cap: { label: 'Capper', assets: ['CAP-01'], distK: 1.5 },
    vis1: { label: 'Fill cam', assets: ['VIS-01'], distK: 2.0 }, lab: { label: 'Labeller', assets: ['LAB-01'], distK: 1.4 }, vis2: { label: 'Label cam', assets: ['VIS-02'], distK: 2.0 }, cpk: { label: 'Packer', assets: ['CPK-01'], distK: 1.0 } },
  tags: { rin: 'Rinser', fil: 'Filler · 40 valves', cap: 'Capper · 12 heads', lab: 'Labeller', vis1: 'Fill level and cap camera', vis2: 'Label and code camera', cpk: 'Case packer', infeed: 'Air conveyor from blow moulder' },
  calls: { all: [['FIL-01', 'oee', 'Filler OEE'], ['FIL-01', 'minor_stops', 'Filler minor stops'], ['FIL-01', 'underfill', 'Underfill'], ['CAP-01', 'torque', 'Cap torque'], ['VIS-02', 'reject_rate', 'Label rejects'], ['CPK-01', 'jams', 'Case packer jams']],
    rin: [['RIN-01', 'bpm', 'Speed'], ['RIN-01', 'water_p', 'Water pressure']], fil: [['FIL-01', 'oee', 'OEE'], ['FIL-01', 'bpm', 'Speed'], ['FIL-01', 'minor_stops', 'Minor stops'], ['FIL-01', 'underfill', 'Underfill'], ['FIL-01', 'bowl_lvl', 'Bowl level']],
    cap: [['CAP-01', 'bpm', 'Speed'], ['CAP-01', 'torque', 'Torque'], ['CAP-01', 'rejects', 'Rejects']], vis1: [['VIS-01', 'insp', 'Inspected'], ['VIS-01', 'reject_rate', 'Reject rate']],
    lab: [['LAB-01', 'bpm', 'Speed'], ['LAB-01', 'label_rej', 'Label rejects'], ['LAB-01', 'reel', 'Reel left']], vis2: [['VIS-02', 'insp', 'Inspected'], ['VIS-02', 'reject_rate', 'Reject rate']], cpk: [['CPK-01', 'oee', 'OEE'], ['CPK-01', 'cpm', 'Cases/min'], ['CPK-01', 'jams', 'Jams']] },
  info: { all: ['Bottle line 1 · 1 L PET', 'Empty bottles come on the air conveyor from the blow moulder, are rinsed, filled on a 40-valve filler, capped on a 12-head capper, checked for fill level and cap, labelled, checked for label and code, and packed in cases.',
    [['FIL-01', 'oee', 'Filler OEE'], ['FIL-01', 'bpm', 'Filler speed'], ['FIL-01', 'minor_stops', 'Minor stops'], ['VIS-01', 'reject_rate', 'Fill camera rejects'], ['VIS-02', 'reject_rate', 'Label camera rejects'], ['CPK-01', 'oee', 'Case packer OEE']]] },
  flows: [['Product', 'water']], flowNote: 'Bottles: clear empty, green filled, red cap, blue label',
  watch: { all: 'The filler is the bottleneck: every minor stop there is lost output for the whole line. Minor stops at the filler with a low bowl level point upstream at product supply; with a full out-feed they point at the capper or the case packer backing up.' },
};

/* ================= CNC cell (five machines) ================= */
const CN = [['CNC-01', -9, 3, 0, 'VMC 1 · op 10'], ['CNC-02', -3, 3, 0, 'VMC 2 · op 20'], ['CNC-03', 3.5, 3, 0, 'HMC 3 · bores'], ['CNC-04', -6, -4, Math.PI, 'Turning 4'], ['CNC-05', 1, -4, Math.PI, 'Turning 5']];
const cnSize = a => a === 'CNC-03' ? [3.6, 3.0, 2.9] : a === 'CNC-04' || a === 'CNC-05' ? [3.4, 1.9, 2.1] : [2.8, 2.2, 2.6];
function sceneCnc(F, L) {
  shed(F, L, { x0: -16, y0: -10, x1: 12, y1: 10, h: 8, bay: 7, u: 'hall', crane: true }); floor(F, -16, -10, 12, 10, 'hall');
  CN.forEach(([a, x, y, rot]) => { const [w, d, h] = cnSize(a); cnc(F, L, { at: [x, y, 0], rot, a, u: a.toLowerCase(), w, d, h, kind: 'vmc', accent: a === 'CNC-03' ? C.teal : C.blue });
    box(F, { c: [x + (rot ? 1 : -1) * 0.6, y + (rot ? 2.2 : -2.2), 0], s: [1.2, 0.8, 0.9], col: [120, 140, 170], a, u: a.toLowerCase() }); /* part bin */ });
  /* aisle, inspection table with a CMM, tool presetter */
  box(F, { c: [9, 0, 0], s: [2.6, 1.8, 0.9], col: [70, 72, 78], u: 'qc' }); mkLine(L)([[8.2, -0.6, 0.9], [8.2, -0.6, 2.4], [9.8, -0.6, 2.4], [9.8, -0.6, 0.9]], 0.12, C.struct, { u: 'qc' });
  box(F, { c: [9, 5, 0], s: [1.2, 1, 1.4], col: [200, 204, 208], u: 'qc' });
  [[-14, -0.5], [12, -0.5]].forEach(([x]) => mkLine(L)([[x === -14 ? -15 : 7, -0.4, 0.02], [x === -14 ? 7 : 11, -0.4, 0.02]], 0.06, C.yellow, { u: 'hall' }));
}
function dynCnc(F, L, t, V, motion) {
  /* spindle heads move on each machine while cutting */
  CN.forEach(([a, x, y, rot], i) => { const [w, d, h] = cnSize(a); const run = V.st(a) !== 'bad'; const ph = motion && run ? t * 1.3 + i : i;
    const s = rot ? -1 : 1; const hx = x + Math.sin(ph) * w * 0.25, hz = 1.4 + Math.abs(Math.sin(ph * 0.7)) * 0.3;
    cyl(F, [hx, y - s * (d / 2 - 0.45), hz], [hx, y - s * (d / 2 - 0.45), hz + 0.6], 0.18, { col: C.steel, a, u: a.toLowerCase() }, 8); void h;
  });
}
const marksCnc = (V, t) => CN.flatMap(([a, x, y, rot]) => { const [w, d, h] = cnSize(a); return stackLight(cncLight({ at: [x, y, 0], rot }, w, d, h), V.st(a)); })
  .concat(CN.filter(([a]) => V.st(a) !== 'bad').map(([a, x, y, rot], i) => { const [, d] = cnSize(a); return { p: [x, y - (rot ? -1 : 1) * (d / 2 - 0.45), 1.5], kind: 'glow', r: 0.6, fill: 'url(#tw-blue)', o: 0.35 + 0.2 * Math.abs(Math.sin(t * 7 + i)) }; }));
const cncCalls = a => [[a, 'oee', 'OEE'], [a, 'cycle', 'Cycle time'], [a, 'spindle_load', 'Spindle load'], [a, 'vib', 'Vibration'], [a, 'parts', 'Parts this shift']];
const cncViews = { all: { label: 'Cell', distK: 0.9 } }; const cncTags = { qc: 'Inspection and CMM' }; const cncCallsAll = {};
CN.forEach(([a, , , , l]) => { const k = a.toLowerCase(); cncViews[k] = { label: a, assets: [a], distK: 1.6 }; cncTags[k] = l; cncCallsAll[k] = cncCalls(a); });
const cncBoard = {
  title: '3D twin · CNC cell · gearbox housings and shafts · live', note: '3D model of five machines of the cell (VMCs, the HMC and two turning centres); stack lights and spindle glow follow each machine’s live state.',
  build: sceneCnc, dyn: dynCnc, marks: marksCnc, yaw: -0.55, pitch: 0.6, tmax: 80,
  views: cncViews, tags: cncTags,
  calls: { all: [['CNC-03', 'oee', 'HMC 3 OEE'], ['CNC-03', 'cycle', 'HMC 3 cycle'], ['CNC-03', 'spindle_load', 'HMC 3 spindle load'], ['CNC-01', 'oee', 'VMC 1 OEE'], ['CNC-04', 'oee', 'Turning 4 OEE'], ['CNC-05', 'parts', 'Turning 5 parts']], ...cncCallsAll },
  info: { all: ['CNC cell · gearbox parts', 'Housings go VMC 1 (op 10) → VMC 2 (op 20) → HMC 3 (bores); shafts are turned on turning centres 4 and 5. HMC 3 is the cell bottleneck: its cycle time sets the housing output.',
    [['CNC-03', 'oee', 'HMC 3 OEE'], ['CNC-03', 'cycle', 'HMC 3 cycle time'], ['CNC-01', 'oee', 'VMC 1 OEE'], ['CNC-02', 'oee', 'VMC 2 OEE'], ['CNC-04', 'oee', 'Turning 4 OEE'], ['CNC-05', 'oee', 'Turning 5 OEE']]] },
  flows: [], watch: { all: 'A cycle time creeping up on the bottleneck machine with spindle load rising is tool wear: change the tool at the next part, not at breakage. Vibration rising with no load change points at the spindle bearings.' },
};

/* ================= moulding bay (four IMMs and the part camera) ================= */
const IM = [['IMM-01', -14, 1.0, '250 t · closures'], ['IMM-02', -2, 1.0, '250 t · closures'], ['IMM-03', 11, 1.3, '450 t · housings'], ['IMM-04', 24, 0.8, '150 t · inserts']];
function sceneImm(F, L) {
  shed(F, L, { x0: -22, y0: -9, x1: 32, y1: 9, h: 9, bay: 9, u: 'hall', crane: true }); floor(F, -22, -9, 32, 9, 'hall');
  IM.forEach(([a, x, s]) => { imm(F, L, { at: [x, 0, 0], a, u: a.toLowerCase(), size: s, accent: a === 'IMM-02' ? C.teal : C.blue });
    tank(F, L, { at: [x - 3.6 * s, 3.2, 0], r: 0.6, h: 1.6, cone: 0.5, legsH: 0.6, col: C.white, a, u: a.toLowerCase() }); /* dryer hopper */
    box(F, { c: [x - 1.2 * s, 3.2, 0], s: [1.0, 0.8, 1.2], col: [90, 150, 200], a, u: a.toLowerCase() }); /* mould temperature controller */ });
  /* part camera over the IMM-02 take-off conveyor */
  const x2 = -2 + 7.0; mkLine(L)([[x2 - 0.6, -1, 0], [x2 - 0.6, -1, 2.4], [x2 - 0.6, 1, 2.4], [x2 - 0.6, 1, 0]], 0.1, C.struct, { a: 'VIS-03', u: 'vis' });
  camera(F, L, { p: [x2 - 0.6, 0, 2.3], look: [x2 - 0.4, 0, 0.75], a: 'VIS-03', u: 'vis', fov: 0.6, size: 0.7 }); cabinet(F, { at: [x2 - 0.6, -1.8, 0], s: [0.8, 0.5, 1.6], a: 'VIS-03', u: 'vis' });
  /* central material line */
  mkLine(L)([[-20, 4.6, 6], [28, 4.6, 6]], 0.14, C.steel, { u: 'hall' }); IM.forEach(([a, x, s]) => mkLine(L)([[x - 3.6 * s, 4.6, 6], [x - 3.6 * s, 3.2, 2.9]], 0.08, C.steel, { a, u: a.toLowerCase() }));
}
const dynImm = (F, L, t, V, motion) => IM.forEach(([a, x, s]) => immDyn(F, L, t + x, V, { at: [x, 0, 0], a, u: a.toLowerCase(), size: s, motion: motion && V.st(a) !== 'bad', mouldCol: a === 'IMM-03' ? C.steel : C.copper }));
const marksImm = (V, t) => [...IM.flatMap(([a, x, s]) => stackLight([x - 1.6 * s, -1.2 * s, 2.7 * s], V.st(a))), { p: [5, 0, 0.9], kind: 'glow', r: 1.1, fill: 'url(#tw-blue)', o: 0.5 + 0.25 * Math.abs(Math.sin(t * 5)) }, { p: [4.4, 0, 2.6], kind: 'led', r: 0.08, col: led(V.st('VIS-03')) }];
const immCalls = a => [[a, 'oee', 'OEE'], [a, 'cycle', 'Cycle'], [a, 'rejects', 'Rejects'], [a, 'barrel_z3', 'Barrel zone 3'], [a, 'mould_temp', 'Mould temp']];
const immViews = { all: { label: 'Bay', distK: 0.9 } }; const immTags = { vis: 'Part camera' }; const immCallsAll = { vis: [['VIS-03', 'insp', 'Inspected'], ['VIS-03', 'reject_rate', 'Reject rate'], ['IMM-02', 'rejects', 'IMM 2 rejects']] };
IM.forEach(([a, , , l]) => { const k = a.toLowerCase(); immViews[k] = { label: a, assets: [a], distK: 1.3 }; immTags[k] = l; immCallsAll[k] = immCalls(a); });
immViews.vis = { label: 'Camera', assets: ['VIS-03'], distK: 2.2 };
const immBoard = {
  title: '3D twin · moulding bay · caps, closures and housings · live', note: '3D model of the four injection moulding machines with dryers and mould temperature controllers; moulds open and close on the cycle, stack lights follow each machine’s state. Thermal shows barrel and mould heat.',
  build: sceneImm, dyn: dynImm, marks: marksImm, yaw: -0.55, pitch: 0.55, tmax: 260,
  views: immViews, tags: immTags,
  calls: { all: [['IMM-02', 'rejects', 'IMM 2 rejects'], ['IMM-02', 'barrel_z3', 'IMM 2 barrel zone 3'], ['IMM-02', 'oee', 'IMM 2 OEE'], ['VIS-03', 'reject_rate', 'Camera rejects'], ['IMM-03', 'cycle', 'IMM 3 cycle'], ['IMM-01', 'oee', 'IMM 1 OEE']], ...immCallsAll },
  info: { all: ['Moulding bay', 'Two 250 t machines run 32-cavity closure moulds, the 450 t machine moulds housings and the 150 t machine inserts. The part camera checks closures from IMM 2 for short shots, flash and black specks.',
    [['IMM-02', 'oee', 'IMM 2 OEE'], ['IMM-02', 'rejects', 'IMM 2 rejects'], ['VIS-03', 'reject_rate', 'Camera rejects'], ['IMM-01', 'oee', 'IMM 1 OEE'], ['IMM-03', 'oee', 'IMM 3 OEE'], ['IMM-04', 'oee', 'IMM 4 OEE']]] },
  flows: [], watch: { all: 'Rejects rising with barrel zone 3 above its band are degraded material or burnt specks; flash with normal temperatures is a worn mould parting line. Cycle time creeping up with mould temperature rising points at the chiller or blocked mould cooling channels.' },
};

/* ================= packaging line 1 · flow-wrap to pallet ================= */
const PY = 0;
function scenePack(F, L) {
  shed(F, L, { x0: -22, y0: -10, x1: 26, y1: 10, h: 8, bay: 8, u: 'hall' }); floor(F, -22, -10, 26, 10, 'hall');
  const ln = mkLine(L);
  conveyor(F, L, { from: [-21, PY, ZB], to: [-14, PY, ZB], w: 0.6, u: 'infeed', col: C.dark });
  /* flow-wrapper: infeed lugs, film reel, forming box, rotary jaws, cut-off */
  box(F, { c: [-9, PY, 0], s: [9, 1.6, 1.0], col: [214, 218, 222], a: 'PK-01', u: 'pk' });
  box(F, { c: [-6, PY, 1.0], s: [3, 1.6, 1.4], col: [214, 218, 222], a: 'PK-01', u: 'pk' });
  lathe(F, { o: [-7, PY - 0.5, 3.0], ax: [0, 1, 0], prof: [[0.15, 0], [0.7, 0], [0.7, 0.9], [0.15, 0.9]], seg: 16, cap0: true, cap1: true, col: [220, 170, 60], a: 'PK-01', u: 'pk' });
  ln([[-7, PY, 2.4], [-8.4, PY, 1.3]], 0.6, [230, 190, 90], { a: 'PK-01', u: 'pk', op: 0.6 });
  box(F, { c: [-9, PY - 1.3, 0], s: [1, 0.5, 1.8], col: [196, 200, 206], a: 'PK-01', u: 'pk' });
  /* seal and print camera */
  ln([[-3, PY - 0.9, 0], [-3, PY - 0.9, 2.2], [-3, PY + 0.9, 2.2], [-3, PY + 0.9, 0]], 0.1, C.struct, { a: 'VIS-04', u: 'vis' });
  camera(F, L, { p: [-3, PY, 2.1], look: [-2.9, PY, ZB + 0.15], a: 'VIS-04', u: 'vis', fov: 0.6, size: 0.6 }); box(F, { c: [-2, PY - 1.5, 0], s: [0.9, 0.9, 0.5], col: [176, 72, 66], a: 'VIS-04', u: 'vis' });
  conveyor(F, L, { from: [-4.4, PY, ZB], to: [0, PY, ZB], w: 0.6, u: 'conv', col: C.dark });
  /* checkweigher with reject arm */
  box(F, { c: [1.2, PY, 0], s: [2.2, 1.2, ZB - 0.1], col: [200, 204, 208], a: 'CWG-01', u: 'cwg' }); box(F, { c: [1.2, PY, ZB - 0.1], s: [2.2, 0.7, 0.1], col: C.dark, a: 'CWG-01', u: 'cwg' });
  box(F, { c: [1.2, PY - 1.0, 0], s: [0.5, 0.4, 1.7], col: [196, 200, 206], a: 'CWG-01', u: 'cwg' }); box(F, { c: [2.6, PY + 1.2, 0], s: [0.9, 0.9, 0.6], col: [176, 72, 66], a: 'CWG-01', u: 'cwg' });
  conveyor(F, L, { from: [2.4, PY, ZB], to: [5, PY, ZB], w: 0.6, u: 'conv', col: C.dark });
  /* cartoner */
  box(F, { c: [8.5, PY, 0], s: [6, 2.4, 2.2], col: [214, 218, 222], a: 'CTN-01', u: 'ctn' });
  quad(F, [[5.6, PY - 1.21, 0.9], [11.4, PY - 1.21, 0.9], [11.4, PY - 1.21, 2.0], [5.6, PY - 1.21, 2.0]], { col: [160, 200, 222], a: 'CTN-01', u: 'ctn', bias: 0.3 });
  box(F, { c: [8, PY + 2.0, 0], s: [2.4, 1.2, 1.8], col: [196, 168, 120], a: 'CTN-01', u: 'ctn' }); /* carton magazine */
  conveyor(F, L, { from: [11.6, PY, ZB], to: [17, PY, ZB], w: 0.8, u: 'conv', col: C.dark });
  /* robot palletiser in a fenced cell */
  const cx = 20.5; box(F, { c: [cx, PY + 1.6, 0], s: [1.2, 1.0, 0.15], col: [130, 130, 134], a: 'PAL-01', u: 'pal' });
  [[cx - 3, PY - 3.2], [cx + 3.6, PY - 3.2], [cx + 3.6, PY + 3.6], [cx - 3, PY + 3.6]].reduce((prev, p) => { if (prev) ln([[prev[0], prev[1], 0], [prev[0], prev[1], 2.2], [p[0], p[1], 2.2], [p[0], p[1], 0]], 0.06, C.yellow, { a: 'PAL-01', u: 'pal', op: 0.8 }); return p; }, null);
  cyl(F, [cx, PY + 1.6, 0.15], [cx, PY + 1.6, 1.2], 0.35, { col: C.orange, a: 'PAL-01', u: 'pal' }, 12);
  [[cx + 1.8, PY + 1.6], [cx + 1.8, PY - 1.4]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [1.2, 1.0, 0.15], col: C.wood, a: 'PAL-01', u: 'pal' }));
}
function dynPack(F, L, t, V, motion) {
  const ppm = V.r('PK-01', 'ppm', 150); const v = motion ? ppm / 60 * 0.25 : 0; const tt = motion ? t : 0; const off = frac(tt * v / 0.5) * 0.5;
  for (let x = -20.6 + off; x < -13; x += 0.5) box(F, { c: [x, PY, ZB + 0.02], s: [0.26, 0.2, 0.12], col: [200, 150, 90], u: 'infeed' }); /* bare product */
  for (let x = -4.2 + off; x < 4.9; x += 0.5) box(F, { c: [x, PY, ZB + 0.02], s: [0.38, 0.3, 0.16], col: [220, 170, 60], a: x < 0 ? 'PK-01' : 'CWG-01', u: x < 0 ? 'conv' : 'cwg' }); /* wrapped packs */
  const off2 = frac(tt * V.r('CTN-01', 'cpm', 80) / 60 * 0.12 / 1.2) * 1.2;
  for (let x = 11.8 + off2; x < 16.8; x += 1.2) box(F, { c: [x, PY, ZB + 0.02], s: [0.8, 0.6, 0.5], col: [196, 168, 120], a: 'CTN-01', u: 'conv' });
  /* rotary sealing jaws */
  const jr = tt * 6; [-1, 1].forEach(s => lathe(F, { o: [-4.6, PY - 0.7, ZB + 0.08 + s * 0.35], ax: [0, 1, 0], prof: [[0.28, 0], [0.28, 1.4]], seg: 8, cap0: true, cap1: true, rot: s * jr, stripe: 2, col: C.steel, a: 'PK-01', u: 'pk' }));
  /* palletiser robot: base yaw swings between pick and pallet, arm reaches */
  const cx = 20.5; const ph = motion && V.st('PAL-01') !== 'bad' ? t * 0.7 : 0.6; const yaw = -Math.PI / 2 + Math.sin(ph) * 1.2; const ln = mkLine(L);
  const j1 = [cx, PY + 1.6, 1.6], j2 = [cx + Math.cos(yaw) * 1.4, PY + 1.6 + Math.sin(yaw) * 1.4, 2.6], j3 = [cx + Math.cos(yaw) * 2.2, PY + 1.6 + Math.sin(yaw) * 2.2, 1.6 + Math.cos(ph * 2) * 0.3];
  ln([j1, j2, j3], 0.32, C.orange, { a: 'PAL-01', u: 'pal' }); box(F, { c: add(j3, [0, 0, -0.5]), s: [0.6, 0.6, 0.45], col: C.dark, a: 'PAL-01', u: 'pal' });
  const layers = Math.floor(frac(V.r('PAL-01', 'layers', 140) / 6) * 6) + 1;
  for (let k = 0; k < layers; k++) for (let i = 0; i < 2; i++) box(F, { c: [cx + 1.5 + i * 0.6, PY - 1.4, 0.15 + k * 0.5], s: [0.55, 0.9, 0.48], col: [196, 168, 120], a: 'PAL-01', u: 'pal' });
}
const marksPack = (V, t) => [...stackLight([-9, PY - 1.3, 1.9], V.st('PK-01')), ...stackLight([8.5, PY - 1.0, 2.3], V.st('CTN-01')), ...stackLight([1.2, PY - 1.0, 1.8], V.st('CWG-01')), ...stackLight([cxP + 3.6, PY - 3.2, 2.3], V.st('PAL-01')),
  { p: [-2.9, PY, ZB + 0.3], kind: 'glow', r: 1.0, fill: 'url(#tw-blue)', o: 0.5 + 0.25 * Math.abs(Math.sin(t * 6)) }, { p: [-3, PY, 2.4], kind: 'led', r: 0.08, col: led(V.st('VIS-04')) }];
const cxP = 20.5;
const packBoard = {
  title: '3D twin · packaging line 1 · flow-wrap to pallet · live', note: '3D model of the whole line: packs move at wrapper speed through the seal and print camera, the checkweigher and the cartoner to the robot palletiser.',
  build: scenePack, dyn: dynPack, marks: marksPack, yaw: -0.5, pitch: 0.55, tmax: 200, shadows: false,
  views: { all: { label: 'Whole line', tgt: [1, 0, 1], dist: 40 }, pk: { label: 'Wrapper', assets: ['PK-01'], distK: 1.3 }, vis: { label: 'Camera', assets: ['VIS-04'], distK: 2.4 }, cwg: { label: 'Checkweigher', assets: ['CWG-01'], distK: 2.0 },
    ctn: { label: 'Cartoner', assets: ['CTN-01'], distK: 1.3 }, pal: { label: 'Palletiser', assets: ['PAL-01'], distK: 1.2 } },
  tags: { pk: 'Flow-wrapper', vis: 'Seal and print camera', cwg: 'Checkweigher', ctn: 'Cartoner', pal: 'Robot palletiser', infeed: 'Product infeed' },
  calls: { all: [['PK-01', 'oee', 'Wrapper OEE'], ['PK-01', 'seal_temp', 'Seal temperature'], ['PK-01', 'seal_rej', 'Seal rejects'], ['VIS-04', 'reject_rate', 'Camera rejects'], ['CWG-01', 'rej', 'Checkweigher rejects'], ['PAL-01', 'oee', 'Palletiser OEE']],
    pk: [['PK-01', 'oee', 'OEE'], ['PK-01', 'ppm', 'Packs/min'], ['PK-01', 'seal_temp', 'Seal temp'], ['PK-01', 'seal_rej', 'Seal rejects']], vis: [['VIS-04', 'insp', 'Inspected'], ['VIS-04', 'reject_rate', 'Reject rate'], ['PK-01', 'seal_temp', 'Seal temp']],
    cwg: [['CWG-01', 'mean_wt', 'Mean giveaway'], ['CWG-01', 'rej', 'Rejects']], ctn: [['CTN-01', 'oee', 'OEE'], ['CTN-01', 'cpm', 'Cartons/min'], ['CTN-01', 'jams', 'Jams']], pal: [['PAL-01', 'oee', 'OEE'], ['PAL-01', 'layers', 'Layers'], ['PAL-01', 'faults', 'Faults']] },
  info: { all: ['Packaging line 1', 'Product is flow-wrapped, checked for seal and print by the camera, weighed, cartoned and stacked on pallets by the robot. The wrapper sets the line speed.',
    [['PK-01', 'oee', 'Wrapper OEE'], ['PK-01', 'ppm', 'Wrapper speed'], ['PK-01', 'seal_temp', 'Seal temperature'], ['VIS-04', 'reject_rate', 'Camera rejects'], ['CTN-01', 'oee', 'Cartoner OEE'], ['PAL-01', 'oee', 'Palletiser OEE']]] },
  flows: [], watch: { all: 'Seal rejects at the camera rising while the seal jaw temperature drifts below its band is a heater or thermocouple fault, not the film. Checkweigher giveaway creeping up means the filler upstream needs a weight correction.' },
};

/* ================= pipe extrusion lines ================= */
const EX = [['EXL-01', -3.2, C.black, 0.22, 'Line 1 · HDPE 110 mm'], ['EXL-02', 3.2, C.pvc, 0.16, 'Line 2 · PVC 75 mm']];
const exIds = a => ({ ext: a, drv: a, vac: a, ho: a, utg: a });
function sceneExt(F, L) {
  shed(F, L, { x0: -2, y0: -9, x1: 48, y1: 9, h: 9, bay: 10, u: 'hall', crane: true }); floor(F, -2, -9, 48, 9, 'hall');
  EX.forEach(([a, y, col, r]) => extrusionLine(F, L, { at: [0, y, 0], ids: exIds(a), u: a.toLowerCase(), pipeR: r, pipeCol: col }));
}
const dynExt = (F, L, t, V, motion) => EX.forEach(([a, y, col, r]) => extrusionLineDyn(F, L, t, V, { at: [0, y, 0], ids: exIds(a), u: a.toLowerCase(), pipeR: r, pipeCol: col, motion: motion && V.st(a) !== 'bad' }));
const marksExt = V => EX.flatMap(([a, y]) => stackLight([8, y - 1.2, 2.6], V.st(a)));
const exCalls = a => [[a, 'oee', 'OEE'], [a, 'speed', 'Line speed'], [a, 'melt_p', 'Melt pressure'], [a, 'wt_dev', 'Weight deviation'], [a, 'load', 'Motor load']];
const extBoard = {
  title: '3D twin · pipe extrusion · HDPE and PVC lines · live', note: '3D model of both lines from doser to belling table; the pipe moves at line speed. Thermal shows barrel and die heat.',
  build: sceneExt, dyn: dynExt, marks: marksExt, yaw: -0.5, pitch: 0.55, tmax: 260,
  views: { all: { label: 'Both lines', distK: 0.9 }, 'exl-01': { label: 'Line 1', assets: ['EXL-01'], distK: 0.9 }, 'exl-02': { label: 'Line 2', assets: ['EXL-02'], distK: 0.9 } },
  tags: { 'exl-01': EX[0][4], 'exl-02': EX[1][4] },
  calls: { all: [['EXL-01', 'wt_dev', 'Line 1 weight deviation'], ['EXL-01', 'melt_p', 'Line 1 melt pressure'], ['EXL-01', 'oee', 'Line 1 OEE'], ['EXL-02', 'oee', 'Line 2 OEE'], ['EXL-02', 'speed', 'Line 2 speed']], 'exl-01': exCalls('EXL-01'), 'exl-02': exCalls('EXL-02') },
  info: { all: ['Pipe extrusion', 'Line 1 extrudes 110 mm HDPE pipe and line 2 75 mm PVC pipe. Each line has a gravimetric doser, extruder, die, vacuum sizing tank, spray cooling, haul-off and cutter.',
    [['EXL-01', 'oee', 'Line 1 OEE'], ['EXL-01', 'wt_dev', 'Line 1 weight deviation'], ['EXL-01', 'melt_p', 'Line 1 melt pressure'], ['EXL-02', 'oee', 'Line 2 OEE'], ['EXL-02', 'wt_dev', 'Line 2 weight deviation'], ['EXL-02', 'load', 'Line 2 motor load']]] },
  flows: [], watch: { all: 'Weight deviation drifting with melt pressure is a screen pack filling up or a doser calibration drift: overweight pipe is giveaway, underweight is scrap.' },
};

/* ================= utilities ================= */
function sceneUtil(F, L) {
  shed(F, L, { x0: -10, y0: -7, x1: 18, y1: 7, h: 7, bay: 7, u: 'hall' }); floor(F, -10, -7, 18, 7, 'hall');
  compressor(F, L, { at: [-5, 2, 0], a: 'AC-01', u: 'ac' }); tank(F, L, { at: [-5, -3.5, 0], r: 0.9, h: 3, roof: 0.4, col: C.white, a: 'AC-01', u: 'ac' });
  chiller(F, L, { at: [4, 2, 0], a: 'CH-01', u: 'ch' });
  switchgear(F, L, { at: [12, 4, 0], n: 6, a: 'MDB-01', u: 'mdb' }); transformer(F, L, { at: [14, -3.5, 0], a: 'MDB-01', u: 'mdb' });
  mkLine(L)([[-5, -3.5, 3.6], [-5, -6, 5], [18, -6, 5]], 0.14, [184, 199, 214], { a: 'AC-01', u: 'ac', flow: 'air' });
  mkLine(L)([[4, 3.6, 2], [4, 6.4, 5], [18, 6.4, 5]], 0.14, [79, 179, 217], { a: 'CH-01', u: 'ch', flow: 'chw' });
}
const utilBoard = {
  title: '3D twin · utilities · air, chilled water and power · live', note: '3D model of the utility room: the 132 kW screw compressor and receiver, the 120 TR process chiller and the main LT incomer.',
  build: sceneUtil, yaw: -0.55, pitch: 0.55, tmax: 100,
  views: { all: { label: 'Utilities', distK: 1.0 }, ac: { label: 'Compressor', assets: ['AC-01'], distK: 1.2 }, ch: { label: 'Chiller', assets: ['CH-01'], distK: 1.2 }, mdb: { label: 'Incomer', assets: ['MDB-01'], distK: 1.1 } },
  tags: { ac: 'Screw compressor 1 · 132 kW', ch: 'Process chiller · 120 TR', mdb: 'Main LT incomer' },
  calls: { all: [['AC-01', 'pressure', 'Air pressure'], ['AC-01', 'kw', 'Compressor power'], ['CH-01', 'supply', 'Chilled water supply'], ['CH-01', 'kw', 'Chiller power'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']],
    ac: [['AC-01', 'pressure', 'Pressure'], ['AC-01', 'kw', 'Power']], ch: [['CH-01', 'supply', 'Supply'], ['CH-01', 'kw', 'Power']], mdb: [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']] },
  info: { all: ['Utilities', 'Compressed air for the packaging and moulding machines, chilled water for the moulds and the extruder cooling, and the main LT incomer for the whole factory.',
    [['AC-01', 'pressure', 'Air pressure'], ['CH-01', 'supply', 'Chilled water'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor'], ['AC-01', 'kw', 'Compressor power'], ['CH-01', 'kw', 'Chiller power']]] },
  flows: [['Compressed air', 'air'], ['Chilled water', 'chw']], watch: { all: 'Air pressure sagging at full compressor load means demand has outgrown supply or there is a big leak. Chilled water supply rising with the chiller at full power slows every moulding cycle.' },
};

void disc;
export default twinBoards({ 'twin-bottle': bottleBoard, 'twin-cnc': cncBoard, 'twin-imm': immBoard, 'twin-pack': packBoard, 'twin-extrusion': extBoard, 'twin-util': utilBoard });
