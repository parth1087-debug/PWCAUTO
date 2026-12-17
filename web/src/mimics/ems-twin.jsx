/* EMS: four utility twins, each a real model made in Blender (web/scripts/blender/ems.py) and drawn with three.js
   (twin-gltf.jsx). Chiller circuit (chillers, primary and secondary pumps, AHUs, cooling towers), compressor circuit
   (compressors, dryer, receiver, ring header with leak points), HT substation and LT PCC (busbar chambers open in
   cutaway), and the two power transformers in detail (cutaway shows core and windings coloured by winding
   temperature). */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags */
const heat = {
  chw: (V, a) => V.r(a, 'chws', 7), cond: (V, a) => V.r(a, 'cw_in', 30.4) + 3, ct: (V, a) => V.r(a, 'cw_out', 29.9),
  comp: (V, a) => V.r(a, 'oil_temp', 84),
  oil: (V, a) => V.r(a, 'oil_temp', 58), wind: (V, a) => V.r(a, 'wind_temp', 73),
  jr: (V, a) => V.r(a, 'joint_r', 55), jy: (V, a) => V.r(a, 'joint_y', 54), jb: (V, a) => V.r(a, 'joint_b', 56), bc: V => V.r('BC-01', 'contact_temp', 41),
  dg: (V, a) => V.r(a, 'coolant_temp', 72), batt: V => V.r('UPS-01', 'batt_temp', 26), filt: V => V.r('HF-01', 'filter_temp', 47),
};
const flowCol = { chw: '#3f93d6', chwr: '#8cc3ea', water: '#4fae8a', cwr: '#e59a6c', air: '#a9cbe8', power: '#f2c14e' };

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labelsChw = [
  [[0, -6, 3.2], 'CH-01 · 400 TR', 'CH-01'], [[0, 0, 3.6], 'CH-02 · 600 TR', 'CH-02'], [[0, 6, 3.2], 'CH-03 · standby', 'CH-03'],
  [[9.6, -3, 1.6], 'Primary pump 1', 'PCHP-01', 1], [[9.6, 3, 1.6], 'Primary pump 2', 'PCHP-02', 1], [[15.6, 0, 1.8], 'Secondary pump', 'VFD-03', 1],
  [[0, 24, 9], 'CT-01', 'CT-01'], [[11, 24, 9], 'CT-02', 'CT-02'], [[36, -8, 3.6], 'AHU-1', 'VFD-01'], [[36, 8, 3.6], 'AHU-2', 'VFD-02'],
  [[22, 0, 6.4], 'CHW header', null, 1],
];
const LEAKS = [[34, -6, 4.2], [48, 6, 4.2], [60, -6, 4.2]];
const labelsAir = [
  [[0, -1.5, 2.8], 'AC-01', 'AC-01'], [[4, -1.5, 2.8], 'AC-02', 'AC-02'], [[8, -1.5, 2.8], 'AC-03 · VSD', 'AC-03'], [[12, -1.5, 2.8], 'AC-04 · standby', 'AC-04'],
  [[18, 0, 2.8], 'Dryer', 'ADR-01'], [[23, 0, 6.8], 'Receiver', 'AR-01'], [[48, 0, 5], 'Ring header', 'AR-01', 1],
  [[0.6, -1.5, 1.4], 'Airend', 'AC-01', 1, 1], [[34, -6, 4.8], 'Leak', 'AR-01', 1], [[48, 6, 4.8], 'Leak', 'AR-01', 1], [[60, -6, 4.8], 'Leak', 'AR-01', 1],
];
const labelsSub = [
  [[-8, 0, 8.6], '33 kV incomer', 'GRID-01'], [[8, -4, 4.2], 'TR-01', 'TR-01'], [[8, 4, 4.2], 'TR-02', 'TR-02'],
  [[19.2, -4, 2.8], 'BB-01', 'BB-01'], [[23.6, -4, 2.8], 'Bus coupler', 'BC-01', 1], [[27.6, -4, 2.8], 'BB-02', 'BB-02'], [[19.2, -4, 2.45], 'Busbar joints', 'BB-01', 1, 1],
  [[17.4, 3, 2.7], 'APFC', 'APFC-01', 1], [[20.5, 3, 2.7], 'Harmonic filter', 'HF-01', 1], [[26.6, 3, 2.7], 'MCCs', 'MCC-01', 1],
  [[26, 16, 4.0], 'DG-01', 'DG-01'], [[34, 16, 4.0], 'DG-02', 'DG-02'], [[41, -2, 3.4], 'UPS', 'UPS-01', 1],
];
const labelsTx = [
  [[-11, -1, 6.6], 'TR-01', 'TR-01'], [[0, -1, 6.6], 'TR-02', 'TR-02'], [[-11, -1, 2.4], 'Core and windings', 'TR-01', 1, 1], [[0, -1, 2.4], 'Core and windings', 'TR-02', 1, 1],
  [[-13.6, 0.2, 2.6], 'Tap changer', 'TR-01', 1], [[8.5, -1, 2.8], 'Harmonic filter', 'HF-01'], [[0, 11, 3.2], 'LT panels', null, 1], [[-7.6, -1, 6.6], 'Bus duct', 'TR-01', 1],
];

