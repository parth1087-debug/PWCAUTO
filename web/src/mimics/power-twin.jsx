/* Power: the whole 100 MW coal unit as one clean 3D twin, laid out as the process runs.
   Back row: coal yard and gallery to the bunkers, five bowl mills, the two-pass boiler with the steam drum on top,
   then the regenerative air preheater, FD and PA fans, ESP, ID fans and stack.
   Front row: HP, IP and LP turbines, generator and exciter on the pedestal over the condenser, the six turbine
   extractions to the HP heaters, deaerator and LP heaters, BFPs and CEPs, the cooling tower and the GT to the grid.
   Cutaway is on by default: it opens the boiler (burners, water walls, platen and final SH, reheater, LTSH and
   economiser), the air preheater rotor, the turbine casings with their blade rows, the generator and the condenser.
   No see-through steel frames: only the plant itself. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, tube, mkLine, frac } from './twin-geo.js';
import { coolingTower, coolingTowerDyn, transformer, switchgear, pump } from './twin-kit.js';
import { bowlMill, coalPile, gallery, hVessel, fan, chimney, ashSilo, switchyard } from './twin-energy.js';
import { building, office, lawn, pad, road, rail, wagon, treeRow, tree, parking, gate, tanker, stripe } from './twin-site.js';

/* ---------------- layout ---------------- */
const MILLS = [['MILL-A', -14, 11], ['MILL-B', -7, 13.5], ['MILL-C', 0, 16], ['MILL-D', 7, 18.5], ['MILL-E', 14, 21]];
const CTF = ['CTF-1', 'CTF-2', 'CTF-3', 'CTF-4', 'CTF-5', 'CTF-6'];
const CTX = 32, CTY = -28;
const FX0 = -38, FX1 = -22, FY = 8, FH = 52; // furnace
const BX0 = -14, BX1 = -2; // back pass
const MX = -48; // mills
const TY = -40, TZ = 11.2; // turbine axis
const HY = -55, DX = -57, DY = -46, DZ = 12.5; // heater row, deaerator beside the HP end
const GAS = [170, 166, 160], AIR = [176, 196, 214], HOTAIR = [214, 170, 140];
const STEAM = [206, 96, 72], RH = [196, 110, 150], EXT = [222, 150, 80], FW = C.water;

