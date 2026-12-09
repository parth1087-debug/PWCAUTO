/* Smart CMMS: reference data for the built-in boards and the special screens (vibration FFT, motor feeders, electrical health,
   lubrication, maintenance vision). Deterministic demo data, consistent with the demo config:
   IDF-01 structural looseness 7.4 mm/s, PCC-01 Y-phase joint 96 °C, AC-02 imbalance 7.2 %, EXT-01 gearbox oil 520 ppm water,
   HT-01 PD 420 pC on panel 3, CNV-01 belt 28 mm off centre, LUB-01 two points blocked. */
import { hash } from '../engine.js';

const r = k => (hash('cmm|' + k) % 10000) / 10000;

/* ---------- built-in boards (mapped in analytics/extra.js) ---------- */
/** dash-cq.js → cost and quality board, read here as failure modes. perUnit: kg per tonne, contrib: ₹ per kg not made, copq: ₹ lakh per month. */
export const CMMS_CQ = {
  perUnit: 1000, contrib: 22, copq: 64, oeeTarget: 78,
  w: { 'Bearing failure': 1.6, 'Loose connection or hot joint': 1.4, 'Seal and hydraulic leak': 0.9, 'Misalignment': 1.1, 'Lubrication failure': 1.2, 'Belt and coupling wear': 0.8, 'Insulation failure': 3 },
  causes: {
    'Bearing failure': ['Over- or under-greasing on manual routes, contamination, misalignment and looseness left running', 'CBM regreasing interval, auto-lubricators, envelope spectrum watch on every A-class bearing', 'Reliability engineer'],
    'Loose connection or hot joint': ['Bolted joints not re-torqued at the annual PM, vibration near motor terminals, aluminium lugs without bimetal', 'Joint temperature straps, thermal camera rounds, torque check in the PM checklist', 'Electrical head'],
    'Seal and hydraulic leak': ['Hydraulic oil running above 48 °C, worn rod seals, loose fittings on vibrating lines', 'Oil cooler set point 44 °C, leak camera, white tags in the JH round', 'Moulding maintenance in-charge'],
    'Misalignment': ['Alignment not checked after a motor change, soft foot, pipe strain on pumps', 'Laser alignment in every motor PM, 2X watch in the FFT', 'Reliability engineer'],
    'Lubrication failure': ['Blocked divider blocks, wrong grade, empty cartridges, water in gearbox oil', 'Auto-lubricator alarms, oil condition sensors, lubrication route sheet', 'Lubrication technician'],
    'Belt and coupling wear': ['Mistracking from pulley build-up, worn scrapers, coupling elements past life', 'Belt camera, coupling elements on condition, JH check of pulleys', 'Mechanical section engineer'],
    'Insulation failure': ['Moisture in cable chambers, panel heaters off, contamination on terminations', 'Partial discharge watch, panel heater status, IR test in the PM', 'Electrical head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const CMMS_LOSS_META = { unit: 'h', label: 'breakdown hours', period: 'month', inr: 0.42, basis: 'contribution of a line hour (120 t/day over 3 lines and 22 h × ₹22 per kg) plus repair cost' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const CMMS_ECON = { unitValue: 22000, loss: { unit: 'h', lakh: 0.42 }, lossBasis: '1.8 t/h per line × ₹22,000/t contribution plus repair cost' };

/* ---------- vibration: points on the FFT screen ---------- */
/** rpm, fault kind, ISO group and the bearing or gear data used for the markers. */
export const VIB_POINTS = [
  { a: 'IDF-01', name: 'Heater ID fan · 75 kW', rpm: 1476, kind: 'looseness', brg: 'SKF 22220 E', bpfo: 4.31, mesh: null },
  { a: 'FDF-01', name: 'Heater FD fan · 37 kW', rpm: 1482, kind: 'unbalance', brg: 'SKF 22216 E', bpfo: 4.12, mesh: null },
  { a: 'CTF-01', name: 'Cooling tower fan gearbox', rpm: 1480, kind: 'misalignment', brg: 'SKF 32214', bpfo: 7.9, mesh: 17 },
  { a: 'CWP-02', name: 'Cooling water pump 2', rpm: 2962, kind: 'bearing', brg: 'SKF 6313', bpfo: 3.58, mesh: null, vane: 6 },
  { a: 'CWP-01', name: 'Cooling water pump 1', rpm: 2965, kind: 'healthy', brg: 'SKF 6313', bpfo: 3.58, mesh: null, vane: 6 },
  { a: 'AC-02', name: 'Screw compressor 2', rpm: 2975, kind: 'electrical', brg: 'SKF 6316', bpfo: 3.6, mesh: 4 },
  { a: 'AC-01', name: 'Screw compressor 1', rpm: 2978, kind: 'healthy', brg: 'SKF 6316', bpfo: 3.6, mesh: 4 },
  { a: 'EXT-01', name: 'Extruder 1 gearbox (input)', rpm: 1490, kind: 'gear', brg: 'FAG 23130', bpfo: 8.3, mesh: 13 },
  { a: 'IMM-01', name: 'IMM-01 hydraulic pump', rpm: 1485, kind: 'healthy', brg: 'SKF 6310', bpfo: 3.05, mesh: null, vane: 9 },
  { a: 'CNV-01', name: 'Conveyor drive gearbox', rpm: 1460, kind: 'healthy', brg: 'SKF 22312', bpfo: 4.9, mesh: 21 },
];
/** Diagnosis probabilities of the auto-diagnosis model for each fault kind, and the text of the top finding. */
export const DIAG = {
  looseness: { top: 'Structural looseness', grade: 'Act within 5 days', p: [['Structural looseness', 0.87], ['Unbalance', 0.06], ['Misalignment', 0.04], ['Bearing defect', 0.02], ['Electrical', 0.01]],
    why: ['1X with harmonics up to 10X', 'Half orders 0.5X, 1.5X, 2.5X present', 'Vertical 1.8 × horizontal', 'No bearing or gear frequencies'] },
  unbalance: { top: 'Unbalance (mild)', grade: 'Plan balancing at the next stop', p: [['Unbalance', 0.71], ['Misalignment', 0.12], ['Structural looseness', 0.09], ['Bearing defect', 0.05], ['Electrical', 0.03]],
    why: ['1X dominant, over 80 % of the energy', 'Little 2X and 3X', 'Radial, in phase with the shaft', 'Overall still in zone B'] },
  misalignment: { top: 'Misalignment (early)', grade: 'Check alignment at the next PM', p: [['Misalignment', 0.62], ['Unbalance', 0.17], ['Structural looseness', 0.11], ['Gear wear', 0.06], ['Bearing defect', 0.04]],
    why: ['2X higher than 1X', 'Axial vibration 0.7 × radial', 'Coupling side bearing warmer by 6 °C', 'Overall in zone B'] },
  bearing: { top: 'Bearing outer race · stage 1', grade: 'Watch weekly, regrease, order the bearing', p: [['Bearing defect', 0.66], ['Lubrication', 0.18], ['Cavitation', 0.08], ['Unbalance', 0.05], ['Misalignment', 0.03]],
    why: ['Peak at BPFO 3.58X with harmonics', 'Seen in the envelope, overall velocity still low', 'Stage 1 of 4: weeks to months of life', 'Spare SKF 6313 in stock'] },
  electrical: { top: 'Electrical · 2 × line frequency', grade: 'Fix the supply imbalance first', p: [['Electrical (2 × line)', 0.69], ['Unbalance', 0.12], ['Looseness', 0.09], ['Rotor bar', 0.06], ['Bearing defect', 0.04]],
    why: ['Peak at 100 Hz, rising with current imbalance', 'Drops to zero at power-off (coast-down test)', 'Current imbalance 7.2 % on the same motor', 'Mechanical orders normal'] },
  gear: { top: 'Gear mesh normal · watch the oil', grade: 'No mechanical action', p: [['Normal', 0.74], ['Gear wear', 0.12], ['Misalignment', 0.07], ['Bearing defect', 0.05], ['Looseness', 0.02]],
    why: ['Gear mesh 13X with low sidebands', 'No hunting tooth frequency', 'Oil water 520 ppm will raise wear', 'See the lubrication screen'] },
  healthy: { top: 'Healthy', grade: 'No action', p: [['Normal', 0.91], ['Unbalance', 0.04], ['Misalignment', 0.03], ['Bearing defect', 0.01], ['Looseness', 0.01]],
    why: ['1X small and steady', 'No harmonics or bearing frequencies', 'Overall in zone A or B', 'Trend flat for 30 days'] },
};
/** Spectrum shape of a point: peaks [order or Hz, relative amplitude, label]. hz marks a fixed frequency. */
export function peaks(p) {
  const k = p.kind; const out = [];
  const add = (o, a, l, hz) => out.push({ o, a, l, hz });
  if (k === 'looseness') { [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(n => add(n, n === 1 ? 1 : 0.62 * Math.pow(0.86, n - 2), `${n}X`)); [0.5, 1.5, 2.5, 3.5].forEach((n, i) => add(n, 0.3 - i * 0.05, `${n}X`)); }
  else if (k === 'unbalance') { add(1, 1, '1X'); add(2, 0.18, '2X'); add(3, 0.08, '3X'); }
  else if (k === 'misalignment') { add(1, 0.62, '1X'); add(2, 1, '2X'); add(3, 0.34, '3X'); add(4, 0.12, '4X'); }
  else if (k === 'bearing') { add(1, 0.6, '1X'); add(2, 0.16, '2X'); [1, 2, 3].forEach(n => { add(p.bpfo * n, 0.52 / n, n === 1 ? 'BPFO' : `${n}×BPFO`); add(p.bpfo * n - 1, 0.12 / n); add(p.bpfo * n + 1, 0.12 / n); }); add(p.vane, 0.22, `vane ${p.vane}X`); }
  else if (k === 'electrical') { add(1, 0.55, '1X'); add(100, 1, '2 × line', true); add(200, 0.22, '', true); add(p.mesh, 0.3, `lobe ${p.mesh}X`); }
  else if (k === 'gear') { add(1, 0.7, '1X'); add(2, 0.2, '2X'); add(p.mesh, 1, `GMF ${p.mesh}X`); add(p.mesh - 1, 0.18); add(p.mesh + 1, 0.16); add(p.mesh * 2, 0.32, '2×GMF'); }
  else { add(1, 1, '1X'); add(2, 0.3, '2X'); add(3, 0.1, '3X'); if (p.vane) add(p.vane, 0.35, `vane ${p.vane}X`); if (p.mesh) add(p.mesh, 0.4, `${p.mesh}X`); }
  return out;
}
/** The spectrum: 400 lines over 0…fmax Hz, scaled so the RMS of the peaks equals the overall velocity. */
export function spectrum(p, vib, seed = 0) {
  const f1 = p.rpm / 60, pk = peaks(p);
  const fmax = Math.max(12 * f1, ...pk.map(x => (x.hz ? x.o : x.o * f1) * 1.12));
  const tot = Math.sqrt(pk.reduce((s, x) => s + x.a * x.a, 0));
  const scale = vib / tot; const N = 400, df = fmax / N;
  const lines = Array.from({ length: N }, (_, i) => ({ f: i * df, a: 0.02 * vib * (0.4 + r(p.a + 'n' + i + '|' + seed)) * (1 + (i < 8 ? 1.5 : 0)) }));
  const marks = pk.map(x => { const f = x.hz ? x.o : x.o * f1; const i = Math.round(f / df); const a = x.a * scale * (0.94 + 0.12 * r(p.a + x.o + '|' + seed));
    if (lines[i]) { lines[i].a = Math.max(lines[i].a, a); if (lines[i - 1]) lines[i - 1].a = Math.max(lines[i - 1].a, a * 0.32); if (lines[i + 1]) lines[i + 1].a = Math.max(lines[i + 1].a, a * 0.28); }
    return { f, a, l: x.l }; });
  return { f1, fmax, df, lines, marks };
}

/* ---------- motor feeders on the MCCs ---------- */
/** [asset, feeder name, MCC, feeder no., kW] */
export const FEEDERS = [
  ['EXT-01', 'Extruder 1 main drive', 'MCC-01', 'F1', 315], ['EXT-02', 'Extruder 2 main drive', 'MCC-01', 'F2', 160], ['IMM-01', 'IMM-01 pump motor', 'MCC-01', 'F3', 75], ['IMM-02', 'IMM-02 pump motor', 'MCC-01', 'F4', 55], ['CNV-01', 'Granule conveyor', 'MCC-01', 'F5', 22],
  ['AC-01', 'Compressor 1', 'MCC-02', 'F6', 132], ['AC-02', 'Compressor 2 (VFD)', 'MCC-02', 'F7', 132], ['CWP-01', 'CW pump 1', 'MCC-02', 'F8', 55], ['CWP-02', 'CW pump 2', 'MCC-02', 'F9', 55], ['CTF-01', 'CT fan 1', 'MCC-02', 'F10', 30], ['IDF-01', 'Heater ID fan', 'MCC-02', 'F11', 75], ['FDF-01', 'Heater FD fan', 'MCC-02', 'F12', 37], ['CH-01', 'Chiller 1', 'MCC-02', 'F13', 220],
];
/** Phase split of a feeder: the imbalance tag spread on R, Y, B (Y low on AC-02, the loose lug). */
export function phases(a, avg, unbal) {
  const dev = (unbal / 100) * avg;
  if (a === 'AC-02') return [avg + dev * 0.42, avg - dev, avg + dev * 0.58];
  const s = [r(a + 'r') - 0.5, r(a + 'y') - 0.5, r(a + 'b') - 0.5]; const m = (s[0] + s[1] + s[2]) / 3; const mx = Math.max(...s.map(x => Math.abs(x - m))) || 1;
  return s.map(x => avg + ((x - m) / mx) * dev);
}
/** Starts per day and running hours of each motor (from PLC counters). */
export const MOTOR_RUN = a => ({ starts: a === 'AC-02' ? 14 : a === 'CNV-01' ? 9 : Math.round(1 + r(a + 'st') * 4), hours: Math.round(8000 + r(a + 'h') * 34000) });

/* ---------- electrical health ---------- */
/** Bus bar links of the PCC and MCCs shown in the joint map: [panel, link, base °C offset]. */
export const BB_LINKS = [
  ['PCC-01', 'I/C-1', -1], ['PCC-01', 'Link 1', 0], ['PCC-01', 'Coupler', -2], ['PCC-01', 'Link 2', 0], ['PCC-01', 'I/C-2', -1], ['PCC-01', 'Out 6', -4],
  ['MCC-01', 'I/C', -3], ['MCC-01', 'Bus A', -5], ['MCC-01', 'Bus B', -6], ['MCC-02', 'I/C', -2], ['MCC-02', 'Bus A', -4], ['MCC-02', 'F7 lug', -6],
];
/** PD of the six HT panels: panel 3 follows the live tag, the rest are low. */
export const HT_PANELS = [['P1', 'Incomer from the utility'], ['P2', 'Metering'], ['P3', 'Transformer 1 feeder'], ['P4', 'Transformer 2 feeder'], ['P5', 'Capacitor feeder'], ['P6', 'Spare']];

/* ---------- lubrication ---------- */
/** Points on the lubrication screen: [asset, point, method, grease or oil, interval days, days since, state]. */
export const LUBE_POINTS = [
  ['CNV-01', 'Tail pulley bearings (2)', 'Auto · LUB-01', 'EP2 grease', 1, 3, 'blocked'], ['CNV-01', 'Head pulley bearings (2)', 'Auto · LUB-01', 'EP2 grease', 1, 0, 'ok'],
  ['EXT-01', 'Gearbox oil', 'Sensor + change on condition', 'VG 220 gear oil', 365, 212, 'water'], ['EXT-01', 'Screw shaft thrust bearing', 'Auto · LUB-01', 'Polyurea HT', 1, 0, 'ok'],
  ['EXT-02', 'Gearbox oil', 'Sensor + change on condition', 'VG 220 gear oil', 365, 98, 'ok'], ['IDF-01', 'Fan bearings DE and NDE', 'Single-point auto-lubricator', 'Polyurea HT', 90, 61, 'ok'],
  ['FDF-01', 'Fan bearings DE and NDE', 'Single-point auto-lubricator', 'Polyurea HT', 90, 44, 'ok'], ['CWP-01', 'Pump and motor bearings', 'Single-point auto-lubricator', 'EP2 grease', 60, 21, 'ok'],
  ['CWP-02', 'Pump and motor bearings', 'Single-point auto-lubricator', 'EP2 grease', 60, 58, 'due'], ['CTF-01', 'Gearbox oil level', 'Route 3 · weekly check', 'VG 220 gear oil', 7, 5, 'ok'],
  ['CRN-01', 'Wire rope and drum gear', 'Route 2 · manual', 'Rope dressing', 14, 17, 'overdue'], ['AC-01', 'Airend oil', 'OEM service', 'Synthetic oil', 365, 280, 'ok'],
  ['IMM-01', 'Toggle and tie-bar bushes', 'Machine auto-lube', 'Lithium EP0', 1, 0, 'ok'], ['CNC-01', 'Way lube', 'Machine auto-lube', 'VG 68 way oil', 1, 0, 'ok'],
];
/** Single-point auto-lubricator cartridges: [asset, cartridge, % left, months set]. */
export const CARTRIDGES = [['IDF-01', 'DE', 42, 3], ['IDF-01', 'NDE', 44, 3], ['FDF-01', 'DE', 61, 3], ['FDF-01', 'NDE', 58, 3], ['CWP-01', 'Pump DE', 72, 2], ['CWP-02', 'Pump DE', 9, 2], ['CWP-02', 'Motor DE', 14, 2], ['CTF-01', 'Motor DE', 66, 3]];

/* ---------- maintenance vision wall ---------- */
export const MV_CAMS = [
  { id: 'CAM-TH-01', asset: 'VIS-01', scene: 'thermal', title: 'Thermal · PCC-01 section 2', loc: 'PCC room · panel row 1' },
  { id: 'CAM-BL-01', asset: 'VIS-02', scene: 'belt', title: 'Belt tracking · CNV-01', loc: 'Granule conveyor · tail end' },
  { id: 'CAM-LK-01', asset: 'VIS-02', scene: 'leak', title: 'Leak watch · pump house', loc: 'CW pumps and IMM-01 power pack' },
  { id: 'CAM-GG-01', asset: 'VIS-03', scene: 'gauge', title: 'Gauge reading · air and water', loc: 'Utility room · 38 analog gauges' },
  { id: 'CAM-LT-01', asset: 'VIS-04', scene: 'loto', title: 'Lock-out check · MCC-02 F7', loc: 'MCC-02 room · job WO-26-11872' },
  { id: 'CAM-SF-01', asset: 'VIS-04', scene: 'heater', title: 'Smoke and PPE · heater house', loc: 'Thermic fluid heater · burner front' },
];
