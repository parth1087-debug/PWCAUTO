/* Steel (Konark Steel): 3D digital twins of the ironmaking and melting route.
   One small perspective renderer draws each plant area into the SVG (no 3D library). Boards:
     iron-twin-3d        DRI kiln, blast furnace and EAF together (route overview)
     twin-pellet-dri     pellet plant (balling disc, travelling grate, fans) and the DRI kiln
     twin-coke-oven      48-oven coke battery, pusher, quench car and tower, by-product plant
     twin-blast-furnace  blast furnace, stoves, top and gas cleaning, cast house, hot metal car
     twin-eaf            EAF, ladle furnace, ladles, scrap, fume extraction
   Drag to orbit, scroll or +/− to zoom, double-click a unit to fly to it. Every part is bound to its asset, so a click
   opens the asset like the other boards. Modes: Process (grey equipment, colour only for state), Thermal (process
   temperature on the shells) and Cutaway (the near half of the hot vessels removed to show the inside).
   The side panel can be hidden for a full-width model, and the board can go full screen. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mimic, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, LINE, BRAND, Panel, LiveTile, Btn, HBar, Para, nf, EventCard } from './cables-ui.jsx';
import { usePersist } from '../lib/store.js';
import { building, office, lawn, pad, road, treeRow, tree, parking, gate, stockpile, truck } from './twin-site.js';

/* ---------------- vectors ---------------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, f) => a + (b - a) * f;
const frac = x => x - Math.floor(x);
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
const C = { steel: [158, 166, 176], dark: [104, 111, 121], panel: [112, 128, 148], brick: [150, 92, 70], struct: [184, 190, 197], graphite: [66, 68, 74], rust: [146, 104, 76], concrete: [170, 170, 164], rail: [92, 86, 80], yellow: [196, 168, 92], copper: [184, 115, 51], machine: [205, 170, 60] };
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
/** Surface of revolution: profile [[r, z], ...] around axis from origin o. heat(V, s, z) gets s = 0…1 along the profile. */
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
/** Box standing on c = [x, y, z0] with size s = [w, d, h]; rot turns it about z. */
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
/** Flat round plate facing ax (both sides drawn). */
const disc = (out, o, r, seg, opt, ax = [0, 0, 1]) => { const [u, v] = basis(norm(ax)); face(out, Array.from({ length: seg }, (_, j) => { const th = j / seg * Math.PI * 2; return add(o, add(mul(u, r * Math.cos(th)), mul(v, r * Math.sin(th)))); }), { two: true, ...opt }); };
/** Lines: thin parts drawn as strokes (rails, frames, arms, conveyors). */
const mkLine = L => (pts, w, col, o = {}) => L.push({ pts, w, col, ...o });

/* ================================================================================================
   PLANT LAYOUT (metres; x east, y north, z up). The route boards share one site; the coke battery has its own.
   ================================================================================================ */
/* ---- DRI kiln ---- */
const KF = [-6, 28, 9.6], KD = [-56, 28, 7.6];
const KAX = norm(sub(KD, KF)), KL = Math.hypot(...sub(KD, KF)), KR = 2.3;
const kAt = s => add(KF, mul(KAX, s * KL));
const CF = [-56, 19, 4.6], CD = [-30, 19, 3.6];
const CAX = norm(sub(CD, CF)), CL = Math.hypot(...sub(CD, CF));
const cAt = s => add(CF, mul(CAX, s * CL));
const KZ = [0.05, 0.27, 0.5, 0.73, 0.95];
const DRI_LINE = [[-30.5, 19, 3.2], [-26, 15, 8], [-24.5, -12, 17.2]];
/* ---- pellet plant ---- */
const DISC = [-36, 58.5, 5.6], DISC_AX = norm([0, -0.72, 0.7]);
const GX0 = -24, GY = 56;
const ZONES = [['UDD', 4, 'IND-01', 'udd'], ['DDD', 5, 'IND-01', 'ddd'], ['PH', 6, 'IND-01', 'ph'], ['Firing', 9, 'IND-02', 'fire'], ['AF', 5, 'IND-02', 'af'], ['C1', 5, 'IND-02', 'c1'], ['C2', 4, 'IND-02', 'c2']];
const ZX = (() => { let x = GX0; return ZONES.map(([, l]) => { const a = x; x += l; return [a, x]; }); })();
const GX1 = ZX[ZX.length - 1][1];
const FANS = [['PF-03', -16], ['PF-02', -4], ['PF-01', 8]];
/* ---- blast furnace ---- */
const BF = [26, -6];
const STOVES = [[8, -21, 'STV-01'], [14.5, -21, 'STV-02'], [21, -21, 'STV-03']];
const RAIL = [[36, -1, 0.15], [36, -40, 0.15], [-14, -40, 0.15], [-14, -31, 0.15]];
/* ---- melt shop ---- */
const EAF = [-24, -22];
const EL = [90, 210, 330].map(d => [EAF[0] + 1.1 * Math.cos(d * Math.PI / 180), EAF[1] + 1.1 * Math.sin(d * Math.PI / 180)]);
const LADLE = [-18.5, -27.5], LFC = [-10.5, -27.5], BUCKET = [-31, -13], DRIBIN = [-24, -14];
/* ---- coke battery (own site) ---- */
const NOV = 48, OW = 1.2, OX0 = -28.8;
const ovX = i => OX0 + (i + 0.5) * OW;
const QTX = 42, CSY = 10.5, PSY = -11;
/** Oven pushing order (a 5-2 style series) and coking progress 0…1 of each oven now. */
const ORDER = Array.from({ length: NOV }, (_, i) => ((i % 5) * 10 + Math.floor(i / 5)) % NOV);
const ovenProgress = ct => { const T0 = Date.now() / 3.6e6; return ORDER.map(o => frac(T0 / ct + o / NOV)); };

/* Process temperature profiles (°C) from the live values. */
const kilnT = (V, s) => pw(KZ.map((x, i) => [x, V.kz[i]]), s);
const bfT = (V, z) => pw([[0, V.hm], [4, V.hm + 25], [7.5, 1560], [10, 1380], [15, 980], [20, 620], [25, V.top + 140], [29, V.top]], z);
const stoveT = (V, k, z) => pw([[0, V.wg[k]], [10, lerp(V.wg[k], V.dome[k], 0.45)], [22, V.dome[k] - 40], [26.4, V.dome[k]]], z);

/* ---------------- scenes (static parts) ---------------- */
function sceneDRI(F, L) {
  const line = mkLine(L); const kd = { u: 'dri' };
  [0.1, 0.37, 0.63, 0.9].forEach(s => {
    lathe(F, { o: kAt(s), ax: KAX, prof: [[KR + 0.42, -0.45], [KR + 0.42, 0.45]], seg: 24, cap0: true, cap1: true, col: C.dark, a: 'DRK-01', ...kd });
    const p = kAt(s); box(F, { c: [p[0], p[1], 0], s: [1.5, 5, p[2] - KR - 0.42], col: C.concrete, a: 'DRK-01', ...kd });
  });
  lathe(F, { o: kAt(0.55), ax: KAX, prof: [[KR + 0.75, -0.18], [KR + 0.75, 0.18]], seg: 24, cap0: true, cap1: true, col: C.dark, a: 'DRK-01', ...kd });
  box(F, { c: [kAt(0.55)[0], 32.2, 0], s: [2.6, 2.2, 3], col: C.yellow, a: 'DRK-01', ...kd });
  box(F, { c: [-3.5, 28, 0], s: [5, 7, 13], col: C.struct, a: 'DRK-01', ...kd });
  box(F, { c: [-58.5, 28, 0], s: [5, 7, 11], col: C.struct, a: 'DRK-01', ...kd });
  lathe(F, { o: [-3.5, 28, 0], prof: [[2.4, 13], [2.4, 22], [1.6, 23.2]], cap1: true, seg: 20, col: C.brick, a: 'WHB-01', ...kd, cut: true, heat: V => V.whbIn });
  tube(F, { path: [[-3.5, 28, 22.6], [-3.5, 28, 25], [9, 28, 25], [9, 28, 20]], r: 1.0, col: C.steel, a: 'WHB-01', ...kd, heat: V => V.whbIn - 40 });
  box(F, { c: [11, 28, 0], s: [7, 9, 20], col: C.struct, a: 'WHB-01', ...kd, heat: () => 420 });
  lathe(F, { o: [8, 28, 21.2], ax: [1, 0, 0], prof: [[0.8, 0], [0.8, 6]], cap0: true, cap1: true, seg: 14, col: C.steel, a: 'WHB-01', ...kd });
  tube(F, { path: [[14.5, 30, 5], [17.8, 31, 5]], r: 0.8, col: C.steel, a: 'WHB-01', ...kd });
  lathe(F, { o: [19, 31, 0], prof: [[1.6, 0], [1.2, 42]], cap1: true, seg: 16, col: C.steel, a: 'WHB-01', ...kd, heat: () => 160 });
  box(F, { c: [16, 40, 0], s: [8, 5, 6], col: C.struct, a: 'WHB-01', ...kd });
  [-2, 2.5, 7].forEach((x, i) => lathe(F, { o: [x, 40, 0], prof: [[0.35, 2.4], [1.7, 4.6], [1.7, 11]], cap1: true, seg: 14, col: i === 1 ? C.graphite : C.rust, a: 'DRK-01', ...kd }));
  line([[9, 39.5, 2.5], [-1.5, 31, 13.4]], 1.4, C.yellow, { a: 'DRK-01', ...kd, flow: 'ore' });
  [0.2, 0.8].forEach(s => {
    lathe(F, { o: cAt(s), ax: CAX, prof: [[2.05, -0.35], [2.05, 0.35]], cap0: true, cap1: true, seg: 20, col: C.dark, a: 'RC-01', ...kd });
    const p = cAt(s); box(F, { c: [p[0], p[1], 0], s: [1.2, 4, p[2] - 2.05], col: C.concrete, a: 'RC-01', ...kd });
  });
  tube(F, { path: [[-58.5, 25.5, 3.2], [-56.5, 20.5, 4.8]], r: 0.6, col: C.steel, a: 'RC-01', ...kd });
  box(F, { c: [-26, 15, 0], s: [6, 6, 8], col: C.struct, a: 'RC-01', ...kd });
}
const sceneDRItoEAF = (F, L) => mkLine(L)(DRI_LINE, 1.3, C.yellow, { a: 'RC-01', u: 'dri', flow: 'dri' });

