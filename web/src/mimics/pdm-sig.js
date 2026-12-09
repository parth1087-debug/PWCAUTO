/* Smart Reliability: fault signatures and synthetic vibration signals (FFT, envelope spectrum, waveform) per machine.
   Deterministic, scaled so the overall RMS of the spectrum matches the live velocity of the machine. */
import { R } from './cables-ui.jsx';

/** Machine metadata for every monitored machine with a finding; others use the class default. */
export const MACH = {
  'ID-02': { rpm: 990, kind: 'unbalance', point: 'Fan NDE', axis: 'H', brg: '22228 CC' },
  'BC-02': { rpm: 120, kind: 'bearing', point: 'Gearbox output', axis: 'H', brg: '22320 E', bpfo: 7.2, bpfi: 9.8, shaftNote: 'output shaft' },
  'CWP-03': { rpm: 1480, kind: 'misalign', point: 'Motor DE', axis: 'A', brg: '6316 C3' },
  'BL-04': { rpm: 1480, kind: 'loose', point: 'Blower DE', axis: 'V', brg: 'NU 314' },
  'GB-EX1': { rpm: 1476, kind: 'gear', point: 'Gearbox input', axis: 'H', brg: '32222', teeth: 23 },
  'BFP-02': { rpm: 2980, kind: 'cavitation', point: 'Pump DE', axis: 'H', brg: '7314 BECBM', vanes: 7 },
  'CWP-01': { rpm: 1480, kind: 'softfoot', point: 'Motor NDE', axis: 'V', brg: '6316 C3' },
  'CTF-02': { rpm: 1480, kind: 'rotloose', point: 'Gearbox input', axis: 'H', brg: '22316' },
  'MX-02': { rpm: 1470, kind: 'lube', point: 'Agitator gearbox', axis: 'H', brg: '22224' },
  'EX-02': { rpm: 1490, kind: 'electrical', point: 'Motor NDE', axis: 'H', brg: '6322 C3' },
  'AC-02': { rpm: 2975, kind: 'thermal', point: 'Airend DE', axis: 'H', brg: 'NJ 2216' },
};
const RPM = { fan: 990, hppump: 2980, pump: 1480, ctfan: 1480, compressor: 2975, chiller: 2950, blower: 1480, mixer: 1470, extruder: 1490, gearbox: 1476, conveyor: 1475, crusher: 740 };
export const machOf = (id, cls) => MACH[id] || { rpm: RPM[cls] || 1480, kind: 'normal', point: 'Motor DE', axis: 'H', brg: '6316 C3' };

/** Fault library: name, what the spectrum shows, how it is confirmed, the usual fix. */
export const FAULTS = {
  normal: { name: 'Normal', short: 'Normal', sig: 'Small 1× and 2×, low floor', fix: 'No action' },
  unbalance: { name: 'Unbalance', short: 'Unbalance', sig: 'Dominant 1× radial, low axial, steady phase', confirm: 'H and V 1× about 90° apart; both bearings in phase', fix: 'Clean the rotor, balance in place' },
  misalign: { name: 'Coupling misalignment', short: 'Misalignment', sig: 'High 2× and axial; 1×, 2×, 3×', confirm: '180° phase across the coupling, axial above 50 % of radial', fix: 'Check soft foot, laser-align' },
  loose: { name: 'Structural looseness', short: 'Looseness (structural)', sig: '1× with harmonics to 10×, highest vertical', confirm: 'Truncated waveform; phase differs between foot and frame', fix: 'Torque anchor bolts, re-grout the base' },
  rotloose: { name: 'Rotating looseness', short: 'Looseness (rotating)', sig: 'Many 1× harmonics and half orders, raised floor', confirm: 'Readings change from one capture to the next', fix: 'Check fits of hub, sleeve and bearing on the shaft' },
  bearing: { name: 'Bearing defect', short: 'Bearing (outer race)', sig: 'BPFO / BPFI and harmonics in the envelope', confirm: 'Impacts at the defect rate in the waveform', fix: 'Stage the defect, plan the change, lubricate' },
  gear: { name: 'Gear tooth wear', short: 'Gear wear', sig: 'Gear mesh frequency and 2×GMF with sidebands', confirm: 'Sideband spacing names the worn gear', fix: 'Inspect teeth, change oil, plan gear change' },
  cavitation: { name: 'Cavitation', short: 'Cavitation', sig: 'Broadband high-frequency hump, random waveform', confirm: 'Worse at low suction pressure and low flow', fix: 'Restore NPSH: suction level, strainer, min-flow valve' },
  softfoot: { name: 'Soft foot', short: 'Soft foot', sig: '1× vertical and 2× line frequency on the motor', confirm: 'Vibration drops when one foot bolt is loosened', fix: 'Shim the foot, then align' },
  lube: { name: 'Bearing lubrication', short: 'Lubrication', sig: 'Raised high-frequency floor, no discrete peaks', confirm: 'Envelope falls after greasing', fix: 'Grease per plan, check grease type and interval' },
  electrical: { name: 'Eccentric rotor (electrical)', short: 'Eccentric rotor', sig: '2× line frequency (100 Hz) with pole-pass sidebands', confirm: 'Peak drops at once when power is cut', fix: 'Check air gap and rotor bars at the next stop' },
  thermal: { name: 'High bearing temperature', short: 'Temperature', sig: 'Vibration normal, temperature rising', confirm: 'Oil cooler ΔT low; ambient normal', fix: 'Clean the oil cooler, check oil level' },
};

