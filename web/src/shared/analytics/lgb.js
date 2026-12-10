/* L.G. Balakrishnan & Bros (LGB) group data for the power, utilities and vision boards.
   Plant names and places are from the LGB annual reports. Every number is a demo value, made to look real.
   One function for each board family, all deterministic (same seed, same numbers), so the server and the app agree. */
import { rng, trend, days, daily } from './prince.js';
export { rng, trend, days, daily };

export const r1 = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const pad = (n, w = 2) => String(n).padStart(w, '0');
const DAY = 864e5;

/* id, name, place, state, division, what it makes,
   contract kVA, max demand this month kVA, solar kWp, wind PPA MW, output t/day, SEC kWh/kg, best week SEC, PNG/LPG sm³/day,
   furnaces, induction, presses, CNC, assembly lines, compressors, chillers, towers, transformers, DG sets, vision stations, PF, THD %, grid ₹/kWh */
const ROWS = [
  ['ANR', 'Annur', 'Pillaiappampalayam, Coimbatore', 'TN', 'Chains', 'Drive chains, timing chains and kits', 4200, 3640, 1400, 3.2, 52, 2.31, 2.12, 5200, 6, 2, 8, 6, 9, 6, 3, 3, 3, 2, 9, 0.991, 4.6, 7.9],
  ['VYM', 'Vaiyampalayam', 'Kondayampalayam, Coimbatore', 'TN', 'Chains', 'Timing chains, tensioners and guides', 2800, 2410, 650, 1.6, 31, 2.44, 2.20, 3100, 4, 2, 6, 14, 5, 4, 2, 2, 2, 1, 6, 0.986, 5.2, 7.9],
  ['MYS', 'Mysuru', 'Mysuru, Karnataka', 'KA', 'Chains', 'Drive chains for two-wheelers', 3300, 2980, 800, 0, 40, 2.38, 2.16, 4300, 5, 1, 7, 4, 7, 5, 2, 2, 2, 2, 7, 0.978, 5.9, 8.4],
  ['PGL', 'Pongalur', 'Puliampatti, Tiruppur', 'TN', 'Fine blanking', 'Fine blanked plates, gears and clutch parts', 3600, 3310, 500, 1.2, 36, 1.62, 1.49, 900, 1, 0, 22, 10, 0, 5, 1, 2, 2, 2, 4, 0.962, 7.8, 7.9],
  ['VVG', 'Vallam Vadagal', 'SIPCOT Oragadam, Kancheepuram', 'TN', 'Sprockets', 'Sprockets, gears and machined parts', 3800, 3420, 900, 0, 38, 2.12, 1.94, 2800, 3, 6, 4, 38, 0, 5, 2, 2, 2, 2, 6, 0.982, 6.4, 7.9],
  ['CKN', 'Chakan', 'Chakan Talegaon Road, Pune', 'MH', 'Sprockets', 'Sprockets and kits for western OEMs', 2600, 2280, 600, 0, 26, 2.18, 1.99, 1900, 2, 4, 3, 24, 2, 4, 1, 1, 2, 1, 4, 0.984, 5.6, 9.1],
  ['JLN', 'Jalna', 'MIDC Jalna, Maharashtra', 'MH', 'Chains', 'Chains and sprockets', 2200, 1890, 400, 0, 21, 2.36, 2.15, 2100, 3, 2, 4, 8, 4, 3, 1, 1, 1, 1, 4, 0.974, 6.1, 9.1],
  ['NGP', 'Nagpur', 'Additional Butibori MIDC, Nagpur', 'MH', 'Industrial chains', 'Power transmission and conveyor chains', 3000, 2140, 1000, 0, 24, 2.58, 2.30, 3300, 4, 2, 6, 10, 4, 4, 2, 2, 2, 1, 5, 0.988, 4.9, 9.1],
  ['BWL', 'Bawal', 'IMT Bawal, Rewari', 'HR', 'Sprockets', 'Sprockets and chain kits for northern OEMs', 2900, 2690, 700, 0, 30, 2.21, 2.02, 2400, 3, 3, 4, 20, 3, 4, 2, 1, 2, 2, 6, 0.969, 6.8, 8.2],
  ['NMR', 'Neemrana', 'RIICO Neemrana, Alwar', 'RJ', 'Chains', 'Chains and sprockets', 2400, 2050, 650, 0, 23, 2.29, 2.09, 2200, 3, 2, 4, 10, 3, 3, 1, 1, 1, 1, 4, 0.981, 5.4, 8.6],
  ['KHK', 'Khushkhera', 'RIICO Khushkhera, Alwar', 'RJ', 'Chains', 'Chains and tensioners', 2000, 1720, 500, 0, 18, 2.41, 2.18, 1700, 2, 1, 3, 8, 3, 3, 1, 1, 1, 1, 3, 0.976, 5.8, 8.6],
  ['PNT', 'Pantnagar', 'Sidcul, Udham Singh Nagar', 'UK', 'Chains', 'Chains, sprockets and kits', 2500, 2240, 550, 0, 24, 2.33, 2.11, 2300, 3, 2, 4, 10, 3, 3, 1, 1, 2, 1, 4, 0.983, 5.1, 7.2],
  ['FRG', 'LGB Forge', 'Coimbatore, Tamil Nadu', 'TN', 'Forging', 'Hot, warm and cold forgings', 5200, 4710, 600, 1.4, 48, 1.96, 1.78, 3800, 2, 7, 9, 12, 0, 5, 1, 2, 3, 2, 3, 0.958, 8.6, 7.9],
];
export const PLANTS = ROWS.map(([id, name, place, st, div, makes, kva, md, solar, wind, tpd, sec, best, gas, fur, ih, press, cnc, asm, ac, ch, ct, tr, dg, cam, pf, thd, rate]) =>
  ({ id, name, place, st, div, makes, kva, md, solar, wind, tpd, sec, best, gas, fur, ih, press, cnc, asm, ac, ch, ct, tr, dg, cam, pf, thd, rate,
    kwhDay: Math.round(tpd * sec * 1000), solarDay: Math.round(solar * 4.6 * 0.94), windDay: Math.round(wind * 1000 * 24 * 0.31) }));
