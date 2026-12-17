/* Cement: two 3D twins of Aravali Cement Unit 2, one real model made in Blender (web/scripts/blender/cement.py) and
   drawn with three.js (twin-gltf.jsx). Kiln line: crusher, limestone store and cross-belt analyser, raw mill and
   blending silo, the 2-string 5-stage preheater with the calciner and tertiary air duct, the 64 m rotary kiln on three
   tyres with the girth gear drive, the grate cooler and clinker silo, coal mill, WHRS (PH and AQC boilers, turbine),
   ID fan, bag house and stack with CEMS. Grinding unit: feed bins, two ball mills, separator, cement silos, rotary
   packers and truck loading, plus the CPP, substation, solar and compressors.
   Cutaway is on by default: it opens the cyclones (dip tubes, meal on the cones), the calciner, the kiln (refractory,
   coating, the ring at 22–26 m, clinker bed and flame), the cooler (grate, clinker bed, roller crusher), the raw and
   coal mills (table, rollers, separator), the ball mills (liners, diaphragm, media charge), the bag filters and the
   buildings. Thermal colours the kiln shell bands by the scanner (hot spot at the live position). */
import { gltfBoards } from './twin-gltf.jsx';

const KX1 = 40, KZ = 9.5, kx = d => KX1 - d;
const MODEL = 'models/cement.glb';

/* thermal values per heat key (°C), from the live tags where there is one (shared by both boards: one model) */
const r = (a, t, d) => V => V.r(a, t, d);
const shell = i => V => { const peak = V.r('KL-01', 'shell_temp', 305), hot = V.r('KCAM-01', 'hot_zone', 38), d = 8 * i + 4;
  return 165 + (peak - 165) * Math.exp(-(((d - hot) / 8) ** 2)) + 60 * Math.exp(-(((d - 12) / 9) ** 2)); };
const lining = i => V => { const bz = V.r('KL-01', 'burning_zone', 1240), d = 8 * i + 4; return 950 + (bz + 160 - 950) * Math.exp(-d / 22); };
const heat = {
  ph1: () => 330, ph2: () => 520, ph3: () => 680, ph4: r('PH-01', 'c4_cone', 812), ph5: r('PH-01', 'c5_outlet_temp', 865),
  calc: r('PC-01', 'temp', 880), calc_out: r('PC-01', 'temp', 880), kiln_in: () => 1060, tad: r('CL-01', 'ter_air', 846),
  sh0: shell(0), sh1: shell(1), sh2: shell(2), sh3: shell(3), sh4: shell(4), sh5: shell(5), sh6: shell(6), sh7: shell(7),
  lin0: lining(0), lin1: lining(1), lin2: lining(2), lin3: lining(3), lin4: lining(4), lin5: lining(5), lin6: lining(6), lin7: lining(7),
  coat: V => V.r('KL-01', 'burning_zone', 1240) - 160, ring: V => 820 + V.r('KL-01', 'ring_risk', 14) * 2,
  bed0: V => V.r('KL-01', 'burning_zone', 1240) + 150, bed1: () => 1250, bed2: () => 1020, bed3: () => 880,
  hood: r('CL-01', 'sec_air', 1113), cg0: r('CL-01', 'sec_air', 1113), cg1: () => 780, cg2: () => 430, cg3: V => V.r('CL-01', 'clinker_temp', 118) + 60, cooler: () => 220,
  silo: () => 120, whr_ph: V => V.r('WHR-01', 'ph_boiler_out', 215) + 60, whr_aqc: () => 340, steam: r('WHR-01', 'steam_temp', 368),
  gas: r('WHR-01', 'ph_boiler_out', 215), bagh: () => 110, stack: () => 105, stack2: () => 110, stack3: () => 140,
  rawmill: () => 90, coalmill: r('CML-01', 'outlet_temp', 72), cm: () => 112, cm_in: () => 118, sep: () => 95, bearing: (V, a) => V.r(a, 'bearing_temp', 62),
};
const flows = [['Raw meal', 'meal'], ['Kiln gas', 'gasf'], ['Tertiary air', 'hotair'], ['Clinker', 'clinker'], ['Coal', 'coal'], ['Limestone', 'stone'], ['Steam', 'steam']];
const flowCol = { meal: '#d9bf86', gasf: '#8e969e', hotair: '#e59a6c', clinker: '#d07a45', coal: '#2e2f33', stone: '#eadfc4', steam: '#e0643f', cement: '#c8c7c1', afr: '#a89463', bags: '#e8d9b4' };
const spinOn = (a, V) => (a === 'KL-01' ? V.r('KL-01', 'rpm', 3.3) > 0.2 : a && a.startsWith('CM-') ? V.r(a, 'feed', 165) > 5 : a && a.startsWith('PK-') ? V.r(a, 'bags', 2300) > 100 : true);
const plumes = [[[-120, -20, 100], 5, 3.4], [[42, 29, 36], 3, 1.8], [[-62, -84, 62], 4, 2.6]];

