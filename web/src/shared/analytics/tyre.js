/* Navya Tyres (a fictional tyre maker) · three plants: car radial (PCR), truck and bus radial (TBR) and two-wheeler tyres.
   The process is the real tyre process: mixing → extrusion and calendering → bead → building → curing → final finish, uniformity and X-ray.
   Every number is a demo value, made to look real. All functions are deterministic (same seed, same numbers), so the server and the app agree.
   Boards that need more data keep it in their own file (analytics/tyre-<x>.js) and use the plant values from here, so the numbers agree. */
import { rng, trend, days, daily } from './prince.js';
export { rng, trend, days, daily };

export const r1 = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
export const pad = (n, w = 2) => String(n).padStart(w, '0');
export const COMPANY = 'Navya Tyres';

/* id, name, place, state, segment, what it makes, tyres a day (plan), average green tyre kg, contract kVA, max demand this month kVA,
   electric SEC kWh/kg, best week SEC, steam kg/kg, best steam, solar kWp, RE PPA MW, cure minutes (main size), OEE %, scrap %, FPY %, uniformity A grade %, PF, THD %, grid ₹/kWh, steam ₹/t,
   mixers, extruders, calenders, bead lines, building machines, curing presses, uniformity machines, X-ray machines, boilers, N2 generators, compressors, chillers, towers, transformers, DG, cameras */
const ROWS = [
  ['CHN', 'Oragadam', 'SIPCOT Oragadam, Kancheepuram', 'TN', 'PCR', 'Car and SUV radial tyres, 13 to 20 inch', 24000, 9.4, 18000, 15400, 1.14, 1.04, 1.06, 0.94, 4000, 6, 11.5, 81.4, 1.9, 96.2, 91.8, 0.988, 5.8, 7.9, 2650,
    6, 4, 2, 3, 48, 220, 10, 2, 3, 2, 6, 4, 4, 6, 3, 18],
  ['SND', 'Sanand', 'GIDC Sanand, Ahmedabad', 'GJ', 'TBR', 'Truck and bus radial tyres, 17.5 to 22.5 inch', 4200, 56, 15000, 13150, 0.98, 0.9, 1.24, 1.1, 6500, 10, 52, 78.6, 1.4, 97.1, 94.6, 0.981, 6.9, 7.4, 2480,
    5, 3, 2, 2, 26, 140, 4, 6, 3, 2, 5, 3, 3, 5, 3, 14],
  ['PNE', 'Chakan', 'MIDC Chakan, Pune', 'MH', '2W', 'Two-wheeler and three-wheeler tyres and tubes', 38000, 3.2, 9500, 8240, 1.29, 1.17, 0.96, 0.86, 2000, 0, 7.5, 83.2, 2.4, 95.4, 0, 0.976, 5.1, 9.1, 2760,
    4, 3, 1, 2, 40, 160, 4, 1, 2, 1, 4, 2, 2, 4, 2, 12],
];
export const PLANTS = ROWS.map(([id, name, place, st, seg, makes, tyres, kg, kva, md, sec, best, steam, steamBest, solar, ppa, cure, oee, scrap, fpy, gradeA, pf, thd, rate, steamRate,
  mixer, extruder, calender, bead, builder, press, tuo, xray, boiler, n2, ac, ch, ct, tr, dg, cam]) => {
  const tpd = r1((tyres * kg) / 1000, 0), kwhDay = Math.round(tpd * sec * 1000), solarDay = Math.round(solar * 4.6 * 0.94), ppaDay = Math.round(ppa * 1000 * 24 * 0.32);
  return { id, name, place, st, seg, makes, tyres, kg, tpd, kva, md, sec, best, steam, steamBest, solar, ppa, cure, oee, scrap, fpy, gradeA, pf, thd, rate, steamRate,
    mixer, extruder, calender, bead, builder, press, tuo, xray, boiler, n2, ac, ch, ct, tr, dg, cam,
    kwhDay, solarDay, ppaDay, steamTpd: r1(tpd * steam, 0), kwhTyre: r1((tpd * sec * 1000) / tyres, 2), steamTyre: r1((tpd * steam * 1000) / tyres, 1),
    made: Math.round(tyres * (oee / 82)), rePct: r1(((solarDay + ppaDay) / kwhDay) * 100, 1) };
});
export const PLANT = Object.fromEntries(PLANTS.map(p => [p.id, p]));
export const SEGMENT = { PCR: 'Car radial', TBR: 'Truck and bus radial', '2W': 'Two-wheeler' };
const sum = k => PLANTS.reduce((s, p) => s + p[k], 0);
const wavg = (k, w = 'tpd') => r1(PLANTS.reduce((s, p) => s + p[k] * p[w], 0) / sum(w), 2);
export const GROUP = { id: null, name: `All ${PLANTS.length} plants`, tyres: sum('tyres'), made: sum('made'), tpd: sum('tpd'), kva: sum('kva'), md: sum('md'), solar: sum('solar'), ppa: sum('ppa'),
  kwhDay: sum('kwhDay'), solarDay: sum('solarDay'), ppaDay: sum('ppaDay'), steamTpd: sum('steamTpd'),
  mixer: sum('mixer'), extruder: sum('extruder'), calender: sum('calender'), bead: sum('bead'), builder: sum('builder'), press: sum('press'), tuo: sum('tuo'), xray: sum('xray'),
  boiler: sum('boiler'), n2: sum('n2'), ac: sum('ac'), ch: sum('ch'), ct: sum('ct'), tr: sum('tr'), dg: sum('dg'), cam: sum('cam') };
