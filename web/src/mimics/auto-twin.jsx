/* Auto components (chains and sprockets): 3D twins of the press shop (fine-blanking and power press with the safety
   camera), the two sprocket lines (four CNC hobbers and the sprocket vision station), the heat treatment shop (two
   induction cells, the sealed quench and the mesh belt furnaces, and the hardness lab), chain assembly (two lines,
   wear gauge, chain vision and kit camera) and the compressed air and power room. Stack lights follow live state. */
import { twinBoards } from './twin3d.jsx';
import { C, mkLine, box, frac, place, cyl } from './twin-geo.js';
import { shed, sealedQuench, meshBelt, chainLine, chainLineDyn, camera, gaugeStation, cnc, cncLight, inductionCell, conveyor, press, pressDyn,
  compressor, transformer, switchgear, tank, stackLight, cabinet } from './twin-kit.js';
import { floorQuad, hut } from './twin-process.js';

const glow = (p, r = 6, o = 1) => ({ p, kind: 'glow', r, o });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });

/* ---------------- press shop ---------------- */
const PR = [['PR-01', 0, 7.5, [70, 120, 150]], ['PR-02', 11, 6, [150, 70, 60]]];
function scenePress(F, L) {
  floorQuad(F, -10, -9, 22, 9, 'shop');
  shed(F, L, { x0: -8, y0: -7, x1: 20, y1: 7, h: 11, ridge: 1, bay: 7, u: 'shop', crane: true });
  PR.forEach(([id, x, h, col]) => { press(F, L, { at: [x, 0, 0], a: id, u: id, h, col }); box(F, { c: [x, 3.6, 0], s: [2.6, 1.6, 1.6], col: C.blue, a: id, u: id }); });
  tank(F, L, { at: [2, 3.8, 0], r: 0.6, h: 1.4, roof: 0.2, col: C.white, a: 'PR-01', u: 'PR-01' });
  conveyor(F, L, { from: [13.2, 0, 1.4], to: [18.5, 0, 0.9], w: 0.9, a: 'PR-02', u: 'PR-02' });
  /* safety camera over the press aisle; the yellow line is the keep-out zone */
  mkLine(L)([[5.5, -6.6, 0], [5.5, -6.6, 6.4]], 0.14, C.struct, { a: 'SCAM-01', u: 'SCAM-01' });
  camera(F, L, { p: [5.5, -6.4, 6.2], look: [5.5, -1, 0], a: 'SCAM-01', u: 'SCAM-01', fov: 0.9, aspect: 1.3 });
  [[-3, -3], [14, -3], [14, 3], [-3, 3], [-3, -3]].reduce((p, q) => { mkLine(L)([[p[0], p[1], 0.03], [q[0], q[1], 0.03]], 0.12, C.yellow, { u: 'SCAM-01', op: 0.9 }); return q; });
}
const dynPress = (F, L, t, V, motion) => { PR.forEach(([id, x, h], k) => pressDyn(F, L, t + k * 0.7, V, { at: [x, 0, 0], a: id, u: id, h, motion }));
  for (let k = 0; k < 5; k++) { const x = 13.4 + frac(k / 5 + (motion ? t * 0.08 : 0)) * 4.8; box(F, { c: [x, 0, 1.4 - (x - 13.2) / 5.3 * 0.5 + 0.02], s: [0.45, 0.45, 0.06], col: [170, 176, 184], a: 'PR-02', u: 'PR-02' }); } };
