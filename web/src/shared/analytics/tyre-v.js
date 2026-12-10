/* Navya Tyres quality and vision boards (tyre-v.jsx): quality overview, uniformity, X-ray, green tyre camera, sidewall and DOT camera, traceability.
   Uses the plant values of analytics/tyre.js, so scrap, FPY, A grade and the machines agree with the other boards.
   Story (same as demos/tyre.js): CHN UF-03 radial force rejects 3.1 % against 1.2 % from a 9 mm tread splice on EX-01 since 09:10 (size 205/55 R16);
   SND XR-02 belt cord spacing rejects 4.2 % against 0.8 % from CAL-02 let-off brake 3, 96 green tyres on hold; CHN CP-114 bladder leak gives blisters.
   The board clock is the story clock: the hour charts end at 14:00 today. Every number is a demo value and deterministic. */
import { PLANTS, PLANT, GROUP, DEFECTS, assets, prodDays, rng, trend, days, r1, pad } from './tyre.js';

export { PLANTS, PLANT, GROUP, DEFECTS, rng, r1, pad };
const sum = (l, k) => l.reduce((s, x) => s + (k ? x[k] : x), 0);
const NOWH = 14;   // the hour charts end at 14:00
/** 24 hour labels that end at the hour of now: 15:00 yesterday … 14:00 today. */
export const HOURS = Array.from({ length: 24 }, (_, i) => `${pad((NOWH + 1 + i) % 24)}:00`);
const DONE = NOWH / 24;   // share of the day done at 14:00

/* ------------------------------------------------------------------ quality overview ------------------------------------------------------------------ */
/* Share of each defect class by plant [CHN, SND, PNE]. The plant values add up to DEFECTS of tyre.js. */
const DEF_SPLIT = [[0.78, 0.22, 0], [0.12, 0.88, 0], [0.44, 0.14, 0.42], [0.38, 0.2, 0.42], [0.3, 0.25, 0.45], [0.4, 0.2, 0.4], [0.15, 0.85, 0], [0.45, 0.15, 0.4]];
const PI = { CHN: 0, SND: 1, PNE: 2 };
/** Defect Pareto of the last 30 days: [{ name, v, share, cum }] for a plant or the group. */
export function defects(pid) {
  const rows = DEFECTS.map(([name, n], i) => { const [a, b] = DEF_SPLIT[i], c = Math.round(n * a), s = Math.round(n * b);
    return { name, v: pid == null ? n : pid === 'CHN' ? c : pid === 'SND' ? s : n - c - s }; }).filter(x => x.v > 0).sort((x, y) => y.v - x.v);
  const tot = sum(rows, 'v'); let cum = 0;
  return rows.map(x => { cum += x.v; return { ...x, share: (x.v / tot) * 100, cum: (cum / tot) * 100 }; });
}
/* Scrap by stage, % of the scrap of a plant, by segment. */
export const STAGE_NAMES = ['Mixing', 'Components', 'Building', 'Curing', 'Final finish'];
const STAGE_SHARE = { PCR: [14, 22, 18, 21, 25], TBR: [12, 26, 15, 17, 30], '2W': [16, 20, 24, 26, 14] };
/** Scrap in kg a day by stage. */
export const scrapStages = pid => STAGE_NAMES.map((name, i) => ({ name, ...Object.fromEntries((pid ? [PLANT[pid]] : PLANTS).map(p => [p.id, Math.round((p.tpd * 1000 * p.scrap / 100) * STAGE_SHARE[p.seg][i] / 100)])) }))
  .map(x => ({ ...x, v: PLANTS.reduce((s, p) => s + (x[p.id] || 0), 0) }));
