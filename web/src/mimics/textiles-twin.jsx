/* Polyester and cotton yarn complex: seven 3D twins, real models made in Blender (web/scripts/blender/textiles.py, one GLB
   per area) and drawn with three.js (twin-gltf.jsx).
     twin-tex-cp        CP line: PTA and MEG to melt and chips
     twin-tex-spin      melt spinning tower: POY 1, POY 2 and FDY 1
     twin-tex-dty       DTY hall: five texturising machines and the package inspection conveyor
     twin-tex-cotton    cotton mill: blow room to autoconer, with the humidification plants
     twin-tex-iy        industrial yarn line, twisting, ATY and the lab
     twin-tex-util      compressors, chillers and towers, 66 kV incomer, ETP and ZLD
     twin-tex-dispatch  packing, godown and loading bays
   Cutaway is on by default: it opens the halls, the reactors (agitators and melt), the finisher discs, the HTM heater,
   the spin beams and the DTY heaters. */
import { gltfBoards } from './twin-gltf.jsx';

const r = (a, t, d) => V => V.r(a, t, d);
const flowCol = { pellet: '#e7e2d0', chem: '#d08f3a', melt: '#e0a040', oil: '#b5523b', gas: '#8fb3d9', chips: '#d9d2b8', product: '#c4a072', air: '#a9cbe8', water: '#3f93d6' };

/* ================= CP line ================= */
const heatCP = {
  paste: () => 70, est: r('ES-101', 'temp', 258), pp: r('PP-102', 'temp', 273), fin: V => V.r('FN-103', 'melt_temp', 284) - 10, fin_melt: r('FN-103', 'melt_temp', 284),
  htm_box: () => 160, htm_coil: r('HTM-105', 'supply_temp', 318), flame: () => 900, filter: r('MP-106', 'melt_temp', 287),
};
const labelsCP = [[[-22, -8, 19.8], 'PTA silo', null, 1], [[-22, 6, 10.4], 'MEG tank', null, 1], [[-12, 0, 6.2], 'Paste mixer', null, 1], [[-1, 0, 17.2], 'Esterifier', 'ES-101'],
  [[-1, 0, 11.2], 'Agitator', 'ES-101', 1, 1], [[4, -4, 24], 'Column', 'ES-101', 1], [[9, 0, 14.2], 'Prepolymeriser', 'PP-102'], [[16, 0, 5.4], 'Finisher', 'FN-103'], [[16, -0.6, 3.4], 'Discs', 'FN-103', 1, 1],
  [[4, 9.5, 15.6], 'Ejectors', 'VJ-104', 1], [[-12, 11, 7.0], 'HTM heater', 'HTM-105'], [[29, 0, 4.2], 'Melt pumps and filters', 'MP-106'], [[47, 0, 15.6], 'Spinning manifold', 'MP-106', 1], [[44, 9, 13.4], 'Chip silo', 'CH-107']];

/* ================= melt spinning tower ================= */
const SL = [['SB-201', 'QA-201', 'WB-201A', -8, 'POY 1'], ['SB-202', null, 'WB-202A', 0, 'POY 2'], ['SB-211', null, 'WB-211A', 8, 'FDY 1']];
const heatSpin = { beam: (V, a) => V.r(a, 'beam_temp', 290), melt_b: (V, a) => V.r(a, 'beam_temp', 290), godet: r('GD-211', 'gr2_temp', 128) };
const labelsSpin = [...SL.flatMap(([sb, qa, wb, y, nm]) => [[[12, y, 17.2], `${nm} spin beam`, sb], [[-2.4, y, 9.0], 'Quench', qa || sb, 1], [[24, y, 2.8], `${nm} winders`, wb, 1]]),
  [[12, 8.4, 7.6], 'FDY godets', 'GD-211', 1], [[3, -10.2, 12.9], 'Spinneret camera', 'SPV-01', 1], [[3, -2.2, 12.9], 'Spinneret camera', 'SPV-01', 1], [[12, -8, 15.2], 'Spin packs', 'SB-201', 1, 1]];

