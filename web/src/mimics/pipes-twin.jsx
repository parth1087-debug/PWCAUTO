/* Prince Pipes: 3D twins of the pipe plant, one real model made in Blender (web/scripts/blender/pipes.py) and drawn
   with three.js (twin-gltf.jsx). Five boards look at the same model: the whole plant, the extrusion hall (lines L03,
   L05 and L07), IMM cell B, the CPD bay and the utilities (chillers, compressors, main incomer).
   Cutaway is on by default: it opens the buildings, the extruder barrels (twin screws and the five heater zones), the
   die heads (mandrel and melt channel), the vacuum calibration and spray cooling tanks (water, spray headers,
   calibrator), the IMM guards and barrels and the CPD mixers. Values come from the PLCs, the wall gauges and the EMS. */
import { gltfBoards } from './twin-gltf.jsx';

const MODEL = 'models/pipes.glb';
const ZC = 1.25;
const LINES = [[3, 0], [5, 8], [7, 16]];
const LN = n => ({ ext: `EXT-L0${n}`, drv: n === 7 ? null : `DRV-L0${n}`, vac: `VAC-L0${n}`, ho: `HO-L0${n}`, utg: n === 7 ? null : `UTG-L0${n}` });
const lineIds = n => Object.values(LN(n)).filter(Boolean);
const IMMS = [['IMM-14', 4, 1.0], ['IMM-22', 16, 0.85], ['IMM-31', 28, 1.15]];
const IMM_Y = 36;
const UX = 62;
const UTIL = ['CH-02', 'CH-05', 'AC-01', 'AC-02', 'MDB-01'];

/* thermal values per heat key (°C); the barrel zones follow zone 4 from the extruder controller */
const z4 = (V, a) => V.r(a, 'barrel_z4', 185);
const heat = {
  z1: () => 172, z2: () => 178, z3: (V, a) => 182 + Math.max(0, 185 - z4(V, a)) * 0.2, z4, z5: (V, a) => 188 + Math.max(0, 185 - z4(V, a)) * 0.2,
  screw: (V, a) => z4(V, a) + 4, die: (V, a) => z4(V, a) + 8, melt: (V, a) => z4(V, a) + 12,
  gear: (V, a) => (a && a.startsWith('DRV') ? V.r(a, 'bearing_temp', 56) : 55),
  vac: (V, a) => V.r(a, 'water_temp', 22), p0: (V, a) => z4(V, a) + 5, p1: () => 115, p2: () => 62, p3: (V, a) => V.r(a, 'water_temp', 22) + 12, p4: () => 32, bell: () => 140,
  imm_b: () => 205, mould: () => 55,
  hot: (V, a) => V.r(a, 'hot_temp', 120), cool: (V, a) => V.r(a, 'cool_temp', 42),
  evap: (V, a) => V.r(a, 'supply_temp', 12), cond: () => 34, comp: () => 75, ct: () => 32, xfmr: () => 55,
};
const flowCol = { chw: '#3f93d6', cw: '#7cc0e6', air: '#a9cbe8', product: '#c9a86a', pipe: '#2b3138' };
const spinOn = (a, V) => (a && a.startsWith('EXT') ? V.r(a, 'screw_rpm', 28) > 2 : true);
const common = { model: MODEL, heat, flowCol, spinOn, tmax: 260, cutaway: true };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const lineLabels = n => {
  const i = LN(n); const y = LINES.find(l => l[0] === n)[1];
  const base = [[[-0.3, y, 2.3], `L0${n} extruder`, i.ext], [[5.5, y - 0.45, ZC + 0.5], 'Heater zones 1–5', i.ext, 1, 1], [[9.2, y, ZC + 0.75], 'Die', i.ext, 1], [[13.5, y, 2.15], 'Vacuum tank', i.vac, 1], [[34, y, 3.6], 'Haul-off', i.ho, 1]];
  /* the middle line carries the full set; the outer lines the main stations */
  return n !== 5 ? base : [...base, [[2.75, y, 5.7], 'Hopper', i.ext, 1], [[2.4, y + 0.2, ZC + 0.25], 'Twin screws', i.ext, 1, 1], [[23.9, y, 1.95], 'Spray tanks', i.vac, 1],
    [[31.6, y, 2.1], 'Wall gauge', i.utg, 1], [[37.6, y, 2.6], 'Cutter', i.ho, 1], [[46.8, y, 2.8], 'Belling', i.ho, 1]];
};
const immLabels = ([a, x, s]) => [[[x - 2.4 * s, IMM_Y, 2.4 * s], 'Injection unit', a, 1], [[x - 2.6 * s, IMM_Y + 0.2, 1.95 * s], 'Screw', a, 1, 1], [[x + 0.3 * s, IMM_Y, 2.5 * s], 'Mould', a, 1, 1], [[x + 2.6 * s, IMM_Y, 3.3 * s], 'Toggle clamp', a, 1], [[x + 0.6 * s, IMM_Y + 0.55, 4.2 * s], 'Picker', a, 1]];
const cpdLabels = [['CPD-03', -17, 3], ['CPD-04', -17, 12]].flatMap(([a, x, y]) => [[[x - 1, y, 6.8], 'Hot mixer', a], [[x + 0.8, y, 3.2], 'Cooler', a], [[x - 1, y, 8.6], 'Weigh hopper', a, 1]]);
const utilLabels = [
  [[UX + 1.8, -0.5, 3.0], 'Chiller 2 · 120 TR', 'CH-02'], [[UX + 1.4, 4.5, 2.7], 'Chiller 5 · 80 TR', 'CH-05'], [[UX + 6.5, -1.5, 1.6], 'CHW pumps', 'CH-02', 1],
  [[UX + 16.2, -1, 6.9], 'Cooling tower', null], [[UX, 13.8, 2.6], 'AC-01', 'AC-01'], [[UX, 17.4, 2.6], 'AC-02', 'AC-02'], [[UX + 6.4, 15.5, 4.3], 'Receiver', null, 1],
  [[UX + 15, 15, 4.4], '5 MVA transformer', 'MDB-01'], [[UX + 14.5, 22.2, 3.0], 'Switchgear', 'MDB-01', 1], [[UX + 28, 15, 10.6], '33 kV line', 'MDB-01', 1],
];

