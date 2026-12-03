/* Textiles: the two vision screens.
   PackageVision  camera view of yarn package inspection station 1 with class, confidence and grade
   VisionWall     six plant cameras as drawn scenes with detections and a status line
   Scenes are drawn SVG with fixed camera colours. Detections are deterministic for each 10 s tick and follow the live vision tags. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { T, MUT, BAD, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, Chip, R, nf, clamp, clock } from './textiles-ui.jsx';
import { PKG_CLASSES, PKG_BY_KEY, PKG_LINES, WALL_CAMS } from '../shared/analytics/textiles.js';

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

/* ============================ package inspection ============================ */
const SERIAL0 = 482100;
/** The package with a given serial: line, defect class (or none) and confidence. */
function pkg(serial, fluffBias) {
  let line = PKG_LINES[Math.floor(R('ln' + Math.floor(serial / 4)) * PKG_LINES.length)];
  let cls = null;
  if (R('df' + serial) < 0.3) {
    const w = PKG_CLASSES.map(k => k.base * (k.key === 'fluff' ? fluffBias : 1)); const tot = w.reduce((s, v) => s + v, 0);
    let r = R('cl' + serial) * tot; cls = PKG_CLASSES.find((k, i) => (r -= w[i]) < 0) || PKG_CLASSES[0];
  }
  if (cls && cls.key === 'fluff' && fluffBias > 1.3 && R('fl' + serial) < 0.8) line = PKG_LINES[0];
  return { serial, id: `${line.id}-${String(serial).slice(-5)}`, line, cls, conf: 0.87 + R('cf' + serial) * 0.12, pos: 1 + Math.floor(R('ps' + serial) * line.positions) };
}
const gradeOf = p => (p.cls ? p.cls.grade : 'A');
const actionOf = p => (!p.cls ? 'Send to packing' : p.cls.grade === 'B' ? 'Downgrade to B grade, pack on the B line' : p.cls.key === 'tubecolour' ? 'Stop: check the merge before packing' : 'Reject: send to rewinding or waste');

