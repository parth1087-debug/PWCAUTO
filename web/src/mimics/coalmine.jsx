/* Smart Coal Mine (Brahmani Coal Mining, Nandira OCP): pit map with shovels, dumpers and haul roads, HEMM fleet and tyres,
   slope radar of the east wall, pit-to-rake, CHP and pit services flows, mine cameras, belt inspection and boards. */
import React from 'react';
import { Mimic, Title, useMimic, MiniTrend } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, MONO, Chip, Panel, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, HOUR } from '../shared/analytics/gen.js';

const stC = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');
const stT = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');
/** Point at fraction f along a polyline. */
function along(pts, f) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); const tot = seg.reduce((a, b) => a + b, 0);
  let d = f * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const k = d / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= seg[i]; }
  return pts[pts.length - 1];
}
const Dumper = ({ x, y, col = 'var(--m-text)', laden }) => <g><rect x={x - 6} y={y - 3.5} width={12} height={7} rx="1.5" style={{ fill: col }} />{laden && <rect x={x - 5} y={y - 6} width={8} height={3} rx="1" style={{ fill: '#3a3a3a' }} />}</g>;

/* ---------------- pit map ---------------- */
const RAMP1 = [[330, 452], [250, 420], [190, 330], [150, 200], [120, 120], [96, 84]];
const RAMP2 = [[470, 452], [600, 430], [700, 360], [760, 250], [800, 150], [850, 90]];
const SHOVELS = [['SH-01', 300, 168, 'OB-2'], ['SH-03', 545, 196, 'OB-3'], ['SH-04', 640, 312, 'OB-4'], ['SH-02', 420, 392, 'seam III'], ['SH-05', 268, 372, 'seam II']];

