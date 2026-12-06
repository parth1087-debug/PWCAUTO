/* Smart Car Plant (Pratham Motors, Dholera): plant line map with andon, spot weld monitor, shop flows, camera wall, paint tunnel and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

const stCol = s => (s === 'bad' ? BAD : s === 'warn' ? WARN : GOOD);

/* ---------------- plant line map ---------------- */
const SHOPS = [
  { id: 'press', name: 'Press shop', a: 'PR-01', t: 'oee', l: 'OEE', u: '%', x: 12, w: 196, sub: '5 presses · 2,400 t' },
  { id: 'body', name: 'Body shop', a: 'BW-R12', t: 'expel', l: 'R12 expulsion', u: '%', x: 262, w: 236, sub: '214 robots · 62 JPH', also: ['BW-GF', 'flush', 'Door flush', 'mm'] },
  { id: 'paint', name: 'Paint shop', a: 'PT-INSP', t: 'dpu', l: 'Defects per car', u: 'DPU', x: 552, w: 236, sub: 'pretreat · ED · primer · topcoat', also: ['PT-BOOTH', 'down', 'Zone 2 downdraft', 'm/s'] },
  { id: 'asm', name: 'Assembly', a: 'ASM-FIN', t: 'jph', l: 'Final line', u: 'cars/h', x: 842, w: 426, sub: 'trim · chassis · final · EOL', also: ['TQ-07', 'nok', 'C-07 torque NOK', '%'] },
];
/** State of an assembly station (0–47): F-14 waits for kits, C-07 torque NOK, a few minor. */
function stationState(i, m) {
  if (i === 45) return m.assetState('ASM-FIN') === 'good' ? 'good' : 'bad';
  if (i === 22) return m.assetState('TQ-07');
  const r = R(`stn${i}`); return r > 0.94 ? 'warn' : 'good';
}
const stName = i => (i < 16 ? `T-${String(i + 1).padStart(2, '0')}` : i < 32 ? `C-${String(i - 15).padStart(2, '0')}` : `F-${String(i - 31).padStart(2, '0')}`);

