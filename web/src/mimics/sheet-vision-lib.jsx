/* Sheet surface vision: shared data model and SVG pieces for the three screens.
   Everything is deterministic: detections come from hash() of line, coil and the 10 s tick, and the
   event defects (periodic roll mark, bridle scratch, edge cracks, shade band, fouled lens) follow the live tags. */
import React from 'react';
import { hash } from '../shared/engine.js';

export const R = s => { let h = hash(String(s)); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const WARN = '#e8a317', BAD = 'var(--bad)', BRAND = 'var(--brand)', MUT = 'var(--m-muted)';
export const SEVC = { A: BAD, B: WARN, C: '#6f8fb3' };
export const T = (size, weight = 400, fill = 'var(--m-text)', extra) => ({ fontSize: size, fontWeight: weight, fill, ...extra });
export const nf = (v, d = 0) => (v == null || Number.isNaN(v) ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }));

/* classes: [key, label, weight]; grades: [grade, thickness mm, width mm, surface class, exposed?]; rolls: [asset, roll, pitch on strip mm, note] */
export const LINES = {
  al: { key: 'al', name: 'Aluminium · levelling line 1', short: 'Aluminium finishing', works: 'Bharuch', product: 'Aluminium sheet', sis: 'ALSIS-01', camT: 'ALCAM-T', camB: 'ALCAM-B', line: 'ALTL-01', gpu: 'AL-GPU',
    prefix: 'BA-26-', first: 31552, from: 31540, len: [2300, 3100], rho: 2.7, dens: 3.4, surf: ['sv-al', 'sv-al'],
    classes: [['scratch', 'Scratch', 26], ['streak', 'Inclusion streak', 18], ['oil', 'Oil stain', 20], ['pickup', 'Pick-up / smear', 14], ['rollmark', 'Roll mark', 12], ['edge', 'Edge crack', 6], ['hole', 'Hole', 2]],
    grades: [['AA5052 H32', 1.2, 1520, 'Anodising quality', 1], ['AA5052 H32', 1.2, 1520, 'General engineering', 0], ['AA3003 H14', 1.2, 1520, 'General engineering', 0], ['AA1050 H14', 1.2, 1520, 'Anodising quality', 1]],
    rolls: [['ALCM-01', 'Cold mill work roll Ø 380', 1201, 'after 0.6 % levelling elongation'], ['ALTL-01', 'Deflector roll Ø 400', 1257, ''], ['ALBR-02', 'Bridle roll 2 Ø 600', 1885, ''], ['ALTL-01', 'Leveller work roll Ø 40', 126, '']],
    up: [['ALBR-02', 'slip', 'slip'], ['ALBR-02', 'current', 'current'], ['ALTR-01', 'burr', 'burr'], ['ALTR-01', 'clearance', 'knife gap'], ['ALCM-01', 'oil_conc', 'oil additive'], ['ALCM-01', 'mark_rep', 'roll marks'], ['ALCM-01', 'force', 'roll force'], ['ALTL-01', 'tension', 'tension']] },
  crc: { key: 'crc', name: 'Steel · tandem cold mill', short: 'Cold rolled steel', works: 'Khopoli', product: 'Cold rolled coil', sis: 'CRSIS-01', camT: 'CRCAM-T', camB: 'CRCAM-B', line: 'CRM-EX', gpu: 'CR-GPU',
    prefix: 'KC-26-', first: 48228, from: 48217, len: [4700, 6100], rho: 7.85, dens: 5.8, surf: ['sv-crc', 'sv-crc'],
    classes: [['scratch', 'Scratch', 22], ['stain', 'Rust / emulsion stain', 22], ['rollmark', 'Roll mark', 12], ['sliver', 'Sliver / scale', 14], ['dent', 'Dent', 10], ['pinch', 'Pinch mark', 8], ['wave', 'Edge wave', 9], ['hole', 'Hole', 2]],
    grades: [['DC04', 0.8, 1250, 'Exposed automotive', 1], ['DC01', 0.8, 1250, 'General engineering', 0], ['DC01', 0.8, 1250, 'General engineering', 0], ['DC04', 0.8, 1250, 'Exposed appliance', 1], ['DC01', 0.8, 1250, 'Unexposed automotive', 0]],
    rolls: [['CRM-S5', 'Stand 5 work roll Ø 420', 1319, 'top roll WR-5-T-0412'], ['CRM-S4', 'Stand 4 work roll Ø 425', 1749, 'after 31 % stand 5 elongation'], ['CRM-EX', 'Exit deflector roll Ø 600', 1885, ''], ['CRM-S5', 'Stand 5 back-up roll Ø 1,300', 4084, '']],
    up: [['CRM-S5', 'mark_rep', 'roll marks'], ['CRM-S5', 'vib', 'chatter'], ['CRM-S5', 'force', 'roll force'], ['CRM-S4', 'mark_rep', 'roll marks'], ['CREM-01', 'conc', 'conc.'], ['CREM-01', 'iron', 'iron fines'], ['CREM-01', 'temp', 'temp.'], ['CRM-EX', 'tension', 'tension']] },
  ccl: { key: 'ccl', name: 'Steel · colour coating line 1', short: 'Colour coated steel', works: 'Ranjangaon', product: 'Pre-painted coil', sis: 'CCSIS-01', camT: 'CCCAM-T', camB: 'CCCAM-B', line: 'CCEX-01', gpu: 'CC-GPU',
    prefix: 'RC-26-', first: 20877, from: 20871, len: [2700, 3500], rho: 7.85, dens: 2.6, surf: ['sv-ccl', 'sv-cclb'],
    classes: [['crater', 'Crater / pinhole', 22], ['scratch', 'Scratch', 18], ['drip', 'Paint drip / sag', 12], ['void', 'Coating void', 10], ['peel', 'Orange peel', 12], ['blister', 'Blister', 8], ['build', 'Edge build-up', 10], ['shade', 'Shade variation', 8]],
    grades: [['RAL 9003 RMP 20 µm', 0.5, 1220, 'Appliance panel', 1], ['RAL 9003 RMP 20 µm', 0.5, 1220, 'Roofing and cladding', 0], ['RAL 9003 RMP 20 µm', 0.5, 1220, 'Appliance panel', 1]],
    rolls: [['CCFC-01', 'Applicator roll Ø 280 at 125 % speed', 704, 'circumference ÷ speed ratio'], ['CCCL-01', 'Squeegee roll Ø 250', 785, ''], ['CCFC-01', 'Back-up roll Ø 500', 1571, ''], ['CCEX-01', 'Exit bridle roll Ø 800', 2513, '']],
    up: [['CCOV-02', 'pmt', 'PMT'], ['CCOV-02', 'zone3', 'zone 3'], ['CCSP-01', 'delta_e', 'ΔE'], ['CCSP-01', 'gloss', 'gloss'], ['CCSP-01', 'dft', 'film'], ['CCFC-01', 'app_ratio', 'roll ratio'], ['CCFC-01', 'visc', 'viscosity'], ['CCCL-01', 'cleanliness', 'cleanliness']] },
};
export const LKEYS = ['al', 'crc', 'ccl'];
export const clsLabel = (L, k) => (L.classes.find(c => c[0] === k) || [k, k])[1];

