/* LGB: 3D twins of the chain and sprocket plants. Heat treatment (sealed quench and mesh belt furnaces), chain assembly
   line 3 with its vision and pitch gauge, the sprocket line (CNC hobbers, induction hardening, surface vision),
   fine blanking, forging, the utilities of the main plant and the kit packing and power yard at Bawal. */
import { twinBoards } from './twin3d.jsx';
import { C, mkLine, box, cyl, frac, place } from './twin-geo.js';
import { shed, sealedQuench, meshBelt, chainLine, chainLineDyn, camera, gaugeStation, cnc, cncLight, inductionCell, conveyor, press, pressDyn, billetHeater, billetHeaterDyn,
  compressor, chiller, coolingTower, coolingTowerDyn, transformer, switchgear, dgSet, roofSolar, tank, stackLight, pump } from './twin-kit.js';

const glow = (p, r = 6, o = 1) => ({ p, kind: 'glow', r, o });
const bins = (F, pts, u) => pts.forEach(([x, y]) => box(F, { c: [x, y, 0], s: [1.1, 0.8, 0.7], col: [70, 110, 160], u }));

/* ---------------- heat treatment ---------------- */
function sceneHT(F, L) {
  shed(F, L, { x0: -12, y0: -16, x1: 26, y1: 6, h: 9, ridge: 1.2, bay: 7.6, u: 'ht', crane: true });
  sealedQuench(F, L, { at: [2, 0, 0], a: 'HTF-01', u: 'htf-01' });
  meshBelt(F, L, { at: [0, -10, 0], a: 'HTF-02', u: 'htf-02' });
  /* basket stacks, endo gas generator, oil cooler */
  for (let k = 0; k < 3; k++) box(F, { c: [-10, -2 + k * 1.6, 0], s: [1.2, 1.2, 0.6 + k * 0.3], col: [130, 130, 136], u: 'htf-01' });
  box(F, { c: [10, 2, 0], s: [2.2, 1.6, 2.6], col: [200, 160, 90], a: 'HTF-01', u: 'htf-01' });
  cyl(F, [10, 2, 2.6], [10, 2, 5.5], 0.18, { col: C.dark, a: 'HTF-01', u: 'htf-01' }, 8);
  pump(F, L, { at: [6, 3.2, 0], a: 'HTF-01', u: 'htf-01' });
  bins(F, [[23, -11], [23, -9.6]], 'htf-02');
}
const dynHT = (F, L, t, V, motion) => {
  const p = motion ? frac(t / 40) : 0.3; const x = -4.6 - 2.6 * Math.max(0, Math.sin(p * Math.PI * 2));
  box(F, { c: [x, 0, 1.1], s: [1.1, 1.1, 0.7], col: [120, 120, 126], a: 'HTF-01', u: 'htf-01' });
  const v = motion ? 0.25 : 0; for (let k = 0; k < 14; k++) { const xx = -1.6 + frac(k / 14 + t * v / 24) * 24; box(F, { c: [xx, -10, 1.4], s: [0.5, 1.4, 0.12], col: xx > 0.6 && xx < 9.5 ? [240, 150, 70] : [110, 112, 118], a: 'HTF-02', u: 'htf-02', glow: xx > 0.6 && xx < 9.5 }); }
};
const marksHT = (V, t) => [glow([-1.6, 0, 1.0], 9 * (0.8 + 0.3 * Math.abs(Math.sin(t * 5)))), glow([-1.4, -10, 1.6], 6)];
const ht = {
  title: '3D twin · heat treatment · sealed quench and mesh belt furnaces · live', note: '3D model from the shop layout; values from the furnace PLCs, oxygen probes and EMS',
  build: sceneHT, dyn: dynHT, marks: marksHT, yaw: -0.55, pitch: 0.48,
  views: { all: { label: 'Overview' }, 'htf-01': { label: 'Sealed quench', assets: ['HTF-01'] }, 'htf-02': { label: 'Mesh belt line', assets: ['HTF-02'] } },
  tags: { 'htf-01': 'Sealed quench · carburising', 'htf-02': 'Mesh belt hardening line' },
  calls: { all: [['HTF-01', 'zone_temp', 'Sealed quench zone'], ['HTF-01', 'carbon_potential', 'Carbon potential'], ['HTF-01', 'kwh_kg', 'Energy per kg'], ['HTF-02', 'zone_temp', 'Mesh belt zone'], ['HTF-02', 'kwh_kg', 'Mesh belt energy per kg']],
    'htf-01': [['HTF-01', 'zone_temp', 'Heating zone'], ['HTF-01', 'carbon_potential', 'Carbon potential'], ['HTF-01', 'gas_flow', 'Endo gas flow'], ['HTF-01', 'kwh_kg', 'Energy per kg']],
    'htf-02': [['HTF-02', 'zone_temp', 'Hardening zone'], ['HTF-02', 'carbon_potential', 'Carbon potential'], ['HTF-02', 'gas_flow', 'Gas flow'], ['HTF-02', 'kwh_kg', 'Energy per kg']] },
  info: { all: ['Heat treatment · pins, bushes and plates', 'Pins and bushes are carburised in the sealed quench furnace; plates and rollers are through-hardened on the mesh belt line. Both run in endothermic gas with an oxygen probe on the carbon potential.',
    [['HTF-01', 'zone_temp', 'Sealed quench zone'], ['HTF-02', 'zone_temp', 'Mesh belt zone'], ['HTF-01', 'carbon_potential', 'SQ carbon potential'], ['HTF-02', 'carbon_potential', 'MB carbon potential'], ['HTF-01', 'kwh_kg', 'SQ energy per kg'], ['HTF-02', 'kwh_kg', 'MB energy per kg']]],
    'htf-01': ['Sealed quench furnace · carburising', 'Baskets come in on the charge car through the vestibule, are carburised at about 920 °C and quenched in oil under the protective atmosphere. The flame curtain burns at the door when it opens.',
      [['HTF-01', 'zone_temp', 'Heating zone'], ['HTF-01', 'carbon_potential', 'Carbon potential'], ['HTF-01', 'gas_flow', 'Endo gas flow'], ['HTF-01', 'kwh_kg', 'Energy per kg']]],
    'htf-02': ['Mesh belt hardening line', 'Parts are loaded onto the mesh belt, hardened in the muffle, quenched in oil, washed and tempered in one pass. The belt load glows in the hot zone.',
      [['HTF-02', 'zone_temp', 'Hardening zone'], ['HTF-02', 'carbon_potential', 'Carbon potential'], ['HTF-02', 'gas_flow', 'Gas flow'], ['HTF-02', 'kwh_kg', 'Energy per kg']]] },
  watch: { all: 'Energy per kg rises when the furnace is part loaded or the door cycles too often. Carbon potential off target shows up as case depth out of band at the hardness lab a shift later. Cutaway shows the heating chambers.' },
};