const marksPress = V => [...stackLight([1.6, -1.6, 3], V.st('PR-01')), ...stackLight([12.6, -1.6, 3], V.st('PR-02'))];
const boardPress = {
  title: '3D twin · press shop · fine-blanking and power press · live', note: '3D model from the press shop layout; values from the press PLCs, EMS and the safety camera. The yellow line is the keep-out zone the camera watches.',
  build: scenePress, dyn: dynPress, marks: marksPress, yaw: -0.5, pitch: 0.45, shadows: false,
  views: { all: { label: 'Press shop', distK: 0.85 }, 'PR-01': { label: 'PR-01', assets: ['PR-01'], distK: 1.3 }, 'PR-02': { label: 'PR-02', assets: ['PR-02'], distK: 1.3 }, 'SCAM-01': { label: 'Safety', assets: ['SCAM-01'], distK: 1.3 } },
  tags: { 'PR-01': 'Fine-blanking 400 T', 'PR-02': 'Power press 250 T', 'SCAM-01': 'Press shop safety camera' },
  calls: { all: [['PR-01', 'tonnage', 'PR-01 tonnage'], ['PR-01', 'spm', 'PR-01 strokes'], ['PR-01', 'oil_temp', 'PR-01 oil'], ['PR-02', 'tonnage', 'PR-02 tonnage'], ['PR-02', 'spm', 'PR-02 strokes'], ['SCAM-01', 'zone_entries', 'Zone entries']],
    'PR-01': [['PR-01', 'tonnage', 'Tonnage'], ['PR-01', 'spm', 'Strokes a minute'], ['PR-01', 'oil_temp', 'Oil temperature'], ['PR-01', 'energy', 'Energy']],
    'PR-02': [['PR-02', 'tonnage', 'Tonnage'], ['PR-02', 'spm', 'Strokes a minute'], ['PR-02', 'oil_temp', 'Oil temperature'], ['PR-02', 'energy', 'Energy']],
    'SCAM-01': [['SCAM-01', 'zone_entries', 'Zone entries'], ['SCAM-01', 'ppe_viol', 'PPE violations']] },
  info: { all: ['Press shop · blanking line 1', 'Strip is fine-blanked into chain plates on PR-01 and pierced on PR-02; the safety camera counts entries into the press keep-out zone and PPE misses.',
    [['PR-01', 'tonnage', 'PR-01 tonnage'], ['PR-01', 'spm', 'PR-01 strokes'], ['PR-02', 'tonnage', 'PR-02 tonnage'], ['PR-02', 'spm', 'PR-02 strokes'], ['SCAM-01', 'zone_entries', 'Zone entries'], ['SCAM-01', 'ppe_viol', 'PPE violations']]] },
  watch: { all: 'Tonnage rising at the same strokes on the fine-blanking press means a dull punch or a lubrication gap on the strip.' },
};

