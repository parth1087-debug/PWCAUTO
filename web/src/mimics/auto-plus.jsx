/* Auto components (Northstar Drive Components, Hosur): lot genealogy, plant flow, camera wall, sprocket inspection and boards.
   The original cnc-twin and ht-line drawings stay in auto.jsx. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, cats } from '../shared/analytics/gen.js';

/* ---------------- lot genealogy ---------------- */
const STEPS = [
  { a: 'PR-01', n: 'Fine blanking', at: 'Mon 06:40', v: [['tonnage', 'Tonnage', ' t', 0], ['spm', 'Strokes', ' spm', 0]] },
  { a: 'HB-03', n: 'Hobbing', at: 'Mon 11:15', v: [['cycle_time', 'Cycle', ' s', 1], ['spindle_vibration', 'Spindle', ' mm/s', 1]] },
  { a: 'SQF-01', n: 'Carburising · B-4471', at: 'Tue 02:30', v: [['carbon_potential', 'Carbon pot.', ' %C', 2], ['zone_temp', 'Zone', ' °C', 0]] },
  { a: 'HL-01', n: 'Case depth check', at: 'Tue 09:05', v: [['case_depth', 'Case depth', ' mm', 2], ['surface_hrc', 'Hardness', ' HRC', 1]] },
  { a: 'CA-01', n: 'Chain assembly', at: 'Tue 14:20', v: [['rivet_force', 'Rivet force', ' kN', 1], ['speed', 'Speed', '/min', 0]] },
  { a: 'CG-01', n: 'Wear gauge', at: 'Tue 15:00', v: [['elongation', 'Elongation', ' %', 2], ['pitch_dev', 'Pitch', ' µm', 0]] },
  { a: 'KIT-01', n: 'Kit packing', at: 'Tue 16:40', v: [['kit_err', 'Kit errors', '/1k', 1], ['label_ok', 'Labels', ' %', 1]] }];
