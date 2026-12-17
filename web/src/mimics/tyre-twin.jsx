/* Navya Tyres, Chennai plant: five 3D twins, real models made in Blender (web/scripts/blender/tyre.py, one GLB per
   area) and drawn with three.js (twin-gltf.jsx).
     twin-cure        press row 6: five dual-cavity curing presses with the steam, nitrogen and water headers
     twin-mix         mixing hall: Banbury mixers MX-01 and MX-02 with sheeters and batch-off coolers
     twin-build       components and building: triplex extruder, steel cord calender, building machine 7, green tyre camera
     twin-finish      final finish line 1: uniformity machine UF-03 and the sidewall camera
     twin-tyre-util   utilities: boiler, PSA nitrogen, air, chilled water and power
   Cutaway is on by default: it opens the hall walls and roofs, the press moulds (tyre and bladder at the platen
   temperature), the mixer chambers (rotors), the extruder barrels (screws), the uniformity machine and the camera booths. */
import { gltfBoards } from './twin-gltf.jsx';

const r = (a, t, d) => V => V.r(a, t, d);
const platen = (V, a) => (a ? V.r(a, 'platen_temp', 172) : 172);
const flowCol = { steam: '#e0643f', gas: '#8fb3d9', water: '#3f93d6', pellet: '#5a5d63', chw: '#3fa7d6', air: '#a9cbe8' };

/* ================= press row 6 ================= */
const PRESSES = [['CP-112', -10], ['CP-113', -5], ['CP-114', 0], ['CP-115', 5], ['CP-116', 10]];
const cureCalls = id => [[id, 'platen_temp', `${id.slice(3)} platen`], [id, 'bladder_p', `${id.slice(3)} bladder`], [id, 'steam_cure', `${id.slice(3)} steam a cure`]];
const boardPress = {
  model: 'models/tyre-cure.glb', flowCol, cutaway: true, tmax: 200,
  title: '3D twin · press row 6 · five dual-cavity curing presses · live', note: 'Press row 6 from the layout (Blender model): CP-112 to CP-116 with the green tyre supply and the cured tyre belt. CP-114 and CP-115 carry live values (the others are drawn for context). Cutaway lifts the roof and the upper mould halves to show the tyre on its bladder and the platens at their live temperature.',
  heat: { platen, tyre: (V, a) => platen(V, a) - 6, bladder: (V, a) => platen(V, a) + 8 },
  labels: [...PRESSES.map(([id, x]) => [[x, 0.85, 5.8], id, id === 'CP-114' || id === 'CP-115' ? id : null]),
    [[-1, 0, 2.2], 'Tyre on bladder', 'CP-114', 1, 1], [[6, 0, 2.2], 'Platen', 'CP-115', 1, 1], [[0, -2, 3.2], 'Green tyre loader', 'CP-114', 1],
    [[-12, 2.2, 5.8], 'Steam header', null, 1], [[-12, 3.9, 1.6], 'Cured tyre belt', null, 1], [[-12, -3.8, 1.6], 'Green tyre belt', null, 1]],
  yaw: -0.45, pitch: 0.5,
  views: { all: { label: 'Row 6', distK: 0.9 }, 'CP-114': { label: 'CP-114', assets: ['CP-114'], distK: 1.6 }, 'CP-115': { label: 'CP-115', assets: ['CP-115'], distK: 1.6 } },
  tags: { 'CP-114': 'Press 114 · dual cavity', 'CP-115': 'Press 115 · dual cavity' },
  calls: { all: [...cureCalls('CP-114'), ['CP-115', 'platen_temp', '115 platen'], ['CP-115', 'steam_cure', '115 steam a cure'], ['CP-114', 'cycle', '114 cure cycle']], 'CP-114': [...cureCalls('CP-114'), ['CP-114', 'cycle', 'Cure cycle']], 'CP-115': [...cureCalls('CP-115'), ['CP-115', 'cycle', 'Cure cycle']] },
  info: { all: ['Curing press row 6', 'Each dual-cavity press cures two tyres at a time: the green tyre is loaded on the bladder, the press closes, steam heats the platens and nitrogen pressurises the bladder; at the end of the cycle the press opens and the unloader takes the tyres to the belt.',
    [['CP-114', 'platen_temp', 'CP-114 platen'], ['CP-114', 'bladder_p', 'CP-114 bladder'], ['CP-114', 'steam_cure', 'CP-114 steam a cure'], ['CP-115', 'platen_temp', 'CP-115 platen'], ['CP-115', 'bladder_p', 'CP-115 bladder'], ['CP-115', 'steam_cure', 'CP-115 steam a cure']]] },
  flows: [['Steam', 'steam'], ['Nitrogen', 'gas'], ['Cooling water', 'water']],
  watch: { all: 'Steam per cure creeping up on one press with the platen temperature normal is a passing steam trap or a leaking bladder valve: check the trap before the bladder.' },
};

