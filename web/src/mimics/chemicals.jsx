/* Specialty chemicals (CDA-26 batch train): reactor section process view, golden batch and batch comparison.
   ISA-101 style: grey equipment, colour only for state. Shapes are local SVG components that use the kit's CSS classes. */
import React from 'react';
import { Mimic, Equip, Val, Pipe, Valve, Tank, Pump, Box, Lbl, Title, Zone, useLive, useMimic } from './kit.jsx';
import { PHASES } from '../shared/analytics/chemicals.js';
import GoldenBatch from './chemicals-golden.jsx';
import BatchCompare from './chemicals-compare.jsx';

const JK = { fill: 'var(--m-eq-3)' };

/* ======================= local equipment shapes ======================= */

/** Jacketed stirred reactor: dished heads, jacket on shell and bottom head, lugs, top drive, baffle, impeller, nozzles.
    gl = glass-lined (dashed inner lining). */
function Reactor({ x, y, w = 96, h = 135, on, gl, level = 0.55 }) {
  const hd = w * 0.24, cx = x + w / 2, iy = y + h * 0.8, id = `crx${x}-${y}`;
  const d = `M${x} ${y + hd} Q${x} ${y} ${cx} ${y} Q${x + w} ${y} ${x + w} ${y + hd} V${y + h - hd} Q${x + w} ${y + h} ${cx} ${y + h} Q${x} ${y + h} ${x} ${y + h - hd} Z`;
  const jd = `M${x - 6} ${y + hd + 8} V${y + h - hd} Q${x - 6} ${y + h + 7} ${cx} ${y + h + 7} Q${x + w + 6} ${y + h + 7} ${x + w + 6} ${y + h - hd} V${y + hd + 8} Z`;
  const noz = (nx, ny, nw = 10, nh = 10) => <g><rect x={nx - nw / 2} y={ny} width={nw} height={nh} className="m-body" /><rect x={nx - nw / 2} y={ny} width={nw} height={nh} className="m-edge" /></g>;
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    {[x - 15, x + w + 6].map(lx => <g key={lx}><rect x={lx} y={y + h * 0.32} width={9} height={12} className="m-body" /><rect x={lx} y={y + h * 0.32} width={9} height={12} className="m-edge" /></g>)}
    <path d={jd} style={JK} /><path d={jd} className="m-edge" />
    <clipPath id={id}><path d={d} /></clipPath>
    <path d={d} fill="url(#m-metal-h)" />
    <rect x={x} y={y + h * (1 - level)} width={w} height={h * level} fill="url(#m-liquid)" opacity=".42" clipPath={`url(#${id})`} />
    {gl && <path d={d} transform={`translate(${cx} ${y + h / 2}) scale(.9 .93) translate(${-cx} ${-(y + h / 2)})`} className="m-edge" style={{ strokeDasharray: '2 3', opacity: 0.55 }} />}
    <path d={d} className="m-edge" />
    {noz(x + w * 0.15, y - 4)}{noz(x + w * 0.75, y - 8, 10, 11)}{noz(cx, y + h + 5, 10, 8)}
    <line x1={x + w * 0.86} y1={y + 8} x2={x + w * 0.86} y2={y + h * 0.62} className="m-edge" style={{ strokeWidth: 3 }} />
    {/* drive: stool, gearbox, motor */}
    <rect x={cx - 5} y={y - 16} width={10} height={18} className="m-body" /><rect x={cx - 5} y={y - 16} width={10} height={18} className="m-edge" />
    <rect x={cx - 14} y={y - 30} width={28} height={14} rx="2" fill="url(#m-metal)" /><rect x={cx - 14} y={y - 30} width={28} height={14} rx="2" className="m-edge" />
    <rect x={cx - 9} y={y - 56} width={18} height={26} rx="3" fill="url(#m-metal-h)" /><rect x={cx - 9} y={y - 56} width={18} height={26} rx="3" className="m-edge" />
    {[0, 1, 2].map(i => <line key={i} x1={cx - 9} y1={y - 50 + i * 7} x2={cx + 9} y2={y - 50 + i * 7} className="m-edge" style={{ opacity: 0.4 }} />)}
    <circle cx={cx + 7} cy={y - 23} r="3" className="m-run" />
    <line x1={cx} y1={y} x2={cx} y2={iy} className="m-edge" style={{ strokeWidth: 2.2 }} />
    <g className={on ? 'm-spin-y' : ''} style={{ transformOrigin: `${cx}px ${iy}px` }}>
      <path d={`M${cx - w * 0.33} ${iy - 8} Q${cx - w * 0.2} ${iy + 4} ${cx} ${iy} Q${cx + w * 0.2} ${iy + 4} ${cx + w * 0.33} ${iy - 8}`} className="m-blade-l" fill="none" />
    </g>
  </g>;
}

