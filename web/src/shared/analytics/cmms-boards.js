/* Smart CMMS: data for the boards (work orders, asset register, PM and statutory, reliability, spares, TPM JH, TPM losses,
   shift logbook, skills and tools). Deterministic demo data (hash only), consistent with the demo config:
   47 open WOs, PM compliance 86 %, MTBF 420 h, MTTR 3.4 h, breakdown downtime 3.1 %, OEE 70.4 %, JH tag closure 72 %, 6 stock-outs a month. */
import { hash } from '../engine.js';

const H = 3600e3, D = 24 * H;
const r = k => (hash('cmb|' + k) % 10000) / 10000;
const nz = (k, amp) => (r(k) - 0.5) * 2 * amp;
const rd = (v, d = 1) => +v.toFixed(d);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = t => new Date(t + 5.5 * H);
const day = t => `${ist(t).getUTCDate()} ${MON[ist(t).getUTCMonth()]}`;
const monBack = (now, k) => MON[(((ist(now).getUTCMonth() - k) % 12) + 12) % 12];
const hourOf = t => Math.floor((t + 5.5 * H) / H) * H - 5.5 * H;
const hm = t => ist(t).toISOString().slice(11, 16);

/* ---------- 1. work orders ---------- */
export const STAGES = ['Request', 'Approval', 'Planning', 'Spares', 'Permit · LOTO', 'Execution', 'Inspection', 'Closure', 'Feedback · RCA'];
const WOS = [
  ['WO-26-11874', 'IDF-01', 'CBM', 'P2', 'Approval', 0.2, 'Mechanical · R. Solanki', 'Torque pedestal bolts, repair grout'],
  ['WO-26-11872', 'AC-02', 'CBM', 'P2', 'Permit · LOTO', 0.4, 'Electrical · H. Parmar', 'Re-terminate Y lug, MCC-02 F7'],
  ['WO-26-11869', 'PCC-01', 'CBM', 'P1', 'Planning', 1.1, 'Electrical · S. Mehta', 'Section 2 joint re-torque, Sunday shutdown'],
  ['WO-26-11866', 'EXT-01', 'CBM', 'P2', 'Spares', 2.3, 'Mechanical · K. Rathod', 'Oil cooler pressure test, tube plug'],
  ['WO-26-11861', 'CNV-01', 'BD', 'P2', 'Execution', 0.1, 'Mechanical · V. Chauhan', 'Clean tail pulley, scraper, re-track'],
  ['WO-26-11858', 'LUB-01', 'BD', 'P3', 'Execution', 0.8, 'Lubrication · A. Desai', 'Flush divider block 3'],
  ['WO-26-11852', 'IMM-02', 'BD', 'P1', 'Inspection', 0.3, 'Mechanical · M. Patel', 'Ejector cylinder seal leak'],
  ['WO-26-11847', 'HT-01', 'CBM', 'P3', 'Planning', 3.4, 'Electrical · S. Mehta', 'Panel 3 termination cleaning, ultrasonic check'],
  ['WO-26-11839', 'CRN-01', 'PM', 'P3', 'Spares', 6.2, 'Mechanical · R. Solanki', 'Hoist brake lining replacement'],
  ['WO-26-11833', 'CWP-02', 'PM', 'P3', 'Request', 0.6, 'Lubrication · A. Desai', 'Replace auto-lubricator cartridges'],
  ['WO-26-11828', 'TR-02', 'PM', 'P4', 'Spares', 7.8, 'Electrical · H. Parmar', 'Silica gel breather, oil BDV test'],
  ['WO-26-11820', 'CNC-01', 'JH', 'P3', 'Closure', 1.4, 'Tool room · J. Shah', 'Red tag 412: way cover damaged'],
  ['WO-26-11814', 'DG-01', 'PM', 'P3', 'Feedback · RCA', 2.0, 'Electrical · H. Parmar', '250 h service, battery replaced'],
];
export function workOrders(at) {
  const now = hourOf(at);
  const stages = STAGES.map((name, i) => ({ name, v: [8, 5, 6, 5, 3, 9, 4, 3, 4][i], stuck: [1, 0, 2, 3, 0, 1, 0, 0, 1][i] }));
  const list = WOS.map(([id, a, type, pri, stage, ageD, who, job]) => ({ id, a, type, pri, stage, age: ageD, who, job, sla: pri === 'P1' ? ageD > 0.5 : pri === 'P2' ? ageD > 2 : ageD > 7 }));
  const weeks = Array.from({ length: 12 }, (_, i) => { const t = now - (11 - i) * 7 * D; return { t, name: day(t), bd: Math.round(19 - i * 0.6 + nz('wb' + i, 2.5)), pm: Math.round(28 + i * 0.6 + nz('wp' + i, 3)), cbm: Math.round(5 + i * 0.7 + nz('wc' + i, 1.5)), jh: Math.round(6 + nz('wj' + i, 2)) }; });
  const sla = [{ name: 'P1 · stopped or safety', tgt: 15, v: 18 }, { name: 'P2 · within shift', tgt: 60, v: 52 }, { name: 'P3 · within week', tgt: 480, v: 410 }];
  return { stages, list, weeks, sla, open: 47 };
}
export const ESCALATION = [['Level 1', '30 min', 'Shift supervisor', 'WhatsApp + app'], ['Level 2', '60 min', 'Section engineer', 'WhatsApp + call'], ['Level 3', '120 min', 'Maintenance head', 'Call + email'], ['Level 4', '240 min', 'Plant head', 'Call + email']];