const chw = {
  title: '3D twin · chiller circuit · chillers, pumps, AHUs and cooling towers · live', note: '3D model of the chiller plant (Blender) from the utility layout; values from the chiller controllers, BMS and EMS meters. Cutaway (on) opens the plant room and one cell of each tower; tower fans turn while they run.',
  model: 'models/ems-chillers.glb', labels: labelsChw, heat, flowCol, cutaway: true, spinOn: (a, V) => (a && a.startsWith('CT') ? V.r(a, 'fan_speed', 70) > 5 : true), yaw: -0.6, pitch: 0.55, tmax: 60,
  views: { all: { label: 'Overview', distK: 1.0 }, plant: { label: 'Chiller plant', assets: ['CH-01', 'CH-02', 'CH-03', 'PCHP-01', 'PCHP-02', 'VFD-03'] }, towers: { label: 'Cooling towers', assets: ['CT-01', 'CT-02', 'VFD-04', 'VFD-05'] }, ahu: { label: 'AHUs', assets: ['VFD-01', 'VFD-02'] } },
  tags: { plant: 'Chiller plant · 1,400 TR', towers: 'Cooling towers', ahu: 'AHUs' },
  calls: { all: [['CH-02', 'kw_tr', 'CH-02 kW/TR'], ['CH-02', 'cond_approach', 'CH-02 condenser approach'], ['CH-01', 'chws', 'Chilled water supply'], ['CT-01', 'approach', 'CT-01 approach'], ['VFD-01', 'freq', 'AHU-1 fan']],
    plant: [['CH-01', 'kw_tr', 'CH-01 kW/TR'], ['CH-02', 'kw_tr', 'CH-02 kW/TR'], ['CH-02', 'cond_approach', 'CH-02 approach'], ['CH-02', 'delta_t', 'CH-02 ΔT'], ['PCHP-01', 'flow', 'Primary flow'], ['VFD-03', 'freq', 'Secondary pump']],
    towers: [['CT-01', 'approach', 'CT-01 approach'], ['CT-01', 'cw_out', 'CT-01 cold water'], ['CT-02', 'approach', 'CT-02 approach'], ['CT-02', 'fan_speed', 'CT-02 fan speed']],
    ahu: [['VFD-01', 'freq', 'AHU-1 fan'], ['VFD-01', 'kw', 'AHU-1 kW'], ['VFD-02', 'freq', 'AHU-2 fan'], ['VFD-02', 'kw', 'AHU-2 kW']] },
  info: { all: ['Chiller circuit', 'Three water-cooled chillers (400, 600 and 400 TR standby) on primary pumps, a VFD secondary pump to the AHUs and two cooling towers on the condenser water. Tower fans turn while they run.',
    [['CH-02', 'kw_tr', 'CH-02 kW/TR'], ['CH-01', 'kw_tr', 'CH-01 kW/TR'], ['CH-01', 'chws', 'Chilled water supply'], ['CH-02', 'cond_approach', 'CH-02 condenser approach'], ['CT-01', 'approach', 'CT-01 approach'], ['CT-02', 'approach', 'CT-02 approach']]] },
  flows: [['Chilled water', 'chw'], ['CHW return', 'chwr'], ['Condenser water', 'water'], ['CW return', 'cwr']],
  watch: { all: 'kW/TR above 0.65 with a condenser approach above 3 °C means fouled condenser tubes or towers not cooling. A low chilled water ΔT means too much flow: the secondary pump runs faster than it needs to.' },
};

