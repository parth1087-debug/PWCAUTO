/* Site and building pieces for the 3D twins, all solid (no see-through frame lines).
   Buildings: in cutaway (on by default on the boards that use them) the walls drop to a low dado and the roof goes,
   like an architect's model with the walls cut, so the machines inside show from any side; with cutaway off the
   plant is a set of closed buildings. Ground pieces carry a large negative depth bias so they are always drawn
   under the plant. Faces use the shared face format, so they also work in the steel twin's own renderer. */
import { C, box, quad, lathe, cyl, mkLine } from './twin-geo.js';

export const WALL = [232, 235, 238], DADO = [150, 158, 168], BAND = [38, 92, 168], ROOF = [196, 202, 208], FLOOR = [188, 200, 196], GLASS = [150, 186, 210];
export const GRASS = [150, 182, 130], ASPHALT = [92, 96, 104], PAVE = [176, 178, 172];
const shade = (c, k) => c.map(v => v * k);

/** Building with walls, window strips, roller door and a low-pitch roof. door: [x, width, height] on the y0 side. */
export function building(F, L, { x0, y0, x1, y1, h, u, a, floor = FLOOR, win = true, door, roof = ROOF, wall = WALL, band = BAND, dado = DADO, dadoH = 1.2 }) {
  const t = 0.3; const w = x1 - x0, d = y1 - y0; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (floor) box(F, { c: [cx, cy, -0.06], s: [w, d, 0.06], col: floor, u, a, bias: -500 });
  const W = { shell: true, u, a };
  const side = (c, s) => {
    box(F, { c, s: [s[0], s[1], dadoH], col: dado, u, a });
    box(F, { c: [c[0], c[1], dadoH], s: [s[0], s[1], h - dadoH - 0.9], col: wall, ...W });
    box(F, { c: [c[0], c[1], h - 0.9], s: [s[0], s[1], 0.9], col: band, ...W });
  };
  side([cx, y0 + t / 2, 0], [w, t]); side([cx, y1 - t / 2, 0], [w, t]); side([x0 + t / 2, cy, 0], [t, d - 2 * t]); side([x1 - t / 2, cy, 0], [t, d - 2 * t]);
  if (win) {
    const z0 = Math.max(dadoH + 0.6, h * 0.55), z1 = h - 1.3;
    [y0 - 0.02, y1 + 0.02].forEach(y => { const n = Math.max(2, Math.round(w / 6)); for (let k = 0; k < n; k++) { const xa = x0 + 1 + k * (w - 2) / n, xb = xa + (w - 2) / n - 1.2; quad(F, [[xa, y, z0], [xb, y, z0], [xb, y, z1], [xa, y, z1]], { col: GLASS, ...W, bias: 0.2 }); } });
  }
  if (door) { const [dx, dw, dh] = door; quad(F, [[dx - dw / 2, y0 - 0.03, 0], [dx + dw / 2, y0 - 0.03, 0], [dx + dw / 2, y0 - 0.03, dh], [dx - dw / 2, y0 - 0.03, dh]], { col: [124, 132, 142], ...W, bias: 0.2 }); }
  const r = h + Math.min(1.6, d * 0.06);
  quad(F, [[x0 - 0.3, y0 - 0.3, h], [x1 + 0.3, y0 - 0.3, h], [x1 + 0.3, cy, r], [x0 - 0.3, cy, r]], { col: roof, u, a, shell: true });
  quad(F, [[x1 + 0.3, y1 + 0.3, h], [x0 - 0.3, y1 + 0.3, h], [x0 - 0.3, cy, r], [x1 + 0.3, cy, r]], { col: shade(roof, 0.92), u, a, shell: true });
}

/** Office block (always solid): rendered walls, glass bands, flat roof with a coloured parapet and an entrance canopy. */
export function office(F, { x0, y0, x1, y1, h = 7.5, floors = 2, u, band = BAND, wall = WALL }) {
  const w = x1 - x0, d = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  box(F, { c: [cx, cy, 0], s: [w, d, h], col: wall, u });
  box(F, { c: [cx, cy, h], s: [w + 0.4, d + 0.4, 0.5], col: band, u });
  for (let k = 0; k < floors; k++) { const z = 1.1 + k * (h - 1) / floors; [[y0 - 0.02, 1], [y1 + 0.02, -1]].forEach(([y]) => quad(F, [[x0 + 1, y, z], [x1 - 1, y, z], [x1 - 1, y, z + 1.7], [x0 + 1, y, z + 1.7]], { col: GLASS, u, bias: 0.2 })); }
  box(F, { c: [cx, y0 - 1.3, 3], s: [Math.min(6, w * 0.3), 2.6, 0.3], col: band, u });
}

