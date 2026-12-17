/* Cement (Aravali Cement, Unit 2): cyclone jamming prediction (two strings), pyro heat balance optimisation and ball mill media wear. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard, Para } from './cables-ui.jsx';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');

/* ---------------- cyclone jamming prediction ---------------- */
/* Two strings of five stages. String 2 stage 4 follows the live tags; the others are steady. Levels: watch 30, warning 50, critical 75. */
const LV = [[75, 'Critical', BAD], [50, 'Warning', WARN], [30, 'Watch', '#d6b656'], [0, 'Normal', GOOD]];
const lvOf = v => LV.find(l => v >= l[0]);
const S1 = [6, 9, 14, null, 19], S2 = [8, 12, 22, null, 31];
/* 24 h severity timeline, 96 windows of 15 min, per string */
const TL = { s1: Array.from({ length: 96 }, (_, i) => 12 + 10 * R(`t1${i}`) + (i > 70 ? 6 : 0)), s2: Array.from({ length: 96 }, (_, i) => (i < 56 ? 10 + 12 * R(`t2${i}`) : 18 + (i - 56) * 1.07 + 4 * R(`t2${i}`))) };

function Gauge2({ cx, cy, r, v, label, sub }) {
  const [, name, col] = lvOf(v); const a0 = Math.PI, f = Math.max(0, Math.min(1, v / 100));
  const pt = t => [cx + r * Math.cos(a0 + t * Math.PI), cy + r * Math.sin(a0 + t * Math.PI)];
  const arc = (t0, t1) => { const [x0, y0] = pt(t0), [x1, y1] = pt(t1); return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`; };
  const [nx, ny] = [cx + (r - 18) * Math.cos(a0 + f * Math.PI), cy + (r - 18) * Math.sin(a0 + f * Math.PI)];
  return <g>
    {[[0, 0.3, GOOD], [0.3, 0.5, '#d6b656'], [0.5, 0.75, WARN], [0.75, 1, BAD]].map(([t0, t1, c]) => <path key={t0} d={arc(t0, t1)} style={{ fill: 'none', stroke: c, strokeWidth: 12, opacity: 0.28 }} />)}
    <path d={arc(0, f)} style={{ fill: 'none', stroke: col, strokeWidth: 12 }} />
    <line x1={cx} y1={cy} x2={nx} y2={ny} style={{ stroke: 'var(--m-text)', strokeWidth: 2.5 }} /><circle cx={cx} cy={cy} r={5} style={{ fill: 'var(--m-text)' }} />
    <text x={cx} y={cy + 30} textAnchor="middle" style={{ ...T(22, 700, col), ...NUM }}>{nf(v, 0)} %</text>
    <text x={cx} y={cy + 46} textAnchor="middle" style={T(10.5, 700, col)}>{name}</text>
    <text x={cx} y={cy - r - 12} textAnchor="middle" style={T(11.5, 700)}>{label}</text>
    {sub && <text x={cx} y={cy + 62} textAnchor="middle" style={T(9.5, 400, MUT)}>{sub}</text>}
    <text x={cx - r} y={cy + 16} textAnchor="middle" style={T(9, 400, MUT)}>0</text><text x={cx + r} y={cy + 16} textAnchor="middle" style={T(9, 400, MUT)}>100</text>
  </g>;
}

function StringCol({ x, y, risks, label, m }) {
  return <g>
    <text x={x + 52} y={y - 8} textAnchor="middle" style={T(10.5, 700, MUT)}>{label}</text>
    {risks.map((v, i) => { const yy = y + i * 64; const [, , col] = lvOf(v); const hot = v >= 50;
      return <g key={i} onClick={() => m.select('PH-01')} style={{ cursor: 'pointer' }}>
        {i > 0 && <line x1={x + 26} y1={yy - 20} x2={x + 26} y2={yy} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 3, opacity: 0.5 }} />}
        <path d={`M${x} ${yy} h52 v18 l-18 22 v4 h-16 v-4 l-18 -22 z`} style={{ fill: hot ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: hot ? 2.4 : 1.4 }} />
        {hot && <path d={`M${x + 12} ${yy + 30} q14 -8 28 0 l-8 10 h-12 z`} style={{ fill: col, opacity: 0.55 }} />}
        <text x={x + 26} y={yy + 14} textAnchor="middle" style={T(10, 700)}>{`C${i + 1}`}</text>
        <rect x={x + 60} y={yy + 6} width={44} height={20} rx="4" style={{ fill: hot ? col : 'var(--bg)', stroke: col }} />
        <text x={x + 82} y={yy + 20} textAnchor="middle" style={{ ...T(11, 700, hot ? '#fff' : col), ...NUM }}>{nf(v, 0)} %</text>
        {hot && [0, 1].map(k => <circle key={k} cx={x + (k ? 44 : 8)} cy={yy + 26} r="3.5" style={{ fill: WARN }} className="m-blink" />)}
      </g>; })}
  </g>;
}

function JamView({ c }) {
  const m = useMimic();
  const r2 = m.read('PH-01', 'jam_index').v ?? 61, r1 = m.read('PH-01', 'jam_s1').v ?? 24, ttj = m.read('PH-01', 'ttj').v ?? 35, cl = m.read('PH-01', 'hm_cl'), so3 = m.read('PH-01', 'hm_so3');
  const draft = m.read('PH-01', 'c4_draft'), cone = m.read('PH-01', 'c4_cone');
  const s1 = S1.map((v, i) => (i === 3 ? r1 : v)), s2 = S2.map((v, i) => (i === 3 ? r2 : v));
  const X0 = 120, CW = (888 - X0) / 96;
  return <g>
    <Title x={16} y={28}>Cyclone jamming prediction · risk score of each string and stage, time to jam, the cause and what to do</Title>

    <Panel x={12} y={44} w={900} h={118} title="Severity timeline · last 24 h · 15-min windows" />
    {[['String 1', TL.s1], ['String 2', TL.s2]].map(([l, arr], k) => <g key={l}>
      <text x={24} y={88 + k * 30} style={T(11, 650)}>{l}</text>
      {arr.map((v, i) => <rect key={i} x={X0 + i * CW} y={76 + k * 30} width={CW - 1} height={18} rx="1.5" style={{ fill: lvOf(v)[2], opacity: v >= 30 ? 0.9 : 0.35 }} />)}
    </g>)}
    {['24 h ago', '18 h', '12 h', '6 h', 'now'].map((l, i) => <text key={l} x={X0 + i * (888 - X0) / 4} y={150} textAnchor={i === 4 ? 'end' : i === 0 ? 'start' : 'middle'} style={T(9.5, 400, MUT)}>{l}</text>)}
    {LV.slice().reverse().map(([lo, n, col], i) => <g key={n}><rect x={480 + i * 104} y={54} width={10} height={10} rx="2" style={{ fill: col, opacity: lo >= 30 ? 0.9 : 0.35 }} /><text x={495 + i * 104} y={63} style={T(9.5, 400, MUT)}>{n}{lo ? ` ≥ ${lo} %` : ' < 30 %'}</text></g>)}

    <Panel x={12} y={172} w={300} h={392} title="Preheater · 2 strings × 5 stages" />
    <StringCol x={36} y={222} risks={s1} label="STRING 1" m={m} />
    <StringCol x={176} y={222} risks={s2} label="STRING 2" m={m} />
    <text x={24} y={554} style={T(9.5, 400, MUT)}>● air cannons · blinking = firing · click a cyclone for its values</text>

    <Panel x={324} y={172} w={588} h={204} title="Risk score by string" sub="highest stage of each string" />
    <Gauge2 cx={470} cy={292} r={70} v={r1} label="String 1 · stage 4" sub="no action needed" />
    <Gauge2 cx={766} cy={292} r={70} v={r2} label="String 2 · stage 4" sub={`time to jam ${nf(ttj, 0)} min`} />

    <Panel x={324} y={386} w={588} h={178} title="String 2 · risk drivers" sub="share of the score now" />
    {[['Hot meal chlorine', `${nf(cl.v, 2)} % · normal 0.85`, 36, cl.st], ['Stage 4 draft', `${nf(draft.v, 1)} mbar · normal −28`, 24, draft.st], ['Cone temperature', `${nf(cone.v, 0)} °C · normal 812`, 19, cone.st], ['Hot meal SO₃', `${nf(so3.v, 1)} % · normal 2.1`, 13, so3.st], ['Meal flow in the dip pipe', 'down 8 %', 8, 'good']].map(([l, v, w, sst], i) => { const y = 424 + i * 27;
      return <g key={l}><text x={336} y={y} style={T(11)}>{l}</text><text x={560} y={y} style={{ ...T(10.5, 650, sst === 'bad' ? BAD : sst === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{v}</text>
        <HBar x={740} y={y - 8} w={120} h={7} f={w / 40} col={i < 2 ? BAD : i < 4 ? WARN : 'var(--m-edge)'} /><text x={900} y={y} textAnchor="end" style={{ ...T(10.5, 700), ...NUM }}>{w} %</text></g>; })}

    <rect x={924} y={44} width={344} height={332} rx="8" style={{ fill: 'var(--bg)', stroke: r2 >= 50 ? WARN : 'var(--m-eq-3)', strokeWidth: 1.6 }} />
    <text x={938} y={68} style={T(10.5, 700, 'var(--brand)', { letterSpacing: '.08em' })}>ALERT · STRING 2</text>
    <text x={1254} y={70} textAnchor="end" style={{ ...T(16, 700, lvOf(r2)[2]), ...NUM }}>Risk {nf(r2, 0)} %</text>
    {[['Where', 'String 2, stage 4'], ['Time to jam', `${nf(ttj, 0)} min`], ['Cause', 'High chlorine'], ['Level', lvOf(r2)[1]]].map(([k, v], i) => <g key={k}><text x={938} y={98 + i * 24} style={T(11, 400, MUT)}>{k}</text><text x={1040} y={98 + i * 24} style={T(11.5, 700)}>{v}</text></g>)}
    <text x={938} y={202} style={T(10, 700, 'var(--brand)', { letterSpacing: '.08em' })}>DO THIS</text>
    {['Reduce kiln feed by 5 % for 30 min (483 → 459 t/h).', 'Raise kiln-inlet O₂ to cut SO₃ volatility.', 'Set string 2, stage 4 air cannons to a 6-min blast cycle until the risk falls below 30 %.'].map((t, i) =>
      <Para key={i} x={938} y={[222, 256, 278][i]} text={`${i + 1}. ${t}`} n={52} lh={14} size={11} />)}
    <text x={938} y={360} style={T(9.5, 400, MUT)}>Sent to the CCR and the shift engineer · feed cut applied</text>

    <Panel x={924} y={386} w={344} h={178} title="Before and after the model" sub="2025 → 2026" />
    {[['Jams', '13', '3', '−77 %'], ['Kiln stop hours', '46.4', '14.3', '−69 %'], ['Clinker lost, t', '14,500', '4,480', '≈ 10,000 saved']].map(([l, a, b, d], i) => { const y = 432 + i * 44;
      return <g key={l}><text x={936} y={y} style={T(10.5, 600)}>{l}</text>
        <text x={936} y={y + 20} style={{ ...T(15, 700, MUT), ...NUM }}>{a}</text><text x={1010} y={y + 20} style={T(12, 400, MUT)}>→</text>
        <text x={1030} y={y + 20} style={{ ...T(15, 700, GOOD), ...NUM }}>{b}</text><text x={1256} y={y + 20} textAnchor="end" style={T(11, 700, GOOD)}>{d}</text></g>; })}

    {[['Hours ahead', 'warning of slow build-up'], ['Every minute', 'each cyclone re-scored'], ['3 levels', 'watch, warning, critical'], ['40–60 %', 'less unplanned downtime']].map(([a, b], i) =>
      <g key={a}><rect x={12 + i * 226} y={576} width={218} height={52} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
        <text x={24 + i * 226} y={598} style={T(14, 700, 'var(--brand)')}>{a}</text><text x={24 + i * 226} y={617} style={T(10.5, 400, MUT)}>{b}</text></g>)}
    <EventCard c={c} a="PH-01" x={916} y={576} w={352} h={172} n={52} />
    <Panel x={12} y={640} w={892} h={108} title="How the score is built" />
    {['Draft, cone temperature, stage ΔP and meal flow every 10 s; hot meal Cl and SO₃ from the lab every 2 h.', 'Model trained on 3 years of this kiln with 13 past jams; each stage of each string gets a risk score and a time to jam.', 'Coating builds for hours before the DCS pressure alarm trips: the score sees it first.'].map((l, i) =>
      <g key={i}><circle cx={28} cy={672 + i * 24} r="3" style={{ fill: 'var(--brand)' }} /><text x={38} y={676 + i * 24} style={T(11)}>{l}</text></g>)}
  </g>;
}
function CycloneJam({ c }) { return <Mimic c={c} w={1280} h={760} note="risk from draft, cone temperatures, stage ΔP, meal flow and hot meal chemistry; trained on this kiln’s own history"><JamView c={c} /></Mimic>; }

/* ---------------- pyro heat balance ---------------- */
function HeatView({ c }) {
  const m = useMimic(); const v = t => m.read('HB-01', t).v;
  const sph = v('sph') ?? 780, ph = v('ph_loss') ?? 198, cool = v('cooler_loss') ?? 122, shl = v('shell_loss') ?? 33;
  const react = 405, moist = 8, other = Math.max(1, sph - react - ph - cool - shl - moist);
  const outs = [
    { l: 'Clinker formation (theoretical)', v: react, best: 405, col: 'var(--brand)' },
    { l: 'Preheater exit gas', v: ph, best: 180, col: BAD, t: 'ph_loss' },
    { l: 'Cooler exhaust and hot clinker', v: cool, best: 110, col: WARN, t: 'cooler_loss' },
    { l: 'Kiln shell radiation', v: shl, best: 33, col: WARN, t: 'shell_loss' },
    { l: 'Raw meal moisture', v: moist, best: 8, col: 'var(--m-edge)' },
    { l: 'Other and unaccounted', v: other, best: 14, col: 'var(--m-edge)' },
  ];
  const K = 0.46; /* px per kcal */
  const X1 = 120, X2 = 470, Y0 = 84; let yIn = Y0; let yOut = Y0 - 4;
  const bands = outs.map(o => { const h = o.v * K; const b = { ...o, y1: yIn, y2: yOut, h }; yIn += h; yOut += Math.max(h, 30) + 10; return b; });
  const kcalL = 45; /* ₹ lakh per year per kcal/kg (2.38 Mt clinker a year) */
  return <g>
    <Title x={16} y={28}>Pyro heat balance · where every kcal of fuel goes, against the best runs, and the levers to take it back</Title>
    <Panel x={12} y={44} w={800} h={548} title="Heat balance · kiln line 1" sub="kcal/kg clinker · band width is heat · best runs of band 8: 750 · golden target 768" />
    <rect x={X1 - 70} y={Y0} width={70} height={sph * K} rx="4" style={{ fill: 'var(--brand)', opacity: 0.85 }} />
    <text x={X1 - 35} y={Y0 + sph * K / 2 - 8} textAnchor="middle" style={T(10, 700, '#fff')}>FUEL IN</text>
    <text x={X1 - 35} y={Y0 + sph * K / 2 + 10} textAnchor="middle" style={{ ...T(15, 700, '#fff'), ...NUM }}>{nf(sph, 0)}</text>
    <text x={X1 - 35} y={Y0 + sph * K / 2 + 24} textAnchor="middle" style={T(9, 400, '#fff')}>kcal/kg</text>
    {bands.map(b => <g key={b.l} onClick={() => b.t && m.select('HB-01')} style={{ cursor: b.t ? 'pointer' : 'default' }}>
      <path d={`M${X1} ${b.y1} C${X1 + 170} ${b.y1} ${X2 - 170} ${b.y2} ${X2} ${b.y2} L${X2} ${b.y2 + b.h} C${X2 - 170} ${b.y2 + b.h} ${X1 + 170} ${b.y1 + b.h} ${X1} ${b.y1 + b.h} Z`} style={{ fill: b.col, opacity: 0.32 }} />
      <rect x={X2} y={b.y2} width={10} height={Math.max(2, b.h)} style={{ fill: b.col }} />
      <text x={X2 + 18} y={b.y2 + Math.min(b.h / 2, 14) + 4} style={T(11, 650)}>{b.l}</text>
      <text x={X2 + 18} y={b.y2 + Math.min(b.h / 2, 14) + 19} style={{ ...T(10.5, 700, b.v - b.best > 3 ? BAD : MUT), ...NUM }}>{nf(b.v, 0)} kcal/kg{b.v - b.best >= 1 ? `  · +${nf(b.v - b.best, 0)} over the best runs` : ''}</text>
    </g>)}

    <LiveTile a="HB-01" t="sph" x={824} y={44} w={218} h={64} label="SHC, live heat balance" sub="golden 768 · best runs 750" dec={0} />
    <LiveTile a="HB-01" t="false_air" x={1050} y={44} w={218} h={64} label="False air, kiln inlet → PH exit" sub="normal 6.5 %" />
    <Panel x={824} y={118} w={444} h={150} title="O₂ along the gas path" sub="% · rises where air leaks in" />
    {[['Kiln inlet', 2.1], ['C5', 2.6], ['C3', 3.1], ['C1 / PH exit', m.read('PH-01', 'ph_o2').v ?? 4.1]].map(([l, o], i, a) => { const x = 860 + i * 124; const y = 236 - o * 14;
      return <g key={l}>{i > 0 && <line x1={x - 124} y1={236 - a[i - 1][1] * 14} x2={x} y2={y} style={{ stroke: i === 1 ? BAD : 'var(--brand)', strokeWidth: 2.4 }} />}
        <circle cx={x} cy={y} r="5" style={{ fill: i === 1 ? BAD : 'var(--brand)' }} />
        <text x={x} y={y - 10} textAnchor="middle" style={{ ...T(11, 700), ...NUM }}>{nf(o, 1)}</text>
        <text x={x} y={258} textAnchor="middle" style={T(9.5, 400, MUT)}>{l}</text></g>; })}
    <text x={918} y={180} style={T(9.5, 700, BAD)}>seal leak</text>

    <Panel x={824} y={278} w={444} h={314} title="Levers the agent ranks" sub="kcal/kg and ₹ a year at ₹45 lakh per kcal/kg" />
    <text x={836} y={318} style={T(9.5, 700, MUT)}>ACTION</text><text x={1150} y={318} textAnchor="end" style={T(9.5, 700, MUT)}>KCAL/KG</text><text x={1256} y={318} textAnchor="end" style={T(9.5, 700, MUT)}>₹ L / YR</text>
    {[['Cooler: burner axial air −3 %, comp. 2 fan +5 %', 7, 'now · secondary and tertiary air'], ['Kiln inlet seal blocks (false air 8.9 → 6.5 %)', 4, 'next stop'], ['Kiln speed 3.27 → 3.81 rpm (filling 21.3 %)', 3, 'today, in 0.06 rpm steps'], ['Steady AFR at 14.7 t/h (calibrate dosing)', 2, 'today'], ['Seal C5 meal pipe flap', 1, 'this week'], ['Shell fans on at 34–42 m only', 1, 'now']].map(([a, k, w], i) => { const y = 344 + i * 36;
      return <g key={a}><text x={836} y={y} style={T(11)}>{a}</text><text x={836} y={y + 14} style={T(9.5, 400, MUT)}>{w}</text>
        <text x={1150} y={y} textAnchor="end" style={{ ...T(11.5, 700, GOOD), ...NUM }}>−{k}</text><text x={1256} y={y} textAnchor="end" style={{ ...T(11.5, 700), ...NUM }}>{nf(k * kcalL, 0)}</text></g>; })}
    <line x1={836} x2={1256} y1={562} y2={562} style={{ stroke: 'var(--m-eq-3)' }} />
    <text x={836} y={580} style={T(11, 700)}>All levers</text><text x={1150} y={580} textAnchor="end" style={{ ...T(12, 700, GOOD), ...NUM }}>−18</text><text x={1256} y={580} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{nf(18 * kcalL, 0)}</text>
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
