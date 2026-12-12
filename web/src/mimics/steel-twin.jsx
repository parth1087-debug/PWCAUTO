/* Steel (Konark Steel): 3D digital twin of the ironmaking and melting route: DRI kiln, mini blast furnace and EAF.
   A small perspective renderer draws the plant into the SVG (no 3D library): drag to orbit, scroll or +/− to zoom,
   double-click a unit to fly to it. Every part is bound to its asset, so a click opens the asset like the other boards.
   Modes: Process (grey equipment, colour only for state), Thermal (process temperature on the shells) and Cutaway
   (the near half of the BF, stoves, kiln and EAF removed to show the hot inside). Values refresh on the live tick. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mimic, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, LINE, Panel, LiveTile, Btn, HBar, Para, nf, EventCard } from './cables-ui.jsx';

/* ---------------- vectors ---------------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, f) => a + (b - a) * f;
const cen = ps => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
/** Newell normal of a polygon (right-hand rule). */
function newell(ps) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < ps.length; i++) { const a = ps[i], b = ps[(i + 1) % ps.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return norm([x, y, z]);
}
/** Piecewise-linear lookup: pts [[x, y], ...] sorted by x. */
const pw = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts[pts.length - 1][1]; };

/* ---------------- colours ---------------- */
const C = { steel: [158, 166, 176], dark: [104, 111, 121], panel: [112, 128, 148], brick: [150, 92, 70], struct: [184, 190, 197], graphite: [66, 68, 74], rust: [146, 104, 76], concrete: [170, 170, 164], rail: [92, 86, 80], yellow: [196, 168, 92], copper: [184, 115, 51] };
const HOT = [[0, [24, 10, 70]], [0.3, [120, 20, 140]], [0.55, [220, 60, 60]], [0.8, [250, 160, 30]], [1, [255, 245, 200]]];
/** Ironbow colour (0…1) as [r, g, b]. */
const iron = t0 => { const t = Math.max(0, Math.min(1, t0)); let i = 0; while (i < HOT.length - 2 && t > HOT[i + 1][0]) i++; const [a0, a] = HOT[i], [b0, b] = HOT[i + 1]; const k = (t - a0) / (b0 - a0); return a.map((v, j) => v + (b[j] - v) * k); };
const TMAX = 1600;
const rgb = (c, k = 1) => `rgb(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))})`;
const mixc = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
const LIGHT = norm([-0.35, -0.55, 0.76]);
const TINT = { warn: [232, 163, 23], bad: [229, 72, 77], sel: [37, 99, 235] };

