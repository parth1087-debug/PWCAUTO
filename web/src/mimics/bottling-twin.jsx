/* Deccan Springs Beverages, Pashamylaram: the whole Toofan Cola bottling plant as one 3D twin, a real model made in Blender
   (web/scripts/blender/bottling.py) and drawn with three.js (twin-gltf.jsx). Laid out as the drink goes.
   West: water treatment (intake meter, multimedia filters, chlorination and carbon filter, RO, UV and the treated water
   tank). Syrup room: sugar silo, continuous dissolver, flash pasteuriser, finished syrup tanks and CIP; the 30 t CO₂ tank
   and its vaporiser outside. Line hall: PET line 1 (blow moulder, rinser, 80-valve filler, capper, labeller, coder,
   shrink wrapper, palletiser), returnable glass line 2 (bottle washer, empty bottle inspector, filler, crowner) and can
   line 3 (filler, seamer), each with its blender-carbonator. East: the finished goods warehouse and the dispatch dock.
   North: HP and LP air compressors, glycol chillers with their cooling tower cells, the ETP and the 33 kV incomer.
   Cutaway (on) lifts the roofs and the walls facing you, opens the machine guards, the washer, the blow moulder oven and
   the tanks; filler carousels, the blow wheel and the cooling tower fans turn. */
import { gltfBoards } from './twin-gltf.jsx';

const r = (a, t, d) => V => V.r(a, t, d);

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  water: () => 27, rinse: () => 30, dissolve: r('SDT-01', 'temp', 68), syrupc: () => 24, steam: () => 165, past: r('FSP-01', 'temp', 85),
  cip: r('CIP-01', 'ret_t', 78), co2: () => -20, carb: (V, a) => V.r(a, 'temp', 4.2), glycol: V => Math.max(V.r('CH-01', 'sup', 1), V.r('CH-02', 'sup', 1)),
  oven: r('BLW-P1', 'pf_t', 108), washer: r('BW-R2', 'temp', 75), shrink: () => 140, hpc: (V, a) => 40 + V.r(a, 'kw', 200) * 0.15, cwr: () => 34, etp: () => 32,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-74, -18, 2.4], 'Intake meter', 'WTR-01', 1], [[-62.3, -16, 5.6], 'Multimedia filters', 'MMF-01'], [[-55.5, -16, 5.4], 'Carbon filter', 'CHL-01', 1],
  [[-47, -7, 4.2], 'RO', 'RO-01'], [[-40, -14.5, 2.2], 'UV', 'UV-01', 1], [[-60, -4, 7.8], 'Treated water'],
  [[-28, 27, 14.5], 'Sugar silo', null, 1], [[-28, 15, 6.4], 'Dissolver', 'SDT-01'], [[-19.5, 8.5, 3.2], 'Syrup pasteuriser', 'FSP-01'],
  [[-12, 16, 7.4], 'Syrup 1 · cola', 'SYT-01', 1], [[-6.5, 16, 7.4], 'Syrup 2 · orange', 'SYT-02', 1], [[-11, 7, 4.6], 'CIP', 'CIP-01', 1], [[-24, -8, 4.4], 'CO₂ tank', 'CO2-01'],
  [[9, -13, 3.8], 'Blow moulder', 'BLW-P1'], [[11.4, -13, 2.6], 'Blow wheel', 'BLW-P1', 1, 1], [[19.5, -13, 3.2], 'Rinser', 'RIN-P1', 1], [[24.5, -13, 4.2], 'PET filler', 'FIL-P1'],
  [[28.8, -13, 4.4], 'Capper', 'CAP-P1', 1], [[36, -13, 2.8], 'Labeller', 'LAB-P1', 1], [[40, -13.7, 1.8], 'Coder', 'COD-P1', 1], [[48, -13, 2.8], 'Shrink wrapper', 'SHR-P1', 1],
  [[57, -13, 4.8], 'Palletiser', 'PAL-P1'], [[24.9, -7.8, 4.4], 'Carbonator P1', 'CRB-P1', 1],
  [[10.5, 1, 5.2], 'Bottle washer', 'BW-R2'], [[20.4, 1, 2.6], 'EBI', 'EBI-R2', 1], [[25, 1, 4], 'Glass filler', 'FIL-R2'], [[28.8, 1, 3.6], 'Crowner', 'CRN-R2', 1], [[25.9, 5.6, 4.4], 'Carbonator R2', 'CRB-R2', 1],
  [[23, 14, 3.8], 'Can filler', 'FIL-C3'], [[26.6, 14, 3.6], 'Seamer', 'SEA-C3', 1], [[16.9, 18.4, 4.4], 'Carbonator C3', 'CRB-C3', 1],
  [[86, 0, 11.4], 'Warehouse'], [[107, -3, 4.4], 'Dispatch', null, 1],
  [[4, 34.5, 3], 'HPC-01', 'HPC-01'], [[10, 34.5, 3], 'HPC-02', 'HPC-02', 1], [[16, 34.5, 2.6], 'LP air', 'LPC-01', 1], [[24, 35.5, 3.2], 'CH-01', 'CH-01'], [[32, 35.5, 3.2], 'CH-02', 'CH-02'],
  [[51, 36, 7.8], 'Cooling towers', 'CH-02', 1], [[80, 40, 10.6], 'ETP', 'ETP-01'], [[-14, 40, 9.4], '33 kV incomer', 'GRID-01'],
];

