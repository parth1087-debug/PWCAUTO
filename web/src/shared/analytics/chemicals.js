/* Batch analytics for the specialty chemicals demo (CDA-26 on the block B train).
   Deterministic reference data that matches the demo config: the golden batch is 31.0 h and 88.9 % yield,
   the average of the last 20 batches is 34.2 h (KPI `cycle`) and 87.6 % (KPI `yield`), waiting 1.4 h (KPI `idle`). */
import { hash, rng } from '../engine.js';

const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

/** ISA-88 phases of the recipe with the golden duration (h) and the unit that runs them. */
export const PHASES = [
  { n: 1, key: 'charge', name: 'Charging', short: 'Charge', eq: 'R-201 / R-202', golden: 1.5 },
  { n: 2, key: 'dose', name: 'Dosing and reaction', short: 'Dosing', eq: 'R-201 / R-202', golden: 4.0 },
  { n: 3, key: 'hold', name: 'Hold / digestion', short: 'Hold', eq: 'R-201 / R-202', golden: 2.0 },
  { n: 4, key: 'wash', name: 'Quench and wash', short: 'Wash', eq: 'R-203', golden: 2.2 },
  { n: 5, key: 'dist', name: 'Distillation', short: 'Distil', eq: 'R-203 / DC-201', golden: 5.5 },
  { n: 6, key: 'cryst', name: 'Crystallisation', short: 'Cryst', eq: 'CR-201', golden: 5.8 },
  { n: 7, key: 'filt', name: 'Filtration', short: 'Filter', eq: 'CF-201', golden: 2.9 },
  { n: 8, key: 'dry', name: 'Drying', short: 'Drying', eq: 'RVD-201 / 202', golden: 6.3 },
];
export const GOLDEN = { id: 'GB-CDA26 v4', family: 14, wait: 0.8, cycle: 31.0, yield: 88.9, conv: 99.4, cool: 9, holdT: 43, reflux: 1.8, topP: 120, brine: -12, seedT: 52, lod: 0.4, d50: 118, steam: 4.0 };
/* average overrun of the last 20 batches by phase (h): sums to +2.6, plus +0.6 h waiting = 34.2 − 31.0 */
const AVG_DELTA = [0.1, 0.5, 0.3, 0.1, 0.7, -0.2, 0.6, 0.5], AVG_WAIT = 1.4, AVG_YIELD = 87.6, AVG_CONF = 84;

/* known stories inside the 20 batches (index 0 = oldest, CDA-2611-023; 19 = CDA-2611-042) */
const STORY = {
  3: { brine: -7.2, note: 'Cooling-limited dosing', detail: 'Cooling-limited dosing, brine supply at −7 °C' },
  6: { cool: 17, note: 'Fines, D50 low: reprocessed', detail: 'Cooled at 17 °C/h, D50 below 90 µm, batch reprocessed', ftr: false },
  10: { conv: 98.7, note: 'Amine 0.7 %: longer hold', detail: 'Unreacted amine 0.7 % at the in-process check, hold extended by 90 min', ftr: false },
  12: { cool: 16.5, note: 'Fast cooling' },
  14: { brine: -7.8, note: 'Cooling-limited dosing', detail: 'Cooling-limited dosing, brine supply at −8 °C' },
  17: { topP: 152, reflux: 1.7, note: 'Vacuum drift', detail: 'Vacuum drift after the R-203 gasket change' },
  18: { topP: 168, reflux: 1.5, cool: 18, note: 'Low vacuum, fast cooling', detail: 'Low vacuum, reflux cut to 1.5, cooled at 18 °C/h' },
  19: { topP: 176, reflux: 1.4, cool: 19, lod: 0.82, note: 'LOD 0.82 %: QA hold', detail: 'Low vacuum, cooled at 19 °C/h, LOD 0.82 %, on QA hold', ftr: false },
};
const GOLD_IDX = [1, 8, 11, 15];   // batches inside the golden envelope in every phase

