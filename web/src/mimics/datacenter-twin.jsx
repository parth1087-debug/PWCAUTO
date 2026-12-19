/* NMB-1 data centre campus (Konkan DataVault, 24 MW IT): the whole site in one 3D twin, a real model made in Blender
   (web/scripts/blender/datacenter.py) and drawn with three.js (twin-gltf.jsx).
   The data hall building with four 6 MW halls (four rack rows each with hot aisle containment, 10 CRAH fan walls,
   two RPPs, chilled water headers and UPS busways), the UPS and battery annex (A and B sides in separate rooms), the
   chiller plant room with six chillers and the CHW pumps, six cooling tower cells, the DG yard with 16 sets and the
   fuel farm, the two 110 kV incomers and transformers, and the office with the NOC.
   Cutaway is on by default: it takes off the roofs and the walls above 1.6 m, so the halls, the UPS and battery rooms
   and the plant room show like a floor plan. Invented company, demo data. */
import { gltfBoards } from './twin-gltf.jsx';

const two = n => String(n).padStart(2, '0');
const crahs = h => Array.from({ length: 10 }, (_, i) => `CRAH-H${h}-${two(i + 1)}`);
const UPS = ['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'].map(s => `UPS-${s}`);
const CH = Array.from({ length: 6 }, (_, i) => `CH-${two(i + 1)}`);
const CT = Array.from({ length: 6 }, (_, i) => `CT-${two(i + 1)}`);
const DG = Array.from({ length: 16 }, (_, i) => `DG-${two(i + 1)}`);
const CTXY = CT.map((_, i) => [-84, -22 + i * 8.6]);

/* thermal values per heat key (°C), from the live tags */
const heat = {
  inlet: (V, a) => V.r(a, 'cold_avg', 23), inlet_hot: V => V.r('HALL-2', 'cold_max', 29), hot: (V, a) => V.r(a, 'hot_avg', 36),
  crah: (V, a) => V.r(a, 'sat', 22), ups: (V, a) => 27 + V.r(a, 'load', 37) * 0.12, batt: (V, a) => V.r(a, 'batt_temp', 24),
  chw: V => V.r('CHP-01', 'chws_sp', 8), cond: (V, a) => V.r('SITE-01', 'wb', 25.5) + V.r('CT-01', 'approach', 3.4) + 5 + V.r(a, 'approach', 1.2),
  ct: (V, a) => V.r('SITE-01', 'wb', 25.5) + V.r(a, 'approach', 3.4), tx: (V, a) => V.r(a, 'oil', 49), dg: (V, a) => V.r(a, 'jw_temp', 44), fuel: () => 30,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-20, 13, 11], 'Data hall 1', 'HALL-1'],
  [[17.6, 14.05, 2.6], 'Row E · racks 14–22', 'HALL-2', 1, 1], [[6, 23, 2.9], 'CRAH-H2-06', 'CRAH-H2-06', 1, 1], [[3.3, 10, 2.3], 'RPPs', 'RPP-H2', 1, 1],
  [[20, 15.7, 2.6], 'Hot aisle containment', 'HALL-2', 1, 1], [[-35, -11, 2.3], 'RPPs · rack PDUs', 'RPP-H3', 1, 1],
  [[52.5, -10.5, 2.5], 'UPS-2B', 'UPS-2B', 1, 1], [[52.5, -5.1, 1.9], 'Battery room 2B', 'UPS-2B', 1, 1], [[46, -5.1, 1.9], 'Battery room 2A', 'UPS-2A', 1, 1],
  [[-63.5, 8, 9.5], 'Chiller plant room', 'CHP-01', 1], [[-66, -13.4, 3.1], 'CH-02', 'CH-02', 1], [[-66, -4.8, 3.1], 'CH-03', 'CH-03', 1], [[-57, -1, 2.6], 'CHW pumps', 'CHP-01', 1, 1],
  [[-84, 0, 11.5], 'Cooling towers', 'CT-01'], [[-10.4, 41.5, 4.2], 'DG-07', 'DG-07', 1], [[55.5, 42.5, 7.6], 'Fuel farm', 'FUEL-01'],
  [[-12, -40, 7.2], 'TX-A', 'TX-A'], [[12, -40, 7.2], 'TX-B', 'TX-B'], [[-12, -59, 11], '110 kV incomer A', 'INC-A', 1], [[12, -59, 11], '110 kV incomer B', 'INC-B', 1],
  [[64.5, 20, 10.6], 'Office · NOC', 'SITE-01'],
];