/** Event flags of one line from the live tags. read(asset, tag) → { v, st }. */
export function flags(L, read) {
  const bad = (a, t) => read(a, t).st === 'bad';
  if (L.key === 'al') return { scratch: bad('ALBR-02', 'slip'), edge: bad('ALSIS-01', 'edge_def') };
  if (L.key === 'crc') return { periodic: bad('CRM-S5', 'mark_rep'), lens: bad('CRCAM-B', 'lens'), lensV: read('CRCAM-B', 'lens').v };
  return { shade: bad('CCSP-01', 'delta_e'), de: read('CCSP-01', 'delta_e').v };
}
const pick = (L, r) => { const tot = L.classes.reduce((s, c) => s + c[2], 0); let x = r * tot; for (const c of L.classes) { x -= c[2]; if (x <= 0) return c[0]; } return L.classes[0][0]; };
const uFor = (cls, r) => (cls === 'edge' || cls === 'wave' || cls === 'build' ? (r < 0.5 ? 0.012 + r * 0.03 : 0.988 - (r - 0.5) * 0.03) : 0.06 + r * 0.88);
const SIZE = { scratch: [140, 3], streak: [220, 5], oil: [45, 30], stain: [60, 40], pickup: [30, 12], rollmark: [9, 7], edge: [14, 3], hole: [3, 3], sliver: [90, 6], dent: [8, 8], pinch: [60, 25], wave: [400, 30], crater: [2, 2], drip: [70, 12], void: [18, 10], peel: [300, 200], blister: [4, 4], build: [600, 8], shade: [900, 900] };
const size = (cls, r) => { const [l, w] = SIZE[cls] || [20, 10]; return [Math.max(1, Math.round(l * (0.5 + r))), Math.max(1, Math.round(w * (0.6 + 0.8 * r)))]; };

