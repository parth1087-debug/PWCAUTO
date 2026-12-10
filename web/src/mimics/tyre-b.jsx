/* Navya Tyres boards, part B: mixing, components (extrusion, calendering and bead), curing presses and compound quality.
   Process drawings use the SCADA kit; charts use the board kits. Data: analytics/tyre.js and analytics/tyre-b.js. */
import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { PLANT, assets, trend, days, rng, r1, STATES, STATE_COL, endUse } from '../shared/analytics/tyre.js';
import { SPEC, NOW_MIN, CH_STOP, BLADE, clock, mixers, batchCurve, batchHours, extruders, treadWeight, spliceTrend, calenders, tensionWidth, beads,
  phases, presses, cureCurve, steamRamp, qBatches, rheoCurve, waterTrend } from '../shared/analytics/tyre-b.js';
import { Board, usePlantOr, useTabs, Scope, AssetPop, Stats, Grid, Bar, Chart, Rows, Leg, Finding, Card, Tag, Chips, useTones, nf, fmtDur } from './tyre-ui.jsx';
import { Mimic, Pipe, Tank, Fan, Pump, Valve, Motor, Conveyor, Zone } from './kit.jsx';

/* ---------------------------------------------------------------- drawing helpers ---------------------------------------------------------------- */
const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const NUM = { fontVariantNumeric: 'tabular-nums' };
const stroke = m => (m.sev === 'bad' || m.state === 'trip' ? 'var(--bad)' : m.sev === 'warn' ? 'var(--warn)' : m.state === 'run' ? 'var(--good)' : 'var(--m-eq-3)');
const VB = ({ x, y, w = 118, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={36} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 8} y={y + 13} style={T(9, 600, MUT)}>{label}</text><text x={x + 8} y={y + 29} style={{ ...T(13, 700, tone ? `var(--${tone})` : 'var(--m-text)'), ...NUM }}>{value}<tspan style={T(9.5, 400, MUT)}> {unit}</tspan></text></g>;
const User = ({ x, y, w = 250, h = 118, title, sub, rows, tone }) => <g><rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.8 : 1.1 }} />
  <text x={x + 12} y={y + 20} style={T(11.5, 700)}>{title}</text>{sub && <text x={x + 12} y={y + 35} style={T(9.5, 400, MUT)}>{sub}</text>}
  {rows.map(([l, v, t], i) => <g key={l}><text x={x + 12} y={y + (sub ? 56 : 44) + i * 19} style={T(10, 400, MUT)}>{l}</text><text x={x + w - 12} y={y + (sub ? 56 : 44) + i * 19} textAnchor="end" style={{ ...T(11, 650, t ? `var(--${t})` : 'var(--m-text)'), ...NUM }}>{v}</text></g>)}</g>;
const wrapTxt = (t, n) => String(t).split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
const Note = ({ x, y, text, n = 120, tone = 'warn' }) => <text x={x} y={y} style={T(10.5, 650, `var(--${tone})`)}>{wrapTxt(text, n).map((t, i) => <tspan key={i} x={x} dy={i ? 13 : 0}>{t}</tspan>)}</text>;
const stTag = m => <Tag c={m.state === 'trip' ? 'bad' : m.state === 'run' ? 'good' : m.state === 'idle' ? 'warn' : m.state === 'pm' || m.state === 'chg' ? 'info' : 'line'}>{STATES[m.state]}</Tag>;
const NOW = Date.now();
const g2 = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16 };
const g21 = { display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 16 };
const idB = id => <b style={{ fontWeight: 600 }}>{id}</b>;
const avg = (l, k) => (l.length ? l.reduce((s, x) => s + x[k], 0) / l.length : 0);
const pick1 = (list, flag) => list.find(flag) || list.find(m => m.sev) || list.find(m => m.state === 'run') || list[0];
const chipsOf = list => list.map(m => ({ k: m.id, label: m.id, dot: m.sev === 'warn' && m.state === 'run' ? 'var(--warn)' : STATE_COL[m.state] }));
/** Rubber sheet: a band in the drawing. */
const Sheet = ({ d, w = 5 }) => <path d={d} fill="none" stroke="var(--m-edge)" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity=".55" />;

/* ================================================================ 1 · Banbury mixing ================================================================ */
function MixView({ c, P, m, pick }) {
  const S = SPEC[P.id], cur = batchCurve(P.id, m), on = m.state === 'run', trip = m.state === 'trip', pt = cur[Math.round(cur.length * 0.72)], ramDown = on && pt.ramG > 0;
  const wt = waterTrend(P.id), w = wt[wt.length - 1], chs = assets(P.id).filter(a => a.type === 'ch'), warm = P.id === 'CHN';
  const kg = S.batchKg, mat = [['BLACK', kg * 0.27], ['SILICA', kg * 0.11], ['OIL', kg * 0.05], ['CHEMICALS', kg * 0.03]];
  const tint = on ? `color-mix(in srgb, #f59e0b ${m.hot ? 30 : 16}%, var(--bg))` : 'var(--m-eq-2)';
  return <Mimic c={c} w={1280} h={560} legend={false}>
    {/* raw materials and weighing */}
    <Zone x={16} y={40} w={330} h={480} label="Raw materials and weighing" />
    <Tank x={36} y={84} w={56} h={118} cone={30} label="Carbon black" /><Tank x={108} y={84} w={56} h={118} cone={30} label="Silica" />
    <Tank x={182} y={112} w={46} h={86} level={0.64} label="Process oil" />
    <g><text x={287} y={104} textAnchor="middle" style={T(9.5, 400, MUT)}>Chemicals</text>{[0, 1, 2].map(i => <rect key={i} x={258 + i * 20} y={150 - i * 12} width={18} height={48 + i * 12} rx="2" className="m-body" />)}
      {[0, 1, 2].map(i => <rect key={'e' + i} x={258 + i * 20} y={150 - i * 12} width={18} height={48 + i * 12} rx="2" className="m-edge" />)}</g>
    {[64, 136, 205, 287].map((x, i) => <g key={x}><path d={`M${x - 20} 214 H${x + 20} L${x + 8} 238 H${x - 8} Z`} className="m-body" /><path d={`M${x - 20} 214 H${x + 20} L${x + 8} 238 H${x - 8} Z`} className="m-edge" />
      <VB x={x - 37} y={252} w={74} label={mat[i][0]} value={nf(mat[i][1], 1)} unit="kg" /></g>)}
    <text x={30} y={312} style={T(9.5, 400, MUT)}>weighed for the next master batch</text>
    {[64, 136, 205, 287].map(x => <Pipe key={'p' + x} kind="material" pts={[[x, 288], [x, 300]]} w={3} flow={false} />)}
    <Pipe kind="material" pts={[[64, 300], [354, 300], [354, 124], [470, 124]]} w={4} arrow />
    <Conveyor x={34} y={398} len={270} on={on} />{[0, 1, 2, 3].map(i => <rect key={i} x={56 + i * 62} y={374} width={40} height={18} rx="3" style={{ fill: 'var(--m-eq-3)' }} />)}
    <text x={34} y={360} style={T(9.5, 400, MUT)}>Rubber bales · cut and weighed</text>
    <Pipe kind="material" pts={[[304, 398], [354, 398], [354, 300]]} w={4} />
    <VB x={30} y={426} w={140} label="POLYMER" value={nf(kg * (m.fin ? 0.3 : 0.54), 1)} unit="kg" /><VB x={180} y={426} w={150} label="BATCH WEIGHT" value={nf(kg, 0)} unit="kg" />
    {/* Banbury mixer */}
    <Zone x={362} y={40} w={420} h={292} label={`Banbury internal mixer · ${m.id}`} />
    <g onClick={() => pick(m)} style={{ cursor: 'pointer' }}>
      <rect x={500} y={64} width={40} height={42} rx="3" className="m-body" /><rect x={500} y={64} width={40} height={42} rx="3" className="m-edge" />
      <text x={546} y={74} style={T(9, 400, MUT)}>ram</text>
      <line x1={520} y1={106} x2={520} y2={ramDown ? 150 : 124} className="m-edge" /><rect x={492} y={ramDown ? 146 : 120} width={56} height={14} rx="2" style={{ fill: 'var(--m-eq-3)' }} />
      <path d="M470 112 H570 L556 160 H484 Z" className="m-body" /><path d="M470 112 H570 L556 160 H484 Z" className="m-edge" />
      <rect x={446} y={160} width={148} height={86} rx="12" style={{ fill: tint, stroke: stroke(m), strokeWidth: 1.8 }} />
      <g className={on ? 'on' : 'off'}>{[484, 556].map(cx => <g key={cx}><circle cx={cx} cy={203} r={30} style={{ fill: 'none', stroke: 'var(--m-eq-3)' }} />
        <g className="m-spin" style={{ transformOrigin: `${cx}px 203px`, animationDuration: '1.6s' }}><path d={`M${cx - 24} 203 Q${cx - 6} 189 ${cx} 203 Q${cx + 6} 217 ${cx + 24} 203`} fill="none" stroke="var(--m-edge)" strokeWidth="5" strokeLinecap="round" /></g></g>)}</g>
      <rect x={500} y={246} width={40} height={9} rx="2" style={{ fill: 'var(--m-eq-3)' }} /><text x={548} y={256} style={T(9, 400, MUT)}>drop door</text>
      <rect x={604} y={180} width={50} height={46} rx="4" className="m-body" /><rect x={604} y={180} width={50} height={46} rx="4" className="m-edge" /><text x={629} y={240} textAnchor="middle" style={T(9, 400, MUT)}>gearbox</text>
      <line x1={594} y1={203} x2={604} y2={203} className="m-edge" /><line x1={654} y1={203} x2={680} y2={203} className="m-edge" /><Motor x={700} y={203} r={20} on={on} />
      <text x={700} y={240} textAnchor="middle" style={T(9, 400, MUT)}>{nf(m.rated, 0)} kW</text>
    </g>
    <VB x={612} y={58} w={80} label="POWER" value={on ? nf(pt.p, 0) : trip ? '0' : '—'} unit="kW" tone={trip ? 'bad' : null} /><VB x={696} y={58} w={78} label="ROTOR" value={on ? m.rpm : '0'} unit="rpm" />
    <VB x={612} y={100} w={80} label="CHAMBER" value={on ? nf(pt.T, 0) : '—'} unit="°C" tone={m.hot ? 'warn' : null} /><VB x={696} y={100} w={78} label="RAM" value={on ? nf(pt.ram, 1) : '0'} unit="bar" />
    <VB x={372} y={262} w={118} label="BATCH TIME" value={on ? Math.round(pt.t) : '—'} unit={`s of ${m.batchS}`} />
    <VB x={560} y={262} w={100} label="LAST DUMP" value={m.dump} unit="°C" tone={m.dump > m.lim ? 'warn' : null} /><VB x={666} y={262} w={108} label="LAST BATCH" value={nf(m.kwh, 1)} unit="kWh" tone={m.kwh > m.golden * 1.03 ? 'warn' : null} />
    {/* batch and cooling water cards */}
    <Zone x={798} y={40} w={466} h={292} label="Batch and cooling water" />
    <User x={810} y={60} w={220} h={262} title={`${m.id} · ${m.role.toLowerCase()}`} sub={m.comp} tone={trip ? 'bad' : m.hot ? 'warn' : null}
      rows={trip ? [['State', 'Tripped', 'bad'], ['Since', fmtDur(m.since)], ['Cause', 'Rotor seal oil low', 'bad'], ['Batches today', m.today], ['Last dump', `${m.dump} °C`], ['Last Mooney', `${nf(m.mooney, 1)} MU`]]
        : [['State', STATES[m.state], m.state === 'run' ? '' : 'warn'], ['Batch weight', `${nf(kg, 0)} kg`], ['Cycle', `${m.batchS} s · golden ${m.fin ? S.cycle : Math.round(S.cycle * 1.15)}`], ['Dump temperature', `${m.dump} °C · limit ${m.lim}`, m.dump > m.lim ? 'warn' : ''],
          ['Energy', `${nf(m.kwh, 1)} · golden ${m.golden} kWh`, m.kwh > m.golden * 1.03 ? 'warn' : ''], ['Mooney last', `${nf(m.mooney, 1)} MU`, m.fin && m.mooney > 62 ? 'warn' : ''], ['Batches today', m.today], ['Batches each hour', nf(m.perH, 1)], ['Idle between batches', `${m.idleMin} min/h`]]} />
    <User x={1040} y={60} w={214} h={262} title="Cooling water" sub="mixer jacket and batch-off" tone={warm ? 'warn' : null}
      rows={[...chs.map(h => [h.id, h.state === 'run' ? 'Running' : h.state === 'stop' ? `Stopped ${clock(CH_STOP)}` : STATES[h.state], h.note ? 'warn' : '']).slice(0, 4),
        ['Jacket water in', `${nf(w.jk, 1)} °C`, warm ? 'warn' : ''], ['Normal', '24.0 °C'], ['Batch-off water', `${nf(w.bo, 1)} °C`, warm ? 'warn' : ''], ['Normal', '18.0 °C']]} />
    {/* drop, sheeter, batch-off, festoon, pallets */}
    <Pipe kind="material" pts={[[520, 255], [520, 380]]} w={5} arrow flow={on} />
    <Zone x={362} y={348} w={264} h={190} label={P.id === 'PNE' ? 'Mill' : 'Sheeter'} /><text x={612} y={530} textAnchor="end" style={T(9, 400, MUT)}>{P.id === 'PNE' ? 'drop mill' : 'twin-screw sheeter'}</text>
    <path d="M450 380 H590 L570 402 H470 Z" className="m-body" /><path d="M450 380 H590 L570 402 H470 Z" className="m-edge" />
    {[408, 430].map(y => <g key={y}><rect x={396} y={y} width={172} height={18} rx="9" className="m-body" /><rect x={396} y={y} width={172} height={18} rx="9" className="m-edge" />
      <path d={Array.from({ length: 10 }, (_, i) => `M${404 + i * 16} ${y + 2} L${412 + i * 16} ${y + 16}`).join(' ')} className="m-glyph" /></g>)}
    {[416, 446].map(y => <g key={y}><circle cx={590} cy={y} r={14} className="m-body" /><circle cx={590} cy={y} r={14} className="m-edge" /></g>)}
    <VB x={376} y={478} w={112} label="SHEET" value={on ? nf(m.dump - 6, 0) : '—'} unit="°C" tone={m.hot ? 'warn' : null} /><VB x={496} y={478} w={118} label="THICKNESS" value="8.0" unit="mm" />
    <Sheet d="M604 431 C626 431 640 431 652 440" />
    <Zone x={640} y={348} w={232} h={190} label="Batch-off" />
    <rect x={664} y={424} width={128} height={40} rx="4" style={{ fill: 'url(#m-liquid)', opacity: 0.35 }} /><rect x={664} y={424} width={128} height={40} rx="4" className="m-edge" />
    <text x={728} y={458} textAnchor="middle" style={T(9, 600)}>anti-tack dip</text>
    <Sheet d="M652 440 C670 452 686 452 700 452 C740 452 760 420 800 404 L866 404" />
    {[0, 1, 2, 3].map(i => <circle key={i} cx={812 + i * 14} cy={392} r="2.6" style={{ fill: '#60a5fa' }} />)}<text x={834} y={384} textAnchor="middle" style={T(9, 400, MUT)}>water spray</text>
    <VB x={652} y={478} w={102} label="ANTI-TACK" value="4.2" unit="%" /><VB x={760} y={478} w={102} label="WATER" value={nf(w.bo, 1)} unit="°C" tone={warm ? 'warn' : null} />
    <Zone x={886} y={348} w={258} h={190} label="Festoon cooling" />
    {[1050, 1078, 1106, 1132].map(x => <Fan key={x} x={x} y={366} r={9} on />)}
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={900 + i * 32} cy={398} r="4" className="m-edge" />)}
    <Sheet d={'M866 404 ' + Array.from({ length: 7 }, (_, i) => `L${900 + i * 32} 398 C${906 + i * 32} 462 ${926 + i * 32} 462 ${932 + i * 32} 398`).join(' ') + ' L1150 404'} w={4} />
    <VB x={898} y={478} w={118} label="SHEET OUT" value={on ? (warm ? '46' : '38') : '—'} unit="°C" tone={warm && on ? 'warn' : null} /><VB x={1022} y={478} w={112} label="TARGET" value="≤ 40" unit="°C" />
    <Zone x={1158} y={348} w={106} h={190} label="Pallets" />
    {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={1172} y={452 - i * 7} width={78} height={5} rx="1.5" style={{ fill: 'var(--m-eq-3)' }} />)}<rect x={1168} y={458} width={86} height={8} rx="1" className="m-body" />
    <VB x={1166} y={478} w={92} label="ON PALLET" value={Math.round(m.today % 24 * 10.2) + 160} unit="kg" />
    {(m.note && (m.hot || trip)) && <Note x={372} y={552} text={`${m.id}: ${m.note}`} n={150} tone={trip ? 'bad' : 'warn'} />}
  </Mimic>;
}

