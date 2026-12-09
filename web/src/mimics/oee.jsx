/* Smart OEE (Vardhan Industries, Chakan): factory floor, andon wall, the four line views, line vision, closure inspection and the loss boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, Chip, Panel, Tile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards, wide } from './gen-board.jsx';
import { hours, days, months, weeks, cats, grid, dayNames, tAt, HOUR, DAY } from '../shared/analytics/gen.js';

/* ---------------- machine meta: SKU, ideal rate, quality split and the stop reason when the machine is in trouble ---------------- */
const MACH = {
  'CNC-01': ['Housing H-220 · op 10', 0.986], 'CNC-02': ['Housing H-220 · op 20', 0.99], 'CNC-03': ['Housing H-220 · op 30', 0.988, 'Speed loss · insert T07 worn'],
  'CNC-04': ['Shaft S-41', 0.992], 'CNC-05': ['Shaft S-41', 0.99], 'CNC-06': ['Cover C-12', 0.994],
  'IMM-01': ['Closure 28 mm · 32 cav', 0.982], 'IMM-02': ['Closure 28 mm · 32 cav', 0.954, 'Short shots · cavities 17–24'], 'IMM-03': ['Housing HS-7', 0.976], 'IMM-04': ['Insert IN-3', 0.985],
  'EXL-01': ['HDPE 110 mm PN10', 0.976, 'Give-away · pipe 3.8 % heavy'], 'EXL-02': ['PVC 75 mm', 0.972],
  'FIL-01': ['1 L PET · mango drink', 0.991, 'Minor stops · infeed jams'], 'CPK-01': ['Shipper 12 × 1 L', 0.996],
  'PK-01': ['Biscuit flow-pack 75 g', 0.979, 'Seal jaw 154 °C · slowed'], 'CTN-01': ['Carton 12 packs', 0.994], 'PAL-01': ['Pallet 120 shippers', 0.999],
};
/** Availability, performance and quality of a machine from its live OEE and its quality split. */
export function apq(a, oee) {
  const q = MACH[a]?.[1] ?? 0.98; const av = Math.min(0.97, 0.86 + 0.08 * R('av' + a)); const p = Math.min(0.99, (oee / 100) / (av * q));
  return [av * 100, p * 100, q * 100];
}
const oeeCol = (v, st) => (st === 'bad' || v < 62 ? BAD : st === 'warn' || v < 70 ? WARN_T : GOOD);

function MachineCard({ a, x, y, w = 198, h = 114 }) {
  const m = useMimic(); const as = m.c.db.assetById[a]; if (!as) return null;
  const st = m.assetState(a); const o = m.read(a, 'oee'); const v = o.v ?? 0; const [av, pf, q] = apq(a, v); const meta = MACH[a] || [];
  const state = st === 'bad' ? 'Alarm' : st === 'warn' ? 'Slow' : 'Running';
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button" key={m.tick}>
    <rect x={x} y={y} width={w} height={h} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : st === 'bad' ? BAD : WARN, strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <text x={x + 10} y={y + 18} style={T(11.5, 700)}>{a}</text>
    <Chip x={x + w - 8} y={y + 6} anchor="end" label={state} kind={st === 'bad' ? 'bad' : st === 'warn' ? 'warn' : 'good'} fill={st !== 'good'} />
    <text x={x + 10} y={y + 32} style={T(9.5, 400, MUT)}>{meta[0] || as.name}</text>
    <text x={x + 10} y={y + 64} style={{ ...T(26, 700, oeeCol(v, o.st)), ...NUM }}>{nf(v, 1)}<tspan style={T(11, 400, MUT)}> % OEE</tspan></text>
    {[['A', av], ['P', pf], ['Q', q]].map(([l, val], i) => <g key={l}>
      <text x={x + 122} y={y + 46 + i * 12} style={T(8.5, 700, MUT)}>{l}</text>
      <HBar x={x + 132} y={y + 40 + i * 12} w={36} h={6} f={(val - 60) / 40} col={val < 85 ? WARN : 'var(--brand)'} />
      <text x={x + w - 8} y={y + 46 + i * 12} textAnchor="end" style={{ ...T(8.5, 650), ...NUM }}>{nf(val, 0)}</text></g>)}
    <line x1={x + 10} y1={y + 78} x2={x + w - 10} y2={y + 78} style={{ stroke: 'var(--m-eq-2)' }} />
    <text x={x + 10} y={y + 94} style={T(9.6, st === 'good' ? 400 : 650, st === 'good' ? MUT : st === 'bad' ? BAD : WARN_T)}>{st === 'good' ? 'No open loss' : (meta[2] || 'Below band')}</text>
    <text x={x + 10} y={y + 107} style={T(9, 400, MUT)}>{as.line.name.split(' · ')[0]}</text>
  </g>;
}

const LINES = [
  ['CNC cell', ['CNC-01', 'CNC-02', 'CNC-03', 'CNC-04', 'CNC-05', 'CNC-06'], 'CNC-03', 'parts', 1380, 'parts'],
  ['Moulding bay', ['IMM-01', 'IMM-02', 'IMM-03', 'IMM-04'], 'IMM-02', 'closures', 112000, 'k closures'],
  ['Pipe extrusion', ['EXL-01', 'EXL-02'], 'EXL-01', 'm', 17800, 'm'],
  ['Bottle line 1', ['FIL-01', 'CPK-01'], 'FIL-01', 'bottles', 112000, 'bottles'],
  ['Packaging line 1', ['PK-01', 'CTN-01', 'PAL-01'], 'PK-01', 'packs', 76000, 'packs'],
];
/** Line OEE: the bottleneck (lowest) machine of the line. */
const lineOee = (m, ids) => Math.min(...ids.map(a => m.read(a, 'oee').v ?? 80));

