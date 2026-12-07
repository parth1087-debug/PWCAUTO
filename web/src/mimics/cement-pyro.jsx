/* Cement (Aravali Cement, Unit 2): cyclone jamming severity, pyro heat balance optimisation and ball mill media wear. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');

/* ---------------- cyclone jamming severity ---------------- */
/* Five stages; C4 follows the live tags, the others are steady. */
const STAGES = [
  { id: 'C1', draft: -54, cone: 340, sev: 9, x: 300, y: 70 },
  { id: 'C2', draft: -46, cone: 545, sev: 12, x: 170, y: 170 },
  { id: 'C3', draft: -37, cone: 690, sev: 16, x: 300, y: 270 },
  { id: 'C4', draft: null, cone: null, sev: null, x: 170, y: 370 },
  { id: 'C5', draft: -21, cone: 868, sev: 24, x: 300, y: 470 },
];
const sevCol = v => (v >= 60 ? BAD : v >= 35 ? WARN : GOOD);

function CycloneShape({ x, y, col, hot }) {
  return <g>
    <path d={`M${x - 34} ${y} h68 v34 l-24 40 v14 h-20 v-14 l-24 -40 z`} style={{ fill: hot ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: hot ? 2.4 : 1.4 }} />
    <rect x={x - 12} y={y - 16} width={24} height={16} style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    {hot && <path d={`M${x - 22} ${y + 58} q22 -14 44 0 l-10 16 h-24 z`} style={{ fill: BAD, opacity: 0.5 }} />}
  </g>;
}