/* ================= DTY hall ================= */
const DTY = ['DTY-01', 'DTY-02', 'DTY-03', 'DTY-04', 'DTY-05'].map((id, k) => [id, k * 7]);
const labelsDTY = [...DTY.flatMap(([id, x]) => [[[x, 18.8, 2.9], id, id], [[x - 1.6, 9, 3.9], 'Primary heater', id, 1, 1], [[x - 3.4, 2, 2.4], 'POY creel', id, 1]]), [[24, -5, 3.2], 'Package camera', 'PIS-01']];

/* ================= cotton mill ================= */
const labelsCotton = [[[5, -8, 3.2], 'Bale plucker', 'BR-01'], [[8, -2, 3.2], 'Cleaners', 'BR-01', 1], [[8, 3.4, 3.8], 'Contamination sorter', 'BRV-01'], [[19, -1.5, 2.6], 'Cards', 'CD-01'],
  [[28, -6, 2.4], 'Draw frames', 'DF-01'], [[30, 3.8, 2.4], 'Combers', 'CB-01'], [[37, -5.5, 3.0], 'Simplex', 'SX-01'], [[48, 0, 2.6], 'Ring frames 1–12', 'RF-01'], [[60, 0, 2.6], 'Ring frames 13–24', 'RF-02'],
  [[77, 0, 2.8], 'Autoconers', 'AW-01'], [[10, 12.8, 4.2], 'Humidification · blow room', 'HP-02', 1], [[32, 12.8, 4.2], 'Humidification · prep', 'HP-03', 1], [[54, 12.8, 4.2], 'Humidification · ring', 'HP-01', 1]];

/* ================= industrial yarn ================= */
const labelsIY = [[[-2, -5, 9.4], 'SSP chip silo', 'IY-01', 1], [[7, -5, 10.6], 'IY spin beam', 'IY-01'], [[7, -6.6, 4.2], 'Hot draw rolls', 'IY-01', 1], [[24, -4, 2.6], 'Twisting and cabling', 'TW-01'],
  [[24, 5, 3.8], 'ATY', 'ATY-01'], [[6, 6, 4.4], 'Textile lab', 'LAB-01']];

/* ================= utilities ================= */
const labelsUtil = [[[-2, -4, 3.8], 'CMP-01', 'CMP-01'], [[5, -4, 3.8], 'CMP-02', 'CMP-02'], [[11.8, -4, 5.0], 'Dryers', 'DRY-01', 1], [[21.5, -4, 3.4], 'Chillers 3 × 1,200 TR', 'CHL-01'],
  [[30.4, 6, 7.0], 'Cooling towers', 'CHL-01', 1], [[44.5, -8, 5.6], '66 kV transformers', 'TR-01'], [[44.5, -1.5, 3.0], 'Switchgear', 'TR-01', 1], [[5, 6, 10.6], 'Evaporator', 'ZLD-01'], [[-4, 8, 3.0], 'RO plant', 'ZLD-01', 1]];

/* ================= dispatch ================= */
const labelsDispatch = [[[6, -6, 2.4], 'Packing line', 'PK-01'], [[20, -6, 3.6], 'Palletiser', 'PK-01', 1], [[12.5, 5.6, 5.2], 'Godown racks', null], [[32, 13, 8.0], 'Godown camera', 'WHC-01', 1],
  [[41, -1, 4.2], 'Loading bays', 'DSP-01']];