function LineMap({ c }) {
  const m = useMimic(); const fin = m.read('ASM-FIN', 'jph').v ?? 57; const wbs = m.read('BUF-WBS', 'bodies').v ?? 118; const pbs = m.read('BUF-PBS', 'bodies').v ?? 118;
  return <g>
    <Title x={16} y={28}>Car plant · press to end of line, buffers between shops, 48 assembly stations and andon</Title>
    {SHOPS.map(s => { const st = m.assetState(s.a); const st2 = s.also ? m.assetState(s.also[0]) : 'good'; const worst = st === 'bad' || st2 === 'bad' ? 'bad' : st === 'warn' || st2 === 'warn' ? 'warn' : 'good'; const r = m.read(s.a, s.t);
      return <g key={s.id} onClick={() => m.select(s.a)} style={{ cursor: 'pointer' }}>
        <rect x={s.x} y={42} width={s.w} height={150} rx="8" style={{ fill: worst === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: worst === 'good' ? 'var(--m-eq-3)' : stCol(worst), strokeWidth: worst === 'good' ? 1 : 1.8 }} />
        <circle cx={s.x + 16} cy={62} r="6" style={{ fill: stCol(worst) }} />
        <text x={s.x + 28} y={66} style={T(13, 700)}>{s.name}</text>
        <text x={s.x + 14} y={84} style={T(9.5, 400, MUT)}>{s.sub}</text>
        <text x={s.x + 14} y={112} style={T(10, 400, MUT)}>{s.l}</text>
        <text x={s.x + 14} y={136} style={{ ...T(20, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, s.u === '%' ? 1 : s.u === 'DPU' ? 2 : 1)}<tspan style={T(11, 400, MUT)}> {s.u}</tspan></text>
        {s.also && (() => { const q = m.read(s.also[0], s.also[1]); return <g><text x={s.x + s.w / 2 + 6} y={112} style={T(10, 400, MUT)}>{s.also[2]}</text>
          <text x={s.x + s.w / 2 + 6} y={136} style={{ ...T(17, 700, q.st === 'bad' ? BAD : q.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(q.v, s.also[3] === 'mm' || s.also[3] === 'm/s' ? 2 : 1)}<tspan style={T(10.5, 400, MUT)}> {s.also[3]}</tspan></text></g>; })()}
        <text x={s.x + 14} y={176} style={T(10, worst === 'good' ? 400 : 700, worst === 'good' ? MUT : stCol(worst) === WARN ? WARN_T : BAD)}>{worst === 'good' ? 'Running to plan' : (c.demo.events.find(e => e.title && [s.a, ...(s.also ? [s.also[0]] : [])].includes(e.asset) && m.assetState(e.asset) !== 'good')?.finding || 'Check')}</text>
      </g>; })}
    {[[208, 262, null], [498, 552, ['White body store', wbs, 'BUF-WBS']], [788, 842, ['Painted body store', pbs, 'BUF-PBS']]].map(([x1, x2, b], i) => <g key={i}>
      <line x1={x1} y1={117} x2={x2} y2={117} style={{ stroke: 'var(--m-edge)', strokeWidth: 3 }} /><path d={`M${x2 - 8} 110 l8 7 l-8 7`} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 2.5 }} />
      {b && <g onClick={() => m.select(b[2])} style={{ cursor: 'pointer' }}><rect x={x1 + 2} y={206} width={x2 - x1 - 4 + 120} height={0} /></g>}</g>)}
    {[['White body store', wbs, 'BUF-WBS', 262], ['Painted body store', pbs, 'BUF-PBS', 552]].map(([l, v, a, x]) => <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <rect x={x + 236 - 60} y={204} width={174} height={52} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
      <text x={x + 236 - 50} y={222} style={T(9.5, 400, MUT)}>{l}</text>
      <HBar x={x + 236 - 50} y={232} w={110} h={9} f={v / 190} col="var(--brand)" />
      <text x={x + 236 + 104} y={242} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{nf(v, 0)}</text>
      <text x={x + 236 - 50} y={252} style={T(8.5, 400, MUT)}>of 190 bodies · {nf(v / 62, 1)} h of cover</text></g>)}

    <Panel x={12} y={270} w={916} h={240} title="Assembly · 48 stations, live" sub="T trim · C chassis · F final · colour = station state" />
    {Array.from({ length: 48 }, (_, i) => { const row = Math.floor(i / 16); const col = i % 16; const x = 26 + col * 56; const y = 312 + row * 62; const st = stationState(i, m); const sel = (i === 45 && m.sel === 'ASM-FIN') || (i === 22 && m.sel === 'TQ-07');
      return <g key={i} onClick={() => m.select(i === 22 ? 'TQ-07' : 'ASM-' + (row === 0 ? 'TRIM' : row === 1 ? 'CHS' : 'FIN'))} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={50} height={46} rx="5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--good-soft, #e6f4ea)', stroke: sel ? 'var(--brand)' : st === 'good' ? GOOD : 'none', strokeWidth: sel ? 2.5 : 1 }} />
        <text x={x + 25} y={y + 20} textAnchor="middle" style={{ ...T(10, 700, st === 'good' ? 'var(--m-text)' : '#fff'), ...MONO }}>{stName(i)}</text>
        <text x={x + 25} y={y + 36} textAnchor="middle" style={{ ...T(8.5, 400, st === 'good' ? MUT : '#fff'), ...NUM }}>{i === 45 && st !== 'good' ? 'kits' : i === 22 && st !== 'good' ? 'NOK' : st === 'warn' ? 'help' : `${55 + Math.round(3 * R(`ct${i}`))} s`}</text></g>; })}
    <text x={26} y={500} style={T(9.5, 400, MUT)}>Takt 58 s · cycle time under each station · red = line stopped by the station · amber = help called</text>

    <LiveTile a="ASM-FIN" t="jph" x={940} y={204} w={160} h={62} label="Cars per hour, final" sub="target 62" />
    <LiveTile a="ASM-FIN" t="stops" x={1108} y={204} w={160} h={62} label="Line stops this shift" sub="target under 20 min" />
    <LiveTile a="EOL-01" t="ftt" x={940} y={274} w={160} h={62} label="First time through" sub="target 92 %" />
    <Tile x={1108} y={274} w={160} h={62} label="Cars today" value={nf(1185 - (62 - fin) * 6, 0)} unit="of 1,240" sub="two shifts" />
    <Panel x={940} y={346} w={328} h={164} title="Open andon calls" sub="assembly · now" />
    {[['F-14', 'Material · harness kit', '2:10', 'bad'], ['C-07', 'Quality · torque NOK', '0:45', m.assetState('TQ-07')], ['T-09', 'Help · trim clip', '0:20', 'warn']].map(([s, w, t, st], i) => <g key={s}>
      <circle cx={958} cy={388 + i * 36} r="5" style={{ fill: stCol(st) }} /><text x={970} y={392 + i * 36} style={{ ...T(11, 700), ...MONO }}>{s}</text>
      <text x={1018} y={392 + i * 36} style={T(10.5)}>{w}</text><text x={1256} y={392 + i * 36} textAnchor="end" style={{ ...T(10.5, 700), ...NUM }}>{t}</text></g>)}

    <EventCard c={c} a="BW-R12" x={12} y={522} w={416} h={226} n={58} />
    <EventCard c={c} a="PT-INSP" x={438} y={522} w={416} h={226} n={58} />
    <EventCard c={c} a="ASM-FIN" x={864} y={522} w={404} h={226} n={56} />
  </g>;
}
function PlantLineMap({ c }) { return <Mimic c={c} w={1280} h={760} note="line state and andon from the PLCs; quality values from the weld controllers, cameras and nutrunners"><LineMap c={c} /></Mimic>; }

/* ---------------- spot weld monitor ---------------- */
function WeldMon({ c }) {
  const m = useMimic(); const ex = m.read('BW-R12', 'expel').v ?? 8.6; const cur = m.read('BW-R12', 'current').v ?? 10.4;
  const X0 = 46, Y0 = 92, W = 860, H = 210; const N = 60;
  const welds = Array.from({ length: N }, (_, i) => { const f = i / (N - 1); const base = 9.8 + (cur - 9.8) * f; const v = base + 0.18 * (R(`wc${i}`) - 0.5) * 2; const sp = i === 9 || (i > 38 && (i % 4 === 1 || (ex > 6 && i % 5 === 3))); return { v, sp }; });
  const y = v => Y0 + H - ((v - 9.0) / 2.0) * H;
  return <g>
    <Title x={16} y={28}>Spot weld monitor · robot R12-3, roof rail · current and expulsion of every weld</Title>
    <rect x={12} y={42} width={916} height={300} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={64} style={T(10.5, 700, MUT, { letterSpacing: '.07em' })}>LAST 60 WELDS · SPOTS 18–24 · ADAPTIVE CONTROLLER</text>
    <text x={914} y={64} textAnchor="end" style={T(9.5, 400, MUT)}>● weld · ● with expulsion (spatter)</text>
    {[9.2, 9.6, 10.0, 10.4, 10.8].map(v => <g key={v}><line x1={X0} y1={y(v)} x2={X0 + W} y2={y(v)} style={{ stroke: 'var(--m-eq-2)' }} /><text x={X0 - 6} y={y(v) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v.toFixed(1)}</text></g>)}
    <line x1={X0} y1={y(10.6)} x2={X0 + W} y2={y(10.6)} style={{ stroke: BAD, strokeDasharray: '5 4' }} /><text x={X0 + W} y={y(10.6) - 4} textAnchor="end" style={T(9, 700, BAD)}>current limit 10.6 kA</text>
    <line x1={X0} y1={y(9.8)} x2={X0 + W} y2={y(9.8)} style={{ stroke: GOOD, strokeDasharray: '2 3' }} /><text x={X0 + W} y={y(9.8) + 14} textAnchor="end" style={T(9, 700, GOOD)}>reference 9.8 kA</text>
    {welds.map((w, i) => <circle key={i} cx={X0 + 8 + i * (W - 16) / (N - 1)} cy={y(w.v)} r={w.sp ? 5 : 3.4} style={{ fill: w.sp ? BAD : 'var(--brand)', opacity: w.sp ? 1 : 0.8 }} />)}
    <text x={X0} y={Y0 + H + 22} style={T(9, 400, MUT)}>6 h ago</text><text x={X0 + W} y={Y0 + H + 22} textAnchor="end" style={T(9, 400, MUT)}>now</text>
    <text x={X0 + W / 2} y={Y0 + H + 22} textAnchor="middle" style={T(9.5, 400, MUT)}>the controller pushes current up as the tip face grows; spatter follows</text>

    <LiveTile a="BW-R12" t="expel" x={940} y={42} w={160} h={62} label="Expulsion" sub="limit 5 %" />
    <LiveTile a="BW-R12" t="current" x={1108} y={42} w={160} h={62} label="Weld current" sub="reference 9.8 kA" />
    <LiveTile a="BW-R12" t="tip" x={940} y={112} w={160} h={62} label="Tip wear" sub="change at 85 %" />
    <LiveTile a="BW-R12" t="dress" x={1108} y={112} w={160} h={62} label="Dress quality" sub="tip camera · min 88 %" />
    <Panel x={940} y={184} w={328} h={158} title="Dresser and tips · R12-3" />
    {[['Cutter dresses', '41,000', 'change at 35,000', 'bad'], ['Tips since change', '2,860 welds', 'life 3,000', 'warn'], ['Dress interval', '250 welds', 'advice 200', 'warn'], ['Last chisel test', '06:40 · pass', '', 'good']].map(([l, v, s, st], i) => <g key={l}>
      <text x={952} y={222 + i * 30} style={T(10.5)}>{l}</text><text x={1256} y={222 + i * 30} textAnchor="end" style={{ ...T(11, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{v}</text>
      {s && <text x={1256} y={234 + i * 30} textAnchor="end" style={T(8.5, 400, MUT)}>{s}</text>}</g>)}

    <Panel x={12} y={354} w={620} h={394} title="Body shop robots · health by cell" sub="32 robot cells · colour = worst weld state this hour" />
    {Array.from({ length: 32 }, (_, i) => { const id = `R${String(i + 1).padStart(2, '0')}`; const col = i % 8; const row = Math.floor(i / 8); const x = 26 + col * 75; const yy = 396 + row * 84;
      const st = id === 'R12' ? m.assetState('BW-R12') : id === 'R27' ? m.assetState('BW-R27') : R(`rb${i}`) > 0.93 ? 'warn' : 'good'; const e = id === 'R12' ? ex : id === 'R27' ? m.read('BW-R27', 'expel').v : 1.2 + 2.4 * R(`re${i}`) + (st === 'warn' ? 1.4 : 0);
      return <g key={id} onClick={() => (id === 'R12' ? m.select('BW-R12') : id === 'R27' ? m.select('BW-R27') : null)} style={{ cursor: id === 'R12' || id === 'R27' ? 'pointer' : 'default' }}>
        <rect x={x} y={yy} width={68} height={72} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stCol(st), strokeWidth: st === 'good' ? 1 : 2 }} />
        <text x={x + 34} y={yy + 20} textAnchor="middle" style={{ ...T(11, 700), ...MONO }}>{id}</text>
        <text x={x + 34} y={yy + 40} textAnchor="middle" style={{ ...T(13, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(e, 1)} %</text>
        <text x={x + 34} y={yy + 58} textAnchor="middle" style={T(8.5, 400, MUT)}>expulsion</text></g>; })}
    <Panel x={644} y={354} w={284} h={394} title="How every weld is checked" />
    {['The adaptive controller logs current, voltage and resistance of each weld.', 'A resistance curve that drops sharply mid-weld is expulsion.', 'Rising current at the same spot means a growing tip face.', 'The tip camera after each dress scores the face shape.', 'Each weld keeps its VIN, so suspect bodies are listed.'].map((l, i) =>
      <g key={i}><text x={658} y={394 + i * 44} style={T(10.5, 700)}>{i + 1}.</text>{l.match(/.{1,38}(\s|$)/g).map((s, k) => <text key={k} x={676} y={394 + i * 44 + k * 15} style={T(10.5)}>{s.trim()}</text>)}</g>)}
    <EventCard c={c} a="BW-R12" x={940} y={354} w={328} h={394} n={46} />
  </g>;
}
function WeldMonitor({ c }) { return <Mimic c={c} w={1280} h={760} note="per-weld records from the adaptive weld controllers; tip camera after each dress"><WeldMon c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const OemFlow = makeFlow({ title: 'Plant flow · press, body, paint, assembly and end-of-line test', note: 'PLC, weld controller, paint DCS, nutrunner and MES values',
  zones: [
    { label: 'PRESS AND BODY', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'PR-01', kind: 'press', label: 'Tandem press line', vals: [['spm', 'Strokes/min'], ['oee', 'OEE']] }, { a: 'BW-R12', kind: 'robot', label: 'Robot cell R12', vals: [['expel', 'Expulsion'], ['tip', 'Tip wear']] }, { a: 'BW-R27', kind: 'robot', label: 'Robot cell R27', vals: [['expel', 'Expulsion'], ['current', 'Current']] }, { a: 'BW-GF', kind: 'screen', label: 'Gap and flush', vals: [['flush', 'Door flush'], ['ok', 'In tolerance']] }] },
    { label: 'PAINT', x: 12, y: 346, w: 450, h: 300, units: [{ a: 'PT-BOOTH', kind: 'fan', label: 'Topcoat booth', vals: [['down', 'Downdraft'], ['rh', 'Humidity']] }, { a: 'PT-OVEN', kind: 'dryer', label: 'Oven', vals: [['zone', 'Zone 3'], ['pti', 'Cure index']] }] },
    { label: 'ASSEMBLY AND TEST', x: 474, y: 346, w: 454, h: 300, units: [{ a: 'ASM-FIN', kind: 'conveyor', label: 'Final line', vals: [['jph', 'Cars/h'], ['stops', 'Stops']] }, { a: 'TQ-07', kind: 'robot', label: 'Nutrunner C-07', vals: [['nok', 'NOK'], ['angle', 'Angle']] }, { a: 'EOL-01', kind: 'roll', label: 'End-of-line test', vals: [['ftt', 'FTT'], ['leak', 'Water leaks']] }] }],
  side: { title: 'Plant now', tiles: [['ASM-FIN', 'jph', 'Cars per hour', 'target 62'], ['EOL-01', 'ftt', 'First time through', 'target 92 %'], ['PT-INSP', 'dpu', 'Paint DPU', 'target 0.35'], ['GRID-01', 'kwhcar', 'Energy per car', 'target 520 kWh']], event: 'TQ-07', eventH: 250,
    notes: ['A NOK on a safety joint is never overridden: the car goes to rework with its VIN.'] } });
const BodyShop = makeFlow({ title: 'Press and body shop · robots, gap and flush, white body store', note: 'press PLC; weld controllers; gap and flush cameras',
  zones: [
    { label: 'PRESS SHOP', x: 12, y: 44, w: 300, h: 290, units: [{ a: 'PR-01', kind: 'press', label: 'Tandem line 1', vals: [['spm', 'Strokes/min'], ['load', 'Tonnage'], ['change', 'Die change']] }] },
    { label: 'BODY-IN-WHITE', x: 324, y: 44, w: 604, h: 290, units: [{ a: 'BW-R27', kind: 'robot', label: 'R27 · underbody', vals: [['current', 'Current'], ['expel', 'Expulsion'], ['tip', 'Tip wear']] }, { a: 'BW-R12', kind: 'robot', label: 'R12 · side frame to roof', vals: [['current', 'Current'], ['expel', 'Expulsion'], ['dress', 'Dress quality']] }] },
    { label: 'CLOSURES AND STORE', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'BW-GF', kind: 'screen', label: 'Gap and flush station', vals: [['gap', 'Door gap'], ['flush', 'Door flush'], ['ok', 'In tolerance']] }, { a: 'BUF-WBS', kind: 'conveyor', label: 'White body store', vals: [['bodies', 'Bodies']] }] }],
  side: { title: 'Body shop', tiles: [['BW-R12', 'expel', 'R12 expulsion', 'limit 5 %'], ['BW-R12', 'tip', 'R12 tip wear', 'change at 85 %'], ['BW-GF', 'flush', 'Rear door flush', 'max 1.0 mm'], ['PR-01', 'oee', 'Press OEE', 'target 78 %']], event: 'BW-R12', eventH: 250,
    notes: ['Each weld and each gap and flush reading keeps the VIN of the body.'] } });
const PaintShop = makeFlow({ title: 'Paint shop · topcoat booth air, oven cure and defect tunnel', note: 'paint DCS; defect tunnel cameras',
  zones: [
    { label: 'TOPCOAT AND CURE', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'PT-BOOTH', kind: 'fan', label: 'Booth zone 2', vals: [['down', 'Downdraft'], ['dp', 'Filter dp'], ['rh', 'Humidity']] }, { a: 'PT-BOOTH', kind: 'robot', label: 'Bell robots', vals: [['temp', 'Booth air']] }, { a: 'PT-OVEN', kind: 'dryer', label: 'Topcoat oven', vals: [['zone', 'Zone 3'], ['pti', 'Cure index'], ['gas', 'Gas per car']] }] },
    { label: 'INSPECTION AND STORE', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'PT-INSP', kind: 'screen', label: 'Defect tunnel', vals: [['dpu', 'DPU'], ['dirt', 'Dirt and fibre'], ['ftr', 'First time right']] }, { a: 'BUF-PBS', kind: 'conveyor', label: 'Painted body store', vals: [['bodies', 'Bodies']] }] }],
  side: { title: 'Paint', tiles: [['PT-INSP', 'dirt', 'Dirt per car', 'limit 0.26'], ['PT-BOOTH', 'down', 'Downdraft zone 2', 'min 0.40 m/s'], ['PT-BOOTH', 'dp', 'Filter dp', 'change at 250 Pa'], ['PT-INSP', 'ftr', 'First time right', 'target 92 %']], event: 'PT-INSP', eventH: 250,
    notes: ['70 % of dirt lands on the roof and bonnet: horizontal panels show weak downdraft first.'] } });
