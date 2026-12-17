/* Speciality chemicals, block B: the whole process as one 3D twin, a real model made in Blender
   (web/scripts/blender/chemicals.py) and drawn with three.js (twin-gltf.jsx).
   Process building: CAC dosing vessels DV-201/202 on the top floor feed the glass-lined acylation reactors R-201 and
   R-202; the batch goes to the wash and distillation pot R-203 with column DC-201, its condenser, receiver and the
   vacuum skid VP-201; the crystalliser CR-201 drops to the centrifuge CF-201 and the two paddle dryers.
   North of the pipe rack: chilled brine plant, cooling tower, boiler house, nitrogen PSA, transformer and switch room;
   the QC lab and the solvent tank farm sit to the east.
   Cutaway (on) lifts the roof, the cladding and the first-floor grating facing you and opens every vessel: jacket
   space, glass lining, the mass at its live temperature and the turning agitators, the column trays, the centrifuge
   basket and the dryer paddles. */
import { gltfBoards } from './twin-gltf.jsx';

const Z1 = 5;
const r = (a, t, d) => V => V.r(a, t, d);

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  mass: (V, a) => V.r(a, 'mass_temp', 25), jacket: (V, a) => V.r(a, 'jacket_temp', -5), dose: () => 30,
  pot: r('R-203', 'mass_temp', 74), steam_j: V => 100 + V.r('R-203', 'steam_pressure', 2.4) * 15,
  col: r('DC-201', 'vapour_temp', 58), cond: V => V.r('DC-201', 'vapour_temp', 58) * 0.7, rcv: () => 40, vac: r('VP-201', 'seal_temp', 24),
  cryst: r('CR-201', 'mass_temp', 31), cr_jacket: r('CR-201', 'jacket_temp', 14), cake: () => 28,
  dry: (V, a) => V.r(a, 'product_temp', 60), dry_j: (V, a) => V.r(a, 'hw_temp', 78),
  brine: r('CHB-01', 'supply_temp', -12), cwr: r('CT-01', 'return_temp', 36), cw: r('CT-01', 'supply_temp', 30.5), tower: r('CT-01', 'return_temp', 36),
  boiler: () => 178, flue: () => 190, steam: () => 175,
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-26, 0, 10.2], 'R-201', 'R-201'], [[-18, 0, 10.2], 'R-202', 'R-202'], [[-28.2, 3.4, 14.2], 'DV-201', 'DV-201', 1], [[-20.2, 3.4, 14.2], 'DV-202', 'DV-202', 1],
  [[-6, 0, 10.4], 'R-203 still', 'R-203'], [[0, 4.4, 18.4], 'Column DC-201', 'DC-201'], [[4.4, 6.2, 14.4], 'Condenser', 'DC-201', 1], [[4.0, 6.0, 7.2], 'Receiver', 'DC-201', 1],
  [[4.2, -3.6, 2.6], 'Vacuum skid', 'VP-201', 1], [[10, 0, 10.4], 'Crystalliser', 'CR-201'], [[10, 0, 2.9], 'Centrifuge', 'CF-201', 1],
  [[18.4, -2.6, 3.4], 'RVD-201', 'RVD-201', 1], [[18.4, 2.6, 3.4], 'RVD-202', 'RVD-202', 1],
  [[-26, 0, 4.6], 'Jacket · brine', 'R-201', 1, 1], [[-18, 0.6, 3.9], 'Retreat-curve agitator', 'R-202', 1, 1], [[-6, 0, 4.4], 'Steam jacket', 'R-203', 1, 1], [[10, 0, 4.2], 'Anchor agitator', 'CR-201', 1, 1],
  [[0, 4.4, 12], 'Trays', 'DC-201', 1, 1], [[18.4, 2.6, 1.6], 'Paddles', 'RVD-202', 1, 1], [[10, 0, 1.6], 'Basket', 'CF-201', 1, 1],
  [[-24, 16, 5.6], 'Brine plant', 'CHB-01'], [[-10, 16.4, 7.4], 'Cooling tower', 'CT-01'], [[4, 16.6, 6.2], 'Boiler house', 'BLR-01'], [[16.4, 16.6, 4.6], 'N₂ PSA', 'N2-01'],
  [[29, 16.4, 4.8], 'Incomer and MCC', 'MDB-01'], [[40, 0, 5.4], 'QC lab', 'QC-01'], [[-4, 10.6, 9.2], 'Pipe rack', 'BLR-01', 1],
];

