/* Navya Tyres boards, part D: the power network, power quality, demand forecast and renewables.
   Uses the plant values of tyre.js (contract kVA, max demand, PF, THD, solar, PPA, kWh a day) and its machines (assets()).
   Demand and the single line diagram follow the max demand (kVA); renewables and carbon follow the energy of the day (kWh). Every number is a demo value. */
import { PLANTS, PLANT, GROUP, END_USE, TOD, assets, rng, r1, pad } from './tyre.js';

export const NOW_H = 14.5;              // the time the boards show as "now" (IST)
export const NOW_I = NOW_H * 4;         // index of the 15-min block of "now"
export const GRID_CO2 = 0.71;           // kg CO₂e for each kWh of grid power (CEA, India grid)
export const STEAM_CO2 = 0.19;          // kg CO₂e for each kg of steam: gas-fired boilers, 3.35 MJ of fuel for each kg, 56.1 kg CO₂ for each GJ
export const DIESEL_CO2 = 2.68;         // kg CO₂ for each litre of diesel
export const DIESEL_RS = 92;            // ₹ for each litre of diesel
export const DEMAND_RS = 550;           // ₹ for each kVA of billed demand in a month (demo tariff)
export const PF_BAND = 0.98;            // PF incentive band: 0.98 and above
export const IEEE = { thdV: 5, tdd: 8, lim: n => (n < 11 ? 7 : n < 17 ? 3.5 : n < 23 ? 2.5 : 1) };   // IEEE 519, bus up to 69 kV, Isc/IL 20 to 50
/* Grid supply of each plant: utility, incomer kV, HT bus kV, main power transformer kVA (0: no main transformer). */
export const SUPPLY = { CHN: { util: 'TNPDCL', kv: 110, ht: 11, ptr: 25000 }, SND: { util: 'UGVCL', kv: 66, ht: 11, ptr: 20000 }, PNE: { util: 'MSEDCL', kv: 22, ht: 22, ptr: 0 } };
export const PPA_KIND = { CHN: 'Wind · Tamil Nadu open access', SND: 'Wind-solar hybrid · Gujarat open access', PNE: 'No PPA' };
const sumBy = (l, f) => l.reduce((s, x) => s + f(x), 0);

/* ---------------- solar and PPA by the hour ---------------- */
export const solarCurve = h => (h < 6.2 || h > 18.3 ? 0 : Math.max(0, Math.sin(((h - 6.2) / 12.1) * Math.PI)) ** 1.25);
const SOLAR_AREA = Array.from({ length: 96 }, (_, i) => solarCurve(i / 4 + 0.125)).reduce((s, v) => s + v, 0) / 4;   // hours at full output
/** Solar kW of a plant at hour h (decimal). The day sums to solarDay. */
export const solarKw = (P, h) => Math.round((P.solarDay / SOLAR_AREA) * solarCurve(h));
/** RE PPA kW at hour h: wind is higher in the afternoon and evening. The day sums to ppaDay. */
export const ppaKw = (P, h) => Math.round((P.ppaDay / 24) * (1 + 0.32 * Math.sin(((h - 10) / 24) * 2 * Math.PI)));

/* ---------------- demand of today in 15-min blocks ---------------- */
/* Plant load as a share of (max demand × PF), by hour. Three shifts: dips at 06:00, 14:00 and 22:00.
   Sanand: MX-03 tripped at 14:18; MX-04 stops 17:00 to 19:00 for a compound change; MX-02 and MX-04 start at 19:00. */