function boilerHouse(F, L) {
  const p = mkLine(L); const u = 'boiler';
  /* furnace: bottom ash hopper, casing, corner windboxes and burners */
  quad(F, [[FX0 + 2, -FY + 2, 0.6], [FX1 - 2, -FY + 2, 0.6], [FX1, -FY, 4], [FX0, -FY, 4]], { col: [150, 146, 138], a: 'FUR-01', u });
  quad(F, [[FX1 - 2, FY - 2, 0.6], [FX0 + 2, FY - 2, 0.6], [FX0, FY, 4], [FX1, FY, 4]], { col: [150, 146, 138], a: 'FUR-01', u });
  box(F, { c: [(FX0 + FX1) / 2, 0, 4], s: [FX1 - FX0, 2 * FY, FH - 4], col: [204, 198, 186], a: 'WW-01', u, cut: true, heat: V => V.r('FUR-01', 'fegt', 1050) * 0.62 });
  [[FX0, -FY], [FX1, -FY], [FX1, FY], [FX0, FY]].forEach(([x, y]) => {
    box(F, { c: [x, y, 9], s: [1.6, 1.6, 14], col: [150, 132, 110], a: 'FUR-01', u });
    [11.5, 15.5, 19.5].forEach(z => cyl(F, [x, y, z], [x + (x < -30 ? 1.6 : -1.6), y + (y < 0 ? 1.6 : -1.6), z], 0.34, { col: C.dark, a: 'FUR-01', u }, 6));
  });
  /* horizontal pass, back pass with its hopper, penthouse roof */
  box(F, { c: [(FX1 + BX0) / 2, 0, 40], s: [BX0 - FX1, 2 * FY, 12], col: [198, 192, 180], a: 'SH-01', u, cut: true, heat: V => V.r('FUR-01', 'fegt', 1050) * 0.5 });
  box(F, { c: [(BX0 + BX1) / 2, 0, 12], s: [BX1 - BX0, 2 * FY, 40], col: [194, 190, 180], a: 'ECO-01', u, cut: true, heat: V => V.r('ECO-01', 'gas_in', 600) * 0.6 });
  quad(F, [[BX0 + 3, -4, 7], [BX1 - 3, -4, 7], [BX1, -FY, 12], [BX0, -FY, 12]], { col: [160, 156, 150], a: 'ECO-01', u });
  quad(F, [[BX1 - 3, 4, 7], [BX0 + 3, 4, 7], [BX0, FY, 12], [BX1, FY, 12]], { col: [160, 156, 150], a: 'ECO-01', u });
  box(F, { c: [(FX0 + BX1) / 2, 0, FH], s: [BX1 - FX0 + 1, 2 * FY + 1, 2.4], col: [150, 156, 164], a: 'BLR-01', u, cut: true, heat: () => 300 });

  /* inside the furnace: platen superheater hanging from the roof */
  for (let k = 0; k < 6; k++) { const x = -34 + k * 1.6; quad(F, [[x, -6, FH - 1], [x, 6, FH - 1], [x, 6, 36], [x, -6, 36]], { col: [214, 120, 80], a: 'SH-01', u, heat: V => V.r('SH-01', 'metal_temp', 560) }); }
  /* horizontal pass: final SH then reheater pendants */
  for (let k = 0; k < 3; k++) { const x = -21 + k * 0.9; quad(F, [[x, -6.5, 51], [x, 6.5, 51], [x, 6.5, 42], [x, -6.5, 42]], { col: [196, 70, 60], a: 'SH-01', u, heat: V => V.r('SH-01', 'metal_temp', 565) }); }
  for (let k = 0; k < 3; k++) { const x = -17.4 + k * 0.9; quad(F, [[x, -6.5, 51], [x, 6.5, 51], [x, 6.5, 42], [x, -6.5, 42]], { col: [176, 96, 150], a: 'RH-01', u, heat: V => V.r('RH-01', 'metal_temp', 555) }); }
  /* back pass: LTSH banks over the economiser banks */
  for (let k = 0; k < 4; k++) box(F, { c: [(BX0 + BX1) / 2, 0, 39 + k * 2.2], s: [BX1 - BX0 - 1.2, 2 * FY - 1.4, 0.5], col: [214, 150, 90], a: 'SH-01', u, heat: () => 450 });
  for (let k = 0; k < 6; k++) box(F, { c: [(BX0 + BX1) / 2, 0, 19 + k * 2.2], s: [BX1 - BX0 - 1.2, 2 * FY - 1.4, 0.45], col: [110, 150, 186], a: 'ECO-01', u, heat: V => V.r('ECO-01', 'fw_out', 300) });

  /* steam drum on top, downcomers at the corners, bottom ring header and risers */
  hVessel(F, L, { at: [-30, 0, FH + 5], len: 14, r: 1.4, a: 'BLR-01', u, col: [186, 192, 200] });
  [[FX0 - 0.6, -FY - 0.6], [FX1 + 0.6, -FY - 0.6], [FX1 + 0.6, FY + 0.6], [FX0 - 0.6, FY + 0.6]].forEach(([x, y]) =>
    tube(F, { path: [[x < -30 ? -36 : -24, y * 0.12, FH + 4.4], [x, y, FH + 3], [x, y, 4.2]], r: 0.42, col: [120, 128, 140], a: 'BLR-01', u }));
  tube(F, { path: [[FX0 - 0.6, -FY - 0.6, 4.2], [FX1 + 0.6, -FY - 0.6, 4.2], [FX1 + 0.6, FY + 0.6, 4.2], [FX0 - 0.6, FY + 0.6, 4.2], [FX0 - 0.6, -FY - 0.6, 4.2]], r: 0.5, col: [120, 128, 140], a: 'WW-01', u });
  [-26, -30, -34].forEach(x => [-5, 5].forEach(y => tube(F, { path: [[x, y, FH + 2.4], [x, y * 0.2, FH + 4]], r: 0.3, col: [150, 156, 164], a: 'BLR-01', u })));

  /* flue gas path through the boiler (shows in cutaway) */
  p([[-30, 0, 12], [-30, 0, 47], [-18, 0, 47], [(BX0 + BX1) / 2, 0, 47], [(BX0 + BX1) / 2, 0, 9]], 0.9, GAS, { a: 'FUR-01', u, flow: 'gasf' });
}

