/* Krishnamai Sugars & Bioenergy, Kurundwad: the whole integrated complex as one 3D twin, a real model made in Blender
   (web/scripts/blender/sugar.py) and drawn with three.js (twin-gltf.jsx). Laid out as the cane goes.
   South row: cane yard with weighbridges and two unloaders, feeder table and cane carrier, shredder and fibrizer, the
   six-mill tandem, the boiling house (juice heaters, sulphitation, clarifier, quintuple evaporator, continuous pans,
   crystalliser, centrifugals) and the sugar house (dryer and bagging). North row: two bagasse boilers with air heaters,
   ESPs and the stack, the 30 MW turbine hall and cooling tower, the 132 kV export bay. East: molasses tank, four
   fermenters, distillation and molecular sieve, the spent wash MEE and the incineration boiler (ZLD).
   Cutaway (on) lifts the hall roofs and the walls facing you and opens the vessels: juice and syrup in the evaporator
   bodies with the calandria tubes, massecuite in the pans and crystalliser, the wash in the fermenters, the boiler
   furnaces with the grate, water walls and superheater; shredder rotor, centrifugals and turbine rotor turn. */
import { gltfBoards } from './twin-gltf.jsx';

const r = (a, t, d) => V => V.r(a, t, d);

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  clar: r('CLR-01', 'temp', 103), exh: () => 128, e1: () => 115, e2: () => 106, e3: () => 96, e4: () => 82, e5: () => 64,
  pan: () => 68, cryst: r('CRY-B', 'temp', 42), dryer: r('DRY-01', 'air', 85),
  fur: (V, a) => 700 + V.r(a, 'steam', 112) * 1.6, grate: (V, a) => 560 + V.r(a, 'steam', 112), ww: () => 320, sh: () => 470,
  casing: () => 55, drum: () => 318, flue: (V, a) => V.r(a, 'fg', 162), esp: (V, a) => V.r(a, 'fg', 162) - 8, stack: V => (V.r('BLR-01', 'fg', 162) + V.r('BLR-02', 'fg', 162)) / 2 - 15,
  steam: () => 515, tg: () => 330, cond: V => 30 + V.r('TG-01', 'vac', 12) * 1.6, tower: () => 36, cw: () => 31, cwr: () => 40,
  mol: r('MOL-01', 'temp', 38), ferm: (V, a) => V.r(a, 'temp', 32.5), col: () => 88, steam_dist: () => 140, dehyd: () => 120,
  mee: () => 82, ib: V => 640 + V.r('IB-01', 'steam', 42) * 3,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-104, -10, 19], 'Cane yard · unloaders', 'YARD-01'], [[-118, -30, 4.6], 'Weighbridges', 'YARD-01', 1], [[-80, 0, 4.6], 'Cane carrier', 'CC-01', 1], [[-96, -3, 4.2], 'Feeder table', 'CC-01', 1],
  [[-66, 0, 8.8], 'Shredder', 'SHR-01'], [[-58.5, 0, 10.8], 'Fibrizer', 'FIB-01'],
  [[-44, 0, 11.2], 'Mill 1', 'MILL-1', 1], [[-36.4, 0, 11.2], 'Mill 2', 'MILL-2', 1], [[-28.8, 0, 11.2], 'Mill 3', 'MILL-3', 1], [[-21.2, 0, 11.2], 'Mill 4', 'MILL-4'],
  [[-13.6, 0, 11.2], 'Mill 5', 'MILL-5', 1], [[-6, 0, 11.2], 'Mill 6', 'MILL-6', 1], [[-25, 6.5, 4.2], 'Mixed juice', 'MT-01', 1], [[-24, 0, 17.6], 'Mill house', 'MT-01'],
  [[12.5, -2.5, 8.6], 'Clarifier', 'CLR-01', 1], [[10.5, -12.2, 10.4], 'Juice heaters', 'CLR-01', 1], [[37, -9.3, 15.6], 'Evaporator set', 'EVAP-01'], [[24, -9.3, 13.6], 'Body 1', 'EVAP-01', 1, 1],
  [[16.5, 9, 14.6], 'Pan A', 'PAN-A'], [[34.5, 9, 14.6], 'Pan B', 'PAN-B'], [[53, 8.5, 15.4], 'Crystalliser', 'CRY-B'], [[17, 3, 7.6], 'A centrifugals', 'CEN-A', 1], [[34, 3, 7.0], 'B centrifugals', 'CEN-B', 1],
  [[72, -3, 6.2], 'Sugar dryer', 'DRY-01'], [[84, 4, 12.6], 'Bagging', 'BAG-01'],
  [[-42, 38.5, 33], 'Boiler 1', 'BLR-01'], [[-18, 38.5, 33], 'Boiler 2', 'BLR-02'], [[-18, 38.5, 4], 'Grate · flame', 'BLR-02', 1, 1], [[-18, 57, 15.6], 'ESP', 'BLR-02', 1], [[-30, 68, 64], 'Stack', 'BLR-01', 1],
  [[18, 37, 17.6], 'Turbine hall · 30 MW', 'TG-01'], [[44, 58, 10.6], 'Cooling tower', 'TG-01', 1], [[60, 30, 12], '132 kV export bay', 'GRID-01'],
  [[110, 3, 15.6], 'Molasses tank', 'MOL-01'], [[76, 30, 13.4], 'FER-1', 'FER-1'], [[87, 30, 13.4], 'FER-2', 'FER-2'], [[98, 30, 13.4], 'FER-3', 'FER-3'], [[109, 30, 13.4], 'FER-4', 'FER-4'],
  [[88, 50, 33], 'Distillation', 'DIST-01'], [[106, 51.5, 10.4], 'Mol sieve', 'DEH-01'], [[79, 67, 17], 'Spent wash MEE', 'MEE-01'], [[106, 66, 24.6], 'Incineration boiler', 'IB-01'],
];

