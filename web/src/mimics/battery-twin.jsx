/* LFP cell gigafactory (Urjavan Cell Technologies, Hosur; fictional): the whole site in one 3D twin, a real model made in
   Blender (web/scripts/blender/battery.py) and drawn with three.js (twin-gltf.jsx). The electrode hall with mixers, three
   coaters with dryers, calenders and slitters; NMP recovery outside; the dry room block with the stackers, tab welder,
   sealer and filler and the dehumidifiers outside; the formation hall with six banks of cycler racks, ageing and grading;
   the module line; chillers, air and the 110 kV incomer. Opens in cutaway, roofs off. */
import { gltfBoards } from './twin-gltf.jsx';

const BANKS = ['FORM-B1', 'FORM-B2', 'FORM-B3', 'FORM-B4', 'FORM-B5', 'FORM-B6'];

/* thermal values per heat key (°C) */
const heat = {
  oven: (V, a) => V.r(a, 'oven', 120), nmp: (V, a) => V.r('NMP-01', 'cond_t', 8), dh: (V, a) => V.r(a, 'react_t', 140),
  cyc: (V, a) => V.r(a, 'temp', 33), age: (V, a) => V.r('AGE-01', 'temp', 45), chw1: (V, a) => V.r('CH-01', 'chw_out', 7),
  chw2: (V, a) => V.r('CH-02', 'chw_out', 7), ac: () => 70, tx: () => 55,
};
const flowCol = { product: '#d9a441', gas: '#c9a7e0', air: '#9fd3f0', chw: '#4aa3df' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-48, -11, 10.5], 'Electrode hall', null], [[16, -11, 8.5], 'Dry rooms', null], [[54, -11, 9.5], 'Formation', null], [[54, 17, 8.5], 'Module line', null],
  [[-56, 10, 14], 'NMP recovery', 'NMP-01'], [[-35, 14.5, 4.5], 'Chillers', 'CH-02', 1], [[-4, 22, 6], '110 kV incomer', 'GRID-01', 1],
  [[-62, -21, 7], 'MIX-C1', 'MIX-C1', 1, 1], [[-34, -12, 3.6], 'COAT-02', 'COAT-02', 1, 1], [[-26, -12, 3.2], 'AOI camera', 'AOI-C2', 1, 1], [[-9, -17, 3], 'SLT-01', 'SLT-01', 1, 1],
  [[10, -2.5, 4.2], 'DR-1', 'DR-1', 1, 1], [[26, -2.5, 4.2], 'DR-2', 'DR-2', 1, 1], [[8, 6.2, 4], 'DH-01', 'DH-01', 1], [[26, 6.2, 4], 'DH-02', 'DH-02', 1],
  [[38, -21 + 2 * 3.6, 3.2], 'Bank B3', 'FORM-B3', 1, 1], [[66, -16, 3.8], 'Ageing', 'AGE-01', 1, 1], [[66, -4, 2.8], 'Grading', 'GRD-01', 1, 1],
  [[48, 17, 4.8], 'Laser weld', 'LWM-01', 1, 1], [[62, 17, 3], 'End of line', 'EOL-01', 1, 1],
];

const board = {
  model: 'models/battery.glb',
  title: '3D twin · LFP cell gigafactory · electrode to ESS module · live', note: '3D model of the site (Blender) from the layout (distances shortened); values from the line PLCs, beta gauges, BMS and cycler host. Assets near a limit or in alarm are tinted: bank B3 with its failed channels, dry room 1 with the open airlock and the slitter with high burrs.',
  labels, heat, flowCol, yaw: -0.55, pitch: 0.55, tmax: 160, cutaway: true,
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
export default gltfBoards({ 'twin-site': board });
