/* API plant (Block B): the whole process in one 3D twin. Reactor bay R-101..R-104 with the Raman probe, isolation
   (two top-discharge centrifuges and the ANFD), drying (tray dryer, rotary cone dryer, multi-mill), the Grade D powder
   room with its AHUs and cameras, the solvent recovery plant with tank farm, and the utility block with chiller, brine,
   boiler, nitrogen, cooling tower, incomer and the ZLD effluent plant. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, mkLine, add } from './twin-geo.js';
import { shed, tank, chiller, coolingTower, coolingTowerDyn, transformer, camera, cabinet } from './twin-kit.js';
import { chimney, hVessel } from './twin-energy.js';
import { platform, pipe, reactor, reactorDyn, column, centrifuge, centrifugeDyn, hx, hut, floorQuad, bund } from './twin-process.js';

const Z1 = 5;
const RX = [['R-101', -30, 1.5, true], ['R-102', -23, 1.3, true], ['R-103', -16, 1.5, false], ['R-104', -9.5, 1.1, false]];
const tmp = (a, tg, d) => V => V.r(a, tg, d);
const RCV = [20, 0, 2.2];
function scene(F, L) {
  floorQuad(F, -38, -30, 52, 24, 'site');
  shed(F, L, { x0: -36, y0: -7, x1: 28, y1: 7, h: 14, bay: 8, u: 'block' });
  platform(F, L, { x0: -34, y0: -5, x1: -4, y1: 5, z: Z1, u: 'block' });
  /* reactor bay */
  RX.forEach(([a, x, r, gl]) => reactor(F, L, { at: [x, 0, Z1 - 1.3], r, h: r * 1.8, a, u: 'rx', col: gl ? C.white : C.steel, jcol: gl ? [80, 110, 160] : [150, 150, 150], heat: tmp(a, 'mass_temp', 40), jheat: tmp(a, 'jacket_temp', 30) }));
  cyl(F, [-29.2, 0.9, Z1 + 3.2], [-29.2, 0.9, Z1 + 0.8], 0.07, { col: C.dark, a: 'PAT-101', u: 'rx' }); cabinet(F, { at: [-31.5, -3.6, Z1], s: [1, 0.6, 1.6], col: [210, 214, 218], a: 'PAT-101', u: 'rx' });
  mkLine(L)([[-29.2, 0.9, Z1 + 3.2], [-31.5, -3.4, Z1 + 1.6]], 0.05, [240, 180, 60], { a: 'PAT-101', u: 'rx' }); /* fibre-optic cable */
  pipe(L, [[-30, 0, Z1 - 1.9], [-30, -4, Z1 - 1.9], [2, -4, Z1 - 1.9], [2, -2, 2.4]], { a: 'R-101', u: 'rx', flow: 'chem' });
  /* isolation: two centrifuges and the ANFD */
  centrifuge(F, L, { at: [2, -2, 0], r: 1.1, a: 'CF-201', u: 'iso' }); centrifuge(F, L, { at: [2, 2.5, 0], r: 1.1, a: 'CF-202', u: 'iso' });
  lathe(F, { o: [9, 0, 1.6], prof: [[0.2, 0], [1.6, 0.4], [1.6, 1.8], [1.0, 2.3], [0.3, 2.5]], seg: 18, cap0: true, cap1: true, col: C.steel, a: 'ANFD-201', u: 'iso', cut: true, heat: tmp('ANFD-201', 'product_temp', 45) });
  [0, 1, 2, 3].forEach(k => { const th = k * Math.PI / 2 + 0.6; mkLine(L)([[9 + 1.5 * Math.cos(th), 1.5 * Math.sin(th), 0], [9 + 1.5 * Math.cos(th), 1.5 * Math.sin(th), 1.8]], 0.14, C.dark, { a: 'ANFD-201', u: 'iso' }); });
  cyl(F, [9, 0, 4.1], [9, 0, 5.2], 0.35, { col: C.blue, a: 'ANFD-201', u: 'iso' }, 10);
  pipe(L, [[3.1, -2, 1.4], [6, -2, 1.4], [6, 0, 2.2], [7.4, 0, 2.2]], { a: 'CF-201', u: 'iso', flow: 'chem' });
  /* drying suite: tray dryer, rotary cone dryer, multi-mill */
  box(F, { c: [15, -3.2, 0], s: [3.2, 2.0, 2.4], col: C.steel, a: 'VTD-301', u: 'dry', cut: true, heat: tmp('VTD-301', 'shelf_temp', 55) });
  box(F, { c: [15, -4.25, 0.3], s: [2.6, 0.1, 1.9], col: [190, 196, 204], a: 'VTD-301', u: 'dry' });
  [-1, 1].forEach(s => box(F, { c: [RCV[0] + s * 2.1, 0, 0], s: [0.5, 1.2, 2.6], col: C.dark, a: 'RCVD-301', u: 'dry' }));
  box(F, { c: [RCV[0] + 2.8, 0, 0], s: [0.8, 0.8, 1.2], col: C.blue, a: 'RCVD-301', u: 'dry' });
  box(F, { c: [24.5, 3, 0], s: [1.4, 1.2, 1.4], col: C.steel, a: 'MM-301', u: 'dry' }); lathe(F, { o: [24.5, 3, 1.4], prof: [[0.15, 0], [0.6, 0.6], [0.6, 1.0]], seg: 12, cap0: true, col: C.steel, a: 'MM-301', u: 'dry' });
  /* Grade D powder room with AHUs on the roof, drum filling camera and gowning camera */
  hut(F, L, { at: [8, 15, 0], s: [20, 8, 4], col: [222, 226, 230], u: 'gd', cut: true });
  box(F, { c: [3, 15, 4.25], s: [5, 2.4, 1.6], col: [180, 188, 196], a: 'AHU-501', u: 'gd' }); box(F, { c: [13, 15, 4.25], s: [5, 2.4, 1.6], col: [180, 188, 196], a: 'AHU-502', u: 'gd' });
  box(F, { c: [12, 14, 0], s: [1.0, 1.0, 1.1], col: [80, 120, 170], a: 'DRM-501', u: 'gd' }); camera(F, L, { p: [12, 12.2, 3.2], look: [12, 14, 1.1], a: 'DRM-501', u: 'gd', fov: 0.6, size: 0.6 });
  camera(F, L, { p: [-1.2, 11.5, 3.4], look: [-1.2, 9, 0.8], a: 'GWN-501', u: 'gd', fov: 0.9, size: 0.6 });
  /* solvent recovery: column, condenser, scrubber, gas detectors, tank farm */
  column(F, L, { at: [36, -2, 0], r: 0.8, h: 14, a: 'DC-401', u: 'srp', heat: tmp('DC-401', 'top_temp', 65), trays: 7, cond: false });
  hx(F, L, { at: [40, -2, 11], len: 4, r: 0.6, a: 'CN-401', u: 'srp' }); pipe(L, [[36, -2, 14.7], [36, -2, 15.4], [38, -2, 15.4], [38, -2, 12.6]], { a: 'CN-401', u: 'srp', flow: 'steam' });
  mkLine(L)([[38.5, -3, 0], [38.5, -3, 11], [41.5, -3, 11], [41.5, -3, 0]], 0.2, C.struct, { u: 'srp' });
  column(F, L, { at: [44, 4, 0], r: 0.5, h: 7, a: 'SCR-401', u: 'srp', trays: 3, cond: false, col: [200, 200, 160] });
  bund(F, { x0: 30, y0: 8, x1: 48, y1: 20, u: 'srp' });
  [[33, 11], [37, 11], [41, 11], [45, 11], [33, 16.5], [37, 16.5], [41, 16.5]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.4, h: 4, roof: 0.4, col: C.white, u: 'srp' }));
  [[31, 9], [47, 19], [34, -5]].forEach(([x, y]) => { mkLine(L)([[x, y, 0], [x, y, 2]], 0.08, C.dark, { a: 'GD-401', u: 'srp' }); box(F, { c: [x, y, 2], s: [0.3, 0.3, 0.4], col: C.yellow, a: 'GD-401', u: 'srp' }); });
  pipe(L, [[26, 0, 5], [32, -2, 5], [35.2, -2, 5]], { u: 'srp', flow: 'chem', col: C.steel });
  /* utility block */
  chiller(F, L, { at: [-28, -20, 0], a: 'CH-601', u: 'util' }); chiller(F, L, { at: [-20, -20, 0], a: 'BR-601', u: 'util' });
  hVessel(F, L, { at: [-8, -21, 2], len: 6, r: 1.4, a: 'BL-601', u: 'util', col: [190, 120, 90] }); chimney(F, { at: [-12, -25, 0], h: 15, r: 0.7, a: 'BL-601', u: 'util' });
  [2, 4].forEach(x => tank(F, L, { at: [x, -20, 0], r: 0.6, h: 3, roof: 0.3, col: C.white, a: 'NG-601', u: 'util' })); tank(F, L, { at: [6.5, -20, 0], r: 0.9, h: 3.4, roof: 0.4, col: [160, 190, 210], a: 'NG-601', u: 'util' });
  coolingTower(F, L, { at: [14, -21, 0], cells: 2, a: 'CT-601', u: 'util' });
  transformer(F, L, { at: [24, -20, 0], a: 'TR-601', u: 'util' });
  [[32, -22, 2.2, 3], [37, -22, 2.2, 3], [42, -22, 1.6, 4]].forEach(([x, y, r, h]) => tank(F, L, { at: [x, y, 0], r, h, roof: 0.2, col: [180, 190, 170], a: 'ETP-701', u: 'etp' }));
  column(F, L, { at: [46, -22, 0], r: 0.9, h: 9, a: 'ETP-701', u: 'etp', trays: 3, cond: false });
  pipe(L, [[-8, -19.5, 3.4], [-8, -9, 8], [-34, -9, 8], [-34, 0, 8]], { a: 'BL-601', u: 'util', col: [220, 200, 160], flow: 'steam' });
  pipe(L, [[-28, -18, 1.5], [-28, -9.5, 7], [-16, -9.5, 7], [-16, -2, Z1 + 1]], { a: 'CH-601', u: 'util', col: [79, 179, 217], flow: 'chw' });
}
function dyn(F, L, t, V, motion) {
  RX.forEach(([a, x, r]) => reactorDyn(F, L, t, { at: [x, 0, Z1 - 1.3], r, h: r * 1.8, a, u: 'rx', rpm: 70, motion }));
  ['CF-201', 'CF-202'].forEach((a, i) => centrifugeDyn(F, t, { at: [2, i ? 2.5 : -2, 0], r: 1.1, a, u: 'iso', rpm: 200, motion }));
  /* rotary cone dryer tumbles end over end */
  const th = motion ? t * V.r('RCVD-301', 'speed', 6) / 60 * Math.PI * 2 * 0.6 : 0.3; const c = Math.cos(th), s = Math.sin(th);
  const ax = [0, -s, c]; const o = add(RCV, [0, s * 1.6, -c * 1.6]);
  lathe(F, { o, ax, prof: [[0.2, 0], [1.4, 1.4], [1.4, 1.8], [0.2, 3.2]], seg: 14, cap0: true, cap1: true, col: C.steel, a: 'RCVD-301', u: 'dry', cut: true, heat: tmp('RCVD-301', 'jacket_temp', 60) });
  cyl(F, add(RCV, [-1.9, 0, 0]), add(RCV, [1.9, 0, 0]), 0.12, { col: C.dark, a: 'RCVD-301', u: 'dry' }, 6);
  coolingTowerDyn(F, L, t, { at: [14, -21, 0], cells: 2, a: 'CT-601', u: 'util', rpm: motion ? 3 : 0 });
}
const led = st => st === 'bad' ? '#e5484d' : st === 'warn' ? '#f5a524' : '#30a46c';
const marks = (V, t, cut) => [...[[31, 9], [47, 19], [34, -5]].map(([x, y]) => ({ p: [x, y, 2.5], kind: 'led', r: 0.15, col: led(V.st('GD-401')) })),
  { p: [-29.2, 0.9, Z1 + 2.2], kind: 'glow', r: 0.9, fill: 'url(#tw-blue)', o: 0.6 + 0.3 * Math.abs(Math.sin(t * 3)) },
  ...(cut ? [] : [{ p: [-12, -25, 16], kind: 'steam', r: 1.2, o: 0.35 }, { p: [14, -21, 7], kind: 'steam', r: 2.4 + 0.4 * Math.sin(t), o: 0.35 }])];