/* ---------------- sprocket lines ---------------- */
const HOB = [['HB-01', 0, -3.2], ['HB-02', 5, -3.2], ['HB-03', 0, 3.2], ['HB-04', 5, 3.2]];
function sceneSpr(F, L) {
  floorQuad(F, -5, -8, 22, 8, 'spr');
  shed(F, L, { x0: -3, y0: -6.5, x1: 20, y1: 6.5, h: 7, ridge: 0.8, bay: 7.6, u: 'spr' });
  HOB.forEach(([id, x, y]) => cnc(F, L, { at: [x, y, 0], a: id, u: id, accent: C.blue, kind: 'hob' }));
  conveyor(F, L, { from: [9, 0, 0.9], to: [18, 0, 0.9], w: 0.8, a: 'VI-01', u: 'VI-01' });
  mkLine(L)([[13, -1.2, 0], [13, -1.2, 3.2], [13, 0, 3.2]], 0.1, C.struct, { a: 'VI-01', u: 'VI-01' });
  camera(F, L, { p: [13, 0, 3.1], look: [13, 0, 0.95], a: 'VI-01', u: 'VI-01', fov: 0.5 });
  box(F, { c: [18.8, 0, 0], s: [1.1, 1.0, 0.8], col: [70, 110, 160], u: 'VI-01' }); box(F, { c: [14.5, 1.4, 0], s: [0.8, 0.7, 0.7], col: C.red, a: 'VI-01', u: 'VI-01' });
  [[-1.6, 0], [3.4, 0], [8.4, 0]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [1.1, 0.8, 0.7], col: [70, 110, 160], u: 'spr' }));
}
const dynSpr = (F, L, t, V, motion) => { for (let k = 0; k < 5; k++) { const x = 9.4 + frac(k / 5 + (motion ? t * 0.06 : 0)) * 8.2; place(F, L, { at: [x, 0, 0.95], rot: motion ? t : 0 }, f => cyl(f, [0, 0, 0], [0, 0, 0.12], 0.32, { col: [150, 150, 156], stripe: 2, a: 'VI-01', u: 'VI-01' }, 12)); } };
const marksSpr = (V) => [...HOB.flatMap(([id, x, y]) => stackLight(cncLight({ at: [x, y, 0] }), V.st(id))), blue([13, 0, 1.0])];
const hobCalls = id => [[id, 'spindle_vibration', `${id} vibration`], [id, 'bearing_temp', `${id} bearing`], [id, 'cycle_time', `${id} cycle`]];
const boardSpr = {
  title: '3D twin · sprocket lines 1 and 2 · four CNC hobbers and vision · live', note: '3D model from the line layout; values from the CNCs, the vibration sensors and the vision PC. Stack lights show each hobber’s state.',
  build: sceneSpr, dyn: dynSpr, marks: marksSpr, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Sprockets', distK: 0.85 }, 'HB-01': { label: 'HB-01', assets: ['HB-01'], distK: 1.6 }, 'HB-02': { label: 'HB-02', assets: ['HB-02'], distK: 1.6 }, 'HB-03': { label: 'HB-03', assets: ['HB-03'], distK: 1.6 }, 'HB-04': { label: 'HB-04', assets: ['HB-04'], distK: 1.6 }, 'VI-01': { label: 'Vision', assets: ['VI-01'], distK: 1.3 } },
  tags: { 'HB-04': 'Line 2 · hobber 4', 'HB-01': 'Line 1 · hobber 1', 'VI-01': 'Sprocket vision station' },
  calls: { all: [['HB-04', 'spindle_vibration', 'HB-04 vibration'], ['HB-04', 'bearing_temp', 'HB-04 bearing'], ['HB-01', 'spindle_vibration', 'HB-01 vibration'], ['HB-03', 'spindle_vibration', 'HB-03 vibration'], ['VI-01', 'reject_rate', 'Vision rejects'], ['VI-01', 'confidence', 'Vision confidence']],
    'HB-01': hobCalls('HB-01'), 'HB-02': hobCalls('HB-02'), 'HB-03': hobCalls('HB-03'), 'HB-04': hobCalls('HB-04'), 'VI-01': [['VI-01', 'reject_rate', 'Rejects'], ['VI-01', 'confidence', 'Confidence']] },
  info: { all: ['Sprocket lines', 'Four CNC hobbers cut the teeth; sprockets then pass the vision station which checks teeth and bore before induction hardening.',
    [['HB-01', 'spindle_vibration', 'HB-01 vibration'], ['HB-02', 'spindle_vibration', 'HB-02 vibration'], ['HB-03', 'spindle_vibration', 'HB-03 vibration'], ['HB-04', 'spindle_vibration', 'HB-04 vibration'], ['HB-04', 'bearing_temp', 'HB-04 bearing'], ['VI-01', 'reject_rate', 'Vision rejects']]] },
  watch: { all: 'Spindle vibration rising with bearing temperature on one hobber is a spindle bearing, not the hob: plan the bearing change before it seizes.' },
};