/* ---------- 2. asset register ---------- */
/** Extra register fields per asset: [strategy, make and model, installed, MTBF h, last PM days ago, next PM in days, open WOs, spares in BOM, docs]. */
export const REGISTER = {
  'EXT-01': ['CBM + PM', 'Coperion ZSK 75 · Flender gearbox', 2014, 610, 21, 9, 1, 42, 6], 'EXT-02': ['CBM + PM', 'Steer Omega 58', 2019, 980, 12, 18, 0, 31, 5],
  'CNV-01': ['PM + JH', 'Local fabricated · SEW drive', 2016, 340, 34, -4, 1, 12, 2], 'LUB-01': ['PM', 'SKF Lincoln QuickLub', 2021, 1400, 30, 0, 1, 8, 3],
  'IMM-01': ['CBM + PM', 'Milacron Magna T 450', 2017, 520, 15, 15, 0, 36, 7], 'IMM-02': ['PM + JH', 'Engel victory 250', 2020, 460, 9, 21, 1, 29, 6],
  'CRN-01': ['PM · statutory', 'Indef EOT 10 t', 2012, 900, 27, 3, 1, 18, 4], 'CNC-01': ['PM + JH', 'BFW VF 30', 2018, 1100, 18, 12, 1, 22, 5],
  'AC-01': ['CBM + PM', 'Atlas Copco GA 132', 2018, 1650, 40, 50, 0, 19, 4], 'AC-02': ['CBM + PM', 'Atlas Copco GA 132 VSD', 2021, 1400, 22, 68, 1, 19, 4],
  'CTF-01': ['CBM + PM', 'Paharpur · Elecon gearbox', 2015, 780, 33, 27, 0, 11, 3], 'CWP-01': ['CBM', 'KSB Omega 150-360', 2016, 1250, 47, 43, 0, 9, 3],
  'CWP-02': ['CBM', 'KSB Omega 150-360', 2016, 1180, 46, 2, 1, 9, 3], 'CH-01': ['CBM + AMC', 'Trane RTHD 250 TR', 2019, 2100, 60, 30, 0, 14, 5],
  'TFH-01': ['PM · statutory', 'Thermax Thermopac 20', 2013, 1500, 25, 5, 0, 24, 6], 'IDF-01': ['CBM', 'Andritz ID fan 75 kW', 2013, 420, 52, 38, 1, 10, 3],
  'FDF-01': ['CBM', 'Andritz FD fan 37 kW', 2013, 1300, 52, 38, 0, 9, 3], 'HT-01': ['CBM + PM', 'Siemens NXAir 11 kV', 2013, 8800, 330, 35, 1, 16, 5],
  'TR-01': ['CBM + PM', 'Voltamp 2.5 MVA ONAN', 2013, 9999, 210, 155, 0, 7, 4], 'TR-02': ['PM', 'Voltamp 1.6 MVA ONAN', 2019, 9999, 175, 0, 1, 7, 4],
  'PCC-01': ['CBM + PM', 'Schneider Okken 4,000 A', 2013, 7200, 425, -60, 1, 21, 4], 'MCC-01': ['CBM + PM', 'L&T T-Ultra MCC', 2014, 6900, 200, 165, 0, 26, 3],
  'MCC-02': ['CBM + PM', 'L&T T-Ultra MCC', 2014, 6400, 196, 169, 1, 26, 3], 'APFC-01': ['PM', 'Epcos detuned 900 kVAr', 2018, 5200, 88, 2, 0, 12, 2],
  'DG-01': ['PM · run test', 'Cummins KTA38 1,010 kVA', 2015, 3600, 6, 24, 1, 15, 5], 'UPS-01': ['PM + AMC', 'Vertiv Liebert 60 kVA', 2020, 9999, 64, 26, 0, 6, 3],
  'VIS-01': ['PM', 'FLIR A400 thermal', 2025, 9999, 40, 50, 0, 2, 2], 'VIS-02': ['PM', 'Hikvision 4 MP + model server', 2025, 9999, 40, 50, 0, 2, 2],
  'VIS-03': ['PM', 'Hikvision 4 MP + model server', 2025, 9999, 40, 50, 0, 2, 2], 'VIS-04': ['PM', 'Hikvision 4 MP + model server', 2025, 9999, 40, 50, 0, 2, 2],
};
export const HISTORY = {
  'IDF-01': [['12 Nov', 'CBM', 'Vibration 4.1 mm/s, foot bolts checked'], ['18 Aug', 'PM', 'Bearings regreased, belt guard fixed'], ['02 Mar', 'BD', 'Damper actuator stuck · 3.5 h'], ['11 Jan', 'PM', 'Alignment checked, 0.04 mm']],
  default: [['21 Nov', 'PM', 'Quarterly PM done, readings normal'], ['30 Aug', 'PM', 'Quarterly PM done'], ['14 Jun', 'BD', 'Minor repair · 1.2 h'], ['03 Mar', 'PM', 'Annual overhaul']],
};

