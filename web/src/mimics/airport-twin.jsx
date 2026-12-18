/* Airport terminal: four 3D twins, real models made in Blender (web/scripts/blender/airport.py, one GLB per board)
   and drawn with three.js (twin-gltf.jsx).
   Terminal: the whole building cut open. Check-in hall with its islands and the collector belt to the baggage hall,
   escalators and lifts up to the departure level, security lanes with the queue, departure lounge, the gates pier with
   travelators and aircraft on stand, the arrivals hall with the reclaim carousels, the AHUs (plug fans turn in
   cutaway) and VRF units on the roof and the apron masts. Chiller plant: four chillers, the secondary pumps and four
   tower cells. Power: 33 kV incomer, transformers, LT PCC, bus ducts to their loads, the DG house and the UPS rooms.
   Water and fire: raw water tank, RO plant, overhead tank, fire pump house and the hydrant ring main. */
import { gltfBoards } from './twin-gltf.jsx';

const ZDEP = 5;
const flowCol = { chw: '#5aa3c8', water: '#3f93d6', power: '#f2c14e' };
const r = (a, t, d) => V => V.r(a, t, d);

/* thermal values per heat key (°C); name tags: [point, label, asset, near (only when close), cutaway only] */
const heatTerm = { ck: r('IAQ-CK', 'temp', 24), sh: r('IAQ-SH', 'temp', 24), dp: r('IAQ-DP', 'temp', 24), gt: r('IAQ-GT', 'temp', 24), ar: r('IAQ-AR', 'temp', 24), ahu: (V, a) => V.r(a, 'sat', 14) };
const labelsTerm = [
  [[-6, -2, 7.6], 'Baggage hall', 'BAG-01'], [[10, -9, 3.2], 'Check-in islands', 'PAX-CK', 1], [[3, -15, 1.6], 'Collector belt', 'BAG-01', 1],
  [[29.5, -14, ZDEP + 2.2], 'Security lanes', 'PAX-SEC', 1], [[43, -14, ZDEP + 1.6], 'Lounge', 'IAQ-DP', 1], [[17.8, -3.6, 4.2], 'Escalators', 'ESC-01', 1],
  [[12, 8, 2.0], 'Belt 2', 'BAG-02', 1], [[28, 8, 2.0], 'Belt 3', 'BAG-03', 1], [[61.5, 0, ZDEP + 1.6], 'Travelator 1', 'TRV-01', 1], [[74.5, -6.5, 9.6], 'Lift 4', 'LFT-04', 1],
  [[11.5, -8, 15.6], 'AHU-D2', 'AHU-D2', 1], [[64, 0, 13.6], 'AHU-G1', 'AHU-G1', 1], [[-16, -28, 12.4], 'Car park', 'LFT-05', 1],
];
const heatChw = { chw: (V, a) => V.r(a, 'chws', 6.8), cdw: () => 35, ct: (V, a) => 29 + V.r(a, 'approach', 3.5) };
const labelsChw = [[[2.5, -3.5, 3.4], 'CH-02', 'CH-02', 1], [[16, -5, 2.6], 'CHWP-01', 'CHWP-01', 1], [[5, 24, 7], 'CT-02', 'CT-02', 1], [[-2.4, 0, 6.8], 'CHW header', 'CH-01', 1], [[46, 0, 9.4], 'Terminal AHUs', null]];
const bdHot = (V, a) => Math.max(V.r(a, 'tr', 50), V.r(a, 'ty', 50), V.r(a, 'tb', 50));
const heatPower = { xfmr: () => 62, bd: bdHot, bdj: r('BD-02', 'ty', 60), batt: (V, a) => V.r(a, 'btemp', 24) };
const labelsPower = [[[-15, 0, 9], '33 kV bay', 'PCC-01'], [[-3, 4, 4.6], 'Transformers', 'PCC-01', 1], [[14, 0, 5.8], 'LT PCC', 'PCC-01', 1], [[48, 0, 4.9], 'BD-02 Y joint', 'BD-02'],
  [[13, -18.5, 7.6], 'DG sets', 'DG-01', 1], [[16, 18, 2.6], 'UPS-03 batteries', 'UPS-03', 1]];