/** Metres of strip that pass the cameras in one 10 s tick. */
export const tickLen = speed => Math.max(5, (speed || 100) / 6);
/** Coil running at the cameras: number, metres done. */
export function running(L, tick, speed) {
  const len0 = (L.len[0] + L.len[1]) / 2; const pos = len0 * 0.42 + tick * tickLen(speed);
  const idx = Math.floor(pos / len0); return { no: L.first + idx, idx, at: pos - idx * len0 };
}

/** Detections of one tick on one face: [{ id, cls, sev, u, v, len, wid, conf, ev }]. v = 0 (just entered) … 1. */
export function tickDets(L, face, seq, fl) {
  const s = `${L.key}${face}${seq}`; const out = [];
  const n = 1 + Math.floor(R(s + 'n') * 3.4);
  for (let i = 0; i < n; i++) {
    const q = k => R(s + i + k); const cls = pick(L, q('c')); if (cls === 'shade') continue;
    const sv = q('s'); const sev = sv < 0.05 ? 'A' : sv < 0.36 ? 'B' : 'C';
    const [len, wid] = size(cls, q('z'));
    let conf = 88 + q('f') * 11; if (fl.lens && face === 'B') conf -= 7 + q('l') * 9;
    out.push({ id: `${s}-${i}`, cls, sev, u: uFor(cls, q('u')), v: (i + 0.25 + 0.5 * q('v')) / n, len, wid, conf });
  }
  if (fl.periodic && face === 'T') for (let k = 0; k < 4; k++) out.push({ id: `${s}-p${k}`, cls: 'rollmark', sev: 'A', u: 0.248, v: 0.1 + k * 0.255 + (R(s + 'ph') * 0.06), len: 9, wid: 7, conf: 96 + R(s + k) * 3, ev: 'periodic', quiet: k > 0 });
  if (fl.scratch && face === 'B') out.push({ id: `${s}-sc`, cls: 'scratch', sev: 'A', u: 0.288, v: 0.5, len: 9999, wid: 2, conf: 97.5, ev: 'scratch' });
  if (fl.edge && R(s + 'e') < 0.75) out.push({ id: `${s}-ed`, cls: 'edge', sev: 'B', u: R(s + 'eu') < 0.5 ? 0.012 : 0.988, v: 0.2 + R(s + 'ev') * 0.6, len: 16, wid: 3, conf: 93 + R(s + 'ec') * 5, ev: 'edge' });
  if (fl.shade && face === 'T' && R(s + 'sh') < 0.8) out.push({ id: `${s}-sh`, cls: 'shade', sev: 'A', u: 0.5, v: 0.56, len: 9999, wid: 1000, conf: 95.2, ev: 'shade' });
  return out;
}

