/* Sheet surface vision: three 3D twins, real models made in Blender (web/scripts/blender/sheet_vision.py, one GLB per
   line) and drawn with three.js (twin-gltf.jsx).
     twin-al   Bharuch: aluminium cold mill 1 and tension levelling line 1
     twin-crm  Khopoli: pickling line and 5-stand tandem cold mill
     twin-ccl  Ranjangaon: colour coating line 1, 2-coat 2-bake
   Each line has the strip on its pass line from payoff to recoiler, the surface inspection station (top and bottom
   camera banks under LED light bars, with the camera fields of view), the vision server room and the incomer.
   Cutaway is on by default: it opens the hall, the process tanks, the oven zones and the server room. */
import { gltfBoards } from './twin-gltf.jsx';

const flowCol = { strip: '#c4c8ce', emul: '#e2dcc8' };
const r = (a, t, d) => V => V.r(a, t, d);
const svcLabels = (x, y, gpu, inc) => [[[x - 1.5, y - 2.2, 3.4], 'Vision server', gpu], [[x + 5.2, y, 3.6], 'Incomer', inc, 1]];
const sisLabels = (x, y, sisA, top, bot) => [[[x, y, 6.4], 'Inspection station', sisA], [[x, y - 2.6, 4.8], 'Top cameras', top, 1], [[x, y - 2.6, 0.6], 'Bottom cameras', bot, 1]];

/* ================= Bharuch ================= */
const labelsAl = [[[-44, 12, 5.2], 'Mill payoff', 'ALCM-01', 1], [[-24, 12, 13.6], 'Cold mill 1', 'ALCM-01'], [[-12, 12, 3.4], 'Side trimmer', 'ALTR-01'], [[-2, 12, 5.0], 'Tension reel', 'ALCM-01', 1],
  [[-46, -10, 5.0], 'TLL payoff', 'ALTL-01', 1], [[-30, -10, 4.2], 'Bridle 2', 'ALBR-02'], [[-20, -10, 4.0], 'Degreaser', 'ALTL-01', 1], [[-8, -10, 5.0], 'Leveller', 'ALTL-01'],
  ...sisLabels(16, -10, 'ALSIS-01', 'ALCAM-T', 'ALCAM-B'), [[34, -10, 5.0], 'Recoiler', 'ALTL-01', 1], ...svcLabels(30, 14, 'AL-GPU', 'AL-INC')];

/* ================= Khopoli ================= */
const STX = [-18, -10, -2, 6, 14];
const heatCr = { acid: () => 80, emul: r('CREM-01', 'temp', 52) };
const labelsCr = [[[-74, 0, 5.2], 'Payoff', null, 1], [[-49, 0, 4.0], 'Pickling tanks', null], [[-31, 0, 3.6], 'Dryer', null, 1],
  ...STX.map((x, i) => [[x, 0, 10.4], 'Stand ' + (i + 1), 'CRM-S' + (i + 1), i % 2 === 1]), [[-4, -10, 4.4], 'Emulsion tanks', 'CREM-01'],
  ...sisLabels(22, 0, 'CRSIS-01', 'CRCAM-T', 'CRCAM-B'), [[40, 0, 5.2], 'Tension reel', 'CRM-EX'], ...svcLabels(26, 12, 'CR-GPU', 'CR-INC')];

/* ================= Ranjangaon ================= */
const heatCc = { primer: V => V.r('CCOV-02', 'zone3', 320) - 60, z1: V => V.r('CCOV-02', 'zone3', 320) - 90, z2: V => V.r('CCOV-02', 'zone3', 320) - 40, z3: r('CCOV-02', 'zone3', 320), z4: V => V.r('CCOV-02', 'pmt', 232) + 20 };
const labelsCc = [[[-66, 0, 5.2], 'Payoff', null, 1], [[-52, 0, 10.0], 'Entry accumulator', null, 1], [[-35, 0, 4.0], 'Cleaning', 'CCCL-01'], [[-9, 0, 5.0], 'Primer oven', null],
  [[0, 0, 4.6], 'Finish coater', 'CCFC-01'], [[21, 0, 5.4], 'Finish oven', 'CCOV-02'], [[21, 0, 2.8], 'Zones 1 to 4', 'CCOV-02', 1, 1], [[22, 7, 12.6], 'RTO', 'CCOV-02', 1],
  [[44.6, 0, 5.4], 'Colour gauge', 'CCSP-01'], ...sisLabels(52, 0, 'CCSIS-01', 'CCCAM-T', 'CCCAM-B'), [[66, 0, 10.0], 'Exit accumulator', 'CCEX-01', 1], [[74, 0, 5.2], 'Recoiler', 'CCEX-01', 1],
  ...svcLabels(52, 11, 'CC-GPU', 'CC-INC')];