let cache = null;
/** The last 20 completed batches, oldest first. */
export function batches() {
  if (cache) return cache;
  const g = rng(hash('chemicals|batches|v3'));
  const n = () => g() - 0.5;
  const rows = [];
  for (let i = 0; i < 20; i++) {
    const s = STORY[i] || {}, gold = GOLD_IDX.includes(i);
    const k = gold ? 0.25 : 1;
    const brine = s.brine ?? r1(-12 + Math.abs(n()) * 1.6 * k);
    const topP = s.topP ?? Math.round(120 + n() * 14 * k);
    const reflux = s.reflux ?? r2(gold ? 1.8 + n() * 0.1 : 2.2 + n() * 0.3);
    const cool = s.cool ?? r1(gold ? 9 + n() * 1 : 12 + n() * 4.5);
    const holdT = r1(gold ? 43 + n() * 0.6 : 40 + n() * 2.4);
    const conv = s.conv ?? r2(Math.min(99.6, 99.4 - (brine > -9 ? 0.35 : 0) + n() * 0.24 * k));
    const lod = s.lod ?? r2(gold ? 0.38 + n() * 0.06 : 0.27 + n() * 0.12);
    const d50 = Math.round(118 - Math.max(0, cool - 9) * 2.4 + n() * 6);
    /* phase durations: golden + causal overrun + noise */
    const P = PHASES.map(p => p.golden);
    const ph = [
      P[0] + (gold ? 0 : 0.1) + n() * 0.2,
      P[1] + Math.max(0, brine + 10) * 0.42 + (gold ? -0.1 : 0.3) + n() * 0.3,
      P[2] + (43 - holdT) * 0.13 + (conv < 99 ? 1.4 : 0) + n() * 0.2,
      P[3] + (gold ? 0 : 0.1) + n() * 0.2,
      P[4] + Math.max(0, topP - 125) * 0.034 + (reflux - 1.8) * 1.2 + n() * 0.3,
      P[5] - (cool - 9) * 0.07 + n() * 0.25,
      P[6] + Math.max(0, cool - 9) * 0.16 + n() * 0.2,
      P[7] + Math.max(0, cool - 9) * 0.1 + (0.4 - lod) * 3.2 + (s.lod ? 2.0 : 0) + n() * 0.3,
    ];
    const wait = GOLDEN.wait + (gold ? 0 : 0.5) + Math.max(0, topP - 140) * 0.02 + Math.abs(n()) * 0.9 * k;
    const yieldRaw = 88.9 - Math.max(0, cool - 9) * 0.16 - (99.4 - conv) * 0.9 - Math.max(0, 1.7 - reflux) * 1.6 - (gold ? 0 : 0.45) + n() * 0.36;
    const confRaw = 97 - Math.max(0, cool - 10) * 1.6 - Math.max(0, brine + 10.5) * 3.2 - Math.max(0, topP - 130) * 0.28 - Math.abs(holdT - 43) * 1.5 - (gold ? 0 : 3) + n() * 3;
    rows.push({ i, id: `CDA-2611-${String(23 + i).padStart(3, '0')}`, gold, ftr: s.ftr !== false, note: s.note || '', detail: s.detail || (gold ? 'Inside the golden envelope in every phase' : ''), brine, topP, reflux, cool, holdT, conv, lod, d50, ph, wait, yieldRaw, confRaw });
  }
  /* shift so that the 20-batch averages equal the plant KPIs */
  const mean = f => rows.reduce((a, b) => a + f(b), 0) / rows.length;
  PHASES.forEach((p, j) => { const d = p.golden + AVG_DELTA[j] - mean(b => b.ph[j]); rows.forEach(b => { b.ph[j] = r2(Math.max(p.golden * 0.86, b.ph[j] + (b.gold ? d * 0.3 : d))); }); });
  const fix = (get, set, target) => { for (let it = 0; it < 3; it++) { const d = target - mean(get); rows.forEach(b => set(b, get(b) + d)); } };
  PHASES.forEach((p, j) => fix(b => b.ph[j], (b, v) => { b.ph[j] = v; }, p.golden + AVG_DELTA[j]));
  fix(b => b.wait, (b, v) => { b.wait = Math.max(0.5, v); }, AVG_WAIT);
  fix(b => b.yieldRaw, (b, v) => { b.yieldRaw = v; }, AVG_YIELD);
  fix(b => b.confRaw, (b, v) => { b.confRaw = v; }, AVG_CONF);
  rows.forEach(b => {
    b.ph = b.ph.map(r2); b.wait = r2(b.wait);
    b.cycle = r1(b.ph.reduce((a, v) => a + v, 0) + b.wait);
    b.yield = r1(b.yieldRaw); b.conf = Math.round(Math.max(52, Math.min(98, b.confRaw)));
    b.steam = r2(4.0 + (b.cycle - 31) * 0.085 + (b.reflux - 1.8) * 0.3);
    delete b.yieldRaw; delete b.confRaw;
  });
  /* rank: yield first, then cycle time, first-time-right as a gate */
  const score = b => (b.yield - 86) * 2.2 - (b.cycle - 31) * 1 + (b.ftr ? 0 : -6);
  [...rows].sort((a, b) => score(b) - score(a)).forEach((b, k) => { b.rank = k + 1; });
  cache = rows;
  return rows;
}