const boardCP = {
  title: '3D twin · CP line · PTA and MEG to melt and chips · live', note: '3D model of the continuous polymerisation line: PTA silo and MEG tank, paste mixer, esterifier with its column, prepolymeriser and the disc ring finisher under vacuum, HTM heaters, melt booster pumps and filters to the spinning manifold, and the chip line. Cutaway opens the vessels: the agitators, the melt and the finisher discs turning, and the HTM heater coil (Blender model).',
  model: 'models/textiles-cp.glb', flowCol, cutaway: true, yaw: -0.55, pitch: 0.4, tmax: 600, heat: heatCP, labels: labelsCP,
  plumes: [[[-16, 13, 22.6], 2, 1.4]], spinOn: (a, V) => (a === 'FN-103' ? V.r('FN-103', 'torque', 60) > 5 : true),
  views: { all: { label: 'CP line', tgt: [10, 0, 6], dist: 84 }, 'ES-101': { label: 'Esterifier', assets: ['ES-101'], distK: 0.9 }, 'PP-102': { label: 'Prepoly', assets: ['PP-102'], distK: 1.6 }, 'FN-103': { label: 'Finisher', assets: ['FN-103', 'VJ-104'], distK: 1.1 }, 'HTM-105': { label: 'HTM', assets: ['HTM-105'], distK: 1.2 }, melt: { label: 'Melt', assets: ['MP-106', 'CH-107'], distK: 1.0 } },
  tags: { 'ES-101': 'Esterification', 'FN-103': 'Finisher', 'MP-106': 'Melt pumps and filters', 'CH-107': 'Chip line' },
  calls: { all: [['ES-101', 'temp', 'Esterifier'], ['PP-102', 'vacuum', 'Prepoly vacuum'], ['FN-103', 'iv', 'Melt IV'], ['FN-103', 'vacuum', 'Finisher vacuum'], ['HTM-105', 'supply_temp', 'HTM supply'], ['MP-106', 'filter_dp', 'Filter Δp']],
    'ES-101': [['ES-101', 'temp', 'Temperature'], ['ES-101', 'pressure', 'Pressure'], ['ES-101', 'level', 'Level'], ['ES-101', 'mole_ratio', 'Mole ratio']],
    'PP-102': [['PP-102', 'temp', 'Temperature'], ['PP-102', 'vacuum', 'Vacuum'], ['PP-102', 'level', 'Level']],
    'FN-103': [['FN-103', 'vacuum', 'Vacuum'], ['FN-103', 'melt_temp', 'Melt'], ['FN-103', 'torque', 'Torque'], ['FN-103', 'iv', 'IV'], ['VJ-104', 'suction', 'Ejector suction'], ['VJ-104', 'seal_temp', 'Seal water']],
    'HTM-105': [['HTM-105', 'supply_temp', 'Supply'], ['HTM-105', 'return_temp', 'Return'], ['HTM-105', 'gas_flow', 'Gas'], ['HTM-105', 'stack_temp', 'Stack']],
    melt: [['MP-106', 'discharge_pressure', 'Melt pressure'], ['MP-106', 'filter_dp', 'Filter Δp'], ['MP-106', 'melt_temp', 'Melt'], ['MP-106', 'vibration', 'Pump vibration'], ['CH-107', 'throughput', 'Chips'], ['CH-107', 'chip_moisture', 'Chip moisture']] },
  info: { all: ['CP line', 'PTA and MEG are mixed to a paste and esterified; the prepolymeriser and the disc ring finisher build the chain under vacuum to IV 0.64; booster pumps push melt through the filters to the spin beams, and the rest is cut to chips.',
    [['ES-101', 'temp', 'Esterifier'], ['FN-103', 'iv', 'Melt IV'], ['FN-103', 'vacuum', 'Finisher vacuum'], ['HTM-105', 'supply_temp', 'HTM supply'], ['MP-106', 'discharge_pressure', 'Melt pressure'], ['CH-107', 'throughput', 'Chips']]] },
  flows: [['PTA', 'pellet'], ['MEG and paste', 'chem'], ['Melt', 'melt'], ['HTM oil', 'oil'], ['Vacuum', 'gas']],
  watch: { all: 'Finisher vacuum drifting up with torque falling means IV will drop on every spin beam: check the ejector motive steam and the seal water before the grade goes off.' },
};