const board = {
  title: '3D twin · API plant block B · reactors to dried, milled powder · live', note: '3D model of the block and its yards from the layout (pipe routes simplified); values from the DCS, PAT, EMS and BMS. Cutaway opens reactors, the ANFD and the dryers at their live temperature.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.55, tmax: 120, shadows: false,
  views: { all: { label: 'Plant', distK: 0.78 }, rx: { label: 'Reactors', assets: ['R-101', 'R-102', 'R-103', 'R-104', 'PAT-101'], distK: 1.2, pitch: 0.35 }, iso: { label: 'Isolation', assets: ['CF-201', 'CF-202', 'ANFD-201'], distK: 1.5 },
    dry: { label: 'Drying', assets: ['VTD-301', 'RCVD-301', 'MM-301'], distK: 1.4 }, gd: { label: 'Grade D', assets: ['AHU-501', 'AHU-502', 'DRM-501', 'GWN-501'], distK: 1.2 }, srp: { label: 'SRP', assets: ['DC-401', 'CN-401', 'SCR-401', 'GD-401'], distK: 1.0 },
    util: { label: 'Utilities', assets: ['CH-601', 'BR-601', 'BL-601', 'NG-601', 'CT-601', 'TR-601'], distK: 0.95 }, etp: { label: 'ETP', assets: ['ETP-701'], distK: 1.3 } },
  tags: { rx: 'Reactor bay', iso: 'Isolation suite', dry: 'Drying suite', gd: 'Grade D powder room', srp: 'Solvent recovery and tank farm', util: 'Utility block', etp: 'ETP, stripper, MEE (ZLD)' },
  calls: {
    all: [['R-102', 'mass_temp', 'R-102 mass temp'], ['PAT-101', 'impurity', 'R-101 impurity (Raman)'], ['CF-202', 'vibration', 'CF-202 vibration'], ['RCVD-301', 'dry_time', 'RCVD dry time'], ['DC-401', 'purity', 'Methanol purity'], ['CH-601', 'cop', 'Chiller COP']],
    rx: [['R-101', 'mass_temp', 'R-101 mass'], ['PAT-101', 'conversion', 'Conversion (Raman)'], ['PAT-101', 'impurity', 'Impurity'], ['R-102', 'mass_temp', 'R-102 mass'], ['R-102', 'jacket_temp', 'R-102 jacket'], ['R-103', 'ph', 'R-103 pH']],
    iso: [['CF-201', 'vibration', 'CF-201 vibration'], ['CF-202', 'vibration', 'CF-202 vibration'], ['CF-202', 'cake_lod', 'CF-202 cake LOD'], ['ANFD-201', 'lod', 'ANFD LOD'], ['ANFD-201', 'vacuum', 'ANFD vacuum']],
    dry: [['VTD-301', 'lod', 'Tray dryer LOD'], ['RCVD-301', 'dry_time', 'RCVD dry time'], ['RCVD-301', 'lod', 'RCVD LOD'], ['RCVD-301', 'vacuum', 'RCVD vacuum'], ['MM-301', 'current', 'Mill current']],
    gd: [['AHU-501', 'room_dp', 'Milling room dP'], ['AHU-502', 'rh', 'Packing room RH'], ['DRM-501', 'label_ok', 'Drum labels'], ['GWN-501', 'ppe_viol', 'PPE violations']],
    srp: [['DC-401', 'dp', 'Column dP'], ['DC-401', 'purity', 'Methanol purity'], ['CN-401', 'vent_temp', 'Vent temp'], ['SCR-401', 'vent_hcl', 'Vent HCl'], ['GD-401', 'lel', 'Solvent LEL']],
    util: [['CH-601', 'cop', 'Chiller COP'], ['BR-601', 'supply_temp', 'Brine supply'], ['BL-601', 'pressure', 'Steam pressure'], ['NG-601', 'purity', 'N₂ purity'], ['CT-601', 'approach', 'Tower approach'], ['TR-601', 'pf', 'Power factor']],
    etp: [['ETP-701', 'cod_in', 'COD in'], ['ETP-701', 'mee_steam', 'MEE economy'], ['ETP-701', 'zld_recovery', 'ZLD recovery']],
  },
  info: { all: ['API plant · block B', 'Four reactors run the synthesis with a Raman probe on R-101; the product is spun in two centrifuges or the ANFD, dried in the tray or rotary cone dryer and milled in the Grade D room. Methanol is recovered in the SRP; effluent goes to zero liquid discharge.',
    [['PAT-101', 'conversion', 'R-101 conversion'], ['R-102', 'mass_temp', 'R-102 mass temp'], ['CF-202', 'vibration', 'CF-202 vibration'], ['RCVD-301', 'dry_time', 'RCVD dry time'], ['DC-401', 'purity', 'Methanol purity'], ['ETP-701', 'zld_recovery', 'ZLD recovery']]] },
  flows: [['Process', 'chem'], ['Steam', 'steam'], ['Chilled water', 'chw']],
  watch: { all: 'Mass temperature running away from the jacket on a glass-lined reactor is a dosing or fouling problem, not the chiller. Centrifuge vibration rising through a spin is an uneven cake: stop and re-slurry. Column dP rising with purity falling is flooding.' },
};
export default twinBoards({ 'twin-api': board });
