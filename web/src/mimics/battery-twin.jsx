/* LFP cell gigafactory (Urjavan Cell Technologies, Hosur; fictional): the whole site in one 3D twin. The electrode hall with
   mixers, three coaters with dryers, calenders and slitters; NMP recovery outside; the dry room block with the stackers,
   tab welder, sealer and filler and the dehumidifiers on the roof; the formation hall with six banks of cycler racks,
   ageing and grading; the module line; chillers, air and the 110 kV incomer. Opens in cutaway, roofs off. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl } from './twin-geo.js';
import { tank, chiller, compressor, transformer, switchgear, cabinet, conveyor } from './twin-kit.js';
import { pipe, column, floorQuad } from './twin-process.js';
import { building } from './twin-site.js';

const BANKS = ['FORM-B1', 'FORM-B2', 'FORM-B3', 'FORM-B4', 'FORM-B5', 'FORM-B6'];
const COATERS = [['COAT-01', -19], ['COAT-02', -12], ['COAT-03', -5]];
const STK = [['STK-01', 3], ['STK-02', 8], ['STK-03', 13]];

/** Coater: unwinder, slot die head, long dryer oven and rewinder along +x. */
function coater(F, L, { a, y, x0 = -56, len = 30, u = 'elec' }) {
  cyl(F, [x0, y - 1.2, 1.6], [x0, y + 1.2, 1.6], 0.9, { col: C.steel, a, u });
  box(F, { c: [x0 + 2.4, y, 0], s: [1.6, 2.6, 2.4], col: C.white, a, u });
  box(F, { c: [x0 + 4 + len / 2, y, 0.6], s: [len, 2.8, 2.2], col: [196, 200, 206], a, u, cut: true, heat: V => V.r(a, 'oven', 120) });
  box(F, { c: [x0 + 4 + len / 2, y, 2.8], s: [len, 0.6, 0.5], col: C.dark, a, u });
  cyl(F, [x0 + 6 + len, y - 1.2, 1.6], [x0 + 6 + len, y + 1.2, 1.6], 1.0, { col: [60, 62, 66], a, u });
}
function scene(F, L) {
  floorQuad(F, -72, -32, 74, 38, 'site');
  /* electrode hall */
  building(F, L, { x0: -66, y0: -24, x1: -4, y1: 2, h: 9, u: 'elec', door: [-30, 5, 4.5] });
  [['MIX-C1', -21], ['MIX-A1', -8]].forEach(([a, y]) => { tank(F, L, { at: [-62, y, 0], r: 1.4, h: 3, cone: 0.8, col: C.white, a, u: 'elec', legsH: 1.2 }); box(F, { c: [-62, y, 5.6], s: [1, 1, 0.8], col: C.blue, a, u: 'elec' }); });
  COATERS.forEach(([a, y]) => coater(F, L, { a, y }));
  [['CAL-01', -17], ['CAL-02', -7]].forEach(([a, y]) => { box(F, { c: [-15, y, 0], s: [3, 3.4, 1], col: C.dark, a, u: 'elec' }); [1.6, 2.9].forEach(z => cyl(F, [-15, y - 1.4, z], [-15, y + 1.4, z], 0.6, { col: C.steel, a, u: 'elec' })); });
  [['SLT-01', -17], ['SLT-02', -7]].forEach(([a, y]) => { box(F, { c: [-9, y, 0], s: [2.4, 3, 1.8], col: C.green, a, u: 'elec' }); cyl(F, [-9, y - 1.3, 2.2], [-9, y + 1.3, 2.2], 0.35, { col: C.steel, a, u: 'elec' }); });
  /* NMP recovery outside the electrode hall */
  column(F, L, { at: [-58, 10, 0], r: 1.0, h: 12, a: 'NMP-01', u: 'nmp' }); tank(F, L, { at: [-50, 10, 0], r: 1.6, h: 4, a: 'NMP-01', u: 'nmp' });
  pipe(L, [[-40, -12, 3.2], [-40, 4, 7], [-58, 4, 7], [-58, 9, 7]], { a: 'NMP-01', u: 'nmp', w: 0.35, col: [190, 196, 204], flow: 'gas' });
  /* dry room block: DR-1 stacking, DR-2 sealing and filling; dehumidifiers on the roof */
  building(F, L, { x0: 0, y0: -24, x1: 32, y1: 2, h: 7, u: 'dry', door: [9, 3, 3] });
  box(F, { c: [20, -11, 0], s: [0.3, 26, 6.6], col: [232, 235, 238], u: 'dry' });
  box(F, { c: [10, -11, 0.02], s: [19, 25, 0.05], col: [210, 220, 230], a: 'DR-1', u: 'dry', bias: -400 }); box(F, { c: [26, -11, 0.02], s: [11, 25, 0.05], col: [210, 220, 230], a: 'DR-2', u: 'dry', bias: -400 });
  STK.forEach(([a, x]) => { box(F, { c: [x, -16, 0], s: [3, 4, 2.2], col: C.white, a, u: 'dry' }); box(F, { c: [x, -16, 2.2], s: [2, 2.6, 0.6], col: C.blue, a, u: 'dry' }); });
  box(F, { c: [8, -5, 0], s: [8, 2.2, 1.6], col: C.white, a: 'UTW-01', u: 'dry' });
  box(F, { c: [26, -16, 0], s: [4, 3, 2.2], col: C.white, a: 'LSW-01', u: 'dry' }); box(F, { c: [26, -6, 0], s: [4, 3, 2.4], col: C.teal, a: 'FIL-01', u: 'dry' });
  conveyor(F, L, { from: [8, -10, 1.2], to: [24, -10, 1.2], w: 0.8, a: 'UTW-01', u: 'dry', legsTo: false, flow: 'product' });
  [['DH-01', 8], ['DH-02', 26]].forEach(([a, x]) => { box(F, { c: [x, 6, 0], s: [6, 3, 3], col: [190, 196, 202], a, u: 'dry' }); cyl(F, [x - 1.6, 6, 1.5], [x + 1.6, 6, 1.5], 1.2, { col: C.steel, a, u: 'dry' });
    pipe(L, [[x, 4.5, 2.6], [x, 2.6, 2.6], [x, -2, 6]], { a, u: 'dry', w: 0.45, col: [200, 204, 210], flow: 'air' }); });
  /* formation hall: six banks of cycler racks, ageing and grading */
  building(F, L, { x0: 36, y0: -24, x1: 72, y1: 2, h: 8, u: 'form', door: [54, 4, 4] });
  BANKS.forEach((a, k) => { const y = -21 + k * 3.6; for (let r = 0; r < 10; r++) cabinet(F, { at: [40 + r * 2.2, y, 0], s: [1.9, 1.1, 2.4], col: [200, 204, 210], a, u: 'form' }); });
  box(F, { c: [66, -16, 0], s: [8, 10, 3.2], col: [214, 200, 180], a: 'AGE-01', u: 'form', cut: true, heat: V => V.r('AGE-01', 'temp', 45) });
  box(F, { c: [66, -4, 0], s: [8, 5, 2], col: C.white, a: 'GRD-01', u: 'form' });
  /* module line */
  building(F, L, { x0: 36, y0: 8, x1: 72, y1: 26, h: 7, u: 'pack', door: [54, 4, 4] });
  conveyor(F, L, { from: [40, 17, 1], to: [68, 17, 1], w: 1.4, a: 'LWM-01', u: 'pack', flow: 'product' });
  box(F, { c: [48, 17, 0], s: [4, 4, 3], col: [214, 218, 222], a: 'LWM-01', u: 'pack' }); box(F, { c: [48, 17, 3], s: [1, 1, 1.4], col: C.navy, a: 'LWM-01', u: 'pack' });
  box(F, { c: [62, 17, 0], s: [5, 4, 2.4], col: C.white, a: 'EOL-01', u: 'pack' }); [0, 1, 2].forEach(k => box(F, { c: [64 + k * 2, 22, 0], s: [1.6, 1.2, 1.2], col: C.green, a: 'EOL-01', u: 'pack' }));
  /* utilities yard */
  chiller(F, L, { at: [-40, 14, 0], a: 'CH-01', u: 'util' }); chiller(F, L, { at: [-30, 14, 0], a: 'CH-02', u: 'util' });
  pipe(L, [[-30, 13.4, 0.8], [-36, 8, 0.8], [-52, 8, 0.8], [-52, 10, 1]], { a: 'CH-02', u: 'util', w: 0.25, col: C.water, flow: 'chw' });
  compressor(F, L, { at: [-18, 14, 0], a: 'AC-01', u: 'util' });
  transformer(F, L, { at: [-4, 22, 0], a: 'GRID-01', u: 'util', s: 1.6 }); switchgear(F, L, { at: [6, 22, 0], n: 6, a: 'GRID-01', u: 'util' });
}
function marks(V) {
  const out = [];
  /* failed channels: red dots on the racks of bank B3 */
  const n = Math.min(10, Math.round(V.r('FORM-B3', 'ch_fail', 12) / 20));
  for (let r = 0; r < n; r++) out.push({ p: [40 + r * 2.2, -21 + 2 * 3.6, 2.6], kind: 'dot', r: 4, col: V.st('FORM-B3') === 'bad' ? [229, 72, 77] : [245, 165, 36], a: 'FORM-B3' });
  if (V.st('DR-1') === 'bad') out.push({ p: [9, -24, 1.5], kind: 'dot', r: 6, col: [229, 72, 77], a: 'DR-1' });
  if (V.st('SLT-01') === 'bad') out.push({ p: [-9, -17, 2.6], kind: 'dot', r: 5, col: [229, 72, 77], a: 'SLT-01' });
  return out;
}
const board = {
  title: '3D twin · LFP cell gigafactory · electrode to ESS module · live', note: '3D model of the site from the layout (distances shortened); values from the line PLCs, beta gauges, BMS and cycler host. Red dots: failed channels on bank B3, the open airlock of dry room 1 and the slitter with high burrs.',
  build: scene, marks, yaw: -0.55, pitch: 0.55, tmax: 160, cutaway: true, shadows: false,
  views: {
    all: { label: 'Site', distK: 0.95 },
    elec: { label: 'Electrode', assets: ['MIX-C1', 'COAT-01', 'COAT-02', 'COAT-03', 'CAL-01', 'SLT-01'], distK: 0.9 },
    dry: { label: 'Dry rooms', assets: ['DR-1', 'DR-2', 'STK-01', 'STK-02', 'STK-03', 'FIL-01'], distK: 1.0, pitch: 0.75 },
    form: { label: 'Formation', assets: BANKS, distK: 1.0, pitch: 0.7 },
    pack: { label: 'Modules', assets: ['LWM-01', 'EOL-01'], distK: 1.2 },
    util: { label: 'Utilities', assets: ['CH-01', 'CH-02', 'AC-01', 'NMP-01'], distK: 1.0 },
  },
  tags: { elec: 'Electrode hall', nmp: 'NMP recovery', dry: 'Dry rooms', form: 'Formation and grading', pack: 'Module line', util: 'Utilities' },
  calls: {
    all: [['GRD-01', 'kfail', 'K-value fails'], ['COAT-02', 'cpk', 'Coater 2 Cpk'], ['DR-1', 'dew', 'Dry room 1 dew point'], ['FORM-B3', 'ch_fail', 'Bank B3 out'], ['LWM-01', 'spatter', 'Weld spatter'], ['NMP-01', 'eff', 'NMP recovery']],
    elec: [['COAT-02', 'load_e', 'Coater 2 edge'], ['COAT-02', 'cpk', 'Coater 2 Cpk'], ['COAT-01', 'cpk', 'Coater 1 Cpk'], ['CAL-01', 'density', 'Density'], ['SLT-01', 'burr', 'Burr'], ['MIX-C1', 'visc', 'Viscosity']],
    dry: [['DR-1', 'dew', 'Room 1 dew point'], ['DR-2', 'dew', 'Room 2 dew point'], ['DR-1', 'press', 'Room 1 pressure'], ['DH-01', 'supply_dp', 'DH-01 supply'], ['STK-02', 'hipot', 'Hi-pot fails'], ['FIL-01', 'fill', 'Fill mass']],
    form: [['FORM-B3', 'ch_fail', 'B3 channels out'], ['FORM-B1', 'kwh', 'kWh per cell'], ['FORM-B3', 'util', 'B3 use'], ['AGE-01', 'temp', 'Ageing room'], ['GRD-01', 'kfail', 'K-value fails'], ['GRD-01', 'cap', 'Capacity']],
    pack: [['LWM-01', 'spatter', 'Spatter'], ['LWM-01', 'weld_r', 'Weld resistance'], ['LWM-01', 'power', 'Power at part'], ['EOL-01', 'eol_fail', 'EOL fails']],
    util: [['NMP-01', 'eff', 'NMP recovery'], ['NMP-01', 'cond_t', 'Condenser'], ['CH-02', 'chw_out', 'CH-02 supply'], ['CH-01', 'kwtr', 'CH-01 kW/TR'], ['AC-01', 'pdp', 'Air dew point'], ['GRID-01', 'load', 'Plant load']],
  },
  info: { all: ['LFP cell gigafactory · 5 GWh', 'Cathode (LFP in NMP) and anode (graphite in water) are mixed, coated, dried, calendered and slit. In the dry rooms the electrodes are Z-stacked, tab welded, sealed in the can and filled with electrolyte. Cells are formed, aged and graded on OCV, IR and K-value, then welded into 16-cell ESS modules.',
    [['GRD-01', 'graded', 'Cells graded per hour'], ['GRD-01', 'kfail', 'K-value fails'], ['COAT-02', 'cpk', 'Coater 2 Cpk'], ['DR-1', 'dew', 'Dry room 1 dew point'], ['FORM-B3', 'ch_fail', 'Bank B3 out'], ['GRID-01', 'load', 'Plant load']]] },
  flows: [['Electrode and cells', 'product'], ['NMP-laden air', 'gas'], ['Dry air', 'air'], ['Chilled water', 'chw']],
  watch: { all: 'K-value fails rising at grading with burr height rising at the slitter point to micro-shorts from worn knives. A dew point rise in one dry room with its pressure falling means an open door, not a dehumidifier fault. NMP recovery falling with the condenser warm is a chiller problem.' },
};
export default twinBoards({ 'twin-site': board });
