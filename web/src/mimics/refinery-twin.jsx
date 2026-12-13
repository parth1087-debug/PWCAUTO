/* Refinery: the whole site in one 3D twin. Crude from the tank farm goes through the desalter, the preheat train
   (E-101, E-104, E-107, E-110) and the box heater into the crude column; the atmospheric residue feeds the vacuum
   column, HVGO the FCC, diesel the hydrotreater, and the acid gas the Claus unit. The flare, product tanks and the
   captive power plant close the site. Cutaway opens the heater and columns at their live temperatures. */
import { twinBoards } from './twin3d.jsx';
import { C, add, box, cyl, lathe, quad, mkLine } from './twin-geo.js';
import { tank, compressor, pipeRack, pump, transformer } from './twin-kit.js';
import { structure, hVessel } from './twin-energy.js';
import { pipe, column, hx, hut, floorQuad, bund } from './twin-process.js';

const r = (a, tg, d) => V => V.r(a, tg, d);
const EX = [['E-101', -54], ['E-104', -48], ['E-107', -42], ['E-110', -36]];
const HTR = [-22, 12], CDU = [-10, -2], VDU = [2, -2], FCC = [22, -4], DHDT = [16, 20], SRU = [34, 20], FLR = [64, -26], CPP = [52, 14];

