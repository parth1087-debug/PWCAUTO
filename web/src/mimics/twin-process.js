/* Process-plant equipment for the 3D twins (chemicals, pharma, refinery, fertilizers, pulp, metals).
   Same conventions as twin-kit.js: builders take (F, L, opts), at = [x, y, z] base point, a = asset, u = view unit.
   Vessels are cut faces: Cutaway shows the inside coloured by its live temperature. */
import { C, add, lathe, box, cyl, quad, mkLine } from './twin-geo.js';

/** Steel platform (grating) at height z with handrail and columns. */
export function platform(F, L, { x0, y0, x1, y1, z, u, a, cols = true }) {
  quad(F, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], { col: [150, 156, 164], u, a });
  const ln = mkLine(L);
  ln([[x0, y0, z + 1.1], [x1, y0, z + 1.1], [x1, y1, z + 1.1], [x0, y1, z + 1.1], [x0, y0, z + 1.1]], 0.05, C.yellow, { u, a, op: 0.8 });
  if (cols) [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => ln([[x, y, 0], [x, y, z]], 0.22, C.struct, { u, a }));
}
/** Pipe as a polyline; flow names the legend colour of the moving dashes. */
export const pipe = (L, pts, { a, u, col = C.steel, w = 0.14, flow } = {}) => mkLine(L)(pts, w, col, { a, u, flow });

