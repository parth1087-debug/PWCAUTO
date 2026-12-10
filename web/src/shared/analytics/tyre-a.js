/* Navya Tyres boards, part A (plant overview, process flow, machine status, alerts and downtime, tyre building).
   Extra data of these boards. Plant values, machines and states come from tyre.js, so the numbers agree. Every number is a demo value. */
import { PLANTS, PLANT, GROUP, assets, hourlyOutput, DOWNTIME, rng, r1 } from './tyre.js';

export const NOW_H = 14;                       // the boards show the day up to 14:00 (as hourlyOutput)
export const TARGET = { oee: 85, scrap: 1.2, fpy: 97.5, gradeA: 95 };   // group targets (KPIs of the demo)

/* ---------------------------------------------------------------- output ---------------------------------------------------------------- */
/** Tyres made by hour today, for a plant or the group (the group is the sum of the plants). */
export function hours(pid) {
  if (pid) return hourlyOutput(pid, NOW_H);
  const l = PLANTS.map(p => hourlyOutput(p.id, NOW_H));
  return l[0].map((h, i) => ({ ...h, v: h.v == null ? null : l.reduce((s, x) => s + x[i].v, 0), plan: l.reduce((s, x) => s + x[i].plan, 0) }));
}
/** Tyres made today up to now, the plan up to now and the forecast of the day. */
export function today(pid) {
  const h = hours(pid), made = h.reduce((s, x) => s + (x.v || 0), 0), plan = h[0].plan * NOW_H;
  const k = pid ? PLANT[pid] : GROUP;
  return { made, plan, pct: (made / plan) * 100, short: plan - made, dayPlan: k.tyres, fc: Math.round(made + (h[0].plan * (24 - NOW_H) * made) / plan) };
}
/** Shifts A (06–14), B (14–22, starts now) and C (22–06, last night). */
export function shifts(pid) {
  const all = pid ? hourlyOutput(pid, 24) : (() => { const l = PLANTS.map(p => hourlyOutput(p.id, 24)); return l[0].map((h, i) => ({ ...h, v: l.reduce((s, x) => s + x[i].v, 0), plan: l.reduce((s, x) => s + x[i].plan, 0) })); })();
  const pick = hs => { const l = hs.map(h => all[h]); const made = l.reduce((s, x) => s + x.v, 0), plan = l.reduce((s, x) => s + x.plan, 0), low = l.reduce((a, x) => (x.v < a.v ? x : a), l[0]);
    return { made, plan, pct: (made / plan) * 100, low: low.name, lowV: low.v }; };
  const plan8 = all[0].plan * 8;
  return [{ id: 'C', name: 'Shift C · night', time: '22:00–06:00', ...pick([22, 23, 0, 1, 2, 3, 4, 5]), done: true },
    { id: 'A', name: 'Shift A · morning', time: '06:00–14:00', ...pick([6, 7, 8, 9, 10, 11, 12, 13]), done: true },
    { id: 'B', name: 'Shift B · evening', time: '14:00–22:00', made: 0, plan: plan8, pct: null, low: '—', lowV: null, done: false }];
}
/* Main loss of each shift, by plant (the causes of DOWNTIME and the plant stories). */
export const SHIFT_LOSS = {
  CHN: { C: 'Mould change on 4 presses of row 3', A: 'Curing below takt · 6 presses in mould change, CP-114 bladder', B: 'CP-114 bladder change at the mould change' },
  SND: { C: 'Size change on 3 building machines', A: 'Size change and drum change on building', B: 'Compound for TBR tread short · MX-03 tripped' },
  PNE: { C: 'Bladder change on 5 presses', A: 'Tube curing steam pressure low at 10:00', B: 'Beads short · BD-02 stopped, TBM-17 waits' },
};

/* ---------------------------------------------------------------- energy cost for each tyre ---------------------------------------------------------------- */
/* The energy cost of a car radial tyre at Oragadam is ₹183 against a budget of ₹186 (the cost elements of the demo).
   The other plants use the same split, scaled by their electric kWh and steam for each tyre. */
