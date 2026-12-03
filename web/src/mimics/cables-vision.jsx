/* Conductors and cables: the two vision screens.
   SurfaceVision  camera view of the sheathed cable on sheath line 2: surface defects, print OCR and the decision for this length
   VisionWall     six plant cameras as drawn scenes with detections and a status line
   Scenes are drawn SVG with fixed camera colours. Detections are deterministic for each 10 s tick and follow the live vision tags. */
import React from 'react';
import { Mimic, Title, MiniTrend, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { T, MUT, BAD, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, TVal, HBar, Chip, R, nf, clamp, clock } from './cables-ui.jsx';
import { SURF_CLASSES, PRINT_TEXT, WALL_CAMS } from '../shared/analytics/cables.js';

const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84', C_TXT = '#e8edf2', C_DIM = '#8b96a3';
const cam = (size, fill = C_TXT, weight = 500) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono)' });

/** Detection box with a label tag. */
function Det({ x, y, w, h, label, col = C_BAD, size = 10, below }) {
  const tw = label.length * size * 0.61 + 8; const ly = below ? y + h : y - size - 5;
  return <g><rect x={x} y={y} width={w} height={h} rx="2" style={{ fill: 'none', stroke: col, strokeWidth: 1.6 }} />
    <rect x={x - 0.8} y={ly} width={tw} height={size + 5} style={{ fill: col }} /><text x={x + 3} y={ly + size + 0.5} style={{ ...cam(size, '#101418', 700) }}>{label}</text></g>;
}
/** Camera overlay: id, REC dot and time. */
function Overlay({ w, id, text, now, size = 10 }) {
  return <g><rect x={0} y={0} width={w} height={size + 10} style={{ fill: '#000', opacity: 0.45 }} />
    <circle cx={10} cy={size / 2 + 5} r="3.2" fill="#e5484d" className="m-run" /><text x={18} y={size + 4} style={cam(size)}>REC · {id}{text ? ` · ${text}` : ''}</text>
    <text x={w - 6} y={size + 4} textAnchor="end" style={cam(size, C_DIM)}>{clock(now)} IST</text></g>;
}

/* ============================ cable surface and print ============================ */
const DRUM = 'D-5142';
/** The frame of a given tick: metre mark, defect class (or none), confidence and camera view. */
function frame(n, lumpBias) {
  let cls = null;
  if (R('df' + n) < 0.36) { const w = SURF_CLASSES.map(k => k.base * (k.key === 'lump' ? lumpBias : 1)); const tot = w.reduce((s, v) => s + v, 0); let r = R('cl' + n) * tot; cls = SURF_CLASSES.find((k, i) => (r -= w[i]) < 0) || SURF_CLASSES[0]; }
  return { n, mtr: 640 + ((n * 4) % 1800), cls, conf: 0.86 + R('cf' + n) * 0.12, view: Math.floor(R('vw' + n) * 4), px: 0.3 + R('px' + n) * 0.4, mm: 0.8 + R('mm' + n) * 2.2 };
}
const decisionOf = f => (!f.cls ? 'PASS' : f.cls.act.toUpperCase());
const actionOf = f => (!f.cls ? 'No action. The length goes to the drum.' : f.cls.act === 'Hold' ? 'Hold the drum. Cut out this length at rewinding.' : f.cls.act === 'Reprint' ? 'Print this length again at rewinding.' : 'Mark the position. Repair at rewinding.');
const decCol = f => (!f.cls ? GOOD : f.cls.act === 'Hold' ? BAD : WARN_T);

