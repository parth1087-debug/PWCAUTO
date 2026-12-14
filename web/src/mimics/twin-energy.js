/* Energy equipment for the 3D twins: solar rows and inverter stations, wind turbines, substations,
   and the thermal power plant (boiler, turbine, condenser, heaters, pumps, fans, ESP, stack, coal and ash). Same conventions as twin-kit.js. */
import { C, add, mixc, lathe, box, tube, cyl, quad, mkLine, place } from './twin-geo.js';
import { transformer, pump } from './twin-kit.js';

/* ================= solar ================= */
/** Rows of PV modules over a block. Fixed tilt faces -y; trackers (N-S axis along y) tilt about y and are drawn in solarRowsDyn. */
export function solarRows(F, L, { x0, x1, y0, y1, rows = 12, w = 2.2, a, u, tracker, tilt = 0.42 }) {
  const ln = mkLine(L);
  if (tracker) { for (let i = 0; i < rows; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / rows; ln([[x, y0, 1.4], [x, y1, 1.4]], 0.1, C.steel, { a, u }); for (let y = y0; y <= y1 + 0.01; y += (y1 - y0) / 4) ln([[x, y, 0], [x, y, 1.4]], 0.12, C.steel, { a, u }); } return; }
  for (let i = 0; i < rows; i++) {
    const y = y0 + (i + 0.5) * (y1 - y0) / rows; const dy = w / 2 * Math.cos(tilt), dz = w / 2 * Math.sin(tilt);
    quad(F, [[x0, y - dy, 1.0 - dz], [x1, y - dy, 1.0 - dz], [x1, y + dy, 1.0 + dz], [x0, y + dy, 1.0 + dz]], { col: C.solar, a, u });
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 5) ln([[x, y, 0], [x, y, 1.0]], 0.08, C.steel, { a, u });
  }
}
export function solarRowsDyn(F, L, t, V, { x0, x1, y0, y1, rows = 12, w = 2.2, a, u, ang }) {
  const th = ang * Math.PI / 180, dx = w / 2 * Math.cos(th), dz = w / 2 * Math.sin(th);
  for (let i = 0; i < rows; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / rows; quad(F, [[x - dx, y0, 1.4 - dz], [x + dx, y0, 1.4 + dz], [x + dx, y1, 1.4 + dz], [x - dx, y1, 1.4 - dz]], { col: C.solar, a, u }); }
}
/** Inverter station: skid with inverters in containers, inverter-duty transformer and RMU. invs: asset ids. */
export function inverterStation(F, L, { at, rot = 0, invs = [], idt, u }) {
  place(F, L, { at, rot }, (f, l) => {
    box(f, { c: [0, 0, 0], s: [4.2 + invs.length * 2.6, 4.4, 0.3], col: C.concrete, u });
    invs.forEach((id, i) => box(f, { c: [-1.6 - i * 2.6 + invs.length * 1.3, -1.0, 0.3], s: [2.2, 2.0, 2.4], col: C.white, a: id, u, heat: V => V.r(id, 'igbt_temp', 55) }));
    transformer(f, l, { at: [invs.length * 1.3 + 0.9, 1.0, 0.3], a: idt, u, s: 0.9 });
    box(f, { c: [-invs.length * 1.3 + 0.2, 1.3, 0.3], s: [1.6, 1.0, 1.6], col: [190, 196, 200], a: idt, u });
  });
}
/** Weather station mast with pyranometers, and a soiling station (two small reference panels). */
export function weatherMast(F, L, { at, a, u, h = 6 }) {
  const ln = mkLine(L); ln([at, add(at, [0, 0, h])], 0.12, C.steel, { a, u });
  ln([add(at, [-0.9, 0, h]), add(at, [0.9, 0, h])], 0.08, C.steel, { a, u });
  [-0.9, 0.9].forEach(x => cyl(F, add(at, [x, 0, h]), add(at, [x, 0, h + 0.2]), 0.18, { col: C.white, a, u }, 10));
  cyl(F, add(at, [0, 0, h * 0.7]), add(at, [0, 0, h * 0.7 + 0.8]), 0.12, { col: C.white, a, u }, 8);
  box(F, { c: add(at, [0, 0.8, 0]), s: [0.7, 0.5, 1.1], col: [196, 200, 206], a, u });
}
export function soilingStation(F, L, { at, a, u }) {
  [-0.8, 0.8].forEach((x, i) => { const p = add(at, [x, 0, 1.0]); quad(F, [add(p, [-0.6, -0.4, -0.2]), add(p, [0.6, -0.4, -0.2]), add(p, [0.6, 0.4, 0.2]), add(p, [-0.6, 0.4, 0.2])], { col: i ? mixc(C.solar, [190, 170, 120], 0.35) : C.solar, a, u }); mkLine(L)([add(at, [x, 0, 0]), add(at, [x, 0, 1.0])], 0.08, C.steel, { a, u }); });
  box(F, { c: add(at, [0, 0.9, 0]), s: [0.6, 0.4, 1.0], col: [196, 200, 206], a, u });
}
/** Outdoor switchyard: gantries, breakers, isolators and busbars over a gravel pad, with a power transformer. */
export function switchyard(F, L, { at, w = 18, d = 12, bays = 3, a, ptr, u, s = 1.6 }) {
  const ln = mkLine(L); const [x, y] = at;
  box(F, { c: [x, y, 0], s: [w, d, 0.12], col: [176, 172, 162], u });
  if (ptr !== null) transformer(F, L, { at: [x - w / 2 + 4, y, 0.12], a: ptr, u, s });
  for (let b = 0; b < bays; b++) { const bx = x - w / 2 + 9 + b * ((w - 10) / Math.max(1, bays - 1 || 1));
    [y - d / 2 + 1.5, y + d / 2 - 1.5].forEach(yy => box(F, { c: [bx, yy, 0], s: [0.45, 0.45, 8], col: [150, 158, 168], a, u }));
    box(F, { c: [bx, y, 7.7], s: [0.4, d - 2.6, 0.45], col: [150, 158, 168], a, u });
    [-2, 0, 2].forEach(o => { cyl(F, [bx, y + o, 0], [bx, y + o, 2.6], 0.14, { col: [200, 170, 140], a, u }, 8); box(F, { c: [bx + 1.6, y + o, 0], s: [0.3, 0.3, 2.4], col: C.steel, a, u }); });
  }
  [-1.6, 0, 1.6].forEach(o => ln([[x - w / 2 + 4, y + o, 6.5], [x + w / 2 - 1, y + o, 6.5]], 0.06, [90, 90, 96], { a, u }));
  box(F, { c: [x + w / 2 - 2, y + d / 2 + 3, 0], s: [6, 4, 3.2], col: C.cream, u });
}