function JamView({ c }) {
  const m = useMimic();
  const jam = m.read('PH-01', 'jam_index'); const draft = m.read('PH-01', 'c4_draft'); const cone = m.read('PH-01', 'c4_cone');
  const st = STAGES.map(s => s.id === 'C4' ? { ...s, draft: draft.v ?? -22, cone: cone.v ?? 779, sev: jam.v ?? 88 } : s);
  const contrib = [['C4 draft rise, 10 h', 38], ['C4 cone temperature fall', 27], ['C5 outlet temperature rise', 19], ['Meal flow in the C4 dip pipe', 11], ['Other signals', 5]];
  return <g>
    <Title x={16} y={28}>Cyclone jamming severity · preheater string, the jam score of each stage and what is driving it</Title>
    <Panel x={12} y={44} w={520} h={548} title="Preheater · 5 stages" sub="score 0–100 · click a cyclone for its values" />
    {/* gas riser and meal pipes */}
    {st.slice(0, 4).map((s, i) => { const n = st[i + 1]; return <g key={s.id}>
      <path d={`M${s.x} ${s.y + 88} L${s.x} ${s.y + 96} L${n.x + (n.x > s.x ? -34 : 34)} ${n.y + 30}`} style={{ fill: 'none', stroke: 'var(--m-eq-3)', strokeWidth: 1.4, strokeDasharray: '4 3' }} />
      <path d={`M${n.x} ${n.y - 16} L${n.x} ${n.y - 26} L${s.x + (s.x > n.x ? -34 : 34)} ${s.y + 12}`} style={{ fill: 'none', stroke: 'var(--m-eq-3)', strokeWidth: 6, opacity: 0.35 }} />
    </g>; })}
    <rect x={250} y={566} width={110} height={18} rx="4" style={{ fill: 'var(--m-eq-2)' }} /><text x={305} y={579} textAnchor="middle" style={T(9.5, 600, MUT)}>calciner · kiln inlet</text>
    {st.map(s => { const col = sevCol(s.sev); const hot = s.sev >= 60; const right = s.x < 250;
      return <g key={s.id} onClick={() => m.select('PH-01')} style={{ cursor: 'pointer' }}>
        <CycloneShape x={s.x} y={s.y} col={col} hot={hot} />
        <text x={s.x} y={s.y + 24} textAnchor="middle" style={T(12, 700)}>{s.id}</text>
        {[0, 1].map(k => <circle key={k} cx={s.x + (k ? 18 : -18)} cy={s.y + 60} r="4" style={{ fill: hot ? WARN : 'var(--m-eq-3)' }} className={hot ? 'm-blink' : undefined} />)}
        <g transform={`translate(${right ? s.x + 52 : s.x - 196},${s.y + 4})`}>
          <rect width={144} height={78} rx="6" style={{ fill: 'var(--bg)', stroke: hot ? BAD : 'var(--m-eq-3)', strokeWidth: hot ? 1.6 : 1 }} />
          <text x={10} y={18} style={T(9.5, 700, MUT)}>JAM SCORE</text>
          <text x={134} y={20} textAnchor="end" style={{ ...T(16, 700, col), ...NUM }}>{nf(s.sev, 0)}</text>
          <HBar x={10} y={26} w={124} h={5} f={s.sev / 100} col={col} />
          <text x={10} y={50} style={T(9.5, 400, MUT)}>Draft</text><text x={134} y={50} textAnchor="end" style={{ ...T(10.5, 650), ...NUM }}>{nf(s.draft, 1)} mbar</text>
          <text x={10} y={66} style={T(9.5, 400, MUT)}>Cone</text><text x={134} y={66} textAnchor="end" style={{ ...T(10.5, 650, s.id === 'C4' ? stc(cone.st) : 'var(--m-text)'), ...NUM }}>{nf(s.cone, 0)} °C</text>
        </g>
      </g>; })}
    <text x={24} y={584} style={T(9.5, 400, MUT)}>● air blasters · blinking = firing</text>

    <LiveTile a="PH-01" t="jam_index" x={544} y={44} w={176} h={64} label="C4 jam score" sub="alert 60 · stop feed 85" dec={0} />
    <LiveTile a="PH-01" t="c4_draft" x={728} y={44} w={176} h={64} label="C4 draft" sub="normal −28 mbar" />
    <LiveTile a="PH-01" t="c4_cone" x={912} y={44} w={176} h={64} label="C4 cone temperature" sub="normal 812 °C" dec={0} />
    <LiveTile a="PH-01" t="c5_outlet_temp" x={1096} y={44} w={172} h={64} label="C5 outlet temperature" sub="normal 865 °C" dec={0} />

    <Panel x={544} y={118} w={360} h={200} title="What drives the C4 score" sub="share of the score now" />
    {contrib.map(([l, v], i) => { const y = 160 + i * 30; return <g key={l}>
      <text x={556} y={y} style={T(10.5)}>{l}</text><text x={892} y={y} textAnchor="end" style={{ ...T(10.5, 700), ...NUM }}>{v} %</text>
      <HBar x={556} y={y + 6} w={336} h={6} f={v / 40} col={i < 2 ? BAD : i < 3 ? WARN : 'var(--m-edge)'} /></g>; })}
    <Panel x={912} y={118} w={356} h={200} title="How the score is built" />
    {['Cone temperature, stage ΔP, draft and meal flow, every 10 s.', 'Model trained on 11 months of this kiln, with 13 past jams.', 'Each stage gets a score; 60 raises an alert to the CCR.', 'Lead time before a jam: 4–8 hours.', 'The agent proposes blasters, feed and poke-hole steps.'].map((l, i) =>
      <g key={i}><circle cx={926} cy={156 + i * 30} r="3" style={{ fill: 'var(--brand)' }} /><text x={936} y={160 + i * 30} style={T(10.5)}>{l}</text></g>)}

    <Panel x={544} y={328} w={360} h={264} title="Response playbook for C4" sub="sent to the CCR with the alert" />
    {[['Now', 'Fire C4 cone air blasters, sequence B', 'running', WARN_T], ['Now', 'Kiln feed −3 % (268 → 260 t/h)', 'approved', GOOD], ['+30 min', 'Poke holes C4-2 and C4-3, permit ready', 'planned', MUT], ['+2 h', 'Check draft back below −25 mbar', 'planned', MUT], ['If score > 85', 'Stop feed and clear under permit', 'standby', BAD]].map(([w, a, s, col], i) => { const y = 370 + i * 42;
      return <g key={i}><text x={556} y={y} style={T(9.5, 700, MUT)}>{w.toUpperCase()}</text><text x={556} y={y + 16} style={T(11)}>{a}</text>
        <text x={892} y={y + 16} textAnchor="end" style={T(10, 700, col)}>{s}</text><line x1={556} x2={892} y1={y + 26} y2={y + 26} style={{ stroke: 'var(--m-eq-2)' }} /></g>; })}
    <Panel x={912} y={328} w={356} h={264} title="Before and after the model" sub="Apr–Dec 2025 → Jan–Aug 2026" />
    {[['Jams', '13', '3', '−77 %'], ['Kiln stop hours', '46.4', '14.3', '−69 %'], ['Clinker lost, t', '14,500', '4,480', '≈10,000 saved']].map(([l, a, b, d], i) => { const y = 380 + i * 50;
      return <g key={l}><text x={924} y={y} style={T(10.5, 600)}>{l}</text>
        <text x={924} y={y + 22} style={{ ...T(16, 700, MUT), ...NUM }}>{a}</text><text x={1010} y={y + 22} style={T(12, 400, MUT)}>→</text>
        <text x={1032} y={y + 22} style={{ ...T(16, 700, GOOD), ...NUM }}>{b}</text><text x={1256} y={y + 22} textAnchor="end" style={T(11, 700, GOOD)}>{d}</text></g>; })}
    <text x={924} y={566} style={T(10, 400, MUT)}>Manual clearing jobs in the cyclones: none since March.</text>
    <EventCard c={c} a="PH-01" x={12} y={604} w={1256} h={142} n={150} />
  </g>;
}
function CycloneJam({ c }) { return <Mimic c={c} w={1280} h={760} note="jam score from cone temperatures, stage ΔP, draft and meal flow; trained on this kiln’s own history"><JamView c={c} /></Mimic>; }