function scenePellet(F, L) {
  const line = mkLine(L); const pp = { u: 'pellet' };
  [-60, -56, -52, -48].forEach((x, i) => lathe(F, { o: [x, 61, 0], prof: [[0.4, 3], [1.7, 5.2], [1.7, 12]], cap1: true, seg: 14, col: [C.rust, C.graphite, C.concrete, C.rust][i], a: 'BD-01', ...pp }));
  line([[-61, 61, 2.2], [-46, 61, 2.2], [-44.5, 60, 4.2]], 1.1, C.yellow, { a: 'BD-01', ...pp, flow: 'ore' });
  lathe(F, { o: [-44, 60, 4.2], ax: [1, 0, 0], prof: [[1.4, 0], [1.4, 6]], cap0: true, cap1: true, seg: 16, col: C.steel, a: 'BD-01', ...pp });
  box(F, { c: [-41, 60, 0], s: [6, 2.6, 2.8], col: C.concrete, a: 'BD-01', ...pp });
  line([[-38, 60, 7.2], [-36.5, 59.8, 8.6]], 0.9, C.yellow, { a: 'BD-01', ...pp, flow: 'ore' });
  box(F, { c: [DISC[0], DISC[1] + 0.6, 0], s: [3, 3, 3.6], col: C.dark, a: 'BD-01', ...pp });
  box(F, { c: [-30, 57, 1.6], s: [4, 3, 1], col: C.dark, a: 'BD-01', ...pp });
  line([[-33, 57.5, 3.4], [-29, 57, 2.8], [-25, 56, 4.4]], 0.9, C.yellow, { a: 'BD-01', ...pp, flow: 'green' });
  box(F, { c: [(GX0 + GX1) / 2, GY, 2.6], s: [GX1 - GX0 + 2, 4.8, 1.4], col: C.dark, a: 'IND-01', ...pp });
  ZONES.forEach(([, , a, key], i) => {
    const [x0, x1] = ZX[i]; const mid = (x0 + x1) / 2; const tall = key === 'fire' ? 4.6 : key === 'ph' || key === 'af' ? 4 : 3.2;
    box(F, { c: [mid, GY, 0], s: [x1 - x0 - 0.3, 3.6, 2.6], col: C.concrete, a, ...pp });
    box(F, { c: [mid, GY, 4.0], s: [x1 - x0 - 0.15, 4.4, tall], col: key === 'c1' || key === 'c2' ? C.steel : C.brick, a, ...pp, cut: true, heat: V => V.ind[key] });
    if (key === 'fire') for (let k = 0; k < 5; k++) { const bx = x0 + 1 + k * 1.75; line([[bx, GY - 2.4, 6.4], [bx, GY - 3.4, 7.2]], 0.35, C.dark, { a, ...pp }); }
  });
  tube(F, { path: [[ZX[4][0] + 2, GY, 8.0], [ZX[4][0] + 2, GY, 11], [ZX[0][0] + 1.5, GY, 11], [ZX[0][0] + 1.5, GY, 7.2]], r: 0.7, seg: 8, col: C.steel, a: 'IND-01', ...pp, heat: V => V.ind.af - 200 });
  FANS.forEach(([a, x]) => {
    lathe(F, { o: [x, 46.6, 2.3], ax: [0, 1, 0], prof: [[2.0, -0.8], [2.0, 0.8]], cap0: true, cap1: true, seg: 18, col: C.steel, a, ...pp });
    box(F, { c: [x + 3, 46.6, 0], s: [2, 1.6, 2], col: C.machine, a, ...pp });
    box(F, { c: [x, 46.6, 0], s: [3, 2.4, 0.4], col: C.concrete, a, ...pp });
    line([[x, GY - 1.8, 1.2], [x, 49.6, 1.2], [x, 47.4, 2.3]], 1.1, C.steel, { a, ...pp, flow: 'gas' });
  });
  box(F, { c: [-28, 46, 0], s: [7, 6, 9], col: C.struct, a: 'PF-03', ...pp });
  line([[-18, 46.6, 2.3], [-24.5, 46, 4]], 1.1, C.steel, { a: 'PF-03', ...pp, flow: 'gas' });
  lathe(F, { o: [-35, 46, 0], prof: [[1.8, 0], [1.3, 48]], cap1: true, seg: 16, col: C.steel, a: 'PF-03', ...pp, heat: () => 130 });
  line([[-31.5, 46, 6], [-34, 46, 6]], 1.1, C.steel, { a: 'PF-03', ...pp });
  lathe(F, { o: [21, 57, 0], prof: [[5, 0], [0.4, 4.5]], seg: 18, col: [96, 84, 78], a: 'IND-02', ...pp });
  line([[GX1 + 0.6, GY, 3.2], [17.5, 57, 5]], 1.0, C.yellow, { a: 'IND-02', ...pp, flow: 'pellet' });
  line([[20, 52, 0.6], [12, 44, 8], [7.5, 40.5, 11.6]], 1.1, C.yellow, { a: 'IND-02', ...pp, flow: 'pellet' });
}

function sceneBF(F, L) {
  const line = mkLine(L); const bf = { u: 'bf' };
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
  box(F, { c: [33.5, -6, 0], s: [6, 13, 4.2], col: C.concrete, a: 'BFH-01', ...bf });
  line([[BF[0] + 3.3, BF[1], 1.6], [32, -4, 4.3], [35.5, -1.5, 4.3]], 0.55, [240, 120, 40], { a: 'BFH-01', ...bf, glow: true });
  line([[10, 12, 0], [BF[0] - 2, -4.5, 29]], 1.8, C.yellow, { a: 'BF-01', ...bf, flow: 'ore' });
  lathe(F, { o: [13, -4, 0], prof: [[0.4, 3], [2, 6], [2, 16], [0.6, 17]], cap1: true, seg: 16, col: C.steel, a: 'PCI-01', ...bf });
  [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]].forEach(([dx, dy]) => line([[13 + dx, -4 + dy, 0], [13 + dx, -4 + dy, 6]], 0.35, C.dark, { a: 'PCI-01', ...bf }));
  line([[13, -4, 3], [19.9, -5, 8.6]], 0.3, C.dark, { a: 'PCI-01', ...bf });
  line(RAIL, 1.5, C.rail, { u: 'bf' });
}

function sceneEAF(F, L) {
  const line = mkLine(L); const mf = { u: 'eaf' };
  box(F, { c: [EAF[0], EAF[1], 0], s: [10, 10, 2.2], col: C.dark, a: 'EAF-01', ...mf });
  lathe(F, { o: [EAF[0], EAF[1], 0], prof: [[3.3, 2.2], [3.6, 4.0], [3.8, 6.2]], cap0: true, seg: 28, col: C.panel, a: 'EAF-01', ...mf, cut: true, heat: (V, s, z) => (z < 4.3 ? V.bath : V.bath - 350) });
  lathe(F, { o: [EAF[0], EAF[1], 0], prof: [[3.95, 6.2], [3.6, 6.75], [2.2, 7.7], [1.2, 8.1]], cap1: true, seg: 28, col: C.steel, a: 'EAF-01', ...mf, cut: true, heat: V => V.bath - 700 });
  disc(F, [EAF[0], EAF[1], 4.0], 3.55, 28, { col: [255, 150, 50], glow: true, onlyCut: true, a: 'EAF-01', ...mf, heat: V => V.bath });
  EL.forEach(([x, y]) => lathe(F, { o: [x, y, 0], prof: [[0.36, 4.8], [0.36, 14]], cap0: true, cap1: true, seg: 10, col: C.graphite, a: 'EAF-01', ...mf }));
  EL.forEach(([x, y], k) => { const z = 12.2 + k * 0.8; line([[x, y, z], [EAF[0] - 6, y, z]], 0.8, C.steel, { a: 'EAF-01', ...mf }); line([[EAF[0] - 6, y, 2.2], [EAF[0] - 6, y, z + 0.6]], 0.9, C.dark, { a: 'EAF-01', ...mf }); line([[EAF[0] - 9.5, EAF[1], 7.6], [EAF[0] - 6, y, z + 0.4]], 0.28, C.copper, { a: 'EAF-01', ...mf }); });
  box(F, { c: [EAF[0] - 10.5, EAF[1], 0], s: [5, 7, 8], col: C.struct, a: 'EAF-01', ...mf });
  lathe(F, { o: [DRIBIN[0], DRIBIN[1], 0], prof: [[0.4, 11], [2.2, 13.5], [2.2, 17]], cap1: true, seg: 16, col: C.steel, a: 'EAF-01', ...mf });
  line([[DRIBIN[0], DRIBIN[1], 11], [EAF[0] + 0.3, EAF[1] + 1.8, 7.9]], 0.4, C.dark, { a: 'EAF-01', ...mf, flow: 'dri' });
  tube(F, { path: [[EAF[0] + 1.5, EAF[1] + 1.6, 7.6], [EAF[0] + 1.5, EAF[1] + 1.6, 12], [EAF[0] - 6.5, EAF[1] - 1, 16.5], [-45.5, -23, 16.5], [-45.5, -23, 11]], r: 0.85, col: C.steel, a: 'FES-01', ...mf });
  box(F, { c: [-49, -24, 0], s: [7, 11, 11], col: C.struct, a: 'FES-01', ...mf });
  box(F, { c: [-49, -16.5, 0], s: [3, 3, 3], col: C.yellow, a: 'FES-01', ...mf });
  lathe(F, { o: [-49, -13, 0], prof: [[1.2, 0], [0.9, 28]], cap1: true, seg: 14, col: C.steel, a: 'FES-01', ...mf });
  lathe(F, { o: [LFC[0], LFC[1], 0], prof: [[1.7, 1.0], [2.1, 4.6]], cap0: true, seg: 18, col: C.brick, a: 'LF-01', ...mf, heat: V => V.lf - 1250 });
  lathe(F, { o: [LFC[0], LFC[1], 0], prof: [[2.4, 4.9], [1.0, 6.0]], cap1: true, seg: 18, col: C.steel, a: 'LF-01', ...mf });
  box(F, { c: [LFC[0], LFC[1], 0], s: [5, 4.4, 1], col: C.dark, a: 'LF-01', ...mf });
  [-0.6, 0, 0.6].forEach(dx => line([[LFC[0] + dx, LFC[1], 5.6], [LFC[0] + dx, LFC[1], 11]], 0.4, C.graphite, { a: 'LF-01', ...mf }));
  box(F, { c: [LFC[0] + 5, LFC[1], 0], s: [3.4, 4, 5], col: C.struct, a: 'LF-01', ...mf });
  lathe(F, { o: [LADLE[0], LADLE[1], 0], prof: [[1.6, 1.0], [2.0, 4.2]], cap0: true, seg: 18, col: C.brick, a: 'LIR-01', ...mf, heat: V => V.shell });
  disc(F, [LADLE[0], LADLE[1], 4.0], 1.85, 18, { col: [255, 140, 40], glow: true, a: 'LIR-01', ...mf, heat: V => V.lf });
  box(F, { c: [LADLE[0], LADLE[1], 0], s: [4.6, 4.2, 1], col: C.dark, a: 'LIR-01', ...mf });
  lathe(F, { o: [BUCKET[0], BUCKET[1], 0], prof: [[1.4, 0.3], [1.9, 3.2]], cap0: true, cap1: true, seg: 16, col: C.rust, a: 'SCAM-01', ...mf });
  /* melt shop building: walls drop to the dado in cutaway, so the furnace, LF and ladles show from any side */
  building(F, L, { x0: -40, y0: -34, x1: -6, y1: -8, h: 18, u: 'eaf', door: [-14, 6, 8], band: [150, 70, 52], floor: [176, 176, 170] });
}
/* sponge iron conveyor into the melt shop, for the EAF board on its own */
const sceneEAFfeed = (F, L) => mkLine(L)([[-24.5, 2, 17.2], [-24.5, -12, 17.2]], 1.3, C.yellow, { a: 'EAF-01', u: 'eaf', flow: 'dri' });

