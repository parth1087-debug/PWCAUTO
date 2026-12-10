/* Navya Tyres boards, part A: plant KPI overview, live process flow, machine status, alerts and downtime, and tyre building.
   Data from analytics/tyre.js and analytics/tyre-a.js (3 plants, demo values). Colour rule: brand blue for the main series, grey for the comparison, status colours only for a status. */
import React, { useMemo, useState } from 'react';
import { Board, Card, Tag, Stats, Grid, Bar, Chips, Chart, Rows, Leg, Finding, Alerts, KV, useTones, usePlant, usePlantOr, useTabs, Scope, AssetPop, nf, fmtDur } from './tyre-ui.jsx';
import { Mimic, Pipe } from './kit.jsx';
import { PLANTS, PLANT, GROUP, SEGMENT, STAGES, assets, scopeAssets, stateCounts, ATYPES, ATYPE, FAMILY, STATES, STATE_COL, prodDays, T_ALERTS, DOWNTIME, r1 } from '../shared/analytics/tyre.js';
import { NOW_H, TARGET, hours, today, shifts, SHIFT_LOSS, costTyre, budgetTyre, figures, flow, critPath, builders, gtSeries, gtLimits, buildStops, SUPPLY, downtime, downtimeByPlant, downtimeByStage, STAGE_NAMES } from '../shared/analytics/tyre-a.js';

