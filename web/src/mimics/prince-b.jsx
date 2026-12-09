/* Prince Pipes group boards, part B: Quality, Maintenance, Utility and energy.
   App boards (plant picker, stat tiles, charts, one agent finding). Data: shared/analytics/prince.js. */
import React, { useMemo } from 'react';
import { PLANTS, PLANT, GROUP, REJ_EXT, REJ_IMM, BREAKDOWNS, SPARES, ENERGY_SPLIT, machines, scope, ofType, stateCounts, trend, daily, share, spcRun, capability, recon, bomBatches, drives, pmDue, toolLife, energyRows, rng } from '../shared/analytics/prince.js';
import { Board, Card, Tag, Stats, Wall, Grid, Bar, StateLeg, Leg, Finding, Chart, Rows, useTones, usePlant, nf } from './prince-ui.jsx';

const pickCol = (P, p) => d => (P && d.id !== P.id ? p.faint : p.main);
const byPlant = (k, f = x => x[k]) => PLANTS.map(x => ({ name: x.short, tip: x.name, id: x.id, v: f(x) }));
const avg = (l, f) => l.reduce((s, x) => s + f(x), 0) / (l.length || 1);
const RESIN = 86;   // ₹ per kg of compound: the value of one kg of give-away

/* ============================ Quality 1 · rejection and rework ============================ */
function Rejection({ c }) {
  const p = useTones(); const [P] = usePlant(); const S = P || GROUP; const now = c.db.now;
  const tr = useMemo(() => daily(now, 30, { v: trend('rej' + (P?.id || ''), S.rej, 30, { drift: -0.5, vol: 0.02, dec: 2 }) }), [now, P]);
  const worst = [...scope(P?.id)].filter(m => m.type === 'ext' || m.type === 'imm').map(m => ({ ...m, rj: +(Math.max(0.4, PLANT[m.plant].rej + (100 - m.oee) / 9 - 4.2)).toFixed(1) })).sort((a, b) => b.rj - a.rj).slice(0, 7);
  const r = rng('rejsh' + (P?.id || '')); const shifts = ['A', 'B', 'C'].map((s, i) => ({ name: 'Shift ' + s, v: +(S.rej + [-0.2, 0, 0.5][i] + r() * 0.2).toFixed(1) }));
  return <Board>
    <Stats items={[
      { label: 'Quality rate', value: nf(100 - S.rej), unit: '%', sub: 'Good output of total' }, { label: 'Rejection', value: nf(S.rej), unit: '%', ...(P ? { sub: `Group ${nf(GROUP.rej)} %` } : { d: '0.5 pts', good: true, sub: 'in 30 days' }) },
      { label: 'Rejected this shift', value: nf(S.t * S.rej / 100), unit: 't', sub: 'Regrind and scrap' }, { label: 'Rework', value: nf(S.t * 0.006), unit: 't', sub: 'Re-socketing and re-print' },
      { label: 'Cost of poor quality', value: '₹' + nf(S.t * 3 * S.rej / 100 * 0.19), unit: 'lakh a day', sub: 'Conversion lost on regrind' }]} />
    <div className="grid g21">
      <Card title="Rejection by plant" sub="% of output · last 8 hours" actions={<Leg items={[['Target 1.5 %', p.axis, 1]]} />}>
        <Chart data={byPlant('rej')} dec={1} unit="%" height={236} barSize={28} yWidth={34} yDomain={[0, 3.5]} ticks={[0, 1, 2, 3]} refs={[{ y: 1.5 }]} colorFn={d => (P && d.id !== P.id ? p.faint : d.v > 2.8 ? p.bad : p.main)} series={[{ key: 'v', name: 'Rejection', type: 'bar' }]} />
      </Card>
      <Finding agent="Quality agent"
        lines={['Begusarai rejects 3.1 % of output, twice the best plant.', 'Start-up scrap is high on shift C: 11 line starts after stops, and each start gives about 180 kg of scrap.']}
        facts={[['Top reason', 'Dimension · OD and wall'], ['Start-up scrap, shift C', '2.0 t'], ['Best plant', 'Jobner 1.8 %']]}
        actions={['Send the start-up checklist', 'Open the Begusarai lines', 'Add to the quality review']} />
    </div>
    <div className="grid g3">
      <Card title="Pipes · rejection by reason" sub="% of rejected weight"><Rows data={share(REJ_EXT, null)} dec={0} unit="%" yWidth={150} height={224} /></Card>
      <Card title="Fittings · rejection by reason" sub="% of rejected pieces"><Rows data={share(REJ_IMM, null)} dec={0} unit="%" yWidth={96} height={224} /></Card>
      <Card title="Rejection trend" sub={`% · 30 days · ${P ? P.name : 'group'}`}><Chart data={tr} x="t" time dec={1} unit="%" height={224} yWidth={34} yDomain={[1.2, 'auto']} refs={[{ y: 1.5, label: 'Target' }]} series={[{ key: 'v', name: 'Rejection' }]} /></Card>
    </div>
    <div className="grid g21">
      <Card title="Highest rejection · line and mould" sub="this shift">
        <Grid rows={worst} cols={[{ label: 'Plant', f: m => PLANT[m.plant].name }, { label: 'Machine', k: 'id' }, { label: 'Product or mould', k: 'product' },
          { label: 'Rejection', n: 1, f: m => <Bar v={m.rj} max={8} text={`${nf(m.rj)} %`} color={m.rj > 5 ? 'var(--bad)' : 'var(--warn)'} /> }, { label: 'OEE', n: 1, f: m => `${nf(m.oee)} %` }]} />
      </Card>
      <Card title="Rejection by shift" sub="% · yesterday"><Chart data={shifts} dec={1} unit="%" height={236} barSize={38} yWidth={34} yDomain={[0, 4]} series={[{ key: 'v', name: 'Rejection', type: 'bar' }]} /></Card>
    </div>
  </Board>;
}