function Floor({ c }) {
  const m = useMimic();
  const all = Object.keys(MACH); const vals = all.map(a => m.read(a, 'oee').v ?? 0); const plant = vals.reduce((s, v) => s + v, 0) / vals.length;
  const apqs = all.map((a, i) => apq(a, vals[i])); const avg = k => apqs.reduce((s, x) => s + x[k], 0) / apqs.length;
  const nBad = all.filter(a => m.assetState(a) === 'bad').length;
  const loss = [['Breakdowns', 118], ['Changeover', 104], ['Minor stops', 92], ['Reduced speed', 76], ['Process defects', 44], ['Start-up rejects', 31]];
  return <g>
    <Title x={16} y={28}>Factory floor · OEE of every machine, live · Chakan works</Title>
    <Tile x={16} y={42} w={200} h={62} label="Plant OEE, this shift" value={nf(plant, 1)} unit="%" sub="target 80 % · was 63.8 %" st={plant < 70 ? 'warn' : 'good'} />
    <Tile x={224} y={42} w={160} h={62} label="Availability" value={nf(avg(0), 1)} unit="%" sub="breakdowns, changeovers" />
    <Tile x={392} y={42} w={160} h={62} label="Performance" value={nf(avg(1), 1)} unit="%" sub="speed, minor stops" st={avg(1) < 85 ? 'warn' : 'good'} />
    <Tile x={560} y={42} w={160} h={62} label="Quality" value={nf(avg(2), 1)} unit="%" sub="first pass" />
    <Tile x={728} y={42} w={170} h={62} label="Machines in alarm" value={nBad} unit={`of ${all.length}`} sub="each has an agent finding" st={nBad ? 'bad' : 'good'} />
    <Tile x={906} y={42} w={360} h={62} label="Biggest loss now" value="CNC-03" unit="speed loss · −340 parts a day" sub="bottleneck of the CNC cell · insert T07" st="bad" />
    {[['MACHINING · CNC CELL', ['CNC-01', 'CNC-02', 'CNC-03', 'CNC-04', 'CNC-05', 'CNC-06'], 128], ['MOULDING BAY AND PIPE EXTRUSION', ['IMM-01', 'IMM-02', 'IMM-03', 'IMM-04', 'EXL-01', 'EXL-02'], 274], ['BOTTLE LINE 1 AND PACKAGING LINE 1', ['FIL-01', 'CPK-01', 'PK-01', 'CTN-01', 'PAL-01'], 420]].map(([lab, ids, y]) => <g key={lab}>
      <text x={16} y={y} style={T(10, 700, MUT, { letterSpacing: '.07em' })}>{lab}</text>
      {ids.map((a, i) => <MachineCard key={a} a={a} x={16 + i * 208} y={y + 8} />)}</g>)}
    <g>{(() => { const v = lineOee(m, ['FIL-01', 'CPK-01']); const v2 = lineOee(m, ['PK-01', 'CTN-01', 'PAL-01']);
      return <g><rect x={1056} y={428} width={210} height={114} rx="7" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
        <text x={1066} y={446} style={T(10, 700, MUT, { letterSpacing: '.06em' })}>LINE OEE · BOTTLENECK</text>
        <text x={1066} y={474} style={T(11, 400)}>Bottle line 1</text><text x={1256} y={474} textAnchor="end" style={{ ...T(17, 700, oeeCol(v)), ...NUM }}>{nf(v, 1)} %</text>
        <text x={1066} y={502} style={T(11, 400)}>Packaging line 1</text><text x={1256} y={502} textAnchor="end" style={{ ...T(17, 700, oeeCol(v2)), ...NUM }}>{nf(v2, 1)} %</text>
        <text x={1066} y={530} style={T(9.5, 400, MUT)}>line OEE = the slowest machine</text></g>; })()}</g>
    <Panel x={16} y={560} w={600} h={186} title="Six big losses, this week" sub="hours · all lines" />
    {loss.map(([n, hv], i) => <g key={n}><text x={28} y={600 + i * 23} style={T(11)}>{n}</text><HBar x={170} y={592 + i * 23} w={360} h={11} f={hv / 120} col={i === 0 ? BAD : 'var(--brand)'} />
      <text x={604} y={601 + i * 23} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{hv} h</text></g>)}
    <Panel x={628} y={560} w={638} h={186} title="Open losses with a cause" sub="from the agents" />
    {(c.demo.events || []).filter(e => e.title).slice(0, 5).map((e, i) => { const st = m.assetState(e.asset);
      return <g key={e.id} onClick={() => m.select(e.asset)} style={{ cursor: 'pointer' }}><circle cx={644} cy={596 + i * 30} r="4.5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD }} />
        <text x={656} y={600 + i * 30} style={T(11, 700)}>{e.asset}</text><text x={720} y={600 + i * 30} style={T(10.8)}>{e.finding}</text>
        <text x={1254} y={600 + i * 30} textAnchor="end" style={T(9.8, 400, MUT)}>{e.agent} · {Math.round(e.diagnosis.confidence * 100)} %</text></g>; })}
  </g>;
}
function OeeFloor({ c }) { return <Mimic c={c} w={1280} h={760} note="OEE = availability × performance × quality against the ideal cycle time of the SKU on the machine"><Floor c={c} /></Mimic>; }

/* ---------------- andon wall: one row per line ---------------- */
function AndonRows({ c }) {
  const m = useMimic(); const hr = new Date(c.db.now).getHours(); const sh = ((hr + 2) % 8) + 1;
  return <g>
    <rect x={0} y={0} width={1280} height={740} style={{ fill: '#11161c' }} />
    <text x={20} y={34} style={T(18, 700, '#e8edf2')}>ANDON · CHAKAN WORKS · SHIFT B</text>
    <text x={1260} y={34} textAnchor="end" style={{ ...T(14, 600, '#8b96a3'), ...NUM }}>{new Date(c.db.now).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }).slice(0, 5)} IST · shift hour {sh} of 8</text>
    {['LINE', 'OEE', 'COUNT AGAINST PLAN', 'OUTPUT EACH HOUR', 'NOW'].map((h, i) => <text key={h} x={[20, 250, 420, 700, 1000][i]} y={64} style={T(10.5, 700, '#8b96a3', { letterSpacing: '.08em' })}>{h}</text>)}
    {LINES.map(([name, ids, bott, , plan, unit], i) => {
      const y = 76 + i * 130; const v = lineOee(m, ids); const st = m.assetState(bott); const col = v < 67 ? '#ff5a5f' : v < 76 || st !== 'good' ? '#ffb020' : '#3ddc84';
      const elapsed = (sh - 0.5) / 8; const actual = plan * elapsed * (v / 80); const pct = actual / (plan * elapsed);
      const ev = (c.demo.events || []).find(e => e.title && ids.includes(e.asset) && m.assetState(e.asset) !== 'good');
      const bars = Array.from({ length: 8 }, (_, k) => (k < sh - 1 ? 0.78 + 0.18 * R(`an${i}${k}`) - (ev && k >= sh - 3 ? 0.16 : 0) : k === sh - 1 ? 0.4 * (v / 80) : null));
      return <g key={name} onClick={() => m.select(bott)} style={{ cursor: 'pointer' }}>
        <rect x={12} y={y} width={1256} height={120} rx="8" style={{ fill: '#1a2129', stroke: col, strokeWidth: 2 }} />
        <rect x={12} y={y} width={10} height={120} rx="4" style={{ fill: col }} />
        <text x={34} y={y + 42} style={T(22, 700, '#e8edf2')}>{name}</text>
        <text x={34} y={y + 68} style={T(12, 400, '#8b96a3')}>{ids.length} machines · bottleneck {bott}</text>
        <text x={34} y={y + 96} style={T(13, 700, col)}>{st === 'bad' ? '● ALARM' : st === 'warn' ? '● SLOW' : '● RUNNING'}</text>
        <text x={250} y={y + 76} style={{ ...T(46, 700, col), ...NUM }}>{nf(v, 0)}<tspan style={T(18, 400, '#8b96a3')}> %</tspan></text>
        <text x={420} y={y + 50} style={{ ...T(26, 700, '#e8edf2'), ...NUM }}>{unit.startsWith('k') ? nf(actual / 1000, 1) : nf(actual, 0)}<tspan style={T(13, 400, '#8b96a3')}> / {unit.startsWith('k') ? nf(plan * elapsed / 1000, 1) : nf(plan * elapsed, 0)} {unit}</tspan></text>
        <rect x={420} y={y + 66} width={250} height={14} rx="7" style={{ fill: '#2a333d' }} /><rect x={420} y={y + 66} width={250 * Math.min(1, pct)} height={14} rx="7" style={{ fill: col }} />
        <text x={420} y={y + 100} style={{ ...T(12, 400, '#8b96a3'), ...NUM }}>{nf(pct * 100, 0)} % of plan so far · shift plan {unit.startsWith('k') ? nf(plan / 1000, 0) + 'k' : nf(plan, 0)}</text>
        {bars.map((b, k) => <g key={k}><rect x={700 + k * 34} y={y + 96 - (b || 0) * 70} width={24} height={(b || 0) * 70} rx="2" style={{ fill: b == null ? 'none' : b < 0.7 ? '#ffb020' : '#4f8cff' }} />
          <rect x={700 + k * 34} y={y + 96} width={24} height={2} style={{ fill: '#2a333d' }} /><text x={712 + k * 34} y={y + 112} textAnchor="middle" style={T(9.5, 400, '#8b96a3')}>{k + 1}</text></g>)}
        <line x1={696} y1={y + 96 - 0.8 * 70} x2={970} y2={y + 96 - 0.8 * 70} style={{ stroke: '#8b96a3', strokeDasharray: '4 3' }} />
        <text x={1000} y={y + 40} style={T(14, 700, ev ? col : '#3ddc84')}>{ev ? ev.finding : 'No open loss'}</text>
        {ev ? <><text x={1000} y={y + 62} style={T(11.5, 400, '#e8edf2')}>{ev.asset} · {ev.agent}</text><text x={1000} y={y + 82} style={T(11.5, 400, '#8b96a3')}>{(MACH[ev.asset]?.[2]) || ev.diagnosis.title.slice(0, 40)}</text>
          <text x={1000} y={y + 102} style={T(11, 650, '#4f8cff')}>Action drafted · waiting for approval</text></> : <text x={1000} y={y + 62} style={T(11.5, 400, '#8b96a3')}>All machines inside their band</text>}
      </g>; })}
  </g>;
}
function AndonBoard({ c }) { return <Mimic c={c} w={1280} h={740} legend={false} note="for the shop-floor TV; updates every 10 seconds"><AndonRows c={c} /></Mimic>; }

