/* LGB group boards, part A: energy KPI overview, asset status, energy alerts, demand forecast, SEC analytics, energy balance and idle time.
   Data from analytics/lgb.js (13 plants, demo values). Colour rule: brand blue for the main series, grey for the comparison, status colours only for a status. */
import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Board, Card, Tag, Stats, Grid, Bar, Chips, Chart, Rows, Dots, HeatMap, Leg, Finding, useTones, usePlant, usePlantOr, useTabs, Scope, AssetPop, nf, fmtDur } from './lgb-ui.jsx';
import { PLANTS, PLANT, GROUP, reShare, endUse, assets, allAssets, scopeAssets, stateCounts, ATYPES, ATYPE, STATES, STATE_COL, E_ALERTS, forecast, energyDays, secScatter, PRODUCTS, productSec, TOD, peakHour, rng, trend, r1 } from '../shared/analytics/lgb.js';

const CEA = 0.716;            // t CO₂ for each MWh of grid power (CEA baseline)
const GAS_KWH = 9.5;          // kWh for each sm³ of natural gas
const GAS_RS = 46;            // ₹ for each sm³
const DEMAND_RS = 550;        // ₹ for each kVA of billed demand in a month
const DAYS_Y = 300;           // working days in a year
const lakh = v => `₹${nf(v, v >= 100 ? 0 : 1)} lakh`;
const crore = v => `₹${nf(v / 100, 2)} crore`;
const pct = v => `${nf(v, 1)} %`;

/* One row of numbers for a plant or for the group. */
function figures(P) {
  const k = P || GROUP, list = P ? [P] : PLANTS;
  const grid = list.reduce((s, p) => s + Math.max(0, p.kwhDay - p.solarDay - p.windDay), 0);
  const cost = list.reduce((s, p) => s + (Math.max(0, p.kwhDay - p.solarDay - p.windDay) * p.rate + (p.solarDay + p.windDay) * 3.4 + p.gas * GAS_RS), 0) / 1e5;
  return { k, kwh: k.kwhDay, grid, re: P ? reShare(P) : GROUP.reShare, sec: k.sec, best: k.best, md: k.md, kva: k.kva, pf: k.pf, cost, co2: (grid / 1000) * CEA, gasKwh: k.gas * GAS_KWH };
}
const plantRow = p => { const f = figures(p), idle = idleOf(p.id); return { id: p.id, name: p.name, div: p.div, sec: p.sec, best: p.best, gap: ((p.sec - p.best) / p.best) * 100, re: f.re, md: (p.md / p.kva) * 100, pf: p.pf, thd: p.thd, idle: idle.share, cost: f.cost, co2: f.co2,
  pot: ((p.sec - p.best) * p.tpd * 1000 * DAYS_Y * p.rate) / 1e5 }; };