function airAndGas(F, L) {
  const p = mkLine(L); const u = 'flue';
  /* duct from the back pass to the air preheater */
  box(F, { c: [-8, 0, 3.4], s: [5, 5, 3.6], col: [176, 172, 164], a: 'ECO-01', u: 'boiler' });
  tube(F, { path: [[-5.5, 0, 5.2], [2, 0, 5.2], [3, 0, 12.6]], r: 1.6, col: [176, 172, 164], a: 'APH-01', u });
  /* regenerative air preheater: casing (cutaway) over a rotor of heating baskets */
  lathe(F, { o: [6, 0, 1.2], prof: [[4.6, 0], [4.6, 11]], seg: 16, cap0: true, cap1: true, col: [188, 180, 168], a: 'APH-01', u, cut: true, heat: V => V.r('APH-01', 'gas_in', 330) });
  lathe(F, { o: [6, 0, 2.4], prof: [[4.0, 0], [4.0, 4.2]], seg: 16, stripe: 2, col: [160, 120, 96], a: 'APH-01', u, cap1: true, heat: () => 200 });
  lathe(F, { o: [6, 0, 6.8], prof: [[4.0, 0], [4.0, 4.6]], seg: 16, stripe: 2, col: [196, 120, 80], a: 'APH-01', u, cap1: true, heat: V => V.r('APH-01', 'gas_in', 330) });
  cyl(F, [6, 0, 1.2], [6, 0, 13.4], 0.5, { col: C.dark, a: 'APH-01', u }, 10);
  p([[3, 0, 13], [6, 0, 12], [8, 0, 3], [12, 0, 6]], 0.9, GAS, { a: 'APH-01', u, flow: 'gasf' });
  /* ESP: three fields with hoppers, no frame */
  for (let i = 0; i < 3; i++) {
    const x = 16 + i * 5.2;
    box(F, { c: [x, 0, 5], s: [5, 11, 9], col: [172, 180, 188], a: 'ESP-01', u, heat: () => 140 });
    box(F, { c: [x, 0, 14], s: [4.4, 10, 1.2], col: [124, 130, 136], a: 'ESP-01', u });
    [-2.6, 2.6].forEach(dy => lathe(F, { o: [x, dy, 1.2], prof: [[0.3, 0], [1.8, 3.8]], seg: 4, rot: Math.PI / 4, col: [150, 156, 162], a: 'ESP-01', u }));
    [-4.6, 4.6].forEach(dy => box(F, { c: [x, dy, 0], s: [0.7, 0.7, 5], col: C.concrete, u }));
  }
  tube(F, { path: [[10, 0, 4.5], [12, 0, 7.5], [13.4, 0, 8.5]], r: 1.4, col: [176, 172, 164], a: 'ESP-01', u });
  p([[12, 0, 8.5], [34, 0, 8.5]], 0.9, GAS, { a: 'ESP-01', u, flow: 'gasf' });
  /* ID fans and stack */
  fan(F, L, { at: [38, -5, 0], rot: Math.PI / 2, a: 'ID-A', u, s: 1.4 }); fan(F, L, { at: [38, 5, 0], rot: Math.PI / 2, a: 'ID-B', u, s: 1.4 });
  tube(F, { path: [[31.6, 0, 8.5], [35, 0, 8.5], [36, -5, 3]], r: 1.1, col: [176, 172, 164], a: 'ID-A', u });
  tube(F, { path: [[35, 0, 8.5], [36, 5, 3]], r: 1.1, col: [176, 172, 164], a: 'ID-B', u });
  tube(F, { path: [[40, -5, 2.4], [44, 0, 3.2], [46, 0, 3.2]], r: 1.1, col: [176, 172, 164], a: 'STK-01', u });
  tube(F, { path: [[40, 5, 2.4], [44, 0, 3.2]], r: 1.1, col: [176, 172, 164], a: 'STK-01', u });
  p([[35, 0, 8.5], [36.5, -5, 3], [40, -5, 2.4], [44, 0, 3.2], [48, 0, 3.2], [48, 0, 20]], 0.7, GAS, { a: 'ID-A', u, flow: 'gasf' });
  chimney(F, { at: [48, 0, 0], h: 82, r: 3.6, a: 'STK-01', u });
  /* FD fans (air to the APH, hot secondary air to the windboxes), PA fans (hot primary air to the mills) */
  [['FD-A', -14], ['FD-B', -20]].forEach(([id, y]) => { fan(F, L, { at: [2, y, 0], a: id, u, s: 1.2, col: [120, 160, 130] }); p([[2, y + 1.4, 2.2], [5, -4.4, 2.6]], 0.7, AIR, { a: id, u, flow: 'air' }); });
  [['PA-A', 14], ['PA-B', 20]].forEach(([id, y]) => { fan(F, L, { at: [2, y, 0], a: id, u, s: 1.1, col: [176, 152, 110] }); p([[2, y - 1.4, 2.2], [5, 4.4, 2.6]], 0.6, AIR, { a: id, u, flow: 'air' }); });
  p([[6, -3, 12.4], [6, -11, 16], [-21, -11, 16], [-21, -9, 16]], 0.9, HOTAIR, { a: 'FD-A', u, flow: 'hotair' });
  p([[6, 3, 12.4], [6, 11, 6], [MX, 11, 6], [MX, 9, 3]], 0.7, HOTAIR, { a: 'PA-A', u, flow: 'hotair' });
  /* ash: ESP hoppers and bottom ash to the silo */
  ashSilo(F, L, { at: [22, 20, 0], a: 'ASH-01', u: 'ash' });
  p([[16, 3, 1.3], [26.4, 3, 1.3], [22, 17, 16]], 0.3, C.steel, { a: 'ASH-01', u: 'ash', flow: 'ash' });
  p([[-30, 6, 0.8], [-30, 24, 0.8], [19, 24, 0.8], [20, 21, 6]], 0.3, C.steel, { a: 'ASH-01', u: 'ash', flow: 'ash' });
}

