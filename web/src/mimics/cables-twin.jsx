/* Conductors and cables: 3D twins of the whole works, real models made in Blender (web/scripts/blender/cables.py,
   one GLB per shop) and drawn with three.js (twin-gltf.jsx). The aluminium rod mill is one continuous process (shaft
   furnace, holding furnace, casting wheel, 15-stand mill, quench and coiler). The machine shops are shown as groups of
   at most five machines: aluminium drawing and the three conductor stranders, copper drawing and bunching, the three
   insulation lines, the laying-up, armouring and sheath lines; the CCV line is drawn whole with its catenary tube, and
   the routine test bay, drum yard and utilities close the set. Cutaway is on by default; strander cages, twister,
   capstans and take-up drums turn. */
import { gltfBoards } from './twin-gltf.jsx';

const M = area => `models/cables-${area}.glb`;
const common = { cutaway: true, flowCol: { melt: '#f5a04a', rod: '#ffd0a0', wire: '#f3d9bf', core: '#e8eaec', water: '#5aa7d6', gas: '#9fb4e6', air: '#a9cbe8', chw: '#3f93d6' } };

/* thermal values (°C) per heat key */
const bar = V => V.r('CW-01', 'bar_temp', 505);
const heatCCR = { mfshell: () => 95, bath: V => V.r('MF-01', 'bath_temp', 760), burner: () => 1100, flue: () => 320, launder: V => V.r('HF-01', 'metal_temp', 745), hfshell: () => 85, hf: V => V.r('HF-01', 'metal_temp', 745),
  wheel: V => bar(V) + 40, bar, rod: V => bar(V) - 60, gear: V => V.r('RM-01', 'gearbox_oil_temp', 55), quench: V => V.r('CL-01', 'rod_temp', 80) };
const heatStrand = { afshell: () => 55, age: V => V.r('AF-01', 'temp', 165) };
const heatDraw = { anneal: () => 380 };
const heatInsul = { pre: () => 120, ext: (V, a) => 140 + V.r(a, 'melt_pressure', 260) * 0.1, trough: (V, a) => V.r(a, 'trough_temp', 28) };
const zone = (k, d) => V => V.r('CCV-TUBE', `zone${k}_temp`, d);
const heatCCV = { melt: V => V.r('CCV-EXT', 'melt_temp', 128), z1: zone(1, 420), z2: zone(2, 400), z3: zone(3, 380), z4: zone(4, 350), cool: V => V.r('CCV-COOL', 'water_temp', 30) };
const heatFinish = { sh: (V, a) => V.r(a, 'melt_temp', 168), trough: () => 30 };
const heatUtil = { comp: () => 78, evap: V => V.r('CHL-01', 'supply_temp', 7), cond: () => 34, ct: () => 31, xfmr: () => 60 };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsCCR = [[[0, 0, 15.6], 'Shaft furnace', 'MF-01'], [[0, -0.5, 1.8], 'Molten bath', 'MF-01', 1, 1], [[-4.4, 0, 6.7], 'Skip hoist', 'MF-01', 1], [[9, 0, 3.6], 'Holding furnace', 'HF-01'], [[36, 0, 2.6], '15-stand mill', 'RM-01'], [[34.6, 1.8, 1.9], 'Stand 7 gearbox', 'RM-01', 1], [[55, 0, 1.8], 'Quench tube', 'CL-01', 1], [[63.4, 0, 2.6], 'Laying head', 'CL-01', 1], [[75, 0, 2.2], 'Coil', 'CL-01', 1], [[57, -0.7, 3.8], 'Rod camera', 'RDV-01', 1]];
const labelsStrand = [[[5, -14, 3.0], 'RBD-01', 'RBD-01', 1], [[5, -9.5, 3.0], 'RBD-02', 'RBD-02', 1], [[26, -12, 4.2], 'Ageing furnace', 'AF-01'], [[36, 4, 3.8], 'Take-up drums', 'DW-01', 1], [[23.6, 11.4, 3.6], 'Wire camera', 'STV-01', 1], [[42, -12, 4.2], 'Conductor lab', 'CTL-01']];
const labelsDraw = [[[8.4, -9, 2.6], 'Annealer', 'CRB-01', 1], [[3, 10, 3.0], 'Buncher', 'BN-01'], [[18, 10, 3.2], 'Compacting strander', 'CS-01'], [[24, -6, 3.4], 'Emulsion tank', null, 1]];
const labelsInsul = [['EX-01', -6], ['EX-02', 0], ['EX-03', 6]].flatMap(([a, y], i) => [[[16, y, 1.6], 'Cooling trough', a, 1], [[27.4, y, 2.2], 'Spark tester', a, 1], [[37, y, 3.2], 'Take-up', a, 1], ...(i === 1 ? [[[7.5, y - 2.0, 3.4], 'Hopper dryer', a, 1]] : [])]);
const labelsCCV = [[[-12, 0, 3.8], 'Pay-off', 'CCV-EXT', 1], [[14, 0, 15.5], 'Zone 1', 'CCV-TUBE', 1], [[30, 0, 12.8], 'Zone 3', 'CCV-TUBE', 1], [[50, 0, 7], 'Cooling', 'CCV-COOL', 1], [[79, 0, 2.6], 'Caterpillar', 'CCV-COOL', 1], [[86, 0, 4.4], 'Take-up', 'CCV-COOL', 1], [[14, 7, 6.6], 'Nitrogen', 'CCV-TUBE', 1]];
const labelsFinish = [[[25, 4, 4.2], 'Bull wheel', 'AR-01', 1], [[29.6, 12, 2.6], 'Surface camera', 'CSV-01', 1]];
const labelsDispatch = [[[3, -8, 6.0], 'HV test set', 'HV-01'], [[8.5, -7, 4.2], 'Drum on test', 'HV-01', 1], [[27, -9, 4.0], 'Cable lab', 'LAB-01'], [[5.5, 5, 3.8], 'Drum packing', 'PK-01'], [[33, 8, 3.4], 'Drum yard', 'YD-01'], [[54, -4, 3.6], 'Loading bay', 'YD-01', 1], [[46, 15, 7.8], 'Yard camera', 'DWV-01', 1]];
const labelsUtil = [[[7, 3.2, 4.6], 'Receiver', 'CMP-01', 1], [[28.2, 7, 7.0], 'Cooling tower', 'CHL-01', 1]];