/** One coil: attributes, defect list and the event content. frac: share of the coil already inspected. */
export function coilData(L, no, fl, frac = 1) {
  const seed = `${L.key}c${no}`; const r = k => R(seed + k);
  const len = Math.round(L.len[0] + r('len') * (L.len[1] - L.len[0]));
  const [grade, thick, width, surface, exposed] = L.grades[Math.floor(r('g') * L.grades.length)];
  const done = len * frac; const defs = [];
  const n = Math.round(len * width / 1e6 * L.dens * (0.7 + 0.6 * r('n')));
  for (let i = 0; i < n; i++) {
    const q = k => R(seed + i + k); const x = q('x') * len; if (x > done) continue;
    const cls = pick(L, q('c')); if (cls === 'shade') continue;
    const sv = q('s'); const sev = sv < 0.02 ? 'A' : sv < 0.3 ? 'B' : 'C'; const [l, w] = size(cls, q('z'));
    const face = q('f') < 0.55 ? 'T' : 'B';
    defs.push({ cls, sev, face, x, u: uFor(cls, q('u')), len: l, wid: w, conf: (fl.lens && face === 'B' ? 80 : 88) + q('k') * 11 });
  }
  const hit = no >= L.from; let periodic = null;
  if (fl.periodic && hit) {
    periodic = { pitch: 1319, u: 0.248, face: 'T', asset: 'CRM-S5', n: Math.floor(done / 1.319) };
    for (let k = 0; k < 7; k++) { const x = (Math.floor((done * (k + 0.5) / 7) / 1.319)) * 1.319; defs.push({ cls: 'rollmark', sev: k % 3 === 2 ? 'B' : 'A', face: 'T', x, u: 0.248, len: 9, wid: 7, conf: 96 + R(seed + 'p' + k) * 3, ev: 'periodic' }); }
  }
  if (fl.scratch && hit) { let x = 30 + r('s0') * 120; while (x < done - 40) { const run = 60 + R(seed + 'r' + x) * 260; defs.push({ cls: 'scratch', sev: 'A', face: 'B', x, u: 0.288, run: Math.min(run, done - x), len: Math.round(run * 1000), wid: 2, conf: 97, ev: 'scratch' }); x += run + 40 + R(seed + 'g' + x) * 220; } }
  if (fl.edge && grade.includes('5052')) { const m = 7 + Math.floor(r('en') * 6); for (let k = 0; k < m; k++) { const x = R(seed + 'ex' + k) * len; if (x <= done) defs.push({ cls: 'edge', sev: R(seed + 'es' + k) < 0.25 ? 'A' : 'B', face: k % 2 ? 'T' : 'B', x, u: k % 3 ? 0.008 : 0.992, len: 12 + Math.round(R(seed + 'el' + k) * 14), wid: 2 + Math.round(R(seed + 'ew' + k) * 2), conf: 92 + R(seed + 'ec' + k) * 6, ev: 'edge' }); } }
  if (fl.shade && hit) { let x = 80 + r('h0') * 300; while (x < done - 60) { const run = 180 + R(seed + 'hr' + x) * 420; defs.push({ cls: 'shade', sev: 'A', face: 'T', x, u: 0.5, run: Math.min(run, done - x), band: 1, len: Math.round(run * 1000), wid: width, conf: 95, ev: 'shade' }); x += run + 200 + R(seed + 'hg' + x) * 500; } }
  defs.sort((a, b) => a.x - b.x);
  return { no, id: L.prefix + no, len, done, frac, grade, thick, width, surface, exposed, weight: len * width / 1000 * thick / 1000 * L.rho, defs, periodic };
}

