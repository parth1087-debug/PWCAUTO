/* Small SVG pieces shared by the biscuit screens: equipment shapes (mixer, sheeter, moulder, tunnel oven, sandwicher, flow-wrap packer,
   checkweigher, X-ray), a value-on-a-band row and a biscuit glyph. Re-exports the plain helpers of cables-ui.jsx. */
import React from 'react';
import { useMimic, Flame } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, clamp, Roll } from './cables-ui.jsx';

export * from './cables-ui.jsx';

/** A value on a scale with its allowed band (green) and a marker. Opens the asset. */
export function RangeRow({ a, t, x, y, w, name, lo, hi, dec = 1, note, bandLo, bandHi }) {
  const m = useMimic(); const r = m.read(a, t); const d = r.def || {};
  const X = v => x + w * clamp((v - lo) / (hi - lo), 0, 1);
  const bl = bandLo ?? (d.lo != null ? d.lo : lo), bh = bandHi ?? (d.hi != null ? d.hi : hi);
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button" key={m.tick}>
    <text x={x} y={y} style={T(11, 600)}>{name}</text>
    <text x={x + w} y={y} textAnchor="end" style={{ ...T(13, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : r.v.toFixed(dec)} <tspan style={T(10, 400, MUT)}>{r.unit}</tspan></text>
    <rect x={x} y={y + 9} width={w} height={7} rx="3.5" style={{ fill: 'var(--m-eq-2)' }} />
    <rect x={X(bl)} y={y + 9} width={Math.max(0, X(bh) - X(bl))} height={7} style={{ fill: GOOD, opacity: 0.35 }} />
    {r.v != null && <path d={`M${X(r.v)} ${y + 8} l-4.5 -6 h9 z`} style={{ fill: r.st === 'bad' ? BAD : 'var(--m-text)' }} />}
    {note && <text x={x} y={y + 29} style={T(9.5, 400, MUT)}>{note}</text>}
  </g>;
}

/** Horizontal dough mixer: trough with a spiral arm and a drive. */
export function Mixer({ x, y, w = 130, h = 70, on = true }) {
  const cy = y + h / 2 + 4;
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x - 8} y={y - 4} width={w + 16} height={16} rx="4" className="m-body" /><rect x={x - 8} y={y - 4} width={w + 16} height={16} rx="4" className="m-edge" />
    <path d={`M${x} ${y + 10} V${y + h - 18} Q${x} ${y + h} ${x + w / 2} ${y + h} Q${x + w} ${y + h} ${x + w} ${y + h - 18} V${y + 10} Z`} fill="url(#m-metal)" />
    <path d={`M${x} ${y + 10} V${y + h - 18} Q${x} ${y + h} ${x + w / 2} ${y + h} Q${x + w} ${y + h} ${x + w} ${y + h - 18} V${y + 10} Z`} className="m-edge" />
    <rect x={x - 6} y={y + 18} width={w + 12} height={h - 26} rx="10" className="m-jacket" style={{ opacity: 0.35 }} />
    <line x1={x + 6} y1={cy} x2={x + w - 6} y2={cy} className="m-edge" style={{ strokeWidth: 2 }} />
    <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${x + w / 2}px ${cy}px`, animationDuration: '2.4s' }}>
      <path d={`M${x + 12} ${cy} C${x + w * 0.3} ${cy - 22} ${x + w * 0.4} ${cy + 22} ${x + w / 2} ${cy} S${x + w * 0.75} ${cy - 22} ${x + w - 12} ${cy}`} className="m-edge" style={{ fill: 'none', strokeWidth: 2.2 }} />
    </g>
    <circle cx={x + w + 18} cy={cy} r="11" className="m-body" /><circle cx={x + w + 18} cy={cy} r="11" className="m-edge" />
    <text x={x + w + 18} y={cy + 4} textAnchor="middle" className="m-inner" style={{ fontSize: 9 }}>M</text>
    <path d={`M${x + 10} ${y + h} l-8 14 M${x + w - 10} ${y + h} l8 14`} className="m-edge" />
  </g>;
}

/** Sheeter with gauge roll pairs and a rotary cutter. */
export function Sheeter({ x, y, w = 170, h = 56, on = true }) {
  const by = y + h - 10;
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x} y={by - 2} width={w} height={10} rx="4" className="m-body" /><rect x={x} y={by - 2} width={w} height={10} rx="4" className="m-edge" />
    {[0, 1, 2].map(i => { const rx = x + 22 + i * 40, r = 11 - i * 1.5; return <g key={i}><Roll x={rx} y={by - r - 4} r={r} dur={1.4 - i * 0.2} /><Roll x={rx} y={by + r + 10} r={r} dur={1.4 - i * 0.2} /></g>; })}
    <circle cx={x + w - 24} cy={by - 16} r="14" fill="url(#m-metal)" /><circle cx={x + w - 24} cy={by - 16} r="14" className="m-edge" />
    <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${x + w - 24}px ${by - 16}px`, animationDuration: '1.2s' }}>
      {[0, 45, 90, 135].map(a => <line key={a} x1={x + w - 38} y1={by - 16} x2={x + w - 10} y2={by - 16} transform={`rotate(${a} ${x + w - 24} ${by - 16})`} className="m-edge" style={{ opacity: 0.6 }} />)}</g>
    <rect x={x + 4} y={by - 4} width={w - 50} height={3} style={{ fill: '#d9b77e' }} />
  </g>;
}

