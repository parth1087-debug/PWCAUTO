/* Smart CMMS: asset and condition-monitoring screens.
   asset-map          every asset of the plant by area, with its state, worst live value and health, open alerts and the work queue
   vibration-fft      live vibration of ten rotating machines: waveform, FFT with harmonic cursors, ISO 10816 zone and auto-diagnosis
   motor-current      MCC feeders: R, Y, B current, imbalance, load, starts and running hours of every motor (no signature analysis)
   electrical-health  HT panels with partial discharge, transformers, PCC and MCC bus bar joint temperatures, APFC, DG and UPS
   lubrication        auto-lubrication system, gearbox oil condition, lubrication points and auto-lubricator cartridges
   The vision wall is in cmms-vision.jsx and the boards in cmms-boards.jsx. */
import React, { useMemo, useState } from 'react';
import { Mimic, Equip, Val, Pipe, Lbl, Title, Zone, Motor, Transformer, Bus, Breaker, Generator, Fan, Pump, Tank, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, Panel, LiveTile, TVal, EventCard, Tile, R, nf, clamp, HBar, Chip, Btn, Para,
  Spark, AssetCard, PhaseBars, Spectrum, Waveform, stFill, stText } from './cmms-ui.jsx';
import { VIB_POINTS, DIAG, spectrum, FEEDERS, phases, MOTOR_RUN, BB_LINKS, HT_PANELS, LUBE_POINTS, CARTRIDGES } from '../shared/analytics/cmms.js';
import { MaintVision } from './cmms-vision.jsx';
import boards from './cmms-boards.jsx';

const UP = { letterSpacing: '.06em', textTransform: 'uppercase' };

/* ======================= 1. asset map ======================= */
const MAP = [
  ['Production · compounding, moulding and machining', ['EXT-01', 'EXT-02', 'CNV-01', 'LUB-01', 'IMM-01', 'IMM-02', 'CRN-01', 'CNC-01']],
  ['Utilities · air, cooling water, chilled water and thermic fluid', ['AC-01', 'AC-02', 'CTF-01', 'CWP-01', 'CWP-02', 'CH-01', 'TFH-01', 'IDF-01', 'FDF-01']],
  ['Electrical · HT, transformers, PCC, MCCs, APFC, DG and UPS', ['HT-01', 'TR-01', 'TR-02', 'PCC-01', 'MCC-01', 'MCC-02', 'APFC-01', 'DG-01', 'UPS-01']],
  ['Maintenance vision', ['VIS-01', 'VIS-02', 'VIS-03', 'VIS-04']],
];
function AlertList({ c, x, y, w }) {
  const m = useMimic();
  const evs = (c.demo.events || []).filter(e => e.title).sort((a, b) => (a.severity === 'bad' ? 0 : 1) - (b.severity === 'bad' ? 0 : 1) || a.minutesAgo - b.minutesAgo);
  return <g>{evs.map((e, i) => { const yy = y + i * 40; const bad = e.severity === 'bad';
    return <g key={e.id} onClick={() => m.select(e.asset)} style={{ cursor: 'pointer' }} role="button">
      <rect x={x} y={yy} width={w} height={34} rx="5" style={{ fill: bad ? 'var(--bad-soft)' : 'var(--bg)', stroke: bad ? BAD : WARN, strokeWidth: 1.2 }} />
      <text x={x + 10} y={yy + 14} style={T(10.8, 700, bad ? BAD : WARN_T)}>{e.asset}</text>
      <text x={x + 70} y={yy + 14} style={T(10.8, 650)}>{e.finding}</text>
      <text x={x + w - 8} y={yy + 14} textAnchor="end" style={T(9.5, 400, MUT)}>{e.minutesAgo < 60 ? `${e.minutesAgo} min` : `${Math.round(e.minutesAgo / 60)} h`} ago</text>
      <text x={x + 10} y={yy + 28} style={T(9.5, 400, MUT)}>{e.agent} · {Math.round(e.diagnosis.confidence * 100)} % · WO {bad ? 'drafted for approval' : 'planned'}</text>
    </g>; })}</g>;
}
function AssetMap({ c }) {
  return <Mimic c={c} w={1280} h={770} note="health is the CMMS score from condition data, age and history; select a card to open the asset">
    <Title x={16} y={30}>Plant asset map · {c.demo.site} · every asset, its condition and its open work</Title>
    {(() => { let y = 44; return MAP.map(([label, ids]) => { const rows = Math.ceil(ids.length / 5); const h = rows * 82 + 28; const el = <g key={label}>
      <Zone x={12} y={y} w={880} h={h} label={label} />
      {ids.map((a, i) => <AssetCard key={a} a={a} x={24 + (i % 5) * 172} y={y + 24 + Math.floor(i / 5) * 82} w={162} h={72} />)}
    </g>; y += h + 10; return el; }); })()}
    <MapSummary c={c} />
  </Mimic>;
}
function MapSummary({ c }) {
  const m = useMimic(); const ids = c.db.assets.map(a => a.id);
  const st = ids.map(a => m.assetState(a)); const nBad = st.filter(s => s === 'bad').length, nWarn = st.filter(s => s === 'warn').length;
  return <g key={m.tick}>
    <Panel x={904} y={44} w={364} h={248} title="Maintenance at a glance" sub="live" />
    <Tile x={916} y={70} w={110} h={58} label="Assets" value={ids.length} unit="" sub="on the CMMS" />
    <Tile x={1032} y={70} w={110} h={58} label="In alarm" value={nBad} unit="" sub="needs action" st={nBad ? 'bad' : 'good'} />
    <Tile x={1148} y={70} w={110} h={58} label="Near limit" value={nWarn} unit="" sub="watch" st={nWarn ? 'warn' : 'good'} />
    <Tile x={916} y={136} w={110} h={58} label="Open work orders" value="47" unit="" sub="12 breakdown" />
    <Tile x={1032} y={136} w={110} h={58} label="PMs this week" value="38" unit="" sub="31 done · 4 overdue" st="warn" />
    <Tile x={1148} y={136} w={110} h={58} label="Permits in force" value="3" unit="" sub="2 on LOTO now" />
    <Tile x={916} y={202} w={110} h={58} label="MTBF" value="420" unit="h" sub="target 550 h" />
    <Tile x={1032} y={202} w={110} h={58} label="MTTR" value="3.4" unit="h" sub="target 2.5 h" />
    <Tile x={1148} y={202} w={110} h={58} label="JH tags open" value="29" unit="" sub="18 red · 11 white" />
    <Panel x={904} y={302} w={364} h={326} title="Open alerts" sub="from condition monitoring" />
    <AlertList c={c} x={916} y={324} w={340} />
    <Panel x={904} y={638} w={364} h={118} title="Sensors on the CMMS" />
    {[['Vibration with FFT', 10], ['Motor current feeders', 13], ['Bus bar joint straps', 36], ['PD, oil, DGA sensors', 9], ['Auto-lubricators', 56], ['Cameras', 6]].map(([l, n], i) =>
      <g key={l}><text x={916 + (i % 2) * 180} y={678 + Math.floor(i / 2) * 25} style={T(10.5, 400, MUT)}>{l}</text><text x={1076 + (i % 2) * 180} y={678 + Math.floor(i / 2) * 25} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{n}</text></g>)}
  </g>;
}

