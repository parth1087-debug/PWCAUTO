/* Digital logbook: analytics that come out of the entries, and the paper-to-digital value page.
   All numbers are computed from the seeded submissions in shared/analytics/logbook.js and the plant's logged tag values. */
import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceArea } from 'recharts';
import { AlertTriangle, BookOpenCheck, ClipboardCheck, FileStack, FlaskConical, IndianRupee, ShieldCheck, Timer, Wrench, Factory, FileCheck2, ArrowRight } from 'lucide-react';
import { useApp } from '../App.jsx';
import { Card, Seg, Tag } from '../components/ui.jsx';
import { Trend, usePalette } from '../components/charts.jsx';
import { fmtNum, fmtDateTime, axisTime } from '../lib/data.js';
import { TREND_PARAMS, readingTrend, pmStats, breakdownStats, labStats, productionStats, complianceHeat, allRows, LINES, PAPER_REGISTERS, CAUGHT, AUDIT } from '../shared/analytics/logbook.js';
import { Css, Tile, Chips, Pareto, Stats, Legend, nf, dm, hm } from './logbook-ui.jsx';

const FORM = id => `artefactory/logbook-form-${id}`;

/** Logged values against their limits: 2 px line, limits as dashed lines, the allowed band shaded, out-of-limit entries as ringed dots. */
function LimitChart({ data, xKey = 't', lo, hi, mean, unit, days = 3, categorical, height = 230, loLabel = 'Low limit', hiLabel = 'High limit' }) {
  const p = usePalette();
  const vs = data.map(d => d.v), d0 = Math.min(...vs), d1 = Math.max(...vs), sp = d1 - d0 || 1;
  /* a limit far away from the data is left off the scale, so the trend stays readable */
  const mn = lo != null && lo > d0 - sp * 1.5 ? Math.min(d0, lo) : d0, mx = hi != null && hi < d1 + sp * 1.5 ? Math.max(d1, hi) : d1, pad = (mx - mn) * 0.14 || 1;
  const tick = t => (days <= 4 ? `${dm(t)} ${hm(t)}` : axisTime(t, days));
  const lim = (text, below) => ({ viewBox }) => <text x={viewBox.x + 4} y={viewBox.y + (below ? 13 : -5)} textAnchor="start" fontSize={10} fill={p.axis}>{text}</text>;
  const dom = [Math.floor((mn - pad) * 10) / 10, Math.ceil((mx + pad) * 10) / 10];
  const dot = ({ cx, cy, payload, index }) => (payload.out && cx != null ? <circle key={index} cx={cx} cy={cy} r={4.5} fill={p.bad} stroke={p.bg} strokeWidth={2} /> : <g key={index} />);
  return <ResponsiveContainer width="100%" height={height}>
    <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
      <CartesianGrid stroke={p.grid} vertical={false} />
      <XAxis dataKey={xKey} type={categorical ? 'category' : 'number'} scale={categorical ? 'point' : 'time'} domain={['dataMin', 'dataMax']} tickFormatter={categorical ? undefined : tick} stroke={p.axis} tickLine={false} axisLine={false} minTickGap={56} fontSize={11} />
      <YAxis stroke={p.axis} tickLine={false} axisLine={false} width={52} fontSize={11} domain={dom} tickFormatter={v => fmtNum(v, Math.abs(v) < 10 ? 1 : 0)} />
      <Tooltip cursor={{ stroke: p.axis, strokeDasharray: '2 2' }} content={({ active, payload }) => { if (!active || !payload?.length) return null; const d = payload[0].payload;
        return <div className="tt"><div style={{ fontWeight: 600, marginBottom: 2 }}>{categorical ? `Lot ${d[xKey]}` : fmtDateTime(d[xKey])}</div><div className="num">{fmtNum(d.v, Math.abs(d.v) < 10 ? 2 : 1)} {unit}</div>{d.out && <div style={{ color: 'var(--bad)', fontWeight: 600 }}>Out of limit · flagged at entry</div>}{d.ref && <div className="muted">{d.ref}</div>}</div>; }} />
      {lo != null && hi != null && <ReferenceArea y1={lo} y2={hi} fill={p.good} fillOpacity={0.05} ifOverflow="hidden" />}
      {hi != null && <ReferenceLine y={hi} stroke={p.bad} strokeDasharray="4 3" label={lim(`${hiLabel} ${hi}`)} />}
      {lo != null && <ReferenceLine y={lo} stroke={p.bad} strokeDasharray="4 3" label={lim(`${loLabel} ${lo}`, true)} />}
      {mean != null && <ReferenceLine y={mean} stroke={p.axis} strokeDasharray="2 3" />}
      <Line dataKey="v" stroke={p.c1} strokeWidth={2} dot={dot} activeDot={{ r: 4, strokeWidth: 2, stroke: p.bg }} isAnimationActive={false} />
    </ComposedChart>
  </ResponsiveContainer>;
}