const SHAPE = {
  CHN: [0.88, 0.87, 0.87, 0.86, 0.86, 0.87, 0.82, 0.88, 0.9, 0.91, 0.91, 0.9, 0.89, 0.87, 0.83, 0.89, 0.9, 0.91, 0.92, 0.94, 0.93, 0.92, 0.84, 0.87],
  SND: [0.86, 0.86, 0.85, 0.85, 0.85, 0.86, 0.8, 0.84, 0.85, 0.86, 0.86, 0.85, 0.84, 0.83, 0.78, 0.8, 0.8, 0.72, 0.72, 0.95, 0.95, 0.94, 0.88, 0.9],
  PNE: [0.86, 0.85, 0.85, 0.84, 0.84, 0.85, 0.8, 0.88, 0.9, 0.91, 0.91, 0.9, 0.89, 0.88, 0.84, 0.89, 0.9, 0.9, 0.91, 0.93, 0.92, 0.91, 0.83, 0.86],
};
export const shapeAt = (pid, h) => { const s = SHAPE[pid], a = s[Math.floor(h) % 24], b = s[(Math.floor(h) + 1) % 24]; return a + (b - a) * (h % 1); };
/** Plant load kW at hour h (forecast basis): max demand × PF × shape. */
export const loadKw = (P, h) => P.md * P.pf * shapeAt(P.id, h);
/* Sanand 19:00: MX-02 and MX-04 start in the same block. kVA of the blocks 19:00 and 19:15, as planned and staggered by 10 min. */
export const SND_START = { before: { 76: 13900, 77: 12720 }, after: { 76: 13050, 77: 13090 } };
/** 96 blocks of today: measured kVA to now, forecast with its band after now, and the staggered plan. pid empty: sum of the plants. */
export function forecast(pid) {
  if (!pid) {
    const all = PLANTS.map(p => forecast(p.id));
    return all[0].map((d, i) => { const s = k => all.reduce((t, f) => t + (f[i][k] ?? 0), 0);
      return { ...d, act: d.act == null ? null : s('act'), fc: d.fc == null ? null : s('fc'), after: d.after == null ? null : s('after'), band: d.band ? [s('lo'), s('hi')] : null, lo: d.lo == null ? null : s('lo'), hi: d.hi == null ? null : s('hi'), solar: s('solar'), cd: GROUP.kva }; });
  }
  const P = PLANT[pid], r = rng('tyd-fc-' + pid);
  return Array.from({ length: 96 }, (_, i) => {
    const h = i / 4, sol = solarKw(P, h + 0.125), base = Math.round((loadKw(P, h) - sol) / P.pf), nz = 0.99 + r() * 0.02, na = 0.975 + r() * 0.05;
    let fc = Math.round(base * nz), after = fc;
    if (pid === 'SND' && SND_START.before[i]) { fc = SND_START.before[i]; after = SND_START.after[i]; }
    const past = i <= NOW_I, w = 0.03 + Math.max(0, h - NOW_H) * 0.0012;
    const act = past ? (i === NOW_I ? network(pid).kva : Math.round(base * na)) : null;
    return { i, h, name: `${pad(Math.floor(h))}:${pad((i % 4) * 15)}`, act, fc: past ? null : fc, after: past ? null : after, band: past ? null : [Math.round(fc * (1 - w)), Math.round(fc * (1 + w))],
      lo: past ? null : Math.round(fc * (1 - w)), hi: past ? null : Math.round(fc * (1 + w)), solar: sol, cd: P.kva, tod: TOD[P.st](h) };
  });
}
/** Demand now (kVA) at the incomer: the measured value of the present block. */
export const demandNow = pid => forecast(pid)[NOW_I].act;
/** Peak of the forecast after now: { fc, name, h }. key: 'fc' as planned, 'after' with the stagger. */
export const fcPeak = (data, key = 'fc') => data.filter(d => d[key] != null).reduce((a, d) => (d[key] > a[key] ? d : a), { [key]: 0 });

/* ---------------- the network: feeders and transformers ---------------- */
const PF = { mix: 0.95, ext: 0.93, cal: 0.92, build: 0.88, cure: 0.84, boil: 0.86, n2: 0.87, ac: 0.89, cool: 0.9, ch: 0.9, ct: 0.85, light: 0.93 };
export const FEED = { ext: ['Extruders', ['extruder']], cal: ['Calenders and bead', ['calender', 'bead']], build: ['Building machines', ['builder']], cure: ['Curing press hydraulics', ['press']],
  boil: ['Boilers and feed pumps', ['boiler']], n2: ['Nitrogen generators', ['n2']], ac: ['Air compressors', ['ac']], cool: ['Chillers and towers', ['ch', 'ct']], ch: ['Chillers', ['ch']], ct: ['Cooling towers', ['ct']], light: ['Lighting and HVAC', []] };
