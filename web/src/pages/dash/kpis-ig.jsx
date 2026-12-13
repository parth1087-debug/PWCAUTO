/* KPI board against benchmark: each KPI with its baseline, target and benchmark. No ₹ value tracking.
   Who: promoters and the plant head. Questions: where do we stand against the benchmark, how far to target, what moved. */
import React, { useEffect, useRef, useState } from 'react';
import { DetailDrawer, DrawerStyle, useDrawer, stepper } from '../../components/DetailDrawer.jsx';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, Cell, LabelList } from 'recharts';
import { useApp } from '../../App.jsx';
import { Card } from '../../components/ui.jsx';
import { usePalette } from '../../components/charts.jsx';
import { fmtNum } from '../../lib/data.js';
import { kpiStats, rolling, statusTone, STATUS_ORDER } from '../../shared/analytics/dash-ov.js';
import { KpiTrend, StatusTag, MiniSpark, Legend } from './dash-ov-ui.jsx';
import { kpiSpark } from './common.jsx';
import { benchIdx, short, BenchScale } from './ig.jsx';

const YTick = ({ x, y, payload }) => <text x={x} y={y} dy={4} textAnchor="end" fontSize={11.5} fill="currentColor" opacity={0.75}>{payload.value.length > 22 ? payload.value.slice(0, 21) + '…' : payload.value}</text>;
const Tip = ({ active, payload, rows }) => active && payload?.length ? <div className="tt"><div style={{ fontWeight: 600, marginBottom: 2 }}>{payload[0].payload.name}</div>{rows(payload[0].payload).map(([l, v]) => <div key={l}>{l}: <b className="num">{v}</b></div>)}</div> : null;