/* ================= wind ================= */
/** Wind turbine tower and foundation (nacelle and rotor in windTurbineDyn). */
export function windTurbine(F, L, { at, H = 24, a, u }) {
  lathe(F, { o: at, prof: [[2.2, 0], [2.2, 0.4], [1.0, 0.4], [1.0, 1.0], [0.62, H * 0.55], [0.45, H]], seg: 16, col: C.white, a, u, heat: V => V.r(a, 'gbx_oil_temp', 40) * 0.2 + 20 });
  box(F, { c: add(at, [1.6, -1.4, 0]), s: [1.4, 1.0, 1.5], col: [200, 204, 208], a, u });
}
export function windTurbineDyn(F, L, t, V, { at, H = 24, R = 12, a, u, yaw = 0, motion }) {
  const rpm = V.r(a, 'rotor_rpm', 14), pitch = V.r(a, 'pitch_angle', 2) * Math.PI / 180;
  const ang = motion ? t * rpm * Math.PI / 30 : 0.3; const hot = V.r(a, 'gbx_hss_temp', 60), gen = V.r(a, 'gen_wind_temp', 90);
  place(F, L, { at: add(at, [0, 0, H]), rot: yaw }, f => {
    box(f, { c: [0.9, 0, 0], s: [4.6, 1.7, 1.8], col: C.white, a, u, heat: () => Math.max(hot, gen * 0.7) });
    lathe(f, { o: [-1.4, 0, 0.9], ax: [-1, 0, 0], prof: [[0.85, 0], [0.75, 0.6], [0.3, 1.2], [0.05, 1.35]], seg: 14, cap0: true, col: C.white, a, u });
    for (let b = 0; b < 3; b++) {
      const th = ang + b * Math.PI * 2 / 3; const d = [0, Math.cos(th), Math.sin(th)], wv = [Math.sin(pitch) * 0.6, -Math.sin(th) * Math.cos(pitch), Math.cos(th) * Math.cos(pitch)];
      const P = (r, wd) => [-1.9 + d[0] * r + wv[0] * wd, d[1] * r + wv[1] * wd, 0.9 + d[2] * r + wv[2] * wd];
      quad(f, [P(0.6, -0.35), P(R * 0.25, -0.55), P(R, -0.12), P(R, 0.08), P(R * 0.25, 0.4), P(0.6, 0.35)], { col: [236, 238, 240], a, u });
    }
  });
}
/** Meteorological mast (lattice drawn as lines) with booms. */
export function metMast(F, L, { at, h = 30, a, u }) {
  const ln = mkLine(L); const r = 0.5;
  [[r, 0], [-r, r], [-r, -r]].forEach(([x, y]) => ln([add(at, [x, y, 0]), add(at, [x * 0.5, y * 0.5, h])], 0.12, C.steel, { a, u }));
  for (let z = 4; z < h; z += 6) ln([add(at, [-1.6, 0, z]), add(at, [1.6, 0, z])], 0.06, C.steel, { a, u });
  [[-1.6, 0, h - 0.2], [1.6, 0, h - 0.2]].forEach(p => cyl(F, add(at, p), add(at, add(p, [0, 0, 0.5])), 0.15, { col: C.orange, a, u }, 8));
  [[3, 0], [-1.5, 2.6], [-1.5, -2.6]].forEach(([x, y]) => ln([add(at, [x * 0.1, y * 0.1, h * 0.7]), add(at, [x * 4, y * 4, 0])], 0.03, [120, 120, 126], { a, u }));
}
/** Overhead 33 kV line on poles through points. */
export function overheadLine(F, L, { pts, h = 7, a, u, flow = 'power' }) {
  const ln = mkLine(L); pts.forEach(p => { ln([[p[0], p[1], 0], [p[0], p[1], h]], 0.16, C.wood, { u }); ln([[p[0] - 0.8, p[1], h], [p[0] + 0.8, p[1], h]], 0.1, C.wood, { u }); });
  ln(pts.map(p => [p[0], p[1], h - 0.05]), 0.08, [80, 80, 86], { a, u, flow });
}