const labelsWater = [[[6, 0, 0.8], 'Raw water tank', 'UGT-01'], [[30, -4, 3.6], 'RO skid', 'WTP-01', 1], [[44, 0, 19.4], 'Overhead tank', 'OHT-01'], [[-10, 22, 4.8], 'Fire water tank', 'FP-01', 1],
  [[12.5, 19, 1.8], 'Jockey pump', 'FP-01', 1], [[52, 34, 1.6], 'Hydrant ring main', 'FP-01', 1]];

/* ================= terminal ================= */
const term = {
  title: '3D twin · terminal building · check-in, security, gates and reclaim · live', note: '3D model of the terminal (Blender), cut open (Cutaway on): check-in hall and baggage hall, departure level with security and the lounge, the gates pier with aircraft on stand, the arrivals hall with the reclaim carousels, lifts and escalators, and the roof plant. Values from the BMS, lift and escalator controllers and the terminal cameras.',
  model: 'models/airport-terminal.glb', heat: heatTerm, labels: labelsTerm, cutaway: true, yaw: -0.55, pitch: 0.55, tmax: 40,
  views: { all: { label: 'Terminal', tgt: [36, -2, 3], dist: 112 },
    check: { label: 'Check-in', assets: ['PAX-CK', 'BAG-01', 'LFT-01', 'LFT-02', 'ESC-01', 'ESC-02', 'LFT-05'], tgt: [8, -8, 1], dist: 56 },
    sec: { label: 'Security', assets: ['PAX-SEC', 'IAQ-SH', 'IAQ-DP', 'LFT-06'], tgt: [35, -8, 5], dist: 54 },
    pier: { label: 'Pier', assets: ['PAX-GT', 'TRV-01', 'TRV-02', 'ESC-04', 'LFT-04', 'AHU-G1', 'LGT-AP'], tgt: [74, 0, 4], dist: 72 },
    arr: { label: 'Reclaim', assets: ['BAG-02', 'BAG-03', 'IAQ-AR', 'ESC-03', 'LFT-03', 'SAC-F'], tgt: [22, 7, 1], dist: 58 },
    roof: { label: 'Roof', assets: ['AHU-D1', 'AHU-D2', 'AHU-D3', 'AHU-S1', 'AHU-A1', 'AHU-A2', 'VRF-01', 'VRF-02'], tgt: [24, 0, 11], dist: 68 } },
  tags: { check: 'Check-in and baggage', sec: 'Security', pier: 'Gates pier', arr: 'Reclaim hall', roof: 'Roof AHUs' },
  calls: { all: [['PAX-SEC', 'queue', 'Security queue'], ['AHU-D2', 'vel', 'AHU-D2 vibration'], ['IAQ-SH', 'co2', 'Security hold CO₂'], ['LFT-04', 'door', 'Lift 4 door faults'], ['BAG-02', 'jams', 'Belt 2 jams'], ['IAQ-DP', 'temp', 'Lounge temperature']],
    check: [['PAX-CK', 'pph', 'Check-in passengers'], ['PAX-CK', 'queue', 'Check-in queue'], ['BAG-01', 'bph', 'Bags to the hall'], ['IAQ-CK', 'temp', 'Hall temperature'], ['ESC-01', 'avail', 'ESC-01 availability'], ['LFT-01', 'trips', 'Lift 1 trips']],
    sec: [['PAX-SEC', 'queue', 'Queue time'], ['PAX-SEC', 'pph', 'Screened'], ['PAX-SEC', 'density', 'Density'], ['IAQ-SH', 'co2', 'Hold room CO₂'], ['IAQ-DP', 'temp', 'Lounge'], ['IAQ-DP', 'co2', 'Lounge CO₂']],
    pier: [['PAX-GT', 'pph', 'Pier passengers'], ['LFT-04', 'door', 'Lift 4 door faults'], ['LFT-04', 'avail', 'Lift 4 availability'], ['TRV-01', 'avail', 'Travelator 1'], ['AHU-G1', 'sat', 'Pier supply air'], ['LGT-AP', 'lux', 'Apron lux']],
    arr: [['BAG-02', 'jams', 'Belt 2 jams'], ['BAG-02', 'bph', 'Belt 2 bags'], ['BAG-03', 'bph', 'Belt 3 bags'], ['IAQ-AR', 'temp', 'Hall temperature'], ['ESC-03', 'avail', 'ESC-03'], ['SAC-F', 'afterh', 'ACs after hours']],
    roof: [['AHU-D2', 'vel', 'AHU-D2 vibration'], ['AHU-D2', 'sat', 'AHU-D2 supply air'], ['AHU-D1', 'vfd', 'AHU-D1 fan'], ['AHU-S1', 'fa', 'AHU-S1 fresh air'], ['AHU-A1', 'filter', 'AHU-A1 filter'], ['VRF-02', 'kw', 'VRF-02 kW']] },
  info: { all: ['Terminal building', 'Passengers check in, drop bags onto the collector belt to the baggage hall, ride up to security and the lounge and walk the pier to the stands. Arriving bags come round the reclaim carousels. Seven AHUs on the roof hold the halls; Thermal colours each zone by its air temperature and each AHU by its supply air.',
    [['PAX-SEC', 'queue', 'Security queue'], ['PAX-SEC', 'pph', 'Screened per hour'], ['IAQ-SH', 'co2', 'Security hold CO₂'], ['AHU-D2', 'vel', 'AHU-D2 vibration'], ['LFT-04', 'avail', 'Lift 4 availability'], ['BAG-02', 'jams', 'Belt 2 jams']]] },
  flows: [],
  watch: { all: 'A long security queue with the hold room CO₂ climbing means the AHU is on its minimum fresh air: open more lanes and raise fresh air before the lounge fills.' },
};