/* Cost of poor quality of a plant, ₹ lakh a month: process scrap at ₹95/kg net, scrapped tyres, B grade sold at a lower price, rework and re-test, holds and claims. */
const TYRE_RS = { PCR: 3200, TBR: 11000, '2W': 700 }, B_RS = { PCR: 120, TBR: 900, '2W': 0 }, CLAIM = { CHN: 14, SND: 22, PNE: 9 };
export const COPQ_NAMES = ['Process scrap', 'Scrapped tyres', 'B grade price loss', 'Rework and re-test', 'Holds and re-checks', 'Customer claims'];
export function copq(pid) {
  const one = p => { const d = defects(p.id), tyres = sum(d, 'v');
    const v = [(p.tpd * 1000 * p.scrap / 100 * 0.62 * 95 * 30) / 1e5, (tyres * TYRE_RS[p.seg]) / 1e5, (p.made * (p.gradeA ? (100 - p.gradeA - 1.4) / 100 : 0) * B_RS[p.seg] * 30) / 1e5,
      (p.made * 0.011 * 45 * 30) / 1e5, p.id === 'SND' ? 31 : p.id === 'CHN' ? 12 : 4, CLAIM[p.id]];
    return v.map(x => r1(x, 1)); };
  const ps = pid ? [PLANT[pid]] : PLANTS, by = ps.map(one);
  const items = COPQ_NAMES.map((name, i) => ({ name, v: r1(sum(by.map(b => b[i])), 1) }));
  return { items, total: r1(sum(items, 'v'), 0), byPlant: ps.map((p, i) => ({ id: p.id, name: p.name, v: r1(sum(by[i]), 0) })) };
}
/** Scrap and FPY of 30 days for a plant or the group. */
export function qualDays(pid, now = Date.now()) {
  const k = pid ? PLANT[pid] : GROUP, id = pid || 'all', d = prodDays(pid, now), fpy = trend('tyv-fpy-' + id, k.fpy, 30, { drift: -0.5, vol: 0.004, dec: 1 });
  return d.map((x, i) => ({ t: x.t, scrap: x.scrap, fpy: fpy[i] }));
}
/** X-ray rejects of the truck tyres (SND): this month (KPI) and today. */
export const XRAY_MONTH = 1.1;

/* ------------------------------------------------------------------ the test and camera stations ------------------------------------------------------------------ */
/* Camera stations of each plant: green tyre cameras at the building machines and sidewall cameras at final finish. 18, 14 and 12 cameras. */
const CAMS = { CHN: { gt: 6, sw: 3, gtCam: 2, swCam: 2 }, SND: { gt: 4, sw: 2, gtCam: 2, swCam: 3 }, PNE: { gt: 4, sw: 2, gtCam: 2, swCam: 2 } };
export const ST_TYPE = { tuo: 'Uniformity and balance', xray: 'X-ray', gt: 'Green tyre camera', sw: 'Sidewall and DOT camera' };
const ST_NOTE = {
  'CHN/UF-03': ['bad', 'Radial force rejects 3.1 % against 1.2 %'], 'SND/XR-02': ['bad', 'Belt cord spacing rejects 4.2 % against 0.8 %'],
  'CHN/VIS-GT-01': ['warn', 'Tread splice 9 mm on 205/55 R16 · in the build limit'], 'CHN/VIS-SW-02': ['warn', 'Bulges from CP-114 · DOT week mismatch on 2 moulds'],
};
/** All test and camera stations of a plant or the group with the tyres checked today, the rejects and the state. */
export function stations(pid) {
  return (pid ? [PLANT[pid]] : PLANTS).flatMap(p => {
    const r = rng('tyv-st-' + p.id), made = p.made * DONE, out = [];
    assets(p.id).filter(a => a.type === 'tuo' || a.type === 'xray').forEach(a => {
      const n = p[a.type], full = a.type === 'tuo' ? (p.seg === '2W' ? 0.12 : 1) : p.seg === 'TBR' ? 1 : p.seg === 'PCR' ? 0.05 : 0.02;
      const on = a.state === 'run' ? 1 : a.state === 'idle' ? 0.55 : a.state === 'chg' ? 0.8 : a.state === 'pm' ? 0.4 : 0.25;
      const checked = Math.round((made * full / n) * on * (0.92 + r() * 0.16));
      const base = a.type === 'tuo' ? (p.seg === '2W' ? 0.6 : 1.05 + r() * 0.3) : 0.6 + r() * 0.3;
      const k = `${p.id}/${a.id}`, rej = k === 'CHN/UF-03' ? 3.1 : k === 'SND/XR-02' ? 4.2 : r1(base, 1);
      out.push({ plant: p.id, pname: p.name, id: a.id, type: a.type, state: a.state, checked, rej, conf: a.type === 'xray' ? r1(97.4 + r() * 1.2, 1) : null, note: ST_NOTE[k], up: r1(98.6 + r() * 1.3, 1) });
    });
    const C = CAMS[p.id];
    [['gt', C.gt, 'VIS-GT'], ['sw', C.sw, 'VIS-SW']].forEach(([type, n, pre]) => { for (let i = 0; i < n; i++) {
      const id = `${pre}-${pad(i + 1)}`, k = `${p.id}/${id}`, checked = Math.round((made / n) * (0.93 + r() * 0.14));
      const rej = type === 'gt' ? (k === 'CHN/VIS-GT-01' ? 0.62 : r1(0.32 + r() * 0.22, 2)) : (k === 'CHN/VIS-SW-02' ? 0.94 : r1(0.42 + r() * 0.24, 2));
      out.push({ plant: p.id, pname: p.name, id, type, state: 'run', checked, rej, conf: r1(97.6 + r() * 1.6, 1), falseRej: r1(0.18 + r() * 0.3, 2), up: r1(98.9 + r() * 1.0, 1), note: ST_NOTE[k],
        cams: type === 'gt' ? C.gtCam : C.swCam, serves: type === 'gt' ? builders(p, i, n) : `Final finish line ${i + 1}` });
    } });
    return out;
  });
}
const builders = (p, i, n) => { const per = Math.ceil(p.builder / n), a = i * per + 1, b = Math.min(p.builder, (i + 1) * per); return `TBM-${pad(a)} to TBM-${pad(b)}`; };
/** Station state for a status colour: bad, warn, stop or ok. */
export const stState = s => (s.note ? s.note[0] : s.state === 'run' ? 'ok' : s.state === 'stop' || s.state === 'trip' ? 'stop' : 'idle');

