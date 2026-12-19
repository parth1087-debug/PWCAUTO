/* Power: the whole 100 MW coal unit as one 3D twin, a real model made in Blender (web/scripts/blender/power_plant.py)
   and drawn with three.js (twin-gltf.jsx). Laid out as the process runs.
   Back row: coal yard and gallery to the bunkers, five bowl mills, the two-pass boiler with the steam drum on top,
   then the regenerative air preheater, FD and PA fans, ESP, ID fans and stack.
   Front row: HP, IP and LP turbines, generator and exciter on the pedestal over the condenser, the six turbine
   extractions to the HP heaters, deaerator and LP heaters, BFPs and CEPs, the cooling tower and the GT to the grid.
   Cutaway is on by default: it opens the boiler (burners, water walls, platen and final SH, reheater, LTSH and
   economiser), the air preheater rotor, the turbine casings with their blade rows, the generator, the condenser and
   the turbine hall. */
import { gltfBoards } from './twin-gltf.jsx';

const FX0 = -38, FY = 8, FH = 52, MX = -48, TY = -40, TZ = 11.2, HY = -55, DX = -57, DY = -46, DZ = 12.5;
const CT = [[34.5, -24], [42.5, -24], [50.5, -24], [34.5, -32], [42.5, -32], [50.5, -32]];

/* thermal values per heat key (°C), from the live tags where there is one */
const r = (a, t, d) => V => V.r(a, t, d);
const heat = {
  fur: V => V.r('FUR-01', 'fegt', 1050) * 0.62, hp: V => V.r('FUR-01', 'fegt', 1050) * 0.5, eco_gas: V => V.r('ECO-01', 'gas_in', 600) * 0.6, roof: () => 300,
  platen: r('SH-01', 'metal_temp', 560), fsh: V => V.r('SH-01', 'metal_temp', 565) + 5, rh: r('RH-01', 'metal_temp', 555), ltsh: () => 450, eco: r('ECO-01', 'fw_out', 300),
  drum: () => 330, gas: r('APH-01', 'gas_out', 140), aph: r('APH-01', 'gas_in', 330), aph_cold: () => 200, air: () => 40, hotair: r('APH-01', 'air_out', 318),
  esp: () => 140, stack: V => V.r('STK-01', 'temp', 135) * 0.5, ash: () => 90, mill: (V, a) => V.r(a, 'outlet_temp', 75),
  hpt: () => 520, ipt: () => 430, lpt: () => 70, gen: r('GEN-01', 'stator_temp', 80), cond: V => 30 + V.r('COND-01', 'back_pressure', 9) * 1.5,
  steam: r('BLR-01', 'ms_temp', 538), crh: () => 330, hrh: r('BLR-01', 'rh_temp', 536), ext: () => 280,
  hph: (V, a) => V.r(a, 'fw_out', 245), lph: (V, a) => V.r(a, 'fw_out', 120), dea: r('DEA-01', 'temp', 160), fw: () => 250, cw_cond: () => 46,
  tower: () => 36, cw: r('CT-01', 'cold_water', 31.5), cwh: r('COND-01', 'cw_out', 40.5), gt: r('GT-01', 'oil_temp', 62), uat: r('UAT-01', 'oil_temp', 58),
};

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-30, 0, FH + 10], 'Steam drum', 'BLR-01'], [[-30, 0, 40], 'Platen SH', 'SH-01', 1, 1], [[-20.1, 0, 53], 'Final SH', 'SH-01', 1, 1], [[-16.5, 0, 53], 'Reheater', 'RH-01', 1, 1],
  [[-8, 0, 47.6], 'LTSH', 'SH-01', 1, 1], [[-8, 0, 31.6], 'Economiser', 'ECO-01', 1, 1], [[-30, 0, 20], 'Furnace', 'FUR-01', 1], [[FX0 - 1, -FY - 1, 24.5], 'Burners', 'FUR-01', 1],
  [[-37, 6.8, 30], 'Water walls', 'WW-01', 1, 1], [[-19, -FY - 1.6, 43.6], 'Attemperator', 'ATT-01', 1],
  [[6, 0, 13.4], 'Air preheater', 'APH-01'], [[5, -16, 4.6], 'FD fans', 'FD-A'], [[5, 16, 5.2], 'PA fans', 'PA-A'], [[21, 0, 17.6], 'ESP', 'ESP-01'],
  [[38, 0, 9], 'ID fans', 'ID-A'], [[48, 0, 87], 'Stack', 'STK-01'], [[MX, 0, 41.5], 'Bunkers', 'CHP-01', 1], [[MX, -14, 8], 'Mills', 'MILL-A', 1], [[-94, 0, 8.5], 'Coal yard', 'CHP-01', 1],
  [[-42.5, TY, TZ + 2.8], 'HP', 'TG-01'], [[-33.5, TY, TZ + 3.2], 'IP', 'TG-01'], [[-20, TY, TZ + 4.8], 'LP', 'TG-01'], [[-6.5, TY, TZ + 4.4], 'Generator', 'GEN-01'], [[0.8, TY, TZ + 2.4], 'Exciter', 'GEN-01', 1],
  [[-20, TY - 5.4, 4.4], 'Condenser', 'COND-01', 1], [[DX, DY, DZ + 6], 'Deaerator', 'DEA-01'], [[-41.8, HY, 5.4], 'HP heaters', 'HPH-6', 1], [[-18, HY, 5], 'LP heaters', 'LPH-2', 1],
  [[-55, -62, 4.2], 'BFPs', 'BFP-A', 1], [[-12, -47.5, 4.4], 'CEPs', 'CEP-A', 1], [[42.5, -28, 13.5], 'Cooling tower', 'CT-01'], [[12, -48, 7.4], 'GT', 'GT-01', 1], [[34, -60, 10.5], 'Switchyard', 'GT-01', 1],
  [[-42.5, TY - 7, TZ - 1.4], 'Ext 1 · HP', 'HPH-6', 1], [[-39, TY - 7, TZ - 1.4], 'Ext 2 · CRH', 'HPH-5', 1], [[-32, TY - 7, TZ - 1.4], 'Ext 3 · IP', 'DEA-01', 1],
  [[-24, TY - 7, TZ - 1.4], 'Ext 4 · LP', 'LPH-3', 1], [[-18.5, TY - 7, TZ - 1.4], 'Ext 5 · LP', 'LPH-2', 1], [[-15.6, TY - 7, TZ - 1.4], 'Ext 6 · LP', 'LPH-1', 1],
];

