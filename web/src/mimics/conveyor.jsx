/* Conveyor health: belt vision view (L2), tray vision view (L2) and conveyor network map (L1).
   Camera scenes are drawn in SVG (no photos). Detections come from the live vision tags; positions inside a frame are
   deterministic per 10 s tick (hash of belt + tick), so a frame is stable within a tick and changes on the next one. */
import React, { useState } from 'react';
import { Mimic, Equip, Val, Lbl, Title, Zone, Motor, MiniTrend, Gauge, Lamp, Tank, stateOf, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { Seg } from '../components/ui.jsx';
import { hash } from '../shared/engine.js';
import beltMeta, { TRAYS } from './conveyor-data.jsx';

const rnd = s => hash(s) / 4294967296;
const SEV = { bad: '#ff5a4f', warn: '#f5b83d', good: '#4fd08a', info: '#8ecbff' };
const SEV_TXT = { bad: 'Act now', warn: 'Plan repair', good: 'OK', info: 'Monitor' };
const worst = l => (l.includes('bad') ? 'bad' : l.includes('warn') ? 'warn' : 'good');
const stamp = () => new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }).replace(',', '') + ' IST';
/** Live read outside <Mimic>. */
const reader = (c, tick) => (a, t) => { const def = c.db.tagDef(a, t); const v = def ? c.db.live(a, t, tick) : null; return { v, def, st: stateOf(def, v) }; };

/* ---------------- camera chrome ---------------- */
function CamDefs() {
  return <defs>
    <radialGradient id="cv-light" cx=".5" cy=".25" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".6" stopColor="#fff" stopOpacity=".03" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></radialGradient>
    <linearGradient id="cv-line" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
    <linearGradient id="cv-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d858f" /><stop offset=".5" stopColor="#555c66" /><stop offset="1" stopColor="#3a4048" /></linearGradient>
    <radialGradient id="cv-sinter" cx=".5" cy=".5" r=".7"><stop offset="0" stopColor="#c46a2c" /><stop offset=".55" stopColor="#8a3519" /><stop offset="1" stopColor="#3b1a12" /></radialGradient>
    <radialGradient id="cv-glow" cx=".5" cy=".5" r=".6"><stop offset="0" stopColor="#ff8a3c" stopOpacity=".2" /><stop offset="1" stopColor="#ff8a3c" stopOpacity="0" /></radialGradient>
  </defs>;
}
/** Camera frame: clipped dark scene with id, REC dot, timestamp and footer text. Children are drawn in local coordinates (0,0)-(w,h). */
function Cam({ x, y, w, h, id, title, foot, children, mode = 'LIVE' }) {
  const cid = `cvc-${id}`;
  return <g transform={`translate(${x} ${y})`}>
    <clipPath id={cid}><rect width={w} height={h} rx="5" /></clipPath>
    <g clipPath={`url(#${cid})`}>
      <rect width={w} height={h} fill="#14181d" />
      {children}
      <rect width={w} height={18} fill="#000" opacity=".55" /><rect y={h - 17} width={w} height={17} fill="#000" opacity=".55" />
      {mode === 'LIVE' ? <><circle cx="11" cy="9" r="3.5" fill="#ff4d43" className="cv-rec" /><text x="19" y="12.5" style={HUD}>REC</text></> : <text x="8" y="12.5" style={{ ...HUD, fill: '#f5b83d' }}>EVIDENCE</text>}
      <text x={mode === 'LIVE' ? 46 : 66} y="12.5" style={HUD}>{id} · {title}</text>
      <text x={w - 8} y="12.5" textAnchor="end" style={HUD}>{w < 400 ? stamp().slice(11) : stamp()}</text>
      <text x="8" y={h - 5} style={HUD}>{foot}</text>
      {w >= 400 && <text x={w - 8} y={h - 5} textAnchor="end" style={{ ...HUD, opacity: 0.7 }}>25 fps · edge GPU</text>}
    </g>
    <rect width={w} height={h} rx="5" className="m-edge" />
  </g>;
}
const HUD = { fill: '#e8edf2', fontSize: 9.5, fontFamily: 'var(--mono)', letterSpacing: '.03em' };
/** Detection box with class label and confidence. Click opens the asset. */
function Det({ x, y, w, h, label, conf, sev = 'info', a, thin, below, lx = 0 }) {
  const m = useMimic(); const col = SEV[sev];
  const txt = conf != null ? `${label} ${conf.toFixed(2)}` : label; const tw = txt.length * 5.3 + 8;
  const ty = below ? y + h + 2 : y - 13;
  const k = Math.min(8, w / 3, h / 3);
  return <g onClick={e => { e.stopPropagation(); a && m.select(a); }} style={{ cursor: a ? 'pointer' : 'default' }}>
    <rect x={x} y={y} width={w} height={h} fill={col} fillOpacity={thin ? 0 : 0.07} stroke={col} strokeWidth={thin ? 0.8 : 1.6} strokeOpacity={thin ? 0.7 : 1} />
    {!thin && <path d={`M${x} ${y + k}V${y}H${x + k}M${x + w - k} ${y}H${x + w}V${y + k}M${x + w} ${y + h - k}V${y + h}H${x + w - k}M${x + k} ${y + h}H${x}V${y + h - k}`} fill="none" stroke={col} strokeWidth="3" />}
    <rect x={x - 1 + lx} y={ty} width={tw} height={12} fill={col} fillOpacity={thin ? 0.75 : 1} />
    <text x={x + 3 + lx} y={ty + 9} style={{ fontSize: 9, fontFamily: 'var(--mono)', fill: '#0c1014', fontWeight: 700 }}>{txt}</text>
  </g>;
}

/* ---------------- belt top camera (perspective) ---------------- */
function TopCam({ x, y, w, h, b, meta, L, tick, dets }) {
  const cx = w / 2, H = h;
  const P = t => { const u = Math.pow(1 - t, 1.6); return { y: 30 + (H - 44) * u, s: 0.26 + 0.74 * u }; };
  const mis = L(b.vs, 'mistrack'); const offPx = Math.min(60, ((mis.v || 0) / (meta.w / 2)) * 150) * meta.dir;
  const edge = (half, off = 0, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const p = P(i / n); return [cx + (half + off) * p.s, p.y]; });
  const poly = (l, r) => [...l, ...r.slice().reverse()].map(p => p.join(',')).join(' ');
  const path = pts => 'M' + pts.map(p => p.join(' ')).join('L');
  const seed = `${b.id}-top-${tick}`;
  const lumps = Array.from({ length: 170 }, (_, i) => { const t = rnd(seed + 'lt' + i) * 0.96, p = P(t); const lat = (rnd(seed + 'lx' + i) - 0.5) * 2 * 82; const r = (1.6 + rnd(seed + 'lr' + i) * 4.2) * p.s; return { x: cx + (lat + offPx) * p.s, y: p.y, r, sh: rnd(seed + 'ls' + i) }; });
  const d = k => dets.find(q => q.key === k);
  const ov = d('oversize'), sp = d('spillage'), ed = d('edge'), mt = d('mistrack');
  const po = P(0.34), pe = P(0.07), ps = P(0.3), pm = P(0.36), pm2 = P(0.6);
  const ox = cx + (-18 + offPx + rnd(seed + 'ox') * 40) * po.s, er = cx + (150 + offPx) * pe.s;
  return <Cam x={x} y={y} w={w} h={h} id={`${b.vs}-T`} title={`TOP · ${b.id} @ ${meta.cam} m`} foot={`${(L(b.id, 'speed').v || 0).toFixed(2)} m/s · ${Math.round(L(b.id, 'load').v || 0).toLocaleString('en-IN')} t/h`}>
    {/* gallery floor, stringers, idler frames */}
    <polygon points={poly(edge(-260), edge(260))} fill="#1d2228" />
    <polygon points={poly(edge(205), edge(250))} fill="#262c33" />
    {[0.02, 0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86].map(t => { const p = P(t); return <g key={t}>
      <line x1={cx - 190 * p.s} y1={p.y} x2={cx + 190 * p.s} y2={p.y} stroke="#59616b" strokeWidth={4 * p.s} />
      <line x1={cx - 186 * p.s} y1={p.y - 2 * p.s} x2={cx - 150 * p.s} y2={p.y - 14 * p.s} stroke="#8a929c" strokeWidth={5 * p.s} strokeLinecap="round" />
      <line x1={cx + 186 * p.s} y1={p.y - 2 * p.s} x2={cx + 150 * p.s} y2={p.y - 14 * p.s} stroke="#8a929c" strokeWidth={5 * p.s} strokeLinecap="round" />
    </g>; })}
    <path d={path(edge(-190))} stroke="#6b737d" strokeWidth="2.5" fill="none" /><path d={path(edge(190))} stroke="#6b737d" strokeWidth="2.5" fill="none" />
    <path d={path(edge(252))} stroke="#8d7a2e" strokeWidth="1.6" fill="none" /><path d={path(edge(244))} stroke="#8d7a2e" strokeWidth="1" fill="none" opacity=".7" />
    {/* belt: troughed, wings lighter, material stream in the centre */}
    <polygon points={poly(edge(-150, offPx), edge(150, offPx))} fill="#2a2e34" />
    <polygon points={poly(edge(-150, offPx), edge(-98, offPx))} fill="#363b42" /><polygon points={poly(edge(98, offPx), edge(150, offPx))} fill="#30353c" />
    <polygon points={poly(edge(-88, offPx), edge(88, offPx))} fill={meta.col} />
    {lumps.map((l, i) => <ellipse key={i} cx={l.x} cy={l.y} rx={l.r * 1.25} ry={l.r * 0.8} fill={l.sh > 0.5 ? '#fff' : '#000'} opacity={l.sh > 0.5 ? 0.03 + (l.sh - 0.5) * 0.14 : 0.12 + l.sh * 0.3} />)}
    {ed && <polygon points={`${er + 1},${pe.y - 16} ${er - 9},${pe.y - 9} ${er - 5},${pe.y - 2} ${er - 12},${pe.y + 6} ${er + 2},${pe.y + 14}`} fill="#1d2228" />}
    {ov && <polygon points={`${ox - 13 * po.s},${po.y + 5 * po.s} ${ox - 9 * po.s},${po.y - 9 * po.s} ${ox + 6 * po.s},${po.y - 11 * po.s} ${ox + 15 * po.s},${po.y - 2 * po.s} ${ox + 9 * po.s},${po.y + 8 * po.s}`} fill={ov.plate ? '#9aa3ad' : '#6d6258'} stroke="#111" strokeWidth=".8" />}
    {sp && <path d={`M${cx - 250 * ps.s} ${ps.y + 4} q${18 * ps.s} ${-26 * ps.s} ${40 * ps.s} ${-8 * ps.s} q${12 * ps.s} ${-10 * ps.s} ${26 * ps.s} ${8 * ps.s} z`} fill={meta.col} stroke="#000" strokeOpacity=".4" />}
    <rect width={w} height={h} fill="url(#cv-light)" />
    {/* tracking overlay: structure centre line, detected belt edges, offset */}
    <path d={path(edge(0))} stroke="#fff" strokeOpacity=".45" strokeDasharray="5 5" strokeWidth="1" fill="none" />
    <path d={path(edge(-150, offPx))} stroke={SEV[mis.st]} strokeWidth="1.6" fill="none" /><path d={path(edge(150, offPx))} stroke={SEV[mis.st]} strokeWidth="1.6" fill="none" />
    <path d={path(edge(0, offPx))} stroke={SEV[mis.st]} strokeWidth="1" fill="none" />
    <g transform={`translate(${cx - 62} ${h - 44})`}><rect width="124" height="18" rx="3" fill="#000" opacity=".65" stroke={SEV[mis.st]} /><text x="62" y="12.5" textAnchor="middle" style={{ ...HUD, fill: SEV[mis.st], fontWeight: 700 }}>offset {Math.round(mis.v || 0)} mm {meta.dir > 0 ? 'R' : 'L'}</text></g>
    {mt && <Det x={cx + (150 + offPx) * pm.s - 30} y={pm2.y} w={52} h={pm.y - pm2.y} label="Misalignment" conf={mt.conf} sev={mt.sev} a={b.vs} />}
    {ed && <Det x={er - 20} y={pe.y - 22} w={30} h={40} label="Edge damage" conf={ed.conf} sev={ed.sev} a={b.vs} lx={er > w - 120 ? -62 : 0} />}
    {ov && <Det x={ox - 19 * po.s} y={po.y - 16 * po.s} w={40 * po.s} h={30 * po.s} label={ov.plate ? 'Foreign object' : 'Oversize lump'} conf={ov.conf} sev={ov.sev} a={b.vs} />}
    {sp && <Det x={cx - 256 * ps.s} y={ps.y - 30 * ps.s} w={78 * ps.s} h={40 * ps.s} label="Spillage" conf={sp.conf} sev={sp.sev} a={b.vs} />}
  </Cam>;
}

