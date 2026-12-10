/* LGB group boards, part B: process energy and utilities.
   Heat treatment furnaces, process energy (forging, press shop, machining, rubber), motor current and spindle load,
   compressed air and the cooling water network. Process drawings use the SCADA kit; charts use the board kits. */
import React, { useMemo, useState } from 'react';
import { PLANTS, PLANT, GROUP, assets, furnaces, compressors, airSummary, chillers, towers, trend, days, rng, r1, stateCounts, STATES } from '../shared/analytics/lgb.js';
import { Board, usePlantOr, useTabs, Scope, AssetPop, KV, Stats, Grid, Bar, Chart, Rows, Dots, Leg, Finding, Card, Tag, useTones, nf, fmtDur } from './lgb-ui.jsx';
import { Mimic, Pipe, Tank, Fan, HX, Zone, Pump, Flame } from './kit.jsx';

/* ---------------------------------------------------------------- drawing helpers ---------------------------------------------------------------- */
const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const stroke = m => (m.sev === 'bad' || m.state === 'trip' ? 'var(--bad)' : m.sev === 'warn' ? 'var(--warn)' : m.state === 'run' ? 'var(--good)' : 'var(--m-eq-3)');
const VB = ({ x, y, w = 118, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={36} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 8} y={y + 13} style={T(9, 600, MUT)}>{label}</text><text x={x + 8} y={y + 29} style={{ ...T(13, 700, tone ? `var(--${tone})` : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{value}<tspan style={T(9.5, 400, MUT)}> {unit}</tspan></text></g>;
const User = ({ x, y, w = 250, h = 118, title, sub, rows, tone }) => <g><rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.8 : 1.1 }} />
  <text x={x + 12} y={y + 20} style={T(11.5, 700)}>{title}</text>{sub && <text x={x + 12} y={y + 35} style={T(9.5, 400, MUT)}>{sub}</text>}
  {rows.map(([l, v, t], i) => <g key={l}><text x={x + 12} y={y + (sub ? 56 : 44) + i * 19} style={T(10, 400, MUT)}>{l}</text><text x={x + w - 12} y={y + (sub ? 56 : 44) + i * 19} textAnchor="end" style={{ ...T(11, 650, t ? `var(--${t})` : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{v}</text></g>)}</g>;
const Box = ({ x, y, w, h, on = true, warn, children, onClick }) => <g onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
  <rect x={x} y={y} width={w} height={h} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: warn ? 'var(--warn)' : 'var(--m-eq-3)', strokeWidth: warn ? 2 : 1.3 }} />{children}</g>;
const stTag = m => <Tag c={m.state === 'trip' ? 'bad' : m.state === 'run' ? 'good' : m.state === 'idle' ? 'warn' : m.state === 'pm' ? 'info' : 'line'}>{STATES[m.state]}</Tag>;
const lakh = v => `₹${nf(v, 1)} lakh`;
const NOW = Date.now();
const hrs = n => Array.from({ length: n }, (_, i) => NOW - (n - 1 - i) * 3600e3);
const g2 = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 };

/* ================================================================ 1 · Heat treatment furnaces ================================================================ */
const wrapTxt = (t, n) => String(t).split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
function FurnaceView({ c, P, list, pick }) {
  const sq = list.find(f => f.kind.startsWith('Sealed')) || list[0], mb = list.find(f => f.kind.startsWith('Mesh')) || list[1] || list[0], tm = list.find(f => f.kind.startsWith('Tempering')) || list[2] || list[0];
  const endo = list.find(f => f.kind.startsWith('Endo')), doorOpen = sq.door > 3, idle = sq.state === 'idle';
  const r = rng('fv-' + P.id), dew = r1(-1 + r() * 2, 1), oil = Math.round(68 + r() * 6), wash = Math.round(62 + r() * 6);
  return <Mimic c={c} w={1280} h={520} legend={false}>
    {/* endo gas generator */}
    <Zone x={16} y={40} w={200} h={260} label="Endo gas generator" />
    <g onClick={() => endo && pick(endo)} style={{ cursor: endo ? 'pointer' : 'default' }}>
      <rect x={86} y={70} width={52} height={130} rx="8" className="m-body" /><rect x={86} y={70} width={52} height={130} rx="8" className="m-edge" />
      <text x={112} y={140} textAnchor="middle" style={T(9.5, 600, MUT)}>retort</text><Flame x={112} y={222} s={13} /></g>
    <VB x={28} y={240} w={86} label="DEW POINT" value={nf(dew)} unit="°C" /><VB x={120} y={240} w={86} label="CO" value={nf(20.1 + r() * 0.4)} unit="%" />
    <Pipe kind="gas" pts={[[216, 120], [250, 120]]} arrow w={4} />
    {/* sealed quench furnace */}
    <Zone x={232} y={40} w={564} h={260} label={`Sealed quench furnace · ${sq.id} · carburising`} />
    <g onClick={() => pick(sq)} style={{ cursor: 'pointer' }}>
      <rect x={252} y={88} width={68} height={112} rx="4" style={{ fill: 'var(--m-eq-2)', stroke: stroke(sq), strokeWidth: 1.6 }} />
      <text x={286} y={110} textAnchor="middle" style={T(9.5, 600, MUT)}>vestibule</text><text x={286} y={124} textAnchor="middle" style={T(9.5, 400, MUT)}>and quench</text>
      <rect x={doorOpen ? 236 : 246} y={doorOpen ? 70 : 92} width={6} height={104} rx="2" style={{ fill: doorOpen ? 'var(--warn)' : 'var(--m-eq-3)' }} />
      <text x={286} y={172} textAnchor="middle" style={T(10, 650, doorOpen ? 'var(--warn)' : 'var(--m-text)')}>door {doorOpen ? 'open' : 'closed'}</text>{doorOpen && <text x={286} y={187} textAnchor="middle" style={T(10, 650, 'var(--warn)')}>{sq.door} min</text>}
      <rect x={326} y={72} width={404} height={128} rx="6" style={{ fill: 'var(--bg)', stroke: stroke(sq), strokeWidth: 1.6 }} />
      {sq.zones.map((z, i) => <g key={i}><rect x={332 + i * 99} y={78} width={93} height={116} rx="4" style={{ fill: `color-mix(in srgb, #f59e0b ${idle ? 7 : 12}%, var(--bg))`, stroke: 'var(--m-eq-3)' }} />
        <text x={378 + i * 99} y={98} textAnchor="middle" style={T(9.5, 600, MUT)}>ZONE {i + 1}</text>
        <text x={378 + i * 99} y={128} textAnchor="middle" style={{ ...T(17, 700, Math.abs(z - sq.set) > 6 ? 'var(--warn)' : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{z} °C</text>
        <text x={378 + i * 99} y={146} textAnchor="middle" style={T(9.5, 400, MUT)}>set {sq.set} °C</text><Flame x={378 + i * 99} y={188} s={idle ? 12 : 10} /></g>)}
    </g>
    <Pipe kind="material" pts={[[286, 200], [286, 314]]} arrow w={4} flow={false} /><text x={294} y={262} style={T(9.5, 400, MUT)}>trays</text>
    <VB x={336} y={216} w={108} label="CARBON POTENTIAL" value={nf(sq.cp, 2)} unit="%C" tone={sq.cp < 0.78 ? 'warn' : null} />
    <VB x={450} y={216} w={108} label="LOAD" value={nf(sq.kgh, 0)} unit="kg/h" tone={idle ? 'warn' : null} />
    <VB x={564} y={216} w={108} label="ENERGY" value={nf(sq.kwhkg, 2)} unit="kWh/kg" tone={sq.kwhkg > sq.best * 1.1 ? 'warn' : null} />
    <VB x={678} y={216} w={108} label="GAS" value={nf(sq.gasM3h, 0)} unit="sm³/h" />
    {sq.note && <text x={336} y={272} style={T(10.5, 650, 'var(--warn)')}>{wrapTxt(sq.id + ': ' + sq.note, 72).map((t, i) => <tspan key={i} x={336} dy={i ? 13 : 0}>{t}</tspan>)}</text>}
    {/* mesh belt furnace */}
    <Zone x={812} y={40} w={452} h={260} label={`Mesh belt hardening furnace · ${mb.id}`} />
    <g onClick={() => pick(mb)} style={{ cursor: 'pointer' }}>
      <rect x={836} y={86} width={300} height={74} rx="6" style={{ fill: 'var(--bg)', stroke: stroke(mb), strokeWidth: 1.6 }} />
      {mb.zones.slice(0, 3).map((z, i) => <g key={i}><text x={886 + i * 100} y={110} textAnchor="middle" style={T(9.5, 600, MUT)}>ZONE {i + 1}</text>
        <text x={886 + i * 100} y={136} textAnchor="middle" style={{ ...T(15, 700), fontVariantNumeric: 'tabular-nums' }}>{z} °C</text>{i > 0 && <line x1={836 + i * 100} x2={836 + i * 100} y1={94} y2={152} stroke="var(--m-eq-3)" />}</g>)}
      <line x1={824} x2={1150} y1={170} y2={170} stroke="var(--m-eq-3)" strokeWidth="4" strokeDasharray="8 4" /><text x={836} y={186} style={T(9.5, 400, MUT)}>mesh belt · parts move left to right</text>
      <rect x={1160} y={96} width={84} height={64} rx="4" style={{ fill: 'url(#m-liquid)', opacity: 0.55 }} /><rect x={1160} y={96} width={84} height={64} rx="4" className="m-edge" fill="none" />
      <text x={1202} y={132} textAnchor="middle" style={T(10, 650)}>oil quench</text></g>
    <VB x={836} y={216} w={130} label="LOAD" value={nf(mb.kgh, 0)} unit="kg/h" /><VB x={976} y={216} w={130} label="ENERGY" value={nf(mb.kwhkg, 2)} unit="kWh/kg" tone={mb.kwhkg > mb.best * 1.1 ? 'warn' : null} />
    <VB x={1116} y={216} w={128} label="UNIFORMITY" value={`± ${nf(mb.uniform)}`} unit="°C" tone={mb.uniform > 8 ? 'warn' : null} />
    {mb.note && <text x={836} y={272} style={T(10.5, 650, 'var(--warn)')}>{wrapTxt(mb.id + ': ' + mb.note, 66).map((t, i) => <tspan key={i} x={836} dy={i ? 13 : 0}>{t}</tspan>)}</text>}
    {/* quench, washer, tempering */}
    <Zone x={232} y={320} w={250} h={184} label="Oil quench and cooler" />
    <rect x={252} y={346} width={150} height={84} rx="4" style={{ fill: '#b7791f', opacity: 0.18 }} /><rect x={252} y={346} width={150} height={84} rx="4" className="m-edge" fill="none" />
    <text x={327} y={392} textAnchor="middle" style={T(10, 650)}>quench oil · {nf(r1(8.4 + r() * 1.5))} kL</text>
    <Pump x={436} y={372} r={14} /><HX x={370} y={448} w={96} h={30} /><text x={418} y={492} textAnchor="middle" style={T(9.5, 400, MUT)}>oil cooler</text>
    <VB x={252} y={444} w={108} label="OIL" value={oil} unit="°C" />
    <Pipe kind="material" pts={[[482, 392], [520, 392]]} arrow w={4} flow={false} />
    <Zone x={520} y={320} w={210} h={184} label="Washer" />
    <rect x={540} y={346} width={170} height={84} rx="4" className="m-body" /><rect x={540} y={346} width={170} height={84} rx="4" className="m-edge" />
    {[0, 1, 2, 3, 4, 5].map(i => <g key={i}><circle cx={560 + i * 26} cy={362} r="3" style={{ fill: 'var(--m-water, #60a5fa)' }} /><line x1={560 + i * 26} x2={560 + i * 26} y1={366} y2={412} stroke="#60a5fa" strokeDasharray="2 4" opacity=".7" /></g>)}
    <VB x={540} y={444} w={108} label="WATER" value={wash} unit="°C" />
    <Pipe kind="material" pts={[[730, 392], [766, 392]]} arrow w={4} flow={false} />
    <Zone x={766} y={320} w={230} h={184} label={`Tempering furnace · ${tm.id}`} />
    <g onClick={() => pick(tm)} style={{ cursor: 'pointer' }}><rect x={786} y={346} width={190} height={84} rx="6" style={{ fill: 'var(--bg)', stroke: stroke(tm), strokeWidth: 1.6 }} />
      <text x={881} y={382} textAnchor="middle" style={{ ...T(17, 700), fontVariantNumeric: 'tabular-nums' }}>{tm.zones[1]} °C</text><text x={881} y={402} textAnchor="middle" style={T(9.5, 400, MUT)}>set {tm.set} °C · {STATES[tm.state].toLowerCase()}</text></g>
    <VB x={786} y={444} w={92} label="LOAD" value={nf(tm.kgh, 0)} unit="kg/h" /><VB x={884} y={444} w={92} label="ENERGY" value={nf(tm.kwhkg, 2)} unit="kWh/kg" />
    <Pipe kind="material" pts={[[996, 392], [1012, 392]]} arrow w={4} flow={false} />
    <User x={1012} y={320} w={252} h={184} title="Line now" sub={`${P.name} · ${list.length} furnaces`} rows={[['Running', `${list.filter(f => f.state === 'run').length} of ${list.length}`],
      ['Load', `${nf(list.reduce((s, f) => s + f.kgh, 0), 0)} kg/h`], ['Furnace power', `${nf(list.reduce((s, f) => s + f.kw, 0), 0)} kW`], ['Gas', `${nf(list.reduce((s, f) => s + f.gasM3h, 0), 0)} sm³/h`], ['Idle furnaces', list.filter(f => f.state === 'idle').length, list.some(f => f.state === 'idle') ? 'warn' : '']]} />
  </Mimic>;
}

function HtFurnace({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('ANR'); const list = useMemo(() => furnaces(P.id), [P]); const [cur, setCur] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'view', label: 'Process view' }, { id: 'kwh', label: 'Energy per kg' }, { id: 'q', label: 'Quality link' }, { id: 'loss', label: 'Losses' }], 'Select a furnace for its state and values');
  const live = list.filter(f => f.kgh > 0), kg = live.reduce((s, f) => s + f.kgh, 0), ekg = kg ? live.reduce((s, f) => s + f.kwhkg * f.kgh, 0) / kg : 0, best = kg ? live.reduce((s, f) => s + f.best * f.kgh, 0) / kg : 0;
  const idleKwh = list.filter(f => f.state === 'idle').reduce((s, f) => s + f.kw, 0) * 0.62, doorMin = list.reduce((s, f) => s + f.door, 0);
  /* losses of each plant (a year, ₹ lakh) */
  const loss = useMemo(() => PLANTS.map(Q => { const r = rng('fl-' + Q.id), idle = r1(Q.fur * (2.4 + r() * 3.2) + (Q.id === 'ANR' ? 6 : 0) + (Q.id === 'MYS' ? 4 : 0), 1), door = Math.round(Q.fur * (6 + r() * 9)), uni = r1(4 + r() * 4, 1);
    return { id: Q.id, name: Q.name, idle, door, uni, lakh: r1(idle * 365 * 20 * 7.9 / 1e5 * 4.2, 1) }; }), []);
  const cpRun = useMemo(() => { const r = rng('cp-' + P.id); return Array.from({ length: 48 }, (_, i) => { const cp = r1(0.74 + r() * 0.12, 2), cd = r1(0.36 + (cp - 0.7) * 2.2 + (r() - 0.5) * 0.06, 2); return { name: `B${2400 + i}`, cp, cd }; }); }, [P]);
  const hrc = useMemo(() => { const r = rng('hrc-' + P.id); return Array.from({ length: 30 }, (_, i) => ({ name: `B${2418 + i}`, v: r1(58.2 + (r() - 0.5) * 2.4 - (i > 22 ? 1.1 : 0), 1), e: r1(0.52 + r() * 0.04 + (i > 22 ? 0.07 : 0), 2) })); }, [P]);
  const tr = useMemo(() => { const v = trend('ht-kwh-' + P.id, r1(ekg || 0.5, 3), 30, { drift: -0.05, vol: 0.03, dec: 3 }); return days(NOW, 30).map((t, i) => ({ t, v: v[i], b: r1(best || 0.47, 3) })); }, [P, ekg, best]);
  return <Board meta="Zone temperatures, gas, door and load from the furnace PLC · energy from the meters">
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Furnaces running', value: `${list.filter(f => f.state === 'run').length} / ${list.length}`, sub: `${list.filter(f => f.state === 'idle').length} idle`, good: list.some(f => f.state === 'idle') ? false : null, d: list.some(f => f.state === 'idle') ? 'Idle burn' : null, up: true },
      { label: 'Load now', value: nf(kg, 0), unit: 'kg/h', sub: `${P.tpd} t a day plant output` }, { label: 'Energy per kg', value: nf(ekg, 3), unit: 'kWh/kg', sub: `best ${nf(best, 3)}`, d: ekg > best * 1.05 ? `${nf(((ekg - best) / best) * 100, 0)} % over best` : null, up: true, good: ekg > best * 1.05 ? false : null },
      { label: 'Idle burn now', value: nf(idleKwh, 0), unit: 'kWh/h', sub: 'furnaces hot with no load' }, { label: 'Door open', value: doorMin, unit: 'min', sub: 'last hour, all furnaces' },
      { label: 'Carbon potential', value: nf(list[0].cp, 2), unit: '%C', sub: `${list[0].id} · band 0.78 to 0.85 %C` }]} />
    {tab === 'view' && <Card title={`Carburising and hardening line · ${P.name}`} sub="Endo gas, sealed quench furnace, oil quench, washer, tempering and the mesh belt furnace · select a furnace">
      <FurnaceView c={c} P={P} list={list} pick={setCur} /></Card>}
    {tab === 'kwh' && <>
      <div style={g2}>
        <Card title="Energy per kg by furnace" sub="kWh/kg now against the best batch of 90 days" actions={<Leg items={[['Now', p.main], ['Best batch', p.base]]} />}>
          <Rows data={list.map(f => ({ name: `${f.id} · ${f.kind.split(' ·')[0].replace(' furnace', '')}`, v: f.kwhkg, b: f.best }))} series={[{ key: 'v', name: 'Now' }, { key: 'b', name: 'Best batch', color: p.base }]} unit="kWh/kg" dec={2} yWidth={220} height={260} /></Card>
        <Card title="Energy per kg · 30 days" sub={`${P.name} heat treatment, weighted by load`} actions={<Leg items={[['kWh/kg', p.main], ['Best', p.base, 1]]} />}>
          <Chart data={tr} x="t" time series={[{ key: 'v', name: 'kWh/kg' }, { key: 'b', name: 'Best', color: p.base, dash: '4 3', width: 1.5 }]} unit="kWh/kg" dec={2} height={260} /></Card>
      </div>
      <Card title="Furnaces" sub="state, load, energy and uniformity · select a row">
        <Grid rows={list} onPick={setCur} cols={[{ label: 'Furnace', f: f => <b style={{ fontWeight: 600 }}>{f.id}</b> }, { label: 'Type', f: f => f.kind }, { label: 'State', f: stTag }, { label: 'Load', n: 1, f: f => `${nf(f.kgh, 0)} kg/h` },
          { label: 'kWh/kg', n: 1, f: f => <Bar v={f.kwhkg} max={0.8} text={nf(f.kwhkg, 3)} color={f.kwhkg > f.best * 1.1 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Best', n: 1, f: f => nf(f.best, 3) }, { label: 'Gas', n: 1, f: f => `${f.gasM3h} sm³/h` },
          { label: 'Uniformity', n: 1, f: f => `± ${nf(f.uniform)} °C`, cls: f => (f.uniform > 8 ? 'warn' : '') }, { label: 'Note', f: f => f.note || '—', cls: f => (f.note ? 'warn' : 'mut'), wrap: 1 }]} />
      </Card></>}
    {tab === 'q' && <>
      <div style={g2}>
        <Card title="Carbon potential against case depth" sub="each dot is one batch of chain pins · spec 500 to 800 µm (0.50 to 0.80 mm)">
          <Dots groups={[{ name: 'In spec', data: cpRun.filter(b => b.cd >= 0.5).map(b => ({ ...b, um: Math.round(b.cd * 1000) })), color: p.main }, { name: 'Under 0.50 mm', data: cpRun.filter(b => b.cd < 0.5).map(b => ({ ...b, um: Math.round(b.cd * 1000) })), color: 'var(--bad)' }]} x="cp" y="um" xName="Carbon potential" yName="Case depth" xUnit="%C" yUnit="µm" xDomain={[0.72, 0.88]} refs={[{ x: 0.78, label: '0.78 %C' }]} height={260} /></Card>
        <Card title="Surface hardness by batch" sub="HRC of the last batches · band 55 to 62 HRC">
          <Chart data={hrc} series={[{ key: 'v', name: 'HRC' }]} refs={[{ y: 55, label: '55 HRC', color: 'var(--bad)' }, { y: 62, label: '62 HRC', color: 'var(--bad)' }]} yDomain={[50, 65]} height={260} /></Card>
      </div>
      <Finding agent="Furnace Energy Agent" lines={['Batches with carbon potential under 0.78 %C gave case depth under 0.50 mm. Half of them were run again: 9 % more energy for the same parts.', 'Carbon potential drops at the start of the C shift, when the endo gas flow is cut with the furnace door open.']}
        facts={[['Batches under spec', `${cpRun.filter(b => b.cd < 0.5).length} of ${cpRun.length}`, 'warn'], ['Energy to run again', '₹6.8 lakh a year'], ['Link', 'r = 0.86 · carbon potential to case depth']]}
        actions={['Hold endo gas flow when the door opens', 'Calibrate the oxygen probe', 'Send to quality head']} /></>}
    {tab === 'loss' && <>
      <div style={g2}>
        <Card title="Furnace losses by plant" sub="idle burn and door losses · ₹ lakh a year">
          <Rows data={[...loss].sort((a, b) => b.lakh - a.lakh).map(l => ({ name: l.name, v: l.lakh }))} unit="₹ lakh" dec={1} height={300} yWidth={110} colorFn={d => (d.v > 70 ? 'var(--warn)' : undefined)} /></Card>
        <Card title="Idle burn by hour of the day" sub={`${P.name} · kWh in the last 30 days · peaks at the shift change`}>
          <Chart data={Array.from({ length: 24 }, (_, h) => { const r = rng('ib-' + P.id + h)(); return { name: String(h).padStart(2, '0'), v: Math.round(60 + r * 70 + ([6, 14, 22].includes(h) ? 420 : [7, 15, 23].includes(h) ? 160 : 0)) }; })}
            series={[{ key: 'v', name: 'Idle burn', type: 'bar' }]} unit="kWh" dec={0} height={300} colorFn={d => (Number(d.v) > 300 ? 'var(--warn)' : undefined)} /></Card>
      </div>
      <Card title="Loss detail by plant" sub="the last 30 days">
        <Grid rows={[...loss].sort((a, b) => b.lakh - a.lakh)} cols={[{ label: 'Plant', f: l => <b style={{ fontWeight: 600 }}>{l.name}</b> }, { label: 'Furnaces', n: 1, f: l => PLANT[l.id].fur }, { label: 'Idle burn', n: 1, f: l => `${nf(l.idle, 1)} MWh/day` },
          { label: 'Door open', n: 1, f: l => `${l.door} min/day` }, { label: 'Uniformity', n: 1, f: l => `± ${nf(l.uni)} °C`, cls: l => (l.uni > 7 ? 'warn' : '') }, { label: 'Loss a year', n: 1, f: l => <Bar v={l.lakh} max={Math.max(...loss.map(x => x.lakh))} text={lakh(l.lakh)} /> }]}
          total={['Group', GROUP.fur, `${nf(loss.reduce((s, l) => s + l.idle, 0), 1)} MWh/day`, `${loss.reduce((s, l) => s + l.door, 0)} min/day`, '', lakh(loss.reduce((s, l) => s + l.lakh, 0))]} /></Card></>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={cur.kind ? [['Type', cur.kind], ['Energy per kg', `${nf(cur.kwhkg, 3)} kWh/kg`], ['Carbon potential', cur.cp ? `${nf(cur.cp, 2)} %C` : '—']] : []} />}
  </Board>;
}

/* ================================================================ 2 · Process energy ================================================================ */
function Forging({ setCur }) {
  const p = useTones(); const P = PLANT.FRG;
  const list = useMemo(() => assets('FRG').filter(a => a.type === 'ih').map(a => { const r = rng('bh-' + a.id), over = a.sev === 'warn', on = a.state === 'run';
    return { ...a, exit: on ? (over ? 1248 : Math.round(1172 + r() * 16)) : null, kwhkg: on ? r1(0.42 * (1 + r() * 0.05 + (over ? 0.06 : 0)), 3) : null, bph: on ? Math.round(320 + r() * 260) : 0 }; }), []);
  const on = list.filter(a => a.state === 'run'), idleKw = list.filter(a => a.state === 'idle').reduce((s, a) => s + a.kw, 0);
  const pyro = useMemo(() => { const r = rng('pyro'); return hrs(12).map((t, i) => ({ t, a: Math.round(1182 + (r() - 0.5) * 8), b: Math.round(1180 + (i > 6 ? 62 : 12 + i * 4) + (r() - 0.5) * 8) })); }, []);
  return <>
    <Stats items={[{ label: 'Billet heaters running', value: `${on.length} / ${list.length}`, sub: P.name }, { label: 'Energy per kg', value: nf(on.reduce((s, a) => s + a.kwhkg, 0) / on.length, 3), unit: 'kWh/kg', sub: 'best 0.420 kWh/kg' },
      { label: 'Billets', value: nf(on.reduce((s, a) => s + a.bph, 0), 0), unit: 'per h', sub: 'all forging cells' }, { label: 'Over-heat energy', value: '6', unit: '%', sub: 'IH-03 · 1,248 °C', d: 'Over set', up: true, good: false }, { label: 'Idle heaters on', value: nf(idleKw, 0), unit: 'kW', sub: 'coil on, no billet' }]} />
    <div style={g2}>
      <Card title="IH-03 billet exit temperature · 12 hours" sub="the control pyrometer against the check pyrometer · set 1,180 °C" actions={<Leg items={[['Check pyrometer', p.main], ['Control pyrometer', p.base]]} />}>
        <Chart data={pyro} x="t" time hours series={[{ key: 'b', name: 'Check pyrometer' }, { key: 'a', name: 'Control pyrometer', color: p.base }]} unit="°C" dec={0} refs={[{ y: 1220, label: 'Upper limit 1,220 °C', color: 'var(--bad)' }]} height={250} /></Card>
      <Card title="Energy per kg by heater" sub="kWh/kg of the last hour · best 0.420">
        <Rows data={on.map(a => ({ name: a.id, v: a.kwhkg }))} unit="kWh/kg" dec={3} height={250} yWidth={70} refs={[{ x: 0.42, label: 'Best' }]} colorFn={d => (d.v > 0.44 ? 'var(--warn)' : undefined)} /></Card>
    </div>
    <Card title="Induction billet heaters · LGB Forge" sub="select a row">
      <Grid rows={list} onPick={setCur} cols={[{ label: 'Heater', f: a => <b style={{ fontWeight: 600 }}>{a.id}</b> }, { label: 'State', f: stTag }, { label: 'In state', n: 1, f: a => fmtDur(a.since) }, { label: 'Rated', n: 1, f: a => `${a.rated} kW` },
        { label: 'Power', n: 1, f: a => `${a.kw} kW` }, { label: 'Exit temp', n: 1, f: a => (a.exit ? `${nf(a.exit, 0)} °C` : '—'), cls: a => (a.exit > 1220 ? 'warn' : '') }, { label: 'kWh/kg', n: 1, f: a => (a.kwhkg ? nf(a.kwhkg, 3) : '—') }, { label: 'Billets/h', n: 1, f: a => a.bph || '—' }, { label: 'Note', f: a => a.note || '—', cls: a => (a.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card>
  </>;
}
function PressShop({ setCur }) {
  const p = useTones();
  const list = useMemo(() => assets('PGL').filter(a => a.type === 'press').map(a => { const r = rng('fb-' + a.id), on = a.state === 'run';
    return { ...a, ton: [250, 400, 630, 800][Math.floor(r() * 4)], spm: on ? Math.round(28 + r() * 22) : 0, wh: on ? Math.round(96 + r() * 48) : null, pack: Math.round(a.rated * 0.32), packOn: a.state === 'idle' ? Math.round(18 + r() * 50) : 0 }; }), []);
  const idle = list.filter(a => a.state === 'idle'), on = list.filter(a => a.state === 'run');
  const lossKw = idle.reduce((s, a) => s + a.pack, 0);
  return <>
    <Stats items={[{ label: 'Presses running', value: `${on.length} / ${list.length}`, sub: 'Pongalur fine blanking' }, { label: 'Energy per stroke', value: nf(on.reduce((s, a) => s + a.wh, 0) / on.length, 0), unit: 'Wh', sub: 'average of running presses' },
      { label: 'Idle with pack on', value: idle.length, unit: 'presses', sub: 'hydraulic pack runs, no stroke', good: idle.length ? false : null, d: idle.length ? 'Waste' : null, up: true }, { label: 'Idle pack load', value: nf(lossKw, 0), unit: 'kW', sub: `₹${nf((lossKw * 6000 * 7.9) / 1e5, 1)} lakh a year` },
      { label: 'Energy per kg', value: nf(PLANT.PGL.sec, 2), unit: 'kWh/kg', sub: `best ${nf(PLANT.PGL.best, 2)}` }]} />
    <div style={g2}>
      <Card title="Energy per stroke by press" sub="Wh for each stroke · running presses">
        <Rows data={[...on].sort((a, b) => b.wh - a.wh).slice(0, 12).map(a => ({ name: `${a.id} · ${a.ton} T`, v: a.wh }))} unit="Wh" dec={0} height={290} yWidth={100} colorFn={d => (d.v > 135 ? 'var(--warn)' : undefined)} /></Card>
      <Card title="Hydraulic pack on with no stroke" sub="minutes each hour, all presses · last 24 hours">
        <Chart data={hrs(24).map((t, i) => ({ t, v: Math.round(40 + rng('pk' + i)() * 90 + ([6, 14, 22].includes((i + 15) % 24) ? 160 : 0)) }))} x="t" time hours series={[{ key: 'v', name: 'Pack on, no stroke', type: 'bar' }]} unit="min" dec={0} height={290} /></Card>
    </div>
    <Card title="Idle presses now" sub="the pack can stop after 10 minutes with no stroke">
      <Grid rows={idle.length ? idle : on.slice(0, 3)} onPick={setCur} cols={[{ label: 'Press', f: a => <b style={{ fontWeight: 600 }}>{a.id}</b> }, { label: 'Size', n: 1, f: a => `${a.ton} T` }, { label: 'State', f: stTag }, { label: 'Pack on, no stroke', n: 1, f: a => (a.packOn ? `${a.packOn} min` : '—'), cls: a => (a.packOn > 30 ? 'warn' : '') },
        { label: 'Pack load', n: 1, f: a => `${a.pack} kW` }, { label: 'Note', f: a => a.note || 'Auto pack stop after 10 min is off', cls: () => 'mut', wrap: 1 }]} /></Card>
  </>;
}
function Machining({ setCur }) {
  const p = useTones();
  const list = useMemo(() => assets('VVG').filter(a => a.type === 'cnc').map(a => { const r = rng('mc-' + a.id); return { ...a, kwhpc: r1(0.38 + r() * 0.26, 2), coolant: r1(2.2 + r() * 2, 1) }; }), []);
  const idle = list.filter(a => a.state === 'idle'), on = list.filter(a => a.state === 'run');
  const split = [['Cutting', 52], ['Air cut and positioning', 17], ['Idle with spindle on', 13], ['Coolant pumps', 11], ['Chip conveyor and lights', 7]];
  return <>
    <Stats items={[{ label: 'Machines cutting', value: `${on.length} / ${list.length}`, sub: 'CNC and hobbing' }, { label: 'Energy per part', value: nf(on.reduce((s, a) => s + a.kwhpc, 0) / on.length, 2), unit: 'kWh/pc', sub: 'from spindle load and power' },
      { label: 'Idle with spindle on', value: idle.length, unit: 'machines', sub: `${nf(idle.reduce((s, a) => s + a.kw, 0), 0)} kW now`, good: idle.length > 2 ? false : null, d: idle.length > 2 ? 'Waste' : null, up: true },
      { label: 'Coolant pumps', value: nf(list.reduce((s, a) => s + a.coolant, 0), 0), unit: 'kW', sub: 'run also when the machine stops' }, { label: 'Not cutting', value: '30', unit: '%', sub: 'of machining energy' }]} />
    <div style={g2}>
      <Card title="Where machining energy goes" sub="Vallam Vadagal · share of kWh in the last 30 days">
        <Rows data={split.map(([name, v]) => ({ name, v }))} unit="%" dec={0} height={240} yWidth={170} colorFn={d => (d.name === 'Cutting' ? undefined : p.base)} /></Card>
      <Card title="Energy per part by machine" sub="kWh for each sprocket · the 12 highest">
        <Rows data={[...on].sort((a, b) => b.kwhpc - a.kwhpc).slice(0, 12).map(a => ({ name: a.id, v: a.kwhpc }))} unit="kWh/pc" dec={2} height={240} yWidth={70} colorFn={d => (d.v > 0.58 ? 'var(--warn)' : undefined)} /></Card>
    </div>
    <Card title="Idle machines now" sub="spindle or coolant on, no cut · select a row">
      <Grid rows={idle} onPick={setCur} cols={[{ label: 'Machine', f: a => <b style={{ fontWeight: 600 }}>{a.id}</b> }, { label: 'State', f: stTag }, { label: 'Idle for', n: 1, f: a => fmtDur(a.since), cls: a => (a.since > 30 ? 'warn' : '') }, { label: 'Power now', n: 1, f: a => `${a.kw} kW` }, { label: 'Coolant pump', n: 1, f: a => `${nf(a.coolant)} kW` }, { label: 'Action', f: () => 'Auto stop of coolant after 5 min', cls: () => 'mut' }]} /></Card>
  </>;
}
function Rubber() {
  const p = useTones();
  const presses = useMemo(() => Array.from({ length: 16 }, (_, i) => { const r = rng('rp' + i), st = i === 5 ? 'idle' : r() < 0.82 ? 'run' : 'stop'; return { id: `CP-${String(i + 1).padStart(2, '0')}`, state: st, kwh: st === 'run' ? r1(2.6 + r() * 1.1, 2) : null, steam: st === 'run' ? Math.round(14 + r() * 8) : 0, temp: st === 'stop' ? '—' : `${Math.round(168 + r() * 6)} °C` }; }), []);
  const eff = useMemo(() => { const v = trend('boil', 78.4, 30, { drift: -2, vol: 0.01 }); return days(NOW, 30).map((t, i) => ({ t, v: v[i] })); }, []);
  const cond = [['Curing presses', 58], ['Mixer jackets', 41], ['Tyre and belt moulds', 63], ['Dryers', 36]];
  return <>
    <Stats items={[{ label: 'Curing presses running', value: `${presses.filter(x => x.state === 'run').length} / 16`, sub: 'rubber products unit, Coimbatore' }, { label: 'Energy per cure cycle', value: '3.1', unit: 'kWh', sub: 'press heaters and hydraulics' },
      { label: 'Boiler efficiency', value: nf(eff[eff.length - 1].v), unit: '%', sub: 'design 84 %', good: false, d: '−5.6 points', up: false }, { label: 'Condensate return', value: '54', unit: '%', sub: 'target 80 %', good: false, d: 'Low', up: false },
      { label: 'Mixer energy', value: '0.41', unit: 'kWh/kg', sub: 'internal mixer, last batch' }]} />
    <div style={g2}>
      <Card title="Boiler efficiency · 30 days" sub="thermic fluid heater · from fuel and heat output" actions={<Leg items={[['Efficiency', p.main], ['Design', 'var(--muted)', 1]]} />}>
        <Chart data={eff} x="t" time series={[{ key: 'v', name: 'Efficiency' }]} unit="%" dec={1} refs={[{ y: 84, label: 'Design 84 %' }]} yDomain={[70, 88]} height={240} /></Card>
      <Card title="Condensate return by area" sub="% of the steam that comes back · target 80 %">
        <Rows data={cond.map(([name, v]) => ({ name, v }))} unit="%" dec={0} height={240} yWidth={150} refs={[{ x: 80, label: 'Target' }]} colorFn={d => (d.v < 50 ? 'var(--warn)' : undefined)} /></Card>
    </div>
    <Card title="Curing presses" sub="energy and steam for each cure cycle">
      <Grid rows={presses} cols={[{ label: 'Press', f: a => <b style={{ fontWeight: 600 }}>{a.id}</b> }, { label: 'State', f: a => <Tag c={a.state === 'run' ? 'good' : a.state === 'idle' ? 'warn' : 'line'}>{STATES[a.state]}</Tag> }, { label: 'Platen', n: 1, f: a => a.temp },
        { label: 'kWh/cycle', n: 1, f: a => (a.kwh ? nf(a.kwh, 2) : '—'), cls: a => (a.kwh > 3.5 ? 'warn' : '') }, { label: 'Steam', n: 1, f: a => (a.steam ? `${a.steam} kg/cycle` : '—') }]} max={8} /></Card>
    <Finding agent="Utilities Agent" lines={['Condensate return is 54 % against 80 %. Six steam traps on the mixer jackets fail open (trap monitor).', 'Fix the traps and return the condensate to the hot well: about 7 % less fuel on the heater.']}
      facts={[['Traps failed open', '6 of 48', 'warn'], ['Fuel saving', '₹9.6 lakh a year'], ['Payback', '4 months']]} actions={['Raise work order for 6 traps', 'Send to the utility head']} />
  </>;
}
function ProcessEnergy() {
  const [cur, setCur] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'forge', label: 'Forging' }, { id: 'press', label: 'Press shop' }, { id: 'mach', label: 'Machining' }, { id: 'rubber', label: 'Rubber' }], 'LGB Forge · Pongalur · Vallam Vadagal · rubber products unit, Coimbatore');
  return <Board noBar meta="">
    {tabs}
    {tab === 'forge' && <Forging setCur={setCur} />}{tab === 'press' && <PressShop setCur={setCur} />}{tab === 'mach' && <Machining setCur={setCur} />}{tab === 'rubber' && <Rubber />}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} />}
  </Board>;
}

/* ================================================================ 3 · Motor current and spindle load ================================================================ */
function MotorSpindle() {
  const p = useTones(); const [P, , fb] = usePlantOr('VVG', q => q.cnc > 0);
  const list = useMemo(() => assets(P.id).filter(a => a.type === 'cnc').map(a => { const r = rng('sp-' + P.id + a.id), on = a.state === 'run';
    return { ...a, sl: on ? Math.round(48 + r() * 34) : a.state === 'idle' ? Math.round(4 + r() * 6) : 0, amp: on ? r1(24 + r() * 20, 1) : a.state === 'idle' ? r1(6 + r() * 3, 1) : 0, kwhpc: r1(0.36 + r() * 0.28, 2), cut: Math.round(56 + r() * 24), wear: Math.round(20 + r() * 75) }; }), [P]);
  const [sel, setSel] = useState(null); const m = list.find(a => a.id === sel) || list.find(a => a.state === 'run') || list[0];
  const series = useMemo(() => { const r = rng('ss-' + P.id + m.id); return Array.from({ length: 96 }, (_, i) => { const t = NOW - (95 - i) * 300e3, ph = (i % 12); const idle = i > 70 && i < 78, air = ph === 0 || ph === 11;
    const sl = idle ? 6 + r() * 3 : air ? 22 + r() * 8 : (m.sl || 60) * (0.9 + r() * 0.2) + (i > 60 ? 6 : 0); return { t, sl: Math.round(sl), amp: r1(sl * 0.52 + 3 + r(), 1) }; }); }, [P, m]);
  const on = list.filter(a => a.state === 'run'), idle = list.filter(a => a.state === 'idle');
  return <Board only={q => q.cnc > 0} count={q => q.cnc} meta="Spindle load and motor current from the CNC · power from the machine meter">
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Machines cutting', value: `${on.length} / ${list.length}`, sub: 'CNC and hobbing' }, { label: 'Spindle load', value: nf(on.reduce((s, a) => s + a.sl, 0) / Math.max(on.length, 1), 0), unit: '%', sub: 'average while cutting' },
      { label: 'Motor current', value: nf(on.reduce((s, a) => s + a.amp, 0), 0), unit: 'A', sub: 'all spindle motors' }, { label: 'Energy per part', value: nf(list.reduce((s, a) => s + a.kwhpc, 0) / list.length, 2), unit: 'kWh/pc', sub: 'from the machine meters' },
      { label: 'Idle with spindle on', value: idle.length, unit: 'machines', sub: `${nf(idle.reduce((s, a) => s + a.kw, 0), 0)} kW wasted now`, good: idle.length ? false : null, d: idle.length ? 'Waste' : null, up: true },
      { label: 'Tools over 85 % life', value: list.filter(a => a.wear > 85).length, sub: 'hobs and inserts to change' }]} />
    <div style={g2}>
      <Card title={`${m.id} · spindle load · 8 hours`} sub="each 5 minutes · bands: idle under 15 %, air cut 15 to 35 %, cutting above 35 %" actions={<Leg items={[['Spindle load', p.main]]} />}>
        <Chart data={series} x="t" time hours series={[{ key: 'sl', name: 'Spindle load' }]} unit="%" dec={0} yDomain={[0, 100]} bands={[{ y1: 0, y2: 15, color: 'var(--warn)', opacity: 0.08 }, { y1: 15, y2: 35, opacity: 0.06 }]} refs={[{ y: 90, label: 'Overload 90 %', color: 'var(--bad)' }]} height={250} /></Card>
      <Card title={`${m.id} · spindle motor current`} sub="A · it follows the load; a slow rise at the same load means a worn tool" actions={<Leg items={[['Current', p.main]]} />}>
        <Chart data={series} x="t" time hours series={[{ key: 'amp', name: 'Current' }]} unit="A" dec={1} height={250} /></Card>
    </div>
    <div style={g2}>
      <Card title="Tool wear against spindle load" sub="each dot is one machine · worn tools need more load">
        <Dots groups={[{ name: 'Machines', data: on.map(a => ({ name: a.id, wear: a.wear, sl: a.sl })), color: p.main }]} x="wear" y="sl" xName="Tool life used" yName="Spindle load" xUnit="%" yUnit="%" xDomain={[0, 100]} refs={[{ x: 85, label: 'Change tool' }]} height={250} /></Card>
      <Card title="Energy per part by machine" sub="kWh for each part · the 12 highest">
        <Rows data={[...list].sort((a, b) => b.kwhpc - a.kwhpc).slice(0, 12).map(a => ({ name: a.id, v: a.kwhpc }))} unit="kWh/pc" dec={2} height={250} yWidth={70} colorFn={d => (d.v > 0.58 ? 'var(--warn)' : undefined)} /></Card>
    </div>
    <Card title="Machines" sub="select a row to see its spindle load and current above">
      <Grid rows={list} onPick={a => setSel(a.id)} on={a => a.id === m.id} max={40} cols={[{ label: 'Machine', f: a => <b style={{ fontWeight: 600 }}>{a.id}</b> }, { label: 'State', f: stTag }, { label: 'In state', n: 1, f: a => fmtDur(a.since) },
        { label: 'Spindle load', n: 1, f: a => <Bar v={a.sl} max={100} text={`${a.sl} %`} color={a.sl > 85 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Current', n: 1, f: a => `${nf(a.amp, 1)} A` }, { label: 'Cut time', n: 1, f: a => `${a.cut} %` },
        { label: 'kWh/part', n: 1, f: a => nf(a.kwhpc, 2) }, { label: 'Tool life', n: 1, f: a => `${a.wear} %`, cls: a => (a.wear > 85 ? 'warn' : '') }, { label: 'Note', f: a => a.note || '—', cls: a => (a.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card>
  </Board>;
}

/* ================================================================ 4 · Compressed air ================================================================ */
function AirView({ c, P, A, pick }) {
  const ac = A.list, n = ac.length, cols = Math.min(4, n), bw = 104, flagged = ac.filter(m => m.sev);
  const users = [P.asm && ['Chain assembly bays', `${P.asm} lines · riveting, feeders and blow-off`, 0.42], P.press && ['Press shop', `${P.press} presses · clutch, brake and feeds`, 0.2], P.fur && ['Heat treatment', 'washers, doors and burner valves', 0.16], ['Machining and tools', 'chucks, air guns and gauges', 0.14], P.cnc > 20 && ['Sprocket lines', 'loaders and part blow-off', 0.12]].filter(Boolean).slice(0, 4);
  const ws = users.reduce((s, u) => s + u[2], 0), uw = 262, gap = (1180 - users.length * uw) / Math.max(users.length - 1, 1), ux = i => 50 + i * (uw + gap);
  const rows = Math.ceil(n / cols), zh = 40 + rows * 110;
  return <Mimic c={c} w={1280} h={Math.max(560, zh + 330)} legend={false}>
    <Zone x={16} y={40} w={cols * (bw + 8) + 22} h={zh} label="Compressor house" />
    {ac.map((m, i) => { const x = 30 + (i % cols) * (bw + 8), y = 64 + Math.floor(i / cols) * 110, on = m.state === 'run'; return <g key={m.id} onClick={() => pick(m)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={bw} height={100} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: m.sev ? 2.2 : 1.4 }} />
      <text x={x + 8} y={y + 17} style={T(11, 700)}>{m.id}</text><text x={x + bw - 8} y={y + 17} textAnchor="end" style={T(9, 400, MUT)}>{m.vsd ? 'VSD' : `${m.rated} kW`}</text>
      {on ? <><text x={x + 8} y={y + 40} style={T(14, 700, m.sev ? 'var(--warn)' : 'var(--m-text)')}>{m.load} %<tspan style={T(9, 400, MUT)}> loaded</tspan></text><text x={x + 8} y={y + 57} style={T(9.5, 400, MUT)}>{m.kw} kW · {nf(m.cfm, 0)} cfm</text><text x={x + 8} y={y + 72} style={T(9.5, 400, MUT)}>{nf(m.sp, 3)} kW/cfm</text>
        <rect x={x + 8} y={y + 84} width={bw - 16} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + 8} y={y + 84} width={((bw - 16) * m.load) / 100} height={5} rx="2.5" style={{ fill: m.sev ? 'var(--warn)' : 'var(--brand)' }} /></>
        : <text x={x + 8} y={y + 46} style={T(10.5, 500, m.state === 'trip' ? 'var(--bad)' : MUT)}>{STATES[m.state]}</text>}</g>; })}
    {(() => { const zx = cols * (bw + 8) + 38, hy = 40 + zh / 2; return <g>
      <Pipe kind="air" pts={[[zx, hy], [zx + 50, hy]]} arrow /><Tank x={zx + 50} y={hy - 66} w={56} h={124} label="Wet receiver" /><Pipe kind="air" pts={[[zx + 106, hy], [zx + 150, hy]]} />
      <HX x={zx + 150} y={hy - 17} w={96} /><text x={zx + 198} y={hy - 26} textAnchor="middle" style={T(10, 600, MUT)}>Refrigerant dryer</text><text x={zx + 198} y={hy + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>dew point 3 °C</text>
      <Pipe kind="air" pts={[[zx + 246, hy], [zx + 286, hy]]} /><rect x={zx + 286} y={hy - 20} width={26} height={40} rx="4" className="m-body" /><rect x={zx + 286} y={hy - 20} width={26} height={40} rx="4" className="m-edge" /><text x={zx + 299} y={hy + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>filter</text>
      <Pipe kind="air" pts={[[zx + 312, hy], [zx + 356, hy]]} /><Tank x={zx + 356} y={hy - 66} w={56} h={124} label="Dry receiver" />
      <Pipe kind="air" pts={[[zx + 412, hy], [1210, hy], [1210, zh + 70]]} arrow />
      <VB x={zx + 430} y={hy - 58} w={118} label="HEADER" value={nf(A.bar, 2)} unit="bar" /><VB x={zx + 430} y={hy + 16} w={118} label="FLOW" value={nf(A.cfm, 0)} unit="cfm" />
      <VB x={zx + 556} y={hy - 58} w={118} label="POWER" value={nf(A.kw, 0)} unit="kW" /><VB x={zx + 556} y={hy + 16} w={118} label="LEAK LOAD" value={nf(A.leakKw, 0)} unit="kW" tone={A.leakPct > 20 ? 'warn' : null} />
    </g>; })()}
    <Pipe kind="air" d={`M40 ${zh + 70} H1240 V${zh + 300} H40 Z`} speed={0.9} />
    <text x={52} y={zh + 62} style={T(10, 700)}>RING MAIN · {nf(A.bar - 0.3, 1)} bar</text>
    {users.map(([title, sub, f], i) => { const x = ux(i), leak = P.id === 'ANR' && i === 0; return <g key={title}><Pipe kind="air" pts={[[x + uw / 2, zh + 70], [x + uw / 2, zh + 120]]} arrow w={4} />
      <User x={x} y={zh + 120} w={uw} h={130} title={title} sub={sub} tone={leak ? 'warn' : null} rows={[['Flow', `${nf((A.cfm * f) / ws, 0)} cfm`], ['Pressure at the point of use', `${nf(A.bar - 0.45 - i * 0.04, 2)} bar`], ['Leak load', `${nf(A.leakKw * (leak ? 0.5 : (f / ws) * 0.5), 0)} kW`, leak ? 'warn' : ''], ['State', leak ? 'Lines 3 and 4 stopped · air on' : 'Running', leak ? 'warn' : '']]} /></g>; })}
    {flagged.length > 0 && <text x={640} y={zh + 322} textAnchor="middle" style={T(10.5, 650, flagged.some(m => m.sev === 'bad') ? 'var(--bad)' : 'var(--warn)')}>{flagged.map(m => `${m.id}: ${m.note}`).join('   ')}</text>}
  </Mimic>;
}
function seqBlocks(m) { const r = rng('seq-' + m.plant + m.id), out = []; let t = 0;
  if (m.state === 'stby' || m.state === 'stop') return [{ s: 7, e: 8.2, k: 'load' }, { s: 18.5, e: 19.6, k: 'load' }];
  if (m.state === 'trip') return [{ s: 0, e: 19, k: 'load' }];
  while (t < 24) { const l = m.vsd ? 24 : 0.6 + r() * 2.2, u = 0.2 + r() * (m.sev ? 0.3 : 1.1); out.push({ s: t, e: Math.min(24, t + l), k: m.vsd ? 'trim' : 'load' }); t += l; if (t < 24) { out.push({ s: t, e: Math.min(24, t + u), k: 'unload' }); t += u; } }
  return out; }
function Compressors({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('ANR'); const A = useMemo(() => airSummary(P.id), [P]); const [cur, setCur] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'net', label: 'Network' }, { id: 'seq', label: 'Sequencing' }, { id: 'leak', label: 'Leaks' }, { id: 'sp', label: 'Specific power' }], 'Select a compressor for its state and values');
  const all = useMemo(() => PLANTS.map(Q => ({ Q, A: airSummary(Q.id) })), []);
  const run = A.list.filter(m => m.state === 'run'), unloadKw = run.reduce((s, m) => s + m.rated * 0.25 * (m.unload / 100), 0);
  const sun = useMemo(() => { const r = rng('sun-' + P.id); return Array.from({ length: 24 }, (_, h) => ({ name: String(h).padStart(2, '0'), wk: Math.round(A.kw * (h >= 6 && h < 22 ? 0.95 + r() * 0.1 : 0.62 + r() * 0.08)), sun: Math.round(A.leakKw * (0.92 + r() * 0.16)) })); }, [P, A]);
  return <Board meta="Load and unload relay, pressure, flow and energy meter on each compressor">
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Header pressure', value: nf(A.bar, 2), unit: 'bar', sub: 'set 7.1 bar · need 6.6 bar' }, { label: 'Air flow', value: nf(A.cfm, 0), unit: 'cfm', sub: `${run.length} of ${A.list.length} compressors run` },
      { label: 'Compressor power', value: nf(A.kw, 0), unit: 'kW', sub: `${nf(A.sp, 3)} kW/cfm · target 0.190` }, { label: 'Leak load', value: nf(A.leakKw, 0), unit: 'kW', sub: `${A.leakPct} % of air power`, d: A.leakPct > 20 ? 'High' : null, up: true, good: A.leakPct > 20 ? false : null },
      { label: 'Leak cost', value: nf(A.lakh, 1), unit: '₹ lakh/yr', sub: `at ₹${nf(P.rate, 1)} per kWh` }, { label: 'Unload power', value: nf(unloadKw, 0), unit: 'kW', sub: 'running with no air made' }]} />
    {tab === 'net' && <Card title={`Air delivery network · ${P.name}`} sub={`${A.list.length} screw compressors · receivers, dryer and ring main · select a compressor`}><AirView c={c} P={P} A={A} pick={setCur} /></Card>}
    {tab === 'seq' && <>
      <Card title="Load and unload · last 24 hours" sub="blue: loaded · light: unloaded, power with no air · grey: off" actions={<Leg items={[['Loaded', p.main], ['VSD trim', p.soft], ['Unloaded', p.warn]]} />}>
        <div className="ppx-g2">{A.list.map(m => <React.Fragment key={m.id}><b style={{ fontWeight: 600 }}>{m.id}</b>
          <div className="tr" style={{ height: 20 }}>{seqBlocks(m).map((b, i) => <i key={i} style={{ left: `${(b.s / 24) * 100}%`, width: `calc(${((b.e - b.s) / 24) * 100}% - 1px)`, background: b.k === 'load' ? p.main : b.k === 'trim' ? p.soft : p.warn, opacity: b.k === 'unload' ? 0.55 : 1, borderRadius: 2 }} title={`${m.id} · ${b.k} · ${nf(b.s, 1)} h to ${nf(b.e, 1)} h`} />)}</div></React.Fragment>)}
          <span /><div className="ax"><span>24 h ago</span><span>18 h</span><span>12 h</span><span>6 h</span><span>Now</span></div></div></Card>
      <div style={g2}>
        <Card title="Recommended sequence" sub="the Utilities Agent · base load on fixed speed, trim on the VSD">
          <Grid rows={A.list.map((m, i) => ({ ...m, role: m.vsd ? 'Trim · VSD follows the demand' : m.state === 'trip' ? 'Out · repair' : i < 3 ? 'Base load · 100 % loaded' : 'Standby · starts at 6.5 bar' }))} cols={[{ label: 'Compressor', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'Now', f: stTag }, { label: 'Proposed role', f: m => m.role, wrap: 1 }, { label: 'Unload now', n: 1, f: m => (m.unload ? `${m.unload} %` : '—'), cls: m => (m.unload > 25 ? 'warn' : '') }]} /></Card>
        <Finding agent="Utilities Agent" lines={[`Two fixed-speed compressors unload together for ${nf(run.reduce((s, m) => s + m.unload, 0) / Math.max(run.length, 1), 0)} % of the time. One base load and the VSD as trim makes the same air with less power.`, 'Lower the header from 7.1 to 6.6 bar at the same time: the far end stays above 6.0 bar.']}
          facts={[['Power saved', `${nf(unloadKw * 0.7 + A.kw * 0.035, 0)} kW`], ['Value', `₹${nf(((unloadKw * 0.7 + A.kw * 0.035) * 7200 * P.rate) / 1e5, 1)} lakh a year`], ['Pressure', '7.1 → 6.6 bar']]} actions={['Send the sequence for approval', 'Set the master controller']} />
      </div></>}
    {tab === 'leak' && <>
      <div style={g2}>
        <Card title="Air power on a working day and on Sunday" sub={`${P.name} · on Sunday there is no production, so the load is the leak`} actions={<Leg items={[['Working day', p.base], ['Sunday', p.main]]} />}>
          <Chart data={sun} series={[{ key: 'wk', name: 'Working day', color: p.base }, { key: 'sun', name: 'Sunday' }]} unit="kW" dec={0} height={260} /></Card>
        <Card title="Leak load by plant" sub="kW from the no-production windows of 4 weeks">
          <Rows data={[...all].sort((a, b) => b.A.leakKw - a.A.leakKw).map(x => ({ name: x.Q.name, v: x.A.leakKw }))} unit="kW" dec={0} height={260} yWidth={110} colorFn={d => (d.name === P.name ? 'var(--warn)' : undefined)} /></Card>
      </div>
      <Card title="Leaks · cost by plant" sub="kW, share of air power and ₹ lakh a year">
        <Grid rows={[...all].sort((a, b) => b.A.lakh - a.A.lakh)} onPick={x => setCur(null)} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.Q.name}</b> }, { label: 'Compressors', n: 1, f: x => x.Q.ac }, { label: 'Air power', n: 1, f: x => `${nf(x.A.kw, 0)} kW` }, { label: 'Leak load', n: 1, f: x => `${x.A.leakKw} kW` },
          { label: 'Share', n: 1, f: x => `${x.A.leakPct} %`, cls: x => (x.A.leakPct > 20 ? 'warn' : '') }, { label: 'Cost a year', n: 1, f: x => <Bar v={x.A.lakh} max={Math.max(...all.map(y => y.A.lakh))} text={lakh(x.A.lakh)} /> }]}
          total={['Group', GROUP.ac, `${nf(all.reduce((s, x) => s + x.A.kw, 0), 0)} kW`, `${nf(all.reduce((s, x) => s + x.A.leakKw, 0), 0)} kW`, '', lakh(all.reduce((s, x) => s + x.A.lakh, 0))]} /></Card></>}
    {tab === 'sp' && <div style={g2}>
      <Card title={`Specific power by compressor · ${P.name}`} sub="kW for each cfm · target 0.190">
        <Rows data={run.map(m => ({ name: m.id, v: m.sp }))} unit="kW/cfm" dec={3} height={260} yWidth={70} refs={[{ x: 0.19, label: 'Target' }]} colorFn={d => (d.v > 0.23 ? 'var(--warn)' : undefined)} /></Card>
      <Card title="Specific power by plant" sub="kW/cfm of the air system · target 0.190">
        <Rows data={[...all].sort((a, b) => b.A.sp - a.A.sp).map(x => ({ name: x.Q.name, v: x.A.sp }))} unit="kW/cfm" dec={3} height={260} yWidth={110} refs={[{ x: 0.19, label: 'Target' }]} /></Card>
    </div>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Air made', `${nf(cur.cfm, 0)} cfm`], ['Specific power', cur.sp ? `${nf(cur.sp, 3)} kW/cfm` : '—'], ['Oil temperature', `${cur.oil} °C`], ['Run hours', nf(cur.hours, 0)]]} />}
  </Board>;
}