/* ---------------- chain assembly line 3 ---------------- */
function sceneAsm(F, L) {
  shed(F, L, { x0: -4, y0: -6, x1: 22, y1: 5, h: 7, ridge: 0.8, bay: 6.5, u: 'asm' });
  chainLine(F, L, { at: [0, 0, 0], a: 'CA-03', u: 'line', len: 14 });
  mkLine(L)([[3.9, -1.6, 0], [3.9, -1.6, 4.2], [11.1, -1.6, 4.2], [11.1, -1.6, 0]], 0.12, C.struct, { u: 'vision' });
  camera(F, L, { p: [5.3, -1.6, 3.9], look: [5.3, 0, 1.0], a: 'VIS-SEA-01', u: 'vision', fov: 0.45 });
  camera(F, L, { p: [10.2, -1.6, 3.9], look: [10.2, 0, 1.0], a: 'VIS-ASM-01', u: 'vision', fov: 0.45 });
  box(F, { c: [7.7, -2.6, 0], s: [1.0, 0.6, 1.8], col: [196, 200, 206], a: 'VIS-ASM-01', u: 'vision' });
  gaugeStation(F, L, { at: [18.2, -0.2, 0], a: 'PG-01', u: 'gauge' });
  mkLine(L)([[15.2, 0, 1.4], [17.6, -0.2, 1.4]], 0.09, [70, 74, 80], { a: 'PG-01', u: 'gauge' });
  box(F, { c: [18.2, 2.2, 0], s: [2.0, 1.0, 0.9], col: C.wood, u: 'gauge' });
  bins(F, [[2, 2.3], [4.4, 2.3], [6.8, 2.3], [9.2, 2.3], [11.6, 2.3]], 'line');
}
const dynAsm = (F, L, t, V, motion) => chainLineDyn(F, L, t, V, { at: [0, 0, 0], a: 'CA-03', u: 'line', len: 14, motion });
const marksAsm = (V, t) => [{ p: [5.3, 0, 1.05], kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 }, { p: [10.2, 0, 1.05], kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 }];
const visTiles = a => [[a, 'reject_ppm', 'Rejects'], [a, 'confidence', 'Model confidence'], [a, 'false_rej', 'False rejects']];
const asm = {
  title: '3D twin · chain assembly line 3 · vision and pitch gauge · live', note: '3D model from the line layout; values from the line PLC, vision PCs and the gauge',
  build: sceneAsm, dyn: dynAsm, marks: marksAsm, yaw: -0.5, pitch: 0.45,
  views: { all: { label: 'Overview', distK: 0.75 }, line: { label: 'Assembly line', assets: ['CA-03'] }, vision: { label: 'Vision', assets: ['VIS-SEA-01', 'VIS-ASM-01'], distK: 1.3 }, gauge: { label: 'Pitch gauge', assets: ['PG-01'], distK: 1.6 } },
  tags: { line: 'Assembly line 3', vision: 'Seal and assembly cameras', gauge: 'Length and pitch gauge' },
  calls: { all: [['CA-03', 'speed', 'Line speed'], ['VIS-SEA-01', 'reject_ppm', 'O-ring seal rejects'], ['VIS-ASM-01', 'reject_ppm', 'Assembly rejects'], ['PG-01', 'length_err', 'Length error'], ['CA-03', 'rivet_force', 'Rivet force']],
    line: [['CA-03', 'speed', 'Line speed'], ['CA-03', 'rivet_force', 'Rivet force'], ['CA-03', 'kw', 'Power']],
    vision: [['VIS-SEA-01', 'reject_ppm', 'Seal rejects'], ['VIS-SEA-01', 'false_rej', 'Seal false rejects'], ['VIS-ASM-01', 'reject_ppm', 'Assembly rejects'], ['VIS-ASM-01', 'confidence', 'Assembly confidence']],
    gauge: [['PG-01', 'length_err', 'Length error'], ['PG-01', 'pitch_spread', 'Pitch spread']] },
  info: { all: ['Chain assembly line 3', 'Plates, pins, bushes, rollers and O-rings are fed to five stations and pressed into chain. One camera checks the O-ring seals, one the assembled links, and the gauge measures length and pitch before the reel.',
    [['CA-03', 'speed', 'Line speed'], ['CA-03', 'rivet_force', 'Rivet force'], ['VIS-SEA-01', 'reject_ppm', 'Seal rejects'], ['VIS-ASM-01', 'reject_ppm', 'Assembly rejects'], ['PG-01', 'length_err', 'Length error'], ['PG-01', 'pitch_spread', 'Pitch spread']]],
    line: ['Assembly machine · 5 stations', 'Bowl feeders bring the parts to the stations; the chain moves at the live line speed.', [['CA-03', 'speed', 'Line speed'], ['CA-03', 'rivet_force', 'Rivet force'], ['CA-03', 'kw', 'Power']]],
    vision: ['Vision · O-ring seals and assembly', 'Two cameras over the line; the blue area is each field of view. A missing or twisted O-ring is the most common reject.', [...visTiles('VIS-SEA-01'), ...visTiles('VIS-ASM-01')]],
    gauge: ['Length and pitch gauge', 'Every chain is stretched and measured before the reel. Pitch spread rising means pin or bush wear at the station before.', [['PG-01', 'length_err', 'Length error'], ['PG-01', 'pitch_spread', 'Pitch spread']]] },
  flowNote: 'Chain moves at the live line speed; blue cones are the camera views',
};

