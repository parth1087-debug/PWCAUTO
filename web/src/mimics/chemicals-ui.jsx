/* Small SVG pieces shared by the specialty chemicals screens (golden batch, batch comparison, reactor section). */
import React from 'react';

export const BRAND = 'var(--brand)', BAD = 'var(--bad)', WARN = '#e8a317', WARN_T = '#b7791f', GOOD = 'var(--good)', MUT = 'var(--m-muted)', TXT = 'var(--m-text)';
export const T = (size, weight = 400, fill = TXT, extra) => ({ fontSize: size, fontWeight: weight, fill, ...extra });
export const NUM = { fontVariantNumeric: 'tabular-nums' };
export const nf = (v, d = 1) => (v == null || Number.isNaN(v) ? '—' : v.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }));
export const stCol = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : TXT);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };

/** Word wrap to lines of about n characters. */
export function wrap(s, n) {
  const out = []; let line = '';
  String(s).split(' ').forEach(w => { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
  if (line) out.push(line); return out;
}
/** Wrapped text block. Returns the lines as <text> elements; height = lines × lh. */
export function Para({ x, y, text, n = 60, lh = 13.5, size = 10.5, weight = 400, fill = TXT, max }) {
  let lines = wrap(text, n); if (max && lines.length > max) { lines = lines.slice(0, max); lines[max - 1] = lines[max - 1].replace(/.{2}$/, '…'); }
  return <g>{lines.map((l, i) => <text key={i} x={x} y={y + i * lh} style={T(size, weight, fill)}>{l}</text>)}</g>;
}
/** Panel frame with a small upper-case heading. */
export function Panel({ x, y, w, h, title, sub, children }) {
  return <g>
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
    {title && <text x={x + 12} y={y + 18} className="m-zone-l">{title}</text>}
    {sub && <text x={x + w - 12} y={y + 18} textAnchor="end" style={T(10, 400, MUT)}>{sub}</text>}
    {children}
  </g>;
}
/** SVG button. */
export function Btn({ x, y, w = 120, h = 26, label, pri, onClick }) {
  return <g role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); onClick && onClick(); }} onKeyDown={e => (e.key === 'Enter' && onClick ? onClick() : null)}>
    <rect x={x} y={y} width={w} height={h} rx="5" style={{ fill: pri ? BRAND : 'var(--bg)', stroke: pri ? BRAND : 'var(--m-eq-3)', strokeWidth: 1.2 }} />
    <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" style={T(11, 600, pri ? 'var(--bg)' : TXT)}>{label}</text>
  </g>;
}
/** Status chip. kind: bad | warn | good | brand | muted */
export function Chip({ x, y, label, kind = 'muted', w, anchor = 'start' }) {
  const col = kind === 'bad' ? BAD : kind === 'warn' ? WARN_T : kind === 'good' ? GOOD : kind === 'brand' ? BRAND : MUT;
  const ww = w || label.length * 5.7 + 14; const x0 = anchor === 'end' ? x - ww : x;
  return <g><rect x={x0} y={y} width={ww} height={17} rx="8.5" style={{ fill: 'var(--bg)', stroke: col, strokeWidth: 1.2 }} />
    <text x={x0 + ww / 2} y={y + 12} textAnchor="middle" style={T(9.5, 650, col)}>{label}</text></g>;
}
/** Stat tile: label, big number with unit, one line of context. */
export function Tile({ x, y, w = 190, h = 62, label, value, unit, sub, st = 'good', onClick }) {
  const col = stCol(st);
  return <g onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
    <rect x={x} y={y} width={w} height={h} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <text x={x + 10} y={y + 15} style={T(10, 400, MUT)}>{label}</text>
    <text x={x + 10} y={y + 39} style={{ ...T(21, 700, col), ...NUM }}>{value}<tspan style={T(11, 400, MUT)}> {unit}</tspan></text>
    {sub && <text x={x + 10} y={y + 54} style={T(9.8, 400, MUT)}>{sub}</text>}
  </g>;
}
