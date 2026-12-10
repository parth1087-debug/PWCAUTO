/* Navya Tyres quality and vision boards: quality overview, uniformity and balance, X-ray (Sanand truck tyres), green tyre camera,
   sidewall and DOT code camera, and tyre traceability. Camera and X-ray views are drawn SVG with the fixed camera colours (dark, like a real image).
   The camera boards have the tabs of the LGB vision boards: Live, Rejects, Stations (or Trace, DOT code) and How it works.
   Data from analytics/tyre-v.js, which uses the plant values of analytics/tyre.js. Colour rule: brand blue for the main series, grey for the comparison,
   green, amber and red only for a status. */
import React, { useEffect, useMemo, useState } from 'react';
import { Board, usePlant, usePlantOr, useTabs, Scope, KV, Steps, CAM, DetBox, CamHud, Card, Tag, Stats, Grid, Bar, Chips, Leg, Finding, Chart, Rows, Dots, useTones, nf } from './tyre-ui.jsx';
import * as D from '../shared/analytics/tyre-v.js';

const { PLANT, PLANTS, GROUP, rng, pad } = D;
const TZ = 'Asia/Kolkata';
const clock = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour12: false });
const hhmm = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: TZ, hour12: false, hour: '2-digit', minute: '2-digit' });
const sum = (l, k) => l.reduce((s, x) => s + (k ? x[k] : x), 0);
const avg = (l, k) => (l.length ? sum(l, k) / l.length : 0);
const rate = l => { const n = sum(l, 'checked'); return n ? sum(l.map(s => s.checked * s.rej)) / n : 0; };
const lakh = v => `₹${nf(v, 0)} lakh`;
const W = 720, H = 380;

/** A counter that goes up every ms milliseconds while the board is open. */
function useTick(ms = 1600) {
  const [n, set] = useState(0);
  useEffect(() => { const id = setInterval(() => set(x => x + 1), ms); return () => clearInterval(id); }, [ms]);
  return n;
}
/** The frame of a given number: a reject class (about 3 frames in 10) or a pass. Same number, same frame. classes: [[key, label, weight]] */
function frameOf(seed, classes, n) {
  const r = rng(`${seed}-f${n}`), hit = r() < 0.3; let cls = null;
  if (hit) { let x = r() * sum(classes.map(c => c[2])); cls = classes.find(c => (x -= c[2]) < 0) || classes[0]; }
  return { n, cls: cls ? cls[0] : null, label: cls ? cls[1] : null, conf: nf(94.2 + r() * 5.4, 1), a: r(), b: r() };
}
const forced = (seed, classes, cls, n) => ({ ...frameOf(seed, classes, n), cls, label: classes.find(c => c[0] === cls)[1] });
const mono = (size, fill = CAM.txt, weight = 500) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono, monospace)' });
const Txt = ({ x, y, children, size = 10.5, fill = CAM.dim, weight = 500, anchor = 'start' }) => <text x={x} y={y} textAnchor={anchor} style={mono(size, fill, weight)}>{children}</text>;

const Defs = () => <defs>
  <linearGradient id="tyv-xr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d2126" /><stop offset=".3" stopColor="#30363d" /><stop offset=".5" stopColor="#3a4048" /><stop offset=".7" stopColor="#30363d" /><stop offset="1" stopColor="#1d2126" /></linearGradient>
  <linearGradient id="tyv-gt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f2327" /><stop offset=".45" stopColor="#4a5158" /><stop offset=".55" stopColor="#4d545b" /><stop offset="1" stopColor="#1c1f23" /></linearGradient>
  <linearGradient id="tyv-gtc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#262a2f" /><stop offset=".48" stopColor="#575f67" /><stop offset=".55" stopColor="#5a626a" /><stop offset="1" stopColor="#222529" /></linearGradient>
  <radialGradient id="tyv-sw" cx=".5" cy=".95" r=".95"><stop offset=".6" stopColor="#24282d" /><stop offset=".85" stopColor="#1b1e22" /><stop offset="1" stopColor="#141619" /></radialGradient>
  <radialGradient id="tyv-bulge" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#5d656e" /><stop offset=".6" stopColor="#353b42" /><stop offset="1" stopColor="#24282d" /></radialGradient>
  <linearGradient id="tyv-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#161b21" /><stop offset=".5" stopColor="#1f262e" /><stop offset="1" stopColor="#12161b" /></linearGradient>
  <radialGradient id="tyv-vign" cx=".5" cy=".5" r=".72"><stop offset=".62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
</defs>;

/* ------------------------------------------------------------------ the three camera scenes ------------------------------------------------------------------ */
/* Each scene returns { el, box: [x, y, w, h] of the defect (or null), ok: [[x, y, w, h, label]] boxes of the checks that pass }. */
const XR_W = [['belt', 'Belt cord spacing', 58], ['ply', 'Ply cord spacing', 10], ['bead', 'Bead wire', 8], ['fm', 'Foreign matter', 9], ['edge', 'Belt edge', 8], ['splice', 'Splice', 7]];
const GT_W = D.GT_CLASSES;
const SW_W = D.SW_CLASSES;

/** X-ray image of a truck tyre, unrolled: the circumference runs left to right, the section runs from bead to bead (top to bottom). */
function xrayScene(f) {
  const k = f.cls, off = (f.n * 47) % 63, gx = 250 + Math.round(f.a * 200);
  const y0 = 36, bead1 = [y0, y0 + 16], side1 = [y0 + 16, y0 + 86], crown = [y0 + 86, y0 + 226], side2 = [y0 + 226, y0 + 296], bead2 = [y0 + 296, y0 + 312];
  const el = [], tan = 0.364;
  el.push(<rect key="bg" width={W} height={H} fill="#121417" />, <rect key="rub" x="0" y={y0} width={W} height={312} fill="url(#tyv-xr)" />);
  // radial ply cords, top to bottom
  for (let x = -off; x < W + 10; x += 7) {
    const near = Math.abs(x - gx) < 7;
    if (k === 'ply' && near) { el.push(<line key={'p' + x} x1={x} y1={crown[0]} x2={x} y2={bead2[0]} stroke="#9aa4ae" strokeOpacity=".42" strokeWidth="1.2" />); continue; }
    el.push(<line key={'p' + x} x1={x} y1={bead1[1]} x2={x} y2={bead2[0]} stroke="#9aa4ae" strokeOpacity=".42" strokeWidth="1.2" />);
  }
  if (k === 'splice') for (let x = gx; x < gx + 30; x += 3.5) el.push(<line key={'s' + x} x1={x} y1={bead1[1]} x2={x} y2={bead2[0]} stroke="#c3ccd5" strokeOpacity=".5" strokeWidth="1.1" />);
  // belts: diagonal steel cords, belt 1 and 3 one way, belt 2 the other way
  const belt = (id, top, bot, dir, step, op, gap) => {
    const h = bot - top, dx = h / tan, lines = [];
    for (let x = -dx - off * 1.3; x < W + dx; x += step) {
      const xb = x + dir * dx, mid = top + 22, xm = x + (dir * (mid - top)) / tan;
      if (gap && Math.abs(xm - gap) < step / 2) { const yc = top + 44; lines.push(<line key={id + x} x1={x + (dir * (yc - top)) / tan} y1={yc} x2={xb} y2={bot} stroke="#e4eaf0" strokeOpacity={op} strokeWidth="1.5" />); continue; }
      lines.push(<line key={id + x} x1={x} y1={top} x2={xb} y2={bot} stroke="#e4eaf0" strokeOpacity={op} strokeWidth="1.5" />);
    }
    return <g key={id} clipPath={`url(#tyv-clip-${id})`}>{lines}</g>;
  };
  const b1 = [crown[0] + 6, crown[1] - 6], b2 = [crown[0] + 16, crown[1] - 16], b3 = [crown[0] + 32, crown[1] - 32];
  el.push(<defs key="cl">{[['b1', b1], ['b2', b2], ['b3', b3]].map(([id, [t, b]]) => <clipPath key={id} id={`tyv-clip-${id}`}><rect x="0" y={t} width={W} height={b - t} /></clipPath>)}</defs>);
  el.push(belt('b1', b1[0], b1[1], 1, 10, 0.5), belt('b2', b2[0], b2[1], -1, 10, 0.62, k === 'belt' ? gx : null), belt('b3', b3[0], b3[1], 1, 11, 0.44));
  if (k === 'edge') el.push(<path key="edge" d={`M${gx} ${b1[0]} l14 9 l60 0 l14 -9`} fill="none" stroke="#f4f7fa" strokeWidth="2.2" />, <rect key="edge2" x={gx + 14} y={b1[0]} width="60" height="9" fill="#30363d" />);
  // bead wires, top and bottom
  [bead1, bead2].forEach(([t, b], j) => { for (let i = 0; i < 5; i++) { const y = t + 3 + i * 2.6;
    if (k === 'bead' && j === 0 && i === 2) { el.push(<path key={`bw${j}${i}`} d={`M0 ${y} L${gx - 12} ${y} q8 -7 14 2 q6 8 14 -1 L${W} ${y}`} fill="none" stroke="#f4f7fa" strokeWidth="1.6" />); continue; }
    el.push(<line key={`bw${j}${i}`} x1="0" y1={y} x2={W} y2={y} stroke="#f4f7fa" strokeOpacity=".9" strokeWidth="1.6" />); } });
  if (k === 'fm') el.push(<path key="fm" d={`M${gx} ${y0 + 150} l6 -3 l5 4 l-2 6 l-7 2 l-4 -5 Z`} fill="#ffffff" />);
  // labels of the zones and the reading
  el.push(<g key="lab"><rect x="0" y={y0} width="74" height="312" fill="rgba(0,0,0,.78)" />
    {[['BEAD', bead1], ['SIDEWALL', side1], ['BELTS 1–3', crown], ['SIDEWALL', side2], ['BEAD', bead2]].map(([l, [t, b]], i) => <Txt key={i} x={8} y={(t + b) / 2 + 3} size={9} fill={CAM.txt}>{l}</Txt>)}</g>);
  const gapX = gx + (-1 * 22) / tan;
  const spacing = k === 'belt' ? '2.6' : nf(1.0 + f.b * 0.25, 1);
  el.push(<g key="pan"><rect x="520" y={side2[0] + 6} width="190" height="62" rx="5" fill="rgba(0,0,0,.6)" stroke="#2a323c" />
    <Txt x={530} y={side2[0] + 22} size={9.5}>295/80 R22.5 · 3 belts shown</Txt>
    <Txt x={530} y={side2[0] + 39} fill={k === 'belt' ? CAM.bad : CAM.txt}>belt 2 max gap {spacing} × nom</Txt>
    <Txt x={530} y={side2[0] + 56} size={9.5}>limit 2.0 × · 160 kV · 4.2 mA</Txt></g>);
  const box = k === 'belt' ? [gapX - 26, b2[0] - 2, 52, 50] : k === 'ply' ? [gx - 16, side1[0] + 2, 32, 66] : k === 'bead' ? [gx - 24, bead1[0] - 4, 54, 24] : k === 'fm' ? [gx - 14, y0 + 136, 34, 30]
    : k === 'edge' ? [gx - 6, b1[0] - 6, 100, 26] : k === 'splice' ? [gx - 8, side1[0], 46, 140] : null;
  return { el: <g>{el}</g>, box, ok: k ? [] : [[180, crown[0] + 2, 330, crown[1] - crown[0] - 4, 'belts OK'], [180, bead1[0] - 3, 330, 20, 'bead OK']] };
}

