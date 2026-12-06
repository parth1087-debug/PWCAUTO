/* Small SVG pieces shared by the conductors and cables screens (process views, extrusion give-away, CCV line, surface inspection, camera wall). */
import React from 'react';
import { useMimic } from './kit.jsx';
import { fmtNum } from '../lib/data.js';
import { hash } from '../shared/engine.js';

export const BRAND = 'var(--brand)', BAD = 'var(--bad)', WARN = '#e8a317', WARN_T = '#b7791f', GOOD = '#2f9e5b', MUT = 'var(--m-muted)', TXT = 'var(--m-text)', LINE = 'var(--m-eq-3)';
export const MONO = { fontFamily: 'var(--mono)' };
export const NUM = { fontVariantNumeric: 'tabular-nums' };
export const T = (size, weight = 400, fill = TXT, extra) => ({ fontSize: size, fontWeight: weight, fill, ...extra });
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const nf = (v, d = 1) => (v == null || Number.isNaN(v) ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }));
export const stCol = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : TXT);
export const stEdge = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : LINE);
/** Deterministic 0…1 from a key. */
export const R = key => (hash('cb|' + key) % 10000) / 10000;
export const stamp = ms => new Date(ms).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }).replace(',', '') + ' IST';
export const clock = ms => new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false });