/* ============================ 1 · Energy KPI overview ============================ */
function EnergyOverview() {
  const p = useTones(); const [P, setP] = usePlant(); const f = figures(P);
  const [tab, tabs] = useTabs([{ id: 'g', label: 'Group' }, { id: 's', label: 'Plant scorecard' }, { id: 'c', label: 'Cost and carbon' }], P ? `${P.name} · ${P.makes}` : '13 plants · chains, sprockets, fine blanking and forging');
  const days = useMemo(() => energyDays(P?.id).map(d => ({ ...d, gridM: d.grid / 1000, solarM: d.solar / 1000, windM: d.wind / 1000, dgM: d.dg / 1000 })), [P]);
  const rows = useMemo(() => PLANTS.map(plantRow), []);
  const uses = endUse(P).map(([name, sh]) => ({ name, v: r1((f.kwh * sh) / 100 / 1000, 1) }));
  return <Board meta="Meters of 13 plants · 15 min data">
    <Stats items={[
      { label: 'Energy today', value: nf(f.kwh / 1000, 0), unit: 'MWh', sub: `${nf(f.gasKwh / 1000, 0)} MWh more as furnace gas` },
      { label: 'Specific energy', value: nf(f.sec, 2), unit: 'kWh/kg', d: `${nf(((f.sec - f.best) / f.best) * 100, 1)} % over best`, up: true, good: false, sub: `best ${nf(f.best, 2)}` },
      { label: 'Renewable share', value: nf(f.re, 1), unit: '%', d: '+3.3 pts in a year', up: true, good: true },
      { label: 'Max demand / contract', value: nf((f.md / f.kva) * 100, 0), unit: '%', sub: `${nf(f.md, 0)} of ${nf(f.kva, 0)} kVA` },
      { label: 'Power factor', value: nf(f.pf, 3), sub: 'Incentive band 0.98', good: f.pf >= 0.98 ? null : false, d: f.pf >= 0.98 ? null : 'Below band', up: false },
      { label: 'Energy cost today', value: nf(f.cost, 1), unit: '₹ lakh', sub: `₹${nf((f.cost * 1e5) / (f.k.tpd * 1000), 2)} for each kg` },
    ]} />
    {tabs}
    {tab === 'g' && <>
      <div className="grid g21">
        <Card title="Energy by source and specific energy · 30 days" sub="MWh a day as bars · kWh/kg as the line · Sundays run at low load" actions={<Leg items={[['Grid', p.base], ['Solar', p.main], ['Wind', p.soft], ['DG', p.faint]]} />}>
          <Chart data={days} x="t" time unit="MWh" dec={0} height={260} series={[{ key: 'gridM', name: 'Grid', type: 'bar', stack: 'e', color: p.base }, { key: 'solarM', name: 'Solar', type: 'bar', stack: 'e', color: p.main }, { key: 'windM', name: 'Wind', type: 'bar', stack: 'e', color: p.soft }, { key: 'dgM', name: 'DG', type: 'bar', stack: 'e', color: p.faint }]} barSize={14} />
          <Chart data={days} x="t" time unit="kWh/kg" dec={2} height={120} series={[{ key: 'sec', name: 'SEC', color: p.main }]} refs={[{ y: f.best, label: `Best week ${nf(f.best, 2)}`, pos: 'insideBottomLeft' }]} />
        </Card>
        <Card title="Where the energy goes" sub={`MWh today by end use · ${P ? P.div : 'chain plants'} split`}>
          <Rows data={uses} unit="MWh" dec={1} height={300} yWidth={190} />
        </Card>
      </div>
      <div className="grid g2">
        <Card title="Specific energy by plant" sub="kWh/kg now against the best week of each plant · select a bar's row in the scorecard to focus a plant" actions={<Leg items={[['Now', p.main], ['Best week', p.base]]} />}>
          <Chart data={rows.map(r => ({ name: r.name.replace('LGB ', ''), now: r.sec, best: r.best }))} series={[{ key: 'now', name: 'Now', type: 'bar', color: p.main }, { key: 'best', name: 'Best week', type: 'bar', color: p.base }]} unit="kWh/kg" dec={1} tipDec={2} height={240} angle={-30} barSize={12} />
        </Card>
          <Finding agent="Energy agent" lines={[`The group uses ${nf(((GROUP.sec - GROUP.best) / GROUP.best) * 100, 1)} % more energy for each kg than in its best week.`, 'Three causes give 71 % of the gap: furnace idle burn at shift change, air leaks at Annur and Jalna, and machines left on with no output.']}
            facts={[['Gap to best week', `${nf((GROUP.sec - GROUP.best) * GROUP.tpd, 0)} MWh a day`, 'warn'], ['Value a year', crore(rows.reduce((s, r) => s + r.pot, 0))], ['Plants over 10 % gap', String(rows.filter(r => r.gap > 10).length)]]}
            actions={['Send the idle burn plan to 6 plants', 'Plan the air leak survey', 'Open SEC analytics']} />
      </div>
    </>}
    {tab === 's' && <Card title="Plant scorecard" sub="Select a row to see the same board for that plant · red over limit, amber near limit">
      <Grid rows={rows} onPick={r => setP(P?.id === r.id ? null : r.id)} on={r => P?.id === r.id} cols={[
        { label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Division', f: r => r.div, cls: () => 'mut' },
        { label: 'SEC kWh/kg', n: 1, f: r => nf(r.sec, 2) }, { label: 'Gap to best', n: 1, f: r => <Bar v={r.gap} max={16} text={pct(r.gap)} color={r.gap > 10 ? 'var(--bad)' : r.gap > 8 ? 'var(--warn)' : 'var(--brand)'} /> },
        { label: 'Renewable', n: 1, f: r => <Bar v={r.re} max={30} text={pct(r.re)} /> }, { label: 'MD / contract', n: 1, f: r => <Bar v={r.md} max={100} min={50} text={`${nf(r.md, 0)} %`} color={r.md > 90 ? 'var(--warn)' : 'var(--brand)'} /> },
        { label: 'PF', n: 1, f: r => nf(r.pf, 3), cls: r => (r.pf < 0.97 ? 'bad' : r.pf < 0.98 ? 'warn' : '') }, { label: 'THD %', n: 1, f: r => nf(r.thd, 1), cls: r => (r.thd > 8 ? 'bad' : r.thd > 6.5 ? 'warn' : '') },
        { label: 'Idle energy', n: 1, f: r => pct(r.idle), cls: r => (r.idle > 11 ? 'warn' : '') }, { label: 'Cost today', n: 1, f: r => lakh(r.cost) }, { label: 'Value of the gap a year', n: 1, f: r => lakh(r.pot) }]}
        total={['Group', '', nf(GROUP.sec, 2), pct(((GROUP.sec - GROUP.best) / GROUP.best) * 100), pct(GROUP.reShare), `${nf((GROUP.md / GROUP.kva) * 100, 0)} %`, nf(GROUP.pf, 3), '', pct(rows.reduce((s, r) => s + r.idle, 0) / rows.length), lakh(rows.reduce((s, r) => s + r.cost, 0)), crore(rows.reduce((s, r) => s + r.pot, 0))]} />
    </Card>}
    {tab === 'c' && <CostCarbon rows={rows} P={P} f={f} />}
  </Board>;
}
function CostCarbon({ rows, P, f }) {
  const p = useTones(); const now = Date.now();
  const months = useMemo(() => { const k = P ? P.id : 'all', c = trend('cost-m-' + k, f.cost * 26, 12, { drift: -f.cost * 26 * 0.06, vol: 0.03 }), co = trend('co2-m-' + k, f.co2 * 26, 12, { drift: -f.co2 * 26 * 0.09, vol: 0.03, dec: 0 });
    return c.map((v, i) => { const d = new Date(now); d.setMonth(d.getMonth() - 11 + i); return { name: d.toLocaleString('en-GB', { month: 'short' }), cost: v / 100, co2: co[i] }; }); }, [P]);
  const yr = rows.reduce((s, r) => s + r.co2, 0) * DAYS_Y;
  return <>
    <Stats items={[{ label: 'Energy cost this month', value: nf((f.cost * 26) / 100, 2), unit: '₹ crore', sub: `${nf(f.cost, 1)} lakh a day` }, { label: 'Scope 2 this month', value: nf(f.co2 * 26, 0), unit: 't CO₂', sub: `CEA factor ${CEA} t/MWh` },
      { label: 'CO₂ for each tonne', value: nf((f.co2 / f.k.tpd) * 1000, 0), unit: 'kg', sub: 'Grid power only' }, { label: 'Avoided by solar and wind', value: nf(((f.kwh * f.re) / 100 / 1000) * CEA * 26, 0), unit: 't CO₂', sub: 'This month', good: true, d: 'Avoided', up: false }]} />
    <div className="grid g2">
      <Card title="Energy cost and Scope 2 · 12 months" sub="₹ crore a month as bars · t CO₂ as the line" actions={<Leg items={[['Cost', p.main], ['CO₂', p.base, 1]]} />}>
        <Chart data={months} series={[{ key: 'cost', name: 'Cost ₹ crore', type: 'bar', color: p.main }]} dec={2} height={200} barSize={22} />
        <Chart data={months} series={[{ key: 'co2', name: 't CO₂', color: p.base }]} dec={0} height={130} />
      </Card>
      <Card title="Cost and carbon by plant" sub={`Today · Scope 2 of the group ${nf(yr / 1000, 1)} thousand t CO₂ a year at this rate`}>
        <Grid rows={[...rows].sort((a, b) => b.cost - a.cost)} cols={[{ label: 'Plant', k: 'name' }, { label: 'Grid ₹/kWh', n: 1, f: r => nf(PLANT[r.id].rate, 1) }, { label: 'Cost today', n: 1, f: r => <Bar v={r.cost} max={Math.max(...rows.map(x => x.cost))} text={lakh(r.cost)} /> },
          { label: 't CO₂ today', n: 1, f: r => nf(r.co2, 1) }, { label: 'kg CO₂ / kg', n: 1, f: r => nf(r.co2 / PLANT[r.id].tpd, 2) }, { label: 'Renewable', n: 1, f: r => pct(r.re) }]} />
      </Card>
    </div>
  </>;
}

/* ============================ 2 · Asset status ============================ */
const ACSS = `
.lga-wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(70px, 1fr)); gap: 4px; }
.lga-m { height: 32px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font-size: 10.5px; font-variant-numeric: tabular-nums; color: var(--text-2); display: flex; align-items: center; gap: 5px; padding: 0 6px; white-space: nowrap; overflow: hidden; cursor: pointer; }
.lga-m i { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.lga-m.idle { background: var(--warn-soft); border-color: color-mix(in srgb, var(--warn) 45%, var(--line)); }
.lga-m.trip { background: var(--bad-soft); border-color: color-mix(in srgb, var(--bad) 45%, var(--line)); color: var(--bad); font-weight: 600; }
.lga-m.stop, .lga-m.stby { color: var(--muted); } .lga-m.flag { box-shadow: inset 0 0 0 1px var(--warn); } .lga-m:hover { border-color: var(--line-2); }
.lga-wt { font-size: 11.5px; color: var(--muted); font-weight: 600; margin: 14px 0 6px; display: flex; gap: 8px; align-items: baseline; } .lga-wt:first-child { margin-top: 0; } .lga-wt b { color: var(--text); font-size: 12.5px; }
.lga-sl { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 11.5px; color: var(--muted); } .lga-sl i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; }
`;
const ST_KEYS = ['run', 'idle', 'stop', 'stby', 'pm', 'trip'];
const extraRows = m => (m.type === 'fur' ? [['Set', 'Carburise and harden'], ['Gas now', m.state === 'stop' ? '—' : `${18 + (m.rated % 20)} sm³/h`]] : m.type === 'ac' ? [['Load factor', m.load ? `${m.load} %` : '—'], ['Header', '7.1 bar']] : m.type === 'tr' ? [['Load', `${nf((m.kw / m.rated) * 100, 0)} %`]] : m.type === 'dg' ? [['Fuel in tank', `${60 + (m.rated % 35)} %`]] : [['Type', m.label]]);
function AssetStatus() {
  const [P] = usePlant(); const [types, setTypes] = useState([]); const [sts, setSts] = useState([]); const [cur, setCur] = useState(null);
  const all = useMemo(() => scopeAssets(P?.id), [P]); const c = stateCounts(all);
  const list = all.filter(m => (!types.length || types.includes(m.type)) && (!sts.length || sts.includes(m.state)));
  const groups = P ? ATYPES.map(t => ({ title: t[1], list: list.filter(m => m.type === t[0]) })) : PLANTS.map(p => ({ title: p.name, list: list.filter(m => m.plant === p.id) }));
  const idleKw = all.filter(m => m.state === 'idle').reduce((s, m) => s + m.kw, 0);
  const byPlant = PLANTS.map(p => { const l = assets(p.id), k = stateCounts(l); return { id: p.id, name: p.name, ...k, idleKw: l.filter(m => m.state === 'idle').reduce((s, m) => s + m.kw, 0) }; });
  return <Board meta="State from each PLC, starter and meter · updated each minute"><style>{ACSS}</style>
    <Stats items={[{ label: 'Assets', value: nf(c.total, 0), sub: P ? P.name : '13 plants' }, { label: 'Running', value: nf(c.run, 0), sub: pct((c.run / c.total) * 100), good: true, d: null },
      { label: 'Idle with power on', value: nf(c.idle, 0), sub: 'no output', good: c.idle ? false : null, d: c.idle ? `${nf(idleKw, 0)} kW` : null, up: true },
      { label: 'Stopped', value: nf(c.stop, 0), sub: 'No load · power off' }, { label: 'Planned stop and standby', value: nf(c.pm + c.stby, 0), sub: `${c.pm} planned · ${c.stby} standby` }, { label: 'Tripped', value: nf(c.trip, 0), sub: c.trip ? 'red tiles' : 'None', good: c.trip ? false : null, d: c.trip ? 'Act now' : null, up: true }]} />
    <Card>
      <div className="ppx-filters">
        <Chips label="Asset type" items={ATYPES.map(t => ({ k: t[0], label: t[1], n: all.filter(m => m.type === t[0]).length })).filter(t => t.n)} value={types} onChange={setTypes} />
        <Chips label="State" items={ST_KEYS.map(k => ({ k, label: STATES[k], n: c[k], dot: STATE_COL[k] })).filter(t => t.n)} value={sts} onChange={setSts} />
      </div>
    </Card>
    <Card title={P ? `${P.name} · ${list.length} assets by type` : `${list.length} assets by plant`} sub="One tile is one asset · select a tile for the state, the time in the state and the last 24 hours"
      actions={<div className="lga-sl">{ST_KEYS.map(k => <span key={k}><i style={{ background: STATE_COL[k] }} />{STATES[k]}</span>)}</div>}>
      {groups.filter(g => g.list.length).map(g => { const k = stateCounts(g.list); return <React.Fragment key={g.title}>
        <div className="lga-wt"><b>{g.title}</b><span>{g.list.length} · {k.run} running{k.idle ? ` · ${k.idle} idle` : ''}{k.trip ? ` · ${k.trip} tripped` : ''}</span></div>
        <div className="lga-wall">{g.list.map(m => <button key={m.plant + m.id} className={`lga-m ${m.state} ${m.sev ? 'flag' : ''}`} title={`${PLANT[m.plant].name} ${m.id} · ${m.label} · ${STATES[m.state]} for ${fmtDur(m.since)}${m.note ? ' · ' + m.note : ''}`} onClick={() => setCur(m)}><i style={{ background: STATE_COL[m.state] }} />{m.id}</button>)}</div>
      </React.Fragment>; })}
      {!list.length && <div className="ppx-note" style={{ padding: '18px 0' }}>No asset matches the filters.</div>}
    </Card>
    {!P && <Card title="State by plant" sub="Count of assets in each state now · idle kW is power used with no output">
      <Grid rows={byPlant} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Assets', n: 1, k: 'total' }, { label: 'Running', n: 1, f: r => <Bar v={r.run} max={r.total} text={r.run} color="var(--good)" /> },
        { label: 'Idle', n: 1, f: r => r.idle, cls: r => (r.idle > 5 ? 'warn' : '') }, { label: 'Stopped', n: 1, k: 'stop' }, { label: 'Planned / standby', n: 1, f: r => r.pm + r.stby }, { label: 'Tripped', n: 1, f: r => r.trip || '—', cls: r => (r.trip ? 'bad' : 'mut') }, { label: 'Idle power', n: 1, f: r => `${nf(r.idleKw, 0)} kW` }]} />
    </Card>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={extraRows(cur)} />}
  </Board>;
}