/* ---------------- line views ---------------- */
const MachiningCell = makeFlow({ title: 'CNC cell · gearbox housings (op 10 → 30) and shafts, with cycle time against ideal', note: 'cycle time and part counts from the CNC controllers over MTConnect; spindle vibration from wireless sensors',
  zones: [
    { label: 'HOUSING LINE H-220 · OP 10 → OP 20 → OP 30', x: 12, y: 44, w: 916, h: 340, units: [{ a: 'CNC-01', kind: 'cnc', label: 'VMC 1 · op 10', vals: ['oee', ['cycle', 'Cycle time'], ['spindle_load', 'Spindle load']] }, { a: 'CNC-02', kind: 'cnc', label: 'VMC 2 · op 20', vals: ['oee', ['cycle', 'Cycle time'], ['spindle_load', 'Spindle load']] }, { a: 'CNC-03', kind: 'cnc', label: 'HMC 3 · op 30 · bottleneck', vals: ['oee', ['cycle', 'Cycle time'], ['spindle_load', 'Spindle load']] }] },
    { label: 'SHAFT AND COVER CELL', x: 12, y: 396, w: 916, h: 340, link: false, units: [{ a: 'CNC-04', kind: 'cnc', label: 'Turning 4 · shafts', vals: ['oee', ['cycle', 'Cycle time'], ['vib', 'Spindle vibration']] }, { a: 'CNC-05', kind: 'cnc', label: 'Turning 5 · shafts', vals: ['oee', ['cycle', 'Cycle time'], ['vib', 'Spindle vibration']] }, { a: 'CNC-06', kind: 'cnc', label: 'VMC 6 · covers', vals: ['oee', ['cycle', 'Cycle time'], ['parts', 'Good parts / h']] }] }],
  side: { title: 'Bottleneck CNC-03', tiles: [['CNC-03', 'cycle', 'Cycle time', 'ideal 142 s'], ['CNC-03', 'oee', 'OEE', 'band ≥ 70 %'], ['CNC-03', 'spindle_load', 'Spindle load', 'T07 bore pass'], ['CNC-03', 'parts', 'Good parts / h', 'plan 25']], event: 'CNC-03', eventH: 250,
    notes: ['CNC-03 sets the pace of the housing line: every second lost there is lost for the line.', 'Tool life counters come from the controller; a skipped change shows as speed loss first.'] } });

const MouldingExtrusion = makeFlow({ title: 'Moulding bay and pipe extrusion · cycle, rejects, give-away and the chilled water they share', note: 'IMM values over OPC UA (Euromap 77); extrusion over Modbus; rejects from the part camera',
  zones: [
    { label: 'MOULDING BAY · CLOSURES AND HOUSINGS', x: 12, y: 44, w: 916, h: 300, link: false, units: ['IMM-01', 'IMM-02', 'IMM-03', 'IMM-04'].map(a => ({ a, kind: 'imm', label: a === 'IMM-02' ? 'IMM 2 · 32-cav' : a.replace('IMM-0', 'IMM '), vals: ['oee', ['cycle', 'Cycle time'], ['rejects', 'Rejects']] })) },
    { label: 'PIPE EXTRUSION', x: 12, y: 356, w: 600, h: 300, link: false, units: [{ a: 'EXL-01', kind: 'extruder', label: 'Line 1 · HDPE 110', vals: ['oee', ['speed', 'Line speed'], ['wt_dev', 'Over nominal']] }, { a: 'EXL-02', kind: 'extruder', label: 'Line 2 · PVC 75', vals: ['oee', ['speed', 'Line speed'], ['melt_p', 'Melt pressure']] }] },
    { label: 'UTILITIES', x: 624, y: 356, w: 304, h: 300, link: false, units: [{ a: 'CH-01', kind: 'compressor', label: 'Chiller 120 TR', vals: [['supply', 'CHW supply'], ['kw', 'Power']] }, { a: 'AC-01', kind: 'compressor', label: 'Air 132 kW', vals: [['pressure', 'Header'], ['kw', 'Power']] }] }],
  side: { title: 'IMM-02 and EXL-01', tiles: [['IMM-02', 'rejects', 'IMM-02 rejects', 'limit 3 %'], ['IMM-02', 'barrel_z3', 'Barrel zone 3', 'set 232 °C'], ['EXL-01', 'wt_dev', 'EXL-01 over nominal', 'target 1.2 %'], ['EXL-01', 'speed', 'EXL-01 speed', 'm/min']], event: 'IMM-02', eventH: 250,
    notes: ['Short shots on the far cavities point to melt temperature first, the check ring second.'] } });

