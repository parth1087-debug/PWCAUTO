/* NMB-1 data centre campus: the whole site in one 3D twin. The data hall building with four 6 MW halls (rack rows with
   hot aisle containment and 10 CRAH fan walls each), the UPS and battery annex, the chiller yard with six chillers and
   six cooling tower cells, the DG yard with 16 sets and the fuel farm, and the 110 kV substation with two transformers.
   Cutaway lifts the roof and colours the rack rows by rack inlet temperature. Invented company, demo data. */
import { twinBoards } from './twin3d.jsx';
import { C, box, mkLine } from './twin-geo.js';
import { transformer, tank, chiller, coolingTower, coolingTowerDyn, dgSet, pump, cabinet } from './twin-kit.js';
import { switchyard } from './twin-energy.js';
import { pipe, hut, floorQuad } from './twin-process.js';
import { building, office, pad, road, parking } from './twin-site.js';

const two = n => String(n).padStart(2, '0');
/* halls: [id, x0, y0] each 36 × 22 m */
const HALLS = [['HALL-1', -38, 2], ['HALL-2', 2, 2], ['HALL-3', -38, -24], ['HALL-4', 2, -24]];
const POS = {};
const CH = Array.from({ length: 6 }, (_, i) => [`CH-${two(i + 1)}`, -66, -22 + i * 8.6]);
const CT = Array.from({ length: 6 }, (_, i) => [`CT-${two(i + 1)}`, -84, -22 + i * 8.6]);
const DG = Array.from({ length: 16 }, (_, i) => [`DG-${two(i + 1)}`, -44 + i * 5.6, 40]);
const UPS = ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'].map((s, i) => [`UPS-${s}`, 46 + (i % 2) * 6, -20 + Math.floor(i / 2) * 11]);
CH.forEach(([id, x, y]) => (POS[id] = [x + 2.5, y, 3])); CT.forEach(([id, x, y]) => (POS[id] = [x, y, 6])); DG.forEach(([id, x, y]) => (POS[id] = [x, y, 3.2])); UPS.forEach(([id, x, y]) => (POS[id] = [x, y, 3]));
HALLS.forEach(([id, x0, y0]) => (POS[id] = [x0 + 18, y0 + 11, 3]));
Object.assign(POS, { 'FUEL-01': [58, 40, 6], 'CHP-01': [-56, 0, 2], 'TX-A': [-12, -40, 3], 'TX-B': [12, -40, 3], 'INC-A': [-12, -54, 6], 'INC-B': [12, -54, 6], 'SITE-01': [62, 22, 5] });

