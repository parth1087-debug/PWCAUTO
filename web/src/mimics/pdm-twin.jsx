/* Smart Reliability (process plant with captive boiler): three 3D twins of the 50 monitored machines, real models made
   in Blender (web/scripts/blender/pdm.py, one GLB per board) and drawn with three.js (twin-gltf.jsx).
   Boiler house and coal: coal yard, five belt conveyors through the crusher house and junction tower to the bunkers,
   crusher, hammer mill, bucket elevator and screw feeder for limestone, the boiler with its FD, PA and two ID fans,
   the ESP and stack, and three boiler feed pumps under the deaerator. Utilities: four tower cells and four CW pumps,
   three air compressors, two centrifugal chillers with their pumps, the raw water and fire hydrant pumps.
   Process: four process air blowers, two reactors with agitators and vacuum pumps, the slurry mixer, two extruders
   with their gearboxes and the ETP aeration blowers, clarifier, sludge and treated water pumps. */
import { gltfBoards } from './twin-gltf.jsx';

const flowCol = { coal: '#2e2f33', air: '#a9cbe8', gasf: '#8e969e', water: '#3f93d6', steam: '#e0643f', hot: '#e8834a', chw: '#5aa3c8', gas: '#9aa4ae', chem: '#c8a15a' };
const r = (a, t, d) => V => V.r(a, t, d);
const brg = (V, a) => V.r(a, 'temp', 55);

/* thermal values per heat key (°C); name tags: [point, label, asset, near (only when close), cutaway only] */
const heatBoiler = { fur: () => 880, flame: () => 1000, casing: () => 70, bp: () => 380, gas: () => 150, stack: () => 140, fan: brg };
const labelsBoiler = [
  [[-32, 0, 5.5], 'Coal yard', 'BC-01'], [[-10, 0, 10], 'Crusher house', 'CR-01', 1], [[8, 0, 17], 'Junction tower', 'BC-02', 1], [[24, 0, 29.5], 'Bunkers', 'BC-04'],
  [[3.6, 10, 18.4], 'Bucket elevator', 'BE-01', 1], [[36, 0, 31], 'Boiler and drum', null], [[36, 0, 5], 'Furnace', null, 1, 1], [[54, 0, 16.4], 'ESP', null],
  [[62, 4.5, 5.4], 'ID-02', 'ID-02', 1], [[34, -15, 4.4], 'FD fan', 'FD-01', 1], [[27, -15, 3.4], 'PA fan', 'PA-01', 1], [[70, 0, 42], 'Stack', null], [[31, 14, 12], 'Deaerator and BFPs', 'BFP-02', 1],
];
const heatUtil = { ct: () => 36, comp: (V, a) => V.r(a, 'temp', 80), chw: () => 8 };
const labelsUtil = [[[4.4, 16, 7.4], 'CTF-02', 'CTF-02', 1], [[8, 7, 2.6], 'CWP-03', 'CWP-03', 1], [[31, 6, 2.8], 'AC-02', 'AC-02', 1], [[10, -8, 3.6], 'Chillers', 'CH-01', 1], [[40, -9, 1.8], 'Raw water', 'RWP-01', 1]];
const heatProc = { blower: brg, rx: () => 140, barrel: () => 220, gb: (V, a) => V.r(a, 'temp', 60) };
const labelsProc = [[[12, 7.2, 3.6], 'BL-04', 'BL-04', 1], [[30, 0, 11.4], 'MX-02', 'MX-02', 1], [[22, 0, 11.4], 'MX-01', 'MX-01', 1], [[40, 0, 6.6], 'Slurry mixer', 'MX-03', 1],
  [[3.8, -6, 2.6], 'GB-EX1', 'GB-EX1', 1], [[11, -11, 3.0], 'Extruder 2', 'EX-02', 1], [[36, -10, 2.2], 'Aeration basin', 'AB-01', 1], [[50, -10, 3.4], 'Clarifier', 'SP-01', 1]];