/* ================================================================ 5 · Chillers, cooling towers and quench oil ================================================================ */
function CoolView({ c, P, ch, ct, pick }) {
  const run = ch.filter(m => m.state === 'run'), tr = run.reduce((s, m) => s + (m.tr * m.load) / 100, 0), sup = run.length ? run.reduce((s, m) => s + m.sup, 0) / run.length : 7.4, ret = run.length ? run.reduce((s, m) => s + m.ret, 0) / run.length : 12.4;
  const flow = (tr * 3.024) / Math.max(ret - sup, 1), bad = ch.find(m => m.note);
  const pumps = ch.length + 1;
  const users = [['Quench oil coolers', `${P.fur} furnaces · oil kept 60 to 80 °C`, 0.46], ['Induction coils and power units', `${P.ih} induction machines`, 0.32], ['Hydraulic packs and presses', `${P.press} presses`, 0.22]];
  const uw = 340, ux = i => 70 + i * (uw + 70);
  const cw = 120, cx0 = 520;
  return <Mimic c={c} w={1280} h={600} legend={false}>
    <Zone x={16} y={40} w={250} h={236} label="Cooling towers" />
    {ct.map((m, i) => <g key={m.id} onClick={() => pick(m)} style={{ cursor: 'pointer' }}><Fan x={70 + i * 80} y={108} r={22} on={m.state === 'run'} /><text x={70 + i * 80} y={148} textAnchor="middle" style={T(10, 650)}>{m.id}</text>
      <text x={70 + i * 80} y={163} textAnchor="middle" style={T(9.5, 400, MUT)}>{m.state === 'run' ? `${m.fanHz} Hz` : STATES[m.state]}</text></g>)}
    <VB x={30} y={196} w={108} label="APPROACH" value={nf(ct.find(m => m.approach)?.approach ?? 4)} unit="°C" /><VB x={146} y={196} w={108} label="WET BULB" value={nf(ct[0].wb)} unit="°C" />
    <Zone x={282} y={40} w={210} h={236} label="Condenser pumps" />
    {Array.from({ length: pumps }, (_, i) => <g key={i}><Pump x={318 + (i % 3) * 62} y={110 + Math.floor(i / 3) * 70} r={15} on={i < pumps - 1} /><text x={318 + (i % 3) * 62} y={142 + Math.floor(i / 3) * 70} textAnchor="middle" style={T(9.5, 400, MUT)}>CWP-{i + 1}</text></g>)}
    <Zone x={508} y={40} w={150 + ch.length * (cw + 8)} h={236} label="Chillers" />
    {ch.map((m, i) => { const x = cx0 + i * (cw + 8), on = m.state === 'run'; return <g key={m.id} onClick={() => pick(m)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={64} width={cw} height={196} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: m.sev ? 2.2 : 1.4 }} />
      <text x={x + 10} y={84} style={T(11, 700)}>{m.id}</text><text x={x + cw - 10} y={84} textAnchor="end" style={T(9, 400, MUT)}>{m.tr} TR</text>
      {on ? <><text x={x + 10} y={112} style={T(16, 700, m.sev ? 'var(--warn)' : 'var(--m-text)')}>{nf(m.sup)} °C</text><text x={x + 10} y={128} style={T(9.5, 400, MUT)}>supply · return {nf(m.ret)} °C</text>
        <text x={x + 10} y={156} style={T(10, 400, MUT)}>COP</text><text x={x + cw - 10} y={156} textAnchor="end" style={T(11, 650, m.cop < 4.4 ? 'var(--warn)' : 'var(--m-text)')}>{nf(m.cop, 2)}</text>
        <text x={x + 10} y={175} style={T(10, 400, MUT)}>kW/TR</text><text x={x + cw - 10} y={175} textAnchor="end" style={T(11, 650)}>{nf(m.kwtr, 2)}</text>
        <text x={x + 10} y={194} style={T(10, 400, MUT)}>approach</text><text x={x + cw - 10} y={194} textAnchor="end" style={T(11, 650, m.approach > 5 ? 'var(--warn)' : 'var(--m-text)')}>{nf(m.approach)} °C</text>
        <rect x={x + 10} y={236} width={cw - 20} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + 10} y={236} width={((cw - 20) * m.load) / 100} height={5} rx="2.5" style={{ fill: 'var(--brand)' }} /><text x={x + 10} y={228} style={T(9.5, 400, MUT)}>load {m.load} %</text></>
        : <text x={x + 10} y={116} style={T(10.5, 500, MUT)}>{STATES[m.state]}</text>}</g>; })}
    {(() => { const zx = 508 + 150 + ch.length * (cw + 8) - 132; return <g><Tank x={zx} y={96} w={70} h={130} level={0.72} label="CHW tank" /><VB x={zx - 4} y={232} w={78} label="FLOW" value={nf(flow, 0)} unit="m³/h" /></g>; })()}
    {/* condenser water loop */}
    <Pipe kind="cw" pts={[[266, 150], [282, 150]]} /><Pipe kind="cw" pts={[[492, 150], [508, 150]]} arrow /><Pipe kind="cw" pts={[[580, 40], [580, 22], [140, 22], [140, 40]]} dashed speed={0.7} />
    <text x={360} y={16} textAnchor="middle" style={T(9.5, 400, MUT)}>condenser water back to the towers</text>
    {/* chilled water headers */}
    <Pipe kind="chw" pts={[[1240, 276], [1240, 320], [40, 320]]} speed={1.2} />
    <Pipe kind="water" pts={[[40, 570], [1250, 570], [1250, 300], [1180, 300], [1180, 276]]} speed={0.8} arrow />
    <text x={50} y={312} style={T(10, 700)}>CHILLED WATER SUPPLY · {nf(sup)} °C</text><text x={50} y={562} style={T(10, 700)}>RETURN · {nf(ret)} °C</text>
    {users.map(([title, sub, f], i) => { const x = ux(i), warm = bad && i === 0; return <g key={title}><Pipe kind="chw" pts={[[x + 60, 320], [x + 60, 372]]} arrow /><Pipe kind="water" pts={[[x + uw - 60, 500], [x + uw - 60, 570]]} />
      <User x={x} y={372} w={uw} h={128} title={title} sub={sub} tone={warm ? 'warn' : null} rows={[['Flow', `${nf(flow * f, 0)} m³/h`], ['Water in', `${nf(sup + 0.3 + i * 0.1)} °C`, warm ? 'warn' : ''], ['Water out', `${nf(ret + (i === 0 ? 0.8 : 0))} °C`]]} /></g>; })}
    {bad && <text x={1264} y={292} textAnchor="end" style={T(10.5, 650, 'var(--warn)')}>{bad.id}: {bad.note}</text>}
  </Mimic>;
}
function ChillerCt({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('ANR'); const ch = useMemo(() => chillers(P.id), [P]), ct = useMemo(() => towers(P.id), [P]); const [cur, setCur] = useState(null);
  const [tab, tabs] = useTabs([{ id: 'view', label: 'Process view' }, { id: 'ch', label: 'Chillers' }, { id: 'ct', label: 'Cooling towers' }, { id: 'oil', label: 'Quench oil cooling' }], 'Select a chiller or a tower for its state and values');
  const run = ch.filter(m => m.state === 'run'), tr = run.reduce((s, m) => s + (m.tr * m.load) / 100, 0), kw = run.reduce((s, m) => s + m.kw, 0), fan = ct.reduce((s, m) => s + m.kw, 0);
  const cop = useMemo(() => { const r = rng('cop-' + P.id); return hrs(7 * 24).filter((_, i) => i % 3 === 0).map((t, i) => ({ t, v: r1((run[0]?.cop || 4.8) + Math.sin(i / 8) * 0.25 + (r() - 0.5) * 0.15, 2) })); }, [P]);
  const ctDay = useMemo(() => { const r = rng('ctd-' + P.id); return hrs(24).map((t, i) => { const wb = r1(23.5 + Math.sin((i - 8) / 24 * Math.PI * 2) * 2 + r() * 0.4, 1); return { t, wb, cold: r1(wb + 3.6 + r() * 0.8, 1) }; }); }, [P]);
  const oil = useMemo(() => furnaces(P.id).filter(f => !f.kind.startsWith('Tempering') && !f.kind.startsWith('Endo')).map(f => { const r = rng('qo-' + f.id + P.id), hot = f.sev === 'warn';
    return { id: f.id, kind: f.kind, oilT: Math.round(66 + r() * 10 + (hot ? 7 : 0)), win: r1(7.6 + r() * 0.6, 1), wout: r1(11.6 + r() * 1.6 + (hot ? 1.2 : 0), 1), flow: Math.round(18 + r() * 14) }; }), [P]);
  const oilTr = useMemo(() => { const r = rng('ot-' + P.id); return hrs(24).map((t, i) => ({ t, v: Math.round(70 + Math.sin(i / 3) * 4 + r() * 3 + (i % 6 === 0 ? 6 : 0)) })); }, [P]);
  return <Board meta="Temperatures, flow and power on each chiller, tower and header">
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Cooling load', value: nf(tr, 0), unit: 'TR', sub: `${run.length} of ${ch.length} chillers run` }, { label: 'Chiller power', value: nf(kw, 0), unit: 'kW', sub: `${nf(kw / Math.max(tr, 1), 2)} kW/TR` },
      { label: 'COP', value: nf(run.reduce((s, m) => s + m.cop, 0) / Math.max(run.length, 1), 2), sub: 'design 5.0', good: run.some(m => m.cop < 4.4) ? false : null, d: run.some(m => m.cop < 4.4) ? 'Low on one chiller' : null, up: false },
      { label: 'Tower approach', value: nf(ct.filter(m => m.approach).reduce((s, m) => s + m.approach, 0) / Math.max(ct.filter(m => m.approach).length, 1)), unit: '°C', sub: 'to the wet bulb' }, { label: 'Tower fans', value: nf(fan, 0), unit: 'kW', sub: 'on VFD' },
      { label: 'System power', value: nf((kw + fan + ch.length * 11) / Math.max(tr, 1), 2), unit: 'kW/TR', sub: 'chillers, pumps and towers' }]} />
    {tab === 'view' && <Card title={`Cooling water network · ${P.name}`} sub={`${ch.length} chillers · ${ct.length} cooling towers · users: quench oil, induction and hydraulics`}><CoolView c={c} P={P} ch={ch} ct={ct} pick={setCur} /></Card>}
    {tab === 'ch' && <>
      <div style={g2}>
        <Card title="COP · 7 days" sub={`${run[0]?.id || 'CH-01'} · design 5.0`} actions={<Leg items={[['COP', p.main]]} />}>
          <Chart data={cop} x="t" time series={[{ key: 'v', name: 'COP' }]} dec={2} refs={[{ y: 5, label: 'Design 5.0' }, { y: 4.4, label: 'Clean at 4.4', color: 'var(--warn)' }]} yDomain={[3.6, 5.6]} height={250} /></Card>
        <Card title="Specific power by chiller" sub="kW/TR now · lower is better">
          <Rows data={run.map(m => ({ name: m.id, v: m.kwtr }))} unit="kW/TR" dec={2} height={250} yWidth={70} refs={[{ x: 0.7, label: 'Target 0.70' }]} colorFn={d => (d.v > 0.8 ? 'var(--warn)' : undefined)} /></Card>
      </div>
      <Card title="Chillers" sub="select a row">
        <Grid rows={ch} onPick={setCur} cols={[{ label: 'Chiller', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'Size', n: 1, f: m => `${m.tr} TR` }, { label: 'State', f: stTag }, { label: 'Load', n: 1, f: m => (m.load ? <Bar v={m.load} max={100} text={`${m.load} %`} /> : '—') },
          { label: 'Supply', n: 1, f: m => (m.sup ? `${nf(m.sup)} °C` : '—') }, { label: 'Return', n: 1, f: m => (m.ret ? `${nf(m.ret)} °C` : '—') }, { label: 'COP', n: 1, f: m => (m.cop ? nf(m.cop, 2) : '—'), cls: m => (m.cop && m.cop < 4.4 ? 'warn' : '') },
          { label: 'Approach', n: 1, f: m => (m.approach ? `${nf(m.approach)} °C` : '—'), cls: m => (m.approach > 5 ? 'warn' : '') }, { label: 'Note', f: m => m.note || '—', cls: m => (m.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card></>}
    {tab === 'ct' && <>
      <div style={g2}>
        <Card title="Cold water against wet bulb · 24 hours" sub="the gap is the approach · design 4 °C" actions={<Leg items={[['Cold water', p.main], ['Wet bulb', p.base]]} />}>
          <Chart data={ctDay} x="t" time hours series={[{ key: 'cold', name: 'Cold water' }, { key: 'wb', name: 'Wet bulb', color: p.base }]} unit="°C" dec={1} height={250} /></Card>
        <Card title="Approach by tower" sub="°C to the wet bulb · design 4 °C">
          <Rows data={ct.filter(m => m.approach).map(m => ({ name: m.id, v: m.approach }))} unit="°C" dec={1} height={250} yWidth={70} refs={[{ x: 4, label: 'Design' }]} colorFn={d => (d.v > 5 ? 'var(--warn)' : undefined)} /></Card>
      </div>
      <Card title="Cooling towers" sub="fan on VFD · select a row">
        <Grid rows={ct} onPick={setCur} cols={[{ label: 'Tower', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'State', f: stTag }, { label: 'Hot water', n: 1, f: m => (m.hot ? `${nf(m.hot)} °C` : '—') }, { label: 'Cold water', n: 1, f: m => (m.cold ? `${nf(m.cold)} °C` : '—') },
          { label: 'Range', n: 1, f: m => (m.hot ? `${nf(m.hot - m.cold)} °C` : '—') }, { label: 'Approach', n: 1, f: m => (m.approach ? `${nf(m.approach)} °C` : '—') }, { label: 'Effectiveness', n: 1, f: m => (m.eff ? `${m.eff} %` : '—') }, { label: 'Fan', n: 1, f: m => (m.fanHz ? `${m.fanHz} Hz · ${m.kw} kW` : 'Off') }]} /></Card></>}
    {tab === 'oil' && <>
      <div style={g2}>
        <Card title="Quench oil temperature · 24 hours" sub={`${oil[0]?.id || 'HTF-01'} · band 60 to 80 °C · each quench adds heat`} actions={<Leg items={[['Oil', p.main]]} />}>
          <Chart data={oilTr} x="t" time hours series={[{ key: 'v', name: 'Oil' }]} unit="°C" dec={0} bands={[{ y1: 60, y2: 80, color: 'var(--good)', opacity: 0.07 }]} refs={[{ y: 80, label: '80 °C', color: 'var(--warn)' }]} yDomain={[50, 90]} height={250} /></Card>
        <Card title="Oil cooler water rise" sub="°C from water in to water out · a low rise means a fouled cooler">
          <Rows data={oil.map(o => ({ name: o.id, v: r1(o.wout - o.win, 1) }))} unit="°C" dec={1} height={250} yWidth={70} /></Card>
      </div>
      <Card title="Quench oil coolers" sub="each hardening furnace">
        <Grid rows={oil} cols={[{ label: 'Furnace', f: o => <b style={{ fontWeight: 600 }}>{o.id}</b> }, { label: 'Type', f: o => o.kind }, { label: 'Oil', n: 1, f: o => `${o.oilT} °C`, cls: o => (o.oilT > 80 ? 'bad' : o.oilT > 76 ? 'warn' : '') },
          { label: 'Water in', n: 1, f: o => `${nf(o.win)} °C` }, { label: 'Water out', n: 1, f: o => `${nf(o.wout)} °C` }, { label: 'Water flow', n: 1, f: o => `${o.flow} m³/h` }, { label: 'In band', f: o => (o.oilT <= 80 ? <Tag c="good">Yes</Tag> : <Tag c="bad">No</Tag>) }]} /></Card></>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={cur.cop ? [['COP', nf(cur.cop, 2)], ['Supply', `${nf(cur.sup)} °C`], ['Approach', `${nf(cur.approach)} °C`]] : cur.wb ? [['Wet bulb', `${nf(cur.wb)} °C`], ['Approach', cur.approach ? `${nf(cur.approach)} °C` : '—'], ['Fan', `${cur.fanHz} Hz`]] : []} />}
  </Board>;
}

export default { 'ht-furnace': HtFurnace, 'process-energy': ProcessEnergy, 'motor-spindle': MotorSpindle, compressors: Compressors, 'chiller-ct': ChillerCt };
