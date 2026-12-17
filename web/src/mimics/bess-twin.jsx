/* Bhadla BESS: the whole site in one 3D twin. Four blocks of ten 5 MWh LFP containers, each pair fed by a PCS skid
   (two inverters and a 0.69/33 kV transformer); 33 kV cables to the switch room, two 33/220 kV power transformers and
   the 220 kV bay at the POI; control building, fire water tank and weather mast, with the solar park behind.
   Cutaway opens the containers: 12 racks each, coloured by the hottest cell. Invented company, demo data. */
import { twinBoards } from './twin3d.jsx';
import { C, box, quad, mkLine } from './twin-geo.js';
import { transformer, tank, cabinet } from './twin-kit.js';
import { switchyard, solarRows, weatherMast } from './twin-energy.js';
import { pipe, hut, floorQuad } from './twin-process.js';
import { office, pad, road } from './twin-site.js';

const two = n => String(n).padStart(2, '0');
const cid = n => `${'ABCD'[Math.floor((n - 1) / 10)]}-${two(n)}`;
const BLOCKS = [['A', 1, -52, 14], ['B', 11, 4, 14], ['C', 21, -52, -14], ['D', 31, 4, -14]];
const POS = {};
BLOCKS.forEach(([, n0, x0, y]) => { for (let p = 0; p < 5; p++) { const x = x0 + p * 10; POS[cid(n0 + 2 * p)] = [x, y]; POS[`PCS-${two(Math.floor((n0 + 2 * p - 1) / 2) + 1)}`] = [x + 3.5, y]; POS[cid(n0 + 2 * p + 1)] = [x + 7, y]; } });
const blockIds = (n0) => { const ids = []; for (let i = 0; i < 10; i++) ids.push(cid(n0 + i)); for (let k = 0; k < 5; k++) ids.push(`PCS-${two(Math.floor((n0 - 1) / 2) + k + 1)}`); return ids; };

/** 20-ft battery container: plinth, insulated box, HVAC units on both ends, 12 racks inside (cutaway). */
function container(F, L, { at, a, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 0], s: [2.7, 6.4, 0.3], col: C.concrete, u });
  box(F, { c: [x, y, 0.3], s: [2.44, 6.06, 2.6], col: [228, 231, 234], a, u, cut: true, heat: V => V.r(a, 't_max', 33) });
  for (let k = 0; k < 6; k++) [-1, 1].forEach((s, j) => { const rack = k * 2 + j + 1;
    box(F, { c: [x + s * 0.62, y - 2.5 + k * 1.0, 0.36], s: [0.62, 0.82, 2.2], col: [70, 80, 92], a, u, onlyCut: true, heat: V => (a === 'C-24' && rack === 8 ? V.r(a, 't_max', 47) : Math.min(V.r(a, 't_max', 33), 34) - 1.5 + (rack % 3) * 0.6) }); });
  [-1, 1].forEach(e => { box(F, { c: [x, y + e * 3.18, 0.9], s: [1.9, 0.32, 1.5], col: [196, 200, 206], a, u }); mkLine(L)([[x - 0.7, y + e * 3.35, 1.2], [x + 0.7, y + e * 3.35, 1.2]], 0.06, C.dark, { a, u }); });
  mkLine(L)([[x - 1.23, y - 1.4, 0.5], [x - 1.23, y - 1.4, 2.7], [x - 1.23, y + 1.4, 2.7], [x - 1.23, y + 1.4, 0.5]], 0.05, C.dark, { a, u });
}
/** PCS skid: two inverter cabinets and the MV transformer on a common base. */
function pcsSkid(F, L, { at, a, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 0], s: [2.6, 6.2, 0.3], col: C.dark, a, u });
  [-1.8, -0.4].forEach(dy => cabinet(F, { at: [x, y + dy, 0.3], s: [1.6, 1.2, 2.3], col: [206, 210, 214], a, u }));
  transformer(F, L, { at: [x, y + 1.9, 0.3], rot: Math.PI / 2, a, u, s: 0.75 });
}