const views = {
  all: { label: 'Block B', tgt: [-6, 3, 2], distK: 0.7, pitch: 0.5 },
  rx: { label: 'Reactors', assets: ['R-201', 'R-202', 'DV-201', 'DV-202'], distK: 1.25, yaw: -0.38, pitch: 0.34 },
  dist: { label: 'Distillation', assets: ['R-203', 'DC-201', 'VP-201'], distK: 1.05, yaw: -0.4, pitch: 0.3 },
  iso: { label: 'Isolation', assets: ['CR-201', 'CF-201', 'RVD-201', 'RVD-202'], distK: 1.2, yaw: -0.5, pitch: 0.34 },
  util: { label: 'Utilities', assets: ['CHB-01', 'CT-01', 'BLR-01', 'N2-01'], distK: 0.95, yaw: 2.75, pitch: 0.5 },
  power: { label: 'Power', assets: ['MDB-01'], distK: 1.5, yaw: 2.7, pitch: 0.45 },
  qc: { label: 'QC lab', assets: ['QC-01'], distK: 1.5, yaw: 0.6, pitch: 0.5 },
};

const board = {
  model: 'models/chemicals.glb',
  title: '3D twin · speciality chemicals block B · acylation to dried product · live',
  note: '3D model of the block from the P&IDs (Blender); values from the DCS and LIMS. Cutaway (on) lifts the roof and the floor facing you and opens every vessel: jacket, lining, the mass at its live temperature and the turning agitators, column trays, centrifuge basket and dryer paddles.',
  views, labels, heat, yaw: -0.5, pitch: 0.5, tmax: 120, cutaway: true,
  plumes: [[[-12.2, 16.4, 6.8], 3, 2.2], [[-7.8, 16.4, 6.8], 3, 2.2], [[6.5, 17.4, 15.2], 2, 1.2]],
  spinOn: (a, V) => (a === 'CF-201' ? V.r('CF-201', 'speed', 900) > 50 : a === 'CT-01' ? V.r('CT-01', 'power', 44) > 5 : true),
  tags: { rx: 'R-201 / R-202 · glass-lined 6.3 KL', dist: 'Wash and distillation', iso: 'Crystallise, filter, dry', util: 'Brine, cooling water, steam, N₂', power: 'Incomer 11 kV', qc: 'QC laboratory' },
  calls: {
    all: [['R-201', 'conformance', 'R-201 conformance'], ['R-201', 'dosing_rate', 'R-201 dosing'], ['DC-201', 'top_pressure', 'Column top pressure'], ['CR-201', 'cooling_rate', 'Crystalliser cooling'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['CHB-01', 'supply_temp', 'Brine supply']],
    rx: [['R-201', 'mass_temp', 'R-201 mass'], ['R-201', 'jacket_temp', 'R-201 jacket'], ['R-201', 'conversion', 'R-201 conversion'], ['DV-201', 'valve', 'DV-201 valve'], ['R-202', 'mass_temp', 'R-202 mass'], ['R-202', 'dosing_rate', 'R-202 dosing']],
    dist: [['R-203', 'mass_temp', 'Pot temperature'], ['R-203', 'pressure', 'Pot pressure'], ['DC-201', 'top_pressure', 'Top pressure'], ['DC-201', 'reflux_ratio', 'Reflux ratio'], ['DC-201', 'solvent_recovery', 'Solvent recovery'], ['VP-201', 'suction_pressure', 'Vacuum']],
    iso: [['CR-201', 'mass_temp', 'Crystalliser'], ['CR-201', 'cooling_rate', 'Cooling rate'], ['CF-201', 'cake_moisture', 'Cake moisture'], ['CF-201', 'vibration', 'Centrifuge vibration'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['RVD-202', 'lod', 'Dryer 2 LOD']],
    util: [['CHB-01', 'supply_temp', 'Brine supply'], ['CT-01', 'supply_temp', 'Cooling water'], ['BLR-01', 'header_pressure', 'Steam header'], ['N2-01', 'purity', 'N₂ purity'], ['N2-01', 'header_pressure', 'N₂ header']],
    power: [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']], qc: [['QC-01', 'assay', 'Assay'], ['QC-01', 'diacyl', 'Diacyl impurity'], ['QC-01', 'release_tat', 'Release time']],
  },
  info: {
    all: ['Block B · CDA-26 acylation', 'CAC is dosed into the amine in R-201 and R-202 under nitrogen; the batch is washed and stripped of toluene in R-203 and DC-201 under vacuum, crystallised in CR-201, spun in CF-201 and dried in the paddle dryers.',
      [['R-201', 'conformance', 'R-201 golden-batch conformance'], ['R-201', 'conversion', 'R-201 conversion'], ['DC-201', 'solvent_recovery', 'Solvent recovery'], ['CF-201', 'cake_moisture', 'Cake moisture'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['QC-01', 'assay', 'Assay']]],
    rx: ['Reaction · glass-lined reactors', 'CAC flows from the dosing vessels on load cells through the control valves into the amine. Brine in the jacket removes the heat of reaction; the retreat-curve agitator keeps the mass moving. Mass temperature running ahead of the golden batch means dosing faster than the jacket can remove heat.',
      [['R-201', 'mass_temp', 'R-201 mass'], ['R-201', 'jacket_temp', 'R-201 jacket'], ['R-201', 'dosing_rate', 'R-201 dosing'], ['R-201', 'conformance', 'R-201 conformance'], ['DV-201', 'weight', 'DV-201 weight'], ['R-202', 'conversion', 'R-202 conversion']]],
    dist: ['Wash and distillation', 'Steam in the R-203 jacket boils toluene off the washed batch; vapour goes up DC-201, condenses in the overhead condenser on cooling water and runs to the receiver, with reflux back to the top. The liquid-ring pump holds the vacuum.',
      [['R-203', 'mass_temp', 'Pot temperature'], ['R-203', 'pressure', 'Pot pressure'], ['DC-201', 'top_pressure', 'Top pressure'], ['DC-201', 'reflux_ratio', 'Reflux ratio'], ['DC-201', 'distillate_rate', 'Distillate rate'], ['VP-201', 'suction_pressure', 'Vacuum']]],
    iso: ['Crystallise, filter, dry', 'The batch is seeded and cooled in CR-201 on a brine jacket, the slurry spins in the bottom-discharge centrifuge, and the wet cake dries under vacuum in the two paddle dryers to the LOD end point.',
      [['CR-201', 'mass_temp', 'Slurry temperature'], ['CR-201', 'cooling_rate', 'Cooling rate'], ['CF-201', 'cake_moisture', 'Cake moisture'], ['CF-201', 'cycle_time', 'Centrifuge cycle'], ['RVD-201', 'lod', 'Dryer 1 LOD'], ['RVD-202', 'drying_time', 'Dryer 2 time']]],
  },
  flows: [['Process', 'chem'], ['Vapour', 'vapour'], ['Steam', 'steam'], ['Brine', 'chw'], ['Cooling water', 'cw'], ['Nitrogen', 'gas']],
  flowCol: { chem: '#d08f3a', vapour: '#c97a9c', steam: '#e0643f', chw: '#3fa7d6', cw: '#4fb38a', gas: '#8fb3d9' },
  watch: { all: 'Dosing faster than the jacket can remove heat shows as mass temperature running ahead of the golden batch: hold the dosing valve, not the jacket. Column top pressure rising with the vacuum pump seal hot is a vacuum problem, not the column.' },
};

export default gltfBoards({ 'twin-plant': board });