const Assembly = makeFlow({ title: 'Assembly · trim, chassis, final, torque and end of line', note: 'line PLCs and andon; nutrunner controllers; EOL test via MES',
  zones: [
    { label: 'LINES', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'ASM-TRIM', kind: 'conveyor', label: 'Trim line', vals: [['jph', 'Cars/h'], ['takt', 'Within takt'], ['stops', 'Stops']] }, { a: 'ASM-CHS', kind: 'conveyor', label: 'Chassis (marriage)', vals: [['jph', 'Cars/h'], ['takt', 'Within takt'], ['stops', 'Stops']] }, { a: 'ASM-FIN', kind: 'conveyor', label: 'Final line', vals: [['jph', 'Cars/h'], ['stops', 'Stops'], ['andon', 'Andon']] }] },
    { label: 'SAFETY JOINTS AND TEST', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'TQ-07', kind: 'robot', label: 'C-07 front suspension', vals: [['nm', 'Torque'], ['angle', 'Angle'], ['nok', 'NOK']] }, { a: 'EOL-01', kind: 'roll', label: 'Rollers, brakes, water', vals: [['ftt', 'FTT'], ['roll', 'Roller fails'], ['leak', 'Water leaks']] }] }],
  side: { title: 'Assembly', tiles: [['ASM-FIN', 'jph', 'Final line', 'cars/h'], ['ASM-FIN', 'stops', 'Stops this shift', 'min'], ['TQ-07', 'nok', 'C-07 NOK', 'limit 2 %'], ['EOL-01', 'ftt', 'FTT', 'target 92 %']], event: 'ASM-FIN', eventH: 250,
    notes: ['F-14 is the bottleneck when harness kits arrive less than 10 cars ahead.'] } });