function CableCamera({ x, y, w, h, f, now }) {
  const cy = 176, ch = 96, top = cy - ch / 2, bot = cy + ch / 2; const k = f.cls && f.cls.key; const dx = w * f.px;
  const col = !f.cls ? C_OK : f.cls.act === 'Hold' ? C_BAD : C_WARN; const lab = f.cls ? `${f.cls.name} ${f.conf.toFixed(2)}` : '';
  const txt = `${PRINT_TEXT.brand}  ${PRINT_TEXT.size}  ${PRINT_TEXT.type}  ${PRINT_TEXT.volt}  ${PRINT_TEXT.year}   ${String(f.mtr).padStart(4, '0')} M`;
  let mark = null, box = null;
  if (k === 'lump') { mark = <g><ellipse cx={dx} cy={top + 3} rx="20" ry="11" fill="#0e1013" /><ellipse cx={dx - 4} cy={top - 2} rx="9" ry="3" fill="#4a525c" /></g>; box = [dx - 28, top - 16, 56, 36]; }
  if (k === 'neck') { mark = <g><ellipse cx={dx} cy={top - 1} rx="34" ry="9" fill="#39434e" /><ellipse cx={dx} cy={bot + 1} rx="34" ry="9" fill="#39434e" /></g>; box = [dx - 42, top - 8, 84, ch + 16]; }
  if (k === 'pinhole') { mark = <g><circle cx={dx} cy={cy - 22} r="3.4" fill="#aeb6bf" /><circle cx={dx} cy={cy - 22} r="7" fill="none" stroke="#5b646e" strokeWidth="1.4" /></g>; box = [dx - 16, cy - 38, 32, 32]; }
  if (k === 'scratch') { mark = <g><path d={`M${dx - 70} ${cy + 30} l140 -5`} stroke="#8d96a0" strokeWidth="1.6" /><path d={`M${dx - 40} ${cy + 35} l90 -3`} stroke="#6d7680" strokeWidth="1" /></g>; box = [dx - 78, cy + 18, 156, 24]; }
  if (k === 'burn') { mark = <g><ellipse cx={dx} cy={cy + 26} rx="26" ry="12" fill="#5a3a22" opacity="0.9" /><ellipse cx={dx + 6} cy={cy + 28} rx="11" ry="5" fill="#8a5a2c" opacity="0.8" /></g>; box = [dx - 34, cy + 8, 68, 36]; }
  if (k === 'streak') { mark = <rect x={dx - 90} y={top + 12} width={180} height={9} fill="#5c6570" opacity="0.8" />; box = [dx - 96, top + 5, 192, 23]; }
  const below = k === 'scratch' || k === 'burn';
  return <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} rx="8" style={{ fill: '#14181d' }} />
    <rect x={0} y={60} width={w} height={236} style={{ fill: '#39434e' }} />
    {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={40 + i * 80} y1={60} x2={40 + i * 80} y2={296} style={{ stroke: '#434e5a', strokeWidth: 1 }} />)}
    <rect x={0} y={top} width={w} height={ch} fill="#0e1013" />
    <rect x={0} y={top + 10} width={w} height={14} fill="#3a4048" opacity="0.8" /><rect x={0} y={top + 26} width={w} height={5} fill="#262b31" /><rect x={0} y={bot - 14} width={w} height={14} fill="#050607" />
    {mark}
    <text x={34} y={cy + 9} style={{ fontSize: 17, fontFamily: 'var(--mono)', fontWeight: 700, fill: '#f1f3f5', letterSpacing: '.06em', opacity: k === 'print' ? 0.22 : 0.95 }}>{txt}</text>
    {k === 'print' ? <Det x={26} y={cy - 12} w={w - 60} h={30} label={`Print not legible ${f.conf.toFixed(2)}`} col={C_WARN} size={11} below />
      : <Det x={26} y={cy - 12} w={w - 60} h={30} label={`OCR 0.${97 + (f.n % 3)} · text and metre mark match the order`} col={C_OK} size={10} below />}
    {box && <Det x={box[0]} y={box[1]} w={box[2]} h={box[3]} label={lab} col={col} size={11} below={below} />}
    {!f.cls && <text x={w - 14} y={84} textAnchor="end" style={cam(11, C_OK, 700)}>SURFACE OK 0.{97 + (f.n % 3)}</text>}
    {[0, 1, 2, 3].map(i => { const tx = 14 + i * 100, hit = f.cls && k !== 'print' && i === f.view;
      return <g key={i}><rect x={tx} y={306} width={92} height={50} rx="3" style={{ fill: '#39434e', stroke: hit ? col : '#4b5662', strokeWidth: hit ? 2 : 1 }} /><rect x={tx + 1} y={322} width={90} height={18} fill="#0e1013" /><rect x={tx + 1} y={325} width={90} height={3} fill="#3a4048" />
        {hit && <circle cx={tx + 92 * f.px} cy={331} r="4" fill="none" stroke={col} strokeWidth="1.4" />}
        <text x={tx + 4} y={317} style={cam(8.5, hit ? col : C_DIM, hit ? 700 : 500)}>{i * 90}°</text></g>; })}
    <text x={424} y={326} style={cam(10, C_DIM)}>4 cameras around the cable</text>
    <text x={424} y={342} style={cam(10, C_DIM)}>line speed 22 m/min · 100 % of the length</text>
    <Overlay w={w} id="CAM-CSV-01" text="sheath line 2 · after the cooling trough" now={now} size={11} />
    <text x={12} y={h - 10} style={cam(10.5, C_DIM)}>Detect + classify + OCR · on-site GPU server · snapshot kept for every finding</text>
  </g>;
}

