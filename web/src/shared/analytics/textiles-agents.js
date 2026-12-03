/* Textiles: data for the six agent boards (polymer stability, spinning breaks, texturising quality, grade change, energy per kg, margin per kg).
   Deterministic demo data (hash only), consistent with the demo config: IV 0.64 dl/g (band 0.63–0.65), POY line 1 at 3.7 breaks/t against 2.6,
   DTY-04 zone 7 at 211.6 °C with 312 packages on hold, conversion cost ₹13.9/kg, specific power 918 kWh/t, contribution ₹6/kg. */
import { hash } from '../engine.js';

const H = 3600e3, D = 24 * H;
const r = k => (hash('txa|' + k) % 10000) / 10000;
const nz = (k, amp) => (r(k) - 0.5) * 2 * amp;
const rd = (v, d = 2) => +v.toFixed(d);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = t => new Date(t + 5.5 * H);   // read with getUTC*: the clock in India
const day = t => `${ist(t).getUTCDate()} ${MON[ist(t).getUTCMonth()]}`;
/** Short name of the calendar month k months before now. */
const monBack = (now, k) => MON[(((ist(now).getUTCMonth() - k) % 12) + 12) % 12];
const istHour = t => ist(t).getUTCHours();
const sum = a => a.reduce((s, v) => s + v, 0);
/** Start of the running hour on the clock in India, so the time axes show full hours. */
const hourOf = t => Math.floor((t + 5.5 * H) / H) * H - 5.5 * H;

/** Product families, with the share of the 612 t/day made now. */
export const FAMILIES = [
  { key: 'poy', name: 'POY', tpd: 150 }, { key: 'fdy', name: 'FDY', tpd: 96 }, { key: 'dty', name: 'DTY', tpd: 260 },
  { key: 'aty', name: 'ATY', tpd: 28 }, { key: 'cot', name: 'Cotton', tpd: 38 }, { key: 'tech', name: 'Technical', tpd: 40 },
];
const TPD = sum(FAMILIES.map(f => f.tpd));
const wavg = by => sum(FAMILIES.map(f => f.tpd * by[f.key])) / TPD;

/* ---------- 1. polymer stability ---------- */
export const IV_BAND = [0.63, 0.65], COOH_LIMIT = 32, VAC_LIMIT = 2, DRIFT = { from: 38, peak: 34, to: 28, flag: 36.5, effect: 31.5 };
/** Shape of the finisher vacuum drift, 0…1, by hours ago. */
const drift = h => (h > DRIFT.from || h < DRIFT.to ? 0 : h >= DRIFT.peak ? (DRIFT.from - h) / (DRIFT.from - DRIFT.peak) : (h - DRIFT.to) / (DRIFT.peak - DRIFT.to));
const cpAt = h => { const s = drift(h), sl = drift(h + 1);   // IV follows the vacuum by about one hour
  return { iv: rd(0.6402 + nz('iv' + h, 0.0011) - 0.0074 * sl, 4), cooh: rd(27.1 + nz('co' + h, 0.45) + 3.1 * sl, 1), vac: rd(1.2 + nz('va' + h, 0.03) + 0.43 * s, 2), melt: rd(284 + nz('mt' + h, 0.22) + (h < DRIFT.flag - 1 && h > DRIFT.to ? 0.5 : 0), 1) }; };
export function polymer(at) {
  const now = hourOf(at);
  const series = Array.from({ length: 73 }, (_, i) => ({ t: now - (72 - i) * H, ...cpAt(72 - i) }));
  /* the last nine full shifts (A 06–14, B 14–22, C 22–06 IST) */
  let end = Math.floor(now / H) * H; while (![6, 14, 22].includes(istHour(end))) end -= H;
  const shifts = Array.from({ length: 9 }, (_, i) => { const s0 = end - (9 - i) * 8 * H, hh = istHour(s0);
    const v = Array.from({ length: 8 }, (_, j) => cpAt(Math.round((now - (s0 + j * H)) / H)).iv);
    return { name: `${day(s0).split(' ')[0]} ${hh === 6 ? 'A' : hh === 14 ? 'B' : 'C'}`, range: [Math.min(...v), Math.max(...v)], mean: rd(sum(v) / 8, 4) }; });
  const offgrade = [3.1, 2.4, 2.8, 1.9, 2.6, 2.2, 1.6, 2.0].map((v, i) => ({ name: day(now - (7 - i) * 3.6 * D - 5 * H), v }));
  const inBand = series.filter(d => Math.abs(d.iv - 0.64) <= 0.005).length / series.length;
  return { series, shifts, offgrade, offTotal: rd(sum(offgrade.map(o => o.v)), 1), offBest: 1.6, now: series[72], ivMin: Math.min(...series.map(d => d.iv)), vacMax: Math.max(...series.map(d => d.vac)),
    inCentre: rd(inBand * 100, 1), lead: DRIFT.flag - DRIFT.effect, tFlag: now - DRIFT.flag * H, tEffect: now - DRIFT.effect * H, tFrom: now - DRIFT.from * H, tTo: now - DRIFT.to * H };
}

