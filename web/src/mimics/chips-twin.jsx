/* Potato chips plant: one 3D twin of the whole process. Potatoes come from the two cold stores to the intake
   (destoner, washer, optical sorter), then each line peels, slices, fries in the continuous fryer heated by its
   thermic fluid heater, is checked by inline NIR and the colour camera with air-jet sorter, seasoned in the tumble
   drum and packed by three VFFS packers under nitrogen past the checkweigher. Slices, chips and packs move at the
   live line rates; the fryer oil colours by temperature in thermal. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, clamp } from './twin-geo.js';
import { shed, tank, motor, transformer, switchgear, camera, cabinet, stackLight, conveyor } from './twin-kit.js';
import { hut, floorQuad, pipe, drumDyn } from './twin-process.js';
import { chimney } from './twin-energy.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const POT = [176, 140, 90], RAW = [236, 222, 170], CHIP = [226, 180, 80];
const LN = [{ n: 1, y: -7 }, { n: 2, y: 7 }];
const XP = 6, XS = 11, XF = 15, XFL = 14, XN = 32, XV = 35, XSE = 40, XPK = 48;

function scene(F, L) {
  floorQuad(F, -44, -18, 64, 18, 'chips');
  /* cold stores */
  [['STR-01', -9], ['STR-02', 9]].forEach(([id, y]) => { box(F, { c: [-34, y, 0], s: [16, 14, 8], col: [206, 214, 222], a: id, u: id, cut: true, heat: V => V.r(id, 'temp', 8) }); box(F, { c: [-34, y, 8], s: [16.4, 14.4, 0.4], col: [150, 154, 160], a: id, u: id });
    for (let k = 0; k < 3; k++) box(F, { c: [-30 + k * 0 - 4 + k * 4, y - 7.2, 8.4], s: [2, 1.4, 1.2], col: C.steel, a: id, u: id }); });
  /* intake: hopper, destoner, washer, optical sorter, buffer */
  box(F, { c: [-21, 0, 0], s: [4, 4, 2.4], col: [176, 186, 196], a: 'PIN-01', u: 'PIN-01' });
  conveyor(F, L, { from: [-26, -9, 1.0], to: [-21, -1, 2.6], w: 1.2, a: 'PIN-01', u: 'PIN-01' });
  conveyor(F, L, { from: [-26, 9, 1.0], to: [-21, 1, 2.6], w: 1.2, a: 'PIN-01', u: 'PIN-01' });
  cyl(F, [-17, 0, 1.6], [-11, 0, 1.6], 1.2, { col: [150, 180, 200], a: 'PIN-01', u: 'PIN-01' }, 16);
  box(F, { c: [-8, 0, 0], s: [2.4, 2.4, 2.8], col: [214, 218, 222], a: 'PIN-01', u: 'PIN-01' });
  camera(F, L, { p: [-8, 0, 3.6], look: [-8, 0, 2.6], a: 'PIN-01', u: 'PIN-01', fov: 0.5, size: 0.6, frustum: false });
  shed(F, L, { x0: -4, y0: -14, x1: 58, y1: 14, h: 9, ridge: 1, bay: 8, u: 'chips' });
  LN.forEach(({ n, y }) => {
    conveyor(F, L, { from: [-6.6, 0, 1.4], to: [XP - 1.8, y, 2.0], w: 0.9, u: `PL-${n}` });
    /* abrasive peeler: roller bed in a hood */
    box(F, { c: [XP, y, 0], s: [3.4, 1.8, 1.4], col: [214, 218, 222], a: `PL-${n}`, u: `PL-${n}` });
    lathe(F, { o: [XP - 1.6, y, 1.8], ax: [1, 0, 0], prof: [[0.85, 0], [0.85, 3.2]], seg: 12, col: [200, 206, 214], a: `PL-${n}`, u: `PL-${n}`, two: true });
    /* centrifugal slicer and wash */
    lathe(F, { o: [XS, y, 1.0], prof: [[0.9, 0], [0.9, 1.0], [0.3, 1.5]], seg: 14, cap0: true, cap1: true, col: C.steel, a: `SL-${n}`, u: `SL-${n}` });
    box(F, { c: [XS, y, 0], s: [2.0, 2.0, 1.0], col: C.blue, a: `SL-${n}`, u: `SL-${n}` });
    box(F, { c: [XS + 2, y, 0.6], s: [2, 1.4, 0.9], col: [150, 180, 200], a: `SL-${n}`, u: `SL-${n}` });
    /* continuous fryer: oil pan, submerger, hood and stack; thermic fluid exchanger beside */
    box(F, { c: [XF + XFL / 2, y, 0.4], s: [XFL, 2.6, 1.2], col: [190, 176, 150], a: `FR-${n}`, u: `FR-${n}`, cut: true, heat: V => V.r(`FR-${n}`, 'oil_in', 182) });
    box(F, { c: [XF + XFL / 2, y, 1.6], s: [XFL - 1, 2.2, 1.4], col: [205, 208, 212], a: `FR-${n}`, u: `FR-${n}` });
    [XF + 3, XF + XFL - 3].forEach(x => cyl(F, [x, y, 3.0], [x, y, 8.5], 0.35, { col: C.steel, a: `FR-${n}`, u: `FR-${n}` }, 10));
    lathe(F, { o: [XF + 4, y + 2.6 * Math.sign(y), 0], ax: [1, 0, 0], prof: [[0.5, 0], [0.5, 4]], seg: 12, cap0: true, cap1: true, col: C.steel, a: `FR-${n}`, u: `FR-${n}`, heat: V => V.r(`TFH-${n}`, 'out', 262) });
    /* NIR over the belt, colour camera and air-jet sorter */
    conveyor(F, L, { from: [XF + XFL, y, 1.4], to: [XSE - 2, y, 1.4], w: 1.2, u: `NIR-${n}` });
    box(F, { c: [XN, y, 2.1], s: [1.0, 1.6, 0.6], col: [214, 218, 222], a: `NIR-${n}`, u: `NIR-${n}` }); mkLine(L)([[XN, y - 0.9, 0], [XN, y - 0.9, 2.4]], 0.1, C.struct, { a: `NIR-${n}`, u: `NIR-${n}` });
    box(F, { c: [XV, y, 1.0], s: [2.2, 2.0, 2.2], col: [214, 218, 222], a: `VIS-${n}`, u: `VIS-${n}` });
    camera(F, L, { p: [XV, y, 3.6], look: [XV, y, 1.5], a: `VIS-${n}`, u: `VIS-${n}`, fov: 0.6, size: 0.6, frustum: false });
    box(F, { c: [XV + 1.4, y + 1.4 * Math.sign(y), 0], s: [0.9, 0.9, 0.9], col: C.red, a: `VIS-${n}`, u: `VIS-${n}` });
    /* seasoner and distribution to the packers */
    box(F, { c: [XSE, y, 0], s: [3, 1.6, 1.2], col: C.dark, a: `SEA-${n}`, u: `SEA-${n}` });
    lathe(F, { o: [XSE + 0.6, y + 1.2 * Math.sign(y), 2.4], prof: [[0.2, 0], [0.6, 0.8], [0.6, 1.8]], seg: 12, cap1: true, col: C.white, a: `SEA-${n}`, u: `SEA-${n}` });
    conveyor(F, L, { from: [XSE + 2.4, y, 1.8], to: [XPK + 6, y, 3.6], w: 1.0, a: `SEA-${n}`, u: `SEA-${n}` });
    [1, 2, 3].forEach((k, i) => { const id = `PK-${n}${k}`; const x = XPK + i * 3.2;
      box(F, { c: [x, y + 2.2 * Math.sign(y), 0], s: [1.8, 1.6, 2.8], col: [214, 218, 222], a: id, u: id });
      lathe(F, { o: [x, y + 2.2 * Math.sign(y), 2.8], prof: [[0.15, 0], [0.7, 1.0], [0.7, 1.4]], seg: 10, cap1: false, col: C.steel, a: id, u: id });
      mkLine(L)([[x, y, 3.4], [x, y + 2.2 * Math.sign(y), 4.0]], 0.1, C.steel, { a: id, u: id }); });
    conveyor(F, L, { from: [XPK - 1, y + 4.2 * Math.sign(y), 0.9], to: [XPK + 10, y + 4.2 * Math.sign(y), 0.9], w: 0.8, a: `CW-${n}`, u: `CW-${n}` });
    box(F, { c: [XPK + 8.6, y + 4.2 * Math.sign(y), 0], s: [1.4, 1.2, 1.1], col: C.white, a: `CW-${n}`, u: `CW-${n}` });
    /* thermic fluid heater with stack */
    box(F, { c: [XF + 6, y + 7 * Math.sign(y), 0], s: [5, 3, 3.2], col: [176, 92, 74], a: `TFH-${n}`, u: `TFH-${n}`, cut: true, heat: V => V.r(`TFH-${n}`, 'out', 262) + 400 });
    chimney(F, { at: [XF + 9.5, y + 7 * Math.sign(y), 0], h: 12, r: 0.5, a: `TFH-${n}`, u: `TFH-${n}` });
    pipe(L, [[XF + 6, y + 5.5 * Math.sign(y), 2.6], [XF + 4, y + 2.6 * Math.sign(y), 2.6], [XF + 4, y + 2.6 * Math.sign(y), 1]], { a: `TFH-${n}`, u: `TFH-${n}`, flow: 'oil', w: 0.18 });
  });
  /* nitrogen generator, power */
  tank(F, L, { at: [60, -4, 0], r: 0.8, h: 3, roof: 0.3, col: [150, 170, 200], a: 'N2-01', u: 'N2-01' }); tank(F, L, { at: [60, -1.6, 0], r: 0.8, h: 3, roof: 0.3, col: [150, 170, 200], a: 'N2-01', u: 'N2-01' });
  box(F, { c: [60, 1.4, 0], s: [2, 1.6, 1.6], col: C.blue, a: 'N2-01', u: 'N2-01' });
  pipe(L, [[59, -2.8, 3.2], [57, 0, 6], [48, 0, 6], [48, -9, 6], [48, -9, 4.4]], { a: 'N2-01', u: 'N2-01', flow: 'gas' }); pipe(L, [[48, 0, 6], [48, 9, 6], [48, 9, 4.4]], { a: 'N2-01', u: 'N2-01', flow: 'gas' });
  transformer(F, L, { at: [60, 8, 0], a: 'PCC-01', u: 'PCC-01', s: 1.3 }); switchgear(F, L, { at: [60, 12.5, 0], n: 4, a: 'PCC-01', u: 'PCC-01' });
}
function dyn(F, L, t, V, motion) {
  LN.forEach(({ n, y }) => {
    const rate = motion ? clamp(V.r(`FR-${n}`, 'oil_in', 182) / 180, 0.5, 1.5) * 0.9 : 0;
    drumDyn(F, t, { from: [XSE - 1.3, y, 1.8], to: [XSE + 1.6, y, 1.6], r: 0.75, a: `SEA-${n}`, u: `SEA-${n}`, rpm: 12, col: C.steel, motion });
    for (let k = 0; k < 16; k++) { const x = XF + 0.6 + frac(k / 16 + t * rate / 14) * (XFL - 1.2); box(F, { c: [x, y + ((k % 3) - 1) * 0.6, 1.62], s: [0.5, 0.5, 0.04], col: [RAW, CHIP].map(c => c)[x > XF + XFL * 0.5 ? 1 : 0], a: `FR-${n}`, u: `FR-${n}` }); }
    for (let k = 0; k < 14; k++) { const x = XF + XFL + frac(k / 14 + t * rate / 10) * (XSE - 2 - XF - XFL); box(F, { c: [x, y + ((k % 3) - 1) * 0.4, 1.45], s: [0.4, 0.4, 0.05], col: CHIP, a: `VIS-${n}`, u: `NIR-${n}` }); }
    for (let k = 0; k < 6; k++) { const x = -6 + frac(k / 6 + t * 0.05) * (XP - 1.8 + 6); box(F, { c: [x, y * (x + 6) / (XP + 4.2), 1.5 + 0.5 * (x + 6) / (XP + 4.2)], s: [0.4, 0.4, 0.3], col: POT, u: `PL-${n}` }); }
    const ps = motion ? clamp(V.r(`PK-${n}1`, 'bpm', 90) / 90, 0.3, 2) : 0;
    for (let k = 0; k < 6; k++) { const x = XPK - 0.6 + frac(k / 6 + t * ps / 10) * 10.4; box(F, { c: [x, y + 4.2 * Math.sign(y), 0.95], s: [0.45, 0.25, 0.6], col: n === 1 ? [220, 60, 50] : [60, 140, 70], a: `CW-${n}`, u: `CW-${n}` }); }
  });
}
function marks(V, t) {
  const m = [blue([-8, 0, 2.6])];
  LN.forEach(({ n, y }) => { m.push(blue([XV, y, 1.4]), glow([XF + 6, y + 7 * Math.sign(y) - 1.6 * Math.sign(y), 0.6], 8, 0.5 + 0.15 * Math.sin(t * 5), '#f59a3c'));
    [1, 2, 3].forEach((k, i) => m.push(...stackLight([XPK + i * 3.2 + 0.7, y + 1.2 * Math.sign(y), 2.9], V.st(`PK-${n}${k}`)))); });
  if (V.r('FR-2', 'tpc', 18) > 24 || V.r('FR-2', 'ffa', 0.3) > 0.45) m.push(dot([XF + XFL / 2, 7, 3.2], 'Oil quality'));
  if (V.r('NIR-1', 'acryl', 500) > 750) m.push(dot([XN, -7, 2.8], 'Acrylamide'));
  return m;
}
const lineView = n => ({ label: `Line ${n}`, assets: [`PL-${n}`, `SL-${n}`, `FR-${n}`, `NIR-${n}`, `VIS-${n}`, `SEA-${n}`], distK: 0.8 });
const frCalls = n => [[`FR-${n}`, 'oil_in', 'Oil in'], [`FR-${n}`, 'oil_out', 'Oil out'], [`FR-${n}`, 'ffa', 'FFA'], [`FR-${n}`, 'tpc', 'Polar compounds'], [`NIR-${n}`, 'moist', 'Moisture'], [`NIR-${n}`, 'acryl', 'Acrylamide']];
const board = {
  title: '3D twin · potato chips plant · cold store to pack on both lines · live', note: '3D model of the plant as one process: cold stores, intake with destoner, washer and optical sorter, then on each line the abrasive peeler, centrifugal slicer, continuous fryer on its thermic fluid heater, inline NIR, colour camera with air-jet sorter, tumble seasoner, three VFFS packers under nitrogen and the checkweigher. Slices turn golden in the fryer and packs move at the live packer speed.',
  build: scene, dyn, marks, yaw: -0.5, pitch: 0.48, shadows: false, tmax: 400,
  views: { all: { label: 'Plant', tgt: [10, 0, 1], dist: 108 }, intake: { label: 'Intake', assets: ['STR-01', 'STR-02', 'PIN-01'], distK: 0.9 }, l1: lineView(1), l2: lineView(2), pack: { label: 'Packing', assets: ['PK-11', 'PK-12', 'PK-13', 'PK-21', 'PK-22', 'PK-23', 'CW-1', 'CW-2'], distK: 0.9 }, util: { label: 'Utilities', assets: ['TFH-1', 'TFH-2', 'N2-01', 'PCC-01'], distK: 0.8 } },
  tags: { 'STR-01': 'Cold stores', 'PIN-01': 'Intake and sorter', 'FR-1': 'Line 1 fryer', 'FR-2': 'Line 2 fryer', 'PK-12': 'L1 packers', 'PK-22': 'L2 packers', 'TFH-1': 'Thermic heater 1' },
  calls: { all: [['FR-2', 'tpc', 'FR-2 polar'], ['FR-2', 'ffa', 'FR-2 FFA'], ['NIR-1', 'acryl', 'L1 acrylamide'], ['VIS-1', 'dark', 'L1 dark chips'], ['PIN-01', 'sugar', 'Potato sugar'], ['PK-21', 'oee', 'PK-21 OEE']],
    intake: [['STR-01', 'temp', 'Store 1'], ['STR-01', 'co2', 'Store 1 CO₂'], ['STR-02', 'temp', 'Store 2'], ['PIN-01', 'tph', 'Intake'], ['PIN-01', 'solids', 'Solids'], ['PIN-01', 'sugar', 'Sugar']],
    l1: [...frCalls(1), ['SL-1', 'thick', 'Slice'], ['VIS-1', 'dark', 'Dark chips']], l2: [...frCalls(2), ['SL-2', 'thick', 'Slice'], ['VIS-2', 'dark', 'Dark chips']],
    pack: [['PK-11', 'oee', 'PK-11 OEE'], ['PK-13', 'o2', 'PK-13 O₂'], ['PK-21', 'oee', 'PK-21 OEE'], ['PK-23', 'seal', 'PK-23 seal'], ['CW-1', 'give', 'L1 give-away'], ['CW-2', 'give', 'L2 give-away']],
    util: [['TFH-1', 'out', 'TFH-1 out'], ['TFH-1', 'eff', 'TFH-1 efficiency'], ['TFH-2', 'out', 'TFH-2 out'], ['TFH-2', 'o2', 'TFH-2 O₂'], ['N2-01', 'purity', 'N₂ purity'], ['PCC-01', 'load', 'Plant load']] },
  info: { all: ['Chips plant', 'Stored potatoes are destoned, washed and sorted, peeled and sliced to 1.42 mm, fried in oil at about 180 °C, checked for moisture, oil, acrylamide and dark chips, seasoned and packed in nitrogen.',
    [['PIN-01', 'tph', 'Intake'], ['FR-1', 'oil_in', 'FR-1 oil in'], ['FR-2', 'oil_in', 'FR-2 oil in'], ['NIR-1', 'moist', 'L1 moisture'], ['PK-11', 'oee', 'PK-11 OEE'], ['PK-21', 'oee', 'PK-21 OEE']]] },
  flows: [['Thermic fluid', 'oil'], ['Nitrogen', 'gas']], flowNote: 'Slices turn golden in the fryer; packs move at the live packer speed',
  watch: { all: 'Polar compounds and free fatty acid rising in a fryer at low oil turnover mean the oil is ageing: top up fresh oil before the chips taste stale.' },
};

export default twinBoards({ 'twin-chips-plant': board });
