/* Helpers for the KPI board against benchmark. Neutral look: one brand colour, grey for reference, green only for "at benchmark". */
import React from 'react';

/** Index against the benchmark: 100 = at benchmark, more = better than benchmark. */
export const benchIdx = (k, v = k.value) => (k.bench == null ? null : (k.better === 'up' ? v / k.bench : k.bench / v) * 100);
export const short = n => n.replace(/\s*\(.*\)/, '');

/** Scale where right is always better: value as the bar, ticks for baseline and target, a ring marker for the benchmark. */
export function BenchScale({ k, h = 6 }) {
  const g = v => (k.better === 'up' ? v : -v);
  const pts = [k.base, k.value, k.target].concat(k.bench != null ? [k.bench] : []).map(g);
  const lo = Math.min(...pts), hi = Math.max(...pts), pad = (hi - lo) * 0.08 || 1;
  const x = v => ((g(v) - (lo - pad)) / (hi - lo + 2 * pad)) * 100;
  const tick = (v, c, t) => <div title={t} style={{ position: 'absolute', left: `${x(v)}%`, top: -4, bottom: -4, width: 2, marginLeft: -1, background: c, borderRadius: 1 }} />;
  return (
    <div style={{ position: 'relative', height: h, borderRadius: h / 2, background: 'var(--bg-3)', margin: '12px 5px 8px' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${x(k.value)}%`, borderRadius: h / 2, background: 'var(--brand)' }} />
      {tick(k.base, 'var(--muted)', 'Baseline')}
      {tick(k.target, 'var(--good)', 'Target')}
      {k.bench != null && <div title="Benchmark" style={{ position: 'absolute', left: `${x(k.bench)}%`, top: '50%', width: 10, height: 10, margin: '-5px 0 0 -5px', background: 'var(--bg)', border: '2px solid var(--text)', borderRadius: 5 }} />}
    </div>
  );
}