const views = {
  all: { label: 'Plant', tgt: [18, 6, 2], distK: 0.8, pitch: 0.55 },
  water: { label: 'Water', assets: ['WTR-01', 'MMF-01', 'CHL-01', 'RO-01', 'UV-01'], distK: 1.0, yaw: -0.45, pitch: 0.5 },
  syrup: { label: 'Syrup', assets: ['SDT-01', 'FSP-01', 'SYT-01', 'SYT-02', 'CIP-01', 'CO2-01'], distK: 0.95, yaw: -0.5, pitch: 0.55 },
  pet: { label: 'PET line', assets: ['BLW-P1', 'RIN-P1', 'FIL-P1', 'CAP-P1', 'LAB-P1', 'COD-P1', 'SHR-P1', 'PAL-P1', 'CRB-P1'], distK: 0.75, yaw: -0.3, pitch: 0.6 },
  rgb: { label: 'Glass line', assets: ['BW-R2', 'EBI-R2', 'FIL-R2', 'CRN-R2', 'CRB-R2'], distK: 0.95, yaw: -0.35, pitch: 0.6 },
  can: { label: 'Can line', assets: ['FIL-C3', 'SEA-C3', 'CRB-C3'], distK: 1.2, yaw: -0.4, pitch: 0.6 },
  wh: { label: 'Warehouse', tgt: [90, 0, 2], dist: 75, yaw: -0.75, pitch: 0.55 },
  util: { label: 'Utilities', assets: ['HPC-01', 'HPC-02', 'LPC-01', 'CH-01', 'CH-02', 'ETP-01', 'GRID-01'], distK: 0.9, yaw: -0.35, pitch: 0.6 },
};

const running = (a, V, d) => V.r(a, 'speed', d) > 1000;

