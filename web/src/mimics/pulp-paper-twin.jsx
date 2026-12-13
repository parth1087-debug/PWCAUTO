/* Integrated pulp and paper mill: the whole process in one 3D twin. Woodyard and chipper, continuous digester and ECF
   bleach plant, stock preparation and paper machine PM-3 with its dryer section and winder, the recovery island
   (evaporators, recovery boiler, causticising, lime kiln), the cogeneration turbine and the effluent plant. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl } from './twin-geo.js';
import { tank, conveyor } from './twin-kit.js';
import { coalPile, chimney, turbineGen } from './twin-energy.js';
import { pipe, hut, floorQuad, drumDyn } from './twin-process.js';
import { paperMachine, paperMachineDyn, digester, bleachLine, recoveryBoiler, evapTrain, clarifier, clarifierDyn } from './twin-pulp.js';

const PM = { at: [-6, 0, 0], len: 60, w: 4.6, ids: { pm: 'PM-3', dry: 'PM3-DRY', wnd: 'WND-01' }, u: 'pm' };
const tmp = (a, tg, d) => V => V.r(a, tg, d);
function scene(F, L) {
  floorQuad(F, -100, -22, 90, 48, 'site');
  /* woodyard */
  coalPile(F, { at: [-88, -8], len: 22, w: 12, h: 7, a: 'CHIP-01', u: 'wood' }); hut(F, L, { at: [-72, -12, 0], s: [8, 6, 7], col: [190, 180, 160], a: 'CHIP-01', u: 'wood' });
  conveyor(F, L, { from: [-68, -12, 6], to: [-56, -2, 30], w: 1.2, a: 'CHIP-01', u: 'wood', col: C.dark, flow: 'pulp' });
  /* fibre line */
  digester(F, L, { at: [-56, 0, 0], h: 32, r: 2.4, a: 'DIG-01', u: 'fibre', heat: () => 165 });
  bleachLine(F, L, { at: [-42, -4, 0], n: 4, a: 'BL-01', u: 'fibre' });
  pipe(L, [[-53.6, 0, 3], [-44, -4, 3]], { a: 'DIG-01', u: 'fibre', flow: 'pulp', col: [200, 190, 160] });
  /* stock preparation */
  [[-14, 10], [-10, 10], [-6, 10]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.6, h: 7, roof: 0.4, col: [210, 206, 196], a: 'SP-01', u: 'sp' }));
  [-12, -8].forEach(x => { box(F, { c: [x, 14.5, 0], s: [1.8, 1.4, 1.4], col: C.green, a: 'SP-01', u: 'sp' }); cyl(F, [x, 14.5, 1.6], [x, 14.5, 2.4], 0.4, { col: C.blue, a: 'SP-01', u: 'sp' }, 10); });
  pipe(L, [[-18, -4, 4], [-14, 8, 4]], { a: 'BL-01', u: 'fibre', flow: 'pulp', col: [200, 190, 160] }); pipe(L, [[-6, 8.4, 2], [-8, 0, 2.6]], { a: 'SP-01', u: 'sp', flow: 'pulp', col: [200, 190, 160] });
  /* paper machine PM-3 */
  paperMachine(F, L, PM);
  /* recovery island */
  evapTrain(F, L, { at: [-74, 30, 0], n: 6, a: 'EV-01', u: 'rec' });
  recoveryBoiler(F, L, { at: [-44, 32, 0], a: 'RB-01', u: 'rec', h: 30 });
  clarifier(F, L, { at: [-16, 30, 0], r: 5, a: 'CA-01', u: 'lime', col: [190, 200, 180] }); clarifier(F, L, { at: [-4, 30, 0], r: 4, a: 'CA-01', u: 'lime', col: [200, 200, 190] });
  [[10, 28.2], [30, 28.2]].forEach(([x, y]) => box(F, { c: [x, y + 1.8, 0], s: [1.6, 1.6, 2.2], col: C.concrete, a: 'LK-01', u: 'lime' }));
  chimney(F, { at: [40, 34, 0], h: 26, r: 1.1, a: 'LK-01', u: 'lime' });
  /* cogeneration and effluent */
  turbineGen(F, L, { at: [52, 30], tg: 'TG-01', gen: 'TG-01', u: 'tg', z: 5 });
  pipe(L, [[-37, 32, 26], [-37, 22, 12], [50, 22, 12], [52, 30, 7]], { a: 'RB-01', u: 'rec', col: [220, 200, 160], flow: 'steam' });
  clarifier(F, L, { at: [72, -2, 0], r: 7, a: 'ETP-01', u: 'etp' }); clarifier(F, L, { at: [72, 14, 0], r: 5, a: 'ETP-01', u: 'etp', col: [150, 180, 150] });
}
function dyn(F, L, t, V, motion) {
  paperMachineDyn(F, L, t, V, { ...PM, motion });
  drumDyn(F, t, { from: [8, 30, 3.4], to: [32, 30, 2], r: 1.5, a: 'LK-01', u: 'lime', rpm: 1.5, col: [170, 120, 90], heat: tmp('LK-01', 'fe', 1050), cut: true, motion });
  [[-16, 30, 5], [-4, 30, 4]].forEach(([x, y, r]) => clarifierDyn(F, L, t, { at: [x, y, 0], r, a: 'CA-01', u: 'lime', motion }));
  [[72, -2, 7], [72, 14, 5]].forEach(([x, y, r]) => clarifierDyn(F, L, t, { at: [x, y, 0], r, a: 'ETP-01', u: 'etp', motion }));
}
const marks = (V, t, cut) => cut ? [{ p: [9, 30, 3.3], kind: 'glow', r: 3, o: 0.8 }] : [{ p: [-32, 32, 53], kind: 'steam', r: 3 + 0.5 * Math.sin(t), o: 0.35 }, { p: [40, 34, 27], kind: 'steam', r: 2, o: 0.3 }, { p: [10, 0, 9.6], kind: 'steam', r: 1.4 + 0.3 * Math.sin(t * 1.3), o: 0.4 }, { p: [26, 0, 9.6], kind: 'steam', r: 1.4, o: 0.35 }];
const board = {
  title: '3D twin · integrated pulp and paper mill · chips to reels · live', note: '3D model of the mill from the site plan (distances shortened); values from the DCS, QCS and the recovery island. The sheet moves at machine speed and the jumbo reel grows; the lime kiln turns.',
  build: scene, dyn, marks, yaw: -0.45, pitch: 0.55, tmax: 1100, shadows: false,
  views: { all: { label: 'Mill', distK: 0.78 }, wood: { label: 'Woodyard', assets: ['CHIP-01'], distK: 1.2 }, fibre: { label: 'Fibre line', assets: ['DIG-01', 'BL-01'], distK: 1.0 }, pm: { label: 'PM-3', assets: ['SP-01', 'PM-3', 'PM3-DRY', 'WND-01'], distK: 0.95 },
    rec: { label: 'Recovery', assets: ['EV-01', 'RB-01'], distK: 1.0 }, lime: { label: 'Lime kiln', assets: ['CA-01', 'LK-01'], distK: 1.0 }, tg: { label: 'Power', assets: ['TG-01'], distK: 1.3 }, etp: { label: 'ETP', assets: ['ETP-01'], distK: 1.2 } },
  tags: { wood: 'Woodyard and chipper', fibre: 'Digester and bleach plant', sp: 'Stock preparation', pm: 'Paper machine PM-3', rec: 'Evaporators and recovery boiler', lime: 'Causticising and lime kiln', tg: 'Cogeneration turbine', etp: 'Effluent treatment' },
  calls: {
    all: [['PM-3', 'breaks', 'PM-3 breaks'], ['PM-3', 'eff', 'PM-3 efficiency'], ['PM-3', 'cd2s', 'CD basis weight 2σ'], ['RB-01', 'dp', 'Recovery boiler dP'], ['LK-01', 'resid', 'Lime residual'], ['DIG-01', 'kappa', 'Kappa']],
    wood: [['CHIP-01', 'moist', 'Chip moisture'], ['CHIP-01', 'over', 'Oversize'], ['CHIP-01', 'fines', 'Fines']], fibre: [['DIG-01', 'kappa', 'Kappa'], ['DIG-01', 'yield', 'Yield'], ['DIG-01', 'hfactor', 'H-factor'], ['BL-01', 'bright', 'Brightness'], ['BL-01', 'clo2', 'ClO₂ use']],
    pm: [['PM-3', 'speed', 'Speed'], ['PM-3', 'bw', 'Basis weight'], ['PM-3', 'moist', 'Moisture'], ['PM-3', 'breaks', 'Breaks'], ['PM3-DRY', 'steam', 'Steam per t'], ['WND-01', 'waste', 'Winder waste']],
    rec: [['EV-01', 'solids', 'Black liquor solids'], ['EV-01', 'econ', 'Steam economy'], ['RB-01', 'steam', 'Steam'], ['RB-01', 'dp', 'Flue gas dP'], ['RB-01', 'red', 'Reduction']],
    lime: [['CA-01', 'ce', 'Causticising efficiency'], ['LK-01', 'resid', 'Residual CaCO₃'], ['LK-01', 'fuel', 'Kiln fuel'], ['LK-01', 'fe', 'Feed-end temp'], ['LK-01', 'shell', 'Shell temp']],
    tg: [['TG-01', 'load', 'Load'], ['TG-01', 'import', 'Grid import']], etp: [['ETP-01', 'cod', 'COD out'], ['ETP-01', 'flow', 'Water per t']],
  },
  info: { all: ['Integrated pulp and paper mill', 'Chips are cooked in the continuous digester, bleached ECF and made into paper on PM-3. Black liquor is concentrated in the evaporators and burnt in the recovery boiler, which raises steam for the turbine; green liquor is causticised and the lime reburnt in the kiln.',
    [['PM-3', 'eff', 'PM-3 efficiency'], ['PM-3', 'breaks', 'PM-3 breaks'], ['DIG-01', 'kappa', 'Kappa'], ['RB-01', 'steam', 'Recovery boiler steam'], ['LK-01', 'resid', 'Lime residual'], ['TG-01', 'load', 'Turbine load']]] },
  flows: [['Pulp', 'pulp'], ['Steam', 'steam']],
  watch: { all: 'Breaks on PM-3 cluster with CD profile spread and wet-end consistency swings: fix the profile before chasing the dryer. Recovery boiler dP rising means the generating bank is plugging: sootblow before the steam drops. Lime residual above 2.5 % costs kiln fuel and causticising efficiency.' },
};
export default twinBoards({ 'twin-mill': board });
