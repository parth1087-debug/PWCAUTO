/* FMCG biscuits: packing line OEE (three flow-wrap lines, packer → checkweigher → case packer), the packing OEE board and the seal camera. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, cats } from '../shared/analytics/gen.js';

const RATED = { 'PK-L1': 200, 'PK-L2': 200, 'PK-L3': 190 };
function lineOee(m, pk) {
  const oee = (m.read(pk, 'oee').v ?? 74) / 100; const rej = m.read(pk, 'reject_pct').v ?? 0.8; const sp = m.read(pk, 'packs_min').v ?? 180;
  const Q = 1 - rej / 100; const P = Math.min(0.99, sp / RATED[pk]); const A = Math.min(0.99, oee / (P * Q)); return { oee, A, P, Q };
}
function Machine({ a, x, y, label, rows, w = 150 }) {
  const m = useMimic(); const st = m.assetState(a); const col = st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={w} height={92} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : col, strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <circle cx={x + w - 12} cy={y + 13} r="5" style={{ fill: col }} />
    <text x={x + 10} y={y + 17} style={{ ...T(9.5, 700, MUT), ...MONO }}>{a}</text><text x={x + 10} y={y + 33} style={T(11, 700)}>{label}</text>
    {rows.map(([l, t, u, d], i) => { const r = m.read(a, t); return <g key={t}><text x={x + 10} y={y + 52 + i * 16} style={T(9.5, 400, MUT)}>{l}</text>
      <text x={x + w - 10} y={y + 52 + i * 16} textAnchor="end" style={{ ...T(10.5, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, d)}{u}</text></g>; })}
  </g>;
}
const PK = [['Packs', 'packs_min', '/min', 0], ['Jaw', 'seal_temp', ' °C', 0], ['Stops', 'microstops', '/h', 1]];
const CW = [['Net weight', 'pack_wt', ' g', 1], ['Under-weight', 'under_rej', ' %', 2], ['Metal', 'md_rej', '/h', 1]];
const CP = [['Cases', 'cases_h', '/h', 0], ['Stops', 'microstops', '/h', 1], ['Jams', 'jam_min', ' min', 0]];
const LINES = [
  { n: 'Line 1 · glucose 75 g', pk: 'PK-L1', ms: [['PK-L1', 'Flow-wrap packer', PK], ['CW-L1', 'Checkweigher + MD', CW], ['CP-L1', 'Case packer', CP]] },
  { n: 'Line 2 · cream 60 g', pk: 'PK-L2', ms: [['PK-L2', 'Flow-wrap packer', PK], ['CW-L2', 'Checkweigher + MD', CW], ['XR-L2', 'X-ray', [['Foreign body', 'fb_rej', '/h', 1], ['Test pieces', 'test_pass', ' %', 0]]], ['CP-L2', 'Case packer', CP]] },
  { n: 'Line 3 · cracker 100 g', pk: 'PK-L3', ms: [['PK-L3', 'Flow-wrap packer', PK], ['OCR-01', 'Code reader', [['Codes OK', 'code_ok', ' %', 1], ['Cartons', 'cartons_h', '/h', 0]]], ['CP-L3', 'Case packer', CP]] }];

function PackOeeView({ c }) {
  const m = useMimic(); const L = LINES.map(l => ({ ...l, o: lineOee(m, l.pk) })); const avg = L.reduce((s, l) => s + l.o.oee, 0) / 3;
  const k = Math.min(1, Math.max(0, (74 - L[2].o.oee * 100) / 17));
  const wf = [['Planned time', 480, 'base'], ['SKU change and clean-down', -34, 'a'], ['Film splice misses', -Math.round(10 + 60 * k), 'a'], ['Infeed jams · broken crackers', -Math.round(8 + 40 * k), 'p'], ['Reduced speed', -Math.round(18 + 20 * k), 'p'], ['Rejects · seal and weight', -Math.round(6 + 8 * k), 'q']];
  let run = 0; const wfb = wf.map(([l, v, t]) => { const from = t === 'base' ? 0 : run; run = t === 'base' ? v : run + v; return { l, v, t, from, to: run }; }); const good = run;
  return <g>
    <Title x={16} y={28}>Packing line OEE · three flow-wrap lines, machine by machine, with availability, speed and quality</Title>
    {L.map((r, li) => { const y = 56 + li * 122; const col = r.o.oee < 0.62 ? BAD : r.o.oee < 0.68 ? WARN_T : 'var(--m-text)';
      return <g key={r.n}>
        <rect x={12} y={y - 14} width={916} height={118} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
        <text x={24} y={y + 1} style={T(10, 700, MUT)}>{r.n.toUpperCase()}</text>
        {r.ms.map(([a, l, rs], i) => <g key={a}>{i > 0 && <path d={`M${24 + i * 166 - 14} ${y + 52} h12`} style={{ stroke: 'var(--m-edge)', strokeWidth: 2.2 }} />}<Machine a={a} x={24 + i * 166} y={y + 8} label={l} rows={rs} /></g>)}
        <text x={724} y={y + 24} style={T(9.5, 400, MUT)}>Line OEE</text>
        <text x={724} y={y + 58} style={{ ...T(30, 700, col), ...NUM }}>{nf(r.o.oee * 100, 1)}<tspan style={T(13, 400, MUT)}> %</tspan></text>
        <text x={724} y={y + 78} style={T(9.5, 400, MUT)}>floor 62 · target 75 %</text>
        {[['A', r.o.A], ['P', r.o.P], ['Q', r.o.Q]].map(([lb, f], j) => <g key={lb}><text x={826} y={y + 24 + j * 26} style={T(10, 700)}>{lb}</text>
          <HBar x={840} y={y + 16 + j * 26} w={50} h={8} f={f} col={f < 0.8 ? BAD : f < 0.9 ? WARN : 'var(--m-edge)'} />
          <text x={918} y={y + 24 + j * 26} textAnchor="end" style={{ ...T(10, 700, f < 0.8 ? BAD : 'var(--m-text)'), ...NUM }}>{nf(f * 100, 0)}</text></g>)}
      </g>; })}

    <Panel x={12} y={414} w={600} h={250} title="Where line 3 lost its shift" sub="minutes · shift A · 480 planned" />
    {(() => { const X0 = 26, W = 520, sc = W / 480; return wfb.map((b, i) => { const y = 450 + i * 28; const x1 = X0 + Math.min(b.from, b.to) * sc; const w = Math.abs(b.to - b.from) * sc || 1;
      const hot = (b.l.startsWith('Film') || b.l.startsWith('Infeed')) && k > 0.3;
      const col = b.t === 'base' ? '#7a8a99' : hot ? BAD : b.t === 'a' ? WARN : b.t === 'p' ? '#a9c7ef' : '#c58fd6';
      return <g key={b.l}><text x={X0} y={y - 4} style={T(10, hot ? 700 : 400, hot ? BAD : 'var(--m-text)')}>{b.l}</text>
        <rect x={x1} y={y} width={w} height={11} rx="2" style={{ fill: col }} /><text x={x1 + w + 6} y={y + 10} style={{ ...T(10, 700), ...NUM }}>{b.v} min</text></g>; }).concat(
      <g key="good"><text x={X0} y={450 + 6 * 28 - 4} style={T(10, 700, GOOD)}>Good time · OEE</text><rect x={X0} y={450 + 6 * 28} width={good * sc} height={11} rx="2" style={{ fill: GOOD }} />
        <text x={X0 + good * sc + 6} y={450 + 6 * 28 + 10} style={{ ...T(10, 700, GOOD), ...NUM }}>{good} min · {nf(good / 4.8, 0)} %</text></g>); })()}
    <text x={26} y={656} style={T(9.5, 400, MUT)}>■ availability  ■ speed  ■ quality — from the packer stop codes, the checkweighers and the leak tester</text>

    <Panel x={624} y={414} w={304} h={250} title="Line 3 micro-stops" sub="by reason · last 8 h" />
    {[['Auto-splice missed', 36, 'PK-L3'], ['Infeed jam · broken crackers', 24, 'PK-L3'], ['Film tracking', 8, 'PK-L3'], ['Case magazine empty', 6, 'CP-L3'], ['Code not read', 3, 'OCR-01'], ['Empty pack', 2, 'PK-L3']].map(([l, n, a], i) => { const y = 456 + i * 32; const top = i < 2;
      return <g key={l} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={638} y={y} style={T(10.5, top ? 700 : 400, top ? WARN_T : 'var(--m-text)')}>{l}</text><text x={914} y={y} textAnchor="end" style={{ ...T(10.5, 700), ...NUM }}>{n}</text>
        <HBar x={638} y={y + 6} w={276} h={7} f={n / 40} col={top ? WARN : 'var(--m-edge)'} /></g>; })}
    <text x={638} y={652} style={T(9.5, 400, MUT)}>Splice misses all on film lot FR-2611-31</text>

    <Panel x={12} y={676} w={916} h={128} title="OEE by hour" sub="three lines · last 24 h · %" />
    {(() => { const n = 24, X0 = 40, W = 860, Y0 = 788, H = 74; const y = v => Y0 - (v - 45) / 40 * H;
      const mk = (f) => Array.from({ length: n }, (_, i) => f(i));
      const s = [mk(i => 74 + 3 * (R(`b1${i}`) - 0.5)), mk(i => 72 - 7 * i / 23 + 3 * (R(`b2${i}`) - 0.5)), mk(i => i >= 14 ? 74 - 17 * Math.min(1, (i - 14) / 6) + 3 * (R(`b3${i}`) - 0.5) : 74 + 3 * (R(`b3${i}`) - 0.5))];
      const cols = ['#9aa6b2', '#c9a227', 'var(--brand)'];
      return <g>{[62, 75].map(v => <g key={v}><line x1={X0} y1={y(v)} x2={X0 + W} y2={y(v)} style={{ stroke: v === 62 ? BAD : GOOD, strokeDasharray: '4 3' }} /><text x={X0 - 6} y={y(v) + 3} textAnchor="end" style={{ ...T(8.5, 400, MUT), ...NUM }}>{v}</text></g>)}
        {s.map((ss, j) => <polyline key={j} points={ss.map((v, i) => `${X0 + i * W / (n - 1)},${y(v)}`).join(' ')} style={{ fill: 'none', stroke: cols[j], strokeWidth: 2 }} />)}
        <text x={X0 + W * 0.58} y={y(s[2][14]) - 6} style={T(9.5, 700, 'var(--brand)')}>line 3 · film lot FR-2611-31 loaded</text>
        {['L1', 'L2', 'L3'].map((l, j) => <text key={l} x={X0 + 200 + j * 30} y={690} style={T(9.5, 700, cols[j])}>{l}</text>)}</g>; })()}

    <Tile x={940} y={42} w={160} h={62} label="Packing OEE" value={nf(avg * 100, 1)} unit="%" sub="target 75 %" st={avg < 0.62 ? 'bad' : 'warn'} />
    <LiveTile a="PK-L3" t="microstops" x={1108} y={42} w={160} h={62} label="PK-L3 micro-stops" sub="limit 10 an hour" />
    <LiveTile a="PK-L2" t="reject_pct" x={940} y={112} w={160} h={62} label="PK-L2 rejects" sub="limit 2.0 %" />
    <Tile x={1108} y={112} w={160} h={62} label="Packs lost today" value="21,400" unit="" sub="₹2.9 lakh" st="warn" />
    <EventCard c={c} a="PK-L3" ev="bk5" x={940} y={184} w={328} h={320} n={48} />
    <EventCard c={c} a="PK-L2" ev="bk4" x={940} y={514} w={328} h={290} n={48} />
  </g>;
}
function PackOee({ c }) { return <Mimic c={c} w={1280} h={816} note="stops and speeds from the packer PLCs; weights from the checkweighers"><PackOeeView c={c} /></Mimic>; }

const SealInspection = makeInspect({ title: 'Seal and pack camera · end seals, wrinkles and product in seal on line 2',
  cam: { id: 'SEAL-L2', a: 'PK-L2', t: 'reject_pct', scene: 'parts', o: { shape: 'bag', colour: '#c9a227', mark: '60 g' }, force: 'bad', title: 'End-seal camera · after the jaws', loc: 'PK-L2 · 180 packs a minute', good: 'Seal OK', bad: 'Weak end seal', det: ['Weak end seal 0.87', 'Seal OK 0.97'] },
  tiles: [['PK-L2', 'reject_pct', 'Packer rejects', 'limit 2.0 %'], ['PK-L2', 'seal_temp', 'End-seal jaw', '155–175 °C'], ['PK-L2', 'oee', 'Line 2 OEE', 'floor 62 %'], ['CW-L2', 'under_rej', 'Under-weight rejects', 'limit 1.0 %']],
  defects: [['Weak end seal', 318, 70], ['Product in seal', 64], ['Wrinkled fin seal', 41], ['Empty or short pack', 22], ['Print off register', 9]],
  decision: ['Accept · to the case packer', 'Reject · weak end seal, leak test the next 200 packs'],
  stats: [['Packs this shift', ['86,200', '', 'line 2']], ['Rejected', ['2.6', '%', 'limit 2.0 %', 'bad']], ['Leak test', ['4 of 20', '', 'packs failed', 'bad']], ['Model', ['99.1', '%', 'agreement with QC']], ['Frame to reject', ['0.08', 's', '']]],
  how: ['A camera under backlight looks at every end seal as it leaves the jaws.', 'The seal band is checked for width, crimp pattern and crumbs caught in the seal.', 'A weak band on the same jaw half points to a cold heater, not to the film.', 'Rejected packs are pushed off before the checkweigher and counted by jaw.'] });

const boards = makeBoards({
  'packing-oee-board': now => ({
    tiles: [{ label: 'Packing OEE', value: '65.2', unit: '%', sub: 'target 75 %', st: 'warn' }, { label: 'Line 3 OEE', value: '57.6', unit: '%', sub: 'film splices', st: 'bad' }, { label: 'Micro-stops', value: '19', unit: 'per h', sub: 'all lines · normal 12', st: 'warn' }, { label: 'SKU change time', value: '42', unit: 'min avg', sub: 'target 30' }, { label: 'Packs lost today', value: '21,400', unit: '', sub: '₹2.9 lakh' }],
    main: { title: 'Packing OEE by day', sub: 'three lines · 14 days', legend: [['Line 3', 'main', 1], ['Line 2', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 74, noise: 1.5, dec: 1 }, b: { base: 72, noise: 1.5, dec: 1 } }, 'boe').map((d, i) => i === 13 ? { ...d, a: 57.6, b: 64.5 } : i === 12 ? { ...d, a: 66, b: 65.5 } : d), unit: '%', dec: 1, yDomain: [50, 80], refs: [{ y: 62, label: 'Floor 62', color: 'bad' }], series: [{ key: 'a', name: 'Line 3' }, { key: 'b', name: 'Line 2', color: 'soft' }] },
    finding: { agent: 'Packing & Give-away Agent', lines: ['Line 3 lost 68 minutes to auto-splice misses on film lot FR-2611-31 and 47 minutes to infeed jams from broken crackers; line 2 still rejects 2.6 % for weak seals.', 'Swap to film lot FR-2611-28, bring the L3 laminator back to its earlier speed, and change the PK-L2 jaw heater cartridges.'], facts: [['Splice tape', '3 mm narrower than spec', 'bad'], ['Broken crackers', '2× since Tuesday', 'warn'], ['Recoverable', '9,000 packs a shift']], actions: ['Swap film lot', 'Laminator speed', 'Supplier complaint'] },
    rows: [[
      { title: 'OEE losses', sub: 'minutes · three lines · today', kind: 'rows', data: cats(['Film splices and reel changes', 'SKU change and clean-down', 'Infeed jams', 'Reduced speed', 'Seal and weight rejects', 'Waiting for biscuits'], [112, 96, 68, 54, 38, 30]), unit: 'min' },
      { title: 'Micro-stops by line', sub: 'per hour · last 24 h', kind: 'chart', data: cats(['PK-L1', 'PK-L2', 'PK-L3', 'CP-L1', 'CP-L2', 'CP-L3'], [4.8, 6.1, 9.7, 1.8, 2.2, 4.4]).map(d => ({ ...d, st: d.v > 8 ? 'bad' : d.v > 6 ? 'warn' : undefined })), colorBy: true, unit: 'per h', dec: 1, refs: [{ y: 10, label: 'Limit 10', color: 'bad' }] },
      { title: 'Packer speed', sub: 'packs a minute · line 3 · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 182, drift: -24, noise: 3, dec: 0, curve: 1.5 } }, 'bps'), unit: '/min', dec: 0, yDomain: [120, 200], refs: [{ y: 150, label: 'Min 150', color: 'bad' }] }]],
  }),
});

export default { 'pack-oee': PackOee, 'seal-inspection': SealInspection, ...boards };