function sceneCoke(F, L) {
  const line = mkLine(L); const co = { u: 'battery' };
  box(F, { c: [0, 0, 0], s: [60, 15, 3], col: C.concrete, a: 'COB-01', ...co });
  box(F, { c: [0, 0, 3], s: [NOV * OW, 12, 6], col: C.brick, a: 'COB-01', ...co, cut: true, heat: V => V.coke.flue });
  box(F, { c: [0, 0, 9], s: [NOV * OW + 1, 13, 0.6], col: C.concrete, a: 'COB-01', ...co });
  for (let i = 0; i < NOV; i++) {
    const x = ovX(i);
    [-6.15, 6.15].forEach(y => line([[x, y, 3.2], [x, y, 8.8]], 0.62, C.dark, { a: 'COB-01', ...co }));
    line([[x, 4, 9.6], [x, 4, 12]], 0.32, C.steel, { a: 'COB-01', ...co });
    if (i % 4 === 0) [-6.5, 6.5].forEach(y => line([[x - 0.6, y, 2.8], [x - 0.6, y, 10.2]], 0.3, C.steel, { a: 'COB-01', ...co }));
  }
  tube(F, { path: [[OX0 - 0.5, 4.6, 12.4], [-OX0 + 3, 4.6, 12.4]], r: 0.9, seg: 10, col: C.steel, a: 'COB-01', ...co, heat: () => 80 });
  tube(F, { path: [[-OX0 + 3, 4.6, 12.4], [36, -9, 12.4], [44, -14, 12.4]], r: 0.8, seg: 8, col: C.steel, a: 'BPP-01', u: 'bpp' });
  box(F, { c: [-35, 0, 0], s: [7, 8, 26], col: C.struct, a: 'COB-01', ...co });
  line([[-35, 4, 26], [-35, 26, 0.5]], 1.4, C.yellow, { a: 'COB-01', ...co, flow: 'ore' });
  lathe(F, { o: [-41, 13, 0], prof: [[1.8, 0], [1.3, 48]], cap1: true, seg: 16, col: C.brick, a: 'COB-01', ...co, heat: () => 240 });
  line([[-30, 7.5, 1], [-39.5, 12.5, 1]], 0.9, C.steel, { a: 'COB-01', ...co });
  [PSY - 0.8, PSY + 0.8, CSY - 0.8, CSY + 0.8].forEach(y => line([[-40, y, 0.12], [y > 0 ? 48 : 32, y, 0.12]], 0.4, C.rail, { u: 'battery' }));
  [-1.5, 1.5].forEach(dy => line([[-32, dy, 9.8], [30, dy, 9.8]], 0.3, C.rail, { u: 'battery' }));
  const q = { u: 'quench' };
  box(F, { c: [QTX, CSY, 0], s: [7, 7, 22], col: C.concrete, a: 'QT-01', ...q });
  box(F, { c: [QTX, CSY, 22], s: [5, 5, 2], col: C.steel, a: 'QT-01', ...q });
  box(F, { c: [51, 15, 0], s: [9, 5, 2.4], rot: 0.15, col: [90, 90, 92], a: 'QT-01', ...q });
  line([[55, 15, 2.4], [70, 22, 8]], 1.3, C.yellow, { a: 'QT-01', ...q, flow: 'coke' });
  const bp = { u: 'bpp' };
  [44, 48, 52].forEach(x => lathe(F, { o: [x, -14, 0], prof: [[1.4, 0], [1.4, 14], [0.6, 15.5]], cap1: true, seg: 14, col: C.steel, a: 'BPP-01', ...bp }));
  box(F, { c: [57, -9, 0], s: [5, 4, 4], col: C.machine, a: 'BPP-01', ...bp });
  [46, 51].forEach(x => lathe(F, { o: [x, -22, 0], prof: [[2, 0], [2, 4]], cap1: true, seg: 14, col: C.dark, a: 'BPP-01', ...bp }));
  lathe(F, { o: [66, -14, 0], prof: [[7, 0], [7, 18], [5, 20.5], [1, 21.5]], cap1: true, seg: 24, col: C.struct, a: 'BPP-01', ...bp });
  line([[52, -12.6, 12], [56, -9, 4], [60, -11, 4], [60.5, -12.5, 4]], 0.8, C.steel, { a: 'BPP-01', ...bp, flow: 'gas' });
}

/* ---------------- site: lawns, roads, trees, offices, scrap and ore yards (solid, no frame lines) ---------------- */
function siteRoute(F, L) {
  const u = 'site';
  lawn(F, { x0: -88, y0: -62, x1: 72, y1: 60, u });
  road(F, { from: [-88, -55], to: [72, -55], w: 6, u }); road(F, { from: [62, -62], to: [62, 60], w: 5, u }); road(F, { from: [-84, -62], to: [-84, 60], w: 5, u });
  pad(F, { x0: -66, y0: -48, x1: 56, y1: 46, u });
  office(F, { x0: -78, y0: -50, x1: -62, y1: -42, h: 7, u, band: [150, 70, 52] }); parking(F, { x: -77, y: -40, n: 6, u }); gate(F, { at: [-80, -58.5], u });
  stockpile(F, { at: [-58, 0], len: 14, w: 7, h: 4, col: [128, 86, 62], u: 'eaf' });
  truck(F, { at: [-52, -44], col: [232, 160, 40], body: [[146, 104, 76], 1.4], u: 'eaf' });
  treeRow(F, { from: [-86, 57], to: [70, 57], step: 16, u }); treeRow(F, { from: [-86, -59], to: [70, -59], step: 16, u });
  treeRow(F, { from: [-88, -48], to: [-88, 50], step: 16, u }); treeRow(F, { from: [68, -48], to: [68, 50], step: 16, u });
}
function sitePellet(F, L) {
  const u = 'site';
  lawn(F, { x0: -78, y0: 4, x1: 38, y1: 80, u });
  road(F, { from: [-78, 72], to: [38, 72], w: 5, u }); road(F, { from: [32, 4], to: [32, 80], w: 5, u });
  pad(F, { x0: -66, y0: 10, x1: 28, y1: 68, u });
  stockpile(F, { at: [-60, 46], len: 12, w: 7, h: 4, col: [128, 86, 62], u: 'pellet' });
  treeRow(F, { from: [-76, 77], to: [36, 77], step: 14, u }); treeRow(F, { from: [-74, 8], to: [-74, 68], step: 14, u });
}
function siteCoke(F, L) {
  const u = 'site';
  lawn(F, { x0: -54, y0: -40, x1: 86, y1: 36, u });
  road(F, { from: [-54, -34], to: [86, -34], w: 6, u }); road(F, { from: [80, -40], to: [80, 36], w: 5, u });
  pad(F, { x0: -48, y0: -28, x1: 76, y1: 28, u });
  stockpile(F, { at: [-35, 27], len: 14, w: 6, h: 3.6, col: [60, 60, 64], u: 'battery' });
  treeRow(F, { from: [-52, 33], to: [76, 33], step: 15, u }); treeRow(F, { from: [-52, -38], to: [84, -38], step: 15, u });
}
function siteBF(F, L) {
  const u = 'site';
  lawn(F, { x0: -28, y0: -56, x1: 64, y1: 28, u });
  road(F, { from: [-28, -50], to: [64, -50], w: 6, u }); road(F, { from: [56, -56], to: [56, 28], w: 5, u });
  pad(F, { x0: -20, y0: -45, x1: 52, y1: 20, u });
  stockpile(F, { at: [2, 14], len: 14, w: 7, h: 4, col: [128, 86, 62], u: 'furnace' });
  treeRow(F, { from: [-26, 25], to: [52, 25], step: 13, u }); treeRow(F, { from: [-26, -54], to: [62, -54], step: 13, u }); treeRow(F, { from: [-25, -44], to: [-25, 18], step: 13, u });
}
function siteEAF(F, L) {
  const u = 'site';
  lawn(F, { x0: -70, y0: -54, x1: 12, y1: 14, u });
  road(F, { from: [-70, -46], to: [12, -46], w: 6, u }); road(F, { from: [4, -54], to: [4, 14], w: 5, u });
  pad(F, { x0: -62, y0: -42, x1: 0, y1: 8, u });
  stockpile(F, { at: [-52, 2], len: 14, w: 7, h: 4, col: [128, 86, 62], u: 'eaf' });
  truck(F, { at: [-46, -40], col: [232, 160, 40], body: [[146, 104, 76], 1.4], u: 'eaf' });
  treeRow(F, { from: [-68, 11], to: [0, 11], step: 12, u }); treeRow(F, { from: [-68, -51], to: [10, -51], step: 12, u }); treeRow(F, { from: [-67, -40], to: [-67, 6], step: 12, u });
}

/* ---------------- moving parts (rebuilt each frame) ---------------- */
function dynKiln(F, t, V, motion) {
  const kr = motion ? t * 0.06 * Math.max(0.2, V.kRpm) * 12 : 0, cr = motion ? t * 0.06 * Math.max(0.2, V.cRpm) * 6 : 0;
  lathe(F, { o: KF, ax: KAX, prof: Array.from({ length: 17 }, (_, i) => [KR, i / 16 * KL]), seg: 24, rot: kr, stripe: 6, col: C.steel, a: 'DRK-01', u: 'dri', cut: true, heat: (V2, s) => kilnT(V2, s) });
  lathe(F, { o: CF, ax: CAX, prof: Array.from({ length: 8 }, (_, i) => [1.7, i / 7 * CL]), seg: 20, rot: cr, stripe: 5, col: C.steel, a: 'RC-01', u: 'dri', cut: true, heat: (V2, s) => lerp(V2.kz[4] - 80, V2.dri + 40, s) });
}
function dynCar(F, t, V, motion) {
  const segs = RAIL.slice(1).map((p, i) => [RAIL[i], p, Math.hypot(...sub(p, RAIL[i]))]); const tot = segs.reduce((n, s) => n + s[2], 0);
  let d = (motion ? (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 46)) : 0.35) * tot; let pos = RAIL[0], dir = [0, -1, 0];
  for (const [a, b, l] of segs) { if (d <= l) { dir = norm(sub(b, a)); pos = add(a, mul(dir, d)); break; } d -= l; pos = b; dir = norm(sub(b, a)); }
  const rot = Math.atan2(dir[1], dir[0]);
  box(F, { c: [pos[0], pos[1], 0.2], s: [9, 2.8, 1.1], rot, col: C.dark, a: 'BF-01', u: 'bf' });
  lathe(F, { o: add([pos[0], pos[1], 2.9], mul(dir, -4.2)), ax: dir, prof: [[0.6, 0], [1.5, 1.6], [1.6, 4.2], [1.5, 6.8], [0.6, 8.4]], cap0: true, cap1: true, seg: 14, col: C.brick, a: 'BF-01', u: 'bf', heat: () => 260 });
  disc(F, [pos[0], pos[1], 4.52], 0.5, 10, { col: [255, 150, 50], glow: true, a: 'BF-01', u: 'bf', heat: V2 => V2.hm });
}
function dynPellet(F, t, V, motion) {
  const pp = { u: 'pellet' };
  const dr = motion ? t * Math.max(0.5, V.discRpm) * 0.35 : 0;
  lathe(F, { o: DISC, ax: DISC_AX, prof: [[0.05, 0], [3.75, 0.12]], seg: 24, rot: dr, stripe: 4, col: [128, 112, 96], two: true, a: 'BD-01', ...pp });
  lathe(F, { o: DISC, ax: DISC_AX, prof: [[3.75, 0.12], [3.75, 1.0]], seg: 24, rot: dr, col: C.steel, two: true, a: 'BD-01', ...pp });
  /* pallet cars on both sides of the grate, moving at the grate speed */
  const pitch = 1.5, off = motion ? frac(t * Math.max(0.5, V.grate) / 6 / pitch) * pitch : 0;
  for (let x = GX0 - 1 + off, n = 0; x < GX1 + 1 - pitch * 0.5; x += pitch, n++) {
    const col = n % 2 === 0 ? [118, 104, 92] : [96, 88, 82];
    [GY - 2.45, GY + 2.45].forEach(y => face(F, [[x, y, 3.1], [x + pitch - 0.12, y, 3.1], [x + pitch - 0.12, y, 4.0], [x, y, 4.0]], { col, a: 'IND-01', ...pp, two: true }, [x, GY, 3.5]));
  }
}
/** Coke battery: pusher at the next oven to push, ram stroke, quench car to the tower and back. */
function cokeCycle(t, motion, V) {
  const prog = ovenProgress(V.coke.ct); let next = 0; prog.forEach((p, i) => { if (p > prog[next]) next = i; });
  const p = motion ? frac(t / 32) : 0.15;
  const ram = p > 0.04 && p < 0.32 ? Math.sin((p - 0.04) / 0.28 * Math.PI) : 0;
  const ox = ovX(next); const carX = p < 0.36 ? ox : p < 0.55 ? lerp(ox, QTX, (p - 0.36) / 0.19) : p < 0.76 ? QTX : lerp(QTX, ox, (p - 0.76) / 0.24);
  const load = p < 0.06 ? 0 : p < 0.32 ? (p - 0.06) / 0.26 : p < 0.6 ? 1 : p < 0.74 ? 1 - (p - 0.6) / 0.14 : 0;
  return { prog, next, p, ram, ox, carX, load, quench: p > 0.56 && p < 0.76 };
}
function dynCoke(F, t, V, motion) {
  const co = { u: 'battery' }; const k = cokeCycle(t, motion, V);
  box(F, { c: [k.ox, PSY, 0.3], s: [4, 4.4, 9.5], col: C.machine, a: 'PM-01', ...co });
  box(F, { c: [k.ox, PSY + 1.6, 9.8], s: [3, 1.6, 1.4], col: C.dark, a: 'PM-01', ...co });
  const ramEnd = -8.8 + k.ram * 13.5;
  if (k.ram > 0.01) face(F, [[k.ox - 0.35, -8.8, 5.2], [k.ox + 0.35, -8.8, 5.2], [k.ox + 0.35, ramEnd, 5.2], [k.ox - 0.35, ramEnd, 5.2]], { col: C.dark, two: true, a: 'PM-01', ...co }, null);
  box(F, { c: [k.ox, 8.4, 0.3], s: [2.8, 2.6, 8.6], col: C.machine, a: 'PM-01', ...co });
  box(F, { c: [k.carX, CSY, 0.3], s: [7, 3.4, 2.4], col: C.dark, a: 'QT-01', u: 'quench' });
  if (k.load > 0.02) face(F, [[k.carX - 3.3, CSY - 1.5, 2.75], [k.carX + 3.3, CSY - 1.5, 2.75], [k.carX + 3.3, CSY + 1.5, 2.75], [k.carX - 3.3, CSY + 1.5, 2.75]], { col: mixc([90, 80, 76], [255, 150, 50], k.load), glow: true, two: true, a: 'QT-01', u: 'quench', heat: () => 200 + 850 * k.load }, null);
  const cx = motion ? lerp(-26, 26, 0.5 + 0.5 * Math.sin(t / 9)) : -10;                              // charging car on the battery top
  box(F, { c: [cx, 0, 9.6], s: [3, 3.6, 2.4], col: C.machine, a: 'COB-01', ...co });
}

