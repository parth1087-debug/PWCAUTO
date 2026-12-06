/* Smart CMMS: SVG pieces shared by the CMMS screens (asset cards, longer trends, phase bars, FFT spectrum and waveform). */
import React, { useMemo } from 'react';
import { useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, nf, clamp } from './cables-ui.jsx';

export * from './cables-ui.jsx';

const H = 3600e3;
export const stFill = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)');
export const stText = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');
export const DISC = { extruder: 'MECH', imm: 'MECH', cnc: 'MECH', conveyor: 'MECH', crane: 'MECH', lube: 'LUBE', compressor: 'UTIL', ctfan: 'UTIL', pump: 'UTIL', fan: 'UTIL', chiller: 'UTIL', heater: 'UTIL',
  transformer: 'ELEC', htpanel: 'ELEC', busbar: 'ELEC', apfc: 'ELEC', dg: 'ELEC', ups: 'ELEC', thermalcam: 'VISION', leakcam: 'VISION', gaugecam: 'VISION', safetycam: 'VISION' };

/** The worst tag of an asset now (or its first tag): { t, r }. */
export function worstTag(m, a) {
  const cls = m.c.db.assetById[a]?.cls; if (!cls) return null;
  const tags = m.c.demo.classes[cls].tags.map(x => x[0]); const rank = { bad: 2, warn: 1, good: 0 };
  let best = null; tags.forEach(t => { const r = m.read(a, t); if (!best || rank[r.st] > rank[best.r.st]) best = { t, r }; });
  return best;
}