/* ------------------------------------------------------------------ uniformity ------------------------------------------------------------------ */
/* Grade limits of radial force variation, N: A up to a, B up to b, reject above b. Truck tyres have their own limits. */
export const RFV_LIM = { PCR: { a: 80, b: 110, step: 5, max: 150 }, TBR: { a: 180, b: 240, step: 10, max: 320 } };
export const SIZES = {
  CHN: [['205/55 R16', 2860, 3.4], ['195/65 R15', 3120, 1.1], ['215/60 R16', 2240, 1.2], ['185/65 R15', 2010, 0.9], ['225/45 R17', 1460, 1.3], ['175/70 R13', 1720, 0.8], ['235/65 R17 SUV', 1290, 1.4]],
  SND: [['295/80 R22.5', 820, 1.2], ['315/80 R22.5', 560, 1.4], ['10.00 R20', 470, 0.9], ['11 R22.5', 380, 1.1], ['215/75 R17.5', 260, 0.8]],
};
/** The uniformity machines of a plant with the tyres tested today and the reject %. */
export const ufMachines = pid => stations(pid).filter(s => s.type === 'tuo');
/** RFV histogram of the tyres tested today: the A, B and reject shares agree with the plant values. */
export function rfvHist(pid) {
  const P = PLANT[pid], L = RFV_LIM[P.seg], uf = ufMachines(pid), n = sum(uf, 'checked'), rej = sum(uf.map(u => u.checked * u.rej)) / n, A = P.gradeA, B = 100 - A - rej;
  const bins = []; for (let x = 0; x < L.max; x += L.step) bins.push(x);
  const shape = x => { const m = x + L.step / 2, s = L.a * 0.55; return Math.exp(-((m - s) ** 2) / (2 * (L.a * 0.3) ** 2)) + 0.12 * Math.exp(-((m - L.a * 1.15) ** 2) / (2 * (L.a * 0.25) ** 2)) + (m > L.b ? 0.05 * Math.exp(-(m - L.b) / (L.a * 0.25)) : 0); };
  const seg = x => (x + L.step <= L.a ? 'A' : x + L.step <= L.b ? 'B' : 'R'), tot = { A: 0, B: 0, R: 0 };
  bins.forEach(x => { tot[seg(x)] += shape(x); });
  const want = { A, B, R: rej };
  return { n, rej: r1(rej, 2), A, B: r1(B, 1), lim: L, data: bins.map(x => ({ name: String(x + L.step), lo: x, g: seg(x), v: Math.round((n * want[seg(x)] / 100) * shape(x) / tot[seg(x)]) })) };
}
/* Splice angles of the components of a tyre on the uniformity machine, degrees from the barcode. */
export const SPLICES = [['Ply', 18], ['Sidewall', 64], ['Belt 1', 128], ['Tread', 212], ['Sidewall 2', 246], ['Belt 2', 304]];
/* Three tyres of the last hour at CHN to show the force against the angle. */
export const UF_TYRES = [
  { id: 'CHN 4926 0518 2207', m: 'UF-03', size: '205/55 R16', rfv: 118, grade: 'Reject', h: [62, 14, 9, 6, 4, 3], ph: 212, conic: 24, note: 'Peak at the tread splice · EX-01 tread' },
  { id: 'CHN 4926 0518 2219', m: 'UF-03', size: '205/55 R16', rfv: 104, grade: 'B', h: [52, 16, 10, 7, 4, 3], ph: 209, conic: 31, note: 'Peak at the tread splice · EX-01 tread' },
  { id: 'CHN 4926 0518 1984', m: 'UF-05', size: '195/65 R15', rfv: 54, grade: 'A', h: [18, 13, 9, 6, 4, 2], ph: 141, conic: 12, note: 'No peak at a splice' },
];
/** The radial force against the angle of one tyre (72 points) and its 1st harmonic. The peak-to-peak of the force is the RFV. */
export function waveform(T) {
  const r = rng('tyv-wf-' + T.id), phs = T.h.map((_, i) => (!i ? T.ph : T.grade === 'A' ? r() * 360 : T.ph + (r() - 0.5) * 30)), pts = [];
  for (let a = 0; a <= 360; a += 5) { const rad = d => (d * Math.PI) / 180; let y = 0, h1 = 0;
    T.h.forEach((A, i) => { const v = A * Math.cos(rad((i + 1) * a - (i + 1) * phs[i])); y += v; if (!i) h1 = v; }); pts.push({ a, y, h1 }); }
  const mn = Math.min(...pts.map(p => p.y)), mx = Math.max(...pts.map(p => p.y)), k = T.rfv / (mx - mn);
  return pts.map(p => ({ a: p.a, y: r1(p.y * k, 1), h1: r1(p.h1 * k, 1) }));
}
/** UF-03 reject % and the EX-01 tread splice of the last 24 hours. The blade change at 09:10 makes the step. */
export function ufHours() {
  const r = rng('tyv-ufh');
  return HOURS.map((name, i) => { const after = i >= 19; return { name, rej: r1(after ? 2.8 + r() * 0.7 : 0.9 + r() * 0.6, 1), base: 1.2, splice: r1(after ? 8.6 + r() * 0.8 : 3.6 + r() * 0.8, 1) }; });
}
/** Conicity against RFV of the last 160 tyres of the plant. */
export function conicity(pid) {
  const P = PLANT[pid], L = RFV_LIM[P.seg], r = rng('tyv-con-' + pid), out = [];
  for (let i = 0; i < 160; i++) { const rf = Math.round(L.a * (0.25 + r() * 0.65 + (r() < 0.12 ? 0.35 : 0) + (r() < 0.04 ? 0.6 : 0))), c = Math.round((r() - 0.5) * L.a * 0.9 + (r() - 0.5) * 10);
    out.push({ name: `Tyre ${pad(i + 1, 3)}`, rfv: rf, con: c, g: rf <= L.a ? 'A' : rf <= L.b ? 'B' : 'R' }); }
  return out;
}