/* ---------------- mesh builders ---------------- */
/** Push one face, oriented so its normal points away from ref (outward). */
function face(out, pts, o, ref, extra) {
  let p = pts; let n = newell(p); const c = cen(p);
  if (ref && dot(n, sub(c, ref)) < 0) { p = [...p].reverse(); n = mul(n, -1); }
  out.push({ p, n, c, col: o.col, a: o.a, u: o.u, cut: o.cut, two: o.two, glow: o.glow, onlyCut: o.onlyCut, heat: o.heat, ...extra });
}
/** Basis perpendicular to an axis. */
const basis = ax => { const u = norm(cross(ax, Math.abs(ax[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); return [u, cross(ax, u)]; };
/** Surface of revolution: profile [[r, z], ...] around axis from origin o. heat(s, z) gets s = 0…1 along the profile. */
function lathe(out, { o, ax = [0, 0, 1], prof, seg = 24, cap0, cap1, rot = 0, stripe, ...opt }) {
  const axn = norm(ax); const [u, v] = basis(axn);
  const P = (r, z, j) => { const th = rot + (j / seg) * Math.PI * 2; return add(add(o, mul(axn, z)), add(mul(u, r * Math.cos(th)), mul(v, r * Math.sin(th)))); };
  const z0 = prof[0][1], z1 = prof[prof.length - 1][1];
  for (let i = 0; i < prof.length - 1; i++) {
    const [ra, za] = prof[i], [rb, zb] = prof[i + 1]; const zm = (za + zb) / 2; const s = (zm - z0) / ((z1 - z0) || 1);
    for (let j = 0; j < seg; j++) {
      const pts = ra < 1e-6 ? [P(ra, za, j), P(rb, zb, j + 1), P(rb, zb, j)] : rb < 1e-6 ? [P(ra, za, j), P(ra, za, j + 1), P(rb, zb, j)] : [P(ra, za, j), P(ra, za, j + 1), P(rb, zb, j + 1), P(rb, zb, j)];
      const dark = stripe && j % stripe === 0;
      face(out, pts, { ...opt, col: dark ? mixc(opt.col, [40, 40, 44], 0.35) : opt.col, heat: opt.heat && (V => opt.heat(V, s, zm)) }, add(o, mul(axn, zm)), { s });
    }
  }
  const cap = (r, z, sgn) => { if (r < 1e-6) return; const pts = Array.from({ length: seg }, (_, j) => P(r, z, j)); face(out, pts, { ...opt, heat: opt.heat && (V => opt.heat(V, sgn < 0 ? 0 : 1, z)) }, add(o, mul(axn, z - sgn)), { s: sgn < 0 ? 0 : 1 }); };
  if (cap0) cap(prof[0][0], z0, -1);
  if (cap1) cap(prof[prof.length - 1][0], z1, 1);
}
/** Axis-aligned box standing on c = [x, y, z0] with size s = [w, d, h]; rot turns it about z. */
function box(out, { c, s, rot = 0, ...opt }) {
  const [w, d, h] = [s[0] / 2, s[1] / 2, s[2]]; const cs = Math.cos(rot), sn = Math.sin(rot);
  const Q = (x, y, z) => [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, c[2] + z];
  const v = [Q(-w, -d, 0), Q(w, -d, 0), Q(w, d, 0), Q(-w, d, 0), Q(-w, -d, h), Q(w, -d, h), Q(w, d, h), Q(-w, d, h)];
  const ref = Q(0, 0, h / 2);
  [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].forEach(f => face(out, f.map(i => v[i]), opt, ref));
}
/** Pipe or duct along a path, as short cylinders. */
function tube(out, { path, r, seg = 8, ...opt }) {
  for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1]; const d = sub(b, a); const L = Math.hypot(...d); lathe(out, { o: a, ax: d, prof: [[r, -r * 0.15], [r, L + r * 0.15]], seg, ...opt }); }
}
/** Flat polygon (both sides drawn). */
const disc = (out, o, r, seg, opt) => face(out, Array.from({ length: seg }, (_, j) => [o[0] + r * Math.cos(j / seg * Math.PI * 2), o[1] + r * Math.sin(j / seg * Math.PI * 2), o[2]]), { two: true, ...opt });

/* ---------------- plant layout (metres; x east, y north, z up) ---------------- */
const KF = [-6, 28, 9.6], KD = [-56, 28, 7.6];                 // DRI kiln feed end, discharge end
const KAX = norm(sub(KD, KF)), KL = Math.hypot(...sub(KD, KF)), KR = 2.3;
const kAt = s => add(KF, mul(KAX, s * KL));
const CF = [-56, 19, 4.6], CD = [-30, 19, 3.6];                // rotary cooler
const CAX = norm(sub(CD, CF)), CL = Math.hypot(...sub(CD, CF));
const cAt = s => add(CF, mul(CAX, s * CL));
const BF = [26, -6];                                           // blast furnace centre
const STOVES = [[8, -21, 'STV-01'], [14.5, -21, 'STV-02'], [21, -21, 'STV-03']];
const EAF = [-24, -22];
const EL = [90, 210, 330].map(d => [EAF[0] + 1.1 * Math.cos(d * Math.PI / 180), EAF[1] + 1.1 * Math.sin(d * Math.PI / 180)]);
const LADLE = [-18.5, -27.5], LFC = [-10.5, -27.5], BUCKET = [-31, -13], DRIBIN = [-24, -14];
const RAIL = [[36, -1, 0.15], [36, -40, 0.15], [-14, -40, 0.15], [-14, -31, 0.15]];
const DRI_LINE = [[-30.5, 19, 3.2], [-26, 15, 8], [-24.5, -12, 17.2]];
const KZ = [0.05, 0.27, 0.5, 0.73, 0.95];                     // thermocouple positions along the kiln (feed → discharge)

/* Process temperature profiles (°C) from the live values. */
const kilnT = (V, s) => pw(KZ.map((x, i) => [x, V.kz[i]]), s);
const bfT = (V, z) => pw([[0, V.hm], [4, V.hm + 25], [7.5, 1560], [10, 1380], [15, 980], [20, 620], [25, V.top + 140], [29, V.top]], z);
const stoveT = (V, k, z) => pw([[0, V.wg[k]], [10, lerp(V.wg[k], V.dome[k], 0.45)], [22, V.dome[k] - 40], [26.4, V.dome[k]]], z);

function buildStatic() {
  const F = [], L = [];   // faces, lines
  const line = (pts, w, col, o = {}) => L.push({ pts, w, col, ...o });

  /* ---- DRI kiln ---- */
  const kd = { u: 'dri' };
  [0.1, 0.37, 0.63, 0.9].forEach(s => {
    lathe(F, { o: kAt(s), ax: KAX, prof: [[KR + 0.42, -0.45], [KR + 0.42, 0.45]], seg: 24, cap0: true, cap1: true, col: C.dark, a: 'DRK-01', ...kd });
    const p = kAt(s); box(F, { c: [p[0], p[1], 0], s: [1.5, 5, p[2] - KR - 0.42], col: C.concrete, a: 'DRK-01', ...kd });
  });
  lathe(F, { o: kAt(0.55), ax: KAX, prof: [[KR + 0.75, -0.18], [KR + 0.75, 0.18]], seg: 24, cap0: true, cap1: true, col: C.dark, a: 'DRK-01', ...kd });
  box(F, { c: [kAt(0.55)[0], 32.2, 0], s: [2.6, 2.2, 3], col: C.yellow, a: 'DRK-01', ...kd });
  box(F, { c: [-3.5, 28, 0], s: [5, 7, 13], col: C.struct, a: 'DRK-01', ...kd });                    // feed end housing
  box(F, { c: [-58.5, 28, 0], s: [5, 7, 11], col: C.struct, a: 'DRK-01', ...kd });                   // discharge hood
  lathe(F, { o: [-3.5, 28, 0], prof: [[2.4, 13], [2.4, 22], [1.6, 23.2]], cap1: true, seg: 20, col: C.brick, a: 'WHB-01', ...kd, cut: true, heat: V => V.whbIn });   // after-burning chamber
  tube(F, { path: [[-3.5, 28, 22.6], [-3.5, 28, 25], [9, 28, 25], [9, 28, 20]], r: 1.0, col: C.steel, a: 'WHB-01', ...kd, heat: V => V.whbIn - 40 });
  box(F, { c: [11, 28, 0], s: [7, 9, 20], col: C.struct, a: 'WHB-01', ...kd, heat: () => 420 });      // waste heat boiler
  lathe(F, { o: [8, 28, 21.2], ax: [1, 0, 0], prof: [[0.8, 0], [0.8, 6]], cap0: true, cap1: true, seg: 14, col: C.steel, a: 'WHB-01', ...kd });
  tube(F, { path: [[14.5, 30, 5], [17.8, 31, 5]], r: 0.8, col: C.steel, a: 'WHB-01', ...kd });
  lathe(F, { o: [19, 31, 0], prof: [[1.6, 0], [1.2, 42]], cap1: true, seg: 16, col: C.steel, a: 'WHB-01', ...kd, heat: () => 160 });
  box(F, { c: [16, 40, 0], s: [8, 5, 6], col: C.struct, a: 'WHB-01', ...kd });                       // turbine house
  [-2, 2.5, 7].forEach((x, i) => lathe(F, { o: [x, 40, 0], prof: [[0.35, 2.4], [1.7, 4.6], [1.7, 11]], cap1: true, seg: 14, col: i === 1 ? C.graphite : C.rust, a: 'DRK-01', ...kd }));
  line([[9, 39.5, 2.5], [-1.5, 31, 13.4]], 1.4, C.yellow, { a: 'DRK-01', ...kd, flow: 'ore' });
  [0.2, 0.8].forEach(s => {
    lathe(F, { o: cAt(s), ax: CAX, prof: [[2.05, -0.35], [2.05, 0.35]], cap0: true, cap1: true, seg: 20, col: C.dark, a: 'RC-01', ...kd });
    const p = cAt(s); box(F, { c: [p[0], p[1], 0], s: [1.2, 4, p[2] - 2.05], col: C.concrete, a: 'RC-01', ...kd });
  });
  tube(F, { path: [[-58.5, 25.5, 3.2], [-56.5, 20.5, 4.8]], r: 0.6, col: C.steel, a: 'RC-01', ...kd });
  box(F, { c: [-26, 15, 0], s: [6, 6, 8], col: C.struct, a: 'RC-01', ...kd });                       // screening and magnetic separation
  line(DRI_LINE, 1.3, C.yellow, { a: 'RC-01', ...kd, flow: 'dri' });

  /* ---- blast furnace ---- */
  const bf = { u: 'bf' };
  const bfProf = [[3.2, 0], [3.2, 4], [4.1, 7.5], [4.1, 9.5], [3.75, 14], [3.4, 19], [3.0, 24], [3.0, 25.5], [1.7, 28], [1.7, 29]];
  lathe(F, { o: [BF[0], BF[1], 0], prof: bfProf, seg: 28, cap0: true, cap1: true, col: C.steel, a: 'BF-01', ...bf, cut: true, heat: (V, s, z) => bfT(V, z) });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; line([[BF[0] + 1.1 * Math.cos(a), BF[1] + 1.1 * Math.sin(a), 29], [BF[0] + 0.5 * Math.cos(a), BF[1] + 0.5 * Math.sin(a), 35]], 0.9, C.steel, { a: 'BFT-01', ...bf }); }
  tube(F, { path: [[BF[0], BF[1], 35], [34, -15, 30], [38, -20, 18.5]], r: 0.9, col: C.steel, a: 'BFT-01', ...bf, heat: V => V.top });
  lathe(F, { o: [38, -20, 0], prof: [[0.4, 6], [2.6, 10], [2.6, 16], [1.2, 18.6]], cap1: true, seg: 18, col: C.steel, a: 'BFT-01', ...bf });
  [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]].forEach(([dx, dy]) => line([[38 + dx, -20 + dy, 0], [38 + dx, -20 + dy, 9.5]], 0.45, C.dark, { a: 'BFT-01', ...bf }));
  line([[38, -20, 7], [47, -20, 7], [47, -10, 7]], 0.9, C.steel, { a: 'BFT-01', ...bf, flow: 'gas' });
  STOVES.forEach(([x, y, a], k) => lathe(F, { o: [x, y, 0], prof: [[2.9, 0], [2.9, 22], [2.5, 24], [1.7, 25.6], [0.5, 26.4]], cap1: true, cap0: true, seg: 20, col: C.steel, a, ...bf, cut: true, heat: (V, s, z) => stoveT(V, k, z) }));
  tube(F, { path: [[6, -17.2, 11.5], [BF[0], -17.2, 11.5], [BF[0], -12.4, 8.6]], r: 0.75, col: C.brick, a: 'BF-01', ...bf, heat: V => V.hbT });
  STOVES.forEach(([x]) => line([[x, -18.2, 11.5], [x, -17.2, 11.5]], 0.8, C.brick, { a: 'BF-01', ...bf }));
  const ring = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [BF[0] + 6.2 * Math.cos(a), BF[1] + 6.2 * Math.sin(a), 8.6]; });
  tube(F, { path: ring, r: 0.65, seg: 6, col: C.brick, a: 'BF-01', ...bf, heat: V => V.hbT });
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; line([[BF[0] + 6.2 * Math.cos(a), BF[1] + 6.2 * Math.sin(a), 8.3], [BF[0] + 4.3 * Math.cos(a), BF[1] + 4.3 * Math.sin(a), 6.6]], 0.32, C.dark, { a: 'BF-01', ...bf }); }
  box(F, { c: [33.5, -6, 0], s: [6, 13, 4.2], col: C.concrete, a: 'BFH-01', ...bf });                // cast house floor
  line([[BF[0] + 3.3, BF[1], 1.6], [32, -4, 4.3], [35.5, -1.5, 4.3]], 0.55, [240, 120, 40], { a: 'BFH-01', ...bf, glow: true });
  line([[10, 12, 0], [BF[0] - 2, -4.5, 29]], 1.8, C.yellow, { a: 'BF-01', ...bf, flow: 'ore' });     // charging conveyor
  lathe(F, { o: [13, -4, 0], prof: [[0.4, 3], [2, 6], [2, 16], [0.6, 17]], cap1: true, seg: 16, col: C.steel, a: 'PCI-01', ...bf });
  [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]].forEach(([dx, dy]) => line([[13 + dx, -4 + dy, 0], [13 + dx, -4 + dy, 6]], 0.35, C.dark, { a: 'PCI-01', ...bf }));
  line([[13, -4, 3], [19.9, -5, 8.6]], 0.3, C.dark, { a: 'PCI-01', ...bf });
  line(RAIL, 1.5, C.rail, { u: 'bf' });

  /* ---- melt shop: EAF, ladle furnace, fume extraction ---- */
  const mf = { u: 'eaf' };
  box(F, { c: [EAF[0], EAF[1], 0], s: [10, 10, 2.2], col: C.dark, a: 'EAF-01', ...mf });
  lathe(F, { o: [EAF[0], EAF[1], 0], prof: [[3.3, 2.2], [3.6, 4.0], [3.8, 6.2]], cap0: true, seg: 28, col: C.panel, a: 'EAF-01', ...mf, cut: true, heat: (V, s, z) => (z < 4.3 ? V.bath : V.bath - 350) });
  lathe(F, { o: [EAF[0], EAF[1], 0], prof: [[3.95, 6.2], [3.6, 6.75], [2.2, 7.7], [1.2, 8.1]], cap1: true, seg: 28, col: C.steel, a: 'EAF-01', ...mf, cut: true, heat: V => V.bath - 700 });
  disc(F, [EAF[0], EAF[1], 4.0], 3.55, 28, { col: [255, 150, 50], glow: true, onlyCut: true, a: 'EAF-01', ...mf, heat: V => V.bath });
  EL.forEach(([x, y]) => lathe(F, { o: [x, y, 0], prof: [[0.36, 4.8], [0.36, 14]], cap0: true, cap1: true, seg: 10, col: C.graphite, a: 'EAF-01', ...mf }));
  EL.forEach(([x, y], k) => { const z = 12.2 + k * 0.8; line([[x, y, z], [EAF[0] - 6, y, z]], 0.8, C.steel, { a: 'EAF-01', ...mf }); line([[EAF[0] - 6, y, 2.2], [EAF[0] - 6, y, z + 0.6]], 0.9, C.dark, { a: 'EAF-01', ...mf }); line([[EAF[0] - 9.5, EAF[1], 7.6], [EAF[0] - 6, y, z + 0.4]], 0.28, C.copper, { a: 'EAF-01', ...mf }); });
  box(F, { c: [EAF[0] - 10.5, EAF[1], 0], s: [5, 7, 8], col: C.struct, a: 'EAF-01', ...mf });       // furnace transformer
  lathe(F, { o: [DRIBIN[0], DRIBIN[1], 0], prof: [[0.4, 11], [2.2, 13.5], [2.2, 17]], cap1: true, seg: 16, col: C.steel, a: 'EAF-01', ...mf });
  line([[DRIBIN[0], DRIBIN[1], 11], [EAF[0] + 0.3, EAF[1] + 1.8, 7.9]], 0.4, C.dark, { a: 'EAF-01', ...mf, flow: 'dri' });
  tube(F, { path: [[EAF[0] + 1.5, EAF[1] + 1.6, 7.6], [EAF[0] + 1.5, EAF[1] + 1.6, 12], [EAF[0] - 6.5, EAF[1] - 1, 16.5], [-45.5, -23, 16.5], [-45.5, -23, 11]], r: 0.85, col: C.steel, a: 'FES-01', ...mf });
  box(F, { c: [-49, -24, 0], s: [7, 11, 11], col: C.struct, a: 'FES-01', ...mf });                  // bag house
  box(F, { c: [-49, -31.5, 0], s: [3, 3, 3], col: C.yellow, a: 'FES-01', ...mf });
  lathe(F, { o: [-49, -35, 0], prof: [[1.2, 0], [0.9, 28]], cap1: true, seg: 14, col: C.steel, a: 'FES-01', ...mf });
  lathe(F, { o: [LFC[0], LFC[1], 0], prof: [[1.7, 1.0], [2.1, 4.6]], cap0: true, seg: 18, col: C.brick, a: 'LF-01', ...mf, heat: V => V.lf - 1250 });
  lathe(F, { o: [LFC[0], LFC[1], 0], prof: [[2.4, 4.9], [1.0, 6.0]], cap1: true, seg: 18, col: C.steel, a: 'LF-01', ...mf });
  box(F, { c: [LFC[0], LFC[1], 0], s: [5, 4.4, 1], col: C.dark, a: 'LF-01', ...mf });
  [-0.6, 0, 0.6].forEach(dx => line([[LFC[0] + dx, LFC[1], 5.6], [LFC[0] + dx, LFC[1], 11]], 0.4, C.graphite, { a: 'LF-01', ...mf }));
  box(F, { c: [LFC[0] + 5, LFC[1], 0], s: [3.4, 4, 5], col: C.struct, a: 'LF-01', ...mf });
  lathe(F, { o: [LADLE[0], LADLE[1], 0], prof: [[1.6, 1.0], [2.0, 4.2]], cap0: true, seg: 18, col: C.brick, a: 'LIR-01', ...mf, heat: V => V.shell });
  disc(F, [LADLE[0], LADLE[1], 4.0], 1.85, 18, { col: [255, 140, 40], glow: true, a: 'LIR-01', ...mf, heat: V => V.lf });
  box(F, { c: [LADLE[0], LADLE[1], 0], s: [4.6, 4.2, 1], col: C.dark, a: 'LIR-01', ...mf });
  lathe(F, { o: [BUCKET[0], BUCKET[1], 0], prof: [[1.4, 0.3], [1.9, 3.2]], cap0: true, cap1: true, seg: 16, col: C.rust, a: 'SCAM-01', ...mf });
  /* melt shop building as a frame */
  const bx = [-40, -6], by = [-34, -8], bz = 22, eave = 18;
  for (let x = bx[0]; x <= bx[1] + 0.1; x += 8.5) { by.forEach(y => line([[x, y, 0], [x, y, eave]], 0.35, C.struct, { u: 'eaf', frame: true })); line([[x, by[0], eave], [x, (by[0] + by[1]) / 2, bz], [x, by[1], eave]], 0.3, C.struct, { u: 'eaf', frame: true }); }
  by.forEach(y => line([[bx[0], y, eave], [bx[1], y, eave]], 0.3, C.struct, { u: 'eaf', frame: true }));
  line([[bx[0], (by[0] + by[1]) / 2, bz], [bx[1], (by[0] + by[1]) / 2, bz]], 0.3, C.struct, { u: 'eaf', frame: true });
  [by[0] + 1.5, by[1] - 1.5].forEach(y => line([[bx[0], y, 15], [bx[1], y, 15]], 0.45, C.yellow, { u: 'eaf', frame: true }));
  return { F, L };
}