/* ---------- 3. PM and statutory ---------- */
export function pmPlan(at) {
  const now = hourOf(at);
  const weeks = Array.from({ length: 12 }, (_, i) => { const t = now - (11 - i) * 7 * D; return { t, name: day(t), v: Math.min(99, Math.round(72 + i * 1.4 + nz('pc' + i, 3))) }; });
  weeks[11].v = 86;
  const days = Array.from({ length: 14 }, (_, i) => day(now + i * D).split(' ')[0]);
  const disc = ['Mechanical', 'Electrical', 'Utilities', 'Lubrication', 'Instruments'];
  const load = disc.map((dn, di) => days.map((_, i) => Math.max(0, Math.round([3, 2, 2, 4, 1][di] + nz('ld' + di + i, [2, 1.6, 1.4, 2, 1][di]) + (i % 7 === 6 ? 3 : 0)))));
  const due = [
    ['PCC-01', 'Annual bus bar torque check and IR scan', 'PM', -60, 'Overdue'], ['CNV-01', 'Monthly pulley and scraper check', 'PM', -4, 'Overdue'],
    ['CRN-01', 'Lifting tackle examination (Factories Act, Form 9)', 'Statutory', 3, 'Due'], ['TFH-01', 'Thermic fluid heater inspection (IBR / OEM)', 'Statutory', 5, 'Due'],
    ['APFC-01', 'Capacitor kVAr and contactor check', 'PM', 2, 'Due'], ['Earth pits', '12 earth pits resistance test', 'Statutory', 11, 'Planned'],
    ['AC-01 receiver', 'Air receiver hydro test (pressure vessel)', 'Statutory', 19, 'Planned'], ['Instruments', '11 pressure and temperature gauges calibration', 'Calibration', 9, 'Planned'],
    ['UPS-01', 'UPS AMC visit and battery impedance test', 'AMC', 26, 'Planned'], ['Fire system', 'Hydrant pump run test and extinguisher refill', 'Statutory', 14, 'Planned'],
  ];
  return { weeks, days, disc, load, due };
}