/* ---------------- kiln line ---------------- */
const PYRO = ['CR-01', 'BC-03', 'VCAM-03', 'RMX-01', 'RM-01', 'RMF-01', 'PH-01', 'PC-01', 'AFR-01', 'ID-01', 'CEMS-01', 'KL-01', 'KDG-01', 'KCAM-01', 'CL-01', 'CCAM-01', 'CML-01', 'WHR-01'];
/* name tags: [point, label, asset, near (only when close), cutaway only] */
const pyroLabels = [
  [[-36.5, -14.6, 92], 'C1', 'PH-01', 1], [[-41, -11.6, 79], 'C2', 'PH-01', 1], [[-32, -11.6, 63], 'C3', 'PH-01', 1], [[-41, -11.6, 47], 'C4', 'PH-01', 1], [[-32, -11.6, 31], 'C5', 'PH-01', 1],
  [[-41, -8, 37], 'Dip tube and meal', 'PH-01', 1, 1], [[-19, -3.6, 42], 'Calciner', 'PC-01'], [[-26, -4.6, 15.5], 'Kiln inlet', 'PC-01', 1], [[12, 6.6, 20.5], 'Tertiary air duct', 'PC-01', 1],
  [[6, -2.8, 12.8], 'Rotary kiln', 'KL-01'], [[kx(42), -4, 13.6], 'Girth gear', 'KL-01', 1], [[kx(42) - 8, -3.6, 10.6], 'Kiln drive', 'KDG-01', 1], [[kx(34), -3.2, 12.6], 'Tyre', 'KL-01', 1],
  [[kx(12), 0, KZ + 1.2], 'Burning zone coating', 'KL-01', 1, 1], [[kx(24), 0, KZ + 1.6], 'Ring 22–26 m', 'KL-01', 1, 1], [[kx(38), 0, KZ + 2.0], 'Refractory 36–40 m', 'KL-01', 1, 1],
  [[kx(8), 0, KZ - 0.9], 'Clinker bed', 'KL-01', 1, 1], [[kx(52), 0, KZ - 0.9], 'Hot meal', 'KL-01', 1, 1], [[kx(2), 0, KZ + 0.3], 'Flame', 'KCAM-01', 1, 1],
  [[61, -4.4, 12], 'Grate cooler', 'CL-01'], [[52, 0, 4.4], 'Grate and clinker bed', 'CL-01', 1, 1], [[75.4, 0, 3.2], 'Roller crusher', 'CL-01', 1, 1], [[51, 0, 10.6], 'Burner', 'KL-01', 1],
  [[46.4, -2.6, 14.6], 'Kiln camera', 'KCAM-01', 1], [[10, -17, 10.6], 'Shell scanner', 'KCAM-01', 1], [[48, -4.9, 14.8], 'Cooler camera', 'CCAM-01', 1], [[100, 40, 37], 'Clinker silo', 'CL-01'],
  [[-100, 18, 25.5], 'Raw mill', 'RM-01'], [[-100, 18, 6.4], 'Table and rollers', 'RM-01', 1, 1], [[-100, 18, 16.5], 'Separator', 'RM-01', 1, 1], [[-126, 18, 9], 'Mill fan', 'RMF-01', 1],
  [[-150, 72, 16], 'Crusher', 'CR-01'], [[-111, 66, 10.5], 'Limestone store', 'BC-03', 1], [[-112, 54.5, 6], 'Cross-belt analyser', 'RMX-01', 1], [[-136, 80.5, 8.6], 'Belt camera', 'VCAM-03', 1],
  [[-78, 34, 52], 'Blending silo', 'RM-01', 1], [[-59.5, 0, 73.5], 'PH boiler', 'WHR-01'], [[62, 20, 28], 'AQC boiler', 'WHR-01'], [[112, -22, 15.5], 'WHR turbine', 'WHR-01', 1],
  [[-62, -22, 9.5], 'ID fan', 'ID-01'], [[-92, -20, 19.5], 'Bag house', 'ID-01', 1], [[-120, -20, 103], 'Stack · CEMS', 'CEMS-01'], [[14, 26, 16], 'Coal mill', 'CML-01'], [[29, 22, 18.4], 'Coal bag filter', 'CML-01', 1],
  [[-4, -25, 10.4], 'AF shed', 'AFR-01', 1],
];
const pyro = {
  model: MODEL,
  title: '3D twin · kiln line 1 · raw mill, preheater, kiln, cooler, coal mill and WHRS · live',
  note: '3D model of the plant (Blender); values from the DCS, kiln shell scanner, cameras, CEMS, cross-belt analyser and WHRS. Cutaway (on) opens the cyclones, calciner, kiln, cooler and mills; Thermal shows the shell scan.',
  views: {
    all: { label: 'Kiln line', assets: PYRO, distK: 0.95, pitch: 0.45 },
    raw: { label: 'Raw', assets: ['CR-01', 'BC-03', 'VCAM-03', 'RMX-01', 'RM-01', 'RMF-01'], distK: 0.95, yaw: -0.85, pitch: 0.48 },
    ph: { label: 'Preheater', assets: ['PH-01', 'PC-01', 'AFR-01'], distK: 1.15, yaw: 0.35, pitch: 0.28 },
    kiln: { label: 'Kiln', assets: ['KL-01', 'KDG-01', 'KCAM-01'], distK: 1.2, yaw: 0.12, pitch: 0.46 },
    cooler: { label: 'Cooler', assets: ['CL-01', 'CCAM-01'], distK: 1.0, yaw: 0.45, pitch: 0.62 },
    coal: { label: 'Coal mill', assets: ['CML-01'], distK: 1.3, yaw: -2.62, pitch: 0.5 },
    whr: { label: 'WHRS', assets: ['WHR-01'], distK: 0.8, yaw: 0.4, pitch: 0.5 },
  },
  labels: pyroLabels, heat, yaw: 0.5, pitch: 0.45, tmax: 1450, cutaway: true,
  glows: [[37.6, 0, KZ], [35, 0, KZ + 0.1], [32, 0, KZ], [29, 0, KZ - 0.1], [26, 0, KZ]], glowSize: 4.2,
  plumes, spinOn,
  tags: { ph: 'Preheater 2 × 5 + calciner', kiln: 'Rotary kiln 7,200 tpd', cooler: 'Grate cooler', coal: 'Coal mill', raw: 'Raw mill', whr: 'WHRS 12 MW' },
  calls: {
    all: [['PH-01', 'c4_draft', 'C4 draft'], ['KL-01', 'shell_temp', 'Kiln shell max'], ['KL-01', 'free_lime', 'Free lime'], ['CL-01', 'clinker_temp', 'Clinker out'], ['CML-01', 'co_ppm', 'Coal mill CO'], ['WHR-01', 'power_mw', 'WHR power']],
    raw: [['CR-01', 'throughput', 'Crusher'], ['VCAM-03', 'joint', 'Worst splice joint'], ['RMX-01', 'lsf', 'LSF, raw mix'], ['RM-01', 'feed', 'Raw mill feed'], ['RM-01', 'residue', 'Residue 90 µm'], ['RMF-01', 'vibration', 'Mill fan vibration']],
    ph: [['PH-01', 'c4_draft', 'C4 draft'], ['PH-01', 'c4_cone', 'C4 cone temp'], ['PH-01', 'jam_index', 'Jam risk · string 2'], ['PH-01', 'c5_outlet_temp', 'C5 outlet'], ['PC-01', 'temp', 'Calciner outlet'], ['AFR-01', 'tsr', 'Thermal substitution']],
    kiln: [['KL-01', 'feed', 'Kiln feed'], ['KL-01', 'shell_temp', 'Shell max'], ['KL-01', 'burning_zone', 'Burning zone'], ['KL-01', 'ring_risk', 'Ring risk 22–26 m'], ['KDG-01', 'vibration', 'Drive gearbox'], ['KCAM-01', 'flame_len', 'Flame length'], ['KCAM-01', 'coating_idx', 'Coating index']],
    cooler: [['CL-01', 'clinker_temp', 'Clinker out'], ['CL-01', 'grate_pressure', 'Grate pressure'], ['CL-01', 'sec_air', 'Secondary air'], ['CCAM-01', 'red_river', 'Red river'], ['CCAM-01', 'inlet_build', 'Inlet build-up']],
    coal: [['CML-01', 'outlet_temp', 'Outlet temp'], ['CML-01', 'co_ppm', 'Bag filter CO'], ['CML-01', 'feed', 'Coal feed']],
    whr: [['WHR-01', 'power_mw', 'WHR power'], ['WHR-01', 'possible_mw', 'Possible now (AI)'], ['WHR-01', 'steam_temp', 'Steam temp'], ['WHR-01', 'ph_boiler_out', 'PH boiler gas out']],
  },
  info: {
    all: ['Kiln line 1 · 7,200 tpd', 'Limestone from the crusher goes through the store and the cross-belt analyser to the raw mill; raw meal from the blending silo climbs to the 2-string preheater and calciner, through the 64 m kiln to the grate cooler and clinker silo. Kiln gas goes through the PH boiler, ID fan, raw mill and bag house to the stack.',
      [['KL-01', 'feed', 'Kiln feed'], ['HB-01', 'sph', 'Specific heat'], ['KL-01', 'free_lime', 'Free lime'], ['PH-01', 'c4_draft', 'C4 draft'], ['AFR-01', 'tsr', 'Thermal substitution'], ['WHR-01', 'power_mw', 'WHR power']]],
    ph: ['Preheater · 2 strings × 5 stages', 'Meal falls from cyclone to cyclone against the rising kiln gas; C4 meal goes to the calciner, which burns about 60 % of the fuel with tertiary air from the cooler. Cutaway shows the dip tubes and the meal on the cones, where a jam starts.',
      [['PH-01', 'c4_draft', 'C4 draft'], ['PH-01', 'c4_cone', 'C4 cone'], ['PH-01', 'jam_index', 'Jam risk · string 2'], ['PH-01', 'jam_s1', 'Jam risk · string 1'], ['PC-01', 'temp', 'Calciner outlet'], ['PC-01', 'calc_deg', 'Calcination']]],
    kiln: ['Rotary kiln · 4.8 × 64 m', 'Thermal shows the shell scanner bands with the hot spot at its live position. Cutaway opens the shell: refractory, burning zone coating, the ring at 22–26 m, the clinker bed and the flame.',
      [['KL-01', 'shell_temp', 'Shell max'], ['KL-01', 'burning_zone', 'Burning zone'], ['KL-01', 'ring_risk', 'Ring risk'], ['KL-01', 'lining_days', 'Lining life left'], ['KCAM-01', 'flame_len', 'Flame length'], ['KCAM-01', 'hot_zone', 'Hot spot position']]],
    cooler: ['Grate cooler', 'Clinker falls from the kiln onto the reciprocating grate; fans blow air up through the bed. The hottest air goes back to the kiln (secondary) and the calciner (tertiary), the middle air to the AQC boiler. The roller crusher breaks the clinker at the end.',
      [['CL-01', 'clinker_temp', 'Clinker out'], ['CL-01', 'sec_air', 'Secondary air'], ['CL-01', 'ter_air', 'Tertiary air'], ['CL-01', 'grate_pressure', 'Grate pressure'], ['CCAM-01', 'red_river', 'Red river'], ['CCAM-01', 'inlet_build', 'Inlet build-up']]],
    whr: ['Waste heat recovery · 12 MW', 'The PH boiler takes the preheater exit gas, the AQC boiler the cooler mid-air; their steam drives one turbine with an air-cooled condenser.',
      [['WHR-01', 'power_mw', 'WHR power'], ['WHR-01', 'possible_mw', 'Possible now'], ['WHR-01', 'steam_temp', 'Steam temp'], ['WHR-01', 'ph_boiler_out', 'PH boiler gas out']]],
  },
  flows, flowCol, flowNote: 'Kiln, tyres and girth gear turn at the live speed',
  watch: { all: 'C4 draft rising toward -18 mbar with a falling cone temperature is a cyclone jam building. Free lime above 1.5 % with a long flame and red river at the cooler inlet points to an unstable burning zone.' },
};