const views = {
  all: { label: 'Campus', distK: 0.78, pitch: 0.62 },
  h2: { label: 'Hall 2', assets: ['HALL-2', ...crahs(2), 'RPP-H2'], distK: 1.05, yaw: -0.35, pitch: 0.78 },
  h4: { label: 'Hall 4', assets: ['HALL-4', ...crahs(4), 'RPP-H4'], distK: 1.05, yaw: -0.35, pitch: 0.78 },
  h3: { label: 'Hall 3', assets: ['HALL-3', ...crahs(3), 'RPP-H3'], distK: 1.05, yaw: -0.35, pitch: 0.78 },
  ups: { label: 'UPS', assets: UPS, distK: 1.7, yaw: 0.6, pitch: 0.75 },
  chw: { label: 'Cooling', assets: [...CH, ...CT, 'CHP-01'], distK: 0.95, yaw: -0.95, pitch: 0.6 },
  dg: { label: 'DG yard', assets: [...DG, 'FUEL-01'], distK: 0.85, yaw: -0.3, pitch: 0.55 },
  sub: { label: '110 kV', assets: ['TX-A', 'TX-B', 'INC-A', 'INC-B'], distK: 1.1, yaw: -0.5, pitch: 0.5 },
};

const board = {
  model: 'models/datacenter.glb',
  title: '3D twin · NMB-1 data centre campus · live',
  note: '3D model of the campus (Blender) from the site plan; pipe and cable routes simplified. Values from the EPMS, BMS, DCIM, UPS monitoring and DG controllers. Cutaway (on) takes off the roofs and the walls above 1.6 m to show the rack rows, aisles and CRAHs, the UPS and battery rooms and the chiller plant; Thermal colours rack fronts by inlet temperature and the containment by hot aisle temperature.',
  views, labels, heat, yaw: -0.6, pitch: 0.62, tmax: 42, cutaway: true,
  plumes: CTXY.map(([x, y]) => [[x, y, 10.2], 3, 2.2]),
  spinOn: (a, V) => (a && a.startsWith('CT-') ? V.r(a, 'fan_kw', 38) > 3 : true),
  tags: { h2: 'Data hall 2', h4: 'Data hall 4', h3: 'Data hall 3', ups: 'UPS and batteries', chw: 'Chiller plant and towers', dg: 'DG yard and fuel', sub: '110 kV substation' },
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
  info: {
    all: ['NMB-1 campus · 24 MW IT, Tier III', 'Two 110 kV feeders and transformers feed 2N UPS for each of the four 6 MW data halls. Six chillers and six tower cells cool the halls through 40 CRAH fan walls. Sixteen 3 MVA DG sets with 400 kL of diesel carry the campus in an outage.',
      [['SITE-01', 'pue', 'PUE'], ['SITE-01', 'fac_kw', 'Facility power'], ['SITE-01', 'it_kw', 'IT load'], ['SITE-01', 'wue', 'WUE'], ['SITE-01', 'ren', 'Renewable share'], ['CHP-01', 'tr', 'Cooling load']]],
    h2: ['Data hall 2 · 6 MW IT', 'Four rack rows, each two lines of 43 racks back to back over a contained hot aisle. Ten CRAH fan walls on the long walls push cold air into the cold aisles; hot air goes up through the containment and back to the units. Row E, racks 14–22, sits farthest from the working units when CRAH-H2-06 is short of airflow.',
      [['HALL-2', 'cold_max', 'Hottest inlet'], ['HALL-2', 'cold_avg', 'Average inlet'], ['HALL-2', 'hot_avg', 'Hot aisle'], ['HALL-2', 'it_kw', 'IT load'], ['CRAH-H2-06', 'airflow', 'H2-06 airflow'], ['HALL-2', 'bypass', 'Bypass air']]],
    ups: ['UPS and batteries · 2N', 'Each hall has an A and a B UPS in separate rooms, each with its own battery room of VRLA strings for about 10 minutes. The DG sets take the load in about 15 seconds.',
      [['UPS-2B', 'autonomy', 'UPS-2B autonomy'], ['UPS-2B', 'ri_max', 'UPS-2B worst block'], ['UPS-2A', 'load', 'UPS-2A load'], ['UPS-2B', 'batt_temp', 'Battery room'], ['UPS-1A', 'eff', 'UPS-1A efficiency'], ['UPS-1B', 'load', 'UPS-1B load']]],
    chw: ['Chiller plant and towers', 'Six 2,000 TR centrifugal chillers (N+1) in the plant room. Pumps send chilled water to the CRAH headers of every hall over the pipe bridge; condenser water goes to six induced-draft tower cells.',
      [['CHP-01', 'kw_tr', 'Plant kW/TR'], ['CHP-01', 'tr', 'Cooling load'], ['CHP-01', 'running', 'Chillers running'], ['CHP-01', 'chws_sp', 'CHW set point'], ['CH-03', 'approach', 'CH-03 approach'], ['CT-01', 'approach', 'Tower approach']]],
  },
  flows: [['Chilled water', 'chw'], ['CHW return', 'chwr'], ['Condenser water', 'water'], ['CW return', 'cwr'], ['Power', 'power'], ['Diesel', 'oil']],
  flowCol: { chw: '#3f93d6', chwr: '#8cc3ea', water: '#4fae8a', cwr: '#e59a6c', power: '#f2c14e', oil: '#a07a3c' },
  watch: { all: 'A rack row that warms while its CRAH units show fewer fans or lower airflow is a cooling fault, not IT load: boost the nearest units first. Night PUE that rises with no change in IT load points to fan speed or bypass air.' },
};

export default gltfBoards({ 'twin-dc-campus': board });
