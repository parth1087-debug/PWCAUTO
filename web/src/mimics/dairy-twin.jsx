/* Tapiganga Milk Producers' Co-operative Union, Vyara: the whole dairy as one 3D twin, a real model made in Blender
   (web/scripts/blender/dairy.py) and drawn with three.js (twin-gltf.jsx). Laid out as the milk goes.
   West: the reception dock with six tanker bays, CIP-1 and the two 150 kL raw milk silos. Process hall: three HTST
   pasteurisers (balance tank, plate heat exchanger, holding tube, flow diversion valve, hot water set), two cream
   separators, the homogeniser, pasteurised milk tanks and CIP-2. Packing hall: two pouch machines, UHT with the aseptic
   filler, the curd cup line with its incubation room and CIP-3; then the cold rooms and the dispatch dock. Products hall:
   butter maker, ghee kettles and cheese vats. Powder plant: falling film evaporator and spray dryer. Utilities: the
   ammonia engine room with three compressors and evaporative condensers, ice bank tank, FBC boiler, ETP and the 66 kV
   incomer. The milk routes and BMCs are off site.
   Cutaway (on) lifts the roofs and the walls facing you and opens the silos, tanks, kettles, vats, evaporator and the
   dryer chamber; separator bowls, the atomiser and the condenser fans turn. */
import { gltfBoards } from './twin-gltf.jsx';

const r = (a, t, d) => V => V.r(a, t, d);

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  chill: () => 4, silo: (V, a) => V.r(a, 'temp', 3.8), milk: () => 4, cip: (V, a) => V.r(a, 'ret', 86),
  past: (V, a) => V.r(a, 'temp', 78), hw: (V, a) => V.r(a, 'hw', 81), uht: r('UHT-1', 'temp', 140), curd: () => 42, cold: (V, a) => V.r(a, 'temp', 4),
  cream: () => 10, ghee: r('GHE-1', 'temp', 114), steamj: () => 150, cheese: () => 32, ffe: () => 68, steam: () => 184,
  inlet: r('SPD-1', 'inlet', 190), outlet: r('SPD-1', 'outlet', 88), dryer: V => (V.r('SPD-1', 'inlet', 190) + V.r('SPD-1', 'outlet', 88)) / 2,
  disc: (V, a) => 40 + V.r(a, 'disc', 12.8) * 3, ibt: r('IBT-1', 'chw', 1.5), casing: () => 60, bed: () => 850, flue: () => 160,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-58, -6, 8.6], 'Reception dock', 'RMRD-01'], [[-43, -26, 4.6], 'CIP-1', 'CIP-1', 1], [[-38, 4, 13.2], 'Silo 1', 'RMS-01'], [[-38, 11, 13.2], 'Silo 2', 'RMS-02'],
  [[-30, -9.5, 4.6], 'PAST-1', 'PAST-1'], [[-21, -9.5, 4.6], 'PAST-2', 'PAST-2'], [[-12, -9.5, 4.6], 'PAST-3', 'PAST-3'], [[-21, -11.5, 2.2], 'Holding tube · FDV', 'PAST-2', 1, 1],
  [[-29, 0, 4.6], 'SEP-1', 'SEP-1', 1], [[-21, 0, 4.6], 'SEP-2', 'SEP-2', 1], [[-12.5, 0, 3.6], 'Homogeniser', 'HOM-1', 1], [[-3.5, 6.5, 4.4], 'CIP-2', 'CIP-2', 1],
  [[15, -4, 5.6], 'PKG-1', 'PKG-1'], [[20, -4, 5.6], 'PKG-2', 'PKG-2'], [[31, -4, 4.2], 'UHT and aseptic', 'UHT-1'], [[21, 5, 4.4], 'Curd line', 'CRD-1', 1], [[35.5, 5, 4.2], 'CIP-3', 'CIP-3'],
  [[50.7, -6, 8.4], 'Cold room 1', 'CS-1'], [[63.7, -6, 8.4], 'Cold room 2', 'CS-2'], [[57, -22, 5.8], 'Dispatch', 'DSP-1'],
  [[20, 15.5, 4.4], 'Butter maker', 'BUT-1'], [[16.6, 21, 5.4], 'Ghee kettles', 'GHE-1'], [[36, 16, 4.6], 'Cheese vats', 'CHZ-1', 1],
  [[-23, 31.5, 18], 'Evaporator', 'FFE-1'], [[2, 34, 25], 'Spray dryer', 'SPD-1'], [[2, 34, 10], 'Spray and powder', 'SPD-1', 1, 1],
  [[53, 15, 4.4], 'NH3-1', 'NH3-1', 1], [[53, 19.5, 4.4], 'NH3-2', 'NH3-2'], [[53, 24, 4.4], 'NH3-3', 'NH3-3', 1], [[68, 19.5, 6.4], 'Evaporative condensers', 'NH3-2', 1],
  [[57, 34, 4], 'Ice bank tank', 'IBT-1'], [[78, 20, 13], 'Boiler', 'BLR-1'], [[84, 46, 6], 'ETP', 'ETP-1'], [[92, 24, 10], '66 kV incomer', 'GRID-01'],
];