/* ================= chiller plant ================= */
const chwBoard = {
  title: '3D twin · central chiller plant · chillers, pumps and cooling towers · live', note: '3D model of the central utility plant (Blender): four 1,200 TR chillers, three secondary chilled water pumps and four cooling tower cells feeding the terminal AHUs. Values from the chiller controllers, the BMS and the vibration sensors.',
  model: 'models/airport-chw.glb', heat: heatChw, labels: labelsChw, flowCol, cutaway: true, yaw: -0.6, pitch: 0.55, tmax: 50,
  spinOn: (a, V) => (a && a.startsWith('CT-') ? V.r(a, 'fan', 70) > 5 : true),
  views: { all: { label: 'Chiller plant', tgt: [18, 4, 2], dist: 76 }, plant: { label: 'Chillers', assets: ['CH-01', 'CH-02', 'CH-03', 'CH-04'] }, pumps: { label: 'CHW pumps', assets: ['CHWP-01', 'CHWP-02', 'CHWP-03'] }, towers: { label: 'Cooling towers', assets: ['CT-01', 'CT-02', 'CT-03', 'CT-04'] } },
  tags: { plant: 'Chillers 4 × 1,200 TR', pumps: 'Secondary pumps', towers: 'Cooling tower cells' },
  calls: { all: [['CH-02', 'kwtr', 'CH-02 kW/TR'], ['CT-02', 'approach', 'CT-02 approach'], ['CH-01', 'chws', 'Chilled water supply'], ['CH-02', 'load', 'CH-02 load'], ['CHWP-01', 'dp', 'Loop ΔP']],
    plant: [['CH-01', 'kwtr', 'CH-01 kW/TR'], ['CH-02', 'kwtr', 'CH-02 kW/TR'], ['CH-03', 'kwtr', 'CH-03 kW/TR'], ['CH-02', 'load', 'CH-02 load'], ['CH-01', 'chws', 'CHW supply'], ['CH-02', 'vel', 'CH-02 vibration']],
    pumps: [['CHWP-01', 'dp', 'Loop ΔP'], ['CHWP-01', 'kw', 'CHWP-01 kW'], ['CHWP-02', 'kw', 'CHWP-02 kW'], ['CHWP-01', 'vel', 'CHWP-01 vibration'], ['CHWP-03', 'vel', 'CHWP-03 (standby)']],
    towers: [['CT-01', 'approach', 'CT-01 approach'], ['CT-02', 'approach', 'CT-02 approach'], ['CT-02', 'fan', 'CT-02 fan'], ['CT-03', 'approach', 'CT-03 approach'], ['CT-02', 'vel', 'CT-02 vibration']] },
  info: { all: ['Central chiller plant', 'Three 1,200 TR chillers run with one on standby. Secondary pumps on VFDs hold the loop ΔP to the seven terminal AHUs, and four tower cells take the condenser heat. Tower fans turn while they run.',
    [['CH-02', 'kwtr', 'CH-02 kW/TR'], ['CH-01', 'kwtr', 'CH-01 kW/TR'], ['CH-01', 'chws', 'CHW supply'], ['CT-02', 'approach', 'CT-02 approach'], ['CT-01', 'approach', 'CT-01 approach'], ['CHWP-01', 'dp', 'Loop ΔP']]] },
  flows: [['Chilled water', 'chw'], ['Condenser water', 'water']],
  watch: { all: 'A chiller drawing more kW per TR while its tower cell approach climbs is fighting a fouled condenser or a weak tower fan: clean the tubes or check the fan before summer peak.' },
};

