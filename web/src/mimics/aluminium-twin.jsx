/* Aluminium smelter: the whole site in one 3D twin. The 400 kV supply feeds the rectifier station and the busbars
   that run through potrooms A and B; fume from every pot is ducted to the dry scrubber. Green anodes are pressed,
   baked in the ring furnace and rodded; hot metal is tapped into crucibles and carried to the cast house holding
   furnaces, billet caster and ingot line. The eight monitored pots carry their live state; the pot tending machines
   travel the rooms; Cutaway opens the pots at their bath temperature. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, mkLine } from './twin-geo.js';
import { shed, transformer, switchgear, conveyor, cabinet } from './twin-kit.js';
import { switchyard } from './twin-energy.js';
import { pipe, hut, floorQuad } from './twin-process.js';

const ROOMS = [['A', -16, ['POT-112', 'POT-127', 'POT-134', 'POT-148'], 101, 'ACD-A'], ['B', 16, ['POT-263', 'POT-279', 'POT-291', 'POT-305'], 221, 'ACD-B']];
const RX0 = -60, RX1 = 60, N = 30; /* 30 drawn pots per room, each slot stands for 4 pots */
const slotX = i => RX0 + 3 + (i + 0.5) * (RX1 - RX0 - 6) / N;
const potSlot = (id, first) => Math.min(N - 1, Math.floor((+id.slice(4) - first) / 4));
const CRUC = [[-20, 0], [74, 0]];

