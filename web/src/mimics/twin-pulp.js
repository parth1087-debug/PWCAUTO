/* Pulp, paper and fibre equipment for the 3D twins: paper (or pulp drying) machine with its moving sheet, continuous
   digester, bleach towers with washers, recovery boiler, evaporator train, clarifiers. Conventions as twin-kit.js. */
import { C, add, lathe, box, cyl, quad, mkLine, frac } from './twin-geo.js';
import { tank } from './twin-kit.js';
import { chimney } from './twin-energy.js';

const roll = (F, x, y, z, r, w, { a, u, rot = 0, col = C.steel, onlyCut }) => lathe(F, { o: [x, y - w / 2, z], ax: [0, 1, 0], prof: [[r, 0], [r, w]], seg: 12, cap0: true, cap1: true, rot, stripe: 2, stripeCol: [120, 126, 134], col, a, u, onlyCut });
/* sheet path along x (x, z pairs) at y */
const PATH = (x0, len) => { const s = len / 60; return [[x0, 2.4], [x0 + 9 * s, 2.4], [x0 + 12 * s, 3.2], [x0 + 17 * s, 3.2], [x0 + 19 * s, 3.6], [x0 + 49 * s, 3.6], [x0 + 52 * s, 4], [x0 + 56 * s, 4], [x0 + 58 * s, 3.4]]; };
/** Paper machine along +x: headbox, wire table, press section, hooded dryer section, size press, calender and reel.
 *  ids: { pm, dry, wnd, sp } assets; sheet colour col. */