/* Which transformer feeds which load. A mixer id is a mixer drive (415 V VFD); a key is an LT feeder (415 V). All transformers are 11/0.433 kV (22/0.433 kV at Chakan). */
const MAP = {
  CHN: [['TR-01', ['MX-01', 'MX-02']], ['TR-02', ['MX-03', 'MX-04']], ['TR-03', ['build', 'cure', 'boil', 'light']], ['TR-04', ['ext', 'cal', 'n2']], ['TR-05', ['ac', 'cool']], ['TR-06', ['MX-05', 'MX-06']]],
  SND: [['TR-01', ['MX-01', 'MX-02']], ['TR-02', ['ext', 'cal', 'build']], ['TR-03', ['MX-03', 'MX-04', 'MX-05', 'ac', 'ch', 'ct']], ['TR-04', ['cure', 'n2']], ['TR-05', ['boil', 'light']]],
  PNE: [['TR-01', ['MX-01', 'MX-02']], ['TR-02', ['MX-03', 'MX-04']], ['TR-03', ['ext', 'cal', 'build']], ['TR-04', ['cure', 'boil', 'n2', 'ac', 'cool', 'light']]],
};
const FIX = { 'SND/TR-03': { load: 88, oil: 79, thd: 7.6, wdg: 94, dga: 'Watch · H₂ 140 ppm' } };   // the hot transformer of the alert
const FEED_NOTE = { 'CHN/cool': ['warn', 'CH-02 stopped on low refrigerant pressure at 11:20'], 'PNE/ac': ['bad', 'AC-02 tripped on 109 °C discharge. AC-03 at 96 %'], 'SND/ct': ['warn', 'On TR-03. Move to TR-02 to unload TR-03'] };
const trLoss = (rated, kva) => rated * (0.0016 + 0.0095 * (kva / rated) ** 2);
const NW = {};
/** The network of one plant now (14:30): feeders, transformers, solar, DG, losses, grid kW and kVA. Grid kVA = demand now. */
export function network(pid) {
  if (NW[pid]) return NW[pid];
  const P = PLANT[pid], S = SUPPLY[pid], list = assets(pid), r = rng('tyd-nw-' + pid), by = id => list.find(m => m.id === id);
  const L = Math.round(loadKw(P, NOW_H)), solar = solarKw(P, NOW_H), sh = Object.fromEntries(END_USE[P.seg]);
  const rated = types => sumBy(list.filter(m => types.includes(m.type)), m => m.rated), rE = rated(['extruder']), rC = rated(['calender', 'bead']), ec = sh['Extrusion and calendering'];
  const share = { ext: (ec * rE) / (rE + rC), cal: (ec * rC) / (rE + rC), build: sh['Building machines'], cure: sh['Curing presses · hydraulics'], ac: sh['Compressed air'], cool: sh['Chillers and cooling towers'],
    ch: sh['Chillers and cooling towers'] * 0.8, ct: sh['Chillers and cooling towers'] * 0.2, n2: sh['Nitrogen generation'], light: sh['Lighting, HVAC and other'] * 0.65, boil: sh['Lighting, HVAC and other'] * 0.35 };
  const items = MAP[pid].flatMap(([tr, l]) => l.map(k => ({ tr, k })));
  const mix = items.filter(x => x.k.startsWith('MX-')).map(x => ({ ...x, m: by(x.k) })), mixAsset = sumBy(mix, x => x.m.kw);
  const used = items.filter(x => !x.k.startsWith('MX-')).map(x => x.k), shareSum = sumBy(used, k => share[k]), mixShare = sh['Mixing · Banbury motors'] / (shareSum + sh['Mixing · Banbury motors']);
  let losses = L * 0.012, feeds = [];
  for (let pass = 0; pass < 3; pass++) {
    const net = L - losses, kMix = Math.min(1.15, Math.max(0.8, (net * mixShare) / mixAsset));
    const mixKw = sumBy(mix, x => Math.min(x.m.rated * 0.95, x.m.kw * kMix)), rest = net - mixKw;
    feeds = items.map(({ tr, k }) => {
      if (k.startsWith('MX-')) { const m = by(k), kw = Math.round(Math.min(m.rated * 0.95, m.kw * kMix));
        return { k, id: k, tr, name: `${k} · ${m.label}`, short: k, mixer: true, m, kw, pf: PF.mix, v: 415, rated: m.rated, n: 1, run: ['run', 'idle'].includes(m.state) ? 1 : 0, state: m.state,
          sev: m.state === 'trip' ? 'bad' : null, note: m.state === 'trip' ? 'Tripped on low rotor seal oil pressure' : m.state === 'pm' ? 'Planned stop · isolated' : m.state === 'idle' ? 'Idle · power on' : null, open: ['trip', 'pm', 'stop'].includes(m.state) }; }
      const [name, types] = FEED[k], a = list.filter(m => types.includes(m.type)), kw = Math.round((rest * share[k]) / shareSum), fn = FEED_NOTE[`${pid}/${k}`];
      return { k, id: k, tr, name, short: name, kw, pf: PF[k], v: 415, rated: Math.round(Math.max(sumBy(a, m => m.rated), kw * 1.3) * (k === 'light' ? 1 : 1.1)), machines: a,
        n: a.length, run: a.filter(m => ['run', 'idle'].includes(m.state)).length, sev: fn ? fn[0] : a.some(m => m.state === 'trip') ? 'bad' : null, note: fn ? fn[1] : a.some(m => m.state === 'trip') ? `${a.find(m => m.state === 'trip').id} tripped` : null };
    });
    /* the fixed transformer load of the alert: scale its feeders to it, and the other feeders so that the plant load stays the same */
    const fx = FIX[`${pid}/${MAP[pid].find(([t]) => FIX[`${pid}/${t}`])?.[0]}`], fxTr = fx && MAP[pid].find(([t]) => FIX[`${pid}/${t}`])[0];
    if (fx) { const tr = by(fxTr), on = feeds.filter(f => f.tr === fxTr), off = feeds.filter(f => f.tr !== fxTr), want = (fx.load / 100) * tr.rated * P.pf, has = sumBy(on, f => f.kw), other = sumBy(off, f => f.kw);
      on.forEach(f => { f.kw = Math.round(f.kw * (want / has)); }); off.forEach(f => { f.kw = Math.round(f.kw * ((net - want) / other)); }); }
    const trs0 = MAP[pid].map(([id]) => { const sec = feeds.filter(f => f.tr === id), kw = sumBy(sec, f => f.kw), drive = sec.every(f => f.mixer), pf = drive ? PF.mix : P.pf; return { id, kw, kva: kw / pf, rated: by(id).rated }; });
    losses = sumBy(trs0, t => trLoss(t.rated, t.kva)) + (S.ptr ? trLoss(S.ptr, (L - solar) / P.pf) * 0.5 : 0);
  }
  feeds.forEach(f => { f.kva = Math.round(f.kw / f.pf); f.kvar = Math.round(Math.sqrt(f.kva ** 2 - f.kw ** 2)); f.amps = Math.round((f.kw * 1000) / (Math.sqrt(3) * f.v * f.pf)); f.pct = Math.round((f.kw / f.rated) * 100); });
  const trs = MAP[pid].map(([id], i) => {
    const m = by(id), sec = feeds.filter(f => f.tr === id), kw = sumBy(sec, f => f.kw), drive = sec.every(f => f.mixer), pf = drive ? PF.mix : P.pf, kva = Math.round(kw / pf), load = Math.round((kva / m.rated) * 100), fx = FIX[`${pid}/${id}`];
    const thd = fx ? fx.thd : r1(drive || sec.some(f => f.mixer) ? Math.min(P.thd * (0.98 + r() * 0.06), 7.4) : P.thd * (0.5 + r() * 0.25), 1), oil = fx ? fx.oil : Math.round(30 + load * 0.42 + r() * 3);
    return { ...m, kw: kva, load, kvaLoad: kva, kwLoad: kw, pf, drive, lv: 415, thd, oil, wdg: fx ? fx.wdg : Math.round(oil + 9 + load * 0.06), loss: r1(trLoss(m.rated, kva), 1), tap: 3 + Math.floor(r() * 3), ageY: 3 + Math.floor(r() * 12),
      dga: fx ? fx.dga : 'Normal', feeds: sec, apfc: !drive, note: fx ? m.note : null, sev: fx ? 'warn' : null, sec: i };
  });
  const trLossKw = sumBy(trs, t => t.loss), ptrLoss = S.ptr ? r1(trLoss(S.ptr, (L - solar) / P.pf) * 0.5, 1) : 0;
  const fkw = sumBy(feeds, f => f.kw), load = fkw + Math.round(trLossKw + ptrLoss), grid = load - solar, kva = Math.round(grid / P.pf);
  const kvarNeed = sumBy(feeds, f => f.kvar) - fkw * Math.tan(Math.acos(P.pf)), dg = dgSets(pid);
  return (NW[pid] = { P, S, feeds, trs, solar, load, grid, kva, losses: r1(trLossKw + ptrLoss, 0), trLossKw: r1(trLossKw, 0), ptrLoss, apfcKvar: Math.round(kvarNeed), ppa: ppaKw(P, NOW_H), dg,
    v: S.ht === 11 ? [11.06, 11.02, 10.97] : [22.1, 22.04, 21.95], invN: Math.round(P.solar / 250) });
}