/* ================= mixing hall ================= */
const mixCalls = id => [[id, 'batch_temp', 'Batch drop temp'], [id, 'kwh_batch', 'Energy a batch'], [id, 'mooney', 'Mooney'], [id, 'power', 'Motor power']];
const mixLabels = ([id, x]) => [[[x, 0, 11.2], id, id], [[x, -0.6, 4.4], 'Chamber and rotors', id, 1, 1], [[x, 0, 8.4], 'Ram', id, 1], [[x + 2.9, 0.2, 3.6], 'Drive', id, 1],
  [[x, 0, 1.8], 'Sheeter', id, 1], [[x, -12.2, 4.3], 'Batch-off cooler', id, 1]];
const boardMix = {
  model: 'models/tyre-mix.glb', flowCol, cutaway: true, tmax: 160,
  title: '3D twin · mixing hall · Banbury mixers MX-01 and MX-02 · live', note: 'The two internal mixers on their three-floor structure with the ram, chamber, sheeter and batch-off cooler (Blender model). Cutaway opens the hall, the chamber and the festoon cooler: rotors and batch at the live drop temperature.',
  heat: { chamber: (V, a) => V.r(a, 'batch_temp', 110) - 20, rotor: (V, a) => V.r(a, 'batch_temp', 110) },
  spinOn: (a, V) => V.r(a, 'power', 900) > 50,
  labels: [...[['MX-01', -6], ['MX-02', 6]].flatMap(mixLabels), [[0, 14, 11.4], 'Carbon black silos', null, 1]],
  yaw: -0.5, pitch: 0.45,
  views: { all: { label: 'Mixing', distK: 0.95 }, 'MX-01': { label: 'MX-01', assets: ['MX-01'], distK: 1.2 }, 'MX-02': { label: 'MX-02', assets: ['MX-02'], distK: 1.2 } },
  tags: { 'MX-01': 'MX-01 · final batch', 'MX-02': 'MX-02 · master batch' },
  calls: { all: [['MX-01', 'batch_temp', 'MX-01 drop temp'], ['MX-01', 'mooney', 'MX-01 Mooney'], ['MX-01', 'kwh_batch', 'MX-01 kWh a batch'], ['MX-02', 'batch_temp', 'MX-02 drop temp'], ['MX-02', 'mooney', 'MX-02 Mooney'], ['MX-02', 'kwh_batch', 'MX-02 kWh a batch']], 'MX-01': mixCalls('MX-01'), 'MX-02': mixCalls('MX-02') },
  info: { all: ['Mixing hall', 'Rubber, carbon black, oil and chemicals are weighed into the hopper; the ram presses them into the chamber where the rotors mix to the drop temperature. The batch drops to the twin-screw sheeter and is cooled on the batch-off festoon.',
    [['MX-01', 'batch_temp', 'MX-01 drop temp'], ['MX-01', 'mooney', 'MX-01 Mooney'], ['MX-01', 'kwh_batch', 'MX-01 energy'], ['MX-02', 'batch_temp', 'MX-02 drop temp'], ['MX-02', 'mooney', 'MX-02 Mooney'], ['MX-02', 'kwh_batch', 'MX-02 energy']]] },
  flows: [['Carbon black and chemicals', 'pellet']],
  watch: { all: 'A drop temperature above 118 °C on the final batch risks scorch: check the chamber cooling water before slowing the rotors.' },
};