/* spinning */
const sbCalls = (sb, wb) => [[sb, 'beam_temp', 'Beam'], [sb, 'pack_pressure', 'Pack pressure'], [sb, 'pack_life', 'Pack life'], [sb, 'break_rate', 'Breaks'], [wb, 'speed', 'Winder speed'], [wb, 'spindle_vibration', 'Chuck vibration']];
const boardSpin = {
  title: '3D twin · melt spinning · POY lines 1 and 2 and FDY line 1 · live', note: '3D model of the spinning tower: melt manifold and spin beams on the top floor, quench cabinets, interfloor tubes, the FDY godets and the take-up winders on the ground floor. Built in Blender; threadlines run from the spinnerets to the winders. Cutaway opens the floors, roof and spin beams.',
  model: 'models/textiles-spin.glb', flowCol, cutaway: true, yaw: -0.5, pitch: 0.35, tmax: 400, heat: heatSpin, labels: labelsSpin,
  views: { all: { label: 'Spinning', tgt: [12, 0, 7], dist: 66 }, poy1: { label: 'POY 1', assets: ['SB-201', 'QA-201', 'WB-201A'], distK: 0.9 }, poy2: { label: 'POY 2', assets: ['SB-202', 'WB-202A'], distK: 0.9 }, fdy: { label: 'FDY 1', assets: ['SB-211', 'GD-211', 'WB-211A'], distK: 0.9 }, wind: { label: 'Winders', assets: ['WB-201A', 'WB-202A', 'WB-211A'], distK: 0.8 }, 'SPV-01': { label: 'Cameras', assets: ['SPV-01'], distK: 1.6 } },
  tags: { 'SB-201': 'POY 1 spin beam', 'SB-202': 'POY 2 spin beam', 'SB-211': 'FDY 1 spin beam', 'QA-201': 'Quench POY 1', 'GD-211': 'FDY godets', 'WB-202A': 'Winders POY 2' },
  calls: { all: [['SB-201', 'break_rate', 'POY 1 breaks'], ['QA-201', 'velocity', 'Quench air'], ['SB-201', 'pack_life', 'POY 1 pack life'], ['WB-202A', 'spindle_vibration', 'WB-202A chuck'], ['GD-211', 'gr2_temp', 'FDY godet 2'], ['SPV-01', 'drips', 'Drips']],
    poy1: [...sbCalls('SB-201', 'WB-201A'), ['QA-201', 'velocity', 'Quench air'], ['QA-201', 'filter_dp', 'Quench filter']], poy2: sbCalls('SB-202', 'WB-202A'),
    fdy: [...sbCalls('SB-211', 'WB-211A'), ['GD-211', 'gr1_temp', 'Godet 1'], ['GD-211', 'gr2_temp', 'Godet 2'], ['GD-211', 'opu', 'Oil pick-up']],
    wind: [['WB-201A', 'speed', 'WB-201A speed'], ['WB-201A', 'full_doff', 'WB-201A full doff'], ['WB-202A', 'spindle_vibration', 'WB-202A chuck'], ['WB-202A', 'bearing_temp', 'WB-202A bearing'], ['WB-211A', 'speed', 'WB-211A speed'], ['WB-211A', 'full_doff', 'WB-211A full doff']],
    'SPV-01': [['SPV-01', 'drips', 'Drips'], ['SPV-01', 'wipes_done', 'Wipes done'], ['SPV-01', 'line_breaks', 'Line breaks']] },
  info: { all: ['Melt spinning', 'Melt from the CP line is metered into each spin pack; filaments are cooled in the quench cabinets, oiled and wound at 3,000–4,500 m/min as POY, or drawn on heated godets as FDY.',
    [['SB-201', 'throughput', 'POY 1 output'], ['SB-202', 'throughput', 'POY 2 output'], ['SB-211', 'throughput', 'FDY 1 output'], ['SB-201', 'break_rate', 'POY 1 breaks'], ['QA-201', 'velocity', 'Quench air'], ['WB-202A', 'spindle_vibration', 'WB-202A chuck']]] },
  flows: [['Melt', 'melt']],
  watch: { all: 'Breaks rising on one line with quench air velocity falling is a choked quench filter and old packs: change the filter and the packs past 40 days.' },
};