const stCalls = id => [[id, 'line_speed', 'Line speed'], [id, 'lay_ratio', 'Lay ratio'], [id, 'tension_dev', 'Bobbin tension'], [id, 'missing_wire', 'Missing wire'], [id, 'bearing_temp', 'Cage bearing'], [id, 'cage_vibration', 'Cage vibration']];
const mwd = id => [[id, 'speed', 'Speed'], [id, 'breaks', 'Wire breaks'], [id, 'emulsion_conc', 'Emulsion strength'], [id, 'emulsion_temp', 'Emulsion'], [id, 'die_life', 'Die life'], [id, 'elongation', 'Elongation']];
const exCalls = id => [[id, 'line_speed', 'Line speed'], [id, 'melt_pressure', 'Melt pressure'], [id, 'giveaway', 'Give-away'], [id, 'eccentricity', 'Eccentricity'], [id, 'spark_faults', 'Spark faults'], [id, 'compound_moisture', 'Compound moisture']];
const shCalls = id => [[id, 'line_speed', 'Line speed'], [id, 'screw_speed', 'Screw'], [id, 'melt_pressure', 'Melt pressure'], [id, 'dia_dev', 'Diameter'], [id, 'giveaway', 'Give-away'], [id, 'surface_defects', 'Surface defects']];