/** Green tyre on the building drum, seen from the front: the width runs left to right, the circumference top to bottom. */
function greenScene(f, ctx) {
  const k = f.cls, ys = 84 + ((f.n * 41) % 190), ov = ctx.splice(f), heavy = ov > 6, gx = 170 + Math.round(f.a * 200), gy = 90 + Math.round(f.b * 200);
  const L = 60, R = 500, T = 42, B = 338, tl = 122, tr = 438;
  const el = <g>
    <rect width={W} height={H} fill="url(#tyv-floor)" />
    <rect x="0" y="182" width={W} height="16" fill="#39424c" /><rect x="0" y="186" width={W} height="3" fill="#5b6672" />
    <rect x={L} y={T} width={R - L} height={B - T} rx="64" fill="url(#tyv-gt)" stroke="#121417" strokeWidth="2" />
    <rect x={tl} y={T} width={tr - tl} height={B - T} fill="url(#tyv-gtc)" />
    {[tl, tr].map(x => <line key={x} x1={x} y1={T + 2} x2={x} y2={B - 2} stroke="#1a1d21" strokeWidth="1.5" />)}
    {k !== 'miss' && <rect x={tr} y={T + 6} width="10" height={B - T - 12} fill="#5b636c" opacity=".55" />}
    {k === 'miss' && <rect x={tr} y={T + 6} width="10" height={B - T - 12} fill="#121417" opacity=".7" />}
    <rect x={tl - 10} y={T + 6} width="10" height={B - T - 12} fill="#5b636c" opacity=".55" />
    {[L + 14, R - 14].map((x, i) => <path key={i} d={`M${x} ${T + 40} Q${x + (i ? 6 : -6)} 190 ${x} ${B - 40}`} fill="none" stroke="#6a737c" strokeOpacity=".6" strokeWidth="1.4" />)}
    {k === 'bead' && <path d={`M${L + 14} ${gy} q-10 10 2 20 q10 10 -4 22`} fill="none" stroke="#9aa4ae" strokeWidth="2.4" />}
    <line x1={tl} y1={ys} x2={tr} y2={ys + 34} stroke="#121417" strokeWidth="2" />
    {(heavy || k === 'splice') && <line x1={tl} y1={ys + ov * 1.2} x2={tr} y2={ys + 34 + ov * 1.2} stroke="#121417" strokeWidth="1.6" strokeOpacity=".8" />}
    {k === 'splice' && <path d={`M${tl + 120} ${ys + 11} L${tl + 220} ${ys + 23} L${tl + 220} ${ys + 30} L${tl + 120} ${ys + 17} Z`} fill="#08090b" />}
    {k === 'air' && <g><ellipse cx={gx} cy={gy} rx="20" ry="13" fill="url(#tyv-bulge)" /><path d={`M${gx - 12} ${gy - 6} q10 -8 22 -2`} stroke="#8a949e" strokeWidth="1.2" fill="none" /></g>}
    <line x1={L - 6} y1="300" x2={R + 6} y2="300" stroke={CAM.bad} strokeOpacity=".55" strokeWidth="1.2" />
    <rect x="520" y="40" width="190" height="142" rx="6" fill="rgba(0,0,0,.55)" stroke="#2a323c" />
    <Txt x={532} y={60} size={9.5}>GREEN TYRE · {ctx.tbm}</Txt>
    <Txt x={532} y={78} fill={CAM.txt}>{ctx.size}</Txt>
    <Txt x={532} y={98} size={9.5}>TREAD SPLICE OVERLAP</Txt>
    <Txt x={532} y={120} size={18} weight={700} fill={k === 'splice' ? CAM.bad : heavy ? CAM.warn : CAM.ok}>{k === 'splice' ? 'open' : `${nf(ov, 1)} mm`}</Txt>
    <Txt x={532} y={138} size={9}>warn over 6 · build limit 10 mm</Txt>
    <Txt x={532} y={156} fill={CAM.txt}>width {ctx.width} mm</Txt>
    <Txt x={532} y={172} fill={CAM.txt}>weight {ctx.weight} kg</Txt>
    <rect x="520" y="196" width="190" height="96" rx="6" fill="rgba(0,0,0,.55)" stroke="#2a323c" />
    <Txt x={532} y={214} size={9.5}>LASER PROFILE · crown</Txt>
    <path d={`M532 270 ${Array.from({ length: 33 }, (_, i) => { const x = 532 + i * 5.2, b = k === 'air' && Math.abs(i - 16) < 3 ? -8 : 0, c = -Math.sin((i / 32) * Math.PI) * 30; return `L${x.toFixed(1)} ${(270 + c + b).toFixed(1)}`; }).join(' ')}`} fill="none" stroke={CAM.bad} strokeOpacity=".8" strokeWidth="1.4" />
    <Txt x={532} y={284} size={9}>{k === 'air' ? 'bump 1.4 mm · limit 0.8' : 'max bump 0.3 mm'}</Txt>
  </g>;
  const box = k === 'splice' ? [tl + 110, ys + 2, 122, 38] : k === 'air' ? [gx - 28, gy - 22, 56, 44] : k === 'bead' ? [L - 6, gy - 10, 40, 64] : k === 'miss' ? [tr - 6, T + 20, 24, B - T - 40] : null;
  return { el, box, ok: k ? [] : [[tl + 2, ys - 8, tr - tl - 4, 54, heavy ? `splice ${nf(ov, 0)} mm · in limit` : 'splice OK']] };
}

/** Sidewall of a cured tyre with the lettering and the DOT code. */
function sideScene(f, ctx) {
  const k = f.cls, cx = 360, cy = 700, Ro = 640, Ri = 420, gx = f.a < 0.5 ? 110 + Math.round(f.a * 200) : 510 + Math.round((f.a - 0.5) * 220), dotBad = k === 'dot';
  const arc = (r, a1, a2) => { const p = a => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]; const [x1, y1] = p(a1), [x2, y2] = p(a2); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const yAt = (x, r) => cy - Math.sqrt(Math.max(0, r * r - (x - cx) ** 2));
  const gy = (yAt(gx, 600) + yAt(gx, 470)) / 2;
  const week = dotBad ? '4826' : D.WEEK, code = `DOT ${ctx.dot.plant}${ctx.dot.size} ${ctx.dot.opt} ${week}`;
  const el = <g>
    <rect width={W} height={H} fill="url(#tyv-floor)" />
    <circle cx={cx} cy={cy} r={Ro} fill="url(#tyv-sw)" stroke="#0d0f12" strokeWidth="2" />
    {[612, 560, 520, 470].map(r => <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke="#2c3137" strokeWidth="1.2" />)}
    <circle cx={cx} cy={cy} r={Ri + 22} fill="#17191c" stroke="#2c3137" /><circle cx={cx} cy={cy} r={Ri} fill="#0f1215" />
    <defs><path id="tyv-a1" d={arc(586, -124, -100)} /><path id="tyv-a2" d={arc(586, -83, -53)} /></defs>
    <text style={{ fontSize: 40, fontWeight: 800, letterSpacing: 10, fill: '#30353b', stroke: '#3e444b', strokeWidth: 0.8, fontFamily: 'var(--display, sans-serif)' }}><textPath href="#tyv-a1">NAVYA</textPath></text>
    <text style={{ fontSize: 22, fontWeight: 700, letterSpacing: 2, fill: '#30353b', stroke: '#3e444b', strokeWidth: 0.6, fontFamily: 'var(--display, sans-serif)' }}><textPath href="#tyv-a2">{ctx.dot.sizeName}</textPath></text>
    <rect x="256" y="146" width="208" height="30" rx="4" fill="none" stroke="#3e444b" strokeWidth="1.4" />
    <text x={cx} y="167" textAnchor="middle" style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1, fill: '#343a40', stroke: '#454c54', strokeWidth: 0.6, fontFamily: 'var(--mono, monospace)' }}>{code}</text>
    {k === 'blem' && <ellipse cx={gx} cy={gy} rx="26" ry="12" fill="#5c646c" opacity=".55" />}
    {k === 'flow' && <path d={`M${gx - 22} ${gy - 4} l8 3 l6 -4 l9 5 l7 -3 l10 4`} fill="none" stroke="#7b858f" strokeWidth="1.3" />}
    {k === 'bulge' && <g><ellipse cx={gx} cy={gy} rx="22" ry="15" fill="url(#tyv-bulge)" /><path d={`M${gx - 12} ${gy - 8} q10 -7 22 -1`} stroke="#9aa4ae" strokeWidth="1.2" fill="none" /></g>}
    {k === 'flash' && <g>{[-14, -6, 2, 10].map(d => <path key={d} d={`M${gx + d} ${yAt(gx + d, Ri + 22)} l2 -9 l2 9`} fill="#4a5158" />)}</g>}
    <rect x="14" y="276" width="236" height="70" rx="6" fill="rgba(0,0,0,.6)" stroke="#2a323c" />
    <Txt x={24} y={294} size={9.5}>DOT READ · OCR · conf {dotBad ? '0.98' : '0.99'}</Txt>
    <Txt x={24} y={312} fill={CAM.txt} weight={700}>{code}</Txt>
    <Txt x={24} y={330} size={9.5} fill={CAM.ok}>plant {ctx.dot.plant} ✓  size {ctx.dot.size} ✓</Txt>
    <Txt x={162} y={330} size={9.5} fill={dotBad ? CAM.bad : CAM.ok}>week {week.slice(0, 2)}/{week.slice(2)} {dotBad ? '✗' : '✓'}</Txt>
  </g>;
  const box = k === 'dot' ? [252, 142, 216, 38] : k === 'flash' ? [gx - 24, yAt(gx, Ri + 22) - 18, 52, 26] : k ? [gx - 32, gy - 22, 64, 44] : null;
  return { el, box, ok: dotBad ? [] : [[252, 142, 216, 38, `${code} · plan OK`]] };
}