const rawCost = P => P.kwhTyre * P.rate + (P.steamTyre * P.steamRate) / 1000;
const K = 183 / rawCost(PLANT.CHN);
const BUDGET = { CHN: 186 / 183, SND: 0.985, PNE: 1.03 };
export const costTyre = P => Math.round(rawCost(P) * K);
export const budgetTyre = P => Math.round(costTyre(P) * BUDGET[P.id]);
/** The numbers of the tiles for a plant or the group. */
export function figures(P) {
  const list = P ? [P] : PLANTS, tyres = list.reduce((s, p) => s + p.tyres, 0);
  const kwh = list.reduce((s, p) => s + p.kwhTyre * p.tyres, 0) / tyres, steam = list.reduce((s, p) => s + p.steamTyre * p.tyres, 0) / tyres;
  const cost = list.reduce((s, p) => s + costTyre(p) * p.tyres, 0) / tyres, budget = list.reduce((s, p) => s + budgetTyre(p) * p.tyres, 0) / tyres;
  const k = P || GROUP;
  return { k, kwh, steam, cost, budget, costDay: (cost * tyres) / 1e5, sec: k.sec, best: k.best, steamKg: k.steam, steamBest: k.steamBest, oee: k.oee, scrap: k.scrap, fpy: k.fpy,
    gradeA: P ? P.gradeA : r1(PLANTS.filter(p => p.gradeA).reduce((s, p) => s + p.gradeA * p.tyres, 0) / PLANTS.filter(p => p.gradeA).reduce((s, p) => s + p.tyres, 0), 1) };
}

/* ---------------------------------------------------------------- process flow ---------------------------------------------------------------- */
/* Each stage: rate now and capacity of the machines that run now, in tyres an hour (or tyre sets an hour). Stock between the stages in hours of use.
   The stories: Oragadam curing runs under takt (mould changes and CP-114); Sanand MX-03 tripped, so compound for the TBR tread lasts 3 h;
   Chakan bead lines are down (BD-02 wire break), so beads last 1.2 h and TBM-17 waits. */
const FLOW = {
  CHN: { batch: 250, cmp: 0.82, rate: { mix: 1040, comp: 1020, build: 1005, cure: 967, finish: 960 }, cap: { mix: 1180, comp: 1150, build: 1120, cure: 975, finish: 1080 },
    stock: { compound: 9.5, comp: 6.2, green: 2.1 }, minStock: { compound: 4, comp: 3, green: 1 }, maxGreen: 4,
    notes: { mix: 'MX-01 final batch dump 124 °C · Mooney rising', comp: 'EX-01 tread splice 9 mm against 4 mm', build: '37 of 48 machines run · 2 in size change', cure: 'Under takt · 6 presses in mould change · CP-114 bladder leak', finish: 'UF-03 radial force rejects 3.1 %' },
    crit: { name: 'Green tyre stock in front of curing', unit: 'h', now: 2.1, no: 0.04, act: -0.03, at: 1, lim: 4, limLabel: 'Green tyre age limit 4 h', action: 'End the 6 mould changes and change the CP-114 bladder at its mould change' } },
  SND: { batch: 330, cmp: 0.82, rate: { mix: 148, comp: 168, build: 166, cure: 159, finish: 158 }, cap: { mix: 150, comp: 182, build: 188, cure: 178, finish: 185 },
    stock: { compound: 3.0, comp: 7.0, green: 4.4 }, minStock: { compound: 4, comp: 3, green: 1 }, maxGreen: 8,
    notes: { mix: 'MX-03 tripped · low rotor seal oil pressure', comp: 'CAL-02 cord tension spread 14 % against 6 %', build: '96 green tyres on hold · CAL-02 rolls', cure: '124 of 140 presses run · 8 in mould change', finish: 'XR-02 belt cord spacing rejects 4.2 %' },
    crit: { name: 'TBR tread final batch stock', unit: 'h', now: 3.0, no: -1, act: 0.25, at: 0.5, lim: 1, limLabel: 'Minimum 1 h', action: 'Move the TBR tread final batch to MX-02 now' } },
  PNE: { batch: 180, cmp: 0.82, rate: { mix: 1640, comp: 0, build: 1597, cure: 1597, finish: 1590 }, cap: { mix: 1820, comp: 0, build: 1700, cure: 1680, finish: 1750 },
    stock: { compound: 11.0, comp: 1.2, green: 1.6 }, minStock: { compound: 4, comp: 3, green: 1 }, maxGreen: 4,
    notes: { mix: '4 of 4 mixers run', comp: 'Bead lines 0 of 2 run · BD-02 wire break 38 min ago', build: 'TBM-17 waits for beads 38 min', cure: '136 of 160 presses run · 9 in mould change', finish: 'X-ray XR-01 idle · sample check only' },
    crit: { name: 'Bead stock', unit: 'h', now: 1.2, no: -1, act: 0.6, at: 0.5, lim: 0.5, limLabel: 'Minimum 0.5 h', action: 'Thread the wire on BD-02 and start BD-01 on the TBM-17 bead size' } },
};
const takt = P => Math.round(P.tyres / 24);
export const STAGE_TYPES = { mix: ['mixer'], comp: ['extruder', 'calender', 'bead'], build: ['builder'], cure: ['press'], finish: ['tuo', 'xray'] };
/** The flow of one plant: takt, stages with machines, rate, capacity and notes, and the stock between the stages. */
export function flow(pid) {
  const P = PLANT[pid], F = FLOW[pid], list = assets(pid), t = takt(P);
  const ms = k => list.filter(m => STAGE_TYPES[k].includes(m.type));
  const stages = ['mix', 'comp', 'build', 'cure', 'finish'].map(k => {
    const l = ms(k), run = l.filter(m => m.state === 'run').length;
    return { k, machines: l, run, total: l.length, rate: F.rate[k], cap: F.cap[k], note: F.notes[k], load: F.cap[k] ? (F.rate[k] / F.cap[k]) * 100 : 0,
      byType: STAGE_TYPES[k].map(ty => ({ type: ty, run: l.filter(m => m.type === ty && m.state === 'run').length, total: l.filter(m => m.type === ty).length })).filter(x => x.total) };
  });
  const bott = stages.reduce((a, s) => (s.cap / t < a.cap / t ? s : a), stages[0]).k;
  const batches = r1((F.rate.mix * P.kg * F.cmp) / F.batch, 0), capBatches = r1((F.cap.mix * P.kg * F.cmp) / F.batch, 0);
  return { P, takt: t, stages, bott, batches, capBatches, batchKg: F.batch, stock: F.stock, minStock: F.minStock, maxGreen: F.maxGreen, crit: F.crit, made: hours(pid).reduce((s, x) => s + (x.v || 0), 0) };
}
/** The critical stock of the next 6 hours: with no action and with the action of the agent. */
export function critPath(pid) {
  const c = FLOW[pid].crit;
  return Array.from({ length: 13 }, (_, i) => { const h = i / 2, no = Math.max(0, c.now + c.no * h), act = h <= c.at ? Math.max(0, c.now + c.no * h) : Math.max(0, c.now + c.no * c.at + c.act * (h - c.at));
    return { name: h === 0 ? 'Now' : `+${h} h`, no: r1(no, 2), act: r1(act, 2) }; });
}