export function SurfaceVision({ c }) {
  const app = useApp(); const tick = app.tick; const now = Date.now();
  return <Mimic c={c} w={1280} h={740} legend={false} note="each frame stays on screen for 10 s; open any value for its trend">
    <Title x={16} y={30}>Cable surface and print inspection · sheath line 2</Title>
    <SurfBody tick={tick} now={now} />
  </Mimic>;
}
function SurfBody({ tick, now }) {
  const m = useMimic();
  const lp = m.read('CSV-01', 'lumps'), dk = m.read('CSV-01', 'defects_km');
  const bias = clamp((lp.v || 3) / (lp.def?.base || 3), 0.6, 2.4);
  const f = frame(tick, bias); const dc = decCol(f); const dec = decisionOf(f);
  const w = SURF_CLASSES.map(k => k.base * (k.key === 'lump' ? bias : 1)); const wt = w.reduce((s, v) => s + v, 0); const total = (dk.v || 0.8) * 168;
  const counts = SURF_CLASSES.map((k, i) => ({ ...k, n: Math.round(total * w[i] / wt) })).sort((a, b) => b.n - a.n); const mx = Math.max(1, counts[0].n);
  const last = []; for (let s = tick - 1, n = 0; last.length < 6 && n < 400; s--, n++) { const p = frame(s, bias); if (p.cls) last.push({ ...p, at: now - (tick - s) * 10000 }); }
  return <g key={tick}>
    <CableCamera x={12} y={44} w={716} h={388} f={f} now={now} />
    <Panel x={740} y={44} w={528} h={200} title="Decision · length in the frame" sub={`drum ${DRUM} · order SO-48217`} />
    <rect x={756} y={78} width={132} height={84} rx="10" style={{ fill: 'var(--bg)', stroke: dc, strokeWidth: 3 }} />
    <text x={822} y={130} textAnchor="middle" style={T(dec.length > 6 ? 22 : 27, 800, dc)}>{dec}</text>
    <text x={822} y={180} textAnchor="middle" style={T(10, 600, MUT)}>DECISION</text>
    <text x={904} y={90} style={{ ...T(15, 700), ...MONO }}>{DRUM} · {nf(f.mtr, 0)} m</text>
    <text x={904} y={108} style={T(11, 400, MUT)}>3.5C × 300 mm² A2XFY 1.1 kV · outer sheath, black</text>
    <text x={904} y={134} style={T(10, 400, MUT)}>Finding</text><text x={986} y={134} style={T(12, 650, dc)}>{f.cls ? f.cls.name : 'No defect found'}</text>
    <text x={904} y={154} style={T(10, 400, MUT)}>Confidence</text><text x={986} y={154} style={{ ...T(12, 650), ...NUM }}>{f.cls ? `${Math.round(f.conf * 100)} %` : '98 %'}{f.cls && f.cls.key !== 'print' ? ` · size ${nf(f.mm, 1)} mm · camera ${f.view * 90}°` : ''}</text>
    <text x={904} y={174} style={T(10, 400, MUT)}>Likely cause</text><text x={986} y={174} style={T(11.5, 400)}>{f.cls ? f.cls.cause : '—'}</text>
    <text x={904} y={194} style={T(10, 400, MUT)}>Action</text><text x={986} y={194} style={T(11.5, 650)}>{actionOf(f)}</text>
    <text x={756} y={226} style={T(10, 400, MUT)}>Print read: {f.cls && f.cls.key === 'print' ? 'not legible' : `${PRINT_TEXT.brand} ${PRINT_TEXT.size} ${PRINT_TEXT.type} ${PRINT_TEXT.volt} ${PRINT_TEXT.year}, metre mark ${nf(f.mtr, 0)}`}</text>
    <LiveTile a="CSV-01" t="defects_km" x={740} y={254} w={258} label="Surface defects per km" sub="limit 2 per km" dec={2} />
    <LiveTile a="CSV-01" t="lumps" x={1010} y={254} w={258} label="Lumps and neck-downs, this shift" sub="limit 10 · screen pack and moisture" dec={0} />
    <LiveTile a="CSV-01" t="print_ok" x={740} y={326} w={258} label="Print legible and correct" sub="limit 98 % · text from the order" dec={1} />
    <LiveTile a="CSV-01" t="inspected" x={1010} y={326} w={258} label="Length inspected, this shift" sub="every metre, all four sides" dec={1} />
    <text x={740} y={410} style={T(10.5, 400, MUT)}>Before the camera, the operator checked the surface by eye and by hand.</text>
    <text x={740} y={425} style={T(10.5, 400, MUT)}>Now each finding has a metre position, so rewinding repairs only that place.</text>

    <Panel x={12} y={444} w={420} h={284} title="Findings by class, last 7 days" sub="count" />
    {counts.map((k, i) => <g key={k.key}><text x={24} y={484 + i * 33} style={T(10.8, 400)}>{k.name}</text><text x={24} y={497 + i * 33} style={T(9, 400, MUT)}>{k.cause}</text>
      <HBar x={236} y={478 + i * 33} w={136} h={8} f={k.n / mx} col={k.act === 'Hold' ? BAD : '#e8a317'} />
      <text x={420} y={486 + i * 33} textAnchor="end" style={{ ...T(11, 650), ...NUM }}>{nf(k.n, 0)}</text></g>)}

    <Panel x={444} y={444} w={456} h={284} title="Last findings" sub="time · metre mark · finding · action" />
    {last.map((p, i) => <g key={p.n} onClick={() => m.select('CSV-01')} style={{ cursor: 'pointer' }}>
      {i > 0 && <line x1={456} y1={468 + i * 42} x2={888} y2={468 + i * 42} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />}
      <text x={456} y={486 + i * 42} style={{ ...T(10.5, 400, MUT), ...MONO }}>{clock(p.at)}</text>
      <text x={524} y={486 + i * 42} style={{ ...T(11, 650), ...MONO }}>{nf(p.mtr, 0)} m</text>
      <text x={596} y={486 + i * 42} style={T(11, 400)}>{p.cls.name}</text>
      <text x={524} y={501 + i * 42} style={T(9.8, 400, MUT)}>{Math.round(p.conf * 100)} % confidence · {p.cls.cause}</text>
      <Chip x={888} y={474 + i * 42} anchor="end" w={62} label={p.cls.act} kind={p.cls.act === 'Hold' ? 'bad' : 'warn'} fill={p.cls.act === 'Hold'} />
    </g>)}

    <Panel x={912} y={444} w={356} h={284} title="Surface defects per km, last 24 h" sub="CSV-01" />
    <MiniTrend a="CSV-01" t="defects_km" x={928} y={474} w={324} h={70} />
    {[['Sheath line 1, defects per km', 'SH-01', 'surface_defects', 2], ['Sheath line 2, defects per km', 'SH-02', 'surface_defects', 2], ['Model confidence, average', 'CSV-01', 'conf', 1], ['Drum label mismatches caught, this week', 'PK-01', 'label_mismatch', 0], ['Armour wire gaps seen today', 'STV-01', 'armour_gap', 0]].map(([n, a, t, d], i) => <g key={n}>
      <line x1={924} y1={564 + i * 28} x2={1256} y2={564 + i * 28} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
      <text x={924} y={583 + i * 28} style={T(10.8, 400)}>{n}</text><TVal a={a} t={t} x={1256} y={583 + i * 28} dec={d} unit /></g>)}
    <text x={924} y={718} style={T(9.5, 400, MUT)}>Lumps and pinholes rise when the compound is wet.</text>
  </g>;
}