/* ================= aluminium rod mill: the whole CCR line ================= */
const boardCCR = {
  ...common,
  title: '3D twin · aluminium rod mill · melting to coil · live', note: '3D model of the continuous casting and rolling line (Blender); values from the line PLC, the furnace gas meters, the gearbox vibration sensors, the rod gauge and the lab. Cutaway (on) opens the hall, the shaft furnace (charge and molten bath), the holding furnace and the wheel cover; thermal colours them by live temperature.',
  model: M('ccr'), heat: heatCCR, tmax: 1000, labels: labelsCCR, glows: [[0, 0, 1.0], [9, 0, 1.2]], glowSize: 7, flows: [['Liquid metal', 'melt'], ['Hot rod', 'rod'], ['Cooling water and emulsion', 'water'], ['Fuel gas', 'gas']],
  yaw: -0.55, pitch: 0.42,
  views: { all: { label: 'Rod mill', tgt: [34, 0, 3], dist: 84 }, melt: { label: 'Melting', assets: ['MF-01', 'HF-01'], distK: 1.2 }, 'CW-01': { label: 'Caster', assets: ['CW-01'], distK: 1.3 }, 'RM-01': { label: 'Mill', assets: ['RM-01'], distK: 1.0 }, 'CL-01': { label: 'Coiler', assets: ['CL-01'], distK: 0.9 }, cams: { label: 'Cameras', assets: ['RDV-01', 'SFV-01'], distK: 0.8 } },
  tags: { 'MF-01': 'Shaft melting furnace', 'HF-01': 'Holding furnace', 'CW-01': 'Casting wheel', 'RM-01': '15-stand rolling mill', 'CL-01': 'Quench and coiler' },
  calls: { all: [['MF-01', 'bath_temp', 'Bath'], ['HF-01', 'metal_temp', 'Launder metal'], ['CW-01', 'bar_temp', 'Bar to mill'], ['RM-01', 'gearbox_vibration', 'Gearbox vibration'], ['CL-01', 'rod_dia', 'Rod diameter'], ['CL-01', 'conductivity', 'Conductivity']],
    melt: [['MF-01', 'bath_temp', 'Bath'], ['MF-01', 'melt_rate', 'Melt rate'], ['MF-01', 'sp_gas', 'Gas a tonne'], ['HF-01', 'metal_temp', 'Metal'], ['HF-01', 'hydrogen', 'Hydrogen'], ['HF-01', 'level', 'Level']],
    'CW-01': [['CW-01', 'wheel_speed', 'Casting speed'], ['CW-01', 'bar_temp', 'Bar temperature'], ['CW-01', 'cw_flow', 'Cooling water'], ['CW-01', 'belt_life', 'Belt life']],
    'RM-01': [['RM-01', 'load', 'Load'], ['RM-01', 'gearbox_vibration', 'Gearbox vibration'], ['RM-01', 'gearbox_oil_temp', 'Gearbox oil'], ['RM-01', 'emulsion_temp', 'Emulsion'], ['RM-01', 'emulsion_conc', 'Emulsion strength']],
    'CL-01': [['CL-01', 'throughput', 'Output'], ['CL-01', 'rod_temp', 'Rod after quench'], ['CL-01', 'rod_dia', 'Diameter'], ['CL-01', 'uts', 'Tensile'], ['CL-01', 'conductivity', 'Conductivity']],
    cams: [['RDV-01', 'defects', 'Rod defects'], ['RDV-01', 'grease', 'Grease cover'], ['SFV-01', 'ppe_viol', 'PPE misses'], ['SFV-01', 'zone_intr', 'Zone entries']] },
  info: { all: ['Aluminium rod mill', 'Ingots and scrap melt in the shaft furnace; the holding furnace sets the metal temperature and chemistry; the wheel casts a bar that the 15-stand mill rolls to 9.5 mm rod, quenched and laid into coils.',
    [['MF-01', 'bath_temp', 'Bath'], ['HF-01', 'metal_temp', 'Launder metal'], ['CW-01', 'bar_temp', 'Bar to mill'], ['RM-01', 'gearbox_vibration', 'Gearbox vibration'], ['CL-01', 'throughput', 'Rod output'], ['CL-01', 'conductivity', 'Conductivity']]] },
  watch: { all: 'Stand 7 gearbox vibration above 4.5 mm/s with oil temperature rising is the input bearing: change it at the next stop before it causes a cobble.' },
};