/* ================= components and building ================= */
const boardBuild = {
  model: 'models/tyre-build.glb', flowCol, cutaway: true, tmax: 140,
  title: '3D twin · components and building · triplex extruder, calender, building machine · live', note: 'The tread line from the triplex extruder head through the cooling tank to the skiver; the steel cord calender with its creel and wind-up; building machine 7 with the green tyre camera that checks each tyre before it goes to curing (Blender model). Cutaway opens the hall, the extruder barrels and the camera booth.',
  heat: { barrel: r('EX-01', 'melt_temp', 110), head: V => V.r('EX-01', 'melt_temp', 110) + 4 },
  labels: [[[-26.5, -3.5, 3.2], 'Triplex extruder', 'EX-01'], [[-19, -3.5, 3.0], 'Triplex head', 'EX-01', 1], [[-22, -3.2, 2.4], 'Screws', 'EX-01', 1, 1], [[-8, -3.5, 2.6], 'Cooling tank', 'EX-01', 1], [[5, -3.5, 2.4], 'Skiver', 'EX-01', 1],
    [[-20, 7, 3.0], 'Creel', 'CAL-01', 1], [[-12, 7, 5.4], 'Calender', 'CAL-01'], [[0, 7, 3.0], 'Wind-up', 'CAL-01', 1],
    [[16.6, 4, 3.0], 'Builder 7', 'TBM-07'], [[12.4, 4, 2.8], 'Drum', 'TBM-07', 1], [[10, -6, 3.4], 'Green tyre camera', 'VIS-GT-01']],
  yaw: -0.5, pitch: 0.55,
  views: { all: { label: 'Building', tgt: [-3, 1, 1], dist: 52, yaw: -0.4, pitch: 0.6 }, 'EX-01': { label: 'Extruder', assets: ['EX-01'], distK: 1.1 }, 'CAL-01': { label: 'Calender', assets: ['CAL-01'], distK: 1.2 }, 'TBM-07': { label: 'TBM-07', assets: ['TBM-07', 'VIS-GT-01'], distK: 1.3 } },
  tags: { 'EX-01': 'Triplex extruder · tread', 'CAL-01': 'Steel cord calender', 'TBM-07': 'Builder 7 and green tyre camera' },
  calls: { all: [['EX-01', 'weight', 'Tread weight'], ['EX-01', 'melt_temp', 'Melt temperature'], ['CAL-01', 'gauge', 'Calender gauge'], ['CAL-01', 'epdm', 'Ends a dm'], ['TBM-07', 'gt_weight', 'Green tyre weight'], ['VIS-GT-01', 'reject_ppm', 'Camera rejects']],
    'EX-01': [['EX-01', 'weight', 'Tread weight'], ['EX-01', 'melt_temp', 'Melt temperature'], ['EX-01', 'screw_rpm', 'Screw speed'], ['EX-01', 'splice', 'Splice']],
    'CAL-01': [['CAL-01', 'gauge', 'Gauge'], ['CAL-01', 'epdm', 'Ends a dm'], ['CAL-01', 'tension_spread', 'Tension spread']],
    'TBM-07': [['TBM-07', 'cycle', 'Cycle time'], ['TBM-07', 'gt_weight', 'Green tyre weight'], ['VIS-GT-01', 'reject_ppm', 'Camera rejects'], ['VIS-GT-01', 'confidence', 'Camera confidence']] },
  info: { all: ['Components and building', 'Tread from the triplex extruder and steel cord plies from the calender are cut and booked; the building machine lays them on the drum into a green tyre, which the camera checks before curing.',
    [['EX-01', 'weight', 'Tread weight'], ['EX-01', 'splice', 'Splice'], ['CAL-01', 'gauge', 'Calender gauge'], ['TBM-07', 'cycle', 'Builder cycle'], ['TBM-07', 'gt_weight', 'Green tyre weight'], ['VIS-GT-01', 'reject_ppm', 'Camera rejects']]] },
  watch: { all: 'Tread weight drifting with melt temperature rising means the extruder is running hot: check the barrel cooling before changing screw speed.' },
};