/* ---------------- pyro heat balance ---------------- */
function HeatView({ c }) {
  const m = useMimic(); const v = t => m.read('HB-01', t).v;
  const sph = v('sph') ?? 736, ph = v('ph_loss') ?? 178, cool = v('cooler_loss') ?? 108, shl = v('shell_loss') ?? 33;
  const react = 405, moist = 6, other = Math.max(1, sph - react - ph - cool - shl - moist);
  const outs = [
    { l: 'Clinker formation (theoretical)', v: react, best: 405, col: 'var(--brand)' },
    { l: 'Preheater exit gas', v: ph, best: 166, col: BAD, t: 'ph_loss' },
    { l: 'Cooler exhaust and hot clinker', v: cool, best: 102, col: WARN, t: 'cooler_loss' },
    { l: 'Kiln shell radiation', v: shl, best: 30, col: WARN, t: 'shell_loss' },
    { l: 'Raw meal moisture', v: moist, best: 6, col: 'var(--m-edge)' },
    { l: 'Other and unaccounted', v: other, best: 3, col: 'var(--m-edge)' },
  ];
  const K = 0.48; /* px per kcal */
  const X1 = 120, X2 = 470, Y0 = 84; let yIn = Y0; let yOut = Y0 - 4;
  const bands = outs.map(o => { const h = o.v * K; const b = { ...o, y1: yIn, y2: yOut, h }; yIn += h; yOut += Math.max(h, 30) + 10; return b; });
  const kcalL = 32; /* ₹ lakh per year per kcal/kg */
  return <g>
    <Title x={16} y={28}>Pyro heat balance · where every kcal of fuel goes, against the best week, and the levers to take it back</Title>
    <Panel x={12} y={44} w={800} h={548} title="Heat balance · kiln line 1" sub="kcal/kg clinker · band width is heat · best week 14–20 Sep, 718 kcal/kg" />
    <rect x={X1 - 70} y={Y0} width={70} height={sph * K} rx="4" style={{ fill: 'var(--brand)', opacity: 0.85 }} />
    <text x={X1 - 35} y={Y0 + sph * K / 2 - 8} textAnchor="middle" style={T(10, 700, '#fff')}>FUEL IN</text>
    <text x={X1 - 35} y={Y0 + sph * K / 2 + 10} textAnchor="middle" style={{ ...T(15, 700, '#fff'), ...NUM }}>{nf(sph, 0)}</text>
    <text x={X1 - 35} y={Y0 + sph * K / 2 + 24} textAnchor="middle" style={T(9, 400, '#fff')}>kcal/kg</text>
    {bands.map(b => <g key={b.l} onClick={() => b.t && m.select('HB-01')} style={{ cursor: b.t ? 'pointer' : 'default' }}>
      <path d={`M${X1} ${b.y1} C${X1 + 170} ${b.y1} ${X2 - 170} ${b.y2} ${X2} ${b.y2} L${X2} ${b.y2 + b.h} C${X2 - 170} ${b.y2 + b.h} ${X1 + 170} ${b.y1 + b.h} ${X1} ${b.y1 + b.h} Z`} style={{ fill: b.col, opacity: 0.32 }} />
      <rect x={X2} y={b.y2} width={10} height={Math.max(2, b.h)} style={{ fill: b.col }} />
      <text x={X2 + 18} y={b.y2 + Math.min(b.h / 2, 14) + 4} style={T(11, 650)}>{b.l}</text>
      <text x={X2 + 18} y={b.y2 + Math.min(b.h / 2, 14) + 19} style={{ ...T(10.5, 700, b.v - b.best > 3 ? BAD : MUT), ...NUM }}>{nf(b.v, 0)} kcal/kg{b.v - b.best >= 1 ? `  · +${nf(b.v - b.best, 0)} over best week` : ''}</text>
    </g>)}

    <LiveTile a="HB-01" t="sph" x={824} y={44} w={218} h={64} label="Specific heat, live" sub="best week 718 · target 705" dec={0} />
    <LiveTile a="HB-01" t="false_air" x={1050} y={44} w={218} h={64} label="False air, kiln inlet → PH exit" sub="normal 6.5 %" />
    <Panel x={824} y={118} w={444} h={150} title="O₂ along the gas path" sub="% · rises where air leaks in" />
    {[['Kiln inlet', 1.9], ['C5', 2.6], ['C3', 3.1], ['C1 / PH exit', m.read('PH-01', 'ph_o2').v ?? 4.9]].map(([l, o], i, a) => { const x = 860 + i * 124; const y = 236 - o * 14;
      return <g key={l}>{i > 0 && <line x1={x - 124} y1={236 - a[i - 1][1] * 14} x2={x} y2={y} style={{ stroke: i === 1 ? BAD : 'var(--brand)', strokeWidth: 2.4 }} />}
        <circle cx={x} cy={y} r="5" style={{ fill: i === 1 ? BAD : 'var(--brand)' }} />
        <text x={x} y={y - 10} textAnchor="middle" style={{ ...T(11, 700), ...NUM }}>{nf(o, 1)}</text>
        <text x={x} y={258} textAnchor="middle" style={T(9.5, 400, MUT)}>{l}</text></g>; })}
    <text x={918} y={180} style={T(9.5, 700, BAD)}>seal leak</text>

    <Panel x={824} y={278} w={444} h={314} title="Levers the agent ranks" sub="kcal/kg and ₹ a year at ₹32 lakh per kcal/kg" />
    <text x={836} y={318} style={T(9.5, 700, MUT)}>ACTION</text><text x={1150} y={318} textAnchor="end" style={T(9.5, 700, MUT)}>KCAL/KG</text><text x={1256} y={318} textAnchor="end" style={T(9.5, 700, MUT)}>₹ L / YR</text>
    {[['Replace kiln inlet seal blocks', 9, 'next stop'], ['Seal C5 meal pipe flap', 2, 'this week'], ['ID fan −15 rpm, hold 2.8 % O₂', 2, 'now'], ['Cooler compartment 2 fan +5 % (red river)', 4, 'now'], ['Burner axial air −3 %, flame 21 m', 2, 'now'], ['Shell fans on at 38 m only', 1, 'now']].map(([a, k, w], i) => { const y = 344 + i * 36;
      return <g key={a}><text x={836} y={y} style={T(11)}>{a}</text><text x={836} y={y + 14} style={T(9.5, 400, MUT)}>{w}</text>
        <text x={1150} y={y} textAnchor="end" style={{ ...T(11.5, 700, GOOD), ...NUM }}>−{k}</text><text x={1256} y={y} textAnchor="end" style={{ ...T(11.5, 700), ...NUM }}>{nf(k * kcalL, 0)}</text></g>; })}
    <line x1={836} x2={1256} y1={562} y2={562} style={{ stroke: 'var(--m-eq-3)' }} />
    <text x={836} y={580} style={T(11, 700)}>All levers</text><text x={1150} y={580} textAnchor="end" style={{ ...T(12, 700, GOOD), ...NUM }}>−20</text><text x={1256} y={580} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{nf(20 * kcalL, 0)}</text>
    <EventCard c={c} a="HB-01" x={12} y={604} w={1256} h={142} n={150} />
  </g>;
}
function HeatBalance({ c }) { return <Mimic c={c} w={1280} h={760} note="heat balance closed every minute: fuel, feed, gas analysis at kiln inlet, C5 and PH exit, cooler air and temperatures"><HeatView c={c} /></Mimic>; }