/* ================= aluminium drawing and conductor stranding ================= */
const boardStrand = {
  ...common,
  title: '3D twin · aluminium drawing and conductor stranding · live', note: '3D model of the conductor shop (Blender): two rod breakdown machines and the ageing furnace, three stranders with their bobbin cages, the drum take-ups, the wire cameras and the test lab. The cages turn; cutaway (on) opens the hall and the ageing furnace.',
  model: M('strand'), heat: heatStrand, tmax: 300, labels: labelsStrand, flows: [['Wire and conductor', 'wire']],
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Stranding', tgt: [21, -1, 2], dist: 76 }, rbd: { label: 'Drawing', assets: ['RBD-01', 'RBD-02', 'AF-01'], distK: 1.0 }, 'ST-01': { label: 'ST-01', assets: ['ST-01'], distK: 0.9 }, 'ST-02': { label: 'ST-02', assets: ['ST-02'], distK: 0.9 }, 'ST-03': { label: 'ST-03', assets: ['ST-03'], distK: 0.9 }, 'DW-01': { label: 'Take-up', assets: ['DW-01', 'STV-01'], distK: 1.0 } },
  tags: { 'RBD-01': 'Rod breakdown 1 and 2', 'AF-01': 'Ageing furnace', 'ST-01': 'Strander 1 · ACSR', 'ST-02': 'Strander 2 · AAAC', 'ST-03': 'Strander 3 · HTLS', 'CTL-01': 'Conductor lab' },
  calls: { all: [['ST-02', 'lay_ratio', 'ST-02 lay ratio'], ['ST-03', 'line_speed', 'ST-03 speed'], ['ST-01', 'missing_wire', 'ST-01 missing wire'], ['RBD-01', 'breaks', 'RBD-01 breaks'], ['AF-01', 'temp', 'Ageing'], ['CTL-01', 'res_margin', 'Resistance margin']],
    rbd: [['RBD-01', 'speed', 'RBD-01 speed'], ['RBD-01', 'breaks', 'RBD-01 breaks'], ['RBD-02', 'speed', 'RBD-02 speed'], ['RBD-02', 'wire_dia', 'RBD-02 wire'], ['AF-01', 'temp', 'Ageing'], ['AF-01', 'spread', 'Spread']],
    'ST-01': stCalls('ST-01'), 'ST-02': stCalls('ST-02'), 'ST-03': stCalls('ST-03'),
    'DW-01': [['DW-01', 'length_dev', 'Length'], ['DW-01', 'traverse_faults', 'Traverse faults'], ['DW-01', 'tension', 'Tension'], ['STV-01', 'missing_wire', 'Camera missing wire'], ['STV-01', 'birdcage', 'Birdcage']] },
  info: { all: ['Conductor shop', 'Rod is drawn to wire on the breakdown machines (AAAC wire is aged); the stranders lay 37 to 61 wires round a core in turning cages; cameras check every layer at the closing die and the conductor is wound on drums.',
    [['ST-01', 'line_speed', 'ST-01 speed'], ['ST-02', 'line_speed', 'ST-02 speed'], ['ST-03', 'line_speed', 'ST-03 speed'], ['ST-02', 'lay_ratio', 'ST-02 lay ratio'], ['RBD-01', 'output', 'RBD-01 output'], ['CTL-01', 'breaking_load', 'Breaking load']]] },
  watch: { all: 'A lay ratio drifting out of the 10–14 band on one strander means the capstan and cage speeds no longer match the recipe: the conductor fails the lay check at the lab.' },
};

/* ================= copper drawing, bunching and compacting ================= */
const boardDraw = {
  ...common,
  title: '3D twin · copper drawing, bunching and compacting · five machines · live', note: '3D model of the copper conductor shop (Blender): the rod breakdown with annealer, two 16-wire drawing machines, the double-twist buncher and the compacting strander, with the emulsion system. Cutaway (on) opens the hall, the drawing hoods (cone capstans) and the buncher guard.',
  model: M('draw'), heat: heatDraw, tmax: 600, labels: labelsDraw, flows: [['Copper wire', 'wire'], ['Drawing emulsion', 'water']],
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Drawing', tgt: [15, 0, 2], dist: 62 }, 'CRB-01': { label: 'CRB-01', assets: ['CRB-01'], distK: 1.3 }, 'MWD-01': { label: 'MWD-01', assets: ['MWD-01'], distK: 1.3 }, 'MWD-02': { label: 'MWD-02', assets: ['MWD-02'], distK: 1.3 }, 'BN-01': { label: 'Buncher', assets: ['BN-01'], distK: 1.6 }, 'CS-01': { label: 'Compactor', assets: ['CS-01'], distK: 1.0 } },
  tags: { 'CRB-01': 'Copper rod breakdown', 'MWD-01': 'Multi-wire drawing 1', 'MWD-02': 'Multi-wire drawing 2', 'BN-01': 'Double-twist buncher', 'CS-01': 'Compacting strander' },
  calls: { all: [['MWD-01', 'breaks', 'MWD-01 breaks'], ['MWD-01', 'emulsion_conc', 'MWD-01 emulsion'], ['MWD-01', 'die_life', 'MWD-01 die life'], ['MWD-02', 'breaks', 'MWD-02 breaks'], ['CRB-01', 'elongation', 'CRB elongation'], ['CS-01', 'compact_dia', 'Compact diameter']],
    'CRB-01': [['CRB-01', 'speed', 'Speed'], ['CRB-01', 'annealer_voltage', 'Annealer'], ['CRB-01', 'elongation', 'Elongation'], ['CRB-01', 'breaks', 'Breaks'], ['CRB-01', 'emulsion_conc', 'Emulsion']],
    'MWD-01': mwd('MWD-01'), 'MWD-02': mwd('MWD-02'), 'BN-01': [['BN-01', 'speed', 'Twists'], ['BN-01', 'lay_length', 'Lay length'], ['BN-01', 'breaks', 'Breaks']],
    'CS-01': [['CS-01', 'line_speed', 'Speed'], ['CS-01', 'compact_dia', 'Diameter'], ['CS-01', 'res_margin', 'Resistance margin'], ['CS-01', 'bearing_temp', 'Bearing'], ['CS-01', 'missing_wire', 'Missing wire']] },
  info: { all: ['Copper drawing and stranding', 'Copper rod is broken down and annealed, drawn 16 wires at a time, then bunched for flexible conductor or compacted into round and sector conductor for power cable.',
    [['CRB-01', 'speed', 'CRB speed'], ['MWD-01', 'speed', 'MWD-01 speed'], ['MWD-02', 'speed', 'MWD-02 speed'], ['MWD-01', 'breaks', 'MWD-01 breaks'], ['BN-01', 'lay_length', 'Buncher lay'], ['CS-01', 'res_margin', 'Resistance margin']]] },
  watch: { all: 'Wire breaks rising with weak, hot emulsion and dies near end of life: top up and cool the emulsion and change the worn die sets before the next coil.' },
};

