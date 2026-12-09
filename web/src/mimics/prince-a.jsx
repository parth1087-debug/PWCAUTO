/* Prince Pipes group boards, part A: Overview and Production.
   App boards (plant picker, stat tiles, charts, machine walls, one agent finding). Data: shared/analytics/prince.js. */
import React, { useMemo, useState } from 'react';
import { PLANTS, PLANT, GROUP, TYPES, STATES, ALERTS, VALUE, DOWNTIME, INVENTORY, FG, ERP, machines, allMachines, scope, ofType, stateCounts, trend, daily, hourly, valueByPlant, share, plan, rng } from '../shared/analytics/prince.js';
import { Seg } from '../components/ui.jsx';
import { Scheduler, PlanActual } from './prince-c.jsx';
import { Board, Card, Tag, Stats, Wall, Grid, Bar, Alerts, StateLeg, Leg, Finding, Chart, Rows, useTones, usePlant, nf, Chips, stateDot } from './prince-ui.jsx';

const inr = v => '₹' + nf(v, 0);
const tone = (v, good, warn, up = true) => ((up ? v >= good : v <= good) ? 'good' : (up ? v >= warn : v <= warn) ? 'warn' : 'bad');
const stCol = s => `var(--${s})`;
/** Colour of a by-plant bar: the selected plant in blue, the others pale. */
const pickCol = (P, p) => d => (P && d.id !== P.id ? p.faint : p.main);
const plantRows = () => PLANTS.map(p => ({ ...p, name: p.name }));
const pct = (a, b) => (b ? (a / b) * 100 : 0);