/* ---------------- marks: sensors, arcs, steam (drawn in depth order with the faces) ---------------- */
const marksKiln = V => KZ.map((s, i) => ({ p: add(kAt(s), [0, 0, KR + 0.25]), kind: 'dot', col: iron(V.kz[i] / TMAX), a: 'DRT-01', label: `Z${2 * i + 1} · ${nf(V.kz[i], 0)}`, labelIn: ['dri'] }));
const marksArc = (V, t, cut) => EL.map(([x, y], i) => ({ p: [x, y, cut ? 4.9 : 8.0], kind: 'glow', r: (cut ? 16 : 9) * (0.75 + 0.35 * Math.abs(Math.sin(t * 13 + i * 2.1))) }));
const marksPellet = (V, t) => Array.from({ length: 5 }, (_, k) => ({ p: [ZX[3][0] + 1 + k * 1.75, GY - 3.4, 7.2], kind: 'glow', r: 5 * (0.8 + 0.3 * Math.abs(Math.sin(t * 9 + k))) }));
const marksCoke = (V, t, cut, motion) => {
  const k = cokeCycle(t, motion, V); const out = [];
  if (k.ram > 0.05) out.push({ p: [k.ox, 6.5, 6], kind: 'glow', r: 14 * k.ram });
  if (k.quench) for (let i = 0; i < 6; i++) { const q = frac(t * 0.6 + i / 6); out.push({ p: [QTX + Math.sin(i * 2.3) * 1.5, CSY, 24 + q * 16], kind: 'steam', r: 10 + q * 26, o: 0.42 * (1 - q) }); }
  return out;
};

/* ================================================================================================
   BOARDS
   ================================================================================================ */
const FLOW_COL = { ore: '#d6c58c', dri: '#9fb3c8', gas: '#cfd6dd', green: '#a89a7a', pellet: '#8f8a86', coke: '#7c7f86' };
const sh = (x, y, rx, ry = rx) => [x, y, rx, ry];

const BOARDS = {
  'iron-twin-3d': {
    title: '3D digital twin · DRI kiln, blast furnace and EAF · live', note: '3D model from the plant layout; values from PLC, L2 and EMS',
    scenes: [siteRoute, sceneDRI, sceneDRItoEAF, sceneBF, sceneEAF], cutaway: true, dyn: [dynKiln, dynCar], marks: [marksKiln, marksArc], ground: [-78, -52, 62, 50],
    shadows: [sh(-31, 28, 27, 4.2), sh(-43, 19, 14, 3), sh(BF[0], BF[1], 5.5), ...STOVES.map(([x, y]) => sh(x, y, 3.4)), sh(EAF[0], EAF[1], 6), sh(11, 28, 5, 6)],
    units: { 'DRK-01': 'dri', 'DRT-01': 'dri', 'RC-01': 'dri', 'WHB-01': 'dri', 'BF-01': 'bf', 'BFT-01': 'bf', 'BFH-01': 'bf', 'STV-01': 'bf', 'STV-02': 'bf', 'STV-03': 'bf', 'PCI-01': 'bf', 'EAF-01': 'eaf', 'LF-01': 'eaf', 'LIR-01': 'eaf', 'FES-01': 'eaf', 'SCAM-01': 'eaf' },
    flows: [['Ore and coal', 'ore'], ['Sponge iron to the EAF', 'dri'], ['BF gas', 'gas']], flowNote: 'Hot metal car: BF cast house → melt shop',
    views: {
      all: { label: 'Overview', tgt: [-6, -2, 6], yaw: -0.62, pitch: 0.52, dist: 138 },
      dri: { label: 'DRI kiln', tgt: [-24, 27, 8], yaw: -0.32, pitch: 0.36, dist: 82 },
      bf: { label: 'Blast furnace', tgt: [24, -10, 14], yaw: 2.3, pitch: 0.3, dist: 78 },
      eaf: { label: 'EAF', tgt: [-24, -22, 6], yaw: -0.42, pitch: 0.46, dist: 50 },
    },
    tags: { dri: ['DRI kiln · 500 tpd', add(kAt(0.45), [0, 0, 6])], bf: ['Blast furnace · 450 m³', [BF[0], BF[1], 41]], eaf: ['EAF · 60 t', [EAF[0], EAF[1], 19]] },
  },
  'twin-pellet-dri': {
    title: '3D twin · pellet plant and DRI kiln · live', note: '3D model from the plant layout; values from PLC, L2 and LIMS',
    scenes: [sitePellet, scenePellet, sceneDRI], cutaway: true, dyn: [dynPellet, dynKiln], marks: [marksKiln, marksPellet], ground: [-70, 10, 30, 70],
    shadows: [sh(-31, 28, 27, 4.2), sh(-43, 19, 14, 3), sh(11, 28, 5, 6), sh((GX0 + GX1) / 2, GY, (GX1 - GX0) / 2 + 1, 3.4), sh(-28, 46, 4.5, 4)],
    units: { 'BD-01': 'pellet', 'IND-01': 'pellet', 'IND-02': 'pellet', 'PF-01': 'pellet', 'PF-02': 'pellet', 'PF-03': 'pellet', 'DRK-01': 'dri', 'DRT-01': 'dri', 'RC-01': 'dri', 'WHB-01': 'dri' },
    flows: [['Ore and coal', 'ore'], ['Green balls', 'green'], ['Fired pellets to the kiln', 'pellet'], ['Process gas', 'gas']],
    views: {
      all: { label: 'Overview', tgt: [-22, 40, 5], yaw: -0.5, pitch: 0.55, dist: 118 },
      pellet: { label: 'Pellet plant', tgt: [-12, 54, 5], yaw: 2.95, pitch: 0.42, dist: 74 },
      grate: { label: 'Induration', tgt: [-2, 56, 5], yaw: 2.75, pitch: 0.36, dist: 48 },
      dri: { label: 'DRI kiln', tgt: [-24, 27, 8], yaw: -0.32, pitch: 0.36, dist: 82 },
    },
    tags: { pellet: ['Pellet plant · travelling grate', [-4, GY, 13]], dri: ['DRI kiln · 500 tpd', add(kAt(0.45), [0, 0, 6])] },
  },
  'twin-coke-oven': {
    title: '3D twin · coke oven battery and by-product plant · live', note: '3D model from the battery layout; values from PLC, L2 and LIMS',
    scenes: [siteCoke, sceneCoke], cutaway: true, dyn: [dynCoke], marks: [marksCoke], ground: [-46, -30, 76, 28],
    shadows: [sh(0, 0, 31, 8), sh(QTX, CSY, 4.2), sh(66, -14, 7.5), sh(-35, 0, 4.5, 5)],
    units: { 'COB-01': 'battery', 'PM-01': 'battery', 'QT-01': 'quench', 'BPP-01': 'bpp' },
    flows: [['Coal', 'ore'], ['Coke to the BF', 'coke'], ['Coke oven gas', 'gas']], flowNote: 'Pusher and quench car follow the pushing schedule',
    views: {
      all: { label: 'Overview', tgt: [14, -2, 6], yaw: -0.45, pitch: 0.5, dist: 118 },
      battery: { label: 'Battery', tgt: [0, -2, 6], yaw: 0.1, pitch: 0.32, dist: 64 },
      quench: { label: 'Quench', tgt: [34, 9, 7], yaw: 2.55, pitch: 0.32, dist: 60 },
      bpp: { label: 'By-product', tgt: [54, -14, 8], yaw: -0.7, pitch: 0.36, dist: 58 },
    },
    tags: { battery: ['Coke oven battery · 48 ovens', [0, 0, 16]], quench: ['Quench tower', [QTX, CSY, 27]], bpp: ['By-product plant', [58, -14, 25]] },
  },
  'twin-blast-furnace': {
    title: '3D twin · mini blast furnace · live', note: '3D model from the plant layout; values from PLC, L2 and LIMS',
    scenes: [siteBF, sceneBF], cutaway: true, dyn: [dynCar], marks: [], ground: [-20, -46, 56, 20],
    shadows: [sh(BF[0], BF[1], 5.5), ...STOVES.map(([x, y]) => sh(x, y, 3.4)), sh(38, -20, 3), sh(13, -4, 2.2)],
    units: { 'BF-01': 'furnace', 'BFH-01': 'furnace', 'BFT-01': 'top', 'STV-01': 'stoves', 'STV-02': 'stoves', 'STV-03': 'stoves', 'PCI-01': 'furnace' },
    flows: [['Burden', 'ore'], ['BF gas', 'gas']], flowNote: 'Hot metal car: cast house → melt shop',
    views: {
      all: { label: 'Overview', tgt: [22, -13, 10], yaw: 2.05, pitch: 0.4, dist: 100 },
      furnace: { label: 'Furnace', tgt: [26, -6, 13], yaw: 2.3, pitch: 0.28, dist: 64 },
      stoves: { label: 'Stoves', tgt: [15, -20, 12], yaw: -0.1, pitch: 0.3, dist: 58 },
      top: { label: 'Top and gas', tgt: [32, -13, 20], yaw: 2.0, pitch: 0.3, dist: 60 },
    },
    tags: { furnace: ['Blast furnace · 450 m³', [BF[0], BF[1], 41]], stoves: ['Hot blast stoves', [14.5, -21, 31]] },
  },
  'twin-eaf': {
    title: '3D twin · EAF melt shop · live', note: '3D model from the melt shop layout; values from PLC, L2, EMS and cameras',
    scenes: [siteEAF, sceneEAF, sceneEAFfeed], cutaway: true, dyn: [], marks: [marksArc], ground: [-60, -44, 2, 4],
    shadows: [sh(EAF[0], EAF[1], 6), sh(-49, -24, 4.5, 6.5), sh(LFC[0], LFC[1], 2.6), sh(LADLE[0], LADLE[1], 2.4)],
    units: { 'EAF-01': 'eaf', 'SCAM-01': 'eaf', 'LF-01': 'ladles', 'LIR-01': 'ladles', 'FES-01': 'fume' },
    flows: [['Sponge iron', 'dri']], flowNote: 'Fume: 4th-hole duct → bag house → stack',
    views: {
      all: { label: 'Overview', tgt: [-26, -21, 6], yaw: -0.55, pitch: 0.5, dist: 82 },
      eaf: { label: 'EAF', tgt: [-24, -22, 6], yaw: -0.42, pitch: 0.46, dist: 45 },
      ladles: { label: 'LF and ladles', tgt: [-15, -27, 3], yaw: 0.35, pitch: 0.45, dist: 38 },
      fume: { label: 'Fume extraction', tgt: [-42, -25, 10], yaw: -0.95, pitch: 0.35, dist: 58 },
    },
    tags: { eaf: ['EAF · 60 t', [EAF[0], EAF[1], 19]], ladles: ['Ladle furnace', [LFC[0], LFC[1], 13]], fume: ['Bag house', [-49, -24, 15]] },
  },
};