/* ---------------- extrusion hall ---------------- */
const lineView = n => ({ label: `Line L0${n}`, assets: lineIds(n), yaw: -0.42, pitch: 0.4, distK: 0.62 });
const lineCalls = n => {
  const i = LN(n); const out = [[i.ext, 'barrel_z4', 'Barrel zone 4'], [i.ext, 'melt_pressure', 'Melt pressure'], [i.ext, 'throughput', 'Throughput'], [i.vac, 'vacuum', 'Calibrator vacuum'], [i.vac, 'water_temp', 'Spray water'], [i.ho, 'line_speed', 'Line speed']];
  if (i.drv) out.push([i.drv, 'vel_rms', 'Drive vibration']);
  if (i.utg) out.push([i.utg, 'wall_min', 'Min wall'], [i.utg, 'weight_m', 'Weight per metre']);
  return out;
};
const lineInfo = n => {
  const i = LN(n);
  const title = { 3: 'Line L03 · PVC-U pressure pipe 90–160 mm', 5: 'Line L05 · PVC-U pressure pipe 110 mm', 7: 'Line L07 · CPVC hot and cold water, twin strand' }[n];
  const tiles = [[i.ext, 'throughput', 'Throughput'], [i.ext, 'melt_pressure', 'Melt pressure'], [i.ext, 'barrel_z4', 'Barrel zone 4'], [i.vac, 'vacuum', 'Calibrator vacuum']];
  tiles.push(...(i.utg ? [[i.utg, 'weight_m', 'Weight per metre'], [i.utg, 'wall_min', 'Min wall']] : [[i.ho, 'line_speed', 'Line speed'], [i.ho, 'cycle_time', 'Cut cycle']]));
  return [title, 'Dry blend from the CPD bay drops from the hopper into the conical twin-screw extruder, melts through five heater zones and leaves the die as a tube. The vacuum calibrator sizes it, the spray tanks cool it, the gauge checks the wall, the haul-off pulls it and the saw and belling machine finish each length.', tiles];
};
const watchLine = n => V => { const i = LN(n); return `Melt pressure ${Math.round(V.r(i.ext, 'melt_pressure', 230))} bar and barrel zone 4 at ${Math.round(V.r(i.ext, 'barrel_z4', 185))} °C set how the melt reaches the die. ${i.utg ? `The wall gauge reads ${V.r(i.utg, 'weight_m', 1.86).toFixed(3)} kg/m against a 1.80–1.93 band: every 0.01 kg/m over the minimum is resin given away.` : 'The twin haul-off pulls both strands; a cut length drift shows first in the cut cycle.'} Cutaway opens the barrel (screws and heater zones), the die and the tanks.`; };