/* ============================ Overview 1 · group command centre ============================ */
function GroupCommand({ c }) {
  const p = useTones(); const [P, setP] = usePlant(); const S = P || GROUP; const now = c.db.now;
  const list = scope(P?.id), cnt = stateCounts(list.filter(m => ['ext', 'imm', 'cpd', 'other'].includes(m.type)));
  const oee = useMemo(() => daily(now, 30, { v: trend('oee' + (P?.id || ''), S.oee, 30, { drift: 1.4, vol: 0.008 }) }), [now, P]);
  const alerts = ALERTS.filter(a => !P || a.plant === P.id || !a.plant);
  const byType = TYPES.map(t => { const l = list.filter(m => m.type === t.key), s = stateCounts(l); return { ...t, ...s }; }).filter(t => t.total);
  return <Board>
    <Stats items={[
      { label: 'Conversion cost per tonne', value: inr(S.conv), ...(P ? { sub: `Group ${inr(GROUP.conv)}` } : { d: '₹180', sub: 'in a month', good: true }) },
      { label: P ? `${P.name} OEE` : 'Group OEE', value: nf(S.oee), unit: '%', ...(P ? { sub: `Group ${nf(GROUP.oee)} % · target ${GROUP.target} %` } : { d: '1.4 pts', up: true, good: true, sub: `target ${GROUP.target} %` }) },
      { label: 'Production, last 8 hours', value: nf(S.t, 0), unit: 't', sub: `${nf(pct(S.t, S.plan), 0)} % of plan`, good: pct(S.t, S.plan) >= 98 ? true : undefined },
      { label: 'Energy per tonne', value: nf(S.kwh, 0), unit: 'kWh', ...(P ? { sub: `Group ${GROUP.kwh} kWh` } : { d: '2.1 %', good: true, sub: 'in a month' }) },
      { label: 'Unplanned downtime', value: nf(S.udt), unit: '%', ...(P ? { sub: `Group ${nf(GROUP.udt)} %` } : { d: '0.4 pts', up: true, good: false, sub: 'in a month' }) },
      { label: 'Give-away above spec', value: nf(S.give), unit: '%', ...(P ? { sub: `Group ${nf(GROUP.give)} %` } : { d: '0.3 pts', good: true, sub: 'in a month' }) }]} />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.35fr) minmax(0,1fr)' }}>
      <Card title="OEE by plant" sub="% · last 8 hours" actions={<Leg items={[[`Target ${GROUP.target} %`, p.axis, 1]]} />}>
        <Chart data={PLANTS.map(x => ({ name: x.short, tip: x.name, v: x.oee, id: x.id }))} dec={0} tipDec={1} unit="%" height={262} yDomain={[50, 80]} ticks={[50, 60, 70, 80]} barSize={26} yWidth={34}
          refs={[{ y: GROUP.target }]} colorFn={d => { const s = tone(d.v, 72, 68); return P && d.id !== P.id ? p.faint : s === 'good' ? p.good : s === 'warn' ? p.warn : p.bad; }} series={[{ key: 'v', name: 'OEE', type: 'bar' }]} />
      </Card>
      <Card title="Plant scorecard" sub="select a plant to see it on every board">
        <Grid rows={PLANTS} onPick={x => setP(P?.id === x.id ? null : x.id)} on={x => P?.id === x.id} cols={[
          { label: 'Plant', f: x => <><span className="dotc" style={{ background: stCol(tone(x.oee, 72, 68)), marginRight: 8 }} />{x.name}</> },
          { label: 'Machines', n: 1, k: 'total', cls: () => 'mut' },
          { label: 'OEE', n: 1, f: x => <Bar v={x.oee} min={50} max={80} text={`${nf(x.oee)} %`} color={stCol(tone(x.oee, 72, 68))} /> },
          { label: 'kWh/t', n: 1, k: 'kwh' }, { label: 'Unplanned', n: 1, f: x => `${nf(x.udt)} %`, cls: x => (x.udt > 9 ? 'bad' : '') },
          { label: 'PM done', n: 1, f: x => `${x.pm} %`, cls: x => (x.pm < 85 ? 'bad' : '') }]} />
      </Card>
      <Card title="Agent alerts" sub={P ? P.name : 'all plants'} actions={<Tag c="line">{alerts.length} open</Tag>}><Alerts items={alerts.slice(0, 5)} /></Card>
    </div>
    <div className="grid g3">
      <Card title={`OEE trend · ${P ? P.name : 'group'}`} sub="% · 30 days">
        <Chart data={oee} x="t" time dec={0} tipDec={1} unit="%" yWidth={34} refs={[{ y: GROUP.target, label: 'Target' }]} series={[{ key: 'v', name: 'OEE' }]} />
      </Card>
      <Card title="Output against plan" sub="t per hour · last 8 hours" actions={<Leg items={[['Actual', p.main], ['Plan', p.axis, 1]]} />}>
        <Chart data={hourly(P?.id, c.db.now)} dec={0} tipDec={1} unit="t" yWidth={34} barSize={22} series={[{ key: 'act', name: 'Actual', type: 'bar' }, { key: 'plan', name: 'Plan', color: p.axis, dash: '4 3', width: 1.5 }]} />
      </Card>
      <Card title="Machines now" sub={`${list.length} machines · ${cnt.stop} production machines in breakdown`}>
        <Grid rows={byType} cols={[{ label: 'Asset type', k: 'label' }, { label: 'Total', n: 1, k: 'total', cls: () => 'mut' }, { label: 'Running', n: 1, f: x => <Bar v={x.run} max={x.total} color="var(--good)" /> },
          { label: 'Idle', n: 1, f: x => x.idle + x.stby }, { label: 'Stop', n: 1, f: x => x.stop || '—', cls: x => (x.stop ? 'bad' : 'mut') }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Overview 2 · plants and machines ============================ */
function PlantsMachines() {
  const [P, setP] = usePlant(); const all = scope(P?.id), cnt0 = stateCounts(all);
  const [types, setTypes] = useState([]); const [states, setStates] = useState([]); const [q, setQ] = useState('');
  const byType = types.length ? all.filter(m => types.includes(m.type)) : all;
  const list = byType.filter(m => (!states.length || states.includes(m.state)) && (!q || `${m.id} ${m.name} ${m.sub} ${m.product || ''}`.toLowerCase().includes(q.toLowerCase())));
  const cnt = stateCounts(byType), shown = stateCounts(list);
  const cell = (x, t) => { const l = machines(x.id).filter(m => m.type === t); return l.length ? <span>{l.filter(m => m.state === 'run').length}<span className="mut"> / {l.length}</span></span> : <span className="mut">—</span>; };
  const groups = P ? [...TYPES.filter(t => t.key !== 'water').map(t => ({ title: t.label, list: list.filter(m => m.type === t.key) })).slice(0, 4), ...['Chiller', 'Cooling tower', 'Pump'].map(s => ({ title: s + 's', list: ofType(list, 'water', s) })), { title: 'Compressors', list: ofType(list, 'air') }]
    : PLANTS.map(x => ({ title: `${x.name} · ${x.place}`, list: list.filter(m => m.plant === x.id) }));
  const filtered = types.length || states.length || q;
  return <Board meta="Run state from machine relays · 1 s">
    <Stats items={[
      { label: 'Machines connected', value: nf(all.length, 0), sub: P ? `${P.name}, ${P.place}` : '8 plants' }, { label: 'Running now', value: nf(cnt0.run, 0), sub: `${nf(pct(cnt0.run, cnt0.total), 0)} % of all machines` },
      { label: 'Breakdown', value: cnt0.stop, sub: 'work order open for each' }, { label: 'Changeover', value: cnt0.chg, sub: 'die or mould change' },
      { label: 'Planned stop', value: cnt0.pm, sub: 'PM or no plan' }, { label: 'Idle and standby', value: cnt0.idle + cnt0.stby, sub: 'utilities on standby rotation' }]} />
    <Card title="Machines by plant and asset type" sub="running / installed · select a plant">
      <Grid rows={PLANTS} onPick={x => setP(P?.id === x.id ? null : x.id)} on={x => P?.id === x.id}
        cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.name}</b> }, { label: 'Location', k: 'place', cls: () => 'mut' }, ...TYPES.map(t => ({ label: t.label, n: 1, f: x => cell(x, t.key) })), { label: 'Total', n: 1, f: x => <b>{x.total}</b> }]}
        total={['Eight plants', '', GROUP.ext, GROUP.imm, GROUP.cpd, GROUP.other, GROUP.water, GROUP.air, GROUP.machines]} />
    </Card>
    <Card title={P ? `${P.name} · every machine` : 'Every machine in the group'} sub={`${nf(list.length, 0)} of ${nf(all.length, 0)} machines shown · ${shown.run} running · select a tile for the status start and the elapsed time`}
      actions={filtered ? <button className="btn sm" onClick={() => { setTypes([]); setStates([]); setQ(''); }}>Clear filters</button> : null}>
      <div className="ppx-filters" style={{ marginBottom: 14 }}>
        <Chips label="Machine type" value={types} onChange={setTypes} items={TYPES.map(t => ({ k: t.key, label: t.label, n: all.filter(m => m.type === t.key).length })).filter(t => t.n)} />
        <div className="ppx-chips" style={{ justifyContent: 'space-between' }}>
          <Chips label="Status" value={states} onChange={setStates} items={['run', 'idle', 'stop', 'pm', 'chg', 'stby'].map(k => ({ k, label: STATES[k], n: cnt[k], dot: stateDot(k) })).filter(t => t.n)} />
          <input className="ppx-find" placeholder="Find a machine or product" value={q} onChange={e => setQ(e.target.value)} aria-label="Find a machine" />
        </div>
      </div>
      <Wall groups={groups} />
    </Card>
  </Board>;
}

