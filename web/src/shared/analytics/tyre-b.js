/* Navya Tyres boards, part B: mixing, components (extrusion, calendering, bead), curing presses and compound quality.
   The machines and their states come from assets() of tyre.js, so the boards agree with the status boards, the alerts and the Copilot.
   The story clock is 14:00 IST: chiller CH-02 stopped at 11:20, the EX-01 cutter blade changed at 09:10. All values are demo values. */
import { PLANT, assets, rng, r1, pad } from './tyre.js';

export const NOW_MIN = 14 * 60;
/** Clock text of a minute of the day, e.g. 680 → "11:20". */
export const clock = m => { const x = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
export const CH_STOP = 11 * 60 + 20, BLADE = 9 * 60 + 10;

/* Plant values of the process: compounds, tread, cord, bead and the cure recipe. */
export const SPEC = {
  CHN: { batchKg: 245, kwh: 92, kwhM: 118, dumpF: 116, dumpM: 156, limF: 118, mooney: [52, 64], mBase: 58, cycle: 165,
    compF: ['FB-205 · tread final', 'FB-310 · sidewall final', 'FB-420 · apex final'], compM: ['MB-110 · tread master', 'MB-140 · liner master', 'MB-150 · ply skim master'],
    ex: [['Triplex · tread', 'tread'], ['Triplex · tread', 'tread'], ['Duplex · sidewall', 'side'], ['Roller head · inner liner', 'liner']], tread: { w: 1640, lo: 1615, hi: 1665, size: '205/55 R16', mpm: 28 },
    cal: [['Steel cord · belt', 'steel', '2+2×0.25 HT', 64, 1.42], ['Fabric · polyester ply', 'fabric', '1100 dtex/2 PET', 112, 1.05]], bead: ['1.30 mm bronze · 5×5', 'Hard apex · 30 mm'], beadH: 720,
    cure: { life: 450, steam: 21.0, n2: 2.6, platen: 172, steamP: 15, n2P: 22.5, size: '205/55 R16 · dual cavity', cav: 2 } },
  SND: { batchKg: 290, kwh: 104, kwhM: 132, dumpF: 112, dumpM: 158, limF: 116, mooney: [52, 64], mBase: 59, cycle: 185,
    compF: ['FB-510 · TBR tread final', 'FB-540 · belt skim final'], compM: ['MB-505 · NR tread master', 'MB-530 · belt skim master'],
    ex: [['Triplex · TBR tread', 'tread'], ['Duplex · sidewall', 'side'], ['Triplex · TBR tread', 'tread']], tread: { w: 5600, lo: 5520, hi: 5680, size: '295/80 R22.5', mpm: 11 },
    cal: [['Steel cord · ply', 'steel', '3+9+15×0.175', 58, 2.3], ['Steel cord · belt', 'steel', '3×0.20+6×0.35 HT', 52, 2.1]], bead: ['1.55 mm bronze · hex 9×9', 'Hard apex · 62 mm'], beadH: 196,
    cure: { life: 380, steam: 64, n2: 7.8, platen: 152, steamP: 15, n2P: 24, size: '295/80 R22.5 · single cavity', cav: 1 } },
  PNE: { batchKg: 180, kwh: 74, kwhM: 96, dumpF: 110, dumpM: 150, limF: 115, mooney: [52, 64], mBase: 57, cycle: 150,
    compF: ['FB-705 · 2W tread final', 'FB-730 · tube butyl final'], compM: ['MB-710 · 2W tread master', 'MB-720 · carcass master'],
    ex: [['Duplex · 2W tread', 'tread'], ['Tube extruder · butyl', 'tube'], ['Duplex · 2W tread', 'tread']], tread: { w: 615, lo: 605, hi: 625, size: '100/90-17', mpm: 34 },
    cal: [['Fabric · nylon ply', 'fabric', '940 dtex/2 nylon 6.6', 98, 0.95]], bead: ['0.96 mm bronze · 4×4', 'Soft apex · 12 mm'], beadH: 1650,
    cure: { life: 600, steam: 8.6, n2: 1.1, platen: 165, steamP: 14, n2P: 18, size: '100/90-17 · two cavity', cav: 2 } },
};

/* ---------------------------------------------------------------- mixing ---------------------------------------------------------------- */
/** Each mixer of a plant with its role, compound, batches, energy, dump temperature and last Mooney. */
export function mixers(pid) {
  const S = SPEC[pid];
  return assets(pid).filter(a => a.type === 'mixer').map((a, i) => {
    const r = rng('tyb-mx-' + pid + a.id), fin = i % 2 === 0, on = a.state === 'run', hot = pid === 'CHN' && a.id === 'MX-01', trip = a.state === 'trip';
    const runH = on ? 11.5 + r() * 2 : trip ? 9.2 + r() * 1.5 : a.state === 'idle' ? 6 + r() * 4 : a.state === 'chg' ? 8 + r() * 3 : 2 + r() * 4;
    const perH = r1((3600 / ((fin ? S.cycle : S.cycle * 1.15) + 70)) * (0.92 + r() * 0.06), 1);
    const kwh = hot ? 96.4 : r1((fin ? S.kwh : S.kwhM) * (0.96 + r() * 0.07), 1);
    const dump = hot ? 124 : Math.round(fin ? S.dumpF - 2 + r() * 3 : S.dumpM - 4 + r() * 7);
    const mooney = hot ? 63 : r1(fin ? S.mBase - 1.5 + r() * 3 : 72 + r() * 8, 1);
    const idleKw = Math.round(a.rated * (0.08 + r() * 0.05)), idleMin = Math.round(on ? 8 + r() * 9 + (a.id === 'MX-02' ? 6 : 0) : 0);
    return { ...a, role: fin ? 'Final batch' : 'Master batch', fin, comp: (fin ? S.compF : S.compM)[Math.floor(i / 2) % (fin ? S.compF : S.compM).length],
      perH: on ? perH : 0, today: Math.round(runH * perH), kwh, golden: fin ? S.kwh : S.kwhM, dump, lim: fin ? S.limF : 165, goldDump: fin ? S.dumpF : S.dumpM, mooney, hot,
      idleKw, idleMin, ram: r1(5.2 + r() * 0.6, 1), rpm: Math.round(fin ? 30 + r() * 6 : 48 + r() * 8), batchS: Math.round((fin ? S.cycle : S.cycle * 1.15) * (0.97 + r() * 0.06)), kg: S.batchKg };
  });
}

/** Power, chamber temperature and ram pressure of one batch, each 5 s, against the golden batch and its band. */
export function batchCurve(pid, m) {
  const S = SPEC[pid], cyc = m.fin ? S.cycle : Math.round(S.cycle * 1.15), r = rng('tyb-bc-' + pid + m.id), peak = m.rated * 0.82;
  const gd = m.goldDump, ad = m.hot ? 124 : m.dump, t0 = m.hot ? 66 : 60, k = 1 - Math.exp(-cyc / 70);
  const pw = t => { if (t < 6) return peak * 0.25 + (t / 6) * peak * 0.4; if (t < 22) return peak * (0.65 + ((t - 6) / 16) * 0.35); if (t < cyc * 0.42) return peak * (1 - ((t - 22) / (cyc * 0.42 - 22)) * 0.45);
    if (t < cyc * 0.48) return peak * 0.3; if (t < cyc * 0.53) return peak * 0.68; return peak * (0.68 - ((t - cyc * 0.53) / (cyc * 0.47)) * 0.22); };
  const ramG = t => (t < 8 || (t >= cyc * 0.42 && t < cyc * 0.48) ? 0 : m.fin ? 5.5 : 6);
  const out = [];
  for (let t = 0; t <= cyc; t += 5) {
    const g = pw(t), Tg = 60 + ((gd - 60) * (1 - Math.exp(-t / 70))) / k, f = t / cyc;
    const a = m.state === 'run' || m.state === 'trip' ? g * (m.hot ? 1 - 0.07 * f : 1 + (r() - 0.5) * 0.06) : null;
    const Ta = m.state === 'run' || m.state === 'trip' ? (m.hot ? t0 + ((ad - t0) * (1 - Math.exp(-t / 62))) / (1 - Math.exp(-cyc / 62)) : Tg + (r() - 0.5) * 1.4) : null;
    out.push({ name: `${t} s`, t, pg: Math.round(g), pLo: Math.round(g * 0.92), pHi: Math.round(g * 1.08), p: a == null ? null : Math.round(a), Tg: r1(Tg, 1), TLo: r1(Tg - 3, 1), THi: r1(Tg + 3, 1), T: Ta == null ? null : r1(Ta, 1),
      ramG: ramG(t), ram: Ta == null ? null : r1(ramG(t) ? ramG(t) + (r() - 0.5) * 0.3 : 0, 1) });
  }
  return out;
}

/** Batches made by all mixers of a plant in each of the last 12 hours. */
export function batchHours(pid) {
  const list = mixers(pid), r = rng('tyb-bh-' + pid), gold = list.reduce((s, m) => s + (3600 / ((m.fin ? SPEC[pid].cycle : SPEC[pid].cycle * 1.15) + 70)), 0);
  return Array.from({ length: 12 }, (_, i) => { const h = 2 + i, shift = h === 6 ? 0.8 : 1, trip = pid === 'SND' && h === 13 ? 0.84 : 1;
    return { name: `${pad(h)}:00`, v: Math.round(list.filter(m => m.state !== 'stop' && m.state !== 'pm').reduce((s, m) => s + m.perH || 0, 0) * shift * trip * (0.9 + r() * 0.12) + (pid === 'SND' && h < 13 ? 13 : 0)), plan: Math.round(gold * 0.86) }; });
}

/* ---------------------------------------------------------------- components ---------------------------------------------------------------- */
/** Each extruder with its kind, speed, die temperature, weight and splice. */
export function extruders(pid) {
  const S = SPEC[pid];
  return assets(pid).filter(a => a.type === 'extruder').map((a, i) => {
    const r = rng('tyb-ex-' + pid + a.id), [kind, k] = S.ex[i % S.ex.length], on = a.state === 'run', bad = pid === 'CHN' && a.id === 'EX-01';
    return { ...a, kind, k, mpm: on ? r1(S.tread.mpm * (k === 'tread' ? 1 : 1.4) * (0.94 + r() * 0.1), 1) : 0, die: on ? Math.round(108 + r() * 7) : null,
      weight: k === 'tread' && on ? Math.round(S.tread.w + (r() - 0.5) * S.tread.w * 0.008) : null, splice: k === 'tread' ? (bad ? 9 : r1(3.6 + r() * 0.9, 1)) : null,
      rpm: [Math.round(38 + r() * 8), Math.round(30 + r() * 8), Math.round(22 + r() * 8)] };
  });
}
/** Tread weight each 5 min of the last 8 hours, g/m. */
export function treadWeight(pid, m) {
  const S = SPEC[pid].tread, r = rng('tyb-tw-' + pid + m.id), out = [];
  for (let i = 0; i <= 96; i++) { const t = NOW_MIN - 480 + i * 5, w = S.w + (r() - 0.5) * (S.hi - S.lo) * 0.36 + Math.sin(i / 9) * (S.hi - S.lo) * 0.06; out.push({ name: clock(t), t, v: m.state === 'run' || i < 80 ? Math.round(w) : null }); }
  return out;
}
/** Tread splice length of each cut, the last 8 hours (each 5 min). */
export function spliceTrend(pid, m) {
  const r = rng('tyb-sp-' + pid + m.id), bad = pid === 'CHN' && m.id === 'EX-01', out = [];
  for (let i = 0; i <= 96; i++) { const t = NOW_MIN - 480 + i * 5; out.push({ name: clock(t), t, v: r1(bad && t >= BLADE ? 8.6 + r() * 0.8 : 3.6 + r() * 0.9, 1) }); }
  return out;
}
/** Each calender with its cord, gauge, cord ends, speed and the tension spread across the width. */
export function calenders(pid) {
  const S = SPEC[pid];
  return assets(pid).filter(a => a.type === 'calender').map((a, i) => {
    const r = rng('tyb-cal-' + pid + a.id), [kind, k, cord, ends, gauge] = S.cal[i % S.cal.length], on = a.state === 'run', bad = pid === 'SND' && a.id === 'CAL-02';
    return { ...a, kind, k, cord, ends: r1(ends + (r() - 0.5) * 0.6, 1), endsSpec: ends, gauge: r1(gauge + (r() - 0.5) * 0.012, 3), gaugeSpec: gauge, mpm: on ? Math.round(k === 'steel' ? 22 + r() * 8 : 38 + r() * 10) : 0,
      spread: bad ? 14 : r1(3.4 + r() * 2.2, 1), weak: bad ? 3 : null, rollT: [Math.round(88 + r() * 6), Math.round(92 + r() * 6), Math.round(92 + r() * 6), Math.round(86 + r() * 6)], rollM: Math.round(280 + r() * 900) };
  });
}
/** Cord tension at 24 places across the width (6 let-off brakes, 4 places each), cN. A weak brake gives low tension on its places. */
export function tensionWidth(pid, m) {
  const r = rng('tyb-tn-' + pid + m.id), base = m.k === 'steel' ? 1200 : 450, half = m.spread / 100 / 2;
  const v = Array.from({ length: 24 }, (_, i) => { const b = Math.floor(i / 4) + 1; return base * (1 + (r() - 0.5) * half * 1.2 + (m.weak === b ? -half * 1.6 : 0) + (m.weak && b === m.weak + 1 && i % 4 === 0 ? -half * 0.6 : 0)); });
  const mean = v.reduce((s, x) => s + x, 0) / v.length, mx = Math.max(...v), mn = Math.min(...v), sc = (m.spread / 100) / ((mx - mn) / mean);   // scale to the spread
  return v.map((x, i) => ({ name: `${i + 1}`, brake: Math.floor(i / 4) + 1, v: Math.round(mean + (x - mean) * sc), mean: Math.round(mean) }));
}
/** Each bead line with the wire, the apex, rings each hour and wire breaks. */
export function beads(pid) {
  const S = SPEC[pid];
  return assets(pid).filter(a => a.type === 'bead').map(a => {
    const r = rng('tyb-bd-' + pid + a.id), on = a.state === 'run', brk = pid === 'PNE' && a.id === 'BD-02';
    return { ...a, wire: S.bead[0], apex: S.bead[1], perH: on ? Math.round(S.beadH * (0.9 + r() * 0.12)) : 0, today: Math.round(S.beadH * (brk ? 11.4 : 12 + r() * 1.6)),
      breaks: brk ? 3 : Math.floor(r() * 2), wireT: r1(1.4 + r() * 0.6, 1), scrap: r1(0.3 + r() * 0.4 + (brk ? 0.5 : 0), 1), stock: brk ? 46 : Math.round(90 + r() * 60) };
  });
}

/* ---------------------------------------------------------------- curing ---------------------------------------------------------------- */
const PHASES = [['Shaping', 0, 0.03], ['Steam', 0.03, 0.39], ['Nitrogen', 0.39, 0.91], ['Exhaust', 0.91, 0.96], ['Vacuum and open', 0.96, 1]];
/** The steps of the cure recipe of a plant: [name, start min, end min]. */
export const phases = pid => PHASES.map(([n, a, b]) => [n, r1(PLANT[pid].cure * a, 1), r1(PLANT[pid].cure * b, 1)]);
/** Each curing press with its row, bladder life, steam and nitrogen for each cure and the step of the cure now. */
export function presses(pid) {
  const C = SPEC[pid].cure, cure = PLANT[pid].cure;
  return assets(pid).filter(a => a.type === 'press').map((a, i) => {
    const r = rng('tyb-cp-' + pid + a.id), n = i + 1, row = Math.ceil(n / 20), leak = pid === 'CHN' && a.id === 'CP-114', on = a.state === 'run';
    const used = leak ? 412 : Math.round(C.life * Math.pow(r(), 0.9) * 0.98), el = r1(r() * cure, 1), step = phases(pid).find(p => el >= p[1] && el < p[2])?.[0] || 'Steam';
    return { ...a, n, row, used, life: C.life, lifePct: Math.round((used / C.life) * 100), leak,
      steam: on ? (leak ? 24.8 : r1(C.steam * (0.965 + r() * 0.07), 1)) : null, n2: on ? r1(C.n2 * (leak ? 1.12 : 0.95 + r() * 0.1), 2) : null,
      platen: on ? r1(C.platen + (r() - 0.5) * 1.6, 1) : null, drop: leak ? 0.6 : r1(0.02 + r() * 0.07, 2), el: on ? (leak ? r1(cure * 0.62, 1) : el) : null, step: on ? (leak ? 'Nitrogen' : step) : null,
      today: Math.round((840 / (cure + 1.6)) * (on ? 0.9 + r() * 0.08 : 0.4 + r() * 0.3)) };
  });
}
/** Bladder pressure and temperatures of one cure against the recipe, about 70 points. */
export function cureCurve(pid, m) {
  const C = SPEC[pid].cure, cure = PLANT[pid].cure, ph = phases(pid), r = rng('tyb-cc-' + pid + m.id), N = 70, out = [];
  for (let i = 0; i < N; i++) {
    const t = (cure * i) / (N - 1), s = ph.find(p => t >= p[1] && t <= p[2])?.[0] || 'Vacuum and open', n2a = ph[2][1], n2b = ph[2][2];
    const pr = s === 'Shaping' ? 1 : s === 'Steam' ? C.steamP : s === 'Nitrogen' ? C.n2P : s === 'Exhaust' ? C.n2P * (1 - (t - ph[3][1]) / (ph[3][2] - ph[3][1])) : 0;
    const inT = s === 'Shaping' ? 110 : s === 'Steam' ? 140 + 58 * Math.min(1, (t - ph[1][1]) / (cure * 0.06)) : s === 'Nitrogen' ? 198 - 14 * ((t - n2a) / (n2b - n2a)) : s === 'Exhaust' ? 176 : 150;
    const drop = m.leak && s === 'Nitrogen' ? m.drop * ((t - n2a) / (n2b - n2a)) : 0;
    out.push({ name: nfx(t), t, rp: r1(pr, 2), p: r1(Math.max(0, pr - drop + (pr ? (r() - 0.5) * 0.08 : 0)), 2), rT: r1(inT, 1), T: r1(inT - (m.leak && s === 'Nitrogen' ? 7 * ((t - n2a) / (n2b - n2a)) : 0) + (r() - 0.5) * 0.8, 1),
      plat: r1(C.platen + (r() - 0.5) * 0.8, 1), step: s });
  }
  return out;
}
const nfx = t => (Math.round(t * 10) / 10).toFixed(1);
/** Steam for each cure of CP-114 against its row in the last 30 hours (each 30 min). */
export function steamRamp(pid, m) {
  const C = SPEC[pid].cure, r = rng('tyb-sr-' + pid + m.id), out = [];
  for (let i = 0; i <= 60; i++) { const t = NOW_MIN - 1800 + i * 30, f = i / 60; out.push({ name: clock(t), v: r1(m.leak ? 21.0 + 3.8 * Math.pow(f, 1.3) + (r() - 0.5) * 0.3 : (m.steam || C.steam) + (r() - 0.5) * 0.4, 1), row: r1(C.steam + (r() - 0.5) * 0.2, 1) }); }
  if (m.leak) out[out.length - 1].v = 24.8;
  return out;
}

/* ---------------------------------------------------------------- compound quality ---------------------------------------------------------------- */
/** The last n final batches of a plant with dump temperature, Mooney and rheometer results. At Oragadam the last 9 batches of MX-01 run hot and are on hold. */
export function qBatches(pid, n = 40) {
  const S = SPEC[pid], r = rng('tyb-qb-' + pid), fin = mixers(pid).filter(m => m.fin), out = [], trip = pid === 'SND' ? NOW_MIN - 12 : null;
  for (let i = 0; i < n; i++) {
    const t = NOW_MIN - 16 - (n - 1 - i) * 16, k = pid === 'CHN' ? i - (n - 9) : -1, hot = k >= 0;
    let mx = pid === 'CHN' ? fin[0] : fin[i % fin.length]; if (trip && mx.id === 'MX-03' && t > trip) mx = fin[0];
    const dump = hot ? r1(116 + k + (k && k < 8 ? (r() - 0.5) * 0.5 : 0), 1) : r1(S.dumpF - 1.5 + r() * 3, 1);
    const ml = hot ? r1(58 + (5 * k) / 8 + (k && k < 8 ? (r() - 0.5) * 0.3 : 0), 1) : r1(S.mBase - 1.6 + r() * 3.2 + (dump - S.dumpF) * 0.25, 1);
    const tripB = trip && mx.id === 'MX-03' && t > trip - 16 && t <= trip;
    out.push({ id: `${pid === 'CHN' ? 'B' : pid === 'SND' ? 'S' : 'P'}-${24380 + i}`, t, name: clock(t), mixer: mx.id, comp: S.compF[0], dump, ml,
      mh: r1(17.8 + (r() - 0.5) * 0.7 + (hot ? 0.1 * k : 0), 2), mn: r1(2.1 + (r() - 0.5) * 0.2 + (hot ? 0.04 * k : 0), 2), ts2: r1(2.05 + (r() - 0.5) * 0.14 - (hot ? 0.05 * k : 0), 2), t90: r1(7.4 + (r() - 0.5) * 0.34 - (hot ? 0.08 * k : 0), 2),
      hold: hot || tripB, why: hot ? 'Made after CH-02 stopped · rheometer check' : tripB ? 'In the mixer at the trip' : '', after: hot });
  }
  return out;
}
/** Rheometer cure curve (MDR at 160 °C): torque against time for a batch and the golden batch. */
export function rheoCurve(b) {
  const g = { mn: 2.1, mh: 17.8, ts2: 2.05, t90: 7.4 }, f = (x, t) => { const t50 = (x.ts2 + x.t90) / 2 - 0.4, w = (x.t90 - x.ts2) / 4.4; return x.mn + (x.mh - x.mn) / (1 + Math.exp(-(t - t50) / w)); };
  return Array.from({ length: 41 }, (_, i) => { const t = i * 0.25; return { name: t.toFixed(2).replace(/0$/, ''), g: r1(f(g, t), 2), v: r1(f(b, t), 2) }; });
}
/** Batch-off and mixer jacket water each 10 min from 06:00. At Oragadam both rise 4 °C after CH-02 stopped at 11:20. */
export function waterTrend(pid) {
  const r = rng('tyb-wt-' + pid), out = [];
  for (let t = 360; t <= NOW_MIN; t += 10) { const d = pid === 'CHN' && t > CH_STOP ? 4 * Math.min(1, (t - CH_STOP) / 40) : 0;
    out.push({ name: clock(t), t, bo: r1(18 + d + (r() - 0.5) * 0.4, 1), jk: r1(24 + d + (r() - 0.5) * 0.4, 1) }); }
  return out;
}
