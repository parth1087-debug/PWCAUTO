/* Navya Tyres boards, part C: the energy overview and the utilities (steam, nitrogen, compressed air and cooling).
   Plant values (energy, steam, tyres, rates) come from analytics/tyre.js; this file adds the utility equipment of each plant.
   All values are deterministic demo values, made to agree with tyre.js and demos/tyre.js. */
import { PLANTS, PLANT, GROUP, END_USE, STEAM_USE, assets, prodDays, rng, trend, days, r1, pad } from './tyre.js';

export const DAYS_Y = 330;     // working days in a year (tyre plants run 24 × 7, less the planned stops)
export const PPA_RS = 4.2;     // ₹ for each kWh of the wind and solar PPA
export const NOW_H = 14;       // the hour the boards show as "now" (IST), as in tyre.js
/* Failed-open trap loss in ₹ lakh a year for each t/h of steam lost: the fuel cost of the steam, as in the trap survey of Chakan
   (14 traps, 0.4 t/h, ₹28 lakh a year). Used for every plant so the numbers agree. */
export const TRAP_LAKH_TPH = 70;
export const lakhOf = rs => rs / 1e5;

/* States of the story that tyre.js leaves to chance: at Chakan AC-03 carries the air after the AC-02 trip with AC-01, and chiller CH-01 runs. */
const FIX = { 'PNE/AC-01': 'run', 'PNE/AC-03': 'run', 'PNE/CH-01': 'run' };
const util = (pid, type) => assets(pid).filter(a => a.type === type).map(a => ({ ...a, state: FIX[`${pid}/${a.id}`] || a.state }));

/* ------------------------------------------------------------------ energy overview ------------------------------------------------------------------ */
/* Nitrogen for each tyre, Nm³ (at the present purity). Truck tyres need much more; two-wheeler bias tyres cure with steam only. */
export const N2_TYRE = { CHN: 2.4, SND: 14.2, PNE: 0.31 };
const n2Day = p => p.tyres * N2_TYRE[p.id];

/** Energy figures of one plant, or of the group when P is empty. */
export function energy(P) {
  const list = P ? [P] : PLANTS, s = k => list.reduce((a, p) => a + p[k], 0);
  const kwh = s('kwhDay'), solar = s('solarDay'), ppa = s('ppaDay'), tyres = s('tyres'), tpd = s('tpd'), steamT = s('steamTpd'), n2 = list.reduce((a, p) => a + n2Day(p), 0);
  const costE = list.reduce((a, p) => a + (p.kwhDay - p.solarDay - p.ppaDay) * p.rate + p.ppaDay * PPA_RS, 0), costS = list.reduce((a, p) => a + p.steamTpd * p.steamRate, 0);
  const k = P || GROUP;
  return { kwh, solar, ppa, grid: kwh - solar - ppa, tyres, tpd, steamT, n2, sec: kwh / tpd / 1000, best: k.best, steam: steamT / tpd, steamBest: k.steamBest,
    kwhTyre: kwh / tyres, steamTyre: (steamT * 1000) / tyres, n2Tyre: n2 / tyres, costE, costS, cost: costE + costS, costTyre: (costE + costS) / tyres, re: ((solar + ppa) / kwh) * 100 };
}
/** One row of the plant scorecard: the gap to the best week and its value in ₹ lakh a year. */
export function scoreRow(p) {
  const f = energy(p), eGap = ((p.sec - p.best) * p.tpd * 1000 * p.rate * DAYS_Y) / 1e5, sGap = ((p.steam - p.steamBest) * p.tpd * p.steamRate * DAYS_Y) / 1e5;
  return { id: p.id, name: p.name, seg: p.seg, sec: p.sec, best: p.best, secGap: ((p.sec - p.best) / p.best) * 100, steam: p.steam, steamBest: p.steamBest, steamGap: ((p.steam - p.steamBest) / p.steamBest) * 100,
    kwhTyre: f.kwhTyre, steamTyre: f.steamTyre, n2Tyre: f.n2Tyre, costTyre: f.costTyre, re: f.re, eGap, sGap, gap: eGap + sGap };
}
/** Electric MWh, steam t, SEC and steam per kg of the last 30 days. */
export function energyDays(pid, now = Date.now()) {
  const k = pid ? PLANT[pid] : GROUP;
  return prodDays(pid, now).map(d => { const t = (k.tpd * d.made) / d.plan; return { t: d.t, mwh: r1((t * d.sec), 1), steamT: r1(t * d.steam, 0), sec: d.sec, steam: d.steam }; });
}
/** Electric MWh a day by stage (END_USE) and steam t a day by user (STEAM_USE), for a plant or the sum of the plants. */
export function stageSplit(P) {
  const list = P ? [P] : PLANTS, names = END_USE.PCR.map(x => x[0]);
  const elec = names.map(n => ({ name: n, v: r1(list.reduce((a, p) => a + (p.kwhDay * END_USE[p.seg].find(x => x[0] === n)[1]) / 100, 0) / 1000, 1) }));
  const steam = STEAM_USE.map(([n, sh]) => ({ name: n, v: r1(list.reduce((a, p) => a + (p.steamTpd * sh) / 100, 0), 1), loss: /loss|not recovered/.test(n) }));
  return { elec, steam };
}