/* ================= final finish ================= */
const boardFinish = {
  model: 'models/tyre-finish.glb', flowCol, cutaway: true, tmax: 80,
  title: '3D twin · final finish line 1 · uniformity and sidewall camera · live', note: 'Cured tyres run through uniformity and balance machine UF-03, then the sidewall and DOT code camera; rejects go down the spur (Blender model). Cutaway opens the hall, the machine guard and the camera booth.',
  heat: {},
  labels: [[[-1, 0, 4.9], 'Uniformity UF-03', 'UF-03'], [[-1, 0, 2.6], 'Tyre on spindle', 'UF-03', 1, 1], [[-1, 2.1, 2.5], 'Load wheel', 'UF-03', 1], [[8, 0, 3.6], 'Sidewall camera', 'VIS-SW-01'], [[12, -4.2, 1.6], 'Reject spur', null, 1]],
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Finish', distK: 0.9 }, 'UF-03': { label: 'UF-03', assets: ['UF-03'], distK: 1.4 }, 'VIS-SW-01': { label: 'Camera', assets: ['VIS-SW-01'], distK: 1.6 } },
  tags: { 'UF-03': 'Uniformity and balance', 'VIS-SW-01': 'Sidewall and DOT camera' },
  calls: { all: [['UF-03', 'rfv', 'Radial force variation'], ['UF-03', 'conicity', 'Conicity'], ['UF-03', 'reject_pct', 'UF rejects'], ['VIS-SW-01', 'reject_ppm', 'Camera rejects'], ['VIS-SW-01', 'confidence', 'Camera confidence'], ['VIS-SW-01', 'false_rej', 'False rejects']],
    'UF-03': [['UF-03', 'rfv', 'RFV'], ['UF-03', 'conicity', 'Conicity'], ['UF-03', 'reject_pct', 'Rejects']], 'VIS-SW-01': [['VIS-SW-01', 'reject_ppm', 'Rejects'], ['VIS-SW-01', 'confidence', 'Confidence'], ['VIS-SW-01', 'false_rej', 'False rejects']] },
  info: { all: ['Final finish line 1', 'Every tyre is spun on the uniformity machine for radial force and conicity, balanced, then imaged on both sidewalls for blemishes and the DOT code before dispatch.',
    [['UF-03', 'rfv', 'RFV'], ['UF-03', 'conicity', 'Conicity'], ['UF-03', 'reject_pct', 'UF rejects'], ['VIS-SW-01', 'reject_ppm', 'Camera rejects'], ['VIS-SW-01', 'confidence', 'Camera confidence'], ['VIS-SW-01', 'false_rej', 'False rejects']]] },
  watch: { all: 'Conicity rejects in a run from one press point to a mould or bladder problem on that press, not to the uniformity machine.' },
};