/* ---------------------------------------------------------------- tyre building ---------------------------------------------------------------- */
const SIZES = {
  PCR: ['185/65 R15', '195/55 R16', '205/55 R16', '215/60 R17', '225/45 R18', '235/65 R17'],
  TBR: ['295/80 R22.5', '10.00 R20', '315/80 R22.5', '275/80 R22.5', '9R20'],
  '2W': ['90/90-12', '100/90-17', '2.75-18', '90/100-10', '110/80-17', '3.00-17'],
};
const CYCLE = { PCR: 68, TBR: 210, '2W': 36 };       // target build cycle, s
export const gtLimits = P => ({ lsl: r1(P.kg * 0.984, P.kg < 5 ? 2 : 2), usl: r1(P.kg * 1.016, 2), target: P.kg });
/** Each building machine: state, size, cycle against target, green tyre weight, stops today. */
export function builders(pid) {
  const P = PLANT[pid], r = rng('ty-bld-' + pid), tc = CYCLE[P.seg], sz = SIZES[P.seg];
  return assets(pid).filter(m => m.type === 'builder').map((m, i) => {
    const x = r(), y = r(), z = r(), on = m.state === 'run';
    let cycle = on ? r1(tc * (0.95 + x * 0.12), 0) : null, w = r1(P.kg * (1 + (y - 0.5) * 0.009), P.kg < 5 ? 3 : 2);
    if (pid === 'CHN' && m.id === 'TBM-07') { cycle = 68; w = 9.4; }
    if (pid === 'CHN' && m.id === 'TBM-21') cycle = r1(tc * 1.19, 0);            // slow: drum servo to check
    if (pid === 'SND' && m.id === 'TBM-12') cycle = r1(tc * 1.14, 0);
    const size = pid === 'CHN' && m.id === 'TBM-07' ? '205/55 R16' : sz[Math.floor(z * sz.length)];
    const stops = on ? Math.round(r() * 3) : 1 + Math.round(r() * 3);
    const why = m.note ? m.note : m.state === 'chg' ? 'Drum and size change' : m.state === 'idle' ? (pid === 'PNE' ? 'Waiting for tread' : 'Waiting for green tyre carrier') : m.state === 'stop' ? 'Breakdown · drum servo' : m.state === 'pm' ? 'Planned service' : null;
    return { ...m, size, cycle, target: tc, w, sd: r1(P.kg * (0.0022 + r() * 0.0016), 3), stops, why };
  });
}
/** Green tyre weight of the last 60 tyres of one machine, with the shift of the mean when the machine has a flag. */
export function gtSeries(pid, m) {
  const P = PLANT[pid], r = rng('ty-gt-' + pid + m.id), d = P.kg < 5 ? 3 : 2;
  return Array.from({ length: 60 }, (_, i) => { const n = (r() + r() + r() - 1.5) * 2; return { name: `#${i + 1}`, w: r1(m.w + n * m.sd, d) }; });
}
/** Stop minutes of the building machines today (to 14:00), by cause. */
export function buildStops(pid) {
  const base = { CHN: [310, 120, 185, 96, 54, 70], SND: [360, 95, 60, 88, 40, 52], PNE: [240, 214, 72, 66, 38, 64] }[pid];
  return ['Drum and size change', 'Waiting for components', 'Green tyre reject and rework', 'Breakdown · mechanical', 'Breakdown · electrical', 'Shift handover'].map((name, i) => ({ name, v: base[i] }));
}
/** Component stock in front of building, hours of use: [component, from, hours, minimum hours, note]. */
export const SUPPLY = {
  CHN: [['Tread', 'EX-01 to EX-04', 5.8, 3, 'EX-01 splice 9 mm · tread of the last 5 h is checked'], ['Sidewall', 'EX-02, EX-03', 6.4, 3], ['Inner liner', 'CAL-02', 8.1, 3], ['Body ply · fabric', 'CAL-02', 7.4, 3],
    ['Steel belt', 'CAL-01', 6.9, 3], ['Cap ply', 'CAL-02', 8.8, 3], ['Bead and apex', 'BD-02, BD-03', 9.0, 3, 'BD-01 idle · the other two lines cover the plan']],
  SND: [['Tread', 'EX-01', 4.2, 3, 'EX-03 stopped and EX-02 in service · one extruder runs'], ['Sidewall', 'EX-01', 5.1, 3], ['Steel belts', 'CAL-02', 3.6, 3, '96 green tyres on hold · CAL-02 rolls of the last shift'], ['Body ply · steel', 'CAL-01', 7.8, 3],
    ['Inner liner', 'CAL-01', 6.5, 3], ['Bead and apex', 'BD-01, BD-02', 10.2, 3]],
  PNE: [['Tread', 'EX-02, EX-03', 4.6, 3], ['Carcass ply', 'CAL-01', 6.2, 3], ['Bead · all sizes', 'BD-01, BD-02', 1.2, 3, 'BD-02 stopped on a wire break 38 min ago · BD-01 idle'], ['Bead · 17 inch for TBM-17', 'BD-02', 0, 1, 'None left · TBM-17 waits for beads'],
    ['Inner tube compound', 'MX-04', 9.5, 3]],
};