/* ============================ Quality 2 · give-away ============================ */
function GiveAway({ c }) {
  const p = useTones(); const [P] = usePlant(); const S = P || GROUP; const now = c.db.now;
  const lines = ofType(scope(P?.id), 'ext').filter(m => m.state === 'run').map(m => ({ ...m, kgh: m.rate * m.give / 100 })).sort((a, b) => b.give - a.give);
  const kgShift = S.t * 1000 * S.give / 100;
  const run = useMemo(() => spcRun('dad-ex04', 1.875, 0.008, 48, 30, 0.035), []);
  const tr = useMemo(() => daily(now, 30, { v: trend('give' + (P?.id || ''), S.give, 30, { drift: -0.3, vol: 0.015, dec: 2 }) }), [now, P]);
  return <Board only="ext" meta="Pipes cut × nominal kg per metre against resin fed · every shift">
    <Stats items={[
      { label: 'Give-away above spec', value: nf(S.give), unit: '%', ...(P ? { sub: `Group ${nf(GROUP.give)} %` } : { d: '0.3 pts', good: true, sub: 'against last month' }) },
      { label: 'Resin given away', value: nf(kgShift / 1000), unit: 't this shift', sub: 'Weight above nominal' }, { label: 'Value', value: '₹' + nf(kgShift * 3 * RESIN / 1e5), unit: 'lakh a day', sub: `At ₹${RESIN} per kg of compound` },
      { label: 'Lines above 2 %', value: lines.filter(m => m.give > 2).length, unit: `of ${lines.length}`, sub: 'Running lines' }, { label: 'Target', value: '1.2', unit: '%', sub: 'Best plant: Haridwar 1.5 %' }]} />
    <div className="grid g21">
      <Card title="Weight per metre · Dadra EX-04" sub="kg/m · uPVC 110 mm, last 48 pipes" actions={<Leg items={[['Weight per metre', p.main, 1], ['Spec band', p.faint]]} />}>
        <Chart data={run} dec={2} tipDec={3} unit="kg/m" height={236} yDomain={[1.8, 1.96]} ticks={[1.8, 1.84, 1.88, 1.92, 1.96]} yWidth={44} bands={[{ y1: 1.8, y2: 1.9, color: p.main, opacity: 0.07 }]}
          refs={[{ y: 1.86, label: 'Nominal 1.86' }, { y: 1.9, label: 'Upper spec', color: p.bad }]} series={[{ key: 'v', name: 'Weight per metre' }]} />
      </Card>
      <Finding agent="Give-away agent"
        lines={['Dadra EX-04 runs 2.6 % above nominal weight for 3 h.', 'The step came after a die centring at pipe 30. Wall is thick on one side; the minimum wall is still in spec.']}
        facts={[['Resin given away', '16 kg/h'], ['Proposed change', 'Haul-off speed +1.4 %'], ['Value', '₹3.3 lakh a month on this line']]}
        actions={['Send the setpoint for approval', 'Ask for a wall check', 'Add to the shift report']} />
    </div>
    <div className="grid g3">
      <Card title="Give-away by plant" sub="% above nominal weight" actions={<Leg items={[['Target 1.2 %', p.axis, 1]]} />}>
        <Chart data={byPlant('give').filter(d => PLANT[d.id].ext)} dec={1} unit="%" height={212} barSize={26} yWidth={34} yDomain={[0, 3]} ticks={[0, 1, 2, 3]} refs={[{ y: 1.2 }]} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'Give-away', type: 'bar' }]} />
      </Card>
      <Card title="Give-away trend" sub={`% · 30 days · ${P ? P.name : 'group'}`}><Chart data={tr} x="t" time dec={1} unit="%" yWidth={34} yDomain={[1, 'auto']} refs={[{ y: 1.2, label: 'Target', pos: 'insideBottomRight' }]} series={[{ key: 'v', name: 'Give-away' }]} /></Card>
      <Card title="Give-away by product family" sub="% above nominal weight"><Rows data={[['uPVC pressure', 1.6], ['SWR', 2.2], ['CPVC', 1.1], ['Casing', 2.4], ['Agri', 2.0], ['Column', 1.7], ['HDPE', 1.4]].map(([name, v]) => ({ name, v }))} dec={1} unit="%" yWidth={100} height={212} /></Card>
    </div>
    <Card title="Lines with the highest give-away" sub="running lines · value at the resin price of today">
      <Grid rows={lines} max={8} cols={[{ label: 'Plant', f: m => PLANT[m.plant].name }, { label: 'Line', k: 'id' }, { label: 'Product', k: 'product' }, { label: 'Nominal', n: 1, f: m => `${nf(m.kgm, 2)} kg/m` },
        { label: 'Give-away', n: 1, f: m => <Bar v={m.give} max={3.5} text={`${nf(m.give)} %`} color={m.give > 2.2 ? 'var(--bad)' : m.give > 1.6 ? 'var(--warn)' : 'var(--brand)'} /> },
        { label: 'Resin', n: 1, f: m => `${nf(m.kgh, 1)} kg/h` }, { label: 'Value', n: 1, f: m => `₹${nf(m.kgh * 22 * 26 * RESIN / 1e5)} lakh a month` }]} />
    </Card>
  </Board>;
}

