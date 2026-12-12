/* Polyester and cotton yarn complex: 3D twins. The CP line is one continuous process from PTA and MEG to melt and
   chips. Melt spinning is drawn as the spinning tower (spin beams, quench, interfloor tubes, godets, winders) of the
   two POY lines and the FDY line. The DTY hall holds the five DTY machines with the package inspection conveyor. The
   cotton mill is one process from blow room to autoconer. Industrial yarn, utilities and dispatch close the set.
   Threadlines, packages, cages and the bale plucker move with live speed. */
import { twinBoards } from './twin3d.jsx';
import { C, add, box, cyl, lathe, quad, mkLine, frac, clamp } from './twin-geo.js';
import { shed, tank, pump, motor, compressor, chiller, transformer, switchgear, coolingTower, coolingTowerDyn, camera, cabinet, stackLight, conveyor } from './twin-kit.js';
import { structure, hVessel, chimney } from './twin-energy.js';
import { platform, pipe, reactor, reactorDyn, column, hx, hut, floorQuad } from './twin-process.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const YARN = [236, 236, 228]; const POLY = [226, 214, 170]; const COT = [240, 238, 230];
const pkg = (F, p, r, len, opt) => lathe(F, { o: p, ax: [0, 1, 0], prof: [[0.08, -len / 2 - 0.05], [r, -len / 2], [r, len / 2], [0.08, len / 2 + 0.05]], seg: 10, cap0: true, cap1: true, col: YARN, ...opt });

/* ================= CP line: PTA and MEG to melt and chips ================= */
function sceneCP(F, L) {
  floorQuad(F, -26, -16, 50, 16, 'cp');
  /* raw materials and paste */
  lathe(F, { o: [-22, -8, 0], prof: [[0.4, 3], [3, 7], [3, 18], [0.5, 19]], seg: 18, cap1: true, col: C.white, u: 'ES-101' });
  tank(F, L, { at: [-22, 6, 0], r: 3, h: 9, roof: 0.6, col: [214, 218, 222], u: 'ES-101' });
  reactor(F, L, { at: [-12, 0, 1.5], r: 1.4, h: 2.4, u: 'ES-101', col: C.white });
  pipe(L, [[-22, -8, 3], [-22, -3, 3], [-12, -1, 5.6]], { u: 'ES-101', flow: 'pellet', w: 0.24 });
  pipe(L, [[-19, 6, 2], [-14, 2, 3]], { u: 'ES-101', flow: 'chem' });
  /* reactor train in the structure */
  structure(F, L, { x0: -6, y0: -7, x1: 22, y1: 7, h: 24, floor: 8, u: 'cp' });
  [8, 16].forEach(z => platform(F, L, { x0: -6, y0: -7, x1: 22, y1: 7, z, u: 'cp', cols: false }));
  reactor(F, L, { at: [-1, 0, 8.2], r: 3.0, h: 6, a: 'ES-101', u: 'ES-101', col: [220, 222, 224], heat: V => V.r('ES-101', 'temp', 258) });
  column(F, L, { at: [4, -4, 16.2], r: 0.9, h: 7, a: 'ES-101', u: 'ES-101', trays: 6 });
  reactor(F, L, { at: [9, 0, 8.2], r: 2.2, h: 3.4, a: 'PP-102', u: 'PP-102', col: [220, 222, 224], heat: V => V.r('PP-102', 'temp', 273) });
  hVessel(F, L, { at: [16, 0, 3.0], len: 10, r: 1.8, a: 'FN-103', u: 'FN-103', col: [214, 216, 220], heat: V => V.r('FN-103', 'melt_temp', 284), cut: true });
  motor(F, L, { at: [22.2, 0, 3.0], ax: [1, 0, 0], len: 1.6, r: 0.6, a: 'FN-103', u: 'FN-103', col: C.blue });
  /* vacuum system: steam ejectors, condensers and hot well */
  [[2, 9.5], [6, 9.5]].forEach(([x, y]) => lathe(F, { o: [x, y, 0], prof: [[0.6, 0], [0.6, 14], [0.2, 14.8]], seg: 12, cap0: true, cap1: true, col: C.steel, a: 'VJ-104', u: 'VJ-104' }));
  pipe(L, [[2, 9.5, 14.8], [2, 9.5, 15.6], [16, 2, 15.6], [16, 0, 4.8]], { a: 'VJ-104', u: 'VJ-104', flow: 'gas', w: 0.24 });
  pipe(L, [[6, 9.5, 12], [9, 6, 12], [9, 0, 12.6]], { a: 'VJ-104', u: 'VJ-104', flow: 'gas', w: 0.2 });
  box(F, { c: [4, 12, 0], s: [5, 2.4, 1.6], col: [150, 170, 190], a: 'VJ-104', u: 'VJ-104' });
  /* HTM heaters with their stack */
  box(F, { c: [-12, 11, 0], s: [6, 4, 6], col: [176, 92, 74], a: 'HTM-105', u: 'HTM-105', cut: true, heat: V => V.r('HTM-105', 'supply_temp', 318) + 300 });
  chimney(F, { at: [-16, 13, 0], h: 22, r: 0.8, a: 'HTM-105', u: 'HTM-105' });
  pipe(L, [[-9, 11, 5], [-6, 7, 8.6], [18, 7, 8.6], [18, 2, 5]], { a: 'HTM-105', u: 'HTM-105', flow: 'oil', w: 0.2 });
  /* melt booster pumps, filter, manifold to spinning and the chip line */
  [[27, -1.5], [27, 1.5]].forEach(([x, y]) => { box(F, { c: [x, y, 0], s: [1.6, 1.2, 1.4], col: C.machine, a: 'MP-106', u: 'MP-106' }); motor(F, L, { at: [x + 1.2, y, 0.8], ax: [1, 0, 0], len: 1.2, r: 0.4, a: 'MP-106', u: 'MP-106' }); });
  [[31, -1.2], [31, 1.2]].forEach(([x, y]) => lathe(F, { o: [x, y, 0], prof: [[0.55, 0], [0.55, 3], [0.2, 3.4]], seg: 12, cap0: true, cap1: true, col: C.steel, a: 'MP-106', u: 'MP-106', heat: V => V.r('MP-106', 'melt_temp', 287) }));
  pipe(L, [[21, 0, 1.4], [26, 0, 1.4]], { a: 'MP-106', u: 'MP-106', flow: 'melt', w: 0.24 });
  pipe(L, [[31, 0, 3.6], [31, 0, 6], [47, 0, 6], [47, 0, 14]], { a: 'MP-106', u: 'MP-106', flow: 'melt', w: 0.24 });
  box(F, { c: [47, 0, 14], s: [5, 6, 2], col: [214, 218, 222], u: 'MP-106' });
  pipe(L, [[31, 1.2, 1.4], [36, 9, 1.4]], { a: 'CH-107', u: 'CH-107', flow: 'melt', w: 0.18 });
  box(F, { c: [37.5, 9, 0], s: [3, 1.6, 1.2], col: [150, 180, 200], a: 'CH-107', u: 'CH-107' });
  box(F, { c: [40.5, 9, 0], s: [1.6, 1.6, 1.8], col: C.green, a: 'CH-107', u: 'CH-107' });
  lathe(F, { o: [44, 9, 0], prof: [[0.3, 2], [1.8, 4], [1.8, 11], [0.3, 11.6]], seg: 14, cap1: true, col: C.white, a: 'CH-107', u: 'CH-107' });
  [[42.6, 7.6], [45.4, 7.6], [42.6, 10.4], [45.4, 10.4]].forEach(([x, y]) => mkLine(L)([[x, y, 0], [x, y, 4]], 0.14, C.struct, { a: 'CH-107', u: 'CH-107' }));
  [[-24, -10], [-20, -10], [-24, -6], [-20, -6]].forEach(([x, y]) => mkLine(L)([[x, y, 0], [x, y, 7]], 0.16, C.struct, { u: 'ES-101' }));
  pipe(L, [[-1, -0.6, 8.2], [-1, -2, 7], [9, -2, 7], [9, -0.4, 8.2]], { a: 'ES-101', u: 'ES-101', flow: 'chem' });
  pipe(L, [[9, 0, 8.2], [9, -1, 5.4], [11, -1, 4.6]], { a: 'PP-102', u: 'PP-102', flow: 'melt' });
}
function dynCP(F, L, t, V, motion) {
  reactorDyn(F, L, t, { at: [-1, 0, 8.2], r: 3.0, h: 6, a: 'ES-101', u: 'ES-101', rpm: 30, motion });
  reactorDyn(F, L, t, { at: [9, 0, 8.2], r: 2.2, h: 3.4, a: 'PP-102', u: 'PP-102', rpm: 20, motion });
  const rot = motion ? t * 0.6 : 0; for (let k = 0; k < 6; k++) { const x = 11.5 + k * 1.6; mkLine(L)([[x, 1.6 * Math.cos(rot + k), 3 + 1.6 * Math.sin(rot + k)], [x, -1.6 * Math.cos(rot + k), 3 - 1.6 * Math.sin(rot + k)]], 0.08, C.dark, { a: 'FN-103', u: 'FN-103' }); }
}
function marksCP(V, t) {
  return [glow([-12, 9, 2], 10, 0.6 + 0.2 * Math.sin(t * 4), '#f59a3c'), ...stackLight([27, -2.6, 2.0], V.st('MP-106')),
    ...(V.r('MP-106', 'filter_dp', 30) > 55 ? [dot([31, 0, 3.4], 'Filter Δp')] : []), ...(V.r('FN-103', 'vacuum', 1) > 2 ? [dot([16, 0, 5], 'Vacuum')] : [])];
}
const boardCP = {
  title: '3D twin · CP line · PTA and MEG to melt and chips · live', note: '3D model of the continuous polymerisation line: PTA silo and MEG tank, paste mixer, esterifier with its column, prepolymeriser and the disc ring finisher under vacuum, HTM heaters, melt booster pumps and filters to the spinning manifold, and the chip line. Cutaway shows the agitators and the finisher discs turning.',
  build: sceneCP, dyn: dynCP, marks: marksCP, yaw: -0.55, pitch: 0.4, shadows: false, tmax: 600,
  views: { all: { label: 'CP line', tgt: [10, 0, 6], dist: 84 }, 'ES-101': { label: 'Esterifier', assets: ['ES-101'], distK: 0.9 }, 'PP-102': { label: 'Prepoly', assets: ['PP-102'], distK: 1.6 }, 'FN-103': { label: 'Finisher', assets: ['FN-103', 'VJ-104'], distK: 1.1 }, 'HTM-105': { label: 'HTM', assets: ['HTM-105'], distK: 1.2 }, melt: { label: 'Melt', assets: ['MP-106', 'CH-107'], distK: 1.0 } },
  tags: { 'ES-101': 'Esterification', 'FN-103': 'Finisher', 'MP-106': 'Melt pumps and filters', 'CH-107': 'Chip line' },
  calls: { all: [['ES-101', 'temp', 'Esterifier'], ['PP-102', 'vacuum', 'Prepoly vacuum'], ['FN-103', 'iv', 'Melt IV'], ['FN-103', 'vacuum', 'Finisher vacuum'], ['HTM-105', 'supply_temp', 'HTM supply'], ['MP-106', 'filter_dp', 'Filter Δp']],
    'ES-101': [['ES-101', 'temp', 'Temperature'], ['ES-101', 'pressure', 'Pressure'], ['ES-101', 'level', 'Level'], ['ES-101', 'mole_ratio', 'Mole ratio']],
    'PP-102': [['PP-102', 'temp', 'Temperature'], ['PP-102', 'vacuum', 'Vacuum'], ['PP-102', 'level', 'Level']],
    'FN-103': [['FN-103', 'vacuum', 'Vacuum'], ['FN-103', 'melt_temp', 'Melt'], ['FN-103', 'torque', 'Torque'], ['FN-103', 'iv', 'IV'], ['VJ-104', 'suction', 'Ejector suction'], ['VJ-104', 'seal_temp', 'Seal water']],
    'HTM-105': [['HTM-105', 'supply_temp', 'Supply'], ['HTM-105', 'return_temp', 'Return'], ['HTM-105', 'gas_flow', 'Gas'], ['HTM-105', 'stack_temp', 'Stack']],
    melt: [['MP-106', 'discharge_pressure', 'Melt pressure'], ['MP-106', 'filter_dp', 'Filter Δp'], ['MP-106', 'melt_temp', 'Melt'], ['MP-106', 'vibration', 'Pump vibration'], ['CH-107', 'throughput', 'Chips'], ['CH-107', 'chip_moisture', 'Chip moisture']] },
  info: { all: ['CP line', 'PTA and MEG are mixed to a paste and esterified; the prepolymeriser and the disc ring finisher build the chain under vacuum to IV 0.64; booster pumps push melt through the filters to the spin beams, and the rest is cut to chips.',
    [['ES-101', 'temp', 'Esterifier'], ['FN-103', 'iv', 'Melt IV'], ['FN-103', 'vacuum', 'Finisher vacuum'], ['HTM-105', 'supply_temp', 'HTM supply'], ['MP-106', 'discharge_pressure', 'Melt pressure'], ['CH-107', 'throughput', 'Chips']]] },
  flows: [['PTA', 'pellet'], ['MEG and paste', 'chem'], ['Melt', 'melt'], ['HTM oil', 'oil'], ['Vacuum', 'gas']],
  watch: { all: 'Finisher vacuum drifting up with torque falling means IV will drop on every spin beam: check the ejector motive steam and the seal water before the grade goes off.' },
};