/** Rotary moulder: hopper, moulding roll and forcing roll. */
export function Moulder({ x, y, w = 120, h = 70, on = true }) {
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <path d={`M${x + 10} ${y} H${x + w - 10} L${x + w - 30} ${y + 26} H${x + 30} Z`} className="m-body" /><path d={`M${x + 10} ${y} H${x + w - 10} L${x + w - 30} ${y + 26} H${x + 30} Z`} className="m-edge" />
    <rect x={x + 14} y={y + 4} width={w - 28} height={10} style={{ fill: '#d9b77e', opacity: 0.8 }} />
    <Roll x={x + w / 2 - 16} y={y + 42} r={15} dur={2} /><Roll x={x + w / 2 + 18} y={y + 46} r={12} dur={1.6} />
    <rect x={x} y={y + h - 8} width={w} height={8} rx="3" className="m-body" /><rect x={x} y={y + h - 8} width={w} height={8} rx="3" className="m-edge" />
  </g>;
}

/** Tunnel oven: long body split into zones, a band through it, flames under each zone. dead: [zone, burner] with no flame. */
export function TunnelOven({ x, y, w, h = 58, zones = 5, burners = [4, 4, 4, 3, 2], dead, zoneCol = [] }) {
  const zw = w / zones;
  return <g className="m-shape on">
    <rect x={x} y={y} width={w} height={h} rx="6" fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx="6" className="m-edge" />
    {Array.from({ length: zones }).map((_, i) => <g key={i}>
      {i > 0 && <line x1={x + i * zw} y1={y + 4} x2={x + i * zw} y2={y + h - 4} className="m-edge" style={{ opacity: 0.5 }} />}
      <rect x={x + i * zw + 6} y={y + 8} width={zw - 12} height={16} rx="3" style={{ fill: zoneCol[i] || 'var(--m-eq-2)', opacity: zoneCol[i] ? 0.85 : 1 }} />
      <rect x={x + i * zw + 3} y={y - 14} width={10} height={14} className="m-body" /><rect x={x + i * zw + 3} y={y - 14} width={10} height={14} className="m-edge" />
      {Array.from({ length: burners[i] || 2 }).map((__, b) => { const bx = x + i * zw + (zw / ((burners[i] || 2) + 1)) * (b + 1); const off = dead && dead[0] === i + 1 && dead[1] === b + 1;
        return off ? <g key={b}><circle cx={bx} cy={y + h - 12} r="3.5" style={{ fill: 'none', stroke: BAD, strokeWidth: 1.6 }} /><line x1={bx - 3} y1={y + h - 15} x2={bx + 3} y2={y + h - 9} style={{ stroke: BAD, strokeWidth: 1.6 }} /></g>
          : <Flame key={b} x={bx} y={y + h - 6} s={8} />; })}
    </g>)}
    <line x1={x - 30} y1={y + h - 26} x2={x + w + 30} y2={y + h - 26} style={{ stroke: 'var(--m-edge)', strokeWidth: 2.4 }} />
    <line x1={x - 30} y1={y + h - 26} x2={x + w + 30} y2={y + h - 26} className="m-flow belt" />
  </g>;
}

/** Cream sandwiching machine: shell stacks, cream hopper and depositor heads. */
export function Sandwicher({ x, y, w = 150, h = 64, on = true }) {
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x} y={y + 18} width={w} height={h - 18} rx="5" fill="url(#m-metal)" /><rect x={x} y={y + 18} width={w} height={h - 18} rx="5" className="m-edge" />
    <path d={`M${x + w / 2 - 22} ${y - 6} H${x + w / 2 + 22} L${x + w / 2 + 10} ${y + 18} H${x + w / 2 - 10} Z`} style={{ fill: '#f3ead8', stroke: 'var(--m-edge)', strokeWidth: 1.2 }} />
    {[0, 1, 2, 3].map(i => <g key={i}><rect x={x + 14 + i * 34} y={y + 26} width={20} height={6} rx="2" style={{ fill: '#c99a5b' }} /><rect x={x + 14 + i * 34} y={y + 33} width={20} height={4} style={{ fill: '#f3ead8' }} /><rect x={x + 14 + i * 34} y={y + 38} width={20} height={6} rx="2" style={{ fill: '#c99a5b' }} /></g>)}
    <line x1={x + 6} y1={y + h - 10} x2={x + w - 6} y2={y + h - 10} className="m-flow belt" />
  </g>;
}

