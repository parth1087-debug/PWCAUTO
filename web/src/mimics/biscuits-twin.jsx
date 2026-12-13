/* Biscuit bakery: one 3D twin of the whole plant, each line drawn whole from flour to case. Flour silos and the
   sifter with its sieve camera feed the three mixers; line 1 (glucose) is rotary moulded, line 2 (cream sandwich) and
   line 3 (cracker) are sheeted and cut; each runs through its gas-fired tunnel oven, the oven-exit camera and NIR, the
   cooler, then flow-wrap packer, checkweigher and case packer to the code reader. Biscuits, packs and cases move at
   the live band and packer speeds; oven zones colour by temperature in thermal. A second twin holds the utilities. */
import { twinBoards } from './twin3d.jsx';
import { C, box, cyl, lathe, quad, mkLine, frac, clamp, pw } from './twin-geo.js';
import { shed, tank, motor, compressor, chiller, transformer, switchgear, camera, cabinet, stackLight, conveyor } from './twin-kit.js';
import { hut, floorQuad, pipe } from './twin-process.js';

const glow = (p, r = 6, o = 1, fill) => ({ p, kind: 'glow', r, o, ...(fill ? { fill } : {}) });
const blue = p => ({ p, kind: 'glow', r: 5, fill: 'url(#tw-blue)', o: 0.8 });
const dot = (p, label, bad = true) => ({ p, kind: 'dot', r: 6, col: bad ? [229, 72, 77] : [230, 160, 40], a: 1, label });
const ZB = 1.0; const BIS = [214, 170, 100]; const DOUGH = [236, 218, 180]; const PACK = [[200, 60, 60], [60, 90, 170], [220, 170, 60]];
/* line: id suffix, y, oven length, former, has sandwich, has x-ray */
const LINES = [{ n: 1, y: -11, ov: 46, form: 'MLD-L1', zones: 5 }, { n: 2, y: 0, ov: 40, form: 'SHT-L2', zones: 5, sw: true, xr: true }, { n: 3, y: 11, ov: 34, form: 'SHT-L3', zones: 4 }];
const X0 = 4, VX = l => X0 + 2 + l.ov + 1.5, CX = l => VX(l) + 3, PX = 80, CWX = 86, CPX = 94, OX = 104;
const zoneT = (V, l, k) => { const o = `OVN-L${l.n}`; const z2 = V.r(o, 'z2_temp', 245), z4 = V.r(o, 'z4_temp', 212); return pw([[0, 190], [1, z2], [2, (z2 + z4) / 2 + 8], [3, z4], [4, 170]], l.zones === 4 ? k * 4 / 3 : k); };