/* ---------------- DG sets ---------------- */
const DG_SIZES = [1010, 1250, 1500, 2000, 2250, 2500];
/** DG sets of a plant: standby with AMF, run hours and diesel of the month, tank, cost for each kWh. */
export function dgSets(pid) {
  const P = PLANT[pid], r = rng('tyd-dg-' + pid);
  return assets(pid).filter(a => a.type === 'dg').map((a, i) => { const kva = DG_SIZES.reduce((b, s) => (Math.abs(s - a.rated * 1.25) < Math.abs(b - a.rated * 1.25) ? s : b), DG_SIZES[0]);
    const hoursM = r1(2 + r() * (pid === 'CHN' ? 10 : 6), 1), load = Math.round(36 + r() * 30), kwhM = Math.round(hoursM * kva * 0.8 * (load / 100)), sfc = r1(0.255 + (70 - load) * 0.0016 + r() * 0.01, 3);
    const litresM = Math.round(kwhM * sfc), cost = r1(sfc * DIESEL_RS + 1.6, 1);
    return { ...a, kva, load, hoursM, kwhM, sfc, litresM, cost, tank: Math.round(pid === 'SND' && i === 1 ? 38 : 62 + r() * 32), lastTest: `${2 + i * 3 + Math.floor(r() * 2)} days ago`, starts: Math.max(1, Math.round(hoursM / 1.8)), grid: P.rate }; });
}