/* ======================= 2. vibration and FFT ======================= */
const ZONES = [[0, 1.4, 'A', GOOD], [1.4, 2.8, 'B', '#8cc152'], [2.8, 4.5, 'C', WARN], [4.5, 9, 'D', BAD]];
function IsoBar({ x, y, w, v }) {
  const X = s => x + (Math.min(s, 9) / 9) * w;
  return <g>{ZONES.map(([a, b, l, col]) => <g key={l}><rect x={X(a)} y={y} width={X(b) - X(a)} height={14} style={{ fill: col, opacity: 0.75 }} />
    <text x={(X(a) + X(b)) / 2} y={y + 11} textAnchor="middle" style={T(9.5, 700, '#fff')}>{l}</text>
    <text x={X(b)} y={y + 27} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{b < 9 ? b : ''}</text></g>)}
    <path d={`M${X(v)} ${y - 2} l-6 -9 h12 z`} style={{ fill: 'var(--m-text)' }} />
    <text x={x} y={y + 40} style={T(9, 400, MUT)}>ISO 10816-3 group 2, rigid foundation · mm/s RMS</text></g>;
}
function PointList({ x, y, sel, onSel }) {
  const m = useMimic();
  return <g key={m.tick}>{VIB_POINTS.map((p, i) => { const r = m.read(p.a, 'vib'); const on = sel === p.a; const yy = y + i * 50;
    const z = ZONES.find(([a, b]) => (r.v ?? 0) >= a && (r.v ?? 0) < b) || ZONES[3];
    return <g key={p.a} onClick={() => onSel(p.a)} style={{ cursor: 'pointer' }} role="button">
      <rect x={x} y={yy} width={238} height={44} rx="5" style={{ fill: on ? 'var(--brand-soft, rgba(47,111,214,.08))' : r.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: on ? 'var(--brand)' : r.st === 'good' ? 'var(--m-eq-3)' : stFill(r.st), strokeWidth: on ? 2 : 1.2 }} />
      <text x={x + 10} y={yy + 17} style={T(11.5, 700)}>{p.a}</text>
      <text x={x + 10} y={yy + 33} style={T(9.8, 400, MUT)}>{p.name}</text>
      <text x={x + 196} y={yy + 20} textAnchor="end" style={{ ...T(13, 700, stText(r.st)), ...NUM }}>{r.v == null ? '—' : r.v.toFixed(1)}</text>
      <text x={x + 196} y={yy + 34} textAnchor="end" style={T(9, 400, MUT)}>mm/s</text>
      <rect x={x + 204} y={yy + 12} width={24} height={20} rx="4" style={{ fill: z[3], opacity: 0.85 }} /><text x={x + 216} y={yy + 26} textAnchor="middle" style={T(10.5, 700, '#fff')}>{z[2]}</text>
    </g>; })}</g>;
}
function VibrationFft({ c }) {
  const [sel, setSel] = useState('IDF-01');
  return <Mimic c={c} w={1280} h={760} legend={false} note="spectrum every 30 min from the tri-axial wireless sensor; diagnosis by the on-site model">
    <Title x={16} y={30}>Live vibration · FFT spectrum and automatic fault diagnosis of the rotating machines</Title>
    <Panel x={12} y={44} w={262} h={706} title="Vibration points" sub="velocity · ISO zone" />
    <PointList x={24} y={66} sel={sel} onSel={setSel} />
    <FftBody c={c} a={sel} />
  </Mimic>;
}
function FftBody({ c, a }) {
  const m = useMimic(); const p = VIB_POINTS.find(x => x.a === a); const r = m.read(a, 'vib'); const v = r.v ?? 2;
  const seed = m.tick % 6; const sp = useMemo(() => spectrum(p, v, seed), [p, v, seed]); const dg = DIAG[p.kind];
  const bad = r.st === 'bad'; const asset = c.db.assetById[a];
  return <g key={a + m.tick}>
    <Panel x={286} y={44} w={710} h={86} />
    <text x={300} y={70} style={T(15, 700)}>{a} · {asset?.name}</text>
    <text x={300} y={90} style={{ ...T(10.5, 400, MUT), ...NUM }}>{nf(p.rpm, 0)} rpm · 1X = {nf(p.rpm / 60, 1)} Hz · bearing {p.brg} (BPFO {p.bpfo}X){p.mesh ? ` · ${p.kind === 'electrical' ? 'rotor lobes' : 'gear teeth'} ${p.mesh}` : ''}{p.vane ? ` · impeller vanes ${p.vane}` : ''}</text>
    <text x={300} y={112} style={T(10, 400, MUT)}>Sensor: tri-axial MEMS, 25.6 kHz sampling, 3,200 lines · last spectrum {nf(4 + (m.tick % 25), 0)} min ago · criticality {asset?.crit}</text>
    <LiveTile a={a} t="vib" x={704} y={56} w={92} h={62} label="Velocity" dec={1} />
    <LiveTile a={a} t="accel" x={802} y={56} w={92} h={62} label="Envelope" dec={2} />
    <LiveTile a={a} t="brg_temp" x={900} y={56} w={88} h={62} label="Bearing" dec={0} />

    <Panel x={286} y={140} w={710} h={140} title="Time waveform" sub="horizontal axis, reconstructed from the spectrum" />
    <Waveform x={300} y={168} w={682} h={100} sp={sp} seed={seed} clip={p.kind === 'looseness'} />

    <Panel x={286} y={290} w={710} h={300} title="FFT spectrum" sub={`0–${nf(sp.fmax, 0)} Hz · horizontal`} />
    <Spectrum x={312} y={332} w={664} h={208} sp={sp} cursors={p.kind === 'looseness' ? 10 : 4} col={bad ? BAD : 'var(--brand)'} />

    <Panel x={286} y={600} w={710} h={150} title="Trend" sub="hourly, 7 days" />
    <Spark a={a} t="vib" x={300} y={640} w={330} h={80} days={7} label="Velocity RMS" dec={1} />
    <Spark a={a} t={c.db.tagDef(a, 'accel') ? 'accel' : 'brg_temp'} x={652} y={640} w={330} h={80} days={7} label={c.db.tagDef(a, 'accel') ? 'Acceleration envelope' : 'Bearing temperature'} dec={2} />

    <Panel x={1008} y={44} w={260} h={384} title="Auto-diagnosis" sub={`${Math.round(dg.p[0][1] * 100)} %`} />
    <text x={1020} y={84} style={T(15, 700, bad ? BAD : p.kind === 'healthy' || p.kind === 'gear' ? GOOD : WARN_T)}>{dg.top}</text>
    <Chip x={1020} y={94} label={dg.grade} kind={bad ? 'bad' : p.kind === 'healthy' || p.kind === 'gear' ? 'good' : 'warn'} fill={bad} />
    {dg.p.map(([l, pr], i) => <g key={l}><text x={1020} y={140 + i * 30} style={T(10.5, i === 0 ? 650 : 400)}>{l}</text>
      <text x={1256} y={140 + i * 30} textAnchor="end" style={{ ...T(10.5, 650), ...NUM }}>{Math.round(pr * 100)} %</text>
      <HBar x={1020} y={146 + i * 30} w={236} h={6} f={pr} col={i === 0 ? (bad ? BAD : 'var(--brand)') : 'var(--m-edge)'} /></g>)}
    <text x={1020} y={306} style={T(10, 700, MUT, UP)}>Why</text>
    {dg.why.map((l, i) => <g key={l}><circle cx={1024} cy={322 + i * 24} r="2.4" style={{ fill: 'var(--m-text)' }} /><Para x={1032} y={326 + i * 24} text={l} n={36} size={10.4} max={1} /></g>)}

    <Panel x={1008} y={438} w={260} h={92} title="Severity" />
    <IsoBar x={1020} y={474} w={236} v={v} />

    {bad ? <EventCard c={c} a={a} x={1008} y={540} w={260} h={210} n={36} />
      : <Panel x={1008} y={540} w={260} h={210} title="What the agent does">
        <Para x={1020} y={584} n={38} lh={14} size={10.5} text="Every 30 minutes the Reliability & CBM Agent reads the spectrum of each point, marks 1X, its harmonics and the bearing and gear frequencies, and matches the pattern to a fault. A finding above the ISO limit becomes a work order with the spare checked, and the trend sets the remaining life." /></Panel>}
  </g>;
}