/* ---------------- cameras ---------------- */
const PlantVision = makeWall({ title: 'Plant vision · gap and flush, weld spatter, sealer, underbody, AGV aisle and PPE',
  cams: [
    { id: 'GF-RR', a: 'BW-GF', t: 'flush', scene: 'body', o: { colour: '#c9ced6', kind: 'gap' }, title: 'Gap and flush · right rear door', loc: 'Body shop · closures check', good: 'In tolerance', bad: 'Flush high', det: ['Flush 1.3 mm top', 'Gap and flush OK'], status: r => `Flush ${nf(r.v, 2)} mm · max 1.0 · gap in tolerance` },
    { id: 'R12-CAM', a: 'BW-R12', t: 'expel', scene: 'flame', title: 'Weld spatter camera · R12-3', loc: 'Body shop · roof rail', good: 'No spatter', bad: 'Spatter', det: ['Expulsion at spot 21', 'Clean weld'], status: r => `Expulsion ${nf(r.v, 1)} % of welds · limit 5 %` },
    { id: 'SEAL-01', a: 'PT-OVEN', t: 'pti', scene: 'belt', o: { colour: '#7a8691' }, title: 'Roof sealer bead', loc: 'Paint shop · sealer deck', good: 'Bead complete', bad: 'Bead gap', det: ['Bead gap', 'Bead complete'], status: () => 'Bead continuous on the last 300 bodies' },
    { id: 'UB-01', a: 'EOL-01', t: 'leak', scene: 'body', o: { colour: '#5d666f' }, title: 'Underbody check', loc: 'End of line · pit camera', good: 'Underbody OK', bad: 'Part missing', det: ['Clip missing', 'All clips present'], status: r => `Water leaks ${nf(r.v, 1)} % · no missing parts today` },
    { id: 'AGV-06', a: 'ASM-FIN', t: 'stops', scene: 'ppe', o: { forklift: true }, force: 'warn', title: 'AGV aisle 6 · to station F-14', loc: 'Assembly · logistics aisle', good: 'Aisle clear', bad: 'Aisle blocked', det: ['Pallet in AGV path', 'Aisle clear'], status: () => 'Pallet in the AGV path · 4 min detour to F-14' },
    { id: 'PPE-BIW', scene: 'ppe', o: {}, title: 'Body shop · robot cell fence', loc: 'Cell R12 · maintenance door', good: 'PPE OK', bad: 'PPE missing', det: ['Safety glasses missing', 'Glasses, gloves and shoes on'], status: () => 'Two technicians at R12 · lock-out applied · PPE complete' },
  ] });