function TraceView({ c }) {
  const m = useMimic(); const cd = m.read('HL-01', 'case_depth').v ?? 0.53;
  return <g>
    <Title x={16} y={28}>Lot genealogy · chain kit lot C-2611-118 traced through every machine, furnace batch and check</Title>
    <rect x={12} y={44} width={916} height={212} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
    <text x={24} y={64} style={T(10, 700, MUT)}>LOT C-2611-118 · 428 KITS · 42/14T WITH 428H CHAIN · CUSTOMER: TWO-WHEELER OEM, PLANT 3</text>
    {STEPS.map((s, i) => { const x = 24 + i * 128, y = 78; const st = m.assetState(s.a); const col = st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD;
      return <g key={s.a} onClick={() => m.select(s.a)} style={{ cursor: 'pointer' }}>
        {i > 0 && <path d={`M${x - 10} ${y + 70} h8`} style={{ stroke: 'var(--m-edge)', strokeWidth: 2.2 }} />}
        <rect x={x} y={y} width={118} height={166} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : col, strokeWidth: st === 'good' ? 1 : 1.8 }} />
        <circle cx={x + 106} cy={y + 13} r="5" style={{ fill: col }} />
        <text x={x + 10} y={y + 17} style={{ ...T(9.5, 700, MUT), ...MONO }}>{s.a}</text>
        <text x={x + 10} y={y + 34} style={T(10.5, 700)}>{s.n.split(' · ')[0]}</text>
        <text x={x + 10} y={y + 49} style={T(9, 400, MUT)}>{s.n.includes(' · ') ? `batch ${s.n.split(' · ')[1]}` : s.at}</text>
        {s.v.map(([t, l, u, d], k) => { const r = m.read(s.a, t); return <g key={t}><text x={x + 10} y={y + 76 + k * 34} style={T(9, 400, MUT)}>{l}</text>
          <text x={x + 10} y={y + 92 + k * 34} style={{ ...T(12, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, d)}<tspan style={T(9, 400, MUT)}>{u}</tspan></text></g>; })}
        <text x={x + 10} y={y + 156} style={T(9, 400, MUT)}>{s.n.includes(' · ') ? s.at : 'MES record'}</text>
      </g>; })}

    <Panel x={12} y={268} w={452} h={280} title="Pin case depth by furnace batch" sub="mm · last 14 batches of SQF-01 · min 0.50" />
    {(() => { const n = 14, X0 = 50, W = 400, Y0 = 520, H = 200; const y = v => Y0 - (v - 0.4) / 0.3 * H; const vals = Array.from({ length: n }, (_, i) => i < 6 ? 0.61 + 0.02 * (R(`cd${i}`) - 0.5) : 0.62 - (0.62 - cd) * ((i - 5) / 8) + 0.008 * (R(`cd${i}`) - 0.5));
      return <g>{[0.5, 0.6, 0.7].map(v => <g key={v}><line x1={X0} y1={y(v)} x2={X0 + W} y2={y(v)} style={{ stroke: v === 0.5 ? BAD : 'var(--m-eq-3)', strokeDasharray: v === 0.5 ? '4 3' : '' }} /><text x={X0 - 6} y={y(v) + 3} textAnchor="end" style={{ ...T(8.5, 400, MUT), ...NUM }}>{v.toFixed(2)}</text></g>)}
        {vals.map((v, i) => { const bx = X0 + 6 + i * (W / n); const sel = i >= n - 3; return <g key={i}><rect x={bx} y={y(v)} width={W / n - 8} height={Y0 - y(v)} rx="2" style={{ fill: v < 0.55 ? WARN : sel ? 'var(--brand)' : '#a9b8c8' }} />
          {i % 2 === 1 && <text x={bx + (W / n - 8) / 2} y={Y0 + 14} textAnchor="middle" style={{ ...T(8, 400, MUT), ...NUM }}>{4458 + i}</text>}</g>; })}
        <text x={X0} y={Y0 + 26} style={T(9, 400, MUT)}>batch B-44xx · the last 3 batches are on hold</text></g>; })()}

    <Panel x={476} y={268} w={452} h={280} title="Where lot C-2611-118 went, and what is held" sub="MES genealogy" />
    {[['Pins from batches B-4469 to B-4471', '2,400 kg', 'On hold in HT', 'bad'], ['Chains assembled from them', '1,160', 'On hold at CA-01', 'bad'], ['Kits packed, in the warehouse', '428', 'Blocked in SAP', 'warn'], ['Kits shipped to the customer', '0', 'None left the plant', 'good'], ['Batches before B-4469', '—', 'Released · case depth OK', 'good']].map(([l, q, s, st], i) => { const y = 312 + i * 44;
      return <g key={l}><text x={490} y={y} style={T(10.5, 400)}>{l}</text><text x={490} y={y + 16} style={T(9.5, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : GOOD)}>{s}</text>
        <text x={912} y={y + 8} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{q}</text><line x1={490} y1={y + 26} x2={912} y2={y + 26} style={{ stroke: 'var(--m-eq-2)' }} /></g>; })}
    <text x={490} y={538} style={T(9.5, 400, MUT)}>Trace took 40 seconds from the first case depth result</text>

    <Panel x={12} y={560} w={916} h={188} title="What the agent checked" sub="the likely causes, ruled in or out" />
    {[['Furnace carbon potential', 'SQF-01 drifted from 0.82 to 0.75 %C over 8 batches', 'cause', BAD], ['Oxygen probe calibration', '94 days since the last calibration · interval 60 days', 'cause', BAD], ['Zone temperature', '880 °C ± 2 · in limit on every batch', 'ruled out', GOOD], ['Pin steel heat', 'Same supplier heat as the good batches', 'ruled out', GOOD], ['Quench oil', 'Temperature and agitation in limit', 'ruled out', GOOD]].map(([a, b, v, col], i) => { const y = 600 + i * 28;
      return <g key={a}><text x={26} y={y} style={T(10.5, 700)}>{a}</text><text x={260} y={y} style={T(10, 400, MUT)}>{b}</text><text x={912} y={y} textAnchor="end" style={T(10, 700, col)}>{v}</text></g>; })}

    <LiveTile a="HL-01" t="case_depth" x={940} y={44} w={160} h={62} label="Pin case depth" sub="min 0.50 mm" />
    <LiveTile a="SQF-01" t="carbon_potential" x={1108} y={44} w={160} h={62} label="SQF-01 carbon potential" sub="set 0.82 %C" />
    <LiveTile a="CG-01" t="elongation" x={940} y={114} w={160} h={62} label="Chain elongation" sub="limit 0.15 %" />
    <Tile x={1108} y={114} w={160} h={62} label="Customer PPM" value="38" unit="ppm" sub="target 25" />
    <EventCard c={c} a="HL-01" ev="e5" x={940} y={186} w={328} h={300} n={48} />
    <EventCard c={c} a="KIT-01" ev="e6" x={940} y={496} w={328} h={252} n={48} />
  </g>;
}
function LotTrace({ c }) { return <Mimic c={c} w={1280} h={760} note="genealogy from the MES; values from the PLCs, the furnace controller and the lab"><TraceView c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Plant flow · blanking, hobbing, heat treatment, assembly and kit packing', note: 'PLC, MES and EMS values', h: 720,
  zones: [
    { label: 'PRESS SHOP AND MACHINING', x: 12, y: 44, w: 916, h: 212, units: [{ a: 'PR-01', kind: 'press', label: 'Fine-blanking 400T', vals: [['tonnage', 'Tonnage'], ['oil_temp', 'Oil']] }, { a: 'HB-01', kind: 'cnc', label: 'Hobber 1', vals: [['spindle_vibration', 'Spindle'], ['cycle_time', 'Cycle']] }, { a: 'HB-03', kind: 'cnc', label: 'Hobber 3', vals: [['spindle_vibration', 'Spindle'], ['cycle_time', 'Cycle']] }, { a: 'HB-04', kind: 'cnc', label: 'Hobber 4', vals: [['spindle_vibration', 'Spindle'], ['bearing_temp', 'Bearing']] }] },
    { label: 'HEAT TREATMENT', x: 12, y: 266, w: 916, h: 212, units: [{ a: 'IH-01', kind: 'furnace', label: 'Induction 1', vals: [['quench_flow', 'Quench'], ['coil_power', 'Power']] }, { a: 'IH-02', kind: 'furnace', label: 'Induction 2', vals: [['quench_flow', 'Quench'], ['coil_power', 'Power']] }, { a: 'SQF-01', kind: 'furnace', label: 'Sealed quench', vals: [['carbon_potential', 'Carbon pot.'], ['zone_temp', 'Zone']] }, { a: 'HL-01', kind: 'labeller', label: 'Hardness lab', vals: [['case_depth', 'Case depth'], ['surface_hrc', 'HRC']] }] },
    { label: 'ASSEMBLY, INSPECTION AND PACKING', x: 12, y: 488, w: 916, h: 212, units: [{ a: 'CA-01', kind: 'robot', label: 'Chain assembly A', vals: [['speed', 'Speed'], ['rivet_force', 'Rivet']] }, { a: 'CG-01', kind: 'labeller', label: 'Wear gauge', vals: [['elongation', 'Elongation']] }, { a: 'VI-01', kind: 'labeller', label: 'Sprocket vision', vals: [['reject_rate', 'Rejects']] }, { a: 'KIT-01', kind: 'packer', label: 'Kit packing', vals: [['kit_err', 'Kit errors'], ['label_ok', 'Labels']] }] }],
  side: { title: 'Plant now', tiles: [['HB-04', 'spindle_vibration', 'HB-04 spindle', 'limit 4.5 mm/s'], ['IH-02', 'quench_flow', 'IH-02 quench', '16–22 L/min'], ['HL-01', 'case_depth', 'Pin case depth', 'min 0.50 mm'], ['KIT-01', 'kit_err', 'Kit errors', 'per 1,000 kits']], event: 'IH-02', eventH: 280,
    notes: ['Every part carries its lot from blank to kit in the MES, so a lab result or a complaint is traced in seconds.'] } });

