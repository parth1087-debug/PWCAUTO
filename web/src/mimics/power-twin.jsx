/* Power: the whole 100 MW coal unit as one 3D twin. Coal yard and conveyor gallery to the bunkers, five bowl mills,
   the boiler (cutaway shows the furnace, platen SH, RH and economiser coloured by metal temperature), air preheater,
   FD / PA / ID fans, ESP and stack, ash silo, turbine-generator over the condenser, deaerator, HP and LP heaters,
   BFPs and CEPs, the CW pumps and six-cell cooling tower, and the generator and unit transformers. */
import { twinBoards } from './twin3d.jsx';
import { C, box, mkLine, frac } from './twin-geo.js';
import { shed, coolingTower, coolingTowerDyn, transformer, switchgear, pump } from './twin-kit.js';
import { boiler, bowlMill, coalPile, gallery, turbineGen, condenser, hVessel, fan, esp, chimney, ashSilo, structure, switchyard } from './twin-energy.js';

const MILLS = [['MILL-A', -12], ['MILL-B', -6], ['MILL-C', 0], ['MILL-D', 6], ['MILL-E', 12]];
const CTF = ['CTF-1', 'CTF-2', 'CTF-3', 'CTF-4', 'CTF-5', 'CTF-6'];
const CTX = 46, CTY = 44;
const ln = L => mkLine(L);
function scene(F, L) {
  const p = ln(L);
  /* coal handling */
  coalPile(F, { at: [-84, -34], len: 30, w: 10, h: 6, a: 'CHP-01', u: 'coal' });
  box(F, { c: [-62, -34, 0], s: [6, 6, 10], col: [180, 176, 168], a: 'CHP-01', u: 'coal' });
  gallery(F, L, { from: [-82, -34, 1.5], to: [-62, -34, 8.5], a: 'CHP-01', u: 'coal' });
  gallery(F, L, { from: [-62, -34, 9], to: [-24, -14, 34], a: 'CHP-01', u: 'coal' });
  box(F, { c: [-24, 0, 26], s: [6, 30, 9], col: [150, 156, 164], a: 'CHP-01', u: 'coal' });
  structure(F, L, { x0: -27, y0: -15, x1: -21, y1: 15, h: 26, floor: 13, u: 'coal', a: 'CHP-01' });
  MILLS.forEach(([id, y]) => { bowlMill(F, L, { at: [-17, y, 0], a: id, u: 'coal', to: [-8.6, y * 0.5, 12 + Math.abs(y) * 0.4] }); p([[-23, y, 26], [-17, y, 5.6]], 0.3, C.steel, { a: id, u: 'coal', flow: 'coal' }); });
  /* boiler, air and flue gas */
  boiler(F, L, { at: [0, 0], ids: { blr: 'BLR-01', fur: 'FUR-01', ww: 'WW-01', sh: 'SH-01', rh: 'RH-01', eco: 'ECO-01', att: 'ATT-01' }, u: 'boiler', h: 44 });
  box(F, { c: [21, 0, 4], s: [5, 8, 8], col: [176, 168, 156], a: 'APH-01', u: 'flue', heat: V => V.r('APH-01', 'gas_in', 330) });
  p([[15, 0, 8], [18.5, 0, 8]], 2.4, [170, 166, 160], { a: 'APH-01', u: 'flue', flow: 'gasf' });
  p([[23.5, 0, 8], [27, 0, 8]], 2.4, [170, 166, 160], { a: 'ESP-01', u: 'flue', flow: 'gasf' });
  esp(F, L, { at: [30, 0], a: 'ESP-01', u: 'flue', fields: 3 });
  fan(F, L, { at: [48, -4.5, 0], rot: Math.PI / 2, a: 'ID-A', u: 'flue', s: 1.3 }); fan(F, L, { at: [48, 4.5, 0], rot: Math.PI / 2, a: 'ID-B', u: 'flue', s: 1.3 });
  p([[42.5, 0, 7], [45, 0, 7], [46, -4.5, 2.6]], 1.6, [170, 166, 160], { a: 'ID-A', u: 'flue', flow: 'gasf' }); p([[45, 0, 7], [46, 4.5, 2.6]], 1.6, [170, 166, 160], { a: 'ID-B', u: 'flue', flow: 'gasf' });
  p([[50, -4.5, 2.2], [56, 0, 3], [58, 0, 3]], 1.8, [170, 166, 160], { a: 'STK-01', u: 'flue', flow: 'gasf' }); p([[50, 4.5, 2.2], [56, 0, 3]], 1.8, [170, 166, 160], { a: 'STK-01', u: 'flue', flow: 'gasf' });
  chimney(F, { at: [60, 0, 0], h: 72, r: 3, a: 'STK-01', u: 'flue' });
  [['FD-A', -13], ['FD-B', -17]].forEach(([id, y]) => fan(F, L, { at: [21, y, 0], a: id, u: 'flue', s: 1.1, col: [120, 160, 130] }));
  [['PA-A', 13], ['PA-B', 17]].forEach(([id, y]) => fan(F, L, { at: [21, y, 0], a: id, u: 'flue', s: 1.0, col: [170, 150, 110] }));
  p([[21, -13, 3.4], [21, -4, 6]], 1.0, [180, 190, 200], { a: 'FD-A', u: 'flue', flow: 'air' }); p([[21, 13, 3.4], [21, 4, 6]], 0.9, [180, 190, 200], { a: 'PA-A', u: 'flue', flow: 'air' });
  p([[18.5, -2, 3], [-7.5, -8, 3], [-7.5, -8, 12]], 0.9, [180, 190, 200], { a: 'FD-A', u: 'flue', flow: 'air' });
  /* ash */
  ashSilo(F, L, { at: [34, -24, 0], a: 'ASH-01', u: 'ash' });
  p([[30, -2.5, 1.2], [30, -14, 1.2], [34, -20, 17]], 0.3, C.steel, { a: 'ASH-01', u: 'ash', flow: 'ash' });
  /* turbine hall: TG over the condenser, heaters, deaerator, pumps */
  shed(F, L, { x0: -16, y0: 26, x1: 38, y1: 48, h: 22, ridge: 2, bay: 9, u: 'tg', crane: true });
  turbineGen(F, L, { at: [-6, 38], tg: 'TG-01', gen: 'GEN-01', u: 'tg', z: 7 });
  condenser(F, L, { at: [7.5, 38, 0], a: 'COND-01', u: 'tg' });
  structure(F, L, { x0: -10, y0: 18, x1: 30, y1: 25, h: 22, floor: 11, u: 'feed' });
  hVessel(F, L, { at: [10, 21.5, 24.5], len: 12, r: 1.5, a: 'DEA-01', u: 'feed', col: [210, 214, 218] });
  [['HPH-6', 22], ['HPH-5', 26.5]].forEach(([id, x]) => hVessel(F, L, { at: [x, 21.5, 13.4], len: 4.5, r: 0.9, a: id, u: 'feed', col: [196, 170, 140], heat: V => V.r(id, 'fw_out', 230) }));
  [['LPH-3', -8], ['LPH-2', -3.5], ['LPH-1', 1]].forEach(([id, x]) => hVessel(F, L, { at: [x, 21.5, 13.2], len: 3.6, r: 0.7, a: id, u: 'feed', col: [190, 196, 200], heat: V => V.r(id, 'fw_out', 120) }));
  [['BFP-A', 4], ['BFP-B', 9], ['BFP-C', 14]].forEach(([id, x]) => pump(F, L, { at: [x, 30, 0], a: id, u: 'feed', s: 2.2, col: id === 'BFP-C' ? [120, 130, 150] : C.blue }));
  [['CEP-A', 15], ['CEP-B', 19]].forEach(([id, x]) => pump(F, L, { at: [x, 44, 0], rot: Math.PI, a: id, u: 'feed', s: 1.4, col: C.teal }));
  /* steam, feedwater and condensate */
  p([[0, 4, 50], [0, 20, 50], [-4, 32, 30], [-4, 38, 11]], 0.5, [210, 120, 80], { a: 'BLR-01', u: 'boiler', flow: 'steam' });
  p([[4, -4, 50], [4, 20, 49], [1, 36, 12]], 0.4, [200, 110, 90], { a: 'RH-01', u: 'boiler', flow: 'steam' });
  p([[10, 21.5, 23], [10, 27, 3], [5, 30, 1]], 0.32, C.water, { a: 'DEA-01', u: 'feed', flow: 'water' });
  p([[6.5, 30, 1], [6.5, 26, 1], [22, 22.5, 12.6], [28.5, 22.5, 13.4], [28.5, 12, 30], [11, 0, 30]], 0.3, C.water, { a: 'BFP-A', u: 'feed', flow: 'water' });
  p([[16.5, 44, 1], [16.5, 34, 1], [-9, 22.5, 12.6], [2.4, 22.5, 13.2], [6, 22, 23.4]], 0.24, [120, 190, 220], { a: 'CEP-A', u: 'feed', flow: 'water' });
  /* cooling water */
  coolingTower(F, L, { at: [CTX, CTY, 0], cells: 6, a: 'CT-01', u: 'cw' });
  [['CWP-A', 36, 34], ['CWP-B', 36, 37.5]].forEach(([id, x, y]) => pump(F, L, { at: [x, y, 0], a: id, u: 'cw', s: 2.0, col: C.teal }));
  p([[38.5, 34, 1], [38.5, 30, 1], [11.5, 30, 1.4], [11.5, 37, 1.4]], 0.5, C.water, { a: 'CWP-A', u: 'cw', flow: 'water' });
  p([[11.5, 40.5, 2.4], [11.5, 50, 2.4], [44, 50, 2.4], [44, 47, 4.6]], 0.5, [220, 150, 110], { a: 'COND-01', u: 'cw', flow: 'hot' });
  p([[CTX - 2.2, CTY - 2.6, 0.6], [40, 34, 0.6], [37, 34, 0.6]], 0.5, C.water, { a: 'CT-01', u: 'cw', flow: 'water' });
  /* electrical */
  transformer(F, L, { at: [26, 54, 0], a: 'GT-01', u: 'elec', s: 2.0 }); transformer(F, L, { at: [16, 54, 0], a: 'UAT-01', u: 'elec', s: 1.3 });
  switchgear(F, L, { at: [-8, 52, 0], n: 10, a: 'BUS-01', u: 'elec' });
  p([[16, 38, 9], [16, 46, 9], [26, 52, 5]], 0.5, [170, 150, 110], { a: 'GEN-01', u: 'elec', flow: 'power' });
  switchyard(F, L, { at: [26, 70], w: 18, d: 12, bays: 3, a: 'GT-01', ptr: null, u: 'elec' });
  p([[26, 55.6, 5.6], [26, 64, 8]], 0.1, [90, 90, 96], { a: 'GT-01', u: 'elec', flow: 'power' });
}
const dyn = (F, L, t, V, motion) => CTF.forEach((id, i) => coolingTowerDyn(F, L, motion ? t + i * 0.7 : i, { at: [CTX + i * 4.4, CTY, 0], cells: 1, a: id, u: 'cw', rpm: V.r(id, 'kw', 50) > 5 ? 3 : 0 }));
const marks = (V, t, cut, motion) => {
  const flame = V.r('FUR-01', 'flame', 90) / 100; const out = [];
  if (cut) [[-2, -3, 12], [2, 3, 16], [-2, 3, 20], [2, -3, 14]].forEach((q, i) => out.push({ p: q, kind: 'glow', r: 10 * flame * (0.85 + 0.25 * Math.abs(Math.sin(t * 6 + i))), o: 0.95 }));
  for (let k = 0; k < 6; k++) { const f = frac((motion ? t * 0.25 : 0) + k / 6); out.push({ p: [60 + f * 4, 0, 74 + f * 10], kind: 'steam', r: 1.2 + f * 3, o: 0.35 * (1 - f) }); }
  for (let c = 0; c < 6; c++) for (let k = 0; k < 3; k++) { const f = frac((motion ? t * 0.35 : 0) + k / 3 + c * 0.13); out.push({ p: [CTX + c * 4.4, CTY, 6.5 + f * 5], kind: 'steam', r: 1.0 + f * 1.6, o: 0.5 * (1 - f) }); }
  return out;
};

