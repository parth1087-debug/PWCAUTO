/* Conductors and cables: process views.
   rod-mill             aluminium continuous casting and rolling line with gearbox health by stand and rod quality
   conductor-stranding  rod breakdown, ageing and the conductor stranders with bobbin tension and resistance give-away
   The extrusion and CCV screens live in cables-extrusion.jsx, the two vision screens in cables-vision.jsx.
   ISA-101 style: grey equipment, colour only for state. Shapes are local SVG components that use the kit's CSS classes. */
import React from 'react';
import { Mimic, Equip, Val, Pipe, Lbl, Title, Zone, MiniTrend, Flame, useMimic, stateOf } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, Panel, LiveTile, TVal, EventCard, R, nf, clamp, Camera, Roll, DrumSide } from './cables-ui.jsx';
import { CableExtrusion, CcvLine } from './cables-extrusion.jsx';
import { SurfaceVision, VisionWall } from './cables-vision.jsx';

/* ======================= local equipment shapes ======================= */
/** Gas-fired melting furnace: shell with arched roof, charging door, burner and stack. */
function MeltFurnace({ x, y, w = 140, h = 90 }) {
  const d = `M${x} ${y + h} V${y + 22} Q${x + w / 2} ${y - 6} ${x + w} ${y + 22} V${y + h} Z`;
  return <g className="m-shape on">
    <rect x={x + w - 34} y={y - 34} width={16} height={48} className="m-body" /><rect x={x + w - 34} y={y - 34} width={16} height={48} className="m-edge" />
    <path d={d} fill="url(#m-metal)" /><path d={d} className="m-edge" />
    <rect x={x + 10} y={y + h - 26} width={w - 20} height={18} rx="3" fill="url(#m-hot)" opacity="0.8" />
    <rect x={x + 16} y={y + 30} width={34} height={26} rx="2" className="m-body" /><rect x={x + 16} y={y + 30} width={34} height={26} rx="2" className="m-edge" />
    <Flame x={x + w - 44} y={y + h - 30} s={13} />
    <rect x={x - 6} y={y + h} width={w + 12} height={6} className="m-body" />
  </g>;
}
/** Tilting holding furnace with a spout to the launder. */
function HoldFurnace({ x, y, w = 110, h = 70 }) {
  const d = `M${x + 8} ${y + h} Q${x - 4} ${y + h / 2} ${x + 8} ${y + 10} Q${x + w / 2} ${y - 8} ${x + w - 8} ${y + 10} Q${x + w + 4} ${y + h / 2} ${x + w - 8} ${y + h} Z`;
  return <g className="m-shape on"><path d={d} fill="url(#m-metal)" /><path d={d} className="m-edge" />
    <rect x={x + 14} y={y + h - 24} width={w - 28} height={15} rx="3" fill="url(#m-hot)" opacity="0.8" />
    <path d={`M${x + w - 6} ${y + h - 20} l14 4 v6 l-14 -2 z`} className="m-body" /><path d={`M${x + w - 6} ${y + h - 20} l14 4 v6 l-14 -2 z`} className="m-edge" />
    <path d={`M${x + 20} ${y + h} l-8 12 h${w - 24} l-8 -12`} className="m-edge" /></g>;
}
/** Casting wheel with its steel belt and tension pulleys. */
function CastWheel({ cx, cy, r = 44 }) {
  return <g className="m-shape on">
    <path d={`M${cx - r - 4} ${cy - 6} A${r + 4} ${r + 4} 0 0 0 ${cx + r + 4} ${cy - 6} L${cx + r + 14} ${cy - r - 10} M${cx - r - 4} ${cy - 6} L${cx - r - 14} ${cy - r - 10}`} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 3 }} />
    <circle cx={cx} cy={cy} r={r} fill="url(#m-metal)" /><circle cx={cx} cy={cy} r={r} className="m-edge" /><circle cx={cx} cy={cy} r={r - 8} className="m-edge" style={{ opacity: 0.5 }} />
    <g className="m-spin" style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '6s' }}>{[0, 60, 120].map(a => <line key={a} x1={cx - r + 8} y1={cy} x2={cx + r - 8} y2={cy} transform={`rotate(${a} ${cx} ${cy})`} className="m-edge" style={{ opacity: 0.6 }} />)}</g>
    <circle cx={cx} cy={cy} r="5" className="m-body" /><circle cx={cx} cy={cy} r="5" className="m-edge" />
    <Roll x={cx - r - 14} y={cy - r - 10} r={7} dur={1} /><Roll x={cx + r + 14} y={cy - r - 10} r={7} dur={1} />
  </g>;
}
/** Rolling stands in a row. hot: index of the stand to mark, col: its colour. */
function Stands({ x, y, n = 15, pitch = 22, hot, col }) {
  return <g className="m-shape on">
    <rect x={x - 6} y={y + 52} width={n * pitch + 6} height={8} className="m-body" /><rect x={x - 6} y={y + 52} width={n * pitch + 6} height={8} className="m-edge" />
    {Array.from({ length: n }).map((_, i) => { const sx = x + i * pitch; const v = i % 2; const mark = i === hot && col;
      return <g key={i}><rect x={sx} y={y + (v ? 6 : 0)} width={14} height={v ? 46 : 52} rx="2" fill="url(#m-metal)" /><rect x={sx} y={y + (v ? 6 : 0)} width={14} height={v ? 46 : 52} rx="2" className="m-edge" style={mark ? { stroke: col, strokeWidth: 2.6 } : undefined} />
        <circle cx={sx + 7} cy={y + 30} r="4.2" className="m-body" /><circle cx={sx + 7} cy={y + 30} r="4.2" className="m-edge" /></g>; })}
  </g>;
}
/** Rod coil in the coiler basket. */
function Coil({ x, y, w = 110, h = 80 }) {
  return <g className="m-shape on">
    <path d={`M${x} ${y + 8} V${y + h} H${x + w} V${y + 8}`} className="m-edge" />
    {Array.from({ length: 7 }).map((_, i) => <ellipse key={i} cx={x + w / 2} cy={y + h - 10 - i * 8.5} rx={w / 2 - 10} ry="8" style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 3.2, opacity: 0.85 }} />)}
    <g className="m-spin" style={{ transformOrigin: `${x + w / 2}px ${y + 4}px`, animationDuration: '1.6s' }}><line x1={x + w / 2} y1={y + 4} x2={x + w / 2 + 22} y2={y + 4} className="m-edge" style={{ strokeWidth: 2.4 }} /></g>
    <circle cx={x + w / 2} cy={y + 4} r="4" className="m-body" /><circle cx={x + w / 2} cy={y + 4} r="4" className="m-edge" />
  </g>;
}
/** Drawing machine: housing with a row of capstans and dies. */
function DrawMachine({ x, y, w = 150, h = 56, n = 7 }) {
  const pitch = (w - 28) / (n - 1);
  return <g className="m-shape on"><rect x={x} y={y} width={w} height={h} rx="5" fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx="5" className="m-edge" />
    {Array.from({ length: n }).map((_, i) => <Roll key={i} x={x + 14 + i * pitch} y={y + h / 2 + (i % 2 ? 7 : -7)} r={7.5} dur={1.6 - i * 0.14} />)}
    <path d={`M${x} ${y + h / 2} ${Array.from({ length: n }).map((_, i) => `L${x + 14 + i * pitch} ${y + h / 2 + (i % 2 ? 14 : -14)}`).join(' ')} L${x + w} ${y + h / 2}`} className="m-glyph" style={{ strokeWidth: 1 }} /></g>;
}
/** One strander cage with rotating bobbins. */
function Cage({ x, y, w = 130, h = 90, n = 6, on = true, dur = 3 }) {
  const cy = y + h / 2; const pitch = (w - 30) / (n - 1);
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx={h / 2.4} className="m-edge" />
    {[x + 6, x + w - 6].map(rx => <ellipse key={rx} cx={rx} cy={cy} rx="5" ry={h / 2 - 3} className="m-edge" />)}
    {Array.from({ length: n }).map((_, i) => [-1, 1].map(s => { const bx = x + 15 + i * pitch, by = cy + s * (h / 4);
      return <g key={i + '' + s}><circle cx={bx} cy={by} r="8" style={{ fill: 'var(--m-eq-2)' }} /><circle cx={bx} cy={by} r="8" className="m-edge" /><circle cx={bx} cy={by} r="2.6" className="m-body" />
        <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${bx}px ${by}px`, animationDuration: `${dur}s` }}><line x1={bx} y1={by} x2={bx} y2={by - 7} className="m-edge" style={{ opacity: 0.6 }} /></g></g>; }))}
    <line x1={x - 8} y1={cy} x2={x + w + 8} y2={cy} className="m-edge" style={{ strokeWidth: 2 }} />
    <path d={`M${x + w + 8} ${cy - 9} l12 9 l-12 9 z`} className="m-body" /><path d={`M${x + w + 8} ${cy - 9} l12 9 l-12 9 z`} className="m-edge" />
  </g>;
}
/** A value on a scale with its allowed band (green) and a marker. */
function RangeRow({ a, t, x, y, w, name, lo, hi, dec, note }) {
  const m = useMimic(); const r = m.read(a, t); const d = r.def || {};
  const bx = x, bw = w, X = v => bx + bw * clamp((v - lo) / (hi - lo), 0, 1);
  const bl = d.lo != null ? d.lo : lo, bh = d.hi != null ? d.hi : hi;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button" key={m.tick}>
    <text x={x} y={y} style={T(11, 600)}>{name}</text>
    <text x={x + w} y={y} textAnchor="end" style={{ ...T(13, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : r.v.toFixed(dec)} <tspan style={T(10, 400, MUT)}>{r.unit}</tspan></text>
    <rect x={bx} y={y + 9} width={bw} height={7} rx="3.5" style={{ fill: 'var(--m-eq-2)' }} />
    <rect x={X(bl)} y={y + 9} width={X(bh) - X(bl)} height={7} style={{ fill: GOOD, opacity: 0.35 }} />
    {r.v != null && <path d={`M${X(r.v)} ${y + 8} l-4.5 -6 h9 z`} style={{ fill: r.st === 'bad' ? BAD : 'var(--m-text)' }} />}
    <text x={x} y={y + 29} style={T(9.5, 400, MUT)}>{note}</text>
  </g>;
}

/* ======================= 1. aluminium rod mill ======================= */
function StandBars({ x, y, w, h }) {
  const m = useMimic(); const r = m.read('RM-01', 'gearbox_vibration');
  const N = 15, pitch = w / N, bw = pitch - 12, max = 9; const Y = v => y + h - h * clamp(v / max, 0, 1);
  const vals = Array.from({ length: N }, (_, i) => (i === 6 ? r.v ?? 2.3 : 1.8 + R('std' + i) * 1.1));
  return <g onClick={() => m.select('RM-01')} style={{ cursor: 'pointer' }} role="button" key={m.tick}>
    <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx="3" style={{ fill: 'var(--m-eq-2)', opacity: 0.4 }} />
    <line x1={x - 8} y1={Y(4.5)} x2={x + w + 8} y2={Y(4.5)} style={{ stroke: BAD, strokeWidth: 1, strokeDasharray: '4 3' }} />
    <text x={x + w + 6} y={Y(4.5) - 4} textAnchor="end" style={T(9, 600, BAD)}>limit 4.5 mm/s</text>
    {vals.map((v, i) => { const st = stateOf(r.def, v); const col = st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)'; const bx = x + i * pitch + 6;
      return <g key={i}><rect x={bx} y={Y(v)} width={bw} height={y + h - Y(v)} rx="2" style={{ fill: col, opacity: st === 'good' ? 0.55 : 1 }} />
        <text x={bx + bw / 2} y={Y(v) - 4} textAnchor="middle" style={{ ...T(9, st === 'good' ? 400 : 700, st === 'good' ? MUT : col === WARN ? WARN_T : col), ...NUM }}>{v.toFixed(1)}</text>
        <text x={bx + bw / 2} y={y + h + 20} textAnchor="middle" style={T(10, i === 6 ? 700 : 400, i === 6 ? 'var(--m-text)' : MUT)}>{i + 1}</text></g>; })}
  </g>;
}
function RodMillBody({ c }) {
  const m = useMimic(); const gv = m.read('RM-01', 'gearbox_vibration');
  const col = gv.st === 'bad' ? BAD : gv.st === 'warn' ? WARN : null;
  return <g>
    <Title x={16} y={30}>Aluminium rod mill · continuous casting and rolling · 9.5 mm EC grade rod</Title>
    <Zone x={12} y={44} w={1256} h={306} label="Melting → holding → casting wheel → rolling mill → quench → coiler" />

    <Pipe pts={[[14, 176], [36, 176]]} kind="material" arrow /><Lbl x={14} y={150} size={10} muted>Ingot</Lbl>
    <Equip a="MF-01" x={36} y={104} w={140} h={96} label="MF-01 · melting furnace" noId><MeltFurnace x={36} y={110} /></Equip>
    <Pipe pts={[[176, 184], [236, 184]]} kind="hot" w={5} />
    <Equip a="HF-01" x={236} y={126} w={124} h={84} label="HF-01 · holding furnace" noId><HoldFurnace x={236} y={130} /></Equip>
    <Pipe pts={[[360, 188], [398, 188], [398, 150], [428, 150]]} kind="hot" w={5} /><Lbl x={366} y={142} size={10} muted>Launder</Lbl>
    <Equip a="CW-01" x={416} y={106} w={116} h={108} label="CW-01 · casting wheel" noId><CastWheel cx={474} cy={166} /></Equip>
    <Pipe pts={[[520, 170], [594, 170]]} kind="hot" w={5} /><Lbl x={557} y={160} size={10} muted anchor="middle">Cast bar</Lbl>
    <Equip a="RM-01" x={590} y={134} w={338} h={66} label="RM-01 · rolling mill · 15 stands" noId><Stands x={596} y={138} hot={6} col={col} /></Equip>
    <line x1={594} y1={168} x2={928} y2={168} style={{ stroke: '#ef7b2a', strokeWidth: 2.4, opacity: 0.75 }} />
    {[[1, 603], [7, 735], [15, 911]].map(([n, sx]) => <text key={n} x={sx} y={128} textAnchor="middle" style={T(10, n === 7 && col ? 700 : 400, n === 7 && col ? (col === WARN ? WARN_T : col) : MUT)}>{n === 7 ? 'stand 7' : n}</text>)}
    <Pipe pts={[[928, 168], [950, 168]]} kind="material" w={3} flow={false} />
    <g className="m-shape on"><rect x={950} y={158} width={112} height={20} rx="10" className="m-body" /><rect x={950} y={158} width={112} height={20} rx="10" className="m-edge" /></g>
    {[972, 1006, 1040].map(px => <Pipe key={px} pts={[[px, 212], [px, 180]]} kind="cw" w={3} />)}
    <Lbl x={1006} y={228} size={11} anchor="middle" bold>Quench tube</Lbl>
    <Camera x={962} y={132} /><Lbl x={992} y={141} size={9.5} muted>RDV-01 camera</Lbl>
    <Pipe pts={[[1062, 168], [1100, 168], [1100, 128], [1140, 128]]} kind="material" w={3} />
    <Equip a="CL-01" x={1100} y={116} w={130} h={92} label="CL-01 · coiler" noId><Coil x={1110} y={124} /></Equip>

    <Val a="MF-01" t="bath_temp" x={36} y={250} w={140} label="Bath temperature" />
    <Val a="MF-01" t="sp_gas" x={36} y={294} w={140} label="Gas per tonne melted" />
    <Val a="HF-01" t="metal_temp" x={228} y={250} w={140} label="Metal at the launder" />
    <Val a="HF-01" t="hydrogen" x={228} y={294} w={140} label="Hydrogen in the melt" dec={2} />
    <Val a="CW-01" t="bar_temp" x={404} y={250} w={140} label="Bar at mill entry" />
    <Val a="CW-01" t="cw_flow" x={404} y={294} w={140} label="Wheel cooling water" />
    <Val a="RM-01" t="gearbox_vibration" x={590} y={250} w={128} label="Gearbox vibration" />
    <Val a="RM-01" t="gearbox_oil_temp" x={726} y={250} w={112} label="Gearbox oil" />
    <Val a="RM-01" t="load" x={846} y={250} w={84} label="Drive load" />
    <Val a="RM-01" t="emulsion_temp" x={590} y={294} w={128} label="Emulsion temperature" />
    <Val a="RM-01" t="emulsion_conc" x={726} y={294} w={112} label="Emulsion strength" />
    <Val a="CW-01" t="wheel_speed" x={846} y={294} w={84} label="Cast speed" />
    <Val a="CW-01" t="cw_temp" x={944} y={250} w={128} label="Cooling water supply" />
    <Val a="CL-01" t="rod_temp" x={944} y={294} w={128} label="Rod at the coiler" />
    <Val a="CL-01" t="throughput" x={1086} y={250} w={170} label="Rod output" big />
    <Lbl x={1086} y={316} size={10} muted>plan 6.2 t/h · 2 t coils</Lbl>

    <Panel x={12} y={362} w={560} h={346} title="Rolling mill gearboxes · vibration by stand" sub="mm/s · wireless sensor on each gearbox" />
    <StandBars x={40} y={408} w={504} h={132} />
    <text x={28} y={592} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Stand 7 gearbox, last 24 h</text>
    <MiniTrend a="RM-01" t="gearbox_vibration" x={28} y={600} w={230} h={64} />
    <text x={28} y={684} style={T(10, 400, MUT)}>The other stands run at 1.8 to 2.9 mm/s at the same speed.</text>
    <LiveTile a="RM-01" t="gearbox_oil_temp" x={272} y={600} w={142} h={64} label="Gearbox oil, stand 7" sub="limit 75 °C" dec={1} />
    <LiveTile a="RM-01" t="load" x={422} y={600} w={138} h={64} label="Main drive load" sub="limit 92 %" dec={0} />

    <Panel x={584} y={362} w={356} h={346} title="Rod quality · last coil" sub="lab and camera" />
    <RangeRow a="CL-01" t="rod_dia" x={600} y={402} w={324} name="Rod diameter" lo={9.2} hi={9.8} dec={2} note="laser gauge · 9.5 ± 0.2 mm" />
    <RangeRow a="CL-01" t="uts" x={600} y={458} w={324} name="Tensile strength" lo={95} hi={130} dec={0} note="103 to 122 MPa for this temper" />
    <RangeRow a="CL-01" t="conductivity" x={600} y={514} w={324} name="Conductivity" lo={60.8} hi={62.2} dec={2} note="61.2 % IACS minimum" />
    <RangeRow a="HF-01" t="iron" x={600} y={570} w={324} name="Iron in the melt" lo={0.05} hi={0.25} dec={2} note="more iron gives lower conductivity" />
    <line x1={600} y1={612} x2={924} y2={612} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <text x={600} y={634} style={T(10.8, 400)}>Rod surface defects per coil (RDV-01 camera)</text><TVal a="RDV-01" t="defects" x={924} y={634} dec={1} />
    <text x={600} y={656} style={T(10.8, 400)}>Steel belt life used</text><TVal a="CW-01" t="belt_life" x={924} y={656} dec={0} unit />
    <text x={600} y={678} style={T(10.8, 400)}>Melting rate</text><TVal a="MF-01" t="melt_rate" x={924} y={678} dec={1} unit />
    <text x={600} y={698} style={T(9.5, 400, MUT)}>Lab values come from the LIMS for each coil.</text>

    <EventCard c={c} a="RM-01" x={952} y={362} w={316} h={346} n={44} />
  </g>;
}
function RodMill({ c }) {
  return <Mimic c={c} w={1280} h={720} note="the stand bars show the gearbox vibration of each rolling stand against the 4.5 mm/s limit"><RodMillBody c={c} /></Mimic>;
}

/* ======================= 2. wire drawing and conductor stranding ======================= */
const STRANDERS = [['ST-01', 'ACSR Moose 54/7 · 3.53 mm'], ['ST-02', 'AAAC 37/3.15 mm'], ['ST-03', 'HTLS 61 wires']];
function StranderTable({ x, y, w }) {
  const rows = [['Line speed, m/min', 'line_speed', 1], ['Lay ratio, outer layer', 'lay_ratio', 1], ['Bobbin tension deviation, %', 'tension_dev', 1], ['Missing wire stops, this shift', 'missing_wire', 0], ['Cage bearing temperature, °C', 'bearing_temp', 0], ['Cage vibration, mm/s', 'cage_vibration', 1], ['Output, t/h', 'output', 2]];
  const cx = [x + w - 212, x + w - 106, x + w];
  return <g>
    {STRANDERS.map(([a, p], i) => <g key={a}><text x={cx[i]} y={y} textAnchor="end" style={T(11, 700)}>{a}</text><text x={cx[i]} y={y + 13} textAnchor="end" style={T(8.8, 400, MUT)}>{p}</text></g>)}
    {rows.map(([n, t, d], i) => <g key={t}><line x1={x} y1={y + 22 + i * 27} x2={x + w} y2={y + 22 + i * 27} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
      <text x={x} y={y + 40 + i * 27} style={T(10.8, 400)}>{n}</text>{STRANDERS.map(([a], k) => <TVal key={a} a={a} t={t} x={cx[k]} y={y + 40 + i * 27} dec={d} />)}</g>)}
  </g>;
}
function BobbinBars({ x, y, w, h }) {
  const m = useMimic(); const r = m.read('ST-01', 'tension_dev'); const N = 54, pitch = w / N, max = 20; const worst = Math.floor(R('wb') * N);
  const Y = v => y + h - h * clamp(v / max, 0, 1);
  return <g onClick={() => m.select('ST-01')} style={{ cursor: 'pointer' }} role="button" key={m.tick}>
    <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="3" style={{ fill: 'var(--m-eq-2)', opacity: 0.4 }} />
    <line x1={x - 6} y1={Y(15)} x2={x + w + 6} y2={Y(15)} style={{ stroke: BAD, strokeWidth: 1, strokeDasharray: '4 3' }} /><text x={x + w + 4} y={Y(15) - 4} textAnchor="end" style={T(9, 600, BAD)}>limit 15 %</text>
    {Array.from({ length: N }).map((_, i) => { const v = i === worst ? r.v ?? 6 : (r.v ?? 6) * (0.25 + 0.6 * R('bt' + i)); const st = stateOf(r.def, v);
      return <rect key={i} x={x + i * pitch + 0.8} y={Y(v)} width={pitch - 1.6} height={y + h - Y(v)} style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)', opacity: st === 'good' ? 0.55 : 1 }} />; })}
    {[[0, 'cage 1 · 12'], [12, 'cage 2 · 18'], [30, 'cage 3 · 24 bobbins']].map(([i, l]) => <g key={i}><line x1={x + i * pitch} y1={y + h + 4} x2={x + i * pitch} y2={y + h + 12} style={{ stroke: 'var(--m-edge)', strokeWidth: 1 }} /><text x={x + i * pitch + 4} y={y + h + 16} style={T(9.5, 400, MUT)}>{l}</text></g>)}
  </g>;
}
function ResistancePanel({ c, x, y, w }) {
  const m = useMimic(); const r = m.read('CTL-01', 'res_margin'); const k = c.demo.kpis.find(q => q.id === 'resg');
  const tDay = 142, price = 2.4; const now = r.v ?? 2.1; const extra = Math.max(0, now - k.target) / 100 * tDay;
  const bx = x, bw = w, lo = 0, hi = 3.5, X = v => bx + bw * clamp((v - lo) / (hi - lo), 0, 1);
  return <g key={m.tick} onClick={() => m.select('CTL-01')} style={{ cursor: 'pointer' }} role="button">
    <text x={x} y={y} style={T(10.5, 400, MUT)}>DC resistance below the standard maximum, last 20 drums</text>
    <text x={x} y={y + 40} style={{ ...T(32, 800, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(now, 2)}<tspan style={T(13, 400, MUT)}> % · target {nf(k.target, 1)} %</tspan></text>
    <rect x={bx} y={y + 58} width={bw} height={10} rx="5" style={{ fill: 'var(--m-eq-2)' }} />
    <rect x={X(0.5)} y={y + 58} width={X(k.target) - X(0.5)} height={10} style={{ fill: GOOD, opacity: 0.4 }} />
    <rect x={X(k.target)} y={y + 58} width={Math.max(0, X(now) - X(k.target))} height={10} style={{ fill: WARN, opacity: 0.85 }} />
    <path d={`M${X(now)} ${y + 56} l-5 -7 h10 z`} style={{ fill: 'var(--m-text)' }} />
    {[[0, 'standard maximum'], [k.target, 'target'], [3, 'limit 3 %']].map(([v, l]) => <g key={l}><line x1={X(v)} y1={y + 56} x2={X(v)} y2={y + 74} style={{ stroke: 'var(--m-edge)', strokeWidth: 1 }} /><text x={X(v)} y={y + 86} textAnchor={v === 0 ? 'start' : 'middle'} style={T(9, 400, MUT)}>{l}</text></g>)}
    <text x={x} y={y + 114} style={T(10.8, 400)}>Aluminium above the target</text><text x={x + w} y={y + 114} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{nf(extra, 2)} t/day</text>
    <text x={x} y={y + 136} style={T(10.8, 400)}>Value at ₹2.4 lakh a tonne</text><text x={x + w} y={y + 136} textAnchor="end" style={{ ...T(12, 700, WARN_T), ...NUM }}>₹{nf(extra * price, 1)} lakh a day</text>
    <line x1={x} y1={y + 150} x2={x + w} y2={y + 150} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <text x={x} y={y + 172} style={T(10.8, 400)}>Breaking load against the minimum</text><TVal a="CTL-01" t="breaking_load" x={x + w} y={y + 172} dec={1} unit />
    <text x={x} y={y + 194} style={T(10.8, 400)}>Wire conductivity</text><TVal a="CTL-01" t="conductivity" x={x + w} y={y + 194} dec={2} unit />
    <text x={x} y={y + 216} style={T(10.8, 400)}>Rod conductivity, last coil</text><TVal a="CL-01" t="conductivity" x={x + w} y={y + 216} dec={2} unit />
    <text x={x} y={y + 244} style={T(10, 400, MUT)}>Each 1 % of resistance below the maximum is about</text>
    <text x={x} y={y + 258} style={T(10, 400, MUT)}>1 % more aluminium in the conductor. A steady wire</text>
    <text x={x} y={y + 272} style={T(10, 400, MUT)}>diameter lets the plant run closer to the target.</text>
  </g>;
}

function ConductorStranding({ c }) {
  return <Mimic c={c} w={1280} h={740} note="bobbin bars show the tension deviation of each bobbin on strander 1">
    <Title x={16} y={30}>Wire drawing and conductor stranding · ACSR, AAAC and HTLS</Title>
    <Zone x={12} y={44} w={400} h={320} label="Aluminium wire drawing and ageing" />
    <Zone x={424} y={44} w={844} h={320} label="Strander 1 · ACSR Moose · steel core + 12 + 18 + 24 aluminium wires" />

    {[['RBD-01', 76], ['RBD-02', 174]].map(([a, y]) => <g key={a}>
      <Pipe pts={[[14, y + 28], [32, y + 28]]} kind="material" arrow />
      <Equip a={a} x={32} y={y} w={150} h={56} label={`${a} · rod breakdown`} noId><DrawMachine x={32} y={y} /></Equip>
      <Val a={a} t="breaks" x={196} y={y + 2} w={98} label="Breaks per tonne" dec={2} />
      <Val a={a} t="wire_dia" x={302} y={y + 2} w={98} label="Wire diameter" dec={3} />
      <Val a={a} t="speed" x={196} y={y + 42} w={98} label="Speed" />
      <Val a={a} t="output" x={302} y={y + 42} w={98} label="Output" dec={2} />
    </g>)}
    <Equip a="AF-01" x={32} y={282} w={150} h={44} label="AF-01 · ageing furnace (AAAC)" noId>
      <g className="m-shape on"><rect x={32} y={282} width={150} height={44} rx="5" fill="url(#m-metal)" /><rect x={32} y={282} width={150} height={44} rx="5" className="m-edge" />
        {[58, 92, 126, 160].map(bx => <g key={bx}><rect x={bx - 11} y={294} width={22} height={24} rx="3" style={{ fill: 'var(--m-eq-2)' }} /><rect x={bx - 11} y={294} width={22} height={24} rx="3" className="m-edge" /></g>)}</g></Equip>
    <Val a="AF-01" t="temp" x={196} y={284} w={98} label="Furnace" />
    <Val a="AF-01" t="spread" x={302} y={284} w={98} label="Spread in the load" dec={1} />

    <g className="m-shape on"><circle cx={464} cy={160} r={22} fill="url(#m-metal)" /><circle cx={464} cy={160} r={22} className="m-edge" /><circle cx={464} cy={160} r={8} className="m-body" /><circle cx={464} cy={160} r={8} className="m-edge" /></g>
    <Lbl x={464} y={202} size={10.5} anchor="middle" bold>Steel core</Lbl><Lbl x={464} y={215} size={9.5} anchor="middle" muted>7 wires, greased</Lbl>
    <line x1={486} y1={160} x2={1010} y2={160} style={{ stroke: 'var(--m-edge)', strokeWidth: 2.4 }} />
    <Equip a="ST-01" x={506} y={112} w={452} h={96} label="ST-01 · rigid strander · 54 bobbins in 3 cages" noId>
      <Cage x={510} y={115} n={4} dur={2.4} /><Cage x={664} y={115} n={5} dur={3} /><Cage x={818} y={115} n={6} dur={3.6} />
    </Equip>
    <Camera x={944} y={92} /><Lbl x={974} y={101} size={9.5} muted>STV-01 camera</Lbl>
    <g className="m-shape on"><Roll x={1034} y={148} r={20} dur={4} /><Roll x={1034} y={182} r={12} dur={2.6} /></g>
    <Lbl x={1034} y={216} size={10.5} anchor="middle" bold>Capstan</Lbl>
    <path d="M1054 152 Q1100 130 1150 150" style={{ stroke: 'var(--m-edge)', strokeWidth: 2.4, fill: 'none' }} />
    <Equip a="DW-01" x={1140} y={112} w={108} h={96} label="DW-01 · drum take-up" noId><DrumSide cx={1194} cy={156} r={40} fill={0.7} /></Equip>

    {[['line_speed', 'Line speed'], ['lay_ratio', 'Lay ratio, outer layer'], ['tension_dev', 'Tension deviation, worst'], ['missing_wire', 'Missing wire stops'], ['bearing_temp', 'Cage bearing, worst'], ['cage_vibration', 'Cage vibration']].map(([t, l], i) => <Val key={t} a="ST-01" t={t} x={440 + i * 136} y={248} w={128} label={l} />)}
    <Val a="DW-01" t="length_dev" x={440} y={300} w={128} label="Drum length above order" dec={2} />
    <Val a="DW-01" t="traverse_faults" x={576} y={300} w={128} label="Traverse faults, shift" />
    <Val a="DW-01" t="tension" x={712} y={300} w={128} label="Winding tension" dec={1} />
    <Val a="STV-01" t="missing_wire" x={848} y={300} w={128} label="Wire events, camera" />
    <Val a="RDV-01" t="grease" x={984} y={300} w={128} label="Grease on steel core" />
    <Val a="ST-01" t="output" x={1120} y={300} w={128} label="Output" dec={2} />

    <Panel x={12} y={376} w={520} h={352} title="Stranders · machine against machine" />
    <StranderTable x={28} y={414} w={488} />
    <text x={28} y={658} style={T(10, 400, MUT)}>Lay ratio of the outer layer: 10 to 14 (TS-CON-02). A missing wire stop comes from the</text>
    <text x={28} y={672} style={T(10, 400, MUT)}>bobbin sensor or from the camera at the closing die, whichever sees it first.</text>
    <rect x={28} y={684} width={488} height={36} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
    <text x={40} y={707} style={T(10.8, 400)}>Drums wound today</text><TVal a="DW-01" t="drums" x={196} y={707} dec={0} />
    <text x={220} y={707} style={T(10.8, 400)}>Crossed turns seen by the camera</text><TVal a="DWV-01" t="crossed_turns" x={504} y={707} dec={0} />

    <Panel x={544} y={376} w={388} h={352} title="Bobbin tension · strander 1" sub="deviation from the set tension, %" />
    <BobbinBars x={564} y={414} w={348} h={110} />
    <text x={560} y={572} style={T(10, 400, MUT)}>Uneven bobbin tension gives loose wires and bird-caging.</text>
    <LiveTile a="ST-01" t="tension_dev" x={560} y={586} w={174} h={62} label="Worst bobbin now" sub="limit 15 %" dec={1} />
    <LiveTile a="STV-01" t="birdcage" x={742} y={586} w={174} h={62} label="Bird-caging and lay gaps" sub="events today, by camera" dec={0} />
    <LiveTile a="ST-01" t="bearing_temp" x={560} y={656} w={174} h={62} label="Cage bearing, worst" sub="limit 75 °C" dec={0} />
    <LiveTile a="ST-01" t="cage_vibration" x={742} y={656} w={174} h={62} label="Cage support vibration" sub="limit 5.5 mm/s" dec={1} />

    <Panel x={944} y={376} w={324} h={352} title="Conductor resistance give-away" sub="CTL-01" />
    <ResistancePanel c={c} x={960} y={416} w={292} />
  </Mimic>;
}

export default { 'rod-mill': RodMill, 'conductor-stranding': ConductorStranding, 'cable-extrusion': CableExtrusion, 'ccv-line': CcvLine, 'surface-vision': SurfaceVision, 'vision-wall': VisionWall };