/** Ground pieces, always drawn first. */
export const lawn = (F, { x0, y0, x1, y1, u, col = GRASS }) => box(F, { c: [(x0 + x1) / 2, (y0 + y1) / 2, -0.25], s: [x1 - x0, y1 - y0, 0.12], col, u, bias: -1000 });
export const pad = (F, { x0, y0, x1, y1, u, col = PAVE }) => quad(F, [[x0, y0, -0.1], [x1, y0, -0.1], [x1, y1, -0.1], [x0, y1, -0.1]], { col, u, bias: -950 });
/** Straight road (along x or y) with dashed centre line. */
export function road(F, { from, to, w = 5, u, dash = true }) {
  const [xa, ya] = from, [xb, yb] = to; const alongX = Math.abs(xb - xa) >= Math.abs(yb - ya);
  const r = alongX ? [[Math.min(xa, xb), ya - w / 2], [Math.max(xa, xb), ya + w / 2]] : [[xa - w / 2, Math.min(ya, yb)], [xa + w / 2, Math.max(ya, yb)]];
  quad(F, [[r[0][0], r[0][1], -0.08], [r[1][0], r[0][1], -0.08], [r[1][0], r[1][1], -0.08], [r[0][0], r[1][1], -0.08]], { col: ASPHALT, u, bias: -900 });
  if (!dash) return;
  const L = alongX ? r[1][0] - r[0][0] : r[1][1] - r[0][1];
  for (let s = 2; s < L - 3; s += 9) {
    const q = alongX ? [[r[0][0] + s, ya - 0.1], [r[0][0] + s + 3, ya + 0.1]] : [[xa - 0.1, r[0][1] + s], [xa + 0.1, r[0][1] + s + 3]];
    quad(F, [[q[0][0], q[0][1], -0.06], [q[1][0], q[0][1], -0.06], [q[1][0], q[1][1], -0.06], [q[0][0], q[1][1], -0.06]], { col: [236, 236, 230], u, bias: -850 });
  }
}
/** Floor marking: painted walkway strip. */
export const stripe = (F, x0, y0, x1, y1, u, col = [226, 190, 60]) => quad(F, [[x0, y0, 0.02], [x1, y0, 0.02], [x1, y1, 0.02], [x0, y1, 0.02]], { col, u, bias: -400 });
/** Rail track along x: ballast bed and two rails (solid). */
export function rail(F, { x0, x1, y, u }) {
  quad(F, [[x0, y - 1.6, -0.07], [x1, y - 1.6, -0.07], [x1, y + 1.6, -0.07], [x0, y + 1.6, -0.07]], { col: [140, 132, 122], u, bias: -880 });
  [-0.75, 0.75].forEach(o => box(F, { c: [(x0 + x1) / 2, y + o, -0.05], s: [x1 - x0, 0.14, 0.18], col: [92, 86, 80], u }));
}
/** Open-top railway wagon with its load. */
export function wagon(F, { at, load = [40, 40, 44], u, a }) {
  const [x, y] = at; box(F, { c: [x, y, 0.5], s: [10, 2.8, 2.4], col: [128, 74, 56], u, a });
  box(F, { c: [x, y, 2.9], s: [9.4, 2.4, 0.3], col: load, u, a });
  [-3.4, 3.4].forEach(o => box(F, { c: [x + o, y, 0], s: [2.2, 2.4, 0.5], col: [60, 60, 64], u, a }));
}

/** Tree: trunk and a cone of leaves. */
export function tree(F, { at, h = 6, u }) {
  const [x, y] = at; box(F, { c: [x, y, 0], s: [0.36, 0.36, h * 0.32], col: [120, 92, 64], u });
  lathe(F, { o: [x, y, h * 0.28], prof: [[h * 0.26, 0], [0.05, h * 0.72]], seg: 6, cap0: true, col: [92, 146, 96], u });
}
/** A row of trees from a to b, every step metres. */
export const treeRow = (F, { from, to, step = 9, u }) => { const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / step)); for (let i = 0; i <= n; i++) tree(F, { at: [from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n], h: 5 + ((i * 7) % 3), u }); };