/* ---------- 2. spinning breaks ---------- */
export const BREAK_LIMIT = 2.6, HOT = [9, 17];
export function spinning(at) {
  const now = hourOf(at);
  const lines = [{ name: 'POY line 1', v: 3.7 }, { name: 'POY line 2', v: 1.6 }, { name: 'FDY line 1', v: 1.9 }, { name: 'Industrial yarn 1', v: 2.2 }];
  const days = Array.from({ length: 7 }, (_, i) => day(now - (6 - i) * D));
  const wHot = [0.02, 0.03, 0.05, 0.1, 0.2, 0.28, 0.32];
  const pos = Array.from({ length: 48 }, (_, i) => { const p = i + 1, hot = p >= HOT[0] && p <= HOT[1];
    const week = hot ? 10 + Math.round(r('hw' + p) * 6) : null;
    const cells = wHot.map((w, d) => (hot ? Math.round(week * w + nz('hc' + p + d, 0.45)) : r('c' + p + '.' + d) > 0.81 ? 1 : 0));
    const age = hot ? 41 + Math.round(r('ha' + p) * 2) : 4 + Math.round(r('ag' + p) * 33);
    const pressure = Math.round(hot ? 224 + r('hp' + p) * 5 : 168 + (age / 45) * 44 + nz('pp' + p, 4));
    return { p, name: `Pos ${p}`, hot, cells, breaks: sum(cells), age, pressure }; });
  const total = sum(pos.map(x => x.breaks)), hotSum = sum(pos.filter(x => x.hot).map(x => x.breaks));
  const top = [...pos].sort((a, b) => b.breaks - a.breaks || a.p - b.p).slice(0, 10).map(x => ({ name: `Pos ${x.p}`, v: x.breaks, hot: x.hot }));
  const ramp = (h, a, b, start) => (h >= start ? a : a + (b - a) * Math.pow((start - h) / start, 1.2));
  const doff = Array.from({ length: 29 }, (_, i) => { const h = (28 - i) * 6; return { t: now - h * H, l1: rd(ramp(h, 95.8, 90.4, 60) + nz('d1' + i, 0.25), 1), l2: rd(ramp(h, 95.7, 94.4, 120) + nz('d2' + i, 0.2), 1) }; });
  const downgrade = [['Short package after a break', 412], ['Broken filaments and fluff', 236], ['Overthrown ends', 96], ['Oil and dirt stain', 71], ['Ribbon and pattern', 52], ['Tail end missing', 33]].map(([name, v]) => ({ name, v }));
  return { lines, days, pos, top, doff, downgrade, total, hotShare: Math.round((hotSum / total) * 100), oldPacks: pos.filter(x => x.age > 40).length, fullDoff: 90.4, lossLakh: 2.9, quench: 0.39 };
}

