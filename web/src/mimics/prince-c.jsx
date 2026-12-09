/* Prince Pipes group boards, part C: the KPI analytics tool, the smart scheduler, plan against actual and the shift report.
   Data: shared/analytics/prince.js. The scheduler makes a real sequence from the orders, the lines and the selected objective. */
import React, { useMemo, useState } from 'react';
import { Printer, Send, Check } from 'lucide-react';
import { PLANTS, PLANT, GROUP, ALERTS, BREAKDOWNS, OBJECTIVES, DRIFT_CAUSES, KLASS, machines, scope, ofType, stateCounts, trend, rng, schedInput, schedule, planActual, energyRows } from '../shared/analytics/prince.js';
import { Board, Card, Tag, Stats, Grid, Bar, Leg, Finding, Chart, Rows, Chips, useTones, usePlant, nf, fmtDur } from './prince-ui.jsx';
import { Seg } from '../components/ui.jsx';

const r1 = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const istHour = now => new Date(now + 5.5 * 3600e3).getUTCHours();
const TZ = 'Asia/Kolkata';
const dDate = t => new Date(t).toLocaleDateString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });

/* ============================ Overview · KPI analytics ============================ */
export const KPIS = [
  { k: 'oee', label: 'OEE', unit: '%', dec: 1, up: 1 }, { k: 'avail', label: 'Availability', unit: '%', dec: 1, up: 1 }, { k: 'perf', label: 'Performance', unit: '%', dec: 1, up: 1 }, { k: 'qual', label: 'Quality rate', unit: '%', dec: 1, up: 1 },
  { k: 't', label: 'Output', unit: 't per shift', dec: 0, up: 1 }, { k: 'kwh', label: 'Energy per tonne', unit: 'kWh/t', dec: 0, up: 0 }, { k: 'udt', label: 'Unplanned downtime', unit: '%', dec: 1, up: 0 },
  { k: 'give', label: 'Give-away', unit: '%', dec: 1, up: 0 }, { k: 'rej', label: 'Rejection', unit: '%', dec: 1, up: 0 }, { k: 'conv', label: 'Conversion cost', unit: '₹/t', dec: 0, up: 0 }, { k: 'mtbf', label: 'MTBF', unit: 'h', dec: 0, up: 1 }, { k: 'pm', label: 'PM adherence', unit: '%', dec: 0, up: 1 }];
const KD = Object.fromEntries(KPIS.map(k => [k.k, k]));
const grp = k => GROUP[k] ?? r1(PLANTS.reduce((s, p) => s + p[k] * p.t, 0) / GROUP.t);
/** Move a value by a fraction in the bad or the good direction of its KPI (f above 0 is better). */
const adj = (v, k, f) => { const d = KD[k], x = d.up ? v * (1 + f) : v * (1 - f * (d.unit === '%' ? 2.4 : 1)); return r1(d.unit === '%' && d.up ? Math.min(99.4, x) : Math.max(0.1, x), d.dec); };
const MODES = [{ id: 'plant', label: 'Plants' }, { id: 'type', label: 'Machine types' }, { id: 'machine', label: 'Machines' }, { id: 'shift', label: 'Shifts' }];
const PERIODS = [{ id: 'h24', label: '24 hours', n: 24, d: 0.004, v: 0.012, by: 'hour' }, { id: 'd7', label: '7 days', n: 21, d: 0.01, v: 0.01, by: 'shift' }, { id: 'd30', label: '30 days', n: 30, d: 0.022, v: 0.009, by: 'day' }, { id: 'm12', label: '12 months', n: 12, d: 0.07, v: 0.008, by: 'month' }];
const SHIFT_F = [0.011, 0, -0.027];
const TYPE_F = { ext: 0.018, imm: -0.031, cpd: 0.046 };

function entitiesOf(mode, P, mtype, kpi) {
  const S = k => (P ? P[k] : grp(k));
  if (mode === 'plant') return PLANTS.map(x => ({ id: x.id, name: x.name, get: k => x[k] }));
  if (mode === 'shift') return ['A', 'B', 'C'].map((s, i) => ({ id: s, name: 'Shift ' + s, get: k => (k === 't' ? r1(S(k) * (1 + SHIFT_F[i] * 2), 0) : adj(S(k), k, SHIFT_F[i] * (1 + (rng('sf' + (P?.id || '') + k)() - 0.5)))) }));
  if (mode === 'type') return [['ext', 'Extrusion lines'], ['imm', 'Injection moulding'], ['cpd', 'CPD mixers']].filter(([t]) => (P ? P[t] : 1)).map(([t, name]) => { const l = ofType(scope(P?.id), t);
    return { id: t, name, get: k => (k === 'oee' ? r1(l.reduce((s, m) => s + m.oee, 0) / l.length) : k === 't' ? r1(S('t') * { ext: 0.74, imm: 0.2, cpd: 0.06 }[t], 0) : adj(S(k), k, TYPE_F[t] * (0.6 + rng('tf' + t + k)()))) }; });
  const pid = P?.id || 'HRD', Pm = PLANT[pid]; const mk = m => ({ id: m.plant + m.id, name: `${m.id} · ${(m.product || '').split(' · ')[0]}`, m,
    get: k => (k === 'oee' ? m.oee : k === 'give' ? m.give : k === 'kwh' ? Math.round(m.kwhkg * 1000) : k === 't' ? r1(((m.rate || 60) * 8 * m.oee) / 1e5, 1) : adj(Pm[k], k, (rng(m.id + k + pid)() - 0.5) * 0.22 + (m.oee - Pm.oee) / 260)) });
  const d = KD[kpi]; return ofType(machines(pid), mtype).map(mk).sort((a, b) => (d.up ? a.get(kpi) - b.get(kpi) : b.get(kpi) - a.get(kpi))).slice(0, 12);
}
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function axisNames(per, now) {
  const ist = new Date(now + 5.5 * 3600e3);
  if (per.by === 'hour') return Array.from({ length: 24 }, (_, i) => String((ist.getUTCHours() - 23 + i + 48) % 24).padStart(2, '0') + ':00');
  if (per.by === 'shift') return Array.from({ length: 21 }, (_, i) => { const d = new Date(ist.getTime() - (6 - Math.floor(i / 3)) * 864e5); return `${DOW[d.getUTCDay()]} ${'ABC'[i % 3]}`; });
  if (per.by === 'day') return Array.from({ length: 30 }, (_, i) => { const d = new Date(ist.getTime() - (29 - i) * 864e5); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; });
  return Array.from({ length: 12 }, (_, i) => MON[(ist.getUTCMonth() - 11 + i + 24) % 12]);
}
function seriesOf(e, mode, k, per) {
  const d = KD[k], end = e.get(k), v = trend(`ka-${mode}-${e.id}-${k}-${per.id}`, end, per.n, { drift: (d.up ? 1 : -1) * Math.abs(end) * per.d * (0.4 + rng('kd' + e.id + k)() * 1.4), vol: per.v, dec: Math.max(d.dec, 1) });
  return per.by === 'shift' && mode !== 'shift' ? v.map((x, i) => (i === per.n - 1 ? x : adj(x, k, SHIFT_F[i % 3] * 0.8))) : v;
}

