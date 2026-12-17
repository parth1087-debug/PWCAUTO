/* Fertiliser complex: the whole process as one 3D twin, a real model made in Blender
   (web/scripts/blender/fertilizers.py) and drawn with three.js (twin-gltf.jsx). Natural gas is reformed (top-fired
   primary and secondary reformers), cleaned of CO2 and compressed to the ammonia converter; ammonia goes to the urea
   HP loop and the refrigerated tank, CO2 to the urea plant via the CO2 compressor. Urea melt is prilled; the NPK train
   granulates, dries and screens (the drums and cooling tower fans turn). Four bagging lines fill urea and NPK.
   Cutaway is on by default: it opens the reformer box on its catalyst tubes, the secondary reformer, the converter
   on its three beds, the urea reactor trays, the prilling tower, the drums and the ammonia tank. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const r = (a, t, d) => V => V.r(a, t, d);
const heat = {
  ref_box: r('REF-01', 'out', 790), ref_tube: r('REF-01', 'skin', 900), convec: () => 450, stack: () => 160, sec: r('SEC-01', 'out', 1000), sec_sh: () => 240,
  abs: () => 70, regen: () => 120, turb: () => 380, nh3sh: () => 300, bed0: r('NH3-01', 'bed', 500), bed1: V => V.r('NH3-01', 'bed', 500) - 15, bed2: V => V.r('NH3-01', 'bed', 500) - 30,
  tk: () => -33, ur: () => 185, strip: V => 150 + V.r('UR-01', 'strip', 80) * 0.5, prl: () => 60, grn: () => 85, dry: V => V.r('DRY-01', 'temp', 45) + 60, hgg: () => 420,
};
const flowCol = { gas: '#9aa4ae', chw: '#7fb0d8', product: '#e8e4d8', green: '#9fb08a', cw: '#3f93d6', steam: '#e0643f', hot: '#e8834a', chem: '#c9b77d', gasf: '#8e969e', bags: '#d9c9a3' };
const spinOn = (a, V) => (a === 'GRN-01' ? V.r('GRN-01', 'rate', 60) > 1 : a === 'DRY-01' ? V.r('GRN-01', 'rate', 60) > 1 : true);

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-62, -16, 16.5], 'Primary reformer', 'REF-01'], [[-47, -16, 19], 'Convection', 'REF-01', 1], [[-44, -16, 16.5], 'Secondary reformer', 'SEC-01', 1], [[-34, -16, 33], 'CO₂ absorber', 'CO2R-01'],
  [[-28, -16, 28], 'Regenerator', 'CO2R-01', 1], [[-18, -16, 12.5], 'Syngas compressor', 'SGC-01'], [[-4, -16, 23], 'NH₃ converter', 'NH3-01'], [[-30, -40, 19], 'NH₃ tank', 'TK-01'], [[-12, -48, 31], 'Flare', 'TK-01', 1],
  [[-18, 16, 5], 'CO₂ compressor', 'CO2C-01', 1], [[-2, 16, 37.5], 'Urea HP loop', 'UR-01'], [[16, 18, 60], 'Prilling tower', 'PRL-01'],
  [[22, -16, 6], 'Granulator', 'GRN-01'], [[40, -16, 5.5], 'Dryer', 'DRY-01'], [[52, -16, 15], 'Screens', 'GRN-01', 1], [[68, 14, 10.5], 'Bagging hall', 'BAG-01'],
  ...[['BAG-01', 6], ['BAG-02', 11], ['BAG-03', 16], ['BAG-04', 21]].map(([id, y]) => [[60, y, 4.2], 'Line ' + id.slice(5), id, 1]), [[-48, 18, 12], 'Cooling tower', 'NH3-01', 1], [[-66, 22, 5], '132 kV incomer', 'GRID-01', 1],
];

const board = {
  model: 'models/fertilizers.glb',
  title: '3D twin · fertiliser complex · gas to bagged urea and NPK · live',
  note: '3D model of the complex (Blender; pipe routes simplified); values from the DCS, the granule camera and the bagging PLCs. Cutaway (on) opens the reformer tubes, converter beds, urea reactor, prilling tower and drums at their live temperatures; drums and tower fans turn.',
  labels, heat, spinOn, yaw: -0.55, pitch: 0.5, tmax: 1000, cutaway: true,
  plumes: [[[-41, -12.5, 36], 3, 1.8], [[-48, 18, 12], 4, 3], [[16, 18, 59], 3, 2.4], [[54.5, -24, 22], 2, 1.2]],
  views: {
    all: { label: 'Complex', distK: 1.0, pitch: 0.5 },
    nh3: { label: 'Ammonia', assets: ['REF-01', 'SEC-01', 'CO2R-01', 'SGC-01', 'NH3-01'], distK: 0.95 },
    ref: { label: 'Reformer', assets: ['REF-01', 'SEC-01'], distK: 1.2 },
    sgc: { label: 'Syngas', assets: ['SGC-01'], distK: 1.6 },
    urea: { label: 'Urea', assets: ['CO2C-01', 'UR-01', 'PRL-01'], distK: 0.9, pitch: 0.3, yaw: -0.25 },
    npk: { label: 'NPK', assets: ['GRN-01', 'DRY-01'], distK: 1.0 },
    bag: { label: 'Bagging', assets: ['BAG-01', 'BAG-02', 'BAG-03', 'BAG-04'], distK: 1.3, pitch: 0.7 },
    store: { label: 'NH₃ tank', assets: ['TK-01'], distK: 1.4 },
    util: { label: 'Power', assets: ['GRID-01'], distK: 1.6 },
  },
  tags: { nh3: 'Ammonia plant', urea: 'Urea and prilling', npk: 'NPK granulation', bag: 'Bagging hall', store: 'Ammonia storage' },
  calls: {
    all: [['GRN-01', 'onspec', 'NPK on-spec'], ['GRN-01', 'recycle', 'Recycle ratio'], ['SGC-01', 'vib', 'Syngas compressor vib'], ['REF-01', 'skin', 'Reformer tube skin'], ['PRL-01', 'dust', 'Prill tower dust'], ['BAG-02', 'rej', 'Line 2 rejects']],
    nh3: [['REF-01', 'out', 'Reformer outlet'], ['SEC-01', 'slip', 'Methane slip'], ['CO2R-01', 'slip', 'CO₂ slip'], ['SGC-01', 'vib', 'Compressor vib'], ['NH3-01', 'bed', 'Converter bed'], ['NH3-01', 'nh3', 'Ammonia make']],
    ref: [['REF-01', 'skin', 'Tube skin max'], ['REF-01', 'out', 'Outlet'], ['REF-01', 'sc', 'Steam to carbon'], ['SEC-01', 'out', 'Secondary outlet'], ['SEC-01', 'slip', 'Methane slip']],
    sgc: [['SGC-01', 'vib', 'Shaft vibration'], ['SGC-01', 'axial', 'Axial position'], ['SGC-01', 'brg', 'Bearing temp'], ['SGC-01', 'speed', 'Speed']],
    urea: [['UR-01', 'nc', 'N/C ratio'], ['UR-01', 'conv', 'CO₂ conversion'], ['UR-01', 'strip', 'Stripper efficiency'], ['UR-01', 'rate', 'Urea rate'], ['PRL-01', 'dust', 'Tower dust'], ['CO2C-01', 'vib', 'CO₂ compressor vib']],
    npk: [['GRN-01', 'onspec', 'On-spec'], ['GRN-01', 'over', 'Oversize'], ['GRN-01', 'recycle', 'Recycle ratio'], ['GRN-01', 'mr', 'Mole ratio'], ['DRY-01', 'moist', 'Moisture'], ['DRY-01', 'temp', 'Product temp']],
    bag: [['BAG-01', 'oee', 'Line 1 OEE'], ['BAG-02', 'oee', 'Line 2 OEE'], ['BAG-02', 'rej', 'Line 2 rejects'], ['BAG-03', 'oee', 'Line 3 OEE'], ['BAG-04', 'oee', 'Line 4 OEE'], ['BAG-02', 'wsd', 'Line 2 weight SD']],
    store: [['TK-01', 'level', 'Level'], ['TK-01', 'press', 'Pressure'], ['TK-01', 'leak', 'NH₃ detector']],
    util: [['GRID-01', 'gas', 'Gas per tonne NH₃'], ['GRID-01', 'load', 'Load']],
  },
  info: { all: ['Fertiliser complex · gas to bags', 'Gas is reformed, shifted and stripped of CO₂, compressed and converted to ammonia. Ammonia and CO₂ meet in the urea HP loop; the melt is prilled. The NPK train granulates, dries and screens; four bagging lines fill urea and NPK.',
    [['NH3-01', 'nh3', 'Ammonia make'], ['UR-01', 'rate', 'Urea rate'], ['GRN-01', 'rate', 'NPK rate'], ['GRN-01', 'onspec', 'NPK on-spec'], ['GRID-01', 'gas', 'Gas per tonne NH₃'], ['BAG-02', 'oee', 'Line 2 OEE']]] },
  flows: [['Process gas', 'gas'], ['Ammonia', 'chw'], ['Urea and NPK', 'product'], ['Recycle', 'green'], ['Cooling water', 'cw'], ['Steam', 'steam']], flowCol,
  watch: { all: 'NPK recycle ratio rising with oversize and the mole ratio drifting high means the granulator is too wet: trim the scrubber liquor before the dryer runs out of capacity. Syngas compressor vibration climbing with the axial position moving is a thrust bearing, not balance.' },
};

export default gltfBoards({ 'twin-complex': board });