/** Average of the last 20 batches by phase against golden, as waterfall steps. */
export function waterfall() {
  const bs = batches();
  const steps = PHASES.map((p, j) => ({ key: p.key, name: p.short, delta: r2(bs.reduce((a, b) => a + b.ph[j], 0) / bs.length - p.golden) }));
  steps.push({ key: 'wait', name: 'Waiting', delta: r2(bs.reduce((a, b) => a + b.wait, 0) / bs.length - GOLDEN.wait) });
  const avg = r1(bs.reduce((a, b) => a + b.cycle, 0) / bs.length);
  return { golden: GOLDEN.cycle, avg, steps };
}

/** Yield drivers for the scatter: x accessor, label, golden value and the least-squares fit over the 20 batches. */
export const DRIVERS = [
  { key: 'cool', name: 'Crystallisation cooling rate', unit: '°C/h', golden: 9, dec: 1 },
  { key: 'conv', name: 'Conversion at end of hold', unit: '%', golden: 99.4, dec: 2 },
  { key: 'reflux', name: 'Distillation reflux ratio', unit: '', golden: 1.8, dec: 2 },
  { key: 'holdT', name: 'Hold temperature', unit: '°C', golden: 43, dec: 1 },
];
export function fit(key) {
  const bs = batches(); const xs = bs.map(b => b[key]), ys = bs.map(b => b.yield);
  const mx = xs.reduce((a, v) => a + v, 0) / xs.length, my = ys.reduce((a, v) => a + v, 0) / ys.length;
  let sxy = 0, sxx = 0, syy = 0;
  xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; syy += (ys[i] - my) ** 2; });
  const slope = sxy / (sxx || 1);
  return { slope, icpt: my - slope * mx, r2: sxx && syy ? (sxy * sxy) / (sxx * syy) : 0, min: Math.min(...xs), max: Math.max(...xs) };
}

/* ---------- reference data for the built-in boards (mapped in analytics/extra.js) ---------- */
/** dash-cq.js → cost and quality board: ₹ per kg of lost output, cost of poor quality, defect weights and causes. */
export const CHEM_CQ = {
  perUnit: 1, contrib: 150, copq: 11.5, oeeTarget: 85,
  w: { 'Moisture (LOD) above 0.5 %': 0.6, 'Unreacted amine above 0.5 %': 1.2, 'Particle size D50 below 90 µm': 2.2, 'Di-acylated impurity above 0.15 %': 2.6, 'Assay below 99.0 %': 3, 'Colour (APHA) above limit': 1.4, 'Residual toluene above limit': 0.8 },
  causes: {
    'Moisture (LOD) above 0.5 %': ['Wet, fine cake dried on a fixed 7 h time', 'End drying on the LOD soft sensor with one confirming sample', 'Production head'],
    'Unreacted amine above 0.5 %': ['Cooling-limited dosing when the brine is above −10 °C', 'Stagger dosing and crystalliser chilling; end the hold on the soft sensor', 'Process engineering head'],
    'Particle size D50 below 90 µm': ['Seeding below 50 °C and cooling faster than 15 °C/h', 'Seed at 52 °C; 9 °C/h for the first 20 °C', 'Process engineering head'],
    'Di-acylated impurity above 0.15 %': ['Mass temperature at the top of the band during slow dosing', 'Keep 19–22.5 °C; do not raise dosing against the override', 'Shift in-charge'],
    'Assay below 99.0 %': ['Carry-over of impurities with a short cake wash', 'Wash volume by cake height, displacement wash', 'QA head'],
    'Colour (APHA) above limit': ['Pot temperature above 85 °C at poor vacuum', 'Hold top pressure at or below 130 mbar', 'Engineering head'],
    'Residual toluene above limit': ['Lumps in the dryer from high cake moisture', 'Lump breaker on; cake moisture below 10 % before charging', 'Production head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const CHEM_LOSS_META = { unit: 'h', label: 'lost equipment hours', period: 'month', inr: 0.06, basis: 'contribution per train hour (190 kg/h × ₹300/kg, half of the extra output sold)' };
/** dash-ov.js → ₹ per kg of output not made. */
export const CHEM_ECON = { unitValue: 150, loss: { unit: 'h', lakh: 0.06 }, lossBasis: '190 kg/h × ₹300/kg contribution, half of the extra output sold' };