const BottlingLine = makeFlow({ title: 'Bottle line 1 · rinser to case packer, 1 L PET at 250 bpm rated, with the filler as the V-curve peak', note: 'speeds and stop codes from the line PLCs; fill level and caps from the camera after the capper',
  zones: [
    { label: 'BOTTLE LINE 1 · 1 L PET', x: 12, y: 44, w: 916, h: 340, units: [{ a: 'RIN-01', kind: 'filler', label: 'Rinser', vals: [['bpm', 'Speed'], ['water_p', 'Rinse water']] }, { a: 'FIL-01', kind: 'filler', label: 'Filler · 40 valves', vals: ['oee', ['bpm', 'Speed'], ['minor_stops', 'Minor stops / h']] }, { a: 'CAP-01', kind: 'filler', label: 'Capper · 12 heads', vals: [['bpm', 'Speed'], ['torque', 'Cap torque'], ['rejects', 'Cap rejects']] }, { a: 'LAB-01', kind: 'labeller', label: 'Labeller', vals: [['bpm', 'Speed'], ['label_rej', 'Label rejects'], ['reel', 'Reel left']] }, { a: 'CPK-01', kind: 'packer', label: 'Case packer', vals: ['oee', ['cpm', 'Cases / min'], ['jams', 'Jams / h']] }] },
    { label: 'LINE VISION AND AIR', x: 12, y: 396, w: 916, h: 300, link: false, units: [{ a: 'VIS-01', kind: 'machine', label: 'Fill and cap camera', vals: [['insp', 'Inspected / h'], ['reject_rate', 'Reject rate']] }, { a: 'VIS-02', kind: 'machine', label: 'Label and code camera', vals: [['insp', 'Inspected / h'], ['reject_rate', 'Reject rate']] }, { a: 'AC-01', kind: 'compressor', label: 'Compressed air', vals: [['pressure', 'Header'], ['kw', 'Power']] }] }],
  side: { title: 'Filler FIL-01 · the line pace', tiles: [['FIL-01', 'bpm', 'Filler speed', 'rated 250 bpm'], ['FIL-01', 'oee', 'Line OEE', 'band ≥ 70 %'], ['FIL-01', 'minor_stops', 'Minor stops / h', 'normal 6'], ['FIL-01', 'underfill', 'Under-fill rejects', 'limit 1,200 ppm']], event: 'FIL-01', eventH: 250,
    notes: ['Machines after the filler run 5–10 % faster so the filler never waits: the V-curve.'] } });

const PackagingLine = makeFlow({ title: 'Packaging line 1 · flow-wrapper, cartoner, checkweigher and robot palletiser', note: 'speeds and states from the PLCs; seal and print from the camera after the wrapper',
  zones: [
    { label: 'PACKAGING LINE 1 · 75 G FLOW-PACK TO PALLET', x: 12, y: 44, w: 916, h: 340, units: [{ a: 'PK-01', kind: 'packer', label: 'Flow-wrapper', vals: ['oee', ['ppm', 'Speed'], ['seal_temp', 'End-seal jaw']] }, { a: 'CTN-01', kind: 'packer', label: 'Cartoner', vals: ['oee', ['cpm', 'Cartons / min'], ['jams', 'Jams / h']] }, { a: 'CWG-01', kind: 'machine', label: 'Checkweigher', vals: [['mean_wt', 'Over nominal'], ['rej', 'Rejects']] }, { a: 'PAL-01', kind: 'robot', label: 'Robot palletiser', vals: ['oee', ['layers', 'Layers / h'], ['faults', 'Gripper faults']] }] },
    { label: 'SEAL AND PRINT CAMERA', x: 12, y: 396, w: 450, h: 300, link: false, units: [{ a: 'VIS-04', kind: 'machine', label: 'Seal and print camera', vals: [['insp', 'Inspected / h'], ['reject_rate', 'Reject rate']] }] },
    { label: 'POWER', x: 474, y: 396, w: 454, h: 300, link: false, units: [{ a: 'MDB-01', kind: 'transformer', label: 'Main LT incomer', vals: [['load', 'Active power'], ['pf', 'Power factor']] }] }],
  side: { title: 'Flow-wrapper PK-01', tiles: [['PK-01', 'seal_temp', 'End-seal jaw', 'min 160 °C'], ['PK-01', 'ppm', 'Speed', 'rated 180 ppm'], ['PK-01', 'seal_rej', 'Seal rejects', 'limit 1.5 %'], ['PK-01', 'oee', 'OEE', 'band ≥ 70 %']], event: 'PK-01', eventH: 250,
    notes: ['A cold jaw shows first as leaking packs, then as the operator slowing the wrapper.'] } });

/* ---------------- vision ---------------- */
const LineVision = makeWall({ title: 'Line vision · fill level, closures, seals, labels, machined bores and the palletiser zone',
  cams: [
    { id: 'CAM-FL-01', a: 'FIL-01', t: 'underfill', scene: 'bottles', o: { liquid: '#f0a43a', cap: true }, title: 'Fill level and cap · bottle line 1', loc: 'After the capper · 250 bpm', good: 'Fill OK', bad: 'Under-fill', det: ['Under-fill 18 mm 0.97', 'Fill in band 0.98'], status: r => `Under-fill rejects ${nf(r.v, 0)} ppm (limit 1,200) · cap rejects in band` },
    { id: 'CAM-CL-01', a: 'IMM-02', t: 'rejects', scene: 'parts', o: { shape: 'can' }, title: 'Closure camera · IMM-02', loc: 'Moulding bay · after the robot', good: 'Parts OK', bad: 'Short shot', det: ['Short shot cav 21 0.93', 'All cavities full 0.97'], status: r => `Reject rate ${nf(r.v, 1)} % (limit 3 %) · cavities 17–24 short` },
    { id: 'CAM-SL-01', a: 'PK-01', t: 'seal_rej', scene: 'parts', o: { shape: 'carton', colour: '#c9a26b' }, title: 'Seal and print · flow-wrapper PK-01', loc: 'Packaging line 1 · after the wrapper', good: 'Seals OK', bad: 'Seal leak', det: ['End seal open 0.91', 'Seals closed 0.97'], status: r => `Seal leak rejects ${nf(r.v, 1)} % (limit 1.5 %) · jaw 154 °C` },
    { id: 'CAM-LB-01', a: 'LAB-01', t: 'label_rej', scene: 'label', o: { text: 'MANGO 1 L · B2611-07', line2: 'BEST BEFORE 06/2027' }, title: 'Label and code · bottle line 1', loc: 'After the labeller', good: 'Code OK', bad: 'Code fault', det: ['Code unreadable 0.9', 'Code read · grade A 0.99'], status: r => `Label rejects ${nf(r.v, 1)} % (limit 1 %) · batch code matches the order` },
    { id: 'CAM-BR-01', a: 'CNC-03', t: 'cycle', scene: 'parts', o: { shape: 'casting', colour: '#9aa3ad' }, title: 'Bore finish · CNC-03 housings', loc: 'CNC cell · after op 30', good: 'Finish OK', bad: 'Finish rough', det: ['Bore finish rough 0.74', 'Bore finish OK 0.95'], status: () => 'Bore Ø 62.012 mm (tol ±0.015) · finish getting rougher with tool wear' },
    { id: 'CAM-PL-01', a: 'PAL-01', t: 'faults', scene: 'ppe', o: { zone: true, forklift: true }, title: 'Palletiser and forklift zone', loc: 'End of packaging line 1', good: 'Zone clear', bad: 'Person in zone', det: ['Person in robot zone 0.93', 'Zone clear'], status: () => 'Robot cell fence closed · forklift lane clear · PPE seen on all' },
  ] });