/* ================= power ================= */
const power = {
  title: '3D twin · terminal power · 33 kV incomer, PCC, bus ducts, DG sets and UPS · live', note: '3D model of the electrical plant (Blender): 33 kV yard and transformers, the main LT PCC, three bus ducts to their loads, three 2,000 kVA DG sets and four UPS rooms. Values from the incomer meter, bus duct joint sensors, DG controllers and UPS monitoring.',
  model: 'models/airport-power.glb', heat: heatPower, labels: labelsPower, flowCol, cutaway: true, yaw: -0.55, pitch: 0.55, tmax: 100,
  views: { all: { label: 'Power', tgt: [18, -2, 2], dist: 92 }, grid: { label: 'Incomer and PCC', assets: ['PCC-01'] }, bd: { label: 'Bus ducts', assets: ['BD-01', 'BD-02', 'BD-03'] }, dg: { label: 'DG sets', assets: ['DG-01', 'DG-02', 'DG-03'] }, ups: { label: 'UPS rooms', assets: ['UPS-01', 'UPS-02', 'UPS-03', 'UPS-04'] } },
  tags: { grid: '33 kV incomer and PCC', bd: 'Bus ducts to HVAC, baggage, rising main', dg: 'DG house', ups: 'UPS rooms' },
  calls: { all: [['BD-02', 'ty', 'BD-02 Y joint'], ['BD-02', 'tr', 'BD-02 R joint'], ['UPS-03', 'backup', 'UPS-03 backup'], ['PCC-01', 'load', 'Terminal load'], ['PCC-01', 'pf', 'Power factor']],
    grid: [['PCC-01', 'load', 'Load'], ['PCC-01', 'pf', 'Power factor']],
    bd: [['BD-01', 'ty', 'BD-01 hottest'], ['BD-02', 'ty', 'BD-02 Y'], ['BD-02', 'tr', 'BD-02 R'], ['BD-02', 'amps', 'BD-02 current'], ['BD-03', 'ty', 'BD-03 Y']],
    dg: [['DG-01', 'fuel', 'DG-01 fuel'], ['DG-02', 'batt', 'DG-02 battery'], ['DG-03', 'coolant', 'DG-03 coolant'], ['DG-01', 'hrs', 'Days since run']],
    ups: [['UPS-01', 'backup', 'UPS-01 backup'], ['UPS-03', 'backup', 'UPS-03 backup'], ['UPS-03', 'btemp', 'UPS-03 battery room'], ['UPS-02', 'load', 'UPS-02 load'], ['UPS-04', 'load', 'UPS-04 load']] },
  info: { all: ['Terminal power', 'The 33 kV incomer feeds two transformers and the main LT PCC. Bus ducts run to the HVAC plant room, the baggage handling system and the terminal rising main; three DG sets and four UPS systems carry the critical loads. Thermal colours the bus ducts by their hottest joint and the batteries by room temperature.',
    [['PCC-01', 'load', 'Terminal load'], ['PCC-01', 'pf', 'Power factor'], ['BD-02', 'ty', 'BD-02 Y joint'], ['UPS-03', 'backup', 'UPS-03 backup'], ['UPS-03', 'btemp', 'UPS-03 battery room'], ['DG-01', 'fuel', 'DG-01 fuel']]] },
  flows: [['Power', 'power']],
  watch: { all: 'One phase joint running far hotter than the other two at the same current is a loose joint: it only gets worse. A UPS backup time falling with a warm battery room means the batteries are ageing faster.' },
};