/** Grade decision for a coil: { g: 'PRIME' | 'SECONDARY' | 'HOLD', title, reason, rule, asset }. */
export function gradeOf(L, coil, fl) {
  const d = coil.defs; const cnt = (f) => d.filter(f).length;
  const A = cnt(x => x.sev === 'A' && !x.ev), B = cnt(x => x.sev === 'B');
  const area = coil.done * coil.width / 1000; const bRate = B / Math.max(1, area) * 100;
  if (coil.periodic) return { g: 'HOLD', title: 'Periodic roll mark', asset: 'CRM-S5', rule: 'SOP CRM-QA-14 step 5.2 · surface agreement clause 4',
    reason: `${nf(coil.periodic.n)} marks at a 1,319 mm pitch on the top face, 310 mm from the drive side. The pitch matches the stand 5 work roll (π × 420 mm). ${coil.exposed ? 'Exposed class allows no periodic defect: hold.' : 'Release for unexposed use after a visual check.'}` };
  const sh = d.filter(x => x.cls === 'shade'); if (sh.length) return { g: 'HOLD', title: 'Shade variation', asset: 'CCSP-01', rule: 'Process card RAL 9003 section 3 · ΔE not more than 1.0',
    reason: `Shade band over ${nf(sh.reduce((s, x) => s + x.run, 0))} m with ΔE ${nf(fl.de, 2)} to the master, all in b* (yellowing). Peak metal temperature was above 241 °C. Hold for lab ΔE, T-bend and MEK rub.` };
  const sc = d.filter(x => x.ev === 'scratch'); if (sc.length) return { g: coil.exposed ? 'HOLD' : 'SECONDARY', title: 'Continuous scratch, bottom face', asset: 'ALBR-02', rule: 'Surface agreement clause 4 · RCA-BHR-2026-011',
    reason: `Longitudinal scratch over ${nf(sc.reduce((s, x) => s + x.run, 0))} m at 438 mm from the drive side, bottom face only. Source: entry bridle roll 2 slipping. ${coil.exposed ? 'Not acceptable for ' + coil.surface.toLowerCase() + ': hold and re-allocate.' : 'Downgrade to secondary for general engineering.'}` };
  const ed = d.filter(x => x.ev === 'edge'); if (ed.length) return { g: 'HOLD', title: 'Edge cracks · re-trim', asset: 'ALTR-01', rule: 'SOP trimmer knife regrind · 900 km for 5xxx alloys',
    reason: `${ed.length} edge cracks up to ${Math.max(...ed.map(x => x.wid))} mm deep on both edges. All are inside the trim allowance: re-trim 6 mm per side at the levelling line, then release as prime.` };
  if (coil.exposed && A >= 2) return { g: 'SECONDARY', title: 'Severity A defects', asset: L.sis, rule: 'Surface agreement clause 4', reason: `${A} severity A defects on an exposed-class order. Re-allocate to an unexposed order or cut out the marked lengths.` };
  if (!coil.exposed && A > 3) return { g: 'SECONDARY', title: 'Severity A defects', asset: L.sis, rule: 'Surface agreement clause 5', reason: `${A} severity A defects; the unexposed class allows 3 per coil.` };
  if (coil.exposed && bRate > 0.42) return { g: 'SECONDARY', title: 'Severity B density', asset: L.sis, rule: 'Surface agreement clause 4', reason: `${nf(bRate * 5, 1)} severity B defects per 500 m², above the exposed-class limit. Suitable for unexposed use.` };
  return { g: 'PRIME', title: 'Within surface class', asset: L.sis, rule: coil.exposed ? 'Surface agreement clause 4' : 'Surface agreement clause 5',
    reason: `${d.length} defects, ${A} severity A${A ? ' (marked for cut-out at the customer)' : ''} and ${B} severity B. No periodic defect. Meets the ${coil.surface.toLowerCase()} class.` };
}
/** Coils on hold or downgraded on a line right now (for the overview). */
export function holds(L, fl) {
  const base = Math.floor(R(L.key + 'hold') * 2);
  if (L.key === 'crc') return fl.periodic ? 11 : base;
  if (L.key === 'ccl') return fl.shade ? 6 : base;
  return base + (fl.edge ? 9 : 0) + (fl.scratch ? 5 : 0);
}

/* ---------------- SVG pieces ---------------- */
export function Defs() {
  return <defs>
    <linearGradient id="sv-al" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#aeb6bf" /><stop offset=".3" stopColor="#dfe4ea" /><stop offset=".62" stopColor="#c3cad2" /><stop offset="1" stopColor="#a4acb6" /></linearGradient>
    <linearGradient id="sv-crc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7c858f" /><stop offset=".35" stopColor="#a9b1ba" /><stop offset=".7" stopColor="#8d96a0" /><stop offset="1" stopColor="#747d87" /></linearGradient>
    <linearGradient id="sv-ccl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d9dcdc" /><stop offset=".4" stopColor="#f2f3f1" /><stop offset="1" stopColor="#d3d6d6" /></linearGradient>
    <linearGradient id="sv-cclb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a8a79c" /><stop offset=".4" stopColor="#c2c1b6" /><stop offset="1" stopColor="#a3a297" /></linearGradient>
    <linearGradient id="sv-depth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset=".3" stopColor="#000" stopOpacity=".12" /><stop offset=".48" stopColor="#fff" stopOpacity=".22" /><stop offset=".62" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
    <linearGradient id="sv-roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b3138" /><stop offset=".4" stopColor="#7c8690" /><stop offset="1" stopColor="#1d2227" /></linearGradient>
    <radialGradient id="sv-haze" cx=".5" cy=".55" r=".6"><stop offset="0" stopColor="#c9d2c2" stopOpacity=".5" /><stop offset="1" stopColor="#c9d2c2" stopOpacity=".12" /></radialGradient>
    <style>{`.sv-run{animation:sv-run linear infinite}@keyframes sv-run{to{stroke-dashoffset:-60}}.sv-in{animation:sv-in .5s ease-out}@keyframes sv-in{from{opacity:0}}.sv-rec{animation:sv-rec 1.6s steps(2) infinite}@keyframes sv-rec{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.sv-run,.sv-in,.sv-rec{animation:none}}`}</style>
  </defs>;
}
/** Tab / button drawn in SVG. */
export function Btn({ x, y, w = 120, h = 26, label, on, pri, onClick, size = 11.5 }) {
  return <g role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); onClick && onClick(); }} onKeyDown={e => (e.key === 'Enter' && onClick ? onClick() : null)}>
    <rect x={x} y={y} width={w} height={h} rx="5" style={{ fill: on || pri ? BRAND : 'var(--bg)', stroke: on || pri ? BRAND : 'var(--m-eq-3)', strokeWidth: 1.2 }} />
    <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" style={T(size, 600, on || pri ? '#fff' : 'var(--m-text)')}>{label}</text>
  </g>;
}
export function Chip({ x, y, label, col = 'var(--m-edge)', w, fill }) {
  const ww = w || label.length * 6.3 + 14;
  return <g><rect x={x} y={y} width={ww} height={18} rx="9" style={{ fill: fill ? col : 'var(--bg)', stroke: col, strokeWidth: 1.3 }} /><text x={x + ww / 2} y={y + 12.5} textAnchor="middle" style={T(10, 700, fill ? '#fff' : col)}>{label}</text></g>;
}
export const Panel = ({ x, y, w, h, title, right }) => <g><rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1, opacity: 0.92 }} />
  {title && <text x={x + 12} y={y + 18} style={T(10.5, 700, MUT, { letterSpacing: '.07em', textTransform: 'uppercase' })}>{title}</text>}
  {right && <text x={x + w - 12} y={y + 18} textAnchor="end" style={T(10.5, 400, MUT)}>{right}</text>}</g>;