/* ------------------------------------------------------------------ steam and boilers ------------------------------------------------------------------ */
/* Condensate return % now, by plant. Group, weighted by steam: about 67 % (the KPI). Oragadam fell from 74 % in 10 days. */
export const COND = { CHN: 52, SND: 77, PNE: 72 };
const COND_DESIGN = 74;
/* id, fuel, rated t/h, share of the plant steam, efficiency %, flue O₂ %, stack °C, blowdown % */
const BLR = {
  CHN: [['BLR-01', 'Natural gas', 16, 0.62, 78.4, 6.8, 232, 3.4], ['BLR-02', 'Natural gas', 10, 0.38, 81.1, 3.6, 188, 2.2], ['BLR-03', 'Natural gas', 10, 0, 83.6, 0, 0, 0]],
  SND: [['BLR-01', 'Natural gas', 10, 0, 83.4, 0, 0, 0], ['BLR-02', 'Natural gas', 16, 1, 82.9, 3.9, 192, 2.4], ['BLR-03', 'Natural gas', 16, 0, 83.1, 0, 0, 0]],
  PNE: [['BLR-01', 'Biomass briquette', 6, 0.63, 81.6, 5.2, 204, 2.8], ['BLR-02', 'Natural gas', 10, 0.37, 83.0, 3.8, 186, 2.3]],
};
export const feedTemp = pid => Math.round(92 - ((COND_DESIGN - COND[pid]) * 28) / 22);
/** Boilers of a plant with steam, fuel and efficiency now. */
export function boilers(pid) {
  const P = PLANT[pid], base = util(pid, 'boiler'), tph = P.steamTpd / 24, fw = feedTemp(pid);
  return BLR[pid].map(([id, fuel, rated, sh, eff, o2, stack, bd]) => {
    const a = base.find(x => x.id === id), steam = r1(tph * sh, 1), on = steam > 0, gas = fuel === 'Natural gas';
    const heat = (steam * 1000 * (2780 - 4.19 * fw)) / 1e6;   // GJ/h into the steam
    const fuelH = on ? (gas ? Math.round((heat * 1000) / ((eff / 100) * 37.7)) : Math.round((heat * 1e6) / ((eff / 100) * 15500))) : 0;
    return { ...a, state: on ? 'run' : 'stby', fuel, cap: rated, steam, load: on ? Math.round((steam / rated) * 100) : 0, eff: on ? eff : null, o2: on ? o2 : null, stack: on ? stack : null, bd: on ? bd : null,
      fuelH, fuelU: gas ? 'sm³/h' : 'kg/h', fw };
  });
}
/* Rows of curing presses: Oragadam 10 rows of 22 (row 6 has CP-111 to CP-132, with CP-114), Sanand 7 rows of 20, Chakan 8 rows of 20.
   Rows 5 and 6 at Oragadam cure the large SUV sizes and use more steam. */
