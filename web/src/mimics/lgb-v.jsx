/* LGB vision-based quality: one overview of all stations and one board for each use case
   (chain assembly, O-ring seals, length and pitch, sprocket surface, fine blanked plates, kits and forgings).
   Each use case board has four tabs: Live (a drawn camera view that ticks), Rejects, Stations and How it works.
   Camera views are drawn SVG with fixed camera colours (dark, like a real camera). All values are demo values from analytics/lgb.js. */
import React, { useEffect, useState } from 'react';
import { Board, usePlant, useTabs, Steps, KV, Stats, Grid, Bar, Chart, Rows, Finding, Card, Tag, nf, CAM, DetBox, CamHud } from './lgb-ui.jsx';
import { PLANT, VISION, VISION_BY, stations as stations0, classSplit, rejHours, pitchRun, VISION_VALUE, rng } from '../shared/analytics/lgb.js';

const W = 720, H = 380;
/* Station ids as the plant model names them (VIS-ASM-01 for chain assembly). */
const stations = k => stations0(k).map(s => ({ ...s, ppm: s.parts ? (s.rej / s.parts) * 1e6 : s.ppm }));
const TZ = 'Asia/Kolkata';
const clock = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour12: false });
const hhmm = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour12: false, hour: '2-digit', minute: '2-digit' });
const sum = (l, k) => l.reduce((s, x) => s + x[k], 0);
const ppmOf = l => { const p = sum(l, 'parts'); return p ? (sum(l, 'rej') / p) * 1e6 : 0; };
const avg = (l, k) => (l.length ? sum(l, k) / l.length : 0);
const ppmSt = (v, warn) => (v >= 500 ? 'bad' : v >= 380 || warn ? 'warn' : '');

/** A counter that goes up every ms milliseconds while the board is open. */
function useTick(ms = 1500) {
  const [n, set] = useState(0);
  useEffect(() => { const id = setInterval(() => set(x => x + 1), ms); return () => clearInterval(id); }, [ms]);
  return n;
}
/** The frame of a given number: a reject class (about 3 frames in 10) or a pass. Same number, same frame. */
function frameOf(V, n) {
  const r = rng(`${V.key}-f${n}`), hit = r() < 0.3; let cls = null;
  if (hit) { let x = r() * 100; cls = V.classes.find(c => (x -= c[2]) < 0) || V.classes[0]; }
  return { n, cls: cls ? cls[0] : null, label: cls ? cls[1] : null, conf: nf(94.2 + r() * 5.4, 1), a: r(), b: r() };
}
const forced = (V, cls, n) => ({ ...frameOf(V, n), cls, label: V.classes.find(c => c[0] === cls)[1] });

/* ------------------------------------------------------------------ drawing parts ------------------------------------------------------------------ */
const Defs = () => <defs>
  <linearGradient id="lgbv-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d7dee6" /><stop offset=".45" stopColor="#97a3b0" /><stop offset="1" stopColor="#55606c" /></linearGradient>
  <linearGradient id="lgbv-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#aab5c1" /><stop offset=".5" stopColor="#7a8692" /><stop offset="1" stopColor="#4a5460" /></linearGradient>
  <linearGradient id="lgbv-inner" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6f7a86" /><stop offset="1" stopColor="#3d4651" /></linearGradient>
  <linearGradient id="lgbv-roller" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a434d" /><stop offset=".38" stopColor="#c3ccd5" /><stop offset=".55" stopColor="#eef2f5" /><stop offset="1" stopColor="#424b55" /></linearGradient>
  <radialGradient id="lgbv-sprk" cx=".42" cy=".36" r=".75"><stop offset="0" stopColor="#d3dae2" /><stop offset=".55" stopColor="#8d99a6" /><stop offset="1" stopColor="#4c5661" /></radialGradient>
  <radialGradient id="lgbv-hot" cx=".5" cy=".5" r=".6"><stop offset="0" stopColor="#fffbd1" /><stop offset=".3" stopColor="#ffd84a" /><stop offset=".55" stopColor="#f6751e" /><stop offset=".8" stopColor="#c8264f" /><stop offset="1" stopColor="#3b0a5c" /></radialGradient>
  <linearGradient id="lgbv-therm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#10002b" /><stop offset=".25" stopColor="#5a0a7a" /><stop offset=".5" stopColor="#c8264f" /><stop offset=".72" stopColor="#f6751e" /><stop offset=".9" stopColor="#ffd84a" /><stop offset="1" stopColor="#fffbd1" /></linearGradient>
  <linearGradient id="lgbv-forg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d747c" /><stop offset=".5" stopColor="#4a5058" /><stop offset="1" stopColor="#2c3036" /></linearGradient>
  <linearGradient id="lgbv-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#161b21" /><stop offset=".5" stopColor="#1f262e" /><stop offset="1" stopColor="#12161b" /></linearGradient>
  <radialGradient id="lgbv-vign" cx=".5" cy=".5" r=".72"><stop offset=".62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
</defs>;
const mono = (size, fill = CAM.txt, weight = 500) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono, monospace)' });
const Floor = ({ rails }) => <g><rect width={W} height={H} fill="url(#lgbv-floor)" />{Array.from({ length: 13 }, (_, i) => <line key={i} x1={i * 60} y1="0" x2={i * 60} y2={H} stroke="#232b34" />)}
  {rails && <><rect x="0" y={rails[0]} width={W} height="6" fill="#39424c" /><rect x="0" y={rails[1]} width={W} height="6" fill="#39424c" /></>}</g>;

/** Roller chain seen from above. Rollers between the inner plates, outer plates and pin heads on each side.
    def: { k: class, j: pin index } draws one defect. oring: O-rings between the inner and outer plates. */