const air = {
  title: '3D twin · compressor circuit · compressors, dryer, receiver and header · live', note: '3D model of the compressor house and the plant header (Blender); values from the compressor controllers and the air flow meters. Cutaway (on) opens the buildings and the compressor enclosures; puffs mark the leak points on the header.',
  model: 'models/ems-compressors.glb', labels: labelsAir, heat, flowCol, cutaway: true, plumes: LEAKS.map(p => [p, 3, 0.7]), yaw: -0.5, pitch: 0.55, tmax: 150,
  views: { all: { label: 'Overview', distK: 0.68 }, house: { label: 'Compressor house', assets: ['AC-01', 'AC-02', 'AC-03', 'AC-04'] }, treat: { label: 'Dryer and receiver', assets: ['ADR-01', 'AR-01'] }, header: { label: 'Plant header', assets: ['AR-01'], tgt: [48, 0, 3], dist: 46 } },
  tags: { house: 'Compressor house · 612 kW', treat: 'Dryer and receiver', header: 'Plant header and users' },
  calls: { all: [['AR-01', 'leak_pct', 'Leak load'], ['AR-01', 'plant_sp', 'Plant specific power'], ['AC-03', 'kw', 'AC-03 VSD kW'], ['AR-01', 'header_pressure', 'Header pressure'], ['ADR-01', 'dew_point', 'Dew point']],
    house: [['AC-01', 'load_pct', 'AC-01 load'], ['AC-02', 'load_pct', 'AC-02 load'], ['AC-03', 'speed', 'AC-03 speed'], ['AC-03', 'spec_power', 'AC-03 specific power'], ['AC-04', 'kw', 'AC-04 (standby) kW']],
    treat: [['ADR-01', 'dew_point', 'Dew point'], ['ADR-01', 'dp', 'Dryer ΔP'], ['AR-01', 'recv_pressure', 'Receiver pressure'], ['AR-01', 'flow', 'Flow to plant']] },
  info: { all: ['Compressor circuit', 'Two fixed-speed 160 kW compressors on base load, a 132 kW VSD on trim and one on standby, through the refrigerated dryer and the 10 m³ receiver to the plant header. Puffs mark the leak points on the header; the leak load is measured.',
    [['AR-01', 'leak_pct', 'Leak load'], ['AR-01', 'plant_sp', 'Plant specific power'], ['AR-01', 'header_pressure', 'Header pressure'], ['AR-01', 'flow', 'Flow to plant'], ['AC-03', 'kw', 'AC-03 VSD kW'], ['ADR-01', 'dew_point', 'Dew point']]] },
  flows: [['Compressed air', 'air']],
  watch: { all: 'Flow on a Sunday with production stopped is all leaks. Specific power above 6.5 kW per m³/min means the trim machine is fighting a fixed one or the pressure is set higher than the plant needs.' },
};

const sub = {
  title: '3D twin · HT substation and LT PCC · live', note: '3D model of the substation and the PCC room (Blender) from the electrical layout; values from the ABT meter, relays, busbar joint sensors and EMS meters. Cutaway (on) opens the PCC room and the busbar chambers: the bars are coloured by joint temperature.',
  model: 'models/ems-substation.glb', labels: labelsSub, heat, flowCol, cutaway: true, yaw: -0.55, pitch: 0.55, tmax: 150,
  views: { all: { label: 'Overview', distK: 0.85 }, ht: { label: '33 kV yard', assets: ['GRID-01'] }, tr: { label: 'Transformers', assets: ['TR-01', 'TR-02'] }, pcc: { label: 'PCC', assets: ['BB-01', 'BB-02', 'BC-01', 'APFC-01', 'HF-01'] }, mcc: { label: 'MCCs', assets: ['MCC-01', 'MCC-02', 'MCC-03'] }, dg: { label: 'DG sets', assets: ['DG-01', 'DG-02'] } },
  tags: { ht: '33 kV incomer', tr: 'Transformers 2 × 3.15 MVA', pcc: 'Main LT PCC', dg: 'DG house' },
  calls: { all: [['BB-01', 'joint_y', 'BB-01 Y joint'], ['GRID-01', 'kva', 'Grid demand'], ['GRID-01', 'pf', 'Power factor'], ['TR-02', 'wind_temp', 'TR-02 winding'], ['APFC-01', 'pf_bus', 'Bus power factor'], ['DG-01', 'kw', 'DG-01 load']],
    ht: [['GRID-01', 'kva', 'Demand'], ['GRID-01', 'pf', 'Power factor'], ['GRID-01', 'voltage', 'Voltage'], ['GRID-01', 'thd_v', 'Voltage THD']],
    tr: [['TR-01', 'load_pct', 'TR-01 load'], ['TR-01', 'oil_temp', 'TR-01 oil'], ['TR-02', 'load_pct', 'TR-02 load'], ['TR-02', 'wind_temp', 'TR-02 winding']],
    pcc: [['BB-01', 'joint_r', 'BB-01 R joint'], ['BB-01', 'joint_y', 'BB-01 Y joint'], ['BB-02', 'joint_y', 'BB-02 Y joint'], ['BC-01', 'contact_temp', 'Bus coupler contacts'], ['APFC-01', 'kvar', 'APFC kVAr'], ['HF-01', 'comp_current', 'Filter current']],
    mcc: [['MCC-01', 'kw', 'Process MCC'], ['MCC-02', 'kw', 'Utility MCC'], ['MCC-03', 'kw', 'HVAC MCC']], dg: [['DG-01', 'kw', 'DG-01 load'], ['DG-01', 'sfc', 'DG-01 kWh/L'], ['DG-02', 'kw', 'DG-02 load'], ['DG-02', 'batt_v', 'DG-02 battery']] },
  info: { all: ['HT substation and LT PCC', 'The 33 kV grid incomer feeds two 3.15 MVA transformers. Bus ducts take the LT side to the two PCC sections joined by a bus coupler, with the APFC, the harmonic filter and the MCCs. Two 1,500 kVA DG sets back up the plant.',
    [['GRID-01', 'kva', 'Grid demand'], ['GRID-01', 'pf', 'Power factor'], ['BB-01', 'joint_y', 'BB-01 Y joint'], ['BB-01', 'joint_r', 'BB-01 R joint'], ['TR-02', 'wind_temp', 'TR-02 winding'], ['APFC-01', 'pf_bus', 'Bus power factor']]] },
  flows: [['Power', 'power']],
  watch: { all: 'A busbar joint 15 °C hotter than the other phases at the same current is a loose or oxidised joint: it gets worse until it fails. Use Cutaway with Thermal to see the joints.' },
};