function PitMap({ c }) {
  const m = useMimic(); const sel = m.sel;
  const q3 = m.read('SH-03', 'queue'); const n3 = Math.round(m.read('SH-03', 'trucks').v ?? 8); const radar = m.read('SSR-01', 'vel');
  return <g>
    <Title x={16} y={28}>Pit map · shovels, dumpers, haul roads, in-pit crushers and the CHP · live from the FMS</Title>
    <rect x={12} y={40} width={916} height={548} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    {/* benches as nested contours */}
    {[0, 1, 2, 3, 4, 5].map(k => <path key={k} d={`M${120 + k * 38} ${100 + k * 30} Q${450} ${60 + k * 34} ${820 - k * 40} ${110 + k * 30} Q${840 - k * 40} ${300} ${760 - k * 36} ${470 - k * 6} Q${450} ${520 - k * 12} ${150 + k * 34} ${470 - k * 6} Q${90 + k * 36} ${300} ${120 + k * 38} ${100 + k * 30} Z`}
      style={{ fill: `rgba(120,128,138,${0.05 + k * 0.035})`, stroke: 'var(--m-eq-3)', strokeWidth: 1, strokeDasharray: k === 0 ? '0' : '4 3' }} />)}
    <text x={150} y={92} style={T(9.5, 600, MUT)}>RL 220 · pit top</text><text x={392} y={420} style={T(9.5, 600, MUT)}>RL 60 · seam II floor</text>
    {/* east wall radar area */}
    <path d="M700 170 L770 160 L790 250 L730 268 Z" style={{ fill: radar.st === 'bad' ? 'rgba(229,72,77,.22)' : 'rgba(232,163,23,.15)', stroke: radar.st === 'bad' ? BAD : WARN, strokeWidth: 1.6, strokeDasharray: '5 3', cursor: 'pointer' }} onClick={() => m.select('SSR-01')} />
    <text x={796} y={190} style={T(10.5, 700, radar.st === 'bad' ? BAD : WARN_T)}>E-7 · {nf(radar.v, 1)} mm/day</text><text x={796} y={204} style={T(9.5, 400, MUT)}>east wall · radar SSR-01</text>
    <g onClick={() => m.select('SSR-01')} style={{ cursor: 'pointer' }}><rect x={870} y={250} width={30} height={18} rx="3" style={{ fill: 'var(--m-text)' }} /><path d="M870 259 l-14 -10 v20 z" style={{ fill: 'var(--m-text)' }} /><text x={885} y={282} textAnchor="middle" style={T(9, 600, MUT)}>SSR-01</text></g>
    <g onClick={() => m.select('SSR-02')} style={{ cursor: 'pointer' }}><rect x={28} y={262} width={30} height={18} rx="3" style={{ fill: 'var(--m-text)' }} /><path d="M58 271 l14 -10 v20 z" style={{ fill: 'var(--m-text)' }} /><text x={43} y={294} textAnchor="middle" style={T(9, 600, MUT)}>SSR-02</text></g>
    {/* haul roads */}
    {[[RAMP1, 'Ramp 1 → dump D-2'], [RAMP2, 'Ramp 2 → dump D-5']].map(([p, l], i) => <g key={i}><polyline points={p.map(q => q.join(',')).join(' ')} style={{ fill: 'none', stroke: '#9aa3ad', strokeWidth: 9, strokeLinejoin: 'round', opacity: 0.55 }} />
      <polyline points={p.map(q => q.join(',')).join(' ')} style={{ fill: 'none', stroke: '#fff', strokeWidth: 1, strokeDasharray: '6 6' }} /><text x={along(p, i ? 0.55 : 0.82)[0] + (i ? 14 : -14)} y={along(p, i ? 0.55 : 0.82)[1]} textAnchor={i ? 'start' : 'end'} style={T(10, 650)}>{l}</text></g>)}
    <polyline points="545,196 600,250 700,360" style={{ fill: 'none', stroke: '#9aa3ad', strokeWidth: 6, opacity: 0.5 }} /><polyline points="300,168 230,250 190,330" style={{ fill: 'none', stroke: '#9aa3ad', strokeWidth: 6, opacity: 0.5 }} />
    <polyline points="640,312 700,360" style={{ fill: 'none', stroke: '#9aa3ad', strokeWidth: 6, opacity: 0.5 }} />
    {/* dumps */}
    <path d="M40 54 h110 l-14 30 h-82 z" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} /><text x={95} y={73} textAnchor="middle" style={T(10, 700)}>Dump D-2</text>
    <path d="M800 54 h110 l-14 30 h-82 z" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} /><text x={855} y={73} textAnchor="middle" style={T(10, 700)}>Dump D-5</text>
    {/* dumpers moving on roads */}
    {Array.from({ length: 7 }, (_, i) => { const [x, y] = along(RAMP2, (i + 0.5) / 7); const hot = i === 3; return <g key={'r2' + i} onClick={() => hot && m.select('DT-114')} style={{ cursor: hot ? 'pointer' : 'default' }}><Dumper x={x} y={y} laden={i % 2 === 0} col={hot ? stT(m.read('DT-114', 'tyre_temp').st) : 'var(--m-text)'} />{hot && <text x={x + 10} y={y + 14} style={T(9.5, 700, BAD)}>DT-114 · {nf(m.read('DT-114', 'tyre_temp').v, 0)} °C tyre</text>}</g>; })}
    {Array.from({ length: 5 }, (_, i) => { const [x, y] = along(RAMP1, (i + 0.4) / 5); return <Dumper key={'r1' + i} x={x} y={y} laden={i % 2 === 1} />; })}
    {/* queue at SH-03 */}
    {Array.from({ length: Math.max(0, n3 - 2) }, (_, i) => <Dumper key={'q' + i} x={570 + (i % 3) * 16} y={222 + Math.floor(i / 3) * 12} col={q3.st === 'good' ? 'var(--m-text)' : WARN_T} />)}
    {/* in-pit crushers and conveyor to CHP */}
    {[['IPC-01', 452, 470], ['IPC-02', 320, 470]].map(([a, x, y]) => <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><rect x={x - 18} y={y - 12} width={36} height={24} rx="3" style={{ fill: 'var(--m-eq-2)', stroke: stC(m.assetState(a)), strokeWidth: 1.5 }} /><text x={x} y={y + 4} textAnchor="middle" style={T(8.5, 700)}>{a}</text></g>)}
    <polyline points="338,470 434,470 470,470 620,540 760,540" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 3 }} /><text x={640} y={532} style={T(9.5, 600, 'var(--brand)')}>pit conveyor to CHP</text>
    {/* CHP, silos, rail */}
    <g onClick={() => m.select('CR-02')} style={{ cursor: 'pointer' }}><rect x={760} y={510} width={60} height={46} rx="4" style={{ fill: 'var(--m-eq-2)', stroke: stC(m.assetState('CV-02')), strokeWidth: 1.6 }} /><text x={790} y={530} textAnchor="middle" style={T(9.5, 700)}>CHP</text><text x={790} y={544} textAnchor="middle" style={T(8.5, 400, MUT)}>CR-01/02</text></g>
    {['SILO-01', 'SILO-02'].map((a, i) => { const lv = m.read(a, 'level'); const x = 846 + i * 36; return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={500} width={28} height={56} rx="4" style={{ fill: 'var(--bg)', stroke: stC(lv.st), strokeWidth: 1.6 }} /><rect x={x + 2} y={554 - 52 * (lv.v ?? 50) / 100} width={24} height={52 * (lv.v ?? 50) / 100} style={{ fill: '#3a3a3a', opacity: 0.75 }} />
      <text x={x + 14} y={496} textAnchor="middle" style={{ ...T(9, 700, stT(lv.st)), ...NUM }}>{nf(lv.v, 0)} %</text></g>; })}
    <line x1={600} x2={920} y1={572} y2={572} style={{ stroke: 'var(--m-text)', strokeWidth: 2 }} />{Array.from({ length: 14 }, (_, i) => <rect key={i} x={604 + i * 22} y={562} width={19} height={9} rx="1" style={{ fill: i > 10 ? 'var(--m-eq-3)' : '#3a3a3a' }} />)}
    <text x={604} y={556} style={T(9.5, 600, MUT)}>rake R-1412 at the loader</text>
    {/* shovels and dragline */}
    {SHOVELS.map(([a, x, y, b]) => { const st = m.assetState(a); const isC = a === 'SH-02' || a === 'SH-05';
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        {sel === a && <circle cx={x} cy={y} r={20} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />}
        <circle cx={x} cy={y} r={13} style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stC(st), strokeWidth: st === 'good' ? 1.5 : 2.2 }} />
        <path d={`M${x - 6} ${y + 4} l8 -10 l6 4`} style={{ fill: 'none', stroke: 'var(--m-text)', strokeWidth: 2.4, strokeLinecap: 'round' }} />
        <text x={x + 18} y={y - 4} style={T(10.5, 700, stT(st))}>{a}</text>
        <text x={x + 18} y={y + 9} style={{ ...T(9.5, 400, MUT), ...NUM }}>{b} · {isC ? `${nf(m.read(a, 'rate').v, 0)} t/h` : `q ${nf(m.read(a, 'queue').v, 1)} min`}</text></g>; })}
    <g onClick={() => m.select('DL-01')} style={{ cursor: 'pointer' }}><rect x={170} y={234} width={26} height={20} rx="3" style={{ fill: 'var(--m-eq-2)', stroke: stC(m.assetState('DL-01')), strokeWidth: 1.5 }} /><line x1={183} y1={236} x2={238} y2={200} style={{ stroke: 'var(--m-text)', strokeWidth: 2 }} />
      <text x={160} y={272} style={T(10.5, 700)}>DL-01</text><text x={160} y={285} style={{ ...T(9.5, 400, MUT), ...NUM }}>{nf(m.read('DL-01', 'rate').v, 0)} bcm/h</text></g>
    {[['DR-01', 360, 120], ['DR-02', 470, 112]].map(([a, x, y]) => <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><rect x={x - 4} y={y - 14} width={8} height={18} style={{ fill: 'var(--m-text)' }} /><text x={x + 8} y={y} style={T(9, 600, MUT)}>{a}</text></g>)}
    <g onClick={() => m.select('PMP-01')} style={{ cursor: 'pointer' }}><ellipse cx={560} cy={448} rx={30} ry={10} style={{ fill: 'rgba(79,163,199,.35)', stroke: stC(m.assetState('PMP-01')) }} /><text x={594} y={464} style={T(9.5, 600, MUT)}>main sump · {nf(m.read('PMP-01', 'sump').v, 1)} m</text></g>
    <text x={914} y={582} textAnchor="end" style={T(9.5, 400, MUT)}>click a shovel, dumper, crusher, silo or the radar area for its values</text>

    <LiveTile a="SH-03" t="queue" x={940} y={40} w={160} h={62} label="Queue at SH-03" sub="normal 2.4 min" />
    <LiveTile a="SSR-01" t="vel" x={1108} y={40} w={160} h={62} label="East wall E-7" sub="alarm 2 mm/day" />
    <LiveTile a="COA-01" t="ash" x={940} y={110} w={160} h={62} label="Ash on silo feed" sub="G12 below 42 %" />
    <LiveTile a="SILO-02" t="level" x={1108} y={110} w={160} h={62} label="Silo 2 level" sub="rake due in 3 h" />
    <Panel x={940} y={182} w={328} h={238} title="Shovels and dumpers" sub="FMS · this shift" />
    {['SHOVEL', 'DUMPERS', 'QUEUE', 'UTIL.'].map((h, i) => <text key={h} x={[952, 1050, 1130, 1212][i]} y={222} style={T(9.5, 700, MUT)}>{h}</text>)}
    {['SH-01', 'SH-03', 'SH-04', 'SH-02', 'SH-05'].map((a, i) => { const y = 246 + i * 32; const q = m.read(a, 'queue'), u = m.read(a, 'util'); const tr = m.read(a, 'trucks');
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={952} y={y} style={T(11, 700, stT(m.assetState(a)))}>{a}</text><text x={952} y={y + 12} style={T(9, 400, MUT)}>{SHOVELS.find(s => s[0] === a)[3]}</text>
        <text x={1050} y={y} style={{ ...T(11, 650, stT(tr.st)), ...NUM }}>{tr.v == null ? '4' : nf(tr.v, 0)}</text>
        <text x={1130} y={y} style={{ ...T(11, 650, stT(q.st)), ...NUM }}>{nf(q.v, 1)} min</text>
        <HBar x={1212} y={y - 8} w={44} h={7} f={(u.v ?? 0) / 100} col={u.st === 'good' ? 'var(--brand)' : WARN} /></g>; })}
    <Panel x={940} y={430} w={328} h={158} title="Today against plan" />
    {[['Coal dispatched', '65,800 t', 'plan 68,500'], ['Overburden removed', '1,42,500 bcm', 'plan 1,50,700'], ['Stripping ratio', '2.17 bcm/t', 'plan 2.20'], ['HSD per bcm', '0.99 L', 'target 0.92']].map(([k, v, s], i) =>
      <g key={k}><text x={952} y={462 + i * 31} style={T(10, 400, MUT)}>{k}</text><text x={1256} y={462 + i * 31} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{v}</text><text x={1256} y={475 + i * 31} textAnchor="end" style={T(9, 400, MUT)}>{s}</text></g>)}
    <EventCard c={c} a="SSR-01" x={12} y={600} w={1256} h={146} n={150} />
  </g>;
}
function MineMap({ c }) { return <Mimic c={c} w={1280} h={760} note="positions from the FMS every 10 s; radar areas from the slope radar every 6 min"><PitMap c={c} /></Mimic>; }

