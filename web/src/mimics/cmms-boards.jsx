/* Smart CMMS: boards. work-orders · asset-register · pm-statutory · reliability · spares · tpm-jh · tpm-losses · shift-logbook · skills-tools
   App boards (tiles, charts, tables, one agent finding), built on the textiles board components. Data: shared/analytics/cmms-boards.js. */
import React, { useMemo, useState } from 'react';
import { QrCode, FileText } from 'lucide-react';
import { Card, Tag } from '../components/ui.jsx';
import { workOrders, ESCALATION, REGISTER, HISTORY, pmPlan, reliability, SPARES, spares, JH_STEPS, ABN_TYPES, tpmJh, LOSSES16, tpmLosses, WHY, logbook, SKILLS, TECHS, TOOLS, STAGES } from '../shared/analytics/cmms-boards.js';
import { Css, Tiles, Leg, Finding, Chart, Rows, HeatMap, Table, useTones, nf } from './textiles-agents-ui.jsx';

const CSS = `
.cmb-filt { display: flex; flex-wrap: wrap; gap: 6px; }
.cmb-filt button { font: inherit; font-size: 12px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--bg); color: var(--text-2); cursor: pointer; }
.cmb-filt button.on { background: var(--brand); border-color: var(--brand); color: #fff; }
.cmb-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.cmb-tb th { text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); padding: 6px 14px 8px 0; border-bottom: 1px solid var(--line); white-space: nowrap; }
.cmb-tb td { padding: 8px 14px 8px 0; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; vertical-align: middle; white-space: nowrap; }
.cmb-tb td.w { white-space: normal; min-width: 160px; }
.cmb-tb tr.sel td { background: var(--brand-soft, rgba(47,111,214,.07)); } .cmb-tb tr.click { cursor: pointer; } .cmb-tb tr.click:hover td { background: var(--hover, rgba(0,0,0,.025)); }
.cmb-tb .n { text-align: right; } .cmb-tb .m { color: var(--muted); } .cmb-tb .bad { color: var(--bad); font-weight: 600; } .cmb-tb .warn { color: var(--warn); font-weight: 600; }
.cmb-pill { display: inline-block; font-size: 11px; font-weight: 600; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--line); white-space: nowrap; }
.cmb-pill.bad { color: var(--bad); border-color: var(--bad); } .cmb-pill.warn { color: var(--warn); border-color: var(--warn); } .cmb-pill.good { color: var(--good); border-color: var(--good); } .cmb-pill.brand { color: var(--brand); border-color: var(--brand); }
.cmb-hb { display: inline-block; width: 64px; height: 6px; border-radius: 3px; background: var(--line); vertical-align: middle; margin-right: 6px; overflow: hidden; } .cmb-hb i { display: block; height: 100%; }
.cmb-flow { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 6px; }
.cmb-flow > div { border: 1px solid var(--line); border-radius: 8px; padding: 9px 10px; background: var(--bg); position: relative; }
.cmb-flow .k { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .cmb-flow .v { font-family: var(--display); font-size: 22px; font-weight: 650; font-variant-numeric: tabular-nums; }
.cmb-flow .s { font-size: 11px; color: var(--bad); } .cmb-flow .s.ok { color: var(--muted); }
.cmb-card dl { display: grid; grid-template-columns: 120px 1fr; gap: 6px 12px; font-size: 12.5px; margin: 0; } .cmb-card dt { color: var(--muted); } .cmb-card dd { margin: 0; font-weight: 500; }
.cmb-skill { display: grid; gap: 3px; font-size: 11.5px; } .cmb-skill .c { height: 26px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-weight: 650; font-variant-numeric: tabular-nums; }
.cmb-skill .h { font-size: 10.5px; color: var(--muted); text-align: center; line-height: 1.2; align-self: end; padding-bottom: 4px; } .cmb-skill .rn { align-self: center; white-space: nowrap; padding-right: 8px; }
.cmb-log { display: grid; gap: 0; } .cmb-log > div { display: grid; grid-template-columns: 48px 92px 64px 1fr 92px; gap: 10px; padding: 9px 0; border-top: 1px solid var(--line); font-size: 12.5px; align-items: start; }
.cmb-log > div:first-child { border-top: 0; } .cmb-log .t { font-variant-numeric: tabular-nums; color: var(--muted); } .cmb-log .a { font-weight: 650; } .cmb-log .by { color: var(--muted); text-align: right; }
@media (max-width: 1180px) { .cmb-flow { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
`;
const Board = ({ children }) => <div className="txa"><Css /><style>{CSS}</style>{children}</div>;
const Pill = ({ k = '', children }) => <span className={`cmb-pill ${k}`}>{children}</span>;
const Filt = ({ opts, v, set }) => <div className="cmb-filt">{opts.map(o => <button key={o} className={v === o ? 'on' : ''} onClick={() => set(o)}>{o}</button>)}</div>;
const HB = ({ f, col }) => <span className="cmb-hb"><i style={{ width: `${Math.max(0, Math.min(1, f)) * 100}%`, background: col }} /></span>;
const typeK = t => (t === 'BD' ? 'bad' : t === 'CBM' ? 'brand' : t === 'JH' ? 'warn' : '');

