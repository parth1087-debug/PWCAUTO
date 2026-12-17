/* Nandira opencast mine and CHP (Brahmani Coal Mining; fictional): the whole mine as one 3D twin, a real model made in
   Blender (web/scripts/blender/coalmine.py) and drawn with three.js (twin-gltf.jsx).
   The pit with its benches: drills on the top bench, the overburden shovels SH-01, SH-03 and SH-04 with their dumpers on
   the south benches, the coal shovels SH-02 (seam III) and SH-05 (seam II) on the floor with the coal dumpers and the two
   in-pit feeder breakers, the sump and dewatering pumps. Ramp 1 climbs the west wall to dump D-2; ramp 2 climbs the east
   wall under area E-7 (slope radar SSR-01) to dump D-5, with DT-114 on it; the dragline works the east strip.
   The pit conveyor climbs to the CHP crusher house; CV-01 and CV-02 carry coal to the silo top shuttle CV-03 with the
   online analyser, over silos 1 and 2; the rapid loading system fills the rake, which runs over the weighbridge.
   Cutaway opens the crusher house, the conveyor galleries and the silos (coal at the live level). */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  tyre: (V, a) => V.r(a, 'tyre_temp', 71), bearing: (V, a) => V.r(a, 'bearing', 62), motor: (V, a) => (a ? V.r(a, 'motor', 78) : 74),
  pump: (V, a) => 40 + V.r(a, 'vib', 3.1) * 4, xfmr: () => 62,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-115, -45.5, 4], 'SH-01 · OB-2', 'SH-01'], [[-62, -30.5, -4], 'SH-03 · OB-3', 'SH-03'], [[-100, -30, -12], 'SH-04 · OB-4', 'SH-04'],
  [[-70, -13, -21], 'SH-02 · seam III', 'SH-02'], [[-90, 10, -21], 'SH-05 · seam II', 'SH-05'], [[24, -28, 22], 'Dragline DL-01', 'DL-01'],
  [[-112, -60.5, 12], 'DR-01', 'DR-01', 1], [[-96, -60.5, 12], 'DR-02', 'DR-02', 1], [[5.6, -28, -2], 'DT-114', 'DT-114'],
  [[-50.5, -29.5, -16], 'DT-104', 'DT-104', 1], [[-34, -27.5, -16], 'DT-107', 'DT-107', 1], [[-22, -29, -16], 'DT-110', 'DT-110', 1], [[-80, -29, -16], 'DT-118', 'DT-118', 1], [[-103, -45, -8], 'DT-101', 'DT-101', 1],
  [[-59, -12, -25], 'DC-201', 'DC-201', 1], [[-60, 13.5, -25], 'DC-205', 'DC-205', 1], [[-86, -1, -25], 'DC-209', 'DC-209', 1],
  [[-60, 25, -22], 'IPC-01', 'IPC-01'], [[-46, 25, -22], 'IPC-02', 'IPC-02'], [[-94, 23, -28], 'Sump', 'PMP-01', 1], [[-85, 26, -27], 'PMP-01', 'PMP-01', 1], [[-85, 20.5, -27], 'PMP-02', 'PMP-02', 1],
  [[-12, 26, -8], 'Area E-7', 'SSR-01'], [[-146, -18, 7], 'Radar SSR-01', 'SSR-01'], [[22, 6, 7], 'Radar SSR-02', 'SSR-02', 1],
  [[-130, 20, -10], 'Ramp 1', null], [[4, -2, -12], 'Ramp 2', null], [[-108, 90, 20], 'Dump D-2', null], [[46, -98, 20], 'Dump D-5', null],
  [[-20, 63, 0], 'Pit conveyor', 'IPC-01', 1], [[14, 90, 17], 'Crusher house', 'CR-01'], [[14, 86, 7.5], 'CR-01', 'CR-01', 1, 1], [[14, 94, 7.5], 'CR-02', 'CR-02', 1, 1],
  [[74, 37, 23], 'CV-01', 'CV-01'], [[62, 55, 20], 'CV-02', 'CV-02'], [[126, -27, 37], 'CV-03 shuttle', 'CV-03', 1], [[126, 6.5, 39], 'Analyser', 'COA-01'],
  [[126, -16, 35], 'Silo 1', 'SILO-01'], [[126, 18, 35], 'Silo 2', 'SILO-02'], [[120, 1, 21], 'RLS-01', 'RLS-01'], [[119, 72, 4.5], 'Weighbridge', 'WB-01', 1],
  [[-40, -104, 5], 'AQ-01 · village', 'AQ-01', 1], [[100, -58, 5], 'AQ-02 · CHP', 'AQ-02', 1], [[74, -40, 8], 'Control room', 'SAF-01'], [[80, 98, 16], '132 kV', 'GRID-01'],
];

