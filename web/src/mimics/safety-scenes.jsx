/* Vision safety: camera scenes drawn as SVG (no photos), people as silhouettes with blurred faces, and the detection overlay.
   Scene space is 320 × 180 (16:9). Colours are fixed (a camera image looks the same in light and dark theme). */
import React from 'react';
import { hash, rng } from '../shared/engine.js';
import { RULES, PPE_ITEMS } from '../shared/analytics/safety.js';

export const SW = 320, SH = 180;
export const C_OK = '#35b56f', C_BAD = '#ef4444', C_WARN = '#f0a81e';
export const sevCol = s => (s === 'bad' ? C_BAD : s === 'warn' ? C_WARN : C_OK);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Floor point: u = −1…1 across, d = 0 (near camera) … 1 (far). Returns feet position and size factor. */
export const P = (u, d) => { const t = 1 - d, s = 0.34 + 0.66 * t; return { x: 160 + u * 150 * s, y: 74 + 102 * t, s }; };
const poly = pts => pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
const quad = (u0, u1, d0, d1) => poly([P(u0, d0), P(u1, d0), P(u1, d1), P(u0, d1)]);

export const istClock = (ms = Date.now()) => new Date(ms).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Asia/Kolkata' });
export const istDate = (ms = Date.now()) => new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Kolkata' }).replace(/\//g, '-');
export const istHour = (ms = Date.now()) => +new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).slice(0, 2);
export const shiftNow = (ms = Date.now()) => { const h = istHour(ms); return h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C'; };

/* ------------------------------------------------------------------ people ------------------------------------------------------------------ */
const SHIRTS = ['#5d6f86', '#6b6f78', '#4f6a6a', '#7a6a5c', '#566079'];
/** One person, feet at (x, y). Face is always blurred. props: helmet, vest, phone, harness, anchorY, climb. */
export function Person({ p, night }) {
  const H = 58 * p.s, w = H * 0.3, x = p.x, top = p.y - H, hr = H * 0.085, hy = top + H * 0.115;
  const cloth = night ? '#93a69c' : SHIRTS[p.tone % SHIRTS.length], leg = night ? '#6f8077' : '#2f353d', skin = night ? '#c5d2ca' : '#b39c88';
  const sh = top + H * 0.24;
  return <g>
    <ellipse cx={x + H * 0.05} cy={p.y} rx={w * 0.8} ry={H * 0.035} fill="#000" opacity=".28" />
    <rect x={x - w * 0.36} y={p.y - H * 0.46} width={w * 0.3} height={H * 0.46} rx={w * 0.1} fill={leg} />
    <rect x={x + w * 0.06} y={p.y - H * 0.46} width={w * 0.3} height={H * 0.46} rx={w * 0.1} fill={leg} />
    <rect x={x - w * 0.36} y={p.y - H * 0.05} width={w * 0.34} height={H * 0.05} rx={H * 0.015} fill="#16191d" />
    <rect x={x + w * 0.06} y={p.y - H * 0.05} width={w * 0.34} height={H * 0.05} rx={H * 0.015} fill="#16191d" />
    {/* arms */}
    <line x1={x - w * 0.5} y1={sh} x2={x - w * 0.62} y2={sh + H * 0.27} stroke={cloth} strokeWidth={w * 0.24} strokeLinecap="round" />
    {p.phone
      ? <><path d={`M${x + w * 0.5} ${sh} L${x + w * 0.72} ${sh + H * 0.1} L${x + w * 0.42} ${hy + hr * 0.5}`} fill="none" stroke={cloth} strokeWidth={w * 0.24} strokeLinecap="round" strokeLinejoin="round" />
        <rect x={x + w * 0.28} y={hy - hr * 0.9} width={hr * 0.75} height={hr * 1.7} rx={hr * 0.15} fill="#0d0f12" stroke="#9fb4ff" strokeWidth={hr * 0.12} /></>
      : <line x1={x + w * 0.5} y1={sh} x2={x + w * 0.62} y2={sh + H * 0.27} stroke={cloth} strokeWidth={w * 0.24} strokeLinecap="round" />}
    <rect x={x - w / 2} y={top + H * 0.2} width={w} height={H * 0.38} rx={w * 0.22} fill={cloth} />
    {p.vest && <g>
      <rect x={x - w / 2} y={top + H * 0.21} width={w} height={H * 0.34} rx={w * 0.2} fill={night ? '#dfe9e2' : '#c3cc4c'} opacity=".95" />
      <rect x={x - w / 2} y={top + H * 0.36} width={w} height={H * 0.035} fill={night ? '#fff' : '#eef0df'} />
      <rect x={x - w / 2} y={top + H * 0.45} width={w} height={H * 0.035} fill={night ? '#fff' : '#eef0df'} />
      <rect x={x - w * 0.07} y={top + H * 0.21} width={w * 0.14} height={H * 0.34} fill={cloth} opacity=".55" />
    </g>}
    {p.harness && <g fill="none" stroke="#d2792a" strokeWidth={Math.max(0.6, w * 0.1)}>
      <path d={`M${x - w * 0.42} ${top + H * 0.22} L${x + w * 0.4} ${top + H * 0.56} M${x + w * 0.42} ${top + H * 0.22} L${x - w * 0.4} ${top + H * 0.56} M${x - w * 0.5} ${top + H * 0.5} H${x + w * 0.5}`} />
      {p.anchorY != null && <path d={`M${x} ${top + H * 0.3} Q${x + w * 1.2} ${(top + p.anchorY) / 2} ${x + w * 0.9} ${p.anchorY}`} strokeDasharray={`${w * 0.3} ${w * 0.15}`} />}
    </g>}
    {/* head: blurred for privacy */}
    <g filter="url(#sf-blur)">
      <circle cx={x} cy={hy} r={hr} fill={skin} />
      <rect x={x - hr * 0.8} y={hy - hr * 0.3} width={hr * 0.8} height={hr * 0.7} fill="#8a7767" opacity=".55" />
      <rect x={x} y={hy - hr * 0.1} width={hr * 0.7} height={hr * 0.8} fill="#cdb7a3" opacity=".5" />
    </g>
    {p.helmet
      ? <g><path d={`M${x - hr * 1.2} ${hy - hr * 0.25} A${hr * 1.2} ${hr * 1.25} 0 0 1 ${x + hr * 1.2} ${hy - hr * 0.25} Z`} fill={night ? '#eef3ef' : p.tone % 3 === 0 ? '#e9e6da' : '#dcb93c'} />
        <rect x={x - hr * 1.45} y={hy - hr * 0.38} width={hr * 2.9} height={hr * 0.32} rx={hr * 0.15} fill={night ? '#cfd9d2' : p.tone % 3 === 0 ? '#cfcbbd' : '#b99a2a'} /></g>
      : <path d={`M${x - hr} ${hy - hr * 0.2} A${hr} ${hr} 0 0 1 ${x + hr} ${hy - hr * 0.2} Z`} fill={night ? '#55635b' : '#23262b'} />}
  </g>;
}
/** Box of a person in scene units. */
export const boxOf = p => { const H = 58 * p.s, w = H * 0.3; return { x: p.x - w * 0.95, y: p.y - H * 1.06, w: w * 1.9 + (p.phone ? w * 0.3 : 0), h: H * 1.1 }; };

/* ------------------------------------------------------------------ scenery ------------------------------------------------------------------ */
const WALL = '#5a626b', WALL2 = '#4a5159', FLOOR = '#7d838a', FLOOR2 = '#6c7279', MACH = '#474e56', MACH2 = '#59616a', YEL = '#c9a93b';

function Shell({ children, floorTop = 74, night }) {
  return <g>
    <rect width={SW} height={SH} fill={night ? '#0b100e' : WALL2} />
    <rect width={SW} height={floorTop} fill={night ? 'url(#sf-sky)' : 'url(#sf-wall)'} />
    <rect y={floorTop} width={SW} height={SH - floorTop} fill={night ? 'url(#sf-ground)' : 'url(#sf-floor)'} />
    {children}
  </g>;
}
/** Roof trusses and high-bay lights for indoor shops. */
const Roof = () => <g>
  {[40, 120, 200, 280].map(x => <g key={x}><path d={`M${x - 40} 0 L${x} 14 L${x + 40} 0`} fill="none" stroke="#3b4148" strokeWidth="1.5" /><ellipse cx={x} cy={16} rx="7" ry="2.2" fill="#e8ecd8" opacity=".85" /><path d={`M${x - 7} 16 L${x - 26} 74 H${x + 26} L${x + 7} 16`} fill="#fff" opacity=".035" /></g>)}
  <rect y={30} width={SW} height={3} fill="#3b4148" />
</g>;
const Windows = ({ y = 38 }) => <g>{[20, 70, 120, 170, 220, 270].map(x => <rect key={x} x={x} y={y} width={34} height={16} fill="#9fb0b8" opacity=".35" stroke="#3b4148" strokeWidth=".6" />)}</g>;
/** C-frame press seen from the operator side. */
function Press({ x, y, s = 1, label }) {
  const w = 44 * s, h = 62 * s;
  return <g>
    <rect x={x} y={y - h} width={w} height={h} rx={2 * s} fill={MACH} stroke="#2e343a" strokeWidth=".7" />
    <rect x={x + w * 0.12} y={y - h * 0.62} width={w * 0.76} height={h * 0.3} fill="#22272c" />
    <rect x={x + w * 0.22} y={y - h * 0.62} width={w * 0.56} height={h * 0.12} fill={MACH2} />
    <rect x={x + w * 0.08} y={y - h * 0.32} width={w * 0.84} height={h * 0.08} fill={MACH2} />
    <rect x={x + w * 0.3} y={y - h * 0.95} width={w * 0.4} height={h * 0.18} rx={1} fill={MACH2} />
    <circle cx={x + w * 0.86} cy={y - h * 0.86} r={1.6 * s} fill="#4fbf7a" />
    {label && <text x={x + w / 2} y={y - h * 0.72} textAnchor="middle" fontSize={5 * s} fill="#b9c0c7" fontWeight="700">{label}</text>}
  </g>;
}
/** 6-axis robot on a pedestal. */
function Robot({ x, y, s = 1 }) {
  return <g stroke="#2e343a" strokeWidth=".6">
    <rect x={x - 7 * s} y={y - 8 * s} width={14 * s} height={8 * s} fill={MACH} />
    <path d={`M${x} ${y - 8 * s} L${x - 4 * s} ${y - 30 * s} L${x + 16 * s} ${y - 40 * s} L${x + 26 * s} ${y - 28 * s}`} fill="none" stroke="#c7772e" strokeWidth={4.5 * s} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={x - 4 * s} cy={y - 30 * s} r={3 * s} fill="#3a4047" /><circle cx={x + 16 * s} cy={y - 40 * s} r={2.6 * s} fill="#3a4047" />
    <rect x={x + 22 * s} y={y - 29 * s} width={9 * s} height={3 * s} fill="#2a2f35" />
  </g>;
}
/** Pallet rack bay with loads, in perspective along one side of an aisle. side: −1 left, 1 right. */
function Racks({ side }) {
  const col = ['#8b6f47', '#566b7d', '#7d7f84', '#6a5a48'];
  const out = [];
  for (let i = 0; i < 5; i++) {
    const d0 = i * 0.2, d1 = d0 + 0.2;
    const a = P(side * 0.98, d0), b = P(side * 0.98, d1);
    const ha = 86 * a.s, hb = 86 * b.s;
    out.push(<g key={i}>
      <polygon points={`${a.x},${a.y} ${b.x},${b.y} ${b.x},${b.y - hb} ${a.x},${a.y - ha}`} fill="#3d444b" stroke="#c46a2a" strokeWidth=".8" />
      {[0.33, 0.66].map(f => <line key={f} x1={a.x} y1={a.y - ha * f} x2={b.x} y2={b.y - hb * f} stroke="#c46a2a" strokeWidth=".8" />)}
      {[0, 0.33, 0.66].map((f, j) => <polygon key={j} points={`${a.x + side * -1},${a.y - ha * f - 1} ${b.x},${b.y - hb * f - 1} ${b.x},${b.y - hb * (f + 0.24)} ${a.x + side * -1},${a.y - ha * (f + 0.24)}`} fill={col[(i + j) % 4]} opacity=".9" />)}
    </g>);
  }
  /* outer side fill so the rack reads as a block */
  const e = P(side * 0.98, 0);
  return <g><rect x={side < 0 ? 0 : e.x} y={0} width={side < 0 ? e.x : SW - e.x} height={SH} fill="#30363c" />{out}</g>;
}
/** Counterbalance forklift, side-on, at a floor point. */
export function Forklift({ at, moving }) {
  const s = at.s, x = at.x, y = at.y;
  return <g>
    <ellipse cx={x} cy={y} rx={30 * s} ry={3 * s} fill="#000" opacity=".3" />
    <rect x={x - 20 * s} y={y - 22 * s} width={34 * s} height={18 * s} rx={3 * s} fill="#d08a1e" stroke="#7a4f10" strokeWidth=".6" />
    <path d={`M${x - 14 * s} ${y - 22 * s} V${y - 46 * s} H${x + 8 * s} L${x + 12 * s} ${y - 22 * s}`} fill="none" stroke="#2a2f35" strokeWidth={2 * s} />
    <rect x={x + 16 * s} y={y - 50 * s} width={3 * s} height={48 * s} fill="#2a2f35" />
    <rect x={x + 19 * s} y={y - 5 * s} width={20 * s} height={2 * s} fill="#2a2f35" />
    <rect x={x + 21 * s} y={y - 19 * s} width={16 * s} height={14 * s} fill="#8b6f47" stroke="#5c4a30" strokeWidth=".5" />
    <circle cx={x - 12 * s} cy={y - 4 * s} r={5 * s} fill="#15181b" /><circle cx={x + 8 * s} cy={y - 4 * s} r={5 * s} fill="#15181b" />
    <circle cx={x - 3 * s} cy={y - 36 * s} r={3.4 * s} fill="#b39c88" filter="url(#sf-blur)" />
    <rect x={x - 7 * s} y={y - 33 * s} width={8 * s} height={11 * s} rx={2 * s} fill="#566079" />
    {moving && <circle cx={x - 14 * s} cy={y - 48 * s} r={2 * s} fill="#f5b83a" />}
  </g>;
}
export const forkBox = at => ({ x: at.x - 24 * at.s, y: at.y - 53 * at.s, w: 66 * at.s, h: 56 * at.s });

/** Walkway lane on the floor between u0 and u1. */
const Walkway = ({ u0, u1 }) => <g>
  <polygon points={quad(u0, u1, -0.05, 1)} fill="#3f9960" opacity=".38" />
  {[u0, u1].map(u => { const a = P(u, -0.05), b = P(u, 1); return <line key={u} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={YEL} strokeWidth="1.6" />; })}
  {[0.1, 0.45, 0.75].map(d => { const a = P((u0 + u1) / 2, d); return <g key={d} transform={`translate(${a.x} ${a.y}) scale(${a.s})`} opacity=".8"><circle cx="0" cy="-7" r="1.6" fill="#e8efe9" /><path d="M0 -5 V0 M-2.4 3 L0 0 L2.4 3 M-2.4 -3 H2.4" stroke="#e8efe9" strokeWidth="1.1" fill="none" /></g>; })}
</g>;
/** Hatched polygon for a restricted or limited area. */
function ZonePoly({ pts, col, label, lx, ly, fs = 6 }) {
  return <g>
    <polygon points={pts} fill={col} opacity=".2" /><polygon points={pts} fill="url(#sf-hatch)" opacity=".5" />
    <polygon points={pts} fill="none" stroke={col} strokeWidth="1.3" strokeDasharray="5 3" />
    {label && <text x={lx} y={ly} fontSize={fs} fontWeight="700" fill={col} style={{ letterSpacing: '.06em' }}>{label}</text>}
  </g>;
}

const SCENES = {
  /* Press line, operator side */
  press: () => <Shell><Roof /><Windows />
    {[[18, 'P1'], [74, 'P2'], [130, 'P3'], [186, 'P4'], [242, 'P5']].map(([x, l]) => <Press key={l} x={x} y={92} s={0.95} label={l} />)}
    <rect x={0} y={90} width={SW} height={3} fill="#3a4047" />
    <polygon points={quad(-1.05, 1.05, 0.72, 0.82)} fill={YEL} opacity=".5" />
    {[[-0.9, 0.15], [0.85, 0.3]].map(([u, d], i) => { const a = P(u, d); return <g key={i}><rect x={a.x - 14 * a.s} y={a.y - 22 * a.s} width={28 * a.s} height={22 * a.s} fill="#566b7d" stroke="#2e343a" strokeWidth=".6" /><rect x={a.x - 14 * a.s} y={a.y - 26 * a.s} width={28 * a.s} height={5 * a.s} fill="#9aa1a8" /></g>; })}
  </Shell>,
  /* Press 4 robot cell with the danger zone */
  cell: ({ hot }) => <Shell><Roof /><Windows />
    <Press x={176} y={96} s={1.25} label="PRESS 4" /><Press x={18} y={92} s={0.9} label="P3" />
    <Robot x={150} y={118} s={1.05} />
    <rect x={236} y={86} width={30} height={22} fill="#566b7d" stroke="#2e343a" strokeWidth=".6" /><rect x={236} y={82} width={30} height={5} fill="#9aa1a8" />
    <ZonePoly pts={quad(-0.12, 0.92, 0.3, 0.92)} col={hot ? C_BAD : C_WARN} label="DANGER ZONE · PRESS 4 · AUTO" lx={P(-0.1, 0.92).x + 4} ly={P(0, 0.92).y - 3} fs={5.5} />
    {/* safety fence posts along the near edge */}
    {[-0.12, 0.14, 0.4, 0.66, 0.92].map(u => { const a = P(u, 0.3); return <rect key={u} x={a.x - 1} y={a.y - 30 * a.s} width={2} height={30 * a.s} fill={YEL} />; })}
    {(() => { const a = P(-0.12, 0.3), b = P(0.92, 0.3); return <g><line x1={a.x} y1={a.y - 30 * a.s} x2={b.x} y2={b.y - 30 * b.s} stroke={YEL} strokeWidth="1.2" /><line x1={a.x} y1={a.y - 15 * a.s} x2={b.x} y2={b.y - 15 * b.s} stroke={YEL} strokeWidth=".8" opacity=".7" /></g>; })()}
    <Walkway u0={-0.95} u1={-0.5} />
  </Shell>,
  /* Shop main aisle: walkway on the left, vehicle lane on the right */
  aisle: () => <Shell><Roof />
    <rect x={0} y={40} width={SW} height={34} fill="#4d545c" />
    {[[-1.25, 0.1], [-1.2, 0.45], [-1.15, 0.75], [1.2, 0.2], [1.15, 0.55], [1.1, 0.8]].map(([u, d], i) => { const a = P(u, d); return <Press key={i} x={a.x - 22 * a.s} y={a.y} s={a.s * 1.1} />; })}
    <Walkway u0={-0.8} u1={-0.36} />
    {(() => { const a = P(0.78, -0.05), b = P(0.78, 1); return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={YEL} strokeWidth="1.2" strokeDasharray="8 5" />; })()}
    <text x={P(0.25, 0.06).x} y={P(0.25, 0.06).y} fontSize="7" fill="#e6d9a8" opacity=".55" textAnchor="middle" fontWeight="700">VEHICLES</text>
  </Shell>,
  /* Stores forklift aisle between pallet racks */
  stores: () => <Shell><Roof /><rect x={0} y={34} width={SW} height={40} fill="#434a51" />
    <Racks side={-1} /><Racks side={1} />
    <Walkway u0={-0.84} u1={-0.5} />
    <text x={P(0.1, 0.06).x} y={P(0.1, 0.06).y} fontSize="7" fill="#e6d9a8" opacity=".55" textAnchor="middle" fontWeight="700">AISLE C · FORKLIFTS</text>
  </Shell>,
  /* Welding bay */
  fab: () => <Shell><Roof /><Windows />
    <rect x={0} y={58} width={SW} height={5} fill="#b58a2a" /><rect x={96} y={52} width={40} height={14} fill="#8a6a22" stroke="#2e343a" strokeWidth=".6" /><line x1={116} y1={66} x2={116} y2={84} stroke="#2a2f35" strokeWidth="1" />
    {[[-0.85, 0.62, 'W-5'], [-0.3, 0.7, 'W-6'], [0.3, 0.7, 'W-7'], [0.85, 0.62, 'W-8']].map(([u, d, l]) => { const a = P(u, d); return <g key={l}>
      <rect x={a.x - 26 * a.s} y={a.y - 40 * a.s} width={52 * a.s} height={40 * a.s} fill="#3f4a45" stroke="#2e343a" strokeWidth=".6" opacity=".9" />
      <rect x={a.x - 16 * a.s} y={a.y - 14 * a.s} width={32 * a.s} height={4 * a.s} fill="#9aa1a8" /><rect x={a.x - 14 * a.s} y={a.y - 10 * a.s} width={3 * a.s} height={10 * a.s} fill="#2e343a" /><rect x={a.x + 11 * a.s} y={a.y - 10 * a.s} width={3 * a.s} height={10 * a.s} fill="#2e343a" />
      <circle cx={a.x + 4 * a.s} cy={a.y - 16 * a.s} r={2.6 * a.s} fill="#fff7c9" opacity=".9" /><circle cx={a.x + 4 * a.s} cy={a.y - 16 * a.s} r={7 * a.s} fill="#ffe79a" opacity=".22" />
      <text x={a.x} y={a.y - 43 * a.s} textAnchor="middle" fontSize={6.5 * a.s + 2} fill="#cfd5da" fontWeight="700">{l}</text></g>; })}
    <polygon points={quad(-0.2, 0.2, -0.05, 0.5)} fill={YEL} opacity=".18" />
  </Shell>,
  /* Grinding and fettling bay */
  grind: () => <Shell><Roof /><Windows />
    {[-0.8, -0.27, 0.27, 0.8].map((u, i) => { const a = P(u, 0.72); return <g key={i}>
      <rect x={a.x - 24 * a.s} y={a.y - 44 * a.s} width={48 * a.s} height={44 * a.s} fill="#4a5258" stroke="#2e343a" strokeWidth=".6" />
      <rect x={a.x - 20 * a.s} y={a.y - 40 * a.s} width={40 * a.s} height={18 * a.s} fill="#2a2f35" />
      <rect x={a.x - 15 * a.s} y={a.y - 14 * a.s} width={30 * a.s} height={4 * a.s} fill="#9aa1a8" />
      <circle cx={a.x} cy={a.y - 19 * a.s} r={5 * a.s} fill="#6a7178" stroke="#2e343a" strokeWidth=".5" /></g>; })}
    {[[-0.6, 0.2], [0.55, 0.12]].map(([u, d], i) => { const a = P(u, d); return <g key={i}><rect x={a.x - 16 * a.s} y={a.y - 14 * a.s} width={32 * a.s} height={14 * a.s} fill="#6a5a48" stroke="#2e343a" strokeWidth=".6" />{[-9, 0, 9].map(o => <circle key={o} cx={a.x + o * a.s} cy={a.y - 17 * a.s} r={4.5 * a.s} fill="#868c92" stroke="#2e343a" strokeWidth=".5" />)}</g>; })}
  </Shell>,
  /* EOT crane gantry: people work on the walkway at height */
  height: () => <Shell floorTop={132}>
    <rect width={SW} height={132} fill="url(#sf-wall)" /><Windows y={14} />
    {[30, 110, 190, 270].map(x => <rect key={x} x={x} y={0} width={7} height={132} fill="#3d444b" />)}
    <rect x={0} y={84} width={SW} height={7} fill="#b58a2a" stroke="#6e5418" strokeWidth=".6" />
    <rect x={0} y={78} width={SW} height={6} fill="#555d65" />
    <path d={`M0 56 H${SW} M0 67 H${SW}`} stroke={YEL} strokeWidth="1.1" />{Array.from({ length: 17 }).map((_, i) => <line key={i} x1={i * 20} y1={56} x2={i * 20} y2={78} stroke={YEL} strokeWidth=".9" />)}
    <line x1={0} y1={30} x2={SW} y2={30} stroke="#cfd5da" strokeWidth=".7" strokeDasharray="1 0" /><text x={6} y={27} fontSize="5.5" fill="#cfd5da" opacity=".8">LIFELINE</text>
    <rect x={150} y={91} width={54} height={16} fill="#8a6a22" stroke="#2e343a" strokeWidth=".6" /><line x1={177} y1={107} x2={177} y2={128} stroke="#2a2f35" strokeWidth="1.2" /><path d="M173 128 q4 7 8 0" fill="none" stroke="#2a2f35" strokeWidth="1.4" />
    <path d="M286 84 V150 M298 84 V150" stroke="#9aa1a8" strokeWidth="1.3" />{[92, 102, 112, 122, 132, 142].map(y => <line key={y} x1={286} y1={y} x2={298} y2={y} stroke="#9aa1a8" strokeWidth="1" />)}
    <text x={8} y={100} fontSize="6" fill="#e6d9a8" fontWeight="700" opacity=".8">GANTRY WALKWAY · 9.5 m</text>
    <Press x={30} y={170} s={0.7} /><Press x={90} y={172} s={0.7} />
  </Shell>,
  /* Paint and thinner store */
  paint: () => <Shell><Roof /><rect x={0} y={34} width={SW} height={40} fill="#4a5159" />
    {[18, 62, 106, 214, 258].map((x, i) => <g key={x}><rect x={x} y={44} width={40} height={46} fill="#3d444b" stroke="#2e343a" strokeWidth=".6" />{[50, 66].map(y => [0, 1, 2].map(j => <rect key={`${y}${j}`} x={x + 3 + j * 12} y={y} width={10} height={12} rx={1.5} fill={['#7a3b34', '#3f5f7d', '#6f6a3c'][(i + j) % 3]} />))}</g>)}
    <rect x={152} y={40} width={56} height={50} fill="#30363c" stroke="#2e343a" strokeWidth=".6" /><text x={180} y={56} textAnchor="middle" fontSize="6" fill="#e25a4c" fontWeight="700">FLAMMABLE</text><text x={180} y={64} textAnchor="middle" fontSize="5" fill="#cfd5da">NO PHONES · NO HOT WORK</text>
    {[[-0.75, 0.35], [0.7, 0.2], [0.75, 0.5]].map(([u, d], i) => { const a = P(u, d); return <g key={i}><rect x={a.x - 8 * a.s} y={a.y - 24 * a.s} width={16 * a.s} height={24 * a.s} rx={2 * a.s} fill={['#3f5f7d', '#7a3b34', '#3f5f7d'][i]} stroke="#2e343a" strokeWidth=".5" /><rect x={a.x - 8 * a.s} y={a.y - 17 * a.s} width={16 * a.s} height={1.5 * a.s} fill="#cfd5da" opacity=".6" /></g>; })}
  </Shell>,
  /* Gate 2 turnstile hall */
  hall: ({ hot }) => <Shell floorTop={66}>
    <rect x={0} y={0} width={SW} height={66} fill="#59616a" /><rect x={96} y={10} width={128} height={56} fill="#aebcc2" opacity=".5" /><rect x={96} y={10} width={128} height={56} fill="none" stroke="#3b4148" strokeWidth="1.2" />
    <text x={160} y={24} textAnchor="middle" fontSize="8" fill="#232a31" fontWeight="700">GATE 2 · TIME OFFICE</text>
    <rect x={20} y={20} width={50} height={30} fill="#e7ead9" opacity=".8" /><text x={45} y={32} textAnchor="middle" fontSize="5" fill="#232a31" fontWeight="700">SAFETY FIRST</text><text x={45} y={41} textAnchor="middle" fontSize="4.2" fill="#232a31">Helmet · Shoes · Vest</text>
    {[0, 1, 2, 3, 4].map(i => { const x = 104 + i * 26, off = i === 2 || i === 3; return <g key={i}>
      <rect x={x} y={58} width={8} height={24} rx={1.5} fill="#8d949b" stroke="#2e343a" strokeWidth=".5" /><path d={`M${x + 8} 66 h9 M${x + 8} 72 h9`} stroke="#cfd5da" strokeWidth="1.2" />
      <circle cx={x + 4} cy={62} r={1.5} fill={off ? '#ef4444' : '#4fbf7a'} />{off && <text x={x + 4} y={55} textAnchor="middle" fontSize="4.5" fill="#ffb4ab" fontWeight="700">T-{i + 1} OFF</text>}</g>; })}
    <ZonePoly pts={quad(-0.92, 0.92, 0.04, 0.86)} col={hot ? C_BAD : '#4c9bd6'} label="COUNTING AREA · LIMIT 60" lx={P(-0.9, 0.04).x + 5} ly={P(0, 0.04).y - 4} fs={6} />
  </Shell>,
  /* Gate 3 material gate */
  gate: () => <Shell floorTop={70}>
    <rect width={SW} height={70} fill="#9fb3bd" /><rect y={52} width={SW} height={18} fill="#6f7d71" />
    <rect x={0} y={34} width={92} height={40} fill="#6a7178" /><rect x={228} y={34} width={92} height={40} fill="#6a7178" />{[0, 228].map(x => <path key={x} d={`M${x} 34 h92`} stroke="#c9d0d6" strokeWidth="1" strokeDasharray="2 3" />)}
    <polygon points={quad(-0.62, 0.62, -0.05, 1)} fill="#565c63" /><text x={160} y={166} textAnchor="middle" fontSize="7" fill="#e6d9a8" opacity=".6" fontWeight="700">GATE 3 · MATERIAL OUT</text>
    <rect x={238} y={52} width={46} height={42} fill="#d9dccc" stroke="#2e343a" strokeWidth=".7" /><rect x={246} y={60} width={18} height={14} fill="#52646e" /><text x={261} y={90} textAnchor="middle" fontSize="5" fill="#232a31" fontWeight="700">SECURITY</text>
    {/* truck, rear three-quarter */}
    <rect x={118} y={60} width={78} height={52} fill="#8b6f47" stroke="#3b2f1e" strokeWidth=".8" /><path d="M118 74 H196 M118 88 H196 M144 60 V112 M170 60 V112" stroke="#5c4a30" strokeWidth=".6" />
    <rect x={124} y={112} width={66} height={6} fill="#2a2f35" /><rect x={126} y={116} width={12} height={12} rx={2} fill="#15181b" /><rect x={176} y={116} width={12} height={12} rx={2} fill="#15181b" />
    <rect x={143} y={104} width={28} height={8} fill="#f0eccb" stroke="#2e343a" strokeWidth=".5" /><text x={157} y={110.5} textAnchor="middle" fontSize="5" fill="#16191d" fontWeight="700">TN 70 AK 4312</text>
    {/* boom barrier */}
    <rect x={86} y={100} width={7} height={26} fill="#d9dccc" stroke="#2e343a" strokeWidth=".5" /><rect x={90} y={103} width={136} height={4} fill="#e7ead9" />{[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={98 + i * 22} y={103} width={10} height={4} fill="#d6453a" />)}
  </Shell>,
  /* Boundary fence. night = IR image */
  fence: ({ night, hot }) => <Shell floorTop={84} night={night}>
    {!night && <><rect width={SW} height={84} fill="#a9bcc6" /><rect y={66} width={SW} height={22} fill="#5f7160" /></>}
    {night && <><rect y={64} width={SW} height={24} fill="#141c18" />{[30, 90, 170, 250, 300].map((x, i) => <ellipse key={x} cx={x} cy={66} rx={26 + i * 3} ry={12} fill="#18221d" />)}</>}
    <rect y={84} width={SW} height={SH - 84} fill={night ? 'url(#sf-ground)' : '#7b7f78'} />
    {/* scrap bins and stock inside the yard */}
    {[[20, 150, 'BIN 5'], [84, 142, 'BIN 6']].map(([x, y, l]) => <g key={l}><rect x={x} y={y - 30} width={52} height={30} fill={night ? '#3b4a43' : '#4f6a6a'} stroke={night ? '#718279' : '#2e343a'} strokeWidth=".7" /><path d={`M${x + 4} ${y - 30} l6 -7 l9 4 l8 -6 l10 5 l8 -3 l3 7`} fill={night ? '#55665e' : '#7d7f84'} /><text x={x + 26} y={y - 12} textAnchor="middle" fontSize="6" fill={night ? '#c5d2ca' : '#dfe5ea'} fontWeight="700">{l}</text></g>)}
    {/* chain-link fence */}
    <rect x={0} y={52} width={SW} height={48} fill="url(#sf-mesh)" opacity={night ? 0.75 : 0.6} />
    <path d={`M0 52 H${SW} M0 100 H${SW}`} stroke={night ? '#93a69c' : '#3f464d'} strokeWidth="1.2" />
    <path d={`M0 49 H${SW}`} stroke={night ? '#93a69c' : '#3f464d'} strokeWidth=".6" strokeDasharray="1.5 2.5" />
    {[14, 78, 142, 206, 270].map(x => <rect key={x} x={x} y={46} width={3} height={56} fill={night ? '#a7b8af' : '#3f464d'} />)}
    {/* light pole (off at night for the unlit stretch) */}
    <rect x={296} y={18} width={2.5} height={84} fill={night ? '#6f8077' : '#4a5159'} /><path d="M297 18 h-16" stroke={night ? '#6f8077' : '#4a5159'} strokeWidth="2" /><rect x={277} y={17} width={8} height={3.5} fill={night ? '#39453f' : '#d9dccc'} />
    {night && <text x={270} y={14} textAnchor="end" fontSize="5" fill="#c5d2ca" opacity=".8">EL-14 OFF</text>}
    {/* virtual boundary line */}
    <path d={`M0 104 H${SW}`} stroke={hot ? C_BAD : '#4c9bd6'} strokeWidth="1.4" strokeDasharray="6 3" />
    <rect x={0} y={104} width={SW} height={16} fill={hot ? C_BAD : '#4c9bd6'} opacity=".12" />
    <text x={6} y={115} fontSize="5.5" fontWeight="700" fill={hot ? '#ffb4ab' : '#bfe0f7'} style={{ letterSpacing: '.06em' }}>VIRTUAL BOUNDARY · NO-GO STRIP 3 m</text>
  </Shell>,
};

/** Shared SVG definitions for scenes. Include once per drawing. */
export const SceneDefs = () => <defs>
  <filter id="sf-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.1" /></filter>
  <filter id="sf-haze" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="9" /></filter>
  <linearGradient id="sf-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f464d" /><stop offset="1" stopColor={WALL} /></linearGradient>
  <linearGradient id="sf-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={FLOOR2} /><stop offset="1" stopColor={FLOOR} /></linearGradient>
  <linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060907" /><stop offset="1" stopColor="#141c18" /></linearGradient>
  <linearGradient id="sf-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#27322d" /><stop offset="1" stopColor="#4c5c54" /></linearGradient>
  <radialGradient id="sf-vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></radialGradient>
  <radialGradient id="sf-heat" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ef4444" stopOpacity=".55" /><stop offset=".6" stopColor="#f0a81e" stopOpacity=".28" /><stop offset="1" stopColor="#f0a81e" stopOpacity="0" /></radialGradient>
  <pattern id="sf-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#fff" strokeWidth="1.2" opacity=".35" /></pattern>
  <pattern id="sf-mesh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 H5 M0 0 V5" stroke="#b4c1ba" strokeWidth=".45" fill="none" /></pattern>
</defs>;

/* ------------------------------------------------------------------ detections ------------------------------------------------------------------ */
/* Where people can stand in each scene: ok = allowed positions, and positions that break a rule. [u, d] floor points. */
const SPOTS = {
  press: { ok: [[-0.7, 0.55], [-0.32, 0.6], [0.05, 0.55], [0.42, 0.6], [0.78, 0.55], [-0.5, 0.25], [0.2, 0.2], [0.6, 0.3], [-0.15, 0.38]] },
  cell: { ok: [[-0.8, 0.2], [-0.62, 0.5], [-0.75, 0.75], [-0.3, 0.12], [-0.55, 0.05]], intrusion: [[0.2, 0.5], [0.52, 0.62], [0.36, 0.38]] },
  aisle: { ok: [[-0.6, 0.15], [-0.52, 0.42], [-0.64, 0.66], [-0.5, 0.85], [-0.68, 0.3]], walkway: [[0.05, 0.3], [0.4, 0.55], [-0.12, 0.7]], phone: [[-0.5, 0.25], [0.1, 0.45]], fork: [[0.08, 0.5]], forklift: [0.42, 0.42] },
  stores: { ok: [[-0.68, 0.15], [-0.64, 0.45], [-0.7, 0.7], [-0.62, 0.9]], walkway: [[0.35, 0.6], [-0.1, 0.25]], phone: [[-0.05, 0.36], [-0.62, 0.3], [0.3, 0.75]], fork: [[0.02, 0.42]], forklift: [0.4, 0.33] },
  fab: { ok: [[-0.82, 0.48], [-0.28, 0.56], [0.3, 0.56], [0.84, 0.48], [0, 0.2], [-0.5, 0.2], [0.5, 0.15], [0.1, 0.4]] },
  grind: { ok: [[-0.78, 0.58], [-0.26, 0.6], [0.28, 0.6], [0.8, 0.58], [0, 0.25], [-0.3, 0.15], [0.3, 0.3]] },
  paint: { ok: [[-0.4, 0.5], [0.1, 0.35], [0.4, 0.6], [-0.1, 0.15], [-0.6, 0.15]] },
  gate: { ok: [[-0.8, 0.3], [0.86, 0.22], [-0.86, 0.6], [0.8, 0.5]] },
};
const pick = (list, r) => list.splice(Math.floor(r() * list.length), 1)[0];
const conf = (r, lo = 0.84, hi = 0.98) => +(lo + r() * (hi - lo)).toFixed(2);

/**
 * Detections for one camera at one tick. Stable within a tick, new on the next.
 * read(tag) → { v, def }. Returns { people: [...], objects: [...], count, limit, replay }.
 */
export function detect(cam, read, tick) {
  const seedTick = cam.replay && over(read('breaches')) ? 'replay' : tick;
  const r = rng(hash('safety' + cam.id + ':' + seedTick));
  const tid = () => 'P-' + (hash(cam.id + seedTick + r()) % 65536).toString(16).toUpperCase().padStart(4, '0');
  const cscale = clamp(((read('conf').v ?? 93) - 93) / 100, -0.3, 0.03);            // a dirty lens lowers every score
  const cf = (lo, hi) => +clamp(conf(r, lo, hi) + cscale, 0.4, 0.99).toFixed(2);
  const out = { people: [], objects: [], count: null, limit: null, replay: seedTick === 'replay' };
  /* how many violators of a rule are in view now: scales with the live rate against its limit */
  const nViol = (tag, cap = 3) => { const t = read(tag); if (t.v == null || !t.def?.hi) return 0; const e = Math.max(0, t.v) / t.def.hi * 1.15; return Math.min(cap, Math.floor(e) + (r() < e % 1 ? 1 : 0)); };
  const mk = (pt, o = {}) => { const a = Array.isArray(pt) ? P(pt[0], pt[1]) : pt; return { ...a, tone: Math.floor(r() * 5), helmet: true, vest: true, id: tid(), cls: null, conf: cf(0.9, 0.98), group: cam.groups[Math.floor(r() * cam.groups.length)], ...o }; };
  const flag = (p, cls, extra = {}) => Object.assign(p, { cls, sev: RULES[cls].sev, label: RULES[cls].label, conf: cf(0.84, 0.97), group: cam.vg || p.group }, extra);

  if (cam.scene === 'fence') {
    const night = out.replay || (() => { const h = istHour(); return h >= 19 || h < 6; })();
    out.night = night;
    const nb = nViol('breaches', 1), nl = nViol('loiter', 1), nm = nViol('material_move', 1);
    if (nb) out.people.push(flag(mk({ x: 150 + r() * 14, y: 122, s: 0.62 }, { helmet: false, vest: false, group: 'Not badged' }), 'breach'));
    if (nl) out.people.push(flag(mk({ x: 214 + r() * 20, y: 98, s: 0.5 }, { helmet: false, vest: false, group: 'Not badged', behind: true }), 'loiter'));
    if (nm) out.objects.push({ kind: 'sack', x: 184, y: 96, w: 16, h: 12, cls: 'material', sev: 'bad', label: RULES.material.label, conf: cf(0.8, 0.93), id: 'OBJ-' + tid().slice(2), group: 'Not badged' });
    if (!nb && !nl && r() < 0.35) out.people.push(mk({ x: 60 + r() * 180, y: 150, s: 0.8 }, { group: 'Security', note: 'Guard patrol' }));
    return out;
  }
  if (cam.scene === 'height') {
    const n = clamp(Math.round(read('at_height').v ?? 2), 1, 4), nv = nViol('harness_viol', 2);
    const xs = [52, 104, 226, 258];
    for (let i = 0; i < n; i++) { const x = pick(xs, r); const p = mk({ x, y: 78, s: 0.52 }, { harness: true, anchorY: 30 }); if (i < nv) flag(p, 'harness', { harness: false, anchorY: null }); out.people.push(p); }
    return out;
  }
  if (cam.scene === 'hall') {
    const hc = Math.max(0, Math.round(read('headcount').v ?? 20)), lim = read('headcount').def?.hi ?? 60;
    out.count = hc; out.limit = lim;
    const n = Math.min(hc, 34), nv = nViol('helmet_viol', 2);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 7), col = i % 7; if (row > 4) break;
      const u = -0.78 + col * 0.26 + (r() - 0.5) * 0.12 + (row % 2) * 0.08, d = 0.78 - row * 0.165 + (r() - 0.5) * 0.05;
      const p = mk([clamp(u, -0.88, 0.88), clamp(d, 0.06, 0.82)], { vest: r() < 0.8 }); if (i < nv) flag(p, 'helmet', { helmet: false }); out.people.push(p);
    }
    out.people.sort((a, b) => a.y - b.y);
    return out;
  }
  const sp = SPOTS[cam.scene] || SPOTS.press;
  const ok = sp.ok.slice();
  let n = clamp(Math.round(read(cam.ppl || 'people').v ?? 4), 1, Math.min(7, ok.length));
  for (const [cls, tag] of cam.rules) {
    if (cls === 'gatepass') { const t = read(tag); out.objects.push({ kind: 'truck', x: 114, y: 56, w: 86, h: 74, cls: over(t) ? 'gatepass' : null, sev: over(t) ? 'bad' : null, label: over(t) ? RULES.gatepass.label : 'Truck · gate pass matched', conf: cf(0.92, 0.98), id: 'TN 70 AK 4312', group: 'ERP gate pass 8100 22731' }); continue; }
    const cap = cls === 'intrusion' ? 2 : cls === 'fork' ? 1 : 3;
    let k = Math.min(nViol(tag, cap), n);
    while (k-- > 0 && n > 0) {
      n--;
      if (cls === 'helmet') out.people.push(flag(mk(pick(ok, r)), 'helmet', { helmet: false }));
      else if (cls === 'ppe') { const item = PPE_ITEMS[Math.floor(r() * 4)]; out.people.push(flag(mk(pick(ok, r)), item, item === 'vest' ? { vest: false } : {})); }
      else if (sp[cls]?.length) { const list = sp[cls].slice(); const pt = list[Math.floor(r() * list.length)]; out.people.push(flag(mk(pt), cls, cls === 'phone' || (cls === 'fork' && r() < 0.6) ? { phone: true } : {})); }
    }
  }
  while (n-- > 0 && ok.length) out.people.push(mk(pick(ok, r)));
  if (sp.forklift) { const at = P(sp.forklift[0], sp.forklift[1]); const near = out.people.some(p => p.cls === 'fork'); out.objects.push({ kind: 'forklift', at, ...forkBox(at), cls: null, sev: near ? 'warn' : null, label: `Forklift FL-0${3 + (hash(cam.id) % 3)}`, conf: cf(0.93, 0.98), id: 'VEH', group: 'Stores' }); }
  out.people.sort((a, b) => a.y - b.y);
  return out;
}
/** Make sure the detection set holds one violation of a rule (for the evidence snapshot) and return that person. */
export function forceViolation(det, rule, o = {}) {
  const p = det.people.find(x => x.cls === rule) || det.people.find(x => !x.cls) || det.people[0];
  if (!p) return null;
  return Object.assign(p, { cls: rule, sev: RULES[rule].sev, label: RULES[rule].label }, rule === 'helmet' ? { helmet: false } : rule === 'phone' ? { phone: true } : {}, o);
}
export const over = t => t && t.v != null && t.def && ((t.def.hi != null && t.v > t.def.hi) || (t.def.lo != null && t.def.lo !== 0 && t.v < t.def.lo));