/* ============================ 3 · Energy alerts ============================ */
/* ₹ lakh a year at stake and the action of each alert (in the order of E_ALERTS), and more alerts from the asset notes. */
const AL_X = [[22.4, 'Shift tempering start'], [3.1, 'Restart pump P-2'], [8.4, 'Set low fire'], [44.5, 'Plan leak survey'], [14.0, 'Clean the lens'], [6.2, 'Move CNC load'], [13.2, 'Replace capacitor'], [9.8, 'Clean condenser tubes'], [2.4, 'Review DG start'], [4.6, 'Clean oil cooler']];
const MORE = [
  { plant: 'MYS', m: 'HTF-02', c: 'warn', tag: 'Gas per kg', age: '2 h ago', text: 'Gas per kg 14 % above the best batch. Door seal leak at the furnace entry. Replace the seal in the Sunday stop.', lakh: 11.6, act: 'Plan seal change' },
  { plant: 'PGL', m: 'PR-07', c: 'warn', tag: 'Idle', age: '52 min ago', text: 'Hydraulic power pack on for 52 min with no stroke: 18 kW wasted. Add an auto-off after 10 min with no stroke.', lakh: 3.8, act: 'Add auto-off' },
  { plant: 'CKN', m: 'CNC-11', c: 'info', tag: 'Idle', age: '34 min ago', text: 'Spindle on with no cut for 34 min, waiting for the hob. Tool crib to keep a spare hob at the cell.', lakh: 1.2, act: 'Inform tool crib' },
];
const ALL_ALERTS = [...E_ALERTS.map((a, i) => ({ ...a, lakh: AL_X[i][0], act: AL_X[i][1] })), ...MORE];
const SEV = { bad: 'Act now', warn: 'Today', info: 'For review' };
function EnergyAlerts() {
  const [P] = usePlant(); const [sev, setSev] = useState([]); const [done, setDone] = useState({});
  const scope = ALL_ALERTS.filter(a => !P || a.plant === P.id); const list = scope.filter(a => !sev.length || sev.includes(a.c));
  const n = k => scope.filter(a => a.c === k).length;
  const KIND = { Trip: 'Trips', Demand: 'Demand and tariff', PF: 'Power factor and harmonics', Thermal: 'Power factor and harmonics', DG: 'DG and backup', Idle: 'Idle energy', 'Idle burn': 'Furnace and heater losses', 'Over-heat': 'Furnace and heater losses', 'Gas per kg': 'Furnace and heater losses', Leak: 'Compressed air', COP: 'Cooling water' };
  const byTag = [...new Set(Object.values(KIND))].map(t => { const l = scope.filter(a => KIND[a.tag] === t); return { name: t, n: l.length, v: l.reduce((s, a) => s + a.lakh, 0) }; }).filter(x => x.n).sort((a, b) => b.v - a.v);
  const byPlant = PLANTS.map(p => ({ name: p.name, v: ALL_ALERTS.filter(a => a.plant === p.id).reduce((s, a) => s + a.lakh, 0) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  return <Board meta="Agents watch 1,140 meters and controllers">
    <Stats items={[{ label: 'Open alerts', value: scope.length, sub: P ? P.name : '13 plants' }, { label: 'Act now', value: n('bad'), good: n('bad') ? false : null, d: n('bad') ? 'Trip or demand' : null, up: true, sub: 'in 1 h' },
      { label: 'Act today', value: n('warn'), sub: 'Waste and wear' }, { label: 'For review', value: n('info'), sub: 'Weekly review' }, { label: 'Value at stake', value: nf(scope.reduce((s, a) => s + a.lakh, 0), 1), unit: '₹ lakh/yr', sub: 'If all are closed' }, { label: 'Closed this month', value: 38, sub: '₹1.9 crore/yr', good: true, d: 'Closed', up: true }]} />
    <Card><Chips label="Severity" items={['bad', 'warn', 'info'].map(k => ({ k, label: SEV[k], n: n(k), dot: k === 'bad' ? 'var(--bad)' : k === 'warn' ? 'var(--warn)' : 'var(--info)' }))} value={sev} onChange={setSev} /></Card>
    <div className="grid g21">
      <Card title={`${list.length} alerts · newest first`} sub="The cause and the action are written by the agent · a person acknowledges or sends it to the plant">
        <div className="ppx-al">{list.map((a, i) => { const k = a.plant + a.m + a.tag; return <div key={k}>
          <div className="t"><Tag c={a.c}>{a.tag}</Tag><b>{PLANT[a.plant].name} · {a.m}</b><span className="a">{a.age} · {lakh(a.lakh)} a year</span></div>
          <p>{a.text}</p>
          <div style={{ display: 'flex', gap: 6, marginTop: 7 }}>
            {['Acknowledge', `Send to ${PLANT[a.plant].name}`, a.act].map((b, j) => { const key = k + b; return <button key={b} className={`btn sm ${done[key] ? 'done' : j === 2 ? 'pri' : ''}`} disabled={!!done[key]} onClick={() => setDone(d => ({ ...d, [key]: true }))}>{done[key] && <Check />}{b}</button>; })}
          </div></div>; })}
          {!list.length && <div className="ppx-note">No alert matches the filter.</div>}</div>
      </Card>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <Card title="Alerts by kind" sub="Open now · ₹ lakh a year at stake"><Grid rows={byTag} cols={[{ label: 'Kind', k: 'name' }, { label: 'Open', n: 1, k: 'n' }, { label: 'Value', n: 1, f: r => <Bar v={r.v} max={Math.max(...byTag.map(x => x.v))} text={nf(r.v, 1)} /> }]} /></Card>
        <Card title="Value at stake by plant" sub="₹ lakh a year if the alerts are closed"><Rows data={byPlant} unit="₹ lakh" dec={1} height={Math.max(140, byPlant.length * 26)} yWidth={110} /></Card>
      </div>
    </div>
  </Board>;
}

/* ============================ 4 · Demand forecast ============================ */
const NOW_H = 14.5;
function FcChart({ data, kva, st }) {
  const W = 1000, H = 280, L = 52, R = 12, T = 16, B = 26, max = Math.max(kva * 1.06, ...data.map(d => d.band ? d.band[1] : d.act || 0)), min = Math.min(...data.map(d => d.act || (d.band ? d.band[0] : max))) * 0.85;
  const X = h => L + (h / 24) * (W - L - R), Y = v => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const line = (k, f = d => d[k]) => 'M' + data.filter(d => f(d) != null).map(d => `${X(d.h).toFixed(1)} ${Y(f(d)).toFixed(1)}`).join(' L');
  const fut = data.filter(d => d.band); const band = 'M' + fut.map(d => `${X(d.h)} ${Y(d.band[1])}`).join(' L') + ' L' + [...fut].reverse().map(d => `${X(d.h)} ${Y(d.band[0])}`).join(' L') + ' Z';
  const peaks = []; for (let h = 0; h < 24; h++) if (TOD[st](h) > 1) peaks.push(h);
  const pk = fut.reduce((a, d) => (d.fc > a.fc ? d : a), fut[0]); const ticks = Array.from({ length: 5 }, (_, i) => min + ((max - min) * i) / 4);
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Demand forecast">
    {peaks.map(h => <rect key={h} x={X(h)} y={T} width={X(1) - X(0)} height={H - T - B} fill="var(--warn)" opacity=".07" />)}
    {ticks.map((v, i) => <g key={i}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 6} y={Y(v) + 3} textAnchor="end" fontSize="10" fill="var(--muted)">{nf(v, 0)}</text></g>)}
    {[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => <text key={h} x={X(h)} y={H - 8} textAnchor={h === 24 ? 'end' : h === 0 ? 'start' : 'middle'} fontSize="10" fill="var(--muted)">{String(h % 24).padStart(2, '0')}:00</text>)}
    <line x1={L} x2={W - R} y1={Y(kva)} y2={Y(kva)} stroke="var(--bad)" strokeDasharray="5 4" /><text x={L + 6} y={Y(kva) - 5} fontSize="10.5" fill="var(--bad)" fontWeight="600">Contract demand {nf(kva, 0)} kVA</text>
    <line x1={L} x2={W - R} y1={Y(kva * 0.95)} y2={Y(kva * 0.95)} stroke="var(--warn)" strokeDasharray="2 4" /><text x={L + 6} y={Y(kva * 0.95) + 12} fontSize="10" fill="var(--warn)">95 % alarm</text>
    <path d={band} fill="var(--brand)" opacity=".12" />
    <path d={line('act')} fill="none" stroke="var(--brand)" strokeWidth="2" />
    <path d={line('fc')} fill="none" stroke="var(--brand)" strokeWidth="2" strokeDasharray="5 4" />
    <line x1={X(NOW_H)} x2={X(NOW_H)} y1={T} y2={H - B} stroke="var(--text-2)" strokeDasharray="2 3" /><text x={X(NOW_H) + 4} y={T + 10} fontSize="10" fill="var(--text-2)">Now 14:30</text>
    {pk && <g><circle cx={X(pk.h)} cy={Y(pk.fc)} r="4.5" fill="var(--bg)" stroke={pk.fc > kva * 0.95 ? 'var(--bad)' : 'var(--brand)'} strokeWidth="2" />
      <text x={X(pk.h) + 10} y={Y(pk.fc) + 22} textAnchor="start" fontSize="11" fontWeight="650" fill={pk.fc > kva * 0.95 ? 'var(--bad)' : 'var(--text)'}>Peak {nf(pk.fc, 0)} kVA · {pk.name}</text></g>}
  </svg>;
}
const SHIFT = { BWL: [['TMP-02 tempering furnace start', 'Move start from 18:30 to 19:30', 210], ['IH-03 induction hardening', 'Hold 20 min from 18:40', 160], ['Chiller CH-02 pre-cool', 'Run from 16:30 to 18:00, stop in the peak', 95], ['Air compressor AC-04', 'Stay unloaded · AC-01 VSD takes the load', 60]] };
const shiftsFor = P => SHIFT[P.id] || [['Tempering furnace start', 'Start 60 min after the peak', Math.round(P.kva * 0.06)], ['Induction hardening', 'Hold 20 min at the peak', Math.round(P.kva * 0.045)], ['Chiller pre-cool', 'Pre-cool before the peak', Math.round(P.kva * 0.03)], ['Stand-by compressor', 'Keep unloaded', Math.round(P.kva * 0.02)]];
function DemandForecast() {
  const p = useTones(); const [P0] = usePlant(); const [P, , fb] = usePlantOr('BWL');
  const data = useMemo(() => forecast(P.id, NOW_H), [P]); const fut = data.filter(d => d.fc); const pk = fut.reduce((a, d) => (d.fc > a.fc ? d : a), fut[0]);
  const loads = shiftsFor(P); const cut = loads.reduce((s, l) => s + l[2], 0);
  const md28 = useMemo(() => { const r = rng('md28-' + P.id); return Array.from({ length: 28 }, (_, i) => ({ t: Date.now() - (27 - i) * 864e5, md: Math.round(P.md * (0.86 + r() * 0.11) * (i === 27 ? 0.98 : 1)) })); }, [P]);
  const plants = PLANTS.map(q => { const f = forecast(q.id, NOW_H).filter(d => d.fc), m = f.reduce((a, d) => (d.fc > a.fc ? d : a), f[0]); return { id: q.id, name: q.name, kva: q.kva, pk: m.fc, at: m.name, share: (m.fc / q.kva) * 100, tod: peakHour(q, Math.floor(m.h)) }; }).sort((a, b) => b.share - a.share);
  const risk = pk.fc > P.kva * 0.95;
  return <Board meta="Forecast model: 28 days of 15 min load, the production plan and the furnace schedule">
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Demand now', value: nf(data.find(d => d.h === NOW_H)?.act ?? 0, 0), unit: 'kVA', sub: `${P.name} · 14:30 IST` }, { label: 'Forecast peak today', value: nf(pk.fc, 0), unit: 'kVA', sub: `at ${pk.name}`, good: risk ? false : null, d: risk ? 'Over 95 % alarm' : null, up: true },
      { label: 'Contract demand', value: nf(P.kva, 0), unit: 'kVA', sub: `Headroom ${nf(P.kva - pk.fc, 0)} kVA` }, { label: 'Peak / contract', value: nf((pk.fc / P.kva) * 100, 1), unit: '%', sub: 'Alarm at 95 %' },
      { label: 'Loads to shift', value: nf(cut, 0), unit: 'kVA', sub: `to ${nf(((pk.fc - cut) / P.kva) * 100, 0)} %`, good: true, d: 'Plan ready', up: false }, { label: 'Forecast error', value: '2.8', unit: '% MAPE', sub: 'Last 28 days, day ahead' }]} />
    <Card title={`Demand of today in 15 min blocks · ${P.name}`} sub="Solid: measured · dashed: forecast with its band · shaded hours: time of day peak tariff" actions={<Leg items={[['Measured', p.main, 1], ['Forecast band', p.faint], ['Contract', 'var(--bad)', 1]]} />}>
      <FcChart data={data} kva={P.kva} st={P.st} />
    </Card>
    <div className="grid g2">
      <Card title="Loads to shift before the peak" sub={`The energy agent ranks the loads that can move without loss of output · ${P.name}`}>
        <Grid rows={loads.map(l => ({ a: l[0], how: l[1], kva: l[2], rs: (l[2] * DEMAND_RS) / 1e5 + (l[2] * 0.9 * 1.5 * (P.rate * 0.2) * 26) / 1e5 }))} cols={[{ label: 'Load', f: r => <b style={{ fontWeight: 600 }}>{r.a}</b> }, { label: 'Action', k: 'how', wrap: 1 }, { label: 'kVA off the peak', n: 1, f: r => <Bar v={r.kva} max={Math.max(...loads.map(l => l[2]))} text={nf(r.kva, 0)} /> }, { label: 'Saving a month', n: 1, f: r => lakh(r.rs) }]}
          total={['Total', '', nf(cut, 0), lakh(loads.reduce((s, l) => s + (l[2] * DEMAND_RS) / 1e5 + (l[2] * 0.9 * 1.5 * (P.rate * 0.2) * 26) / 1e5, 0))]} />
        <div style={{ display: 'flex', gap: 6, marginTop: 12 }}><ActBtn label="Send the plan to the shift in-charge" pri /><ActBtn label="Set an alarm at 95 %" /></div>
      </Card>
      <Card title="Maximum demand of each day · 28 days" sub={`kVA · ${P.name} · the bill takes the highest 15 min block of the month`}>
        <Chart data={md28} x="t" time series={[{ key: 'md', name: 'Max demand', type: 'bar', color: p.main }]} unit="kVA" dec={0} height={250} barSize={14} refs={[{ y: P.kva, label: 'Contract', color: 'var(--bad)' }]} colorFn={d => (d.md > P.kva * 0.95 ? 'var(--warn)' : null)} />
      </Card>
    </div>
    <Card title="Forecast peak of each plant · today" sub="Select a plant at the top to see its curve">
      <Grid rows={plants} on={r => P0?.id === r.id} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Contract', n: 1, f: r => `${nf(r.kva, 0)} kVA` }, { label: 'Forecast peak', n: 1, f: r => `${nf(r.pk, 0)} kVA` }, { label: 'At', n: 1, k: 'at' },
        { label: 'Peak / contract', n: 1, f: r => <Bar v={r.share} max={100} min={50} text={`${nf(r.share, 1)} %`} color={r.share > 95 ? 'var(--bad)' : r.share > 90 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'In ToD peak', f: r => (r.tod ? 'Yes' : 'No'), cls: r => (r.tod ? 'warn' : 'mut') },
        { label: 'Status', f: r => (r.share > 95 ? 'Shift loads' : r.share > 90 ? 'Watch' : 'OK'), cls: r => (r.share > 95 ? 'bad' : r.share > 90 ? 'warn' : 'good') }]} />
    </Card>
  </Board>;
}
function ActBtn({ label, pri }) { const [d, setD] = useState(false); return <button className={`btn sm ${d ? 'done' : pri ? 'pri' : ''}`} disabled={d} onClick={() => setD(true)}>{d && <Check />}{label}</button>; }