/* ================= melt spinning tower: POY 1, POY 2 and FDY 1 ================= */
const SL = [['SB-201', 'QA-201', 'WB-201A', -8, 'POY 1'], ['SB-202', null, 'WB-202A', 0, 'POY 2'], ['SB-211', null, 'WB-211A', 8, 'FDY 1']];
const ZB = 15, ZQ = 10.5, ZW = 0;
function sceneSpin(F, L) {
  floorQuad(F, -6, -14, 30, 14, 'spn');
  structure(F, L, { x0: -4, y0: -12, x1: 28, y1: 12, h: 18, floor: 6, u: 'spn' });
  platform(F, L, { x0: -4, y0: -12, x1: 28, y1: 12, z: 13.6, u: 'spn', cols: false });
  platform(F, L, { x0: -4, y0: -12, x1: 28, y1: 12, z: 6, u: 'spn', cols: false });
  pipe(L, [[-4, -12, 16.8], [-4, 10, 16.8], [24, 10, 16.8]], { u: 'spn', flow: 'melt', w: 0.24 });
  SL.forEach(([sb, qa, wb, y, nm], i) => {
    box(F, { c: [12, y, ZB - 1.2], s: [22, 2.0, 1.6], col: [190, 150, 120], a: sb, u: sb, cut: true, heat: V => V.r(sb, 'beam_temp', 290) });
    for (let k = 0; k < 4; k++) box(F, { c: [3 + k * 6, y + 1.4, ZB + 0.4], s: [1.0, 0.8, 0.8], col: C.machine, a: sb, u: sb });
    pipe(L, [[12, 10, 16.8], [12, y + 1, 16.8], [12, y, ZB + 0.4]], { a: sb, u: sb, flow: 'melt' });
    box(F, { c: [12, y, ZQ - 2.4], s: [22, 1.8, 2.8], col: [196, 214, 226], a: qa || sb, u: qa || sb });
    quad(F, [[1, y - 0.92, ZQ - 2.2], [23, y - 0.92, ZQ - 2.2], [23, y - 0.92, ZQ + 0.2], [1, y - 0.92, ZQ + 0.2]], { col: C.glass, a: qa || sb, u: qa || sb });
    box(F, { c: [-2.4, y, ZQ - 2.8], s: [2.2, 3, 3.4], col: [150, 170, 190], a: qa || sb, u: qa || sb });
    if (i === 2) { box(F, { c: [12, y + 0.4, 6], s: [22, 1.6, 1.3], col: [200, 160, 110], a: 'GD-211', u: 'GD-211', heat: V => V.r('GD-211', 'gr2_temp', 128) });
      for (let k = 0; k < 8; k++) cyl(F, [1.8 + k * 2.9, y - 0.4, 6.65], [1.8 + k * 2.9, y - 0.9, 6.65], 0.32, { col: C.steel, a: 'GD-211', u: 'GD-211' }, 10); }
    for (let k = 0; k < 8; k++) { const x = 1.8 + k * 2.9;
      box(F, { c: [x, y, 0], s: [2.4, 1.6, 2.2], col: [214, 218, 222], a: wb, u: wb });
      box(F, { c: [x, y - 0.6, 2.2], s: [2.0, 0.4, 0.7], col: C.navy, a: wb, u: wb }); }
  });
  /* spinneret face cameras on the POY lines */
  [-8, 0].forEach(y => { mkLine(L)([[0, y - 2.4, 13.6], [0, y - 2.4, 12.6], [3, y - 2.4, 12.6]], 0.08, C.struct, { a: 'SPV-01', u: 'SPV-01' }); camera(F, L, { p: [3, y - 2.2, 12.5], look: [4, y, 13.5], a: 'SPV-01', u: 'SPV-01', fov: 0.5, size: 0.7 }); });
}
function dynSpin(F, L, t, V, motion) {
  SL.forEach(([sb, qa, wb, y], i) => {
    const sp = V.r(wb, 'speed', i === 2 ? 4500 : 3200);
    for (let k = 0; k < 8; k++) { const x = 1.8 + k * 2.9; const zt = i === 2 ? [[x, y, ZB - 1.2], [x, y, 6.7], [x, y - 0.6, 6.65], [x + 0.6, y - 0.6, 3.0]] : [[x, y, ZB - 1.2], [x, y - 0.4, 3.0]];
      mkLine(L)(zt, 0.03, YARN, { a: sb, u: sb, op: 0.9 });
      const fill = motion ? frac(t / 40 + k * 0.13) : 0.6; const r = 0.22 + 0.3 * fill;
      [-0.6, 0.6].forEach(dx => pkg(F, [x + dx, y - 0.95, 1.6], r, 0.5, { a: wb, u: wb })); }
    if (motion) { const tr = Math.sin(t * sp / 300); for (let k = 0; k < 8; k++) mkLine(L)([[1.8 + k * 2.9 + 0.6 * tr, y - 0.85, 2.22], [1.8 + k * 2.9 + 0.6 * tr, y - 1.0, 2.22]], 0.08, C.orange, { a: wb, u: wb }); }
  });
}
function marksSpin(V) {
  const m = [blue([4, -8, 13.5]), blue([4, 0, 13.5])];
  SL.forEach(([sb, qa, wb, y]) => m.push(...stackLight([24, y - 1.1, 2.4], V.st(wb))));
  if (V.r('WB-202A', 'spindle_vibration', 3) > 4.5) m.push(dot([1.8 + 4 * 2.9, -1, 1.8], 'Pos 14 chuck'));
  if (V.r('SB-201', 'break_rate', 2) > 2.6) m.push(dot([12, -8, ZB - 0.4], 'Breaks'));
  return m;
}
const sbCalls = (sb, wb) => [[sb, 'beam_temp', 'Beam'], [sb, 'pack_pressure', 'Pack pressure'], [sb, 'pack_life', 'Pack life'], [sb, 'break_rate', 'Breaks'], [wb, 'speed', 'Winder speed'], [wb, 'spindle_vibration', 'Chuck vibration']];
const boardSpin = {
  title: '3D twin · melt spinning · POY lines 1 and 2 and FDY line 1 · live', note: '3D model of the spinning tower: melt manifold and spin beams on the top floor, quench cabinets, interfloor tubes, the FDY godets and the take-up winders on the ground floor. Threadlines run to the winders; packages grow and traverse guides move at the live winder speed.',
  build: sceneSpin, dyn: dynSpin, marks: marksSpin, yaw: -0.5, pitch: 0.35, shadows: false, tmax: 400,
  views: { all: { label: 'Spinning', tgt: [12, 0, 7], dist: 66 }, poy1: { label: 'POY 1', assets: ['SB-201', 'QA-201', 'WB-201A'], distK: 0.9 }, poy2: { label: 'POY 2', assets: ['SB-202', 'WB-202A'], distK: 0.9 }, fdy: { label: 'FDY 1', assets: ['SB-211', 'GD-211', 'WB-211A'], distK: 0.9 }, wind: { label: 'Winders', assets: ['WB-201A', 'WB-202A', 'WB-211A'], distK: 0.8 }, 'SPV-01': { label: 'Cameras', assets: ['SPV-01'], distK: 1.6 } },
  tags: { 'SB-201': 'POY 1 spin beam', 'SB-202': 'POY 2 spin beam', 'SB-211': 'FDY 1 spin beam', 'QA-201': 'Quench POY 1', 'GD-211': 'FDY godets', 'WB-202A': 'Winders POY 2' },
  calls: { all: [['SB-201', 'break_rate', 'POY 1 breaks'], ['QA-201', 'velocity', 'Quench air'], ['SB-201', 'pack_life', 'POY 1 pack life'], ['WB-202A', 'spindle_vibration', 'WB-202A chuck'], ['GD-211', 'gr2_temp', 'FDY godet 2'], ['SPV-01', 'drips', 'Drips']],
    poy1: [...sbCalls('SB-201', 'WB-201A'), ['QA-201', 'velocity', 'Quench air'], ['QA-201', 'filter_dp', 'Quench filter']], poy2: sbCalls('SB-202', 'WB-202A'),
    fdy: [...sbCalls('SB-211', 'WB-211A'), ['GD-211', 'gr1_temp', 'Godet 1'], ['GD-211', 'gr2_temp', 'Godet 2'], ['GD-211', 'opu', 'Oil pick-up']],
    wind: [['WB-201A', 'speed', 'WB-201A speed'], ['WB-201A', 'full_doff', 'WB-201A full doff'], ['WB-202A', 'spindle_vibration', 'WB-202A chuck'], ['WB-202A', 'bearing_temp', 'WB-202A bearing'], ['WB-211A', 'speed', 'WB-211A speed'], ['WB-211A', 'full_doff', 'WB-211A full doff']],
    'SPV-01': [['SPV-01', 'drips', 'Drips'], ['SPV-01', 'wipes_done', 'Wipes done'], ['SPV-01', 'line_breaks', 'Line breaks']] },
  info: { all: ['Melt spinning', 'Melt from the CP line is metered into each spin pack; filaments are cooled in the quench cabinets, oiled and wound at 3,000–4,500 m/min as POY, or drawn on heated godets as FDY.',
    [['SB-201', 'throughput', 'POY 1 output'], ['SB-202', 'throughput', 'POY 2 output'], ['SB-211', 'throughput', 'FDY 1 output'], ['SB-201', 'break_rate', 'POY 1 breaks'], ['QA-201', 'velocity', 'Quench air'], ['WB-202A', 'spindle_vibration', 'WB-202A chuck']]] },
  flows: [['Melt', 'melt']], flowNote: 'Packages grow and guides traverse at the live winder speed',
  watch: { all: 'Breaks rising on one line with quench air velocity falling is a choked quench filter and old packs: change the filter and the packs past 40 days.' },
};