export const PLANT = Object.fromEntries(PLANTS.map(p => [p.id, p]));
const sum = k => PLANTS.reduce((s, p) => s + p[k], 0);
export const GROUP = { name: `All ${PLANTS.length} plants`, kva: sum('kva'), md: sum('md'), solar: sum('solar'), wind: r1(sum('wind')), tpd: sum('tpd'), kwhDay: sum('kwhDay'), solarDay: sum('solarDay'), windDay: sum('windDay'), gas: sum('gas'),
  fur: sum('fur'), ih: sum('ih'), press: sum('press'), cnc: sum('cnc'), asm: sum('asm'), ac: sum('ac'), ch: sum('ch'), ct: sum('ct'), tr: sum('tr'), dg: sum('dg'), cam: sum('cam') };
GROUP.sec = r1(GROUP.kwhDay / GROUP.tpd / 1000, 2);
GROUP.best = r1(PLANTS.reduce((s, p) => s + p.best * p.tpd, 0) / GROUP.tpd, 2);
GROUP.reShare = r1(((GROUP.solarDay + GROUP.windDay) / GROUP.kwhDay) * 100, 1);
GROUP.pf = r1(PLANTS.reduce((s, p) => s + p.pf * p.kva, 0) / GROUP.kva, 3);
/** Share of renewable energy for one plant, %. */
export const reShare = P => r1(((P.solarDay + P.windDay) / P.kwhDay) * 100, 1);
export const DIVISIONS = ['Chains', 'Industrial chains', 'Sprockets', 'Fine blanking', 'Forging'];

/* Energy use split by end use, % of plant kWh (the same for each division, a little different for forging and fine blanking). */
export const END_USE = { Chains: [['Heat treatment furnaces', 34], ['Press shop', 12], ['Machining', 9], ['Chain assembly', 8], ['Compressed air', 13], ['Chillers and cooling towers', 9], ['Lighting, HVAC and other', 7], ['Losses · transformers and cables', 8]],
  Sprockets: [['Heat treatment furnaces', 22], ['Induction hardening', 14], ['Machining · CNC and hobbing', 21], ['Press shop', 8], ['Compressed air', 12], ['Chillers and cooling towers', 10], ['Lighting, HVAC and other', 6], ['Losses · transformers and cables', 7]],
  'Fine blanking': [['Fine blanking presses', 41], ['Hydraulic power packs', 12], ['Machining · grinding', 11], ['Heat treatment furnaces', 8], ['Compressed air', 12], ['Chillers and cooling towers', 6], ['Lighting, HVAC and other', 4], ['Losses · transformers and cables', 6]],
  Forging: [['Induction billet heaters', 46], ['Forging presses', 14], ['Heat treatment furnaces', 11], ['Machining', 8], ['Compressed air', 9], ['Cooling water', 5], ['Lighting, HVAC and other', 3], ['Losses · transformers and cables', 4]] };
END_USE['Industrial chains'] = END_USE.Chains;
export const endUse = P => END_USE[P ? P.div : 'Chains'];