/* ---------------- sprocket line ---------------- */
const HOB = [['HB-09', 0], ['HB-10', 4.5], ['HB-11', 9], ['HB-12', 13.5]];
function sceneSpr(F, L) {
  shed(F, L, { x0: -4, y0: -5, x1: 34, y1: 5, h: 7, ridge: 0.8, bay: 7.6, u: 'spr' });
  HOB.forEach(([id, x]) => cnc(F, L, { at: [x, 0, 0], a: id === 'HB-11' ? 'HB-11' : undefined, u: id === 'HB-11' ? 'hob' : 'spr', accent: id === 'HB-11' ? C.blue : [120, 130, 150] }));
  inductionCell(F, L, { at: [20.5, 0, 0], a: 'IH-04', u: 'ih' });
  conveyor(F, L, { from: [24.5, 0, 0.9], to: [32, 0, 0.9], w: 0.8, a: 'VIS-SPR-01', u: 'vis' });
  mkLine(L)([[27.2, -1.2, 0], [27.2, -1.2, 3.2], [27.2, 0, 3.2]], 0.1, C.struct, { a: 'VIS-SPR-01', u: 'vis' });
  camera(F, L, { p: [27.2, 0, 3.1], look: [27.2, 0, 0.95], a: 'VIS-SPR-01', u: 'vis', fov: 0.5 });
  box(F, { c: [32.8, 0, 0], s: [1.1, 1.0, 0.8], col: [70, 110, 160], u: 'vis' }); box(F, { c: [28.5, 1.4, 0], s: [0.8, 0.7, 0.7], col: C.red, a: 'VIS-SPR-01', u: 'vis' });
}
const dynSpr = (F, L, t, V, motion) => { for (let k = 0; k < 5; k++) { const x = 24.8 + frac(k / 5 + (motion ? t * 0.06 : 0)) * 7; place(F, L, { at: [x, 0, 0.95], rot: motion ? t : 0 }, f => { cyl(f, [0, 0, 0], [0, 0, 0.12], 0.32, { col: [150, 150, 156], stripe: 2, a: 'VIS-SPR-01', u: 'vis' }, 12); }); } };
const marksSpr = V => HOB.flatMap(([id, x]) => stackLight(cncLight({ at: [x, 0, 0] }), id === 'HB-11' ? V.st('HB-11') : 'good'));
const spr = {
  title: '3D twin · sprocket line 1 · CNC hobbers, induction hardening and vision · live', note: '3D model from the line layout; values from the CNC, induction PLC and vision PC',
  build: sceneSpr, dyn: dynSpr, marks: marksSpr, yaw: -0.45, pitch: 0.45,
  views: { all: { label: 'Overview', distK: 0.8 }, hob: { label: 'Hobber HB-11', assets: ['HB-11'], distK: 1.4 }, ih: { label: 'Induction', assets: ['IH-04'], distK: 1.4 }, vis: { label: 'Vision', assets: ['VIS-SPR-01'], distK: 1.2 } },
  tags: { hob: 'CNC hobbers', ih: 'Induction hardening 4', vis: 'Sprocket vision' },
  calls: { all: [['HB-11', 'spindle_load', 'HB-11 spindle load'], ['HB-11', 'motor_current', 'HB-11 motor current'], ['IH-04', 'quench_flow', 'Quench flow'], ['IH-04', 'coil_power', 'Coil power'], ['VIS-SPR-01', 'reject_ppm', 'Vision rejects']],
    hob: [['HB-11', 'spindle_load', 'Spindle load'], ['HB-11', 'motor_current', 'Motor current'], ['HB-11', 'kw', 'Power']],
    ih: [['IH-04', 'coil_power', 'Coil power'], ['IH-04', 'quench_flow', 'Quench flow'], ['IH-04', 'kwh_pc', 'Energy per piece']],
    vis: [['VIS-SPR-01', 'reject_ppm', 'Rejects'], ['VIS-SPR-01', 'confidence', 'Model confidence'], ['VIS-SPR-01', 'false_rej', 'False rejects']] },
  info: { all: ['Sprocket line 1', 'Blanks are hobbed on four CNC hobbers, the teeth are induction hardened and every sprocket passes the surface camera. HB-11 is connected; the other hobbers are drawn for context and show green.',
    [['HB-11', 'spindle_load', 'HB-11 spindle load'], ['HB-11', 'motor_current', 'HB-11 current'], ['IH-04', 'coil_power', 'Coil power'], ['IH-04', 'quench_flow', 'Quench flow'], ['VIS-SPR-01', 'reject_ppm', 'Vision rejects'], ['VIS-SPR-01', 'confidence', 'Vision confidence']]],
    hob: ['CNC hobber HB-11', 'Spindle load above 95 % or a rising motor current at the same feed points to a worn hob.', [['HB-11', 'spindle_load', 'Spindle load'], ['HB-11', 'motor_current', 'Motor current'], ['HB-11', 'kw', 'Power']]],
    ih: ['Induction hardening 4', 'The coil heats the teeth and the quench ring hardens them. Quench flow outside 16–22 L/min gives soft or cracked teeth.', [['IH-04', 'coil_power', 'Coil power'], ['IH-04', 'quench_flow', 'Quench flow'], ['IH-04', 'kwh_pc', 'Energy per piece']]],
    vis: ['Sprocket surface vision', 'The camera checks teeth, bore and the hardened pattern; rejects go to the red bin.', visTiles('VIS-SPR-01')] },
  flowNote: 'Stack lights show each machine’s state',
};