/* ---------------- cameras ---------------- */
const AutoVision = makeWall({ title: 'Plant vision · sprocket teeth, chain links, induction pattern, kits, press safety and the furnace',
  cams: [
    { id: 'VI-01', a: 'VI-01', t: 'reject_rate', scene: 'parts', o: { shape: 'gear', colour: '#9aa3ad' }, title: 'Sprocket vision station', loc: 'After induction hardening', good: 'Teeth OK', bad: 'Tooth crack', det: ['Tooth crack 0.92', 'Teeth OK'], status: r => `Rejects ${nf(r.v, 2)} %` },
    { id: 'CG-01', a: 'CG-01', t: 'elongation', scene: 'belt', o: { colour: '#6f7882' }, title: 'Chain wear and pitch gauge', loc: 'End of assembly A', good: 'Pitch OK', bad: 'Long pitch', det: ['Long pitch', 'Pitch OK'], status: r => `Elongation ${nf(r.v, 2)} % · limit 0.15 %` },
    { id: 'IH-IR', a: 'IH-02', t: 'quench_flow', scene: 'thermalGrid', o: { rows: 2, cols: 8, hot: [[0, 5]], warm: [[1, 5]] }, title: 'Induction pattern IR camera', loc: 'IH-02 quench ring', good: 'Pattern even', bad: 'Soft tooth', det: ['Uneven quench', 'Pattern even'], status: r => `Quench ${nf(r.v, 1)} L/min · 16–22` },
    { id: 'KIT-01', a: 'KIT-01', t: 'kit_err', scene: 'parts', o: { shape: 'carton' }, title: 'Kit packing camera', loc: 'Kit line 2', good: 'Kit OK', bad: 'Wrong sprocket', det: ['42T in a 39T kit', 'Kit OK'], status: r => `${nf(r.v, 1)} wrong kits per 1,000` },
    { id: 'SCAM-01', a: 'SCAM-01', t: 'zone_entries', scene: 'ppe', o: { zone: true }, title: 'Press shop safety camera', loc: 'PR-01 feed side', good: 'Zone clear', bad: 'Hand in die zone', det: ['Person in die zone', 'Zone clear'], status: r => `${nf(r.v, 1)} zone entries this shift` },
    { id: 'SQF-CAM', a: 'SQF-01', t: 'zone_temp', scene: 'flame', o: {}, title: 'Furnace door and flame curtain', loc: 'SQF-01 load door', good: 'Curtain lit', bad: 'Curtain out', det: ['Flame curtain weak', 'Curtain lit'], status: r => `Zone ${nf(r.v, 0)} °C` },
  ] });
