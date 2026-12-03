/* KPI board, infographic look: each KPI against its baseline, target and benchmark. No ₹ value tracking.
   Who: promoters and the plant head. Questions: where do we stand against the benchmark, what moved, which KPI needs work. */
import React, { useRef } from 'react';
import { Trophy, Target, TrendingUp, Flag } from 'lucide-react';
import { useApp } from '../../App.jsx';
import { Card } from '../../components/ui.jsx';
import { fmtNum } from '../../lib/data.js';
import { kpiStats, rolling, statusTone } from '../../shared/analytics/dash-ov.js';
import { KpiTrend, StatusTag, MiniSpark, Legend } from './dash-ov-ui.jsx';
import { kpiSpark } from './common.jsx';
import { grp, GROUP, BENCH, benchIdx, Ring, BenchScale } from './ig.jsx';

const Stat = ({ Icon, color, value, of, label }) => (
  <div className="ig-stat" style={{ '--ac': color }}>
    <span className="ig-ic"><Icon size={20} /></span>
    <div style={{ minWidth: 0 }}><div className="ig-sv">{value}{of != null && <small> / {of}</small>}</div><div className="ig-sl ellipsis">{label}</div></div>
  </div>
);

export default function KpisIg({ c, R, sel }) {
  const { nav } = useApp();
  const drill = useRef(null);
  const all = kpiStats(c.db, R).map(s => ({ ...s, bench: c.demo.kpis.find(k => k.id === s.id)?.bench }));
  const withB = all.filter(x => x.bench != null).map(x => ({ ...x, idx: benchIdx(x), idx0: benchIdx(x, x.base) }));
  const atB = withB.filter(x => x.idx >= 99.5).length;
  const onTrack = all.filter(x => x.status === 'On track' || x.status === 'On target').length;
  const improved = all.filter(x => x.improvePct > 0).length;
  const far = [...withB].sort((a, b) => a.idx - b.idx);
  const k = withB.find(x => x.id === sel) || all.find(x => x.id === sel) || far[0] || all[0];
  const G = grp(k.group);
  const series = rolling(c.db.kpiDaily(k.id), 7);
  const select = id => { nav(`artefactory/${c.demo.id}-kpis/${id}`); setTimeout(() => drill.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  const lo = Math.min(60, ...far.map(x => Math.min(x.idx, x.idx0))) - 4, hi = Math.max(104, ...far.map(x => x.idx)) + 2;
  const px = v => ((v - lo) / (hi - lo)) * 100;

  return <>
    <div className="ig-stats">
      <Stat Icon={Trophy} color={BENCH} value={atB} of={withB.length} label="KPIs at benchmark" />
      <Stat Icon={Target} color="#008542" value={onTrack} of={all.length} label="On track to target" />
      <Stat Icon={TrendingUp} color="#2f55d4" value={improved} of={all.length} label="Better than baseline" />
      <Stat Icon={Flag} color="#d97706" value={far[0] ? `${fmtNum(100 - far[0].idx, 0)} %` : '—'} label={far[0] ? `Largest gap · ${far[0].name.replace(/\s*\(.*\)/, '')}` : 'Largest gap'} />
    </div>

    <div className="ig-grid">
      {all.map(x => { const g = grp(x.group); const idx = benchIdx(x);
        return <button key={x.id} className={`ig-kpi ${x.id === k.id ? 'on' : ''}`} style={{ '--ac': g.color }} onClick={() => select(x.id)} title={`${x.name} · owner ${x.owner}`}>
          <div className="row" style={{ gap: 8 }}><span className="ig-ic sm"><g.Icon size={15} /></span><span className="ig-kn">{x.name.replace(/\s*\(.*\)/, '')}</span></div>
          <div className="row" style={{ gap: 10, marginTop: 8, alignItems: 'center' }}>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="ig-kv">{fmtNum(x.value, x.dec)}<small>{x.unit}</small></div>
              <div className="row" style={{ gap: 6, marginTop: 2, fontSize: 11.5 }}><span className={x.improvePct >= 0 ? 'up-good' : 'up-bad'}>{x.better === 'up' ? (x.improvePct >= 0 ? '▲' : '▼') : (x.improvePct >= 0 ? '▼' : '▲')} {Math.abs(x.improvePct)} %</span><StatusTag s={x.status} /></div>
            </div>
            {idx != null && <Ring v={idx / 100} color={idx >= 99.5 ? '#008542' : g.color}>{fmtNum(Math.min(idx, 999), 0)}</Ring>}
          </div>
          <BenchScale k={x} color={g.color} />
          <div className="ig-3"><span><i>Baseline</i>{fmtNum(x.base, x.dec)}</span><span><i style={{ color: 'var(--good)' }}>Target</i>{fmtNum(x.target, x.dec)}</span><span><i style={{ color: BENCH }}>Benchmark</i>{x.bench != null ? fmtNum(x.bench, x.dec) : '—'}</span></div>
          <MiniSpark data={kpiSpark(c.db, x.id, R)} color={g.color} height={22} />
        </button>; })}
    </div>
    <Legend items={[...Object.values(GROUP).map(g => [g.name, g.color]), ['Baseline', 'var(--muted)', true], ['Target', 'var(--good)', true], ['Benchmark ◆', BENCH], ['Ring = index against benchmark (100 = benchmark)', 'transparent']]} />

    <div className="grid g21 mt" ref={drill} style={{ scrollMarginTop: 80 }}>
      <Card title={<span className="row" style={{ gap: 8, flexWrap: 'wrap' }}><span className="ig-ic sm" style={{ '--ac': G.color }}><G.Icon size={15} /></span>{k.name.replace(/\s*\(.*\)/, '')} <StatusTag s={k.status} /></span>}
        ask={{ kind: 'card', title: k.name, summary: [`${k.name} averaged ${fmtNum(k.value, k.dec)} ${k.unit} over ${R.label}; baseline ${k.base}, target ${k.target}, benchmark ${k.bench ?? 'not set'}, status ${k.status}.`] }}
        csv={{ name: k.id, rows: () => series.map(x => ({ date: new Date(x.t).toISOString().slice(0, 10), value: x.v, mean_7d: x.avg })) }}>
        <div className="ig-4" style={{ '--ac': G.color }}>
          <div><i>Baseline</i><b>{fmtNum(k.base, k.dec)}</b></div>
          <div className="now"><i>Now · {R.label}</i><b>{fmtNum(k.value, k.dec)} <small>{k.unit}</small></b></div>
          <div><i style={{ color: 'var(--good)' }}>Target</i><b>{fmtNum(k.target, k.dec)}</b></div>
          <div><i style={{ color: BENCH }}>Benchmark</i><b>{k.bench != null ? fmtNum(k.bench, k.dec) : '—'}</b></div>
        </div>
        <KpiTrend data={series} k={k} bench={k.bench} color={G.color} goLive={c.db.goLive} baseFrom={c.db.baselineFrom} baseTo={c.db.baselineTo} from={R.from} to={R.to} height={240} />
      </Card>
      <Card title="Index against benchmark" sub="100 = benchmark · grey dot = baseline">
        {far.map(x => { const g = grp(x.group); const ok = x.idx >= 99.5;
          return <button key={x.id} onClick={() => select(x.id)} className="ig-row" style={{ fontWeight: x.id === k.id ? 650 : 400 }}>
            <span className="ellipsis" style={{ width: '38%', flex: 'none' }}>{x.name.replace(/\s*\(.*\)/, '')}</span>
            <span className="grow" style={{ position: 'relative', height: 12 }}>
              <span style={{ position: 'absolute', left: 0, right: 0, top: 3, height: 6, borderRadius: 3, background: 'var(--bg-3)' }} />
              <span style={{ position: 'absolute', left: 0, top: 1, height: 10, width: `${px(x.idx)}%`, borderRadius: 5, background: ok ? '#008542' : g.color }} />
              <span style={{ position: 'absolute', left: `${px(x.idx0)}%`, top: 2, width: 8, height: 8, marginLeft: -4, borderRadius: 4, background: 'var(--bg)', border: '2px solid var(--muted)' }} />
              <span style={{ position: 'absolute', left: `${px(100)}%`, top: -3, bottom: -3, borderLeft: `2px dashed ${BENCH}` }} />
            </span>
            <b className="num" style={{ width: 34, textAlign: 'right', color: ok ? '#008542' : g.color }}>{fmtNum(x.idx, 0)}</b>
          </button>; })}
      </Card>
    </div>

    <Card title="Scorecard" flush className="mt"
      csv={{ name: 'kpis', rows: () => all.map(x => ({ kpi: x.name, unit: x.unit, owner: x.owner, baseline: x.base, value: x.value, target: x.target, benchmark: x.bench, index_vs_benchmark: x.bench != null ? Math.round(benchIdx(x)) : '', status: x.status })) }}>
      <div className="scroll-x"><table className="t"><thead><tr><th>KPI</th><th className="r">Baseline</th><th className="r">Now</th><th className="r">Target</th><th className="r">Benchmark</th><th className="r">Index</th><th>Status</th><th>Owner</th></tr></thead>
        <tbody>{all.map(x => { const g = grp(x.group); const idx = benchIdx(x);
          return <tr key={x.id} className={`click ${x.id === k.id ? 'on' : ''}`} onClick={() => select(x.id)}>
            <td className="b"><span className="dotc" style={{ background: g.color, marginRight: 8 }} />{x.name.replace(/\s*\(.*\)/, '')} <span className="muted" style={{ fontWeight: 400 }}>{x.unit}</span></td>
            <td className="r num muted">{fmtNum(x.base, x.dec)}</td><td className="r num b" style={{ color: `var(--${statusTone(x.status)})` }}>{fmtNum(x.value, x.dec)}</td><td className="r num">{fmtNum(x.target, x.dec)}</td>
            <td className="r num" style={{ color: BENCH, fontWeight: 600 }}>{x.bench != null ? fmtNum(x.bench, x.dec) : '—'}</td>
            <td className="r num b">{idx != null ? fmtNum(idx, 0) : '—'}</td>
            <td><StatusTag s={x.status} /></td><td className="muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>{x.owner}</td></tr>; })}</tbody></table></div>
    </Card>
    {c.demo.benchNote && <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>{c.demo.benchNote}</div>}
  </>;
}
