/* Smart Data Centre (Konkan DataVault, NMB-1): campus overview, hall 2 rack inlet map, power chain, UPS batteries,
   cooling plant, DG sets and fuel, hall 3 rack power, cameras and boards. The company is invented and all values are demo data. */
import React from 'react';
import { Mimic, Title, useMimic, MiniTrend } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, EventCard, HBar, Para, nf, R, stCol } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid, HOUR, DAY } from '../shared/analytics/gen.js';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');
const two = n => String(n).padStart(2, '0');
const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const HALLS = [1, 2, 3, 4];
const DGS = Array.from({ length: 16 }, (_, i) => `DG-${two(i + 1)}`);
/** Inlet colour: 18 °C blue, 24 °C green, 27 °C amber, 30 °C red. */
const inCol = t => { const s = [[18, [70, 130, 200]], [23, [80, 170, 120]], [26, [232, 190, 60]], [28, [235, 120, 40]], [30, [220, 50, 50]]];
  let i = 0; while (i < s.length - 2 && t > s[i + 1][0]) i++; const [a0, a] = s[i], [b0, b] = s[i + 1]; const k = Math.max(0, Math.min(1, (t - a0) / (b0 - a0)));
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(',')})`; };

/* ---------------- campus overview ---------------- */
function Box({ a, x, y, w, h, label, val, d = 0, u = '' }) {
  const m = useMimic(); const st = m.assetState(a); const r = val ? m.read(a, val) : null;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="5" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
    <text x={x + w / 2} y={y + (r ? h / 2 - 2 : h / 2 + 4)} textAnchor="middle" style={T(9.5, 700)}>{label}</text>
    {r && <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" style={{ ...T(9.5, 650, stCol(r.st)), ...NUM }}>{nf(r.v, d)}{u}</text>}
  </g>;
}
function HallCard({ h, x, y }) {
  const m = useMimic(); const a = `HALL-${h}`; const st = m.assetState(a);
  const it = m.read(a, 'it_kw'), cm = m.read(a, 'cold_max'), ca = m.read(a, 'cold_avg'), bp = m.read(a, 'bypass');
  return <g>
    <rect x={x} y={y} width={452} height={158} rx="8" onClick={() => m.select(a)} style={{ cursor: 'pointer', fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--m-eq-2)', fillOpacity: st === 'bad' ? 1 : 0.35, stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
    <text x={x + 12} y={y + 20} style={T(12, 700)}>Data hall {h}</text>
    <text x={x + 440} y={y + 20} textAnchor="end" style={T(10, 400, MUT)}>6 MW · 520 racks · 2N UPS {h}A/{h}B</text>
    <text x={x + 12} y={y + 50} style={{ ...T(20, 700, stCol(cm.st)), ...NUM }}>{nf(cm.v, 1)}<tspan style={T(10, 400, MUT)}> °C hottest inlet</tspan></text>
    <text x={x + 12} y={y + 68} style={{ ...T(10, 400, MUT), ...NUM }}>average inlet {nf(ca.v, 1)} °C · bypass air <tspan style={T(10, 700, stCol(bp.st))}>{nf(bp.v, 0)} %</tspan></text>
    <text x={x + 250} y={y + 50} style={{ ...T(16, 700), ...NUM }}>{nf(it.v / 1000, 2)}<tspan style={T(10, 400, MUT)}> MW IT</tspan></text>
    <HBar x={x + 250} y={y + 60} w={190} h={7} f={(it.v || 0) / 6000} col="var(--brand)" />
    <text x={x + 250} y={y + 80} style={{ ...T(9.5, 400, MUT), ...NUM }}>{nf((it.v || 0) / 60, 0)} % of 6 MW design</text>
    <text x={x + 12} y={y + 98} style={T(9.5, 700, MUT)}>CRAH UNITS · FAN %</text>
    {Array.from({ length: 10 }, (_, i) => { const c = `CRAH-H${h}-${two(i + 1)}`; const cs = m.assetState(c); const f = m.read(c, 'fan');
      return <g key={c} onClick={() => m.select(c)} style={{ cursor: 'pointer' }}><rect x={x + 12 + i * 43} y={y + 106} width={38} height={38} rx="4" style={{ fill: cs === 'bad' ? BAD : cs === 'warn' ? WARN : 'var(--bg)', stroke: stc(cs) }} />
        <text x={x + 31 + i * 43} y={y + 121} textAnchor="middle" style={T(8.5, 700, cs === 'good' ? 'var(--m-text)' : '#fff')}>{two(i + 1)}</text>
        <text x={x + 31 + i * 43} y={y + 136} textAnchor="middle" style={{ ...T(8.5, 400, cs === 'good' ? MUT : '#fff'), ...NUM }}>{nf(f.v, 0)}</text></g>; })}
  </g>;
}
function CampusView({ c }) {
  const m = useMimic();
  const evs = (c.demo.events || []).filter(e => e.title);
  return <g>
    <Title x={16} y={28}>NMB-1 campus · power chain, four data halls, cooling plant and DG yard, live</Title>
    <rect x={12} y={40} width={916} height={84} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={24} y={58} className="m-zone-l">UTILITY, TRANSFORMERS AND UPS</text>
    <Box a="INC-A" x={24} y={66} w={74} h={48} label="110 kV A" val="kw" u=" kW" /><Box a="INC-B" x={104} y={66} w={74} h={48} label="110 kV B" val="kw" u=" kW" />
    <Box a="TX-A" x={190} y={66} w={64} h={48} label="TX-A" val="load" u=" %" /><Box a="TX-B" x={260} y={66} w={64} h={48} label="TX-B" val="load" u=" %" />
    {HALLS.flatMap(h => ['A', 'B'].map((s, k) => { const a = `UPS-${h}${s}`; const i = (h - 1) * 2 + k; return <Box key={a} a={a} x={340 + i * 72} y={66} w={66} h={48} label={`UPS ${h}${s}`} val="autonomy" d={1} u=" min" />; }))}
    {HALLS.map((h, i) => <HallCard key={h} h={h} x={12 + (i % 2) * 464} y={134 + Math.floor(i / 2) * 168} />)}
    <rect x={12} y={470} width={452} height={110} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={24} y={488} className="m-zone-l">COOLING PLANT</text>
    {(() => { const k = m.read('CHP-01', 'kw_tr'); return <text x={452} y={488} textAnchor="end" onClick={() => m.select('CHP-01')} style={{ ...T(10.5, 700, stCol(k.st)), cursor: 'pointer', ...NUM }}>{nf(k.v, 2)} kW/TR all-in</text>; })()}
    {Array.from({ length: 6 }, (_, i) => <Box key={i} a={`CH-${two(i + 1)}`} x={24 + i * 72} y={496} w={66} h={36} label={`CH-${two(i + 1)}`} val="load" u=" %" />)}
    {Array.from({ length: 6 }, (_, i) => <Box key={i} a={`CT-${two(i + 1)}`} x={24 + i * 72} y={538} w={66} h={34} label={`CT-${two(i + 1)}`} val="approach" d={1} u=" °C" />)}
    <rect x={476} y={470} width={452} height={110} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={488} y={488} className="m-zone-l">DG YARD · 16 × 3 MVA · DAY TANK %</text>
    {(() => { const r = m.read('FUEL-01', 'autonomy'); return <text x={916} y={488} textAnchor="end" onClick={() => m.select('FUEL-01')} style={{ ...T(10.5, 700, stCol(r.st)), cursor: 'pointer', ...NUM }}>fuel {nf(r.v, 0)} h at full load</text>; })()}
    {DGS.map((a, i) => <Box key={a} a={a} x={488 + (i % 8) * 54} y={496 + Math.floor(i / 8) * 40} w={50} h={36} label={a.slice(3)} val="day_tank" u=" %" />)}
    <EventCard c={c} a="HALL-2" x={12} y={590} w={916} h={156} n={150} />
    <Panel x={942} y={40} w={326} h={276} title="Campus now" />
    {[['SITE-01', 'pue', 'PUE', 'live · target 1.38'], ['SITE-01', 'it_kw', 'IT load', '24 MW design'], ['SITE-01', 'fac_kw', 'Facility power', 'contract 34 MVA'], ['SITE-01', 'wue', 'WUE', 'L/kWh'], ['SITE-01', 'ren', 'Renewable share', 'green open access'], ['SITE-01', 'wb', 'Wet bulb', 'outdoor']].map(([a, t, l, s], i) =>
      <LiveTile key={t} a={a} t={t} x={952 + (i % 2) * 156} y={66 + Math.floor(i / 2) * 80} w={150} h={70} label={l} sub={s} />)}
    <Panel x={942} y={326} w={326} h={420} title="Open alerts" sub="worst first" />
    {evs.map((e, i) => { const st = m.assetState(e.asset); const y = 362 + i * 62;
      return <g key={e.id} onClick={() => m.select(e.asset)} style={{ cursor: 'pointer' }}><circle cx={958} cy={y - 4} r="4.5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD }} />
        <text x={970} y={y} style={T(11, 700)}>{e.asset}</text><text x={1256} y={y} textAnchor="end" style={T(9.5, 400, MUT)}>{e.agent}</text>
        <Para x={970} y={y + 16} text={e.finding} n={44} lh={13} size={10.3} max={1} />
        <Para x={970} y={y + 30} text={e.title} n={48} lh={13} size={9.6} fill="var(--m-muted)" max={1} /></g>; })}
  </g>;
}
const Campus = ({ c }) => <Mimic c={c} w={1280} h={760} note="EPMS, BMS, DCIM and DG controllers; invented company, demo data"><CampusView c={c} /></Mimic>;

/* ---------------- hall 2 rack inlet map ---------------- */
const ROWS = 'ABCDEFGHIJKLMNOPQRST'.split('');
/** Rack inlet temperature in hall 2 (°C); row E racks 14–22 follow the live hottest inlet. */
function inletT(r, k, live) {
  const base = 21.8 + 1.4 * R(`in${r}-${k}`) + (k > 22 ? 0.5 : 0);
  const near = (r === 4 ? 1 : r === 3 || r === 5 ? 0.45 : r === 2 || r === 6 ? 0.15 : 0);
  const d = k - 18; const f = Math.exp(-(d * d) / 14);
  return base + Math.max(0, (live - base) * near * f);
}
function HallView({ c }) {
  const m = useMimic(); const live = m.read('HALL-2', 'cold_max').v ?? 29;
  const X0 = 96, Y0 = 76, CW = 27, RH = 12.4;
  const crah = i => `CRAH-H2-${two(i + 1)}`;
  return <g>
    <Title x={16} y={28}>Data hall 2 · rack inlet temperature of all 520 racks from the DCIM sensors, and the 10 CRAH units</Title>
    <rect x={12} y={40} width={916} height={344} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={60} className="m-zone-l">RACK INLET · 20 ROWS × 26 RACKS · HOT AISLE CONTAINMENT BETWEEN PAIRS</text>
    {Array.from({ length: 26 }, (_, k) => (k === 0 || (k + 1) % 5 === 0) && <text key={k} x={X0 + k * CW + CW / 2} y={70} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{k + 1}</text>)}
    {ROWS.map((rw, r) => <g key={rw}>
      <text x={X0 - 6} y={Y0 + r * RH + 10 + Math.floor(r / 2) * 2} textAnchor="end" style={{ ...T(8.5, 700, r === 4 ? BAD : MUT), ...MONO }}>{rw}</text>
      {Array.from({ length: 26 }, (_, k) => { const t = inletT(r, k + 1, live); const y = Y0 + r * RH + Math.floor(r / 2) * 2;
        return <rect key={k} x={X0 + k * CW + 1} y={y} width={CW - 2} height={RH - 2} rx="1.5" onClick={() => m.select('HALL-2')} style={{ fill: inCol(t), cursor: 'pointer', stroke: t > 27 ? '#7a1010' : 'none', strokeWidth: 1.2 }} />; })}
    </g>)}
    {/* CRAH units on both side walls */}
    {Array.from({ length: 10 }, (_, i) => { const a = crah(i); const left = i < 5; const x = left ? 24 : X0 + 26 * CW + 10; const y = Y0 + (i % 5) * 54; const st = m.assetState(a); const af = m.read(a, 'airflow');
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={left ? 54 : 100} height={47} rx="5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-2)', stroke: stc(st) }} />
        <text x={x + (left ? 27 : 50)} y={y + 18} textAnchor="middle" style={T(9, 700, st === 'good' ? 'var(--m-text)' : '#fff')}>{a.slice(5)}</text>
        <text x={x + (left ? 27 : 50)} y={y + 31} textAnchor="middle" style={{ ...T(8.5, 400, st === 'good' ? MUT : '#fff'), ...NUM }}>{nf(m.read(a, 'fan').v, 0)} % fan</text>
        <text x={x + (left ? 27 : 50)} y={y + 42} textAnchor="middle" style={{ ...T(8.5, 400, st === 'good' ? MUT : '#fff'), ...NUM }}>{nf(af.v, 0)} % air</text></g>; })}
    {[[18, '18'], [23, '23'], [26, '26'], [28, '28'], [30, '30 °C']].map(([t, l], i) => <g key={t}><rect x={X0 + i * 56} y={364} width={50} height={8} rx="2" style={{ fill: inCol(t) }} /><text x={X0 + i * 56} y={360} style={{ ...T(8.5, 400, MUT), ...NUM }}>{l}</text></g>)}
    <text x={914} y={374} textAnchor="end" style={T(9.5, 400, MUT)}>red edge = inlet above 27 °C (SLA) · click a CRAH or the hall</text>

    <Panel x={12} y={394} w={916} h={184} title="Hottest inlet by row" sub="°C · now · SLA 27 °C" />
    {ROWS.map((rw, r) => { const t = Math.max(...Array.from({ length: 26 }, (_, k) => inletT(r, k + 1, live))); const x = 40 + r * 44; const h = (t - 20) * 14;
      return <g key={rw}><rect x={x} y={566 - h} width={28} height={h} rx="2" style={{ fill: t > 27 ? BAD : t > 26 ? WARN : 'var(--brand)' }} /><text x={x + 14} y={562 - h} textAnchor="middle" style={{ ...T(9, 650), ...NUM }}>{nf(t, 1)}</text></g>; })}
    <line x1={34} x2={916} y1={566 - 7 * 14} y2={566 - 7 * 14} style={{ stroke: BAD, strokeDasharray: '4 3' }} />
    {ROWS.map((rw, r) => <text key={rw} x={54 + r * 44} y={576} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...MONO }}>{rw}</text>)}

    <Panel x={942} y={40} w={326} h={260} title="Hall 2 · live" />
    {[['HALL-2', 'cold_max', 'Hottest inlet', 'SLA 27 °C'], ['HALL-2', 'cold_avg', 'Average inlet', '18–27 °C'], ['CRAH-H2-06', 'airflow', 'CRAH-H2-06 airflow', 'design 100 %'], ['CRAH-H2-06', 'fans_ok', 'H2-06 fans running', 'of 4']].map(([a, t, l, s], i) =>
      <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={66 + Math.floor(i / 2) * 76} w={150} h={66} label={l} sub={s} />)}
    <text x={952} y={232} style={T(10, 700, MUT)}>HOTTEST INLET · 24 H</text>
    <MiniTrend a="HALL-2" t="cold_max" x={952} y={238} w={306} h={50} />
    <Panel x={942} y={310} w={326} h={268} title="SLA clock" />
    {[['Breach started', '52 minutes ago, row E'], ['Racks above 27 °C', '9 (E14 to E22)'], ['Tenant', 'BFSI customer · 4.6 MW'], ['Credit at risk', '5 % of month fee · ₹15.6 lakh'], ['Fan boost', 'H2-05, H2-07, H2-10 to 100 %']].map(([k, v], i) =>
      <g key={k}><text x={954} y={348 + i * 44} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={954} y={364 + i * 44} style={T(11.5, i === 3 ? 650 : 400, i === 3 ? BAD : 'var(--m-text)')}>{v}</text></g>)}
    <EventCard c={c} a="HALL-2" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
const HallThermal = ({ c }) => <Mimic c={c} w={1280} h={760} note="one inlet sensor per rack at mid height (DCIM, SNMP); CRAH values from the BMS"><HallView c={c} /></Mimic>;

/* ---------------- UPS and batteries ---------------- */
/** Block internal resistance of UPS-2B string s, block b (mΩ); string 3 blocks 14–19 aged, block 17 follows the live value. */
function blockRi(s, b, liveP) {
  const base = 5.6 * (1 + 0.04 + 0.1 * R(`ri${s}-${b}`));
  if (s !== 3) return base;
  const age = { 14: 0.33, 15: 0.28, 16: 0.38, 17: liveP / 100, 18: 0.41, 19: 0.31 }[b];
  return age != null ? 5.6 * (1 + age) : base;
}
function UpsView({ c }) {
  const m = useMimic(); const liveP = m.read('UPS-2B', 'ri_max').v ?? 59;
  const X0 = 70, BW = 20.2;
  return <g>
    <Title x={16} y={28}>UPS and batteries · eight UPS systems (2N per hall) and the 160 VRLA blocks of UPS-2B</Title>
    {HALLS.flatMap(h => ['A', 'B'].map((s, k) => { const a = `UPS-${h}${s}`; const i = (h - 1) * 2 + k; const x = 12 + (i % 4) * 230, y = 40 + Math.floor(i / 4) * 116; const st = m.assetState(a);
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={222} height={108} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
        <text x={x + 12} y={y + 20} style={T(12, 700)}>UPS {h}{s}</text><text x={x + 210} y={y + 20} textAnchor="end" style={T(9.5, 400, MUT)}>hall {h} · side {s}</text>
        {[['load', 'Load', 0, ' %'], ['autonomy', 'Autonomy', 1, ' min'], ['ri_max', 'Worst block Ri', 0, ' %'], ['batt_temp', 'Battery room', 1, ' °C']].map(([t, l, d, u], j) => { const r = m.read(a, t);
          return <g key={t}><text x={x + 12} y={y + 42 + j * 17} style={T(9.8, 400, MUT)}>{l}</text><text x={x + 210} y={y + 42 + j * 17} textAnchor="end" style={{ ...T(10.5, 700, stCol(r.st)), ...NUM }}>{t === 'ri_max' ? '+' : ''}{nf(r.v, d)}{u}</text></g>; })}
      </g>; }))}
    <Panel x={12} y={280} w={916} h={176} title="UPS-2B battery · internal resistance of every block" sub="4 strings × 40 blocks of 12 V · new 5.6 mΩ · amber +25 % watch · red +50 % replace" />
    {[1, 2, 3, 4].map(s => <g key={s}><text x={X0 - 10} y={318 + (s - 1) * 30 + 14} textAnchor="end" style={{ ...T(9.5, 700, s === 3 ? BAD : MUT), ...MONO }}>S{s}</text>
      {Array.from({ length: 40 }, (_, b) => { const v = blockRi(s, b + 1, liveP); const p = (v / 5.6 - 1) * 100;
        return <rect key={b} x={X0 + b * BW + 1} y={312 + (s - 1) * 30} width={BW - 2} height={24} rx="2" style={{ fill: p >= 50 ? BAD : p >= 25 ? WARN : 'var(--m-eq-2)', stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />; })}</g>)}
    {[1, 10, 17, 20, 30, 40].map(b => <text key={b} x={X0 + (b - 1) * BW + BW / 2} y={448} textAnchor="middle" style={{ ...T(8.5, b === 17 ? 700 : 400, b === 17 ? BAD : MUT), ...NUM }}>{b}</text>)}
    <Panel x={12} y={466} w={916} h={112} title="String 3 · block resistance" sub="mΩ · after the last float charge" />
    {Array.from({ length: 40 }, (_, b) => { const v = blockRi(3, b + 1, liveP); const h = (v - 5) * 14; const x = X0 + b * BW;
      return <rect key={b} x={x + 3} y={568 - h} width={BW - 6} height={h} rx="1.5" style={{ fill: v / 5.6 >= 1.5 ? BAD : v / 5.6 >= 1.25 ? WARN : 'var(--brand)' }} />; })}
    <text x={X0 + 16 * BW + 10} y={568 - (blockRi(3, 17, liveP) - 5) * 14 - 4} style={{ ...T(9.5, 650, BAD), ...NUM }}>block 17 · {nf(blockRi(3, 17, liveP), 1)} mΩ</text>

    <Panel x={942} y={40} w={326} h={236} title="UPS-2B · live" />
    {[['UPS-2B', 'ri_max', 'Worst block Ri', 'replace at +50 %'], ['UPS-2B', 'autonomy', 'Autonomy', 'design 10 min'], ['UPS-2B', 'load', 'UPS load', '2N: max 50 %'], ['UPS-2A', 'autonomy', 'UPS-2A autonomy', 'other side']].map(([a, t, l, s], i) =>
      <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={66 + Math.floor(i / 2) * 76} w={150} h={66} label={l} sub={s} />)}
    <text x={952} y={232} style={T(10, 700, MUT)}>AUTONOMY · 24 H</text>
    <MiniTrend a="UPS-2B" t="autonomy" x={952} y={238} w={306} h={30} />
    <Panel x={942} y={286} w={326} h={292} title="Why it matters" />
    <Para x={954} y={322} n={48} lh={15} size={10.8} text="The DG sets take the load in about 15 seconds, so 7 minutes of battery is enough on a normal outage. The battery is the only path when a DG fails to start and the next one has to take over. Weak blocks also fail open under load: one open block drops the whole string. Replace blocks 14–19 of string 3 while UPS-2A carries hall 2." max={14} />
    <EventCard c={c} a="UPS-2B" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
const UpsBatteries = ({ c }) => <Mimic c={c} w={1280} h={760} note="UPS over Modbus; block resistance from the battery monitoring system each week"><UpsView c={c} /></Mimic>;

/* ---------------- DG sets and fuel ---------------- */
function DgView({ c }) {
  const m = useMimic();
  return <g>
    <Title x={16} y={28}>DG sets and fuel · 16 × 3 MVA (N+2), day tanks, start batteries, bulk fuel and the monthly test plan</Title>
    {DGS.map((a, i) => { const x = 12 + (i % 8) * 115, y = 40 + Math.floor(i / 8) * 162; const st = m.assetState(a); const dt = m.read(a, 'day_tank');
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={108} height={154} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
        <text x={x + 10} y={y + 18} style={T(11, 700)}>{a}</text>
        <rect x={x + 10} y={y + 28} width={22} height={70} rx="3" style={{ fill: 'var(--m-eq-2)' }} />
        <rect x={x + 10} y={y + 28 + 70 * (1 - (dt.v || 0) / 100)} width={22} height={70 * (dt.v || 0) / 100} rx="3" style={{ fill: dt.st === 'good' ? 'var(--brand)' : dt.st === 'bad' ? BAD : WARN }} />
        <text x={x + 40} y={y + 44} style={{ ...T(15, 700, stCol(dt.st)), ...NUM }}>{nf(dt.v, 0)}<tspan style={T(9, 400, MUT)}> %</tspan></text>
        <text x={x + 40} y={y + 56} style={T(8.5, 400, MUT)}>day tank</text>
        {[['batt_v', 'Battery', 1, ' V'], ['jw_temp', 'Pre-heat', 0, ' °C'], ['run_h', 'Run h', 1, '']].map(([t, l, d, u], k) => { const r = m.read(a, t);
          return <g key={t}><text x={x + 10} y={y + 116 + k * 13} style={T(8.8, 400, MUT)}>{l}</text><text x={x + 98} y={y + 116 + k * 13} textAnchor="end" style={{ ...T(9, 650, stCol(r.st)), ...NUM }}>{nf(r.v, d)}{u}</text></g>; })}
      </g>; })}
    <Panel x={12} y={370} w={452} h={208} title="Bulk fuel farm · 4 × 100 kL" sub="HSD" />
    {(() => { const lv = m.read('FUEL-01', 'level').v ?? 182; const per = [0.62, 0.55, 0.38, 0.27].map(f => f * lv / 1.82 / 100 * 100);
      return per.map((p, i) => <g key={i} onClick={() => m.select('FUEL-01')} style={{ cursor: 'pointer' }}><rect x={34 + i * 70} y={404} width={50} height={130} rx="6" style={{ fill: 'var(--m-eq-2)' }} />
        <rect x={34 + i * 70} y={404 + 130 * (1 - p / 100)} width={50} height={130 * p / 100} rx="6" style={{ fill: 'var(--brand)', opacity: 0.6 }} />
        <text x={59 + i * 70} y={552} textAnchor="middle" style={T(9.5, 700)}>T{i + 1}</text><text x={59 + i * 70} y={566} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(p, 0)} kL</text></g>); })()}
    <LiveTile a="FUEL-01" t="level" x={316} y={400} w={136} h={62} label="Diesel on site" sub="order below 60 h" />
    <LiveTile a="FUEL-01" t="autonomy" x={316} y={470} w={136} h={62} label="Autonomy" sub="SLA 48 h" />
    <Panel x={476} y={370} w={452} h={208} title="Monthly on-load tests · this week" />
    {[['DG-05', 'Mon 10:00', 'Pass · 2.0 MW 60 min', 'good'], ['DG-06', 'Tue 10:00', 'Pass · 2.0 MW 60 min', 'good'], ['DG-07', 'Tomorrow 10:00', 'On hold · day tank 21 %', 'bad'], ['DG-08', 'Tomorrow 10:00', 'Moved up in place of DG-07', 'warn'], ['DG-09', 'Fri 10:00', 'Planned', 'good']].map(([a, t, s, st], i) =>
      <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><circle cx={494} cy={406 + i * 32} r="4.5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD }} />
        <text x={506} y={410 + i * 32} style={T(11, 700)}>{a}</text><text x={566} y={410 + i * 32} style={T(10.5, 400, MUT)}>{t}</text><text x={916} y={410 + i * 32} textAnchor="end" style={T(10.5, 600, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)')}>{s}</text></g>)}
    <Panel x={942} y={40} w={326} h={238} title="Standby power now" />
    {[['DG-07', 'day_tank', 'DG-07 day tank', 'test needs 80 %'], ['FUEL-01', 'autonomy', 'Fuel autonomy', 'SLA 48 h'], ['FUEL-01', 'pump', 'Transfer pumps', 'healthy'], ['DG-07', 'batt_v', 'DG-07 battery', 'min 24.5 V']].map(([a, t, l, s], i) =>
      <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={66 + Math.floor(i / 2) * 76} w={150} h={66} label={l} sub={s} />)}
    <text x={952} y={232} style={T(10, 700, MUT)}>DG-07 DAY TANK · 24 H</text>
    <MiniTrend a="DG-07" t="day_tank" x={952} y={238} w={306} h={30} />
    <Panel x={942} y={288} w={326} h={290} title="Readiness" />
    {[['DG sets ready', '15 of 16 · N+2 held with 1 spare'], ['Load at full site', '34 MW on 14 sets'], ['Start to load', '12–15 s · last 12 tests'], ['Fuel order', '120 kL HSD · approval pending'], ['Emission norm', 'CPCB IV+ · retrofit done 2025']].map(([k, v], i) =>
      <g key={k}><text x={954} y={326 + i * 48} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={954} y={342 + i * 48} style={T(11.5, 400)}>{v}</text></g>)}
    <EventCard c={c} a="DG-07" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
const DgFuel = ({ c }) => <Mimic c={c} w={1280} h={760} note="DG controllers and fuel management over Modbus; tests from the shift tablets"><DgView c={c} /></Mimic>;

/* ---------------- hall 3 rack power ---------------- */
/** Phase B current of rack PDU B for rack k of row R14 (A); rack 22 follows the live branch share. */
const pduAmp = (k, liveP) => (k === 22 ? 32 * liveP / 100 : 9 + 11 * R(`pd${k}`));
function RackPowerView({ c }) {
  const m = useMimic(); const liveP = m.read('RPP-H3', 'max_branch').v ?? 89;
  const X0 = 60, W = 33;
  const ay = a => 330 - a * 7.4;
  const dist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 520; i++) { const p = i === 0 ? liveP : 18 + 50 * R(`bd${i}`) + (i % 37 === 0 ? 14 : 0); dist[Math.min(9, Math.floor(p / 10))]++; }
  const dmax = Math.max(...dist);
  return <g>
    <Title x={16} y={28}>Hall 3 rack power · row R14 rack PDUs against their 32 A breakers, and every branch circuit in the hall</Title>
    <Panel x={12} y={40} w={916} h={318} title="Row R14 · rack PDU B, phase B current" sub="A · 32 A breaker · 80 % rule = 25.6 A" />
    {[10, 20, 30].map(a => <g key={a}><line x1={54} x2={914} y1={ay(a)} y2={ay(a)} style={{ stroke: 'var(--m-eq-2)' }} /><text x={48} y={ay(a) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{a}</text></g>)}
    <line x1={54} x2={914} y1={ay(25.6)} y2={ay(25.6)} style={{ stroke: WARN, strokeDasharray: '4 3' }} /><text x={912} y={ay(25.6) - 4} textAnchor="end" style={T(9, 650, WARN_T)}>80 % · 25.6 A</text>
    <line x1={54} x2={914} y1={ay(32)} y2={ay(32)} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={912} y={ay(32) - 4} textAnchor="end" style={T(9, 650, BAD)}>breaker 32 A</text>
    {Array.from({ length: 26 }, (_, i) => { const k = i + 1; const a = pduAmp(k, liveP); const x = X0 + i * W; const col = a > 25.6 ? BAD : a > 22 ? WARN : 'var(--brand)';
      return <g key={k} onClick={() => m.select('RPP-H3')} style={{ cursor: 'pointer' }}><rect x={x + 5} y={ay(a)} width={W - 10} height={330 - ay(a)} rx="2" style={{ fill: col }} />
        <text x={x + W / 2} y={346} textAnchor="middle" style={{ ...T(8.5, k === 22 ? 700 : 400, k === 22 ? BAD : MUT), ...NUM }}>{k}</text>
        {k === 22 && <text x={x + W / 2} y={ay(a) - 6} textAnchor="middle" style={{ ...T(9.5, 700, BAD), ...NUM }}>{nf(a, 1)} A</text>}</g>; })}
    <Panel x={12} y={368} w={452} h={210} title="All 520 rack branch circuits, hall 3" sub="count by share of breaker" />
    {dist.map((n, i) => { const h = n / dmax * 140; const x = 40 + i * 41; return <g key={i}><rect x={x} y={548 - h} width={30} height={h} rx="2" style={{ fill: i >= 8 ? BAD : i >= 7 ? WARN : 'var(--brand)' }} />
      <text x={x + 15} y={544 - h} textAnchor="middle" style={{ ...T(9, 650), ...NUM }}>{n}</text><text x={x + 15} y={566} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{i * 10}%</text></g>; })}
    <Panel x={476} y={368} w={452} h={210} title="Rack H3-R14-22" />
    {[['Contracted power', '8 kW'], ['Measured now', '11.4 kW (four GPU servers added)'], ['PDU A / PDU B phase B', `21.0 A / ${nf(pduAmp(22, liveP), 1)} A`], ['If PDU A fails', 'PDU B carries 11.4 kW: breaker trips'], ['Rack inlet', '25.8 °C · hottest in hall 3']].map(([k, v], i) =>
      <g key={k}><text x={490} y={410 + i * 33} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={490} y={425 + i * 33} style={T(11.5, i === 3 ? 650 : 400, i === 3 ? BAD : 'var(--m-text)')}>{v}</text></g>)}
    <Panel x={942} y={40} w={326} h={250} title="Hall 3 power" />
    {[['RPP-H3', 'max_branch', 'Most loaded branch', 'rule 80 %'], ['RPP-H3', 'kw', 'Hall 3 IT load', 'kW'], ['RPP-H3', 'imbal', 'Phase imbalance', 'limit 10 %'], ['UPS-3A', 'load', 'UPS-3A load', '2N: max 50 %']].map(([a, t, l, s], i) =>
      <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={66 + Math.floor(i / 2) * 76} w={150} h={66} label={l} sub={s} />)}
    <text x={952} y={232} style={T(10, 700, MUT)}>MOST LOADED BRANCH · 24 H</text>
    <MiniTrend a="RPP-H3" t="max_branch" x={952} y={238} w={306} h={40} />
    <Panel x={942} y={300} w={326} h={278} title="Customer notice (draft)" />
    <Para x={954} y={336} n={48} lh={15} size={10.8} text="Rack H3-R14-22 draws 11.4 kW against a contracted 8 kW. With one feed lost, the other feed would trip. Please move two GPU servers to a high-density rack, or take the 16 kW upgrade. Until then we balance phases A and C and hold new installs on this rack." max={14} />
    <EventCard c={c} a="RPP-H3" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
const RackPower = ({ c }) => <Mimic c={c} w={1280} h={760} note="rack PDUs over SNMP into the DCIM; branch circuits from the RPP meters"><RackPowerView c={c} /></Mimic>;

/* ---------------- flows ---------------- */
const PowerChain = makeFlow({ title: 'Power chain · utility, transformers, 2N UPS, RPPs and the DG sets for hall 2 and hall 3', note: 'EPMS values over Modbus and IEC 61850',
  zones: [
    { label: 'UTILITY 110 KV AND TRANSFORMERS', x: 12, y: 44, w: 916, h: 220, link: 'hv', units: [{ a: 'INC-A', kind: '110 kV', label: 'Incomer A', vals: [['kw', 'Power'], ['kv', 'Voltage']] }, { a: 'TX-A', kind: 'transformer', label: 'TX-A 40 MVA', vals: [['load', 'Loading'], ['oil', 'Top oil']] },
      { a: 'INC-B', kind: '110 kV', label: 'Incomer B', vals: [['kw', 'Power'], ['kv', 'Voltage']] }, { a: 'TX-B', kind: 'transformer', label: 'TX-B 40 MVA', vals: [['load', 'Loading'], ['wti', 'Winding']] }] },
    { label: 'UPS AND DISTRIBUTION · 2N', x: 12, y: 276, w: 916, h: 220, link: 'power', units: [{ a: 'UPS-2A', kind: 'UPS', label: 'UPS 2A', vals: [['load', 'Load'], ['autonomy', 'Autonomy']] },
      { a: 'UPS-2B', kind: 'UPS', label: 'UPS 2B', vals: [['load', 'Load'], ['autonomy', 'Autonomy']] }, { a: 'RPP-H2', kind: 'RPP', label: 'RPPs hall 2', vals: [['kw', 'IT load'], ['max_branch', 'Max branch']] },
      { a: 'RPP-H3', kind: 'RPP', label: 'RPPs hall 3', vals: [['kw', 'IT load'], ['max_branch', 'Max branch']] }] },
    { label: 'STANDBY POWER', x: 12, y: 508, w: 916, h: 220, link: 'oil', units: [{ a: 'FUEL-01', kind: 'tank', label: 'Fuel farm', vals: [['level', 'Diesel'], ['autonomy', 'Autonomy']] },
      { a: 'DG-07', kind: 'DG', label: 'DG-07', vals: [['day_tank', 'Day tank'], ['batt_v', 'Battery']] }, { a: 'DG-08', kind: 'DG', label: 'DG-08', vals: [['day_tank', 'Day tank'], ['jw_temp', 'Pre-heat']] }, { a: 'SITE-01', kind: 'meter', label: 'Campus meter', vals: [['fac_kw', 'Facility'], ['it_kw', 'IT']] }] }],
  side: { title: 'Power now', tiles: [['SITE-01', 'fac_kw', 'Facility power', 'contract 34 MVA'], ['SITE-01', 'it_kw', 'IT load', '24 MW design'], ['UPS-2B', 'autonomy', 'UPS-2B autonomy', 'design 10 min'], ['FUEL-01', 'autonomy', 'Fuel autonomy', 'SLA 48 h']], event: 'UPS-2B', eventH: 250,
    notes: ['In 2N each UPS side carries half the hall and must be able to carry all of it.'] } });
const CoolingPlant = makeFlow({ title: 'Cooling plant · towers, chillers, chilled water and the CRAH units of hall 2', note: 'BMS values over BACnet; plant kW/TR includes pumps and towers',
  zones: [
    { label: 'COOLING TOWERS · CONDENSER WATER', x: 12, y: 44, w: 916, h: 210, link: 'cw', units: [1, 2, 3, 4].map(i => ({ a: `CT-0${i}`, kind: 'fan', label: `Tower cell ${i}`, vals: [['approach', 'Approach'], ['fan_kw', 'Fan']] })) },
    { label: 'CHILLERS · 5 RUNNING OF 6', x: 12, y: 266, w: 916, h: 220, link: 'chw', units: [1, 2, 3, 4, 5].map(i => ({ a: `CH-0${i}`, kind: 'compressor', label: `Chiller ${i}`, vals: [['kw_tr', 'kW/TR'], ['load', 'Load']] })) },
    { label: 'CHILLED WATER TO HALL 2', x: 12, y: 498, w: 916, h: 230, link: 'chw', units: [{ a: 'CHP-01', kind: 'pump', label: 'Plant and pumps', vals: [['kw_tr', 'Plant kW/TR'], ['tr', 'Load']] },
      { a: 'CRAH-H2-05', kind: 'fan', label: 'CRAH-H2-05', vals: [['fan', 'Fan'], ['sat', 'Supply air']] }, { a: 'CRAH-H2-06', kind: 'fan', label: 'CRAH-H2-06', vals: [['airflow', 'Airflow'], ['fans_ok', 'Fans OK']] },
      { a: 'HALL-2', kind: 'racks', label: 'Hall 2 racks', vals: [['cold_max', 'Hottest inlet'], ['hot_avg', 'Hot aisle']] }] }],
  side: { title: 'Plant now', tiles: [['CHP-01', 'kw_tr', 'Plant kW/TR', 'best 0.68 now'], ['CH-03', 'approach', 'CH-03 approach', 'clean 1.2 °C'], ['CHP-01', 'running', 'Chillers running', 'best 4 at this load'], ['SITE-01', 'wb', 'Wet bulb', 'outdoor']], event: 'CHP-01', eventH: 250,
    notes: ['Each 1 °C warmer chilled water saves about 2.5 % chiller power.'] } });

/* ---------------- cameras ---------------- */
const DcCams = makeWall({ title: 'Data centre cameras · hall 2 thermal, containment doors, DG exhaust, fuel tanks, chiller room leaks and the mantrap',
  cams: [
    { id: 'IR-H2-E', a: 'HALL-2', t: 'cold_max', scene: 'thermalGrid', o: { rows: 3, cols: 8, hot: [[1, 5]], warm: [[0, 5], [2, 5]] }, title: 'Hall 2 cold aisle E · thermal', loc: 'Hall 2 · ceiling thermal camera', good: 'Aisle normal', bad: 'Hot racks', det: ['E14–E22 inlet 29 °C', 'Aisle 22–25 °C'], status: r => `Hottest inlet ${nf(r.v, 1)} °C (SLA 27) · CRAH-H2-06 airflow low` },
    { id: 'CAM-H4-DOOR', a: 'HALL-4', t: 'bypass', scene: 'ppe', o: { zone: true }, title: 'Hall 4 containment doors', loc: 'Hall 4 · row C end', good: 'Doors closed', bad: 'Door open', det: ['Door propped open', 'Doors closed'], status: r => `Bypass air ${nf(r.v, 0)} % · door C3 open 40 min today, blanking missing` },
    { id: 'CAM-DG-YARD', scene: 'smoke', o: { kind: 'stack' }, title: 'DG yard exhaust stacks', loc: 'DG yard roof', good: 'No smoke', bad: 'Smoke', det: ['Smoke at start', 'No smoke'], status: () => 'All DG sets idle · last test plume clear (CPCB IV+)' },
    { id: 'CAM-FUEL', a: 'FUEL-01', t: 'autonomy', scene: 'level', o: { colour: '#b08a3a' }, title: 'Bulk fuel tanks · level camera', loc: 'Fuel farm · tanks T1–T4', good: 'Level normal', bad: 'Level low', det: ['Low · 31 h of fuel', 'Level normal'], status: r => `Autonomy ${nf(r.v, 0)} h (SLA 48) · 60 kL tanker one day late` },
    { id: 'CAM-CH-LEAK', scene: 'leak', o: { fluid: '#4fa3c7' }, title: 'Chiller room floor', loc: 'Chiller hall · CH-03 and CH-04', good: 'Floor dry', bad: 'Water on floor', det: ['Water at CH-03', 'Floor dry'], status: () => 'Floor dry · CH-03 tube cleaning planned' },
    { id: 'CAM-MANTRAP', scene: 'ppe', o: {}, title: 'Mantrap · one person per badge', loc: 'Main security entry', good: 'No tailgating', bad: 'Tailgating', det: ['Two people one badge', 'One person per badge'], status: () => 'Last hour: 46 entries, no tailgating' },
  ] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'pue-wue': now => ({
    tiles: [{ label: 'PUE, 30-day', value: '1.46', unit: '', sub: 'target 1.38 · was 1.58' }, { label: 'Night PUE, 00:00–06:00', value: '1.44', unit: '', sub: 'was 1.41 nine days ago', st: 'warn' }, { label: 'WUE', value: '1.64', unit: 'L/kWh', sub: 'target 1.40' }, { label: 'Cooling power', value: '0.27', unit: 'kW per kW IT', sub: 'chillers, towers, CRAH' }, { label: 'Overhead cost', value: '₹4.9', unit: 'crore / month', sub: 'power not used by IT' }],
    main: { title: 'Night and day PUE by day', sub: '30 days · night PUE rose nine days ago', legend: [['Night, 00:00–06:00', 'warn', 1], ['Day, 10:00–18:00', 'base', 1]], kind: 'trend', hours: false, data: days(now, 30, { n: { base: 1.41, step: [0.71, 0.03], noise: 0.003, dec: 3 }, d: { base: 1.475, noise: 0.004, dec: 3 } }, 'pnd'), unit: '', dec: 2, yDomain: [1.38, 1.5], series: [{ key: 'n', name: 'Night', color: 'warn' }, { key: 'd', name: 'Day', color: 'base' }] },
    finding: { agent: 'Energy & Carbon Agent', lines: ['Night PUE moved from 1.41 to 1.44 nine days ago and stayed. All CRAH fans run at 85 % because the containment pressure set point is still 25 Pa from a test.', 'Reset the set point to 12 Pa and fit the missing blanking panels in hall 4 row C.'], facts: [['CRAH fans at night', '85 % · was 50–60 %', 'warn'], ['Hall 4 bypass air', '34 % · others 11 %', 'warn'], ['Cost', '₹7.9 lakh a month']], actions: ['Reset pressure to 12 Pa', 'Blank hall 4 row C'] },
    rows: [[
      { title: 'Where the facility power goes', sub: '% · last 30 days', kind: 'rows', data: cats(['IT load', 'Chiller plant', 'CRAH fans', 'UPS and transformer losses', 'Towers and pumps', 'Lighting and offices'], [69, 17, 5, 5, 2.5, 1.5]), unit: '%', dec: 1 },
      { title: 'PUE by month', sub: '30-day average', kind: 'chart', data: months(now, { v: { base: 1.58, drift: -0.12, noise: 0.008, dec: 2 } }, 'pm'), unit: '', dec: 2, yDomain: [1.3, 1.65], refs: [{ y: 1.38, label: 'Target 1.38', color: 'bad' }] },
      { title: 'WUE by month', sub: 'L/kWh', kind: 'chart', data: months(now, { v: { base: 1.9, drift: -0.26, noise: 0.05, dec: 2 } }, 'wm'), unit: 'L/kWh', dec: 2, yDomain: [1, 2.2] }]],
  }),
  'chiller-efficiency': now => ({
    tiles: [{ label: 'Plant kW/TR now', value: '0.82', unit: '', sub: 'best 0.68 at this wet bulb', st: 'warn' }, { label: 'CH-03 condenser approach', value: '3.9', unit: '°C', sub: 'clean 1.2 °C', st: 'bad' }, { label: 'Chillers running', value: '5', unit: 'of 6', sub: 'best 4 at 5,600 TR' }, { label: 'Chilled water', value: '8', unit: '°C', sub: '11 °C is enough' }, { label: 'Lost', value: '₹46', unit: 'lakh / month', sub: '780 kW above best' }],
    main: { title: 'Plant kW/TR against the best for the wet bulb', sub: '14 days', legend: [['Plant kW/TR', 'main', 1], ['Best for conditions', 'base', 1]], kind: 'trend', hours: false, data: hours(now, 336, { k: { base: 0.7, ramp: [0.3, 0.12], noise: 0.008, cycle: 0.02, dec: 3 }, b: { base: 0.68, noise: 0.004, cycle: 0.02, dec: 3 } }, 'kt'), unit: 'kW/TR', dec: 2, yDomain: [0.6, 0.9], series: [{ key: 'k', name: 'Plant' }, { key: 'b', name: 'Best', color: 'base' }] },
    finding: { agent: 'Chiller Plant Agent', lines: ['Three causes add up: CH-03 condenser is fouled, five chillers share a load four can carry at their best point, and chilled water is colder than the racks need.', 'Clean CH-03, run four chillers and reset chilled water to 11 °C in three steps.'], facts: [['Fouling, CH-03', '+0.06 kW/TR', 'bad'], ['Fifth chiller', '+0.04 kW/TR'], ['Cold chilled water', '+0.04 kW/TR']], actions: ['Clean CH-03 tubes', 'Run 4 chillers', 'CHW to 11 °C'] },
    rows: [[
      { title: 'kW/TR by chiller', sub: 'now', kind: 'chart', data: cats(['CH-01', 'CH-02', 'CH-03', 'CH-04', 'CH-05', 'CH-06'], [0.56, 0.57, 0.71, 0.56, 0.58, 0]).map(d => ({ ...d, st: d.v > 0.65 ? 'bad' : undefined })), colorBy: true, unit: 'kW/TR', dec: 2, refs: [{ y: 0.6, label: 'Design 0.60', color: 'base' }] },
      { title: 'Condenser approach by chiller', sub: '°C · 30 days', legend: [['CH-03', 'bad', 1], ['Others, average', 'base', 1]], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 1.3, ramp: [0.3, 2.6], noise: 0.06, dec: 1 }, b: { base: 1.2, noise: 0.05, dec: 1 } }, 'ap'), unit: '°C', dec: 1, series: [{ key: 'a', name: 'CH-03', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }], refs: [{ y: 2.5, label: 'Clean at 2.5', color: 'bad' }] },
      { title: 'Plant kW/TR by chillers running', sub: 'at 5,000–6,000 TR · 90 days', kind: 'chart', data: cats(['3 running', '4 running', '5 running', '6 running'], [0.74, 0.69, 0.76, 0.83]).map(d => ({ ...d, st: d.name === '4 running' ? 'good' : undefined })), colorBy: true, unit: 'kW/TR', dec: 2 }]],
  }),
  'capacity-sla': now => ({
    tiles: [{ label: 'IT power in use', value: '74', unit: '%', sub: '17.8 of 24 MW · 19.6 MW sold' }, { label: 'Racks live', value: '1,520', unit: 'of 2,080', sub: 'space 73 %' }, { label: 'Thermal SLA breaches', value: '18', unit: 'min this month', sub: 'hall 2 row E now', st: 'bad' }, { label: 'Racks above contract', value: '7', unit: 'racks', sub: 'H3-R14-22 worst', st: 'warn' }, { label: 'Power uptime at rack', value: '100', unit: '%', sub: '2N held' }],
    main: { title: 'Capacity by hall', sub: 'MW · design, sold and used', legend: [['Design', 'base', 1], ['Sold', 'soft', 1], ['Used', 'main', 1]], kind: 'chart', data: cats(['Hall 1', 'Hall 2', 'Hall 3', 'Hall 4'], { d: [6, 6, 6, 6], s: [5.6, 5.2, 5.1, 3.7], u: [4.9, 4.6, 4.6, 3.7] }), unit: 'MW', dec: 1, series: [{ key: 'd', name: 'Design', color: 'base' }, { key: 's', name: 'Sold', color: 'soft' }, { key: 'u', name: 'Used' }] },
    finding: { agent: 'Capacity & SLA Agent', lines: ['Hall 4 has the most room to sell: 2.3 MW of power and 140 racks. Hall 1 is near full.', 'Seven racks draw more than contracted; H3-R14-22 is the only one near a breaker limit. Offer the 16 kW upgrade.'], facts: [['Open SLA clock', 'hall 2 row E · 52 min', 'bad'], ['Racks above contract', '7'], ['Free to sell', '4.4 MW, 560 racks']], actions: ['Notice to the hall 3 tenant', 'Offer hall 4 capacity'] },
    rows: [[
      { title: 'Thermal SLA minutes by month', sub: 'minutes above 27 °C at rack inlet', kind: 'chart', data: months(now, { v: { base: 46, drift: -34, noise: 6, min: 0, dec: 0 } }, 'sl'), unit: 'min', dec: 0 },
      { title: 'Racks above contracted power', sub: '% of contract · now', kind: 'rows', data: cats(['H3-R14-22', 'H1-R03-11', 'H2-R09-04', 'H3-R07-18', 'H1-R12-02', 'H4-R02-09', 'H2-R15-21'], [143, 121, 116, 112, 108, 106, 104]).map(d => ({ ...d, st: d.v > 130 ? 'bad' : 'warn' })), colorBy: true, unit: '%' },
      { title: 'Redundancy held', sub: '% of time · last 30 days', kind: 'rows', data: cats(['UPS 2N', 'CRAH N+1', 'Chillers N+1', 'DG sets N+2', 'Utility 2 feeds'], [100, 98.7, 100, 99.2, 99.6]).map(d => ({ ...d, st: d.v < 99 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 1 }]],
  }),
  'carbon-renewables': now => ({
    tiles: [{ label: 'Renewable share', value: '41', unit: '%', sub: 'target 60 % · was 22 %' }, { label: 'Carbon per MWh IT', value: '0.63', unit: 't CO₂', sub: 'target 0.40' }, { label: 'Carbon this month', value: '8,070', unit: 't CO₂', sub: 'scope 2' }, { label: 'Green open access', value: '6.5', unit: 'MW contracted', sub: 'solar and wind, Maharashtra' }, { label: 'Saved vs grid power', value: '₹38', unit: 'lakh / month', sub: 'lower landed cost' }],
    main: { title: 'Renewable share by hour', sub: '% of facility power · 72 h', kind: 'trend', data: hours(now, 72, { v: { base: 41, cycle: 14, noise: 2, dec: 0 } }, 'rn'), unit: '%', dec: 0, yDomain: [0, 80], refs: [{ y: 60, label: 'Target 60 %', color: 'bad' }] },
    finding: { agent: 'Energy & Carbon Agent', lines: ['Green power covers 41 % of the campus, more by day when solar runs. The rest is grid power at 0.73 t CO₂ per MWh.', 'Each 0.01 of PUE is about 64 t CO₂ a year. Fixing the chiller plant and night fans cuts about 550 t a year.'], facts: [['Grid factor', '0.73 t CO₂/MWh'], ['Chiller and fan fixes', '−550 t a year'], ['Next GEOA tranche', '+5 MW wind, 2027']], actions: ['Fix chiller plant', 'Reset fan pressure'] },
    rows: [[
      { title: 'Power by source', sub: '% · month', kind: 'rows', data: cats(['Grid (MSEDCL)', 'Green open access, solar', 'Green open access, wind', 'Rooftop solar'], [59, 24, 15, 2]), unit: '%' },
      { title: 'Carbon per MWh of IT energy by month', sub: 't CO₂', kind: 'chart', data: months(now, { v: { base: 0.9, drift: -0.27, noise: 0.015, dec: 2 } }, 'cb'), unit: 't', dec: 2, yDomain: [0.3, 1], refs: [{ y: 0.4, label: 'Target 0.40', color: 'bad' }] },
      { title: 'Carbon by customer', sub: 't CO₂ · month', kind: 'rows', data: cats(['BFSI tenant (hall 2)', 'Cloud tenant (hall 1)', 'Retail colocation (hall 3)', 'Media tenant (hall 4)'], [2210, 2390, 2060, 1410]), unit: 't' }]],
  }),
  'power-resilience': now => ({
    tiles: [{ label: 'Time with full redundancy', value: '98.9', unit: '%', sub: 'target 99.8 %' }, { label: 'UPS-2B autonomy', value: '7.2', unit: 'min', sub: 'design 10 · string 3', st: 'warn' }, { label: 'DG sets ready', value: '15', unit: 'of 16', sub: 'DG-07 day tank 21 %', st: 'warn' }, { label: 'Fuel autonomy', value: '31', unit: 'h', sub: 'SLA 48 h', st: 'bad' }, { label: 'Utility outages', value: '2', unit: 'this year', sub: 'both carried by DG' }],
    main: { title: 'UPS-2B worst block internal resistance', sub: '% above baseline · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 9, ramp: [0.1, 50], noise: 1, dec: 0 } }, 'ri'), unit: '%', dec: 0, refs: [{ y: 25, label: 'Watch +25 %', color: 'warn' }, { y: 50, label: 'Replace +50 %', color: 'bad' }] },
    finding: { agent: 'Power Chain Agent', lines: ['Six blocks of UPS-2B string 3 are ageing; block 17 is +59 %. Autonomy is 7.2 minutes against 10.', 'DG-07 cannot be tested until its day tank is filled, and bulk fuel is below the 48-hour SLA until the tanker arrives.'], facts: [['Block 17', '8.9 mΩ · new 5.6', 'bad'], ['DG start time', '12–15 s'], ['Fuel order', '120 kL today']], actions: ['Change 6 blocks', 'Fill DG-07', 'Order fuel'] },
    rows: [[
      { title: 'Battery autonomy by UPS', sub: 'min at current load', kind: 'chart', data: cats(['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B'], [9.8, 9.6, 9.7, 7.2, 9.5, 9.9, 10.1, 9.7]).map(d => ({ ...d, st: d.v < 8 ? 'warn' : undefined })), colorBy: true, unit: 'min', yDomain: [0, 12], refs: [{ y: 5, label: 'Minimum 5', color: 'bad' }] },
      { title: 'DG day tank by set', sub: '% · now', kind: 'chart', data: Array.from({ length: 16 }, (_, i) => ({ name: two(i + 1), v: i === 6 ? 21 : Math.round(86 + 10 * R(`dt${i}`)), st: i === 6 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 0, barSize: 14, refs: [{ y: 80, label: 'Test needs 80 %', color: 'bad' }] },
      { title: 'DG start time, last tests', sub: 'seconds to rated voltage', kind: 'chart', data: cats(['DG-01', 'DG-02', 'DG-03', 'DG-04', 'DG-05', 'DG-06'], [12.1, 12.8, 13.4, 12.5, 14.6, 12.9]), unit: 's', dec: 1, refs: [{ y: 15, label: 'Limit 15 s', color: 'bad' }] }]],
  }),
  'hall-thermal-board': now => ({
    tiles: [{ label: 'Hottest inlet, hall 2', value: '29.4', unit: '°C', sub: 'SLA 27 °C', st: 'bad' }, { label: 'Racks above 27 °C', value: '9', unit: '', sub: 'row E, racks 14–22', st: 'bad' }, { label: 'CRAH-H2-06 airflow', value: '58', unit: '%', sub: 'fan 3 of 4 failed', st: 'bad' }, { label: 'Bypass air, hall 4', value: '34', unit: '%', sub: 'others 11 %', st: 'warn' }, { label: 'CRAH units healthy', value: '39', unit: 'of 40', sub: 'N+1 held in 3 halls' }],
    main: { title: 'Hottest rack inlet by hall', sub: '°C · 48 h', legend: [['Hall 2', 'bad', 1], ['Other halls, average', 'base', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 24.6, ramp: [0.94, 4.6], noise: 0.25, dec: 1 }, b: { base: 24.5, noise: 0.25, dec: 1 } }, 'ht'), unit: '°C', dec: 1, yDomain: [20, 31], refs: [{ y: 27, label: 'SLA 27 °C', color: 'bad' }], series: [{ key: 'a', name: 'Hall 2', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'Thermal & Airflow Agent', lines: ['Row E of hall 2 went above 27 °C when CRAH-H2-06 lost one of its four fans. Its neighbours are at 92 % and cannot cover the row end.', 'Push H2-05, H2-07 and H2-10 to 100 % and swap the fan module in two hours.'], facts: [['SLA clock', '52 min', 'bad'], ['Credit at risk', '₹15.6 lakh'], ['Fan module', 'in store, hot-swap']], actions: ['Boost H2-05, 07, 10', 'Swap fan module', 'Tell the tenant'] },
    rows: [[
      { title: 'Rack inlet by row, hall 2', sub: '°C · hottest of each row', kind: 'chart', data: ROWS.map((r, i) => ({ name: r, v: i === 4 ? 29.4 : i === 3 || i === 5 ? 26.4 : Math.round((23.2 + 1.4 * R(`rw${i}`)) * 10) / 10 })).map(d => ({ ...d, st: d.v > 27 ? 'bad' : d.v > 26 ? 'warn' : undefined })), colorBy: true, unit: '°C', yDomain: [18, 31], barSize: 14 },
      { title: 'CRAH fan speed, hall 2', sub: '% · now', kind: 'chart', data: Array.from({ length: 10 }, (_, i) => ({ name: two(i + 1), v: i === 5 ? 100 : i === 4 || i === 6 ? 92 : i === 9 ? 0 : 85, st: i === 5 ? 'bad' : i === 4 || i === 6 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 0 },
      { title: 'Bypass air by hall', sub: '% of CRAH air not through IT', kind: 'chart', data: cats(['Hall 1', 'Hall 2', 'Hall 3', 'Hall 4'], [10, 12, 11, 34]).map(d => ({ ...d, st: d.v > 20 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 0, refs: [{ y: 20, label: 'Limit 20 %', color: 'bad' }] }]],
  }),
});

export default {
  campus: Campus, 'hall-thermal': HallThermal, 'power-chain': PowerChain, 'ups-batteries': UpsBatteries, 'cooling-plant': CoolingPlant, 'dg-fuel': DgFuel, 'rack-power': RackPower,
  'dc-cameras': DcCams, ...boards,
};