const views = {
  all: { label: 'Unit', distK: 0.78, pitch: 0.46 },
  boiler: { label: 'Boiler', assets: ['BLR-01', 'FUR-01', 'WW-01', 'SH-01', 'RH-01', 'ECO-01', 'ATT-01'], distK: 1.3, yaw: -0.55, pitch: 0.3 },
  flue: { label: 'Air & gas', assets: ['APH-01', 'FD-A', 'FD-B', 'PA-A', 'PA-B', 'ESP-01', 'ID-A', 'ID-B'], distK: 1.25, yaw: 2.55, pitch: 0.42 },
  coal: { label: 'Coal', assets: ['CHP-01', 'MILL-A', 'MILL-B', 'MILL-C', 'MILL-D', 'MILL-E'], distK: 1.0, yaw: -0.75, pitch: 0.5 },
  tg: { label: 'Turbine', assets: ['TG-01', 'GEN-01', 'COND-01'], distK: 1.25, yaw: -0.3, pitch: 0.5 },
  feed: { label: 'Extraction', assets: ['TG-01', 'DEA-01', 'HPH-5', 'HPH-6', 'LPH-1', 'LPH-2', 'LPH-3', 'BFP-A', 'BFP-B', 'BFP-C', 'CEP-A', 'CEP-B'], distK: 0.95, yaw: 0.08, pitch: 0.5 },
  cw: { label: 'CW', assets: ['CT-01', 'CWP-A', 'CWP-B', 'COND-01'], distK: 1.0 },
  elec: { label: 'Power', assets: ['GEN-01', 'GT-01', 'UAT-01', 'BUS-01'], distK: 1.1 },
};