const views = {
  all: { label: 'Unit', distK: 0.8, pitch: 0.5 },
  coal: { label: 'Coal', assets: ['CHP-01', 'MILL-A', 'MILL-B', 'MILL-C', 'MILL-D', 'MILL-E'], distK: 0.85, yaw: -0.7 },
  boiler: { label: 'Boiler', assets: ['BLR-01', 'FUR-01', 'ATT-01'], distK: 1.5, yaw: -0.5, pitch: 0.3 },
  flue: { label: 'Flue gas', assets: ['APH-01', 'ESP-01', 'ID-A', 'ID-B', 'FD-A', 'FD-B', 'PA-A', 'PA-B', 'ASH-01'], distK: 1.0, yaw: 0.6 },
  tg: { label: 'Turbine', assets: ['TG-01', 'GEN-01', 'COND-01'], distK: 1.2, pitch: 0.38 },
  feed: { label: 'Feed', assets: ['DEA-01', 'HPH-5', 'HPH-6', 'LPH-1', 'LPH-2', 'LPH-3', 'BFP-A', 'BFP-B', 'BFP-C', 'CEP-A', 'CEP-B'], distK: 1.1 },
  cw: { label: 'CW', assets: ['CT-01', 'CWP-A', 'CWP-B'], distK: 1.0 },
  elec: { label: 'Power', assets: ['GT-01', 'UAT-01', 'BUS-01'], distK: 1.1 },
};
const unit = {
  title: '3D twin · 100 MW coal unit · boiler to grid · live', note: '3D model from the unit layout; values from the DCS, CEMS, vibration system and the unit meters. Cutaway opens the boiler, turbine casings and condenser.',
  build: scene, dyn, marks, views, yaw: 2.45, pitch: 0.42, tmax: 1200,
  tags: { coal: 'Coal handling and mills', boiler: 'Boiler 330 t/h', flue: 'APH, ESP, ID fans and ash', tg: 'Turbine-generator 100 MW', feed: 'Deaerator, heaters, BFP and CEP', cw: 'CW pumps and cooling tower', elec: 'GT, UAT and 6.6 kV bus' },
  calls: {
    all: [['TG-01', 'load', 'Unit load'], ['COND-01', 'back_pressure', 'Condenser back pressure'], ['APH-01', 'gas_out', 'APH exit gas'], ['ID-B', 'vib', 'ID fan B vibration'], ['BFP-A', 'recirc_flow', 'BFP-A recirculation'], ['ATT-01', 'sh_spray', 'SH spray']],
    coal: [['CHP-01', 'bunker', 'Bunker level'], ['CHP-01', 'gcv', 'Coal GCV'], ['MILL-A', 'coal_flow', 'Mill A coal'], ['MILL-C', 'outlet_temp', 'Mill C outlet'], ['MILL-D', 'dp', 'Mill D ΔP']],
    boiler: [['BLR-01', 'ms_flow', 'Main steam flow'], ['BLR-01', 'ms_temp', 'Main steam temp'], ['BLR-01', 'o2', 'Excess O₂'], ['FUR-01', 'fegt', 'Furnace exit gas'], ['ATT-01', 'sh_spray', 'SH spray'], ['FUR-01', 'tilt', 'Burner tilt']],
    flue: [['APH-01', 'gas_out', 'APH exit gas'], ['APH-01', 'dp', 'APH ΔP'], ['ESP-01', 'spm', 'Stack dust'], ['ID-B', 'vib', 'ID-B vibration'], ['ID-B', 'brg_temp', 'ID-B bearing'], ['ASH-01', 'ubc_fly', 'Unburnt in fly ash']],
    tg: [['TG-01', 'load', 'Load'], ['TG-01', 'thr', 'Heat rate'], ['TG-01', 'vib', 'Shaft vibration'], ['COND-01', 'back_pressure', 'Back pressure'], ['COND-01', 'ttd', 'Condenser TTD'], ['GEN-01', 'stator_temp', 'Stator temp']],
    feed: [['DEA-01', 'pressure', 'Deaerator pressure'], ['BFP-A', 'recirc_flow', 'BFP-A recirculation'], ['BFP-A', 'current', 'BFP-A current'], ['HPH-6', 'ttd', 'HPH-6 TTD'], ['CEP-A', 'flow', 'Condensate flow'], ['LPH-1', 'fw_out', 'LPH-1 outlet']],
    cw: [['CT-01', 'cold_water', 'Cold water'], ['CT-01', 'approach', 'Tower approach'], ['CT-01', 'fans_on', 'Fans on'], ['CWP-A', 'flow', 'CW flow'], ['COND-01', 'cw_in', 'CW inlet']],
    elec: [['GEN-01', 'mw', 'Generator'], ['GEN-01', 'pf', 'Power factor'], ['GT-01', 'oil_temp', 'GT oil'], ['UAT-01', 'apc', 'Auxiliary power'], ['BUS-01', 'voltage', '6.6 kV bus']],
  },
  info: {
    all: ['100 MW pulverised-coal unit', 'Coal from the yard goes by the gallery to the bunkers and five bowl mills, is burnt in the 330 t/h boiler, and the steam drives the turbine-generator. Flue gas goes through the APH, ESP and ID fans to the stack; the condenser rejects heat to the cooling tower.',
      [['TG-01', 'load', 'Unit load'], ['TG-01', 'thr', 'Heat rate'], ['BLR-01', 'eff', 'Boiler efficiency'], ['COND-01', 'back_pressure', 'Back pressure'], ['UAT-01', 'apc', 'Auxiliary power'], ['CHP-01', 'gcv', 'Coal GCV']]],
    boiler: ['Boiler · 330 t/h', 'Cutaway opens the furnace: the platen SH, RH and economiser banks take the colour of their metal temperature and the flame follows the flame scanner.',
      [['BLR-01', 'ms_temp', 'Main steam temp'], ['BLR-01', 'rh_temp', 'Reheat temp'], ['FUR-01', 'fegt', 'Furnace exit gas'], ['SH-01', 'cf', 'SH cleanliness'], ['ECO-01', 'cf', 'Eco cleanliness'], ['ATT-01', 'sh_spray', 'SH spray']]],
    tg: ['Turbine-generator · 100 MW', 'HP, IP and LP casings on the pedestal over the condenser; cutaway shows the blade rows. Back pressure is the biggest single lever on heat rate.',
      [['TG-01', 'load', 'Load'], ['TG-01', 'thr', 'Heat rate'], ['COND-01', 'back_pressure', 'Back pressure'], ['COND-01', 'ttd', 'TTD'], ['COND-01', 'do', 'Condensate DO'], ['GEN-01', 'stator_temp', 'Stator temp']]],
  },
  flows: [['Coal', 'coal'], ['Steam', 'steam'], ['Feed and condensate', 'water'], ['Flue gas', 'gasf'], ['Power', 'power']],
  watch: { all: 'Every 1 kPa of condenser back pressure costs about 1 % of heat rate; APH exit gas 10 °C high costs about 0.5 % boiler efficiency. Cutaway with Thermal shows where the boiler is fouling.' },
};

export default twinBoards({ 'twin-unit': unit });