const views = {
  all: { label: 'Site', tgt: [-14, 14, 4], distK: 0.86, pitch: 0.5 },
  cane: { label: 'Cane', assets: ['YARD-01', 'CC-01', 'SHR-01', 'FIB-01'], distK: 0.95, yaw: -0.55, pitch: 0.45 },
  mill: { label: 'Mills', assets: ['MILL-1', 'MILL-2', 'MILL-3', 'MILL-4', 'MILL-5', 'MILL-6', 'MT-01'], distK: 1.0, yaw: -0.35, pitch: 0.42 },
  boil: { label: 'Boiling', assets: ['CLR-01', 'EVAP-01', 'PAN-A', 'PAN-B', 'CRY-B', 'CEN-A', 'CEN-B'], distK: 1.0, yaw: -0.3, pitch: 0.48 },
  sugarh: { label: 'Sugar', assets: ['DRY-01', 'BAG-01'], distK: 1.3, yaw: -0.55, pitch: 0.45 },
  cogen: { label: 'Cogen', assets: ['BLR-01', 'BLR-02', 'TG-01', 'GRID-01'], distK: 0.95, yaw: -0.75, pitch: 0.42 },
  dist: { label: 'Distillery', assets: ['MOL-01', 'FER-1', 'FER-2', 'FER-3', 'FER-4', 'DIST-01', 'DEH-01'], distK: 0.95, yaw: -0.4, pitch: 0.48 },
  zld: { label: 'ZLD', assets: ['MEE-01', 'IB-01'], distK: 1.2, yaw: 2.6, pitch: 0.42 },
};