function scene(F, L) {
  floorQuad(F, -122, -40, 112, 40, 'site');
  pad(F, { x0: -58, y0: -22, x1: 52, y1: 22, u: 'site' });
  road(F, { from: [-60, 0], to: [56, 0], w: 6, u: 'site' });
  BLOCKS.forEach(([b, n0, x0, y]) => {
    for (let p = 0; p < 5; p++) { const i1 = n0 + 2 * p; const pcs = `PCS-${two(Math.floor((i1 - 1) / 2) + 1)}`; const ub = 'b' + b.toLowerCase();
      container(F, L, { at: POS[cid(i1)], a: cid(i1), u: ub }); pcsSkid(F, L, { at: POS[pcs], a: pcs, u: ub }); container(F, L, { at: POS[cid(i1 + 1)], a: cid(i1 + 1), u: ub });
      const [px] = POS[pcs]; const yc = y > 0 ? y - 4.6 : y + 4.6;
      pipe(L, [[px, y + (y > 0 ? -3 : 3), 0.4], [px, yc, 0.4]], { a: pcs, u: ub, w: 0.22, col: C.black, flow: 'power' }); }
    const yc = y > 0 ? y - 4.6 : y + 4.6;
    pipe(L, [[x0 + 3.5, yc, 0.4], [58, yc, 0.4], [58, y > 0 ? 1.5 : -1.5, 0.4]], { a: 'MVS-01', u: 'grid', w: 0.3, col: C.black, flow: 'power' });
  });
  hut(F, L, { at: [62, 0, 0], s: [8, 6, 3.6], a: 'MVS-01', u: 'grid', cut: true });
  [['PTR-01', -7], ['PTR-02', 7]].forEach(([id, dy]) => { transformer(F, L, { at: [76, dy, 0], a: id, u: 'grid', s: 2.2 }); pipe(L, [[66, dy * 0.3, 3], [72, dy, 3], [74, dy, 5.5]], { a: id, u: 'grid', w: 0.12, col: C.steel, flow: 'power' }); });
  switchyard(F, L, { at: [96, 0], w: 18, d: 16, bays: 2, a: 'POI-01', ptr: null, u: 'grid' });
  pipe(L, [[78, -7, 6.5], [87, -4, 7.5]], { a: 'POI-01', u: 'grid', w: 0.08, col: [90, 90, 96], flow: 'power' }); pipe(L, [[78, 7, 6.5], [87, 4, 7.5]], { a: 'POI-01', u: 'grid', w: 0.08, col: [90, 90, 96], flow: 'power' });
  transformer(F, L, { at: [62, -12, 0], a: 'AUX-01', u: 'grid', s: 1.0 });
  office(F, { x0: 56, y0: 18, x1: 74, y1: 30, h: 7, floors: 2, u: 'site' });
  box(F, { c: [64, 24, 7.5], s: [3, 3, 1.4], col: [200, 204, 208], a: 'PPC-01', u: 'site' });
  tank(F, L, { at: [-64, -8, 0], r: 3.2, h: 6, roof: 0.4, col: [190, 70, 60], a: 'FIRE-01', u: 'site' });
  weatherMast(F, L, { at: [-64, 10, 0], a: 'MET-01', u: 'site' });
  solarRows(F, L, { x0: -118, x1: -76, y0: -32, y1: 32, rows: 10, u: 'solar' });
}
function marks(V, t, cut) {
  const out = [];
  Object.entries(POS).forEach(([id, [x, y]]) => { const st = V.st(id); if (st !== 'good') out.push({ p: [x, y, cut ? 3.4 : 3.6], kind: 'dot', r: 6, col: st === 'bad' ? [229, 72, 77] : [230, 160, 40], a: id }); });
  if (cut) out.push({ p: [POS['C-24'][0] + 0.6, POS['C-24'][1] + 0.5, 1.6], kind: 'glow', r: 6, o: 0.8 });
  return out;
}
const calls = ids => ids.map(([a, t, l]) => [a, t, l]);
const board = {
  title: '3D twin · Bhadla BESS · 100 MW / 200 MWh · live', note: '3D model of the site from the layout drawing (cable routes simplified); values from the BMS, PCS, PPC and ABT meter. Dots mark containers and skids near a limit or in alarm; cutaway opens the containers and colours each rack by its hottest cell.',
  build: scene, marks, yaw: -0.55, pitch: 0.62, tmax: 60, shadows: false,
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
export default twinBoards({ 'twin-bess-site': board });