/* ---------- entry compliance heat grid: every cell carries its number, colour is a 4-step status scale ---------- */
const heatBg = v => (v >= 95 ? 'color-mix(in srgb, var(--good) 16%, var(--bg))' : v >= 90 ? 'color-mix(in srgb, var(--good) 6%, var(--bg-3))' : v >= 80 ? 'color-mix(in srgb, var(--warn) 32%, var(--bg))' : 'color-mix(in srgb, var(--bad) 38%, var(--bg))');
function HeatGrid({ data }) {
  return <div className="scroll-x"><div className="lb-heat" style={{ gridTemplateColumns: `minmax(120px, 170px) repeat(${data.cols.length}, minmax(26px, 1fr)) 44px` }}>
    <div />{data.cols.map(t => <div key={t} className="hd">{new Date(t + 12 * 3600e3).toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'Asia/Kolkata' })}</div>)}<div className="hd">Avg</div>
    {data.rows.map(r => <React.Fragment key={r.name}><div className="hn" title={`${r.name} · ${r.area}`}>{r.name}</div>
      {r.values.map((v, i) => <div key={i} className="hc" style={{ background: heatBg(v), fontWeight: v < 90 ? 650 : 400 }} title={`${r.name} · ${dm(data.cols[i] + 12 * 3600e3)}: ${v} % of entries on time`}>{v}</div>)}
      <div className="hc" style={{ fontWeight: 650 }}>{r.avg}</div></React.Fragment>)}
  </div></div>;
}

/* =====================================================================
   Entry analytics
   ===================================================================== */