const pct = (v, d = 1) => `${nf(v, d)} %`;
const NOW_LABEL = `${String(NOW_H).padStart(2, '0')}:00`;
const ACSS = `
.tya-wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(70px, 1fr)); gap: 4px; }
.tya-wall.sm { grid-template-columns: repeat(auto-fill, minmax(62px, 1fr)); }
.tya-m { height: 32px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font-size: 10.5px; font-variant-numeric: tabular-nums; color: var(--text-2); display: flex; align-items: center; gap: 5px; padding: 0 6px; white-space: nowrap; overflow: hidden; cursor: pointer; }
.tya-m i { width: 7px; height: 7px; border-radius: 50%; flex: none; } .tya-m small { color: var(--muted); font-size: 9.5px; }
.tya-m.idle { background: var(--warn-soft); border-color: color-mix(in srgb, var(--warn) 45%, var(--line)); }
.tya-m.trip { background: var(--bad-soft); border-color: color-mix(in srgb, var(--bad) 45%, var(--line)); color: var(--bad); font-weight: 600; }
.tya-m.stop, .tya-m.stby { color: var(--muted); } .tya-m.flag { box-shadow: inset 0 0 0 1px var(--warn); } .tya-m:hover { border-color: var(--line-2); }
.tya-wt { font-size: 11.5px; color: var(--muted); font-weight: 600; margin: 14px 0 6px; display: flex; gap: 8px; align-items: baseline; } .tya-wt:first-child { margin-top: 0; } .tya-wt b { color: var(--text); font-size: 12.5px; }
.tya-fam { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); font-weight: 650; margin: 18px 0 2px; padding-top: 10px; border-top: 1px solid var(--line); } .tya-fam:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
.tya-sl { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 11.5px; color: var(--muted); } .tya-sl i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; }
.tya-sel { height: 28px; border: 1px solid var(--line); border-radius: 8px; padding: 0 8px; font-size: 12px; background: var(--bg); color: var(--text); }
.tya-notes { display: grid; gap: 6px; margin-top: 12px; } .tya-notes div { font-size: 12px; line-height: 1.45; padding: 7px 10px; border-radius: 6px; background: var(--warn-soft); } .tya-notes div.bad { background: var(--bad-soft); } .tya-notes b { font-weight: 650; margin-right: 6px; }
.ppx-stats.n7 { grid-template-columns: repeat(7, minmax(0, 1fr)); } .ppx-stats.n7 .ppx-stat .v { font-size: 25px; }
@media (max-width: 1280px) { .ppx-stats.n7 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 640px) { .ppx-stats.n7 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
const ST_KEYS = ['run', 'idle', 'chg', 'pm', 'stop', 'stby', 'trip'];
const SegLine = P => (P ? `${P.name} · ${SEGMENT[P.seg].toLowerCase()} · ${P.makes}` : '3 plants · car radial, truck and bus radial and two-wheeler');

/** One machine as a tile, coloured by run state. */
const Tile = ({ m, onClick, code }) => <button className={`tya-m ${m.state} ${m.sev ? 'flag' : ''}`} title={`${PLANT[m.plant].name} ${m.id} · ${m.label} · ${STATES[m.state]} for ${fmtDur(m.since)}${m.note ? ' · ' + m.note : ''}`} onClick={() => onClick(m)}>
  <i style={{ background: STATE_COL[m.state] }} />{code && <small>{m.plant}</small>}{m.id}</button>;
const StateLeg = ({ keys = ST_KEYS }) => <div className="tya-sl">{keys.map(k => <span key={k}><i style={{ background: STATE_COL[k] }} />{STATES[k]}</span>)}</div>;
/** More values of a machine in its window. */
function extraRows(m) {
  const P = PLANT[m.plant];
  if (m.type === 'builder') { const b = builders(m.plant).find(x => x.id === m.id); return [['Size', b.size], ['Build cycle', b.cycle ? `${b.cycle} s · target ${b.target} s` : '—'], ['Green tyre weight', `${nf(b.w, P.kg < 5 ? 3 : 2)} kg`]]; }
  if (m.type === 'press') return [['Cure time', `${nf(P.cure, 1)} min`], ['Type', m.label]];
  if (m.type === 'mixer') return [['Batch size', `${flow(m.plant).batchKg} kg`], ['Type', m.label]];
  return [['Type', m.label]];
}

/* ============================ 1 · Plant KPI overview ============================ */
function PlantOverview() {
  const p = useTones(); const [P, setP] = usePlant(); const f = figures(P); const t = today(P?.id);
  const [tab, tabs] = useTabs([{ id: 'g', label: 'Group' }, { id: 's', label: 'Plant scorecard' }, { id: 'h', label: 'Shift' }], SegLine(P));
  const days = useMemo(() => prodDays(P?.id), [P]);
  const rows = useMemo(() => PLANTS.map(q => { const fq = figures(q), tq = today(q.id), fl = flow(q.id); return { id: q.id, name: q.name, seg: SEGMENT[q.seg], made: tq.made, plan: tq.plan, pct: tq.pct, oee: q.oee, scrap: q.scrap, fpy: q.fpy, gradeA: q.gradeA,
    kwh: q.kwhTyre, steam: q.steamTyre, sec: q.sec, best: q.best, cost: costTyre(q), budget: budgetTyre(q), bott: STAGE_NAMES[fl.bott], costDay: fq.costDay }; }), []);
  const stages = useMemo(() => { const l = P ? [P] : PLANTS; return ['mix', 'comp', 'build', 'cure', 'finish'].map(k => ({ name: STAGE_NAMES[k], v: l.reduce((s, q) => { const fl = flow(q.id), st = fl.stages.find(x => x.k === k); return s + st.rate; }, 0), takt: l.reduce((s, q) => s + flow(q.id).takt, 0) })); }, [P]);
  const short = rows.filter(r => !P || r.id === P.id).sort((a, b) => a.pct - b.pct);
  return <Board meta={`MES, PLCs and energy meters · today to ${NOW_LABEL}`}><style>{ACSS}</style>
    <Stats items={[
      { label: `Tyres made to ${NOW_LABEL}`, value: nf(t.made, 0), sub: `plan ${nf(t.plan, 0)} · ${pct(t.pct)}`, good: t.pct >= 98 ? null : false, d: t.pct >= 98 ? null : `${nf(t.short, 0)} short`, up: false },
      { label: 'OEE · curing', value: nf(f.oee, 1), unit: '%', d: `${nf(TARGET.oee - f.oee, 1)} pts under ${TARGET.oee} %`, up: false, good: false },
      { label: 'Scrap', value: nf(f.scrap, 1), unit: '%', d: `target ${TARGET.scrap} %`, up: true, good: f.scrap > TARGET.scrap ? false : null },
      { label: 'First pass yield', value: nf(f.fpy, 1), unit: '%', sub: `target ${TARGET.fpy} %` },
      { label: 'Electricity per tyre', value: nf(f.kwh, 2), unit: 'kWh', sub: `${nf(f.sec, 2)} kWh/kg · best ${nf(f.best, 2)}` },
      { label: 'Steam per tyre', value: nf(f.steam, 1), unit: 'kg', sub: `${nf(f.steamKg, 2)} kg/kg · best ${nf(f.steamBest, 2)}` },
      { label: 'Energy cost per tyre', value: `₹${nf(f.cost, 0)}`, d: `budget ₹${nf(f.budget, 0)}`, good: f.cost <= f.budget, up: f.cost > f.budget },
    ]} />
    {tabs}
    {tab === 'g' && <>
      <div className="grid g21">
        <Card title={`Tyres made and OEE · 30 days · ${P ? P.name : 'group'}`} sub="Tyres a day as bars against the plan · OEE of curing as the line" actions={<Leg items={[['Tyres made', p.main], ['Plan', p.base, 1], ['OEE', p.main, 1]]} />}>
          <Chart data={days} x="t" time series={[{ key: 'made', name: 'Tyres made', type: 'bar', color: p.main }]} unit="tyres" dec={0} height={230} barSize={14} refs={[{ y: (P || GROUP).tyres, label: `Plan ${nf((P || GROUP).tyres, 0)}`, pos: 'insideBottomLeft' }]} colorFn={d => (d.made < d.plan * 0.95 ? 'var(--warn)' : null)} />
          <Chart data={days} x="t" time series={[{ key: 'oee', name: 'OEE', color: p.main }]} unit="%" dec={1} height={120} refs={[{ y: TARGET.oee, label: `Target ${TARGET.oee} %`, pos: 'insideTopLeft' }]} />
        </Card>
        <Card title="Output by stage now" sub={`Tyres an hour (or tyre sets) against the takt · ${P ? P.name : 'sum of 3 plants'}`} actions={<Leg items={[['Rate now', p.main], ['Under takt', 'var(--warn)']]} />}>
          <Rows data={stages} unit="tyres/h" dec={0} height={250} yWidth={96} refs={[{ x: stages[0].takt, label: `Takt ${nf(stages[0].takt, 0)}` }]} colorFn={d => (d.v < d.takt * 0.97 ? 'var(--warn)' : null)} />
          <div className="ppx-note" style={{ marginTop: 6 }}>Open the live process flow to see the stock between the stages.</div>
        </Card>
      </div>
      <div className="grid g2">
        <Card title={`Tyres made to ${NOW_LABEL} against plan`} sub="% of the plan to this hour · each plant makes a different tyre, so the % compares them · amber: under 95 %">
          <Chart data={rows.map(r => ({ name: `${r.name} · ${nf(r.made, 0)} of ${nf(r.plan, 0)}`, v: r1(r.pct, 1) }))} series={[{ key: 'v', name: 'Against plan', type: 'bar', color: p.main }]} unit="%" dec={0} tipDec={1} height={240} barSize={46} yDomain={[80, 102]}
            refs={[{ y: 100, label: 'Plan', pos: 'insideTopLeft' }]} colorFn={d => (d.v < 95 ? 'var(--warn)' : null)} />
        </Card>
        <Finding agent="Production Agent" lines={[P ? `${P.name} is at ${pct(today(P.id).pct)} of plan to ${NOW_LABEL}. The bottleneck now is ${STAGE_NAMES[flow(P.id).bott].toLowerCase()}.` : `The group made ${nf(t.made, 0)} tyres to ${NOW_LABEL}, ${nf(t.short, 0)} short of plan. OEE is ${nf(GROUP.oee, 1)} % against ${TARGET.oee} %.`,
          P?.id === 'SND' ? 'MX-03 tripped 12 min ago. TBR tread compound lasts 3 h. Move the batch to MX-02 now, or building stops at about 17:00.' : P?.id === 'PNE' ? 'Bead lines BD-01 and BD-02 make no beads. Bead stock lasts 1.2 h and TBM-17 already waits.' : P?.id === 'CHN' ? 'Curing runs under takt: 6 presses are in mould change and CP-114 has a bladder leak. Green tyre stock in front of curing rises.' : 'Three things hold the output now: the MX-03 trip at Sanand, curing under takt at Oragadam and the bead line stop at Chakan.']}
          facts={[['Lowest plant to plan', `${short[0].name} · ${pct(short[0].pct)}`, short[0].pct < 95 ? 'warn' : ''], ['Gap to OEE target', `${nf(TARGET.oee - f.oee, 1)} pts`], ['Value of OEE at target', '₹620 lakh a year']]}
          actions={['Open the process flow', 'Send the brief to the plant heads']} />
      </div>
    </>}
    {tab === 's' && <>
      <Card title="Plant scorecard" sub={`Select a row to see the same board for that plant · targets: OEE ${TARGET.oee} %, scrap ${TARGET.scrap} %, first pass yield ${TARGET.fpy} %, uniformity A grade ${TARGET.gradeA} % · red: far from target, amber: near`}>
        <Grid rows={rows} onPick={r => setP(P?.id === r.id ? null : r.id)} on={r => P?.id === r.id} cols={[
          { label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Segment', f: r => r.seg, cls: () => 'mut' },
          { label: `Made to ${NOW_LABEL}`, n: 1, f: r => nf(r.made, 0) }, { label: 'Against plan', n: 1, f: r => <Bar v={r.pct} min={80} max={100} text={pct(r.pct)} color={r.pct < 95 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'OEE', n: 1, f: r => <Bar v={r.oee} min={60} max={TARGET.oee} text={pct(r.oee)} color={r.oee < 80 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'Scrap', n: 1, f: r => pct(r.scrap), cls: r => (r.scrap > 2 * TARGET.scrap ? 'bad' : r.scrap > TARGET.scrap ? 'warn' : 'good') },
          { label: 'FPY', n: 1, f: r => pct(r.fpy), cls: r => (r.fpy < TARGET.fpy - 1.5 ? 'bad' : r.fpy < TARGET.fpy ? 'warn' : 'good') },
          { label: 'A grade', n: 1, f: r => (r.gradeA ? pct(r.gradeA) : '—'), cls: r => (!r.gradeA ? 'mut' : r.gradeA < TARGET.gradeA - 2 ? 'warn' : '') },
          { label: 'kWh/tyre', n: 1, f: r => nf(r.kwh, 2) }, { label: 'Steam kg/tyre', n: 1, f: r => nf(r.steam, 1) },
          { label: 'kWh/kg · best', n: 1, f: r => `${nf(r.sec, 2)} · ${nf(r.best, 2)}`, cls: r => (r.sec > r.best * 1.08 ? 'warn' : '') },
          { label: 'Energy ₹/tyre', n: 1, f: r => `₹${nf(r.cost, 0)} / ${nf(r.budget, 0)}`, cls: r => (r.cost > r.budget ? 'warn' : '') },
          { label: 'Bottleneck now', f: r => r.bott, cls: () => 'warn' }]}
          total={['Group', '', nf(today().made, 0), pct(today().pct), pct(GROUP.oee), pct(GROUP.scrap), pct(GROUP.fpy), pct(f.gradeA), nf(figures().kwh, 2), nf(figures().steam, 1), `${nf(GROUP.sec, 2)} · ${nf(GROUP.best, 2)}`, `₹${nf(figures().cost, 0)} / ${nf(figures().budget, 0)}`, '']} />
      </Card>
      <div className="grid g2">
        <Card title="OEE and scrap by plant" sub="% now · top: OEE · bottom: scrap · the grey bar is the group target" actions={<Leg items={[['Now', p.main], ['Target', p.base]]} />}>
          <Chart data={rows.map(r => ({ name: r.name, oee: r.oee, t: TARGET.oee }))} series={[{ key: 'oee', name: 'OEE', type: 'bar', color: p.main }, { key: 't', name: 'Target', type: 'bar', color: p.base }]} unit="%" dec={0} tipDec={1} height={150} barSize={26} yDomain={[60, 90]} ticks={[60, 70, 80, 90]} />
          <Chart data={rows.map(r => ({ name: r.name, scrap: r.scrap, t: TARGET.scrap }))} series={[{ key: 'scrap', name: 'Scrap', type: 'bar', color: p.main }, { key: 't', name: 'Target', type: 'bar', color: p.base }]} unit="%" dec={1} height={130} barSize={26} />
        </Card>
        <Card title="Energy per kg against the best week" sub="kWh/kg of tyre · each plant against its own best week" actions={<Leg items={[['Now', p.main], ['Best week', p.base]]} />}>
          <Rows data={rows.map(r => ({ name: r.name, now: r.sec, best: r.best }))} series={[{ key: 'now', name: 'Now', color: p.main }, { key: 'best', name: 'Best week', color: p.base }]} unit="kWh/kg" dec={2} height={290} yWidth={90} barSize={14} />
        </Card>
      </div>
    </>}
    {tab === 'h' && <ShiftTab P={P} />}
  </Board>;
}
function ShiftTab({ P }) {
  const p = useTones(); const h = useMemo(() => hours(P?.id), [P]); const sh = useMemo(() => shifts(P?.id), [P]);
  let cum = 0, cp = 0; const cumData = h.filter(x => x.v != null).map(x => { cum += x.v; cp += x.plan; return { name: x.name, made: cum, plan: cp }; });
  const loss = id => (P ? SHIFT_LOSS[P.id][id] : [/MX-03/, /BD-02/, /CP-114/].map(re => PLANTS.map(q => SHIFT_LOSS[q.id][id]).find(x => re.test(x))).find(Boolean) || SHIFT_LOSS.CHN[id]);
  return <>
    <div className="grid g21">
      <Card title={`Tyres made each hour today · ${P ? P.name : 'group'}`} sub={`Bars: tyres made · line: plan rate ${nf(h[0].plan, 0)} an hour · amber: under 90 % of plan · shift changes at 06:00 and 14:00`} actions={<Leg items={[['Made', p.main], ['Under 90 %', 'var(--warn)'], ['Plan', p.base, 1]]} />}>
        <Chart data={h} series={[{ key: 'v', name: 'Made', type: 'bar', color: p.main }]} unit="tyres" dec={0} height={280} barSize={22} refs={[{ y: h[0].plan, label: 'Plan', pos: 'insideTopRight' }]} colorFn={d => (d.v != null && d.v < d.plan * 0.9 ? 'var(--warn)' : null)} />
      </Card>
      <Card title="Made against plan · today" sub={`Tyres added up from 00:00 to ${NOW_LABEL}`} actions={<Leg items={[['Made', p.main, 1], ['Plan', p.base, 1]]} />}>
        <Chart data={cumData} series={[{ key: 'made', name: 'Made', color: p.main }, { key: 'plan', name: 'Plan', color: p.base, dash: '4 3', width: 1.5 }]} unit="tyres" dec={0} height={280} yWidth={56} />
      </Card>
    </div>
    <Card title="Shift summary" sub="Shift C ended at 06:00 and shift A at 14:00 · shift B started at 14:00">
      <Grid rows={sh} cols={[{ label: 'Shift', f: s => <b style={{ fontWeight: 600 }}>{s.name}</b> }, { label: 'Time', k: 'time', cls: () => 'mut' }, { label: 'Made', n: 1, f: s => (s.done ? nf(s.made, 0) : 'Started') }, { label: 'Plan', n: 1, f: s => nf(s.plan, 0) },
        { label: 'Against plan', n: 1, f: s => (s.done ? <Bar v={s.pct} min={80} max={100} text={pct(s.pct)} color={s.pct < 95 ? 'var(--warn)' : 'var(--brand)'} /> : '—') }, { label: 'Short', n: 1, f: s => (s.done ? nf(s.plan - s.made, 0) : '—') },
        { label: 'Lowest hour', n: 1, f: s => (s.done ? `${s.low} · ${nf(s.lowV, 0)}` : '—') }, { label: 'Main loss', f: s => loss(s.id), wrap: 1, cls: s => (s.done ? '' : 'warn') }]} />
    </Card>
  </>;
}

/* ============================ 2 · Live process flow ============================ */
const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const wrapTxt = (t, n) => String(t).split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
const VB = ({ x, y, w = 118, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={44} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 9} y={y + 15} style={T(10.5, 600, MUT)}>{label}</text><text x={x + 9} y={y + 36} style={{ ...T(17, 700, tone ? `var(--${tone})` : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{value}<tspan style={T(11, 400, MUT)}> {unit}</tspan></text></g>;
const TNAME = { mixer: 'Banbury mixers', extruder: 'Extruders', calender: 'Calenders', bead: 'Bead lines', builder: 'Machines', press: 'Presses', tuo: 'Uniformity', xray: 'X-ray' };
/** Bar of the machine states of a stage: the share of each state. */
const StateBar = ({ x, y, w, list }) => { const c = stateCounts(list); let o = 0; return <g>{ST_KEYS.filter(k => c[k]).map(k => { const ww = (c[k] / c.total) * w, el = <rect key={k} x={x + o} y={y} width={Math.max(0, ww - 1)} height={8} rx="1.5" style={{ fill: STATE_COL[k] }}><title>{`${STATES[k]}: ${c[k]}`}</title></rect>; o += ww; return el; })}</g>; };
const COLS = { raw: [16, 116], mix: [154, 190], b1: [366, 84], comp: [472, 220], b2: [714, 84], build: [820, 190], b3: [1032, 84], cure: [1138, 196], finish: [1356, 172], wh: [1550, 88] };
const BY = 92, BH = 276, MID = BY + 130;
function FlowView({ c, F, sel, pick }) {
  const P = F.P, S = Object.fromEntries(F.stages.map(s => [s.k, s]));
  const stage = (k, title, vbs) => { const [x, w] = COLS[k], s = S[k], bott = F.bott === k, on = sel === k, under = s.rate < F.takt * 0.97;
    return <g key={k} onClick={() => pick(k)} style={{ cursor: 'pointer' }} role="button" aria-label={title}>
      {bott && <g><rect x={x} y={BY - 26} width={92} height={18} rx="4" style={{ fill: 'var(--warn)' }} /><text x={x + 46} y={BY - 13} textAnchor="middle" style={T(10.5, 700, '#fff')}>BOTTLENECK</text></g>}
      <rect x={x} y={BY} width={w} height={BH} rx="8" style={{ fill: 'var(--bg)', stroke: on ? 'var(--brand)' : bott ? 'var(--warn)' : 'var(--m-eq-3)', strokeWidth: on || bott ? 2.2 : 1.1 }} />
      <text x={x + 12} y={BY + 24} style={T(15, 700)}>{title}</text>
      {s.byType.map((t, i) => <g key={t.type}><text x={x + 12} y={BY + 46 + i * 18} style={T(12, 400, MUT)}>{TNAME[t.type]}</text>
        <text x={x + w - 12} y={BY + 46 + i * 18} textAnchor="end" style={{ ...T(12.5, 650, t.run === 0 ? 'var(--bad)' : t.run < t.total * 0.75 ? 'var(--warn)' : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{t.run} / {t.total} run</text></g>)}
      <StateBar x={x + 12} y={BY + 55 + (s.byType.length - 1) * 18} w={w - 24} list={s.machines} />
      {vbs.map((v, i) => <VB key={v.label} x={x + 12} y={BY + 74 + (s.byType.length - 1) * 18 + i * 50} w={w - 24} {...v} />)}
      <text x={x + 12} y={BY + BH - 62} style={T(11, 400, MUT)}>{s.cap ? `Load ${nf(s.load, 0)} % of ${nf(s.cap, 0)} an hour` : 'No output now'}</text>
      {wrapTxt(s.note, Math.floor((w - 24) / 6.1)).slice(0, 3).map((l, i) => <text key={i} x={x + 12} y={BY + BH - 42 + i * 14} style={T(11.5, 600, bott || under ? 'var(--warn)' : MUT)}>{l}</text>)}
    </g>; };
  const buf = (k, label, v, min, sub) => { const [x, w] = COLS[k], low = v < min, lvl = Math.min(1, v / (min * 2.5)), y = BY + 46, h = 140;
    return <g key={k}><text x={x + w / 2} y={BY + 22} textAnchor="middle" style={T(11, 650, MUT)}>{label[0]}</text><text x={x + w / 2} y={BY + 36} textAnchor="middle" style={T(11, 650, MUT)}>{label[1]}</text>
      <rect x={x + 14} y={y} width={w - 28} height={h} rx="5" style={{ fill: 'var(--m-eq-2)', stroke: low ? 'var(--warn)' : 'var(--m-eq-3)', strokeWidth: low ? 1.8 : 1 }} />
      <rect x={x + 16} y={y + h - 2 - (h - 4) * lvl} width={w - 32} height={(h - 4) * lvl} rx="3" style={{ fill: low ? 'var(--warn)' : 'var(--brand)', opacity: 0.32 }} />
      <line x1={x + 10} x2={x + w - 10} y1={y + h - 2 - (h - 4) * Math.min(1, min / (min * 2.5))} y2={y + h - 2 - (h - 4) * Math.min(1, min / (min * 2.5))} stroke="var(--m-muted)" strokeDasharray="3 3" />
      <text x={x + w / 2} y={y + h + 26} textAnchor="middle" style={{ ...T(20, 700, low ? 'var(--warn)' : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{nf(v, 1)} h</text>
      <text x={x + w / 2} y={y + h + 44} textAnchor="middle" style={T(11, 400, low ? 'var(--warn)' : MUT)}>{sub}</text></g>; };
  const arrow = (a, b) => <Pipe key={a + b} kind="material" pts={[[COLS[a][0] + COLS[a][1], MID], [COLS[b][0] - 2, MID]]} arrow w={4} />;
  const [rx, rw] = COLS.raw, [wx, ww] = COLS.wh;
  return <Mimic c={c} w={1654} h={438} legend={false}>
    <text x={16} y={26} style={T(15, 700)}>{P.name} · {SEGMENT[P.seg].toLowerCase()}</text>
    <text x={16} y={46} style={T(12, 400, MUT)}>{`Takt ${nf(F.takt, 0)} tyres an hour · plan ${nf(P.tyres, 0)} a day · rates in tyres (or tyre sets) an hour · select a stage for its machines`}</text>
    <g><rect x={rx} y={BY} width={rw} height={BH} rx="8" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} /><text x={rx + 10} y={BY + 24} style={T(14, 700)}>Raw materials</text>
      {['Natural rubber', 'Synthetic rubber', 'Carbon black', 'Silica', 'Oil, chemicals', 'Steel cord', 'Fabric cord', 'Bead wire'].map((l, i) => <text key={l} x={rx + 10} y={BY + 50 + i * 21} style={T(12, 400, MUT)}>{l}</text>)}</g>
    {stage('mix', 'Mixing', [{ label: 'BATCHES', value: nf(F.batches, 0), unit: `/h · ${F.batchKg} kg`, tone: F.bott === 'mix' ? 'warn' : null }, { label: 'RATE', value: nf(S.mix.rate, 0), unit: 'tyres/h' }])}
    {buf('b1', ['COMPOUND', 'STOCK'], F.stock.compound, F.minStock.compound, F.stock.compound < F.minStock.compound ? `min ${F.minStock.compound} h · short` : `min ${F.minStock.compound} h`)}
    {stage('comp', 'Components', [{ label: 'RATE', value: nf(S.comp.rate, 0), unit: 'tyre sets/h', tone: F.bott === 'comp' ? 'warn' : null }])}
    {buf('b2', ['COMPONENT', 'STOCK'], F.stock.comp, F.minStock.comp, P.id === 'PNE' ? 'beads · short' : `min ${F.minStock.comp} h`)}
    {stage('build', 'Building', [{ label: 'GREEN TYRES', value: nf(S.build.rate, 0), unit: '/h' }])}
    {buf('b3', ['GREEN TYRE', 'STOCK'], F.stock.green, F.minStock.green, P.id === 'SND' ? '96 on hold' : `max ${F.maxGreen} h`)}
    {stage('cure', 'Curing', [{ label: 'CURES', value: nf(S.cure.rate, 0), unit: '/h', tone: F.bott === 'cure' ? 'warn' : null }, { label: 'CURE TIME', value: nf(P.cure, 1), unit: 'min · main size' }])}
    {stage('finish', 'Final finish', [{ label: 'TYRES', value: nf(S.finish.rate, 0), unit: '/h' }])}
    <g><rect x={wx} y={BY} width={ww} height={BH} rx="8" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} /><text x={wx + 10} y={BY + 24} style={T(14, 700)}>Warehouse</text>
      <text x={wx + 10} y={BY + 56} style={T(10.5, 600, MUT)}>IN TODAY</text><text x={wx + 10} y={BY + 78} style={{ ...T(19, 700), fontVariantNumeric: 'tabular-nums' }}>{nf(F.made, 0)}</text>
      <text x={wx + 10} y={BY + 95} style={T(11, 400, MUT)}>{`to ${NOW_LABEL}`}</text>
      <text x={wx + 10} y={BY + 130} style={T(10.5, 600, MUT)}>PLAN</text><text x={wx + 10} y={BY + 150} style={{ ...T(16, 700), fontVariantNumeric: 'tabular-nums' }}>{nf(P.tyres / 24 * NOW_H, 0)}</text></g>
    {arrow('raw', 'mix')}{arrow('mix', 'b1')}{arrow('b1', 'comp')}{arrow('comp', 'b2')}{arrow('b2', 'build')}{arrow('build', 'b3')}{arrow('b3', 'cure')}{arrow('cure', 'finish')}{arrow('finish', 'wh')}
    <Pipe kind="material" pts={[[rx + rw / 2, BY + BH], [rx + rw / 2, BY + BH + 34], [COLS.comp[0] + 40, BY + BH + 34], [COLS.comp[0] + 40, BY + BH + 2]]} arrow w={3} flow={false} />
    <text x={COLS.raw[0] + rw / 2 + 10} y={BY + BH + 27} style={T(11, 400, MUT)}>steel cord, fabric and bead wire to the calenders and bead lines</text>
  </Mimic>;
}
function ProcessFlow({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const F = useMemo(() => flow(P.id), [P]);
  const [sel, setSel] = useState(null); const [cur, setCur] = useState(null);
  const k = sel || F.bott, S = F.stages.find(s => s.k === k), stName = STAGES.find(s => s[0] === k)[1];
  const crit = useMemo(() => critPath(P.id), [P]); const run = F.stages.reduce((s, x) => s + x.run, 0), tot = F.stages.reduce((s, x) => s + x.total, 0);
  const notes = S.machines.filter(m => m.note);
  const rates = F.stages.map(s => ({ name: STAGE_NAMES[s.k], rate: s.rate, cap: s.cap, k: s.k }));
  const out = hours(P.id).filter(x => x.v != null).slice(-1)[0];
  return <Board meta="Machine states from the PLCs, WIP and genealogy from the MES · each minute"><style>{ACSS}</style>
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Takt', value: nf(F.takt, 0), unit: 'tyres/h', sub: `plan ${nf(P.tyres, 0)} a day` }, { label: 'Output last hour', value: nf(out.v, 0), unit: 'tyres', sub: out.v < F.takt * 0.95 ? `at ${out.name}` : `${out.name} · ${pct((out.v / F.takt) * 100, 0)} of takt`, good: out.v < F.takt * 0.95 ? false : null, d: out.v < F.takt * 0.95 ? `${pct((out.v / F.takt) * 100, 0)} of takt` : null, up: false },
      { label: 'Bottleneck now', value: STAGE_NAMES[F.bott], sub: F.stages.find(s => s.k === F.bott).cap ? `${nf(F.stages.find(s => s.k === F.bott).cap, 0)} an hour can run · takt ${nf(F.takt, 0)}` : `No output now · takt ${nf(F.takt, 0)}` },
      { label: 'Compound stock', value: nf(F.stock.compound, 1), unit: 'h', sub: `minimum ${F.minStock.compound} h`, good: F.stock.compound < F.minStock.compound ? false : null, d: F.stock.compound < F.minStock.compound ? 'Short' : null, up: false },
      { label: 'Green tyre stock', value: nf(F.stock.green, 1), unit: 'h', sub: `in front of curing · max ${F.maxGreen} h` }, { label: 'Process machines running', value: `${run} / ${tot}`, sub: pct((run / tot) * 100, 0) }]} />
    <Card title={`Live process flow · ${P.name}`} sub="From raw materials to the warehouse · rate and stock of each stage · amber: the bottleneck and stock under its minimum">
      <FlowView c={c} F={F} sel={k} pick={setSel} />
    </Card>
    <div className="grid g2">
      <Card title="Rate of each stage against takt" sub={`Tyres an hour now (blue) and what the running machines can make (grey) · ${P.name}`} actions={<Leg items={[['Rate now', p.main], ['Capacity now', p.base], ['Bottleneck', 'var(--warn)'], [`Takt ${nf(F.takt, 0)}`, 'var(--text-2)', 1]]} />}>
        <Chart data={rates} series={[{ key: 'rate', name: 'Rate now', type: 'bar', color: p.main }, { key: 'cap', name: 'Capacity now', type: 'bar', color: p.base }]} unit="tyres/h" dec={0} height={250} barSize={34}
          refs={[{ y: F.takt, color: 'var(--text-2)' }]} colorFn={(d, s) => (s.key === 'rate' && d.k === F.bott ? 'var(--warn)' : null)} />
      </Card>
      <Card title={F.crit.name} sub={`Hours of use in the next 6 hours · grey: no action · blue: with the action of the agent`} actions={<Leg items={[['No action', p.base, 1], ['With the action', p.main, 1], [F.crit.limLabel, 'var(--bad)', 1]]} />}>
        <Chart data={crit} series={[{ key: 'no', name: 'No action', color: p.base, dash: '5 4' }, { key: 'act', name: 'With the action', color: p.main }]} unit="h" dec={1} tipDec={2} height={250} yDomain={[0, Math.max(F.crit.lim * 1.15, ...crit.map(x => Math.max(x.no, x.act))) * 1.08]}
          refs={[{ y: F.crit.lim, label: F.crit.limLabel, color: 'var(--bad)', pos: 'insideTopLeft' }]} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title={`${stName} · ${S.run} of ${S.total} machines run`} sub={`${STAGES.find(s => s[0] === k)[3]} Select a machine for its state and the last 24 hours.`} actions={<StateLeg keys={ST_KEYS.filter(x => S.machines.some(m => m.state === x))} />}>
        <KV items={[['Rate now', `${nf(S.rate, 0)} an hour`], ['Capacity now', `${nf(S.cap, 0)} an hour`], ['Load', pct(S.load, 0)], ['Takt', `${nf(F.takt, 0)} an hour`], ['Status', F.bott === k ? 'Bottleneck' : S.rate < F.takt * 0.97 ? 'Under takt' : 'OK']]} />
        <div className={`tya-wall ${S.machines.length > 60 ? 'sm' : ''}`} style={{ marginTop: 14 }}>{S.machines.map(m => <Tile key={m.id} m={m} onClick={setCur} />)}</div>
        {notes.length > 0 && <div className="tya-notes">{notes.map(m => <div key={m.id} className={m.sev === 'bad' ? 'bad' : ''}><b>{m.id}</b>{m.note}</div>)}</div>}
      </Card>
      <Finding agent="Production Agent" lines={P.id === 'SND' ? ['Mixing is the bottleneck. MX-03 tripped on low rotor seal oil pressure, and the TBR tread final batch lasts 3 h.', 'MX-02 is idle with power on. Move the TBR tread final batch to MX-02 now and building does not stop.']
        : P.id === 'PNE' ? ['Components is the bottleneck. No bead line makes beads: BD-02 stopped on a wire break 38 min ago and BD-01 is idle.', 'Bead stock lasts 1.2 h. TBM-17 already waits for its 17 inch beads. Thread BD-02 and start BD-01 on that size.']
          : ['Curing is the bottleneck. It makes 967 cures an hour against a takt of 1,000.', '6 presses are in mould change and CP-114 has a bladder leak. Green tyre stock in front of curing rises slowly.']}
        facts={[['Bottleneck', STAGE_NAMES[F.bott], 'warn'], [F.crit.name, `${nf(F.crit.now, 1)} h`, F.crit.now < 3.5 ? 'warn' : ''], ['Tyres short to now', nf(Math.max(0, P.tyres / 24 * NOW_H - F.made), 0)]]}
        actions={[P.id === 'SND' ? 'Move the batch to MX-02' : P.id === 'PNE' ? 'Send to the bead line in-charge' : 'Plan the CP-114 bladder change', 'Send to the shift in-charge']} />
    </div>
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={extraRows(cur)} />}
  </Board>;
}

/* ============================ 3 · Machine status ============================ */
function MachineStatus() {
  const [P] = usePlant(); const [types, setTypes] = useState([]); const [sts, setSts] = useState([]); const [cur, setCur] = useState(null);
  const all = useMemo(() => scopeAssets(P?.id), [P]); const c = stateCounts(all);
  const list = all.filter(m => (!types.length || types.includes(m.type)) && (!sts.length || sts.includes(m.state)));
  const fams = Object.keys(FAMILY).map(f => ({ fam: f, groups: ATYPES.filter(t => t[5] === f).map(t => ({ title: t[1], list: list.filter(m => m.type === t[0]) })).filter(g => g.list.length) })).filter(f => f.groups.length);
  const byPlant = PLANTS.map(p => { const l = assets(p.id), k = stateCounts(l), proc = l.filter(m => m.fam === 'process'); return { id: p.id, name: p.name, ...k, proc: proc.length, procRun: proc.filter(m => m.state === 'run').length }; });
  const flagged = all.filter(m => m.note).sort((a, b) => (a.sev === 'bad' ? -1 : 1) - (b.sev === 'bad' ? -1 : 1));
  return <Board meta="State from each PLC, starter and meter · updated each minute"><style>{ACSS}</style>
    <Stats items={[{ label: 'Machines', value: nf(c.total, 0), sub: P ? P.name : '3 plants' }, { label: 'Running', value: nf(c.run, 0), sub: pct((c.run / c.total) * 100, 0) },
      { label: 'Idle with power on', value: nf(c.idle, 0), sub: 'no output', good: c.idle ? false : null, d: c.idle ? 'Waiting' : null, up: true },
      { label: 'Mould or size change', value: nf(c.chg, 0), sub: 'presses and building' }, { label: 'Stopped', value: nf(c.stop, 0), sub: `and ${c.pm} planned · ${c.stby} standby` },
      { label: 'Tripped', value: nf(c.trip, 0), sub: c.trip ? 'red tiles' : 'None', good: c.trip ? false : null, d: c.trip ? 'Act now' : null, up: true }]} />
    <Card>
      <div className="ppx-filters">
        <Chips label="Machine type" items={ATYPES.map(t => ({ k: t[0], label: t[1].split(' · ')[0], n: all.filter(m => m.type === t[0]).length })).filter(t => t.n)} value={types} onChange={setTypes} />
        <Chips label="State" items={ST_KEYS.map(k => ({ k, label: STATES[k], n: c[k], dot: STATE_COL[k] })).filter(t => t.n)} value={sts} onChange={setSts} />
      </div>
    </Card>
    <Card title={`${P ? P.name : 'All 3 plants'} · ${list.length} machines by family and type`} sub={`One tile is one machine${P ? '' : ' · the small code is the plant'} · select a tile for the state, the time in the state and the last 24 hours`}
      actions={<StateLeg />}>
      {fams.map(f => <React.Fragment key={f.fam}><div className="tya-fam">{FAMILY[f.fam]}</div>
        {f.groups.map(g => { const k = stateCounts(g.list); return <React.Fragment key={g.title}>
          <div className="tya-wt"><b>{g.title}</b><span>{g.list.length} · {k.run} running{k.idle ? ` · ${k.idle} idle` : ''}{k.chg ? ` · ${k.chg} in change` : ''}{k.trip ? ` · ${k.trip} tripped` : ''}</span></div>
          <div className={`tya-wall ${P ? '' : 'wide'}`} style={P ? undefined : { gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))' }}>{g.list.map(m => <Tile key={m.plant + m.id} m={m} onClick={setCur} code={!P} />)}</div>
        </React.Fragment>; })}</React.Fragment>)}
      {!list.length && <div className="ppx-note" style={{ padding: '18px 0' }}>No machine matches the filters.</div>}
    </Card>
    <div className="grid g2">
      <Card title="State by plant" sub="Count of machines in each state now">
        <Grid rows={byPlant} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Machines', n: 1, k: 'total' }, { label: 'Running', n: 1, f: r => <Bar v={r.run} max={r.total} text={r.run} color="var(--good)" /> },
          { label: 'Process running', n: 1, f: r => `${r.procRun} / ${r.proc}` }, { label: 'Idle', n: 1, f: r => r.idle, cls: r => (r.idle > 8 ? 'warn' : '') }, { label: 'In change', n: 1, k: 'chg' }, { label: 'Stopped', n: 1, k: 'stop' },
          { label: 'Tripped', n: 1, f: r => r.trip || '—', cls: r => (r.trip ? 'bad' : 'mut') }]} />
      </Card>
      <Card title="Machines with a note" sub="The agent writes the cause on the tile · select a row">
        <Grid rows={flagged} onPick={setCur} cols={[{ label: 'Machine', f: m => <b style={{ fontWeight: 600 }}>{PLANT[m.plant].name} · {m.id}</b> }, { label: 'State', f: m => STATES[m.state], cls: m => (m.state === 'trip' ? 'bad' : m.state === 'idle' || m.state === 'stop' ? 'warn' : '') },
          { label: 'For', n: 1, f: m => fmtDur(m.since) }, { label: 'Note', f: m => m.note, wrap: 1, cls: () => 'mut' }]} />
      </Card>
    </div>
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={extraRows(cur)} />}
  </Board>;
}

/* ============================ 4 · Alerts and downtime ============================ */
const AREA = { process: 'Process', energy: 'Energy', quality: 'Quality' };
function ProcessAlerts() {
  const p = useTones(); const [P] = usePlant();
  const scope = T_ALERTS.filter(a => !P || a.plant === P.id);
  const [tab, tabs] = useTabs([{ id: 'all', label: `All · ${scope.length}` }, ...Object.entries(AREA).map(([k, l]) => ({ id: k, label: `${l} · ${scope.filter(a => a.area === k).length}` }))], 'Newest first · the cause and the action are written by the agents');
  const list = scope.filter(a => tab === 'all' || a.area === tab); const n = k => scope.filter(a => a.c === k).length;
  const dt = downtime(P?.id).sort((a, b) => b.min - a.min), dtH = dt.reduce((s, d) => s + d.min, 0) / 60;
  let cum = 0; const pareto = dt.map(d => { cum += d.min; return { name: d.name, v: r1(d.min / 60, 1), cum: (cum / (dtH * 60)) * 100 }; });
  const top3 = pareto[2].cum; const byPlant = downtimeByPlant(); const byStage = downtimeByStage(P?.id);
  const byArea = PLANTS.filter(q => !P || q.id === P.id).map(q => ({ name: q.name, ...Object.fromEntries(Object.keys(AREA).map(k => [k, T_ALERTS.filter(a => a.plant === q.id && a.area === k).length])) }));
  return <Board meta="Agents watch the PLCs, meters and test stations of 3 plants"><style>{ACSS}</style>
    <Stats items={[{ label: 'Open alerts', value: scope.length, sub: P ? P.name : '3 plants' }, { label: 'Act now', value: n('bad'), sub: 'trip or quality hold', good: n('bad') ? false : null, d: n('bad') ? 'Act now' : null, up: true },
      { label: 'Act today', value: n('warn'), sub: 'waste, wear and drift' }, { label: 'For review', value: n('info'), sub: 'plan and demand' },
      { label: 'Downtime · 7 days', value: nf(dtH, 0), unit: 'h', sub: 'process machines' }, { label: 'Top cause', value: pct((dt[0].min / (dtH * 60)) * 100, 0), sub: dt[0].name }]} />
    {tabs}
    <div className="grid g21">
      <Card title={`${list.length} alerts · ${tab === 'all' ? 'all areas' : AREA[tab].toLowerCase()}`} sub="Red: act now · amber: act today · blue: for review">
        {list.length ? <Alerts items={list} /> : <div className="ppx-note">No alert in this area.</div>}
      </Card>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <Card title="Open alerts by plant and area" sub="Count now">
          <Grid rows={byArea} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, ...Object.entries(AREA).map(([k, l]) => ({ label: l, n: 1, f: r => r[k] || '—', cls: r => (r[k] ? '' : 'mut') }))]} />
        </Card>
        <Finding agent="Production Agent" lines={[P ? `${scope.filter(a => a.c === 'bad').length ? 'Act first on the red alerts.' : 'No red alert.'} ${dt[0].name} is the largest stop cause of ${P.name}.` : 'Three alerts need action now: the X-ray rejects and the MX-03 trip at Sanand, and the AC-02 trip at Chakan.', `The top 3 causes make ${pct(top3, 0)} of the stop time of the last 7 days. Mould and bladder changes are planned work: plan them together.`]}
          facts={[['Downtime a day', `${nf(dtH / 7, 1)} h`], ['Mould and bladder changes', pct(((dt.find(d => d.i === 0).min + dt.find(d => d.i === 1).min) / (dtH * 60)) * 100, 0)], ['Waiting for components', `${nf(dt.find(d => d.i === 4).min / 60, 1)} h`, P?.id === 'PNE' ? 'warn' : '']]}
          actions={['Plan bladder changes with mould changes', 'Send to the plant heads']} />
      </div>
    </div>
    <div className="grid g21">
      <Card title={`Downtime Pareto · last 7 days · ${P ? P.name : 'group'}`} sub={`Hours of stop of the process machines by cause · the top 3 causes make ${pct(top3, 0)}`}>
        <Rows data={pareto} unit="h" dec={0} height={290} yWidth={230} />
      </Card>
      <Card title="Downtime by stage" sub={`Hours · last 7 days · ${P ? P.name : 'group'}`}>
        <Rows data={byStage} unit="h" dec={0} height={290} yWidth={96} colorFn={d => (d.v === Math.max(...byStage.map(x => x.v)) ? null : p.soft)} />
      </Card>
    </div>
    <Card title="Downtime by plant and cause" sub="Hours · last 7 days · darker blue: a larger cause" actions={<Leg items={dt.slice(0, 4).map((d, i) => [d.name, p.tone(i)]).concat([['Other causes', p.base]])} />}>
      <Chart data={byPlant.map(r => ({ name: r.name, ...Object.fromEntries(dt.slice(0, 4).map(d => [d.name, r['c' + d.i]])), Other: r1(dt.slice(4).reduce((s, d) => s + r['c' + d.i], 0), 1) }))}
        series={[...dt.slice(0, 4).map((d, i) => ({ key: d.name, name: d.name, type: 'bar', stack: 's', color: p.tone(i) })), { key: 'Other', name: 'Other causes', type: 'bar', stack: 's', color: p.base }]} unit="h" dec={0} tipDec={1} height={240} barSize={60} />
    </Card>
  </Board>;
}

/* ============================ 5 · Tyre building ============================ */
function Building() {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const list = useMemo(() => builders(P.id), [P]); const F = useMemo(() => flow(P.id), [P]);
  const [cur, setCur] = useState(null); const [mid, setMid] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'm', label: 'Machines' }, { id: 'c', label: 'Cycle and weight' }, { id: 's', label: 'Stops and supply' }], 'Select a machine for its state and the last 24 hours');
  const run = list.filter(m => m.cycle), lim = gtLimits(P), d = P.kg < 5 ? 3 : 2, tc = list[0].target;
  const avg = run.reduce((s, m) => s + m.cycle, 0) / run.length;
  const mean = run.reduce((s, m) => s + m.w, 0) / run.length, sd = Math.sqrt(run.reduce((s, m) => s + m.sd ** 2 + (m.w - mean) ** 2, 0) / run.length), cpk = Math.min(lim.usl - mean, mean - lim.lsl) / (3 * sd);
  const waiting = list.filter(m => m.state === 'idle'), stops = buildStops(P.id), stopMin = stops.reduce((s, x) => s + x.v, 0);
  const def = (P.id === 'CHN' ? run.find(m => m.id === 'TBM-07') : null) || run.reduce((a, m) => (Math.abs(m.w - lim.target) > Math.abs(a.w - lim.target) ? m : a), run[0]);
  const M = run.find(m => m.id === mid) || def; const gt = useMemo(() => gtSeries(P.id, M), [P, M]);
  const ucl = r1(M.w + 3 * M.sd, d + 1), lcl = r1(M.w - 3 * M.sd, d + 1);
  const supply = SUPPLY[P.id].map(([name, from, h, min, note]) => ({ name, from, h, min, note }));
  const allSupply = PLANTS.map(q => { const s = SUPPLY[q.id].reduce((a, x) => (x[2] / x[3] < a[2] / a[3] ? x : a)); return { id: q.id, name: q.name, comp: s[0], h: s[2], min: s[3], note: s[4] || '—', wait: builders(q.id).filter(m => m.state === 'idle').length }; });
  const slow = run.filter(m => m.cycle > tc * 1.1), cyMax = Math.ceil((tc * 1.3) / 20) * 20;
  return <Board meta="Cycle, drum and weight from the building machine PLCs · component stock from the MES"><style>{ACSS}</style>
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Machines running', value: `${run.length} / ${list.length}`, sub: `${list.filter(m => m.state === 'chg').length} in size change` },
      { label: 'Green tyres', value: nf(F.stages[2].rate, 0), unit: '/h', sub: `takt ${nf(F.takt, 0)} an hour` },
      { label: 'Average build cycle', value: nf(avg, 0), unit: 's', sub: `target ${tc} s`, good: slow.length ? false : null, d: slow.length ? `${slow.length} over 10 %` : null, up: true },
      { label: 'Green tyre weight Cpk', value: nf(cpk, 2), sub: `${nf(lim.lsl, 2)} to ${nf(lim.usl, 2)} kg`, good: cpk < 1.33 ? false : null, d: cpk < 1.33 ? 'Under 1.33' : null, up: false },
      { label: 'Waiting', value: waiting.length, unit: 'machines', sub: P.id === 'PNE' ? 'TBM-17 for beads' : 'idle with power on', good: P.id === 'PNE' ? false : null, d: P.id === 'PNE' ? 'Beads' : null, up: true },
      { label: 'Stop time today', value: nf(stopMin / 60, 1), unit: 'h', sub: `to ${NOW_LABEL} · all machines` }]} />
    {tab === 'm' && <>
      <div className="grid g21">
        <Card title={`Building machines · ${P.name}`} sub="One tile is one machine · amber: idle with power on · select a tile" actions={<StateLeg keys={ST_KEYS.filter(x => list.some(m => m.state === x))} />}>
          <div className="tya-wall">{list.map(m => <Tile key={m.id} m={m} onClick={setCur} />)}</div>
        </Card>
        <Finding agent="Production Agent" lines={P.id === 'PNE' ? ['TBM-17 waits for beads for 38 min. Bead line BD-02 stopped on a wire break and BD-01 is idle.', 'Bead stock of all sizes lasts 1.2 h. Then more machines stop. Restart the bead lines first.']
          : P.id === 'SND' ? ['96 green tyres are on hold: their steel belts come from CAL-02 rolls with uneven cord tension.', `TBM-12 builds ${nf(slow.find(m => m.id === 'TBM-12')?.cycle ?? 0, 0)} s against ${tc} s. Check the belt and tread server.`]
            : ['TBM-21 builds 19 % slower than target. The drum servo shows a long settle time.', 'Green tyre rework is up: the tread splice from EX-01 is 9 mm against 4 mm since 09:10.']}
          facts={[['Running', `${run.length} of ${list.length}`], ['Slow machines', String(slow.length), slow.length ? 'warn' : ''], ['Lowest component stock', `${allSupply.find(x => x.id === P.id).comp} · ${nf(allSupply.find(x => x.id === P.id).h, 1)} h`, allSupply.find(x => x.id === P.id).h < allSupply.find(x => x.id === P.id).min ? 'warn' : '']]}
          actions={[P.id === 'PNE' ? 'Send to the bead line in-charge' : P.id === 'SND' ? 'Hold check of CAL-02 rolls' : 'Raise a work order for TBM-21', 'Send to the shift in-charge']} />
      </div>
      <Card title="Building machines" sub="State, size, cycle and green tyre weight now · select a row">
        <div style={{ maxHeight: 440, overflow: 'auto' }}>
          <Grid rows={list} onPick={setCur} cols={[{ label: 'Machine', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'State', f: m => STATES[m.state], cls: m => (m.state === 'trip' ? 'bad' : m.state === 'idle' ? 'warn' : m.state === 'run' ? '' : 'mut') }, { label: 'For', n: 1, f: m => fmtDur(m.since) },
            { label: 'Size', f: m => m.size }, { label: 'Cycle', n: 1, f: m => (m.cycle ? <Bar v={m.cycle} min={tc * 0.8} max={tc * 1.25} text={`${m.cycle} s`} color={m.cycle > tc * 1.1 ? 'var(--warn)' : 'var(--brand)'} /> : '—') },
            { label: 'Green tyre kg', n: 1, f: m => nf(m.w, d), cls: m => (m.w > lim.usl || m.w < lim.lsl ? 'bad' : '') }, { label: 'Stops today', n: 1, k: 'stops' }, { label: 'Cause or note', f: m => m.why || '—', wrap: 1, cls: m => (m.note ? 'warn' : 'mut') }]} />
        </div>
      </Card>
    </>}
    {tab === 'c' && <>
      <div className="grid g2">
        <Card title="Build cycle by machine" sub={`Seconds for each green tyre · running machines · target ${tc} s · amber: over 10 % slow`} actions={<Leg items={[['Cycle', p.main], ['Slow', 'var(--warn)'], [`Target ${tc} s`, p.axis, 1]]} />}>
          <Chart data={run.map(m => ({ name: m.id.replace('TBM-', ''), tip: m.id, v: m.cycle }))} series={[{ key: 'v', name: 'Cycle', type: 'bar', color: p.main }]} unit="s" dec={0} height={270} barSize={14} yDomain={[0, cyMax]} ticks={[0, cyMax / 4, cyMax / 2, (cyMax * 3) / 4, cyMax]}
            refs={[{ y: tc }]} colorFn={x => (x.v > tc * 1.1 ? 'var(--warn)' : null)} />
        </Card>
        <Card title={`Green tyre weight · ${M.id} · last 60 tyres`} sub={`kg · spec ${nf(lim.lsl, 2)} to ${nf(lim.usl, 2)} (red) · control limits ± 3σ (grey) · ${M.size}`}
          actions={<select className="tya-sel" value={M.id} onChange={e => setMid(e.target.value)} aria-label="Building machine">{run.map(m => <option key={m.id} value={m.id}>{m.id}</option>)}</select>}>
          <Chart data={gt} series={[{ key: 'w', name: 'Weight', color: p.main, width: 1.6 }]} unit="kg" dec={d} height={270} yWidth={52}
            yDomain={[r1(lim.lsl - (lim.usl - lim.lsl) * 0.15, d), r1(lim.usl + (lim.usl - lim.lsl) * 0.15, d)]} ticks={[lim.lsl, lim.target, lim.usl]}
            refs={[{ y: lim.usl, label: `USL ${nf(lim.usl, 2)}`, color: 'var(--bad)' }, { y: lim.lsl, label: `LSL ${nf(lim.lsl, 2)}`, color: 'var(--bad)', pos: 'insideBottomRight' }, { y: ucl, label: 'UCL' }, { y: lcl, label: 'LCL', pos: 'insideBottomRight' }]} />
        </Card>
      </div>
      <Card title="Green tyre weight by machine" sub={`Mean and ± 3σ of each running machine against the spec · kg · ${P.name}`} actions={<Leg items={[['± 3σ', p.main], ['Spec limits', 'var(--bad)', 1]]} />}>
        <Chart data={run.map(m => ({ name: m.id.replace('TBM-', ''), tip: m.id, r: [r1(m.w - 3 * m.sd, d), r1(m.w + 3 * m.sd, d)], mean: m.w }))} series={[{ key: 'r', name: '± 3σ', type: 'range', color: p.soft }, { key: 'mean', name: 'Mean', type: 'dots', color: p.main }]} unit="kg" dec={d} height={240} yWidth={52}
          yDomain={[r1(lim.lsl - (lim.usl - lim.lsl) * 0.15, d), r1(lim.usl + (lim.usl - lim.lsl) * 0.15, d)]} ticks={[lim.lsl, lim.target, lim.usl]} refs={[{ y: lim.usl, color: 'var(--bad)' }, { y: lim.lsl, color: 'var(--bad)' }]} />
      </Card>
    </>}
    {tab === 's' && <>
      <div className="grid g2">
        <Card title={`Stop time of the building machines · today to ${NOW_LABEL}`} sub={`Minutes by cause · all machines · ${P.name}`}>
          <Rows data={[...stops].sort((a, b) => b.v - a.v)} unit="min" dec={0} height={250} yWidth={180} colorFn={x => (x.name === 'Waiting for components' && P.id === 'PNE' ? 'var(--warn)' : null)} />
        </Card>
        <Card title={`Component stock in front of building · ${P.name}`} sub="Hours of use at the building rate now · amber: under the minimum · red: none left">
          <Grid rows={supply} cols={[{ label: 'Component', f: s => <b style={{ fontWeight: 600 }}>{s.name}</b> }, { label: 'From', k: 'from', cls: () => 'mut' },
            { label: 'Stock', n: 1, f: s => <Bar v={s.h} max={10} text={`${nf(s.h, 1)} h`} color={s.h === 0 ? 'var(--bad)' : s.h < s.min ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Minimum', n: 1, f: s => `${s.min} h` },
            { label: 'Note', f: s => s.note || '—', wrap: 1, cls: s => (s.h === 0 ? 'bad' : s.note ? 'warn' : 'mut') }]} />
        </Card>
      </div>
      <Card title="Lowest component stock of each plant" sub="The component that runs out first · select a plant at the top to see all its components">
        <Grid rows={allSupply} on={r => r.id === P.id} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Component', k: 'comp' }, { label: 'Stock', n: 1, f: r => <Bar v={r.h} max={10} text={`${nf(r.h, 1)} h`} color={r.h < r.min ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'Minimum', n: 1, f: r => `${r.min} h` }, { label: 'Machines waiting', n: 1, f: r => r.wait, cls: r => (r.wait ? 'warn' : 'mut') }, { label: 'Note', f: r => r.note, wrap: 1, cls: r => (r.h < r.min ? 'warn' : 'mut') }]} />
      </Card>
    </>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={extraRows(cur)} />}
  </Board>;
}

export default { 'plant-overview': PlantOverview, 'process-flow': ProcessFlow, 'machine-status': MachineStatus, 'process-alerts': ProcessAlerts, building: Building };