/* ---------------- fine blanking ---------------- */
function scenePress(F, L) {
  shed(F, L, { x0: -10, y0: -6, x1: 14, y1: 6, h: 10, ridge: 1, bay: 8, u: 'pr', crane: true });
  press(F, L, { at: [0, 0, 0], a: 'FB-07', u: 'press', h: 7, col: [70, 120, 150] });
  box(F, { c: [0, 3.6, 0], s: [2.6, 1.6, 1.6], col: C.blue, a: 'FB-07', u: 'press' });
  tank(F, L, { at: [2, 3.8, 0], r: 0.6, h: 1.4, roof: 0.2, col: C.white, a: 'FB-07', u: 'press' });
  conveyor(F, L, { from: [2.2, 0, 1.4], to: [10, 0, 0.9], w: 0.9, a: 'VIS-BLA-01', u: 'vis' });
  mkLine(L)([[7, -1.3, 0], [7, -1.3, 3.4], [7, 0, 3.4]], 0.1, C.struct, { a: 'VIS-BLA-01', u: 'vis' });
  camera(F, L, { p: [7, 0, 3.3], look: [7, 0, 1.05], a: 'VIS-BLA-01', u: 'vis', fov: 0.55 });
  box(F, { c: [11, 0, 0], s: [1.2, 1.0, 0.8], col: [70, 110, 160], u: 'vis' }); box(F, { c: [8.6, 1.4, 0], s: [0.8, 0.7, 0.7], col: C.red, a: 'VIS-BLA-01', u: 'vis' });
}
const dynPress = (F, L, t, V, motion) => { pressDyn(F, L, t, V, { at: [0, 0, 0], a: 'FB-07', u: 'press', h: 7, motion }); for (let k = 0; k < 6; k++) { const x = 2.6 + frac(k / 6 + (motion ? t * 0.08 : 0)) * 7.2; box(F, { c: [x, 0, 1.4 - (x - 2.2) / 7.8 * 0.5 + 0.02], s: [0.45, 0.3, 0.06], col: [170, 176, 184], a: 'VIS-BLA-01', u: 'vis' }); } };
const fb = {
  title: '3D twin · fine blanking press FB-07 · plate vision · live', note: '3D model from the press shop layout; values from the press PLC, EMS and vision PC',
  build: scenePress, dyn: dynPress, yaw: -0.55, pitch: 0.42,
  views: { all: { label: 'Overview' }, press: { label: 'Press FB-07', assets: ['FB-07'] }, vis: { label: 'Plate vision', assets: ['VIS-BLA-01'], distK: 1.3 } },
  tags: { press: 'Fine blanking press 630 T', vis: 'Plate vision' },
  calls: { all: [['FB-07', 'spm', 'Strokes per minute'], ['FB-07', 'kwh_stroke', 'Energy per stroke'], ['FB-07', 'pack_kw', 'Hydraulic pack'], ['VIS-BLA-01', 'reject_ppm', 'Plate rejects']],
    press: [['FB-07', 'spm', 'Strokes per minute'], ['FB-07', 'kwh_stroke', 'Energy per stroke'], ['FB-07', 'pack_kw', 'Hydraulic pack']], vis: [['VIS-BLA-01', 'reject_ppm', 'Rejects'], ['VIS-BLA-01', 'confidence', 'Confidence'], ['VIS-BLA-01', 'false_rej', 'False rejects']] },
  info: { all: ['Fine blanking · chain plates', 'Strip from the coil goes through the straightener into the 630 T triple-action press; plates drop onto the conveyor under the camera. The slide follows the live strokes per minute.',
    [['FB-07', 'spm', 'Strokes per minute'], ['FB-07', 'kwh_stroke', 'Energy per stroke'], ['FB-07', 'pack_kw', 'Hydraulic pack'], ['VIS-BLA-01', 'reject_ppm', 'Plate rejects'], ['VIS-BLA-01', 'confidence', 'Vision confidence'], ['VIS-BLA-01', 'false_rej', 'False rejects']]] },
};