/* ================= boiler house and coal handling ================= */
const boilerBoard = {
  title: '3D twin · boiler house and coal handling · live', note: '3D model of the steam plant (Blender): coal yard, crusher house, five belt conveyors to the bunkers, the limestone elevator, the boiler with its FD, PA and two ID fans, ESP and stack, and three boiler feed pumps. Values from the wireless tri-axial vibration sensors on every machine.',
  model: 'models/pdm-boiler.glb', heat: heatBoiler, labels: labelsBoiler, flowCol, cutaway: true, yaw: -0.5, pitch: 0.5, tmax: 1000,
  glows: [[34, -2, 3], [38, 2, 3.4], [36, 0, 5]], glowSize: 8, plumes: [[[70, 0, 41], 4, 2.6]],
  views: { all: { label: 'Boiler house', tgt: [16, 0, 8], dist: 116 }, coal: { label: 'Coal handling', assets: ['BC-01', 'BC-02', 'BC-03', 'BC-04', 'BC-05', 'CR-01', 'HM-01'], tgt: [2, 0, 8], dist: 72 },
    lime: { label: 'Limestone', assets: ['SC-01', 'BE-01'] }, fans: { label: 'Fans', assets: ['ID-01', 'ID-02', 'FD-01', 'PA-01'], tgt: [48, -5, 3], dist: 64 }, bfp: { label: 'Feed pumps', assets: ['BFP-01', 'BFP-02', 'BFP-03'] } },
  tags: { coal: 'Coal handling', lime: 'Limestone', fans: 'Fans, ESP and stack', bfp: 'Feed pumps' },
  calls: { all: [['ID-02', 'vel', 'ID-02 vibration'], ['ID-02', 'temp', 'ID-02 bearing'], ['BC-02', 'env', 'BC-02 envelope'], ['BFP-02', 'noise', 'BFP-02 noise'], ['FD-01', 'vel', 'FD fan']],
    coal: [['BC-02', 'env', 'BC-02 envelope'], ['BC-02', 'temp', 'BC-02 bearing'], ['BC-01', 'vel', 'BC-01'], ['BC-03', 'vel', 'BC-03'], ['CR-01', 'vel', 'Crusher'], ['HM-01', 'vel', 'Hammer mill']],
    lime: [['BE-01', 'vel', 'Elevator drive'], ['BE-01', 'temp', 'Elevator bearing'], ['SC-01', 'vel', 'Screw drive']],
    fans: [['ID-01', 'vel', 'ID-01'], ['ID-02', 'vel', 'ID-02'], ['ID-02', 'temp', 'ID-02 bearing'], ['FD-01', 'vel', 'FD'], ['PA-01', 'vel', 'PA'], ['ID-02', 'kw', 'ID-02 kW']],
    bfp: [['BFP-01', 'vel', 'BFP-01'], ['BFP-02', 'noise', 'BFP-02 noise'], ['BFP-02', 'acc', 'BFP-02 acceleration'], ['BFP-03', 'vel', 'BFP-03 (standby)']] },
  info: { all: ['Boiler house and coal handling', 'Coal goes from the yard through the crusher house, the junction tower and up to the bunkers on five belts; limestone is lifted by the bucket elevator. The boiler raises steam for the process with FD and PA fans in and two ID fans out to the stack; three feed pumps take water from the deaerator.',
    [['ID-02', 'vel', 'ID-02 vibration'], ['ID-01', 'vel', 'ID-01 vibration'], ['BC-02', 'env', 'BC-02 envelope'], ['BFP-02', 'noise', 'BFP-02 noise'], ['FD-01', 'vel', 'FD fan'], ['CR-01', 'vel', 'Crusher']]] },
  flows: [['Coal', 'coal'], ['Air', 'air'], ['Flue gas', 'gasf'], ['Feed water', 'water'], ['Steam', 'steam']],
  watch: { all: 'Envelope readings on a conveyor pulley rise weeks before velocity does: that is the bearing outer race. On the ID fan, velocity and bearing temperature rising together mean imbalance from ash build-up or a failing bearing.' },
};