/* ---------------- power quality ---------------- */
const HSH = { 3: 0.16, 5: 0.66, 7: 0.42, 11: 0.21, 13: 0.15, 17: 0.08, 19: 0.06, 23: 0.04, 25: 0.03 };
/** Power quality at the HT bus of a plant: voltage of each phase, unbalance, frequency, THD and harmonics by order against IEEE 519. */
export function powerQuality(pid) {
  const P = PLANT[pid], N = network(pid), r = rng('tyd-pq-' + pid), hot = [...N.trs].sort((a, b) => b.thd - a.thd)[0];
  const harm = (thd, seed) => { const q = rng(seed); return Object.entries(HSH).map(([n, f]) => ({ name: `H${n}`, n: +n, v: r1(f * thd * (0.92 + q() * 0.16), 2), lim: IEEE.lim(+n) })); };
  return { v: N.v, unbal: r1(0.5 + r() * 0.9 + (pid === 'SND' ? 0.4 : 0), 1), freq: r1(49.94 + r() * 0.08, 2), pf: P.pf, thdI: P.thd, tdd: r1(P.thd * 0.86, 1), thdV: r1(P.thd * 0.38, 1),
    harm: harm(P.thd, 'tyd-h-' + pid), hot, harmTr: harm(hot.thd * 1.08, 'tyd-ht-' + pid) };
}
/** Voltage dips of the last 14 days at the HT bus: mixer motor starts and grid dips. */
export function dips(pid) {
  const P = PLANT[pid], r = rng('tyd-dip-' + pid), mixers = assets(pid).filter(m => m.type === 'mixer'), out = [];
  for (let d = 13; d >= 0; d--) { const n = 2 + Math.floor(r() * (P.mixer + 1));
    for (let j = 0; j < n; j++) { const grid = r() < 0.14, mx = mixers[Math.floor(r() * mixers.length)], hh = Math.floor(r() * 24), mm = Math.floor(r() * 60), two = !grid && r() < 0.12;
      const depth = grid ? r1(9 + r() * 16, 1) : r1((two ? 7.4 : 3.2) + r() * 3.4, 1);
      if (d === 0 && hh * 60 + mm > NOW_H * 60) continue;
      out.push({ d, hh, mm, sort: (13 - d) * 1440 + hh * 60 + mm, cause: grid ? 'Grid dip · upstream line fault' : two ? `${mx.id} and ${mixers[(mixers.indexOf(mx) + 1) % mixers.length].id} start together` : `${mx.id} start`, mixer: !grid, two,
        depth, ms: Math.round(grid ? 80 + r() * 220 : 180 + r() * 520), stop: depth > 12 && r() < 0.6 }); } }
  return out.sort((a, b) => b.sort - a.sort);
}