function coal(F, L) {
  const p = mkLine(L); const u = 'coal';
  coalPile(F, { at: [-94, 0], len: 24, w: 12, h: 6.5, a: 'CHP-01', u });
  box(F, { c: [-74, 0, 0], s: [7, 7, 11], col: [182, 178, 170], a: 'CHP-01', u });
  gallery(F, L, { from: [-82, 0, 1.6], to: [-77.5, 0, 9.6], a: 'CHP-01', u });
  gallery(F, L, { from: [-70.5, 0, 10], to: [MX - 4, 0, 38], a: 'CHP-01', u });
  /* bunker bay on concrete columns, one bunker per mill */
  box(F, { c: [MX, 0, 26], s: [8, 36, 13], col: [160, 166, 174], a: 'CHP-01', u });
  [-17.5, -6, 6, 17.5].forEach(y => [-3.6, 3.6].forEach(dx => box(F, { c: [MX + dx, y, 0], s: [0.9, 0.9, 26], col: C.concrete, u })));
  MILLS.forEach(([id, y, zb]) => {
    lathe(F, { o: [MX, y, 18], prof: [[0.5, 0], [2.6, 5], [2.6, 8]], seg: 14, col: [140, 146, 154], a: 'CHP-01', u });
    p([[MX, y, 18], [MX, y, 5.6]], 0.35, C.steel, { a: id, u, flow: 'coal' });
    bowlMill(F, L, { at: [MX, y, 0], a: id, u, to: [FX0 - 0.8, y * 0.42, zb] });
  });
}

function turbineIsland(F, L) {
  const p = mkLine(L); const u = 'tg';
  /* pedestal deck on solid columns */
  box(F, { c: [-20, TY, 8.2], s: [54, 11, 1], col: C.concrete, u });
  [-45, -35, -25, -15, -5, 5].forEach(x => [TY - 4.6, TY + 4.6].forEach(y => box(F, { c: [x, y, 0], s: [1.1, 1.1, 8.2], col: C.concrete, u })));
  /* HP, IP and LP casings (cutaway) with the shaft and blade rows inside */
  const ax = [1, 0, 0];
  lathe(F, { o: [-45, TY, TZ], ax, prof: [[1.1, 0], [1.7, 1], [1.9, 4.6], [1.3, 6]], seg: 18, cap0: true, cap1: true, col: [206, 146, 76], a: 'TG-01', u, cut: true, heat: () => 520 });
  lathe(F, { o: [-37, TY, TZ], ax, prof: [[1.3, 0], [2.1, 1.2], [2.3, 6.6], [1.5, 8]], seg: 18, cap0: true, cap1: true, col: [206, 146, 76], a: 'TG-01', u, cut: true, heat: () => 430 });
  box(F, { c: [-20, TY, 9.2], s: [12, 8, 5.4], col: [96, 132, 160], a: 'TG-01', u, cut: true, heat: () => 70 });
  lathe(F, { o: [-26, TY, TZ], ax, prof: [[2.6, 0], [2.6, 12]], seg: 14, col: [96, 132, 160], a: 'TG-01', u, cut: true, heat: () => 70 });
  cyl(F, [-46, TY, TZ], [4.5, TY, TZ], 0.35, { col: C.steel, a: 'TG-01', u }, 10);
  const blades = (x, r, col) => lathe(F, { o: [x, TY, TZ], ax, prof: [[r, 0], [r, 0.34]], seg: 10, cap0: true, cap1: true, col, a: 'TG-01', u });
  for (let k = 0; k < 4; k++) blades(-44.2 + k * 1.2, 1.05 + k * 0.12, C.copper);
  for (let k = 0; k < 5; k++) blades(-35.8 + k * 1.3, 1.3 + k * 0.15, C.copper);
  for (let k = 0; k < 3; k++) [-1, 1].forEach(sd => blades(-20 + sd * (1 + k * 1.6), 1.5 + k * 0.4, [190, 140, 70]));
  /* generator (stator casing in cutaway, rotor and winding inside) and exciter */
  lathe(F, { o: [-11, TY, TZ], ax, prof: [[1.5, -0.4], [2.7, 0], [2.7, 9], [1.5, 9.4]], seg: 16, cap0: true, cap1: true, col: [64, 118, 96], a: 'GEN-01', u, cut: true, heat: V => V.r('GEN-01', 'stator_temp', 80) });
  lathe(F, { o: [-10.4, TY, TZ], ax, prof: [[2.2, 0], [2.2, 7.8]], seg: 16, stripe: 2, stripeCol: [120, 80, 40], col: C.copper, a: 'GEN-01', u, heat: V => V.r('GEN-01', 'stator_temp', 80) });
  cyl(F, [-10.6, TY, TZ], [-2.4, TY, TZ], 1.2, { col: [86, 92, 104], a: 'GEN-01', u }, 14);
  cyl(F, [-1, TY, TZ], [2.6, TY, TZ], 1.1, { col: [70, 104, 140], a: 'GEN-01', u }, 14);
  box(F, { c: [-6.5, TY - 3.6, 6.6], s: [3, 1.6, 2.2], col: [64, 118, 96], a: 'GEN-01', u });
  /* condenser under the LP turbine (cutaway shows the tube bundle) */
  box(F, { c: [-20, TY, 0.6], s: [11, 9, 6.6], col: [124, 152, 172], a: 'COND-01', u, cut: true, heat: V => 30 + V.r('COND-01', 'back_pressure', 9) * 1.5 });
  for (let k = 0; k < 7; k++) cyl(F, [-25.2, TY - 3.4 + k * 1.1, 2 + (k % 2) * 1.6], [-14.8, TY - 3.4 + k * 1.1, 2 + (k % 2) * 1.6], 0.36, { col: C.water, a: 'COND-01', u }, 8);
  [-1, 1].forEach(sx => box(F, { c: [-20 + sx * 6, TY, 1.2], s: [1, 6, 4], col: [96, 134, 164], a: 'COND-01', u }));

  /* main steam, cold and hot reheat, IP-LP crossover */
  p([[-19, -FY - 1, FH + 1], [-19, -FY - 1.4, 20], [-19, -36, 20], [-46.5, -36, 20], [-46.5, TY, 20], [-46.5, TY, TZ + 1]], 0.55, STEAM, { a: 'BLR-01', u: 'boiler', flow: 'steam' });
  cyl(F, [-19, -FY - 1.4, 42], [-19, -FY - 1.4, 39.6], 0.9, { col: [150, 156, 166], a: 'ATT-01', u: 'boiler' }, 10);
  p([[-38.6, TY + 1.4, TZ + 1.4], [-38.6, TY + 1.4, 22], [-38.6, -34, 22], [-16.5, -34, 22], [-16.5, -FY - 1.4, 22], [-16.5, -FY - 1.4, 46]], 0.45, RH, { a: 'RH-01', u: 'boiler', flow: 'crh' });
  p([[-14.5, -FY - 1, 50], [-14.5, -FY - 1.4, 24], [-14.5, -32, 24], [-35.6, -32, 24], [-35.6, TY + 1.8, 24], [-35.6, TY + 1.8, TZ + 1.8]], 0.5, STEAM, { a: 'RH-01', u: 'boiler', flow: 'steam' });
  p([[-29.6, TY, TZ + 2], [-29.6, TY, TZ + 5], [-22, TY, TZ + 5], [-22, TY, TZ + 2.6]], 0.6, STEAM, { a: 'TG-01', u, flow: 'steam' });
}