export function wrap(s, n) { const out = []; let line = ''; String(s).split(' ').forEach(w => { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }); if (line) out.push(line); return out; }

/** Small drawn image of one defect on its surface (no photos): used for evidence thumbnails. */
export function Thumb({ x, y, w = 140, h = 92, cls, surf = 'sv-crc', sev = 'B', seed = 'x' }) {
  const r = k => R(seed + cls + k); const cx = x + w * (0.4 + r(1) * 0.2), cy = y + h * (0.42 + r(2) * 0.16);
  const dark = surf === 'sv-ccl' ? '#6b6f73' : '#30363d', lite = '#f4f6f8'; const id = `svt${hash(seed + cls + x + y)}`;
  let g;
  if (cls === 'scratch') g = <><path d={`M${x + 8} ${cy - 14 + r(3) * 6} L${x + w - 8} ${cy + 10 + r(4) * 8}`} stroke={lite} strokeWidth="1.6" opacity=".9" /><path d={`M${x + 8} ${cy - 12.4 + r(3) * 6} L${x + w - 8} ${cy + 11.6 + r(4) * 8}`} stroke={dark} strokeWidth=".8" opacity=".7" /></>;
  else if (cls === 'rollmark') g = <><ellipse cx={cx} cy={cy} rx="11" ry="8" fill={dark} opacity=".5" /><ellipse cx={cx - 2} cy={cy - 2} rx="7" ry="4.5" fill={lite} opacity=".55" /></>;
  else if (cls === 'oil' || cls === 'stain') g = <path d={`M${cx - 30} ${cy} q8 -22 30 -16 q26 -8 30 12 q6 20 -22 20 q-30 8 -38 -16z`} fill={cls === 'oil' ? '#5d5338' : '#8a5a3a'} opacity=".42" />;
  else if (cls === 'pickup') g = <>{[0, 1, 2, 3].map(i => <path key={i} d={`M${cx - 22 + i * 12} ${cy - 10 + r(i) * 12} l14 5`} stroke={dark} strokeWidth="3" strokeLinecap="round" opacity=".55" />)}</>;
  else if (cls === 'streak') g = <><rect x={x + 6} y={cy - 2} width={w - 12} height="3.5" fill={dark} opacity=".4" /><rect x={x + 30} y={cy + 5} width={w - 70} height="1.5" fill={dark} opacity=".3" /></>;
  else if (cls === 'edge') g = <><rect x={x + w - 16} y={y} width="16" height={h} fill="#0d1014" /><path d={`M${x + w - 16} ${cy - 16} l-16 6 l10 4 l-13 7 l19 3`} stroke="#0d1014" strokeWidth="2.2" fill="none" /></>;
  else if (cls === 'hole') g = <><circle cx={cx} cy={cy} r="6" fill="#0d1014" /><circle cx={cx} cy={cy} r="8.5" fill="none" stroke={lite} strokeWidth="1" opacity=".7" /></>;
  else if (cls === 'sliver') g = <path d={`M${cx - 36} ${cy} q30 -9 72 -1 q-36 7 -72 1z`} fill={dark} opacity=".6" />;
  else if (cls === 'dent') g = <><circle cx={cx} cy={cy} r="10" fill={dark} opacity=".35" /><path d={`M${cx - 8} ${cy + 5} a10 10 0 0 0 16 0`} stroke={lite} strokeWidth="1.5" fill="none" opacity=".8" /></>;
  else if (cls === 'pinch') g = <>{[0, 1, 2].map(i => <path key={i} d={`M${cx - 26 + i * 8} ${cy - 16} q10 14 26 ${30 - i * 3}`} stroke={dark} strokeWidth="1.6" fill="none" opacity=".6" />)}</>;
  else if (cls === 'wave') g = <>{[0, 1, 2, 3].map(i => <path key={i} d={`M${x + w - 44} ${y + 10 + i * 22} q22 10 44 0`} stroke={dark} strokeWidth="5" fill="none" opacity=".22" />)}</>;
  else if (cls === 'crater') g = <>{[0, 1, 2].map(i => <g key={i}><circle cx={cx - 20 + i * 22} cy={cy - 6 + r(i + 5) * 14} r="5" fill="none" stroke={dark} strokeWidth="1.3" opacity=".7" /><circle cx={cx - 20 + i * 22} cy={cy - 6 + r(i + 5) * 14} r="1.3" fill={dark} /></g>)}</>;
  else if (cls === 'drip') g = <path d={`M${cx - 4} ${y + 8} q-3 30 -1 46 q5 10 10 0 q2 -16 -1 -46z`} fill="#fff" stroke={dark} strokeWidth=".8" opacity=".85" />;
  else if (cls === 'void') g = <path d={`M${cx - 18} ${cy - 8} l30 -6 l10 16 l-26 10 z`} fill="#8b9199" stroke={dark} strokeWidth=".8" />;
  else if (cls === 'peel') g = <>{Array.from({ length: 28 }).map((_, i) => <ellipse key={i} cx={x + 12 + (i % 7) * ((w - 24) / 6) + r(i) * 6} cy={y + 14 + Math.floor(i / 7) * ((h - 28) / 3) + r(i + 40) * 6} rx="6" ry="4" fill={dark} opacity=".12" />)}</>;
  else if (cls === 'blister') g = <>{[0, 1].map(i => <g key={i}><circle cx={cx - 10 + i * 24} cy={cy + i * 8} r="6" fill="#fff" stroke={dark} strokeWidth=".8" /><circle cx={cx - 12 + i * 24} cy={cy - 2 + i * 8} r="2" fill="#fff" opacity=".9" /></g>)}</>;
  else if (cls === 'build') g = <rect x={x + w - 14} y={y} width="8" height={h} fill="#fff" stroke={dark} strokeWidth=".6" opacity=".9" />;
  else if (cls === 'shade') g = <><rect x={x} y={y + h * 0.3} width={w} height={h * 0.45} fill="#e6d48a" opacity=".42" /><line x1={x} y1={y + h * 0.3} x2={x + w} y2={y + h * 0.3} stroke="#b9a44f" strokeWidth=".6" strokeDasharray="3 3" /></>;
  else g = <circle cx={cx} cy={cy} r="6" fill={dark} opacity=".5" />;
  return <g>
    <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx="4" /></clipPath>
    <g clipPath={`url(#${id})`}><rect x={x} y={y} width={w} height={h} fill={`url(#${surf})`} />
      {Array.from({ length: 7 }).map((_, i) => <line key={i} x1={x} y1={y + 6 + i * (h / 7) + r(i + 20) * 4} x2={x + w} y2={y + 6 + i * (h / 7) + r(i + 20) * 4} stroke="#000" strokeWidth=".5" opacity=".07" />)}
      {g}</g>
    <rect x={x} y={y} width={w} height={h} rx="4" fill="none" stroke={SEVC[sev]} strokeWidth="1.6" />
  </g>;
}
