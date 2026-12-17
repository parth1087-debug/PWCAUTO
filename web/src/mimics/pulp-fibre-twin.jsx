/* Dissolving pulp and viscose staple fibre: the whole process in one 3D twin, a real model made in Blender
   (web/scripts/blender/pulp_fibre.py) and drawn with three.js (twin-gltf.jsx). Prehydrolysis kraft digester, bleach
   plant and pulp drying machine (rolls turn, the sheet moves); viscose preparation (xanthator agitators turn); two
   spinning machines with acid baths (godets turn, the tow moves); after-treatment, cutter and fibre dryer; CS₂
   recovery and the acid bath evaporation station; incomer. Cutaway opens the halls, the digester and bleach towers,
   the ripening tanks, the acid bath hoods, the after-treatment beds and the dryer. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  dig: V => V.r('DIG-01', 'temp', 165), bl: () => 75, hood: () => 70, dry: () => 140,
  visc: () => 30, ripen: () => 18, bath: V => V.r('SP-02', 'btemp', 50), at: () => 60, fdry: () => 95,
  cs2: () => 45, stack: () => 40, ev0: () => 110, ev1: () => 98, ev2: () => 86, ev3: () => 74, ev4: () => 62,
};
const flowCol = { pulp: '#d9cfae', sheet: '#e6e2d4', chem: '#c8b06a', gas: '#9aa4ae', tow: '#f4f2ea', steam: '#e0643f', chips: '#b08a5a' };
const spinOn = (a, V) => (a === 'SP-01' || a === 'SP-02' ? V.r(a, 'press', 1) > 0 : true);

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-60, -22, 29], 'Digester', 'DIG-01'], [[-48, -16, 19], 'Bleach plant', 'BL-01'], [[-10, -22, 9], 'Pulp drying machine', 'PM-01'],
  [[-44, 14, 10], 'Steeping press', 'VP-01', 1], [[-31.5, 14, 6.5], 'Xanthators', 'VP-01', 1], [[-20, 13, 8], 'Ripening tanks', 'VP-01'],
  [[6, 2, 4], 'Spinning SP-01', 'SP-01', 1], [[6, 8, 4], 'Spinning SP-02', 'SP-02', 1], [[6, 5, 9.5], 'Spinning hall', 'SP-01'],
  [[33, 5, 4.5], 'After-treatment', 'AT-01', 1], [[41, 5, 5], 'Cutter', 'AT-01', 1], [[48, 5, 5.5], 'Fibre dryer', 'DRY-01'],
  [[28, 24, 15], 'CS₂ recovery', 'CS2-01'], [[42, 24, 32], 'Stack', 'CS2-01', 1], [[6, 24, 18], 'Acid evaporation', 'ACID-01'], [[-8, 28, 5], 'Incomer', 'GRID-01', 1],
];

const board = {
  model: 'models/pulp-fibre.glb',
  title: '3D twin · dissolving pulp and viscose staple fibre · wood to bale · live',
  note: '3D model of the complex (Blender; distances shortened); values from the DCS and labs. The pulp sheet and the tow move; the drying machine rolls, xanthator agitators and godets turn. Cutaway (on) opens the halls, digester, bleach towers, ripening tanks, acid baths and dryers.',
  labels, heat, spinOn, yaw: -0.45, pitch: 0.55, tmax: 200, cutaway: true,
  plumes: [[[42, 24, 30.5], 2.5, 1.6], [[48, 5, 6.2], 2, 1.2]],
  views: { all: { label: 'Complex', distK: 0.9 }, pulp: { label: 'Pulp mill', assets: ['DIG-01', 'BL-01', 'PM-01'], distK: 0.95 }, visc: { label: 'Viscose', assets: ['VP-01'], distK: 1.1 }, spin: { label: 'Spinning', assets: ['SP-01', 'SP-02'], distK: 1.0 },
    after: { label: 'After-treat', assets: ['AT-01', 'DRY-01'], distK: 1.1 }, cs2: { label: 'CS₂ recovery', assets: ['CS2-01'], distK: 1.1 }, acid: { label: 'Acid station', assets: ['ACID-01'], distK: 1.2 }, power: { label: 'Power', assets: ['GRID-01'], distK: 1.5 } },
  tags: { pulp: 'Digester and bleach plant', pulpm: 'Pulp drying machine', visc: 'Viscose preparation', 'sp-01': 'Spinning machine 1', 'sp-02': 'Spinning machine 2', spin: 'Spinning hall', after: 'After-treatment and cutter', dry: 'Fibre dryer', cs2: 'CS₂ recovery', acid: 'Acid bath evaporation', power: 'Main incomer' },
  calls: {
    all: [['SP-02', 'breaks', 'SP-02 breaks'], ['SP-02', 'press', 'SP-02 spinneret pressure'], ['VP-01', 'kw', 'Viscose filterability'], ['ACID-01', 'dt', 'Acid bath ΔT'], ['CS2-01', 'stack', 'CS₂ stack'], ['DIG-01', 'r18', 'Pulp R18']],
    pulp: [['DIG-01', 'kappa', 'Kappa'], ['DIG-01', 'r18', 'R18'], ['BL-01', 'bright', 'Brightness'], ['BL-01', 'visc', 'Viscosity'], ['PM-01', 'rate', 'Pulp rate']],
    visc: [['VP-01', 'kw', 'Filterability'], ['VP-01', 'ripe', 'Ripeness'], ['VP-01', 'cell', 'Cellulose'], ['VP-01', 'cs2', 'CS₂ charge']],
    spin: [['SP-01', 'breaks', 'SP-01 breaks'], ['SP-01', 'acid', 'SP-01 acid'], ['SP-02', 'breaks', 'SP-02 breaks'], ['SP-02', 'press', 'SP-02 pressure'], ['SP-02', 'btemp', 'SP-02 bath temp']],
    after: [['AT-01', 'tenacity', 'Tenacity'], ['AT-01', 'denier', 'Denier spread'], ['AT-01', 'white', 'Whiteness'], ['DRY-01', 'moist', 'Fibre moisture'], ['DRY-01', 'steam', 'Steam per t']],
    cs2: [['CS2-01', 'rec', 'CS₂ recovery'], ['CS2-01', 'stack', 'Stack CS₂'], ['CS2-01', 'h2s', 'Stack H₂S']], acid: [['ACID-01', 'evap', 'Evaporation'], ['ACID-01', 'dt', 'Bath ΔT'], ['ACID-01', 'ss', 'Sodium sulphate']],
    power: [['GRID-01', 'load', 'Load'], ['GRID-01', 'water', 'Water per t']],
  },
  info: { all: ['Pulp and viscose staple fibre complex', 'Wood is cooked by prehydrolysis kraft and bleached to dissolving pulp; the pulp is steeped, xanthated with CS₂ and dissolved to viscose, spun into acid baths, washed, finished, cut and dried. CS₂ is recovered from the spinning exhaust and the acid bath is re-concentrated.',
    [['SP-02', 'breaks', 'SP-02 breaks'], ['VP-01', 'kw', 'Viscose filterability'], ['AT-01', 'tenacity', 'Tenacity'], ['CS2-01', 'rec', 'CS₂ recovery'], ['ACID-01', 'dt', 'Acid bath ΔT'], ['DIG-01', 'r18', 'Pulp R18']]] },
  flows: [['Pulp', 'pulp'], ['Pulp sheet', 'sheet'], ['Viscose and acid', 'chem'], ['Tow', 'tow'], ['Spinning exhaust', 'gas'], ['Vapour', 'steam']], flowCol, flowNote: 'Rolls and godets turn, the sheet and the tow move',
  watch: { all: 'Spinning breaks with rising spinneret pressure start upstream: poor viscose filterability (high Kw) from pulp with low R18. Acid bath ΔT rising means the evaporation station is behind and zinc and acid drift next.' },
};

export default gltfBoards({ 'twin-complex': board });
