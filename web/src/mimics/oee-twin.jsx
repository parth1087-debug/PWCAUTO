/* Factory OEE: 3D twins of the bottle line (rinser to case packer with both cameras, in one twin), the CNC cell
   (five machines), the moulding bay (four IMMs and the part camera), the packaging line (flow-wrapper to robot
   palletiser), the two pipe extrusion lines and the utilities. Real models made in Blender (web/scripts/blender/oee.py,
   one GLB per area) drawn with three.js (twin-gltf.jsx). Cutaway (on) opens the halls and the machine guards;
   asset colours follow each machine's live state. */
import { gltfBoards } from './twin-gltf.jsx';

const CN = [['CNC-01', -9, 3, 0, 'VMC 1 · op 10'], ['CNC-02', -3, 3, 0, 'VMC 2 · op 20'], ['CNC-03', 3.5, 3, 0, 'HMC 3 · bores'], ['CNC-04', -6, -4, 1, 'Turning 4'], ['CNC-05', 1, -4, 1, 'Turning 5']];
const IM = [['IMM-01', -14, 1.0, '250 t · closures'], ['IMM-02', -2, 1.0, '250 t · closures'], ['IMM-03', 11, 1.3, '450 t · housings'], ['IMM-04', 24, 0.8, '150 t · inserts']];

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  spindle: (V, a) => 28 + V.r(a, 'spindle_load', 58) * 0.45, barrel: (V, a) => (a && a.startsWith('IMM') ? V.r(a, 'barrel_z3', 232) : 205 + V.r(a, 'melt_p', 182) * 0.08),
  mould: (V, a) => V.r(a, 'mould_temp', 52), die: (V, a) => 215 + V.r(a, 'melt_p', 182) * 0.05, vac: () => 22, bell: () => 140, seal: V => V.r('PK-01', 'seal_temp', 172),
  comp: () => 78, evap: V => V.r('CH-01', 'supply', 12), cond: () => 34, xfmr: () => 58, bus: V => 35 + V.r('MDB-01', 'load', 2350) / 100,
};
const flowCol = { product: '#8f969d', water: '#3f93d6', pipe: '#2b3138', air: '#a9cbe8', chw: '#4fb3d9', power: '#f2c14e' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsBottle = [[[-20, 0, 3.9], 'Rinser', 'RIN-01'], [[-12, 0, 5.2], 'Filler', 'FIL-01'], [[-5, 0, 4], 'Capper', 'CAP-01'], [[3, 0, 3.6], 'Labeller', 'LAB-01'],
  [[-1.5, -3.2, 2.9], 'Fill camera', 'VIS-01', 1], [[7, -3.2, 2.9], 'Label camera', 'VIS-02', 1], [[14, 0, 3.3], 'Case packer', 'CPK-01']];
const labelsCnc = CN.map(([a, x, y]) => [[x, y, 3.6], a, a]);
const labelsImm = IM.map(([a, x, s]) => [[x, 0, 3.2 * s], a, a]).concat([[[4.4, -1.6, 2.8], 'Part camera', 'VIS-03', 1]]);
const labelsPack = [[[-9, 0, 2.4], 'Flow-wrapper', 'PK-01'], [[-3, 0, 2.7], 'Seal camera', 'VIS-04', 1], [[1.2, 0, 2.2], 'Checkweigher', 'CWG-01', 1], [[8.5, 0, 2.7], 'Cartoner', 'CTN-01'], [[20.5, 1.6, 3.6], 'Palletiser', 'PAL-01']];
const labelsExt = [[[5.5, -3.2, 2.6], 'Line 1 · HDPE', 'EXL-01'], [[5.5, 3.2, 2.6], 'Line 2 · PVC', 'EXL-02'], [[13, -3.2, 2], 'Vacuum tank', 'EXL-01', 1], [[29.5, -3.2, 2], 'Haul-off', 'EXL-01', 1]];
const labelsUtil = [[[-5, 2, 3.0], 'Compressor', 'AC-01'], [[4, 2.6, 2.6], 'Chiller', 'CH-01'], [[13.2, 4.6, 2.8], 'LT incomer', 'MDB-01']];

const cncCalls = a => [[a, 'oee', 'OEE'], [a, 'cycle', 'Cycle time'], [a, 'spindle_load', 'Spindle load'], [a, 'vib', 'Vibration'], [a, 'parts', 'Parts this shift']];
const cncViews = { all: { label: 'Cell', distK: 0.9 } }; const cncTags = { qc: 'Inspection and CMM' }; const cncCallsAll = {};
CN.forEach(([a, , , , l]) => { const k = a.toLowerCase(); cncViews[k] = { label: a, assets: [a], distK: 1.6 }; cncTags[k] = l; cncCallsAll[k] = cncCalls(a); });
const immCalls = a => [[a, 'oee', 'OEE'], [a, 'cycle', 'Cycle'], [a, 'rejects', 'Rejects'], [a, 'barrel_z3', 'Barrel zone 3'], [a, 'mould_temp', 'Mould temp']];
const immViews = { all: { label: 'Bay', distK: 0.9 } }; const immTags = { vis: 'Part camera' }; const immCallsAll = { vis: [['VIS-03', 'insp', 'Inspected'], ['VIS-03', 'reject_rate', 'Reject rate'], ['IMM-02', 'rejects', 'IMM 2 rejects']] };
IM.forEach(([a, , , l]) => { const k = a.toLowerCase(); immViews[k] = { label: a, assets: [a], distK: 1.3 }; immTags[k] = l; immCallsAll[k] = immCalls(a); });
immViews.vis = { label: 'Camera', assets: ['VIS-03'], distK: 2.2 };
const exCalls = a => [[a, 'oee', 'OEE'], [a, 'speed', 'Line speed'], [a, 'melt_p', 'Melt pressure'], [a, 'wt_dev', 'Weight deviation'], [a, 'load', 'Motor load']];

const bottleBoard = {
  title: '3D twin · bottle line 1 · 1 L PET at 250 bpm · rinser to case packer · live', note: '3D model of the whole line (Blender): the carousels turn with their bottles, empty, filled, capped and labelled; values from the machines and both camera stations. Cutaway opens the hall and the machine guards.',
  model: 'models/oee-bottle.glb', heat, flowCol, cutaway: true, labels: labelsBottle, yaw: -0.5, pitch: 0.55, tmax: 80,
  views: { all: { label: 'Whole line', distK: 0.95 }, rin: { label: 'Rinser', assets: ['RIN-01'], distK: 1.4 }, fil: { label: 'Filler', assets: ['FIL-01'], distK: 1.2 }, cap: { label: 'Capper', assets: ['CAP-01'], distK: 1.5 },
    vis1: { label: 'Fill cam', assets: ['VIS-01'], distK: 2.0 }, lab: { label: 'Labeller', assets: ['LAB-01'], distK: 1.4 }, vis2: { label: 'Label cam', assets: ['VIS-02'], distK: 2.0 }, cpk: { label: 'Packer', assets: ['CPK-01'], distK: 1.0 } },
  tags: { rin: 'Rinser', fil: 'Filler · 40 valves', cap: 'Capper · 12 heads', lab: 'Labeller', vis1: 'Fill level and cap camera', vis2: 'Label and code camera', cpk: 'Case packer', infeed: 'Air conveyor from blow moulder' },
  calls: { all: [['FIL-01', 'oee', 'Filler OEE'], ['FIL-01', 'minor_stops', 'Filler minor stops'], ['FIL-01', 'underfill', 'Underfill'], ['CAP-01', 'torque', 'Cap torque'], ['VIS-02', 'reject_rate', 'Label rejects'], ['CPK-01', 'jams', 'Case packer jams']],
    rin: [['RIN-01', 'bpm', 'Speed'], ['RIN-01', 'water_p', 'Water pressure']], fil: [['FIL-01', 'oee', 'OEE'], ['FIL-01', 'bpm', 'Speed'], ['FIL-01', 'minor_stops', 'Minor stops'], ['FIL-01', 'underfill', 'Underfill'], ['FIL-01', 'bowl_lvl', 'Bowl level']],
    cap: [['CAP-01', 'bpm', 'Speed'], ['CAP-01', 'torque', 'Torque'], ['CAP-01', 'rejects', 'Rejects']], vis1: [['VIS-01', 'insp', 'Inspected'], ['VIS-01', 'reject_rate', 'Reject rate']],
    lab: [['LAB-01', 'bpm', 'Speed'], ['LAB-01', 'label_rej', 'Label rejects'], ['LAB-01', 'reel', 'Reel left']], vis2: [['VIS-02', 'insp', 'Inspected'], ['VIS-02', 'reject_rate', 'Reject rate']], cpk: [['CPK-01', 'oee', 'OEE'], ['CPK-01', 'cpm', 'Cases/min'], ['CPK-01', 'jams', 'Jams']] },
  info: { all: ['Bottle line 1 · 1 L PET', 'Empty bottles come on the air conveyor from the blow moulder, are rinsed, filled on a 40-valve filler, capped on a 12-head capper, checked for fill level and cap, labelled, checked for label and code, and packed in cases.',
    [['FIL-01', 'oee', 'Filler OEE'], ['FIL-01', 'bpm', 'Filler speed'], ['FIL-01', 'minor_stops', 'Minor stops'], ['VIS-01', 'reject_rate', 'Fill camera rejects'], ['VIS-02', 'reject_rate', 'Label camera rejects'], ['CPK-01', 'oee', 'Case packer OEE']]] },
  flows: [['Product', 'water'], ['Bottles', 'product']], flowNote: 'Bottles: clear empty, green filled, red cap, blue label',
  watch: { all: 'The filler is the bottleneck: every minor stop there is lost output for the whole line. Minor stops at the filler with a low bowl level point upstream at product supply; with a full out-feed they point at the capper or the case packer backing up.' },
};

const cncBoard = {
  title: '3D twin · CNC cell · gearbox housings and shafts · live', note: '3D model of five machines of the cell (Blender): VMCs, the HMC and two turning centres. Cutaway opens the guards; colours follow each machine’s live state, Thermal shows the spindle heads.',
  model: 'models/oee-cnc.glb', heat, flowCol, cutaway: true, labels: labelsCnc, yaw: -0.55, pitch: 0.6, tmax: 80,
  views: cncViews, tags: cncTags,
  calls: { all: [['CNC-03', 'oee', 'HMC 3 OEE'], ['CNC-03', 'cycle', 'HMC 3 cycle'], ['CNC-03', 'spindle_load', 'HMC 3 spindle load'], ['CNC-01', 'oee', 'VMC 1 OEE'], ['CNC-04', 'oee', 'Turning 4 OEE'], ['CNC-05', 'parts', 'Turning 5 parts']], ...cncCallsAll },
  info: { all: ['CNC cell · gearbox parts', 'Housings go VMC 1 (op 10) → VMC 2 (op 20) → HMC 3 (bores); shafts are turned on turning centres 4 and 5. HMC 3 is the cell bottleneck: its cycle time sets the housing output.',
    [['CNC-03', 'oee', 'HMC 3 OEE'], ['CNC-03', 'cycle', 'HMC 3 cycle time'], ['CNC-01', 'oee', 'VMC 1 OEE'], ['CNC-02', 'oee', 'VMC 2 OEE'], ['CNC-04', 'oee', 'Turning 4 OEE'], ['CNC-05', 'oee', 'Turning 5 OEE']]] },
  flows: [], watch: { all: 'A cycle time creeping up on the bottleneck machine with spindle load rising is tool wear: change the tool at the next part, not at breakage. Vibration rising with no load change points at the spindle bearings.' },
};

const immBoard = {
  title: '3D twin · moulding bay · caps, closures and housings · live', note: '3D model of the four injection moulding machines with dryers and mould temperature controllers (Blender); cutaway opens the guards. Thermal shows barrel and mould heat.',
  model: 'models/oee-imm.glb', heat, flowCol, cutaway: true, labels: labelsImm, yaw: -0.55, pitch: 0.55, tmax: 260,
  views: immViews, tags: immTags,
  calls: { all: [['IMM-02', 'rejects', 'IMM 2 rejects'], ['IMM-02', 'barrel_z3', 'IMM 2 barrel zone 3'], ['IMM-02', 'oee', 'IMM 2 OEE'], ['VIS-03', 'reject_rate', 'Camera rejects'], ['IMM-03', 'cycle', 'IMM 3 cycle'], ['IMM-01', 'oee', 'IMM 1 OEE']], ...immCallsAll },
  info: { all: ['Moulding bay', 'Two 250 t machines run 32-cavity closure moulds, the 450 t machine moulds housings and the 150 t machine inserts. The part camera checks closures from IMM 2 for short shots, flash and black specks.',
    [['IMM-02', 'oee', 'IMM 2 OEE'], ['IMM-02', 'rejects', 'IMM 2 rejects'], ['VIS-03', 'reject_rate', 'Camera rejects'], ['IMM-01', 'oee', 'IMM 1 OEE'], ['IMM-03', 'oee', 'IMM 3 OEE'], ['IMM-04', 'oee', 'IMM 4 OEE']]] },
  flows: [], watch: { all: 'Rejects rising with barrel zone 3 above its band are degraded material or burnt specks; flash with normal temperatures is a worn mould parting line. Cycle time creeping up with mould temperature rising points at the chiller or blocked mould cooling channels.' },
};

const packBoard = {
  title: '3D twin · packaging line 1 · flow-wrap to pallet · live', note: '3D model of the whole line (Blender): packs go through the seal and print camera, the checkweigher and the cartoner to the robot palletiser. Thermal shows the sealing jaws.',
  model: 'models/oee-pack.glb', heat, flowCol, cutaway: true, labels: labelsPack, yaw: -0.5, pitch: 0.55, tmax: 200,
  views: { all: { label: 'Whole line', tgt: [1, 0, 1], dist: 40 }, pk: { label: 'Wrapper', assets: ['PK-01'], distK: 1.3 }, vis: { label: 'Camera', assets: ['VIS-04'], distK: 2.4 }, cwg: { label: 'Checkweigher', assets: ['CWG-01'], distK: 2.0 },
    ctn: { label: 'Cartoner', assets: ['CTN-01'], distK: 1.3 }, pal: { label: 'Palletiser', assets: ['PAL-01'], distK: 1.2 } },
  tags: { pk: 'Flow-wrapper', vis: 'Seal and print camera', cwg: 'Checkweigher', ctn: 'Cartoner', pal: 'Robot palletiser', infeed: 'Product infeed' },
  calls: { all: [['PK-01', 'oee', 'Wrapper OEE'], ['PK-01', 'seal_temp', 'Seal temperature'], ['PK-01', 'seal_rej', 'Seal rejects'], ['VIS-04', 'reject_rate', 'Camera rejects'], ['CWG-01', 'rej', 'Checkweigher rejects'], ['PAL-01', 'oee', 'Palletiser OEE']],
    pk: [['PK-01', 'oee', 'OEE'], ['PK-01', 'ppm', 'Packs/min'], ['PK-01', 'seal_temp', 'Seal temp'], ['PK-01', 'seal_rej', 'Seal rejects']], vis: [['VIS-04', 'insp', 'Inspected'], ['VIS-04', 'reject_rate', 'Reject rate'], ['PK-01', 'seal_temp', 'Seal temp']],
    cwg: [['CWG-01', 'mean_wt', 'Mean giveaway'], ['CWG-01', 'rej', 'Rejects']], ctn: [['CTN-01', 'oee', 'OEE'], ['CTN-01', 'cpm', 'Cartons/min'], ['CTN-01', 'jams', 'Jams']], pal: [['PAL-01', 'oee', 'OEE'], ['PAL-01', 'layers', 'Layers'], ['PAL-01', 'faults', 'Faults']] },
  info: { all: ['Packaging line 1', 'Product is flow-wrapped, checked for seal and print by the camera, weighed, cartoned and stacked on pallets by the robot. The wrapper sets the line speed.',
    [['PK-01', 'oee', 'Wrapper OEE'], ['PK-01', 'ppm', 'Wrapper speed'], ['PK-01', 'seal_temp', 'Seal temperature'], ['VIS-04', 'reject_rate', 'Camera rejects'], ['CTN-01', 'oee', 'Cartoner OEE'], ['PAL-01', 'oee', 'Palletiser OEE']]] },
  flows: [], watch: { all: 'Seal rejects at the camera rising while the seal jaw temperature drifts below its band is a heater or thermocouple fault, not the film. Checkweigher giveaway creeping up means the filler upstream needs a weight correction.' },
};

const extBoard = {
  title: '3D twin · pipe extrusion · HDPE and PVC lines · live', note: '3D model of both lines from doser to belling table (Blender); cutaway opens the tank lids. Thermal shows barrel and die heat.',
  model: 'models/oee-ext.glb', heat, flowCol, cutaway: true, labels: labelsExt, yaw: -0.5, pitch: 0.55, tmax: 260,
  views: { all: { label: 'Both lines', distK: 0.9 }, 'exl-01': { label: 'Line 1', assets: ['EXL-01'], distK: 0.9 }, 'exl-02': { label: 'Line 2', assets: ['EXL-02'], distK: 0.9 } },
  tags: { 'exl-01': 'Line 1 · HDPE 110 mm', 'exl-02': 'Line 2 · PVC 75 mm' },
  calls: { all: [['EXL-01', 'wt_dev', 'Line 1 weight deviation'], ['EXL-01', 'melt_p', 'Line 1 melt pressure'], ['EXL-01', 'oee', 'Line 1 OEE'], ['EXL-02', 'oee', 'Line 2 OEE'], ['EXL-02', 'speed', 'Line 2 speed']], 'exl-01': exCalls('EXL-01'), 'exl-02': exCalls('EXL-02') },
  info: { all: ['Pipe extrusion', 'Line 1 extrudes 110 mm HDPE pipe and line 2 75 mm PVC pipe. Each line has a gravimetric doser, extruder, die, vacuum sizing tank, spray cooling, haul-off and cutter.',
    [['EXL-01', 'oee', 'Line 1 OEE'], ['EXL-01', 'wt_dev', 'Line 1 weight deviation'], ['EXL-01', 'melt_p', 'Line 1 melt pressure'], ['EXL-02', 'oee', 'Line 2 OEE'], ['EXL-02', 'wt_dev', 'Line 2 weight deviation'], ['EXL-02', 'load', 'Line 2 motor load']]] },
  flows: [], watch: { all: 'Weight deviation drifting with melt pressure is a screen pack filling up or a doser calibration drift: overweight pipe is giveaway, underweight is scrap.' },
};

const utilBoard = {
  title: '3D twin · utilities · air, chilled water and power · live', note: '3D model of the utility room (Blender): the 132 kW screw compressor and receiver, the 120 TR process chiller and the main LT incomer. Cutaway opens the room and the incomer panels.',
  model: 'models/oee-util.glb', heat, flowCol, cutaway: true, labels: labelsUtil, yaw: -0.55, pitch: 0.55, tmax: 100,
  views: { all: { label: 'Utilities', distK: 1.0 }, ac: { label: 'Compressor', assets: ['AC-01'], distK: 1.2 }, ch: { label: 'Chiller', assets: ['CH-01'], distK: 1.2 }, mdb: { label: 'Incomer', assets: ['MDB-01'], distK: 1.1 } },
  tags: { ac: 'Screw compressor 1 · 132 kW', ch: 'Process chiller · 120 TR', mdb: 'Main LT incomer' },
  calls: { all: [['AC-01', 'pressure', 'Air pressure'], ['AC-01', 'kw', 'Compressor power'], ['CH-01', 'supply', 'Chilled water supply'], ['CH-01', 'kw', 'Chiller power'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']],
    ac: [['AC-01', 'pressure', 'Pressure'], ['AC-01', 'kw', 'Power']], ch: [['CH-01', 'supply', 'Supply'], ['CH-01', 'kw', 'Power']], mdb: [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']] },
  info: { all: ['Utilities', 'Compressed air for the packaging and moulding machines, chilled water for the moulds and the extruder cooling, and the main LT incomer for the whole factory.',
    [['AC-01', 'pressure', 'Air pressure'], ['CH-01', 'supply', 'Chilled water'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor'], ['AC-01', 'kw', 'Compressor power'], ['CH-01', 'kw', 'Chiller power']]] },
  flows: [['Compressed air', 'air'], ['Chilled water', 'chw']], watch: { all: 'Air pressure sagging at full compressor load means demand has outgrown supply or there is a big leak. Chilled water supply rising with the chiller at full power slows every moulding cycle.' },
};

export default gltfBoards({ 'twin-bottle': bottleBoard, 'twin-cnc': cncBoard, 'twin-imm': immBoard, 'twin-pack': packBoard, 'twin-extrusion': extBoard, 'twin-util': utilBoard });
