/* FMCG biscuits: the two vision screens.
   BakeVision      oven-exit camera and NIR on line 2: every biscuit across 12 lanes, defect class, lane map and the bake decision
   FoodSafetyWall  six food-safety cameras as drawn scenes (sieve, hygiene, X-ray, date code, oven deck, dispatch) with detections
   Detections are deterministic for each 10 s tick and follow the live vision tags. */
import React from 'react';
import { Mimic, Title, MiniTrend, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, LiveTile, TVal, HBar, Chip, R, nf, clamp, clock, Biscuit } from './biscuits-ui.jsx';
import { BAKE_CLASSES, LANES, WALL_CAMS } from '../shared/analytics/biscuits.js';

const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84', C_TXT = '#e8edf2', C_DIM = '#8b96a3';
const cam = (size, fill = C_TXT, weight = 500) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono)' });
function Det({ x, y, w, h, label, col = C_BAD, size = 10, below }) {
  const tw = label.length * size * 0.61 + 8; const ly = below ? y + h : y - size - 5;
  return <g><rect x={x} y={y} width={w} height={h} rx="2" style={{ fill: 'none', stroke: col, strokeWidth: 1.6 }} />
    <rect x={x - 0.8} y={ly} width={tw} height={size + 5} style={{ fill: col }} /><text x={x + 3} y={ly + size + 0.5} style={cam(size, '#101418', 700)}>{label}</text></g>;
}
function Overlay({ w, id, text, now, size = 10 }) {
  return <g><rect x={0} y={0} width={w} height={size + 10} style={{ fill: '#000', opacity: 0.45 }} />
    <circle cx={10} cy={size / 2 + 5} r="3.2" fill="#e5484d" className="m-run" /><text x={18} y={size + 4} style={cam(size)}>REC · {id}{text ? ` · ${text}` : ''}</text>
    <text x={w - 6} y={size + 4} textAnchor="end" style={cam(size, C_DIM)}>{clock(now)} IST</text></g>;
}

/* ============================ bake inspection ============================ */
const COLS = 8; // biscuit rows across the frame
const BAKE = { pale: ['#e6c992', '#c9a467'], dark: ['#9a5a24', '#6f3c14'], ok: ['#d4a35f', '#a87634'] };
/** The frame of a tick: a defect class (or none) with a lane and position, weighted by the live tags. */
function frame(n, paleBias, brokenBias) {
  let cls = null;
  if (R('bk' + n) < 0.42) { const w = BAKE_CLASSES.map(k => k.base * (k.key === 'pale' ? paleBias : k.key === 'broken' || k.key === 'mis' ? brokenBias : 1)); const tot = w.reduce((s, v) => s + v, 0); let r = R('bc' + n) * tot; cls = BAKE_CLASSES.find((k, i) => (r -= w[i]) < 0) || BAKE_CLASSES[0]; }
  return { n, cls, lane: Math.floor(R('ln' + n) * LANES), col: 1 + Math.floor(R('cc' + n) * (COLS - 2)), conf: 0.86 + R('cf' + n) * 0.12, row: 1200 + ((n * 37) % 8000) };
}
const decCol = f => (!f.cls ? GOOD : f.cls.act === 'Reject' ? BAD : WARN_T);