const ClosureInspection = makeInspect({ title: 'Closure inspection · IMM-02 32-cavity mould, camera after the robot',
  cam: { id: 'CAM-CL-01', a: 'IMM-02', t: 'rejects', scene: 'parts', o: { shape: 'can' }, title: 'Closure camera · IMM-02', loc: 'Moulding bay · 32 closures every 28.4 s', good: 'Parts OK', bad: 'Short shot', det: ['Short shot cav 21 0.93', 'All cavities full 0.97'] },
  tiles: [['IMM-02', 'rejects', 'Reject rate', 'limit 3 %'], ['IMM-02', 'barrel_z3', 'Barrel zone 3', 'set 232 °C'], ['IMM-02', 'cycle', 'Cycle time', 'ideal 28 s'], ['VIS-03', 'insp', 'Inspected', 'this hour']],
  defects: [['Short shot', 410, 200], ['Flash', 96], ['Sink mark', 54], ['Black speck', 31], ['Colour streak', 18], ['Warp', 12]],
  decision: ['Pass · all 32 cavities filled', 'Reject shot · cavities 17–24 short'],
  stats: [['Shots today', ['2,940', '', '94,080 closures']], ['Rejected', ['4.6', '%', 'limit 3 %', 'bad']], ['Closures lost', ['4,330', '', 'today']], ['Model', ['99.1', '%', 'accuracy on QA review']], ['Image to decision', ['42', 'ms', 'per shot']]],
  how: ['The camera images all 32 closures of each shot as the robot places them on the conveyor.', 'The model checks fill, flash, sinks, specks and colour against the golden part of each cavity.', 'A rejected shot is pushed off by the air jet; the cavity number goes to the setter screen.', 'The agent joins the cavity pattern with the barrel and mould temperatures to find the cause.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'oee-losses': now => {
    const s = days(now, 30, { oee: { base: 66, drift: 6.4, noise: 1.4, dec: 1 }, a: { base: 85, drift: 3, noise: 0.8, dec: 1 }, p: { base: 82.5, drift: 3.2, noise: 1, dec: 1 } }, 'oeel');
    return {
      tiles: [{ label: 'Plant OEE, 30 days', value: '72.4', unit: '%', sub: 'target 80 % · was 63.8 %' }, { label: 'Availability', value: '88.1', unit: '%', sub: 'breakdowns and changeovers' }, { label: 'Performance', value: '85.6', unit: '%', sub: 'speed and minor stops', st: 'warn' }, { label: 'Quality', value: '96.0', unit: '%', sub: 'first pass' }, { label: 'Value of 1 OEE point', value: '₹48', unit: 'lakh / yr', sub: 'contribution of the extra output' }],
      main: { title: 'OEE, availability and performance', sub: 'plant · 30 days', legend: [['OEE', 'main', 1], ['Availability', 'base', 1], ['Performance', 'soft', 1]], kind: 'trend', hours: false, data: s, unit: '%', yDomain: [60, 95], refs: [{ y: 80, label: 'OEE target 80 %', color: 'bad' }], series: [{ key: 'oee', name: 'OEE' }, { key: 'a', name: 'Availability', color: 'base' }, { key: 'p', name: 'Performance', color: 'soft' }] },
      finding: { agent: 'OEE & Losses Agent', lines: ['Performance is now the biggest gap to 80 %: speed loss on CNC-03 and minor stops on the filler take 4.1 OEE points between them.', 'Fix the two today: change insert T07 on CNC-03 and reset the filler infeed rails. Both are under an hour of work.'], facts: [['CNC-03 speed loss', '−15 % · 340 parts a day', 'bad'], ['FIL-01 minor stops', '19 an hour · normal 6', 'bad'], ['PK-01 seal jaw', '154 °C · slowed to 142 ppm']], actions: ['Change insert T07 now', 'Reset filler rails', 'Replace PK-01 jaw heater'] },
      rows: [[
        { title: 'OEE by line', sub: '% · this week', kind: 'chart', data: cats(['CNC cell', 'Moulding', 'Extrusion', 'Bottle line', 'Packaging'], { a: [86.4, 89.2, 84.6, 87, 88.8], oee: [71.8, 79.2, 74.6, 71.9, 71.8] }), unit: '%', yDomain: [50, 100], series: [{ key: 'a', name: 'Availability', type: 'bar', color: 'base' }, { key: 'oee', name: 'OEE', type: 'bar' }], legend: [['Availability', 'base'], ['OEE', 'main']] },
        { title: 'Six big losses', sub: 'hours · this week', kind: 'rows', data: cats(['Breakdowns', 'Set-up and changeover', 'Minor stops', 'Reduced speed', 'Process defects', 'Start-up rejects'], [118, 104, 92, 76, 44, 31]).map((d, i) => ({ ...d, st: i === 0 ? 'bad' : undefined })), colorBy: true, unit: 'h' },
        { title: 'Loss in ₹ lakh', sub: 'contribution lost · this month', kind: 'rows', data: cats(['Breakdowns', 'Changeover', 'Minor stops', 'Speed', 'Defects', 'Start-up'], [21.4, 18.8, 16.6, 13.7, 9.2, 5.1]), unit: '₹ lakh', dec: 1 }],
      wide({ title: 'OEE by machine', sub: '% · this shift · lowest first', kind: 'chart', data: cats(['PK-01', 'CNC-03', 'FIL-01', 'IMM-02', 'EXL-01', 'EXL-02', 'CNC-04', 'IMM-03', 'CNC-01', 'IMM-01', 'CTN-01', 'CPK-01', 'PAL-01'], [61.5, 63.7, 65.7, 70.1, 72.4, 73.8, 76.1, 77.2, 78, 80.4, 81.2, 82.3, 88]).map(d => ({ ...d, st: d.v < 66 ? 'bad' : d.v < 72 ? 'warn' : undefined })), colorBy: true, unit: '%', yDomain: [50, 95], refs: [{ y: 70, label: 'Band 70 %', color: 'bad' }], angle: -30 },
        { title: 'How OEE is counted', sub: 'Chakan OEE standard', kind: 'table', head: ['Item', ['Value', 'n'], 'Note'], rows: [['Planned time', '450 min', 'shift less breaks'], ['Availability', '88.1 %', 'run time ÷ planned'], ['Performance', '85.6 %', 'ideal cycle × count ÷ run time'], ['Quality', '96.0 %', 'good ÷ total count'], [{ v: 'OEE' }, { v: '72.4 %' }, 'A × P × Q']] })],
    };
  },
  'downtime-pareto': now => ({
    tiles: [{ label: 'Downtime this week', value: '222', unit: 'h', sub: 'breakdowns and changeovers' }, { label: 'Stops over 10 min', value: '146', unit: '', sub: 'each with a reason' }, { label: 'MTTR', value: '52', unit: 'min', sub: 'target 40 · was 74' }, { label: 'MTBF, bottlenecks', value: '31', unit: 'h', sub: 'CNC-03, FIL-01, PK-01' }, { label: 'Stops without a reason', value: '4', unit: '%', sub: 'was 38 % before the tablets', st: '' }],
    main: { title: 'Downtime by reason', sub: 'hours · this week · all lines', kind: 'chart', data: cats(['Tool change', 'Mould clean', 'Infeed jam', 'Film splice', 'Size change', 'Heater fault', 'Material wait', 'Robot fault', 'Quality hold'], [34, 29, 27, 21, 19, 16, 14, 9, 7]).map((d, i) => ({ ...d, st: i < 3 ? 'bad' : undefined })), colorBy: true, unit: 'h', angle: -25 },
    finding: { agent: 'Maintenance Agent', lines: ['Three reasons make up 40 % of downtime: tool changes on the CNC cell, mould cleaning on IMM-01 and IMM-02, and infeed jams on the filler.', 'Tool changes run 11 minutes against a 4-minute standard because inserts are fetched from the crib after the stop. Pre-set tools at the machine.'], facts: [['Tool change, average', '11 min · standard 4 min', 'bad'], ['Mould clean interval', 'every 36 h · could be 48 h'], ['Infeed jams after changeover', '3 of the last 3']], actions: ['Pre-set tool trolley at CNC-03', 'Mould clean at 48 h trial', 'Gauge reading in checklist'] },
    rows: [[
      { title: 'Downtime by machine', sub: 'hours · this week', kind: 'rows', data: cats(['CNC-03', 'FIL-01', 'IMM-02', 'PK-01', 'EXL-01', 'IMM-01', 'CNC-01', 'CPK-01'], [31, 27, 24, 22, 19, 17, 12, 9]).map((d, i) => ({ ...d, st: i < 2 ? 'bad' : undefined })), colorBy: true, unit: 'h' },
      { title: 'MTTR by month', sub: 'minutes · breakdowns', kind: 'chart', data: months(now, { v: { base: 76, drift: -24, noise: 3, dec: 0 } }, 'mttr'), unit: 'min', dec: 0, refs: [{ y: 40, label: 'Target 40', color: 'bad' }], series: [{ key: 'v', name: 'MTTR', type: 'bar' }] },
      { title: 'Stops by hour of the shift', sub: 'count · last 14 days · darker is more', kind: 'heat', rows: ['CNC cell', 'Moulding', 'Extrusion', 'Bottle line', 'Packaging'], cols: ['1', '2', '3', '4', '5', '6', '7', '8'], values: grid(5, 8, { base: 3, noise: 2, hot: [[3, 0, 6], [3, 1, 4], [0, 7, 5], [4, 3, 4]], seed: 'stops' }), max: 9, unit: 'stops', label: 74 }],
      [{ title: 'Open breakdowns', sub: 'from the CMMS', kind: 'table', head: ['Machine', 'Fault', ['Down', 'n'], 'State'], rows: [['PK-01', 'Lower jaw heater open', '0 min · running slow', 'Spare in line kit'], ['IMM-02', 'Zone 3 heater band', 'running · rejects', 'At next mould clean'], ['CNC-03', 'Insert T07 worn', 'running slow', 'Tool change at part end'], ['CPK-01', 'Glue nozzle blocked', '18 min', { v: 'Technician on the way', neg: true }]] }]],
  }),
  'changeover-smed': now => ({
    tiles: [{ label: 'Changeovers this week', value: '38', unit: '', sub: 'all lines' }, { label: 'Average time', value: '34', unit: 'min', sub: 'target 25 · was 48' }, { label: 'Best this month', value: '19', unit: 'min', sub: 'bottle line 500 ml → 1 L' }, { label: 'Ramp-up loss', value: '11', unit: 'min', sub: 'reduced speed after restart', st: 'warn' }, { label: 'Hours in changeover', value: '21.5', unit: 'h / week', sub: '₹4.2 lakh of output' }],
    main: { title: 'Changeover time, last 12 changes · bottle line 1', sub: 'minutes · internal, external and ramp-up', legend: [['Internal', 'main'], ['Ramp-up', 'soft']], kind: 'chart', data: cats(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12'], { int: [36, 34, 31, 33, 29, 27, 30, 26, 24, 25, 22, 31], ramp: [12, 14, 9, 11, 10, 8, 12, 9, 7, 8, 6, 18] }), unit: 'min', dec: 0, refs: [{ y: 22, label: 'Standard 22', color: 'bad' }], series: [{ key: 'int', name: 'Internal', type: 'bar', stack: 'a' }, { key: 'ramp', name: 'Ramp-up', type: 'bar', stack: 'a', color: 'soft' }] },
    finding: { agent: 'Changeover Agent', lines: ['The last changeover to 1 L took 31 minutes plus 18 minutes of slow running: the infeed rails were set by eye, not by the gauge.', 'The best change of the same pair took 19 minutes. Its steps are the new standard; the gauge reading becomes a number the checklist needs.'], facts: [['Last change 500 ml → 1 L', '31 + 18 min', 'bad'], ['Best change, same pair', '19 + 6 min'], ['Steps that can move outside', '4 of 14']], actions: ['Make the best change the standard', 'Pre-stage change parts', 'Gauge reading mandatory'] },
    rows: [[
      { title: 'Average changeover by line', sub: 'minutes · this month', kind: 'chart', data: cats(['CNC cell', 'Moulding', 'Extrusion', 'Bottle line', 'Packaging'], { v: [26, 52, 64, 28, 21], tgt: [20, 40, 45, 22, 18] }), unit: 'min', dec: 0, series: [{ key: 'tgt', name: 'Standard', type: 'bar', color: 'base' }, { key: 'v', name: 'Actual', type: 'bar' }], legend: [['Standard', 'base'], ['Actual', 'main']] },
      { title: 'Changeover time by month', sub: 'minutes · plant average', kind: 'chart', data: months(now, { v: { base: 49, drift: -15, noise: 1.5, dec: 0 } }, 'chg'), unit: 'min', dec: 0, refs: [{ y: 25, label: 'Target 25', color: 'bad' }], series: [{ key: 'v', name: 'Average', type: 'bar' }] },
      { title: 'Steps of the bottle line change', sub: 'internal steps that can move outside', kind: 'table', head: ['Step', ['min', 'n'], 'Move'], rows: [['Fetch change parts', '6', 'Outside · trolley'], ['Star wheels', '7', 'Inside · quick clamps'], ['Rail width', '4', 'Inside · gauge'], ['Label magazine', '5', 'Outside · second magazine'], ['First-piece check', '6', 'Inside']] }]],
  }),
  'shift-performance': now => {
    const h = hours(now, 8, { act: { base: 940, noise: 60, ramp: [0.5, -120], dec: 0 }, plan: { base: 1000, noise: 0, dec: 0 } }, 'shp');
    return {
      tiles: [{ label: 'Shift B OEE so far', value: '71.6', unit: '%', sub: 'shift A 73.2 · shift C 69.4' }, { label: 'Output against plan', value: '92', unit: '%', sub: 'all lines · hour 5 of 8', st: 'warn' }, { label: 'Best line this shift', value: '80.4', unit: '%', sub: 'moulding bay' }, { label: 'Worst line this shift', value: '61.5', unit: '%', sub: 'packaging · seal jaw', st: 'bad' }, { label: 'Actions open from shift A', value: '3', unit: '', sub: '2 closed this shift' }],
      main: { title: 'Output each hour against plan', sub: 'all lines · thousand units · this shift', legend: [['Actual', 'main'], ['Plan', 'bad', 1]], kind: 'trend', data: h.map(d => ({ ...d, act: d.act / 100, plan: d.plan / 100 })), unit: 'k', dec: 1, series: [{ key: 'act', name: 'Actual', type: 'bar' }, { key: 'plan', name: 'Plan', color: 'bad', dash: '4 3' }] },
      finding: { agent: 'Shift Performance Agent', lines: ['Shift B is 8 % behind plan since hour 3, all of it on packaging line 1 (seal jaw) and the filler (infeed jams).', 'If both are fixed in the next hour the shift ends at 97 % of plan.'], facts: [['Packaging line 1', '−2,900 packs', 'bad'], ['Bottle line 1', '−4,100 bottles', 'bad'], ['CNC cell', '−38 parts']], actions: ['Send the hour-5 update', 'Call maintenance to PK-01', 'Hand over the open actions'] },
      rows: [[
        { title: 'OEE by shift', sub: '% · last 14 days', legend: [['A', 'main', 1], ['B', 'soft', 1], ['C', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { A: { base: 72, drift: 1.4, noise: 1.6, dec: 1 }, B: { base: 70.5, drift: 1.2, noise: 1.8, dec: 1 }, C: { base: 67.5, drift: 1.6, noise: 2, dec: 1 } }, 'shift'), unit: '%', yDomain: [60, 80], series: [{ key: 'A', name: 'Shift A' }, { key: 'B', name: 'Shift B', color: 'soft' }, { key: 'C', name: 'Shift C', color: 'base' }] },
        { title: 'OEE by line and shift', sub: '% · this week', kind: 'table', head: ['Line', ['A', 'n'], ['B', 'n'], ['C', 'n']], rows: [['CNC cell', '74.1', '71.8', '68.9'], ['Moulding bay', '81.2', '80.4', '77.6'], ['Pipe extrusion', '75.8', '74.6', { v: '69.1', neg: true }], ['Bottle line 1', '73.6', '71.9', '70.2'], ['Packaging line 1', '74.4', { v: '61.5', neg: true }, '71.0']] },
        { title: 'Night shift gap', sub: 'OEE points below shift A · by loss', kind: 'rows', data: cats(['Changeover', 'Minor stops', 'Breakdowns', 'Speed'], [1.8, 1.2, 0.9, 0.6]), unit: 'pts', dec: 1 }]],
    };
  },
  'quality-scrap': now => ({
    tiles: [{ label: 'First-pass quality', value: '96.0', unit: '%', sub: 'target 98 %' }, { label: 'Scrap and rework', value: '2.2', unit: '%', sub: 'was 3.1 %' }, { label: 'Scrap value', value: '₹6.8', unit: 'lakh / month', sub: 'material and conversion' }, { label: 'Short shots today', value: '4,330', unit: 'closures', sub: 'IMM-02 cavities 17–24', st: 'bad' }, { label: 'Give-away, EXL-01', value: '3.8', unit: '%', sub: '₹41,000 a day', st: 'warn' }],
    main: { title: 'Reject rate by line', sub: '% · 48 h', legend: [['Moulding', 'main', 1], ['Packaging', 'soft', 1], ['Bottle line', 'base', 1]], kind: 'trend', data: hours(now, 48, { m: { base: 1.4, ramp: [0.58, 2.8], noise: 0.15, dec: 2 }, p: { base: 0.5, step: [0.9, 1.6], noise: 0.06, dec: 2 }, b: { base: 0.45, noise: 0.06, dec: 2 } }, 'rej'), unit: '%', dec: 1, refs: [{ y: 3, label: 'Limit 3 %', color: 'bad' }], series: [{ key: 'm', name: 'Moulding bay' }, { key: 'p', name: 'Packaging', color: 'soft' }, { key: 'b', name: 'Bottle line', color: 'base' }] },
    finding: { agent: 'Quality & Vision Agent', lines: ['Short shots on IMM-02 are all on cavities 17–24, the far end of the runner, and started when barrel zone 3 lost 9 °C.', 'It is the heater band, not the mould. Replace it at the next mould clean; raise zone 2 by 5 °C until then.'], facts: [['Cavities affected', '17–24 of 32', 'bad'], ['Zone 3 temperature', '221 °C · set 232 °C', 'bad'], ['Zone 3 heater current', '61 % of the other zones']], actions: ['Replace zone 3 band', 'Zone 2 +5 °C now', 'Hold lot B-2611-14 for sorting'] },
    rows: [[
      { title: 'Defects by class', sub: 'count · this week · all cameras', kind: 'rows', data: cats(['Short shot', 'Under-fill', 'Seal leak', 'Label skew', 'Flash', 'Bore oversize', 'Pipe ovality'], [410, 260, 220, 140, 96, 64, 38]), unit: 'count' },
      { title: 'Rejects by cavity · IMM-02', sub: 'count · last 8 h', kind: 'chart', data: Array.from({ length: 32 }, (_, i) => ({ name: String(i + 1), v: i >= 16 && i <= 23 ? 120 + Math.round(40 * Math.sin(i)) : 4 + (i % 5), st: i >= 16 && i <= 23 ? 'bad' : undefined })), colorBy: true, unit: 'shots', dec: 0, barSize: 10 },
      { title: 'Scrap value by month', sub: '₹ lakh', kind: 'chart', data: months(now, { v: { base: 9.6, drift: -2.8, noise: 0.4, dec: 1 } }, 'scr'), unit: '₹ lakh', dec: 1, series: [{ key: 'v', name: 'Scrap', type: 'bar' }] }]],
  }),
  'micro-stops': now => ({
    tiles: [{ label: 'Minor stops per shift', value: '31', unit: '', sub: 'target 20 · was 46' }, { label: 'Filler, this hour', value: '19', unit: 'stops', sub: 'normal 6', st: 'bad' }, { label: 'Speed loss', value: '7.6', unit: '%', sub: 'below ideal rate, all lines', st: 'warn' }, { label: 'Lost to minor stops', value: '92', unit: 'h / week', sub: 'nobody writes them down' }, { label: 'Value', value: '₹16.6', unit: 'lakh / month', sub: 'contribution lost' }],
    main: { title: 'Filler minor stops each hour', sub: 'FIL-01 · 48 h', kind: 'trend', data: hours(now, 48, { v: { base: 6, step: [0.82, 13], noise: 1.2, dec: 0, min: 0 } }, 'ms'), unit: 'stops', dec: 0, refs: [{ y: 12, label: 'Limit 12', color: 'bad' }], xRefs: [{ x: tAt(now, 48, HOUR, 0.82), label: 'Changeover to 1 L' }], series: [{ key: 'v', name: 'Minor stops', type: 'bar' }] },
    finding: { agent: 'OEE & Losses Agent', lines: ['Filler stops jumped from 6 to 19 an hour at the changeover to 1 L; 80 % carry the code “infeed jam”.', 'Jams come when accumulation drops below 40 bottles and bottles enter the star wheel tilted. Reset the rails to the 92 mm gauge.'], facts: [['Stops coded “infeed jam”', '80 %', 'bad'], ['Accumulation when jams start', '< 40 bottles'], ['Speed after each jam', '200 bpm for 2 min']], actions: ['Reset rails to 92 mm', 'Raise accumulation set point', 'Watch for one hour'] },
    rows: [[
      { title: 'Minor stops by machine and hour', sub: 'count · today · darker is more', kind: 'heat', rows: ['FIL-01', 'CAP-01', 'LAB-01', 'CPK-01', 'PK-01', 'CTN-01'], cols: Array.from({ length: 16 }, (_, i) => String(i + 6)), values: grid(6, 16, { base: 3, noise: 2, hot: [[0, 10, 12], [0, 11, 14], [0, 12, 13], [0, 13, 15], [0, 14, 13], [0, 15, 12], [4, 13, 6], [4, 14, 7], [4, 15, 6]], seed: 'msh' }), max: 16, unit: 'stops', every: 2, label: 64 },
      { title: 'V-curve · bottle line 1', sub: 'rated speed, bottles a minute', kind: 'chart', data: cats(['Rinser', 'Filler', 'Capper', 'Labeller', 'Case packer'], { v: [270, 250, 265, 275, 290] }).map(d => ({ ...d, st: d.name === 'Filler' ? 'bad' : undefined })), colorBy: true, unit: 'bpm', dec: 0, yDomain: [200, 300] }],
      [{ title: 'Speed against ideal by machine', sub: '% of ideal rate · this shift', kind: 'chart', data: cats(['CNC-03', 'PK-01', 'FIL-01', 'EXL-01', 'IMM-02', 'CTN-01', 'CNC-01', 'CPK-01'], [85.5, 78.9, 88.2, 91, 94, 95.4, 96.1, 97.8]).map(d => ({ ...d, st: d.v < 86 ? 'bad' : d.v < 92 ? 'warn' : undefined })), colorBy: true, unit: '%', yDomain: [70, 100], refs: [{ y: 95, label: 'Band 95 %', color: 'bad' }] }]],
  }),
  'energy-per-unit': now => ({
    tiles: [{ label: 'Energy per 1,000 units', value: '291', unit: 'kWh', sub: 'target 270 · was 318' }, { label: 'Idle energy', value: '14', unit: '%', sub: 'machines on but not making', st: 'warn' }, { label: 'Air header', value: '6.9', unit: 'bar', sub: 'highest user needs 5.6' }, { label: 'Power cost', value: '₹38', unit: 'lakh / month', sub: '₹8.4 per kWh' }, { label: 'Saving open', value: '₹14', unit: 'lakh / yr', sub: '3 actions' }],
    main: { title: 'Energy per 1,000 units', sub: 'kWh · 30 days · plant', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 304, drift: -14, noise: 6, dec: 0 } }, 'kwhu'), unit: 'kWh', dec: 0, refs: [{ y: 270, label: 'Target 270', color: 'bad' }], series: [{ key: 'v', name: 'kWh per 1,000 units' }] },
    finding: { agent: 'Energy per Unit Agent', lines: ['14 % of machine energy is used while machines make nothing: moulding heaters and the extruder barrels stay hot through long stops.', 'Put IMM-03 and IMM-04 heaters on stand-by after 20 minutes idle and lower the air header to 6.4 bar.'], facts: [['Idle energy, moulding', '9,400 kWh / month', 'bad'], ['Air header vs highest user', '6.9 vs 5.6 bar'], ['Saving of both', '₹14 lakh / yr']], actions: ['Heater stand-by after 20 min', 'Air header to 6.4 bar', 'Report idle kWh per shift'] },
    rows: [[
      { title: 'kWh per 1,000 units by line', sub: 'this week', kind: 'chart', data: cats(['CNC cell', 'Moulding', 'Extrusion', 'Bottle line', 'Packaging'], { v: [612, 388, 446, 96, 74] }), unit: 'kWh', dec: 0 },
      { title: 'Idle energy by machine', sub: 'kWh · this week', kind: 'rows', data: cats(['IMM-03', 'EXL-02', 'IMM-04', 'CNC-06', 'IMM-01', 'CNC-04'], [1180, 960, 720, 410, 380, 290]), unit: 'kWh' },
      { title: 'Energy split', sub: '% of plant kWh', kind: 'rows', data: cats(['Moulding', 'Extrusion', 'CNC', 'Bottle and packaging', 'Air', 'Chilled water and other'], [29, 24, 14, 12, 11, 10]), unit: '%' }]],
  }),
});

export default {
  'oee-floor': OeeFloor, 'andon-board': AndonBoard, 'machining-cell': MachiningCell, 'moulding-extrusion': MouldingExtrusion,
  'bottling-line': BottlingLine, 'packaging-line': PackagingLine, 'line-vision': LineVision, 'closure-inspection': ClosureInspection, ...boards,
};