const ROWS_N = { CHN: 10, SND: 7, PNE: 8 };
const ROW_W = { CHN: { 4: 1.55, 5: 1.55 } };
/* Failed traps from the last survey: [group, failed open, failed closed]. Group 'H' is the press header, 'B' the boiler house and PRDS, 'M' mixing and hot water, a number is a press row. */
const TRAP_FAIL = {
  CHN: [[2, 1, 0], [6, 2, 1], [9, 1, 0], [1, 0, 1], [4, 0, 1], [10, 0, 1], ['H', 2, 0], ['M', 1, 0], ['B', 0, 1]],
  SND: [[3, 1, 0], [5, 1, 0], [2, 0, 1], [7, 0, 1], ['H', 2, 0], ['M', 0, 1]],
  PNE: [['H', 14, 0], [3, 1, 0], [7, 1, 0], [1, 0, 1], [5, 0, 1], ['B', 0, 1]],
};
const LOSS_KGH = { H: 28.6, row: 12, other: 15 };   // live steam lost by one failed-open trap, kg/h
/** The press rows of a plant: presses, running presses, steam t/h and the traps. */
export function pressRows(pid) {
  const P = PLANT[pid], n = ROWS_N[pid], per = Math.ceil(P.press / n), presses = assets(pid).filter(a => a.type === 'press'), cure = ((P.steamTpd / 24) * STEAM_USE[0][1]) / 100;
  const w = i => ROW_W[pid]?.[i] || 1, ws = Array.from({ length: n }, (_, i) => w(i)).reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, i) => {
    const from = i * per + 1, to = Math.min(P.press, (i + 1) * per), list = presses.slice(from - 1, to), run = list.filter(m => m.state === 'run').length;
    const f = TRAP_FAIL[pid].find(x => x[0] === i + 1) || [0, 0, 0];
    return { i, id: `Row ${i + 1}`, from, to, range: `CP-${pad(from, 3)} to CP-${pad(to, 3)}`, presses: list.length, run, steam: r1((cure * w(i)) / ws, 2),
      traps: list.length * 2, open: f[1], closed: f[2], drain: pid === 'CHN' && (i === 4 || i === 5) };
  });
}
/** Trap survey of a plant: groups with the state of each trap, and the loss. */
export function trapSurvey(pid) {
  const rows = pressRows(pid), fail = TRAP_FAIL[pid];
  const other = [['H', 'Press header', 36], ['B', 'Boiler house and PRDS', 14], ['M', 'Mixing and hot water', 18]].map(([k, name, traps]) => { const f = fail.find(x => x[0] === k) || [0, 0, 0]; return { id: name, key: k, traps, open: f[1], closed: f[2] }; });
  const groups = [...other.slice(0, 1), ...rows.map(r => ({ id: r.id, key: r.i + 1, traps: r.traps, open: r.open, closed: r.closed })), ...other.slice(1)].map(g => {
    const r = rng(`trap-${pid}-${g.key}`), cells = Array(g.traps).fill('ok'); let k = 0;
    const put = (st, c) => { for (let j = 0; j < c; j++) { let x = Math.floor(r() * g.traps); while (cells[x] !== 'ok') x = (x + 1) % g.traps; cells[x] = st; k++; } };
    put('open', g.open); put('closed', g.closed);
    const per = g.key === 'H' ? LOSS_KGH.H : typeof g.key === 'number' ? LOSS_KGH.row : LOSS_KGH.other;
    return { ...g, cells, lossKgh: r1(g.open * per, 1) };
  });
  const lossT = groups.reduce((a, g) => a + g.lossKgh, 0) / 1000;
  return { groups, traps: groups.reduce((a, g) => a + g.traps, 0), open: groups.reduce((a, g) => a + g.open, 0), closed: groups.reduce((a, g) => a + g.closed, 0), lossT: r1(lossT, 2), lakh: r1(lossT * TRAP_LAKH_TPH, 1) };
}
/** 30 days of boiler efficiency, condensate return and flue O₂ (Oragadam BLR-01 falls in the last 10 days). */
export function boilerDays(pid, now = Date.now()) {
  const b = boilers(pid).find(x => x.state === 'run' && x.eff < 80) || boilers(pid).find(x => x.state === 'run'), bad = pid === 'CHN', r = rng('bd-' + pid);
  return days(now, 30).map((t, i) => { const f = bad && i >= 20 ? (i - 20) / 9 : 0, n = () => (r() - 0.5);
    return { t, eff: r1(bad ? 83.9 - f * 5.5 + n() * 0.3 : b.eff + n() * 0.5, 1), cond: Math.round(bad ? 74 - f * 22 + n() * 1.6 : COND[pid] + n() * 3), o2: r1(bad ? (i >= 19 ? 6.6 + n() * 0.3 : 3.6 + n() * 0.3) : b.o2 + n() * 0.4, 1) }; });
}
/** Losses of a boiler as % of the fuel heat. The sum is 100 − efficiency. */
export function boilerLosses(b, pid) {
  const coldFeed = r1(Math.max(0, (COND_DESIGN - COND[pid]) * 0.17), 1), excess = r1(Math.max(0, (b.o2 - 3.5) * 0.55), 1), blow = r1(b.bd * 0.5, 1), rad = 1.4;
  const flue = r1(100 - b.eff - coldFeed - excess - blow - rad, 1);
  return [['Flue gas at design O₂', flue], ['Flue gas from excess air', excess], ['Condensate not returned · cold feed water', coldFeed], ['Blowdown', blow], ['Radiation and surface', rad]];
}