/* ---------- 4. reliability ---------- */
export function reliability(at) {
  const now = hourOf(at);
  const months = Array.from({ length: 12 }, (_, i) => ({ name: monBack(now, 11 - i), mtbf: Math.round(300 + i * 11 + nz('mb' + i, 18)), mttr: rd(4.7 - i * 0.12 + nz('mr' + i, 0.25), 1), pm: Math.round(52 + i * 1.4 + nz('pp' + i, 2)) }));
  months[11].mtbf = 420; months[11].mttr = 3.4; months[11].pm = 68;
  const bad = [['IDF-01', 26.5], ['CNV-01', 19.0], ['IMM-02', 17.2], ['EXT-01', 14.8], ['CWP-02', 9.6], ['CRN-01', 8.1], ['AC-02', 6.4], ['LUB-01', 4.9]].map(([name, v]) => ({ name, v }));
  const modes = [['Bearing failure', 42], ['Loose connection or hot joint', 31], ['Seal and hydraulic leak', 27], ['Misalignment', 19], ['Lubrication failure', 17], ['Belt and coupling wear', 14], ['Insulation failure', 6]].map(([name, v]) => ({ name, v }));
  const cost = [['EXT-01', 6.8, 2.1, 'Gearbox oil cooler, screw elements'], ['IMM-02', 4.2, 2.9, 'Seals and hydraulic hoses'], ['IDF-01', 3.1, 2.4, 'Bearings, damper actuator'], ['CNV-01', 2.6, 1.9, 'Belt splice, scrapers'], ['CH-01', 2.4, 0.3, 'AMC'], ['AC-02', 1.9, 0.6, 'Service kit']];
  return { months, bad, modes, cost };
}

/* ---------- 5. spares ---------- */
export const SPARES = [
  ['22220 E/C3 spherical roller bearing', 'IDF-01, CTF-01, pumps', 2, 4, 21, 1, 'bad'], ['Belleville washers M12 (pack of 50)', 'PCC-01, MCC bus bars', 3, 2, 7, 1, 'good'],
  ['Oil cooler tube bundle · Flender', 'EXT-01, EXT-02', 1, 1, 60, 1, 'warn'], ['VG 220 gear oil (208 L)', 'Gearboxes', 2, 2, 5, 0, 'warn'],
  ['Hoist brake lining set', 'CRN-01', 0, 1, 18, 1, 'bad'], ['Ejector cylinder seal kit', 'IMM-01, IMM-02', 4, 2, 10, 1, 'good'],
  ['Auto-lubricator cartridge 125 ml', '56 points', 6, 12, 7, 2, 'bad'], ['Conveyor scraper blade 650 mm', 'CNV-01', 1, 2, 12, 1, 'warn'],
  ['VCB vacuum interrupter 11 kV', 'HT-01', 1, 1, 90, 0, 'good'], ['Compressor service kit 8,000 h', 'AC-01, AC-02', 2, 1, 14, 0, 'good'],
];
export function spares(at) {
  const now = hourOf(at);
  const months = Array.from({ length: 12 }, (_, i) => ({ name: monBack(now, 11 - i), v: rd(7.6 + nz('sc' + i, 1.2) - i * 0.06, 1), so: Math.max(0, Math.round(14 - i * 0.7 + nz('so' + i, 2))) }));
  months[11].so = 6;
  const pipe = [{ name: 'PR raised', v: 14 }, { name: 'PR approved', v: 11 }, { name: 'PO placed', v: 9 }, { name: 'In transit', v: 6 }, { name: 'GRN done', v: 4 }, { name: 'Issued to WO', v: 3 }];
  return { months, pipe };
}

