/* Safety vision: the whole plant as a 3D twin, a real model made in Blender (web/scripts/blender/safety.py) and drawn with
   three.js (twin-gltf.jsx). Every zone is a painted floor pad carrying its zone id, so it is tinted by the zone's live
   state; the twelve analytics cameras carry see-through field-of-view cones. Cutaway opens the halls and the control room. */
import { gltfBoards } from './twin-gltf.jsx';

const CAMS = [['CAM-PS-01', [-30, 1, 7]], ['CAM-PS-02', [-4, 4, 7]], ['CAM-PS-03', [-22, 23, 7]], ['CAM-FB-01', [10, 1, 7]], ['CAM-FB-02', [32, 1, 7]], ['CAM-FB-03', [20, 23, 11]],
  ['CAM-ST-01', [-27, -9, 6]], ['CAM-ST-02', [-2, -20, 4.5]], ['CAM-GT-01', [13, -33, 5]], ['CAM-GT-02', [30, -33, 5]], ['CAM-PM-01', [-20, 37, 6]], ['CAM-PM-02', [66, 0, 6]]];
const labels = [[[-22, 12, 7.4], 'Presses', 'ZN-PRESS', 0, 1], [[-5, 13, 2.8], 'Robot cell', 'CAM-PS-02'], [[14, 10, 2.8], 'Welding bays', 'ZN-FAB', 0, 1], [[30, 12, 2.0], 'Grinding', 'ZN-FAB', 1, 1],
  [[20, 14, 11.2], 'Work at height', 'CAM-FB-03', 1, 1], [[-27, -20, 6.4], 'Racks and forklift aisle', 'ZN-STORES', 0, 1], [[-4, -27, 4.4], 'Paint store', 'CAM-ST-02'], [[12, -40, 4.4], 'Gatehouse', 'ZN-GATE'],
  [[17, -39, 1.6], 'Turnstiles', 'CAM-GT-01', 1], [[28, -46, 1.8], 'Boom barrier', 'CAM-GT-02', 1], [[-20, 31, 4.2], 'Transformer yard', null, 1], [[54, 0, 3.6], 'Scrap yard', 'ZN-YARD'],
  [[46, -34, 4.8], 'Control room', 'EDGE-01'], ...CAMS.map(([id, p]) => [[p[0], p[1], p[2] + 1.0], id, id, 1])];
const heat = { xfmr: () => 55 };

const views = { all: { label: 'Whole plant', distK: 0.85, pitch: 0.62 }, press: { label: 'Press shop', assets: ['ZN-PRESS', 'CAM-PS-01', 'CAM-PS-02', 'CAM-PS-03'], distK: 1.05 }, fab: { label: 'Fab bay', assets: ['ZN-FAB', 'CAM-FB-01', 'CAM-FB-02', 'CAM-FB-03'], distK: 1.05 },
  stores: { label: 'Stores', assets: ['ZN-STORES', 'CAM-ST-01', 'CAM-ST-02'], distK: 1.1 }, gate: { label: 'Gates', assets: ['ZN-GATE', 'CAM-GT-01', 'CAM-GT-02'], distK: 1.2 }, perim: { label: 'Perimeter', assets: ['CAM-PM-01', 'CAM-PM-02', 'ZN-YARD'], distK: 0.9 }, ctrl: { label: 'Control room', assets: ['EDGE-01', 'NVR-01'], distK: 2.5 } };
const safety = {
  title: '3D twin · plant safety vision · zones, people and camera views · live', note: '3D model of the plant (Blender): press shop with the robot cell, fabrication bay, stores and paint store, gate complex, transformer and scrap yards, security control room and the perimeter fence. Zones, people counts, violations and camera health from I/O Vision analytics. Blue cones are each camera’s field of view; zone floors take their live state; Cutaway opens the halls and the control room.',
  model: 'models/safety.glb', views, cutaway: true, yaw: -0.45, pitch: 0.62, tmax: 100, heat, labels,
  tags: { press: 'Press shop', fab: 'Fabrication bay', stores: 'Stores and paint store', gate: 'Gate complex', perim: 'Perimeter cameras', ctrl: 'Security control room' },
  calls: { all: [['ZN-FAB', 'compliance', 'Fab bay PPE compliance'], ['CAM-PS-02', 'intrusions', 'Robot cell intrusions'], ['ZN-GATE', 'occ_pct', 'Gate occupancy'], ['CAM-ST-02', 'smoke_score', 'Paint store smoke'], ['CAM-PM-02', 'breaches', 'East fence breaches'], ['NVR-01', 'cams_online', 'Cameras online']],
    press: [['CAM-PS-01', 'ppe_viol', 'Operator side PPE'], ['CAM-PS-02', 'intrusions', 'Robot cell intrusions'], ['CAM-PS-02', 'dwell_s', 'Dwell in cell'], ['CAM-PS-03', 'fork_prox', 'Forklift proximity'], ['ZN-PRESS', 'near_miss', 'Near misses']],
    fab: [['CAM-FB-01', 'helmet_viol', 'Welding bay helmets'], ['CAM-FB-01', 'compliance', 'Welding bay compliance'], ['CAM-FB-02', 'ppe_viol', 'Grinding PPE'], ['CAM-FB-03', 'harness_viol', 'Harness at height'], ['ZN-FAB', 'viol_hr', 'Violations per hour']],
    stores: [['CAM-ST-01', 'walkway_viol', 'Aisle walkway'], ['CAM-ST-01', 'fork_prox', 'Forklift proximity'], ['CAM-ST-02', 'smoke_score', 'Smoke score'], ['ZN-STORES', 'compliance', 'Compliance']],
    gate: [['CAM-GT-01', 'headcount', 'Turnstile headcount'], ['CAM-GT-01', 'overcrowd_min', 'Overcrowding'], ['CAM-GT-02', 'veh_count', 'Vehicles'], ['CAM-GT-02', 'anpr_conf', 'ANPR confidence'], ['ZN-GATE', 'occ_pct', 'Occupancy']],
    perim: [['CAM-PM-01', 'breaches', 'North fence breaches'], ['CAM-PM-02', 'breaches', 'East fence breaches'], ['CAM-PM-02', 'material_move', 'Material movement'], ['ZN-YARD', 'occupancy', 'Yard occupancy']],
    ctrl: [['EDGE-01', 'gpu_util', 'GPU'], ['EDGE-01', 'latency', 'Latency'], ['NVR-01', 'cams_online', 'Cameras online'], ['NVR-01', 'storage_pct', 'Storage']] },
  info: { all: ['Plant safety vision', 'Twelve analytics cameras cover the press shop, fabrication bay, stores, gates and perimeter. Zone floors are tinted by their live state; the cameras list in each view gives occupancy and violations.',
    [['ZN-FAB', 'compliance', 'Fab bay compliance'], ['ZN-PRESS', 'compliance', 'Press shop compliance'], ['ZN-GATE', 'occ_pct', 'Gate occupancy'], ['CAM-PS-02', 'intrusions', 'Robot cell intrusions'], ['NVR-01', 'cams_online', 'Cameras online'], ['EDGE-01', 'latency', 'Analytics latency']]] },
  watch: { all: 'A camera whose confidence or uptime falls is a blind spot: its zone reads safe because nobody is being seen. Check the cameras list in each view before trusting a green zone.' },
};
export default gltfBoards({ 'twin-plant': safety });
