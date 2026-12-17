/* Biscuit bakery: two 3D twins, real models made in Blender (web/scripts/blender/biscuits.py) and drawn with three.js
   (twin-gltf.jsx). The plant twin holds each line whole from flour to case: flour silos and the sifter with its sieve
   camera feed the three mixers; line 1 (glucose) is rotary moulded, lines 2 (cream sandwich) and 3 (cracker) are
   sheeted and cut; each runs through its gas tunnel oven (zones colour by temperature in thermal; cutaway shows the
   band, burners and biscuits), the oven-exit camera and NIR, the cooler, then flow-wrap packer, checkweigher and case
   packer to the code reader. The second twin holds the utilities. */
import { gltfBoards } from './twin-gltf.jsx';

const flowCol = { pellet: '#e2d6b4', gasf: '#d9a54a', chw: '#5aa3c8', air: '#9fc4e0' };
const pw = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pts[pts.length - 1][1]; };
/* oven zone temperature from the live zone 2 and zone 4 readings */
const zoneT = (V, n, zones, k) => { const o = `OVN-L${n}`; const z2 = V.r(o, 'z2_temp', 245), z4 = V.r(o, 'z4_temp', 212); return pw([[0, 190], [1, z2], [2, (z2 + z4) / 2 + 8], [3, z4], [4, 170]], zones === 4 ? k * 4 / 3 : k); };
const heatPlant = { dough: (V, a) => V.r(a, 'dough_temp', 28) };
[[1, 5], [2, 5], [3, 4]].forEach(([n, zones]) => { for (let k = 0; k < zones; k++) heatPlant[`z${n}${k}`] = V => zoneT(V, n, zones, k); });
const LY = { 1: -11, 2: 0, 3: 11 }; const OV = { 1: 46, 2: 40, 3: 34 };
/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsPlant = [
  [[-30, -6, 17.6], 'Flour silos', 'SIL-01'], [[-21, 0, 6.8], 'Sifter', 'SIV-01', 1], [[-14, -11, 4.8], 'MIX-01', 'MIX-01', 1], [[-14, 0, 4.8], 'MIX-02', 'MIX-02', 1], [[-14, 11, 4.8], 'MIX-03', 'MIX-03', 1],
  ...[1, 2, 3].flatMap(n => [[[6 + OV[n] / 2, LY[n], 2.4], `Oven line ${n}`, `OVN-L${n}`], [[6 + OV[n] + 0.6, LY[n], 3.0], 'Oven-exit camera', `VIS-L${n}`, 1], [[80, LY[n], 2.8], `Packer L${n}`, `PK-L${n}`, 1], [[94, LY[n], 2.8], `Case packer L${n}`, `CP-L${n}`, 1]]),
  [[67.5, 0, 3.6], 'Sandwicher', 'SW-L2', 1], [[67.5, 6, 3.4], 'Cream room', 'CRM-01', 1], [[83, 0, 2.0], 'X-ray', 'XR-L2', 1], [[104, 0, 3.2], 'Code reader', 'OCR-01', 1],
];
const heatUtil = { evap: () => 8, cond: () => 34, comp: () => 75, xfmr: () => 55 };
const labelsUtil = [[[-1.5, -2, 3.0], 'Chiller', 'CH-01'], [[3, 2.5, 3.0], 'Buffer tank', 'CH-01', 1], [[9, -2.5, 2.6], 'AC-01', 'AC-01'], [[9, 1.5, 2.6], 'AC-02', 'AC-02'], [[20, -3, 3.4], 'Transformer', 'MDB-01'], [[17.2, 3.2, 2.8], 'Main board', 'MDB-01', 1]];
const lineView = n => ({ label: `Line ${n}`, assets: [`OVN-L${n}`, `VIS-L${n}`, `COOL-L${n}`, `PK-L${n}`, `CW-L${n}`, `CP-L${n}`], distK: 0.75 });
const ovenCalls = n => [[`OVN-L${n}`, 'band_speed', 'Band speed'], [`OVN-L${n}`, 'z2_temp', 'Zone 2'], [`OVN-L${n}`, 'z4_temp', 'Zone 4'], [`OVN-L${n}`, 'gas_flow', 'Gas'], [`VIS-L${n}`, 'colour_l', 'Bake colour'], [`VIS-L${n}`, 'moisture', 'Moisture']];
const boardPlant = {
  title: '3D twin · biscuit plant · flour to case on all three lines · live', note: '3D model of the bakery: flour silos and sifter with the sieve camera, three mixers, the rotary moulder of line 1 and the sheeters of lines 2 and 3, the tunnel ovens by zone, the oven-exit cameras, coolers, cream sandwicher and cream room, and the packing islands with checkweighers, X-ray and case packers to the code reader. Cutaway opens the shed, mixers and ovens: band, burners and biscuits from dough to golden; zones colour by their live temperature in thermal.',
  model: 'models/biscuits-plant.glb', heat: heatPlant, labels: labelsPlant, flowCol, cutaway: true, yaw: -0.5, pitch: 0.45, tmax: 300,
  views: { all: { label: 'Plant', distK: 1.0, pitch: 0.7 }, dough: { label: 'Dough room', assets: ['SIL-01', 'SIL-02', 'SIV-01', 'MIX-01', 'MIX-02', 'MIX-03'], distK: 0.8 }, l1: lineView(1), l2: { ...lineView(2), assets: [...lineView(2).assets, 'SW-L2', 'XR-L2'] }, l3: lineView(3), pack: { label: 'Packing', assets: ['PK-L1', 'PK-L2', 'PK-L3', 'CP-L1', 'CP-L2', 'CP-L3', 'OCR-01'], distK: 0.8 } },
  tags: { dough: 'Dough room · silos, sifter, mixers', l1: 'Line 1 · glucose oven', l2: 'Line 2 · cream oven and sandwicher', l3: 'Line 3 · cracker oven', pack: 'Packing islands and code reader' },
  calls: { all: [['OVN-L2', 'z2_temp', 'L2 zone 2'], ['VIS-L2', 'colour_l', 'L2 bake colour'], ['MIX-01', 'dough_temp', 'Dough L1'], ['PK-L3', 'oee', 'L3 packer OEE'], ['CW-L1', 'pack_wt', 'L1 pack weight'], ['SIV-01', 'finds', 'Sieve finds']],
    dough: [['SIL-01', 'level', 'Silo 1'], ['SIL-02', 'level', 'Silo 2'], ['SIV-01', 'finds', 'Sieve finds'], ['MIX-01', 'dough_temp', 'MIX-01 dough'], ['MIX-02', 'dough_temp', 'MIX-02 dough'], ['MIX-03', 'jacket_temp', 'MIX-03 jacket']],
    l1: [...ovenCalls(1), ['MLD-L1', 'piece_wt', 'Piece weight'], ['PK-L1', 'oee', 'Packer OEE']], l2: [...ovenCalls(2), ['SW-L2', 'cream_wt', 'Cream'], ['XR-L2', 'fb_rej', 'X-ray rejects']], l3: [...ovenCalls(3), ['PK-L3', 'oee', 'Packer OEE'], ['PK-L3', 'microstops', 'Micro-stops']],
    pack: [['PK-L1', 'packs_min', 'L1 packs'], ['PK-L2', 'packs_min', 'L2 packs'], ['PK-L3', 'packs_min', 'L3 packs'], ['CW-L2', 'pack_wt', 'L2 pack weight'], ['CP-L3', 'jam_min', 'L3 case jams'], ['OCR-01', 'code_ok', 'Codes read']] },
  info: { all: ['Biscuit plant', 'Sifted flour is mixed to dough at 27–29 °C, moulded or sheeted and cut, baked in the gas tunnel ovens, checked by camera and NIR at the oven exit, cooled, sandwiched with cream on line 2, flow-wrapped, weighed, X-rayed and packed into cases.',
    [['OVN-L1', 'band_speed', 'L1 band'], ['OVN-L2', 'band_speed', 'L2 band'], ['OVN-L3', 'band_speed', 'L3 band'], ['PK-L1', 'oee', 'L1 packer OEE'], ['PK-L2', 'oee', 'L2 packer OEE'], ['PK-L3', 'oee', 'L3 packer OEE']]] },
  flows: [['Flour', 'pellet'], ['Oven gas', 'gasf']],
  watch: { all: 'A low zone 2 on the cream line gives pale, moist biscuits that break in the sandwicher: check the burners of that zone before raising the band speed.' },
};


