/* FMCG biscuits: data for the six agent boards (give-away, bake quality, oven gas, allergen changeover, waste and rework, SKU margin).
   Deterministic demo data (hash only), consistent with the demo config: line 1 pack weight 78.4 g against a 77.8 g target (75 g declared),
   OVN-L2 burner Z2-B3 out with zone 2 at 228 °C, give-away 4.2 %, waste 2.9 %, gas 24 Nm³/t, changeover 38 min, conversion ₹13,780/t. */
import { hash } from '../engine.js';

const H = 3600e3, D = 24 * H;
const r = k => (hash('bka|' + k) % 10000) / 10000;
const nz = (k, amp) => (r(k) - 0.5) * 2 * amp;
const rd = (v, d = 2) => +v.toFixed(d);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = t => new Date(t + 5.5 * H);
const day = t => `${ist(t).getUTCDate()} ${MON[ist(t).getUTCMonth()]}`;
const monBack = (now, k) => MON[(((ist(now).getUTCMonth() - k) % 12) + 12) % 12];
const sum = a => a.reduce((s, v) => s + v, 0);
const hourOf = t => Math.floor((t + 5.5 * H) / H) * H - 5.5 * H;

/* ---------- 1. give-away ---------- */
export const GA = { declared: 75, target: 77.8, tne: 4.5, price: 92, ppm: 180, hours: 21 };
/** Line 1: mean pack weight and dough piece weight over 48 h. The new flour lot came in 14 h ago. */
export function giveawayBoard(at) {
  const now = hourOf(at), LOT = 14;
  const series = Array.from({ length: 49 }, (_, i) => { const h = 48 - i; const s = h < LOT ? Math.min(1, (LOT - h) / 6) : 0;
    return { t: now - h * H, wt: rd(77.9 + nz('w' + h, 0.18) + 0.55 * s, 2), piece: rd(8.21 + nz('p' + h, 0.02) + 0.31 * s, 2), sd: rd(0.82 + nz('s' + h, 0.06) + 0.08 * s, 2) }; });
  const lines = [{ name: 'Line 1 · 75 g', v: rd(series[48].wt - 75, 2), tgt: 2.8 }, { name: 'Line 2 · 60 g', v: 2.5, tgt: 2.2 }, { name: 'Line 3 · 100 g', v: 3.9, tgt: 3.5 }];
  const shifts = Array.from({ length: 9 }, (_, i) => { const v = Array.from({ length: 8 }, (_, j) => series[Math.max(0, i * 5 + j - 1)]?.wt ?? 78); return { name: `${['A', 'B', 'C'][i % 3]} ${i < 3 ? '-2' : i < 6 ? '-1' : '0'}`, range: [Math.min(...v), Math.max(...v)], mean: rd(sum(v) / 8, 2) }; });
  const months = Array.from({ length: 6 }, (_, i) => ({ name: monBack(now, 5 - i), v: [4.9, 4.6, 4.4, 4.5, 4.1, 4.2][i] }));
  const exG = Math.max(0, series[48].wt - GA.target), packs = GA.ppm * 60 * GA.hours, kg = exG * packs / 1000;
  return { series, lines, shifts, months, now: series[48], exG: rd(exG, 2), kgDay: rd(kg, 0), inrDay: rd(kg * GA.price / 1000, 1), yearLakh: rd(kg * GA.price * 330 / 1e5, 0), tLot: now - LOT * H, tFlag: now - 11 * H };
}