/* ================= DTY hall ================= */
const DTY = ['DTY-01', 'DTY-02', 'DTY-03', 'DTY-04', 'DTY-05'].map((id, k) => [id, k * 7]);
const DL = 18;
function dtyMachine(F, L, { x, a, u, black }) {
  const ln = mkLine(L);
  box(F, { c: [x, DL / 2, 0], s: [2.2, DL, 1.4], col: [214, 218, 222], a, u });
  [-1, 1].forEach(s => {
    box(F, { c: [x + s * 1.6, DL / 2, 3.0], s: [0.5, DL, 0.7], col: [200, 150, 100], a, u, cut: true, heat: V => V.r(a, 'heater_temp', 205) });
    box(F, { c: [x + s * 1.3, DL / 2, 1.4], s: [0.5, DL, 1.0], col: [180, 186, 194], a, u });
    for (let k = 0; k < 6; k++) [0.7, 1.6].forEach(z => cyl(F, [x + s * 3.4, 1.5 + k * 3, z], [x + s * 3.4, 2.1 + k * 3, z], 0.3, { col: black ? [60, 60, 64] : POLY, a, u }, 8));
    for (let y = 0.5; y <= DL; y += 4.25) ln([[x + s * 3.4, y, 0], [x + s * 3.4, y, 2.2]], 0.08, C.struct, { a, u });
    for (let y = 0.5; y <= DL; y += 4.25) ln([[x + s * 1.6, y, 0], [x + s * 1.6, y, 3.6]], 0.08, C.struct, { a, u });
  });
}
function sceneDTY(F, L) {
  floorQuad(F, -8, -12, 38, 22, 'dty');
  shed(F, L, { x0: -6, y0: -10, x1: 36, y1: 20, h: 8, ridge: 1, bay: 7.5, u: 'dty' });
  DTY.forEach(([id, x], k) => { dtyMachine(F, L, { x, a: id, u: id, black: k === 4 }); cabinet(F, { at: [x, -0.8, 0], s: [1.6, 0.8, 2.0], a: id, u: id }); });
  conveyor(F, L, { from: [-4, -5, 1.0], to: [32, -5, 1.0], w: 1.0, a: 'PIS-01', u: 'PIS-01', flow: 'product' });
  box(F, { c: [24, -5, 0], s: [3, 2.2, 2.6], col: [214, 218, 222], a: 'PIS-01', u: 'PIS-01' });
  quad(F, [[22.6, -6.11, 1.2], [25.4, -6.11, 1.2], [25.4, -6.11, 2.3], [22.6, -6.11, 2.3]], { col: C.glass, a: 'PIS-01', u: 'PIS-01' });
  camera(F, L, { p: [24, -5, 3.4], look: [24, -5, 1.1], a: 'PIS-01', u: 'PIS-01', fov: 0.5, size: 0.7 });
  box(F, { c: [29.5, -6.6, 0], s: [1.2, 1.0, 0.8], col: C.red, a: 'PIS-01', u: 'PIS-01' });
}
function dynDTY(F, L, t, V, motion) {
  DTY.forEach(([id, x]) => { const sp = V.r(id, 'speed', 800); const tr = motion ? Math.sin(t * sp / 120) : 0;
    [-1, 1].forEach(s => { for (let k = 0; k < 6; k++) { const y = 1.5 + k * 3 + 0.3; pkg(F, [x + s * 1.3, y, 2.3], 0.42, 0.55, { a: id, u: id }); mkLine(L)([[x + s * 1.55, y + 0.4 * tr, 2.0], [x + s * 1.55, y + 0.4 * tr, 2.15]], 0.07, C.orange, { a: id, u: id }); } }); });
  const v = motion ? 0.6 : 0; for (let k = 0; k < 9; k++) { const x = -3.5 + frac(k / 9 + t * v / 36) * 35; pkg(F, [x, -5, 1.45], 0.4, 0.5, { a: 'PIS-01', u: 'PIS-01' }); }
}
function marksDTY(V) {
  const m = [blue([24, -5, 1.2]), ...DTY.flatMap(([id, x]) => stackLight([x + 0.7, -0.8, 2.3], V.st(id)))];
  if (V.r('DTY-04', 'heater_temp', 205) > 208) m.push(dot([21 + 1.6, 12, 3.5], 'Heater zone 7'));
  return m;
}
const dtyCalls = id => [[id, 'speed', 'Speed'], [id, 'heater_temp', 'Primary heater'], [id, 'dy_ratio', 'D/Y ratio'], [id, 't2', 'T2 tension'], [id, 'breaks', 'Breaks'], [id, 'efficiency', 'Efficiency']];
const boardDTY = {
  title: '3D twin · DTY hall · five texturising machines and package inspection · live', note: '3D model of DTY hall 1: five draw-texturising machines with their POY creels, primary heaters and take-up packages, and the package inspection conveyor to packing. Traverse guides move at the live machine speed.',
  build: sceneDTY, dyn: dynDTY, marks: marksDTY, yaw: -0.6, pitch: 0.5, shadows: false, tmax: 400,
  views: { all: { label: 'DTY hall', tgt: [14, 5, 1], dist: 62 }, ...Object.fromEntries(DTY.map(([id]) => [id, { label: id, assets: [id], distK: 0.9 }])), 'PIS-01': { label: 'Inspection', assets: ['PIS-01'], distK: 0.8 } },
  tags: { 'DTY-01': 'DTY 1 · 150/48', 'DTY-03': 'DTY 3 · 75/36', 'DTY-04': 'DTY 4 · 150/48', 'DTY-05': 'DTY 5 · dope-dyed', 'PIS-01': 'Package inspection' },
  calls: { all: [['DTY-04', 'heater_temp', 'DTY-04 heater'], ['DTY-04', 't2', 'DTY-04 T2'], ['DTY-02', 'efficiency', 'DTY-02 efficiency'], ['DTY-05', 'breaks', 'DTY-05 breaks'], ['PIS-01', 'a_grade', 'A grade'], ['PIS-01', 'reject_rate', 'Rejects']],
    ...Object.fromEntries(DTY.map(([id]) => [id, dtyCalls(id)])), 'PIS-01': [['PIS-01', 'inspected', 'Inspected'], ['PIS-01', 'a_grade', 'A grade'], ['PIS-01', 'reject_rate', 'Rejects'], ['PIS-01', 'broken_fil', 'Broken filaments'], ['PIS-01', 'conf', 'Confidence']] },
  info: { all: ['DTY hall 1', 'POY from the creels is drawn and false-twisted over the primary heaters and wound as textured yarn; every package passes the camera station for broken filaments and shade before packing.',
    [['DTY-01', 'speed', 'DTY-01 speed'], ['DTY-02', 'efficiency', 'DTY-02 efficiency'], ['DTY-03', 'breaks', 'DTY-03 breaks'], ['DTY-04', 'heater_temp', 'DTY-04 heater'], ['DTY-05', 'efficiency', 'DTY-05 efficiency'], ['PIS-01', 'a_grade', 'A grade']]] },
  flows: [['Packages to packing', 'product']], flowNote: 'Traverse guides move at the live machine speed',
  watch: { all: 'A primary heater zone running hot makes yarn that dyes darker: hold the lot and check the zone sensor before it mixes with good packages.' },
};

