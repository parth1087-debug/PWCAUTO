/* Bhadla BESS: the whole site in one 3D twin, a real model made in Blender (web/scripts/blender/bess.py) and drawn with
   three.js (twin-gltf.jsx). Four blocks of ten 5 MWh LFP containers, each pair fed by a PCS skid (two inverters and a
   0.69/33 kV transformer); 33 kV cables to the switch room, two 33/220 kV power transformers and the 220 kV bay at the
   POI; control building with the PPC, fire water tank and weather mast, with a strip of the solar park behind.
   Cutaway opens the containers: 12 racks each, coloured by the hottest cell. Invented company, demo data. */
import { gltfBoards } from './twin-gltf.jsx';

const two = n => String(n).padStart(2, '0');
const cid = n => `${'ABCD'[Math.floor((n - 1) / 10)]}-${two(n)}`;
const BLOCKS = [['A', 1, -52, 14], ['B', 11, 4, 14], ['C', 21, -52, -14], ['D', 31, 4, -14]];
const POS = {};
BLOCKS.forEach(([, n0, x0, y]) => { for (let p = 0; p < 5; p++) { const x = x0 + p * 10; POS[cid(n0 + 2 * p)] = [x, y]; POS[`PCS-${two(Math.floor((n0 + 2 * p - 1) / 2) + 1)}`] = [x + 3.5, y]; POS[cid(n0 + 2 * p + 1)] = [x + 7, y]; } });
const blockIds = (n0) => { const ids = []; for (let i = 0; i < 10; i++) ids.push(cid(n0 + i)); for (let k = 0; k < 5; k++) ids.push(`PCS-${two(Math.floor((n0 - 1) / 2) + k + 1)}`); return ids; };

/* thermal values per heat key (°C): container air and racks from the BMS; rack 8 of C-24 holds the hot cell */
const heat = {
  cont: (V, a) => V.r(a, 'air', 27), rack: (V, a) => Math.min(V.r(a, 't_max', 33), 34) - 1, rackhot: (V, a) => V.r(a, 't_max', 47),
  pcs: (V, a) => V.r(a, 'igbt', 55), pcs_tx: (V, a) => V.r(a, 'igbt', 55) - 8, ptr: (V, a) => V.r(a || 'PTR-01', 'oil', 55), aux: () => 45,
};
const flowCol = { power: '#f2c14e' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[POS['C-24'][0], POS['C-24'][1], 3.6], 'C-24', 'C-24', 1], [[POS['C-24'][0] + 0.62, POS['C-24'][1] - 2.5 + 3 * 0.98, 2.7], 'Rack 8 · hot cell', 'C-24', 1, 1],
  [[POS['PCS-12'][0], POS['PCS-12'][1], 3.4], 'PCS-12', 'PCS-12', 1], [[POS['A-09'][0], POS['A-09'][1], 3.6], 'A-09', 'A-09', 1], [[POS['B-13'][0], POS['B-13'][1], 3.6], 'B-13', 'B-13', 1],
  [[62, 0, 4.4], '33 kV switch room', 'MVS-01'], [[76, -7, 8], 'PTR-01', 'PTR-01'], [[76, 7, 8], 'PTR-02', 'PTR-02'], [[96, 0, 8], '220 kV bay · POI', 'POI-01'],
  [[62, -12, 3.4], 'Auxiliary transformer', 'AUX-01', 1], [[64, 24, 9], 'Control building · PPC', 'PPC-01'], [[-66, -8, 7.4], 'Fire water', 'FIRE-01', 1], [[-64, 10, 11], 'Weather mast', 'MET-01', 1],
  [[-102, -5, 3], 'Solar park', null, 1],
];