function Mixing({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const S = SPEC[P.id];
  const list = useMemo(() => mixers(P.id), [P]); const [sel, setSel] = useState(null); const [cur, setCur] = useState(null);
  const m = list.find(x => x.id === sel) || pick1(list, x => x.hot || x.state === 'trip');
  const [tab, tabs] = useTabs([{ id: 'view', label: 'Process view' }, { id: 'gold', label: 'Batch vs golden' }, { id: 'kwh', label: 'Energy' }, { id: 'mx', label: 'Mixers' }], 'Select a mixer to see its line and its batch');
  const curve = useMemo(() => batchCurve(P.id, m), [P, m]);
  const run = list.filter(x => x.state === 'run'), today = list.reduce((s, x) => s + x.today, 0), kwhB = avg(run, 'kwh'), gold = avg(run, 'golden');
  const idleKwh = run.reduce((s, x) => s + (x.idleKw * x.idleMin) / 60 * 22, 0);
  const hours = useMemo(() => batchHours(P.id), [P]);
  const kwhKg = useMemo(() => { const v = trend('tyb-kk-' + P.id, r1(kwhB / S.batchKg, 3), 30, { drift: 0.012, vol: 0.02, dec: 3 }); return days(NOW, 30).map((t, i) => ({ t, v: v[i], b: r1(gold / S.batchKg, 3) })); }, [P, kwhB, gold]);
  const trip = list.find(x => x.state === 'trip'), hot = list.find(x => x.hot);
  const finding = hot ? { agent: 'Compound Quality Agent', lines: ['MX-01 dumps the final batch at 124 °C against 118 °C. Batch-off and jacket water are 4 °C warm because chiller CH-02 stopped at 11:20.', 'Mooney of the last 9 batches rose from 58 to 63 MU. The limit is 64. The scorch risk rises with each hot batch.'],
    facts: [['Dump temperature', '124 °C · limit 118 °C', 'bad'], ['Mooney', '58 → 63 MU'], ['Batches to hold', '9 · rheometer check']], actions: ['Set dump to 114 °C for 6 batches', 'Move batch-off water to CH-01', 'Hold the last 9 batches'] }
    : trip ? { agent: 'Production Agent', lines: [`${trip.id} tripped on low rotor seal oil pressure ${fmtDur(trip.since)} ago. Stock of the TBR tread final batch lasts 3 hours.`, 'MX-01 can take the final batch. It mixes the same compound with the same golden batch.'],
      facts: [['Mixer down', trip.id, 'bad'], ['Final batch stock', '3 h'], ['Batches lost each hour', nf(r1(3600 / (S.cycle + 70), 1), 1)]], actions: ['Move the batch to MX-01', 'Raise work order for the seal oil pump'] }
      : { agent: 'Energy Agent', lines: [`The mixers of ${P.name} run ${nf(avg(run, 'idleMin'), 0)} min each hour with no batch, rotors turning.`, 'Stop the rotors after 3 min with no batch and start the next batch on the weigh signal.'],
        facts: [['Idle energy', `${nf(idleKwh, 0)} kWh a day`], ['Value', `₹${nf((idleKwh * 300 * P.rate) / 1e5, 1)} lakh a year`]], actions: ['Set the rotor auto-stop', 'Send to the mixing head'] };
  return <Board meta="Power, ram, temperature and batch data from the mixer PLC · energy from the meters">
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Mixers running', value: `${run.length} / ${list.length}`, sub: trip ? `${trip.id} tripped` : `${list.filter(x => x.state !== 'run').length} not mixing`, good: trip ? false : null, d: trip ? 'Trip' : null, up: true },
      { label: 'Batches today', value: nf(today, 0), sub: `${nf(run.reduce((s, x) => s + x.perH, 0), 0)} each hour now` },
      { label: 'Energy per batch', value: nf(kwhB, 1), unit: 'kWh', sub: `golden ${nf(gold, 1)} kWh`, good: kwhB > gold * 1.02 ? false : null, d: kwhB > gold * 1.02 ? `${nf(((kwhB - gold) / gold) * 100, 1)} % over` : null, up: true },
      { label: 'Energy per kg', value: nf(kwhB / S.batchKg, 3), unit: 'kWh/kg', sub: `mixing is ${endUse(P).find(x => x[0].startsWith('Mixing'))[1]} % of plant kWh` },
      { label: 'Highest dump', value: Math.max(...list.filter(x => x.fin).map(x => x.dump)), unit: '°C', sub: `limit ${S.limF} °C`, good: hot ? false : null, d: hot ? hot.id : null, up: true },
      { label: 'Idle between batches', value: nf(avg(run, 'idleMin'), 0), unit: 'min/h', sub: `${nf(run.reduce((s, x) => s + x.idleKw, 0), 0)} kW when idle` }]} />
    {(tab === 'view' || tab === 'gold') && <Card><Chips label="Mixer" single items={chipsOf(list)} value={[m.id]} onChange={v => setSel(v[0])} /></Card>}
    {tab === 'view' && <Card title={`Mixing line · ${P.name} · ${m.id}`} sub="Silos and weighing, Banbury mixer, sheeter, batch-off, festoon and pallets · select the mixer for its state">
      <MixView c={c} P={P} m={m} pick={setCur} /></Card>}
    {tab === 'gold' && <>
      <div style={g2}>
        <Card title={`${m.id} · rotor power · this batch`} sub="kW each 5 s against the golden batch band ± 8 %" actions={<Leg items={[['This batch', p.main], ['Golden', p.base], ['Band', p.base, 1]]} />}>
          <Chart data={curve} series={[{ key: 'pLo', name: 'Band low', color: p.base, dash: '3 3', width: 1 }, { key: 'pHi', name: 'Band high', color: p.base, dash: '3 3', width: 1 }, { key: 'pg', name: 'Golden', color: p.base, width: 1.6 }, { key: 'p', name: 'This batch' }]} unit="kW" dec={0} height={250} /></Card>
        <Card title={`${m.id} · chamber temperature · this batch`} sub={`°C against the golden band ± 3 °C · dump limit ${m.lim} °C`} actions={<Leg items={[['This batch', p.main], ['Golden', p.base], ['Band', p.base, 1]]} />}>
          <Chart data={curve} series={[{ key: 'TLo', name: 'Band low', color: p.base, dash: '3 3', width: 1 }, { key: 'THi', name: 'Band high', color: p.base, dash: '3 3', width: 1 }, { key: 'Tg', name: 'Golden', color: p.base, width: 1.6 }, { key: 'T', name: 'This batch' }]} unit="°C" dec={0}
            refs={[{ y: m.lim, label: `Limit ${m.lim} °C`, color: 'var(--bad)' }]} yDomain={[40, m.fin ? 130 : 170]} height={250} /></Card>
      </div>
      <div style={g21}>
        <Card title={`${m.id} · ram pressure · this batch`} sub="bar · the ram goes up to load and for the sweep" actions={<Leg items={[['This batch', p.main], ['Golden', p.base]]} />}>
          <Chart data={curve} series={[{ key: 'ramG', name: 'Golden', color: p.base, width: 1.6 }, { key: 'ram', name: 'This batch' }]} unit="bar" dec={1} yDomain={[0, 7]} height={210} /></Card>
        <Card title="Batch against golden" sub={`${m.comp} · ${nf(m.kg, 0)} kg`}>
          <Grid rows={[['Cycle', `${m.batchS} s`, `${m.fin ? S.cycle : Math.round(S.cycle * 1.15)} s`, ''], ['Dump temperature', `${m.dump} °C`, `${m.goldDump} °C`, m.dump > m.lim ? 'warn' : ''], ['Energy', `${nf(m.kwh, 1)} kWh`, `${m.golden} kWh`, m.kwh > m.golden * 1.03 ? 'warn' : ''],
            ['Peak power', `${nf(Math.max(...curve.map(x => x.p || 0)), 0)} kW`, `${nf(Math.max(...curve.map(x => x.pg)), 0)} kW`, ''], ['Mooney', `${nf(m.mooney, 1)} MU`, m.fin ? `${S.mBase} MU` : '75 MU', m.fin && m.mooney > 62 ? 'warn' : '']]}
            cols={[{ label: 'Value', f: r => r[0] }, { label: 'This batch', n: 1, f: r => r[1], cls: r => r[3] }, { label: 'Golden', n: 1, f: r => r[2], cls: () => 'mut' }]} /></Card>
      </div>
      <Finding {...finding} /></>}
    {tab === 'kwh' && <>
      <div style={g2}>
        <Card title="Energy per batch by mixer" sub="kWh of the last batch against the golden batch" actions={<Leg items={[['Last batch', p.main], ['Golden', p.base]]} />}>
          <Rows data={list.map(x => ({ name: `${x.id} · ${x.fin ? 'final' : 'master'}`, v: x.kwh, b: x.golden }))} series={[{ key: 'v', name: 'Last batch' }, { key: 'b', name: 'Golden', color: p.base }]} unit="kWh" dec={1} yWidth={120} height={260}
            colorFn={(d, s) => (s.key === 'v' && d.v > d.b * 1.03 ? 'var(--warn)' : undefined)} /></Card>
        <Card title="Batches each hour · all mixers" sub={`${P.name} · the last 12 hours against the plan rate`} actions={<Leg items={[['Batches', p.main], ['Plan', p.base, 1]]} />}>
          <Chart data={hours} series={[{ key: 'v', name: 'Batches', type: 'bar' }]} unit="batches" dec={0} refs={[{ y: hours[0].plan, label: `Plan ${hours[0].plan}` }]} height={260} /></Card>
      </div>
      <div style={g2}>
        <Card title="Idle energy between batches" sub="kWh a day · rotors turning with no batch">
          <Rows data={run.map(x => ({ name: x.id, v: Math.round((x.idleKw * x.idleMin) / 60 * 22) }))} unit="kWh" dec={0} yWidth={70} height={240} colorFn={d => (d.v > 1600 ? 'var(--warn)' : undefined)} /></Card>
        <Card title="Mixing energy per kg · 30 days" sub="kWh for each kg of compound, running mixers" actions={<Leg items={[['kWh/kg', p.main], ['Golden', p.base, 1]]} />}>
          <Chart data={kwhKg} x="t" time series={[{ key: 'v', name: 'kWh/kg' }, { key: 'b', name: 'Golden', color: p.base, dash: '4 3', width: 1.5 }]} unit="kWh/kg" dec={3} height={240} /></Card>
      </div></>}
    {tab === 'mx' && <>
      <Card title={`Mixers · ${P.name}`} sub="state, compound, batches, energy, dump temperature and Mooney · select a row">
        <Grid rows={list} onPick={setCur} cols={[{ label: 'Mixer', f: x => idB(x.id) }, { label: 'Role', f: x => x.role }, { label: 'State', f: stTag }, { label: 'In state', n: 1, f: x => fmtDur(x.since) }, { label: 'Compound', f: x => x.comp },
          { label: 'Batches today', n: 1, f: x => x.today }, { label: 'kWh/batch', n: 1, f: x => <Bar v={x.kwh} max={140} text={nf(x.kwh, 1)} color={x.kwh > x.golden * 1.03 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'Dump', n: 1, f: x => `${x.dump} °C`, cls: x => (x.dump > x.lim ? 'warn' : '') }, { label: 'Last Mooney', n: 1, f: x => `${nf(x.mooney, 1)} MU`, cls: x => (x.fin && x.mooney > 62 ? 'warn' : '') },
          { label: 'Note', f: x => x.note || '—', cls: x => (x.state === 'trip' ? 'bad' : x.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card>
      <Finding {...finding} /></>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Role', cur.role], ['Compound', cur.comp], ['Last dump', `${cur.dump} °C`], ['Energy per batch', `${nf(cur.kwh, 1)} kWh`], ['Last Mooney', `${nf(cur.mooney, 1)} MU`], ['Batches today', cur.today]]} />}
  </Board>;
}

/* ================================================================ 2 · Extrusion, calendering and bead ================================================================ */
function ExtView({ c, P, m, pick }) {
  const S = SPEC[P.id], on = m.state === 'run', bad = m.splice > 6, tread = m.k === 'tread';
  const names = m.k === 'tread' ? ['Cap · tread', 'Base · under-tread', 'Wing · sidewall'] : m.k === 'side' ? ['Sidewall', 'Rim strip', ''] : m.k === 'tube' ? ['Butyl tube', '', ''] : ['Inner liner', '', ''];
  const n = names.filter(Boolean).length;
  return <Mimic c={c} w={1280} h={430} legend={false}>
    <Zone x={16} y={40} w={520} h={304} label={`${m.kind.split(' · ')[0]} extruder · ${m.id}`} />
    {names.slice(0, n).map((nm, i) => { const y = 82 + i * 72; return <g key={i} onClick={() => pick(m)} style={{ cursor: 'pointer' }}>
      <Motor x={46} y={y + 17} r={15} on={on} /><rect x={74} y={y + 5} width={26} height={24} rx="3" className="m-body" /><rect x={74} y={y + 5} width={26} height={24} rx="3" className="m-edge" />
      <rect x={104} y={y} width={276} height={34} rx="6" style={{ fill: on ? 'color-mix(in srgb, #f59e0b 10%, var(--bg))' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: 1.4 }} />
      <path d={Array.from({ length: 11 }, (_, k) => `M${150 + k * 14} ${y + 4} L${158 + k * 14} ${y + 30}`).join(' ')} className="m-glyph" opacity=".7" />
      <path d={`M114 ${y - 18} H146 L138 ${y} H122 Z`} className="m-body" /><path d={`M114 ${y - 18} H146 L138 ${y} H122 Z`} className="m-edge" />
      <text x={156} y={y - 5} style={T(10, 650)}>{nm}</text><text x={372} y={y + 21} textAnchor="end" style={{ ...T(10, 600), ...NUM }}>{on ? `${m.rpm[i]} rpm · ${m.die - 6 + i * 2} °C` : 'stopped'}</text>
      <Pipe kind="material" pts={[[380, y + 17], [404, y + 17]]} w={5} flow={on} /></g>; })}
    <rect x={404} y={70} width={70} height={66 + (n - 1) * 72} rx="6" style={{ fill: 'var(--bg)', stroke: stroke(m), strokeWidth: 1.8 }} />
    <text x={439} y={92} textAnchor="middle" style={T(9.5, 650)}>die head</text><text x={439} y={106} textAnchor="middle" style={T(9, 400, MUT)}>preformer</text><text x={439} y={120} textAnchor="middle" style={T(9, 400, MUT)}>and die</text>
    <VB x={30} y={296} w={118} label="DIE TEMP" value={on ? m.die : '—'} unit="°C" /><VB x={156} y={296} w={118} label="HEAD PRESSURE" value={on ? nf(160 + (m.die % 7) * 4, 0) : '—'} unit="bar" />
    <VB x={282} y={296} w={118} label="LINE SPEED" value={on ? nf(m.mpm, 1) : '0'} unit="m/min" />
    <Pipe kind="material" pts={[[474, 112 + (n - 1) * 36], [500, 112 + (n - 1) * 36], [500, 250], [566, 250]]} w={5} flow={on} arrow />
    <Zone x={552} y={40} w={420} h={304} label="Take-away and cooling" />
    <Conveyor x={566} y={258} len={120} on={on} /><path d="M572 252 L580 244 H668 L676 252 Z" style={{ fill: 'var(--m-eq-3)' }} />
    <text x={626} y={280} textAnchor="middle" style={T(9, 400, MUT)}>take-away and shrink</text>
    <rect x={700} y={228} width={258} height={66} rx="4" style={{ fill: 'url(#m-liquid)', opacity: 0.3 }} /><rect x={700} y={228} width={258} height={66} rx="4" className="m-edge" />
    <Conveyor x={710} y={258} len={238} on={on} /><path d="M716 252 L724 244 H936 L944 252 Z" style={{ fill: 'var(--m-eq-3)' }} />
    {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={724 + i * 28} cy={220} r="2.6" style={{ fill: '#60a5fa' }} />)}
    <Pipe kind="cw" pts={[[960, 120], [840, 120], [840, 212]]} w={4} /><text x={848} y={112} style={T(9.5, 400, MUT)}>cooling water</text>
    <text x={829} y={312} textAnchor="middle" style={T(9, 400, MUT)}>cooling tank · 4 passes</text>
    <VB x={566} y={64} w={118} label="WATER IN" value="21.4" unit="°C" /><VB x={566} y={108} w={118} label="TREAD OUT" value={on ? '31' : '—'} unit="°C" />
    <VB x={700} y={64} w={118} label="SHRINKAGE" value={on ? '2.1' : '—'} unit="%" />
    <Pipe kind="material" pts={[[958, 250], [1000, 250]]} w={5} flow={on} />
    <Zone x={988} y={40} w={276} h={304} label="Weigh, cut and booklet" />
    <Conveyor x={1000} y={258} len={84} on={on} /><rect x={1012} y={268} width={60} height={14} rx="2" className="m-body" /><rect x={1012} y={268} width={60} height={14} rx="2" className="m-edge" />
    <text x={1042} y={298} textAnchor="middle" style={T(9, 400, MUT)}>belt scale</text>
    <path d="M1100 206 L1124 206 L1100 246 Z" style={{ fill: bad ? 'var(--warn)' : 'var(--m-eq-3)', stroke: 'var(--m-edge)' }} /><text x={1112} y={198} textAnchor="middle" style={T(9, 400, MUT)}>cutter</text>
    {[0, 1, 2, 3, 4].map(i => <rect key={i} x={1150} y={268 - i * 8} width={96} height={6} rx="1.5" style={{ fill: 'var(--m-eq-3)' }} />)}<text x={1198} y={298} textAnchor="middle" style={T(9, 400, MUT)}>booklet</text>
    <VB x={1000} y={64} w={124} label="WEIGHT" value={m.weight ? nf(m.weight, 0) : '—'} unit="g/m" tone={m.weight && (m.weight < S.tread.lo || m.weight > S.tread.hi) ? 'warn' : null} />
    <VB x={1132} y={64} w={120} label="SPLICE" value={m.splice != null ? nf(m.splice, 1) : '—'} unit="mm · max 6" tone={bad ? 'warn' : null} />
    <VB x={1000} y={108} w={124} label="CUT LENGTH" value={tread ? nf(P.id === 'SND' ? 3180 : P.id === 'PNE' ? 1960 : 1985, 0) : '—'} unit="mm" /><VB x={1132} y={108} w={120} label="BLADE CHANGED" value={bad ? clock(BLADE) : '06:40'} unit="" tone={bad ? 'warn' : null} />
    {m.note && <Note x={30} y={372} text={`${m.id}: ${m.note} Uniformity machine UF-03 rejects 3.1 % on radial force.`} n={170} />}
    <text x={30} y={404} style={T(9.5, 400, MUT)}>{tread ? `Size ${S.tread.size} · tread weight ${nf(S.tread.lo, 0)} to ${nf(S.tread.hi, 0)} g/m · splice 4 mm, max 6 mm` : m.kind}</text>
  </Mimic>;
}
function CalView({ c, P, m, pick }) {
  const on = m.state === 'run', bad = m.spread > 10, brakes = [1, 2, 3, 4, 5, 6].map(b => ({ b, bar: m.weak === b ? 1.1 : r1(1.9 + ((b * 7 + m.rollM) % 5) * 0.04, 1) }));
  return <Mimic c={c} w={1280} h={460} legend={false}>
    <Zone x={16} y={40} w={340} h={380} label="Creel and let-off · 6 brakes" />
    {brakes.map(({ b, bar }, col) => <g key={b}>{Array.from({ length: 7 }, (_, r) => <circle key={r} cx={44 + col * 50} cy={78 + r * 28} r={9} style={{ fill: 'var(--m-eq)', stroke: m.weak === b ? 'var(--warn)' : 'var(--m-edge)', strokeWidth: m.weak === b ? 1.6 : 1 }} />)}
      <rect x={26 + col * 50} y={290} width={36} height={22} rx="3" style={{ fill: 'var(--bg)', stroke: m.weak === b ? 'var(--warn)' : 'var(--m-eq-3)', strokeWidth: m.weak === b ? 2 : 1 }} />
      <text x={44 + col * 50} y={305} textAnchor="middle" style={T(10, 700, m.weak === b ? 'var(--warn)' : 'var(--m-text)')}>B{b}</text>
      <text x={44 + col * 50} y={330} textAnchor="middle" style={{ ...T(10.5, 650, m.weak === b ? 'var(--warn)' : 'var(--m-text)'), ...NUM }}>{nf(bar, 1)}</text></g>)}
    <text x={30} y={352} style={T(9.5, 400, MUT)}>brake pressure, bar · set 2.0 bar</text>
    {m.weak && <Note x={30} y={378} text={`Brake ${m.weak} is weak: low tension on its cords.`} n={46} />}
    {brakes.map((_, col) => Array.from({ length: 7 }, (_, r) => <line key={col + '-' + r} x1={53 + col * 50} y1={78 + r * 28} x2={392} y2={200 + (col * 7 + r - 21) * 0.9} stroke="var(--m-edge)" strokeWidth=".6" opacity=".35" />))}
    <rect x={386} y={176} width={10} height={48} rx="2" style={{ fill: 'var(--m-eq-3)' }} /><text x={391} y={240} textAnchor="middle" style={T(9, 400, MUT)}>comb</text>
    <Zone x={372} y={40} w={390} h={380} label={`4-roll calender · ${m.id}`} />
    <g onClick={() => pick(m)} style={{ cursor: 'pointer' }}>{[92, 162, 238, 308].map((y, i) => <g key={y}><circle cx={560} cy={y} r={32} style={{ fill: on ? 'color-mix(in srgb, #f59e0b 9%, var(--bg))' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: 1.5 }} />
      <text x={560} y={y - 3} textAnchor="middle" style={T(9, 600, MUT)}>roll {i + 1}</text><text x={560} y={y + 12} textAnchor="middle" style={{ ...T(10.5, 650), ...NUM }}>{m.rollT[i]} °C</text></g>)}</g>
    <Sheet d="M396 200 L528 200 L592 200 L790 200" w={4} />
    <Pipe kind="material" pts={[[700, 130], [620, 130], [596, 130]]} w={4} arrow flow={on} /><text x={700} y={116} textAnchor="end" style={T(9, 400, MUT)}>skim compound · top</text>
    <Pipe kind="material" pts={[[700, 270], [620, 270], [596, 270]]} w={4} arrow flow={on} /><text x={700} y={292} textAnchor="end" style={T(9, 400, MUT)}>skim compound · bottom</text>
    <VB x={388} y={362} w={118} label="SPEED" value={on ? m.mpm : '0'} unit="m/min" /><VB x={514} y={362} w={118} label="CORD" value={m.k === 'steel' ? 'steel' : 'fabric'} unit="" /><VB x={640} y={362} w={112} label="ROLL GAP" value={nf(m.gaugeSpec - 0.06, 2)} unit="mm" />
    <Zone x={778} y={40} w={486} h={380} label="Gauge, cool and wind-up" />
    <rect x={806} y={168} width={36} height={66} rx="3" style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 1.4 }} /><text x={824} y={250} textAnchor="middle" style={T(9, 400, MUT)}>gauge</text>
    {[910, 966, 1022].map(x => <g key={x}><circle cx={x} cy={232} r={24} className="m-body" /><circle cx={x} cy={232} r={24} className="m-edge" /></g>)}<text x={966} y={278} textAnchor="middle" style={T(9, 400, MUT)}>cooling drums</text>
    <Sheet d="M790 200 L886 206 C892 260 930 260 940 232 C944 206 990 204 996 232 C1002 262 1040 262 1046 232 L1124 212" w={4} />
    <circle cx={1170} cy={224} r={50} style={{ fill: 'var(--m-eq-3)', opacity: 0.6 }} /><circle cx={1170} cy={224} r={50} className="m-edge" /><circle cx={1170} cy={224} r={10} className="m-body" />
    <circle cx={1226} cy={318} r={20} className="m-body" /><circle cx={1226} cy={318} r={20} className="m-edge" /><path d="M1210 306 C1190 290 1180 280 1176 274" fill="none" stroke="var(--m-edge)" strokeDasharray="3 3" />
    <text x={1170} y={298} textAnchor="middle" style={T(9, 400, MUT)}>wind-up</text><text x={1226} y={356} textAnchor="middle" style={T(9, 400, MUT)}>liner</text>
    <VB x={790} y={62} w={110} label="GAUGE" value={nf(m.gauge, 3)} unit="mm" /><VB x={906} y={62} w={110} label="CORD ENDS" value={nf(m.ends, 1)} unit="/dm" />
    <VB x={1022} y={62} w={118} label="TENSION SPREAD" value={nf(m.spread, 1)} unit="% · max 6" tone={bad ? 'warn' : null} /><VB x={1146} y={62} w={108} label="ROLL" value={nf(m.rollM, 0)} unit="m" />
    <text x={790} y={410} style={T(9.5, 400, MUT)}>{m.kind} · {m.cord} · {nf(m.endsSpec, 0)} ends/dm · gauge {nf(m.gaugeSpec, 2)} mm</text>
    {m.note && <Note x={790} y={372} text={`${m.id}: ${m.note}`} n={76} />}
  </Mimic>;
}

function Components({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const S = SPEC[P.id];
  const ex = useMemo(() => extruders(P.id), [P]), cal = useMemo(() => calenders(P.id), [P]), bd = useMemo(() => beads(P.id), [P]);
  const [exSel, setEx] = useState(null), [calSel, setCal] = useState(null), [cur, setCur] = useState(null);
  const e = ex.find(x => x.id === exSel) || pick1(ex, x => x.splice > 6), k = cal.find(x => x.id === calSel) || pick1(cal, x => x.spread > 10);
  const [tab, tabs] = useTabs([{ id: 'ex', label: 'Extrusion' }, { id: 'cal', label: 'Calendering' }, { id: 'bead', label: 'Bead' }], 'Select a machine for its line and values');
  const tw = useMemo(() => treadWeight(P.id, e), [P, e]), sp = useMemo(() => spliceTrend(P.id, e), [P, e]), tn = useMemo(() => tensionWidth(P.id, k), [P, k]);
  const treads = ex.filter(x => x.k === 'tread' && x.weight), worstSp = Math.max(...ex.filter(x => x.splice != null).map(x => x.splice)), worstCal = cal.reduce((a, x) => (x.spread > a.spread ? x : a), cal[0]);
  const breaks = useMemo(() => days(NOW, 14).map((t, i) => { const o = { t }; bd.forEach((b, j) => { const r = rng('tyb-wb-' + P.id + b.id + i)(); o[b.id] = i === 13 ? b.breaks : Math.floor(r * 2.4); }); return o; }), [P, bd]);
  const brk = bd.find(b => b.note);
  return <Board meta="Screw speed, die temperature, weight and splice from the extruder PLC · gauge, cord ends and tension from the calender">
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Extruders running', value: `${ex.filter(x => x.state === 'run').length} / ${ex.length}`, sub: `${treads.length} on tread now` },
      { label: 'Tread weight', value: treads[0] ? nf(treads[0].weight, 0) : '—', unit: 'g/m', sub: `${treads[0]?.id || ''} · band ${nf(S.tread.lo, 0)} to ${nf(S.tread.hi, 0)}` },
      { label: 'Longest splice', value: nf(worstSp, 1), unit: 'mm', sub: 'max 6 mm', good: worstSp > 6 ? false : null, d: worstSp > 6 ? 'Over max' : null, up: true },
      { label: 'Cord tension spread', value: nf(worstCal.spread, 1), unit: '%', sub: `${worstCal.id} · max 6 %`, good: worstCal.spread > 6 ? false : null, d: worstCal.spread > 6 ? 'Uneven' : null, up: true },
      { label: 'Cord ends', value: nf(cal[0].ends, 1), unit: '/dm', sub: `${cal[0].id} · spec ${cal[0].endsSpec} ± 1.5` },
      { label: 'Bead lines running', value: `${bd.filter(b => b.state === 'run').length} / ${bd.length}`, sub: brk ? `${brk.id} wire break` : `${nf(bd.reduce((s, b) => s + b.perH, 0), 0)} rings each hour`, good: brk ? false : null, d: brk ? 'Stopped' : null, up: true }]} />
    {tab === 'ex' && <>
      <Card><Chips label="Extruder" single items={chipsOf(ex)} value={[e.id]} onChange={v => setEx(v[0])} /></Card>
      <Card title={`Extrusion line · ${P.name} · ${e.id}`} sub={`${e.kind} · screws, die head, take-away, cooling tank, scale and cutter`}><ExtView c={c} P={P} m={e} pick={setCur} /></Card>
      {e.k === 'tread' ? <div style={g2}>
        <Card title={`${e.id} · tread weight · 8 hours`} sub={`g/m each 5 min · band ${nf(S.tread.lo, 0)} to ${nf(S.tread.hi, 0)} g/m`} actions={<Leg items={[['Weight', p.main], ['Limits', 'var(--bad)', 1]]} />}>
          <Chart data={tw} series={[{ key: 'v', name: 'Weight' }]} unit="g/m" dec={0} refs={[{ y: S.tread.lo, label: nf(S.tread.lo, 0), color: 'var(--bad)' }, { y: S.tread.hi, label: nf(S.tread.hi, 0), color: 'var(--bad)' }]} xGap={50} height={240} /></Card>
        <Card title={`${e.id} · tread splice length · 8 hours`} sub="mm of overlap at the cut · target 4 mm, max 6 mm" actions={<Leg items={[['Splice', p.main], ['Max', 'var(--bad)', 1]]} />}>
          <Chart data={sp} series={[{ key: 'v', name: 'Splice' }]} unit="mm" dec={1} yDomain={[0, 12]} refs={[{ y: 6, label: 'Max 6 mm', color: 'var(--bad)' }, { y: 4, label: 'Target 4 mm' }]}
            xRefs={e.splice > 6 ? [{ x: clock(BLADE), label: 'Blade change 09:10' }] : []} height={240} /></Card>
      </div> : <Card title={`${e.id} · ${e.kind}`} sub="no tread on this extruder"><div className="ppx-note">Weight and splice charts are for the tread extruders. Select a tread extruder above.</div></Card>}
      <Card title={`Extruders · ${P.name}`} sub="select a row">
        <Grid rows={ex} onPick={setCur} on={x => x.id === e.id} cols={[{ label: 'Extruder', f: x => idB(x.id) }, { label: 'Kind', f: x => x.kind }, { label: 'State', f: stTag }, { label: 'Speed', n: 1, f: x => (x.mpm ? `${nf(x.mpm, 1)} m/min` : '—') },
          { label: 'Die temp', n: 1, f: x => (x.die ? `${x.die} °C` : '—') }, { label: 'Weight', n: 1, f: x => (x.weight ? `${nf(x.weight, 0)} g/m` : '—') }, { label: 'Splice', n: 1, f: x => (x.splice != null ? `${nf(x.splice, 1)} mm` : '—'), cls: x => (x.splice > 6 ? 'warn' : '') },
          { label: 'Note', f: x => x.note || '—', cls: x => (x.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card>
      {e.splice > 6 && <Finding agent="Vision Quality Agent" lines={['The tread cutter on EX-01 makes a 9 mm splice since the blade change at 09:10. The target is 4 mm.', 'The heavy splice gives a radial force peak. UF-03 rejects 3.1 % against 1.2 %, all on size 205/55 R16 from EX-01.']}
        facts={[['Splice', '9 mm · max 6 mm', 'bad'], ['Radial force rejects', '3.1 % · normal 1.2 %'], ['Since', `${clock(BLADE)} · ${fmtDur(NOW_MIN - BLADE)}`]]} actions={['Set the cutter back to 4 mm', 'Grade the tyres of the last 5 hours again']} />}</>}
    {tab === 'cal' && <>
      {cal.length > 1 && <Card><Chips label="Calender" single items={chipsOf(cal)} value={[k.id]} onChange={v => setCal(v[0])} /></Card>}
      <Card title={`Calender line · ${P.name} · ${k.id}`} sub={`${k.kind} · creel and let-off brakes, 4-roll calender, gauge, cooling drums and wind-up`}><CalView c={c} P={P} m={k} pick={setCur} /></Card>
      <div style={g21}>
        <Card title={`${k.id} · cord tension across the width`} sub="cN at 24 places · 4 places for each let-off brake · grey line is the mean" actions={<Leg items={[['Tension', p.main], ['Low', 'var(--warn)'], ['Mean', p.base, 1]]} />}>
          <Chart data={tn} series={[{ key: 'v', name: 'Tension', type: 'bar' }, { key: 'mean', name: 'Mean', color: p.base, dash: '4 3', width: 1.5 }]} unit="cN" dec={0} barSize={22}
            yDomain={[Math.round(tn[0].mean * 0.82), Math.round(tn[0].mean * 1.1)]} colorFn={d => (d.v < d.mean * 0.95 ? 'var(--warn)' : undefined)} height={250} /></Card>
        <Card title="Calenders" sub="select a row">
          <Grid rows={cal} onPick={setCur} on={x => x.id === k.id} cols={[{ label: 'Calender', f: x => idB(x.id) }, { label: 'State', f: stTag }, { label: 'Gauge', n: 1, f: x => `${nf(x.gauge, 3)} mm` },
            { label: 'Ends', n: 1, f: x => nf(x.ends, 1) }, { label: 'Spread', n: 1, f: x => `${nf(x.spread, 1)} %`, cls: x => (x.spread > 6 ? 'warn' : '') }]} /></Card>
      </div>
      {k.weak ? <Finding agent="Vision Quality Agent" lines={[`Cord tension spread on ${k.id} is 14 % across the width against 6 %. The low places are the cords of let-off brake 3.`, 'X-ray XR-02 rejects 4.2 % of the TBR tyres on belt cord spacing. All the rejects have belts from CAL-02 rolls of the last shift.']}
        facts={[['Tension spread', '14 % · max 6 %', 'bad'], ['Brake 3 pressure', '1.1 bar · set 2.0 bar'], ['Green tyres on hold', '96']]} actions={['Check let-off brake 3 before the next roll', 'Hold the rolls of the last shift']} />
        : <Finding agent="Vision Quality Agent" lines={[`Cord tension on ${k.id} is even across the width: spread ${nf(k.spread, 1)} % against the 6 % limit.`, 'Gauge and cord ends are in the band. No X-ray reject traces to this calender this week.']}
          facts={[['Tension spread', `${nf(k.spread, 1)} %`], ['Gauge', `${nf(k.gauge, 3)} mm`]]} actions={['Send the shift report']} />}</>}
    {tab === 'bead' && <>
      <div style={g2}>
        <Card title="Bead rings each hour by line" sub={`${P.name} · rings now against the line rate`}>
          <Rows data={bd.map(b => ({ name: b.id, v: b.perH }))} unit="rings" dec={0} yWidth={70} height={220} refs={[{ x: S.beadH, label: 'Line rate' }]} /></Card>
        <Card title="Wire breaks · 14 days" sub="breaks each day, all bead lines" actions={<Leg items={bd.map((b, i) => [b.id, p.tone(i)])} />}>
          <Chart data={breaks} x="t" time series={bd.map((b, i) => ({ key: b.id, name: b.id, type: 'bar', stack: 's', color: p.tone(i) }))} unit="breaks" dec={0} height={220} /></Card>
      </div>
      <Card title={`Bead lines · ${P.name}`} sub="wire, apex, rings and buffer stock · select a row">
        <Grid rows={bd} onPick={setCur} cols={[{ label: 'Line', f: x => idB(x.id) }, { label: 'State', f: stTag }, { label: 'In state', n: 1, f: x => fmtDur(x.since), cls: x => (x.state === 'stop' && x.note ? 'warn' : '') }, { label: 'Wire', f: x => x.wire }, { label: 'Apex', f: x => x.apex },
          { label: 'Rings/h', n: 1, f: x => (x.perH ? nf(x.perH, 0) : '—') }, { label: 'Today', n: 1, f: x => nf(x.today, 0) }, { label: 'Breaks today', n: 1, f: x => x.breaks, cls: x => (x.breaks > 2 ? 'warn' : '') },
          { label: 'Buffer', n: 1, f: x => `${x.stock} min`, cls: x => (x.stock < 60 ? 'warn' : '') }, { label: 'Note', f: x => x.note || '—', cls: x => (x.note ? 'warn' : 'mut'), wrap: 1 }]} /></Card>
      {brk ? <Finding agent="Production Agent" lines={[`${brk.id} stopped on a bead wire break ${fmtDur(brk.since)} ago. Building machine TBM-17 waits for beads.`, 'The bead buffer of the line is 46 min. BD-01 runs at full rate and covers half of the need.']}
        facts={[['Line down', `${brk.id} · ${fmtDur(brk.since)}`, 'bad'], ['Breaks today', `${brk.breaks}`], ['Building machine waiting', 'TBM-17']]} actions={['Send the fitter to BD-02', 'Check the wire spool for kinks']} />
        : <Finding agent="Production Agent" lines={[`The bead lines of ${P.name} make ${nf(bd.reduce((s, b) => s + b.perH, 0), 0)} rings each hour. The buffer covers more than one hour on each line.`, 'Wire breaks are under 2 a day on each line.']}
          facts={[['Rings each hour', nf(bd.reduce((s, b) => s + b.perH, 0), 0)], ['Lowest buffer', `${Math.min(...bd.map(b => b.stock))} min`]]} actions={['Send the shift report']} />}</>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={cur.type === 'extruder' ? [['Kind', cur.kind], ['Splice', cur.splice != null ? `${nf(cur.splice, 1)} mm` : '—'], ['Weight', cur.weight ? `${nf(cur.weight, 0)} g/m` : '—']]
      : cur.type === 'calender' ? [['Cord', cur.cord], ['Tension spread', `${nf(cur.spread, 1)} %`], ['Cord ends', `${nf(cur.ends, 1)} /dm`]] : [['Wire', cur.wire], ['Apex', cur.apex], ['Rings today', nf(cur.today, 0)]]} />}
  </Board>;
}

/* ================================================================ 3 · Curing presses ================================================================ */
const HCSS = `
.tyb-hall { display: grid; gap: 4px; }
.tyb-row { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 8px; align-items: center; font-size: 11px; color: var(--muted); }
.tyb-cells { display: grid; grid-template-columns: repeat(20, minmax(0, 1fr)); gap: 3px; }
.tyb-p { height: 24px; border: 1px solid var(--line); border-radius: 4px; font-size: 9.5px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-2); font-variant-numeric: tabular-nums; padding: 0; min-width: 0; }
.tyb-p.flag { border: 2px solid var(--warn); color: var(--text); font-weight: 650; } .tyb-p.trip { color: var(--bad); font-weight: 650; }
.tyb-p.on { outline: 2px solid var(--brand); outline-offset: 1px; } .tyb-p:hover { border-color: var(--line-2); }
.tyb-leg { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 11.5px; color: var(--muted); } .tyb-leg i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 5px; }
`;
const tileBg = m => (m.sev === 'warn' ? 'var(--warn-soft)' : `color-mix(in srgb, ${STATE_COL[m.state]} ${m.state === 'run' ? 16 : 26}%, var(--bg))`);

function PressView({ c, P, m }) {
  const C = SPEC[P.id].cure, on = m.state === 'run', ph = m.step, st = on && ph === 'Steam', n2 = on && ph === 'Nitrogen', ex = on && (ph === 'Exhaust' || ph === 'Vacuum and open');
  const curve = cureCurve(P.id, m), at = on ? curve.reduce((a, x) => (Math.abs(x.t - m.el) < Math.abs(a.t - m.el) ? x : a), curve[0]) : null;
  return <Mimic c={c} w={1280} h={460} legend={false}>
    <Zone x={16} y={40} w={300} h={380} label="Utility headers" />
    <Pipe kind="steam" pts={[[30, 90], [300, 90], [300, 120]]} speed={1.2} /><text x={34} y={80} style={T(10, 700)}>STEAM · {C.steamP + 1} bar</text>
    <Pipe kind="gas" pts={[[30, 160], [300, 160]]} flow={n2} /><text x={34} y={150} style={T(10, 700)}>NITROGEN · {C.n2P + 2} bar</text>
    <Pipe kind="condensate" pts={[[300, 340], [30, 340]]} flow={on} /><text x={34} y={330} style={T(10, 700)}>CONDENSATE RETURN</text>
    <VB x={34} y={196} w={124} label="STEAM HEADER" value={C.steamP + 1} unit="bar" /><VB x={166} y={196} w={124} label="N₂ PURITY" value={P.id === 'CHN' ? '99.2' : '99.6'} unit="%" tone={P.id === 'CHN' ? 'warn' : null} />
    <VB x={34} y={240} w={124} label="RETURN" value={P.id === 'CHN' ? '52' : '71'} unit="%" tone={P.id === 'CHN' ? 'warn' : null} /><VB x={166} y={240} w={124} label="PRESS ROW" value={m.row} unit={`of ${Math.ceil(P.press / 20)}`} />
    <Zone x={332} y={40} w={300} h={380} label="Valves" />
    <Pipe kind="steam" pts={[[300, 120], [440, 120], [600, 120], [600, 210], [690, 210]]} flow={st} /><Valve x={440} y={120} open={st} control /><text x={440} y={146} textAnchor="middle" style={T(9.5, 600, st ? 'var(--m-text)' : MUT)}>steam in · {st ? 'open' : 'shut'}</text>
    <Pipe kind="gas" pts={[[300, 160], [300, 250], [440, 250], [690, 250]]} flow={n2} /><Valve x={440} y={250} open={n2} control /><text x={440} y={276} textAnchor="middle" style={T(9.5, 600, n2 ? 'var(--m-text)' : MUT)}>nitrogen in · {n2 ? 'open' : 'shut'}</text>
    <Pipe kind="condensate" pts={[[690, 290], [560, 290], [560, 340], [300, 340]]} flow={on} /><Valve x={500} y={340} open={on} /><text x={500} y={366} textAnchor="middle" style={T(9.5, 600, MUT)}>drain · steam trap</text>
    <rect x={586} y={284} width={20} height={12} rx="2" className="m-body" />
    <Pipe kind="steam" pts={[[690, 310], [620, 310], [620, 400], [372, 400]]} flow={ex} w={4} /><Valve x={460} y={400} open={ex} /><text x={500} y={392} style={T(9.5, 600, MUT)}>exhaust and vacuum · {ex ? 'open' : 'shut'}</text>
    <Zone x={648} y={40} w={340} h={380} label={`Curing press · ${m.id}`} />
    <rect x={672} y={60} width={292} height={340} rx="6" style={{ fill: 'none', stroke: stroke(m), strokeWidth: 1.6 }} />
    <rect x={690} y={78} width={256} height={18} rx="3" style={{ fill: on ? 'color-mix(in srgb, #f59e0b 28%, var(--bg))' : 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} /><text x={818} y={91} textAnchor="middle" style={T(9, 600)}>top platen · {on ? nf(m.platen, 1) : '—'} °C</text>
    <path d="M700 96 H936 V150 Q936 170 900 172 H736 Q700 170 700 150 Z" className="m-body" /><path d="M700 96 H936 V150 Q936 170 900 172 H736 Q700 170 700 150 Z" className="m-edge" />
    <text x={818} y={128} textAnchor="middle" style={T(9.5, 400, MUT)}>top mould half</text>
    <path d="M700 330 H936 V276 Q936 256 900 254 H736 Q700 256 700 276 Z" className="m-body" /><path d="M700 330 H936 V276 Q936 256 900 254 H736 Q700 256 700 276 Z" className="m-edge" />
    <text x={818} y={302} textAnchor="middle" style={T(9.5, 400, MUT)}>bottom mould half</text>
    <rect x={690} y={330} width={256} height={18} rx="3" style={{ fill: on ? 'color-mix(in srgb, #f59e0b 28%, var(--bg))' : 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} /><text x={818} y={343} textAnchor="middle" style={T(9, 600)}>bottom platen</text>
    {[722, 914].map(x => <g key={x}><ellipse cx={x} cy={213} rx={22} ry={33} style={{ fill: 'var(--m-eq-3)', stroke: 'var(--m-edge)' }} /></g>)}
    <rect x={752} y={188} width={132} height={50} rx="25" style={{ fill: on ? 'color-mix(in srgb, var(--brand) 14%, var(--bg))' : 'var(--m-eq-2)', stroke: m.leak ? 'var(--warn)' : 'var(--m-edge)', strokeWidth: m.leak ? 2.2 : 1.4, strokeDasharray: m.leak ? '5 3' : undefined }} />
    <text x={818} y={210} textAnchor="middle" style={T(10, 650, m.leak ? 'var(--warn)' : 'var(--m-text)')}>bladder</text><text x={818} y={225} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>{m.used} of {m.life} cures</text>
    <text x={722} y={216} textAnchor="middle" style={T(9, 600)}>tyre</text>
    <line x1={818} y1={238} x2={818} y2={262} stroke="var(--m-edge)" strokeWidth="3" /><line x1={818} y1={348} x2={818} y2={370} stroke="var(--m-edge)" strokeWidth="3" /><text x={826} y={380} style={T(9, 400, MUT)}>centre post</text>
    <Pipe kind="steam" pts={[[690, 210], [700, 210]]} flow={false} w={3} />
    <Zone x={1004} y={40} w={260} h={380} label="Cure now" />
    <VB x={1016} y={60} w={116} label="STEP" value={on ? ph : STATES[m.state]} unit="" tone={!on ? null : null} /><VB x={1138} y={60} w={116} label="CURE TIME" value={on ? nf(m.el, 1) : '—'} unit={`of ${P.cure} min`} />
    <VB x={1016} y={102} w={116} label="BLADDER" value={on ? nf(at.p, 1) : '—'} unit="bar" tone={m.leak ? 'warn' : null} /><VB x={1138} y={102} w={116} label="INSIDE" value={on ? nf(at.T, 0) : '—'} unit="°C" />
    <VB x={1016} y={144} w={116} label="STEAM / CURE" value={m.steam ? nf(m.steam, 1) : '—'} unit="kg" tone={m.leak ? 'warn' : null} /><VB x={1138} y={144} w={116} label="N₂ / CURE" value={m.n2 ? nf(m.n2, 2) : '—'} unit="Nm³" />
    <User x={1016} y={192} w={238} h={196} title="Press" sub={C.size} tone={m.leak ? 'warn' : null}
      rows={[['Bladder', `${m.used} of ${m.life} cures`, m.lifePct >= 90 ? 'warn' : ''], ['Pressure fall in a cure', `${nf(m.drop, 2)} bar`, m.drop > 0.3 ? 'warn' : ''], ['Cures today', m.today], ['Platen', on ? `${nf(m.platen, 1)} °C` : '—'], ['Recipe', `${P.cure} min · ${C.platen} °C`], ['State', STATES[m.state], m.state === 'run' ? '' : 'warn']]} />
    {m.note && <Note x={30} y={446} text={`${m.id}: ${m.note}`} n={150} />}
  </Mimic>;
}

function Curing({ c }) {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const C = SPEC[P.id].cure;
  const list = useMemo(() => presses(P.id), [P]); const [sel, setSel] = useState(null); const [cur, setCur] = useState(null);
  const m = list.find(x => x.id === sel) || pick1(list, x => x.leak || x.sev === 'warn');
  const [tab, tabs] = useTabs([{ id: 'hall', label: 'Press hall' }, { id: 'prof', label: 'Cure profile' }, { id: 'bl', label: 'Bladders' }, { id: 'sn', label: 'Steam and nitrogen' }], 'Select a press for its cure and values');
  const run = list.filter(x => x.state === 'run'), rows = Math.ceil(list.length / 20), stAvg = avg(run, 'steam'), n2Avg = avg(run, 'n2');
  const due = list.filter(x => x.lifePct >= 90 || x.drop > 0.3).sort((a, b) => b.lifePct - a.lifePct), leaks = list.filter(x => x.drop > 0.3);
  const curve = useMemo(() => cureCurve(P.id, m), [P, m]), ph = phases(P.id);
  const nm = t => curve.reduce((a, x) => (Math.abs(x.t - t) < Math.abs(a.t - t) ? x : a), curve[0]).name;
  const bands = ph.filter((_, i) => i % 2 === 1).map(([n, a, b]) => ({ x1: nm(a), x2: nm(b), label: n.toLowerCase(), opacity: 0.06 }));
  const byRow = Array.from({ length: rows }, (_, i) => { const l = run.filter(x => x.row === i + 1); return { name: `Row ${i + 1}`, v: r1(avg(l, 'steam'), 1), n: r1(avg(l, 'n2'), 2) }; });
  const rowList = list.filter(x => x.row === m.row), rowAvg = avg(rowList.filter(x => x.steam && !x.leak), 'steam');
  const ramp = useMemo(() => steamRamp(P.id, m), [P, m]);
  const bandsLife = [[0, 50], [50, 70], [70, 80], [80, 90], [90, 100]].map(([a, b]) => ({ name: `${a}–${b} %`, v: list.filter(x => x.lifePct >= a && x.lifePct < b).length, hi: a >= 90 }));
  const hall = <Card title={`Press hall · ${P.name} · ${list.length} presses`} sub="one tile is one press, coloured by state · amber outline: an agent finding"
    actions={<div className="tyb-leg">{['run', 'chg', 'stop', 'pm', 'idle'].map(k => <span key={k}><i style={{ background: STATE_COL[k] }} />{STATES[k]}</span>)}</div>}>
    <div className="tyb-hall">{Array.from({ length: rows }, (_, i) => <div key={i} className="tyb-row"><span>Row {i + 1}</span><div className="tyb-cells">{list.filter(x => x.row === i + 1).map(x =>
      <button key={x.id} className={`tyb-p ${x.sev ? 'flag' : ''} ${x.id === m.id ? 'on' : ''}`} style={{ background: tileBg(x) }} title={`${x.id} · ${STATES[x.state]} for ${fmtDur(x.since)}${x.note ? ' · ' + x.note : ''}`} onClick={() => setSel(x.id)}>{x.n}</button>)}</div></div>)}</div></Card>;
  const finding = m.leak ? { agent: 'Curing Agent', lines: ['CP-114 uses 24.8 kg of steam for each cure, 18 % over the press average. Bladder pressure falls 0.6 bar in the nitrogen step: the bladder leaks.', 'The bladder has 412 cures against a life of 450. The next mould change is in 2 h 40 min.'],
    facts: [['Steam for each cure', '24.8 kg · average 21.0 kg', 'bad'], ['Pressure fall in a cure', '0.6 bar · max 0.3 bar'], ['Bladder life', '412 of 450 cures']], actions: ['Change the bladder at the next mould change', 'Hold the tyres of CP-114 for a cure check'] }
    : { agent: 'Curing Agent', lines: [`${m.id} cures in ${P.cure} min at ${C.platen} °C. Bladder pressure holds within ${nf(m.drop, 2)} bar in the cure.`, `${due.length} presses of ${P.name} reach 90 % of bladder life this week. Plan the changes with the mould changes.`],
      facts: [['Steam for each cure', m.steam ? `${nf(m.steam, 1)} kg` : '—'], ['Bladders due', `${due.length}`]], actions: ['Plan the bladder changes', 'Send to the curing head'] };
  return <Board meta="Platen temperature, bladder pressure and cure steps from the press PLC · steam and nitrogen from the row meters"><style>{HCSS}</style>
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Presses curing', value: `${run.length} / ${list.length}`, sub: `${list.filter(x => x.state === 'chg').length} on mould change` }, { label: 'Cure time', value: nf(P.cure, 1), unit: 'min', sub: `${C.size.split(' · ')[0]} at ${C.platen} °C` },
      { label: 'Steam for each cure', value: nf(stAvg, 1), unit: 'kg', sub: `best row ${nf(Math.min(...byRow.map(r => r.v)), 1)} kg` }, { label: 'Nitrogen for each cure', value: nf(n2Avg, 2), unit: 'Nm³', sub: P.id === 'CHN' ? 'purity 99.2 % · N2-02 low' : 'purity 99.6 %' },
      { label: 'Bladders due', value: due.length, sub: '90 % of life or leak', good: due.length ? false : null, d: due.length ? 'Plan' : null, up: true },
      { label: 'Bladder leaks', value: leaks.length, sub: leaks.length ? leaks.map(x => x.id).join(', ') : 'none found', good: leaks.length ? false : null, d: leaks.length ? 'Act' : null, up: true }]} />
    {tab === 'hall' && <>
      {hall}
      <Card title={`Process view · ${m.id} · row ${m.row}`} sub="steam, nitrogen and condensate lines with the valves of the step now · mould halves and bladder"><PressView c={c} P={P} m={m} /></Card>
      <Finding {...finding} /></>}
    {tab === 'prof' && <>
      <Card><Chips label="Press" single items={chipsOf([...new Map([m, ...list.filter(x => x.sev), ...run.slice(0, 7)].map(x => [x.id, x])).values()])} value={[m.id]} onChange={v => setSel(v[0])} /></Card>
      <div style={g2}>
        <Card title={`${m.id} · bladder pressure · one cure`} sub={`bar against the recipe · ${P.cure} min · shaded: steam and exhaust`} actions={<Leg items={[['This cure', p.main], ['Recipe', p.base, 1]]} />}>
          <Chart data={curve} series={[{ key: 'rp', name: 'Recipe', color: p.base, dash: '4 3', width: 1.5 }, { key: 'p', name: 'This cure' }]} unit="bar" dec={1} bands={bands} xGap={30} height={260} /></Card>
        <Card title={`${m.id} · temperatures · one cure`} sub="°C inside the bladder against the recipe, and the platen" actions={<Leg items={[['Inside', p.main], ['Recipe', p.base, 1], ['Platen', p.soft]]} />}>
          <Chart data={curve} series={[{ key: 'rT', name: 'Recipe inside', color: p.base, dash: '4 3', width: 1.5 }, { key: 'plat', name: 'Platen', color: p.soft, width: 1.6 }, { key: 'T', name: 'Inside' }]} unit="°C" dec={0} bands={bands} yDomain={[100, 210]} xGap={30} height={260} /></Card>
      </div>
      <div style={g21}>
        <Card title="Cure steps" sub={`${m.id} · recipe ${P.cure} min`}>
          <Grid rows={ph.map(([n, a, b]) => { const pts = curve.filter(x => x.step === n); return { n, a, b, rp: pts.length ? avg(pts, 'rp') : 0, p: pts.length ? Math.min(...pts.map(x => x.p)) : 0, T: pts.length ? Math.max(...pts.map(x => x.T)) : 0 }; })}
            cols={[{ label: 'Step', f: s => idB(s.n) }, { label: 'From', n: 1, f: s => `${nf(s.a, 1)} min` }, { label: 'To', n: 1, f: s => `${nf(s.b, 1)} min` }, { label: 'Recipe pressure', n: 1, f: s => `${nf(s.rp, 1)} bar` },
              { label: 'Lowest pressure', n: 1, f: s => `${nf(s.p, 1)} bar`, cls: s => ((s.n === 'Steam' || s.n === 'Nitrogen') && s.rp - s.p > 0.3 ? 'warn' : '') }, { label: 'Highest inside', n: 1, f: s => `${nf(s.T, 0)} °C` }]} /></Card>
        <Finding {...finding} />
      </div></>}
    {tab === 'bl' && <>
      <div style={g2}>
        <Card title="Bladder life used · the 15 highest" sub={`% of ${C.life} cures`}>
          <Rows data={[...list].sort((a, b) => b.lifePct - a.lifePct).slice(0, 15).map(x => ({ name: x.id, v: x.lifePct, leak: x.drop > 0.3 }))} unit="%" dec={0} yWidth={64} height={300}
            refs={[{ x: 90, label: 'Plan change 90 %' }]} colorFn={d => (d.leak ? 'var(--warn)' : d.v >= 90 ? 'var(--warn)' : undefined)} /></Card>
        <Card title="Presses by bladder life" sub="count of presses in each band of life used">
          <Chart data={bandsLife} series={[{ key: 'v', name: 'Presses', type: 'bar' }]} unit="presses" dec={0} colorFn={d => (d.hi ? 'var(--warn)' : undefined)} height={300} /></Card>
      </div>
      <Card title="Bladders to change" sub="at 90 % of life or a pressure fall over 0.3 bar · change at the next mould change">
        <Grid rows={due} onPick={x => setSel(x.id)} max={20} cols={[{ label: 'Press', f: x => idB(x.id) }, { label: 'Row', n: 1, f: x => x.row }, { label: 'State', f: stTag }, { label: 'Cures', n: 1, f: x => `${x.used} of ${x.life}` },
          { label: 'Life used', n: 1, f: x => <Bar v={x.lifePct} max={100} text={`${x.lifePct} %`} color={x.lifePct >= 90 || x.drop > 0.3 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Pressure fall', n: 1, f: x => `${nf(x.drop, 2)} bar`, cls: x => (x.drop > 0.3 ? 'warn' : '') },
          { label: 'Cures left', n: 1, f: x => Math.max(0, x.life - x.used) }, { label: 'Reason', f: x => (x.drop > 0.3 ? 'Leak · change at the next mould change' : 'Life'), cls: x => (x.drop > 0.3 ? 'warn' : 'mut') }]} /></Card></>}
    {tab === 'sn' && <>
      <div style={g2}>
        <Card title="Steam for each cure by press row" sub="kg · average of the running presses" actions={<Leg items={[['Steam', p.main]]} />}>
          <Rows data={byRow} unit="kg" dec={1} yWidth={64} height={Math.max(220, rows * 24)} refs={[{ x: r1(stAvg, 1), label: 'Average' }]} /></Card>
        <Card title={`Row ${m.row} · steam for each cure by press`} sub={`kg · row average ${nf(rowAvg, 1)} kg`} actions={<Leg items={[['Steam', p.main], ['Over 10 %', 'var(--warn)']]} />}>
          <Chart data={rowList.map(x => ({ name: String(x.n), v: x.steam || 0 }))} series={[{ key: 'v', name: 'Steam', type: 'bar' }]} unit="kg" dec={1} barSize={18} refs={[{ y: r1(rowAvg, 1), label: 'Row average' }]}
            colorFn={d => (d.v > rowAvg * 1.1 ? 'var(--warn)' : undefined)} height={Math.max(220, rows * 24)} /></Card>
      </div>
      <div style={g2}>
        <Card title={`${m.id} · steam for each cure · 30 hours`} sub="kg against the row average" actions={<Leg items={[[m.id, p.main], ['Row average', p.base]]} />}>
          <Chart data={ramp} series={[{ key: 'row', name: 'Row average', color: p.base, width: 1.6 }, { key: 'v', name: m.id }]} unit="kg" dec={1} xGap={50} height={240} /></Card>
        <Card title="Nitrogen for each cure by press row" sub="Nm³ · average of the running presses">
          <Rows data={byRow.map(r => ({ name: r.name, v: r.n }))} unit="Nm³" dec={2} yWidth={64} height={240} refs={[{ x: r1(n2Avg, 2), label: 'Average' }]} /></Card>
      </div>
      <Finding {...finding} /></>}
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} />}
  </Board>;
}


/** Scatter with a fixed y range (the kit Dots starts the y axis at zero). groups: [{ name, data: [{ name, x, y }], color }] */
function Scatter2({ groups, xName, yName, xUnit, yUnit, xDomain, yDomain, refs = [], yRefs = [], height = 280 }) {
  const p = useTones();
  return <ResponsiveContainer width="100%" height={height}>
    <ScatterChart margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
      <CartesianGrid stroke={p.grid} />
      <XAxis type="number" dataKey="x" domain={xDomain} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11} tickFormatter={v => nf(v, 0)} />
      <YAxis type="number" dataKey="y" domain={yDomain} stroke={p.axis} tickLine={false} axisLine={false} width={40} fontSize={11} tickFormatter={v => nf(v, 0)} />
      <Tooltip cursor={{ stroke: p.axis, strokeDasharray: '2 2' }} content={({ active, payload }) => { if (!active || !payload?.length) return null; const d = payload[0].payload;
        return <div className="tt"><div style={{ fontWeight: 600, marginBottom: 2 }}>{d.name}</div><div className="num">{xName}: {nf(d.x, 1)} {xUnit}</div><div className="num">{yName}: {nf(d.y, 1)} {yUnit}</div></div>; }} />
      {refs.map((r, i) => <ReferenceLine key={i} x={r.x} stroke={r.color || p.axis} strokeDasharray="4 3" label={{ value: r.label, position: 'insideTopLeft', fontSize: 10.5, fill: r.color || p.axis }} />)}
      {yRefs.map((r, i) => <ReferenceLine key={'y' + i} y={r.y} stroke={r.color || p.axis} strokeDasharray="4 3" label={{ value: r.label, position: 'insideBottomRight', fontSize: 10.5, fill: r.color || p.axis }} />)}
      {groups.map(g => <Scatter key={g.name} name={g.name} data={g.data} fill={g.color} stroke={p.bg} strokeWidth={1} isAnimationActive={false} />)}
    </ScatterChart>
  </ResponsiveContainer>;
}

/* ================================================================ 4 · Compound quality ================================================================ */
function CompoundQuality() {
  const p = useTones(); const [P, , fb] = usePlantOr('CHN'); const S = SPEC[P.id];
  const bs = useMemo(() => qBatches(P.id), [P]), wt = useMemo(() => waterTrend(P.id), [P]);
  const [tab, tabs] = useTabs([{ id: 'mr', label: 'Mooney and rheometer' }, { id: 'cc', label: 'Control chart' }, { id: 'link', label: 'Link to the mixer' }], 'Final batch · Mooney ML 1+4 at 100 °C · rheometer MDR at 160 °C');
  const last = bs[bs.length - 1], hold = bs.filter(b => b.hold), story = P.id === 'CHN', first = bs.find(b => b.after);
  const rheo = useMemo(() => rheoCurve(last), [last]);
  const mean = avg(bs.slice(0, 31), 'ml');
  const finding = story ? { agent: 'Compound Quality Agent', lines: ['Mooney of the last 9 batches of MX-01 rose from 58 to 63 MU. The dump temperature rose from 116 to 124 °C in the same batches.', `Batch-off and jacket water are 4 °C warm since chiller CH-02 stopped at 11:20. The scorch time ts2 fell to ${nf(last.ts2, 2)} min against a minimum of 1.6 min.`],
    facts: [['Mooney', '63 MU · limit 64 MU', 'bad'], ['Scorch time ts2', `${nf(last.ts2, 2)} min · min 1.6`], ['Batches on hold', `${hold.length}`]], actions: ['Hold the last 9 batches', 'Set dump to 114 °C for 6 batches', 'Move batch-off water to CH-01'] }
    : { agent: 'Compound Quality Agent', lines: [`The final batches of ${P.name} are in the window: Mooney ${nf(Math.min(...bs.map(b => b.ml)), 1)} to ${nf(Math.max(...bs.map(b => b.ml)), 1)} MU against 52 to 64 MU.`, hold.length ? `${hold.length} batch is on hold: it was in MX-03 at the trip.` : 'No batch is on hold.'],
      facts: [['Pass first time', `${nf(((bs.length - hold.length) / bs.length) * 100, 1)} %`], ['Batches on hold', `${hold.length}`]], actions: ['Send the shift summary'] };
  const lim = (v, lo, hi) => (v < lo || v > hi ? 'bad' : v < lo + (hi - lo) * 0.1 || v > hi - (hi - lo) * 0.1 ? 'warn' : '');
  return <Board meta="Mooney and rheometer from the compound lab · dump temperature from the mixer PLC · water from the utility meters">
    {tabs}<Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Batches tested', value: bs.length, sub: `last ${Math.round((bs.length * 16) / 60)} hours · ${S.compF[0].split(' · ')[0]}` },
      { label: 'Mooney last batch', value: nf(last.ml, 1), unit: 'MU', sub: 'window 52 to 64 MU', good: last.ml > 62 ? false : null, d: last.ml > 62 ? 'Near limit' : null, up: true },
      { label: 'Scorch time ts2', value: nf(last.ts2, 2), unit: 'min', sub: 'minimum 1.6 min', good: last.ts2 < 1.75 ? false : null, d: last.ts2 < 1.75 ? 'Short' : null, up: false },
      { label: 'Cure time t90', value: nf(last.t90, 2), unit: 'min', sub: 'window 6.5 to 8.5 min' }, { label: 'Dump temperature', value: nf(last.dump, 1), unit: '°C', sub: `${last.mixer} · limit ${S.limF} °C`, good: last.dump > S.limF ? false : null, d: last.dump > S.limF ? 'Hot' : null, up: true },
      { label: 'Batches on hold', value: hold.length, sub: hold.length ? (story ? 'rheometer check' : hold[0].why) : 'none', good: hold.length ? false : null, d: hold.length ? 'Hold' : null, up: true }]} />
    {tab === 'mr' && <>
      <div style={g21}>
        <Card title="Mooney and rheometer of each batch" sub="the last 12 final batches · red: out of the window · amber: in the last 10 % of the window">
          <Grid rows={[...bs].reverse().slice(0, 12)} cols={[{ label: 'Batch', f: b => idB(b.id) }, { label: 'Time', f: b => b.name }, { label: 'Mixer', f: b => b.mixer }, { label: 'Dump', n: 1, f: b => `${nf(b.dump, 1)} °C`, cls: b => (b.dump > S.limF ? 'warn' : '') },
            { label: 'ML 1+4', n: 1, f: b => nf(b.ml, 1), cls: b => lim(b.ml, 52, 64) }, { label: 'MH', n: 1, f: b => nf(b.mh, 2), cls: b => lim(b.mh, 16, 19.5) }, { label: 'ML', n: 1, f: b => nf(b.mn, 2), cls: b => lim(b.mn, 1.6, 2.6) },
            { label: 'ts2', n: 1, f: b => nf(b.ts2, 2), cls: b => lim(b.ts2, 1.6, 2.6) }, { label: 't90', n: 1, f: b => nf(b.t90, 2), cls: b => lim(b.t90, 6.5, 8.5) }, { label: 'Result', f: b => (b.hold ? <Tag c="warn">Hold</Tag> : <Tag c="good">Pass</Tag>) }]} /></Card>
        <Card title={`Rheometer curve · ${last.id}`} sub="torque dNm against time at 160 °C · grey: the golden batch" actions={<Leg items={[['This batch', p.main], ['Golden', p.base]]} />}>
          <Chart data={rheo} series={[{ key: 'g', name: 'Golden', color: p.base, width: 1.6 }, { key: 'v', name: last.id }]} unit="dNm" dec={0} tipDec={2} xGap={30} height={380} /></Card>
      </div>
      <Card title="Batches on hold" sub="held in the store until the lab clears them">
        {hold.length ? <Grid rows={hold} cols={[{ label: 'Batch', f: b => idB(b.id) }, { label: 'Time', f: b => b.name }, { label: 'Mixer', f: b => b.mixer }, { label: 'Compound', f: b => b.comp }, { label: 'Mooney', n: 1, f: b => `${nf(b.ml, 1)} MU` },
          { label: 'ts2', n: 1, f: b => `${nf(b.ts2, 2)} min` }, { label: 'Reason', f: b => b.why, cls: () => 'warn', wrap: 1 }, { label: 'Weight', n: 1, f: () => `${S.batchKg} kg` }]}
          total={['Total', '', '', '', '', '', `${hold.length} batches`, `${nf(hold.length * S.batchKg, 0)} kg`]} /> : <div className="ppx-note">No batch is on hold.</div>}
      </Card></>}
    {tab === 'cc' && <>
      <div style={g2}>
        <Card title={`Mooney control chart · ${bs.length} batches`} sub={`ML 1+4 · limits 52 and 64 MU · grey: the mean of the earlier batches ${nf(mean, 1)} MU`} actions={<Leg items={[['Mooney', p.main], ['Limits', 'var(--bad)', 1]]} />}>
          <Chart data={bs.map(b => ({ ...b, mlD: b.ml }))} series={[{ key: 'ml', name: 'Mooney' }, { key: 'mlD', name: 'Batch', type: 'dots' }]} unit="MU" dec={0} tipDec={1} yDomain={[50, 66]}
            refs={[{ y: 64, label: 'USL 64', color: 'var(--bad)' }, { y: 52, label: 'LSL 52', color: 'var(--bad)' }, { y: r1(mean, 1), label: `Mean ${nf(mean, 1)}` }]} xRefs={first ? [{ x: first.name, label: 'After CH-02 stopped' }] : []} xGap={40} height={280} /></Card>
        <Card title="Dump temperature of the same batches" sub={`°C at the drop door · limit ${S.limF} °C`} actions={<Leg items={[['Dump', p.main], ['Limit', 'var(--bad)', 1]]} />}>
          <Chart data={bs.map(b => ({ ...b, dD: b.dump }))} series={[{ key: 'dump', name: 'Dump' }, { key: 'dD', name: 'Batch', type: 'dots' }]} unit="°C" dec={0} tipDec={1} yDomain={[106, 126]}
            refs={[{ y: S.limF, label: `Limit ${S.limF} °C`, color: 'var(--bad)' }]} xRefs={first ? [{ x: first.name, label: 'CH-02 off' }] : []} xGap={40} height={280} /></Card>
      </div>
      <div style={g21}>
        <Card title="Scorch time ts2 and cure time t90" sub="min · hot batches scorch sooner" actions={<Leg items={[['ts2', p.main], ['t90', p.soft]]} />}>
          <Chart data={bs} series={[{ key: 'ts2', name: 'ts2' }, { key: 't90', name: 't90', color: p.soft }]} unit="min" dec={1} tipDec={2} yDomain={[0, 9]} refs={[{ y: 1.6, label: 'ts2 min 1.6', color: 'var(--bad)' }]} xGap={40} height={220} /></Card>
        <Finding {...finding} />
      </div></>}
    {tab === 'link' && <>
      <div style={g2}>
        <Card title="Dump temperature against Mooney" sub="each dot is one final batch · hotter batches give a higher Mooney" actions={story ? <Leg items={[['Before 11:20', p.main], ['After CH-02 stopped', 'var(--warn)']]} /> : null}>
          <Scatter2 groups={[{ name: story ? 'Before 11:20' : 'Batches', data: bs.filter(b => !b.after).map(b => ({ name: `${b.id} · ${b.name}`, x: b.dump, y: b.ml })), color: p.main },
            ...(story ? [{ name: 'After CH-02 stopped', data: bs.filter(b => b.after).map(b => ({ name: `${b.id} · ${b.name}`, x: b.dump, y: b.ml })), color: 'var(--warn)' }] : [])]}
            xName="Dump" yName="Mooney" xUnit="°C" yUnit="MU" xDomain={[106, 126]} yDomain={[50, 66]} refs={[{ x: S.limF, label: `Limit ${S.limF} °C`, color: 'var(--bad)' }]} yRefs={[{ y: 64, label: 'USL 64 MU', color: 'var(--bad)' }]} height={280} /></Card>
        <Card title="Mixer cooling water · today" sub="°C each 10 min · batch-off water and mixer jacket water" actions={<Leg items={[['Batch-off', p.main], ['Jacket', p.soft]]} />}>
          <Chart data={wt} series={[{ key: 'bo', name: 'Batch-off water' }, { key: 'jk', name: 'Jacket water', color: p.soft }]} unit="°C" dec={0} tipDec={1} yDomain={[14, 30]}
            refs={[{ y: 18, label: 'Normal 18 °C' }]} xRefs={story ? [{ x: clock(CH_STOP), label: 'CH-02 stopped 11:20' }] : []} xGap={40} height={280} /></Card>
      </div>
      <Finding {...finding} /></>}
  </Board>;
}

export default { mixing: Mixing, components: Components, curing: Curing, 'compound-quality': CompoundQuality };