export function paperMachine(F, L, { at = [0, 0, 0], len = 60, w = 4.6, ids, u, col = [236, 232, 220] }) {
  const [x0, y0] = at; const s = len / 60; const ln = mkLine(L); const { pm, dry, wnd } = ids;
  box(F, { c: [x0 + 30 * s, y0, 0], s: [len + 6, w + 3, 0.6], col: C.concrete, u }); /* machine floor */
  /* headbox and wire */
  box(F, { c: [x0 - 1, y0, 0.6], s: [2.4, w + 0.6, 2.4], col: C.blue, a: pm, u });
  box(F, { c: [x0 + 4.5 * s, y0, 0.6], s: [9 * s, w + 0.8, 1.6], col: [120, 140, 160], a: pm, u });
  /* press section frame */
  [-1, 1].forEach(k => box(F, { c: [x0 + 14.5 * s, y0 + k * (w / 2 + 0.5), 0.6], s: [5 * s, 0.6, 4], col: [96, 118, 150], a: pm, u }));
  /* dryer section hood */
  box(F, { c: [x0 + 34 * s, y0, 0.6], s: [30 * s, w + 2.4, 6], col: [200, 196, 186], a: dry, u, cut: true, heat: V => 60 + V.r(dry, 'dew', 58) });
  for (let k = 0; k < 4; k++) cyl(F, [x0 + (22 + k * 8) * s, y0, 6.6], [x0 + (22 + k * 8) * s, y0, 9], 0.5, { col: C.steel, a: dry, u }, 10);
  /* size press, calender stack, reel */
  [-1, 1].forEach(k => box(F, { c: [x0 + 51 * s, y0 + k * (w / 2 + 0.5), 0.6], s: [2.6, 0.6, 4.4], col: [96, 118, 150], a: pm, u }));
  [-1, 1].forEach(k => box(F, { c: [x0 + 55 * s, y0 + k * (w / 2 + 0.5), 0.6], s: [2, 0.6, 5.2], col: [96, 118, 150], a: pm, u }));
  [-1, 1].forEach(k => box(F, { c: [x0 + 59.5 * s, y0 + k * (w / 2 + 0.5), 0.6], s: [1.4, 0.6, 3.6], col: [96, 118, 150], a: wnd, u }));
  /* sheet */
  const P = PATH(x0, len); for (let i = 0; i < P.length - 1; i++) { const [xa, za] = P[i], [xb, zb] = P[i + 1]; quad(F, [[xa, y0 - w / 2, za], [xb, y0 - w / 2, zb], [xb, y0 + w / 2, zb], [xa, y0 + w / 2, za]], { col: i < 2 ? [200, 206, 210] : col, a: i < 3 ? pm : i < 5 ? dry : pm, u }); }
  /* winder beyond the reel */
  box(F, { c: [x0 + 66 * s, y0, 0], s: [3, w + 1, 2.2], col: C.green, a: wnd, u });
  ln([[x0 + 60 * s, y0, 3.6], [x0 + 64.5 * s, y0, 2.2]], 0.14, col, { a: wnd, u });
}
/** Moving parts: press and dryer rolls, sheet marks at machine speed, the jumbo reel growing. */
export function paperMachineDyn(F, L, t, V, { at = [0, 0, 0], len = 60, w = 4.6, ids, u, motion = true, col = [236, 232, 220] }) {
  const [x0, y0] = at; const s = len / 60; const { pm, dry, wnd } = ids; const sp = V.r(pm, 'speed', 900); const tt = motion ? t : 0; const rot = tt * sp / 200;
  [[13, 3.6], [13, 2.8], [16, 3.6], [16, 2.8]].forEach(([x, z]) => roll(F, x0 + x * s, y0, z, 0.4, w + 0.4, { a: pm, u, rot }));
  for (let k = 0; k < 10; k++) { roll(F, x0 + (21 + k * 3) * s, y0, 2.8, 0.75, w, { a: dry, u, rot, col: [170, 176, 184], onlyCut: true }); roll(F, x0 + (22.5 + k * 3) * s, y0, 4.4, 0.75, w, { a: dry, u, rot: -rot, col: [170, 176, 184], onlyCut: true }); }
  [3.4, 4.2, 5.0].forEach((z, i) => roll(F, x0 + 55 * s, y0, z, 0.38, w + 0.3, { a: pm, u, rot: i % 2 ? -rot : rot, col: [90, 96, 104] }));
  const grow = 0.6 + frac(tt / 90) * 1.0; lathe(F, { o: [x0 + 59.5 * s, y0 - w / 2, 3.6 - grow + 0.4], ax: [0, 1, 0], prof: [[0.25, 0], [grow, 0], [grow, w], [0.25, w]], seg: 16, cap0: true, cap1: true, rot: -rot * 0.4, stripe: 3, stripeCol: [210, 206, 196], col, a: wnd, u });
  const P = PATH(x0, len); const ln = mkLine(L); const off = frac(tt * Math.min(6, sp / 200) / 2) * 2;
  for (let x = P[0][0] + off; x < P[P.length - 1][0]; x += 2) { let z = P[0][1]; for (let i = 0; i < P.length - 1; i++) if (x >= P[i][0] && x < P[i + 1][0]) z = P[i][1] + (P[i + 1][1] - P[i][1]) * (x - P[i][0]) / (P[i + 1][0] - P[i][0]); if (x > x0 + 19 * s && x < x0 + 49 * s) continue; ln([[x, y0 - w / 2 + 0.1, z + 0.03], [x, y0 + w / 2 - 0.1, z + 0.03]], 0.04, [150, 150, 140], { u, op: 0.5 }); }
}
/** Continuous digester with chip bin, steaming vessel and flash tanks. */
export function digester(F, L, { at, h = 34, r = 2.4, a, u, heat }) {
  lathe(F, { o: at, prof: [[0.4, 0], [r * 0.9, 1.6], [r, 3], [r, h * 0.55], [r * 0.85, h * 0.6], [r * 0.85, h], [0.4, h + 1.4]], seg: 18, cap0: true, cap1: true, col: [196, 196, 188], a, u, cut: true, heat });
  tank(F, L, { at: add(at, [5, 0, 10]), r: 1.6, h: 6, cone: 2, roof: 0.6, col: [196, 196, 188], a, u });
  mkLine(L)([add(at, [5, 0, 19]), add(at, [5, 0, h + 2]), add(at, [0, 0, h + 2])], 0.3, C.steel, { a, u });
  [-5, -8].forEach(dx => tank(F, L, { at: add(at, [dx, 2, 0]), r: 1.1, h: 4, roof: 0.5, col: C.white, a, u }));
  for (let z = 8; z < h; z += 8) mkLine(L)(Array.from({ length: 13 }, (_, j) => { const th = j / 12 * Math.PI * 2; return add(at, [(r + 0.8) * Math.cos(th), (r + 0.8) * Math.sin(th), z]); }), 0.06, C.yellow, { a, u, op: 0.7 });
}
/** Bleach line: n towers with a drum washer after each. */
export function bleachLine(F, L, { at, n = 4, a, u }) {
  for (let k = 0; k < n; k++) { const p = add(at, [k * 6, 0, 0]);
    tank(F, L, { at: p, r: 2, h: 16, roof: 0.6, col: k % 2 ? [220, 220, 210] : [200, 214, 200], a, u, cut: true, heat: () => 70 + k * 5 });
    lathe(F, { o: add(p, [-1.6, 4, 2.2]), ax: [1, 0, 0], prof: [[1.2, 0], [1.2, 3.2]], seg: 14, cap0: true, cap1: true, col: [150, 170, 190], a, u });
    box(F, { c: add(p, [0, 4, 0]), s: [4, 3, 1], col: C.dark, a, u }); }
}
/** Recovery boiler house with stack and smelt spouts. */
export function recoveryBoiler(F, L, { at, a, u, h = 32 }) {
  box(F, { c: at, s: [14, 12, h], col: [206, 200, 190], a, u, cut: true, heat: V => 400 + V.r(a, 'red', 94) * 4 });
  box(F, { c: add(at, [0, 0, h]), s: [15, 13, 0.6], col: [150, 154, 160], a, u });
  chimney(F, { at: add(at, [12, 0, 0]), h: h + 22, r: 1.6, a, u });
  box(F, { c: add(at, [-10, 0, 0]), s: [5, 8, 12], col: [180, 186, 192], a, u }); /* ESP */
}
/** Multiple-effect evaporator train. */
export function evapTrain(F, L, { at, n = 6, a, u }) {
  for (let k = 0; k < n; k++) { const p = add(at, [k * 3.2, 0, 0]); lathe(F, { o: p, prof: [[0.3, 0], [1.1, 1], [1.1, 12], [1.4, 13], [1.4, 15], [0.3, 15.6]], seg: 14, cap0: true, cap1: true, col: C.steel, a, u, cut: true, heat: () => 140 - k * 12 }); }
  mkLine(L)([add(at, [0, 0, 15.8]), add(at, [(n - 1) * 3.2, 0, 15.8])], 0.4, C.steel, { a, u });
}
/** Round clarifier with rake bridge. */
export function clarifier(F, L, { at, r = 6, a, u, col = [170, 196, 210] }) {
  lathe(F, { o: at, prof: [[r, 0], [r, 1.6], [r + 0.3, 1.6], [r + 0.3, 0]], seg: 24, col: C.concrete, a, u });
  lathe(F, { o: add(at, [0, 0, 1.3]), prof: [[r, 0], [r, 0.02]], seg: 24, cap1: true, col, a, u });
}
export const clarifierDyn = (F, L, t, { at, r = 6, a, u, motion = true }) => { const th = motion ? t * 0.08 : 0; mkLine(L)([add(at, [-r * Math.cos(th), -r * Math.sin(th), 2]), add(at, [r * Math.cos(th), r * Math.sin(th), 2])], 0.3, C.yellow, { a, u }); };
