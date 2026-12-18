/* The 3D twin view, shared by every demo. A small perspective renderer draws the plant into the SVG (no 3D library).
   A board is a plain config: build(F, L) adds the static faces and lines, dyn(F, L, t, V, motion) the moving parts,
   views name the camera positions (a view with assets is framed on them automatically), calls the live value callouts
   (placed automatically) and info the side panel text and tiles. Every part is bound to its asset, so a click opens it.
   Drag to orbit, scroll or +/− to zoom, double-click a unit to fly to it. Modes: Process, Thermal and Cutaway.
   The side panel can be hidden for a full-width model, and the board can go full screen. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mimic, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, LINE, Panel, LiveTile, Btn, Para, nf, EventCard } from './cables-ui.jsx';
import { usePersist } from '../lib/store.js';
import { add, sub, mul, dot, cross, norm, lerp, rgb, mixc, iron, HOT, LIGHT } from './twin-geo.js';

const TMAX = 1600;
const TINT = { warn: [232, 163, 23], bad: [229, 72, 77], sel: [37, 99, 235] };
const FLOW_COL = { ore: '#d6c58c', dri: '#9fb3c8', gas: '#cfd6dd', green: '#a89a7a', pellet: '#8f8a86', coke: '#7c7f86', water: '#5aa0d8', chw: '#4fb3d9', hot: '#e8834a', air: '#b8c7d6', steam: '#e6e9ee', power: '#f2c14e', melt: '#f08a3c', product: '#9db4a0', pipe: '#8a90a0', oil: '#8c6b3e', pulp: '#d9cfae', chem: '#9a8fd0', coal: '#5b5b5b', ash: '#a9a39a', gasf: '#cfd6dd' };
const W = 1280, VY = 44, VH = 722, VX = 12;
const SX = 944, SW = 324;
const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Bounding boxes per asset and of the whole scene. */
function bounds(F, L) {
  const bb = {}; const all = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; const order = [];
  const grow = (a, p) => {
    for (let i = 0; i < 3; i++) { all[0][i] = Math.min(all[0][i], p[i]); all[1][i] = Math.max(all[1][i], p[i]); }
    if (!a) return; let b = bb[a]; if (!b) { b = bb[a] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; order.push(a); }
    for (let i = 0; i < 3; i++) { b[0][i] = Math.min(b[0][i], p[i]); b[1][i] = Math.max(b[1][i], p[i]); }
  };
  F.forEach(f => f.p.forEach(p => grow(f.a, p)));
  L.forEach(l => l.pts.forEach(p => grow(l.a, p)));
  return { bb, all, order };
}
const unionBox = (bb, ids) => { const u = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; let n = 0; ids.forEach(a => { const b = bb[a]; if (!b) return; n++; for (let i = 0; i < 3; i++) { u[0][i] = Math.min(u[0][i], b[0][i]); u[1][i] = Math.max(u[1][i], b[1][i]); } }); return n ? u : null; };

