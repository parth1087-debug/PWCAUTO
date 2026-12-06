/* Pharma formulation (Aarogya Pharmaceuticals, OSD Plant 2): packaging line OEE, plant and packaging flows, camera wall, blister inspection and boards.
   The original 'osd-line' drawing stays in pharma.jsx. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, cats } from '../shared/analytics/gen.js';

/* ---------------- packaging line OEE ---------------- */
const RATED = 250; /* blisters a minute */
function lineOee(m, bl) {
  const oee = (m.read(bl, 'oee').v ?? 66) / 100; const rej = m.read(bl, 'reject_rate').v ?? 0.45; const sp = m.read(bl, 'speed').v ?? 220;
  const Q = 1 - rej / 100; const P = Math.min(0.99, sp / RATED); const A = Math.min(0.99, oee / (P * Q)); return { oee, A, P, Q, sp, rej };
}
function Machine({ a, x, y, label, rows }) {
  const m = useMimic(); const st = m.assetState(a); const col = st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={128} height={92} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : col, strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <circle cx={x + 116} cy={y + 13} r="5" style={{ fill: col }} />
    <text x={x + 10} y={y + 17} style={{ ...T(9.5, 700, MUT), ...MONO }}>{a}</text><text x={x + 10} y={y + 33} style={T(11, 700)}>{label}</text>
    {rows.map(([l, t, u, d], i) => { const r = m.read(a, t); return <g key={t}><text x={x + 10} y={y + 55 + i * 18} style={T(9.5, 400, MUT)}>{l}</text>
      <text x={x + 118} y={y + 55 + i * 18} textAnchor="end" style={{ ...T(10.5, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, d)}{u}</text></g>; })}
  </g>;
}
function PackOeeView({ c }) {
  const m = useMimic(); const L1 = lineOee(m, 'BL-01'); const L2 = lineOee(m, 'BL-02');
  const rows = [
    { n: 'Pack line 1 · Alu-PVC', y: 56, L: L1, ms: [['BL-01', 'Blister', [['Speed', 'speed', '/min', 0], ['Seal', 'seal_temp', ' °C', 0]]], ['VIS-01', 'Camera', [['Rejects', 'reject_rate', ' %', 2], ['False', 'false_reject', ' %', 2]]], ['CT-01', 'Cartonator', [['Speed', 'speed', ' cpm', 0], ['Stops', 'microstops', '/h', 1]]], ['SER-01', 'Serialisation', [['Read', 'read', ' %', 2], ['Agg. errors', 'agg_err', '/h', 1]]], ['CP-01', 'Case packer', [['Shippers', 'speed', '/h', 0], ['Stops', 'microstops', '/h', 1]]]] },
    { n: 'Pack line 2 · Alu-Alu', y: 186, L: L2, ms: [['BL-02', 'Blister', [['Speed', 'speed', '/min', 0], ['Seal', 'seal_temp', ' °C', 0]]], ['VIS-02', 'Camera', [['Rejects', 'reject_rate', ' %', 2], ['False', 'false_reject', ' %', 2]]], ['CT-02', 'Cartonator', [['Speed', 'speed', ' cpm', 0], ['Stops', 'microstops', '/h', 1]]], ['SER-02', 'Serialisation', [['Read', 'read', ' %', 2], ['Agg. errors', 'agg_err', '/h', 1]]]] }];
  const k1 = Math.min(1, Math.max(0, (66 - L1.oee * 100) / 17));
  const wf = [['Planned time', 480, 'base'], ['Line clearance', -42, 'a'], ['Breakdown · sealing heater', -Math.round(20 + 60 * k1), 'a'], ['Micro-stops', -26, 'p'], ['Reduced speed', -22, 'p'], ['Rejects and leak test', -Math.round(4 + 10 * k1), 'q']];
  let run = 0; const wfb = wf.map(([l, v, t]) => { const from = t === 'base' ? 0 : run; run = t === 'base' ? v : run + v; return { l, v, t, from, to: run }; }); const good = run;
  return <g>
    <Title x={16} y={28}>Packaging line OEE · both blister lines, machine by machine, with availability, speed and quality</Title>
    {rows.map(r => { const col = r.L.oee < 0.6 ? BAD : r.L.oee < 0.66 ? WARN_T : 'var(--m-text)';
      return <g key={r.n}>
        <rect x={12} y={r.y - 14} width={916} height={120} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
        <text x={24} y={r.y + 2} style={T(10, 700, MUT)}>{r.n.toUpperCase()}</text>
        {r.ms.map(([a, l, rs], i) => <g key={a}>{i > 0 && <path d={`M${24 + i * 140 - 12} ${r.y + 58} h10`} style={{ stroke: 'var(--m-edge)', strokeWidth: 2.2 }} />}<Machine a={a} x={24 + i * 140} y={r.y + 10} label={l} rows={rs} /></g>)}
        <text x={724} y={r.y + 30} style={T(9.5, 400, MUT)}>Line OEE</text>
        <text x={724} y={r.y + 64} style={{ ...T(30, 700, col), ...NUM }}>{nf(r.L.oee * 100, 1)}<tspan style={T(13, 400, MUT)}> %</tspan></text>
        <text x={724} y={r.y + 84} style={T(9.5, 400, MUT)}>target 68 %</text>
        {[['A', r.L.A], ['P', r.L.P], ['Q', r.L.Q]].map(([lb, f], j) => <g key={lb}><text x={826} y={r.y + 28 + j * 26} style={T(10, 700)}>{lb}</text>
          <HBar x={840} y={r.y + 20 + j * 26} w={50} h={8} f={f} col={f < 0.75 ? BAD : f < 0.9 ? WARN : 'var(--m-edge)'} />
          <text x={918} y={r.y + 28 + j * 26} textAnchor="end" style={{ ...T(10, 700, f < 0.75 ? BAD : 'var(--m-text)'), ...NUM }}>{nf(f * 100, 0)}</text></g>)}
      </g>; })}

    <Panel x={12} y={318} w={600} h={280} title="Where line 1 lost its shift" sub="minutes · shift A · 480 planned" />
    {(() => { const X0 = 26, W = 540, sc = W / 480; return wfb.map((b, i) => { const y = 356 + i * 30; const x1 = X0 + Math.min(b.from, b.to) * sc; const w = Math.abs(b.to - b.from) * sc || 1;
      const col = b.t === 'base' ? '#7a8a99' : b.t === 'a' ? (b.l.startsWith('Breakdown') && k1 > 0.3 ? BAD : WARN) : b.t === 'p' ? '#a9c7ef' : '#c58fd6';
      return <g key={b.l}><text x={X0} y={y - 4} style={T(10, b.l.startsWith('Breakdown') && k1 > 0.3 ? 700 : 400, b.l.startsWith('Breakdown') && k1 > 0.3 ? BAD : 'var(--m-text)')}>{b.l}</text>
        <rect x={x1} y={y} width={w} height={12} rx="2" style={{ fill: col }} /><text x={x1 + w + 6} y={y + 10} style={{ ...T(10, 700), ...NUM }}>{b.t === 'base' ? b.v : b.v} min</text></g>; }).concat(
      <g key="good"><text x={X0} y={356 + 6 * 30 - 4} style={T(10, 700, GOOD)}>Good time · OEE</text><rect x={X0} y={356 + 6 * 30} width={good * sc} height={12} rx="2" style={{ fill: GOOD }} />
        <text x={X0 + good * sc + 6} y={356 + 6 * 30 + 10} style={{ ...T(10, 700, GOOD), ...NUM }}>{good} min · {nf(good / 4.8, 0)} %</text></g>); })()}
    <text x={26} y={590} style={T(9.5, 400, MUT)}>■ availability  ■ speed  ■ quality — from the line PLC stop codes, the camera and the leak tester</text>

    <Panel x={624} y={318} w={304} h={280} title="Line 2 micro-stops" sub="by reason · last 8 h" />
    {[['Carton not opened', 31, 'CT-02'], ['Double carton pick', 22, 'CT-02'], ['Leaflet jam', 9, 'CT-02'], ['Blister not in pocket', 7, 'BL-02'], ['Code not read', 4, 'SER-02'], ['Foil splice', 3, 'BL-02']].map(([l, n, a], i) => { const y = 360 + i * 36; const top = i < 2;
      return <g key={l} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={638} y={y} style={T(10.5, top ? 700 : 400, top ? WARN_T : 'var(--m-text)')}>{l}</text><text x={914} y={y} textAnchor="end" style={{ ...T(10.5, 700), ...NUM }}>{n}</text>
        <HBar x={638} y={y + 6} w={276} h={7} f={n / 35} col={top ? WARN : 'var(--m-edge)'} /></g>; })}
    <text x={638} y={584} style={T(9.5, 400, MUT)}>71 % at the carton magazine · lot CB-2287</text>

    <Panel x={12} y={610} w={916} h={138} title="OEE by hour" sub="both lines · last 24 h · %" />
    {(() => { const n = 24, X0 = 40, W = 860, Y0 = 732, H = 80; const y = v => Y0 - (v - 40) / 40 * H;
      const s1 = Array.from({ length: n }, (_, i) => i >= 19 ? 49 + 3 * R(`o1${i}`) : 64 + 5 * (R(`o1${i}`) - 0.5)); const s2 = Array.from({ length: n }, (_, i) => i >= 4 ? 66 - 8 * Math.min(1, (i - 4) / 12) + 4 * (R(`o2${i}`) - 0.5) : 66 + 4 * (R(`o2${i}`) - 0.5));
      return <g>{[50, 68].map(v => <g key={v}><line x1={X0} y1={y(v)} x2={X0 + W} y2={y(v)} style={{ stroke: v === 68 ? GOOD : 'var(--m-eq-3)', strokeDasharray: v === 68 ? '4 3' : '' }} /><text x={X0 - 6} y={y(v) + 3} textAnchor="end" style={{ ...T(8.5, 400, MUT), ...NUM }}>{v}</text></g>)}
        <polyline points={s1.map((v, i) => `${X0 + i * W / (n - 1)},${y(v)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
        <polyline points={s2.map((v, i) => `${X0 + i * W / (n - 1)},${y(v)}`).join(' ')} style={{ fill: 'none', stroke: '#9aa6b2', strokeWidth: 2 }} />
        <text x={X0 + W} y={y(s1[n - 1]) - 6} textAnchor="end" style={T(9.5, 700, 'var(--brand)')}>line 1 · heater failed 09:12</text><text x={X0 + W * 0.5} y={y(s2[12]) + 14} style={T(9.5, 700, '#7a8a99')}>line 2 · new carton lot</text></g>; })()}

    <Tile x={940} y={42} w={160} h={62} label="Packaging OEE" value={nf((L1.oee + L2.oee) / 2 * 100, 1)} unit="%" sub="target 68 %" st={(L1.oee + L2.oee) / 2 < 0.6 ? 'bad' : 'warn'} />
    <LiveTile a="BL-01" t="reject_rate" x={1108} y={42} w={160} h={62} label="Line 1 rejects" sub="limit 1.0 %" />
    <LiveTile a="CT-02" t="microstops" x={940} y={112} w={160} h={62} label="CT-02 micro-stops" sub="limit 6 an hour" />
    <Tile x={1108} y={112} w={160} h={62} label="Packs today" value="1.84" unit="lakh" sub="plan 2.3 lakh" st="warn" />
    <EventCard c={c} a="BL-01" ev="p3" x={940} y={184} w={328} h={300} n={48} />
    <EventCard c={c} a="CT-02" ev="p6" x={940} y={494} w={328} h={254} n={48} />
  </g>;
}
function PackOee({ c }) { return <Mimic c={c} w={1280} h={760} note="stops and speeds from the line PLCs; rejects from the cameras; codes from the serialisation system"><PackOeeView c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const OsdFlow = makeFlow({ title: 'OSD plant flow · granulation, compression, coating and packaging', note: 'PLC, MES and BMS values',
  zones: [
    { label: 'GRANULATION, BLENDING AND COMPRESSION', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'RMG-01', kind: 'mill', label: 'Rapid mixer granulator', vals: [['impeller_power', 'Impeller power'], ['product_temp', 'Product temp']] }, { a: 'FBD-01', kind: 'dryer', label: 'Fluid bed dryer', vals: [['lod', 'LOD'], ['inlet_temp', 'Inlet']] }, { a: 'BB-01', kind: 'drum', label: 'Bin blender', vals: [['blend_rsd', 'Blend RSD']] }, { a: 'TP-02', kind: 'press', label: 'Tablet press 2', vals: [['weight_rsd', 'Weight RSD'], ['main_force', 'Force']] }] },
    { label: 'COATING AND PACKAGING', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'COT-01', kind: 'drum', label: 'Auto coater', vals: [['exhaust_temp', 'Exhaust'], ['spray_rate', 'Spray']] }, { a: 'BL-01', kind: 'packer', label: 'Blister line 1', vals: [['oee', 'OEE'], ['seal_temp', 'Seal temp']] }, { a: 'BL-02', kind: 'packer', label: 'Blister line 2', vals: [['oee', 'OEE'], ['reject_rate', 'Rejects']] }, { a: 'CT-02', kind: 'labeller', label: 'Cartonator 2', vals: [['microstops', 'Micro-stops'], ['speed', 'Speed']] }] }],
  side: { title: 'Plant now', tiles: [['TP-02', 'weight_rsd', 'TP-02 weight RSD', 'limit 2.0 %'], ['COT-01', 'exhaust_temp', 'Coater exhaust', '38–46 °C'], ['BL-01', 'oee', 'Pack line 1 OEE', 'target 68 %'], ['AHU-03', 'room_dp', 'Compression room DP', 'min 10 Pa']], event: 'TP-02', eventH: 250,
    notes: ['Tablets from TP-02 since the RSD rose are on QA hold for 100 % weight sorting.'] } });
const PackFlow = makeFlow({ title: 'Packaging hall · blister, camera, cartonator, serialisation and case packer', note: 'PLC, camera and serialisation values',
  zones: [
    { label: 'PACK LINE 1 · ALU-PVC', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'BL-01', kind: 'packer', label: 'Blister', vals: [['seal_temp', 'Seal'], ['speed', 'Speed']] }, { a: 'VIS-01', kind: 'labeller', label: 'Camera', vals: [['reject_rate', 'Rejects']] }, { a: 'CT-01', kind: 'packer', label: 'Cartonator', vals: [['speed', 'Speed'], ['microstops', 'Stops']] }, { a: 'SER-01', kind: 'labeller', label: 'Serialisation', vals: [['read', 'Read'], ['agg_err', 'Agg. errors']] }, { a: 'CP-01', kind: 'robot', label: 'Case packer', vals: [['speed', 'Shippers']] }] },
    { label: 'PACK LINE 2 · ALU-ALU', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'BL-02', kind: 'packer', label: 'Blister', vals: [['seal_temp', 'Seal'], ['speed', 'Speed']] }, { a: 'VIS-02', kind: 'labeller', label: 'Camera', vals: [['reject_rate', 'Rejects']] }, { a: 'CT-02', kind: 'packer', label: 'Cartonator', vals: [['speed', 'Speed'], ['microstops', 'Stops']] }, { a: 'SER-02', kind: 'labeller', label: 'Serialisation', vals: [['read', 'Read'], ['agg_err', 'Agg. errors']] }] }],
  side: { title: 'Packaging', tiles: [['BL-01', 'oee', 'Line 1 OEE', 'target 68 %'], ['BL-02', 'oee', 'Line 2 OEE', 'target 68 %'], ['VIS-01', 'reject_rate', 'Line 1 camera rejects', 'limit 1.0 %'], ['CT-02', 'microstops', 'CT-02 micro-stops', 'limit 6/h']], event: 'BL-01', eventH: 250,
    notes: ['Every carton is serialised and aggregated to its shipper before release (track and trace).'] } });

/* ---------------- cameras ---------------- */
const PharmaVision = makeWall({ title: 'Plant vision · blister pockets, tablets, coating, carton print, gowning and line clearance',
  cams: [
    { id: 'VIS-01', a: 'VIS-01', t: 'reject_rate', scene: 'parts', o: { shape: 'blister' }, title: 'Blister camera · pack line 1', loc: 'BL-01 · after sealing', good: 'Pockets OK', bad: 'Poor seal', det: ['Seal not complete 0.89', 'Pockets OK'], status: r => `Rejects ${nf(r.v, 2)} % · limit 1.0 %` },
    { id: 'TAB-02', a: 'TP-02', t: 'weight_rsd', scene: 'parts', o: { shape: 'tablet' }, title: 'Tablet camera · TP-02 discharge', loc: 'Compression suite', good: 'Tablets OK', bad: 'Chipped tablet', det: ['Chipped edge', 'Tablets OK'], status: r => `Weight RSD ${nf(r.v, 2)} % · limit 2.0 %` },
    { id: 'COT-CAM', a: 'COT-01', t: 'exhaust_temp', scene: 'thermalGrid', o: { rows: 3, cols: 8, hot: [], warm: [[1, 3], [1, 4]] }, title: 'Coater spray zone camera', loc: 'COT-01 · pan door', good: 'Bed dry', bad: 'Over-wet bed', det: ['Over-wet patch', 'Bed dry'], status: r => `Exhaust ${nf(r.v, 1)} °C · min 38` },
    { id: 'SER-02', a: 'SER-02', t: 'read', scene: 'label', o: {}, title: 'Carton print and code · line 2', loc: 'Serialisation station 2', good: 'Code read', bad: 'Code not read', det: ['Code not read', 'Code read 0.99'], status: r => `Read rate ${nf(r.v, 2)} %` },
    { id: 'GOWN-01', scene: 'ppe', o: {}, title: 'Gowning room · grade C entry', loc: 'Change room 2', good: 'Gowned', bad: 'Gown missing', det: ['Mask missing', 'Fully gowned'], status: () => 'All entries fully gowned this shift' },
    { id: 'CLR-02', scene: 'belt', o: { colour: '#e9eef4' }, title: 'Line clearance camera · pack line 2', loc: 'BL-02 feed channel', good: 'Line clear', bad: 'Stray tablet', det: ['Stray tablet', 'Line clear'], status: () => 'Last clearance 06:40 · no stray tablets' },
  ] });
const BlisterInspection = makeInspect({ title: 'Blister camera · pockets, tablets and seal on pack line 1',
  cam: { id: 'VIS-01', a: 'VIS-01', t: 'reject_rate', scene: 'parts', o: { shape: 'blister' }, force: 'bad', title: 'Blister camera · after sealing', loc: 'BL-01 · 220 blisters a minute', good: 'Pockets OK', bad: 'Poor seal', det: ['Seal not complete 0.89', 'Pockets OK 0.98'] },
  tiles: [['VIS-01', 'reject_rate', 'Camera rejects', 'limit 1.0 %'], ['BL-01', 'seal_temp', 'Sealing roller', '158–172 °C'], ['VIS-01', 'false_reject', 'False rejects', 'target 0.15 %'], ['VIS-01', 'confidence', 'Model confidence', '%']],
  defects: [['Seal not complete', 212, 60], ['Empty pocket', 61], ['Broken tablet', 48], ['Foreign tablet', 2], ['Print or batch code', 9]],
  decision: ['Accept · to cartonator', 'Reject · seal not complete, leak test the batch'],
  stats: [['Blisters this shift', ['63,400', '', 'line 1']], ['Rejected', ['1.4', '%', 'limit 1.0 %', 'bad']], ['Leak test', ['3 of 6', '', 'strips failed', 'bad']], ['Model', ['99.4', '%', 'agreement with IPQC']], ['Frame to reject', ['0.1', 's', '']]],
  how: ['Two cameras look at every blister: tablets from the top before sealing, the seal pattern after it.', 'Each pocket is checked for a tablet, its shape and colour, and for broken pieces.', 'The seal knurl is read across the strip; a weak band means the roller is cold.', 'A reject repeats by pocket and feeder channel, so the cause is found in minutes.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'pack-oee-board': now => ({
    tiles: [{ label: 'Packaging OEE', value: '53.6', unit: '%', sub: 'target 68 %', st: 'bad' }, { label: 'Line 1 OEE', value: '48.6', unit: '%', sub: 'heater failure', st: 'bad' }, { label: 'Line 2 OEE', value: '58.5', unit: '%', sub: 'carton misfeeds', st: 'warn' }, { label: 'Line clearance', value: '52', unit: 'min avg', sub: 'target 40' }, { label: 'Packs lost today', value: '46,000', unit: '', sub: '₹6.4 lakh' }],
    main: { title: 'Packaging OEE by day', sub: 'both lines · 14 days', legend: [['Line 1', 'main', 1], ['Line 2', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 64, noise: 2, dec: 1 }, b: { base: 65, noise: 2, dec: 1 } }, 'poe').map((d, i) => i === 13 ? { ...d, a: 48.6, b: 58.5 } : d), unit: '%', dec: 1, yDomain: [40, 75], refs: [{ y: 68, label: 'Target 68', color: 'bad' }], series: [{ key: 'a', name: 'Line 1' }, { key: 'b', name: 'Line 2', color: 'soft' }] },
    finding: { agent: 'Packaging OEE Agent', lines: ['Line 1 lost 80 minutes to the failed sealing heater and is rejecting 1.4 % for weak seals; line 2 stops 9 times an hour at the carton magazine.', 'Change heater cartridge H3 on BL-01, and fit the bowed-carton guide on CT-02 with 10 % more magazine vacuum.'], facts: [['Line 1 breakdown', '80 min this shift', 'bad'], ['CT-02 micro-stops', '9.4 an hour · normal 3', 'warn'], ['Carton lot CB-2287', 'bow 2.1 mm · spec 1.5']], actions: ['Change heater H3', 'Carton guide CP-07', 'Supplier complaint'] },
    rows: [[
      { title: 'OEE losses', sub: 'minutes · both lines · today', kind: 'rows', data: cats(['Line clearance and changeover', 'Breakdowns', 'Micro-stops', 'Reduced speed', 'Rejects and rework', 'Waiting for QA release'], [96, 88, 74, 44, 22, 30]), unit: 'min' },
      { title: 'Changeover time', sub: 'minutes · last 10 changeovers', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [58, 49, 62, 51, 47, 55, 44, 50, 46, 52]).map(d => ({ ...d, st: d.v > 55 ? 'warn' : undefined })), colorBy: true, unit: 'min', dec: 0, refs: [{ y: 40, label: 'Target 40', color: 'bad' }] },
      { title: 'OEE by pack format', sub: '% · last 30 days', kind: 'chart', data: cats(['10 × 10 Alu-PVC', '10 × 1 Alu-PVC', '15 × 1 Alu-Alu', '10 × 3 Alu-Alu'], [67, 61, 63, 58]), unit: '%', dec: 0, yDomain: [40, 75] }]],
  }),
  'tablet-quality': now => ({
    tiles: [{ label: 'TP-02 weight RSD', value: '2.4', unit: '%', sub: 'limit 2.0', st: 'bad' }, { label: 'Hardness', value: '9.4', unit: 'kP', sub: '7–12' }, { label: 'Friability', value: '0.31', unit: '%', sub: 'max 0.8' }, { label: 'Tablets on hold', value: '4.2', unit: 'lakh', sub: 'for weight sorting', st: 'warn' }, { label: 'Right first time', value: '93.2', unit: '%', sub: 'target 96' }],
    main: { title: 'Tablet weight RSD by press', sub: '% · 48 h', legend: [['TP-02', 'main', 1], ['TP-01', 'soft', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 0.85, drift: 1.55, noise: 0.05, dec: 2, curve: 1.3 }, b: { base: 0.82, noise: 0.05, dec: 2 } }, 'rsd'), unit: '%', dec: 2, yDomain: [0, 3], refs: [{ y: 2, label: 'IPC limit 2.0', color: 'bad' }], series: [{ key: 'a', name: 'TP-02' }, { key: 'b', name: 'TP-01', color: 'soft' }] },
    finding: { agent: 'Process Agent', lines: ['Lower punches 11, 23 and 38 on TP-02 are worn and the force feeder fills unevenly: force spread is 2.3× normal on those stations.', 'Replace the three punches at the end of the container and reset the feeder paddle to 28 rpm.'], facts: [['Punch set PS-B-07', '1.92 million compressions', 'warn'], ['Force spread', '2.3× normal', 'bad'], ['Hold', 'last 4 h of tablets']], actions: ['Replace punches', 'Feeder 28 rpm', '100 % weight sort'] },
    rows: [[
      { title: 'Force by station, TP-02', sub: 'kN spread · last hour', kind: 'chart', data: cats(Array.from({ length: 15 }, (_, i) => String(i * 3 + 2)), Array.from({ length: 15 }, (_, i) => [11, 23, 38].some(s => Math.abs(s - (i * 3 + 2)) <= 1) ? 2.4 : 0.9 + 0.2 * R(`fs${i}`))).map(d => ({ ...d, v: +d.v.toFixed(1), st: d.v > 2 ? 'bad' : undefined })), colorBy: true, unit: 'kN', dec: 1 },
      { title: 'Tablet defects', sub: 'this week', kind: 'rows', data: cats(['Weight variation', 'Broken or chipped', 'Capping', 'Sticking and picking', 'Black spots'], [186, 142, 21, 38, 6]), unit: 'defects' },
      { title: 'Dissolution at 30 min', sub: '% released · last 10 batches', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [94, 92, 95, 93, 91, 94, 92, 93, 95, 92]), unit: '%', dec: 0, yDomain: [75, 100], refs: [{ y: 80, label: 'Q 80 %', color: 'bad' }] }]],
  }),
  'cleanroom-hvac': now => ({
    tiles: [{ label: 'Compression room DP', value: '8.6', unit: 'Pa', sub: 'min 10', st: 'bad' }, { label: 'AHU-03 filter DP', value: '335', unit: 'Pa', sub: 'change at 350', st: 'warn' }, { label: 'Rooms in limit', value: '41 of 42', unit: '', sub: 'DP, RH and temperature' }, { label: 'HVAC power', value: '640', unit: 'kW', sub: '46 % of the plant' }, { label: 'Excursions', value: '1', unit: 'open', sub: 'this week' }],
    main: { title: 'Compression suite DP and AHU-03 filter', sub: '4 days', legend: [['Room DP Pa', 'main', 1], ['Filter DP ÷ 20', 'soft', 1]], kind: 'trend', hours: false, data: hours(now, 96, { a: { base: 15, drift: -6.4, noise: 0.3, dec: 1, curve: 1.2 }, b: { base: 10.5, drift: 6.2, noise: 0.1, dec: 1, curve: 1.2 } }, 'hvac'), unit: 'Pa', dec: 1, refs: [{ y: 10, label: 'Min 10 Pa', color: 'bad' }], series: [{ key: 'a', name: 'Room DP' }, { key: 'b', name: 'Filter DP ÷ 20', color: 'soft' }] },
    finding: { agent: 'Energy & HVAC Agent', lines: ['The F9 filters on AHU-03 are loaded: the fan is at 92 % and cannot hold supply air, so the compression suite DP is below 10 Pa.', 'Change the filters in the Sunday window; keep suite doors closed and log the excursion.'], facts: [['Fan speed', '92 %', 'warn'], ['Dust load', '+30 % this campaign'], ['Saving after change', '18 kW']], actions: ['Change F9 filters', 'Log excursion'] },
    rows: [[
      { title: 'Room DP by suite', sub: 'Pa · now', kind: 'chart', data: cats(['Dispensing', 'Granulation', 'Compression', 'Coating', 'Primary pack', 'Corridor'], [16, 18, 8.6, 15, 14, 12]).map(d => ({ ...d, st: d.v < 10 ? 'bad' : undefined })), colorBy: true, unit: 'Pa', dec: 1, refs: [{ y: 10, label: 'Min 10', color: 'bad' }] },
      { title: 'HVAC power by AHU', sub: 'kW', kind: 'rows', data: cats(['AHU-03', 'AHU-05', 'AHU-07', 'AHU-01', 'AHU-09', 'Others'], [62, 54, 48, 44, 40, 392]), unit: 'kW' },
      { title: 'Room RH', sub: '% · primary pack · 7 days', kind: 'trend', hours: false, data: days(now, 7, { v: { base: 42, noise: 1.2, dec: 0 } }, 'rh'), unit: '%', dec: 0, yDomain: [25, 60], refs: [{ y: 55, label: 'Max 55', color: 'bad' }] }]],
  }),
});

export default {
  'pack-oee': PackOee, 'osd-flow': OsdFlow, 'packaging-flow': PackFlow, 'pharma-vision': PharmaVision, 'blister-inspection': BlisterInspection, ...boards,
};