/** Horizontal flow-wrap packer: film reel, forming box, sealing jaws. */
export function Packer({ x, y, w = 150, h = 56, on = true, hotJaw }) {
  return <g className={`m-shape ${on ? 'on' : 'off'}`}>
    <rect x={x} y={y + 14} width={w} height={h - 14} rx="5" fill="url(#m-metal)" /><rect x={x} y={y + 14} width={w} height={h - 14} rx="5" className="m-edge" />
    <circle cx={x + 36} cy={y + 8} r="14" style={{ fill: 'var(--m-eq-2)' }} /><circle cx={x + 36} cy={y + 8} r="14" className="m-edge" /><circle cx={x + 36} cy={y + 8} r="4" className="m-body" />
    <path d={`M${x + 60} ${y + 22} h44 l10 10 h-64 z`} className="m-body" /><path d={`M${x + 60} ${y + 22} h44 l10 10 h-64 z`} className="m-edge" />
    <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${x + w - 26}px ${y + 34}px`, animationDuration: '0.9s' }}>
      <rect x={x + w - 34} y={y + 20} width={16} height={8} rx="2" style={{ fill: hotJaw || 'var(--m-edge)' }} /><rect x={x + w - 34} y={y + 40} width={16} height={8} rx="2" style={{ fill: hotJaw || 'var(--m-edge)' }} /></g>
    {[0, 1, 2].map(i => <rect key={i} x={x + 10 + i * 18} y={y + h - 12} width={14} height={6} rx="2" style={{ fill: '#e6c48c' }} />)}
  </g>;
}

/** Checkweigher: belt on a load cell, with a reject flap. */
export function Checkweigher({ x, y, w = 90, h = 44 }) {
  return <g className="m-shape on">
    <rect x={x} y={y} width={w} height={12} rx="5" className="m-body" /><rect x={x} y={y} width={w} height={12} rx="5" className="m-edge" />
    <line x1={x + 5} y1={y + 6} x2={x + w - 5} y2={y + 6} className="m-flow belt" />
    <rect x={x + w / 2 - 16} y={y + 14} width={32} height={h - 14} rx="3" fill="url(#m-metal)" /><rect x={x + w / 2 - 16} y={y + 14} width={32} height={h - 14} rx="3" className="m-edge" />
    <rect x={x + w / 2 - 10} y={y + 18} width={20} height={9} rx="1.5" style={{ fill: '#0f172a' }} /><text x={x + w / 2} y={y + 25.5} textAnchor="middle" style={{ fontSize: 6.5, fill: '#4ade80', fontFamily: 'var(--mono)' }}>g</text>
    <path d={`M${x + w - 4} ${y + 2} l12 -10`} className="m-edge" style={{ strokeWidth: 2 }} />
  </g>;
}

/** X-ray inspection tunnel. */
export function XrayBox({ x, y, w = 70, h = 46 }) {
  return <g className="m-shape on">
    <rect x={x} y={y} width={w} height={h} rx="5" fill="url(#m-metal)" /><rect x={x} y={y} width={w} height={h} rx="5" className="m-edge" />
    <rect x={x + 10} y={y + h - 18} width={w - 20} height={10} rx="2" style={{ fill: 'var(--m-eq-2)' }} />
    <path d={`M${x + w / 2 - 7} ${y + 8} l7 10 l7 -10`} style={{ fill: 'none', stroke: '#e8a317', strokeWidth: 1.6 }} /><circle cx={x + w / 2} cy={y + 8} r="2" fill="#e8a317" />
  </g>;
}

/** A small round biscuit (top view). */
export const Biscuit = ({ x, y, r = 9, col = '#d4a35f', edge = '#a87634', holes = true }) => <g>
  <circle cx={x} cy={y} r={r} style={{ fill: col, stroke: edge, strokeWidth: 1 }} />
  {holes && [[-0.4, -0.3], [0.35, -0.35], [0, 0.1], [-0.3, 0.45], [0.4, 0.4]].map(([dx, dy], i) => <circle key={i} cx={x + dx * r} cy={y + dy * r} r={r * 0.09} style={{ fill: edge }} />)}
</g>;

export { WARN, Flame };