/** Solid pipe rack along x: steel posts and cross beams with the pipes on top. pipes: [[r, col, flow], ...]. */
export function rack(F, L, { from, to, h = 6, pipes, u }) {
  const dx = to[0] - from[0]; const n = Math.max(1, Math.round(Math.abs(dx) / 7));
  for (let i = 0; i <= n; i++) { const x = from[0] + dx * i / n; [-0.7, 0.7].forEach(o => box(F, { c: [x, from[1] + o, 0], s: [0.3, 0.3, h], col: [120, 132, 146], u })); box(F, { c: [x, from[1], h - 0.3], s: [0.3, 1.8, 0.3], col: [120, 132, 146], u }); }
  pipes.forEach(([r, col, flow], i) => mkLine(L)([[from[0], from[1] - 0.45 + i * 0.45, h + r], [to[0], from[1] - 0.45 + i * 0.45, h + r]], r * 2, col, { u, flow }));
}
/** Bundle of finished pipe on a pallet: strapped block with the pipe colour, ends showing. */
export function bundle(F, { at, len = 5.6, w = 1.1, hh = 0.8, col, u, a }) {
  const [x, y, z] = at; box(F, { c: [x, y, z], s: [len * 0.9, w + 0.1, 0.14], col: C.wood, u, a });
  box(F, { c: [x, y, z + 0.14], s: [len, w, hh], col, u, a });
  [-len * 0.3, len * 0.3].forEach(o => box(F, { c: [x + o, y, z + 0.13], s: [0.12, w + 0.04, hh + 0.03], col: [60, 66, 76], u, a }));
  [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const X = x + sx * (len / 2 + 0.01), ya = y - w / 2 + 0.06 + i * w / 4, yb = ya + w / 4 - 0.1, za = z + 0.2 + j * hh / 3, zb = z + 0.14 + (j + 1) * hh / 3; quad(F, [[X, ya, za], [X, yb, za], [X, yb, zb], [X, ya, zb]], { col: shade(col, 0.55), u, a }); } });
}
/** Pallet stack of bags or cartons. */
export const pallet = (F, { at, s = [1.3, 1.1, 1.1], col = [236, 236, 230], u, a }) => { box(F, { c: [at[0], at[1], at[2] || 0], s: [s[0] + 0.1, s[1] + 0.1, 0.14], col: C.wood, u, a }); box(F, { c: [at[0], at[1], (at[2] || 0) + 0.14], s, col, u, a }); };
export function forklift(F, { at, rot = 0, u }) {
  const [x, y] = at; const cs = Math.cos(rot), sn = Math.sin(rot); const P = (a, b) => [x + a * cs - b * sn, y + a * sn + b * cs];
  box(F, { c: [...P(0, 0), 0.25], s: [2.2, 1.2, 0.9], rot, col: [232, 140, 40], u });
  box(F, { c: [...P(-0.6, 0), 1.15], s: [1.0, 1.1, 0.15], rot, col: [60, 64, 70], u });
  [[-0.1, -0.5], [-0.1, 0.5], [-1.0, -0.5], [-1.0, 0.5]].forEach(([a, b]) => box(F, { c: [...P(a, b), 1.15], s: [0.08, 0.08, 1.0], rot, col: [60, 64, 70], u }));
  box(F, { c: [...P(1.2, 0), 0], s: [0.15, 1.0, 2.6], rot, col: [70, 74, 80], u });
  [-0.35, 0.35].forEach(b => box(F, { c: [...P(1.9, b), 0.1], s: [1.3, 0.14, 0.06], rot, col: [70, 74, 80], u }));
  [[0.7, -0.62], [0.7, 0.62], [-0.7, -0.62], [-0.7, 0.62]].forEach(([a, b]) => { const q = P(a, b); cyl(F, [q[0], q[1], 0.32], [q[0], q[1] + (b > 0 ? 0.2 : -0.2), 0.32], 0.32, { col: C.black, u }, 8); });
}
/** Truck along x, cab at the low-x end. load: [[dx, dy, dz, col], ...] pipe bundles, or box: [col, h] for a covered body. */
export function truck(F, { at, col = [40, 90, 160], load, body, u, a }) {
  const [x, y] = at; box(F, { c: [x, y, 0.5], s: [11, 2.4, 0.4], col: [70, 74, 80], u, a }); box(F, { c: [x - 6.4, y, 0.5], s: [2.2, 2.4, 2.4], col, u, a });
  quad(F, [[x - 7.52, y - 1, 1.7], [x - 7.52, y + 1, 1.7], [x - 7.52, y + 1, 2.6], [x - 7.52, y - 1, 2.6]], { col: GLASS, u, a, bias: 0.2 });
  [-6.2, -1.5, 3.5].forEach(o => [-1.1, 1.1].forEach(b => cyl(F, [x + o, y + b, 0.5], [x + o, y + b * 1.2, 0.5], 0.5, { col: C.black, u, a }, 6)));
  if (body) box(F, { c: [x + 0.4, y, 0.9], s: [9.6, 2.4, body[1] || 2.2], col: body[0], u, a });
  if (load) load.forEach(([dx, dy, dz, c]) => bundle(F, { at: [x + dx, y + dy, 0.9 + dz], len: 4.8, w: 1.0, hh: 0.7, col: c, u, a }));
}
/** Bulk tanker truck (cement, fly ash). */
export function tanker(F, { at, col = [214, 216, 220], cab = [200, 70, 60], u, a }) {
  const [x, y] = at; box(F, { c: [x, y, 0.5], s: [11, 2.4, 0.4], col: [70, 74, 80], u, a }); box(F, { c: [x - 6.4, y, 0.5], s: [2.2, 2.4, 2.4], col: cab, u, a });
  lathe(F, { o: [x - 4.4, y, 2.1], ax: [1, 0, 0], prof: [[0.6, 0], [1.15, 0.6], [1.15, 9], [0.6, 9.6]], seg: 10, cap0: true, cap1: true, col, u, a });
  [-6.2, -1.5, 3.5].forEach(o => [-1.1, 1.1].forEach(b => cyl(F, [x + o, y + b, 0.5], [x + o, y + b * 1.2, 0.5], 0.5, { col: C.black, u, a }, 6)));
}
export function car(F, { at, col, u }) { const [x, y] = at; box(F, { c: [x, y, 0.25], s: [1.8, 4.2, 0.7], col, u }); box(F, { c: [x, y - 0.2, 0.95], s: [1.6, 2.2, 0.55], col: GLASS, u }); }
/** A parking row of cars along x. */
export const parking = (F, { x, y, n = 5, u }) => { const cols = [[196, 60, 50], [230, 232, 236], [60, 66, 76], [70, 110, 170], [200, 200, 196], [150, 156, 164]]; for (let i = 0; i < n; i++) car(F, { at: [x + i * 2.4, y], col: cols[i % cols.length], u }); };
/** Gate cabin with a boom barrier. */
export function gate(F, { at, u }) { const [x, y] = at; box(F, { c: [x, y, 0], s: [2.6, 2.2, 2.6], col: WALL, u }); box(F, { c: [x, y, 2.6], s: [3, 2.6, 0.25], col: BAND, u }); box(F, { c: [x + 2.8, y, 1.0], s: [4, 0.15, 0.15], col: [214, 60, 50], u }); }
/** Stockpile (limestone, coal, clinker): long ridge with sloped ends. */
export function stockpile(F, { at, len = 20, w = 8, h = 5, col = [196, 190, 176], u, a }) {
  const [x, y] = at; const e = Math.min(len / 2 - 0.5, h * 0.9);
  quad(F, [[x - len / 2, y - w / 2, 0], [x + len / 2, y - w / 2, 0], [x + len / 2 - e, y, h], [x - len / 2 + e, y, h]], { col, u, a });
  quad(F, [[x + len / 2, y + w / 2, 0], [x - len / 2, y + w / 2, 0], [x - len / 2 + e, y, h], [x + len / 2 - e, y, h]], { col: shade(col, 0.88), u, a });
  quad(F, [[x - len / 2, y - w / 2, 0], [x - len / 2 + e, y, h], [x - len / 2, y + w / 2, 0]], { col: shade(col, 0.8), u, a });
  quad(F, [[x + len / 2, y + w / 2, 0], [x + len / 2 - e, y, h], [x + len / 2, y - w / 2, 0]], { col: shade(col, 0.8), u, a });
}
/** Tower of concrete floors on solid corner columns (preheater, process towers): no see-through frame. */
export function tower(F, { x0, y0, x1, y1, h, floor = 10, u, a, col = [196, 194, 188], rail = [226, 190, 60] }) {
  const cw = 1.1, w = x1 - x0, d = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => box(F, { c: [x + (x === x0 ? cw / 2 : -cw / 2), y + (y === y0 ? cw / 2 : -cw / 2), 0], s: [cw, cw, h], col, u, a }));
  for (let z = floor; z < h - 0.1; z += floor) {
    box(F, { c: [cx, y0 + 0.8, z - 0.4], s: [w, 1.6, 0.4], col, u, a }); box(F, { c: [cx, y1 - 0.8, z - 0.4], s: [w, 1.6, 0.4], col, u, a });
    box(F, { c: [x0 + 0.8, cy, z - 0.4], s: [1.6, d - 3.2, 0.4], col, u, a }); box(F, { c: [x1 - 0.8, cy, z - 0.4], s: [1.6, d - 3.2, 0.4], col, u, a });
    box(F, { c: [cx, y0 + 0.05, z], s: [w, 0.1, 0.12], col: rail, u, a });
  }
  box(F, { c: [cx, cy, h], s: [w + 0.6, d + 0.6, 0.7], col: shade(col, 0.95), u, a });
}
