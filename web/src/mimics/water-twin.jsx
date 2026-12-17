/* Talegaon water complex (Indrayani Jal Seva; fictional): the three plants as one 3D twin, a real model made in Blender
   (web/scripts/blender/water.py) and drawn with three.js (twin-gltf.jsx).
   WTP in the north: river intake and raw water pumps, the chemical house and flash mixer, two clariflocculators, the
   filter house with eight rapid sand filters, the clear water reservoir with its chlorinator, the distribution pump
   house and the service reservoir to the city network.
   STP in the south-west: screens and grit, four SBR basins, the blower house, tertiary UF for reuse, the thickener and
   centrifuges and the outlet OCEMS. CETP in the south-east: equalisation, DAF, the biological reactor with MBR, the
   outlet OCEMS, the RO shed and the five-effect evaporator.
   Cutaway opens the buildings, the reservoir roof, the tank walls facing you and the water surfaces: filter beds,
   diffuser grids, sludge blankets, pumps, blowers and membranes. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  motor: () => 58, blower: (V, a) => (a && a.startsWith('BL') ? V.r(a, 'temp', 82) : 78), mee: () => 108, xfmr: () => 60,
};

const RSF = [[15.5, 61], [27.1, 61], [38.7, 61], [50.3, 61], [15.5, 39], [27.1, 39], [38.7, 39], [50.3, 39]];
const SBR = [-96, -72, -48, -24];

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-132, 60, 16], 'Intake pump house', 'RWP-01'], ...['RWP-01', 'RWP-02', 'RWP-03'].map((a, i) => [[-133, 57 + i * 3, 12], a, a, 1, 1]),
  [[-116, 70, 4], 'Raw water quality', 'RWQ-01'], [[-100, 93, 9.5], 'Chemical house', 'DOS-01'], [[-100, 74, 5], 'Flash mixer', 'DOS-01', 1],
  [[-62, 48, 8], 'Clariflocculator 1', 'CLF-01'], [[-18, 48, 8], 'Clariflocculator 2', 'CLF-02'], [[-62, 48, 2.5], 'Sludge blanket', 'CLF-01', 1, 1],
  [[33, 50, 10.5], 'Filter house', 'RSF-01'], ...RSF.map(([x, y], i) => [[x, y, 5], `RSF-0${i + 1}`, `RSF-0${i + 1}`, i === 5 ? 0 : 1, i === 5 ? 0 : 1]),
  [[85, 49, 7], 'Clear water reservoir', 'CWR-01'], [[116, 44, 7], 'Chlorinator', 'CWR-01', 1], [[85, 88, 9.5], 'Distribution pumps', 'DP-01'],
  ...[0, 1, 2, 3].map(i => [[73 + i * 8, 87, 3.4], `DP-0${i + 1}`, `DP-0${i + 1}`, i === 2 ? 0 : 1, 1]), [[130, 100, 27], 'Service reservoir · city', 'NET-01'],
  [[-108, -34, 5], 'Screens and grit', 'SCR-01'], ...SBR.map((x, i) => [[x, -86, 8], `SBR ${i + 1}`, `SBR-0${i + 1}`]),
  [[-64, -54, 8.5], 'Blower house', 'BL-01'], ...[0, 1, 2].map(i => [[-73 + i * 9, -54, 3.4], `BL-0${i + 1}`, `BL-0${i + 1}`, i === 1 ? 0 : 1, 1]),
  [[-102, -56, 9], 'UF reuse', 'UF-01'], [[-120, -66, 5], 'STP outlet OCEMS', 'STP-OUT'], [[-24, -42, 6.5], 'Thickener', 'SLD-01'], [[-8, -43, 10], 'Centrifuges', 'SLD-01', 1],
  [[43, -43, 7], 'Equalisation', 'EQ-01'], [[37, -26, 5], 'Emergency tank', 'EQ-01', 1], [[40, -71, 5.5], 'DAF', 'DAF-01'], [[79, -46, 8], 'Bio reactor', 'BIO-01'], [[79, -67.5, 7], 'MBR', 'BIO-01', 1],
  [[100, -26, 5], 'CETP outlet OCEMS', 'ETP-OUT'], [[119, -53, 8.5], 'RO shed', 'RO-01'], [[119, -58.5, 4.4], 'RO-01', 'RO-01', 1, 1], [[119, -49.5, 4.4], 'RO-02', 'RO-02', 1, 1],
  [[115, -86, 15.5], 'MEE · 5 effects', 'MEE-01'], [[128, 20, 10], '22 kV', 'GRID-01'],
];

const views = {
  all: { label: 'Water complex', distK: 0.7, pitch: 0.62, yaw: -0.5 },
  wtp: { label: 'Intake and clarifiers', assets: ['RWP-01', 'RWP-02', 'RWP-03', 'RWQ-01', 'DOS-01', 'CLF-01', 'CLF-02'], distK: 0.85, yaw: -0.3, pitch: 0.55 },
  filters: { label: 'Filter house', assets: ['RSF-01', 'RSF-02', 'RSF-03', 'RSF-04', 'RSF-05', 'RSF-06', 'RSF-07', 'RSF-08'], distK: 1.2, yaw: -0.45, pitch: 0.62 },
  dist: { label: 'Clear water and pumping', assets: ['CWR-01', 'DP-01', 'DP-02', 'DP-03', 'DP-04', 'NET-01'], distK: 0.95, yaw: -0.5, pitch: 0.5 },
  stp: { label: 'STP', assets: ['SCR-01', 'SBR-01', 'SBR-02', 'SBR-03', 'SBR-04', 'BL-01', 'BL-02', 'BL-03', 'UF-01', 'SLD-01', 'STP-OUT'], distK: 0.85, yaw: -0.35, pitch: 0.6 },
  cetp: { label: 'CETP and ZLD', assets: ['EQ-01', 'DAF-01', 'BIO-01', 'ETP-OUT', 'RO-01', 'RO-02', 'MEE-01'], distK: 0.95, yaw: -0.5, pitch: 0.58 },
};

const board = {
  model: 'models/water.glb',
  title: '3D twin · Talegaon water complex · WTP, STP and CETP · live',
  note: '3D model of the complex from the plant drawings (Blender); values from SCADA, the analysers and the OCEMS. Cutaway opens the buildings, the reservoir roof, the tank walls facing you and the water surfaces: filter beds, diffuser grids, sludge blankets, pumps, blowers and membranes.',
  views, labels, heat, yaw: -0.5, pitch: 0.62, tmax: 130, cutaway: false,
  tags: { wtp: 'Intake, dosing, clariflocculators', filters: '8 rapid sand filters', dist: 'Reservoir, pumps, city network', stp: 'STP · 100 MLD SBR', cetp: 'CETP · 6 MLD ZLD' },
  calls: {
    all: [['SBR-02', 'do', 'SBR 2 DO'], ['RSF-06', 'run', 'RSF-06 run'], ['DOS-01', 'alum', 'Alum dose'], ['ETP-OUT', 'cod', 'CETP outlet COD'], ['RO-01', 'dp', 'RO-1 ΔP'], ['DP-03', 'eff', 'DP-03 efficiency']],
    wtp: [['RWQ-01', 'turb', 'Raw turbidity'], ['DOS-01', 'alum', 'Alum dose'], ['CLF-01', 'turb', 'Clarified turbidity'], ['CLF-01', 'al', 'Residual Al'], ['CLF-01', 'ph', 'Clarified pH'], ['RWP-01', 'flow', 'RWP-01 flow']],
    filters: [['RSF-06', 'run', 'RSF-06 run'], ['RSF-06', 'cbhl', 'RSF-06 clean-bed loss'], ['RSF-06', 'turb', 'RSF-06 turbidity'], ['RSF-01', 'run', 'RSF-01 run'], ['RSF-03', 'hl', 'RSF-03 head loss'], ['RSF-08', 'turb', 'RSF-08 turbidity']],
    dist: [['CWR-01', 'rc', 'Residual chlorine'], ['CWR-01', 'level', 'Reservoir level'], ['DP-03', 'eff', 'DP-03 efficiency'], ['DP-02', 'flow', 'DP-02 flow'], ['NET-01', 'nrw', 'NRW'], ['NET-01', 'tail_p', 'Tail-end pressure']],
    stp: [['SCR-01', 'flow', 'Sewage in'], ['SBR-02', 'do', 'SBR 2 DO'], ['SBR-01', 'do', 'SBR 1 DO'], ['BL-02', 'speed', 'BL-02 speed'], ['BL-02', 'kw', 'BL-02 power'], ['STP-OUT', 'bod', 'Outlet BOD']],
    cetp: [['EQ-01', 'cod', 'Inlet COD'], ['BIO-01', 'fm', 'F/M'], ['BIO-01', 'do', 'Bio DO'], ['ETP-OUT', 'cod', 'Outlet COD'], ['RO-01', 'dp', 'RO-1 ΔP'], ['MEE-01', 'economy', 'MEE steam economy']],
  },
  info: {
    all: ['Talegaon complex · three plants', '200 MLD drinking water from the river to the city, 100 MLD of sewage treated with 26 MLD reused, and 6 MLD of industrial effluent taken to zero liquid discharge. OCEMS values of both outlets go to MPCB.',
      [['SBR-02', 'do', 'SBR 2 DO'], ['RSF-06', 'run', 'RSF-06 run'], ['DOS-01', 'alum', 'Alum dose'], ['ETP-OUT', 'cod', 'CETP outlet COD'], ['RO-01', 'npf', 'RO-1 permeate flow'], ['NET-01', 'nrw', 'NRW']]],
    wtp: ['Intake, dosing and clarification', 'Three raw water pumps lift from the river jackwell. Alum, lime and pre-chlorine go in at the flash mixer; the flocculators and the 48 m clarifiers settle the floc. The dose still follows the monsoon table while raw turbidity has fallen.',
      [['RWQ-01', 'turb', 'Raw turbidity'], ['DOS-01', 'alum', 'Alum dose'], ['CLF-01', 'turb', 'Clarified turbidity'], ['CLF-01', 'al', 'Residual aluminium'], ['CLF-01', 'blanket', 'Sludge blanket'], ['RWP-02', 'eff', 'RWP-02 efficiency']]],
    filters: ['Rapid sand filters', 'Eight 25 MLD beds either side of the pipe gallery. RSF-06 runs 13 h against 34 h and its clean-bed head loss stays at 0.95 m after backwash: mud balls and a blocked air scour lateral. Its bed shows darker in the model.',
      [['RSF-06', 'run', 'RSF-06 run'], ['RSF-06', 'cbhl', 'RSF-06 clean-bed loss'], ['RSF-06', 'hl', 'RSF-06 head loss'], ['RSF-06', 'turb', 'RSF-06 turbidity'], ['RSF-02', 'run', 'RSF-02 run'], ['RSF-07', 'cbhl', 'RSF-07 clean-bed loss']]],
    dist: ['Clear water and distribution', 'Chlorine from the tonners goes in at the reservoir inlet; four split-case pumps send treated water to the service reservoir and 42 district metered areas. DP-03 is down to 64 % efficiency.',
      [['CWR-01', 'rc', 'Residual chlorine'], ['CWR-01', 'level', 'Reservoir level'], ['DP-03', 'eff', 'DP-03 efficiency'], ['DP-01', 'head', 'DP-01 head'], ['NET-01', 'night', 'Minimum night flow'], ['NET-01', 'tail_rc', 'Tail-end chlorine']]],
    stp: ['STP · SBR', 'Screened and de-gritted sewage fills the four SBR basins in turn: fill, aerate, settle, decant. Three blowers feed the diffuser grids. BL-02 runs in bypass at full speed with no DO control, so basin 2 is over-aerated.',
      [['SBR-02', 'do', 'SBR 2 DO'], ['SBR-02', 'air', 'SBR 2 air'], ['BL-02', 'speed', 'BL-02 speed'], ['BL-02', 'kw', 'BL-02 power'], ['UF-01', 'flow', 'Reuse water'], ['STP-OUT', 'nh3', 'Outlet NH₄-N']]],
    cetp: ['CETP · zero liquid discharge', 'Member effluent is equalised and neutralised, oil is floated off in the DAF, the biological reactor and MBR take the COD down, then two RO trains and the five-effect evaporator leave no liquid. A high-COD load from M-27 overloads the biology.',
      [['EQ-01', 'cod', 'Inlet COD'], ['BIO-01', 'fm', 'F/M'], ['BIO-01', 'mlss', 'MLSS'], ['ETP-OUT', 'cod', 'Outlet COD'], ['RO-01', 'dp', 'RO-1 ΔP'], ['MEE-01', 'steam', 'MEE steam']]],
  },
  flows: [['Raw water', 'raw'], ['Clarified', 'clar'], ['Treated water', 'treated'], ['Sewage and sludge', 'sewage'], ['Air', 'air'], ['Effluent', 'effluent']],
  flowCol: { raw: '#b08a5a', clar: '#6fc2b4', treated: '#2f7fd6', sewage: '#8a6d4a', sludge: '#6b5a45', air: '#9fb6cc', effluent: '#c08a4a', reuse: '#4fb38a', chem: '#e0b040', vapour: '#c97a9c', steam: '#e0643f' },
  watch: { all: 'Turbidity fell after the monsoon but the alum dose did not: residual aluminium rises. SBR 2 over-aerated with BL-02 in bypass wastes about 120 kW. CETP outlet COD above 250 mg/L shows at MPCB at once through OCEMS.' },
};

export default gltfBoards({ 'twin-site': board });