/* ---------- 6. TPM: JH ---------- */
export const JH_STEPS = [['EXT-01', 5, 82], ['EXT-02', 4, 78], ['IMM-01', 4, 74], ['IMM-02', 3, 66], ['CNC-01', 5, 85], ['CNV-01', 2, 58], ['AC-01', 4, 80], ['CRN-01', 3, 69]];
export const ABN_TYPES = [['Minor flaw', 9], ['Unfulfilled basic condition', 7], ['Inaccessible place', 4], ['Source of contamination', 3], ['Source of quality defect', 2], ['Unnecessary item', 1], ['Unsafe place', 3]];
export function tpmJh(at) {
  const now = hourOf(at);
  const weeks = Array.from({ length: 12 }, (_, i) => { const t = now - (11 - i) * 7 * D; return { t, name: day(t), raised: Math.round(26 + nz('tr' + i, 6) - i * 0.4), closed: Math.round(16 + i * 1.0 + nz('tc' + i, 4)) }; });
  const machines = JH_STEPS.map(x => x[0]);
  const clita = machines.map((mc, mi) => Array.from({ length: 14 }, (_, i) => (r('cl' + mi + i) < (mc === 'CNV-01' ? 0.3 : mc === 'IMM-02' ? 0.18 : 0.06) ? 0 : 3)));
  return { weeks, machines, clita, days: Array.from({ length: 14 }, (_, i) => day(now - (13 - i) * D).split(' ')[0]) };
}

/* ---------- 7. TPM: losses ---------- */
export const LOSSES16 = [['Breakdown', 142], ['Set-up and adjustment', 96], ['Minor stops and idling', 74], ['Reduced speed', 58], ['Defects and rework', 37], ['Start-up', 22], ['Tool change', 19], ['Planned shutdown', 64],
  ['Management (waiting for instructions)', 18], ['Motion', 12], ['Line organisation', 9], ['Logistics', 15], ['Measurement and adjustment', 8], ['Energy', 21], ['Die, jig and tool', 11], ['Yield', 26]];
export function tpmLosses(at) {
  const now = hourOf(at);
  const months = Array.from({ length: 12 }, (_, i) => { const ar = 86 + i * 0.35 + nz('ar' + i, 0.8), pr = 84 + i * 0.25 + nz('pr' + i, 0.8), qr = 96.8 + i * 0.08 + nz('qr' + i, 0.3); return { name: monBack(now, 11 - i), ar: rd(ar), pr: rd(pr), qr: rd(qr), oee: rd(ar * pr * qr / 1e4) }; });
  Object.assign(months[11], { ar: 89.4, pr: 81.2, qr: 97.0, oee: 70.4 });
  const machines = [['EXT-01', 74.8, 90.1, 84.2, 98.6], ['EXT-02', 77.6, 92.4, 85.0, 98.8], ['IMM-01', 69.4, 88.6, 80.6, 97.2], ['IMM-02', 61.2, 81.4, 78.8, 95.4], ['CNC-01', 72.6, 91.0, 81.4, 98.0]];
  return { months, machines };
}
export const WHY = [['Why 1', 'IMM-02 stops for ejector leaks 6 times a month', 'Logbook'], ['Why 2', 'The ejector cylinder rod seal wears in 6 weeks, not 6 months', 'Seal history'], ['Why 3', 'Hydraulic oil runs at 50–52 °C in the afternoon', 'Oil temperature trend'],
  ['Why 4', 'The oil cooler is fouled on the water side', 'Cooler ΔT 2 °C, design 6 °C'], ['Why 5', 'Cooling water is not treated since the dosing pump failed', 'CT water conductivity 2,400 µS/cm'], ['Counter-measure', 'Repair the dosing pump, clean the cooler, add cooler ΔT to the CBM watch list', 'Kaizen K-26-031']];

