/* Textiles (integrated yarn complex): process views.
   poly-spinning    CP plant and POY / FDY lines with pack pressure and pack life by position
   cotton-spinning  blow room to cone winding with department humidity
   utilities        compressed air, chilled water and humidification, power and ZLD
   The texturising hall and the two vision screens live in textiles-hall.jsx and textiles-vision.jsx.
   ISA-101 style: grey equipment, colour only for state. Shapes are local SVG components that use the kit's CSS classes. */
import React from 'react';
import { Mimic, Equip, Val, Pipe, Tank, Pump, Fan, HX, Box, Lbl, Title, Zone, Bus, Transformer, Load, MiniTrend, Vessel, Flame, useMimic, stateOf } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Panel, Tile, LiveTile, TVal, HBar, EventCard, R, nf, clamp, wrap } from './textiles-ui.jsx';
import DtyHall from './textiles-hall.jsx';
import { PackageVision, VisionWall } from './textiles-vision.jsx';

const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);

/* ======================= local equipment shapes ======================= */
/** Disc ring reactor (finisher): horizontal vessel, shaft with discs, drive at the right end. */
function Finisher({ x, y, w = 176, h = 64, on = true }) {
  const cy = y + h / 2;
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx={h / 2} className="m-edge" />
    <line x1={x + 14} y1={cy} x2={x + w + 14} y2={cy} className="m-edge" style={{ strokeWidth: 2 }} />
    {Array.from({ length: 9 }).map((_, i) => <ellipse key={i} cx={x + 28 + i * ((w - 56) / 8)} cy={cy} rx="4" ry={h * 0.36} className="m-edge" style={{ opacity: 0.75 }} />)}
    <rect x={x + w + 12} y={cy - 9} width={16} height={18} rx="2" className="m-body" /><rect x={x + w + 12} y={cy - 9} width={16} height={18} rx="2" className="m-edge" />
    <circle cx={x + w + 24} cy={cy + 12} r="3" className="m-run" />
    {[x + 22, x + w - 30].map(sx => <path key={sx} d={`M${sx} ${y + h} l-6 12 h20 l-6 -12`} className="m-edge" />)}
  </g>;
}
/** Stirred reactor: kit vessel with a drawn stirrer inside (no top drive, so labels above stay clear). */
function Reactor({ x, y, w = 70, h = 100, level = 0.6 }) {
  const cx = x + w / 2;
  return <g><Vessel x={x} y={y} w={w} h={h} level={level} />
    <line x1={cx} y1={y + 8} x2={cx} y2={y + h * 0.78} className="m-edge" />
    <g className="m-spin-y" style={{ transformOrigin: `${cx}px ${y + h * 0.78}px` }}><path d={`M${cx - w * 0.28} ${y + h * 0.78} H${cx + w * 0.28}`} className="m-blade-l" /></g></g>;
}
/** Spin beam with n spin packs below it. */
function SpinBeam({ x, y, w = 250, h = 34, n = 8 }) {
  const pitch = (w - 30) / (n - 1);
  return <g className="m-shape">
    <rect x={x} y={y} width={w} height={h} rx="4" fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx="4" className="m-edge" />
    {Array.from({ length: n }).map((_, i) => { const px = x + 15 + i * pitch; return <g key={i}><path d={`M${px - 8} ${y + h} h16 l-3 12 h-10 z`} className="m-body" /><path d={`M${px - 8} ${y + h} h16 l-3 12 h-10 z`} className="m-edge" /></g>; })}
  </g>;
}
/** Filament bundles from the packs through the quench zone to the yarn guides. */
function Filaments({ x, y0, y1, y2, w = 250, n = 8 }) {
  const pitch = (w - 30) / (n - 1);
  return <g style={{ stroke: 'var(--m-edge)', strokeWidth: 0.8, fill: 'none', opacity: 0.8 }}>
    {Array.from({ length: n }).map((_, i) => { const px = x + 15 + i * pitch; return <g key={i}>
      {[-4, 0, 4].map(d => <path key={d} d={`M${px + d} ${y0} L${px} ${y1}`} />)}
      <path d={`M${px} ${y1} V${y2}`} style={{ strokeWidth: 1.1 }} /><circle cx={px} cy={y1} r="2" className="m-body" style={{ stroke: 'var(--m-edge)' }} /></g>; })}
  </g>;
}
/** Yarn packages on a winder bank (rotating). */
function Packages({ x, y, w = 250, n = 8, r = 15, on = true }) {
  const pitch = (w - 30) / (n - 1);
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x} y={y + r + 3} width={w} height={8} rx="2" className="m-body" /><rect x={x} y={y + r + 3} width={w} height={8} rx="2" className="m-edge" />
    {Array.from({ length: n }).map((_, i) => { const px = x + 15 + i * pitch; return <g key={i}>
      <circle cx={px} cy={y} r={r} style={{ fill: 'var(--m-eq-2)' }} /><circle cx={px} cy={y} r={r} className="m-edge" /><circle cx={px} cy={y} r={r * 0.36} className="m-body" /><circle cx={px} cy={y} r={r * 0.36} className="m-edge" />
      <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${px}px ${y}px`, animationDuration: '1.4s' }}><line x1={px} y1={y - r * 0.4} x2={px} y2={y - r * 0.92} className="m-edge" style={{ opacity: 0.6 }} /></g></g>; })}
  </g>;
}
/** A pair of godet rolls. */
function Godets({ x, y, r = 11 }) {
  return <g className="m-shape on">{[[x, y], [x + r * 1.5, y + r * 1.9]].map(([gx, gy], i) => <g key={i}><circle cx={gx} cy={gy} r={r} fill="url(#m-metal)" /><circle cx={gx} cy={gy} r={r} className="m-edge" />
    <g className="m-spin" style={{ transformOrigin: `${gx}px ${gy}px`, animationDuration: '1.1s' }}><line x1={gx} y1={gy} x2={gx} y2={gy - r + 2} className="m-edge" /></g></g>)}</g>;
}

/* ======================= 1. polymer to POY ======================= */
/** Pack pressure and age of 24 positions of one beam, from the live average pressure and the age of the oldest pack. */
function packsOf(beam, avg, oldest) {
  const N = 24, old = beam === 'SB-201' && oldest > 38;
  const isOld = p => old && p >= 9 && p <= 17;
  const ages = Array.from({ length: N }, (_, i) => (isOld(i + 1) ? Math.round(oldest - 2.4 * R(beam + 'o' + i)) : Math.round(3 + R(beam + 'a' + i) * Math.max(5, oldest - (old ? 15 : 6)))));
  if (!old) ages[Math.floor(R(beam + 'x') * N)] = Math.round(oldest);
  const oldP = ages.map((_, i) => (isOld(i + 1) ? 224.2 + R(beam + 'p' + i) * 5 : null));
  const young = ages.filter((_, i) => !isOld(i + 1)); const yMean = mean(young);
  const nOld = oldP.filter(v => v != null).length; const yAvg = (avg * N - oldP.reduce((s, v) => s + (v || 0), 0)) / (N - nOld);
  return ages.map((age, i) => ({ pos: i + 1, age, p: oldP[i] != null ? oldP[i] : yAvg + (age - yMean) * 0.9 + (R(beam + 'n' + i) - 0.5) * 2 }));
}
function PackRow({ beam, line, product, y }) {
  const m = useMimic();
  const pr = m.read(beam, 'pack_pressure'), life = m.read(beam, 'pack_life');
  const rows = packsOf(beam, pr.v ?? 168, life.v ?? 30);
  const x0 = 214, pitch = 23, bw = 15, top = y + 6, H = 62, lo = 150, hi = 240;
  const yOf = v => top + H - H * clamp((v - lo) / (hi - lo), 0, 1);
  return <g onClick={() => m.select(beam)} style={{ cursor: 'pointer' }} role="button">
    <text x={24} y={y + 16} style={T(12.5, 700)}>{beam} <tspan style={T(11, 400, MUT)}>· {line}</tspan></text>
    <text x={24} y={y + 31} style={T(10.5, 400, MUT)}>{product}</text>
    <text x={24} y={y + 50} style={T(10.5, 400, MUT)}>Pack pressure, average</text><TVal a={beam} t="pack_pressure" x={196} y={y + 50} unit />
    <text x={24} y={y + 66} style={T(10.5, 400, MUT)}>Oldest pack</text><TVal a={beam} t="pack_life" x={196} y={y + 66} unit dec={0} />
    <text x={24} y={y + 82} style={T(10.5, 400, MUT)}>Line break rate</text><TVal a={beam} t="break_rate" x={196} y={y + 82} unit />
    <rect x={x0 - 6} y={top - 4} width={pitch * 24 + 6} height={H + 8} rx="3" style={{ fill: 'var(--m-eq-2)', opacity: 0.45 }} />
    <line x1={x0 - 6} y1={yOf(230)} x2={x0 + pitch * 24} y2={yOf(230)} style={{ stroke: BAD, strokeWidth: 1, strokeDasharray: '4 3' }} />
    <text x={x0 + pitch * 24 + 4} y={yOf(230) + 3} style={T(9, 600, BAD)}>230</text>
    {rows.map((r, i) => { const st = stateOf(pr.def, r.p); const col = st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)'; const bx = x0 + i * pitch; const lf = clamp(r.age / 45, 0, 1);
      return <g key={i}><title>{`Position ${r.pos}: ${nf(r.p, 0)} bar, pack age ${r.age} days`}</title>
        <rect x={bx} y={yOf(r.p)} width={bw} height={top + H - yOf(r.p)} rx="2" style={{ fill: col, opacity: st === 'good' ? 0.55 : 1 }} />
        <rect x={bx} y={y + 74} width={bw} height={4} rx="2" style={{ fill: 'var(--m-eq-2)' }} /><rect x={bx} y={y + 74} width={bw * lf} height={4} rx="2" style={{ fill: r.age >= 40 ? WARN : 'var(--m-edge)' }} />
        <text x={bx + bw / 2} y={y + 90} textAnchor="middle" style={{ ...T(8.5, r.age >= 40 ? 700 : 400, r.age >= 40 ? WARN_T : MUT), ...NUM }}>{r.age >= 40 ? r.age : r.pos}</text></g>; })}
  </g>;
}

function PolySpinning({ c }) {
  return <Mimic c={c} w={1280} h={760} note="pack bars show pressure against the 230 bar limit; the strip below is pack age against 45 days">
    <Title x={16} y={30}>Polymer to POY · continuous polymerisation and spinning</Title>
    <Zone x={12} y={44} w={616} h={328} label="Continuous polymerisation · PTA + MEG to melt" />
    <Zone x={640} y={44} w={628} h={328} label="POY line 1 · direct spinning · POY 250/48" />

    {/* ---- CP plant ---- */}
    <Pipe pts={[[99, 104], [99, 130]]} kind="hot" w={3} dashed /><Pipe pts={[[99, 116], [225, 116], [225, 130]]} kind="hot" w={3} dashed />
    <Equip a="HTM-105" x={36} y={70} w={132} h={34} noId><Box x={36} y={70} w={132} h={34} title="HTM-105 · heaters" /><Flame x={52} y={98} s={10} /></Equip>
    <Val a="HTM-105" t="supply_temp" x={180} y={68} w={110} label="HTM supply" />
    <Pipe pts={[[14, 182], [64, 182]]} kind="material" arrow /><Lbl x={14} y={172} size={10} muted>Paste</Lbl><Lbl x={14} y={200} size={9.5} muted>PTA+MEG</Lbl>
    <Equip a="ES-101" x={64} y={132} w={70} h={100} label="ES-101 · esterifier" noId><Reactor x={64} y={132} /></Equip>
    <Pipe pts={[[134, 182], [190, 182]]} arrow />
    <Equip a="PP-102" x={190} y={132} w={70} h={100} label="PP-102 · prepoly" noId><Reactor x={190} y={132} level={0.48} /></Equip>
    <Pipe pts={[[260, 182], [312, 182]]} arrow />
    <Pipe pts={[[418, 150], [418, 104]]} kind="gas" w={4} />
    <Equip a="VJ-104" x={356} y={70} w={124} h={34} noId><Box x={356} y={70} w={124} h={34} title="VJ-104 · vacuum" /></Equip>
    <Val a="VJ-104" t="suction" x={492} y={68} w={110} label="Vacuum suction" />
    <Equip a="FN-103" x={312} y={150} w={204} h={64} label="FN-103 · finisher" noId><Finisher x={312} y={150} /></Equip>
    <Pipe pts={[[516, 198], [548, 198]]} />
    <Pipe pts={[[564, 198], [660, 198], [660, 109], [700, 109]]} arrow /><Pipe pts={[[606, 198], [606, 322]]} w={4} arrow />
    <Equip a="MP-106" x={530} y={180} w={38} h={36} label="MP-106" noId><Pump x={548} y={198} r={16} /></Equip>
    <Lbl x={588} y={190} size={10} muted>Melt</Lbl>
    <Val a="ES-101" t="temp" x={47} y={256} w={104} label="Esterifier" />
    <Val a="PP-102" t="vacuum" x={160} y={256} w={108} label="Prepoly vacuum" />
    <Val a="FN-103" t="iv" x={276} y={256} w={106} label="Melt IV (online)" big dec={3} />
    <Val a="FN-103" t="vacuum" x={390} y={256} w={100} label="Finisher vacuum" dec={2} />
    <Val a="MP-106" t="discharge_pressure" x={498} y={256} w={98} label="Pump discharge" />
    <Val a="FN-103" t="melt_temp" x={276} y={312} w={106} label="Melt temperature" />
    <Val a="MP-106" t="filter_dp" x={390} y={312} w={100} label="Polymer filter ΔP" />
    <Equip a="CH-107" x={500} y={322} w={120} h={34} noId><Box x={500} y={322} w={120} h={34} title="CH-107 · chips" /></Equip>
    <Val a="ES-101" t="mole_ratio" x={47} y={312} w={104} label="MEG : PTA ratio" dec={2} />
    <Val a="HTM-105" t="gas_flow" x={160} y={312} w={108} label="HTM gas" />

    {/* ---- POY line 1 ---- */}
    <Equip a="SB-201" x={700} y={92} w={250} h={46} label="SB-201 · spin beam, 48 positions" labelPos="above" noId><SpinBeam x={700} y={92} /></Equip>
    <Filaments x={700} y0={138} y1={252} y2={286} />
    <Equip a="QA-201" x={664} y={150} w={286} h={90} noId>
      <rect x={700} y={150} width={250} height={90} rx="3" style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 1.2, strokeDasharray: '5 3' }} />
      <rect x={700} y={150} width={7} height={90} className="m-body" />
      <rect x={684} y={200} width={16} height={16} className="m-body" /><Fan x={676} y={208} r={12} speed={1.4} />
      {[168, 195, 222].map(yy => <Pipe key={yy} pts={[[708, yy], [944, yy]]} kind="air" w={1.6} speed={1.6} />)}
    </Equip>
    <Equip a="WB-201A" x={700} y={284} w={250} h={46} label="WB-201A · take-up winders 1–24" noId><Packages x={700} y={302} /></Equip>
    <Val a="SB-201" t="break_rate" x={966} y={84} w={140} label="Line break rate" big />
    <Val a="SB-201" t="pack_pressure" x={1116} y={84} w={140} label="Pack pressure, average" />
    <Val a="SB-201" t="pack_life" x={1116} y={124} w={140} label="Oldest pack (limit 45)" dec={0} />
    <Val a="SB-201" t="throughput" x={966} y={134} w={140} label="Line throughput" />
    <Lbl x={966} y={190} size={11} bold>QA-201 · quench air unit</Lbl>
    <Val a="QA-201" t="velocity" x={966} y={196} w={140} label="Quench air velocity" dec={2} />
    <Val a="QA-201" t="filter_dp" x={1116} y={196} w={140} label="Quench filter ΔP" />
    <Val a="QA-201" t="air_temp" x={966} y={236} w={140} label="Air temperature" />
    <Val a="QA-201" t="rh" x={1116} y={236} w={140} label="Air humidity" />
    <Val a="WB-201A" t="full_doff" x={966} y={292} w={140} label="Full packages (full doff)" />
    <Val a="WB-201A" t="break_rate" x={1116} y={292} w={140} label="Breaks, bank 1A" />
    <Val a="WB-201A" t="speed" x={966} y={332} w={140} label="Winding speed" />
    <Val a="SPV-01" t="line_breaks" x={1116} y={332} w={140} label="Breaks seen by camera, 1 h" dec={0} />

    {/* ---- pack pressure and life ---- */}
    <Panel x={12} y={384} w={768} h={364} title="Spin pack pressure and pack life by position" sub="positions 1–24 of each beam · change at 230 bar or 45 days" />
    <PackRow beam="SB-201" line="POY line 1" product="POY 250/48 · merge M-2504" y={414} />
    <PackRow beam="SB-202" line="POY line 2" product="POY 250/48 · merge M-2504" y={524} />
    <PackRow beam="SB-211" line="FDY line 1" product="FDY 75/36 · merge M-0753" y={634} />

    {/* ---- POY line 2 and FDY line 1 ---- */}
    <Panel x={792} y={384} w={476} h={364} title="POY line 2 and FDY line 1" />
    <Equip a="SB-202" x={812} y={428} w={110} h={34} label="SB-202 · spin beam" noId><SpinBeam x={812} y={428} w={110} h={22} n={4} /></Equip>
    <path d="M922 440 H966" style={{ stroke: 'var(--m-edge)', strokeWidth: 1.1, strokeDasharray: '3 3', fill: 'none' }} />
    <Equip a="WB-202A" x={966} y={424} w={104} h={40} label="WB-202A · winders" noId><Packages x={966} y={440} w={104} n={3} r={13} /></Equip>
    <Lbl x={1092} y={418} size={9.5} muted>Chuck vibration, last 24 h</Lbl>
    <MiniTrend a="WB-202A" t="spindle_vibration" x={1092} y={424} w={164} h={38} />
    <Val a="SB-202" t="break_rate" x={812} y={492} w={104} label="Line break rate" />
    <Val a="WB-202A" t="spindle_vibration" x={924} y={492} w={118} label="Chuck vibration" />
    <Val a="WB-202A" t="bearing_temp" x={1050} y={492} w={104} label="Bearing temp." />
    <Val a="WB-202A" t="full_doff" x={1162} y={492} w={94} label="Full doff" />
    <line x1={804} y1={544} x2={1256} y2={544} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
    <Equip a="SB-211" x={812} y={564} w={110} h={34} label="SB-211 · spin beam" noId><SpinBeam x={812} y={564} w={110} h={22} n={4} /></Equip>
    <path d="M922 576 H958 M1012 590 H1076" style={{ stroke: 'var(--m-edge)', strokeWidth: 1.1, strokeDasharray: '3 3', fill: 'none' }} />
    <Equip a="GD-211" x={958} y={560} w={54} h={40} label="GD-211 · godets" noId><Godets x={972} y={572} /></Equip>
    <Equip a="WB-211A" x={1076} y={560} w={104} h={40} label="WB-211A · winders" noId><Packages x={1076} y={576} w={104} n={3} r={13} /></Equip>
    <Val a="SB-211" t="break_rate" x={812} y={628} w={104} label="Line break rate" />
    <Val a="GD-211" t="gr1_temp" x={924} y={628} w={104} label="Draw godet" />
    <Val a="GD-211" t="gr2_temp" x={1036} y={628} w={104} label="Heat-set godet" />
    <Val a="GD-211" t="opu" x={1148} y={628} w={108} label="Oil pick-up" dec={2} />
    <Val a="WB-211A" t="speed" x={812} y={676} w={104} label="Winding speed" />
    <Val a="WB-211A" t="full_doff" x={924} y={676} w={104} label="Full doff" />
    <Val a="GD-211" t="roll_vibration" x={1036} y={676} w={104} label="Godet vibration" />
    <Val a="GD-211" t="draw_ratio" x={1148} y={676} w={108} label="Draw ratio" dec={2} />
  </Mimic>;
}

/* ======================= 2. cotton spinning ======================= */
const Stage = ({ x, y, w = 120, h = 64, children }) => <g className="m-shape on"><rect x={x} y={y} width={w} height={h} rx="5" fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx="5" className="m-edge" />{children}</g>;
const Roll = ({ x, y, r, dur = 1.6 }) => <g><circle cx={x} cy={y} r={r} className="m-body" /><circle cx={x} cy={y} r={r} className="m-edge" /><g className="m-spin" style={{ transformOrigin: `${x}px ${y}px`, animationDuration: `${dur}s` }}><line x1={x} y1={y} x2={x} y2={y - r + 1.5} className="m-edge" /></g></g>;
const G = {
  blow: (x, y) => <g>{[x + 34, x + 86].map(cx => <g key={cx}><Roll x={cx} y={y + 34} r={17} dur={0.9} />{[0, 60, 120, 180, 240, 300].map(a => <line key={a} x1={cx} y1={y + 14} x2={cx} y2={y + 10} transform={`rotate(${a} ${cx} ${y + 34})`} className="m-edge" />)}</g>)}</g>,
  card: (x, y) => <g><Roll x={x + 58} y={y + 33} r={22} dur={1.2} /><Roll x={x + 24} y={y + 42} r={10} dur={0.8} /><Roll x={x + 94} y={y + 42} r={12} dur={2.2} /><path d={`M${x + 40} ${y + 14} Q${x + 58} ${y + 2} ${x + 76} ${y + 14}`} className="m-glyph" /></g>,
  draw: (x, y) => <g>{[28, 52, 76].map(d => <g key={d}><Roll x={x + d} y={y + 23} r={8} dur={1 + d / 80} /><Roll x={x + d} y={y + 43} r={8} dur={1 + d / 80} /></g>)}<path d={`M${x + 8} ${y + 33} H${x + 106}`} className="m-glyph" style={{ strokeDasharray: '2 2' }} /></g>,
  comb: (x, y) => <g><Roll x={x + 46} y={y + 36} r={18} dur={1.5} /><path d={`M${x + 30} ${y + 24} A18 18 0 0 1 ${x + 62} ${y + 24}`} className="m-glyph" style={{ strokeWidth: 3 }} /><Roll x={x + 88} y={y + 26} r={8} /><Roll x={x + 88} y={y + 44} r={8} /></g>,
  simplex: (x, y) => <g>{[26, 60, 94].map(d => <g key={d}><rect x={x + d - 7} y={y + 26} width={14} height={28} rx="6" className="m-body" /><rect x={x + d - 7} y={y + 26} width={14} height={28} rx="6" className="m-edge" /><path d={`M${x + d - 11} ${y + 48} V${y + 14} H${x + d + 11} V${y + 48}`} className="m-glyph" /></g>)}</g>,
  ring: (x, y, w = 150) => <g>{Array.from({ length: 8 }).map((_, i) => { const cx = x + 16 + i * ((w - 32) / 7); return <g key={i}><path d={`M${cx - 4} ${y + 44} L${cx - 2.5} ${y + 16} H${cx + 2.5} L${cx + 4} ${y + 44} Z`} className="m-body" /><path d={`M${cx - 4} ${y + 44} L${cx - 2.5} ${y + 16} H${cx + 2.5} L${cx + 4} ${y + 44} Z`} className="m-edge" /><line x1={cx} y1={y + 6} x2={cx} y2={y + 16} className="m-edge" style={{ strokeWidth: 0.8 }} /></g>; })}<rect x={x + 8} y={y + 30} width={w - 16} height={3} className="m-body" /><rect x={x + 8} y={y + 44} width={w - 16} height={5} className="m-body" /></g>,
  cone: (x, y) => <g>{[24, 58, 92].map(d => <g key={d}><path d={`M${x + d - 11} ${y + 50} L${x + d - 5} ${y + 18} H${x + d + 5} L${x + d + 11} ${y + 50} Z`} style={{ fill: 'var(--m-eq-2)' }} /><path d={`M${x + d - 11} ${y + 50} L${x + d - 5} ${y + 18} H${x + d + 5} L${x + d + 11} ${y + 50} Z`} className="m-edge" /></g>)}</g>,
};
const Camera = ({ x, y }) => <g><rect x={x} y={y} width={18} height={11} rx="2" style={{ fill: 'var(--m-text)' }} /><path d={`M${x + 18} ${y + 3} l7 -3 v11 l-7 -3 z`} style={{ fill: 'var(--m-text)' }} /><circle cx={x + 4} cy={y + 3.5} r="1.6" fill="#e5484d" /></g>;

/** One department tile: humidity against its band, temperature and plant power. */
function Dept({ a, x, y, w = 184, name, sub }) {
  const m = useMimic(); const rh = m.read(a, 'rh'); const st = m.assetState(a);
  const lo = 40, hi = 66, bx = x + 12, bw = w - 24, X = v => bx + bw * clamp((v - lo) / (hi - lo), 0, 1);
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={150} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 1.8 }} />
    <text x={x + 12} y={y + 18} style={T(11.5, 700)}>{name}</text><text x={x + 12} y={y + 32} style={T(10, 400, MUT)}>{a} · {sub}</text>
    <TVal a={a} t="rh" x={x + 12} y={y + 62} anchor="start" size={22} /><text x={x + 70} y={y + 62} style={T(11, 400, MUT)}>% RH</text>
    <TVal a={a} t="temp" x={x + w - 12} y={y + 62} size={16} unit />
    <rect x={bx} y={y + 76} width={bw} height={8} rx="4" style={{ fill: 'var(--m-eq-2)' }} />
    <rect x={X(rh.def.lo)} y={y + 76} width={X(rh.def.hi) - X(rh.def.lo)} height={8} style={{ fill: '#2f9e5b', opacity: 0.35 }} />
    <path d={`M${X(rh.v)} ${y + 72} l-5 -7 h10 z`} style={{ fill: rh.st === 'bad' ? BAD : 'var(--m-text)' }} key={m.tick} />
    <text x={X(rh.def.lo)} y={y + 97} textAnchor="middle" style={T(9, 400, MUT)}>{rh.def.lo}</text><text x={X(rh.def.hi)} y={y + 97} textAnchor="middle" style={T(9, 400, MUT)}>{rh.def.hi} %</text>
    <text x={x + 12} y={y + 118} style={T(10.5, 400, MUT)}>Fan power</text><TVal a={a} t="fan_power" x={x + w - 12} y={y + 118} unit />
    <text x={x + 12} y={y + 136} style={T(10.5, 400, MUT)}>Spray pump pressure</text><TVal a={a} t="pump_pressure" x={x + w - 12} y={y + 136} unit dec={1} />
  </g>;
}
function Compare({ x, y, w }) {
  const rows = [['End breaks per 100 spindle h', 'end_breaks', 1], ['Idle spindles, %', 'idle_spindles', 1], ['UKG, kWh/kg', 'ukg', 2], ['Production, kg/h', 'production', 0], ['Spindle speed, rpm', 'spindle_speed', 0]];
  return <g>
    <text x={x + w - 96} y={y} textAnchor="end" style={T(10, 700, MUT)}>RF-01 · 1–12</text><text x={x + w} y={y} textAnchor="end" style={T(10, 700, MUT)}>RF-02 · 13–24</text>
    {rows.map(([n, t, d], i) => <g key={t}><line x1={x} y1={y + 8 + i * 24} x2={x + w} y2={y + 8 + i * 24} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
      <text x={x} y={y + 25 + i * 24} style={T(10.8, 400)}>{n}</text><TVal a="RF-01" t={t} x={x + w - 96} y={y + 25 + i * 24} dec={d} /><TVal a="RF-02" t={t} x={x + w} y={y + 25 + i * 24} dec={d} /></g>)}
  </g>;
}

function CottonSpinning({ c }) {
  const xs = [28, 176, 324, 472, 620];
  const st = [['BR-01', 'Blow room', G.blow], ['CD-01', 'Carding', G.card], ['DF-01', 'Draw frames', G.draw], ['CB-01', 'Combers', G.comb], ['SX-01', 'Simplex', G.simplex]];
  const vals = [[['BR-01', 'waste', 'Blow room waste'], ['BRV-01', 'contaminants', 'Contaminants ejected']], [['CD-01', 'sliver_cv', 'Card sliver CV'], ['CD-01', 'neps', 'Neps in sliver']], [['DF-01', 'sliver_u', 'Sliver U%'], ['DF-01', 'autoleveller', 'Autoleveller in use']],
    [['CB-01', 'noil', 'Comber noil'], ['CB-01', 'lap_breaks', 'Lap breaks']], [['SX-01', 'roving_breaks', 'Roving breaks /100 sp.h'], ['SX-01', 'efficiency', 'Frame efficiency']]];
  return <Mimic c={c} w={1280} h={700} note="department tiles show humidity against the standard band">
    <Title x={16} y={30}>Cotton spinning · blow room to cone · Ne 40 combed</Title>
    <Zone x={12} y={44} w={752} h={280} label="Preparation · blow room to simplex" />
    <Zone x={776} y={44} w={492} h={280} label="Ring spinning and winding" />
    <Pipe pts={[[14, 132], [28, 132]]} kind="material" />
    {st.map(([a, name, glyph], i) => <g key={a}>
      {i > 0 && <Pipe pts={[[xs[i] - 28, 132], [xs[i], 132]]} kind="material" arrow />}
      <Equip a={a} x={xs[i]} y={100} w={120} h={64} label={name}><Stage x={xs[i]} y={100}>{glyph(xs[i], 100)}</Stage></Equip>
      {vals[i].map(([va, vt, vl], k) => <Val key={vt} a={va} t={vt} x={xs[i]} y={196 + k * 40} w={120} label={vl} />)}
    </g>)}
    <g onClick={() => null}><Camera x={34} y={72} /><Lbl x={64} y={81} size={9.5} muted>BRV-01 camera</Lbl></g>
    <Lbl x={28} y={292} size={10} muted>Lap → card sliver → drawn sliver → combed sliver → roving</Lbl>
    <Pipe pts={[[740, 132], [784, 132], [784, 112], [800, 112]]} kind="material" arrow /><Pipe pts={[[784, 132], [784, 224], [800, 224]]} kind="material" arrow />
    <Equip a="RF-01" x={800} y={84} w={150} h={56} label="Ring frames 1–12"><Stage x={800} y={84} w={150} h={56}>{G.ring(800, 84)}</Stage></Equip>
    <Equip a="RF-02" x={800} y={196} w={150} h={56} label="Ring frames 13–24"><Stage x={800} y={196} w={150} h={56}>{G.ring(800, 196)}</Stage></Equip>
    <Pipe pts={[[950, 112], [976, 112], [976, 168], [1000, 168]]} kind="material" arrow /><Pipe pts={[[950, 224], [976, 224], [976, 168]]} kind="material" />
    <Equip a="AW-01" x={1000} y={136} w={116} h={64} label="Cone winders 1–6"><Stage x={1000} y={136} w={116}>{G.cone(1000, 136)}</Stage></Equip>
    <Val a="AW-01" t="clearer_cuts" x={996} y={226} w={124} label="Clearer cuts /100 km" />
    <Val a="AW-01" t="efficiency" x={996} y={266} w={124} label="Winding efficiency" />
    <Val a="RF-01" t="end_breaks" x={1134} y={72} w={122} label="RF-01 end breaks" />
    <Val a="RF-01" t="ukg" x={1134} y={112} w={122} label="RF-01 UKG" dec={2} />
    <Val a="RF-02" t="end_breaks" x={1134} y={184} w={122} label="RF-02 end breaks" />
    <Val a="RF-02" t="ukg" x={1134} y={224} w={122} label="RF-02 UKG" dec={2} />
    <Lbl x={1134} y={282} size={9.5} muted>End breaks per 100</Lbl><Lbl x={1134} y={294} size={9.5} muted>spindle hours · limit 6</Lbl>

    <Panel x={12} y={336} w={600} h={352} title="Humidity and temperature by department" sub="green band = plant standard" />
    <Dept a="HP-02" x={24} y={366} name="Blow room and carding" sub="preparation" />
    <Dept a="HP-03" x={216} y={366} name="Draw frame to simplex" sub="combing shed" />
    <Dept a="HP-01" x={408} y={366} name="Ring frame shed" sub="frames 1–24" />
    <text x={24} y={540} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Ring frame shed humidity, last 24 h</text>
    <MiniTrend a="HP-01" t="rh" x={24} y={548} w={368} h={58} />
    <text x={24} y={624} style={T(10.5, 400, MUT)}>Below 48 % humidity, end breaks and fly rise sharply (STD-COT-07).</text>
    <text x={24} y={640} style={T(10.5, 400, MUT)}>The standard for the ring frame shed is 52 to 55 % at not more than 34 °C.</text>
    <LiveTile a="RF-02" t="ukg" x={408} y={536} w={184} h={64} label="UKG, ring frames 13–24" sub="limit 3.70 kWh/kg" dec={2} />
    <LiveTile a="RF-01" t="ukg" x={408} y={610} w={184} h={64} label="UKG, ring frames 1–12" sub="limit 3.70 kWh/kg" dec={2} />

    <Panel x={624} y={336} w={300} h={352} title="Ring frames · group against group" />
    <Compare x={636} y={376} w={276} />
    <text x={636} y={528} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>RF-02 end breaks, last 24 h</text>
    <MiniTrend a="RF-02" t="end_breaks" x={636} y={536} w={276} h={64} />
    <text x={636} y={622} style={T(10.5, 400, MUT)}>Same mixing and count on both groups.</text>
    <text x={636} y={638} style={T(10.5, 400, MUT)}>Travellers: RF-01 changed 4 days ago,</text>
    <text x={636} y={654} style={T(10.5, 400, MUT)}>RF-02 changed 13 days ago (standard 10).</text>
    <EventCard c={c} a="RF-02" x={936} y={336} w={332} h={352} n={46} />
  </Mimic>;
}

/* ======================= 3. utilities ======================= */
function Tower({ x, y, w = 80, h = 62 }) {
  return <g className="m-shape on"><path d={`M${x + 10} ${y} H${x + w - 10} L${x + w} ${y + h} H${x} Z`} fill="url(#m-metal)" /><path d={`M${x + 10} ${y} H${x + w - 10} L${x + w} ${y + h} H${x} Z`} className="m-edge" />
    {[0.35, 0.55, 0.75].map(f => <line key={f} x1={x + 6} y1={y + h * f} x2={x + w - 6} y2={y + h * f} className="m-edge" style={{ opacity: 0.4, strokeDasharray: '3 3' }} />)}
    <Fan x={x + w / 2} y={y - 6} r={10} speed={1.2} /></g>;
}
function Feeders({ c, x0, y, pitch }) {
  const m = useMimic(); const load = m.read('TR-01', 'load').v || 0; const areas = c.demo.energy.areas; const max = Math.max(...areas.map(a => a[1]));
  return <g key={m.tick}>{areas.map(([name, share], i) => { const x = x0 + i * pitch; const kw = (load * share) / 100; const lines = wrap(name, 15);
    return <g key={name}><Load x={x} y={y} len={22} />
      <text x={x} y={y + 46} textAnchor="middle" style={{ ...T(13, 700), ...NUM }}>{nf(kw / 1000, 2)} <tspan style={T(9.5, 400, MUT)}>MW</tspan></text>
      <HBar x={x - 38} y={y + 54} w={76} h={6} f={share / max} />
      <text x={x} y={y + 74} textAnchor="middle" style={T(10, 600, MUT)}>{share} %</text>
      {lines.map((l, k) => <text key={k} x={x} y={y + 90 + k * 12.5} textAnchor="middle" style={T(10, 400)}>{l}</text>)}</g>; })}</g>;
}
function UtilTiles({ c }) {
  const m = useMimic();
  const k = c.demo.kpis.find(x => x.id === 'sec');
  const c1 = m.read('CMP-01', 'specific_energy'), c2 = m.read('CMP-02', 'specific_energy'), f1 = m.read('CMP-01', 'flow').v || 1, f2 = m.read('CMP-02', 'flow').v || 1;
  const stn = (c1.v * f1 + c2.v * f2) / (f1 + f2);
  const af = m.read('ATY-01', 'air_flow'); const leak = Math.max(0, af.v - af.def.base) + 58;
  return <g key={m.tick}>
    <Tile x={800} y={486} w={148} label="Plant specific power" value={nf(k.cur, 0)} unit="kWh/t" sub={`target ${k.target} · was ${k.base}`} />
    <Tile x={956} y={486} w={148} label="Air station, both machines" value={nf(stn, 3)} unit="kWh/Nm³" sub="limit 0.125 per machine" st={c1.st === 'bad' ? 'warn' : 'good'} onClick={() => m.select('CMP-01')} />
    <Tile x={1112} y={486} w={148} label="Leak load, ATY hall" value={nf(leak, 0)} unit="Nm³/h" sub="58 on Sunday with no production" st={af.st} onClick={() => m.select('ATY-01')} />
  </g>;
}

function Utilities({ c }) {
  return <Mimic c={c} w={1280} h={720} note="feeder split by area is the metered share of the incomer load">
    <Title x={16} y={30}>Utilities · compressed air, chilled water, humidification and power</Title>
    <Zone x={12} y={44} w={620} h={316} label="Compressed air · 7 bar plant air" />
    <Zone x={644} y={44} w={624} h={316} label="Chilled water and humidification" />
    <Zone x={12} y={372} w={760} h={336} label="Power · 66 kV incomer and feeders by area" />
    <Zone x={784} y={372} w={484} h={336} label="Water · zero liquid discharge, and specific energy" />

    {/* ---- air ---- */}
    {[['CMP-01', 80], ['CMP-02', 204]].map(([a, y]) => <g key={a}>
      <Equip a={a} x={36} y={y} w={110} h={50} noId><Box x={36} y={y} w={110} h={50} title={a} /><circle cx={56} cy={y + 14} r="7" className="m-edge" /></Equip>
      <Pipe pts={[[146, y + 25], [290, y + 25]]} kind="air" />
      <Val a={a} t="specific_energy" x={36} y={y + 60} w={110} label="Specific energy" dec={3} />
      <Val a={a} t="power" x={152} y={y + 60} w={100} label="Motor power" />
    </g>)}
    <Lbl x={160} y={98} size={10} muted>Centrifugal, 14,500 Nm³/h each</Lbl>
    <Pipe pts={[[290, 105], [290, 229]]} kind="air" /><Pipe pts={[[290, 167], [330, 167]]} kind="air" arrow />
    <Equip a="DRY-01" x={330} y={150} w={90} h={34} label="DRY-01 · dryers" noId><HX x={330} y={150} /></Equip>
    <Pipe pts={[[420, 167], [452, 167]]} kind="air" />
    <Tank x={452} y={112} w={50} h={110} /><Lbl x={477} y={104} size={10} muted anchor="middle">Receiver</Lbl>
    <Pipe pts={[[502, 167], [540, 167]]} kind="air" /><Pipe pts={[[540, 96], [540, 250]]} kind="air" />
    {[[96, 'POY and FDY lines'], [167, 'DTY hall 1'], [250, 'ATY hall (booster)']].map(([y, l]) => <g key={y}><Pipe pts={[[540, y], [566, y]]} kind="air" arrow /><Lbl x={572} y={y - 8} size={9.5} muted>{l.split(' (')[0]}</Lbl>{l.includes('(') && <Lbl x={572} y={y + 14} size={9.5} muted>with booster</Lbl>}</g>)}
    <Val a="DRY-01" t="dew_point" x={300} y={216} w={124} label="Pressure dew point" />
    <Val a="DRY-01" t="dp" x={300} y={256} w={124} label="Dryer pressure drop" dec={2} />
    <Val a="DRY-01" t="header_pressure" x={300} y={296} w={124} label="Header pressure" />
    <Val a="ATY-01" t="air_flow" x={500} y={290} w={124} label="ATY-01 air flow" />
    <Val a="ATY-01" t="air_pressure" x={500} y={196} w={0.1} label="" />

    {/* ---- chilled water ---- */}
    <Equip a="CHL-01" x={668} y={72} w={262} h={84} label="CHL-01 · chillers 3 × 1,200 TR and cooling towers" noId>
      <Tower x={668} y={92} /><Box x={800} y={96} w={130} h={56} title="Chillers" />
      <Pipe pts={[[748, 112], [800, 112]]} kind="cw" w={4} /><Pipe pts={[[800, 138], [750, 138]]} kind="cw" w={4} />
    </Equip>
    <Pipe pts={[[930, 110], [980, 110]]} kind="chw" /><Pipe pts={[[980, 110], [980, 262]]} kind="chw" />
    {[110, 186, 262].map(y => <Pipe key={y} pts={[[980, y], [1006, y]]} kind="chw" arrow />)}
    <Val a="CHL-01" t="kw_tr" x={668} y={196} w={124} label="Plant specific power" dec={2} />
    <Val a="CHL-01" t="chw_supply" x={800} y={196} w={124} label="Chilled water supply" />
    <Val a="CHL-01" t="load" x={668} y={236} w={124} label="Cooling load" />
    <Val a="CHL-01" t="ct_approach" x={800} y={236} w={124} label="Tower approach" />
    <Val a="CHL-01" t="power" x={668} y={276} w={124} label="Chiller plant power" />
    <Lbl x={1012} y={84} size={10.5} bold>Quench air · POY line 1</Lbl>
    <Val a="QA-201" t="air_temp" x={1012} y={92} w={118} label="Air temperature" /><Val a="QA-201" t="velocity" x={1138} y={92} w={118} label="Air velocity" dec={2} />
    <Lbl x={1012} y={160} size={10.5} bold>Humidification · ring frame shed</Lbl>
    <Val a="HP-01" t="rh" x={1012} y={168} w={118} label="Humidity" /><Val a="HP-01" t="temp" x={1138} y={168} w={118} label="Temperature" />
    <Lbl x={1012} y={236} size={10.5} bold>Humidification · preparation</Lbl>
    <Val a="HP-02" t="rh" x={1012} y={244} w={118} label="Blow room, carding" /><Val a="HP-03" t="rh" x={1138} y={244} w={118} label="Draw frame to simplex" />
    <Val a="HP-01" t="fan_power" x={1012} y={296} w={118} label="Ring shed fans" /><Val a="HP-01" t="pump_pressure" x={1138} y={296} w={118} label="Spray pump" dec={1} />

    {/* ---- power ---- */}
    <Bus x1={40} x2={300} y={416} label="66 kV grid supply" kind="hv" a="TR-01" />
    <Pipe pts={[[170, 416], [170, 430]]} kind="hv" /><Pipe pts={[[170, 466], [170, 492]]} kind="power" />
    <Equip a="TR-01" x={150} y={430} w={40} h={36} noId><Transformer x={170} y={440} r={11} /></Equip>
    <Lbl x={200} y={446} size={11} bold>TR-01 · main incomer</Lbl><Lbl x={200} y={460} size={10} muted>contract demand 30,000 kVA</Lbl>
    <Val a="TR-01" t="load" x={372} y={398} w={130} label="Active power" big />
    <Val a="TR-01" t="pf" x={510} y={398} w={78} label="Power factor" dec={3} />
    <Val a="TR-01" t="md" x={596} y={398} w={96} label="Max demand" />
    <Val a="TR-01" t="thd" x={700} y={398} w={62} label="THD" />
    <Bus x1={40} x2={748} y={492} label="" kind="lv" a="TR-01" />
    <Feeders c={c} x0={80} y={492} pitch={102} />
    <Lbl x={40} y={690} size={10} muted>Each 1 % of plant power is worth about ₹14 lakh a year at ₹7.2 per kWh.</Lbl>

    {/* ---- water and specific energy ---- */}
    <Equip a="ZLD-01" x={800} y={404} w={270} h={40} label="ZLD-01 · ETP, RO and evaporator" noId>
      {[['ETP', 800], ['RO', 900], ['MEE', 1000]].map(([t, x]) => <Box key={t} x={x} y={404} w={70} h={40} title={t} />)}
      <Pipe pts={[[870, 424], [900, 424]]} kind="water" w={4} arrow /><Pipe pts={[[970, 424], [1000, 424]]} kind="water" w={4} arrow />
    </Equip>
    <Val a="ZLD-01" t="ro_recovery" x={1084} y={396} w={84} label="RO recovery" />
    <Val a="ZLD-01" t="mee_feed" x={1174} y={396} w={86} label="MEE feed" />
    <Val a="ZLD-01" t="permeate_tds" x={1084} y={436} w={84} label="Permeate TDS" />
    <Val a="ZLD-01" t="power" x={1174} y={436} w={86} label="Power" />
    <UtilTiles c={c} />
    <EventCard c={c} a="CMP-01" x={796} y={558} w={464} h={142} n={70} />
  </Mimic>;
}

export default { 'poly-spinning': PolySpinning, 'dty-hall': DtyHall, 'cotton-spinning': CottonSpinning, 'package-vision': PackageVision, 'vision-wall': VisionWall, utilities: Utilities };