const camCalls = (sisA, top, bot) => [[sisA, 'defects_k', 'Defects /1,000 m²'], [sisA, 'severe', 'Severe per coil'], [sisA, 'edge_def', 'Edge defects'], [sisA, 'latency', 'Latency'], [top, 'conf', 'Top bank confidence'], [bot, 'conf', 'Bottom bank confidence'], [bot, 'lens', 'Bottom lens fouling'], [top, 'illum', 'Top illumination']];
const svcCalls = (gpu, inc) => [[gpu, 'util', 'GPU load'], [gpu, 'temp', 'GPU temp'], [gpu, 'queue', 'Frame queue'], [inc, 'load', 'Incomer load'], [inc, 'pf', 'Power factor']];
const al = {
  title: '3D twin · aluminium cold mill 1 and tension levelling line 1 · Bharuch · live', note: '3D model from the line layout (lengths shortened); values from the mill, bridle, leveller, inspection station and cameras. The strip runs at line speed; Cutaway opens the hall, the degreaser and the server room (Blender model).',
  model: 'models/sheet-vision-al.glb', flowCol, cutaway: true, yaw: -0.35, pitch: 0.55, tmax: 120, labels: labelsAl,
  views: { all: { label: 'Both lines', tgt: [6, 1, 2], dist: 118 }, mill: { label: 'Cold mill', assets: ['ALCM-01'], tgt: [-24, 12, 3], dist: 34, yaw: 2.85, pitch: 0.32 }, trim: { label: 'Trimmer', assets: ['ALTR-01'], distK: 1.3 }, bridle: { label: 'Bridle 2', assets: ['ALBR-02'], distK: 1.2 },
    level: { label: 'Leveller', assets: ['ALTL-01'], distK: 1.0 }, vision: { label: 'Vision', assets: ['ALSIS-01', 'ALCAM-T', 'ALCAM-B'], distK: 1.4, yaw: -0.9, pitch: 0.35 }, svc: { label: 'Server', assets: ['AL-GPU', 'AL-INC'], distK: 1.1 } },
  tags: { mill: 'Cold mill 1 · 6-high', bridle: 'Entry bridle 2', level: 'Degreaser and leveller', vision: 'Surface inspection', svc: 'Vision server' },
  calls: { all: [['ALCM-01', 'mark_rep', 'Mill roll marks'], ['ALBR-02', 'slip', 'Bridle 2 slip'], ['ALSIS-01', 'defects_k', 'Defect density'], ['ALSIS-01', 'edge_def', 'Edge defects'], ['ALTR-01', 'burr', 'Trim burr'], ['ALTL-01', 'speed', 'Line speed']],
    mill: [['ALCM-01', 'speed', 'Mill speed'], ['ALCM-01', 'force', 'Roll force'], ['ALCM-01', 'oil_conc', 'Rolling oil'], ['ALCM-01', 'mark_rep', 'Roll marks']], trim: [['ALTR-01', 'burr', 'Burr'], ['ALTR-01', 'clearance', 'Knife clearance'], ['ALTR-01', 'trim', 'Trim width']],
    bridle: [['ALBR-02', 'slip', 'Slip'], ['ALBR-02', 'current', 'Drive current'], ['ALBR-02', 'vib', 'Vibration']], level: [['ALTL-01', 'speed', 'Speed'], ['ALTL-01', 'tension', 'Tension'], ['ALTL-01', 'thick', 'Thickness'], ['ALTL-01', 'width', 'Width']],
    vision: camCalls('ALSIS-01', 'ALCAM-T', 'ALCAM-B'), svc: svcCalls('AL-GPU', 'AL-INC') },
  info: { all: ['Aluminium sheet · Bharuch', 'Cold mill 1 (6-high, 1,850 mm) rolls to gauge and trims the edges; the tension levelling line degreases and flattens the strip. The surface inspection station at the levelling line exit has four top and four bottom cameras under LED light bars.',
    [['ALSIS-01', 'defects_k', 'Defect density'], ['ALSIS-01', 'severe', 'Severe per coil'], ['ALBR-02', 'slip', 'Bridle 2 slip'], ['ALCM-01', 'mark_rep', 'Mill roll marks'], ['ALTR-01', 'burr', 'Trim burr'], ['AL-GPU', 'util', 'GPU load']]] },
  flows: [['Strip', 'strip']],
  watch: { all: 'Bridle slip leaves scratch bands that the station reports as rising defect density in one lane. Edge defects with a rising burr point at worn trimmer knives. Roll marks repeating at the work-roll pitch mean a roll change on the mill.' },
};
const cr = {
  title: '3D twin · pickling line and 5-stand tandem cold mill · Khopoli · live', note: '3D model from the line layout (lengths shortened); values from the stands, emulsion system, mill exit and inspection station. Work rolls turn faster stand by stand as the strip thins; Cutaway opens the hall, the pickling tanks and the server room (Blender model).',
  model: 'models/sheet-vision-crm.glb', flowCol, cutaway: true, yaw: -0.3, pitch: 0.55, tmax: 120, heat: heatCr, labels: labelsCr, spinOn: (a, V) => (a && a.startsWith('CRM-S') ? V.r('CRM-EX', 'speed', 600) > 5 : true),
  views: { all: { label: 'Line', tgt: [-12, 0, 2], dist: 138 }, stands: { label: 'Stands', assets: STX.map((x, i) => 'CRM-S' + (i + 1)), distK: 1.0 }, s5: { label: 'Stand 5', assets: ['CRM-S5'], distK: 2.0, yaw: -0.25, pitch: 0.3 }, emul: { label: 'Emulsion', assets: ['CREM-01'], distK: 1.1 },
    vision: { label: 'Vision', assets: ['CRSIS-01', 'CRCAM-T', 'CRCAM-B'], distK: 1.4, yaw: -0.9, pitch: 0.35 }, exit: { label: 'Exit', assets: ['CRM-EX'], distK: 1.3 }, svc: { label: 'Server', assets: ['CR-GPU', 'CR-INC'], distK: 1.1 } },
  tags: { stands: 'Tandem mill · 5 stands', emul: 'Emulsion system', vision: 'Surface inspection', exit: 'Tension reel', svc: 'Vision server' },
  calls: { all: [['CRM-S5', 'mark_rep', 'Stand 5 roll marks'], ['CRM-S5', 'vib', 'Stand 5 vibration'], ['CRSIS-01', 'defects_k', 'Defect density'], ['CRCAM-B', 'lens', 'Bottom lens fouling'], ['CREM-01', 'conc', 'Emulsion'], ['CRM-EX', 'speed', 'Exit speed']],
    stands: STX.map((x, i) => ['CRM-S' + (i + 1), 'force', 'S' + (i + 1) + ' force']), s5: [['CRM-S5', 'force', 'Roll force'], ['CRM-S5', 'vib', 'Vibration'], ['CRM-S5', 'mark_rep', 'Roll marks']],
    emul: [['CREM-01', 'conc', 'Concentration'], ['CREM-01', 'temp', 'Temperature'], ['CREM-01', 'iron', 'Iron fines']], exit: [['CRM-EX', 'speed', 'Speed'], ['CRM-EX', 'thick', 'Thickness'], ['CRM-EX', 'tension', 'Tension'], ['CRM-EX', 'width', 'Width']],
    vision: camCalls('CRSIS-01', 'CRCAM-T', 'CRCAM-B'), svc: svcCalls('CR-GPU', 'CR-INC') },
  info: { all: ['Cold rolled steel · Khopoli', 'Hot band is pickled in three acid tanks, rinsed and dried, then reduced in five 4-high stands with emulsion cooling. The inspection station between stand 5 and the tension reel has four top and four bottom cameras.',
    [['CRSIS-01', 'defects_k', 'Defect density'], ['CRM-S5', 'mark_rep', 'Stand 5 roll marks'], ['CRM-S5', 'vib', 'Stand 5 vibration'], ['CRCAM-B', 'conf', 'Bottom bank confidence'], ['CREM-01', 'iron', 'Emulsion iron'], ['CRM-EX', 'speed', 'Exit speed']]] },
  flows: [['Strip', 'strip'], ['Emulsion', 'emul']],
  watch: { all: 'Marks repeating at the work-roll circumference come from one stand: the repeat length names it. Rising stand vibration with roll marks is chatter. A fouled bottom lens shows as falling confidence on the bottom bank only; purge air pressure is the first check.' },
};
const cc = {
  title: '3D twin · colour coating line 1 · 2-coat 2-bake · Ranjangaon · live', note: '3D model from the line layout (lengths shortened); values from cleaning, coater, oven, colour gauge, inspection station and cameras. Cutaway opens the hall, the cleaning tanks and the oven zones with their heat (Blender model).',
  model: 'models/sheet-vision-ccl.glb', flowCol, cutaway: true, yaw: -0.3, pitch: 0.55, tmax: 360, heat: heatCc, labels: labelsCc,
  views: { all: { label: 'Line', tgt: [6, 2, 2], dist: 150 }, clean: { label: 'Cleaning', assets: ['CCCL-01'], distK: 1.1 }, coat: { label: 'Coater', assets: ['CCFC-01'], distK: 1.4 }, oven: { label: 'Oven', assets: ['CCOV-02'], distK: 1.0 },
    colour: { label: 'Colour', assets: ['CCSP-01'], distK: 1.5 }, vision: { label: 'Vision', assets: ['CCSIS-01', 'CCCAM-T', 'CCCAM-B'], distK: 1.4, yaw: -0.9, pitch: 0.35 }, exit: { label: 'Exit', assets: ['CCEX-01'], distK: 1.1 }, svc: { label: 'Server', assets: ['CC-GPU', 'CC-INC'], distK: 1.1 } },
  tags: { clean: 'Cleaning and pretreatment', coat: 'Finish coater', oven: 'Finish oven', vision: 'Surface inspection', exit: 'Exit and recoiler', svc: 'Vision server' },
  calls: { all: [['CCSP-01', 'delta_e', 'Colour ΔE'], ['CCOV-02', 'pmt', 'Peak metal temp'], ['CCOV-02', 'zone3', 'Oven zone 3'], ['CCSP-01', 'gloss', 'Gloss'], ['CCSIS-01', 'defects_k', 'Defect density'], ['CCEX-01', 'speed', 'Line speed']],
    clean: [['CCCL-01', 'alkali', 'Alkali'], ['CCCL-01', 'rinse_cond', 'Rinse conductivity'], ['CCCL-01', 'cleanliness', 'Cleanliness']], coat: [['CCFC-01', 'app_ratio', 'Applicator ratio'], ['CCFC-01', 'visc', 'Paint viscosity'], ['CCFC-01', 'nip', 'Nip load']],
    oven: [['CCOV-02', 'pmt', 'Peak metal temp'], ['CCOV-02', 'zone3', 'Zone 3'], ['CCOV-02', 'lel', 'Solvent LEL'], ['CCOV-02', 'gas', 'Gas']], colour: [['CCSP-01', 'delta_e', 'ΔE'], ['CCSP-01', 'gloss', 'Gloss'], ['CCSP-01', 'dft', 'Film thickness']],
    exit: [['CCEX-01', 'speed', 'Speed'], ['CCEX-01', 'thick', 'Thickness'], ['CCEX-01', 'tension', 'Tension']], vision: camCalls('CCSIS-01', 'CCCAM-T', 'CCCAM-B').slice(0, 6), svc: svcCalls('CC-GPU', 'CC-INC') },
  info: { all: ['Colour coating line 1 · Ranjangaon', 'Galvanised strip is cleaned and pretreated, primed and baked, then finish-coated on a reverse roll coater and cured in a four-zone oven. The colour gauge reads ΔE, gloss and film thickness; the inspection station has three top and three bottom cameras.',
    [['CCSP-01', 'delta_e', 'Colour ΔE'], ['CCOV-02', 'pmt', 'Peak metal temp'], ['CCSP-01', 'gloss', 'Gloss'], ['CCFC-01', 'visc', 'Paint viscosity'], ['CCSIS-01', 'defects_k', 'Defect density'], ['CC-GPU', 'util', 'GPU load']]] },
  flows: [['Strip', 'strip']],
  watch: { all: 'Colour drift with peak metal temperature falling is under-cure: gloss rises and ΔE follows. Viscosity drift at the coater shows as film thickness first. Defect clusters in one lane after the oven are usually pick-up from a dirty roll.' },
};
export default gltfBoards({ 'twin-al': al, 'twin-crm': cr, 'twin-ccl': cc });
