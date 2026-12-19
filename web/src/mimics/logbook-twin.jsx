/* Forge shop (digital logbook demo): two 3D twins, real models made in Blender (web/scripts/blender/logbook.py) and drawn
   with three.js (twin-gltf.jsx).
   Forge shop: the whole flow in one model. Billet yard and shear, the two press lines (induction heater, forging
   press, trimming press), the harden, quench and temper line, shot blast and magnetic particle crack detection, and
   the machining cell. Press flywheels turn while the press strokes; cutaway opens the heaters and furnaces, with the
   billets and forgings glowing. Utilities and lab: 11 kV incomer, compressor, cooling tower and the metallurgy lab. */
import { gltfBoards } from './twin-gltf.jsx';

const XH = -12, XF = 3, XT = 10;
const LINES = [{ y: -6, fp: 'FP-01', tp: 'TP-01', ih: 'IH-01', h: 7 }, { y: 6, fp: 'FP-02', tp: 'TP-02', ih: 'IH-02', h: 8.5 }];

/* ================= forge shop ================= */
const heatForge = {
  ih: (V, a) => V.r(a, 'billet_temp', 1210), coil: (V, a) => V.r(a, 'coil_water_out', 38), die: (V, a) => V.r(a, 'die_temp', 225),
  oil: (V, a) => V.r(a, 'oil_temp', 48), hf: (V) => V.r('HF-01', 'zone2_temp', 870), fgh: (V) => V.r('HF-01', 'zone2_temp', 870), qt: (V) => V.r('QT-01', 'oil_temp', 62),
  tf: (V) => V.r('TF-01', 'temp', 580), fgt: (V) => V.r('TF-01', 'temp', 580),
};
const labelsForge = [
  [[-28, -6, 1.6], 'Billet yard', null, 1], [[-20, 0, 4.4], 'BS-01 shear', 'BS-01', 1],
  ...LINES.flatMap(({ y, fp, tp, ih, h }) => [[[XH, y, 2.6], ih, ih, 1], [[XF, y, h + 0.8], fp, fp, 1], [[XT, y, 5.8], tp, tp, 1]]),
  [[24, 0, 4.6], 'HF-01 hardening', 'HF-01', 1], [[33, 0, 2.6], 'QT-01 quench', 'QT-01', 1], [[43, 0, 4.2], 'TF-01 temper', 'TF-01', 1],
  [[55, -7, 4.6], 'Shot blast', 'SB-01', 1], [[55, 6, 3.6], 'MPI', 'MPI-01', 1], [[65, -2, 3.4], 'Machining cell', 'CNC-02', 1],
];
const forgeGlows = [...LINES.map(({ y }) => [XH + 3.6, y, 1.3]), [24, 0, 2.2]];

const forge = {
  title: '3D twin · forge shop · billet to finished forging · live', note: '3D model of the whole shop: billet yard and shear, two press lines with induction heaters, forging and trimming presses, the harden, quench and temper line, shot blast, crack detection and the machining cell. Values from the machine PLCs and the digital logsheets. Assets near a limit or in alarm are tinted.',
  model: 'models/logbook-forge.glb', labels: labelsForge, heat: heatForge, glows: forgeGlows, glowSize: 3, cutaway: true,
  spinOn: (a, V) => !/^(FP|TP)-/.test(a || '') || V.r(a, 'stroke_rate', 410) > 0, yaw: -0.5, pitch: 0.55, tmax: 400,
  views: { all: { label: 'Forge shop', tgt: [18, 0, 2], dist: 90 }, l1: { label: 'Press line 1', assets: ['IH-01', 'FP-01', 'TP-01'] }, l2: { label: 'Press line 2', assets: ['IH-02', 'FP-02', 'TP-02'] },
    ht: { label: 'Heat treatment', assets: ['HF-01', 'QT-01', 'TF-01'] }, fin: { label: 'Finishing', assets: ['SB-01', 'MPI-01', 'CNC-01', 'CNC-02', 'VMC-01'] } },
  tags: { 'BS-01': 'Billet shear', 'IH-01': 'Press line 1', 'IH-02': 'Press line 2', ht: 'Harden, quench, temper', fin: 'Shot blast and MPI', cell: 'Machining cell' },
  calls: { all: [['FP-02', 'oil_temp', 'FP-02 oil'], ['QT-01', 'oil_temp', 'Quench oil'], ['TF-01', 'temp', 'Temper'], ['TP-01', 'clutch_air', 'TP-01 clutch air'], ['IH-01', 'billet_temp', 'IH-01 billet']],
    l1: [['IH-01', 'billet_temp', 'Billet'], ['IH-01', 'coil_water_out', 'Coil water'], ['FP-01', 'hyd_pressure', 'FP-01 pressure'], ['FP-01', 'die_temp', 'Die'], ['TP-01', 'clutch_air', 'Clutch air'], ['TP-01', 'brake_angle', 'Brake angle']],
    l2: [['IH-02', 'billet_temp', 'Billet'], ['FP-02', 'oil_temp', 'FP-02 oil'], ['FP-02', 'hyd_pressure', 'FP-02 pressure'], ['FP-02', 'die_temp', 'Die'], ['TP-02', 'stroke_rate', 'TP-02 strokes']],
    ht: [['HF-01', 'zone2_temp', 'Hardening zone 2'], ['HF-01', 'carbon_pot', 'Carbon potential'], ['QT-01', 'oil_temp', 'Quench oil'], ['QT-01', 'agitator_current', 'Agitator'], ['TF-01', 'temp', 'Temper'], ['TF-01', 'soak_time', 'Soak']],
    fin: [['SB-01', 'almen', 'Almen'], ['SB-01', 'dust_dp', 'Dust filter ΔP'], ['MPI-01', 'uv_intensity', 'UV'], ['MPI-01', 'bath_conc', 'Bath'], ['CNC-01', 'spindle_load', 'CNC-01 spindle'], ['VMC-01', 'coolant_conc', 'VMC coolant']] },
  info: { all: ['Forge shop', 'Billets are sheared, heated to about 1,200 °C and forged on the 1,600 t and 2,500 t presses, trimmed, hardened, quenched in oil and tempered, then shot blasted, crack tested and machined. Press flywheels turn while the presses run; in cutaway the billets glow in the heaters and the forgings in the furnace.',
    [['IH-01', 'billet_temp', 'IH-01 billet'], ['FP-02', 'oil_temp', 'FP-02 oil'], ['HF-01', 'zone2_temp', 'Hardening'], ['QT-01', 'oil_temp', 'Quench oil'], ['TF-01', 'temp', 'Temper'], ['MPI-01', 'uv_intensity', 'MPI UV']]] },
  flows: [], flowNote: 'Flywheels turn while the presses run; Thermal shows the heaters, furnaces and the quench oil',
  watch: { all: 'Quench oil running hot with the tower supply warm gives soft forgings: the hardness check after temper catches it a shift late. A press hydraulic oil climbing with the cooling water warm needs the tower before the next shift.' },
};