const boardUtil = {
  title: '3D twin · bakery utilities · chilled water, air and power · live', note: '3D model of the utility room: the 110 TR chiller for the dough jackets and cream room, the two 75 kW compressors and the 22 kV incomer.',
  model: 'models/biscuits-util.glb', heat: heatUtil, labels: labelsUtil, flowCol, cutaway: true, yaw: -0.5, pitch: 0.5, tmax: 100,
  views: { all: { label: 'Utilities', distK: 0.9 }, 'CH-01': { label: 'Chiller', assets: ['CH-01'], distK: 1.3 }, air: { label: 'Air', assets: ['AC-01', 'AC-02'], distK: 1.3 }, 'MDB-01': { label: 'Power', assets: ['MDB-01'], distK: 1.4 } },
  tags: { 'CH-01': 'Chiller 110 TR', air: 'Compressors 1 and 2', 'MDB-01': '22 kV incomer' },
  calls: { all: [['CH-01', 'supply_temp', 'Chilled water'], ['CH-01', 'delta_t', 'ΔT'], ['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'pressure', 'Air header'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']],
    'CH-01': [['CH-01', 'supply_temp', 'Supply'], ['CH-01', 'delta_t', 'ΔT'], ['CH-01', 'power', 'Power']], air: [['AC-01', 'load_factor', 'AC-01 load'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'load_factor', 'AC-02 load'], ['AC-02', 'pressure', 'Pressure']],
    'MDB-01': [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']] },
  info: { all: ['Bakery utilities', 'Chilled water holds the dough at 27–29 °C and the cream room cool; compressed air drives the packers and case packers; the 22 kV incomer feeds the plant.',
    [['CH-01', 'supply_temp', 'Chilled water'], ['CH-01', 'power', 'Chiller power'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'power', 'AC-02 power'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']]] },
  flows: [['Chilled water', 'chw'], ['Compressed air', 'air']],
  watch: { all: 'Chilled water supply above 10 °C lets the dough run warm in the mixers: the biscuits spread and pack weight drifts.' },
};

export default gltfBoards({ 'twin-bake-plant': boardPlant, 'twin-bake-util': boardUtil });