/* ============================ Overview 3 · cost of operations ============================ */
function CostOfOperations({ c }) {
  const p = useTones(); const [P] = usePlant(); const S = P || GROUP;
  const vp = valueByPlant(), all = VALUE.flatMap(v => v.items), tot = all.reduce((s, i) => s + i[1], 0), done = all.reduce((s, i) => s + i[2], 0);
  const f = P ? vp.find(x => x.id === P.id).v / tot : 1;
  const months = useMemo(() => trend('conv' + (P?.id || ''), S.conv, 12, { drift: -540, vol: 0.006, dec: 0 }).map((v, i) => ({ name: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i], v })), [P]);
  return <Board meta="Financial year to date">
    <Stats items={[
      { label: 'Conversion cost per tonne', value: inr(S.conv), sub: P ? `Group ${inr(GROUP.conv)}` : 'in a month', ...(P ? {} : { d: '₹180', good: true }) },
      { label: 'Saving identified', value: '₹' + nf(tot * f), unit: 'crore a year', sub: P ? P.name : '8 plants' },
      { label: 'Saving realised', value: '₹' + nf(done * f), unit: 'crore', sub: `${nf(pct(done, tot), 0)} % of identified` },
      { label: 'Actions open', value: Math.round(146 * f), sub: `${Math.round(38 * f)} wait for approval` },
      { label: 'Best plant on cost', value: 'Haridwar', sub: `${inr(PLANT.HRD.conv)} per tonne` }]} />
    <Card title="Where the cost of operations leaks" sub="₹ crore a year · identified against realised" actions={<Leg items={[['Realised', p.main], ['Identified', p.soft]]} />}>
      <div className="ppx-val">{VALUE.map(h => { const s = h.items.reduce((a, i) => a + i[1], 0) * f; return <div key={h.head}>
        <h4>{h.head}</h4><div className="sub">{h.sub}</div><div className="big">₹{nf(s)}<small>crore a year</small></div>
        {h.items.map(([l, v, d]) => <div className="it" key={l}><span>{l}</span><b style={{ fontVariantNumeric: 'tabular-nums' }}>₹{nf(v * f)}</b>
          <div className="b" style={{ background: p.soft, width: `${(v / 11.8) * 100}%` }}><i style={{ width: `${(d / v) * 100}%`, background: p.main }} /></div></div>)}</div>; })}</div>
    </Card>
    <div className="grid g3">
      <Card title="Saving by plant" sub="₹ crore a year" actions={<Leg items={[['Identified', p.soft], ['Realised', p.main]]} />}>
        <Rows data={vp} dec={1} unit="crore" yWidth={84} height={250} barSize={9} series={[{ key: 'v', name: 'Identified', color: p.soft }, { key: 'done', name: 'Realised' }]} />
      </Card>
      <Card title="Conversion cost by plant" sub="₹ per tonne">
        <Chart data={PLANTS.map(x => ({ name: x.short, tip: x.name, v: x.conv, id: x.id }))} dec={0} unit="₹/t" height={250} yDomain={[8000, 11000]} ticks={[8000, 9000, 10000, 11000]} barSize={24} refs={[{ y: GROUP.conv, label: 'Group', pos: 'insideTopLeft' }]} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'Conversion cost', type: 'bar' }]} />
      </Card>
      <Finding agent="Cost agent"
        lines={[P ? `${P.name}: give-away and unplanned downtime are the two largest leaks.` : 'Give-away and unplanned downtime are 47 % of the saving identified.', 'Begusarai and Dadra hold the largest gap to the best plant.']}
        facts={[['Largest lever', 'Give-away above spec'], ['Largest gap to best plant', `Begusarai ${inr(PLANT.BEG.conv - PLANT.HRD.conv)} per tonne`], ['Conversion cost, 12 months', `${inr(months[0].v)} to ${inr(S.conv)}`]]}
        actions={['Open the give-away board', 'Send to plant heads', 'Add to the monthly review']} />
    </div>
    <Card title={`Conversion cost per tonne · ${P ? P.name : 'group'}`} sub="₹ per tonne · 12 months"><Chart data={months} dec={0} unit="₹/t" height={190} yWidth={54} series={[{ key: 'v', name: 'Conversion cost' }]} /></Card>
  </Board>;
}