/* ---------------- heat treatment ---------------- */
function sceneHT(F, L) {
  floorQuad(F, -14, -18, 30, 12, 'ht');
  shed(F, L, { x0: -12, y0: -16, x1: 28, y1: 10, h: 9, ridge: 1.2, bay: 8, u: 'ht', crane: true });
  sealedQuench(F, L, { at: [2, 0, 0], a: 'SQF-01', u: 'SQF-01' });
  meshBelt(F, L, { at: [0, -10, 0], a: 'MBF-01', u: 'MBF-01' });
  [['IH-01', 18, 4], ['IH-02', 24, 4]].forEach(([id, x, y]) => inductionCell(F, L, { at: [x, y, 0], a: id, u: id }));
  hut(F, L, { at: [22, -6, 0], s: [6, 4, 3], a: 'HL-01', u: 'HL-01', col: [214, 218, 222] });
  box(F, { c: [10, 2, 0], s: [2.2, 1.6, 2.6], col: [200, 160, 90], a: 'SQF-01', u: 'SQF-01' });
  cyl(F, [10, 2, 2.6], [10, 2, 5.5], 0.18, { col: C.dark, a: 'SQF-01', u: 'SQF-01' }, 8);
}
const dynHT = (F, L, t, V, motion) => {
  const p = motion ? frac(t / 40) : 0.3; const x = -4.6 - 2.6 * Math.max(0, Math.sin(p * Math.PI * 2));
  box(F, { c: [x, 0, 1.1], s: [1.1, 1.1, 0.7], col: [120, 120, 126], a: 'SQF-01', u: 'SQF-01' });
  const v = motion ? 0.25 : 0; for (let k = 0; k < 14; k++) { const xx = -1.6 + frac(k / 14 + t * v / 24) * 24; box(F, { c: [xx, -10, 1.4], s: [0.5, 1.4, 0.12], col: xx > 0.6 && xx < 9.5 ? [240, 150, 70] : [110, 112, 118], a: 'MBF-01', u: 'MBF-01' }); }
};
const marksHT = (V, t) => [glow([-1.6, 0, 1.0], 9 * (0.8 + 0.3 * Math.abs(Math.sin(t * 5)))), glow([-1.4, -10, 1.6], 6), ...stackLight([19.4, 5.2, 2.4], V.st('IH-01')), ...stackLight([25.4, 5.2, 2.4], V.st('IH-02'))];
const boardHT = {
  title: '3D twin · heat treatment · induction, sealed quench and mesh belt · live', note: '3D model from the shop layout; values from the furnace and induction PLCs, the oxygen probes and the hardness lab.',
  build: sceneHT, dyn: dynHT, marks: marksHT, yaw: -0.55, pitch: 0.5, shadows: false,
  views: { all: { label: 'Heat treat', distK: 0.85 }, 'SQF-01': { label: 'SQF-01', assets: ['SQF-01'], distK: 1.1 }, 'MBF-01': { label: 'MBF-01', assets: ['MBF-01'], distK: 1.0 }, ih: { label: 'Induction', assets: ['IH-01', 'IH-02'], distK: 1.4 }, 'HL-01': { label: 'Lab', assets: ['HL-01'], distK: 1.8 } },
  tags: { 'SQF-01': 'Sealed quench furnace', 'MBF-01': 'Mesh belt furnace', 'IH-01': 'Induction cells', 'HL-01': 'Hardness lab' },
  calls: { all: [['IH-02', 'quench_flow', 'IH-02 quench flow'], ['IH-01', 'quench_flow', 'IH-01 quench flow'], ['SQF-01', 'carbon_potential', 'SQF carbon potential'], ['MBF-01', 'belt_current', 'Mesh belt current'], ['HL-01', 'case_depth', 'Case depth'], ['HL-01', 'surface_hrc', 'Surface hardness']],
    'SQF-01': [['SQF-01', 'zone_temp', 'Zone'], ['SQF-01', 'carbon_potential', 'Carbon potential'], ['SQF-01', 'energy', 'Energy']],
    'MBF-01': [['MBF-01', 'zone_temp', 'Zone'], ['MBF-01', 'carbon_potential', 'Carbon potential'], ['MBF-01', 'belt_current', 'Belt current']],
    ih: [['IH-01', 'quench_flow', 'IH-01 quench'], ['IH-01', 'coil_power', 'IH-01 coil'], ['IH-02', 'quench_flow', 'IH-02 quench'], ['IH-02', 'coil_power', 'IH-02 coil']],
    'HL-01': [['HL-01', 'surface_hrc', 'Surface hardness'], ['HL-01', 'case_depth', 'Case depth']] },
  info: { all: ['Heat treatment', 'Sprocket teeth are induction hardened; chain parts are carburised in the sealed quench furnace or hardened on the mesh belt line. The lab checks hardness and case depth every batch.',
    [['IH-01', 'quench_flow', 'IH-01 quench'], ['IH-02', 'quench_flow', 'IH-02 quench'], ['SQF-01', 'zone_temp', 'SQF zone'], ['SQF-01', 'carbon_potential', 'SQF carbon'], ['MBF-01', 'zone_temp', 'Mesh belt zone'], ['HL-01', 'case_depth', 'Case depth']]] },
  watch: { all: 'Quench flow below 16 L/min on an induction cell gives soft teeth that the lab only sees hours later: clean the quench ring filter at once.' },
};