function scenePlant(F, L) {
  floorQuad(F, -34, -18, 112, 18, 'bake');
  shed(F, L, { x0: -22, y0: -16, x1: 110, y1: 16, h: 8, ridge: 1.2, bay: 8.8, u: 'bake' });
  /* flour silos, sifter, sieve camera, flour lines to the mixers */
  [['SIL-01', -6], ['SIL-02', 5]].forEach(([id, y]) => lathe(F, { o: [-30, y, 0], prof: [[0.4, 3], [2.4, 5.4], [2.4, 16], [0.6, 17]], seg: 16, cap1: true, col: C.white, a: id, u: id }));
  [[-32, -8], [-28, -8], [-32, -4], [-28, -4], [-32, 3], [-28, 3], [-32, 7], [-28, 7]].forEach(([x, y]) => mkLine(L)([[x, y, 0], [x, y, 5]], 0.16, C.struct, { u: 'SIL-01', a: y < 0 ? 'SIL-01' : 'SIL-02' }));
  box(F, { c: [-21, 0, 3.2], s: [2.6, 2.6, 2.2], col: [214, 218, 222], a: 'SIV-01', u: 'SIV-01' });
  camera(F, L, { p: [-21, -2.2, 6.2], look: [-21, 0, 5.4], a: 'SIV-01', u: 'SIV-01', fov: 0.6, size: 0.7, frustum: false });
  [[-22.2, -1.2], [-19.8, -1.2], [-22.2, 1.2], [-19.8, 1.2]].forEach(([x, y]) => mkLine(L)([[x, y, 0], [x, y, 3.2]], 0.14, C.struct, { a: 'SIV-01', u: 'SIV-01' }));
  pipe(L, [[-30, -6, 3], [-26, -6, 6.4], [-21, 0, 6.4], [-21, 0, 5.4]], { a: 'SIL-01', u: 'SIL-01', flow: 'pellet', w: 0.22 });
  pipe(L, [[-30, 5, 3], [-26, 5, 6.4], [-21, 0, 6.4]], { a: 'SIL-02', u: 'SIL-02', flow: 'pellet', w: 0.22 });
  /* mixers, each over its line's dough feed */
  LINES.forEach((l, i) => {
    const m = `MIX-0${l.n}`;
    box(F, { c: [-14, l.y, 2.2], s: [3.6, 2.4, 2.2], col: [200, 206, 214], a: m, u: m });
    cyl(F, [-15.8, l.y, 3.3], [-12.2, l.y, 3.3], 1.15, { col: [190, 196, 204], a: m, u: m, heat: V => V.r(m, 'dough_temp', 28) }, 16);
    motor(F, L, { at: [-11.4, l.y, 3.3], ax: [1, 0, 0], len: 1.2, r: 0.4, a: m, u: m });
    [[-15.6, -1], [-12.4, -1], [-15.6, 1], [-12.4, 1]].forEach(([x, dy]) => mkLine(L)([[x, l.y + dy, 0], [x, l.y + dy, 2.2]], 0.12, C.struct, { a: m, u: m }));
    pipe(L, [[-21, 0, 3.2], [-17, l.y, 5], [-14, l.y, 5], [-14, l.y, 4.4]], { a: m, u: m, flow: 'pellet', w: 0.16 });
    conveyor(F, L, { from: [-11, l.y, 1.0], to: [X0 - 2.5, l.y, ZB + 0.6], w: 1.2, a: m, u: m });
  });
  /* forming, oven, vision, cooler and packing on each line */
  LINES.forEach((l, i) => {
    const o = `OVN-L${l.n}`, v = `VIS-L${l.n}`, f = l.form, y = l.y;
    if (l.n === 1) { box(F, { c: [X0 - 1, y, 0], s: [3, 2.4, 1.6], col: [214, 218, 222], a: f, u: f }); cyl(F, [X0 - 1, y - 1.2, 2.0], [X0 - 1, y + 1.2, 2.0], 0.5, { col: C.steel, a: f, u: f }, 14); lathe(F, { o: [X0 - 1, y, 2.4], prof: [[0.5, 0], [1.1, 1.0], [1.1, 1.4]], seg: 12, cap1: false, col: C.steel, a: f, u: f }); }
    else { box(F, { c: [X0 - 1.2, y, 0], s: [3.8, 2.4, 1.2], col: [214, 218, 222], a: f, u: f }); [-2.4, -1.2, 0].forEach(dx => cyl(F, [X0 + dx, y - 1.2, 1.6], [X0 + dx, y + 1.2, 1.6], 0.35, { col: C.steel, a: f, u: f }, 12)); cyl(F, [X0 + 0.9, y - 1.2, 1.4], [X0 + 0.9, y + 1.2, 1.4], 0.3, { col: C.orange, a: f, u: f }, 10); }
    mkLine(L)([[X0 - 2.6, y, ZB], [CX(l) + 13, y, ZB]], 1.4, [120, 126, 134], { a: o, u: o, op: 0.9 });
    for (let k = 0; k < l.zones; k++) {
      const x0 = X0 + 2 + k * l.ov / l.zones, x1 = x0 + l.ov / l.zones - 0.2;
      box(F, { c: [(x0 + x1) / 2, y, 0.3], s: [x1 - x0, 2.6, 1.8], col: [196, 198, 200], a: o, u: o, cut: true, heat: V => zoneT(V, l, k) });
      cyl(F, [(x0 + x1) / 2, y, 2.1], [(x0 + x1) / 2, y, 4.2], 0.25, { col: C.steel, a: o, u: o }, 8);
      box(F, { c: [(x0 + x1) / 2, y - 1.8, 0], s: [1.0, 0.6, 1.6], col: C.blue, a: o, u: o });
    }
    pipe(L, [[X0 + 2, y - 2.2, 0.6], [X0 + 2 + l.ov, y - 2.2, 0.6]], { a: o, u: o, flow: 'gasf', w: 0.12 });
    box(F, { c: [VX(l), y, 0], s: [1.8, 2.4, 2.4], col: [214, 218, 222], a: v, u: v });
    camera(F, L, { p: [VX(l), y, 2.3], look: [VX(l), y, ZB], a: v, u: v, fov: 0.8, size: 0.6, frustum: false });
    box(F, { c: [CX(l) + 6.5, y, 1.0], s: [13, 2.2, 0.15], col: [150, 180, 200], a: `COOL-L${l.n}`, u: `COOL-L${l.n}` });
    if (l.sw) { box(F, { c: [CX(l) + 17, y, 0], s: [5, 2.6, 2.0], col: [214, 218, 222], a: 'SW-L2', u: 'SW-L2' }); lathe(F, { o: [CX(l) + 16, y + 1.8, 2.0], prof: [[0.5, 0], [0.5, 1.2], [0.2, 1.4]], seg: 12, cap0: true, cap1: true, col: C.white, a: 'SW-L2', u: 'SW-L2' }); }
    conveyor(F, L, { from: [CX(l) + 13, y, ZB], to: [PX - 2, y, ZB], w: 1.2, u: `PK-L${l.n}` });
    /* packing island */
    box(F, { c: [PX, y, 0], s: [4.4, 1.8, 1.6], col: [214, 218, 222], a: `PK-L${l.n}`, u: `PK-L${l.n}` });
    lathe(F, { o: [PX - 1.2, y, 1.6], prof: [[0.5, 0], [0.5, 0.9]], seg: 12, cap1: true, col: PACK[i], a: `PK-L${l.n}`, u: `PK-L${l.n}` });
    conveyor(F, L, { from: [PX + 2.2, y, ZB], to: [CPX - 2, y, ZB], w: 0.8, a: `PK-L${l.n}`, u: `PK-L${l.n}` });
    const cw = `CW-L${l.n}`;
    box(F, { c: [CWX, y, 0], s: [1.6, 1.4, 1.1], col: C.white, a: cw, u: cw }); lathe(F, { o: [CWX + 1.4, y, 0.6], ax: [1, 0, 0], prof: [[0.7, 0], [0.7, 0.4]], seg: 4, cap0: true, cap1: true, col: [90, 120, 160], a: cw, u: cw });
    if (l.xr) { box(F, { c: [CWX - 3, y, 0.2], s: [1.8, 1.8, 1.8], col: [200, 190, 120], a: 'XR-L2', u: 'XR-L2' }); }
    const cp = `CP-L${l.n}`; box(F, { c: [CPX, y, 0], s: [3.4, 2.6, 2.4], col: [214, 218, 222], a: cp, u: cp }); quad(F, [[CPX - 1.4, y - 1.31, 0.8], [CPX + 1.4, y - 1.31, 0.8], [CPX + 1.4, y - 1.31, 2.1], [CPX - 1.4, y - 1.31, 2.1]], { col: C.glass, a: cp, u: cp });
    conveyor(F, L, { from: [CPX + 1.8, y, 0.8], to: [OX - 1, y * 0.3, 0.8], w: 0.9, u: 'OCR-01' });
  });
  /* code and count reader before the dispatch lane, cream room, hygiene cameras */
  box(F, { c: [OX + 2, 0, 0], s: [6, 2.4, 0.8], col: C.dark, a: 'OCR-01', u: 'OCR-01' });
  mkLine(L)([[OX, -1.6, 0], [OX, -1.6, 3], [OX, 1.6, 3], [OX, 1.6, 0]], 0.12, C.struct, { a: 'OCR-01', u: 'OCR-01' });
  camera(F, L, { p: [OX, 0, 2.8], look: [OX, 0, 1.0], a: 'OCR-01', u: 'OCR-01', fov: 0.6, size: 0.6 });
  hut(F, L, { at: [CX(LINES[1]) + 17, 6, 0], s: [6, 3.4, 3], a: 'CRM-01', u: 'CRM-01', col: [214, 226, 232] });
  [[0, -15], [40, 15], [76, -15], [100, 15]].forEach(([x, y]) => { mkLine(L)([[x, y, 0], [x, y, 6.5]], 0.14, C.dark, { a: 'HYG-01', u: 'HYG-01' }); camera(F, L, { p: [x, y * 0.95, 6.5], look: [x + 6, 0, 0], a: 'HYG-01', u: 'HYG-01', size: 1.0, frustum: false }); });
}
function dynPlant(F, L, t, V, motion) {
  LINES.forEach((l, i) => {
    const o = `OVN-L${l.n}`; const bs = motion ? clamp(V.r(o, 'band_speed', 8) / 60 * 3, 0.1, 2) : 0;
    const x0 = X0 - 2, x1 = CX(l) + 13; const n = 34; const span = x1 - x0;
    for (let k = 0; k < n; k++) { const x = x0 + frac(k / n + t * bs / span) * span; const baked = clamp((x - X0 - 2) / l.ov, 0, 1);
      const col = baked <= 0 ? DOUGH : [DOUGH[0] + (BIS[0] - DOUGH[0]) * baked, DOUGH[1] + (BIS[1] - DOUGH[1]) * baked, DOUGH[2] + (BIS[2] - DOUGH[2]) * baked];
      [-0.6, 0, 0.6].forEach(dy => box(F, { c: [x, l.y + dy, ZB + 0.06], s: [0.38, 0.38, 0.08], col, a: x < X0 + 2 + l.ov && x > X0 + 2 ? o : `COOL-L${l.n}`, u: o })); }
    const ps = motion ? clamp(V.r(`PK-L${l.n}`, 'packs_min', 160) / 160 * 1.2, 0.2, 2) : 0;
    for (let k = 0; k < 7; k++) { const x = PX + 2.4 + frac(k / 7 + t * ps / 8) * (CPX - 2 - PX - 2.4); box(F, { c: [x, l.y, ZB + 0.08], s: [0.6, 0.35, 0.12], col: PACK[i], a: `CW-L${l.n}`, u: `PK-L${l.n}` }); }
    for (let k = 0; k < 3; k++) { const f = frac(k / 3 + t * ps / 40); const x = CPX + 1.8 + f * (OX - 1 - CPX - 1.8), y = l.y + (l.y * 0.3 - l.y) * f; box(F, { c: [x, y, 0.85], s: [0.8, 0.6, 0.5], col: C.tan, a: 'OCR-01', u: 'OCR-01' }); }
  });
}
function marksPlant(V, t) {
  const m = [blue([-21, 0, 5.2]), blue([OX, 0, 1.0])];
  LINES.forEach((l, i) => { const o = `OVN-L${l.n}`; for (let k = 1; k < l.zones; k += 2) m.push(glow([X0 + 2 + (k + 0.5) * l.ov / l.zones, l.y - 1.4, 0.4], 7, 0.45 + 0.1 * Math.sin(t * 6 + k), '#f59a3c'));
    m.push(blue([VX(l), l.y, ZB + 0.1]), ...stackLight([PX + 1.8, l.y - 1.0, 1.7], V.st(`PK-L${l.n}`)), ...stackLight([CPX + 1.4, l.y - 1.4, 2.5], V.st(`CP-L${l.n}`))); });
  if (V.r('OVN-L2', 'z2_temp', 245) < 235) m.push(dot([X0 + 2 + 1.5 * 40 / 5, 0, 2.4], 'Zone 2 burner'));
  if (V.r('PK-L3', 'microstops', 6) > 10) m.push(dot([PX, 11, 2.2], 'Micro-stops'));
  return m;
}
const lineView = n => ({ label: `Line ${n}`, assets: [`OVN-L${n}`, `VIS-L${n}`, `COOL-L${n}`, `PK-L${n}`, `CW-L${n}`, `CP-L${n}`], distK: 0.75 });
const ovenCalls = n => [[`OVN-L${n}`, 'band_speed', 'Band speed'], [`OVN-L${n}`, 'z2_temp', 'Zone 2'], [`OVN-L${n}`, 'z4_temp', 'Zone 4'], [`OVN-L${n}`, 'gas_flow', 'Gas'], [`VIS-L${n}`, 'colour_l', 'Bake colour'], [`VIS-L${n}`, 'moisture', 'Moisture']];
const boardPlant = {
  title: '3D twin · biscuit plant · flour to case on all three lines · live', note: '3D model of the bakery: flour silos and sifter with the sieve camera, three mixers, the rotary moulder of line 1 and the sheeters of lines 2 and 3, the tunnel ovens by zone, the oven-exit cameras, coolers, cream sandwicher and cream room, and the packing islands with checkweighers, X-ray and case packers to the code reader. Biscuits bake from dough colour to golden as they move at the live band speed.',
  build: scenePlant, dyn: dynPlant, marks: marksPlant, yaw: -0.5, pitch: 0.45, shadows: false, tmax: 400,
  views: { all: { label: 'Plant', tgt: [32, 0, 0], dist: 118 }, dough: { label: 'Dough room', assets: ['SIL-01', 'SIL-02', 'SIV-01', 'MIX-01', 'MIX-02', 'MIX-03'], distK: 0.8 }, l1: lineView(1), l2: { ...lineView(2), assets: [...lineView(2).assets, 'SW-L2', 'XR-L2'] }, l3: lineView(3), pack: { label: 'Packing', assets: ['PK-L1', 'PK-L2', 'PK-L3', 'CP-L1', 'CP-L2', 'CP-L3', 'OCR-01'], distK: 0.8 } },
  tags: { 'MIX-02': 'Mixers', 'OVN-L1': 'Line 1 · glucose oven', 'OVN-L2': 'Line 2 · cream oven', 'OVN-L3': 'Line 3 · cracker oven', 'SW-L2': 'Sandwicher', 'PK-L2': 'Packing islands', 'OCR-01': 'Code reader' },
  calls: { all: [['OVN-L2', 'z2_temp', 'L2 zone 2'], ['VIS-L2', 'colour_l', 'L2 bake colour'], ['MIX-01', 'dough_temp', 'Dough L1'], ['PK-L3', 'oee', 'L3 packer OEE'], ['CW-L1', 'pack_wt', 'L1 pack weight'], ['SIV-01', 'finds', 'Sieve finds']],
    dough: [['SIL-01', 'level', 'Silo 1'], ['SIL-02', 'level', 'Silo 2'], ['SIV-01', 'finds', 'Sieve finds'], ['MIX-01', 'dough_temp', 'MIX-01 dough'], ['MIX-02', 'dough_temp', 'MIX-02 dough'], ['MIX-03', 'jacket_temp', 'MIX-03 jacket']],
    l1: [...ovenCalls(1), ['MLD-L1', 'piece_wt', 'Piece weight'], ['PK-L1', 'oee', 'Packer OEE']], l2: [...ovenCalls(2), ['SW-L2', 'cream_wt', 'Cream'], ['XR-L2', 'fb_rej', 'X-ray rejects']], l3: [...ovenCalls(3), ['PK-L3', 'oee', 'Packer OEE'], ['PK-L3', 'microstops', 'Micro-stops']],
    pack: [['PK-L1', 'packs_min', 'L1 packs'], ['PK-L2', 'packs_min', 'L2 packs'], ['PK-L3', 'packs_min', 'L3 packs'], ['CW-L2', 'pack_wt', 'L2 pack weight'], ['CP-L3', 'jam_min', 'L3 case jams'], ['OCR-01', 'code_ok', 'Codes read']] },
  info: { all: ['Biscuit plant', 'Sifted flour is mixed to dough at 27–29 °C, moulded or sheeted and cut, baked in the gas tunnel ovens, checked by camera and NIR at the oven exit, cooled, sandwiched with cream on line 2, flow-wrapped, weighed, X-rayed and packed into cases.',
    [['OVN-L1', 'band_speed', 'L1 band'], ['OVN-L2', 'band_speed', 'L2 band'], ['OVN-L3', 'band_speed', 'L3 band'], ['PK-L1', 'oee', 'L1 packer OEE'], ['PK-L2', 'oee', 'L2 packer OEE'], ['PK-L3', 'oee', 'L3 packer OEE']]] },
  flows: [['Flour', 'pellet'], ['Oven gas', 'gasf']], flowNote: 'Biscuits move at the live band speed and turn golden in the oven',
  watch: { all: 'A low zone 2 on the cream line gives pale, moist biscuits that break in the sandwicher: check the burners of that zone before raising the band speed.' },
};

