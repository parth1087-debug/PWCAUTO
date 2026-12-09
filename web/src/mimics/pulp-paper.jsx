/* Smart Pulp & Paper (Vanasree Paper & Board, Hosapete): CD profile scanner map, web break map, mill flows, camera wall, web inspection and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- CD profile: QCS scanner map, profiles and actuators ---------------- */
const ZONES = 60, SCANS = 24, STREAK = [33, 34, 35, 36];
/** Moisture deviation from the sheet average (% points) at a zone and scan (0 = oldest). The wet streak starts 18 scans ago and grows with the live 2σ. */
function dev(z, s, live) {
  const base = 0.22 * (R(`cd${z}|${s}`) - 0.5) + 0.08 * Math.sin(z / 6);
  const k = Math.min(1, Math.max(0, (live - 0.55) / 0.6));
  if (STREAK.includes(z) && s >= 6) { const ramp = Math.min(1, (s - 5) / 8); return base + (z === 34 || z === 35 ? 1.4 : 0.9) * ramp * k; }
  if ((z === 32 || z === 37) && s >= 6) return base - 0.25 * k;
  return base;
}
function devCol(v) {
  if (v > 1.0) return '#c62f2f'; if (v > 0.6) return '#e86a3a'; if (v > 0.3) return '#f3b27a'; if (v > 0.12) return '#f7dcc2';
  if (v < -0.3) return '#4a7fc8'; if (v < -0.12) return '#bcd2ee'; return '#eef1f4';
}
function CdMap({ c }) {
  const m = useMimic(); const live = m.read('PM-3', 'cd2s').v ?? 1.15;
  const X0 = 60, CW = 14, Y0 = 70, CH = 8.6; const k = Math.min(1, Math.max(0, (live - 0.55) / 0.6));
  const now = Array.from({ length: ZONES }, (_, z) => dev(z, SCANS - 1, live));
  const bw = Array.from({ length: ZONES }, (_, z) => 70 + 0.25 * (R(`bw${z}`) - 0.5) - (STREAK.includes(z) ? 1.1 * k : 0));
  const act = Array.from({ length: ZONES }, (_, z) => z === 34 ? 100 : z === 33 || z === 35 ? 50 - 38 * k : z === 32 || z === 36 ? 50 - 18 * k : 46 + 10 * (R(`ac${z}`) - 0.5));
  const px = z => X0 + z * CW + CW / 2;
  const yDev = v => 360 - v * 34, yBw = v => 446 - (v - 70) * 26, yAct = v => 540 - v * 0.62;
  return <g>
    <Title x={16} y={28}>PM-3 cross-direction profile · moisture across the 7.2 m sheet from the QCS scanner, last 12 hours</Title>
    <rect x={12} y={40} width={916} height={520} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
    <text x={X0} y={60} style={T(10, 700, MUT)}>FRONT SIDE</text><text x={X0 + ZONES * CW} y={60} textAnchor="end" style={T(10, 700, MUT)}>BACK SIDE</text>
    <text x={X0 + ZONES * CW / 2} y={60} textAnchor="middle" style={T(10, 400, MUT)}>scanner zones 1–60 · 120 mm each</text>
    {Array.from({ length: SCANS }, (_, s) => Array.from({ length: ZONES }, (_, z) => <rect key={`${s}-${z}`} x={X0 + z * CW} y={Y0 + s * CH} width={CW - 0.6} height={CH - 0.6} style={{ fill: devCol(dev(z, s, live)) }} />))}
    {[0, 6, 12, 18, 23].map(s => <text key={s} x={X0 - 6} y={Y0 + s * CH + 7} textAnchor="end" style={{ ...T(8.5, 400, MUT), ...NUM }}>{s === 23 ? 'now' : `-${(23 - s) / 2} h`}</text>)}
    {k > 0.2 && <g><rect x={X0 + 33 * CW - 1} y={Y0 + 6 * CH - 1} width={4 * CW + 2} height={18 * CH + 2} rx="2" style={{ fill: 'none', stroke: BAD, strokeWidth: 1.6, strokeDasharray: '4 3' }} />
      <text x={X0 + 37 * CW + 6} y={Y0 + 8 * CH} style={T(10, 700, BAD)}>wet streak · zones 34–37</text></g>}
    {[1, 10, 20, 30, 40, 50, 60].map(z => <text key={z} x={px(z - 1)} y={Y0 + SCANS * CH + 12} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...NUM }}>{z}</text>)}

    <text x={X0} y={300} style={T(10.5, 700)}>Moisture now · % against average</text>
    <line x1={X0} y1={yDev(0)} x2={X0 + ZONES * CW} y2={yDev(0)} style={{ stroke: 'var(--m-eq-3)' }} />
    <line x1={X0} y1={yDev(0.4)} x2={X0 + ZONES * CW} y2={yDev(0.4)} style={{ stroke: BAD, strokeDasharray: '3 3', opacity: 0.6 }} /><text x={X0 + ZONES * CW + 4} y={yDev(0.4) + 3} style={T(8.5, 400, BAD)}>+0.4</text>
    <polyline points={now.map((v, z) => `${px(z)},${yDev(v)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
    <text x={X0} y={400} style={T(10.5, 700)}>Basis weight now · gsm</text>
    <line x1={X0} y1={yBw(70)} x2={X0 + ZONES * CW} y2={yBw(70)} style={{ stroke: 'var(--m-eq-3)' }} /><text x={X0 + ZONES * CW + 4} y={yBw(70) + 3} style={T(8.5, 400, MUT)}>70</text>
    <polyline points={bw.map((v, z) => `${px(z)},${yBw(v)}`).join(' ')} style={{ fill: 'none', stroke: '#7a8a99', strokeWidth: 1.8 }} />
    <text x={X0} y={478} style={T(10.5, 700)}>Headbox dilution actuators · output %</text>
    {act.map((v, z) => <g key={z} onClick={() => m.select('PM-3')} style={{ cursor: 'pointer' }}><rect x={X0 + z * CW + 2} y={yAct(v)} width={CW - 4} height={540 - yAct(v)} rx="1.5" style={{ fill: z === 34 && k > 0.2 ? BAD : (z === 33 || z === 35) && k > 0.2 ? WARN : 'var(--m-edge)' }} /></g>)}
    {k > 0.2 && <text x={px(34)} y={yAct(100) - 4} textAnchor="middle" style={T(9.5, 700, BAD)}>35 · stuck at 100 %</text>}
    <line x1={X0} y1={540} x2={X0 + ZONES * CW} y2={540} style={{ stroke: 'var(--m-eq-3)' }} />

    <LiveTile a="PM-3" t="cd2s" x={940} y={40} w={160} h={62} label="CD moisture 2σ" sub="limit 0.8 %" />
    <LiveTile a="PM-3" t="moist" x={1108} y={40} w={160} h={62} label="Reel moisture" sub="6–8 %" />
    <LiveTile a="PM-3" t="bw" x={940} y={110} w={160} h={62} label="Basis weight" sub="70 gsm · 68.5–71.5" />
    <LiveTile a="WND-01" t="waste" x={1108} y={110} w={160} h={62} label="Winder waste" sub="limit 3.5 %" />
    <Panel x={940} y={182} w={328} h={210} title="Last reels" sub="grade from the scanner and camera" />
    {[['R-6141', 'now', 'Running', 'warn'], ['R-6140', '52 min', 'B · streak trimmed', 'warn'], ['R-6139', '1 h 44', 'B · streak trimmed', 'warn'], ['R-6138', '2 h 36', 'Prime', 'good'], ['R-6137', '3 h 28', 'B · streak trimmed', 'warn'], ['R-6136', '4 h 20', 'Prime', 'good']].map(([r, t, g, st], i) =>
      <g key={r}><text x={952} y={226 + i * 26} style={{ ...T(11, 700), ...MONO }}>{r}</text><text x={1022} y={226 + i * 26} style={T(10.5, 400, MUT)}>{t}</text>
        <text x={1256} y={226 + i * 26} textAnchor="end" style={T(10.5, 700, st === 'warn' ? WARN_T : GOOD)}>{g}</text></g>)}
    <EventCard c={c} a="PM-3" ev="pp2" x={940} y={402} w={328} h={346} n={48} />
    <Panel x={12} y={572} w={450} h={176} title="What the streak costs" />
    <Tile x={26} y={610} w={136} h={62} label="Trimmed at winder" value="1.2" unit="%" sub="of every reel" st="warn" />
    <Tile x={170} y={610} w={136} h={62} label="Paper lost today" value="7.4" unit="t" sub="₹1.8 lakh" st="warn" />
    <Tile x={314} y={610} w={136} h={62} label="Extra steam" value="0.04" unit="t/t" sub="steam box at full" />
    <text x={26} y={700} style={T(10.5)}>Narrow sets on the winder lose 400 mm in the band;</text>
    <text x={26} y={716} style={T(10.5)}>tight-moisture orders wait until the actuator is fixed.</text>
    <Panel x={474} y={572} w={454} h={176} title="How the agent found it" />
    {['The streak shows on the map 9 hours ago and has grown since.', 'Actuator 35 holds 100 % with no change in feedback; 34 and 36 run low to fight it.', 'Basis weight dips in the same band: it is a headbox problem, not drying.', 'The steam box can take out about 0.4 %; the rest needs the actuator fixed.'].map((l, i) =>
      <text key={i} x={488} y={612 + i * 32} style={T(10.5)}>{i + 1}. {l}</text>)}
  </g>;
}
function CdProfile({ c }) { return <Mimic c={c} w={1280} h={760} note="profiles from the QCS scanner every 30 s; map shows 30-minute averages; actuators from the headbox control"><CdMap c={c} /></Mimic>; }

/* ---------------- break map: PM-3 side view with breaks by section ---------------- */
const SECTIONS_PM = [
  { id: 'wire', n: 'Headbox and wire', w: 120, cyl: 0, base: 3 }, { id: 'press', n: 'Press', w: 80, cyl: 0, base: 2 },
  { id: 'dg1', n: 'Dryer group 1', w: 90, cyl: 8, from: 1, base: 1 }, { id: 'dg2', n: 'Dryer group 2', w: 112, cyl: 10, from: 9, base: 1, hot: true },
  { id: 'dg3', n: 'Dryer group 3', w: 112, cyl: 10, from: 19, base: 1 }, { id: 'sp', n: 'Size press', w: 70, cyl: 0, base: 2 },
  { id: 'dg4', n: 'After dryers', w: 112, cyl: 10, from: 29, base: 0 }, { id: 'cal', n: 'Calender', w: 60, cyl: 0, base: 1 }, { id: 'reel', n: 'Reel', w: 70, cyl: 0, base: 0 }];
function BreakMap({ c }) {
  const m = useMimic(); const live = m.read('PM-3', 'breaks').v ?? 7; const k = Math.min(1, Math.max(0, (live - 2.1) / 4.9));
  let x = 26; const secs = SECTIONS_PM.map(s => { const o = { ...s, x, v: s.base + (s.hot ? Math.round(8 * k) : 0) }; x += s.w + 6; return o; });
  const tot = secs.reduce((a, s) => a + s.v, 0);
  return <g>
    <Title x={16} y={28}>PM-3 web break map · where each break started, last 7 days, from the 12 break cameras</Title>
    <rect x={12} y={40} width={916} height={300} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
    <line x1={26} y1={170} x2={x - 6} y2={170} style={{ stroke: '#c9b98f', strokeWidth: 3 }} />
    {secs.map(s => { const bad = s.hot && k > 0.3;
      return <g key={s.id} onClick={() => m.select(s.id.startsWith('dg') ? 'PM3-DRY' : 'PM-3')} style={{ cursor: 'pointer' }}>
        <rect x={s.x} y={86} width={s.w} height={150} rx="6" style={{ fill: bad ? 'var(--bad-soft)' : 'var(--bg)', stroke: bad ? BAD : 'var(--m-eq-3)', strokeWidth: bad ? 1.8 : 1 }} />
        <text x={s.x + s.w / 2} y={102} textAnchor="middle" style={T(9.5, 700, bad ? BAD : 'var(--m-text)')}>{s.n}</text>
        {s.cyl > 0 && Array.from({ length: s.cyl }, (_, i) => { const top = i % 2 === 0; const cx = s.x + 12 + (i / 2 | 0) * ((s.w - 24) / Math.max(1, (s.cyl / 2) - 1)); const cy = top ? 140 : 200; const no = s.from + i; const hot = no === 14 && k > 0.3;
          return <g key={i}><circle cx={cx} cy={cy} r="10" style={{ fill: hot ? BAD : '#c3cbd3', stroke: '#7d8893' }} /><text x={cx} y={cy + (top ? -14 : 22)} textAnchor="middle" style={{ ...T(7.5, hot ? 700 : 400, hot ? BAD : MUT), ...NUM }}>{no}</text></g>; })}
        {s.id === 'wire' && <g><rect x={s.x + 8} y={150} width={24} height={20} style={{ fill: '#8da0b3' }} /><rect x={s.x + 34} y={168} width={s.w - 44} height={6} rx="3" style={{ fill: '#6d8fb0' }} /></g>}
        {s.id === 'press' && [0, 1].map(i => <g key={i}><circle cx={s.x + 24 + i * 32} cy={156} r="11" style={{ fill: '#9aa6b2' }} /><circle cx={s.x + 24 + i * 32} cy={184} r="11" style={{ fill: '#9aa6b2' }} /></g>)}
        {s.id === 'sp' && <g><circle cx={s.x + s.w / 2} cy={158} r="12" style={{ fill: '#9aa6b2' }} /><circle cx={s.x + s.w / 2} cy={182} r="12" style={{ fill: '#9aa6b2' }} /></g>}
        {s.id === 'cal' && <g><circle cx={s.x + s.w / 2} cy={150} r="10" style={{ fill: '#7d8893' }} /><circle cx={s.x + s.w / 2} cy={170} r="10" style={{ fill: '#7d8893' }} /><circle cx={s.x + s.w / 2} cy={190} r="10" style={{ fill: '#7d8893' }} /></g>}
        {s.id === 'reel' && <circle cx={s.x + s.w / 2} cy={172} r="24" style={{ fill: '#e8dcc0', stroke: '#b9a77c' }} />}
        <rect x={s.x + s.w / 2 - 22} y={246} width={44} height={26} rx="5" style={{ fill: s.v >= 5 ? BAD : s.v >= 3 ? WARN : s.v > 0 ? '#a9c7ef' : '#e9eef4' }} />
        <text x={s.x + s.w / 2} y={264} textAnchor="middle" style={{ ...T(13, 700, s.v >= 3 ? '#fff' : '#33475b'), ...NUM }}>{s.v}</text>
      </g>; })}
    {[60, 150, 230, 290, 340, 400, 460, 520, 580, 660, 760, 860].map((cx, i) => <g key={i}><rect x={cx - 6} y={56} width={12} height={8} rx="2" style={{ fill: '#2a2f35' }} /><circle cx={cx + 6} cy={60} r="2.2" style={{ fill: '#2a2f35' }} /></g>)}
    <text x={26} y={52} style={T(9, 400, MUT)}>▪ break camera</text>
    <text x={26} y={300} style={T(10.5, 700)}>Breaks by section · last 7 days</text><text x={26} y={318} style={T(10, 400, MUT)}>{tot} breaks · front-edge starts in dryer group 2 near cylinder 14</text>

    <LiveTile a="PM-3" t="breaks" x={940} y={40} w={160} h={62} label="Breaks, last 24 h" sub="limit 4" />
    <LiveTile a="PM-3" t="eff" x={1108} y={40} w={160} h={62} label="Time efficiency" sub="target 94 %" />
    <LiveTile a="PM-3" t="speed" x={940} y={110} w={160} h={62} label="Machine speed" sub="900 m/min" />
    <Tile x={1108} y={110} w={160} h={62} label="Break time today" value={Math.round(22 * live * 0.7)} unit="min" sub="22 min a break" st={live > 4 ? 'bad' : 'good'} />
    <EventCard c={c} a="PM-3" ev="pp1" x={940} y={182} w={328} h={300} n={48} />

    <Panel x={12} y={352} w={600} h={396} title="Last breaks" sub="camera replay · where the first sign was seen" />
    {[['Sat 01:48', 'Dryer group 2', 'Front', 'Edge flick at cylinder 14', '24 min', 'bad'], ['Fri 22:15', 'Dryer group 2', 'Front', 'Edge crack opens in draw', '21 min', 'bad'], ['Fri 18:02', 'Dryer group 2', 'Front', 'Edge flick at cylinder 14', '23 min', 'bad'], ['Fri 13:40', 'Wire', 'Middle', 'Lump from headbox', '18 min', 'good'], ['Fri 09:11', 'Dryer group 2', 'Front', 'Edge crack opens in draw', '22 min', 'bad'], ['Fri 04:30', 'Size press', 'Back', 'Tail not caught', '16 min', 'good'], ['Thu 23:56', 'Dryer group 2', 'Front', 'Edge flick at cylinder 14', '25 min', 'bad']].slice(0, k > 0.3 ? 7 : 3).map(([t, s, side, f, d, st], i) => { const y = 400 + i * 40;
      return <g key={i}><rect x={26} y={y - 18} width={64} height={30} rx="3" style={{ fill: '#20262c' }} /><path d={`M30 ${y + 2} q14 ${st === 'bad' ? -10 : 0} 28 0 t28 0`} style={{ fill: 'none', stroke: '#e8dcc0', strokeWidth: 3 }} />{st === 'bad' && <rect x={30} y={y - 14} width={14} height={20} style={{ fill: 'none', stroke: '#ff6b6b', strokeWidth: 1.4 }} />}
        <text x={102} y={y - 2} style={{ ...T(11, 700), ...NUM }}>{t}</text><text x={102} y={y + 13} style={T(9.5, 400, MUT)}>{d} down</text>
        <text x={200} y={y - 2} style={T(11, 700, st === 'bad' ? BAD : 'var(--m-text)')}>{s}</text><text x={200} y={y + 13} style={T(9.5, 400, MUT)}>{side} side</text>
        <text x={330} y={y + 4} style={T(10.5)}>{f}</text></g>; })}
    <Panel x={624} y={494} w={644} h={254} title="Doctor load swing in dryer group 2" sub="± % of mean · last 8 h" />
    {Array.from({ length: 10 }, (_, i) => { const no = 9 + i; const v = no === 14 ? 4 + 14 * k : 3 + 2 * R(`dl${i}`); const bx = 652 + i * 60; const h = v * 8;
      return <g key={i}><rect x={bx} y={712 - h} width={36} height={h} rx="2" style={{ fill: v > 10 ? BAD : v > 6 ? WARN : 'var(--m-edge)' }} /><text x={bx + 18} y={706 - h} textAnchor="middle" style={{ ...T(10, 700, v > 10 ? BAD : 'var(--m-text)'), ...NUM }}>±{nf(v, 0)}</text>
        <text x={bx + 18} y={730} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>C{no}</text></g>; })}
    <line x1={644} y1={712 - 80} x2={1256} y2={712 - 80} style={{ stroke: BAD, strokeDasharray: '4 3', opacity: 0.7 }} /><text x={1254} y={712 - 84} textAnchor="end" style={T(9, 400, BAD)}>change blade at ±10 %</text>
  </g>;
}
function BreakMapM({ c }) { return <Mimic c={c} w={1280} h={760} note="breaks from the 12 break cameras with replay; doctor loads and speed from the DCS"><BreakMap c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const MillFlow = makeFlow({ title: 'Mill flow · chips to paper reels, with the recovery cycle', note: 'DCS, QCS and lab values',
  zones: [
    { label: 'FIBRE LINE AND PAPER MACHINE', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'DIG-01', kind: 'column', label: 'Continuous digester', vals: [['kappa', 'Kappa'], ['yield', 'Yield']] }, { a: 'BL-01', kind: 'tank', label: 'Bleach plant', vals: [['bright', 'Brightness'], ['clo2', 'ClO₂']] }, { a: 'PM-3', kind: 'roll', label: 'Paper machine 3', vals: [['breaks', 'Breaks'], ['cd2s', 'CD 2σ']] }, { a: 'WND-01', kind: 'roll', label: 'Winder', vals: [['waste', 'Waste'], ['def', 'Defects']] }] },
    { label: 'RECOVERY CYCLE', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'EV-01', kind: 'column', label: 'Evaporators', vals: [['solids', 'Solids'], ['econ', 'Economy']] }, { a: 'RB-01', kind: 'boiler', label: 'Recovery boiler', vals: [['steam', 'Steam'], ['dp', 'Draft loss']] }, { a: 'CA-01', kind: 'tank', label: 'Causticising', vals: [['ce', 'Efficiency'], ['aa', 'Active alkali']] }, { a: 'LK-01', kind: 'furnace', label: 'Lime kiln', vals: [['resid', 'Residual CaCO₃'], ['fuel', 'Fuel']] }] }],
  side: { title: 'Mill now', tiles: [['PM-3', 'breaks', 'Web breaks, 24 h', 'limit 4'], ['PM-3', 'cd2s', 'CD moisture 2σ', 'limit 0.8 %'], ['LK-01', 'resid', 'Residual CaCO₃', 'limit 2.5 %'], ['RB-01', 'dp', 'Boiler draft loss', 'limit 120']], event: 'PM-3', eventH: 250,
    notes: ['Each web break costs about 22 minutes of PM-3, or 10 t of paper and ₹2.4 lakh of contribution.'] } });
const FibreLine = makeFlow({ title: 'Fibre line · chipper, continuous digester and ECF bleach plant', note: 'DCS values; kappa, brightness and AOX from the lab',
  zones: [
    { label: 'CHIPS AND COOKING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'CHIP-01', kind: 'conveyor', label: 'Chipper and screens', vals: [['moist', 'Moisture'], ['over', 'Oversize']] }, { a: 'DIG-01', kind: 'column', label: 'Continuous digester', vals: [['hfactor', 'H-factor'], ['ea', 'EA charge'], ['kappa', 'Kappa']] }, { a: 'DIG-01', kind: 'tank', label: 'Brownstock washing', vals: [['yield', 'Screened yield']] }] },
    { label: 'BLEACHING', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'BL-01', kind: 'tank', label: 'D0 and EOP stages', vals: [['clo2', 'ClO₂']] }, { a: 'BL-01', kind: 'tank', label: 'D1 and D2 stages', vals: [['bright', 'Brightness'], ['aox', 'AOX']] }, { a: 'SP-01', kind: 'tank', label: 'Pulp to PM-3 stock prep', vals: [['csf', 'Freeness'], ['cons', 'Consistency']] }] }],
  side: { title: 'Fibre line', tiles: [['DIG-01', 'kappa', 'Kappa', '15–21'], ['BL-01', 'bright', 'Brightness', 'min 87 % ISO'], ['BL-01', 'clo2', 'ClO₂ use', 'max 26 kg/t'], ['BL-01', 'aox', 'AOX', 'max 0.25 kg/t']], event: 'BL-01', eventH: 250,
    notes: ['A kappa one point higher costs about 1 kg of ClO₂ per tonne in the bleach plant.'] } });
const PaperMachine = makeFlow({ title: 'Paper machine 3 · stock preparation, wet end, dryers and winder', note: 'DCS and QCS values; breaks and defects from the cameras',
  zones: [
    { label: 'STOCK AND WET END', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'SP-01', kind: 'tank', label: 'Stock preparation', vals: [['csf', 'Freeness'], ['ret', 'Retention']] }, { a: 'PM-3', kind: 'press', label: 'Headbox, wire and press', vals: [['speed', 'Speed'], ['bw', 'Basis weight']] }, { a: 'PM3-DRY', kind: 'dryer', label: 'Dryer section and hood', vals: [['steam', 'Steam per t'], ['dew', 'Hood dew point']] }] },
    { label: 'SCANNER AND WINDER', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'PM-3', kind: 'roll', label: 'Scanner and reel', vals: [['moist', 'Moisture'], ['cd2s', 'CD 2σ'], ['breaks', 'Breaks']] }, { a: 'WND-01', kind: 'roll', label: 'Winder', vals: [['waste', 'Waste'], ['def', 'Defects per km'], ['rolls', 'Rolls']] }] }],
  side: { title: 'PM-3', tiles: [['PM-3', 'eff', 'Time efficiency', 'target 94 %'], ['PM-3', 'breaks', 'Breaks, 24 h', 'limit 4'], ['PM-3', 'cd2s', 'CD moisture 2σ', 'limit 0.8 %'], ['WND-01', 'waste', 'Winder waste', 'limit 3.5 %']], event: 'PM-3', eventH: 250,
    notes: ['The hood runs dry at 58 °C dew point: 3 °C more saves about 0.05 t of steam per tonne.'] } });
const RecoveryCycle = makeFlow({ title: 'Recovery cycle · evaporators, recovery boiler, causticising and lime kiln', note: 'DCS values; residual carbonate from the lab; shell from the scanner',
  zones: [
    { label: 'LIQUOR', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'EV-01', kind: 'column', label: 'Seven-effect evaporators', vals: [['solids', 'Solids'], ['econ', 'Economy'], ['cod', 'Foul condensate']] }, { a: 'RB-01', kind: 'boiler', label: 'Recovery boiler', vals: [['steam', 'Steam'], ['dp', 'Draft loss'], ['red', 'Reduction']] }, { a: 'ETP-01', kind: 'tank', label: 'Effluent treatment', vals: [['cod', 'COD'], ['flow', 'Flow per t']] }] },
    { label: 'LIME', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'CA-01', kind: 'tank', label: 'Causticising', vals: [['ce', 'Efficiency'], ['aa', 'Active alkali']] }, { a: 'LK-01', kind: 'furnace', label: 'Lime kiln', vals: [['resid', 'Residual CaCO₃'], ['fuel', 'Fuel per t'], ['shell', 'Shell, ring zone']] }, { a: 'TG-01', kind: 'transformer', label: 'Cogeneration', vals: [['load', 'Power'], ['import', 'Import']] }] }],
  side: { title: 'Recovery', tiles: [['RB-01', 'dp', 'Boiler draft loss', 'limit 120 mmWC'], ['LK-01', 'resid', 'Residual CaCO₃', 'limit 2.5 %'], ['LK-01', 'shell', 'Shell at 18–22 m', 'ring below 210'], ['ETP-01', 'cod', 'Effluent COD', 'limit 250']], event: 'LK-01', eventH: 250,
    notes: ['Sootblower IK-07 bypassed since Wednesday: the left of the generating bank plugs first.'] } });

/* ---------------- cameras ---------------- */
const MillVision = makeWall({ title: 'Mill vision · break cameras, web inspection, kiln shell, smelt spouts and PPE',
  cams: [
    { id: 'BRK-DG2', a: 'PM-3', t: 'breaks', scene: 'web', o: { tear: true, colour: '#f2ead6' }, title: 'Break camera · dryer group 2, front side', loc: 'PM-3 · cylinders 13–15', good: 'Sheet running', bad: 'Edge crack', det: ['Edge crack 0.86', 'Sheet even'], status: r => `${nf(r.v, 0)} breaks in 24 h · limit 4` },
    { id: 'BRK-WIRE', a: 'SP-01', t: 'ret', scene: 'web', o: { colour: '#dfe6ea' }, title: 'Break camera · wire and couch', loc: 'PM-3 · wet end', good: 'Sheet running', bad: 'Lump', det: ['Lump', 'Formation even 0.94'], status: () => 'No wet end breaks in 3 days' },
    { id: 'WIS-REEL', a: 'WND-01', t: 'waste', scene: 'web', o: { colour: '#f6f2e8' }, title: 'Web inspection · before the reel', loc: 'PM-3 · full width', good: 'No defects', bad: 'Streak', det: ['Wet streak 34–37', 'No defects'], status: r => `Winder waste ${nf(r.v, 1)} % · limit 3.5 %` },
    { id: 'KLN-SCAN', a: 'LK-01', t: 'shell', scene: 'thermalShell', o: { at: 0.22 }, title: 'Lime kiln shell scanner', loc: 'Lime kiln · 90 m shell', good: 'Shell even', bad: 'Ring band', det: ['Cool band 18–22 m', 'Shell even'], status: r => `Ring zone shell ${nf(r.v, 0)} °C · normal 245` },
    { id: 'RB-SPOUT', a: 'RB-01', t: 'red', scene: 'pour', o: { metal: 'smelt' }, title: 'Recovery boiler smelt spout 3', loc: 'Recovery boiler · spout deck', good: 'Smelt flowing', bad: 'Spout plugging', det: ['Plugging', 'Smelt flowing 0.93'], status: r => `Smelt reduction ${nf(r.v, 1)} %` },
    { id: 'PPE-YARD', scene: 'ppe', o: { forklift: true }, title: 'Chip yard · people and front loaders', loc: 'Wood yard · chip pile 2', good: 'Clear', bad: 'Person near loader', det: ['Person near loader', 'Clear · helmets on'], status: () => 'No one within 5 m of the loaders this shift' },
  ] });
const WebInspection = makeInspect({ title: 'Web inspection camera · holes, spots, streaks and edge cracks at the reel',
  cam: { id: 'WIS-REEL', a: 'WND-01', t: 'waste', scene: 'web', o: { tear: true, colour: '#f6f2e8' }, force: 'warn', title: 'Web inspection · before the reel', loc: 'PM-3 · 7.2 m · 900 m/min', good: 'No defects', bad: 'Defect', det: ['Edge crack 0.84', 'No defects 0.97'] },
  tiles: [['PM-3', 'cd2s', 'CD moisture 2σ', 'limit 0.8 %'], ['PM-3', 'moist', 'Reel moisture', '6–8 %'], ['WND-01', 'def', 'Defects per km', 'max 1.5'], ['WND-01', 'waste', 'Winder waste', 'limit 3.5 %']],
  defects: [['Moisture streak', 96, 40], ['Dirt spots', 61], ['Holes', 44], ['Edge cracks', 38, 30], ['Basis weight off target', 30], ['Wrinkles', 22]],
  decision: ['Prime · to customer', 'B-grade · trim zones 34–37 at the winder'],
  stats: [['Paper today', ['612', 't', 'inspected']], ['Prime reels', ['95.4', '%', 'target 97.5 %']], ['Edge cracks', ['38', '', 'this week', 'warn']], ['Model', ['98.2', '%', 'agreement with grader']], ['Frame to alarm', ['0.2', 's', '']]],
  how: ['Line-scan cameras with backlight cover the full width at 900 m/min.', 'Holes, spots, streaks and edge cracks are classed with their position across the sheet.', 'Each defect is put on the reel map so the winder cuts it out.', 'Repeating defects are matched to rolls and felts by their spacing.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'pm-efficiency': now => ({
    tiles: [{ label: 'Breaks, last 24 h', value: '7', unit: '', sub: 'limit 4', st: 'bad' }, { label: 'Time efficiency', value: '88.6', unit: '%', sub: 'target 94 %', st: 'bad' }, { label: 'Paper today', value: '612', unit: 't', sub: 'plan 640' }, { label: 'Break time', value: '2 h 34', unit: '', sub: 'last 24 h', st: 'warn' }, { label: 'Cost of breaks', value: '₹16', unit: 'lakh / day', sub: 'lost paper' }],
    main: { title: 'Web breaks a day', sub: '30 days', kind: 'chart', data: days(now, 30, { v: { base: 2, dec: 0 } }, 'brk').map((d, i) => { const v = [2, 1, 3, 2, 2, 4, 1, 2, 3, 2, 1, 2, 2, 3, 1, 2, 4, 2, 3, 2, 1, 2, 3, 2, 2, 3, 2, 5, 6, 7][i]; return { ...d, v, st: v > 4 ? 'bad' : undefined }; }), colorBy: true, unit: 'breaks', dec: 0, refs: [{ y: 4, label: 'Limit 4', color: 'bad' }] },
    finding: { agent: 'Paper Machine Agent', lines: ['Five of the last seven breaks started at the front edge in dryer group 2: the doctor blade on cylinder 14 chatters and nicks the edge.', 'Change the blade at the next stop and move the edge squirt in 10 mm until then.'], facts: [['Breaks in dryer group 2', '5 of 7', 'bad'], ['Doctor load swing C14', '±18 % · others ±4', 'bad'], ['Blade age', '41 days · standard 30']], actions: ['Change blade C14', 'Edge squirt in 10 mm'] },
    rows: [[
      { title: 'Downtime by cause', sub: 'minutes · last 7 days', kind: 'rows', data: cats(['Web breaks', 'Grade changes', 'Felt and wire changes', 'Wash-ups', 'Electrical trips'], [420, 180, 140, 90, 35]), unit: 'min' },
      { title: 'Breaks by section', sub: 'last 7 days', kind: 'chart', data: cats(['Wire', 'Press', 'DG1', 'DG2', 'DG3', 'Size press', 'After', 'Cal.', 'Reel'], [3, 2, 1, 9, 1, 2, 0, 1, 0]).map(d => ({ ...d, st: d.v >= 5 ? 'bad' : undefined })), colorBy: true, unit: 'breaks', dec: 0 },
      { title: 'Time efficiency by week', sub: '%', kind: 'chart', data: cats(['W44', 'W45', 'W46', 'W47', 'W48', 'W49'], [92.6, 93.1, 92.2, 93.4, 91.8, 88.6]).map(d => ({ ...d, st: d.v < 90 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1, yDomain: [85, 95] }]],
  }),
  'cd-quality': now => ({
    tiles: [{ label: 'CD moisture 2σ', value: '1.15', unit: '%', sub: 'limit 0.8', st: 'bad' }, { label: 'MD moisture 2σ', value: '0.32', unit: '%', sub: 'limit 0.5' }, { label: 'Basis weight 2σ (CD)', value: '0.9', unit: 'gsm', sub: 'limit 0.8', st: 'warn' }, { label: 'Prime reels', value: '95.4', unit: '%', sub: 'target 97.5 %' }, { label: 'Winder waste', value: '3.6', unit: '%', sub: 'normal 2.4 %', st: 'bad' }],
    main: { title: 'CD moisture variation (2σ)', sub: '24 h · % · from the scanner', kind: 'trend', data: hours(now, 24, { v: { base: 0.55, step: [0.62, 0.6], noise: 0.04, dec: 2 } }, 'cd2'), unit: '%', dec: 2, refs: [{ y: 0.8, label: 'Limit 0.8', color: 'bad' }] },
    finding: { agent: 'Quality Agent', lines: ['Headbox dilution actuator 35 is stuck at 100 %: a 400 mm band at zones 34–37 is light and wet.', 'Steam box zones 34–37 to full and narrow trim at the winder until the actuator is fixed at the next break.'], facts: [['Streak', '+1.4 % moisture · −1.1 gsm', 'bad'], ['Actuator 35', '100 % · no feedback change', 'bad'], ['Paper trimmed', '7.4 t today']], actions: ['Steam box 34–37 full', 'Fix actuator 35', 'Trim the band'] },
    rows: [[
      { title: 'Reel grades', sub: 'this week', kind: 'rows', data: cats(['Prime', 'B-grade (trimmed)', 'Broke'], [95.4, 3.4, 1.2]), unit: '%', dec: 1 },
      { title: 'Web defects by class', sub: 'this week · web inspection camera', kind: 'rows', data: cats(['Moisture streak', 'Dirt spots', 'Holes', 'Edge cracks', 'Basis weight', 'Wrinkles'], [96, 61, 44, 38, 30, 22]), unit: 'defects' },
      { title: 'Winder waste by set width', sub: '% · last 24 h', kind: 'chart', data: cats(['Wide sets', 'Mixed', 'Narrow sets'], [2.2, 3.1, 5.4]).map(d => ({ ...d, st: d.v > 3.5 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1 }]],
  }),
  'recovery-boiler': now => ({
    tiles: [{ label: 'Boiler bank draft loss', value: '116', unit: 'mmWC', sub: 'limit 120', st: 'warn' }, { label: 'Steam generated', value: '172', unit: 't/h', sub: 'normal 180', st: 'warn' }, { label: 'Solids fired', value: '1,380', unit: 'tDS/d', sub: 'design 1,400' }, { label: 'Smelt reduction', value: '94', unit: '%', sub: 'min 92' }, { label: 'Days to water wash', value: '1', unit: 'day', sub: 'at this rate', st: 'warn' }],
    main: { title: 'Draft loss and steam', sub: '7 days', legend: [['Draft loss mmWC', 'main', 1], ['Steam t/h', 'soft', 1]], kind: 'trend', hours: false, data: hours(now, 168, { a: { base: 85, drift: 31, noise: 1.2, dec: 0, curve: 2.4 }, b: { base: 180, drift: -8, noise: 1, dec: 0, curve: 2.4 } }, 'rbdp'), unit: '', dec: 0, refs: [{ y: 120, label: 'Limit 120', color: 'bad' }], series: [{ key: 'a', name: 'Draft loss' }, { key: 'b', name: 'Steam', color: 'soft' }] },
    finding: { agent: 'Recovery Agent', lines: ['Sootblower IK-07 has not cycled for 3 days: the left of the generating bank plugs and draft loss climbs.', 'Repair the IK-07 carriage limit switch and run IK-06 and IK-08 on double frequency.'], facts: [['IK-07 starts', '9 of 9 faulted', 'bad'], ['Left minus right gas temp', '+28 °C', 'warn'], ['Steam lost', '8 t/h']], actions: ['Repair IK-07', 'IK-06 and IK-08 ×2'] },
    rows: [[
      { title: 'Sootblower cycles', sub: 'last 24 h · planned 8', kind: 'chart', data: cats(['IK-03', 'IK-04', 'IK-05', 'IK-06', 'IK-07', 'IK-08', 'IK-09', 'IK-10'], [8, 8, 8, 8, 0, 8, 7, 8]).map(d => ({ ...d, st: d.v === 0 ? 'bad' : undefined })), colorBy: true, unit: 'cycles', dec: 0 },
      { title: 'Gas temperature after the bank', sub: '°C · left against right', kind: 'chart', data: cats(['Left', 'Centre', 'Right'], [418, 398, 390]).map(d => ({ ...d, st: d.v > 410 ? 'warn' : undefined })), colorBy: true, unit: '°C', dec: 0, yDomain: [350, 430] },
      { title: 'Steam per tonne solids by month', sub: 't/tDS', kind: 'chart', data: months(now, { v: { base: 3.0, drift: 0.12, noise: 0.03, dec: 2 } }, 'rbs'), unit: 't/t', dec: 2, yDomain: [2.6, 3.3] }]],
  }),
  'lime-kiln': now => ({
    tiles: [{ label: 'Residual CaCO₃', value: '3.1', unit: '%', sub: 'limit 2.5', st: 'bad' }, { label: 'Fuel per tonne lime', value: '7.1', unit: 'GJ/t', sub: 'limit 7.0', st: 'bad' }, { label: 'Shell at 18–22 m', value: '205', unit: '°C', sub: 'normal 245 · ring', st: 'warn' }, { label: 'Lime mud sodium', value: '1.4', unit: '%', sub: 'target 0.9', st: 'warn' }, { label: 'Causticising', value: '79', unit: '%', sub: 'target 82', st: 'bad' }],
    main: { title: 'Kiln shell scanner · lowest shell temperature by position', sub: '°C · today against 7 days ago', legend: [['Today', 'main', 1], ['7 days ago', 'soft', 1]], kind: 'chart', data: Array.from({ length: 30 }, (_, i) => { const m3 = i * 3; const ring = m3 >= 18 && m3 <= 22 ? 40 : m3 >= 15 && m3 <= 25 ? 18 : 0; return { name: `${m3} m`, a: Math.round(250 + 40 * Math.sin(i / 5) - ring + 4 * R(`ks${i}`)), b: Math.round(252 + 40 * Math.sin(i / 5) + 4 * R(`kb${i}`)) }; }), unit: '°C', dec: 0, yDomain: [150, 320], series: [{ key: 'a', name: 'Today', type: 'line' }, { key: 'b', name: '7 days ago', color: 'soft', type: 'line' }] },
    finding: { agent: 'Recovery Agent', lines: ['A mud ring is growing 18–22 m from the feed end: the scanner shows a cool band and the lime is under-burnt.', 'The mud carries 1.4 % sodium because the mud filter showers are half plugged: clean them, raise mud solids and shorten the flame.'], facts: [['Cool band', '18–22 m · −40 °C', 'bad'], ['Mud filter showers', 'half flow since Monday', 'warn'], ['Extra fuel', '0.6 GJ/t · ₹1.1 lakh a day']], actions: ['Clean showers', 'Mud solids 75 %', 'Primary air +8 %'] },
    rows: [[
      { title: 'Residual CaCO₃ by day', sub: '% · lab · 7 days', kind: 'chart', data: days(now, 7, { v: { base: 1.8, drift: 1.3, noise: 0.05, dec: 1, curve: 1.3 } }, 'res').map(d => ({ ...d, st: d.v > 2.5 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1, refs: [{ y: 2.5, label: 'Limit 2.5', color: 'bad' }] },
      { title: 'Shell zone 18–22 m by day', sub: '°C · scanner', kind: 'chart', data: days(now, 7, { v: { base: 246, drift: -41, noise: 1, dec: 0 } }, 'shz').map(d => ({ ...d, st: d.v < 210 ? 'warn' : undefined })), colorBy: true, unit: '°C', dec: 0, yDomain: [180, 260] },
      { title: 'Lime mud sodium', sub: '% Na₂O · last 10 samples', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [0.9, 0.8, 0.9, 1.0, 1.2, 1.3, 1.3, 1.4, 1.4, 1.4]).map(d => ({ ...d, st: d.v > 1.1 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 1 }]],
  }),
  'energy-water': now => ({
    tiles: [{ label: 'Steam per tonne paper', value: '2.35', unit: 't/t', sub: 'target 2.05' }, { label: 'Power generated', value: '42', unit: 'MW', sub: 'cogeneration' }, { label: 'Grid import', value: '4', unit: 'MW', sub: 'limit 10' }, { label: 'Water per tonne', value: '33', unit: 'm³/t', sub: 'target 26' }, { label: 'Energy bill', value: '₹190', unit: 'crore / yr', sub: 'coal, power, gas' }],
    main: { title: 'Steam per tonne paper', sub: 't/t · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 2.45, drift: -0.1, noise: 0.03, dec: 2 } }, 'stp'), unit: 't/t', dec: 2, refs: [{ y: 2.05, label: 'Target 2.05', color: 'bad' }] },
    finding: { agent: 'Energy & Utilities Agent', lines: ['The PM-3 hood runs dry at 58 °C dew point and the evaporators lost economy when the stripper was bypassed.', 'Close hood exhaust 6 % and restore the stripper: together about 0.12 t steam per tonne.'], facts: [['Hood dew point', '58 °C · best 61', 'warn'], ['Evaporator economy', '4.9 · normal 5.4', 'warn'], ['Saving', '₹4.2 crore a year']], actions: ['Hood exhaust −6 %', 'Stripper on line'] },
    rows: [[
      { title: 'Steam by area', sub: '% of steam', kind: 'rows', data: cats(['PM-3 dryers', 'Evaporators', 'Digester and fibre line', 'Bleach plant', 'Deaerator and others'], [38, 27, 17, 10, 8]), unit: '%' },
      { title: 'Power by area', sub: 'MW', kind: 'rows', data: cats(['PM-3 and stock prep', 'Fibre line', 'Recovery', 'Utilities and ETP', 'Wood yard'], [20.2, 8.3, 7.4, 5.5, 4.6]), unit: 'MW', dec: 1 },
      { title: 'Water per tonne by month', sub: 'm³/t', kind: 'chart', data: months(now, { v: { base: 40, drift: -7, noise: 0.5, dec: 0 } }, 'wpt'), unit: 'm³/t', dec: 0, yDomain: [25, 42] }]],
  }),
  'fibre-quality': now => ({
    tiles: [{ label: 'Kappa', value: '18.2', unit: '', sub: 'band 15–21' }, { label: 'Brightness', value: '88.1', unit: '% ISO', sub: 'min 87' }, { label: 'ClO₂ use', value: '22.5', unit: 'kg/t', sub: 'target 20' }, { label: 'AOX', value: '0.14', unit: 'kg/t', sub: 'limit 0.25' }, { label: 'Screened yield', value: '48', unit: '%', sub: 'target 48.5' }],
    main: { title: 'Kappa and brightness', sub: '24 h', legend: [['Kappa', 'main', 1], ['Brightness − 70', 'soft', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 18, noise: 0.4, dec: 1 }, b: { base: 18, noise: 0.3, dec: 1 } }, 'kap'), unit: '', dec: 1, yDomain: [14, 22], series: [{ key: 'a', name: 'Kappa' }, { key: 'b', name: 'Brightness − 70', color: 'soft' }] },
    finding: { agent: 'Fibre Line Agent', lines: ['Kappa swings with chip moisture: wet chips from pile 2 cook less and the bleach plant makes up with ClO₂.', 'Feed forward chip moisture to the alkali charge to hold kappa within ±1.'], facts: [['Kappa swing', '±1.6 · target ±1'], ['Chip moisture', '41–49 %'], ['ClO₂ saving', '1.2 kg/t · ₹2.1 crore a year']], actions: ['Chip moisture feed forward'] },
    rows: [[
      { title: 'ClO₂ per tonne by month', sub: 'kg/t', kind: 'chart', data: months(now, { v: { base: 25, drift: -2.5, noise: 0.3, dec: 1 } }, 'clm'), unit: 'kg/t', dec: 1, yDomain: [18, 27] },
      { title: 'Chip quality', sub: '% · last 7 days', kind: 'rows', data: cats(['Accepts', 'Oversize', 'Pin chips and fines', 'Bark'], [91.4, 4.5, 3.2, 0.9]), unit: '%', dec: 1 },
      { title: 'AOX against the consent', sub: 'kg/t · by month', kind: 'chart', data: months(now, { v: { base: 0.18, drift: -0.04, noise: 0.005, dec: 2 } }, 'aox'), unit: 'kg/t', dec: 2, refs: [{ y: 0.25, label: 'Limit 0.25', color: 'bad' }], yDomain: [0, 0.3] }]],
  }),
});

export default {
  'cd-profile': CdProfile, 'break-map': BreakMapM, 'mill-flow': MillFlow, 'fibre-line': FibreLine, 'paper-machine': PaperMachine, 'recovery-cycle': RecoveryCycle,
  'mill-vision': MillVision, 'web-inspection': WebInspection, ...boards,
};