const SprocketInspection = makeInspect({ title: 'Sprocket vision station · teeth, bore and hardening pattern after induction',
  cam: { id: 'VI-01', a: 'VI-01', t: 'reject_rate', scene: 'parts', o: { shape: 'gear', colour: '#9aa3ad' }, force: 'bad', title: 'Sprocket vision station', loc: 'After IH-01 and IH-02 · 14 a minute', good: 'Teeth OK', bad: 'Tooth crack', det: ['Tooth crack 0.92', 'Teeth OK 0.98'] },
  tiles: [['VI-01', 'reject_rate', 'Rejects', '%'], ['VI-01', 'confidence', 'Model confidence', '%'], ['IH-02', 'quench_flow', 'IH-02 quench flow', '16–22 L/min'], ['IH-02', 'quench_temp', 'Quench temperature', '°C']],
  defects: [['Tooth crack', 64, 94], ['Burr on tooth', 22], ['Bore damage', 9], ['Missing hardening', 6], ['Wrong tooth count', 2]],
  decision: ['Accept · to kit packing', 'Reject · tooth crack, hold IH-02 parts since 11:40'],
  stats: [['Sprockets this shift', ['6,720', '', 'both IH cells']], ['Rejected', ['1.35', '%', '3.2× normal', 'bad']], ['From IH-02', ['94', '%', 'of the cracks', 'bad']], ['Model', ['99.3', '%', 'agreement with MPI']], ['Frame to reject', ['0.2', 's', '']]],
  how: ['Two cameras look at the teeth from both faces and one at the bore as each sprocket turns on the fixture.', 'The model finds cracks, burrs and bore damage, and counts the teeth against the part number.', 'Each sprocket carries its IH cell and time from the MES, so a crack pattern points to one quench.', 'Rejects go to a locked bin; magnetic particle inspection confirms a sample every hour.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'machining-board': now => ({
    tiles: [{ label: 'Hobber OEE', value: '74.2', unit: '%', sub: 'target 80' }, { label: 'HB-04 spindle', value: '4.3', unit: 'mm/s', sub: 'limit 4.5', st: 'warn' }, { label: 'Hob life used', value: '82', unit: '%', sub: 'HB-03, 5,400 parts' }, { label: 'Cycle time', value: '42.5', unit: 's', sub: 'standard 41' }, { label: 'Tool cost', value: '₹5.7', unit: '/kg', sub: 'budget ₹5.2' }],
    main: { title: 'Spindle vibration by hobber', sub: 'mm/s · 7 days', legend: [['HB-04', 'main', 1], ['HB-01 to 03', 'soft', 1]], kind: 'trend', hours: false, data: hours(now, 168, { a: { base: 2.1, drift: 2.2, noise: 0.1, dec: 2, curve: 1.3 }, b: { base: 2.0, noise: 0.1, dec: 2 } }, 'hbv'), unit: 'mm/s', dec: 2, yDomain: [0, 6], refs: [{ y: 4.5, label: 'Limit 4.5', color: 'bad' }], series: [{ key: 'a', name: 'HB-04' }, { key: 'b', name: 'HB-01 to 03', color: 'soft' }] },
    finding: { agent: 'Asset Health Agent', lines: ['The front spindle bearing of HB-04 has an outer-race defect: 162 Hz with harmonics, and about 9 days of life left.', 'Replace it on Saturday shift C and cut feed 8 % until then; hob HB-03 is due for a change in 900 parts.'], facts: [['BPFO', '162 Hz with 2× and 3×', 'bad'], ['Bearing temp', '61 °C', 'warn'], ['Saving', 'a planned 4 h stop, not 2 days']], actions: ['Book Saturday window', 'Feed −8 %'] },
    rows: [[
      { title: 'Hob life', sub: '% used · by machine', kind: 'chart', data: cats(['HB-01', 'HB-02', 'HB-03', 'HB-04'], [48, 63, 82, 37]).map(d => ({ ...d, st: d.v > 80 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 0, refs: [{ y: 90, label: 'Change at 90', color: 'bad' }] },
      { title: 'Machining losses', sub: 'minutes · this week', kind: 'rows', data: cats(['Hob change', 'Waiting for blanks', 'Micro-stops · chip jam', 'Breakdown', 'First-piece wait'], [310, 190, 160, 140, 90]), unit: 'min' },
      { title: 'Cycle time', sub: 's · HB-04 · 48 h', kind: 'trend', data: hours(now, 48, { v: { base: 42.5, noise: 0.4, dec: 1 } }, 'ct'), unit: 's', dec: 1, yDomain: [38, 46], refs: [{ y: 41, label: 'Standard 41', color: 'good' }] }]],
  }),
  'heat-treat-board': now => ({
    tiles: [{ label: 'Pin case depth', value: '0.53', unit: 'mm', sub: 'min 0.50', st: 'warn' }, { label: 'SQF-01 carbon', value: '0.75', unit: '%C', sub: 'set 0.82', st: 'warn' }, { label: 'Batches on hold', value: '3', unit: '', sub: '2,400 kg' }, { label: 'IH-02 quench', value: '14.6', unit: 'L/min', sub: 'min 16', st: 'bad' }, { label: 'Furnace energy', value: '0.62', unit: 'kWh/kg', sub: 'target 0.58' }],
    main: { title: 'Carbon potential and case depth', sub: 'SQF-01 · 14 batches', legend: [['Carbon %C', 'main', 1], ['Case depth mm', 'soft', 1]], kind: 'chart', data: cats(Array.from({ length: 14 }, (_, i) => `B-${4458 + i}`), { a: Array.from({ length: 14 }, (_, i) => i < 6 ? 0.82 : +(0.82 - 0.07 * (i - 5) / 8).toFixed(2)), b: Array.from({ length: 14 }, (_, i) => i < 6 ? 0.61 : +(0.62 - 0.09 * (i - 5) / 8).toFixed(2)) }), unit: '', dec: 2, yDomain: [0.4, 0.9], series: [{ key: 'a', name: 'Carbon %C', type: 'line' }, { key: 'b', name: 'Case depth mm', type: 'line', color: 'soft' }], refs: [{ y: 0.5, label: 'Case min 0.50', color: 'bad' }] },
    finding: { agent: 'Quality Agent', lines: ['Carbon potential in SQF-01 has drifted down for 8 batches; the oxygen probe is 34 days past calibration, and pin case depth has followed it to 0.53 mm.', 'Calibrate the probe and reset the endo generator before the next batch; hold B-4469 to B-4471 for 5 more case depth samples.'], facts: [['Oxygen probe', '94 days since calibration', 'bad'], ['Endo dew point', '+3 °C', 'warn'], ['Held', '2,400 kg of pins']], actions: ['Calibrate probe', 'Hold 3 batches'] },
    rows: [[
      { title: 'Hardness by batch', sub: 'HRC · surface', kind: 'trend', hours: false, data: days(now, 14, { v: { base: 58.6, drift: -1, noise: 0.2, dec: 1 } }, 'hrc'), unit: 'HRC', dec: 1, yDomain: [54, 62], refs: [{ y: 55, label: 'Min 55', color: 'bad' }] },
      { title: 'Quench flow', sub: 'L/min · IH cells · 12 h', kind: 'trend', data: hours(now, 12, { a: { base: 18.2, noise: 0.2, dec: 1 }, b: { base: 18.1, noise: 0.2, dec: 1 } }, 'qf').map((d, i, arr) => i >= arr.length - 4 ? { ...d, b: 14.6 } : d), unit: 'L/min', dec: 1, yDomain: [10, 24], refs: [{ y: 16, label: 'Min 16', color: 'bad' }], series: [{ key: 'a', name: 'IH-01' }, { key: 'b', name: 'IH-02', color: 'bad' }] },
      { title: 'HT rejects by cause', sub: 'this month', kind: 'rows', data: cats(['Tooth crack', 'Low case depth', 'Distortion', 'Soft spots', 'Scale'], [212, 64, 41, 18, 9]), unit: 'parts' }]],
  }),
  'quality-ppm': now => ({
    tiles: [{ label: 'Customer PPM', value: '38', unit: '', sub: 'target 25' }, { label: 'First pass yield', value: '97.6', unit: '%', sub: 'target 98.5' }, { label: 'Wrong kits caught', value: '3.6', unit: 'per 1,000', sub: 'none shipped', st: 'warn' }, { label: 'Complaints open', value: '2', unit: '', sub: 'both contained' }, { label: 'Cost of poor quality', value: '₹3.9', unit: '/kg', sub: 'budget ₹3.3' }],
    main: { title: 'Customer PPM', sub: 'by month · 12 months', kind: 'chart', data: cats(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], [84, 79, 71, 66, 58, 52, 49, 44, 41, 39, 36, 38]), unit: 'ppm', dec: 0, refs: [{ y: 25, label: 'Target 25', color: 'good' }] },
    finding: { agent: 'Quality Agent', lines: ['42T rear sprockets reached the 39T kit bin from a mislabelled pallet; the kit camera stopped all of them, and none left the plant.', 'Quarantine and recount the pallet at bin 7, and scan the part mark at every bin refill.'], facts: [['Wrong kits', '3.6 per 1,000 since 14:10', 'warn'], ['Pallet', 'about 1,800 sprockets'], ['Shipped', 'none', 'good']], actions: ['Quarantine pallet', 'Scan at refill'] },
    rows: [[
      { title: 'Internal rejects', sub: 'by defect · this month', kind: 'rows', data: cats(['Tooth crack', 'Burr', 'Wrong kit', 'Low case depth', 'Pitch out', 'Bore damage'], [212, 98, 72, 64, 31, 22]), unit: 'parts' },
      { title: 'Rejects by line', sub: '% · this week', kind: 'chart', data: cats(['Blanking', 'Sprocket L1', 'Sprocket L2', 'Induction', 'Furnace', 'Assembly'], [0.3, 0.5, 0.9, 1.35, 0.4, 0.2]).map(d => ({ ...d, st: d.v > 1 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 2 },
      { title: 'Complaints by customer', sub: 'last 12 months', kind: 'rows', data: cats(['Two-wheeler OEM A', 'Two-wheeler OEM B', 'Aftermarket', 'Export'], [6, 3, 4, 1]), unit: 'complaints' }]],
  }),
});

export default { 'lot-trace': LotTrace, 'plant-flow': PlantFlow, 'auto-vision': AutoVision, 'sprocket-inspection': SprocketInspection, ...boards };