/* ======================= 3. motor current ======================= */
function Feeder({ x, y, f }) {
  const m = useMimic(); const [a, name, , no, kw] = f; const cur = m.read(a, 'current'), ub = m.read(a, 'i_unbal'), ld = m.read(a, 'load_pct');
  if (cur.v == null) return null;
  const ph = phases(a, cur.v, ub.v ?? 1.5); const max = (cur.def?.hi || cur.v * 1.3) * 1.05; const run = MOTOR_RUN(a); const st = [cur.st, ub.st, ld.st].includes('bad') ? 'bad' : [cur.st, ub.st, ld.st].includes('warn') ? 'warn' : 'good';
  const low = ub.st !== 'good' ? ph.indexOf(Math.min(...ph)) : -1;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
    <line x1={x + 68} y1={y - 22} x2={x + 68} y2={y} className="m-wire" style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} />
    <Breaker x={x + 68} y={y - 12} s={10} />
    <rect x={x} y={y} width={136} height={178} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : stFill(st), strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <text x={x + 8} y={y + 15} style={T(10.5, 700)}>{no} · {a}</text><text x={x + 128} y={y + 15} textAnchor="end" style={T(9, 400, MUT)}>{kw} kW</text>
    <text x={x + 8} y={y + 28} style={T(9.3, 400, MUT)}>{name}</text>
    <PhaseBars x={x + 12} y={y + 46} w={112} h={56} vals={ph} max={max} bad={low >= 0 ? low : undefined} />
    <text x={x + 8} y={y + 134} style={T(9.5, 400, MUT)}>Avg</text><text x={x + 62} y={y + 134} textAnchor="end" style={{ ...T(10.5, 700, stText(cur.st)), ...NUM }}>{nf(cur.v, 0)} A</text>
    <text x={x + 72} y={y + 134} style={T(9.5, 400, MUT)}>Load</text><text x={x + 128} y={y + 134} textAnchor="end" style={{ ...T(10.5, 700, stText(ld.st)), ...NUM }}>{nf(ld.v, 0)} %</text>
    <text x={x + 8} y={y + 150} style={T(9.5, 400, MUT)}>Imbalance</text><text x={x + 128} y={y + 150} textAnchor="end" style={{ ...T(10.5, 700, stText(ub.st)), ...NUM }}>{nf(ub.v, 1)} %</text>
    <text x={x + 8} y={y + 168} style={{ ...T(9, 400, MUT), ...NUM }}>{run.starts} starts/day · {nf(run.hours, 0)} h</text>
  </g>;
}
function ImbalanceRank({ x, y, w }) {
  const m = useMimic(); const rows = FEEDERS.map(f => ({ a: f[0], v: m.read(f[0], 'i_unbal').v ?? 0, st: m.read(f[0], 'i_unbal').st })).sort((p, q) => q.v - p.v).slice(0, 8);
  const X = v => x + 70 + (v / 8) * (w - 120);
  return <g key={m.tick}>
    <line x1={X(5)} y1={y - 6} x2={X(5)} y2={y + rows.length * 24} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={X(5) + 4} y={y - 8} style={T(9, 600, BAD)}>limit 5 %</text>
    {rows.map((r, i) => <g key={r.a} onClick={() => m.select(r.a)} style={{ cursor: 'pointer' }}><text x={x} y={y + i * 24 + 10} style={T(10.5, 650)}>{r.a}</text>
      <HBar x={x + 70} y={y + i * 24 + 2} w={w - 120} h={10} f={r.v / 8} col={stFill(r.st)} />
      <text x={x + w} y={y + i * 24 + 11} textAnchor="end" style={{ ...T(10.5, 700, stText(r.st)), ...NUM }}>{nf(r.v, 1)} %</text></g>)}
  </g>;
}
function MotorCurrent({ c }) {
  const m1 = FEEDERS.filter(f => f[2] === 'MCC-01'), m2 = FEEDERS.filter(f => f[2] === 'MCC-02');
  return <Mimic c={c} w={1280} h={800} note="phase currents from the feeder meters every second; imbalance = largest deviation from the average ÷ average">
    <Title x={16} y={30}>Motor current · every motor feeder on MCC-01 and MCC-02 · phase current, imbalance and load</Title>
    <Zone x={12} y={44} w={776} h={262} label="MCC-01 · compounding and moulding motors" />
    <Bus x1={40} x2={770} y={86} a="MCC-01" label="" kind="lv" />
    <TVal a="MCC-01" t="current" x={770} y={78} unit /><Lbl x={40} y={78} size={10} muted>415 V bus · incomer current</Lbl>
    {m1.map((f, i) => <Feeder key={f[0]} x={36 + i * 150} y={108} f={f} />)}
    <Panel x={800} y={44} w={468} h={262} title="Current imbalance by motor" sub="worst eight · now" />
    <ImbalanceRank x={816} y={84} w={436} />
    <Lbl x={816} y={292} size={10} muted>Each 1 % of current imbalance adds about 6 % to winding heating (NEMA MG-1).</Lbl>

    <Zone x={12} y={316} w={1256} h={262} label="MCC-02 · utility motors" />
    <Bus x1={40} x2={1250} y={358} a="MCC-02" label="" kind="lv" />
    <TVal a="MCC-02" t="current" x={1250} y={350} unit /><Lbl x={40} y={350} size={10} muted>415 V bus · incomer current</Lbl>
    {m2.map((f, i) => <Feeder key={f[0]} x={36 + i * 152} y={380} f={f} />)}

    <Panel x={12} y={588} w={600} h={200} title="AC-02 · imbalance and current" sub="hourly, 7 days" />
    <Spark a="AC-02" t="i_unbal" x={28} y={630} w={270} h={110} days={7} label="Current imbalance" dec={1} />
    <Spark a="AC-02" t="current" x={326} y={630} w={270} h={110} days={7} label="Average current" dec={0} />
    <Panel x={624} y={588} w={300} h={200} title="How current is used" />
    <Para x={638} y={630} n={44} lh={14} size={10.5} text="Current on every feeder is the cheapest motor sensor: it shows overload, phase imbalance, a pump or fan running off its curve, and starts per day. The CMMS adds running hours to each motor, so greasing and PMs follow the hours actually run, not the calendar." />
    <EventCard c={c} a="AC-02" x={936} y={588} w={332} h={200} n={46} />
  </Mimic>;
}

