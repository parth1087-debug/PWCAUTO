/* Smart CMMS plant (polymer compounding and moulding): three 3D twins, real models made in Blender
   (web/scripts/blender/cmms.py, one GLB per area) drawn with three.js (twin-gltf.jsx).
   Production: both twin-screw compounding lines from gearbox to pelletiser, the granule belt to the silos, the
   auto-lube unit and its lines, the moulding bay with two injection moulding machines under the EOT crane, the tool
   room VMC and the belt and safety cameras. Utilities: the compressor house, cooling tower with its gearbox fan,
   cooling water pumps, process chiller and the thermic fluid heater with its FD and ID fans. Electrical: 11 kV HT
   board, two transformers, the LT PCC with MCCs and APFC under the thermal camera, the DG set and the UPS.
   Cutaway (on) opens the buildings, barrels, guards and panel doors; Thermal colours them from the live tags. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = {
  gbx: (V, a) => V.r(a, 'oil_temp', 62), melt: (V, a) => V.r(a, 'melt_temp', 228), imm_b: () => 215, imm_oil: (V, a) => V.r(a, 'oil_temp', 46), spindle: V => V.r('CNC-01', 'brg_temp', 38),
  comp: (V, a) => V.r(a, 'oil_temp', 82), ct: V => V.r('CTF-01', 'cw_out', 31), evap: V => V.r('CH-01', 'supply_temp', 7), cond: () => 34, chc: () => 70,
  tfh: V => V.r('TFH-01', 'tf_out', 265), flame: () => 290,
  xfmr: (V, a) => V.r(a, 'oil_temp', 62), ht: V => V.r('HT-01', 'chamber_temp', 36), bb_r: (V, a) => V.r(a, 'bb_r', 66), bb_y: (V, a) => V.r(a, 'bb_y', 67), bb_b: (V, a) => V.r(a, 'bb_b', 68),
  dg: V => V.r('DG-01', 'coolant', 42), batt: V => V.r('UPS-01', 'batt_temp', 24),
};
const flowCol = { product: '#e6e2d6', strand: '#e6e2d6', air: '#a9cbe8', water: '#3f93d6', hot: '#e59a6c', chw: '#4fb3d9', oil: '#c98a3c', gas: '#8e969e', power: '#f2c14e' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsPlant = [[[4.6, -9.5, 2.6], 'EXT-01 gearbox', 'EXT-01'], [[10, -4, 2.2], 'EXT-02', 'EXT-02'], [[12, -9.5, 2.2], 'Twin screws', 'EXT-01', 1, 1], [[44, -8.5, 11.5], 'Silos', 'CNV-01'],
  [[35, -2.5, 7.4], 'Granule belt', 'CNV-01', 1], [[12, -12.8, 2.6], 'Auto-lube', 'LUB-01', 1], [[8, 6, 3.6], 'IMM-01', 'IMM-01'], [[21, 6, 3.2], 'IMM-02', 'IMM-02'], [[14, 6.4, 10.4], 'EOT crane', 'CRN-01'], [[34, 13, 3.4], 'Tool room VMC', 'CNC-01', 1]];
const labelsUtil = [[[2, -5, 2.9], 'AC-01', 'AC-01'], [[8.5, -5, 2.9], 'AC-02', 'AC-02'], [[22.3, 12, 7], 'Cooling tower', 'CTF-01'], [[19, 3, 1.8], 'CWP-01', 'CWP-01', 1], [[24, 3, 1.8], 'CWP-02', 'CWP-02', 1],
  [[29, -6, 2.8], 'Chiller', 'CH-01'], [[40.5, 4, 4.2], 'Thermic heater', 'TFH-01'], [[33, 0, 2.6], 'FD fan', 'FDF-01', 1], [[47, 4, 2.9], 'ID fan', 'IDF-01'], [[52, 4, 14.8], 'Stack', 'IDF-01', 1]];
const labelsElec = [[[2, -6.5, 3], 'HT board', 'HT-01'], [[14, -7, 5], 'TR-01', 'TR-01'], [[14, 1, 4.4], 'TR-02', 'TR-02'], [[29, -4, 3], 'PCC', 'PCC-01'], [[24.7, 2, 3], 'MCC-01', 'MCC-01', 1],
  [[30.8, 2, 3], 'MCC-02', 'MCC-02', 1], [[36.4, 2, 3], 'APFC', 'APFC-01', 1], [[50, -5, 3.4], 'DG set', 'DG-01'], [[50, 4, 2.6], 'UPS', 'UPS-01']];

const plant = {
  title: '3D twin · compounding and moulding plant · live', note: '3D model of the shop floor (Blender): two twin-screw compounding lines, the granule belt to the silos, the auto-lube system, the moulding bay with two injection moulding machines and the EOT crane, and the tool room VMC. Values from the vibration, current and oil sensors and the plant cameras.',
  model: 'models/cmms-plant.glb', heat, flowCol, cutaway: true, labels: labelsPlant, yaw: -0.55, pitch: 0.55, tmax: 260,
  views: { all: { label: 'Plant', tgt: [22, 0, 2], dist: 70 }, comp: { label: 'Compounding', assets: ['EXT-01', 'EXT-02', 'LUB-01'] }, cnv: { label: 'Belt and silos', assets: ['CNV-01', 'VIS-02'] },
    mould: { label: 'Moulding', assets: ['IMM-01', 'IMM-02', 'CRN-01'] }, tool: { label: 'Tool room', assets: ['CNC-01'], tgt: [34, 12, 1], dist: 24 } },
  tags: { comp: 'Compounding lines', cnv: 'Granule belt and silos', mould: 'Moulding bay', tool: 'Tool room' },
  calls: { all: [['EXT-01', 'oil_moist', 'EXT-01 gearbox oil water'], ['EXT-01', 'vib', 'EXT-01 vibration'], ['CNV-01', 'misalign', 'Belt misalignment'], ['LUB-01', 'missed', 'Lube points missed'], ['IMM-01', 'oil_temp', 'IMM-01 oil']],
    comp: [['EXT-01', 'oil_moist', 'Gearbox oil water'], ['EXT-01', 'oil_iso', 'Oil ISO code'], ['EXT-01', 'melt_temp', 'EXT-01 melt'], ['EXT-02', 'vib', 'EXT-02 vibration'], ['EXT-02', 'load_pct', 'EXT-02 load'], ['LUB-01', 'line_p', 'Lube line pressure']],
    cnv: [['CNV-01', 'misalign', 'Misalignment'], ['CNV-01', 'belt_damage', 'Belt damage'], ['CNV-01', 'belt_speed', 'Belt speed'], ['VIS-02', 'belt_flags', 'Camera flags'], ['CNV-01', 'brg_temp', 'Pulley bearing']],
    mould: [['IMM-01', 'oil_temp', 'IMM-01 oil'], ['IMM-01', 'cycle', 'IMM-01 cycle'], ['IMM-02', 'filter_dp', 'IMM-02 filter ΔP'], ['IMM-02', 'vib', 'IMM-02 vibration'], ['CRN-01', 'brake_wear', 'Crane brake']],
    tool: [['CNC-01', 'spindle_load', 'Spindle load'], ['CNC-01', 'vib', 'Spindle vibration'], ['CNC-01', 'lube_p', 'Way lube']] },
  info: { all: ['Compounding and moulding plant', 'Polymer and additives are compounded on two twin-screw lines, pelletised and carried by the granule belt to the silos; two moulding machines turn granules into parts under the 10 t crane. The auto-lube unit greases 48 points on the lines.',
    [['EXT-01', 'oil_moist', 'EXT-01 oil water'], ['EXT-01', 'load_pct', 'EXT-01 load'], ['EXT-02', 'load_pct', 'EXT-02 load'], ['CNV-01', 'misalign', 'Belt misalignment'], ['IMM-01', 'cycle', 'IMM-01 cycle'], ['LUB-01', 'missed', 'Lube missed']]] },
  flows: [['Granules', 'product'], ['Strands', 'strand']], flowNote: 'Cutaway opens the hall, the barrels (twin screws) and the machine guards; brass lines are the lube lines',
  watch: { all: 'Water creeping into gearbox oil kills the bearings within weeks: change the oil and find the cooler leak. A belt running off-centre wears its edge: the camera and the misalignment sensor see it first.' },
};

const util = {
  title: '3D twin · plant utilities · compressed air, cooling water, chiller and thermic heater · live', note: '3D model of the utility area (Blender): two 132 kW screw compressors, the cooling tower with its gearbox fan and the cooling water pumps, the 250 TR process chiller and the 2 Mkcal/h thermic fluid heater with its FD and ID fans. Values from the vibration and current sensors and the gauge reading camera.',
  model: 'models/cmms-util.glb', heat, flowCol, cutaway: true, labels: labelsUtil, yaw: -0.55, pitch: 0.55, tmax: 300,
  spinOn: (a, V) => (a === 'CTF-01' ? V.r('CTF-01', 'load_pct', 70) > 5 : true),
  views: { all: { label: 'Utilities', tgt: [26, 2, 2], dist: 68 }, air: { label: 'Compressors', assets: ['AC-01', 'AC-02'] }, cw: { label: 'Cooling water', assets: ['CTF-01', 'CWP-01', 'CWP-02', 'VIS-03'] }, ch: { label: 'Chiller', assets: ['CH-01'] }, tfh: { label: 'Thermic heater', assets: ['TFH-01', 'IDF-01', 'FDF-01'] } },
  tags: { air: 'Compressor house', cw: 'Cooling tower and pumps', ch: 'Process chiller', tfh: 'Thermic fluid heater' },
  calls: { all: [['IDF-01', 'vib', 'ID fan vibration'], ['AC-02', 'i_unbal', 'AC-02 current unbalance'], ['CTF-01', 'cw_out', 'Cold water'], ['CH-01', 'kw_tr', 'Chiller kW/TR'], ['TFH-01', 'tf_out', 'Thermic fluid out']],
    air: [['AC-01', 'load_pct', 'AC-01 load'], ['AC-01', 'pressure', 'Header'], ['AC-02', 'i_unbal', 'AC-02 unbalance'], ['AC-02', 'oil_temp', 'AC-02 oil'], ['AC-02', 'vib', 'AC-02 vibration']],
    cw: [['CTF-01', 'vib', 'Fan gearbox vibration'], ['CTF-01', 'oil_level', 'Gearbox oil'], ['CTF-01', 'cw_out', 'Cold water'], ['CWP-01', 'dp', 'CWP-01 ΔP'], ['CWP-02', 'vib', 'CWP-02 vibration'], ['VIS-03', 'gauge_out', 'Gauges out of range']],
    ch: [['CH-01', 'kw_tr', 'kW/TR'], ['CH-01', 'supply_temp', 'Supply'], ['CH-01', 'load_pct', 'Load'], ['CH-01', 'i_unbal', 'Current unbalance']],
    tfh: [['TFH-01', 'tf_out', 'Fluid out'], ['TFH-01', 'flue_o2', 'Flue O₂'], ['TFH-01', 'stack_temp', 'Stack'], ['IDF-01', 'vib', 'ID fan vibration'], ['IDF-01', 'accel', 'ID fan bearing g'], ['FDF-01', 'vib', 'FD fan vibration']] },
  info: { all: ['Plant utilities', 'Compressed air, cooling water, chilled water and thermic fluid for the compounding lines and moulding machines. The tower fan turns at its live load; Thermal colours the heater and gearboxes.',
    [['IDF-01', 'vib', 'ID fan vibration'], ['AC-02', 'i_unbal', 'AC-02 unbalance'], ['TFH-01', 'tf_out', 'Thermic fluid out'], ['TFH-01', 'flue_o2', 'Flue O₂'], ['CH-01', 'kw_tr', 'Chiller kW/TR'], ['CWP-01', 'dp', 'CW pump ΔP']]] },
  flows: [['Compressed air', 'air'], ['Cooling water', 'water'], ['Chilled water', 'chw'], ['Thermic fluid', 'oil'], ['Flue gas', 'gas']],
  watch: { all: 'Rising high-frequency acceleration on a fan bearing comes weeks before the velocity alarm: plan the bearing change at the next stop. Current unbalance on a compressor motor points to a loose contactor or a failing winding.' },
};

const elec = {
  title: '3D twin · electrical · HT board, transformers, PCC, MCCs and backup · live', note: '3D model of the electrical system (Blender): the 11 kV HT board, two transformers, the LT PCC with the MCCs and the APFC under the thermal camera, the DG set and the UPS. Cutaway with Thermal shows the busbars coloured by the live joint temperatures.',
  model: 'models/cmms-elec.glb', heat, flowCol, cutaway: true, labels: labelsElec, yaw: -0.55, pitch: 0.55, tmax: 120,
  views: { all: { label: 'Electrical', tgt: [24, -2, 1], dist: 70 }, ht: { label: 'HT and transformers', assets: ['HT-01', 'TR-01', 'TR-02'] }, lt: { label: 'PCC and MCCs', assets: ['PCC-01', 'MCC-01', 'MCC-02', 'APFC-01', 'VIS-01'] }, dg: { label: 'DG and UPS', assets: ['DG-01', 'UPS-01'] } },
  tags: { ht: '11 kV HT board', lt: 'LT PCC and MCCs', ups: 'DG and UPS' },
  calls: { all: [['PCC-01', 'bb_y', 'PCC Y-phase bus'], ['VIS-01', 'max_rise', 'Thermal camera rise'], ['HT-01', 'pd', 'HT partial discharge'], ['TR-01', 'oil_temp', 'TR-01 oil'], ['APFC-01', 'pf', 'Power factor']],
    ht: [['HT-01', 'pd', 'Partial discharge'], ['HT-01', 'pd_count', 'PD pulses'], ['HT-01', 'chamber_rh', 'Cable chamber RH'], ['TR-01', 'wdg_temp', 'TR-01 winding'], ['TR-01', 'h2', 'TR-01 H₂'], ['TR-02', 'oil_temp', 'TR-02 oil']],
    lt: [['PCC-01', 'bb_y', 'PCC Y bus'], ['PCC-01', 'bb_r', 'PCC R bus'], ['VIS-01', 'max_rise', 'Hottest rise'], ['MCC-01', 'bb_y', 'MCC-01 Y bus'], ['APFC-01', 'pf', 'Power factor'], ['APFC-01', 'thd_v', 'Voltage THD']],
    dg: [['DG-01', 'batt_v', 'DG battery'], ['DG-01', 'fuel', 'DG fuel'], ['UPS-01', 'batt_temp', 'UPS battery'], ['UPS-01', 'cell_dev', 'Cell deviation']] },
  info: { all: ['Electrical system', 'The 11 kV HT board feeds 2.5 and 1.6 MVA transformers into the main LT PCC, which feeds MCC-1 for the compounding and moulding motors, MCC-2 for the utilities and the detuned APFC. A 1,010 kVA DG set and a 60 kVA UPS back up the plant and the controls.',
    [['PCC-01', 'bb_y', 'PCC Y-phase bus'], ['PCC-01', 'current', 'PCC current'], ['HT-01', 'pd', 'HT partial discharge'], ['TR-01', 'oil_temp', 'TR-01 oil'], ['APFC-01', 'pf', 'Power factor'], ['UPS-01', 'batt_temp', 'UPS battery']]] },
  flows: [['Power', 'power']],
  watch: { all: 'One busbar phase running hotter than the other two at the same current is a loose joint; the thermal camera and the joint sensor should agree. Partial discharge rising with chamber humidity means the cable termination is tracking: dry the chamber and plan a shutdown.' },
};

export default gltfBoards({ 'twin-cmms-plant': plant, 'twin-cmms-util': util, 'twin-cmms-elec': elec });