/** Packed distillation column: shell with two packed beds, liquid distributor and flanges. */
function Column({ x, y, w = 24, h = 154 }) {
  const beds = [[y + 18, h * 0.34], [y + h * 0.52, h * 0.34]];
  return <g className="m-shape">
    <rect x={x} y={y} width={w} height={h} rx="5" fill="url(#m-metal-h)" /><rect x={x} y={y} width={w} height={h} rx="5" className="m-edge" />
    {beds.map(([by, bh], i) => <g key={i}>
      <rect x={x + 3} y={by} width={w - 6} height={bh} className="m-edge" style={{ opacity: 0.5 }} />
      {Array.from({ length: Math.floor(bh / 7) }).map((_, k) => <path key={k} d={`M${x + 3} ${by + k * 7} L${x + w - 3} ${by + k * 7 + 7} M${x + w - 3} ${by + k * 7} L${x + 3} ${by + k * 7 + 7}`} className="m-edge" style={{ opacity: 0.3, strokeWidth: 1 }} />)}
    </g>)}
    {[y + 12, y + h * 0.48, y + h - 10].map(fy => <line key={fy} x1={x - 3} y1={fy} x2={x + w + 3} y2={fy} className="m-edge" />)}
  </g>;
}

/** Bottom-discharge basket centrifuge: lid, casing, perforated basket, inertia base on dampers and drive. */
function Centrifuge({ x, y, w = 100, h = 62, on }) {
  const cx = x + w / 2, cy = y + h * 0.56;
  const lid = `M${x + 4} ${y + 12} Q${x + 8} ${y} ${cx} ${y} Q${x + w - 8} ${y} ${x + w - 4} ${y + 12} Z`;
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <path d={lid} fill="url(#m-metal)" /><path d={lid} className="m-edge" />
    <rect x={x} y={y + 12} width={w} height={h - 12} rx="4" fill="url(#m-metal-h)" /><rect x={x} y={y + 12} width={w} height={h - 12} rx="4" className="m-edge" />
    <rect x={x + 10} y={y + 18} width={w - 20} height={h - 26} rx="2" className="m-edge" style={{ strokeDasharray: '2 3', opacity: 0.6 }} />
    <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '0.8s' }}>
      {[0, 120, 240].map(a => <line key={a} x1={cx} y1={cy} x2={cx} y2={cy - 11} transform={`rotate(${a} ${cx} ${cy})`} className="m-edge" style={{ strokeWidth: 2 }} />)}
    </g>
    <circle cx={cx} cy={cy} r="3" className="m-hub" />
    <rect x={x - 6} y={y + h} width={w + 12} height={5} className="m-body" /><rect x={x - 6} y={y + h} width={w + 12} height={5} className="m-edge" />
    {[x - 2, x + w - 6].map(lx => <rect key={lx} x={lx} y={y + h + 5} width={8} height={10} className="m-edge" />)}
    <rect x={cx - 13} y={y + h + 5} width={26} height={13} rx="3" fill="url(#m-metal-h)" /><rect x={cx - 13} y={y + h + 5} width={26} height={13} rx="3" className="m-edge" />
    <text x={cx} y={y + h + 15} textAnchor="middle" className="m-sub" style={{ fontSize: 8 }}>M</text>
    <circle cx={x + w - 9} cy={y + 21} r="3" className="m-run" />
  </g>;
}