/* Moving and turning parts, rebuilt every frame: kiln and cooler shells (they turn), the hot metal car on the rail. */
function buildDynamic(t, V, motion) {
  const F = [];
  const kr = motion ? t * 0.06 * Math.max(0.2, V.kRpm) * 12 : 0, cr = motion ? t * 0.06 * Math.max(0.2, V.cRpm) * 6 : 0;
  lathe(F, { o: KF, ax: KAX, prof: Array.from({ length: 17 }, (_, i) => [KR, i / 16 * KL]), seg: 24, rot: kr, stripe: 6, col: C.steel, a: 'DRK-01', u: 'dri', cut: true, heat: (V2, s) => kilnT(V2, s) });
  lathe(F, { o: CF, ax: CAX, prof: Array.from({ length: 8 }, (_, i) => [1.7, i / 7 * CL]), seg: 20, rot: cr, stripe: 5, col: C.steel, a: 'RC-01', u: 'dri', cut: true, heat: (V2, s) => lerp(V2.kz[4] - 80, V2.dri + 40, s) });
  /* hot metal car shuttles from the cast house to the melt shop */
  const segs = RAIL.slice(1).map((p, i) => [RAIL[i], p, Math.hypot(...sub(p, RAIL[i]))]); const tot = segs.reduce((n, s) => n + s[2], 0);
  let d = (motion ? (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 46)) : 0.35) * tot; let pos = RAIL[0], dir = [0, -1, 0];
  for (const [a, b, l] of segs) { if (d <= l) { dir = norm(sub(b, a)); pos = add(a, mul(dir, d)); break; } d -= l; pos = b; dir = norm(sub(b, a)); }
  const rot = Math.atan2(dir[1], dir[0]);
  box(F, { c: [pos[0], pos[1], 0.2], s: [9, 2.8, 1.1], rot, col: C.dark, a: 'BF-01', u: 'bf' });
  lathe(F, { o: add([pos[0], pos[1], 2.9], mul(dir, -4.2)), ax: dir, prof: [[0.6, 0], [1.5, 1.6], [1.6, 4.2], [1.5, 6.8], [0.6, 8.4]], cap0: true, cap1: true, seg: 14, col: C.brick, a: 'BF-01', u: 'bf', heat: () => 260 });
  disc(F, [pos[0], pos[1], 4.52], 0.5, 10, { col: [255, 150, 50], glow: true, a: 'BF-01', u: 'bf', heat: V2 => V2.hm });
  return F;
}