/* ======================= 4. electrical health ======================= */
function PdPanels({ x, y }) {
  const m = useMimic(); const pd = m.read('HT-01', 'pd');
  return <g key={m.tick}>{HT_PANELS.map(([p, n], i) => { const v = p === 'P3' ? pd.v : 40 + R('pd' + p) * 50; const st = p === 'P3' ? pd.st : 'good'; const xx = x + i * 82;
    return <g key={p} onClick={() => m.select('HT-01')} style={{ cursor: 'pointer' }}>
      <rect x={xx} y={y} width={72} height={96} rx="4" style={{ fill: st === 'good' ? 'url(#m-metal)' : 'var(--bad-soft)', stroke: st === 'good' ? 'var(--m-edge)' : stFill(st), strokeWidth: st === 'good' ? 1 : 1.8 }} />
      <rect x={xx + 10} y={y + 10} width={52} height={16} rx="2" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
      <text x={xx + 36} y={y + 22} textAnchor="middle" style={{ ...T(10, 700, stText(st)), ...NUM }}>{nf(v, 0)} pC</text>
      <circle cx={xx + 20} cy={y + 44} r="4" style={{ fill: GOOD }} /><circle cx={xx + 34} cy={y + 44} r="4" style={{ fill: 'var(--m-eq-3)' }} />
      <text x={xx + 36} y={y + 80} textAnchor="middle" style={T(10.5, 700)}>{p}</text>
      <text x={xx + 36} y={y + 110} textAnchor="middle" style={T(8.6, 400, MUT)}>{n.split(' ').slice(0, 2).join(' ')}</text>
    </g>; })}</g>;
}
function JointMap({ x, y, w }) {
  const m = useMimic(); const cw = (w - 120) / 3;
  /* each strap: the live tag on PCC-01 link 2 (the hot Y joint); other links follow the panel's cool phase with a small offset; the AC-02 Y lug on MCC-02 F7 runs 22 °C warm */
  const cell = (panel, link, off, ph) => {
    if (panel === 'PCC-01' && link === 'Link 2') return m.read(panel, ph);
    const cool = m.read(panel, ph === 'bb_y' && panel === 'PCC-01' ? 'bb_r' : ph); if (cool.v == null) return { v: null, st: 'good' };
    const v = cool.v + off - R(panel + link + ph) * 1.5;
    if (panel === 'MCC-02' && link === 'F7 lug' && ph === 'bb_y' && m.read('AC-02', 'i_unbal').st !== 'good') return { v: v + 22, st: 'warn' };
    return { v, st: 'good' };
  };
  const col = (v, st) => (st === 'bad' ? BAD : st === 'warn' ? WARN : v == null ? 'var(--m-eq-2)' : v > 75 ? '#e8a317' : v > 65 ? '#f3c35a' : v > 55 ? '#bcd88a' : '#8cc152');
  return <g key={m.tick}>
    {['R', 'Y', 'B'].map((p, i) => <text key={p} x={x + 120 + i * cw + cw / 2} y={y} textAnchor="middle" style={T(10, 700, MUT)}>{p}</text>)}
    {BB_LINKS.map(([panel, link, off], ri) => { const yy = y + 8 + ri * 23;
      return <g key={panel + link} onClick={() => m.select(panel)} style={{ cursor: 'pointer' }}>
        <text x={x} y={yy + 15} style={T(10, 650)}>{panel}</text><text x={x + 56} y={yy + 15} style={T(10, 400, MUT)}>{link}</text>
        {['bb_r', 'bb_y', 'bb_b'].map((ph, i) => { const { v, st } = cell(panel, link, off, ph);
          return <g key={ph}><rect x={x + 120 + i * cw + 2} y={yy + 2} width={cw - 4} height={19} rx="3" style={{ fill: col(v, st), opacity: st === 'good' ? 0.75 : 1 }} />
            <text x={x + 120 + i * cw + cw / 2} y={yy + 15.5} textAnchor="middle" style={{ ...T(10, 700, st === 'good' ? '#1d2a14' : '#fff'), ...NUM }}>{v == null ? '—' : nf(v, 0)} °C</text></g>; })}
      </g>; })}
  </g>;
}
function ElectricalHealth({ c }) {
  return <Mimic c={c} w={1280} h={770} note="bus bar straps report every 60 s; PD every 10 min; transformer and DGA every minute">
    <Title x={16} y={30}>Electrical health · HT partial discharge, transformers, bus bar joints, APFC, DG and UPS</Title>
    <Zone x={12} y={44} w={856} h={346} label="Single line · 11 kV to the 415 V motor control centres" />
    <Lbl x={36} y={78} size={10} muted>From the utility · 11 kV</Lbl>
    <Bus x1={36} x2={540} y={88} a="HT-01" kind="hv" />
    <Equip a="HT-01" x={36} y={96} w={490} h={114} noId><PdPanels x={40} y={98} /></Equip>
    <Lbl x={540} y={110} size={10.5} bold>HT-01 · 11 kV VCB board</Lbl><Lbl x={540} y={124} size={9.5} muted>TEV + UHF partial discharge</Lbl><Lbl x={540} y={138} size={9.5} muted>sensor in every panel</Lbl>
    <Val a="HT-01" t="chamber_rh" x={540} y={150} w={110} label="Chamber humidity" dec={0} />
    {[['TR-01', 240, 'P3'], ['TR-02', 322, 'P4']].map(([a, x]) => <g key={a}>
      <line x1={x + 36} y1={216} x2={x + 36} y2={232} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} />
      <Equip a={a} x={x + 16} y={232} w={40} h={58} noId><Transformer x={x + 36} y={246} r={13} /></Equip>
      <line x1={x + 36} y1={290} x2={x + 36} y2={316} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} />
    </g>)}
    <Val a="TR-01" t="oil_temp" x={40} y={226} w={92} label="TR-01 top oil" dec={0} /><Val a="TR-01" t="wdg_temp" x={136} y={226} w={92} label="TR-01 winding" dec={0} />
    <Val a="TR-01" t="h2" x={40} y={266} w={92} label="TR-01 H₂ (DGA)" dec={0} /><Val a="TR-02" t="oil_temp" x={136} y={266} w={92} label="TR-02 top oil" dec={0} />
    <Val a="TR-01" t="load" x={420} y={240} w={100} label="TR-01 load" dec={0} /><Val a="TR-02" t="load" x={524} y={240} w={100} label="TR-02 load" dec={0} />
    <Bus x1={60} x2={430} y={318} a="PCC-01" kind="lv" /><Bus x1={450} x2={850} y={318} a="PCC-01" kind="lv" />
    <Breaker x={440} y={318} s={12} closed={false} /><Lbl x={440} y={338} size={9} anchor="middle" muted>coupler</Lbl>
    <Lbl x={60} y={338} size={9.5} muted>PCC-01 section 1</Lbl><Lbl x={850} y={310} size={9.5} anchor="end" muted>PCC-01 section 2 · hot Y link</Lbl>
    {[['MCC-01', 160], ['APFC-01', 300], ['MCC-02', 560], ['UPS-01', 700]].map(([a, x]) => <g key={a}><line x1={x} y1={318} x2={x} y2={348} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} /><Breaker x={x} y={334} s={9} />
      <Equip a={a} x={x - 34} y={350} w={68} h={24} noId><rect x={x - 34} y={350} width={68} height={24} rx="3" className="m-body" /><rect x={x - 34} y={350} width={68} height={24} rx="3" className="m-edge" /></Equip>
      <text x={x} y={366} textAnchor="middle" style={T(10, 700)} pointerEvents="none">{a}</text></g>)}
    <line x1={840} y1={318} x2={840} y2={300} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} />
    <Equip a="DG-01" x={790} y={240} w={44} h={44} noId><Generator x={812} y={262} r={18} on={false} /></Equip><Lbl x={784} y={236} size={10} anchor="end" bold>DG-01 standby</Lbl>
    <Val a="PCC-01" t="bb_y" x={640} y={262} w={136} label="Section 2 · Y joint" dec={0} />

    <Panel x={880} y={44} w={388} h={346} title="Backup power and power quality" />
    <LiveTile a="DG-01" t="batt_v" x={892} y={70} w={180} h={58} label="DG battery voltage" dec={1} />
    <LiveTile a="DG-01" t="run_h" x={1078} y={70} w={180} h={58} label="DG hours since service" sub="service at 250 h" dec={0} />
    <LiveTile a="UPS-01" t="batt_v" x={892} y={136} w={180} h={58} label="UPS battery string" dec={0} />
    <LiveTile a="UPS-01" t="cell_dev" x={1078} y={136} w={180} h={58} label="Worst cell deviation" sub="limit 4 %" dec={1} />
    <LiveTile a="APFC-01" t="pf" x={892} y={202} w={180} h={58} label="Power factor" sub="incentive above 0.98" dec={3} />
    <LiveTile a="APFC-01" t="thd_v" x={1078} y={202} w={180} h={58} label="Voltage THD" sub="limit 5 %" dec={1} />
    <Spark a="HT-01" t="pd" x={892} y={296} w={366} h={70} days={21} label="HT-01 panel 3 partial discharge" dec={0} />

    <Panel x={12} y={400} w={520} h={358} title="Bus bar joint temperatures" sub="hottest strap of each link · °C" />
    <JointMap x={28} y={432} w={492} />
    <Panel x={544} y={400} w={356} h={358} title="PCC-01 section 2 · Y joint" sub="hourly" />
    <Spark a="PCC-01" t="bb_y" x={560} y={446} w={324} h={100} days={3} label="Y-phase joint temperature" dec={0} />
    <Spark a="PCC-01" t="current" x={560} y={590} w={324} h={100} days={3} label="Section current" dec={0} />
    <text x={560} y={722} style={T(10, 400, MUT)}>The joint follows the load: resistive heating at a</text><text x={560} y={736} style={T(10, 400, MUT)}>loose bolt, not a hot room. R and B stay near 68 °C.</text>
    <EventCard c={c} a="PCC-01" x={912} y={400} w={356} h={358} n={50} />
  </Mimic>;
}