/* Time of day tariff: ₹/kWh multiplier of the base rate by hour, by state. */
export const TOD = { TN: h => (h >= 6 && h < 10) || (h >= 18 && h < 22) ? 1.25 : h >= 22 || h < 5 ? 0.95 : 1, MH: h => (h >= 9 && h < 12) || (h >= 18 && h < 22) ? 1.2 : h >= 22 || h < 6 ? 0.85 : 1,
  KA: h => (h >= 6 && h < 10) || (h >= 18 && h < 22) ? 1.2 : 1, HR: h => (h >= 18 && h < 22) ? 1.2 : 1, RJ: h => (h >= 17 && h < 23) ? 1.2 : h < 6 ? 0.9 : 1, UK: h => (h >= 17 && h < 22) ? 1.25 : 1 };
export const peakHour = (P, h) => TOD[P.st](h) > 1;

/* ------------------------------------------------------------------ assets with a run state ------------------------------------------------------------------ */
export const STATES = { run: 'Running', idle: 'Idle · power on', stop: 'Stopped', stby: 'Standby', pm: 'Planned stop', trip: 'Tripped' };
export const STATE_COL = { run: 'var(--good)', idle: 'var(--warn)', stop: 'var(--line-2)', stby: 'var(--line-2)', pm: 'var(--info)', trip: 'var(--bad)' };
/* type key, label, id prefix, plant field for the count, rated kW range, energy family */
export const ATYPES = [
  ['fur', 'Heat treatment furnace', 'HTF', 'fur', [180, 420], 'thermal'],
  ['ih', 'Induction heater', 'IH', 'ih', [150, 900], 'thermal'],
  ['press', 'Press', 'PR', 'press', [37, 160], 'process'],
  ['cnc', 'CNC and hobbing', 'CNC', 'cnc', [11, 37], 'process'],
  ['asm', 'Chain assembly line', 'CA', 'asm', [15, 45], 'process'],
  ['ac', 'Air compressor', 'AC', 'ac', [55, 160], 'utility'],
  ['ch', 'Chiller', 'CH', 'ch', [60, 180], 'utility'],
  ['ct', 'Cooling tower', 'CT', 'ct', [7.5, 22], 'utility'],
  ['dg', 'DG set', 'DG', 'dg', [500, 1250], 'power'],
  ['tr', 'Transformer', 'TR', 'tr', [1600, 2500], 'power'],
];
export const ATYPE = Object.fromEntries(ATYPES.map(t => [t[0], { key: t[0], label: t[1], pre: t[2], count: t[3], kw: t[4], fam: t[5] }]));
const NOTES = {
  'ANR/HTF-01': ['idle', 'warn', 'Door open 11 min, burners on high fire with no load: idle burn about 38 kWh each hour.'],
  'ANR/AC-02': ['run', 'warn', 'Loaded 78 % with assembly lines 3 and 4 stopped: the load is a leak.'],
  'MYS/HTF-02': ['run', 'warn', 'Gas per kg 14 % above the best batch: door seal leak at the furnace entry.'],
  'PGL/PR-07': ['idle', 'warn', 'Hydraulic pack on for 52 min with no stroke: 18 kW wasted.'],
  'VVG/IH-04': ['trip', 'bad', 'Tripped on quench water flow low. Coil cooling pump P-2 stopped.'],
  'BWL/TR-02': ['run', 'warn', 'Oil 82 °C at 91 % load. THD 9.4 % from the induction heaters.'],
  'FRG/IH-03': ['run', 'warn', 'Billet exit 1,248 °C against 1,180 °C set: 6 % energy over the need.'],
  'FRG/DG-01': ['run', 'warn', 'On load 46 min during a grid dip. 0.27 L/kWh: high for 42 % load.'],
  'NGP/CH-01': ['run', 'warn', 'Approach 6.8 °C: condenser tubes fouled, COP 4.1 against 5.0.'],
  'CKN/CNC-11': ['idle', 'warn', 'Spindle on, no cut for 34 min: waiting for the hob.'],
  'JLN/AC-01': ['trip', 'bad', 'Tripped on high oil temperature 104 °C.'],
};
const SPAN = { run: [20, 900], idle: [8, 95], stop: [30, 2400], stby: [60, 2880], pm: [40, 300], trip: [6, 70] };
/** Every asset of one plant with a state, the minutes in that state, the load and the energy now. */
export function assets(pid) {
  const P = PLANT[pid], r = rng('as-' + pid), out = [];
  for (const t of ATYPES) {
    const T = ATYPE[t[0]], n = P[T.count];
    for (let i = 0; i < n; i++) {
      const id = `${T.pre}-${pad(i + 1)}`, k = `${pid}/${id}`, x = r();
      let state = T.fam === 'power' ? (T.key === 'dg' ? 'stby' : 'run') : x < 0.72 ? 'run' : x < 0.83 ? 'idle' : x < 0.92 ? 'stop' : x < 0.97 ? 'pm' : 'stby';
      if (['ac', 'ch'].includes(T.key) && i === n - 1 && n > 1) state = 'stby';
      const fix = NOTES[k]; if (fix) state = fix[0];
      const rated = Math.round(T.kw[0] + r() * (T.kw[1] - T.kw[0]));
      const load = state === 'run' ? Math.round(55 + r() * 40) : state === 'idle' ? Math.round(18 + r() * 22) : 0;
      const kw = T.key === 'tr' ? Math.round(rated * (0.48 + r() * 0.4)) : Math.round((rated * load) / 100);
      const since = Math.round(SPAN[state][0] + r() * r() * (SPAN[state][1] - SPAN[state][0]));
      out.push({ plant: pid, id, type: T.key, label: T.label, state, rated, load, kw, since, kwhDay: Math.round(kw * (14 + r() * 8)), note: fix?.[2], sev: fix?.[1] });
    }
  }
  return out;
}
export const allAssets = () => PLANTS.flatMap(p => assets(p.id));
export const scopeAssets = pid => (pid ? assets(pid) : allAssets());
export function stateCounts(list) { const c = { run: 0, idle: 0, stop: 0, stby: 0, pm: 0, trip: 0, total: list.length }; list.forEach(m => { c[m.state]++; }); return c; }
/** States of the last 24 hours of one asset: [{ state, min }], ending in the present state. */
export function stateStrip(m) {
  const r = rng('strip-' + m.plant + m.id), out = []; let left = 1440 - Math.min(m.since, 1440);
  const pool = m.type === 'dg' ? ['stby', 'stby', 'run'] : ['run', 'run', 'run', 'idle', 'stop', 'pm'];
  while (left > 0) { const min = Math.min(left, Math.round(40 + r() * 260)); out.push({ state: pool[Math.floor(r() * pool.length)], min }); left -= min; }
  out.push({ state: m.state, min: Math.min(m.since, 1440) });
  return out;
}