const dtyCalls = id => [[id, 'speed', 'Speed'], [id, 'heater_temp', 'Primary heater'], [id, 'dy_ratio', 'D/Y ratio'], [id, 't2', 'T2 tension'], [id, 'breaks', 'Breaks'], [id, 'efficiency', 'Efficiency']];
const boardDTY = {
  title: '3D twin · DTY hall · five texturising machines and package inspection · live', note: '3D model of DTY hall 1: five draw-texturising machines with their POY creels, primary heaters and take-up packages, and the package inspection conveyor to packing. Built in Blender; cutaway opens the hall and the primary heaters at their live temperature.',
  model: 'models/textiles-dty.glb', flowCol, cutaway: true, yaw: -0.6, pitch: 0.5, tmax: 400, heat: { heater: (V, a) => V.r(a, 'heater_temp', 205) }, labels: labelsDTY,
  views: { all: { label: 'DTY hall', tgt: [14, 5, 1], dist: 62 }, ...Object.fromEntries(DTY.map(([id]) => [id, { label: id, assets: [id], distK: 0.9 }])), 'PIS-01': { label: 'Inspection', assets: ['PIS-01'], distK: 0.8 } },
  tags: { 'DTY-01': 'DTY 1 · 150/48', 'DTY-03': 'DTY 3 · 75/36', 'DTY-04': 'DTY 4 · 150/48', 'DTY-05': 'DTY 5 · dope-dyed', 'PIS-01': 'Package inspection' },
  calls: { all: [['DTY-04', 'heater_temp', 'DTY-04 heater'], ['DTY-04', 't2', 'DTY-04 T2'], ['DTY-02', 'efficiency', 'DTY-02 efficiency'], ['DTY-05', 'breaks', 'DTY-05 breaks'], ['PIS-01', 'a_grade', 'A grade'], ['PIS-01', 'reject_rate', 'Rejects']],
    ...Object.fromEntries(DTY.map(([id]) => [id, dtyCalls(id)])), 'PIS-01': [['PIS-01', 'inspected', 'Inspected'], ['PIS-01', 'a_grade', 'A grade'], ['PIS-01', 'reject_rate', 'Rejects'], ['PIS-01', 'broken_fil', 'Broken filaments'], ['PIS-01', 'conf', 'Confidence']] },
  info: { all: ['DTY hall 1', 'POY from the creels is drawn and false-twisted over the primary heaters and wound as textured yarn; every package passes the camera station for broken filaments and shade before packing.',
    [['DTY-01', 'speed', 'DTY-01 speed'], ['DTY-02', 'efficiency', 'DTY-02 efficiency'], ['DTY-03', 'breaks', 'DTY-03 breaks'], ['DTY-04', 'heater_temp', 'DTY-04 heater'], ['DTY-05', 'efficiency', 'DTY-05 efficiency'], ['PIS-01', 'a_grade', 'A grade']]] },
  flows: [['Packages to packing', 'product']],
  watch: { all: 'A primary heater zone running hot makes yarn that dyes darker: hold the lot and check the zone sensor before it mixes with good packages.' },
};

const boardCotton = {
  title: '3D twin · cotton mill · blow room to autoconer · live', note: '3D model of the spinning mill as one process: bale plucker and cleaning line with the contamination sorter, cards, draw frames, combers, simplex, the 24 ring frames (12 drawn) and the autoconers, with the three humidification plants and their ducts. Built in Blender; cutaway opens the shed.',
  model: 'models/textiles-cotton.glb', flowCol, cutaway: true, yaw: -0.5, pitch: 0.5, tmax: 100, heat: {}, labels: labelsCotton,
  views: { all: { label: 'Cotton mill', tgt: [42, 0, 1], dist: 82 }, prep: { label: 'Blow room', assets: ['BR-01', 'BRV-01', 'CD-01'], distK: 0.9 }, df: { label: 'Draw–simplex', assets: ['DF-01', 'CB-01', 'SX-01'], distK: 0.9 }, ring: { label: 'Ring', assets: ['RF-01', 'RF-02'], distK: 0.8 }, 'AW-01': { label: 'Winding', assets: ['AW-01'], distK: 1.0 }, hum: { label: 'Humidity', assets: ['HP-01', 'HP-02', 'HP-03'], distK: 0.8 } },
  tags: { 'BR-01': 'Blow room', 'CD-01': 'Cards', 'CB-01': 'Combers', 'SX-01': 'Simplex', 'RF-01': 'Ring frames 1–12', 'RF-02': 'Ring frames 13–24', 'AW-01': 'Autoconers', 'HP-01': 'Humidification · ring' },
  calls: { all: [['RF-02', 'end_breaks', 'RF 13–24 end breaks'], ['HP-01', 'rh', 'Ring shed RH'], ['BRV-01', 'contaminants', 'Contaminants'], ['CD-01', 'neps', 'Card neps'], ['CB-01', 'noil', 'Noil'], ['AW-01', 'clearer_cuts', 'Clearer cuts']],
    prep: [['BR-01', 'production', 'Blow room'], ['BR-01', 'waste', 'Waste'], ['BRV-01', 'contaminants', 'Contaminants'], ['BRV-01', 'eject_eff', 'Ejection'], ['CD-01', 'sliver_cv', 'Sliver CV'], ['CD-01', 'neps', 'Neps']],
    df: [['DF-01', 'sliver_u', 'Sliver U'], ['DF-01', 'delivery_speed', 'Delivery'], ['CB-01', 'noil', 'Noil'], ['CB-01', 'lap_breaks', 'Lap breaks'], ['SX-01', 'roving_breaks', 'Roving breaks'], ['SX-01', 'efficiency', 'Simplex efficiency']],
    ring: [['RF-01', 'end_breaks', 'RF 1–12 end breaks'], ['RF-01', 'spindle_speed', 'RF 1–12 spindles'], ['RF-02', 'end_breaks', 'RF 13–24 end breaks'], ['RF-02', 'spindle_speed', 'RF 13–24 spindles'], ['RF-02', 'ukg', 'RF 13–24 UKG'], ['HP-01', 'rh', 'Shed RH']],
    'AW-01': [['AW-01', 'clearer_cuts', 'Clearer cuts'], ['AW-01', 'splice_eff', 'Splice'], ['AW-01', 'efficiency', 'Efficiency']],
    hum: [['HP-01', 'rh', 'Ring RH'], ['HP-01', 'pump_pressure', 'Ring spray pump'], ['HP-02', 'rh', 'Blow room RH'], ['HP-03', 'rh', 'Prep RH'], ['HP-01', 'fan_power', 'Ring fans'], ['HP-03', 'temp', 'Prep temperature']] },
  info: { all: ['Cotton mill', 'Bales are opened, cleaned and sorted for contamination, carded, drawn, combed and drawn to roving, spun to Ne 40 on the ring frames and wound to cones; the humidification plants hold each shed at 48–58 % RH.',
    [['BR-01', 'production', 'Blow room'], ['CD-01', 'production', 'Cards'], ['CB-01', 'production', 'Combers'], ['RF-01', 'production', 'RF 1–12'], ['RF-02', 'production', 'RF 13–24'], ['AW-01', 'efficiency', 'Autoconers']]] },
  flows: [['Fibre transport and humid air', 'air']],
  watch: { all: 'End breaks rising on the ring frames with shed humidity below 48 % is the humidification plant: fix the weak spray pump before changing travellers.' },
};