/* ---------- 2. bake quality ---------- */
export const BQ = { colour: [58, 66], moist: 2.8, z2: 245 };
export function bakeQuality(at) {
  const now = hourOf(at), TRIP = 3;
  const series = Array.from({ length: 25 }, (_, i) => { const h = 24 - i; const s = h <= TRIP ? 1 : 0;
    return { t: now - h * H, z2: rd(245 + nz('z' + h, 1.4) - 17 * s, 1), colour: rd(62 + nz('c' + h, 0.5) + 5.2 * s, 1), moist: rd(2.1 + nz('m' + h, 0.06) + 0.9 * s, 2), band: rd(9.5 + nz('b' + h, 0.04) - (h <= 1 ? 0.4 : 0), 2) }; });
  const lanes = Array.from({ length: 12 }, (_, i) => ({ name: `${i + 1}`, v: rd((i < 4 ? 69 : 64.6) + nz('ln' + i, 0.7), 1), hot: i < 4 }));
  const classes = [['Pale bake', 412], ['Broken or cracked', 286], ['Misshapen', 198], ['Oversize or undersize', 151], ['Double or touching', 117], ['Dark edge', 64], ['Docker holes missing', 52]].map(([name, v]) => ({ name, v }));
  const burners = [1, 2, 3, 4].map(b => ({ name: `Z2-B${b}`, flame: b === 3 ? 0 : 100, trips: b === 3 ? 3 : Math.round(r('bt' + b) * 1), ion: b === 3 ? 0 : rd(5.6 + nz('io' + b, 0.5), 1) }));
  return { series, lanes, classes, burners, now: series[24], held: 3.8, tTrip: now - TRIP * H, tFlag: now - (TRIP - 0.25) * H };
}

/* ---------- 3. oven gas ---------- */
export const GAS = { target: 22, bench: [22, 25], price: 52 };
export function ovenGas(at) {
  const now = hourOf(at);
  const days = Array.from({ length: 14 }, (_, i) => { const t = now - (13 - i) * D;
    return { t, name: day(t), l1: rd(23.4 + nz('g1' + i, 0.8), 1), l2: rd(24.1 + nz('g2' + i, 0.9) + (i === 13 ? 1.6 : 0), 1), l3: rd(25.6 + nz('g3' + i, 0.9), 1) }; });
  const ovens = [{ name: 'Oven 1 · glucose', v: days[13].l1, flue: 212, o2: 3.6 }, { name: 'Oven 2 · cream', v: days[13].l2, flue: 236, o2: 5.8 }, { name: 'Oven 3 · cracker', v: days[13].l3, flue: 248, o2: 6.4 }];
  const pts = Array.from({ length: 40 }, (_, i) => { const tph = 1.6 + r('tp' + i) * 1.1; return { x: rd(tph, 2), y: rd(28.5 - 2.4 * tph + nz('gy' + i, 0.9), 1) }; });
  const losses = [['Flue heat (high excess air)', 41], ['Shell and band losses', 22], ['Idle running at breaks', 18], ['Start-up and warm-up', 12], ['Product moisture removal', 7]].map(([name, v]) => ({ name, v }));
  const avg = (days[13].l1 + days[13].l2 + days[13].l3) / 3;
  return { days, ovens, pts, losses, avg: rd(avg, 1), over: rd((avg - GAS.target) * 165 * GAS.price * 30 / 1e5, 1) };
}

/* ---------- 4. allergen changeover ---------- */
export const CHG = { target: 30 };
export function changeover(at) {
  const now = hourOf(at);
  const recent = Array.from({ length: 12 }, (_, i) => { const t = now - (11 - i) * 1.4 * D - 7 * H; const allergen = i % 3 === 1;
    return { t, name: day(t), v: Math.round((allergen ? 52 : 31) + nz('ch' + i, 6)), allergen, swab: allergen ? (i === 10 ? 'Fail, re-clean' : 'Pass') : '—' }; });
  const steps = [['Stop dough feed, run out the line', 6, 5], ['Dry-clean hoppers and sheeter (no water)', 14, 9], ['Change depositor nozzles and cream hoses', 9, 6], ['Wet-clean the cream circuit (milk to milk-free)', 12, 12], ['ATP and allergen swab, wait for result', 8, 3], ['Change film, label and date code', 4, 2], ['First-off checks: weight, code, seal', 5, 3]].map(([s, now, best]) => ({ name: s, now, best }));
  const matrix = [['Glucose → Cream vanilla', 'Milk added', 'Full wet clean', 48], ['Cream vanilla → Cream choco', 'None new', 'Dry clean', 26], ['Cream choco → Glucose', 'Milk, soy removed', 'Full wet clean + swab', 58], ['Cracker → Cracker masala', 'None new', 'Dry clean', 22], ['Cracker masala → Glucose', 'Mustard removed', 'Wet clean + swab', 44]];
  return { recent, steps, matrix, avg: Math.round(sum(recent.map(x => x.v)) / recent.length), swabFails: 1, lostH: rd(sum(recent.map(x => Math.max(0, x.v - CHG.target))) / 60, 1) };
}