/* ------------------------------------------------------------------ demand, load and energy series ------------------------------------------------------------------ */
/** kVA of one plant (or the group) at each hour of a working day: a shape with a lunch dip and a shift change. */
export function loadShape(pid, seed = 'd') {
  const P = pid ? PLANT[pid] : null, base = P ? P.md : GROUP.md, r = rng('ls-' + (pid || 'all') + seed);
  return Array.from({ length: 24 }, (_, h) => { const f = (h >= 6 && h < 22 ? 0.9 : 0.71) + (h >= 9 && h < 17 ? 0.04 : 0) - (h === 13 ? 0.06 : 0) - (h === 6 || h === 14 || h === 22 ? 0.05 : 0);
    return Math.round(base * Math.min(0.98, f) * (0.97 + r() * 0.04)); });
}
/** Demand forecast for the next 24 hours in 15-minute blocks: actual so far, forecast with a band, and the contract demand. */
export function forecast(pid, nowH = 14.5) {
  const P = pid ? PLANT[pid] : null, kva = P ? P.kva : GROUP.kva, shape = loadShape(pid), r = rng('fc-' + (pid || 'all'));
  return Array.from({ length: 96 }, (_, i) => { const h = i / 4, a = shape[Math.floor(h)], b = shape[Math.min(23, Math.floor(h) + 1)], v = a + (b - a) * (h % 1), f = Math.round(v * (0.985 + r() * 0.03));
    const spike = P && P.id === 'BWL' && h >= 18.75 && h < 19.5 ? 0.17 : 0;   // the forecast peak in Bawal at 19:15
    const fc = Math.round(f * (1 + spike)), past = h <= nowH;
    return { h, name: `${pad(Math.floor(h))}:${pad((i % 4) * 15)}`, act: past ? Math.round(v * (0.97 + r() * 0.06) * (1 + spike * 0.2)) : null, fc: past ? null : fc, band: past ? null : [Math.round(fc * 0.95), Math.round(fc * 1.05)], cd: kva }; });
}
/** Daily energy of 30 days for a plant or the group: grid, solar, wind, DG and SEC. */
export function energyDays(pid, now = Date.now(), n = 30) {
  const P = pid ? PLANT[pid] : null, k = P || GROUP, rs = P ? reShare(P) : GROUP.reShare, rr = rng('ed-' + (pid || 'all'));
  const sec = trend('sec-' + (pid || 'all'), k.sec, n, { drift: 0.08, vol: 0.02, dec: 2 });
  return days(now, n).map((t, i) => { const d = new Date(t + 5.5 * 3600e3), sun = d.getUTCDay() === 0, f = sun ? 0.42 : 0.96 + rr() * 0.08, tot = k.kwhDay * f;
    const sol = k.solarDay * (0.7 + rr() * 0.36), wnd = k.windDay * (0.4 + rr() * 0.9), dg = rr() < 0.18 ? Math.round(tot * 0.012 * rr()) : 0;
    return { t, sec: sun ? null : sec[i], total: Math.round(tot), solar: Math.round(sol), wind: Math.round(wnd), dg, grid: Math.max(0, Math.round(tot - sol - wnd - dg)), re: r1(((sol + wnd) / tot) * 100), out: r1(k.tpd * (sun ? 0.4 : 0.96 + rr() * 0.08), 1) }; });
}
/** Hourly SEC against output for a scatter: low output gives high SEC (the fixed load). */
export function secScatter(pid) { const P = PLANT[pid || 'ANR'], r = rng('scat-' + P.id);
  return Array.from({ length: 120 }, (_, i) => { const u = 0.35 + r() * 0.65; return { name: `Hour ${i + 1}`, out: r1(P.tpd / 24 * u * 1000, 0), sec: r1(P.best * (0.92 + 0.32 / u * 0.5 + (r() - 0.5) * 0.12), 2) }; }); }