/* ============================ 1. work orders ============================ */
function WorkOrders({ c }) {
  const p = useTones(); const d = useMemo(() => workOrders(c.db.now), [c.db.now]); const [f, setF] = useState('All');
  const list = d.list.filter(w => f === 'All' || w.type === f);
  return <Board>
    <Tiles items={[
      { label: 'Open work orders', value: d.open, unit: '', sub: '12 breakdown · 23 PM · 12 CBM' },
      { label: 'Breakdowns open', value: '12', unit: '', sub: '2 are P1 · production stopped', st: 'warn' },
      { label: 'P1 response time', value: '18', unit: 'min', sub: 'target 15 min · last 30 days', st: 'warn' },
      { label: 'Waiting for spares', value: '5', unit: 'jobs', sub: '3 for more than 3 days', st: 'bad' },
      { label: 'Backlog', value: '3.4', unit: 'weeks', sub: 'target 2 weeks' }]} />
    <Card title="Work order lifecycle" sub="open jobs by stage · red = stuck beyond the stage time">
      <div className="cmb-flow">{d.stages.map(s => <div key={s.name}><div className="k">{s.name}</div><div className="v">{s.v}</div><div className={`s ${s.stuck ? '' : 'ok'}`}>{s.stuck ? `${s.stuck} stuck` : 'on time'}</div></div>)}</div>
    </Card>
    <div className="grid g21">
      <Card title="Open work orders" sub={`${list.length} shown`} actions={<Filt opts={['All', 'BD', 'PM', 'CBM', 'JH']} v={f} set={setF} />}>
        <table className="cmb-tb"><thead><tr><th>WO</th><th>Asset</th><th>Type</th><th>Pri.</th><th>Job</th><th>Stage</th><th className="n">Age</th><th>Assigned</th></tr></thead>
          <tbody>{list.map(w => <tr key={w.id}><td className="m">{w.id}</td><td><b>{w.a}</b></td><td><Pill k={typeK(w.type)}>{w.type}</Pill></td><td className={w.pri === 'P1' ? 'bad' : ''}>{w.pri}</td><td className="w">{w.job}</td><td>{w.stage}</td>
            <td className={`n ${w.sla ? 'bad' : ''}`}>{w.age < 1 ? `${Math.round(w.age * 24)} h` : `${nf(w.age, 1)} d`}</td><td className="m w" style={{ minWidth: 110 }}>{w.who}</td></tr>)}</tbody></table>
      </Card>
      <Finding agent="Maintenance Planner Agent"
        lines={['Three CBM jobs on A-class assets are open: IDF-01 looseness, PCC-01 hot joint and the EXT-01 oil cooler. The EXT-01 job waits 2 days for the cooler isolation valves.', 'Put the PCC-01 and IDF-01 jobs in Sunday’s shutdown; both permits and the spares are ready. Expedite the valves on the open PO.']}
        facts={[['PO for cooler valves', 'PO-26-4471 · due in 4 days', 'bad'], ['Sunday shutdown window', '08:00–12:00 · 6 technicians free'], ['Crane brake lining', 'none in stock · statutory exam in 3 days', 'bad']]}
        actions={['Schedule both jobs for Sunday', 'Expedite PO-26-4471', 'Escalate crane spare']} />
    </div>
    <div className="grid g3">
      <Card title="Work orders raised by type" sub="per week" actions={<Leg items={[['Breakdown', p.bad], ['PM', p.base], ['CBM', p.main], ['JH', p.soft]]} />}>
        <Chart data={d.weeks} x="t" time dec={0} unit="WOs" series={[{ key: 'bd', name: 'Breakdown', type: 'bar', color: p.bad, stack: 'a' }, { key: 'pm', name: 'PM', type: 'bar', color: p.base, stack: 'a' }, { key: 'cbm', name: 'CBM', type: 'bar', color: p.main, stack: 'a' }, { key: 'jh', name: 'JH', type: 'bar', color: p.soft, stack: 'a' }]} barSize={16} />
      </Card>
      <Card title="Response time by priority" sub="minutes · last 30 days">
        <Chart data={d.sla} dec={0} unit="min" series={[{ key: 'tgt', name: 'Target', type: 'bar', color: p.base }, { key: 'v', name: 'Actual', type: 'bar' }]} colorFn={(x, s) => (s.key === 'v' && x.v > x.tgt ? p.bad : null)} barSize={22} />
      </Card>
      <Card title="Escalation matrix" sub="if a breakdown is not acknowledged or closed">
        <Table head={['Level', 'After', 'To', 'By']} rows={ESCALATION} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 2. asset register ============================ */
const DISC_OF = { extruder: 'Mechanical', imm: 'Mechanical', cnc: 'Mechanical', conveyor: 'Mechanical', crane: 'Mechanical', lube: 'Mechanical', compressor: 'Utilities', ctfan: 'Utilities', pump: 'Utilities', fan: 'Utilities', chiller: 'Utilities', heater: 'Utilities',
  transformer: 'Electrical', htpanel: 'Electrical', busbar: 'Electrical', apfc: 'Electrical', dg: 'Electrical', ups: 'Electrical', thermalcam: 'Instruments', leakcam: 'Instruments', gaugecam: 'Instruments', safetycam: 'Instruments' };
function AssetRegister({ c }) {
  const p = useTones(); const [disc, setDisc] = useState('All'); const [crit, setCrit] = useState('All'); const [sel, setSel] = useState('IDF-01');
  const rows = useMemo(() => c.db.assets.map(a => { const h = c.db.health(a.id); const g = REGISTER[a.id] || ['PM', '—', 2018, 1000, 30, 30, 0, 5, 2];
    return { id: a.id, name: a.name, cls: c.demo.classes[a.cls].label, disc: DISC_OF[a.cls] || 'Mechanical', crit: a.crit, area: a.area.name, health: h.health, strat: g[0], make: g[1], year: g[2], mtbf: g[3], last: g[4], next: g[5], wo: g[6], bom: g[7], docs: g[8] }; }), [c]);
  const list = rows.filter(x => (disc === 'All' || x.disc === disc) && (crit === 'All' || x.crit === crit.slice(0, 1)));
  const s = rows.find(x => x.id === sel) || rows[0]; const hist = HISTORY[s.id] || HISTORY.default;
  const hcol = v => (v < 50 ? p.bad : v < 70 ? 'var(--warn)' : 'var(--good)');
  return <Board>
    <Tiles items={[
      { label: 'Assets on the register', value: rows.length, unit: '', sub: '412 sub-assets and components' },
      { label: 'Critical (A class)', value: rows.filter(x => x.crit === 'A').length, unit: '', sub: 'stop the plant or a line' },
      { label: 'On condition monitoring', value: rows.filter(x => x.strat.includes('CBM')).length, unit: '', sub: 'vibration, current, bus bar, oil, PD' },
      { label: 'Below 70 % health', value: rows.filter(x => x.health < 70).length, unit: '', sub: 'with a predicted job', st: 'warn' },
      { label: 'Documents linked', value: rows.reduce((n, x) => n + x.docs, 0), unit: '', sub: 'manuals, drawings, SOPs · by QR' }]} />
    <div className="grid g21">
      <Card title="Asset register" sub={`${list.length} of ${rows.length} · select a row for the asset card`} actions={<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><Filt opts={['All', 'Mechanical', 'Electrical', 'Utilities', 'Instruments']} v={disc} set={setDisc} /><Filt opts={['All', 'A class', 'B class', 'C class']} v={crit} set={setCrit} /></div>}>
        <div style={{ maxHeight: 520, overflow: 'auto' }}>
          <table className="cmb-tb" style={{ tableLayout: 'fixed', minWidth: 700 }}><colgroup>{[86, null, 86, 44, 92, 108, 58, 70, 58].map((w, i) => <col key={i} style={w ? { width: w } : undefined} />)}</colgroup><thead><tr><th>Asset</th><th>Description</th><th>Discipline</th><th>Crit.</th><th>Strategy</th><th>Health</th><th className="n">MTBF h</th><th className="n">Next PM</th><th className="n">Open WO</th></tr></thead>
            <tbody>{list.map(x => <tr key={x.id} className={`click ${sel === x.id ? 'sel' : ''}`} onClick={() => setSel(x.id)}>
              <td><QrCode size={13} style={{ color: 'var(--muted)', verticalAlign: '-2px', marginRight: 6 }} /><b>{x.id}</b></td><td className="w" style={{ minWidth: 0 }}>{x.name.split(' · ')[0]}</td><td className="m">{x.disc}</td><td>{x.crit}</td><td className="m">{x.strat}</td>
              <td><HB f={x.health / 100} col={hcol(x.health)} />{x.health} %</td><td className="n">{x.mtbf >= 9999 ? '—' : nf(x.mtbf, 0)}</td>
              <td className={`n ${x.next < 0 ? 'bad' : x.next <= 3 ? 'warn' : ''}`}>{x.next < 0 ? `${-x.next} d late` : x.next === 0 ? 'today' : `${x.next} d`}</td><td className="n">{x.wo || ''}</td></tr>)}</tbody></table>
        </div>
      </Card>
      <Card title={`Asset card · ${s.id}`} actions={<Tag c="line">QR at the asset</Tag>}>
        <div className="cmb-card" style={{ display: 'grid', gap: 14 }}>
          <div style={{ fontWeight: 650, fontSize: 14 }}>{s.name}</div>
          <dl><dt>Class</dt><dd>{s.cls}</dd><dt>Area</dt><dd>{s.area}</dd><dt>Make and model</dt><dd>{s.make}</dd><dt>Installed</dt><dd>{s.year} · {new Date(c.db.now).getFullYear() - s.year} years</dd>
            <dt>Strategy</dt><dd>{s.strat} · criticality {s.crit}</dd><dt>Health</dt><dd style={{ color: hcol(s.health) }}>{s.health} %</dd><dt>Last PM</dt><dd>{s.last} days ago</dd><dt>Spares in BOM</dt><dd>{s.bom} items</dd></dl>
          <div><div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600, marginBottom: 6 }}>HISTORY</div>
            <table className="cmb-tb"><tbody>{hist.map(([dt, t, txt]) => <tr key={dt}><td className="m">{dt}</td><td><Pill k={typeK(t)}>{t}</Pill></td><td className="w">{txt}</td></tr>)}</tbody></table></div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{['OEM manual', 'GA drawing', 'PM checklist', 'LOTO points'].slice(0, Math.max(2, Math.min(4, s.docs))).map(dn => <span key={dn} className="cmb-pill"><FileText size={11} style={{ verticalAlign: -1, marginRight: 4 }} />{dn}</span>)}</div>
        </div>
      </Card>
    </div>
  </Board>;
}