/* ================= utilities ================= */
const CTF = [['CTF-01', 0], ['CTF-02', 4.4], ['CTF-03', 8.8], ['CTF-04', 13.2]];
const utilBoard = {
  title: '3D twin · utilities · cooling water, compressed air, chilled water and raw water · live', note: '3D model of the utility area (Blender): four cooling tower cells and four CW pumps, three 250 kW compressors, two 800 TR centrifugal chillers with their pumps, the raw water and fire hydrant pumps. Every machine carries a wireless vibration sensor.',
  model: 'models/pdm-util.glb', heat: heatUtil, labels: labelsUtil, flowCol, cutaway: true, yaw: -0.55, pitch: 0.55, tmax: 120,
  plumes: CTF.map(([, x]) => [[x, 16, 6.4], 3, 2.0]),
  views: { all: { label: 'Utilities', tgt: [18, 3, 2], dist: 84 }, cw: { label: 'Cooling water', assets: ['CTF-01', 'CTF-02', 'CTF-03', 'CTF-04', 'CWP-01', 'CWP-02', 'CWP-03', 'CWP-04'] }, air: { label: 'Compressors', assets: ['AC-01', 'AC-02', 'AC-03'] },
    chw: { label: 'Chillers', assets: ['CH-01', 'CH-02', 'CHWP-01', 'CHWP-02'] }, water: { label: 'Raw water and fire', assets: ['RWP-01', 'FHP-01'], tgt: [44, -8, 1], dist: 30 } },
  tags: { cw: 'Cooling tower and CW pumps', air: 'Compressor house', chw: 'Chiller plant', water: 'Raw water and fire' },
  calls: { all: [['CWP-03', 'vel', 'CWP-03 vibration'], ['CWP-03', 'temp', 'CWP-03 bearing'], ['CTF-02', 'vel', 'CTF-02 vibration'], ['AC-02', 'temp', 'AC-02 temperature'], ['CH-01', 'vel', 'CH-01 vibration']],
    cw: [['CWP-01', 'vel', 'CWP-01'], ['CWP-03', 'vel', 'CWP-03'], ['CWP-03', 'temp', 'CWP-03 bearing'], ['CTF-01', 'vel', 'CTF-01'], ['CTF-02', 'vel', 'CTF-02'], ['CTF-02', 'acc', 'CTF-02 g']],
    air: [['AC-01', 'vel', 'AC-01'], ['AC-02', 'vel', 'AC-02'], ['AC-02', 'temp', 'AC-02 temperature'], ['AC-03', 'kw', 'AC-03 kW']],
    chw: [['CH-01', 'vel', 'CH-01'], ['CH-02', 'vel', 'CH-02'], ['CHWP-01', 'vel', 'CHWP-01'], ['CHWP-02', 'temp', 'CHWP-02 bearing']], water: [['RWP-01', 'vel', 'Raw water pump'], ['FHP-01', 'vel', 'Fire hydrant pump']] },
  info: { all: ['Utilities', 'Cooling water for the process and condensers, compressed air, chilled water for the reactors and raw water for the plant, each machine on a wireless tri-axial sensor. Tower fans turn while they run.',
    [['CWP-03', 'vel', 'CWP-03 vibration'], ['CTF-02', 'vel', 'CTF-02 vibration'], ['AC-02', 'temp', 'AC-02 temperature'], ['CH-01', 'vel', 'CH-01'], ['CH-02', 'vel', 'CH-02'], ['RWP-01', 'vel', 'Raw water pump']]] },
  flows: [['Cooling water', 'water'], ['Return water', 'hot'], ['Chilled water', 'chw'], ['Compressed air', 'air']],
  watch: { all: 'A tower fan with 1× vibration rising is out of balance (blade pitch or deposits); a pump with bearing temperature and envelope rising together needs grease or a bearing before it seizes.' },
};