const tx = {
  title: '3D twin · power transformers TR-01 and TR-02 · live', note: '3D model of the transformer yard (Blender). Cutaway shows the core and windings; Thermal colours the oil, radiators and windings by the live oil and winding temperatures.',
  model: 'models/ems-transformers.glb', labels: labelsTx, heat, flowCol, yaw: -0.5, pitch: 0.42, tmax: 150,
  views: { all: { label: 'Both transformers', distK: 0.85 }, 'TR-01': { label: 'TR-01', assets: ['TR-01'] }, 'TR-02': { label: 'TR-02', assets: ['TR-02', 'HF-01'] } },
  tags: { 'TR-01': 'TR-01 · 3.15 MVA', 'TR-02': 'TR-02 · 3.15 MVA' },
  calls: { all: [['TR-02', 'wind_temp', 'TR-02 winding'], ['TR-02', 'thd_i', 'TR-02 current THD'], ['TR-02', 'oil_temp', 'TR-02 oil'], ['TR-01', 'load_pct', 'TR-01 load'], ['HF-01', 'comp_current', 'Harmonic filter']],
    'TR-01': [['TR-01', 'load_pct', 'Load'], ['TR-01', 'oil_temp', 'Oil'], ['TR-01', 'wind_temp', 'Winding'], ['TR-01', 'tap', 'Tap'], ['TR-01', 'thd_i', 'Current THD']],
    'TR-02': [['TR-02', 'load_pct', 'Load'], ['TR-02', 'oil_temp', 'Oil'], ['TR-02', 'wind_temp', 'Winding'], ['TR-02', 'thd_i', 'Current THD'], ['HF-01', 'comp_current', 'Filter current'], ['HF-01', 'thd_i_out', 'THD after filter']] },
  info: { all: ['Power transformers · 2 × 3.15 MVA, 33/0.433 kV', 'ONAN transformers with radiators and cooling fans, on-load tap changers and LT bus ducts to the PCC. The active harmonic filter on BB-02 takes harmonic current off TR-02.',
    [['TR-01', 'load_pct', 'TR-01 load'], ['TR-02', 'load_pct', 'TR-02 load'], ['TR-01', 'wind_temp', 'TR-01 winding'], ['TR-02', 'wind_temp', 'TR-02 winding'], ['TR-02', 'thd_i', 'TR-02 current THD'], ['HF-01', 'comp_current', 'Harmonic filter']]] },
  flows: [['Power', 'power']],
  watch: { all: 'Harmonic current heats the windings more than the load shows: a winding 15 °C above its twin at the same load, with current THD above 10 %, means the filter is not keeping up. Each 6 °C above rated halves insulation life.' },
};

export default gltfBoards({ 'twin-chillers': chw, 'twin-compressors': air, 'twin-substation': sub, 'twin-transformers': tx });