function chainTop({ x0 = 0, p, y, s = 1, off = 0, def, oring }) {
  const n = Math.ceil(W / p) + 3, g = oring ? 8 * s : 0, xs = Array.from({ length: n }, (_, i) => x0 + (i - 1) * p - off);
  const rT = y - 44 * s, rB = y + 44 * s, iT = rT - 12 * s, iB = rB + 12 * s, oT = iT - g - 15 * s, oB = iB + g + 15 * s;
  const k = def?.k, j = def?.j, el = [];
  xs.forEach((x, i) => {   // rollers or bushes
    if (k === 'roller' && i === j) { el.push(<rect key={'b' + i} x={x - 12 * s} y={rT} width={24 * s} height={rB - rT} rx={3 * s} fill="#3a434d" stroke="#232a31" />); return; }
    el.push(<rect key={'r' + i} x={x - 17 * s} y={rT} width={34 * s} height={rB - rT} rx={5 * s} fill="url(#lgbv-roller)" stroke="#262d35" strokeWidth="1" />);
    if (k === 'bush' && i === j) el.push(<g key={'bg' + i}><rect x={x - 17 * s} y={rT} width={34 * s} height={rB - rT} rx={5 * s} fill="#2a3139" opacity=".55" /><line x1={x - 17 * s} y1={y - 8 * s} x2={x + 17 * s} y2={y + 6 * s} stroke="#1a1f25" strokeWidth={3 * s} /></g>);
  });
  const plate = (x1, x2, yy, hh, fill, key, extra) => <rect key={key} x={x1} y={yy} width={x2 - x1} height={hh} rx={6 * s} fill={fill} stroke="#2a323c" strokeWidth="1" {...extra} />;
  xs.forEach((x, i) => { if (i % 2 === 0 && i < n - 1) { el.push(plate(x - 22 * s, xs[i + 1] + 22 * s, iT, 12 * s, 'url(#lgbv-inner)', 'it' + i)); el.push(plate(x - 22 * s, xs[i + 1] + 22 * s, rB, 12 * s, 'url(#lgbv-inner)', 'ib' + i)); } });
  if (oring) xs.forEach((x, i) => [iT - g / 2, iB + g / 2].forEach((yy, side) => {
    const key = `o${i}${side}`, miss = k === 'miss' && i === j && side === 0;
    if (miss) { el.push(<rect key={key} x={x - 15 * s} y={yy - 3 * s} width={30 * s} height={6 * s} fill="#0b0e12" />); return; }
    if (k === 'cut' && i === j && side === 0) { el.push(<g key={key}><path d={`M${x - 14 * s} ${yy} Q${x - 7 * s} ${yy - 7 * s} ${x - 1 * s} ${yy - 4 * s}`} fill="none" stroke="#14171b" strokeWidth={5 * s} /><path d={`M${x + 3 * s} ${yy - 4 * s} Q${x + 9 * s} ${yy - 7 * s} ${x + 14 * s} ${yy}`} fill="none" stroke="#14171b" strokeWidth={5 * s} /><path d={`M${x - 14 * s} ${yy} Q${x} ${yy + 8 * s} ${x + 14 * s} ${yy}`} fill="none" stroke="#14171b" strokeWidth={5 * s} /></g>); return; }
    const ring = (dx, dy, rot, key2) => <g key={key2} transform={`rotate(${rot} ${x + dx} ${yy + dy})`}><ellipse cx={x + dx} cy={yy + dy} rx={14 * s} ry={4.2 * s} fill="none" stroke="#14171b" strokeWidth={5 * s} />
      {!(k === 'grease' && i === j && side === 0) && <path d={`M${x + dx - 9 * s} ${yy + dy - 3 * s} Q${x + dx} ${yy + dy - 6 * s} ${x + dx + 9 * s} ${yy + dy - 3 * s}`} fill="none" stroke="#5d6670" strokeWidth={1.4 * s} />}</g>;
    if (k === 'twist' && i === j && side === 0) el.push(ring(0, 0, 24, key));
    else if (k === 'double' && i === j && side === 0) { el.push(ring(-3 * s, -1.5 * s, 0, key + 'a')); el.push(ring(3 * s, 1.5 * s, 0, key + 'b')); }
    else el.push(ring(0, 0, 0, key));
  }));
  xs.forEach((x, i) => { if (i % 2 === 1 && i < n - 1) {
    if (!(k === 'plate' && i === j)) el.push(plate(x - 24 * s, xs[i + 1] + 24 * s, oT, 15 * s, 'url(#lgbv-plate)', 'ot' + i));
    el.push(plate(x - 24 * s, xs[i + 1] + 24 * s, iB + g, 15 * s, 'url(#lgbv-plate)', 'ob' + i));
    if (k === 'orient' && i === j) el.push(<path key={'n' + i} d={`M${xs[i + 1] + 24 * s} ${oT} l${-16 * s} 0 l${16 * s} ${9 * s} Z`} fill="#11151a" />);
  } });
  xs.forEach((x, i) => {   // pin heads on both sides
    if (k === 'pin' && i === j) { el.push(<g key={'p' + i}><ellipse cx={x} cy={oT + 7 * s} rx={7 * s} ry={4 * s} fill="#0b0e12" /><ellipse cx={x} cy={oB - 7 * s} rx={7 * s} ry={4 * s} fill="#0b0e12" /></g>); return; }
    const spread = !(k === 'rivet' && i === j);
    [[oT, -1], [oB, 1]].forEach(([yy, dir], side) => el.push(<g key={`h${i}${side}`}><rect x={x - 6 * s} y={dir < 0 ? yy - 9 * s : yy} width={12 * s} height={9 * s} fill="url(#lgbv-steel)" />
      <ellipse cx={x} cy={yy + dir * 9 * s} rx={(spread || side === 1 ? 10 : 6) * s} ry={(spread || side === 1 ? 4.6 : 3.4) * s} fill={spread || side === 1 ? '#c3ccd5' : '#7b8590'} stroke="#3b444e" strokeWidth=".8" /></g>));
  });
  return { el, xs, top: oT - 14 * s, bot: oB + 14 * s };
}
/** Teeth of a sprocket as one SVG path. */
function sprocketPath(cx, cy, N, ro, rr) {
  const st = (2 * Math.PI) / N, P = (a, r) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; let d = '';
  for (let i = 0; i < N; i++) { const a = i * st, a0 = a - st / 2, a1 = a - st * 0.17, a2 = a + st * 0.17, a3 = a + st / 2, mid = rr + (ro - rr) * 0.2;
    d += (i === 0 ? `M${P(a0, rr)}` : '') + ` Q${P(a0 + st * 0.14, mid)} ${P(a1, ro)} L${P(a2, ro)} Q${P(a3 - st * 0.14, mid)} ${P(a3, rr)}`; }
  return d + 'Z';
}
function Sprocket({ cx, cy, N, ro, holes = 5, rot = 0, band = true }) {
  const rr = ro * 0.9;
  return <g transform={`rotate(${rot} ${cx} ${cy})`}>
    <path d={sprocketPath(cx, cy, N, ro, rr)} fill="url(#lgbv-sprk)" stroke="#2a323c" strokeWidth="1.2" />
    {band && <circle cx={cx} cy={cy} r={rr - ro * 0.04} fill="none" stroke="#9fb0c8" strokeOpacity=".22" strokeWidth={ro * 0.08} />}
    <circle cx={cx} cy={cy} r={ro * 0.72} fill="none" stroke="#3b444e" strokeWidth="1.2" />
    {Array.from({ length: holes }, (_, i) => { const a = (i * 2 * Math.PI) / holes; return <ellipse key={i} cx={cx + ro * 0.47 * Math.cos(a)} cy={cy + ro * 0.47 * Math.sin(a)} rx={ro * 0.13} ry={ro * 0.11} transform={`rotate(${(a * 180) / Math.PI} ${cx + ro * 0.47 * Math.cos(a)} ${cy + ro * 0.47 * Math.sin(a)})`} fill="#101419" stroke="#3b444e" />; })}
    <circle cx={cx} cy={cy} r={ro * 0.2} fill="#0d1117" stroke="#5b6672" strokeWidth="1.5" /><rect x={cx - ro * 0.04} y={cy - ro * 0.24} width={ro * 0.08} height={ro * 0.06} fill="#0d1117" />
  </g>;
}
const Txt = ({ x, y, children, size = 10.5, fill = CAM.dim, weight = 500, anchor = 'start' }) => <text x={x} y={y} textAnchor={anchor} style={mono(size, fill, weight)}>{children}</text>;