/* ============================ 3. PM, statutory and calibration ============================ */
function PmStatutory({ c }) {
  const p = useTones(); const d = useMemo(() => pmPlan(c.db.now), [c.db.now]);
  const k = s => (s === 'Overdue' ? 'bad' : s === 'Due' ? 'warn' : '');
  return <Board>
    <Tiles items={[
      { label: 'PM compliance', value: '86', unit: '%', sub: 'done in the week planned · target 95 %', st: 'warn' },
      { label: 'PMs this week', value: '31 / 38', unit: '', sub: '7 open · 4 past due' },
      { label: 'Overdue PMs', value: '4', unit: '', sub: 'PCC-01 annual is 60 days late', st: 'bad' },
      { label: 'Statutory due in 30 days', value: '5', unit: '', sub: 'crane, heater, receiver, earth pits, fire' },
      { label: 'Calibration due', value: '11', unit: 'instruments', sub: 'in the next 14 days' }]} />
    <div className="grid g21">
      <Card title="PM compliance" sub="% done in the week planned" actions={<Leg items={[['Compliance', p.main], ['Target 95 %', p.bad]]} />}>
        <Chart data={d.weeks} x="t" time dec={0} unit="%" height={240} yDomain={[60, 100]} refs={[{ y: 95, label: 'Target 95 %', color: p.bad }]} series={[{ key: 'v', name: 'Compliance', type: 'bar' }]} barSize={22} />
      </Card>
      <Finding agent="Maintenance Planner Agent"
        lines={['The annual torque check of PCC-01 is 60 days overdue, and the Y-phase joint of section 2 is now at 96 °C. The two are the same job.', 'Do the annual PM of section 2 in Sunday’s shutdown with the joint repair, and move section 1 to the next month’s stop.']}
        facts={[['Crane statutory exam', 'in 3 days · brake lining not in stock', 'bad'], ['Heater inspection', 'in 5 days · inspector booked'], ['Technician hours next week', '312 h planned of 340 h']]}
        actions={['Merge PCC-01 PM with the repair', 'Book the crane examiner', 'Publish next week’s plan']} />
    </div>
    <div className="grid g2">
      <Card title="PM load, next 14 days" sub="jobs per day by discipline · darker is more">
        <HeatMap rows={d.disc} cols={d.days} values={d.load} max={7} unit="jobs" every={1} label={84} />
      </Card>
      <Card title="Statutory, calibration and AMC due list" sub="days from today">
        <table className="cmb-tb"><thead><tr><th>Asset</th><th>Task</th><th>Kind</th><th className="n">Due</th><th>State</th></tr></thead>
          <tbody>{d.due.map(([a, t, kind, dd, st]) => <tr key={a + t}><td><b>{a}</b></td><td className="w">{t}</td><td className="m">{kind}</td><td className={`n ${dd < 0 ? 'bad' : ''}`}>{dd < 0 ? `${-dd} d late` : `${dd} d`}</td><td><Pill k={k(st)}>{st}</Pill></td></tr>)}</tbody></table>
      </Card>
    </div>
  </Board>;
}

