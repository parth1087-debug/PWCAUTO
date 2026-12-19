/* Potato chips plant: one 3D twin, a real model made in Blender (web/scripts/blender/chips.py) and drawn with three.js
   (twin-gltf.jsx). Potatoes come from the two cold stores to the intake (destoner, washer, optical sorter), then each
   line peels, slices, fries in the continuous fryer heated by its thermic fluid heater, is checked by inline NIR and
   the colour camera with air-jet sorter, seasoned in the tumble drum and packed by three VFFS packers under nitrogen
   past the checkweigher. The fryer oil colours by temperature in thermal. */
import { gltfBoards } from './twin-gltf.jsx';

const flowCol = { oil: '#c0603a', fryoil: '#c7962e', gas: '#8fb3d9' };
/* thermal values per heat key (°C) */
const heat = {
  store: (V, a) => V.r(a, 'temp', 8), fry: (V, a) => V.r(a, 'oil_in', 182), tf: (V, a) => V.r(`TFH-${a.slice(-1)}`, 'out', 262),
  tfh: (V, a) => V.r(a, 'out', 262) + 400, xfmr: () => 55,
};
const XF = 15, XFL = 14, XN = 32, XV = 35, XSE = 40, XPK = 48;
/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-34, -9, 8.6], 'Cold store 1', 'STR-01'], [[-34, 9, 8.6], 'Cold store 2', 'STR-02'], [[-21, 0, 4.0], 'Intake', 'PIN-01', 1], [[-14, 0, 3.2], 'Washer', 'PIN-01', 1], [[-8, 0, 3.6], 'Optical sorter', 'PIN-01', 1],
  ...[[1, -7], [2, 7]].flatMap(([n, y]) => [[[6, y, 2.4], `Peeler ${n}`, `PL-${n}`, 1], [[11, y, 3.2], `Slicer ${n}`, `SL-${n}`, 1], [[XF + XFL / 2, y, 2.9], `Fryer FR-${n}`, `FR-${n}`], [[XN, y, 2.7], 'NIR', `NIR-${n}`, 1],
    [[XV, y, 3.7], 'Colour sorter', `VIS-${n}`, 1], [[XSE, y, 2.8], 'Seasoner', `SEA-${n}`, 1], [[XPK + 3.2, y + Math.sign(y) * 2.2, 4.4], `Packers L${n}`, `PK-${n}2`], [[XF + 6, y + Math.sign(y) * 11, 3.2], `Thermic heater ${n}`, `TFH-${n}`]]),
  [[60, -2.8, 3.8], 'N₂ generator', 'N2-01'], [[61, 8, 3.2], 'Incomer', 'PCC-01'],
];
const lineView = n => ({ label: `Line ${n}`, assets: [`PL-${n}`, `SL-${n}`, `FR-${n}`, `NIR-${n}`, `VIS-${n}`, `SEA-${n}`], distK: 0.8 });
const frCalls = n => [[`FR-${n}`, 'oil_in', 'Oil in'], [`FR-${n}`, 'oil_out', 'Oil out'], [`FR-${n}`, 'ffa', 'FFA'], [`FR-${n}`, 'tpc', 'Polar compounds'], [`NIR-${n}`, 'moist', 'Moisture'], [`NIR-${n}`, 'acryl', 'Acrylamide']];
const board = {
  title: '3D twin · potato chips plant · cold store to pack on both lines · live', note: '3D model of the plant as one process: cold stores, intake with destoner, washer and optical sorter, then on each line the abrasive peeler, centrifugal slicer, continuous fryer on its thermic fluid heater, inline NIR, colour camera with air-jet sorter, tumble seasoner, three VFFS packers under nitrogen and the checkweigher. Cutaway opens the cold stores, the fryer hoods (oil at its live temperature in thermal, slices turning golden) and the thermic fluid heaters; peeler rollers, slicer, seasoner drums and film reels turn.',
  model: 'models/chips.glb', heat, labels, flowCol, cutaway: true, yaw: -0.5, pitch: 0.5, tmax: 400,
  views: { all: { label: 'Plant', distK: 0.85, pitch: 0.62 }, intake: { label: 'Intake', assets: ['STR-01', 'STR-02', 'PIN-01'], distK: 0.9 }, l1: lineView(1), l2: lineView(2), pack: { label: 'Packing', assets: ['PK-11', 'PK-12', 'PK-13', 'PK-21', 'PK-22', 'PK-23', 'CW-1', 'CW-2'], distK: 0.9 }, util: { label: 'Utilities', assets: ['TFH-1', 'TFH-2', 'N2-01', 'PCC-01'], distK: 0.8 } },
  tags: { intake: 'Cold stores and intake', l1: 'Line 1 · fryer FR-1', l2: 'Line 2 · fryer FR-2', pack: 'VFFS packers and checkweighers', util: 'Thermic heaters, N₂, incomer' },
  calls: { all: [['FR-2', 'tpc', 'FR-2 polar'], ['FR-2', 'ffa', 'FR-2 FFA'], ['NIR-1', 'acryl', 'L1 acrylamide'], ['VIS-1', 'dark', 'L1 dark chips'], ['PIN-01', 'sugar', 'Potato sugar'], ['PK-21', 'oee', 'PK-21 OEE']],
    intake: [['STR-01', 'temp', 'Store 1'], ['STR-01', 'co2', 'Store 1 CO₂'], ['STR-02', 'temp', 'Store 2'], ['PIN-01', 'tph', 'Intake'], ['PIN-01', 'solids', 'Solids'], ['PIN-01', 'sugar', 'Sugar']],
    l1: [...frCalls(1), ['SL-1', 'thick', 'Slice'], ['VIS-1', 'dark', 'Dark chips']], l2: [...frCalls(2), ['SL-2', 'thick', 'Slice'], ['VIS-2', 'dark', 'Dark chips']],
    pack: [['PK-11', 'oee', 'PK-11 OEE'], ['PK-13', 'o2', 'PK-13 O₂'], ['PK-21', 'oee', 'PK-21 OEE'], ['PK-23', 'seal', 'PK-23 seal'], ['CW-1', 'give', 'L1 give-away'], ['CW-2', 'give', 'L2 give-away']],
    util: [['TFH-1', 'out', 'TFH-1 out'], ['TFH-1', 'eff', 'TFH-1 efficiency'], ['TFH-2', 'out', 'TFH-2 out'], ['TFH-2', 'o2', 'TFH-2 O₂'], ['N2-01', 'purity', 'N₂ purity'], ['PCC-01', 'load', 'Plant load']] },
  info: { all: ['Chips plant', 'Stored potatoes are destoned, washed and sorted, peeled and sliced to 1.42 mm, fried in oil at about 180 °C, checked for moisture, oil, acrylamide and dark chips, seasoned and packed in nitrogen.',
    [['PIN-01', 'tph', 'Intake'], ['FR-1', 'oil_in', 'FR-1 oil in'], ['FR-2', 'oil_in', 'FR-2 oil in'], ['NIR-1', 'moist', 'L1 moisture'], ['PK-11', 'oee', 'PK-11 OEE'], ['PK-21', 'oee', 'PK-21 OEE']]] },
  flows: [['Thermic fluid', 'oil'], ['Fryer oil', 'fryoil'], ['Nitrogen', 'gas']],
  watch: { all: 'Polar compounds and free fatty acid rising in a fryer at low oil turnover mean the oil is ageing: top up fresh oil before the chips taste stale.' },
};

export default gltfBoards({ 'twin-chips-plant': board });
