/* Smart Copper · Cellhouse thermal map: short monitoring of every anode–cathode pair in banks 13 and 14 from a fixed thermal camera.
   Live: open shorts, rising pairs and the evidence of shorts that went back to normal; a heat grid per bank; the pair detail with
   before and after thermal pictures and the temperature trend; the camera's live view with every short boxed.
   Analytics: copper lost to shorts in ₹, shorts per hour, caught early, mean to peak and peak to mean, by bank and by cell.
   Thermal pictures are drawn in the browser from the same temperatures (demo data). */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BANKS, CELLS, MEASURED, PAIRS, LIM, ECON, RS_PER_H, MIN, H, DAY, model, stats, pairKey } from '../shared/vision/copper-shorts.js';

/* ---------------- formatting ---------------- */
const IST = 5.5 * H;
const two = n => String(n).padStart(2, '0');
const hm = t => { const d = new Date(t + IST); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
const hms = t => { const d = new Date(t + IST); return `${hm(t)}:${two(d.getUTCSeconds())}`; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dmy = t => { const d = new Date(t + IST); return `${two(d.getUTCDate())}-${MON[d.getUTCMonth()]}-${d.getUTCFullYear()}`; };
const dayTag = (t, now) => (Math.floor((t + IST) / DAY) === Math.floor((now + IST) / DAY) ? 'today' : Math.floor((t + IST) / DAY) === Math.floor((now + IST) / DAY) - 1 ? 'yesterday' : dmy(t).slice(0, 6));
const dur = ms => { const m = Math.max(0, Math.round(ms / MIN)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const degC = v => (v >= LIM.cap ? `${LIM.cap}+` : v.toFixed(1));
const rs = v => '₹' + Math.round(v).toLocaleString('en-IN');
const level = v => (v == null ? 'none' : v >= LIM.critical ? 'crit' : v >= LIM.short ? 'short' : v >= LIM.elevated ? 'elev' : 'norm');
const LV = { norm: { c: 'var(--cm-norm)', l: 'Normal', s: `below ${LIM.elevated} °C` }, elev: { c: '#f2b84b', l: 'Elevated', s: `${LIM.elevated}–${LIM.short} °C` }, short: { c: '#d0312d', l: 'Short', s: `${LIM.short}–${LIM.critical} °C` }, crit: { c: '#4a0f12', l: 'Critical short', s: `${LIM.critical} °C and over` } };
const hash = n => { let x = (n | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

const CSS = `
.cm, .cm-modal { --cm-norm: #e6edf5; --cm-navy: #0b3a6e; }
.cm { display: grid; gap: 14px; font-size: 13px; }
:root[data-theme="dark"] .cm, :root[data-theme="dark"] .cm-modal { --cm-norm: #22304d; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .cm, :root:not([data-theme="light"]) .cm-modal { --cm-norm: #22304d; } }
.cm-modal { font-size: 13px; }
.cm-head { background: var(--cm-navy); color: #fff; border-radius: 12px; padding: 14px 18px 14px; border-bottom: 3px solid #f0a020; display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; }
.cm-head .crumb { font-size: 11.5px; opacity: .8; } .cm-head h2 { margin: 2px 0 2px; font-size: 20px; } .cm-head .sub { font-size: 12.5px; opacity: .85; }
.cm-head .cm-htabs { display: flex; gap: 6px; margin-top: 10px; } .cm-head .grow { flex: 1; }
.cm-tb { border: 1px solid rgba(255,255,255,.45); background: transparent; color: #fff; border-radius: 7px; padding: 5px 13px; font: inherit; font-weight: 600; cursor: pointer; }
.cm-tb.on { background: #fff; color: var(--cm-navy); border-color: #fff; }
.cm-pill { display: inline-flex; align-items: center; gap: 6px; background: #fff; color: #1b6b35; border-radius: 999px; padding: 3px 11px; font-size: 11.5px; font-weight: 600; }
.cm-pill i { width: 7px; height: 7px; border-radius: 50%; background: #2f9e5b; }
.cm-pill.n { color: var(--cm-navy); } .cm-pill.n i { background: var(--cm-navy); }
.cm-asm { position: relative; } .cm-asm summary { list-style: none; cursor: pointer; } .cm-asm summary::-webkit-details-marker { display: none; }
.cm-asm .box { position: absolute; right: 0; top: 34px; z-index: 30; width: 340px; background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; box-shadow: 0 10px 30px rgba(0,0,0,.2); font-size: 12.5px; }
.cm-asm .box div { display: flex; justify-content: space-between; gap: 10px; padding: 4px 0; border-bottom: 1px solid var(--line); } .cm-asm .box div:last-child { border: 0; }
.cm-card { background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; min-width: 0; }
.cm-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.cm-kpi { background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; text-align: left; font: inherit; color: inherit; cursor: pointer; }
.cm-kpi.on { border: 2px solid var(--cm-navy); padding: 11px 13px; box-shadow: inset 0 -3px 0 var(--cm-navy); }
.cm-kpi .l { color: var(--text-2); font-size: 12px; } .cm-kpi .v { font-size: 26px; font-weight: 700; margin: 4px 0 2px; font-variant-numeric: tabular-nums; } .cm-kpi .s { font-size: 11.5px; color: var(--muted); }
.cm-bar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-bottom: 12px; } .cm-bar .grow { flex: 1; }
.cm-seg { display: inline-flex; border: 1px solid var(--line-2); border-radius: 8px; overflow: hidden; }
.cm-seg button { border: 0; background: var(--bg); padding: 7px 14px; font: inherit; font-weight: 500; color: var(--text-2); cursor: pointer; border-right: 1px solid var(--line-2); }
.cm-seg button:last-child { border-right: 0; } .cm-seg button b { margin-left: 6px; font-size: 14px; } .cm-seg button.on { background: var(--cm-navy); color: #fff; }
.cm-sel { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; } .cm-sel select { border: 1px solid var(--line-2); border-radius: 7px; padding: 5px 8px; background: var(--bg); color: var(--text); font: inherit; }
.cm-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; } .cm-tw { border: 1px solid var(--line); border-radius: 10px; overflow-x: auto; }
.cm-tbl th { text-align: left; font-weight: 600; color: var(--text-2); background: var(--bg-2); padding: 9px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
.cm-tbl td { padding: 8px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; font-variant-numeric: tabular-nums; vertical-align: middle; }
.cm-tbl tr.r { cursor: pointer; } .cm-tbl tr.r:hover td { background: var(--bg-2); } .cm-tbl tr:last-child td { border-bottom: 0; }
.cm-tbl td.sv { padding: 0; width: 4px; } .cm-tbl td.n, .cm-tbl th.n { text-align: right; }
.cm-rep { display: inline-block; margin-top: 3px; background: #fdecc8; color: #8a5a00; border-radius: 5px; padding: 1px 7px; font-size: 11px; font-weight: 600; }
.cm-st { display: inline-flex; align-items: center; gap: 5px; border-radius: 999px; padding: 2px 9px; font-size: 11.5px; font-weight: 600; }
.cm-st i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.cm-st.short { background: #fde8e7; color: #c42b27; } .cm-st.crit { background: #f6dede; color: #3d0b0d; } .cm-st.rise { background: #fdf1d8; color: #9a6400; } .cm-st.ok { background: #e3f3e8; color: #1b6b35; }
.cm-leg { display: flex; gap: 18px; flex-wrap: wrap; align-items: center; font-size: 12px; } .cm-leg span { display: inline-flex; align-items: center; gap: 7px; } .cm-leg i { width: 22px; height: 11px; border-radius: 2px; display: inline-block; }
.cm-hatch { background: repeating-linear-gradient(135deg, var(--line) 0 2px, transparent 2px 5px); }
.cm-banks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.cm-bank { border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; background: var(--bg-2); min-width: 0; }
.cm-bank h4 { margin: 0; font-size: 16px; display: inline; } .cm-bank .m { font-size: 12px; color: var(--text-2); margin: 3px 0 6px; }
.cm-grid { display: grid; gap: 1px; } .cm-grid .lab { font-size: 10.5px; color: var(--text-2); font-family: var(--mono); text-align: right; padding-right: 4px; line-height: 1; align-self: center; }
.cm-grid .px { aspect-ratio: 1.15; border-radius: 1px; cursor: pointer; min-width: 0; border: 0; padding: 0; } .cm-grid .px:hover { outline: 2px solid var(--brand); z-index: 1; }
.cm-grid .px.sel { outline: 2px solid #000; }
.cm-colh { font-size: 10px; color: var(--muted); font-family: var(--mono); text-align: center; }
.cm-modal { position: fixed; inset: 0; background: rgba(10,16,28,.55); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 22px; }
.cm-mbox { background: var(--bg); color: var(--text); border-radius: 14px; width: min(1440px, 100%); max-height: calc(100vh - 44px); overflow: auto; padding: 16px 20px 20px; box-shadow: 0 24px 70px rgba(0,0,0,.35); }
.cm-mhead { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; } .cm-mhead h3 { margin: 0; font-size: 20px; } .cm-mhead .grow { flex: 1; }
.cm-x { width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--line-2); background: var(--bg); color: var(--text); font-size: 18px; cursor: pointer; }
.cm-ev { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 12px; border-left: 4px solid #2f9e5b; background: rgba(47,158,91,.07); border-radius: 10px; padding: 12px; }
.cm-ev.open { border-left-color: #d0312d; background: rgba(208,49,45,.06); } .cm-ev.rise { border-left-color: #d99a1b; background: rgba(217,154,27,.07); }
.cm-ba { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 12px; }
.cm-ba .h { font-size: 12.5px; } .cm-ba .h b { font-size: 15px; margin-left: 6px; } .cm-ba .s { font-size: 11.5px; color: var(--muted); margin: 2px 0 8px; }
.cm-side { display: grid; gap: 10px; align-content: start; } .cm-side .cm-card { padding: 10px 14px; } .cm-side .l { font-size: 12px; color: var(--text-2); } .cm-side .v { font-size: 22px; font-weight: 700; } .cm-side .v small { font-size: 12.5px; font-weight: 500; margin-left: 4px; } .cm-side .s { font-size: 12px; color: var(--muted); }
.cm-pic { position: relative; background: #0d1117; border-radius: 6px; overflow: hidden; line-height: 0; }
.cm-pic canvas { width: 100%; height: auto; display: block; }
.cm-box { position: absolute; border: 1.5px dashed rgba(255,255,255,.85); } .cm-box.f { border: 2px solid #fff; }
.cm-box b { position: absolute; left: 50%; top: -19px; transform: translateX(-50%); background: rgba(5,8,14,.85); color: #fff; font: 600 11px/1 var(--mono); padding: 3px 5px; white-space: nowrap; border-radius: 2px; }
.cm-box.f b { background: #fff; color: #0b1220; }
.cm-chart text { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); }
.cm-a-kpis { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.cm-a2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.cm-h3 { font-size: 14px; font-weight: 700; margin: 0 0 10px; }
.cm-tabs2 { display: flex; gap: 4px; border-bottom: 1px solid var(--line); } .cm-tabs2 button { border: 0; background: none; font: inherit; font-size: 14px; padding: 9px 16px; color: var(--text-2); cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; } .cm-tabs2 button.on { color: var(--cm-navy); font-weight: 600; border-bottom-color: var(--cm-navy); }
:root[data-theme="dark"] .cm-tabs2 button.on { color: #8fb8ff; border-bottom-color: #8fb8ff; }
.cm-note { font-size: 12px; color: var(--muted); }
@media (max-width: 1100px) { .cm-banks, .cm-a2, .cm-ev { grid-template-columns: minmax(0, 1fr); } .cm-a-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 640px) { .cm-kpis, .cm-a-kpis { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .cm-ba { grid-template-columns: minmax(0, 1fr); } }
`;

/* =====================================================================================
   Thermal picture: a radiometric-looking image drawn from the pair temperatures (ironbow palette)
   ===================================================================================== */
const STOPS = [[0, [6, 4, 28]], [0.2, [52, 10, 104]], [0.38, [104, 18, 150]], [0.5, [158, 32, 152]], [0.6, [205, 58, 110]], [0.7, [238, 110, 48]], [0.82, [252, 178, 40]], [0.92, [255, 228, 100]], [1, [255, 252, 230]]];
const LUT = (() => { const a = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const v = i / 255; let k = 0; while (v > STOPS[k + 1][0]) k++; const [v0, c0] = STOPS[k], [v1, c1] = STOPS[k + 1]; const f = (v - v0) / (v1 - v0); for (let j = 0; j < 3; j++) a[i * 3 + j] = c0[j] + (c1[j] - c0[j]) * f; } return a; })();
const tv = T => Math.min(1, Math.max(0.62, 0.7 + (T - 68) / 52 * 0.3));   // temperature → palette value of a hot contact (85 °C ≈ yellow, 120 °C ≈ white)
/** Panel geometry: where pair p of a panel sits (fractions of the picture) and on which contact row its hot spot shows. */
function panelGeo(P, p) {
  const x = P.x0 + 0.03 * (P.x1 - P.x0) + ((p - 1) / (PAIRS - 1)) * 0.94 * (P.x1 - P.x0);
  const row = Math.floor(hash(p * 7919 + P.c * 31) * P.rows.length);
  const xm = (P.x0 + P.x1) / 2, half = (P.x1 - P.x0) / 2;
  const y = P.y0 + P.rows[row] * (P.y1 - P.y0) + P.curve * Math.pow((x - xm) / half, 2) * (row < P.rows.length / 2 ? 1 : -1) + P.slope * (x - xm);
  return { x, y, row };
}
function drawThermal(cv, W, Ht, panels, seed) {
  const f = new Float32Array(W * Ht).fill(0.04);
  const add = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < Ht) { const i = y * W + x; f[i] = Math.min(1, f[i] + v); } };
  const mx = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < Ht) { const i = y * W + x; if (v > f[i]) f[i] = v; } };
  for (const P of panels) {
    const X0 = Math.round(P.x0 * W), X1 = Math.round(P.x1 * W), Y0 = Math.round(P.y0 * Ht), Y1 = Math.round(P.y1 * Ht);
    const cols = PAIRS * 2;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const u = (x - X0) / (X1 - X0), w = (y - Y0) / (Y1 - Y0);
      const edge = Math.min(u, 1 - u, w * 2, (1 - w) * 2);
      let v = 0.43 + 0.05 * Math.sin(w * 9 + seed) + 0.035 * Math.sin(u * 23 + seed * 2) + 0.03 * (hash(x * 7 + y * 13 + seed) - 0.5);
      if ((u * cols) % 1 < 0.16) v += 0.05;
      if (edge < 0.03) v *= 0.55 + edge * 15;
      f[y * W + x] = v;
    }
    /* contact rows: a thin warm line across the panel, with drips of warm electrolyte below */
    P.rows.forEach((r, ri) => {
      for (let x = X0; x < X1; x++) {
        const fx = x / W; const xm = (P.x0 + P.x1) / 2, half = (P.x1 - P.x0) / 2;
        const yc = (P.y0 + r * (P.y1 - P.y0) + P.curve * Math.pow((fx - xm) / half, 2) * (ri < P.rows.length / 2 ? 1 : -1) + P.slope * (fx - xm)) * Ht;
        for (let dy = -3; dy <= 3; dy++) add(x, Math.round(yc + dy), 0.27 * Math.exp(-((dy) ** 2) / 1.6) * (0.85 + 0.15 * Math.sin(x * 0.7 + ri)));
      }
      const nd = Math.round((X1 - X0) / 14);
      for (let k = 0; k < nd; k++) {
        const fx = P.x0 + hash(seed * 131 + ri * 977 + k * 7) * (P.x1 - P.x0);
        const xm = (P.x0 + P.x1) / 2, half = (P.x1 - P.x0) / 2;
        const yc = (P.y0 + r * (P.y1 - P.y0) + P.curve * Math.pow((fx - xm) / half, 2) * (ri < P.rows.length / 2 ? 1 : -1) + P.slope * (fx - xm)) * Ht;
        const len = 4 + hash(k * 31 + ri + seed) * (Y1 - Y0) * 0.08, inten = 0.12 + 0.18 * hash(k * 17 + ri * 3 + seed);
        const xp = Math.round(fx * W);
        for (let dy = 0; dy < len; dy++) for (let dx = -1; dx <= 1; dx++) add(xp + dx, Math.round(yc + dy), inten * (1 - dy / len) * (dx === 0 ? 1 : 0.35));
      }
    });
    /* hot pairs: a bright streak down from the contact and a glow */
    for (const { p, T } of P.pairs) {
      if (T < LIM.elevated - 2) continue;
      const g = panelGeo(P, p); const xp = Math.round(g.x * W), yp = Math.round(g.y * Ht);
      const v = tv(T), len = (Y1 - Y0) * (0.07 + 0.16 * Math.min(1, (T - 68) / 50)), wd = Math.max(1.4, W / 190), dr = Math.ceil(wd * 3);
      for (let dy = -2; dy < len; dy++) for (let dx = -dr; dx <= dr; dx++) mx(xp + dx, yp + dy, v * Math.exp(-(dx * dx) / (2 * wd * wd)) * (1 - Math.max(0, dy) / len * 0.4));
      const gr = Math.max(5, Math.round(W / 70));
      for (let dy = -gr; dy <= gr; dy++) for (let dx = -gr; dx <= gr; dx++) add(xp + dx, yp + dy, 0.22 * v * Math.exp(-(dx * dx + dy * dy) / (gr * gr / 2.5)));
    }
  }
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(W, Ht);
  for (let i = 0; i < W * Ht; i++) { const k = Math.round(Math.min(1, Math.max(0, f[i])) * 255) * 3; img.data[i * 4] = LUT[k]; img.data[i * 4 + 1] = LUT[k + 1]; img.data[i * 4 + 2] = LUT[k + 2]; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
/**
 * kind 'strip' = a thumbnail of one row; 'cell' = a close view of one cell; 'bank' = the camera's live view of two cells.
 * temps(c, p) → °C now (or at the moment shown). focus = { c, p }. boxes: label every short and the focus.
 */
function ThermalPic({ kind, b, c, temps, focus, boxes = true, label }) {
  const ref = useRef(null);
  const W = kind === 'strip' ? 208 : kind === 'cell' ? 560 : 1100, Ht = kind === 'strip' ? 48 : kind === 'cell' ? 300 : 640;
  const panels = useMemo(() => {
    if (kind === 'strip') return [{ c, x0: 0.04, x1: 0.96, y0: 0.08, y1: 0.92, rows: [0.5], curve: 0, slope: 0 }];
    if (kind === 'cell') return [{ c, x0: 0.14, x1: 0.86, y0: 0.02, y1: 0.98, rows: [0.16, 0.45, 0.76], curve: 0.015, slope: -0.05 }];
    const c2 = c < MEASURED[MEASURED.length - 1] ? c + 1 : c - 1; const L = Math.min(c, c2), R = Math.max(c, c2);
    return [{ c: L, x0: 0.25, x1: 0.505, y0: 0.02, y1: 0.98, rows: [0.06, 0.17, 0.28, 0.39, 0.5, 0.61, 0.72, 0.83, 0.93], curve: 0.025, slope: 0.02 },
      { c: R, x0: 0.525, x1: 0.78, y0: 0.02, y1: 0.98, rows: [0.06, 0.17, 0.28, 0.39, 0.5, 0.61, 0.72, 0.83, 0.93], curve: 0.025, slope: -0.02 }];
  }, [kind, c]);
  const full = panels.map(P => ({ ...P, pairs: Array.from({ length: PAIRS }, (_, i) => ({ p: i + 1, T: temps(P.c, i + 1) })) }));
  const sig = full.map(P => P.pairs.map(x => Math.round(x.T)).join(',')).join('|') + kind;
  useEffect(() => { if (ref.current) drawThermal(ref.current, W, Ht, full, b * 3 + c); }, [sig]); // eslint-disable-line
  const marks = !boxes ? [] : full.flatMap(P => P.pairs.filter(x => (focus && focus.c === P.c && focus.p === x.p) || (kind === 'bank' && x.T >= LIM.short))
    .map(x => { const g = panelGeo(P, x.p); const isF = focus && focus.c === P.c && focus.p === x.p;
      const bw = kind === 'strip' ? 0.05 : kind === 'cell' ? 0.03 : 0.012, bh = kind === 'strip' ? 0.8 : kind === 'cell' ? 0.25 : 0.11;
      return { k: `${P.c}-${x.p}`, isF, left: (g.x - bw / 2) * 100, top: (kind === 'strip' ? 0.1 : g.y - 0.02) * 100, w: bw * 100, h: bh * 100, text: kind === 'strip' ? null : `P${x.p} · ${x.T >= LIM.cap ? LIM.cap + '+' : Math.round(x.T)}°` }; }));
  return <div className="cm-pic" style={kind === 'strip' ? { width: 104, borderRadius: 4 } : null} aria-label={label || `Thermal picture of bank ${b} cell ${c}`} role="img">
    <canvas ref={ref} width={W} height={Ht} />
    {marks.map(m => <div key={m.k} className={`cm-box ${m.isF ? 'f' : ''}`} style={{ left: `${m.left}%`, top: `${m.top}%`, width: `${m.w}%`, height: `${m.h}%`, ...(kind === 'strip' ? { borderStyle: 'solid', borderWidth: 1.5 } : null) }}>{m.text && <b>{m.text}</b>}</div>)}
  </div>;
}

/* =====================================================================================
   Small charts (SVG): line with bands and markers, bars, donut
   ===================================================================================== */
function useWidth() { const ref = useRef(null); const [w, setW] = useState(900); useEffect(() => { if (!ref.current) return undefined; const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width)))); ro.observe(ref.current); return () => ro.disconnect(); }, []); return [ref, w]; }
function LineChart(props) { const [ref, w] = useWidth(); return <div ref={ref}><LineSvg {...props} W={w} /></div>; }
function LineSvg({ W, pts, yMin, yMax, h = 200, bands = [], refs = [], marks = [], fmtX, unit = '', series = [], step }) {
  const L = 40, R = 60, T = 18, B = 24; const x0 = pts[0]?.t ?? 0, x1 = pts[pts.length - 1]?.t ?? 1;
  const X = t => L + ((t - x0) / (x1 - x0 || 1)) * (W - L - R), Y = v => T + (1 - (Math.min(yMax, Math.max(yMin, v)) - yMin) / (yMax - yMin)) * (h - T - B);
  const ticks = []; const n = Math.max(3, Math.min(8, Math.floor(W / 110))); for (let i = 0; i <= n; i++) ticks.push(x0 + (i / n) * (x1 - x0));
  const yt = []; const ys = step || (yMax - yMin) / 4; for (let v = yMin; v <= yMax + 1e-6; v += ys) yt.push(v);
  const all = series.length ? series : [{ key: 'v', color: 'var(--cm-navy, #0b3a6e)', name: '' }];
  return <svg className="cm-chart" viewBox={`0 0 ${W} ${h}`} width="100%" style={{ display: 'block' }} role="img" aria-label="Trend chart">
    {yt.map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 6} y={Y(v) + 3.5} textAnchor="end">{v >= LIM.cap && yMax >= LIM.cap ? `${LIM.cap}+` : Math.round(v)}{unit}</text></g>)}
    {bands.map((b, i) => <rect key={i} x={X(b.a)} y={T} width={Math.max(0, X(b.b) - X(b.a))} height={h - T - B} fill={b.fill} />)}
    {refs.map(r => <g key={r.v}><line x1={L} x2={W - R} y1={Y(r.v)} y2={Y(r.v)} stroke="var(--muted)" strokeDasharray="5 4" /><text x={L + 6} y={Y(r.v) - 4} style={{ fill: 'var(--text-2)' }}>{r.l}</text></g>)}
    {marks.map(m => <g key={m.l}><line x1={X(m.t)} x2={X(m.t)} y1={T} y2={h - B} stroke={m.c} strokeDasharray="3 3" strokeWidth="1.4" /><text x={X(m.t) + (m.right ? 6 : -6)} y={T + 10} textAnchor={m.right ? 'start' : 'end'} style={{ fill: m.c, fontWeight: 700, fontFamily: 'inherit' }}>{m.l}</text></g>)}
    {all.map(s => { const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[s.key]).toFixed(1)}`).join(''); const lp = pts[pts.length - 1];
      return <g key={s.key}><path d={d} fill="none" stroke={s.color} strokeWidth={s.w || 2} strokeLinejoin="round" />
        {s.dots && pts.map((p, i) => <circle key={i} cx={X(p.t)} cy={Y(p[s.key])} r="3" fill={s.color} />)}
        {s.end && lp && <><circle cx={X(lp.t)} cy={Y(lp[s.key])} r="3.5" fill={s.color} /><text x={X(lp.t) + 7} y={Y(lp[s.key]) + 4} style={{ fill: 'var(--text)', fontWeight: 700, fontFamily: 'inherit' }}>{s.end}</text></>}</g>; })}
    {ticks.map((t, i) => <text key={i} x={X(t)} y={h - 6} textAnchor="middle">{fmtX ? fmtX(t) : hm(t)}</text>)}
  </svg>;
}
function Bars(props) { const [ref, w] = useWidth(); return <div ref={ref}><BarSvg {...props} W={w} /></div>; }
function BarSvg({ W, data, h = 200, color = 'var(--cm-navy, #0b3a6e)', unit = '' }) {
  const L = 36, R = 10, T = 14, B = 28; const max = Math.max(1, ...data.map(d => d.v)); const bw = (W - L - R) / data.length;
  const nice = Math.ceil(max / 4) * 4 || 4;
  return <svg className="cm-chart" viewBox={`0 0 ${W} ${h}`} width="100%" role="img" aria-label="Bar chart">
    {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}><line x1={L} x2={W - R} y1={T + (1 - f) * (h - T - B)} y2={T + (1 - f) * (h - T - B)} stroke="var(--line)" /><text x={L - 6} y={T + (1 - f) * (h - T - B) + 3.5} textAnchor="end">{Math.round(f * nice)}</text></g>)}
    {data.map((d, i) => { const bh = (d.v / nice) * (h - T - B); return <g key={i}><rect x={L + i * bw + bw * 0.18} y={h - B - bh} width={bw * 0.64} height={bh} rx="2" fill={d.c || color}><title>{`${d.name}: ${d.v}${unit}`}</title></rect>
      {(bw > 34 || i % Math.ceil(34 / bw) === 0) && <text x={L + i * bw + bw / 2} y={h - 10} textAnchor="middle">{d.name}</text>}</g>; })}
  </svg>;
}
function Donut({ a, b, la, lb, ca, cb }) {
  const tot = a + b || 1, fa = a / tot; const R = 62, r = 44, C = 2 * Math.PI;
  const arc = (s, e) => { const p = t => [80 + R * Math.sin(C * t), 80 - R * Math.cos(C * t)], q = t => [80 + r * Math.sin(C * t), 80 - r * Math.cos(C * t)]; const big = e - s > 0.5 ? 1 : 0; const [x0, y0] = p(s), [x1, y1] = p(e), [x2, y2] = q(e), [x3, y3] = q(s);
    return `M${x0},${y0} A${R},${R} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${big} 0 ${x3},${y3} Z`; };
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, flexWrap: 'wrap', padding: '18px 0' }}>
    <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label={`${Math.round(fa * 100)} % caught early`}>
      <path d={arc(0, Math.min(0.9999, fa))} fill={ca} /><path d={arc(fa, 0.9999)} fill={cb} />
      <text x="80" y="82" textAnchor="middle" style={{ fontSize: 26, fontWeight: 700, fill: 'var(--text)' }}>{Math.round(fa * 100)}%</text>
      <text x="80" y="102" textAnchor="middle" style={{ fontSize: 12, fill: 'var(--text-2)' }}>caught early</text></svg>
    <table style={{ fontSize: 13.5, borderCollapse: 'collapse' }}><tbody>
      {[[la, a, ca], [lb, b, cb]].map(([l, v, c]) => <tr key={l}><td style={{ padding: '6px 14px 6px 0' }}><i style={{ display: 'inline-block', width: 11, height: 11, background: c, borderRadius: 2, marginRight: 8 }} />{l}</td><td style={{ fontWeight: 700, paddingRight: 18, textAlign: 'right' }}>{v}</td><td style={{ color: 'var(--text-2)' }}>{Math.round((v / tot) * 100)}%</td></tr>)}
    </tbody></table></div>;
}

/* =====================================================================================
   Live view: the camera's picture of two cells with every short boxed
   ===================================================================================== */
function Modal({ children, onClose, label }) {
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return createPortal(<div className="cm-modal" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}><div className="cm-mbox" onClick={e => e.stopPropagation()}>{children}</div></div>, document.body);
}
function LiveView({ M, b, c, p, onClose }) {
  const temps = (cc, pp) => M.grid[pairKey(b, cc, pp)];
  return <Modal onClose={onClose} label="Live camera view">
    <div className="cm-mhead"><div><div className="cm-note">Banks 13 &amp; 14 · the camera's view</div><h3>Live view · Bank {b} · Cell {c} · Anode–cathode pair {p}</h3></div><span className="grow" />
      <span className="cm-st ok" style={{ background: 'var(--bg-3)', color: 'var(--text-2)' }}><i />Camera picture</span><button className="cm-x" onClick={onClose} aria-label="Close">×</button></div>
    <ThermalPic kind="bank" b={b} c={c} temps={temps} focus={{ c, p }} label={`Live thermal view of bank ${b}, cells ${c} and next to it`} />
    <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 12.5, alignItems: 'center', flexWrap: 'wrap' }}><span>Live · camera picture {dmy(M.now)} {hm(M.now)} IST</span><span className="grow" style={{ flex: 1 }} />
      <span><i style={{ display: 'inline-block', width: 14, height: 10, border: '2px solid var(--text)', marginRight: 6, verticalAlign: -1 }} />the pair you opened</span>
      <span><i style={{ display: 'inline-block', width: 14, height: 10, border: '1.5px dashed var(--text)', marginRight: 6, verticalAlign: -1 }} />other shorts ({LIM.short} °C or more)</span></div>
  </Modal>;
}

/* =====================================================================================
   Pair detail: before and after pictures, the steps of the short and the trend
   ===================================================================================== */
function PairDetail({ M, it, onClose, onLive }) {
  const { b, c, p } = it; const e = it.spike ? it : null;
  const nowT = M.grid[pairKey(b, c, p)];
  const [scope, setScope] = useState('pair'); const [view, setView] = useState('graph');
  const t0 = e ? e.spike - 60 * MIN : M.now - 6 * H; const t1 = e ? Math.min(M.now, (e.normal || e.end) + 55 * MIN) : M.now;
  const isOpen = e && e.short && e.normal > M.now, isRise = e && !(e.short && e.short <= M.now), isBack = e && e.short && e.normal <= M.now;
  const series = useMemo(() => {
    const st = Math.max(MIN, Math.round((t1 - t0) / 260 / MIN) * MIN); const out = [];
    for (let t = t0; t <= t1 + 1; t += st) {
      let v; if (scope === 'pair') v = M.tempAt(b, c, p, t);
      else { const cs = scope === 'cell' ? [c] : MEASURED; let s = 0, n = 0; for (const cc of cs) for (let pp = 1; pp <= PAIRS; pp++) { s += M.tempAt(b, cc, pp, t); n++; } v = s / n; }
      out.push({ t, v, pair: M.tempAt(b, c, p, t) });
    } return out;
  }, [scope, b, c, p, t0, t1, M]);
  const hi = e ? e.hi : { v: Math.max(...series.map(x => x.pair)), at: series.reduce((a, x) => (x.pair > a.pair ? x : a), series[0]).t };
  const after = isBack ? e.normal + 5 * MIN : M.now;
  const tempsAt = t => (cc, pp) => M.tempAt(b, cc, pp, t);
  const stLv = level(nowT);
  const marks = e ? [{ t: e.spike, l: 'Spike time', c: '#c42b27' }, ...(e.short && e.short <= M.now ? [{ t: e.short, l: 'Short', c: '#c42b27', right: true }] : []), ...(isBack ? [{ t: e.normal, l: 'Back to normal', c: '#c42b27', right: true }] : [])] : [];
  const yMax = Math.max(120, Math.ceil(hi.v / 10) * 10), yMin = 40;
  return <Modal onClose={onClose} label={`Bank ${b} cell ${c} pair ${p}`}>
    <div className="cm-mhead"><h3>Bank {b} · Cell {c} · Anode–cathode pair {p}</h3><span className="grow" />
      <span style={{ fontSize: 28, fontWeight: 700 }}>{degC(nowT)}<small style={{ fontSize: 13, fontWeight: 500 }}> °C</small></span>
      <span className={`cm-st ${stLv === 'crit' ? 'crit' : stLv === 'short' ? 'short' : stLv === 'elev' ? 'rise' : 'ok'}`}><i />{LV[stLv].l}</span>
      <button className="btn sm" onClick={onLive}>See live</button><button className="cm-x" onClick={onClose} aria-label="Close">×</button></div>
    <div className={`cm-ev ${isOpen ? 'open' : isRise ? 'rise' : ''}`}>
      <div className="cm-ba">
        <div><div className="h">{e ? 'Before' : 'Highest'}<b>{degC(hi.v)} °C</b></div><div className="s">at its highest · {hm(hi.at)} {dayTag(hi.at, M.now)}</div>
          <ThermalPic kind="cell" b={b} c={c} temps={tempsAt(hi.at)} focus={{ c, p }} label={`Thermal picture at the highest, ${hm(hi.at)}`} /></div>
        <div><div className="h">{isBack ? 'After' : 'Now'}<b>{degC(M.tempAt(b, c, p, after))} °C</b></div><div className="s">{isBack ? `back to normal · ${hm(e.normal)} ${dayTag(e.normal, M.now)}` : `live · ${hm(M.now)} ${dayTag(M.now, M.now)}`}</div>
          <ThermalPic kind="cell" b={b} c={c} temps={tempsAt(after)} focus={{ c, p }} label={`Thermal picture ${isBack ? 'back to normal' : 'now'}`} /></div>
      </div>
      <div className="cm-side">
        {isBack && <div className="cm-card"><div className="l">Back to normal</div><div className="v" style={{ color: '#1f8a4c' }}>{hm(e.normal)}<small>{dayTag(e.normal, M.now)}</small></div><div className="s">short for {dur(e.normal - e.short)}</div></div>}
        {isOpen && <div className="cm-card"><div className="l">Short for</div><div className="v" style={{ color: '#c42b27' }}>{dur(M.now - e.short)}</div><div className="s">still above {LIM.short} °C · {rs(((M.now - e.short) / H) * RS_PER_H)} of copper not plated so far</div></div>}
        {isRise && <div className="cm-card"><div className="l">Rising</div><div className="v" style={{ color: '#9a6400' }}>{(LIM.short - nowT).toFixed(1)}<small>°C from a short</small></div><div className="s">check the contact and the cathode now</div></div>}
        {e && <div className="cm-card"><div className="l">Spike time</div><div className="v">{hm(e.spike)}<small>{dayTag(e.spike, M.now)}</small></div><div className="s">{e.short && e.short <= M.now ? `short at ${hm(e.short)}, ${dur(e.short - e.spike)} later` : 'not short yet'}</div></div>}
        <div className="cm-card"><div className="l">Highest</div><div className="v">{degC(hi.v)} °C</div><div className="s">at {hm(hi.at)}{e && e.peakAt <= M.now ? ` · mean to peak ${dur(e.peakAt - e.spike)}` : ''}{isBack ? ` · peak to mean ${dur(e.normal - e.peakAt)}` : ''}</div></div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: isBack ? '#1f8a4c' : isOpen ? '#c42b27' : 'var(--text-2)' }}>{isBack ? (M.grid[pairKey(b, c, p)] < LIM.short ? 'Stayed normal since.' : 'Short again now.') : isOpen ? `Open short · ${it.rep > 1 ? `short ${it.rep}× this week` : 'first short this week'}` : e ? 'Watch: rising towards a short.' : 'No short in the last 6 hours.'}</div>
      </div>
    </div>
    <div className="cm-card" style={{ marginTop: 12 }}>
      <div className="cm-bar" style={{ marginBottom: 4 }}><div><div className="cm-h3" style={{ margin: 0 }}>Temperature of {scope === 'pair' ? `anode–cathode pair ${p}` : scope === 'cell' ? `cell ${c} (mean of 55 pairs)` : `bank ${b} (mean of 385 pairs)`} · {hm(t0)} {dayTag(t0, M.now)} to {hm(t1)} {dayTag(t1, M.now)}</div>
        <div className="cm-note">{e ? `Spike ${hm(e.spike)}${e.short && e.short <= M.now ? ` · short ${hm(e.short)}` : ''} · highest ${degC(hi.v)} °C at ${hm(hi.at)}${isBack ? ` · back to normal ${hm(e.normal)}` : ''}.` : 'Last 6 hours.'}</div></div><span className="grow" />
        <div className="cm-seg">{[['pair', 'This pair'], ['cell', 'Its cell'], ['bank', 'Its bank']].map(([k, l]) => <button key={k} className={scope === k ? 'on' : ''} onClick={() => setScope(k)}>{l}</button>)}</div>
        <div className="cm-seg">{[['graph', 'Graph'], ['table', 'Table']].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div></div>
      {view === 'graph' ? <LineChart pts={series} yMin={yMin} yMax={yMax} h={220} step={20}
        bands={e && e.short && e.short <= M.now ? [{ a: e.short, b: Math.min(M.now, e.normal), fill: 'rgba(208,49,45,.09)' }] : []}
        refs={[{ v: LIM.critical, l: `${LIM.critical} critical` }, { v: LIM.short, l: `${LIM.short} short` }]} marks={marks}
        series={scope === 'pair' ? [{ key: 'v', color: 'var(--cm-navy, #0b3a6e)', end: `Pair ${Math.round(series[series.length - 1]?.v)}°` }] : [{ key: 'pair', color: 'var(--line-2)', w: 1.5 }, { key: 'v', color: 'var(--cm-navy, #0b3a6e)', end: `${scope === 'cell' ? 'Cell' : 'Bank'} ${Math.round(series[series.length - 1]?.v)}°` }]} />
        : <div className="cm-tw" style={{ maxHeight: 260, overflow: 'auto' }}><table className="cm-tbl"><thead><tr><th>Time (IST)</th><th className="n">Pair {p} °C</th>{scope !== 'pair' && <th className="n">{scope === 'cell' ? `Cell ${c}` : `Bank ${b}`} mean °C</th>}<th>State</th></tr></thead>
          <tbody>{series.filter((_, i) => i % Math.max(1, Math.round(series.length / 40)) === 0).map(x => <tr key={x.t}><td>{hm(x.t)}</td><td className="n">{degC(x.pair)}</td>{scope !== 'pair' && <td className="n">{x.v.toFixed(1)}</td>}<td>{LV[level(x.pair)].l}</td></tr>)}</tbody></table></div>}
      <div className="cm-leg" style={{ marginTop: 6 }}><span><i style={{ background: 'var(--cm-navy, #0b3a6e)', height: 3 }} />{scope === 'pair' ? `Pair ${p}` : scope === 'cell' ? `Cell ${c} mean` : `Bank ${b} mean`}</span>{scope !== 'pair' && <span><i style={{ background: 'var(--line-2)', height: 3 }} />Pair {p}</span>}<span><i style={{ background: 'rgba(208,49,45,.15)' }} />Short ({LIM.short} °C or more)</span></div>
    </div>
  </Modal>;
}

/* =====================================================================================
   Heat grid of a bank: rows = cells, columns = pairs 55 → 1 (as seen from the camera)
   ===================================================================================== */
function BankGrid({ M, b, zoom, onPick, big }) {
  const vals = MEASURED.flatMap(c => Array.from({ length: PAIRS }, (_, i) => M.grid[pairKey(b, c, i + 1)]));
  const avg = vals.reduce((s, v) => s + v, 0) / vals.length, mx = Math.max(...vals), hot = vals.filter(v => v >= LIM.short).length;
  const cols = zoom ? `34px repeat(${PAIRS}, ${zoom}px)` : `34px repeat(${PAIRS}, minmax(0, 1fr))`;
  return <div className="cm-bank">
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><h4>Bank {b}</h4><span className="cm-note">{CELLS.length} cells · {MEASURED.length} measured</span><span style={{ flex: 1 }} />{!big && <button className="btn sm" onClick={() => onPick({ full: b })}>⤢ Full screen</button>}</div>
    <div className="m">avg <b>{avg.toFixed(1)}</b> &nbsp; max <b>{mx >= LIM.cap ? `${LIM.cap}` : mx.toFixed(0)}</b> &nbsp; <b style={{ color: '#c42b27' }}>{hot} ≥{LIM.short} °C</b></div>
    <div style={{ overflowX: zoom ? 'auto' : 'visible' }}>
      <div className="cm-grid" style={{ gridTemplateColumns: cols }}>
        <span />{Array.from({ length: PAIRS }, (_, i) => PAIRS - i).map(p => <span key={p} className="cm-colh">{p === 55 || p === 1 || p % 8 === 0 ? p : ''}</span>)}
        <span /><div className="cm-hatch cm-note" style={{ gridColumn: `2 / span ${PAIRS}`, textAlign: 'center', fontSize: 10.5, padding: '2px 0', borderRadius: 2 }}>Cells {MEASURED[MEASURED.length - 1] + 1}–{CELLS[CELLS.length - 1]} · no camera yet</div>
        {[...MEASURED].reverse().map(c => <React.Fragment key={c}><span className="lab">{c}</span>
          {Array.from({ length: PAIRS }, (_, i) => PAIRS - i).map(p => { const v = M.grid[pairKey(b, c, p)]; const lv = level(v);
            return <button key={p} className="px" style={{ background: LV[lv].c }} title={`Bank ${b} · cell ${c} · pair ${p} · ${degC(v)} °C`} aria-label={`Cell ${c} pair ${p}, ${degC(v)} degrees`} onClick={() => onPick({ b, c, p })} />; })}</React.Fragment>)}
      </div>
    </div>
  </div>;
}

/* =====================================================================================
   Live page
   ===================================================================================== */
function Live({ M, open }) {
  const [tab, setTab] = useState('open'); const [bank, setBank] = useState('all'); const [cell, setCell] = useState('all'); const [sort, setSort] = useState('old'); const [all, setAll] = useState(false);
  const [zoom, setZoom] = useState(0); const [full, setFull] = useState(null);
  const src = tab === 'open' ? M.open : tab === 'rise' ? M.rising : M.back;
  const rows = src.filter(e => (bank === 'all' || e.b === +bank) && (cell === 'all' || e.c === +cell))
    .sort((x, y) => (sort === 'old' ? (x.short || x.spike) - (y.short || y.spike) : sort === 'new' ? (y.short || y.spike) - (x.short || x.spike) : (y.now ?? M.grid[pairKey(y.b, y.c, y.p)]) - (x.now ?? M.grid[pairKey(x.b, x.c, x.p)])));
  const shown = all ? rows : rows.slice(0, 5);
  useEffect(() => setAll(false), [tab, bank, cell]);
  const above100 = M.open.filter(e => e.now >= LIM.critical).length, newest = M.open.filter(e => M.now - e.short < 15 * MIN).length;
  const closest = M.rising.length ? Math.min(...M.rising.map(e => LIM.short - e.now)) : null;
  const avgOpen = M.back.length ? M.back.reduce((s, e) => s + (e.normal - e.short), 0) / M.back.length : 0;
  return <>
    <div className="cm-kpis">
      <button className={`cm-kpi ${tab === 'open' ? 'on' : ''}`} onClick={() => setTab('open')}><div className="l">Shorts open</div><div className="v" style={{ color: '#c42b27' }}>{M.open.length}</div><div className="s">{newest} new · {above100} above {LIM.critical} °C</div></button>
      <button className={`cm-kpi ${tab === 'rise' ? 'on' : ''}`} onClick={() => setTab('rise')}><div className="l">Rising</div><div className="v" style={{ color: '#b7791f' }}>{M.rising.length}</div><div className="s">{closest != null ? `closest ${closest.toFixed(1)} °C from a short` : 'none near a short'}</div></button>
      <button className={`cm-kpi ${tab === 'back' ? 'on' : ''}`} onClick={() => setTab('back')}><div className="l">Avg time a short stays open</div><div className="v">{dur(avgOpen)}</div><div className="s">{M.back.length} shorts back to normal in the last 24 h</div></button>
    </div>
    <div className="cm-card">
      <div className="cm-bar">
        <div className="cm-seg" role="tablist">{[['open', 'Shorts', M.open.length], ['rise', 'Rising', M.rising.length], ['back', 'Evidence · back to normal', M.back.length]].map(([k, l, n]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}<b>{n}</b></button>)}</div>
        <span className="grow" />
        <label className="cm-sel">Bank <select value={bank} onChange={e => setBank(e.target.value)}><option value="all">All banks</option>{BANKS.map(b => <option key={b} value={b}>Bank {b}</option>)}</select></label>
        <label className="cm-sel">Cell <select value={cell} onChange={e => setCell(e.target.value)}><option value="all">All cells</option>{MEASURED.map(c => <option key={c} value={c}>Cell {c}</option>)}</select></label>
        <label className="cm-sel">Sort <select value={sort} onChange={e => setSort(e.target.value)}><option value="old">Oldest first</option><option value="new">Newest first</option><option value="hot">Hottest first</option></select></label>
      </div>
      <div className="cm-tw"><table className="cm-tbl">
        <thead><tr><th style={{ width: 4, padding: 0 }} /><th>#</th><th>Picture</th><th>Where</th><th className="n">Now</th><th className="n">Highest</th><th className="n">Last 15 min</th><th>Spike time</th><th>Short for</th><th>Mean to peak</th><th>Peak to mean</th><th>Status</th></tr></thead>
        <tbody>{shown.map((e, i) => { const now = M.grid[pairKey(e.b, e.c, e.p)]; const d15 = M.last15(e.b, e.c, e.p); const lv = level(now);
          const done = tab === 'back'; const sf = e.short && e.short <= M.now ? (done ? e.normal - e.short : M.now - e.short) : null;
          return <tr key={e.id} className="r" onClick={() => open({ ...e })} tabIndex={0} onKeyDown={k => { if (k.key === 'Enter') open({ ...e }); }}>
            <td className="sv" style={{ background: tab === 'open' ? '#d0312d' : tab === 'rise' ? '#e0a128' : '#2f9e5b' }} />
            <td>{i + 1}</td>
            <td><ThermalPic kind="strip" b={e.b} c={e.c} temps={(cc, pp) => (done ? M.tempAt(e.b, cc, pp, e.peakAt) : M.grid[pairKey(e.b, cc, pp)])} focus={{ c: e.c, p: e.p }} /></td>
            <td>Bank <b>{e.b}</b> · Cell <b>{e.c}</b> · Anode–cathode pair <b>{e.p}</b>{e.rep >= 3 && <><br /><span className="cm-rep">Short {e.rep}× this week</span></>}</td>
            <td className="n">{degC(now)} °C</td><td className="n">{degC(e.hi.v)} °C</td>
            <td className="n" style={{ color: Math.abs(d15) < 0.8 ? 'var(--muted)' : d15 > 0 ? '#c42b27' : '#1f8a4c' }}>{Math.abs(d15) < 0.8 ? '–' : `${d15 > 0 ? '+' : '−'}${Math.abs(d15).toFixed(1)} °C`}</td>
            <td>{hm(e.spike)}</td>
            <td style={{ fontWeight: 600, color: sf != null && sf > 6 * H && !done ? '#c42b27' : undefined }}>{sf != null ? dur(sf) : '–'}</td>
            <td>{done || e.peakAt <= M.now && tab !== 'open' ? dur(e.peakAt - e.spike) : '–'}</td>
            <td>{done ? dur(e.normal - e.peakAt) : '–'}</td>
            <td>{tab === 'back' ? <span className="cm-st ok"><i />Back to normal</span> : tab === 'rise' ? <span className="cm-st rise"><i />Rising · {(LIM.short - now).toFixed(1)} °C to go</span> : <span className={`cm-st ${lv === 'crit' ? 'crit' : 'short'}`}><i />{lv === 'crit' ? 'Critical' : 'Short'}</span>}</td>
          </tr>; })}
          {!shown.length && <tr><td colSpan={12} className="cm-note" style={{ padding: 18, textAlign: 'center' }}>Nothing here for this filter.</td></tr>}</tbody></table></div>
      {rows.length > 5 && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => setAll(!all)}>{all ? 'Show 5' : `Show all ${rows.length}`}</button>}
    </div>
    <div className="cm-card">
      <div className="cm-bar"><div className="cm-leg">{['norm', 'elev', 'short', 'crit'].map(k => <span key={k}><i style={{ background: LV[k].c, border: k === 'norm' ? '1px solid var(--line-2)' : 0 }} /><b>{LV[k].l}</b> {LV[k].s}</span>)}<span><i className="cm-hatch" style={{ border: '1px solid var(--line-2)' }} /><b>No reading</b></span></div>
        <span className="grow" /><div className="cm-seg"><button onClick={() => setZoom(z => (z ? Math.max(6, z - 2) : 10))} aria-label="Zoom out">−</button><button style={{ fontFamily: 'var(--mono)', fontSize: 11.5 }} disabled>{zoom ? `${zoom}px` : 'Fit'}</button><button onClick={() => setZoom(z => Math.min(22, (z || 8) + 2))} aria-label="Zoom in">+</button><button onClick={() => setZoom(0)}>Fit</button></div></div>
      <div className="cm-banks">{BANKS.map(b => <BankGrid key={b} M={M} b={b} zoom={zoom} onPick={x => (x.full ? setFull(x.full) : open({ ...(M.open.find(e => e.b === x.b && e.c === x.c && e.p === x.p) || M.rising.find(e => e.b === x.b && e.c === x.c && e.p === x.p) || M.back.find(e => e.b === x.b && e.c === x.c && e.p === x.p) || x) }))} />)}</div>
      <div className="cm-note" style={{ marginTop: 8 }}>Click a square to open the pair. Columns are anode–cathode pairs 55 to 1 as the camera sees them; rows are cells.</div>
    </div>
    {full && <Modal onClose={() => setFull(null)} label={`Bank ${full} heat grid`}><div className="cm-mhead"><h3>Bank {full} · all measured pairs</h3><span className="grow" /><button className="cm-x" onClick={() => setFull(null)} aria-label="Close">×</button></div>
      <BankGrid M={M} b={full} zoom={0} big onPick={x => { setFull(null); open({ ...(M.open.find(e => e.b === x.b && e.c === x.c && e.p === x.p) || x) }); }} /></Modal>}
  </>;
}

/* =====================================================================================
   Analytics page: business, bank and cell views
   ===================================================================================== */
const PERIODS = [['d', 'Last 24 h', DAY], ['w', 'Last 7 days', 7 * DAY], ['m', 'Last 30 days', 30 * DAY]];
function Analytics({ M, period, setPeriod }) {
  const [tab, setTab] = useState('biz');
  const span = PERIODS.find(x => x[0] === period)[2];
  const S = useMemo(() => stats(M, span), [M, span]);
  const byBank = useMemo(() => BANKS.map(b => ({ b, ...stats(M, span, b) })), [M, span]);
  const bucket = period === 'd' ? H : period === 'w' ? 6 * H : DAY;
  const trend = useMemo(() => { const n = Math.round(span / bucket); const t0 = Math.floor(M.now / bucket) * bucket - (n - 1) * bucket; const a = Array.from({ length: n }, (_, i) => ({ t: t0 + i * bucket, v: 0, v13: 0, v14: 0 }));
    for (const e of S.shortList) { const k = Math.floor((e.short - t0) / bucket); if (k >= 0 && k < n) { a[k].v++; a[k]['v' + e.b]++; } } return a; }, [S, bucket, span, M.now]);
  const ymax = Math.max(4, Math.ceil(Math.max(...trend.map(x => x.v)) / 4) * 4);
  const fmtX = period === 'd' ? hm : t => dmy(t).slice(0, 6);
  const perCell = b => MEASURED.map(c => ({ name: `Cell ${c}`, v: S.shortList.filter(e => e.b === b && e.c === c).length }));
  const pairsTop = useMemo(() => { const m = new Map(); for (const e of S.shortList) { const k = pairKey(e.b, e.c, e.p); const r = m.get(k) || { b: e.b, c: e.c, p: e.p, n: 0, h: 0, last: 0, hi: 0 }; r.n++; r.h += (Math.min(e.normal, M.now) - e.short) / H; r.last = Math.max(r.last, e.short); r.hi = Math.max(r.hi, e.peak); m.set(k, r); } return [...m.values()].sort((a, b) => b.n - a.n || b.h - a.h).slice(0, 12); }, [S, M.now]);
  const perPair = Array.from({ length: PAIRS }, (_, i) => ({ name: String(i + 1), v: S.shortList.filter(e => e.p === i + 1).length }));
  const info = (l, v, tip) => <div className="cm-kpi" style={{ cursor: 'default' }} title={tip}><div className="l">{l} <span aria-hidden style={{ border: '1px solid var(--muted)', borderRadius: '50%', fontSize: 9.5, padding: '0 4px', marginLeft: 2 }}>i</span></div><div className="v" style={{ fontSize: 24 }}>{v}</div></div>;
  return <>
    <div className="cm-tabs2">{[['biz', 'Business'], ['bank', 'Bank'], ['cell', 'Cell']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
    <div className="cm-card" style={{ background: 'var(--bg-2)' }}><div style={{ fontSize: 12.5, marginBottom: 6 }}>Period</div><div className="cm-seg">{PERIODS.map(([k, l]) => <button key={k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{l}</button>)}</div></div>
    <div className="cm-a-kpis">
      {info('₹ lost to shorts (est.)', rs(S.rs), `Copper not plated while a pair is short: ${ECON.amps} A × ${ECON.gPerAh} g/Ah × ₹${ECON.rsPerKg}/kg ≈ ₹${Math.round(RS_PER_H)} per short-hour`)}
      {info('Shorts', S.shorts.toLocaleString('en-IN'), `Pairs that crossed ${LIM.short} °C`)}
      {info('Caught early', `${Math.round(S.earlyPct)}%`, `Pairs that rose to ${LIM.rising} °C or more and were fixed before ${LIM.short} °C`)}
      {info('Avg mean to peak', dur(S.m2p * MIN), 'From the spike to the highest temperature')}
      {info('Avg peak to mean', dur(S.p2m * MIN), 'From the highest temperature back to normal')}
      {info('Camera online', `${S.online.toFixed(S.online === 100 ? 0 : 1)}%`, 'Share of minutes with a camera picture')}
    </div>
    {tab === 'biz' && <>
      <div className="cm-a2">
        <div className="cm-card"><div className="cm-h3">Is it getting better or worse?</div><div className="cm-leg" style={{ marginBottom: 4 }}><span><i style={{ background: 'var(--cm-navy, #0b3a6e)', width: 11 }} />Shorts per {period === 'd' ? 'hour' : period === 'w' ? '6 hours' : 'day'}</span></div>
          <LineChart pts={trend} yMin={0} yMax={ymax} h={240} step={ymax / 4} fmtX={fmtX} series={[{ key: 'v', color: 'var(--cm-navy, #0b3a6e)', dots: trend.length <= 31 }]} /></div>
        <div className="cm-card"><div className="cm-h3">How far did they get?</div><Donut a={S.early} b={S.shorts} la="Caught while rising" lb="Became a short" ca="#b7700f" cb="#d0312d" /></div>
      </div>
      <div className="cm-card"><div className="cm-h3">Shorts by bank</div><div className="cm-tw"><table className="cm-tbl"><thead><tr><th>Bank</th><th className="n">Shorts</th><th className="n">Caught early</th><th className="n">Avg mean to peak</th><th className="n">Avg peak to mean</th><th className="n">Short hours</th><th className="n">₹ lost (est.)</th><th className="n">Camera online</th></tr></thead>
        <tbody>{byBank.map(x => <tr key={x.b}><td><b>Bank {x.b}</b></td><td className="n">{x.shorts}</td><td className="n">{Math.round(x.earlyPct)}%</td><td className="n">{dur(x.m2p * MIN)}</td><td className="n">{dur(x.p2m * MIN)}</td><td className="n">{x.shortHours.toFixed(0)}</td><td className="n">{rs(x.rs)}</td><td className="n">{x.online.toFixed(x.online === 100 ? 0 : 1)}%</td></tr>)}</tbody></table></div></div>
    </>}
    {tab === 'bank' && <>
      <div className="cm-card"><div className="cm-h3">Shorts per {period === 'd' ? 'hour' : period === 'w' ? '6 hours' : 'day'} by bank</div><div className="cm-leg" style={{ marginBottom: 4 }}><span><i style={{ background: '#0b3a6e' }} />Bank 13</span><span><i style={{ background: '#8aa4c2' }} />Bank 14</span></div>
        <LineChart pts={trend} yMin={0} yMax={ymax} h={230} step={ymax / 4} fmtX={fmtX} series={[{ key: 'v13', color: '#0b3a6e' }, { key: 'v14', color: '#8aa4c2' }]} /></div>
      <div className="cm-a2">{BANKS.map(b => <div key={b} className="cm-card"><div className="cm-h3">Bank {b} · shorts by cell</div><Bars data={perCell(b)} h={210} unit=" shorts" /><div className="cm-note">Cells {MEASURED[MEASURED.length - 1] + 1}–{CELLS[CELLS.length - 1]} have no camera yet.</div></div>)}</div>
    </>}
    {tab === 'cell' && <>
      <div className="cm-card"><div className="cm-h3">Pairs that short again and again · top 12</div><div className="cm-tw"><table className="cm-tbl"><thead><tr><th>Where</th><th className="n">Shorts</th><th className="n">Short hours</th><th className="n">Highest</th><th className="n">₹ lost (est.)</th><th>Last short</th><th>Likely cause</th></tr></thead>
        <tbody>{pairsTop.map(r => <tr key={`${r.b}-${r.c}-${r.p}`}><td>Bank <b>{r.b}</b> · Cell <b>{r.c}</b> · Pair <b>{r.p}</b></td><td className="n">{r.n}</td><td className="n">{r.h.toFixed(1)}</td><td className="n">{degC(r.hi)} °C</td><td className="n">{rs(r.h * RS_PER_H)}</td><td>{dmy(r.last).slice(0, 6)} {hm(r.last)}</td><td>{['Bent cathode', 'Nodule growth', 'Anode out of line', 'Dirty contact bar'][Math.floor(hash(r.b * 100 + r.c * 7 + r.p) * 4)]}</td></tr>)}</tbody></table></div></div>
      <div className="cm-card"><div className="cm-h3">Shorts by pair position · all measured cells</div><Bars data={perPair} h={200} unit=" shorts" /><div className="cm-note">Pairs near the ends of a cell short more: the cathodes there bend more at lifting.</div></div>
    </>}
    <div className="cm-note">₹ = copper not plated ({ECON.amps} A per pair, {ECON.gPerAh} g/Ah, ₹{ECON.rsPerKg.toLocaleString('en-IN')}/kg). Energy not included. Demo data.</div>
  </>;
}

/* =====================================================================================
   The board
   ===================================================================================== */
function CellhouseShorts() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  const M = model(now);
  const [page, setPage] = useState('live'); const [period, setPeriod] = useState('d');
  const [pair, setPair] = useState(null); const [live, setLive] = useState(null);
  const pd = PERIODS.find(x => x[0] === period)[2];
  return <div className="cm"><style>{CSS}</style>
    <div className="cm-head">
      <div><div className="crumb">Cellhouse › Thermal monitoring</div><h2>Cellhouse Thermal Map</h2>
        <div className="sub">{page === 'live' ? 'Short monitoring' : 'Short analytics'} · Banks {BANKS.join(' and ')} · {BANKS.length * MEASURED.length * PAIRS} anode–cathode pairs measured</div>
        <div className="cm-htabs"><button className={`cm-tb ${page === 'live' ? 'on' : ''}`} onClick={() => setPage('live')}>Live</button><button className={`cm-tb ${page === 'an' ? 'on' : ''}`} onClick={() => setPage('an')}>Analytics</button></div></div>
      <span className="grow" />
      {page === 'live' && <details className="cm-asm"><summary className="cm-tb" style={{ display: 'inline-block' }}>Assumptions ▾</summary><div className="box">
        <div><span>Short</span><b>{LIM.short} °C or more</b></div><div><span>Critical short</span><b>{LIM.critical} °C or more</b></div><div><span>Rising</span><b>{LIM.rising}–{LIM.short} °C and going up</b></div><div><span>Elevated</span><b>{LIM.elevated}–{LIM.short} °C</b></div>
        <div><span>Back to normal</span><b>below {LIM.short} °C again</b></div><div><span>Current per pair</span><b>{ECON.amps} A</b></div><div><span>Copper plated</span><b>{ECON.gPerAh} g per A·h</b></div><div><span>Copper price</span><b>₹{ECON.rsPerKg.toLocaleString('en-IN')}/kg</b></div>
        <div><span>Camera</span><b>fixed, radiometric, 1 picture/min</b></div><div><span>Scope</span><b>banks 13, 14 · cells 10–16</b></div></div></details>}
      {page === 'live' ? <span className="cm-pill"><i />Camera online · Banks {BANKS.join(' & ')} · updated {hms(M.now)} IST</span>
        : <span className="cm-pill n"><i />{dmy(M.now - pd)} {hm(M.now)} to {dmy(M.now)} {hm(M.now)} IST</span>}
    </div>
    {page === 'live' ? <Live M={M} open={setPair} /> : <><div className="cm-card" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px' }}><button className="btn sm" onClick={() => setPage('live')}>← Back to Live</button><b style={{ fontSize: 15 }}>Business · All banks · {PERIODS.find(x => x[0] === period)[1]}</b></div><Analytics M={M} period={period} setPeriod={setPeriod} /></>}
    {pair && <PairDetail M={M} it={pair} onClose={() => setPair(null)} onLive={() => setLive(pair)} />}
    {live && <LiveView M={M} b={live.b} c={live.c} p={live.p} onClose={() => setLive(null)} />}
  </div>;
}

export default { 'cellhouse-shorts': CellhouseShorts };