/* Value callouts: [asset, tag, label, anchor, dx, dy] per board and view. */
const DRI_CALL = [['DRK-01', 'feed', 'Ore + coal feed', [-3.5, 28, 13], 30, -96], ['DRK-01', 'outlet_temp', 'Kiln outlet gas', kAt(0.02), 70, -20], ['DRK-01', 'speed', 'Kiln speed', add(kAt(0.55), [0, 0, KR + 0.8]), -30, -110],
  ['DRT-01', 'z7', 'Zone 7 · reduction', add(kAt(0.73), [0, 0, KR]), -90, -150], ['RC-01', 'product_temp', 'DRI discharge', cAt(1), 40, 40], ['RC-01', 'water_flow', 'Cooler spray water', cAt(0.5), -40, 70],
  ['WHB-01', 'steam', 'WHRB steam', [11, 28, 20], 50, -60], ['WHB-01', 'gas_in_temp', 'Gas into the WHRB', [-3.5, 28, 23], -10, -130]];
const BF_CALL = [['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 35], -150, -40], ['BFT-01', 'stockline', 'Stockline (radar)', [BF[0], BF[1], 28], -170, 10], ['BF-01', 'hb_temp', 'Hot blast', [BF[0], BF[1] + 6.2, 8.6], 120, -30],
  ['BF-01', 'hb_flow', 'Hot blast flow', [16, -17.2, 11.5], -120, 70], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.2], -60, -90], ['BFH-01', 'hearth_temp', 'Hearth wall TC', [BF[0] - 3.2, BF[1], 2], -150, 90],
  ['BF-01', 'hm_rate', 'Hot metal', [33, -4, 4.3], 60, 50], ['PCI-01', 'pci_rate', 'PCI rate', [13, -4, 16], -60, -60]];
const EAF_CALL = [['EAF-01', 'power', 'Arc power', [EAF[0] - 10.5, EAF[1], 8], -150, -40], ['EAF-01', 'electrode_current', 'Electrode current dev.', [EAF[0], EAF[1], 14], 30, -90], ['EAF-01', 'kwh_per_t', 'Energy per tonne', [EAF[0] + 3.8, EAF[1], 5], 90, -20],
  ['LF-01', 'temp', 'LF steel temp', [LFC[0], LFC[1], 6], 80, -60], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR', [LADLE[0], LADLE[1] - 2, 3], 40, 70], ['FES-01', 'dp', 'Bag house ΔP', [-45.5, -23, 16.5], -90, -90],
  ['SCAM-01', 'hms_share', 'Heavy melt in bucket', [BUCKET[0], BUCKET[1], 3.2], -150, 20]];
const zMid = i => (ZX[i][0] + ZX[i][1]) / 2;
const PEL_CALL = [['BD-01', 'feed', 'Green mix feed', [-36, 58.5, 9.5], -60, -90], ['BD-01', 'moisture', 'Green ball moisture', DISC, -150, 30], ['IND-01', 'grate_speed', 'Grate speed', [GX0 + 1, GY - 2.4, 3.5], -120, 70],
  ['IND-01', 'ph_temp', 'Preheat hood', [zMid(2), GY, 8], 40, -110], ['IND-02', 'firing_temp', 'Firing hood', [zMid(3), GY, 8.6], -30, -140], ['IND-02', 'c1_temp', 'Cooling zone 1 air', [zMid(5), GY, 7.2], -60, -60],
  ['IND-02', 'ccs', 'Fired pellet CCS', [21, 57, 4.5], 60, -40]];