const PaintInspection = makeInspect({ title: 'Paint defect tunnel · deflectometry on every car, every panel',
  cam: { id: 'TUN-01', a: 'PT-INSP', t: 'dirt', scene: 'body', o: { colour: '#8a1f2b', kind: 'roof' }, title: 'Defect tunnel · roof and bonnet', loc: 'Paint shop · after the oven · 62 cars an hour', good: 'Car OK', bad: 'Repair needed', det: ['Dirt 0.6 mm', 'No defect 0.97'] },
  tiles: [['PT-INSP', 'dirt', 'Dirt per car', 'limit 0.26'], ['PT-INSP', 'dpu', 'All defects per car', 'limit 0.50'], ['PT-BOOTH', 'down', 'Downdraft zone 2', 'min 0.40 m/s'], ['PT-BOOTH', 'dp', 'Filter dp', 'change at 250 Pa']],
  defects: [['Dirt', 312, 220], ['Fibre', 100], ['Crater', 38], ['Run or sag', 31], ['Orange peel', 22], ['Thin film', 9]],
  decision: ['Pass · to painted body store', 'Spot repair · roof and bonnet dirt'],
  stats: [['Cars today', ['742', '', 'inspected']], ['First time right', ['86.5', '%', 'target 92 %', 'bad']], ['Spot repairs', ['96', '', 'this shift', 'warn']], ['Model', ['98.2', '%', 'agreement with audit']], ['Car to decision', ['38', 's', 'all panels']]],
  how: ['Striped light patterns are reflected off every panel and read by 24 cameras.', 'Any bump or pit in the film bends the stripes; the size and shape give the class.', 'Each defect is put on the panel map with its position.', 'The map is joined with booth air and robot data to find the cause.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'jph-andon': now => ({
    tiles: [{ label: 'Cars per hour, final', value: '57', unit: 'cars/h', sub: 'target 62', st: 'warn' }, { label: 'Stops this shift', value: '31', unit: 'min', sub: 'target under 20', st: 'warn' }, { label: 'Andon calls', value: '24', unit: 'this shift', sub: '9 at F-14' }, { label: 'Cars lost', value: '32', unit: 'this shift', sub: '₹30 lakh contribution', st: 'warn' }, { label: 'Painted body store', value: '118', unit: 'bodies', sub: '1.9 h of cover' }],
    main: { title: 'Cars per hour, final line', sub: 'today · by hour', kind: 'chart', data: hours(now, 16, { v: { base: 61, noise: 1.5, dec: 0 } }, 'jph').map((d, i, a) => ({ ...d, v: i >= a.length - 4 ? 55 + (i % 3) : d.v, st: i >= a.length - 4 ? 'warn' : undefined })), colorBy: true, unit: 'cars', dec: 0, refs: [{ y: 62, label: 'Target 62', color: 'bad' }] },
    finding: { agent: 'Line Flow Agent', lines: ['The last four hours lost 22 minutes at F-14 waiting for harness kits: the kitting area is one person short and a pallet blocks the AGV aisle.', 'Move one person to harness kitting, clear aisle 6 and raise the kit trigger to 10 cars ahead.'], facts: [['F-14 material calls', '9 this shift', 'bad'], ['Kit lead time', '6 cars · plan 20 min'], ['AGV detour', '4 min']], actions: ['Move one person', 'Clear aisle 6', 'Kit trigger 10 cars'] },
    rows: [[
      { title: 'Stops by station', sub: 'minutes · this shift', kind: 'rows', data: cats(['F-14 harness', 'C-07 torque', 'T-09 trim', 'F-22 glass', 'C-15 marriage'], [22, 4, 2, 2, 1]), unit: 'min' },
      { title: 'Andon calls by type', sub: 'this shift', kind: 'chart', data: cats(['Material', 'Quality', 'Help', 'Machine', 'Safety'], [11, 6, 5, 2, 0]), unit: 'calls', dec: 0 },
      { title: 'Body stores through the day', sub: 'bodies', kind: 'trend', data: hours(now, 16, { w: { base: 120, noise: 6, dec: 0 }, p: { base: 125, drift: -10, noise: 5, dec: 0 } }, 'buf'), unit: 'bodies', dec: 0, series: [{ key: 'w', name: 'White body store' }, { key: 'p', name: 'Painted body store', color: 'soft' }] }]],
  }),
  'body-quality': now => ({
    tiles: [{ label: 'R12 expulsion', value: '8.6', unit: '%', sub: 'limit 5 %', st: 'bad' }, { label: 'Body shop expulsion', value: '2.4', unit: '%', sub: 'all 214 robots' }, { label: 'Rear door flush, right', value: '1.3', unit: 'mm', sub: 'max 1.0', st: 'warn' }, { label: 'Chisel tests today', value: '24', unit: 'of 24 pass', sub: 'next R12 at break' }, { label: 'Bodies in tolerance', value: '95.4', unit: '%', sub: 'gap and flush · target 98 %', st: 'warn' }],
    main: { title: 'Expulsion, R12 against the body shop', sub: '% · last 24 h', legend: [['R12-3', 'main', 1], ['Body shop', 'soft', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 2.1, step: [0.75, 6.5], noise: 0.3, dec: 1 }, b: { base: 2.3, noise: 0.15, dec: 1 } }, 'exp'), unit: '%', dec: 1, refs: [{ y: 5, label: 'Limit 5 %', color: 'bad' }], series: [{ key: 'a', name: 'R12-3' }, { key: 'b', name: 'Body shop', color: 'soft' }] },
    finding: { agent: 'Weld Quality Agent', lines: ['R12-3’s dresser cutter is past its life: tips leave the dresser mushroomed and the controller drives current up until the weld spatters.', 'Change the cutter and tips at the next break and chisel test five bodies.'], facts: [['Cutter dresses', '41,000 · change 35,000', 'bad'], ['Current', '10.4 kA · reference 9.8'], ['Bodies since rise', '372 · VINs listed']], actions: ['Change cutter and tips', 'Chisel test 5 bodies', 'Cutter alarm at 35,000'] },
    rows: [[
      { title: 'Expulsion by robot', sub: '% · worst 8 this hour', kind: 'chart', data: cats(['R12', 'R19', 'R04', 'R27', 'R31', 'R08', 'R15', 'R22'], [8.6, 4.1, 3.6, 3.2, 3.0, 2.8, 2.6, 2.5]).map(d => ({ ...d, st: d.v > 5 ? 'bad' : d.v > 4 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 1 },
      { title: 'Flush by fixture', sub: 'mm · worst point · this shift', kind: 'chart', data: cats(['F-FLD-1', 'F-FRD-2', 'F-RLD-1', 'F-RRD-2', 'F-BON', 'F-TG'], [0.5, 0.6, 0.6, 1.3, 0.7, 0.8]).map(d => ({ ...d, st: d.v > 1 ? 'bad' : undefined })), colorBy: true, unit: 'mm', dec: 1, refs: [{ y: 1, label: 'Max 1.0', color: 'bad' }] },
      { title: 'Weld faults by type', sub: 'this week', kind: 'rows', data: cats(['Expulsion', 'Low current', 'Missed weld', 'Cold weld', 'Electrode stick'], [188, 41, 6, 12, 9]), unit: 'welds' }]],
  }),
  'paint-quality': now => ({
    tiles: [{ label: 'Defects per car', value: '0.58', unit: 'DPU', sub: 'limit 0.50', st: 'bad' }, { label: 'Dirt and fibre', value: '0.33', unit: 'per car', sub: 'limit 0.26', st: 'bad' }, { label: 'First time right', value: '86.5', unit: '%', sub: 'target 92 %', st: 'warn' }, { label: 'Downdraft, zone 2', value: '0.36', unit: 'm/s', sub: 'min 0.40', st: 'bad' }, { label: 'Spot repair cost', value: '₹4.8', unit: 'lakh / day', sub: 'labour and material' }],
    main: { title: 'Defects per car', sub: '14 days', legend: [['All defects', 'main', 1], ['Dirt and fibre', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 0.44, drift: 0.13, noise: 0.02, dec: 2, curve: 2 }, d: { base: 0.18, drift: 0.15, noise: 0.015, dec: 2, curve: 2 } }, 'dpu'), unit: 'DPU', dec: 2, refs: [{ y: 0.5, label: 'Limit 0.50', color: 'bad' }], series: [{ key: 'a', name: 'All' }, { key: 'd', name: 'Dirt and fibre', color: 'soft' }] },
    finding: { agent: 'Paint Quality Agent', lines: ['Dirt is up on the roof and bonnet, mostly on the left side: booth zone 2 ceiling filters are loaded and the downdraft fell to 0.36 m/s.', 'Raise the zone 2 fan by 5 % now and change the filters on Sunday.'], facts: [['Filter dp', '238 Pa · change at 250', 'warn'], ['Dirt on horizontal panels', '70 %'], ['Booth temperature and humidity', 'in band']], actions: ['Fan +5 %', 'Filters on Sunday', 'Tack-rag the roof'] },
    rows: [[
      { title: 'Defects by panel', sub: 'today', kind: 'rows', data: cats(['Roof', 'Bonnet', 'Left front door', 'Boot lid', 'Right front door', 'Fenders'], [128, 96, 41, 38, 22, 19]), unit: 'defects' },
      { title: 'First time right by colour', sub: '% · this week', kind: 'chart', data: cats(['White', 'Grey', 'Red', 'Blue', 'Black'], [90.2, 88.4, 86.1, 85.8, 82.3]), unit: '%', dec: 1, yDomain: [75, 95] },
      { title: 'Downdraft against dirt', sub: 'dirt per car · by downdraft m/s · 60 days', kind: 'chart', data: cats(['0.34', '0.36', '0.38', '0.40', '0.42', '0.44', '0.46'], [0.38, 0.33, 0.27, 0.22, 0.19, 0.18, 0.17]), unit: 'DPU', dec: 2 }]],
  }),
  'torque-traceability': now => ({
    tiles: [{ label: 'C-07 NOK', value: '3.6', unit: '%', sub: 'limit 2 %', st: 'bad' }, { label: 'Cars to re-torque', value: '38', unit: 'cars', sub: 'VINs listed' }, { label: 'NOK cause', value: 'Angle', unit: 'high', sub: 'torque in band' }, { label: 'Suspect lot', value: 'B-5512', unit: '', sub: '6,400 bolts' }, { label: 'Safety joints traced', value: '100', unit: '%', sub: '1.4 million bolts this month' }],
    main: { title: 'NOK on C-07', sub: '% · last 24 h', kind: 'chart', data: hours(now, 24, { v: { base: 0.6, step: [0.17, 2.8], noise: 0.25, dec: 1, min: 0 } }, 'nok').map(d => ({ ...d, st: d.v > 2 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1, refs: [{ y: 2, label: 'Limit 2 %', color: 'bad' }] },
    finding: { agent: 'Torque & Traceability Agent', lines: ['Every NOK since lot B-5512 was loaded is angle high at the right torque: the new bolt coating has lower friction, so the bolt turns further.', 'Quarantine the lot, friction-test 10 bolts with the supplier and re-torque the 38 cars. Do not widen the window.'], facts: [['Angle, average', '71° · was 62°', 'bad'], ['Tool check', 'passed 06:30'], ['Other lot, station 2', 'no change']], actions: ['Quarantine B-5512', 'Friction test', 'Re-torque 38 cars'] },
    rows: [[
      { title: 'NOK by joint', sub: '% · this shift', kind: 'chart', data: cats(['C-07 front susp.', 'C-11 rear axle', 'T-04 seat', 'F-02 wheel', 'C-03 steering'], [3.6, 0.5, 0.4, 0.3, 0.2]).map(d => ({ ...d, st: d.v > 2 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1 },
      { title: 'Final angle by bolt lot', sub: '° · average', kind: 'chart', data: cats(['B-5498', 'B-5503', 'B-5507', 'B-5512'], [61, 62, 62, 71]).map(d => ({ ...d, st: d.v > 68 ? 'bad' : undefined })), colorBy: true, unit: '°', dec: 0, yDomain: [40, 80] },
      { title: 'NOK by cause', sub: 'C-07 · 24 h', kind: 'rows', data: cats(['Angle high', 'Torque low', 'Cross-thread', 'Re-hit'], [38, 2, 1, 1]), unit: 'bolts' }]],
  }),
  'energy-per-car': now => ({
    tiles: [{ label: 'Energy per car', value: '565', unit: 'kWh', sub: 'target 520' }, { label: 'Paint shop share', value: '52', unit: '%', sub: 'ovens and booth air' }, { label: 'Power in breaks', value: '9.8', unit: 'MW', sub: 'production 14.2 MW', st: 'warn' }, { label: 'Gas per car', value: '9.6', unit: 'Nm³', sub: 'oven and booth heating' }, { label: 'Energy bill', value: '₹96', unit: 'crore / yr', sub: 'power and gas' }],
    main: { title: 'Energy per car', sub: 'kWh · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 590, drift: -25, noise: 6, dec: 0 } }, 'epc'), unit: 'kWh', dec: 0, refs: [{ y: 520, label: 'Target 520', color: 'bad' }] },
    finding: { agent: 'Energy Agent', lines: ['In breaks the plant still draws 9.8 MW: ovens hold 145 °C and booth air runs at full speed for 30 minutes.', 'Setting ovens to 120 °C and booths to 40 % air in breaks saves about 18 kWh per car.'], facts: [['Oven reheat time', '9 min'], ['Saving', '18 kWh/car · ₹2.9 crore a year'], ['Weekend base load', '3.1 MW']], actions: ['Oven break mode', 'Booth break mode', 'Weekend shutdown list'] },
    rows: [[
      { title: 'Energy by shop', sub: '% of plant', kind: 'rows', data: cats(['Paint shop', 'Body shop', 'Compressed air and utilities', 'Assembly', 'Press shop'], [52, 18, 13, 9, 8]), unit: '%' },
      { title: 'Power through the day', sub: 'MW · today', kind: 'trend', data: hours(now, 24, { v: { base: 13.2, noise: 0.5, dec: 1 } }, 'pw'), unit: 'MW', dec: 1 },
      { title: 'Energy per car by month', sub: 'kWh', kind: 'chart', data: months(now, { v: { base: 612, drift: -47, noise: 4, dec: 0 } }, 'epm'), unit: 'kWh', dec: 0, yDomain: [500, 630] }]],
  }),
  'press-oee': now => ({
    tiles: [{ label: 'Press line OEE', value: '72', unit: '%', sub: 'target 78 %' }, { label: 'Strokes per minute', value: '13', unit: 'spm', sub: 'design 15' }, { label: 'Die change', value: '6.5', unit: 'min', sub: 'target 5 min' }, { label: 'Panels today', value: '18,400', unit: '', sub: 'for 1,240 cars' }, { label: 'Scrap panels', value: '0.6', unit: '%', sub: 'splits and necks' }],
    main: { title: 'Press line OEE', sub: '% · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 68, drift: 4, noise: 1.5, dec: 1 } }, 'poee'), unit: '%', dec: 0, refs: [{ y: 78, label: 'Target 78 %', color: 'bad' }] },
    finding: { agent: 'Line Flow Agent', lines: ['Speed loss is the biggest gap: the line runs at 13 spm against 15 because the destacker double-blank check slows the first press.', 'Coil changes and die changes take another 9 %.'], facts: [['Speed loss', '13 %'], ['Die change average', '6.5 min'], ['Double blank stops', '14 a day']], actions: ['Tune destacker magnets', 'SMED on the side door die'] },
    rows: [[
      { title: 'OEE losses', sub: '% of planned time', kind: 'rows', data: cats(['Speed loss', 'Die changes', 'Coil and blank supply', 'Breakdowns', 'Quality'], [13, 6, 4, 3, 2]), unit: '%' },
      { title: 'Die change time by die', sub: 'min · last 10 changes', kind: 'chart', data: cats(['Side door', 'Roof', 'Bonnet', 'Fender', 'Floor'], [8.2, 6.1, 5.8, 5.4, 6.9]).map(d => ({ ...d, st: d.v > 7 ? 'warn' : undefined })), colorBy: true, unit: 'min', dec: 1 },
      { title: 'Lead press tonnage by die', sub: '% of rated', kind: 'chart', data: cats(['Side door', 'Roof', 'Bonnet', 'Fender', 'Floor'], [84, 71, 76, 62, 88]), unit: '%', dec: 0 }]],
  }),
  'ftt-warranty': now => ({
    tiles: [{ label: 'First time through', value: '88.5', unit: '%', sub: 'target 92 %' }, { label: 'Warranty at 3 months', value: '11.1', unit: 'per 1,000', sub: 'target 8 · was 14.2' }, { label: 'Cars in rework', value: '64', unit: 'now', sub: 'paint 31 · torque 19' }, { label: 'Cost of poor quality', value: '₹6.4', unit: 'crore / month', sub: 'rework, repair, warranty' }, { label: 'Audit score', value: '1.9', unit: 'demerits', sub: 'target 1.5' }],
    main: { title: 'First time through', sub: '% · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 87, drift: 2, noise: 0.6, dec: 1 } }, 'ftt'), unit: '%', dec: 1, refs: [{ y: 92, label: 'Target 92 %', color: 'bad' }] },
    finding: { agent: 'Body Quality Agent', lines: ['Paint dirt, torque NOK and door flush cost 3.5 points of FTT this week; all three are fixed causes, not random.', 'Wind noise claims from the right rear door match the flush rise from fixture F-RRD-2.'], facts: [['Paint rework', '1.9 pts', 'bad'], ['Torque rework', '0.9 pts', 'warn'], ['Door flush', '0.7 pts', 'warn']], actions: ['Fix the three causes', 'Link claims to VINs'] },
    rows: [[
      { title: 'Defects at the quality gates', sub: 'this week', kind: 'rows', data: cats(['Paint dirt and fibre', 'Torque NOK', 'Weld spatter', 'Door flush', 'Electrical at EOL', 'Water leak'], [412, 141, 188, 74, 52, 27]), unit: 'cars' },
      { title: 'Warranty claims by system', sub: 'per 1,000 cars · 3 months', kind: 'chart', data: cats(['Electrical', 'Wind noise', 'Rattles', 'Paint', 'Water leak', 'Brakes'], [3.4, 2.1, 1.9, 1.4, 1.2, 1.1]), unit: 'claims', dec: 1 },
      { title: 'Warranty by month', sub: 'per 1,000 cars', kind: 'chart', data: months(now, { v: { base: 14.2, drift: -3.1, noise: 0.3, dec: 1 } }, 'war'), unit: 'claims', dec: 1 }]],
  }),
});

export default {
  'plant-line-map': PlantLineMap, 'weld-monitor': WeldMonitor, 'oem-flow': OemFlow, 'body-shop': BodyShop, 'paint-shop': PaintShop, 'assembly-lines': Assembly,
  'plant-vision': PlantVision, 'paint-inspection': PaintInspection, ...boards,
};