/* ============================ 4. reliability ============================ */
function Reliability({ c }) {
  const p = useTones(); const d = useMemo(() => reliability(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'MTBF, critical assets', value: '420', unit: 'h', sub: 'was 310 h a year ago · target 550 h' },
      { label: 'MTTR', value: '3.4', unit: 'h', sub: 'was 4.6 h · target 2.5 h' },
      { label: 'Planned work share', value: '68', unit: '%', sub: 'PM + CBM of all hours · target 80 %' },
      { label: 'Breakdown downtime', value: '3.1', unit: '%', sub: 'of planned time · target 2.0 %', st: 'warn' },
      { label: 'Repeat failures', value: '5', unit: 'this month', sub: 'same asset and mode in 90 days', st: 'warn' }]} />
    <div className="grid g21">
      <Card title="MTBF and MTTR" sub="critical assets · by month" actions={<Leg items={[['MTBF h', p.main], ['MTTR h × 100', p.base, 1]]} />}>
        <Chart data={d.months.map(x => ({ ...x, mttr100: x.mttr * 100 }))} dec={0} unit="h" height={240} series={[{ key: 'mtbf', name: 'MTBF h', type: 'bar' }, { key: 'mttr100', name: 'MTTR h × 100', color: p.base }]} barSize={20} />
      </Card>
      <Finding agent="Reliability & CBM Agent"
        lines={['IDF-01 is the top bad actor this year with 26.5 h of breakdowns, and it is heading for another: looseness at 7.4 mm/s. CNV-01 is second, from belt and pulley problems.', 'Fix the IDF-01 foundation for good (grout and bolts), and move CNV-01 pulleys and scrapers into the JH daily check.']}
        facts={[['IDF-01 breakdowns, 12 months', '4 · 26.5 h'], ['Bearing failures, top mode', '42 of 156 failures'], ['Saving if bad actors fixed', '≈ 44 h a year · ₹18 lakh']]}
        actions={['Open RCA for IDF-01', 'Add CNV-01 to JH check', 'Bearing CBM on all A-class']} />
    </div>
    <div className="grid g3">
      <Card title="Bad actors" sub="breakdown hours · 12 months">
        <Rows data={d.bad} unit="h" dec={1} yWidth={70} series={[{ key: 'v', name: 'Hours' }]} colorFn={x => (x.name === 'IDF-01' ? p.bad : null)} />
      </Card>
      <Card title="Failure modes" sub="count · 12 months">
        <Rows data={d.modes} unit="failures" yWidth={170} series={[{ key: 'v', name: 'Failures' }]} />
      </Card>
      <Card title="Planned work share" sub="% of maintenance hours · by month">
        <Chart data={d.months} dec={0} unit="%" yDomain={[40, 90]} refs={[{ y: 80, label: 'Target 80 %', color: p.bad }]} series={[{ key: 'pm', name: 'Planned share' }]} />
      </Card>
    </div>
    <Card title="Maintenance cost by asset" sub="₹ lakh · 12 months">
      <Table head={['Asset', ['Spares and labour', 'n'], ['Breakdown share', 'n'], 'Main items']} rows={d.cost.map(([a, v, bd, t]) => [a, nf(v, 1), { v: `${nf(bd, 1)} · ${Math.round((bd / v) * 100)} %`, neg: bd / v > 0.5 }, t])} />
    </Card>
  </Board>;
}