/* ============================ Quality 3 · process capability ============================ */
function Capability() {
  const p = useTones(); const [P] = usePlant(); const rows = useMemo(() => capability(P?.id).sort((a, b) => a.cpk - b.cpk), [P]);
  const len = useMemo(() => spcRun('len', 2, 1.6, 40, 28, 3.4), []);
  const hist = useMemo(() => { const r = rng('hist'); const b = Array.from({ length: 13 }, (_, i) => ({ name: String(-6 + i * 2), v: 0 })); for (let i = 0; i < 600; i++) { const v = 2.2 + (r() + r() + r() + r() - 2) * 5; const k = Math.max(0, Math.min(12, Math.round((v + 6) / 2))); b[k].v++; } return b; }, []);
  return <Board only="ext" meta="Encoder length at each cut · weight per metre for each pipe">
    <Stats items={[
      { label: 'Lines with Cpk above 1.33', value: rows.filter(x => x.cpk >= 1.33).length, unit: `of ${rows.length}`, sub: 'Capable process' }, { label: 'Lines with Cpk below 1.0', value: rows.filter(x => x.cpk < 1).length, sub: 'Not capable: act now' },
      { label: 'Pipe length above set', value: '+' + nf(avg(rows, x => Math.max(0, x.len))), unit: 'mm', sub: 'Average of the lines shown' }, { label: 'Length given away', value: nf(P ? 0.9 : 6.4), unit: 'km a month', sub: 'Pipe cut longer than set' },
      { label: 'Out-of-control signals', value: P ? 3 : 14, sub: 'Western Electric rules · today' }]} />
    <div className="grid g21">
      <Card title="Pipe length against set length · Jobner EX-09" sub="mm above the set length of 6,000 mm · last 40 cuts" actions={<Leg items={[['Deviation', p.main, 1], ['Control limits', p.axis, 1]]} />}>
        <Chart data={len} dec={0} tipDec={1} unit="mm" height={236} yDomain={[-6, 12]} ticks={[-5, 0, 5, 10]} yWidth={34} refs={[{ y: 2, label: 'Mean' }, { y: 6.8, label: 'UCL', color: p.bad }, { y: -2.8, label: 'LCL', color: p.bad }]}
          xRefs={[{ x: '28', label: 'Shift of the mean' }]} series={[{ key: 'v', name: 'Deviation' }]} />
      </Card>
      <Finding agent="SPC agent"
        lines={['Jobner EX-09: the mean pipe length moved up by 3.4 mm at cut 28.', 'Seven cuts in a row are above the centre line. The encoder wheel slips on a wet pipe.']}
        facts={[['Rule broken', '7 points on one side'], ['Length given away', '5.4 mm for each pipe'], ['Cpk, length', '0.92']]}
        actions={['Raise a check on the encoder wheel', 'Hold the set length', 'Add to the shift report']} />
    </div>
    <div className="grid g3">
      <Card title="Cpk by line · weight per metre" sub="lowest ten" actions={<Leg items={[['Capable at 1.33', p.axis, 1]]} />}>
        <Rows data={rows.slice(0, 10).map(x => ({ name: `${x.plant.slice(0, 4)} ${x.id}`, v: x.cpk }))} dec={2} yWidth={84} height={250} refs={[{ x: 1.33 }]} colorFn={d => (d.v < 1 ? p.bad : d.v < 1.33 ? p.warn : p.main)} />
      </Card>
      <Card title="Length deviation · all cuts today" sub="number of pipes by mm above set length"><Chart data={hist} dec={0} unit="pipes" height={250} barSize={16} yWidth={34} xRefs={[{ x: '0', label: 'Set length' }]} series={[{ key: 'v', name: 'Pipes', type: 'bar' }]} /></Card>
      <Card title="Capability by line" sub="weight per metre and pipe length">
        <Grid rows={rows} max={8} cols={[{ label: 'Line', f: x => `${x.plant.slice(0, 4)} ${x.id}` }, { label: 'Cp', n: 1, f: x => nf(x.cp, 2) }, { label: 'Cpk', n: 1, f: x => nf(x.cpk, 2), cls: x => (x.cpk < 1 ? 'bad' : x.cpk < 1.33 ? 'warn' : 'good') },
          { label: 'Length', n: 1, f: x => `${x.len > 0 ? '+' : ''}${x.len} mm`, cls: x => (x.len > 5 ? 'warn' : '') }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Quality 4 · material reconciliation ============================ */
function Reconciliation({ c }) {
  const p = useTones(); const [P] = usePlant(); const rows = useMemo(() => recon(P?.id), [P]); const all = useMemo(() => recon(), []);
  const T = k => rows.reduce((s, x) => s + x[k], 0); const bom = useMemo(() => bomBatches(P?.id), [P]);
  const tr = useMemo(() => daily(c.db.now, 30, { v: trend('gap' + (P?.id || ''), (T('gap') / T('issued')) * 100, 30, { drift: -0.6, vol: 0.03, dec: 2 }) }), [c.db.now, P]);
  return <Board meta="Resin issued in Dynamics 365 against pipes counted at the cutter · every shift">
    <Stats items={[
      { label: 'Resin and compound issued', value: nf(T('issued'), 0), unit: 't', sub: 'Yesterday · three shifts' }, { label: 'Good pipes and fittings', value: nf(T('good'), 0), unit: 't', sub: 'At nominal weight' },
      { label: 'Scrap and regrind', value: nf(T('scrap')), unit: 't', sub: 'Weighed at the grinder' }, { label: 'Of which give-away', value: nf(T('give')), unit: 't', sub: 'Inside good pipes' },
      { label: 'Not accounted', value: nf((T('gap') / T('issued')) * 100, 2), unit: '%', sub: `${nf(T('gap'))} t · spillage, purging, stock error` }]} />
    <div className="grid g21">
      <Card title="Material balance by plant" sub="t · yesterday" actions={<Leg items={[['Good output', p.main], ['Scrap and regrind', p.soft], ['Not accounted', p.warn]]} />}>
        <Chart data={all.map(x => ({ name: x.name, good: x.good, scrap: x.scrap, gap: x.gap }))} dec={0} tipDec={1} unit="t" height={236} barSize={28} yWidth={38}
          series={[{ key: 'good', name: 'Good output', type: 'bar', stack: 's' }, { key: 'scrap', name: 'Scrap and regrind', type: 'bar', stack: 's', color: p.soft }, { key: 'gap', name: 'Not accounted', type: 'bar', stack: 's', color: p.warn }]} />
      </Card>
      <Finding agent="Reconciliation agent"
        lines={['Two of eight CPD batches used more calcium carbonate and stabiliser than the BOM.', 'Manual weighing on the additive station is the cause. The same operator and the same set, on shift C.']}
        facts={[['Additives above BOM', '₹3.9 crore a year · group'], ['Batches above BOM', '2 of 8'], ['Not accounted, best plant', `${all.reduce((a, b) => (a.gapPct < b.gapPct ? a : b)).name}`]]}
        actions={['Send to the CPD in-charge', 'Ask for a scale check', 'Add to the daily report']} />
    </div>
    <div className="grid g2">
      <Card title={`Additives against BOM · ${(P || PLANT.HRD).name}`} sub="kg for each 500 kg resin batch · BOM: calcium carbonate 40.0, stabiliser 15.0, TiO₂ 2.5">
        <Grid rows={bom} cols={[{ label: 'Batch', k: 'batch' }, { label: 'Set', k: 'set' }, { label: 'Grade', k: 'grade' }, { label: 'CaCO₃', n: 1, f: x => nf(x.caco3), cls: x => (x.caco3 > 41 ? 'bad' : '') },
          { label: 'Stabiliser', n: 1, f: x => nf(x.stab, 2), cls: x => (x.stab > 15.3 ? 'bad' : '') }, { label: 'TiO₂', n: 1, f: x => nf(x.tio2, 2) }, { label: 'Result', f: x => (x.over ? 'Above BOM' : 'In BOM'), cls: x => (x.over ? 'bad' : 'good') }]} />
      </Card>
      <div className="grid">
        <Card title="Material not accounted" sub="% of issued · by plant"><Chart data={all.map((x, i) => ({ name: x.name.slice(0, 4), tip: x.name, id: PLANTS[i].id, v: x.gapPct }))} dec={1} tipDec={2} unit="%" height={150} barSize={24} yWidth={34} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'Not accounted', type: 'bar' }]} /></Card>
        <Card title="Trend" sub="% of issued · 30 days"><Chart data={tr} x="t" time dec={1} tipDec={2} unit="%" height={130} yWidth={34} series={[{ key: 'v', name: 'Not accounted' }]} /></Card>
      </div>
    </div>
  </Board>;
}