/** Rotary vacuum paddle dryer: jacketed horizontal shell, paddle shaft, vapour dome with dust filter, end drive, saddles. */
function PaddleDryer({ x, y, w = 130, h = 56, on }) {
  const cy = y + h / 2;
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    {[x + 22, x + w - 30].map(sx => <path key={sx} d={`M${sx - 4} ${y + h + 20} L${sx} ${y + h - 2} H${sx + 8} L${sx + 12} ${y + h + 20} Z`} className="m-body" />)}
    {[x + 22, x + w - 30].map(sx => <path key={'e' + sx} d={`M${sx - 4} ${y + h + 20} L${sx} ${y + h - 2} H${sx + 8} L${sx + 12} ${y + h + 20} Z`} className="m-edge" />)}
    <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={h / 2 + 4} style={JK} /><rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={h / 2 + 4} className="m-edge" />
    <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx={h / 2} className="m-edge" />
    {/* charging nozzle and vapour dome with dust filter */}
    <rect x={x + 15} y={y - 12} width={10} height={10} className="m-body" /><rect x={x + 15} y={y - 12} width={10} height={10} className="m-edge" />
    <rect x={x + w * 0.56} y={y - 22} width={22} height={20} rx="3" fill="url(#m-metal-h)" /><rect x={x + w * 0.56} y={y - 22} width={22} height={20} rx="3" className="m-edge" />
    {[0, 1, 2].map(i => <line key={i} x1={x + w * 0.56 + 5 + i * 6} y1={y - 18} x2={x + w * 0.56 + 5 + i * 6} y2={y - 6} className="m-edge" style={{ opacity: 0.45 }} />)}
    {/* shaft with paddles */}
    <line x1={x - 16} y1={cy} x2={x + w - 8} y2={cy} className="m-edge" style={{ strokeWidth: 2.2 }} />
    <g className={on ? 'm-spin-y' : ''} style={{ transformOrigin: `${x + w / 2}px ${cy}px` }}>
      {[0.2, 0.38, 0.56, 0.74].map((f, i) => <path key={i} d={`M${x + w * f} ${cy} l${i % 2 ? 7 : -7} ${-h * 0.32} m${i % 2 ? -7 : 7} ${h * 0.32} l${i % 2 ? -7 : 7} ${h * 0.32}`} className="m-blade-l" fill="none" style={{ strokeWidth: 2.4 }} />)}
    </g>
    {/* drive */}
    <rect x={x - 30} y={cy - 11} width={16} height={22} rx="3" fill="url(#m-metal-h)" /><rect x={x - 30} y={cy - 11} width={16} height={22} rx="3" className="m-edge" />
    <circle cx={x - 22} cy={cy + 17} r="3" className="m-run" />
    {/* discharge */}
    <rect x={x + w / 2 - 6} y={y + h + 3} width={12} height={8} className="m-body" /><rect x={x + w / 2 - 6} y={y + h + 3} width={12} height={8} className="m-edge" />
  </g>;
}

/** Shell-and-tube condenser, any width. */
function Cond({ x, y, w = 40, h = 16 }) {
  const n = Math.max(2, Math.floor((w - 14) / 8)), dx = (w - 14) / n, my = y + h / 2, a = h * 0.28;
  return <g className="m-shape"><rect x={x} y={y} width={w} height={h} rx={h / 2} fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx={h / 2} className="m-edge" />
    <path d={`M${x + 7} ${my}` + Array.from({ length: n }, (_, i) => ` l${dx / 2} ${i % 2 ? a : -a} l${dx / 2} ${i % 2 ? -a : a}`).join('')} className="m-glyph" /></g>;
}
const LoadCell = ({ x, y }) => <g className="m-shape"><path d={`M${x - 5} ${y + 8} L${x} ${y} L${x + 5} ${y + 8} Z`} className="m-body" /><path d={`M${x - 5} ${y + 8} L${x} ${y} L${x + 5} ${y + 8} Z`} className="m-edge" /></g>;