/** One data hall: floor, rack rows with containment roofs, 10 CRAH fan walls on the long sides, RPPs. */
function hall(F, L, { id, x0, y0, h }) {
  const u = 'h' + h; const rpp = `RPP-H${h}`;
  box(F, { c: [x0 + 18, y0 + 11, 0], s: [35.6, 21.6, 0.08], col: [206, 210, 214], a: id, u });
  for (let r = 0; r < 4; r++) { const y = y0 + 4 + r * 4.6; const hot = id === 'HALL-2' && r === 0;
    [-0.75, 0.75].forEach(o => box(F, { c: [x0 + 18, y + o, 0.08], s: [26, 1.1, 2.2], col: [52, 58, 68], a: id, u, heat: V => (hot ? V.r(id, 'cold_max', 29) : V.r(id, 'cold_avg', 23)) }));
    box(F, { c: [x0 + 18, y, 2.28], s: [26, 0.5, 0.12], col: C.glass, a: id, u }); }
  for (let k = 0; k < 10; k++) { const c = `CRAH-H${h}-${two(k + 1)}`; const side = k < 5 ? 0 : 1; const x = x0 + 4 + (k % 5) * 7;
    box(F, { c: [x, side ? y0 + 21 : y0 + 1, 0.08], s: [3.2, 1.2, 2.6], col: [214, 218, 222], a: c, u }); POS[c] = [x, side ? y0 + 21 : y0 + 1, 2.8]; }
  [0, 1].forEach(k => cabinet(F, { at: [x0 + 1.5, y0 + 8 + k * 6, 0.08], s: [0.8, 1.6, 2], col: [190, 196, 200], a: rpp, u })); POS[rpp] = [x0 + 1.5, y0 + 11, 2.4];
}
function scene(F, L) {
  floorQuad(F, -96, -62, 76, 50, 'site');
  pad(F, { x0: -44, y0: -30, x1: 62, y1: 30, u: 'site' });
  road(F, { from: [-96, 33], to: [76, 33], w: 6, u: 'site' }); road(F, { from: [68, -62], to: [68, 33], w: 6, u: 'site' });
  building(F, L, { x0: -40, y0: -26, x1: 40, y1: 26, h: 9, u: 'bldg', win: false });
  box(F, { c: [0, 0, 0.08], s: [0.4, 52, 4], col: [210, 212, 214], u: 'bldg' }); box(F, { c: [0, 0, 0.08], s: [80, 0.4, 4], col: [210, 212, 214], u: 'bldg' });
  HALLS.forEach(([id, x0, y0], i) => hall(F, L, { id, x0, y0, h: i + 1 }));
  /* UPS and battery annex */
  building(F, L, { x0: 42, y0: -24, x1: 56, y1: 24, h: 6, u: 'ups', win: false });
  UPS.forEach(([id, x, y]) => { box(F, { c: [x, y, 0.08], s: [4.4, 2.2, 2.2], col: [196, 200, 206], a: id, u: 'ups' }); box(F, { c: [x, y + 3.4, 0.08], s: [4.4, 2.6, 1.6], col: [70, 76, 86], a: id, u: 'ups', heat: V => V.r(id, 'batt_temp', 24) }); });
  /* chiller yard and towers */
  CH.forEach(([id, x, y]) => chiller(F, L, { at: [x, y, 0], a: id, u: 'chw', s: 1.1 }));
  CT.forEach(([id, x, y]) => coolingTower(F, L, { at: [x, y, 0], cells: 1, a: id, u: 'chw' }));
  [0, 1, 2, 3].forEach(k => pump(F, L, { at: [-57, -6 + k * 3.4, 0], a: 'CHP-01', u: 'chw', s: 1.3 }));
  pipe(L, [[-58, -22, 1.6], [-58, 24, 1.6], [-50, 24, 3.5], [-40, 24, 3.5]], { a: 'CHP-01', u: 'chw', w: 0.5, col: C.water, flow: 'chw' });
  pipe(L, [[-76, -22, 2], [-76, 24, 2]], { a: 'CHP-01', u: 'chw', w: 0.5, col: [120, 170, 200], flow: 'water' });
  /* DG yard and fuel farm */
  DG.forEach(([id, x, y]) => dgSet(F, L, { at: [x, y, 0], rot: Math.PI / 2, a: id, u: 'dg' }));
  [0, 1, 2, 3].forEach(k => tank(F, L, { at: [52 + (k % 2) * 7, 37 + Math.floor(k / 2) * 7, 0], r: 2.6, h: 5.5, roof: 0.3, col: C.white, a: 'FUEL-01', u: 'dg' }));
  pipe(L, [[48, 40, 1], [-44, 37, 1]], { a: 'FUEL-01', u: 'dg', w: 0.14, col: C.oil || [140, 107, 62], flow: 'oil' });
  /* 110 kV substation */
  [['TX-A', -12], ['TX-B', 12]].forEach(([id, x]) => { transformer(F, L, { at: [x, -40, 0], a: id, u: 'sub', s: 2.2 }); pipe(L, [[x, -38, 3], [x, -27, 3]], { a: id, u: 'sub', w: 0.2, col: C.black, flow: 'power' }); });
  switchyard(F, L, { at: [-12, -54], w: 16, d: 10, bays: 1, a: 'INC-A', ptr: null, u: 'sub' }); switchyard(F, L, { at: [12, -54], w: 16, d: 10, bays: 1, a: 'INC-B', ptr: null, u: 'sub' });
  office(F, { x0: 56, y0: 16, x1: 70, y1: 28, h: 8, floors: 2, u: 'site' }); hut(F, L, { at: [62, 22, 8.2], s: [3, 3, 1.2], a: 'SITE-01', u: 'site' });
  parking(F, { x: 44, y: -42, n: 8, u: 'site' });
}
function dyn(F, L, t, V, motion) { CT.forEach(([id, x, y]) => coolingTowerDyn(F, L, motion ? t : 0, { at: [x, y, 0], cells: 1, a: id, u: 'chw', rpm: 3 })); }
function marks(V, t, cut) {
  const out = [];
  Object.entries(POS).forEach(([id, p]) => { const st = V.st(id); if (st !== 'good' && st !== 'off') out.push({ p, kind: 'dot', r: 6, col: st === 'bad' ? [229, 72, 77] : [230, 160, 40], a: id }); });
  if (cut) out.push({ p: [20, 6, 2.6], kind: 'glow', r: 7, o: 0.7 });
  return out;
}
const crahs = h => Array.from({ length: 10 }, (_, i) => `CRAH-H${h}-${two(i + 1)}`);
const board = {
  title: '3D twin · NMB-1 data centre campus · live', note: '3D model of the campus from the site plan (pipe and cable routes simplified); values from the EPMS, BMS, DCIM and DG controllers. Cutaway lifts the roof: rack rows are coloured by rack inlet, dots mark assets near a limit or in alarm.',
  build: scene, dyn, marks, yaw: -0.6, pitch: 0.66, tmax: 45, shadows: false, cutaway: true,
  views: {
    all: { label: 'Campus', tgt: [-8, -4, 3], dist: 175 },
    h2: { label: 'Hall 2', assets: ['HALL-2', ...crahs(2), 'RPP-H2'], distK: 1.2, pitch: 0.8 },
    h4: { label: 'Hall 4', assets: ['HALL-4', ...crahs(4), 'RPP-H4'], distK: 1.2, pitch: 0.8 },
    h3: { label: 'Hall 3', assets: ['HALL-3', ...crahs(3), 'RPP-H3'], distK: 1.2, pitch: 0.8 },
    ups: { label: 'UPS', assets: UPS.map(u => u[0]), distK: 1.2 },
    chw: { label: 'Cooling', assets: [...CH.map(c => c[0]), ...CT.map(c => c[0]), 'CHP-01'], distK: 1.0 },
    dg: { label: 'DG yard', assets: [...DG.map(d => d[0]), 'FUEL-01'], distK: 0.9 },
    sub: { label: '110 kV', assets: ['TX-A', 'TX-B', 'INC-A', 'INC-B'], distK: 1.2 },
  },
  tags: { h2: 'Data hall 2', h4: 'Data hall 4', h3: 'Data hall 3', ups: 'UPS and batteries', chw: 'Chiller yard', dg: 'DG yard and fuel', sub: '110 kV substation' },
  calls: {
    all: [['SITE-01', 'pue', 'PUE'], ['SITE-01', 'it_kw', 'IT load'], ['HALL-2', 'cold_max', 'Hall 2 hottest inlet'], ['CHP-01', 'kw_tr', 'Plant kW/TR'], ['UPS-2B', 'autonomy', 'UPS-2B autonomy'], ['FUEL-01', 'autonomy', 'Fuel autonomy']],
    h2: [['HALL-2', 'cold_max', 'Hottest inlet'], ['HALL-2', 'cold_avg', 'Average inlet'], ['CRAH-H2-06', 'airflow', 'H2-06 airflow'], ['CRAH-H2-06', 'fans_ok', 'H2-06 fans'], ['CRAH-H2-05', 'fan', 'H2-05 fan'], ['HALL-2', 'it_kw', 'IT load']],
    h4: [['HALL-4', 'bypass', 'Bypass air'], ['HALL-4', 'dp', 'Containment pressure'], ['HALL-4', 'cold_max', 'Hottest inlet'], ['CRAH-H4-01', 'fan', 'H4-01 fan'], ['HALL-4', 'it_kw', 'IT load']],
    h3: [['RPP-H3', 'max_branch', 'Most loaded branch'], ['RPP-H3', 'imbal', 'Phase imbalance'], ['HALL-3', 'cold_max', 'Hottest inlet'], ['HALL-3', 'it_kw', 'IT load']],
    ups: [['UPS-2B', 'ri_max', 'UPS-2B worst block'], ['UPS-2B', 'autonomy', 'UPS-2B autonomy'], ['UPS-2A', 'load', 'UPS-2A load'], ['UPS-1A', 'eff', 'UPS-1A efficiency'], ['UPS-2B', 'batt_temp', 'Battery room']],
    chw: [['CHP-01', 'kw_tr', 'Plant kW/TR'], ['CH-03', 'approach', 'CH-03 approach'], ['CHP-01', 'running', 'Chillers running'], ['CHP-01', 'chws_sp', 'CHW set point'], ['CT-01', 'approach', 'Tower approach'], ['SITE-01', 'wb', 'Wet bulb']],
    dg: [['DG-07', 'day_tank', 'DG-07 day tank'], ['FUEL-01', 'autonomy', 'Fuel autonomy'], ['FUEL-01', 'level', 'Diesel on site'], ['DG-08', 'batt_v', 'DG-08 battery'], ['DG-01', 'jw_temp', 'DG-01 pre-heat']],
    sub: [['INC-A', 'kw', 'Incomer A'], ['INC-B', 'kw', 'Incomer B'], ['TX-A', 'load', 'TX-A loading'], ['TX-B', 'oil', 'TX-B top oil'], ['INC-A', 'thd', 'Current THD']],
  },
  info: { all: ['NMB-1 campus · 24 MW IT, Tier III', 'Two 110 kV feeders and transformers feed 2N UPS for each of the four 6 MW data halls. Six chillers and six tower cells cool the halls through 40 CRAH fan walls. Sixteen 3 MVA DG sets with 400 kL of diesel carry the campus in an outage.',
    [['SITE-01', 'pue', 'PUE'], ['SITE-01', 'fac_kw', 'Facility power'], ['SITE-01', 'it_kw', 'IT load'], ['SITE-01', 'wue', 'WUE'], ['SITE-01', 'ren', 'Renewable share'], ['CHP-01', 'tr', 'Cooling load']]] },
  flows: [['Chilled water', 'chw'], ['Condenser water', 'water'], ['Power', 'power'], ['Diesel', 'oil']],
  watch: { all: 'A rack row that warms while its CRAH units show fewer fans or lower airflow is a cooling fault, not IT load: boost the nearest units first. Night PUE that rises with no change in IT load points to fan speed or bypass air.' },
};
export default twinBoards({ 'twin-dc-campus': board });