const CALLS = {
  'iron-twin-3d': {
    all: [['DRT-01', 'z7', 'DRI kiln · zone 7', kAt(0.73), -40, -78], ['WHB-01', 'power', 'Waste heat power', [11, 28, 20], -60, -60], ['BFT-01', 'top_temp', 'BF top gas', [BF[0], BF[1], 31], 70, 10], ['BF-01', 'hm_rate', 'Hot metal', [BF[0] + 3.3, BF[1], 2], 40, 30],
      ['EAF-01', 'power', 'EAF power', [EAF[0], EAF[1], 8.1], -160, -66], ['LIR-01', 'shell_max', 'Ladle shell IR', [LADLE[0], LADLE[1], 4.2], 30, 36]],
    dri: DRI_CALL, bf: BF_CALL, eaf: EAF_CALL,
  },
  'twin-pellet-dri': {
    all: [['IND-02', 'firing_temp', 'Firing hood', [zMid(3), GY, 8.6], 40, -80], ['BD-01', 'feed', 'Green mix feed', [-36, 58.5, 9.5], -100, -60], ['DRT-01', 'z7', 'DRI kiln · zone 7', kAt(0.73), -60, 60], ['WHB-01', 'power', 'Waste heat power', [11, 28, 20], 60, 40], ['IND-02', 'ccs', 'Fired pellet CCS', [21, 57, 4.5], 60, -40]],
    pellet: PEL_CALL, grate: PEL_CALL.filter(x => x[0].startsWith('IND')), dri: DRI_CALL,
  },
  'twin-coke-oven': {
    all: [['COB-01', 'flue_temp', 'Heating flue temp', [0, -6, 8], -150, -60], ['COB-01', 'cm_press', 'Collecting main', [10, 4.6, 13.3], 40, -90], ['PM-01', 'push_force', 'Pushing force', [-14, PSY, 9.8], -120, 50], ['QT-01', 'coke_moist', 'Coke moisture', [QTX, CSY, 10], 70, 20], ['BPP-01', 'cog_flow', 'COG make', [66, -14, 12], 60, 40]],
    battery: [['COB-01', 'flue_temp', 'Heating flue temp', [-8, -6, 8], -140, -80], ['COB-01', 'coking_time', 'Coking time', [4, -6, 6], 60, -110], ['COB-01', 'cm_press', 'Collecting main', [10, 4.6, 13.3], 80, -70], ['COB-01', 'ug_gas', 'Underfiring gas', [-30, 7, 1], 110, -170],
      ['PM-01', 'push_force', 'Pushing force', [-14, PSY, 9.8], -140, 60], ['PM-01', 'ram_current', 'Ram current', [-14, PSY, 5], 60, 80]],
    quench: [['QT-01', 'coke_moist', 'Coke moisture', [QTX, CSY, 22], 60, -60], ['QT-01', 'quench_water', 'Quench water / push', [QTX, CSY, 10], 80, 30], ['QT-01', 'wharf_temp', 'Coke on the wharf', [51, 15, 2.4], -120, 60], ['COB-01', 'pushes', 'Pushes today', [20, 6.2, 8], -140, -80]],
    bpp: [['BPP-01', 'cog_flow', 'COG make', [66, -14, 21.5], 50, -40], ['BPP-01', 'pc_out', 'Primary cooler outlet', [48, -14, 15.5], -150, -60], ['BPP-01', 'cog_cv', 'COG calorific value', [57, -9, 4], -60, 80], ['BPP-01', 'holder', 'Gas holder level', [66, -14, 10], 90, 40]],
  },
  'twin-blast-furnace': {
    all: [['BF-01', 'hm_rate', 'Hot metal', [33, -4, 4.3], 60, 50], ['BF-01', 'hb_temp', 'Hot blast', [BF[0], BF[1] + 6.2, 8.6], 100, -40], ['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 33], 110, 10], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.2], -120, -50], ['BFH-01', 'hearth_temp', 'Hearth wall TC', [BF[0] - 3.2, BF[1], 2], -150, 60]],
    furnace: BF_CALL,
    stoves: [['STV-01', 'dome_temp', 'Stove 1 dome', [8, -21, 26.2], -140, -40], ['STV-02', 'dome_temp', 'Stove 2 dome', [14.5, -21, 26.2], -40, -100], ['STV-03', 'dome_temp', 'Stove 3 dome', [21, -21, 26.2], 70, -60],
      ['STV-02', 'waste_gas_temp', 'Stove 2 waste gas', [14.5, -23.9, 2], -60, 70], ['BF-01', 'hb_flow', 'Hot blast flow', [20, -17.2, 11.5], 80, 40], ['BF-01', 'hb_press', 'Hot blast pressure', [BF[0], -12.4, 8.6], 120, -20]],
    top: [['BFT-01', 'top_temp', 'Top gas', [BF[0], BF[1], 35], -150, -40], ['BFT-01', 'top_press', 'Top pressure', [BF[0], BF[1], 30], -160, 20], ['BFT-01', 'co', 'Top gas CO', [34, -15, 30], 60, -60], ['BFT-01', 'co2', 'Top gas CO₂', [38, -20, 18], 80, 20], ['BFT-01', 'stockline', 'Stockline (radar)', [BF[0], BF[1], 27], -170, 70]],
  },
  'twin-eaf': {
    all: [['EAF-01', 'power', 'Arc power', [EAF[0] - 10.5, EAF[1], 8], -40, -120], ['EAF-01', 'kwh_per_t', 'Energy per tonne', [EAF[0] + 3.8, EAF[1], 5], 90, -40], ['LF-01', 'temp', 'LF steel temp', [LFC[0], LFC[1], 6], 80, -60], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR', [LADLE[0], LADLE[1] - 2, 3], 40, 70], ['FES-01', 'dp', 'Bag house ΔP', [-49, -24, 11], -80, 100]],
    eaf: EAF_CALL.slice(0, 3).concat([['EAF-01', 'tap_to_tap', 'Tap-to-tap', [EAF[0] - 4, EAF[1] - 4, 2.2], -140, 70], ['SCAM-01', 'hms_share', 'Heavy melt in bucket', [BUCKET[0], BUCKET[1], 3.2], -150, 20]]),
    ladles: [['LF-01', 'temp', 'LF steel temp', [LFC[0], LFC[1], 6], 80, -60], ['LF-01', 'power', 'LF power', [LFC[0] + 5, LFC[1], 5], 80, 30], ['LIR-01', 'shell_max', 'Ladle L-07 shell IR', [LADLE[0], LADLE[1] - 2, 3], -60, 80], ['LIR-01', 'heats', 'Heats on the lining', [LADLE[0], LADLE[1], 4.2], -150, -40]],
    fume: [['FES-01', 'dp', 'Bag house ΔP', [-49, -24, 11], 60, -60], ['FES-01', 'stack_dust', 'Stack dust', [-49, -13, 28], 50, -20], ['FES-01', 'fan_power', 'ID fan power', [-49, -16.5, 3], -150, 40]],
  },
};

/* ---------------- live values that colour the twin ---------------- */
function liveValues(m) {
  const rd = (a, t, d) => { const v = m.read(a, t).v; return v == null ? d : v; };
  return {
    kz: ['z1', 'z3', 'z5', 'z7', 'z9'].map((t, i) => rd('DRT-01', t, [820, 930, 1010, 1040, 1030][i])), kRpm: rd('DRK-01', 'speed', 0.52), cRpm: rd('RC-01', 'speed', 1.6), dri: rd('RC-01', 'product_temp', 95), whbIn: rd('WHB-01', 'gas_in_temp', 930),
    top: rd('BFT-01', 'top_temp', 145), hbT: rd('BF-01', 'hb_temp', 1150), hm: rd('BFH-01', 'hm_temp', 1490), dome: STOVES.map(s => rd(s[2], 'dome_temp', 1300)), wg: STOVES.map(s => rd(s[2], 'waste_gas_temp', 290)),
    bath: 1600, lf: rd('LF-01', 'temp', 1595), shell: rd('LIR-01', 'shell_max', 290),
    ind: { udd: rd('IND-01', 'udd_temp', 330), ddd: rd('IND-01', 'ddd_temp', 410), ph: rd('IND-01', 'ph_temp', 1040), fire: rd('IND-02', 'firing_temp', 1320), af: rd('IND-02', 'af_temp', 1190), c1: rd('IND-02', 'c1_temp', 980), c2: 420 },
    grate: rd('IND-01', 'grate_speed', 3.6), discRpm: rd('BD-01', 'speed', 7.2),
    coke: { flue: rd('COB-01', 'flue_temp', 1250), ct: rd('COB-01', 'coking_time', 19.5) },
  };
}

/* ---------------- the view ---------------- */
const W = 1280, VY = 44, VH = 722, VX = 12;
const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function TwinView({ c, id }) {
  const B = BOARDS[id]; const VIEWS = B.views; const m = useMimic();
  const [view, setView] = useState('all');
  const [mode, setMode] = useState('process');
  const [cut, setCut] = useState(!!B.cutaway);
  const [spin, setSpin] = useState(() => !reduced());
  const [panel, setPanel] = usePersist('twinpanel', true);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState(null);
  const [, setFrame] = useState(0);
  const cam = useRef({ ...VIEWS.all, dist: VIEWS.all.dist * 1.25, yaw: VIEWS.all.yaw - 0.5 });
  const goal = useRef(VIEWS.all);
  const drag = useRef(null); const lastTap = useRef({ at: 0, u: null }); const gRef = useRef(null);
  const motion = useRef(!reduced());
  const S = useMemo(() => { const F = [], L = []; B.scenes.forEach(fn => fn(F, L)); return { F, L }; }, [B]);
  const spinRef = useRef(spin); spinRef.current = spin;
  const VW = panel ? 920 : W - 2 * VX; const CX = VX + VW / 2, CY = VY + VH / 2 + 20; const FOC = panel ? 820 : 900;

  useEffect(() => {
    let raf, last = performance.now(), acc = 0;
    const loop = now => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
      const k = cam.current, g = goal.current;
      if (g) {
        const f = 1 - Math.pow(0.002, dt);
        const dy = ((g.yaw - k.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        k.yaw += dy * f; k.pitch = lerp(k.pitch, g.pitch, f); k.dist = lerp(k.dist, g.dist, f); k.tgt = k.tgt.map((v, i) => lerp(v, g.tgt[i], f));
        if (Math.abs(dy) < 0.002 && Math.abs(k.dist - g.dist) < 0.05 && Math.hypot(...sub(k.tgt, g.tgt)) < 0.02) goal.current = null;
      } else if (spinRef.current && !drag.current) k.yaw += dt * 0.07;
      if (acc > 1 / 30 && (motion.current || goal.current || (spinRef.current && !drag.current))) { acc = 0; setFrame(n => n + 1); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const el = gRef.current; if (!el) return undefined;
    const onWheel = e => { e.preventDefault(); goal.current = null; const k = cam.current; k.dist = Math.max(18, Math.min(260, k.dist * Math.exp(e.deltaY * 0.0012))); setFrame(n => n + 1); };
    el.addEventListener('wheel', onWheel, { passive: false });
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => { el.removeEventListener('wheel', onWheel); document.removeEventListener('fullscreenchange', onFs); };
  }, []);
  const toggleFull = () => {
    const host = gRef.current?.ownerSVGElement?.closest('.mimic');
    if (document.fullscreenElement) document.exitFullscreen?.(); else host?.requestFullscreen?.().catch(() => {});
  };

  const V = liveValues(m);
  const t = performance.now() / 1000;
  const faces = S.F.slice(); B.dyn.forEach(fn => fn(faces, t, V, motion.current));

  const k = cam.current; const eye = [k.tgt[0] + k.dist * Math.cos(k.pitch) * Math.sin(k.yaw), k.tgt[1] - k.dist * Math.cos(k.pitch) * Math.cos(k.yaw), k.tgt[2] + k.dist * Math.sin(k.pitch)];
  const fw = norm(sub(k.tgt, eye)), rt = norm(cross(fw, [0, 0, 1])), up = cross(rt, fw);
  const P = p => { const d = sub(p, eye); const z = dot(d, fw); return [CX + FOC * dot(d, rt) / z, CY - FOC * dot(d, up) / z, z]; };

  const states = {}; const stOf = a => (a in states ? states[a] : (states[a] = m.assetState(a)));
  const blink = Math.floor(t * 2) % 2 === 0;
  const thermal = mode === 'thermal';
  const items = [];
  for (const f of faces) {
    if (f.onlyCut && !cut) continue;
    if (f.shell && cut) continue; // building walls above the dado and roofs: gone in cutaway
    const facing = dot(f.n, sub(eye, f.c)) > 0; let inner = false;
    if (cut && f.cut) { if (facing) continue; inner = true; } else if (!facing && !f.two) continue;
    const pts = f.p.map(P); if (pts.some(q => q[2] < 0.5)) continue;
    /* key light from the south-west plus a soft headlight, so every side reads */
    const nn = inner || !facing ? mul(f.n, -1) : f.n; const lam = 0.7 * Math.max(0, dot(nn, LIGHT)) + 0.35 * Math.abs(dot(nn, norm(sub(eye, f.c)))); let col;
    if (f.glow) col = rgb(f.heat && (thermal || cut) ? iron(f.heat(V) / TMAX) : f.col, 0.9 + 0.12 * Math.sin(t * 7 + f.c[0]));
    else if (inner && !f.plain) col = rgb(iron((f.heat ? f.heat(V) : 600) / TMAX), 0.55 + 0.5 * lam);
    else if (thermal && f.heat) col = rgb(iron(f.heat(V) / TMAX), 0.62 + 0.45 * lam);
    else {
      let base = thermal ? mixc(f.col, [196, 200, 206], 0.6) : f.col; const st = f.a ? stOf(f.a) : 'good';
      if (!thermal && (st === 'warn' || (st === 'bad' && blink))) base = mixc(base, TINT[st], st === 'bad' ? 0.55 : 0.45);
      if (f.a && f.a === m.sel) base = mixc(base, TINT.sel, 0.35);
      col = rgb(base, (0.5 + 0.6 * lam) * (hover && f.a === hover ? 1.12 : 1));
    }
    items.push({ d: 'M' + pts.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + 'Z', z: pts.reduce((n, q) => n + q[2], 0) / pts.length - (f.bias || 0), col, a: f.a, u: f.u });
  }
  for (const l of S.L) {
    const pts = l.pts.map(P); if (pts.some(q => q[2] < 0.5)) continue;
    const z = pts.reduce((n, q) => n + q[2], 0) / pts.length; const st = l.a ? stOf(l.a) : 'good';
    let base = thermal && !l.glow ? mixc(l.col, [196, 200, 206], 0.6) : l.col;
    if (!thermal && l.a && (st === 'warn' || (st === 'bad' && blink))) base = mixc(base, TINT[st], 0.45);
    items.push({ line: pts, w: Math.max(0.7, FOC * l.w / z), z, col: rgb(base, l.glow ? 1 : hover && l.a === hover ? 1.08 : 0.92), a: l.a, u: l.u, flow: l.flow, frame: l.frame });
  }
  B.marks.forEach(fn => fn(V, t, cut, motion.current).forEach(mk => { const q = P(mk.p); if (q[2] > 0.5) items.push({ mark: mk, q, z: q[2] - (mk.kind === 'glow' ? (cut ? 4 : 1) : mk.kind === 'steam' ? 0 : 1.5) }); }));
  items.sort((x, y) => y.z - x.z);

  const [gx0, gy0, gx1, gy1] = B.ground;
  const G = [[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1]].map(([x, y]) => P([x, y, 0]));
  const grid = []; for (let x = Math.ceil(gx0 / 10) * 10; x <= gx1; x += 10) grid.push([[x, gy0, 0], [x, gy1, 0]]); for (let y = Math.ceil(gy0 / 10) * 10; y <= gy1; y += 10) grid.push([[gx0, y, 0], [gx1, y, 0]]);
  const shadows = B.shadows.map(([x, y, rx, ry]) => Array.from({ length: 16 }, (_, j) => P([x + rx * Math.cos(j / 16 * Math.PI * 2) + 1.2, y + ry * Math.sin(j / 16 * Math.PI * 2) - 1.2, 0.02])));

  /* interaction */
  const pick = e => { const el = e.target.closest && e.target.closest('[data-a],[data-u]'); return el ? { a: el.getAttribute('data-a'), u: el.getAttribute('data-u') } : null; };
  const onDown = e => { drag.current = { x: e.clientX, y: e.clientY, moved: false, hit: pick(e) }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
  const onMove = e => {
    const d = drag.current;
    if (!d) { const h = pick(e); const a = h?.a || null; if (a !== hover) setHover(a); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true; goal.current = null; setSpin(false); const kk = cam.current; kk.yaw -= dx * 0.0065; kk.pitch = Math.max(0.06, Math.min(1.35, kk.pitch + dy * 0.0045)); d.x = e.clientX; d.y = e.clientY; setFrame(n => n + 1);
  };
  const fly = v => { if (!VIEWS[v]) return; setView(v); goal.current = VIEWS[v]; };
  const onUp = () => {
    const d = drag.current; drag.current = null; if (!d || d.moved || !d.hit) return;
    const u = d.hit.u || B.units[d.hit.a]; const now = performance.now();
    if (u && lastTap.current.u === u && now - lastTap.current.at < 350) { fly(VIEWS[u] ? u : 'all'); lastTap.current = { at: 0, u: null }; return; }
    lastTap.current = { at: now, u };
    if (d.hit.a) m.select(d.hit.a);
  };
  const zoom = f => { goal.current = null; cam.current.dist = Math.max(18, Math.min(260, cam.current.dist * f)); setFrame(n => n + 1); };

  /* callouts and unit tags */
  const inView = q => q[2] > 0.5 && q[0] > VX + 4 && q[0] < VX + VW - 4 && q[1] > VY + 70 && q[1] < VY + VH - 30;
  const callouts = ((CALLS[id] || {})[view] || []).map(([a, tg, label, at, dx, dy]) => {
    const q = P(at); if (!inView(q)) return null; const r = m.read(a, tg); const w = Math.max(112, label.length * 5.6 + 16), h = 34;
    const bx = Math.max(VX + 6, Math.min(VX + VW - w - 6, q[0] + dx - (dx < 0 ? w : 0))), by = Math.max(VY + 74, Math.min(VY + VH - h - 50, q[1] + dy - h / 2));
    const ex = q[0] < bx ? bx : q[0] > bx + w ? bx + w : q[0], ey = q[1] < by ? by : q[1] > by + h ? by + h : q[1];
    const col = r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : LINE;
    return <g key={a + tg} data-a={a} style={{ cursor: 'pointer' }}>
      <line x1={q[0]} y1={q[1]} x2={ex} y2={ey} style={{ stroke: r.st === 'good' ? 'var(--m-edge)' : col, strokeWidth: 1, opacity: 0.8 }} />
      <circle cx={q[0]} cy={q[1]} r="3" style={{ fill: r.st === 'good' ? 'var(--brand)' : col, stroke: 'var(--bg)', strokeWidth: 1.2 }} />
      <rect x={bx} y={by} width={w} height={h} rx="5" style={{ fill: r.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: r.st === 'good' ? 1 : 1.8, opacity: 0.96 }} />
      <text x={bx + 8} y={by + 13} style={T(9.3, 400, MUT)}>{label}</text>
      <text x={bx + 8} y={by + 28} key={m.tick} style={{ ...T(13, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : nf(r.v, r.unit === 'count' || Math.abs(r.v) >= 100 ? 0 : Math.abs(r.v) >= 10 ? 1 : 2)}<tspan style={T(9.5, 400, MUT)}> {r.unit}</tspan></text>
    </g>;
  }).filter(Boolean);
  const tags = view === 'all' ? Object.entries(B.tags).map(([u, [label, at]]) => { const q = P(at); if (!inView(q)) return null; const w = label.length * 6.4 + 22;
    return <g key={u} data-u={u} style={{ cursor: 'pointer' }}><rect x={q[0] - w / 2} y={q[1] - 22} width={w} height={20} rx="10" style={{ fill: 'var(--m-text)', opacity: 0.88 }} /><text x={q[0]} y={q[1] - 8} textAnchor="middle" style={T(10.5, 650, 'var(--bg)', { letterSpacing: '.03em' })}>{label}</text><line x1={q[0]} y1={q[1] - 2} x2={q[0]} y2={q[1] + 10} style={{ stroke: 'var(--m-text)', opacity: 0.6 }} /></g>; }).filter(Boolean) : [];
  const scaleR = 60 / Math.max(30, k.dist);
  const markEl = (mk, q, i) => (mk.kind === 'dot'
    ? <g key={'mk' + i} data-a={mk.a} style={{ cursor: 'pointer' }}><circle cx={q[0]} cy={q[1]} r={mk.labelIn?.includes(view) ? 5.5 : 3.6} style={{ fill: rgb(mk.col), stroke: '#fff', strokeWidth: 1.3 }} />
        {mk.labelIn?.includes(view) && <text x={q[0]} y={q[1] - 9} textAnchor="middle" style={{ ...T(9.5, 700, 'var(--m-text)'), ...NUM }}>{mk.label}</text>}</g>
    : mk.kind === 'steam' ? <circle key={'mk' + i} cx={q[0]} cy={q[1]} r={mk.r * scaleR} style={{ fill: '#f4f6f8', opacity: mk.o, pointerEvents: 'none' }} />
      : <circle key={'mk' + i} cx={q[0]} cy={q[1]} r={mk.r * scaleR} style={{ fill: 'url(#tw-arc)', pointerEvents: 'none' }} />);

  const btn = (x, y, w, label, on, click) => <Btn key={label} x={x} y={y} w={w} h={26} label={label} on={on} onClick={click} />;
  const vKeys = Object.keys(VIEWS); const vbw = 104;
  const flows = B.flows || []; let lx = VX + 22;
  const legendItems = flows.map(([l, kk]) => { const x = lx; lx += l.length * 5.4 + 44; return { l, kk, x }; });
  const noteX = lx; const legendW = noteX - VX - 12 + (B.flowNote ? B.flowNote.length * 5.3 + 10 : 0); const legendFits = legendW < VW - 200;
  return <g>
    <defs>
      <clipPath id={`tw-clip-${id}`}><rect x={VX} y={VY} width={VW} height={VH} rx="8" /></clipPath>
      <radialGradient id="tw-arc"><stop offset="0" stopColor="#fffbe6" stopOpacity="1" /><stop offset=".35" stopColor="#ffd36b" stopOpacity=".85" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient>
      <linearGradient id="tw-iron" x1="0" y1="0" x2="1" y2="0">{HOT.map(([o, cc]) => <stop key={o} offset={o} stopColor={rgb(cc)} />)}</linearGradient>
      <linearGradient id="tw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--bg)" /><stop offset="1" stopColor="var(--m-bg)" /></linearGradient>
    </defs>
    <text x={16} y={28} className="m-title">{B.title}</text>
    <rect x={VX} y={VY} width={VW} height={VH} rx="8" style={{ fill: 'url(#tw-sky)', stroke: LINE }} />
    <g ref={gRef} clipPath={`url(#tw-clip-${id})`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => hover && setHover(null)}
      style={{ cursor: drag.current?.moved ? 'grabbing' : 'grab', touchAction: 'none' }}>
      <rect x={VX} y={VY} width={VW} height={VH} style={{ fill: 'transparent' }} />
      {G.every(q => q[2] > 0.5) && <path d={'M' + G.map(q => `${q[0]} ${q[1]}`).join('L') + 'Z'} style={{ fill: 'var(--m-eq-2)', opacity: 0.55 }} />}
      {grid.map(([a, b], i) => { const p = P(a), q = P(b); return p[2] > 0.5 && q[2] > 0.5 ? <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.7, opacity: 0.6 }} /> : null; })}
      {shadows.map((s, i) => (s.every(q => q[2] > 0.5) ? <path key={i} d={'M' + s.map(q => `${q[0]} ${q[1]}`).join('L') + 'Z'} style={{ fill: '#000', opacity: 0.1 }} /> : null))}
      {items.map((it, i) => (it.mark ? markEl(it.mark, it.q, i) : it.line
        ? <g key={i} data-a={it.a || undefined} data-u={it.u || undefined}>
            <polyline points={it.line.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} style={{ fill: 'none', stroke: it.col, strokeWidth: it.w, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: it.frame ? 0.55 : 1 }} />
            {it.flow && <polyline className="m-flow" points={it.line.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} style={{ stroke: FLOW_COL[it.flow], strokeWidth: Math.max(1.2, it.w * 0.45), opacity: 0.95 }} />}
          </g>
        : <path key={i} d={it.d} data-a={it.a || undefined} data-u={it.u || undefined} style={{ fill: it.col, stroke: it.col, strokeWidth: 0.6, strokeLinejoin: 'round' }} />))}
      {tags}{callouts}
    </g>

    {/* controls */}
    {vKeys.map((v, i) => btn(VX + 12 + i * (vbw + 6), VY + 12, vbw, VIEWS[v].label, view === v, () => fly(v)))}
    {btn(VX + VW - 12 - 4 * 86 - 3 * 6, VY + 12, 86, 'Process', mode === 'process', () => setMode('process'))}
    {btn(VX + VW - 12 - 3 * 86 - 2 * 6, VY + 12, 86, 'Thermal', mode === 'thermal', () => setMode('thermal'))}
    {btn(VX + VW - 12 - 2 * 86 - 6, VY + 12, 86, 'Cutaway', cut, () => setCut(x => !x))}
    {btn(VX + VW - 12 - 86, VY + 12, 86, spin ? 'Orbit on' : 'Orbit off', spin, () => { setSpin(x => !x); goal.current = null; })}
    {btn(VX + VW - 12 - 2 * 110 - 6, VY + 44, 110, panel ? 'Hide panel ›' : '‹ Show panel', false, () => setPanel(p => !p))}
    {btn(VX + VW - 12 - 110, VY + 44, 110, full ? 'Exit full screen' : 'Full screen', full, toggleFull)}
    <text x={VX + 14} y={VY + 61} style={T(9.5, 400, MUT)}>Drag to orbit · scroll to zoom · double-click a unit to fly to it · click a part for its asset</text>
    {btn(VX + VW - 12 - 30, VY + VH - 42, 30, '+', false, () => zoom(0.82))}
    {btn(VX + VW - 12 - 66, VY + VH - 42, 30, '−', false, () => zoom(1.22))}
    {btn(VX + VW - 12 - 66 - 64, VY + VH - 42, 58, 'Reset', false, () => fly(view))}
    {(thermal || cut) ? <g>
      <rect x={VX + 12} y={VY + VH - 52} width={250} height={40} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      <text x={VX + 22} y={VY + VH - 37} style={T(9.5, 600, MUT)}>Process temperature{cut ? ' · inside in cutaway' : ''}</text>
      <rect x={VX + 22} y={VY + VH - 31} width={170} height={8} rx="2" style={{ fill: 'url(#tw-iron)' }} />
      <text x={VX + 198} y={VY + VH - 24} style={{ ...T(9, 400, MUT), ...NUM }}>0–{TMAX.toLocaleString('en-IN')} °C</text>
    </g> : flows.length > 0 && <g>
      <rect x={VX + 12} y={VY + VH - 42} width={legendFits ? legendW : noteX - VX - 12} height={28} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      {legendItems.map(({ l, kk, x }) => <g key={l}><line x1={x} y1={VY + VH - 27} x2={x + 20} y2={VY + VH - 27} style={{ stroke: FLOW_COL[kk], strokeWidth: 4, strokeLinecap: 'round' }} /><text x={x + 26} y={VY + VH - 23} style={T(9.5, 400, MUT)}>{l}</text></g>)}
      {B.flowNote && legendFits && <text x={noteX} y={VY + VH - 23} style={T(9.5, 400, MUT)}>{B.flowNote}</text>}
    </g>}

    {panel && <Side c={c} id={id} view={view} V={V} fly={fly} t={t} motion={motion.current} />}
  </g>;
}

/* ================================================================================================
   SIDE PANELS
   ================================================================================================ */
const SX = 944, SW = 324;
/* [title, text, tiles] per board and view (a view without its own entry uses 'all'). Tiles: [asset, tag, label, sub]. */
const INFO = {
  'iron-twin-3d': {
    all: ['Ironmaking to liquid steel', 'Sponge iron from the coal-based DRI kiln and hot metal from the mini blast furnace go to the 60 t EAF with scrap. Every part of the model is bound to its asset in the UNS.',
      [['BF-01', 'hm_rate', 'Hot metal', 'mini BF 450 m³'], ['DRK-01', 'feed', 'DRI kiln feed', 'ore + coal'], ['EAF-01', 'power', 'EAF power', 'MW'], ['EAF-01', 'kwh_per_t', 'EAF energy', 'target 400 kWh/t'], ['WHB-01', 'power', 'Waste heat power', 'from kiln off-gas'], ['LIR-01', 'shell_max', 'Hottest ladle shell', 'limit 380 °C']]],
  },
  'twin-pellet-dri': {
    all: ['Pellet plant and DRI kiln', 'The travelling grate fires green balls into pellets; the pellets feed the coal-based DRI kiln, which makes sponge iron for the EAF. Every part is bound to its asset in the UNS.',
      [['BD-01', 'feed', 'Green mix feed', 't/h'], ['IND-02', 'firing_temp', 'Firing hood', 'band 1,240–1,420 °C'], ['IND-02', 'ccs', 'Fired pellet CCS', 'min 220 kg/p'], ['DRK-01', 'feed', 'DRI kiln feed', 'ore + coal'], ['DRT-01', 'z7', 'Kiln zone 7', 'band 960–1,120 °C'], ['RC-01', 'product_temp', 'DRI discharge', 'limit 140 °C']]],
    pellet: ['Pellet plant · travelling grate', 'The balling disc rolls the green mix into 9–16 mm balls. On the grate they dry (UDD, DDD), preheat, fire at about 1,320 °C and cool; the recuperation duct returns hot air from cooling to drying.',
      [['BD-01', 'moisture', 'Green ball moisture', 'band 8.2–10.2 %'], ['BD-01', 'size_9_16', 'Balls 9–16 mm', 'min 75 %'], ['IND-01', 'grate_speed', 'Grate speed', 'm/min'], ['IND-01', 'bed_height', 'Bed height', 'mm'], ['IND-02', 'firing_temp', 'Firing hood', 'band 1,240–1,420 °C'], ['IND-02', 'fuel', 'Burner fuel', 'Nm³/h']]],
    dri: ['DRI kiln · coal-based sponge iron', 'Ore and coal enter at the feed end; air tubes burn the coal along the kiln, and the charge is reduced in zones 5 to 9. The rotary cooler takes the sponge iron below 140 °C; the off-gas raises steam in the WHRB.',
      [['DRK-01', 'feed', 'Ore + coal feed', 't/h'], ['DRK-01', 'outlet_temp', 'Kiln outlet gas', 'limit 1,060 °C'], ['DRT-01', 'z7', 'Zone 7 · reduction', 'band 960–1,120 °C'], ['RC-01', 'product_temp', 'DRI discharge', 'limit 140 °C'], ['WHB-01', 'steam', 'WHRB steam', 't/h at 64 bar'], ['WHB-01', 'power', 'Power from waste heat', 'MW']]],
  },
  'twin-coke-oven': {
    all: ['Coke oven battery · 48 ovens', 'Coal is charged from the top, carbonised for about 19 hours between heated walls, pushed by the pusher machine into the quench car and wet-quenched. The gas goes by the collecting main to the by-product plant.',
      [['COB-01', 'flue_temp', 'Heating flue temp', 'band 1,200–1,320 °C'], ['COB-01', 'coking_time', 'Gross coking time', 'h'], ['COB-01', 'cm_press', 'Collecting main', 'band 5–15 mmWC'], ['PM-01', 'push_force', 'Peak pushing force', 'limit 55 t'], ['QT-01', 'coke_moist', 'Coke moisture', 'limit 6 %'], ['BPP-01', 'cog_flow', 'Coke oven gas make', 'Nm³/h']]],
  },
  'twin-blast-furnace': {
    all: ['Mini blast furnace · 450 m³', 'Three stoves heat the blast to about 1,150 °C; it enters through the bustle main and 12 tuyeres with coal injection. Top gas goes down the downcomer to the dust catcher; hot metal leaves the cast house by car.',
      [['BF-01', 'hm_rate', 'Hot metal rate', 't/h'], ['BF-01', 'hb_temp', 'Hot blast temp', 'band 1,050–1,240 °C'], ['BF-01', 'hb_press', 'Hot blast pressure', 'limit 2.95 bar'], ['BFT-01', 'top_temp', 'Top gas temp', 'limit 260 °C'], ['BFH-01', 'hearth_temp', 'Hearth wall TC', 'limit 500 °C'], ['PCI-01', 'pci_rate', 'PCI rate', 'kg/thm']]],
  },
  'twin-eaf': {
    all: ['EAF 60 t · ladle furnace and fume extraction', 'Scrap buckets, sponge iron from the bunker over the roof and hot metal by car feed the EAF. Steel is tapped into the ladle, trimmed at the LF and cast; the fume goes by the 4th-hole duct to the bag house.',
      [['EAF-01', 'power', 'Arc power', 'MW'], ['EAF-01', 'kwh_per_t', 'Energy per tonne', 'target 400 kWh/t'], ['EAF-01', 'tap_to_tap', 'Tap-to-tap', 'target 50 min'], ['EAF-01', 'electrode_current', 'Electrode current dev.', 'limit 8 %'], ['LF-01', 'temp', 'LF steel temp', '°C'], ['FES-01', 'dp', 'Bag house ΔP', 'limit 200 mmWC']]],
  },
};
INFO['twin-pellet-dri'].grate = INFO['twin-pellet-dri'].pellet;
INFO['iron-twin-3d'].dri = INFO['twin-pellet-dri'].dri;
INFO['iron-twin-3d'].bf = INFO['twin-blast-furnace'].all;
INFO['iron-twin-3d'].eaf = INFO['twin-eaf'].all;

function KilnProfile({ m, V, y }) {
  return <g>
    <Panel x={SX} y={y} w={SW} h={190} title="Kiln axial temperature" sub="thermocouples · °C" />
    {['z1', 'z3', 'z5', 'z7', 'z9'].map((tg, i) => { const v = V.kz[i]; const yy = y + 32 + i * 30; const st = m.read('DRT-01', tg).st;
      return <g key={tg} onClick={() => m.select('DRT-01')} style={{ cursor: 'pointer' }}>
        <text x={SX + 12} y={yy + 9} style={T(10, 400, MUT)}>Zone {2 * i + 1}{i === 0 ? ' · feed' : i === 4 ? ' · discharge' : ''}</text>
        <rect x={SX + 110} y={yy} width={150 * Math.max(0, Math.min(1, (v - 600) / 600))} height={12} rx="2" style={{ fill: rgb(iron(v / TMAX)) }} />
        <rect x={SX + 110} y={yy} width={150} height={12} rx="2" style={{ fill: 'none', stroke: LINE }} />
        <text x={SX + SW - 12} y={yy + 10} textAnchor="end" style={{ ...T(11, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
      </g>; })}
    <text x={SX + 12} y={y + 182} style={T(9.5, 400, MUT)}>Scale 600–1,200 °C. Reduction needs 960–1,120 °C in zone 7.</text>
  </g>;
}
const HOOD_TAG = { udd: 'udd_temp', ddd: 'ddd_temp', ph: 'ph_temp', fire: 'firing_temp', af: 'af_temp', c1: 'c1_temp' };
function HoodProfile({ m, V, y }) {
  return <g>
    <Panel x={SX} y={y} w={SW} h={190} title="Induration hoods" sub="drying → cooling · °C" />
    {ZONES.map(([name, , a, key], i) => { const v = V.ind[key]; const xx = SX + 14 + i * 43; const hgt = 110 * Math.max(0.04, v / 1450); const st = HOOD_TAG[key] ? m.read(a, HOOD_TAG[key]).st : 'good';
      return <g key={name} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={xx} y={y + 150 - hgt} width={32} height={hgt} rx="3" style={{ fill: rgb(iron(v / TMAX)), stroke: st === 'good' ? 'none' : st === 'bad' ? BAD : WARN, strokeWidth: 2 }} />
        <text x={xx + 16} y={y + 144 - hgt} textAnchor="middle" style={{ ...T(9, 700, 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
        <text x={xx + 16} y={y + 166} textAnchor="middle" style={T(9.5, 600, MUT)}>{name}</text>
      </g>; })}
    <text x={SX + 12} y={y + 182} style={T(9.5, 400, MUT)}>C2 from the cooling air balance; others from hood thermocouples.</text>
  </g>;
}
function OvenGrid({ m, V, y, t, motion }) {
  const k = cokeCycle(t, motion, V); const cw = 25, chh = 22;
  return <g>
    <Panel x={SX} y={y} w={SW} h={176} title="Ovens · coking progress" sub={`${nf(V.coke.ct, 1)} h cycle`} />
    {k.prog.map((p, i) => { const xx = SX + 12 + (i % 12) * cw, yy = y + 30 + Math.floor(i / 12) * (chh + 4); const nx = i === k.next;
      return <g key={i} onClick={() => m.select('COB-01')} style={{ cursor: 'pointer' }}>
        <rect x={xx} y={yy} width={cw - 3} height={chh} rx="3" style={{ fill: rgb(iron(0.25 + 0.6 * p)), stroke: nx ? BRAND : 'none', strokeWidth: 2.2 }} />
        <text x={xx + (cw - 3) / 2} y={yy + 15} textAnchor="middle" style={{ ...T(8.5, 650, p > 0.55 ? '#2a2a2a' : '#fff'), ...NUM }}>{i + 1}</text>
      </g>; })}
    <text x={SX + 12} y={y + 150} style={T(10.5, 650)}>Next to push: oven {k.next + 1} · {nf(k.prog[k.next] * V.coke.ct, 1)} h in the oven</text>
    <text x={SX + 12} y={y + 166} style={T(9.5, 400, MUT)}>Dark: just charged · bright: ready to push</text>
  </g>;
}
const Watch = ({ y, h, text }) => <g><Panel x={SX} y={y} w={SW} h={h} title="What to watch" /><Para x={SX + 12} y={y + 38} n={56} lh={14} size={10.8} text={text} /></g>;

function Side({ c, id, view, V, fly, t, motion }) {
  const m = useMimic(); const [title, text, tiles] = INFO[id][view] || INFO[id].all;
  const read = (a, tg) => m.read(a, tg).v;
  const worst = ids => { const s = ids.map(a => m.assetState(a)); return s.includes('bad') ? 'bad' : s.includes('warn') ? 'warn' : 'good'; };
  let extra = null;
  if (id === 'iron-twin-3d' && view === 'all') {
    const units = [['dri', 'DRI kiln', ['DRK-01', 'DRT-01', 'RC-01', 'WHB-01']], ['bf', 'Blast furnace', ['BF-01', 'BFT-01', 'BFH-01', 'STV-01', 'STV-02', 'STV-03', 'PCI-01']], ['eaf', 'EAF and ladles', ['EAF-01', 'LF-01', 'LIR-01', 'FES-01', 'SCAM-01']]];
    extra = <g>
      <Panel x={SX} y={346} w={SW} h={136} title="Units in the twin" sub="state from all tags" />
      {units.map(([u, label, ids], i) => { const st = worst(ids); const y = 374 + i * 34;
        return <g key={u} onClick={() => fly(u)} style={{ cursor: 'pointer' }} role="button">
          <rect x={SX + 10} y={y} width={SW - 20} height={28} rx="5" style={{ fill: 'var(--bg)', stroke: st === 'good' ? LINE : st === 'bad' ? BAD : WARN, strokeWidth: st === 'good' ? 1 : 1.6 }} />
          <circle cx={SX + 24} cy={y + 14} r="5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD }} />
          <text x={SX + 36} y={y + 18} style={T(11, 650)}>{label}</text>
          <text x={SX + SW - 20} y={y + 18} textAnchor="end" style={T(10, 400, MUT)}>{ids.length} assets · {st === 'good' ? 'normal' : st === 'warn' ? 'near a limit' : 'alarm'} ›</text>
        </g>; })}
      <EventCard c={c} a="LIR-01" ev="s6" x={SX} y={490} w={SW} h={276} n={46} />
    </g>;
  } else if (id === 'twin-pellet-dri' || (id === 'iron-twin-3d' && view === 'dri')) {
    const hoods = id === 'twin-pellet-dri' && view !== 'dri';
    extra = <g>
      {hoods ? <HoodProfile m={m} V={V} y={346} /> : <KilnProfile m={m} V={V} y={346} />}
      {id === 'twin-pellet-dri' && view === 'all' ? <KilnProfile m={m} V={V} y={544} />
        : <Watch y={544} h={222} text={hoods
          ? `Green ball moisture ${nf(read('BD-01', 'moisture'), 1)} % and bed height ${nf(read('IND-01', 'bed_height'), 0)} mm set how the bed dries. Wet balls that reach preheat too fast spall and choke the bed; a low firing hood or a high grate speed gives weak pellets (CCS ${nf(read('IND-02', 'ccs'), 0)} kg/p now). Cutaway shows the hood temperatures inside.`
          : `Kiln speed ${nf(read('DRK-01', 'speed'), 2)} rpm and air tube flow ${nf(read('DRK-01', 'air_flow'), 0)} Nm³/h set where the coal burns. A hot spot that moves to the feed end, or zone 7 falling while the outlet gas rises, is the early sign of an accretion ring. Turn on Thermal or Cutaway to see the profile on the shell and inside the kiln.`} />}
    </g>;
  } else if (id === 'twin-coke-oven') {
    extra = <g>
      <OvenGrid m={m} V={V} y={346} t={t} motion={motion} />
      <Watch y={530} h={236} text={`The heating flue is at ${nf(read('COB-01', 'flue_temp'), 0)} °C and the collecting main at ${nf(read('COB-01', 'cm_press'), 1)} mmWC. A pushing force rising towards 55 t means a green or sticky oven: check the flue temperatures of that oven before pushing. Coke moisture over 6 % adds fuel at the BF. The gas holder is at ${nf(read('BPP-01', 'holder'), 0)} %.`} />
    </g>;
  } else if (id === 'twin-blast-furnace' || (id === 'iron-twin-3d' && view === 'bf')) {
    extra = <g>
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
      <Watch y={504} h={262} text={`Hot metal Si ${nf(read('BFH-01', 'hm_si'), 2)} % and ${nf(read('BFH-01', 'hm_temp'), 0)} °C at the cast show the thermal state of the hearth. Oxygen enrichment is ${nf(read('BF-01', 'o2_enrich'), 1)} % and the stockline ${nf(read('BFT-01', 'stockline'), 1)} m. A rising top gas temperature with a falling η CO means channelling; a hearth thermocouple above 500 °C means the lining is thinning. Cutaway shows the temperature from the hearth to the top.`} />
    </g>;
  } else if (id === 'twin-eaf' || (id === 'iron-twin-3d' && view === 'eaf')) {
    extra = <g>
      <Panel x={SX} y={346} w={SW} h={150} title="Charge of the running heat" sub="share of the iron units" />
      {[['Scrap (3 buckets)', 58, 'SCAM-01'], ['Sponge iron from the DRI kiln', 26, 'DRK-01'], ['Hot metal from the BF', 16, 'BF-01']].map(([l, v, a], i) => { const y = 376 + i * 36;
        return <g key={l} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={SX + 12} y={y + 4} style={T(10.5, 400)}>{l}</text><text x={SX + SW - 12} y={y + 4} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{v} %</text><HBar x={SX + 12} y={y + 10} w={SW - 24} h={7} f={v / 100} col={i === 0 ? '#9a7b63' : i === 1 ? FLOW_COL.dri : '#f08a3c'} /></g>; })}
      <text x={SX + 12} y={486} style={T(9.5, 400, MUT)}>Heavy melting scrap in the bucket: {nf(read('SCAM-01', 'hms_share'), 0)} % (min 35 %)</text>
      {view === 'ladles' ? <EventCard c={c} a="LIR-01" ev="s6" x={SX} y={504} w={SW} h={262} n={46} /> : <EventCard c={c} a="SCAM-01" ev="s7" x={SX} y={504} w={SW} h={262} n={46} />}
    </g>;
  }
  return <g>
    <Panel x={SX} y={44} w={SW} h={92} title={title} />
    <Para x={SX + 12} y={80} text={text} n={58} lh={13} size={10.2} fill="var(--m-text)" max={4} />
    {tiles.map(([a, tg, label, sub], i) => <LiveTile key={a + tg} a={a} t={tg} x={SX + (i % 2) * 166} y={144 + Math.floor(i / 2) * 66} w={158} h={58} label={label} sub={sub} />)}
    {extra}
  </g>;
}

const board = id => function SteelTwin({ c }) {
  return <Mimic c={c} w={W} h={780} note={BOARDS[id].note}><TwinView c={c} id={id} /></Mimic>;
};
export default Object.fromEntries(Object.keys(BOARDS).map(id => [id, board(id)]));
