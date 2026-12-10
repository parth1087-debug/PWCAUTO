/* Navya Tyres boards, part C: the energy overview and the utilities of curing and mixing.
   Energy KPI overview (power, steam and nitrogen), steam and boilers, nitrogen, compressed air and cooling water.
   Plant values from analytics/tyre.js, utility equipment from analytics/tyre-c.js. Process drawings use the SCADA kit; charts use the board kits.
   Colour rule: brand blue for the main series, grey for the comparison, green / amber / red only for a status. */
import React, { useMemo, useState } from 'react';
import { PLANTS, PLANT, GROUP, SEGMENT, END_USE, STATES, rng, r1 } from '../shared/analytics/tyre.js';
import { DAYS_Y, energy, scoreRow, energyDays, stageSplit, COND, boilers, pressRows, trapSurvey, boilerDays, boilerLosses, n2Gens, n2BySize, purityDays, N2_PURITY, N2_TYRE,
  airSummary, AIR_USERS, chillers, towers, mixerCooling, copDays, CHW_SET, TRAP_LAKH_TPH, NOW_H } from '../shared/analytics/tyre-c.js';
import { Board, usePlant, usePlantOr, useTabs, Scope, AssetPop, Stats, Grid, Bar, Chart, Rows, Leg, Finding, Card, Tag, useTones, nf } from './tyre-ui.jsx';
import { Mimic, Pipe, Tank, Fan, HX, Zone, Pump, Flame } from './kit.jsx';

/* ---------------------------------------------------------------- shared helpers ---------------------------------------------------------------- */
const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const NUM = { fontVariantNumeric: 'tabular-nums' };
const stroke = m => (m.sev === 'bad' || m.state === 'trip' ? 'var(--bad)' : m.sev === 'warn' ? 'var(--warn)' : m.state === 'run' ? 'var(--good)' : 'var(--m-eq-3)');
const VB = ({ x, y, w = 118, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={36} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 8} y={y + 13} style={T(9, 600, MUT)}>{label}</text><text x={x + 8} y={y + 29} style={{ ...T(13, 700, tone ? `var(--${tone})` : 'var(--m-text)'), ...NUM }}>{value}<tspan style={T(9.5, 400, MUT)}> {unit}</tspan></text></g>;
const User = ({ x, y, w = 250, h = 118, title, sub, rows, tone }) => <g><rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.8 : 1.1 }} />
  <text x={x + 12} y={y + 20} style={T(11.5, 700)}>{title}</text>{sub && <text x={x + 12} y={y + 35} style={T(9.5, 400, MUT)}>{sub}</text>}
  {rows.map(([l, v, t], i) => <g key={l}><text x={x + 12} y={y + (sub ? 56 : 44) + i * 19} style={T(10, 400, MUT)}>{l}</text><text x={x + w - 12} y={y + (sub ? 56 : 44) + i * 19} textAnchor="end" style={{ ...T(11, 650, t ? `var(--${t})` : 'var(--m-text)'), ...NUM }}>{v}</text></g>)}</g>;