/* ============================ Maintenance 1 · reliability and breakdowns ============================ */
function Reliability({ c }) {
  const p = useTones(); const [P] = usePlant(); const S = P || GROUP; const now = c.db.now;
  const bd = BREAKDOWNS.filter(b => !P || b[0] === P.id);
  const tr = useMemo(() => daily(now, 30, { v: trend('udt' + (P?.id || ''), S.udt, 30, { drift: 0.4, vol: 0.02, dec: 2 }) }), [now, P]);
  const rep = [['Heater band · barrel', 14], ['Haul-off belt slip', 11], ['Vacuum pump trip', 9], ['Cutter blade', 8], ['Hydraulic leak · IMM', 7], ['Ejector limit switch', 6], ['Gearbox bearing', 3]].map(([name, v]) => ({ name, v }));
  return <Board>
    <Stats items={[
      { label: 'Unplanned downtime', value: nf(S.udt), unit: '%', ...(P ? { sub: `Group ${nf(GROUP.udt)} %` } : { d: '0.4 pts', up: true, good: false, sub: 'against last month' }) },
      { label: 'MTBF', value: nf(S.mtbf, 0), unit: 'h', sub: 'Production machines' }, { label: 'MTTR', value: nf(S.mttr), unit: 'h', sub: 'Stop to restart' },
      { label: 'PM adherence', value: nf(S.pm, 0), unit: '%', sub: 'Target 95 %' }, { label: 'Open breakdowns', value: stateCounts(scope(P?.id).filter(m => m.type !== 'water' && m.type !== 'air')).stop, sub: 'Work order open for each' },
      { label: 'Repeat failures', value: P ? 4 : 23, sub: 'Same fault inside 30 days' }]} />
    <div className="grid g21">
      <Card title="Unplanned downtime by plant" sub="% of planned time · this month" actions={<Leg items={[['Target 4.5 %', p.axis, 1]]} />}>
        <Chart data={byPlant('udt')} dec={0} tipDec={1} unit="%" height={236} barSize={28} yWidth={34} yDomain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} refs={[{ y: 4.5 }]} colorFn={d => (P && d.id !== P.id ? p.faint : d.v > 9 ? p.bad : p.main)} series={[{ key: 'v', name: 'Unplanned downtime', type: 'bar' }]} />
      </Card>
      <Finding agent="Maintenance agent"
        lines={['Begusarai EX-11 is stopped for a gearbox output bearing defect.', 'The agent read the OEM manual and the last two repairs: replace bearing 22320 and check the shaft seat. Planned time 3.5 h.']}
        facts={[['Work order', 'Raised in Dynamics 365'], ['Spare', 'Bearing 22320 · reserved, in stock'], ['Vibration warning', '9 days before the stop']]}
        actions={['Open the repair steps', 'Call the standby fitter', 'Add to the daily report']} />
    </div>
    <Card title="Breakdown log" sub="today · assistance from OEM manuals and past fixes">
      <Grid rows={bd.length ? bd : BREAKDOWNS} cols={[{ label: 'Plant', f: b => PLANT[b[0]].name }, { label: 'Machine', f: b => b[1] }, { label: 'Fault', f: b => b[2], wrap: 1 }, { label: 'Status', f: b => b[3], cls: b => (b[3] === 'Open' ? 'bad' : 'good') },
        { label: 'Stop', n: 1, f: b => `${nf(b[4])} h` }, { label: 'Same fault in 90 days', n: 1, f: b => b[5], cls: b => (b[5] > 2 ? 'warn' : '') }, { label: 'Spare', f: b => b[6], cls: () => 'mut' }]} />
    </Card>
    <div className="grid g3">
      <Card title="MTBF by plant" sub="hours"><Chart data={byPlant('mtbf')} dec={0} unit="h" height={200} barSize={24} yWidth={34} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'MTBF', type: 'bar' }]} /></Card>
      <Card title="Repeat failures" sub="number in 30 days · group"><Rows data={rep} dec={0} yWidth={136} height={200} /></Card>
      <Card title="Unplanned downtime trend" sub={`% · 30 days · ${P ? P.name : 'group'}`}><Chart data={tr} x="t" time dec={1} unit="%" height={200} yWidth={34} yDomain={[4, 'auto']} refs={[{ y: 4.5, label: 'Target' }]} series={[{ key: 'v', name: 'Unplanned downtime' }]} /></Card>
    </div>
  </Board>;
}