const views = {
  all: { label: 'Plant', tgt: [10, 10, 2], distK: 0.82, pitch: 0.52 },
  recv: { label: 'Reception', assets: ['RMRD-01', 'RMS-01', 'RMS-02', 'CIP-1'], distK: 1.05, yaw: -0.5, pitch: 0.45 },
  proc: { label: 'Process', assets: ['PAST-1', 'PAST-2', 'PAST-3', 'SEP-1', 'SEP-2', 'HOM-1', 'CIP-2'], distK: 1.0, yaw: -0.35, pitch: 0.55 },
  pack: { label: 'Packing', assets: ['PKG-1', 'PKG-2', 'UHT-1', 'CRD-1', 'CIP-3', 'CS-1', 'CS-2', 'DSP-1'], distK: 0.95, yaw: -0.4, pitch: 0.55 },
  prod: { label: 'Products', assets: ['BUT-1', 'GHE-1', 'CHZ-1'], distK: 1.2, yaw: -0.45, pitch: 0.55 },
  powder: { label: 'Powder', assets: ['FFE-1', 'SPD-1'], distK: 1.05, yaw: -0.8, pitch: 0.35 },
  util: { label: 'Utilities', assets: ['NH3-1', 'NH3-2', 'NH3-3', 'IBT-1', 'BLR-1', 'ETP-1', 'GRID-01'], distK: 0.95, yaw: -0.5, pitch: 0.55 },
};