function KpiAnalytics({ c }) {
  const p = useTones(); const [P, setP] = usePlant(); const now = c.db.now;
  const [kpi, setKpi] = useState('oee'); const [mode, setMode] = useState('plant'); const [perId, setPer] = useState('d30'); const [mtype, setMtype] = useState('ext'); const [focus0, setFocus] = useState(null); const [hide, setHide] = useState([]);
  const d = KD[kpi], per = PERIODS.find(x => x.id === perId); const mt = mode === 'machine' && P && !P[mtype] ? (P.ext ? 'ext' : 'imm') : mtype;
  const ents = useMemo(() => entitiesOf(mode, P, mt, kpi), [mode, P, mt, kpi]);
  const sorted = [...ents].sort((a, b) => (d.up ? b.get(kpi) - a.get(kpi) : a.get(kpi) - b.get(kpi)));       // best first
  const best = sorted[0], worst = sorted[sorted.length - 1]; const focus = ents.find(e => e.id === (focus0 || (mode === 'plant' && P ? P.id : null))) || worst;
  const shown = ents.filter(e => !hide.includes(e.id));
  const names = useMemo(() => axisNames(per, now), [per, now]);
  const ser = useMemo(() => Object.fromEntries(ents.map(e => [e.id, seriesOf(e, mode, kpi, per)])), [ents, mode, kpi, per]);
  const data = names.map((name, i) => ({ name, ...Object.fromEntries(shown.map(e => [e.id, ser[e.id][i]])) }));
  const avg = r1(ents.reduce((s, e) => s + e.get(kpi), 0) / ents.length, d.dec);
  const fmt = (v, k = kpi) => nf(v, KD[k].dec); const gap = Math.abs(focus.get(kpi) - best.get(kpi));
  const change = e => { const s = ser[e.id], h = Math.floor(s.length / 2); const a = s.slice(0, h).reduce((x, y) => x + y, 0) / h, b = s.slice(h).reduce((x, y) => x + y, 0) / (s.length - h); return r1(b - a, Math.max(d.dec, 1)); };
  const better = v => (d.up ? v > 0 : v < 0);
  const rank = (k, e) => { const dd = KD[k], vals = ents.map(x => x.get(k)).sort((a, b) => (dd.up ? b - a : a - b)); return vals.indexOf(e.get(k)); };
  const shiftOf = (e, i) => (mode === 'shift' ? null : kpi === 't' ? r1(e.get(kpi) * (1 + SHIFT_F[i] * 2), 0) : adj(e.get(kpi), kpi, SHIFT_F[i] * (0.5 + rng('sx' + e.id + kpi)() * 1.4)));
  const col = e => (e.id === focus.id ? p.main : e.id === best.id ? p.axis : p.base);
  const scopeName = mode === 'machine' ? `${(P || PLANT.HRD).name} · ${mt === 'ext' ? 'extrusion lines' : mt === 'imm' ? 'injection moulding' : 'CPD mixers'}` : P && mode !== 'plant' ? P.name : 'group';
  const fc = change(focus);
  return <Board noBar>
    <Card title="Compare any KPI" sub="select the KPI, what to compare and the period · each chart below follows">
      <div className="ppx-filters">
        <Chips label="KPI" single value={[kpi]} onChange={v => setKpi(v[0])} items={KPIS.map(k => ({ k: k.k, label: k.label }))} />
        <div className="ppx-chips"><span>Compare</span><Seg value={mode} options={MODES} onChange={v => { setMode(v); setFocus(null); setHide([]); }} />
          {mode === 'machine' && <Seg value={mt} options={[{ id: 'ext', label: 'Extrusion' }, { id: 'imm', label: 'Moulding' }, { id: 'cpd', label: 'CPD' }].filter(o => (P || PLANT.HRD)[o.id])} onChange={v => { setMtype(v); setFocus(null); setHide([]); }} />}
          <span style={{ minWidth: 0, marginLeft: 12 }}>Period</span><Seg value={perId} options={PERIODS} onChange={setPer} /></div>
        <div className="ppx-chips"><span>Plant</span><button className={`ppx-chip ${P ? '' : 'on'}`} onClick={() => setP(null)}>All 8 plants</button>{PLANTS.map(x => <button key={x.id} className={`ppx-chip ${P?.id === x.id ? 'on' : ''}`} onClick={() => { setP(x.id); setFocus(null); }}>{x.name}</button>)}</div>
        {mode === 'machine' && <div className="ppx-note">The 12 machines with the lowest {d.label} of {(P || PLANT.HRD).name} are compared. Select a plant to change the plant.</div>}
      </div>
    </Card>
    <Stats items={[
      { label: `${d.label} · ${scopeName}`, value: fmt(mode === 'plant' && !P ? grp(kpi) : mode === 'plant' ? P[kpi] : avg), unit: d.unit, sub: `average of ${ents.length} ${MODES.find(m => m.id === mode).label.toLowerCase()}` },
      { label: 'Best', value: fmt(best.get(kpi)), unit: d.unit, sub: best.name }, { label: 'Lowest', value: fmt(worst.get(kpi)), unit: d.unit, sub: worst.name },
      { label: `${focus.name} · gap to best`, value: fmt(gap), unit: d.unit, sub: gap ? `${nf((gap / Math.abs(best.get(kpi))) * 100, 0)} % of the best value` : 'This is the best' },
      { label: `${focus.name} · change in ${per.label}`, value: (fc > 0 ? '+' : '') + nf(fc, Math.max(d.dec, 1)), unit: d.unit, d: better(fc) ? 'Better' : fc ? 'Worse' : null, up: fc > 0, good: better(fc), sub: 'second half against first half' }]} />
    <div className="grid g21">
      <Card title={`${d.label} over ${per.label}`} sub={`${d.unit} · by ${per.by} · ${scopeName} · select a name to hide its line`} actions={<Leg items={[[focus.name, p.main, 1], [best.id === focus.id ? 'Others' : 'Best · ' + best.name, p.axis, 1], ['Others', p.base, 1]]} />}>
        <div className="ppx-chips" style={{ marginBottom: 8 }}>{ents.map(e => <button key={e.id} className={`ppx-chip ${hide.includes(e.id) ? '' : 'on'}`} style={{ height: 24, fontSize: 11.5 }} onClick={() => setHide(h => (h.includes(e.id) ? h.filter(x => x !== e.id) : [...h, e.id]))} onDoubleClick={() => setFocus(e.id)} title="Select to show or hide. Select twice to make it the focus.">{mode === 'machine' ? e.m.id : e.name}</button>)}</div>
        <Chart data={data} dec={d.dec} tipDec={Math.max(d.dec, 1)} unit={d.unit} height={280} yWidth={46} yDomain={['auto', 'auto']} series={[...shown.filter(e => e.id !== focus.id && e.id !== best.id), ...shown.filter(e => e.id === best.id && e.id !== focus.id), ...shown.filter(e => e.id === focus.id)].map(e => ({ key: e.id, name: e.name, color: col(e), width: e.id === focus.id ? 2.6 : e.id === best.id ? 1.8 : 1.2 }))} />
      </Card>
      <Finding agent="Analytics agent"
        lines={[`${focus.name}: ${d.label} is ${fmt(focus.get(kpi))} ${d.unit}. ${gap ? `The gap to ${best.name} is ${fmt(gap)} ${d.unit}.` : 'This is the best value in the comparison.'}`,
          mode === 'shift' ? 'Shift C is the lowest shift on most KPIs. Changeovers and start-ups after the night break are the cause.' : `In ${per.label} the value became ${better(fc) ? 'better' : 'worse'} by ${nf(Math.abs(fc), Math.max(d.dec, 1))} ${d.unit}. Shift C holds most of the gap.`]}
        facts={[['Rank', `${sorted.indexOf(focus) + 1} of ${ents.length}`], ['Average of the comparison', `${fmt(avg)} ${d.unit}`], ['Weakest shift', mode === 'shift' ? worst.name : 'Shift C'], ['If the gap is closed by half', kpi === 'conv' ? `₹${nf((gap * 0.5 * (P?.t || 60) * 3 * 330) / 1e7, 1)} crore a year` : `${fmt(gap / 2)} ${d.unit}`]]}
        actions={['Save this view as a dashboard', 'Send to the plant head', 'Ask the Copilot why']} />
    </div>
    <div className="grid g2">
      <Card title={`${d.label} · ranking`} sub={`${d.unit} · best first · the line is the average`}>
        <Rows data={sorted.map(e => ({ name: mode === 'machine' ? e.m.id : e.name, tip: e.name, id: e.id, v: e.get(kpi) }))} dec={d.dec} unit={d.unit} yWidth={mode === 'type' ? 130 : 84} height={Math.max(150, sorted.length * 24 + 34)} refs={[{ x: avg }]} colorFn={x => (x.id === focus.id ? p.main : x.id === worst.id ? p.bad : p.soft)} />
      </Card>
      <Card title={`Change in ${per.label}`} sub={`${d.unit} · second half of the period against the first half`}>
        <Rows data={[...ents].map(e => ({ name: mode === 'machine' ? e.m.id : e.name, id: e.id, v: change(e) })).sort((a, b) => (d.up ? b.v - a.v : a.v - b.v))} dec={Math.max(d.dec, 1)} unit={d.unit} yWidth={mode === 'type' ? 130 : 84} height={Math.max(150, ents.length * 24 + 34)} refs={[{ x: 0 }]} colorFn={x => (better(x.v) ? p.good : x.v ? p.bad : p.base)} />
      </Card>
    </div>
    <Card title="All KPIs side by side" sub="green is the best value of the column, red is the lowest · select a column to analyse it, select a row to make it the focus">
      <div style={{ overflowX: 'auto' }}><table className="ppx-tb ppx-heat"><thead><tr><th>{MODES.find(m => m.id === mode).label}</th>{KPIS.map(k => <th key={k.k} className={`n pick ${k.k === kpi ? 'sel' : ''}`} onClick={() => setKpi(k.k)} title={`${k.label} · ${k.unit}`}>{k.label}</th>)}</tr></thead>
        <tbody>{ents.map(e => <tr key={e.id} className={`pick ${e.id === focus.id ? 'on' : ''}`} onClick={() => setFocus(e.id)}><td><b style={{ fontWeight: 600 }}>{e.name}</b></td>
          {KPIS.map(k => { const r = rank(k.k, e), last = ents.length - 1; return <td key={k.k} className="c" style={{ background: ents.length > 2 && r === 0 ? 'var(--good-soft)' : ents.length > 2 && r === last ? 'var(--bad-soft)' : undefined, fontWeight: k.k === kpi ? 650 : 400 }}>{nf(e.get(k.k), k.dec)}</td>; })}</tr>)}</tbody></table></div>
    </Card>
    <div className="grid g2">
      <Card title={`${d.label} by shift`} sub={mode === 'shift' ? `${d.unit} · each plant, shift A, B and C` : `${d.unit} · shift A, B and C · the spread shows where a shift is weak`}>
        {(() => { const rows = mode === 'shift' ? PLANTS.map(x => ({ id: x.id, name: x.name, get: k => x[k] })) : ents; const cell = (e, i) => (kpi === 't' ? r1(e.get(kpi) * (1 + SHIFT_F[i] * 2), 0) : adj(e.get(kpi), kpi, SHIFT_F[i] * (0.5 + rng('sx' + e.id + kpi)() * 1.4)));
          return <Grid rows={rows} cols={[{ label: mode === 'shift' ? 'Plant' : MODES.find(m => m.id === mode).label, f: e => e.name }, ...['A', 'B', 'C'].map((s, i) => ({ label: 'Shift ' + s, n: 1, f: e => nf(cell(e, i), d.dec), cls: () => (i === 2 ? 'warn' : '') })),
            { label: 'Spread', n: 1, f: e => { const v = [0, 1, 2].map(i => cell(e, i)); const sp = Math.max(...v) - Math.min(...v); return <Bar v={sp} max={Math.abs(e.get(kpi)) * 0.12 || 1} text={nf(sp, Math.max(d.dec, 1))} color="var(--warn)" />; } }]} />; })()}
      </Card>
      <Card title={`${d.label} · this period against the period before`} sub={`${d.unit} · ${per.label} against the ${per.label} before`}>
        <Chart data={ents.map(e => { const prev = adj(e.get(kpi), kpi, -per.d * (0.5 + rng('pp' + e.id + kpi)() * 1.6)); return { name: mode === 'machine' ? e.m.id.replace('IMM-', 'I') : mode === 'plant' ? e.name.slice(0, 4) : e.name.replace('Shift ', '').replace(' lines', '').replace('Injection ', ''), tip: e.name, v: e.get(kpi), b: prev }; })}
          dec={d.dec} tipDec={Math.max(d.dec, 1)} unit={d.unit} height={Math.max(190, (mode === 'shift' ? 8 : ents.length) * 10 + 150)} barSize={14} yWidth={46} yDomain={['auto', 'auto']} series={[{ key: 'b', name: 'Period before', type: 'bar', color: p.base }, { key: 'v', name: 'This period', type: 'bar' }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Production · smart scheduler ============================ */
function Gantt48({ S, h0, p }) {
  const peaks = []; for (let t = 0; t < 48; t++) if ((h0 + t) % 24 === 18) peaks.push(t);
  return <div className="ppx-g2">
    {S.lines.map(id => <React.Fragment key={id}><b style={{ fontWeight: 600 }}>{id}</b>
      <div className="tr" style={{ height: 22 }}>{peaks.map(t => <div key={t} className="peak" style={{ left: `${(t / 48) * 100}%`, width: `${(Math.min(4, 48 - t) / 48) * 100}%` }} />)}
        {S.blocks.filter(b => b.line === id && b.s < 48).map((b, i) => { const l = (b.s / 48) * 100, w = ((Math.min(48, b.e) - b.s) / 48) * 100;
          return <React.Fragment key={i}><i className={b.late ? 'late' : ''} style={{ left: `${l}%`, width: `calc(${w}% - 1px)`, background: b.k === 'chg' ? p.warn : b.k === 'cur' ? p.base : p.main, borderRadius: 2 }}
            title={b.k === 'chg' ? `${id}: changeover ${Math.round((b.e - b.s) * 60)} min · ${b.from} to ${b.product}` : b.k === 'cur' ? `${id}: runs now · ${b.product} · ${nf(b.e)} h left` : `${id}: ${b.order.no} · ${b.product} · ${nf(b.order.qty)} t · start +${nf(b.s)} h, end +${nf(b.e)} h · due +${b.order.due} h${b.late ? ' · LATE by ' + nf(b.e - b.order.due) + ' h' : ''}`} />
            {b.k !== 'chg' && w > 9 && <span style={{ left: `${l}%`, top: 4 }}>{b.k === 'cur' ? b.product.split(' · ')[0] : `${b.order.no.slice(3)} · ${b.product.split(' · ')[0]}`}</span>}</React.Fragment>; })}</div></React.Fragment>)}
    <span /><div className="ax"><span>Now</span><span>+12 h</span><span>+24 h</span><span>+36 h</span><span>+48 h</span></div>
  </div>;
}
export function Scheduler({ c, P }) {
  const p = useTones(); const inp = useMemo(() => schedInput(P.id), [P]); const h0 = istHour(c.db.now);
  const [obj, setObj] = useState('bal'); const [down, setDown] = useState(inp.lines.filter(l => l.stopped).map(l => l.id)); const [view, setView] = useState('smart'); const [pushed, setPushed] = useState(false);
  const dn = down.filter(id => inp.lines.some(l => l.id === id)); const O = OBJECTIVES.find(o => o.k === obj);
  const erp = useMemo(() => schedule(inp, null, dn, h0), [inp, dn.join(), h0]); const smart = useMemo(() => schedule(inp, O.w, dn, h0), [inp, obj, dn.join(), h0]);
  const S = view === 'smart' ? smart : erp; const dl = (a, b, unit, dec = 1) => { const x = r1(a - b, dec); return x ? `${x > 0 ? '+' : '−'}${nf(Math.abs(x), dec)}${unit}` : 'No change'; };
  const runs = S.blocks.filter(b => b.k === 'run').sort((a, b) => a.s - b.s);
  const tile = (label, a, b, unit, dec, lowGood = true) => ({ label, value: nf(a, dec), unit, d: a === b ? null : dl(a, b, '', dec), up: a > b, good: a === b ? null : lowGood ? a < b : a > b, sub: `ERP sequence ${nf(b, dec)}` });
  return <>
    <Card title={`Smart scheduler · ${P.name}`} sub={`${inp.orders.length} open production orders from Dynamics 365 · ${inp.lines.length} lines · next 48 hours`} actions={<Tag c="line">Planning agent</Tag>}>
      <div className="ppx-filters">
        <Chips label="Objective" single value={[obj]} onChange={v => { setObj(v[0]); setView('smart'); setPushed(false); }} items={OBJECTIVES.map(o => ({ k: o.k, label: o.label }))} />
        <Chips label="Lines available" value={inp.lines.map(l => l.id).filter(id => !dn.includes(id))} onChange={v => { const on = v.length ? v : inp.lines.map(l => l.id); setDown(inp.lines.map(l => l.id).filter(id => !on.includes(id))); setPushed(false); }} items={inp.lines.map(l => ({ k: l.id, label: l.id, n: KLASS[l.cls].replace(' mm', '').replace(' and above', '+'), dot: l.stopped ? 'var(--bad)' : undefined }))} />
        <div className="ppx-note">The agent makes the sequence for: {O.text}. It respects the size range of each line, the due time of each order and the orders that run now. Take a line out to see the plan again without it.</div>
      </div>
    </Card>
    <Stats items={[tile('Changeover time', smart.chgH, erp.chgH, 'h', 1), tile('Die and material changes', smart.chgN, erp.chgN, '', 0), tile('Orders late', smart.late, erp.late, `of ${inp.orders.length - smart.miss.length}`, 0), tile('Hours late, all orders', smart.lateH, erp.lateH, 'h', 1),
      tile('Power cost, 48 h', smart.cost / 1e5, erp.cost / 1e5, '₹ lakh', 2), tile('Output in 48 h', smart.tonnes, erp.tonnes, 't', 1, false)]} />
    <div className="grid g21">
      <Card title={view === 'smart' ? `Smart plan · ${O.label.toLowerCase()}` : 'ERP sequence · order number, first free line'} sub="one row for each line · a red frame is an order that ends after its due time · the amber band is the peak tariff, 18:00 to 22:00"
        actions={<div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><Leg items={[['Runs now', p.base], ['Planned order', p.main], ['Changeover', p.warn]]} /><Seg value={view} options={[{ id: 'smart', label: 'Smart plan' }, { id: 'erp', label: 'ERP sequence' }]} onChange={setView} /></div>}>
        <Gantt48 S={S} h0={h0} p={p} />
        {S.miss.length > 0 && <div className="ppx-note" style={{ marginTop: 10, color: 'var(--bad)' }}>{S.miss.length} orders have no line in their size range: {S.miss.map(o => o.no).join(', ')}. Put a line back or move the orders to a different plant.</div>}
      </Card>
      <Card title="Agent finding" actions={<Tag c="line">Planning agent</Tag>}>
        <div className="txa-find">
          <p className="f1">{smart.chgH < erp.chgH ? `The smart plan removes ${nf(erp.chgH - smart.chgH)} h of changeover and ${Math.max(0, erp.chgN - smart.chgN)} changes in the next 48 hours.` : 'The smart plan keeps the changeover time and moves the orders to meet the due times.'}</p>
          <p className="f2">It puts orders of the same family on the same line, one after the other. {smart.late < erp.late ? `${erp.late - smart.late} more orders end on time.` : ''} {dn.length ? `Without ${dn.join(', ')}, the orders of that line go to lines with the same size range.` : ''}</p>
          <div className="txa-facts"><div><span>Changeover time saved</span><b>{nf(Math.max(0, erp.chgH - smart.chgH))} h</b></div><div><span>Orders on time</span><b>{inp.orders.length - smart.miss.length - smart.late} of {inp.orders.length - smart.miss.length}</b></div>
            <div><span>Power cost against ERP sequence</span><b>{dl(smart.cost / 1e5, erp.cost / 1e5, ' ₹ lakh', 2)}</b></div><div><span>Capacity made free</span><b>{nf(Math.max(0, erp.chgH - smart.chgH) * 0.5, 1)} t</b></div></div>
          <div className="txa-acts"><button className={`btn sm ${pushed ? 'done' : 'pri'}`} disabled={pushed} onClick={() => setPushed(true)}>{pushed && <Check />}{pushed ? 'Sent for approval' : 'Push the plan to Dynamics 365'}</button><button className="btn sm" onClick={() => setView(view === 'smart' ? 'erp' : 'smart')}>Compare with the ERP sequence</button></div>
        </div>
      </Card>
    </div>
    <Card title="Order sequence" sub={`${view === 'smart' ? 'smart plan' : 'ERP sequence'} · start and end from now`}>
      <Grid rows={runs} max={15} cols={[{ label: 'Order', f: b => b.order.no }, { label: 'Product', f: b => b.product }, { label: 'For', f: b => b.order.cust, cls: () => 'mut' }, { label: 'Quantity', n: 1, f: b => `${nf(b.order.qty)} t` }, { label: 'Line', f: b => b.line },
        { label: 'Start', n: 1, f: b => `+${nf(b.s)} h` }, { label: 'End', n: 1, f: b => `+${nf(b.e)} h` }, { label: 'Due', n: 1, f: b => `+${b.order.due} h` },
        { label: 'Slack', n: 1, f: b => (b.late ? `Late ${nf(b.e - b.order.due)} h` : `${nf(b.order.due - b.e)} h`), cls: b => (b.late ? 'bad' : b.order.due - b.e < 3 ? 'warn' : 'good') }]} />
    </Card>
  </>;
}

/* ============================ Production · plan against actual ============================ */
const ACT_COL = p => ({ run: p.main, chg: p.base, over: p.warn, start: p.warn, slow: p.soft, wait: p.warn, bd: p.bad });
export function PlanActual({ c, P }) {
  const p = useTones(); const D = useMemo(() => planActual(P.id), [P]); const col = ACT_COL(p); const [pick, setPick] = useState(null);
  const worst = [...D.lines].sort((a, b) => b.drift - a.drift); const top = D.causes[0]; const onTime = D.lines.filter(l => l.drift <= 20).length; const now = c.db.now;
  const hh = h => new Date(now - (24 - h) * 3600e3).toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
  const L = pick ? D.lines.find(l => l.id === pick) : worst[0];
  return <>
    <Stats items={[
      { label: 'Schedule adherence', value: nf((D.actT / D.planT) * 100, 1), unit: '%', sub: `${P.name} · last 24 hours` }, { label: 'Output behind plan', value: nf(D.lost), unit: 't', sub: `${nf(D.actT)} t made of ${nf(D.planT)} t planned` },
      { label: 'Total drift', value: nf(D.drift / 60, 1), unit: 'h', sub: `on ${D.lines.length} lines` }, { label: 'Lines on plan', value: onTime, unit: `of ${D.lines.length}`, sub: 'Drift of 20 min or less' },
      { label: 'Largest cause', value: nf((top.v / D.drift) * 100, 0), unit: '%', sub: top.name }]} />
    <div className="grid g21">
      <Card title={`Planned and actual timeline · ${P.name}`} sub="last 24 hours · upper bar: the plan · lower bar: what the line did · select a line" actions={<Leg items={[['Plan', p.faint], ['Ran', p.main], ['Changeover', p.base], ['Slow', p.soft], ['Overrun, wait, start-up', p.warn], ['Breakdown', p.bad]]} />}>
        <div className="ppx-g2">
          {D.lines.map(l => <React.Fragment key={l.id}><button style={{ fontWeight: 600, textAlign: 'left', color: L.id === l.id ? 'var(--brand)' : undefined, gridRow: 'span 2', fontSize: 11.5 }} onClick={() => setPick(l.id)}>{l.id}</button>
            <div className="tr thin">{l.plan.map((b, i) => <i key={i} style={{ left: `${(b.s / 24) * 100}%`, width: `calc(${((b.e - b.s) / 24) * 100}% - 1px)`, background: b.k === 'chg' ? p.base : p.faint }} title={`Plan · ${b.label} · ${hh(b.s)} to ${hh(b.e)}`} />)}</div>
            <div className="tr">{l.act.map((b, i) => <i key={i} style={{ left: `${(b.s / 24) * 100}%`, width: `calc(${((b.e - b.s) / 24) * 100}% - ${b.e - b.s > 0.3 ? 1 : 0}px)`, background: col[b.k] }} title={`Actual · ${b.label} · ${hh(b.s)} to ${hh(b.e)} · ${fmtDur((b.e - b.s) * 60)}`} />)}</div><div className="gap" /></React.Fragment>)}
          <span /><div className="ax"><span>{hh(0)}</span><span>{hh(6)}</span><span>{hh(12)}</span><span>{hh(18)}</span><span>Now</span></div>
        </div>
      </Card>
      <Finding agent="Planning agent"
        lines={[`${P.name}: the plan lost ${nf(D.drift / 60, 1)} h in 24 hours. ${top.name} gives ${nf((top.v / D.drift) * 100, 0)} % of it.`, `${worst[0].id} has the largest drift: ${fmtDur(worst[0].drift)}, mostly ${DRIFT_CAUSES[worst[0].top[0]].toLowerCase()}.`]}
        facts={[['Output behind plan', `${nf(D.lost)} t`], ['Line with the largest drift', `${worst[0].id} · ${fmtDur(worst[0].drift)}`], ['Second cause', `${D.causes[1].name} · ${fmtDur(D.causes[1].v)}`], ['Orders that move to the next day', `${worst.filter(l => l.drift > 60).length}`]]}
        actions={['Re-plan the next 24 hours', 'Send the drift report to the shift in-charge', 'Add die pre-heat to the changeover checklist']} />
    </div>
    <div className="grid g2">
      <Card title="Output: plan against actual" sub="tonnes · cumulative · last 24 hours" actions={<Leg items={[['Actual', p.main, 1], ['Plan', p.base, 1]]} />}>
        <Chart data={D.cum.map(x => ({ name: hh(x.h), plan: x.plan, act: x.act }))} dec={0} tipDec={1} unit="t" height={230} yWidth={38} series={[{ key: 'plan', name: 'Plan', color: p.base, dash: '5 4' }, { key: 'act', name: 'Actual' }]} />
      </Card>
      <Card title="Where the drift comes from" sub="minutes lost against the plan · all lines"><Rows data={D.causes} dec={0} unit="min" yWidth={150} height={230} colorFn={x => (x.k === 'bd' ? p.bad : p.main)} /></Card>
    </div>
    <div className="grid g21">
      <Card title="Drift by line" sub="minutes against the plan · select a row">
        <Grid rows={worst} onPick={l => setPick(l.id)} on={l => l.id === L.id} cols={[{ label: 'Line', f: l => <b style={{ fontWeight: 600 }}>{l.id}</b> }, { label: 'Product', f: l => l.product }, { label: 'Planned die change', n: 1, f: l => hh(l.planChg) },
          { label: 'Drift', n: 1, f: l => <Bar v={l.drift} max={worst[0].drift} text={fmtDur(l.drift)} color={l.drift > 90 ? 'var(--bad)' : l.drift > 40 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Main cause', f: l => (l.drift ? DRIFT_CAUSES[l.top[0]] : '—') }, { label: 'Lost', n: 1, f: l => `${nf(l.lost)} t` }]} />
      </Card>
      <Card title={`${L.id} · drift by cause`} sub={`${L.product} then ${L.next}`}>
        <Rows data={Object.entries(L.d).map(([k, v]) => ({ name: DRIFT_CAUSES[k], k, v })).sort((a, b) => b.v - a.v)} dec={0} unit="min" yWidth={150} height={180} colorFn={x => (x.k === 'bd' ? p.bad : p.main)} />
        <div className="ppx-note" style={{ marginTop: 6 }}>Total {fmtDur(L.drift)} · {nf(L.lost)} t behind plan · the times come from the line signals, the order comes from Dynamics 365.</div>
      </Card>
    </div>
  </>;
}

/* ============================ Overview · management report of the last shift ============================ */
function lastShift(now) {
  const ist = new Date(now + 5.5 * 3600e3), h = ist.getUTCHours(); const [name, hours, endH, back] = h >= 6 && h < 14 ? ['C', '22:00 to 06:00', 6, 0] : h >= 14 && h < 22 ? ['A', '06:00 to 14:00', 14, 0] : ['B', '14:00 to 22:00', 22, h < 6 ? 1 : 0];
  return { name, hours, date: dDate(now - back * 864e5), i: 'ABC'.indexOf(name), ended: `${String(endH).padStart(2, '0')}:00` };
}
function ShiftReport({ c }) {
  const [P, setP] = usePlant(); const sh = lastShift(c.db.now); const f = SHIFT_F[sh.i]; const [sent, setSent] = useState(false);
  const rows = (P ? [P] : PLANTS).map(x => { const act = r1(x.t * (1 + f * 2), 0), lines = ofType(machines(x.id), 'ext').length + ofType(machines(x.id), 'imm').length, bd = stateCounts(machines(x.id).filter(m => ['ext', 'imm'].includes(m.type))).stop;
    return { ...x, act, pc: (act / x.plan) * 100, oeeS: adj(x.oee, 'oee', f), prev: adj(x.oee, 'oee', SHIFT_F[(sh.i + 2) % 3]), rejS: adj(x.rej, 'rej', f), giveS: adj(x.give, 'give', f), kwhS: adj(x.kwh, 'kwh', f), udtS: adj(x.udt, 'udt', f), lines, bd,
      loss: x.id === 'BEG' ? 'EX-11 gearbox bearing' : x.id === 'ATH' ? 'IMM-021 hydraulic leak' : x.udt > 7 ? 'Changeover overrun' : x.give > 2 ? 'Give-away above spec' : 'Start-up scrap' }; });
  const T = k => rows.reduce((s, x) => s + x[k], 0), W = k => rows.reduce((s, x) => s + x[k] * x.act, 0) / T('act'); const en = energyRows().filter(e => !P || e.id === P.id);
  const act = T('act'), plan = T('plan'), oee = W('oeeS'), prev = W('prev'); const bds = BREAKDOWNS.filter(b => !P || b[0] === P.id); const alerts = ALERTS.filter(a => a.plant && (!P || a.plant === P.id));
  const low = [...rows].sort((a, b) => a.pc - b.pc)[0], hi = [...rows].sort((a, b) => b.oeeS - a.oeeS)[0];
  const dec = [
    ['Approve the repair plan for Begusarai EX-11', 'Gearbox output bearing. The bearing is in stock. Planned repair time 3.5 h. A second bearing must be ordered: lead time 21 days.', '₹4.2 lakh a day of lost output', 'BEG'],
    ['Approve the haul-off correction on Dadra EX-04', 'Weight per metre is 2.6 % above spec for 3 h. The setpoint advisor gives a speed correction of +1.8 %.', '₹38,000 a day of resin', 'DAD'],
    ['Apply the one-compressor rule at Athal when moulding stops', 'Two compressors stayed loaded for 4.5 h with no user of air. The leak load is about 38 kW.', '₹22 lakh a year', 'ATH'],
    ['Release the 90 mm screw and barrel purchase request', 'One set in stock, two needed. Lead time 75 days. Two Haridwar lines pass 20,000 run hours before delivery.', 'Avoids about 9 days of line stop', 'HRD'],
    ['Start the standby chiller at Chennai and clean CH-02', 'ΔT fell to 2.4 °C and the supply left the band. Four extrusion lines have warm vacuum tanks.', 'Protects 4 lines from rejection', 'CHN']].filter(d => !P || d[3] === P.id);
  return <Board noBar>
    <div className="ppx-bar ppx-noprint">
      <div className="ppx-plants"><button className={!P ? 'on' : ''} onClick={() => setP(null)}>Group report</button>{PLANTS.map(x => <button key={x.id} className={P?.id === x.id ? 'on' : ''} onClick={() => setP(x.id)}>{x.name}</button>)}</div>
      <div className="ppx-meta"><button className="btn sm" onClick={() => window.print()}><Printer />Print or save as PDF</button><button className={`btn sm ${sent ? 'done' : 'pri'}`} disabled={sent} onClick={() => setSent(true)}>{sent ? <Check /> : <Send />}{sent ? 'Sent to 14 people' : 'Send to management'}</button></div>
    </div>
    <div className="ppx-doc">
      <div className="eyebrow">PRINCE PIPES AND FITTINGS · MANAGEMENT SHIFT REPORT</div>
      <h1>{P ? `${P.name} plant` : 'All eight plants'} · shift {sh.name}</h1>
      <div className="meta">{sh.date} · {sh.hours} IST · made by the shift report agent at {sh.ended}, 4 minutes after the shift ended · no manual entry · sent to 14 people</div>
      <div className="kp">
        {[['Output', `${nf(act, 0)} t`, `${nf((act / plan) * 100, 0)} % of plan`, act >= plan * 0.97], ['OEE', `${nf(oee)} %`, `${oee >= prev ? '+' : '−'}${nf(Math.abs(oee - prev))} pts against shift ${'ABC'[(sh.i + 2) % 3]}`, oee >= prev], ['Rejection', `${nf(W('rejS'))} %`, 'target 1.5 %', W('rejS') <= 1.5],
          ['Give-away', `${nf(W('giveS'))} %`, 'target 1.2 %', W('giveS') <= 1.2], ['Energy', `${nf(W('kwhS'), 0)} kWh/t`, `best plant ${Math.min(...PLANTS.map(x => x.kwh))}`, W('kwhS') <= 405], ['Unplanned downtime', `${nf(W('udtS'))} %`, 'target 4.5 %', W('udtS') <= 4.5]]
          .map(([l, v, s, ok]) => <div key={l}><span>{l}</span><b>{v}</b><small style={{ color: ok ? 'var(--good)' : 'var(--warn)' }}>{s}</small></div>)}
      </div>
      <h2>1 · Summary</h2>
      <ul>
        <li>The {P ? 'plant' : 'group'} made <b>{nf(act, 0)} t</b> against a plan of {nf(plan, 0)} t ({nf((act / plan) * 100, 0)} %). OEE was <b>{nf(oee)} %</b>.</li>
        {!P && <li><b>{low.name}</b> was the lowest against plan ({nf(low.pc, 0)} %): {low.loss}. <b>{hi.name}</b> had the best OEE ({nf(hi.oeeS)} %).</li>}
        <li>{bds.filter(b => b[3] === 'Open').length} breakdowns are open at the end of the shift, and {bds.filter(b => b[3] === 'Closed').length} were closed in the shift.</li>
        <li>The agents raised {alerts.length} alerts. {dec.length} decisions need management (section 6).</li>
      </ul>
      <h2>2 · Production <small>output against plan, by plant</small></h2>
      <Grid rows={rows} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.name}</b> }, { label: 'Plan', n: 1, f: x => `${x.plan} t` }, { label: 'Actual', n: 1, f: x => `${x.act} t` }, { label: 'Against plan', n: 1, f: x => <Bar v={x.pc} min={80} max={102} text={`${nf(x.pc, 0)} %`} color={x.pc < 92 ? 'var(--bad)' : x.pc < 97 ? 'var(--warn)' : 'var(--good)'} /> },
        { label: 'OEE', n: 1, f: x => `${nf(x.oeeS)} %`, cls: x => (x.oeeS < 68 ? 'bad' : '') }, { label: 'Lines and machines', n: 1, f: x => x.lines }, { label: 'In breakdown', n: 1, f: x => x.bd || '—', cls: x => (x.bd ? 'bad' : 'mut') }, { label: 'Largest loss', f: x => x.loss }]}
        total={P ? null : ['Group', `${nf(plan, 0)} t`, `${nf(act, 0)} t`, `${nf((act / plan) * 100, 0)} %`, `${nf(oee)} %`, T('lines'), T('bd'), '']} />
      <div className="ppx-two">
        <div><h2>3 · Quality</h2>
          <Grid rows={rows} cols={[{ label: 'Plant', f: x => x.name }, { label: 'Rejection', n: 1, f: x => `${nf(x.rejS)} %`, cls: x => (x.rejS > 2.8 ? 'bad' : '') }, { label: 'Give-away', n: 1, f: x => `${nf(x.giveS)} %`, cls: x => (x.giveS > 2 ? 'warn' : '') }, { label: 'Resin given away', n: 1, f: x => `${nf((x.act * x.giveS) / 100, 2)} t` }]} /></div>
        <div><h2>5 · Utility and energy</h2>
          <Grid rows={rows} cols={[{ label: 'Plant', f: x => x.name }, { label: 'Energy', n: 1, f: x => `${nf(x.kwhS, 0)} kWh/t`, cls: x => (x.kwhS > 440 ? 'bad' : '') }, { label: 'Idle energy', n: 1, f: x => `${nf(en.find(e => e.id === x.id).idle)} %` }, { label: 'Peak demand', n: 1, f: x => `${nf(en.find(e => e.id === x.id).mdPct, 0)} %`, cls: x => (en.find(e => e.id === x.id).mdPct > 95 ? 'warn' : '') }]} /></div>
      </div>
      <h2>4 · Maintenance <small>breakdowns of the shift</small></h2>
      {bds.length ? <Grid rows={bds} cols={[{ label: 'Plant', f: b => PLANT[b[0]].name }, { label: 'Machine', f: b => b[1] }, { label: 'Fault', f: b => b[2] }, { label: 'Status', f: b => b[3], cls: b => (b[3] === 'Open' ? 'bad' : 'good') }, { label: 'Stop', n: 1, f: b => `${nf(b[4])} h` }, { label: 'Same fault in 90 days', n: 1, f: b => b[5], cls: b => (b[5] > 2 ? 'warn' : '') }, { label: 'Spare', f: b => b[6], cls: () => 'mut' }]} />
        : <div className="ppx-note">No breakdown in this shift.</div>}
      <h2>6 · Decisions for management <small>prepared by the agents · a person approves each one</small></h2>
      <div className="dec">{dec.length ? dec.map(([t, tx, v]) => <div key={t}><b>{t}</b><span className="val">{v}</span><p>{tx}</p></div>) : <div className="ppx-note">No decision is open for this plant.</div>}</div>
      <h2>7 · Next shift</h2>
      <ul>
        <li>Die and mould changes planned: {P ? Math.max(1, Math.round(P.total / 40)) : 19}. The smart scheduler puts the same product family on the same line.</li>
        <li>PM tasks due: {P ? Math.max(2, Math.round(P.total / 22)) : 38}, placed inside the planned changeovers.</li>
        <li>Watch list: {alerts.slice(0, 4).map(a => `${PLANT[a.plant].name} ${a.m}`).join(' · ') || 'no machine'}.</li>
      </ul>
      <div className="meta" style={{ marginTop: 22, paddingTop: 10, borderTop: '1px solid var(--line)' }}>Sources: machine signals (PLC and controller), energy meters, vibration sensors, Dynamics 365. Demo values. Faclon Labs · Connected Plant.</div>
    </div>
  </Board>;
}

export default { 'kpi-analytics': KpiAnalytics, 'shift-report': ShiftReport };