const views = {
  all: { label: 'Mine and CHP', distK: 0.72, pitch: 0.62, yaw: -0.45 },
  ob: { label: 'Overburden', assets: ['SH-01', 'SH-03', 'SH-04', 'DT-101', 'DT-104', 'DT-107', 'DT-110', 'DT-118', 'DR-01', 'DR-02'], distK: 1.4, yaw: -0.2, pitch: 0.55 },
  coal: { label: 'Coal face', assets: ['SH-02', 'SH-05', 'DC-201', 'DC-205', 'DC-209', 'IPC-01', 'IPC-02', 'PMP-01', 'PMP-02'], distK: 1.35, yaw: -0.35, pitch: 0.62 },
  wall: { label: 'East wall', assets: ['SSR-01', 'DT-114', 'DL-01', 'SSR-02'], tgt: [-14, 10, -16], dist: 165, yaw: -1.45, pitch: 0.42 },
  chp: { label: 'CHP', assets: ['CR-01', 'CR-02', 'CV-01', 'CV-02'], distK: 0.75, yaw: 0.5, pitch: 0.48 },
  silo: { label: 'Silos and rake', assets: ['SILO-01', 'SILO-02', 'CV-03', 'COA-01', 'RLS-01', 'WB-01'], distK: 0.85, yaw: -0.75, pitch: 0.38 },
  env: { label: 'Services', assets: ['AQ-02', 'MC-01', 'SAF-01', 'GRID-01'], distK: 0.7, yaw: -0.3, pitch: 0.6 },
};