/** Box-type fired heater: radiant box with tube rows (Cutaway), convection section and stack. */
function heater(F, L, { at, a, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 1.2], s: [9, 7, 11], col: [196, 190, 180], a, u, cut: true, heat: V => V.r(a, 'cot', 365) * 1.6 });
  [-3, 3].forEach(dx => [-2.4, 2.4].forEach(dy => box(F, { c: [x + dx, y + dy, 0], s: [0.6, 0.6, 1.2], col: C.dark, a, u })));
  for (let k = 0; k < 7; k++) cyl(F, [x - 3.6 + k * 1.2, y - 3.1, 2], [x - 3.6 + k * 1.2, y - 3.1, 11.6], 0.18, { col: [160, 90, 70], a, u, onlyCut: true, heat: V => V.r(a, 'skin', 590) }, 6);
  for (let k = 0; k < 7; k++) cyl(F, [x - 3.6 + k * 1.2, y + 3.1, 2], [x - 3.6 + k * 1.2, y + 3.1, 11.6], 0.18, { col: [160, 90, 70], a, u, onlyCut: true, heat: V => V.r(a, 'skin', 590) }, 6);
  box(F, { c: [x, y, 12.2], s: [7, 5, 4.5], col: [180, 176, 168], a, u, cut: true, heat: () => 420 });
  lathe(F, { o: [x, y, 16.7], prof: [[2.6, 0], [0.9, 2.2], [0.9, 20], [0.8, 20.4]], seg: 14, col: [170, 170, 166], a, u, heat: () => 180 });
  for (let k = 0; k < 4; k++) cyl(F, [x - 3 + k * 2, y, 0.2], [x - 3 + k * 2, y, 1.2], 0.35, { col: C.orange, a, u }, 8); /* floor burners */
  mkLine(L)([[x - 4.5, y - 3.5, 6.6], [x + 4.5, y - 3.5, 6.6], [x + 4.5, y + 3.5, 6.6], [x - 4.5, y + 3.5, 6.6], [x - 4.5, y - 3.5, 6.6]], 0.06, C.yellow, { a, u, op: 0.8 });
}
/** Vacuum column: wide wash and HVGO section, swaged down to the stripping section, ejectors on top. */
function vacColumn(F, L, { at, a, u }) {
  lathe(F, { o: at, prof: [[0.3, 0], [1.8, 0.6], [1.8, 9], [3.4, 12], [3.4, 25], [2.2, 27], [0.6, 28]], seg: 18, cap0: true, cap1: true, col: C.white, a, u, cut: true, heat: V => 400 - V.r(a, 'vac', 60) });
  [14, 18, 22].forEach(z => lathe(F, { o: add(at, [0, 0, z]), prof: [[3.2, 0], [3.2, 0.5]], seg: 14, cap0: true, col: [170, 150, 110], a, u, onlyCut: true, heat: () => 340 - z * 5 }));
  const e = add(at, [0, 0, 28]); mkLine(L)([e, add(e, [0, 0, 2]), add(e, [5, 0, 2]), add(e, [5, 0, -14])], 0.35, C.steel, { a, u });
  [0, 1, 2].forEach(k => cyl(F, add(e, [1.6 + k * 1.2, -0.4, 2]), add(e, [1.6 + k * 1.2, -0.4, 4.4]), 0.22, { col: C.steel, a, u }, 8));
  hVessel(F, L, { at: add(at, [5, 3, 1.4]), len: 4, r: 0.8, a, u });
  for (let z = 6; z < 26; z += 5) mkLine(L)(Array.from({ length: 13 }, (_, j) => { const th = j / 12 * Math.PI * 1.4 + 1.2; const rr = z > 11 ? 4.1 : 2.5; return add(at, [rr * Math.cos(th), rr * Math.sin(th), z]); }), 0.06, C.yellow, { a, u, op: 0.8 });
}
/** FCC: regenerator, reactor-stripper on top of the riser, main fractionator. */
function fcc(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y, 0], prof: [[3.2, 0], [4.4, 3], [4.4, 16], [3.0, 19], [1.2, 21]], seg: 18, cap0: true, cap1: true, col: [190, 186, 180], a, u, cut: true, heat: V => V.r(a, 'regen', 700) });
  lathe(F, { o: [x + 9, y, 14], prof: [[0.6, 0], [2.6, 2], [2.6, 12], [1.2, 14], [0.4, 15]], seg: 16, cap0: true, cap1: true, col: [196, 192, 186], a, u, cut: true, heat: V => V.r(a, 'riser', 528) });
  mkLine(L)([[x + 9, y, 1], [x + 9, y, 14]], 1.1, [176, 170, 160], { a, u, flow: 'hot' }); /* riser */
  mkLine(L)([[x + 2, y, 10], [x + 8, y, 1], [x + 9, y, 1]], 0.7, [176, 170, 160], { a, u, flow: 'hot' }); /* regenerated catalyst standpipe */
  mkLine(L)([[x + 8, y, 15], [x + 3, y, 12]], 0.7, [176, 170, 160], { a, u }); /* spent catalyst */
  structure(F, L, { x0: x - 5, y0: y - 5, x1: x + 12, y1: y + 5, h: 28, floor: 7, u, a });
  column(F, L, { at: [x + 18, y, 0], r: 2.4, h: 30, a, u, trays: 9, heat: () => 340 });
  mkLine(L)([[x + 9, y, 29], [x + 9, y, 32], [x + 18, y, 32], [x + 18, y, 28]], 0.8, C.steel, { a, u, flow: 'oil' });
  lathe(F, { o: [x - 6, y + 6, 0], prof: [[1.2, 0], [1.2, 28], [1.0, 28.6]], seg: 14, col: [180, 178, 172], a, u, heat: () => 220 }); /* flue gas stack */
  compressor(F, L, { at: [x - 8, y - 6, 0], a, u, s: 1.6 });
}
/** Hydrotreater: reactor, feed-effluent exchangers, HP separator and recycle compressor. */
function hydrotreater(F, L, { at, a, u }) {
  const [x, y] = at;
  lathe(F, { o: [x, y, 0.8], prof: [[0.4, 0], [2, 1.2], [2, 16], [0.4, 17.2]], seg: 16, cap0: true, cap1: true, col: [150, 156, 166], a, u, cut: true, heat: V => V.r(a, 'wabt', 365) });
  [4, 8, 12].forEach(z => lathe(F, { o: [x, y, 0.8 + z], prof: [[1.9, 0], [1.9, 2.2]], seg: 14, cap0: true, cap1: true, col: [120, 110, 90], a, u, onlyCut: true, heat: V => V.r(a, 'wabt', 365) - 12 + z * 1.6 }));
  [-2, 2].forEach(dy => hx(F, L, { at: [x + 7, y + dy, 0], len: 6, r: 0.7, a, u }));
  hVessel(F, L, { at: [x + 7, y + 7, 2], len: 7, r: 1.3, a, u });
  compressor(F, L, { at: [x - 6, y + 6, 0], a, u, s: 1.4 });
  mkLine(L)([[x, y, 18], [x, y, 19], [x + 4, y, 19], [x + 4, y - 2, 2]], 0.3, C.steel, { a, u, flow: 'oil' });
}
/** Claus sulphur recovery: reaction furnace and waste heat boiler, three converters, condensers, incinerator stack. */
function sru(F, L, { at, a, u }) {
  const [x, y] = at;
  hVessel(F, L, { at: [x, y, 2.2], len: 10, r: 1.8, a, u, col: [196, 186, 170], cut: true, heat: () => 1200 });
  [0, 1, 2].forEach(k => { tank(F, L, { at: [x - 4 + k * 4, y + 6, 0], r: 1.4, h: 5, roof: 0.5, col: C.white, a, u, cut: true, heat: () => 300 - k * 60 }); hx(F, L, { at: [x - 4 + k * 4, y + 10, 0], len: 3, r: 0.5, a, u }); });
  lathe(F, { o: [x + 9, y + 4, 0], prof: [[1.4, 0], [1.0, 4], [0.8, 36], [0.7, 36.4]], seg: 14, col: [186, 180, 172], a, u, heat: () => 300 });
  box(F, { c: [x + 9, y - 2, 0], s: [4, 3, 2.5], col: [210, 190, 90], a, u }); /* sulphur pit */
}
/** Elevated flare with knockout drum and water seal. */
function flare(F, L, { at, a, u }) {
  const [x, y] = at; const h = 52;
  cyl(F, [x, y, 0], [x, y, h], 0.7, { col: C.steel, a, u }, 10);
  for (let k = 0; k < 3; k++) { const th = k * Math.PI * 2 / 3; mkLine(L)([[x, y, h * 0.75], [x + 12 * Math.cos(th), y + 12 * Math.sin(th), 0]], 0.08, C.dark, { a, u }); }
  cyl(F, [x, y, h], [x, y, h + 1.2], 1.0, { col: C.dark, a, u }, 10);
  hVessel(F, L, { at: [x - 12, y + 2, 2], len: 8, r: 1.6, a, u });
  tank(F, L, { at: [x - 5, y + 2, 0], r: 1.2, h: 4, roof: 0.4, col: C.white, a, u });
}
/** Captive power: gas turbine, HRSG and stack, step-up transformer. */
function cpp(F, L, { at, a, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 0], s: [12, 5, 4], col: [204, 208, 212], a, u });
  lathe(F, { o: [x - 4, y, 2.6], ax: [1, 0, 0], prof: [[0.9, 0], [1.4, 2], [1.4, 6], [1.0, 8]], seg: 14, cap0: true, cap1: true, col: [190, 150, 90], a, u, cut: true, heat: () => 560 });
  box(F, { c: [x + 11, y, 0], s: [8, 6, 14], col: [190, 192, 196], a, u, cut: true, heat: () => 300 });
  lathe(F, { o: [x + 13, y, 14], prof: [[1.2, 0], [1.0, 16]], seg: 12, col: [180, 178, 172], a, u, heat: () => 140 });
  transformer(F, L, { at: [x - 4, y + 6, 0], a, u });
}

