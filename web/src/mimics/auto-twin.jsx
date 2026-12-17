/* Auto components (chains and sprockets): 3D twins of the press shop (fine-blanking and power press with the safety
   camera), the two sprocket lines (four CNC hobbers and the sprocket vision station), the heat treatment shop (two
   induction cells, the sealed quench and the mesh belt furnaces, and the hardness lab), chain assembly (two lines,
   wear gauge, chain vision and kit camera) and the compressed air and power room.
   Real models made in Blender (web/scripts/blender/auto.py, one GLB per shop) drawn with three.js (twin-gltf.jsx).
   Cutaway (on) opens the buildings, the machine guards, the furnace chambers (radiant tubes, hot load, quench oil) and
   the induction guards (coil, quench ring); asset colours follow live state. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  die: V => 40 + V.r('PR-01', 'spm', 38) * 0.4, oil: V => V.r('PR-01', 'oil_temp', 51), brg: (V, a) => V.r(a, 'bearing_temp', 48),
  sqf: V => V.r('SQF-01', 'zone_temp', 880), quench: () => 65, mbf: V => V.r('MBF-01', 'zone_temp', 880), temper: () => 190,
  coil: (V, a) => 120 + V.r(a, 'coil_power', 142) * 2.5, qw: (V, a) => V.r(a, 'quench_temp', 31.5),
  comp: (V, a) => V.r(a, 'oil_temp', 84), xfmr: V => V.r('TR-01', 'oil_temp', 58),
};
const hobCalls = id => [[id, 'spindle_vibration', `${id} vibration`], [id, 'bearing_temp', `${id} bearing`], [id, 'cycle_time', `${id} cycle`]];
const flowCol = { product: '#8f969d', water: '#3f93d6', air: '#a9cbe8', power: '#f2c14e' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsPress = [[[0, 0, 9.2], 'PR-01 · 400 T', 'PR-01'], [[11, 0, 7.6], 'PR-02 · 250 T', 'PR-02'], [[-6.2, 0, 2.6], 'Coil line', 'PR-01', 1], [[5.5, -6.2, 6.8], 'Safety camera', 'SCAM-01']];
const labelsSpr = [['HB-01', 0, -3.2], ['HB-02', 5, -3.2], ['HB-03', 0, 3.2], ['HB-04', 5, 3.2]].map(([a, x, y]) => [[x, y, 3.2], a, a]).concat([[[13, 0, 2.8], 'Vision', 'VI-01']]);
const labelsHT = [[[2, 0, 5], 'Sealed quench', 'SQF-01'], [[5, -10, 3.4], 'Mesh belt furnace', 'MBF-01'], [[18, 4, 3.2], 'IH-01', 'IH-01'], [[24, 4, 3.2], 'IH-02', 'IH-02'], [[22, -6, 3.6], 'Hardness lab', 'HL-01'],
  [[4.6, 0, 2.6], 'Radiant tubes', 'SQF-01', 1, 1], [[-0.2, 0, 1.6], 'Oil quench', 'SQF-01', 1, 1]];
const labelsAsm = [[[7, 1.5, 3.2], 'Line A', 'CA-01'], [[7, -4.5, 3.2], 'Line B', 'CA-02'], [[9, -1.5, 4.8], 'Chain vision', 'VI-02'], [[18.2, -1.5, 2.6], 'Wear gauge', 'CG-01'], [[21, 3.5, 3.9], 'Kit camera', 'KIT-01']];
const labelsUtil = [[[-1, -1.8, 3.2], 'AC-01', 'AC-01'], [[-1, 2, 3.2], 'AC-02', 'AC-02'], [[6, -2.6, 4.6], 'Receiver', 'AC-01', 1], [[12.5, 4.5, 4.6], 'TR-01 · 2.5 MVA', 'TR-01']];

const boardPress = {
  title: '3D twin · press shop · fine-blanking and power press · live', note: '3D model of the press shop (Blender); values from the press PLCs, EMS and the safety camera. The yellow line is the keep-out zone the camera watches.',
  model: 'models/auto-press.glb', heat, cutaway: true, tmax: 120, yaw: -0.5, pitch: 0.45, labels: labelsPress,
  views: { all: { label: 'Press shop', distK: 0.85 }, 'PR-01': { label: 'PR-01', assets: ['PR-01'], distK: 1.3 }, 'PR-02': { label: 'PR-02', assets: ['PR-02'], distK: 1.3 }, 'SCAM-01': { label: 'Safety', assets: ['SCAM-01'], distK: 1.3 } },
  tags: { 'PR-01': 'Fine-blanking 400 T', 'PR-02': 'Power press 250 T', 'SCAM-01': 'Press shop safety camera' },
  calls: { all: [['PR-01', 'tonnage', 'PR-01 tonnage'], ['PR-01', 'spm', 'PR-01 strokes'], ['PR-01', 'oil_temp', 'PR-01 oil'], ['PR-02', 'tonnage', 'PR-02 tonnage'], ['PR-02', 'spm', 'PR-02 strokes'], ['SCAM-01', 'zone_entries', 'Zone entries']],
    'PR-01': [['PR-01', 'tonnage', 'Tonnage'], ['PR-01', 'spm', 'Strokes a minute'], ['PR-01', 'oil_temp', 'Oil temperature'], ['PR-01', 'energy', 'Energy']],
    'PR-02': [['PR-02', 'tonnage', 'Tonnage'], ['PR-02', 'spm', 'Strokes a minute'], ['PR-02', 'oil_temp', 'Oil temperature'], ['PR-02', 'energy', 'Energy']],
    'SCAM-01': [['SCAM-01', 'zone_entries', 'Zone entries'], ['SCAM-01', 'ppe_viol', 'PPE violations']] },
  info: { all: ['Press shop · blanking line 1', 'Strip is fine-blanked into chain plates on PR-01 and pierced on PR-02; the safety camera counts entries into the press keep-out zone and PPE misses.',
    [['PR-01', 'tonnage', 'PR-01 tonnage'], ['PR-01', 'spm', 'PR-01 strokes'], ['PR-02', 'tonnage', 'PR-02 tonnage'], ['PR-02', 'spm', 'PR-02 strokes'], ['SCAM-01', 'zone_entries', 'Zone entries'], ['SCAM-01', 'ppe_viol', 'PPE violations']]] },
  watch: { all: 'Tonnage rising at the same strokes on the fine-blanking press means a dull punch or a lubrication gap on the strip.' },
};

const boardSpr = {
  title: '3D twin · sprocket lines 1 and 2 · four CNC hobbers and vision · live', note: '3D model of the two sprocket lines (Blender); values from the CNCs, the vibration sensors and the vision PC. Cutaway opens the hobber guards; Thermal colours each hob head by its spindle bearing temperature.',
  model: 'models/auto-sprocket.glb', heat, cutaway: true, tmax: 90, yaw: -0.5, pitch: 0.5, labels: labelsSpr,
  views: { all: { label: 'Sprockets', distK: 0.85 }, 'HB-01': { label: 'HB-01', assets: ['HB-01'], distK: 1.6 }, 'HB-02': { label: 'HB-02', assets: ['HB-02'], distK: 1.6 }, 'HB-03': { label: 'HB-03', assets: ['HB-03'], distK: 1.6 }, 'HB-04': { label: 'HB-04', assets: ['HB-04'], distK: 1.6 }, 'VI-01': { label: 'Vision', assets: ['VI-01'], distK: 1.3 } },
  tags: { 'HB-04': 'Line 2 · hobber 4', 'HB-01': 'Line 1 · hobber 1', 'VI-01': 'Sprocket vision station' },
  calls: { all: [['HB-04', 'spindle_vibration', 'HB-04 vibration'], ['HB-04', 'bearing_temp', 'HB-04 bearing'], ['HB-01', 'spindle_vibration', 'HB-01 vibration'], ['HB-03', 'spindle_vibration', 'HB-03 vibration'], ['VI-01', 'reject_rate', 'Vision rejects'], ['VI-01', 'confidence', 'Vision confidence']],
    'HB-01': hobCalls('HB-01'), 'HB-02': hobCalls('HB-02'), 'HB-03': hobCalls('HB-03'), 'HB-04': hobCalls('HB-04'), 'VI-01': [['VI-01', 'reject_rate', 'Rejects'], ['VI-01', 'confidence', 'Confidence']] },
  info: { all: ['Sprocket lines', 'Four CNC hobbers cut the teeth; sprockets then pass the vision station which checks teeth and bore before induction hardening.',
    [['HB-01', 'spindle_vibration', 'HB-01 vibration'], ['HB-02', 'spindle_vibration', 'HB-02 vibration'], ['HB-03', 'spindle_vibration', 'HB-03 vibration'], ['HB-04', 'spindle_vibration', 'HB-04 vibration'], ['HB-04', 'bearing_temp', 'HB-04 bearing'], ['VI-01', 'reject_rate', 'Vision rejects']]] },
  watch: { all: 'Spindle vibration rising with bearing temperature on one hobber is a spindle bearing, not the hob: plan the bearing change before it seizes.' },
};

const boardHT = {
  title: '3D twin · heat treatment · induction, sealed quench and mesh belt · live', note: '3D model of the heat treatment shop (Blender), cutaway opens the furnace chambers, quench and induction guards; values from the furnace and induction PLCs, the oxygen probes and the hardness lab.',
  model: 'models/auto-ht.glb', heat, cutaway: true, tmax: 950, yaw: -0.55, pitch: 0.5, labels: labelsHT, flowCol,
  views: { all: { label: 'Heat treat', distK: 0.85 }, 'SQF-01': { label: 'SQF-01', assets: ['SQF-01'], distK: 1.1 }, 'MBF-01': { label: 'MBF-01', assets: ['MBF-01'], distK: 1.0 }, ih: { label: 'Induction', assets: ['IH-01', 'IH-02'], distK: 1.4 }, 'HL-01': { label: 'Lab', assets: ['HL-01'], distK: 1.8 } },
  tags: { 'SQF-01': 'Sealed quench furnace', 'MBF-01': 'Mesh belt furnace', 'IH-01': 'Induction cells', 'HL-01': 'Hardness lab' },
  calls: { all: [['IH-02', 'quench_flow', 'IH-02 quench flow'], ['IH-01', 'quench_flow', 'IH-01 quench flow'], ['SQF-01', 'carbon_potential', 'SQF carbon potential'], ['MBF-01', 'belt_current', 'Mesh belt current'], ['HL-01', 'case_depth', 'Case depth'], ['HL-01', 'surface_hrc', 'Surface hardness']],
    'SQF-01': [['SQF-01', 'zone_temp', 'Zone'], ['SQF-01', 'carbon_potential', 'Carbon potential'], ['SQF-01', 'energy', 'Energy']],
    'MBF-01': [['MBF-01', 'zone_temp', 'Zone'], ['MBF-01', 'carbon_potential', 'Carbon potential'], ['MBF-01', 'belt_current', 'Belt current']],
    ih: [['IH-01', 'quench_flow', 'IH-01 quench'], ['IH-01', 'coil_power', 'IH-01 coil'], ['IH-02', 'quench_flow', 'IH-02 quench'], ['IH-02', 'coil_power', 'IH-02 coil']],
    'HL-01': [['HL-01', 'surface_hrc', 'Surface hardness'], ['HL-01', 'case_depth', 'Case depth']] },
  info: { all: ['Heat treatment', 'Sprocket teeth are induction hardened; chain parts are carburised in the sealed quench furnace or hardened on the mesh belt line. The lab checks hardness and case depth every batch.',
    [['IH-01', 'quench_flow', 'IH-01 quench'], ['IH-02', 'quench_flow', 'IH-02 quench'], ['SQF-01', 'zone_temp', 'SQF zone'], ['SQF-01', 'carbon_potential', 'SQF carbon'], ['MBF-01', 'zone_temp', 'Mesh belt zone'], ['HL-01', 'case_depth', 'Case depth']]] },
  watch: { all: 'Quench flow below 16 L/min on an induction cell gives soft teeth that the lab only sees hours later: clean the quench ring filter at once.' },
};

const boardAsm = {
  title: '3D twin · chain assembly A · two lines, wear gauge and cameras · live', note: '3D model of chain assembly A (Blender); values from the line PLCs, the vision PCs and the wear and pitch gauge. Chains move on the benches; cameras show a lit lens.',
  model: 'models/auto-asm.glb', heat, cutaway: true, tmax: 80, yaw: -0.5, pitch: 0.5, labels: labelsAsm, flowCol,
  views: { all: { label: 'Assembly', distK: 0.8 }, 'CA-01': { label: 'CA-01', assets: ['CA-01'], distK: 1.1 }, 'CA-02': { label: 'CA-02', assets: ['CA-02'], distK: 1.1 }, 'VI-02': { label: 'Vision', assets: ['VI-02'], distK: 1.5 }, 'CG-01': { label: 'Gauge', assets: ['CG-01'], distK: 1.6 }, 'KIT-01': { label: 'Kits', assets: ['KIT-01'], distK: 1.8 } },
  tags: { 'CA-01': 'Chain line A', 'CA-02': 'Chain line B', 'CG-01': 'Wear and pitch gauge', 'KIT-01': 'Kit packing camera' },
  calls: { all: [['CA-01', 'speed', 'Line A speed'], ['CA-02', 'speed', 'Line B speed'], ['CG-01', 'elongation', 'Elongation'], ['CG-01', 'pitch_dev', 'Pitch deviation'], ['VI-02', 'reject_rate', 'Chain vision rejects'], ['KIT-01', 'kit_err', 'Kit errors']],
    'CA-01': [['CA-01', 'speed', 'Speed'], ['CA-01', 'rivet_force', 'Rivet force'], ['CA-01', 'energy', 'Energy']], 'CA-02': [['CA-02', 'speed', 'Speed'], ['CA-02', 'rivet_force', 'Rivet force'], ['CA-02', 'energy', 'Energy']],
    'VI-02': [['VI-02', 'reject_rate', 'Rejects'], ['VI-02', 'confidence', 'Confidence']], 'CG-01': [['CG-01', 'elongation', 'Elongation'], ['CG-01', 'pitch_dev', 'Pitch deviation']], 'KIT-01': [['KIT-01', 'kit_err', 'Kit errors'], ['KIT-01', 'label_ok', 'Labels OK']] },
  info: { all: ['Chain assembly A', 'Plates, pins, bushes and rollers are assembled and riveted on two lines; the camera checks every link, the gauge stretches and measures each chain, and the kit camera checks each kit before it is sealed.',
    [['CA-01', 'speed', 'Line A speed'], ['CA-02', 'speed', 'Line B speed'], ['CG-01', 'elongation', 'Elongation'], ['VI-02', 'reject_rate', 'Vision rejects'], ['KIT-01', 'kit_err', 'Kit errors'], ['KIT-01', 'label_ok', 'Labels OK']]] },
  flows: [['Chain', 'product']],
};

const boardUtil = {
  title: '3D twin · compressor room and power · live', note: 'The two 132 kW screw compressors with receiver and the plant air header, and the 2.5 MVA transformer with its panel.',
  model: 'models/auto-util.glb', heat, cutaway: true, tmax: 110, yaw: -0.5, pitch: 0.5, labels: labelsUtil, flowCol,
  views: { all: { label: 'Utilities', distK: 0.9 }, 'AC-01': { label: 'AC-01', assets: ['AC-01'], distK: 1.6 }, 'AC-02': { label: 'AC-02', assets: ['AC-02'], distK: 1.6 }, 'TR-01': { label: 'Power', assets: ['TR-01'], distK: 1.4 } },
  tags: { 'AC-01': 'Compressor 1 · 132 kW', 'AC-02': 'Compressor 2 · 132 kW', 'TR-01': 'Transformer 2.5 MVA' },
  calls: { all: [['AC-02', 'oil_temp', 'AC-02 oil'], ['AC-01', 'oil_temp', 'AC-01 oil'], ['AC-01', 'pressure', 'Header pressure'], ['AC-02', 'load', 'AC-02 load'], ['TR-01', 'load', 'TR load'], ['TR-01', 'oil_temp', 'TR oil']],
    'AC-01': [['AC-01', 'pressure', 'Pressure'], ['AC-01', 'load', 'Load'], ['AC-01', 'power', 'Power'], ['AC-01', 'oil_temp', 'Oil']], 'AC-02': [['AC-02', 'pressure', 'Pressure'], ['AC-02', 'load', 'Load'], ['AC-02', 'power', 'Power'], ['AC-02', 'oil_temp', 'Oil']],
    'TR-01': [['TR-01', 'load', 'Load'], ['TR-01', 'oil_temp', 'Oil']] },
  info: { all: ['Compressor room and power', 'Two screw compressors feed the receiver and the plant header; the transformer supplies the whole plant.',
    [['AC-01', 'power', 'AC-01 power'], ['AC-02', 'power', 'AC-02 power'], ['AC-01', 'pressure', 'Header pressure'], ['AC-02', 'oil_temp', 'AC-02 oil'], ['TR-01', 'load', 'TR load'], ['TR-01', 'oil_temp', 'TR oil']]] },
  flows: [['Compressed air', 'air']],
  watch: { all: 'Compressor oil temperature rising at the same load is a fouled oil cooler: clean it before the compressor trips on high temperature.' },
};

export default gltfBoards({ 'twin-auto-press': boardPress, 'twin-auto-sprocket': boardSpr, 'twin-auto-ht': boardHT, 'twin-auto-asm': boardAsm, 'twin-auto-util': boardUtil });