/* Products and their SEC by plant: kWh for each unit. */
export const PRODUCTS = [
  ['Drive chain', 'kWh/m', 0.62, ['ANR', 'MYS', 'JLN', 'NMR', 'KHK', 'PNT']],
  ['Timing chain', 'kWh/m', 0.94, ['ANR', 'VYM', 'KHK']],
  ['Industrial chain', 'kWh/m', 3.8, ['NGP']],
  ['Rear sprocket', 'kWh/pc', 1.42, ['VVG', 'CKN', 'BWL', 'JLN', 'NMR', 'PNT']],
  ['Fine blanked plate', 'kWh/kg', 1.58, ['PGL']],
  ['Forging', 'kWh/kg', 1.94, ['FRG']],
];
export function productSec(name) { const [, unit, base, list] = PRODUCTS.find(p => p[0] === name); return list.map(id => { const r = rng('ps-' + name + id), P = PLANT[id], f = P.sec / P.best;
  return { id, name: P.name, unit, v: r1(base * (0.94 + (f - 1) * 0.9 + r() * 0.06), 2), best: r1(base * 0.93, 2) }; }); }

/* ------------------------------------------------------------------ utilities ------------------------------------------------------------------ */
/** Compressors of a plant with flow, power and specific power; one has a leak load at night. */
export function compressors(pid) { const P = PLANT[pid], r = rng('ac-' + pid);
  return assets(pid).filter(a => a.type === 'ac').map((a, i) => { const vsd = i === 0, cfm = a.state === 'run' ? Math.round(a.rated * 4.6 * (a.load / 100)) : 0;
    const sp = a.state === 'run' ? r1((a.kw / Math.max(cfm, 1)) * (1 + (a.note ? 0.11 : 0)), 3) : null;
    return { ...a, vsd, cfm, sp, bar: r1(6.9 + r() * 0.5, 1), oil: Math.round(82 + r() * 10 + (a.state === 'trip' ? 20 : 0)), unload: a.state === 'run' ? Math.round(8 + r() * 26) : 0, hours: Math.round(18000 + r() * 30000) }; }); }
export function airSummary(pid) { const list = compressors(pid), run = list.filter(c => c.state === 'run'), kw = run.reduce((s, c) => s + c.kw, 0), cfm = run.reduce((s, c) => s + c.cfm, 0), r = rng('air-' + pid);
  const leakPct = pid === 'ANR' ? 24 : r1(12 + r() * 10, 0); return { list, kw, cfm, sp: r1(kw / Math.max(cfm, 1), 3), leakPct, leakKw: Math.round((kw * leakPct) / 100), bar: r1(run.reduce((s, c) => s + c.bar, 0) / Math.max(run.length, 1), 2), lakh: r1((kw * leakPct / 100) * 7200 * PLANT[pid].rate / 1e5, 1) }; }
/** Chillers and towers: COP, approach and range. */
export function chillers(pid) { const r = rng('ch-' + pid); return assets(pid).filter(a => a.type === 'ch').map(a => { const tr = Math.round(a.rated / 0.72), on = a.state === 'run';
  const foul = !!a.note; return { ...a, tr, sup: on ? r1(7 + r() * 1.5 + (foul ? 0.8 : 0), 1) : null, ret: on ? r1(12 + r() * 1.2, 1) : null, cop: on ? r1(foul ? 4.1 : 4.8 + r() * 0.6, 2) : null, kwtr: on ? r1(foul ? 0.86 : 0.66 + r() * 0.08, 2) : null, approach: on ? r1(foul ? 6.8 : 2.6 + r() * 1.4, 1) : null }; }); }
export function towers(pid) { const r = rng('ct-' + pid); return assets(pid).filter(a => a.type === 'ct').map(a => { const on = a.state === 'run'; const wb = r1(24 + r() * 2.5, 1), cold = r1(wb + 3.2 + r() * 2.4, 1);
  return { ...a, wb, hot: on ? r1(cold + 4.5 + r() * 1.5, 1) : null, cold: on ? cold : null, approach: on ? r1(cold - wb, 1) : null, eff: on ? Math.round(55 + r() * 18) : null, fanHz: on ? Math.round(38 + r() * 12) : 0 }; }); }