GROUP.sec = r1(GROUP.kwhDay / GROUP.tpd / 1000, 2); GROUP.best = wavg('best'); GROUP.steam = wavg('steam'); GROUP.steamBest = wavg('steamBest');
GROUP.oee = wavg('oee'); GROUP.scrap = wavg('scrap'); GROUP.fpy = wavg('fpy'); GROUP.pf = r1(PLANTS.reduce((s, p) => s + p.pf * p.kva, 0) / GROUP.kva, 3);
GROUP.rePct = r1(((GROUP.solarDay + GROUP.ppaDay) / GROUP.kwhDay) * 100, 1);
/** A plant, or the group when pid is empty. */
export const scopeOf = pid => (pid ? PLANT[pid] : GROUP);

/* The tyre process in order: the stage key, the name, the machines of the stage and what it does. Used by the process views. */
export const STAGES = [
  ['mix', 'Mixing', ['mixer'], 'Banbury internal mixers make master batch and final batch compound from rubber, carbon black, silica, oil and chemicals.'],
  ['comp', 'Components', ['extruder', 'calender', 'bead'], 'Extruders make tread and sidewall; calenders coat steel and fabric cord; bead lines make the bead wire and apex.'],
  ['build', 'Building', ['builder'], 'Building machines put the components together into a green tyre.'],
  ['cure', 'Curing', ['press'], 'Curing presses vulcanise the green tyre in a mould with steam and nitrogen inside a bladder.'],
  ['finish', 'Final finish', ['tuo', 'xray'], 'Trimming, visual check, uniformity and balance test, X-ray, then the warehouse.'],
];

/* Electric energy split by end use, % of plant kWh, by segment. */
export const END_USE = {
  PCR: [['Mixing · Banbury motors', 31], ['Extrusion and calendering', 14], ['Building machines', 6], ['Curing presses · hydraulics', 7], ['Compressed air', 12], ['Chillers and cooling towers', 11], ['Nitrogen generation', 6], ['Lighting, HVAC and other', 6], ['Losses · transformers and cables', 7]],
  TBR: [['Mixing · Banbury motors', 34], ['Extrusion and calendering', 13], ['Building machines', 5], ['Curing presses · hydraulics', 6], ['Compressed air', 11], ['Chillers and cooling towers', 12], ['Nitrogen generation', 7], ['Lighting, HVAC and other', 5], ['Losses · transformers and cables', 7]],
  '2W': [['Mixing · Banbury motors', 29], ['Extrusion and calendering', 15], ['Building machines', 9], ['Curing presses · hydraulics', 9], ['Compressed air', 13], ['Chillers and cooling towers', 10], ['Nitrogen generation', 2], ['Lighting, HVAC and other', 6], ['Losses · transformers and cables', 7]],
};
export const endUse = P => END_USE[P ? P.seg : 'PCR'];
/* Steam split by user, % of plant steam. */
export const STEAM_USE = [['Curing presses', 71], ['Mixing · batch-off and cooling', 3], ['Hot water and tube curing', 6], ['Bladder and mould pre-heat', 5], ['Distribution and trap losses', 9], ['Condensate flash not recovered', 6]];