/* ================= utilities ================= */
const boardUtil = {
  model: 'models/tyre-util.glb', flowCol, cutaway: true, tmax: 220,
  title: '3D twin · Chennai utilities · steam, nitrogen, air, chilled water and power · live', note: 'Boiler 1 and the steam header to the presses, the PSA nitrogen plant for the bladders, the VSD screw compressor, the 400 TR chiller and cooling tower, the incomer, transformer, DG set and the rooftop solar (Blender model).',
  heat: { boiler: () => 190, evap: r('CH-01', 'supply', 7), cond: () => 36, comp: () => 75, ct: () => 32, xfmr: r('TR-01', 'oil_temp', 58) },
  plumes: [[[-14.9, 0, 18.4], 2, 1.2], [[14, 11, 6.6], 3, 2.2], [[18.4, 11, 6.6], 3, 2.2]],
  spinOn: (a, V) => (a === 'CT-01' ? V.r('CH-01', 'kw', 200) > 5 : true),
  labels: [[[-20, 0, 5.4], 'Boiler 1', 'BLR-01'], [[-14.9, 0, 18.6], 'Chimney', 'BLR-01', 1], [[-3, -8, 5.0], 'PSA nitrogen', 'N2-02'], [[8, -8, 3.4], 'Compressor', 'AC-01'],
    [[8, 4, 3.2], 'Chiller 400 TR', 'CH-01'], [[16, 11, 7.0], 'Cooling tower', 'CT-01'], [[22, -8, 4.4], 'Transformer', 'TR-01'], [[27.5, -8, 3.0], 'Incomer', 'INC-01'],
    [[22, 13.5, 4.8], 'DG set', 'DG-01'], [[-8, 11, 9.0], 'Rooftop solar', 'PV-01'], [[8, 0.8, 6.6], 'Pipe rack', null, 1]],
  yaw: -0.5, pitch: 0.55,
  views: { all: { label: 'Utilities', distK: 0.85 }, 'BLR-01': { label: 'Boiler', assets: ['BLR-01'], distK: 1.2 }, 'N2-02': { label: 'Nitrogen', assets: ['N2-02'], distK: 1.5 }, 'AC-01': { label: 'Air', assets: ['AC-01'], distK: 1.8 }, 'CH-01': { label: 'Chiller', assets: ['CH-01', 'CT-01'], distK: 1.2 }, power: { label: 'Power', assets: ['TR-01', 'INC-01', 'DG-01'], distK: 1.2 }, 'PV-01': { label: 'Solar', assets: ['PV-01'], distK: 1.2 } },
  tags: { 'BLR-01': 'Boiler 1 · 16 t/h', 'N2-02': 'PSA nitrogen', 'CH-01': 'Chiller and tower', power: 'Incomer, TR and DG', 'PV-01': 'Rooftop solar 4 MWp' },
  calls: { all: [['BLR-01', 'efficiency', 'Boiler efficiency'], ['BLR-01', 'condensate', 'Condensate return'], ['N2-02', 'purity', 'N₂ purity'], ['AC-01', 'kw_cfm', 'Air kW/cfm'], ['CH-01', 'cop', 'Chiller COP'], ['TR-01', 'load', 'Transformer load']],
    'BLR-01': [['BLR-01', 'steam', 'Steam'], ['BLR-01', 'efficiency', 'Efficiency'], ['BLR-01', 'condensate', 'Condensate return'], ['BLR-01', 'o2', 'Flue O₂']],
    'N2-02': [['N2-02', 'flow', 'Flow'], ['N2-02', 'purity', 'Purity'], ['N2-02', 'kwh_nm3', 'kWh/Nm³']], 'AC-01': [['AC-01', 'pressure', 'Pressure'], ['AC-01', 'load', 'Load'], ['AC-01', 'kw_cfm', 'kW/cfm']],
    'CH-01': [['CH-01', 'supply', 'Supply'], ['CH-01', 'cop', 'COP'], ['CT-01', 'approach', 'Tower approach']], power: [['INC-01', 'kva', 'Demand'], ['INC-01', 'pf', 'Power factor'], ['TR-01', 'oil_temp', 'TR oil'], ['DG-01', 'load', 'DG load']],
    'PV-01': [['PV-01', 'power', 'Solar power'], ['PV-01', 'pr', 'Performance ratio']] },
  info: { all: ['Chennai utilities', 'Steam cures the tyres and nitrogen fills the bladders; compressed air and chilled water serve the whole plant. The grid incomer, rooftop solar and the DG set supply power.',
    [['BLR-01', 'steam', 'Steam'], ['BLR-01', 'efficiency', 'Boiler efficiency'], ['N2-02', 'flow', 'Nitrogen'], ['AC-01', 'power', 'Air power'], ['CH-01', 'kw', 'Chiller power'], ['INC-01', 'kva', 'Demand']]] },
  flows: [['Steam', 'steam'], ['Nitrogen', 'gas'], ['Air', 'air'], ['Chilled water', 'chw']],
  watch: { all: 'Boiler efficiency falling with condensate return below 65 % is lost condensate from the press row: survey the traps before tuning the burner.' },
};

export default gltfBoards({ 'twin-cure': boardPress, 'twin-mix': boardMix, 'twin-build': boardBuild, 'twin-finish': boardFinish, 'twin-tyre-util': boardUtil });