const boardIY = {
  title: '3D twin · industrial yarn, twisting, ATY and lab · live', note: '3D model of the technical yarn block: the high-tenacity spin-draw line with SSP chip silo, spin beam, quench and hot draw rolls, the twisting and cabling machines, the air-jet texturising machine and the textile lab (Blender model).',
  model: 'models/textiles-iy.glb', flowCol, cutaway: true, yaw: -0.5, pitch: 0.45, tmax: 500, heat: { iy_beam: V => V.r('IY-01', 'hot_roll_temp', 226) + 60, hot_roll: r('IY-01', 'hot_roll_temp', 226) }, labels: labelsIY,
  views: { all: { label: 'Technical', tgt: [15, 0, 2], dist: 56 }, 'IY-01': { label: 'IY line', assets: ['IY-01'], distK: 1.0 }, 'TW-01': { label: 'Twisting', assets: ['TW-01'], distK: 1.2 }, 'ATY-01': { label: 'ATY', assets: ['ATY-01'], distK: 1.2 }, 'LAB-01': { label: 'Lab', assets: ['LAB-01'], distK: 1.6 } },
  tags: { 'IY-01': 'Industrial yarn line', 'TW-01': 'Twisting and cabling', 'ATY-01': 'Air-jet texturising', 'LAB-01': 'Textile lab' },
  calls: { all: [['IY-01', 'tenacity', 'Tenacity'], ['IY-01', 'hot_roll_temp', 'Hot rolls'], ['IY-01', 'chip_iv', 'Chip IV'], ['TW-01', 'twist', 'Twist'], ['ATY-01', 'air_flow', 'ATY air'], ['LAB-01', 'uster', 'Uster']],
    'IY-01': [['IY-01', 'tenacity', 'Tenacity'], ['IY-01', 'draw_ratio', 'Draw ratio'], ['IY-01', 'hot_roll_temp', 'Hot rolls'], ['IY-01', 'chip_iv', 'Chip IV'], ['IY-01', 'break_rate', 'Breaks']],
    'TW-01': [['TW-01', 'twist', 'Twist'], ['TW-01', 'spindle_speed', 'Spindles'], ['TW-01', 'efficiency', 'Efficiency']],
    'ATY-01': [['ATY-01', 'air_pressure', 'Air pressure'], ['ATY-01', 'air_flow', 'Air flow'], ['ATY-01', 'overfeed', 'Overfeed'], ['ATY-01', 'breaks', 'Breaks'], ['ATY-01', 'efficiency', 'Efficiency']],
    'LAB-01': [['LAB-01', 'denier', 'Denier'], ['LAB-01', 'tenacity', 'Tenacity'], ['LAB-01', 'elongation', 'Elongation'], ['LAB-01', 'uster', 'Uster'], ['LAB-01', 'opu', 'Oil pick-up'], ['LAB-01', 'dye_uptake', 'Dye uptake']] },
  info: { all: ['Technical yarn block', 'High-IV chips are spun and hot-drawn to high-tenacity yarn, twisted and cabled for tyre cord and belting; the ATY machine makes air-textured yarn and the lab tests every lot of the complex.',
    [['IY-01', 'tenacity', 'Tenacity'], ['IY-01', 'break_rate', 'IY breaks'], ['TW-01', 'efficiency', 'Twisting'], ['ATY-01', 'efficiency', 'ATY'], ['ATY-01', 'air_flow', 'ATY air'], ['LAB-01', 'denier', 'Denier']]] },
  flows: [['Compressed air', 'air']],
  watch: { all: 'ATY air flow rising at the same production is jet wear or a leak: it shows up as higher specific energy on the compressors.' },
};

