/* Prince Pipes group model: eight plants and all 844 machines, by asset type (counts from the plant survey).
   Demo values. Every list is made from a seeded generator, so the app and the server show the same numbers.
   Scripted machines carry the stories of the boards (Begusarai EX-11, Dadra EX-04, Haridwar IMM-037, Athal compressors). */

const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rng = seed => { let a = typeof seed === 'string' ? hash(seed) : seed; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const r1 = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const pad = (n, w = 2) => String(n).padStart(w, '0');

/* id, name, place, extrusion lines, extruder drives, IMM, CPD sets, other, chillers, towers, pumps, compressors,
   OEE %, kWh/t, unplanned %, PM adherence %, tonnes this shift, plan, give-away %, rejection %, conversion ₹/t, MTBF h, MTTR h, contract kVA */
const ROWS = [
  ['HRD', 'Haridwar', 'Uttarakhand', 28, 19, 100, 9, 24, 10, 11, 70, 9, 74.2, 398, 5.1, 94, 132, 135, 1.5, 1.9, 9050, 148, 1.9, 9500],
  ['DAD', 'Dadra', 'Dadra and Nagar Haveli', 29, 19, 0, 12, 21, 7, 8, 48, 3, 71.8, 412, 6.4, 91, 104, 107, 2.1, 2.2, 9310, 126, 2.3, 6200],
  ['ATH', 'Athal', 'Silvassa', 0, 0, 47, 6, 11, 5, 5, 23, 3, 69.5, 436, 7.2, 88, 38, 40, 1.2, 2.6, 10480, 112, 2.6, 3800],
  ['TEL', 'Telangana', 'Sangareddy', 17, 11, 29, 4, 17, 4, 4, 20, 3, 72.6, 405, 5.8, 92, 66, 68, 1.7, 2.0, 9240, 134, 2.1, 4400],
  ['BEG', 'Begusarai', 'Bihar', 25, 17, 10, 5, 20, 3, 3, 15, 3, 66.1, 447, 9.3, 81, 71, 78, 2.3, 3.1, 10120, 88, 3.4, 4600],
  ['CHN', 'Chennai', 'Tamil Nadu', 16, 11, 0, 4, 27, 2, 3, 15, 6, 70.4, 421, 6.9, 89, 48, 50, 1.9, 2.4, 9560, 118, 2.5, 3200],
  ['JOB', 'Jobner', 'Jaipur, Rajasthan', 23, 15, 0, 4, 10, 4, 4, 23, 3, 73.1, 401, 5.5, 93, 62, 64, 1.6, 1.8, 9140, 141, 2.0, 3900],
  ['KOL', 'Kolhapur', 'Maharashtra', 7, 4, 0, 2, 4, 1, 2, 10, 3, 68.7, 429, 7.8, 86, 17, 18, 2.0, 2.7, 9890, 104, 2.8, 1400],
];
export const PLANTS = ROWS.map(([id, name, place, ext, drives, imm, cpd, other, ch, ct, pu, air, oee, kwh, udt, pm, t, plan, give, rej, conv, mtbf, mttr, kva]) => {
  const qual = r1(100 - rej), avail = r1(100 - udt - (5.2 + (hash(id) % 20) / 10)), perf = r1((oee / (avail * qual)) * 1e4);
  return { id, name, place, short: name.slice(0, 4), ext, drives, imm, cpd, other, ch, ct, pu, water: ch + ct + pu, air, total: ext + imm + cpd + other + ch + ct + pu + air,
    oee, avail, perf, qual, kwh, udt, pm, t, plan, give, rej, conv, mtbf, mttr, kva };
});
export const PLANT = Object.fromEntries(PLANTS.map(p => [p.id, p]));
const sum = k => PLANTS.reduce((s, p) => s + p[k], 0);
export const GROUP = { name: 'All 8 plants', machines: sum('total'), ext: sum('ext'), drives: sum('drives'), imm: sum('imm'), cpd: sum('cpd'), other: sum('other'), water: sum('water'), air: sum('air'),
  ch: sum('ch'), ct: sum('ct'), pu: sum('pu'), oee: 71.2, oeePrev: 69.8, target: 75, conv: 9420, convPrev: 9600, t: sum('t'), plan: sum('plan'), kwh: 414, kwhPrev: 423, udt: 6.6, udtPrev: 6.2, give: 1.8, givePrev: 2.1,
  rej: 2.3, pm: 90, mtbf: 124, mttr: 2.4, shift: 'B', shiftHours: '14:00 to 22:00' };

export const TYPES = [
  { key: 'ext', label: 'Extrusion lines', one: 'Extrusion line', code: 'EX' }, { key: 'imm', label: 'Injection moulding', one: 'Injection moulding machine', code: 'IMM' },
  { key: 'cpd', label: 'CPD mixers', one: 'CPD hot mixer and cooler set', code: 'CPD' }, { key: 'other', label: 'Other production', one: 'Other production machine', code: '' },
  { key: 'water', label: 'Water delivery', one: 'Water delivery', code: '' }, { key: 'air', label: 'Air delivery', one: 'Compressor', code: 'AC' }];
export const STATES = { run: 'Running', idle: 'Idle', chg: 'Changeover', stop: 'Breakdown', pm: 'Planned stop', stby: 'Standby' };

const EXT_PRODUCTS = [['uPVC 110 mm · 6 kgf', 1.86, 3.2, 620], ['uPVC 160 mm · 6 kgf', 3.94, 1.9, 760], ['uPVC 63 mm · 10 kgf', 0.92, 5.6, 410], ['uPVC 90 mm · 6 kgf', 1.27, 4.1, 520], ['SWR 110 mm · type B', 1.52, 3.8, 560],
  ['SWR 75 mm · type A', 0.74, 6.2, 380], ['CPVC 25 mm · SDR 11', 0.27, 11.5, 290], ['CPVC 20 mm · SDR 11', 0.18, 14.0, 250], ['Casing 150 mm · CM', 3.12, 2.2, 690], ['Agri 140 mm · 4 kgf', 2.21, 2.9, 640],
  ['Column 100 mm · medium', 2.64, 2.4, 600], ['HDPE 63 mm · PE 100', 0.71, 7.5, 330], ['DWC 200 mm · SN 8', 2.9, 2.6, 520]];
const IMM_MOULDS = [['Tee 110 mm', 2, 34], ['Elbow 90° 110 mm', 2, 31], ['Coupler 160 mm', 2, 42], ['CPVC elbow 25 mm', 8, 22], ['CPVC tee 20 mm', 8, 21], ['Reducer 110 × 75', 4, 28], ['SWR bend 87.5°', 2, 36],
  ['Door tee 110 mm', 1, 44], ['End cap 63 mm', 8, 19], ['Ball valve 25 mm', 4, 27], ['P-trap 110 mm', 1, 46], ['CPVC MTA 20 mm', 8, 23], ['Tank connector 40 mm', 4, 25], ['SWR Y 110 mm', 1, 41]];
const TONS = [120, 150, 180, 250, 250, 350, 350, 450, 650];
const CPD_GRADES = ['uPVC pressure', 'SWR', 'CPVC', 'Casing', 'Fitting compound', 'Agri'];
const OTHER = [['GR', 'Grinder'], ['PV', 'Pulveriser'], ['RT', 'ROTO moulding'], ['CNC', 'CNC machine'], ['VMC', 'VMC'], ['LT', 'Lathe'], ['SK', 'Socketing machine'], ['PR', 'Printing unit']];

/* Machines with a story. key 'PLANT/ID' → values that replace the generated ones. */
const SCRIPT = {
  'BEG/EX-11': { state: 'stop', note: 'Gearbox output bearing defect. Stopped 2.1 h. Work order raised in Dynamics 365, spare reserved.', oee: 38.4, health: 22, rul: 0, sev: 'bad' },
  'BEG/EX-07': { state: 'run', speedPct: 86, note: 'Line speed 14 % below the golden run.', sev: 'warn', oee: 58.2 },
  'BEG/EX-19': { state: 'run', speedPct: 88, note: 'Line speed 12 % below the golden run.', sev: 'warn', oee: 60.1 },
  'DAD/EX-04': { state: 'run', give: 2.6, note: 'Weight per metre 2.6 % above spec for 3 h. Setpoint change proposed.', sev: 'warn' },
  'HRD/EX-03': { state: 'run', speedPct: 88, note: 'Screen pack choking: melt pressure 274 bar. Change in the next die change.', sev: 'warn', oee: 61.3, health: 41, rul: 2 },
  'HRD/EX-05': { state: 'run', give: 2.4, note: 'Low calibration vacuum: wall variation and give-away.', sev: 'warn' },
  'HRD/IMM-037': { state: 'run', life: 92, note: 'Mould at 92 % of rated shots. Change slotted for Thursday.', sev: 'warn' },
  'HRD/IMM-014': { state: 'run', cyclePct: 109, coolPct: 118, note: 'Cooling time 18 % above the golden shot. Mould water is warm.', sev: 'warn' },
  'ATH/AC-02': { state: 'run', lf: 31, note: 'Loaded with production stopped. Leak load about 38 kW with AC-03.', sev: 'warn' },
  'ATH/AC-03': { state: 'run', lf: 28, note: 'Loaded with production stopped. Leak load about 38 kW with AC-02.', sev: 'warn' },
  'ATH/IMM-021': { state: 'stop', note: 'Hydraulic oil leak at the clamp cylinder. Stopped 0.8 h.', sev: 'bad', oee: 44.0 },
  'CHN/CH-02': { state: 'run', dt: 2.4, note: 'ΔT fell to 2.4 °C. Condenser approach is high: fouling.', sev: 'warn' },
  'KOL/EX-06': { state: 'chg', note: 'Die change 110 to 160 mm. 48 min of 95 min used.', sev: '' },
  'TEL/CPD-03': { state: 'run', batchPct: 112, note: 'Batch time 12 % above the golden batch: slow heating.', sev: 'warn' },
};

const cache = {};
/** All machines of one plant. { id, plant, type, sub, name, state, sev, note, ... values by type } */
export function machines(pid) {
  if (cache[pid]) return cache[pid];
  const P = PLANT[pid], r = rng('pp-' + pid), out = [];
  const pick = a => a[Math.floor(r() * a.length)];
  const prodState = () => { const x = r() * 100; return x < P.udt * 0.55 ? 'stop' : x < P.udt * 0.55 + 4.5 ? 'chg' : x < P.udt * 0.55 + 8 ? 'pm' : x < P.udt * 0.55 + 13 ? 'idle' : 'run'; };
  const add = m => { const s = SCRIPT[`${pid}/${m.id}`]; out.push({ plant: pid, sev: '', note: '', ...m, ...(s || {}) }); };
  const twins = P.ext - P.drives;                       // extruders that feed two lines
  for (let i = 1; i <= P.ext; i++) {
    const [product, kgm, gold, rate] = pick(EXT_PRODUCTS), state = prodState(), run = state === 'run';
    const exd = i <= twins * 2 ? Math.ceil(i / 2) : i - twins;
    add({ id: 'EX-' + pad(i), type: 'ext', sub: 'Extrusion line', name: `Line ${i}`, state, product, kgm, gold, rate, drive: 'DRV-' + pad(exd),
      speedPct: r1(91 + r() * 11, 0), oee: r1(run ? P.oee - 8 + r() * 18 : P.oee - 26 + r() * 14), give: r1(Math.max(0.3, P.give - 0.9 + r() * 1.8)), kwhkg: r1(0.24 + r() * 0.09, 2),
      dieLife: r1(20 + r() * 72, 0), screwH: Math.round(4000 + r() * 21000) });
  }
  for (let i = 1; i <= P.imm; i++) {
    const [mould, cav, gold] = pick(IMM_MOULDS), state = prodState(), run = state === 'run';
    add({ id: 'IMM-' + pad(i, 3), type: 'imm', sub: 'Injection moulding', name: `IMM ${i}`, state, product: mould, mould, cav, gold, ton: pick(TONS),
      cyclePct: r1(97 + r() * 8, 0), coolPct: r1(96 + r() * 9, 0), oee: r1(run ? P.oee - 9 + r() * 19 : P.oee - 27 + r() * 14), life: r1(12 + r() * 74, 0), kwhkg: r1(0.52 + r() * 0.22, 2), give: r1(0.4 + r() * 1.4) });
  }
  for (let i = 1; i <= P.cpd; i++) {
    const state = r() < 0.08 ? 'pm' : r() < 0.14 ? 'idle' : 'run';
    add({ id: 'CPD-' + pad(i), type: 'cpd', sub: 'CPD mixer set', name: `Mixer set ${i}`, state, product: pick(CPD_GRADES), gold: 13.5, batchPct: r1(97 + r() * 9, 0), batches: Math.round(14 + r() * 9), kwht: r1(38 + r() * 9, 0), oee: r1(P.oee + 2 + r() * 10) });
  }
  const cnt = {};
  for (let i = 1; i <= P.other; i++) {
    const [code, sub] = OTHER[Math.min(OTHER.length - 1, Math.floor(r() * r() * OTHER.length * 1.25))]; cnt[code] = (cnt[code] || 0) + 1;
    const state = r() < 0.05 ? 'stop' : r() < 0.3 ? 'idle' : 'run';
    add({ id: `${code}-${pad(cnt[code])}`, type: 'other', sub, name: `${sub} ${cnt[code]}`, state, product: sub, runH: r1(state === 'run' ? 3 + r() * 3 : r() * 3), kw: Math.round(8 + r() * 46), oee: r1(52 + r() * 30) });
  }
  for (let i = 1; i <= P.ch; i++) { const state = i > P.ch - Math.max(1, Math.round(P.ch * 0.2)) ? 'stby' : 'run'; const tr = pick([80, 120, 120, 160, 200]);
    add({ id: 'CH-' + pad(i), type: 'water', sub: 'Chiller', name: `Chiller ${i} · ${tr} TR`, state, tr, supply: r1(11.4 + r() * 1.6), dt: r1(3.9 + r() * 1.3), kw: state === 'run' ? Math.round(tr * (0.68 + r() * 0.22)) : 0, kwtr: r1(0.68 + r() * 0.24, 2), load: Math.round(58 + r() * 32) }); }
  for (let i = 1; i <= P.ct; i++) { const state = r() < 0.15 ? 'stby' : 'run'; add({ id: 'CT-' + pad(i), type: 'water', sub: 'Cooling tower', name: `Cooling tower ${i}`, state, approach: r1(3.2 + r() * 2.4), kw: state === 'run' ? Math.round(7 + r() * 12) : 0 }); }
  for (let i = 1; i <= P.pu; i++) { const state = r() < 0.34 ? 'stby' : 'run'; const duty = pick(['Process pump', 'Process pump', 'Chilled water pump', 'Condenser pump', 'Tower pump', 'Vacuum tank pump']);
    add({ id: 'PU-' + pad(i, 3), type: 'water', sub: 'Pump', name: `${duty} ${i}`, state, duty, kw: state === 'run' ? Math.round(5 + r() * 32) : 0 }); }
  for (let i = 1; i <= P.air; i++) { const state = i === P.air && P.air > 2 ? 'stby' : 'run'; const kw = pick([55, 75, 90, 110]);
    add({ id: 'AC-' + pad(i), type: 'air', sub: 'Screw compressor', name: `Compressor ${i} · ${kw} kW`, state, rated: kw, lf: state === 'run' ? Math.round(58 + r() * 34) : 0, kw: state === 'run' ? Math.round(kw * (0.62 + r() * 0.3)) : 0, bar: r1(6.7 + r() * 0.5), sp: r1(0.16 + r() * 0.05, 3) }); }
  return (cache[pid] = out);
}
export const allMachines = () => PLANTS.flatMap(p => machines(p.id));
export const scope = pid => (pid ? machines(pid) : allMachines());
export function stateCounts(list) { const c = { run: 0, idle: 0, chg: 0, stop: 0, pm: 0, stby: 0, total: list.length }; list.forEach(m => { c[m.state]++; }); return c; }
export const ofType = (list, type, sub) => list.filter(m => m.type === type && (!sub || m.sub === sub));

/** A series of n values that ends at `end`: a slow move from `end - drift` with noise. One fixed line for one key. */
export function trend(key, end, n = 30, { drift = 0, vol = 0.02, dec = 1 } = {}) {
  const r = rng('t-' + key); let w = 0; const out = [];
  for (let i = 0; i < n; i++) { w = w * 0.6 + (r() - 0.5) * 2 * vol * Math.abs(end || 1); const f = i / (n - 1); out.push(r1(end - drift * (1 - f) + (i === n - 1 ? 0 : w), dec)); }
  return out;
}
const DAY = 864e5;
export const days = (now, n = 30) => Array.from({ length: n }, (_, i) => now - (n - 1 - i) * DAY);
/** [{ t, v, ...}] for a chart: several keyed trends on one day axis. */
export const daily = (now, n, cols) => days(now, n).map((t, i) => ({ t, ...Object.fromEntries(Object.entries(cols).map(([k, arr]) => [k, arr[i]])) }));

/* Output of the last eight hours. The eight hours add up to the tonnes of the period. */
export function hourly(pid, now = Date.now()) {
  const P = pid ? PLANT[pid] : GROUP, r = rng('h-' + (pid || 'all')), w = Array.from({ length: 8 }, (_, i) => 0.9 + r() * 0.2 - (i === 2 ? 0.12 : 0)), ws = w.reduce((a, b) => a + b, 0);
  const h0 = new Date(now + 5.5 * 3600e3).getUTCHours();
  return w.map((x, i) => ({ name: pad((h0 - 8 + i + 24) % 24) + ':00', plan: r1(P.plan / 8), act: r1((P.t * x) / ws) }));
}

export const ALERTS = [
  { tag: 'CRITICAL', c: 'bad', plant: 'BEG', m: 'EX-11', text: 'Gearbox output bearing defect. Work order raised in Dynamics 365, spare reserved.', age: '2.1 h', sec: 'maintenance' },
  { tag: 'COST', c: 'warn', plant: 'DAD', m: 'EX-04', text: 'Weight per metre 2.6 % above spec for 3 h. Setpoint change proposed.', age: '3 h', sec: 'quality' },
  { tag: 'ENERGY', c: 'warn', plant: 'ATH', m: 'AC-02, AC-03', text: '2 compressors loaded with production stopped. Leak load about 38 kW.', age: '55 min', sec: 'utility' },
  { tag: 'TOOLING', c: 'info', plant: 'HRD', m: 'IMM-037', text: 'Mould at 92 % of rated shots. Change slotted for Thursday.', age: '4 h', sec: 'maintenance' },
  { tag: 'SPEED', c: 'warn', plant: 'BEG', m: 'EX-07, EX-19', text: '2 lines below rated speed. The shift can still recover 3.2 t.', age: '40 min', sec: 'production' },
  { tag: 'QUALITY', c: 'warn', plant: 'HRD', m: 'IMM-014', text: 'Cooling time 18 % above the golden shot. Mould water is warm.', age: '1.4 h', sec: 'quality' },
  { tag: 'WATER', c: 'warn', plant: 'CHN', m: 'CH-02', text: 'Chiller ΔT fell to 2.4 °C. Condenser fouling is likely.', age: '2.6 h', sec: 'utility' },
  { tag: 'REPORT', c: 'good', plant: null, m: 'Shift report', text: 'Made by the agent and sent to 14 people at the end of the shift.', age: '5.4 h', sec: 'production' },
];

/* Where the cost of operations leaks: the three heads of the proposal, in ₹ crore a year. [lever, identified, realised this year] */
export const VALUE = [
  { head: 'Material', sub: 'Lost on reconciliation', items: [['Give-away above spec', 11.8, 3.9], ['Additives above BOM', 3.9, 0.8], ['Rejection and rework', 5.7, 1.6]] },
  { head: 'Time', sub: 'Stops and slow lines', items: [['Unplanned downtime', 10.6, 2.9], ['Slow lines against golden run', 6.3, 1.4]] },
  { head: 'Resources', sub: 'Energy, tools and people', items: [['Energy per tonne', 6.2, 1.7], ['Dies, moulds and spares', 2.1, 0.5], ['Manual reports and entries', 1.5, 0.8]] },
];
export const valueByPlant = () => { const tot = VALUE.flatMap(v => v.items).reduce((s, i) => s + i[1], 0); const w = PLANTS.map(p => p.t * (1 + (GROUP.target - p.oee) / 18)); const ws = w.reduce((a, b) => a + b, 0);
  return PLANTS.map((p, i) => ({ name: p.name, id: p.id, v: r1((tot * w[i]) / ws), done: r1(((tot * w[i]) / ws) * (0.2 + (p.pm - 80) / 60)) })); };

export const DOWNTIME = [['Die and mould changeover', 212], ['Breakdown · mechanical', 164], ['Breakdown · electrical', 96], ['No material from CPD', 88], ['Start-up and purging', 74], ['Power failure', 61], ['Quality hold', 43], ['No plan', 38]];
export const REJ_EXT = [['Dimension · OD and wall', 24], ['Surface marks', 18], ['Start-up scrap', 17], ['Off length', 11], ['Colour and burning', 9], ['Socket and belling', 8], ['Print and marking', 6], ['Other', 7]];
export const REJ_IMM = [['Short shot', 26], ['Flash', 19], ['Sink marks', 16], ['Weld line', 12], ['Warpage', 10], ['Black specks', 9], ['Other', 8]];
/** Share a group list by plant: the plant's part by its weight, with a small fixed change for each row. */
export const share = (list, pid, weight = 't') => { if (!pid) return list.map(([name, v]) => ({ name, v })); const r = rng('s-' + pid + list[0][0]), f = PLANT[pid][weight] / GROUP[weight === 't' ? 't' : weight];
  return list.map(([name, v]) => ({ name, v: Math.max(1, Math.round(v * f * (0.7 + r() * 0.7))) })); };

/* ---------- production planning, inventory and ERP ---------- */
export function plan(pid) {
  const r = rng('plan-' + pid); const lines = ofType(machines(pid), 'ext').slice(0, 10);
  return lines.map(m => { const next = EXT_PRODUCTS[Math.floor(r() * EXT_PRODUCTS.length)]; const at = Math.round(1 + r() * 20); const same = next[0].split(' ')[0] === m.product.split(' ')[0];
    return { id: m.id, now: m.product, runT: r1(6 + r() * 30), next: next[0], inH: at, chg: same ? Math.round(55 + r() * 40) : Math.round(110 + r() * 60), die: r() < 0.85 ? 'Ready' : 'In repair', gain: r1(0.4 + r() * 2.2) }; });
}
export const INVENTORY = [['PVC resin K67', 't', 4120, 9.2, 7], ['PVC resin K57 · fittings', 't', 980, 8.1, 7], ['CPVC compound', 't', 610, 6.4, 7], ['Calcium carbonate', 't', 1340, 11.5, 7], ['Stabiliser · one pack', 't', 196, 5.2, 6], ['Titanium dioxide', 't', 44, 4.1, 6], ['Impact modifier', 't', 58, 7.8, 6]];
export const FG = [['uPVC plumbing pipes', 6240, 18], ['CPVC pipes', 2180, 22], ['SWR pipes', 3110, 16], ['Agri and casing pipes', 4460, 27], ['Fittings', 2950, 31], ['Tanks', 420, 24]];
export const ERP = [['Production confirmations', 412, 409], ['Material consumption', 386, 384], ['Downtime entries', 141, 141], ['Quality results', 264, 259], ['Maintenance work orders', 38, 38]];

/* ---------- quality ---------- */
export function spcRun(key, centre, sd, n = 48, shiftAt = 0, shiftBy = 0) { const r = rng('spc-' + key); return Array.from({ length: n }, (_, i) => ({ name: String(i + 1), v: r1(centre + (r() + r() + r() - 1.5) * sd * 1.6 + (shiftAt && i >= shiftAt ? shiftBy : 0), 3) })); }
export function capability(pid) { const r = rng('cp-' + (pid || 'all')); return (pid ? [PLANT[pid]] : PLANTS).flatMap(P => ofType(machines(P.id), 'ext').slice(0, pid ? 12 : 2).map(m => { const cp = r1(0.95 + r() * 0.75, 2); return { plant: P.name, id: m.id, product: m.product, cp, cpk: r1(cp - r() * 0.32, 2), len: r1(-4 + r() * 11, 0) }; })); }
export function recon(pid) { const r = rng('rc-' + (pid || 'all'));
  return (pid ? [PLANT[pid]] : PLANTS).map(P => { const issued = r1(P.t * 3 * 1.035 * (0.98 + r() * 0.04)), good = r1(P.t * 3), scrap = r1(issued * P.rej / 100), give = r1(good * P.give / 100), gap = r1(issued - good - scrap);
    return { name: P.name, issued, good, scrap, give, gap: Math.max(0.2, gap), gapPct: r1((Math.max(0.2, gap) / issued) * 100, 2) }; }); }
export function bomBatches(pid) { const r = rng('bom-' + (pid || 'HRD')); const P = PLANT[pid || 'HRD'];
  return Array.from({ length: 8 }, (_, i) => { const over = r() < 0.3; return { batch: `${P.id}-B${2418 + i}`, set: 'CPD-' + pad(1 + Math.floor(r() * P.cpd)), grade: CPD_GRADES[Math.floor(r() * 4)], resin: 500, caco3: r1(40 + (over ? 2.5 + r() * 2 : (r() - 0.5) * 0.8)), stab: r1(15 + (over ? 0.6 + r() * 0.5 : (r() - 0.5) * 0.2), 2), tio2: r1(2.5 + (r() - 0.5) * 0.1, 2), over }; }); }

/* ---------- maintenance ---------- */
const FAULTS = ['Gearbox output bearing', 'Motor DE bearing', 'Unbalance', 'Misalignment', 'Structural looseness', 'Gear mesh wear'];
export function drives() { return PLANTS.flatMap(P => { const r = rng('drv-' + P.id); return Array.from({ length: P.drives }, (_, i) => { const id = 'DRV-' + pad(i + 1); const line = ofType(machines(P.id), 'ext').find(m => m.drive === id);
  const s = SCRIPT[`${P.id}/${line?.id}`]; const x = r(); const health = s?.health ?? Math.round(x < 0.07 ? 48 + r() * 14 : x < 0.2 ? 64 + r() * 12 : 80 + r() * 18);
  return { plant: P.id, plantName: P.name, id, line: line?.id, health, vel: r1(health > 78 ? 1.6 + r() * 1.4 : health > 60 ? 3.1 + r() * 1.3 : 4.6 + r() * 2.4), temp: Math.round(health > 78 ? 52 + r() * 10 : 64 + r() * 14),
    fault: health > 78 ? '' : s?.health === 22 ? FAULTS[0] : s ? 'Rising drive load · screen pack' : FAULTS[Math.floor(r() * FAULTS.length)], rul: s?.rul ?? (health > 78 ? null : Math.round(health > 60 ? 30 + r() * 60 : 6 + r() * 18)), kw: [110, 132, 160, 200][Math.floor(r() * 4)] }; }); }); }
export const BREAKDOWNS = [
  ['BEG', 'EX-11', 'Gearbox output bearing defect', 'Open', 2.1, 3, 'Bearing 22320 · in stock'], ['ATH', 'IMM-021', 'Hydraulic leak at clamp cylinder', 'Open', 0.8, 2, 'Seal kit · in stock'],
  ['DAD', 'EX-17', 'Haul-off belt slip', 'Closed', 1.4, 1, '—'], ['CHN', 'EX-09', 'Heater band, barrel zone 3', 'Closed', 0.9, 4, 'Heater band · used 1'], ['HRD', 'IMM-062', 'Ejector limit switch', 'Closed', 0.4, 1, '—'],
  ['KOL', 'EX-02', 'Vacuum pump trip', 'Closed', 1.1, 2, 'Mechanical seal · used 1'], ['TEL', 'IMM-011', 'Barrel heater zone 2', 'Closed', 0.7, 1, 'Heater band · used 1'], ['JOB', 'EX-14', 'Cutter blade', 'Closed', 0.5, 1, 'Blade · used 1']];
export function pmDue(pid) { const r = rng('pm-' + (pid || 'all')); const list = scope(pid).filter(m => ['ext', 'imm', 'cpd'].includes(m.type)); const out = [];
  for (let i = 0; i < 9; i++) { const m = list[Math.floor(r() * list.length)]; const pct = Math.round(88 + r() * 22);
    out.push({ plant: PLANT[m.plant].name, id: m.id, task: m.type === 'ext' ? ['Gearbox oil and filter', 'Screw and barrel wear check', 'Vacuum pump service', 'Haul-off belt and chain'][i % 4] : m.type === 'imm' ? ['Mould service on shot count', 'Hydraulic oil and filter', 'Tie-bar lubrication'][i % 3] : 'Mixer blade and seal check',
      basis: m.type === 'ext' ? 'Run hours' : m.type === 'imm' ? 'Shots' : 'Batches', pct, due: pct >= 100 ? 'Overdue' : `${Math.round((100 - pct) * 0.6) + 1} d` }); }
  return out.sort((a, b) => b.pct - a.pct); }
export const SPARES = [['Gearbox bearing 22320', 6, 4, 'OK', 21], ['Heater band 90 mm barrel', 38, 30, 'OK', 7], ['Screw and barrel set 90 mm', 1, 2, 'Low', 75], ['Vacuum pump mechanical seal', 9, 12, 'Low', 14], ['Haul-off belt', 14, 10, 'OK', 10],
  ['Hydraulic seal kit · 250 T', 5, 4, 'OK', 12], ['Cutter blade 160 mm', 3, 8, 'Low', 5], ['Thermocouple J type', 120, 60, 'OK', 4]];
export function toolLife(pid) { const list = scope(pid); const dies = ofType(list, 'ext').map(m => ({ plant: PLANT[m.plant].name, id: m.id, tool: 'Die · ' + m.product.split(' · ')[0], pct: m.dieLife, kind: 'Die' }));
  const moulds = ofType(list, 'imm').map(m => ({ plant: PLANT[m.plant].name, id: m.id, tool: 'Mould · ' + m.mould, pct: m.life, kind: 'Mould' }));
  return [...dies, ...moulds].sort((a, b) => b.pct - a.pct).slice(0, 10); }

/* ---------- utilities and energy ---------- */
export const ENERGY_SPLIT = [['Extrusion', 46], ['Injection moulding', 17], ['CPD mixing', 8], ['Chilled water', 15], ['Compressed air', 8], ['Lighting and other', 6]];
export function energyRows() { return PLANTS.map(P => { const r = rng('en-' + P.id); const idle = r1(4.5 + (P.udt - 5) * 1.1 + r() * 2); const md = Math.round(P.kva * (0.82 + r() * 0.14));
  return { id: P.id, name: P.name, kwh: P.kwh, best: Math.round(P.kwh * (0.9 + r() * 0.03)), idle, nonprod: r1(7 + r() * 5), md, kva: P.kva, mdPct: r1((md / P.kva) * 100), pf: r1(0.955 + r() * 0.04, 3), mwh: r1((P.t * 3 * P.kwh) / 1000),
    air: r1(0.158 + r() * 0.05, 3), leak: Math.round(P.id === 'ATH' ? 31 : 12 + r() * 14), kwtr: r1(0.72 + r() * 0.2, 2), chwBand: Math.round(P.id === 'CHN' ? 86 : 91 + r() * 8) }; }); }