/** Batch and phase block for one unit. */
function StatusBox({ a, x, y, w = 112, name, head, main, sub, st }) {
  const m = useMimic(); const s = st || m.assetState(a); const o = name ? 15 : 0;
  return <g className={`m-val ${s}`} onClick={e => { e.stopPropagation(); m.select(a); }} role="button">
    <rect x={x} y={y} width={w} height={46 + o} rx="4" />
    {name && <text x={x + 7} y={y + 14} className="m-label" style={{ fontSize: 11 }}>{name}</text>}
    <text x={x + 7} y={y + o + 12} className="m-val-l">{head}</text>
    <text x={x + 7} y={y + o + 27} className="m-val-v" style={{ fontSize: 11.5 }}>{main}</text>
    <text x={x + 7} y={y + o + 40} className="m-val-l">{sub}</text>
  </g>;
}
/** Label on a header pipe. */
const HdrLbl = ({ x, y, w = 132, children }) => <g><rect x={x} y={y - 6} width={w} height={12} rx="2" style={{ fill: 'var(--m-bg)' }} /><text x={x + w / 2} y={y + 3.5} textAnchor="middle" className="m-text muted" style={{ fontSize: 9.5 }}>{children}</text></g>;

/* ======================= reactor section ======================= */

const HDR = { bs: 566, br: 578, cw: 592, st: 606, n2: 620 };
const BATCH = { 'R-201': 'CDA-2611-047', 'R-202': 'CDA-2611-046', 'R-203': 'CDA-2611-045', 'CR-201': 'CDA-2611-044', 'CF-201': 'CDA-2611-043', 'RVD-201': 'CDA-2611-042', 'RVD-202': 'CDA-2611-043' };
const phaseName = n => (PHASES[Math.round(n || 1) - 1] || PHASES[0]);