const boardUtil = {
  title: '3D twin · utilities · air, chilled water, power and ZLD · live', note: '3D model of the utility block: two centrifugal compressors with dryers and the header, the 3 × 1,200 TR chiller plant with cooling towers, the 66 kV incomer and transformers, and the ETP with RO and evaporator (Blender model).',
  model: 'models/textiles-util.glb', flowCol, cutaway: true, yaw: -0.5, pitch: 0.5, tmax: 120, labels: labelsUtil,
  heat: { comp: () => 85, chw: r('CHL-01', 'chw_supply', 7), cwr: () => 36, ct: () => 32, xfmr: () => 58, mee: () => 90 },
  plumes: [[26, 6, 6.6], [30.4, 6, 6.6], [34.8, 6, 6.6]].map(p => [p, 3, 2.2]), spinOn: (a, V) => (a === 'CHL-01' ? V.r('CHL-01', 'load', 70) > 5 : true),
  views: { all: { label: 'Utilities', tgt: [20, -1, 1], dist: 72 }, air: { label: 'Air', assets: ['CMP-01', 'CMP-02', 'DRY-01'], distK: 1.0 }, 'CHL-01': { label: 'Chillers', assets: ['CHL-01'], distK: 0.9 }, 'TR-01': { label: 'Power', assets: ['TR-01'], distK: 1.1 }, 'ZLD-01': { label: 'ZLD', assets: ['ZLD-01'], distK: 1.1 } },
  tags: { 'CMP-01': 'Compressor 1', 'CMP-02': 'Compressor 2', 'CHL-01': 'Chiller plant', 'TR-01': '66 kV incomer', 'ZLD-01': 'ETP and ZLD' },
  calls: { all: [['CMP-01', 'specific_energy', 'CMP-01 kWh/Nm³'], ['CMP-02', 'specific_energy', 'CMP-02 kWh/Nm³'], ['DRY-01', 'header_pressure', 'Header'], ['CHL-01', 'kw_tr', 'kW/TR'], ['TR-01', 'md', 'Max demand'], ['ZLD-01', 'ro_recovery', 'RO recovery']],
    air: [['CMP-01', 'specific_energy', 'CMP-01 kWh/Nm³'], ['CMP-01', 'vibration', 'CMP-01 vibration'], ['CMP-02', 'specific_energy', 'CMP-02 kWh/Nm³'], ['CMP-02', 'flow', 'CMP-02 flow'], ['DRY-01', 'dew_point', 'Dew point'], ['DRY-01', 'header_pressure', 'Header']],
    'CHL-01': [['CHL-01', 'kw_tr', 'kW/TR'], ['CHL-01', 'chw_supply', 'Supply'], ['CHL-01', 'load', 'Load'], ['CHL-01', 'ct_approach', 'Tower approach']],
    'TR-01': [['TR-01', 'load', 'Load'], ['TR-01', 'pf', 'Power factor'], ['TR-01', 'md', 'Max demand'], ['TR-01', 'thd', 'THD']],
    'ZLD-01': [['ZLD-01', 'ro_recovery', 'RO recovery'], ['ZLD-01', 'mee_feed', 'Evaporator feed'], ['ZLD-01', 'permeate_tds', 'Permeate TDS'], ['ZLD-01', 'power', 'Power']] },
  info: { all: ['Utilities', 'Air for the texturising and spinning, chilled water for quench air and humidification, 66 kV power for the complex and zero liquid discharge for the effluent.',
    [['CMP-01', 'power', 'CMP-01 power'], ['CMP-02', 'power', 'CMP-02 power'], ['CHL-01', 'power', 'Chiller power'], ['TR-01', 'load', 'Complex load'], ['TR-01', 'pf', 'Power factor'], ['ZLD-01', 'ro_recovery', 'RO recovery']]] },
  flows: [['Compressed air', 'air'], ['Cooling water', 'water']],
  watch: { all: 'One compressor using 20 % more power per Nm³ than its twin is a fouled intercooler: clean it and fix the ATY hall leaks.' },
};