/* ================= thermal power plant ================= */
/** Steel structure (columns and floor beams) as frame lines around a box. */
export function structure(F, L, { x0, y0, x1, y1, h, floor = 8, u, a, col = C.struct }) {
  const ln = mkLine(L); const o = { u, a, frame: true };
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => ln([[x, y, 0], [x, y, h]], 0.3, col, o));
  for (let z = floor; z <= h + 0.01; z += floor) ln([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]], 0.18, col, o);
}
/** Chimney. */
export const chimney = (F, { at, h = 60, r = 3, a, u }) => lathe(F, { o: at, prof: [[r * 1.3, 0], [r, h * 0.3], [r * 0.75, h], [r * 0.62, h + 0.6]], seg: 18, col: [190, 186, 180], stripe: 0, a, u, heat: V => V.r(a, 'temp', 135) * 0.5 });
/** Horizontal vessel on saddles (deaerator, heaters). */
export function hVessel(F, L, { at, len = 8, r = 1.2, a, u, col = C.white, heat, cut }) {
  lathe(F, { o: add(at, [-len / 2, 0, 0]), ax: [1, 0, 0], prof: [[0.2, -r * 0.4], [r * 0.8, -r * 0.25], [r, 0], [r, len], [r * 0.8, len + r * 0.25], [0.2, len + r * 0.4]], seg: 16, cap0: true, cap1: true, col, a, u, heat, cut });
  [-len / 3, len / 3].forEach(x => box(F, { c: add(at, [x, 0, -r - 0.2]), s: [0.5, r * 1.6, 0.6], col: C.dark, a, u }));
}
/** Centrifugal fan with spiral casing and motor (ID / FD / PA). */
export function fan(F, L, { at, rot = 0, a, u, s = 1, col = [110, 140, 170] }) {
  place(F, L, { at, rot, sc: s }, (f, l) => {
    lathe(f, { o: [0, -0.6, 1.6], ax: [0, 1, 0], prof: [[1.6, 0], [1.6, 1.2]], seg: 18, cap0: true, cap1: true, col, a, u });
    box(f, { c: [0.9, 0, 1.6], s: [1.2, 1.2, 1.7], col, a, u });
    box(f, { c: [0, 0, 0], s: [3.4, 1.6, 0.3], col: C.dark, a, u });
    lathe(f, { o: [0, 0.6, 1.6], ax: [0, 1, 0], prof: [[0.5, 0], [0.6, 0.2], [0.6, 1.6], [0.3, 1.75]], seg: 12, cap1: true, stripe: 2, col: C.blue, a, u });
  });
}
/** Bowl mill with classifier and coal pipes. */
export function bowlMill(F, L, { at, a, u, to }) {
  lathe(F, { o: at, prof: [[1.6, 0], [1.6, 1.8], [1.9, 2.4], [1.9, 3.4], [0.9, 4.8], [0.5, 5.4]], seg: 16, cap1: true, col: [120, 128, 140], a, u, heat: V => V.r(a, 'outlet_temp', 75) });
  box(F, { c: add(at, [2.4, 0, 0]), s: [1.6, 1.2, 1.1], col: C.blue, a, u });
  if (to) mkLine(L)([add(at, [0, 0, 5.4]), [at[0], at[1], to[2]], to], 0.22, C.steel, { a, u, flow: 'coal' });
}
/** Coal pile (prism) with a stacker-reclaimer boom. */
export function coalPile(F, { at, len = 20, w = 7, h = 4, a, u }) {
  const [x, y] = at; const p = [[x - len / 2, y - w / 2, 0], [x + len / 2, y - w / 2, 0], [x + len / 2 - 2, y, h], [x - len / 2 + 2, y, h]];
  quad(F, p, { col: C.coal, a, u }); quad(F, [[x + len / 2, y + w / 2, 0], [x - len / 2, y + w / 2, 0], [x - len / 2 + 2, y, h], [x + len / 2 - 2, y, h]], { col: [70, 70, 72], a, u });
  quad(F, [[x - len / 2, y - w / 2, 0], [x - len / 2 + 2, y, h], [x - len / 2, y + w / 2, 0]], { col: [64, 64, 66], a, u }); quad(F, [[x + len / 2, y + w / 2, 0], [x + len / 2 - 2, y, h], [x + len / 2, y - w / 2, 0]], { col: [64, 64, 66], a, u });
}
/** Inclined conveyor gallery (enclosed) from p to q. */
export function gallery(F, L, { from, to, w = 2.2, a, u, flow = 'coal' }) {
  const d = [to[0] - from[0], to[1] - from[1]]; const len = Math.hypot(...d); const px = -d[1] / len * w / 2, py = d[0] / len * w / 2;
  const A = [from[0] + px, from[1] + py, from[2]], B = [to[0] + px, to[1] + py, to[2]], Cc = [to[0] - px, to[1] - py, to[2]], D = [from[0] - px, from[1] - py, from[2]];
  const up = p => add(p, [0, 0, 1.8]);
  quad(F, [up(A), up(B), up(Cc), up(D)], { col: [168, 176, 184], a, u }); quad(F, [A, B, up(B), up(A)], { col: [190, 196, 202], a, u }); quad(F, [D, Cc, up(Cc), up(D)], { col: [190, 196, 202], a, u });
  const n = Math.max(1, Math.round(len / 8)); for (let i = 0; i <= n; i++) { const p = [from[0] + d[0] * i / n, from[1] + d[1] * i / n, from[2] + (to[2] - from[2]) * i / n]; if (p[2] > 1) [-1, 1].forEach(sd => box(F, { c: [p[0] + sd * px * 0.8, p[1] + sd * py * 0.8, 0], s: [0.45, 0.45, p[2]], col: [150, 158, 168], a, u })); }
  mkLine(L)([add(from, [0, 0, 0.6]), add(to, [0, 0, 0.6])], 0.3, C.coal, { a, u, flow });
}
/** Steam turbine-generator on its pedestal: HP, IP, LP casings and generator along +x. */
export function turbineGen(F, L, { at, tg, gen, u, z = 6 }) {
  const [x, y] = at; const ax = [1, 0, 0];
  box(F, { c: [x + 10, y, z - 0.8], s: [26, 7, 0.8], col: C.concrete, u });
  [-2, 5, 10, 17, 22].forEach(cx => [-3, 3].forEach(cy => box(F, { c: [x + cx, y + cy, 0], s: [0.9, 0.9, z - 0.8], col: C.concrete, u })));
  lathe(F, { o: [x - 1, y, z + 1.6], ax, prof: [[1.0, 0], [1.6, 1], [1.8, 4], [1.2, 5]], seg: 16, cap0: true, cap1: true, col: [200, 140, 70], a: tg, u, heat: () => 520, cut: true });
  lathe(F, { o: [x + 4.5, y, z + 1.6], ax, prof: [[1.2, 0], [2.0, 1], [2.2, 4.4], [1.4, 5.4]], seg: 16, cap0: true, cap1: true, col: [200, 140, 70], a: tg, u, heat: () => 450, cut: true });
  box(F, { c: [x + 13.5, y, z], s: [7, 6, 4.4], col: [80, 120, 150], a: tg, u, heat: () => 60, cut: true });
  lathe(F, { o: [x + 11, y, z + 1.6], ax, prof: [[0.4, 0], [0.4, 5]], seg: 12, cap0: true, cap1: true, col: C.steel, a: tg, u, onlyCut: true });
  for (let k = 0; k < 6; k++) lathe(F, { o: [x + 0.2 + k * 0.7, y, z + 1.6], ax, prof: [[0.4, 0], [1.1 + k * 0.08, 0], [1.1 + k * 0.08, 0.25], [0.4, 0.25]], seg: 14, col: C.copper, a: tg, u, onlyCut: true });
  for (let k = 0; k < 6; k++) lathe(F, { o: [x + 11.2 + k * 0.75, y, z + 1.6], ax, prof: [[0.4, 0], [1.9 + k * 0.15, 0], [1.9 + k * 0.15, 0.25], [0.4, 0.25]], seg: 14, col: C.copper, a: tg, u, onlyCut: true });
  lathe(F, { o: [x + 18, y, z + 1.6], ax, prof: [[0.9, -0.3], [1.9, 0], [1.9, 6], [0.9, 6.3]], seg: 18, cap0: true, cap1: true, col: [60, 110, 90], a: gen, u, heat: V => V.r(gen, 'stator_temp', 80) });
  box(F, { c: [x + 21, y + 2.6, z], s: [2.4, 1.2, 2.2], col: [60, 110, 90], a: gen, u });
}
/** Surface condenser under the LP turbine, with CW inlet/outlet boxes. */
export function condenser(F, L, { at, a, u }) {
  box(F, { c: at, s: [7, 6, 4.6], col: [120, 150, 170], a, u, cut: true, heat: V => 30 + V.r(a, 'back_pressure', 9) * 1.5 });
  for (let k = 0; k < 6; k++) cyl(F, add(at, [-3.3, -2.4 + k * 0.95, 1.0 + (k % 2) * 0.8]), add(at, [3.3, -2.4 + k * 0.95, 1.0 + (k % 2) * 0.8]), 0.32, { col: C.water, a, u, onlyCut: true }, 8);
  [-1, 1].forEach(sx => box(F, { c: add(at, [sx * 3.9, 0, 0.6]), s: [0.8, 5, 3.2], col: [90, 130, 160], a, u }));
}
/** Two-drum style boiler: furnace and back pass with platen SH, RH and economiser inside (cutaway). */
export function boiler(F, L, { at, ids, u, h = 44 }) {
  const [x, y] = at; const { blr, fur, ww, sh, rh, eco, att } = ids;
  structure(F, L, { x0: x - 9, y0: y - 9, x1: x + 18, y1: y + 9, h: h + 4, floor: 9, u, a: blr });
  box(F, { c: [x, y, 2], s: [14, 14, h], col: [196, 190, 178], a: blr, u, cut: true, heat: V => V.r(fur, 'fegt', 1050) * 0.6 });
  box(F, { c: [x + 11, y, h * 0.45], s: [8, 12, h * 0.55], col: [186, 182, 172], a: blr, u, cut: true, heat: V => V.r(eco, 'gas_in', 600) * 0.55 });
  box(F, { c: [x + 5, y, h + 2], s: [24, 15, 2.4], col: [150, 154, 160], a: blr, u });
  hVessel(F, L, { at: [x, y, h + 6], len: 12, r: 1.0, a: att || blr, u, col: [170, 176, 182] });
  /* inside: water walls glow, flame, platen SH, RH banks, economiser banks */
  box(F, { c: [x, y, 2.2], s: [13.4, 13.4, 0.2], col: [90, 70, 60], a: ww, u, onlyCut: true });
  for (let k = 0; k < 7; k++) quad(F, [[x - 5 + k * 1.6, y - 5, h - 2], [x - 5 + k * 1.6, y + 5, h - 2], [x - 5 + k * 1.6, y + 5, h - 12], [x - 5 + k * 1.6, y - 5, h - 12]], { col: [150, 120, 110], a: sh, u, onlyCut: true, heat: V => V.r(sh, 'metal_temp', 560) });
  for (let k = 0; k < 6; k++) box(F, { c: [x + 11, y, h - 6 - k * 1.2], s: [7, 11, 0.5], col: [150, 120, 110], a: rh, u, onlyCut: true, heat: V => V.r(rh, 'metal_temp', 560) });
  for (let k = 0; k < 8; k++) box(F, { c: [x + 11, y, h * 0.48 + k * 1.1], s: [7, 11, 0.4], col: [130, 140, 150], a: eco, u, onlyCut: true, heat: () => 320 });
  [-4, 0, 4].forEach(dy => [10, 14, 18].forEach(z => cyl(F, [x - 7.2, y + dy, z], [x - 8.4, y + dy, z], 0.45, { col: C.dark, a: fur, u }, 8)));
}
/** Electrostatic precipitator: casing with fields and hoppers. */
export function esp(F, L, { at, a, u, fields = 3 }) {
  const [x, y] = at; const wf = 5;
  for (let i = 0; i < fields; i++) {
    box(F, { c: [x + i * wf, y, 5], s: [wf - 0.2, 10, 9], col: [170, 178, 186], a, u, heat: () => 140 });
    [-2.5, 2.5].forEach(dy => lathe(F, { o: [x + i * wf, y + dy, 1.2], prof: [[0.3, 0], [1.8, 3.8]], seg: 4, rot: Math.PI / 4, col: [150, 156, 162], a, u }));
    box(F, { c: [x + i * wf, y, 14], s: [wf - 0.6, 9, 1.2], col: [120, 126, 132], a, u });
  }
  structure(F, L, { x0: x - wf / 2, y0: y - 5, x1: x + (fields - 0.5) * wf, y1: y + 5, h: 5, floor: 5, u, a });
}
/** Ash silo on legs with truck bay. */
export function ashSilo(F, L, { at, a, u }) { const r = 3; lathe(F, { o: at, prof: [[0.4, 4], [r, 7], [r, 16], [0.6, 17.5]], seg: 16, cap1: true, col: [196, 196, 190], a, u }); for (let k = 0; k < 4; k++) { const th = k * Math.PI / 2 + Math.PI / 4; mkLine(L)([add(at, [r * 0.9 * Math.cos(th), r * 0.9 * Math.sin(th), 0]), add(at, [r * 0.9 * Math.cos(th), r * 0.9 * Math.sin(th), 7.2])], 0.3, C.struct, { a, u }); } }
/** Pump row helper. */
export const pumps = (F, L, list, { y, z = 0, rot = 0, s = 1.4, u, col }) => list.forEach(([id, x]) => pump(F, L, { at: [x, y, z], rot, a: id, u, s, col }));
export { tube };