const board = {
  model: 'models/coalmine.glb',
  title: '3D twin · Nandira opencast mine and CHP · pit to rake · live',
  note: '3D model of the mine from the mine plan and the CHP drawings (Blender); values from the FMS, OEM telematics, tyre sensors, CHP PLC, slope radar and the coal analyser. Cutaway opens the crusher house, the conveyor galleries and the silos: coal at the live silo level and the belts running.',
  views, labels, heat, yaw: -0.45, pitch: 0.62, tmax: 120, cutaway: false,
  spinOn: (a, V) => (a === 'CR-01' || a === 'CR-02' || a === 'IPC-01' || a === 'IPC-02' ? V.r(a, 'rate', 1500) > 100 : true),
  tags: { ob: 'Overburden · 3 shovels and the dragline', coal: 'Coal · seams II and III', wall: 'East wall E-7 · ramp 2', chp: 'CHP · 2 × 2,000 t/h', silo: 'Silos 2 × 8,000 t · rake loading', env: 'Air, dust, safety, 132 kV' },
  calls: {
    all: [['SH-03', 'queue', 'SH-03 queue'], ['DT-114', 'tyre_temp', 'DT-114 tyre'], ['SSR-01', 'vel', 'East wall E-7'], ['CV-02', 'drift', 'CV-02 belt drift'], ['SILO-02', 'level', 'Silo 2 level'], ['COA-01', 'ash', 'Ash on silo feed']],
    ob: [['SH-01', 'prod', 'SH-01 loading'], ['SH-03', 'queue', 'SH-03 queue'], ['SH-03', 'trucks', 'SH-03 dumpers'], ['SH-04', 'util', 'SH-04 utilisation'], ['SH-04', 'trucks', 'SH-04 dumpers'], ['DR-01', 'pen', 'DR-01 penetration']],
    coal: [['SH-02', 'ash_face', 'SH-02 face ash'], ['SH-05', 'ash_face', 'SH-05 face ash'], ['SH-02', 'rate', 'SH-02 loading'], ['IPC-01', 'rate', 'IPC-01'], ['IPC-02', 'oversize', 'IPC-02 lumps'], ['PMP-01', 'sump', 'Sump level']],
    wall: [['SSR-01', 'vel', 'E-7 velocity'], ['SSR-01', 'disp', 'E-7 movement, 7 days'], ['DT-114', 'tyre_temp', 'DT-114 tyre'], ['DT-114', 'speed', 'DT-114 laden speed'], ['DL-01', 'rate', 'Dragline'], ['SSR-02', 'vel', 'West wall']],
    chp: [['CR-01', 'rate', 'CR-01'], ['CR-02', 'rate', 'CR-02'], ['CR-02', 'bearing', 'CR-02 bearing'], ['CV-01', 'tph', 'CV-01 load'], ['CV-02', 'tph', 'CV-02 load'], ['CV-02', 'drift', 'CV-02 drift']],
    silo: [['SILO-01', 'level', 'Silo 1'], ['SILO-02', 'level', 'Silo 2'], ['COA-01', 'ash', 'Ash'], ['COA-01', 'gcv', 'GCV'], ['RLS-01', 'load_time', 'Last rake'], ['WB-01', 'avg', 'Wagon net load']],
    env: [['AQ-01', 'pm10', 'PM10 · village'], ['AQ-02', 'pm10', 'PM10 · CHP'], ['MC-01', 'road', 'Haul road wet'], ['SAF-01', 'prox', 'Proximity warnings'], ['GRID-01', 'load', '132 kV load']],
  },
  info: {
    all: ['Nandira OCP · 25 MTPA', 'Shovels and dumpers strip the overburden on the south benches and the dragline works the east strip; coal from seams II and III goes by dumper to the in-pit feeder breakers, up the pit conveyor to the CHP, then by CV-01 and CV-02 to the silos and the rapid loader. Plan: 68,500 t a day by rail.',
      [['SH-03', 'queue', 'SH-03 queue'], ['DT-114', 'tyre_temp', 'DT-114 tyre'], ['SSR-01', 'vel', 'East wall E-7'], ['CV-02', 'tph', 'CV-02 load'], ['RLS-01', 'load_time', 'Last rake'], ['COA-01', 'ash', 'Ash on silo feed']]],
    ob: ['Overburden · shovel and dumper', 'SH-03 loads a 190 t dumper in 3.1 min on a 26 min haul: 5.2 dumpers match the shovel. The FMS has 8 on SH-03 and 3 on SH-04, so dumpers queue at SH-03 while SH-04 waits.',
      [['SH-03', 'queue', 'SH-03 queue'], ['SH-03', 'trucks', 'SH-03 dumpers'], ['SH-04', 'util', 'SH-04 utilisation'], ['SH-04', 'trucks', 'SH-04 dumpers'], ['SH-01', 'prod', 'SH-01 loading'], ['DL-01', 'rate', 'Dragline']]],
    coal: ['Coal winning and in-pit crushing', 'SH-02 digs seam III and SH-05 seam II; the 100 t coal dumpers tip into the two feeder breakers, which feed the pit conveyor. The grade model puts the ash at each face; the sump pumps keep the floor dry.',
      [['SH-02', 'ash_face', 'SH-02 face ash'], ['SH-05', 'ash_face', 'SH-05 face ash'], ['SH-02', 'rate', 'SH-02 loading'], ['IPC-01', 'rate', 'IPC-01'], ['IPC-02', 'rate', 'IPC-02'], ['PMP-01', 'sump', 'Sump level']]],
    wall: ['East wall · area E-7 and ramp 2', 'The slope radar on the west crest scans the east wall every 6 minutes. Area E-7 above ramp 2 is the part shaded on the wall; dumpers to D-5, DT-114 among them, run under it.',
      [['SSR-01', 'vel', 'E-7 velocity'], ['SSR-01', 'disp', 'E-7 movement, 7 days'], ['PMP-01', 'sump', 'Sump level'], ['DT-114', 'tyre_temp', 'DT-114 tyre'], ['DT-114', 'speed', 'DT-114 laden speed'], ['SSR-01', 'cover', 'Scan coverage']]],
    chp: ['Coal handling plant', 'The pit conveyor feeds the crusher house; both double-roll crushers take 2,000 t/h each. CV-01 and CV-02 carry the crushed coal up to the silo top. The belt camera on CV-02 watches drift and spillage.',
      [['CR-01', 'rate', 'CR-01'], ['CR-02', 'rate', 'CR-02'], ['CV-01', 'tph', 'CV-01 load'], ['CV-02', 'tph', 'CV-02 load'], ['CV-02', 'speed', 'CV-02 speed'], ['CV-02', 'spill', 'CV-02 spillage']]],
    silo: ['Silos and rapid loading', 'The CV-03 shuttle fills either silo; the analyser on the silo feed gives ash and GCV every minute. The flood loader fills a 58-wagon rake from the silos in about an hour when the silo is full; the in-motion weighbridge checks every wagon.',
      [['SILO-01', 'level', 'Silo 1'], ['SILO-02', 'level', 'Silo 2'], ['RLS-01', 'load_time', 'Last rake'], ['RLS-01', 'rate', 'Loading rate'], ['COA-01', 'ash', 'Ash'], ['WB-01', 'over', 'Overloaded wagons']]],
    env: ['Air, dust, safety and power', 'Two air quality stations, one on the village side and one at the CHP and siding; mist cannons and sprinklers on the haul roads; the proximity, fatigue and PPE system in the control room; the 132 kV incomer.',
      [['AQ-01', 'pm10', 'PM10 · village'], ['AQ-02', 'pm10', 'PM10 · CHP'], ['MC-01', 'water', 'Mist water'], ['SAF-01', 'fatigue', 'Fatigue alerts'], ['SAF-01', 'overspeed', 'Overspeed events'], ['GRID-01', 'pf', 'Power factor']]],
  },
  flows: [['Coal on the belts', 'coal'], ['Mine water', 'water']],
  flowCol: { coal: '#16181b', water: '#3fa7d6' },
  watch: { all: 'Silo 2 ran low because CV-02 runs slow on a belt drift: a rake placed there loads late. Keep a silo above 60 % when a rake is 2 hours out. Area E-7 on the east wall speeds up after rain with a high sump: send D-5 traffic by ramp 1.' },
};

export default gltfBoards({ 'twin-site': board });