/* ------------------------------------------------------------------ the seven camera scenes ------------------------------------------------------------------ */
/* Each scene returns { el, box: [x, y, w, h] of the defect (or null), ok: [[x, y, w, h, label]] boxes of the checks that pass }. */
const SCENES = {
  assembly: f => {
    const p = 86, off = (f.n * 29) % p, j = Math.round((340 + off + p) / p); const jj = f.cls === 'plate' || f.cls === 'orient' ? (j % 2 ? j : j + 1) : j;
    const c = chainTop({ p, y: 196, s: 1, off, def: f.cls ? { k: f.cls, j: jj } : null });
    const x = c.xs[jj] ?? 360, wide = f.cls === 'plate' || f.cls === 'orient';
    return { el: <g><Floor rails={[c.top - 10, c.bot + 4]} />{c.el}<Txt x={14} y={42}>TOP CAMERA · 1,400 links/min · 2 µs strobe</Txt><Txt x={14} y={58}>link {nf(84210 + f.n * 3, 0)}</Txt></g>,
      box: f.cls ? (wide ? [x - 30, c.top + 2, p + 60, 34] : [x - 26, c.top + 2, 52, c.bot - c.top - 4]) : null,
      ok: f.cls ? [] : [[c.xs[j] - 26, c.top + 2, 52, c.bot - c.top - 4, 'link OK']] };
  },
  seal: f => {
    const p = 150, s = 1.55, off = (f.n * 37) % p, j = Math.round((330 + off + p) / p);
    const c = chainTop({ p, y: 205, s, off, def: f.cls ? { k: f.cls, j } : null, oring: true });
    const x = c.xs[j] ?? 360, yy = 205 - 44 * s - 12 * s - 4 * s;
    return { el: <g><Floor />{c.el}<Txt x={14} y={42}>SEAL CAMERA · ring light 45° · 900 links/min</Txt><Txt x={14} y={58}>O-rings per link 4 · found {f.cls === 'miss' ? 3 : f.cls === 'double' ? 5 : 4}</Txt></g>,
      box: f.cls ? [x - 30, yy - 18, 60, 30] : null, ok: f.cls ? [] : [[x - 30, yy - 18, 60, 30, 'seal OK']] };
  },
  pitch: f => {
    const p = 54, off = (f.n * 13) % p, c = chainTop({ p, y: 150, s: 0.62, off }); const dev = f.cls === 'long' ? 0.38 : f.cls === 'short' ? -0.34 : nf(0.04 + f.a * 0.16, 2) * 1;
    const j = 6, var1 = f.cls === 'var';
    return { el: <g><Floor />
      <rect x="0" y="134" width="22" height="34" fill="#39424c" /><rect x={W - 22} y="134" width="22" height="34" fill="#39424c" /><Txt x={14} y={46} size={9}>PRE-LOAD 180 N</Txt>
      {c.el}
      <line x1="0" y1="262" x2={W} y2="262" stroke="#5b6672" />{Array.from({ length: 73 }, (_, i) => <line key={i} x1={i * 10} y1="262" x2={i * 10} y2={i % 5 ? 268 : 274} stroke="#5b6672" />)}
      {c.xs.slice(1, 12).map((x, i) => <g key={i}><line x1={x} y1="196" x2={x} y2="256" stroke={var1 && i + 1 === j ? CAM.bad : '#3ddc8466'} strokeDasharray="3 3" />{i < 10 && <Txt x={x + p / 2} y={250} size={9} anchor="middle" fill={var1 && i + 1 === j ? CAM.bad : CAM.dim}>{var1 && i + 1 === j ? '12.79' : nf(12.7 + ((i * 7 + f.n) % 5 - 2) * 0.004, 3)}</Txt>}</g>)}
      <rect x="430" y="290" width="276" height="74" rx="6" fill="rgba(0,0,0,.5)" stroke="#2a323c" />
      <Txt x={442} y={310} size={10}>LENGTH OVER 100 LINKS</Txt>
      <Txt x={442} y={336} size={18} weight={700} fill={Math.abs(dev) > 0.3 ? CAM.bad : CAM.ok}>{dev > 0 ? '+' : ''}{nf(dev, 2)} mm</Txt>
      <Txt x={442} y={354} size={9.5}>limit ±0.30 mm · spread {var1 ? 64 : 18 + (f.n % 9)} µm (limit 40)</Txt>
      <Txt x={14} y={300}>PITCH 12.70 mm · 428H · 118 links</Txt><Txt x={14} y={316}>2 line cameras · 5 µm a pixel</Txt></g>,
      box: f.cls ? (var1 ? [c.xs[j] - 4, 120, p + 8, 140] : [430, 290, 276, 74]) : null, ok: f.cls ? [] : [[430, 290, 276, 74, 'length OK']] };
  },
  sprocket: f => {
    const cx = 290, cy = 200, ro = 158, N = 42, rot = (f.n * 17) % 360, th = f.a * Math.PI * 2, pt = (r, a = th) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const k = f.cls; let mark = null, box = null;
    if (k === 'burr') { const [x, y] = pt(ro + 2); mark = <circle cx={x} cy={y} r="4" fill="#f3f6f9" />; box = [x - 18, y - 18, 36, 36]; }
    if (k === 'dent') { const [x, y] = pt(ro * 0.62); mark = <ellipse cx={x} cy={y} rx="11" ry="7" fill="#262d35" opacity=".85" />; box = [x - 22, y - 18, 44, 36]; }
    if (k === 'crack') { const [x, y] = pt(ro * 0.9); mark = <path d={`M${x} ${y} l-6 8 l5 4 l-7 10`} stroke="#0b0e12" strokeWidth="2" fill="none" />; box = [x - 22, y - 8, 36, 40]; }
    if (k === 'profile') { const [x, y] = pt(ro * 0.96); mark = <circle cx={x} cy={y} r="9" fill="url(#lgbv-sprk)" stroke="#2a323c" />; box = [x - 22, y - 22, 44, 44]; }
    if (k === 'scale') { const [x, y] = pt(ro * 0.8); mark = <ellipse cx={x} cy={y} rx="30" ry="18" fill="#7a5530" opacity=".55" />; box = [x - 36, y - 24, 72, 48]; }
    if (k === 'count') box = [cx - ro - 8, cy - ro - 8, 2 * ro + 16, 2 * ro + 16];
    return { el: <g><Floor />
      <Sprocket cx={cx} cy={cy} N={k === 'count' ? 41 : N} ro={ro} rot={rot} />{mark}
      <rect x="490" y="48" width="216" height="130" rx="6" fill="rgba(0,0,0,.45)" stroke="#2a323c" />
      <Txt x={502} y={68} size={10}>REAR SPROCKET 428 · 42T</Txt>
      <Txt x={502} y={90} fill={k === 'count' ? CAM.bad : CAM.txt}>teeth {k === 'count' ? 41 : 42} / 42</Txt>
      <Txt x={502} y={108} fill={CAM.txt}>bore Ø {nf(30.01 + f.b * 0.02, 2)} mm</Txt>
      <Txt x={502} y={126} fill={k === 'profile' ? CAM.bad : CAM.txt}>tooth form {k === 'profile' ? '0.21' : nf(0.03 + f.b * 0.05, 2)} mm</Txt>
      <Txt x={502} y={144} fill={k === 'scale' ? CAM.warn : CAM.txt}>hardened band {k === 'scale' ? 'scale' : 'even'}</Txt>
      <Txt x={502} y={162} size={9.5}>3 cameras · face, teeth and bore</Txt></g>, box, ok: k ? [] : [[cx - ro - 8, cy - ro - 8, 2 * ro + 16, 2 * ro + 16, 'sprocket OK']] };
  },
  blanking: f => {
    const k = f.cls, hx = k === 'hole' ? 7 : 0;
    const shape = 'M200 116 Q330 152 460 116 A74 74 0 0 1 460 264 Q330 228 200 264 A74 74 0 0 1 200 116 Z';
    let mark = null, box = null;
    if (k === 'burr') { mark = <path d="M300 238 l6 7 l6 -6 l6 7 l6 -6" stroke="#eef2f5" strokeWidth="2" fill="none" />; box = [290, 224, 50, 32]; }
    if (k === 'crack') { mark = <path d="M520 172 l-12 4 l9 6 l-14 6" stroke="#0b0e12" strokeWidth="2.4" fill="none" />; box = [488, 160, 44, 40]; }
    if (k === 'hole') box = [460 + hx - 36, 154, 72, 72];
    if (k === 'dieroll' || k === 'shear') box = [548, 96, 158, 186];
    const dr = k === 'dieroll' ? 18 : 9, sh = k === 'shear' ? 54 : 92;
    return { el: <g><Floor />
      <path d={shape} fill="url(#lgbv-steel)" stroke="#2a323c" strokeWidth="1.5" />
      <circle cx="200" cy="190" r="27" fill="#0d1117" stroke="#5b6672" strokeWidth="2" /><circle cx={460 + hx} cy="190" r="27" fill="#0d1117" stroke="#5b6672" strokeWidth="2" />{mark}
      <Txt x={200} y={300} anchor="middle">pitch {k === 'hole' ? '260.68' : nf(259.98 + f.b * 0.04, 2)} mm</Txt><line x1="200" y1="286" x2={460 + hx} y2="286" stroke="#5b6672" />
      <g transform="translate(560 108)"><rect x="-12" y="-12" width="158" height="186" rx="6" fill="rgba(0,0,0,.45)" stroke="#2a323c" />
        <Txt x={0} y={4} size={9.5}>EDGE PROFILE · 4.0 mm</Txt>
        <path d={`M20 ${16 + dr} Q20 16 ${20 + dr} 16 L60 16 L60 136 L20 136 Z`} fill="#5b6672" />
        <rect x="20" y={16 + dr} width="40" height={(sh / 100) * (120 - dr)} fill="#c9d3dd" />
        <path d={`M20 136 l0 ${k === 'burr' ? 12 : 4} l4 -${k === 'burr' ? 12 : 4} Z`} fill="#eef2f5" />
        <Txt x={70} y={30} size={9} fill={k === 'dieroll' ? CAM.bad : CAM.txt}>die roll {k === 'dieroll' ? '0.71' : '0.38'}</Txt>
        <Txt x={70} y={80} size={9} fill={k === 'shear' ? CAM.bad : CAM.txt}>shear {sh} %</Txt>
        <Txt x={70} y={130} size={9} fill={k === 'burr' ? CAM.bad : CAM.txt}>burr {k === 'burr' ? '0.09' : '0.02'}</Txt></g>
      <Txt x={14} y={42}>PLATE CAMERA · FB-07 · 240 plates/min</Txt></g>,
      box, ok: k ? [] : [[120, 104, 420, 172, 'plate OK']] };
  },
  kit: f => {
    const k = f.cls, kit = 4410 + f.n;
    return { el: <g><Floor />
      <rect x="40" y="44" width="640" height="300" rx="6" fill="#3b3024" stroke="#594836" strokeWidth="2" /><rect x="52" y="56" width="616" height="276" rx="4" fill="#2c241b" />
      <rect x="76" y="86" width="260" height="210" rx="70" fill="none" stroke="#7d8894" strokeWidth="18" /><rect x="76" y="86" width="260" height="210" rx="70" fill="none" stroke="#2a323c" strokeWidth="10" strokeDasharray="6 7" />
      <Txt x={206} y={196} anchor="middle" size={10}>chain 428H · 118 L</Txt>
      <Sprocket cx={470} cy={170} N={k === 'teeth' ? 39 : 42} ro={92} />
      {k === 'missing' ? <circle cx="606" cy="120" r="40" fill="none" stroke="#7d8894" strokeDasharray="5 5" /> : <Sprocket cx={606} cy={120} N={14} ro={38} holes={0} band={false} />}
      <rect x="500" y="262" width="160" height="62" rx="3" fill="#d9dee3" />
      <text x="510" y="280" style={mono(9.5, '#111', 700)}>ROLON 428H KIT</text>
      <text x="510" y="294" style={mono(9, k === 'label' ? '#b3261e' : '#111', 600)}>P/N {k === 'label' ? '07-428-39-14' : '07-428-42-14'}</text>
      <text x="510" y="307" style={{ ...mono(9, '#111', 600), opacity: k === 'mrp' ? 0.25 : 1 }}>MRP ₹1,845.00</text>
      <text x="510" y="319" style={mono(9, '#111', 600)}>MFD 11/2026</text>
      <Txt x={14} y={30} size={10}>KIT KT-{kit} · ORDER SO 4410-{(f.n % 90) + 10}</Txt></g>,
      box: k === 'teeth' ? [370, 70, 200, 200] : k === 'missing' ? [560, 74, 92, 92] : k === 'label' ? [505, 284, 150, 14] : k === 'mrp' ? [505, 297, 150, 14] : null,
      ok: k ? [] : [[505, 266, 150, 56, 'OCR 0.99']] };
  },
  forging: f => {
    const k = f.cls, cx = 270, cy = 200; let mark = null, box = null;
    if (k === 'lap') { mark = <path d={`M${cx + 60} ${cy - 92} q30 20 54 10`} stroke="#1b1f24" strokeWidth="3" fill="none" />; box = [cx + 50, cy - 112, 76, 44]; }
    if (k === 'crack') { mark = <path d={`M${cx - 110} ${cy + 30} l14 -6 l-8 -8 l16 -6`} stroke="#0b0e12" strokeWidth="2.4" fill="none" />; box = [cx - 120, cy + 4, 52, 40]; }
    if (k === 'under') { mark = <path d={`M${cx + 96} ${cy + 70} a128 128 0 0 1 -40 46 l-14 -22 Z`} fill="#141a20" />; box = [cx + 30, cy + 56, 80, 70]; }
    if (k === 'scale') { mark = <g>{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={cx - 40 + (i % 5) * 12 + (i * 7) % 5} cy={cy + 48 + Math.floor(i / 5) * 10} r="2.2" fill="#15191e" />)}</g>; box = [cx - 50, cy + 36, 74, 44]; }
    if (k === 'dim') box = [cx - 140, cy - 140, 280, 280];
    return { el: <g><Floor />
      <circle cx={cx} cy={cy} r="128" fill="url(#lgbv-forg)" stroke="#20252b" strokeWidth="2" /><circle cx={cx} cy={cy} r="128" fill="none" stroke="#7d8894" strokeOpacity=".35" strokeDasharray="4 6" />
      {[0, 1, 2, 3].map(i => { const a = (i * Math.PI) / 2 + Math.PI / 4; return <circle key={i} cx={cx + 88 * Math.cos(a)} cy={cy + 88 * Math.sin(a)} r="17" fill="#15191e" stroke="#5b6672" />; })}
      <circle cx={cx} cy={cy} r="54" fill="#5b636c" stroke="#2a323c" strokeWidth="2" /><circle cx={cx} cy={cy} r="26" fill="#0d1117" />{mark}
      <rect x="470" y="46" width="236" height="160" rx="6" fill="rgba(0,0,0,.5)" stroke="#2a323c" />
      <Txt x={482} y={64} size={9.5}>THERMAL · AT THE PRESS</Txt>
      <circle cx="560" cy="132" r="52" fill="url(#lgbv-hot)" opacity={k === 'scale' || k === 'lap' ? 1 : 0.86} />
      <rect x="664" y="80" width="10" height="110" fill="url(#lgbv-therm)" /><Txt x={660} y={78} size={8.5} anchor="end">1,250</Txt><Txt x={660} y={196} size={8.5} anchor="end">800</Txt>
      <Txt x={482} y={196} size={11} weight={700} fill={k === 'scale' || k === 'lap' ? CAM.warn : CAM.txt}>{k === 'scale' || k === 'lap' ? '1,142' : nf(1062 + f.b * 30, 0)} °C</Txt>
      <rect x="470" y="222" width="236" height="104" rx="6" fill="rgba(0,0,0,.45)" stroke="#2a323c" />
      <Txt x={482} y={242} size={9.5}>FLANGE YOKE · 2.6 kg</Txt>
      <Txt x={482} y={262} fill={k === 'dim' ? CAM.bad : CAM.txt}>Ø {k === 'dim' ? '241.8' : nf(240.1 + f.b * 0.4, 1)} · spec 240 ±1.0</Txt>
      <Txt x={482} y={280} fill={CAM.txt}>height {nf(36.2 + f.a * 0.3, 1)} · spec 36.5 ±0.6</Txt>
      <Txt x={482} y={298} fill={k === 'under' ? CAM.bad : CAM.txt}>fill {k === 'under' ? '96.1' : '100'} %</Txt>
      <Txt x={14} y={42}>FORGING CELL 3 · after trimming · 9 parts/min</Txt></g>, box, ok: k ? [] : [[cx - 140, cy - 140, 280, 280, 'forging OK']] };
  },
};
const STATION_TEXT = { assembly: 'assembly line 3', seal: 'assembly line 3 · seals', pitch: 'pre-load and gauge', sprocket: 'sprocket line 1', blanking: 'press FB-07', kit: 'kit packing', forging: 'forging cell 3' };

