/* Pharma API (Vardhan Life Sciences, API Unit 3): golden batch with PAT, plant flow, camera wall, drum inspection and boards.
   The original reactor-train drawing stays in pharma.jsx. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, cats } from '../shared/analytics/gen.js';

/* ---------------- golden batch ---------------- */
const NOW_H = 7.2, END = 12;
const STEPS = [[0, 1.2, 'Charge'], [1.2, 2.4, 'Heat to 45 °C'], [2.4, 4.8, 'Dosing'], [4.8, 6.1, 'Reaction'], [6.1, NOW_H, 'Hold'], [NOW_H, 9, 'Quench'], [9, 12, 'Work-up']];
function band(fn, h) { return fn(h); }
function GoldenView({ c }) {
  const m = useMimic(); const imp = m.read('PAT-101', 'impurity').v ?? 0.13;
  const X0 = 60, W = 840, sx = h => X0 + h / END * W;
  const plots = [
    { t: 'Mass temperature', u: '°C', y0: 0, y1: 60, gold: h => (h < 1.2 ? 25 : h < 2.4 ? 25 + (h - 1.2) / 1.2 * 20 : h < 6.4 ? 45 : h < 7.4 ? 45 - (h - 6.4) * 25 : 20), w: 2.5, cur: h => (h < 1.2 ? 26 : h < 2.4 ? 26 + (h - 1.2) / 1.2 * 19.5 : 45.4) + 0.5 * Math.sin(h * 5) },
    { t: 'Conversion (Raman)', u: '%', y0: 0, y1: 100, gold: h => (h < 2.4 ? 0 : h < 6.1 ? 98.5 * (1 - Math.exp(-(h - 2.4) * 1.3)) : 98.6), w: 3, cur: h => (h < 2.4 ? 0 : h < 6.1 ? 98.2 * (1 - Math.exp(-(h - 2.4) * 1.25)) : 98.0) },
    { t: 'Des-ethyl impurity', u: '%', y0: 0, y1: 0.18, gold: h => (h < 2.4 ? 0 : Math.min(0.065, 0.02 + (h - 2.4) * 0.012)), w: 0.012, cur: h => (h < 2.4 ? 0 : h < 6.1 ? Math.min(0.06, 0.02 + (h - 2.4) * 0.012) : 0.06 + (imp - 0.06) * ((h - 6.1) / (NOW_H - 6.1)) ** 1.3), lim: 0.15 }];
  return <g>
    <Title x={16} y={28}>Golden batch · R-101 stage 3 batch B3-2611-27 against the best 12 batches, with the Raman probe</Title>
    <rect x={12} y={44} width={916} height={40} rx="6" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
    {STEPS.map(([a, b, l], i) => { const x = sx(a), w = sx(b) - sx(a); const done = b <= NOW_H; const now = a <= NOW_H && b > NOW_H || l.startsWith('Hold');
      return <g key={l}><rect x={x + 1} y={50} width={w - 2} height={28} rx="4" style={{ fill: l.startsWith('Hold') ? 'var(--warn-soft, #fdf3dc)' : done ? '#dbe7f6' : 'var(--bg)', stroke: l.startsWith('Hold') ? WARN : 'var(--m-eq-3)' }} />
        <text x={x + w / 2} y={68} textAnchor="middle" style={T(9.5, now ? 700 : 400, l.startsWith('Hold') ? WARN_T : 'var(--m-text)')}>{l}</text></g>; })}
    {plots.map((p, k) => { const Y = 100 + k * 150, H = 118; const sy = v => Y + H - (v - p.y0) / (p.y1 - p.y0) * H; const N = 96;
      const up = Array.from({ length: N + 1 }, (_, i) => { const h = i / N * END; return `${sx(h)},${sy(Math.min(p.y1, p.gold(h) + p.w))}`; }); const dn = Array.from({ length: N + 1 }, (_, i) => { const h = (N - i) / N * END; return `${sx(h)},${sy(Math.max(p.y0, p.gold(h) - p.w))}`; });
      const cur = Array.from({ length: Math.round(N * NOW_H / END) + 1 }, (_, i) => { const h = i / N * END; return [sx(h), sy(p.cur(h)), p.cur(h)]; }); const last = cur[cur.length - 1]; const out = p.lim && last[2] > p.gold(NOW_H) + p.w;
      return <g key={p.t}><rect x={12} y={Y - 8} width={916} height={H + 28} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-2)' }} />
        <text x={24} y={Y + 8} style={T(10, 700, MUT)}>{p.t.toUpperCase()}</text><text x={916} y={Y + 8} textAnchor="end" style={T(9.5, 400, MUT)}>{p.u} · band is the best 12 batches</text>
        <polygon points={[...up, ...dn].join(' ')} style={{ fill: 'rgba(47,158,91,.16)', stroke: 'none' }} />
        {p.lim && <><line x1={X0} y1={sy(p.lim)} x2={X0 + W} y2={sy(p.lim)} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={X0 + W - 4} y={sy(p.lim) - 4} textAnchor="end" style={T(9, 700, BAD)}>limit {p.lim} %</text></>}
        <polyline points={cur.map(([x, y]) => `${x},${y}`).join(' ')} style={{ fill: 'none', stroke: out ? WARN : 'var(--brand)', strokeWidth: 2.2 }} />
        <circle cx={last[0]} cy={last[1]} r="4" style={{ fill: out ? WARN : 'var(--brand)' }} />
        <text x={last[0] + 8} y={last[1] + (p.lim ? 16 : -6)} style={{ ...T(10.5, 700, out ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(last[2], p.u === '%' && p.y1 < 1 ? 2 : 1)} {p.u}</text>
        <line x1={sx(NOW_H)} y1={Y + 14} x2={sx(NOW_H)} y2={Y + H} style={{ stroke: 'var(--m-edge)', strokeDasharray: '2 3' }} />
        {[0, 2, 4, 6, 8, 10, 12].map(h => <text key={h} x={sx(h)} y={Y + H + 14} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{h} h</text>)}</g>; })}

    <Panel x={12} y={560} w={452} h={188} title="Critical process parameters" sub="this batch against the registered ranges" />
    {[['Dosing time', '2 h 24 min', '2–3 h', 'ok'], ['Mass temperature during dosing', '44.6–45.9 °C', '42–48 °C', 'ok'], ['pH at end of reaction', '7.3', '6.5–8.0', 'ok'], ['Hold after end point', '70 min', '≤ 30 min (golden)', 'warn'], ['Conversion at quench', '98.0 %', '≥ 98.0 %', 'ok']].map(([a, v, r, st], i) => { const y = 600 + i * 28;
      return <g key={a}><text x={26} y={y} style={T(10.5, 400)}>{a}</text><text x={300} y={y} style={{ ...T(10.5, 700, st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{v}</text><text x={448} y={y} textAnchor="end" style={T(9.5, 400, MUT)}>{r}</text></g>; })}
    <Panel x={476} y={560} w={452} h={188} title="Batches this campaign" sub="stage 3 · yield and impurity" />
    {[['B3-2611-22', 91.2, 0.05], ['B3-2611-23', 90.6, 0.06], ['B3-2611-24', 88.4, 0.11], ['B3-2611-25', 91.0, 0.06], ['B3-2611-26', 90.8, 0.05], ['B3-2611-27', null, imp]].map(([b, y, im], i) => { const yy = 600 + i * 24; const hot = im > 0.1;
      return <g key={b}><text x={490} y={yy} style={{ ...T(10, i === 5 ? 700 : 400), ...MONO }}>{b}</text><text x={700} y={yy} textAnchor="end" style={{ ...T(10, 700), ...NUM }}>{y ? `${nf(y, 1)} %` : 'running'}</text>
        <text x={800} y={yy} textAnchor="end" style={{ ...T(10, 700, hot ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(im, 2)} %</text><text x={912} y={yy} textAnchor="end" style={T(9.5, 400, MUT)}>{b.endsWith('24') ? 'long hold' : i === 5 ? 'in hold' : 'golden'}</text></g>; })}

    <LiveTile a="PAT-101" t="impurity" x={940} y={44} w={160} h={62} label="Des-ethyl impurity" sub="limit 0.15 %" />
    <LiveTile a="PAT-101" t="conversion" x={1108} y={44} w={160} h={62} label="Conversion" sub="end point 98 %" />
    <Tile x={940} y={114} w={160} h={62} label="Hold after end point" value="70" unit="min" sub="golden ≤ 30 min" st="warn" />
    <Tile x={1108} y={114} w={160} h={62} label="Time to the limit" value="75" unit="min" sub="at +0.02 % per 30 min" st="warn" />
    <EventCard c={c} a="PAT-101" ev="p6" x={940} y={186} w={328} h={300} n={48} />
    <EventCard c={c} a="GD-401" ev="p7" x={940} y={496} w={328} h={252} n={48} />
  </g>;
}
function GoldenBatch({ c }) { return <Mimic c={c} w={1280} h={760} note="batch phases from the MES; temperatures from the DCS; conversion and impurity from the Raman model"><GoldenView c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'API plant flow · reaction to packed drums, with solvent recovery and utilities', note: 'DCS, MES and BMS values', h: 720,
  zones: [
    { label: 'REACTION AND ISOLATION', x: 12, y: 44, w: 916, h: 212, units: [{ a: 'R-101', kind: 'reactor', label: 'R-101 · 6 KL', vals: [['mass_temp', 'Mass'], ['ph', 'pH']] }, { a: 'PAT-101', kind: 'labeller', label: 'Raman probe', vals: [['conversion', 'Conversion'], ['impurity', 'Impurity']] }, { a: 'R-102', kind: 'reactor', label: 'R-102 · 4 KL', vals: [['mass_temp', 'Mass'], ['jacket_temp', 'Jacket']] }, { a: 'CF-202', kind: 'drum', label: 'Centrifuge 202', vals: [['vibration', 'Vibration'], ['cake_lod', 'Cake LOD']] }] },
    { label: 'DRYING, MILLING AND PACKING', x: 12, y: 266, w: 916, h: 212, units: [{ a: 'ANFD-201', kind: 'vessel', label: 'ANFD', vals: [['vacuum', 'Vacuum'], ['lod', 'LOD']] }, { a: 'RCVD-301', kind: 'dryer', label: 'RCVD', vals: [['dry_time', 'Dry time'], ['lod', 'LOD']] }, { a: 'MM-301', kind: 'mill', label: 'Multi-mill', vals: [['current', 'Current']] }, { a: 'DRM-501', kind: 'packer', label: 'Drum filling', vals: [['label_ok', 'Labels'], ['fill_dev', 'Weight dev.']] }] },
    { label: 'SOLVENT RECOVERY, EHS AND UTILITIES', x: 12, y: 488, w: 916, h: 212, units: [{ a: 'DC-401', kind: 'column', label: 'Methanol column', vals: [['dp', 'ΔP'], ['purity', 'Purity']] }, { a: 'GD-401', kind: 'labeller', label: 'Gas detectors', vals: [['lel', 'LEL']] }, { a: 'SCR-401', kind: 'column', label: 'Vent scrubber', vals: [['ph', 'pH'], ['vent_hcl', 'HCl']] }, { a: 'CH-601', kind: 'compressor', label: 'Chiller 300 TR', vals: [['cop', 'COP'], ['supply_temp', 'Supply']] }, { a: 'ETP-701', kind: 'tank', label: 'ETP and MEE', vals: [['zld_recovery', 'Water back']] }] }],
  side: { title: 'Plant now', tiles: [['PAT-101', 'impurity', 'R-101 impurity', 'limit 0.15 %'], ['CF-202', 'vibration', 'CF-202 vibration', 'limit 7.1 mm/s'], ['GD-401', 'lel', 'SRP vapour', 'alarm 20 % LEL'], ['DC-401', 'purity', 'Methanol purity', 'min 99.0 %']], event: 'GD-401', eventH: 280,
    notes: ['Each batch record pulls its DCS, PAT and lab values from here, so the BMR is ready for QA review when the batch ends.'] } });

/* ---------------- cameras ---------------- */
const ApiVision = makeWall({ title: 'Plant vision · reactor sight glass, gas camera, centrifuge, drum labels, gowning and the scrubber stack',
  cams: [
    { id: 'SG-101', a: 'R-101', t: 'mass_temp', scene: 'level', o: { colour: '#d7c69a' }, title: 'R-101 sight-glass camera', loc: 'Reactor bay, block B', good: 'No foam', bad: 'Foaming', det: ['Foam layer', 'No foam'], status: r => `Mass ${nf(r.v, 1)} °C` },
    { id: 'GD-CAM', a: 'GD-401', t: 'lel', scene: 'leak', o: { fluid: '#cfd8e3' }, title: 'Gas camera round · SRP pumps', loc: 'P-405 and P-406', good: 'No plume', bad: 'Vapour plume', det: ['Plume at P-405 seal', 'No plume'], status: r => `Highest ${nf(r.v, 1)} % LEL · alarm 20` },
    { id: 'CF-CAM', a: 'CF-202', t: 'vibration', scene: 'gauge', o: { names: ['Speed', 'Vibration', 'Cake'], vals: [0.6, 0.85, 0.5] }, title: 'Centrifuge panel camera', loc: 'CF-202 local panel', good: 'Readings OK', bad: 'High vibration', det: ['Vibration high', 'Readings OK'], status: r => `Vibration ${nf(r.v, 1)} mm/s · limit 7.1` },
    { id: 'DRM-501', a: 'DRM-501', t: 'label_ok', scene: 'label', o: {}, title: 'Drum label camera', loc: 'Packing room', good: 'Label verified', bad: 'Label mismatch', det: ['Batch mismatch', 'Label verified 0.99'], status: r => `${nf(r.v, 2)} % labels verified` },
    { id: 'GWN-501', a: 'GWN-501', t: 'ppe_viol', scene: 'ppe', o: {}, title: 'Gowning and PPE camera', loc: 'Grade D airlock', good: 'Gowned', bad: 'Gown missing', det: ['Goggles missing', 'Fully gowned'], status: r => `${nf(r.v, 1)} misses this shift` },
    { id: 'SCR-CAM', a: 'SCR-401', t: 'vent_hcl', scene: 'smoke', o: { kind: 'stack' }, title: 'Scrubber stack camera', loc: 'Vent scrubber, 30 m', good: 'Plume clear', bad: 'Visible fume', det: ['Visible fume', 'Plume clear'], status: r => `HCl ${nf(r.v, 1)} mg/Nm³ · limit 20` },
  ] });
const DrumInspection = makeInspect({ title: 'Drum filling and label camera · label, batch, weight and seal on every API drum',
  cam: { id: 'DRM-501', a: 'DRM-501', t: 'label_ok', scene: 'label', o: {}, force: 'bad', title: 'Drum label camera', loc: 'Packing room · 25 kg fibre drums', good: 'Label verified', bad: 'Batch mismatch', det: ['Batch number mismatch', 'Label verified 0.99'] },
  tiles: [['DRM-501', 'label_ok', 'Labels verified', 'min 99.5 %'], ['DRM-501', 'fill_dev', 'Net weight deviation', 'max 50 g'], ['DRM-501', 'seal_ok', 'Tamper seals', '%'], ['AHU-502', 'rh', 'Packing room RH', '30–55 %']],
  defects: [['Label not matching the BMR', 3, 1], ['Print smudged', 4], ['Seal missing', 1], ['Weight out of tolerance', 2], ['Drum damaged', 1]],
  decision: ['Accept · to QA hold for release', 'Reject · re-label against the BMR, second-person check'],
  stats: [['Drums this week', ['412', '', '17 batches']], ['Verified first time', ['97.3', '%', 'target 99']], ['Mismatch caught', ['3', '', 'none released', 'warn']], ['Weight', ['±12', 'g', 'on 25 kg']], ['Record', ['21 CFR 11', '', 'audit trail']]],
  how: ['The camera reads every label and compares product, batch, dates and weight with the electronic batch record.', 'The checkweigher result is joined to the drum, and the tamper seal is checked on the lid.', 'A mismatch stops the line until a second person re-labels and signs in the MES.', 'Every image and decision is kept with an audit trail for the batch record.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'batch-yield': now => ({
    tiles: [{ label: 'Stage 5 yield', value: '84.6', unit: '%', sub: 'target 86.5' }, { label: 'Cycle time', value: '55.5', unit: 'h', sub: 'target 52' }, { label: 'Right first time', value: '94', unit: '%', sub: 'target 97' }, { label: 'Batches in hold', value: '2', unit: '', sub: 'QA review' }, { label: 'Release lead time', value: '7.8', unit: 'days', sub: 'target 6' }],
    main: { title: 'Stage 3 yield and impurity by batch', sub: 'last 14 batches', legend: [['Yield %', 'main'], ['Impurity × 100', 'soft', 1]], kind: 'chart', data: cats(Array.from({ length: 14 }, (_, i) => `${14 + i}`), { a: [90.4, 91.2, 89.8, 90.6, 91.4, 90.1, 88.2, 90.9, 91.2, 90.6, 88.4, 91.0, 90.8, 90.0], b: [5, 6, 7, 5, 5, 6, 12, 6, 5, 6, 11, 6, 5, 13] }), unit: '%', dec: 1, yDomain: [0, 100], series: [{ key: 'a', name: 'Yield %' }, { key: 'b', name: 'Impurity × 100', type: 'line', color: 'soft' }] },
    finding: { agent: 'Yield & Cost Agent', lines: ['The two weak batches this month both held more than an hour after the end point while waiting for the IPC result; impurity grew and the rework cost 6 % yield.', 'Quench on the Raman end point and keep the IPC sample for the record; worth about 1.4 % yield across the campaign.'], facts: [['Long holds', '2 of 14 batches', 'warn'], ['Rework', '18 h and 6 % yield each'], ['Value', '₹38 lakh a campaign']], actions: ['PAT end point to QA', 'Change control'] },
    rows: [[
      { title: 'Cycle time by phase', sub: 'h · golden against average', kind: 'rows', data: cats(['Reaction and hold', 'Work-up', 'Centrifuging', 'Drying', 'Milling and packing', 'Waiting for QC'], { a: [10.2, 8.4, 6.1, 16.5, 3.2, 11.1], b: [8.8, 8.0, 5.6, 14.0, 3.0, 6.0] }), unit: 'h', series: [{ key: 'a', name: 'Average' }, { key: 'b', name: 'Golden', color: 'soft' }] },
      { title: 'Deviations by type', sub: 'last 6 months', kind: 'rows', data: cats(['Process parameter', 'Equipment', 'Documentation', 'Environment', 'Material'], [14, 11, 9, 5, 4]), unit: 'deviations' },
      { title: 'Dryer end point', sub: 'h to LOD · RCVD-301 · 14 batches', kind: 'chart', data: cats(Array.from({ length: 14 }, (_, i) => `${i + 1}`), [14, 14.3, 14.1, 14.6, 15.0, 15.4, 15.9, 16.4, 16.8, 17.3, 17.9, 18.4, 19.0, 19.4]).map(d => ({ ...d, st: d.v > 18 ? 'bad' : d.v > 16 ? 'warn' : undefined })), colorBy: true, unit: 'h', dec: 1, refs: [{ y: 18, label: 'Max 18', color: 'bad' }] }]],
  }),
  'solvent-recovery': now => ({
    tiles: [{ label: 'Solvent recovery', value: '90.2', unit: '%', sub: 'target 92' }, { label: 'Methanol purity', value: '99.1', unit: '%', sub: 'min 99.0', st: 'warn' }, { label: 'Column ΔP', value: '46', unit: 'mbar', sub: 'max 45', st: 'bad' }, { label: 'Solvent bought', value: '₹42', unit: 'lakh/month', sub: 'budget ₹36 lakh' }, { label: 'Vapour at SRP', value: '20', unit: '% LEL', sub: 'alarm 20', st: 'warn' }],
    main: { title: 'Methanol column ΔP and purity', sub: '48 h', legend: [['ΔP mbar', 'main', 1], ['Purity − 60', 'soft', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 32, drift: 14, noise: 0.6, dec: 1 }, b: { base: 39.6, drift: -0.5, noise: 0.05, dec: 2 } }, 'dc'), unit: 'mbar', dec: 1, yDomain: [20, 50], refs: [{ y: 45, label: 'Max ΔP 45', color: 'bad' }], series: [{ key: 'a', name: 'ΔP' }, { key: 'b', name: 'Purity − 60', color: 'soft' }] },
    finding: { agent: 'Process Agent', lines: ['The DC-401 packing is fouling: ΔP is up 14 mbar in 18 hours and purity is close to 99.0 %. P-405 is also leaking methanol at its seal.', 'Change over to P-406 now; plan a packing wash of DC-401 in the next campaign break and reduce reflux until then.'], facts: [['ΔP', '46 mbar · max 45', 'bad'], ['P-405 seal', '20 % LEL beside it', 'warn'], ['Losses', '0.8 t of methanol a week']], actions: ['Change to P-406', 'Packing wash'] },
    rows: [[
      { title: 'Recovery by solvent', sub: '% · this month', kind: 'chart', data: cats(['Methanol', 'Toluene', 'Acetone', 'IPA', 'DCM'], [90.2, 93.1, 88.4, 91.6, 84.2]).map(d => ({ ...d, st: d.v < 88 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 1, yDomain: [75, 100], refs: [{ y: 92, label: 'Target 92', color: 'good' }] },
      { title: 'Where solvent is lost', sub: 'kL · this month', kind: 'rows', data: cats(['Vent and condenser', 'Column bottoms', 'Pump seals and flanges', 'Drying', 'Wet cake'], [6.4, 4.1, 2.8, 2.2, 1.6]), unit: 'kL', dec: 1 },
      { title: 'Vapour at the SRP', sub: '% LEL · highest detector · 12 h', kind: 'trend', data: hours(now, 12, { v: { base: 4, drift: 16.5, noise: 0.5, dec: 1, curve: 1.4 } }, 'lel'), unit: '% LEL', dec: 1, yDomain: [0, 45], refs: [{ y: 20, label: 'Alarm 20', color: 'bad' }] }]],
  }),
  'api-utilities': now => ({
    tiles: [{ label: 'Specific energy', value: '114', unit: 'kWh/kg', sub: 'target 105' }, { label: 'Steam per kg', value: '212', unit: 'kg/kg', sub: 'target 198' }, { label: 'Chiller COP', value: '3.4', unit: '', sub: 'design 5.1', st: 'bad' }, { label: 'Brine supply', value: '−15', unit: '°C', sub: '−22 to −10' }, { label: 'Water recovered', value: '91', unit: '%', sub: 'ZLD · min 85' }],
    main: { title: 'Chiller COP', sub: 'CH-601 · 10 days', kind: 'trend', hours: false, data: hours(now, 240, { v: { base: 5.1, drift: -1.7, noise: 0.08, dec: 2 } }, 'cop'), unit: 'COP', dec: 2, yDomain: [2.5, 6], refs: [{ y: 4.2, label: 'Min 4.2', color: 'bad' }] },
    finding: { agent: 'Energy & Utilities Agent', lines: ['CH-601 COP has fallen from 5.1 to 3.4 in 10 days: the condenser approach is 4 °C higher, which points to fouled condenser tubes.', 'Clean the condenser tubes in the Sunday window and check the cooling tower water treatment; saving 48 kW.'], facts: [['Condenser approach', '+4 °C', 'bad'], ['Extra power', '48 kW'], ['Saving', '₹1.1 lakh a week']], actions: ['Tube cleaning', 'Water treatment check'] },
    rows: [[
      { title: 'Energy by area', sub: 'kWh per kg API', kind: 'rows', data: cats(['Chilling and brine', 'Steam (boiler)', 'HVAC', 'Reactors and agitators', 'Drying', 'Solvent recovery'], [31, 28, 22, 12, 11, 10]), unit: 'kWh/kg' },
      { title: 'Steam use', sub: 'kg/h · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 4200, noise: 180, dec: 0 } }, 'stm'), unit: 'kg/h', dec: 0, yDomain: [3000, 5200] },
      { title: 'MEE steam economy', sub: 'kg water per kg steam · 14 days', kind: 'trend', hours: false, data: days(now, 14, { v: { base: 3.6, noise: 0.05, dec: 2 } }, 'mee'), unit: '', dec: 2, yDomain: [2.5, 4.2], refs: [{ y: 3, label: 'Min 3.0', color: 'bad' }] }]],
  }),
});

export default { 'golden-batch': GoldenBatch, 'plant-flow': PlantFlow, 'api-vision': ApiVision, 'drum-inspection': DrumInspection, ...boards };