/* ---------------- belt underside camera (line light, plan view of the bottom cover) ---------------- */
function UnderCam({ x, y, w, h, b, meta, L, tick, dets }) {
  const bx = 44, bw = w - 88; const mm = bw / meta.w;
  const seed = `${b.id}-und-${tick}`;
  const rip = dets.find(q => q.key === 'rip'), spl = dets.find(q => q.key === 'splice'), ed = dets.find(q => q.key === 'edge'), minor = dets.filter(q => q.sev === 'info');
  const ev = rip || spl || ed;                      // major defect: show its last pass as evidence
  const jx = n => (rnd(seed + 'j' + n) - 0.5) * 5;  // small frame-to-frame jitter
  const ripLen = rip ? Math.min(h - 96, rip.size * mm * 1.15) : 0, rx = bx + 180 * mm + jx(1), ry = (h - ripLen) / 2 + jx(2);
  const sy = 122 + jx(3);
  const tear = dx => { let px = rx + dx; return `M${px} ${ry} ` + Array.from({ length: 28 }, (_, i) => { px = rx + dx + (px - rx - dx) * 0.6 + (rnd(b.id + 'rz' + i) - 0.5) * 3.2; return `L${px.toFixed(1)} ${(ry + ((i + 1) / 28) * ripLen).toFixed(1)}`; }).join(' '); };
  const mi = minor.length ? minor[tick % minor.length] : null;
  const showMinor = !ev && mi && rnd(seed + 'show') < 0.7;
  const showSplice = !ev && !showMinor;
  return <Cam x={x} y={y} w={w} h={h} id={`${b.vs}-U`} title={`UNDERSIDE · ${b.id}`} mode={ev ? 'EVIDENCE' : 'LIVE'} foot={ev ? `last pass of defect · belt position ${ev.pos} m` : `bottom cover · line light · ${meta.w} mm belt`}>
    <rect x="0" y="0" width={bx - 6} height={h} fill="#20252b" /><rect x={w - bx + 6} y="0" width={bx - 6} height={h} fill="#20252b" />
    <rect x={bx - 14} y="0" width="8" height={h} fill="url(#cv-steel)" /><rect x={w - bx + 6} y="0" width="8" height={h} fill="url(#cv-steel)" />
    <rect x={bx} y="0" width={bw} height={h} fill="#33383f" />
    {Array.from({ length: 26 }, (_, i) => <line key={i} x1={bx + rnd(seed + 's' + i) * bw} y1={rnd(seed + 'sa' + i) * h} x2={bx + rnd(seed + 's' + i) * bw + 1} y2={rnd(seed + 'sa' + i) * h + 30 + rnd(seed + 'sb' + i) * 90} stroke="#fff" strokeOpacity=".05" strokeWidth="1.2" />)}
    {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={bx + rnd(seed + 'e' + i) * bw} cy={rnd(seed + 'f' + i) * h} rx={8 + rnd(seed + 'g' + i) * 16} ry={4 + rnd(seed + 'h' + i) * 6} fill="#000" opacity=".1" />)}
    <rect x="0" y={h * 0.3} width={w} height={h * 0.34} fill="url(#cv-line)" />
    {/* splice: bias band across the belt */}
    {(spl || showSplice) && <g>
      <polygon points={`${bx},${sy + 40} ${bx + bw},${sy - 40} ${bx + bw},${sy + 10} ${bx},${sy + 90}`} fill="#343940" />
      <path d={`M${bx} ${sy + 40} L${bx + bw} ${sy - 40} M${bx} ${sy + 90} L${bx + bw} ${sy + 10}`} stroke="#6a727c" strokeWidth="1" />
      {spl && <path d={`M${bx + bw * 0.42} ${sy + 40 - 80 * 0.42} l22 -3 l24 -7 l20 -2 l26 -9`} stroke="#07090b" strokeWidth={Math.min(7, 1.5 + spl.size * 0.55)} fill="none" strokeLinecap="round" />}
      {spl && <path d={`M${bx + bw * 0.42} ${sy + 43 - 80 * 0.42} l22 -3 l24 -7 l20 -2 l26 -9`} stroke="#c9d1da" strokeOpacity=".5" strokeWidth="1" fill="none" />}
    </g>}
    {/* longitudinal cut on a fixed line 180 mm from the left edge */}
    {rip && <g>
      <path d={tear(0)} stroke="#050607" strokeWidth="3.4" fill="none" strokeLinejoin="round" strokeLinecap="round" /><path d={tear(0)} stroke="#050607" strokeWidth="6" strokeOpacity=".35" fill="none" strokeLinecap="round" />
      <path d={tear(2.4)} stroke="#d5dbe2" strokeOpacity=".4" strokeWidth=".9" fill="none" />
      {Array.from({ length: 7 }, (_, i) => <line key={i} x1={rx - 5} y1={ry + 10 + (i / 7) * (ripLen - 14)} x2={rx + 7} y2={ry + 13 + (i / 7) * (ripLen - 14)} stroke="#b9862f" strokeOpacity=".6" strokeWidth=".8" />)}
    </g>}
    {ed && !rip && <polygon points={`${bx + bw + 1},${90} ${bx + bw - 16},${104} ${bx + bw - 9},${122} ${bx + bw - 24},${140} ${bx + bw - 12},${162} ${bx + bw - 20},${178} ${bx + bw + 1},${196}`} fill="#20252b" />}
    {showMinor && <ellipse cx={bx + 60 + rnd(seed + 'mx') * (bw - 120)} cy={h / 2 + jx(5) * 4} rx="26" ry="15" fill="#4a5058" opacity=".8" />}
    <rect width={w} height={h} fill="url(#cv-light)" opacity=".7" />
    <g transform={`translate(${bx + 6} ${h - 28})`}><line x1="0" y1="0" x2={200 * mm} y2="0" stroke="#e8edf2" strokeWidth="1.5" /><line x1="0" y1="-3" x2="0" y2="3" stroke="#e8edf2" /><line x1={200 * mm} y1="-3" x2={200 * mm} y2="3" stroke="#e8edf2" /><text x={200 * mm + 5} y="3" style={HUD}>200 mm</text></g>
    {rip && <Det x={rx - 16} y={ry - 6} w={36} h={ripLen + 12} label={`Longitudinal cut ${Math.round(rip.size)} mm`} conf={rip.conf} sev={rip.sev} a={b.vs} />}
    {spl && <Det x={bx + bw * 0.42 - 8} y={sy + 40 - 80 * 0.42 - 30} w={108} h={40} label={`Splice ${spl.j} opening ${spl.size.toFixed(1)} mm`} conf={spl.conf} sev={spl.sev} a={b.vs} />}
    {showSplice && <Det x={bx + 2} y={sy - 44} w={bw - 4} h={138} label={`Splice ${meta.splices[tick % meta.splices.length][0]} · sound`} conf={0.9 + rnd(seed + 'sc') * 0.08} sev="good" a={b.vs} thin />}
    {ed && !rip && <Det x={bx + bw - 30} y={84} w={34} h={118} label={`Edge damage ${Math.round(ed.size)} mm`} conf={ed.conf} sev={ed.sev} a={b.vs} lx={-84} />}
    {showMinor && <Det x={bx + 60 + rnd(seed + 'mx') * (bw - 120) - 32} y={h / 2 + jx(5) * 4 - 21} w={64} h={42} label={mi.cls} conf={mi.conf} sev="info" a={b.vs} />}
  </Cam>;
}