/* ================= cotton mill: blow room to autoconer ================= */
const RFX = Array.from({ length: 6 }, (_, k) => 44 + k * 4);
function sceneCotton(F, L) {
  floorQuad(F, -6, -16, 90, 16, 'cot');
  shed(F, L, { x0: -4, y0: -14, x1: 88, y1: 14, h: 8, ridge: 1, bay: 8, u: 'cot' });
  /* blow room: bales, plucker rail, cleaners, contamination sorter, chute feed */
  for (let k = 0; k < 8; k++) box(F, { c: [1 + k * 1.3, -8, 0], s: [1.1, 2.2, 1.3], col: [230, 226, 214], u: 'BR-01' });
  mkLine(L)([[0, -9.6, 0.2], [12, -9.6, 0.2]], 0.14, C.dark, { a: 'BR-01', u: 'BR-01' });
  [[4, -2], [8, -2], [12, -2]].forEach(([x, y], k) => box(F, { c: [x, y, 0], s: [2.4, 2.0, 2.4 + k * 0.3], col: [200, 206, 214], a: 'BR-01', u: 'BR-01' }));
  box(F, { c: [8, 3.4, 0], s: [2, 2, 2.6], col: [214, 218, 222], a: 'BRV-01', u: 'BRV-01' });
  camera(F, L, { p: [8, 3.4, 3.6], look: [8, 3.4, 2.6], a: 'BRV-01', u: 'BRV-01', fov: 0.6, size: 0.7, frustum: false });
  pipe(L, [[6, -6, 2.2], [4, -3, 2.6], [12, -2, 3], [8, 3.4, 3.2], [16, 3, 3.6], [16, 8, 3.6]], { a: 'BR-01', u: 'BR-01', flow: 'air', w: 0.3 });
  /* cards */
  for (let k = 0; k < 6; k++) { const y = -10 + k * 3.4; box(F, { c: [19, y, 0], s: [4.2, 1.8, 1.8], col: [214, 218, 222], a: 'CD-01', u: 'CD-01' }); cyl(F, [17.8, y - 0.9, 1.4], [17.8, y + 0.9, 1.4], 0.7, { col: C.green, a: 'CD-01', u: 'CD-01' }, 14); lathe(F, { o: [22, y, 0], prof: [[0.4, 0], [0.4, 1.1]], seg: 10, cap1: true, col: C.red, a: 'CD-01', u: 'CD-01' }); }
  /* draw frames, combers, simplex */
  [[-8, 'DF-01'], [-4, 'DF-01']].forEach(([y, a]) => { box(F, { c: [28, y, 0], s: [3.4, 1.4, 1.6], col: [214, 218, 222], a, u: a }); [26.4, 29.6].forEach(x => lathe(F, { o: [x, y + 1.4, 0], prof: [[0.4, 0], [0.4, 1.1]], seg: 10, cap1: true, col: C.blue, a, u: a })); });
  for (let k = 0; k < 4; k++) box(F, { c: [28 + (k % 2) * 4.2, 2 + Math.floor(k / 2) * 3.6, 0], s: [3.6, 1.6, 1.6], col: [200, 210, 220], a: 'CB-01', u: 'CB-01' });
  [[-8], [-3]].forEach(([y]) => { box(F, { c: [37, y, 0], s: [4.4, 1.6, 1.4], col: [214, 218, 222], a: 'SX-01', u: 'SX-01' }); for (let k = 0; k < 6; k++) cyl(F, [35.4 + k * 0.64, y - 0.2, 1.4], [35.4 + k * 0.64, y - 0.2, 2.2], 0.22, { col: COT, a: 'SX-01', u: 'SX-01' }, 8); });
  /* ring frames */
  RFX.forEach((x, k) => { const a = k < 3 ? 'RF-01' : 'RF-02'; box(F, { c: [x, 0, 0], s: [1.4, 22, 1.5], col: [214, 218, 222], a, u: a }); box(F, { c: [x, -11.6, 0], s: [1.6, 1.2, 1.9], col: k < 3 ? C.blue : C.navy, a, u: a }); box(F, { c: [x, 11.6, 0], s: [1.6, 1.2, 1.9], col: [200, 206, 214], a, u: a }); mkLine(L)([[x, -11, 2.2], [x, 11, 2.2]], 0.1, C.struct, { a, u: a }); });
  /* autoconers */
  [[72, -4], [72, 4]].forEach(([x, y]) => { box(F, { c: [x + 5, y, 0], s: [10, 1.8, 1.8], col: [214, 218, 222], a: 'AW-01', u: 'AW-01' }); for (let k = 0; k < 8; k++) lathe(F, { o: [x + 0.8 + k * 1.2, y - 0.4, 1.8], prof: [[0.3, 0], [0.15, 0.6]], seg: 8, cap0: true, col: COT, a: 'AW-01', u: 'AW-01' }); });
  /* humidification plants on the roof line, with ducts */
  [['HP-02', 10, 'Blow room and carding'], ['HP-03', 32, 'Draw, comber, simplex'], ['HP-01', 54, 'Ring shed']].forEach(([id, x]) => { box(F, { c: [x, 13.2, 0], s: [6, 2.4, 3.6], col: [150, 176, 196], a: id, u: id }); pipe(L, [[x, 12, 3.4], [x, 12, 7], [x, -12, 7]], { a: id, u: id, flow: 'air', w: 0.5 }); });
}
function dynCotton(F, L, t, V, motion) {
  const x = 1 + (motion ? (0.5 - 0.5 * Math.cos(t * 0.15)) : 0.4) * 10; box(F, { c: [x, -8, 1.4], s: [1.4, 3.2, 0.6], col: C.machine, a: 'BR-01', u: 'BR-01' }); mkLine(L)([[x, -9.6, 0.2], [x, -9.6, 1.6]], 0.14, C.dark, { a: 'BR-01', u: 'BR-01' });
  const r = motion ? t * 3 : 0; for (let k = 0; k < 6; k++) { const y = -10 + k * 3.4; mkLine(L)([[17.8, y - 0.95, 1.4], [17.8 + 0.65 * Math.cos(r + k), y - 0.95, 1.4 + 0.65 * Math.sin(r + k)]], 0.06, C.dark, { a: 'CD-01', u: 'CD-01' }); }
  RFX.forEach((xx, k) => { const a = k < 3 ? 'RF-01' : 'RF-02'; const fill = motion ? frac(t / 60 + k * 0.2) : 0.5; [-1, 1].forEach(s => { for (let j = 0; j < 8; j++) cyl(F, [xx + s * 0.75, -9.6 + j * 2.7, 1.1], [xx + s * 0.75, -9.6 + j * 2.7, 1.1 + 0.25 + 0.5 * fill], 0.12, { col: COT, a, u: a }, 6); }); });
}
function marksCotton(V) {
  const m = [blue([8, 3.4, 2.7]), ...stackLight([44, -12.4, 2.2], V.st('RF-01')), ...stackLight([56, -12.4, 2.2], V.st('RF-02'))];
  if (V.r('RF-02', 'end_breaks', 4) > 6) m.push(dot([52, 0, 2.4], 'End breaks'));
  if (V.r('HP-01', 'rh', 52) < 48) m.push(dot([54, 13.2, 3.8], 'Low RH'));
  return m;
}
const boardCotton = {
  title: '3D twin · cotton mill · blow room to autoconer · live', note: '3D model of the spinning mill as one process: bale plucker and cleaning line with the contamination sorter, cards, draw frames, combers, simplex, the 24 ring frames (12 drawn) and the autoconers, with the three humidification plants and their ducts. Cops fill at the live spindle speed.',
  build: sceneCotton, dyn: dynCotton, marks: marksCotton, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Cotton mill', tgt: [42, 0, 1], dist: 82 }, prep: { label: 'Blow room', assets: ['BR-01', 'BRV-01', 'CD-01'], distK: 0.9 }, df: { label: 'Draw–simplex', assets: ['DF-01', 'CB-01', 'SX-01'], distK: 0.9 }, ring: { label: 'Ring', assets: ['RF-01', 'RF-02'], distK: 0.8 }, 'AW-01': { label: 'Winding', assets: ['AW-01'], distK: 1.0 }, hum: { label: 'Humidity', assets: ['HP-01', 'HP-02', 'HP-03'], distK: 0.8 } },
  tags: { 'BR-01': 'Blow room', 'CD-01': 'Cards', 'CB-01': 'Combers', 'SX-01': 'Simplex', 'RF-01': 'Ring frames 1–12', 'RF-02': 'Ring frames 13–24', 'AW-01': 'Autoconers', 'HP-01': 'Humidification · ring' },
  calls: { all: [['RF-02', 'end_breaks', 'RF 13–24 end breaks'], ['HP-01', 'rh', 'Ring shed RH'], ['BRV-01', 'contaminants', 'Contaminants'], ['CD-01', 'neps', 'Card neps'], ['CB-01', 'noil', 'Noil'], ['AW-01', 'clearer_cuts', 'Clearer cuts']],
    prep: [['BR-01', 'production', 'Blow room'], ['BR-01', 'waste', 'Waste'], ['BRV-01', 'contaminants', 'Contaminants'], ['BRV-01', 'eject_eff', 'Ejection'], ['CD-01', 'sliver_cv', 'Sliver CV'], ['CD-01', 'neps', 'Neps']],
    df: [['DF-01', 'sliver_u', 'Sliver U'], ['DF-01', 'delivery_speed', 'Delivery'], ['CB-01', 'noil', 'Noil'], ['CB-01', 'lap_breaks', 'Lap breaks'], ['SX-01', 'roving_breaks', 'Roving breaks'], ['SX-01', 'efficiency', 'Simplex efficiency']],
    ring: [['RF-01', 'end_breaks', 'RF 1–12 end breaks'], ['RF-01', 'spindle_speed', 'RF 1–12 spindles'], ['RF-02', 'end_breaks', 'RF 13–24 end breaks'], ['RF-02', 'spindle_speed', 'RF 13–24 spindles'], ['RF-02', 'ukg', 'RF 13–24 UKG'], ['HP-01', 'rh', 'Shed RH']],
    'AW-01': [['AW-01', 'clearer_cuts', 'Clearer cuts'], ['AW-01', 'splice_eff', 'Splice'], ['AW-01', 'efficiency', 'Efficiency']],
    hum: [['HP-01', 'rh', 'Ring RH'], ['HP-01', 'pump_pressure', 'Ring spray pump'], ['HP-02', 'rh', 'Blow room RH'], ['HP-03', 'rh', 'Prep RH'], ['HP-01', 'fan_power', 'Ring fans'], ['HP-03', 'temp', 'Prep temperature']] },
  info: { all: ['Cotton mill', 'Bales are opened, cleaned and sorted for contamination, carded, drawn, combed and drawn to roving, spun to Ne 40 on the ring frames and wound to cones; the humidification plants hold each shed at 48–58 % RH.',
    [['BR-01', 'production', 'Blow room'], ['CD-01', 'production', 'Cards'], ['CB-01', 'production', 'Combers'], ['RF-01', 'production', 'RF 1–12'], ['RF-02', 'production', 'RF 13–24'], ['AW-01', 'efficiency', 'Autoconers']]] },
  flows: [['Fibre transport and humid air', 'air']], flowNote: 'The plucker travels and cops fill at the live spindle speed',
  watch: { all: 'End breaks rising on the ring frames with shed humidity below 48 % is the humidification plant: fix the weak spray pump before changing travellers.' },
};