/* ============================ 5 · SEC analytics ============================ */
function SecAnalytics() {
  const p = useTones(); const [P] = usePlant(); const [prod, setProd] = useState(['Rear sprocket']);
  const [tab, tabs] = useTabs([{ id: 'p', label: 'By plant' }, { id: 'r', label: 'By product' }, { id: 'o', label: 'SEC against output' }, { id: 't', label: 'Trend' }], 'kWh for each kg, chain metre or sprocket');
  const rows = useMemo(() => PLANTS.map(plantRow).sort((a, b) => b.gap - a.gap), []); const k = P || GROUP;
  return <Board meta="Energy meters and MES output · each hour">
    <Stats items={[{ label: 'SEC now', value: nf(k.sec, 2), unit: 'kWh/kg', sub: P ? P.name : 'Group, weighted by output' }, { label: 'Best week', value: nf(k.best, 2), unit: 'kWh/kg', sub: 'Same product mix' },
      { label: 'Gap to best', value: nf(((k.sec - k.best) / k.best) * 100, 1), unit: '%', d: 'Over best', up: true, good: false }, { label: 'Drive chain', value: nf(productSec('Drive chain').reduce((s, x) => s + x.v, 0) / 6, 2), unit: 'kWh/m', sub: '6 plants' },
      { label: 'Rear sprocket', value: nf(productSec('Rear sprocket').reduce((s, x) => s + x.v, 0) / 6, 2), unit: 'kWh/pc', sub: '6 plants' }, { label: 'Value of the gap', value: nf(rows.reduce((s, r) => s + r.pot, 0) / 100, 2), unit: '₹ crore/yr', sub: 'All plants at best week' }]} />
    {tabs}
    {tab === 'p' && <div className="grid g2">
      <Card title="SEC of each plant against its best week" sub="kWh/kg · plants with the largest gap first" actions={<Leg items={[['Now', p.main], ['Best week', p.base]]} />}>
        <Rows data={rows.map(r => ({ name: r.name, now: r.sec, best: r.best }))} series={[{ key: 'now', name: 'Now', color: p.main }, { key: 'best', name: 'Best week', color: p.base }]} unit="kWh/kg" dec={2} height={420} yWidth={110} barSize={9} />
      </Card>
      <Card title="Gap and the value to close it" sub="₹ lakh a year if each plant runs at its best week">
        <Grid rows={rows} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Division', f: r => r.div, cls: () => 'mut' }, { label: 'Gap', n: 1, f: r => <Bar v={r.gap} max={16} text={pct(r.gap)} color={r.gap > 10 ? 'var(--bad)' : r.gap > 8 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Value a year', n: 1, f: r => lakh(r.pot) }]}
          total={['Group', '', pct(((GROUP.sec - GROUP.best) / GROUP.best) * 100), crore(rows.reduce((s, r) => s + r.pot, 0))]} />
      </Card>
    </div>}
    {tab === 'r' && <>
      <Card><Chips single label="Product" items={PRODUCTS.map(x => ({ k: x[0], label: x[0], n: x[3].length }))} value={prod} onChange={setProd} /></Card>
      {(() => { const d = productSec(prod[0]), u = d[0].unit, best = Math.min(...d.map(x => x.v)); return <div className="grid g21">
        <Card title={`${prod[0]} · energy for each unit by plant`} sub={`${u} · the grey line is the best practice of the group`}>
          <Chart data={d} series={[{ key: 'v', name: prod[0], type: 'bar', color: p.main }]} unit={u} dec={2} height={260} barSize={36} yDomain={[r1(d[0].best * 0.85, 2), r1(Math.max(...d.map(x => x.v)) * 1.04, 2)]} refs={[{ y: d[0].best, label: `Best practice ${nf(d[0].best, 2)}`, pos: 'insideBottomLeft' }]} colorFn={x => (x.v === best ? p.main : p.soft)} />
        </Card>
        <Finding agent="Energy agent" lines={[`${d.find(x => x.v === best).name} makes the ${prod[0].toLowerCase()} with the least energy: ${nf(best, 2)} ${u}.`, `The others are up to ${nf(((Math.max(...d.map(x => x.v)) - best) / best) * 100, 0)} % higher. The difference is in furnace loading and idle time, not in the product.`]}
          facts={[['Plants', String(d.length)], ['Best', `${nf(best, 2)} ${u}`], ['Highest', `${nf(Math.max(...d.map(x => x.v)), 2)} ${u}`, 'warn']]} actions={['Share the best practice', 'Open the furnace board']} />
      </div>; })()}
    </>}
    {tab === 'o' && <div className="grid g21">
      <Card title={`SEC against output · ${(P || PLANT.ANR).name} · last 120 hours`} sub={`Each dot is one hour · low output gives high SEC because of the fixed load${P ? '' : ' · select a plant to change'}`}>
        <Dots groups={[{ name: 'Hours', data: secScatter(P?.id), color: p.main }]} x="out" y="sec" xName="Output" yName="SEC" xUnit="kg/h" yUnit="kWh/kg" height={300} />
      </Card>
      <Finding agent="Energy agent" lines={['Below 60 % of the rated output, SEC rises fast. The base load of furnaces, air and cooling stays on.', 'Batch the small orders into full furnace loads and stop the base load in the long breaks.']}
        facts={[['Base load', `${nf(((P || PLANT.ANR).md * 0.32), 0)} kVA`], ['Hours below 60 % output', '27 %', 'warn'], ['SEC at full load', `${nf((P || PLANT.ANR).best, 2)} kWh/kg`]]} actions={['Plan full furnace loads', 'Set break shutdown list']} />
    </div>}
    {tab === 't' && (() => { const d = energyDays(P?.id); return <Card title={`SEC and output · 30 days · ${P ? P.name : 'group'}`} sub="kWh/kg as the line · tonnes a day as bars · Sundays are left out of the SEC" actions={<Leg items={[['SEC', p.main, 1], ['Output', p.base]]} />}>
      <Chart data={d} x="t" time series={[{ key: 'sec', name: 'SEC', color: p.main }]} unit="kWh/kg" dec={2} height={220} yDomain={[r1(k.best * 0.97, 2), 'auto']} refs={[{ y: k.best, label: `Best week ${nf(k.best, 2)}`, pos: 'insideTopLeft' }]} />
      <Chart data={d} x="t" time series={[{ key: 'out', name: 'Output', type: 'bar', color: p.base }]} unit="t" dec={0} height={130} barSize={12} />
    </Card>; })()}
  </Board>;
}