/* ------------------------------------------------------------------ nitrogen ------------------------------------------------------------------ */
/* id, flow Nm³/h, capacity Nm³/h, purity %, kWh/Nm³, age of the sieve beds (years) */
const N2G = { CHN: [['N2-01', 995, 1600, 99.6, 0.26, 2], ['N2-02', 1405, 1600, 99.2, 0.29, 6]], SND: [['N2-01', 2485, 2800, 99.6, 0.27, 3], ['N2-02', 0, 2800, 99.7, 0.27, 3]], PNE: [['N2-01', 491, 900, 99.7, 0.27, 2]] };
export const N2_PURITY = 99.5;
/** Nitrogen generators of a plant now. */
export function n2Gens(pid) {
  const base = util(pid, 'n2');
  return N2G[pid].map(([id, flow, cap, purity, sp, age]) => { const a = base.find(x => x.id === id), on = flow > 0;
    return { ...a, state: on ? 'run' : 'stby', flow, cap, load: on ? Math.round((flow / cap) * 100) : 0, purity: on ? purity : null, sp: on ? sp : null, kw: on ? Math.round(flow * sp) : 0, age, o2ppm: on ? Math.round((100 - purity) * 10000) : null }; });
}
/** Nitrogen for each cure by size, Nm³: now and at 99.5 % purity. Oragadam needs 7 % more now (N2-02). */
export function n2BySize(pid) {
  const S = {
    CHN: [['13 inch', 3.2], ['14 inch', 3.7], ['15 inch', 4.2], ['16 inch', 4.7], ['17 inch', 5.3], ['18 inch', 5.9], ['20 inch', 6.9]],
    SND: [['17.5 inch', 9.8], ['19.5 inch', 12.4], ['20 inch', 14.6], ['22.5 inch', 15.8]],
    PNE: [['10 inch scooter · steam only', 0], ['12 inch three-wheeler', 0.9], ['17 inch bias · steam only', 0], ['17 inch radial', 1.6]],
  }[pid];
  const up = pid === 'CHN' ? 1.07 : 1;
  return S.map(([name, v]) => ({ name, now: r1(v * up, 2), base: v }));
}
/** Purity of each generator by hour, the last 7 days. */
export function purityDays(pid, now = Date.now()) {
  const g = n2Gens(pid).filter(x => x.state === 'run'), r = rng('pur-' + pid);
  return Array.from({ length: 7 * 8 }, (_, i) => { const t = now - (55 - i) * 3 * 3600e3, o = { t };
    g.forEach(x => { o[x.id] = r1(x.id === 'N2-02' && pid === 'CHN' ? 99.38 - (i / 55) * 0.18 + (r() - 0.5) * 0.05 : x.purity + (r() - 0.5) * 0.06, 2); }); return o; });
}