/* ============================ 5. spares ============================ */
function Spares({ c }) {
  const p = useTones(); const d = useMemo(() => spares(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Critical spares', value: '186', unit: 'items', sub: 'linked to A and B class assets' },
      { label: 'Below safety stock', value: SPARES.filter(s => s[6] === 'bad').length, unit: '', sub: 'after the demand of predicted jobs', st: 'bad' },
      { label: 'Stock-outs this month', value: '6', unit: '', sub: 'was 14 a year ago · target 0', st: 'warn' },
      { label: 'Spares inventory', value: '₹1.84', unit: 'crore', sub: 'Oracle Fusion · Halol stores' },
      { label: 'No movement 2 years', value: '₹22', unit: 'lakh', sub: '146 items · review for disposal' }]} />
    <div className="grid g21">
      <Card title="Critical spares · stock, safety stock and predicted demand" sub="reserved = held for an open or predicted work order">
        <table className="cmb-tb"><thead><tr><th>Item</th><th>Used on</th><th className="n">On hand</th><th className="n">Safety</th><th className="n">Reserved</th><th className="n">Lead time</th><th>State</th></tr></thead>
          <tbody>{SPARES.map(([it, on, oh, ss, lt, res, st]) => <tr key={it}><td className="w">{it}</td><td className="m w" style={{ minWidth: 100 }}>{on}</td><td className={`n ${st === 'bad' ? 'bad' : ''}`}>{oh}</td><td className="n">{ss}</td><td className="n">{res || ''}</td><td className="n">{lt} d</td>
            <td><Pill k={st === 'bad' ? 'bad' : st === 'warn' ? 'warn' : 'good'}>{st === 'bad' ? 'Reorder now' : st === 'warn' ? 'At minimum' : 'OK'}</Pill></td></tr>)}</tbody></table>
      </Card>
      <Finding agent="Spares & Inventory Agent"
        lines={['Three critical items will be short: the 22220 bearing (IDF-01 job reserves one of two), the crane brake lining (none, exam in 3 days) and auto-lubricator cartridges.', 'Raise the requisitions on the rate contracts now; the bearing needs 21 days and a second predicted bearing job falls inside that.']}
        facts={[['22220 E/C3 bearing', '2 on hand · safety 4 · 21 d lead', 'bad'], ['Brake lining set', '0 on hand · statutory exam in 3 d', 'bad'], ['Requisition value', '₹1.86 lakh · rate contracts']]}
        actions={['Raise 3 requisitions', 'Expedite brake lining', 'Review slow movers']} />
    </div>
    <div className="grid g2">
      <Card title="Purchase pipeline for maintenance" sub="open lines · requisition to issue">
        <Rows data={d.pipe} unit="lines" yWidth={110} series={[{ key: 'v', name: 'Lines' }]} />
      </Card>
      <Card title="Spares consumption and stock-outs" sub="₹ lakh and count · by month" actions={<Leg items={[['Consumption', p.main], ['Stock-outs', p.bad, 1]]} />}>
        <Chart data={d.months} dec={1} unit="" series={[{ key: 'v', name: 'Consumption ₹ lakh', type: 'bar' }, { key: 'so', name: 'Stock-outs', color: p.bad }]} barSize={18} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 6. TPM · JH ============================ */
function TpmJh({ c }) {
  const p = useTones(); const d = useMemo(() => tpmJh(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Machines on JH', value: JH_STEPS.length, unit: '', sub: '2 at step 5 · 1 still at step 2' },
      { label: 'Open abnormality tags', value: '29', unit: '', sub: '18 red · 11 white' },
      { label: 'Tags closed in 7 days', value: '72', unit: '%', sub: 'target 90 %', st: 'warn' },
      { label: 'CLITA done on time', value: '91', unit: '%', sub: 'last 14 days · CNV-01 lowest' },
      { label: 'Kaizens this quarter', value: '14', unit: '', sub: '6 from repeat tags' }]} />
    <div className="grid g21">
      <Card title="Abnormality tags raised and closed" sub="per week" actions={<Leg items={[['Raised', p.base], ['Closed', p.main]]} />}>
        <Chart data={d.weeks} x="t" time dec={0} unit="tags" height={240} series={[{ key: 'raised', name: 'Raised', type: 'bar', color: p.base }, { key: 'closed', name: 'Closed', type: 'bar' }]} barSize={12} />
      </Card>
      <Finding agent="TPM & JH Agent"
        lines={['CNV-01 missed its CLITA check on 4 of the last 14 days, and the belt is now mistracking with pulley build-up: the check the JH team skipped.', 'Add the tail pulley and scraper to the CNV-01 CLITA sheet with a photo standard, and re-audit the machine at step 2.']}
        facts={[['CNV-01 CLITA misses, 14 days', '4', 'bad'], ['Red tags older than 30 days', '6 · 4 wait for spares'], ['Most common tag type', 'Minor flaw · 9 open']]}
        actions={['Update CNV-01 CLITA sheet', 'Re-audit CNV-01 step 2', 'Review tags older than 30 days']} />
    </div>
    <div className="grid g3">
      <Card title="Open tags by type" sub="the seven JH abnormality types">
        <Rows data={ABN_TYPES.map(([name, v]) => ({ name, v }))} unit="tags" yWidth={170} series={[{ key: 'v', name: 'Open tags' }]} />
      </Card>
      <Card title="JH step and audit score" sub="by machine">
        <Table head={['Machine', ['Step', 'n'], ['Audit', 'n'], 'Next audit']} rows={JH_STEPS.map(([mc, st, sc]) => [mc, `${st} of 7`, { v: `${sc} %`, neg: sc < 65 }, sc >= 80 ? `Step ${st + 1} audit` : 'Re-audit'])} />
      </Card>
      <Card title="CLITA done each day" sub="14 days · grey = missed">
        <HeatMap rows={d.machines} cols={d.days} values={d.clita} max={3} unit="" every={2} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 7. TPM · losses ============================ */
function TpmLosses({ c }) {
  const p = useTones(); const d = useMemo(() => tpmLosses(c.db.now), [c.db.now]);
  return <Board>
    <Tiles items={[
      { label: 'Plant OEE', value: '70.4', unit: '%', sub: 'target 78 % · was 64 %' },
      { label: 'Availability rate (AR)', value: '89.4', unit: '%', sub: 'breakdown and set-up losses' },
      { label: 'Performance rate (PR)', value: '81.2', unit: '%', sub: 'minor stops and speed', st: 'warn' },
      { label: 'Quality rate (QR)', value: '97.0', unit: '%', sub: 'defects and start-up' },
      { label: 'Biggest loss', value: '142', unit: 'h/month', sub: 'breakdowns · of 16 losses' }]} />
    <div className="grid g21">
      <Card title="OEE with AR, PR and QR" sub="by month" actions={<Leg items={[['OEE', p.main], ['AR', p.base, 1], ['PR', p.soft, 1]]} />}>
        <Chart data={d.months} dec={1} unit="%" height={240} yDomain={[60, 100]} refs={[{ y: 78, label: 'OEE target 78 %', color: p.bad }]} series={[{ key: 'oee', name: 'OEE', type: 'bar' }, { key: 'ar', name: 'AR', color: p.base }, { key: 'pr', name: 'PR', color: p.soft }]} barSize={18} />
      </Card>
      <Finding agent="TPM & JH Agent"
        lines={['IMM-02 has the lowest OEE (61 %), and ejector seal leaks are its biggest loss. The why-why traces it to untreated cooling water fouling the oil cooler.', 'Run Kaizen K-26-031: repair the dosing pump, clean the cooler, and watch the cooler ΔT on the CBM list.']}
        facts={[['IMM-02 ejector stops', '6 a month · 9.4 h'], ['Hydraulic oil, afternoons', '50–52 °C · limit 55 °C'], ['OEE gain if fixed', '+3.1 points on IMM-02']]}
        actions={['Start Kaizen K-26-031', 'Repair dosing pump', 'Add cooler ΔT to CBM']} />
    </div>
    <div className="grid g2">
      <Card title="The 16 major losses" sub="hours a month · plant">
        <Rows data={LOSSES16.map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v)} unit="h" yWidth={210} height={380} series={[{ key: 'v', name: 'Hours' }]} colorFn={x => (x.name === 'Breakdown' ? p.bad : null)} barSize={12} />
      </Card>
      <div style={{ display: 'grid', gap: 16 }}>
        <Card title="OEE by machine" sub="this month">
          <Table head={['Machine', ['OEE', 'n'], ['AR', 'n'], ['PR', 'n'], ['QR', 'n']]} rows={d.machines.map(([mc, o, a, pr, q]) => [mc, { v: nf(o, 1), neg: o < 65 }, nf(a, 1), nf(pr, 1), nf(q, 1)])} />
        </Card>
        <Card title="Why-why · IMM-02 ejector leaks" sub="Kobetsu Kaizen">
          <Table head={['Step', 'Finding', 'Evidence']} rows={WHY} />
        </Card>
      </div>
    </div>
  </Board>;
}

/* ============================ 8. shift logbook ============================ */
function ShiftLogbook({ c }) {
  const p = useTones(); const d = useMemo(() => logbook(c.db.now), [c.db.now]); const [f, setF] = useState('All');
  const e = d.e.filter(x => f === 'All' || x.disc === f);
  const kk = { action: 'warn', permit: 'brand', breakdown: 'bad', reading: '' };
  return <Board>
    <Tiles items={[
      { label: 'Log entries this shift', value: d.e.length, unit: '', sub: 'mechanical, electrical, utilities' },
      { label: 'Breakdowns attended', value: '1', unit: '', sub: 'IMM-02 · 1 h 40 min' },
      { label: 'Permits in force', value: '3', unit: '', sub: '2 assets on LOTO now' },
      { label: 'Readings complete', value: '96', unit: '%', sub: 'cooling tower round pending', st: 'warn' },
      { label: 'Handover', value: 'Due', unit: '14:00', sub: 'drafted by the agent · needs 2 signatures' }]} />
    <div className="grid g21">
      <Card title="Shift logbook · A shift" sub="newest first" actions={<Filt opts={['All', 'Mechanical', 'Electrical', 'Utilities', 'Lubrication']} v={f} set={setF} />}>
        <div className="cmb-log">{e.map((x, i) => <div key={i}><span className="t">{x.t}</span><span><Pill k={kk[x.kind]}>{x.disc}</Pill></span><span className="a">{x.a}</span><span>{x.txt}</span><span className="by">{x.by}</span></div>)}</div>
      </Card>
      <Finding agent="Shift Logbook Agent"
        lines={['Handover for B shift: four jobs carry over, two permits stay open, and PCC-01 section 2 runs on reduced load until Sunday.', 'B shift must keep MCC-02 on section 1, re-terminate the AC-02 lug at 14:00 and change the CNV-01 scraper in the same break.']}
        facts={[['Assets on LOTO', 'AC-02 (from 14:00) · IMM-02 released'], ['Readings missing', 'Cooling tower round', 'bad'], ['Alerts opened this shift', '3 · all with a WO']]}
        actions={['Send handover to B shift', 'Remind cooling tower round', 'Print LOTO register']} />
    </div>
    <div className="grid g2">
      <Card title="Jobs handed over" sub="to B shift">
        <Table head={['Asset', 'Job', 'Plan']} rows={d.pending} />
      </Card>
      <Card title="Log sheet readings done" sub="% of the rounds this shift">
        <Rows data={d.readings.map(([name, v]) => ({ name, v }))} unit="%" yWidth={170} series={[{ key: 'v', name: 'Done' }]} colorFn={x => (x.v < 95 ? p.bad : null)} refs={[{ x: 100 }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 9. skills and tools ============================ */
function SkillsTools() {
  const p = useTones(); const lvl = ['—', 'Aware', 'Assisted', 'Independent', 'Trainer'];
  const col = v => (v === 0 ? p.heat(0) : p.heat(v, 4)); const txt = v => (v >= 3 ? '#fff' : 'var(--text)');
  const gaps = SKILLS.map((s, i) => ({ s, n: TECHS.filter(t => t[2][i] >= 3).length })).filter(g => g.n <= 2);
  return <Board>
    <Tiles items={[
      { label: 'Technicians', value: TECHS.length, unit: '', sub: '4 mechanical · 2 electrical · 2 other' },
      { label: 'Skills with one expert only', value: gaps.length, unit: '', sub: gaps.map(g => g.s).join(', ').slice(0, 44), st: 'warn' },
      { label: 'Tools tracked', value: '214', unit: '', sub: 'issue and return by QR' },
      { label: 'Calibration overdue', value: '1', unit: 'tool', sub: 'torque wrench 20–200 Nm', st: 'bad' },
      { label: 'Training hours', value: '96', unit: 'h this quarter', sub: 'vibration level 2, laser alignment' }]} />
    <div className="grid g21">
      <Card title="Skill matrix" sub="0 none · 1 aware · 2 assisted · 3 independent · 4 can train">
        <div className="cmb-skill" style={{ gridTemplateColumns: `150px repeat(${SKILLS.length}, minmax(0, 1fr))` }}>
          <div />{SKILLS.map(s => <div key={s} className="h">{s}</div>)}
          {TECHS.map(([n, disc, v]) => <React.Fragment key={n}><div className="rn"><b>{n}</b> <span style={{ color: 'var(--muted)' }}>· {disc}</span></div>
            {v.map((x, i) => <div key={i} className="c" title={`${n} · ${SKILLS[i]}: ${lvl[x]}`} style={{ background: col(x), color: txt(x) }}>{x || ''}</div>)}</React.Fragment>)}
        </div>
      </Card>
      <Finding agent="Maintenance Planner Agent"
        lines={['Only one technician can do vibration analysis and laser alignment unsupervised: R. Solanki. When R. Solanki is away, CBM jobs wait.', 'Train K. Rathod to level 3 in vibration analysis and V. Chauhan in laser alignment this quarter; the planner assigns them as second on those jobs.']}
        facts={[['CBM jobs waiting for R. Solanki', '3 this month'], ['HT switching (independent)', '2 people · both electrical'], ['Torque wrench calibration', '3 days overdue', 'bad']]}
        actions={['Plan vibration level 2 course', 'Pair on alignment jobs', 'Send torque wrench to calibration']} />
    </div>
    <Card title="Tool management" sub="tool crib · life and calibration">
      <table className="cmb-tb"><thead><tr><th>Tool</th><th>Location</th><th>Issued to</th><th>Life used</th><th className="n">Calibration due</th><th>State</th></tr></thead>
        <tbody>{TOOLS.map(([t, loc, who, life, cal, st]) => <tr key={t}><td className="w">{t}</td><td className="m">{loc}</td><td>{who}</td><td><HB f={life / 100} col={life > 80 ? 'var(--warn)' : p.main} />{life} %</td>
          <td className={`n ${cal < 0 ? 'bad' : ''}`}>{cal < 0 ? `${-cal} d late` : `${cal} d`}</td><td><Pill k={st === 'cal' ? 'bad' : st === 'life' ? 'warn' : 'good'}>{st === 'cal' ? 'Calibrate' : st === 'life' ? 'Near end of life' : 'OK'}</Pill></td></tr>)}</tbody></table>
    </Card>
  </Board>;
}

export default { 'work-orders': WorkOrders, 'asset-register': AssetRegister, 'pm-statutory': PmStatutory, reliability: Reliability, spares: Spares, 'tpm-jh': TpmJh, 'tpm-losses': TpmLosses, 'shift-logbook': ShiftLogbook, 'skills-tools': SkillsTools };