const plant = {
  model: 'models/bottling.glb',
  title: '3D twin · Pashamylaram bottling plant · water to warehouse · live',
  note: '3D model of the plant (Blender); values from the line PLCs, the process SCADA, the line cameras, the LIMS and the energy meters. Cutaway (on) lifts the roofs and the walls facing you and opens the machine guards, the bottle washer, the blow moulder oven and the tanks.',
  views, labels, heat, yaw: -0.55, pitch: 0.55, tmax: 150, cutaway: true,
  glows: [], glowSize: 3,
  plumes: [[[48, 36, 8], 2, 1.4], [[7.5, 1, 7], 1.5, 1.2]],
  spinOn: (a, V) => (!a ? true
    : a.startsWith('FIL-') ? running(a, V, 36000)
      : a === 'BLW-P1' ? V.r('BLW-P1', 'rate', 36000) > 1000
        : a === 'CH-02' ? V.r('CH-02', 'sup', 1.0) < 3
          : true),
  tags: { water: 'RO 70 m³/h', syrup: 'Sugar 9.4 t/h · CO₂ 30 t', pet: 'PET 36,000 bph', rgb: 'Glass 30,000 bph', can: 'Cans 36,000 cph', util: 'HP air · glycol · ETP' },
  calls: {
    all: [['FIL-P1', 'under', 'PET underfill rejects'], ['BLW-P1', 'thin', 'Thin-wall rejects'], ['CRB-P1', 'co2', 'CO₂ in drink, PET'], ['BW-R2', 'naoh', 'Washer caustic'], ['HPC-01', 'leak', 'HP air leaks'], ['WTR-01', 'wur', 'Water use ratio']],
    water: [['WTR-01', 'intake', 'Raw water intake'], ['WTR-01', 'wur', 'Water use ratio'], ['MMF-01', 'dp', 'Filter dP'], ['CHL-01', 'cl2_out', 'Chlorine after carbon'], ['RO-01', 'perm', 'RO permeate'], ['RO-01', 'tds', 'Permeate TDS'], ['UV-01', 'int', 'UV intensity']],
    syrup: [['SDT-01', 'brix', 'Simple syrup Brix'], ['SDT-01', 'temp', 'Dissolving'], ['FSP-01', 'temp', 'Pasteuriser hold'], ['SYT-01', 'brix', 'Finished syrup Brix'], ['SYT-01', 'level', 'Syrup tank 1'], ['CO2-01', 'level', 'CO₂ in tank'], ['CO2-01', 'press', 'CO₂ supply']],
    pet: [['BLW-P1', 'pf_t', 'Preform at oven exit'], ['BLW-P1', 'thin', 'Thin-wall rejects'], ['RIN-P1', 'water', 'Rinser water'], ['FIL-P1', 'under', 'Underfill rejects'], ['FIL-P1', 'fill', 'Mean fill'], ['FIL-P1', 'oee', 'Line OEE'], ['CRB-P1', 'co2', 'CO₂ in drink'], ['CRB-P1', 'temp', 'Product at carbonator']],
    rgb: [['BW-R2', 'naoh', 'Washer caustic'], ['BW-R2', 'temp', 'Main bath'], ['EBI-R2', 'rej', 'EBI rejects'], ['FIL-R2', 'speed', 'Glass filler'], ['CRN-R2', 'rej', 'Crown rejects'], ['CRB-R2', 'co2', 'CO₂ in drink']],
    can: [['FIL-C3', 'speed', 'Can filler'], ['FIL-C3', 'under', 'Low fill rejects'], ['SEA-C3', 'seam', 'Seam checks in band'], ['SEA-C3', 'rej', 'Can rejects'], ['CRB-C3', 'co2', 'CO₂ in drink'], ['CRB-C3', 'brix', 'Beverage Brix']],
    wh: [['PAL-P1', 'speed', 'Palletiser speed'], ['PAL-P1', 'stops', 'Palletiser stops'], ['SHR-P1', 'rej', 'Shrink wrapper rejects'], ['LAB-P1', 'rej', 'Label rejects'], ['COD-P1', 'rej', 'Code rejects']],
    util: [['HPC-01', 'leak', 'HP air leaks'], ['HPC-01', 'spec', 'HPC-01 specific power'], ['HPC-02', 'kw', 'HPC-02 power'], ['CH-02', 'sup', 'CH-02 glycol supply'], ['CH-01', 'cop', 'CH-01 COP'], ['ETP-01', 'cod', 'Treated COD'], ['GRID-01', 'load', 'Incomer load']],
  },
  info: {
    all: ['Pashamylaram bottling plant · 820 kL a day', 'Borewell water is filtered, dechlorinated, through RO and UV; sugar is dissolved, pasteurised and batched into syrup; the blender-carbonators mix syrup and chilled water with CO₂ for the PET, returnable glass and can lines. Packs go to the warehouse and out on trucks. HP air for the blow moulder, glycol chillers and the ETP serve the plant.',
      [['FIL-P1', 'under', 'PET underfill rejects'], ['FIL-P1', 'oee', 'PET line OEE'], ['CRB-P1', 'co2', 'CO₂ in drink, PET'], ['BW-R2', 'naoh', 'Washer caustic'], ['WTR-01', 'wur', 'Water use ratio'], ['GRID-01', 'load', 'Incomer load']]],
    pet: ['PET line 1 · 36,000 bottles an hour', 'Preforms are heated in the lamp oven and blown in 16 moulds on the wheel, air-conveyed to the rinser and the 80-valve filler, capped, labelled, coded, shrink-wrapped and palletised. Worn tulip seals on valves 23–27 fill short; two failed oven lamps leave thin walls; a warm product from the tripped chiller loses CO₂.',
      [['FIL-P1', 'under', 'Underfill rejects'], ['FIL-P1', 'fill', 'Mean fill'], ['BLW-P1', 'pf_t', 'Preform at oven exit'], ['BLW-P1', 'thin', 'Thin-wall rejects'], ['CRB-P1', 'co2', 'CO₂ in drink'], ['CRB-P1', 'temp', 'Product at carbonator']]],
    rgb: ['Returnable glass line 2 · 30,000 bottles an hour', 'Returned bottles go through the five-bath washer (hot caustic, then rinses), the empty bottle inspector, the 60-valve filler and the crowner. The caustic dosing pump lost prime and the probe is fouled: the bath is at 1.6 % while the screen shows 2.4 %.',
      [['BW-R2', 'naoh', 'Washer caustic'], ['BW-R2', 'temp', 'Main bath'], ['BW-R2', 'steam', 'Washer steam'], ['EBI-R2', 'rej', 'EBI rejects'], ['FIL-R2', 'speed', 'Glass filler'], ['CRB-R2', 'co2', 'CO₂ in drink']]],
    syrup: ['Syrup room and CO₂', 'Sugar from the silo is dissolved at 68 °C to 62.5 °Bx, filtered, flash pasteurised at 85 °C for 30 s and batched with concentrate in the finished syrup tanks. The 30 t CO₂ tank feeds the carbonators through the vaporiser at 7.2 bar.',
      [['SDT-01', 'brix', 'Simple syrup Brix'], ['SDT-01', 'loss', 'Sugar loss'], ['FSP-01', 'temp', 'Pasteuriser hold'], ['SYT-01', 'yield', 'Syrup yield'], ['CO2-01', 'level', 'CO₂ in tank'], ['CO2-01', 'use', 'CO₂ use']]],
    util: ['Air, cooling and ETP', 'Two 40 bar compressors feed the blow moulder; leaks at the blowing valve blocks now take 28 % of their output. Two glycol chillers cool the product; CH-02 tripped when its cooling tower fan was off, so the glycol runs at 4.6 °C. The ETP treats 900 m³ a day.',
      [['HPC-01', 'leak', 'HP air leaks'], ['HPC-01', 'spec', 'Specific power'], ['CH-01', 'sup', 'CH-01 glycol supply'], ['CH-02', 'sup', 'CH-02 glycol supply'], ['ETP-01', 'cod', 'Treated COD'], ['GRID-01', 'pf', 'Power factor']]],
  },
  flows: [['Water', 'water'], ['Sugar', 'sugar'], ['Syrup', 'syrup'], ['CO₂', 'co2'], ['Drink', 'drink'], ['Preforms', 'preform'], ['Bottles and cans', 'bottle'], ['Packs', 'pack'], ['HP air', 'air'], ['Glycol', 'glycol'], ['Cooling water', 'cw'], ['Steam', 'steam'], ['Power', 'power']],
  flowCol: { water: '#5aa9d6', sugar: '#f3efe6', syrup: '#a0521d', co2: '#cfd8dc', drink: '#4a2a1a', preform: '#7fb3a0', bottle: '#bfe3d0', pack: '#c8102e', air: '#a9cbe8', glycol: '#3fa7d6', cw: '#6fb7c9', steam: '#e0643f', cip: '#9b7fd1', power: '#f2c14e' },
  watch: { all: 'PET underfill on valves 23–27, thin walls from the blow moulder oven, flat drink from the tripped chiller CH-02, the bottle washer caustic at 1.6 %, HP air leaks and the rinser water are the open issues: quality and legal fill first (hold the product), then cost.' },
};

export default gltfBoards({ 'twin-site': plant });