/* ============================ camera wall ============================ */
const fig = (x, y, s, vest, helmet = '#f5d90a') => <g>
  <circle cx={x} cy={y - 30 * s} r={4.2 * s} fill="#d8b89a" />{helmet && <path d={`M${x - 4.6 * s} ${y - 31 * s} a${4.6 * s} ${4.6 * s} 0 0 1 ${9.2 * s} 0 z`} fill={helmet} />}
  <rect x={x - 5 * s} y={y - 25 * s} width={10 * s} height={14 * s} rx={2 * s} fill={vest ? '#f76808' : '#3d4a5c'} />
  <rect x={x - 4.4 * s} y={y - 11 * s} width={3.6 * s} height={11 * s} fill="#27303b" /><rect x={x + 0.8 * s} y={y - 11 * s} width={3.6 * s} height={11 * s} fill="#27303b" /></g>;
const drumFace = (x, y, r, k) => <g key={k}><circle cx={x} cy={y} r={r} fill="#a98d62" /><circle cx={x} cy={y} r={r} fill="none" stroke="#6b5a3a" strokeWidth="1.2" /><circle cx={x} cy={y} r={r * 0.62} fill="none" stroke="#7d6843" strokeWidth="0.8" /><circle cx={x} cy={y} r={r * 0.2} fill="#3a3329" />
  {[0, 60, 120].map(a => <line key={a} x1={x - r} y1={y} x2={x + r} y2={y} transform={`rotate(${a} ${x} ${y})`} stroke="#7d6843" strokeWidth="0.7" />)}</g>;