/** One camera view: the scene, the boxes and the text overlay of the camera. small: no overlay (tiles). */
function Frame({ V, f, st, small }) {
  const s = SCENES[V.key](f), ok = !f.cls;
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', width: '100%', background: CAM.bg, borderRadius: 8 }} role="img" aria-label={`${V.name} camera`}>
    <Defs />{s.el}
    {s.box && <DetBox x={s.box[0]} y={s.box[1]} w={s.box[2]} h={s.box[3]} label={`${f.label} ${f.conf}`} col={CAM.bad} />}
    {!small && s.ok.map(([x, y, w, h, l], i) => <DetBox key={i} x={x} y={y} w={w} h={h} label={l} col={CAM.ok} />)}
    <rect width={W} height={H} fill="url(#lgbv-vign)" pointerEvents="none" />
    {!small && <CamHud w={W} h={H} station={`${st.id} · ${st.pname} · ${STATION_TEXT[V.key]}`} verdict={ok ? `PASS · ${V.unit === 'links' ? 'link' : V.unit.replace(/s$/, '')} ${f.n + 1024}` : `REJECT · ${f.label} · to the reject gate`} ok={ok} fps={V.rate > 100 ? 120 : 30} conf={f.conf} />}
  </svg>;
}
/** Close crop of a reject for the gallery. */
function Thumb({ V, f }) {
  const s = SCENES[V.key](f), b = s.box || [260, 120, 200, 140], pad = 40, vw = Math.max(b[2] + pad * 2, 160), vh = vw * 0.62, x = b[0] + b[2] / 2 - vw / 2, y = b[1] + b[3] / 2 - vh / 2;
  return <svg viewBox={`${x} ${y} ${vw} ${vh}`} style={{ display: 'block', width: '100%', background: CAM.bg }}><Defs />{s.el}<rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} fill="none" stroke={CAM.bad} strokeWidth="2.5" rx="2" /></svg>;
}