/* ---------------- grinding unit ---------------- */
const GRIND = ['CM-01', 'CM-02', 'MCH-01', 'MCH-02', 'PK-01', 'PK-02', 'BCAM-01'];
const grindLabels = [
  [[57, -54, 8.4], 'Cement mill 1', 'CM-01'], [[57, -70, 8.4], 'Cement mill 2', 'CM-02'], [[58, -54, 4.6], 'Media charge', 'MCH-01', 1, 1], [[58, -70, 4.6], 'Media charge', 'MCH-02', 1, 1],
  [[54.1, -54, 7.6], 'Diaphragm', 'CM-01', 1, 1], [[62.4, -57.6, 8.4], 'Girth gear', 'CM-01', 1], [[86, -62, 31.5], 'Separator', 'CM-01'], [[36, -62, 23.5], 'Feed bins', 'CM-01', 1],
  [[108, -53, 37], 'Cement silos', 'PK-01'], [[100, -94, 8], 'Packer 1', 'PK-01'], [[113, -94, 8], 'Packer 2', 'PK-02'], [[106.5, -112, 9], 'Truck loading', 'BCAM-01'],
  [[106.5, -105, 12], 'Bag camera', 'BCAM-01', 1], [[90, -77, 21], 'Mill bag filter', 'CM-02', 1],
  [[-76, -70, 37], 'CPP 25 MW', 'CPP-01'], [[-30, -71, 12.5], 'Substation', 'PWR-01'], [[-138, -71, 4], 'Solar 12 MWp', 'PWR-01'], [[24, -48, 7], 'Compressors', 'AC-11'],
];
const grind = {
  model: MODEL,
  title: '3D twin · grinding unit · cement mills, silos, packing and utilities · live',
  note: '3D model of the plant (Blender); values from the mill DCS, the mill charge model, packer PLCs, the bag camera and the EMS. Mills and packers turn live; Cutaway (on) opens the mill house, the mills (liners, diaphragm, media charge) and the packing hall.',
  views: {
    all: { label: 'Grinding unit', assets: GRIND, distK: 1.3, pitch: 0.5 },
    mills: { label: 'Cement mills', assets: ['CM-01', 'CM-02', 'MCH-01', 'MCH-02'], distK: 1.0, yaw: -0.4, pitch: 0.55 },
    pack: { label: 'Packing', assets: ['PK-01', 'PK-02', 'BCAM-01'], distK: 1.2, yaw: -0.6, pitch: 0.6 },
    util: { label: 'Utilities', assets: ['CPP-01', 'PWR-01', 'AC-11'], distK: 0.75, pitch: 0.5 },
  },
  labels: grindLabels, heat, yaw: -0.6, pitch: 0.5, tmax: 160, cutaway: true, plumes, spinOn,
  tags: { mills: 'Cement mills 1 and 2', pack: 'Packing and truck loading', util: 'CPP, power and air' },
  calls: {
    all: [['CM-02', 'bearing_temp', 'CM-2 bearing'], ['CM-01', 'feed', 'CM-1 feed'], ['MCH-01', 'kwh_t', 'CM-1 kWh/t'], ['BCAM-01', 'bursts', 'Bag bursts'], ['PK-01', 'bags', 'Packer 1']],
    mills: [['CM-01', 'feed', 'CM-1 feed'], ['CM-01', 'blaine', 'CM-1 Blaine'], ['CM-02', 'bearing_temp', 'CM-2 bearing'], ['MCH-01', 'fill', 'CM-1 charge fill'], ['MCH-02', 'wear', 'CM-2 media wear'], ['MCH-02', 'kwh_t', 'CM-2 kWh/t']],
    pack: [['PK-01', 'bags', 'Packer 1'], ['PK-02', 'bags', 'Packer 2'], ['PK-02', 'weight_sd', 'Packer 2 weight SD'], ['BCAM-01', 'bursts', 'Bursts'], ['BCAM-01', 'spill', 'Spillage'], ['BCAM-01', 'ppe_viol', 'PPE misses']],
    util: [['CPP-01', 'load', 'CPP load'], ['CPP-01', 'nhr', 'CPP net heat rate'], ['PWR-01', 'demand', 'Plant demand'], ['PWR-01', 'solar', 'Solar'], ['PWR-01', 'grid', 'Grid import'], ['AC-11', 'pressure', 'Air pressure']],
  },
  info: {
    all: ['Grinding unit · 2.5 MTPA', 'Clinker comes from the clinker silo by gallery to the feed bins with gypsum and fly ash; two ball mills grind it, the separator sends fines to the cement silos and the rotary packers fill bags onto the truck loaders under the bag camera.',
      [['CM-01', 'feed', 'CM-1 feed'], ['CM-02', 'feed', 'CM-2 feed'], ['MCH-01', 'kwh_t', 'CM-1 kWh/t'], ['MCH-02', 'kwh_t', 'CM-2 kWh/t'], ['CM-02', 'bearing_temp', 'CM-2 bearing'], ['BCAM-01', 'bursts', 'Bag bursts']]],
    mills: ['Cement mills · ball mills', 'Cutaway opens the shells: liners, the diaphragm between the two compartments and the media charge. kWh/t rising with a falling charge fill means the media needs a top-up.',
      [['MCH-01', 'fill', 'CM-1 charge fill'], ['MCH-02', 'fill', 'CM-2 charge fill'], ['MCH-01', 'wear', 'CM-1 media wear'], ['MCH-02', 'wear', 'CM-2 media wear'], ['CM-01', 'blaine', 'CM-1 Blaine'], ['CM-01', 'str28_pred', '28-day strength (AI)']]],
    util: ['Utilities', 'The 25 MW CPP, the grid, 12 MWp solar, WHRS and BESS feed the plant; the compressor house supplies the plant air.',
      [['CPP-01', 'load', 'CPP load'], ['CPP-01', 'nhr', 'Net heat rate'], ['PWR-01', 'demand', 'Plant demand'], ['PWR-01', 'cost', 'Blended power cost'], ['AC-11', 'pressure', 'Air pressure'], ['SCAM-01', 'ppe', 'PPE misses']]],
  },
  flows: [['Clinker', 'clinker'], ['Cement', 'cement'], ['Bags', 'bags'], ['Kiln gas', 'gasf']], flowCol, flowNote: 'Mills and packers turn at the live speed',
  watch: { all: 'kWh/t rising with a falling charge fill means the media needs a top-up. A mill bearing 10 °C above its twin points to lubrication or alignment.' },
};

export default gltfBoards({ 'twin-kiln': pyro, 'twin-grinding': grind });