/** Furnaces of a plant: kind, zone temperatures, carbon potential and energy per kg. */
export const FURNACE_KIND = ['Sealed quench furnace · carburising', 'Mesh belt hardening furnace', 'Tempering furnace', 'Continuous carburising furnace', 'Shaker hearth furnace', 'Endo gas generator'];
export function furnaces(pid) { const P = PLANT[pid], r = rng('fu-' + pid); return assets(pid).filter(a => a.type === 'fur').map((a, i) => { const kind = FURNACE_KIND[i % FURNACE_KIND.length], temper = kind.startsWith('Tempering');
  const set = temper ? 220 : kind.includes('carburising') ? 920 : 870, on = ['run', 'idle'].includes(a.state); const bad = a.sev === 'warn';
  const kwhkg = r1((temper ? 0.18 : 0.52) * (1 + r() * 0.08 + (bad ? 0.14 : 0) + (a.state === 'idle' ? 0.22 : 0)), 3);
  return { ...a, kind, set, zones: [0, 1, 2, 3].map(z => (on ? Math.round(set + (r() - 0.5) * 6 + (bad && z === 3 ? -9 : 0)) : Math.round(60 + r() * 40))), cp: temper ? null : r1(0.8 + (r() - 0.5) * 0.04 - (bad ? 0.05 : 0), 2),
    kgh: on && a.state === 'run' ? Math.round(380 + r() * 520) : 0, kwhkg, best: r1((temper ? 0.18 : 0.52) * 0.93, 3), door: a.id === 'HTF-01' && pid === 'ANR' ? 11 : Math.round(r() * 3), gasM3h: on ? Math.round(18 + r() * 22) : 0, uniform: r1(3 + r() * 4 + (bad ? 4 : 0), 1) }; }); }

/* ------------------------------------------------------------------ power network ------------------------------------------------------------------ */
export function transformers(pid) { const P = PLANT[pid], r = rng('tr-' + pid); return assets(pid).filter(a => a.type === 'tr').map(a => { const bad = !!a.note, load = bad ? 91 : Math.round(48 + r() * 30);
  return { ...a, kva: a.rated, load, oil: bad ? 82 : Math.round(52 + r() * 14), wdg: bad ? 96 : Math.round(62 + r() * 16), thd: bad ? 9.4 : r1(P.thd * (0.8 + r() * 0.4), 1), loss: r1(a.rated * 0.011 * (0.25 + (load / 100) ** 2), 1), tap: 3 + Math.floor(r() * 3), ageY: 4 + Math.floor(r() * 14), dga: bad ? 'Watch · C₂H₂ 3 ppm' : 'Normal' }; }); }
export function dgSets(pid) { const r = rng('dg-' + pid); return assets(pid).filter(a => a.type === 'dg').map((a, i) => { const run = a.state === 'run';
  return { ...a, kva: Math.round(a.rated * 1.25 / 10) * 10, load: run ? 42 : 0, sfc: run ? 0.27 : null, hoursM: Math.round(6 + r() * 24), litresM: Math.round(900 + r() * 3800), tank: Math.round(48 + r() * 46), cost: r1(24 + r() * 4, 1), lastTest: `${3 + i * 4} days ago` }; }); }
/** Power quality at the main incomer: voltage, PF, THD, unbalance and events. */
export function powerQuality(pid) { const P = pid ? PLANT[pid] : null, k = P || { pf: GROUP.pf, thd: 6.1 }, r = rng('pq-' + (pid || 'all'));
  return { v: [r1(412 + r() * 8, 1), r1(410 + r() * 8, 1), r1(409 + r() * 8, 1)], unbal: r1(0.9 + r() * 1.6, 1), freq: r1(49.9 + r() * 0.15, 2), pf: k.pf, thdV: r1(k.thd * 0.42, 1), thdI: k.thd,
    harm: [3, 5, 7, 11, 13, 17, 19].map(n => ({ name: `H${n}`, v: r1((n === 5 ? 0.62 : n === 7 ? 0.42 : n === 11 ? 0.2 : n === 13 ? 0.15 : n === 3 ? 0.18 : 0.08) * k.thd * (0.9 + r() * 0.2), 2), lim: n < 11 ? 4 : n < 17 ? 2 : 1.5 })),
    sags: Math.round(2 + r() * 6), swells: Math.round(r() * 2), interruptions: Math.round(r() * 2) }; }

