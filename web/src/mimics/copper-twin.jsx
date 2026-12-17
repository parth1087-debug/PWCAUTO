/* Copper smelter and refinery: the whole process as one 3D twin, a real model made in Blender
   (web/scripts/blender/copper.py) and drawn with three.js (twin-gltf.jsx). Concentrate is flash smelted with oxygen
   from the VPSA plant; the matte is blown in the Peirce-Smith converters, fire-refined in the anode furnaces and cast
   on the twin wheel (it turns at the casting rate). Off-gas raises steam in the waste heat boiler and makes acid in
   the DCDA plant. Anodes go to the six-section cell house fed by two rectifiers; crane-borne thermal cameras scan the
   cells; cathodes are stripped and the CCR line casts and rolls 8 mm rod.
   Cutaway is on by default: it opens the converter aisle and the cell house, the furnace, converter and anode
   furnace shells on their bath, the acid converter beds and the CCR shaft furnace. Thermal colours each cell section
   by its electrolyte and the hot cells the cameras see. */
import { gltfBoards } from './twin-gltf.jsx';

const SECS = ['SEC-A', 'SEC-B', 'SEC-C', 'SEC-D', 'SEC-E', 'SEC-F']; const SY = [-13, -8, -3, 3, 8, 13];

/* thermal values per heat key (°C), from the live tags where there is one */
const r = (a, t, d) => V => V.r(a, t, d);
const af = (V, a) => V.r(a && a.startsWith('AF') ? a : 'AF-02', 'temp', 1190);
const heat = {
  slag: r('FSF-01', 'slag_temp', 1270), slag_sh: V => V.r('FSF-01', 'slag_temp', 1270) * 0.22, shaft: V => V.r('FSF-01', 'slag_temp', 1270) + 60, uptake: () => 1250,
  whb: V => 200 + V.r('WHB-01', 'drum_p', 58) * 4, esp: () => 350, offgas: () => 600,
  psc: (V, a) => V.r(a, 'bath', 1205), psc_sh: (V, a) => V.r(a, 'shell', 240), af, af_sh: () => 220,
  bed_sh: r('ACP-01', 'bed1', 425), bed0: r('ACP-01', 'bed1', 425), bed1: V => V.r('ACP-01', 'bed1', 425) + 60, bed2: () => 440, bed3: () => 420, abs: () => 80, stack: () => 70,
  cell: (V, a) => V.r(a, 'el_temp', 64) + V.r(a, 'shorts', 5) * 1.5, shaft_ccr: () => 1150, hold: () => 1120,
};
const flowCol = { ore: '#5b5146', air: '#a9cbe8', gasf: '#8e969e', melt: '#f0a040', power: '#d9a441', chw: '#5f9aa6', product: '#b8734a' };
const spinOn = (a, V) => (a === 'CW-01' ? V.r('CW-01', 'rate', 92) > 5 : a === 'ROD-01' ? V.r('ROD-01', 'speed', 30) > 1 : true);

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-100, 0, 21.5], 'Reaction shaft', 'FSF-01'], [[-88, -5, 6], 'Settler', 'FSF-01', 1], [[-71, 0, 24], 'Waste heat boiler', 'WHB-01'], [[-58, 0, 12], 'ESP', 'WHB-01', 1], [[-96, -22, 13], 'VPSA oxygen', 'OXY-01'],
  ...[['PSC-01', -86], ['PSC-02', -78], ['PSC-03', -70]].map(([id, x]) => [[x, 22, 9.5], id, id, 1]), [[-58, 22, 6], 'AF-01', 'AF-01', 1], [[-51, 22, 6], 'AF-02', 'AF-02', 1], [[-40, 22, 2.6], 'Casting wheel', 'CW-01', 1],
  [[-56, -26, 19], 'Acid converter', 'ACP-01'], [[-39, -26, 47], 'Acid stack', 'ACP-01', 1], [[-36, -12, 4.5], 'Rectifier 1', 'RECT-01', 1], [[-36, 12, 4.5], 'Rectifier 2', 'RECT-02', 1], [[-28.5, 0, 5.5], 'Electrolyte', 'ELC-01', 1],
  ...SECS.map((id, k) => [[-18.5, SY[k], 2.8], 'Section ' + id.slice(4), id, 1]),
  [[-6, 0, 12.8], 'Crane 1', 'THC-01', 1], [[10, 0, 12.8], 'Crane 2', 'THC-02', 1], [[26, 0, 12.8], 'Crane 3', 'THC-03', 1],
  [[46, -6, 5], 'Stripping machine', 'CSM-01', 1], [[68, 18, 15.5], 'CCR shaft furnace', 'ROD-01'], [[88, 18, 3.5], 'Rolling mill', 'ROD-01', 1], [[-105, 30, 6], '220 kV incomer', 'GRID-01', 1],
];