/* ------------------------------------------------------------------ compressed air ------------------------------------------------------------------ */
/* id: rated kW, VSD, load % (loaded time or speed), kW/cfm. Chakan AC-02 tripped on discharge 109 °C, AC-03 carries 96 %. */
const ACS = {
  CHN: { 'AC-01': [250, 1, 82, 0.192], 'AC-02': [500, 0, 94, 0.205], 'AC-03': [500, 0, 0, 0.208], 'AC-04': [500, 0, 90, 0.214], 'AC-05': [355, 0, 0, 0.21], 'AC-06': [250, 0, 0, 0.212] },
  SND: { 'AC-01': [450, 0, 92, 0.206], 'AC-02': [450, 0, 0, 0.209], 'AC-03': [450, 0, 88, 0.211], 'AC-04': [315, 1, 70, 0.193], 'AC-05': [250, 0, 0, 0.214] },
  PNE: { 'AC-01': [315, 0, 94, 0.212], 'AC-02': [160, 0, 0, 0.219], 'AC-03': [355, 0, 96, 0.231], 'AC-04': [250, 1, 0, 0.195] },
};
const AIR = { CHN: { bar: 7.2, set: 7.2, leak: 14 }, SND: { bar: 7.0, set: 7.0, leak: 16 }, PNE: { bar: 6.4, set: 7.0, leak: 19 } };
/* Users of the air: name, what, share of the flow, pressure needed (bar). */
export const AIR_USERS = [['Building machine drums', 'drum expansion, bead lock and transfer ring', 0.36, 6.0], ['Curing press controls', 'press valves, loaders and unloaders', 0.3, 5.5],
  ['Pneumatic tools', 'trimming, final finish and maintenance tools', 0.2, 5.8], ['Bead lines', 'wire let-off, formers and apex cutters', 0.14, 5.5]];
/** Compressors of a plant and the air summary. */
export function airSummary(pid) {
  const P = PLANT[pid], A = AIR[pid], base = util(pid, 'ac'), r = rng('air-' + pid);
  const list = base.map(a => { const [rated, vsd, load, sp] = ACS[pid][a.id], on = a.state === 'run', kw = on ? Math.round((rated * load) / 100) : 0;
    return { ...a, rated, vsd: !!vsd, load: on ? load : 0, kw, sp: on ? sp : null, cfm: on ? Math.round(kw / sp) : 0, unload: on && !vsd ? Math.round(6 + r() * 16) : 0, oil: a.state === 'trip' ? 109 : on ? Math.round(82 + r() * 8 + (load > 95 ? 8 : 0)) : 38, hours: Math.round(18000 + r() * 30000) }; });
  const kw = list.reduce((s, m) => s + m.kw, 0), cfm = list.reduce((s, m) => s + m.cfm, 0), leakKw = Math.round((kw * A.leak) / 100);
  return { list, kw, cfm, sp: kw / cfm, bar: A.bar, set: A.set, leakPct: A.leak, leakKw, lakh: r1((leakKw * 24 * DAYS_Y * P.rate) / 1e5, 1), dayKwh: Math.round((P.kwhDay * END_USE[P.seg].find(x => x[0] === 'Compressed air')[1]) / 100) };
}