function scene(F, L) {
  floorQuad(F, -96, -40, 78, 36, 'site');
  /* tank farm */
  bund(F, { x0: -94, y0: -34, x1: -64, y1: 4, u: 'tanks' }); bund(F, { x0: -94, y0: 8, x1: -64, y1: 32, u: 'tanks' });
  [[-86, -24], [-72, -24], [-86, -8]].forEach(([x, y], k) => tank(F, L, { at: [x, y, 0], r: 6, h: 9, roof: 0.6, col: k ? [214, 214, 208] : [226, 222, 212], a: k ? undefined : 'TK-201', u: 'tanks', cut: true, heat: () => 40 }));
  tank(F, L, { at: [-72, -8, 0], r: 6, h: 9, roof: 0.6, col: [214, 214, 208], u: 'tanks' });
  tank(F, L, { at: [-86, 20, 0], r: 5, h: 10, roof: 0.6, col: [200, 210, 200], a: 'TK-305', u: 'tanks', cut: true, heat: () => 40 });
  tank(F, L, { at: [-72, 20, 0], r: 5, h: 10, roof: 0.6, col: [200, 210, 200], u: 'tanks' });
  pump(F, L, { at: [-62, -12, 0], a: 'TK-201', u: 'tanks', s: 1.4 });
  /* main pipe rack along y = 6 */
  pipeRack(F, L, { from: [-62, 6], to: [60, 6], h: 6, pipes: [[0.3, [140, 112, 80], 'oil'], [0.25, C.steel], [0.22, [220, 200, 160], 'steam'], [0.3, [190, 190, 190], 'gas']], u: 'site' });
  /* crude unit: desalter, preheat train, heater, column */
  hVessel(F, L, { at: [-50, -8, 2.2], len: 12, r: 1.8, a: 'DES-01', u: 'crude', col: [214, 210, 196], cut: true, heat: r('DES-01', 'temp', 135) });
  EX.forEach(([id, x]) => { hx(F, L, { at: [x, 12, 0], len: 5, r: 0.7, a: id, u: 'crude', heat: V => 150 + V.r(id, 'ua', 90) }); hx(F, L, { at: [x, 12, 2.2], len: 5, r: 0.7, a: id, u: 'crude' }); });
  heater(F, L, { at: HTR, a: 'HTR-01', u: 'crude' });
  column(F, L, { at: [...CDU, 0], r: 2.6, h: 40, a: 'CDU-01', u: 'crude', trays: 12, heat: V => V.r('HTR-01', 'cot', 365) - 20 });
  box(F, { c: [CDU[0] + 5, CDU[1] - 0.8, 39.2], s: [0.8, 0.6, 0.6], col: C.orange, a: 'COR-01', u: 'crude' });
  [0, 1, 2].forEach(k => tank(F, L, { at: [CDU[0] - 6, CDU[1] - 6 + k * 3, 0], r: 0.9, h: 8, roof: 0.3, col: C.white, a: 'CDU-01', u: 'crude' })); /* side strippers */
  pipe(L, [[-62, -12, 1], [-58, -12, 1], [-58, -8, 2.2], [-56, -8, 2.2]], { a: 'TK-201', u: 'tanks', w: 0.3, flow: 'oil' });
  pipe(L, [[-44, -8, 2.2], [-40, -8, 2.2], [-40, 6, 6.3], [-58, 6, 6.3], [-58, 12, 1.2], [-33, 12, 1.2], [-28, 12, 1.2], [-26.5, 12, 6]], { a: 'DES-01', u: 'crude', w: 0.3, flow: 'oil' });
  pipe(L, [[HTR[0], HTR[1] - 3.5, 8], [HTR[0], -2, 8], [CDU[0] - 2.6, CDU[1], 8]], { a: 'HTR-01', u: 'crude', w: 0.35, col: [150, 100, 80], flow: 'hot' });
  /* vacuum unit */
  vacColumn(F, L, { at: [...VDU, 0], a: 'VDU-01', u: 'vac' });
  pipe(L, [[CDU[0], CDU[1], 0.6], [CDU[0], CDU[1] - 4, 0.6], [VDU[0], VDU[1] - 4, 0.6], [VDU[0], VDU[1] - 1.8, 2]], { a: 'CDU-01', u: 'crude', w: 0.3, flow: 'oil' });
  /* conversion */
  fcc(F, L, { at: FCC, a: 'FCC-01', u: 'fcc' });
  pipe(L, [[VDU[0] + 3.4, VDU[1], 16], [VDU[0] + 7, VDU[1], 16], [VDU[0] + 7, 6, 6.3], [FCC[0] + 9, 6, 6.3], [FCC[0] + 9, FCC[1], 2]], { a: 'VDU-01', u: 'vac', w: 0.3, flow: 'oil' });
  hydrotreater(F, L, { at: DHDT, a: 'DHDT-01', u: 'dhdt' });
  pipe(L, [[CDU[0] + 2.6, CDU[1], 20], [CDU[0] + 6, CDU[1], 20], [CDU[0] + 6, 6, 6.8], [DHDT[0], 6, 6.8], [DHDT[0], DHDT[1] - 2, 3]], { a: 'CDU-01', u: 'crude', w: 0.25, col: [170, 150, 110], flow: 'oil' });
  sru(F, L, { at: SRU, a: 'SRU-01', u: 'sru' });
  pipe(L, [[DHDT[0] + 7, DHDT[1] + 7, 3.5], [SRU[0] - 5, SRU[1], 3.5]], { a: 'SRU-01', u: 'sru', col: [210, 200, 120], flow: 'gas' });
  pipe(L, [[DHDT[0] + 7, DHDT[1] - 2, 1], [DHDT[0] + 7, 30, 1], [-60, 30, 1], [-80, 26, 1]], { a: 'TK-305', u: 'tanks', w: 0.25, col: [170, 150, 110], flow: 'oil' });
  /* offsites */
  flare(F, L, { at: FLR, a: 'FLR-01', u: 'flare' });
  pipe(L, [[60, 6, 6.6], [FLR[0] - 12, 6, 6.6], [FLR[0] - 12, FLR[1] + 2, 3.8]], { a: 'FLR-01', u: 'flare', w: 0.4, col: [190, 190, 190], flow: 'gas' });
  cpp(F, L, { at: CPP, a: 'CPP-01', u: 'power' });
  hut(F, L, { at: [-36, 28, 0], s: [14, 8, 4.5], u: 'site' }); /* control room */
}
function dyn(F, L, t, V, motion) { /* nothing heavy: flame and plumes are marks */ }
function marks(V, t, cut) {
  const out = []; const fl = Math.max(0.3, V.r('FLR-01', 'flow', 3) / 4); const sm = V.r('FLR-01', 'smoke', 1);
  out.push({ p: [FLR[0], FLR[1], 54.5 + fl * 1.5], kind: 'glow', r: 22 + fl * 8 + 2 * Math.sin(t * 7), o: 0.85, fill: '#f59a3c' }, { p: [FLR[0], FLR[1], 54 + fl], kind: 'glow', r: 11 + fl * 4, o: 0.9, fill: '#ffe08a' });
  if (sm >= 2) for (let k = 0; k < 3; k++) out.push({ p: [FLR[0] + 2 + k * 2.5, FLR[1], 58 + k * 2.5 + fl * 2], kind: 'glow', r: 10 + k * 5, o: 0.45, fill: '#4a4a4e' });
  if (cut) { for (let k = 0; k < 4; k++) out.push({ p: [HTR[0] - 3 + k * 2, HTR[1], 3 + 0.4 * Math.sin(t * 5 + k)], kind: 'glow', r: 1.4, o: 0.9 }); out.push({ p: [SRU[0] - 3, SRU[1], 4], kind: 'glow', r: 1.6, o: 0.8 }); }
  else out.push({ p: [HTR[0], HTR[1], 38], kind: 'steam', r: 1.2 + 0.2 * Math.sin(t), o: 0.25 }, { p: [CPP[0] + 13, CPP[1], 31], kind: 'steam', r: 1.5, o: 0.3 }, { p: [SRU[0] + 9, SRU[1] + 4, 37.5], kind: 'steam', r: 1.2, o: 0.25 }, { p: [FCC[0] - 6, FCC[1] + 6, 29.5], kind: 'steam', r: 1.3, o: 0.25 });
  return out;
}
const board = {
  title: '3D twin · refinery · crude to products · live', note: '3D model of the site from the plot plan (pipe routes simplified); values from the DCS, the IR cameras and LIMS. Cutaway opens the heater, columns and reactors at their live temperatures; the flare flame follows flare flow.',
  build: scene, dyn, marks, yaw: -0.55, pitch: 0.55, tmax: 700, shadows: false,
  views: {
    all: { label: 'Site', tgt: [-12, -2, 6], dist: 175 },
    crude: { label: 'Crude', assets: ['DES-01', 'E-101', 'E-104', 'E-107', 'E-110', 'HTR-01', 'CDU-01', 'COR-01'], distK: 1.0 },
    train: { label: 'Preheat', assets: ['E-101', 'E-104', 'E-107', 'E-110', 'DES-01'], distK: 1.3, pitch: 0.4 },
    heat: { label: 'Heater', assets: ['HTR-01'], distK: 1.5 },
    vac: { label: 'Vacuum', assets: ['VDU-01'], distK: 1.3 },
    fcc: { label: 'FCC', assets: ['FCC-01'], distK: 1.7 },
    dhdt: { label: 'DHDT', assets: ['DHDT-01'], distK: 1.3 },
    sru: { label: 'SRU', assets: ['SRU-01'], distK: 1.3 },
    flare: { label: 'Flare', assets: ['FLR-01'], tgt: [56, -24, 26], dist: 125, pitch: 0.28 },
    tanks: { label: 'Tanks', assets: ['TK-201', 'TK-305'], distK: 1.0 },
    power: { label: 'CPP', assets: ['CPP-01'], distK: 1.4 },
  },
  tags: { crude: 'Crude distillation', fcc: 'Catalytic cracker', flare: 'Elevated flare', tanks: 'Crude and diesel tanks', power: 'Captive power' },
  calls: {
    all: [['E-107', 'ua', 'E-107 UA'], ['HTR-01', 'skin', 'Heater skin max'], ['CDU-01', 'feed', 'Crude feed'], ['DHDT-01', 's', 'Diesel sulphur'], ['FLR-01', 'flow', 'Flare flow'], ['COR-01', 'rate', 'Overhead corrosion']],
    crude: [['CDU-01', 'feed', 'Crude feed'], ['HTR-01', 'cit', 'Heater inlet'], ['HTR-01', 'cot', 'Heater outlet'], ['CDU-01', 'ovhd', 'Overhead'], ['DES-01', 'salt', 'Desalted salt'], ['COR-01', 'rate', 'Corrosion']],
    train: [['E-101', 'ua', 'E-101 UA'], ['E-104', 'ua', 'E-104 UA'], ['E-107', 'ua', 'E-107 UA'], ['E-107', 'rf', 'E-107 fouling'], ['E-110', 'ua', 'E-110 UA'], ['DES-01', 'bsw', 'Desalter BS&W']],
    heat: [['HTR-01', 'cot', 'Coil outlet'], ['HTR-01', 'cit', 'Coil inlet'], ['HTR-01', 'skin', 'Tube skin max'], ['HTR-01', 'o2', 'Stack O₂'], ['HTR-01', 'fuel', 'Fired duty'], ['HTR-01', 'eff', 'Efficiency']],
    vac: [['VDU-01', 'vac', 'Flash zone vacuum'], ['VDU-01', 'hvgo', 'HVGO yield'], ['VDU-01', 'wash', 'Wash oil']],
    fcc: [['FCC-01', 'riser', 'Riser outlet'], ['FCC-01', 'regen', 'Regenerator dense'], ['FCC-01', 'conv', 'Conversion'], ['FCC-01', 'after', 'Afterburn'], ['FCC-01', 'loss', 'Catalyst loss']],
    dhdt: [['DHDT-01', 'wabt', 'WABT'], ['DHDT-01', 'dp', 'Reactor dP'], ['DHDT-01', 's', 'Product sulphur'], ['DHDT-01', 'h2pp', 'H₂ partial pressure']],
    sru: [['SRU-01', 'rec', 'Sulphur recovery'], ['SRU-01', 'so2', 'Stack SO₂'], ['SRU-01', 'feed', 'Sulphur in feed']],
    flare: [['FLR-01', 'flow', 'Flare flow'], ['FLR-01', 'smoke', 'Smoke (Ringelmann)'], ['FLR-01', 'steam', 'Assist steam']],
    tanks: [['TK-201', 'level', 'TK-201 level'], ['TK-201', 'temp', 'TK-201 temperature'], ['TK-305', 'level', 'TK-305 level'], ['TK-305', 'temp', 'TK-305 temperature']],
    power: [['CPP-01', 'load', 'Load'], ['CPP-01', 'steam', 'Steam'], ['CPP-01', 'fg', 'Fuel gas']],
  },
  info: { all: ['Refinery · crude to products', 'Crude is desalted, preheated against the product and pumparound streams, fired in the box heater and split in the crude column. Residue goes to the vacuum column; HVGO feeds the FCC, diesel the hydrotreater, and the acid gas the Claus unit.',
    [['CDU-01', 'feed', 'Crude feed'], ['HTR-01', 'cit', 'Heater inlet'], ['E-107', 'ua', 'E-107 UA'], ['FCC-01', 'conv', 'FCC conversion'], ['DHDT-01', 's', 'Diesel sulphur'], ['SRU-01', 'rec', 'Sulphur recovery']]] },
  flows: [['Crude and products', 'oil'], ['Hot oil and catalyst', 'hot'], ['Gas and acid gas', 'gas'], ['Steam', 'steam']],
  watch: { all: 'A preheat exchanger losing UA shows first as a lower heater inlet and a higher fired duty, before the skin temperatures move. Overhead chlorides rising with the desalter mix valve dP low point to the desalter, not the neutraliser.' },
};
export default twinBoards({ 'twin-site': board });