/* ---------- 3. texturising quality ---------- */
export const HEATER = { set: 205, tol: 3, limit: 208 }, T2_LIMIT = 40;
export function texturising(at) {
  const now = hourOf(at);
  /* best: the best machine on the same merge and denier; for a machine alone on its merge, its own best week */
  const machines = [
    { name: 'DTY-01', merge: 'M-1508', a: 97.4, best: 97.4, bf: 0.21, cv: 2.1 }, { name: 'DTY-02', merge: 'M-1508', a: 96.8, best: 97.4, bf: 0.26, cv: 2.4 },
    { name: 'DTY-03', merge: 'M-0752', a: 96.5, best: 97.0, bf: 0.24, cv: 2.3 }, { name: 'DTY-04', merge: 'M-1508', a: 94.3, best: 97.4, bf: 0.58, cv: 4.6, bad: true },
    { name: 'DTY-05', merge: 'M-3009', a: 96.1, best: 96.9, bf: 0.31, cv: 2.8 }, { name: 'ATY-01', merge: 'M-A301', a: 93.9, best: 96.0, bf: 0.44, cv: 3.9 }];
  const zones = Array.from({ length: 12 }, (_, i) => ({ name: `Z${i + 1}`, v: i === 6 ? 6.6 : rd(nz('zn' + i, 0.4), 1) }));
  const t2 = Array.from({ length: 25 }, (_, i) => { const h = 24 - i, k = h >= 20 ? 0 : Math.min(1, (20 - h) / 6);
    return { t: now - h * H, d4: rd(33 + 5.9 * k + nz('t4' + i, 0.35), 1), d1: rd(33.1 + nz('t1' + i, 0.35), 1) }; });
  const hold = [['P-26118-041', '145–150', 24, '104.1 %', 'On hold'], ['P-26118-042', '151–156', 24, '103.8 %', 'On hold'], ['P-26118-043', '157–162', 24, '103.6 %', 'On hold'], ['P-26118-044', '163–168', 24, '103.9 %', 'On hold'], ['Doff trolleys', '145–168', 216, 'Test due', 'Not packed']];
  const hall = machines.filter(m => m.name.startsWith('DTY'));
  return { machines, zones, t2, hold, held: sum(hold.map(h => h[2])), heldT: 1.56, aHall: rd(sum(hall.map(m => m.a)) / hall.length, 1), bestBf: 0.21, bestCv: 2.1, zone7: 211.6 };
}

/* ---------- 4. grade change ---------- */
export function gradeChange(now) {
  const pairs = [['POY 250/48 → 125/36', 1.42, 0.96, 52, 38], ['FDY 75/36 → 150/48', 0.88, 0.62, 44, 34], ['DTY 150/48 → 75/36', 0.34, 0.22, 38, 26], ['DTY SD → black', 0.61, 0.40, 71, 48], ['DTY black → SD', 1.12, 0.74, 96, 68], ['IY 1000 D → 1500 D', 0.72, 0.55, 58, 46]]
    .map(([name, last, best, min, bestMin]) => ({ name, last, best, min, bestMin }));
  const months = Array.from({ length: 12 }, (_, i) => ({ name: monBack(now, 11 - i), v: rd(21.4 - i * 0.62 + nz('gm' + i, 0.9), 1), n: 13 + Math.round(r('gn' + i) * 3) }));
  const recipes = [['POY', 38], ['FDY', 31], ['DTY', 62], ['ATY', 14], ['Cotton', 18], ['Technical', 23]].map(([name, v]) => ({ name, v }));
  const seq = [2, 0, 3, 1, 4, 2, 5, 1, 2, 0];   // pair of each of the last ten changes, oldest first
  const recent = seq.map((pi, i) => { const p = pairs[pi], last = i === seq.length - 1;
    return { name: day(now - (9 - i) * 2.1 * D - 9 * H), pair: p.name, v: last ? p.last : rd(p.best * (1.08 + r('gc' + i) * 0.5), 2), best: p.best }; });
  const steps = [['Ramp the melt pump to the 150 denier rate', 0], ['Set godets: GR1 88 °C, GR2 130 °C', 4], ['Load the winder recipe and ribbon table', 9], ['Change the tube colour to merge M-1504', 14], ['String up 8 positions at a time', 18], ['Hold the first doff for the lab check', 34]];
  return { pairs, months, recipes, recent, steps, last: pairs[0], next: { pair: 'FDY 75/36 → 150/48', line: 'FDY line 1', best: pairs[1], when: 'tomorrow 06:00', bestOn: day(now - 47 * D) },
    recipeTotal: sum(recipes.map(x => x.v)), monthChanges: months[11].n, monthWaste: months[11].v };
}