/* ================= process ================= */
const procBoard = {
  title: '3D twin · process area · blowers, reactors, extruders and ETP · live', note: '3D model of the process area (Blender): four process air blowers, two jacketed reactors with agitators and vacuum pumps, the slurry mixer, two extruders with their gearboxes and the effluent treatment plant. Every motor, gearbox and pump carries a wireless vibration sensor; Cutaway (on) opens the reactors and shows the agitators turning.',
  model: 'models/pdm-proc.glb', heat: heatProc, labels: labelsProc, flowCol, cutaway: true, yaw: -0.55, pitch: 0.55, tmax: 260,
  views: { all: { label: 'Process', tgt: [24, -2, 2], dist: 82 }, bl: { label: 'Blowers', assets: ['BL-01', 'BL-02', 'BL-03', 'BL-04'] }, rx: { label: 'Reactors', assets: ['MX-01', 'MX-02', 'MX-03', 'VP-01', 'VP-02'] },
    ext: { label: 'Extruders', assets: ['EX-01', 'EX-02', 'GB-EX1', 'GB-EX2'] }, etp: { label: 'ETP', assets: ['AB-01', 'AB-02', 'SP-01', 'TP-01'], tgt: [42, -11, 1], dist: 44 } },
  tags: { bl: 'Blower house', rx: 'Reactor bay', ext: 'Extrusion', etp: 'Effluent treatment' },
  calls: { all: [['BL-04', 'vel', 'BL-04 vibration'], ['GB-EX1', 'acc', 'GB-EX1 acceleration'], ['MX-02', 'env', 'MX-02 envelope'], ['EX-01', 'temp', 'EX-01 motor'], ['AB-01', 'vel', 'Aeration blower 1']],
    bl: [['BL-01', 'vel', 'BL-01'], ['BL-02', 'vel', 'BL-02'], ['BL-03', 'vel', 'BL-03'], ['BL-04', 'vel', 'BL-04'], ['BL-04', 'temp', 'BL-04 bearing']],
    rx: [['MX-01', 'vel', 'MX-01'], ['MX-02', 'env', 'MX-02 envelope'], ['MX-02', 'temp', 'MX-02 bearing'], ['MX-03', 'vel', 'Slurry mixer'], ['VP-01', 'vel', 'VP-01'], ['VP-02', 'vel', 'VP-02']],
    ext: [['EX-01', 'vel', 'EX-01 motor'], ['GB-EX1', 'acc', 'GB-EX1 g'], ['GB-EX1', 'temp', 'GB-EX1 oil'], ['EX-02', 'vel', 'EX-02 motor'], ['GB-EX2', 'vel', 'GB-EX2']],
    etp: [['AB-01', 'vel', 'AB-01'], ['AB-02', 'vel', 'AB-02'], ['SP-01', 'vel', 'Sludge pump'], ['TP-01', 'vel', 'Treated water pump']] },
  info: { all: ['Process area', 'Blowers feed process air to the reactors; agitated reactors run under vacuum, the slurry mixer holds the batch for the extruders, and the ETP aerates and settles the effluent. Each machine is watched for imbalance, misalignment, bearing and gear faults.',
    [['BL-04', 'vel', 'BL-04 vibration'], ['GB-EX1', 'acc', 'GB-EX1 acceleration'], ['MX-02', 'env', 'MX-02 envelope'], ['MX-01', 'vel', 'MX-01'], ['EX-02', 'vel', 'EX-02 motor'], ['AB-01', 'vel', 'Aeration blower 1']]] },
  flows: [['Process air', 'air'], ['Vacuum', 'gas'], ['Slurry', 'chem'], ['Effluent', 'water']],
  watch: { all: 'High-frequency acceleration on a gearbox with sidebands round the gear mesh frequency is tooth wear: check the oil for metal and plan the gear set. An agitator bearing shows in the envelope spectrum first.' },
};

export default gltfBoards({ 'twin-pdm-boiler': boilerBoard, 'twin-pdm-util': utilBoard, 'twin-pdm-proc': procBoard });