/** Bounding box with a class label. big: scene is drawn enlarged, so use thinner lines and smaller text. */
function DetBox({ b, col, label, big, dashed }) {
  const fs = big ? 4.6 : 8.2, sw = big ? 0.7 : 1.4, th = fs * 1.45, tw = label ? label.length * fs * 0.54 + fs * 0.9 : 0;
  const lx = clamp(b.x, 1, SW - tw - 1), ly = b.y - th < 12 ? b.y + b.h : b.y - th;
  return <g>
    <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={col} strokeWidth={sw} strokeDasharray={dashed ? '3 2' : undefined} rx={big ? 0.6 : 1} />
    {label && <><rect x={lx} y={ly} width={tw} height={th} fill={col} rx={big ? 0.5 : 1} /><text x={lx + fs * 0.45} y={ly + th * 0.74} fontSize={fs} fontWeight="700" fill="#10151a">{label}</text></>}
  </g>;
}

/**
 * One camera view with its overlay. Draw inside an <svg viewBox="0 0 320 180">.
 * det: result of detect(); hot: the camera's main rule is above its limit; haze 0–1: dirty-lens veil.
 */
export function CameraView({ cam, det, big, hot, haze = 0, stamp, focus, plain }) {
  const Scene = SCENES[cam.scene] || SCENES.press;
  const night = !!det.night;
  const fs = big ? 4.4 : 8.2;
  return <g>
    <Scene hot={hot} night={night} />
    {det.objects.filter(o => o.kind === 'forklift').map((o, i) => <Forklift key={i} at={o.at} moving />)}
    {det.objects.filter(o => o.kind === 'sack').map((o, i) => <g key={i}><path d={`M${o.x + 2} ${o.y + o.h} q-3 -${o.h * 0.9} ${o.w * 0.4} -${o.h * 0.95} q${o.w * 0.5} 0 ${o.w * 0.5} ${o.h * 0.95} z`} fill="#b9c7bf" stroke="#6f8077" strokeWidth=".5" /></g>)}
    {det.people.filter(p => p.behind).map(p => <g key={p.id} opacity=".8"><Person p={p} night={night} /></g>)}
    {det.people.some(p => p.behind) && <rect x={190} y={52} width={80} height={48} fill="url(#sf-mesh)" opacity=".7" />}
    {det.people.filter(p => !p.behind).map(p => <Person key={p.id} p={p} night={night} />)}
    {haze > 0.02 && <g><rect width={SW} height={SH} fill="#cfd3cf" opacity={haze * 0.75} /><g filter="url(#sf-haze)" opacity={haze}>{[[70, 60, 46], [210, 110, 60], [150, 40, 34], [280, 50, 30], [40, 140, 36]].map(([x, y, rr], i) => <circle key={i} cx={x} cy={y} r={rr} fill="#e4e2d6" />)}</g></g>}
    {/* overlay */}
    {!plain && det.objects.map((o, i) => (o.cls || big || o.sev) ? <DetBox key={'o' + i} b={o} col={sevCol(o.sev)} big={big} label={o.cls || big ? `${o.label} ${o.conf.toFixed(2)}` : o.sev ? o.label : null} /> : null)}
    {det.people.map(p => { const b = boxOf(p); const foc = focus && p.id === focus; if (plain && !foc) return null; return <g key={'b' + p.id} opacity={focus && !foc ? 0.45 : 1}>
      <DetBox b={b} col={sevCol(p.cls ? p.sev : null)} big={big} label={plain ? null : p.cls ? `${p.label} ${p.conf.toFixed(2)}` : big ? (p.note || `OK ${p.conf.toFixed(2)}`) : null} />
      {big && !plain && (p.cls || det.people.length < 7) && <text x={b.x + b.w / 2} y={b.y + b.h + 5.2} textAnchor="middle" fontSize="3.8" fill="#e8edf2" style={{ paintOrder: 'stroke', stroke: '#10151a', strokeWidth: 1.2 }}>{p.id} · {p.group}</text>}
    </g>; })}
    {det.count != null && !plain && <g><rect x={SW - (big ? 62 : 96)} y={big ? 12 : 18} width={big ? 58 : 92} height={big ? 13 : 20} rx="2" fill={det.count > det.limit ? C_BAD : '#10151a'} opacity=".92" />
      <text x={SW - (big ? 33 : 50)} y={big ? 21 : 32} textAnchor="middle" fontSize={big ? 7.5 : 12} fontWeight="700" fill="#fff">{det.count} / {det.limit} people</text></g>}
    <rect width={SW} height={SH} fill="url(#sf-vig)" pointerEvents="none" />
    {night && <rect width={SW} height={SH} fill="#3dff9a" opacity=".05" />}
    {/* camera on-screen display */}
    {!plain && <g style={{ fontFamily: 'var(--mono, monospace)' }} fill="#f2f5f7">
      <rect x={0} y={0} width={SW} height={fs * 1.7} fill="#000" opacity=".35" />
      <text x={3} y={fs * 1.2} fontSize={fs} fontWeight="700">{cam.id}</text>
      <text x={3 + cam.id.length * fs * 0.66} y={fs * 1.2} fontSize={fs * 0.92} opacity=".9">{stamp || `${istDate()} ${istClock()}`}{night ? ' · IR' : ''}</text>
      {det.replay
        ? <><rect x={SW - fs * 11.6} y={fs * 0.22} width={fs * 11.3} height={fs * 1.25} rx="1" fill={C_WARN} /><text x={SW - fs * 5.95} y={fs * 1.2} fontSize={fs * 0.9} fontWeight="700" fill="#10151a" textAnchor="middle">ALARM REPLAY {cam.replay}</text></>
        : <><circle cx={SW - fs * 3.6} cy={fs * 0.85} r={fs * 0.38} fill="#ef4444"><animate attributeName="opacity" values="1;.25;1" dur="1.6s" repeatCount="indefinite" /></circle><text x={SW - fs * 3} y={fs * 1.2} fontSize={fs * 0.92} fontWeight="700">REC</text></>}
    </g>}
  </g>;
}