/* ============================ Production 1 · OEE and output ============================ */
function ProdOee({ c }) {
  const p = useTones(); const [P] = usePlant(); const S = P || { ...GROUP, avail: 87.6, perf: 83.2, qual: 97.7 }; const now = c.db.now;
  const oee = useMemo(() => daily(now, 30, { v: trend('oee' + (P?.id || ''), S.oee, 30, { drift: 1.4, vol: 0.008 }), a: trend('av' + (P?.id || ''), S.avail, 30, { drift: 0.9, vol: 0.006 }) }), [now, P]);
  const slow = ofType(scope(P?.id), 'ext').filter(m => m.state === 'run' && m.speedPct < 92).length;
  const shifts = ['A', 'B', 'C'].map((s, i) => { const r = rng('sh' + s + (P?.id || '')); return { name: 'Shift ' + s, oee: +(S.oee + [0.9, 0, -1.6][i] + r()).toFixed(1), t: Math.round(S.t * [1.03, 1, 0.95][i]) }; });
  return <Board>
    <Stats items={[
      { label: 'OEE', value: nf(S.oee), unit: '%', sub: `Target ${GROUP.target} %` }, { label: 'Availability', value: nf(S.avail), unit: '%', sub: 'Run time of planned time' },
      { label: 'Performance', value: nf(S.perf), unit: '%', sub: 'Speed against golden run' }, { label: 'Quality', value: nf(S.qual), unit: '%', sub: 'Good output of total' },
      { label: 'Output against plan', value: nf(pct(S.t, S.plan), 0), unit: '%', sub: `${nf(S.t, 0)} of ${nf(S.plan, 0)} t` }, { label: 'Lines below rated speed', value: slow, sub: 'below 92 % of golden run' }]} />
    <div className="grid g21">
      <Card title="Availability, performance and quality by plant" sub="% · last 8 hours" actions={<Leg items={[['Availability', p.main], ['Performance', p.soft], ['Quality', p.base]]} />}>
        <Chart data={PLANTS.map(x => ({ name: x.name, a: x.avail, pf: x.perf, q: x.qual }))} dec={0} tipDec={1} unit="%" height={250} yDomain={[70, 100]} ticks={[70, 80, 90, 100]} barSize={13} yWidth={34}
          series={[{ key: 'a', name: 'Availability', type: 'bar' }, { key: 'pf', name: 'Performance', type: 'bar', color: p.soft }, { key: 'q', name: 'Quality', type: 'bar', color: p.base }]} />
      </Card>
      <Finding agent="Production agent"
        lines={['Begusarai OEE is 66.1 %: EX-11 stopped 2.1 h and two lines run below rated speed.', 'The shift can still recover 3.2 t if EX-07 and EX-19 return to the golden-run speed.']}
        facts={[['EX-11', 'Gearbox bearing · work order open'], ['EX-07 and EX-19', '86 % and 88 % of golden speed'], ['Recoverable this shift', '3.2 t']]}
        actions={['Send speed setpoints to the shift', 'Open the extrusion lines', 'Add to the shift report']} />
    </div>
    <div className="grid g3">
      <Card title="Output against plan" sub="t per hour · last 8 hours" actions={<Leg items={[['Actual', p.main], ['Plan', p.axis, 1]]} />}>
        <Chart data={hourly(P?.id, c.db.now)} dec={0} tipDec={1} unit="t" yWidth={34} barSize={22} series={[{ key: 'act', name: 'Actual', type: 'bar' }, { key: 'plan', name: 'Plan', color: p.axis, dash: '4 3', width: 1.5 }]} />
      </Card>
      <Card title="Downtime by reason" sub="hours · last 7 days"><Rows data={share(DOWNTIME, P?.id)} dec={0} unit="h" yWidth={158} height={224} /></Card>
      <Card title="OEE and availability" sub="% · 30 days" actions={<Leg items={[['OEE', p.main, 1], ['Availability', p.base, 1]]} />}>
        <Chart data={oee} x="t" time dec={0} tipDec={1} unit="%" yWidth={34} series={[{ key: 'v', name: 'OEE' }, { key: 'a', name: 'Availability', color: p.base }]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="OEE by shift" sub="% · last three shifts"><Chart data={shifts} dec={0} tipDec={1} unit="%" height={180} yDomain={[50, 80]} ticks={[50, 60, 70, 80]} barSize={38} yWidth={34} refs={[{ y: GROUP.target, label: 'Target' }]} series={[{ key: 'oee', name: 'OEE', type: 'bar' }]} /></Card>
      <Card title="Plan against actual by plant" sub="t · last 8 hours" actions={<Leg items={[['Actual', p.main], ['Plan', p.base]]} />}>
        <Chart data={PLANTS.map(x => ({ name: x.short, tip: x.name, t: x.t, plan: x.plan }))} dec={0} unit="t" height={180} barSize={15} yWidth={34} series={[{ key: 't', name: 'Actual', type: 'bar' }, { key: 'plan', name: 'Plan', type: 'bar', color: p.base }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Production 2 · extrusion lines ============================ */
function ExtrusionLines() {
  const p = useTones(); const [P] = usePlant(); const lines = ofType(scope(P?.id), 'ext'), cnt = stateCounts(lines), run = lines.filter(m => m.state === 'run');
  const avg = run.reduce((s, m) => s + m.speedPct, 0) / (run.length || 1), slow = run.filter(m => m.speedPct < 92).sort((a, b) => a.speedPct - b.speedPct);
  const rate = run.reduce((s, m) => s + m.rate * m.speedPct / 100, 0);
  const groups = P ? [{ title: P.name, list: lines }] : PLANTS.filter(x => x.ext).map(x => ({ title: x.name, list: ofType(machines(x.id), 'ext') }));
  const byPlant = PLANTS.filter(x => x.ext).map(x => { const l = ofType(machines(x.id), 'ext').filter(m => m.state === 'run'); return { name: x.short, tip: x.name, id: x.id, v: +(l.reduce((s, m) => s + m.speedPct, 0) / l.length).toFixed(1) }; });
  return <Board only="ext" meta="Haul-off encoder and cutter relay · 1 s">
    <Stats items={[
      { label: 'Lines running', value: cnt.run, unit: `of ${lines.length}`, sub: `${cnt.chg} in die change · ${cnt.stop} in breakdown` }, { label: 'Speed against golden run', value: nf(avg), unit: '%', sub: 'Average of running lines' },
      { label: 'Slow lines', value: slow.length, sub: 'below 92 % of golden run' }, { label: 'Output now', value: nf(rate / 1000), unit: 't/h', sub: 'Counted at the cutter' },
      { label: 'Die changes today', value: Math.round(lines.length * 0.14), sub: 'Average 96 min · best 74 min' }]} />
    <Card title={`Extrusion lines · ${P ? P.name : '7 plants'}`} sub={`${lines.length} lines · select a tile`} actions={<StateLeg />}><Wall groups={groups} /></Card>
    <div className="grid g21">
      <Card title="Slow lines · the shift can still recover" sub="running lines below 92 % of the golden-run speed">
        <Grid rows={slow} max={8} cols={[{ label: 'Plant', f: m => PLANT[m.plant].name }, { label: 'Line', k: 'id' }, { label: 'Product', k: 'product' },
          { label: 'Speed', n: 1, f: m => `${nf(m.gold * m.speedPct / 100)} m/min` }, { label: 'Golden run', n: 1, f: m => `${nf(m.gold)} m/min` },
          { label: 'Against golden', n: 1, f: m => <Bar v={m.speedPct} min={70} max={100} text={`${m.speedPct} %`} color={m.speedPct < 89 ? 'var(--bad)' : 'var(--warn)'} /> },
          { label: 'Lost', n: 1, f: m => `${nf(m.rate * (100 - m.speedPct) / 100, 0)} kg/h` }]} />
      </Card>
      <Finding agent="Extrusion agent"
        lines={[`${slow.length} lines run below the speed of their golden run.`, 'Haridwar EX-03 is slow because the screen pack is choking. The others have no fault: the speed setpoint is low.']}
        facts={[['Lost output now', `${nf(slow.reduce((s, m) => s + m.rate * (100 - m.speedPct) / 100, 0), 0)} kg/h`], ['Golden run', 'Best 8 h run of the same product and die'], ['Next die change', 'Kolhapur EX-06 · 47 min left']]}
        actions={['Send speed setpoints', 'Plan the screen change on EX-03']} />
    </div>
    <div className="grid g2">
      <Card title="Speed against golden run by plant" sub="% · running lines"><Chart data={byPlant} dec={0} tipDec={1} unit="%" height={190} yDomain={[80, 100]} ticks={[80, 85, 90, 95, 100]} barSize={26} yWidth={34} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'Speed', type: 'bar' }]} /></Card>
      <Card title="Lines by product family" sub="running lines"><Rows data={Object.entries(run.reduce((a, m) => { const k = m.product.split(' ')[0]; a[k] = (a[k] || 0) + 1; return a; }, {})).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v)} dec={0} unit="lines" yWidth={70} height={190} /></Card>
    </div>
  </Board>;
}