/* ------------------------------------------------------------------ X-ray (SND, truck tyres) ------------------------------------------------------------------ */
export const XR_CLASSES = [['belt', 'Belt cord spacing'], ['ply', 'Ply cord spacing'], ['bead', 'Bead wire'], ['fm', 'Foreign matter'], ['edge', 'Belt edge'], ['splice', 'Splice']];
/* Rejects by class today, for each X-ray machine of SND. XR-02 has the belt cord spacing rise. */
export function xrRejects() {
  const st = stations('SND').filter(s => s.type === 'xray');
  return st.map(s => { const n = Math.round((s.checked * s.rej) / 100), r = rng('tyv-xr-' + s.id);
    const split = s.id === 'XR-02' ? [0.81, 0.06, 0.05, 0.04, 0.04, 0] : [0.24, 0.2, 0.18, 0.16, 0.12, 0.1];
    let left = n; const cls = split.map((w, i) => { const v = i === split.length - 1 ? left : Math.min(left, Math.round(n * w + (r() - 0.5) * 0.8)); left -= v; return Math.max(0, v); });
    return { ...s, n, cls }; });
}
/** X-ray rejects by hour, all machines: belt cord spacing and the other classes. The step starts at 08:00, when the tyres from the rolls of the last shift reach X-ray. */
export function xrHours() {
  const r = rng('tyv-xrh');
  const belt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 3, 2, 3, 2, 2, 2];
  return HOURS.map((name, i) => ({ name, belt: belt[i], other: r() < 0.45 ? 1 : 0 }));
}
/* Rolls of steel cord belt ply from CAL-02. Shift C (22:00 to 06:00) made the rolls with the weak brake 3. Green tyres from these rolls wait before curing. */
export const ROLLS = [
  ['R-2603', 'B', '14:20', 6.1, 64, 64, 0, 0], ['R-2604', 'B', '15:25', 6.3, 63, 63, 0, 0], ['R-2605', 'B', '16:40', 6.0, 62, 62, 0, 0], ['R-2606', 'B', '17:50', 6.4, 64, 64, 0, 0],
  ['R-2607', 'B', '19:05', 6.2, 61, 61, 0, 0], ['R-2608', 'B', '20:15', 6.5, 63, 63, 0, 0], ['R-2609', 'C', '22:30', 11.8, 62, 52, 4, 10], ['R-2610', 'C', '23:45', 13.6, 64, 41, 5, 23],
  ['R-2611', 'C', '01:00', 14.2, 63, 33, 5, 30], ['R-2612', 'C', '02:20', 14.0, 60, 27, 3, 33], ['R-2613', 'A', '06:40', 6.2, 22, 0, 0, 0],
].map(([id, shift, made, spread, built, xr, rej, hold]) => ({ id, shift, made, spread, built, xr, rej, hold }));
/* Cord tension across the width of CAL-02 at the let-off, % of the set, one value for each of the 8 brakes. Brake 3 is weak. */
export const TENSION = [101, 103, 89, 102, 100, 103, 101, 99].map((v, i) => ({ name: `Brake ${i + 1}`, v }));
/* Where the open cord gaps are across the belt width in the X-ray images: 8 zones from the left shoulder. 88 % are in zones 1 to 4. */
export const GAP_ZONES = [6, 11, 41, 30, 4, 3, 3, 2].map((v, i) => ({ name: `Zone ${i + 1}`, v }));
/* The 96 green tyres on hold, by building machine. */
export const HELD = [['TBM-03', 19], ['TBM-04', 18], ['TBM-05', 17], ['TBM-06', 16], ['TBM-07', 14], ['TBM-08', 12]].map(([name, v]) => ({ name, v }));