/* ---------------- forging ---------------- */
function sceneForge(F, L) {
  shed(F, L, { x0: -6, y0: -6, x1: 34, y1: 6, h: 11, ridge: 1, bay: 8, u: 'fg', crane: true });
  billetHeater(F, L, { at: [0, 0, 0], a: 'BH-03', u: 'heater' });
  conveyor(F, L, { from: [8, 0, 1.0], to: [11.6, 0, 1.4], w: 0.6, a: 'BH-03', u: 'heater' });
  press(F, L, { at: [14, 0, 0], u: 'fg', h: 8, col: [150, 70, 60], feeder: false });
  press(F, L, { at: [20.5, 0, 0], u: 'fg', h: 5.5, col: [150, 70, 60], feeder: false });
  conveyor(F, L, { from: [22.5, 0, 1.4], to: [31, 0, 0.9], w: 0.8, a: 'VIS-FOR-01', u: 'vis' });
  mkLine(L)([[27, -1.3, 0], [27, -1.3, 3.4], [27, 0, 3.4]], 0.1, C.struct, { a: 'VIS-FOR-01', u: 'vis' });
  camera(F, L, { p: [27, 0, 3.3], look: [27, 0, 1.05], a: 'VIS-FOR-01', u: 'vis', fov: 0.55 });
  box(F, { c: [32, 0, 0], s: [1.2, 1.2, 0.9], col: [90, 90, 96], u: 'vis' });
}
const dynForge = (F, L, t, V, motion) => {
  billetHeaterDyn(F, L, t, V, { at: [0, 0, 0], a: 'BH-03', u: 'heater', motion });
  pressDyn(F, L, t + 0.4, { r: () => 30 }, { at: [14, 0, 0], u: 'fg', h: 8, motion }); pressDyn(F, L, t + 1.1, { r: () => 30 }, { at: [20.5, 0, 0], u: 'fg', h: 5.5, motion });
  for (let k = 0; k < 6; k++) { const x = 23 + frac(k / 6 + (motion ? t * 0.06 : 0)) * 7.6; const T0 = 900 - (x - 23) * 60; cyl(F, [x, 0, 1.4 - (x - 22.5) / 8.5 * 0.5 + 0.05], [x + 0.5, 0, 1.4 - (x - 22.5) / 8.5 * 0.5 + 0.05], 0.18, { col: T0 > 600 ? [240, 130, 60] : [120, 110, 104], glow: T0 > 600, a: 'VIS-FOR-01', u: 'vis', heat: () => T0 }, 8); }
};
const marksForge = (V, t) => [glow([14, 0, 2.2], 7 * (0.8 + 0.3 * Math.abs(Math.sin(t * 3)))), glow([7.6, 0, 1.3], 5)];
const forge = {
  title: '3D twin · forging cell 3 · billet heater, presses and surface camera · live', note: '3D model from the forge layout; values from the heater PLC, EMS and the vision PC',
  build: sceneForge, dyn: dynForge, marks: marksForge, yaw: -0.5, pitch: 0.42,
  views: { all: { label: 'Overview', distK: 0.8 }, heater: { label: 'Billet heater', assets: ['BH-03'] }, vis: { label: 'Surface camera', assets: ['VIS-FOR-01'], distK: 1.3 } },
  tags: { heater: 'Induction billet heater 900 kW', vis: 'Forging surface camera' },
  calls: { all: [['BH-03', 'exit_temp', 'Billet exit temp'], ['BH-03', 'power', 'Heater power'], ['BH-03', 'kwh_kg', 'Energy per kg'], ['VIS-FOR-01', 'reject_ppm', 'Surface rejects']],
    heater: [['BH-03', 'exit_temp', 'Exit temp'], ['BH-03', 'power', 'Power'], ['BH-03', 'kwh_kg', 'Energy per kg']], vis: [['VIS-FOR-01', 'reject_ppm', 'Rejects'], ['VIS-FOR-01', 'confidence', 'Confidence'], ['VIS-FOR-01', 'false_rej', 'False rejects']] },
  info: { all: ['Forging cell 3', 'Bars are heated to about 1,190 °C in the induction heater, forged and trimmed in the two presses and checked hot by the surface camera. Thermal mode shows the billet and part temperatures.',
    [['BH-03', 'exit_temp', 'Billet exit temp'], ['BH-03', 'power', 'Heater power'], ['BH-03', 'kwh_kg', 'Energy per kg'], ['VIS-FOR-01', 'reject_ppm', 'Surface rejects'], ['VIS-FOR-01', 'confidence', 'Vision confidence'], ['VIS-FOR-01', 'false_rej', 'False rejects']]] },
  watch: { all: 'An exit temperature below 1,150 °C gives laps and underfill; above 1,220 °C it gives scale and grain growth. Energy per kg rises when billets wait in the coil.' },
};