/* ============================ 6 · Energy balance ============================ */
function Sankey({ cols, links, unit = 'MWh' }) {
  const W = 1180, H = 470, T = 16, gap = 12, nw = 14, colX = [24, 470, 930];
  const val = {}; links.forEach(([a, b, v]) => { val[a] = (val[a] || 0) + v; });
  const inn = {}; links.forEach(([, b, v]) => { inn[b] = (inn[b] || 0) + v; });
  const nodeV = id => Math.max(val[id] || 0, inn[id] || 0);
  const tot = Math.max(...cols.map(c => c.reduce((s, n) => s + nodeV(n.id), 0))); const sc = (H - T * 2 - gap * 9) / tot;
  const pos = {}; cols.forEach((c, ci) => { const h = c.reduce((s, n) => s + nodeV(n.id) * sc, 0) + gap * (c.length - 1); let y = T + (H - T * 2 - h) / 2; c.forEach(n => { pos[n.id] = { x: colX[ci], y, h: nodeV(n.id) * sc, n, ci }; y += nodeV(n.id) * sc + gap; }); });
  const lab = {}; cols.forEach(c => { const L = c.map(n => ({ id: n.id, y: pos[n.id].y + Math.max(pos[n.id].h, 2) / 2 })); const md = 30;
    for (let i = 1; i < L.length; i++) L[i].y = Math.max(L[i].y, L[i - 1].y + md);
    const over = L[L.length - 1].y - (H - 14); if (over > 0) { L[L.length - 1].y -= over; for (let i = L.length - 2; i >= 0; i--) L[i].y = Math.min(L[i].y, L[i + 1].y - md); }
    L.forEach(l => { lab[l.id] = l.y; }); });
  const outO = {}, inO = {};
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Energy balance">
    {links.map(([a, b, v], i) => { const A = pos[a], B = pos[b], w = v * sc, y0 = A.y + (outO[a] || 0) + w / 2, y1 = B.y + (inO[b] || 0) + w / 2; outO[a] = (outO[a] || 0) + w; inO[b] = (inO[b] || 0) + w;
      const x0 = A.x + nw, x1 = B.x, mx = (x0 + x1) / 2, loss = B.n.loss;
      return <path key={i} d={`M${x0} ${y0} C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`} fill="none" stroke={loss ? 'var(--bad)' : A.n.color || 'var(--brand)'} strokeOpacity={loss ? 0.22 : 0.2} strokeWidth={Math.max(1, w)}><title>{`${A.n.label} → ${B.n.label}: ${nf(v, 1)} ${unit}`}</title></path>; })}
    {Object.values(pos).map(({ x, y, h, n, ci }) => { const ly = lab[n.id]; return <g key={n.id}>
      <rect x={x} y={y} width={nw} height={Math.max(2, h)} rx="2" fill={n.loss ? 'var(--bad)' : n.color || 'var(--brand)'} />
      {Math.abs(ly - (y + Math.max(h, 2) / 2)) > 4 && <path d={`M${x + nw + 1} ${y + Math.max(h, 2) / 2} L${x + nw + 6} ${ly}`} stroke="var(--muted)" strokeWidth="0.8" fill="none" />}
      <text x={x + nw + 8} y={ly - 2} fontSize="11.5" fontWeight="600" fill="var(--text)">{n.label}</text>
      <text x={x + nw + 8} y={ly + 11} fontSize="10.5" fill="var(--muted)">{nf(nodeV(n.id), nodeV(n.id) < 10 ? 1 : 0)} {unit} · {nf((nodeV(n.id) / tot) * 100, 1)} %</text></g>; })}
  </svg>;
}
function EnergyBalance() {
  const p = useTones(); const [P] = usePlant(); const k = P || GROUP;
  const m = useMemo(() => {
    const sol = k.solarDay / 1000, wnd = k.windDay / 1000, elec = k.kwhDay / 1000, dg = elec * 0.006, grid = elec - sol - wnd - dg, gas = (k.gas * GAS_KWH) / 1000;
    const uses = endUse(P).map(([n, sh]) => [n, (elec * sh) / 100]);
    const loss = uses.find(u => u[0].startsWith('Losses')); const ht = uses.find(u => /furnace|heater/i.test(u[0]));
    const unacc = elec * 0.014;
    const ends = uses.filter(u => u !== loss).map(u => ({ id: u[0], label: u[0], v: u[1] - (u === ht ? 0 : 0) }));
    ends.forEach(e => { e.v -= unacc / ends.length; });
    return { sol, wnd, dg, grid, gas, elec, ends, loss: loss[1], unacc, ht: ht[0] };
  }, [P]);
  const cols = [[{ id: 'grid', label: 'Grid', color: p.base }, { id: 'solar', label: 'Rooftop solar', color: p.main }, { id: 'wind', label: 'Wind PPA', color: p.soft }, { id: 'dg', label: 'DG sets', color: p.base }, { id: 'gas', label: 'Natural gas', color: p.base }],
    [{ id: 'elec', label: 'Electricity · main LT bus' }, { id: 'heat', label: 'Furnace heat · gas', color: p.base }],
    [...m.ends.map(e => ({ id: e.id, label: e.label })), { id: 'loss', label: 'Transformer and cable losses', loss: true }, { id: 'un', label: 'Not accounted', loss: true }]];
  const links = [['grid', 'elec', m.grid], ['solar', 'elec', m.sol], ['wind', 'elec', m.wnd], ['dg', 'elec', m.dg].filter(Boolean), ['gas', 'heat', m.gas], ...m.ends.map(e => ['elec', e.id, e.v]), ['heat', m.ht, m.gas], ['elec', 'loss', m.loss], ['elec', 'un', m.unacc]].filter(l => l[2] > 0);
  const inT = m.grid + m.sol + m.wnd + m.dg + m.gas;
  return <Board meta="Main incomers, inverters, DG and gas meters against 1,140 sub-meters · today">
    <Stats items={[{ label: 'Energy in', value: nf(inT, 0), unit: 'MWh', sub: 'Electricity and gas today' }, { label: 'Electricity', value: nf(m.elec, 0), unit: 'MWh', sub: `Grid ${nf((m.grid / m.elec) * 100, 0)} % · solar and wind ${nf(((m.sol + m.wnd) / m.elec) * 100, 1)} %` },
      { label: 'Furnace gas', value: nf(m.gas, 0), unit: 'MWh', sub: `${nf(k.gas, 0)} sm³` }, { label: 'Losses', value: nf((m.loss / m.elec) * 100, 1), unit: '%', sub: `${nf(m.loss, 0)} MWh in transformers` },
      { label: 'Not accounted', value: nf((m.unacc / m.elec) * 100, 1), unit: '%', sub: 'Main meter less the sub-meters', good: true, d: 'Under 2 %', up: false }, { label: 'Meters in the balance', value: P ? nf(1140 * (P.kva / GROUP.kva), 0) : '1,140', sub: '99.2 % reported today' }]} />
    <Card title={`Energy balance today · ${P ? P.name : 'all 13 plants'}`} sub="Width of each band is the energy · move the pointer on a band for its value · red is a loss">
      <Sankey cols={cols} links={links} />
    </Card>
    <Card title="Balance table" sub="Energy in = energy to the end uses + losses + not accounted">
      <Grid rows={[...[['Grid', m.grid], ['Rooftop solar', m.sol], ['Wind PPA', m.wnd], ['DG sets', m.dg], ['Natural gas', m.gas]].map(([n, v]) => ({ side: 'In', n, v })), ...m.ends.map(e => ({ side: 'Out', n: e.label, v: e.v + (e.id === m.ht ? m.gas : 0) })), { side: 'Loss', n: 'Transformer and cable losses', v: m.loss }, { side: 'Loss', n: 'Not accounted', v: m.unacc }]}
        cols={[{ label: 'Side', k: 'side', cls: r => (r.side === 'Loss' ? 'bad' : r.side === 'In' ? '' : 'mut') }, { label: 'Item', k: 'n' }, { label: 'MWh today', n: 1, f: r => nf(r.v, 1) }, { label: 'Share of energy in', n: 1, f: r => <Bar v={(r.v / inT) * 100} max={50} text={pct((r.v / inT) * 100)} color={r.side === 'Loss' ? 'var(--bad)' : 'var(--brand)'} /> }]}
        total={['', 'Energy in = out + losses', nf(inT, 1), '100 %']} />
    </Card>
  </Board>;
}