const calls = ids => ids.map(([a, t, l]) => [a, t, l]);
const board = {
  model: 'models/bess.glb',
  title: '3D twin · Bhadla BESS · 100 MW / 200 MWh · live', note: '3D model of the site (Blender) from the layout drawing (cable routes simplified); values from the BMS, PCS, PPC and ABT meter. Containers and skids near a limit or in alarm are tinted; cutaway opens the containers and colours each rack by its hottest cell, and opens one power transformer.',
  labels, heat, flowCol, yaw: -0.55, pitch: 0.62, tmax: 60,
  views: {
    all: { label: 'Site', tgt: [0, 0, 2], dist: 140 },
    ba: { label: 'Block A', assets: blockIds(1), distK: 1.1 },
    bb: { label: 'Block B', assets: blockIds(11), distK: 1.1 },
    bc: { label: 'Block C', assets: blockIds(21), distK: 1.1 },
    bd: { label: 'Block D', assets: blockIds(31), distK: 1.1 },
    c24: { label: 'C-24', assets: ['C-24', 'PCS-12', 'C-23'], distK: 2.4, pitch: 0.5 },
    grid: { label: '220 kV', assets: ['MVS-01', 'PTR-01', 'PTR-02', 'POI-01', 'AUX-01'], distK: 1.1 },
  },
  tags: { ba: 'Block A', bb: 'Block B', bc: 'Block C', bd: 'Block D', grid: '33 and 220 kV', c24: 'Container C-24' },
  calls: {
    all: calls([['PPC-01', 'sched', 'SLDC schedule'], ['POI-01', 'mw', 'At the POI'], ['PPC-01', 'avail_mw', 'Declared'], ['PPC-01', 'soc_fleet', 'Fleet SoC'], ['C-24', 't_max', 'C-24 hottest cell'], ['PCS-11', 'p_avail', 'PCS-11 available']]),
    ba: calls([['A-09', 'air', 'A-09 air'], ['A-09', 't_max', 'A-09 hottest cell'], ['A-09', 'p_lim', 'A-09 limit'], ['A-01', 'soc', 'A-01 SoC'], ['PCS-05', 'p_avail', 'PCS-05'], ['MET-01', 'amb', 'Ambient']]),
    bb: calls([['B-13', 'soc_spread', 'B-13 SoC spread'], ['B-13', 'soc', 'B-13 SoC'], ['B-12', 'soc_spread', 'B-12 SoC spread'], ['PCS-07', 'p_avail', 'PCS-07'], ['B-17', 'soh_min', 'B-17 weakest string']]),
    bc: calls([['C-24', 't_max', 'C-24 hottest cell'], ['C-24', 't_spread', 'C-24 cell spread'], ['PCS-11', 'p_avail', 'PCS-11 available'], ['PCS-11', 'igbt', 'PCS-11 IGBT'], ['PCS-11', 'filter_dp', 'PCS-11 filter'], ['C-21', 'soc', 'C-21 SoC']]),
    bd: calls([['D-33', 'soh_min', 'D-33 weakest string'], ['D-33', 'soh', 'D-33 SoH'], ['D-36', 'soh_min', 'D-36 weakest string'], ['PCS-17', 'filter_dp', 'PCS-17 filter']]),
    c24: calls([['C-24', 't_max', 'Hottest cell'], ['C-24', 't_spread', 'Cell spread'], ['C-24', 'v_spread', 'Voltage spread'], ['C-24', 'offgas', 'Off-gas H₂'], ['C-24', 'p_lim', 'Power limit'], ['C-24', 'air', 'Container air']]),
    grid: calls([['POI-01', 'mw', 'Active power'], ['POI-01', 'freq', 'Frequency'], ['PTR-01', 'load', 'PTR-01 loading'], ['PTR-02', 'oil', 'PTR-02 top oil'], ['MVS-01', 'kv', '33 kV bus'], ['AUX-01', 'kw', 'Auxiliary power']]),
  },
  info: { all: ['Bhadla BESS · 40 containers, 20 PCS skids', 'Each 20-ft container holds 12 racks of LFP cells (5 MWh). Two containers share one PCS skid that converts DC to AC and steps up to 33 kV. Four 33 kV feeders reach the switch room; two power transformers step up to 220 kV at the pooling substation.',
    [['PPC-01', 'sched', 'SLDC schedule'], ['POI-01', 'mw', 'At the POI'], ['PPC-01', 'soc_fleet', 'Fleet SoC'], ['PPC-01', 'rte', 'Round trip, 7 days'], ['AUX-01', 'kw', 'Auxiliary power'], ['MET-01', 'amb', 'Ambient']]] },
  flows: [['DC and AC power', 'power']],
  watch: { all: 'A container whose hottest cell climbs a little more on every cycle, with the voltage of one cell sagging under load, is the early sign of a cell heading for thermal runaway: isolate the rack before the BMS cut-off. A container with low HVAC power and rising air has a tripped compressor.' },
};
export default gltfBoards({ 'twin-bess-site': board });