/* ================= LV insulation lines ================= */
const boardInsul = {
  ...common,
  title: '3D twin · LV insulation lines 1 to 3 · live', note: '3D model of the three insulation lines (Blender): pay-off, preheater, extruder and crosshead, cooling trough, diameter gauge, spark tester, capstan and take-up. Cutaway (on) opens the hall and the extruder barrels (screw).',
  model: M('insul'), heat: heatInsul, tmax: 400, labels: labelsInsul, flows: [['Conductor', 'wire'], ['Insulated core', 'core']],
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Insulation', tgt: [17, -3, 1], dist: 60 }, 'EX-01': { label: 'EX-01', assets: ['EX-01'], distK: 0.9 }, 'EX-02': { label: 'EX-02', assets: ['EX-02'], distK: 0.9 }, 'EX-03': { label: 'EX-03', assets: ['EX-03'], distK: 0.9 } },
  tags: { 'EX-01': 'Line 1 · PVC', 'EX-02': 'Line 2 · XLPE', 'EX-03': 'Line 3 · XLPE' },
  calls: { all: [['EX-02', 'spark_faults', 'EX-02 spark faults'], ['EX-02', 'compound_moisture', 'EX-02 moisture'], ['EX-01', 'giveaway', 'EX-01 give-away'], ['EX-03', 'giveaway', 'EX-03 give-away'], ['EX-01', 'line_speed', 'EX-01 speed'], ['EX-03', 'line_speed', 'EX-03 speed']],
    'EX-01': exCalls('EX-01'), 'EX-02': exCalls('EX-02'), 'EX-03': exCalls('EX-03') },
  info: { all: ['LV insulation', 'PVC or XLPE is extruded on the conductor, cooled in the trough, gauged for diameter and eccentricity and spark tested before the core is wound on the drum.',
    [['EX-01', 'line_speed', 'EX-01 speed'], ['EX-02', 'line_speed', 'EX-02 speed'], ['EX-03', 'line_speed', 'EX-03 speed'], ['EX-02', 'spark_faults', 'EX-02 spark faults'], ['EX-01', 'giveaway', 'EX-01 give-away'], ['EX-03', 'giveaway', 'EX-03 give-away']]] },
  watch: { all: 'Spark faults rising with compound moisture above 300 ppm on an XLPE line is the hopper dryer: dry the compound and change the screen pack.' },
};