/* ---------------- utilities of the main plant ---------------- */
function sceneUtil(F, L) {
  roofSolar(F, L, { at: [-22, 6, 0], w: 22, d: 16, h: 5, a: 'PV-01', u: 'solar', rows: 7 });
  box(F, { c: [8, 0, 0], s: [36, 24, 0.12], col: C.concrete, u: 'util' });
  shed(F, L, { x0: -2, x1: 10, y0: -8, y1: 0, h: 5, ridge: 0.6, bay: 6, u: 'air' });
  compressor(F, L, { at: [1.5, -5.5, 0], a: 'AC-01', u: 'air' }); compressor(F, L, { at: [1.5, -2.2, 0], a: 'AC-02', u: 'air' });
  tank(F, L, { at: [8, -4, 0], r: 1.0, h: 3.6, roof: 0.5, col: C.white, u: 'air' });
  chiller(F, L, { at: [0, 4, 0], a: 'CH-01', u: 'cooling', s: 1.1 }); pump(F, L, { at: [7, 4, 0], a: 'CH-01', u: 'cooling' });
  coolingTower(F, L, { at: [11, 6, 0], cells: 2, a: 'CT-01', u: 'cooling' });
  transformer(F, L, { at: [19, -6, 0], a: 'TR-01', u: 'power', s: 1.2 });
  switchgear(F, L, { at: [16, -1.5, 0], n: 6, a: 'INC-01', u: 'power' });
  mkLine(L)([[19, -10, 0], [19, -10, 6.5], [19, -7, 6.5], [19, -7, 3.8]], 0.18, C.dark, { a: 'INC-01', u: 'power' });
  dgSet(F, L, { at: [21, 4, 0], a: 'DG-01', u: 'power' });
}
const dynUtil = (F, L, t) => coolingTowerDyn(F, L, t, { at: [11, 6, 0], cells: 2, a: 'CT-01', u: 'cooling' });
const util = {
  title: '3D twin · utilities · air, cooling, power and rooftop solar · live', note: '3D model from the utility layout; values from the EMS and the utility controllers',
  build: sceneUtil, dyn: dynUtil, yaw: -0.35, pitch: 0.55, tmax: 150,
  views: { all: { label: 'Overview' }, air: { label: 'Compressed air', assets: ['AC-01', 'AC-02'] }, cooling: { label: 'Cooling', assets: ['CH-01', 'CT-01'] }, power: { label: 'Power', assets: ['INC-01', 'TR-01', 'DG-01'] }, solar: { label: 'Rooftop solar', assets: ['PV-01'] } },
  tags: { air: 'Compressor room', cooling: 'Chiller and tower', power: 'Substation and DG', solar: 'Rooftop solar 1.4 MWp' },
  calls: { all: [['AC-02', 'kw_cfm', 'AC-02 kW/cfm'], ['AC-01', 'pressure', 'Header pressure'], ['CH-01', 'cop', 'Chiller COP'], ['TR-01', 'load', 'Transformer load'], ['PV-01', 'power', 'Solar power'], ['INC-01', 'pf', 'Power factor']],
    air: [['AC-01', 'pressure', 'AC-01 pressure'], ['AC-01', 'load', 'AC-01 load'], ['AC-01', 'kw_cfm', 'AC-01 kW/cfm'], ['AC-02', 'load', 'AC-02 load'], ['AC-02', 'kw_cfm', 'AC-02 kW/cfm']],
    cooling: [['CH-01', 'supply', 'Chilled water supply'], ['CH-01', 'cop', 'COP'], ['CH-01', 'approach', 'Chiller approach'], ['CT-01', 'cold_water', 'Tower cold water'], ['CT-01', 'approach', 'Tower approach']],
    power: [['INC-01', 'kva', 'Incomer kVA'], ['INC-01', 'pf', 'Power factor'], ['INC-01', 'thd_v', 'Voltage THD'], ['TR-01', 'load', 'Transformer load'], ['TR-01', 'oil_temp', 'Oil temp'], ['DG-01', 'load', 'DG load']],
    solar: [['PV-01', 'power', 'Solar power'], ['PV-01', 'pr', 'Performance ratio']] },
  info: { all: ['Utilities of the main plant', 'Two screw compressors, a 180 TR chiller with its cooling tower, the 22 kV incomer and 2.5 MVA transformer, a 1,010 kVA DG set and 1.4 MWp of rooftop solar on the assembly hall.',
    [['AC-02', 'kw_cfm', 'AC-02 kW/cfm'], ['CH-01', 'cop', 'Chiller COP'], ['TR-01', 'load', 'Transformer load'], ['INC-01', 'pf', 'Power factor'], ['PV-01', 'power', 'Solar power'], ['DG-01', 'load', 'DG load']]] },
  flowNote: 'Fans turn in the cooling tower',
};