/* ---------------- views ---------------- */
const VIEWS = {
  all: { label: 'Overview', tgt: [-6, -2, 6], yaw: -0.62, pitch: 0.52, dist: 138 },
  dri: { label: 'DRI kiln', tgt: [-24, 27, 8], yaw: -0.32, pitch: 0.36, dist: 82 },
  bf: { label: 'Blast furnace', tgt: [24, -10, 14], yaw: 2.3, pitch: 0.3, dist: 78 },
  eaf: { label: 'EAF', tgt: [-24, -22, 6], yaw: -0.42, pitch: 0.46, dist: 50 },
};
const UNIT_OF = { 'DRK-01': 'dri', 'DRT-01': 'dri', 'RC-01': 'dri', 'WHB-01': 'dri', 'BF-01': 'bf', 'BFT-01': 'bf', 'BFH-01': 'bf', 'STV-01': 'bf', 'STV-02': 'bf', 'STV-03': 'bf', 'PCI-01': 'bf', 'EAF-01': 'eaf', 'LF-01': 'eaf', 'LIR-01': 'eaf', 'FES-01': 'eaf', 'SCAM-01': 'eaf' };
/* Value callouts: [asset, tag, label, anchor, dx, dy]. Overview shows a few per unit; a unit view shows its own. */
const CALL = {
  all: [['DRT-01', 'z7', 'DRI kiln · zone 7', kAt(0.73), -40, -78], ['WHB-01', 'power', 'Waste heat power', [11, 28, 20], -60, -60], ['BFT-01', 'top_temp', 'BF top gas', [BF[0], BF[1], 31], 70, 10], ['BF-01', 'hm_rate', 'Hot metal', [BF[0] + 3.3, BF[1], 2], 40, 30],
    ['EAF-01', 'power', 'EAF power', [EAF[0], EAF[1], 8.1], -160, -66], ['LIR-01', 'shell_max', 'Ladle shell IR', [LADLE[0], LADLE[1], 4.2], 30, 36]],
  dri: [['DRK-01', 'feed', 'Ore + coal feed', [-3.5, 28, 13], 30, -96], ['DRK-01', 'outlet_temp', 'Kiln outlet gas', kAt(0.02), 70, -20], ['DRK-01', 'speed', 'Kiln speed', add(kAt(0.55), [0, 0, KR + 0.8]), -30, -110],
    ['DRT-01', 'z7', 'Zone 7 · reduction', add(kAt(0.73), [0, 0, KR]), -90, -150], ['RC-01', 'product_temp', 'DRI discharge', cAt(1), 40, 40], ['RC-01', 'water_flow', 'Cooler spray water', cAt(0.5), -40, 70],
    ['WHB-01', 'steam', 'WHRB steam', [11, 28, 20], 50, -60], ['WHB-01', 'gas_in_temp', 'Gas into the WHRB', [-3.5, 28, 23], -10, -130]],
  bf: [['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 35], -150, -40], ['BFT-01', 'stockline', 'Stockline (radar)', [BF[0], BF[1], 28], -170, 10], ['BF-01', 'hb_temp', 'Hot blast', [BF[0], BF[1] + 6.2, 8.6], 120, -30],
    ['BF-01', 'hb_flow', 'Hot blast flow', [16, -17.2, 11.5], -120, 70], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.2], -60, -90], ['BFH-01', 'hearth_temp', 'Hearth wall TC', [BF[0] - 3.2, BF[1], 2], -150, 90],
    ['BF-01', 'hm_rate', 'Hot metal', [33, -4, 4.3], 60, 50], ['PCI-01', 'pci_rate', 'PCI rate', [13, -4, 16], -60, -60]],
  eaf: [['EAF-01', 'power', 'Arc power', [EAF[0] - 10.5, EAF[1], 8], -150, -40], ['EAF-01', 'electrode_current', 'Electrode current dev.', [EAF[0], EAF[1], 14], 30, -90], ['EAF-01', 'kwh_per_t', 'Energy per tonne', [EAF[0] + 3.8, EAF[1], 5], 90, -20],
    ['LF-01', 'temp', 'LF steel temp', [LFC[0], LFC[1], 6], 80, -60], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR', [LADLE[0], LADLE[1] - 2, 3], 40, 70], ['FES-01', 'dp', 'Bag house ΔP', [-45.5, -23, 16.5], -90, -90],
    ['SCAM-01', 'hms_share', 'Heavy melt in bucket', [BUCKET[0], BUCKET[1], 3.2], -150, 20]],
};
const UNIT_TAG = { dri: ['DRI kiln · 500 tpd', add(kAt(0.45), [0, 0, 6])], bf: ['Blast furnace · 450 m³', [BF[0], BF[1], 41]], eaf: ['EAF · 60 t', [EAF[0], EAF[1], 19]] };
const FLOW_COL = { ore: '#d6c58c', dri: '#9fb3c8', gas: '#cfd6dd' };