/* ================= water and fire ================= */
const water = {
  title: '3D twin · water and fire · raw water, RO plant, overhead tank and fire pumps · live', note: '3D model of the water and fire systems (Blender): the underground raw water tank, the treatment and RO plant, the overhead domestic tank, the fire water tank and pump house and the hydrant ring main round the terminal. Values from the level transmitters, water analysers and the fire pump controller.',
  model: 'models/airport-water.glb', labels: labelsWater, flowCol, cutaway: true, yaw: -0.55, pitch: 0.6, tmax: 100,
  views: { all: { label: 'Water and fire', tgt: [28, 12, 2], dist: 98 }, ugt: { label: 'Raw water', assets: ['UGT-01'] }, wtp: { label: 'RO plant', assets: ['WTP-01'] }, oht: { label: 'Overhead tank', assets: ['OHT-01'] }, fp: { label: 'Fire pumps', assets: ['FP-01', 'FAP-01'], tgt: [8, 22, 1], dist: 40 } },
  tags: { ugt: 'Raw water tank', wtp: 'Water treatment and RO', oht: 'Overhead tank', fp: 'Fire pump house' },
  calls: { all: [['FP-01', 'jockey', 'Jockey starts'], ['FP-01', 'hdr', 'Ring main pressure'], ['WTP-01', 'cl', 'Free chlorine'], ['UGT-01', 'level', 'Raw water level'], ['OHT-01', 'level', 'Overhead tank']],
    ugt: [['UGT-01', 'level', 'Level'], ['UGT-01', 'flow', 'Flow out']], wtp: [['WTP-01', 'cl', 'Free chlorine'], ['WTP-01', 'tds', 'TDS'], ['WTP-01', 'ph', 'pH'], ['WTP-01', 'turb', 'Turbidity']],
    oht: [['OHT-01', 'level', 'Level'], ['OHT-01', 'flow', 'Draw']], fp: [['FP-01', 'jockey', 'Jockey starts'], ['FP-01', 'hdr', 'Ring main'], ['FP-01', 'fuel', 'Diesel pump fuel'], ['FP-01', 'tank', 'Fire water tank'], ['FAP-01', 'faults', 'Alarm faults']] },
  info: { all: ['Water and fire', 'Raw water is pumped from the underground tank through filters and RO, dosed with chlorine and lifted to the overhead tank. The fire pump house holds the main and diesel pumps and the jockey pump that keeps the hydrant ring pressurised. Fire lines and the ring main are red.',
    [['FP-01', 'jockey', 'Jockey starts'], ['FP-01', 'hdr', 'Ring main'], ['FP-01', 'tank', 'Fire water tank'], ['WTP-01', 'cl', 'Free chlorine'], ['UGT-01', 'level', 'Raw water'], ['OHT-01', 'level', 'Overhead tank']]] },
  flows: [['Water', 'water']],
  watch: { all: 'A jockey pump starting far more often than normal with the fire water tank dropping is a leak on the hydrant ring: walk the ring before the main pump is needed.' },
};

export default gltfBoards({ 'twin-air-terminal': term, 'twin-air-chw': chwBoard, 'twin-air-power': power, 'twin-air-water': water });