const unit = {
  model: 'models/power-plant.glb',
  title: '3D twin · 100 MW coal unit · boiler to grid · live',
  note: '3D model of the unit (Blender); values from the DCS, CEMS, vibration system and the unit meters. Cutaway (on) opens the boiler, air preheater, turbines, generator, condenser and turbine hall; turn it off for the closed plant.',
  views, labels, heat, yaw: -0.42, pitch: 0.46, tmax: 1200, cutaway: true,
  glows: [[-32, -3, 13], [-28, 3, 17], [-32, 3, 21], [-28, -3, 15], [-30, 0, 25], [-30, 0, 32]], glowSize: 11,
  plumes: [[[48, 0, 83], 6, 4], ...CT.map(([x, y]) => [[x, y, 12.2], 3, 2.6])],
  spinOn: (a, V) => (a && a.startsWith('CTF') ? V.r(a, 'kw', 50) > 5 : a === 'TG-01' || a === 'GEN-01' ? V.r('TG-01', 'load', 90) > 5 : true),
  tags: { boiler: 'Boiler 330 t/h', flue: 'APH, fans, ESP, stack', coal: 'Coal handling and mills', tg: 'Turbine-generator 100 MW', elec: 'GT to grid' },
  calls: {
    all: [['TG-01', 'load', 'Unit load'], ['BLR-01', 'drum_level', 'Drum level'], ['COND-01', 'back_pressure', 'Condenser back pressure'], ['APH-01', 'gas_out', 'APH exit gas'], ['ID-B', 'vib', 'ID fan B vibration'], ['GEN-01', 'mw', 'Generator']],
    boiler: [['BLR-01', 'ms_temp', 'Main steam temp'], ['BLR-01', 'drum_level', 'Drum level'], ['FUR-01', 'fegt', 'Furnace exit gas'], ['SH-01', 'metal_temp', 'SH metal temp'], ['RH-01', 'metal_temp', 'RH metal temp'], ['ECO-01', 'fw_out', 'Eco outlet water'], ['ATT-01', 'sh_spray', 'SH spray']],
    flue: [['APH-01', 'gas_in', 'APH gas in'], ['APH-01', 'gas_out', 'APH gas out'], ['APH-01', 'air_out', 'Hot air'], ['FD-A', 'current', 'FD-A current'], ['PA-A', 'current', 'PA-A current'], ['ESP-01', 'spm', 'Stack dust'], ['ID-B', 'vib', 'ID-B vibration']],
    coal: [['CHP-01', 'bunker', 'Bunker level'], ['CHP-01', 'gcv', 'Coal GCV'], ['MILL-A', 'coal_flow', 'Mill A coal'], ['MILL-C', 'outlet_temp', 'Mill C outlet'], ['MILL-D', 'dp', 'Mill D ΔP']],
    tg: [['TG-01', 'load', 'Load'], ['TG-01', 'thr', 'Heat rate'], ['TG-01', 'vib', 'Shaft vibration'], ['GEN-01', 'stator_temp', 'Stator temp'], ['GEN-01', 'pf', 'Power factor'], ['COND-01', 'back_pressure', 'Back pressure']],
    feed: [['TG-01', 'hp_ext', 'HP extraction'], ['TG-01', 'ip_ext', 'IP extraction'], ['TG-01', 'lp_ext', 'LP extraction'], ['HPH-6', 'ext_flow', 'HPH-6 extraction'], ['DEA-01', 'pressure', 'Deaerator pressure'], ['LPH-1', 'ext_flow', 'LPH-1 extraction'], ['BFP-A', 'flow', 'Feedwater flow']],
    cw: [['CT-01', 'cold_water', 'Cold water'], ['CT-01', 'approach', 'Tower approach'], ['CT-01', 'fans_on', 'Fans on'], ['CWP-A', 'flow', 'CW flow'], ['COND-01', 'cw_in', 'CW inlet']],
    elec: [['GEN-01', 'mw', 'Generator'], ['GEN-01', 'pf', 'Power factor'], ['GT-01', 'oil_temp', 'GT oil'], ['UAT-01', 'apc', 'Auxiliary power'], ['BUS-01', 'voltage', '6.6 kV bus']],
  },
  info: {
    all: ['100 MW pulverised-coal unit', 'Back row: coal to the mills and the boiler, then flue gas through the air preheater, ESP and ID fans to the stack. Front row: steam to the HP, IP and LP turbines and the generator, six extractions heating the feedwater, and the condenser to the cooling tower.',
      [['TG-01', 'load', 'Unit load'], ['TG-01', 'thr', 'Heat rate'], ['BLR-01', 'eff', 'Boiler efficiency'], ['COND-01', 'back_pressure', 'Back pressure'], ['UAT-01', 'apc', 'Auxiliary power'], ['CHP-01', 'gcv', 'Coal GCV']]],
    boiler: ['Boiler · 330 t/h · drum type', 'Water from the economiser goes to the steam drum, down the corner downcomers and up the furnace water walls. Saturated steam passes the LTSH, platen and final SH; cold reheat comes back through the reheater. Flue gas runs up the furnace, across the pendants and down the back pass.',
      [['BLR-01', 'drum_level', 'Drum level'], ['BLR-01', 'ms_temp', 'Main steam temp'], ['BLR-01', 'rh_temp', 'Reheat temp'], ['FUR-01', 'fegt', 'Furnace exit gas'], ['SH-01', 'cf', 'SH cleanliness'], ['ECO-01', 'cf', 'Eco cleanliness']]],
    flue: ['Air and flue gas', 'FD fans push combustion air and PA fans push mill air through the regenerative air preheater; the rotor carries heat from the flue gas to the air. Gas then goes through the three ESP fields and the ID fans to the stack.',
      [['APH-01', 'gas_out', 'APH exit gas'], ['APH-01', 'leakage', 'APH leakage'], ['APH-01', 'dp', 'APH ΔP'], ['ESP-01', 'spm', 'Stack dust'], ['ID-A', 'kw', 'ID-A power'], ['FD-A', 'kw', 'FD-A power']]],
    tg: ['Turbine-generator · 100 MW', 'HP, IP and LP turbines on one shaft with the generator and exciter; cutaway lifts the top casings to show the blade rows, the generator winding and the condenser tubes. Back pressure is the biggest single lever on heat rate.',
      [['TG-01', 'load', 'Load'], ['TG-01', 'thr', 'Heat rate'], ['GEN-01', 'mw', 'Generator'], ['GEN-01', 'stator_temp', 'Stator temp'], ['COND-01', 'back_pressure', 'Back pressure'], ['COND-01', 'ttd', 'TTD']]],
    feed: ['Extraction and feed heating', 'Six bleeds: HP and cold reheat to HPH-6 and HPH-5, IP to the deaerator, three LP bleeds to LPH-3, 2 and 1. Condensate from the CEPs is heated through the LP heaters to the deaerator; the BFPs push it through the HP heaters to the economiser.',
      [['TG-01', 'hp_ext', 'HP extraction'], ['TG-01', 'ip_ext', 'IP extraction'], ['TG-01', 'lp_ext', 'LP extraction'], ['HPH-6', 'ttd', 'HPH-6 TTD'], ['DEA-01', 'pressure', 'Deaerator'], ['LPH-1', 'fw_out', 'LPH-1 outlet']]],
  },
  flows: [['Coal', 'coal'], ['Steam', 'steam'], ['Reheat', 'crh'], ['Extraction', 'ext'], ['Feedwater', 'water'], ['Air', 'air'], ['Hot air', 'hotair'], ['Flue gas', 'gasf'], ['Power', 'power']],
  flowCol: { steam: '#e0643f', crh: '#c46fa0', ext: '#eaa04f', water: '#3f93d6', air: '#a9cbe8', hotair: '#e59a6c', gasf: '#8e969e', power: '#f2c14e', coal: '#2e2f33', ash: '#b9ae9c', hot: '#e8834a' },
  watch: { all: 'Every 1 kPa of condenser back pressure costs about 1 % of heat rate; APH exit gas 10 °C high costs about 0.5 % boiler efficiency. Thermal colours the SH, RH and economiser by metal temperature.' },
};

export default gltfBoards({ 'twin-unit': unit });