/* ================= utilities and lab ================= */
const heatUtil = { tx: () => 55, ac: (V) => V.r('AC-01', 'oil_temp', 84), ct: (V) => V.r('CT-01', 'supply_temp', 31) };
const flowColUtil = { power: '#f2c14e', air: '#9fd3f0', water: '#4aa3df', hot: '#e0866a' };
const labelsUtil = [
  [[-5, -6, 4.8], '11 kV incomer', 'EM-01'], [[7, -6, 6], 'Compressor house', 'AC-01'], [[18.5, -6, 7.4], 'Cooling tower', 'CT-01'], [[12, 7.5, 5.6], 'Metallurgy lab', null],
  [[4, 7.5, 2.2], 'Spectrometer', 'SPM-01', 1, 1], [[10, 7.5, 3.2], 'Hardness tester', 'HBT-01', 1, 1], [[18, 7.5, 3.4], 'CMM', 'CMM-01', 1, 1],
];

const utilBoard = {
  title: '3D twin · utilities and lab · incomer, compressor, cooling tower, metallurgy lab · live', note: '3D model of the utility block and the lab: the 11 kV incomer, the air compressor, the cooling tower for the press hydraulics and heaters, and the spectrometer, hardness tester and CMM. Values from the meters, the tower and the lab instruments. Assets near a limit or in alarm are tinted; the tower fans turn while they run.',
  model: 'models/logbook-util.glb', labels: labelsUtil, heat: heatUtil, flowCol: flowColUtil, cutaway: true,
  spinOn: (a, V) => a !== 'CT-01' || V.r('CT-01', 'fan_current', 21) > 2, yaw: -0.55, pitch: 0.55, tmax: 200,
  views: { all: { label: 'Utilities and lab', tgt: [12, 0, 1], dist: 60 }, em: { label: 'Incomer', assets: ['EM-01'] }, ac: { label: 'Compressor', assets: ['AC-01'] }, ct: { label: 'Cooling tower', assets: ['CT-01'] }, lab: { label: 'Lab', assets: ['SPM-01', 'HBT-01', 'CMM-01'] } },
  tags: { em: '11 kV incomer', ac: 'Compressor', ct: 'Cooling tower', lab: 'Metallurgy and metrology lab' },
  calls: { all: [['CT-01', 'supply_temp', 'Tower supply'], ['HBT-01', 'hardness', 'Hardness'], ['EM-01', 'kva', 'Demand'], ['AC-01', 'pressure', 'Air header'], ['SPM-01', 'carbon', 'Carbon']],
    em: [['EM-01', 'kva', 'Demand'], ['EM-01', 'kw', 'Load'], ['EM-01', 'pf', 'Power factor']], ac: [['AC-01', 'pressure', 'Header'], ['AC-01', 'oil_temp', 'Oil'], ['AC-01', 'kw', 'kW']],
    ct: [['CT-01', 'supply_temp', 'Supply'], ['CT-01', 'return_temp', 'Return'], ['CT-01', 'fan_current', 'Fan current']],
    lab: [['SPM-01', 'carbon', 'Carbon'], ['SPM-01', 'cr', 'Chromium'], ['HBT-01', 'hardness', 'Hardness'], ['HBT-01', 'tat', 'Turnaround'], ['CMM-01', 'cpk', 'Cpk'], ['CMM-01', 'queue', 'CMM queue']] },
  info: { all: ['Utilities and lab', 'The 11 kV incomer feeds the shop; the compressor serves the press clutches and the shot blast; the cooling tower cools the press hydraulics and the heater coils. The lab checks chemistry, hardness and dimensions of every heat and batch.',
    [['CT-01', 'supply_temp', 'Tower supply'], ['EM-01', 'kva', 'Demand'], ['EM-01', 'pf', 'Power factor'], ['AC-01', 'pressure', 'Air header'], ['HBT-01', 'hardness', 'Hardness'], ['CMM-01', 'cpk', 'Cpk']]] },
  flows: [['Power', 'power'], ['Compressed air', 'air'], ['Cooling water', 'water'], ['Return water', 'hot']],
  watch: { all: 'A warm tower supply shows up first as hot press oil and hot quench oil, then as soft forgings at the hardness tester a shift later.' },
};

export default gltfBoards({ 'twin-log-forge': forge, 'twin-log-util': utilBoard });
