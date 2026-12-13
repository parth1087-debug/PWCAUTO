/* Dissolving pulp and viscose staple fibre: the whole process in one 3D twin. Prehydrolysis kraft digester, bleach
   plant and pulp drying machine; viscose preparation; two spinning machines with acid baths; after-treatment, cutter
   and fibre dryer; CS₂ recovery and the acid bath evaporation station; incomer. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, mkLine, frac } from './twin-geo.js';
import { tank, transformer, switchgear } from './twin-kit.js';
import { pipe, hut, floorQuad, column, reactor, reactorDyn } from './twin-process.js';
import { paperMachine, paperMachineDyn, digester, bleachLine, evapTrain } from './twin-pulp.js';

const PMA = { at: [-30, -22, 0], len: 40, w: 5, ids: { pm: 'PM-01', dry: 'PM-01', wnd: 'PM-01' }, u: 'pulpm', col: [244, 244, 238] };
const SPIN = [['SP-01', 2], ['SP-02', 8]];
function spinMachine(F, L, y, a, u) {
  box(F, { c: [6, y, 0], s: [32, 2.2, 1.0], col: [160, 170, 150], a, u, cut: true, heat: V => V.r(a, 'btemp', 50) }); /* acid bath trough */
  box(F, { c: [6, y, 1.0], s: [32, 2.4, 0.15], col: [120, 140, 120], a, u, onlyCut: true });
  box(F, { c: [6, y + 1.9, 0], s: [32, 1.2, 2.6], col: [214, 218, 222], a, u }); /* metering pumps and candle filters */
  for (let k = 0; k < 16; k++) cyl(F, [-8.5 + k * 1.9, y + 1.4, 2.6], [-8.5 + k * 1.9, y + 0.4, 1.2], 0.06, { col: C.steel, a, u }, 5); /* spinneret goosenecks */
  [-10.5, 22.5].forEach(x => lathe(F, { o: [x, y - 1.2, 1.8], ax: [0, 1, 0], prof: [[0.5, 0], [0.5, 2.4]], seg: 12, cap0: true, cap1: true, col: C.steel, a, u })); /* godets */
}
function scene(F, L) {
  floorQuad(F, -70, -34, 60, 36, 'site');
  /* pulp mill */
  digester(F, L, { at: [-60, -22, 0], h: 26, r: 2.2, a: 'DIG-01', u: 'pulp', heat: V => V.r('DIG-01', 'temp', 165) });
  bleachLine(F, L, { at: [-50, -16, 0], n: 3, a: 'BL-01', u: 'pulp' });
  paperMachine(F, L, PMA);
  pipe(L, [[-57.8, -22, 3], [-50, -16, 3]], { a: 'DIG-01', u: 'pulp', flow: 'pulp', col: [200, 190, 160] }); pipe(L, [[-38, -16, 4], [-31, -22, 3]], { a: 'BL-01', u: 'pulp', flow: 'pulp', col: [200, 190, 160] });
  [16, 20].forEach(x => box(F, { c: [x, -22, 0], s: [1.6, 1.6, 1.4], col: [236, 236, 228], u: 'pulpm' })); /* pulp bales */
  /* viscose preparation: steeping press, xanthators (reactors), dissolvers, ripening tanks */
  hut(F, L, { at: [-44, 14, 0], s: [10, 8, 8], col: [204, 200, 192], a: 'VP-01', u: 'visc' });
  [-34, -29].forEach(x => reactor(F, L, { at: [x, 14, 1], r: 1.4, h: 2.6, a: 'VP-01', u: 'visc', col: C.steel, jcol: [150, 150, 150], heat: () => 30 }));
  [[-22, 10], [-18, 10], [-22, 16], [-18, 16]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.5, h: 6, roof: 0.4, col: [200, 180, 120], a: 'VP-01', u: 'visc', cut: true, heat: () => 18 }));
  pipe(L, [[-16, 13, 3], [-8, 13, 3], [-8, 6, 3], [-8.5, 4, 2.6]], { a: 'VP-01', u: 'visc', flow: 'chem', col: [200, 180, 120] });
  /* spinning and after-treatment */
  hut(F, L, { at: [6, 5, 0], s: [36, 14, 0.2], col: [180, 184, 188], u: 'spin' });
  SPIN.forEach(([a, y]) => spinMachine(F, L, y, a, a.toLowerCase()));
  box(F, { c: [32, 5, 0], s: [14, 5, 3], col: [190, 196, 204], a: 'AT-01', u: 'after', cut: true, heat: () => 60 }); /* after-treatment beds */
  box(F, { c: [41, 5, 0], s: [2.4, 2.4, 3.4], col: C.green, a: 'AT-01', u: 'after' }); /* cutter */
  box(F, { c: [48, 5, 0], s: [10, 4, 3.2], col: [200, 186, 170], a: 'DRY-01', u: 'dry', cut: true, heat: () => 95 });
  [[55, 3.5], [55, 6.5]].forEach(([x, y]) => box(F, { c: [x, y, 0], s: [1.4, 1.4, 1.4], col: [244, 244, 240], u: 'dry' }));
  /* CS₂ recovery and acid station */
  [24, 28].forEach(x => column(F, L, { at: [x, 24, 0], r: 1.1, h: 12, a: 'CS2-01', u: 'cs2', trays: 4, cond: false }));
  [[33, 22], [33, 26], [37, 22], [37, 26]].forEach(([x, y]) => tank(F, L, { at: [x, y, 0], r: 1.3, h: 5, roof: 0.4, col: [170, 176, 160], a: 'CS2-01', u: 'cs2' })); /* carbon adsorbers */
  cyl(F, [42, 24, 0], [42, 24, 30], 0.9, { col: [190, 186, 180], a: 'CS2-01', u: 'cs2' }, 12);
  evapTrain(F, L, { at: [0, 24, 0], n: 5, a: 'ACID-01', u: 'acid' });
  pipe(L, [[6, 22.6, 2], [6, 10, 1.4]], { a: 'ACID-01', u: 'acid', flow: 'chem', col: [190, 200, 170] });
  pipe(L, [[6, 3.4, 3], [6, -4, 7], [24, -4, 7], [24, 22.8, 7]], { a: 'CS2-01', u: 'cs2', flow: 'gas', col: [170, 180, 190] });
  transformer(F, L, { at: [-8, 28, 0], a: 'GRID-01', u: 'power' }); switchgear(F, L, { at: [-14, 30, 0], n: 5, a: 'GRID-01', u: 'power' });
}
function dyn(F, L, t, V, motion) {
  paperMachineDyn(F, L, t, V, { ...PMA, motion });
  [-34, -29].forEach(x => reactorDyn(F, L, t, { at: [x, 14, 1], r: 1.4, h: 2.6, a: 'VP-01', u: 'visc', rpm: 30, motion }));
  /* tow runs from the spinnerets over the godets to after-treatment */
  const ln = mkLine(L); const tt = motion ? t : 0;
  SPIN.forEach(([a, y]) => { const off = frac(tt * 0.4) * 2; ln([[-10.5, y, 2.3], [22.5, y, 2.3], [25, 5, 2.6]], 0.16, [246, 246, 240], { a, u: a.toLowerCase() }); for (let x = -10 + off; x < 22; x += 2) ln([[x, y - 0.3, 2.35], [x + 0.3, y + 0.3, 2.35]], 0.05, [200, 200, 190], { a, u: a.toLowerCase(), op: 0.6 }); });
}
const marks = (V, t, cut) => cut ? [] : [{ p: [42, 24, 31], kind: 'steam', r: 1.6, o: 0.3 }, { p: [48, 5, 3.8], kind: 'steam', r: 1.2 + 0.3 * Math.sin(t), o: 0.35 }, { p: [-14, -22, 6], kind: 'steam', r: 1.2, o: 0.3 }];
const board = {
  title: '3D twin · dissolving pulp and viscose staple fibre · wood to bale · live', note: '3D model of the complex from the site plan (distances shortened); values from the DCS and labs. The pulp sheet and the tow move; Cutaway opens the digester, acid baths and dryers.',
  build: scene, dyn, marks, yaw: -0.45, pitch: 0.55, tmax: 200, shadows: false,
  views: { all: { label: 'Complex', distK: 0.8 }, pulp: { label: 'Pulp mill', assets: ['DIG-01', 'BL-01', 'PM-01'], distK: 0.95 }, visc: { label: 'Viscose', assets: ['VP-01'], distK: 1.1 }, spin: { label: 'Spinning', assets: ['SP-01', 'SP-02'], distK: 1.0 },
    after: { label: 'After-treat', assets: ['AT-01', 'DRY-01'], distK: 1.1 }, cs2: { label: 'CS₂ recovery', assets: ['CS2-01'], distK: 1.1 }, acid: { label: 'Acid station', assets: ['ACID-01'], distK: 1.2 }, power: { label: 'Power', assets: ['GRID-01'], distK: 1.5 } },
  tags: { pulp: 'Digester and bleach plant', pulpm: 'Pulp drying machine', visc: 'Viscose preparation', 'sp-01': 'Spinning machine 1', 'sp-02': 'Spinning machine 2', after: 'After-treatment and cutter', dry: 'Fibre dryer', cs2: 'CS₂ recovery', acid: 'Acid bath evaporation', power: 'Main incomer' },
  calls: {
    all: [['SP-02', 'breaks', 'SP-02 breaks'], ['SP-02', 'press', 'SP-02 spinneret pressure'], ['VP-01', 'kw', 'Viscose filterability'], ['ACID-01', 'dt', 'Acid bath ΔT'], ['CS2-01', 'stack', 'CS₂ stack'], ['DIG-01', 'r18', 'Pulp R18']],
    pulp: [['DIG-01', 'kappa', 'Kappa'], ['DIG-01', 'r18', 'R18'], ['BL-01', 'bright', 'Brightness'], ['BL-01', 'visc', 'Viscosity'], ['PM-01', 'rate', 'Pulp rate']],
    visc: [['VP-01', 'kw', 'Filterability'], ['VP-01', 'ripe', 'Ripeness'], ['VP-01', 'cell', 'Cellulose'], ['VP-01', 'cs2', 'CS₂ charge']],
    spin: [['SP-01', 'breaks', 'SP-01 breaks'], ['SP-01', 'acid', 'SP-01 acid'], ['SP-02', 'breaks', 'SP-02 breaks'], ['SP-02', 'press', 'SP-02 pressure'], ['SP-02', 'btemp', 'SP-02 bath temp']],
    after: [['AT-01', 'tenacity', 'Tenacity'], ['AT-01', 'denier', 'Denier spread'], ['AT-01', 'white', 'Whiteness'], ['DRY-01', 'moist', 'Fibre moisture'], ['DRY-01', 'steam', 'Steam per t']],
    cs2: [['CS2-01', 'rec', 'CS₂ recovery'], ['CS2-01', 'stack', 'Stack CS₂'], ['CS2-01', 'h2s', 'Stack H₂S']], acid: [['ACID-01', 'evap', 'Evaporation'], ['ACID-01', 'dt', 'Bath ΔT'], ['ACID-01', 'ss', 'Sodium sulphate']],
    power: [['GRID-01', 'load', 'Load'], ['GRID-01', 'water', 'Water per t']],
  },
  info: { all: ['Pulp and viscose staple fibre complex', 'Wood is cooked by prehydrolysis kraft and bleached to dissolving pulp; the pulp is steeped, xanthated with CS₂ and dissolved to viscose, spun into acid baths, washed, finished, cut and dried. CS₂ is recovered from the spinning exhaust and the acid bath is re-concentrated.',
    [['SP-02', 'breaks', 'SP-02 breaks'], ['VP-01', 'kw', 'Viscose filterability'], ['AT-01', 'tenacity', 'Tenacity'], ['CS2-01', 'rec', 'CS₂ recovery'], ['ACID-01', 'dt', 'Acid bath ΔT'], ['DIG-01', 'r18', 'Pulp R18']]] },
  flows: [['Pulp', 'pulp'], ['Viscose and acid', 'chem'], ['Spinning exhaust', 'gas']],
  watch: { all: 'Spinning breaks with rising spinneret pressure start upstream: poor viscose filterability (high Kw) from pulp with low R18. Acid bath ΔT rising means the evaporation station is behind and zinc and acid drift next.' },
};
export default twinBoards({ 'twin-complex': board });