/* ------------------------------------------------------------------ cooling ------------------------------------------------------------------ */
/* id: TR, load %, COP, supply °C, approach of the condenser °C. Oragadam CH-02 stopped at 11:20 on low refrigerant pressure. */
const CHS = {
  CHN: { 'CH-01': [400, 98, 4.62, 11.4, 3.4], 'CH-02': [400, 0, 0, 0, 0], 'CH-03': [350, 96, 4.81, 11.6, 3.1], 'CH-04': [350, 0, 0, 0, 0] },
  SND: { 'CH-01': [600, 78, 5.18, 7.6, 2.4], 'CH-02': [600, 0, 0, 0, 0], 'CH-03': [600, 0, 0, 0, 0] },
  PNE: { 'CH-01': [300, 82, 5.02, 7.8, 2.6], 'CH-02': [300, 0, 0, 0, 0] },
};
export const CHW_SET = 7.5;
const WB = { CHN: 25.8, SND: 23.1, PNE: 22.4 };
const CTA = { CHN: [3.9, 4.1, 4.4, 5.6], SND: [3.8, 4.2, 0], PNE: [4.3, 4.0] };
/** Chillers of a plant now. */
export function chillers(pid) {
  return util(pid, 'ch').map(a => { const [tr, load, cop, sup, app] = CHS[pid][a.id], on = a.state === 'run', kwtr = on ? r1(3.517 / cop, 2) : null;
    return { ...a, tr, load: on ? load : 0, cop: on ? cop : null, kwtr, kw: on ? Math.round(((tr * load) / 100) * kwtr) : 0, sup: on ? sup : null, ret: on ? r1(sup + 4.6, 1) : null, approach: on ? app : null }; });
}
/** Cooling towers of a plant now. */
export function towers(pid) {
  const r = rng('ct-' + pid);
  return util(pid, 'ct').map((a, i) => { const app = CTA[pid][i] || 0, on = a.state === 'run' && app > 0, cold = r1(WB[pid] + app, 1), range = r1(4.4 + r() * 0.8, 1);
    return { ...a, state: on ? 'run' : 'stby', wb: WB[pid], approach: on ? app : null, cold: on ? cold : null, hot: on ? r1(cold + range, 1) : null, eff: on ? Math.round((range / (range + app)) * 100) : null, fanHz: on ? Math.round(38 + r() * 10) : 0, kw: on ? Math.round(15 + r() * 14) : 0 }; });
}
/** Oragadam today 06:00 to 14:00, each 10 minutes: batch-off water in, chilled water supply and the MX-01 dump temperature. CH-02 stops at 11:20. */
export function mixerCooling() {
  const r = rng('mixc'), out = [];
  for (let m = 6 * 60; m <= NOW_H * 60; m += 10) { const after = m >= 11 * 60 + 20, f = after ? Math.min(1, (m - 680) / 70) : 0, n = () => (r() - 0.5);
    out.push({ name: `${pad(Math.floor(m / 60))}:${pad(m % 60)}`, sup: r1(7.5 + f * 4 + n() * 0.2, 1), boff: r1(12.2 + f * 4 + n() * 0.3, 1), dump: Math.round(116 + (after ? Math.min(8, (m - 680) / 20) : 0) + n() * 1.4) }); }
  return out;
}
/** COP of one chiller by 3 hours, the last 7 days. */
export function copDays(pid, id, now = Date.now()) {
  const m = chillers(pid).find(x => x.id === id), r = rng('cop-' + pid + id);
  return Array.from({ length: 56 }, (_, i) => ({ t: now - (55 - i) * 3 * 3600e3, v: r1((m.cop || 5) + 0.18 + Math.sin(i / 4) * 0.14 - (i > 52 ? 0.3 : 0) + (r() - 0.5) * 0.1, 2) }));
}
export { trend };