/* ------------------------------------------------------------------ alerts ------------------------------------------------------------------ */
export const E_ALERTS = [
  { plant: 'BWL', m: 'Incomer', c: 'bad', tag: 'Demand', age: '6 min ago', text: 'Forecast 2,810 kVA at 19:15 against 2,900 kVA contract. Shift TMP-02 tempering start to 20:00 and hold IH-03 for 20 min to stay 8 % below.' },
  { plant: 'VVG', m: 'IH-04', c: 'bad', tag: 'Trip', age: '14 min ago', text: 'Induction heater tripped on low quench water flow. Coil cooling pump P-2 stopped. Parts of the last 6 minutes go on hold.' },
  { plant: 'ANR', m: 'HTF-01', c: 'warn', tag: 'Idle burn', age: '22 min ago', text: 'Sealed quench furnace door open 11 min with burners on high fire and no tray. About 38 kWh each hour wasted. Close the door, set low fire.' },
  { plant: 'ANR', m: 'AC-02', c: 'warn', tag: 'Leak', age: '41 min ago', text: 'Compressor loaded 78 % with assembly lines 3 and 4 stopped. Leak load of the network 78 kW, 24 % of air power, ₹44.5 lakh a year. Leak survey planned on Sunday.' },
  { plant: 'FRG', m: 'IH-03', c: 'warn', tag: 'Over-heat', age: '1 h ago', text: 'Billet exit 1,248 °C against 1,180 °C set. 6 % more energy than needed and more scale. Pyrometer lens to clean, then trim the power.' },
  { plant: 'BWL', m: 'TR-02', c: 'warn', tag: 'Thermal', age: '1 h ago', text: 'Oil 82 °C at 91 % load. THD 9.4 % from induction heaters. Move 180 kW of CNC load to TR-01 and check the 5th harmonic filter.' },
  { plant: 'PGL', m: 'Incomer', c: 'warn', tag: 'PF', age: '2 h ago', text: 'Power factor 0.962. The APFC step 4 capacitor is open. Incentive band is 0.98 and above: ₹1.1 lakh a month at risk.' },
  { plant: 'NGP', m: 'CH-01', c: 'warn', tag: 'COP', age: '3 h ago', text: 'Condenser approach 6.8 °C, COP 4.1 against 5.0. Tube cleaning gives 17 kW back.' },
  { plant: 'FRG', m: 'DG-01', c: 'info', tag: 'DG', age: '4 h ago', text: 'DG ran 46 min during a grid dip at 42 % load and 0.27 L/kWh. Cost ₹26.4 per kWh against ₹7.9 from the grid.' },
  { plant: 'JLN', m: 'AC-01', c: 'bad', tag: 'Trip', age: '5 h ago', text: 'Compressor tripped on oil temperature 104 °C. AC-02 carries the load. Oil cooler to clean.' },
];