const Note = ({ x, y, text, tone = 'warn', n = 120, anchor = 'start' }) => <text x={x} y={y} textAnchor={anchor} style={T(10.5, 650, `var(--${tone})`)}>{wrapTxt(text, n).map((t, i) => <tspan key={i} x={x} dy={i ? 13 : 0}>{t}</tspan>)}</text>;
const wrapTxt = (t, n) => String(t).split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
const stTag = m => <Tag c={m.state === 'trip' ? 'bad' : m.state === 'run' ? 'good' : m.state === 'idle' ? 'warn' : m.state === 'pm' ? 'info' : 'line'}>{STATES[m.state]}</Tag>;
const lakh = v => `₹${nf(v, v >= 100 ? 0 : 1)} lakh`;
const crore = v => `₹${nf(v / 100, 2)} crore`;
const pct = (v, d = 1) => `${nf(v, d)} %`;
const NOW = Date.now();
const g2 = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 };
const CSS = `
.tyc7 .ppx-stats.n7 { grid-template-columns: repeat(7, minmax(0, 1fr)); }
.tyc-trap { display: grid; grid-template-columns: 150px minmax(0, 1fr) 150px; gap: 7px 14px; align-items: center; font-size: 12px; }
.tyc-trap .h { font-size: 11px; color: var(--muted); font-weight: 600; } .tyc-trap .n { text-align: right; font-variant-numeric: tabular-nums; color: var(--text-2); white-space: nowrap; }
.tyc-trap .cells { display: flex; flex-wrap: wrap; gap: 3px; } .tyc-trap .cells i { width: 11px; height: 11px; border-radius: 2px; background: var(--bg-3); box-shadow: inset 0 0 0 1px var(--line); }
.tyc-trap .cells i.open { background: var(--bad); box-shadow: none; } .tyc-trap .cells i.closed { background: var(--warn); box-shadow: none; }
.tyc-trap .on { font-weight: 650; } .tyc-trap .n b { color: var(--bad); font-weight: 650; } .tyc-trap .n em { font-style: normal; color: var(--warn); font-weight: 650; }
.tyc-sb { display: grid; grid-template-columns: 110px minmax(0, 1fr) 80px; gap: 12px 14px; align-items: center; font-size: 12px; }
.tyc-sb .bar { display: flex; height: 30px; border-radius: 5px; overflow: hidden; gap: 2px; } .tyc-sb .bar i { display: flex; align-items: center; padding: 0 6px; font-style: normal; font-size: 10.5px; color: #fff; white-space: nowrap; overflow: hidden; min-width: 0; }
.tyc-sb .n { text-align: right; font-variant-numeric: tabular-nums; font-weight: 650; } .tyc-sb .lg { grid-column: 2 / 4; display: flex; flex-wrap: wrap; gap: 4px 14px; color: var(--muted); font-size: 11.5px; }
.tyc-sb .lg span i { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
@media (max-width: 1180px) { .tyc7 .ppx-stats.n7 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 640px) { .tyc7 .ppx-stats.n7 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
const Css = () => <style>{CSS}</style>;

/* ================================================================ 1 · Energy KPI overview ================================================================ */
function EnergyOverview() {
  const p = useTones(); const [P, setP] = usePlant(); const f = energy(P);
  const [tab, tabs] = useTabs([{ id: 'g', label: 'Group' }, { id: 's', label: 'Plant scorecard' }, { id: 'st', label: 'By stage' }], P ? `${P.name} · ${SEGMENT[P.seg]} · ${nf(P.tyres, 0)} tyres a day` : '3 plants · car radial, truck and bus radial and two-wheeler');
  const d = useMemo(() => energyDays(P?.id), [P]);
  const rows = useMemo(() => PLANTS.map(scoreRow), []);
  const secGap = ((f.sec - f.best) / f.best) * 100, stGap = ((f.steam - f.steamBest) / f.steamBest) * 100;
  const gapAll = rows.reduce((s, r) => s + r.gap, 0);
  return <Board meta="Plant meters, boiler and nitrogen flow meters · 15 min data"><Css />
    <div className="tyc7"><Stats items={[
      { label: 'Electric energy per kg', value: nf(f.sec, 2), unit: 'kWh/kg', d: `${nf(secGap, 1)} % over best ${nf(f.best, 2)}`, up: true, good: false },
      { label: 'Electric energy per tyre', value: nf(f.kwhTyre, 2), unit: 'kWh', sub: P ? `${SEGMENT[P.seg]} · ${nf(P.kg, 1)} kg tyre` : 'average of all sizes' },
      { label: 'Steam per kg', value: nf(f.steam, 2), unit: 'kg/kg', d: `${nf(stGap, 1)} % over best ${nf(f.steamBest, 2)}`, up: true, good: false },
      { label: 'Steam per tyre', value: nf(f.steamTyre, 1), unit: 'kg', sub: `${nf(f.steamT, 0)} t steam today` },
      { label: 'Nitrogen per tyre', value: nf(f.n2Tyre, 2), unit: 'Nm³', sub: !P || P.id === 'CHN' ? 'N2-02 low purity · +7 %' : `${nf(f.n2 / 24, 0)} Nm³/h`, good: !P || P.id === 'CHN' ? false : null },
      { label: 'Energy cost per tyre', value: `₹${nf(f.costTyre, 1)}`, sub: `power ${nf(f.costE / f.tyres, 1)} · steam ${nf(f.costS / f.tyres, 1)}` },
      { label: 'Renewable share', value: nf(f.re, 1), unit: '%', sub: 'target 30 %' },
    ]} /></div>
    {tabs}
    {tab === 'g' && <>
      <div style={g2}>
        <Card title="Electric energy · 30 days" sub={`MWh a day as bars · kWh/kg as the line · ${P ? P.name : 'all 3 plants'}`} actions={<Leg items={[['MWh', p.main], ['kWh/kg', p.main, 1], ['Best week', p.base, 1]]} />}>
          <Chart data={d} x="t" time unit="MWh" dec={0} height={200} series={[{ key: 'mwh', name: 'Electric energy', type: 'bar' }]} barSize={12} />
          <Chart data={d} x="t" time unit="kWh/kg" dec={2} height={120} series={[{ key: 'sec', name: 'SEC' }]} refs={[{ y: f.best, label: `Best week ${nf(f.best, 2)}`, color: p.base, pos: 'insideBottomLeft' }]} />
        </Card>
        <Card title="Steam · 30 days" sub="t a day as bars · steam kg for each kg of tyre as the line" actions={<Leg items={[['t steam', p.main], ['kg/kg', p.main, 1], ['Best week', p.base, 1]]} />}>
          <Chart data={d} x="t" time unit="t" dec={0} height={200} series={[{ key: 'steamT', name: 'Steam', type: 'bar' }]} barSize={12} />
          <Chart data={d} x="t" time unit="kg/kg" dec={2} height={120} series={[{ key: 'steam', name: 'Steam per kg' }]} refs={[{ y: f.steamBest, label: `Best week ${nf(f.steamBest, 2)}`, color: p.base, pos: 'insideBottomLeft' }]} />
        </Card>
      </div>
      <div className="grid g21">
        <Card title="Value of the gap to the best week" sub="₹ lakh a year at today's output · electric energy and steam" actions={<Leg items={[['Electric', p.main], ['Steam', p.base]]} />}>
          <Chart data={rows.map(r => ({ name: r.name, e: r1(r.eGap, 0), s: r1(r.sGap, 0) }))} series={[{ key: 'e', name: 'Electric', type: 'bar', stack: 'g' }, { key: 's', name: 'Steam', type: 'bar', stack: 'g', color: p.base }]} unit="₹ lakh" dec={0} height={250} barSize={56} />
        </Card>
        <Finding agent="Energy Agent" lines={[`The group uses ${nf(((GROUP.sec - GROUP.best) / GROUP.best) * 100, 1)} % more power and ${nf(((GROUP.steam - GROUP.steamBest) / GROUP.steamBest) * 100, 1)} % more steam for each kg than in its best week.`,
          'Steam gives the fastest return: BLR-01 at Oragadam loses condensate and runs with too much air, and 14 traps at Chakan blow live steam.']}
          facts={[['Value of the gap', `${crore(gapAll)} a year`, 'warn'], ['BLR-01 · condensate and O₂', '₹145 lakh a year'], ['Chakan press header traps', '₹87 lakh a year']]}
          actions={['Open the steam board', 'Send to the plant heads']} />
      </div>
    </>}
    {tab === 's' && <>
      <Card title="Plant scorecard" sub="Select a row to see the board for that plant · gap to the best week of each plant">
        <Grid rows={rows} onPick={r => setP(P?.id === r.id ? null : r.id)} on={r => P?.id === r.id} cols={[
          { label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Segment', f: r => SEGMENT[r.seg], cls: () => 'mut' },
          { label: 'kWh/kg', n: 1, f: r => nf(r.sec, 2) }, { label: 'Best', n: 1, f: r => nf(r.best, 2), cls: () => 'mut' }, { label: 'Gap', n: 1, f: r => <Bar v={r.secGap} max={15} text={pct(r.secGap)} color={r.secGap > 10 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'Steam kg/kg', n: 1, f: r => nf(r.steam, 2) }, { label: 'Best', n: 1, f: r => nf(r.steamBest, 2), cls: () => 'mut' }, { label: 'Gap', n: 1, f: r => <Bar v={r.steamGap} max={15} text={pct(r.steamGap)} color={r.steamGap > 10 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'kWh/tyre', n: 1, f: r => nf(r.kwhTyre, 2) }, { label: 'Steam kg/tyre', n: 1, f: r => nf(r.steamTyre, 1) }, { label: 'N₂ Nm³/tyre', n: 1, f: r => nf(r.n2Tyre, 2) },
          { label: '₹/tyre', n: 1, f: r => nf(r.costTyre, 1) }, { label: 'Renewable', n: 1, f: r => pct(r.re) }, { label: 'Gap a year', n: 1, f: r => <Bar v={r.gap} max={Math.max(...rows.map(x => x.gap))} text={lakh(r.gap)} /> }]}
          total={['Group', '', nf(GROUP.sec, 2), nf(GROUP.best, 2), pct(((GROUP.sec - GROUP.best) / GROUP.best) * 100), nf(GROUP.steam, 2), nf(GROUP.steamBest, 2), pct(((GROUP.steam - GROUP.steamBest) / GROUP.steamBest) * 100),
            nf(energy(null).kwhTyre, 2), nf(energy(null).steamTyre, 1), nf(energy(null).n2Tyre, 2), nf(energy(null).costTyre, 1), pct(GROUP.rePct), crore(gapAll)]} />
      </Card>
      <div style={g2}>
        <Card title="Electric energy per kg" sub="kWh/kg now against the best week of each plant" actions={<Leg items={[['Now', p.main], ['Best week', p.base]]} />}>
          <Chart data={rows.map(r => ({ name: r.name, now: r.sec, best: r.best }))} series={[{ key: 'now', name: 'Now', type: 'bar' }, { key: 'best', name: 'Best week', type: 'bar', color: p.base }]} unit="kWh/kg" dec={1} tipDec={2} height={240} barSize={34} /></Card>
        <Card title="Steam per kg" sub="kg of steam for each kg of tyre against the best week" actions={<Leg items={[['Now', p.main], ['Best week', p.base]]} />}>
          <Chart data={rows.map(r => ({ name: r.name, now: r.steam, best: r.steamBest }))} series={[{ key: 'now', name: 'Now', type: 'bar' }, { key: 'best', name: 'Best week', type: 'bar', color: p.base }]} unit="kg/kg" dec={1} tipDec={2} height={240} barSize={34} /></Card>
      </div>
    </>}
    {tab === 'st' && <StageTab P={P} f={f} />}
  </Board>;
}
function StageTab({ P, f }) {
  const p = useTones(); const s = stageSplit(P);
  return <>
    <div style={g2}>
      <Card title="Electric energy by stage" sub={`MWh today · ${P ? `${P.name} · ${SEGMENT[P.seg]} split` : 'sum of the 3 plants'} · ${nf(f.kwh / 1000, 0)} MWh`}>
        <Rows data={s.elec} unit="MWh" dec={0} height={300} yWidth={210} colorFn={d => (d.name.startsWith('Losses') ? p.base : undefined)} /></Card>
      <Card title="Steam by user" sub={`t today · ${nf(f.steamT, 0)} t · amber is a loss`}>
        <Rows data={s.steam} unit="t" dec={0} height={300} yWidth={210} colorFn={d => (d.loss ? 'var(--warn)' : undefined)} /></Card>
    </div>
    <Card title="Share of electric energy by stage and plant" sub="% of the plant kWh · the process sets the split: mixing leads in all plants, nitrogen is small at Chakan">
      <Grid rows={END_USE.PCR.map(([n], i) => ({ n, v: PLANTS.map(q => END_USE[q.seg][i][1]), kwh: PLANTS.map(q => (q.kwhDay * END_USE[q.seg][i][1]) / 100 / q.tyres) }))}
        cols={[{ label: 'Stage', f: r => <b style={{ fontWeight: 600 }}>{r.n}</b> }, ...PLANTS.map((q, j) => ({ label: `${q.name} %`, n: 1, f: r => <Bar v={r.v[j]} max={36} text={`${r.v[j]} %`} color={P && P.id !== q.id ? p.base : 'var(--brand)'} /> })),
          ...PLANTS.map((q, j) => ({ label: `${q.name} kWh/tyre`, n: 1, f: r => nf(r.kwh[j], 2) }))]} />
    </Card>
  </>;
}

/* ================================================================ 2 · Steam, boilers and condensate ================================================================ */
function SteamView({ c, P, B, rows, S, pick }) {
  const n = rows.length, x0 = 352, gap = 8, bw = (1264 - x0 - (n - 1) * gap) / n, rx = i => x0 + i * (bw + gap), tph = P.steamTpd / 24;
  const cond = COND[P.id], ret = r1((tph * cond) / 100, 1), mk = r1(tph - ret, 1), fw = B[0].fw, drain = rows.filter(r => r.drain), drainT = r1(drain.reduce((s, r) => s + r.steam, 0) * 0.95, 1);
  const lp = r1(tph * 0.14, 1), header = S.groups.find(g => g.key === 'H');
  return <Mimic c={c} w={1280} h={610} legend={false}>
    {/* boiler house */}
    <Zone x={16} y={40} w={306} h={318} label="Boiler house" />
    {B.map((b, i) => { const y = 66 + i * 94, on = b.state === 'run', warn = b.eff != null && b.eff < 82; return <g key={b.id} onClick={() => pick(b)} style={{ cursor: 'pointer' }}>
      <rect x={44} y={y} width={262} height={84} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: warn ? 'var(--warn)' : stroke(b), strokeWidth: warn ? 2.2 : 1.4 }} />
      {on && <Flame x={66} y={y + 66} s={14} />}
      <text x={86} y={y + 19} style={T(11.5, 700)}>{b.id}</text><text x={86} y={y + 33} style={T(9.5, 400, MUT)}>{b.fuel} · {b.cap} t/h</text>
      {on ? <><text x={86} y={y + 58} style={{ ...T(16, 700), ...NUM }}>{nf(b.steam, 1)}<tspan style={T(10, 400, MUT)}> t/h</tspan></text>
        <text x={86} y={y + 74} style={T(9.5, 400, MUT)}>{nf(b.fuelH, 0)} {b.fuelU} fuel</text>
        {[['efficiency', `${nf(b.eff, 1)} %`, b.eff < 82], ['flue O₂', `${nf(b.o2, 1)} %`, b.o2 > 5], ['stack', `${b.stack} °C`, b.stack > 220]].map(([l, v, w], k) => <g key={l}>
          <text x={200} y={y + 22 + k * 19} style={T(9.5, 400, MUT)}>{l}</text><text x={296} y={y + 22 + k * 19} textAnchor="end" style={{ ...T(11, 650, w ? 'var(--warn)' : 'var(--m-text)'), ...NUM }}>{v}</text></g>)}</>
        : <text x={86} y={y + 58} style={T(10.5, 500, MUT)}>{STATES[b.state]}</text>}
      <Pipe kind="steam" pts={[[306, y + 30], [336, y + 30]]} w={4} flow={on} />
      <Pipe kind="water" pts={[[30, y + 56], [44, y + 56]]} w={3} flow={on} /></g>; })}
    {/* steam headers */}
    <Pipe kind="steam" pts={[[336, 66 + (B.length - 1) * 94 + 30], [336, 60], [1250, 60]]} w={6} speed={1.3} />
    <text x={346} y={52} style={T(10, 700)}>MAIN STEAM HEADER · 17.5 bar · {nf(tph, 1)} t/h</text>
    <g><path d="M640 52 L660 68 L660 52 L640 68 Z" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1.4 }} /><text x={668} y={52} style={T(9.5, 600, MUT)}>PRDS → 14 bar press header</text></g>
    <g><Pipe kind="steam" pts={[[1180, 60], [1180, 36], [1250, 36]]} w={3} arrow /><text x={1176} y={30} textAnchor="end" style={T(9.5, 400, MUT)}>PRDS 7 bar · hot water, tube curing, pre-heat, mixing · {nf(lp, 1)} t/h</text></g>
    {/* press rows */}
    <Zone x={x0 - 8} y={84} w={1264 - x0 + 16} h={186} />
    {rows.map(r => { const x = rx(r.i), cx = x + bw / 2, bad = r.open > 0, hot = r.i === 5 && P.id === 'CHN'; return <g key={r.id}>
      <Pipe kind="steam" pts={[[cx, 60], [cx, 112]]} w={3} arrow />
      <rect x={x} y={112} width={bw} height={132} rx="6" style={{ fill: 'var(--bg)', stroke: r.drain ? 'var(--warn)' : 'var(--m-eq-3)', strokeWidth: r.drain ? 2 : 1.1 }} />
      <text x={x + 7} y={129} style={T(10.5, 700)}>{r.id}</text><text x={x + 7} y={142} style={T(8.5, 400, MUT)}>CP-{String(r.from).padStart(3, '0')}–{String(r.to).padStart(3, '0')}</text>
      <text x={x + 7} y={166} style={{ ...T(13.5, 700), ...NUM }}>{nf(r.steam, 2)}<tspan style={T(9, 400, MUT)}> t/h</tspan></text>
      <text x={x + 7} y={183} style={T(9.5, 400, MUT)}>{r.run}/{r.presses} curing</text>
      {bad ? <text x={x + 7} y={202} style={T(9.5, 650, 'var(--bad)')}>{r.open} trap{r.open > 1 ? 's' : ''} open</text> : <text x={x + 7} y={202} style={T(9.5, 400, MUT)}>{r.traps} traps</text>}
      {r.closed ? <text x={x + 7} y={217} style={T(9.5, 650, 'var(--warn)')}>{r.closed} closed</text> : !bad ? <text x={x + 7} y={217} style={T(9.5, 400, MUT)}>all OK</text> : null}
      {hot && <text x={x + 7} y={234} style={T(9.5, 650, 'var(--warn)')}>CP-114 +18 %</text>}
      {!r.drain && <Pipe kind="condensate" pts={[[cx, 244], [cx, 320]]} w={3} />}
      {r.drain && <Pipe kind="condensate" pts={[[cx, 244], [cx, 262]]} w={3} />}
    </g>; })}
    {/* condensate pump unit of rows 5 and 6 at Oragadam */}
    {drain.length > 0 && (() => { const x = rx(drain[0].i), w = rx(drain[drain.length - 1].i) + bw - x; return <g>
      <rect x={x} y={262} width={w} height={44} rx="6" style={{ fill: 'var(--warn-soft)', stroke: 'var(--warn)', strokeWidth: 2 }} />
      <Pump x={x + 20} y={284} r={11} on={false} /><text x={x + 40} y={279} style={T(10, 700, 'var(--warn)')}>Pump runs dry · float stuck</text>
      <text x={x + 40} y={294} style={T(9.5, 600, 'var(--warn)')}>{nf(drainT, 1)} t/h to drain</text></g>; })()}
    {/* condensate return */}
    <Pipe kind="condensate" pts={[[1250, 320], [360, 320], [360, 360]]} w={4} arrow speed={0.8} />
    <text x={1250} y={338} textAnchor="end" style={T(10, 700)}>CONDENSATE RETURN · {nf(ret, 1)} t/h · {cond} %</text>
    <Tank x={330} y={366} w={60} h={98} level={0.38} /><text x={322} y={400} textAnchor="end" style={T(9.5, 600, MUT)}>condensate</text><text x={322} y={413} textAnchor="end" style={T(9.5, 600, MUT)}>tank</text>
    <Pump x={290} y={494} r={13} /><Pipe kind="condensate" pts={[[360, 464], [360, 494], [307, 494]]} w={3} /><Pipe kind="condensate" pts={[[277, 494], [196, 494]]} w={3} arrow />
    <rect x={36} y={470} width={160} height={50} rx="25" className="m-body" /><rect x={36} y={470} width={160} height={50} rx="25" className="m-edge" />
    <text x={116} y={492} textAnchor="middle" style={T(10.5, 700)}>Deaerator</text><text x={116} y={507} textAnchor="middle" style={T(9.5, 400, MUT)}>105 °C · 0.2 bar</text>
    <Pipe kind="water" pts={[[116, 590], [116, 520]]} w={3} arrow /><text x={124} y={586} style={T(9.5, 400, MUT)}>make-up water {nf(mk, 1)} m³/h</text>
    <Pump x={60} y={560} r={13} /><Pipe kind="water" pts={[[60, 520], [60, 547]]} w={3} /><Pipe kind="water" pts={[[47, 560], [30, 560], [30, 66 + (B.length - 1) * 94 + 56]]} w={3} arrow />
    <text x={78} y={545} style={T(9.5, 400, MUT)}>feed pumps</text>
    {/* values */}
    <VB x={420} y={370} w={130} label="CONDENSATE RETURN" value={cond} unit="%" tone={cond < 65 ? 'warn' : null} />
    <VB x={558} y={370} w={118} label="FEED WATER" value={fw} unit="°C" tone={fw < 80 ? 'warn' : null} />
    <VB x={684} y={370} w={118} label="MAKE-UP WATER" value={nf(mk, 1)} unit="m³/h" tone={cond < 65 ? 'warn' : null} />
    <VB x={420} y={414} w={130} label="TRAPS FAILED OPEN" value={S.open} unit={`of ${S.traps}`} tone={S.open > 10 ? 'bad' : S.open ? 'warn' : null} />
    <VB x={558} y={414} w={118} label="TRAP LOSS" value={nf(S.lossT, 2)} unit="t/h" tone={S.lossT > 0.3 ? 'bad' : null} />
    <VB x={684} y={414} w={118} label="STEAM PER KG" value={nf(P.steam, 2)} unit="kg/kg" />
    <User x={960} y={366} w={304} h={156} title="Steam now" sub={`${P.name} · ${B.filter(b => b.state === 'run').length} of ${B.length} boilers`} rows={[['Steam made', `${nf(tph, 1)} t/h`], ['To the curing presses', `${nf(rows.reduce((s, r) => s + r.steam, 0), 1)} t/h`],
      ['Press header traps', header.open ? `${header.open} failed open` : 'all OK', header.open > 10 ? 'bad' : header.open ? 'warn' : ''], ['Condensate back to the boilers', `${cond} %`, cond < 65 ? 'warn' : ''], ['Steam cost today', lakh((P.steamTpd * P.steamRate) / 1e5)]]} />
    {P.id === 'CHN' && <Note x={420} y={480} n={80} text="BLR-01: efficiency 78.4 % against 84 %. Condensate of rows 5 and 6 goes to drain (stuck float switch) and the O₂ trim is in manual at 6.8 %. Value ₹145 lakh a year." />}
    {P.id === 'PNE' && <Note x={420} y={480} n={80} tone="bad" text="14 steam traps failed open on the press header: about 0.4 t/h of live steam lost, ₹87 lakh a year." />}
  </Mimic>;
}
function SteamBoilers({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const [cur, setCur] = useState(null);
  const B = useMemo(() => boilers(P.id), [P]), rows = useMemo(() => pressRows(P.id), [P]), S = useMemo(() => trapSurvey(P.id), [P]);
  const [tab, tabs] = useTabs([{ id: 'net', label: 'Steam network' }, { id: 'blr', label: 'Boilers' }, { id: 'traps', label: 'Traps' }, { id: 'bal', label: 'Balance' }], 'Select a boiler for its state and values');
  const run = B.filter(b => b.state === 'run'), tph = P.steamTpd / 24, eff = run.reduce((s, b) => s + b.eff * b.steam, 0) / run.reduce((s, b) => s + b.steam, 0);
  return <Board meta="Steam, fuel and feed water meters on each boiler · flow on each press row · trap monitors"><Css />
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Steam now', value: nf(tph, 1), unit: 't/h', sub: `${run.length} of ${B.length} boilers · ${nf(P.steamTpd, 0)} t a day` },
      { label: 'Steam per kg', value: nf(P.steam, 2), unit: 'kg/kg', sub: `best ${nf(P.steamBest, 2)}`, d: `${nf(((P.steam - P.steamBest) / P.steamBest) * 100, 0)} % over best`, up: true, good: false },
      { label: 'Boiler efficiency', value: nf(eff, 1), unit: '%', sub: 'design 84 %', d: eff < 82 ? `${nf(84 - eff, 1)} points low` : null, up: false, good: eff < 82 ? false : null },
      { label: 'Condensate return', value: COND[P.id], unit: '%', sub: 'target 80 %', d: COND[P.id] < 65 ? 'Low' : null, up: false, good: COND[P.id] < 65 ? false : null },
      { label: 'Traps failed open', value: S.open, unit: `of ${S.traps}`, sub: `${S.closed} failed closed`, d: S.open > 10 ? `${nf(S.lossT, 2)} t/h lost` : null, up: true, good: S.open > 10 ? false : null },
      { label: 'Steam cost today', value: nf((P.steamTpd * P.steamRate) / 1e5, 1), unit: '₹ lakh', sub: `₹${nf(P.steamRate, 0)} for each t` }]} />
    {tab === 'net' && <Card title={`Steam network · ${P.name}`} sub="Boilers → main header → PRDS → press rows → traps → condensate tank → deaerator → feed pumps → boilers · select a boiler">
      <SteamView c={c} P={P} B={B} rows={rows} S={S} pick={setCur} /></Card>}
    {tab === 'blr' && <BoilerTab P={P} B={B} pick={setCur} />}
    {tab === 'traps' && <TrapTab P={P} S={S} />}
    {tab === 'bal' && <BalanceTab P={P} B={B} rows={rows} S={S} />}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Steam', `${nf(cur.steam, 1)} t/h`], ['Efficiency', cur.eff ? `${nf(cur.eff, 1)} %` : '—'], ['Flue O₂', cur.o2 ? `${nf(cur.o2, 1)} %` : '—']]} />}
  </Board>;
}
function BoilerTab({ P, B, pick }) {
  const p = useTones(); const d = useMemo(() => boilerDays(P.id), [P]);
  const worst = [...B].filter(b => b.state === 'run').sort((a, b) => a.eff - b.eff)[0], loss = boilerLosses(worst, P.id);
  return <>
    <div style={g2}>
      <Card title={`Boiler efficiency · 30 days · ${worst.id}`} sub="from fuel and steam · design 84 %" actions={<Leg items={[['Efficiency', p.main], ['Design', p.base, 1]]} />}>
        <Chart data={d} x="t" time series={[{ key: 'eff', name: 'Efficiency' }]} unit="%" dec={0} tipDec={1} refs={[{ y: 84, label: 'Design 84 %', color: p.base }]} yDomain={[74, 88]} height={250} /></Card>
      <Card title="Condensate return and flue O₂ · 30 days" sub="condensate target 80 % · O₂ band 3 to 4 % with the trim in auto" actions={<Leg items={[['Condensate', p.main], ['Flue O₂', p.main, 1]]} />}>
        <Chart data={d} x="t" time series={[{ key: 'cond', name: 'Condensate return' }]} unit="%" dec={0} refs={[{ y: 80, label: 'Target 80 %', color: p.base }]} yDomain={[40, 90]} height={150} />
        <Chart data={d} x="t" time series={[{ key: 'o2', name: 'Flue O₂' }]} unit="%" dec={1} bands={[{ y1: 3, y2: 4, color: 'var(--good)', opacity: 0.08 }]} yDomain={[2, 8]} height={110} /></Card>
    </div>
    <div style={g2}>
      <Card title={`Where the fuel heat goes · ${worst.id}`} sub={`% of the fuel heat · efficiency ${nf(worst.eff, 1)} % · amber: a loss we can remove`}>
        <Rows data={loss.map(([name, v]) => ({ name, v }))} unit="%" dec={1} height={230} yWidth={240} colorFn={d => (/excess|not returned/.test(d.name) && d.v > 0.5 ? 'var(--warn)' : undefined)} /></Card>
      {P.id === 'CHN' ? <Finding agent="Steam and Utilities Agent" lines={['BLR-01 efficiency fell from 84 % to 78.4 % in 10 days. Condensate of press rows 5 and 6 goes to drain, so the feed water is 28 °C colder.',
        'The condensate pump of rows 5 and 6 runs dry: its float switch is stuck. The O₂ trim is in manual since the burner service.']}
        facts={[['Condensate return', '74 % → 52 %', 'warn'], ['Flue O₂', '6.8 % against 3.5 %', 'warn'], ['Value', '₹145 lakh a year in fuel'], ['O₂ set 6.8 → 3.5 %', '₹38 lakh a year']]}
        actions={['Raise work order for the float switch', 'Put the O₂ trim in auto', 'Send to the utility head']} />
        : <Finding agent="Steam and Utilities Agent" lines={[`${P.name} boilers run near design: ${nf(worst.eff, 1)} % on ${worst.id} with O₂ at ${nf(worst.o2, 1)} %.`, `Condensate return is ${COND[P.id]} %. Each 10 % more return saves about 1.6 % fuel.`]}
          facts={[['Lowest efficiency', `${worst.id} · ${nf(worst.eff, 1)} %`], ['Condensate return', `${COND[P.id]} %`], ['Feed water', `${worst.fw} °C`]]} actions={['Send to the utility head']} />}
    </div>
    <Card title="Boilers" sub="select a row">
      <Grid rows={B} onPick={pick} cols={[{ label: 'Boiler', f: b => <b style={{ fontWeight: 600 }}>{b.id}</b> }, { label: 'Fuel', f: b => b.fuel }, { label: 'State', f: stTag }, { label: 'Capacity', n: 1, f: b => `${b.cap} t/h` },
        { label: 'Steam', n: 1, f: b => (b.steam ? <Bar v={b.load} max={100} text={`${nf(b.steam, 1)} t/h`} /> : '—') }, { label: 'Fuel', n: 1, f: b => (b.fuelH ? `${nf(b.fuelH, 0)} ${b.fuelU}` : '—') },
        { label: 'Efficiency', n: 1, f: b => (b.eff ? `${nf(b.eff, 1)} %` : '—'), cls: b => (b.eff && b.eff < 82 ? 'warn' : '') }, { label: 'Flue O₂', n: 1, f: b => (b.o2 ? `${nf(b.o2, 1)} %` : '—'), cls: b => (b.o2 > 5 ? 'warn' : '') },
        { label: 'Stack', n: 1, f: b => (b.stack ? `${b.stack} °C` : '—') }, { label: 'Feed water', n: 1, f: b => (b.steam ? `${b.fw} °C` : '—'), cls: b => (b.steam && b.fw < 80 ? 'warn' : '') }, { label: 'Blowdown', n: 1, f: b => (b.bd ? `${nf(b.bd, 1)} %` : '—') },
        { label: 'Note', f: b => b.note || '—', cls: b => (b.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card>
  </>;
}
function TrapTab({ P, S }) {
  const all = useMemo(() => PLANTS.map(q => ({ q, s: trapSurvey(q.id) })), []);
  const head = all.find(x => x.q.id === 'PNE').s.groups.find(g => g.key === 'H');
  return <>
    <Card title={`Trap survey by row · ${P.name}`} sub="One square is one steam trap · ultrasonic and temperature check of the last survey" actions={<Leg items={[['OK', 'var(--bg-3)'], ['Failed open · live steam lost', 'var(--bad)'], ['Failed closed · condensate backs up', 'var(--warn)']]} />}>
      <div className="tyc-trap">
        <span className="h">Group</span><span className="h">Traps</span><span className="h n">Failed · loss</span>
        {S.groups.map(g => <React.Fragment key={g.id}><span className={g.open > 10 ? 'on' : ''}>{g.id}</span>
          <div className="cells">{g.cells.map((s, i) => <i key={i} className={s} title={`${g.id} · trap ${i + 1} · ${s === 'ok' ? 'OK' : s === 'open' ? 'failed open' : 'failed closed'}`} />)}</div>
          <span className="n">{g.open ? <b>{g.open} open</b> : null}{g.open && g.closed ? ' · ' : ''}{g.closed ? <em>{g.closed} closed</em> : null}{!g.open && !g.closed ? `${g.traps} OK` : g.lossKgh ? ` · ${nf(g.lossKgh, 0)} kg/h` : ''}</span></React.Fragment>)}
      </div>
    </Card>
    <div style={g2}>
      <Card title="Traps by plant" sub={`failed-open loss valued at the fuel cost of steam · ₹${TRAP_LAKH_TPH} lakh a year for each t/h`}>
        <Grid rows={all} on={x => x.q.id === P.id} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.q.name}</b> }, { label: 'Traps', n: 1, f: x => x.s.traps }, { label: 'Failed open', n: 1, f: x => x.s.open, cls: x => (x.s.open > 10 ? 'bad' : x.s.open ? 'warn' : '') },
          { label: 'Failed closed', n: 1, f: x => x.s.closed }, { label: 'Steam lost', n: 1, f: x => `${nf(x.s.lossT, 2)} t/h` }, { label: 'A year', n: 1, f: x => <Bar v={x.s.lakh} max={Math.max(...all.map(y => y.s.lakh))} text={lakh(x.s.lakh)} color={x.s.lakh > 20 ? 'var(--bad)' : 'var(--brand)'} /> }]}
          total={['Group', all.reduce((s, x) => s + x.s.traps, 0), all.reduce((s, x) => s + x.s.open, 0), all.reduce((s, x) => s + x.s.closed, 0), `${nf(all.reduce((s, x) => s + x.s.lossT, 0), 2)} t/h`, lakh(all.reduce((s, x) => s + x.s.lakh, 0))]} /></Card>
      <Finding agent="Steam and Utilities Agent" lines={[`Chakan: ${head.open} steam traps failed open on the press header. About 0.4 t/h of live steam goes to the condensate line.`, 'The traps on the header are the old thermodynamic type. Change them to float traps with a monitor.']}
        facts={[['Traps failed open', `${head.open} of ${head.traps} on the header`, 'bad'], ['Steam lost', '0.4 t/h'], ['Value', '₹87 lakh a year'], ['Payback', '3 months']]}
        actions={['Raise work order for 14 traps', 'Send to the Chakan utility head']} />
    </div>
  </>;
}
function BalanceTab({ P, B, rows, S }) {
  const p = useTones(); const tph = P.steamTpd / 24, s = stageSplit(P).steam.map(x => ({ ...x, v: r1(x.v / 24, 2) }));
  const run = B.filter(b => b.state === 'run'), cond = COND[P.id], drain = rows.filter(r => r.drain).reduce((a, r) => a + r.steam, 0) * 0.95;
  const condRows = [{ name: 'Back to the boilers', v: r1((tph * cond) / 100, 2) }, ...(drain ? [{ name: 'Rows 5 and 6 · to drain', v: r1(drain, 2), loss: 1 }] : []),
    { name: 'Flash not recovered', v: r1((tph * 6) / 100, 2), loss: 1 }, { name: 'Trap and line losses', v: r1(Math.max(0.05, tph * (1 - cond / 100) - (drain || 0) - (tph * 6) / 100), 2), loss: 1 }];
  const all = PLANTS.map(q => { const t = q.steamTpd, loss = (t * 15) / 100; return { q, t, press: (t * 71) / 100, loss, cond: COND[q.id], trap: trapSurvey(q.id).lossT, cost: (t * q.steamRate) / 1e5 }; });
  const cols = [p.main, p.soft, p.base];
  const ucol = d => (d.loss ? 'var(--warn)' : [p.main, p.soft, p.faint, p.base][s.filter(x => !x.loss).indexOf(d)] || p.base);
  return <>
    <Card title={`Steam made and steam used · ${P.name}`} sub="t/h now · the two bars have the same length: what the boilers make goes to the users or is lost">
      <div className="tyc-sb">
        <span>Made by boilers</span><div className="bar">{run.map((b, i) => <i key={b.id} style={{ width: `${(b.steam / tph) * 100}%`, background: cols[i] }} title={`${b.id} · ${nf(b.steam, 1)} t/h`}>{b.id} · {nf(b.steam, 1)}</i>)}</div><span className="n">{nf(tph, 1)} t/h</span>
        <span>Used and lost</span><div className="bar">{s.map(u => <i key={u.name} style={{ width: `${(u.v / tph) * 100}%`, background: ucol(u) }} title={`${u.name} · ${nf(u.v, 2)} t/h`}>{u.v / tph > 0.12 ? `${u.name} · ${nf(u.v, 1)}` : '\u00a0'}</i>)}</div><span className="n">{nf(tph, 1)} t/h</span>
        <div className="lg">{s.map(u => <span key={u.name}><i style={{ background: ucol(u) }} />{u.name} {nf(u.v, 2)}</span>)}</div>
      </div>
    </Card>
    <div style={g2}>
      <Card title="Steam by user" sub="t/h now · amber is a loss"><Rows data={s} unit="t/h" dec={1} height={240} yWidth={210} colorFn={d => (d.loss ? 'var(--warn)' : undefined)} /></Card>
      <Card title="Where the condensate goes" sub={`t/h now · return ${cond} % against the target of 80 %`}><Rows data={condRows} unit="t/h" dec={1} height={240} yWidth={190} colorFn={d => (d.loss ? 'var(--warn)' : undefined)} /></Card>
    </div>
    <Card title="Steam balance by plant" sub="today · losses are distribution, trap and flash losses (15 % of the steam made)">
      <Grid rows={all} on={x => x.q.id === P.id} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.q.name}</b> }, { label: 'Steam made', n: 1, f: x => `${nf(x.t, 0)} t` }, { label: 'To the presses', n: 1, f: x => `${nf(x.press, 0)} t` },
        { label: 'Losses', n: 1, f: x => `${nf(x.loss, 0)} t` }, { label: 'Failed-trap loss', n: 1, f: x => `${nf(x.trap, 2)} t/h`, cls: x => (x.trap > 0.3 ? 'bad' : '') }, { label: 'Condensate return', n: 1, f: x => <Bar v={x.cond} max={100} text={`${x.cond} %`} color={x.cond < 65 ? 'var(--warn)' : 'var(--brand)'} /> },
        { label: 'Steam kg/kg', n: 1, f: x => nf(x.q.steam, 2) }, { label: 'Steam cost today', n: 1, f: x => lakh(x.cost) }]}
        total={['Group', `${nf(GROUP.steamTpd, 0)} t`, `${nf(all.reduce((a, x) => a + x.press, 0), 0)} t`, `${nf(all.reduce((a, x) => a + x.loss, 0), 0)} t`, `${nf(all.reduce((a, x) => a + x.trap, 0), 2)} t/h`, `${nf(all.reduce((a, x) => a + x.cond * x.t, 0) / GROUP.steamTpd, 0)} %`, nf(GROUP.steam, 2), lakh(all.reduce((a, x) => a + x.cost, 0))]} /></Card>
  </>;
}

/* ================================================================ 3 · Nitrogen for curing ================================================================ */
function N2View({ c, P, G, pick }) {
  const run = G.filter(g => g.state === 'run'), flow = run.reduce((s, g) => s + g.flow, 0), kw = run.reduce((s, g) => s + g.kw, 0), pur = run.length ? run.reduce((s, g) => s + g.purity * g.flow, 0) / flow : 0;
  const gw = G.length === 1 ? 300 : 206, gx = i => 404 + i * (gw + 12), low = pur < N2_PURITY;
  return <Mimic c={c} w={1280} h={470} legend={false}>
    <Zone x={16} y={40} w={196} h={330} label="Feed air" />
    {G.map((g, i) => { const y = 74 + i * 140, on = g.state === 'run'; return <g key={g.id}>
      <rect x={34} y={y} width={160} height={92} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: on ? 'var(--good)' : 'var(--m-eq-3)', strokeWidth: 1.4 }} />
      <text x={46} y={y + 19} style={T(11, 700)}>Air for {g.id}</text><text x={46} y={y + 34} style={T(9.5, 400, MUT)}>screw compressor · 9 bar</text>
      {on ? <><text x={46} y={y + 60} style={{ ...T(15, 700), ...NUM }}>{nf(g.kw * 0.9, 0)}<tspan style={T(9.5, 400, MUT)}> kW</tspan></text><text x={46} y={y + 78} style={T(9.5, 400, MUT)}>{nf(g.flow * 2.6, 0)} Nm³/h air</text></>
        : <text x={46} y={y + 60} style={T(10.5, 500, MUT)}>Standby</text>}
      <Pipe kind="air" pts={[[194, y + 46], [232, y + 46], [232, 196]]} w={4} flow={on} /></g>; })}
    <Zone x={226} y={40} w={164} h={330} label="Dry and clean" />
    <Pipe kind="air" pts={[[232, 196], [250, 196]]} w={4} /><HX x={250} y={180} w={80} h={32} /><text x={290} y={170} textAnchor="middle" style={T(9.5, 600, MUT)}>refrigerant dryer</text><text x={290} y={230} textAnchor="middle" style={T(9.5, 400, MUT)}>dew point 3 °C</text>
    <Pipe kind="air" pts={[[330, 196], [346, 196]]} w={4} /><rect x={346} y={178} width={24} height={36} rx="4" className="m-body" /><rect x={346} y={178} width={24} height={36} rx="4" className="m-edge" />
    <text x={358} y={250} textAnchor="middle" style={T(9.5, 400, MUT)}>carbon filter</text>
    <Pipe kind="air" pts={[[370, 196], [398, 196]]} w={4} arrow />
    <Zone x={394} y={40} w={G.length * (gw + 12) + 8} h={330} label="PSA nitrogen generators · carbon molecular sieve" />
    {G.map((g, i) => { const x = gx(i), on = g.state === 'run', bad = on && g.purity < N2_PURITY, tw = 44; return <g key={g.id} onClick={() => pick(g)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={62} width={gw} height={296} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: bad ? 'var(--warn)' : stroke(g), strokeWidth: bad ? 2.2 : 1.3 }} />
      <text x={x + 10} y={82} style={T(11.5, 700)}>{g.id}</text><text x={x + gw - 10} y={82} textAnchor="end" style={T(9, 400, MUT)}>{nf(g.cap, 0)} Nm³/h</text>
      {['A', 'B'].map((t, k) => { const tx = x + 16 + k * (tw + 14), ads = on && k === 0; return <g key={t}>
        <rect x={tx} y={96} width={tw} height={118} rx="10" style={{ fill: ads ? 'color-mix(in srgb, var(--brand) 14%, var(--bg))' : 'var(--m-eq-2)', stroke: 'var(--m-eq-3)', strokeWidth: 1.2 }} />
        {Array.from({ length: 18 }, (_, j) => <circle key={j} cx={tx + 9 + (j % 3) * 13} cy={112 + Math.floor(j / 3) * 17} r="2.4" style={{ fill: 'var(--m-eq-3)' }} />)}
        <text x={tx + tw / 2} y={228} textAnchor="middle" style={T(9.5, 650)}>Tower {t}</text><text x={tx + tw / 2} y={241} textAnchor="middle" style={T(8.5, 400, MUT)}>{on ? (ads ? 'adsorbing' : 'regenerating') : 'idle'}</text></g>; })}
      {on ? <>{[['flow', `${nf(g.flow, 0)} Nm³/h`], ['purity', `${nf(g.purity, 1)} %`, bad], ['energy', `${nf(g.sp, 2)} kWh/Nm³`, g.sp > 0.28], ['sieve age', `${g.age} years`, g.age > 5]].map(([l, v, w], k) => <g key={l}>
        <text x={x + 12} y={266 + k * 19} style={T(10, 400, MUT)}>{l}</text><text x={x + gw - 12} y={266 + k * 19} textAnchor="end" style={{ ...T(11, 650, w ? 'var(--warn)' : 'var(--m-text)'), ...NUM }}>{v}</text></g>)}</>
        : <text x={x + 12} y={272} style={T(10.5, 500, MUT)}>Standby · sieve {g.age} years</text>}
      <Pipe kind="gas" pts={[[x + gw, 150], [x + gw + 6, 150]]} w={3} flow={on} /></g>; })}
    {(() => { const bx = gx(G.length) + 26; return <g>
      <Pipe kind="gas" pts={[[gx(G.length) - 6, 150], [bx, 150]]} w={4} arrow />
      <Tank x={bx} y={96} w={56} h={130} level={0.64} label="N₂ buffer · 7 bar" />
      <Pipe kind="gas" pts={[[bx + 56, 160], [bx + 100, 160]]} w={4} />
      <Pump x={bx + 116} y={160} r={16} /><text x={bx + 116} y={196} textAnchor="middle" style={T(9.5, 600, MUT)}>HP booster</text><text x={bx + 116} y={209} textAnchor="middle" style={T(9, 400, MUT)}>7 → 26 bar</text>
      <Pipe kind="gas" pts={[[bx + 137, 160], [bx + 166, 160]]} w={4} /><Tank x={bx + 166} y={110} w={40} h={100} level={0.7} label="HP receiver" />
      <Pipe kind="gas" pts={[[bx + 206, 160], [1264, 160]]} w={4} arrow speed={1.2} />
      <VB x={bx - 4} y={250} w={130} label="PURITY AT HEADER" value={nf(pur, 2)} unit="%" tone={low ? 'warn' : null} />
      <VB x={bx - 4} y={294} w={130} label="O₂ IN N₂" value={nf((100 - pur) * 10000, 0)} unit="ppm" tone={low ? 'warn' : null} /></g>; })()}
    <User x={1040} y={236} w={224} h={136} title="Curing press header" sub={`${P.press} presses · bladder at 22.5 bar`} rows={[['Header pressure', '24.6 bar'], ['Nitrogen for each tyre', `${nf(N2_TYRE[P.id], 2)} Nm³`, P.id === 'CHN' ? 'warn' : ''], ['Flow', `${nf(flow, 0)} Nm³/h`], ['Power', `${nf(kw, 0)} kW · ${nf(kw / flow, 3)} kWh/Nm³`]]} />
    {G.filter(g => g.note).map(g => <Note key={g.id} x={404} y={398} n={140} text={`${g.id}: ${g.note} Nitrogen for each cure is up 7 %.`} />)}
    {P.id === 'PNE' && <Note x={404} y={398} n={140} tone="muted" text="Chakan has one generator: most two-wheeler sizes cure with steam only. Only the 17 inch radial and three-wheeler sizes use nitrogen." />}
  </Mimic>;
}
function Nitrogen({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const [cur, setCur] = useState(null);
  const G = useMemo(() => n2Gens(P.id), [P]), size = useMemo(() => n2BySize(P.id), [P]), pd = useMemo(() => purityDays(P.id), [P]);
  const run = G.filter(g => g.state === 'run'), flow = run.reduce((s, g) => s + g.flow, 0), kw = run.reduce((s, g) => s + g.kw, 0), minPur = Math.min(...run.map(g => g.purity));
  const all = useMemo(() => PLANTS.map(q => { const g = n2Gens(q.id).filter(x => x.state === 'run'), f = g.reduce((s, x) => s + x.flow, 0), k = g.reduce((s, x) => s + x.kw, 0);
    return { q, n: q.n2, run: g.length, flow: f, kw: k, sp: k / f, pur: Math.min(...g.map(x => x.purity)), tyre: N2_TYRE[q.id], mwh: (k * 24) / 1000 }; }), []);
  const extra = P.id === 'CHN' ? flow - flow / 1.07 : 0, extraLakh = (extra * 0.29 * 24 * DAYS_Y * P.rate) / 1e5;
  const lineCols = G.filter(g => g.state === 'run').length > 1 ? [p.base, p.main] : [p.main];
  return <Board meta="Flow, purity and power on each nitrogen generator · pressure on the press header"><Css />
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Nitrogen flow', value: nf(flow, 0), unit: 'Nm³/h', sub: `${run.length} of ${G.length} generators run` },
      { label: 'Lowest purity', value: nf(minPur, 1), unit: '%', sub: `limit ${N2_PURITY} %`, d: minPur < N2_PURITY ? 'Below limit' : null, up: false, good: minPur < N2_PURITY ? false : null },
      { label: 'Energy per Nm³', value: nf(kw / flow, 3), unit: 'kWh', sub: 'feed air and PSA · target 0.27' }, { label: 'Nitrogen per tyre', value: nf(N2_TYRE[P.id], 2), unit: 'Nm³', sub: P.id === 'CHN' ? null : SEGMENT[P.seg], good: P.id === 'CHN' ? false : null, d: P.id === 'CHN' ? '7 % over 99.5 % purity' : null, up: true },
      { label: 'Nitrogen power', value: nf(kw, 0), unit: 'kW', sub: `${nf((kw * 24) / 1000, 1)} MWh a day` }, { label: 'Nitrogen cost per tyre', value: `₹${nf((kw * 24 * P.rate) / P.tyres, 2)}`, sub: `at ₹${nf(P.rate, 1)} for each kWh` }]} />
    <Card title={`Nitrogen for curing · ${P.name}`} sub="Feed air → dryer and filter → PSA generators (two towers each) → buffer receiver → HP booster → press header · select a generator">
      <N2View c={c} P={P} G={G} pick={setCur} /></Card>
    <div style={g2}>
      <Card title="Purity · 7 days" sub={`% nitrogen at each generator outlet · limit ${N2_PURITY} %`} actions={<Leg items={run.map((g, i) => [g.id, lineCols[i] || p.base, 1])} />}>
        <Chart data={pd} x="t" time series={run.map((g, i) => ({ key: g.id, name: g.id, color: lineCols[i] || p.base }))} unit="%" dec={1} tipDec={2} refs={[{ y: N2_PURITY, label: `Limit ${N2_PURITY} %`, color: 'var(--warn)' }]} yDomain={[99, 100]} height={250} /></Card>
      <Card title="Nitrogen for each cure by size" sub={P.id === 'CHN' ? 'Nm³ for each cure · now and at 99.5 % purity' : (P.id === 'PNE' ? 'Nm³ for each cure · the 10 inch and 17 inch bias sizes cure with steam only' : 'Nm³ for each cure')} actions={P.id === 'CHN' ? <Leg items={[['Now', p.main], ['At 99.5 %', p.base]]} /> : null}>
        <Chart data={size} series={P.id === 'CHN' ? [{ key: 'now', name: 'Now', type: 'bar' }, { key: 'base', name: 'At 99.5 %', type: 'bar', color: p.base }] : [{ key: 'now', name: 'Nitrogen', type: 'bar' }]} unit="Nm³" dec={1} tipDec={2} height={250} barSize={26} /></Card>
    </div>
    <div className="grid g21">
      <Card title="Nitrogen by plant" sub="now · Chakan cures most sizes with steam only">
        <Grid rows={all} on={x => x.q.id === P.id} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.q.name}</b> }, { label: 'Generators', n: 1, f: x => `${x.run} of ${x.n}` }, { label: 'Flow', n: 1, f: x => `${nf(x.flow, 0)} Nm³/h` },
          { label: 'Lowest purity', n: 1, f: x => `${nf(x.pur, 1)} %`, cls: x => (x.pur < N2_PURITY ? 'warn' : '') }, { label: 'kWh/Nm³', n: 1, f: x => nf(x.sp, 3) }, { label: 'Nm³/tyre', n: 1, f: x => nf(x.tyre, 2) }, { label: 'Energy a day', n: 1, f: x => <Bar v={x.mwh} max={20} text={`${nf(x.mwh, 1)} MWh`} /> }]} /></Card>
      {P.id === 'CHN' ? <Finding agent="Steam and Utilities Agent" lines={['N2-02 purity is 99.2 % against 99.5 %. The carbon molecular sieve beds are 6 years old.', 'The presses purge longer to keep oxygen out of the bladder: 7 % more nitrogen for each cure.']}
        facts={[['Extra nitrogen', `${nf(extra, 0)} Nm³/h`, 'warn'], ['Energy of the extra', `${lakh(extraLakh)} a year`], ['Oxygen in the bladder', 'shorter bladder life']]} actions={['Plan the sieve change of N2-02', 'Send to the utility head']} />
        : <Finding agent="Steam and Utilities Agent" lines={[`${P.name} nitrogen is in limit: purity ${nf(minPur, 1)} % at ${nf(kw / flow, 3)} kWh/Nm³.`, 'Oragadam N2-02 is the one generator below 99.5 %.']} facts={[['Flow', `${nf(flow, 0)} Nm³/h`], ['Generators running', `${run.length} of ${G.length}`]]} actions={['Open Oragadam']} />}
    </div>
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Flow', `${nf(cur.flow, 0)} Nm³/h`], ['Purity', cur.purity ? `${nf(cur.purity, 1)} %` : '—'], ['Sieve age', `${cur.age} years`]]} />}
  </Board>;
}

/* ================================================================ 4 · Compressed air ================================================================ */
function AirView({ c, P, A, pick }) {
  const ac = A.list, n = ac.length, cols = Math.min(3, n), bw = 112, flagged = ac.filter(m => m.sev);
  const uw = 280, ux = i => 40 + i * (uw + 30), rows = Math.ceil(n / cols), zh = 40 + rows * 110;
  return <Mimic c={c} w={1280} h={Math.max(560, zh + 330)} legend={false}>
    <Zone x={16} y={40} w={cols * (bw + 8) + 22} h={zh} label="Compressor house" />
    {ac.map((m, i) => { const x = 30 + (i % cols) * (bw + 8), y = 64 + Math.floor(i / cols) * 110, on = m.state === 'run'; return <g key={m.id} onClick={() => pick(m)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={bw} height={100} rx="6" style={{ fill: on ? 'var(--bg)' : m.state === 'trip' ? 'var(--bad-soft)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: m.sev || m.state === 'trip' ? 2.2 : 1.4 }} />
      <text x={x + 8} y={y + 17} style={T(11, 700)}>{m.id}</text><text x={x + bw - 8} y={y + 17} textAnchor="end" style={T(9, 400, MUT)}>{m.vsd ? `VSD ${m.rated}` : `${m.rated} kW`}</text>
      {on ? <><text x={x + 8} y={y + 40} style={T(14, 700, m.load > 95 ? 'var(--warn)' : 'var(--m-text)')}>{m.load} %<tspan style={T(9, 400, MUT)}> {m.vsd ? 'speed' : 'loaded'}</tspan></text><text x={x + 8} y={y + 57} style={T(9.5, 400, MUT)}>{m.kw} kW · {nf(m.cfm, 0)} cfm</text><text x={x + 8} y={y + 72} style={T(9.5, 400, MUT)}>{nf(m.sp, 3)} kW/cfm · {m.oil} °C</text>
        <rect x={x + 8} y={y + 84} width={bw - 16} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + 8} y={y + 84} width={((bw - 16) * m.load) / 100} height={5} rx="2.5" style={{ fill: m.load > 95 ? 'var(--warn)' : 'var(--brand)' }} /></>
        : <><text x={x + 8} y={y + 46} style={T(10.5, 600, m.state === 'trip' ? 'var(--bad)' : MUT)}>{STATES[m.state]}</text>{m.state === 'trip' && <text x={x + 8} y={y + 62} style={T(9.5, 600, 'var(--bad)')}>discharge {m.oil} °C</text>}</>}</g>; })}
    {(() => { const zx = cols * (bw + 8) + 38, hy = 40 + zh / 2; return <g>
      <Pipe kind="air" pts={[[zx, hy], [zx + 46, hy]]} arrow /><Tank x={zx + 46} y={hy - 66} w={56} h={124} label="Wet receiver" /><Pipe kind="air" pts={[[zx + 102, hy], [zx + 140, hy]]} />
      <HX x={zx + 140} y={hy - 17} w={96} /><text x={zx + 188} y={hy - 26} textAnchor="middle" style={T(10, 600, MUT)}>Refrigerant dryer</text><text x={zx + 188} y={hy + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>dew point 3 °C</text>
      <Pipe kind="air" pts={[[zx + 236, hy], [zx + 272, hy]]} /><rect x={zx + 272} y={hy - 20} width={26} height={40} rx="4" className="m-body" /><rect x={zx + 272} y={hy - 20} width={26} height={40} rx="4" className="m-edge" /><text x={zx + 285} y={hy + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>filter</text>
      <Pipe kind="air" pts={[[zx + 298, hy], [zx + 336, hy]]} /><Tank x={zx + 336} y={hy - 66} w={56} h={124} label="Dry receiver" />
      <Pipe kind="air" pts={[[zx + 392, hy], [1210, hy], [1210, zh + 70]]} arrow />
      <VB x={zx + 410} y={hy - 58} w={126} label="HEADER" value={nf(A.bar, 1)} unit={`bar · set ${nf(A.set, 1)}`} tone={A.bar < A.set - 0.3 ? 'warn' : null} /><VB x={zx + 410} y={hy + 16} w={126} label="FLOW" value={nf(A.cfm, 0)} unit="cfm" />
      <VB x={zx + 544} y={hy - 58} w={118} label="POWER" value={nf(A.kw, 0)} unit="kW" /><VB x={zx + 544} y={hy + 16} w={118} label="LEAK LOAD" value={nf(A.leakKw, 0)} unit="kW" tone={A.leakPct > 18 ? 'warn' : null} />
    </g>; })()}
    <Pipe kind="air" d={`M40 ${zh + 70} H1240 V${zh + 300} H40 Z`} speed={0.9} />
    <text x={52} y={zh + 62} style={T(10, 700)}>RING MAIN · {nf(A.bar - 0.2, 1)} bar</text>
    {AIR_USERS.map(([title, sub, f, need], i) => { const x = ux(i), at = A.bar - [0.5, 0.35, 0.4, 0.3][i], low = at < need; return <g key={title}><Pipe kind="air" pts={[[x + uw / 2, zh + 70], [x + uw / 2, zh + 120]]} arrow w={4} />
      <User x={x} y={zh + 120} w={uw} h={130} title={title} sub={sub} tone={low ? 'warn' : null} rows={[['Flow', `${nf(A.cfm * f, 0)} cfm`], ['Pressure at the point of use', `${nf(at, 2)} bar`, low ? 'warn' : ''], ['Pressure needed', `${nf(need, 1)} bar`], ['Leak load', `${nf(A.leakKw * f, 0)} kW`]]} /></g>; })}
    {flagged.length > 0 && <Note x={640} y={zh + 322} anchor="middle" n={200} tone={flagged.some(m => m.sev === 'bad') ? 'bad' : 'warn'} text={flagged.map(m => `${m.id}: ${m.note}`).join('   ')} />}
  </Mimic>;
}
function seqBlocks(m) { const r = rng('seq-' + m.plant + m.id), out = []; let t = 0;
  if (m.state === 'stby' || m.state === 'stop' || m.state === 'pm') return [{ s: 7, e: 8.2, k: 'load' }, { s: 18.5, e: 19.6, k: 'load' }];
  if (m.state === 'trip') return [{ s: 0, e: 23, k: 'load' }];
  while (t < 24) { const l = m.vsd ? 24 : 0.6 + r() * 2.2, u = 0.2 + r() * (m.load > 95 ? 0.15 : 0.9); out.push({ s: t, e: Math.min(24, t + l), k: m.vsd ? 'trim' : 'load' }); t += l; if (t < 24) { out.push({ s: t, e: Math.min(24, t + u), k: 'unload' }); t += u; } }
  return out; }
function CompressedAir({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const A = useMemo(() => airSummary(P.id), [P]); const [cur, setCur] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'net', label: 'Network' }, { id: 'seq', label: 'Sequencing' }, { id: 'leak', label: 'Leaks' }, { id: 'sp', label: 'Specific power' }], 'Select a compressor for its state and values');
  const all = useMemo(() => PLANTS.map(Q => ({ Q, A: airSummary(Q.id) })), []);
  const run = A.list.filter(m => m.state === 'run'), unloadKw = run.reduce((s, m) => s + m.rated * 0.25 * (m.unload / 100), 0), trip = A.list.find(m => m.state === 'trip');
  const stop = useMemo(() => { const r = rng('stop-' + P.id); return Array.from({ length: 24 }, (_, h) => ({ name: String(h).padStart(2, '0'), wk: Math.round(A.kw * (0.93 + r() * 0.1)), st: h >= 6 && h < 10 ? Math.round(A.leakKw * (0.92 + r() * 0.16)) : null })); }, [P, A]);
  return <Board meta="Load and unload relay, pressure, flow and energy meter on each compressor"><Css />
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Header pressure', value: nf(A.bar, 1), unit: 'bar', sub: `set ${nf(A.set, 1)} bar`, d: A.bar < A.set - 0.3 ? 'Low' : null, up: false, good: A.bar < A.set - 0.3 ? false : null },
      { label: 'Air flow', value: nf(A.cfm, 0), unit: 'cfm', sub: `${run.length} of ${A.list.length} compressors run` },
      { label: 'Compressor power', value: nf(A.kw, 0), unit: 'kW', sub: `${nf(A.sp, 3)} kW/cfm · target 0.200` }, { label: 'Leak load', value: nf(A.leakKw, 0), unit: 'kW', sub: `${A.leakPct} % of air power`, d: A.leakPct > 18 ? 'High' : null, up: true, good: A.leakPct > 18 ? false : null },
      { label: 'Leak cost', value: nf(A.lakh, 1), unit: '₹ lakh/yr', sub: `at ₹${nf(P.rate, 1)} for each kWh` },
      trip ? { label: 'Tripped', value: trip.id, sub: `${trip.oil} °C`, d: 'No reserve', up: true, good: false } : { label: 'Unload power', value: nf(unloadKw, 0), unit: 'kW', sub: 'running with no air made' }]} />
    {tab === 'net' && <Card title={`Air network · ${P.name}`} sub={`${A.list.length} screw compressors · receivers, dryer and ring main · users: building, curing, tools and bead · select a compressor`}><AirView c={c} P={P} A={A} pick={setCur} /></Card>}
    {tab === 'seq' && <>
      <Card title="Load and unload · last 24 hours" sub="blue: loaded · light blue: VSD trim · amber: unloaded, power with no air · grey: off" actions={<Leg items={[['Loaded', p.main], ['VSD trim', p.soft], ['Unloaded', p.warn]]} />}>
        <div className="ppx-g2">{A.list.map(m => <React.Fragment key={m.id}><b style={{ fontWeight: 600 }}>{m.id}</b>
          <div className="tr" style={{ height: 20 }}>{seqBlocks(m).map((b, i) => <i key={i} style={{ left: `${(b.s / 24) * 100}%`, width: `calc(${((b.e - b.s) / 24) * 100}% - 1px)`, background: b.k === 'load' ? (m.state === 'trip' ? 'var(--bad)' : p.main) : b.k === 'trim' ? p.soft : p.warn, opacity: b.k === 'unload' ? 0.55 : 1, borderRadius: 2 }} title={`${m.id} · ${b.k} · ${nf(b.s, 1)} h to ${nf(b.e, 1)} h`} />)}</div></React.Fragment>)}
          <span /><div className="ax"><span>24 h ago</span><span>18 h</span><span>12 h</span><span>6 h</span><span>Now</span></div></div></Card>
      <div style={g2}>
        <Card title="Recommended sequence" sub="the Steam and Utilities Agent · base load on fixed speed, trim on the VSD">
          <Grid rows={A.list.map(m => ({ ...m, role: m.state === 'trip' ? 'Out · clean the oil cooler, then reset' : m.vsd ? 'Trim · VSD follows the demand' : m.state === 'run' ? 'Base load · 100 % loaded' : P.id === 'PNE' ? 'Start now · AC-03 has no reserve' : 'Standby · starts at 6.4 bar' }))}
            cols={[{ label: 'Compressor', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'Now', f: stTag }, { label: 'Proposed role', f: m => m.role, wrap: 1, cls: m => (m.state === 'trip' || (P.id === 'PNE' && m.state === 'stby') ? 'warn' : '') }, { label: 'Unload now', n: 1, f: m => (m.unload ? `${m.unload} %` : '—'), cls: m => (m.unload > 18 ? 'warn' : '') }]} /></Card>
        {P.id === 'CHN' ? <Finding agent="Steam and Utilities Agent" lines={['Lower the Oragadam air header from 7.2 to 6.7 bar. The highest user is the building machine drum at 6.0 bar.', 'The worst drop from the header to a drum is 0.5 bar, so the drums keep 6.2 bar.']}
          facts={[['Header set', '7.2 → 6.7 bar'], ['Air power', '−3.5 %'], ['Value', '₹30 lakh a year'], ['Confidence', '78 %']]} actions={['Send the set point for approval', 'Set the master controller']} />
          : P.id === 'PNE' ? <Finding agent="Steam and Utilities Agent" lines={['AC-02 tripped on discharge temperature 109 °C. AC-03 carries the load at 96 % with no reserve.', 'The header fell to 6.4 bar. The building machine drums get 5.9 bar against 6.0 bar.']}
            facts={[['Header', '6.4 bar against 7.0', 'bad'], ['AC-03 load', '96 %', 'warn'], ['Cause', 'Oil cooler fouled']]} actions={['Start AC-04 now', 'Raise work order to clean the AC-02 oil cooler']} />
            : <Finding agent="Steam and Utilities Agent" lines={[`Two fixed-speed compressors unload together for ${nf(run.filter(m => !m.vsd).reduce((s, m) => s + m.unload, 0) / Math.max(run.filter(m => !m.vsd).length, 1), 0)} % of the time.`, 'One base load and the VSD as trim makes the same air with less power.']}
              facts={[['Power saved', `${nf(unloadKw * 0.7, 0)} kW`], ['Value', lakh((unloadKw * 0.7 * 24 * DAYS_Y * P.rate) / 1e5) + ' a year']]} actions={['Send the sequence for approval']} />}
      </div></>}
    {tab === 'leak' && <>
      <div style={g2}>
        <Card title="Air power in a normal hour and in the weekly stop" sub={`${P.name} · in the weekly stop (06:00 to 10:00, Tuesday) no machine uses air, so the load is the leak`} actions={<Leg items={[['Normal day', p.base], ['Weekly stop', p.main]]} />}>
          <Chart data={stop} series={[{ key: 'wk', name: 'Normal day', type: 'bar', color: p.base }, { key: 'st', name: 'Weekly stop', type: 'bar' }]} unit="kW" dec={0} height={260} barSize={10} /></Card>
        <Card title="Leak load by plant" sub="kW from the weekly stops of 4 weeks">
          <Rows data={[...all].sort((a, b) => b.A.leakKw - a.A.leakKw).map(x => ({ name: x.Q.name, v: x.A.leakKw }))} unit="kW" dec={0} height={260} yWidth={100} colorFn={d => (d.name === P.name ? 'var(--warn)' : undefined)} /></Card>
      </div>
      <Card title="Leaks · cost by plant" sub="kW, share of air power and ₹ lakh a year">
        <Grid rows={[...all].sort((a, b) => b.A.lakh - a.A.lakh)} on={x => x.Q.id === P.id} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.Q.name}</b> }, { label: 'Compressors', n: 1, f: x => x.Q.ac }, { label: 'Air power', n: 1, f: x => `${nf(x.A.kw, 0)} kW` }, { label: 'Leak load', n: 1, f: x => `${x.A.leakKw} kW` },
          { label: 'Share', n: 1, f: x => `${x.A.leakPct} %`, cls: x => (x.A.leakPct > 18 ? 'warn' : '') }, { label: 'Cost a year', n: 1, f: x => <Bar v={x.A.lakh} max={Math.max(...all.map(y => y.A.lakh))} text={lakh(x.A.lakh)} /> }]}
          total={['Group', GROUP.ac, `${nf(all.reduce((s, x) => s + x.A.kw, 0), 0)} kW`, `${nf(all.reduce((s, x) => s + x.A.leakKw, 0), 0)} kW`, '', lakh(all.reduce((s, x) => s + x.A.lakh, 0))]} /></Card></>}
    {tab === 'sp' && <div style={g2}>
      <Card title={`Specific power by compressor · ${P.name}`} sub="kW for each cfm · target 0.200">
        <Rows data={run.map(m => ({ name: m.id, v: m.sp }))} unit="kW/cfm" dec={3} height={260} yWidth={70} refs={[{ x: 0.2, label: 'Target' }]} colorFn={d => (d.v > 0.22 ? 'var(--warn)' : undefined)} /></Card>
      <Card title="Specific power by plant" sub="kW/cfm of the air system · target 0.200">
        <Rows data={[...all].sort((a, b) => b.A.sp - a.A.sp).map(x => ({ name: x.Q.name, v: r1(x.A.sp, 3) }))} unit="kW/cfm" dec={3} height={260} yWidth={100} refs={[{ x: 0.2, label: 'Target' }]} /></Card>
    </div>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Air made', `${nf(cur.cfm, 0)} cfm`], ['Specific power', cur.sp ? `${nf(cur.sp, 3)} kW/cfm` : '—'], ['Discharge temperature', `${cur.oil} °C`], ['Run hours', nf(cur.hours, 0)]]} />}
  </Board>;
}

/* ================================================================ 5 · Chillers, cooling towers and process water ================================================================ */
function CoolView({ c, P, ch, ct, pick }) {
  const run = ch.filter(m => m.state === 'run'), tr = run.reduce((s, m) => s + (m.tr * m.load) / 100, 0), sup = run.length ? run.reduce((s, m) => s + m.sup, 0) / run.length : CHW_SET, ret = run.length ? run.reduce((s, m) => s + m.ret, 0) / run.length : CHW_SET + 4.6;
  const flow = (tr * 3.024) / Math.max(ret - sup, 1), bad = ch.find(m => m.note), warm = sup > CHW_SET + 1.5, pumps = ch.length + 1;
  const users = [['Mixer jackets and rotors', `${P.mixer} Banbury mixers`, 0.38], ['Batch-off cooling', `${P.mixer} batch-off lines · sheet at 40 °C`, 0.27], ['Extruder temperature units', `${P.extruder} extruders · screw and die`, 0.2], ['Calender rolls', `${P.calender} calenders · roll temperature`, 0.15]];
  const uw = 280, ux = i => 40 + i * (uw + 30), cw = 120, cx0 = 520;
  return <Mimic c={c} w={1280} h={610} legend={false}>
    <Zone x={16} y={40} w={250} h={236} label="Cooling towers" />
    {ct.map((m, i) => { const per = Math.min(4, ct.length), x = 46 + (i % per) * (190 / Math.max(per - 1, 1)); return <g key={m.id} onClick={() => pick(m)} style={{ cursor: 'pointer' }}><Fan x={x} y={102} r={20} on={m.state === 'run'} /><text x={x} y={140} textAnchor="middle" style={T(10, 650, m.approach > 5 ? 'var(--warn)' : 'var(--m-text)')}>{m.id}</text>
      <text x={x} y={154} textAnchor="middle" style={T(9, 400, MUT)}>{m.state === 'run' ? `${nf(m.approach, 1)} °C` : STATES[m.state]}</text></g>; })}
    <VB x={30} y={196} w={108} label="COLD WATER" value={nf(ct.find(m => m.cold)?.cold ?? 30)} unit="°C" /><VB x={146} y={196} w={108} label="WET BULB" value={nf(ct[0].wb)} unit="°C" />
    <Zone x={282} y={40} w={210} h={236} label="Condenser pumps" />
    {Array.from({ length: pumps }, (_, i) => <g key={i}><Pump x={318 + (i % 3) * 62} y={110 + Math.floor(i / 3) * 70} r={15} on={i < run.length + 1} /><text x={318 + (i % 3) * 62} y={142 + Math.floor(i / 3) * 70} textAnchor="middle" style={T(9.5, 400, MUT)}>CWP-{i + 1}</text></g>)}
    <Zone x={508} y={40} w={150 + ch.length * (cw + 8)} h={236} label="Chillers" />
    {ch.map((m, i) => { const x = cx0 + i * (cw + 8), on = m.state === 'run'; return <g key={m.id} onClick={() => pick(m)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={64} width={cw} height={196} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: m.sev ? 2.2 : 1.4 }} />
      <text x={x + 10} y={84} style={T(11, 700)}>{m.id}</text><text x={x + cw - 10} y={84} textAnchor="end" style={T(9, 400, MUT)}>{m.tr} TR</text>
      {on ? <><text x={x + 10} y={112} style={T(16, 700, m.sup > CHW_SET + 1.5 ? 'var(--warn)' : 'var(--m-text)')}>{nf(m.sup)} °C</text><text x={x + 10} y={128} style={T(9.5, 400, MUT)}>supply · set {nf(CHW_SET)} °C</text>
        <text x={x + 10} y={156} style={T(10, 400, MUT)}>COP</text><text x={x + cw - 10} y={156} textAnchor="end" style={T(11, 650, m.cop < 4.7 ? 'var(--warn)' : 'var(--m-text)')}>{nf(m.cop, 2)}</text>
        <text x={x + 10} y={175} style={T(10, 400, MUT)}>kW/TR</text><text x={x + cw - 10} y={175} textAnchor="end" style={T(11, 650)}>{nf(m.kwtr, 2)}</text>
        <text x={x + 10} y={194} style={T(10, 400, MUT)}>power</text><text x={x + cw - 10} y={194} textAnchor="end" style={T(11, 650)}>{m.kw} kW</text>
        <rect x={x + 10} y={236} width={cw - 20} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + 10} y={236} width={((cw - 20) * m.load) / 100} height={5} rx="2.5" style={{ fill: m.load > 95 ? 'var(--warn)' : 'var(--brand)' }} /><text x={x + 10} y={228} style={T(9.5, 400, MUT)}>load {m.load} %</text></>
        : <><text x={x + 10} y={112} style={T(10.5, 600, m.note ? 'var(--warn)' : MUT)}>{STATES[m.state]}</text>{m.note && <><text x={x + 10} y={128} style={T(9.5, 600, 'var(--warn)')}>since 11:20</text><text x={x + 10} y={142} style={T(9.5, 400, 'var(--warn)')}>low refrigerant</text><text x={x + 10} y={155} style={T(9.5, 400, 'var(--warn)')}>pressure</text></>}</>}</g>; })}
    {(() => { const zx = 508 + 150 + ch.length * (cw + 8) - 132; return <g><Tank x={zx} y={96} w={70} h={130} level={0.72} label="CHW tank" /><VB x={zx - 4} y={232} w={78} label="FLOW" value={nf(flow, 0)} unit="m³/h" /></g>; })()}
    <Pipe kind="cw" pts={[[266, 150], [282, 150]]} /><Pipe kind="cw" pts={[[492, 150], [508, 150]]} arrow /><Pipe kind="cw" pts={[[580, 40], [580, 22], [140, 22], [140, 40]]} dashed speed={0.7} />
    <text x={360} y={16} textAnchor="middle" style={T(9.5, 400, MUT)}>condenser water back to the towers</text>
    <Pipe kind="chw" pts={[[1240, 276], [1240, 320], [40, 320]]} speed={1.2} />
    <Pipe kind="water" pts={[[40, 576], [1250, 576], [1250, 300], [1180, 300], [1180, 276]]} speed={0.8} arrow />
    <text x={50} y={312} style={T(10, 700, warm ? 'var(--warn)' : 'var(--m-text)')}>CHILLED WATER SUPPLY · {nf(sup)} °C{warm ? ` · ${nf(sup - CHW_SET, 1)} °C over set` : ''}</text><text x={50} y={568} style={T(10, 700)}>RETURN · {nf(ret)} °C</text>
    {users.map(([title, sub, f], i) => { const x = ux(i), hot = warm && i < 2; return <g key={title}><Pipe kind="chw" pts={[[x + 60, 320], [x + 60, 372]]} arrow /><Pipe kind="water" pts={[[x + uw - 60, 506], [x + uw - 60, 576]]} />
      <User x={x} y={372} w={uw} h={134} title={title} sub={sub} tone={hot ? 'warn' : null} rows={[['Flow', `${nf(flow * f, 0)} m³/h`], ['Water in', `${nf(sup + 0.3 + i * 0.1)} °C`, hot ? 'warn' : ''], ['Water out', `${nf(ret + (i === 1 ? 0.6 : 0))} °C`],
        ...(i === 0 && P.id === 'CHN' ? [['MX-01 dump temperature', '124 °C', 'warn']] : [])]} /></g>; })}
    {bad && <Note x={1168} y={296} anchor="end" n={200} text={`${bad.id}: ${bad.note}`} />}
  </Mimic>;
}
function Cooling({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const ch = useMemo(() => chillers(P.id), [P]), ct = useMemo(() => towers(P.id), [P]); const [cur, setCur] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'view', label: 'Process view' }, { id: 'ch', label: 'Chillers' }, { id: 'ct', label: 'Cooling towers' }, { id: 'mix', label: 'Mixer cooling' }], 'Select a chiller or a tower for its state and values');
  const run = ch.filter(m => m.state === 'run'), tr = run.reduce((s, m) => s + (m.tr * m.load) / 100, 0), kw = run.reduce((s, m) => s + m.kw, 0), fan = ct.reduce((s, m) => s + m.kw, 0), sup = run.reduce((s, m) => s + m.sup, 0) / Math.max(run.length, 1);
  const lowCop = run.find(m => m.cop < 4.7), copId = (lowCop || run[0]).id, cop = useMemo(() => copDays(P.id, copId), [P, copId]);
  const mix = useMemo(() => mixerCooling(), []);
  return <Board meta="Temperatures, flow and power on each chiller, tower and header"><Css />
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Cooling load', value: nf(tr, 0), unit: 'TR', sub: `${run.length} of ${ch.length} chillers run` },
      { label: 'Chilled water supply', value: nf(sup, 1), unit: '°C', sub: `set ${nf(CHW_SET, 1)} °C`, d: sup > CHW_SET + 1.5 ? `${nf(sup - CHW_SET, 1)} °C warm` : null, up: true, good: sup > CHW_SET + 1.5 ? false : null },
      { label: 'Chiller power', value: nf(kw, 0), unit: 'kW', sub: `${nf(kw / Math.max(tr, 1), 2)} kW/TR` },
      { label: 'COP', value: nf(run.reduce((s, m) => s + m.cop, 0) / Math.max(run.length, 1), 2), sub: 'design 5.1', good: lowCop ? false : null, d: lowCop ? 'Low at full load' : null, up: false },
      { label: 'Tower approach', value: nf(ct.filter(m => m.approach).reduce((s, m) => s + m.approach, 0) / Math.max(ct.filter(m => m.approach).length, 1)), unit: '°C', sub: 'to the wet bulb · design 4 °C' },
      { label: 'System power', value: nf((kw + fan + ch.length * 15) / Math.max(tr, 1), 2), unit: 'kW/TR', sub: 'chillers, pumps and towers' }]} />
    {tab === 'view' && <Card title={`Cooling water network · ${P.name}`} sub={`Cooling towers → condenser water → ${ch.length} chillers → chilled water to mixing, batch-off, extruders and calenders → return · select a chiller or a tower`}><CoolView c={c} P={P} ch={ch} ct={ct} pick={setCur} /></Card>}
    {tab === 'ch' && <>
      <div style={g2}>
        <Card title={`COP · 7 days · ${copId}`} sub="design 5.1 · clean the condenser tubes at 4.5" actions={<Leg items={[['COP', p.main]]} />}>
          <Chart data={cop} x="t" time series={[{ key: 'v', name: 'COP' }]} dec={2} refs={[{ y: 5.1, label: 'Design 5.1', color: p.base }, { y: 4.5, label: 'Clean at 4.5', color: 'var(--warn)' }]} yDomain={[4, 5.6]} height={250} /></Card>
        <Card title="Specific power by chiller" sub="kW/TR now · lower is better">
          <Rows data={run.map(m => ({ name: m.id, v: m.kwtr }))} unit="kW/TR" dec={2} height={250} yWidth={70} refs={[{ x: 0.69, label: 'Design 0.69' }]} colorFn={d => (d.v > 0.74 ? 'var(--warn)' : undefined)} /></Card>
      </div>
      <Card title="Chillers" sub="select a row">
        <Grid rows={ch} onPick={setCur} cols={[{ label: 'Chiller', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'Size', n: 1, f: m => `${m.tr} TR` }, { label: 'State', f: stTag }, { label: 'Load', n: 1, f: m => (m.load ? <Bar v={m.load} max={100} text={`${m.load} %`} color={m.load > 95 ? 'var(--warn)' : 'var(--brand)'} /> : '—') },
          { label: 'Supply', n: 1, f: m => (m.sup ? `${nf(m.sup)} °C` : '—'), cls: m => (m.sup > CHW_SET + 1.5 ? 'warn' : '') }, { label: 'Return', n: 1, f: m => (m.ret ? `${nf(m.ret)} °C` : '—') }, { label: 'COP', n: 1, f: m => (m.cop ? nf(m.cop, 2) : '—'), cls: m => (m.cop && m.cop < 4.7 ? 'warn' : '') },
          { label: 'Power', n: 1, f: m => (m.kw ? `${m.kw} kW` : '—') }, { label: 'Condenser approach', n: 1, f: m => (m.approach ? `${nf(m.approach)} °C` : '—') }, { label: 'Note', f: m => m.note || '—', cls: m => (m.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card></>}
    {tab === 'ct' && <>
      <div style={g2}>
        <Card title="Approach by tower" sub="°C from the cold water to the wet bulb · design 4 °C">
          <Rows data={ct.filter(m => m.approach).map(m => ({ name: m.id, v: m.approach }))} unit="°C" dec={1} height={250} yWidth={70} refs={[{ x: 4, label: 'Design' }]} colorFn={d => (d.v > 5 ? 'var(--warn)' : undefined)} /></Card>
        <Card title="Approach by plant" sub="average of the running towers · °C">
          <Rows data={PLANTS.map(q => { const t = towers(q.id).filter(m => m.approach); return { name: q.name, v: r1(t.reduce((s, m) => s + m.approach, 0) / t.length, 1) }; })} unit="°C" dec={1} height={250} yWidth={100} refs={[{ x: 4, label: 'Design' }]} /></Card>
      </div>
      <Card title="Cooling towers" sub="fan on VFD · select a row">
        <Grid rows={ct} onPick={setCur} cols={[{ label: 'Tower', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'State', f: stTag }, { label: 'Hot water', n: 1, f: m => (m.hot ? `${nf(m.hot)} °C` : '—') }, { label: 'Cold water', n: 1, f: m => (m.cold ? `${nf(m.cold)} °C` : '—') },
          { label: 'Range', n: 1, f: m => (m.hot ? `${nf(m.hot - m.cold)} °C` : '—') }, { label: 'Approach', n: 1, f: m => (m.approach ? `${nf(m.approach)} °C` : '—'), cls: m => (m.approach > 5 ? 'warn' : '') }, { label: 'Effectiveness', n: 1, f: m => (m.eff ? `${m.eff} %` : '—') },
          { label: 'Fan', n: 1, f: m => (m.fanHz ? `${m.fanHz} Hz · ${m.kw} kW` : 'Off') }, { label: 'Note', f: m => (m.approach > 5 ? 'Fill fouled · clean at the next stop' : '—'), cls: m => (m.approach > 5 ? 'warn' : 'mut') }]} /></Card></>}
    {tab === 'mix' && <>
      <div style={g2}>
        <Card title="Oragadam water temperatures today" sub={`°C · 06:00 to ${NOW_H}:00 · CH-02 stopped at 11:20`} actions={<Leg items={[['Batch-off water in', p.main, 1], ['Chilled water supply', p.base, 1]]} />}>
          <Chart data={mix} series={[{ key: 'boff', name: 'Batch-off water in' }, { key: 'sup', name: 'Chilled water supply', color: p.base }]} unit="°C" dec={0} tipDec={1} xRefs={[{ x: '11:20', label: 'CH-02 stops' }]} yDomain={[4, 20]} height={250} /></Card>
        <Card title="MX-01 final batch dump temperature" sub="°C of each batch today · limit 118 °C" actions={<Leg items={[['Dump temperature', p.main, 1]]} />}>
          <Chart data={mix} series={[{ key: 'dump', name: 'Dump temperature' }]} unit="°C" dec={0} xRefs={[{ x: '11:20', label: 'CH-02 stops' }]} refs={[{ y: 118, label: 'Limit 118 °C', color: 'var(--bad)' }]} yDomain={[108, 128]} height={250} /></Card>
      </div>
      <Finding agent="Compound Quality Agent" lines={['Batch-off and mixer jacket water is 4 °C warm because chiller CH-02 is off since 11:20. MX-01 runs hot: dump 124 °C against 118 °C.', 'CH-01 and CH-03 run at full load and cannot hold 7.5 °C. Mooney of the last 9 batches rose from 58 to 63 MU.']}
        facts={[['CH-02', 'Stopped · low refrigerant pressure', 'warn'], ['Batch-off water', '4 °C warm'], ['Batches on hold', '9 · rheometer check'], ['Dump set', '118 → 114 °C for 6 batches']]}
        actions={['Start CH-02 after a leak check', 'Move the batch-off water to CH-01', 'Send the dump set change for approval']} /></>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={cur.cop ? [['COP', nf(cur.cop, 2)], ['Supply', `${nf(cur.sup)} °C`], ['Load', `${cur.load} %`]] : cur.wb ? [['Wet bulb', `${nf(cur.wb)} °C`], ['Approach', cur.approach ? `${nf(cur.approach)} °C` : '—'], ['Fan', cur.fanHz ? `${cur.fanHz} Hz` : 'Off']] : []} />}
  </Board>;
}

export default { 'energy-overview': EnergyOverview, 'steam-boilers': SteamBoilers, nitrogen: Nitrogen, 'compressed-air': CompressedAir, cooling: Cooling };
