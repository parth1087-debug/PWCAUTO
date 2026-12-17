/* Cement (Aravali Cement, Unit 2): kiln shell scanner, plant flow, coal mill safety, camera wall, bag inspection and boards.
   The original kiln-line and mill-circuit drawings stay in cement.jsx. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- kiln shell scanner ---------------- */
const L = 64; /* kiln length, m */
const shell = (x, peak, seed) => 245 + 40 * Math.exp(-((x - 14) ** 2) / 60) + (peak - 285) * Math.exp(-((x - 38) ** 2) / 8) + 30 * Math.exp(-((x - 38) ** 2) / 90) - 1.1 * x * 0.4 + 8 * (R(`${seed}${x}`) - 0.5);
function ScannerView({ c }) {
  const m = useMimic(); const peak = m.read('KL-01', 'shell_temp').v ?? 352; const now = Array.from({ length: L + 1 }, (_, x) => shell(x, peak, 'n')); const old = Array.from({ length: L + 1 }, (_, x) => shell(x, 305, 'o'));
  const X0 = 40, W = 860, sx = x => X0 + x / L * W; const Y0 = 400, H = 150, sy = v => Y0 - (v - 180) / 220 * H;
  const zones = [[0, 12, 'Inlet · calcining'], [12, 30, 'Transition'], [30, 50, 'Burning zone'], [50, 64, 'Cooling']];
  return <g>
    <Title x={16} y={28}>Kiln shell scanner · 64 m kiln, shell temperature along its length, coating and the hot spot at 38 m</Title>
    <Panel x={12} y={44} w={916} h={176} title="Kiln shell · now" sub="scanner every 8 s · colour is shell temperature" />
    <g>{Array.from({ length: L }).map((_, x) => <rect key={x} x={sx(x)} y={92} width={W / L + 0.5} height={78} style={{ fill: ironbow((now[x] - 180) / 240) }} />)}
      <rect x={X0} y={92} width={W} height={78} rx="10" style={{ fill: 'none', stroke: '#00000055' }} />
      {[1, 2].map(k => <rect key={k} x={sx(k === 1 ? 20 : 46) - 6} y={86} width={12} height={90} rx="2" style={{ fill: '#58626c' }} />)}
      <rect x={sx(36)} y={88} width={sx(40) - sx(36)} height={86} rx="3" style={{ fill: 'none', stroke: peak > 340 ? BAD : WARN, strokeWidth: 2, strokeDasharray: '4 2' }} />
      <text x={sx(38)} y={196} textAnchor="middle" style={T(10, 700, peak > 340 ? BAD : WARN_T)}>{nf(peak, 0)} °C at 38 m</text>
      <text x={X0 - 6} y={136} textAnchor="end" style={T(9, 400, MUT)}>Inlet</text><text x={X0 + W + 6} y={136} style={T(9, 400, MUT)}>Hood</text>
      {zones.map(([a, b, l]) => <text key={l} x={(sx(a) + sx(b)) / 2} y={82} textAnchor="middle" style={T(9.5, 400, MUT)}>{l}</text>)}
      {[20, 46].map(t => <text key={t} x={sx(t)} y={212} textAnchor="middle" style={T(9, 400, MUT)}>tyre {t === 20 ? 1 : 2}</text>)}</g>

    <Panel x={12} y={232} w={916} h={196} title="Shell temperature along the kiln" sub="°C · now against 10 days ago · limit 380" />
    {[200, 300, 380].map(v => <g key={v}><line x1={X0} y1={sy(v)} x2={X0 + W} y2={sy(v)} style={{ stroke: v === 380 ? BAD : 'var(--m-eq-3)', strokeDasharray: v === 380 ? '4 3' : '' }} /><text x={X0 - 6} y={sy(v) + 3} textAnchor="end" style={{ ...T(8.5, 400, MUT), ...NUM }}>{v}</text></g>)}
    <polyline points={old.map((v, x) => `${sx(x)},${sy(v)}`).join(' ')} style={{ fill: 'none', stroke: '#9aa6b2', strokeWidth: 1.6, strokeDasharray: '4 3' }} />
    <polyline points={now.map((v, x) => `${sx(x)},${sy(v)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2.2 }} />
    {[0, 8, 16, 24, 32, 40, 48, 56, 64].map(x => <text key={x} x={sx(x)} y={Y0 + 16} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{x} m</text>)}
    <text x={X0 + W} y={sy(old[60]) - 8} textAnchor="end" style={T(9.5, 700, '#7a8a99')}>10 days ago</text>

    <Panel x={12} y={440} w={452} h={300} title="Coating and refractory by position" sub="estimated coating mm · last 10 days" />
    {[[30, 'b'], [34, 'b'], [36, 'w'], [38, 'x'], [40, 'w'], [42, 'b'], [44, 'b']].map(([pos, s], i) => { const days10 = Array.from({ length: 10 }, (_, d) => { const base = s === 'x' ? 160 - d * 13 : s === 'w' ? 170 - d * 6 : 185 + 10 * (R(`ct${pos}${d}`) - 0.5); return Math.max(20, base); });
      const y = 480 + i * 34; return <g key={pos}><text x={26} y={y + 12} style={{ ...T(10, s === 'x' ? 700 : 400, s === 'x' ? BAD : 'var(--m-text)'), ...NUM }}>{pos} m</text>
        {days10.map((v, d) => <rect key={d} x={76 + d * 30} y={y} width={27} height={18} rx="2" style={{ fill: v < 60 ? BAD : v < 110 ? WARN : `rgba(47,158,91,${0.25 + v / 400})` }} />)}
        <text x={448} y={y + 13} textAnchor="end" style={{ ...T(10, 700, s === 'x' ? BAD : 'var(--m-text)'), ...NUM }}>{nf(days10[9], 0)} mm</text></g>; })}
    <text x={76} y={732} style={T(9.5, 400, MUT)}>10 days ago → today · coating below 60 mm leaves the brick exposed</text>

    <Panel x={476} y={440} w={452} h={300} title="What the agent links to the hot spot" sub="burning zone camera, burner and feed" />
    {[['KCAM-01', 'flame_len', 'Flame length', ' m', 1], ['KCAM-01', 'coating_idx', 'Coating index', ' %', 0], ['KL-01', 'burning_zone', 'Burning zone', ' °C', 0], ['KL-01', 'torque', 'Kiln drive torque', ' %', 1], ['KL-01', 'free_lime', 'Free lime', ' %', 2], ['CL-01', 'clinker_temp', 'Clinker out of cooler', ' °C', 0]].map(([a, t, l, u, d], i) => { const r = m.read(a, t);
      return <g key={t} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={492} y={486 + i * 34} style={T(10.5, 400)}>{l}</text><text x={630} y={486 + i * 34} style={{ ...T(9, 400, MUT), ...MONO }}>{a}</text>
        <text x={912} y={486 + i * 34} textAnchor="end" style={{ ...T(12, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, d)}{u}</text>
        <line x1={492} y1={494 + i * 34} x2={912} y2={494 + i * 34} style={{ stroke: 'var(--m-eq-2)' }} /></g>; })}
    <text x={492} y={700} style={T(10, 700)}>A short, flaring flame since the burner change is wearing the coating at 38 m.</text>
    <text x={492} y={718} style={T(10, 400, MUT)}>Lengthen the flame, then watch 38 m on the scanner for 48 h.</text>

    <LiveTile a="KL-01" t="shell_temp" x={940} y={44} w={160} h={62} label="Hottest shell" sub="limit 380 °C" />
    <Tile x={1108} y={44} w={160} h={62} label="Hot spot at" value="38" unit="m" sub="burning zone, after tyre 1" st="warn" />
    <LiveTile a="KCAM-01" t="flame_len" x={940} y={114} w={160} h={62} label="Flame length" sub="16–28 m" />
    <Tile x={1108} y={114} w={160} h={62} label="Shell fans on" value="6 of 8" unit="" sub="zone 34–42 m" />
    <EventCard c={c} a="KL-01" ev="c3" x={940} y={186} w={328} h={270} n={48} />
    <EventCard c={c} a="CCAM-01" ev="c7" x={940} y={466} w={328} h={274} n={48} />
  </g>;
}
function Scanner({ c }) { return <Mimic c={c} w={1280} h={752} note="shell scanner and burning zone camera every 8 s; kiln values from the DCS"><ScannerView c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Plant flow · limestone to bagged cement', note: 'DCS, PLC and EMS values', h: 720,
  zones: [
    { label: 'RAW MATERIALS AND RAW GRINDING', x: 12, y: 44, w: 916, h: 212, units: [{ a: 'CR-01', kind: 'mill', label: 'Limestone crusher', vals: [['throughput', 'Throughput'], ['vibration', 'Vibration']] }, { a: 'BC-03', kind: 'conveyor', label: 'Belt to stacker', vals: [['load', 'Load'], ['tracking', 'Tracking']] }, { a: 'RM-01', kind: 'mill', label: 'Raw mill (VRM)', vals: [['feed', 'Feed'], ['residue', 'Residue']] }, { a: 'RMF-01', kind: 'fan', label: 'Raw mill fan', vals: [['vibration', 'Vibration']] }] },
    { label: 'PYROPROCESSING', x: 12, y: 266, w: 916, h: 212, units: [{ a: 'PH-01', kind: 'cyclone', label: 'Preheater', vals: [['jam_index', 'S2 jam risk'], ['ph_exit_temp', 'PH exit']] }, { a: 'KL-01', kind: 'drum', label: 'Rotary kiln', vals: [['feed', 'Kiln feed'], ['fcao_pred', 'Free lime']] }, { a: 'CL-01', kind: 'conveyor', label: 'Grate cooler', vals: [['clinker_temp', 'Clinker out']] }, { a: 'CML-01', kind: 'mill', label: 'Coal mill', vals: [['co_ppm', 'CO'], ['outlet_temp', 'Outlet']] }, { a: 'WHR-01', kind: 'boiler', label: 'WHR plant', vals: [['power_mw', 'Power']] }] },
    { label: 'CEMENT GRINDING AND DISPATCH', x: 12, y: 488, w: 916, h: 212, units: [{ a: 'CM-01', kind: 'mill', label: 'Cement mill 1', vals: [['feed', 'Feed'], ['blaine', 'Blaine']] }, { a: 'CM-02', kind: 'mill', label: 'Cement mill 2', vals: [['feed', 'Feed'], ['bearing_temp', 'Bearing']] }, { a: 'PK-01', kind: 'packer', label: 'Packer 1', vals: [['bags', 'Bags/h']] }, { a: 'PK-02', kind: 'packer', label: 'Packer 2', vals: [['bags', 'Bags/h'], ['weight_sd', 'Weight SD']] }] }],
  side: { title: 'Plant now', tiles: [['PH-01', 'jam_index', 'String 2 jam risk', 'warning 50 · critical 75'], ['CML-01', 'co_ppm', 'Coal mill CO', 'alarm 500 ppm'], ['KL-01', 'shell_temp', 'Kiln shell max', 'limit 380 °C'], ['WHR-01', 'power_mw', 'WHR power', 'min 7 MW']], event: 'CML-01', eventH: 280,
    notes: ['The cyclone, coal mill and cooler alerts all sit on the kiln line; the agent ranks them by risk to the kiln run.'] } });
const CoalMill = makeFlow({ title: 'Coal mill and firing · CO, temperatures and inerting', note: 'DCS values and the CO analyser',
  zones: [
    { label: 'COAL GRINDING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'CML-01', kind: 'mill', label: 'Coal VRM', vals: [['feed', 'Coal feed'], ['outlet_temp', 'Outlet temp'], ['power', 'Power']] }, { a: 'CML-01', kind: 'vessel', label: 'Bag filter', vals: [['co_ppm', 'CO at outlet']] }, { a: 'AFR-01', kind: 'conveyor', label: 'AFR feeding', vals: [['afr_feed', 'AFR feed'], ['tsr', 'TSR']] }] },
    { label: 'FIRING AND EMISSIONS', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'KL-01', kind: 'furnace', label: 'Kiln burner', vals: [['burning_zone', 'Burning zone'], ['feed', 'Kiln feed']] }, { a: 'KCAM-01', kind: 'labeller', label: 'Flame camera', vals: [['flame_len', 'Flame length']] }, { a: 'ID-01', kind: 'fan', label: 'Kiln ID fan', vals: [['speed', 'Speed'], ['power', 'Power']] }, { a: 'CEMS-01', kind: 'column', label: 'Stack CEMS', vals: [['dust', 'Dust'], ['nox', 'NOx']] }] }],
  side: { title: 'Coal mill safety', tiles: [['CML-01', 'co_ppm', 'CO at bag filter', 'alarm 500 · inert 800 ppm'], ['CML-01', 'outlet_temp', 'Mill outlet', 'max 85 °C'], ['AFR-01', 'tsr', 'Thermal substitution', 'golden 11.6 %'], ['CEMS-01', 'dust', 'Stack dust', 'limit 30 mg/Nm³']], event: 'CML-01', eventH: 270,
    notes: ['CO₂ inerting is armed; it starts by itself at 800 ppm CO or 95 °C at the outlet.'] } });

/* ---------------- cameras ---------------- */
const CementVision = makeWall({ title: 'Plant vision · burning zone, kiln shell, cooler, belts, packer and the stack',
  cams: [
    { id: 'KCAM-01', a: 'KCAM-01', t: 'flame_len', scene: 'flame', o: {}, title: 'Burning zone camera', loc: 'Kiln hood', good: 'Flame steady', bad: 'Short flame', det: ['Short, flaring flame', 'Flame steady'], status: r => `Flame ${nf(r.v, 1)} m · 16–28 m` },
    { id: 'SCAN-01', a: 'KL-01', t: 'shell_temp', scene: 'thermalShell', o: { at: 0.59 }, title: 'Kiln shell scanner', loc: 'Kiln, 0–64 m', good: 'Shell normal', bad: 'Hot spot', det: ['Hot spot 38 m', 'Shell normal'], status: r => `Hottest ${nf(r.v, 0)} °C · limit 380` },
    { id: 'CCAM-01', a: 'CCAM-01', t: 'red_river', scene: 'thermalGrid', o: { rows: 3, cols: 8, hot: [[1, 1]], warm: [[1, 2], [0, 1], [2, 1]] }, title: 'Cooler inlet camera', loc: 'Grate cooler, inlet', good: 'Bed even', bad: 'Red river', det: ['Red river · left side', 'Bed even'], status: r => `Red river index ${nf(r.v, 0)} % · limit 25` },
    { id: 'BC-03', a: 'BC-03', t: 'tracking', scene: 'belt', o: { colour: '#8a8178' }, title: 'Limestone belt camera', loc: 'BC-03 to the stacker', good: 'Belt clear', bad: 'Boulder', det: ['Boulder on the belt', 'Belt clear'], status: r => `Tracking ${nf(r.v, 0)} mm · limit 30` },
    { id: 'BCAM-01', a: 'BCAM-01', t: 'bursts', scene: 'parts', o: { shape: 'bag', colour: '#d8cfc0', mark: '50 kg' }, title: 'Packer 2 and loader camera', loc: 'PK-02 · truck loader 3', good: 'Bags OK', bad: 'Burst bag', det: ['Burst bag 0.91', 'Bags OK'], status: r => `${nf(r.v, 1)} bursts per 1,000 · limit 5` },
    { id: 'STK-01', a: 'CEMS-01', t: 'dust', scene: 'smoke', o: { kind: 'stack' }, title: 'Kiln stack camera', loc: 'Main stack, 120 m', good: 'Plume clear', bad: 'Dark plume', det: ['Dark plume', 'Plume clear'], status: r => `Dust ${nf(r.v, 0)} mg/Nm³ · limit 30` },
  ] });
const BagInspection = makeInspect({ title: 'Packer camera · burst bags, spout and spillage on packer 2',
  cam: { id: 'BCAM-01', a: 'BCAM-01', t: 'bursts', scene: 'parts', o: { shape: 'bag', colour: '#d8cfc0', mark: '50 kg' }, force: 'bad', title: 'Packer 2 discharge belt', loc: 'PK-02 · 2,350 bags an hour', good: 'Bags OK', bad: 'Burst bag', det: ['Burst bag 0.91', 'Bags OK 0.97'] },
  tiles: [['BCAM-01', 'bursts', 'Burst bags', 'limit 5 per 1,000'], ['BCAM-01', 'spill', 'Spillage at the loader', 'limit 120 kg/h'], ['PK-02', 'weight_sd', 'Bag weight SD', 'kg'], ['BCAM-01', 'ppe_viol', 'PPE misses at loading', 'limit 4 a shift']],
  defects: [['Burst at the valve', 186, 62], ['Side seam split', 54], ['Under-filled bag', 31], ['Wet or torn bag', 12], ['Print missing', 6]],
  decision: ['Accept · to the truck loader', 'Reject · burst bag, divert to the re-bagging hopper'],
  stats: [['Bags this shift', ['18,700', '', 'packer 2']], ['Burst', ['4.9', 'per 1,000', 'limit 5', 'warn']], ['From spout 6', ['62', '%', 'of the bursts', 'bad']], ['Cement lost', ['3.1', 't', 'this shift']], ['Frame to divert', ['0.2', 's', '']]],
  how: ['A camera over the discharge belt looks at every bag as it leaves the packer.', 'The model finds burst valves, split seams, torn paper and cement dust on the bag.', 'Each bag is matched to its spout from the packer rotation, so a bad spout shows in minutes.', 'Burst bags are diverted to the re-bagging hopper before they reach the truck.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'kiln-stability': now => ({
    tiles: [{ label: 'Kiln feed', value: '483', unit: 't/h', sub: 'band 8 · 480–500 t/h' }, { label: 'Free lime, predicted', value: '1.45', unit: '%', sub: '0.8–1.5', st: 'warn' }, { label: 'Kiln stops this month', value: '2', unit: '', sub: 'target 2' }, { label: 'String 2 jam risk', value: '61', unit: '%', sub: 'stage 4 · 35 min to jam', st: 'bad' }, { label: 'SHC', value: '780', unit: 'kcal/kg', sub: 'golden 768', st: 'warn' }],
    main: { title: 'Free lime and kiln torque', sub: '48 h', legend: [['Free lime %', 'main', 1], ['Torque ÷ 50', 'soft', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 1.15, drift: 0.3, noise: 0.05, dec: 2, curve: 1.4 }, b: { base: 1.24, drift: -0.06, noise: 0.02, dec: 2 } }, 'kst'), unit: '%', dec: 2, yDomain: [0.6, 1.8], refs: [{ y: 1.5, label: 'Max 1.5', color: 'bad' }], series: [{ key: 'a', name: 'Free lime' }, { key: 'b', name: 'Torque ÷ 50', color: 'soft' }] },
    finding: { agent: 'Process Agent', lines: ['Free lime is rising with the new limestone bench (LSF 99.4), and string 2 stage 4 jam risk is 61 % with high hot meal chlorine.', 'Approve the feeder correction. Cut kiln feed 5 % for 30 min and set the stage 4 air cannons to a 6-min cycle.'], facts: [['LSF', '99.4 · target 97.5', 'warn'], ['Stage 4 draft', '−28 → −21 mbar', 'bad'], ['Last jam', '14 Aug · 19 h stop']], actions: ['Approve feeder change', 'Air cannons 6 min'] },
    rows: [[
      { title: 'Preheater drafts · string 2', sub: 'mbar · now', kind: 'chart', data: cats(['C1', 'C2', 'C3', 'C4', 'C5'], [-52, -44, -36, -21, -16]).map((d, i) => ({ ...d, v: -d.v, st: i === 3 ? 'bad' : undefined })), colorBy: true, unit: 'mbar (−)', dec: 0 },
      { title: 'Kiln stops by cause', sub: 'last 12 months', kind: 'rows', data: cats(['Cyclone jam', 'Coal mill trip', 'ID fan trip', 'Refractory', 'Power dip', 'Cooler'], [6, 4, 3, 2, 2, 1]), unit: 'stops' },
      { title: 'Raw mix moduli', sub: 'hourly · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 97.6, drift: 1.8, noise: 0.3, dec: 1 } }, 'lsf'), unit: 'LSF', dec: 1, yDomain: [94, 102], refs: [{ y: 98.5, label: 'Max 98.5', color: 'bad' }] }]],
  }),
  'heat-power': now => ({
    tiles: [{ label: 'SHC', value: '780', unit: 'kcal/kg clk', sub: 'golden 768', st: 'warn' }, { label: 'Specific power', value: '74.2', unit: 'kWh/t', sub: 'target 72' }, { label: 'WHRS generation', value: '9.2', unit: 'MW', sub: 'possible 10.3 MW', st: 'warn' }, { label: 'Thermal substitution', value: '11.0', unit: '%', sub: 'golden 11.6 · plan 13', st: 'warn' }, { label: 'CO₂ per tonne', value: '598', unit: 'kg/t', sub: '612 before go-live' }],
    main: { title: 'Specific heat consumption (SHC)', sub: 'kcal/kg clinker · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 788, drift: -14, noise: 3, ramp: [0.9, 10], dec: 0 } }, 'shc'), unit: 'kcal/kg', dec: 0, yDomain: [745, 800], bands: [{ y1: 754, y2: 781, color: '#2f9e5b', opacity: 0.08 }], refs: [{ y: 768, label: 'Golden 768', color: 'good' }] },
    finding: { agent: 'Energy Agent', lines: ['SHC is 12 kcal/kg over the golden 768: preheater exit +18 kcal/kg and the cooler +12 against the best runs, as the red river cools secondary and tertiary air.', 'Cooler first, then kiln speed 3.27 → 3.81 rpm and steady AFR at 14.7 t/h. Worth about ₹1.5 lakh a day.'], facts: [['Secondary air', '1,075 °C · golden 1,113', 'warn'], ['PH exit', '404 °C · golden 370'], ['TSR', '11.0 % · golden 11.6 %']], actions: ['Open kiln optimisation', 'Seal plates in stop'] },
    rows: [[
      { title: 'Heat over the best runs', sub: 'kcal/kg clinker', kind: 'rows', data: cats(['Preheater exit gas', 'Secondary air', 'Tertiary air'], [18, 6, 6]), unit: 'kcal/kg' },
      { title: 'Power by section', sub: 'kWh per tonne of cement', kind: 'chart', data: cats(['Crushing', 'Raw mill', 'Kiln and fans', 'Coal mill', 'Cement mills', 'Packing', 'Utilities'], [1.8, 17.6, 15.2, 3.4, 30.1, 1.6, 4.5]), unit: 'kWh/t', dec: 1 },
      { title: 'WHRS generation', sub: 'MW · 7 days · possible 10.3', kind: 'trend', hours: false, data: days(now, 7, { v: { base: 10.1, drift: -0.9, noise: 0.08, dec: 1 } }, 'whr'), unit: 'MW', dec: 1, yDomain: [6, 12], refs: [{ y: 10.3, label: 'Possible 10.3', color: 'good' }] }]],
  }),
  'mill-performance': now => ({
    tiles: [{ label: 'CM-1 output', value: '165', unit: 't/h', sub: 'rated 170' }, { label: 'CM-2 output', value: '152', unit: 't/h', sub: 'held back · bearing', st: 'warn' }, { label: 'Blaine', value: '3,150', unit: 'cm²/g', sub: '3,000–3,300' }, { label: 'Mill kWh/t', value: '30.1', unit: '', sub: 'target 29' }, { label: '28-day strength SD', value: '1.4', unit: 'MPa', sub: 'target 1.2' }],
    main: { title: 'Cement mill 2 main bearing', sub: '°C · 7 days', legend: [['Bearing °C', 'main', 1], ['Lube oil bar × 20', 'soft', 1]], kind: 'trend', hours: false, data: hours(now, 168, { a: { base: 62, drift: 16, noise: 0.5, dec: 1, curve: 1.2 }, b: { base: 52, drift: -6, noise: 0.3, dec: 1 } }, 'cm2'), unit: '°C', dec: 1, yDomain: [40, 90], refs: [{ y: 80, label: 'Alarm 80', color: 'bad' }], series: [{ key: 'a', name: 'Bearing' }, { key: 'b', name: 'Lube oil × 20', color: 'soft' }] },
    finding: { agent: 'Asset Health Agent', lines: ['The CM-2 main bearing is 16 °C hotter than last week at the same load, and lube oil pressure is 0.3 bar lower.', 'Change the lube pump suction filter and clean the oil cooler in the next mill stop; run CM-2 at 152 t/h until then.'], facts: [['Bearing', '78 °C · alarm 80', 'bad'], ['Lube oil', '−0.3 bar', 'warn'], ['Remaining life', '6 days at this rate']], actions: ['Work order 5200 1132', 'Hold feed 152 t/h'] },
    rows: [[
      { title: 'Blaine by hour', sub: 'cm²/g · both mills · 24 h', kind: 'trend', data: hours(now, 24, { a: { base: 3150, noise: 25, dec: 0 }, b: { base: 3120, noise: 30, dec: 0 } }, 'bl'), unit: 'cm²/g', dec: 0, yDomain: [2950, 3350], series: [{ key: 'a', name: 'CM-1' }, { key: 'b', name: 'CM-2', color: 'soft' }], refs: [{ y: 3000, label: 'Min 3,000', color: 'bad' }] },
      { title: 'Mill stops', sub: 'hours · last 30 days', kind: 'rows', data: cats(['Bearing and lube', 'Separator', 'Diaphragm choke', 'Bucket elevator', 'Clinker shortage'], [14, 9, 6, 5, 3]), unit: 'h' },
      { title: 'Strength by cement type', sub: '28-day MPa · last 20 tests', kind: 'chart', data: cats(['OPC 53', 'OPC 43', 'PPC'], [58.4, 51.2, 48.6]), unit: 'MPa', dec: 1, yDomain: [40, 62] }]],
  }),
  'dispatch-packing': now => ({
    tiles: [{ label: 'Dispatch today', value: '6,840', unit: 't', sub: 'plan 7,200', st: 'warn' }, { label: 'Burst bags', value: '4.9', unit: 'per 1,000', sub: 'limit 5', st: 'warn' }, { label: 'Truck turnaround', value: '48', unit: 'min', sub: 'target 40' }, { label: 'Bag weight SD', value: '0.21', unit: 'kg', sub: 'target 0.25' }, { label: 'PPE misses', value: '2', unit: 'today', sub: 'loading bays' }],
    main: { title: 'Burst bags at packer 2', sub: 'per 1,000 bags · 48 h', kind: 'trend', data: hours(now, 48, { v: { base: 1.8, drift: 3.1, noise: 0.2, dec: 1, curve: 1.2 } }, 'bb'), unit: 'per 1,000', dec: 1, yDomain: [0, 7], refs: [{ y: 5, label: 'Limit 5', color: 'bad' }] },
    finding: { agent: 'Quality Agent', lines: ['Bursts at packer 2 have trebled in 36 hours; 62 % come from spout 6, which over-fills by 0.4 kg, and bag lot BG-2611-07 is lighter paper.', 'Change the spout 6 sleeve and recalibrate its load cell; use lot BG-2611-05 on PK-02 until the supplier answers.'], facts: [['Spout 6', '+0.4 kg', 'bad'], ['Bag lot', '78 GSM · spec 80', 'warn'], ['Cost', '₹2.1 lakh a week']], actions: ['Spout 6 sleeve', 'Switch bag lot', 'Supplier complaint'] },
    rows: [[
      { title: 'Bursts by spout', sub: 'packer 2 · this shift', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8'], [4, 6, 3, 5, 7, 58, 4, 6]).map(d => ({ ...d, st: d.v > 20 ? 'bad' : undefined })), colorBy: true, unit: 'bags', dec: 0 },
      { title: 'Truck turnaround', sub: 'minutes · by hour today', kind: 'chart', data: cats(['06', '08', '10', '12', '14', '16'], [38, 44, 52, 49, 46, 41]).map(d => ({ ...d, st: d.v > 45 ? 'warn' : undefined })), colorBy: true, unit: 'min', dec: 0, refs: [{ y: 40, label: 'Target 40', color: 'bad' }] },
      { title: 'Dispatch by mode', sub: 't · today', kind: 'rows', data: cats(['Bagged by truck', 'Bulk by truck', 'Bagged by rail', 'Bulk by rail'], [3920, 1610, 860, 450]), unit: 't' }]],
  }),
  'emissions-env': now => ({
    tiles: [{ label: 'Stack dust', value: '18', unit: 'mg/Nm³', sub: 'limit 30' }, { label: 'NOx', value: '540', unit: 'mg/Nm³', sub: 'limit 800' }, { label: 'SO₂', value: '62', unit: 'mg/Nm³', sub: 'limit 100' }, { label: 'Coal mill CO', value: '425', unit: 'ppm', sub: 'alarm 500', st: 'warn' }, { label: 'CPCB uploads', value: '100', unit: '%', sub: 'this month' }],
    main: { title: 'Stack emissions', sub: 'mg/Nm³ · 48 h', legend: [['NOx ÷ 20', 'main', 1], ['Dust', 'soft', 1]], kind: 'trend', data: hours(now, 48, { a: { base: 27, noise: 1, dec: 1 }, b: { base: 18, noise: 1.2, dec: 1 } }, 'em'), unit: 'mg/Nm³', dec: 1, yDomain: [0, 45], refs: [{ y: 30, label: 'Dust limit 30', color: 'bad' }], series: [{ key: 'a', name: 'NOx ÷ 20' }, { key: 'b', name: 'Dust', color: 'soft' }] },
    finding: { agent: 'Process Agent', lines: ['All stack values are inside the consent; the coal mill CO is the risk today, not the stack.', 'Clear the coal mill reject hopper now and keep CO₂ inerting armed.'], facts: [['Coal mill CO', '110 → 425 ppm in 5 h', 'bad'], ['Outlet temp', '82 °C · max 85', 'warn'], ['Inerting', 'armed · starts at 800 ppm']], actions: ['Empty reject hopper', 'Cut hot gas damper 5 %'] },
    rows: [[
      { title: 'Coal mill CO', sub: 'ppm · 12 h', kind: 'trend', data: hours(now, 12, { v: { base: 110, drift: 315, noise: 8, dec: 0, curve: 1.6 } }, 'co'), unit: 'ppm', dec: 0, yDomain: [0, 900], refs: [{ y: 500, label: 'Alarm 500', color: 'bad' }] },
      { title: 'Dust by stack', sub: 'mg/Nm³ · now', kind: 'chart', data: cats(['Kiln and raw mill', 'Cooler', 'Coal mill', 'Cement mill 1', 'Cement mill 2', 'Packing'], [18, 22, 14, 11, 12, 9]), unit: 'mg/Nm³', dec: 0, refs: [{ y: 30, label: 'Limit 30', color: 'bad' }] },
      { title: 'Alternative fuels', sub: 't per day · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 352, drift: 8, noise: 12, ramp: [0.95, -30], dec: 0 } }, 'afr'), unit: 't/day', dec: 0 }]],
  }),
});

export default { 'kiln-scanner': Scanner, 'plant-flow': PlantFlow, 'coal-mill': CoalMill, 'cement-vision': CementVision, 'bag-inspection': BagInspection, ...boards };
