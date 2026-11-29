/* Seeded history for the digital logbook demo (Kaveri Forge & Engineering, Hosur).
   Everything is deterministic: hash(key) decides each value, and timestamps are anchored to the current hour.
   Rows have the shape of server submissions { id, ref, by, at, values } with values keyed by the form's field ids.
   Where a db is passed, logged readings are the plant model's hourly tag values, so entries match the trends and the alerts. */
import { hash } from '../engine.js';

const H = 3600e3, D = 24 * H, IST = 5.5 * H, DAYS = 30;
const u = k => { let h = hash('logbook|' + k); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };   // uniform 0..1, well mixed
const g = k => (u(k + 'a') + u(k + 'b') + u(k + 'c') + u(k + 'd') - 2) * 1.73;   // about normal(0, 1)
const pick = (arr, k) => arr[Math.floor(u(k) * arr.length) % arr.length];
const rnd = (v, d = 0) => { const p = 10 ** d; return Math.round(v * p) / p; };
const pad = (n, w = 2) => String(n).padStart(w, '0');
const ist = t => new Date(t + IST);
export const istHour = t => ist(t).getUTCHours();
const dateStr = t => { const d = ist(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const dtStr = t => `${dateStr(t)}T${pad(ist(t).getUTCHours())}:${pad(ist(t).getUTCMinutes())}`;
const dow = t => ist(t).getUTCDay();
const hour0 = now => Math.floor((now + IST) / H) * H - IST;                // start of the current hour on the IST clock

export const SHIFTS = [{ id: 'A', label: 'A (06–14)', start: 6 }, { id: 'B', label: 'B (14–22)', start: 14 }, { id: 'C', label: 'C (22–06)', start: 22 }];
export const shiftOf = t => { const h = istHour(t); return h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C'; };
const shiftLabel = id => SHIFTS.find(s => s.id === id).label;

export const AREAS = ['Billet preparation', 'Forge shop', 'Heat treatment', 'Machining and finishing', 'Utilities', 'QC laboratory'];
export const PEOPLE = {
  'Billet preparation': { A: ['T. Dinesh'], B: ['X. Joseph'], C: ['R. Kumar'] },
  'Forge shop': { A: ['S. Murugan', 'K. Anand'], B: ['P. Selvam', 'G. Suresh'], C: ['M. Iqbal', 'V. Ramesh'] },
  'Heat treatment': { A: ['A. Thomas'], B: ['N. Gowda'], C: ['D. Babu'] },
  'Machining and finishing': { A: ['L. Priya', 'J. Mary'], B: ['T. Arun', 'K. Vinod'], C: ['B. Naveen'] },
  Utilities: { A: ['E. Raju'], B: ['F. Karthik'], C: ['Y. Prakash'] },
  'QC laboratory': { A: ['R. Devi'], B: ['H. Fathima'], C: ['C. Mohan'] },
};
export const SUPERVISOR = { A: 'W. Rajan', B: 'I. Manoj', C: 'Z. Ganesh' };
export const ROLES = { maintSup: 'U. Shankar', maintHead: 'O. Venkatesh', qa: 'S. Lakshmi', qHead: 'A. Krishnan', plantHead: 'Q. Narayanan', prodMgr: 'N. Subramani', safety: 'M. Fernandes' };
const TECHS = ['E. Raju', 'F. Karthik', 'Y. Prakash'];
const op = (area, sh, k) => pick(PEOPLE[area][sh], k);

/* machines with the one reading that matters most on their logsheet: [asset, area, tag, label, unit] */
export const MACHINES = [
  ['IH-01', 'Billet preparation', 'billet_temp', 'Billet temp', '°C'], ['IH-02', 'Billet preparation', 'billet_temp', 'Billet temp', '°C'],
  ['FP-01', 'Forge shop', 'oil_temp', 'Oil temp', '°C'], ['FP-02', 'Forge shop', 'oil_temp', 'Oil temp', '°C'], ['TP-01', 'Forge shop', 'clutch_air', 'Clutch air', 'bar'], ['TP-02', 'Forge shop', 'clutch_air', 'Clutch air', 'bar'],
  ['HF-01', 'Heat treatment', 'zone2_temp', 'Zone 2', '°C'], ['QT-01', 'Heat treatment', 'oil_temp', 'Quench oil', '°C'], ['TF-01', 'Heat treatment', 'temp', 'Temper', '°C'],
  ['CNC-01', 'Machining and finishing', 'coolant_conc', 'Coolant', '%'], ['CNC-02', 'Machining and finishing', 'coolant_conc', 'Coolant', '%'], ['VMC-01', 'Machining and finishing', 'coolant_conc', 'Coolant', '%'],
  ['SB-01', 'Machining and finishing', 'ammeter', 'Wheel current', 'A'], ['MPI-01', 'Machining and finishing', 'uv_intensity', 'UV-A', 'µW/cm²'],
  ['AC-01', 'Utilities', 'pressure', 'Air pressure', 'bar'], ['CT-01', 'Utilities', 'supply_temp', 'CW supply', '°C'],
];
const AREA_OF = Object.fromEntries(MACHINES.map(m => [m[0], m[1]]));

/* ---------- plant model access (hourly logged values) ---------- */
function hourly(db, asset, tag, from, to) {
  if (!db) return null;
  const h = db.history(asset, tag, from, to, 'hour'); if (!h) return null;
  const m = new Map(); h.points.forEach(p => m.set(Math.round(p.t / H), p.v)); return m;
}
const val = (map, t, fallback) => (map && map.has(Math.round(t / H)) ? map.get(Math.round(t / H)) : fallback);
const oolOf = (db, asset, tag, v) => { const t = db && db.tagDef(asset, tag); if (!t || v == null) return false; return (t.lo != null && v < t.lo) || (t.hi != null && v > t.hi); };

/* =====================================================================
   Submissions, one generator per form
   ===================================================================== */
const memo = new Map();
const cached = (key, fn) => { if (!memo.has(key)) memo.set(key, fn()); return memo.get(key); };
const row = (prefix, n, by, at, values, meta) => ({ id: `seed-${prefix}-${n}`, ref: `${prefix}-${pad(n, 4)}`, by, at, values, ...(meta ? { meta } : {}) });
/* a drawn signature for seeded rows (an inline SVG, so the submissions table can show it like a real one) */
const sig = name => { const k = hash(name), a = 8 + (k % 9), b = 30 - ((k >> 4) % 12), c2 = 10 + ((k >> 8) % 14);
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="50" viewBox="0 0 200 50"><path d="M10 ${30 + (k % 6)} C 25 ${a}, 38 ${b + 14}, 50 ${c2 + 12} S 78 ${a}, 92 ${b} S 120 ${40 - a / 2}, 136 ${c2} S 168 ${b + 6}, 190 ${20 + (k % 12)}" fill="none" stroke="#1c2b4a" stroke-width="2" stroke-linecap="round"/><text x="12" y="46" font-family="sans-serif" font-size="9" fill="#5d6f82">${name}</text></svg>`); };
const SLOT = t => `${pad(istHour(t))}:00`;
const PARTS = ['Crankshaft CS-2140', 'Connecting rod CR-0915', 'Wheel hub WH-3306', 'Flange FL-1208'];

/* 1. machine hourly logsheet, forging presses (the form's readings are press readings) */
function logsheetRows(now, db) {
  const t0 = hour0(now), from = t0 - DAYS * D; const out = []; let n = 9000;
  [['FP-02', 'IH-02', 340, 'CS-2140 / die D-118'], ['FP-01', 'IH-01', 290, 'CR-0915 / die D-204']].forEach(([m, ih, amps, part]) => {
    const oil = hourly(db, m, 'oil_temp', from, t0), pr = hourly(db, m, 'hyd_pressure', from, t0), die = hourly(db, m, 'die_temp', from, t0), cur = hourly(db, m, 'motor_current', from, t0),
      bil = hourly(db, ih, 'billet_temp', from, t0), cw = hourly(db, 'CT-01', 'supply_temp', from, t0), sr = hourly(db, m, 'stroke_rate', from, t0);
    let counter = m === 'FP-02' ? 1482300 : 2217800;
    for (let i = DAYS * 24; i >= 1; i--) {
      const t = t0 - i * H, k = m + '|log|' + Math.round(t / H), sh = shiftOf(t);
      const status = u(k + 'st') < 0.03 ? 'Idle' : u(k + 'st') < 0.09 ? 'Die change' : 'Running';
      const strokes = status === 'Running' ? Math.round(val(sr, t, 410 + g(k + 's') * 14)) : status === 'Die change' ? 120 : 0; counter += strokes;
      if (u(k + 'miss') < 0.022) continue;                         // a missed entry: no row
      const o = val(oil, t, rnd(48 + g(k + 'o'), 1)), p = val(pr, t, rnd((m === 'FP-02' ? 285 : 265) + g(k + 'p') * 4)), dT = val(die, t, rnd(225 + g(k + 'd') * 8)), b = val(bil, t, rnd(1210 + g(k + 'b') * 8)), w = val(cw, t, rnd(31 + g(k + 'w') * 0.4, 1));
      const hot = o > 60, cwHot = w > 35, abn = hot || cwHot || u(k + 'abn') < 0.012;
      const late = u(k + 'late') < 0.03, by = op('Forge shop', sh, k);
      out.push(row('LOG', n++, by, t + (late ? 24 + u(k + 'm') * 30 : 3 + u(k + 'm') * 9) * 60e3, {
        machine: m, date: dateStr(t), shift: shiftLabel(sh), slot: SLOT(t), status, part,
        oil_temp: o, hyd_pressure: p, die_temp: Math.round(dT), billet_temp: Math.round(b), motor_current: Math.round(val(cur, t, amps + g(k + 'c') * 8)), cw_in: w, counter,
        checks: ['Die lubrication spray working', 'No oil leak at ram or manifold', 'Light curtain and guards OK', 'Die clamps tight', 'Descaler working', 'Ejector working'].filter((_, j) => u(k + 'ck' + j) > 0.015),
        oil_level: u(k + 'lvl') < 0.02 ? 'Low' : 'Normal', abnormal: abn ? 'Yes' : 'No', ...(abn ? { abn_type: hot || cwHot ? 'Temperature' : pick(['Noise or vibration', 'Leak', 'Quality of forging'], k + 'ty'),
          remark: hot ? `Oil temperature ${o} °C, above the 60 °C limit. Cooler outlet pipe hot. Supervisor informed from the app.` : cwHot ? 'Cooling water inlet warm, told utilities.' : 'Checked with shift supervisor, running under watch.' } : {}),
        operator: by, sign: sig(by) }, { late, ool: hot || cwHot }));
    }
  });
  return out.sort((a, b) => b.at - a.at);
}

/* 2. preventive maintenance checklists: daily on every machine, weekly on Mondays */
export const PM_ITEMS = [['c_lube', 'Lubrication points and auto-lube level', 0.02], ['c_leak', 'Hydraulic, air or water leaks', 0.034], ['c_filter', 'Filters and strainers', 0.027], ['c_cooler', 'Oil cooler ΔT and fouling', 0.016],
  ['c_fasteners', 'Fasteners, tie rods, foundation bolts', 0.009], ['c_safety', 'Guards, interlocks, emergency stop', 0.011], ['c_electrical', 'Panel, terminals and earthing', 0.007]];
function pmRows(now) {
  const t0 = hour0(now), out = []; let n = 5200;
  for (let d = DAYS - 1; d >= 0; d--) {
    const day = Math.floor((t0 + IST) / D) * D - IST - d * D;               // 00:00 IST of that day
    MACHINES.forEach(([m], mi) => {
      const weekly = dow(day + 12 * H) === 1 && mi % 2 === Math.floor(d / 7) % 2 || (m === 'QT-01' && dow(day + 12 * H) === 1) || (m === 'FP-02' && dow(day + 12 * H) === 1);
      const t = day + (7.4 + mi * 0.28 + u(m + d + 'pt') * 0.4) * H; if (t > now) return;
      const k = `${m}|pm|${d}`; if (u(k + 'miss') < 0.04 && !(m === 'QT-01' && weekly)) return;   // PM not done: 96 % compliance
      const v = { asset: m, date: dateStr(t), pm_type: weekly ? 'Weekly' : 'Daily', pm_order: `4000 ${21000 + (hash(k) % 900)}`, loto: weekly };
      let bad = 0;
      PM_ITEMS.forEach(([id, , p]) => { let x = u(k + id) < p * (weekly ? 2.2 : 1) ? 'Not OK' : 'OK';
        if (id === 'c_cooler' && weekly && m === 'QT-01' && d <= 21) x = 'Not OK';
        if (id === 'c_cooler' && weekly && m === 'FP-02' && d <= 7) x = 'Not OK';
        if (id === 'c_leak' && m === 'TP-01' && d <= 19 && u(k + 'tp') < 0.3) x = 'Not OK';
        if (id === 'c_cooler' && !/^(FP|QT|AC|IH)/.test(m)) x = 'NA';
        if (x === 'Not OK') bad++; v[id] = x; });
      const coolerDt = m === 'QT-01' ? rnd(Math.max(4.2, 10.5 - Math.max(0, 28 - d) * 0.24 + g(k + 'dt') * 0.3), 1) : m === 'FP-02' ? rnd(d <= 7 ? 6.3 + g(k + 'dt') * 0.3 : 10.8 + g(k + 'dt') * 0.5, 1) : rnd(11 + g(k + 'dt') * 0.8, 1);
      Object.assign(v, { m_vib: rnd(2.3 + g(k + 'v') * 0.4, 1), m_brg: Math.round(56 + g(k + 'b') * 4), ...(v.c_cooler !== 'NA' ? { m_cooler_dt: coolerDt } : {}), m_filter_dp: rnd(0.6 + u(k + 'f') * 0.5, 2), ...(weekly ? { m_ir: Math.round(120 + u(k + 'ir') * 200) } : {}) });
      const tech = pick(TECHS, k + 'tech');
      Object.assign(v, { findings: bad ? (v.c_cooler === 'Not OK' ? `Cooler ΔT ${coolerDt} °C, below 8 °C. Tubes or plates fouled, cleaning needed.` : v.c_leak === 'Not OK' ? 'Leak found at fitting, tightened. Seal to be replaced at next stop.' : 'Item needs attention, see checklist.') : 'All points checked, no abnormality.',
        ...(u(k + 'sp') < 0.12 ? { spares: pick(['Return filter element 10 µm × 1', 'Grease cartridge × 2', 'Hydraulic hose 1/2" × 1', 'V-belt B-68 × 2'], k + 'spn'), spare_cost: Math.round(600 + u(k + 'sc') * 5200) } : {}),
        wo_needed: bad ? 'Yes' : 'No', technician: tech, tech_sign: sig(tech), supervisor: ROLES.maintSup });
      out.push(row('PM', n++, tech, t, v, { bad, weekly }));
    });
  }
  return out.sort((a, b) => b.at - a.at);
}

/* 3. lab records: hardness per heat-treatment lot (about 9 a day), chemistry per heat (2 a day) */
function labRows(now) {
  const t0 = hour0(now), out = []; let n = 7731, lot = 4417, heat = 22871;
  const first = t0 - 9 * H;                                              // lot L-4417 was sampled 9 hours ago
  for (let i = -3; i < 262; i++) {
    const ts = first - i * 2.7 * H + (u('lab' + i) - 0.5) * 0.6 * H; if (ts < t0 - DAYS * D) break;
    const L = lot - i, k = 'lab|' + L, sh = shiftOf(ts), daysAgo = (t0 - ts) / D;
    let hb = 293 + g(k) * 6.2 - (daysAgo < 5 ? 6.5 : 0);
    if (i === 0) hb = 263; else if (L === 4352) hb = 266; else if (L === 4291) hb = 324; else if (L === 4233) hb = 267; else hb = Math.min(319, Math.max(271, hb));
    const oos = hb < 269 || hb > 321, tat = (i === 0 ? 1.2 : 1.5 + u(k + 't') * 1.3) * H, analyst = op('QC laboratory', sh, k);
    out.push(row('LAB', n - i, analyst, ts + tat, { sample_id: `LAB-${n - i}`, lot: `H-${heat - Math.floor(Math.max(0, i) / 5)} / L-${L}`, part: i === 0 ? PARTS[0] : pick(PARTS, k + 'p'), stage: 'After heat treatment', sampled_at: dtStr(ts), instrument: 'Hardness tester HBT-01',
      hardness: Math.round(hb), hardness_min: Math.round(hb - 3 - u(k + 'mn') * 5), grain: 7, micro: oos && hb < 269 ? 'Not OK' : 'Tempered martensite, OK', mpi: 'No indication', result: oos ? 'OOS' : 'PASS', disposition: oos ? (i === 0 ? 'Hold' : 'Re-harden and temper') : 'Release',
      ...(oos ? { remark: i === 0 ? 'Hardness low on all 5 pieces. TF-01 chart shows 594–596 °C for this lot. Lot on hold, QA informed.' : 'Out of specification, lot held and re-treated.' } : {}),
      analyst, sign: sig(analyst), ...(i === 0 ? {} : { reviewer: ROLES.qa }) }, { kind: 'hardness', lot: 'L-' + L, sampled: ts, tat: tat / H, oos }));
  }
  for (let j = 0; j < 60; j++) {
    const ts = t0 - (4 + j * 12 + u('chem' + j) * 3) * H, k = 'chem|' + j, sh = shiftOf(ts), analyst = op('QC laboratory', sh, k), tat = (0.6 + u(k + 't') * 0.7) * H;
    out.push(row('LAB', 5100 - j, analyst, ts + tat, { sample_id: `LAB-${5100 - j}`, lot: `H-${heat + 3 - j}`, part: pick(PARTS, k + 'p'), stage: 'Incoming bar', sampled_at: dtStr(ts), instrument: 'Spectrometer SPM-01',
      c: rnd(0.41 + g(k + 'c') * 0.008, 3), mn: rnd(0.76 + g(k + 'm') * 0.02, 2), cr: rnd(1.04 + g(k + 'r') * 0.025, 2), mo: rnd(0.21 + g(k + 'o') * 0.008, 3), s: rnd(0.018 + u(k + 's') * 0.01, 3),
      result: 'PASS', disposition: 'Release', analyst, sign: sig(analyst), reviewer: ROLES.qa }, { kind: 'chemistry', sampled: ts, tat: tat / H, oos: false }));
  }
  return out.sort((a, b) => b.at - a.at);
}

/* 4. breakdowns with RCA. Root-cause mix and the TP-01 repeat follow the plant's alert e4. */
export const ROOT_CATS = [['Wear, no PM task', 0.29], ['PM not done or late', 0.18], ['Operating outside limits', 0.16], ['Wrong or poor spare', 0.11], ['Design weakness', 0.08], ['Operator error', 0.08], ['Utility failure', 0.07], ['Unknown', 0.03]];
const BD_CODES = { Hydraulic: ['HY-04 Pump or seal failure', 'HY-01 Hydraulic oil overheating'], Pneumatic: ['PN-03 Clutch air pressure low'], Mechanical: ['ME-02 Die clamp or ejector', 'ME-07 Bearing failure'], Electrical: ['EL-05 Sensor or limit switch', 'EL-09 Drive or converter trip'], Process: ['PR-02 Furnace temperature deviation'], Utility: ['UT-01 Cooling water', 'UT-03 Compressed air'] };
const BD_ASSETS = ['FP-01', 'FP-02', 'TP-02', 'IH-01', 'IH-02', 'HF-01', 'TF-01', 'CNC-01', 'CNC-02', 'VMC-01', 'SB-01', 'AC-01', 'BS-01', 'FP-01', 'IH-02', 'CNC-02'];
function breakdownRows(now) {
  const t0 = hour0(now), out = []; let n = 1188; const RES = [1188, 1179, 1171, 1164];
  const next = () => { while (RES.includes(n)) n--; return n--; };
  const add = (hoursAgo, asset, type, code, cat, minutes, o = {}) => {
    const num = o.num || next(), start = t0 - hoursAgo * H + u('bd' + hoursAgo) * 0.6 * H, end = start + minutes * 60e3, k = 'bd|' + num, sh = shiftOf(start), tech = pick(TECHS, k);
    const daysAgo = hoursAgo / 24, closeDays = o.open ? null : rnd(1.5 + u(k + 'cl') * (u(k + 'slow') < 0.16 ? 11 : 5), 1);
    const status = o.open || closeDays > daysAgo ? 'open' : 'closed';
    out.push(row('BD', num, tech, end + (20 + u(k + 'a') * 70) * 60e3, { asset, start: dtStr(start), end: dtStr(end), bd_type: type, failure_code: code, symptom: o.symptom || pick(['Machine tripped during cycle, alarm on HMI.', 'Abnormal noise, operator stopped the machine.', 'Parts out of position, cycle stopped.', 'Pressure not building, cycle time long.'], k + 's'),
      downtime: Math.round(minutes), loss_qty: Math.round(minutes * (AREA_OF[asset] === 'Forge shop' ? 6.2 : 1.4)), repeat: o.repeat ? 'Yes' : 'No', safety: false,
      why1: o.why ? o.why[0] : 'Component failed in service', ...(o.why ? { why2: o.why[1], why3: o.why[2], why4: o.why[3], why5: o.why[4] } : { why2: 'Wear or setting drifted over time', why3: 'Not found at the last PM' }), root_cat: cat,
      corrective: o.corrective || 'Failed part replaced or reset, machine tested and released to production.', preventive: o.preventive || 'Add a check to the weekly PM and keep one spare in stores.', pa_owner: ROLES.maintSup, pa_due: dateStr(end + 7 * D),
      ...(u(k + 'sp') < 0.6 ? { spares: pick(['Proximity sensor M18 × 1', 'Hydraulic seal kit × 1', 'Contactor 65 A × 1', 'Bearing 22316 × 1', 'Solenoid valve coil × 1'], k + 'spn'), cost: Math.round(1800 + u(k + 'c') * 42000) } : {}),
      prepared: tech, approver: o.repeat ? 'Plant head (repeat failure)' : 'Maintenance head', sign: sig(tech) }, { start, minutes, status, closeDays, sh, asset, cat, type, code }));
  };
  const TPW = ['Clutch slipped: air pressure at the clutch was below 5.0 bar', 'Air leaking at the rotary union', 'Union seal worn', 'Union past its service life, not in the PM plan', 'PM task list not updated after the clutch retrofit'];
  const tp = (h, m, rep, num) => add(h, 'TP-01', 'Pneumatic', 'PN-03 Clutch air pressure low', 'Wear, no PM task', m, { num, open: true, repeat: rep, why: TPW, symptom: 'Slide stopped short of bottom dead centre, clutch slipping.', corrective: 'Re-tightened union fitting, pressure restored to 5.6 bar.', preventive: 'Replace rotary union 4410-RU-25 and add a pressure switch interlock at 5.0 bar. Add the union to the monthly PM.' });
  const plan = [];
  for (let d = 0; d < DAYS; d++) { const cnt = u('bdn' + d) < 0.32 ? 2 : u('bdn' + d) < 0.86 ? 1 : 0; for (let j = 0; j < cnt; j++) plan.push(d * 24 + 6 + u(`bdh${d}${j}`) * 17); }
  const fixed = [[4.6, 115, true, 1188], [6 * 24 + 5, 210, true, 1179], [12 * 24 + 9, 165, true, 1171], [19 * 24 + 2, 200, false, 1164]];
  const all = [...plan.map(h => ({ h })), ...fixed.map(f => ({ h: f[0], f }))].sort((a, b) => a.h - b.h);
  all.forEach(x => {
    if (x.f) return tp(x.h, x.f[1], x.f[2], x.f[3]);
    const k = 'bdp|' + Math.round(x.h), asset = pick(BD_ASSETS, k + 'as'); let acc = 0; const rr = u(k + 'cat'); const cat = (ROOT_CATS.find(c => (acc += c[1]) >= rr) || ROOT_CATS[0])[0];
    const type = cat === 'Utility failure' ? 'Utility' : /^(FP|BS)/.test(asset) ? pick(['Hydraulic', 'Mechanical', 'Electrical'], k + 'ty') : /^(HF|TF)/.test(asset) ? pick(['Process', 'Electrical'], k + 'ty') : pick(['Mechanical', 'Electrical'], k + 'ty');
    add(x.h, asset, type, pick(BD_CODES[type], k + 'cd'), cat, 35 + u(k + 'm') * u(k + 'm2') * 260);
  });
  return out.sort((a, b) => b.at - a.at);
}

/* 5. production entries: one per line per shift */
export const LINES = [['Press line 1', 2600, 'Connecting rod CR-0915'], ['Press line 2', 1100, 'Crankshaft CS-2140'], ['Heat treatment line', 3400, 'Crankshaft CS-2140'], ['Machining cell', 780, 'Wheel hub WH-3306'], ['Shot blast and MPI', 3300, 'Connecting rod CR-0915']];
export const REJECTS = ['Laps and folds', 'Underfill', 'Scale pits', 'Trim mismatch', 'Hardness', 'Crack at MPI', 'Dimension', 'Handling damage'];
const REJ_W = { 'Press line 1': [5, 4, 3, 4, 0, 0, 0, 1], 'Press line 2': [5, 3, 5, 2, 0, 0, 0, 1], 'Heat treatment line': [0, 0, 1, 0, 8, 0, 0, 1], 'Machining cell': [0, 1, 1, 0, 0, 0, 7, 2], 'Shot blast and MPI': [1, 0, 2, 0, 0, 6, 0, 2] };
function productionRows(now) {
  const t0 = hour0(now), out = []; let n = 3600;
  const s0 = shiftStartOf(t0);
  const bds = cached('bd' + t0, () => breakdownRows(now));
  for (let i = 1; i <= DAYS * 3; i++) {
    const st = s0 - i * 8 * H, sh = shiftOf(st);
    LINES.forEach(([line, plan0, product], li) => {
      const k = `prod|${line}|${Math.round(st / H)}`; const plan = plan0;
      const bd = bds.filter(b => b.meta.start >= st && b.meta.start < st + 8 * H && ((line === 'Press line 1' && /^(FP-01|TP-01|IH-01)/.test(b.meta.asset)) || (line === 'Press line 2' && /^(FP-02|TP-02|IH-02)/.test(b.meta.asset)) || (line === 'Heat treatment line' && /^(HF|QT|TF)/.test(b.meta.asset)) || (line === 'Machining cell' && /^(CNC|VMC)/.test(b.meta.asset)))).reduce((a, b) => a + b.meta.minutes, 0);
      const setup = u(k + 'su') < 0.45 ? Math.round(18 + u(k + 'su2') * 30) : 0, mat = u(k + 'mat') < 0.12 ? Math.round(10 + u(k + 'm2') * 25) : 0, q = u(k + 'q') < 0.2 ? Math.round(8 + u(k + 'q2') * 14) : 0, ut = u(k + 'ut') < 0.05 ? Math.round(10 + u(k + 'u2') * 30) : 0, oth = u(k + 'ot') < 0.2 ? Math.round(5 + u(k + 'o2') * 12) : 0;
      const dt = bd + setup + mat + q + ut + oth, total = Math.round(plan * Math.min(1.03, (1 - dt / 480) * (1.0 + g(k + 'e') * 0.02)));
      const rejR = (line === 'Heat treatment line' ? 0.006 : 0.017) + u(k + 'r') * 0.012, rwR = 0.006 + u(k + 'w') * 0.009;
      let reject = Math.round(total * rejR), rework = Math.round(total * rwR);
      if (line === 'Heat treatment line' && i === 2) rework += 412;       // lot L-4417 to be re-treated
      const w = REJ_W[line], order = w.map((x, j) => [REJECTS[j], x * (0.5 + u(k + 'rw' + j))]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
      const leader = op(li < 2 ? 'Forge shop' : li === 2 ? 'Heat treatment' : 'Machining and finishing', sh, k), delay = (0.9 + u(k + 'dl') * 2.6) * H;   // supervisor approval, then the SAP posting
      out.push(row('PRD', n--, leader, st + 8 * H + delay, { date: dateStr(st), shift: shiftLabel(sh), line, order: `1000 ${48000 + (hash(line + Math.floor(st / (3 * D))) % 900)}`, product, manpower: li < 2 ? 6 : 3,
        plan_qty: plan, good_qty: total - reject - rework, reject_qty: reject, rework_qty: rework, counter_end: total + Math.round(u(k + 'cn') * 3), reject_reasons: order.slice(0, 3).map(x => x[0]), top_reject: reject ? order[0][0] : 'None',
        ...(bd ? { dt_breakdown: Math.round(bd) } : {}), ...(setup ? { dt_setup: setup } : {}), ...(mat ? { dt_material: mat } : {}), ...(q ? { dt_quality: q } : {}), ...(ut ? { dt_utility: ut } : {}), ...(oth ? { dt_other: oth } : {}),
        ...(bd ? { remark: `Breakdown ${Math.round(bd)} min, see breakdown register.` } : {}), operator: leader, supervisor: SUPERVISOR[sh], sign: sig(leader) }, { st, line, delayH: delay / H, split: order.map(x => [x[0], x[1]]) }));
    });
  }
  return out.sort((a, b) => b.at - a.at);
}
/** start (ms) of the shift that contains t */
function shiftStartOf(t) { const hs = hour0(t), h = istHour(hs), s = h >= 6 && h < 14 ? 6 : h >= 14 && h < 22 ? 14 : 22; return hs - ((h - s + 24) % 24) * H; }
export { shiftStartOf };

/* 6. shift handover and safety observation: three areas, every shift */
function handoverRows(now) {
  const t0 = hour0(now), s0 = shiftStartOf(t0), out = []; let n = 2400; const next = { A: 'B', B: 'C', C: 'A' };
  const OBS = [['Unsafe condition', 'Oil on the floor near the power pack, cleaned and barricaded.'], ['Unsafe act', 'Operator without face shield at the press, corrected and counselled.'], ['Unsafe condition', 'Billet conveyor guard left open after die change, closed.'], ['Near miss', 'Hot forging fell from the tong near the trim press, no injury. Tong jaws to be replaced.'], ['Unsafe condition', 'Quench oil mist near the furnace discharge, exhaust damper opened.']];
  for (let i = 1; i <= DAYS * 3; i++) {
    const st = s0 - i * 8 * H, sh = shiftOf(st);
    ['Forge shop', 'Heat treatment', 'Machining and finishing'].forEach(area => {
      const k = `ho|${area}|${Math.round(st / H)}`; if (u(k + 'miss') < 0.02) return;
      const obs = u(k + 'ob') < 0.13 ? pick(OBS, k + 'obs') : null;
      out.push(row('SHO', n--, SUPERVISOR[sh], st + 8 * H - (2 + u(k + 't') * 14) * 60e3, { date: dateStr(st), shift: shiftLabel(sh), area, from: SUPERVISOR[sh], to: SUPERVISOR[next[sh]],
        running: area === 'Forge shop' ? 'FP-01, FP-02, TP-02, IH-01, IH-02' : area === 'Heat treatment' ? 'HF-01, QT-01, TF-01' : 'CNC-01, CNC-02, VMC-01, SB-01, MPI-01',
        ...(area === 'Forge shop' && i <= 1 ? { stopped: 'TP-01 stopped with clutch slip (4th time), maintenance replacing the rotary union.' } : {}),
        open_points: area === 'Heat treatment' && i <= 2 ? 'Lot L-4417 on hold for hardness, do not move to machining. TF-01 thermocouple offset to be verified.' : area === 'Forge shop' && i <= 3 ? 'FP-02 oil temperature rising, cooler cleaning planned at the 14:00 die change. Watch the hourly reading.' : pick(['No open points.', 'Die D-204 near end of life, change planned next shift.', 'First-piece approval pending after setup.', 'One operator short, logsheet round shared.'], k + 'op'),
        permits: u(k + 'pm') < 0.15 ? ['Hot work'] : ['None'], unsafe: obs ? obs[0] : 'No', ...(obs ? { unsafe_where: area, unsafe_what: obs[1] } : {}), housekeeping: 3 + Math.floor(u(k + 'hk') * 2.6), ppe: u(k + 'ppe') > 0.05, sign_out: sig(SUPERVISOR[sh]), ack: true }, { obs: !!obs }));
    });
  }
  return out.sort((a, b) => b.at - a.at);
}

const GEN = { 'machine-logsheet': logsheetRows, 'pm-checklist': pmRows, 'lab-record': labRows, 'breakdown-rca': breakdownRows, 'production-entry': productionRows, 'shift-handover': handoverRows };
/** every seeded row of a form for the last 30 days, newest first */
export function allRows(formId, now = Date.now(), db) {
  const fn = GEN[formId]; if (!fn) return [];
  return cached(`${formId}|${hour0(now)}|${db ? 1 : 0}`, () => fn(now, db).filter(r => r.at <= now));
}
/** rows for the form's Submissions tab: the newest 200 of the last 30 days */
export function seedSubmissions(formId, db) {
  return allRows(formId, db ? db.now : Date.now(), db).slice(0, 200);
}

/* =====================================================================
   Logbook today: the shift's schedule of entries as a status matrix
   ===================================================================== */
export const REGISTERS = [
  { id: 'log', form: 'machine-logsheet', name: 'Machine logsheets', asset: 'REG-LOG' }, { id: 'pm', form: 'pm-checklist', name: 'PM checklists', asset: 'REG-PM' }, { id: 'lab', form: 'lab-record', name: 'Lab records', asset: 'REG-LAB' },
  { id: 'bd', form: 'breakdown-rca', name: 'Breakdown and RCA', asset: 'REG-BD' }, { id: 'prod', form: 'production-entry', name: 'Production entries', asset: 'REG-PROD' }, { id: 'sho', form: 'shift-handover', name: 'Handover and safety', asset: 'REG-SHO' }];
function scheduleRows() {
  const rows = [];
  MACHINES.forEach(([m, area, tag, lbl, unit]) => { const every = area === 'Utilities' ? 4 : /^(SB|MPI)/.test(m) ? 8 : 1;
    rows.push({ id: 'log-' + m, reg: 'log', area, asset: m, tag, lbl, unit, name: `${m} logsheet`, freq: every === 1 ? 'Hourly' : every === 4 ? 'Every 4 h' : 'Once a shift', slots: [0, 1, 2, 3, 4, 5, 6, 7].filter(s => s % every === 0) }); });
  [['Forge shop', 'FP-01, FP-02, TP-01, TP-02'], ['Heat treatment', 'HF-01, QT-01, TF-01'], ['Machining and finishing', 'CNC, VMC, SB-01, MPI-01'], ['Utilities', 'AC-01, CT-01'], ['Billet preparation', 'BS-01, IH-01, IH-02']].forEach(([area, what]) =>
    rows.push({ id: 'pm-' + area, reg: 'pm', area, name: `Daily PM · ${what}`, freq: 'Daily (A shift)', slots: [1], onlyShift: 'A', approve: true, maint: true }));
  rows.push({ id: 'pm-w-QT', reg: 'pm', area: 'Heat treatment', asset: 'QT-01', name: 'Weekly PM · QT-01 quench tank', freq: 'Weekly', slots: [3], onlyShift: 'A', approve: true, maint: true });
  rows.push({ id: 'lab-hb', reg: 'lab', area: 'QC laboratory', asset: 'HBT-01', name: 'Hardness per heat-treatment lot', freq: 'Per lot (about 2 h)', slots: [0, 2, 4, 6], lab: true });
  rows.push({ id: 'lab-chem', reg: 'lab', area: 'QC laboratory', asset: 'SPM-01', name: 'Chemistry per heat', freq: 'Per heat', slots: [1, 5], lab: true });
  rows.push({ id: 'lab-mpi', reg: 'lab', area: 'QC laboratory', asset: 'MPI-01', name: 'MPI bath and UV check', freq: 'Once a shift', slots: [0], lab: true });
  LINES.forEach(([line], i) => rows.push({ id: 'prod-' + i, reg: 'prod', area: i < 2 ? 'Forge shop' : i === 2 ? 'Heat treatment' : 'Machining and finishing', name: `Production · ${line}`, freq: 'Shift end', slots: [7], approve: true }));
  ['Forge shop', 'Heat treatment', 'Machining and finishing'].forEach(a => rows.push({ id: 'sho-' + a, reg: 'sho', area: a, name: `Handover · ${a}`, freq: 'Shift end', slots: [7], sup: true }));
  rows.push({ id: 'bd-TP', reg: 'bd', area: 'Forge shop', asset: 'TP-01', name: 'Breakdown RCA · TP-01 clutch slip', freq: 'On breakdown', slots: [], bd: true });
  return rows;
}
/** shifts the board can show: the running shift and the two before it */
export function shiftChoices(now = Date.now()) {
  const cur = shiftStartOf(now);
  return [0, 1, 2].map(i => { const st = cur - i * 8 * H, id = shiftOf(st); return { key: String(i), id, start: st, end: st + 8 * H, current: i === 0, label: `${id} shift${i === 0 ? ' · now' : ''}`, long: `${shiftLabel(id)} · ${ist(st).getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][ist(st).getUTCMonth()]}` }; });
}
/** status of every entry due in a shift. cell.status: done | late | missed | due | upcoming | approval */
export function todayBoard(now, shiftKey, db) {
  const sh = shiftChoices(now).find(s => s.key === shiftKey) || shiftChoices(now)[0];
  const slots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => sh.start + i * H);
  const tp = hour0(now) - 5 * H;                                           // TP-01 breakdown time
  const rows = scheduleRows().filter(r => !r.onlyShift || r.onlyShift === sh.id).map(r => {
    const map = r.tag ? hourly(db, r.asset, r.tag, sh.start, sh.end) : null;
    const who = r.maint ? pick(TECHS, r.id + sh.start) : r.sup ? SUPERVISOR[sh.id] : op(r.lab ? 'QC laboratory' : r.area, sh.id, r.id + sh.start);
    let sl = r.slots;
    if (r.bd) sl = tp >= sh.start && tp < sh.end ? [Math.min(7, Math.floor((tp - sh.start) / H) + 2)] : [];
    const cells = slots.map((t, i) => {
      if (!sl.includes(i)) return null;
      const k = `${r.id}|${Math.round(t / H)}`, dueAt = r.slots.length === 1 && r.slots[0] === 7 ? sh.end : t, grace = r.reg === 'log' ? 15 : r.reg === 'lab' ? 120 : 45;
      const nightGap = sh.id === 'C' && r.area === 'Machining and finishing' && r.reg === 'log' && i >= 3 && i <= 7;
      const c = { i, t, dueAt, by: who, k };
      if (dueAt > now) return { ...c, status: 'upcoming' };
      const age = (now - dueAt) / 60e3;
      if (r.bd) return { ...c, status: 'due', overdue: true, note: 'RCA BD-1188 not yet submitted. 4th repeat: goes to the plant head.' };
      if (age < grace && u(k + 'now') < (r.reg === 'log' ? 0.45 : 0.75)) return { ...c, status: 'due' };
      const miss = u(k + 'miss') < (nightGap ? 0.52 : 0.012), late = u(k + 'late') < (nightGap ? 0.2 : 0.035);
      if (miss) return age < 60 ? { ...c, status: 'due', overdue: true } : { ...c, status: 'missed', note: nightGap ? 'One operator on three machines. Reminder acknowledged from the supervisor’s tablet.' : 'No entry in the slot. Escalated to the shift supervisor.' };
      const at = dueAt + (late ? grace + 6 + u(k + 'm') * 28 : 2 + u(k + 'm') * (grace * 0.6)) * 60e3;
      if (at > now) return { ...c, status: 'due', overdue: late };
      const v = map ? val(map, t, null) : null, lotT = hour0(now) - 9 * H, ool = r.tag ? oolOf(db, r.asset, r.tag, v) : r.id === 'lab-hb' && lotT >= t && lotT < t + 2 * H;
      const pmBad = r.id === 'pm-w-QT' || (r.maint && u(k + 'bad') < 0.18);
      const flag = ool || pmBad;
      const appr = r.approve && (sh.current ? u(k + 'ap') < 0.6 : u(k + 'ap') < 0.12) || (flag && r.lab);
      return { ...c, at, status: appr ? 'approval' : late ? 'late' : 'done', v, ool: flag,
        note: ool && r.tag ? `${r.lbl} ${v} ${r.unit}: out of limit, workflow opened` : flag && r.lab ? 'Lot L-4417 hardness 263 HBW: OOS, hold waiting for QA' : pmBad ? (r.id === 'pm-w-QT' ? 'Item 4 oil cooler Not OK (3rd week): work order drafted' : '1 item Not OK: work order drafted') : appr ? (r.maint ? 'Waiting for maintenance supervisor sign-off' : 'Waiting for shift supervisor approval before SAP posting') : late ? 'Entered after the grace time' : '' };
    }).filter(Boolean);
    return { ...r, who, cells };
  }).filter(r => r.cells.length);
  const all = rows.flatMap(r => r.cells), n = s => all.filter(c => c.status === s).length;
  return { shift: sh, slots, rows, counters: { due: all.length, done: n('done') + n('approval'), late: n('late'), missed: n('missed'), open: n('due'), upcoming: n('upcoming'), approval: n('approval'), ool: all.filter(c => c.ool).length } };
}

/* =====================================================================
   Entry analytics: what comes out of the entries
   ===================================================================== */
export const TREND_PARAMS = [
  { id: 'fp02', asset: 'FP-02', tag: 'oil_temp', name: 'FP-02 hydraulic oil temperature', form: 'machine-logsheet', hours: 72 },
  { id: 'qt01', asset: 'QT-01', tag: 'oil_temp', name: 'QT-01 quench oil temperature', form: 'machine-logsheet', hours: 480 },
  { id: 'tf01', asset: 'TF-01', tag: 'temp', name: 'TF-01 tempering temperature', form: 'machine-logsheet', hours: 72 },
  { id: 'tp01', asset: 'TP-01', tag: 'clutch_air', name: 'TP-01 clutch air pressure', form: 'machine-logsheet', hours: 72 },
  { id: 'cnc02', asset: 'CNC-02', tag: 'coolant_conc', name: 'CNC-02 coolant concentration', form: 'machine-logsheet', hours: 168 },
];
/** hourly logged readings with limits; out-of-limit entries carry `x` */
export function readingTrend(db, id) {
  const P = TREND_PARAMS.find(p => p.id === id) || TREND_PARAMS[0], t = db.tagDef(P.asset, P.tag), to = db.anchor, from = to - P.hours * H;
  const step = P.hours > 200 ? 4 : P.hours > 100 ? 2 : 1;
  const pts = db.history(P.asset, P.tag, from, to, 'hour').points.filter((_, i) => i % step === 0).map(p => { const out = (t.lo != null && p.v < t.lo) || (t.hi != null && p.v > t.hi); return { t: p.t, v: p.v, x: out ? p.v : null, out }; });
  pts.forEach((p, i) => { if (p.out && i > 0 && !pts[i - 1].out) pts[i - 1].x = pts[i - 1].v; });   // join the marked run to the line
  const firstOut = pts.find(p => p.out);
  return { ...P, unit: t.unit, lo: t.lo === 0 ? null : t.lo, hi: t.hi, base: t.base, points: pts, entries: pts.length, out: pts.filter(p => p.out).length, firstOut: firstOut ? firstOut.t : null, days: P.hours / 24 };
}
export function pmStats(now) {
  const rows = allRows('pm-checklist', now);
  const items = PM_ITEMS.map(([id, name]) => ({ id, name, value: rows.filter(r => r.values[id] === 'Not OK').length })).sort((a, b) => b.value - a.value);
  const total = items.reduce((a, b) => a + b.value, 0); let acc = 0; items.forEach(i => { acc += i.value; i.cum = Math.round((acc / total) * 100); });
  const byAsset = {}; rows.forEach(r => { if (r.meta.bad) byAsset[r.values.asset] = (byAsset[r.values.asset] || 0) + r.meta.bad; });
  const rep = {}; rows.forEach(r => PM_ITEMS.forEach(([id, name]) => { if (r.values[id] === 'Not OK') { const k = r.values.asset + '|' + name; rep[k] = (rep[k] || 0) + 1; } }));
  const repeats = Object.entries(rep).filter(e => e[1] >= 2).map(([k, n]) => ({ asset: k.split('|')[0], item: k.split('|')[1], n })).sort((a, b) => b.n - a.n).slice(0, 5);
  const due = Math.round(rows.length / 0.96);
  return { items, total, checks: rows.length, due, compliance: Math.round((rows.length / due) * 100), assets: Object.entries(byAsset).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6), repeats };
}
export function breakdownStats(now) {
  const rows = allRows('breakdown-rca', now), n = rows.length, mins = rows.reduce((a, r) => a + r.meta.minutes, 0);
  const cats = ROOT_CATS.map(([name]) => { const rs = rows.filter(r => r.meta.cat === name); return { name, value: rs.length, hours: rnd(rs.reduce((a, r) => a + r.meta.minutes, 0) / 60, 1) }; }).filter(c => c.value).sort((a, b) => b.hours - a.hours);
  const assets = {}; rows.forEach(r => { const a = assets[r.meta.asset] = assets[r.meta.asset] || { asset: r.meta.asset, n: 0, min: 0 }; a.n++; a.min += r.meta.minutes; });
  const run = DAYS * 24 * 0.82;                                           // loaded hours per machine in 30 days
  const top = Object.values(assets).map(a => ({ ...a, mttr: rnd(a.min / a.n / 60, 1), mtbf: Math.round((run - a.min / 60) / a.n), hours: rnd(a.min / 60, 1) })).sort((a, b) => b.min - a.min).slice(0, 6);
  const older = rows.filter(r => now - r.meta.start > 7 * D), closed7 = older.filter(r => r.meta.status === 'closed' && r.meta.closeDays <= 7).length;
  return { n, hours: rnd(mins / 60, 1), mttr: rnd(mins / n / 60, 1), mtbf: Math.round((run * 16 - mins / 60) / n), cats, top, open: rows.filter(r => r.meta.status === 'open').length, closed7Pct: Math.round((closed7 / older.length) * 100), repeats: rows.filter(r => r.values.repeat === 'Yes').length };
}
export function labStats(now) {
  const rows = allRows('lab-record', now), hb = rows.filter(r => r.meta.kind === 'hardness').slice(0, 60).reverse();
  const pts = hb.map(r => ({ n: r.meta.lot, v: r.values.hardness, x: r.meta.oos ? r.values.hardness : null, ref: r.ref }));
  const all = rows.filter(r => r.meta.kind === 'hardness'), mean = all.reduce((a, r) => a + r.values.hardness, 0) / all.length, sd = Math.sqrt(all.reduce((a, r) => a + (r.values.hardness - mean) ** 2, 0) / all.length);
  return { points: pts, lsl: 269, usl: 321, mean: rnd(mean, 1), sd: rnd(sd, 1), cpk: rnd(Math.min(mean - 269, 321 - mean) / (3 * sd), 2), tests: rows.length, oos: rows.filter(r => r.meta.oos).length, passPct: rnd((1 - rows.filter(r => r.meta.oos).length / rows.length) * 100, 1), tat: rnd(rows.reduce((a, r) => a + r.meta.tat, 0) / rows.length, 1),
    oosList: rows.filter(r => r.meta.oos).map(r => ({ ref: r.ref, lot: r.meta.lot, v: r.values.hardness, at: r.at, disp: r.values.disposition })) };
}
export function productionStats(now, line) {
  const rows = allRows('production-entry', now).filter(r => r.values.line === line);
  const days = {}; rows.forEach(r => { const k = r.values.date; const d = days[k] = days[k] || { name: k.slice(8) + '/' + k.slice(5, 7), t: r.meta.st, plan: 0, good: 0, rework: 0, reject: 0 }; d.plan += r.values.plan_qty; d.good += r.values.good_qty; d.rework += r.values.rework_qty; d.reject += r.values.reject_qty; });
  const daily = Object.values(days).sort((a, b) => a.t - b.t).slice(-14);
  const rej = {}; rows.forEach(r => { const tot = r.meta.split.reduce((a, x) => a + x[1], 0) || 1; r.meta.split.forEach(([name, w]) => { rej[name] = (rej[name] || 0) + (r.values.reject_qty * w) / tot; }); });
  const dt = { Breakdown: 0, 'Die change and setup': 0, 'No material': 0, 'Quality stop': 0, 'Power, air, water': 0, Other: 0 };
  rows.forEach(r => { const v = r.values; dt.Breakdown += v.dt_breakdown || 0; dt['Die change and setup'] += v.dt_setup || 0; dt['No material'] += v.dt_material || 0; dt['Quality stop'] += v.dt_quality || 0; dt['Power, air, water'] += v.dt_utility || 0; dt.Other += v.dt_other || 0; });
  const sum = f => rows.reduce((a, r) => a + r.values[f], 0), plan = sum('plan_qty'), good = sum('good_qty'), reject = sum('reject_qty'), rework = sum('rework_qty');
  return { daily, plan, good, reject, rework, attain: rnd((good / plan) * 100, 1), rejPct: rnd((reject / (good + reject + rework)) * 100, 2), rwPct: rnd((rework / (good + reject + rework)) * 100, 2),
    rejects: Object.entries(rej).map(([name, v]) => ({ name, value: Math.round(v) })).sort((a, b) => b.value - a.value).slice(0, 6), downtime: Object.entries(dt).map(([name, v]) => ({ name, value: Math.round(v / 60) })).sort((a, b) => b.value - a.value),
    delayH: rnd(rows.reduce((a, r) => a + r.meta.delayH, 0) / rows.length, 1) };
}
/** entry compliance (% on time): rows × the last 14 days. mode 'shift' = area and shift, 'person' = operator */
export function complianceHeat(now, mode = 'shift') {
  const day0 = Math.floor((hour0(now) + IST) / D) * D - IST, cols = Array.from({ length: 14 }, (_, i) => day0 - (13 - i) * D);
  const names = mode === 'shift' ? AREAS.filter(a => a !== 'Billet preparation').flatMap(a => ['A', 'B', 'C'].map(s => ({ name: `${a.replace(' and finishing', '').replace('QC laboratory', 'QC lab')} · ${s}`, area: a, sh: s })))
    : Object.entries(PEOPLE).flatMap(([area, s]) => Object.entries(s).flatMap(([sh, ps]) => ps.map(p => ({ name: p, area, sh })))).filter(p => p.area !== 'Billet preparation');
  const rows = names.map(r => ({ ...r, values: cols.map((t, i) => {
    const k = `${mode}|${r.name}|${Math.round(t / D)}`; let v = 96.6 + g(k) * 1.6 - (r.sh === 'C' ? 1.2 : 0);
    if (r.sh === 'C' && r.area === 'Machining and finishing' && i >= 10) v = [78, 71, 66, 62][i - 10] + g(k) * 2;
    if (r.area === 'Utilities' && i === 4) v -= 9;
    return Math.max(55, Math.min(100, Math.round(v)));
  }) }));
  rows.forEach(r => { r.avg = Math.round(r.values.reduce((a, b) => a + b, 0) / r.values.length); });
  return { cols, rows };
}

/* =====================================================================
   Workflow tracker: workflows started by an entry
   ===================================================================== */
export const STAGES = [['raised', 'Raised'], ['ack', 'Acknowledged'], ['action', 'Action'], ['verify', 'Verified'], ['closed', 'Closed']];
export const WF_TYPES = { abnormal: 'Abnormal reading', pm: 'PM check Not OK', breakdown: 'Breakdown RCA', lab: 'Lab out of spec', production: 'Production entry', missed: 'Missed entry', safety: 'Safety observation' };
const TR = (who, role, min, act, comment) => ({ who, role, min, act, comment });
/** min = minutes ago; slaH = hours allowed for the current stage; level = escalation level reached (0 none, 1 supervisor, 2 manager, 3 plant head) */
export const WORKFLOWS = [
  { id: 'WF-2291', type: 'abnormal', form: 'machine-logsheet', ref: 'FP-02 hourly logsheet', asset: 'FP-02', title: 'FP-02 hydraulic oil 67 °C, limit 60 °C', stage: 'action', raised: 246, stageMin: 6, slaH: 4, level: 1, owner: ROLES.maintHead, ownerRole: 'Maintenance head', next: 'Approve WO 4500 3382 (₹58,400)', event: 'e1',
    entry: [['Hydraulic oil temperature', '61 °C at first flag, 67 °C now', 'bad'], ['Limit', '35–60 °C'], ['Main ram pressure', '268 bar (285 normal)', 'warn'], ['Cooling water inlet', '34.5 °C', 'warn'], ['Operator remark', 'Cooler outlet pipe hot. Supervisor informed from the app.']],
    trail: [TR('K. Anand', 'Press operator', 246, 'Submitted', 'Out-of-limit reading flagged at entry, remark added.'), TR('Maintenance Workflow Agent', 'Agent', 244, 'Raised', 'Trend rising 30 h; PM item “oil cooler” Not OK last week. Sent to shift supervisor.'), TR('W. Rajan', 'Shift supervisor', 242, 'Acknowledged', 'Seen at the press. Stroke rate reduced, maintenance called.'), TR('F. Karthik', 'Maintenance technician', 150, 'Inspected', 'Cooler ΔT 6 °C. Plates fouled. Needs cleaning, 2 h job.'), TR('Maintenance Workflow Agent', 'Agent', 6, 'Work order drafted', 'WO 4500 3382 for the 14:00 die change. Above ₹50,000: waiting for the maintenance head (P-03).')] },
  { id: 'WF-2288', type: 'lab', form: 'lab-record', ref: 'LAB-7731', asset: 'HBT-01', title: 'Lot L-4417 hardness 263 HBW, spec 269–321', stage: 'ack', raised: 462, stageMin: 21, slaH: 2, level: 0, owner: ROLES.qa, ownerRole: 'QA in-charge', next: 'Approve the quality hold in SAP QM', event: 'e3',
    entry: [['Hardness, mean of 5', '263 HBW', 'bad'], ['Specification', '269–321 HBW'], ['Lot / heat', 'L-4417 / H-22871 · 412 pcs · 5.9 t'], ['Tempering temperature logged', '594–596 °C (limit 570–590)', 'bad'], ['Analyst remark', 'Low on all 5 pieces. Lot on hold, QA informed.']],
    trail: [TR('H. Fathima', 'Lab analyst · B shift', 462, 'Submitted', 'Result marked OOS at entry.'), TR('Lab (LIMS) Agent', 'Agent', 460, 'Raised', 'Scope found from production entries: full lot, 412 pcs. Chemistry in spec. TF-01 ran 14–16 °C high.'), TR('I. Manoj', 'Shift supervisor · B', 448, 'Acknowledged', 'Lot tagged red and moved to the hold area.'), TR('Lab (LIMS) Agent', 'Agent', 21, 'Hold drafted', 'Quality hold drafted in SAP QM; needs the QA in-charge (P-05).')] },
  { id: 'WF-2253', type: 'breakdown', form: 'breakdown-rca', ref: 'BD-1164', asset: 'TP-01', title: 'TP-01 clutch slip: preventive action 12 days overdue', stage: 'action', raised: 19 * 1440, stageMin: 12 * 1440, slaH: 168, level: 3, owner: ROLES.maintSup, ownerRole: 'Maintenance supervisor', next: 'Replace rotary union, fit pressure interlock', event: 'e4',
    entry: [['Failure code', 'PN-03 Clutch air pressure low'], ['Repeat', '4 breakdowns in 30 days · 11.5 h lost', 'bad'], ['Root cause', 'Worn rotary union seal, not in the PM plan'], ['Preventive action', 'Replace union 4410-RU-25, add pressure switch interlock'], ['Due', '12 days ago', 'bad']],
    trail: [TR('E. Raju', 'Maintenance technician', 19 * 1440, 'Submitted', 'Breakdown 200 min. Re-tightened fitting.'), TR('Breakdown RCA Agent', 'Agent', 19 * 1440 - 30, 'RCA drafted', '5-why drafted from the entry; root cause category: wear, no PM task.'), TR('O. Venkatesh', 'Maintenance head', 18 * 1440, 'Approved', 'Approved. Replace union within 7 days.'), TR('Breakdown RCA Agent', 'Agent', 12 * 1440, 'Escalated · level 1', 'Preventive action overdue. Reminder to owner and maintenance head.'), TR('Breakdown RCA Agent', 'Agent', 6 * 1440, 'Escalated · level 2', '3rd breakdown with the same code. Sent to the production manager.'), TR('Breakdown RCA Agent', 'Agent', 270, 'Escalated · level 3', '4th breakdown (BD-1188). Sent to the plant head under SOP-PRD-007 clause 4.6.'), TR('Q. Narayanan', 'Plant head', 240, 'Comment', 'Do it today. Report at 17:00.')] },
  { id: 'WF-2294', type: 'breakdown', form: 'breakdown-rca', ref: 'BD-1188', asset: 'TP-01', title: 'TP-01 breakdown 115 min: RCA entry not submitted', stage: 'raised', raised: 275, stageMin: 275, slaH: 4, level: 1, owner: 'Y. Prakash', ownerRole: 'Maintenance technician', next: 'Submit the breakdown and RCA entry',
    entry: [['Clutch air pressure logged', '4.7 bar (minimum 5.0)', 'bad'], ['Downtime', '115 min · press line 1'], ['Linked RCA', 'BD-1164, open 19 days']],
    trail: [TR('K. Anand', 'Operator · A shift', 275, 'Submitted', 'Logsheet: status Breakdown, clutch slipping.'), TR('Breakdown RCA Agent', 'Agent', 273, 'Raised', 'Breakdown above 30 min: RCA entry asked from maintenance. Same code as BD-1164.'), TR('Breakdown RCA Agent', 'Agent', 33, 'Escalated · level 1', 'No entry after 4 h. Reminder to the maintenance supervisor.')] },
  { id: 'WF-2240', type: 'pm', form: 'pm-checklist', ref: 'PM-QT01 weekly', asset: 'QT-01', title: 'QT-01 oil cooler Not OK three weeks in a row', stage: 'action', raised: 6 * 1440 + 200, stageMin: 44, slaH: 72, level: 2, owner: ROLES.maintHead, ownerRole: 'Maintenance head', next: 'Approve the cooler job for Sunday’s furnace stop', event: 'e2',
    entry: [['Item 4 · oil cooler ΔT above 8 °C', 'Not OK (ΔT 4.4 °C)', 'bad'], ['Earlier weeks', 'Not OK · ΔT 6.1 and 5.2 °C', 'warn'], ['Quench oil temperature logged', '84 °C (limit 80)', 'bad'], ['Technician finding', 'Tubes fouled, cleaning needed.']],
    trail: [TR('F. Karthik', 'Maintenance technician', 6 * 1440 + 200, 'Submitted', 'Weekly PM, item 4 Not OK.'), TR('Maintenance Workflow Agent', 'Agent', 6 * 1440 + 198, 'Raised', 'Same item Not OK on the two earlier weekly PMs, no work order on record.'), TR('U. Shankar', 'Maintenance supervisor', 6 * 1440, 'Acknowledged', 'Will plan at the next stop.'), TR('Maintenance Workflow Agent', 'Agent', 3 * 1440, 'Escalated · level 1', 'Quench oil now above 80 °C in the logsheet. Hardness trending low.'), TR('Maintenance Workflow Agent', 'Agent', 44, 'Escalated · level 2', 'Work order drafted for Sunday; furnace load cut to 520 kg/h proposed.')] },
  { id: 'WF-2296', type: 'missed', form: 'machine-logsheet', ref: 'REG-LOG · C shift', asset: 'CNC-02', title: 'Machining cell, C shift: 9 logsheet entries missed', stage: 'ack', raised: 510, stageMin: 130, slaH: 8, level: 2, owner: ROLES.prodMgr, ownerRole: 'Production manager', next: 'Decide: second operator or 2-hourly round', event: 'e5',
    entry: [['Missed entries (24 h)', '9 on CNC-01, CNC-02, VMC-01', 'bad'], ['Slots', '01:00 to 05:00'], ['Roster', '1 operator for 3 machines since Monday', 'warn'], ['Last coolant value on CNC-02', '5.3 % (minimum 5 %)', 'warn']],
    trail: [TR('Logbook Compliance Agent', 'Agent', 510, 'Raised', 'Third missed slot in the shift. Reminder sent to the cell tablet.'), TR('Logbook Compliance Agent', 'Agent', 480, 'Escalated · level 1', 'No sign-in at the cell tablet since 00:40. Sent to shift supervisor.'), TR('Z. Ganesh', 'Shift supervisor · C', 455, 'Acknowledged', 'Operator is alone on three machines. Cannot do hourly rounds.'), TR('Logbook Compliance Agent', 'Agent', 130, 'Escalated · level 2', 'Fourth night in a row. Proposal sent to the production manager.')] },
  { id: 'WF-2295', type: 'production', form: 'production-entry', ref: 'PRD · press line 2 · C', asset: 'FP-02', title: 'Press line 2, C shift: 1,012 good against plan 1,100', stage: 'verify', raised: 345, stageMin: 318, slaH: 1, level: 1, owner: 'SAP PP', ownerRole: 'ERP posting', next: 'Confirm the posting (2nd retry due)',
    entry: [['Plan / good / reject / rework', '1,100 / 1,012 / 21 / 9 pcs'], ['Counter check', '1,042 strokes: matches', 'good'], ['Downtime', 'Setup 34 min · reduced stroke rate'], ['Main reject', 'Scale pits']],
    trail: [TR('V. Ramesh', 'Line leader · C shift', 345, 'Submitted', ''), TR('Production Reporting Agent', 'Agent', 344, 'Checked', 'Quantities match the stroke counter within 0.1 %.'), TR('Z. Ganesh', 'Shift supervisor · C', 330, 'Approved', 'OK.'), TR('Production Reporting Agent', 'Agent', 328, 'SAP sync failed', 'Order 1000 48213 locked by another user. Retry after 5 min.'), TR('Production Reporting Agent', 'Agent', 323, 'SAP sync failed', 'Still locked. Retry after 20 min, planner told.'), TR('Production Reporting Agent', 'Agent', 318, 'Escalated · level 1', 'Told the production planner to release the order lock.')] },
  { id: 'WF-2297', type: 'production', form: 'production-entry', ref: 'PRD · HT line · C', asset: 'HF-01', title: 'Heat treatment line, C shift: entry waiting for approval', stage: 'raised', raised: 52, stageMin: 52, slaH: 1, level: 0, owner: SUPERVISOR.C, ownerRole: 'Shift supervisor · C', next: 'Approve, then it posts to SAP PP',
    entry: [['Plan / good / reject / rework', '3,400 / 2,948 / 19 / 433 pcs'], ['Rework', '412 pcs of lot L-4417 to be re-treated', 'warn'], ['Downtime', 'Quality stop 22 min']],
    trail: [TR('D. Babu', 'Line leader · C shift', 52, 'Submitted', 'Lot L-4417 booked as rework.'), TR('Production Reporting Agent', 'Agent', 51, 'Checked', 'Rework quantity matches the lot on hold. Sent to supervisor.')] },
  { id: 'WF-2293', type: 'safety', form: 'shift-handover', ref: 'SHO · forge · C', asset: 'TP-02', title: 'Near miss: hot forging fell from the tong at TP-02', stage: 'action', raised: 395, stageMin: 300, slaH: 24, level: 0, owner: ROLES.safety, ownerRole: 'Safety officer', next: 'Replace tong jaws, toolbox talk',
    entry: [['Observation', 'Near miss', 'warn'], ['Location', 'Press line 2, trim press'], ['What was done', 'Area cleared, tong taken out of use.']],
    trail: [TR('Z. Ganesh', 'Shift supervisor · C', 395, 'Submitted', 'In the handover.'), TR('Shift Summary Agent', 'Agent', 394, 'Raised', 'Classified as near miss, assigned to the safety officer.'), TR('M. Fernandes', 'Safety officer', 300, 'Acknowledged', 'New jaws issued from stores. Talk at B shift start.')] },
  { id: 'WF-2290', type: 'abnormal', form: 'machine-logsheet', ref: 'LOG-TF01 21:00', asset: 'TF-01', title: 'TF-01 tempering 595 °C, limit 590 °C', stage: 'action', raised: 14 * 60, stageMin: 500, slaH: 12, level: 1, owner: ROLES.maintSup, ownerRole: 'Maintenance supervisor', next: 'Enter thermocouple offset, 9-point survey',
    entry: [['Tempering temperature', '595 °C', 'bad'], ['Limit', '570–590 °C'], ['Remark', 'Controller shows 580. Check thermocouple changed on Thursday.']],
    trail: [TR('N. Gowda', 'Operator · B shift', 14 * 60, 'Submitted', 'Out-of-limit reading flagged at entry.'), TR('Maintenance Workflow Agent', 'Agent', 14 * 60 - 2, 'Raised', 'Thermocouple replaced 3 days ago; offset not entered (PM remark).'), TR('I. Manoj', 'Shift supervisor · B', 14 * 60 - 20, 'Acknowledged', 'Setpoint lowered by hand to 566 for now.'), TR('Maintenance Workflow Agent', 'Agent', 500, 'Escalated · level 1', 'Lot L-4417 failed hardness. Offset correction is now urgent.')] },
  { id: 'WF-2281', type: 'pm', form: 'pm-checklist', ref: 'PM-5621', asset: 'FP-01', title: 'FP-01 return filter indicator red', stage: 'verify', raised: 1440 + 380, stageMin: 200, slaH: 24, level: 0, owner: ROLES.maintSup, ownerRole: 'Maintenance supervisor', next: 'Verify OK at today’s daily PM',
    entry: [['Item 3 · filters and strainers', 'Not OK', 'bad'], ['Filter ΔP', '1.6 bar (limit 1.5)', 'warn']],
    trail: [TR('E. Raju', 'Maintenance technician', 1440 + 380, 'Submitted', ''), TR('Maintenance Workflow Agent', 'Agent', 1440 + 378, 'Raised', 'Work order WO 4500 3371, element reserved from stores.'), TR('U. Shankar', 'Maintenance supervisor', 1440 + 300, 'Approved', ''), TR('Y. Prakash', 'Maintenance technician', 200, 'Done', 'Element replaced, ΔP 0.5 bar.')] },
  { id: 'WF-2286', type: 'abnormal', form: 'machine-logsheet', ref: 'LOG-CT01 08:00', asset: 'CT-01', title: 'CT-01 cooling water supply 34.5 °C, rising', stage: 'ack', raised: 290, stageMin: 250, slaH: 8, level: 0, owner: 'E. Raju', ownerRole: 'Utilities technician', next: 'Check fan belt and fill',
    entry: [['Cooling water supply', '34.5 °C (limit 35)', 'warn'], ['Linked', 'WF-2291 FP-02 oil temperature']],
    trail: [TR('E. Raju', 'Utilities · A shift', 290, 'Submitted', ''), TR('Maintenance Workflow Agent', 'Agent', 289, 'Raised', 'Pre-alarm: within 0.5 °C of the limit and linked to FP-02.'), TR('W. Rajan', 'Shift supervisor · A', 250, 'Acknowledged', '')] },
  { id: 'WF-2270', type: 'lab', form: 'lab-record', ref: 'LAB-7666', asset: 'HBT-01', title: 'Lot L-4352 hardness 266 HBW: re-treated', stage: 'closed', raised: 7 * 1440 + 400, stageMin: 4 * 1440, slaH: 72, level: 0, owner: ROLES.qHead, ownerRole: 'Quality head', next: '',
    entry: [['Hardness, mean of 5', '266 HBW', 'bad'], ['Disposition', 'Re-harden and temper'], ['Re-test', '291 HBW · PASS', 'good']],
    trail: [TR('R. Devi', 'Lab analyst · A shift', 7 * 1440 + 400, 'Submitted', 'OOS at entry.'), TR('S. Lakshmi', 'QA in-charge', 7 * 1440 + 360, 'Approved', 'Hold approved.'), TR('A. Thomas', 'Heat treatment', 5 * 1440, 'Done', 'Lot re-treated.'), TR('R. Devi', 'Lab analyst', 4 * 1440 + 200, 'Verified', 'Re-test 291 HBW.'), TR('A. Krishnan', 'Quality head', 4 * 1440, 'Closed', 'Released.')] },
  { id: 'WF-2276', type: 'breakdown', form: 'breakdown-rca', ref: 'BD-1181', asset: 'IH-02', title: 'IH-02 converter trip: RCA closed in 4 days', stage: 'closed', raised: 9 * 1440, stageMin: 5 * 1440, slaH: 168, level: 0, owner: ROLES.maintHead, ownerRole: 'Maintenance head', next: '',
    entry: [['Failure code', 'EL-09 Drive or converter trip'], ['Root cause', 'Coil water flow switch set too close to normal flow'], ['Preventive action', 'Switch reset to 95 L/min, added to weekly PM', 'good']],
    trail: [TR('F. Karthik', 'Maintenance technician', 9 * 1440, 'Submitted', ''), TR('O. Venkatesh', 'Maintenance head', 8 * 1440, 'Approved', ''), TR('F. Karthik', 'Maintenance technician', 6 * 1440, 'Done', ''), TR('Breakdown RCA Agent', 'Agent', 5 * 1440, 'Closed', 'No repeat; verification window started.')] },
  { id: 'WF-2298', type: 'abnormal', form: 'machine-logsheet', ref: 'LOG-CNC02 05:00', asset: 'CNC-02', title: 'CNC-02 coolant concentration 5.3 %, near the 5 % minimum', stage: 'raised', raised: 95, stageMin: 95, slaH: 4, level: 0, owner: SUPERVISOR.A, ownerRole: 'Shift supervisor · A', next: 'Acknowledge and top up',
    entry: [['Coolant concentration', '5.3 %', 'warn'], ['Limit', '5–9 %'], ['Entries in the last 4 nights', '2 of 28', 'bad']],
    trail: [TR('B. Naveen', 'Operator · C shift', 95, 'Submitted', ''), TR('Maintenance Workflow Agent', 'Agent', 94, 'Raised', 'Pre-alarm: within 0.5 % of the minimum. Sent to shift supervisor.')] },
];

/* =====================================================================
   Paper to digital: the value story
   ===================================================================== */
/* [register, department, pages per month on paper, live?, form id] */
export const PAPER_REGISTERS = [
  ['Forging press hourly logsheet (FP-01, FP-02)', 'Forge', 124, 1, 'machine-logsheet'], ['Trimming press hourly logsheet', 'Forge', 124, 1, 'machine-logsheet'], ['Induction heater log (billet temperature)', 'Forge', 124, 1, 'machine-logsheet'], ['Die change and die life register', 'Forge', 36, 1], ['First-piece approval register', 'Forge', 62, 1], ['Billet shear cut-weight register', 'Forge', 62, 1],
  ['Hardening furnace log (zones, belt speed, carbon potential)', 'Heat treatment', 186, 1, 'machine-logsheet'], ['Quench oil temperature and level log', 'Heat treatment', 93, 1, 'machine-logsheet'], ['Tempering furnace log', 'Heat treatment', 93, 1, 'machine-logsheet'], ['Heat-treatment lot traveller', 'Heat treatment', 270, 1], ['Thermocouple and SAT/TUS register (CQI-9)', 'Heat treatment', 12, 1],
  ['CNC and VMC hourly logsheet', 'Machining', 186, 1, 'machine-logsheet'], ['Coolant concentration register', 'Machining', 31, 1], ['Tool change and tool life register', 'Machining', 62, 1], ['In-process inspection sheet', 'Machining', 186, 1], ['Shot blast log and Almen strip record', 'Finishing', 62, 1], ['MPI bath, UV intensity and crack register', 'Finishing', 93, 1],
  ['Daily PM checklist (16 machines)', 'Maintenance', 496, 1, 'pm-checklist'], ['Weekly and monthly PM checklist', 'Maintenance', 88, 1, 'pm-checklist'], ['Breakdown register', 'Maintenance', 18, 1, 'breakdown-rca'], ['RCA (5-why) file', 'Maintenance', 40, 1, 'breakdown-rca'], ['Spares issue slip book', 'Maintenance', 110, 1], ['Lubrication schedule register', 'Maintenance', 31, 1], ['Work permit register (hot work, height, LOTO)', 'Maintenance', 45, 0],
  ['Spectrometer result register', 'QC lab', 62, 1, 'lab-record'], ['Hardness test register', 'QC lab', 124, 1, 'lab-record'], ['Microstructure and grain size register', 'QC lab', 31, 1, 'lab-record'], ['CMM report file', 'QC lab', 150, 1], ['Incoming bar inspection register', 'QC lab', 44, 1], ['Quality hold and disposition register', 'QC lab', 14, 1, 'lab-record'], ['Instrument calibration register', 'QC lab', 10, 0], ['Customer complaint and 8D file', 'QC lab', 16, 0],
  ['Shift production report', 'Production', 465, 1, 'production-entry'], ['Rejection and rework register', 'Production', 93, 1, 'production-entry'], ['Downtime register', 'Production', 93, 1, 'production-entry'], ['Shift handover book', 'Production', 93, 1, 'shift-handover'], ['Safety observation and near-miss book', 'Production', 22, 1, 'shift-handover'], ['Manpower deployment sheet', 'Production', 93, 0],
  ['Compressor and cooling tower log', 'Utilities', 62, 1, 'machine-logsheet'], ['Energy meter reading register', 'Utilities', 31, 1], ['DG run log', 'Utilities', 8, 0], ['Water and ETP log', 'Utilities', 31, 0],
  ['Gate inward and outward register', 'Stores', 180, 0], ['Scrap and flash weighment register', 'Stores', 31, 1], ['Fire extinguisher and hydrant checklist', 'Safety', 12, 1], ['Training and toolbox-talk register', 'Safety', 20, 0],
].map(([name, dept, pages, live, form]) => ({ name, dept, pages, live: !!live, form: form || null }));
/** what the form checks stopped at entry in the last 30 days */
export const CAUGHT = [
  { name: 'Mandatory field left blank', value: 1286, how: 'The form cannot be submitted', paper: 'Blank cell found at audit' },
  { name: 'Out-of-limit value', value: 412, how: 'Flagged, remark asked, workflow opened', paper: 'Seen at the next review, if at all' },
  { name: 'Missing signature', value: 221, how: 'Submit blocked until signed', paper: 'Signed later in bulk' },
  { name: 'Implausible value (typing slip)', value: 173, how: 'Asked to confirm against the auto-read value', paper: 'Wrong number stays in the book' },
  { name: 'Duplicate or back-dated entry', value: 64, how: 'One entry per slot, server time stamp', paper: 'Cannot be told apart' },
  { name: 'Quantity does not match the counter', value: 38, how: 'Checked against the PLC stroke counter', paper: 'Found at month-end stock count' },
];
/** before and after for the value page; values follow the plant's KPIs */
export const AUDIT = [
  ['Who entered each value, and when', 'Initials, often added later', 'User and server time on every entry'],
  ['Changes to an entry', 'Overwriting and correction fluid', 'Versioned; old value, new value, who and why'],
  ['Retrieval of a record for an audit', '20–40 min per record from the record room', 'Seconds, by lot, machine, person or date'],
  ['Link from a reading to the action taken', 'None', 'Entry → workflow → work order → verification'],
  ['Approval evidence', 'Signature on a page', 'Time-stamped approval trail with comments'],
  ['Retention (IATF 16949 clause 7.5.3)', 'Record room, damaged pages', '7 years, append-only audit log'],
];

/* =====================================================================
   Reference values for the built-in cost, quality and overview boards.
   To use them, shared/analytics/extra.js needs one import and one line:
     import { LOGBOOK_CQ, LOGBOOK_LOSS_META, LOGBOOK_ECON } from './logbook.js';
     logbook: { cq: LOGBOOK_CQ, loss: LOGBOOK_LOSS_META, econ: LOGBOOK_ECON },
   ===================================================================== */
export const LOGBOOK_CQ = {
  perUnit: 1, contrib: 28000, copq: 14.5, oeeTarget: 85,
  w: { 'Hardness out of specification': 1.4, 'Laps and folds': 3, 'Underfill': 3, 'Scale pits': 1.2, 'Trim mismatch': 0.8, 'Cracks at MPI': 3, 'Dimension after machining': 2 },
  causes: {
    'Hardness out of specification': ['TF-01 thermocouple offset not entered; quench oil above 80 °C on QT-01', 'Correct the offset and run a 9-point survey; repair the QT-01 oil cooler', 'Heat treatment in-charge'],
    'Laps and folds': ['Billet placed off-centre and die lubrication spray missed (logsheet checks)', 'Locator check at every die change; spray check on the hourly logsheet', 'Forge shop in-charge'],
    Underfill: ['Billet weight low at BS-01 and billet temperature below 1,180 °C', 'Cut-weight check every 2 h; billet temperature limit on the logsheet', 'Forge shop in-charge'],
    'Scale pits': ['Billet temperature above 1,215 °C on IH-02, descaler pressure low', 'Lower IH-02 exit temperature to 1,195 °C; descaler check each hour', 'Process engineer'],
    'Trim mismatch': ['Trim die wear and TP-01 clutch slip (brake angle 19°)', 'Replace the TP-01 rotary union; trim die life counter in the die register', 'Maintenance head'],
    'Cracks at MPI': ['Quench delay and cold spots after furnace stops', 'Record quench delay per lot; hold lots after a furnace stop for 100 % MPI', 'Quality head'],
    'Dimension after machining': ['Coolant concentration at the 5 % minimum, tool wear on CNC-02', 'Top up at 6 %; tool life counter in the tool register', 'Machining in-charge'],
  },
};
export const LOGBOOK_LOSS_META = { unit: 'h', label: 'lost line hours', period: 'month', inr: 0.27, basis: 'contribution per press-line hour (0.96 t/h × ₹28,000/t)' };
export const LOGBOOK_ECON = { unitValue: 28000, loss: { unit: 'h', lakh: 0.27 }, lossBasis: '0.96 t/h per press line × ₹28,000/t contribution' };