const plant = {
  model: 'models/dairy.glb',
  title: '3D twin · Vyara dairy · reception to products · live',
  note: '3D model of the dairy (Blender); values from the process SCADA, the packing PLCs, the ammonia plant controller, the LIMS and the energy meters. Cutaway (on) lifts the roofs and the walls facing you and opens the silos, tanks, kettles, vats, evaporator and the dryer chamber.',
  views, labels, heat, yaw: -0.5, pitch: 0.52, tmax: 300, cutaway: true,
  glows: [[78, 20, 1.8]], glowSize: 4,
  plumes: [[[83, 29, 30.5], 2, 1.4], [[68, 13, 4.6], 2, 1.6], [[68, 19.5, 4.6], 2, 1.6], [[68, 26, 4.6], 2, 1.6], [[14.5, 42, 26.5], 2, 1.2]],
  spinOn: (a, V) => (a && a.startsWith('SEP-') ? V.r(a, 'flow', 30) > 2 : a && a.startsWith('NH3-') ? V.r(a, 'kw', 330) > 20 : a === 'SPD-1' ? V.r('SPD-1', 'rate', 2650) > 100 : true),
  tags: { recv: '6 tanker bays · 2 × 150 kL silos', proc: '3 HTST × 30 kL/h', pack: 'Pouch, UHT, curd · cold rooms', prod: 'Butter, ghee, cheese', powder: 'FFE 22 t/h · dryer 3 t/h', util: 'NH₃ 3 × 450 TR · boiler 12 t/h' },
  calls: {
    all: [['PAST-2', 'fdv', 'PAST-2 diversions'], ['CIP-3', 'ret', 'CIP-3 final rinse return'], ['SPD-1', 'moist', 'Powder moisture'], ['NH3-2', 'kwtr', 'NH3-2 kW/TR'], ['CS-2', 'temp', 'Cold room 2'], ['GHE-1', 'residue', 'Ghee residue']],
    recv: [['RMRD-01', 'rate', 'Milk received'], ['RMRD-01', 'fat', 'Fat'], ['RMRD-01', 'snf', 'SNF'], ['RMRD-01', 'tankers', 'Tankers waiting'], ['RMS-01', 'level', 'Silo 1 level'], ['RMS-02', 'temp', 'Silo 2 temperature']],
    proc: [['PAST-2', 'temp', 'PAST-2 holding tube'], ['PAST-2', 'fdv', 'PAST-2 diversions'], ['PAST-2', 'hw', 'PAST-2 hot water'], ['PAST-1', 'temp', 'PAST-1 holding tube'], ['SEP-1', 'skim', 'Fat in skim'], ['HOM-1', 'p1', 'Homogeniser pressure'], ['CIP-2', 'ret', 'CIP-2 return']],
    pack: [['PKG-1', 'ppm', 'PKG-1 pouches/min'], ['PKG-1', 'leak', 'PKG-1 leaks'], ['UHT-1', 'temp', 'UHT holding'], ['CIP-3', 'ret', 'CIP-3 return'], ['CS-1', 'temp', 'Cold room 1'], ['CS-2', 'temp', 'Cold room 2'], ['DSP-1', 'load_temp', 'Milk at loading']],
    prod: [['BUT-1', 'moist', 'Butter moisture'], ['GHE-1', 'temp', 'Ghee end temperature'], ['GHE-1', 'residue', 'Ghee residue'], ['GHE-1', 'yield', 'Ghee yield'], ['CHZ-1', 'yield', 'Cheese yield'], ['CRD-1', 'ph', 'Curd pH']],
    powder: [['FFE-1', 'ts', 'Concentrate solids'], ['FFE-1', 'steam', 'TVR steam'], ['SPD-1', 'inlet', 'Inlet air'], ['SPD-1', 'outlet', 'Outlet air'], ['SPD-1', 'moist', 'Powder moisture'], ['SPD-1', 'rate', 'Powder output']],
    util: [['NH3-2', 'kwtr', 'NH3-2 kW/TR'], ['NH3-2', 'disc', 'NH3-2 discharge'], ['IBT-1', 'chw', 'Chilled water'], ['BLR-1', 'steam', 'Steam'], ['ETP-1', 'cod', 'Treated COD'], ['GRID-01', 'load', 'Incomer load']],
  },
  info: {
    all: ['Vyara dairy · 10 lakh litres a day', 'Tankers from the BMC routes unload at the dock; milk is chilled into the silos, pasteurised, separated and standardised, then packed as pouch, UHT and curd, or made into butter, ghee, cheese and skim milk powder. Ammonia refrigeration, the ice bank, the boiler and the ETP serve the plant.',
      [['RMRD-01', 'rate', 'Milk received'], ['PAST-2', 'fdv', 'PAST-2 diversions'], ['CIP-3', 'ret', 'CIP-3 return'], ['SPD-1', 'moist', 'Powder moisture'], ['NH3-2', 'kwtr', 'NH3-2 kW/TR'], ['GHE-1', 'yield', 'Ghee yield']]],
    proc: ['Pasteurisation · 3 × 30 kL/h', 'Milk from the balance tank goes through the regeneration, heating and cooling sections of the plate heat exchanger; the holding tube keeps it at 78 °C for 16 s and the flow diversion valve sends it back if it falls below 75 °C. The PAST-2 hot water steam valve hunts: the holding tube dips and the FDV diverts.',
      [['PAST-2', 'temp', 'PAST-2 holding tube'], ['PAST-2', 'hold', 'PAST-2 holding time'], ['PAST-2', 'fdv', 'PAST-2 diversions'], ['PAST-2', 'regen', 'PAST-2 regeneration'], ['SEP-1', 'skim', 'Fat in skim'], ['HOM-1', 'p1', 'Homogeniser pressure']]],
    pack: ['Packing, cold rooms and dispatch', 'Pouch machines form, fill and seal 500 mL and 1 L pouches; UHT milk goes to the aseptic filler; curd cups incubate and chill. CIP-3 cleans the pouch fillers and the curd line: a final rinse returning at 71 °C means the lines are not sanitised.',
      [['PKG-1', 'leak', 'PKG-1 leaks'], ['PKG-2', 'ppm', 'PKG-2 pouches/min'], ['CIP-3', 'ret', 'CIP-3 return'], ['CIP-3', 'time', 'CIP-3 cycle'], ['CS-2', 'temp', 'Cold room 2'], ['DSP-1', 'late', 'Routes late']]],
    powder: ['Powder plant · FFE and spray dryer', 'Skim milk is concentrated to 48 % solids in the falling film evaporator with the TVR, then atomised into hot air at 190 °C in the dryer chamber; the fluid bed, cyclones and bag filter take the powder. Thin concentrate and an outlet temperature on manual leave the powder wet.',
      [['FFE-1', 'ts', 'Concentrate solids'], ['FFE-1', 'evap', 'Water evaporated'], ['SPD-1', 'inlet', 'Inlet air'], ['SPD-1', 'outlet', 'Outlet air'], ['SPD-1', 'moist', 'Powder moisture'], ['SPD-1', 'rate', 'Powder output']]],
    util: ['Refrigeration and utilities', 'Three 450 TR ammonia screw compressors reject heat in the evaporative condensers and build ice in the ice bank tank for 1.5 °C chilled water. A fouled condenser 2 holds air: NH3-2 discharge pressure and kW/TR rise and cold room 2 warms.',
      [['NH3-1', 'kwtr', 'NH3-1 kW/TR'], ['NH3-2', 'kwtr', 'NH3-2 kW/TR'], ['NH3-2', 'disc', 'NH3-2 discharge'], ['IBT-1', 'ice', 'Ice thickness'], ['BLR-1', 'eff', 'Boiler efficiency'], ['ETP-1', 'cod', 'Treated COD']]],
  },
  flows: [['Milk', 'milk'], ['Cream', 'cream'], ['Concentrate', 'conc'], ['Steam', 'steam'], ['Vapour', 'vapour'], ['Hot air', 'hotair'], ['Chilled water', 'chw'], ['Ammonia', 'nh3'], ['CIP', 'cip'], ['Effluent', 'effluent'], ['Power', 'power']],
  flowCol: { milk: '#f4f1e8', cream: '#efd98f', conc: '#e2cf9e', steam: '#e0643f', vapour: '#e8a06a', hotair: '#e59a6c', air: '#a9cbe8', chw: '#3fa7d6', nh3: '#7fae3c', cip: '#9b7fd1', effluent: '#7d9a6a', pouch: '#dfe6ee', pack: '#dfe6ee', fuel: '#8a6a45', power: '#f2c14e' },
  watch: { all: 'PAST-2 diversions, CIP-3 rinsing at 71 °C, wet powder, the fouled ammonia condenser 2 and short ghee boiling are the open issues: food safety first (hold the product from the pouch and curd lines), then energy and yield.' },
};

export default gltfBoards({ 'twin-site': plant });
