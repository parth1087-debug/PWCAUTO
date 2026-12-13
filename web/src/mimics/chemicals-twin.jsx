/* Speciality chemicals, block B: the whole process in one 3D twin. CAC dosing vessels feed the glass-lined acylation
   reactors R-201 and R-202; the batch goes to the wash and distillation pot R-203 with column DC-201 and the vacuum
   skid; the crystalliser CR-201 drops to the centrifuge CF-201 and the two paddle dryers. Brine, cooling water, steam,
   nitrogen, power and the QC lab sit in the utility yard. Cutaway shows each vessel's inside at its live temperature. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, mkLine } from './twin-geo.js';
import { shed, tank, chiller, coolingTower, coolingTowerDyn, transformer, switchgear, pump } from './twin-kit.js';
import { structure } from './twin-energy.js';
import { platform, pipe, reactor, reactorDyn, column, centrifuge, centrifugeDyn, dryer, hut, floorQuad } from './twin-process.js';

const Z1 = 5, Z2 = 10; /* platform levels */
const RX = [['R-201', 'DV-201', -26, 'rx1'], ['R-202', 'DV-202', -18, 'rx2']];
const temp = (a, tg, d) => V => V.r(a, tg, d);
function scene(F, L) {
  floorQuad(F, -36, -16, 52, 22, 'site');
  shed(F, L, { x0: -34, y0: -8, x1: 30, y1: 8, h: 16, bay: 8, u: 'block' });
  platform(F, L, { x0: -32, y0: -6, x1: 28, y1: 6, z: Z1, u: 'block' }); platform(F, L, { x0: -32, y0: 1.8, x1: -12, y1: 6, z: Z2, u: 'block' });
  /* reaction train: dosing vessels on the top floor, reactors through the first floor */
  RX.forEach(([r, dv, x, u]) => {
    reactor(F, L, { at: [x, 0, Z1 - 1.4], r: 1.5, h: 2.6, a: r, u, jcol: [80, 110, 160], heat: temp(r, 'mass_temp', 70), jheat: temp(r, 'jacket_temp', 60) });
    tank(F, L, { at: [x - 2.2, 3, Z2], r: 0.8, h: 1.6, cone: 0.5, col: C.white, a: dv, u, cut: true, heat: () => 30 });
    pipe(L, [[x - 2.2, 3, Z2], [x - 2.2, 3, Z2 - 0.6], [x - 0.6, 0.8, Z2 - 0.6], [x - 0.6, 0.8, Z1 + 3.6]], { a: dv, u, flow: 'chem' });
  });
  pipe(L, [[-26, 0, Z1 - 2.0], [-26, -3.5, Z1 - 2.0], [-6, -3.5, Z1 - 2.0], [-6, 0, Z1 - 1.6]], { a: 'R-201', u: 'rx1', flow: 'chem' });
  pipe(L, [[-18, 0, Z1 - 2.0], [-18, -3.5, Z1 - 2.0]], { a: 'R-202', u: 'rx2', flow: 'chem' });
  /* wash and distillation: still, column with condenser and receiver, vacuum skid */
  reactor(F, L, { at: [-6, 0, Z1 - 1.4], r: 1.7, h: 2.8, a: 'R-203', u: 'dist', col: C.steel, jcol: [150, 150, 150], heat: temp('R-203', 'mass_temp', 80) });
  column(F, L, { at: [0, 2, Z1], r: 0.7, h: 11, a: 'DC-201', u: 'dist', heat: temp('DC-201', 'vapour_temp', 60), trays: 7 });
  pipe(L, [[-6, 0, Z1 + 3.6], [-6, 0, Z1 + 4.2], [0, 2, Z1 + 1.2]], { a: 'DC-201', u: 'dist', flow: 'steam' });
  box(F, { c: [4, -3, 0], s: [3, 1.8, 0.4], col: C.dark, a: 'VP-201', u: 'dist' }); cyl(F, [3, -3, 0.9], [4.6, -3, 0.9], 0.5, { col: C.blue, a: 'VP-201', u: 'dist' }, 12); tank(F, L, { at: [5.2, -3, 0.4], r: 0.4, h: 1.2, col: C.white, a: 'VP-201', u: 'dist' });
  pipe(L, [[3.8, 2, Z1 + 7], [3.8, -3, Z1 + 7], [4, -3, 1.4]], { a: 'VP-201', u: 'dist', col: [170, 180, 190] });
  /* isolation: crystalliser on the first floor, centrifuge below, two paddle dryers */
  reactor(F, L, { at: [10, 0, Z1 - 1.4], r: 1.6, h: 3.0, a: 'CR-201', u: 'iso', col: C.steel, jcol: [140, 170, 200], heat: temp('CR-201', 'mass_temp', 30), jheat: temp('CR-201', 'jacket_temp', 10) });
  pipe(L, [[-6, 0, Z1 - 2.0], [-6, 3.5, Z1 - 2.0], [10, 3.5, Z1 - 2.0], [10, 0, Z1 - 1.6]], { a: 'R-203', u: 'dist', flow: 'chem' });
  centrifuge(F, L, { at: [10, 0, 0], r: 1.1, a: 'CF-201', u: 'iso' });
  pipe(L, [[10, 0, Z1 - 2.0], [10, 0, 2]], { a: 'CR-201', u: 'iso', flow: 'chem' });
  dryer(F, L, { at: [18, -2.6, 0], len: 5, r: 0.9, a: 'RVD-201', u: 'iso', heat: temp('RVD-201', 'product_temp', 50) });
  dryer(F, L, { at: [18, 2.6, 0], len: 5, r: 0.9, a: 'RVD-202', u: 'iso', heat: temp('RVD-202', 'product_temp', 50) });
  pipe(L, [[11.4, 0, 1.6], [15, 0, 1.6], [15, -2.6, 2.6]], { a: 'CF-201', u: 'iso', flow: 'chem' }); pipe(L, [[15, 0, 1.6], [15, 2.6, 2.6]], { a: 'CF-201', u: 'iso', flow: 'chem' });
  [[24, -2.6], [24, 2.6]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [1.0, 1.0, 0.9], col: [80, 120, 170], u: 'iso' })); /* product drums */
  /* utility yard */
  chiller(F, L, { at: [-24, 15, 0], a: 'CHB-01', u: 'util' });
  coolingTower(F, L, { at: [-10, 16, 0], cells: 2, a: 'CT-01', u: 'util' });
  hut(F, L, { at: [4, 16, 0], s: [8, 5, 5], a: 'BLR-01', u: 'util', col: [200, 196, 188] }); cyl(F, [6.5, 17, 5], [6.5, 17, 14], 0.5, { col: C.steel, a: 'BLR-01', u: 'util' }, 10);
  pipe(L, [[4, 13.5, 4], [4, 9, 7.5], [-30, 9, 7.5], [-30, 0, 7.5]], { a: 'BLR-01', u: 'util', col: [220, 200, 160], flow: 'steam' });
  [14, 16].forEach(x => tank(F, L, { at: [x, 16, 0], r: 0.6, h: 3.2, roof: 0.3, col: C.white, a: 'N2-01', u: 'util' })); tank(F, L, { at: [18.5, 16, 0], r: 0.9, h: 3.6, roof: 0.4, col: [160, 190, 210], a: 'N2-01', u: 'util' });
  pipe(L, [[18.5, 15, 3], [18.5, 9.5, 8.5], [-30, 9.5, 8.5]], { a: 'N2-01', u: 'util', col: [160, 190, 210], flow: 'gas' });
  pipe(L, [[-24, 13, 1.5], [-24, 9, 6.5], [10, 9, 6.5], [10, 1.8, Z1 + 1]], { a: 'CHB-01', u: 'util', col: [79, 179, 217], flow: 'chw' });
  transformer(F, L, { at: [26, 16, 0], a: 'MDB-01', u: 'power' }); switchgear(F, L, { at: [32, 16, 0], n: 5, a: 'MDB-01', u: 'power' });
  hut(F, L, { at: [40, 0, 0], s: [9, 7, 4], a: 'QC-01', u: 'qc' });
  pump(F, L, { at: [-12, 14, 0], a: 'CT-01', u: 'util' });
}
function dyn(F, L, t, V, motion) {
  RX.forEach(([r, , x, u]) => reactorDyn(F, L, t, { at: [x, 0, Z1 - 1.4], r: 1.5, h: 2.6, a: r, u, rpm: 80, motion }));
  reactorDyn(F, L, t, { at: [-6, 0, Z1 - 1.4], r: 1.7, h: 2.8, a: 'R-203', u: 'dist', rpm: 60, motion });
  reactorDyn(F, L, t, { at: [10, 0, Z1 - 1.4], r: 1.6, h: 3.0, a: 'CR-201', u: 'iso', rpm: 40, motion });
  centrifugeDyn(F, t, { at: [10, 0, 0], r: 1.1, a: 'CF-201', u: 'iso', rpm: Math.min(240, V.r('CF-201', 'speed', 900) / 6), motion });
  coolingTowerDyn(F, L, t, { at: [-10, 16, 0], cells: 2, a: 'CT-01', u: 'util', rpm: motion ? 3 : 0 });
}
const marks = (V, t, cut) => cut ? [] : [{ p: [3.8, 2, Z1 + 11.4], kind: 'steam', r: 0.5 + 0.2 * Math.sin(t * 2), o: 0.25 }, { p: [-10, 16, 9], kind: 'steam', r: 2.4 + 0.4 * Math.sin(t), o: 0.35 }, { p: [6.5, 17, 14.8], kind: 'steam', r: 1.2, o: 0.3 }];
const board = {
  title: '3D twin · speciality chemicals block B · acylation to dried product · live', note: '3D model of the block from the P&IDs (pipe routes simplified); values from the DCS and LIMS. Cutaway opens every vessel at its live mass temperature; agitators, the centrifuge basket and the cooling tower fans turn.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.5, tmax: 160, shadows: false,
  views: { all: { label: 'Block B', distK: 0.85 }, rx: { label: 'Reactors', assets: ['R-201', 'R-202', 'DV-201', 'DV-202'], distK: 1.3, pitch: 0.32 }, dist: { label: 'Distillation', assets: ['R-203', 'DC-201', 'VP-201'], distK: 1.1 },
    iso: { label: 'Isolation', assets: ['CR-201', 'CF-201', 'RVD-201', 'RVD-202'], distK: 1.5 }, util: { label: 'Utilities', assets: ['CHB-01', 'CT-01', 'BLR-01', 'N2-01'], distK: 0.9 }, power: { label: 'Power', assets: ['MDB-01'], distK: 1.6 }, qc: { label: 'QC lab', assets: ['QC-01'], distK: 1.6 } },
  tags: { rx1: 'R-201 · glass-lined 6.3 KL', rx2: 'R-202 · glass-lined 6.3 KL', dist: 'Wash and distillation', iso: 'Crystallise, filter, dry', util: 'Brine, cooling water, steam, N₂', power: 'Incomer 11 kV', qc: 'QC laboratory' },
  calls: {
    all: [['R-201', 'conformance', 'R-201 conformance'], ['R-201', 'dosing_rate', 'R-201 dosing'], ['DC-201', 'top_pressure', 'Column top pressure'], ['CR-201', 'cooling_rate', 'Crystalliser cooling'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['CHB-01', 'supply_temp', 'Brine supply']],
    rx: [['R-201', 'mass_temp', 'R-201 mass'], ['R-201', 'jacket_temp', 'R-201 jacket'], ['R-201', 'conversion', 'R-201 conversion'], ['DV-201', 'valve', 'DV-201 valve'], ['R-202', 'mass_temp', 'R-202 mass'], ['R-202', 'dosing_rate', 'R-202 dosing']],
    dist: [['R-203', 'mass_temp', 'Pot temperature'], ['R-203', 'pressure', 'Pot pressure'], ['DC-201', 'top_pressure', 'Top pressure'], ['DC-201', 'reflux_ratio', 'Reflux ratio'], ['DC-201', 'solvent_recovery', 'Solvent recovery'], ['VP-201', 'suction_pressure', 'Vacuum']],
    iso: [['CR-201', 'mass_temp', 'Crystalliser'], ['CR-201', 'cooling_rate', 'Cooling rate'], ['CF-201', 'cake_moisture', 'Cake moisture'], ['CF-201', 'vibration', 'Centrifuge vibration'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['RVD-202', 'lod', 'Dryer 2 LOD']],
    util: [['CHB-01', 'supply_temp', 'Brine supply'], ['CT-01', 'supply_temp', 'Cooling water'], ['BLR-01', 'header_pressure', 'Steam header'], ['N2-01', 'purity', 'N₂ purity'], ['N2-01', 'header_pressure', 'N₂ header']],
    power: [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']], qc: [['QC-01', 'assay', 'Assay'], ['QC-01', 'diacyl', 'Diacyl impurity'], ['QC-01', 'release_tat', 'Release time']],
  },
  info: { all: ['Block B · CDA-26 acylation', 'CAC is dosed into the amine in R-201 and R-202 under nitrogen; the batch is washed and stripped of toluene in R-203 and DC-201 under vacuum, crystallised in CR-201, spun in CF-201 and dried in the paddle dryers.',
    [['R-201', 'conformance', 'R-201 golden-batch conformance'], ['R-201', 'conversion', 'R-201 conversion'], ['DC-201', 'solvent_recovery', 'Solvent recovery'], ['CF-201', 'cake_moisture', 'Cake moisture'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['QC-01', 'assay', 'Assay']]] },
  flows: [['Process', 'chem'], ['Vapour', 'steam'], ['Brine', 'chw'], ['Nitrogen', 'gas']],
  watch: { all: 'Dosing faster than the jacket can remove heat shows as mass temperature running ahead of the golden batch: hold the dosing valve, not the jacket. Column top pressure rising with the vacuum pump seal hot is a vacuum problem, not the column.' },
};
export default twinBoards({ 'twin-plant': board });