/* ================= CCV line ================= */
const boardCCV = {
  ...common,
  title: '3D twin · CCV line · MV XLPE up to 33 kV · live', note: '3D model of the catenary continuous vulcanisation line (Blender): pay-off and metering capstan, triple extrusion head on the tower, the catenary curing tube with four heated zones under nitrogen, the cooling section, caterpillar and take-up. Cutaway (on) opens the curing tube; thermal colours each zone by its live temperature.',
  model: M('ccv'), heat: heatCCV, tmax: 600, labels: labelsCCV, flows: [['Conductor', 'wire'], ['Cured core', 'core'], ['Nitrogen', 'gas']],
  yaw: -0.45, pitch: 0.3,
  views: { all: { label: 'CCV line', tgt: [37, 0, 6], dist: 105 }, 'CCV-EXT': { label: 'Head', assets: ['CCV-EXT'], distK: 1.1 }, 'CCV-TUBE': { label: 'Curing', assets: ['CCV-TUBE'], distK: 0.9 }, 'CCV-COOL': { label: 'Cooling', assets: ['CCV-COOL'], distK: 0.9 } },
  tags: { 'CCV-EXT': 'Triple extrusion head', 'CCV-TUBE': 'Curing tube · 4 zones', 'CCV-COOL': 'Cooling and take-up' },
  calls: { all: [['CCV-TUBE', 'zone3_temp', 'Zone 3'], ['CCV-TUBE', 'n2_pressure', 'Nitrogen'], ['CCV-TUBE', 'hot_set', 'Hot set'], ['CCV-EXT', 'ins_thickness', 'Insulation'], ['CCV-EXT', 'eccentricity', 'Eccentricity'], ['CCV-COOL', 'sag', 'Catenary sag']],
    'CCV-EXT': [['CCV-EXT', 'melt_pressure', 'Melt pressure'], ['CCV-EXT', 'melt_temp', 'Melt'], ['CCV-EXT', 'ins_thickness', 'Insulation'], ['CCV-EXT', 'eccentricity', 'Eccentricity'], ['CCV-EXT', 'giveaway', 'Give-away']],
    'CCV-TUBE': [['CCV-TUBE', 'line_speed', 'Line speed'], ['CCV-TUBE', 'zone1_temp', 'Zone 1'], ['CCV-TUBE', 'zone2_temp', 'Zone 2'], ['CCV-TUBE', 'zone3_temp', 'Zone 3'], ['CCV-TUBE', 'zone4_temp', 'Zone 4'], ['CCV-TUBE', 'n2_pressure', 'Nitrogen']],
    'CCV-COOL': [['CCV-COOL', 'water_temp', 'Water'], ['CCV-COOL', 'exit_temp', 'Cable exit'], ['CCV-COOL', 'sag', 'Sag']] },
  info: { all: ['CCV line', 'Conductor screen, XLPE insulation and insulation screen go on in one triple head; the core cures under 10 bar nitrogen in the heated catenary tube, is cooled under water and wound on the drum.',
    [['CCV-TUBE', 'line_speed', 'Line speed'], ['CCV-TUBE', 'zone3_temp', 'Zone 3'], ['CCV-TUBE', 'n2_pressure', 'Nitrogen'], ['CCV-TUBE', 'hot_set', 'Hot set'], ['CCV-EXT', 'ins_thickness', 'Insulation'], ['CCV-COOL', 'exit_temp', 'Cable exit']]] },
  watch: { all: 'A curing zone below its minimum at the present line speed gives under-cured XLPE: slow the line or repair the heater bank, and hold the drums for hot-set test.' },
};