/* ================= industrial yarn, twisting, ATY and lab ================= */
function sceneIY(F, L) {
  floorQuad(F, -6, -12, 40, 12, 'iy');
  shed(F, L, { x0: -4, y0: -10, x1: 38, y1: 10, h: 12, ridge: 1, bay: 7, u: 'iy' });
  structure(F, L, { x0: 0, y0: -8, x1: 14, y1: -2, h: 10, floor: 5, u: 'IY-01', a: 'IY-01' });
  box(F, { c: [7, -5, 8.6], s: [12, 2, 1.4], col: [190, 150, 120], a: 'IY-01', u: 'IY-01', heat: V => V.r('IY-01', 'hot_roll_temp', 226) + 60 });
  box(F, { c: [7, -5, 5.5], s: [12, 1.8, 2.4], col: [196, 214, 226], a: 'IY-01', u: 'IY-01' });
  for (let k = 0; k < 6; k++) cyl(F, [2 + k * 2, -6.2, 3.2], [2 + k * 2, -6.8, 3.2], 0.45, { col: [210, 160, 110], a: 'IY-01', u: 'IY-01', heat: V => V.r('IY-01', 'hot_roll_temp', 226) }, 12);
  for (let k = 0; k < 6; k++) box(F, { c: [2 + k * 2, -5, 0], s: [1.6, 1.4, 1.8], col: [214, 218, 222], a: 'IY-01', u: 'IY-01' });
  lathe(F, { o: [-2, -5, 0], prof: [[0.3, 2], [1.4, 3.6], [1.4, 9], [0.3, 9.6]], seg: 14, cap1: true, col: C.white, a: 'IY-01', u: 'IY-01' });
  [[20, -6], [20, -2]].forEach(([x, y]) => { box(F, { c: [x + 4, y, 0], s: [9, 1.6, 1.4], col: [200, 206, 214], a: 'TW-01', u: 'TW-01' }); });
  box(F, { c: [24, 5, 0], s: [10, 2.2, 2.4], col: [214, 218, 222], a: 'ATY-01', u: 'ATY-01' });
  for (let k = 0; k < 8; k++) cyl(F, [19.8 + k * 1.2, 5.6, 2.4], [19.8 + k * 1.2, 5.6, 3.1], 0.12, { col: C.steel, a: 'ATY-01', u: 'ATY-01' }, 6);
  pipe(L, [[24, 7, 2.6], [24, 9, 4], [34, 9, 4]], { a: 'ATY-01', u: 'ATY-01', flow: 'air', w: 0.2 });
  hut(F, L, { at: [6, 6, 0], s: [10, 6, 3.4], a: 'LAB-01', u: 'LAB-01', col: [214, 218, 222] });
}
function dynIY(F, L, t, V, motion) {
  for (let k = 0; k < 6; k++) mkLine(L)([[2 + k * 2, -5, 7.9], [2 + k * 2, -6.2, 3.65], [2 + k * 2 + 0.5, -5.8, 1.8]], 0.03, YARN, { a: 'IY-01', u: 'IY-01' });
  [[20, -6], [20, -2]].forEach(([x, y]) => { for (let k = 0; k < 7; k++) { const th = motion ? t * 8 + k : k; cyl(F, [x + 0.8 + k * 1.2, y, 1.4], [x + 0.8 + k * 1.2, y, 2.0], 0.22 + 0.04 * Math.abs(Math.sin(th)), { col: [210, 200, 170], a: 'TW-01', u: 'TW-01' }, 8); } });
}
const marksIY = V => [...stackLight([13.4, -3.8, 2.2], V.st('IY-01')), ...stackLight([28.6, 3.8, 2.8], V.st('ATY-01'))];
const boardIY = {
  title: '3D twin · industrial yarn, twisting, ATY and lab · live', note: '3D model of the technical yarn block: the high-tenacity spin-draw line with SSP chip silo, spin beam, quench and hot draw rolls, the twisting and cabling machines, the air-jet texturising machine and the textile lab.',
  build: sceneIY, dyn: dynIY, marks: marksIY, yaw: -0.5, pitch: 0.45, shadows: false, tmax: 500,
  views: { all: { label: 'Technical', tgt: [15, 0, 2], dist: 56 }, 'IY-01': { label: 'IY line', assets: ['IY-01'], distK: 1.0 }, 'TW-01': { label: 'Twisting', assets: ['TW-01'], distK: 1.2 }, 'ATY-01': { label: 'ATY', assets: ['ATY-01'], distK: 1.2 }, 'LAB-01': { label: 'Lab', assets: ['LAB-01'], distK: 1.6 } },
  tags: { 'IY-01': 'Industrial yarn line', 'TW-01': 'Twisting and cabling', 'ATY-01': 'Air-jet texturising', 'LAB-01': 'Textile lab' },
  calls: { all: [['IY-01', 'tenacity', 'Tenacity'], ['IY-01', 'hot_roll_temp', 'Hot rolls'], ['IY-01', 'chip_iv', 'Chip IV'], ['TW-01', 'twist', 'Twist'], ['ATY-01', 'air_flow', 'ATY air'], ['LAB-01', 'uster', 'Uster']],
    'IY-01': [['IY-01', 'tenacity', 'Tenacity'], ['IY-01', 'draw_ratio', 'Draw ratio'], ['IY-01', 'hot_roll_temp', 'Hot rolls'], ['IY-01', 'chip_iv', 'Chip IV'], ['IY-01', 'break_rate', 'Breaks']],
    'TW-01': [['TW-01', 'twist', 'Twist'], ['TW-01', 'spindle_speed', 'Spindles'], ['TW-01', 'efficiency', 'Efficiency']],
    'ATY-01': [['ATY-01', 'air_pressure', 'Air pressure'], ['ATY-01', 'air_flow', 'Air flow'], ['ATY-01', 'overfeed', 'Overfeed'], ['ATY-01', 'breaks', 'Breaks'], ['ATY-01', 'efficiency', 'Efficiency']],
    'LAB-01': [['LAB-01', 'denier', 'Denier'], ['LAB-01', 'tenacity', 'Tenacity'], ['LAB-01', 'elongation', 'Elongation'], ['LAB-01', 'uster', 'Uster'], ['LAB-01', 'opu', 'Oil pick-up'], ['LAB-01', 'dye_uptake', 'Dye uptake']] },
  info: { all: ['Technical yarn block', 'High-IV chips are spun and hot-drawn to high-tenacity yarn, twisted and cabled for tyre cord and belting; the ATY machine makes air-textured yarn and the lab tests every lot of the complex.',
    [['IY-01', 'tenacity', 'Tenacity'], ['IY-01', 'break_rate', 'IY breaks'], ['TW-01', 'efficiency', 'Twisting'], ['ATY-01', 'efficiency', 'ATY'], ['ATY-01', 'air_flow', 'ATY air'], ['LAB-01', 'denier', 'Denier']]] },
  flows: [['Compressed air', 'air']],
  watch: { all: 'ATY air flow rising at the same production is jet wear or a leak: it shows up as higher specific energy on the compressors.' },
};