const site = {
  model: 'models/sugar.glb',
  title: '3D twin · Kurundwad complex · cane to sugar, power and ethanol · live',
  note: '3D model of the complex (Blender); values from the mill, cogen and distillery DCS, the PLCs, the LIMS and the ABT meter. Cutaway (on) lifts the hall roofs and the walls facing you and opens the evaporators, pans, crystalliser, fermenters and boiler furnaces.',
  views, labels, heat, yaw: -0.5, pitch: 0.5, tmax: 1000, cutaway: true,
  glows: [[-42, 38.5, 3.5], [-18, 38.5, 3.5], [106, 66, 3]], glowSize: 8,
  plumes: [[[-30, 68, 63], 4, 3.2], [[98, 83.5, 46], 2, 2], [[36, 58, 10.4], 2, 2.4], [[44, 58, 10.4], 2, 2.4], [[52, 58, 10.4], 2, 2.4]],
  spinOn: (a, V) => (a === 'SHR-01' || a === 'FIB-01' ? V.r(a, 'kw', 2450) > 100 : a && a.startsWith('MILL-') ? V.r(a, 'load', 78) > 5 : a === 'TG-01' ? V.r('TG-01', 'mw', 28.6) > 1 : true),
  tags: { cane: '10,000 TCD · 4 weighbridges, 2 unloaders', mill: '6 mills · 42 × 84 inch', boil: 'Clarification, evaporation, pans', sugarh: 'Dryer and 50 kg bagging', cogen: '2 × 125 t/h · 30 MW TG', dist: '120 KLPD on B-heavy', zld: 'MEE and incineration boiler' },
  calls: {
    all: [['MT-01', 'pol_bag', 'Pol in bagasse'], ['MILL-4', 'wear', 'Mill 4 groove wear'], ['EVAP-01', 'steam_cane', 'Steam % cane'], ['FER-3', 'alc', 'FER-3 alcohol'], ['BLR-02', 'eff', 'Boiler 2 efficiency'], ['GRID-01', 'export', 'Export to MSEDCL']],
    cane: [['YARD-01', 'arrivals', 'Cane arrivals'], ['YARD-01', 'queue', 'Vehicles waiting'], ['YARD-01', 'age', 'Cane age'], ['CC-01', 'rate', 'Crush rate'], ['SHR-01', 'kw', 'Shredder power'], ['FIB-01', 'pi', 'Preparatory index']],
    mill: [['MILL-4', 'wear', 'Mill 4 groove wear'], ['MILL-4', 'load', 'Mill 4 load'], ['MILL-4', 'float', 'Mill 4 lift'], ['MT-01', 'imb', 'Imbibition'], ['MT-01', 'pol_bag', 'Pol in bagasse'], ['MT-01', 'rme', 'Reduced mill extraction'], ['MT-01', 'moist', 'Bagasse moisture']],
    boil: [['CLR-01', 'temp', 'Juice to clarifier'], ['EVAP-01', 'htc', 'Body 1 heat transfer'], ['EVAP-01', 'exh', 'Exhaust steam'], ['EVAP-01', 'brix', 'Syrup brix'], ['PAN-A', 'vac', 'Pan A vacuum'], ['CRY-B', 'temp', 'Crystalliser exit'], ['CEN-A', 'colour', 'Sugar colour']],
    sugarh: [['DRY-01', 'moist', 'Sugar moisture'], ['DRY-01', 'air', 'Hot air'], ['DRY-01', 'rate', 'Sugar to bagging'], ['BAG-01', 'bags', 'Bags per hour'], ['BAG-01', 'wt', 'Bag weight'], ['BAG-01', 'reject', 'Bags rejected']],
    cogen: [['BLR-01', 'steam', 'Boiler 1 steam'], ['BLR-02', 'steam', 'Boiler 2 steam'], ['BLR-02', 'fg', 'Boiler 2 flue gas'], ['BLR-02', 'o2', 'Boiler 2 O₂ at ID fan'], ['TG-01', 'mw', 'Generation'], ['TG-01', 'extr', 'Process extraction'], ['GRID-01', 'export', 'Export']],
    dist: [['MOL-01', 'stock', 'Molasses stock'], ['FER-3', 'alc', 'FER-3 alcohol'], ['FER-3', 'temp', 'FER-3 temperature'], ['FER-3', 'va', 'FER-3 acidity'], ['FER-1', 'alc', 'FER-1 alcohol'], ['DIST-01', 'prod', 'Spirit production'], ['DEH-01', 'purity', 'Ethanol purity']],
    zld: [['MEE-01', 'feed', 'Spent wash feed'], ['MEE-01', 'solids', 'Concentrate solids'], ['MEE-01', 'econ', 'Steam economy'], ['IB-01', 'csw', 'Concentrate fired'], ['IB-01', 'stock', 'Buffer tank'], ['IB-01', 'pm', 'Stack particulate']],
  },
  info: {
    all: ['Kurundwad integrated complex', 'Cane crosses the weighbridges, the unloaders put it on the feeder table and the carrier takes it through the shredder and fibrizer to six mills. Juice is heated, sulphited, clarified, evaporated and boiled to sugar; bagasse fires the boilers for steam and 30 MW; B-heavy molasses goes to the distillery and the spent wash to the MEE and the incineration boiler.',
      [['CC-01', 'rate', 'Crush rate'], ['MT-01', 'rme', 'Reduced mill extraction'], ['EVAP-01', 'steam_cane', 'Steam % cane'], ['GRID-01', 'export', 'Export'], ['DIST-01', 'prod', 'Spirit production'], ['IB-01', 'stock', 'Spent wash buffer']]],
    mill: ['Mill house · 6 mills, 42 × 84 inch', 'Each mill squeezes the bagasse between the top roller and the feed and discharge rollers; the pressure feeder and Donnelly chute keep the blanket fed. Hot water goes on the last mill and juice is pumped back mill by mill (compound imbibition). Worn grooves on mill 4 lose grip: pol and moisture in bagasse rise.',
      [['MILL-4', 'wear', 'Mill 4 groove wear'], ['MILL-4', 'load', 'Mill 4 load'], ['MILL-4', 'float', 'Mill 4 top roller lift'], ['MT-01', 'imb', 'Imbibition'], ['MT-01', 'pol_bag', 'Pol in bagasse'], ['MT-01', 'moist', 'Bagasse moisture']]],
    boil: ['Boiling house', 'Mixed juice is heated, sulphited and settled in the clarifier; five evaporator bodies take it to syrup with exhaust steam into body 1 and each body\'s vapour heating the next. Continuous pans boil A and B massecuite, the crystalliser cools B, and the centrifugals spin the sugar off the molasses. Scale on bodies 1 and 2 shows as low heat transfer and high steam % cane.',
      [['EVAP-01', 'htc', 'Body 1 heat transfer'], ['EVAP-01', 'exh', 'Exhaust steam to body 1'], ['EVAP-01', 'brix', 'Syrup brix'], ['EVAP-01', 'steam_cane', 'Steam % cane'], ['PAN-A', 'brix', 'Pan A massecuite brix'], ['CEN-B', 'purity', 'B-heavy purity']]],
    cogen: ['Cogeneration · 2 × 125 t/h, 30 MW', 'Bagasse from the mills fires two travelling grate boilers at 105 bar. Steam drives the 30 MW extraction-condensing turbine; the extraction goes to the boiling house as exhaust steam and the rest condenses on the cooling tower water. Export goes out through the 132 kV MSEDCL bay on the ABT meter.',
      [['BLR-02', 'eff', 'Boiler 2 efficiency'], ['BLR-02', 'fg', 'Boiler 2 flue gas'], ['BLR-02', 'o2', 'Boiler 2 O₂'], ['TG-01', 'mw', 'Generation'], ['GRID-01', 'export', 'Export'], ['GRID-01', 'aux', 'Auxiliary load']]],
    dist: ['Distillery · 120 KLPD', 'B-heavy molasses from the tank is diluted and fed to four continuous fermenters; plate coolers hold the wash at 32–33 °C. The wash goes to the multi-pressure columns for rectified spirit and ENA, and the molecular sieve dries it to fuel ethanol.',
      [['FER-3', 'alc', 'FER-3 alcohol'], ['FER-3', 'temp', 'FER-3 temperature'], ['FER-3', 'va', 'FER-3 volatile acidity'], ['FER-3', 'bact', 'FER-3 bacteria'], ['DIST-01', 'prod', 'Spirit production'], ['DEH-01', 'flow', 'Fuel ethanol']]],
  },
  flows: [['Cane', 'cane'], ['Bagasse', 'bagasse'], ['Juice', 'juice'], ['Syrup', 'syrup'], ['Massecuite', 'mass'], ['Steam', 'steam'], ['Vapour', 'vapour'], ['Molasses', 'molasses'], ['Wash', 'wash'], ['Spirit', 'spirit'], ['Spent wash', 'spentwash'], ['Water', 'water'], ['Flue gas', 'gas'], ['Power', 'power']],
  flowCol: { cane: '#6f8a3a', bagasse: '#d2b36d', juice: '#d4a24a', syrup: '#a5672a', mass: '#7a4f25', sugar: '#f3efe2', bags: '#e7dcc0', steam: '#e0643f', vapour: '#e8a06a', molasses: '#4a2c16', wash: '#c9a560', co2: '#c8d2dc', spirit: '#7fb6d9', spentwash: '#5a3c25', water: '#3f93d6', air: '#a9cbe8', gas: '#8e969e', power: '#f2c14e' },
  watch: { all: 'Mill 4 grooves at 5.2 mm cost pol in bagasse and wet bagasse; scale on evaporator bodies 1 and 2 raises steam % cane; boiler 2 air heater leaks and fermenter 3 contamination complete the picture. Together they take about 3.1 MW from export against the PPA.' },
};

export default gltfBoards({ 'twin-site': site });