/** Trend of a tag over some days (hourly), with its limit as a dashed red line. */
export function Spark({ a, t, x, y, w, h, days = 7, label, dec = 1 }) {
  const m = useMimic(); const { c } = m;
  const pts = useMemo(() => (c.db.assetById[a] ? c.db.history(a, t, c.db.anchor - days * 24 * H, c.db.anchor, 'hour').points : []), [c, a, t, days]);
  if (!pts.length) return null;
  const def = c.db.tagDef(a, t); const vs = pts.map(p => p.v); let lo = Math.min(...vs), hi = Math.max(...vs);
  if (def?.hi != null && def.hi < hi * 1.6) hi = Math.max(hi, def.hi); const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad;
  const Y = v => y + h - ((v - lo) / (hi - lo)) * h;
  const d = 'M' + pts.map((p, i) => `${(x + (i / (pts.length - 1)) * w).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(' L');
  const last = vs[vs.length - 1]; const st = m.read(a, t).st;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={w} height={h} rx="3" className="m-mini-bg" />
    {def?.hi != null && def.hi <= hi && <g><line x1={x} y1={Y(def.hi)} x2={x + w} y2={Y(def.hi)} style={{ stroke: BAD, strokeWidth: 1, strokeDasharray: '4 3' }} /><text x={x + w - 4} y={Y(def.hi) - 3} textAnchor="end" style={T(9, 600, BAD)}>limit {nf(def.hi, dec)}</text></g>}
    <path d={d} style={{ fill: 'none', stroke: st === 'good' ? 'var(--brand)' : stFill(st), strokeWidth: 1.6 }} />
    {label && <text x={x} y={y - 6} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>{label}</text>}
    <text x={x + w} y={y - 6} textAnchor="end" style={{ ...T(11, 700, stText(st)), ...NUM }}>{nf(last, dec)} {def?.unit}</text>
    <text x={x} y={y + h + 12} style={T(9, 400, MUT)}>{days} days ago</text><text x={x + w} y={y + h + 12} textAnchor="end" style={T(9, 400, MUT)}>now</text>
  </g>;
}

/* short labels for the asset card value line; other tags fall back to whole words of their name */
const SHORT = { vib: 'Vibration', accel: 'Envelope', brg_temp: 'Bearing temp', current: 'Current', i_unbal: 'Imbalance', load_pct: 'Load',
  oil_moist: 'Oil water', oil_iso: 'Oil ISO code', oil_temp: 'Oil temp', melt_temp: 'Melt temp', misalign: 'Belt offset', belt_damage: 'Belt damage',
  missed: 'Points missed', grease_lvl: 'Grease level', line_p: 'Line pressure', bb_y: 'Y joint', bb_r: 'R joint', bb_b: 'B joint', pd: 'Partial discharge',
  max_rise: 'Hot spot rise', belt_flags: 'Belt flags', h2: 'H₂ (DGA)', wdg_temp: 'Winding temp', chamber_rh: 'Humidity', brake_wear: 'Brake lining',
  filter_dp: 'Filter ΔP', spindle_load: 'Spindle load', lube_p: 'Way lube', pressure: 'Pressure', cw_out: 'Cold water', oil_level: 'Oil level',
  flow: 'Flow', dp: 'Pressure', damper: 'Damper', supply_temp: 'CHW supply', kw_tr: 'kW/TR', tf_out: 'TF outlet', flue_o2: 'Flue O₂', stack_temp: 'Stack',
  tf_flow: 'TF flow', load: 'Load', batt_v: 'Battery', run_h: 'Run hours', pf: 'Power factor', thd: 'THD', cell_dev: 'Cell deviation' };
function shortLabel(t, name) {
  if (SHORT[t]) return SHORT[t];
  const words = (name || t).split(' (')[0].split(' '); let out = '';
  for (const w of words) { if ((out + ' ' + w).trim().length > 16) break; out = (out + ' ' + w).trim(); }
  return out || words[0];
}

/** Card of one asset on the asset map: id, discipline, name, worst live value and health. */
export function AssetCard({ a, x, y, w = 160, h = 72 }) {
  const m = useMimic(); const as = m.c.db.assetById[a]; if (!as) return null;
  const st = m.assetState(a); const hl = m.c.db.health(a).health; const wt = worstTag(m, a); const disc = DISC[as.cls] || '';
  const name = as.name.split(' · ')[0];
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button" key={m.tick}>
    <rect x={x} y={y} width={w} height={h} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : stFill(st), strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <circle cx={x + 11} cy={y + 13} r="4" style={{ fill: st === 'good' ? GOOD : stFill(st) }} />
    <text x={x + 20} y={y + 17} style={T(11.5, 700)}>{a}</text>
    <text x={x + w - 8} y={y + 16} textAnchor="end" style={T(8.5, 700, MUT, { letterSpacing: '.06em' })}>{disc}</text>
    <text x={x + 10} y={y + 31} style={T(9.8, 400, MUT)}>{name.length > 27 ? name.slice(0, 26) + '…' : name}</text>
    {wt && <text x={x + 10} y={y + 47} style={{ ...T(10, 650, stText(wt.r.st)), ...NUM }}>{shortLabel(wt.t, wt.r.def?.name)}: {wt.r.v == null ? '—' : nf(wt.r.v, Math.abs(wt.r.v) >= 100 ? 0 : 1)} {wt.r.unit}</text>}
    <rect x={x + 10} y={y + h - 14} width={w - 52} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} />
    <rect x={x + 10} y={y + h - 14} width={(w - 52) * hl / 100} height={5} rx="2.5" style={{ fill: hl < 50 ? BAD : hl < 70 ? WARN : GOOD }} />
    <text x={x + w - 8} y={y + h - 9} textAnchor="end" style={{ ...T(9.5, 650, hl < 50 ? BAD : hl < 70 ? WARN_T : MUT), ...NUM }}>{hl} %</text>
  </g>;
}

/** Three vertical phase bars R, Y, B with values; the lowest or highest one out of line is red. */
export function PhaseBars({ x, y, w, h, vals, max, unit = 'A', bad }) {
  const bw = (w - 16) / 3; const cols = ['#d64545', '#d6a419', '#2f6fd6'];
  return <g>{vals.map((v, i) => { const bh = h * clamp(v / max, 0, 1); const bx = x + i * (bw + 8);
    return <g key={i}>
      <rect x={bx} y={y} width={bw} height={h} rx="2" style={{ fill: 'var(--m-eq-2)' }} />
      <rect x={bx} y={y + h - bh} width={bw} height={bh} rx="2" style={{ fill: cols[i], opacity: bad === i ? 1 : 0.7 }} />
      {bad === i && <rect x={bx - 1.5} y={y - 1.5} width={bw + 3} height={h + 3} rx="3" style={{ fill: 'none', stroke: BAD, strokeWidth: 1.6 }} />}
      <text x={bx + bw / 2} y={y + h + 12} textAnchor="middle" style={T(9.5, 700, MUT)}>{'RYB'[i]}</text>
      <text x={bx + bw / 2} y={y - 4} textAnchor="middle" style={{ ...T(9.5, 650, bad === i ? BAD : 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
    </g>; })}<text x={x + w} y={y + h + 24} textAnchor="end" style={T(8.5, 400, MUT)}>{unit}</text></g>;
}

/** FFT spectrum: lines, peak labels and the harmonic cursors of 1X. */
export function Spectrum({ x, y, w, h, sp, cursors = 10, col = 'var(--brand)' }) {
  const amax = Math.max(...sp.lines.map(l => l.a)) * 1.18; const X = f => x + (f / sp.fmax) * w; const Y = a => y + h - (a / amax) * h;
  const step = sp.fmax > 800 ? 200 : sp.fmax > 400 ? 100 : 50;
  const labels = sp.marks.filter(mk => mk.l).sort((p, q) => q.a - p.a).slice(0, 9);
  return <g>
    <rect x={x} y={y} width={w} height={h} style={{ fill: 'var(--m-eq-1, transparent)' }} />
    {Array.from({ length: Math.floor(sp.fmax / step) + 1 }).map((_, i) => <g key={i}><line x1={X(i * step)} y1={y} x2={X(i * step)} y2={y + h} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.5, opacity: 0.6 }} />
      <text x={X(i * step)} y={y + h + 13} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{i * step}</text></g>)}
    {Array.from({ length: cursors }).map((_, i) => X((i + 1) * sp.f1) < x + w && <line key={'c' + i} x1={X((i + 1) * sp.f1)} y1={y} x2={X((i + 1) * sp.f1)} y2={y + h} style={{ stroke: WARN, strokeWidth: 0.8, strokeDasharray: '2 3', opacity: 0.8 }} />)}
    {sp.lines.map((l, i) => <line key={i} x1={X(l.f)} y1={y + h} x2={X(l.f)} y2={Y(l.a)} style={{ stroke: col, strokeWidth: 1.4 }} />)}
    {labels.map((mk, i) => <text key={'l' + i} x={X(mk.f) + 3} y={Math.max(y + 10, Y(mk.a) - 3)} style={{ ...T(9, 650, 'var(--m-text)'), ...NUM }}>{mk.l}</text>)}
    <line x1={x} y1={y + h} x2={x + w} y2={y + h} style={{ stroke: 'var(--m-eq-3)' }} />
    <text x={x + w} y={y + h + 26} textAnchor="end" style={T(9, 400, MUT)}>Hz · amber dashes are the harmonics of 1X</text>
    <text x={x} y={y - 6} style={T(9, 400, MUT)}>mm/s RMS · peak {nf(amax / 1.18, 2)}</text>
  </g>;
}

/** Time waveform rebuilt from the peaks of the spectrum (0.25 s). Looseness clips one side (impacting). */
export function Waveform({ x, y, w, h, sp, seed = 0, clip }) {
  const N = 360, dur = 0.25;
  const pts = Array.from({ length: N }, (_, i) => { const t = (i / (N - 1)) * dur; let v = 0;
    sp.marks.forEach((mk, k) => { v += mk.a * Math.SQRT2 * Math.sin(2 * Math.PI * mk.f * t + k * 1.7 + seed * 0.3); });
    return v; });
  const mx = Math.max(...pts.map(Math.abs)) || 1; const vv = clip ? pts.map(v => (v > mx * 0.55 ? mx * 0.55 + (v - mx * 0.55) * 0.25 : v)) : pts;
  const m2 = Math.max(...vv.map(Math.abs)) || 1;
  const d = 'M' + vv.map((v, i) => `${(x + (i / (N - 1)) * w).toFixed(1)} ${(y + h / 2 - (v / m2) * (h / 2 - 4)).toFixed(1)}`).join(' L');
  return <g><rect x={x} y={y} width={w} height={h} rx="3" className="m-mini-bg" /><line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <path d={d} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 1.1 }} />
    <text x={x + 6} y={y + 12} style={T(9, 400, MUT)}>±{nf(m2, 1)} mm/s</text><text x={x + w - 6} y={y + h - 5} textAnchor="end" style={T(9, 400, MUT)}>0.25 s</text></g>;
}