/* ---------------------------------------------------------------- downtime ---------------------------------------------------------------- */
/* Share of each downtime cause by plant [CHN, SND, PNE] and by stage [mix, comp, build, cure, finish]. */
const DT_PLANT = [[0.46, 0.30, 0.24], [0.50, 0.32, 0.18], [0.38, 0.36, 0.26], [0.30, 0.48, 0.22], [0.22, 0.20, 0.58], [0.62, 0.24, 0.14], [0.40, 0.25, 0.35], [0.28, 0.44, 0.28]];
const DT_STAGE = [[0, 0, 0.15, 0.85, 0], [0, 0, 0, 1, 0], [0.25, 0.25, 0.2, 0.2, 0.1], [0.45, 0.2, 0.15, 0.1, 0.1], [0, 0, 1, 0, 0], [0.7, 0.3, 0, 0, 0], [0, 0, 0, 1, 0], [0.4, 0.2, 0.2, 0.2, 0]];
const PI = { CHN: 0, SND: 1, PNE: 2 };
/** Downtime of the last 7 days, minutes, by cause, for a plant or the group. */
export const downtime = pid => DOWNTIME.map(([name, min], i) => ({ name, min: pid ? Math.round(min * DT_PLANT[i][PI[pid]]) : min, i }));
export const downtimeByPlant = () => PLANTS.map(p => ({ id: p.id, name: p.name, ...Object.fromEntries(DOWNTIME.map(([, min], i) => ['c' + i, r1((min * DT_PLANT[i][PI[p.id]]) / 60, 1)])) }));
export const STAGE_NAMES = { mix: 'Mixing', comp: 'Components', build: 'Building', cure: 'Curing', finish: 'Final finish' };
export const downtimeByStage = pid => ['mix', 'comp', 'build', 'cure', 'finish'].map((k, j) => ({ name: STAGE_NAMES[k], v: r1(downtime(pid).reduce((s, d) => s + d.min * DT_STAGE[d.i][j], 0) / 60, 1) }));