/* ---------------- HEMM fleet and tyres ---------------- */
const DUMPERS = ['DT-101', 'DT-104', 'DT-107', 'DT-110', 'DT-114', 'DT-118', 'DC-201', 'DC-205', 'DC-209'];
const TYRES = ['FL', 'FR', 'RLO', 'RLI', 'RRI', 'RRO'];
function Fleet({ c }) {
  const m = useMimic();
  return <g>
    <Title x={16} y={28}>HEMM fleet · payload, cycle, speed, fuel and the six tyres of each dumper</Title>
    <Panel x={12} y={40} w={916} h={420} title="Dumpers" sub="FMS, OEM telematics and TPMS · last trip" />
    {['DUMPER', 'PAYLOAD', 'CYCLE', 'SPEED LADEN', 'FUEL', 'TYRE TEMPERATURE (FL FR · RLO RLI RRI RRO)', 'STATE'].map((h, i) => <text key={h} x={[26, 140, 232, 318, 420, 504, 846][i]} y={80} style={T(9.5, 700, MUT)}>{h}</text>)}
    {DUMPERS.map((a, i) => { const y = 108 + i * 38; const st = m.assetState(a); const hot = m.read(a, 'tyre_temp');
      const temps = TYRES.map((_, k) => a === 'DT-114' ? (k === 0 ? hot.v : 72 + 7 * R(`ty${k}`)) : (hot.v ?? 70) - (k === 0 ? 0 : 3 + 6 * R(`${a}${k}`)));
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        {m.sel === a && <rect x={18} y={y - 20} width={904} height={34} rx="4" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 1.6 }} />}
        <text x={26} y={y} style={T(11.5, 700, stT(st))}>{a}</text><text x={26} y={y + 12} style={T(9, 400, MUT)}>{a.startsWith('DC') ? '100 t · coal' : '190 t · OB'}</text>
        {[['payload', 140, 0], ['cycle', 232, 1], ['speed', 318, 0], ['fuel', 420, 0]].map(([t, x, d]) => { const r = m.read(a, t); return <text key={t} x={x} y={y} style={{ ...T(11.5, 650, stT(r.st)), ...NUM }}>{nf(r.v, d)}<tspan style={T(9, 400, MUT)}> {r.unit}</tspan></text>; })}
        {temps.map((tv, k) => { const x = 504 + k * 52 + (k >= 2 ? 16 : 0); const s = tv > 85 ? 'bad' : tv > 80 ? 'warn' : 'good';
          return <g key={k}><rect x={x} y={y - 14} width={44} height={20} rx="4" style={{ fill: s === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stC(s), strokeWidth: s === 'good' ? 1 : 1.6 }} />
            <text x={x + 22} y={y} textAnchor="middle" style={{ ...T(10.5, 650, stT(s)), ...NUM }}>{nf(tv, 0)}</text></g>; })}
        <Chip x={846} y={y - 13} label={st === 'bad' ? 'Tyre bay' : st === 'warn' ? 'Watch' : 'Running'} kind={st === 'good' ? 'good' : st} /></g>; })}
    <text x={26} y={450} style={T(9.5, 400, MUT)}>Tyre limit 85 °C · cold set 7.0 bar front, 6.5 bar rear · showing 9 of 62 dumpers</text>

    <Panel x={940} y={40} w={328} h={260} title="Shovel match" sub="dumpers assigned ÷ needed" />
    {[['SH-01', 5, 5.0], ['SH-03', null, 5.2], ['SH-04', 3, 5.1]].map(([a, fix, need], i) => { const y = 80 + i * 70; const n = fix ?? Math.round(m.read(a, 'trucks').v ?? 8); const mf = n / need; const s = mf > 1.3 || mf < 0.75 ? 'bad' : mf > 1.15 || mf < 0.9 ? 'warn' : 'good';
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={952} y={y} style={T(11.5, 700)}>{a}</text><text x={1256} y={y} textAnchor="end" style={{ ...T(12, 700, stT(s)), ...NUM }}>match {nf(mf, 2)}</text>
        <HBar x={952} y={y + 10} w={304} h={10} f={mf / 2} col={s === 'good' ? 'var(--brand)' : s === 'warn' ? WARN : BAD} />
        <line x1={952 + 152} x2={952 + 152} y1={y + 6} y2={y + 24} style={{ stroke: 'var(--m-text)', strokeDasharray: '2 2' }} />
        <text x={952} y={y + 38} style={T(9.5, 400, MUT)}>{n} assigned · {nf(need, 1)} needed · queue {nf(m.read(a, 'queue').v, 1)} min</text></g>; })}
    <LiveTile a="DT-114" t="tyre_temp" x={940} y={310} w={160} h={62} label="DT-114 front left" sub="limit 85 °C" />
    <LiveTile a="SH-04" t="util" x={1108} y={310} w={160} h={62} label="SH-04 utilisation" sub="target 76 %" />
    <Panel x={940} y={382} w={328} h={78} title="DT-114 tyre temperature · 24 h" />
    <MiniTrend a="DT-114" t="tyre_temp" x={952} y={404} w={304} h={46} />
    <Panel x={12} y={472} w={1256} h={112} title="Haul roads · site TKPH against the tyre rating" sub="TKPH from load, laden speed and haul length · rating 1,180" />
    {[['D-5 via ramp 2', 4.2, 1340], ['D-5 via ramp 1', 4.8, 1210], ['D-2 via ramp 1', 3.1, 980], ['IPC-01 coal', 1.9, 760], ['IPC-02 coal', 1.7, 720]].map(([r, km, tk], i) => { const x = 24 + i * 248; const s = tk > 1180 ? 'bad' : tk > 1100 ? 'warn' : 'good';
      return <g key={r}><text x={x} y={512} style={T(10.5, 650)}>{r}</text><text x={x + 232} y={512} textAnchor="end" style={{ ...T(11.5, 700, stT(s)), ...NUM }}>{nf(tk, 0)}</text>
        <HBar x={x} y={522} w={232} h={8} f={tk / 1600} col={s === 'good' ? 'var(--brand)' : s === 'warn' ? WARN : BAD} /><line x1={x + 232 * 1180 / 1600} x2={x + 232 * 1180 / 1600} y1={518} y2={534} style={{ stroke: BAD, strokeWidth: 1.5 }} />
        <text x={x} y={552} style={T(9.5, 400, MUT)}>{nf(km, 1)} km one way{i === 0 ? ' · DT-114 is on this haul' : ''}</text></g>; })}
    <EventCard c={c} a="DT-114" x={12} y={596} w={620} h={150} n={88} />
    <EventCard c={c} a="SH-03" x={644} y={596} w={624} h={150} n={88} />
  </g>;
}
function HemmFleet({ c }) { return <Mimic c={c} w={1280} h={760} note="TPMS on every tyre every 30 s; payload and cycle from the FMS each trip"><Fleet c={c} /></Mimic>; }