/* turbine extractions: [label, from x on the casing, heater asset, heater centre] */
const EXTS = [['Ext 1 · HP', -42, 'HPH-6', [-45, HY, 3.2]], ['Ext 2 · CRH', -39, 'HPH-5', [-38.5, HY, 3.2]], ['Ext 3 · IP', -32, 'DEA-01', [DX + 1.5, DY, DZ]],
  ['Ext 4 · LP', -24, 'LPH-3', [-23.5, HY, 3]], ['Ext 5 · LP', -18.5, 'LPH-2', [-18, HY, 3]], ['Ext 6 · LP', -15.6, 'LPH-1', [-12.5, HY, 3]]];
function feedCycle(F, L) {
  const p = mkLine(L); const u = 'feed';
  hVessel(F, L, { at: [-45, HY, 3.2], len: 5, r: 1.0, a: 'HPH-6', u, col: [200, 172, 140], heat: V => V.r('HPH-6', 'fw_out', 245) });
  hVessel(F, L, { at: [-38.5, HY, 3.2], len: 5, r: 1.0, a: 'HPH-5', u, col: [200, 172, 140], heat: V => V.r('HPH-5', 'fw_out', 215) });
  [DX - 4, DX + 4].forEach(x => [DY - 1.2, DY + 1.2].forEach(y => box(F, { c: [x, y, 0], s: [0.8, 0.8, DZ - 2.4], col: C.concrete, u })));
  box(F, { c: [DX, DY, DZ - 2.4], s: [10, 4, 0.5], col: C.concrete, u });
  hVessel(F, L, { at: [DX, DY, DZ], len: 9, r: 1.6, a: 'DEA-01', u, col: [212, 216, 220] });
  cyl(F, [DX + 2, DY, DZ + 1.4], [DX + 2, DY, DZ + 4], 0.9, { col: [196, 200, 206], a: 'DEA-01', u }, 12);
  [['LPH-3', -23.5], ['LPH-2', -18], ['LPH-1', -12.5]].forEach(([id, x]) => hVessel(F, L, { at: [x, HY, 3], len: 4, r: 0.8, a: id, u, col: [190, 198, 204], heat: V => V.r(id, 'fw_out', 120) }));
  EXTS.forEach(([, xt, id, h]) => { const top = h[2] + (id === 'DEA-01' ? 1.6 : 1.0); p([[xt, TY - 1.8, TZ - 0.8], [xt, TY - 7, TZ - 0.8], [xt, TY - 7, top + 1.2], [h[0], TY - 7, top + 1.2], [h[0], h[1], top + 1.2], [h[0], h[1], top]], 0.38, EXT, { a: id, u, flow: 'ext' }); });
  /* pumps */
  [['BFP-A', -60], ['BFP-B', -55], ['BFP-C', -50]].forEach(([id, x]) => pump(F, L, { at: [x, -62, 0], a: id, u, s: 2.2, col: id === 'BFP-C' ? [120, 130, 150] : C.blue }));
  [['CEP-A', -14], ['CEP-B', -10]].forEach(([id, x]) => pump(F, L, { at: [x, -47.5, 0], a: id, u, s: 1.4, col: C.teal }));
  /* condensate: hotwell, CEP, LPH-1, 2, 3, up to the deaerator */
  p([[-14.6, -45, 1], [-14, -47.5, 1], [-11, -50, 1.6], [-10.5, HY + 2.4, 1.2], [-25.6, HY + 2.4, 1.2], [-25.6, -57.6, 1.2], [DX + 5.4, -57.6, 1.2], [DX + 5.4, DY, 1.2], [DX + 5.4, DY, DZ], [DX + 4.6, DY, DZ]], 0.32, [120, 190, 220], { a: 'CEP-A', u, flow: 'water' });
  /* feedwater: deaerator to the BFPs, HPH-5, HPH-6 and up to the economiser */
  p([[DX - 2, DY, DZ - 1.6], [DX - 2, DY, 1.2], [-55, DY, 1.2], [-55, -60.6, 1.2]], 0.36, FW, { a: 'DEA-01', u, flow: 'water' });
  p([[-50, -60.6, 1.4], [-50, HY - 1.6, 1.4], [-36, HY - 1.6, 1.4], [-36, HY, 2.2], [-48, HY, 2.2], [-49.5, HY, 2.2], [-49.5, -25, 2.2], [-6, -25, 2.2], [-6, -FY - 0.6, 2.2], [-6, -FY - 0.6, 24]], 0.4, FW, { a: 'BFP-A', u, flow: 'water' });
  p([[-2.6, FY - 2, 33], [-2.6, FY + 1, 33], [-2.6, FY + 1, FH + 2], [-24, 2, FH + 5]], 0.38, FW, { a: 'ECO-01', u: 'boiler', flow: 'water' });
}