/* ============================ Production 3 · injection moulding ============================ */
function Moulding() {
  const p = useTones(); const [P0] = usePlant(); const P = P0 && P0.imm ? P0 : null;
  const list = ofType(scope(P?.id), 'imm'), cnt = stateCounts(list), run = list.filter(m => m.state === 'run');
  const avg = run.reduce((s, m) => s + m.cyclePct, 0) / (run.length || 1), drift = run.filter(m => m.cyclePct > 103 || m.coolPct > 104).sort((a, b) => b.coolPct - a.coolPct);
  const groups = P ? [{ title: P.name, list }] : PLANTS.filter(x => x.imm).map(x => ({ title: x.name, list: ofType(machines(x.id), 'imm') }));
  const phase = [{ name: 'Golden shot', a: 1.1, b: 2.4, cl: 14.0, o: 6.5 }, { name: 'IMM-014 now', a: 1.1, b: 2.4, cl: 16.5, o: 6.6 }, { name: 'IMM-022', a: 1.0, b: 1.9, cl: 11.8, o: 5.4 }, { name: 'IMM-031', a: 1.3, b: 3.1, cl: 21.0, o: 9.8 }];
  return <Board only="imm" meta="Mould close, barrel forward and injection relays · every shot">
    <Stats items={[
      { label: 'Machines running', value: cnt.run, unit: `of ${list.length}`, sub: `${cnt.chg} in mould change · ${cnt.stop} in breakdown` }, { label: 'Cycle against golden shot', value: nf(avg), unit: '%', sub: 'Average of running machines' },
      { label: 'Machines with drift', value: drift.length, sub: 'cycle or cooling above golden' }, { label: 'Shots this shift', value: nf(run.length * 590 / 1000, 1), unit: 'thousand', sub: 'Counted at mould close' },
      { label: 'Moulds above 85 % life', value: list.filter(m => m.life > 85).length, sub: 'change by shot life' }]} />
    <Card title={`Injection moulding · ${P ? P.name : '4 plants'}`} sub={`${list.length} machines · select a tile`} actions={<StateLeg />}><Wall groups={groups} /></Card>
    <div className="grid g21">
      <Card title="Phase split of the shot" sub="seconds · Haridwar, 110 mm tee mould" actions={<Leg items={[['Nozzle approach', p.base], ['Injection', p.soft], ['Hold and cooling', p.main], ['Mould open', p.faint]]} />}>
        <Chart data={phase} dec={0} tipDec={1} unit="s" height={212} barSize={34} yWidth={30} series={[{ key: 'a', name: 'Nozzle approach', type: 'bar', stack: 's', color: p.base }, { key: 'b', name: 'Injection', type: 'bar', stack: 's', color: p.soft },
          { key: 'cl', name: 'Hold and cooling', type: 'bar', stack: 's' }, { key: 'o', name: 'Mould open', type: 'bar', stack: 's', color: p.faint }]} />
      </Card>
      <Finding agent="Moulding agent"
        lines={['Haridwar IMM-014: cooling time is 18 % above the golden shot.', 'Longer cooling means the process is slipping. Mould-open time did not change, so the ejector and the operator are not the cause.']}
        facts={[['Cause', 'Mould water 3 °C above set'], ['Lost shots', '9 per hour'], ['IMM-037', 'Mould at 92 % of rated shots']]}
        actions={['Raise a check on chiller CH-05', 'Slot the mould change', 'Add to the shift report']} />
    </div>
    <div className="grid g2">
      <Card title="Machines with drift" sub="cooling and cycle time against the golden shot of the same mould">
        <Grid rows={drift} max={7} cols={[{ label: 'Plant', f: m => PLANT[m.plant].name }, { label: 'Machine', k: 'id' }, { label: 'Mould', k: 'mould' }, { label: 'Golden', n: 1, f: m => `${m.gold} s` },
          { label: 'Cycle', n: 1, f: m => `${m.cyclePct} %`, cls: m => (m.cyclePct > 106 ? 'bad' : '') }, { label: 'Cooling', n: 1, f: m => `${m.coolPct} %`, cls: m => (m.coolPct > 110 ? 'bad' : m.coolPct > 104 ? 'warn' : '') }]} />
      </Card>
      <Card title="Mould life used" sub="% of rated shots · highest ten">
        <Rows data={[...list].sort((a, b) => b.life - a.life).slice(0, 10).map(m => ({ name: `${PLANT[m.plant].short} ${m.id}`, v: m.life }))} dec={0} unit="%" yWidth={104} height={236} refs={[{ x: 90, label: 'Change at 90 %', color: p.bad }]} colorFn={d => (d.v >= 90 ? p.bad : p.main)} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Production 4 · CPD mixers ============================ */
function CpdMixers() {
  const p = useTones(); const [P] = usePlant(); const list = ofType(scope(P?.id), 'cpd'), cnt = stateCounts(list), run = list.filter(m => m.state === 'run');
  const avg = run.reduce((s, m) => s + m.batchPct, 0) / (run.length || 1);
  const groups = P ? [{ title: P.name, list }] : PLANTS.map(x => ({ title: x.name, list: ofType(machines(x.id), 'cpd') }));
  const r = rng('cpd-b'); const batches = Array.from({ length: 24 }, (_, i) => ({ name: String(i + 1), v: +(13.4 + r() * 0.8 + (i > 13 ? 1.3 + (i - 13) * 0.05 : 0)).toFixed(1) }));
  const grades = [['uPVC pressure', 13.5, 13.9], ['SWR', 12.8, 13.3], ['CPVC', 15.2, 16.1], ['Casing', 13.0, 13.2], ['Fitting compound', 14.1, 14.8], ['Agri', 12.6, 12.9]].map(([name, g, v]) => ({ name, g, v }));
  return <Board meta="Intake valve, heating relay, cooling relay, discharge valve · every batch">
    <Stats items={[
      { label: 'Mixer sets running', value: cnt.run, unit: `of ${list.length}`, sub: `${cnt.pm} in planned stop` }, { label: 'Batch time against golden', value: nf(avg), unit: '%', sub: 'Charge to discharge' },
      { label: 'Batches today', value: nf(list.reduce((s, m) => s + m.batches, 0), 0), sub: '500 kg resin for each batch' }, { label: 'Hours of blend ahead', value: nf(P ? 3.4 : 3.1), unit: 'h', sub: 'Against the extrusion plan' },
      { label: 'Energy', value: nf(list.reduce((s, m) => s + m.kwht, 0) / list.length, 0), unit: 'kWh/t', sub: 'Compounded' }]} />
    <Card title={`CPD hot mixer and cooler sets · ${P ? P.name : '8 plants'}`} sub={`${list.length} sets · select a tile`} actions={<StateLeg keys={['run', 'idle', 'pm']} />}><Wall groups={groups} /></Card>
    <div className="grid g21">
      <Card title="Batch time · Telangana CPD-03" sub="minutes · last 24 batches" actions={<Leg items={[['Golden batch 13.5 min', p.axis, 1]]} />}>
        <Chart data={batches} dec={0} tipDec={1} unit="min" height={212} yDomain={[12, 17]} ticks={[12, 13, 14, 15, 16, 17]} barSize={12} yWidth={30} refs={[{ y: 13.5 }]} colorFn={d => (d.v > 14.6 ? p.warn : p.main)} series={[{ key: 'v', name: 'Batch time', type: 'bar' }]} />
      </Card>
      <Finding agent="CPD agent"
        lines={['Telangana CPD-03: batch time is 12 % above the golden batch for 10 batches.', 'The heating step is slow. Cooling and discharge are normal.']}
        facts={[['Heating step', '7.9 min against 6.4 min'], ['Likely cause', 'Worn mixer blade or low fill'], ['Effect', '2 batches less in a shift']]}
        actions={['Raise a blade check', 'Move one batch to CPD-02']} />
    </div>
    <div className="grid g2">
      <Card title="Batch time by grade" sub="minutes · this week against the golden batch" actions={<Leg items={[['This week', p.main], ['Golden batch', p.base]]} />}>
        <Chart data={grades} dec={0} tipDec={1} unit="min" height={190} yDomain={[10, 17]} barSize={15} yWidth={30} series={[{ key: 'v', name: 'This week', type: 'bar' }, { key: 'g', name: 'Golden batch', type: 'bar', color: p.base }]} />
      </Card>
      <Card title="Batches by plant" sub="today"><Chart data={PLANTS.map(x => ({ name: x.short, tip: x.name, id: x.id, v: ofType(machines(x.id), 'cpd').reduce((s, m) => s + m.batches, 0) }))} dec={0} unit="batches" height={190} barSize={24} yWidth={34} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'Batches', type: 'bar' }]} /></Card>
    </div>
  </Board>;
}