/* ------------------------------------------------------------------ board parts ------------------------------------------------------------------ */
const TABS = [{ id: 'live', label: 'Live' }, { id: 'rej', label: 'Rejects' }, { id: 'st', label: 'Stations' }, { id: 'how', label: 'How it works' }];
const HOW = {
  assembly: { cam: '2 line cameras, top and side · strobe 2 µs', model: 'Detects pin, roller, bush, plates and rivet head of each link', gate: 'Marks the link with paint and stops the reel at the cut', data: 'Link number, class and image to MES. A repeat class opens a QM notification in SAP.' },
  seal: { cam: '1 area camera · ring light at 45° for black rubber', model: 'Finds each O-ring between the plates and grades its shape', gate: 'Marks the link. The chain is not cut to length until it is fixed', data: 'Seal count of each link to MES. A rise sends the feeder alarm.' },
  pitch: { cam: '2 line cameras · 5 µm a pixel · chain under 180 N', model: 'Finds each pin centre and measures every pitch and the total length', gate: 'A chain over the limit goes to the hold bin', data: 'Length and pitch of each chain to MES and the certificate.' },
  sprocket: { cam: '3 cameras · face, teeth and bore · dome light', model: 'Finds burrs, dents, cracks, form errors and colour of the hardened band', gate: 'Pusher moves the part to the reject chute', data: 'Part number, class and image to MES. Crack rejects link to the induction values.' },
  blanking: { cam: '1 top camera and 1 edge camera · back light', model: 'Measures hole pitch and the edge: die roll, clean shear and burr', gate: 'Air jet moves the plate to the reject bin', data: 'Edge values each 1,000 strokes to the die life record.' },
  kit: { cam: '1 top camera over the open kit box', model: 'Counts the sprocket teeth, finds each item and reads the label with OCR', gate: 'The box does not close until the kit is right', data: 'Kit number, contents and label text to SAP for the dispatch.' },
  forging: { cam: '1 area camera and 1 thermal camera after trimming', model: 'Finds laps, cracks, underfill and scale, and measures the size', gate: 'The robot puts the part in the red bin', data: 'Part, class, temperature and image to MES, linked to the billet heater values.' },
};
const FINDING = {
  assembly: { lines: ['Rivet heads not spread rose at Mysuru line 2 after the punch change at 10:40.', 'Riveting force is 6 % lower since the change. The punch height was not reset.'], facts: [['Rivet rejects, last 4 h', '+82 %', 'bad'], ['Riveting force', '17.5 kN · set 18.6'], ['Links held', '0 · each link checked']], actions: ['Reset the punch height', 'Add the check to the punch change SOP'] },
  seal: { lines: ['Missing O-rings rose from 260 to 640 ppm on Annur assembly line 3 in 5 hours.', 'Feeder bowl 2 is short of rings: the track runs half empty. 82 % of the rejects are at the station fed by bowl 2.'], facts: [['Missing seal share', '61 % of seal rejects', 'bad'], ['Bowl 2 level', 'Low since 09:40', 'warn'], ['Escapes to the customer', '0 · each link checked']], actions: ['Refill bowl 2 and add a low-level alarm', 'Check Mysuru line 2 feeder'] },
  pitch: { lines: ['Length error drifts up over the last 20 chains at Annur: now +0.22 mm against ±0.30 mm.', 'The pre-load stretch roller is worn. At this rate the limit is reached in about 30 chains.'], facts: [['Mean length error', '+0.22 mm', 'warn'], ['Chains held today', '3'], ['Manual gauge checks saved', '1,860 h a year']], actions: ['Change the stretch roller in the next break', 'Hold chains over +0.25 mm for a check'] },
  sprocket: { lines: ['Cracks at the tooth root rose at Vallam Vadagal after 11:20.', 'They come from IH-04: quench water flow was low for 14 minutes before the trip. Parts of that window are on hold.'], facts: [['Crack rejects, last 3 h', '3.1 times normal', 'bad'], ['IH-04 quench flow', '14.6 L/min · limit 16', 'bad'], ['Parts on hold', '1,240']], actions: ['Clean the IH-04 strainer and restart', 'Send the held parts for crack test'] },
  blanking: { lines: ['Burr height rises on press FB-07 at Pongalur: 0.06 mm now against 0.10 mm limit.', 'The die has made 1,86,000 strokes since the regrind. At this rate the limit is reached in 2 shifts.'], facts: [['Burr height trend', '+0.01 mm a shift', 'warn'], ['Strokes since regrind', '1,86,000'], ['Die regrind due', 'Shift B tomorrow']], actions: ['Plan the die regrind', 'Raise the sample check to 1 in 500'] },
  kit: { lines: ['Rear sprockets with 39 teeth reached 42T kits at Bawal after 14:10.', 'Bin 7 was refilled from a mixed pallet. The camera stopped 31 kits before they closed.'], facts: [['Wrong kits stopped', '31', 'bad'], ['Kits that reached a dealer', '0'], ['Source', 'Bin 7 · pallet P-2281']], actions: ['Quarantine pallet P-2281', 'Scan the part mark at each refill'] },
  forging: { lines: ['Scale pits and laps rose on forging cell 3 at LGB Forge since the morning.', 'Billets leave BH-03 at 1,248 °C against 1,180 °C set: the control pyrometer lens is dirty and reads low.'], facts: [['Scale and lap rejects', '+64 %', 'bad'], ['Billet exit', '1,248 °C · set 1,180', 'warn'], ['Heater energy', '+6 %']], actions: ['Clean the pyrometer lens', 'Trim the heater power to the set'] },
};
const PART = { assembly: 'Link', seal: 'Link', pitch: 'Chain', sprocket: 'Part', blanking: 'Plate', kit: 'Kit', forging: 'Forging' };

/* Root cause and recommendation of each reject class: [root cause, evidence from the plant tags, [recommendations]].
   The Live tab shows the one of the last reject as soon as the camera finds a fault. */