/* ============================ Maintenance 2 · extruder drive health ============================ */
function DriveHealth({ c }) {
  const p = useTones(); const [P] = usePlant(); const all = useMemo(() => drives(), []); const list = all.filter(d => !P || d.plant === P.id);
  const st = d => (d.health < 60 ? 'bad' : d.health < 78 ? 'warn' : 'good'); const n = k => list.filter(d => st(d) === k).length;
  const flagged = list.filter(d => d.health < 78).sort((a, b) => a.health - b.health);
  const vel = useMemo(() => { const v = trend('beg-vel', 2.4, 30, { vol: 0.03 }); return daily(c.db.now, 30, { v: v.map((x, i) => +(i < 18 ? x : x + ((i - 18) / 11) ** 1.6 * 4.6).toFixed(2)) }); }, [c.db.now]);
  const groups = (P ? [P] : PLANTS.filter(x => x.drives)).map(x => ({ title: x.name, list: all.filter(d => d.plant === x.id) }));
  return <Board only="drives" meta="4 vibration sensors on each drive · 384 sensors">
    <Stats items={[
      { label: 'Drives monitored', value: list.length, sub: `${list.length * 4} sensors: motor DE, NDE, gearbox in, out` }, { label: 'Healthy', value: n('good'), sub: 'No fault found' },
      { label: 'Watch', value: n('warn'), sub: 'Drift: plan in the next PM' }, { label: 'Act now', value: n('bad'), sub: 'Fault with a reason' },
      { label: 'Stops avoided', value: P ? 2 : 11, unit: 'this year', sub: P ? '14 h of downtime' : '86 h of downtime' }]} />
    <div className="grid g21">
      <Card title="Health of every extruder drive" sub="one tile for each drive · health index 0 to 100" actions={<Leg items={[['Healthy', p.good], ['Watch', p.warn], ['Act now', p.bad]]} />}>
        {groups.map(g => <React.Fragment key={g.title}>{groups.length > 1 && <div className="ppx-wt"><b>{g.title}</b><span>{g.list.length} drives</span></div>}
          <div className="ppx-wall" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(58px, 1fr))' }}>{g.list.map(d => <div key={d.plant + d.id} className={`ppx-m ${st(d) === 'bad' ? 'stop' : st(d) === 'warn' ? 'flag' : ''}`}
            title={`${d.plantName} ${d.id} · line ${d.line} · health ${d.health} · ${nf(d.vel)} mm/s${d.fault ? ' · ' + d.fault : ''}`} style={{ cursor: 'default' }}><i style={{ background: `var(--${st(d)})` }} />{d.id.slice(4)} · {d.health}</div>)}</div></React.Fragment>)}
      </Card>
      <Finding agent="Asset health agent"
        lines={['Begusarai DRV-06 (line EX-11): gearbox output bearing defect.', 'Velocity rose from 2.4 to 7.0 mm/s in 12 days with outer-race frequency peaks. The line is stopped for the repair.']}
        facts={[['First warning', '9 days ago'], ['Fault frequency', 'BPFO 87 Hz and harmonics'], ['Next at risk', 'Haridwar DRV-02 · screen pack load']]}
        actions={['Open the work order', 'Order a second bearing', 'Add to the weekly review']} />
    </div>
    <div className="grid g2">
      <Card title="Gearbox output velocity · Begusarai DRV-06" sub="mm/s RMS · 30 days" actions={<Leg items={[['Velocity', p.main, 1]]} />}>
        <Chart data={vel} x="t" time dec={1} unit="mm/s" height={224} yDomain={[0, 8]} ticks={[0, 2, 4, 6, 8]} yWidth={30} refs={[{ y: 4.5, label: 'Alert 4.5', color: p.warn }, { y: 7.1, label: 'Trip 7.1', color: p.bad, pos: 'insideTopLeft' }]} series={[{ key: 'v', name: 'Velocity' }]} />
      </Card>
      <Card title="Drives that need action" sub="fault reason and remaining life">
        <Grid rows={flagged} max={7} cols={[{ label: 'Plant', k: 'plantName' }, { label: 'Drive', k: 'id' }, { label: 'Line', k: 'line' }, { label: 'Health', n: 1, f: d => <Bar v={d.health} max={100} color={`var(--${st(d)})`} /> },
          { label: 'Velocity', n: 1, f: d => `${nf(d.vel)} mm/s` }, { label: 'Fault reason', k: 'fault', wrap: 1 }, { label: 'Life left', n: 1, f: d => (d.rul === 0 ? 'Stopped' : `${d.rul} d`), cls: d => (d.rul < 10 ? 'bad' : '') }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Maintenance 3 · PM and checklists ============================ */
function PmChecklists() {
  const p = useTones(); const [P] = usePlant(); const S = P || GROUP; const due = useMemo(() => pmDue(P?.id), [P]); const f = P ? P.total / GROUP.machines : 1;
  const wk = trend('pmw' + (P?.id || ''), S.pm, 12, { drift: 9, vol: 0.012, dec: 0 }).map((v, i) => ({ name: 'W' + (i + 1), v }));
  return <Board meta="PM triggers from run hours, shots and batches">
    <Stats items={[
      { label: 'PM adherence', value: nf(S.pm, 0), unit: '%', sub: 'Target 95 %' }, { label: 'PM due this week', value: Math.round(212 * f), sub: 'By run hours, shots and batches' },
      { label: 'Overdue', value: Math.round(17 * f) || 1, sub: 'Past 100 % of the interval' }, { label: 'Checklists done', value: nf(P ? 94.5 : 92.8), unit: '%', sub: 'On tablet, with photo' },
      { label: 'PM by condition', value: nf(38, 0), unit: '%', sub: 'Not by the calendar' }]} />
    <div className="grid g21">
      <Card title="PM due and overdue" sub="% of the interval used">
        <Grid rows={due} cols={[{ label: 'Plant', k: 'plant' }, { label: 'Machine', k: 'id' }, { label: 'Task', k: 'task', wrap: 1 }, { label: 'Basis', k: 'basis', cls: () => 'mut' },
          { label: 'Interval used', n: 1, f: x => <Bar v={x.pct} min={60} max={115} text={`${x.pct} %`} color={x.pct >= 100 ? 'var(--bad)' : x.pct > 94 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Due', n: 1, k: 'due', cls: x => (x.due === 'Overdue' ? 'bad' : '') }]} />
      </Card>
      <Finding agent="PM agent"
        lines={['PM follows run hours, shots and batches, so a busy machine is serviced sooner.', `${Math.round(17 * f) || 1} tasks are past the interval. The agent placed each one in the next die or mould change.`]}
        facts={[['Lowest adherence', 'Begusarai 81 %'], ['Tasks moved into changeovers', `${Math.round(41 * f) || 2}`], ['Production hours saved', `${nf(63 * f, 0)} h a month`]]}
        actions={['Approve the PM plan', 'Send checklists to tablets']} />
    </div>
    <div className="grid g3">
      <Card title="PM adherence by plant" sub="% · this month" actions={<Leg items={[['Target 95 %', p.axis, 1]]} />}>
        <Chart data={byPlant('pm')} dec={0} unit="%" height={200} barSize={24} yWidth={34} yDomain={[70, 100]} ticks={[70, 80, 90, 100]} refs={[{ y: 95 }]} colorFn={d => (P && d.id !== P.id ? p.faint : d.v < 85 ? p.bad : p.main)} series={[{ key: 'v', name: 'PM adherence', type: 'bar' }]} />
      </Card>
      <Card title="PM adherence trend" sub={`% · 12 weeks · ${P ? P.name : 'group'}`}><Chart data={wk} dec={0} unit="%" height={200} yWidth={34} series={[{ key: 'v', name: 'PM adherence' }]} /></Card>
      <Card title="Checklists by asset type" sub="% done on time"><Rows data={[['Extrusion lines', 95], ['Injection moulding', 93], ['CPD mixers', 96], ['Chillers and towers', 89], ['Compressors', 91], ['Other machines', 84]].map(([name, v]) => ({ name, v }))} dec={0} unit="%" yWidth={128} height={200} /></Card>
    </div>
  </Board>;
}

/* ============================ Maintenance 4 · spares, dies and moulds ============================ */
function SparesTools() {
  const p = useTones(); const [P] = usePlant(); const tools = useMemo(() => toolLife(P?.id), [P]); const f = P ? P.total / GROUP.machines : 1;
  const ext = ofType(scope(P?.id), 'ext'); const bands = [[0, 8000], [8000, 14000], [14000, 20000], [20000, 26000]].map(([a, b]) => ({ name: `${a / 1000} to ${b / 1000}`, v: ext.filter(m => m.screwH >= a && m.screwH < b).length }));
  return <Board meta="Stock from Dynamics 365 · tool life from run hours and shots">
    <Stats items={[
      { label: 'Spares stock value', value: '₹' + nf(14.6 * f), unit: 'crore', sub: `${Math.round(4120 * f)} items` }, { label: 'Items below minimum', value: Math.round(31 * f) || 2, sub: 'Checked against PM due' },
      { label: 'Dies above 85 % life', value: tools.filter(t => t.kind === 'Die' && t.pct > 85).length, sub: 'Polish or replace' }, { label: 'Moulds above 85 % life', value: ofType(scope(P?.id), 'imm').filter(m => m.life > 85).length, sub: 'Service by shot count' },
      { label: 'Screw and barrel sets due', value: ext.filter(m => m.screwH > 20000).length, sub: 'Above 20,000 run hours' }]} />
    <div className="grid g21">
      <Card title="Spares against what is due" sub="stock, minimum and lead time">
        <Grid rows={SPARES} cols={[{ label: 'Spare', f: s => s[0] }, { label: 'Stock', n: 1, f: s => Math.max(1, Math.round(s[1] * (P ? 0.4 : 1))) }, { label: 'Needed for PM due', n: 1, f: s => Math.max(1, Math.round(s[2] * (P ? 0.4 : 1))) },
          { label: 'Status', f: s => s[3], cls: s => (s[3] === 'Low' ? 'bad' : 'good') }, { label: 'Lead time', n: 1, f: s => `${s[4]} d` }]} />
      </Card>
      <Finding agent="Spares agent"
        lines={['Three spares are below what the PM plan needs in the next 30 days.', 'The screw and barrel set has a lead time of 75 days. Two lines pass 20,000 run hours before a set can arrive.']}
        facts={[['Raise now', 'Screw and barrel set 90 mm · 1'], ['Also low', 'Vacuum pump seal, cutter blade'], ['Dead stock found', '₹1.1 crore · no use in 24 months']]}
        actions={['Create the purchase requests', 'Send to the stores head']} />
    </div>
    <div className="grid g2">
      <Card title="Die and mould life used" sub="% of rated life · highest ten" actions={<Leg items={[['Change at 90 %', p.bad, 1]]} />}>
        <Rows data={tools.map(t => ({ name: `${t.plant.slice(0, 4)} ${t.id}`, v: t.pct, tip: t.tool }))} dec={0} unit="%" yWidth={104} height={250} refs={[{ x: 90, color: p.bad }]} colorFn={d => (d.v >= 90 ? p.bad : p.main)} />
      </Card>
      <Card title="Screw and barrel run hours" sub="number of extrusion lines by thousand run hours"><Chart data={bands} dec={0} unit="lines" height={250} barSize={44} yWidth={30} colorFn={d => (d.name.startsWith('20') ? p.warn : p.main)} series={[{ key: 'v', name: 'Lines', type: 'bar' }]} /></Card>
    </div>
  </Board>;
}

/* ============================ Utility 1 · energy ============================ */
function Energy({ c }) {
  const p = useTones(); const [P] = usePlant(); const S = P || GROUP; const rows = useMemo(() => energyRows(), []); const R = P ? rows.find(x => x.id === P.id) : null;
  const tr = useMemo(() => daily(c.db.now, 30, { v: trend('kwh' + (P?.id || ''), S.kwh, 30, { drift: -11, vol: 0.006, dec: 0 }) }), [c.db.now, P]);
  const mwh = R ? R.mwh : rows.reduce((s, x) => s + x.mwh, 0), idle = R ? R.idle : avg(rows, x => x.idle);
  return <Board meta="Energy meter on every feeder · 1 min">
    <Stats items={[
      { label: 'Energy per tonne', value: nf(S.kwh, 0), unit: 'kWh', ...(P ? { sub: `Group ${GROUP.kwh} kWh` } : { d: '2.1 %', good: true, sub: 'against last month' }) },
      { label: 'Energy used', value: nf(mwh, 0), unit: 'MWh a day', sub: `₹${nf(mwh * 7.4 / 100, 1)} lakh a day` }, { label: 'Idle-time energy', value: nf(idle), unit: '%', sub: 'Machine on, no output' },
      { label: 'Non-production draw', value: nf(R ? R.nonprod : 9.1), unit: '%', sub: 'Lights, air and water at stop' }, { label: 'Energy cost per tonne', value: '₹' + nf(S.kwh * 7.4, 0), sub: 'At ₹7.40 per kWh' }]} />
    <div className="grid g21">
      <Card title="Energy per tonne by plant" sub="kWh/t · this month against the best week" actions={<Leg items={[['This month', p.main], ['Best week', p.base]]} />}>
        <Chart data={rows.map(x => ({ name: x.name, v: x.kwh, b: x.best }))} dec={0} unit="kWh/t" height={236} barSize={17} yWidth={38} yDomain={[300, 480]} ticks={[300, 350, 400, 450]} series={[{ key: 'v', name: 'This month', type: 'bar' }, { key: 'b', name: 'Best week', type: 'bar', color: p.base }]} />
      </Card>
      <Finding agent="Energy agent"
        lines={['Athal uses 436 kWh for each tonne, 38 kWh above Haridwar.', 'Two compressors and the chilled-water pumps stay loaded when moulding stops. The best week of Athal shows 396 kWh is possible.']}
        facts={[['Idle-time energy, Athal', `${nf(rows[2].idle)} %`], ['Gap to own best week', '40 kWh/t'], ['Value', '₹1.4 crore a year']]}
        actions={['Send the stop rule for utilities', 'Open the compressed air board', 'Add to the energy review']} />
    </div>
    <div className="grid g3">
      <Card title="Energy by use" sub={`% of kWh · ${P ? P.name : 'group'}`}><Rows data={ENERGY_SPLIT.map(([name, v]) => ({ name, v }))} dec={0} unit="%" yWidth={128} height={212} /></Card>
      <Card title="Idle-time energy by plant" sub="% of kWh with the machine on and no output"><Chart data={rows.map(x => ({ name: x.name.slice(0, 4), tip: x.name, id: x.id, v: x.idle }))} dec={0} tipDec={1} unit="%" barSize={24} yWidth={30} colorFn={pickCol(P, p)} series={[{ key: 'v', name: 'Idle-time energy', type: 'bar' }]} /></Card>
      <Card title="Energy per tonne trend" sub={`kWh/t · 30 days · ${P ? P.name : 'group'}`}><Chart data={tr} x="t" time dec={0} unit="kWh/t" yWidth={38} series={[{ key: 'v', name: 'Energy per tonne' }]} /></Card>
    </div>
    <Card title="Specific energy by machine type" sub="kWh per kg · per shot · per batch">
      <Grid rows={[['Extrusion lines', 'kWh per kg', 0.27, 0.24, '145 lines'], ['Injection moulding', 'kWh per kg', 0.61, 0.54, '186 machines'], ['Injection moulding', 'kWh per shot', 0.085, 0.078, '186 machines'], ['CPD mixers', 'kWh per batch', 21.4, 19.6, '46 sets'], ['Chilled water', 'kW per TR', 0.82, 0.71, '36 chillers'], ['Compressed air', 'kW per cfm', 0.178, 0.158, '33 compressors']]}
        cols={[{ label: 'Machine type', f: x => x[0] }, { label: 'Measure', f: x => x[1], cls: () => 'mut' }, { label: 'Now', n: 1, f: x => nf(x[2], x[2] < 1 ? 3 : 1) }, { label: 'Best plant', n: 1, f: x => nf(x[3], x[3] < 1 ? 3 : 1) },
          { label: 'Gap', n: 1, f: x => `${nf((x[2] / x[3] - 1) * 100, 0)} %`, cls: x => (x[2] / x[3] > 1.12 ? 'warn' : '') }, { label: 'Scope', f: x => x[4], cls: () => 'mut' }]} />
    </Card>
  </Board>;
}

/* ============================ Utility 2 · chilled water ============================ */
function ChilledWater({ c }) {
  const p = useTones(); const [P] = usePlant(); const list = ofType(scope(P?.id), 'water'), ch = list.filter(m => m.sub === 'Chiller'), run = ch.filter(m => m.state === 'run');
  const rows = energyRows(); const band = P ? rows.find(x => x.id === P.id).chwBand : Math.round(avg(rows, x => x.chwBand));
  const HOUR = 3600e3; const sup = useMemo(() => { const r = rng('chn-sup'); return Array.from({ length: 48 }, (_, i) => ({ t: c.db.now - (47 - i) * HOUR / 2, v: +(12 + (r() - 0.5) * 0.5 + (i > 30 ? Math.min(2.4, (i - 30) * 0.2) : 0)).toFixed(1), d: +(4.6 + (r() - 0.5) * 0.3 - (i > 30 ? Math.min(2.2, (i - 30) * 0.18) : 0)).toFixed(1) })); }, [c.db.now]);
  const groups = P ? ['Chiller', 'Cooling tower', 'Pump'].map(s => ({ title: s + 's', list: list.filter(m => m.sub === s) })) : PLANTS.map(x => ({ title: x.name, list: list.filter(m => m.plant === x.id) }));
  return <Board meta="RTD in and out on each chiller · energy meter on each machine">
    <Stats items={[
      { label: 'Chillers running', value: run.length, unit: `of ${ch.length}`, sub: 'Standby rotation is on' }, { label: 'Supply in band', value: band, unit: '%', sub: '11 to 13 °C during production' },
      { label: 'Average ΔT', value: nf(avg(run, m => m.dt)), unit: '°C', sub: 'Design 5 °C' }, { label: 'Specific power', value: nf(avg(run, m => m.kwtr), 2), unit: 'kW/TR', sub: 'Chillers only' },
      { label: 'Towers running', value: list.filter(m => m.sub === 'Cooling tower' && m.state === 'run').length, unit: `of ${list.filter(m => m.sub === 'Cooling tower').length}`, sub: 'Fan power metered' },
      { label: 'Pumps running', value: list.filter(m => m.sub === 'Pump' && m.state === 'run').length, unit: `of ${list.filter(m => m.sub === 'Pump').length}`, sub: 'Run for the plan' }]} />
    <div className="grid g21">
      <Card title="Supply temperature and ΔT · Chennai CH-02" sub="°C · last 24 hours" actions={<Leg items={[['Supply', p.main, 1], ['ΔT', p.base, 1], ['Supply band', p.faint]]} />}>
        <Chart data={sup} x="t" time hours dec={0} tipDec={1} unit="°C" height={236} yDomain={[0, 16]} ticks={[0, 4, 8, 12, 16]} yWidth={30} bands={[{ y1: 11, y2: 13, color: p.main, opacity: 0.08 }]} refs={[{ y: 3, label: 'ΔT low limit 3', color: p.bad, pos: 'insideBottomRight' }]}
          series={[{ key: 'v', name: 'Supply' }, { key: 'd', name: 'ΔT', color: p.base }]} />
      </Card>
      <Finding agent="Water delivery agent"
        lines={['Chennai CH-02: ΔT fell from 4.6 to 2.4 °C in 8 hours and supply left the band.', 'Load and flow did not change. The condenser approach is high, so the condenser tubes are fouled.']}
        facts={[['Effect on quality', 'Warm vacuum tanks on 4 lines'], ['Standby', 'CH-03 is ready'], ['Extra power', '11 kW']]}
        actions={['Start CH-03, stop CH-02', 'Raise a condenser cleaning', 'Tell the extrusion shift']} />
    </div>
    <Card title={`Chillers, cooling towers and pumps · ${P ? P.name : '8 plants'}`} sub={`${list.length} machines · select a tile`} actions={<StateLeg keys={['run', 'stby', 'stop']} />}><Wall groups={groups} /></Card>
    <div className="grid g2">
      <Card title="ΔT by chiller" sub={`°C · running chillers${P ? '' : ' · lowest twelve'}`} actions={<Leg items={[['Low limit 3 °C', p.bad, 1]]} />}>
        <Chart data={[...run].sort((a, b) => a.dt - b.dt).slice(0, 12).map(m => ({ name: `${PLANT[m.plant].short} ${m.id.slice(3)}`, tip: `${PLANT[m.plant].name} ${m.id}`, v: m.dt }))} dec={0} tipDec={1} unit="°C" height={212} barSize={20} yWidth={30} angle={-35} refs={[{ y: 3, color: p.bad }]} colorFn={d => (d.v < 3 ? p.bad : p.main)} series={[{ key: 'v', name: 'ΔT', type: 'bar' }]} />
      </Card>
      <Card title="Chillers" sub="load, ΔT and specific power">
        <Grid rows={[...run].sort((a, b) => a.dt - b.dt)} max={6} cols={[{ label: 'Plant', f: m => PLANT[m.plant].name }, { label: 'Chiller', k: 'id' }, { label: 'Size', n: 1, f: m => `${m.tr} TR` }, { label: 'Load', n: 1, f: m => <Bar v={m.load} max={100} text={`${m.load} %`} /> },
          { label: 'Supply', n: 1, f: m => `${nf(m.supply)} °C` }, { label: 'ΔT', n: 1, f: m => `${nf(m.dt)} °C`, cls: m => (m.dt < 3 ? 'bad' : '') }, { label: 'kW/TR', n: 1, f: m => nf(m.kwtr, 2) }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Utility 3 · compressed air ============================ */
function CompressedAir({ c }) {
  const p = useTones(); const [P] = usePlant(); const list = ofType(scope(P?.id), 'air'), run = list.filter(m => m.state === 'run'); const rows = energyRows();
  const leak = P ? rows.find(x => x.id === P.id).leak : rows.reduce((s, x) => s + x.leak, 0);
  const HOUR = 3600e3; const day = useMemo(() => { const r = rng('ath-air'); return Array.from({ length: 48 }, (_, i) => { const stop = i >= 26 && i <= 34; return { t: c.db.now - (47 - i) * HOUR / 2, prod: +(stop ? 0.2 + r() * 0.2 : 4.6 + r() * 0.6).toFixed(1), air: Math.round(stop ? 118 + r() * 8 : 196 + r() * 14) }; }); }, [c.db.now]);
  return <Board meta="Load and unload relay and energy meter on each compressor">
    <Stats items={[
      { label: 'Compressors running', value: run.length, unit: `of ${list.length}`, sub: 'Standby rotation is on' }, { label: 'Load factor', value: nf(avg(run, m => m.lf), 0), unit: '%', sub: 'Loaded time of running time' },
      { label: 'Specific power', value: nf(avg(run, m => m.sp), 3), unit: 'kW/cfm', sub: 'Best plant 0.158' }, { label: 'Leak load', value: leak, unit: 'kW', sub: 'Measured when production stops' },
      { label: 'Cost of leaks', value: '₹' + nf(leak * 8000 * 7.4 / 1e7, 2), unit: 'crore a year', sub: 'At ₹7.40 per kWh' }]} />
    <div className="grid g21">
      <Card title="Air power against production · Athal" sub="last 24 hours" actions={<Leg items={[['Compressor power, kW', p.main, 1], ['Moulding stop', p.faint]]} />}>
        <Chart data={day} x="t" time hours dec={0} unit="kW" height={236} yDomain={[0, 240]} ticks={[0, 60, 120, 180, 240]} yWidth={34} bands={[{ x1: day[26].t, x2: day[34].t, label: 'Production stopped' }]} refs={[{ y: 38, label: 'Leak load 38 kW', color: p.bad, pos: 'insideBottomRight' }]} series={[{ key: 'air', name: 'Compressor power' }]} />
      </Card>
      <Finding agent="Air delivery agent"
        lines={['Athal: two compressors stayed loaded for 4.5 h with moulding stopped.', 'With no user of air, the load is the leak: about 38 kW. One compressor is enough at a stop.']}
        facts={[['Leak load', '38 kW · 31 % of air power'], ['Rule', 'One compressor at a stop'], ['Value', '₹22 lakh a year']]}
        actions={['Apply the stop rule', 'Raise a leak survey', 'Add to the energy review']} />
    </div>
    <div className="grid g3">
      <Card title="Load factor by compressor" sub={`% · running${P ? '' : ' · lowest twelve'}`}>
        <Chart data={[...run].sort((a, b) => a.lf - b.lf).slice(0, 12).map(m => ({ name: `${PLANT[m.plant].short} ${m.id.slice(3)}`, tip: `${PLANT[m.plant].name} ${m.id}`, v: m.lf }))} dec={0} unit="%" height={212} barSize={16} yWidth={30} angle={-35} colorFn={d => (d.v < 40 ? p.warn : p.main)} series={[{ key: 'v', name: 'Load factor', type: 'bar' }]} />
      </Card>
      <Card title="Leak load by plant" sub="kW"><Rows data={rows.map(x => ({ name: x.name, v: x.leak }))} dec={0} unit="kW" yWidth={84} height={212} colorFn={d => (P && d.name !== P.name ? p.faint : p.main)} /></Card>
      <Card title="Compressors" sub="state, load and pressure">
        <Grid rows={[...list].sort((a, b) => (a.lf || 999) - (b.lf || 999))} max={6} cols={[{ label: 'Plant', f: m => PLANT[m.plant].short }, { label: 'Unit', k: 'id' }, { label: 'kW', n: 1, k: 'rated' },
          { label: 'Load', n: 1, f: m => (m.state === 'run' ? `${m.lf} %` : 'Standby'), cls: m => (m.state !== 'run' ? 'mut' : m.lf < 40 ? 'warn' : '') }, { label: 'bar', n: 1, f: m => nf(m.bar) }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ Utility 4 · demand and benchmark ============================ */
function DemandBenchmark({ c }) {
  const p = useTones(); const [P] = usePlant(); const rows = useMemo(() => energyRows(), []); const R = P ? rows.find(x => x.id === P.id) : null; const A = R || rows[2];
  const md = R ? R.md : rows.reduce((s, x) => s + x.md, 0), kva = R ? R.kva : rows.reduce((s, x) => s + x.kva, 0);
  const HOUR = 3600e3; const prof = useMemo(() => { const r = rng('md-' + A.id); return Array.from({ length: 48 }, (_, i) => { const h = ((i / 2 + 22) % 24); const sh = 0.78 + 0.16 * Math.sin(((h - 5) / 24) * Math.PI * 2) + (h > 17 && h < 20 ? 0.07 : 0);
    return { t: c.db.now - (47 - i) * HOUR / 2, v: Math.round(A.kva * Math.min(0.99, sh + r() * 0.04)) }; }); }, [c.db.now, A]);
  const league = [...rows].sort((a, b) => a.kwh - b.kwh);
  return <Board meta="Incomer meter of each plant · 15 min demand">
    <Stats items={[
      { label: 'Peak demand today', value: nf(md / 1000, 1), unit: 'MVA', sub: `${nf((md / kva) * 100, 0)} % of contract demand` }, { label: 'Contract demand', value: nf(kva / 1000, 1), unit: 'MVA', sub: P ? P.name : '8 plants' },
      { label: 'Power factor', value: nf(R ? R.pf : avg(rows, x => x.pf), 3), sub: 'Incentive above 0.95' }, { label: 'Plants above 95 % of contract', value: rows.filter(x => x.mdPct > 95).length, sub: 'Penalty risk' },
      { label: 'Gap to best plant', value: nf((P ? P.kwh : GROUP.kwh) - league[0].kwh, 0), unit: 'kWh/t', sub: `Best: ${league[0].name} ${league[0].kwh}` }]} />
    <div className="grid g21">
      <Card title={`Demand profile · ${A.name}`} sub="kVA · last 24 hours" actions={<Leg items={[['Demand', p.main, 1]]} />}>
        <Chart data={prof} x="t" time hours dec={0} unit="kVA" height={236} yWidth={44} yDomain={[Math.round(A.kva * 0.5), Math.round(A.kva * 1.05)]} refs={[{ y: A.kva, label: `Contract ${nf(A.kva, 0)}`, color: p.bad, pos: 'insideTopLeft' }, { y: Math.round(A.kva * 0.95), label: '95 %', color: p.warn, pos: 'insideBottomRight' }]} series={[{ key: 'v', name: 'Demand' }]} />
      </Card>
      <Finding agent="Demand agent"
        lines={[`${A.name} reached ${nf(A.mdPct, 0)} % of contract demand in the evening peak.`, 'Three CPD mixers and two chillers start in the same 15 minutes. A stagger of the starts keeps the peak below 95 %.']}
        facts={[['Peak today', `${nf(A.md, 0)} kVA`], ['Contract demand', `${nf(A.kva, 0)} kVA`], ['Penalty avoided', '₹3.8 lakh a month']]}
        actions={['Apply the start stagger', 'Send to the energy manager']} />
    </div>
    <div className="grid g3">
      <Card title="Peak demand against contract" sub="% of contract demand · today" actions={<Leg items={[['Contract', p.bad, 1]]} />}>
        <Chart data={rows.map(x => ({ name: x.name.slice(0, 4), tip: x.name, id: x.id, v: x.mdPct }))} dec={0} tipDec={1} unit="%" height={224} barSize={24} yWidth={34} yDomain={[60, 105]} ticks={[60, 70, 80, 90, 100]} refs={[{ y: 100, color: p.bad }]} colorFn={d => (P && d.id !== P.id ? p.faint : d.v > 95 ? p.warn : p.main)} series={[{ key: 'v', name: 'Peak demand', type: 'bar' }]} />
      </Card>
      <Card title="Plant-to-plant benchmark" sub="kWh per tonne · best first"><Rows data={league.map(x => ({ name: x.name, v: x.kwh }))} dec={0} unit="kWh/t" yWidth={84} height={224} colorFn={d => (P && d.name !== P.name ? p.faint : p.main)} /></Card>
      <Card title="Benchmark table" sub="each plant against the best plant">
        <Grid rows={league} cols={[{ label: 'Plant', k: 'name' }, { label: 'kWh/t', n: 1, k: 'kwh' }, { label: 'Air kW/cfm', n: 1, f: x => nf(x.air, 3) }, { label: 'kW/TR', n: 1, f: x => nf(x.kwtr, 2) }, { label: 'PF', n: 1, f: x => nf(x.pf, 3) }]} on={x => P?.id === x.id} />
      </Card>
    </div>
  </Board>;
}

export default { 'rejection-rework': Rejection, 'give-away': GiveAway, 'process-capability': Capability, 'material-reconciliation': Reconciliation, 'reliability': Reliability, 'drive-health': DriveHealth,
  'pm-checklists': PmChecklists, 'spares-tools': SparesTools, 'energy-intensity': Energy, 'chilled-water': ChilledWater, 'compressed-air': CompressedAir, 'demand-benchmark': DemandBenchmark };