/** Peaks as [order or Hz, relative amplitude, label, isHz?]. */
function peaksOf(mm) {
  const k = mm.kind;
  if (k === 'unbalance') return [[1, 1, '1×'], [2, 0.12, '2×'], [3, 0.05, '3×']];
  if (k === 'misalign') return [[1, 0.6, '1×'], [2, 1, '2×'], [3, 0.36, '3×'], [4, 0.12, '4×']];
  if (k === 'loose') return [[0.5, 0.14, '½×'], [1, 1, '1×'], [1.5, 0.16, ''], [2, 0.62, '2×'], [3, 0.5, '3×'], [4, 0.42, '4×'], [5, 0.33, '5×'], [6, 0.27, '6×'], [7, 0.2, ''], [8, 0.16, ''], [9, 0.12, ''], [10, 0.1, '10×']];
  if (k === 'rotloose') return [[0.5, 0.2, '½×'], [1, 1, '1×'], [1.5, 0.22, ''], [2, 0.5, '2×'], [2.5, 0.16, ''], [3, 0.36, '3×'], [4, 0.24, ''], [5, 0.18, ''], [6, 0.12, '']];
  if (k === 'bearing') return [[1, 0.55, '1×'], [2, 0.18, '2×'], [mm.bpfo, 0.5, 'BPFO'], [2 * mm.bpfo, 0.34, '2×BPFO'], [3 * mm.bpfo, 0.22, '3×BPFO'], [4 * mm.bpfo, 0.13, '']];
  if (k === 'gear') { const g = mm.teeth; return [[1, 0.42, '1×'], [2, 0.16, ''], [g - 2, 0.22, ''], [g - 1, 0.42, ''], [g, 1, 'GMF'], [g + 1, 0.44, ''], [g + 2, 0.24, ''], [2 * g - 1, 0.24, ''], [2 * g, 0.5, '2×GMF'], [2 * g + 1, 0.26, '']]; }
  if (k === 'cavitation') return [[1, 0.6, '1×'], [2, 0.18, '2×'], [mm.vanes, 0.45, 'VPF']];
  if (k === 'softfoot') return [[1, 1, '1×'], [2, 0.38, '2×'], [100, 0.32, '100 Hz', true]];
  if (k === 'electrical') return [[1, 0.4, '1×'], [2, 0.14, '2×'], [100, 1, '2×LF', true], [96.7, 0.26, '', true], [103.3, 0.26, '', true]];
  return [[1, 1, '1×'], [2, 0.36, '2×'], [3, 0.12, '3×']];
}
const AXF = { unbalance: { H: 1, V: 0.78, A: 0.18 }, misalign: { A: 1, H: 0.74, V: 0.6 }, loose: { V: 1, H: 0.34, A: 0.3 }, softfoot: { V: 1, H: 0.5, A: 0.3 } };
export const axisFactor = (mm, ax) => (AXF[mm.kind] || { H: 1, V: 0.82, A: 0.45 })[ax];