/* ------------------------------------------------------------------ green tyre camera ------------------------------------------------------------------ */
export const GT_CLASSES = [['splice', 'Open splice', 34], ['air', 'Trapped air', 27], ['bead', 'Bead turn-up', 22], ['miss', 'Missing component', 17]];
/** Green tyre rejects today by class for the selected stations. */
export function gtClasses(list) {
  const n = Math.round(sum(list.map(s => (s.checked * s.rej) / 100)));
  let left = n; return GT_CLASSES.map(([k, name, w], i) => { const v = i === GT_CLASSES.length - 1 ? left : Math.round((n * w) / 100); left -= v; return { k, name, v }; });
}
/** Green tyre rejects by building machine for one plant (or all plants: the 12 machines with the most). */
export function gtMachines(pid) {
  const out = []; (pid ? [PLANT[pid]] : PLANTS).forEach(p => { const r = rng('tyv-gtm-' + p.id), per = (p.made * DONE) / p.builder;
    for (let i = 1; i <= p.builder; i++) { const id = `TBM-${pad(i)}`, hot = p.id === 'CHN' && id === 'TBM-07' ? 2.4 : p.id === 'PNE' && id === 'TBM-17' ? 0.3 : 1;
      const checked = Math.round(per * (0.9 + r() * 0.2) * (id === 'TBM-17' && p.id === 'PNE' ? 0.5 : 1)); out.push({ plant: p.id, name: pid ? id : `${p.id} ${id}`, checked, v: Math.round(checked * (0.003 + r() * 0.004) * hot) }); } });
  return out.sort((a, b) => b.v - a.v).slice(0, 12);
}
/** Tread splice overlap read by VIS-GT-01 on the last 40 green tyres of 205/55 R16. EX-01 blade change at tyre 17. */
export function spliceRun() {
  const r = rng('tyv-spl'); return Array.from({ length: 40 }, (_, i) => ({ name: String(i + 1), v: r1(i >= 16 ? 8.5 + r() * 1.0 : 3.4 + r() * 1.2, 1) }));
}