const RCA = {
  assembly: {
    pin: ['The pin feeder track is jammed. Pins come late to the riveting press.', 'Pin chute sensor · 4 misses in the last 10 min', ['Clear the pin feeder track', 'Check the pin chute sensor']],
    roller: ['The roller feeder bowl runs low. A roller drops before the press closes.', 'Roller bowl level · 22 % · alarm at 25 %', ['Refill the roller bowl', 'Check the escapement gate']],
    bush: ['The bush press guide is worn. Bushes go in off centre.', 'Bush press force · 9 % spread · normal 3 %', ['Change the bush press guide', 'Check the press alignment']],
    plate: ['The plate magazine feeds two plates or none.', 'Double-plate sensor · 3 trips this shift', ['Clean the plate magazine', 'Test the double-plate sensor']],
    orient: ['The plate magazine was reloaded with plates upside down after the refill at 12:10.', 'Rejects start 2 min after the magazine refill', ['Empty and reload the magazine, mark up', 'Add a poka-yoke pin to the magazine']],
    rivet: ['The punch height was not reset after the punch change at 10:40. The riveting force is 6 % low.', 'Riveting force · 17.5 kN · set 18.6 kN', ['Reset the punch height to 18.6 kN', 'Add the check to the punch change SOP']],
  },
  seal: {
    miss: ['Feeder bowl 2 is short of O-rings. The track runs half empty since 09:40.', 'Bowl 2 level · low since 09:40 · 82 % of seal rejects at its station', ['Refill bowl 2', 'Add a low-level alarm on bowl 2']],
    cut: ['The seal insert tool has a sharp edge. It nicks the ring as it goes over the pin.', 'Cut rings only at insert finger 3 · ring lot R-0917 is good', ['Polish or change insert finger 3', 'Check 20 rings of lot R-0917']],
    twist: ['Insert finger 2 is out of line. The ring goes over the pin at an angle.', 'Finger 2 position · 0.12 mm off · limit 0.05 mm', ['Align insert finger 2', 'Run 50 links and check the seal camera']],
    double: ['The ring escapement gap is too wide. Two rings drop at a time.', 'Escapement gap · 3.4 mm · set 2.1 mm', ['Reset the escapement gap to 2.1 mm', 'Check the gap at each changeover']],
    grease: ['The grease nozzle is partly blocked. The grease pressure is low.', 'Grease pressure · 2.6 bar · set 4.0 bar', ['Clean the grease nozzle', 'Check the grease pump pressure']],
  },
  pitch: {
    long: ['The pre-load stretch roller is worn. The chain is stretched more than the set.', 'Length error trend · +0.01 mm a chain over the last 20 chains', ['Change the stretch roller in the next break', 'Hold chains over +0.25 mm for a check']],
    short: ['Bushes from lot B-4471 are on the low side of the outside diameter.', 'Bush OD · 6.968 mm · nominal 6.985 mm', ['Hold bush lot B-4471', 'Check the press fit depth']],
    var: ['One link has a pin hole out of position. The plate came from a worn plate punch.', 'Pitch spread · 64 µm · limit 40 µm', ['Cut out the link and gauge the chain again', 'Check the plate punch at Pongalur FB-07']],
  },
  sprocket: {
    burr: ['The hob on HB-11 is worn. It has used 92 % of its tool life.', 'Hob strokes · 9,200 of 10,000 · spindle load +7 %', ['Change the hob on HB-11', 'Check the deburr brush pressure']],
    dent: ['Parts hit each other in the transfer chute after the hobber.', 'Dents only on the face that lands first in the chute', ['Fit a nylon liner in the chute', 'Lower the drop height']],
    crack: ['IH-04 quench water flow was low for 14 minutes before the trip. The teeth cooled too fast at the root.', 'IH-04 quench flow · 14.6 L/min · limit 16 L/min', ['Clean the IH-04 strainer and restart', 'Send the held parts for a crack test']],
    profile: ['The hob was set with an offset after the tool change.', 'Tooth form error · 0.21 mm · limit 0.10 mm', ['Set the hob again with the master gear', 'Check the first 5 parts on the gear tester']],
    scale: ['IH-04 power is high and the quench is late. The hardened band is over-heated.', 'IH-04 power · 108 % of recipe · quench delay 0.6 s', ['Check the IH-04 recipe and coil gap', 'Send 3 parts for a hardness check']],
    count: ['A 41-teeth blank came in from a mixed bin at the hobber.', 'Blank bin 4 · mixed part numbers found', ['Quarantine blank bin 4', 'Scan the part mark at each loading']],
  },
  blanking: {
    burr: ['The die cutting edge is worn. It has made 1,86,000 strokes since the regrind.', 'Burr height · 0.06 mm · rises 0.01 mm a shift · limit 0.10 mm', ['Plan the die regrind for shift B', 'Raise the sample check to 1 in 500']],
    dieroll: ['The vee-ring force is low. The counter pressure fell by 8 %.', 'Vee-ring pressure · 184 bar · set 200 bar', ['Check the vee-ring pressure valve', 'Reset the counter pressure to the set']],
    shear: ['The die clearance grew with wear and the strip oil is low.', 'Strip oil flow · 62 % of set', ['Check the strip oil spray', 'Plan the die regrind']],
    hole: ['The pilot pin is worn. The strip feed is off by 0.07 mm.', 'Feed error · 0.07 mm · limit 0.03 mm', ['Change the pilot pin', 'Set the strip feeder again']],
    crack: ['The strip from coil C-3318 is harder than the spec.', 'Coil C-3318 · 86 HRB · spec 70–80 HRB', ['Change coil C-3318', 'Send the coil test certificate to the supplier']],
  },
  kit: {
    teeth: ['Bin 7 was refilled from mixed pallet P-2281 at 14:10.', 'Wrong sprockets start after the bin 7 refill', ['Quarantine pallet P-2281', 'Scan the part mark at each refill']],
    missing: ['The packer skipped the small sprocket at the rush before the truck.', 'Kits per hour · 18 · plan 12', ['Add pick-to-light at the small sprocket bin', 'Balance the packing plan']],
    label: ['The label was printed for the wrong SAP order line.', 'Label part number does not match order SO 4410', ['Print the label again from the order', 'Lock the label print to the scanned order']],
    mrp: ['The label printer ribbon is worn. The MRP print is faint.', 'OCR score of the MRP line · 0.41 · limit 0.80', ['Change the printer ribbon', 'Clean the print head']],
  },
  forging: {
    lap: ['Billets leave BH-03 at 1,248 °C against 1,180 °C set. The pyrometer lens is dirty and reads low.', 'BH-03 billet exit · 1,248 °C · set 1,180 °C', ['Clean the BH-03 pyrometer lens', 'Trim the heater power to the set']],
    crack: ['The die was not pre-heated at the start of the shift.', 'Die temperature · 120 °C · set 200 °C', ['Pre-heat the die to 200 °C before the first part', 'Add the die temperature to the start-up check']],
    under: ['The billets are short. The billet shear stop moved.', 'Billet weight · 2.71 kg · set 2.78 kg', ['Set the billet shear stop again', 'Weigh 1 billet in 50']],
    scale: ['BH-03 over-heats the billets and the descaler pressure is low. Thick scale is pressed in.', 'Descaler · 118 bar · set 150 bar', ['Check the descaler pump', 'Clean the BH-03 pyrometer lens']],
    dim: ['The trim die is worn and the die shifted on the press.', 'Die shift · 0.4 mm · limit 0.2 mm', ['Check the die alignment', 'Change the trim die']],
  },
};

/** The fault card of the Live tab: what the camera found, its root cause and what to do. */
function FaultCard({ V, f, at }) {
  const [done, setDone] = useState({});
  if (!f) return <Card title="Root cause and recommendation" sub="shown when the camera finds a fault"><div className="ppx-note">No fault in the last 10 {V.unit}. All checks pass.</div></Card>;
  const [cause, ev, recs] = RCA[V.key][f.cls];
  return <Card title={`Fault detected · ${f.label}`} sub={`${PART[V.key]} ${f.n + 1024} · ${clock(at)} · confidence ${f.conf} %`} actions={<Tag c="bad">Vision Quality Agent</Tag>}>
    <style>{`.lgbv-rca{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.lgbv-rca h4{margin:0 0 6px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--text-2)}.lgbv-rca p{margin:0;font-size:13px;line-height:1.5}.lgbv-rca ol{margin:0;padding-left:18px;font-size:13px;line-height:1.6}.lgbv-rca .btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}@media(max-width:900px){.lgbv-rca{grid-template-columns:1fr}}`}</style>
    <div className="lgbv-rca">
      <div><h4>Root cause</h4><p>{cause}</p></div>
      <div><h4>Evidence</h4><p>{ev}</p></div>
      <div><h4>Recommendation</h4><ol>{recs.map(r => <li key={r}>{r}</li>)}</ol>
        <div className="btns">{recs.map((r, i) => { const k = `${f.n}-${i}`; return <button key={r} className={`btn sm ${i === 0 && !done[k] ? 'pri' : ''}`} disabled={!!done[k]} onClick={() => setDone(d => ({ ...d, [k]: true }))}>{done[k] ? 'Sent to the line' : i === 0 ? 'Do now' : 'Plan'}</button>; })}</div></div>
    </div>
  </Card>;
}