/* ---------------- APFC panels and PF ---------------- */
/** APFC panels of a plant: one on each 415 V section, 8 steps. Chakan APFC-2 step 5 contactor has failed: PF 0.976. */
export function apfc(pid) {
  const P = PLANT[pid], N = network(pid), secs = N.trs.filter(t => t.apfc);
  return secs.map((t, i) => { const step = Math.round((t.rated * 0.32) / 8 / 25) * 25, need = Math.max(0, sumBy(t.feeds, f => f.kvar) - t.kwLoad * Math.tan(Math.acos(0.99)));
    const on = Math.max(1, Math.min(7, Math.round(need / step))), fail = pid === 'PNE' && i === secs.length - 1 ? 4 : -1;
    const steps = Array.from({ length: 8 }, (_, s) => (s === fail ? 'fail' : s < on + (fail >= 0 && fail < on ? 1 : 0) ? 'on' : 'off'));
    return { id: `APFC-${i + 1}`, tr: t.id, step, steps, kvar: steps.filter(x => x === 'on').length * step, fail: fail >= 0 }; });
}
/** PF of each day, last 30 days. Chakan: step 5 failed 9 days ago, PF from 0.985 to 0.976. */
export function pfDays(pid, now = Date.now()) {
  const K = pid ? PLANT[pid] : GROUP, r = rng('tyd-pf-' + (pid || 'all'));
  return Array.from({ length: 30 }, (_, i) => { const t = now - (29 - i) * 864e5, late = i >= 21; let pf = K.pf + (r() - 0.5) * 0.006;
    if (pid === 'PNE') pf = late ? 0.976 + (r() - 0.5) * 0.004 : 0.985 + (r() - 0.5) * 0.004;
    if (!pid) pf = GROUP.pf + (r() - 0.5) * 0.004 + (late ? -0.001 : 0.001);
    return { t, pf: r1(Math.min(0.998, pf), 3), md: Math.round((pid ? K.md : GROUP.md) * (i === 17 ? 1 : 0.88 + r() * 0.09)) }; });
}
/** Money of the PF clause a month: 1 % of the energy charge at PF 0.98 and above (demo tariff rule). Negative: incentive lost. */
export const pfMoney = P => r1(((P.kwhDay * 30 * P.rate) / 1e5) * 0.01 * (P.pf >= PF_BAND ? 1 : -1), 2);