/* Time of day tariff: multiplier of the base rate by hour, by state. */
export const TOD = { TN: h => (h >= 6 && h < 10) || (h >= 18 && h < 22) ? 1.25 : h >= 22 || h < 5 ? 0.95 : 1, GJ: h => (h >= 7 && h < 11) || (h >= 18 && h < 22) ? 1.15 : h >= 22 || h < 6 ? 0.9 : 1,
  MH: h => (h >= 9 && h < 12) || (h >= 18 && h < 22) ? 1.2 : h >= 22 || h < 6 ? 0.85 : 1 };
export const peakHour = (P, h) => TOD[P.st](h) > 1;

/* ------------------------------------------------------------------ machines with a run state ------------------------------------------------------------------ */
export const STATES = { run: 'Running', idle: 'Idle · power on', stop: 'Stopped', stby: 'Standby', pm: 'Planned stop', trip: 'Tripped', chg: 'Mould or size change' };
export const STATE_COL = { run: 'var(--good)', idle: 'var(--warn)', stop: 'var(--line-2)', stby: 'var(--line-2)', pm: 'var(--info)', trip: 'var(--bad)', chg: 'var(--brand)' };
/* type key, label, id prefix, id width, rated kW range, family (process, finish, utility, power) */
export const ATYPES = [
  ['mixer', 'Banbury mixer', 'MX', 2, [1500, 3200], 'process'],
  ['extruder', 'Extruder · tread and sidewall', 'EX', 2, [350, 900], 'process'],
  ['calender', 'Calender · steel and fabric cord', 'CAL', 2, [400, 750], 'process'],
  ['bead', 'Bead line', 'BD', 2, [60, 140], 'process'],
  ['builder', 'Tyre building machine', 'TBM', 2, [18, 45], 'process'],
  ['press', 'Curing press', 'CP', 3, [7, 15], 'process'],
  ['tuo', 'Uniformity and balance machine', 'UF', 2, [22, 37], 'finish'],
  ['xray', 'X-ray inspection', 'XR', 2, [18, 30], 'finish'],
  ['boiler', 'Steam boiler', 'BLR', 2, [110, 220], 'utility'],
  ['n2', 'Nitrogen generator', 'N2', 2, [180, 420], 'utility'],
  ['ac', 'Air compressor', 'AC', 2, [110, 315], 'utility'],
  ['ch', 'Chiller', 'CH', 2, [150, 420], 'utility'],
  ['ct', 'Cooling tower', 'CT', 2, [15, 37], 'utility'],
  ['dg', 'DG set', 'DG', 2, [1000, 2000], 'power'],
  ['tr', 'Transformer', 'TR', 2, [2500, 5000], 'power'],
];
export const ATYPE = Object.fromEntries(ATYPES.map(t => [t[0], { key: t[0], label: t[1], pre: t[2], w: t[3], kw: t[4], fam: t[5] }]));
export const FAMILY = { process: 'Process machines', finish: 'Final finish and test', utility: 'Utilities', power: 'Power' };
/* Machines with a fixed state and a note: the same story as the alerts, the Copilot and the help text. [state, severity, note, minutes in the state] */
export const NOTES = {
  'CHN/CP-114': ['run', 'warn', 'Steam for each cure 18 % over the press average. Bladder pressure falls 0.6 bar in the cure: bladder leak.'],
  'CHN/MX-01': ['run', 'warn', 'Final batch dump temperature 124 °C against 118 °C limit. Scorch risk: Mooney of the last 9 batches is rising.'],
  'CHN/BLR-01': ['run', 'warn', 'Efficiency 78.4 % against 84 %. Condensate return 52 %, flue O₂ 6.8 %.'],
  'CHN/UF-03': ['run', 'warn', 'Radial force rejects 3.1 % against 1.2 %. Heavy tread splice from extruder EX-01.'],
  'CHN/CH-02': ['stop', 'warn', 'Stopped at 11:20 on low refrigerant pressure. Batch-off and mixer jacket water 4 °C warm.', 160],
  'CHN/EX-01': ['run', 'warn', 'Tread splice 9 mm against 4 mm since the cutter blade change at 09:10.'],
  'PNE/BD-02': ['stop', 'warn', 'Stopped on a bead wire break 38 min ago. TBM-17 waits for beads.', 38],
  'CHN/N2-02':['run', 'warn', 'Purity 99.2 % against 99.5 %. Carbon molecular sieve beds are old: more nitrogen for each cure.'],
  'SND/XR-02': ['run', 'bad', 'Belt cord spacing rejects 4.2 % against 0.8 %. Cord tension on calender CAL-02 is uneven.'],
  'SND/CAL-02': ['run', 'warn', 'Cord tension spread 14 % across the width against 6 %. Let-off brake 3 to check.'],
  'SND/MX-03': ['trip', 'bad', 'Tripped on low rotor seal oil pressure. Final batch for the TBR tread is short in 3 hours.', 12],
  'SND/TR-03': ['run', 'warn', 'Oil 79 °C at 88 % load. Current THD 7.6 % from the mixer drives.'],
  'PNE/AC-02': ['trip', 'bad', 'Tripped on high discharge temperature 109 °C. AC-03 carries the load.', 60],
  'PNE/AC-03': ['run', 'warn', 'Carries the load of AC-02 at 96 %. No reserve compressor is free.'],
  'PNE/AC-01': ['run'],
  'PNE/CH-01': ['run'],
  'PNE/TBM-17': ['idle', 'warn', 'Waiting for beads: bead line BD-02 stopped 38 min.', 38],
  'PNE/BLR-02': ['run', 'warn', '14 steam traps failed open on the press header: about 0.4 t/h of live steam lost.'],
};
/* Standard sizes: transformers in kVA, compressors in kW. */
const STD = { tr: [2500, 3150, 4000, 5000], ac: [110, 132, 160, 200, 250, 315] };
const SPAN = { run: [20, 900], idle: [8, 95], stop: [30, 2400], stby: [60, 2880], pm: [40, 300], trip: [6, 70], chg: [15, 90] };
/** Every machine of one plant with a state, the minutes in that state, the load and the power now. */
export function assets(pid) {
  const P = PLANT[pid], r = rng('ty-as-' + pid), out = [];
  for (const t of ATYPES) {
    const T = ATYPE[t[0]], n = P[T.key];
    for (let i = 0; i < n; i++) {
      const id = `${T.pre}-${pad(i + 1, T.w)}`, k = `${pid}/${id}`, x = r();
      let state;
      if (T.fam === 'power') state = T.key === 'dg' ? 'stby' : 'run';
      else if (T.key === 'press') state = x < 0.86 ? 'run' : x < 0.91 ? 'chg' : x < 0.95 ? 'stop' : x < 0.98 ? 'pm' : 'idle';
      else if (T.fam === 'utility') state = x < 0.8 ? 'run' : 'stby';
      else state = x < 0.74 ? 'run' : x < 0.84 ? 'idle' : x < 0.9 ? 'chg' : x < 0.95 ? 'stop' : 'pm';
      if (['ac', 'ch', 'boiler', 'n2'].includes(T.key) && i === n - 1 && n > 1) state = 'stby';
      const fix = NOTES[k]; if (fix) state = fix[0];
      const raw = Math.round(T.kw[0] + r() * (T.kw[1] - T.kw[0])), rated = STD[T.key] ? STD[T.key].reduce((x, y) => (Math.abs(y - raw) < Math.abs(x - raw) ? y : x)) : raw;
      const load = state === 'run' ? Math.round(55 + r() * 40) : state === 'idle' ? Math.round(14 + r() * 20) : state === 'chg' ? Math.round(r() * 10) : 0;
      const kw = T.key === 'tr' ? Math.round(rated * (0.48 + r() * 0.4)) : Math.round((rated * load) / 100);
      const span = Math.round(SPAN[state][0] + r() * r() * (SPAN[state][1] - SPAN[state][0])), since = fix?.[3] ?? span;
      out.push({ plant: pid, id, type: T.key, label: T.label, fam: T.fam, state, rated, load, kw, since, kwhDay: Math.round(kw * (14 + r() * 8)), note: fix?.[2], sev: fix?.[1] });
    }
  }
  return out;
}
export const allAssets = () => PLANTS.flatMap(p => assets(p.id));
export const scopeAssets = pid => (pid ? assets(pid) : allAssets());
export function stateCounts(list) { const c = { run: 0, idle: 0, stop: 0, stby: 0, pm: 0, trip: 0, chg: 0, total: list.length }; list.forEach(m => { c[m.state]++; }); return c; }
/** States of the last 24 hours of one machine: [{ state, min }], ending in the present state. */
export function stateStrip(m) {
  const r = rng('ty-strip-' + m.plant + m.id), out = []; let left = 1440 - Math.min(m.since, 1440);
  const pool = m.type === 'dg' ? ['stby', 'stby', 'run'] : m.fam === 'utility' ? ['run', 'run', 'run', 'stby'] : ['run', 'run', 'run', 'run', 'idle', 'chg', 'stop', 'pm'];
  while (left > 0) { const min = Math.min(left, Math.round(40 + r() * 260)); out.push({ state: pool[Math.floor(r() * pool.length)], min }); left -= min; }
  out.push({ state: m.state, min: Math.min(m.since, 1440) });
  return out;
}