/* ---------------- ball mill media wear ---------------- */
const GRADES = [['30 mm', 52], ['25 mm', 48], ['20 mm', 40], ['17 mm', 28]];
function MediaView({ c }) {
  const m = useMimic(); const fill = m.read('MCH-01', 'fill').v ?? 28.1; const mass = m.read('MCH-01', 'ball_mass').v ?? 158.6;
  const worn = 168 - mass; const share = [0.45, 0.36, 0.19, 0];
  /* charge cross-section: filling degree → chord height */
  const cx = 150, cy = 230, r = 104;
  const hOf = f => { let th = Math.PI; for (let i = 0; i < 40; i++) th = th - (th - Math.sin(th) - 2 * Math.PI * f) / (1 - Math.cos(th)); return r * (1 - Math.cos(th / 2)); };
  const h = hOf(fill / 100); const yc = cy + r - h; const yd = cy + r - hOf(0.305); const half = Math.sqrt(Math.max(0, r * r - (yc - cy) ** 2));
  const DAYS = 20; const pts = Array.from({ length: DAYS + 1 }, (_, i) => ({ fill: 30.5 - (30.5 - fill) * i / DAYS + 0.12 * (R(`mf${i}`) - 0.5), kwh: 31.5 + (m.read('MCH-01', 'kwh_t').v - 31.5) * i / DAYS + 0.25 * (R(`mk${i}`) - 0.5) }));
  return <g>
    <Title x={16} y={28}>Ball mill media wear · cement mill 1, charge filling, media worn by grade and the top-up the agent proposes</Title>
    <Panel x={12} y={44} w={640} h={330} title="Cement mill 1 · 4.6 m × 14 m, two compartments" sub="charge estimated from mill power, mill ear and tonnes ground" />
    <circle cx={cx} cy={cy} r={r} style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 6 }} />
    {Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * Math.PI; return <line key={i} x1={cx + Math.cos(a) * (r - 3)} y1={cy + Math.sin(a) * (r - 3)} x2={cx + Math.cos(a) * (r - 12)} y2={cy + Math.sin(a) * (r - 12)} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 3 }} />; })}
    <path d={`M${cx - half} ${yc} A${r} ${r} 0 0 0 ${cx + half} ${yc} Z`} style={{ fill: WARN, opacity: 0.55 }} />
    <line x1={cx - half} x2={cx + half} y1={yc} y2={yc} style={{ stroke: WARN_T, strokeWidth: 1.5 }} />
    <line x1={cx - r - 14} x2={cx + r + 14} y1={yd} y2={yd} style={{ stroke: GOOD, strokeDasharray: '4 3' }} />
    <text x={cx} y={cy + r + 22} textAnchor="middle" style={T(10.5, 650)}>Compartment 2 · cross-section</text>
    <text x={cx + r + 16} y={yd + 3} style={T(9, 600, GOOD)}>design 30.5 %</text>
    <text x={cx} y={yc + 22} textAnchor="middle" style={{ ...T(14, 700, WARN_T), ...NUM }}>{nf(fill, 1)} %</text>
    {/* long section */}
    <rect x={310} y={110} width={326} height={120} rx="12" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 3 }} />
    <line x1={420} x2={420} y1={112} y2={228} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 4, strokeDasharray: '6 3' }} />
    {Array.from({ length: 28 }, (_, i) => <circle key={'a' + i} cx={322 + (i % 7) * 14} cy={218 - Math.floor(i / 7) * 13} r={6} style={{ fill: 'var(--m-edge)', opacity: 0.8 }} />)}
    {Array.from({ length: 64 }, (_, i) => { const col = i % 16; const row = Math.floor(i / 16); const rr = 4.2 - col * 0.12; return <circle key={'b' + i} cx={430 + col * 12.8} cy={222 - row * 9} r={rr} style={{ fill: WARN, opacity: 0.85 }} />; })}
    <text x={365} y={250} textAnchor="middle" style={T(10, 650)}>Comp. 1 · 90–60 mm</text><text x={528} y={250} textAnchor="middle" style={T(10, 650)}>Comp. 2 · 30–17 mm</text>
    <text x={420} y={104} textAnchor="middle" style={T(9, 400, MUT)}>diaphragm</text>
    {[['Media in comp. 2', `${nf(mass, 1)} t`, 'design 168 t'], ['Worn since top-up', `${nf(worn, 1)} t`, '236,000 t ground'], ['Last top-up', '14 Jun', '6 t of 25 mm']].map(([l, a, b], i) =>
      <g key={l}><text x={318 + i * 110} y={286} style={T(9.5, 400, MUT)}>{l}</text><text x={318 + i * 110} y={306} style={{ ...T(14, 700, i === 1 ? WARN_T : 'var(--m-text)'), ...NUM }}>{a}</text><text x={318 + i * 110} y={322} style={T(9, 400, MUT)}>{b}</text></g>)}

    <LiveTile a="MCH-01" t="fill" x={664} y={44} w={196} h={64} label="Filling, compartment 2" sub="design 30.5 % · alert 28.25" />
    <LiveTile a="MCH-01" t="wear" x={868} y={44} w={196} h={64} label="Media wear rate" sub="high-chrome · normal 38 g/t" />
    <LiveTile a="MCH-01" t="kwh_t" x={1072} y={44} w={196} h={64} label="Mill specific power" sub="31.5 after top-up" />
    <LiveTile a="MCH-01" t="ear" x={664} y={116} w={196} h={64} label="Mill ear, compartment 2" sub="normal 84 dB" />
    <LiveTile a="CM-01" t="blaine" x={868} y={116} w={196} h={64} label="Blaine, mill 1" sub="target 3,150 cm²/g" dec={0} />
    <LiveTile a="CM-01" t="feed" x={1072} y={116} w={196} h={64} label="Feed, mill 1" sub="t/h" />

    <Panel x={664} y={190} w={604} h={184} title="Filling and specific power since the last top-up" sub="20 days · daily average" />
    {[27, 29, 31].map(y0 => { const y = 356 - (y0 - 26.5) * 30; return <g key={y0}><line x1={700} x2={1256} y1={y} y2={y} style={{ stroke: 'var(--m-eq-2)' }} /><text x={694} y={y + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{y0}</text></g>; })}
    <polyline points={pts.map((p, i) => `${704 + i * 27},${356 - (p.fill - 26.5) * 30}`).join(' ')} style={{ fill: 'none', stroke: WARN_T, strokeWidth: 2.2 }} />
    <polyline points={pts.map((p, i) => `${704 + i * 27},${356 - (p.kwh - 30) * 30}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2, strokeDasharray: '5 3' }} />
    <text x={1256} y={232} textAnchor="end" style={T(9.5, 650, WARN_T)}>— filling %</text><text x={1256} y={246} textAnchor="end" style={T(9.5, 650, 'var(--brand)')}>- - specific power, kWh/t (31.5 → 33.6)</text>

    <Panel x={12} y={384} w={640} h={208} title="Media by grade, compartment 2" sub="t · design against estimate now" />
    {GRADES.map(([g, d], i) => { const now = d - worn * share[i]; const x = 60 + i * 150; const sc = 2.4;
      return <g key={g}><rect x={x} y={560 - d * sc} width={34} height={d * sc} style={{ fill: 'var(--m-eq-3)' }} />
        <rect x={x + 40} y={560 - now * sc} width={34} height={now * sc} style={{ fill: now < d - 2 ? WARN : 'var(--brand)' }} />
        <text x={x + 17} y={554 - d * sc} textAnchor="middle" style={{ ...T(9.5, 600, MUT), ...NUM }}>{d}</text>
        <text x={x + 57} y={554 - now * sc} textAnchor="middle" style={{ ...T(9.5, 700), ...NUM }}>{nf(now, 1)}</text>
        <text x={x + 37} y={578} textAnchor="middle" style={T(10.5, 650)}>{g}</text></g>; })}
    <text x={640} y={418} textAnchor="end" style={T(9.5, 400, MUT)}>grey = design · amber = worn below design</text>

    <Panel x={664} y={384} w={604} h={208} title="Top-up the agent proposes" sub="next weekly stop · high-chrome media" />
    <text x={676} y={424} style={T(9.5, 700, MUT)}>SIZE</text><text x={820} y={424} textAnchor="end" style={T(9.5, 700, MUT)}>TONNES</text><text x={940} y={424} textAnchor="end" style={T(9.5, 700, MUT)}>₹ LAKH</text>
    {[['30 mm', 5], ['25 mm', 4], ['20 mm', 2]].map(([g, t], i) => <g key={g}><text x={676} y={448 + i * 24} style={T(11)}>{g}</text><text x={820} y={448 + i * 24} textAnchor="end" style={{ ...T(11.5, 700), ...NUM }}>{t}</text><text x={940} y={448 + i * 24} textAnchor="end" style={{ ...T(11.5), ...NUM }}>{nf(t * 1.45, 1)}</text></g>)}
    <line x1={676} x2={940} y1={516} y2={516} style={{ stroke: 'var(--m-eq-3)' }} />
    <text x={676} y={536} style={T(11, 700)}>Total</text><text x={820} y={536} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>11</text><text x={940} y={536} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>16.0</text>
    {[['Back to', '30.5 % filling'], ['Power', '−1.8 kWh/t'], ['Worth', '₹1.6 crore a year'], ['Pays back', 'in 5 weeks']].map(([k, v], i) =>
      <g key={k}><text x={968} y={430 + i * 36} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={968} y={446 + i * 36} style={T(12, 700, i === 2 ? GOOD : 'var(--m-text)')}>{v}</text></g>)}
    <text x={676} y={572} style={T(10, 400, MUT)}>Mill 2: filling {nf(m.read('MCH-02', 'fill').v, 1)} %, wear {nf(m.read('MCH-02', 'wear').v, 0)} g/t · no top-up needed yet</text>
    <EventCard c={c} a="MCH-01" x={12} y={604} w={1256} h={142} n={150} />
  </g>;
}
function BallMedia({ c }) { return <Mimic c={c} w={1280} h={760} note="media model from mill kW, mill ear dB, feed and tonnes ground since the last top-up; checked against inside measurements at each stop"><MediaView c={c} /></Mimic>; }

export default { 'cyclone-jam': CycloneJam, 'heat-balance': HeatBalance, 'ball-media': BallMedia };