function TwinView({ c, B }) {
  const m = useMimic();
  const S = useMemo(() => {
    const F = [], L = []; B.build(F, L);
    const F2 = F.slice(), L2 = L.slice(); const pr = (x, y, d) => d; B.dyn && B.dyn(F2, L2, 0, { r: pr, st: () => 'good', ...(B.live ? B.live(pr) : {}) }, false);
    const bnd = bounds(F2, L2);
    const views = {}; const units = {};
    const defYaw = B.yaw ?? -0.6, defPitch = B.pitch ?? 0.48;
    for (const [k, v] of Object.entries(B.views)) {
      const box = (v.assets && unionBox(bnd.bb, v.assets)) || bnd.all;
      const ext = sub(box[1], box[0]); const r = 0.5 * Math.hypot(ext[0], ext[1], ext[2] * 0.8);
      const tgt = v.tgt || [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2, box[0][2] + Math.max(0, ext[2]) * 0.32];
      views[k] = { label: v.label || (k === 'all' ? 'Overview' : k), tgt, yaw: v.yaw ?? defYaw, pitch: v.pitch ?? defPitch, dist: v.dist || (v.distK || 1) * Math.max(12, r * (k === 'all' ? 1.8 : 2.0)), assets: v.assets };
      if (k !== 'all') (v.assets || []).forEach(a => { if (!units[a]) units[a] = k; });
    }
    const g = bnd.all; const gm = B.groundPad ?? 8;
    const ground = B.ground || [Math.floor((g[0][0] - gm) / 5) * 5, Math.floor((g[0][1] - gm) / 5) * 5, Math.ceil((g[1][0] + gm) / 5) * 5, Math.ceil((g[1][1] + gm) / 5) * 5];
    const shadows = B.shadows === false ? [] : B.shadows || bnd.order.map(a => bnd.bb[a]).filter(b => b[0][2] < 1.5 && b[1][2] - b[0][2] > 1.2).map(b => [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, Math.min(30, (b[1][0] - b[0][0]) / 2 + 0.4), Math.min(30, (b[1][1] - b[0][1]) / 2 + 0.4)]);
    return { F, L, bb: bnd.bb, order: bnd.order, views, units, ground, shadows };
  }, [B]);
  const VIEWS = S.views;
  const [view, setView] = useState('all');
  const [mode, setMode] = useState('process');
  const [cut, setCut] = useState(!!B.cutaway);
  const [spin, setSpin] = useState(() => !reduced() && B.spin !== false);
  const [panel, setPanel] = usePersist('twinpanel', true);
  const [full, setFull] = useState(false);
  const [hover, setHover] = useState(null);
  const [, setFrame] = useState(0);
  const cam = useRef({ ...VIEWS.all, dist: VIEWS.all.dist * 1.25, yaw: VIEWS.all.yaw - 0.5 });
  const goal = useRef(VIEWS.all);
  const drag = useRef(null); const lastTap = useRef({ at: 0, u: null }); const gRef = useRef(null);
  const motion = useRef(!reduced());
  const spinRef = useRef(spin); spinRef.current = spin;
  const VW = panel ? 920 : W - 2 * VX; const CX = VX + VW / 2, CY = VY + VH / 2 + 20; const FOC = panel ? 820 : 900;

  useEffect(() => {
    let raf, last = performance.now(), acc = 0;
    const loop = now => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
      const k = cam.current, g = goal.current;
      if (g) {
        const f = 1 - Math.pow(0.002, dt);
        const dy = ((g.yaw - k.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        k.yaw += dy * f; k.pitch = lerp(k.pitch, g.pitch, f); k.dist = lerp(k.dist, g.dist, f); k.tgt = k.tgt.map((v, i) => lerp(v, g.tgt[i], f));
        if (Math.abs(dy) < 0.002 && Math.abs(k.dist - g.dist) < 0.05 && Math.hypot(...sub(k.tgt, g.tgt)) < 0.02) goal.current = null;
      } else if (spinRef.current && !drag.current) k.yaw += dt * 0.07;
      if (acc > 1 / 30 && (motion.current || goal.current || (spinRef.current && !drag.current))) { acc = 0; setFrame(n => n + 1); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => {
    const el = gRef.current; if (!el) return undefined;
    const onWheel = e => { e.preventDefault(); goal.current = null; const k = cam.current; k.dist = Math.max(6, Math.min(900, k.dist * Math.exp(e.deltaY * 0.0012))); setFrame(n => n + 1); };
    el.addEventListener('wheel', onWheel, { passive: false });
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => { el.removeEventListener('wheel', onWheel); document.removeEventListener('fullscreenchange', onFs); };
  }, []);
  const toggleFull = () => {
    const host = gRef.current?.ownerSVGElement?.closest('.mimic');
    if (document.fullscreenElement) document.exitFullscreen?.(); else host?.requestFullscreen?.().catch(() => {});
  };

  const rd = (a, t, d) => { const v = m.read(a, t).v; return v == null ? d : v; };
  const V = { r: rd, st: a => m.assetState(a), ...(B.live ? B.live(rd) : {}) };
  const t = performance.now() / 1000;
  const faces = S.F.slice(); const lines = S.L.slice(); B.dyn && B.dyn(faces, lines, t, V, motion.current);

  const k = cam.current; const eye = [k.tgt[0] + k.dist * Math.cos(k.pitch) * Math.sin(k.yaw), k.tgt[1] - k.dist * Math.cos(k.pitch) * Math.cos(k.yaw), k.tgt[2] + k.dist * Math.sin(k.pitch)];
  const fw = norm(sub(k.tgt, eye)), rt = norm(cross(fw, [0, 0, 1])), up = cross(rt, fw);
  const P = p => { const d = sub(p, eye); const z = dot(d, fw); return [CX + FOC * dot(d, rt) / z, CY - FOC * dot(d, up) / z, z]; };
  const near = 0.3;

  const states = {}; const stOf = a => (a in states ? states[a] : (states[a] = m.assetState(a)));
  const blink = Math.floor(t * 2) % 2 === 0;
  const thermal = mode === 'thermal';
  const items = [];
  for (const f of faces) {
    if (f.onlyCut && !cut) continue;
    if (f.shell && cut) continue; // roofs: gone in cutaway
    const facing = dot(f.n, sub(eye, f.c)) > 0; let inner = false;
    if (cut && f.cut) { if (facing) continue; inner = true; } else if (!facing && !f.two) continue;
    const pts = f.p.map(P); if (pts.some(q => q[2] < near)) continue;
    const nn = inner || !facing ? mul(f.n, -1) : f.n; const lam = 0.7 * Math.max(0, dot(nn, LIGHT)) + 0.35 * Math.abs(dot(nn, norm(sub(eye, f.c)))); let col;
    if (f.glow) col = rgb(f.heat && (thermal || cut) ? iron(f.heat(V) / (B.tmax || TMAX)) : f.col, 0.9 + 0.12 * Math.sin(t * 7 + f.c[0]));
    else if (inner && !f.plain) col = rgb(iron((f.heat ? f.heat(V) : 120) / (B.tmax || TMAX)), 0.55 + 0.5 * lam);
    else if (thermal && f.heat) col = rgb(iron(f.heat(V) / (B.tmax || TMAX)), 0.62 + 0.45 * lam);
    else {
      let base = thermal ? mixc(f.col, [196, 200, 206], 0.6) : f.col; const st = f.a ? stOf(f.a) : 'good';
      if (!thermal && (st === 'warn' || (st === 'bad' && blink))) base = mixc(base, TINT[st], st === 'bad' ? 0.55 : 0.45);
      if (f.a && f.a === m.sel) base = mixc(base, TINT.sel, 0.35);
      col = rgb(base, (0.5 + 0.6 * lam) * (hover && f.a === hover ? 1.12 : 1));
    }
    items.push({ d: 'M' + pts.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + 'Z', z: pts.reduce((n, q) => n + q[2], 0) / pts.length - (f.bias || 0), col, a: f.a, u: f.u });
  }
  for (const l of lines) {
    const pts = l.pts.map(P); if (pts.some(q => q[2] < near)) continue;
    const z = pts.reduce((n, q) => n + q[2], 0) / pts.length - (l.bias || 0); const st = l.a ? stOf(l.a) : 'good';
    let base = thermal && !l.glow ? mixc(l.col, [196, 200, 206], 0.6) : l.col;
    if (!thermal && l.a && (st === 'warn' || (st === 'bad' && blink))) base = mixc(base, TINT[st], 0.45);
    if (l.a && l.a === m.sel) base = mixc(base, TINT.sel, 0.35);
    items.push({ line: pts, w: Math.max(0.6, FOC * l.w / z), z, col: rgb(base, l.glow ? 1 : hover && l.a === hover ? 1.08 : 0.92), a: l.a, u: l.u, flow: l.flow, op: l.frame ? 0.55 * Math.max(0.12, Math.min(1, (k.dist - 10) / 45)) : l.op, dash: l.dash });
  }
  const scaleR = 60 / Math.max(20, k.dist);
  /* a mark with near shows only when the camera is close enough (name tags of small parts) */
  B.marks && B.marks(V, t, cut, motion.current).forEach(mk => { if (mk.near && scaleR < mk.near) return; const q = P(mk.p); if (q[2] > near) items.push({ mark: mk, q, z: q[2] - (mk.kind === 'glow' ? (cut ? 4 : 1) : mk.kind === 'steam' ? 0 : 1.5) }); });
  items.sort((x, y) => y.z - x.z);

  const [gx0, gy0, gx1, gy1] = S.ground;
  const G = [[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1]].map(([x, y]) => P([x, y, 0]));
  const step = B.grid || (Math.max(gx1 - gx0, gy1 - gy0) > 160 ? 20 : Math.max(gx1 - gx0, gy1 - gy0) > 60 ? 10 : 5);
  const grid = []; for (let x = Math.ceil(gx0 / step) * step; x <= gx1; x += step) grid.push([[x, gy0, 0], [x, gy1, 0]]); for (let y = Math.ceil(gy0 / step) * step; y <= gy1; y += step) grid.push([[gx0, y, 0], [gx1, y, 0]]);
  const shadows = S.shadows.map(([x, y, rx, ry]) => Array.from({ length: 16 }, (_, j) => P([x + rx * Math.cos(j / 16 * Math.PI * 2) + 0.6, y + ry * Math.sin(j / 16 * Math.PI * 2) - 0.6, 0.02])));

  /* interaction */
  const pick = e => { const el = e.target.closest && e.target.closest('[data-a],[data-u]'); return el ? { a: el.getAttribute('data-a'), u: el.getAttribute('data-u') } : null; };
  const onDown = e => { drag.current = { x: e.clientX, y: e.clientY, moved: false, hit: pick(e) }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } };
  const onMove = e => {
    const d = drag.current;
    if (!d) { const h = pick(e); const a = h?.a || null; if (a !== hover) setHover(a); return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true; goal.current = null; setSpin(false); const kk = cam.current; kk.yaw -= dx * 0.0065; kk.pitch = Math.max(0.04, Math.min(1.45, kk.pitch + dy * 0.0045)); d.x = e.clientX; d.y = e.clientY; setFrame(n => n + 1);
  };
  const fly = v => { if (!VIEWS[v]) return; setView(v); goal.current = VIEWS[v]; };
  const onUp = () => {
    const d = drag.current; drag.current = null; if (!d || d.moved || !d.hit) return;
    const u = d.hit.u && VIEWS[d.hit.u] ? d.hit.u : S.units[d.hit.a]; const now = performance.now();
    if (u && lastTap.current.u === u && now - lastTap.current.at < 350) { fly(VIEWS[u] ? u : 'all'); lastTap.current = { at: 0, u: null }; return; }
    lastTap.current = { at: now, u };
    if (d.hit.a) m.select(d.hit.a);
  };
  const zoom = f => { goal.current = null; cam.current.dist = Math.max(6, Math.min(900, cam.current.dist * f)); setFrame(n => n + 1); };

  /* callouts: anchored on the asset (top centre, or a given point), boxes placed left or right of the model and spread out */
  const inView = q => q[2] > near && q[0] > VX + 4 && q[0] < VX + VW - 4 && q[1] > VY + 70 && q[1] < VY + VH - 30;
  const anchorOf = (a, at, kth) => { if (at) return at; const b = S.bb[a]; if (!b) return null; const cx = (b[0][0] + b[1][0]) / 2, cy = (b[0][1] + b[1][1]) / 2;
    return kth === 0 ? [cx, cy, b[1][2]] : kth === 1 ? [cx, cy, (b[0][2] + b[1][2]) / 2] : [lerp(b[0][0], b[1][0], 0.25 * kth), cy, lerp(b[0][2], b[1][2], 0.6)]; };
  const callList = (B.calls || {})[view] || (view !== 'all' && VIEWS[view].assets ? (B.calls?.all || []).filter(x => VIEWS[view].assets.includes(x[0])) : []);
  const seenA = {};
  const raw = callList.map(([a, tg, label, at]) => { const kth = seenA[a] = (seenA[a] ?? -1) + 1; const p = anchorOf(a, at, kth); if (!p) return null; const q = P(p); if (!inView(q)) return null; const r = m.read(a, tg); if (!r.def) return null;
    const lab = label || r.def.name; return { a, tg, lab, q, r, w: Math.max(112, Math.min(210, lab.length * 5.6 + 16)), h: 34 }; }).filter(Boolean);
  const placed = [];
  ['L', 'R'].forEach(side => {
    const list = raw.filter(x => (side === 'L') === (x.q[0] < CX)).sort((a, b) => a.q[1] - b.q[1]);
    let yMin = VY + 74;
    list.forEach(x => {
      const off = 46 + Math.min(70, Math.abs(x.q[0] - CX) * 0.08);
      const bx = side === 'L' ? Math.max(VX + 6, x.q[0] - off - x.w) : Math.min(VX + VW - x.w - 6, x.q[0] + off);
      let by = Math.max(yMin, x.q[1] - 58); by = Math.min(by, VY + VH - x.h - 52);
      yMin = by + x.h + 6; placed.push({ ...x, bx, by });
    });
  });
  const callouts = placed.map(({ a, tg, lab, q, r, w, h, bx, by }) => {
    const ex = q[0] < bx ? bx : q[0] > bx + w ? bx + w : q[0], ey = q[1] < by ? by : q[1] > by + h ? by + h : q[1];
    const col = r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : LINE; const dec = r.unit === 'count' || Math.abs(r.v) >= 100 ? 0 : Math.abs(r.v) >= 10 ? 1 : 2;
    return <g key={a + tg} data-a={a} style={{ cursor: 'pointer' }}>
      <line x1={q[0]} y1={q[1]} x2={ex} y2={ey} style={{ stroke: r.st === 'good' ? 'var(--m-edge)' : col, strokeWidth: 1, opacity: 0.8 }} />
      <circle cx={q[0]} cy={q[1]} r="3" style={{ fill: r.st === 'good' ? 'var(--brand)' : col, stroke: 'var(--bg)', strokeWidth: 1.2 }} />
      <rect x={bx} y={by} width={w} height={h} rx="5" style={{ fill: r.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: r.st === 'good' ? 1 : 1.8, opacity: 0.96 }} />
      <text x={bx + 8} y={by + 13} style={T(9.3, 400, MUT)}>{lab.length > 36 ? lab.slice(0, 35) + '…' : lab}</text>
      <text x={bx + 8} y={by + 28} key={m.tick} style={{ ...T(13, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : nf(r.v, dec)}<tspan style={T(9.5, 400, MUT)}> {r.unit}</tspan></text>
    </g>;
  });
  const tags = view === 'all' ? Object.entries(B.tags || {}).map(([u, label]) => { const v = VIEWS[u]; const b = v && v.assets ? unionBox(S.bb, v.assets) : null; if (!b) return null;
    const q = P([(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, b[1][2] + 1.5]); if (!inView(q)) return null; const w = label.length * 6.4 + 22;
    return <g key={u} data-u={u} style={{ cursor: 'pointer' }}><rect x={q[0] - w / 2} y={q[1] - 22} width={w} height={20} rx="10" style={{ fill: 'var(--m-text)', opacity: 0.88 }} /><text x={q[0]} y={q[1] - 8} textAnchor="middle" style={T(10.5, 650, 'var(--bg)', { letterSpacing: '.03em' })}>{label}</text><line x1={q[0]} y1={q[1] - 2} x2={q[0]} y2={q[1] + 8} style={{ stroke: 'var(--m-text)', opacity: 0.6 }} /></g>; }).filter(Boolean) : [];
  const markEl = (mk, q, i) => (mk.kind === 'dot'
    ? <g key={'mk' + i} data-a={mk.a} style={{ cursor: 'pointer' }}><circle cx={q[0]} cy={q[1]} r={mk.r || 4} style={{ fill: rgb(mk.col), stroke: '#fff', strokeWidth: 1.2 }} />{mk.label && <text x={q[0]} y={q[1] - 8} textAnchor="middle" style={{ ...T(9.5, 700, 'var(--m-text)'), ...NUM }}>{mk.label}</text>}</g>
    : mk.kind === 'steam' ? <circle key={'mk' + i} cx={q[0]} cy={q[1]} r={mk.r * scaleR} style={{ fill: '#f4f6f8', opacity: mk.o, pointerEvents: 'none' }} />
      : mk.kind === 'led' ? <circle key={'mk' + i} cx={q[0]} cy={q[1]} r={Math.max(1.5, (mk.r || 0.25) * FOC / q[2])} style={{ fill: mk.col, pointerEvents: 'none' }} />
        : <circle key={'mk' + i} cx={q[0]} cy={q[1]} r={mk.r * scaleR} style={{ fill: mk.fill || 'url(#tw-arc)', opacity: mk.o ?? 1, pointerEvents: 'none' }} />);

  const btn = (x, y, w, label, on, click) => <Btn key={label} x={x} y={y} w={w} h={26} label={label} on={on} onClick={click} />;
  const vKeys = Object.keys(VIEWS); const vbw = Math.min(118, Math.floor((VW - 4 * 92 - 40) / vKeys.length) - 6);
  const flows = B.flows || []; let lx = VX + 22; const fcol = kk => (B.flowCol && B.flowCol[kk]) || FLOW_COL[kk] || '#9aa';
  const legendItems = flows.map(([l, kk]) => { const x = lx; lx += l.length * 5.4 + 44; return { l, kk, x }; });
  const noteX = lx; const legendW = noteX - VX - 12 + (B.flowNote ? B.flowNote.length * 5.3 + 10 : 0); const legendFits = legendW < VW - 200;
  const cid = 'tw-clip-' + B.id;
  return <g>
    <defs>
      <clipPath id={cid}><rect x={VX} y={VY} width={VW} height={VH} rx="8" /></clipPath>
      <radialGradient id="tw-arc"><stop offset="0" stopColor="#fffbe6" stopOpacity="1" /><stop offset=".35" stopColor="#ffd36b" stopOpacity=".85" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient>
      <radialGradient id="tw-blue"><stop offset="0" stopColor="#e8f4ff" stopOpacity="1" /><stop offset=".4" stopColor="#7cc4ff" stopOpacity=".7" /><stop offset="1" stopColor="#2b7bd6" stopOpacity="0" /></radialGradient>
      <linearGradient id="tw-iron" x1="0" y1="0" x2="1" y2="0">{HOT.map(([o, cc]) => <stop key={o} offset={o} stopColor={rgb(cc)} />)}</linearGradient>
      <linearGradient id="tw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--bg)" /><stop offset="1" stopColor="var(--m-bg)" /></linearGradient>
    </defs>
    <text x={16} y={28} className="m-title">{B.title}</text>
    <rect x={VX} y={VY} width={VW} height={VH} rx="8" style={{ fill: 'url(#tw-sky)', stroke: LINE }} />
    <g ref={gRef} clipPath={`url(#${cid})`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => hover && setHover(null)}
      style={{ cursor: drag.current?.moved ? 'grabbing' : 'grab', touchAction: 'none' }}>
      <rect x={VX} y={VY} width={VW} height={VH} style={{ fill: 'transparent' }} />
      {G.every(q => q[2] > near) && <path d={'M' + G.map(q => `${q[0]} ${q[1]}`).join('L') + 'Z'} style={{ fill: 'var(--m-eq-2)', opacity: 0.55 }} />}
      {grid.map(([a, b], i) => { const p = P(a), q = P(b); return p[2] > near && q[2] > near ? <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.7, opacity: 0.6 }} /> : null; })}
      {shadows.map((s, i) => (s.every(q => q[2] > near) ? <path key={i} d={'M' + s.map(q => `${q[0]} ${q[1]}`).join('L') + 'Z'} style={{ fill: '#000', opacity: 0.09 }} /> : null))}
      {items.map((it, i) => (it.mark ? markEl(it.mark, it.q, i) : it.line
        ? <g key={i} data-a={it.a || undefined} data-u={it.u || undefined}>
            <polyline points={it.line.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} style={{ fill: 'none', stroke: it.col, strokeWidth: it.w, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: it.op ?? 1, strokeDasharray: it.dash ? `${Math.max(2, it.w * 2)} ${Math.max(3, it.w * 2.5)}` : undefined }} />
            {it.flow && <polyline className="m-flow" points={it.line.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} style={{ stroke: fcol(it.flow), strokeWidth: Math.max(1.2, it.w * 0.45), opacity: 0.95 }} />}
          </g>
        : <path key={i} d={it.d} data-a={it.a || undefined} data-u={it.u || undefined} style={{ fill: it.col, stroke: it.col, strokeWidth: 0.6, strokeLinejoin: 'round' }} />))}
      {tags}{callouts}
    </g>

    {vKeys.map((v, i) => btn(VX + 12 + i * (vbw + 6), VY + 12, vbw, VIEWS[v].label, view === v, () => fly(v)))}
    {btn(VX + VW - 12 - 4 * 86 - 3 * 6, VY + 12, 86, 'Process', mode === 'process', () => setMode('process'))}
    {btn(VX + VW - 12 - 3 * 86 - 2 * 6, VY + 12, 86, 'Thermal', mode === 'thermal', () => setMode('thermal'))}
    {btn(VX + VW - 12 - 2 * 86 - 6, VY + 12, 86, 'Cutaway', cut, () => setCut(x => !x))}
    {btn(VX + VW - 12 - 86, VY + 12, 86, spin ? 'Orbit on' : 'Orbit off', spin, () => { setSpin(x => !x); goal.current = null; })}
    {btn(VX + VW - 12 - 2 * 110 - 6, VY + 44, 110, panel ? 'Hide panel ›' : '‹ Show panel', false, () => setPanel(p => !p))}
    {btn(VX + VW - 12 - 110, VY + 44, 110, full ? 'Exit full screen' : 'Full screen', full, toggleFull)}
    <text x={VX + 14} y={VY + 61} style={T(9.5, 400, MUT)}>Drag to orbit · scroll to zoom · double-click a unit to fly to it · click a part for its asset</text>
    {btn(VX + VW - 12 - 30, VY + VH - 42, 30, '+', false, () => zoom(0.82))}
    {btn(VX + VW - 12 - 66, VY + VH - 42, 30, '−', false, () => zoom(1.22))}
    {btn(VX + VW - 12 - 66 - 64, VY + VH - 42, 58, 'Reset', false, () => fly(view))}
    {(thermal || cut) ? <g>
      <rect x={VX + 12} y={VY + VH - 52} width={250} height={40} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      <text x={VX + 22} y={VY + VH - 37} style={T(9.5, 600, MUT)}>Process temperature{cut ? ' · inside in cutaway' : ''}</text>
      <rect x={VX + 22} y={VY + VH - 31} width={170} height={8} rx="2" style={{ fill: 'url(#tw-iron)' }} />
      <text x={VX + 198} y={VY + VH - 24} style={{ ...T(9, 400, MUT), ...NUM }}>0–{(B.tmax || TMAX).toLocaleString('en-IN')} °C</text>
    </g> : flows.length > 0 && <g>
      <rect x={VX + 12} y={VY + VH - 42} width={legendFits ? legendW : noteX - VX - 12} height={28} rx="6" style={{ fill: 'var(--bg)', stroke: LINE, opacity: 0.94 }} />
      {legendItems.map(({ l, kk, x }) => <g key={l}><line x1={x} y1={VY + VH - 27} x2={x + 20} y2={VY + VH - 27} style={{ stroke: fcol(kk), strokeWidth: 4, strokeLinecap: 'round' }} /><text x={x + 26} y={VY + VH - 23} style={T(9.5, 400, MUT)}>{l}</text></g>)}
      {B.flowNote && legendFits && <text x={noteX} y={VY + VH - 23} style={T(9.5, 400, MUT)}>{B.flowNote}</text>}
    </g>}

    {panel && <Side c={c} B={B} S={S} view={view} V={V} fly={fly} t={t} motion={motion.current} />}
  </g>;
}

/* ---------------- side panel ---------------- */
export function Side({ c, B, S, view, V, fly, t, motion }) {
  const m = useMimic(); const info = (B.info || {})[view] || (B.info || {}).all || [B.title, '', []];
  const [title, text, tiles0] = info; const tiles = (tiles0 || []).slice(0, 6);
  const rows = Math.ceil(tiles.length / 2);
  const worst = ids => { const s = ids.map(a => m.assetState(a)); return s.includes('bad') ? 'bad' : s.includes('warn') ? 'warn' : 'good'; };
  const stCol = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD);
  let y = 144 + rows * 66;
  const out = [];
  const custom = B.side && B.side({ m, V, view, t, motion, y, SX, SW, read: (a, tg) => m.read(a, tg).v });
  if (custom) { out.push(<g key="custom">{custom.el}</g>); y = custom.y; }
  else {
    const name = a => c.db?.assetById?.[a]?.name || a;
    const list = view === 'all'
      ? Object.entries(S.views).filter(([k, v]) => k !== 'all' && v.assets).map(([k, v]) => ({ key: k, label: v.label, st: worst(v.assets), sub: `${v.assets.length} assets`, click: () => fly(k) }))
      : (S.views[view].assets || []).map(a => ({ key: a, label: a, name: name(a), st: m.assetState(a), click: () => m.select(a) }));
    const n = Math.min(list.length, 7); const h = 34 + n * 30;
    if (n) {
      out.push(<g key="units">
        <Panel x={SX} y={y} w={SW} h={h} title={view === 'all' ? 'Units in the twin' : 'Assets in this view'} sub="state from all tags" />
        {list.slice(0, n).map((u, i) => { const yy = y + 28 + i * 30;
          return <g key={u.key} onClick={u.click} style={{ cursor: 'pointer' }} role="button">
            <rect x={SX + 10} y={yy} width={SW - 20} height={26} rx="5" style={{ fill: 'var(--bg)', stroke: u.st === 'good' ? LINE : stCol(u.st), strokeWidth: u.st === 'good' ? 1 : 1.6 }} />
            <circle cx={SX + 24} cy={yy + 13} r="4.5" style={{ fill: stCol(u.st) }} />
            <text x={SX + 36} y={yy + 17} style={T(10.8, 650)}>{u.label}</text>
            <text x={SX + SW - 20} y={yy + 17} textAnchor="end" style={T(9.8, 400, MUT)}>{u.sub ? `${u.sub} · ${u.st === 'good' ? 'normal' : u.st === 'warn' ? 'near a limit' : 'alarm'} ›` : (u.name.length > 34 ? u.name.slice(0, 33) + '…' : u.name)}</text>
          </g>; })}
      </g>);
      y += h + 8;
    }
  }
  const room = 766 - y;
  if (room > 110) {
    const ids = view === 'all' ? S.order : (S.views[view].assets || []);
    const ev = (c.demo.events || []).find(e => e.title && ids.includes(e.asset) && m.assetState(e.asset) !== 'good');
    const watch = (B.watch || {})[view] || (B.watch || {}).all;
    if (ev) out.push(<EventCard key="ev" c={c} a={ev.asset} ev={ev.id} x={SX} y={y} w={SW} h={room} n={46} />);
    else if (watch) out.push(<g key="w"><Panel x={SX} y={y} w={SW} h={room} title="What to watch" /><Para x={SX + 12} y={y + 38} n={56} lh={14} size={10.8} max={Math.floor((room - 44) / 14)} text={typeof watch === 'function' ? watch(V) : watch} /></g>);
  }
  return <g>
    <Panel x={SX} y={44} w={SW} h={92} title={title} />
    <Para x={SX + 12} y={80} text={text} n={58} lh={13} size={10.2} fill="var(--m-text)" max={4} />
    {tiles.map(([a, tg, label, sub], i) => <LiveTile key={a + tg} a={a} t={tg} x={SX + (i % 2) * 166} y={144 + Math.floor(i / 2) * 66} w={158} h={58} label={label} sub={sub} />)}
    {out}
  </g>;
}

/** Turn a set of board configs { id: config } into the board components a mimic file exports. */
export function twinBoards(BOARDS) {
  return Object.fromEntries(Object.entries(BOARDS).map(([id, cfg]) => {
    const B = { ...cfg, id };
    const Board = ({ c }) => <Mimic c={c} w={W} h={780} note={B.note}><TwinView c={c} B={B} /></Mimic>;
    Board.displayName = 'Twin_' + id.replace(/-/g, '_');
    return [id, Board];
  }));
}