function EntryAnalytics({ c }) {
  const app = useApp(); const p = usePalette(); const now = c.db.now;
  const [par, setPar] = useState('fp02'); const [line, setLine] = useState(LINES[0][0]); const [hmode, setHm] = useState('shift'); const [bdSel, setBdSel] = useState(null);
  const tr = useMemo(() => readingTrend(c.db, par), [par, c.db]);
  const pm = useMemo(() => pmStats(now), [now]); const bd = useMemo(() => breakdownStats(now), [now]); const lab = useMemo(() => labStats(now), [now]);
  const prod = useMemo(() => productionStats(now, line), [now, line]); const heat = useMemo(() => complianceHeat(now, hmode), [now, hmode]);
  const counts = useMemo(() => { const n = f => allRows(f, now, c.db).length; return { log: n('machine-logsheet') * 8, pm: n('pm-checklist'), lab: n('lab-record'), bd: n('breakdown-rca'), prod: n('production-entry'), sho: n('shift-handover') }; }, [now, c.db]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const K = id => c.demo.kpis.find(k => k.id === id);
  const bdRows = useMemo(() => allRows('breakdown-rca', now).filter(r => !bdSel || r.meta.cat === bdSel).slice(0, 6), [now, bdSel]);
  return <div className="lb"><Css />
    <div className="lb-tiles">
      <Tile icon={FileStack} label="Entries in 30 days" value={nf(Math.round(total / 100) * 100)} sub="6 registers · every entry has a user and a time" />
      <Tile icon={AlertTriangle} kind="bad" label="Out-of-limit readings" value={tr.out} unit={`of ${tr.entries}`} sub={`${tr.name.split(' ')[0]}, last ${tr.hours} h`} />
      <Tile icon={ClipboardCheck} kind="warn" label="PM items Not OK" value={pm.total} sub={`${pm.checks} checklists · ${pm.compliance} % done`} />
      <Tile icon={Wrench} label="Breakdowns · MTTR" value={bd.n} unit={`· ${nf(bd.mttr, 1)} h`} sub={`${nf(bd.hours, 0)} h lost · MTBF ${bd.mtbf} h`} />
      <Tile icon={FlaskConical} kind="good" label="Lab pass rate" value={nf(lab.passPct, 1)} unit="%" sub={`${lab.tests} records · ${lab.oos} out of spec`} />
      <Tile icon={Factory} label="Plan attainment" value={nf(prod.attain, 1)} unit="%" sub={`${line}, 30 days`} />
    </div>

    <Card title="Logged readings against limits" sub={`${tr.name} · ${tr.entries} entries from the logsheet, last ${tr.hours} h`} ask={{ kind: 'page', title: 'Logged readings against limits', summary: [`${tr.name}: ${tr.out} of ${tr.entries} logged readings out of limit in the last ${tr.hours} h.`] }}
      actions={<button className="btn sm" onClick={() => app.nav(FORM(tr.form))}>Open logsheet</button>}>
      <div className="lb-bar" style={{ marginBottom: 8 }}><Chips label="Parameter" value={par} onChange={setPar} options={TREND_PARAMS.map(x => ({ id: x.id, label: `${x.asset} · ${c.db.tagDef(x.asset, x.tag).name.split(' (')[0]}` }))} /></div>
      <Stats items={[['Entries logged', tr.entries], ['Out of limit', tr.out, null, tr.out ? 'var(--bad)' : null], ['Limit', tr.lo != null && tr.hi != null ? `${tr.lo}–${tr.hi}` : tr.hi != null ? `max ${tr.hi}` : `min ${tr.lo}`, tr.unit], ['First flag', tr.firstOut ? fmtDateTime(tr.firstOut) : 'None'], ['Flag to supervisor', '4', 'min'], ['First action, now', nf(K('abn2act').cur, 1), 'h'], ['First action, on paper', nf(K('abn2act').base, 1), 'h']]} />
      <LimitChart data={tr.points} lo={tr.lo} hi={tr.hi} unit={tr.unit} days={tr.days} />
      <Legend items={[[`Logged ${tr.unit}`, p.c1, 1], ['Limit', p.bad, 1], ['Out-of-limit entry (flagged at entry, workflow opened)', p.bad]]} />
    </Card>

    <div className="lb-two">
      <Card title="PM checklist: which items fail" sub={`${pm.total} Not OK answers in ${pm.checks} checklists, 30 days`} actions={<button className="btn sm" onClick={() => app.nav(FORM('pm-checklist'))}>Open checklist</button>}>
        <Pareto items={pm.items} head={['Checklist item', '', 'Not OK', 'Cum.']} color={p.c1} />
        <h4 style={{ margin: '16px 0 6px', fontSize: 12.5 }}>Same item Not OK more than once on one machine</h4>
        <div className="scroll-x"><table className="t"><thead><tr><th>Asset</th><th>Item</th><th className="r">Times</th><th>Work order</th></tr></thead><tbody>
          {pm.repeats.map(r => <tr key={r.asset + r.item}><td className="b mono" style={{ whiteSpace: 'nowrap' }}>{r.asset}</td><td>{r.item}</td><td className="r">{r.n}</td><td>{r.asset === 'QT-01' && /cooler/i.test(r.item) ? <Tag c="bad">None for 21 days</Tag> : <Tag c="good">Raised</Tag>}</td></tr>)}
        </tbody></table></div>
      </Card>
      <Card title="Breakdowns by root cause" sub={`From ${bd.n} breakdown and RCA entries, 30 days · hours lost`} actions={<button className="btn sm" onClick={() => app.nav(FORM('breakdown-rca'))}>Open RCA form</button>}>
        <Stats items={[['MTTR', nf(bd.mttr, 1), 'h'], ['MTBF (per machine)', nf(bd.mtbf, 0), 'h'], ['RCA closed in 7 days', bd.closed7Pct, '%'], ['Repeat failures', bd.repeats, null, 'var(--bad)']]} />
        <Pareto items={bd.cats.map(x => ({ name: x.name, value: x.hours }))} unit="h" dec={1} head={['Root cause category', '', 'Hours', 'Cum.']} color={p.c1} onPick={i => setBdSel(bdSel === i.name ? null : i.name)} picked={bdSel} />
        <h4 style={{ margin: '16px 0 6px', fontSize: 12.5 }}>{bdSel ? `Entries · ${bdSel}` : 'Worst machines'}</h4>
        <div className="scroll-x">{bdSel
          ? <table className="t"><thead><tr><th>Entry</th><th>Asset</th><th>Failure code</th><th className="r">Min</th><th>RCA</th></tr></thead><tbody>{bdRows.map(r => <tr key={r.id}><td className="mono">{r.ref}</td><td className="b">{r.values.asset}</td><td>{r.values.failure_code}</td><td className="r">{r.values.downtime}</td><td><Tag c={r.meta.status === 'closed' ? 'good' : 'warn'}>{r.meta.status === 'closed' ? `Closed in ${nf(r.meta.closeDays, 0)} d` : 'Open'}</Tag></td></tr>)}</tbody></table>
          : <table className="t"><thead><tr><th>Asset</th><th className="r">Stops</th><th className="r">Hours</th><th className="r">MTTR h</th><th className="r">MTBF h</th></tr></thead><tbody>{bd.top.map(a => <tr key={a.asset}><td className="b mono">{a.asset}</td><td className="r">{a.n}</td><td className="r">{nf(a.hours, 1)}</td><td className="r">{nf(a.mttr, 1)}</td><td className="r">{a.mtbf}</td></tr>)}</tbody></table>}</div>
      </Card>
    </div>

    <div className="lb-two">
      <Card title="Lab results: hardness by heat-treatment lot" sub={`Last ${lab.points.length} lots from the lab records · specification ${lab.lsl}–${lab.usl} HBW`} actions={<button className="btn sm" onClick={() => app.nav(FORM('lab-record'))}>Open lab record</button>}>
        <Stats items={[['Pass rate', nf(lab.passPct, 1), '%'], ['Mean', nf(lab.mean, 1), 'HBW'], ['Cpk', nf(lab.cpk, 2), null, lab.cpk < 1.33 ? 'var(--warn)' : null], ['Turnaround', nf(lab.tat, 1), 'h'], ['On paper', nf(K('lab_tat').base, 1), 'h']]} />
        <LimitChart data={lab.points} xKey="n" categorical lo={lab.lsl} hi={lab.usl} mean={lab.mean} unit="HBW" loLabel="LSL" hiLabel="USL" />
        <Legend items={[['Lot mean hardness', p.c1, 1], [`Mean of all lots ${nf(lab.mean, 1)}`, p.axis, 1], ['Specification limit', p.bad, 1], ['Out of specification (lot held)', p.bad]]} />
        <div className="scroll-x" style={{ marginTop: 10 }}><table className="t"><thead><tr><th>Record</th><th>Lot</th><th className="r">HBW</th><th>Recorded</th><th>Disposition</th></tr></thead><tbody>
          {lab.oosList.map(o => <tr key={o.ref}><td className="mono">{o.ref}</td><td className="b">{o.lot}</td><td className="r" style={{ color: 'var(--bad)', fontWeight: 600 }}>{o.v}</td><td>{fmtDateTime(o.at)}</td><td><Tag c={o.disp === 'Hold' ? 'bad' : ''}>{o.disp}</Tag></td></tr>)}</tbody></table></div>
      </Card>
      <Card title="Production against plan" sub="Good, rework and reject pieces a day from the shift production entries, 14 days" actions={<button className="btn sm" onClick={() => app.nav(FORM('production-entry'))}>Open production entry</button>}>
        <div className="lb-bar" style={{ marginBottom: 8 }}><Chips label="Line" value={line} onChange={setLine} options={LINES.map(l => ({ id: l[0], label: l[0] }))} /></div>
        <Stats items={[['Plan attainment', nf(prod.attain, 1), '%'], ['Reject', nf(prod.rejPct, 2), '%'], ['Rework', nf(prod.rwPct, 2), '%'], ['Shift end to ERP', nf(prod.delayH, 1), 'h'], ['On paper', nf(K('prod_delay').base, 0), 'h']]} />
        <Trend data={prod.daily} xKey="name" categorical unit="pcs" height={210} series={[{ key: 'good', name: 'Good', type: 'bar', stack: 'q', color: p.c1 }, { key: 'rework', name: 'Rework', type: 'bar', stack: 'q', color: p.c6 }, { key: 'reject', name: 'Reject', type: 'bar', stack: 'q', color: p.c5 }, { key: 'plan', name: 'Plan', color: p.c2, dash: '5 4' }]} />
        <Legend items={[['Good', p.c1], ['Rework', p.c6], ['Reject', p.c5], ['Plan', p.c2, 1]]} />
        <div style={{ marginTop: 14, display: 'grid', gap: 16 }}>
          <div><h4 style={{ margin: '0 0 6px', fontSize: 12.5 }}>Reject reasons</h4><Pareto items={prod.rejects} head={['', '', 'Pcs', 'Cum.']} color={p.c5} /></div>
          <div><h4 style={{ margin: '0 0 6px', fontSize: 12.5 }}>Downtime by reason</h4><Pareto items={prod.downtime} unit="h" head={['', '', 'Hours', 'Cum.']} color={p.c2} /></div>
        </div>
      </Card>
    </div>

    <Card title="Entry compliance" sub="Share of entries done on time, by day, last 14 days" actions={<Seg value={hmode} onChange={setHm} options={[{ id: 'shift', label: 'By area and shift' }, { id: 'person', label: 'By person' }]} />}>
      <HeatGrid data={heat} />
      <div className="lb-leg2" style={{ marginTop: 10 }}>{[[95, '95 % and above'], [92, '90–94 %'], [85, '80–89 %'], [70, 'Below 80 %']].map(([v, l]) => <span key={l}><i style={{ background: heatBg(v), border: '1px solid var(--line)' }} />{l}</span>)}
        <span className="muted">Machining, C shift: one operator on three machines since Monday.</span></div>
    </Card>
  </div>;
}

/* =====================================================================
   Paper to digital: adoption and value
   ===================================================================== */
const TIME = [['Writing logsheets and checklists', 18, 9], ['Compiling the shift report', 14, 0], ['Typing entries again into SAP and Excel', 12, 0], ['Walking registers for signatures', 8, 3], ['Reviewing flagged items', 0, 4]];
function PaperVsDigital({ c }) {
  const app = useApp(); const p = usePalette();
  const [dept, setDept] = useState('all');
  const regs = PAPER_REGISTERS, live = regs.filter(r => r.live), pagesSaved = live.reduce((a, r) => a + r.pages, 0), pagesAll = regs.reduce((a, r) => a + r.pages, 0);
  const depts = [...new Set(regs.map(r => r.dept))];
  const kpis = c.demo.kpis, K = id => kpis.find(k => k.id === id), lakh = kpis.reduce((a, k) => a + (k.lakh || 0), 0);
  const shown = regs.filter(r => dept === 'all' || r.dept === dept);
  const cmp = ['compliance', 'ool_caught', 'pm_compliance', 'rca_7d', 'abn2act', 'lab_tat', 'prod_delay', 'entry_time', 'audit'].map(K);
  const un = (k, v) => (k.unit === 'findings' ? '' : k.unit);
  const tPaper = TIME.reduce((a, t) => a + t[1], 0), tDig = TIME.reduce((a, t) => a + t[2], 0);
  const value = kpis.filter(k => k.lakh > 0).map(k => ({ name: k.name.split(' (')[0], value: k.lakh })).sort((a, b) => b.value - a.value);
  const caught = CAUGHT.reduce((a, x) => a + x.value, 0);
  return <div className="lb"><Css />
    <div className="lb-tiles">
      <Tile icon={BookOpenCheck} kind="good" label="Registers digitised" value={live.length} unit={`of ${regs.length}`} sub={`${regs.length - live.length} planned next quarter`} />
      <Tile icon={FileStack} label="Paper pages saved" value={nf(pagesSaved)} unit="a month" sub={`${Math.round((pagesSaved / pagesAll) * 100)} % of ${nf(pagesAll)} pages`} />
      <Tile icon={Timer} kind="good" label="Entry time per shift" value={tDig} unit="min" sub={`${tPaper} min on paper · ${tPaper - tDig} min back per person`} />
      <Tile icon={ShieldCheck} kind="info" label="Errors caught at entry" value={nf(caught)} unit="in 30 days" sub="Limits, mandatory fields, signatures" />
      <Tile icon={FileCheck2} label="Audit findings" value={K('audit').cur} unit="per audit" sub={`${K('audit').base} on paper (IATF 16949, CQI-9)`} />
      <Tile icon={IndianRupee} kind="good" label="Value realised" value={`₹${nf(lakh)}`} unit="lakh a year" sub="From the plant KPIs below" />
    </div>

    <div className="lb-side">
      <Card title="Before and after" sub="Paper era (3 months before go-live) against the digital logbook today">
        <div className="lb-cmp">{cmp.map(k => { const mx = Math.max(k.base, k.cur) || 1, up = k.better === 'up'; const chg = up ? k.cur - k.base : k.base - k.cur; const pct = k.unit === '%';
          return <div className="r" key={k.id}><div><b style={{ fontWeight: 600 }}>{k.name}</b><div className="muted" style={{ fontSize: 11.5 }}>{k.owner} · target {nf(k.target, k.dec)} {k.unit}</div></div>
            <div className="bars"><div className="b"><span>Paper</span><div className="tr"><i style={{ width: `${(k.base / mx) * 100}%`, background: p.c2, opacity: 0.55 }} /></div><span className="n">{nf(k.base, k.dec)} {un(k, k.base)}</span></div>
              <div className="b"><span>Digital</span><div className="tr"><i style={{ width: `${Math.max(1.5, (k.cur / mx) * 100)}%`, background: p.c1 }} /></div><span className="n">{nf(k.cur, k.dec)} {un(k, k.cur)}</span></div></div>
            <div className="chg">{up ? '+' : '−'}{pct ? `${nf(chg, k.dec)} pts` : k.base ? `${Math.round((chg / k.base) * 100)} %` : nf(chg, k.dec)}</div></div>; })}</div>
        <Legend items={[['Paper era', p.c2], ['Digital logbook', p.c1]]} />
      </Card>
      <div className="lb" style={{ gap: 16 }}>
        <Card title="Time spent on records, per person per shift" sub={`${tPaper} min on paper, ${tDig} min now`}>
          <div className="scroll-x"><table className="t"><thead><tr><th>Activity</th><th className="r">Paper</th><th className="r">Digital</th></tr></thead><tbody>
            {TIME.map(([n, a, b]) => <tr key={n}><td>{n}</td><td className="r">{a} min</td><td className="r">{b} min</td></tr>)}
            <tr><td className="b">Total</td><td className="r b" style={{ whiteSpace: 'nowrap' }}>{tPaper} min</td><td className="r b" style={{ whiteSpace: 'nowrap' }}>{tDig} min</td></tr></tbody></table></div>
          <p className="muted" style={{ fontSize: 12, margin: '10px 0 0' }}>Readings marked “auto” come from the PLC and meters; the operator checks and confirms. The shift report, the daily production report and the SAP posting are built from the entries, so nothing is typed twice.</p>
        </Card>
        <Card title="Where the value comes from" sub={`₹ lakh a year · total ₹${nf(lakh)} lakh`}>
          <Pareto items={value} head={['KPI', '', '₹ lakh', 'Cum.']} color={p.c1} />
        </Card>
      </div>
    </div>

    <div className="lb-two">
      <Card title="Errors stopped at entry" sub={`${nf(caught)} in the last 30 days · on paper these were found later, or never`}>
        <div className="scroll-x"><table className="t"><thead><tr><th>Check</th><th className="r">Caught</th><th>What the form does</th><th>On paper</th></tr></thead><tbody>
          {CAUGHT.map(x => <tr key={x.name}><td className="b">{x.name}</td><td className="r">{nf(x.value)}</td><td>{x.how}</td><td className="muted">{x.paper}</td></tr>)}</tbody></table></div>
      </Card>
      <Card title="Audit trail readiness" sub="What an IATF 16949 or CQI-9 auditor asks for">
        <div className="scroll-x"><table className="t"><thead><tr><th>Question</th><th>Paper</th><th>Digital logbook</th></tr></thead><tbody>
          {AUDIT.map(([q, a, b]) => <tr key={q}><td className="b">{q}</td><td className="muted">{a}</td><td>{b}</td></tr>)}</tbody></table></div>
      </Card>
    </div>

    <Card flush title="Registers" sub={`${live.length} of ${regs.length} live · ${nf(pagesSaved)} pages a month no longer printed, filled and filed`}>
      <div style={{ padding: '4px 16px 10px' }}><Chips label="Department" value={dept} onChange={setDept} options={[{ id: 'all', label: 'All', n: regs.length }, ...depts.map(d => ({ id: d, label: d, n: regs.filter(r => r.dept === d).length }))]} /></div>
      <div className="scroll-x" style={{ maxHeight: 420, overflowY: 'auto' }}><table className="t"><thead><tr><th>Register (paper name)</th><th>Department</th><th className="r">Pages / month</th><th>Status</th><th /></tr></thead><tbody>
        {shown.map(r => <tr key={r.name}><td className="b">{r.name}</td><td>{r.dept}</td><td className="r">{nf(r.pages)}</td><td>{r.live ? <Tag c="good">Live</Tag> : <Tag c="line">Planned</Tag>}</td>
          <td className="r">{r.form && <button className="btn sm ghost" onClick={() => app.nav(FORM(r.form))}>Open form <ArrowRight /></button>}</td></tr>)}
        <tr><td className="b">Total shown</td><td /><td className="r b">{nf(shown.reduce((a, r) => a + r.pages, 0))}</td><td className="muted">{shown.filter(r => r.live).length} live</td><td /></tr>
      </tbody></table></div>
    </Card>
  </div>;
}

export default { 'entry-analytics': EntryAnalytics, 'paper-vs-digital': PaperVsDigital };