function coolingAndPower(F, L) {
  const p = mkLine(L);
  coolingTower(F, L, { at: [CTX, CTY, 0], cells: 6, a: 'CT-01', u: 'cw' });
  [['CWP-A', 24, -33], ['CWP-B', 24, -37]].forEach(([id, x, y]) => pump(F, L, { at: [x, y, 0], rot: Math.PI, a: id, u: 'cw', s: 2.0, col: C.teal }));
  p([[CTX - 2.2, CTY - 2.4, 0.8], [26, -33, 1], [21, -33, 1.2], [-13, -33, 1.2], [-14.4, TY - 1, 3]], 0.6, C.water, { a: 'CWP-A', u: 'cw', flow: 'water' });
  p([[-25.6, TY + 1, 3], [-27, -31, 3.6], [-27, -24, 3.6], [CTX + 5 * 4.4 + 3, -24, 3.6], [CTX + 5 * 4.4 + 3, CTY, 4.6]], 0.6, [224, 150, 110], { a: 'CT-01', u: 'cw', flow: 'hot' });
  /* generator bus duct to GT, UAT and the 6.6 kV board, GT to the switchyard */
  transformer(F, L, { at: [12, -48, 0], a: 'GT-01', u: 'elec', s: 2.2 });
  transformer(F, L, { at: [12, -58, 0], a: 'UAT-01', u: 'elec', s: 1.4 });
  switchgear(F, L, { at: [0, -64, 0], n: 8, a: 'BUS-01', u: 'elec' });
  p([[-6.5, TY - 4.4, 7], [-6.5, -48, 6], [9, -48, 5]], 0.55, [170, 150, 110], { a: 'GEN-01', u: 'elec', flow: 'power' });
  p([[9, -48, 5], [9, -58, 4], [10, -58, 3.6]], 0.35, [170, 150, 110], { a: 'UAT-01', u: 'elec', flow: 'power' });
  p([[13, -58, 3], [5, -64, 2.4]], 0.3, [170, 150, 110], { a: 'BUS-01', u: 'elec', flow: 'power' });
  switchyard(F, L, { at: [34, -60], w: 20, d: 12, bays: 3, a: 'GT-01', ptr: null, u: 'elec' });
  p([[14.4, -48, 5.6], [26, -58, 8]], 0.12, [90, 90, 96], { a: 'GT-01', u: 'elec', flow: 'power' });
}