function BandCamera({ x, y, w, h, f, now, pale }) {
  const top = 58, lh = (h - 120) / LANES, cw = (w - 40) / COLS; const k = f.cls && f.cls.key;
  const base = pale ? BAKE.pale : BAKE.ok; const col = !f.cls ? C_OK : f.cls.act === 'Reject' ? C_BAD : C_WARN;
  const r = Math.min(lh, cw) * 0.42;
  const bx = 20 + f.col * cw + cw / 2, by = top + f.lane * lh + lh / 2;
  return <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} rx="8" style={{ fill: '#14181d' }} />
    <rect x={0} y={top - 8} width={w} height={LANES * lh + 16} style={{ fill: '#3b3f44' }} />
    {Array.from({ length: 30 }).map((_, i) => <line key={i} x1={i * 26} y1={top - 8} x2={i * 26 - 12} y2={top + LANES * lh + 8} style={{ stroke: '#464b51', strokeWidth: 1 }} />)}
    {Array.from({ length: LANES }).map((_, ln) => Array.from({ length: COLS }).map((__, c) => {
      const cx = 20 + c * cw + cw / 2 + (R(`j${ln}${c}${f.n}`) - 0.5) * 2, cy = top + ln * lh + lh / 2; const hit = ln === f.lane && c === f.col;
      if (hit && k === 'broken') return <g key={ln + '-' + c}><path d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r * 0.2} ${cy - r} L${cx - 1} ${cy + 1} Z`} fill={base[0]} stroke={base[1]} /><path d={`M${cx + r * 0.35} ${cy - r * 0.9} A${r} ${r} 0 0 1 ${cx + 1} ${cy + r} L${cx + 3} ${cy + 1} Z`} fill={base[0]} stroke={base[1]} /></g>;
      if (hit && k === 'mis') return <ellipse key={ln + '-' + c} cx={cx} cy={cy} rx={r * 1.25} ry={r * 0.7} fill={base[0]} stroke={base[1]} />;
      if (hit && k === 'double') return <g key={ln + '-' + c}><Biscuit x={cx - r * 0.45} y={cy} r={r} col={base[0]} edge={base[1]} /><Biscuit x={cx + r * 0.55} y={cy} r={r} col={base[0]} edge={base[1]} /></g>;
      const cc = hit && k === 'pale' ? BAKE.pale : hit && k === 'dark' ? BAKE.dark : base;
      return <Biscuit key={ln + '-' + c} x={cx} y={cy} r={hit && k === 'size' ? r * 1.14 : r} col={cc[0]} edge={cc[1]} holes={!(hit && k === 'docker')} />;
    }))}
    {f.cls && <Det x={bx - cw / 2 + 2} y={by - lh / 2 + 1} w={cw - 4} h={lh - 2} label={`${f.cls.name} ${f.conf.toFixed(2)}`} col={col} size={10} below={f.lane < 3} />}
    {!f.cls && <text x={w - 14} y={46} textAnchor="end" style={cam(11, C_OK, 700)}>BAKE OK · {LANES * COLS} pieces in frame</text>}
    {Array.from({ length: LANES }).map((_, ln) => <text key={ln} x={6} y={top + ln * lh + lh / 2 + 3} style={cam(8, ln === f.lane && f.cls ? col : C_DIM, 700)}>{ln + 1}</text>)}
    <text x={14} y={h - 28} style={cam(10.5, C_DIM)}>Colour camera + NIR moisture across the band · 9.5 m/min · every biscuit</text>
    <text x={14} y={h - 12} style={cam(10.5, C_DIM)}>Detect + classify · on-site GPU server · reject air jets 4 m after the camera</text>
    <Overlay w={w} id="CAM-VIS-L2" text="oven 2 exit · before the cooler" now={now} size={11} />
  </g>;
}

export function BakeVision({ c }) {
  const app = useApp(); const tick = app.tick; const now = Date.now();
  return <Mimic c={c} w={1280} h={740} legend={false} note="each frame stays on screen for 10 s; open any value for its trend">
    <Title x={16} y={30}>Bake inspection at the oven exit · line 2 · cream sandwich shells</Title>
    <BakeBody tick={tick} now={now} />
  </Mimic>;
}
function BakeBody({ tick, now }) {
  const m = useMimic();
  const col = m.read('VIS-L2', 'colour_l'), br = m.read('VIS-L2', 'broken'), mo = m.read('VIS-L2', 'moisture');
  const paleBias = clamp(1 + ((col.v ?? 62) - 62) / 2.2, 0.6, 3.2), brokenBias = clamp((br.v ?? 0.9) / 0.9, 0.6, 2.6);
  const f = frame(tick, paleBias, brokenBias); const dc = decCol(f); const dec = !f.cls ? 'PASS' : f.cls.act.toUpperCase();
  const pale = col.st !== 'good';
  const w = BAKE_CLASSES.map(k => k.base * (k.key === 'pale' ? paleBias : k.key === 'broken' || k.key === 'mis' ? brokenBias : 1)); const wt = w.reduce((s, v) => s + v, 0);
  const total = 1460 * (br.v ?? 0.9) / 0.9; const counts = BAKE_CLASSES.map((k, i) => ({ ...k, n: Math.round(total * w[i] / wt) })).sort((a, b) => b.n - a.n); const mx = Math.max(1, counts[0].n);
  const lanes = Array.from({ length: LANES }, (_, i) => (pale ? (i < 4 ? 1.6 : 0.6) : 0.7) + R('lm' + i) * 0.6 + (i === 0 || i === LANES - 1 ? 0.4 : 0));
  const last = []; for (let s = tick - 1, n = 0; last.length < 6 && n < 400; s--, n++) { const p = frame(s, paleBias, brokenBias); if (p.cls) last.push({ ...p, at: now - (tick - s) * 10000 }); }
  return <g key={tick}>
    <BandCamera x={12} y={44} w={716} h={400} f={f} now={now} pale={pale} />
    <Panel x={740} y={44} w={528} h={200} title="Decision · piece in the frame" sub="SKU Cream vanilla 60 g · batch B-2471" />
    <rect x={756} y={78} width={132} height={84} rx="10" style={{ fill: 'var(--bg)', stroke: dc, strokeWidth: 3 }} />
    <text x={822} y={130} textAnchor="middle" style={T(dec.length > 6 ? 22 : 27, 800, dc)}>{dec}</text>
    <text x={822} y={180} textAnchor="middle" style={T(10, 600, MUT)}>DECISION</text>
    <text x={904} y={90} style={{ ...T(15, 700), ...MONO }}>Lane {f.lane + 1} · row {nf(f.row, 0)}</text>
    <text x={904} y={108} style={T(11, 400, MUT)}>Shell 52 mm · 5.2 g · target L* 62 · moisture below 2.8 %</text>
    <text x={904} y={134} style={T(10, 400, MUT)}>Finding</text><text x={986} y={134} style={T(12, 650, dc)}>{f.cls ? f.cls.name : 'No defect found'}</text>
    <text x={904} y={154} style={T(10, 400, MUT)}>Confidence</text><text x={986} y={154} style={{ ...T(12, 650), ...NUM }}>{f.cls ? `${Math.round(f.conf * 100)} %` : '98 %'}</text>
    <text x={904} y={174} style={T(10, 400, MUT)}>Likely cause</text><text x={986} y={174} style={T(11.5, 400)}>{f.cls ? f.cls.cause : '—'}</text>
    <text x={904} y={194} style={T(10, 400, MUT)}>Action</text><text x={986} y={194} style={T(11.5, 650)}>{!f.cls ? 'None. The piece goes to the cooler.' : f.cls.act === 'Reject' ? 'Air jet rejects it to the rework bin.' : 'Count it. The band step comes from the trend.'}</text>
    <text x={756} y={226} style={T(10, 400, MUT)}>{pale ? 'Lanes 1–4 run pale: they sit over burner Z2-B3, which is off. The other lanes are on colour.' : 'Colour is even across the band. No lane needs a burner check.'}</text>
    <LiveTile a="VIS-L2" t="colour_l" x={740} y={254} w={258} label="Bake colour (L*), all lanes" sub="58–66 · higher is paler" dec={1} />
    <LiveTile a="VIS-L2" t="moisture" x={1010} y={254} w={258} label="Moisture, NIR" sub="limit 2.8 % for 9 months shelf life" dec={2} />
    <LiveTile a="VIS-L2" t="broken" x={740} y={326} w={258} label="Broken and misshapen" sub="limit 2 % · to the rework mill" dec={2} />
    <LiveTile a="VIS-L2" t="diameter" x={1010} y={326} w={258} label="Mean diameter" sub="52 ± 0.8 mm" dec={2} />
    <text x={740} y={414} style={T(10.5, 400, MUT)}>Before the camera, QA took 20 biscuits an hour to the colour chart.</text>
    <text x={740} y={430} style={T(10.5, 400, MUT)}>Now every piece has a colour and a lane, so a dead burner shows in minutes.</text>

    <Panel x={12} y={456} w={420} h={272} title="Findings by class, this shift" sub="pieces" />
    {counts.map((k, i) => <g key={k.key}><text x={24} y={494 + i * 32} style={T(10.8, 400)}>{k.name}</text><text x={24} y={507 + i * 32} style={T(9, 400, MUT)}>{k.cause}</text>
      <HBar x={236} y={488 + i * 32} w={136} h={8} f={k.n / mx} col={k.act === 'Reject' ? BAD : WARN} />
      <text x={420} y={496 + i * 32} textAnchor="end" style={{ ...T(11, 650), ...NUM }}>{nf(k.n, 0)}</text></g>)}

    <Panel x={444} y={456} w={440} h={272} title="Rejects by lane, last hour" sub="% of pieces · lane 1 is the operator side" />
    {lanes.map((v, i) => { const bw = 30, gx = 462 + i * 34, H = 150, top = 494, hh = H * clamp(v / 3, 0, 1); const st = v > 2 ? 'bad' : v > 1.4 ? 'warn' : 'good';
      return <g key={i} onClick={() => m.select('VIS-L2')} style={{ cursor: 'pointer' }}><rect x={gx} y={top + H - hh} width={bw} height={hh} rx="2" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)', opacity: st === 'good' ? 0.55 : 1 }} />
        <text x={gx + bw / 2} y={top + H - hh - 4} textAnchor="middle" style={{ ...T(9, 600, MUT), ...NUM }}>{v.toFixed(1)}</text><text x={gx + bw / 2} y={top + H + 14} textAnchor="middle" style={T(9.5, 400, MUT)}>{i + 1}</text></g>; })}
    <text x={460} y={688} style={T(10, 400, MUT)}>Burner Z2-B3 heats lanes 1 to 4. Edge lanes always run a little higher.</text>
    <text x={460} y={704} style={T(10, 400, MUT)}>A lane pattern points to the oven; a band-wide rise points to the dough.</text>

    <Panel x={896} y={456} w={372} h={272} title="Last findings" sub="time · lane · finding" />
    {last.map((p, i) => <g key={p.n} onClick={() => m.select('VIS-L2')} style={{ cursor: 'pointer' }}>
      {i > 0 && <line x1={908} y1={478 + i * 40} x2={1256} y2={478 + i * 40} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />}
      <text x={908} y={496 + i * 40} style={{ ...T(10.5, 400, MUT), ...MONO }}>{clock(p.at)}</text>
      <text x={976} y={496 + i * 40} style={{ ...T(11, 650), ...MONO }}>L{p.lane + 1}</text>
      <text x={1008} y={496 + i * 40} style={T(11, 400)}>{p.cls.name}</text>
      <text x={976} y={510 + i * 40} style={T(9.5, 400, MUT)}>{Math.round(p.conf * 100)} % · {p.cls.cause.slice(0, 34)}</text>
      <Chip x={1256} y={483 + i * 40} anchor="end" w={58} label={p.cls.act} kind={p.cls.act === 'Reject' ? 'bad' : 'warn'} fill={p.cls.act === 'Reject'} />
    </g>)}
  </g>;
}

/* ============================ food safety camera wall ============================ */
const person = (x, y, s, coat = '#f1f3f5', net = true, glove = true) => <g>
  <circle cx={x} cy={y - 30 * s} r={4.2 * s} fill="#d8b89a" />{net && <path d={`M${x - 4.8 * s} ${y - 31 * s} a${4.8 * s} ${4.8 * s} 0 0 1 ${9.6 * s} 0 z`} fill="#8ec5ff" opacity="0.9" />}
  <rect x={x - 5 * s} y={y - 25 * s} width={10 * s} height={15 * s} rx={2 * s} fill={coat} />
  <rect x={x - 7.5 * s} y={y - 22 * s} width={2.6 * s} height={10 * s} fill={coat} /><rect x={x + 4.9 * s} y={y - 22 * s} width={2.6 * s} height={10 * s} fill={coat} />
  <circle cx={x - 6.2 * s} cy={y - 11 * s} r={1.7 * s} fill={glove ? '#3b82f6' : '#d8b89a'} /><circle cx={x + 6.2 * s} cy={y - 11 * s} r={1.7 * s} fill={glove ? '#3b82f6' : '#d8b89a'} />
  <rect x={x - 4.4 * s} y={y - 10 * s} width={3.6 * s} height={10 * s} fill="#cfd5db" /><rect x={x + 0.8 * s} y={y - 10 * s} width={3.6 * s} height={10 * s} fill="#cfd5db" /></g>;
const pack = (x, y, k, col = '#d9382f') => <g key={k}><rect x={x} y={y} width={46} height={18} rx="3" fill={col} /><rect x={x + 4} y={y + 4} width={18} height={10} rx="2" fill="#f6d27a" /><path d={`M${x} ${y + 9} h-4 M${x + 46} ${y + 9} h4`} stroke={col} strokeWidth="3" /></g>;

const SCENES = {
  sieve({ read, e }) {
    const r = read('SIV-01', 'finds'), sc = read('SIV-01', 'screen_ok'); const find = R('sv' + e) < 0.3;
    const torn = sc.v != null && sc.v < 99.5;
    return { st: torn ? 'bad' : find ? 'warn' : r.st, chip: torn ? 'Screen torn' : find ? 'Foreign matter' : 'Screen clear', status: `Finds this shift: ${nf(r.v, 1)} · screen intact ${nf(sc.v, 0)} % · checked every 15 min`,
      el: <g><rect width="320" height="180" fill="#1a1e23" /><circle cx="160" cy="92" r="78" fill="#9aa2ab" /><circle cx="160" cy="92" r="70" fill="#c8ced4" />
        {Array.from({ length: 15 }).map((_, i) => <g key={i}><line x1={92 + i * 9.5} y1={30} x2={92 + i * 9.5} y2={154} stroke="#a7afb7" strokeWidth="0.8" /><line x1={90} y1={26 + i * 9.5} x2={230} y2={26 + i * 9.5} stroke="#a7afb7" strokeWidth="0.8" /></g>)}
        <ellipse cx="160" cy="98" rx="46" ry="22" fill="#efe6d2" opacity="0.8" />
        {find && <g><path d="M196 70 l18 -3 l-2 4 z" fill="#4b5563" /><circle cx="128" cy="118" r="3" fill="#7c4a1e" /></g>}
        {find ? <Det x={190} y={60} w={30} h={18} label="Plastic sliver 0.91" col={C_WARN} size={8} /> : <Det x={84} y={18} w={152} h={150} label="Screen intact · no find 0.98" col={C_OK} size={8} />}</g> };
  },
  hygiene({ read, e }) {
    const r = read('HYG-01', 'ppe_viol'); const miss = R('hy' + e) < 0.32;
    return { st: miss ? 'warn' : r.st, chip: miss ? 'No hairnet' : 'PPE OK', status: `Hairnet, glove and coat misses in the last hour: ${nf(r.v, 1)} · pest sightings today: ${nf(read('HYG-01', 'pest').v, 0)}`,
      el: <g><rect width="320" height="180" fill="#20262c" /><rect x="0" y="140" width="320" height="40" fill="#cfd5db" opacity="0.25" />
        <rect x="16" y="30" width="70" height="110" fill="#3a434d" /><rect x="22" y="36" width="58" height="98" fill="#56616d" /><text x="26" y="52" style={cam(7, '#f5d90a', 700)}>HYGIENE</text><text x="26" y="62" style={cam(7, '#f5d90a', 700)}>LOBBY</text>
        <rect x="104" y="96" width="40" height="44" fill="#9aa2ab" /><circle cx="124" cy="108" r="7" fill="#c7d2fe" />
        {person(178, 150, 1.6)}{person(250, 152, 1.65, '#f1f3f5', !miss)}
        <Det x={166} y={92} w={26} h={60} label="PPE OK 0.96" col={C_OK} size={8} />
        <Det x={236} y={92} w={28} h={62} label={miss ? 'No hairnet 0.90' : 'PPE OK 0.95'} col={miss ? C_WARN : C_OK} size={8} below /></g> };
  },
  xray({ read, e }) {
    const r = read('XR-L2', 'fb_rej'); const fb = R('xr' + e) < 0.26;
    return { st: fb ? 'bad' : r.st, chip: fb ? 'Foreign body' : 'Pack clear', status: `Foreign body rejects ${nf(r.v, 1)} per h · test pieces passed ${nf(read('XR-L2', 'test_pass').v, 0)} %`,
      el: <g><rect width="320" height="180" fill="#0d1117" /><rect x="40" y="40" width="240" height="100" rx="8" fill="#2b3440" />
        {Array.from({ length: 6 }).map((_, i) => <g key={i}><circle cx={74 + i * 34} cy={90} r="20" fill="#5b6b7d" /><circle cx={74 + i * 34} cy={90} r="12" fill="#6e8296" opacity="0.6" /></g>)}
        {fb && <rect x="186" y="80" width="6" height="14" rx="1" fill="#f8fafc" transform="rotate(28 189 87)" />}
        {fb ? <Det x={176} y={72} w={26} h={30} label="Metal 1.2 mm 0.95" col={C_BAD} size={8} below /> : <Det x={44} y={44} w={232} h={92} label="6 of 6 pieces · no foreign body 0.98" col={C_OK} size={8} below />}</g> };
  },
  code({ read, e }) {
    const r = read('OCR-01', 'code_ok'); const bad = R('cd' + e) < 0.24;
    return { st: bad ? 'warn' : r.st, chip: bad ? 'Code smudged' : 'Code correct', status: `Code legible and correct: ${nf(r.v, 1)} % · wrong label or film caught this week: ${nf(read('OCR-01', 'label_mismatch').v, 0)}`,
      el: <g><rect width="320" height="180" fill="#1b2026" /><rect x="0" y="118" width="320" height="18" fill="#3a4048" />
        {[0, 1, 2].map(i => <g key={i} transform={`translate(${24 + i * 100} 52)`}><rect width="88" height="64" rx="5" fill="#d9382f" /><rect x="8" y="10" width="40" height="22" rx="3" fill="#f6d27a" />
          <rect x="6" y="40" width="76" height="18" fill="#f6f1e7" /><text x="10" y="49" style={{ fontSize: 6.5, fontFamily: 'var(--mono)', fill: '#111', fontWeight: 700, opacity: bad && i === 1 ? 0.25 : 1 }}>BEST BEFORE 06/27</text><text x="10" y="56" style={{ fontSize: 6, fontFamily: 'var(--mono)', fill: '#111', opacity: bad && i === 1 ? 0.25 : 1 }}>B-2471 · RBP · L1</text></g>)}
        {[0, 1, 2].map(i => <Det key={i} x={28 + i * 100} y={90} w={80} h={22} label={bad && i === 1 ? 'Not legible 0.88' : 'OCR match'} col={bad && i === 1 ? C_WARN : C_OK} size={7.5} below />)}</g> };
  },
  oven({ read, e }) {
    const r = read('HYG-01', 'zone_intr'); const inZone = R('ov' + e) < 0.28;
    return { st: inZone ? 'bad' : r.st, chip: inZone ? 'Person on the deck' : 'Deck clear', status: `Entries into the oven and robot zones this shift: ${nf(r.v, 0)} · zone 2 at ${nf(read('OVN-L2', 'z2_temp').v, 0)} °C`,
      el: <g><rect width="320" height="180" fill="#1b1e22" /><rect x="0" y="62" width="320" height="56" fill="#59626c" /><rect x="0" y="66" width="320" height="10" fill="#7b848e" />
        {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={12 + i * 52} y={40} width={10} height={22} fill="#454c54" />)}
        <path d="M0 118 H320 V180 H0 Z" fill="#2a3037" /><path d="M0 130 H320" stroke="#f5d90a" strokeWidth="2" strokeDasharray="8 5" />
        <ellipse cx="160" cy="92" rx="170" ry="40" fill="#ff8a1f" opacity="0.08" />
        {inZone ? person(150, 64, 1.3) : person(40, 172, 1.4)}
        {inZone ? <Det x={138} y={20} w={24} h={46} label="Person on the hot deck 0.93" col={C_BAD} size={8} below /> : <Det x={28} y={126} w={24} h={48} label="Outside the line 0.96" col={C_OK} size={8} />}</g> };
  },
  dispatch({ read, e }) {
    const n = 4 + Math.floor(R('dp' + e) * 3); const short = R('ds' + e) < 0.2;
    return { st: short ? 'warn' : 'good', chip: short ? 'Short pallet' : 'Count matches', status: `Cartons counted: ${nf(read('OCR-01', 'cartons_h').v, 0)} per h · pallet ${short ? '47 of 48' : '48 of 48'} cartons · invoice INV-88412`,
      el: <g><rect width="320" height="180" fill="#1f262d" /><rect x="0" y="146" width="320" height="34" fill="#30363d" />
        <rect x="40" y="136" width="150" height="10" fill="#a98d62" />
        {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 4 }).map((__, c) => (short && r === 0 && c === 3 ? null : <g key={r + '-' + c}><rect x={44 + c * 36} y={104 - r * 26} width={34} height={24} fill="#c9a76b" stroke="#8a6d3b" /><rect x={50 + c * 36} y={110 - r * 26} width={14} height={6} fill="#d9382f" /></g>)))}
        <rect x="220" y="60" width="80" height="86" fill="#2f6fb0" /><rect x="230" y="70" width="60" height="30" fill="#9cc3e6" />
        <Det x={40} y={24} w={148} h={112} label={short ? 'Cartons 15 of 16 on top layer' : `Pallet ${n} of 6 · 48 cartons`} col={short ? C_WARN : C_OK} size={8} below /></g> };
  },
};

function WallTile({ cm, x, y, w, h, tick, now }) {
  const m = useMimic(); const e = `${cm.id}|${tick}`;
  const s = SCENES[cm.scene]({ read: m.read, e }); const sh = h - 78; const kind = s.st === 'bad' ? 'bad' : s.st === 'warn' ? 'warn' : 'good';
  return <g onClick={() => m.select(cm.asset)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: s.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: s.st === 'bad' ? BAD : s.st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: s.st === 'good' ? 1 : 1.8 }} />
    <svg x={x + 6} y={y + 6} width={w - 12} height={sh} viewBox="0 0 320 180" preserveAspectRatio="none">{s.el}<Overlay w={320} id={cm.id} now={now} size={8} /></svg>
    <text x={x + 12} y={y + sh + 26} style={T(12.5, 700)}>{cm.title}</text>
    <Chip x={x + w - 12} y={y + sh + 13} anchor="end" label={s.chip} kind={kind} fill={kind !== 'good'} />
    <text x={x + 12} y={y + sh + 42} style={T(10.5, 400, MUT)}>{cm.loc}</text>
    <text x={x + 12} y={y + sh + 60} style={{ ...T(10.5, 400), ...NUM }}>{s.status}</text>
  </g>;
}

export function FoodSafetyWall({ c }) {
  const app = useApp(); const tick = app.tick; const now = Date.now();
  return <Mimic c={c} w={1280} h={740} legend={false} note="one model server on site reads all cameras; every alert keeps a snapshot for the FSSAI and BRCGS audit trail">
    <Title x={16} y={30}>Food safety camera wall · sieve, hygiene, X-ray, date code, oven deck and dispatch</Title>
    {WALL_CAMS.map((cm, i) => <WallTile key={cm.id} cm={cm} x={12 + (i % 3) * 422} y={44 + Math.floor(i / 3) * 344} w={412} h={336} tick={tick} now={now} />)}
  </Mimic>;
}