/* ------------------------------------------------------------------ production ------------------------------------------------------------------ */
/** Tyres made by hour today against the plan rate, for a plant or the group. */
export function hourlyOutput(pid, nowH = 14) {
  const k = scopeOf(pid), r = rng('ty-ho-' + (pid || 'all')), plan = Math.round(k.tyres / 24);
  return Array.from({ length: 24 }, (_, h) => { const dip = h === 6 || h === 14 || h === 22 ? 0.86 : 1, v = h < nowH ? Math.round(plan * (k.oee ?? GROUP.oee) / 82 * dip * (0.94 + r() * 0.1)) : null;
    return { h, name: `${pad(h)}:00`, v, plan }; });
}
/** Daily values of 30 days: tyres made, OEE, scrap, electric SEC and steam per kg. */
export function prodDays(pid, now = Date.now(), n = 30) {
  const k = scopeOf(pid), id = pid || 'all';
  const oee = trend('ty-oee-' + id, k.oee, n, { drift: -0.04, vol: 0.02, dec: 1 }), scrap = trend('ty-sc-' + id, k.scrap, n, { drift: 0.1, vol: 0.06, dec: 2 });
  const sec = trend('ty-sec-' + id, k.sec, n, { drift: 0.06, vol: 0.02, dec: 2 }), steam = trend('ty-st-' + id, k.steam, n, { drift: 0.07, vol: 0.02, dec: 2 });
  return days(now, n).map((t, i) => ({ t, made: Math.round(k.tyres * oee[i] / 82), plan: k.tyres, oee: oee[i], scrap: scrap[i], sec: sec[i], steam: steam[i] }));
}
/* Downtime causes of the last 7 days, minutes, for the process machines of the group. */
export const DOWNTIME = [['Mould change and size change', 2140], ['Bladder change', 1260], ['Breakdown · mechanical', 1180], ['Breakdown · electrical', 760], ['Waiting for components', 690], ['Compound hold · Mooney out', 420], ['Steam or nitrogen pressure low', 310], ['Power dip', 180]];
/* Defects of the last 30 days for the group, number of tyres. */
export const DEFECTS = [['Radial force over limit', 1820], ['Belt cord spacing · X-ray', 1240], ['Sidewall blemish and flow crack', 1110], ['Under-cure · blister', 640], ['Bead area · bead turn-up', 590], ['Tread splice open', 520], ['Foreign matter · X-ray', 310], ['DOT code misprint', 180]];

