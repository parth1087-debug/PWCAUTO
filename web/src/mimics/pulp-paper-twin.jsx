/* Integrated pulp and paper mill: the whole process as one 3D twin, a real model made in Blender
   (web/scripts/blender/pulp_paper.py) and drawn with three.js (twin-gltf.jsx). Woodyard and chipper, continuous
   digester and ECF bleach plant, stock preparation and paper machine PM-3 in its hall (headbox, wire, presses, the
   hooded dryer section and winder; every roll turns and the sheet moves at machine speed), the recovery island
   (evaporators, recovery boiler, causticising, lime kiln), the cogeneration turbine and the effluent plant.
   Cutaway is on by default: it opens the machine hall and the dryer hood (cylinders and felt), the digester and
   bleach towers on the pulp, the recovery boiler and the lime kiln. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const r = (a, t, d) => V => V.r(a, t, d);
const heat = {
  dig: () => 165, bl: () => 75, hood: V => 60 + V.r('PM3-DRY', 'dew', 58), dry: () => 150,
  ev0: () => 140, ev1: () => 128, ev2: () => 116, ev3: () => 104, ev4: () => 92, ev5: () => 80,
  rb_house: () => 45, rb: V => 400 + V.r('RB-01', 'red', 94) * 4, esp: () => 180, stack: () => 160,
  lk: V => V.r('LK-01', 'shell', 260), lk_bed: r('LK-01', 'fe', 1050), lk_hood: () => 900, lk_gas: () => 220, turb: () => 420,
};
const flowCol = { chips: '#b08a5a', pulp: '#d9cfae', sheet: '#c9c4b4', liquor: '#5a4632', steam: '#e0643f', gasf: '#8e969e', water: '#4d7f98' };
const spinOn = (a, V) => (a === 'PM-3' || a === 'PM3-DRY' || a === 'WND-01' ? V.r('PM-3', 'speed', 900) > 50 : true);

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-88, -8, 8.5], 'Chip pile', 'CHIP-01'], [[-72, -12, 8], 'Chipper', 'CHIP-01', 1], [[-56, 0, 36], 'Digester', 'DIG-01'], [[-33, -4, 18], 'Bleach plant', 'BL-01'], [[-10, 10, 8.5], 'Stock prep', 'SP-01', 1],
  [[-7, 0, 4.6], 'Headbox', 'PM-3', 1], [[9, 0, 6.5], 'Press section', 'PM-3', 1], [[34, 0, 11], 'Dryer section', 'PM3-DRY'], [[52, 0, 7], 'Calender', 'PM-3', 1], [[60, 0, 6.5], 'Reel', 'WND-01', 1], [[61, 0, 4.5], 'Winder', 'WND-01', 1],
  [[-66, 30, 18], 'Evaporators', 'EV-01'], [[-44, 32, 31.5], 'Recovery boiler', 'RB-01'], [[-22, 32, 57], 'Stack', 'RB-01', 1], [[-8, 26, 4], 'Causticising', 'CA-01', 1], [[20, 32, 7], 'Lime kiln', 'LK-01'],
  [[54, 30, 12], 'Turbine-generator', 'TG-01'], [[74, 5, 4], 'Effluent plant', 'ETP-01'],
];

const board = {
  model: 'models/pulp-paper.glb',
  title: '3D twin · integrated pulp and paper mill · chips to reels · live',
  note: '3D model of the mill (Blender; distances shortened); values from the DCS, QCS and the recovery island. PM-3 rolls turn and the sheet moves at machine speed; the lime kiln and the clarifier rakes turn. Cutaway (on) opens the machine hall, dryer hood, digester, bleach towers, recovery boiler and kiln.',
  labels, heat, spinOn, yaw: -0.45, pitch: 0.5, tmax: 1100, cutaway: true,
  plumes: [[[-22, 32, 56], 4, 3], [[12, 40, 28], 3, 1.8], [[16.6, 0, 10.2], 2, 1.2], [[26, 0, 10.2], 2, 1.2]],
  views: { all: { label: 'Mill', distK: 1.0, pitch: 0.5 }, wood: { label: 'Woodyard', assets: ['CHIP-01'], distK: 1.2 }, fibre: { label: 'Fibre line', assets: ['DIG-01', 'BL-01'], distK: 1.0 }, pm: { label: 'PM-3', assets: ['SP-01', 'PM-3', 'PM3-DRY', 'WND-01'], distK: 0.95 },
    rec: { label: 'Recovery', assets: ['EV-01', 'RB-01'], distK: 1.0 }, lime: { label: 'Lime kiln', assets: ['CA-01', 'LK-01'], distK: 1.0 }, tg: { label: 'Power', assets: ['TG-01'], distK: 1.3 }, etp: { label: 'ETP', assets: ['ETP-01'], distK: 1.2 } },
  tags: { wood: 'Woodyard and chipper', fibre: 'Digester and bleach plant', sp: 'Stock preparation', pm: 'Paper machine PM-3', rec: 'Evaporators and recovery boiler', lime: 'Causticising and lime kiln', tg: 'Cogeneration turbine', etp: 'Effluent treatment' },
  calls: {
    all: [['PM-3', 'breaks', 'PM-3 breaks'], ['PM-3', 'eff', 'PM-3 efficiency'], ['PM-3', 'cd2s', 'CD basis weight 2σ'], ['RB-01', 'dp', 'Recovery boiler dP'], ['LK-01', 'resid', 'Lime residual'], ['DIG-01', 'kappa', 'Kappa']],
    wood: [['CHIP-01', 'moist', 'Chip moisture'], ['CHIP-01', 'over', 'Oversize'], ['CHIP-01', 'fines', 'Fines']], fibre: [['DIG-01', 'kappa', 'Kappa'], ['DIG-01', 'yield', 'Yield'], ['DIG-01', 'hfactor', 'H-factor'], ['BL-01', 'bright', 'Brightness'], ['BL-01', 'clo2', 'ClO₂ use']],
    pm: [['PM-3', 'speed', 'Speed'], ['PM-3', 'bw', 'Basis weight'], ['PM-3', 'moist', 'Moisture'], ['PM-3', 'breaks', 'Breaks'], ['PM3-DRY', 'steam', 'Steam per t'], ['WND-01', 'waste', 'Winder waste']],
    rec: [['EV-01', 'solids', 'Black liquor solids'], ['EV-01', 'econ', 'Steam economy'], ['RB-01', 'steam', 'Steam'], ['RB-01', 'dp', 'Flue gas dP'], ['RB-01', 'red', 'Reduction']],
    lime: [['CA-01', 'ce', 'Causticising efficiency'], ['LK-01', 'resid', 'Residual CaCO₃'], ['LK-01', 'fuel', 'Kiln fuel'], ['LK-01', 'fe', 'Feed-end temp'], ['LK-01', 'shell', 'Shell temp']],
    tg: [['TG-01', 'load', 'Load'], ['TG-01', 'import', 'Grid import']], etp: [['ETP-01', 'cod', 'COD out'], ['ETP-01', 'flow', 'Water per t']],
  },
  info: { all: ['Integrated pulp and paper mill', 'Chips are cooked in the continuous digester, bleached ECF and made into paper on PM-3. Black liquor is concentrated in the evaporators and burnt in the recovery boiler, which raises steam for the turbine; green liquor is causticised and the lime reburnt in the kiln.',
    [['PM-3', 'eff', 'PM-3 efficiency'], ['PM-3', 'breaks', 'PM-3 breaks'], ['DIG-01', 'kappa', 'Kappa'], ['RB-01', 'steam', 'Recovery boiler steam'], ['LK-01', 'resid', 'Lime residual'], ['TG-01', 'load', 'Turbine load']]] },
  flows: [['Chips', 'chips'], ['Pulp', 'pulp'], ['Sheet', 'sheet'], ['Black liquor', 'liquor'], ['Steam', 'steam'], ['Flue gas', 'gasf']], flowCol, flowNote: 'Rolls turn and the sheet moves at machine speed',
  watch: { all: 'Breaks on PM-3 cluster with CD profile spread and wet-end consistency swings: fix the profile before chasing the dryer. Recovery boiler dP rising means the generating bank is plugging: sootblow before the steam drops. Lime residual above 2.5 % costs kiln fuel and causticising efficiency.' },
};

export default gltfBoards({ 'twin-mill': board });