/* ============================ Production 5 · planning, inventory and ERP ============================ */
const PLAN_TABS = [{ id: 'sched', label: 'Smart scheduler' }, { id: 'drift', label: 'Plan against actual' }, { id: 'stock', label: 'Inventory and ERP' }];
function Planning({ c }) {
  const p = useTones(); const [P0] = usePlant(); const P = P0 && P0.ext ? P0 : PLANT.HRD; const rows = useMemo(() => plan(P.id), [P]);
  const f = P0 ? P0.t / GROUP.t : 1; const [tab, setTab] = useState('sched');
  return <Board only="ext" meta="Orders and stock from Dynamics 365 · times from the lines">
    <div className="ppx-bar"><Seg value={tab} options={PLAN_TABS} onChange={setTab} />{!(P0 && P0.ext) && <span className="ppx-note">Shown for {P.name}. Select a plant with extrusion lines to change it.</span>}</div>
    {tab === 'sched' && <Scheduler c={c} P={P} />}
    {tab === 'drift' && <PlanActual c={c} P={P} />}
    {tab === 'stock' && <>
    <Stats items={[
      { label: 'Plan adherence', value: nf(pct(P.t, P.plan), 0), unit: '%', sub: `${P.name} · last 8 hours` }, { label: 'Die changes in 24 h', value: rows.length - 2, sub: `${rows.filter(x => x.die !== 'Ready').length} dies not ready` },
      { label: 'Changeover time planned', value: nf(rows.reduce((s, x) => s + x.chg, 0) / 60, 1), unit: 'h', sub: 'AI sequence saves 3.4 h' }, { label: 'Resin cover', value: nf(INVENTORY[0][3]), unit: 'days', sub: 'Minimum 7 days' },
      { label: 'ERP entries posted', value: nf(pct(ERP.reduce((s, e) => s + e[2], 0), ERP.reduce((s, e) => s + e[1], 0)), 1), unit: '%', sub: 'Posted without re-typing' }]} />
    <div className="grid g21">
      <Card title={`Line schedule · ${P.name}`} sub="next 24 hours · product now, die change, next product" actions={<Leg items={[['Runs now', p.main], ['Die change', p.warn], ['Next product', p.soft]]} />}>
        <div className="ppx-gantt">
          {rows.map(x => { const a = (x.inH / 24) * 100, w = (x.chg / 60 / 24) * 100; return <React.Fragment key={x.id}><b style={{ fontWeight: 600 }}>{x.id}</b>
            <div className="tr" title={`${x.id}: ${x.now} for ${x.inH} h, die change ${x.chg} min, then ${x.next}`}>
              <i style={{ left: 0, width: `${a}%`, background: p.main, opacity: 0.85 }} /><i style={{ left: `${a}%`, width: `${w}%`, background: p.warn }} /><i style={{ left: `${a + w}%`, right: 0, background: p.soft }} />
              <span style={{ left: 0, color: '#fff', display: a > 22 ? undefined : 'none' }}>{x.now}</span><span style={{ left: `${a + w}%`, display: a + w < 72 ? undefined : 'none' }}>{x.next}</span></div></React.Fragment>; })}
          <span /><div className="ax"><span>Now</span><span>+6 h</span><span>+12 h</span><span>+18 h</span><span>+24 h</span></div>
        </div>
      </Card>
      <Finding agent="Planning agent"
        lines={[`${P.name}: one change of sequence removes two die changes in the next 24 hours.`, 'The agent ranks each option by contribution, die availability, changeover time and power cost of the line.']}
        facts={[['Changeover time saved', '3.4 h'], ['Extra output', '2.1 t'], ['Dies to release from repair', `${rows.filter(x => x.die !== 'Ready').length}`]]}
        actions={['Push the plan to Dynamics 365', 'Send to the planning head', 'Show the other options']} />
    </div>
    <div className="grid g2">
      <Card title="Die changes planned" sub={`${P.name} · next 24 hours`}>
        <Grid rows={rows.filter(x => x.inH < 21)} max={7} cols={[{ label: 'Line', k: 'id' }, { label: 'Next product', k: 'next' }, { label: 'In', n: 1, f: x => `${x.inH} h` }, { label: 'Changeover', n: 1, f: x => `${x.chg} min`, cls: x => (x.chg > 140 ? 'warn' : '') },
          { label: 'Die', f: x => x.die, cls: x => (x.die === 'Ready' ? 'good' : 'bad') }]} />
      </Card>
      <Card title="Raw material cover" sub={`days of stock · ${P0 ? P0.name : 'group'}`}>
        <Rows data={INVENTORY.map(([name, , , d]) => ({ name, v: +(d * (P0 ? 0.85 + (name.length % 5) / 12 : 1)).toFixed(1) }))} dec={0} unit="days" yWidth={150} height={214} refs={[{ x: 7, color: p.bad }]} colorFn={d => (d.v < 7 ? p.bad : p.main)} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Finished goods stock" sub={`tonnes and days of sales · ${P0 ? P0.name : 'group'}`}>
        <Grid rows={FG} cols={[{ label: 'Family', f: x => x[0] }, { label: 'Stock', n: 1, f: x => `${nf(x[1] * f, 0)} t` }, { label: 'Days of sales', n: 1, f: x => <Bar v={x[2]} max={35} color={x[2] > 28 ? 'var(--warn)' : 'var(--brand)'} /> }]} />
      </Card>
      <Card title="Posted to Dynamics 365 today" sub="entries made by the system · no re-typing">
        <Grid rows={ERP} cols={[{ label: 'Entry', f: x => x[0] }, { label: 'Made', n: 1, f: x => Math.round(x[1] * f) }, { label: 'Posted', n: 1, f: x => Math.round(x[2] * f) }, { label: 'Waiting', n: 1, f: x => Math.round(x[1] * f) - Math.round(x[2] * f) || '—', cls: x => (x[1] - x[2] ? 'warn' : 'mut') }]} />
      </Card>
    </div>
    </>}
  </Board>;
}

export default { 'group-command': GroupCommand, 'plants-machines': PlantsMachines, 'cost-of-operations': CostOfOperations, 'prod-oee': ProdOee, 'extrusion-lines': ExtrusionLines, 'moulding-machines': Moulding, 'cpd-mixers': CpdMixers, 'production-planning': Planning };