/* ---------- 5. energy per kg ---------- */
export const UTILS = [['mach', 'Spinning and machines'], ['air', 'Quench air and HVAC'], ['chl', 'Chillers'], ['ca', 'Compressed air'], ['htm', 'HTM heaters']];
const KWH = { poy: [0.17, 0.08, 0.06, 0.05, 0.06], fdy: [0.36, 0.10, 0.08, 0.09, 0.07], dty: [0.527, 0.10, 0.08, 0.10, 0.06], aty: [0.50, 0.10, 0.08, 0.64, 0.06], cot: [2.15, 0.62, 0.21, 0.12, 0], tech: [0.66, 0.14, 0.12, 0.13, 0.20] };
const KWH_BEST = { poy: 0.41, fdy: 0.68, dty: 0.82, aty: 1.26, cot: 3.04, tech: 1.22 };
const FUEL = { poy: 26, fdy: 28, dty: 30, aty: 30, cot: 4, tech: 78 };   // Sm³ of gas per tonne
export function energy(now) {
  const products = FAMILIES.map(f => { const u = KWH[f.key]; return { name: f.name, kwh: rd(sum(u), 2), best: KWH_BEST[f.key], fuel: FUEL[f.key], ...Object.fromEntries(UTILS.map(([k], i) => [k, u[i]])) }; });
  const kwh = wavg(Object.fromEntries(FAMILIES.map(f => [f.key, sum(KWH[f.key])])));
  const daily = Array.from({ length: 30 }, (_, i) => ({ t: now - (29 - i) * D, v: rd(0.903 + (i > 15 ? (i - 15) * 0.0011 : 0) + nz('ed' + i, 0.008), 3) }));
  const idle = [['DTY-03 heaters at changeover', 14], ['CMP-01 running unloaded', 11], ['Quench fans, POY line 2 stops', 9], ['Chiller 3 at low load', 7], ['Ring frames at doff wait', 5]].map(([name, v]) => ({ name, v }));
  const renewable = Array.from({ length: 12 }, (_, i) => ({ name: monBack(now, 11 - i), v: rd(13.6 + i * 0.76 + nz('rn' + i, 0.7), 1) }));
  renewable[11].v = 22;
  return { products, daily, idle, renewable, kwh: rd(kwh, 3), target: 0.88, bestWeek: 0.894, fuel: rd(wavg(FUEL), 1), idleTotal: sum(idle.map(x => x.v)), renewableNow: 22, air: 0.134 };
}

/* ---------- 6. margin per kg ---------- */
export const PRICE = { pta: 78.4, meg: 52.1 };
const POLY_RM = 0.86 * PRICE.pta + 0.335 * PRICE.meg;   // kg of PTA and MEG for one kg of polymer
const M = { poy: [96.3, POLY_RM, 7.4, 4.9], fdy: [101.3, POLY_RM + 0.3, 10.6, 6.3], dty: [106.0, POLY_RM + 0.7, 14.6, 6.5], aty: [116.5, POLY_RM + 1.5, 21.0, 9.6], cot: [252, 213, 31, 8.6], tech: [124.5, POLY_RM + 4.6, 22, 13.4] };   // realisation, raw material, conversion, contribution last month
export function margin(now) {
  const families = FAMILIES.map(f => { const [real, rm, conv, prev] = M[f.key]; return { name: f.name, real, rm: rd(rm, 1), conv, c: rd(real - rm - conv, 1), prev }; });
  const contribution = rd(sum(FAMILIES.map((f, i) => f.tpd * families[i].c)) / TPD, 1);
  const prices = Array.from({ length: 91 }, (_, i) => ({ t: now - (90 - i) * D, pta: rd(74.4 + (i / 90) * 4 + Math.sin(i / 9) * 0.5 + nz('pt' + i, 0.25), 1), meg: rd(54.2 - (i / 90) * 2.1 + Math.sin(i / 7 + 1) * 0.4 + nz('mg' + i, 0.2), 1) }));
  prices[90].pta = PRICE.pta; prices[90].meg = PRICE.meg;
  const orders = [['SO-26-4418', 'POY 250/48', 180, 93.1, -1.2], ['SO-26-4457', 'POY 125/36', 120, 91.4, -2.1], ['SO-26-4460', 'DTY 150/48 SD', 90, 99.0, -1.2], ['SO-26-4431', 'FDY 75/36', 64, 95.2, -0.6]];
  const segments = [['Automotive and industrial', 12.2], ['Exports', 7.4], ['Home textiles', 6.8], ['Knitting', 5.9], ['Weaving', 4.6], ['Distributors', 4.1]].map(([name, v]) => ({ name, v }));
  const weeks = Array.from({ length: 12 }, (_, i) => ({ name: day(now - (11 - i) * 7 * D), v: rd(7.0 - i * 0.085 + nz('mw' + i, 0.12), 1) }));
  weeks[11].v = contribution;
  return { families, contribution, prices, orders, segments, weeks, openOrders: 212, lossLakh: rd(sum(orders.map(o => o[2] * 1000 * -o[4])) / 1e5, 1),
    ptaWeek: rd(((PRICE.pta - prices[83].pta) / prices[83].pta) * 100, 1), megWeek: rd(((PRICE.meg - prices[83].meg) / prices[83].meg) * 100, 1), best: [...families].sort((a, b) => b.c - a.c)[0] };
}