/* ---------------- renewables and carbon ---------------- */
/** Hours of a typical day (energy basis): plant load, solar, RE PPA and grid kW. The day sums to kWh a day, solar and PPA of tyre.js. */
export function reHours(pid) {
  const list = pid ? [PLANT[pid]] : PLANTS;
  return Array.from({ length: 24 }, (_, h) => { const row = { h, name: `${pad(h)}:00`, load: 0, sol: 0, ppa: 0, grid: 0 };
    list.forEach(P => { const sh = SHAPE[P.id], avg = sh.reduce((s, v) => s + v, 0) / 24, load = (P.kwhDay / 24) * (sh[h] / avg), sol = (P.solarDay / SOLAR_AREA) * (sumBy([0, 1, 2, 3], q => solarCurve(h + q / 4 + 0.125)) / 4), ppa = ppaKw(P, h + 0.5);
      row.load += load; row.sol += sol; row.ppa += ppa; row.grid += load - sol - ppa; });
    ['load', 'sol', 'ppa', 'grid'].forEach(k => { row[k] = Math.round(row[k]); });
    row.peak = pid ? TOD[PLANT[pid].st](h) > 1 : false; row.off = pid ? TOD[PLANT[pid].st](h) < 1 : false; return row; });
}
/** 30 days of energy by source (kWh) for a plant or the group, with the renewable share and carbon for each tyre. */
export function reDays(pid, now = Date.now()) {
  const list = pid ? [PLANT[pid]] : PLANTS;
  return Array.from({ length: 30 }, (_, i) => { const t = now - (29 - i) * 864e5, row = { t, tot: 0, sol: 0, ppa: 0, grid: 0, co2: 0, tyres: 0 };
    list.forEach(P => { const r = rng(`tyd-red-${P.id}-${i}`), tot = P.kwhDay * (0.95 + r() * 0.08), sol = i === 29 ? P.solarDay : P.solarDay * (0.62 + r() * 0.46), ppa = i === 29 ? P.ppaDay : P.ppaDay * (0.55 + r() * 0.8);
      const tyres = P.tyres * (0.94 + r() * 0.08), steam = P.steamTpd * 1000 * (tot / P.kwhDay);
      row.tot += tot; row.sol += sol; row.ppa += ppa; row.grid += tot - sol - ppa; row.tyres += tyres; row.co2 += (tot - sol - ppa) * GRID_CO2 + steam * STEAM_CO2; });
    if (i === 29) { row.tot = sumBy(list, P => P.kwhDay); row.grid = row.tot - row.sol - row.ppa; }
    return { ...row, re: r1(((row.sol + row.ppa) / row.tot) * 100, 1), perTyre: r1(row.co2 / row.tyres, 2), perKg: r1(row.co2 / (row.tyres * (sumBy(list, P => P.kg * P.tyres) / sumBy(list, P => P.tyres))), 3) }; });
}
/** Carbon of one plant for a day: Scope 1 (steam fuel and DG diesel) and Scope 2 (grid power after solar and the RE PPA), and for each tyre and each kg. */
export function carbon(P) {
  const grid = P.kwhDay - P.solarDay - P.ppaDay, s2 = (grid * GRID_CO2) / 1000, steam = (P.steamTpd * 1000 * STEAM_CO2) / 1000, dgL = sumBy(dgSets(P.id), d => d.litresM) / 30, dg = (dgL * DIESEL_CO2) / 1000;
  const s1 = steam + dg, all = s1 + s2, noRe = ((P.kwhDay * GRID_CO2) / 1000) + s1;
  return { id: P.id, name: P.name, grid, s1, s2, steam, dg, all, noRe, perTyre: (all * 1000) / P.tyres, perTyreNoRe: (noRe * 1000) / P.tyres, perKg: (all * 1000) / (P.tyres * P.kg),
    tPower: (s2 * 1000) / P.tyres, tSteam: (steam * 1000) / P.tyres, tDg: (dg * 1000) / P.tyres, avoided: ((P.solarDay + P.ppaDay) * GRID_CO2) / 1000 };
}