/** One reaction reactor with its dosing vessel, vent condenser, jacket service and values. */
function RxUnit({ id, dv, x0 }) {
  const amp = useLive(id, 'agitator_current'), ph = useLive(id, 'phase_no'), el = useLive(id, 'batch_elapsed'), dosed = useLive(dv, 'dosed_total'), valve = useLive(dv, 'valve'), conv = useLive(id, 'conversion');
  const on = (amp.v ?? 0) > 4, dosing = Math.round(ph.v) === 2 && (valve.v ?? 0) > 5;
  const rx = x0 + 34, ry = 250, cx = x0 + 82;
  const p = phaseName(ph.v);
  const step = dosing ? `CAC ${Math.round(dosed.v)} of 1,000 kg` : Math.round(ph.v) === 3 && (conv.v ?? 0) > 99 ? 'Complete · waiting R-203' : p.name;
  return <g>
    {/* dosing vessel on load cells, nitrogen blanket */}
    <Pipe pts={[[x0 + 34, 66], [x0 + 34, 92]]} kind="gas" w={3} flow={false} />
    <Lbl x={x0 + 42} y={76} size={9.5} muted>N₂</Lbl>
    <Equip a={dv} x={x0 + 12} y={90} w={44} h={62} noId>
      <Tank x={x0 + 14} y={92} w={40} h={50} level={Math.min(1, (useLive(dv, 'weight').v || 0) / 1250)} />
      <LoadCell x={x0 + 20} y={143} /><LoadCell x={x0 + 48} y={143} />
    </Equip>
    <Lbl x={x0 + 62} y={104} size={10} bold>{dv}</Lbl><Lbl x={x0 + 62} y={117} size={9.5} muted>CAC dosing</Lbl><Lbl x={x0 + 62} y={129} size={9.5} muted>vessel, WT</Lbl>
    <Pipe pts={[[x0 + 34, 142], [x0 + 34, 172], [x0 + 48, 172], [x0 + 48, 246]]} kind="process" w={3} flow={dosing} speed={0.6} />
    <Valve x={x0 + 48} y={206} s={6} rot={90} open={dosing} control />
    {/* vent condenser to scrubber */}
    <Pipe pts={[[x0 + 106, 242], [x0 + 106, 216]]} kind="steam" w={4} flow={on} speed={0.6} />
    <Cond x={x0 + 100} y={198} w={40} h={16} />
    <Pipe pts={[[x0 + 134, 198], [x0 + 134, 184]]} kind="air" w={3} flow={false} arrow />
    <Lbl x={x0 + 100} y={178} size={9.5} muted>to HCl scrubber</Lbl>
    {/* reactor */}
    <Equip a={id} x={x0 + 24} y={192} w={116} h={206} noId>
      <Reactor x={rx} y={ry} on={on} gl level={Math.round(ph.v) === 1 ? 0.4 : 0.62} />
    </Equip>
    {/* jacket service: brine while dosing, hot water (steam-heated) in hold */}
    {Math.round(ph.v) <= 2 ? <>
      <Pipe pts={[[x0 + 8, HDR.bs], [x0 + 8, 380], [x0 + 28, 380]]} kind="chw" w={3} speed={0.8} />
      <Pipe pts={[[x0 + 28, 296], [x0 + 16, 296], [x0 + 16, HDR.br]]} kind="water" w={3} speed={0.8} />
    </> : <>
      <Pipe pts={[[x0 + 8, HDR.st], [x0 + 8, 380], [x0 + 28, 380]]} kind="steam" w={3} speed={0.5} />
      <Pipe pts={[[x0 + 28, 296], [x0 + 16, 296], [x0 + 16, 548]]} kind="condensate" w={3} flow={false} arrow />
    </>}
    {/* bottom outlet to the transfer header */}
    <Pipe pts={[[cx, 398], [cx, 404], [x0 + 140, 404], [x0 + 140, 512]]} kind="process" w={4} flow={false} />
    <Valve x={x0 + 140} y={494} s={6} rot={90} open={false} />
    {/* values */}
    <Val a={dv} t="dosed_total" x={x0 + 150} y={96} w={72} label="CAC dosed" />
    {dosing ? <Val a={id} t="dosing_rate" x={x0 + 150} y={136} w={72} label="Dosing rate" /> : <Val a={dv} t="valve" x={x0 + 150} y={136} w={72} label="Dosing valve" dec={1} />}
    <Val a={id} t="mass_temp" x={x0 + 150} y={250} w={72} label="Mass temp" dec={1} />
    <Val a={id} t="jacket_temp" x={x0 + 150} y={290} w={72} label="Jacket in" dec={1} />
    <Val a={id} t="agitator_current" x={x0 + 150} y={330} w={72} label="Agitator" dec={1} />
    <Val a={id} t="conversion" x={x0 + 150} y={370} w={72} label="Conversion" dec={1} />
    <Val a={id} t="conformance" x={x0 + 150} y={410} w={72} label="Golden conf." dec={0} />
    <StatusBox a={id} x={x0 + 22} y={416} name={`${id} · GLR 6.3 KL`} head={`${BATCH[id]} · ${(el.v ?? 0).toFixed(1)} h`} main={`${Math.round(ph.v)} · ${p.short}`} sub={step} />
  </g>;
}