/* ------------------------------------------------------------------ vision quality ------------------------------------------------------------------ */
/* key, name, plant ids, line, parts/min, classes [key, label, share %], what it replaces */
export const VISION = [
  { key: 'assembly', name: 'Chain assembly verification', plants: ['ANR', 'MYS', 'VYM', 'NGP', 'JLN'], unit: 'links', rate: 1400, classes: [['pin', 'Missing pin', 21], ['roller', 'Missing roller', 18], ['bush', 'Missing bush', 9], ['plate', 'Missing or extra link plate', 12], ['orient', 'Plate turned the wrong way', 16], ['rivet', 'Rivet head not spread', 24]], replaces: 'An operator looks at the chain at 1,400 links a minute and a sample check each hour.' },
  { key: 'seal', name: 'O-ring and X-ring seal presence', plants: ['ANR', 'MYS', 'NMR'], unit: 'links', rate: 900, classes: [['miss', 'Seal missing', 38], ['cut', 'Seal cut or nicked', 22], ['twist', 'Seal twisted', 17], ['double', 'Two seals on one pin', 9], ['grease', 'No grease on the seal', 14]], replaces: 'Missing seals are black on black and small. The eye misses them at line speed.' },
  { key: 'pitch', name: 'Chain length and pitch gauging', plants: ['ANR', 'VYM', 'MYS', 'KHK'], unit: 'chains', rate: 22, classes: [['long', 'Over length', 41], ['short', 'Under length', 23], ['var', 'Pitch variation over limit', 36]], replaces: 'A manual gauge on one chain in 200, under a load, by hand.' },
  { key: 'sprocket', name: 'Sprocket and gear surface inspection', plants: ['VVG', 'CKN', 'BWL', 'PNT'], unit: 'parts', rate: 38, classes: [['burr', 'Burr on tooth', 31], ['dent', 'Dent', 17], ['crack', 'Crack at tooth root', 11], ['profile', 'Tooth profile error', 14], ['scale', 'Heat treatment scale or colour', 19], ['count', 'Wrong tooth count', 8]], replaces: 'Visual check of each sprocket by an inspector at 38 parts a minute.' },
  { key: 'blanking', name: 'Fine blanked plate inspection', plants: ['PGL'], unit: 'plates', rate: 240, classes: [['burr', 'Burr height over limit', 34], ['dieroll', 'Die roll over limit', 21], ['shear', 'Clean shear under 90 %', 18], ['hole', 'Hole position off', 15], ['crack', 'Edge tear', 12]], replaces: 'A sample of 5 plates each hour on a profile projector.' },
  { key: 'kit', name: 'Kit packing and label check', plants: ['BWL', 'CKN', 'PNT', 'ANR'], unit: 'kits', rate: 12, classes: [['teeth', 'Wrong sprocket size in the kit', 37], ['missing', 'Item missing in the kit', 26], ['label', 'Label and part number mismatch', 22], ['mrp', 'MRP and date print error', 15]], replaces: 'The packer checks the kit by eye. A wrong kit is found by the dealer.' },
  { key: 'forging', name: 'Forging surface and dimension check', plants: ['FRG'], unit: 'forgings', rate: 9, classes: [['lap', 'Lap or fold', 29], ['crack', 'Crack', 14], ['under', 'Underfill', 24], ['scale', 'Scale pits', 19], ['dim', 'Dimension over limit', 14]], replaces: 'A final inspection after shot blasting, one shift later, when the die has made 800 more.' },
];
export const VISION_BY = Object.fromEntries(VISION.map(v => [v.key, v]));
const PRE = { assembly: 'ASM', seal: 'SEA', sprocket: 'SPR', blanking: 'BLA', kit: 'KIT', forging: 'FOR' };
/** One vision station for each use case at each plant: parts inspected today, rejects, false rejects and escapes. */
export function stations(key) { const list = key ? [VISION_BY[key]] : VISION; return list.flatMap(V => V.plants.map((pid, i) => { const r = rng('vs-' + V.key + pid), P = PLANT[pid];
  const parts = Math.round(V.rate * 60 * (14 + r() * 5) * (V.unit === 'links' ? 1 : 1)), ppm = Math.round((V.key === 'seal' ? 420 : V.key === 'assembly' ? 260 : 380) * (0.6 + r() * 0.9));
  const rej = Math.round((parts * ppm) / 1e6), fr = r1(0.08 + r() * 0.25, 2);
  return { id: V.key === 'pitch' ? `PG-${pad(i + 1)}` : `VIS-${PRE[V.key]}-${pad(i + 1)}`, key: V.key, use: V.name, plant: pid, pname: P.name, parts, ppm, rej, falseRej: fr, conf: r1(97.2 + r() * 2.3, 1), escapes: Math.round(r() * 1.4), up: r1(98.6 + r() * 1.3, 1),
    state: pid === 'MYS' && V.key === 'seal' ? 'warn' : 'run', lastMin: Math.round(1 + r() * 9) }; })); }
/** Rejects of one use case by class, for a plant or all. */
export const classSplit = (key, pid) => { const V = VISION_BY[key], st = stations(key).filter(s => !pid || s.plant === pid), tot = st.reduce((s, x) => s + x.rej, 0), r = rng('cs-' + key + (pid || ''));
  return V.classes.map(([k, label, sh]) => ({ k, name: label, v: Math.round(tot * sh / 100 * (0.85 + r() * 0.3)) })); };
/** Rejects by hour of the last 24 hours for one use case. */
export const rejHours = (key, pid, now = Date.now()) => { const r = rng('rh-' + key + (pid || '')), st = stations(key).filter(s => !pid || s.plant === pid), base = st.reduce((s, x) => s + x.rej, 0) / 24;
  return Array.from({ length: 24 }, (_, i) => ({ t: now - (23 - i) * 3600e3, v: Math.max(0, Math.round(base * (0.6 + r() * 0.8) * (key === 'seal' && pid !== 'ANR' && i > 17 ? 2.6 : 1))) })); };
/** Pitch gauge readings of the last N chains: length error in mm over a 100-link length and the pitch spread. */
export function pitchRun(n = 60, seed = 'ANR') { const r = rng('pr-' + seed); return Array.from({ length: n }, (_, i) => { const drift = i > 40 ? (i - 40) * 0.012 : 0;
  return { name: String(i + 1), len: r1(0.08 + (r() + r() + r() - 1.5) * 0.09 + drift, 3), spread: r1(18 + (r() - 0.5) * 9 + drift * 30, 1) }; }); }
export const VISION_VALUE = [['Customer complaints for chain assembly', 'from 14 a quarter to 3', 38], ['Field failures of sealed chains at OEMs', 'escapes cut by 92 %', 64], ['Manual gauging and sorting time', '1,860 hours a year', 22], ['Wrong kits found by dealers', 'from 41 a month to 4', 18], ['Scrap of forgings found late', 'found at the press, not after shot blast', 27]];
export const DAYMS = DAY;
