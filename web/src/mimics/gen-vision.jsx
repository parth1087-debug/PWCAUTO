/* Generic vision screens built from a scene library. Each scene draws a 320 × 180 camera frame with the detections of the
   on-site model server; the state comes from one live tag (good, warn, bad), so the camera follows the plant.
   makeWall({ title, note, cams })  → six camera tiles.   makeInspect({ title, cam, … }) → one large camera with the defect log.
   cam: { id, a, t, scene, title, loc, o: scene options, good: chip text, bad: chip text, status: (r, read) → text } */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { T, MUT, BAD, WARN, NUM, Chip, R, nf, clock, Panel, Tile, LiveTile, EventCard, HBar } from './cables-ui.jsx';

const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84', C_TXT = '#e8edf2', C_DIM = '#8b96a3';
const cam = (size, fill = C_TXT, weight = 500) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono)' });
export function Det({ x, y, w, h, label, col = C_BAD, size = 7.5, below }) {
  const tw = label.length * size * 0.61 + 8; const ly = below ? y + h : y - size - 5;
  return <g><rect x={x} y={y} width={w} height={h} rx="2" style={{ fill: 'none', stroke: col, strokeWidth: 1.6 }} />
    <rect x={x - 0.8} y={ly} width={tw} height={size + 5} style={{ fill: col }} /><text x={x + 3} y={ly + size + 0.5} style={cam(size, '#101418', 700)}>{label}</text></g>;
}
function Overlay({ w, id, now, size = 8 }) {
  return <g><rect x={0} y={0} width={w} height={size + 10} style={{ fill: '#000', opacity: 0.45 }} />
    <circle cx={10} cy={size / 2 + 5} r="3.2" fill="#e5484d" className="m-run" /><text x={18} y={size + 4} style={cam(size)}>REC · {id}</text>
    <text x={w - 6} y={size + 4} textAnchor="end" style={cam(size, C_DIM)}>{clock(now)} IST</text></g>;
}
/** Iron-bow colour for 0…1. */
export const ironbow = t0 => { const t = Math.max(0, Math.min(1, t0)); const st = [[0, [24, 10, 70]], [0.3, [120, 20, 140]], [0.55, [220, 60, 60]], [0.8, [250, 160, 30]], [1, [255, 245, 200]]];
  let i = 0; while (i < st.length - 2 && t > st[i + 1][0]) i++; const [t0a, a] = st[i], [t1, b] = st[i + 1]; const k = (t - t0a) / (t1 - t0a);
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(',')})`; };
const person = (x, y, s = 1, vest = '#f5a524', helmet = '#f5d90a') => <g transform={`translate(${x} ${y}) scale(${s})`}><circle cx="0" cy="-34" r="6" fill="#d9a77c" />{helmet && <path d="M-7 -40 a7 6 0 0 1 14 0 z" fill={helmet} />}
  <rect x="-8" y="-27" width="16" height="22" rx="3" fill={vest} /><rect x="-7" y="-5" width="6" height="18" fill="#2d3a4a" /><rect x="1" y="-5" width="6" height="18" fill="#2d3a4a" /></g>;
const col = s => (s.bad ? C_BAD : s.warn ? C_WARN : C_OK);

/* ---------------- scenes: (s) → svg elements. s = { bad, warn, on (bad || warn), v, o, e, det } ---------------- */
export const SCENES = {
  /* thermal top view of a grid of objects: electrolytic cells, anodes, panels, coils. o: { rows, cols, hot: [[r, c]], label } */
  thermalGrid(s) {
    const { rows = 4, cols = 8, hot = [[1, 5]], warm = [] } = s.o; const cw = 300 / cols, ch = 150 / rows;
    return <g><rect width="320" height="180" fill={ironbow(0.12)} />
      {Array.from({ length: rows }).map((_, r) => Array.from({ length: cols }).map((__, c) => {
        const isHot = s.on && hot.some(([a, b]) => a === r && b === c); const isWarm = warm.some(([a, b]) => a === r && b === c);
        const t = isHot ? (s.bad ? 0.95 : 0.78) : isWarm ? 0.55 : 0.32 + 0.1 * R(`tg${r}${c}`);
        return <g key={`${r}-${c}`}><rect x={10 + c * cw + 2} y={20 + r * ch + 2} width={cw - 4} height={ch - 4} rx="2" fill={ironbow(t)} />
          {isHot && <ellipse cx={10 + c * cw + cw / 2} cy={20 + r * ch + ch / 2} rx={cw * 0.32} ry={ch * 0.3} fill={ironbow(1)} opacity="0.85" />}</g>;
      }))}
      {s.on ? hot.slice(0, 2).map(([r, c], i) => <Det key={i} x={10 + c * cw} y={20 + r * ch} w={cw} h={ch} label={i === 0 ? s.det : 'watch'} col={i === 0 ? col(s) : C_WARN} below={r < rows - 1} />)
        : <Det x={12} y={24} w={296} h={146} label={s.det} col={C_OK} below />}</g>;
  },
  /* thermal side view of a long shell: kiln, ladle, pipe, furnace wall. o: { at: 0…1 } */
  thermalShell(s) {
    const at = s.o.at ?? 0.6; const n = 40;
    return <g><rect width="320" height="180" fill={ironbow(0.08)} />
      {Array.from({ length: n }).map((_, i) => { const d = Math.abs(i / n - at); const t = 0.35 + 0.15 * Math.sin(i / 3) * 0.3 + (s.on ? Math.max(0, 0.6 - d * 4) : 0) * (s.bad ? 1 : 0.7);
        return <rect key={i} x={10 + i * 7.5} y={60} width="7.6" height="64" fill={ironbow(t)} />; })}
      <rect x="10" y="58" width="300" height="68" rx="8" fill="none" stroke="#000" strokeOpacity="0.3" />
      <rect x="292" y="22" width="9" height="30" fill="url(#gv-ib)" /><defs><linearGradient id="gv-ib" x1="0" y1="1" x2="0" y2="0">{[0, 0.5, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
      {s.on ? <Det x={10 + at * 300 - 26} y={56} w={52} h={72} label={s.det} col={col(s)} below /> : <Det x={12} y={56} w={296} h={72} label={s.det} col={C_OK} below />}</g>;
  },
  /* products on a conveyor seen from above. o: { shape: 'gear' | 'block' | 'tablet' | 'can' | 'carton' | 'blister' | 'bag' | 'coil' | 'casting', colour } */
  parts(s) {
    const { shape = 'block', colour = '#b9c2cc', mark = '50 kg' } = s.o; const n = 5; const badI = 2 + (s.e.length % 2);
    const draw = (x, y, i) => {
      const def = s.on && i === badI;
      switch (shape) {
        case 'gear': return <g><circle cx={x} cy={y} r="22" fill={colour} />{Array.from({ length: 12 }).map((_, k) => <rect key={k} x={x - 3} y={y - 27} width="6" height="8" fill={def && k === 3 ? '#2a2f35' : colour} transform={`rotate(${k * 30} ${x} ${y})`} />)}<circle cx={x} cy={y} r="7" fill="#2a2f35" /></g>;
        case 'tablet': return <g>{[0, 1, 2].map(k => <ellipse key={k} cx={x} cy={y - 18 + k * 18} rx="13" ry="7" fill={def && k === 1 ? '#d9c7a0' : '#f4f6f8'} stroke="#c9cfd6" />)}{def && <path d={`M${x - 6} ${y - 3} l12 6`} stroke="#6b5a3a" strokeWidth="1.5" />}</g>;
        case 'can': return <g><circle cx={x} cy={y} r="20" fill="#d4d9de" stroke="#9aa3ad" strokeWidth="3" /><circle cx={x} cy={y} r={def ? 9 : 14} fill="#b9c2cc" /></g>;
        case 'carton': return <g><rect x={x - 22} y={y - 26} width="44" height="52" rx="2" fill="#c9a26b" /><rect x={x - 22} y={y - 4} width="44" height="6" fill={def ? 'none' : '#e8d6b0'} /><rect x={x - 14} y={y + 10} width="28" height="10" fill="#fff" opacity={def ? 0.2 : 0.9} /></g>;
        case 'blister': return <g><rect x={x - 22} y={y - 28} width="44" height="56" rx="3" fill="#cfd6de" />{Array.from({ length: 10 }).map((_, k) => <circle key={k} cx={x - 10 + (k % 2) * 20} cy={y - 20 + Math.floor(k / 2) * 10} r="4" fill={def && k === 5 ? '#cfd6de' : '#f8fafc'} stroke="#9aa3ad" />)}</g>;
        case 'bag': return <g><rect x={x - 22} y={y - 28} width="44" height="56" rx="8" fill={colour} /><text x={x} y={y + 4} textAnchor="middle" style={cam(7, '#2a2f35', 700)}>{mark}</text>{def && <path d={`M${x + 8} ${y - 20} l6 8 l-4 4`} stroke="#2a2f35" strokeWidth="2" fill="none" />}</g>;
        case 'coil': return <g><circle cx={x} cy={y} r="24" fill={colour} /><circle cx={x} cy={y} r="9" fill="#2a2f35" />{[14, 18].map(r => <circle key={r} cx={x} cy={y} r={r} fill="none" stroke="#00000033" />)}{def && <path d={`M${x + 16} ${y - 18} l10 -8`} stroke="#e8edf2" strokeWidth="2" />}</g>;
        case 'casting': return <g><path d={`M${x - 24} ${y - 14} h48 v28 h-48 z M${x - 10} ${y - 24} h20 v10 h-20 z`} fill={colour} /><circle cx={x} cy={y} r="6" fill="#2a2f35" />{def && <circle cx={x + 14} cy={y + 6} r="3" fill="#2a2f35" />}</g>;
        default: return <g><rect x={x - 22} y={y - 22} width="44" height="44" rx="4" fill={colour} /><circle cx={x} cy={y} r="8" fill="#2a2f35" />{def && <path d={`M${x - 16} ${y + 12} l12 -6`} stroke="#ff5a5f" strokeWidth="1.5" />}</g>;
      }
    };
    return <g><rect width="320" height="180" fill="#2a2f35" /><rect x="0" y="40" width="320" height="110" fill="#3b4148" />{Array.from({ length: 9 }).map((_, i) => <line key={i} x1={i * 40} y1="40" x2={i * 40} y2="150" stroke="#454b52" />)}
      {Array.from({ length: n }).map((_, i) => <g key={i}>{draw(36 + i * 62, 95, i)}</g>)}
      {s.on ? <Det x={36 + badI * 62 - 30} y={63} w={60} h={64} label={s.det} col={col(s)} below /> : <Det x={6} y={63} w={308} h={64} label={s.det} col={C_OK} below />}</g>;
  },
  /* bottles on a filler outfeed: fill level and cap. o: { liquid } */
  bottles(s) {
    const liq = s.o.liquid || '#e3a03a'; const badI = 3;
    return <g><rect width="320" height="180" fill="#1d2329" /><rect x="0" y="150" width="320" height="30" fill="#3a4148" />
      <line x1="0" y1="78" x2="320" y2="78" stroke={C_OK} strokeDasharray="3 3" strokeWidth="0.8" /><text x="4" y="74" style={cam(6.5, C_OK)}>fill line</text>
      {Array.from({ length: 7 }).map((_, i) => { const x = 22 + i * 44; const low = s.on && i === badI; const lvl = low ? 102 : 76 + R('bl' + i) * 2;
        return <g key={i}><rect x={x - 12} y="62" width="24" height="88" rx="6" fill="#c9e4f5" opacity="0.25" stroke="#c9e4f5" strokeOpacity="0.6" />
          <rect x={x - 11} y={lvl} width="22" height={150 - lvl} rx="5" fill={liq} opacity="0.85" /><rect x={x - 5} y="46" width="10" height="16" fill="#c9e4f5" opacity="0.3" />
          <rect x={x - 6} y="40" width="12" height="7" rx="1" fill={s.on && s.o.cap && i === badI + 1 ? 'none' : '#e5484d'} stroke="#e5484d" /></g>; })}
      {s.on ? <Det x={22 + badI * 44 - 16} y={38} w={32} h={114} label={s.det} col={col(s)} below={false} /> : <Det x={6} y={38} w={308} h={114} label={s.det} col={C_OK} below={false} />}</g>;
  },
  /* continuous web or strip: paper, steel strip, film, fibre tow, coated sheet. o: { colour, defect: 'hole' | 'streak' | 'crease' | 'scratch' | 'spot' } */
  web(s) {
    const { colour = '#d9dde2', defect = 'spot' } = s.o; const x = 120 + (s.e.length * 13) % 120;
    const d = { hole: <ellipse cx={x} cy="96" rx="9" ry="6" fill="#1b1e22" />, streak: <rect x={x - 3} y="40" width="5" height="110" fill="#00000033" />, crease: <path d={`M${x - 30} 70 q30 30 60 50`} stroke="#00000055" strokeWidth="3" fill="none" />,
      scratch: <path d={`M${x - 26} 88 l52 14`} stroke="#ffffff" strokeWidth="1.6" />, spot: <circle cx={x} cy="96" r="6" fill="#5a4a2a" /> }[defect];
    return <g><rect width="320" height="180" fill="#20262c" /><rect x="0" y="40" width="320" height="110" fill={colour} />
      {Array.from({ length: 16 }).map((_, i) => <line key={i} x1={i * 20 + (s.e.length % 20)} y1="40" x2={i * 20 + (s.e.length % 20)} y2="150" stroke="#00000010" />)}
      {s.on && d}<text x="6" y="164" style={cam(7, C_DIM)}>CD 0 mm</text><text x="314" y="164" textAnchor="end" style={cam(7, C_DIM)}>CD {s.o.width || 3200} mm</text>
      {s.on ? <Det x={x - 22} y={74} w={44} h={44} label={s.det} col={col(s)} /> : <Det x={6} y={44} w={308} h={102} label={s.det} col={C_OK} below />}</g>;
  },
  /* people in a work zone: PPE, exclusion zone, man down. o: { zone: true, forklift: true } */
  ppe(s) {
    return <g><rect width="320" height="180" fill="#2a3036" /><rect x="0" y="130" width="320" height="50" fill="#3a4148" />
      {s.o.zone && <path d="M190 180 L230 120 L320 120 L320 180 Z" fill="#e5484d" opacity="0.18" stroke="#e5484d" strokeDasharray="5 3" />}
      <rect x="20" y="50" width="120" height="80" fill="#4a525a" /><rect x="30" y="60" width="40" height="30" fill="#5d666f" />
      {s.o.forklift && <g><rect x="232" y="118" width="46" height="26" rx="3" fill="#e8a317" /><rect x="268" y="96" width="4" height="48" fill="#58626c" /><circle cx="242" cy="146" r="6" fill="#1b1e22" /><circle cx="268" cy="146" r="6" fill="#1b1e22" /></g>}
      {person(166, 148, 1)}{person(s.on && s.o.zone ? 252 : 110, 150, 0.95, s.on && !s.o.zone ? '#3b4f63' : '#f5a524', s.on && !s.o.zone ? null : '#f5d90a')}
      <Det x={152} y={104} w={28} h={60} label="PPE OK 0.96" col={C_OK} size={6.5} />
      {s.on ? <Det x={(s.o.zone ? 252 : 110) - 16} y={104} w={32} h={60} label={s.det} col={col(s)} size={6.5} below /> : <Det x={94} y={104} w={32} h={60} label="PPE OK 0.94" col={C_OK} size={6.5} below />}</g>;
  },
  /* stack, flare or fire: smoke opacity and flame. o: { kind: 'stack' | 'flare' | 'fire' } */
  smoke(s) {
    const k = s.o.kind || 'stack'; const dark = s.on ? (s.bad ? 0.75 : 0.5) : 0.15;
    return <g><rect width="320" height="180" fill="#9fb4c8" /><rect x="0" y="150" width="320" height="30" fill="#5d666f" />
      {k === 'fire' ? <g><rect x="40" y="90" width="180" height="60" fill="#58626c" />{s.on && <g><path d="M110 92 q10 -30 20 0 q8 -22 16 0" fill="#ff8a3d" /><ellipse cx="130" cy="60" rx="50" ry="26" fill="#2a2f35" opacity="0.6" /></g>}</g>
        : <g><rect x="150" y="30" width="18" height="120" fill="#6b7580" />{k === 'flare' && <path d="M159 30 q-12 -14 0 -26 q12 12 0 26" fill={s.on ? '#ff8a3d' : '#ffd166'} />}
          {[0, 1, 2, 3].map(i => <ellipse key={i} cx={170 + i * 26} cy={22 - i * 3} rx={16 + i * 6} ry={10 + i * 2} fill="#30363d" opacity={dark * (1 - i * 0.18)} />)}</g>}
      {s.on ? <Det x={k === 'fire' ? 70 : 150} y={k === 'fire' ? 30 : 6} w={k === 'fire' ? 120 : 130} h={k === 'fire' ? 64 : 36} label={s.det} col={col(s)} below /> : <Det x={140} y={6} w={120} h={36} label={s.det} col={C_OK} below />}</g>;
  },
  /* analog gauges read by the camera. o: { names: [3], vals: [0…1 ×3] } */
  gauge(s) {
    const names = s.o.names || ['Pressure', 'Temperature', 'Level']; const vals = s.o.vals || [0.5, 0.6, 0.45];
    return <g><rect width="320" height="180" fill="#2b3138" />
      {names.map((n, i) => { const cx = 56 + i * 104, cy = 92; const f = s.on && i === 1 ? 0.92 : vals[i]; const a = (-220 + f * 260) * Math.PI / 180;
        return <g key={n}><circle cx={cx} cy={cy} r="38" fill="#e8e6df" stroke="#9aa3ad" strokeWidth="3" />
          <path d={`M${cx + 30 * Math.cos(40 * Math.PI / 180)} ${cy - 30 * Math.sin(40 * Math.PI / 180)} A30 30 0 0 1 ${cx + 30 * Math.cos(10 * Math.PI / 180)} ${cy + 30 * Math.sin(10 * Math.PI / 180)}`} stroke="#e5484d" strokeWidth="5" fill="none" />
          <line x1={cx} y1={cy} x2={cx + 28 * Math.cos(a)} y2={cy + 28 * Math.sin(a)} stroke="#c0392b" strokeWidth="2.5" /><circle cx={cx} cy={cy} r="3" fill="#333" />
          <text x={cx} y="32" textAnchor="middle" style={cam(7, C_DIM)}>{n}</text>
          <Det x={cx - 36} y={134} w={72} h={2} label={i === 1 ? (s.on ? s.det : `${s.o.read || 'in band'} 0.97`) : `in band 0.97`} col={i === 1 ? col(s) : C_OK} size={6.5} below /></g>; })}</g>;
  },
  /* box or drum label read by OCR. o: { text, bad } */
  label(s) {
    return <g><rect width="320" height="180" fill="#2a2f35" /><rect x="0" y="130" width="320" height="50" fill="#3a4148" />
      <rect x="70" y="30" width="180" height="104" rx="3" fill="#c9a26b" /><rect x="94" y="48" width="132" height="62" fill="#f7f7f2" />
      <text x="102" y="64" style={cam(8, '#222', 700)}>{s.o.text || 'LOT 2611-0412'}</text><text x="102" y="78" style={cam(7, '#444')}>{s.o.line2 || 'EXP 11/2028'}</text>
      {Array.from({ length: 26 }).map((_, i) => <rect key={i} x={102 + i * 4.6} y="86" width={i % 3 ? 2 : 3} height="16" fill={s.on && i > 18 ? '#bbb' : '#222'} />)}
      {s.on ? <Det x={94} y={48} w={132} h={62} label={s.det} col={col(s)} below /> : <Det x={94} y={48} w={132} h={62} label={s.det} col={C_OK} below />}</g>;
  },
  /* bulk material on a belt: ore, coal, clinker, chips, cathodes. o: { colour, tear } */
  belt(s) {
    const c = s.o.colour || '#5a5148';
    return <g><rect width="320" height="180" fill="#23282d" /><path d="M0 60 L320 60 L320 140 L0 140 Z" fill="#1b1e22" />
      {Array.from({ length: 70 }).map((_, i) => <circle key={i} cx={(i * 47 + s.e.length * 9) % 320} cy={74 + (i * 13) % 52} r={2 + (i % 4)} fill={c} opacity="0.9" />)}
      {s.on && (s.o.tear ? <path d="M180 64 l10 30 l-6 10 l12 34" stroke="#e8edf2" strokeWidth="2" fill="none" /> : <circle cx="200" cy="100" r="22" fill={c} stroke="#00000055" />)}
      <path d="M0 60 L320 60 M0 140 L320 140" stroke="#58626c" strokeWidth="3" />
      {s.on ? <Det x={170} y={66} w={60} h={70} label={s.det} col={col(s)} below /> : <Det x={6} y={64} w={308} h={74} label={s.det} col={C_OK} below />}</g>;
  },
  /* a leak or spill on a pipe or a floor. o: { fluid } */
  leak(s) {
    const fl = s.o.fluid || '#d9a441';
    return <g><rect width="320" height="180" fill="#20262c" /><rect x="0" y="140" width="320" height="40" fill="#3a4148" />
      <rect x="0" y="62" width="320" height="22" fill="#6b7580" /><rect x="150" y="56" width="26" height="34" fill="#58626c" /><circle cx="163" cy="50" r="10" fill="#7c8791" />
      {s.on && <g><path d="M164 90 q5 12 0 22 q-5 -10 0 -22" fill={fl} /><ellipse cx="166" cy="150" rx={s.bad ? 40 : 22} ry="6" fill={fl} opacity="0.7" /></g>}
      {s.on ? <Det x={138} y={54} w={54} h={102} label={s.det} col={col(s)} below={false} /> : <Det x={120} y={54} w={90} h={40} label={s.det} col={C_OK} below />}</g>;
  },
  /* burner or furnace flame seen through the peep hole. o: { colour } */
  flame(s) {
    return <g><rect width="320" height="180" fill="#120c08" /><circle cx="160" cy="90" r="78" fill="#2a1408" />
      <ellipse cx={s.on ? 150 : 160} cy="92" rx={s.on ? 62 : 44} ry={s.on ? 24 : 32} fill="#ff7a1a" opacity="0.85" /><ellipse cx={s.on ? 140 : 160} cy="92" rx={s.on ? 34 : 24} ry={s.on ? 12 : 18} fill="#ffd166" />
      {s.on && <ellipse cx="208" cy="80" rx="18" ry="8" fill="#5a3a20" opacity="0.8" />}
      {s.on ? <Det x={86} y={60} w={150} h={62} label={s.det} col={col(s)} below /> : <Det x={110} y={56} w={100} h={70} label={s.det} col={C_OK} below />}</g>;
  },
  /* metal pour or tap stream: ladle, launder, casting. o: { metal } */
  pour(s) {
    const m = s.o.metal === 'copper' ? '#ff9a3c' : s.o.metal === 'aluminium' ? '#ffd8a8' : '#ffb347';
    return <g><rect width="320" height="180" fill="#140f0c" /><path d="M40 40 h120 l-14 50 h-92 z" fill="#4a3a30" /><ellipse cx="100" cy="42" rx="60" ry="8" fill={m} />
      <path d={`M146 64 q30 10 ${s.on ? 46 : 40} 70`} stroke={m} strokeWidth={s.on ? 9 : 6} fill="none" /><rect x="170" y="134" width="120" height="30" fill="#3a2e28" /><rect x="176" y="134" width="108" height="8" fill={m} />
      {s.on && Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={196 + R('sp' + i) * 60} cy={110 + R('sq' + i) * 24} r="1.6" fill="#fff3c4" />)}
      {s.on ? <Det x={170} y={96} w={70} h={52} label={s.det} col={col(s)} /> : <Det x={150} y={60} w={80} h={84} label={s.det} col={C_OK} below={false} />}</g>;
  },
  /* car body panel: paint defect or panel gap. o: { colour, kind: 'paint' | 'gap' } */
  body(s) {
    const c = s.o.colour || '#c0392b';
    return <g><rect width="320" height="180" fill="#d8dde2" /><path d="M20 120 q20 -60 90 -66 h90 q50 4 90 40 v30 q-4 14 -20 16 h-230 q-20 0 -20 -20 z" fill={c} />
      <path d="M120 56 l-6 64 M200 58 l4 62" stroke="#00000044" strokeWidth={s.on && s.o.kind === 'gap' ? 3.2 : 1.6} />
      <circle cx="80" cy="140" r="18" fill="#1b1e22" /><circle cx="250" cy="140" r="18" fill="#1b1e22" /><rect x="128" y="64" width="66" height="26" rx="4" fill="#9fc4e0" opacity="0.7" />
      {s.on && s.o.kind !== 'gap' && <circle cx="230" cy="100" r="3" fill="#7a1c14" />}
      {s.on ? <Det x={s.o.kind === 'gap' ? 188 : 214} y={s.o.kind === 'gap' ? 54 : 84} w={34} h={s.o.kind === 'gap' ? 70 : 32} label={s.det} col={col(s)} below /> : <Det x={20} y={50} w={290} h={80} label={s.det} col={C_OK} below />}</g>;
  },
  /* vehicle at a gate or a weighbridge: number plate, tarpaulin, overload. */
  vehicle(s) {
    return <g><rect width="320" height="180" fill="#8fa3b5" /><rect x="0" y="140" width="320" height="40" fill="#4a525a" />
      <rect x="40" y="70" width="170" height="64" fill="#2f6fb0" /><rect x="210" y="86" width="60" height="48" rx="4" fill="#d9dde2" /><rect x="222" y="92" width="34" height="18" fill="#9fc4e0" />
      {s.on ? <path d="M40 70 q85 -24 170 0" fill="#7a6a50" /> : <rect x="40" y="62" width="170" height="10" fill="#3a5a3a" />}
      <circle cx="80" cy="138" r="12" fill="#1b1e22" /><circle cx="180" cy="138" r="12" fill="#1b1e22" /><circle cx="246" cy="138" r="12" fill="#1b1e22" />
      <rect x="236" y="116" width="34" height="10" fill="#f7f7f2" /><text x="238" y="124" style={cam(6, '#222', 700)}>GJ17 4471</text>
      {s.on ? <Det x={38} y={44} w={174} h={34} label={s.det} col={col(s)} /> : <Det x={232} y={112} w={42} h={18} label={s.det} col={C_OK} below />}</g>;
  },
  /* level in a hopper, silo or tank seen from above or the side. o: { colour } */
  level(s) {
    const lv = s.on ? (s.bad ? 30 : 46) : 78;
    return <g><rect width="320" height="180" fill="#262c32" /><path d="M90 24 h140 v100 l-40 40 h-60 l-40 -40 z" fill="#3b4148" stroke="#6b7580" />
      <path d={`M92 ${24 + (100 - lv)} h136 v${lv} l-40 38 h-56 l-40 -38 z`} fill={s.o.colour || '#7d6b5a'} />
      {s.on ? <Det x={92} y={24 + (100 - lv) - 8} w={136} h={16} label={s.det} col={col(s)} /> : <Det x={92} y={30} w={136} h={18} label={s.det} col={C_OK} below />}</g>;
  },
};

/** Run a scene for a camera from the live tag. */
function runScene(cm, read, e) {
  const r = cm.a ? read(cm.a, cm.t) : { v: null, st: 'good' };
  const st = cm.force || r.st; const bad = st === 'bad', warn = st === 'warn', on = bad || warn;
  const det = on ? (cm.det?.[0] || cm.bad) : (cm.det?.[1] || cm.good);
  const el = SCENES[cm.scene]({ bad, warn, on, v: r.v, o: cm.o || {}, e, det });
  const status = typeof cm.status === 'function' ? cm.status(r, read) : (cm.status || '').replace('{v}', r.v == null ? '—' : nf(r.v, Math.abs(r.v) >= 100 ? 0 : 1));
  return { st, el, chip: on ? cm.bad : cm.good, status, r };
}

function WallTile({ cm, x, y, w, h, tick, now }) {
  const m = useMimic(); const s = runScene(cm, m.read, `${cm.id}|${tick}`); const sh = h - 78; const kind = s.st === 'bad' ? 'bad' : s.st === 'warn' ? 'warn' : 'good';
  return <g onClick={() => cm.a && m.select(cm.a)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: s.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: s.st === 'bad' ? BAD : s.st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: s.st === 'good' ? 1 : 1.8 }} />
    <svg x={x + 6} y={y + 6} width={w - 12} height={sh} viewBox="0 0 320 180" preserveAspectRatio="none">{s.el}<Overlay w={320} id={cm.id} now={now} /></svg>
    <text x={x + 12} y={y + sh + 26} style={T(12.5, 700)}>{cm.title}</text>
    <Chip x={x + w - 12} y={y + sh + 13} anchor="end" label={s.chip} kind={kind} fill={kind !== 'good'} />
    <text x={x + 12} y={y + sh + 42} style={T(10.5, 400, MUT)}>{cm.loc}</text>
    <text x={x + 12} y={y + sh + 60} style={{ ...T(10.2, 400), ...NUM }}>{s.status.length > 74 ? s.status.slice(0, 73) + '…' : s.status}</text>
  </g>;
}

/** Camera wall with six tiles. */
export function makeWall({ title, note, cams }) {
  return function GenWall({ c }) {
    const app = useApp(); const tick = app.tick; const now = Date.now();
    return <Mimic c={c} w={1280} h={740} legend={false} note={note || 'one model server on site reads all cameras; every finding keeps a snapshot'}>
      <Title x={16} y={30}>{title}</Title>
      {cams.slice(0, 6).map((cm, i) => <WallTile key={cm.id + i} cm={cm} x={12 + (i % 3) * 422} y={44 + Math.floor(i / 3) * 344} w={412} h={336} tick={tick} now={now} />)}
    </Mimic>;
  };
}

/** One large camera with the defect log, live tiles, the decision and the open alert.
    spec: { title, cam, tiles: [[a, t, label, sub]], defects: [[name, countToday, limit?]], decision: [goodText, badText], stats: [[label, value]], event: ASSET-ID } */
export function makeInspect(spec) {
  return function GenInspect({ c }) {
    const app = useApp(); const tick = app.tick; const now = Date.now();
    return <Mimic c={c} w={1280} h={760} note={spec.note || 'the model runs on the line PC; each reject keeps its image for review'}>
      <Inner c={c} tick={tick} now={now} />
    </Mimic>;
  };
  function Inner({ c, tick, now }) {
    const m = useMimic(); const s = runScene(spec.cam, m.read, `${spec.cam.id}|${tick}`); const kind = s.st === 'bad' ? 'bad' : s.st === 'warn' ? 'warn' : 'good';
    const max = Math.max(...spec.defects.map(d => d[1]), 1);
    return <g>
      <Title x={16} y={30}>{spec.title}</Title>
      <rect x={12} y={44} width={780} height={474} rx="8" style={{ fill: 'var(--bg)', stroke: kind === 'bad' ? BAD : kind === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: kind === 'good' ? 1 : 2 }} />
      <svg x={20} y={52} width={764} height={430} viewBox="0 0 320 180" preserveAspectRatio="none">{s.el}<Overlay w={320} id={spec.cam.id} now={now} size={6} /></svg>
      <text x={24} y={504} style={T(12.5, 700)}>{spec.cam.title}</text><text x={250} y={504} style={T(10.5, 400, MUT)}>{spec.cam.loc}</text>
      <Chip x={782} y={491} anchor="end" label={s.chip} kind={kind} fill={kind !== 'good'} />
      <Panel x={804} y={44} w={464} h={250} title="Decision and live values" />
      <rect x={816} y={70} width={440} height={44} rx="6" style={{ fill: kind === 'good' ? 'var(--good-soft, rgba(47,158,91,.1))' : 'var(--bad-soft)', stroke: kind === 'good' ? '#2f9e5b' : BAD }} />
      <text x={828} y={88} style={T(10, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Decision</text>
      <text x={828} y={106} style={T(13, 700, kind === 'good' ? '#2f9e5b' : BAD)}>{kind === 'good' ? spec.decision[0] : spec.decision[1]}</text>
      {spec.tiles.slice(0, 4).map(([a, t, label, sub], i) => <LiveTile key={i} a={a} t={t} x={816 + (i % 2) * 224} y={124 + Math.floor(i / 2) * 82} w={216} h={72} label={label} sub={sub} />)}
      <Panel x={804} y={304} w={464} h={214} title={spec.defTitle || "Defects found today"} sub={spec.defSub || "by class · camera count"} />
      {spec.defects.slice(0, 7).map(([n, v, lim], i) => { const yy = 338 + i * 25; const over = lim != null && v > lim;
        return <g key={n}><text x={816} y={yy + 9} style={T(11)}>{n}</text><HBar x={1000} y={yy} w={190} h={10} f={v / max} col={over ? BAD : 'var(--brand)'} />
          <text x={1256} y={yy + 10} textAnchor="end" style={{ ...T(11, 700, over ? BAD : 'var(--m-text)'), ...NUM }}>{v}</text></g>; })}
      {(spec.stats || []).slice(0, 5).map(([l, v], i) => <Tile key={l} x={12 + i * 158} y={530} w={150} h={62} label={l} value={v[0]} unit={v[1] || ''} sub={v[2]} st={v[3] || 'good'} />)}
      <EventCard c={c} a={spec.event || spec.cam.a} x={804} y={530} w={464} h={210} n={70} />
      <Panel x={12} y={602} w={780} h={138} title="How the camera decides" />
      {(spec.how || []).slice(0, 4).map((l, i) => <text key={i} x={24} y={644 + i * 22} style={T(11.2)}>{`${i + 1}. ${l}`}</text>)}
    </g>;
  }
}