/* ================= laying-up, armouring and sheathing ================= */
const boardFinish = {
  ...common,
  title: '3D twin · laying-up, armouring and sheath lines · live', note: '3D model of the finishing shop (Blender): the drum twister laying-up machine, sheath line 1 (inner sheath), the armouring machine and sheath line 2 (outer sheath) with the surface and print camera. The twister and the armour cage turn; cutaway (on) opens the hall and the extruder barrels.',
  model: M('finish'), heat: heatFinish, tmax: 400, labels: labelsFinish, flows: [['Cores and cable', 'core']],
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Finishing', tgt: [17, 0, 2], dist: 72 }, 'LU-01': { label: 'Lay-up', assets: ['LU-01'], distK: 1.0 }, 'SH-01': { label: 'SH-01', assets: ['SH-01'], distK: 0.9 }, 'AR-01': { label: 'Armour', assets: ['AR-01'], distK: 0.9 }, 'SH-02': { label: 'SH-02', assets: ['SH-02', 'CSV-01'], distK: 0.9 }, 'CSV-01': { label: 'Camera', assets: ['CSV-01'], distK: 2.2 } },
  tags: { 'LU-01': 'Drum twister laying-up', 'SH-01': 'Sheath line 1 · inner', 'AR-01': 'Armouring machine', 'SH-02': 'Sheath line 2 · outer', 'CSV-01': 'Surface and print camera' },
  calls: { all: [['SH-02', 'giveaway', 'SH-02 give-away'], ['SH-02', 'dia_dev', 'SH-02 diameter'], ['SH-01', 'giveaway', 'SH-01 give-away'], ['AR-01', 'coverage', 'Armour cover'], ['LU-01', 'lay_length', 'Lay length'], ['CSV-01', 'defects_km', 'Defects a km']],
    'LU-01': [['LU-01', 'line_speed', 'Line speed'], ['LU-01', 'lay_length', 'Lay length'], ['LU-01', 'efficiency', 'Efficiency']], 'SH-01': shCalls('SH-01'), 'SH-02': shCalls('SH-02'),
    'AR-01': [['AR-01', 'line_speed', 'Line speed'], ['AR-01', 'coverage', 'Coverage'], ['AR-01', 'missing_wire', 'Missing wire'], ['AR-01', 'bearing_temp', 'Bearing']],
    'CSV-01': [['CSV-01', 'defects_km', 'Defects a km'], ['CSV-01', 'lumps', 'Lumps'], ['CSV-01', 'print_ok', 'Print read'], ['CSV-01', 'conf', 'Confidence']] },
  info: { all: ['Laying-up, armouring and sheathing', 'Insulated cores are laid up on the drum twister, given an inner sheath, armoured with galvanised wire or strip and sheathed again; the camera checks surface and print on every metre.',
    [['LU-01', 'line_speed', 'Lay-up speed'], ['SH-01', 'line_speed', 'SH-01 speed'], ['AR-01', 'line_speed', 'Armour speed'], ['SH-02', 'line_speed', 'SH-02 speed'], ['SH-02', 'giveaway', 'SH-02 give-away'], ['CSV-01', 'defects_km', 'Defects a km']]] },
  watch: { all: 'Give-away above 7 % on a sheath line after a size change usually means the diameter loop was left in manual: put it back in automatic and return to the recipe.' },
};

/* ================= routine test, packing and drum yard ================= */
const boardDispatch = {
  ...common,
  title: '3D twin · routine test, packing and drum yard · live', note: '3D model of the HV test bay, the cable lab, drum packing and the drum yard with the loading bay and the yard cameras (Blender). Cutaway (on) opens the test and packing hall.',
  model: M('dispatch'), labels: labelsDispatch,
  yaw: -0.5, pitch: 0.55,
  views: { all: { label: 'Dispatch', tgt: [26, 0, 1], dist: 78 }, 'HV-01': { label: 'HV test', assets: ['HV-01'], distK: 1.1 }, 'LAB-01': { label: 'Lab', assets: ['LAB-01'], distK: 1.8 }, 'PK-01': { label: 'Packing', assets: ['PK-01'], distK: 1.3 }, 'YD-01': { label: 'Yard', assets: ['YD-01', 'DWV-01'], distK: 0.9 } },
  tags: { 'HV-01': 'Routine test bay · HV and PD', 'LAB-01': 'Cable lab', 'PK-01': 'Drum packing', 'YD-01': 'Drum yard and loading' },
  calls: { all: [['HV-01', 'fpy', 'First pass'], ['HV-01', 'pd', 'Partial discharge'], ['LAB-01', 'hot_set', 'Hot set'], ['PK-01', 'label_mismatch', 'Label mismatch'], ['YD-01', 'otif', 'On time in full'], ['DWV-01', 'label_ocr', 'Label OCR']],
    'HV-01': [['HV-01', 'fpy', 'First pass'], ['HV-01', 'pd', 'Partial discharge'], ['HV-01', 'rework', 'Rework'], ['HV-01', 'drums', 'Drums tested']],
    'LAB-01': [['LAB-01', 'res_margin', 'Resistance margin'], ['LAB-01', 'hot_set', 'Hot set'], ['LAB-01', 'min_thickness', 'Minimum thickness'], ['LAB-01', 'elongation', 'Elongation']],
    'PK-01': [['PK-01', 'drums', 'Drums packed'], ['PK-01', 'length_dev', 'Length'], ['PK-01', 'label_mismatch', 'Label mismatch']],
    'YD-01': [['YD-01', 'drums_in_yard', 'Drums in yard'], ['YD-01', 'locate_time', 'Time to locate'], ['YD-01', 'trucks', 'Trucks'], ['YD-01', 'otif', 'OTIF'], ['DWV-01', 'located', 'Drums located']] },
  info: { all: ['Routine test and dispatch', 'Every drum is HV and partial-discharge tested, samples go to the lab, drums are lagged and labelled, and the yard cameras read every label so a drum can be found in minutes.',
    [['HV-01', 'fpy', 'First pass'], ['HV-01', 'pd', 'Partial discharge'], ['LAB-01', 'hot_set', 'Hot set'], ['PK-01', 'drums', 'Drums packed'], ['YD-01', 'drums_in_yard', 'Drums in yard'], ['YD-01', 'otif', 'OTIF']]] },
  watch: { all: 'First pass yield falling at the HV bay with rework rising points back to the line: check the CCV curing zones and the insulation spark faults for the same drums.' },
};