const board = {
  model: 'models/copper.glb',
  title: '3D twin · copper smelter and refinery · concentrate to rod · live',
  note: '3D model of the complex (Blender; pipe and gas routes simplified); values from the DCS, the rectifiers, the crane thermal cameras and the CCR PLC. The casting wheel turns at its anode rate; Cutaway (on) opens the furnaces, converters and the cell house.',
  labels, heat, spinOn, yaw: -0.5, pitch: 0.5, tmax: 1300, cutaway: true,
  glows: [[-100, 0, 9], [-86, 22, 3.4], [-78, 22, 3.4], [-58, 22, 3], [-51, 22, 3]], glowSize: 6,
  plumes: [[[-39, -26, 46], 3, 2], [[-71, 1, 24.5], 2, 1.2]],
  views: {
    all: { label: 'Complex', distK: 0.95, pitch: 0.5 },
    smelt: { label: 'Smelter', assets: ['FSF-01', 'WHB-01', 'OXY-01'], distK: 0.95 },
    conv: { label: 'PSC', assets: ['PSC-01', 'PSC-02', 'PSC-03'], distK: 1.8, pitch: 0.6, yaw: 2.7 },
    anode: { label: 'Anodes', assets: ['AF-01', 'AF-02', 'CW-01'], distK: 1.6, pitch: 0.65, yaw: 2.7 },
    acid: { label: 'Acid', assets: ['ACP-01'], distK: 1.2 },
    cells: { label: 'Cells', assets: SECS, distK: 0.85, pitch: 0.7 },
    dc: { label: 'DC', assets: ['RECT-01', 'RECT-02', 'ELC-01'], distK: 1.3 },
    strip: { label: 'Stripping', assets: ['CSM-01'], distK: 1.4 },
    rod: { label: 'CCR', assets: ['ROD-01'], distK: 1.1 },
  },
  tags: { smelt: 'Flash smelting', conv: 'Converter aisle', acid: 'Acid plant', cells: 'Cell house · 240 cells', rod: 'CCR rod line' },
  calls: {
    all: [['SEC-C', 'shorts', 'Section C shorts'], ['FSF-01', 'matte_grade', 'Matte grade'], ['PSC-02', 'shell', 'PSC-02 shell'], ['ACP-01', 'stack', 'Acid stack SO₂'], ['CW-01', 'wt_dev', 'Anode weight dev'], ['ROD-01', 'o_ppm', 'Rod oxygen']],
    smelt: [['FSF-01', 'feed', 'Concentrate feed'], ['FSF-01', 'matte_grade', 'Matte grade'], ['FSF-01', 'slag_temp', 'Slag temperature'], ['FSF-01', 'slag_cu', 'Cu in slag'], ['WHB-01', 'steam', 'Boiler steam'], ['OXY-01', 'purity', 'O₂ purity']],
    conv: [['PSC-01', 'bath', 'PSC-01 bath'], ['PSC-02', 'bath', 'PSC-02 bath'], ['PSC-02', 'shell', 'PSC-02 shell'], ['PSC-02', 'blow', 'PSC-02 blowing'], ['PSC-01', 'so2', 'PSC-01 SO₂'], ['PSC-03', 'bath', 'PSC-03 bath']],
    anode: [['AF-01', 'temp', 'AF-01 bath'], ['AF-01', 'o_ppm', 'AF-01 oxygen'], ['AF-02', 's_ppm', 'AF-02 sulphur'], ['CW-01', 'rate', 'Casting rate'], ['CW-01', 'wt_dev', 'Weight deviation'], ['CW-01', 'mould_temp', 'Mould temperature']],
    acid: [['ACP-01', 'conv', 'Conversion'], ['ACP-01', 'stack', 'Stack SO₂'], ['ACP-01', 'bed1', 'Bed 1 inlet'], ['ACP-01', 'acid', 'Acid strength'], ['ACP-01', 'make', 'Acid make']],
    cells: [['SEC-C', 'shorts', 'C shorts'], ['SEC-C', 'hot_max', 'C hottest cell'], ['SEC-C', 'ce', 'C current efficiency'], ['SEC-A', 'ce', 'A current efficiency'], ['THC-02', 'hot', 'Crane 2 hot cells'], ['SEC-F', 'cell_v', 'F cell voltage']],
    dc: [['RECT-01', 'amps', 'Rectifier 1 current'], ['RECT-01', 'oil', 'Rectifier 1 oil'], ['RECT-02', 'amps', 'Rectifier 2 current'], ['ELC-01', 'cu', 'Electrolyte Cu'], ['ELC-01', 'thio', 'Thiourea'], ['ELC-01', 'flow', 'Cell flow']],
    strip: [['CSM-01', 'rate', 'Stripping rate'], ['CSM-01', 'reject', 'Rejects'], ['CSM-01', 'weight', 'Cathode weight']],
    rod: [['ROD-01', 'speed', 'Rod rate'], ['ROD-01', 'o_ppm', 'Oxygen'], ['ROD-01', 'cond', 'Conductivity'], ['ROD-01', 'surface', 'Surface defects']],
  },
  info: { all: ['Copper complex · concentrate to rod', 'Concentrate is flash smelted to matte, blown to blister in the Peirce-Smith converters, fire-refined and cast to anodes. The anodes are electro-refined in 240 cells; cathodes are stripped and cast and rolled into 8 mm rod. SO₂ goes to the acid plant.',
    [['FSF-01', 'feed', 'Concentrate feed'], ['FSF-01', 'matte_grade', 'Matte grade'], ['ACP-01', 'conv', 'Acid plant conversion'], ['SEC-C', 'ce', 'Section C efficiency'], ['RECT-01', 'amps', 'Cell current'], ['ROD-01', 'cond', 'Rod conductivity']]] },
  flows: [['Concentrate', 'ore'], ['Oxygen', 'air'], ['Off-gas and SO₂', 'gasf'], ['Molten copper', 'melt'], ['DC current', 'power'], ['Electrolyte', 'chw']], flowCol,
  watch: { all: 'Shorts clustering in one section with thiourea low and cell voltage falling are nodules from the additive, not anode alignment. A converter shell hot spot over 300 °C on the scanner at the tuyere line means refractory loss: move blowing to the standby converter.' },
};

export default gltfBoards({ 'twin-complex': board });
