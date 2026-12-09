/* Steel (Konark Steel, Rolling Complex): ladle fleet IR, melt shop to bar mill flow, camera wall, billet inspection and boards.
   The original drawings (blast furnace, DRI kiln, pellet plant, induction furnace, rolling mill) stay in steel.jsx. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- ladle fleet ---------------- */
const LADLES = [['L-01', 'At EAF tap', 34, 284], ['L-02', 'Preheating', 12, 0], ['L-03', 'At ladle furnace', 58, 301], ['L-04', 'At caster', 22, 288], ['L-05', 'Relining', 0, 0], ['L-06', 'At caster', 66, 309],
  ['L-07', 'At ladle furnace', 71, null], ['L-08', 'Waiting at LF', 41, 292], ['L-09', 'At EAF tap', 49, 296], ['L-10', 'Slag dump', 27, 279], ['L-11', 'Hot standby', 63, 0], ['L-12', 'Relining', 0, 0]];
function LadleView({ c }) {
  const m = useMimic(); const l7 = m.read('LIR-01', 'shell_max').v ?? 365;
  return <g>
    <Title x={16} y={28}>Ladle fleet · shell temperature by IR at every pass, heats on the lining and where each ladle is</Title>
    {LADLES.map(([id, where, heats, sh], i) => { const x = 12 + (i % 6) * 154, y = 44 + Math.floor(i / 6) * 176; const shell = id === 'L-07' ? l7 : sh; const off = !shell;
      const st = shell > 340 ? 'bad' : shell > 315 ? 'warn' : 'good'; const col = st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD;
      return <g key={id} onClick={() => m.select('LIR-01')} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={146} height={166} rx="8" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: off ? 'var(--m-eq-3)' : col, strokeWidth: off || st === 'good' ? 1 : 1.8 }} />
        <text x={x + 10} y={y + 18} style={{ ...T(11, 700), ...MONO }}>{id}</text><text x={x + 136} y={y + 18} textAnchor="end" style={T(9, 400, MUT)}>{where}</text>
        {/* ladle outline with IR colour bands */}
        <path d={`M${x + 38} ${y + 30} h70 l-8 76 h-54 z`} style={{ fill: off ? '#d7dce1' : 'none', stroke: '#58626c', strokeWidth: 1.5 }} />
        {!off && Array.from({ length: 8 }).map((_, k) => { const t = (id === 'L-07' && k === 2 ? (l7 - 180) / 240 : (shell - 200 + 25 * Math.sin(k + i)) / 260); return <rect key={k} x={x + 40 + k * 0.9} y={y + 32 + k * 9.2} width={66 - k * 1.8} height={9} style={{ fill: ironbow(t) }} />; })}
        {id === 'L-07' && <><rect x={x + 36} y={y + 48} width={74} height={12} rx="2" style={{ fill: 'none', stroke: BAD, strokeWidth: 1.6, strokeDasharray: '3 2' }} /><text x={x + 118} y={y + 57} style={T(8.5, 700, BAD)}>slag</text></>}
        <text x={x + 10} y={y + 126} style={T(9.5, 400, MUT)}>Shell max</text><text x={x + 136} y={y + 126} textAnchor="end" style={{ ...T(11, 700, off ? MUT : col === GOOD ? 'var(--m-text)' : col), ...NUM }}>{off ? '—' : `${nf(shell, 0)} °C`}</text>
        <text x={x + 10} y={y + 144} style={T(9.5, 400, MUT)}>Heats</text><text x={x + 136} y={y + 144} textAnchor="end" style={{ ...T(11, 700, heats > 68 ? WARN_T : 'var(--m-text)'), ...NUM }}>{heats} / 80</text>
        <HBar x={x + 10} y={y + 152} w={126} h={6} f={heats / 80} col={heats > 68 ? WARN : 'var(--m-edge)'} />
      </g>; })}

    <Panel x={12} y={404} w={600} h={344} title="Ladle L-07 · shell at the slag line, heat by heat" sub="°C · last 20 heats · limit 380" />
    {(() => { const n = 20, X0 = 52, W = 530, Y0 = 690, H = 230; const y = v => Y0 - (v - 240) / 160 * H; const s = Array.from({ length: n }, (_, i) => i < 8 ? 286 + 6 * R(`l7${i}`) : 290 + (l7 - 290) * ((i - 8) / 11) ** 1.2 + 4 * (R(`l7${i}`) - 0.5));
      const o = Array.from({ length: n }, (_, i) => 280 + 10 * R(`lo${i}`) + i * 0.6);
      return <g>{[260, 300, 340, 380].map(v => <g key={v}><line x1={X0} y1={y(v)} x2={X0 + W} y2={y(v)} style={{ stroke: v === 380 ? BAD : 'var(--m-eq-3)', strokeDasharray: v === 380 ? '4 3' : '' }} /><text x={X0 - 6} y={y(v) + 3} textAnchor="end" style={{ ...T(8.5, 400, MUT), ...NUM }}>{v}</text></g>)}
        <polyline points={o.map((v, i) => `${X0 + i * W / (n - 1)},${y(v)}`).join(' ')} style={{ fill: 'none', stroke: '#9aa6b2', strokeWidth: 1.6, strokeDasharray: '4 3' }} />
        <polyline points={s.map((v, i) => `${X0 + i * W / (n - 1)},${y(v)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2.2 }} />
        {s.map((v, i) => <circle key={i} cx={X0 + i * W / (n - 1)} cy={y(v)} r="3" style={{ fill: v > 340 ? BAD : 'var(--brand)' }} />)}
        {Array.from({ length: n }).map((_, i) => i % 3 === 0 && <text key={i} x={X0 + i * W / (n - 1)} y={Y0 + 16} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{52 + i}</text>)}
        <text x={X0 + W / 2} y={Y0 + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>heat number on the lining · dashed: fleet median</text></g>; })()}

    <Panel x={624} y={404} w={304} h={344} title="Lining life by ladle" sub="heats · 3 campaigns" />
    {[['L-03', 82, 78, 84], ['L-06', 79, 81, 77], ['L-07', 74, 72, 71], ['L-09', 85, 83, 86], ['L-11', 80, 79, 82]].map(([id, a, b, cnow], i) => { const y = 446 + i * 56; const hot = id === 'L-07';
      return <g key={id}><text x={638} y={y} style={{ ...T(10.5, 700, hot ? BAD : 'var(--m-text)'), ...MONO }}>{id}</text>
        {[a, b, cnow].map((v, k) => <g key={k}><rect x={690 + k * 76} y={y - 12} width={Math.min(70, v * 0.8)} height={14} rx="2" style={{ fill: hot && k === 2 ? BAD : k === 2 ? 'var(--m-edge)' : '#c7cfd8' }} />
          <text x={694 + k * 76} y={y + 16} style={{ ...T(9, 400, MUT), ...NUM }}>{k === 2 ? (hot ? `${v} now` : `${v} now`) : v}</text></g>)}</g>; })}
    <text x={638} y={736} style={T(9.5, 400, MUT)}>L-07 lost 8 heats of life each campaign: long LF arcing</text>

    <LiveTile a="LIR-01" t="shell_max" x={940} y={44} w={160} h={62} label="Hottest ladle shell" sub="L-07 · limit 380 °C" />
    <Tile x={1108} y={44} w={160} h={62} label="Ladles in the fleet" value="9 of 12" unit="" sub="2 relining, 1 preheating" />
    <LiveTile a="LF-01" t="temp" x={940} y={114} w={160} h={62} label="LF steel temperature" sub="°C" />
    <Tile x={1108} y={114} w={160} h={62} label="Avg lining life" value="79" unit="heats" sub="target 82" />
    <EventCard c={c} a="LIR-01" ev="s6" x={940} y={186} w={328} h={300} n={48} />
    <EventCard c={c} a="SCAM-01" ev="s7" x={940} y={496} w={328} h={252} n={48} />
  </g>;
}
function LadleFleet({ c }) { return <Mimic c={c} w={1280} h={760} note="IR scanner at the ladle turret and the LF; ladle tracking from L2"><LadleView c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const MeltFlow = makeFlow({ title: 'Melt shop to bar mill · scrap, EAF, ladle furnace, caster, reheating and stands', note: 'PLC, L2 and EMS values', h: 720,
  zones: [
    { label: 'MELT SHOP', x: 12, y: 44, w: 916, h: 212, units: [{ a: 'SCAM-01', kind: 'conveyor', label: 'Scrap buckets', vals: [['hms_share', 'Heavy melt'], ['bulk_density', 'Density']] }, { a: 'EAF-01', kind: 'furnace', label: 'EAF 60 t', vals: [['kwh_per_t', 'kWh/t'], ['tap_to_tap', 'Tap-to-tap']] }, { a: 'LF-01', kind: 'pot', label: 'Ladle furnace', vals: [['temp', 'Steel'], ['power', 'Power']] }, { a: 'FES-01', kind: 'fan', label: 'Fume extraction', vals: [['dp', 'Bag ΔP'], ['stack_dust', 'Dust']] }] },
    { label: 'CASTING', x: 12, y: 266, w: 916, h: 212, units: [{ a: 'LIR-01', kind: 'pot', label: 'Ladle IR', vals: [['shell_max', 'Shell max'], ['heats', 'Heats']] }, { a: 'CCM-01', kind: 'roll', label: 'Billet caster', vals: [['mould_level', 'Mould level'], ['cast_speed', 'Speed']] }, { a: 'BCAM-01', kind: 'labeller', label: 'Billet camera', vals: [['crack_rate', 'Cracks'], ['rhomb', 'Rhomboidity']] }] },
    { label: 'BAR MILL', x: 12, y: 488, w: 916, h: 212, units: [{ a: 'RHF-01', kind: 'furnace', label: 'Reheating', vals: [['fuel', 'Fuel'], ['discharge_temp', 'Discharge']] }, { a: 'RS-01', kind: 'roll', label: 'Roughing', vals: [['motor_current', 'Current']] }, { a: 'IS-01', kind: 'roll', label: 'Intermediate', vals: [['motor_current', 'Current']] }, { a: 'FS-01', kind: 'roll', label: 'Finishing', vals: [['gearbox_vibration', 'Gearbox']] }, { a: 'TMT-01', kind: 'labeller', label: 'Bar count', vals: [['count_err', 'Count err.']] }] }],
  side: { title: 'Melt shop now', tiles: [['EAF-01', 'kwh_per_t', 'EAF energy', 'target 400 kWh/t'], ['LIR-01', 'shell_max', 'Hottest ladle', 'limit 380 °C'], ['CCM-01', 'mould_level', 'Strand 3 mould level', 'limit 6 mm'], ['FS-01', 'gearbox_vibration', 'FS-01 gearbox', 'limit 7.1 mm/s']], event: 'BCAM-01', eventH: 280,
    notes: ['Every heat is tracked from scrap bucket to bundle tag, so a billet defect or a bend test fail leads back to its heat and strand.'] } });

/* ---------------- cameras ---------------- */
const SteelVision = makeWall({ title: 'Plant vision · scrap grading, ladle IR, tapping, billets, the mill line and bar counting',
  cams: [
    { id: 'SCAM-01', a: 'SCAM-01', t: 'hms_share', scene: 'pour', o: { metal: 'steel' }, title: 'Scrap bucket camera', loc: 'Scrap yard, crane 2', good: 'Mix OK', bad: 'Light mix', det: ['Light scrap 64 %', 'Mix OK'], status: r => `Heavy melt ${nf(r.v, 0)} % · min 35 %` },
    { id: 'LIR-01', a: 'LIR-01', t: 'shell_max', scene: 'thermalShell', o: { at: 0.3 }, title: 'Ladle shell IR', loc: 'Ladle turret', good: 'Shell normal', bad: 'Hot band', det: ['L-07 slag line', 'Shell normal'], status: r => `Hottest ${nf(r.v, 0)} °C · limit 380` },
    { id: 'BCAM-01', a: 'BCAM-01', t: 'crack_rate', scene: 'parts', o: { shape: 'block', colour: '#8b6f5c' }, title: 'Billet surface camera', loc: 'Cooling bed exit', good: 'Billets OK', bad: 'Off-corner crack', det: ['Crack · strand 2', 'Billets OK'], status: r => `Cracks ${nf(r.v, 1)} % · limit 2 %` },
    { id: 'MCAM-01', a: 'MCAM-01', t: 'front_dev', scene: 'belt', o: { colour: '#c4682e' }, title: 'Mill line camera', loc: 'Stands 12–18', good: 'Bar on track', bad: 'Cobble risk', det: ['Front-end bend', 'Bar on track'], status: r => `Front-end ${nf(r.v, 0)} mm · limit 25` },
    { id: 'TMT-01', a: 'TMT-01', t: 'count_err', scene: 'label', o: {}, title: 'Bar counting and tag camera', loc: 'Bundling station', good: 'Count OK', bad: 'Count error', det: ['Count error', 'Tag read 0.99'], status: r => `${nf(r.v, 1)} errors per 1,000 bundles` },
    { id: 'MSH-PPE', scene: 'ppe', o: { zone: true }, title: 'Melt shop floor camera', loc: 'EAF platform', good: 'Zone clear', bad: 'Person in zone', det: ['Person in tapping zone', 'Zone clear'], status: () => 'No one in the tapping zone during taps this shift' },
  ] });
const BilletInspection = makeInspect({ title: 'Billet surface camera · cracks, pinholes and shape at the cooling bed',
  cam: { id: 'BCAM-01', a: 'BCAM-01', t: 'crack_rate', scene: 'parts', o: { shape: 'block', colour: '#8b6f5c' }, force: 'bad', title: 'Billet surface camera', loc: 'Cooling bed exit · 4 strands', good: 'Billets OK', bad: 'Off-corner crack', det: ['Off-corner crack 0.88', 'Billet OK 0.96'] },
  tiles: [['BCAM-01', 'crack_rate', 'Billets with cracks', 'limit 2 %'], ['BCAM-01', 'pinhole', 'Pinholes', 'per 100 billets'], ['BCAM-01', 'rhomb', 'Rhomboidity', 'limit 6 mm'], ['CCM-01', 'cast_speed', 'Casting speed', 'm/min']],
  defects: [['Off-corner crack', 46, 84], ['Longitudinal crack', 18], ['Pinholes', 9], ['Rhomboidity', 6], ['Bulging', 3]],
  decision: ['Accept · to the billet yard', 'Divert · grinding bay, strand 2'],
  stats: [['Billets this shift', ['1,140', '', '4 strands']], ['With cracks', ['1.9', '%', 'limit 2 %', 'warn']], ['From strand 2', ['84', '%', 'of the cracks', 'bad']], ['Strand 2 mould', ['612', 'heats', 'change at 550', 'bad']], ['Frame to tag', ['0.3', 's', '']]],
  how: ['Cameras on all four faces look at every billet as it leaves the cooling bed.', 'The model finds cracks, pinholes and bulges, and measures the diagonals for rhomboidity.', 'Each billet carries its heat and strand from L2 tracking, so a defect pattern points to one mould.', 'Cracked billets are tagged for the grinding bay before they reach the reheating furnace.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'melt-shop-board': now => ({
    tiles: [{ label: 'Heats today', value: '24', unit: '', sub: 'plan 26', st: 'warn' }, { label: 'EAF energy', value: '423', unit: 'kWh/t', sub: 'target 400', st: 'warn' }, { label: 'Tap-to-tap', value: '55', unit: 'min', sub: 'target 50' }, { label: 'Electrodes', value: '1.62', unit: 'kg/t', sub: 'target 1.5' }, { label: 'Heavy melt in charge', value: '36', unit: '%', sub: 'min 40', st: 'warn' }],
    main: { title: 'EAF energy per heat and heavy melting scrap', sub: 'last 3 days', legend: [['kWh/t', 'main', 1], ['Heavy melt % × 10', 'soft', 1]], kind: 'trend', data: hours(now, 72, { a: { base: 409, drift: 14, noise: 4, dec: 0 }, b: { base: 420, drift: -60, noise: 8, dec: 0 } }, 'eaf'), unit: 'kWh/t', dec: 0, yDomain: [340, 450], refs: [{ y: 400, label: 'Target 400', color: 'good' }], series: [{ key: 'a', name: 'kWh/t' }, { key: 'b', name: 'Heavy melt × 10', color: 'soft' }] },
    finding: { agent: 'Energy Agent', lines: ['The scrap mix is lighter: heavy melting scrap fell from 42 to 36 % of the charge, and energy rose 14 kWh/t with a third bucket on one heat in four.', 'Blend each bucket to at least 40 % heavy melt; the crane loading pattern by bay is ready to approve.'], facts: [['Bulk density', '0.78 → 0.70 t/m³', 'warn'], ['Third bucket', '1 heat in 4'], ['Cost', '₹4.1 lakh a day']], actions: ['Approve loading pattern', 'Move light scrap to bay 3'] },
    rows: [[
      { title: 'Energy by scrap mix', sub: 'kWh/t · last 60 heats', kind: 'chart', data: cats(['< 36 %', '36–39 %', '39–42 %', '42–45 %', '> 45 %'], [431, 421, 410, 402, 396]).map((d, i) => ({ ...d, st: i < 2 ? 'warn' : undefined })), colorBy: true, unit: 'kWh/t', dec: 0, yDomain: [370, 440] },
      { title: 'Tap-to-tap losses', sub: 'minutes per heat over target', kind: 'rows', data: cats(['Third bucket charge', 'Waiting for ladle', 'Electrode addition', 'Fettling', 'Power-off delays'], [2.1, 1.4, 0.8, 0.6, 0.4]), unit: 'min', dec: 1 },
      { title: 'Ladle shells', sub: '°C · hottest pass today', kind: 'chart', data: cats(['L-01', 'L-03', 'L-04', 'L-06', 'L-07', 'L-08', 'L-09', 'L-10'], [284, 301, 288, 309, 365, 292, 296, 279]).map(d => ({ ...d, st: d.v > 340 ? 'bad' : undefined })), colorBy: true, unit: '°C', dec: 0, refs: [{ y: 380, label: 'Limit 380', color: 'bad' }] }]],
  }),
  'mill-yield': now => ({
    tiles: [{ label: 'Mill yield', value: '96.6', unit: '%', sub: 'target 97.2' }, { label: 'Cobbles', value: '0.9', unit: 'per 1,000 t', sub: 'target 0.6' }, { label: 'Billet cracks', value: '1.9', unit: '%', sub: 'limit 2 %', st: 'warn' }, { label: 'Mill utilisation', value: '84.5', unit: '%', sub: 'target 88' }, { label: 'Bundles today', value: '1,920', unit: '', sub: 'TMT Fe 550D' }],
    main: { title: 'Billet cracks by strand', sub: '% of billets · 48 h', legend: [['Strand 2', 'main', 1], ['Other strands', 'soft', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 0.7, drift: 5.2, noise: 0.2, dec: 1, curve: 1.6 }, b: { base: 0.5, noise: 0.1, dec: 1 } }, 'bcr'), unit: '%', dec: 1, yDomain: [0, 7], refs: [{ y: 2, label: 'Plant limit 2 %', color: 'bad' }], series: [{ key: 'a', name: 'Strand 2' }, { key: 'b', name: 'Other strands', color: 'soft' }] },
    finding: { agent: 'Quality Agent', lines: ['84 % of the cracked billets come from strand 2, whose mould tube is 62 heats past its change and has lost its taper.', 'Change the strand 2 mould at the next tundish change, cut its speed 0.1 m/min, and grind its billets until then.'], facts: [['Strand 2 mould', '612 heats · change at 550', 'bad'], ['Mould ΔT', '−0.8 °C against others', 'warn'], ['Cost', '₹84,000 a shift']], actions: ['Mould change', 'Speed −0.1 m/min', 'Grinding bay'] },
    rows: [[
      { title: 'Yield losses', sub: 't · this week', kind: 'rows', data: cats(['Crop ends', 'Cobbles', 'Scale loss', 'Billet rejects', 'Short bars', 'Bend test fails'], [312, 118, 284, 96, 64, 18]), unit: 't' },
      { title: 'Cobbles by stand', sub: 'last 30 days', kind: 'chart', data: cats(['RS', 'IS 7', 'IS 9', 'FS 14', 'FS 16', 'FS 18'], [2, 3, 1, 5, 2, 1]), unit: 'cobbles', dec: 0 },
      { title: 'Yield by section', sub: '% · last 30 days', kind: 'chart', data: cats(['8 mm', '10 mm', '12 mm', '16 mm', '20 mm', '25 mm', '32 mm'], [95.4, 96.1, 96.8, 97.2, 97.4, 97.1, 96.9]), unit: '%', dec: 1, yDomain: [94, 98] }]],
  }),
  'ironmaking-board': now => ({
    tiles: [{ label: 'Hot metal', value: '1,180', unit: 't/day', sub: 'BF 450 m³' }, { label: 'Coke rate', value: '468', unit: 'kg/thm', sub: 'target 455' }, { label: 'PCI rate', value: '150', unit: 'kg/thm', sub: 'target 160' }, { label: 'DRI output', value: '498', unit: 't/day', sub: 'rated 500' }, { label: 'Pellet CCS', value: '254', unit: 'kg/pellet', sub: 'min 240' }],
    main: { title: 'Blast furnace fuel rate', sub: 'kg per tonne of hot metal · 30 days', legend: [['Coke', 'main', 1], ['PCI', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 472, drift: -4, noise: 3, dec: 0 }, b: { base: 146, drift: 4, noise: 2, dec: 0 } }, 'bff'), unit: 'kg/thm', dec: 0, series: [{ key: 'a', name: 'Coke' }, { key: 'b', name: 'PCI', color: 'soft' }] },
    finding: { agent: 'Energy Agent', lines: ['PCI rate is 10 kg/thm under target because conveying pressure dips on lance 7; coke is making up the difference.', 'Clean the lance 7 nozzle and raise PCI to 160 kg/thm; worth 8 kg/thm of coke, about ₹3.4 lakh a day.'], facts: [['Lance 7', 'pressure dips 4 a shift', 'warn'], ['Coke saving', '8 kg/thm'], ['Hot metal Si', '0.55 %']], actions: ['Clean lance 7', 'PCI to 160'] },
    rows: [[
      { title: 'DRI kiln temperatures', sub: '°C · zone 1 to 9', kind: 'chart', data: cats(['Z1', 'Z3', 'Z5', 'Z7', 'Z9'], [820, 930, 1010, 1040, 1030]), unit: '°C', dec: 0, yDomain: [700, 1100] },
      { title: 'Pellet quality', sub: 'last 10 shifts · kg/pellet', kind: 'trend', hours: false, data: days(now, 10, { v: { base: 254, noise: 5, dec: 0 } }, 'ccs'), unit: 'kg', dec: 0, yDomain: [220, 280], refs: [{ y: 240, label: 'Min 240', color: 'bad' }] },
      { title: 'Hearth thermocouples', sub: '°C · hottest by tuyere', kind: 'chart', data: cats(['T2', 'T4', 'T6', 'T8', 'T10', 'T12', 'T14', 'T16'], [362, 371, 380, 368, 355, 360, 374, 366]), unit: '°C', dec: 0, refs: [{ y: 500, label: 'Limit 500', color: 'bad' }] }]],
  }),
  'steel-energy': now => ({
    tiles: [{ label: 'Power per tonne', value: '612', unit: 'kWh/t', sub: 'liquid steel to bar' }, { label: 'Reheating fuel', value: '1.41', unit: 'GJ/t', sub: 'target 1.25', st: 'warn' }, { label: 'WHR power', value: '6.8', unit: 'MW', sub: 'DRI boiler' }, { label: 'Max demand', value: '96.2', unit: 'MVA', sub: 'contract 100', st: 'warn' }, { label: 'Energy cost', value: '₹3,890', unit: '/t', sub: '+₹125 against budget' }],
    main: { title: 'Plant demand', sub: 'MVA · 48 h', kind: 'trend', data: hours(now, 48, { v: { base: 88, noise: 4, dec: 1 } }, 'dem'), unit: 'MVA', dec: 1, yDomain: [60, 110], refs: [{ y: 100, label: 'Contract 100', color: 'bad' }] },
    finding: { agent: 'Energy Agent', lines: ['The EAF and the induction furnace overlap at full power three times a shift, taking demand within 4 MVA of the contract.', 'Stagger the IF melt start by 6 minutes after EAF bore-in; the scheduler can do it with no loss of heats.'], facts: [['Peaks this week', '11 above 95 MVA', 'warn'], ['Penalty risk', '₹18 lakh a month'], ['Reheating O₂', '3.6 %', 'warn']], actions: ['Stagger IF start', 'Fix furnace pressure'] },
    rows: [[
      { title: 'Energy by area', sub: 'MWh · today', kind: 'rows', data: cats(['EAF', 'Induction furnace', 'Ladle furnace', 'Bar mill', 'Fume extraction', 'Utilities'], [1480, 520, 210, 390, 60, 140]), unit: 'MWh' },
      { title: 'Reheating fuel', sub: 'GJ/t · 14 days', kind: 'trend', hours: false, data: days(now, 14, { v: { base: 1.31, drift: 0.1, noise: 0.01, dec: 2 } }, 'rhf'), unit: 'GJ/t', dec: 2, yDomain: [1.1, 1.5], refs: [{ y: 1.25, label: 'Target 1.25', color: 'good' }] },
      { title: 'Fume extraction', sub: 'bag house ΔP · mmWC · 7 days', kind: 'trend', hours: false, data: days(now, 7, { v: { base: 138, noise: 4, dec: 0 } }, 'fes'), unit: 'mmWC', dec: 0, yDomain: [100, 220], refs: [{ y: 200, label: 'Max 200', color: 'bad' }] }]],
  }),
});

export default { 'ladle-fleet': LadleFleet, 'melt-flow': MeltFlow, 'steel-vision': SteelVision, 'billet-inspection': BilletInspection, ...boards };