/** One camera view: the scene, the boxes and the text overlay. */
function Frame({ scene, f, hud, small }) {
  const ok = !f.cls;
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', width: '100%', background: CAM.bg, borderRadius: 8 }} role="img" aria-label={hud?.station || 'camera view'}>
    <Defs />{scene.el}
    {scene.box && <DetBox x={scene.box[0]} y={scene.box[1]} w={scene.box[2]} h={scene.box[3]} label={`${f.label} ${f.conf}`} col={CAM.bad} />}
    {!small && scene.ok.map(([x, y, w, h, l], i) => <DetBox key={i} x={x} y={y} w={w} h={h} label={l} col={CAM.ok} />)}
    <rect width={W} height={H} fill="url(#tyv-vign)" pointerEvents="none" />
    {!small && hud && <CamHud w={W} h={H} station={hud.station} verdict={ok ? hud.pass : `REJECT · ${f.label} · ${hud.gate}`} ok={ok} fps={hud.fps} conf={f.conf} />}
  </svg>;
}
/** Close crop of a reject for the gallery. */
function Thumb({ scene }) {
  const b = scene.box || [260, 120, 200, 140], pad2 = 40, vw = Math.max(b[2] + pad2 * 2, 170), vh = vw * 0.62, x = b[0] + b[2] / 2 - vw / 2, y = b[1] + b[3] / 2 - vh / 2;
  return <svg viewBox={`${x} ${y} ${vw} ${vh}`} style={{ display: 'block', width: '100%', background: CAM.bg }}><Defs />{scene.el}<rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} fill="none" stroke={CAM.bad} strokeWidth="2.5" rx="2" /></svg>;
}
const Gallery = ({ items }) => { const now = Date.now();
  return <div className="lgb-gal">{items.map((g, i) => <figure key={i}><Thumb scene={g.scene} /><figcaption><span>{g.label}</span><small>{g.sub || hhmm(now - (i * 23 + 4) * 60e3)}</small></figcaption></figure>)}</div>; };
/** The last 10 decisions of a station, newest first. */
const Decisions = ({ list, part, ms, extra }) => { const now = Date.now();
  return <div className="ppx-al">{list.map((x, i) => <div key={x.n} style={{ padding: '6px 0' }}><div className="t"><Tag c={x.cls ? 'bad' : 'good'}>{x.cls ? 'Reject' : 'Pass'}</Tag><b>{part(x)}</b><span className="a">{clock(now - i * ms)}</span></div>
    {(x.cls || extra) && <p>{x.cls ? `${x.label} · confidence ${x.conf} %` : extra(x)}</p>}</div>)}</div>; };
const stTag = s => { const st = D.stState(s); return <Tag c={st === 'bad' ? 'bad' : st === 'warn' ? 'warn' : st === 'ok' ? 'good' : st === 'stop' ? 'bad' : 'line'}>{st === 'bad' ? 'Alarm' : st === 'warn' ? 'Watch' : st === 'ok' ? 'Normal' : s.state === 'chg' ? 'Size change' : s.state === 'pm' ? 'Planned stop' : s.state === 'stop' ? 'Stopped' : 'Idle'}</Tag>; };

/* ============================ 1 · Quality overview ============================ */
const STYPE_SHORT = { tuo: 'Uniformity', xray: 'X-ray', gt: 'Green tyre', sw: 'Sidewall' };
function QualityOverview() {
  const p = useTones(), [P] = usePlant(), pid = P?.id || null, k = P || GROUP, now = useMemo(() => Date.now(), []);
  const def = D.defects(pid), cq = D.copq(pid), stages = D.scrapStages(pid), trend = useMemo(() => D.qualDays(pid, now), [pid, now]);
  const xr = D.xrRejects(), xrToday = (sum(xr, 'n') / sum(xr, 'checked')) * 100;
  const gA = P ? P.gradeA : D.r1(sum(PLANTS.filter(x => x.gradeA).map(x => x.gradeA * x.made)) / sum(PLANTS.filter(x => x.gradeA), 'made'), 1);
  const st = D.stations(pid).sort((a, b) => (b.note ? (b.note[0] === 'bad' ? 2 : 1) : 0) - (a.note ? (a.note[0] === 'bad' ? 2 : 1) : 0));
  const top3 = def.slice(0, 3).reduce((s, x) => s + x.share, 0);
  const tones = [p.main, p.soft, p.base];
  return <Board meta="Test stations, cameras and MES · demo data">
    <Stats items={[
      { label: 'Scrap', value: nf(k.scrap, 1), unit: '%', d: 'Over target 1.2 %', up: true, good: false, sub: 'was 2.6 %' },
      { label: 'First pass yield', value: nf(k.fpy, 1), unit: '%', sub: 'Target 97.5 %' },
      { label: 'Uniformity A grade', value: gA ? nf(gA, 1) : '—', unit: gA ? '%' : '', sub: gA ? 'Target 95 %' : 'Two-wheeler: balance check only' },
      { label: 'X-ray rejects · TBR', value: nf(D.XRAY_MONTH, 1), unit: '%', d: `Today ${nf(xrToday, 1)} % · XR-02 4.2 %`, up: true, good: false, sub: 'Sanand' },
      { label: 'Cost of poor quality', value: nf(cq.total, 0), unit: '₹ lakh', sub: 'a month · scrap, B grade, rework, claims' },
    ]} />
    <div className="grid g21">
      <Card title="Defect Pareto · last 30 days" sub={`tyres found at the test and camera stations · the top 3 classes are ${nf(top3, 0)} % of all`}>
        <Rows data={def} unit="tyres" height={Math.max(200, def.length * 32)} yWidth={210} colorFn={(d, s) => (def.indexOf(d) < 3 ? null : p.base)} />
      </Card>
      <Card title="Cost of poor quality" sub={`₹ lakh a month · ${P ? P.name : 'all 3 plants'} · ${lakh(cq.total)} in all`}>
        <Rows data={cq.items} unit="₹ lakh" dec={0} height={Math.max(200, def.length * 32)} yWidth={150} />
      </Card>
    </div>
    <div className="grid g3">
      <Card title="Scrap by plant" sub="% now · line: target 1.2 %"><Chart data={PLANTS.map(x => ({ name: x.name, v: x.scrap }))} series={[{ key: 'v', name: 'Scrap', type: 'bar' }]} unit="%" dec={1} height={220} refs={[{ y: 1.2, label: '' }]}
        colorFn={d => (P && d.name !== P.name ? p.base : null)} barSize={40} /></Card>
      <Card title="Scrap by stage" sub="kg a day" actions={!P && <Leg items={PLANTS.map((x, i) => [x.name, tones[i]])} />}>
        <Chart data={stages} series={(P ? [P] : PLANTS).map((x, i) => ({ key: x.id, name: x.name, type: 'bar', stack: 's', color: P ? p.main : tones[i] }))} unit="kg" dec={0} height={220} barSize={30} /></Card>
      <Finding agent="Vision Quality Agent" lines={['Two classes give 48 % of the defects this month: radial force and belt cord spacing.', 'Both have a live cause today: the 9 mm tread splice of EX-01 at Oragadam and let-off brake 3 of CAL-02 at Sanand.']}
        facts={[['UF-03 radial force rejects', '3.1 % · normal 1.2 %', 'bad'], ['XR-02 belt cord spacing rejects', '4.2 % · normal 0.8 %', 'bad'], ['Green tyres on hold', '96 · Sanand']]} actions={['Reset the EX-01 cutter to 4 mm', 'Check CAL-02 brake 3']} />
    </div>
    <div className="grid g32">
      <Card title="Scrap and first pass yield · 30 days" sub={`${P ? P.name : 'all plants'} · lines: target`}>
        <Chart data={trend} x="t" time series={[{ key: 'scrap', name: 'Scrap' }]} unit="%" dec={1} tipDec={2} height={170} refs={[{ y: 1.2, label: 'Target 1.2 %', pos: 'insideBottomRight' }]} />
        <Chart data={trend} x="t" time series={[{ key: 'fpy', name: 'First pass yield' }]} unit="%" dec={1} height={150} yDomain={[95.5, 98]} refs={[{ y: 97.5, label: 'Target 97.5 %', pos: 'insideBottomRight' }]} />
      </Card>
      <Card title="Test and camera stations" sub={`${st.length} stations · tyres checked today and reject %`}>
        <div style={{ maxHeight: 344, overflow: 'auto' }}>
          <Grid rows={st} cols={[{ label: 'Station', f: s => <span><b style={{ fontWeight: 600 }}>{s.id}</b> <span className="mut">{P ? '' : s.plant}</span></span> }, { label: 'Type', f: s => STYPE_SHORT[s.type] },
            { label: 'Checked', n: 1, f: s => nf(s.checked, 0) }, { label: 'Rejects', n: 1, f: s => `${nf(s.rej, s.type === 'gt' || s.type === 'sw' ? 2 : 1)} %`, cls: s => (s.note ? s.note[0] : '') }, { label: 'State', f: stTag }]} />
        </div>
      </Card>
    </div>
  </Board>;
}