export function wrap(s, n) {
  const out = []; let line = '';
  String(s).split(' ').forEach(w => { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
  if (line) out.push(line); return out;
}
/** Wrapped text block. */
export function Para({ x, y, text, n = 60, lh = 14, size = 11, weight = 400, fill = TXT, max }) {
  let lines = wrap(text, n); if (max && lines.length > max) { lines = lines.slice(0, max); lines[max - 1] = lines[max - 1].replace(/.{1,2}$/, '…'); }
  return <g>{lines.map((l, i) => <text key={i} x={x} y={y + i * lh} style={T(size, weight, fill)}>{l}</text>)}</g>;
}
/** Panel frame with a small upper-case heading. */
export function Panel({ x, y, w, h, title, sub, children }) {
  return <g>
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: LINE, strokeWidth: 1 }} />
    {title && <text x={x + 12} y={y + 19} className="m-zone-l">{title}</text>}
    {sub && <text x={x + w - 12} y={y + 19} textAnchor="end" style={T(10, 400, MUT)}>{sub}</text>}
    {children}
  </g>;
}
/** SVG button. */
export function Btn({ x, y, w = 120, h = 26, label, pri, on, onClick }) {
  const act = pri || on;
  return <g role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); onClick && onClick(); }} onKeyDown={e => (e.key === 'Enter' && onClick ? onClick() : null)}>
    <rect x={x} y={y} width={w} height={h} rx="5" style={{ fill: act ? BRAND : 'var(--bg)', stroke: act ? BRAND : LINE, strokeWidth: 1.2 }} />
    <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" style={T(11, 600, act ? '#fff' : TXT)}>{label}</text>
  </g>;
}
/** Status chip. kind: bad | warn | good | brand | muted */
export function Chip({ x, y, label, kind = 'muted', w, anchor = 'start', fill }) {
  const col = kind === 'bad' ? BAD : kind === 'warn' ? WARN_T : kind === 'good' ? GOOD : kind === 'brand' ? BRAND : MUT;
  const ww = w || label.length * 5.8 + 14; const x0 = anchor === 'end' ? x - ww : anchor === 'middle' ? x - ww / 2 : x;
  return <g><rect x={x0} y={y} width={ww} height={17} rx="8.5" style={{ fill: fill ? col : 'var(--bg)', stroke: col, strokeWidth: 1.2 }} />
    <text x={x0 + ww / 2} y={y + 12} textAnchor="middle" style={T(9.5, 650, fill ? '#fff' : col)}>{label}</text></g>;
}
/** Stat tile: label, big number with unit, one line of context. Plain values (not a tag). */
export function Tile({ x, y, w = 190, h = 62, label, value, unit, sub, st = 'good', onClick }) {
  return <g onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }} role={onClick ? 'button' : undefined}>
    <rect x={x} y={y} width={w} height={h} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stEdge(st), strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <text x={x + 10} y={y + 16} style={T(10, 400, MUT)}>{label}</text>
    <text x={x + 10} y={y + 40} style={{ ...T(21, 700, stCol(st)), ...NUM }}>{value}<tspan style={T(11, 400, MUT)}> {unit}</tspan></text>
    {sub && <text x={x + 10} y={y + 55} style={T(9.8, 400, MUT)}>{sub}</text>}
  </g>;
}
/** Stat tile bound to a live tag. */
export function LiveTile({ a, t, x, y, w = 190, h = 62, label, sub, dec }) {
  const m = useMimic(); const r = m.read(a, t);
  return <g key={m.tick}><Tile x={x} y={y} w={w} h={h} label={label || r.def?.name} value={r.v == null ? '—' : dec != null ? r.v.toFixed(dec) : r.unit === 'count' ? Math.round(r.v).toLocaleString('en-IN') : fmtNum(r.v)} unit={r.unit} sub={sub} st={r.st} onClick={() => m.select(a)} /></g>;
}
/** Compact live number, coloured by state, opens the asset. */
export function TVal({ a, t, x, y, anchor = 'end', dec, size = 11.5, unit }) {
  const m = useMimic(); const r = m.read(a, t);
  return <text x={x} y={y} textAnchor={anchor} key={m.tick} onClick={e => { e.stopPropagation(); m.select(a); }} style={{ ...T(size, 650, stCol(r.st)), cursor: 'pointer', ...NUM }}>
    {r.v == null ? '—' : dec != null ? r.v.toFixed(dec) : fmtNum(r.v)}{unit && <tspan style={T(size - 2, 400, MUT)}> {r.unit}</tspan>}</text>;
}
/** Horizontal bar with a value text. f 0…1. */
export function HBar({ x, y, w, h = 8, f, col = 'var(--m-edge)', track = true }) {
  return <g>{track && <rect x={x} y={y} width={w} height={h} rx={h / 2} style={{ fill: 'var(--m-eq-2)' }} />}<rect x={x} y={y} width={Math.max(0, w * clamp(f, 0, 1))} height={h} rx={h / 2} style={{ fill: col }} /></g>;
}
/** The open alert of an asset as a card: title, cause and action. */
export function EventCard({ c, a, x, y, w, h, n = 62, onOpen, ev: evId }) {
  const m = useMimic();
  const ev = (c.demo.events || []).find(e => (evId ? e.id === evId : e.asset === a) && e.title);
  const st = m.assetState(a);
  if (!ev || st === 'good') return <Panel x={x} y={y} w={w} h={h} title="Open alert"><text x={x + 12} y={y + 44} style={T(11.5, 400, MUT)}>No open alert on {a}. All values are inside their limits.</text></Panel>;
  const tl = wrap(ev.title, n), rl = wrap(ev.diagnosis.reco, n + 6);
  const maxR = Math.max(2, Math.floor((h - 66 - tl.length * 15) / 13.5));
  return <g onClick={() => (onOpen ? onOpen() : m.select(a))} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bad-soft)', stroke: BAD, strokeWidth: 1.4 }} />
    <text x={x + 12} y={y + 19} style={T(10.5, 700, BAD, { letterSpacing: '.07em', textTransform: 'uppercase' })}>{w < 420 ? `Open alert · ${Math.round(ev.diagnosis.confidence * 100)} % confidence` : `Open alert · ${ev.agent} · ${Math.round(ev.diagnosis.confidence * 100)} % confidence`}</text>
    {tl.map((l, i) => <text key={i} x={x + 12} y={y + 40 + i * 15} style={T(12, 650)}>{l}</text>)}
    <text x={x + 12} y={y + 46 + tl.length * 15} style={T(10, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Recommendation</text>
    <Para x={x + 12} y={y + 62 + tl.length * 15} text={ev.diagnosis.reco} n={n + 6} lh={13.5} size={10.8} max={Math.min(maxR, rl.length)} />
  </g>;
}

/* ---------- small equipment shapes used on more than one screen ---------- */
export const Camera = ({ x, y }) => <g><rect x={x} y={y} width={18} height={11} rx="2" style={{ fill: 'var(--m-text)' }} /><path d={`M${x + 18} ${y + 3} l7 -3 v11 l-7 -3 z`} style={{ fill: 'var(--m-text)' }} /><circle cx={x + 4} cy={y + 3.5} r="1.6" fill="#e5484d" /></g>;
export const Roll = ({ x, y, r, dur = 1.6 }) => <g><circle cx={x} cy={y} r={r} className="m-body" /><circle cx={x} cy={y} r={r} className="m-edge" /><g className="m-spin" style={{ transformOrigin: `${x}px ${y}px`, animationDuration: `${dur}s` }}><line x1={x} y1={y} x2={x} y2={y - r + 1.5} className="m-edge" /></g></g>;

/** Cable or conductor drum seen from the side. */
export function DrumSide({ cx, cy, r = 34, fill = 0.6, on = true }) {
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <circle cx={cx} cy={cy} r={r} fill="url(#m-metal)" /><circle cx={cx} cy={cy} r={r} className="m-edge" />
    <circle cx={cx} cy={cy} r={r * (0.34 + 0.5 * fill)} style={{ fill: 'var(--m-eq-2)' }} /><circle cx={cx} cy={cy} r={r * (0.34 + 0.5 * fill)} className="m-edge" style={{ opacity: 0.6 }} />
    <circle cx={cx} cy={cy} r={r * 0.3} className="m-body" /><circle cx={cx} cy={cy} r={r * 0.3} className="m-edge" />
    <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '5s' }}>{[0, 90].map(a => <line key={a} x1={cx - r + 3} y1={cy} x2={cx + r - 3} y2={cy} transform={`rotate(${a} ${cx} ${cy})`} className="m-edge" style={{ opacity: 0.45 }} />)}</g>
    <circle cx={cx} cy={cy} r="3.5" className="m-body" /><circle cx={cx} cy={cy} r="3.5" className="m-edge" />
    <path d={`M${cx - r * 0.7} ${cy + r + 8} L${cx - r * 0.35} ${cy + r - 2} H${cx + r * 0.35} L${cx + r * 0.7} ${cy + r + 8}`} className="m-edge" />
  </g>;
}