/* ---------------- the board ---------------- */
const VX = 12, VY = 44, VW = 920, VH = 722; const CX = VX + VW / 2, CY = VY + VH / 2 + 20;
const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function TwinView({ c }) {
  const m = useMimic();
  const [view, setView] = useState('all');
  const [mode, setMode] = useState('process');            // process | thermal
  const [cut, setCut] = useState(false);
  const [spin, setSpin] = useState(() => !reduced());
  const [hover, setHover] = useState(null);
  const [, setFrame] = useState(0);
  const cam = useRef({ ...VIEWS.all, dist: VIEWS.all.dist * 1.25, yaw: VIEWS.all.yaw - 0.5 });
  const goal = useRef(VIEWS.all);
  const drag = useRef(null); const lastTap = useRef({ at: 0, u: null }); const gRef = useRef(null);
  const motion = useRef(!reduced());
  const S = useMemo(buildStatic, []);
  const spinRef = useRef(spin); spinRef.current = spin;

  /* animation: camera tween, auto-orbit and the moving parts (about 30 frames a second) */
  useEffect(() => {
    let raf, last = performance.now(), acc = 0;
    const loop = now => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
      const k = cam.current, g = goal.current;
      if (g) {
        const f = 1 - Math.pow(0.002, dt);
        let dy = ((g.yaw - k.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        k.yaw += dy * f; k.pitch = lerp(k.pitch, g.pitch, f); k.dist = lerp(k.dist, g.dist, f); k.tgt = k.tgt.map((v, i) => lerp(v, g.tgt[i], f));
        if (Math.abs(dy) < 0.002 && Math.abs(k.dist - g.dist) < 0.05 && Math.hypot(...sub(k.tgt, g.tgt)) < 0.02) goal.current = null;
      } else if (spinRef.current && !drag.current) k.yaw += dt * 0.07;
      if (acc > 1 / 30 && (motion.current || goal.current || (spinRef.current && !drag.current))) { acc = 0; setFrame(n => n + 1); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* wheel zoom on the viewport only */
  useEffect(() => {
    const el = gRef.current; if (!el) return undefined;
    const onWheel = e => { e.preventDefault(); goal.current = null; const k = cam.current; k.dist = Math.max(22, Math.min(260, k.dist * Math.exp(e.deltaY * 0.0012))); setFrame(n => n + 1); };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  /* live values that colour the twin */
  const rd = (a, t, d) => { const v = m.read(a, t).v; return v == null ? d : v; };
  const V = {
    kz: ['z1', 'z3', 'z5', 'z7', 'z9'].map((t, i) => rd('DRT-01', t, [820, 930, 1010, 1040, 1030][i])), kRpm: rd('DRK-01', 'speed', 0.52), cRpm: rd('RC-01', 'speed', 1.6), dri: rd('RC-01', 'product_temp', 95), whbIn: rd('WHB-01', 'gas_in_temp', 930),
    top: rd('BFT-01', 'top_temp', 145), hbT: rd('BF-01', 'hb_temp', 1150), hm: rd('BFH-01', 'hm_temp', 1490), dome: STOVES.map(s => rd(s[2], 'dome_temp', 1300)), wg: STOVES.map(s => rd(s[2], 'waste_gas_temp', 290)),
    bath: 1600, lf: rd('LF-01', 'temp', 1595), shell: rd('LIR-01', 'shell_max', 290),
  };
  const t = performance.now() / 1000;
  const faces = S.F.concat(buildDynamic(t, V, motion.current));

  /* camera */
  const k = cam.current; const eye = [k.tgt[0] + k.dist * Math.cos(k.pitch) * Math.sin(k.yaw), k.tgt[1] - k.dist * Math.cos(k.pitch) * Math.cos(k.yaw), k.tgt[2] + k.dist * Math.sin(k.pitch)];
  const fw = norm(sub(k.tgt, eye)), rt = norm(cross(fw, [0, 0, 1])), up = cross(rt, fw); const FOC = 820;
  const P = p => { const d = sub(p, eye); const z = dot(d, fw); return [CX + FOC * dot(d, rt) / z, CY - FOC * dot(d, up) / z, z]; };

  const states = {}; const stOf = a => (a in states ? states[a] : (states[a] = m.assetState(a)));
  const blink = Math.floor(t * 2) % 2 === 0;
  const thermal = mode === 'thermal';
  const items = [];
  for (const f of faces) {
    if (f.onlyCut && !cut) continue;
    const facing = dot(f.n, sub(eye, f.c)) > 0; let inner = false;
    if (cut && f.cut) { if (facing) continue; inner = true; } else if (!facing && !f.two) continue;
    const pts = f.p.map(P); if (pts.some(q => q[2] < 0.5)) continue;
    /* key light from the south-west plus a soft headlight, so every side reads */
    const nn = inner ? mul(f.n, -1) : f.n; const lam = 0.7 * Math.max(0, dot(nn, LIGHT)) + 0.35 * Math.abs(dot(nn, norm(sub(eye, f.c)))); let col;
    if (f.glow) col = rgb(f.heat && (thermal || cut) ? iron(f.heat(V) / TMAX) : f.col, 0.9 + 0.12 * Math.sin(t * 7 + f.c[0]));
    else if (inner) col = rgb(iron((f.heat ? f.heat(V) : 600) / TMAX), 0.55 + 0.5 * lam);
    else if (thermal && f.heat) col = rgb(iron(f.heat(V) / TMAX), 0.62 + 0.45 * lam);
    else {
      let base = thermal ? mixc(f.col, [196, 200, 206], 0.6) : f.col; const st = f.a ? stOf(f.a) : 'good';
      if (!thermal && (st === 'warn' || (st === 'bad' && blink))) base = mixc(base, TINT[st], st === 'bad' ? 0.55 : 0.45);
      if (f.a && f.a === m.sel) base = mixc(base, TINT.sel, 0.35);
      col = rgb(base, (0.5 + 0.6 * lam) * (hover && f.a === hover ? 1.12 : 1));
    }
    items.push({ d: 'M' + pts.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + 'Z', z: pts.reduce((n, q) => n + q[2], 0) / pts.length, col, a: f.a, u: f.u });
  }
  for (const l of S.L) {
    const pts = l.pts.map(P); if (pts.some(q => q[2] < 0.5)) continue;
    const z = pts.reduce((n, q) => n + q[2], 0) / pts.length; const st = l.a ? stOf(l.a) : 'good';
    let base = thermal && !l.glow ? mixc(l.col, [196, 200, 206], 0.6) : l.col;
    if (!thermal && l.a && (st === 'warn' || (st === 'bad' && blink))) base = mixc(base, TINT[st], 0.45);
    items.push({ line: pts, w: Math.max(0.7, FOC * l.w / z), z, col: rgb(base, l.glow ? 1 : hover && l.a === hover ? 1.08 : 0.92), a: l.a, u: l.u, flow: l.flow, frame: l.frame });
  }
  KZ.forEach((s, i) => { const q = P(add(kAt(s), [0, 0, KR + 0.25])); if (q[2] > 0.5) items.push({ tc: i, q, z: q[2] - 1.5 }); });
  EL.forEach(([x, y], i) => { const q = P([x, y, cut ? 4.9 : 8.0]); if (q[2] > 0.5) items.push({ arc: i, q, z: q[2] - (cut ? 4 : 1) }); });
  items.sort((x, y) => y.z - x.z);

  /* ground, grid and shadows */
  const G = [[-78, -52], [62, -52], [62, 50], [-78, 50]].map(([x, y]) => P([x, y, 0]));
  const grid = []; for (let x = -70; x <= 60; x += 10) grid.push([[x, -52, 0], [x, 50, 0]]); for (let y = -50; y <= 50; y += 10) grid.push([[-78, y, 0], [62, y, 0]]);
  const shadow = (x, y, rx, ry) => Array.from({ length: 16 }, (_, j) => P([x + rx * Math.cos(j / 16 * Math.PI * 2) + 1.2, y + ry * Math.sin(j / 16 * Math.PI * 2) - 1.2, 0.02]));
  const shadows = [shadow(-31, 28, 27, 4.2), shadow(-43, 19, 14, 3), shadow(BF[0], BF[1], 5.5, 5.5), ...STOVES.map(([x, y]) => shadow(x, y, 3.4, 3.4)), shadow(EAF[0], EAF[1], 6, 6), shadow(11, 28, 5, 6)];

  /* interaction */
  const pick = e => { const el = e.target.closest && e.target.closest('[data-a],[data-u]'); return el ? { a: el.getAttribute('data-a'), u: el.getAttribute('data-u') } : null; };
  const onDown = e => { drag.current = { x: e.clientX, y: e.clientY, moved: false, hit: pick(e) }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
  const onMove = e => {
    const d = drag.current;
    if (!d) { const h = pick(e); const a = h?.a || null; if (a !== hover) setHover(a); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true; goal.current = null; setSpin(false); const kk = cam.current; kk.yaw -= dx * 0.0065; kk.pitch = Math.max(0.06, Math.min(1.35, kk.pitch + dy * 0.0045)); d.x = e.clientX; d.y = e.clientY; setFrame(n => n + 1);
  };
  const onUp = () => {
    const d = drag.current; drag.current = null; if (!d || d.moved || !d.hit) return;
    const u = d.hit.u || UNIT_OF[d.hit.a]; const now = performance.now();
    if (u && lastTap.current.u === u && now - lastTap.current.at < 350) { fly(u); lastTap.current = { at: 0, u: null }; return; }
    lastTap.current = { at: now, u };
    if (d.hit.a) m.select(d.hit.a);
    if (u && view !== u && view !== 'all') setView(u);
  };
  const fly = v => { setView(v); goal.current = VIEWS[v]; };
  const zoom = f => { goal.current = null; cam.current.dist = Math.max(22, Math.min(260, cam.current.dist * f)); setFrame(n => n + 1); };

  /* callouts */
  const inView = q => q[2] > 0.5 && q[0] > VX + 4 && q[0] < VX + VW - 4 && q[1] > VY + 40 && q[1] < VY + VH - 30;
  const callouts = (CALL[view] || []).map(([a, tg, label, at, dx, dy]) => {
    const q = P(at); if (!inView(q)) return null; const r = m.read(a, tg); const w = Math.max(112, label.length * 5.6 + 16), h = 34;
    const bx = Math.max(VX + 6, Math.min(VX + VW - w - 6, q[0] + dx - (dx < 0 ? w : 0))), by = Math.max(VY + 44, Math.min(VY + VH - h - 34, q[1] + dy - h / 2));
    const ex = q[0] < bx ? bx : q[0] > bx + w ? bx + w : q[0], ey = q[1] < by ? by : q[1] > by + h ? by + h : q[1];
    const col = r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : LINE;
    return <g key={a + tg} data-a={a} style={{ cursor: 'pointer' }}>
      <line x1={q[0]} y1={q[1]} x2={ex} y2={ey} style={{ stroke: r.st === 'good' ? 'var(--m-edge)' : col, strokeWidth: 1, opacity: 0.8 }} />
      <circle cx={q[0]} cy={q[1]} r="3" style={{ fill: r.st === 'good' ? 'var(--brand)' : col, stroke: 'var(--bg)', strokeWidth: 1.2 }} />
      <rect x={bx} y={by} width={w} height={h} rx="5" style={{ fill: r.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: r.st === 'good' ? 1 : 1.8, opacity: 0.96 }} />
      <text x={bx + 8} y={by + 13} style={T(9.3, 400, MUT)}>{label}</text>
      <text x={bx + 8} y={by + 28} key={m.tick} style={{ ...T(13, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : nf(r.v, Math.abs(r.v) >= 100 ? 0 : Math.abs(r.v) >= 10 ? 1 : 2)}<tspan style={T(9.5, 400, MUT)}> {r.unit}</tspan></text>
    </g>;
  }).filter(Boolean);
  const tags = view === 'all' ? Object.entries(UNIT_TAG).map(([u, [label, at]]) => { const q = P(at); if (!inView(q)) return null; const w = label.length * 6.4 + 22;
    return <g key={u} data-u={u} style={{ cursor: 'pointer' }}><rect x={q[0] - w / 2} y={q[1] - 22} width={w} height={20} rx="10" style={{ fill: 'var(--m-text)', opacity: 0.88 }} /><text x={q[0]} y={q[1] - 8} textAnchor="middle" style={T(10.5, 650, 'var(--bg)', { letterSpacing: '.03em' })}>{label}</text><line x1={q[0]} y1={q[1] - 2} x2={q[0]} y2={q[1] + 10} style={{ stroke: 'var(--m-text)', opacity: 0.6 }} /></g>; }).filter(Boolean) : [];
  /* kiln thermocouples and the arc glow at the electrodes (drawn in depth order with the faces) */
  const tcDot = (i, q) => { const tv = V.kz[i];
    return <g key={'tc' + i} data-a="DRT-01" style={{ cursor: 'pointer' }}><circle cx={q[0]} cy={q[1]} r={view === 'dri' ? 5.5 : 3.6} style={{ fill: rgb(iron(tv / TMAX)), stroke: '#fff', strokeWidth: 1.3 }} />
      {view === 'dri' && <text x={q[0]} y={q[1] - 9} textAnchor="middle" style={{ ...T(9.5, 700, 'var(--m-text)'), ...NUM }}>Z{2 * i + 1} · {nf(tv, 0)}</text>}</g>; };
  const arcGlow = (i, q) => { const r = (cut ? 16 : 9) * (0.75 + 0.35 * Math.abs(Math.sin(t * 13 + i * 2.1))) * (60 / Math.max(30, k.dist));
    return <circle key={'arc' + i} cx={q[0]} cy={q[1]} r={r} style={{ fill: 'url(#tw-arc)', pointerEvents: 'none' }} />; };

  const btn = (x, y, w, label, on, click) => <Btn key={label} x={x} y={y} w={w} h={26} label={label} on={on} onClick={click} />;
  return <g>
    <defs>
      <clipPath id="tw-clip"><rect x={VX} y={VY} width={VW} height={VH} rx="8" /></clipPath>
      <radialGradient id="tw-arc"><stop offset="0" stopColor="#fffbe6" stopOpacity="1" /><stop offset=".35" stopColor="#ffd36b" stopOpacity=".85" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient>
      <linearGradient id="tw-iron" x1="0" y1="0" x2="1" y2="0">{HOT.map(([o, cc]) => <stop key={o} offset={o} stopColor={rgb(cc)} />)}</linearGradient>
      <linearGradient id="tw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--bg)" /><stop offset="1" stopColor="var(--m-bg)" /></linearGradient>
    </defs>
    <text x={16} y={28} className="m-title">3D digital twin · DRI kiln, blast furnace and EAF · live</text>
    <rect x={VX} y={VY} width={VW} height={VH} rx="8" style={{ fill: 'url(#tw-sky)', stroke: LINE }} />
    <g ref={gRef} clipPath="url(#tw-clip)" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => hover && setHover(null)}
      style={{ cursor: drag.current?.moved ? 'grabbing' : 'grab', touchAction: 'none' }}>
      <rect x={VX} y={VY} width={VW} height={VH} style={{ fill: 'transparent' }} />
      {G.every(q => q[2] > 0.5) && <path d={'M' + G.map(q => `${q[0]} ${q[1]}`).join('L') + 'Z'} style={{ fill: 'var(--m-eq-2)', opacity: 0.55 }} />}
      {grid.map(([a, b], i) => { const p = P(a), q = P(b); return p[2] > 0.5 && q[2] > 0.5 ? <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.7, opacity: 0.6 }} /> : null; })}
      {shadows.map((s, i) => (s.every(q => q[2] > 0.5) ? <path key={i} d={'M' + s.map(q => `${q[0]} ${q[1]}`).join('L') + 'Z'} style={{ fill: '#000', opacity: 0.1 }} /> : null))}
      {items.map((it, i) => (it.tc != null ? tcDot(it.tc, it.q) : it.arc != null ? arcGlow(it.arc, it.q) : it.line
        ? <g key={i} data-a={it.a || undefined} data-u={it.u || undefined}>
            <polyline points={it.line.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} style={{ fill: 'none', stroke: it.col, strokeWidth: it.w, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: it.frame ? 0.55 : 1 }} />
            {it.flow && <polyline className="m-flow" points={it.line.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} style={{ stroke: FLOW_COL[it.flow], strokeWidth: Math.max(1.2, it.w * 0.45), opacity: 0.95 }} />}
          </g>
        : <path key={i} d={it.d} data-a={it.a || undefined} data-u={it.u || undefined} style={{ fill: it.col, stroke: it.col, strokeWidth: 0.6, strokeLinejoin: 'round' }} />))}
      {tags}{callouts}
    </g>

    {/* controls */}
    {Object.entries(VIEWS).map(([v, o], i) => btn(VX + 12 + i * 104, VY + 12, 98, o.label, view === v, () => fly(v)))}
    {btn(VX + VW - 12 - 4 * 86 - 3 * 6, VY + 12, 86, 'Process', mode === 'process', () => setMode('process'))}
    {btn(VX + VW - 12 - 3 * 86 - 2 * 6, VY + 12, 86, 'Thermal', mode === 'thermal', () => setMode('thermal'))}
    {btn(VX + VW - 12 - 2 * 86 - 6, VY + 12, 86, 'Cutaway', cut, () => setCut(x => !x))}
    {btn(VX + VW - 12 - 86, VY + 12, 86, spin ? 'Orbit on' : 'Orbit off', spin, () => { setSpin(x => !x); goal.current = null; })}
    {btn(VX + VW - 12 - 30, VY + VH - 42, 30, '+', false, () => zoom(0.82))}
    {btn(VX + VW - 12 - 66, VY + VH - 42, 30, '−', false, () => zoom(1.22))}
    {btn(VX + VW - 12 - 66 - 64, VY + VH - 42, 58, 'Reset', false, () => fly(view))}
    {(thermal || cut) && <g>
      <rect x={VX + 12} y={VY + VH - 52} width={250} height={40} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      <text x={VX + 22} y={VY + VH - 37} style={T(9.5, 600, MUT)}>Process temperature{cut ? ' · inside in cutaway' : ''}</text>
      <rect x={VX + 22} y={VY + VH - 31} width={170} height={8} rx="2" style={{ fill: 'url(#tw-iron)' }} />
      <text x={VX + 198} y={VY + VH - 24} style={{ ...T(9, 400, MUT), ...NUM }}>0–{TMAX.toLocaleString('en-IN')} °C</text>
    </g>}
    {!(thermal || cut) && <g>
      <rect x={VX + 12} y={VY + VH - 42} width={700} height={28} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      {[['Ore and coal', FLOW_COL.ore], ['Sponge iron to the EAF', FLOW_COL.dri], ['BF gas', FLOW_COL.gas]].map(([l, cc], i) => <g key={l}><line x1={VX + 20 + i * 150} y1={VY + VH - 27} x2={VX + 40 + i * 150} y2={VY + VH - 27} style={{ stroke: cc, strokeWidth: 4, strokeLinecap: 'round' }} /><text x={VX + 46 + i * 150} y={VY + VH - 23} style={T(9.5, 400, MUT)}>{l}</text></g>)}
      <text x={VX + 480} y={VY + VH - 23} style={T(9.5, 400, MUT)}>Hot metal car: BF cast house → melt shop</text>
    </g>}
    <text x={VX + VW / 2 + 80} y={VY + 56} textAnchor="middle" style={T(9.5, 400, MUT)}>Drag to orbit · scroll to zoom · double-click a unit to fly to it · click a part for its asset</text>

    <Side c={c} view={view} V={V} fly={fly} />
  </g>;
}

/* ---------------- side panel ---------------- */
const SX = 944, SW = 324;
const INFO = {
  all: ['Ironmaking to liquid steel', 'Sponge iron from the coal-based DRI kiln and hot metal from the mini blast furnace go to the 60 t EAF with scrap. Every part of the model is bound to its asset in the UNS.',
    [['BF-01', 'hm_rate', 'Hot metal', 'mini BF 450 m³'], ['DRK-01', 'feed', 'DRI kiln feed', 'ore + coal'], ['EAF-01', 'power', 'EAF power', 'MW'], ['EAF-01', 'kwh_per_t', 'EAF energy', 'target 400 kWh/t'], ['WHB-01', 'power', 'Waste heat power', 'from kiln off-gas'], ['LIR-01', 'shell_max', 'Hottest ladle shell', 'limit 380 °C']]],
  dri: ['DRI kiln · coal-based sponge iron', 'Ore and coal enter at the feed end; air tubes burn the coal along the kiln, and the charge is reduced in zones 5 to 9. The rotary cooler takes the sponge iron below 140 °C; the off-gas raises steam in the WHRB.',
    [['DRK-01', 'feed', 'Ore + coal feed', 't/h'], ['DRK-01', 'outlet_temp', 'Kiln outlet gas', 'limit 1,060 °C'], ['DRT-01', 'z7', 'Zone 7 · reduction', 'band 960–1,120 °C'], ['RC-01', 'product_temp', 'DRI discharge', 'limit 140 °C'], ['WHB-01', 'steam', 'WHRB steam', 't/h at 64 bar'], ['WHB-01', 'power', 'Power from waste heat', 'MW']]],
  bf: ['Mini blast furnace · 450 m³', 'Three stoves heat the blast to about 1,150 °C; it enters through the bustle main and 12 tuyeres with coal injection. Top gas goes down the downcomer to the dust catcher; hot metal leaves the cast house by car.',
    [['BF-01', 'hm_rate', 'Hot metal rate', 't/h'], ['BF-01', 'hb_temp', 'Hot blast temp', 'band 1,050–1,240 °C'], ['BF-01', 'hb_press', 'Hot blast pressure', 'limit 2.95 bar'], ['BFT-01', 'top_temp', 'Top gas temp', 'limit 260 °C'], ['BFH-01', 'hearth_temp', 'Hearth wall TC', 'limit 500 °C'], ['PCI-01', 'pci_rate', 'PCI rate', 'kg/thm']]],
  eaf: ['EAF 60 t · ladle furnace and fume extraction', 'Scrap buckets, sponge iron from the bunker over the roof and hot metal by car feed the EAF. Steel is tapped into the ladle, trimmed at the LF and cast; the fume goes by the 4th-hole duct to the bag house.',
    [['EAF-01', 'power', 'Arc power', 'MW'], ['EAF-01', 'kwh_per_t', 'Energy per tonne', 'target 400 kWh/t'], ['EAF-01', 'tap_to_tap', 'Tap-to-tap', 'target 50 min'], ['EAF-01', 'electrode_current', 'Electrode current dev.', 'limit 8 %'], ['LF-01', 'temp', 'LF steel temp', '°C'], ['FES-01', 'dp', 'Bag house ΔP', 'limit 200 mmWC']]],
};
function Side({ c, view, V, fly }) {
  const m = useMimic(); const [title, text, tiles] = INFO[view];
  const units = [['dri', 'DRI kiln', ['DRK-01', 'DRT-01', 'RC-01', 'WHB-01']], ['bf', 'Blast furnace', ['BF-01', 'BFT-01', 'BFH-01', 'STV-01', 'STV-02', 'STV-03', 'PCI-01']], ['eaf', 'EAF and ladles', ['EAF-01', 'LF-01', 'LIR-01', 'FES-01', 'SCAM-01']]];
  const worst = ids => { const s = ids.map(a => m.assetState(a)); return s.includes('bad') ? 'bad' : s.includes('warn') ? 'warn' : 'good'; };
  const read = (a, t) => m.read(a, t).v;
  return <g>
    <Panel x={SX} y={44} w={SW} h={92} title={title} />
    <Para x={SX + 12} y={80} text={text} n={58} lh={13} size={10.2} fill="var(--m-text)" max={4} />
    {tiles.map(([a, t, label, sub], i) => <LiveTile key={a + t} a={a} t={t} x={SX + (i % 2) * 166} y={144 + Math.floor(i / 2) * 66} w={158} h={58} label={label} sub={sub} />)}
    {view === 'all' && <g>
      <Panel x={SX} y={346} w={SW} h={136} title="Units in the twin" sub="state from all tags" />
      {units.map(([u, label, ids], i) => { const st = worst(ids); const y = 374 + i * 34;
        return <g key={u} onClick={() => fly(u)} style={{ cursor: 'pointer' }} role="button">
          <rect x={SX + 10} y={y} width={SW - 20} height={28} rx="5" style={{ fill: 'var(--bg)', stroke: st === 'good' ? LINE : st === 'bad' ? BAD : WARN, strokeWidth: st === 'good' ? 1 : 1.6 }} />
          <circle cx={SX + 24} cy={y + 14} r="5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD }} />
          <text x={SX + 36} y={y + 18} style={T(11, 650)}>{label}</text>
          <text x={SX + SW - 20} y={y + 18} textAnchor="end" style={T(10, 400, MUT)}>{ids.length} assets · {st === 'good' ? 'normal' : st === 'warn' ? 'near a limit' : 'alarm'} ›</text>
        </g>; })}
      <EventCard c={c} a="LIR-01" ev="s6" x={SX} y={490} w={SW} h={276} n={46} />
    </g>}
    {view === 'dri' && <g>
      <Panel x={SX} y={346} w={SW} h={190} title="Kiln axial temperature" sub="thermocouples · °C" />
      {['z1', 'z3', 'z5', 'z7', 'z9'].map((t, i) => { const v = V.kz[i]; const y = 378 + i * 30; const st = m.read('DRT-01', t).st;
        return <g key={t} onClick={() => m.select('DRT-01')} style={{ cursor: 'pointer' }}>
          <text x={SX + 12} y={y + 9} style={T(10, 400, MUT)}>Zone {2 * i + 1}{i === 0 ? ' · feed' : i === 4 ? ' · discharge' : ''}</text>
          <rect x={SX + 110} y={y} width={150 * Math.max(0, Math.min(1, (v - 600) / 600))} height={12} rx="2" style={{ fill: rgb(iron(v / TMAX)) }} />
          <rect x={SX + 110} y={y} width={150} height={12} rx="2" style={{ fill: 'none', stroke: LINE }} />
          <text x={SX + SW - 12} y={y + 10} textAnchor="end" style={{ ...T(11, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
        </g>; })}
      <text x={SX + 12} y={528} style={T(9.5, 400, MUT)}>Scale 600–1,200 °C. Reduction needs 960–1,120 °C in zone 7.</text>
      <Panel x={SX} y={544} w={SW} h={222} title="What to watch" />
      <Para x={SX + 12} y={582} n={56} lh={14} size={10.8} text={`Kiln speed ${nf(read('DRK-01', 'speed'), 2)} rpm and air tube flow ${nf(read('DRK-01', 'air_flow'), 0)} Nm³/h set where the coal burns. A hot spot that moves to the feed end, or zone 7 falling while the outlet gas rises, is the early sign of an accretion ring. Turn on Thermal or Cutaway to see the profile on the shell and inside the kiln.`} />
    </g>}
    {view === 'bf' && <g>
      <Panel x={SX} y={346} w={SW} h={150} title="Stoves" sub="dome · waste gas · °C" />
      {STOVES.map(([, , a], i) => { const d = m.read(a, 'dome_temp'), w = m.read(a, 'waste_gas_temp'); const y = 378 + i * 36;
        return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
          <text x={SX + 12} y={y + 10} style={{ ...T(10.5, 700), ...MONO }}>{a}</text>
          <HBar x={SX + 80} y={y + 2} w={130} h={8} f={(d.v - 900) / 520} col={rgb(iron((d.v || 1300) / TMAX))} />
          <text x={SX + 250} y={y + 10} textAnchor="end" style={{ ...T(11, 700, d.st === 'good' ? 'var(--m-text)' : WARN_T), ...NUM }}>{nf(d.v, 0)}</text>
          <text x={SX + SW - 12} y={y + 10} textAnchor="end" style={{ ...T(10.5, 400, MUT), ...NUM }}>{nf(w.v, 0)}</text>
        </g>; })}
      {(() => { const co = read('BFT-01', 'co'), co2 = read('BFT-01', 'co2'); const eta = co != null && co2 != null ? co2 / (co + co2) * 100 : null;
        return <text x={SX + 12} y={486} style={T(10.5, 400, MUT)}>Top gas CO {nf(co, 1)} % · CO₂ {nf(co2, 1)} % · η<tspan style={T(8, 400, MUT)} dy="2">CO</tspan><tspan dy="-2"> {nf(eta, 1)} %</tspan></text>; })()}
      <Panel x={SX} y={504} w={SW} h={262} title="What to watch" />
      <Para x={SX + 12} y={542} n={56} lh={14} size={10.8} text={`Hot metal Si ${nf(read('BFH-01', 'hm_si'), 2)} % and ${nf(read('BFH-01', 'hm_temp'), 0)} °C at the cast show the thermal state of the hearth. Oxygen enrichment is ${nf(read('BF-01', 'o2_enrich'), 1)} % and the stockline ${nf(read('BFT-01', 'stockline'), 1)} m. A rising top gas temperature with a falling η CO means channelling; a hearth thermocouple above 500 °C means the lining is thinning. Cutaway shows the temperature from the hearth to the top.`} />
    </g>}
    {view === 'eaf' && <g>
      <Panel x={SX} y={346} w={SW} h={150} title="Charge of the running heat" sub="share of the iron units" />
      {[['Scrap (3 buckets)', 58, 'SCAM-01'], ['Sponge iron from the DRI kiln', 26, 'DRK-01'], ['Hot metal from the BF', 16, 'BF-01']].map(([l, v, a], i) => { const y = 376 + i * 36;
        return <g key={l} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={SX + 12} y={y + 4} style={T(10.5, 400)}>{l}</text><text x={SX + SW - 12} y={y + 4} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{v} %</text><HBar x={SX + 12} y={y + 10} w={SW - 24} h={7} f={v / 100} col={i === 0 ? '#9a7b63' : i === 1 ? FLOW_COL.dri : '#f08a3c'} /></g>; })}
      <text x={SX + 12} y={486} style={T(9.5, 400, MUT)}>Heavy melting scrap in the bucket: {nf(read('SCAM-01', 'hms_share'), 0)} % (min 35 %)</text>
      <EventCard c={c} a="SCAM-01" ev="s7" x={SX} y={504} w={SW} h={262} n={46} />
    </g>}
  </g>;
}

function SteelTwin({ c }) {
  return <Mimic c={c} w={1280} h={780} note="3D model from the plant layout; values from PLC, L2 and EMS"><TwinView c={c} /></Mimic>;
}

export default { 'iron-twin-3d': SteelTwin };