/* ============================ 2 · Uniformity and balance ============================ */
const SND_TYRES = [
  { id: 'SND 4926 0207 0388', m: 'UF-03', size: '295/80 R22.5', rfv: 146, grade: 'A', h: [44, 30, 18, 10, 6, 4], ph: 77, conic: 22, note: 'No peak at a splice' },
  { id: 'SND 4926 0207 0402', m: 'UF-04', size: '315/80 R22.5', rfv: 212, grade: 'B', h: [78, 28, 16, 9, 6, 3], ph: 129, conic: 38, note: 'Peak near the belt 1 splice' },
];
const TYRE_COL = { A: 'var(--good)', B: 'var(--warn)', Reject: 'var(--bad)', R: 'var(--bad)' };
/** Radial force against the angle of one tyre, with the 1st harmonic and the splice angles. */
function ForceAngle({ T }) {
  const pts = D.waveform(T), L = 44, R = 12, Tp = 26, Bt = 30, Wd = 720, Ht = 250, ymax = Math.max(...pts.map(x => Math.abs(x.y))) * 1.2;
  const X = a => L + (a / 360) * (Wd - L - R), Y = v => Tp + (Ht - Tp - Bt) / 2 - (v / ymax) * ((Ht - Tp - Bt) / 2);
  const path = key => 'M' + pts.map(q => `${X(q.a).toFixed(1)} ${Y(q[key]).toFixed(1)}`).join(' L');
  const pk = pts.reduce((m, q) => (q.y > m.y ? q : m), pts[0]);
  return <svg viewBox={`0 0 ${Wd} ${Ht}`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Radial force against angle">
    {[-1, -0.5, 0, 0.5, 1].map(t => <g key={t}><line x1={L} x2={Wd - R} y1={Y(t * ymax / 1.2)} y2={Y(t * ymax / 1.2)} stroke="var(--line)" /><text x={L - 6} y={Y(t * ymax / 1.2) + 3} textAnchor="end" fontSize="10" fill="var(--muted)">{nf(t * ymax / 1.2, 0)}</text></g>)}
    {[0, 90, 180, 270, 360].map(a => <text key={a} x={X(a)} y={Ht - 12} textAnchor={a === 0 ? 'start' : a === 360 ? 'end' : 'middle'} fontSize="10" fill="var(--muted)">{a}°</text>)}
    {D.SPLICES.map(([n, a]) => { const hot = T.grade !== 'A' && Math.abs(a - T.ph) < 20; return <g key={n}>
      <line x1={X(a)} x2={X(a)} y1={Tp - 4} y2={Ht - Bt} stroke={hot ? 'var(--bad)' : 'var(--line-2)'} strokeDasharray="3 3" strokeWidth={hot ? 1.5 : 1} />
      <text x={X(a)} y={Tp - 8} textAnchor="middle" fontSize="10" fontWeight={hot ? 700 : 500} fill={hot ? 'var(--bad)' : 'var(--muted)'}>{n}</text></g>; })}
    <path d={path('h1')} fill="none" stroke="var(--muted)" strokeWidth="1.4" strokeDasharray="5 3" />
    <path d={path('y')} fill="none" stroke="var(--brand)" strokeWidth="2" />
    <circle cx={X(pk.a)} cy={Y(pk.y)} r="4" fill="var(--bg)" stroke="var(--brand)" strokeWidth="2" />
    <text x={Math.min(Wd - 80, X(pk.a) + 8)} y={Y(pk.y) - 6} fontSize="10.5" fontWeight="650" fill="var(--text)">peak {pk.a}°</text>
  </svg>;
}
function Uniformity() {
  const p = useTones(), [P, , fb] = usePlantOr('CHN', x => x.seg !== '2W'), pid = P.id, chn = pid === 'CHN';
  const hist = D.rfvHist(pid), L = hist.lim, uf = D.ufMachines(pid), tyres = chn ? D.UF_TYRES : SND_TYRES, [ti, setTi] = useState(0), T = tyres[Math.min(ti, tyres.length - 1)];
  const mean = sum(hist.data.map(d => d.v * (d.lo + L.step / 2))) / sum(hist.data, 'v');
  const hours = useMemo(() => (chn ? D.ufHours() : D.HOURS.map((name, i) => { const r = rng('tyv-ufs' + i); return { name, rej: D.r1(1.0 + r() * 0.5, 1), splice: D.r1(4.2 + r() * 0.8, 1) }; })), [chn]);
  const con = useMemo(() => D.conicity(pid), [pid]), sizes = D.SIZES[pid].map(([name, n, v]) => ({ name, n, v }));
  const uf3 = uf.find(u => u.id === 'UF-03');
  const H = T.h.map((v, i) => ({ name: `H${i + 1}`, v: D.r1((v * T.rfv) / (2 * sum(T.h) * 0.62), 0) }));
  return <Board only={x => x.seg !== '2W'} all={false} meta="Uniformity machines · each tyre tested">
    <Scope P={P} fallback={fb} />
    <Stats items={[
      { label: 'Tyres tested today', value: nf(hist.n, 0), sub: `${uf.length} machines · ${P.name}` },
      { label: 'A grade', value: nf(hist.A, 1), unit: '%', sub: `RFV up to ${L.a} N · target 95 %` },
      { label: 'B grade', value: nf(hist.B, 1), unit: '%', sub: `RFV ${L.a} to ${L.b} N` },
      { label: 'Rejects', value: nf(hist.rej, 2), unit: '%', d: hist.rej > 1.2 ? 'Over 1.2 %' : null, up: true, good: hist.rej > 1.2 ? false : null, sub: `over ${L.b} N` },
      { label: 'Mean RFV', value: nf(mean, 0), unit: 'N', sub: 'radial force variation' },
      chn ? { label: 'UF-03 rejects', value: nf(uf3.rej, 1), unit: '%', d: 'Normal 1.2 %', up: true, good: false, sub: '205/55 R16' } : { label: 'Machines running', value: uf.filter(u => u.state === 'run').length, sub: `of ${uf.length}` },
    ]} />
    <div className="grid g21">
      <Card title="Radial force variation of the tyres tested today" sub={`tyres in each ${L.step} N band · A up to ${L.a} N, B up to ${L.b} N, reject above`} actions={<Leg items={[['A grade', p.main], ['B grade', 'var(--warn)'], ['Reject', 'var(--bad)']]} />}>
        <Chart data={hist.data} series={[{ key: 'v', name: 'Tyres', type: 'bar' }]} unit="tyres" dec={0} height={250} barSize={22} colorFn={d => (d.g === 'A' ? null : d.g === 'B' ? 'var(--warn)' : 'var(--bad)')}
          xRefs={[{ x: String(L.a), label: `A ≤ ${L.a} N` }, { x: String(L.b), label: `B ≤ ${L.b} N` }]} />
      </Card>
      {chn ? <Finding agent="Vision Quality Agent" lines={['UF-03 radial force rejects are 3.1 % against 1.2 %. The 1st harmonic peak is at the tread splice on 81 % of the rejects.', 'Since the cutter blade change at 09:10, EX-01 makes a 9 mm tread splice against 4 mm. All the rejects are size 205/55 R16 from EX-01.']}
        facts={[['Tread splice on EX-01', '9 mm · set 4 mm', 'bad'], ['Rejects at UF-03 today', `${nf((uf3.checked * uf3.rej) / 100, 0)} tyres`, 'bad'], ['Peak at the tread splice', '81 % of the rejects']]} actions={['Reset the EX-01 cutter to 4 mm', 'Grade the tyres of the last 5 h again']} />
        : <Finding agent="Vision Quality Agent" lines={['Uniformity at Sanand is in the normal band today: rejects 1.25 % against 1.2 %.', 'UF-01 is stopped for a load wheel repair, so UF-03 and UF-04 test more tyres. The test time is in limit.']}
          facts={[['A grade', `${nf(hist.A, 1)} %`], ['UF-01', 'Stopped · load wheel', 'bad'], ['Peak at a splice', '12 % of the B grade']]} actions={['Plan the UF-01 repair', 'Open X-ray inspection']} />}
    </div>
    <div className="grid g21">
      <Card title="Force against the angle · one tyre" sub="N about the mean · blue: radial force · grey dashed: 1st harmonic · dashed lines: splice angle of each component"
        actions={<div className="ppx-chips">{tyres.map((t, i) => <button key={t.id} className={`ppx-chip ${i === ti ? 'on' : ''}`} onClick={() => setTi(i)}><i style={{ background: TYRE_COL[t.grade] }} />{t.m} · {t.rfv} N</button>)}</div>}>
        <ForceAngle T={T} />
      </Card>
      <Card title="Harmonics of the tyre" sub={`${T.id} · ${T.size}`} actions={<Tag c={T.grade === 'A' ? 'good' : T.grade === 'B' ? 'warn' : 'bad'}>{T.grade === 'Reject' ? 'Reject' : `Grade ${T.grade}`}</Tag>}>
        <Chart data={H} series={[{ key: 'v', name: 'Amplitude', type: 'bar' }]} unit="N" dec={0} height={150} barSize={26} colorFn={(d, s) => (d.name === 'H1' ? null : p.base)} />
        <KV items={[['RFV', `${T.rfv} N`], ['1st harmonic', `${H[0].v} N at ${T.ph}°`], ['Conicity', `${T.conic} N`], ['Machine', T.m], ['Finding', T.note]]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title={chn ? 'UF-03 rejects and the EX-01 tread splice · last 24 hours' : 'Uniformity rejects · last 24 hours'} sub={chn ? '% and mm · dashed: normal 1.2 % · the cutter blade changed at 09:10, the rejects follow the splice' : '% and mm · all machines · dashed: normal 1.2 %'}>
        <Chart data={hours} series={[{ key: 'rej', name: 'Rejects', type: 'bar' }]} unit="%" dec={1} height={150} barSize={14} refs={[{ y: 1.2, label: '' }]} colorFn={d => (d.rej > 2 ? 'var(--bad)' : null)} xRefs={chn ? [{ x: '10:00', label: '' }] : []} />
        <Chart data={hours} series={[{ key: 'splice', name: chn ? 'EX-01 tread splice' : 'Tread splice' }]} unit="mm" dec={0} tipDec={1} height={120} refs={[{ y: 6, label: 'Limit 6 mm', color: 'var(--bad)' }]} yDomain={[0, 12]} />
      </Card>
      <Card title="Rejects by size" sub="% today · red: over 2 % · dashed: normal 1.2 %"><Rows data={sizes} unit="%" dec={1} height={270} yWidth={130} colorFn={d => (d.v > 2 ? 'var(--bad)' : null)} refs={[{ x: 1.2, label: '' }]} /></Card>
    </div>
    <div className="grid g2">
      <Card title="Rejects by machine" sub="% today · grey: machine not running now · dashed: normal 1.2 %"><Rows data={uf.map(u => ({ name: u.id, v: u.rej, st: u.state }))} unit="%" dec={1} height={Math.max(180, uf.length * 26)} yWidth={70}
        colorFn={d => (d.v > 2 ? 'var(--bad)' : d.st !== 'run' ? p.base : null)} refs={[{ x: 1.2, label: '' }]} /></Card>
      <Card title="Conicity against radial force · last 160 tyres" sub="N · conicity pulls the car to one side" actions={<Leg items={[['A grade', p.main], ['B grade', 'var(--warn)'], ['Reject', 'var(--bad)']]} />}>
        <Dots groups={[['A', p.main, 'A grade'], ['B', 'var(--warn)', 'B grade'], ['R', 'var(--bad)', 'Reject']].map(([g, color, name]) => ({ name, color, data: con.filter(c => c.g === g) }))} x="rfv" y="con" xName="RFV" yName="Conicity" xUnit="N" yUnit="N" height={200} xDomain={[0, Math.round(L.b * 1.4)]}
          refs={[{ x: L.a, label: 'A' }, { x: L.b, label: 'B' }]} />
        <KV items={[['Conicity, mean', `${chn ? 14 : 21} N`], ['Conicity limit', `±${chn ? 60 : 90} N`], ['Static balance, mean', `${chn ? 9 : 64} g`], ['Need a balance mark', `${chn ? 3.1 : 5.4} %`]]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 3 · X-ray inspection (Sanand) ============================ */
const XR_PART = x => `Tyre SND 4926 0207 ${pad(400 + (x.n % 600), 4)}`;
function XrayLive({ st }) {
  const ms = 2200, tick = useTick(ms), n = 300 + tick, f = frameOf('tyv-xr', XR_W, n), last = Array.from({ length: 10 }, (_, i) => frameOf('tyv-xr', XR_W, n - i));
  return <>
    <div className="grid g31">
      <Card title={`Live X-ray · ${st.id}`} sub="Sanand · each truck tyre after curing · unrolled image, bead to bead">
        <div className="lgb-frame"><Frame scene={xrayScene(f)} f={f} hud={{ station: `${st.id} · Sanand · X-ray cabin 2`, pass: `PASS · ${XR_PART(f)}`, gate: 'to the hold cage', fps: 25 }} /></div></Card>
      <Card title="Last 10 decisions" sub="newest first"><Decisions list={last} part={XR_PART} ms={ms} /></Card>
    </div>
    <Card title="Station now"><KV items={[['Rate', '28 tyres/h'], ['Checked today', nf(st.checked + tick, 0)], ['Rejects today', `${nf(st.rej, 1)} % · normal 0.8 %`], ['Model confidence', `${nf(st.conf, 1)} %`], ['Tube', '160 kV · 4.2 mA'], ['Image', '2,048 px line array'], ['Hold cage', 'In service'], ['Last reject', '7 min ago']]} /></Card>
  </>;
}
function XrayRejects({ xr }) {
  const p = useTones(), cls = D.XR_CLASSES.map(([k, name], i) => ({ name, v: sum(xr.map(x => x.cls[i])) })).sort((a, b) => b.v - a.v), hrs = D.xrHours();
  const gal = Array.from({ length: 8 }, (_, i) => { const c = ['belt', 'belt', 'ply', 'belt', 'bead', 'fm', 'belt', 'edge'][i], f = forced('tyv-xr', XR_W, c, 900 + i * 7); return { scene: xrayScene(f), label: f.label }; });
  return <>
    <div className="grid g2">
      <Card title="Rejects by class · today" sub="tyres rejected, all 6 X-ray machines"><Rows data={cls} unit="tyres" height={220} yWidth={140} colorFn={d => (d.name === 'Belt cord spacing' ? 'var(--bad)' : null)} /></Card>
      <Card title="Rejects by hour · last 24 hours" sub="the tyres from the CAL-02 rolls of shift C reach X-ray from 08:00" actions={<Leg items={[['Belt cord spacing', p.main], ['Other classes', p.base]]} />}>
        <Chart data={hrs} series={[{ key: 'belt', name: 'Belt cord spacing', type: 'bar', stack: 'r', color: p.main }, { key: 'other', name: 'Other classes', type: 'bar', stack: 'r', color: p.base }]} unit="tyres" dec={0} height={220} barSize={14} xRefs={[{ x: '08:00', label: 'Step' }]} /></Card>
    </div>
    <div className="grid g21">
      <Card title="Rejects by machine" sub="% today · line: normal 0.8 %"><Rows data={xr.map(x => ({ name: x.id, v: x.rej }))} unit="%" dec={1} height={220} yWidth={60} colorFn={d => (d.v > 2 ? 'var(--bad)' : null)} refs={[{ x: 0.8, label: '' }]} /></Card>
      <Finding agent="Vision Quality Agent" lines={['Belt cord spacing rejects on XR-02 are 4.2 % against 0.8 %.', 'All the rejected tyres have belts from CAL-02 rolls of the last shift. Cord tension spread is 14 % against 6 %: let-off brake 3 is weak.']}
        facts={[['Open gaps on the same side', '88 % of the images', 'bad'], ['Green tyres on hold', '96'], ['Tyres that left the plant', '0 · each TBR tyre X-rayed']]} actions={['Check CAL-02 brake 3 before the next roll', 'Keep the 96 green tyres on hold']} />
    </div>
    <Card title="Recent rejects" sub="X-ray crop of each reject, kept for the MRB and the customer"><Gallery items={gal} /></Card>
  </>;
}
function XrayTrace() {
  const p = useTones(), held = sum(D.ROLLS, 'hold');
  return <>
    <div className="grid g21">
      <Card title="Rejects traced to the CAL-02 belt rolls" sub="rolls of the last 3 shifts · each tyre is linked to its belt roll in the MES">
        <Grid rows={D.ROLLS} cols={[{ label: 'Roll', f: r => <b style={{ fontWeight: 600 }}>{r.id}</b> }, { label: 'Shift', k: 'shift' }, { label: 'Made', k: 'made' },
          { label: 'Tension spread', n: 1, f: r => <Bar v={r.spread} max={16} text={`${nf(r.spread, 1)} %`} color={r.spread > 10 ? 'var(--bad)' : 'var(--brand)'} />, cls: r => (r.spread > 10 ? 'bad' : '') },
          { label: 'Tyres built', n: 1, k: 'built' }, { label: 'X-rayed', n: 1, k: 'xr' }, { label: 'Rejects', n: 1, f: r => r.rej || '—', cls: r => (r.rej ? 'bad' : '') }, { label: 'On hold', n: 1, f: r => r.hold || '—', cls: r => (r.hold ? 'warn' : '') }]}
          total={['Total', '', '', '', nf(sum(D.ROLLS, 'built'), 0), nf(sum(D.ROLLS, 'xr'), 0), sum(D.ROLLS, 'rej'), held]} />
      </Card>
      <Card title="Green tyres on hold" sub={`${held} green tyres from rolls R-2609 to R-2612 · before curing`}>
        <Rows data={D.HELD} unit="tyres" height={190} yWidth={70} />
        <KV items={[['Where', 'Green tyre store, bay G-4'], ['Release', 'After the X-ray of the first 10 tyres'], ['Value on hold', `₹${nf((held * 11000) / 1e5, 1)} lakh`]]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="CAL-02 cord tension across the width" sub="% of the set at each let-off brake · band ±3 %"><Chart data={D.TENSION} series={[{ key: 'v', name: 'Tension', type: 'bar' }]} unit="%" dec={0} height={220} yDomain={[80, 106]} barSize={28}
        bands={[{ y1: 97, y2: 103 }]} colorFn={d => (d.v < 94 ? 'var(--bad)' : null)} /></Card>
      <Card title="Where the open cord gaps are" sub="share of the gaps in each zone of the belt width, from the left shoulder · 88 % in zones 1 to 4"><Chart data={D.GAP_ZONES} series={[{ key: 'v', name: 'Gaps', type: 'bar' }]} unit="%" dec={0} height={220} barSize={28}
        colorFn={d => (['Zone 3', 'Zone 4'].includes(d.name) ? null : p.base)} /></Card>
    </div>
  </>;
}
function Xray() {
  const [tab, tabs] = useTabs([{ id: 'live', label: 'Live' }, { id: 'rej', label: 'Rejects' }, { id: 'trace', label: 'Trace' }, { id: 'how', label: 'How it works' }], 'Each truck tyre X-rayed after curing');
  const xr = D.xrRejects(), st = xr.find(x => x.id === 'XR-02'), r = (sum(xr, 'n') / sum(xr, 'checked')) * 100;
  return <Board only={x => x.id === 'SND'} meta="Live · X-ray machines · demo data">
    {tabs}
    <Stats items={[{ label: 'X-ray machines', value: xr.length, sub: 'Sanand · truck and bus radial' }, { label: 'Tyres X-rayed today', value: nf(sum(xr, 'checked'), 0), sub: '100 % of TBR tyres' },
      { label: 'Rejects today', value: nf(r, 2), unit: '%', d: 'Over 0.8 %', up: true, good: false, sub: `${sum(xr, 'n')} tyres` }, { label: 'XR-02 rejects', value: '4.2', unit: '%', d: 'Belt cord spacing', up: true, good: false },
      { label: 'Green tyres on hold', value: sum(D.ROLLS, 'hold'), sub: 'From 4 CAL-02 rolls' }, { label: 'Model confidence', value: nf(avg(xr, 'conf'), 1), unit: '%', sub: 'All machines' }]} />
    {tab === 'live' && <XrayLive st={st} />}
    {tab === 'rej' && <XrayRejects xr={xr} />}
    {tab === 'trace' && <XrayTrace />}
    {tab === 'how' && <>
      <Steps items={[['X-ray and detector', 'A 160 kV tube inside the tyre and a curved line detector take the image of the full tyre in 2 minutes.'], ['AI model on the edge', 'Finds belt and ply cord spacing, bead wire faults, belt edges, splices and foreign matter.'], ['Decision and hold', 'A reject goes to the hold cage. The MRB decides scrap or release.'], ['Trace to the calender', 'The MES links each tyre to its belt rolls. A rise in one class opens a check on the calender.']]} />
      <div className="grid g2">
        <Card title="What it replaces"><p style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.5 }}>An operator looks at each X-ray image on a screen for about 40 seconds. After some hours, small cord gaps are missed. The model checks each image the same way and keeps the image for the customer.</p>
          <KV items={[['Checked', '100 % of TBR tyres'], ['Decision time', 'under 2 s for each image'], ['Classes', D.XR_CLASSES.length], ['Machines', '6 at Sanand']]} /></Card>
        <Card title="Value"><KV items={[['Field failures of belts', 'from 9 to 2 a year'], ['Operator time freed', '3 people a shift'], ['Trace time to the calender', 'from 2 days to 5 minutes'], ['Value a year', '₹140 lakh']]} /></Card>
      </div></>}
  </Board>;
}

/* ============================ 4 · Green tyre camera ============================ */
const GT_CTX = { CHN: { size: '205/55 R16 · 2 stage', width: 218, weight: '9.49' }, SND: { size: '295/80 R22.5', width: 301, weight: '56.3' }, PNE: { size: '90/90-17 · bias', width: 92, weight: '3.18' } };
const gtCtx = st => ({ ...GT_CTX[st.plant], tbm: st.plant === 'CHN' && st.id === 'VIS-GT-01' ? 'TBM-07' : st.serves.split(' to ')[0], splice: f => (st.plant === 'CHN' && st.id === 'VIS-GT-01' ? 8.6 + f.b * 0.8 : 3.2 + f.b * 1.6) });
function GreenLive({ st }) {
  const ms = 1800, tick = useTick(ms), n = 300 + tick, ctx = gtCtx(st), f = frameOf('tyv-gt' + st.plant, GT_W, n), last = Array.from({ length: 10 }, (_, i) => frameOf('tyv-gt' + st.plant, GT_W, n - i));
  const part = x => `Green tyre ${st.plant} ${pad(5180 + (x.n % 900), 4)}`;
  return <>
    <div className="grid g31">
      <Card title={`Live camera · ${st.id}`} sub={`${st.pname} · ${st.serves} · before curing`}>
        <div className="lgb-frame"><Frame scene={greenScene(f, ctx)} f={f} hud={{ station: `${st.id} · ${st.pname} · ${ctx.tbm} drum`, pass: `PASS · ${part(f)}`, gate: 'tyre to the repair rack', fps: 60 }} /></div></Card>
      <Card title="Last 10 decisions" sub="newest first"><Decisions list={last} part={part} ms={ms} extra={x => `splice ${nf(ctx.splice(x), 1)} mm`} /></Card>
    </div>
    <Card title="Station now"><KV items={[['Cameras', `${st.cams} area cameras and 1 laser line`], ['Checked today', nf(st.checked + tick, 0)], ['Rejects', `${nf(st.rej, 2)} %`], ['False rejects', `${nf(st.falseRej, 2)} %`], ['Model confidence', `${nf(st.conf, 1)} %`], ['Uptime', `${nf(st.up, 1)} %`], ['Serves', st.serves], ['Last reject', '6 min ago']]} /></Card>
  </>;
}
function VisionGreen() {
  const p = useTones(), [P] = usePlant(), pid = P?.id || null;
  const [tab, tabs] = useTabs([{ id: 'live', label: 'Live' }, { id: 'rej', label: 'Rejects' }, { id: 'st', label: 'Stations' }, { id: 'how', label: 'How it works' }], 'Each green tyre checked before curing');
  const list = D.stations(pid).filter(s => s.type === 'gt'), st = list.find(s => s.note) || list[0], rj = rate(list), cls = D.gtClasses(list), mach = D.gtMachines(pid), run = D.spliceRun();
  const gal = Array.from({ length: 8 }, (_, i) => { const c = GT_W[i % 4][0], s0 = list[i % list.length], f = forced('tyv-gt' + s0.plant, GT_W, c, 900 + i * 7); return { scene: greenScene(f, gtCtx(s0)), label: f.label }; });
  return <Board meta="Live · green tyre cameras · demo data">
    {tabs}
    <Stats items={[{ label: 'Stations', value: list.length, sub: `${sum(list, 'cams')} cameras · ${P ? P.name : '3 plants'}` }, { label: 'Green tyres checked today', value: nf(sum(list, 'checked'), 0), sub: '100 % checked' },
      { label: 'Rejects', value: nf(rj, 2), unit: '%', sub: `${nf(sum(cls, 'v'), 0)} tyres to repair` }, { label: 'False rejects', value: nf(avg(list, 'falseRej'), 2), unit: '%', sub: 'good tyres sent to a person' },
      { label: 'Found later at X-ray or test', value: 3, sub: 'was 22 a month', d: '86 % less', good: true }, { label: 'Model confidence', value: nf(avg(list, 'conf'), 1), unit: '%', sub: `Uptime ${nf(avg(list, 'up'), 1)} %` }]} />
    {tab === 'live' && <GreenLive st={st} />}
    {tab === 'rej' && <>
      <div className="grid g2">
        <Card title="Rejects by class · today" sub="green tyres sent to the repair rack"><Rows data={cls} unit="tyres" height={200} yWidth={140} /></Card>
        <Card title="Rejects by building machine · today" sub={`the 12 machines with the most rejects · ${P ? P.name : 'all plants'}`}><Rows data={mach} unit="tyres" height={Math.max(200, mach.length * 22)} yWidth={pid ? 70 : 100} colorFn={d => (d.v >= 5 ? 'var(--warn)' : null)} /></Card>
      </div>
      {(!pid || pid === 'CHN') && <div className="grid g21">
        <Card title="Tread splice overlap · last 40 green tyres of 205/55 R16" sub="VIS-GT-01 at TBM-07 · mm · the EX-01 cutter blade changed before tyre 17">
          <Chart data={run} series={[{ key: 'v', name: 'Splice overlap' }]} unit="mm" dec={0} tipDec={1} height={220} yDomain={[0, 12]} refs={[{ y: 6, label: 'Warn 6 mm', color: 'var(--warn)' }, { y: 10, label: 'Build limit 10 mm', color: 'var(--bad)' }]} xRefs={[{ x: '17', label: 'Blade change 09:10' }]} />
        </Card>
        <Finding agent="Vision Quality Agent" lines={['VIS-GT-01 reads a 9 mm tread splice on each 205/55 R16 since 09:10. The camera passes it: the build limit is 10 mm.', 'The same tyres fail radial force at UF-03. A 6 mm reject limit for this size stops them before curing.']}
          facts={[['Splice overlap now', '8.6 to 9.4 mm', 'warn'], ['Of these tyres, rejected at UF-03', '3.1 %', 'bad'], ['Cure cost saved for each stop', '₹410']]} actions={['Set the splice limit to 6 mm for 205/55 R16', 'Reset the EX-01 cutter']} />
      </div>}
      <Card title="Recent rejects" sub="image crop of each reject, sent with the tyre to the repair rack"><Gallery items={gal} /></Card>
    </>}
    {tab === 'st' && <div className="grid g21">
      <Card title="Stations" sub={`${list.length} stations · today`}>
        <Grid rows={list} cols={[{ label: 'Station', f: s => <b style={{ fontWeight: 600 }}>{s.id}</b> }, { label: 'Plant', k: 'pname' }, { label: 'Serves', k: 'serves' }, { label: 'Checked', n: 1, f: s => nf(s.checked, 0) },
          { label: 'Rejects', n: 1, f: s => `${nf(s.rej, 2)} %`, cls: s => (s.note ? s.note[0] : '') }, { label: 'False rejects', n: 1, f: s => `${nf(s.falseRej, 2)} %` }, { label: 'Confidence', n: 1, f: s => `${nf(s.conf, 1)} %` }, { label: 'Uptime', n: 1, f: s => `${nf(s.up, 1)} %` }, { label: 'State', f: stTag }]} />
      </Card>
      <Card title="Rejects by station" sub="% today"><Rows data={list.map(s => ({ name: pid ? s.id : `${s.plant} ${s.id}`, v: s.rej }))} unit="%" dec={2} height={Math.max(200, list.length * 24)} yWidth={pid ? 80 : 110} colorFn={d => (d.v >= 0.6 ? 'var(--warn)' : null)} /></Card>
    </div>}
    {tab === 'how' && <>
      <Steps items={[['Cameras and laser', '2 area cameras look at the crown and the beads while the drum turns. A laser line measures the shape.'], ['AI model on the edge', 'Finds open splices, trapped air, bead turn-up faults and missing components. Measures the tread splice overlap.'], ['Decision and repair rack', 'A reject stops the transfer ring. The tyre goes to the repair rack, not to the press.'], ['Data to the MES', 'The verdict, the splice value and the image go to the green tyre barcode.']]} />
      <div className="grid g2">
        <Card title="What it replaces"><p style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.5 }}>The builder looks at the green tyre at the end of the cycle. An open splice inside the tyre or a small air pocket is hard to see. When it is found at X-ray or uniformity, the tyre is already cured and must be scrapped.</p>
          <KV items={[['Checked', '100 % of the green tyres'], ['Decision time', 'under 1 s, in the drum turn'], ['Classes', GT_W.length], ['Stations', `${D.stations().filter(s => s.type === 'gt').length} in 3 plants`]]} /></Card>
        <Card title="Value"><KV items={[['Cured tyres scrapped for a build fault', 'from 0.42 % to 0.18 %'], ['Repair before curing', '₹410 saved for each tyre'], ['Value a year', '₹96 lakh']]} /></Card>
      </div></>}
  </Board>;
}

/* ============================ 5 · Sidewall and DOT code ============================ */
function SideLive({ st }) {
  const ms = 1500, tick = useTick(ms), n = 300 + tick, ctx = { dot: D.DOT[st.plant] }, f = frameOf('tyv-sw' + st.plant, SW_W, n), last = Array.from({ length: 10 }, (_, i) => frameOf('tyv-sw' + st.plant, SW_W, n - i));
  const part = x => `Tyre ${st.plant} 4926 ${pad(600 + (x.n % 900), 4)}`;
  return <>
    <div className="grid g31">
      <Card title={`Live camera · ${st.id}`} sub={`${st.pname} · ${st.serves} · after trimming`}>
        <div className="lgb-frame"><Frame scene={sideScene(f, ctx)} f={f} hud={{ station: `${st.id} · ${st.pname} · ${st.serves.toLowerCase()}`, pass: `PASS · ${part(f)} · DOT matches the plan`, gate: 'to the hold lane', fps: 30 }} /></div></Card>
      <Card title="Last 10 decisions" sub="newest first"><Decisions list={last} part={part} ms={ms} extra={() => `DOT ${ctx.dot.plant}${ctx.dot.size} ${ctx.dot.opt} ${D.WEEK} · plan OK`} /></Card>
    </div>
    <Card title="Station now"><KV items={[['Cameras', `${st.cams} line cameras, both sidewalls`], ['Checked today', nf(st.checked + tick, 0)], ['Rejects', `${nf(st.rej, 2)} %`], ['False rejects', `${nf(st.falseRej, 2)} %`], ['DOT read rate', '99.7 %'], ['Model confidence', `${nf(st.conf, 1)} %`], ['Uptime', `${nf(st.up, 1)} %`], ['Last reject', '4 min ago']]} /></Card>
  </>;
}
/** The DOT code in its parts, each part checked against the plan of the press. */
function DotParts({ dot, week = D.WEEK, plan = D.WEEK }) {
  const parts = [['DOT', 'DOT', 'Mark'], [dot.plant, dot.plant, 'Plant code'], [dot.size, dot.size, 'Size code'], [dot.opt, dot.opt, 'Option code'], [week, plan, 'Week and year']];
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>{parts.map(([v, pl, l]) => { const ok = v === pl;
    return <div key={l} style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '8px 10px', background: ok ? 'var(--bg)' : 'var(--bad-soft)' }}>
      <div style={{ fontFamily: 'var(--mono, monospace)', fontSize: 17, fontWeight: 700, color: ok ? 'var(--text)' : 'var(--bad)' }}>{v}</div>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l}</div>
      <div style={{ fontSize: 11.5, color: ok ? 'var(--good)' : 'var(--bad)', fontWeight: 600 }}>{ok ? (l === 'Mark' ? 'Found' : 'Matches the plan') : `Plan ${pl}`}</div></div>; })}</div>;
}
function VisionSidewall() {
  const p = useTones(), [P] = usePlant(), pid = P?.id || null;
  const [tab, tabs] = useTabs([{ id: 'live', label: 'Live' }, { id: 'rej', label: 'Rejects' }, { id: 'dot', label: 'DOT code' }, { id: 'how', label: 'How it works' }], 'Each cured tyre checked at final finish');
  const list = D.stations(pid).filter(s => s.type === 'sw'), st = list.find(s => s.note) || list[0], rj = rate(list), cls = D.swClasses(list), reads = D.dotReads(pid), hrs = D.dotHours(pid);
  const mm = D.DOT_MM.filter(x => !pid || x.plant === pid), nReads = sum(reads, 'reads'), nMis = sum(reads, 'mis'), nMm = sum(reads, 'mm');
  const gal = Array.from({ length: 8 }, (_, i) => { const c = SW_W[[2, 0, 1, 2, 4, 3, 2, 0][i]][0], s0 = list[i % list.length], f = forced('tyv-sw' + s0.plant, SW_W, c, 900 + i * 7); return { scene: sideScene(f, { dot: D.DOT[s0.plant] }), label: f.label }; });
  const hourly = D.HOURS.map((name, i) => { const r = rng('tyv-swh' + (pid || 'all') + i); const n = Math.round((sum(cls, 'v') / 24) * (0.7 + r() * 0.6)); return { name, v: n }; });
  return <Board meta="Live · sidewall and DOT cameras · demo data">
    {tabs}
    <Stats items={[{ label: 'Stations', value: list.length, sub: `${sum(list, 'cams')} cameras · ${P ? P.name : '3 plants'}` }, { label: 'Tyres checked today', value: nf(sum(list, 'checked'), 0), sub: '100 % checked' },
      { label: 'Rejects', value: nf(rj, 2), unit: '%', sub: `${nf(sum(cls, 'v'), 0)} tyres` }, { label: 'DOT codes read', value: nf(((nReads - nMis) / nReads) * 100, 2), unit: '%', sub: `${nf(nMis, 0)} sent to a person` },
      { label: 'DOT mismatches', value: nMm, d: nMm > 5 ? 'Against the plan' : null, up: true, good: nMm > 5 ? false : null, sub: nMm > 5 ? '' : 'Against the plan' }, { label: 'Model confidence', value: nf(avg(list, 'conf'), 1), unit: '%', sub: `Uptime ${nf(avg(list, 'up'), 1)} %` }]} />
    {tab === 'live' && <SideLive st={st} />}
    {tab === 'rej' && <>
      <div className="grid g2">
        <Card title="Rejects by class · today" sub="cured tyres sent to the hold lane"><Rows data={cls} unit="tyres" height={210} yWidth={130} /></Card>
        <Card title="Rejects by hour · last 24 hours" sub={P ? P.name : 'all plants'}><Chart data={hourly} series={[{ key: 'v', name: 'Rejects', type: 'bar' }]} unit="tyres" dec={0} height={210} barSize={14} /></Card>
      </div>
      {(!pid || pid === 'CHN') && <div className="grid g21">
        <Card title="Bulges and blisters by curing press · Oragadam today" sub="tyres · each tyre is linked to its press by the barcode"><Rows data={D.BULGE_PRESS} unit="tyres" height={200} yWidth={70} colorFn={d => (d.v > 5 ? 'var(--bad)' : null)} /></Card>
        <Finding agent="Vision Quality Agent" lines={['11 of the 18 bulges and blisters today come from press CP-114.', 'The CP-114 bladder loses 0.6 bar in each cure. Low inside pressure gives under-cure and blisters in the sidewall.']}
          facts={[['CP-114 bladder', '412 of 450 cures', 'warn'], ['Pressure loss in the cure', '0.6 bar · limit 0.3', 'bad'], ['CP-114 tyres to check', '44 since 06:00']]} actions={['Change the CP-114 bladder at the next mould change', 'Hold the CP-114 tyres for a cure check']} />
      </div>}
      <Card title="Recent rejects" sub="image crop of each reject, kept for the customer complaint file"><Gallery items={gal} /></Card>
    </>}
    {tab === 'dot' && <>
      <Card title="DOT code of the tyre now" sub={`${st.id} · each part is checked against the MES plan of the press that cured the tyre`}><DotParts dot={D.DOT[st.plant]} /></Card>
      <div className="grid g2">
        <Card title="DOT reads by plant · today" sub="read by the model · sent to a person · against the plan">
          <Grid rows={reads} cols={[{ label: 'Plant', k: 'name' }, { label: 'Reads', n: 1, f: r => nf(r.reads, 0) }, { label: 'Read rate', n: 1, f: r => `${nf(((r.reads - r.mis) / r.reads) * 100, 2)} %` }, { label: 'Misreads', n: 1, f: r => nf(r.mis, 0) },
            { label: 'Mismatches', n: 1, f: r => r.mm, cls: r => (r.mm > 5 ? 'bad' : r.mm ? 'warn' : '') }]} total={['Total', nf(nReads, 0), `${nf(((nReads - nMis) / nReads) * 100, 2)} %`, nf(nMis, 0), nMm]} />
        </Card>
        <Card title="Misreads and mismatches · last 24 hours" sub="misread % of the reads · bars: mismatches against the plan" actions={<Leg items={[['Mismatches', 'var(--bad)'], ['Misread %', p.main, 1]]} />}>
          <Chart data={hrs} series={[{ key: 'mm', name: 'Mismatches', type: 'bar', color: 'var(--bad)' }]} unit="tyres" dec={0} height={120} barSize={12} />
          <Chart data={hrs} series={[{ key: 'mis', name: 'Misreads' }]} unit="%" dec={1} tipDec={2} height={120} />
        </Card>
      </div>
      <div className="grid g21">
        <Card title="Mismatches against the plan · today" sub="the code on the tyre is not the code of the order">
          <Grid rows={mm} cols={[{ label: 'Plant', k: 'plant' }, { label: 'Press', k: 'press' }, { label: 'Mould', k: 'mould' }, { label: 'Read', f: r => <span style={{ fontFamily: 'var(--mono, monospace)' }}>{r.read}</span> },
            { label: 'Plan', f: r => <span style={{ fontFamily: 'var(--mono, monospace)' }}>{r.plan}</span> }, { label: 'Part', k: 'part', cls: () => 'bad' }, { label: 'Tyres', n: 1, k: 'n' }, { label: 'Action', k: 'act' }]} />
          {!mm.length && <div className="ppx-note">No mismatch today.</div>}
        </Card>
        {(!pid || pid === 'CHN') ? <Finding agent="Vision Quality Agent" lines={['38 tyres from presses CP-061 and CP-062 have the week code 4826. The plan is 4926.', 'The week inserts of the two moulds were not changed on Monday. The camera held each tyre at final finish.']}
          facts={[['Tyres with a wrong week', '38 · all on hold', 'bad'], ['Tyres shipped with a wrong code', '0'], ['Moulds with an old insert', '2 of 220']]} actions={['Change the week inserts of CP-061 and CP-062', 'Add the insert check to the mould change list']} />
          : <Card title="DOT code at this plant"><KV items={[['Mismatches today', String(nMm)], ['Misreads', nf(nMis, 0)], ['Week code', '4926']]} /></Card>}
      </div>
    </>}
    {tab === 'how' && <>
      <Steps items={[['Cameras and light', 'Line cameras with low-angle light scan both sidewalls while the tyre turns once.'], ['AI model and OCR', 'Finds blemish, flow cracks, bulges and flash. Reads the DOT code and the serial with OCR.'], ['Check against the plan', 'Each part of the DOT code is checked against the MES order of the press. A mismatch holds the tyre.'], ['Data to the MES', 'Verdict, DOT read and image go to the tyre barcode. A rise by press opens a check on the press.']]} />
      <div className="grid g2">
        <Card title="What it replaces"><p style={{ margin: '0 0 12px', fontSize: 13, lineHeight: 1.5 }}>A person turns each tyre by hand and reads the DOT code. Black text on black rubber is hard to read at line speed. A wrong week code found by a customer means a recall of the lot.</p>
          <KV items={[['Checked', '100 % of the cured tyres'], ['Decision time', 'under 2 s'], ['Classes', SW_W.length], ['Stations', `${D.stations().filter(s => s.type === 'sw').length} in 3 plants`]]} /></Card>
        <Card title="Value"><KV items={[['DOT code errors at the customer', 'from 6 to 0 a year'], ['Inspectors moved to other work', '9 people'], ['Value a year', '₹118 lakh']]} /></Card>
      </div></>}
  </Board>;
}