/* ================= utilities ================= */
function sceneUtil(F, L) {
  floorQuad(F, -10, -12, 60, 14, 'utl');
  box(F, { c: [2, -4, 0], s: [16, 8, 0.2], col: C.concrete, u: 'air' });
  [['CMP-01', -2], ['CMP-02', 5]].forEach(([id, x]) => { box(F, { c: [x, -4, 0.2], s: [5, 3, 2.2], col: C.blue, a: id, u: id }); lathe(F, { o: [x - 1.2, -4, 2.4], prof: [[0.9, 0], [0.9, 0.7], [0.4, 1.0]], seg: 14, cap1: true, col: C.steel, a: id, u: id }); motor(F, L, { at: [x + 1.6, -4, 1.2], ax: [1, 0, 0], len: 1.6, r: 0.7, a: id, u: id }); });
  [[11, -6], [12.6, -6]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0.2], r: 0.6, h: 3.4, roof: 0.4, col: C.white, a: 'DRY-01', u: 'DRY-01' }));
  tank(F, L, { at: [11.8, -2, 0.2], r: 1.0, h: 3.6, roof: 0.4, col: C.white, a: 'DRY-01', u: 'DRY-01' });
  pipe(L, [[0, -2.4, 2.4], [11.8, -2.4, 4.4], [16, -2.4, 4.4], [16, 10, 4.4]], { a: 'DRY-01', u: 'DRY-01', flow: 'air' });
  [[20, -8], [20, -4], [20, 0]].forEach(([x, y]) => chiller(F, L, { at: [x, y, 0], a: 'CHL-01', u: 'CHL-01', s: 1.3 }));
  coolingTower(F, L, { at: [30, 6, 0], cells: 3, a: 'CHL-01', u: 'CHL-01' });
  pipe(L, [[27, -4, 1], [29, -4, 1], [29, 4, 3]], { a: 'CHL-01', u: 'CHL-01', flow: 'water' });
  transformer(F, L, { at: [42, -8, 0], a: 'TR-01', u: 'TR-01', s: 1.6 }); transformer(F, L, { at: [47, -8, 0], a: 'TR-01', u: 'TR-01', s: 1.6 }); switchgear(F, L, { at: [44, -2, 0], n: 10, a: 'TR-01', u: 'TR-01' });
  for (let k = 0; k < 3; k++) mkLine(L)([[40 + k * 4, -12, 0], [40 + k * 4, -12, 8], [40 + k * 4, -9, 8]], 0.16, C.struct, { a: 'TR-01', u: 'TR-01' });
  box(F, { c: [-4, 8, 0], s: [8, 3, 2.2], col: [150, 176, 196], a: 'ZLD-01', u: 'ZLD-01' });
  [[3, 6], [5, 6], [7, 6]].forEach(([x, y]) => lathe(F, { o: [x, y, 0], prof: [[0.8, 0], [0.8, 9], [0.3, 9.6]], seg: 12, cap0: true, cap1: true, col: C.steel, a: 'ZLD-01', u: 'ZLD-01', heat: () => 90 }));
  [[-8, 2], [-4, 2]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.4, h: 3, roof: 0.3, col: C.white, a: 'ZLD-01', u: 'ZLD-01' }));
}
const dynUtil = (F, L, t, V, motion) => coolingTowerDyn(F, L, motion ? t : 0, { at: [30, 6, 0], cells: 3, a: 'CHL-01', u: 'CHL-01' });
const marksUtil = V => [...stackLight([-2, -5.8, 2.6], V.st('CMP-01')), ...stackLight([5, -5.8, 2.6], V.st('CMP-02')), ...(V.r('CMP-01', 'specific_energy', 0.12) > 0.125 ? [dot([-2, -4, 3.6], 'kWh/Nm³ high')] : [])];
const boardUtil = {
  title: '3D twin · utilities · air, chilled water, power and ZLD · live', note: '3D model of the utility block: two centrifugal compressors with dryers and the header, the 3 × 1,200 TR chiller plant with cooling towers, the 66 kV incomer and transformers, and the ETP with RO and evaporator.',
  build: sceneUtil, dyn: dynUtil, marks: marksUtil, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Utilities', tgt: [20, -1, 1], dist: 72 }, air: { label: 'Air', assets: ['CMP-01', 'CMP-02', 'DRY-01'], distK: 1.0 }, 'CHL-01': { label: 'Chillers', assets: ['CHL-01'], distK: 0.9 }, 'TR-01': { label: 'Power', assets: ['TR-01'], distK: 1.1 }, 'ZLD-01': { label: 'ZLD', assets: ['ZLD-01'], distK: 1.1 } },
  tags: { 'CMP-01': 'Compressor 1', 'CMP-02': 'Compressor 2', 'CHL-01': 'Chiller plant', 'TR-01': '66 kV incomer', 'ZLD-01': 'ETP and ZLD' },
  calls: { all: [['CMP-01', 'specific_energy', 'CMP-01 kWh/Nm³'], ['CMP-02', 'specific_energy', 'CMP-02 kWh/Nm³'], ['DRY-01', 'header_pressure', 'Header'], ['CHL-01', 'kw_tr', 'kW/TR'], ['TR-01', 'md', 'Max demand'], ['ZLD-01', 'ro_recovery', 'RO recovery']],
    air: [['CMP-01', 'specific_energy', 'CMP-01 kWh/Nm³'], ['CMP-01', 'vibration', 'CMP-01 vibration'], ['CMP-02', 'specific_energy', 'CMP-02 kWh/Nm³'], ['CMP-02', 'flow', 'CMP-02 flow'], ['DRY-01', 'dew_point', 'Dew point'], ['DRY-01', 'header_pressure', 'Header']],
    'CHL-01': [['CHL-01', 'kw_tr', 'kW/TR'], ['CHL-01', 'chw_supply', 'Supply'], ['CHL-01', 'load', 'Load'], ['CHL-01', 'ct_approach', 'Tower approach']],
    'TR-01': [['TR-01', 'load', 'Load'], ['TR-01', 'pf', 'Power factor'], ['TR-01', 'md', 'Max demand'], ['TR-01', 'thd', 'THD']],
    'ZLD-01': [['ZLD-01', 'ro_recovery', 'RO recovery'], ['ZLD-01', 'mee_feed', 'Evaporator feed'], ['ZLD-01', 'permeate_tds', 'Permeate TDS'], ['ZLD-01', 'power', 'Power']] },
  info: { all: ['Utilities', 'Air for the texturising and spinning, chilled water for quench air and humidification, 66 kV power for the complex and zero liquid discharge for the effluent.',
    [['CMP-01', 'power', 'CMP-01 power'], ['CMP-02', 'power', 'CMP-02 power'], ['CHL-01', 'power', 'Chiller power'], ['TR-01', 'load', 'Complex load'], ['TR-01', 'pf', 'Power factor'], ['ZLD-01', 'ro_recovery', 'RO recovery']]] },
  flows: [['Compressed air', 'air'], ['Cooling water', 'water']],
  watch: { all: 'One compressor using 20 % more power per Nm³ than its twin is a fouled intercooler: clean it and fix the ATY hall leaks.' },
};