const SCENES = {
  strander({ read, e }) {
    const r = read('STV-01', 'missing_wire'); const brk = R('st' + e) < 0.35; const miss = 5;
    return { st: r.st !== 'good' ? r.st : brk ? 'bad' : 'good', chip: brk ? 'Broken wire' : 'All wires present', status: `Wire events today: ${nf(r.v, 0)} · bird-caging or lay gaps: ${nf(read('STV-01', 'birdcage').v, 0)} · line stop by camera`,
      el: <g><rect width="320" height="180" fill="#171b20" /><rect x="0" y="150" width="320" height="30" fill="#232a31" />
        {Array.from({ length: 12 }).map((_, i) => (brk && i === miss ? <path key={i} d={`M0 ${14 + i * 14} L70 ${40 + i * 9} q14 10 4 26`} stroke="#d5dae0" strokeWidth="2" fill="none" /> : <line key={i} x1={0} y1={14 + i * 14} x2={176} y2={84 + i * 1.6} stroke="#c9d0d8" strokeWidth="2" />))}
        <rect x="170" y="64" width="26" height="58" rx="3" fill="#59626c" /><rect x="176" y="80" width="14" height="26" fill="#22272d" />
        <rect x="196" y="82" width="124" height="22" fill="#b9c0c8" />{Array.from({ length: 11 }).map((_, i) => <line key={i} x1={200 + i * 11} y1={82} x2={210 + i * 11} y2={104} stroke="#7b848e" strokeWidth="1.4" />)}
        {brk ? <Det x={62} y={76} w={40} h={44} label="Broken wire 0.93" col={C_BAD} size={8} below /> : <Det x={150} y={58} w={64} h={70} label="24 of 24 wires 0.98" col={C_OK} size={8} />}
        <Det x={222} y={76} w={84} h={34} label="Lay even 0.96" col={C_OK} size={8} below /></g> };
  },
  winding({ read, e }) {
    const r = read('DWV-01', 'crossed_turns'), fc = read('DWV-01', 'flange_clear'); const cross = R('wd' + e) < 0.4;
    return { st: fc.st !== 'good' ? fc.st : cross ? 'warn' : 'good', chip: cross ? 'Crossed turn' : 'Layer even', status: `Crossed turns today: ${nf(r.v, 0)} · lowest flange clearance ${nf(fc.v, 0)} mm (limit 40 mm)`,
      el: <g><rect width="320" height="180" fill="#181c21" /><rect x="0" y="160" width="320" height="20" fill="#252b32" />
        <rect x="64" y="46" width="192" height="100" fill="#9aa2ab" />
        {Array.from({ length: 24 }).map((_, i) => <line key={i} x1={68 + i * 8} y1={46} x2={68 + i * 8} y2={146} stroke="#6c757f" strokeWidth="1.3" />)}
        {cross && <path d="M150 46 L176 146" stroke="#e8edf2" strokeWidth="3.4" />}
        <rect x="50" y="18" width="14" height="146" rx="2" fill="#a98d62" /><rect x="256" y="18" width="14" height="146" rx="2" fill="#a98d62" />
        <line x1="40" y1="96" x2="280" y2="96" stroke="#3a3329" strokeWidth="5" />
        <line x1="286" y1="18" x2="286" y2="46" stroke={C_OK} strokeWidth="1.2" /><text x="290" y="36" style={cam(8, fc.st === 'good' ? C_OK : C_BAD, 700)}>{nf(fc.v, 0)}</text>
        {cross ? <Det x={142} y={42} w={42} h={108} label="Crossed turn 0.90" col={C_WARN} size={8} /> : <Det x={62} y={42} w={196} h={108} label="Layer even · traverse OK 0.97" col={C_OK} size={8} />}</g> };
  },
  yard({ read, e }) {
    const loc = read('DWV-01', 'located'); const k = Math.floor(R('yd' + e) * 3); const id = ['D-5142', 'D-5098', 'D-4977'][k], so = ['SO-48217', 'SO-48190', 'SO-48102'][k], slot = ['C-14', 'C-09', 'C-17'][k];
    return { st: loc.st, chip: `Row ${slot}`, status: `${nf(loc.v, 1)} % of ${nf(read('YD-01', 'drums_in_yard').v, 0)} drums have a known location · ${nf(read('YD-01', 'locate_time').v, 0)} min to find a drum`,
      el: <g><rect width="320" height="180" fill="#1f262d" /><rect x="0" y="0" width="320" height="50" fill="#2d3a47" /><rect x="0" y="140" width="320" height="40" fill="#30363d" />
        {[0, 1, 2, 3, 4, 5].map(i => drumFace(30 + i * 52, 70, 20, 'b' + i))}
        {[0, 1, 2].map(i => drumFace(62 + i * 100, 116, 38, 'f' + i))}
        <rect x={138} y={104} width={48} height={26} fill="#f4f4f0" /><text x={141} y={114} style={{ fontSize: 6.5, fontFamily: 'var(--mono)', fill: '#111', fontWeight: 700 }}>{id}</text><text x={141} y={122} style={{ fontSize: 5.8, fontFamily: 'var(--mono)', fill: '#111' }}>{so}</text><text x={141} y={128} style={{ fontSize: 5.8, fontFamily: 'var(--mono)', fill: '#111' }}>500 M A2XFY</text>
        <Det x={134} y={100} w={56} h={34} label={`OCR ${id} · row ${slot}`} col={C_OK} size={8} below />
        <Det x={122} y={76} w={80} h={80} label="Drum 0.98" col={C_OK} size={8} /></g> };
  },
  furnace({ read, e }) {
    const r = read('SFV-01', 'ppe_viol'); const noShield = R('fu' + e) < 0.4;
    return { st: r.st !== 'good' ? r.st : noShield ? 'warn' : 'good', chip: noShield ? 'PPE missing' : 'PPE OK', status: `PPE misses in the last hour: ${nf(r.v, 0)} · smoke and fire score ${nf(read('SFV-01', 'smoke_score').v, 0)} (alarm at 30)`,
      el: <g><rect width="320" height="180" fill="#1a1d21" /><rect x="0" y="146" width="320" height="34" fill="#2b3037" />
        <rect x="0" y="22" width="120" height="124" fill="#444b54" /><rect x="22" y="62" width="70" height="60" rx="3" fill="#ff8a1f" /><rect x="30" y="70" width="54" height="46" rx="2" fill="#ffd27a" opacity="0.9" /><ellipse cx="60" cy="120" rx="80" ry="30" fill="#ff8a1f" opacity="0.14" />
        <rect x="128" y="126" width="60" height="20" fill="#9aa2ab" /><rect x="134" y="118" width="48" height="8" fill="#c3cad1" />
        {fig(170, 150, 1.5, true)}{fig(226, 156, 1.6, true, noShield ? null : '#f5d90a')}
        <Det x={160} y={100} w={22} h={52} label="Person · PPE OK 0.96" col={C_OK} size={8} />
        <Det x={214} y={102} w={24} h={56} label={noShield ? 'No helmet 0.91' : 'PPE OK 0.95'} col={noShield ? C_WARN : C_OK} size={8} below />
        <Det x={18} y={58} w={78} h={68} label="Furnace door open" col={C_WARN} size={8} /></g> };
  },
  cage({ read, e }) {
    const r = read('SFV-01', 'zone_intr'); const inZone = R('cg' + e) < 0.3;
    return { st: inZone ? 'bad' : r.st, chip: inZone ? 'Person in the zone' : 'Zone clear', status: `Zone entries this shift: ${nf(r.v, 0)} · armour wire gaps today: ${nf(read('STV-01', 'armour_gap').v, 0)}`,
      el: <g><rect width="320" height="180" fill="#191d22" /><rect x="0" y="140" width="320" height="40" fill="#2a3037" />
        <path d="M40 180 L92 140 H300 L320 160 V180 Z" fill="#f5d90a" opacity="0.28" /><path d="M40 180 L92 140 H300" stroke="#f5d90a" strokeWidth="2" fill="none" strokeDasharray="8 5" />
        <circle cx="200" cy="84" r="62" fill="#3d454e" /><circle cx="200" cy="84" r="62" fill="none" stroke="#6a737d" strokeWidth="3" />
        {Array.from({ length: 10 }).map((_, i) => { const a = (i / 10) * Math.PI * 2; return <circle key={i} cx={200 + Math.cos(a) * 44} cy={84 + Math.sin(a) * 44} r="9" fill="#8d96a0" stroke="#525b65" strokeWidth="1.2" />; })}
        <circle cx="200" cy="84" r="12" fill="#14181d" />
        {inZone ? fig(118, 168, 1.5, true) : fig(40, 164, 1.4, true)}
        {inZone ? <Det x={106} y={118} w={24} h={52} label="Person in the cage zone 0.94" col={C_BAD} size={8} /> : <Det x={30} y={118} w={21} h={48} label="Person outside 0.96" col={C_OK} size={8} />}
        <Det x={134} y={18} w={132} h={132} label="Cage running" col={C_WARN} size={8} /></g> };
  },
  loading({ read, e }) {
    const mis = R('ld' + e) < 0.22; const n = 2 + Math.floor(R('ln' + e) * 2);
    return { st: mis ? 'bad' : read('YD-01', 'otif').st, chip: mis ? 'Wrong drum' : 'Drums match the order', status: `Trucks loaded today: ${nf(read('YD-01', 'trucks').v, 0)} · label mismatches this week: ${nf(read('PK-01', 'label_mismatch').v, 0)} · on time in full ${nf(read('YD-01', 'otif').v, 0)} %`,
      el: <g><rect width="320" height="180" fill="#1b2026" /><rect x="0" y="150" width="320" height="30" fill="#2a3037" />
        <rect x="16" y="120" width="230" height="10" fill="#59626c" /><rect x="246" y="70" width="58" height="60" rx="4" fill="#2f6fb0" /><rect x="262" y="78" width="34" height="22" fill="#9cc3e6" />
        {[60, 130, 262].map(wx => <g key={wx}><circle cx={wx} cy={140} r="13" fill="#111" /><circle cx={wx} cy={140} r="5" fill="#59626c" /></g>)}
        {Array.from({ length: n + 1 }).map((_, i) => drumFace(52 + i * 62, 88, 30, 'l' + i))}
        <rect x={98} y={78} width={36} height={18} fill="#f4f4f0" /><text x={100} y={86} style={{ fontSize: 5.8, fontFamily: 'var(--mono)', fill: '#111', fontWeight: 700 }}>{mis ? 'D-5077' : 'D-5143'}</text><text x={100} y={93} style={{ fontSize: 5.2, fontFamily: 'var(--mono)', fill: '#111' }}>{mis ? 'SO-48190' : 'SO-48217'}</text>
        <Det x={94} y={74} w={44} h={26} label={mis ? 'OCR: drum is not for SO-48217' : 'OCR D-5143 · match'} col={mis ? C_BAD : C_OK} size={8} below />
        <Det x={18} y={54} w={(n + 1) * 62 + 6} h={68} label={`Drums ${n + 1} of 4 on the truck`} col={C_OK} size={8} /></g> };
  },
};