/* ---------- 5. waste and rework ---------- */
export const WST = { target: 2.2 };
export function waste(at) {
  const now = hourOf(at);
  const days = Array.from({ length: 14 }, (_, i) => { const t = now - (13 - i) * D;
    return { t, name: day(t), dough: rd(0.6 + nz('wd' + i, 0.12), 2), bake: rd(1.1 + nz('wb' + i, 0.18) + (i === 13 ? 0.6 : 0), 2), pack: rd(0.9 + nz('wp' + i, 0.14), 2), film: rd(0.25 + nz('wf' + i, 0.05), 2) }; });
  days.forEach(d => { d.total = rd(d.dough + d.bake + d.pack + d.film, 2); });
  const src = [['Broken biscuits at the oven exit', 0.78, 'Rework mill → dough (up to 8 %)'], ['Pale or dark rejects', 0.52, 'Animal feed'], ['Packer rejects and open packs', 0.48, 'Rework if clean, else feed'], ['Dough scrap at start-up', 0.41, 'Back to the mixer same shift'], ['Under-weight packs opened', 0.34, 'Rework'], ['Laminate film waste', 0.27, 'Scrap sale']].map(([name, v, route]) => ({ name, v, route }));
  const rework = Array.from({ length: 14 }, (_, i) => ({ t: days[i].t, name: days[i].name, v: rd(5.8 + nz('rw' + i, 0.9) + (i > 10 ? 1.4 : 0), 1) }));
  const t = days[13].total;
  return { days, src, rework, now: t, tDay: rd(t / 100 * 165, 1), lakhMonth: rd((t - WST.target) / 100 * 165 * 30 * 92 / 100, 1) };
}

/* ---------- 6. SKU margin ---------- */
/** ₹ per kg: realisation (net of trade margin), raw material (flour, sugar, fat, milk), packaging, conversion. */
export const SKUS = [
  { name: 'Glucose 75 g', real: 118, rm: 58, pack: 14, conv: 16.2, tpd: 64 },
  { name: 'Cream vanilla 60 g', real: 196, rm: 92, pack: 24, conv: 21.4, tpd: 38 },
  { name: 'Cream choco 60 g', real: 204, rm: 101, pack: 24, conv: 21.8, tpd: 22 },
  { name: 'Cracker 100 g', real: 152, rm: 66, pack: 17, conv: 18.6, tpd: 31 },
  { name: 'Cracker masala 100 g', real: 162, rm: 71, pack: 17, conv: 19.4, tpd: 10 },
];
export function skuMargin(at) {
  const now = hourOf(at);
  const skus = SKUS.map(s => ({ ...s, rm: s.rm + s.pack, c: rd(s.real - s.rm - s.pack - s.conv, 1) }));
  const months = Array.from({ length: 6 }, (_, i) => ({ name: monBack(now, 5 - i), flour: [31.2, 31.8, 32.6, 33.4, 34.1, 34.9][i], palm: [104, 108, 112, 118, 121, 126][i], sugar: [41, 41, 42, 42, 43, 43][i] }));
  const bridge = [['Last month', 46.6], ['Flour +₹0.8/kg', -0.5], ['Palm oil +₹5/kg', -0.9], ['Give-away', -0.3], ['Price on Cream SKUs', 0.6], ['This month', 45.5]].map(([name, v]) => ({ name, v }));
  const orders = [['Modern trade · Cream vanilla', 'Cream vanilla 60 g', 8.4, 182, 23.2], ['Export · Glucose 200 g', 'Glucose', 12, 108, 13.4], ['CSD canteen · Cracker', 'Cracker 100 g', 6.2, 138, 30.8]];
  const tot = sum(skus.map(s => s.tpd)); const wc = sum(skus.map(s => s.c * s.tpd)) / tot;
  return { skus, months, bridge, orders, wc: rd(wc, 1), lakhDay: rd(wc * tot * 1000 / 1e5, 1) };
}