/** Seal rejects at Annur step up in the last 5 hours (the alert of the seal feeder). */
const hours = (key, pid, now) => { const h = rejHours(key, pid, now); return key === 'seal' && pid === 'ANR' ? h.map((x, i) => (i >= 19 ? { ...x, v: Math.round(x.v * 2.5) } : x)) : h; };

function LiveTab({ V, st, list, now }) {
  const tick = useTick(V.rate > 100 ? 1300 : 1900), n = 300 + tick, f = frameOf(V, n), ms = V.rate > 100 ? 1300 : 1900;
  const last = Array.from({ length: 10 }, (_, i) => frameOf(V, n - i));
  const parts = st.parts + tick * Math.round(V.rate / 40);
  const [pick, setPick] = useState(null), ri = last.findIndex(x => x.cls), pi = pick != null ? last.findIndex(x => x.n === pick) : -1;
  const fi = pi >= 0 ? pi : ri, fault = fi >= 0 ? last[fi] : null;
  return <>
    <div className="grid g31">
      <Card title={`Live camera · ${st.id}`} sub={`${st.pname} · ${STATION_TEXT[V.key]} · each ${V.unit === 'links' ? 'link' : V.unit.replace(/s$/, '')} checked`}><div className="lgb-frame"><Frame V={V} f={f} st={st} /></div></Card>
      <Card title="Last 10 decisions" sub="newest first">
        <div className="ppx-al">{last.map((x, i) => <div key={x.n} onClick={x.cls ? () => setPick(x.n) : undefined} title={x.cls ? 'Show the root cause' : undefined} style={{ padding: '6px 0', cursor: x.cls ? 'pointer' : undefined, background: fault && x.n === fault.n ? 'var(--bad-soft)' : undefined }}><div className="t"><Tag c={x.cls ? 'bad' : 'good'}>{x.cls ? 'Reject' : 'Pass'}</Tag><b>{PART[V.key]} {x.n + 1024}</b><span className="a">{clock(now - i * ms)}</span></div>{x.cls && <p>{x.label} · confidence {x.conf} %</p>}</div>)}</div>
      </Card>
    </div>
    <FaultCard V={V} f={fault} at={now - fi * ms} />
    <Card title="Station now"><KV items={[['Line speed', `${nf(V.rate, 0)} ${V.unit}/min`], [`${V.unit[0].toUpperCase() + V.unit.slice(1)} checked today`, nf(parts, 0)], ['Rejects', `${nf(st.ppm, 0)} ppm`], ['False rejects', `${nf(st.falseRej, 2)} %`], ['Model confidence', `${nf(st.conf, 1)} %`], ['Camera uptime', `${nf(st.up, 1)} %`], ['Reject gate', 'In service'], ['Last reject', `${st.lastMin} min ago`]]} /></Card>
    {V.key === 'pitch' && <PitchSpc pid={st.plant} />}
  </>;
}
function PitchSpc({ pid }) {
  const run = pitchRun(60, pid), held = run.filter(r => Math.abs(r.len) > 0.25);
  return <div className="grid g21">
    <Card title="Length error of the last 60 chains" sub="mm over 100 links · limits ±0.30 mm · the drift starts at chain 41">
      <Chart data={run} series={[{ key: 'len', name: 'Length error' }]} unit="mm" dec={2} refs={[{ y: 0.3, label: 'Upper limit', color: 'var(--bad)' }, { y: -0.3, label: 'Lower limit', color: 'var(--bad)' }, { y: 0, label: '' }]} yDomain={[-0.4, 0.4]} height={230} />
    </Card>
    <Card title="Chains held for a check" sub="over +0.25 mm">
      {held.length ? <Grid rows={held.map(h => ({ ...h, id: `CH-${pid}-${7300 + Number(h.name)}` }))} cols={[{ label: 'Chain', k: 'id' }, { label: 'Length error', n: 1, f: r => `${r.len > 0 ? '+' : ''}${nf(r.len, 2)} mm`, cls: r => (Math.abs(r.len) > 0.3 ? 'bad' : 'warn') }, { label: 'Spread', n: 1, f: r => `${nf(r.spread, 0)} µm` }]} />
        : <div className="ppx-note">No chain held in this run.</div>}
    </Card>
  </div>;
}
function RejTab({ V, pid, list }) {
  const now = Date.now(), cs = classSplit(V.key, pid).sort((a, b) => b.v - a.v), tot = cs.reduce((s, x) => s + x.v, 0); let cum = 0;
  const par = cs.map(x => { cum += x.v; return { ...x, share: (x.v / tot) * 100, cum: (cum / tot) * 100 }; });
  const gal = Array.from({ length: 8 }, (_, i) => forced(V, V.classes[(i * 3 + (pid ? pid.charCodeAt(0) : 0)) % V.classes.length][0], 900 + i * 7));
  const F = FINDING[V.key];
  return <>
    <div className="grid g2">
      <Card title="Rejects by class · today" sub={`${V.unit} rejected, by defect class`}><Rows data={cs} unit={V.unit} height={Math.max(180, cs.length * 34)} yWidth={190} /></Card>
      <Card title="Rejects by hour · last 24 hours" sub={pid ? PLANT[pid].name : 'all plants'}><Chart data={hours(V.key, pid, now)} x="t" time hours series={[{ key: 'v', name: 'Rejects', type: 'bar' }]} unit={V.unit} dec={0} height={Math.max(180, cs.length * 34)} barSize={14} /></Card>
    </div>
    <div className="grid g21">
      <Card title="Pareto of reject classes" sub="share and cumulative share">
        <Grid rows={par} cols={[{ label: 'Class', k: 'name' }, { label: 'Rejects', n: 1, f: r => nf(r.v, 0) }, { label: 'Share', n: 1, f: r => <Bar v={r.share} max={100} text={`${nf(r.share, 0)} %`} /> }, { label: 'Cumulative', n: 1, f: r => `${nf(r.cum, 0)} %` }]} />
      </Card>
      <Finding agent="Vision Quality Agent" lines={F.lines} facts={F.facts} actions={F.actions} />
    </div>
    <Card title="Recent rejects" sub="image crop of each reject, kept for the 8D and the customer">
      <div className="lgb-gal">{gal.map((g, i) => <figure key={i}><Thumb V={V} f={g} /><figcaption><span>{g.label}</span><small>{hhmm(now - (i * 23 + 4) * 60e3)}</small></figcaption></figure>)}</div>
    </Card>
  </>;
}
function StTab({ V, list }) {
  return <div className="grid g21">
    <Card title="Stations" sub={`${list.length} stations · today`}>
      <Grid rows={list} cols={[{ label: 'Station', f: s => <b style={{ fontWeight: 600 }}>{s.id}</b> }, { label: 'Plant', k: 'pname' }, { label: 'Checked', n: 1, f: s => nf(s.parts, 0) }, { label: 'Rejects', n: 1, f: s => `${nf(s.ppm, 0)} ppm`, cls: s => ppmSt(s.ppm, s.state === 'warn') },
        { label: 'False rejects', n: 1, f: s => `${nf(s.falseRej, 2)} %` }, { label: 'Confidence', n: 1, f: s => `${nf(s.conf, 1)} %` }, { label: 'Uptime', n: 1, f: s => `${nf(s.up, 1)} %` }, { label: 'Escapes', n: 1, f: s => s.escapes, cls: s => (s.escapes ? 'warn' : '') }]} />
    </Card>
    <Card title="Rejects by plant" sub="ppm · today"><Rows data={list.map(s => ({ name: s.pname, v: s.ppm }))} unit="ppm" height={Math.max(160, list.length * 40)} yWidth={110} colorFn={d => (d.v >= 500 ? 'var(--bad)' : null)} /></Card>
  </div>;
}
function HowTab({ V }) {
  const h = HOW[V.key], val = { assembly: 0, seal: 1, pitch: 2, kit: 3, forging: 4 }[V.key];
  return <>
    <Steps items={[['Camera and light', h.cam], ['AI model on the edge', h.model], ['Decision and reject gate', h.gate], ['Data to MES and SAP QM', h.data]]} />
    <div className="grid g2">
      <Card title="What it replaces"><p style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.5 }}>{V.replaces}</p>
        <KV items={[['Checked', `100 % · ${nf(V.rate, 0)} ${V.unit}/min`], ['Decision time', V.rate > 100 ? 'under 40 ms' : 'under 300 ms'], ['Classes', V.classes.length], ['Plants', V.plants.map(p => PLANT[p].name).join(', ')]]} /></Card>
      <Card title="Value">
        {val != null ? <KV items={[[VISION_VALUE[val][0], VISION_VALUE[val][1]], ['Value a year', `₹${nf(VISION_VALUE[val][2], 0)} lakh`]]} />
          : <KV items={[['Customer PPM', 'from 62 to 24 for the group'], ['Sorting at the customer', 'none in the last 6 months'], ['Inspectors moved to other work', V.key === 'sprocket' ? '9 people' : '3 people']]} />}
      </Card>
    </div>
  </>;
}