function WallTile({ cm, x, y, w, h, tick, now }) {
  const m = useMimic(); const e = `${cm.id}|${tick}`;
  const s = SCENES[cm.scene]({ read: m.read, e }); const sh = h - 78;
  const kind = s.st === 'bad' ? 'bad' : s.st === 'warn' ? 'warn' : 'good';
  return <g onClick={() => m.select(cm.asset)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: s.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: s.st === 'bad' ? BAD : s.st === 'warn' ? '#e8a317' : 'var(--m-eq-3)', strokeWidth: s.st === 'good' ? 1 : 1.8 }} />
    <svg x={x + 6} y={y + 6} width={w - 12} height={sh} viewBox="0 0 320 180" preserveAspectRatio="none">{s.el}<Overlay w={320} id={cm.id} now={now} size={8} /></svg>
    <text x={x + 12} y={y + sh + 26} style={T(12.5, 700)}>{cm.title}</text>
    <Chip x={x + w - 12} y={y + sh + 13} anchor="end" label={s.chip} kind={kind} fill={kind !== 'good'} />
    <text x={x + 12} y={y + sh + 42} style={T(10.5, 400, MUT)}>{cm.loc}</text>
    <text x={x + 12} y={y + sh + 60} style={{ ...T(10.5, 400), ...NUM }}>{s.status}</text>
  </g>;
}

export function VisionWall({ c }) {
  const app = useApp(); const tick = app.tick; const now = Date.now();
  return <Mimic c={c} w={1280} h={740} legend={false} note="one model server on site reads all cameras; every alert keeps a snapshot as proof">
    <Title x={16} y={30}>Camera wall · conductor, drums, safety and dispatch</Title>
    {WALL_CAMS.map((cm, i) => <WallTile key={cm.id} cm={cm} x={12 + (i % 3) * 422} y={44 + Math.floor(i / 3) * 344} w={412} h={336} tick={tick} now={now} />)}
  </Mimic>;
}