/* ---------------- slope radar ---------------- */
function Radar({ c }) {
  const m = useMimic(); const v = m.read('SSR-01', 'vel').v ?? 3.6; const COLS = 30, ROWS = 12; const X0 = 30, Y0 = 84, CW = 28, RH = 29;
  const cell = (r, col) => { const d = Math.hypot((col - 19) / 3.2, (r - 4.5) / 2.2); return 0.3 + 0.5 * R(`rv${r}${col}`) + Math.max(0, (v - 0.4) * Math.exp(-d * d)); };
  /* inverse velocity: 20 points over the last 48 h, and the straight-line trend to zero about 6 days ahead (as in the diagnosis) */
  const N = 20; const pts = Array.from({ length: N }, (_, i) => { const h = -48 + i * 48 / (N - 1); const vel = 0.6 + (v - 0.6) * Math.pow(i / (N - 1), 1.6); return [h, 1 / vel]; });
  const px = h => 952 + (h + 48) / 198 * 304, py = y => 560 - y * 108; const last = pts[N - 1];
  return <g>
    <Title x={16} y={28}>Slope stability radar · east wall velocity map, area E-7 and the inverse velocity trend</Title>
    <rect x={12} y={40} width={916} height={460} rx="8" style={{ fill: '#141820' }} />
    <text x={26} y={62} style={T(10.5, 700, '#c9d1da', { letterSpacing: '.07em' })}>SSR-01 · EAST WALL · WALL VELOCITY, mm/day · LAST SCAN</text>
    <text x={914} y={62} textAnchor="end" style={{ ...T(10, 400, '#8b96a3'), ...MONO }}>scan every 6 min · 2 m pixels</text>
    {Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, col) => { const val = cell(r, col);
      return <rect key={`${r}-${col}`} x={X0 + col * CW} y={Y0 + r * RH} width={CW - 1} height={RH - 1} style={{ fill: ironbow(val / 4.2) }} />; }))}
    {[0, 3, 6, 9].map(r => <text key={r} x={X0 + COLS * CW + 6} y={Y0 + r * RH + 16} style={{ ...T(9, 400, '#8b96a3'), ...MONO }}>RL {200 - r * 10}</text>)}
    <rect x={X0 + 15 * CW} y={Y0 + 2 * RH} width={9 * CW} height={6 * RH} style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 2, strokeDasharray: '6 3' }} />
    <text x={X0 + 15 * CW + 4} y={Y0 + 2 * RH - 6} style={T(10.5, 700, '#ff5a5f')}>AREA E-7 · {nf(v, 1)} mm/day · 60 m wide</text>
    <path d={`M${X0} ${Y0 + 9.5 * RH} L${X0 + COLS * CW} ${Y0 + 8.5 * RH}`} style={{ stroke: '#c9d1da', strokeWidth: 2, strokeDasharray: '8 4' }} /><text x={X0 + 8} y={Y0 + 9.5 * RH + 16} style={T(9.5, 600, '#c9d1da')}>haul ramp 2 (closed below E-7)</text>
    <defs><linearGradient id="cm-ib" x1="0" x2="1">{[0, 0.25, 0.5, 0.75, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
    <rect x={30} y={472} width={220} height={8} rx="2" style={{ fill: 'url(#cm-ib)' }} /><text x={30} y={466} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>0</text><text x={250} y={466} textAnchor="end" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>4 mm/day</text>
    <text x={914} y={486} textAnchor="end" style={T(9.5, 400, '#8b96a3')}>alarm 2 mm/day: inspect and stop work below · 5 mm/day: evacuate the danger zone</text>

    <LiveTile a="SSR-01" t="vel" x={940} y={40} w={160} h={62} label="E-7 velocity" sub="alarm 2 mm/day" />
    <LiveTile a="SSR-01" t="disp" x={1108} y={40} w={160} h={62} label="E-7 movement, 7 days" sub="limit 15 mm" />
    <LiveTile a="SSR-02" t="vel" x={940} y={110} w={160} h={62} label="West wall, worst area" sub="alarm 2 mm/day" />
    <LiveTile a="PMP-01" t="sump" x={1108} y={110} w={160} h={62} label="Main sump level" sub="keep below 2.5 m" />
    <Panel x={940} y={182} w={328} h={130} title="E-7 velocity · 48 h" />
    <MiniTrend a="SSR-01" t="vel" x={952} y={206} w={304} h={94} />
    <Panel x={940} y={322} w={328} h={278} title="Inverse velocity" sub="1 ÷ mm/day · 48 h and trend" />
    <text x={1256} y={360} textAnchor="end" style={T(9.5, 650, BAD)}>trend reaches zero in 5 to 7 days</text>
    <line x1={952} x2={1256} y1={py(0)} y2={py(0)} style={{ stroke: 'var(--m-eq-3)' }} />
    <line x1={px(0)} x2={px(0)} y1={370} y2={py(0)} style={{ stroke: 'var(--m-eq-3)', strokeDasharray: '2 3' }} /><text x={px(0) + 4} y={380} style={T(9, 400, MUT)}>now</text>
    <polyline points={pts.map(([h, y]) => `${px(h)},${py(y)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
    {pts.map(([h, y], i) => <circle key={i} cx={px(h)} cy={py(y)} r="2.4" style={{ fill: 'var(--brand)' }} />)}
    <line x1={px(0)} y1={py(last[1])} x2={px(144)} y2={py(0)} style={{ stroke: BAD, strokeWidth: 1.6, strokeDasharray: '5 4' }} /><circle cx={px(144)} cy={py(0)} r="4" style={{ fill: BAD }} />
    {[[-48, '−48 h'], [72, '+3 d'], [144, '+6 d']].map(([h, l]) => <text key={l} x={px(h)} y={py(0) + 13} textAnchor={h < 0 ? 'start' : 'middle'} style={{ ...T(9, 400, MUT), ...NUM }}>{l}</text>)}
    <text x={952} y={594} style={T(9.5, 400, MUT)}>A falling line means the wall speeds up. It is a guide only.</text>
    <Panel x={12} y={512} w={916} h={88} title="What the agent joins" />
    {[['Rain', '46 mm two days ago'], ['Main sump', '3.9 m · keep below 2.5 m'], ['Drain holes RL 140', 'little water: blocked?'], ['Traffic below', 'ramp 2 · 5 dumpers an hour']].map(([k, val], i) =>
      <g key={k}><text x={26 + i * 228} y={556} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={26 + i * 228} y={574} style={T(11.5, 600, i === 3 ? BAD : 'var(--m-text)')}>{val}</text></g>)}
    <EventCard c={c} a="SSR-01" x={12} y={612} w={1256} h={134} n={150} />
  </g>;
}
function SlopeRadar({ c }) { return <Mimic c={c} w={1280} h={760} note="radar data from the vendor server; the agent adds rain, sump level and the routes below each area"><Radar c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const MineFlow = makeFlow({ title: 'Pit to rake · overburden and coal, in-pit crushing, CHP, silos and rapid loading', note: 'FMS, PLC SCADA and analyser values; one view of the whole chain',
  zones: [
    { label: 'OVERBURDEN · DRILL → SHOVEL → DUMPER → DUMP', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'DR-01', kind: 'press', label: 'Drill 1', vals: [['holes', 'Holes this shift'], ['pen', 'Penetration']] }, { a: 'SH-03', kind: 'robot', label: 'Shovel SH-03', vals: [['prod', 'Loading rate'], ['queue', 'Queue'], ['trucks', 'Dumpers']] },
      { a: 'DT-114', kind: 'machine', label: 'Dumper DT-114', vals: [['payload', 'Payload'], ['tyre_temp', 'Hottest tyre'], ['speed', 'Speed laden']] }, { a: 'DL-01', kind: 'robot', label: 'Dragline DL-01', vals: [['rate', 'Rehandle'], ['swing', 'Swing cycle']] }] },
    { label: 'COAL · FACE → IN-PIT CRUSHER → CHP → SILO → RAKE', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'SH-02', kind: 'robot', label: 'Coal shovel SH-02', vals: [['rate', 'Coal rate'], ['ash_face', 'Ash at face']] }, { a: 'IPC-01', kind: 'mill', label: 'In-pit crusher 1', vals: [['rate', 'Throughput'], ['oversize', 'Lumps > 300 mm']] },
      { a: 'CV-02', kind: 'conveyor', label: 'Conveyor CV-02', vals: [['tph', 'Belt load'], ['drift', 'Belt drift'], ['speed', 'Speed']] }, { a: 'SILO-02', kind: 'silo', label: 'Silo 2', vals: [['level', 'Level'], ['stock', 'Coal']] }, { a: 'RLS-01', kind: 'silo', label: 'Rapid loader', vals: [['load_time', 'Last rake'], ['rate', 'Rate']] }] }],
  side: { title: 'Mine today', tiles: [['SH-03', 'queue', 'Queue at SH-03', 'normal 2.4 min'], ['COA-01', 'ash', 'Ash on silo feed', 'G12 below 42 %'], ['CV-02', 'drift', 'CV-02 drift', 'limit 40 mm'], ['RLS-01', 'load_time', 'Rake loading', 'normal 1.0 h']], event: 'RLS-01', eventH: 250,
    notes: ['A slow CV-02 empties silo 2: the next rake waits and demurrage starts after 5 h free time.'] } });

const ChpFlow = makeFlow({ title: 'Coal handling plant · crushers, conveyors, analyser, silos, rapid loading and weighbridge', note: 'CHP PLC values over OPC UA; analyser every minute on CV-03',
  zones: [
    { label: 'CRUSHING AND CONVEYING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'CR-01', kind: 'mill', label: 'Crusher 1', vals: [['rate', 'Throughput'], ['amps', 'Current']] }, { a: 'CV-01', kind: 'conveyor', label: 'Conveyor CV-01', vals: [['tph', 'Belt load'], ['drift', 'Drift']] },
      { a: 'CR-02', kind: 'mill', label: 'Crusher 2', vals: [['rate', 'Throughput'], ['bearing', 'Bearing']] }, { a: 'CV-02', kind: 'conveyor', label: 'Conveyor CV-02', vals: [['tph', 'Belt load'], ['drift', 'Drift'], ['spill', 'Spillage']] }, { a: 'COA-01', kind: 'column', label: 'Coal analyser', vals: [['ash', 'Ash'], ['gcv', 'GCV'], ['moist', 'Moisture']] }] },
    { label: 'SILOS, RAPID LOADING AND WEIGHING', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'CV-03', kind: 'conveyor', label: 'Silo shuttle CV-03', vals: [['tph', 'Belt load'], ['speed', 'Speed']] }, { a: 'SILO-01', kind: 'silo', label: 'Silo 1', vals: [['level', 'Level'], ['stock', 'Coal']] },
      { a: 'SILO-02', kind: 'silo', label: 'Silo 2', vals: [['level', 'Level'], ['stock', 'Coal']] }, { a: 'RLS-01', kind: 'silo', label: 'Rapid loader', vals: [['load_time', 'Last rake'], ['rate', 'Rate'], ['wagon_off', 'Wagons off band']] }, { a: 'WB-01', kind: 'machine', label: 'Rail weighbridge', vals: [['avg', 'Wagon load'], ['over', 'Overloaded']] }] }],
  side: { title: 'CV-02 and loading', tiles: [['CV-02', 'drift', 'CV-02 belt drift', 'limit 40 mm'], ['CV-02', 'tph', 'CV-02 load', 'normal 1,800 t/h'], ['SILO-02', 'level', 'Silo 2', 'keep above 60 %'], ['COA-01', 'gcv', 'GCV', 'G12 3,700–4,000']], event: 'CV-02', eventH: 250,
    notes: ['A seized return idler pushes the belt to one side; slowing the belt hides the drift but starves the silo.'] } });

const PitServices = makeFlow({ title: 'Pit services · slope radar, dewatering, dust control, air quality and vehicle safety', note: 'radar, pump PLC, CAAQMS and the proximity and fatigue system',
  zones: [
    { label: 'WALLS AND WATER', x: 12, y: 44, w: 916, h: 290, link: false, units: [{ a: 'SSR-01', kind: 'machine', label: 'Radar · east wall', vals: [['vel', 'Velocity'], ['disp', 'Movement 7 d'], ['cover', 'Coverage']] }, { a: 'SSR-02', kind: 'machine', label: 'Radar · west wall', vals: [['vel', 'Velocity'], ['disp', 'Movement 7 d']] },
      { a: 'PMP-01', kind: 'pump', label: 'Dewatering pump 1', vals: [['flow', 'Flow'], ['sump', 'Sump level'], ['vib', 'Vibration']] }, { a: 'PMP-02', kind: 'pump', label: 'Dewatering pump 2', vals: [['flow', 'Flow'], ['kw', 'Power']] }] },
    { label: 'DUST, AIR QUALITY AND SAFETY', x: 12, y: 346, w: 916, h: 300, link: false, units: [{ a: 'MC-01', kind: 'fan', label: 'Mist cannons', vals: [['water', 'Water'], ['on', 'Running'], ['road', 'Road wet']] }, { a: 'AQ-01', kind: 'column', label: 'CAAQMS · village', vals: [['pm10', 'PM10'], ['pm25', 'PM2.5'], ['wind', 'Wind']] },
      { a: 'AQ-02', kind: 'column', label: 'CAAQMS · CHP', vals: [['pm10', 'PM10'], ['pm25', 'PM2.5']] }, { a: 'SAF-01', kind: 'machine', label: 'Safety system', vals: [['prox', 'Proximity'], ['fatigue', 'Fatigue'], ['ppe', 'PPE']] }] }],
  side: { title: 'Safety now', tiles: [['SSR-01', 'vel', 'East wall E-7', 'alarm 2 mm/day'], ['PMP-01', 'sump', 'Main sump', 'keep below 2.5 m'], ['AQ-01', 'pm10', 'PM10 · village', 'NAAQS 100'], ['SAF-01', 'fatigue', 'Fatigue alerts', 'this shift']], event: 'SSR-01', eventH: 250,
    notes: ['Water in the wall raises pore pressure: run both pumps until the sump is below 2.5 m.'] } });

/* ---------------- cameras ---------------- */
const MineCams = makeWall({ title: 'Mine cameras · belt drift, in-pit crusher feed, tyre thermal, shovel swing zone, silo level and truck tarpaulin',
  cams: [
    { id: 'CAM-CV02', a: 'CV-02', t: 'drift', scene: 'belt', o: { colour: '#2d2a26' }, title: 'CV-02 belt edge · 150 m', loc: 'CHP gallery · after crusher 2', good: 'Belt centred', bad: 'Belt drift', det: ['Edge 58 mm off centre', 'Belt centred'], status: r => `Belt edge ${nf(r.v, 0)} mm off centre (limit 40) · spillage on the north side` },
    { id: 'CAM-IPC01', a: 'IPC-01', t: 'oversize', scene: 'belt', o: { colour: '#3a3631' }, title: 'In-pit crusher 1 feed', loc: 'IPC-01 apron feeder', good: 'Feed OK', bad: 'Oversize', det: ['Lump above 300 mm', 'Feed size OK'], status: r => `${nf(r.v, 0)} lumps above 300 mm in the last hour · no blockage` },
    { id: 'CAM-TY114', a: 'DT-114', t: 'tyre_temp', scene: 'thermalGrid', o: { rows: 2, cols: 3, hot: [[0, 0]] }, title: 'Tyre thermal · DT-114', loc: 'Tyre check gate on ramp 2', good: 'Tyres OK', bad: 'Hot tyre', det: ['Front left 97 °C', 'All tyres in band'], status: r => `Hottest tyre ${nf(r.v, 0)} °C (limit 85) · front left · pressure 6.3 bar` },
    { id: 'CAM-SH03', a: 'SAF-01', t: 'ppe', scene: 'ppe', o: { zone: true }, title: 'SH-03 swing zone', loc: 'Bench OB-3 · shovel mast camera', good: 'Zone clear', bad: 'Person in zone', det: ['Person in swing zone', 'Zone clear · PPE OK'], status: (r, read) => `${nf(read('SH-03', 'trucks').v, 0)} dumpers at the shovel · queue ${nf(read('SH-03', 'queue').v, 1)} min · zone clear` },
    { id: 'CAM-SILO2', a: 'SILO-02', t: 'level', scene: 'level', o: { colour: '#2f2b27' }, title: 'Silo 2 top · coal level', loc: 'Silo 2 roof · radar and camera', good: 'Level OK', bad: 'Low level', det: ['Silo low · 18 %', 'Level normal'], status: r => `Level ${nf(r.v, 0)} % · next rake in 3 h · fill from CV-03` },
    { id: 'CAM-WB-RD', scene: 'vehicle', title: 'Road dispatch weighbridge', loc: 'Gate 2 · road trucks to the power plant', good: 'Covered', bad: 'No tarpaulin', det: ['No tarpaulin', 'Load covered · plate read'], status: () => '38 trucks today · all covered · 2 overload stops' },
  ] });
const BeltInspection = makeInspect({ title: 'Belt inspection · CV-02 belt edge, idlers, spillage and lumps from the gallery cameras',
  cam: { id: 'CAM-CV02', a: 'CV-02', t: 'drift', scene: 'belt', o: { colour: '#2d2a26' }, title: 'CV-02 belt camera', loc: 'CHP gallery · 150 m · 4.2 m/s design speed', good: 'Belt centred', bad: 'Belt drift', det: ['Edge 58 mm off centre', 'Belt centred'] },
  tiles: [['CV-02', 'drift', 'Belt drift', 'limit 40 mm'], ['CV-02', 'spill', 'Spillage', 'normal 1.2 t'], ['CV-02', 'speed', 'Belt speed', 'design 4.2 m/s'], ['CV-02', 'tph', 'Belt load', 'normal 1,800 t/h']],
  defTitle: 'Findings today', defSub: 'by class · camera and thermal count',
  defects: [['Belt drift above 40 mm', 46, 10], ['Spillage on walkway', 18], ['Seized return idler', 3, 1], ['Carry-back on return belt', 12], ['Lumps above 300 mm', 9], ['Edge damage', 2], ['Splice lift', 1]],
  decision: ['Run · belt centred', 'Fix in the 14:00 stop · idler R-47 and tail pulley'],
  stats: [['Belt drift now', ['58', 'mm', 'limit 40', 'bad']], ['Belt load lost', ['350', 't/h', 'speed cut to 3.4 m/s', 'warn']], ['Idlers checked', ['412', '', 'thermal, this shift']], ['Model', ['97.6', '%', 'agreement with patrol']], ['Image to alert', ['2', 's', 'per frame']]],
  how: ['Cameras over the belt edge measure the gap to the structure every frame.', 'A thermal camera on the patrol trolley finds hot or still idlers.', 'Spillage under the belt is estimated from the pile area each hour.', 'The agent joins drift, idler and speed to give the cause and the fix.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'production-stripping': now => ({
    tiles: [{ label: 'Coal dispatched today', value: '65,800', unit: 't', sub: 'plan 68,500' }, { label: 'Overburden today', value: '1,42,500', unit: 'bcm', sub: 'plan 1,50,700', st: 'warn' }, { label: 'Stripping ratio', value: '2.17', unit: 'bcm/t', sub: 'plan 2.20' }, { label: 'Year to date', value: '17.6', unit: 'MT', sub: 'of 25 MT target' }, { label: 'OB lost at SH-04', value: '1,900', unit: 'bcm / shift', sub: 'too few dumpers', st: 'warn' }],
    main: { title: 'Coal and overburden each day', sub: '30 days · coal in kt, OB in thousand bcm', legend: [['Coal', 'main', 0], ['Overburden', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 30, { c: { base: 63, drift: 3, noise: 2.2, dec: 1 }, o: { base: 139, drift: 4, noise: 4, dec: 1 } }, 'cp'), unit: 'k', series: [{ key: 'c', name: 'Coal, kt', type: 'bar' }, { key: 'o', name: 'OB, k bcm', color: 'soft' }] },
    finding: { agent: 'Fleet Dispatch Agent', lines: ['Overburden is 5 % behind plan this week. Shovel SH-04 waits for dumpers while SH-03 has a queue of 8.', 'Moving 3 dumpers to SH-04 brings back 1,900 bcm a shift and keeps the stripping ratio at plan.'], facts: [['SH-03 dumpers', '8 · needs 5', 'warn'], ['SH-04 waiting', '22 min an hour', 'warn'], ['OB backlog, month', '0.21 million bcm']], actions: ['Move 3 dumpers', 'Match-factor rule on', 'Review at shift end'] },
    rows: [[
      { title: 'Output by shovel', sub: 'bcm or t per hour · this shift', kind: 'rows', data: cats(['SH-01 · OB', 'SH-03 · OB', 'SH-04 · OB', 'DL-01 · OB', 'SH-02 · coal', 'SH-05 · coal'], [2380, 2310, 1460, 1750, 1540, 1580]).map(d => ({ ...d, st: d.name.startsWith('SH-04') ? 'warn' : undefined })), colorBy: true, unit: '/h' },
      { title: 'Stripping ratio by month', sub: 'bcm per tonne · plan 2.20', kind: 'chart', data: months(now, { v: { base: 2.04, drift: 0.13, noise: 0.03, dec: 2 } }, 'sr'), unit: 'bcm/t', dec: 2, yDomain: [1.8, 2.4], refs: [{ y: 2.2, label: 'Plan 2.20', color: 'bad' }] },
      { title: 'Hours lost this month', sub: 'HEMM hours', kind: 'rows', data: cats(['Breakdowns', 'Queueing at shovels', 'Shift change and meals', 'Waiting for blast', 'Rain and slippery roads'], [520, 410, 360, 180, 140]), unit: 'h' }]],
  }),
  'hemm-performance': now => ({
    tiles: [{ label: 'HEMM availability', value: '83.6', unit: '%', sub: 'target 87 %' }, { label: 'HEMM utilisation', value: '67.2', unit: '%', sub: 'target 72 %' }, { label: 'Queue at SH-03', value: '9.4', unit: 'min', sub: 'normal 2.4 min', st: 'bad' }, { label: 'Dumpers in service', value: '54', unit: 'of 62', sub: '5 PM, 3 breakdown' }, { label: 'Idle fuel in queues', value: '₹31,000', unit: '/ shift', sub: 'at SH-03' }],
    main: { title: 'Queue time at each OB shovel', sub: 'min · 24 h', legend: [['SH-03', 'bad', 1], ['SH-01', 'base', 1], ['SH-04', 'soft', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 2.4, ramp: [0.78, 7], noise: 0.3, dec: 1 }, b: { base: 2.3, noise: 0.3, dec: 1 }, c: { base: 1.2, ramp: [0.78, -1], noise: 0.15, dec: 1, min: 0 } }, 'qt'), unit: 'min', dec: 1, refs: [{ y: 6, label: 'Limit 6 min', color: 'bad' }], series: [{ key: 'a', name: 'SH-03', color: 'bad' }, { key: 'b', name: 'SH-01', color: 'base' }, { key: 'c', name: 'SH-04', color: 'soft' }] },
    finding: { agent: 'Fleet Dispatch Agent', lines: ['The FMS assignment for bench OB-3 was not reset after the road to D-2 reopened. SH-03 has 8 dumpers for a match of 5.2.', 'Move DT-107, DT-110 and DT-118 to SH-04 and turn on the match-factor rule for both shovels.'], facts: [['Load time SH-03', '3.1 min'], ['Haul cycle', '26 min'], ['Match factor SH-03', '1.54', 'bad']], actions: ['Approve the move', 'Rule on for OB-3 and OB-4'] },
    rows: [[
      { title: 'Availability and utilisation by fleet', sub: '% · this month', kind: 'chart', data: cats(['Shovels', 'Dragline', 'Dumpers 190 t', 'Dumpers 100 t', 'Drills', 'Dozers'], { a: [88, 91, 82, 85, 79, 76], u: [71, 84, 64, 68, 58, 52] }), unit: '%', yDomain: [40, 100], series: [{ key: 'a', name: 'Availability' }, { key: 'u', name: 'Utilisation', color: 'soft' }], legend: [['Availability', 'main'], ['Utilisation', 'soft']] },
      { title: 'Match factor by shovel', sub: 'dumpers assigned ÷ needed · now', kind: 'chart', data: cats(['SH-01', 'SH-03', 'SH-04', 'SH-02', 'SH-05'], [1.0, 1.54, 0.59, 0.96, 1.04]).map(d => ({ ...d, st: d.v > 1.3 || d.v < 0.75 ? 'bad' : undefined })), colorBy: true, unit: '', dec: 2, yDomain: [0, 1.8], refs: [{ y: 1, label: '1.0', color: 'base' }] },
      { title: 'Dumper cycle split', sub: '% of cycle · 190 t fleet', kind: 'rows', data: cats(['Haul laden', 'Return empty', 'Queue at shovel', 'Spot and load', 'Queue and dump'], [38, 30, 14, 12, 6]), unit: '%' }]],
  }),
  'fuel-tyres': now => ({
    tiles: [{ label: 'HSD per bcm', value: '0.99', unit: 'L', sub: 'target 0.92 · was 1.12' }, { label: 'HSD today', value: '1,41,000', unit: 'L', sub: '₹1.28 crore at ₹91/L' }, { label: 'Tyres at risk', value: '1', unit: 'dumper', sub: 'DT-114 front left', st: 'bad' }, { label: 'Tyre life, average', value: '6,850', unit: 'h', sub: 'target 7,500' }, { label: 'Tyre cost', value: '₹38', unit: 'lakh / tyre', sub: '46/90R57' }],
    main: { title: 'DT-114 tyre temperature against the other dumpers', sub: '°C · 24 h', legend: [['DT-114 front left', 'bad', 1], ['Fleet hottest tyre, average', 'base', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 71, ramp: [0.62, 26], noise: 1.4, dec: 0 }, b: { base: 73, noise: 1.6, dec: 0 } }, 'tt'), unit: '°C', dec: 0, refs: [{ y: 85, label: 'Limit 85 °C', color: 'bad' }], series: [{ key: 'a', name: 'DT-114 FL', color: 'bad' }, { key: 'b', name: 'Fleet', color: 'base' }] },
    finding: { agent: 'Tyre & HEMM Health Agent', lines: ['DT-114 runs the 4.2 km D-5 haul at 31 km/h with a front left tyre at 6.3 bar. Site TKPH is 1,340 against a 1,180 rating.', 'Send it to the tyre bay, fix the valve, and run it on the short D-2 haul below 26 km/h for two shifts.'], facts: [['Front left', '97 °C · 6.3 bar', 'bad'], ['Site TKPH, D-5 haul', '1,340 · rating 1,180', 'warn'], ['Tyre value at risk', '₹38 lakh']], actions: ['Tyre bay now', 'Speed limit 26 km/h on ramp 3', 'Short haul for 2 shifts'] },
    rows: [[
      { title: 'HSD per bcm by shovel group', sub: 'L/bcm · this month', kind: 'chart', data: cats(['SH-01', 'SH-03', 'SH-04', 'DL-01 (power)', 'Fleet'], [0.94, 1.06, 1.02, 0, 0.99]).filter(d => d.v > 0).map(d => ({ ...d, st: d.v > 1.04 ? 'warn' : undefined })), colorBy: true, unit: 'L/bcm', dec: 2, yDomain: [0.8, 1.15], refs: [{ y: 0.92, label: 'Target 0.92', color: 'bad' }] },
      { title: 'TKPH by haul road', sub: 'site TKPH · tyre rating 1,180', kind: 'rows', data: cats(['D-5 via ramp 2', 'D-5 via ramp 1', 'D-2 via ramp 1', 'IPC-01 coal', 'IPC-02 coal'], [1340, 1210, 980, 760, 720]).map(d => ({ ...d, st: d.v > 1180 ? 'bad' : undefined })), colorBy: true, unit: '', refs: [{ y: 1180, label: 'Rating', color: 'bad' }] },
      { title: 'Tyres scrapped by cause', sub: 'count · 12 months', kind: 'rows', data: cats(['Normal wear', 'Cuts from rocks', 'Heat separation', 'Impact break', 'Low pressure run'], [21, 9, 6, 3, 4]), unit: 'tyres' }]],
  }),
  'rake-demurrage': now => ({
    tiles: [{ label: 'Rakes loaded today', value: '16', unit: '', sub: 'plan 17' }, { label: 'Last rake loading time', value: '2.6', unit: 'h', sub: 'normal 1.0 h', st: 'bad' }, { label: 'Demurrage this month', value: '₹9.4', unit: 'lakh', sub: '11 rakes past free time', st: 'warn' }, { label: 'Silo 2 level', value: '18', unit: '%', sub: 'keep above 60 % at placement', st: 'bad' }, { label: 'Wagons off load band', value: '1.2', unit: '%', sub: 'over and under' }],
    main: { title: 'Rake loading time of each rake', sub: 'h · last 40 rakes', kind: 'trend', hours: false, data: hours(now, 40, { v: { base: 1.05, noise: 0.12, ramp: [0.9, 1.5], dec: 2, min: 0.8 } }, 'rk').map((d, i) => ({ ...d, t: now - (39 - i) * 2 * HOUR })), unit: 'h', dec: 2, refs: [{ y: 1.5, label: 'Limit 1.5 h', color: 'bad' }] },
    finding: { agent: 'Rake Loading Agent', lines: ['Rake R-1412 took 2.6 h because silo 2 was at 18 % when it came: CV-02 runs slow with the belt drift.', 'Fill silo 2 from crusher 1 through CV-03 and place R-1413 at silo 1. Two rakes are due in 8 hours.'], facts: [['Detention, R-1412', '6.9 h · free 5 h', 'bad'], ['Demurrage, R-1412', '₹16,500'], ['Next rakes', '2 in 8 h']], actions: ['Fill silo 2 from CV-03', 'Place R-1413 at silo 1', 'Fix CV-02 at 14:00'] },
    rows: [[
      { title: 'Silo level at rake placement against loading time', sub: 'each rake · 90 days', kind: 'chart', data: cats(['< 30 %', '30–45 %', '45–60 %', '60–75 %', '> 75 %'], [2.3, 1.7, 1.3, 1.05, 0.98]).map(d => ({ ...d, st: d.v > 1.5 ? 'bad' : undefined })), colorBy: true, unit: 'h', dec: 2 },
      { title: 'Demurrage by month', sub: '₹ lakh', kind: 'chart', data: months(now, { v: { base: 19, drift: -10, noise: 1.6, dec: 1 } }, 'dm'), unit: '₹ lakh', dec: 1 },
      { title: 'Why rakes were late', sub: 'rakes · 90 days', kind: 'rows', data: cats(['Silo low at placement', 'Loader chute fault', 'Late placement by railway', 'Wagon door faults', 'Power dip'], [14, 5, 4, 3, 2]), unit: 'rakes' }]],
  }),
  'coal-quality': now => ({
    tiles: [{ label: 'Ash on silo feed', value: '45.2', unit: '%', sub: 'G12 below 42 %', st: 'bad' }, { label: 'GCV', value: '3,460', unit: 'kcal/kg', sub: 'G12 3,700–4,000', st: 'bad' }, { label: 'Moisture', value: '11.5', unit: '%', sub: 'limit 14 %' }, { label: 'Rakes below grade', value: '8.5', unit: '%', sub: 'target 4 %' }, { label: 'Value lost', value: '₹17', unit: 'lakh / day', sub: '9,000 t at ₹190 less' }],
    main: { title: 'Ash and GCV on the silo feed', sub: '48 h · analyser every minute', legend: [['Ash %', 'bad', 1], ['GCV ÷ 100', 'main', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 39.2, ramp: [0.58, 6], noise: 0.5, dec: 1 }, g: { base: 38.2, ramp: [0.58, -3.6], noise: 0.4, dec: 1 } }, 'cq'), unit: '', dec: 1, refs: [{ y: 42, label: 'Ash 42 %', color: 'bad' }, { y: 37, label: 'GCV 3,700', color: 'base' }], series: [{ key: 'a', name: 'Ash %', color: 'bad' }, { key: 'g', name: 'GCV ÷ 100' }] },
    finding: { agent: 'Coal Quality Agent', lines: ['Shovel SH-02 digs the 0.6 m shale band at the bottom of seam III in block C-14. Ash at its face is 46 %.', 'Dig seam III in two cuts, send the band to the OB dump, and blend 40:60 with seam II coal in the silos.'], facts: [['SH-02 face ash', '46 %', 'bad'], ['SH-05 face ash', '38 %'], ['Shale band', '0.6 m · 1.1 m above floor']], actions: ['Two-cut mining', 'Blend 40:60', 'Hold grade of next 2 rakes'] },
    rows: [[
      { title: 'Ash at each face', sub: '% · grade control model', kind: 'chart', data: cats(['SH-02 · seam III', 'SH-05 · seam II', 'Seam III, block C-13', 'Seam II, block B-9'], [46, 38, 39.5, 37.8]).map(d => ({ ...d, st: d.v > 42 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1, yDomain: [30, 50], refs: [{ y: 42, label: 'G12 limit', color: 'bad' }] },
      { title: 'Rakes by billed grade', sub: 'this month', kind: 'rows', data: cats(['G11', 'G12 (declared)', 'G13', 'G14'], [12, 412, 36, 2]), unit: 'rakes' },
      { title: 'Analyser against CIMFR samples', sub: 'ash % · last 10 rakes', kind: 'chart', data: cats(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10'], { a: [39.1, 39.6, 40.2, 39.4, 40.8, 41.2, 42.6, 43.8, 44.6, 45.0], l: [39.4, 39.2, 40.5, 39.8, 40.6, 41.6, 42.2, 44.1, 44.2, 45.4] }), unit: '%', dec: 1, yDomain: [36, 48], series: [{ key: 'a', name: 'Analyser' }, { key: 'l', name: 'CIMFR', color: 'soft' }], legend: [['Analyser', 'main'], ['CIMFR lab', 'soft']] }]],
  }),
  'safety-environment': now => ({
    tiles: [{ label: 'East wall E-7', value: '3.6', unit: 'mm/day', sub: 'alarm 2 mm/day', st: 'bad' }, { label: 'PM10 · village', value: '82', unit: 'µg/m³', sub: 'NAAQS 100 (24 h)' }, { label: 'Proximity warnings', value: '6', unit: '/ shift', sub: 'limit 12' }, { label: 'Fatigue alerts', value: '2', unit: '/ shift', sub: 'driver camera' }, { label: 'Days without LTI', value: '214', unit: '', sub: 'since last lost-time injury' }],
    main: { title: 'East wall E-7 velocity and rain', sub: 'mm/day and mm · 7 days', legend: [['Velocity', 'bad', 1], ['Rain, mm ÷ 10', 'soft', 0]], kind: 'trend', hours: false, data: hours(now, 42, { v: { base: 0.6, ramp: [0.5, 3.0], noise: 0.12, dec: 2, min: 0.2 }, r: { base: 0, noise: 0, step: [0.62, 0], dec: 0 } }, 'sv').map((d, i) => ({ ...d, t: now - (41 - i) * 4 * HOUR, r: i === 28 ? 46 / 10 : i === 27 ? 1.2 : 0 })), unit: 'mm/day', dec: 2, refs: [{ y: 2, label: 'Alarm 2', color: 'bad' }], series: [{ key: 'v', name: 'Velocity', color: 'bad' }, { key: 'r', name: 'Rain ÷ 10', color: 'soft', type: 'bar' }] },
    finding: { agent: 'Slope & Safety Agent', lines: ['Area E-7 on the east wall moves faster each day after 46 mm of rain; the sump is high and the drains give little water.', 'Close ramp 2 below E-7, run both pumps, and ask the geotech engineer to inspect and drill 3 drain holes.'], facts: [['Velocity', '3.6 mm/day', 'bad'], ['Movement, 7 days', '27 mm'], ['Traffic below', '5 dumpers an hour']], actions: ['Close ramp 2', 'Both pumps on', 'Geotech inspection'] },
    rows: [[
      { title: 'PM10 at the two stations', sub: 'µg/m³ · 24 h rolling · 14 days', legend: [['Village', 'main', 1], ['CHP and siding', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 84, noise: 6, dec: 0 }, b: { base: 92, noise: 7, dec: 0 } }, 'pm'), unit: 'µg/m³', dec: 0, refs: [{ y: 100, label: 'NAAQS 100', color: 'bad' }], series: [{ key: 'a', name: 'Village' }, { key: 'b', name: 'CHP', color: 'soft' }] },
      { title: 'Safety events this month', sub: 'count · camera and FMS', kind: 'rows', data: cats(['Proximity warnings', 'Overspeed', 'Fatigue alerts', 'PPE violations', 'Person in swing zone'], [168, 112, 54, 21, 4]), unit: '' },
      { title: 'Radar areas by velocity', sub: 'areas · both walls', kind: 'rows', data: cats(['Below 0.5 mm/day', '0.5–1', '1–2', '2–5 (alarm)', 'Above 5'], [86, 12, 3, 1, 0]).map(d => ({ ...d, st: d.name.startsWith('2') ? 'bad' : undefined })), colorBy: true, unit: 'areas' }]],
  }),
});

export default {
  'mine-map': MineMap, 'hemm-fleet': HemmFleet, 'slope-radar': SlopeRadar, 'mine-flow': MineFlow, 'chp-flow': ChpFlow, 'pit-services': PitServices,
  'mine-cameras': MineCams, 'belt-inspection': BeltInspection, ...boards,
};
