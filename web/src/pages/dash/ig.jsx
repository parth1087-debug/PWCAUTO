/* Infographic look (demo.look === 'infographic'): colour by KPI group, ring gauges, benchmark scales. */
import React from 'react';
import { Factory, Award, Zap, Wrench } from 'lucide-react';

export const GROUP = {
  cost: { name: 'Productivity and cost', color: '#2f55d4', Icon: Factory },
  quality: { name: 'Quality', color: '#7c3aed', Icon: Award },
  energy: { name: 'Energy', color: '#d97706', Icon: Zap },
  maintenance: { name: 'Reliability', color: '#0d9488', Icon: Wrench },
};
export const BENCH = '#7c3aed';
export const grp = g => GROUP[g] || GROUP.cost;

/** Index against the benchmark: 100 = at benchmark, more = better than benchmark. */
export const benchIdx = (k, v = k.value) => (k.bench == null ? null : (k.better === 'up' ? v / k.bench : k.bench / v) * 100);

/** Ring gauge: share 0..1, with a centre label. */
export function Ring({ v, color, size = 58, w = 7, children }) {
  const r = (size - w) / 2, C = 2 * Math.PI * r, s = Math.max(0, Math.min(1, v));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', display: 'block' }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity=".16" strokeWidth={w} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${C * s} ${C}`} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: size < 60 ? 12 : 14, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color }}>{children}</div>
    </div>
  );
}

/** Scale where right is always better: baseline tick, target tick, benchmark diamond, value as the filled bar. */
export function BenchScale({ k, color, h = 10 }) {
  const g = v => (k.better === 'up' ? v : -v);
  const pts = [k.base, k.value, k.target].concat(k.bench != null ? [k.bench] : []).map(g);
  const lo = Math.min(...pts), hi = Math.max(...pts), pad = (hi - lo) * 0.08 || 1;
  const x = v => ((g(v) - (lo - pad)) / (hi - lo + 2 * pad)) * 100;
  const tick = (v, c, t) => <div title={t} style={{ position: 'absolute', left: `${x(v)}%`, top: -3, bottom: -3, width: 2, marginLeft: -1, background: c, borderRadius: 1 }} />;
  return (
    <div style={{ position: 'relative', height: h, borderRadius: h / 2, background: `color-mix(in srgb, ${color} 14%, var(--bg-3))`, margin: '10px 4px 6px' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${x(k.value)}%`, borderRadius: h / 2, background: `linear-gradient(90deg, color-mix(in srgb, ${color} 45%, transparent), ${color})` }} />
      {tick(k.base, 'var(--muted)', 'Baseline')}
      {tick(k.target, 'var(--good)', 'Target')}
      {k.bench != null && <div title="Benchmark" style={{ position: 'absolute', left: `${x(k.bench)}%`, top: '50%', width: 11, height: 11, margin: '-5.5px 0 0 -5.5px', background: BENCH, transform: 'rotate(45deg)', border: '2px solid var(--bg)', borderRadius: 2 }} />}
    </div>
  );
}