/* ------------------------------------------------------------------ sidewall and DOT code ------------------------------------------------------------------ */
export const SW_CLASSES = [['blem', 'Sidewall blemish', 31], ['flow', 'Flow crack', 22], ['bulge', 'Bulge or blister', 24], ['flash', 'Trim and flash', 14], ['dot', 'DOT misprint', 9]];
export function swClasses(list) {
  const n = Math.round(sum(list.map(s => (s.checked * s.rej) / 100)));
  let left = n; return SW_CLASSES.map(([k, name, w], i) => { const v = i === SW_CLASSES.length - 1 ? left : Math.round((n * w) / 100); left -= v; return { k, name, v }; });
}
/* DOT code parts: plant code, size code, option code, week and year. The plan comes from the MES order of the press. */
export const DOT = {
  CHN: { plant: '4X', size: '7K', opt: '2T9', sizeName: '205/55 R16 91V' },
  SND: { plant: '8N', size: '2H', opt: 'R46', sizeName: '295/80 R22.5 152/148M' },
  PNE: { plant: '3P', size: '5M', opt: 'B12', sizeName: '90/90-17 49P' },
};
export const WEEK = '4926';
/** DOT reads today by plant: reads, misreads (sent to the second camera or a person) and mismatches against the plan. */
export function dotReads(pid) {
  return (pid ? [PLANT[pid]] : PLANTS).map(p => { const reads = Math.round(sum(stations(p.id).filter(s => s.type === 'sw'), 'checked'));
    return { id: p.id, name: p.name, reads, mis: Math.round(reads * (p.id === 'PNE' ? 0.0042 : 0.0029)), mm: p.id === 'CHN' ? 38 : p.id === 'SND' ? 2 : 1 }; });
}
/** Reads by hour: misread % of the hour. */
export function dotHours(pid) {
  const r = rng('tyv-doth-' + (pid || 'all'));
  return HOURS.map((name, i) => ({ name, mis: r1(0.22 + r() * 0.16 + (i === 7 || i === 15 ? 0.2 : 0), 2), mm: pid === 'CHN' || !pid ? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 6, 7, 4, 5, 4, 7][i] : 0 }));
}
/* DOT code mismatches today: the press, the mould, the code read, the code of the plan and the part that is wrong. */
export const DOT_MM = [
  { plant: 'CHN', press: 'CP-061', mould: 'M-7K-118', read: '4X 7K 2T9 4826', plan: '4X 7K 2T9 4926', part: 'Week', n: 19, act: 'Week insert not changed · held' },
  { plant: 'CHN', press: 'CP-062', mould: 'M-7K-121', read: '4X 7K 2T9 4826', plan: '4X 7K 2T9 4926', part: 'Week', n: 19, act: 'Week insert not changed · held' },
  { plant: 'SND', press: 'CP-018', mould: 'M-2H-044', read: '8N 2F R46 4926', plan: '8N 2H R46 4926', part: 'Size code', n: 2, act: 'Wrong mould plate · moved' },
  { plant: 'PNE', press: 'CP-102', mould: 'M-5M-310', read: '3P 5M B12 49?6', plan: '3P 5M B12 4926', part: 'Week not legible', n: 1, act: 'Worn insert · to clean' },
];
/** Bulge and blister rejects of the sidewall cameras by curing press, CHN, today. CP-114 leaks at the bladder. */
export const BULGE_PRESS = [['CP-114', 11], ['CP-087', 2], ['CP-115', 2], ['CP-142', 1], ['CP-033', 1], ['CP-201', 1]].map(([name, v]) => ({ name, v }));