/* ============================ 7 · Idle time energy ============================ */
const IDLE_SHARE = { fur: 0.16, ih: 0.07, press: 0.14, cnc: 0.12, asm: 0.08, ac: 0.19, ch: 0.06, ct: 0.04 };
const IDLE_ACT = { fur: 'Low fire with no tray after 3 min', ih: 'Power off between batches', press: 'Pack auto-off after 10 min with no stroke', cnc: 'Spindle and coolant off when waiting', asm: 'Stop the line drive in breaks', ac: 'Stop the leak load · lower the header', ch: 'Stop a chiller at low load', ct: 'Fan VFD on approach' };
function idleOf(pid) { const P = PLANT[pid], r = rng('idle-' + pid), share = r1(6.5 + r() * 6 + (['ANR', 'JLN', 'PGL'].includes(pid) ? 1.6 : 0), 1); return { share, kwh: (P.kwhDay * share) / 100 }; }
function IdleTime() {
  const p = useTones(); const [P] = usePlant(); const list = P ? [P] : PLANTS;
  const tot = list.reduce((s, q) => s + idleOf(q.id).kwh, 0), elec = list.reduce((s, q) => s + q.kwhDay, 0);
  const rate = list.reduce((s, q) => s + q.rate * q.kwhDay, 0) / elec, yr = (tot * DAYS_Y * rate) / 1e5;
  const types = Object.keys(IDLE_SHARE).map(k => ({ name: ATYPE[k].label, v: Math.round(tot * IDLE_SHARE[k] / Object.values(IDLE_SHARE).reduce((a, b) => a + b, 0)) })).sort((a, b) => b.v - a.v);
  const plants = PLANTS.map(q => ({ name: q.name, v: Math.round(idleOf(q.id).kwh), sh: idleOf(q.id).share })).sort((a, b) => b.v - a.v);
  const heat = useMemo(() => { const r = rng('ih-' + (P?.id || 'all')); return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, di) => Array.from({ length: 24 }, (_, h) => { const brk = [6, 13, 14, 22].includes(h) ? 2.4 : h === 1 || h === 2 ? 1.5 : 1, sun = di === 6 ? 2.2 : 1; return r1((tot / 24 / 1000) * 0.6 * brk * sun * (0.7 + r() * 0.6), 2); })); }, [P]);
  const hmax = Math.max(...heat.flat());
  const shifts = PLANTS.filter(q => !P || q.id === P.id).map(q => { const r = rng('sh-' + q.id), t = idleOf(q.id).kwh / 1000; return { name: q.name, A: r1(t * (0.26 + r() * 0.06), 2), B: r1(t * (0.3 + r() * 0.06), 2), C: r1(t * (0.36 + r() * 0.08), 2) }; });
  const top = useMemo(() => scopeAssets(P?.id).filter(m => m.state === 'idle').map(m => ({ ...m, yr: (m.kw * 3.1 * DAYS_Y * PLANT[m.plant].rate) / 1e5 })).sort((a, b) => b.yr - a.yr).slice(0, 10), [P]);
  return <Board meta="Machine state from the PLC with power from the meter · idle = power on, no output">
    <Stats items={[{ label: 'Idle energy today', value: nf(tot / 1000, 1), unit: 'MWh', sub: P ? P.name : '13 plants' }, { label: 'Share of electricity', value: nf((tot / elec) * 100, 1), unit: '%', d: 'Target 6 %', up: true, good: false },
      { label: 'Cost a year at this rate', value: nf(yr / 100, 2), unit: '₹ crore', sub: `₹${nf(rate, 1)} for each kWh` }, { label: 'Idle now', value: nf(scopeAssets(P?.id).filter(m => m.state === 'idle').length, 0), unit: 'assets', sub: `${nf(scopeAssets(P?.id).filter(m => m.state === 'idle').reduce((s, m) => s + m.kw, 0), 0)} kW` },
      { label: 'Worst hour', value: '22:00', sub: 'Shift change C' }, { label: 'Cut since go-live', value: '32', unit: '%', sub: 'From 14.2 % to 9.6 % of energy', good: true, d: 'Better', up: false }]} />
    <div className="grid g21">
      <Card title="Idle energy by hour and day · last week" sub="MWh in each hour · darker is more · shift changes and Sundays show the waste">
        <HeatMap rows={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} cols={Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))} values={heat} max={hmax} unit="MWh" every={3} label={40} />
      </Card>
      <Card title="Idle energy by asset type" sub="kWh today"><Rows data={types} unit="kWh" height={280} yWidth={160} /></Card>
    </div>
    <div className="grid g2">
      <Card title={P ? `Idle energy by shift · ${P.name}` : 'Idle energy by plant'} sub={P ? 'MWh today · shift C has the longest breaks' : 'kWh today · select a plant at the top for its shifts'} actions={P ? <Leg items={[['Shift A', p.base], ['Shift B', p.soft], ['Shift C', p.main]]} /> : null}>
        {P ? <Chart data={shifts} series={[{ key: 'A', name: 'Shift A', type: 'bar', color: p.base }, { key: 'B', name: 'Shift B', type: 'bar', color: p.soft }, { key: 'C', name: 'Shift C', type: 'bar', color: p.main }]} unit="MWh" dec={1} tipDec={2} height={260} barSize={40} />
          : <Rows data={plants} unit="kWh" height={340} yWidth={110} />}
      </Card>
      <Card title="Top 10 idle assets now" sub="₹ lakh a year if the asset idles like this for 3 hours a day">
        <Grid rows={top} cols={[{ label: 'Asset', f: m => <b style={{ fontWeight: 600 }}>{PLANT[m.plant].name} · {m.id}</b> }, { label: 'Idle for', n: 1, f: m => fmtDur(m.since) }, { label: 'Power', n: 1, f: m => `${m.kw} kW` }, { label: 'A year', n: 1, f: m => lakh(m.yr) }, { label: 'Action', f: m => IDLE_ACT[m.type] || 'Switch off', wrap: 1, cls: () => 'mut' }]} />
      </Card>
    </div>
  </Board>;
}

export default { 'energy-overview': EnergyOverview, 'asset-status': AssetStatus, 'energy-alerts': EnergyAlerts, 'demand-forecast': DemandForecast, 'sec-analytics': SecAnalytics, 'energy-balance': EnergyBalance, 'idle-time': IdleTime };
