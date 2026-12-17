/* Oral solid dosage block: the whole process in one 3D twin, a real model made in Blender
   (web/scripts/blender/pharma_formulation.py) and drawn with three.js (twin-gltf.jsx). Granulation train 1 (RMG and
   fluid bed dryer), the bin blender, the compression suite (three tablet presses), the auto coater, two blister pack
   lines with vision, cartonator, serialisation and case packer, plus the AHUs, purified water loop, compressed air and
   incomer. Cleanroom suites are glass-walled rooms; Cutaway opens the block, the granulator, dryer and coater. */
import { gltfBoards } from './twin-gltf.jsx';

const tmp = (a, tg, d) => V => V.r(a, tg, d);
const flowCol = { pulp: '#c8a15a', air: '#9fc4e0', water: '#4f9fd6' };
/* thermal values per heat key (°C) */
const heat = {
  rmg: tmp('RMG-01', 'product_temp', 30), fbd: tmp('FBD-01', 'exhaust_temp', 40), cot: tmp('COT-01', 'exhaust_temp', 42),
  seal: (V, a) => V.r(a, 'seal_temp', 165), ahu: () => 16, comp: () => 70, xfmr: () => 55,
};
/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-20, 0, 3.4], 'RMG', 'RMG-01', 1], [[-14, 0, 4.4], 'Fluid bed dryer', 'FBD-01', 1], [[-4.5, 0, 4.4], 'Bin blender', 'BB-01', 1],
  [[2, 0, 3.4], 'TP-01', 'TP-01', 1], [[7, 0, 3.4], 'TP-02', 'TP-02', 1], [[12, 0, 3.4], 'TP-03', 'TP-03', 1], [[21, 0, 3.4], 'Coater', 'COT-01', 1],
  [[-10, 12, 2.6], 'BL-01', 'BL-01', 1], [[-2.6, 12, 2.6], 'Vision', 'VIS-01', 1], [[4.5, 12, 2.4], 'Cartonator', 'CT-01', 1], [[9, 12, 2.4], 'Serialisation', 'SER-01', 1], [[14, 12, 2.6], 'Case packer', 'CP-01', 1],
  [[-10, 19, 2.6], 'BL-02', 'BL-02', 1], [[-2.6, 19, 2.6], 'Vision', 'VIS-02', 1],
  [[6, -11, 3.0], 'AHU-03', 'AHU-03'], [[21, -11, 3.0], 'AHU-05', 'AHU-05'], [[-6, -11, 3.0], 'AHU-07', 'AHU-07'],
  [[32, -10, 4.0], 'Purified water', 'PW-01'], [[31, 2, 2.2], 'Air compressors', 'ACP-01'], [[34, 16, 3.4], 'Incomer', 'MDB-01'],
];
const board = {
  title: '3D twin · oral solid dosage block · granulation to case · live', note: '3D model of the block from the layout (Blender); values from the machines, BMS and EMS. Presses, blender, granulator and coater turn. Cutaway (on) opens the block roof and walls, the granulator, the fluid bed dryer and the coater pan.',
  model: 'models/pharma-formulation.glb', heat, labels, flowCol, cutaway: true, yaw: -0.5, pitch: 0.6, tmax: 180,
  spinOn: (a, V) => (a === 'BB-01' ? V.r('BB-01', 'speed', 10) > 0.5 : true),
  views: { all: { label: 'Block', distK: 0.85 }, gran: { label: 'Granulate', assets: ['RMG-01', 'FBD-01'], distK: 1.3 }, blend: { label: 'Blending', assets: ['BB-01'], distK: 2.2 }, comp: { label: 'Presses', assets: ['TP-01', 'TP-02', 'TP-03'], distK: 1.3 },
    coat: { label: 'Coating', assets: ['COT-01'], distK: 1.8 }, pk1: { label: 'Pack 1', assets: ['BL-01', 'VIS-01', 'CT-01', 'SER-01', 'CP-01'], distK: 1.0 }, pk2: { label: 'Pack 2', assets: ['BL-02', 'VIS-02', 'CT-02', 'SER-02'], distK: 1.0 },
    util: { label: 'Utilities', assets: ['AHU-03', 'AHU-05', 'AHU-07', 'PW-01', 'ACP-01', 'ACP-02', 'MDB-01'], distK: 0.9 } },
  tags: { gran: 'Granulation train 1', blend: 'Bin blender', comp: 'Compression suite', coat: 'Auto coater', pk1: 'Pack line 1 · Alu-PVC', pk2: 'Pack line 2 · Alu-Alu', util: 'AHUs, purified water, oil-free air, incomer 2.5 MVA' },
  calls: {
    all: [['TP-02', 'weight_rsd', 'TP-02 weight RSD'], ['TP-02', 'main_force', 'TP-02 main force'], ['COT-01', 'exhaust_temp', 'Coater exhaust'], ['BL-01', 'seal_temp', 'BL-01 seal temp'], ['VIS-01', 'reject_rate', 'Vision rejects'], ['FBD-01', 'lod', 'FBD LOD']],
    gran: [['RMG-01', 'impeller_power', 'Impeller power'], ['RMG-01', 'binder_rate', 'Binder rate'], ['FBD-01', 'inlet_temp', 'Inlet'], ['FBD-01', 'exhaust_temp', 'Exhaust'], ['FBD-01', 'lod', 'LOD']],
    blend: [['BB-01', 'speed', 'Speed'], ['BB-01', 'blend_rsd', 'Blend RSD'], ['BB-01', 'power', 'Power']],
    comp: [['TP-01', 'weight_rsd', 'TP-01 weight RSD'], ['TP-02', 'weight_rsd', 'TP-02 weight RSD'], ['TP-02', 'main_force', 'TP-02 force'], ['TP-02', 'hardness', 'TP-02 hardness'], ['TP-03', 'turret_speed', 'TP-03 turret']],
    coat: [['COT-01', 'inlet_temp', 'Inlet'], ['COT-01', 'exhaust_temp', 'Exhaust'], ['COT-01', 'spray_rate', 'Spray rate'], ['COT-01', 'pan_speed', 'Pan speed'], ['COT-01', 'airflow', 'Airflow']],
    pk1: [['BL-01', 'seal_temp', 'Seal temp'], ['BL-01', 'oee', 'OEE'], ['VIS-01', 'reject_rate', 'Vision rejects'], ['CT-01', 'microstops', 'Cartonator stops'], ['SER-01', 'read', 'Code read']],
    pk2: [['BL-02', 'seal_temp', 'Seal temp'], ['BL-02', 'oee', 'OEE'], ['VIS-02', 'reject_rate', 'Vision rejects'], ['CT-02', 'microstops', 'Cartonator stops'], ['SER-02', 'agg_err', 'Aggregation errors']],
    util: [['AHU-03', 'room_dp', 'Compression room dP'], ['AHU-05', 'rh', 'Coating room RH'], ['PW-01', 'conductivity', 'PW conductivity'], ['PW-01', 'toc', 'PW TOC'], ['ACP-01', 'dew_point', 'Air dew point'], ['MDB-01', 'load', 'Plant load']],
  },
  info: { all: ['Oral solid dosage block', 'Wet granulation in the RMG and fluid bed dryer, blending in the bin blender, compression on three presses, film coating, and blister packing on two lines with vision, serialisation and case packing. Cleanroom suites run under their own AHUs.',
    [['TP-02', 'weight_rsd', 'TP-02 weight RSD'], ['COT-01', 'exhaust_temp', 'Coater exhaust'], ['BL-01', 'oee', 'Pack line 1 OEE'], ['BL-02', 'oee', 'Pack line 2 OEE'], ['PW-01', 'conductivity', 'PW conductivity'], ['AHU-03', 'room_dp', 'Compression room dP']]] },
  flows: [['Air', 'air'], ['Purified water', 'water'], ['Granules', 'pulp']],
  watch: { all: 'Tablet weight RSD rising with main force swinging is poor flow from the hopper: check the granule LOD from the fluid bed first. Coater exhaust falling below its band with spray rate steady makes sticky, twinned tablets.' },
};
export default gltfBoards({ 'twin-osd': board });