/** One yarn package seen from the end face. */
function PackageFace({ cx, cy, p, focus }) {
  const k = p.cls && p.cls.key; const tube = k === 'tubecolour' ? '#7fa8c9' === p.line.tube ? '#d98a6a' : '#7fa8c9' : p.line.tube; const r = 84;
  const col = !p.cls ? C_OK : p.cls.grade === 'C' ? C_BAD : C_WARN; const lab = p.cls ? `${p.cls.short} ${p.conf.toFixed(2)}` : `Package OK ${(0.97 + R('ok' + p.serial) * 0.025).toFixed(2)}`;
  let box = [cx - r - 6, cy - r - 6, 2 * r + 12, 2 * r + 12]; let mark = null;
  if (k === 'fluff') { box = [cx + 22, cy - 80, 62, 54]; mark = <g style={{ stroke: '#fff', strokeWidth: 1.1, fill: 'none' }}>{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${cx + 34 + i * 7} ${cy - 62 + i * 5} q${6 + i} ${-10 - i * 2} ${14 + i * 2} ${-8 - i}`} />)}</g>; }
  if (k === 'overthrown') { box = [cx - 62, cy - 30, 96, 30]; mark = <path d={`M${cx - 56} ${cy - 8} Q${cx - 10} ${cy - 30} ${cx + 30} ${cy - 12}`} style={{ stroke: '#fff', strokeWidth: 1.6, fill: 'none' }} />; }
  if (k === 'stain') { box = [cx - 70, cy + 14, 50, 42]; mark = <g><ellipse cx={cx - 46} cy={cy + 34} rx="17" ry="12" style={{ fill: '#6b5a3a', opacity: 0.75 }} /><ellipse cx={cx - 38} cy={cy + 42} rx="8" ry="5" style={{ fill: '#4d3f27', opacity: 0.8 }} /></g>; }
  if (k === 'ribbon') { box = [cx + 30, cy - 46, 46, 92]; mark = <g style={{ fill: 'none', stroke: '#b9ae93', strokeWidth: 2.6 }}><path d={`M${cx + 40} ${cy - 44} A60 60 0 0 1 ${cx + 40} ${cy + 44}`} /><path d={`M${cx + 48} ${cy - 46} A68 68 0 0 1 ${cx + 48} ${cy + 46}`} /></g>; }
  if (k === 'bulge') { box = [cx + 56, cy - 34, 44, 68]; mark = <path d={`M${cx + 72} ${cy - 30} Q${cx + 104} ${cy} ${cx + 72} ${cy + 30} Z`} style={{ fill: '#ece6d8', stroke: '#b9ae93', strokeWidth: 1 }} />; }
  if (k === 'stitch') { box = [cx - 84, cy - 58, 46, 52]; mark = <path d={`M${cx - 76} ${cy - 20} l12 -8 l-6 -8 l12 -8 l-6 -8 l12 -6`} style={{ stroke: '#fff', strokeWidth: 1.4, fill: 'none' }} />; }
  if (k === 'tube') { box = [cx - 34, cy - 34, 68, 68]; mark = <path d={`M${cx + 10} ${cy - 26} l8 10 l-10 4 z`} style={{ fill: '#14181d' }} />; }
  if (k === 'tubecolour') box = [cx - 34, cy - 34, 68, 68];
  if (k === 'tail') { box = [cx - 26, cy + 18, 52, 22]; }
  return <g>
    <ellipse cx={cx + 5} cy={cy + 8} rx={r + 3} ry={r} style={{ fill: '#000', opacity: 0.35 }} />
    {k === 'bulge' && mark}
    <circle cx={cx} cy={cy} r={r} style={{ fill: '#ece6d8' }} />
    {[72, 60, 48].map(q => <circle key={q} cx={cx} cy={cy} r={q} style={{ fill: 'none', stroke: '#d6cfbd', strokeWidth: 0.8 }} />)}
    <circle cx={cx} cy={cy} r={28} style={{ fill: tube }} /><circle cx={cx} cy={cy} r={19} style={{ fill: '#14181d' }} />
    {k !== 'tail' && <path d={`M${cx - 6} ${cy + 28} q4 8 12 4`} style={{ stroke: '#fff', strokeWidth: 1.2, fill: 'none' }} />}
    {k !== 'bulge' && mark}
    {p.cls ? <Det x={box[0]} y={box[1]} w={box[2]} h={box[3]} label={lab} col={col} size={11} below={k === 'tail' || k === 'stain'} /> : <Det x={box[0]} y={box[1]} w={box[2]} h={box[3]} label={lab} col={col} size={10} below />}
    <text x={cx} y={cy + r + 34} textAnchor="middle" style={cam(11, focus ? C_TXT : C_DIM, focus ? 700 : 500)}>{p.id} · {p.line.merge}</text>
  </g>;
}

function PkgCamera({ x, y, w, h, pk, now }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} rx="8" style={{ fill: '#14181d' }} />
    <rect x={0} y={78} width={w} height={h - 150} style={{ fill: '#232a32' }} />
    {Array.from({ length: 18 }).map((_, i) => <line key={i} x1={20 + i * 40} y1={78} x2={20 + i * 40} y2={h - 72} style={{ stroke: '#2e3741', strokeWidth: 2 }} />)}
    <rect x={0} y={74} width={w} height={5} style={{ fill: '#3a444f' }} /><rect x={0} y={h - 73} width={w} height={5} style={{ fill: '#3a444f' }} />
    <rect x={w / 2 - 112} y={62} width={224} height={h - 118} rx="4" style={{ fill: 'none', stroke: C_TXT, strokeWidth: 1, strokeDasharray: '6 5', opacity: 0.5 }} />
    <text x={w / 2} y={56} textAnchor="middle" style={cam(10, C_DIM)}>INSPECTION FRAME</text>
    {pk.map((p, i) => <PackageFace key={p.serial} cx={w / 2 + (i - 1) * 228} cy={h / 2 - 2} p={p} focus={i === 1} />)}
    <Overlay w={w} id="CAM-PIS-01" text="inspection station 1 · conveyor to packing" now={now} size={11} />
    <text x={12} y={h - 12} style={cam(10.5, C_DIM)}>Detect + classify · 4 cameras per package · on-site GPU server · snapshot kept for every reject</text>
  </g>;
}

function shiftHours(now) { const d = new Date(now + 5.5 * 3600e3); const hrs = d.getUTCHours() + d.getUTCMinutes() / 60; return Math.max(0.5, ((hrs - 6 + 24) % 8)); }

export function PackageVision({ c }) {
  const app = useApp(); const tick = app.tick; const now = Date.now();
  return <Mimic c={c} w={1280} h={740} legend={false} note="each frame stays on screen for 10 s; open any value for its trend">
    <Title x={16} y={30}>Yarn package inspection · station 1 · grade before packing</Title>
    <PkgBody c={c} tick={tick} now={now} />
  </Mimic>;
}
function PkgBody({ c, tick, now }) {
  const m = useMimic();
  const bf = m.read('PIS-01', 'broken_fil'), ag = m.read('PIS-01', 'a_grade'), rj = m.read('PIS-01', 'reject_rate'), ins = m.read('PIS-01', 'inspected');
  const bias = clamp((bf.v || 2.4) / (bf.def?.base || 2.4), 0.6, 2.2);
  const base = SERIAL0 + tick * 3; const pk = [0, 1, 2].map(i => pkg(base + i, bias)); const f = pk[1]; const g = gradeOf(f);
  const gc = g === 'A' ? GOOD : g === 'B' ? WARN_T : BAD;
  /* counts this shift */
  const el = shiftHours(now); const total = Math.round((ins.v || 540) * el); const nonA = total * (100 - (ag.v || 95.4)) / 100;
  const w = PKG_CLASSES.map(k => k.base * (k.key === 'fluff' ? bias : 1)); const wt = w.reduce((s, v) => s + v, 0);
  const counts = PKG_CLASSES.map((k, i) => ({ ...k, n: Math.round(nonA * w[i] / wt) })).sort((a, b) => b.n - a.n); const mx = Math.max(1, counts[0].n);
  /* last rejects */
  const last = []; for (let s = base - 1, n = 0; last.length < 6 && n < 400; s--, n++) { const p = pkg(s, bias); if (p.cls) last.push({ ...p, at: now - Math.ceil((base - s) / 3) * 10000 }); }
  /* grade mix by line */
  const dHot = m.read('DTY-04', 'heater_temp').st !== 'good';
  const mix = PKG_LINES.map((l, i) => { const a = l.id === 'P1' ? (ag.v || 95.4) - (bias > 1.3 ? 1.9 : 0.2) : l.id === 'D4' ? (dHot ? 91.8 : 95.9) : 96.2 + i * 0.25; const cg = l.id === 'D4' && dHot ? 5.6 : (100 - a) * 0.3; return { l, a, b: 100 - a - cg, c: cg }; });
  return <g key={tick}>
    <PkgCamera x={12} y={44} w={716} h={388} pk={pk} now={now} />
    <Panel x={740} y={44} w={528} h={200} title="Grade decision · package in the frame" sub={`${f.line.name} · position ${f.pos}`} />
    <rect x={756} y={76} width={112} height={112} rx="10" style={{ fill: 'var(--bg)', stroke: gc, strokeWidth: 3 }} />
    <text x={812} y={152} textAnchor="middle" style={T(74, 800, gc)}>{g}</text>
    <text x={812} y={206} textAnchor="middle" style={T(10, 600, MUT)}>GRADE</text>
    <text x={884} y={90} style={{ ...T(15, 700), ...MONO }}>{f.id}</text>
    <text x={884} y={108} style={T(11, 400, MUT)}>{f.line.product} · merge {f.line.merge}</text>
    <text x={884} y={134} style={T(10, 400, MUT)}>Finding</text><text x={966} y={134} style={T(12, 650, gc)}>{f.cls ? f.cls.name : 'No defect found'}</text>
    <text x={884} y={154} style={T(10, 400, MUT)}>Confidence</text><text x={966} y={154} style={{ ...T(12, 650), ...NUM }}>{f.cls ? `${Math.round(f.conf * 100)} %` : '98 %'}</text>
    <text x={884} y={174} style={T(10, 400, MUT)}>Likely cause</text><text x={966} y={174} style={T(11.5, 400)}>{f.cls ? f.cls.cause : '—'}</text>
    <text x={884} y={194} style={T(10, 400, MUT)}>Action</text><text x={966} y={194} style={T(11.5, 650)}>{actionOf(f)}</text>
    <text x={884} y={224} style={T(10, 400, MUT)}>Tube colour read: matches merge {f.cls && f.cls.key === 'tubecolour' ? '— NO' : f.line.merge}. Tail end: {f.cls && f.cls.key === 'tail' ? 'missing' : 'present'}.</text>
    <LiveTile a="PIS-01" t="a_grade" x={740} y={254} w={258} label="A grade at inspection, this shift" sub="limit 94 % · target 97 %" dec={1} />
    <LiveTile a="PIS-01" t="reject_rate" x={1010} y={254} w={258} label="Packages rejected (C grade)" sub="limit 2 %" dec={2} />
    <LiveTile a="PIS-01" t="broken_fil" x={740} y={326} w={258} label="Packages with broken filaments" sub="limit 4 % · from POY line 1 mainly" dec={1} />
    <Tile x={1010} y={326} w={258} label="Packages inspected, this shift" value={nf(total, 0)} unit="" sub={`${nf(ins.v, 0)} per hour · every package, both faces`} onClick={() => m.select('PIS-01')} />
    <text x={740} y={410} style={T(10.5, 400, MUT)}>Every 1 % of yarn moved from B grade to A grade is worth about ₹1.6 crore a year</text>
    <text x={740} y={425} style={T(10.5, 400, MUT)}>at 612 t/day and a ₹7 per kg price gap (demo values).</text>

    <Panel x={12} y={444} w={420} h={284} title="Findings by defect class, this shift" sub="packages" />
    {counts.map((k, i) => <g key={k.key}><text x={24} y={482 + i * 26.5} style={T(10.8, 400)}>{k.name}</text>
      <HBar x={232} y={474 + i * 26.5} w={140} h={8} f={k.n / mx} col={k.grade === 'C' ? BAD : '#e8a317'} />
      <text x={420} y={482 + i * 26.5} textAnchor="end" style={{ ...T(11, 650), ...NUM }}>{nf(k.n, 0)}</text></g>)}

    <Panel x={444} y={444} w={456} h={284} title="Last downgrades and rejects" sub="time · package · finding · grade" />
    {last.map((p, i) => <g key={p.serial} onClick={() => m.select(p.line.bank)} style={{ cursor: 'pointer' }}>
      {i > 0 && <line x1={456} y1={468 + i * 42} x2={888} y2={468 + i * 42} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />}
      <text x={456} y={486 + i * 42} style={{ ...T(10.5, 400, MUT), ...MONO }}>{clock(p.at)}</text>
      <text x={524} y={486 + i * 42} style={{ ...T(11, 650), ...MONO }}>{p.id}</text>
      <text x={616} y={486 + i * 42} style={T(11, 400)}>{p.cls.name}</text>
      <text x={524} y={501 + i * 42} style={T(9.8, 400, MUT)}>{p.line.name} · position {p.pos} · {p.cls.cause}</text>
      <Chip x={888} y={474 + i * 42} anchor="end" w={30} label={p.cls.grade} kind={p.cls.grade === 'C' ? 'bad' : 'warn'} fill />
    </g>)}

    <Panel x={912} y={444} w={356} h={284} title="Grade mix today, by line" sub="A · B · C, %" />
    {mix.map((r, i) => { const bx = 924, bw = 332, y = 492 + i * 56; const wa = bw * r.a / 100, wb = Math.max(3, bw * r.b / 100 * 3), wc = Math.max(3, bw * r.c / 100 * 3); const sc = bw / (wa + wb + wc);
      return <g key={r.l.id} onClick={() => m.select(r.l.bank)} style={{ cursor: 'pointer' }}>
        <text x={bx} y={y - 8} style={T(11, 650)}>{r.l.name} <tspan style={T(10, 400, MUT)}>· {r.l.product}</tspan></text>
        <rect x={bx} y={y} width={wa * sc} height={12} rx="2" style={{ fill: GOOD, opacity: 0.8 }} /><rect x={bx + wa * sc} y={y} width={wb * sc} height={12} style={{ fill: '#e8a317' }} /><rect x={bx + (wa + wb) * sc} y={y} width={wc * sc} height={12} rx="2" style={{ fill: BAD }} />
        <text x={bx} y={y + 27} style={{ ...T(10.5, 400, MUT), ...NUM }}>A {nf(r.a, 1)} · B {nf(r.b, 1)} · C {nf(r.c, 1)}</text>
        {r.a < 94 && <text x={bx + bw} y={y + 27} textAnchor="end" style={T(10, 700, BAD)}>below 94 % limit</text>}</g>; })}
    <text x={924} y={718} style={T(9.5, 400, MUT)}>B and C bars are drawn 3 times wider so that they can be seen.</text>
  </g>;
}

/* ============================ camera wall ============================ */
const fig = (x, y, s, vest, helmet = '#f5d90a') => <g>
  <circle cx={x} cy={y - 30 * s} r={4.2 * s} fill="#d8b89a" /><path d={`M${x - 4.6 * s} ${y - 31 * s} a4.6 4.6 0 0 1 ${9.2 * s} 0 z`} fill={helmet} transform={`scale(1)`} />
  <rect x={x - 5 * s} y={y - 25 * s} width={10 * s} height={14 * s} rx={2 * s} fill={vest ? '#f76808' : '#3d4a5c'} />
  <rect x={x - 4.4 * s} y={y - 11 * s} width={3.6 * s} height={11 * s} fill="#27303b" /><rect x={x + 0.8 * s} y={y - 11 * s} width={3.6 * s} height={11 * s} fill="#27303b" /></g>;

const SCENES = {
  spinneret({ read, e }) {
    const n = Math.round(read('SPV-01', 'drips').v || 0); const flag = R('sp' + e) < 0.55;
    const dots = []; [18, 30, 42, 54].forEach((rr, ri) => { const k = 10 + ri * 6; for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2 + ri * 0.2; dots.push([160 + Math.cos(a) * rr * 1.25, 94 + Math.sin(a) * rr]); } });
    return { st: n > 6 ? 'bad' : flag ? 'warn' : 'good', chip: flag ? 'Wipe again' : 'Face clean', status: `${n} faces flagged this shift · ${nf(read('SPV-01', 'wipes_done').v, 0)} wipes checked · ${nf(read('SPV-01', 'line_breaks').v, 0)} line breaks seen in 1 h`,
      el: <g><rect width="320" height="180" fill="#101317" /><ellipse cx="160" cy="94" rx="92" ry="74" fill="#3b4148" /><ellipse cx="160" cy="94" rx="84" ry="67" fill="#596069" /><ellipse cx="160" cy="94" rx="80" ry="63" fill="#6d757f" />
        {dots.map(([dx, dy], i) => <circle key={i} cx={dx} cy={dy} r="1.5" fill="#1b1f24" />)}
        {flag && <g><ellipse cx="204" cy="118" rx="6" ry="4" fill="#d9c98f" /><path d="M204 121 q1 7 -1 11" stroke="#d9c98f" strokeWidth="2" fill="none" /><path d="M118 70 q-9 -4 -12 6" stroke="#e8edf2" strokeWidth="1" fill="none" /></g>}
        {flag ? <g><Det x={192} y={108} w={24} h={28} label="Polymer drip 0.93" col={C_BAD} size={8} /><Det x={100} y={62} w={24} h={18} label="Bent filament 0.88" col={C_WARN} size={8} /></g> : <Det x={76} y={28} w={168} h={132} label="Spinneret face clean 0.98" col={C_OK} size={8} />}</g> };
  },
  blowroom({ read, e }) {
    const r = read('BRV-01', 'contaminants'); const k = Math.floor(R('br' + e) * 3);
    const items = [[{ x: 96, y: 78, w: 46, h: 16, l: 'Polypropylene 0.94', p: <path d="M100 88 q14 -10 22 0 t16 -2" stroke="#3aa0ff" strokeWidth="2.2" fill="none" /> }, { x: 208, y: 112, w: 30, h: 18, l: 'Jute 0.91', p: <path d="M212 126 l8 -8 l4 6 l10 -8" stroke="#b98a3e" strokeWidth="2" fill="none" /> }],
      [{ x: 150, y: 96, w: 30, h: 22, l: 'Coloured fibre 0.92', p: <path d="M154 112 q10 -14 22 -4" stroke="#e5484d" strokeWidth="2.2" fill="none" /> }],
      [{ x: 60, y: 108, w: 34, h: 20, l: 'Cloth piece 0.89', p: <rect x="66" y="112" width="20" height="11" fill="#7a5cc7" transform="rotate(-12 76 118)" /> }, { x: 224, y: 72, w: 42, h: 16, l: 'Polypropylene 0.95', p: <path d="M228 82 q12 -8 20 0 t14 -1" stroke="#3aa0ff" strokeWidth="2.2" fill="none" /> }]][k];
    return { st: r.st, chip: `${items.length} found`, status: `${nf(r.v, 0)} ejected per hour · ${nf(read('BRV-01', 'pp_share').v, 0)} % polypropylene · eject efficiency ${nf(read('BRV-01', 'eject_eff').v, 1)} %`,
      el: <g><rect width="320" height="180" fill="#171b20" /><rect x="0" y="52" width="320" height="100" fill="#262c33" />
        {Array.from({ length: 34 }).map((_, i) => <ellipse key={i} cx={12 + (i * 37) % 300} cy={64 + ((i * 53) % 78)} rx={13 + (i % 4) * 3} ry={8 + (i % 3) * 2} fill="#eef0ea" opacity={0.82 + (i % 3) * 0.06} />)}
        {items.map((it, i) => <g key={i}>{it.p}<Det x={it.x} y={it.y} w={it.w} h={it.h} label={it.l} col={C_BAD} size={8} /></g>)}</g> };
  },
  forklift({ read, e }) {
    const near = R('fk' + e) < 0.4; const noVest = R('fv' + e) < 0.35; const fx = near ? 150 : 196;
    return { st: near ? 'bad' : noVest ? 'warn' : 'good', chip: near ? 'Too close' : noVest ? 'PPE missing' : 'Zone clear', status: `${nf(read('WHC-01', 'fork_prox').v, 0)} close passes this shift · ${nf(read('WHC-01', 'ppe_viol').v, 0)} PPE misses · siren and lamp on the forklift`,
      el: <g><rect width="320" height="180" fill="#1b2026" /><path d="M0 180 L96 60 H224 L320 180 Z" fill="#2c333b" />
        <path d="M0 60 H96 L0 180 Z" fill="#3a3329" /><path d="M320 60 H224 L320 180 Z" fill="#3a3329" />
        {[0, 1, 2].map(i => <g key={i}><rect x={6 + i * 20} y={74 + i * 0} width={16} height={86 - i * 22} fill="#a98d62" opacity="0.8" transform={`translate(${i * 6} ${i * 6})`} /><rect x={298 - i * 26} y={80} width={16} height={80 - i * 22} fill="#a98d62" opacity="0.8" /></g>)}
        <path d="M70 180 L128 92 H140 L92 180 Z" fill="#f5d90a" opacity="0.55" />
        <g transform={`translate(${fx} 96)`}><rect x="0" y="8" width="44" height="26" rx="3" fill="#e8a317" /><rect x="8" y="-12" width="24" height="22" fill="none" stroke="#e8edf2" strokeWidth="2" /><rect x="-6" y="-16" width="4" height="52" fill="#8b96a3" /><rect x="-22" y="30" width="18" height="3" fill="#8b96a3" /><circle cx="10" cy="38" r="6" fill="#111" /><circle cx="36" cy="38" r="6" fill="#111" /></g>
        {fig(104, 150, 1.25, !noVest)}
        <Det x={fx - 24} y={76} w={74} h={66} label="Forklift 0.97" col={near ? C_BAD : C_OK} size={8} />
        <Det x={94} y={104} w={21} h={48} label={noVest ? 'Person · no vest 0.90' : 'Person · PPE OK 0.95'} col={noVest || near ? C_WARN : C_OK} size={8} below />
        {near && <g><line x1={116} y1={128} x2={fx - 24} y2={118} stroke={C_BAD} strokeWidth="1.2" strokeDasharray="3 2" /><text x={(116 + fx - 24) / 2} y={114} textAnchor="middle" style={cam(8, C_BAD, 700)}>1.8 m</text></g>}</g> };
  },
  godown({ read, e }) {
    const r = read('WHC-01', 'smoke_score'); const smoke = (r.v || 0) > 12; const cone = !smoke && R('gd' + e) < 0.45;
    return { st: smoke ? 'bad' : cone ? 'warn' : 'good', chip: smoke ? 'Smoke' : cone ? 'Fallen cone' : 'No smoke', status: `Smoke score ${nf(r.v, 1)} (alarm at 30) · fallen cones or spills today: ${nf(read('WHC-01', 'fallen_cone').v, 0)}`,
      el: <g><rect width="320" height="180" fill="#181c21" /><rect x="0" y="146" width="320" height="34" fill="#2a3037" />
        {[[10, 70], [84, 52], [158, 70], [232, 46]].map(([sx, sy], i) => <g key={i}>{Array.from({ length: Math.ceil((146 - sy) / 24) }).map((_, rr) => [0, 1, 2].map(cc => <rect key={rr + '-' + cc} x={sx + cc * 22} y={sy + rr * 24} width={21} height={23} fill={['#b5946a', '#a98d62', '#bfa076'][(rr + cc + i) % 3]} stroke="#6b5a3a" strokeWidth="0.6" />))}</g>)}
        {smoke && <g opacity="0.75">{[[250, 40, 22], [262, 24, 18], [244, 12, 14]].map(([sx, sy, sr], i) => <ellipse key={i} cx={sx} cy={sy} rx={sr} ry={sr * 0.6} fill="#9aa3ad" opacity={0.55 - i * 0.12} />)}</g>}
        {cone && <g><path d="M118 160 l22 -5 l2 9 l-22 4 z" fill="#ece6d8" /><circle cx="141" cy="160" r="4.5" fill="#d98a6a" /></g>}
        {smoke ? <Det x={222} y={2} w={64} h={52} label={`Smoke ${(0.6 + clamp((r.v - 12) / 60, 0, 0.35)).toFixed(2)}`} col={C_BAD} size={8} below /> : cone ? <Det x={112} y={150} w={38} h={22} label="Fallen cone 0.91" col={C_WARN} size={8} /> : <Det x={6} y={40} w={300} h={110} label="No smoke or flame 0.99" col={C_OK} size={8} />}</g> };
  },
  dispatch({ read, e }) {
    const r = read('DSP-01', 'count_var'); const lot = ['D4-2611-18', 'P1-2611-07', 'F1-2611-11'][Math.floor(R('ds' + e) * 3)]; const mer = { D: 'M-1508', P: 'M-2504', F: 'M-0753' }[lot[0]]; const mis = R('dm' + e) < 0.25;
    return { st: mis ? 'bad' : r.st, chip: mis ? 'Lot mismatch' : 'Lot and count OK', status: `${nf(read('DSP-01', 'trucks').v, 0)} trucks loaded today · count variance ${nf(r.v, 2)} ${r.unit} · on time in full ${nf(read('DSP-01', 'otif').v, 1)} %`,
      el: <g><rect width="320" height="180" fill="#1a1f25" /><rect x="0" y="150" width="320" height="30" fill="#2a3037" />
        <rect x="196" y="24" width="120" height="126" fill="#39424d" /><rect x="204" y="32" width="104" height="118" fill="#12161a" />
        {[0, 1, 2, 3].map(rr => [0, 1, 2, 3].map(cc => <rect key={rr + '' + cc} x={24 + cc * 34} y={50 + rr * 25} width={33} height={24} fill={['#b5946a', '#bfa076'][(rr + cc) % 2]} stroke="#6b5a3a" strokeWidth="0.6" />))}
        <rect x="20" y="150" width="144" height="6" fill="#8a6a3c" />
        <rect x="60" y="78" width="60" height="38" fill="#f4f4f0" /><text x="64" y="90" style={{ fontSize: 6.5, fontFamily: 'var(--mono)', fill: '#111', fontWeight: 700 }}>LOT {lot}</text><text x="64" y="100" style={{ fontSize: 6.5, fontFamily: 'var(--mono)', fill: '#111' }}>MERGE {mis ? 'M-0752' : mer}</text><text x="64" y="110" style={{ fontSize: 6.5, fontFamily: 'var(--mono)', fill: '#111' }}>48 CONES A</text>
        <Det x={58} y={76} w={64} h={42} label={mis ? `OCR: merge is not ${mer}` : `OCR ${lot} · match`} col={mis ? C_BAD : C_OK} size={8} below />
        <Det x={22} y={48} w={140} h={104} label="Cartons 16 of 16 on pallet" col={C_OK} size={8} /></g> };
  },
  sliver({ read, e }) {
    const r = read('CD-01', 'sliver_cv'); const thick = R('sl' + e) < 0.35;
    return { st: r.st !== 'good' ? r.st : thick ? 'warn' : 'good', chip: thick ? 'Thick place' : 'Sliver even', status: `Card sliver CV ${nf(r.v, 2)} ${r.unit} · ${nf(read('CD-01', 'neps').v, 0)} neps ${read('CD-01', 'neps').unit}`,
      el: <g><rect width="320" height="180" fill="#171b20" /><ellipse cx="110" cy="112" rx="78" ry="52" fill="#39424d" /><ellipse cx="110" cy="108" rx="70" ry="45" fill="#20262d" />
        {[40, 32, 24, 16, 8].map((q, i) => <ellipse key={q} cx={110 + (i % 2) * 5} cy={108 + i} rx={q * 1.55} ry={q} fill="none" stroke="#f1f1ea" strokeWidth="5" opacity="0.92" />)}
        <path d="M150 84 Q220 40 320 34" stroke="#f1f1ea" strokeWidth="6" fill="none" />
        {thick && <ellipse cx="238" cy="50" rx="9" ry="6.5" fill="#f1f1ea" />}
        {thick ? <Det x={224} y={38} w={28} h={24} label="Thick place 0.87" col={C_WARN} size={8} below /> : <Det x={200} y={24} w={112} h={40} label="Sliver even 0.97" col={C_OK} size={8} />}
        <Det x={34} y={58} w={152} h={104} label="Can 82 % full" col={C_OK} size={8} below /></g> };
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
    <Title x={16} y={30}>Camera wall · quality, safety and dispatch</Title>
    {WALL_CAMS.map((cm, i) => <WallTile key={cm.id} cm={cm} x={12 + (i % 3) * 422} y={44 + Math.floor(i / 3) * 344} w={412} h={336} tick={tick} now={now} />)}
  </Mimic>;
}