/* ============================ 6 · Tyre traceability ============================ */
const COLS = [['Compound', ['mb', 'fb']], ['Components', ['tread', 'belt', 'bead']], ['Building', ['build']], ['Curing', ['cure']], ['Final finish tests', ['uf', 'xr', 'sw']], ['Warehouse', ['wh']]];
const EDGES = [['mb', 'fb'], ['fb', 'tread'], ['fb', 'belt'], ['fb', 'bead'], ['tread', 'build'], ['belt', 'build'], ['bead', 'build'], ['build', 'cure'], ['cure', 'uf'], ['cure', 'xr'], ['cure', 'sw'], ['uf', 'wh'], ['xr', 'wh'], ['sw', 'wh']];
const BW = 196, BH = 86, GX = 34, TOP = 30;
function boxPos() {
  const pos = {}; COLS.forEach(([, keys], c) => { const x = 8 + c * (BW + GX), n = keys.length;
    keys.forEach((k, i) => { const y = n === 1 ? TOP + 116 : n === 2 ? TOP + 50 + i * 132 : TOP + i * 116; pos[k] = { x, y }; }); });
  return pos;
}
/** Genealogy of one tyre as a flow from compound to warehouse. The step that explains a reject is red; the test that found it has a red outline. */
function Genealogy({ T, sel, onSel }) {
  const pos = boxPos(), Wd = 8 + COLS.length * (BW + GX) - GX + 8, Ht = TOP + 3 * 116 - 30 + 8;
  const path = T.bad ? new Set([T.bad, 'build', 'cure', T.hit]) : new Set();
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  return <svg viewBox={`0 0 ${Wd} ${Ht}`} style={{ width: '100%', display: 'block' }} role="img" aria-label={`Genealogy of tyre ${T.id}`}>
    <defs><marker id="tyv-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--line-2)" /></marker>
      <marker id="tyv-arr-bad" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--bad)" /></marker></defs>
    {COLS.map(([t], c) => <text key={t} x={8 + c * (BW + GX)} y={14} fontSize="11.5" fontWeight="650" fill="var(--muted)">{t.toUpperCase()}</text>)}
    {EDGES.map(([a, b]) => { const A = pos[a], B = pos[b], hot = path.has(a) && path.has(b);
      const d = a === 'mb' ? `M${A.x + BW / 2} ${A.y + BH} L${B.x + BW / 2} ${B.y - 2}` : `M${A.x + BW} ${A.y + BH / 2} C${A.x + BW + GX / 2} ${A.y + BH / 2} ${B.x - GX / 2} ${B.y + BH / 2} ${B.x - 2} ${B.y + BH / 2}`;
      return <path key={a + b} d={d} fill="none" stroke={hot ? 'var(--bad)' : 'var(--line-2)'} strokeWidth={hot ? 2 : 1.2} markerEnd={`url(#tyv-arr${hot ? '-bad' : ''})`} />; })}
    {Object.entries(pos).map(([k, { x, y }]) => { const [title, kv] = T.steps[k], [l1, ...rest] = title.split(' · '), bad = T.bad === k, hit = T.hit === k, on = sel === k;
      const skip = kv.length === 1 && kv[0][0] === 'Not needed';
      return <g key={k} onClick={() => onSel(k)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={BW} height={BH} rx="8" fill={bad ? 'var(--bad-soft)' : 'var(--bg)'} stroke={on ? 'var(--brand)' : bad || hit ? 'var(--bad)' : 'var(--line)'} strokeWidth={on || bad || hit ? 2 : 1} strokeDasharray={hit && !on ? '5 3' : undefined} />
        <text x={x + 10} y={y + 18} fontSize="12" fontWeight="650" fill={skip ? 'var(--muted)' : 'var(--text)'}>{l1}</text>
        {(bad || hit) && <g><rect x={x + BW - 74} y={y + 7} width="66" height="16" rx="3" fill="var(--bad)" /><text x={x + BW - 41} y={y + 18.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">{bad ? 'CAUSE' : 'FOUND HERE'}</text></g>}
        {!bad && !hit && !skip && <circle cx={x + BW - 14} cy={y + 14} r="4.5" fill={T.st === 'good' || !path.has(k) ? 'var(--good)' : 'var(--warn)'} />}
        <text x={x + 10} y={y + 33} fontSize="10.5" fill="var(--muted)">{cut(rest.join(' · ') || ' ', 30)}</text>
        {kv.slice(0, 3).map(([a, b], i) => <text key={a} x={x + 10} y={y + 50 + i * 14} fontSize="10.5" fill={skip ? 'var(--muted)' : 'var(--text-2)'}>{cut(`${a}: ${b}`, 33)}</text>)}
      </g>; })}
  </svg>;
}
const ACTIONS = {
  'CHN 4926 0518 2207': ['Hold the 205/55 R16 tyres with EX-01 tread after 09:10', 'Reset the EX-01 cutter to 4 mm'],
  'SND 4926 0207 0431': ['Keep the 96 green tyres from rolls R-2609 to R-2612 on hold', 'Check CAL-02 let-off brake 3'],
};
function Traceability() {
  const [q, setQ] = useState(''), [id, setId] = useState(D.TRACE[1].id), T = D.TRACE.find(t => t.id === id), [sel, setSel] = useState(null);
  const step = sel || T.bad || 'uf', [title, kv] = T.steps[step];
  const list = D.TRACE.filter(t => !q || (t.id + t.size + t.verdict).toLowerCase().includes(q.toLowerCase()));
  const pick = t => { setId(t.id); setSel(null); };
  const same = T.plant === 'CHN' && T.bad ? [['Built with EX-01 tread since 09:10', '1,380 tyres'], ['Rejected at UF-03', '40 tyres'], ['Graded B', '61 tyres'], ['To grind and test again', '101 tyres']]
    : T.bad ? [['Tyres built from rolls R-2609 to R-2612', `${nf(sum(D.ROLLS.slice(6, 10), 'built'), 0)} tyres`], ['X-rayed', `${sum(D.ROLLS.slice(6, 10), 'xr')} tyres`], ['Rejected for belt cord spacing', `${sum(D.ROLLS, 'rej')} tyres`], ['Green tyres on hold', '96']]
    : [['Tyres from the same final batch', '412'], ['Of these, rejected', '3 · not linked to the batch'], ['Same press today', '58 tyres · all grade A']];
  return <Board noBar>
    <div className="lgb-bar"><div className="lgb-scope"><b>Tyre traceability</b> · select a tyre or scan a barcode · each tyre is linked to {Object.keys(T.steps).length} steps and 23 records in the MES</div><div className="lgb-meta"><span className="live" />MES genealogy · demo data</div></div>
    <Stats items={[{ label: 'Tyres with full genealogy today', value: nf(GROUP.made * (14 / 24), 0), sub: 'All 3 plants' }, { label: 'Records linked to each tyre', value: 23, sub: 'Batches, rolls, machines, tests' },
      { label: 'Time to trace one tyre', value: 2, unit: 's', sub: 'was 4 h from paper' }, { label: 'Suspect tyres found by trace', value: 174, sub: '96 green · 40 radial force · 38 DOT' },
      { label: 'Tyres shipped with a known fault', value: 0, sub: 'this month', good: true, d: 'None' }]} />
    <Card title="Tyres" sub="select a tyre to see its genealogy" actions={<input className="ppx-find" style={{ width: 240 }} placeholder="Barcode, size or verdict" value={q} onChange={e => setQ(e.target.value)} aria-label="Find a tyre" />}>
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>{list.map(t => <button key={t.id} className={`ppx-pt ${t.id === id ? 'on' : ''}`} onClick={() => pick(t)}>
          <b style={{ fontFamily: 'var(--mono, monospace)' }}>{t.id}</b>
          <div><span>{t.size}</span></div>
          <div><span>{PLANT[t.plant].name}</span><Tag c={t.st}>{t.verdict}</Tag></div></button>)}
          {!list.length && <div className="ppx-note">No tyre matches.</div>}</div>
      </Card>
      <Card title={`Genealogy · ${T.id}`} sub={`${T.size} · ${PLANT[T.plant].name} · select a step to see its record`} actions={<Tag c={T.st}>{T.verdict}</Tag>}>
        <Genealogy T={T} sel={step} onSel={setSel} />
        <div className="ppx-note" style={{ marginTop: 8 }}>{T.sum}</div>
      </Card>
    <div className="grid g3">
      <Card title={`Step record · ${title.split(' · ')[0]}`} sub={title.split(' · ').slice(1).join(' · ') || 'from the MES'} actions={T.bad === step ? <Tag c="bad">Cause</Tag> : T.hit === step ? <Tag c="bad">Found here</Tag> : null}>
        <KV items={kv} />
        <div className="ppx-chips" style={{ marginTop: 12 }}>{Object.keys(T.steps).map(k => <button key={k} className={`ppx-chip ${k === step ? 'on' : ''}`} onClick={() => setSel(k)}>{T.steps[k][0].split(' · ')[0]}</button>)}</div>
      </Card>
      <Card title={T.bad ? 'Other tyres with the same cause' : 'Other tyres of the same lot'} sub={T.where}><KV items={same} /></Card>
      {T.bad ? <Finding agent="Vision Quality Agent" lines={[T.verdict + '.', T.sum]} facts={[['Cause step', T.steps[T.bad][0], 'bad'], ['Found at', T.steps[T.hit][0]]]} actions={ACTIONS[T.id]} />
        : <Card title="Tyre summary" actions={<Tag c="good">Good</Tag>}><p style={{ margin: '0 0 10px', fontSize: 13, lineHeight: 1.5 }}>{T.sum}</p><KV items={[['Where', T.where], ['Steps in the window', `${Object.keys(T.steps).length - 1} of ${Object.keys(T.steps).length - 1}`]]} /></Card>}
    </div>
  </Board>;
}

export default {
  'quality-overview': QualityOverview,
  uniformity: Uniformity,
  xray: Xray,
  'vision-green': VisionGreen,
  'vision-sidewall': VisionSidewall,
  traceability: Traceability,
};