/* ---------------- chain assembly ---------------- */
function sceneAsm(F, L) {
  floorQuad(F, -6, -10, 26, 8, 'asm');
  shed(F, L, { x0: -4, y0: -8, x1: 24, y1: 6, h: 7, ridge: 0.8, bay: 7, u: 'asm' });
  chainLine(F, L, { at: [0, 1.5, 0], a: 'CA-01', u: 'CA-01', len: 14 });
  chainLine(F, L, { at: [0, -4.5, 0], a: 'CA-02', u: 'CA-02', len: 14 });
  mkLine(L)([[9, -6, 0], [9, -6, 4.2], [9, 3, 4.2], [9, 3, 0]], 0.12, C.struct, { u: 'VI-02' });
  camera(F, L, { p: [9, 1.5, 3.9], look: [9, 1.5, 1.0], a: 'VI-02', u: 'VI-02', fov: 0.45 });
  camera(F, L, { p: [9, -4.5, 3.9], look: [9, -4.5, 1.0], a: 'VI-02', u: 'VI-02', fov: 0.45 });
  gaugeStation(F, L, { at: [18.2, -1.5, 0], a: 'CG-01', u: 'CG-01' });
  box(F, { c: [21, 3.5, 0], s: [3, 1.4, 1.0], col: C.wood, a: 'KIT-01', u: 'KIT-01' });
  camera(F, L, { p: [21, 3.5, 3.2], look: [21, 3.5, 1.0], a: 'KIT-01', u: 'KIT-01', fov: 0.6 });
  mkLine(L)([[22.6, 3.5, 0], [22.6, 3.5, 3.4], [21, 3.5, 3.4]], 0.1, C.struct, { a: 'KIT-01', u: 'KIT-01' });
}
const dynAsm = (F, L, t, V, motion) => { chainLineDyn(F, L, t, V, { at: [0, 1.5, 0], a: 'CA-01', u: 'CA-01', len: 14, motion }); chainLineDyn(F, L, t + 2, V, { at: [0, -4.5, 0], a: 'CA-02', u: 'CA-02', len: 14, motion }); };
const marksAsm = () => [blue([9, 1.5, 1.05]), blue([9, -4.5, 1.05]), blue([21, 3.5, 1.05])];
const boardAsm = {
  title: '3D twin · chain assembly A · two lines, wear gauge and cameras · live', note: '3D model from the line layout; values from the line PLCs, the vision PCs and the wear and pitch gauge. Blue cones are the camera views.',
  build: sceneAsm, dyn: dynAsm, marks: marksAsm, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Assembly', distK: 0.8 }, 'CA-01': { label: 'CA-01', assets: ['CA-01'], distK: 1.1 }, 'CA-02': { label: 'CA-02', assets: ['CA-02'], distK: 1.1 }, 'VI-02': { label: 'Vision', assets: ['VI-02'], distK: 1.5 }, 'CG-01': { label: 'Gauge', assets: ['CG-01'], distK: 1.6 }, 'KIT-01': { label: 'Kits', assets: ['KIT-01'], distK: 1.8 } },
  tags: { 'CA-01': 'Chain line A', 'CA-02': 'Chain line B', 'CG-01': 'Wear and pitch gauge', 'KIT-01': 'Kit packing camera' },
  calls: { all: [['CA-01', 'speed', 'Line A speed'], ['CA-02', 'speed', 'Line B speed'], ['CG-01', 'elongation', 'Elongation'], ['CG-01', 'pitch_dev', 'Pitch deviation'], ['VI-02', 'reject_rate', 'Chain vision rejects'], ['KIT-01', 'kit_err', 'Kit errors']],
    'CA-01': [['CA-01', 'speed', 'Speed'], ['CA-01', 'rivet_force', 'Rivet force'], ['CA-01', 'energy', 'Energy']], 'CA-02': [['CA-02', 'speed', 'Speed'], ['CA-02', 'rivet_force', 'Rivet force'], ['CA-02', 'energy', 'Energy']],
    'VI-02': [['VI-02', 'reject_rate', 'Rejects'], ['VI-02', 'confidence', 'Confidence']], 'CG-01': [['CG-01', 'elongation', 'Elongation'], ['CG-01', 'pitch_dev', 'Pitch deviation']], 'KIT-01': [['KIT-01', 'kit_err', 'Kit errors'], ['KIT-01', 'label_ok', 'Labels OK']] },
  info: { all: ['Chain assembly A', 'Plates, pins, bushes and rollers are assembled and riveted on two lines; the camera checks every link, the gauge stretches and measures each chain, and the kit camera checks each kit before it is sealed.',
    [['CA-01', 'speed', 'Line A speed'], ['CA-02', 'speed', 'Line B speed'], ['CG-01', 'elongation', 'Elongation'], ['VI-02', 'reject_rate', 'Vision rejects'], ['KIT-01', 'kit_err', 'Kit errors'], ['KIT-01', 'label_ok', 'Labels OK']]] },
  flowNote: 'Chains move at the live line speed; blue cones are the camera views',
};