/* ---------------- Bawal: kit packing and power ---------------- */
function sceneBwl(F, L) {
  shed(F, L, { x0: -4, y0: -5, x1: 18, y1: 5, h: 7, ridge: 0.8, bay: 5.5, u: 'kits' });
  conveyor(F, L, { from: [-2, 0, 0.9], to: [16, 0, 0.9], w: 1.0, u: 'kits' });
  for (let k = 0; k < 4; k++) box(F, { c: [1 + k * 2.2, 1.6, 0], s: [1.4, 1.0, 0.9], col: [214, 218, 222], u: 'kits' });
  mkLine(L)([[11, -1.4, 0], [11, -1.4, 3.4], [11, 0, 3.4]], 0.1, C.struct, { a: 'VIS-KIT-01', u: 'kits' });
  camera(F, L, { p: [11, 0, 3.3], look: [11, 0, 1.0], a: 'VIS-KIT-01', u: 'kits', fov: 0.6 });
  box(F, { c: [16.5, 1.6, 0], s: [1.4, 1.2, 1.6], col: C.wood, u: 'kits' });
  box(F, { c: [27, 0, 0], s: [12, 12, 0.12], col: C.concrete, u: 'power' });
  transformer(F, L, { at: [26, -2, 0], a: 'TR-B2', u: 'power', s: 1.2 });
  switchgear(F, L, { at: [23.5, 3.5, 0], n: 6, a: 'INC-B1', u: 'power' });
  mkLine(L)([[26, -6, 0], [26, -6, 6.5], [26, -3, 6.5], [26, -3, 3.8]], 0.18, C.dark, { a: 'INC-B1', u: 'power' });
}
const dynBwl = (F, L, t, V, motion) => { for (let k = 0; k < 6; k++) { const x = -1.5 + frac(k / 6 + (motion ? t * 0.04 : 0)) * 17; box(F, { c: [x, 0, 0.92], s: [0.8, 0.6, 0.35], col: C.tan, a: x > 10.4 && x < 11.6 ? 'VIS-KIT-01' : undefined, u: 'kits' }); } };
const bwl = {
  title: '3D twin · Bawal · kit packing line and substation · live', note: '3D model from the plant layout; values from the EMS and the kit camera',
  build: sceneBwl, dyn: dynBwl, yaw: -0.55, pitch: 0.48, tmax: 150,
  views: { all: { label: 'Overview' }, kits: { label: 'Kit packing', assets: ['VIS-KIT-01'], distK: 2.2 }, power: { label: 'Substation', assets: ['INC-B1', 'TR-B2'] } },
  tags: { kits: 'Kit packing line', power: '11 kV substation' },
  calls: { all: [['TR-B2', 'oil_temp', 'Transformer oil'], ['TR-B2', 'load', 'Transformer load'], ['INC-B1', 'pf', 'Power factor'], ['VIS-KIT-01', 'reject_ppm', 'Kit rejects']],
    kits: [['VIS-KIT-01', 'reject_ppm', 'Kit rejects'], ['VIS-KIT-01', 'confidence', 'Confidence'], ['VIS-KIT-01', 'false_rej', 'False rejects']],
    power: [['INC-B1', 'kva', 'Incomer kVA'], ['INC-B1', 'pf', 'Power factor'], ['INC-B1', 'thd_v', 'Voltage THD'], ['TR-B2', 'load', 'Transformer load'], ['TR-B2', 'oil_temp', 'Oil temp'], ['TR-B2', 'thd', 'Current THD']] },
  info: { all: ['Bawal · kit packing and power', 'Chain and sprocket kits are packed at four benches; the camera checks each kit before the carton is sealed. The plant is fed at 11 kV through a 2 MVA transformer.',
    [['VIS-KIT-01', 'reject_ppm', 'Kit rejects'], ['VIS-KIT-01', 'confidence', 'Kit camera confidence'], ['TR-B2', 'load', 'Transformer load'], ['TR-B2', 'oil_temp', 'Oil temp'], ['INC-B1', 'kva', 'Incomer kVA'], ['INC-B1', 'pf', 'Power factor']]] },
};

export default twinBoards({ 'twin-heat-treat': ht, 'twin-assembly': asm, 'twin-sprocket': spr, 'twin-press': fb, 'twin-forging': forge, 'twin-utilities': util, 'twin-bawal': bwl });