const extrusion = {
  ...common,
  title: '3D twin · extrusion hall · lines L03, L05, L07 · live', note: '3D model of the hall (Blender); values from the line PLCs, extruder controllers, wall gauges and EMS. Cutaway (on) opens the barrels, dies and tanks.',
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Overview', assets: [...lineIds(3), ...lineIds(5), ...lineIds(7)], distK: 0.95 }, l03: lineView(3), l05: lineView(5), l07: lineView(7) },
  labels: LINES.flatMap(([n]) => lineLabels(n)),
  tags: { l03: 'L03 · PVC-U 90–160 mm', l05: 'L05 · PVC-U 110 mm', l07: 'L07 · CPVC twin strand' },
  calls: { all: [['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['VAC-L05', 'vacuum', 'L05 calibrator vacuum'], ['EXT-L07', 'barrel_z4', 'L07 barrel zone 4'], ['HO-L03', 'line_speed', 'L03 line speed'], ['EXT-L05', 'throughput', 'L05 throughput']],
    l03: lineCalls(3), l05: lineCalls(5), l07: lineCalls(7) },
  info: { all: ['Extrusion hall · three lines', 'PVC-U and CPVC pipe from dry blend to belled lengths. Every machine on the line is bound to its asset in the UNS: click one for its tags, double-click to fly to the line.',
    [['EXT-L03', 'throughput', 'L03 throughput'], ['EXT-L05', 'throughput', 'L05 throughput'], ['EXT-L07', 'throughput', 'L07 throughput'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['VAC-L05', 'vacuum', 'L05 calibrator vacuum']]],
    l03: lineInfo(3), l05: lineInfo(5), l07: lineInfo(7) },
  watch: { all: 'Weight per metre above the band is resin given away; below it the pipe fails the pressure class. Vacuum and spray water temperature set ovality. Melt pressure rising at the same speed points to a blocked screen pack. Thermal shows the barrel zones, the die and the pipe cooling down through the tanks.', l03: watchLine(3), l05: watchLine(5), l07: watchLine(7) },
  flows: [['Pipe travel', 'pipe'], ['Chilled water', 'chw'], ['Dry blend', 'product']],
};

/* ---------------- IMM cell ---------------- */
const immView = a => ({ label: a.replace('IMM-', 'IMM '), assets: [a], yaw: -0.45, pitch: 0.42, distK: 0.9 });
const immInfo = (a, txt) => [txt, 'The injection unit melts the compound in the heated barrel and the screw fills the mould; the toggle clamp holds it while the part cools, then opens and the picker takes the sprue. Cycle time is mostly cooling time.',
  [[a, 'cycle_time', 'Cycle time'], [a, 'cool_time', 'Cooling time'], [a, 'inj_time', 'Injection time'], [a, 'shots_h', 'Shots per hour'], [a, 'kwh_shot', 'Energy per shot']]];
const immCalls = a => [[a, 'cycle_time', 'Cycle time'], [a, 'cool_time', 'Cooling time'], [a, 'inj_time', 'Injection time'], [a, 'kwh_shot', 'Energy per shot'], [a, 'shots_h', 'Shots per hour']];
const immCell = {
  ...common,
  title: '3D twin · IMM cell B · PVC and CPVC fittings · live', note: '3D model of the cell (Blender); values from the machine controllers and EMS. Cutaway (on) opens the guards and the injection barrels.',
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Overview', assets: IMMS.map(x => x[0]), distK: 1.0 }, 'imm-14': immView('IMM-14'), 'imm-22': immView('IMM-22'), 'imm-31': immView('IMM-31') },
  labels: IMMS.flatMap(immLabels),
  tags: { 'imm-14': 'IMM 14 · 250 T', 'imm-22': 'IMM 22 · 180 T', 'imm-31': 'IMM 31 · 350 T' },
  calls: { all: [['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['IMM-22', 'cycle_time', 'IMM 22 cycle'], ['IMM-31', 'cycle_time', 'IMM 31 cycle'], ['IMM-14', 'cool_time', 'IMM 14 cooling time']],
    'imm-14': immCalls('IMM-14'), 'imm-22': immCalls('IMM-22'), 'imm-31': immCalls('IMM-31') },
  info: { all: ['IMM cell B · three machines', 'Tees, elbows and couplers for the PVC and CPVC ranges. Each machine has its mould temperature controller, a chilled water drop from the header and a parts conveyor to the packing line.',
    [['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['IMM-22', 'cycle_time', 'IMM 22 cycle'], ['IMM-31', 'cycle_time', 'IMM 31 cycle'], ['IMM-14', 'shots_h', 'IMM 14 shots/h'], ['IMM-22', 'shots_h', 'IMM 22 shots/h'], ['IMM-31', 'shots_h', 'IMM 31 shots/h']]],
    'imm-14': immInfo('IMM-14', 'IMM 14 · 250 T · 110 mm tee mould'), 'imm-22': immInfo('IMM-22', 'IMM 22 · 180 T · CPVC elbow, 4 cavities'), 'imm-31': immInfo('IMM-31', 'IMM 31 · 350 T · 160 mm coupler') },
  watch: { all: 'Cooling time is most of the cycle: mould water temperature and flow from the chiller header decide it. A cycle above 38 s on the tee mould costs about 90 shots a shift.' },
  flows: [['Mould chilled water', 'chw']],
};

/* ---------------- CPD bay ---------------- */
const cpdInfo = (a, n) => [`CPD set ${n} · hot mixer 500 L and cooler 1,500 L`, 'Resin, stabiliser, filler and lubricants are weighed into the hot mixer, heated by friction to about 120 °C, dropped into the cooler and cooled to below 45 °C before the dry blend goes to the extruders. Cutaway opens both vessels: blades and the charge.',
  [[a, 'hot_temp', 'Hot mixer drop temp'], [a, 'cool_temp', 'Cooler discharge'], [a, 'batch_cycle', 'Batch cycle'], [a, 'heat_duty', 'Heat duty'], [a, 'power', 'Power']]];
const cpdCalls = a => [[a, 'hot_temp', 'Hot mixer'], [a, 'cool_temp', 'Cooler'], [a, 'batch_cycle', 'Batch cycle'], [a, 'power', 'Power']];
const cpd = {
  ...common,
  title: '3D twin · CPD bay · PVC compounding · live', note: '3D model of the bay (Blender); values from the mixer PLCs and EMS. Cutaway (on) opens the bay and both mixer vessels.',
  yaw: 0.5, pitch: 0.55,
  views: { all: { label: 'Overview', assets: ['CPD-03', 'CPD-04'], distK: 1.5 }, 'cpd-03': { label: 'CPD set 3', assets: ['CPD-03'], distK: 2.1, yaw: 0.45, pitch: 0.5 }, 'cpd-04': { label: 'CPD set 4', assets: ['CPD-04'], distK: 2.1, yaw: 0.45, pitch: 0.5 } },
  labels: [...cpdLabels, [[-29, 8, 16.4], 'Resin silos', null], [[-12, 8, 2.5], 'Bag dump', null, 1]],
  tags: { 'cpd-03': 'CPD set 3', 'cpd-04': 'CPD set 4' },
  calls: { all: [['CPD-03', 'hot_temp', 'Set 3 hot mixer'], ['CPD-03', 'batch_cycle', 'Set 3 batch cycle'], ['CPD-04', 'hot_temp', 'Set 4 hot mixer'], ['CPD-04', 'cool_temp', 'Set 4 cooler']], 'cpd-03': cpdCalls('CPD-03'), 'cpd-04': cpdCalls('CPD-04') },
  info: { all: ['CPD bay · dry blend for the extruders', 'Resin from the silos and additives from the bag dump station are mixed in two hot and cooler sets; the dry blend is conveyed to the extruder hoppers in the hall.',
    [['CPD-03', 'hot_temp', 'Set 3 hot mixer'], ['CPD-04', 'hot_temp', 'Set 4 hot mixer'], ['CPD-03', 'batch_cycle', 'Set 3 batch cycle'], ['CPD-04', 'batch_cycle', 'Set 4 batch cycle'], ['CPD-03', 'cool_temp', 'Set 3 cooler'], ['CPD-04', 'cool_temp', 'Set 4 cooler']]],
    'cpd-03': cpdInfo('CPD-03', 3), 'cpd-04': cpdInfo('CPD-04', 4) },
  watch: { all: 'A drop temperature below 110 °C leaves the stabiliser undispersed; above 126 °C the blend starts to degrade. A cooler discharge above 48 °C makes the blend lump in the silo. Cutaway shows both vessels.' },
  flows: [['Resin by air', 'air'], ['Dry blend to the lines', 'product']],
};

/* ---------------- utilities ---------------- */
const util = {
  ...common, tmax: 150,
  title: '3D twin · utilities · chillers, compressors and the main incomer · live', note: '3D model of the utility area (Blender); values from the EMS and the chiller and compressor controllers. Cutaway (on) opens the chiller house and the compressor room.',
  yaw: -0.7, pitch: 0.5,
  views: { all: { label: 'Overview', assets: UTIL, distK: 1.0 }, chillers: { label: 'Chillers', assets: ['CH-02', 'CH-05'], distK: 1.1 }, air: { label: 'Compressed air', assets: ['AC-01', 'AC-02'], distK: 1.3 }, power: { label: 'Main incomer', assets: ['MDB-01'], distK: 0.9 } },
  labels: utilLabels,
  tags: { chillers: 'Chiller house', air: 'Compressor room', power: '33 kV incomer' },
  calls: { all: [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'starts_h', 'AC-02 starts'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']],
    chillers: [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-02', 'delta_t', 'CH-02 ΔT'], ['CH-02', 'power', 'CH-02 power'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['CH-05', 'delta_t', 'CH-05 ΔT'], ['CH-05', 'power', 'CH-05 power']],
    air: [['AC-01', 'load_factor', 'AC-01 load'], ['AC-01', 'starts_h', 'AC-01 starts'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'load_factor', 'AC-02 load'], ['AC-02', 'starts_h', 'AC-02 starts'], ['AC-02', 'power', 'AC-02 power']],
    power: [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']] },
  info: { all: ['Utilities · water, air and power', 'Chiller 2 serves the extrusion header and chiller 5 the moulding header; two 90 kW screw compressors feed the air ring; the plant is fed at 33 kV through a 5 MVA transformer. The pipe rack carries chilled water and air to the hall and the IMM cell.',
    [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'load_factor', 'AC-02 load'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']]],
    chillers: ['Chillers · 120 TR and 80 TR', 'Water-cooled screw chillers with the cooling tower beside the house. A ΔT below 3 °C means more flow than the load needs: pump energy wasted.', [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-02', 'delta_t', 'CH-02 ΔT'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['CH-05', 'delta_t', 'CH-05 ΔT'], ['CH-02', 'power', 'CH-02 power'], ['CH-05', 'power', 'CH-05 power']]],
    air: ['Compressed air · 2 × 90 kW screw', 'Load/unload screw compressors with a common receiver. More than 8 starts an hour means the pressure band is too narrow for the receiver.', [['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'load_factor', 'AC-02 load'], ['AC-01', 'starts_h', 'AC-01 starts'], ['AC-02', 'starts_h', 'AC-02 starts'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'power', 'AC-02 power']]],
    power: ['Main incomer · 33 kV, 5 MVA', 'Grid supply over the 33 kV line through the main transformer to the plant switchboard. Power factor below 0.95 is billed as a penalty.', [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']]] },
  plumes: [[[UX + 14, -1, 6.4], 3, 2.2], [[UX + 18.4, -1, 6.4], 3, 2.2]],
  flows: [['Chilled water', 'chw'], ['Condenser water', 'cw'], ['Compressed air', 'air']],
};

/* ---------------- whole plant ---------------- */
const plant = {
  ...common,
  title: '3D twin · Prince Pipes plant · compounding to finished pipe and fittings · live', note: '3D model of the plant (Blender); values from PLCs, gauges and EMS. Cutaway (on) opens the buildings, extruders, tanks, IMMs and mixers.',
  yaw: -0.6, pitch: 0.6, spin: true,
  views: { all: { label: 'Overview', distK: 0.85 }, cpd: { label: 'CPD bay', assets: ['CPD-03', 'CPD-04'], distK: 1.3 }, hall: { label: 'Extrusion', assets: [...lineIds(3), ...lineIds(5), ...lineIds(7)], distK: 0.95 }, imm: { label: 'IMM cell', assets: IMMS.map(x => x[0]) }, util: { label: 'Utilities', assets: UTIL } },
  labels: [[[-29, 8, 16.4], 'Resin silos', null, 1], ...LINES.map(([n, y]) => [[-0.3, y, 2.4], `L0${n}`, `EXT-L0${n}`, 1]), [[UX + 16.2, -1, 6.9], 'Cooling tower', null, 1], [[UX + 15, 15, 4.4], 'Transformer', 'MDB-01', 1], [[8, -21, 8.6], 'Admin block', null, 1]],
  tags: { cpd: 'CPD bay', hall: 'Extrusion hall', imm: 'IMM cell B', util: 'Utilities' },
  calls: { all: [['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['CPD-03', 'hot_temp', 'CPD 3 hot mixer'], ['CH-02', 'supply_temp', 'Chiller 2 supply'], ['MDB-01', 'load', 'Plant load']],
    cpd: [['CPD-03', 'hot_temp', 'Set 3 hot mixer'], ['CPD-04', 'hot_temp', 'Set 4 hot mixer'], ['CPD-03', 'cool_temp', 'Set 3 cooler'], ['CPD-04', 'cool_temp', 'Set 4 cooler']],
    hall: [['EXT-L03', 'melt_pressure', 'L03 melt pressure'], ['UTG-L05', 'weight_m', 'L05 weight per metre'], ['VAC-L05', 'vacuum', 'L05 vacuum'], ['EXT-L07', 'barrel_z4', 'L07 barrel zone 4'], ['HO-L03', 'line_speed', 'L03 line speed']],
    imm: [['IMM-14', 'cycle_time', 'IMM 14 cycle'], ['IMM-22', 'cycle_time', 'IMM 22 cycle'], ['IMM-31', 'cycle_time', 'IMM 31 cycle']],
    util: [['CH-02', 'supply_temp', 'CH-02 supply'], ['CH-05', 'supply_temp', 'CH-05 supply'], ['AC-01', 'load_factor', 'AC-01 load'], ['MDB-01', 'load', 'Plant load']] },
  info: { all: ['Plant · from resin to pipe and fittings', 'Dry blend from the CPD bay feeds three extrusion lines; IMM cell B moulds the fittings; chillers, compressors and the 33 kV incomer serve them. Double-click an area to fly to it.',
    [['EXT-L03', 'throughput', 'L03 throughput'], ['EXT-L05', 'throughput', 'L05 throughput'], ['IMM-14', 'shots_h', 'IMM 14 shots/h'], ['CPD-03', 'batch_cycle', 'CPD 3 batch cycle'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']]] },
  plumes: util.plumes,
  flows: [['Resin by air', 'air'], ['Dry blend', 'product'], ['Pipe travel', 'pipe'], ['Chilled water', 'chw']],
};

export default gltfBoards({ 'twin-plant': plant, 'twin-extrusion': extrusion, 'twin-imm': immCell, 'twin-cpd': cpd, 'twin-utilities': util });
