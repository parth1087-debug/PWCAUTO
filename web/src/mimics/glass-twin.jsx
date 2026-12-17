/* Nirmal Float Glass, Bhachau float line 1: the whole line as one 3D twin, a real model made in Blender
   (web/scripts/blender/glass.py) and drawn with three.js (twin-gltf.jsx). The line runs west to east as the glass goes.
   Batch house: sand, soda ash, dolomite and limestone silos over the weighing belt, the mixer, cullet storage and the
   batch gallery to the charger. Hot end: the charger at the doghouse, the cross-fired melter with 7 port pairs, the left
   and right regenerators, electric boosting, the refiner, waist, canal and tweel, the gas skid, the ESP and the stack.
   Tin bath with 9 top roller pairs and the N₂/H₂ plant. Cold end: the annealing lehr in four zones (drawn shorter than its
   120 m), thickness gauge, defect scanner, cutting bridges, snapper, stacker robots, the cold end cullet crusher and the
   cullet return belt to the batch house; the 66 kV incomer.
   Cutaway (on) lifts the roofs and the walls facing you, the furnace crown and breast walls, the regenerator walls, the bath
   roof and the lehr casing: the melt with the flames, the checkers, the tin with the ribbon and the lehr rollers show. */
import { gltfBoards } from './twin-gltf.jsx';

const r = (a, t, d) => V => V.r(a, t, d);

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  amb: () => 32, batch: r('MIX-01', 'temp', 36), crown: r('FUR-01', 'crown', 1572), crownhot: r('FUR-01', 'crown_max', 1592),
  melt: V => (V.r('FUR-01', 'crown', 1572) + V.r('FUR-01', 'bottom', 1392)) / 2, flame: () => 1650,
  regtop: (V, a) => V.r(a && a.startsWith('REG-') ? a : 'REG-L', 'top', 1405), regmid: (V, a) => 0.7 * V.r(a && a.startsWith('REG-') ? a : 'REG-L', 'top', 1405),
  regbot: (V, a) => 0.35 * V.r(a && a.startsWith('REG-') ? a : 'REG-L', 'top', 1405), flue: () => 460,
  refiner: V => V.r('WE-01', 'canal', 1105) + 100, canal: r('WE-01', 'canal', 1105), tin: () => 820,
  bath1: V => V.r('WE-01', 'canal', 1105) - 60, bath2: () => 900, bath3: () => 750, bath4: r('TB-01', 'exit', 605),
  lehrA: () => 560, lehrB: V => 450 + V.r('LEH-01', 'dt', 4), lehrC: () => 300, lehrD: V => V.r('LEH-01', 'exit', 62) + 60, cold: r('LEH-01', 'exit', 62),
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-160, 12, 21.5], 'Sand', 'SND-01'], [[-152, 12, 21.5], 'Soda ash', 'SDA-01', 1], [[-144, 12, 21.5], 'Dolomite', 'DOL-01', 1], [[-136, 12, 21.5], 'Limestone', 'LST-01', 1],
  [[-146, 12, 3.6], 'Weighing belt', 'BWS-01', 1, 1], [[-125, 7, 8.6], 'Mixer', 'MIX-01'], [[-131, -8, 15.2], 'Cullet', 'CUL-01'],
  [[-104.6, 0, 12.6], 'Charger', 'BCH-01'], [[-79, 0, 10.8], 'Melter · 7 ports', 'FUR-01'], [[-79.8, -3.2, 9.8], 'Crown hot spot · port 4', 'FUR-01', 1],
  [[-79, 12.4, 11.6], 'Regenerator L', 'REG-L'], [[-79, -12.4, 11.6], 'Regenerator R', 'REG-R'], [[-78, -19, 3.6], 'Boosting', 'EBS-01', 1],
  [[-52, 0, 9], 'Refiner and canal', 'WE-01'], [[-110, -38, 64], 'Stack', 'STK-01'], [[-116, -16, 2.6], 'Gas skid', 'NG-01', 1],
  [[-17, 0, 7.6], 'Tin bath', 'TB-01'], [[-17, -7.4, 5], 'Top rollers', 'TB-01', 1], [[-18, 30, 17], 'N₂ and H₂', 'ATM-01'],
  [[41, 0, 6.6], 'Lehr', 'LEH-01'], [[30, 4, 4.4], 'Zone B north damper', 'LEH-01', 1], [[80, 0, 3.4], 'Thickness', 'TG-01', 1], [[85, 0, 3.8], 'Scanner', 'SCN-01'],
  [[94, 0, 3.2], 'Cutting', 'CUT-01'], [[116, 0, 3.6], 'Stackers', 'CUT-01', 1], [[101.5, -5.5, 3.4], 'Crusher 2', 'CCR-02'], [[44, 26, 10], '66 kV incomer', 'GRID-01'],
];