/* ================= packing, godown and loading ================= */
function sceneDispatch(F, L) {
  floorQuad(F, -6, -12, 52, 16, 'dsp');
  shed(F, L, { x0: -4, y0: -10, x1: 34, y1: 14, h: 9, ridge: 1, bay: 7.6, u: 'dsp' });
  conveyor(F, L, { from: [-2, -6, 1.0], to: [14, -6, 1.0], w: 1.2, a: 'PK-01', u: 'PK-01', flow: 'product' });
  box(F, { c: [16, -6, 0], s: [2.4, 2.4, 2.2], col: [214, 218, 222], a: 'PK-01', u: 'PK-01' });
  box(F, { c: [20, -6, 0], s: [1.2, 1.2, 1.0], col: C.machine, a: 'PK-01', u: 'PK-01' });
  [[22.5, -7.6], [22.5, -4.4]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [1.6, 1.6, 0.2], col: C.wood, a: 'PK-01', u: 'PK-01' }));
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { box(F, { c: [2 + k * 4.2, 2 + r * 3.6, 0], s: [3.6, 1.6, 4.2], col: [150, 156, 164], u: 'WHC-01' }); }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) [0.2, 1.6, 3.0].forEach(z => box(F, { c: [2 + k * 4.2, 2 + r * 3.6, z], s: [3.2, 1.3, 1.1], col: [200, 180, 140], u: 'WHC-01' }));
  [[-2, -9], [32, -9], [32, 13]].forEach(([x, y]) => { mkLine(L)([[x, y, 0], [x, y, 7]], 0.16, C.dark, { a: 'WHC-01', u: 'WHC-01' }); camera(F, L, { p: [x, y, 7.2], look: [14, 4, 0], a: 'WHC-01', u: 'WHC-01', size: 1.2, frustum: false }); });
  for (let k = 0; k < 6; k++) { const y = -8 + k * 3.6; box(F, { c: [35, y, 0], s: [1.2, 3.0, 1.2], col: C.concrete, a: 'DSP-01', u: 'DSP-01' });
    if (k % 2 === 0) { box(F, { c: [40, y, 0], s: [8, 2.4, 1.2], col: C.dark, a: 'DSP-01', u: 'DSP-01' }); box(F, { c: [40, y, 1.2], s: [8, 2.4, 2.6], col: [200, 204, 208], a: 'DSP-01', u: 'DSP-01' }); box(F, { c: [45.2, y, 0], s: [2.2, 2.3, 2.8], col: C.blue, a: 'DSP-01', u: 'DSP-01' }); } }
}
function dynDispatch(F, L, t, V, motion) {
  const v = motion ? 0.5 : 0; for (let k = 0; k < 8; k++) { const x = -1.6 + frac(k / 8 + t * v / 16) * 15.4; box(F, { c: [x, -6, 1.0], s: [0.9, 0.9, 0.7], col: [200, 180, 140], a: 'PK-01', u: 'PK-01' }); }
  const p = motion ? frac(t / 24) : 0.3; const x = 26 + 6 * Math.sin(p * Math.PI * 2), y = -2 + 8 * Math.cos(p * Math.PI * 2);
  box(F, { c: [x, y, 0], s: [2.2, 1.3, 1.4], col: C.machine, a: 'DSP-01', u: 'DSP-01' }); mkLine(L)([[x, y, 1.4], [x, y, 2.8]], 0.12, C.dark, { a: 'DSP-01', u: 'DSP-01' });
}
const marksDispatch = V => [...stackLight([16, -7.4, 2.8], V.st('PK-01'))];
const boardDispatch = {
  title: '3D twin · packing, godown and loading bays · live', note: '3D model of the auto packing and palletising line, the godown racks with the safety cameras and the six loading bays.',
  build: sceneDispatch, dyn: dynDispatch, marks: marksDispatch, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Dispatch', tgt: [20, 2, 1], dist: 62 }, 'PK-01': { label: 'Packing', assets: ['PK-01'], distK: 1.0 }, 'WHC-01': { label: 'Godown', assets: ['WHC-01'], distK: 0.9 }, 'DSP-01': { label: 'Bays', assets: ['DSP-01'], distK: 1.0 } },
  tags: { 'PK-01': 'Packing and palletising', 'WHC-01': 'Godown cameras', 'DSP-01': 'Loading bays 1–6' },
  calls: { all: [['PK-01', 'cartons', 'Cartons'], ['PK-01', 'label_mismatch', 'Label mismatch'], ['WHC-01', 'fork_prox', 'Forklift near miss'], ['WHC-01', 'fallen_cone', 'Fallen cones'], ['DSP-01', 'turnaround', 'Truck turnaround'], ['DSP-01', 'otif', 'OTIF']],
    'PK-01': [['PK-01', 'cartons', 'Cartons'], ['PK-01', 'label_mismatch', 'Label mismatch'], ['PK-01', 'efficiency', 'Efficiency']],
    'WHC-01': [['WHC-01', 'smoke_score', 'Smoke'], ['WHC-01', 'fork_prox', 'Forklift near miss'], ['WHC-01', 'ppe_viol', 'PPE'], ['WHC-01', 'fallen_cone', 'Fallen cones']],
    'DSP-01': [['DSP-01', 'trucks', 'Trucks'], ['DSP-01', 'turnaround', 'Turnaround'], ['DSP-01', 'count_var', 'Count variance'], ['DSP-01', 'otif', 'OTIF']] },
  info: { all: ['Packing and dispatch', 'Packages are boxed, labelled and palletised, stored by lot and grade in the godown under the cameras, and loaded at six bays.',
    [['PK-01', 'cartons', 'Cartons'], ['PK-01', 'efficiency', 'Packing'], ['WHC-01', 'smoke_score', 'Smoke'], ['DSP-01', 'trucks', 'Trucks'], ['DSP-01', 'turnaround', 'Turnaround'], ['DSP-01', 'otif', 'OTIF']]] },
  flows: [['Cartons', 'product']],
};

export default twinBoards({ 'twin-tex-cp': boardCP, 'twin-tex-spin': boardSpin, 'twin-tex-dty': boardDTY, 'twin-tex-cotton': boardCotton, 'twin-tex-iy': boardIY, 'twin-tex-util': boardUtil, 'twin-tex-dispatch': boardDispatch });