/* site: lawns, roads, the turbine hall (walls drop in cutaway), control and admin block, coal rake on the siding, trees */
function site(F, L) {
  const u = 'site';
  lawn(F, { x0: -126, y0: -92, x1: 74, y1: 42, u });
  road(F, { from: [-126, -80], to: [74, -80], w: 6, u }); road(F, { from: [-126, 34], to: [74, 34], w: 5, u });
  road(F, { from: [-114, -92], to: [-114, 42], w: 5, u }); road(F, { from: [66, -92], to: [66, 42], w: 5, u });
  road(F, { from: [-70, -77], to: [-70, -69], w: 4, u, dash: false });
  /* paved plant areas around the boiler, flue gas train and turbine hall */
  pad(F, { x0: -60, y0: -14, x1: 56, y1: 28, u: 'flue' });
  pad(F, { x0: 10, y0: -70, x1: 58, y1: -42, u: 'elec' });
  /* turbine hall over the TG, heaters, BFPs and the 6.6 kV board */
  building(F, L, { x0: -68, y0: -70, x1: 9, y1: -27, h: 30, u: 'tg', door: [-60, 6, 7] });
  [-48, -24].forEach(x => stripe(F, x, -69.5, x + 0.3, -28, 'tg'));
  /* central control and admin block, parking and the gate */
  office(F, { x0: -106, y0: -66, x1: -84, y1: -54, h: 8, u });
  parking(F, { x: -105, y: -73.5, n: 8, u });
  gate(F, { at: [-110, -84], u });
  /* coal siding: a rake of loaded wagons behind the coal yard */
  rail(F, { x0: -126, x1: -66, y: -18, u: 'coal' });
  box(F, { c: [-120, -18, 0.2], s: [7, 2.8, 3.4], col: [220, 170, 40], u: 'coal' });
  for (let k = 0; k < 5; k++) wagon(F, { at: [-108.5 + k * 10.6, -18], u: 'coal', a: 'CHP-01' });
  /* fly ash tanker at the ash silo */
  tanker(F, { at: [24, 28.5], u: 'ash' });
  /* trees along the boundary roads */
  treeRow(F, { from: [-122, -88], to: [70, -88], step: 22, u }); treeRow(F, { from: [-122, 39], to: [70, 39], step: 22, u });
  treeRow(F, { from: [-120, -72], to: [-120, 30], step: 22, u }); treeRow(F, { from: [71, -72], to: [71, 30], step: 22, u });
  [[-78, -62], [-78, -52], [-92, -44], [-100, -44]].forEach(at => tree(F, { at, u }));
}
function scene(F, L) { site(F, L); coal(F, L); boilerHouse(F, L); airAndGas(F, L); turbineIsland(F, L); feedCycle(F, L); coolingAndPower(F, L); }
const dyn = (F, L, t, V, motion) => CTF.forEach((id, i) => coolingTowerDyn(F, L, motion ? t + i * 0.7 : i, { at: [CTX + i * 4.4, CTY, 0], cells: 1, a: id, u: 'cw', rpm: V.r(id, 'kw', 50) > 5 ? 3 : 0 }));

/* name tags: shown in close views (near) or always (major plant) */
const LAB = [
  [[-30, 0, FH + 7.6], 'Steam drum', 'BLR-01'], [[-30, 0, 40], 'Platen SH', 'SH-01', 1], [[-20.1, 0, 52.4], 'Final SH', 'SH-01', 1], [[-16.5, 0, 52.4], 'Reheater', 'RH-01', 1],
  [[-8, 0, 47.6], 'LTSH', 'SH-01', 1], [[-8, 0, 31.6], 'Economiser', 'ECO-01', 1], [[-30, 0, 20], 'Furnace', 'FUR-01', 1], [[FX0, -FY, 23.6], 'Burners', 'FUR-01', 1],
  [[-37, 6.8, 30], 'Water walls', 'WW-01', 1], [[-19, -FY - 1.4, 44], 'Attemperator', 'ATT-01', 1],
  [[6, 0, 14.4], 'Air preheater', 'APH-01'], [[2, -17, 5.6], 'FD fans', 'FD-A'], [[2, 17, 5.4], 'PA fans', 'PA-A'], [[21, 0, 16.4], 'ESP', 'ESP-01'],
  [[38, 0, 7], 'ID fans', 'ID-A'], [[48, 0, 86], 'Stack', 'STK-01'], [[MX, 0, 34], 'Bunkers', 'CHP-01', 1], [[MX, -14, 8], 'Mills', 'MILL-A', 1], [[-94, 0, 8.5], 'Coal yard', 'CHP-01', 1],
  [[-42, TY, TZ + 2.8], 'HP', 'TG-01'], [[-33, TY, TZ + 3.4], 'IP', 'TG-01'], [[-20, TY, TZ + 4.4], 'LP', 'TG-01'], [[-6.5, TY, TZ + 3.8], 'Generator', 'GEN-01'], [[0.8, TY, TZ + 2.2], 'Exciter', 'GEN-01', 1],
  [[-20, TY - 5, 4], 'Condenser', 'COND-01', 1], [[DX, DY, DZ + 5.4], 'Deaerator', 'DEA-01'], [[-41.8, HY, 5.4], 'HP heaters', 'HPH-6', 1], [[-18, HY, 5], 'LP heaters', 'LPH-2', 1],
  [[-55, -62, 5.6], 'BFPs', 'BFP-A', 1], [[-12, -47.5, 4.4], 'CEPs', 'CEP-A', 1], [[CTX + 11, CTY, 8], 'Cooling tower', 'CT-01'], [[12, -48, 7.6], 'GT', 'GT-01', 1], [[34, -60, 10], 'Switchyard', 'GT-01', 1],
];
const marks = (V, t, cut, motion) => {
  const flame = V.r('FUR-01', 'flame', 90) / 100; const out = [];
  if (cut) [[-32, -3, 13], [-28, 3, 17], [-32, 3, 21], [-28, -3, 15], [-30, 0, 25]].forEach((q, i) => out.push({ p: q, kind: 'glow', r: 9 * flame * (0.85 + 0.25 * Math.abs(Math.sin(t * 6 + i))), o: 0.95 }));
  for (let k = 0; k < 6; k++) { const f = frac((motion ? t * 0.25 : 0) + k / 6); out.push({ p: [48 + f * 4, 0, 84 + f * 10], kind: 'steam', r: 1.2 + f * 3, o: 0.35 * (1 - f) }); }
  for (let c = 0; c < 6; c++) for (let k = 0; k < 3; k++) { const f = frac((motion ? t * 0.35 : 0) + k / 3 + c * 0.13); out.push({ p: [CTX + c * 4.4, CTY, 6.5 + f * 5], kind: 'steam', r: 1.0 + f * 1.6, o: 0.5 * (1 - f) }); }
  LAB.forEach(([q, label, a, near]) => out.push({ p: q, kind: 'dot', r: 3, col: [70, 78, 92], label, a, near: near ? 0.62 : 0 }));
  EXTS.forEach(([label, xt, id, h]) => out.push({ p: [xt, TY - 7, TZ - 0.8], kind: 'dot', r: 2.6, col: EXT, label, a: id, near: 0.62 }));
  return out;
};