/* ---------------- thermal camera on an idler frame (shown when an idler is hot) ---------------- */
function ThermalCam({ x, y, w, h, b, meta, L, tick }) {
  const t = L(b.idl, 'max_temp'); const cx = w / 2, cy = h * 0.6; const j = (rnd(`${b.id}th${tick}`) - 0.5) * 4;
  const roll = (rx, ry, len, ang, g) => <g transform={`rotate(${ang} ${rx} ${ry})`}><rect x={rx - len / 2} y={ry - 13} width={len} height="26" rx="11" fill={g} /><rect x={rx - len / 2 - 9} y={ry - 4} width="9" height="8" fill="#3b2a78" /><rect x={rx + len / 2} y={ry - 4} width="9" height="8" fill="#3b2a78" /></g>;
  const set = (ox, oy, k, hotRoll) => <g transform={`translate(${ox} ${oy}) scale(${k})`}>
    <path d={`M${cx - 190} ${cy + 46} H${cx + 190} M${cx - 176} ${cy + 46} L${cx - 150} ${cy - 40} M${cx + 176} ${cy + 46} L${cx + 150} ${cy - 40} M${cx - 62} ${cy + 46} V${cy + 16} M${cx + 62} ${cy + 46} V${cy + 16}`} stroke="#33246b" strokeWidth="7" fill="none" />
    {roll(cx - 112, cy - 16, 96, 28, 'url(#cv-th-cool)')}{roll(cx + 112, cy - 16, 96, -28, 'url(#cv-th-cool)')}{roll(cx, cy + 6, 112, 0, hotRoll ? 'url(#cv-th-hot)' : 'url(#cv-th-cool)')}
    <path d={`M${cx - 168} ${cy - 62} L${cx - 62} ${cy - 12} H${cx + 62} L${cx + 168} ${cy - 62}`} stroke="#5b3fa8" strokeWidth="9" fill="none" strokeLinejoin="round" />
  </g>;
  return <Cam x={x} y={y} w={w} h={h} id={`${b.idl}-TH`} title={`THERMAL · ${b.id} frame ${meta.hotFrame}`} mode="EVIDENCE" foot={`idler frame ${meta.hotFrame} · ${meta.hotPos} m from tail · ε 0.92`}>
    <defs>
      <linearGradient id="cv-th-cool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a3fb5" /><stop offset="1" stopColor="#3b2a78" /></linearGradient>
      <radialGradient id="cv-th-hot" cx=".5" cy=".5" r=".6"><stop offset="0" stopColor="#fff6c2" /><stop offset=".35" stopColor="#ffb02e" /><stop offset=".7" stopColor="#e2452a" /><stop offset="1" stopColor="#8a2a7a" /></radialGradient>
      <radialGradient id="cv-th-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ff7a2e" stopOpacity=".45" /><stop offset="1" stopColor="#ff7a2e" stopOpacity="0" /></radialGradient>
      <linearGradient id="cv-th-bar" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#1a1440" /><stop offset=".35" stopColor="#6a3fb5" /><stop offset=".6" stopColor="#e2452a" /><stop offset=".85" stopColor="#ffb02e" /><stop offset="1" stopColor="#fff6c2" /></linearGradient>
    </defs>
    <rect width={w} height={h} fill="#120e2e" />
    {set(cx * 0.42, cy * 0.12 - 8, 0.58, false)}
    <ellipse cx={cx + j} cy={cy + 6} rx="120" ry="70" fill="url(#cv-th-halo)" />
    {set(j, 0, 1, true)}
    <rect x={w - 26} y="34" width="10" height={h - 74} fill="url(#cv-th-bar)" stroke="#e8edf2" strokeWidth=".6" />
    <text x={w - 30} y="42" textAnchor="end" style={HUD}>110 °C</text><text x={w - 30} y={h - 42} textAnchor="end" style={HUD}>30 °C</text>
    <g stroke="#e8edf2" strokeWidth="1"><line x1={cx + j - 9} y1={cy + 6} x2={cx + j + 9} y2={cy + 6} /><line x1={cx + j} y1={cy - 3} x2={cx + j} y2={cy + 15} /></g>
    <text x={cx + j} y={cy + 72} textAnchor="middle" style={{ ...HUD, fontSize: 11, fontWeight: 700 }}>Sp1 {Math.round(t.v)} °C · neighbours {Math.round(52 + rnd(b.id + 'nb') * 6)} °C</text>
    <Det x={cx + j - 70} y={cy - 16} w={140} h={44} label={`Hot idler · centre roll`} conf={0.9 + rnd(`${b.id}hc${tick}`) * 0.08} sev={t.st} a={b.idl} />
  </Cam>;
}

/* ---------------- detections for one belt (from live tags) ---------------- */
function beltDetections(b, meta, L, tick) {
  const cf = (k, lo = 0.82, hi = 0.97) => lo + rnd(`${b.id}${k}${tick}`) * (hi - lo);
  const out = [];
  const rip = L(b.vs, 'rip_len'); if (rip.v > 60) out.push({ key: 'rip', cls: 'Longitudinal cut', pos: meta.ripPos, size: rip.v, txt: `${Math.round(rip.v)} mm, through`, sev: rip.st === 'good' ? 'warn' : rip.st, conf: cf('rip', 0.9, 0.97), cam: 'U' });
  const sg = L(b.vs, 'splice_gap'); if (sg.v > 3) out.push({ key: 'splice', cls: 'Splice opening', j: meta.badSplice[0], pos: meta.badSplice[1], size: sg.v, txt: `${meta.badSplice[0]} · ${sg.v.toFixed(1)} mm`, sev: sg.st === 'good' ? 'warn' : sg.st, conf: cf('sp', 0.84, 0.94), cam: 'U' });
  const el = L(b.vs, 'edge_loss'); if (el.v > 15) out.push({ key: 'edge', cls: 'Edge damage', pos: meta.edgePos, size: el.v, txt: `${Math.round(el.v)} mm deep, ${meta.dir > 0 ? 'right' : 'left'} edge`, sev: el.st === 'good' ? 'warn' : el.st, conf: cf('ed', 0.8, 0.93), cam: 'T' });
  const mt = L(b.vs, 'mistrack'); if (mt.st !== 'good') out.push({ key: 'mistrack', cls: 'Misalignment', pos: meta.cam, fixed: true, size: mt.v, txt: `${Math.round(mt.v)} mm ${meta.dir > 0 ? 'right' : 'left'}`, sev: mt.st, conf: cf('mt', 0.92, 0.99), cam: 'T' });
  const sp = L(b.vs, 'spillage'); if (sp.v > 85) out.push({ key: 'spillage', cls: 'Spillage', pos: 8, fixed: true, size: sp.v, txt: `${Math.round(sp.v)} kg/h at loading`, sev: sp.st === 'good' ? 'info' : sp.st, conf: cf('sl', 0.78, 0.92), cam: 'T' });
  const ov = L(b.vs, 'oversize'); if (rnd(`${b.id}ov${tick}`) < Math.min(1, (ov.v || 0) / 3)) out.push({ key: 'oversize', cls: ov.v > 2 ? 'Foreign object' : 'Oversize lump', plate: ov.v > 2, pos: meta.cam, fixed: true, size: ov.v, txt: `${(ov.v || 0).toFixed(1)} per h at ${meta.cam} m`, sev: ov.v > 2 ? 'warn' : 'info', conf: cf('ov', 0.74, 0.93), cam: 'T' });
  meta.minor.forEach((q, i) => out.push({ key: 'minor' + i, cls: q[0], pos: q[1], size: q[2], txt: q[3], sev: 'info', conf: cf('mn' + i, 0.62, 0.86), cam: 'U' }));
  return out;
}

const BELT_IDS = ['BC-01', 'BC-02', 'BC-05', 'BC-07', 'BC-09', 'BC-12'];
const parts = id => { const n = id.split('-')[1]; return { id, vs: `VS-${n}`, idl: `IDL-${n}`, drv: `DRV-${n}` }; };