/* ---------- 8. shift logbook ---------- */
export function logbook(at) {
  const now = at;
  const e = [
    [7, 'Electrical', 'PCC-01', 'Y-phase joint section 2 at 95 °C. MCC-02 feeder moved to section 1 via bus coupler. Load on section 2 now 1,540 A.', 'S. Mehta', 'action'],
    [24, 'Mechanical', 'CNV-01', 'Belt mistracking 27 mm. Tail pulley cleaned by hand, scraper blade to change at 14:00 break.', 'V. Chauhan', 'action'],
    [51, 'Utilities', 'AC-02', 'Current imbalance 7 %. Thermal scan of MCC-02 F7: Y lug 22 °C warm. Permit PTW-26-0412 raised.', 'H. Parmar', 'permit'],
    [96, 'Mechanical', 'IMM-02', 'Ejector cylinder seal leak. Seal replaced, 1 h 40 min. Machine handed back 08:55.', 'M. Patel', 'breakdown'],
    [140, 'Utilities', 'TFH-01', 'Readings normal: outlet 265 °C, stack 211 °C, O₂ 4.1 %. Gauge camera reading checked against site gauge.', 'A. Desai', 'reading'],
    [190, 'Electrical', 'DG-01', 'Weekly no-load run 15 min. Battery 25.6 V, fuel 78 %. OK.', 'H. Parmar', 'reading'],
    [260, 'Lubrication', 'LUB-01', 'Divider 3 not completing cycle. Two CNV-01 tail bearings greased by hand. Flush planned.', 'A. Desai', 'action'],
  ].map(([mAgo, disc, a, txt, by, kind]) => ({ t: hm(now - mAgo * 60e3), disc, a, txt, by, kind }));
  const pending = [['PCC-01', 'Section 2 joint re-torque', 'Sunday 08:00 shutdown · permit drafted'], ['AC-02', 'Re-terminate Y lug F7', 'In the 14:00 stop · AC-01 to carry load'], ['CNV-01', 'Scraper blade and re-track', '14:00 break · spare in stores'], ['EXT-01', 'Oil cooler pressure test', 'Waiting for cooler isolation valves']];
  const readings = [['Transformer temperatures', 100], ['Bus bar temperatures', 100], ['DG battery and fuel', 100], ['UPS battery', 100], ['Compressor readings', 92], ['Heater readings', 100], ['Cooling tower', 83]];
  return { e, pending, readings };
}

/* ---------- 9. skills and tools ---------- */
export const SKILLS = ['Vibration analysis', 'Laser alignment', 'Bearing fitting', 'Hydraulics', 'HT switching', 'Thermography', 'PLC fault finding', 'Welding'];
export const TECHS = [['R. Solanki', 'Mechanical', [4, 4, 4, 2, 0, 2, 1, 3]], ['K. Rathod', 'Mechanical', [2, 3, 4, 3, 0, 1, 1, 4]], ['V. Chauhan', 'Mechanical', [1, 2, 3, 2, 0, 1, 0, 2]], ['M. Patel', 'Mechanical', [1, 2, 3, 4, 0, 1, 2, 2]],
  ['S. Mehta', 'Electrical', [1, 1, 1, 1, 4, 4, 3, 0]], ['H. Parmar', 'Electrical', [1, 1, 2, 1, 3, 3, 4, 0]], ['A. Desai', 'Lubrication', [2, 1, 2, 1, 0, 1, 0, 1]], ['J. Shah', 'Tool room', [1, 2, 3, 2, 0, 0, 2, 3]]];
export const TOOLS = [['Laser shaft alignment kit', 'Tool crib A', 'R. Solanki', 62, 41, 'ok'], ['Insulation tester 5 kV', 'Electrical lab', 'In crib', 48, 12, 'ok'], ['Torque wrench 20–200 Nm', 'Tool crib A', 'S. Mehta', 71, -3, 'cal'],
  ['Thermal camera (handheld)', 'Electrical lab', 'In crib', 30, 88, 'ok'], ['Hydraulic bearing puller 30 t', 'Tool crib B', 'K. Rathod', 84, 120, 'life'], ['Ultrasonic leak detector', 'Utilities', 'In crib', 22, 160, 'ok'],
  ['Grease gun with meter', 'Lubrication store', 'A. Desai', 55, 30, 'ok'], ['Clamp meter 1,000 A', 'Electrical lab', 'H. Parmar', 40, 6, 'ok']];