/* ================= utilities ================= */
const boardUtil = {
  ...common,
  title: '3D twin · utilities · air, chilled water, nitrogen and power · live', note: '3D model of the compressor house, the chillers and cooling tower, the nitrogen plant for the CCV line and the 33 kV incomer with its transformers (Blender).',
  model: M('util'), heat: heatUtil, tmax: 150, labels: labelsUtil, plumes: [[[26, 7, 6.4], 3, 1.8], [[30.4, 7, 6.4], 3, 1.8]],
  yaw: -0.5, pitch: 0.5,
  views: { all: { label: 'Utilities', tgt: [14, 0, 1], dist: 56 }, 'CMP-01': { label: 'Air', assets: ['CMP-01'], distK: 1.2 }, 'CHL-01': { label: 'Chillers', assets: ['CHL-01'], distK: 1.1 }, 'N2-01': { label: 'Nitrogen', assets: ['N2-01'], distK: 1.6 }, 'TR-01': { label: 'Power', assets: ['TR-01'], distK: 1.2 } },
  tags: { 'CMP-01': 'Screw compressors 1–3', 'CHL-01': 'Chillers and tower', 'N2-01': 'Nitrogen plant', 'TR-01': '33 kV incomer' },
  calls: { all: [['CMP-01', 'specific_energy', 'Air kWh/Nm³'], ['CMP-01', 'pressure', 'Header'], ['CHL-01', 'kw_tr', 'Chiller kW/TR'], ['N2-01', 'purity', 'N₂ purity'], ['TR-01', 'md', 'Max demand'], ['TR-01', 'pf', 'Power factor']],
    'CMP-01': [['CMP-01', 'specific_energy', 'Specific energy'], ['CMP-01', 'pressure', 'Pressure'], ['CMP-01', 'power', 'Power']], 'CHL-01': [['CHL-01', 'kw_tr', 'kW/TR'], ['CHL-01', 'supply_temp', 'Supply'], ['CHL-01', 'load', 'Load'], ['CHL-01', 'power', 'Power']],
    'N2-01': [['N2-01', 'purity', 'Purity'], ['N2-01', 'pressure', 'Pressure'], ['N2-01', 'flow', 'Flow']], 'TR-01': [['TR-01', 'load', 'Load'], ['TR-01', 'pf', 'Power factor'], ['TR-01', 'md', 'Max demand'], ['TR-01', 'thd', 'THD']] },
  info: { all: ['Utilities', 'Three screw compressors feed the plant header, the chillers cool the extruders, drawing emulsion and casting wheel, the PSA plant gives the CCV line its nitrogen and the 33 kV incomer feeds the works.',
    [['CMP-01', 'power', 'Air power'], ['CHL-01', 'power', 'Chiller power'], ['N2-01', 'flow', 'N₂ flow'], ['N2-01', 'pressure', 'N₂ pressure'], ['TR-01', 'load', 'Works load'], ['TR-01', 'pf', 'Power factor']]] },
  watch: { all: 'Nitrogen pressure below 12 bar at the CCV line lets steam voids form in the XLPE: start the standby PSA bed before the line slows.' },
};

export default gltfBoards({ 'twin-cable-rod': boardCCR, 'twin-cable-strand': boardStrand, 'twin-cable-draw': boardDraw, 'twin-cable-insul': boardInsul, 'twin-cable-ccv': boardCCV, 'twin-cable-finish': boardFinish, 'twin-cable-dispatch': boardDispatch, 'twin-cable-util': boardUtil });