/* ---------------- compressed air and power ---------------- */
function sceneUtil(F, L) {
  floorQuad(F, -8, -6, 18, 8, 'util');
  box(F, { c: [2, 0, 0], s: [12, 8, 0.2], col: C.concrete, u: 'util' });
  compressor(F, L, { at: [-1, -1.5, 0.2], a: 'AC-01', u: 'AC-01', s: 1.3 }); compressor(F, L, { at: [-1, 2, 0.2], a: 'AC-02', u: 'AC-02', s: 1.3 });
  tank(F, L, { at: [6, -2, 0], r: 0.9, h: 3.4, roof: 0.4, col: C.white, u: 'util' });
  mkLine(L)([[3, -1.5, 2.2], [6, -2, 3], [6, -2, 4], [16, -2, 4]], 0.14, [180, 190, 200], { u: 'util', flow: 'air' });
  transformer(F, L, { at: [12, 4, 0], a: 'TR-01', u: 'TR-01', s: 1.3 }); switchgear(F, L, { at: [16, 4, 0], n: 4, a: 'TR-01', u: 'TR-01' });
  cabinet(F, { at: [10, -2, 0], s: [1.4, 0.6, 2], a: 'TR-01', u: 'TR-01' });
}
const marksUtil = V => [...stackLight([0.4, -1.5, 2.2], V.st('AC-01')), ...stackLight([0.4, 2, 2.2], V.st('AC-02'))];
const boardUtil = {
  title: '3D twin · compressor room and power · live', note: 'The two 132 kW screw compressors with receiver and the plant air header, and the 2.5 MVA transformer with its panel.',
  build: sceneUtil, marks: marksUtil, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Utilities', distK: 0.9 }, 'AC-01': { label: 'AC-01', assets: ['AC-01'], distK: 1.6 }, 'AC-02': { label: 'AC-02', assets: ['AC-02'], distK: 1.6 }, 'TR-01': { label: 'Power', assets: ['TR-01'], distK: 1.4 } },
  tags: { 'AC-01': 'Compressor 1 · 132 kW', 'AC-02': 'Compressor 2 · 132 kW', 'TR-01': 'Transformer 2.5 MVA' },
  calls: { all: [['AC-02', 'oil_temp', 'AC-02 oil'], ['AC-01', 'oil_temp', 'AC-01 oil'], ['AC-01', 'pressure', 'Header pressure'], ['AC-02', 'load', 'AC-02 load'], ['TR-01', 'load', 'TR load'], ['TR-01', 'oil_temp', 'TR oil']],
    'AC-01': [['AC-01', 'pressure', 'Pressure'], ['AC-01', 'load', 'Load'], ['AC-01', 'power', 'Power'], ['AC-01', 'oil_temp', 'Oil']], 'AC-02': [['AC-02', 'pressure', 'Pressure'], ['AC-02', 'load', 'Load'], ['AC-02', 'power', 'Power'], ['AC-02', 'oil_temp', 'Oil']],
    'TR-01': [['TR-01', 'load', 'Load'], ['TR-01', 'oil_temp', 'Oil']] },
  info: { all: ['Compressor room and power', 'Two screw compressors feed the receiver and the plant header; the transformer supplies the whole plant.',
    [['AC-01', 'power', 'AC-01 power'], ['AC-02', 'power', 'AC-02 power'], ['AC-01', 'pressure', 'Header pressure'], ['AC-02', 'oil_temp', 'AC-02 oil'], ['TR-01', 'load', 'TR load'], ['TR-01', 'oil_temp', 'TR oil']]] },
  flows: [['Compressed air', 'air']],
  watch: { all: 'Compressor oil temperature rising at the same load is a fouled oil cooler: clean it before the compressor trips on high temperature.' },
};

export default twinBoards({ 'twin-auto-press': boardPress, 'twin-auto-sprocket': boardSpr, 'twin-auto-ht': boardHT, 'twin-auto-asm': boardAsm, 'twin-auto-util': boardUtil });