/* ======================= 5. lubrication ======================= */
const LSTATE = { ok: ['On time', 'good'], due: ['Due', 'warn'], overdue: ['Overdue', 'bad'], blocked: ['Line blocked', 'bad'], water: ['Water in oil', 'bad'] };
function LubeSystem({ x, y }) {
  const m = useMimic(); const missed = m.read('LUB-01', 'missed'); const blocked = (missed.v ?? 0) >= 1;
  const blocks = [['Divider 1 · extruder 1', 16], ['Divider 2 · extruder 2', 16], ['Divider 3 · conveyor', 16]];
  return <g key={m.tick}>
    <Equip a="LUB-01" x={x} y={y + 30} w={70} h={110} label="LUB-01 pump" sub="EP2 grease" noId><Tank x={x} y={y + 30} w={70} h={110} level={(m.read('LUB-01', 'grease_lvl').v ?? 60) / 100} /></Equip>
    <Pipe pts={[[x + 70, y + 120], [x + 130, y + 120], [x + 130, y + 40], [x + 520, y + 40]]} kind="hot" w={3} />
    {blocks.map(([n, pts], i) => { const bx = x + 170 + i * 130; const isBad = i === 2 && blocked;
      return <g key={n}><line x1={bx + 30} y1={y + 40} x2={bx + 30} y2={y + 70} style={{ stroke: '#b7791f', strokeWidth: 3 }} />
        <rect x={bx} y={y + 70} width={60} height={46} rx="4" style={{ fill: isBad ? 'var(--bad-soft)' : 'url(#m-metal)', stroke: isBad ? BAD : 'var(--m-edge)', strokeWidth: isBad ? 2 : 1 }} />
        {Array.from({ length: 8 }).map((_, k) => { const px = bx - 18 + k * 12; const pb = isBad && k >= 6;
          return <g key={k}><line x1={bx + 30} y1={y + 116} x2={px + 6} y2={y + 150} style={{ stroke: pb ? BAD : '#b7791f', strokeWidth: 1.2, strokeDasharray: pb ? '3 2' : undefined }} /><circle cx={px + 6} cy={y + 154} r="4" style={{ fill: pb ? BAD : GOOD }} /></g>; })}
        <text x={bx + 30} y={y + 176} textAnchor="middle" style={T(9.5, 400, MUT)}>{n}</text>
        <text x={bx + 30} y={y + 97} textAnchor="middle" style={T(9.5, 700, isBad ? BAD : 'var(--m-text)')}>{isBad ? '2 blocked' : `${pts} pts`}</text></g>; })}
    <Val a="LUB-01" t="grease_lvl" x={x} y={y + 196} w={100} label="Reservoir" dec={0} />
    <Val a="LUB-01" t="line_p" x={x + 108} y={y + 196} w={100} label="Line pressure" dec={0} />
    <Val a="LUB-01" t="cycles" x={x + 216} y={y + 196} w={100} label="Cycles today" dec={0} />
    <Val a="LUB-01" t="missed" x={x + 324} y={y + 196} w={110} label="Points missed" dec={0} />
  </g>;
}
function LubeTable({ x, y, w }) {
  const m = useMimic(); const cols = [0, 64, 236, 410, 520, 600];
  return <g>
    {['Asset', 'Point', 'Method', 'Lubricant', 'Interval', 'State'].map((h, i) => <text key={h} x={x + cols[i]} y={y} style={T(9.5, 700, MUT, UP)}>{h}</text>)}
    {LUBE_POINTS.map(([a, pt, meth, lub, iv, since, st], i) => { const yy = y + 12 + i * 22; const [lab, k] = LSTATE[st];
      return <g key={a + pt} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        {i % 2 === 0 && <rect x={x - 6} y={yy - 2} width={w + 12} height={22} style={{ fill: 'var(--m-eq-1, rgba(0,0,0,.02))' }} />}
        <text x={x} y={yy + 13} style={T(10, 650)}>{a}</text><text x={x + cols[1]} y={yy + 13} style={T(10)}>{pt}</text>
        <text x={x + cols[2]} y={yy + 13} style={T(9.6, 400, MUT)}>{meth}</text><text x={x + cols[3]} y={yy + 13} style={T(9.6, 400, MUT)}>{lub}</text>
        <text x={x + cols[4]} y={yy + 13} style={{ ...T(9.6, 400, MUT), ...NUM }}>{iv === 1 ? 'each cycle' : `${since}/${iv} d`}</text>
        <Chip x={x + cols[5]} y={yy + 1} label={lab} kind={k === 'good' ? 'good' : k} fill={k === 'bad'} w={84} />
      </g>; })}
  </g>;
}
function Cartridges({ x, y, w }) {
  const m = useMimic();
  return <g>{CARTRIDGES.map(([a, pt, left, mo], i) => { const yy = y + i * 26; const st = left < 15 ? 'bad' : left < 30 ? 'warn' : 'good';
    return <g key={a + pt} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <text x={x} y={yy + 10} style={T(10, 650)}>{a}</text><text x={x + 62} y={yy + 10} style={T(9.6, 400, MUT)}>{pt}</text>
      <HBar x={x + 130} y={yy + 2} w={w - 196} h={10} f={left / 100} col={st === 'good' ? GOOD : stFill(st)} />
      <text x={x + w} y={yy + 11} textAnchor="end" style={{ ...T(10, 700, stText(st)), ...NUM }}>{left} % · {mo} mo</text></g>; })}</g>;
}
function Lubrication({ c }) {
  return <Mimic c={c} w={1280} h={780} note="auto-lubricator controllers and oil sensors report every 10 min; manual routes come from the lubrication route sheet">
    <Title x={16} y={30}>Lubrication · auto-lubrication, gearbox oil condition, routes and cartridges</Title>
    <Zone x={12} y={44} w={600} h={300} label="LUB-01 · centralised auto-lubrication, compounding line (48 points)" />
    <LubeSystem x={36} y={64} />
    <Panel x={624} y={44} w={644} h={300} title="EXT-01 gearbox oil · inline condition sensor" sub="hourly, 10 days" />
    <Spark a="EXT-01" t="oil_moist" x={640} y={92} w={300} h={90} days={10} label="Water in oil" dec={0} />
    <Spark a="EXT-01" t="oil_iso" x={956} y={92} w={296} h={90} days={10} label="Cleanliness code (ISO 4406)" dec={1} />
    <LiveTile a="EXT-01" t="oil_temp" x={640} y={218} w={148} h={58} label="EXT-01 oil temperature" dec={0} />
    <LiveTile a="EXT-02" t="oil_moist" x={796} y={218} w={148} h={58} label="EXT-02 water in oil" sub="healthy reference" dec={0} />
    <LiveTile a="CTF-01" t="oil_level" x={952} y={218} w={148} h={58} label="CT fan gearbox oil" dec={0} />
    <LiveTile a="CNC-01" t="lube_p" x={1108} y={218} w={148} h={58} label="CNC way lube" dec={1} />
    <text x={640} y={300} style={T(10, 400, MUT)}>Water steps up after each extruder stop, when the cooling water side is at higher pressure than the oil:</text>
    <text x={640} y={314} style={T(10, 400, MUT)}>a weeping cooler tube, not moist air. Above 1,000 ppm the gearbox bearing life falls by more than half.</text>

    <Panel x={12} y={354} w={700} h={414} title="Lubrication points" sub="auto, machine and manual routes" />
    <LubeTable x={28} y={384} w={668} />
    <Panel x={724} y={354} w={544} h={234} title="Single-point auto-lubricators" sub="cartridge left · setting" />
    <Cartridges x={740} y={384} w={512} />
    <EventCard c={c} a="EXT-01" x={724} y={598} w={544} h={170} n={80} />
  </Mimic>;
}

export default { 'asset-map': AssetMap, 'vibration-fft': VibrationFft, 'motor-current': MotorCurrent, 'electrical-health': ElectricalHealth, lubrication: Lubrication, 'maint-vision': MaintVision, ...boards };