/** Velocity spectrum: { bins: [{f, v}], peaks: [{f, v, label}], fmax }. vel = overall RMS (mm/s) on the worst axis. */
export function spectrum(id, mm, vel, ax = mm.axis) {
  const f1 = mm.rpm / 60;
  const pk = peaksOf(mm);
  const fmax = mm.kind === 'gear' ? Math.ceil(f1 * 52 / 100) * 100 : mm.kind === 'bearing' ? 50 : mm.kind === 'electrical' || mm.kind === 'softfoot' ? 250 : Math.max(200, Math.ceil(f1 * 12 / 50) * 50);
  const n = 400, df = fmax / n; const af = axisFactor(mm, ax);
  const floor = (mm.kind === 'cavitation' || mm.kind === 'lube' || mm.kind === 'rotloose') ? 0.07 : 0.03;
  const rel = pk.map(([o, a, l, hz]) => ({ f: hz ? o : o * f1, a, label: l })).filter(p => p.f < fmax);
  const sum = Math.sqrt(rel.reduce((s, p) => s + p.a * p.a, 0) + n * floor * floor * 0.15);
  const k = vel * af / sum;
  const bins = Array.from({ length: n }, (_, i) => {
    const f = i * df; let v = floor * k * (0.35 + 0.65 * R(`${id}${ax}sp${i}`)) * (mm.kind === 'cavitation' || mm.kind === 'lube' ? 0.4 + f / fmax * 1.4 : 1);
    for (const p of rel) { const d = Math.abs(f - p.f) / df; if (d < 2.5) v = Math.max(v, p.a * k * Math.exp(-d * d * 1.2)); }
    return { f, v };
  });
  return { bins, peaks: rel.map(p => ({ f: p.f, v: p.a * k, label: p.label })), fmax, f1 };
}

/** Envelope spectrum (gE), 0–fmax Hz. Shows bearing defect rates; flat for other faults. */
export function envelope(id, mm, env) {
  const f1 = mm.rpm / 60; const fmax = mm.kind === 'bearing' ? 80 : Math.max(100, Math.ceil(f1 * 6 / 50) * 50); const n = 300, df = fmax / n;
  const pk = mm.kind === 'bearing' ? [[1, 0.25, '1×'], [mm.bpfo, 1, 'BPFO'], [2 * mm.bpfo, 0.72, '2×'], [3 * mm.bpfo, 0.5, '3×'], [4 * mm.bpfo, 0.34, '4×'], [5 * mm.bpfo, 0.22, '5×']]
    : mm.kind === 'lube' ? [] : [[1, 0.5, '1×'], [2, 0.18, '2×']];
  const rel = pk.map(([o, a, l]) => ({ f: o * f1, a, label: l })).filter(p => p.f < fmax);
  const floor = mm.kind === 'lube' ? 0.22 : 0.05;
  const sum = Math.sqrt(rel.reduce((s, p) => s + p.a * p.a, 0) + n * floor * floor * 0.2);
  const k = env / sum;
  const bins = Array.from({ length: n }, (_, i) => { const f = i * df; let v = floor * k * (0.3 + 0.7 * R(`${id}ev${i}`));
    for (const p of rel) { const d = Math.abs(f - p.f) / df; if (d < 2.5) v = Math.max(v, p.a * k * Math.exp(-d * d * 1.2)); } return { f, v }; });
  return { bins, peaks: rel.map(p => ({ f: p.f, v: p.a * k, label: p.label })), fmax };
}

/** Acceleration waveform, 200 ms at 3 kHz, scaled to the RMS acceleration (g). */
export function waveform(id, mm, acc) {
  const N = 600, fs = 3000; const f1 = mm.rpm / 60; const pk = peaksOf(mm);
  const raw = Array.from({ length: N }, (_, i) => {
    const t = i / fs; let y = 0;
    for (const [o, a, , hz] of pk) { const f = hz ? o : o * f1; y += a * Math.sin(2 * Math.PI * f * t + R(`${id}ph${o}`) * 6.28) * (f > 200 ? 1.6 : 1); }
    y += (R(`${id}wn${i}`) - 0.5) * (mm.kind === 'cavitation' || mm.kind === 'lube' ? 2.2 : 0.5);
    if (mm.kind === 'bearing') { const per = fs / (mm.bpfo * f1); const ph = i % Math.round(per); y += ph < 18 ? 3.2 * Math.exp(-ph / 4) * Math.sin(ph * 1.9) : 0; }
    if (mm.kind === 'loose' || mm.kind === 'rotloose') y = Math.min(y, 0.9);
    if (mm.kind === 'gear') y += 0.9 * Math.sin(2 * Math.PI * f1 * mm.teeth * t) * (1 + 0.6 * Math.sin(2 * Math.PI * f1 * t));
    return y;
  });
  const rms = Math.sqrt(raw.reduce((s, v) => s + v * v, 0) / N) || 1;
  return raw.map((v, i) => ({ t: i / fs * 1000, g: v / rms * acc }));
}

/** ISO 10816-3 zone of a velocity for a limit (C/D boundary). */
export function isoZone(vel, hi) {
  const ab = hi * 0.4, bc = hi * 0.63;
  return vel < ab ? 'A' : vel < bc ? 'B' : vel < hi ? 'C' : 'D';
}