const views = {
  all: { label: 'Unit', distK: 0.78, pitch: 0.46 },
  boiler: { label: 'Boiler', assets: ['BLR-01', 'FUR-01', 'WW-01', 'SH-01', 'RH-01', 'ECO-01', 'ATT-01'], distK: 1.45, yaw: 2.2, pitch: 0.24 },
  flue: { label: 'Air & gas', assets: ['APH-01', 'FD-A', 'FD-B', 'PA-A', 'PA-B', 'ESP-01', 'ID-A', 'ID-B'], distK: 1.1, yaw: 1.95, pitch: 0.4 },
  coal: { label: 'Coal', assets: ['CHP-01', 'MILL-A', 'MILL-B', 'MILL-C', 'MILL-D', 'MILL-E'], distK: 0.8, yaw: -0.6 },
  tg: { label: 'Turbine', assets: ['TG-01', 'GEN-01', 'COND-01'], distK: 1.1, yaw: -0.25, pitch: 0.3 },
  feed: { label: 'Extraction', assets: ['TG-01', 'DEA-01', 'HPH-5', 'HPH-6', 'LPH-1', 'LPH-2', 'LPH-3', 'BFP-A', 'BFP-B', 'BFP-C', 'CEP-A', 'CEP-B'], distK: 0.95, yaw: 0.08, pitch: 0.42 },
  cw: { label: 'CW', assets: ['CT-01', 'CWP-A', 'CWP-B', 'COND-01'], distK: 1.0 },
  elec: { label: 'Power', assets: ['GEN-01', 'GT-01', 'UAT-01', 'BUS-01'], distK: 1.1 },
};
const unit = {
  title: '3D twin · 100 MW coal unit · boiler to grid · live',
  note: '3D model from the unit layout; values from the DCS, CEMS, vibration system and the unit meters. Cutaway (on) opens the boiler, air preheater, turbines, generator and condenser; turn it off for the closed plant.',
  build: scene, dyn, marks, views, yaw: -0.42, pitch: 0.46, tmax: 1200, cutaway: true, shadows: false,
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
    tg: ['Turbine-generator · 100 MW', 'HP, IP and LP turbines on one shaft with the generator and exciter; cutaway shows the blade rows, the generator winding and the condenser tubes. Back pressure is the biggest single lever on heat rate.',
      [['TG-01', 'load', 'Load'], ['TG-01', 'thr', 'Heat rate'], ['GEN-01', 'mw', 'Generator'], ['GEN-01', 'stator_temp', 'Stator temp'], ['COND-01', 'back_pressure', 'Back pressure'], ['COND-01', 'ttd', 'TTD']]],
    feed: ['Extraction and feed heating', 'Six bleeds: HP and cold reheat to HPH-6 and HPH-5, IP to the deaerator, three LP bleeds to LPH-3, 2 and 1. Condensate from the CEPs is heated through the LP heaters to the deaerator; the BFPs push it through the HP heaters to the economiser.',
      [['TG-01', 'hp_ext', 'HP extraction'], ['TG-01', 'ip_ext', 'IP extraction'], ['TG-01', 'lp_ext', 'LP extraction'], ['HPH-6', 'ttd', 'HPH-6 TTD'], ['DEA-01', 'pressure', 'Deaerator'], ['LPH-1', 'fw_out', 'LPH-1 outlet']]],
  },
  flows: [['Coal', 'coal'], ['Steam', 'steam'], ['Reheat', 'crh'], ['Extraction', 'ext'], ['Feedwater', 'water'], ['Air', 'air'], ['Hot air', 'hotair'], ['Flue gas', 'gasf'], ['Power', 'power']],
  flowCol: { steam: '#d8603f', crh: '#c46fa0', ext: '#e8a056', hotair: '#e3a27c', air: '#9cc0e0', gasf: '#9ba3ac' },
  watch: { all: 'Every 1 kPa of condenser back pressure costs about 1 % of heat rate; APH exit gas 10 °C high costs about 0.5 % boiler efficiency. Thermal colours the SH, RH and economiser by metal temperature.' },
};

export default twinBoards({ 'twin-unit': unit });