const boardDispatch = {
  title: '3D twin · packing, godown and loading bays · live', note: '3D model of the auto packing and palletising line, the godown racks with the safety cameras and the six loading bays (Blender model).',
  model: 'models/textiles-dispatch.glb', flowCol, cutaway: true, yaw: -0.5, pitch: 0.5, tmax: 60, heat: {}, labels: labelsDispatch,
  views: { all: { label: 'Dispatch', tgt: [20, 2, 1], dist: 62 }, 'PK-01': { label: 'Packing', assets: ['PK-01'], distK: 1.0 }, 'WHC-01': { label: 'Godown', assets: ['WHC-01'], distK: 0.9 }, 'DSP-01': { label: 'Bays', assets: ['DSP-01'], distK: 1.0 } },
  tags: { 'PK-01': 'Packing and palletising', 'WHC-01': 'Godown cameras', 'DSP-01': 'Loading bays 1–6' },
  calls: { all: [['PK-01', 'cartons', 'Cartons'], ['PK-01', 'label_mismatch', 'Label mismatch'], ['WHC-01', 'fork_prox', 'Forklift near miss'], ['WHC-01', 'fallen_cone', 'Fallen cones'], ['DSP-01', 'turnaround', 'Truck turnaround'], ['DSP-01', 'otif', 'OTIF']],
    'PK-01': [['PK-01', 'cartons', 'Cartons'], ['PK-01', 'label_mismatch', 'Label mismatch'], ['PK-01', 'efficiency', 'Efficiency']],
    'WHC-01': [['WHC-01', 'smoke_score', 'Smoke'], ['WHC-01', 'fork_prox', 'Forklift near miss'], ['WHC-01', 'ppe_viol', 'PPE'], ['WHC-01', 'fallen_cone', 'Fallen cones']],
    'DSP-01': [['DSP-01', 'trucks', 'Trucks'], ['DSP-01', 'turnaround', 'Turnaround'], ['DSP-01', 'count_var', 'Count variance'], ['DSP-01', 'otif', 'OTIF']] },
  info: { all: ['Packing and dispatch', 'Packages are boxed, labelled and palletised, stored by lot and grade in the godown under the cameras, and loaded at six bays.',
    [['PK-01', 'cartons', 'Cartons'], ['PK-01', 'efficiency', 'Packing'], ['WHC-01', 'smoke_score', 'Smoke'], ['DSP-01', 'trucks', 'Trucks'], ['DSP-01', 'turnaround', 'Turnaround'], ['DSP-01', 'otif', 'OTIF']]] },
  flows: [['Cartons', 'product']],
};

export default gltfBoards({ 'twin-tex-cp': boardCP, 'twin-tex-spin': boardSpin, 'twin-tex-dty': boardDTY, 'twin-tex-cotton': boardCotton, 'twin-tex-iy': boardIY, 'twin-tex-util': boardUtil, 'twin-tex-dispatch': boardDispatch });