/* ------------------------------------------------------------------ alerts ------------------------------------------------------------------ */
/* All open alerts of the group, newest first. area: process, energy or quality. */
export const T_ALERTS = [
  { plant: 'SND', m: 'XR-02', area: 'quality', c: 'bad', tag: 'X-ray', age: '7 min ago', text: 'Belt cord spacing rejects 4.2 % against 0.8 %. The rejected tyres share calender CAL-02 rolls of the last shift. 96 green tyres from these rolls are on hold.' },
  { plant: 'SND', m: 'MX-03', area: 'process', c: 'bad', tag: 'Trip', age: '12 min ago', text: 'Mixer tripped on low rotor seal oil pressure. TBR tread final batch stock lasts 3 h. Move the batch to MX-02 now.' },
  { plant: 'CHN', m: 'MX-01', area: 'quality', c: 'warn', tag: 'Compound', age: '18 min ago', text: 'Final batch dump temperature 124 °C against 118 °C. Mooney of the last 9 batches rose from 58 to 63 MU. Batch-off water 4 °C warm: chiller CH-02 is off.' },
  { plant: 'CHN', m: 'CP-114', area: 'energy', c: 'warn', tag: 'Bladder', age: '26 min ago', text: 'Steam for each cure 18 % over the press average. Bladder pressure falls 0.6 bar in the cure: bladder leak, under-cure risk. Change the bladder at the next mould change.' },
  { plant: 'CHN', m: 'UF-03', area: 'quality', c: 'warn', tag: 'Uniformity', age: '34 min ago', text: 'Radial force rejects 3.1 % against 1.2 %. The 1st harmonic peak lines up with the tread splice. Tread splice from EX-01 is 9 mm long.' },
  { plant: 'CHN', m: 'BLR-01', area: 'energy', c: 'warn', tag: 'Boiler', age: '48 min ago', text: 'Boiler efficiency 78.4 % against 84 %. Condensate return 52 % and flue O₂ 6.8 %. Value ₹145 lakh a year.' },
  { plant: 'PNE', m: 'AC-02', area: 'energy', c: 'bad', tag: 'Trip', age: '1 h ago', text: 'Compressor tripped on discharge temperature 109 °C. AC-03 carries the load at 96 %. Oil cooler to clean.' },
  { plant: 'PNE', m: 'BLR-02', area: 'energy', c: 'warn', tag: 'Traps', age: '1 h ago', text: '14 steam traps failed open on the press header. About 0.4 t/h of live steam lost, ₹87 lakh a year.' },
  { plant: 'SND', m: 'TR-03', area: 'energy', c: 'warn', tag: 'Thermal', age: '2 h ago', text: 'Transformer oil 79 °C at 88 % load. THD 7.6 % from the mixer drives. Move the cooling tower feeder to TR-02.' },
  { plant: 'CHN', m: 'N2-02', area: 'energy', c: 'warn', tag: 'Nitrogen', age: '2 h ago', text: 'Nitrogen purity 99.2 % against 99.5 %. Molecular sieve beds are 6 years old. Nitrogen for each cure up 7 %.' },
  { plant: 'PNE', m: 'TBM-17', area: 'process', c: 'warn', tag: 'Waiting', age: '3 h ago', text: 'Building machine waiting for beads 38 min. Bead line BD-02 stopped on a wire break.' },
  { plant: 'SND', m: 'Incomer', area: 'energy', c: 'info', tag: 'Demand', age: '4 h ago', text: 'Forecast 13,900 kVA at 19:00 against 15,000 kVA contract when MX-02 and MX-04 start together. Stagger the starts by 10 min.' },
];