export default function KpisIg({ c, R, sel }) {
  const { nav } = useApp();
  const p = usePalette();
  const drill = useRef(null);
  const all = kpiStats(c.db, R).map(s => ({ ...s, bench: c.demo.kpis.find(k => k.id === s.id)?.bench })).map(x => ({ ...x, name: short(x.name), idx: benchIdx(x), idx0: benchIdx(x, x.base), pct: Math.round(Math.max(0, Math.min(1.2, x.prog)) * 100) }));
  const withB = all.filter(x => x.bench != null);
  const atB = withB.filter(x => x.idx >= 99.5).length;
  const onTrack = all.filter(x => x.status === 'On track' || x.status === 'On target').length;
  const improved = all.filter(x => x.improvePct > 0).length;
  const far = [...withB].sort((a, b) => a.idx - b.idx);
  const dr = useDrawer(c.demo);
  const [open, setOpen] = useState(dr ? sel || null : null);
  useEffect(() => { if (dr && sel) setOpen(sel); }, [dr, sel]);
  const k = (!dr && all.find(x => x.id === sel)) || far[0] || all[0];
  const ko = dr ? all.find(x => x.id === open) : null;
  const on = id => (dr ? id === open : id === k.id);
  const select = id => { if (dr) { setOpen(id); return; } nav(`artefactory/${c.demo.id}-kpis/${id}`); setTimeout(() => drill.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  const avgIdx = withB.reduce((n, x) => n + Math.min(x.idx, 110), 0) / (withB.length || 1);
  const radar = withB.map(x => ({ name: x.name.length > 15 ? x.name.slice(0, 14) + '…' : x.name, now: Math.min(110, Math.round(x.idx)), base: Math.min(110, Math.round(x.idx0)), bench: 100 }));
  const byProg = [...all].sort((a, b) => b.pct - a.pct);
  const counts = STATUS_ORDER.map(s => [s, all.filter(x => x.status === s).length]);
  const axisW = 150;

  const drillCard = (k, inDrawer) => {
    const series = rolling(c.db.kpiDaily(k.id), 7);
    return (
      <Card title={inDrawer ? `Trend · ${R.label}` : <span className="row" style={{ gap: 8, flexWrap: 'wrap' }}>{k.name} <StatusTag s={k.status} /></span>} sub={`Daily and 7-day mean · owner ${k.owner}`}
        ask={{ kind: 'card', title: k.name, summary: [`${k.name} averaged ${fmtNum(k.value, k.dec)} ${k.unit} over ${R.label}; baseline ${k.base}, target ${k.target}, benchmark ${k.bench ?? 'not set'}, status ${k.status}.`] }}
        csv={{ name: k.id, rows: () => series.map(x => ({ date: new Date(x.t).toISOString().slice(0, 10), value: x.v, mean_7d: x.avg })) }}>
        <div className="kb-4">
          <div><i>Baseline</i><b>{fmtNum(k.base, k.dec)}</b></div>
          <div><i>Now · {R.label}</i><b style={{ color: 'var(--brand)' }}>{fmtNum(k.value, k.dec)} <small>{k.unit}</small></b></div>
          <div><i>Target</i><b>{fmtNum(k.target, k.dec)}</b></div>
          <div><i>Benchmark</i><b>{k.bench != null ? fmtNum(k.bench, k.dec) : '—'}</b></div>
        </div>
        <KpiTrend data={series} k={k} bench={k.bench} goLive={c.db.goLive} baseFrom={c.db.baselineFrom} baseTo={c.db.baselineTo} from={R.from} to={R.to} height={250} />
      </Card>
    );
  };

  return <>
    {dr && <DrawerStyle />}
    <div className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
      <div className="kpi"><div className="l">At benchmark</div><div className="v">{atB}<small>of {withB.length} KPIs</small></div></div>
      <div className="kpi"><div className="l">Average index</div><div className="v">{fmtNum(avgIdx, 0)}<small>benchmark = 100</small></div></div>
      <div className="kpi"><div className="l">On track to target</div><div className="v">{onTrack}<small>of {all.length}</small></div>
        <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2, marginTop: 8 }}>{counts.filter(([, n]) => n).map(([s, n]) => <div key={s} title={`${s}: ${n}`} style={{ flex: n, background: `var(--${statusTone(s)})` }} />)}</div></div>
      <div className="kpi"><div className="l">Better than baseline</div><div className="v">{improved}<small>of {all.length}</small></div></div>
      <div className="kpi"><div className="l">Largest gap</div><div className="v">{far[0] ? fmtNum(100 - far[0].idx, 0) : '—'}<small>%</small></div><div className="f"><span className="ellipsis">{far[0]?.name}</span></div></div>
    </div>

    <div className="grid g3">
      <Card title="Index against benchmark" sub="100 = benchmark">
        <ResponsiveContainer width="100%" height={Math.max(260, far.length * 27)}>
          <BarChart data={far} layout="vertical" margin={{ top: 4, right: 34, left: 0, bottom: 0 }} barCategoryGap={7}>
            <CartesianGrid stroke={p.grid} horizontal={false} />
            <XAxis type="number" domain={[0, dm => Math.max(110, Math.ceil(dm / 10) * 10)]} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11} />
            <YAxis type="category" dataKey="name" width={axisW} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11.5} interval={0} tick={<YTick />} />
            <Tooltip cursor={{ fill: p.grid }} content={<Tip rows={d => [['Index', fmtNum(d.idx, 0)], ['Now', `${fmtNum(d.value, d.dec)} ${d.unit}`], ['Benchmark', fmtNum(d.bench, d.dec)]]} />} />
            <ReferenceLine x={100} stroke={p.axis} strokeDasharray="4 3" />
            <Bar dataKey="idx" radius={[0, 3, 3, 0]} isAnimationActive={false} onClick={d => select(d.id)} cursor="pointer">
              {far.map(x => <Cell key={x.id} fill={x.idx >= 99.5 ? p.good : p.c1} />)}
              <LabelList dataKey="idx" position="right" formatter={v => fmtNum(v, 0)} fontSize={11} fill={p.axis} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card title="Profile" sub="Index by KPI · now, baseline, benchmark">
        <ResponsiveContainer width="100%" height={Math.max(260, far.length * 27)}>
          <RadarChart data={radar} outerRadius="62%">
            <PolarGrid stroke={p.grid} />
            <PolarAngleAxis dataKey="name" tick={{ fontSize: 10.5, fill: p.axis }} />
            <PolarRadiusAxis domain={[40, 110]} tick={false} axisLine={false} />
            <Radar dataKey="bench" stroke={p.axis} strokeDasharray="4 3" fill="none" isAnimationActive={false} />
            <Radar dataKey="base" stroke={p.axis} strokeOpacity={0.6} fill={p.axis} fillOpacity={0.08} isAnimationActive={false} />
            <Radar dataKey="now" stroke={p.c1} strokeWidth={2} fill={p.c1} fillOpacity={0.18} isAnimationActive={false} />
          </RadarChart>
        </ResponsiveContainer>
        <Legend items={[['Now', p.c1], ['Baseline', p.axis], ['Benchmark', p.axis, true]]} />
      </Card>
      <Card title="Progress to target" sub="Baseline = 0 % · target = 100 %">
        <ResponsiveContainer width="100%" height={Math.max(260, far.length * 27)}>
          <BarChart data={byProg} layout="vertical" margin={{ top: 4, right: 40, left: 0, bottom: 0 }} barCategoryGap={7}>
            <CartesianGrid stroke={p.grid} horizontal={false} />
            <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11} />
            <YAxis type="category" dataKey="name" width={axisW} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11.5} interval={0} tick={<YTick />} />
            <Tooltip cursor={{ fill: p.grid }} content={<Tip rows={d => [['Progress', `${d.pct} %`], ['Baseline', fmtNum(d.base, d.dec)], ['Now', `${fmtNum(d.value, d.dec)} ${d.unit}`], ['Target', fmtNum(d.target, d.dec)]]} />} />
            <Bar dataKey="pct" radius={[0, 3, 3, 0]} isAnimationActive={false} onClick={d => select(d.id)} cursor="pointer">
              {byProg.map(x => <Cell key={x.id} fill={x.status === 'At risk' ? p.warn : x.status === 'Off track' ? p.bad : x.status === 'On target' ? p.good : p.c1} />)}
              <LabelList dataKey="pct" position="right" formatter={v => `${v} %`} fontSize={11} fill={p.axis} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>

    <div className="kb-grid mt">
      {all.map(x => <button key={x.id} className={`kb ${on(x.id) ? 'on' : ''}`} onClick={() => select(x.id)} title={`${x.name} · owner ${x.owner}`}>
        <div className="row" style={{ gap: 8 }}><span className="kb-n grow">{x.name}</span><StatusTag s={x.status} /></div>
        <div className="row" style={{ alignItems: 'baseline', gap: 8 }}><div className="kb-v grow">{fmtNum(x.value, x.dec)}<small>{x.unit}</small></div>
          <span className={x.improvePct >= 0 ? 'up-good' : 'up-bad'} style={{ fontSize: 12 }}>{x.better === 'up' ? (x.improvePct >= 0 ? '▲' : '▼') : (x.improvePct >= 0 ? '▼' : '▲')} {Math.abs(x.improvePct)} %</span></div>
        <BenchScale k={x} />
        <div className="kb-3"><span><i>Baseline</i>{fmtNum(x.base, x.dec)}</span><span><i>Target</i>{fmtNum(x.target, x.dec)}</span><span><i>Benchmark</i>{x.bench != null ? fmtNum(x.bench, x.dec) : '—'}</span></div>
        <MiniSpark data={kpiSpark(c.db, x.id, R)} color="var(--brand)" height={24} />
      </button>)}
    </div>

    <div ref={drill} style={{ scrollMarginTop: 80 }} className="mt">
      {drillCard(k)}
    </div>

    <Card title="Scorecard" flush className="mt"
      csv={{ name: 'kpis', rows: () => all.map(x => ({ kpi: x.name, unit: x.unit, owner: x.owner, baseline: x.base, value: x.value, target: x.target, benchmark: x.bench, index_vs_benchmark: x.idx != null ? Math.round(x.idx) : '', progress_pct: x.pct, status: x.status })) }}>
      <div className="scroll-x"><table className={`t ${dr ? 'dd-rows' : ''}`}><thead><tr><th>KPI</th><th className="r">Baseline</th><th className="r">Now</th><th className="r">Target</th><th className="r">Benchmark</th><th className="r">Index</th><th>Status</th><th>Owner</th></tr></thead>
        <tbody>{all.map(x => <tr key={x.id} className={`click ${on(x.id) ? 'on' : ''}`} onClick={() => select(x.id)}>
          <td className="b">{x.name} <span className="muted" style={{ fontWeight: 400 }}>{x.unit}</span></td>
          <td className="r num muted">{fmtNum(x.base, x.dec)}</td><td className="r num b">{fmtNum(x.value, x.dec)}</td><td className="r num">{fmtNum(x.target, x.dec)}</td>
          <td className="r num">{x.bench != null ? fmtNum(x.bench, x.dec) : '—'}</td>
          <td className="r num b" style={{ color: x.idx >= 99.5 ? 'var(--good)' : undefined }}>{x.idx != null ? fmtNum(x.idx, 0) : '—'}</td>
          <td><StatusTag s={x.status} /></td><td className="muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>{x.owner}</td></tr>)}</tbody></table></div>
    </Card>
    {dr && <DetailDrawer open={!!ko} wide onClose={() => setOpen(null)} {...stepper(all.map(x => x.id), open, setOpen)}
      title={ko && `${ko.name}: ${fmtNum(ko.value, ko.dec)} ${ko.unit}`} badge={ko && <StatusTag s={ko.status} />}
      sub={ko && `owner ${ko.owner} · average over ${R.label}`}>
      {ko && drillCard(ko, true)}
    </DetailDrawer>}
    {c.demo.benchNote && <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>{c.demo.benchNote}</div>}
  </>;
}