function pot(F, L, { x, y, a, u }) {
  box(F, { c: [x, y, 0], s: [3.0, 8, 1.4], col: [88, 92, 98], a, u, cut: true, heat: V => a ? V.r(a, 'bath', 962) : 960 });
  box(F, { c: [x, y, 1.4], s: [2.2, 7, 1.0], col: [168, 172, 178], a, u }); /* hoods */
  box(F, { c: [x, y, 2.4], s: [0.8, 7.4, 1.4], col: [140, 150, 160], a, u }); /* superstructure and anode beam */
  if (a) box(F, { c: [x, y, 0.2], s: [2.6, 7.6, 0.5], col: [230, 120, 50], a, u, onlyCut: true, heat: V => V.r(a, 'bath', 962) });
}
function room(F, L, { y, pots, first, acd, u }) {
  shed(F, L, { x0: RX0, y0: y - 7, x1: RX1, y1: y + 7, h: 12, ridge: 2.5, bay: 8, u, crane: true });
  const named = Object.fromEntries(pots.map(p => [potSlot(p, first), p]));
  for (let i = 0; i < N; i++) pot(F, L, { x: slotX(i), y, a: named[i], u });
  const ln = mkLine(L); [-4.6, 4.6].forEach(dy => ln([[RX0, y + dy, 0.9], [RX1, y + dy, 0.9]], 0.5, C.copper, { u, flow: 'power' }));
  ln([[RX0 + 2, y + 6, 13.5], [RX1 - 2, y + 6, 13.5]], 1.2, [176, 180, 186], { u, flow: 'gasf' }); /* fume duct along the room */
  cabinet(F, { at: [RX1 + 2, y - 4, 0], s: [1.2, 0.8, 2.2], col: [80, 120, 170], a: acd, u });
  cyl(F, [RX1 + 2, y - 4, 2.2], [RX1 + 2, y - 4, 4.4], 0.05, { col: C.dark, a: acd, u }, 6);
}
/** Anode baking furnace: long pit with flue walls, fire ramp and exhaust manifold. */
function bakeFurnace(F, L, { at, a, u }) {
  const [x, y] = at;
  box(F, { c: [x, y, 0], s: [44, 12, 1.4], col: [150, 140, 130], a, u, cut: true, heat: V => V.r(a, 'fire', 1180) * 0.8 });
  for (let k = 0; k < 16; k++) mkLine(L)([[x - 21 + k * 2.8, y - 5.6, 1.45], [x - 21 + k * 2.8, y + 5.6, 1.45]], 0.12, [120, 110, 100], { a, u });
  lathe(F, { o: [x + 26, y, 0], prof: [[1.4, 0], [1.1, 30]], seg: 12, col: [186, 182, 176], a, u, heat: () => 110 });
  box(F, { c: [x + 26, y - 6, 0], s: [6, 4, 6], col: [176, 182, 188], a, u }); /* fume treatment for the furnace */
}
function scene(F, L) {
  floorQuad(F, -110, -50, 120, 70, 'site');
  /* power: switchyard, rectifier station, busbars into both rooms */
  switchyard(F, L, { at: [-92, 0], w: 18, d: 22, bays: 3, a: 'GRID-01', u: 'dc' });
  [-8, 0, 8].forEach(y => transformer(F, L, { at: [-74, y, 0], a: 'RECT-01', u: 'dc', s: 1.5 }));
  box(F, { c: [-66, 0, 0], s: [6, 26, 7], col: [196, 200, 204], a: 'RECT-01', u: 'dc' });
  [-16, 16].forEach(y => pipe(L, [[-63, y * 0.6, 3], [-63, y, 3], [RX0, y - 4.6, 0.9]], { a: 'RECT-01', u: 'dc', w: 0.8, col: C.copper, flow: 'power' }));
  /* potrooms */
  ROOMS.forEach(([n, y, pots, first, acd]) => room(F, L, { y, pots, first, acd, u: 'room' + n.toLowerCase() }));
  /* fume treatment between the rooms at the east end */
  [0, 1, 2, 3].forEach(k => box(F, { c: [-30 + k * 7, 34, 0], s: [5.5, 6, 10], col: [190, 196, 202], a: 'FTP-01', u: 'ftp' }));
  lathe(F, { o: [0, 34, 0], prof: [[2.4, 0], [2.0, 50], [1.9, 50.4]], seg: 14, col: [190, 186, 180], a: 'FTP-01', u: 'ftp', heat: () => 90 });
  [[-8, 30], [-36, 28]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [4, 4, 14], col: [200, 204, 208], a: 'FTP-01', u: 'ftp' })); /* alumina silos */
  pipe(L, [[-58, 22, 13.5], [-58, 28, 12], [-30, 28, 11]], { a: 'FTP-01', u: 'ftp', w: 1.4, col: [176, 180, 186], flow: 'gasf' });
  pipe(L, [[-58, -10, 13.5], [-62, -10, 13.5], [-62, 30, 13.5], [-33, 30, 11]], { a: 'FTP-01', u: 'ftp', w: 1.4, col: [176, 180, 186], flow: 'gasf' });
  /* carbon area */
  shed(F, L, { x0: -40, y0: 44, x1: -20, y1: 60, h: 14, bay: 7, u: 'carbon' });
  box(F, { c: [-30, 52, 0], s: [8, 8, 9], col: [120, 116, 112], a: 'GAP-01', u: 'carbon' });
  [0, 1, 2].forEach(k => lathe(F, { o: [-44, 46 + k * 5, 0], prof: [[1.8, 0], [1.8, 14], [0.6, 15]], seg: 12, cap1: true, col: [70, 70, 74], a: 'GAP-01', u: 'carbon' })); /* coke and pitch silos */
  bakeFurnace(F, L, { at: [8, 52], a: 'ABF-01', u: 'carbon' });
  shed(F, L, { x0: 50, y0: 42, x1: 76, y1: 62, h: 10, bay: 6.5, u: 'carbon' });
  box(F, { c: [58, 52, 0], s: [6, 5, 4], col: [200, 120, 60], a: 'RSH-01', u: 'carbon' }); /* cast iron induction furnace */
  conveyor(F, L, { from: [52, 46, 4], to: [74, 46, 4], w: 0.8, a: 'RSH-01', u: 'carbon' }); conveyor(F, L, { from: [74, 58, 4], to: [52, 58, 4], w: 0.8, a: 'RSH-01', u: 'carbon' });
  conveyor(F, L, { from: [-20, 52, 1], to: [-14, 52, 1], w: 1.2, a: 'GAP-01', u: 'carbon', flow: 'coke' });
  conveyor(F, L, { from: [32, 52, 1], to: [50, 52, 3], w: 1.2, a: 'ABF-01', u: 'carbon', flow: 'coke' });
  /* cast house */
  shed(F, L, { x0: 70, y0: -26, x1: 112, y1: 26, h: 13, bay: 7, u: 'cast', crane: true });
  [['HF-01', -14], ['HF-02', -4]].forEach(([id, y]) => { box(F, { c: [80, y, 0], s: [8, 7, 4.5], col: [150, 136, 126], a: id, u: 'cast', cut: true, heat: V => V.r(id, 'temp', 745) }); box(F, { c: [80, y, 4.5], s: [8.4, 7.4, 0.6], col: [120, 120, 124], a: id, u: 'cast' }); });
  box(F, { c: [94, -9, 0], s: [8, 6, 1.2], col: [100, 106, 112], a: 'BC-01', u: 'cast' }); box(F, { c: [94, -9, 1.2], s: [6, 4, 2.4], col: [190, 196, 202], a: 'BC-01', u: 'cast' });
  pipe(L, [[84, -12, 2.4], [91, -9, 2.4]], { a: 'BC-01', u: 'cast', w: 0.4, col: [230, 140, 60], flow: 'melt' });
  conveyor(F, L, { from: [82, 12, 1.4], to: [108, 12, 1.4], w: 1.6, a: 'ING-01', u: 'cast' });
  box(F, { c: [80, 12, 0], s: [4, 4, 3], col: [150, 136, 126], a: 'ING-01', u: 'cast' });
  [0, 1, 2].forEach(k => box(F, { c: [104 + k * 0, 18 + k * 1.6, 0], s: [3, 1.4, 1.2], col: [196, 200, 206], a: 'ING-01', u: 'cast' }));
  [0, 1, 2].forEach(k => box(F, { c: [102 + k * 3.6, -20, 0], s: [3, 3, 0.6 + k * 0.2], col: [200, 204, 210], a: 'BC-01', u: 'cast' })); /* billet stacks */
  hut(F, L, { at: [-90, 40, 0], s: [14, 8, 4.5], u: 'site' });
}
function dyn(F, L, t, V, motion) {
  /* pot tending machines travel each room */
  ROOMS.forEach(([, y], k) => { const x = (RX0 + RX1) / 2 + (motion ? 46 * Math.sin(t * 0.05 + k * 2) : 0);
    box(F, { c: [x, y, 10], s: [2.2, 14, 1.0], col: [214, 180, 70], u: k ? 'roomb' : 'rooma' }); box(F, { c: [x, y - 2, 6.4], s: [1.6, 2, 3.6], col: [196, 160, 60], u: k ? 'roomb' : 'rooma' }); });
  /* hot metal crucible carrier between the rooms and the cast house */
  const s = motion ? (Math.sin(t * 0.06) + 1) / 2 : 0.5; const x = CRUC[0][0] + (CRUC[1][0] - CRUC[0][0]) * s;
  box(F, { c: [x, 0, 0], s: [6, 3, 1.4], col: [214, 180, 70], u: 'cast' }); lathe(F, { o: [x + 1, 0, 1.4], prof: [[1.3, 0], [1.4, 2], [1.0, 2.4]], seg: 12, cap0: true, cap1: true, col: [120, 110, 104], u: 'cast', heat: () => 900 });
  /* fire ramp moving along the baking furnace */
  const fx = 8 - 18 + (motion ? (t * 0.4) % 36 : 18); box(F, { c: [fx, 52, 1.4], s: [1.2, 12.4, 1.4], col: [200, 90, 50], a: 'ABF-01', u: 'carbon' });
}
function marks(V, t, cut) {
  const out = [];
  ROOMS.forEach(([, y, pots, first]) => pots.forEach(p => { const st = V.st(p); out.push({ p: [slotX(potSlot(p, first)), y, 4], kind: 'dot', r: 5, a: p, col: st === 'bad' ? [229, 72, 77] : st === 'warn' ? [245, 165, 36] : [48, 164, 108], label: p.slice(4) }); }));
  if (cut) out.push({ p: [8 - 18 + (t * 0.4) % 36, 52, 2], kind: 'glow', r: 6, o: 0.8 });
  else out.push({ p: [0, 34, 52], kind: 'steam', r: 1.6, o: 0.25 }, { p: [34, 52, 31], kind: 'steam', r: 1.3 + 0.2 * Math.sin(t), o: 0.3 });
  return out;
}
const pots = r => ROOMS[r][2];
const board = {
  title: '3D twin · aluminium smelter · power to cast metal · live', note: '3D model of the smelter from the plot plan (each drawn pot stands for four; busbars and ducts simplified); values from the pot controllers, the ACD gateways, the rectifiers and the cast house PLC. Coloured dots are the eight watched pots; the tending machines and crucible carrier move, and the fire ramp walks the baking furnace.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.6, tmax: 1200, shadows: false,
  views: {
    all: { label: 'Smelter', tgt: [4, 10, 4], dist: 200 },
    rooma: { label: 'Room A', assets: [...pots(0), 'ACD-A'], distK: 1.0, pitch: 0.7 },
    roomb: { label: 'Room B', assets: [...pots(1), 'ACD-B'], distK: 1.0, pitch: 0.7 },
    dc: { label: 'DC', assets: ['RECT-01', 'GRID-01'], distK: 1.2 },
    ftp: { label: 'FTP', assets: ['FTP-01'], distK: 1.2 },
    carbon: { label: 'Carbon', assets: ['GAP-01', 'ABF-01', 'RSH-01'], distK: 1.0 },
    cast: { label: 'Cast house', assets: ['HF-01', 'HF-02', 'BC-01', 'ING-01'], distK: 1.1, pitch: 0.7 },
  },
  tags: { rooma: 'Potroom A · 101–220', roomb: 'Potroom B · 221–340', dc: 'Rectifiers · 400 kA', ftp: 'Fume treatment', carbon: 'Carbon plant', cast: 'Holding furnaces and casters' },
  calls: {
    all: [['POT-134', 'imb', 'Pot 134 imbalance'], ['POT-279', 'lae', 'Pot 279 anode effects'], ['POT-148', 'superheat', 'Pot 148 superheat'], ['FTP-01', 'dp', 'FTP dP'], ['RSH-01', 'vdrop', 'Rodding V drop'], ['RECT-01', 'amps', 'Line current']],
    rooma: [['POT-134', 'imb', '134 imbalance'], ['POT-134', 'noise', '134 noise'], ['POT-134', 'volts', '134 voltage'], ['POT-148', 'superheat', '148 superheat'], ['POT-148', 'bath', '148 bath'], ['ACD-A', 'out', 'ACD out of range']],
    roomb: [['POT-279', 'lae', '279 anode effects'], ['POT-279', 'imb', '279 imbalance'], ['POT-279', 'maxdev', '279 max deviation'], ['POT-263', 'volts', '263 voltage'], ['POT-305', 'bath', '305 bath'], ['ACD-B', 'out', 'ACD out of range']],
    dc: [['RECT-01', 'amps', 'Line current'], ['RECT-01', 'volts', 'Line voltage'], ['RECT-01', 'mw', 'Power'], ['GRID-01', 'load', 'Grid load'], ['GRID-01', 'pf', 'Power factor']],
    ftp: [['FTP-01', 'hf', 'Stack HF'], ['FTP-01', 'dust', 'Stack dust'], ['FTP-01', 'dp', 'Bag dP'], ['FTP-01', 'flow', 'Fume flow']],
    carbon: [['GAP-01', 'density', 'Green density'], ['GAP-01', 'pitch', 'Pitch'], ['ABF-01', 'fire', 'Firing temperature'], ['ABF-01', 'draft', 'Draft'], ['RSH-01', 'vdrop', 'Stub V drop'], ['RSH-01', 'iron', 'Cast iron temp']],
    cast: [['HF-01', 'temp', 'HF-01 metal'], ['HF-02', 'temp', 'HF-02 metal'], ['HF-01', 'fe', 'HF-01 iron'], ['BC-01', 'speed', 'Casting speed'], ['BC-01', 'reject', 'Billet rejects'], ['ING-01', 'rate', 'Ingot rate']],
  },
  info: { all: ['Aluminium smelter · power to cast metal', 'The rectifiers drive 400 kA through 240 pots in two rooms. Each pot reduces alumina in molten cryolite at about 960 °C; fume goes to the dry scrubber. Baked and rodded anodes go into the pots; hot metal goes by crucible to the cast house.',
    [['RECT-01', 'amps', 'Line current'], ['POT-134', 'imb', 'Pot 134 imbalance'], ['POT-279', 'lae', 'Pot 279 anode effects'], ['FTP-01', 'hf', 'Stack HF'], ['ABF-01', 'fire', 'Firing temperature'], ['HF-01', 'temp', 'HF-01 metal']]] },
  flows: [['DC current', 'power'], ['Pot fume', 'gasf'], ['Carbon', 'coke'], ['Molten metal', 'melt']],
  watch: { all: 'A pot whose anode current imbalance and noise rise together with a stable voltage has an anode problem, not a bath problem: check the ACD map before adding alumina. Anode effects repeating on one pot with low superheat mean the feeders are blocked or the bath is too cold.' },
};
export default twinBoards({ 'twin-smelter': board });