/* ------------------------------------------------------------------ traceability ------------------------------------------------------------------ */
/* Three tyres with their full genealogy. bad: the step that explains the reject; hit: the test that found it. */
export const TRACE = [
  { id: 'CHN 4926 0518 1984', plant: 'CHN', size: '195/65 R15 91H', verdict: 'Good', st: 'good', where: 'Warehouse WH-2 · rack C-14 · OEM order 7742', sum: 'Every step in the window. Grade A. Shipped to the OEM tomorrow.',
    steps: {
      mb: ['Master batch MB-205 · lot 26-4471', [['Mixer', 'MX-02'], ['Dump', '152 °C'], ['Mooney ML 1+4', '71 MU'], ['Made', '05:12']]],
      fb: ['Final batch FB-205 · lot 26-4488', [['Mixer', 'MX-01'], ['Dump', '114 °C'], ['Mooney ML 1+4', '58 MU · 52 to 64'], ['Rheometer t90', '6.1 min']]],
      tread: ['Tread · EX-01', [['Weight', '1,638 g/m · 1,615 to 1,665'], ['Splice', '4 mm · limit 6'], ['Made', '07:48']]],
      belt: ['Belt plies · CAL-01 roll R-1882', [['Cord ends', '64.1 /dm'], ['Gauge', '1.42 mm'], ['Tension spread', '5 %']]],
      bead: ['Bead · BD-01 lot B-6610', [['Wire', '1.30 mm · 5 × 5'], ['Apex', '42 mm']]],
      build: ['Building · TBM-12', [['Green tyre weight', '9.41 kg · 9.25 to 9.55'], ['Cycle', '67 s'], ['Camera VIS-GT-02', 'Pass · splice 4 mm'], ['Built', '08:31']]],
      cure: ['Curing · CP-087', [['Cure time', '11.5 min'], ['Platen', '172 °C'], ['Bladder', '22.6 bar · held'], ['Cured', '09:02 to 09:14']]],
      uf: ['Uniformity · UF-05', [['RFV', '54 N · grade A'], ['Conicity', '12 N'], ['Balance', '8 g']]],
      xr: ['X-ray', [['Not needed', 'PCR · sample of 1 in 20']]],
      sw: ['Sidewall and DOT · VIS-SW-01', [['Sidewall', 'Pass'], ['DOT read', '4X 7K 2T9 4926'], ['Against the plan', 'Match']]],
      wh: ['Warehouse', [['Location', 'WH-2 · C-14'], ['Order', 'OEM 7742'], ['State', 'Free to ship']]],
    }, bad: null, hit: null },
  { id: 'CHN 4926 0518 2207', plant: 'CHN', size: '205/55 R16 91V', verdict: 'Reject · radial force', st: 'bad', where: 'Grind and re-test bay · UF-03', sum: 'RFV 118 N against 110 N. The 1st harmonic peak is at 212°, the angle of the tread splice. The tread came from EX-01 after the blade change at 09:10: splice 9 mm against 4 mm.',
    steps: {
      mb: ['Master batch MB-205 · lot 26-4472', [['Mixer', 'MX-02'], ['Dump', '153 °C'], ['Mooney ML 1+4', '72 MU'], ['Made', '06:40']]],
      fb: ['Final batch FB-205 · lot 26-4493', [['Mixer', 'MX-01'], ['Dump', '117 °C'], ['Mooney ML 1+4', '60 MU · 52 to 64'], ['Rheometer t90', '5.9 min']]],
      tread: ['Tread · EX-01', [['Weight', '1,644 g/m · 1,615 to 1,665'], ['Splice', '9 mm · limit 6'], ['Cutter blade', 'Changed at 09:10'], ['Made', '10:02']]],
      belt: ['Belt plies · CAL-01 roll R-1886', [['Cord ends', '64.0 /dm'], ['Gauge', '1.42 mm'], ['Tension spread', '5 %']]],
      bead: ['Bead · BD-02 lot B-6618', [['Wire', '1.30 mm · 5 × 5'], ['Apex', '42 mm']]],
      build: ['Building · TBM-07', [['Green tyre weight', '9.49 kg · 9.25 to 9.55'], ['Cycle', '68 s'], ['Camera VIS-GT-01', 'Pass · splice 9 mm, build limit 10'], ['Built', '10:41']]],
      cure: ['Curing · CP-115', [['Cure time', '11.5 min'], ['Platen', '172 °C'], ['Bladder', '22.5 bar · held'], ['Cured', '11:05 to 11:17']]],
      uf: ['Uniformity · UF-03', [['RFV', '118 N · reject over 110'], ['1st harmonic', '60 N at 212°'], ['Conicity', '24 N']]],
      xr: ['X-ray', [['Not needed', 'PCR · sample of 1 in 20']]],
      sw: ['Sidewall and DOT · VIS-SW-01', [['Sidewall', 'Pass'], ['DOT read', '4X 7K 2T9 4926'], ['Against the plan', 'Match']]],
      wh: ['Grind and re-test', [['Location', 'Bay UF-03'], ['Action', 'Grind the shoulder, test again'], ['State', 'On hold']]],
    }, bad: 'tread', hit: 'uf' },
  { id: 'SND 4926 0207 0431', plant: 'SND', size: '295/80 R22.5 152/148M', verdict: 'Reject · belt cord spacing', st: 'bad', where: 'X-ray hold cage · XR-02', sum: 'An open gap between the belt 2 cords, 2.6 times the nominal spacing, on the left shoulder. Belt 2 came from CAL-02 roll R-2611 of shift C: tension spread 14 % with let-off brake 3 low. 30 more green tyres from this roll are on hold.',
    steps: {
      mb: ['Master batch MB-318 · lot 26-1205', [['Mixer', 'MX-02'], ['Dump', '158 °C'], ['Mooney ML 1+4', '76 MU'], ['Made', '20:15']]],
      fb: ['Final batch FB-318 · lot 26-1211', [['Mixer', 'MX-03'], ['Dump', '112 °C'], ['Mooney ML 1+4', '62 MU · 56 to 68'], ['Rheometer t90', '9.4 min']]],
      tread: ['Tread · EX-02', [['Weight', '7,820 g/m · 7,760 to 7,880'], ['Splice', '5 mm · limit 8'], ['Made', '04:10']]],
      belt: ['Belt plies · CAL-02 roll R-2611', [['Cord ends', '64.2 /dm'], ['Tension spread', '14.2 % · limit 6'], ['Let-off brake 3', '2.1 bar · set 3.0'], ['Made', 'Shift C · 01:00']]],
      bead: ['Bead · BD-01 lot B-3302', [['Wire', '1.55 mm · 8 × 9'], ['Apex', '64 mm']]],
      build: ['Building · TBM-05', [['Green tyre weight', '56.3 kg · 55.6 to 56.6'], ['Cycle', '6.2 min'], ['Camera VIS-GT-02', 'Pass'], ['Built', '06:52']]],
      cure: ['Curing · CP-031', [['Cure time', '52 min'], ['Platen', '154 °C'], ['Bladder', '26.1 bar · held'], ['Cured', '07:30 to 08:22']]],
      uf: ['Uniformity · UF-03', [['RFV', '146 N · grade A'], ['Conicity', '22 N']]],
      xr: ['X-ray · XR-02', [['Verdict', 'Reject · belt cord spacing'], ['Gap', '2.6 × nominal · limit 2'], ['Side', 'Left shoulder · zone 3']]],
      sw: ['Sidewall and DOT · VIS-SW-01', [['Sidewall', 'Pass'], ['DOT read', '8N 2H R46 4926'], ['Against the plan', 'Match']]],
      wh: ['X-ray hold cage', [['Location', 'Cage H-2'], ['Action', 'Scrap after the MRB'], ['State', 'On hold']]],
    }, bad: 'belt', hit: 'xr' },
];
export { days };