/* ---------------- belt health view ---------------- */
function BeltHealth({ c }) {
  const { tick } = useApp();
  const [sel, setSel] = useState('BC-07');
  const L = reader(c, tick);
  const b = parts(sel), meta = beltMeta[sel];
  const dets = beltDetections(b, meta, L, tick);
  const tm = L(b.idl, 'max_temp'); const hot = tm.st !== 'good';
  if (hot) dets.unshift({ key: 'hot', cls: 'Hot idler', pos: meta.hotPos, fixed: true, size: tm.v, txt: `frame ${meta.hotFrame} · ${Math.round(tm.v)} °C at ${meta.hotPos} m`, sev: tm.st, conf: 0.9 + rnd(`${sel}hot${tick}`) * 0.08, cam: 'TH' });
  const stOf = id => { const p = parts(id); return worst(['rip_len', 'mistrack', 'edge_loss', 'splice_gap', 'spillage'].map(t => L(p.vs, t).st).concat(['max_temp', 'hot_idlers'].map(t => L(p.idl, t).st), ['gbx_vib', 'brg_temp'].map(t => L(p.drv, t).st))); };
  return <div>
    <div className="row" style={{ gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
      <Seg value={sel} onChange={setSel} options={BELT_IDS.map(id => { const s = stOf(id); return { id, label: <span>{id}{s !== 'good' && <i className={`dot-s ${s}`} style={{ marginLeft: 6 }} />}</span> }; })} />
      <span className="muted" style={{ fontSize: 12.5 }}>{c.db.assetById[sel].name} · {meta.mat} · {meta.len.toLocaleString('en-IN')} m centre distance</span>
    </div>
    <Mimic c={c} w={1280} h={760} note="frames refresh every 10 s">
      <CamDefs />
      <Title x={24} y={28}>{sel} · belt vision health</Title>
      <TopCam x={24} y={42} w={452} h={292} b={b} meta={meta} L={L} tick={tick} dets={dets} />
      {hot && !dets.some(d => ['rip', 'splice', 'edge'].includes(d.key))
        ? <ThermalCam x={488} y={42} w={452} h={292} b={b} meta={meta} L={L} tick={tick} />
        : <UnderCam x={488} y={42} w={452} h={292} b={b} meta={meta} L={L} tick={tick} dets={dets} />}
      <DetList x={952} y={42} w={304} h={292} dets={dets} a={b.vs} sel={sel} />
      <BeltMap x={24} y={350} w={916} b={b} meta={meta} dets={dets} L={L} />
      <DriveZone x={952} y={350} w={304} h={394} b={b} meta={meta} />
    </Mimic>
  </div>;
}

function DetList({ x, y, w, h, dets, a, sel }) {
  const m = useMimic();
  const order = { bad: 0, warn: 1, info: 2, good: 3 };
  const rows = dets.slice().sort((p, q) => order[p.sev] - order[q.sev]).slice(0, 6);
  const counts = beltMeta[sel].counts;
  const max = Math.max(...counts.map(q => q[1]));
  return <g>
    <rect x={x} y={y} width={w} height={h} rx="5" className="m-mini-bg" />
    <text x={x + 10} y={y + 17} className="m-zone-l">Detections now · {dets.length}</text>
    {rows.map((d, i) => <g key={d.key} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <rect x={x + 8} y={y + 26 + i * 25} width="4" height="20" fill={SEV[d.sev]} />
      <text x={x + 18} y={y + 35 + i * 25} className="m-text" style={{ fontSize: 11, fontWeight: 650 }}>{d.cls}</text>
      <text x={x + 18} y={y + 46 + i * 25} className="m-sub" style={{ fontSize: 9.5 }}>{d.txt}{d.fixed ? '' : ` · at ${d.pos} m`}</text>
      <text x={x + w - 10} y={y + 35 + i * 25} textAnchor="end" className="m-text" style={{ fontSize: 10, fontWeight: 650, fill: d.sev === 'bad' ? 'var(--bad)' : undefined }}>{SEV_TXT[d.sev]}</text>
      <text x={x + w - 10} y={y + 46 + i * 25} textAnchor="end" className="m-sub" style={{ fontSize: 9.5 }}>conf {d.conf.toFixed(2)} · cam {d.cam}</text>
    </g>)}
    {!rows.length && <text x={x + 18} y={y + 44} className="m-sub">No open detection on this belt.</text>}
    <line x1={x + 8} y1={y + 182} x2={x + w - 8} y2={y + 182} className="m-zone" />
    <text x={x + 10} y={y + 198} className="m-zone-l">Detections by class · 30 days</text>
    {counts.map(([n, v], i) => { const col = i % 2, row = Math.floor(i / 2); const bx = x + 10 + col * 148, by = y + 208 + row * 20; return <g key={n}>
      <text x={bx} y={by + 8} className="m-sub" style={{ fontSize: 9.5 }}>{n}</text>
      <rect x={bx} y={by + 11} width={100} height="4" rx="2" className="m-g-track-r" /><rect x={bx} y={by + 11} width={Math.max(2, (v / max) * 100)} height="4" rx="2" fill="var(--m-edge)" />
      <text x={bx + 106} y={by + 16} className="m-text" style={{ fontSize: 10, fontWeight: 650 }}>{v}</text>
    </g>; })}
  </g>;
}

/** Belt-length defect map (metres from the tail pulley), splices, camera station and the idler thermal strip. */
function BeltMap({ x, y, w, b, meta, dets, L }) {
  const m = useMimic();
  const x0 = x + 46, x1 = x + w - 60, sx = p => x0 + (p / meta.len) * (x1 - x0);
  const by = y + 92;
  const step = meta.len > 900 ? 200 : 100;
  const marks = dets.filter(d => !d.fixed).sort((p, q) => p.pos - q.pos);
  const ext = d => { const px = sx(d.pos), tw = `${d.cls} · ${d.pos} m`.length * 5.7 + 10; return px > x1 - 150 ? [px - tw, px + 6] : [px - 6, px + tw]; };
  const lv = []; marks.forEach((d, i) => { const e = ext(d); let l = 0; while (marks.slice(0, i).some((q, j) => { const f = ext(q); return lv[j] === l && e[0] < f[1] && f[0] < e[1]; })) l++; lv.push(l); });
  const N = 84, hotI = Math.round((meta.hotPos / meta.len) * (N - 1));
  const tmax = L(b.idl, 'max_temp'), nh = Math.round(L(b.idl, 'hot_idlers').v || 0);
  const temp = i => { const dI = Math.abs(i - hotI); if (dI === 0) return tmax.v; if (dI <= Math.max(0, Math.ceil((nh - 1) / 2)) && nh > 1) return 80 + rnd(b.id + 'hn' + i) * 5; return 44 + rnd(b.id + 'it' + i) * 16; };
  const tcol = t => (t > 85 ? 'var(--bad)' : t > 80 ? '#e8a317' : 'var(--m-eq-3)');
  return <g>
    <Zone x={x} y={y} w={w} h={394} label={`Belt-length defect map · metres from tail pulley · ${meta.len.toLocaleString('en-IN')} m`} />
    <text x={x + w - 12} y={y + 16} textAnchor="end" className="m-sub">Feed: {meta.feed} · cameras T + U at {meta.cam} m</text>
    {/* conveyor profile */}
    <Equip a={b.id} x={x0 - 12} y={by - 8} w={x1 - x0 + 24} h={28} noId>
      <rect x={x0} y={by} width={x1 - x0} height={12} rx="6" className="m-body" /><rect x={x0} y={by} width={x1 - x0} height={12} rx="6" className="m-edge" />
      <line x1={x0 + 6} y1={by + 6} x2={x1 - 6} y2={by + 6} className="m-flow belt" />
      <circle cx={x0} cy={by + 6} r="10" className="m-body" /><circle cx={x0} cy={by + 6} r="10" className="m-edge" />
      <circle cx={x1} cy={by + 6} r="12" className="m-body" /><circle cx={x1} cy={by + 6} r="12" className="m-edge" />
    </Equip>
    <text x={x0} y={by + 34} textAnchor="middle" className="m-sub">Tail</text><text x={x1} y={by + 34} textAnchor="middle" className="m-sub">Head · drive</text>
    {/* loading chute and camera station */}
    <path d={`M${sx(8) - 12} ${by - 30} h24 l-6 22 h-12 z`} className="m-body" /><path d={`M${sx(8) - 12} ${by - 30} h24 l-6 22 h-12 z`} className="m-edge" />
    <g transform={`translate(${sx(meta.cam) + 16} ${by + 20})`}><rect x="-8" y="0" width="16" height="10" rx="2" className="m-body" /><rect x="-8" y="0" width="16" height="10" rx="2" className="m-edge" /><circle cx="0" cy="5" r="2.6" className="m-hub" /></g>
    {/* scale */}
    {Array.from({ length: Math.floor(meta.len / step) + 1 }, (_, i) => i * step).map(p => <g key={p}><line x1={sx(p)} y1={by + 44} x2={sx(p)} y2={by + 50} className="m-edge" /><text x={sx(p)} y={by + 62} textAnchor="middle" className="m-id">{p}</text></g>)}
    <line x1={x0} y1={by + 44} x2={x1} y2={by + 44} className="m-edge" />
    {/* splices */}
    {meta.splices.map(([j, p]) => { const bad = dets.find(d => d.key === 'splice' && d.j === j); return <g key={j}><line x1={sx(p)} y1={by - 4} x2={sx(p) + 5} y2={by + 16} stroke={bad ? SEV_LINE[bad.sev] : 'var(--m-edge)'} strokeWidth={bad ? 3 : 1.5} /><text x={sx(p) + 2} y={by + 28} textAnchor="middle" className="m-id">{j}</text></g>; })}
    {/* defect markers */}
    {marks.map((d, i) => { const px = sx(d.pos), ly = by - 24 - lv[i] * 20; const right = px > x1 - 150; return <g key={d.key} onClick={() => m.select(b.vs)} style={{ cursor: 'pointer' }}>
      <line x1={px} y1={by - 2} x2={px} y2={ly + 3} stroke={SEV_LINE[d.sev]} strokeWidth="1.2" />
      <path d={`M${px - 5} ${by - 9} L${px} ${by - 1} L${px + 5} ${by - 9} z`} fill={SEV_LINE[d.sev]} />
      <text x={px + (right ? -5 : 5)} y={ly} textAnchor={right ? 'end' : 'start'} className="m-text" style={{ fontSize: 10, fontWeight: d.sev === 'info' ? 400 : 700, fill: d.sev === 'bad' ? 'var(--bad)' : d.sev === 'warn' ? '#b7791f' : undefined }}>{d.cls} · {d.pos} m</text>
    </g>; })}
    {/* idler thermal strip */}
    <text x={x0} y={y + 186} className="m-zone-l">Idler thermal strip · carrying side · {meta.frames} frames</text>
    <g onClick={() => m.select(b.idl)} style={{ cursor: 'pointer' }}>
      {Array.from({ length: N }, (_, i) => { const t = temp(i); return <rect key={i} x={x0 + (i / N) * (x1 - x0)} y={y + 194} width={(x1 - x0) / N - 1.2} height={t > 80 ? 22 : 16} fill={tcol(t)} opacity={t > 80 ? 1 : 0.35 + (t - 44) / 40} />; })}
      {tmax.st !== 'good' && <text x={x1} y={y + 186} textAnchor="end" className="m-text" style={{ fontSize: 10, fontWeight: 700, fill: tmax.st === 'bad' ? 'var(--bad)' : '#b7791f' }}>frame {meta.hotFrame} · {meta.hotPos} m · {Math.round(tmax.v)} °C</text>}
    </g>
    <Val a={b.idl} t="max_temp" x={x0} y={y + 244} w={132} label="Hottest idler shell" />
    <Val a={b.idl} t="hot_idlers" x={x0 + 142} y={y + 244} w={112} label="Idlers above 80 °C" dec={0} />
    <Val a={b.idl} t="acoustic" x={x0 + 264} y={y + 244} w={104} label="Idler line noise" />
    {/* belt values */}
    <text x={x0} y={y + 306} className="m-zone-l">Belt · vision and process</text>
    <Val a={b.vs} t="rip_len" x={x0} y={y + 314} w={132} label="Longest longitudinal cut" big dec={0} />
    <Val a={b.vs} t="mistrack" x={x0 + 142} y={y + 314} w={112} label="Mistracking" big dec={0} />
    <Val a={b.vs} t="edge_loss" x={x0 + 264} y={y + 314} w={104} label="Edge damage" big dec={0} />
    <Val a={b.vs} t="splice_gap" x={x0 + 378} y={y + 314} w={104} label="Splice opening" big dec={1} />
    <Val a={b.vs} t="surface_wear" x={x0 + 492} y={y + 314} w={104} label="Cover worn area" big dec={1} />
    <Val a={b.vs} t="spillage" x={x0 + 606} y={y + 314} w={104} label="Spillage" big dec={0} />
    <Val a={b.id} t="thickness" x={x0 + 720} y={y + 314} w={104} label="Min thickness" big dec={1} />
    <text x={x0 + 392} y={y + 240} className="m-sub">{meta.alarm[2]} · last 24 h</text>
    <MiniTrend a={meta.alarm[0]} t={meta.alarm[1]} x={x0 + 392} y={y + 246} w={228} h={36} />
    <Val a={b.id} t="load" x={x0 + 634} y={y + 244} w={96} label="Belt load" />
    <Val a={b.id} t="speed" x={x0 + 738} y={y + 244} w={86} label="Speed" dec={2} />
  </g>;
}
const SEV_LINE = { bad: 'var(--bad)', warn: '#e8a317', info: 'var(--m-edge)', good: 'var(--m-edge)' };

/** Drive: motor, gearbox, head pulley, take-up. */
function DriveZone({ x, y, w, h, b, meta }) {
  const m = useMimic(); const on = (m.read(b.id, 'speed').v || 0) > 0.5;
  const cy = y + 86;
  return <g>
    <Zone x={x} y={y} w={w} h={h} label={`Drive health · ${meta.drive}`} />
    <Equip a={b.drv} x={x + 22} y={cy - 34} w={196} h={68} label="Motor · gearbox · head pulley">
      <Motor x={x + 44} y={cy} r={18} on={on} />
      <rect x={x + 74} y={cy - 22} width={58} height={44} rx="4" fill="url(#m-metal)" className="m-body" /><rect x={x + 74} y={cy - 22} width={58} height={44} rx="4" className="m-edge" />
      <circle cx={x + 92} cy={cy} r="9" className="m-glyph" /><circle cx={x + 114} cy={cy} r="13" className="m-glyph" />
      <line x1={x + 132} y1={cy} x2={x + 154} y2={cy} className="m-edge" />
      <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${x + 184}px ${cy}px`, animationDuration: '2.4s' }}><circle cx={x + 184} cy={cy} r="30" className="m-body" /><circle cx={x + 184} cy={cy} r="30" className="m-edge" />{[0, 60, 120].map(a => <line key={a} x1={x + 184 - 30} y1={cy} x2={x + 184 + 30} y2={cy} transform={`rotate(${a} ${x + 184} ${cy})`} className="m-glyph" opacity=".5" />)}</g>
      <circle cx={x + 184} cy={cy} r="5" className="m-hub" />
    </Equip>
    <Gauge a={b.drv} t="gbx_vib" x={x + 262} y={cy + 8} r={30} min={0} max={10} label="Gearbox mm/s" />
    <Val a={b.drv} t="gbx_vib" x={x + 16} y={y + 156} w={132} label="Gearbox input velocity" />
    <Val a={b.drv} t="brg_temp" x={x + 156} y={y + 156} w={132} label="Pulley bearing temp" />
    <Val a={b.drv} t="motor_current" x={x + 16} y={y + 198} w={132} label="Motor current" />
    <Val a={b.drv} t="power" x={x + 156} y={y + 198} w={132} label="Drive power" />
    <text x={x + 16} y={y + 256} className="m-sub">Motor current · last 24 h</text>
    <MiniTrend a={b.drv} t="motor_current" x={x + 16} y={y + 262} w={272} h={34} />
    {/* gravity take-up */}
    <Equip a={b.id} x={x + 20} y={y + 314} w={60} h={62} noId>
      <circle cx={x + 34} cy={y + 322} r="7" className="m-body" /><circle cx={x + 34} cy={y + 322} r="7" className="m-edge" /><circle cx={x + 66} cy={y + 322} r="7" className="m-body" /><circle cx={x + 66} cy={y + 322} r="7" className="m-edge" />
      <path d={`M${x + 34} ${y + 329} V${y + 348} M${x + 66} ${y + 329} V${y + 348}`} className="m-edge" /><circle cx={x + 50} cy={y + 350} r="9" className="m-body" /><circle cx={x + 50} cy={y + 350} r="9" className="m-edge" />
      <rect x={x + 40} y={y + 362} width="20" height="14" className="m-body" /><rect x={x + 40} y={y + 362} width="20" height="14" className="m-edge" />
    </Equip>
    <text x={x + 50} y={y + 310} textAnchor="middle" className="m-sub">Gravity take-up</text>
    <Val a={b.id} t="tension" x={x + 100} y={y + 326} w={110} label="Take-up tension" big />
    <text x={x + 222} y={y + 344} className="m-sub">ISO 10816</text>
    <text x={x + 222} y={y + 358} className="m-text" style={{ fontSize: 11, fontWeight: 650 }}>{(m.read(b.drv, 'gbx_vib').v || 0) > 7.1 ? 'Critical' : (m.read(b.drv, 'gbx_vib').v || 0) > 4.5 ? 'Warning' : 'Acceptable'}</text>
  </g>;
}

/* ---------------- tray conveyor ---------------- */
const tid = i => `T-${String(i).padStart(3, '0')}`;
/** Grade of every tray from the live counts: which trays are bent, cracked, missing, misaligned, with a jammed wheel. */
function trayGrades(tc, L) {
  const t = TRAYS[tc]; const n = k => Math.max(0, Math.round(L(t.vs, k).v || 0));
  const g = {};
  t.misaligned.slice(0, n('misaligned')).forEach(i => { g[i] = { g: 'misaligned', lbl: 'Misaligned', sev: 'warn' }; });
  t.bent.slice(0, n('bent')).forEach(i => { g[i] = { g: 'bent', lbl: 'Deformed', sev: 'warn' }; });
  t.cracked.slice(0, n('cracked')).forEach(i => { g[i] = { g: 'cracked', lbl: 'Cracked', sev: 'bad' }; });
  t.missing.slice(0, n('missing')).forEach(i => { g[i] = { g: 'missing', lbl: 'Missing', sev: 'bad' }; });
  t.jam.slice(0, n('wheel_jam')).forEach(i => { g[i] = { ...(g[i] || { g: 'ok', lbl: 'Wheel jammed', sev: 'warn' }), jam: true }; });
  return g;
}
/** Overhead camera on the tray line: n trays from id `first`, each boxed and graded. */
function TrayCam({ x, y, w, h, tc, first, n, grades, tick, mode, title }) {
  const t = TRAYS[tc]; const p = w / n, top = h * 0.2, bot = h * 0.8, th = bot - top;
  const seed = `${tc}-${first}-${tick}`;
  const ids = Array.from({ length: n }, (_, k) => ((first - 1 + k) % t.n + t.n) % t.n + 1);
  return <Cam x={x} y={y} w={w} h={h} id={`${t.vs}-${mode === 'EVIDENCE' ? 'E' : 'O'}`} title={title} mode={mode} foot={`${tc} · ${n} trays in frame · travel →`}>
    {/* return strand and frame below */}
    <rect x="0" y={top - 26} width={w} height={th + 52} fill="#191c20" />
    {Array.from({ length: Math.ceil(n * 1.5) }, (_, k) => <rect key={k} x={k * p * 0.7 - 6} y={top + 14} width={p * 0.7 - 4} height={th - 28} fill="#22262b" stroke="#2e3339" />)}
    {/* rails and chain */}
    <rect x="0" y={top - 18} width={w} height="9" fill="url(#cv-steel)" /><rect x="0" y={bot + 9} width={w} height="9" fill="url(#cv-steel)" />
    <line x1="0" y1={top - 4} x2={w} y2={top - 4} stroke="#8d959f" strokeWidth="3" strokeDasharray={`${p / 4 - 2} 2`} /><line x1="0" y1={bot + 4} x2={w} y2={bot + 4} stroke="#8d959f" strokeWidth="3" strokeDasharray={`${p / 4 - 2} 2`} />
    {ids.map((id, k) => { const gr = grades[id] || { g: 'ok' }; const tx = k * p, cxk = tx + p / 2, cyk = (top + bot) / 2;
      const wheel = (wy, jam) => <g><rect x={tx + 5} y={wy - 5} width={p * 0.2} height="10" rx="2" fill={jam ? '#5a3a34' : '#9aa2ac'} stroke="#111" /><line x1={tx + 5 + p * 0.1} y1={wy - 5} x2={tx + 5 + p * 0.1} y2={wy + 5} stroke="#111" opacity=".5" /></g>;
      if (gr.g === 'missing') return <g key={id}><line x1={tx + 4} y1={top} x2={tx + 4} y2={bot} stroke="#59616b" strokeWidth="3" /><ellipse cx={cxk} cy={cyk} rx={p * 0.3} ry={th * 0.26} fill="#ff7a2e" opacity=".14" /></g>;
      const rot = gr.g === 'misaligned' ? 4.5 : 0;
      return <g key={id}>
        {wheel(top - 13, gr.jam)}{wheel(bot + 13, false)}
        <g transform={`rotate(${rot} ${cxk} ${cyk})`}>
          {gr.g === 'bent'
            ? <path d={`M${tx + 2} ${top} H${tx + p + 3} V${bot} H${tx + 2} Z M${tx + p * 0.3} ${top} q${p * 0.2} ${-11} ${p * 0.42} ${-1}`} fill="#454a51" stroke="#868e98" strokeWidth="1.2" />
            : <rect x={tx + 2} y={top} width={p + 1} height={th} rx="2" fill="#454a51" stroke="#868e98" strokeWidth="1.2" />}
          <rect x={tx + 9} y={top + 8} width={p - 15} height={th - 16} rx="2" fill="url(#cv-sinter)" />
          {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx={tx + 12 + rnd(seed + id + 'a' + i) * (p - 22)} cy={top + 12 + rnd(seed + id + 'b' + i) * (th - 24)} rx={2 + rnd(seed + id + 'c' + i) * 5} ry={2 + rnd(seed + id + 'd' + i) * 3.5} fill={rnd(seed + id + 'e' + i) > 0.6 ? '#ffb45a' : '#2a0f08'} opacity=".45" />)}
          <rect x={tx + p - 5} y={top} width="8" height={th} fill="#2f3338" stroke="#868e98" strokeWidth=".8" />
          {gr.g === 'bent' && <path d={`M${tx + p * 0.3} ${top + 8} q${p * 0.2} ${-12} ${p * 0.42} ${0}`} fill="#454a51" />}
          {gr.g === 'cracked' && <><path d={`M${tx + p * 0.24} ${top - 1} l5 9 l-4 8 l7 10 l-3 9 l6 11`} stroke="#050506" strokeWidth="2.6" fill="none" /><path d={`M${tx + p * 0.24 + 2} ${top - 1} l5 9 l-4 8 l7 10 l-3 9 l6 11`} stroke="#ffd58a" strokeOpacity=".6" strokeWidth=".8" fill="none" /></>}
        </g>
      </g>; })}
    <rect width={w} height={h} fill="url(#cv-glow)" /><rect width={w} height={h} fill="url(#cv-light)" opacity=".8" />
    {ids.map((id, k) => { const gr = grades[id] || { g: 'ok' }; const tx = k * p; const cf = 0.8 + rnd(seed + id + 'cf') * 0.17;
      return <g key={id}>
        {gr.g === 'ok' ? <Det x={tx + 3} y={top - 1} w={p - 4} h={th + 2} label={tid(id)} sev="good" a={t.vs} thin lx={gr.jam ? p * 0.2 + 10 : 0} /> : <Det x={tx + 2} y={top - 3} w={p - 2} h={th + 6} label={tid(id)} sev={gr.sev} a={t.vs} lx={gr.jam ? p * 0.2 + 10 : 0} />}
        {gr.g !== 'ok' && <text x={tx + p / 2} y={bot + 36} textAnchor="middle" style={{ ...HUD, fill: SEV[gr.sev], fontWeight: 700 }}>{gr.lbl.toUpperCase()} {cf.toFixed(2)}</text>}
        {gr.jam && <Det x={tx + 2} y={top - 22} w={p * 0.2 + 7} h={18} label={n > 5 ? 'Jam' : 'Wheel jam'} sev="warn" a={t.vs} />}
      </g>; })}
  </Cam>;
}

function TrayHealth({ c }) {
  const { tick } = useApp();
  const [tc, setTc] = useState('TC-01');
  const L = reader(c, tick); const t = TRAYS[tc];
  const grades = trayGrades(tc, L);
  const bad = Object.keys(grades).map(Number).sort((p, q) => ({ bad: 0, warn: 1 }[grades[p].sev] - { bad: 0, warn: 1 }[grades[q].sev]) || p - q);
  const first = 1 + ((tick * 5 + hash(tc) % t.n) % t.n);
  const evId = bad.find(i => grades[i].g === 'cracked') || bad[0];
  const st = id => worst(['cracked', 'missing', 'bent', 'misaligned', 'wheel_jam', 'tray_temp'].map(k => L(TRAYS[id].vs, k).st).concat(['elongation', 'drive_current'].map(k => L(TRAYS[id].ch, k).st)));
  return <div>
    <div className="row" style={{ gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
      <Seg value={tc} onChange={setTc} options={['TC-01', 'TC-02'].map(id => { const s = st(id); return { id, label: <span>{id}{s !== 'good' && <i className={`dot-s ${s}`} style={{ marginLeft: 6 }} />}</span> }; })} />
      <span className="muted" style={{ fontSize: 12.5 }}>{t.name} · {t.n} trays · {t.detail}</span>
    </div>
    <Mimic c={c} w={1280} h={740} note="frames refresh every 10 s">
      <CamDefs />
      <Title x={24} y={28}>{tc} · tray vision health</Title>
      <TrayCam x={24} y={42} w={596} h={280} tc={tc} first={first} n={8} grades={grades} tick={tick} title={`OVERHEAD · ${tc} after loading`} />
      {evId
        ? <TrayCam x={632} y={42} w={308} h={280} tc={tc} first={evId - 1} n={3} grades={grades} tick={tick} mode="EVIDENCE" title={tid(evId)} />
        : <g><rect x={632} y={42} width={308} height={280} rx="5" className="m-mini-bg" /><text x={786} y={186} textAnchor="middle" className="m-sub">No defective tray on the last round.</text></g>}
      <TrayList x={952} y={42} w={304} h={280} tc={tc} grades={grades} bad={bad} />
      <TrayRegister x={24} y={338} w={916} tc={tc} grades={grades} first={first} />
      <ChainZone x={952} y={338} w={304} h={386} tc={tc} />
    </Mimic>
  </div>;
}

function TrayList({ x, y, w, h, tc, grades, bad }) {
  const m = useMimic(); const t = TRAYS[tc];
  const rows = bad.slice(0, 6);
  return <g>
    <rect x={x} y={y} width={w} height={h} rx="5" className="m-mini-bg" />
    <text x={x + 10} y={y + 17} className="m-zone-l">Defective trays · {bad.length} of {t.n}</text>
    {rows.map((i, k) => { const g = grades[i]; return <g key={i} onClick={() => m.select(t.vs)} style={{ cursor: 'pointer' }}>
      <rect x={x + 8} y={y + 26 + k * 25} width="4" height="20" fill={SEV[g.sev]} />
      <text x={x + 18} y={y + 35 + k * 25} className="m-text" style={{ fontSize: 11, fontWeight: 650, fontFamily: 'var(--mono)' }}>{tid(i)}</text>
      <text x={x + 64} y={y + 35 + k * 25} className="m-text" style={{ fontSize: 11, fontWeight: 650 }}>{g.g === 'ok' ? 'Wheel jammed' : g.lbl}{g.jam && g.g !== 'ok' ? ' + wheel jammed' : ''}</text>
      <text x={x + 18} y={y + 46 + k * 25} className="m-sub" style={{ fontSize: 9.5 }}>{t.note[i] || 'seen on the last 3 rounds'}</text>
      <text x={x + w - 10} y={y + 35 + k * 25} textAnchor="end" className="m-text" style={{ fontSize: 10, fontWeight: 650, fill: g.sev === 'bad' ? 'var(--bad)' : undefined }}>{g.sev === 'bad' ? 'Change now' : 'Next window'}</text>
    </g>; })}
    {!rows.length && <text x={x + 18} y={y + 44} className="m-sub">All trays graded OK.</text>}
    <line x1={x + 8} y1={y + 184} x2={x + w - 8} y2={y + 184} className="m-zone" />
    <text x={x + 10} y={y + 200} className="m-zone-l">Top 5 trays by issue count · 30 days</text>
    {t.top.map(([i, v], k) => <g key={i}>
      <text x={x + 10} y={y + 216 + k * 13} className="m-sub" style={{ fontSize: 9.5, fontFamily: 'var(--mono)' }}>{tid(i)}</text>
      <rect x={x + 52} y={y + 209 + k * 13} width={(v / t.top[0][1]) * 190} height="7" rx="2" fill="var(--m-edge)" />
      <text x={x + 52 + (v / t.top[0][1]) * 190 + 6} y={y + 216 + k * 13} className="m-text" style={{ fontSize: 10, fontWeight: 650 }}>{v}</text>
    </g>)}
  </g>;
}

/** All trays by number, coloured by grade, with the trays now under the camera bracketed; tray counts and temperature. */
function TrayRegister({ x, y, w, tc, grades, first }) {
  const m = useMimic(); const t = TRAYS[tc];
  const per = t.n / 2, cw = (w - 40) / per, x0 = x + 20;
  const cell = (i, k, cy) => { const g = grades[i]; const inView = ((i - first + t.n) % t.n) < 8;
    return <g key={i}>
      <rect x={x0 + k * cw} y={cy} width={cw - 2} height={24} rx="2" fill={!g ? 'var(--m-eq)' : g.g === 'missing' ? 'none' : g.sev === 'bad' ? 'var(--bad)' : '#e8a317'} stroke={g && g.g === 'missing' ? 'var(--bad)' : inView ? 'var(--brand)' : 'none'} strokeWidth={g && g.g === 'missing' ? 2 : 1.6} strokeDasharray={g && g.g === 'missing' ? '3 2' : undefined} opacity={g ? 1 : 0.75} />
      {g && g.jam && <circle cx={x0 + k * cw + cw / 2 - 1} cy={cy - 5} r="3" fill="#e8a317" />}
      {(i % 8 === 1 || g) && <text x={x0 + k * cw + cw / 2 - 1} y={cy + 38} textAnchor="middle" className="m-id" style={g ? { fill: 'var(--m-text)', fontWeight: 700 } : undefined}>{i}</text>}
    </g>; };
  return <g>
    <Zone x={x} y={y} w={w} h={386} label={`Tray register · ${t.n} trays by number · blue outline = under the camera now`} />
    <g onClick={() => m.select(t.vs)} style={{ cursor: 'pointer' }}>
      {Array.from({ length: per }, (_, k) => cell(k + 1, k, y + 40))}
      {Array.from({ length: per }, (_, k) => cell(per + k + 1, k, y + 104))}
    </g>
    <g className="m-text" style={{ fontSize: 10 }}>
      {[['var(--m-eq)', 'OK'], ['#e8a317', 'Deformed / misaligned'], ['var(--bad)', 'Cracked']].map(([col, l], k) => <g key={l}><rect x={x0 + k * 150} y={y + 160} width="12" height="10" rx="2" fill={col} /><text x={x0 + k * 150 + 18} y={y + 169} className="m-sub">{l}</text></g>)}
      <rect x={x0 + 386} y={y + 160} width="12" height="10" rx="2" fill="none" stroke="var(--bad)" strokeWidth="1.6" strokeDasharray="3 2" /><text x={x0 + 404} y={y + 169} className="m-sub">Missing</text>
      <circle cx={x0 + 486} cy={y + 165} r="3.5" fill="#e8a317" /><text x={x0 + 496} y={y + 169} className="m-sub">Wheel not rotating</text>
    </g>
    <text x={x0} y={y + 204} className="m-zone-l">Trays with issues · this round</text>
    <Val a={t.vs} t="cracked" x={x0} y={y + 212} w={104} label="Cracked" big dec={0} />
    <Val a={t.vs} t="missing" x={x0 + 114} y={y + 212} w={104} label="Missing" big dec={0} />
    <Val a={t.vs} t="bent" x={x0 + 228} y={y + 212} w={104} label="Deformed" big dec={0} />
    <Val a={t.vs} t="misaligned" x={x0 + 342} y={y + 212} w={104} label="Misaligned" big dec={0} />
    <Val a={t.vs} t="wheel_jam" x={x0 + 456} y={y + 212} w={104} label="Jammed wheels" big dec={0} />
    <Val a={t.vs} t="tray_temp" x={x0 + 570} y={y + 212} w={132} label="Tray temp (thermal, max)" big dec={0} />
    <text x={x0} y={y + 290} className="m-zone-l">Tray temperature along the carrying strand (thermal camera) · loading → discharge</text>
    <TempProfile x={x0} y={y + 300} w={682} h={64} a={t.vs} missing={grades && Object.keys(grades).some(i => grades[i].g === 'missing')} />
    <text x={x0 + 716} y={y + 228} className="m-sub">Cracked trays · last 24 h</text>
    <MiniTrend a={t.vs} t="cracked" x={x0 + 716} y={y + 234} w={160} h={30} />
    <text x={x0 + 716} y={y + 298} className="m-sub">Detection round time</text>
    <text x={x0 + 716} y={y + 318} className="m-val-v big">{t.round}<tspan className="m-val-u"> min per loop</tspan></text>
    <text x={x0 + 716} y={y + 340} className="m-sub">Every tray graded each round;</text><text x={x0 + 716} y={y + 353} className="m-sub">a defect is confirmed on 3 rounds.</text>
  </g>;
}
function TempProfile({ x, y, w, h, a, missing }) {
  const m = useMimic(); const mx = m.read(a, 'tray_temp'); const peak = mx.v || 420;
  const N = 40, T = i => peak - 70 * (i / (N - 1)) - 14 * Math.sin(i * 1.7) * 0.4 - (i < 3 ? (3 - i) * 22 : 0);
  const lo = 280, hi = 560, py = v => y + h - ((v - lo) / (hi - lo)) * h;
  const lim = mx.def?.hi;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={w} height={h} rx="3" className="m-mini-bg" />
    {lim != null && <><line x1={x} y1={py(lim)} x2={x + w} y2={py(lim)} className="m-g-limline" /><text x={x + w - 4} y={py(lim) - 3} textAnchor="end" className="m-sub" style={{ fontSize: 9 }}>limit {lim} °C</text></>}
    <path d={'M' + Array.from({ length: N }, (_, i) => `${x + (i / (N - 1)) * w} ${py(T(i))}`).join(' L')} className="m-mini-l" />
    {missing && <g><line x1={x + w * 0.58} y1={y + 4} x2={x + w * 0.58} y2={y + h - 4} stroke="var(--bad)" strokeDasharray="3 3" /><text x={x + w * 0.58 + 5} y={y + h - 6} className="m-sub" style={{ fontSize: 9.5, fill: 'var(--bad)' }}>return rail 310 °C under the missing tray</text></g>}
    <text x={x + 4} y={y + 11} className="m-sub" style={{ fontSize: 9 }}>{hi} °C</text><text x={x + 4} y={y + h - 3} className="m-sub" style={{ fontSize: 9 }}>{lo} °C</text>
  </g>;
}

/** Chain and drive of the tray conveyor. */
function ChainZone({ x, y, w, h, tc }) {
  const m = useMimic(); const t = TRAYS[tc]; const on = (m.read(t.ch, 'speed').v || 0) > 1;
  const cy = y + 78, sx = x + 196;
  return <g>
    <Zone x={x} y={y} w={w} h={h} label={`Chain and drive · ${t.drive}`} />
    <Equip a={t.ch} x={x + 20} y={cy - 36} w={212} h={72} label="Motor · gearbox · drive sprocket">
      <Motor x={x + 42} y={cy} r={17} on={on} />
      <rect x={x + 72} y={cy - 20} width={50} height={40} rx="4" fill="url(#m-metal)" className="m-body" /><rect x={x + 72} y={cy - 20} width={50} height={40} rx="4" className="m-edge" />
      <line x1={x + 122} y1={cy} x2={sx - 30} y2={cy} className="m-edge" />
      <path d={`M${x + 288} ${cy - 30} H${sx} M${x + 288} ${cy + 30} H${sx}`} stroke="var(--m-edge)" strokeWidth="4" strokeDasharray="7 3" fill="none" />
      <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${sx}px ${cy}px`, animationDuration: '9s' }}>
        <circle cx={sx} cy={cy} r="26" className="m-body" /><circle cx={sx} cy={cy} r="26" className="m-edge" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${sx - 4} ${cy - 25} L${sx} ${cy - 33} L${sx + 4} ${cy - 25}`} transform={`rotate(${i * 36} ${sx} ${cy})`} className="m-body" stroke="var(--m-edge)" />)}
      </g>
      <circle cx={sx} cy={cy} r="5" className="m-hub" />
    </Equip>
    <Gauge a={t.ch} t="elongation" x={x + 72} y={y + 186} r={34} min={0} max={3.5} label="Chain elongation" />
    <text x={x + 130} y={y + 164} className="m-sub">Measured by vision from the</text><text x={x + 130} y={y + 177} className="m-sub">pitch of 10 links. Plan the change</text><text x={x + 130} y={y + 190} className="m-sub">at 2.5 %, replace at 3 %.</text>
    <Val a={t.ch} t="drive_current" x={x + 16} y={y + 226} w={132} label="Drive motor current" big />
    <Val a={t.ch} t="speed" x={x + 156} y={y + 226} w={132} label="Tray speed" big dec={2} />
    <Val a={t.ch} t="power" x={x + 16} y={y + 280} w={132} label="Drive power" />
    <Val a={t.ch} t="elongation" x={x + 156} y={y + 280} w={132} label="Chain elongation" dec={2} />
    <text x={x + 16} y={y + 334} className="m-sub">Drive current · last 24 h</text>
    <MiniTrend a={t.ch} t="drive_current" x={x + 16} y={y + 340} w={272} h={32} />
  </g>;
}

/* ---------------- conveyor network ---------------- */
const NET = [
  { id: 'BC-01', kind: 'belt', x1: 150, y1: 152, x2: 330, y2: 152, len: 320 },
  { id: 'BC-02', kind: 'belt', x1: 392, y1: 152, x2: 690, y2: 152, len: 860 },
  { id: 'BC-05', kind: 'belt', x1: 800, y1: 250, x2: 1090, y2: 250, len: 780 },
  { id: 'BC-07', kind: 'belt', x1: 104, y1: 452, x2: 350, y2: 386, len: 1240 },
  { id: 'BC-09', kind: 'belt', x1: 392, y1: 386, x2: 560, y2: 386, len: 410 },
  { id: 'TC-01', kind: 'tray', x1: 850, y1: 470, x2: 960, y2: 470, len: 62 },
  { id: 'BC-12', kind: 'belt', x1: 1070, y1: 470, x2: 1186, y2: 420, len: 640 },
  { id: 'TC-02', kind: 'tray', x1: 838, y1: 520, x2: 620, y2: 520, len: 48 },
];
const convAssets = n => (n.kind === 'belt' ? Object.values(parts(n.id)) : [TRAYS[n.id].vs, TRAYS[n.id].ch]);

function NetConv({ n, c }) {
  const m = useMimic();
  const as = convAssets(n); const st = worst(as.map(a => m.assetState(a)));
  const main = n.kind === 'belt' ? n.id : TRAYS[n.id].ch;
  const on = n.kind === 'belt' ? (m.read(n.id, 'speed').v || 0) > 0.5 : (m.read(main, 'speed').v || 0) > 1;
  const col = !on ? 'var(--m-eq-3)' : st === 'bad' ? 'var(--bad)' : st === 'warn' ? '#e8a317' : 'var(--m-edge)';
  const ang = Math.atan2(n.y2 - n.y1, n.x2 - n.x1) * 180 / Math.PI, len = Math.hypot(n.x2 - n.x1, n.y2 - n.y1);
  const health = Math.min(...as.map(a => c.db.health(a).health));
  const open = (c.demo.events || []).filter(e => e.title && as.includes(e.asset)).length;
  const mx = (n.x1 + n.x2) / 2, my = (n.y1 + n.y2) / 2; const flip = n.x2 < n.x1;
  const sel = st === 'bad' || st === 'warn' ? as.find(a => m.assetState(a) === st) : main;
  return <g>
    <g className="m-eq" onClick={e => { e.stopPropagation(); m.select(sel); }} role="button">
      <g transform={`rotate(${ang} ${n.x1} ${n.y1})`}>
        <rect x={n.x1} y={n.y1 - 6} width={len} height={12} rx="6" className="m-body" />
        <rect x={n.x1} y={n.y1 - 6} width={len} height={12} rx="6" fill="none" stroke={col} strokeWidth={st === 'good' ? 1.5 : 2.6} />
        {n.kind === 'tray' && Array.from({ length: Math.floor(len / 10) }, (_, i) => <line key={i} x1={n.x1 + 7 + i * 10} y1={n.y1 - 6} x2={n.x1 + 7 + i * 10} y2={n.y1 + 6} stroke={col} strokeWidth="1" />)}
        {on && <line x1={n.x1 + 6} y1={n.y1} x2={n.x1 + len - 6} y2={n.y1} className="m-flow belt" />}
        <circle cx={n.x1} cy={n.y1} r="7" className="m-body" stroke={col} strokeWidth="1.5" /><circle cx={n.x1 + len} cy={n.y1} r="8" className="m-body" stroke={col} strokeWidth="1.5" />
      </g>
      <text x={mx} y={my - 14 - (ang < -5 ? 10 : 0)} textAnchor="middle" className="m-label">{n.id}</text>
    </g>
    <g transform={`translate(${mx - 54} ${my + 12 + (ang < -5 ? 22 : 0)})`} onClick={() => m.select(sel)} style={{ cursor: 'pointer' }}>
      <rect width="108" height="30" rx="4" fill="var(--bg)" stroke={st === 'good' ? 'var(--m-eq-3)' : col} strokeWidth={st === 'good' ? 1 : 2} />
      <text x="6" y="12" className="m-val-l">{n.kind === 'belt' ? `${Math.round(m.read(n.id, 'load').v || 0).toLocaleString('en-IN')} t/h` : `${(m.read(main, 'speed').v || 0).toFixed(1)} m/min`} · {n.len} m</text>
      <text x="6" y="25" className="m-val-v" style={{ fontSize: 11.5, fill: health < 50 ? 'var(--bad)' : health < 75 ? '#b7791f' : undefined }}>health {health}<tspan className="m-val-u">{open ? ` · ${open} open` : ' · clear'}</tspan></text>
    </g>
  </g>;
}
const Node = ({ x, y, w = 44, h = 40, label, sub }) => <g className="m-shape"><rect x={x} y={y} width={w} height={h} rx="3" fill="url(#m-metal)" className="m-body" /><rect x={x} y={y} width={w} height={h} rx="3" className="m-edge" />
  <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" className="m-inner">{label}</text>{sub && <text x={x + w / 2} y={y + h + 13} textAnchor="middle" className="m-sub">{sub}</text>}</g>;
const Pile = ({ x, y, w, h, label }) => <g><path d={`M${x} ${y} L${x + w * 0.3} ${y - h} H${x + w * 0.7} L${x + w} ${y} Z`} className="m-body" /><path d={`M${x} ${y} L${x + w * 0.3} ${y - h} H${x + w * 0.7} L${x + w} ${y} Z`} className="m-edge" /><text x={x + w / 2} y={y + 13} textAnchor="middle" className="m-sub">{label}</text></g>;

function Network({ c }) {
  const { tick } = useApp(); const L = reader(c, tick);
  const rows = NET.map(n => { const as = convAssets(n); const ev = (c.demo.events || []).filter(e => e.title && as.includes(e.asset)); return { n, as, ev, health: Math.min(...as.map(a => c.db.health(a).health)), st: worst(as.flatMap(a => c.demo.classes[c.db.assetById[a].cls].tags.map(t => L(a, t[0]).st))) }; });
  return <Mimic c={c} w={1280} h={760}>
    <Title x={24} y={28}>Conveyor network · unloading to blast furnace stock house</Title>
    <Zone x={24} y={44} w={1232} h={270} label="Unloading and stockyard" />
    {/* wagon tippler */}
    <Equip a="WT-01" x={52} y={112} w={76} h={64} label="Wagon tippler">
      <circle cx={90} cy={144} r="32" className="m-body" /><circle cx={90} cy={144} r="32" className="m-edge" /><rect x={70} y={130} width={40} height={24} rx="2" className="m-body" /><rect x={70} y={130} width={40} height={24} rx="2" className="m-edge" /><circle cx={78} cy={158} r="4" className="m-hub" /><circle cx={102} cy={158} r="4" className="m-hub" />
    </Equip>
    <Val a="WT-01" t="rate" x={42} y={212} w={96} label="Tippling rate" />
    <Lbl x={44} y={92} muted size={10}>Rakes: iron ore fines, coking coal, limestone</Lbl>
    <line x1={122} y1={152} x2={143} y2={152} className="m-edge" markerEnd="url(#m-arrow)" />
    <Node x={340} y={126} w={44} h={52} label="JH-1" sub="Junction house 1" />
    {/* stockyard with stacker-reclaimer on the yard belt */}
    <Pile x={410} y={278} w={96} h={40} label="Iron ore fines" /><Pile x={516} y={278} w={96} h={40} label="Coking coal" /><Pile x={622} y={278} w={86} h={40} label="Limestone" />
    <Equip a="SR-01" x={700} y={110} w={92} h={150} label="Stacker-reclaimer" labelPos="above">
      <rect x={722} y={130} width={40} height={46} rx="3" fill="url(#m-metal)" className="m-body" /><rect x={722} y={130} width={40} height={46} rx="3" className="m-edge" />
      <path d="M742 176 L760 232 L772 228 L754 172 Z" className="m-body" /><path d="M742 176 L760 232 L772 228 L754 172 Z" className="m-edge" />
      <g className="m-spin" style={{ transformOrigin: '768px 238px', animationDuration: '4s' }}><circle cx={768} cy={238} r="14" className="m-body" /><circle cx={768} cy={238} r="14" className="m-edge" />{[0, 45, 90, 135].map(a => <line key={a} x1={754} y1={238} x2={782} y2={238} transform={`rotate(${a} 768 238)`} className="m-glyph" />)}</g>
    </Equip>
    <Val a="SR-01" t="rate" x={596} y={56} w={96} label="Reclaim rate" />
    <line x1={782} y1={244} x2={794} y2={248} className="m-edge" markerEnd="url(#m-arrow)" />
    <Node x={1100} y={224} w={44} h={52} label="JH-3" sub="Junction house 3" />
    <path d="M1144 250 H1200 V296" className="m-edge" strokeDasharray="5 4" markerEnd="url(#m-arrow)" /><circle cx={1200} cy={303} r="9" className="m-body" /><circle cx={1200} cy={303} r="9" className="m-edge" /><text x={1200} y={307} textAnchor="middle" className="m-inner">A</text>
    <Lbl x={1150} y={242} muted size={10}>to BC-07</Lbl>
    <Zone x={24} y={326} w={1232} h={236} label="Trunk conveyors and sinter plant" />
    <circle cx={62} cy={452} r="9" className="m-body" /><circle cx={62} cy={452} r="9" className="m-edge" /><text x={62} y={456} textAnchor="middle" className="m-inner">A</text>
    <line x1={72} y1={452} x2={94} y2={452} className="m-edge" markerEnd="url(#m-arrow)" />
    <Node x={352} y={360} w={36} h={50} label="TT" sub="Transfer tower" />
    {/* proportioning bins */}
    {[0, 1, 2, 3].map(i => <Tank key={i} x={572 + i * 34} y={352} w={30} h={62} cone={18} />)}
    <text x={640} y={346} textAnchor="middle" className="m-sub">Proportioning bins 1–8</text>
    <path d="M640 414 V452 H660" className="m-edge" markerEnd="url(#m-arrow)" />
    {/* sinter machine */}
    <g className="m-shape"><rect x={664} y={440} width={172} height={30} rx="4" fill="url(#m-metal)" className="m-body" /><rect x={664} y={440} width={172} height={30} rx="4" className="m-edge" /><rect x={690} y={426} width={36} height={14} className="m-body" /><rect x={690} y={426} width={36} height={14} className="m-edge" /><rect x={732} y={444} width={98} height={8} fill="url(#m-hot)" opacity=".8" />
      <text x={750} y={486} textAnchor="middle" className="m-sub">Sinter machine · hot screen</text></g>
    <path d="M846 474 V512" className="m-edge" strokeDasharray="4 3" /><Lbl x={856} y={552} muted size={10}>hot return fines</Lbl>
    <path d="M612 520 H590 V420" className="m-edge" markerEnd="url(#m-arrow)" />
    {/* cooler */}
    <g className="m-shape"><circle cx={1014} cy={470} r="38" className="m-body" /><circle cx={1014} cy={470} r="38" className="m-edge" /><circle cx={1014} cy={470} r="20" className="m-glyph" /><text x={1014} y={474} textAnchor="middle" className="m-inner">Cooler</text><text x={1014} y={524} textAnchor="middle" className="m-sub">Circular sinter cooler</text></g>
    <Node x={1196} y={380} w={48} h={50} label="BF" sub="Stock house" />
    {NET.map(n => <NetConv key={n.id} n={n} c={c} />)}
    {/* register */}
    <Zone x={24} y={574} w={1232} h={170} label="Conveyor register · state, load, health and open defects" />
    {rows.map((r, i) => { const x = 36 + i * 152, y = 598; const main = r.n.kind === 'belt' ? r.n.id : TRAYS[r.n.id].ch; return <g key={r.n.id}>
      <rect x={x} y={y} width={144} height={136} rx="5" fill="var(--bg)" stroke={r.st === 'bad' ? 'var(--bad)' : r.st === 'warn' ? '#e8a317' : 'var(--m-eq-3)'} strokeWidth={r.st === 'good' ? 1 : 2} />
      <Lamp a={r.as.find(a => r.ev.some(e => e.asset === a)) || main} x={x + 14} y={y + 16} r={5} />
      <text x={x + 26} y={y + 20} className="m-label">{r.n.id}</text>
      <text x={x + 134} y={y + 20} textAnchor="end" className="m-sub">{r.n.len.toLocaleString('en-IN')} m</text>
      <text x={x + 10} y={y + 36} className="m-sub" style={{ fontSize: 9.5 }}>{(r.n.kind === 'belt' ? beltMeta[r.n.id].mat : TRAYS[r.n.id].mat).split(' (')[0].split(',')[0]}</text>
      <text x={x + 10} y={y + 58} className="m-val-v">{r.n.kind === 'belt' ? Math.round(L(r.n.id, 'load').v || 0).toLocaleString('en-IN') : (L(main, 'drive_current').v || 0).toFixed(0)}<tspan className="m-val-u"> {r.n.kind === 'belt' ? 't/h' : 'A drive'}</tspan></text>
      <text x={x + 134} y={y + 58} textAnchor="end" className="m-val-v" style={{ fill: r.health < 50 ? 'var(--bad)' : r.health < 75 ? '#b7791f' : undefined }}>{r.health}<tspan className="m-val-u"> health</tspan></text>
      <rect x={x + 10} y={y + 66} width={124} height="5" rx="2.5" className="m-g-track-r" /><rect x={x + 10} y={y + 66} width={124 * r.health / 100} height="5" rx="2.5" fill={r.health < 50 ? 'var(--bad)' : r.health < 75 ? '#e8a317' : 'var(--m-edge)'} />
      {r.ev.length ? r.ev.slice(0, 2).map((e, k) => <g key={e.id}><text x={x + 10} y={y + 90 + k * 26} className="m-text" style={{ fontSize: 9.5, fontWeight: 700, fill: e.severity === 'bad' ? 'var(--bad)' : '#b7791f' }}>{e.finding}</text><text x={x + 10} y={y + 102 + k * 26} className="m-sub" style={{ fontSize: 9.5 }}>{e.asset} · {e.rulDays} d to act</text></g>)
        : <text x={x + 10} y={y + 90} className="m-sub">No open defect</text>}
    </g>; })}
  </Mimic>;
}

export default { 'belt-health': BeltHealth, 'tray-health': TrayHealth, 'conveyor-network': Network };
