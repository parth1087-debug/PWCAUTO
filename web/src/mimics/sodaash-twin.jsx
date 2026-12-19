/* Jafrabad soda ash works (Sagarkhar Alkalis; fictional): the Solvay plant as one 3D twin, a real model made in Blender
   (web/scripts/blender/sodaash.py) and drawn with three.js (twin-gltf.jsx).
   Brine purification in the north-west; the limestone yard, four shaft lime kilns with skip hoists and the slaker;
   the CO₂ compressor house, two ammonia absorbers and eight carbonation towers; the vacuum filter house, three steam
   calciners, the densification building and the light and dense ash silos over the truck road; three distillers
   with their prelimers; the distiller waste ponds and the outfall to the sea; and the utilities: two coal-fired
   boilers, the back-pressure turbine, three cooling towers and the 132 kV incomer.
   Cutaway opens the kiln shells (lime, burning zone, stone), the columns (trays, cooling tubes; scale on tower 4),
   the tanks, the calciner drums (steam tubes), the buildings, the silos and the boiler casings. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  kshell: (V, a) => Math.round(V.r(a, 'top_t', 138) * 0.6), kgas: (V, a) => V.r(a, 'top_t', 138), burn: () => 1150, comp: () => 95,
  abs: (V, a) => V.r(a, 'temp', 42), tower: (V, a) => V.r(a, 'out_t', 29), calc: (V, a) => V.r(a, 'out_t', 182), steam: () => 230, hp: () => 480,
  hyd: (V, a) => V.r(a, 'hyd_t', 98), fbd: () => 140, pre: () => 102, dist: (V, a) => V.r(a, 'top_t', 88), furnace: () => 1150, wall: () => 420,
  drum: () => 300, turbine: () => 400, gen: () => 70, motor: () => 62, xfmr: () => 62,
};

const KILNS = [['LK-01', -104], ['LK-02', -90], ['LK-03', -76], ['LK-04', -62]];
const CAR_X = [0, 6.5, 13, 19.5, 26, 32.5, 39, 45.5];
const CAL_Y = [8, 16, 24];
const DS_X = [60, 70, 80];
const CTW = [['CTW-01', -70], ['CTW-02', -24], ['CTW-03', 22]];

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-108, 50, 7], 'Brine purification', 'BP-01'], [[-74, 50, 13], 'Purified brine tank', 'BP-01', 1],
  ...KILNS.map(([a, x], i) => [[x, 8, 41], `Lime kiln ${i + 1}`, a]), [[-90, 8, 16], 'Burning zone', 'LK-02', 1, 1],
  [[-86, -28, 5], 'Limestone · lot Q-2611', 'LK-02', 1], [[-37, -6, 5], 'Slaker', 'SL-01'], [[-30, -14, 7.5], 'Milk of lime', 'SL-01', 1],
  [[-35, 28, 10.5], 'CO₂ compressors', 'CC-01'], ...['CC-01', 'CC-02', 'CC-03'].map((a, i) => [[-38, 24 + i * 4.8, 4.6], a, a, 1, 1]),
  [[-18, 50, 30], 'Absorber 1', 'ABS-01'], [[-10, 50, 30], 'Absorber 2', 'ABS-02', 1],
  ...CAR_X.map((x, i) => [[x, 50, 34], i === 7 ? 'Tower 8 · washing' : `Tower ${i + 1}`, `CAR-0${i + 1}`, i === 3 || i === 7 ? 0 : 1]),
  [[19.5, 50, 8], 'Cooling tubes · scale', 'CAR-04', 1, 1],
  [[24, 26, 13], 'Vacuum filters', 'VF-01'], ...[0, 1, 2, 3].map(i => [[5 + i * 12.5, 26, 5.6], `VF-0${i + 1}`, `VF-0${i + 1}`, i === 1 ? 0 : 1, i === 1 ? 0 : 1]),
  ...CAL_Y.map((y, i) => [[70, y, 7.2], `Calciner ${i + 1}`, `CAL-0${i + 1}`, i === 1 ? 0 : 1]),
  [[99, 15, 23.5], 'Densification', 'DN-01'], [[93, 8, 15.6], 'DN-01 hydrator', 'DN-01', 1, 1], [[93, 22, 15.6], 'DN-02 hydrator', 'DN-02', 1, 1],
  [[118, 4, 37], 'Dense ash silo', 'SIL-D'], [[118, 24, 37], 'Light ash silo', 'SIL-L'],
  ...DS_X.map((x, i) => [[x, 56, 41], `Distiller ${i + 1}`, `DS-0${i + 1}`]), [[80, 56, 9], 'Prelimer 3', 'DS-03', 1],
  [[60, -69, 3], 'Settling ponds', 'DW-01'], [[-2, -66, 4], 'Outfall analyser', 'DW-01', 1],
  [[96, 58, 36], 'Boiler 1', 'BLR-01'], [[112, 58, 36], 'Boiler 2', 'BLR-02'], [[104, 76, 67], 'Stack', 'BLR-01', 1],
  [[99, 42, 15], 'Turbine 40 MW', 'STG-01'], [[72, 74, 13], '132 kV', 'GRID-01'],
  ...CTW.map(([a, x0], i) => [[x0 + 20, 71, 13.5], `Cooling tower ${i + 1}`, a]), [[-6.5, 71, 12.2], 'Fan 4 stopped', 'CTW-02', 1],
];

const views = {
  all: { label: 'Soda ash works', distK: 0.85, pitch: 0.6, yaw: -0.3 },
  lime: { label: 'Brine and lime', assets: ['BP-01', 'LK-01', 'LK-02', 'LK-03', 'LK-04', 'SL-01'], distK: 0.9, yaw: -0.4, pitch: 0.5 },
  carb: { label: 'Carbonation', assets: ['ABS-01', 'ABS-02', 'CAR-01', 'CAR-02', 'CAR-03', 'CAR-04', 'CAR-05', 'CAR-06', 'CAR-07', 'CAR-08', 'CC-01', 'CC-02', 'CC-03'], distK: 1.05, yaw: -0.3, pitch: 0.45 },
  fin: { label: 'Filters to silos', assets: ['VF-01', 'VF-02', 'VF-03', 'VF-04', 'CAL-01', 'CAL-02', 'CAL-03', 'DN-01', 'DN-02', 'SIL-L', 'SIL-D'], distK: 0.95, yaw: -0.35, pitch: 0.55 },
  rec: { label: 'Ammonia recovery', assets: ['DS-01', 'DS-02', 'DS-03', 'DW-01'], distK: 0.95, yaw: -0.5, pitch: 0.5 },
  util: { label: 'Utilities', assets: ['BLR-01', 'BLR-02', 'STG-01', 'CTW-01', 'CTW-02', 'CTW-03', 'GRID-01'], distK: 0.9, yaw: -0.25, pitch: 0.5 },
};

const board = {
  model: 'models/sodaash.glb',
  title: '3D twin · Jafrabad soda ash works · live',
  note: '3D model of the works from the plant drawings (Blender); values from the process and utility DCS, the PLCs, analysers, LIMS and CEMS. Cutaway opens the kiln shells, the columns and towers, the tanks, the calciner drums, the buildings, the silos and the boiler casings: lime and burning zone, trays and cooling tubes, steam tubes, hydrators and furnaces.',
  views, labels, heat, yaw: -0.3, pitch: 0.6, tmax: 1200, cutaway: false,
  glows: [...KILNS.map(([, x]) => [x, 8, 16]), [96, 57, 9], [112, 57, 9]], glowSize: 4,
  plumes: [[[104, 76, 67], 3, 2.4], ...CTW.flatMap(([a, x0]) => [1, 3, 5, 7].filter(k => !(a === 'CTW-02' && k === 3)).map(k => [[x0 + 2.5 + k * 5, 71, 12.8], 2, 1.6]))],
  tags: { lime: 'Brine, kilns, slaker', carb: 'Absorbers · 8 towers', fin: 'Filters, calciners, dense ash', rec: 'Distillers · ponds', util: 'Cogeneration · cooling' },
  calls: {
    all: [['CAR-04', 'dp', 'Tower 4 ΔP'], ['LK-02', 'co2', 'Kiln 2 CO₂'], ['DS-03', 'nh3_waste', 'DS-03 NH₃ in waste'], ['CAL-02', 'steam_sp', 'Calciner 2 steam/t'], ['DN-01', 'bd', 'DN-01 bulk density'], ['CTW-02', 'approach', 'CTW-02 approach']],
    lime: [['LK-02', 'co2', 'Kiln 2 CO₂'], ['LK-02', 'coke', 'Kiln 2 coke rate'], ['LK-02', 'top_t', 'Kiln 2 top gas'], ['LK-02', 'unburnt', 'Kiln 2 unburnt CaCO₃'], ['LK-01', 'co2', 'Kiln 1 CO₂'], ['SL-01', 'cao', 'Active CaO']],
    carb: [['CAR-04', 'dp', 'Tower 4 ΔP'], ['CAR-04', 'out_t', 'Tower 4 outlet'], ['CAR-04', 'util', 'Tower 4 NaCl use'], ['CAR-03', 'dp', 'Tower 3 ΔP'], ['ABS-01', 'nh3', 'Ammoniated brine NH₃'], ['CC-01', 'p_out', 'CO₂ discharge']],
    fin: [['VF-02', 'moist', 'VF-02 cake moisture'], ['VF-02', 'vac', 'VF-02 vacuum'], ['CAL-02', 'steam_sp', 'Calciner 2 steam/t'], ['DN-01', 'bd', 'DN-01 bulk density'], ['DN-01', 'hyd_t', 'DN-01 hydrator'], ['SIL-D', 'level', 'Dense ash silo']],
    rec: [['DS-03', 'nh3_waste', 'DS-03 NH₃ in waste'], ['DS-03', 'ml', 'DS-03 milk of lime'], ['DS-01', 'nh3_waste', 'DS-01 NH₃ in waste'], ['DS-03', 'steam', 'DS-03 steam'], ['DW-01', 'nh3n', 'Outfall NH₄-N'], ['DW-01', 'ph', 'Outfall pH']],
    util: [['CTW-02', 'approach', 'CTW-02 approach'], ['CTW-02', 'cold', 'CTW-02 cold water'], ['BLR-01', 'steam', 'Boiler 1 steam'], ['BLR-02', 'eff', 'Boiler 2 efficiency'], ['STG-01', 'mw', 'Turbine output'], ['GRID-01', 'load', 'Plant load']],
  },
  info: {
    all: ['Jafrabad works · Solvay process', '3,000 t a day of light and dense soda ash. Brine takes up ammonia in the absorbers and CO₂ from the lime kilns in the carbonation towers; the bicarbonate is filtered and calcined to light ash, part is densified to dense ash. The distillers recover the ammonia with milk of lime; the waste settles in the ponds before the outfall.',
      [['CAR-04', 'dp', 'Tower 4 ΔP'], ['LK-02', 'co2', 'Kiln 2 CO₂'], ['DS-03', 'nh3_waste', 'DS-03 NH₃ in waste'], ['DW-01', 'nh3n', 'Outfall NH₄-N'], ['CAL-02', 'steam_sp', 'Calciner 2 steam/t'], ['DN-01', 'bd', 'DN-01 bulk density']]],
    lime: ['Brine and lime', 'Purified brine comes from the salt works. Four 600 t/d shaft kilns burn limestone with coke; the kiln gas goes to the CO₂ compressors and the lime to the slaker. Kiln 2 took most of limestone lot Q-2611 with 17 % fines: CO₂ fell to 34.8 % and coke rose to 99 kg/t lime.',
      [['LK-02', 'co2', 'Kiln 2 CO₂'], ['LK-02', 'coke', 'Kiln 2 coke rate'], ['LK-02', 'top_t', 'Kiln 2 top gas'], ['LK-02', 'unburnt', 'Kiln 2 unburnt CaCO₃'], ['BP-01', 'camg', 'Brine Ca + Mg'], ['SL-01', 'ml', 'Milk of lime made']]],
    carb: ['Absorbers and carbonation towers', 'Ammoniated brine meets compressed CO₂ in eight towers, seven making and one washing. Bicarbonate scale grows on the cooling tubes in the lower section. On tower 4 it grows twice as fast: ΔP is 262 kPa against the 255 limit and the outlet runs at 33.6 °C.',
      [['CAR-04', 'dp', 'Tower 4 ΔP'], ['CAR-04', 'out_t', 'Tower 4 outlet'], ['CAR-04', 'util', 'Tower 4 NaCl use'], ['CAR-08', 'dp', 'Tower 8 ΔP'], ['ABS-01', 'vent', 'Absorber vent NH₃'], ['CC-01', 'kw', 'CC-01 power']]],
    fin: ['Filters, calciners and dense ash', 'Four rotary vacuum filters take the bicarbonate from the slurry; three steam calciners turn the cake into light ash; two monohydrate units make dense ash for glass. The cloth on VF-02 is blinded, so calciner 2 boils off wet cake. A cold steam trap on the DN-01 hydrator lowers the bulk density.',
      [['VF-02', 'moist', 'VF-02 cake moisture'], ['VF-02', 'vac', 'VF-02 vacuum'], ['CAL-02', 'steam_sp', 'Calciner 2 steam/t'], ['DN-01', 'bd', 'DN-01 bulk density'], ['DN-01', 'hyd_t', 'DN-01 hydrator'], ['DN-01', 'fines', 'DN-01 fines']]],
    rec: ['Ammonia recovery and outfall', 'Filter liquor and milk of lime meet in the prelimers; steam strips the ammonia in the distillers back to the absorbers. The milk of lime valve to distiller 3 is choked with grit: ammonia in its waste is 120 mg/L and the outfall is at 52 mg/L against the 50 limit.',
      [['DS-03', 'nh3_waste', 'DS-03 NH₃ in waste'], ['DS-03', 'ml', 'DS-03 milk of lime'], ['DS-02', 'nh3_waste', 'DS-02 NH₃ in waste'], ['DS-03', 'top_t', 'DS-03 top'], ['DW-01', 'nh3n', 'Outfall NH₄-N'], ['DW-01', 'tss', 'Outfall TSS']]],
    util: ['Utilities', 'Two 190 t/h coal-fired boilers feed the 40 MW back-pressure turbine; its exhaust is the LP steam for the distillers. Fan 4 of cooling tower 2 tripped on gearbox vibration 3 days ago: the approach is 7.4 °C and the towers get warmer cooling water.',
      [['CTW-02', 'approach', 'CTW-02 approach'], ['CTW-02', 'cold', 'CTW-02 cold water'], ['CTW-02', 'fan_kw', 'CTW-02 fan power'], ['BLR-01', 'steam', 'Boiler 1 steam'], ['STG-01', 'mw', 'Turbine output'], ['STG-01', 'lp_p', 'LP header']]],
  },
  flows: [['Brine', 'brine'], ['Ammonia', 'nh3'], ['CO₂ gas', 'co2'], ['Slurry and lime', 'slurry'], ['Soda ash', 'ash'], ['Steam', 'steam'], ['Cooling water', 'cw']],
  flowCol: { brine: '#5fa9c2', nh3: '#8a6fc0', co2: '#9aa3ab', slurry: '#d8d2c2', lime: '#e4dfd0', ash: '#f2f0ea', steam: '#e0643f', cw: '#2f7fd6', liquor: '#7fa89c', waste: '#b5ab95', flue: '#a08c7a' },
  watch: { all: 'Tower 4 needs an early wash: scale on its cooling tubes. Kiln 2 burns badly on fine limestone. Distiller 3 puts the outfall over the 50 mg/L ammoniacal nitrogen limit. Wet cake from VF-02 costs calciner 2 steam.' },
};

export default gltfBoards({ 'twin-site': board });