/* ================= utilities ================= */
function sceneUtil(F, L) {
  floorQuad(F, -8, -8, 26, 10, 'utl');
  box(F, { c: [0, 0, 0], s: [10, 8, 0.2], col: C.concrete, u: 'CH-01' });
  chiller(F, L, { at: [-3, -1.5, 0.2], a: 'CH-01', u: 'CH-01', s: 1.3 });
  tank(F, L, { at: [3, 2.5, 0.2], r: 0.8, h: 2.4, roof: 0.3, col: C.white, a: 'CH-01', u: 'CH-01' });
  pipe(L, [[3.6, -1.5, 1.2], [5, -1.5, 3.4], [5, 8, 3.4]], { a: 'CH-01', u: 'CH-01', flow: 'chw' });
  compressor(F, L, { at: [9, -2.5, 0], a: 'AC-01', u: 'AC-01', s: 1.2 }); compressor(F, L, { at: [9, 1.5, 0], a: 'AC-02', u: 'AC-02', s: 1.2 });
  pipe(L, [[12, 0, 2.6], [14, 0, 3.4], [14, 8, 3.4]], { u: 'AC-01', flow: 'air' });
  transformer(F, L, { at: [19, -3, 0], a: 'MDB-01', u: 'MDB-01', s: 1.4 }); switchgear(F, L, { at: [19, 3, 0], n: 6, a: 'MDB-01', u: 'MDB-01' });
}
const marksUtil = V => [...stackLight([8, -3.6, 2.4], V.st('AC-01')), ...stackLight([8, 0.4, 2.4], V.st('AC-02')), ...stackLight([-3, -2.8, 2.4], V.st('CH-01'))];
const boardUtil = {
  title: '3D twin · bakery utilities · chilled water, air and power · live', note: '3D model of the utility room: the 110 TR chiller for the dough jackets and cream room, the two 75 kW compressors and the 22 kV incomer.',
  build: sceneUtil, marks: marksUtil, yaw: -0.5, pitch: 0.5, shadows: false,
  views: { all: { label: 'Utilities', distK: 0.9 }, 'CH-01': { label: 'Chiller', assets: ['CH-01'], distK: 1.3 }, air: { label: 'Air', assets: ['AC-01', 'AC-02'], distK: 1.3 }, 'MDB-01': { label: 'Power', assets: ['MDB-01'], distK: 1.4 } },
  tags: { 'CH-01': 'Chiller 110 TR', 'AC-01': 'Compressors 1 and 2', 'MDB-01': '22 kV incomer' },
  calls: { all: [['CH-01', 'supply_temp', 'Chilled water'], ['CH-01', 'delta_t', 'ΔT'], ['AC-01', 'load_factor', 'AC-01 load'], ['AC-02', 'pressure', 'Air header'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']],
    'CH-01': [['CH-01', 'supply_temp', 'Supply'], ['CH-01', 'delta_t', 'ΔT'], ['CH-01', 'power', 'Power']], air: [['AC-01', 'load_factor', 'AC-01 load'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'load_factor', 'AC-02 load'], ['AC-02', 'pressure', 'Pressure']],
    'MDB-01': [['MDB-01', 'load', 'Load'], ['MDB-01', 'pf', 'Power factor']] },
  info: { all: ['Bakery utilities', 'Chilled water holds the dough at 27–29 °C and the cream room cool; compressed air drives the packers and case packers; the 22 kV incomer feeds the plant.',
    [['CH-01', 'supply_temp', 'Chilled water'], ['CH-01', 'power', 'Chiller power'], ['AC-01', 'power', 'AC-01 power'], ['AC-02', 'power', 'AC-02 power'], ['MDB-01', 'load', 'Plant load'], ['MDB-01', 'pf', 'Power factor']]] },
  flows: [['Chilled water', 'chw'], ['Compressed air', 'air']],
  watch: { all: 'Chilled water supply above 10 °C lets the dough run warm in the mixers: the biscuits spread and pack weight drifts.' },
};

export default twinBoards({ 'twin-bake-plant': boardPlant, 'twin-bake-util': boardUtil });