const views = {
  all: { label: 'Line', tgt: [-8, 0, 2], distK: 0.95, yaw: -0.2, pitch: 0.55 },
  batch: { label: 'Batch', assets: ['SND-01', 'SDA-01', 'DOL-01', 'LST-01', 'BWS-01', 'MIX-01', 'CUL-01'], distK: 0.95, yaw: -0.5, pitch: 0.5 },
  hot: { label: 'Furnace', assets: ['BCH-01', 'FUR-01', 'REG-L', 'REG-R', 'EBS-01', 'WE-01'], distK: 0.85, yaw: -0.45, pitch: 0.6 },
  bath: { label: 'Tin bath', assets: ['TB-01', 'ATM-01'], distK: 0.9, yaw: -0.4, pitch: 0.6 },
  cold: { label: 'Cold end', assets: ['LEH-01', 'TG-01', 'SCN-01', 'CUT-01', 'CCR-02'], distK: 0.7, yaw: -0.35, pitch: 0.55 },
  util: { label: 'Gas, stack, power', assets: ['NG-01', 'STK-01', 'GRID-01'], distK: 0.8, yaw: -0.3, pitch: 0.5 },
};

const plant = {
  model: 'models/glass.glb',
  title: '3D twin · Bhachau float line 1 · batch to cut sheet · live',
  note: '3D model of the line (Blender; the lehr is drawn shorter than its 120 m); values from the furnace DCS, the line PLCs, the process cameras, the CEMS, the LIMS and the energy meters. Cutaway (on) lifts the roofs, the furnace crown, the regenerator walls, the bath roof and the lehr casing.',
  views, labels, heat, yaw: -0.3, pitch: 0.5, tmax: 1650, cutaway: true,
  glows: [], glowSize: 3,
  plumes: [[[-110, -38, 63], 3, 1.2]],
  spinOn: (a, V) => (a === 'TB-01' ? V.r('LEH-01', 'speed', 13.5) > 1 : a === 'MIX-01' ? V.r('MIX-01', 'water', 62) > 0 : true),
  tags: { batch: 'Batch · 700 t/d', hot: 'Melter · 7 port pairs', bath: 'Tin bath · 9 roller pairs', cold: 'Lehr and cutting', util: '66 kV · gas 5,000 Nm³/h' },
  calls: {
    all: [['FUR-01', 'crown_max', 'Crown hot spot'], ['REG-R', 'dp', 'Right regenerator dP'], ['TB-01', 'o2', 'Bath O₂'], ['SCN-01', 'seeds', 'Bubbles'], ['LEH-01', 'dt', 'Lehr zone B ΔT'], ['CUL-01', 'ratio', 'Cullet in batch']],
    batch: [['SND-01', 'moist', 'Sand moisture'], ['SND-01', 'level', 'Sand silo'], ['MIX-01', 'moist', 'Batch moisture'], ['MIX-01', 'water', 'Water per batch'], ['BWS-01', 'err', 'Weighing error'], ['CUL-01', 'ratio', 'Cullet in batch'], ['CUL-01', 'ret', 'Cullet returned']],
    hot: [['FUR-01', 'crown', 'Crown average'], ['FUR-01', 'crown_max', 'Crown hot spot'], ['FUR-01', 'gas', 'Gas to the furnace'], ['REG-R', 'dp', 'Right regenerator dP'], ['REG-R', 'air', 'Air preheat, right'], ['REG-L', 'air', 'Air preheat, left'], ['EBS-01', 'kw', 'Boost power'], ['WE-01', 'canal', 'Canal glass']],
    bath: [['TB-01', 'o2', 'Bath O₂'], ['TB-01', 'h2', 'Bath H₂'], ['TB-01', 'dew', 'Dew point'], ['TB-01', 'exit', 'Ribbon at bath exit'], ['ATM-01', 'n2', 'N₂ to the bath'], ['ATM-01', 'h2', 'H₂ to the bath']],
    cold: [['LEH-01', 'dt', 'Zone B edge to centre'], ['LEH-01', 'stress', 'Edge stress'], ['TG-01', 'mm', 'Thickness'], ['SCN-01', 'seeds', 'Bubbles'], ['SCN-01', 'tin', 'Tin defects'], ['SCN-01', 'first', 'First quality'], ['CUT-01', 'brk', 'Breakage at cutting'], ['CCR-02', 'rate', 'Crusher 2']],
    util: [['NG-01', 'flow', 'Gas, whole site'], ['NG-01', 'press', 'Gas supply'], ['STK-01', 'nox', 'Stack NOx'], ['STK-01', 'dust', 'Stack dust'], ['GRID-01', 'load', 'Incomer load'], ['GRID-01', 'pf', 'Power factor']],
  },
  info: {
    all: ['Bhachau float line 1 · 700 t a day', 'Sand, soda ash, dolomite, limestone and cullet are weighed, mixed and charged into the melter; gas flames across the glass from the ports, the regenerators preheat the air; refined glass flows through the canal onto molten tin, is annealed in the lehr, inspected, cut and stacked. Cullet from the cold end goes back to the batch.',
      [['FUR-01', 'crown_max', 'Crown hot spot'], ['FUR-01', 'gas', 'Gas to the furnace'], ['TB-01', 'o2', 'Bath O₂'], ['SCN-01', 'first', 'First quality'], ['CUT-01', 'brk', 'Breakage at cutting'], ['CUL-01', 'ratio', 'Cullet in batch']]],
    hot: ['Melter and regenerators', 'Seven port pairs fire across the melt and reverse every 20 minutes; the checker packs store the waste gas heat and give 1,230 °C combustion air. Batch carry-over blocks the right regenerator at ports 5–7, and the silica crown at port 4 right runs above its 1,610 °C limit.',
      [['FUR-01', 'crown', 'Crown average'], ['FUR-01', 'crown_max', 'Crown hot spot'], ['FUR-01', 'o2', 'O₂ at port necks'], ['REG-R', 'dp', 'Right regenerator dP'], ['REG-R', 'air', 'Air preheat, right'], ['EBS-01', 'kw', 'Boost power']]],
    bath: ['Tin bath', 'Glass at 1,100 °C pours over the spout onto molten tin under N₂ with 7 % H₂; the top rollers set the ribbon width and thickness, and the ribbon leaves at 605 °C. Air through the bay 6 seal oxidises the tin: O₂ rises and tin specks show on the top surface.',
      [['TB-01', 'o2', 'Bath O₂'], ['TB-01', 'h2', 'Bath H₂'], ['TB-01', 'dew', 'Dew point'], ['TB-01', 'press', 'Roof pressure'], ['ATM-01', 'n2', 'N₂ to the bath'], ['SCN-01', 'tin', 'Tin defects']]],
    cold: ['Lehr, inspection and cutting', 'The lehr cools the ribbon slowly through the annealing range so it can be cut. A stuck north damper in zone B leaves 12 °C between edge and centre; the edge keeps stress and cuts run off at the snapper. The scanner grades every square metre.',
      [['LEH-01', 'dt', 'Zone B edge to centre'], ['LEH-01', 'stress', 'Edge stress'], ['LEH-01', 'speed', 'Ribbon speed'], ['TG-01', 'mm', 'Thickness'], ['SCN-01', 'seeds', 'Bubbles'], ['CUT-01', 'brk', 'Breakage at cutting']]],
    batch: ['Batch house', 'The four silos feed the weighing belt; the mixer adds water to hold 3.6 % batch moisture so the batch does not dust. The new sand lot is dry, the batch is at 2.1 % and bubbles rise. Cullet crusher 2 is stopped, so cullet in the batch is down to 15 %.',
      [['SND-01', 'moist', 'Sand moisture'], ['MIX-01', 'moist', 'Batch moisture'], ['MIX-01', 'water', 'Water per batch'], ['CUL-01', 'ratio', 'Cullet in batch'], ['CUL-01', 'ret', 'Cullet returned'], ['CCR-02', 'vib', 'Crusher 2 gearbox']]],
  },
  flows: [['Batch', 'batch'], ['Cullet', 'cullet'], ['Natural gas', 'gas'], ['N₂ and H₂', 'n2'], ['Glass ribbon', 'ribbon'], ['Water', 'water'], ['Power', 'power']],
  flowCol: { batch: '#e6dccb', cullet: '#9cc7bb', gas: '#f2c14e', n2: '#7fa7d6', ribbon: '#b7d8cf', water: '#5aa9d6', power: '#f2c14e' },
  watch: { all: 'The crown hot spot at port 4 right, the blocked right regenerator, air in the tin bath, dry batch giving bubbles, the stuck lehr damper giving breakage and the stopped cullet crusher are the open issues: furnace integrity first, then quality and gas.' },
};

export default gltfBoards({ 'twin-site': plant });