/** Jacketed agitated reactor standing at `at` (bottom of the dish). */
export function reactor(F, L, { at, r = 1.3, h = 2.4, a, u, col = C.white, jcol = [120, 150, 190], heat, jheat }) {
  const d = r * 0.45; const top = d + h;
  lathe(F, { o: at, prof: [[0.15, 0], [r * 0.7, d * 0.35], [r, d], [r, top], [r * 0.7, top + d * 0.65], [0.3, top + d]], seg: 18, cap0: true, cap1: true, col, a, u, cut: true, heat });
  lathe(F, { o: at, prof: [[r + 0.08, d + 0.1], [r + 0.08, d + h * 0.75]], seg: 18, col: jcol, a, u, cut: true, heat: jheat || heat });
  /* agitator drive */
  box(F, { c: add(at, [0, 0, top + d]), s: [0.7, 0.7, 0.6], col: C.dark, a, u });
  cyl(F, add(at, [0, 0, top + d + 0.6]), add(at, [0, 0, top + d + 1.5]), 0.3, { col: C.blue, a, u }, 12);
  /* nozzles and support lugs */
  [[0.6, 0.3], [-0.5, 0.5]].forEach(([x, y]) => cyl(F, add(at, [x * r, y * r, top + d * 0.6]), add(at, [x * r, y * r, top + d + 0.35]), 0.12, { col: C.steel, a, u }, 8));
  [0, 1, 2, 3].forEach(k => { const th = k * Math.PI / 2 + Math.PI / 4; box(F, { c: add(at, [(r + 0.2) * Math.cos(th), (r + 0.2) * Math.sin(th), d + h * 0.55]), s: [0.35, 0.35, 0.25], col: C.dark, a, u }); });
  cyl(F, add(at, [0, 0, -0.6]), add(at, [0, 0, 0.05]), 0.12, { col: C.steel, a, u }, 8); /* bottom outlet */
}
/** Agitator shaft and impeller (seen in Cutaway), turning at rpm. */
export function reactorDyn(F, L, t, { at, r = 1.3, h = 2.4, a, u, rpm = 60, motion = true }) {
  const d = r * 0.45; const rot = motion ? t * rpm / 60 * Math.PI * 2 : 0;
  cyl(F, add(at, [0, 0, d * 0.5]), add(at, [0, 0, d + h + d]), 0.06, { col: C.steel, a, u, onlyCut: true }, 6);
  [0, 1, 2].forEach(k => { const th = rot + k * Math.PI * 2 / 3; const p = add(at, [Math.cos(th) * r * 0.55, Math.sin(th) * r * 0.55, d * 0.7]);
    quad(F, [add(at, [0, 0, d * 0.5]), add(at, [0, 0, d * 0.9]), add(p, [0, 0, 0.2]), add(p, [0, 0, -0.2])], { col: C.steel, a, u, onlyCut: true }); });
}
/** Distillation column with trays (Cutaway), overhead condenser and reflux drum. */
export function column(F, L, { at, r = 0.8, h = 16, a, u, heat, trays = 8, cond = true, col = C.white }) {
  lathe(F, { o: at, prof: [[0.2, 0], [r, 0.4], [r, h], [r * 0.6, h + 0.5], [0.15, h + 0.7]], seg: 16, cap0: true, cap1: true, col, a, u, cut: true, heat });
  for (let k = 1; k <= trays; k++) lathe(F, { o: add(at, [0, 0, k * h / (trays + 1)]), prof: [[r * 0.95, 0], [r * 0.95, 0.06]], seg: 12, cap0: true, col: C.steel, a, u, onlyCut: true, heat: heat && (V => heat(V) * (1 - 0.4 * k / trays)) });
  const ln = mkLine(L);
  for (let z = 4; z < h; z += 4) ln(Array.from({ length: 13 }, (_, j) => { const th = j / 12 * Math.PI * 1.4 - 0.4; return add(at, [(r + 0.6) * Math.cos(th), (r + 0.6) * Math.sin(th), z]); }), 0.06, C.yellow, { a, u, op: 0.8 });
  if (!cond) return;
  const cx = add(at, [r + 2.4, 0, h - 1]);
  lathe(F, { o: add(cx, [-1.4, 0, 0]), ax: [1, 0, 0], prof: [[0.15, -0.2], [0.5, 0], [0.5, 2.8], [0.15, 3]], seg: 12, cap0: true, cap1: true, col: C.steel, a, u });
  ln([add(at, [0, 0, h + 0.7]), add(at, [0, 0, h + 1.2]), add(cx, [-1.4, 0, 1.2]), add(cx, [-1.4, 0, 0.5])], 0.14, C.steel, { a, u, flow: 'steam' });
  const rd = add(at, [r + 2.4, 0, h - 4]);
  lathe(F, { o: add(rd, [-1, 0, 0]), ax: [1, 0, 0], prof: [[0.15, -0.2], [0.45, 0], [0.45, 2], [0.15, 2.2]], seg: 12, cap0: true, cap1: true, col: C.white, a, u });
  ln([add(cx, [1.2, 0, -0.5]), add(rd, [0.6, 0, 0.45])], 0.1, C.steel, { a, u, flow: 'chem' });
  ln([add(rd, [-1, 0, 0]), add(at, [r, 0, h - 4])], 0.1, C.steel, { a, u, flow: 'chem' });
}
/** Basket centrifuge on its base with motor (top- or bottom-discharge). */
export function centrifuge(F, L, { at, r = 1.0, a, u }) {
  box(F, { c: at, s: [r * 2.6, r * 2.6, 0.6], col: C.dark, a, u });
  lathe(F, { o: add(at, [0, 0, 0.6]), prof: [[r, 0], [r * 1.05, 0.9], [r * 0.6, 1.2], [0.3, 1.25]], seg: 18, cap0: true, cap1: true, col: C.white, a, u, cut: true });
  box(F, { c: add(at, [r * 1.4, 0, 0]), s: [0.7, 0.7, 1.3], col: C.blue, a, u });
}
/** Basket of a centrifuge turning (seen in Cutaway). */
export const centrifugeDyn = (F, t, { at, r = 1.0, a, u, rpm = 900, motion = true }) => lathe(F, { o: add(at, [0, 0, 0.75]), prof: [[r * 0.85, 0], [r * 0.85, 0.7]], seg: 14, cap0: true, rot: motion ? t * rpm / 60 : 0, stripe: 4, col: [200, 190, 170], a, u, onlyCut: true });
/** Horizontal paddle / drum dryer with drive. */
export function dryer(F, L, { at, len = 5, r = 0.9, a, u, heat, col = C.white }) {
  lathe(F, { o: add(at, [-len / 2, 0, r + 0.6]), ax: [1, 0, 0], prof: [[0.2, -0.2], [r, 0], [r, len], [0.2, len + 0.2]], seg: 16, cap0: true, cap1: true, col, a, u, cut: true, heat });
  [-len / 3, len / 3].forEach(x => box(F, { c: add(at, [x, 0, 0]), s: [0.5, r * 1.6, 0.7], col: C.dark, a, u }));
  box(F, { c: add(at, [len / 2 + 0.8, 0, 0]), s: [1.0, 0.8, 1.2], col: C.blue, a, u });
  cyl(F, add(at, [0, 0, 2 * r + 0.55]), add(at, [0, 0, 2 * r + 1.4]), 0.18, { col: C.steel, a, u }, 8); /* vapour dome */
}
/** Rotating drum (rotary dryer, kiln, cone dryer) turning at rpm. */
export function drumDyn(F, t, { from, to, r, a, u, rpm = 3, col = C.steel, heat, cut, motion = true }) {
  const ax = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]; const len = Math.hypot(...ax);
  lathe(F, { o: from, ax, prof: [[r, 0], [r, len]], seg: 18, cap0: true, cap1: true, rot: motion ? t * rpm / 60 * Math.PI * 2 : 0, stripe: 5, col, a, u, heat, cut });
}
/** Shell-and-tube heat exchanger (horizontal) with nozzles. */
export function hx(F, L, { at, len = 4, r = 0.5, a, u, col = C.steel, heat }) {
  lathe(F, { o: add(at, [-len / 2, 0, r + 0.5]), ax: [1, 0, 0], prof: [[0.15, -0.3], [r * 1.1, -0.15], [r, 0], [r, len], [r * 1.1, len + 0.15], [0.15, len + 0.3]], seg: 14, cap0: true, cap1: true, col, a, u, heat });
  [-len / 3, len / 3].forEach(x => box(F, { c: add(at, [x, 0, 0]), s: [0.3, r * 1.6, 0.5], col: C.dark, a, u }));
  [[-len / 3, 1], [len / 3, -1]].forEach(([x, s]) => cyl(F, add(at, [x, 0, r + 0.5 + s * r]), add(at, [x, 0, r + 0.5 + s * (r + 0.4)]), 0.12, { col, a, u }, 8));
}
/** Small building (lab, control room, MCC) with door and windows. */
export function hut(F, L, { at, s = [8, 6, 3.5], a, u, col = [214, 214, 210], cut = false }) {
  box(F, { c: at, s, col, a, u, cut });
  box(F, { c: add(at, [0, 0, s[2]]), s: [s[0] + 0.4, s[1] + 0.4, 0.25], col: [150, 154, 160], a, u });
  const y = at[1] - s[1] / 2 - 0.02;
  for (let k = 0; k < Math.floor(s[0] / 2.5); k++) { const x = at[0] - s[0] / 2 + 1.2 + k * 2.5; quad(F, [[x, y, 1.2], [x + 1.4, y, 1.2], [x + 1.4, y, 2.4], [x, y, 2.4]], { col: [120, 160, 190], a, u, bias: 0.2 }); }
}
/** Process floor: one quad drawn behind everything else. */
export const floorQuad = (F, x0, y0, x1, y1, u, col = [190, 192, 190]) => quad(F, [[x0, y0, 0.01], [x1, y0, 0.01], [x1, y1, 0.01], [x0, y1, 0.01]], { col, u, bias: -1000 });
/** Bund wall around a tank farm. */
export function bund(F, { x0, y0, x1, y1, h = 0.8, u, a }) {
  const t = 0.3; [[x0, y0, x1, y0 + t], [x0, y1 - t, x1, y1], [x0, y0, x0 + t, y1], [x1 - t, y0, x1, y1]].forEach(([a0, b0, a1, b1]) => box(F, { c: [(a0 + a1) / 2, (b0 + b1) / 2, 0], s: [a1 - a0, b1 - b0, h], col: C.concrete, u, a }));
}