function ReactorScada({ c }) {
  const cfOn = useLive('CF-201', 'speed', c).v > 200;
  const d1 = useLive('RVD-201', 'product_temp', c).v > 50, d2 = useLive('RVD-202', 'product_temp', c).v > 50;
  const stillOn = useLive('R-203', 'agitator_current', c).v > 4, crOn = useLive('CR-201', 'agitator_current', c).v > 4;
  const lvl = useLive('DC-201', 'receiver_level', c).v;
  const elS = useLive('R-203', 'batch_elapsed', c).v, elC = useLive('CR-201', 'batch_elapsed', c).v, lod = useLive('RVD-201', 'lod', c);
  const W = 1340, H = 730;
  return (
    <Mimic c={c} w={W} h={H} note="one batch per unit; the batch id and ISA-88 phase come from the batch system">
      <Title x={24} y={30}>Block B · CDA-26 batch train · reaction to drying</Title>
      <Zone x={14} y={44} w={464} h={496} label="Reaction · acylation" />
      <Zone x={484} y={44} w={394} h={496} label="Wash and distillation" />
      <Zone x={884} y={44} w={442} h={496} label="Crystallisation, filtration and drying" />

      {/* utility headers */}
      <Pipe pts={[[26, HDR.bs], [1326, HDR.bs]]} kind="chw" w={4} speed={0.8} />
      <Pipe pts={[[26, HDR.br], [1326, HDR.br]]} kind="water" w={4} speed={0.8} />
      <Pipe pts={[[26, HDR.cw], [1326, HDR.cw]]} kind="cw" w={4} speed={0.6} />
      <Pipe pts={[[26, HDR.st], [1326, HDR.st]]} kind="steam" w={4} speed={0.5} />
      <Pipe pts={[[26, HDR.n2], [1326, HDR.n2]]} kind="gas" w={3} flow={false} />
      <HdrLbl x={700} y={HDR.bs} w={86}>Brine supply</HdrLbl><HdrLbl x={700} y={HDR.br} w={86}>Brine return</HdrLbl><HdrLbl x={700} y={HDR.cw} w={86}>Cooling water</HdrLbl><HdrLbl x={700} y={HDR.st} w={86}>Steam 8.5 bar</HdrLbl><HdrLbl x={700} y={HDR.n2} w={86}>Nitrogen</HdrLbl>

      {/* reaction */}
      <RxUnit id="R-201" dv="DV-201" x0={22} />
      <RxUnit id="R-202" dv="DV-202" x0={252} />
      {/* transfer header: reactors → R-203 → crystalliser */}
      <Pipe pts={[[162, 512], [494, 512], [494, 240], [536, 240], [536, 266]]} kind="process" w={4} flow={false} />
      <Lbl x={400} y={528} size={9.5} muted anchor="middle">Reaction mass transfer</Lbl>

      {/* wash and distillation */}
      <Equip a="R-203" x={510} y={212} w={124} h={202} noId>
        <Reactor x={520} y={270} w={104} h={130} on={stillOn} level={0.5} />
      </Equip>
      <Pipe pts={[[506, HDR.st], [506, 392], [514, 392]]} kind="steam" w={3} speed={0.6} />
      <Pipe pts={[[598, 262], [598, 256], [634, 256], [634, 250]]} kind="steam" w={5} speed={0.8} />
      <Equip a="DC-201" x={616} y={92} w={36} h={162} noId><Column x={622} y={96} w={24} h={154} /></Equip>
      <Lbl x={678} y={232} size={10} bold>DC-201</Lbl><Lbl x={678} y={244} size={9.5} muted>packed column</Lbl>
      <Pipe pts={[[634, 96], [634, 77], [676, 77]]} kind="steam" w={5} speed={0.8} />
      <Equip a="DC-201" x={676} y={64} w={84} h={26} noId><Cond x={676} y={64} w={84} h={26} /></Equip>
      <Lbl x={770} y={72} size={9.5} muted>Condenser</Lbl><Lbl x={770} y={84} size={9.5} muted>CW in / out</Lbl>
      <Pipe pts={[[748, 90], [748, 118]]} kind="condensate" w={3} />
      <Equip a="DC-201" x={734} y={118} w={40} h={64} noId><Tank x={734} y={118} w={40} h={64} level={lvl == null ? null : lvl / 100} /></Equip>
      <Lbl x={782} y={120} size={9.5} muted>Receiver</Lbl>
      {/* reflux and distillate */}
      <Pipe pts={[[754, 182], [754, 200], [668, 200], [668, 112], [646, 112]]} kind="condensate" w={3} speed={0.6} />
      <Valve x={668} y={158} s={6} rot={90} open control />
      <Lbl x={676} y={194} size={9.5} muted>Reflux</Lbl>
      <Pipe pts={[[754, 200], [754, 216], [832, 216]]} kind="condensate" w={3} arrow />
      <Lbl x={762} y={232} size={9.5} muted>Recovered toluene</Lbl>
      {/* vacuum */}
      <Pipe pts={[[774, 128], [860, 128], [860, 286]]} kind="air" w={3} flow={false} />
      <Equip a="VP-201" x={846} y={286} w={28} h={28} label="VP-201" noId><Pump x={860} y={300} r={13} dir={90} /></Equip>
      <Val a="DC-201" t="top_pressure" x={500} y={70} w={96} label="Top pressure" />
      <Val a="DC-201" t="vapour_temp" x={500} y={110} w={96} label="Vapour temp" dec={1} />
      <Val a="DC-201" t="reflux_ratio" x={500} y={150} w={96} label="Reflux ratio" dec={2} />
      <Val a="DC-201" t="distillate_rate" x={778} y={140} w={72} label="Distillate" />
      <Val a="DC-201" t="solvent_recovery" x={762} y={242} w={90} label="Toluene recovery" dec={1} />
      <Val a="VP-201" t="suction_pressure" x={762} y={340} w={104} label="Vacuum at pump" />
      <Val a="R-203" t="mass_temp" x={660} y={286} w={86} label="Pot temp" dec={1} />
      <Val a="R-203" t="pressure" x={660} y={326} w={86} label="Pot pressure" />
      <Val a="R-203" t="ph" x={660} y={366} w={86} label="Wash pH" dec={2} />
      <StatusBox a="R-203" x={512} y={424} w={120} name="R-203 · SS 316, 8 KL" head={`${BATCH['R-203']} · ${(elS ?? 0).toFixed(1)} h`} main="5 · Distillation" sub="Toluene strip, vacuum" />
      <Pipe pts={[[572, 413], [572, 420], [644, 420], [644, 512], [896, 512], [896, 110], [949, 110], [949, 132]]} kind="process" w={4} flow={false} />
      <Valve x={644} y={488} s={6} rot={90} open={false} />
      <Lbl x={770} y={528} size={9.5} muted anchor="middle">Concentrated mass to crystalliser</Lbl>

      {/* crystalliser */}
      <Equip a="CR-201" x={924} y={78} w={120} h={200} noId>
        <Reactor x={934} y={136} w={100} h={128} on={crOn} level={0.66} />
      </Equip>
      <Pipe pts={[[906, HDR.bs], [906, 254], [928, 254]]} kind="chw" w={3} speed={0.8} />
      <Pipe pts={[[928, 176], [914, 176], [914, HDR.br]]} kind="water" w={3} speed={0.8} />
      <Val a="CR-201" t="mass_temp" x={1066} y={96} w={90} label="Slurry temp" dec={1} />
      <Val a="CR-201" t="cooling_rate" x={1066} y={136} w={90} label="Cooling rate" dec={1} />
      <Val a="CR-201" t="seed_temp" x={1066} y={176} w={90} label="Seeded at" dec={1} />
      <Val a="CR-201" t="jacket_temp" x={1066} y={216} w={90} label="Jacket in" dec={1} />
      <StatusBox a="CR-201" x={926} y={296} w={116} name="CR-201 · crystalliser" head={`${BATCH['CR-201']} · ${(elC ?? 0).toFixed(1)} h`} main="6 · Crystallisation" sub="Cooling after seeding" />
      {/* slurry to centrifuge */}
      <Pipe pts={[[984, 277], [984, 284], [1052, 284], [1052, 366], [1000, 366], [1000, 384]]} kind="process" w={4} flow={cfOn} speed={0.5} />
      <Equip a="CF-201" x={944} y={378} w={112} h={86} noId><Centrifuge x={950} y={384} w={100} h={62} on={cfOn} /></Equip>
      <StatusBox a="CF-201" x={944} y={474} w={112} name="CF-201 · centrifuge" head={BATCH['CF-201']} main="7 · Filtration" sub="Load 4 of 6" />
      <Val a="CF-201" t="cycle_time" x={1066} y={486} w={90} label="Time per load" />
      <Val a="CF-201" t="cake_moisture" x={1066} y={446} w={90} label="Cake moisture" dec={1} />
      {/* wet cake to dryers */}
      <Pipe pts={[[1056, 416], [1164, 416], [1164, 88], [1230, 88], [1230, 100]]} kind="material" w={3} flow={false} dashed />
      <Pipe pts={[[1164, 318], [1230, 318], [1230, 330]]} kind="material" w={3} flow={false} dashed />
      <Lbl x={1070} y={408} size={9.5} muted>Wet cake (bins)</Lbl>
      <Equip a="RVD-201" x={1172} y={96} w={150} h={80} label="RVD-201 · paddle dryer" sub={`${BATCH['RVD-201']} · ${lod.st === 'bad' ? 'QA HOLD' : 'unloading'}`} noId><PaddleDryer x={1210} y={112} w={104} h={50} on={d1} /></Equip>
      <Val a="RVD-201" t="lod" x={1176} y={212} w={70} label="LOD" dec={2} /><Val a="RVD-201" t="drying_time" x={1252} y={212} w={70} label="Drying time" dec={1} />
      <Equip a="RVD-202" x={1172} y={326} w={150} h={80} label="RVD-202 · paddle dryer" sub={`${BATCH['RVD-202']} · drying loads 1–3`} noId><PaddleDryer x={1210} y={342} w={104} h={50} on={d2} /></Equip>
      <Val a="RVD-202" t="product_temp" x={1176} y={442} w={70} label="Product temp" dec={1} /><Val a="RVD-202" t="drying_time" x={1252} y={442} w={70} label="Drying time" dec={1} />
      <Lbl x={1248} y={502} size={9.5} muted anchor="middle">Dry product to sifting and packing</Lbl>

      {/* utilities */}
      {[['CHB-01', 'Brine plant', 'supply_temp', 'Supply', 'comp_load', 'Capacity used', HDR.bs, 'chw'], ['CT-01', 'Cooling tower', 'supply_temp', 'CW supply', 'return_temp', 'CW return', HDR.cw, 'cw'], ['BLR-01', 'Steam header', 'header_pressure', 'Pressure', 'steam_flow', 'Flow', HDR.st, 'steam'], ['N2-01', 'Nitrogen PSA', 'header_pressure', 'Pressure', 'purity', 'Purity', HDR.n2, 'gas'], ['MDB-01', 'Block B incomer', 'load', 'Load', 'pf', 'Power factor', null, 'power']].map(([a, name, t1, l1, t2, l2, hy, kind], i) => {
        const x = 24 + i * 262;
        return <g key={a}>
          {hy && <Pipe pts={[[x + 52, 652], [x + 52, hy]]} kind={kind} w={3} flow={false} />}
          <Equip a={a} x={x} y={652} w={60} h={38} label={name}><Box x={x} y={652} w={60} h={38} /></Equip>
          <Val a={a} t={t1} x={x + 70} y={653} w={86} label={l1} dec={t1 === 'load' ? 0 : 1} /><Val a={a} t={t2} x={x + 162} y={653} w={86} label={l2} dec={t2 === 'pf' ? 3 : 1} />
        </g>;
      })}
    </Mimic>
  );
}

export default { 'golden-batch': GoldenBatch, 'reactor-scada': ReactorScada, 'batch-compare': BatchCompare };