/** Board of one use case: plant picker, tabs, tiles and the tab. */
function UseCase({ k }) {
  const V = VISION_BY[k], [P] = usePlant(), pid = P && V.plants.includes(P.id) ? P.id : null, now = Date.now();
  const [tab, tabs] = useTabs(TABS, 'Each part checked at line speed');
  const list = stations(k).filter(s => !pid || s.plant === pid), st = list.find(s => s.state === 'warn') || list[0];
  const ppm = ppmOf(list);
  return <Board only={p => V.plants.includes(p.id)} meta="Live · vision stations · demo data">
    {tabs}
    <Stats items={[{ label: 'Stations', value: list.length, sub: pid ? PLANT[pid].name : V.plants.length > 1 ? `${V.plants.length} plants` : PLANT[V.plants[0]].name }, { label: `${V.unit[0].toUpperCase() + V.unit.slice(1)} checked today`, value: nf(sum(list, 'parts'), 0), sub: '100 % checked' },
      { label: 'Rejects', value: nf(ppm, 0), unit: 'ppm', sub: `${nf(sum(list, 'rej'), 0)} rejected`, good: ppm >= 380 ? false : null, d: ppm >= 380 ? 'Over 380' : null, up: true },
      { label: 'False rejects', value: nf(avg(list, 'falseRej'), 2), unit: '%', sub: 'Of the parts checked' }, { label: 'Escapes this month', value: sum(list, 'escapes'), sub: 'Found after the station' },
      { label: 'Model confidence', value: nf(avg(list, 'conf'), 1), unit: '%', sub: `Uptime ${nf(avg(list, 'up'), 1)} %` }]} />
    {tab === 'live' && <LiveTab V={V} st={st} list={list} now={now} />}
    {tab === 'rej' && <RejTab V={V} pid={pid} list={list} />}
    {tab === 'st' && <StTab V={V} list={list} />}
    {tab === 'how' && <HowTab V={V} />}
  </Board>;
}

/* ------------------------------------------------------------------ overview ------------------------------------------------------------------ */
const SHORT = { assembly: 'Chain assembly', seal: 'O-ring seals', pitch: 'Length and pitch', sprocket: 'Sprocket surface', blanking: 'Fine blanked plates', kit: 'Kits and labels', forging: 'Forgings' };
function Overview() {
  const all = stations(), plants = [...new Set(VISION.flatMap(v => v.plants))].map(id => PLANT[id]), tick = useTick(2200), ppm = ppmOf(all);
  const cell = (v, pid) => all.find(s => s.key === v.key && s.plant === pid);
  return <Board noBar>
    <div className="lgb-bar"><div className="lgb-scope"><b>{all.length} vision stations</b> on 7 use cases in {plants.length} plants · open a use case in the sidebar for its board</div><div className="lgb-meta"><span className="live" />Live · demo data</div></div>
    <Stats items={[{ label: 'Vision stations', value: all.length, sub: '65 cameras in all' }, { label: 'Parts checked today', value: nf(sum(all, 'parts') / 1e5, 1), unit: 'lakh', sub: 'Links, chains, parts and kits' },
      { label: 'Rejects', value: nf(ppm, 0), unit: 'ppm', sub: `${nf(sum(all, 'rej'), 0)} today` }, { label: 'Escapes this month', value: sum(all, 'escapes'), sub: 'was 41 a month', good: true, d: `${nf(((41 - sum(all, 'escapes')) / 41) * 100, 0)} % less` },
      { label: 'False rejects', value: nf(avg(all, 'falseRej'), 2), unit: '%', sub: 'Good parts sent to the gate' }, { label: 'Camera uptime', value: nf(avg(all, 'up'), 1), unit: '%', sub: 'All stations' }]} />
    <div className="grid g4">{VISION.map((v, i) => { const l = all.filter(s => s.key === v.key), p = ppmOf(l), warn = l.some(s => s.state === 'warn');
      return <Card key={v.key} title={SHORT[v.key]} sub={`${l.length} station${l.length > 1 ? 's' : ''} · ${nf(p, 0)} ppm`} actions={<Tag c={warn || p >= 500 ? 'warn' : 'good'}>{warn || p >= 500 ? 'Watch' : 'Normal'}</Tag>}>
        <div className="lgb-frame"><Frame V={v} f={frameOf(v, 40 + tick + i * 3)} st={l[0]} small /></div></Card>; })}
      <Card title="Rejects by use case" sub="ppm today"><Rows data={VISION.map(v => ({ name: SHORT[v.key], v: Math.round(ppmOf(all.filter(s => s.key === v.key))) }))} unit="ppm" height={196} yWidth={120} barSize={11} colorFn={d => (d.v >= 500 ? 'var(--bad)' : null)} /></Card>
    </div>
    <div className="grid g21">
      <Card title="Rejects by plant and use case" sub="ppm today · amber: 380 ppm and above or a station on watch · red: 500 ppm and above">
        <div style={{ overflowX: 'auto' }}><table className="ppx-tb"><thead><tr><th>Plant</th>{VISION.map(v => <th key={v.key} className="n">{SHORT[v.key]}</th>)}</tr></thead>
          <tbody>{plants.map(p => <tr key={p.id}><td>{p.name}</td>{VISION.map(v => { const s = cell(v, p.id); const c = s ? ppmSt(s.ppm, s.state === 'warn') : '';
            return <td key={v.key} className="n" style={c ? { background: `var(--${c}-soft)` } : undefined}>{s ? <span className={c}>{nf(s.ppm, 0)}</span> : <span className="mut">—</span>}</td>; })}</tr>)}</tbody></table></div>
      </Card>
      <Card title="Value of vision" sub="a year, all plants"><Grid rows={VISION_VALUE} cols={[{ label: 'Result', f: r => <div><div>{r[0]}</div><div className="ppx-note">{r[1]}</div></div>, wrap: 1 }, { label: '₹ lakh', n: 1, f: r => nf(r[2], 0) }]} total={['Total', nf(VISION_VALUE.reduce((s, r) => s + r[2], 0), 0)]} /></Card>
    </div>
  </Board>;
}

export default {
  'vision-overview': Overview,
  'vision-assembly': () => <UseCase k="assembly" />,
  'vision-seal': () => <UseCase k="seal" />,
  'vision-pitch': () => <UseCase k="pitch" />,
  'vision-sprocket': () => <UseCase k="sprocket" />,
  'vision-blanking': () => <UseCase k="blanking" />,
  'vision-kit': () => <UseCase k="kit" />,
  'vision-forging': () => <UseCase k="forging" />,
};
