/* Smart Float Glass (Nirmal Float Glass, Bhachau; company invented, demo data): furnace crown and regenerator map, tin bath atmosphere map,
   plant and unit flows, process cameras, the online defect scanner and boards. */
import React from 'react';
import { Mimic, Title, useMimic, Flame } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Panel, LiveTile, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards, wide } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

const stOf = (v, warn, bad) => (v >= bad ? 'bad' : v >= warn ? 'warn' : 'good');
const sCol = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');
const sTxt = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');

/* ---------------- furnace: 7 port pairs, 14 crown thermocouples, two regenerators ---------------- */
const PORTS = [1, 2, 3, 4, 5, 6, 7];
const CROWN_L = [1548, 1566, 1580, 1588, 1584, 1572, 1556], CROWN_R = [1551, 1569, 1583, 1592, 1586, 1574, 1558];
/** Crown temperature at a port (°C): TC-4R follows the live hottest thermocouple, its neighbour 5R warms with it. */
function crownT(side, p, live) {
  if (side === 'R' && p === 4) return live;
  if (side === 'R' && p === 5) return CROWN_R[4] + Math.max(0, (live - 1592) * 0.35);
  return (side === 'L' ? CROWN_L : CROWN_R)[p - 1] + 3 * (R(`cr${side}${p}`) - 0.5);
}
/** Checker pressure loss of one port chamber (Pa): right ports 5–7 block as REG-R rises. */
function chamberDp(side, p, dp) { if (side === 'R' && p >= 5) return dp + (p - 5) * 18; return 410 + 25 * R(`dp${side}${p}`); }

function Furnace({ c }) {
  const m = useMimic(); const live = m.read('FUR-01', 'crown_max').v ?? 1620; const dpR = m.read('REG-R', 'dp').v ?? 600;
  const firingLeft = Math.floor((c.db.now || Date.now()) / (20 * 60e3)) % 2 === 0;
  const X0 = 150, X1 = 790, PW = (X1 - X0) / 7; const px = p => X0 + (p - 0.5) * PW;
  const list = PORTS.flatMap(p => ['L', 'R'].map(s => ({ s, p, t: crownT(s, p, live) }))).sort((a, b) => b.t - a.t);
  const sel = m.sel;
  return <g>
    <Title x={16} y={28}>Float furnace FUR-01 · crown temperature at 14 thermocouples, port firing and both regenerators</Title>
    <rect x={12} y={40} width={916} height={444} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={62} style={T(10.5, 700, MUT, { letterSpacing: '.07em' })}>PLAN VIEW · CROSS-FIRED, 7 PORT PAIRS · REVERSAL EVERY 20 MIN</text>
    <text x={914} y={62} textAnchor="end" style={{ ...T(10, 700, 'var(--brand)'), ...NUM }}>firing now: {firingLeft ? 'left ports' : 'right ports'}</text>
    {/* regenerators */}
    {[['L', 'REG-L', 78], ['R', 'REG-R', 398]].map(([s, a, y]) => <g key={s} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <text x={26} y={y + 30} style={T(11, 700, m.assetState(a) === 'good' ? 'var(--m-text)' : sTxt(m.assetState(a)))}>{s === 'L' ? 'Regenerator L' : 'Regenerator R'}</text>
      <text x={26} y={y + 46} style={{ ...T(9.5, 400, MUT), ...NUM }}>{nf(m.read(a, 'dp').v, 0)} Pa · {nf(m.read(a, 'air').v, 0)} °C air</text>
      {PORTS.map(p => { const d = chamberDp(s, p, dpR); const st = stOf(d, 480, 560);
        return <g key={p}><rect x={X0 + (p - 1) * PW + 6} y={y} width={PW - 12} height={56} rx="3" style={{ fill: st === 'good' ? 'var(--bg)' : st === 'bad' ? 'var(--bad-soft)' : 'rgba(232,163,23,.16)', stroke: sCol(st), strokeWidth: st === 'good' ? 1 : 1.6 }} />
          {Array.from({ length: 5 }, (_, k) => <line key={k} x1={X0 + (p - 1) * PW + 12} x2={X0 + p * PW - 12} y1={y + 10 + k * 9} y2={y + 10 + k * 9} style={{ stroke: 'var(--m-eq-3)', strokeDasharray: '3 2' }} />)}
          <text x={px(p)} y={y + 52} textAnchor="middle" style={{ ...T(9, 700, sTxt(st)), ...NUM }}>{nf(d, 0)} Pa</text></g>; })}
      {sel === a && <rect x={X0 - 2} y={y - 4} width={X1 - X0 + 4} height={64} rx="4" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />}
    </g>)}
    {/* port necks and flames */}
    {PORTS.map(p => <g key={p}>
      <rect x={px(p) - 16} y={134} width={32} height={42} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} />
      <rect x={px(p) - 16} y={344} width={32} height={54} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} />
      <text x={px(p)} y={160} textAnchor="middle" style={T(9, 700, MUT)}>{p}L</text><text x={px(p)} y={378} textAnchor="middle" style={T(9, 700, MUT)}>{p}R</text>
    </g>)}
    {/* melter, doghouse and waist */}
    <g onClick={() => m.select('FUR-01')} style={{ cursor: 'pointer' }}>
      <rect x={X0} y={176} width={X1 - X0} height={168} rx="4" style={{ fill: 'var(--bg)', stroke: sel === 'FUR-01' ? 'var(--brand)' : 'var(--m-edge)', strokeWidth: sel === 'FUR-01' ? 2 : 1.2 }} />
      <rect x={92} y={226} width={58} height={68} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} /><text x={121} y={264} textAnchor="middle" style={T(9, 700, MUT)}>batch</text>
      <path d={`M${X1} 214 L${X1 + 50} 238 L${X1 + 50} 282 L${X1} 306 Z`} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} />
      <rect x={X1 + 50} y={236} width={70} height={48} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} /><text x={X1 + 85} y={264} textAnchor="middle" style={T(9, 700, MUT)}>refiner</text>
      {PORTS.map(p => <g key={p}><Flame x={px(p)} y={firingLeft ? 182 : 338} s={firingLeft ? -11 : 11} /></g>)}
      <text x={(X0 + X1) / 2} y={266} textAnchor="middle" style={T(11, 700, MUT)}>melter · glass 1,390 °C bottom hot spot · 700 t/day pull</text>
      {PORTS.map(p => ['L', 'R'].map(s => { const t = crownT(s, p, live); const st = stOf(t, 1600, 1610); const y = s === 'L' ? 194 : 316;
        return <g key={s + p}><circle cx={px(p)} cy={y} r={st === 'good' ? 5 : 7} style={{ fill: sCol(st) === 'var(--m-eq-3)' ? 'var(--brand)' : sCol(st), opacity: st === 'good' ? 0.6 : 1 }} />
          <text x={px(p) + 10} y={y + 4} style={{ ...T(10, st === 'good' ? 400 : 700, sTxt(st)), ...NUM }}>{nf(t, 0)}</text></g>; }))}
    </g>
    <text x={914} y={474} textAnchor="end" style={T(9.5, 400, MUT)}>crown thermocouple °C · alarm 1,610 · click a regenerator or the melter for its values</text>

    <LiveTile a="FUR-01" t="crown_max" x={940} y={40} w={160} h={62} label="Crown, hottest TC" sub="TC-4R · alarm 1,610" />
    <LiveTile a="FUR-01" t="gas" x={1108} y={40} w={160} h={62} label="Furnace gas" sub="normal 4,750 Nm³/h" />
    <LiveTile a="REG-R" t="dp" x={940} y={110} w={160} h={62} label="Regenerator R ΔP" sub="clean at 520 Pa" />
    <LiveTile a="REG-R" t="air" x={1108} y={110} w={160} h={62} label="Air preheat, right" sub="normal 1,230 °C" />
    <Panel x={940} y={182} w={328} h={302} title="Crown · hottest points" sub="this reversal" />
    <text x={952} y={222} style={T(9.5, 700, MUT)}>TC</text><text x={1010} y={222} style={T(9.5, 700, MUT)}>°C</text><text x={1066} y={222} style={T(9.5, 700, MUT)}>STATE</text>
    {list.slice(0, 8).map((x, i) => { const st = stOf(x.t, 1600, 1610); const y = 244 + i * 25;
      return <g key={x.s + x.p} onClick={() => m.select('FUR-01')} style={{ cursor: 'pointer' }}><text x={952} y={y} style={{ ...T(11, 700, sTxt(st)), ...NUM }}>TC-{x.p}{x.s}</text>
        <text x={1010} y={y} style={{ ...T(11, 700), ...NUM }}>{nf(x.t, 0)}</text><text x={1066} y={y} style={T(10.5, 400, sTxt(st))}>{st === 'bad' ? 'above alarm · joint erosion' : st === 'warn' ? 'watch' : 'in band'}</text></g>; })}
    <text x={952} y={460} style={T(9.5, 400, MUT)}>outer crown IR at port 4R: 310 °C over 1.4 m²</text>
    <text x={952} y={476} style={T(9.5, 400, MUT)}>campaign year 11 of 15 · silica softens near 1,650 °C</text>

    <Panel x={12} y={496} w={1256} h={98} title="Crown temperature along the furnace" sub="°C · ports 1–7 · left and right" />
    {[1560, 1610].map(v => { const y = 584 - (v - 1540) * 0.6; return <g key={v}><line x1={160} x2={1240} y1={y} y2={y} style={{ stroke: v === 1610 ? BAD : 'var(--m-eq-3)', strokeDasharray: '4 3' }} /><text x={154} y={y + 3} textAnchor="end" style={{ ...T(9, 400, v === 1610 ? BAD : MUT), ...NUM }}>{v}</text></g>; })}
    {['L', 'R'].map(s => <polyline key={s} points={PORTS.map(p => `${200 + (p - 1) * 170},${584 - (crownT(s, p, live) - 1540) * 0.6}`).join(' ')} style={{ fill: 'none', stroke: s === 'R' ? 'var(--brand)' : 'var(--m-muted)', strokeWidth: 2, strokeDasharray: s === 'L' ? '4 3' : undefined }} />)}
    {PORTS.map(p => <text key={p} x={200 + (p - 1) * 170} y={590} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>port {p}</text>)}
    <text x={30} y={548} style={T(9.5, 400, MUT)}>— right</text><text x={30} y={564} style={T(9.5, 400, MUT)}>- - left</text>
    <EventCard c={c} a="FUR-01" x={12} y={606} w={1256} h={140} n={150} />
  </g>;
}
function FurnaceCrown({ c }) { return <Mimic c={c} w={1280} h={760} note="crown thermocouples and checker pressure loss from the DCS each reversal; Nirmal Float Glass is an invented company and all values are demo data"><Furnace c={c} /></Mimic>; }

/* ---------------- tin bath: 14 bays, O₂ by bay and side, top rollers, ribbon temperature ---------------- */
const BAYS = Array.from({ length: 14 }, (_, i) => i + 1);
/** O₂ (ppm) at a bay analyser: bay 6 north follows the live bath O₂, falling off with distance; south side lower. */
function bayO2(b, side, live) {
  const extra = Math.max(0, (live ?? 18) - 3);
  const d = Math.abs(b - 6); const base = 2.2 + 1.2 * R(`o2${b}${side}`);
  return base + extra * Math.exp(-d * d / 3.2) * (side === 'N' ? 1 : 0.35);
}
const ribbonT = b => 1100 - (b - 1) * 38.5;

function Bath({ c }) {
  const m = useMimic(); const live = m.read('TB-01', 'o2').v ?? 18; const X0 = 60, BW = 60; const bx = b => X0 + (b - 1) * BW;
  const vals = BAYS.flatMap(b => ['N', 'S'].map(s => ({ b, s, v: bayO2(b, s, live) }))).sort((a, b) => b.v - a.v);
  return <g>
    <Title x={16} y={28}>Tin bath TB-01 · O₂ at 28 bay analysers, top rollers and ribbon temperature along the bath</Title>
    <rect x={12} y={40} width={916} height={444} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={62} style={T(10.5, 700, MUT, { letterSpacing: '.07em' })}>PLAN VIEW · 56 M · 14 BAYS · N₂ + H₂ ATMOSPHERE</text>
    <g onClick={() => m.select('TB-01')} style={{ cursor: 'pointer' }}>
      <rect x={X0} y={120} width={14 * BW} height={190} rx="6" style={{ fill: 'var(--bg)', stroke: m.sel === 'TB-01' ? 'var(--brand)' : 'var(--m-edge)', strokeWidth: m.sel === 'TB-01' ? 2 : 1.2 }} />
      {BAYS.map(b => <line key={b} x1={bx(b)} x2={bx(b)} y1={120} y2={310} style={{ stroke: 'var(--m-eq-3)', strokeDasharray: '3 3' }} />)}
      <path d={`M${X0} 150 L${bx(4)} 162 L${bx(8)} 170 L${X0 + 14 * BW} 172 L${X0 + 14 * BW} 258 L${bx(8)} 260 L${bx(4)} 268 L${X0} 280 Z`} style={{ fill: 'var(--brand)', opacity: 0.16, stroke: 'var(--brand)', strokeOpacity: 0.5 }} />
      <text x={bx(9)} y={220} textAnchor="middle" style={T(11, 700, MUT)}>glass ribbon · 4 mm · 13.5 m/min →</text>
      {[3, 4, 5, 6, 7, 8, 9, 10, 11].map((b, k) => <g key={b}><rect x={bx(b) + 18} y={110} width={14} height={34} rx="2" style={{ fill: 'var(--m-eq-3)' }} /><rect x={bx(b) + 18} y={286} width={14} height={34} rx="2" style={{ fill: 'var(--m-eq-3)' }} />
        {k === 3 && <text x={bx(b) + 25} y={104} textAnchor="middle" style={T(8.5, 700, BAD)}>roller changed</text>}</g>)}
      <text x={X0 - 6} y={100} style={T(9, 700, MUT)}>NORTH</text><text x={X0 - 6} y={340} style={T(9, 700, MUT)}>SOUTH</text>
      <text x={X0 + 4} y={136} style={T(9, 400, MUT)}>from canal</text><text x={X0 + 14 * BW - 4} y={136} textAnchor="end" style={T(9, 400, MUT)}>to lehr</text>
    </g>
    {BAYS.map(b => <text key={b} x={bx(b) + BW / 2} y={354} textAnchor="middle" style={{ ...T(9, b === 6 ? 700 : 400, b === 6 ? BAD : MUT), ...NUM }}>{b}</text>)}
    {['N', 'S'].map((s, k) => <g key={s}><text x={26} y={384 + k * 44} style={T(9.5, 700, MUT)}>O₂ {s}</text>
      {BAYS.map(b => { const v = bayO2(b, s, live); const st = stOf(v, 6, 10); const h = Math.min(36, v * 2);
        return <g key={b}><rect x={bx(b) + 10} y={404 + k * 44 - h} width={BW - 20} height={h} style={{ fill: st === 'good' ? 'var(--brand)' : sCol(st), opacity: st === 'good' ? 0.5 : 1 }} />
          <text x={bx(b) + BW / 2} y={404 + k * 44 + 11} textAnchor="middle" style={{ ...T(8.5, st === 'good' ? 400 : 700, sTxt(st)), ...NUM }}>{nf(v, 0)}</text></g>; })}</g>)}
    <text x={914} y={474} textAnchor="end" style={T(9.5, 400, MUT)}>ppm O₂ by bay and side · alarm 10 ppm · click the bath for its values</text>

    <LiveTile a="TB-01" t="o2" x={940} y={40} w={160} h={62} label="Bath O₂" sub="normal 3 · limit 10 ppm" />
    <LiveTile a="TB-01" t="dew" x={1108} y={40} w={160} h={62} label="Dew point" sub="limit −30 °C" />
    <LiveTile a="TB-01" t="h2" x={940} y={110} w={160} h={62} label="H₂ in atmosphere" sub="band 5.5–9 %" />
    <LiveTile a="SCN-01" t="tin" x={1108} y={110} w={160} h={62} label="Tin specks" sub="normal 0.3 per 10 m²" />
    <Panel x={940} y={182} w={328} h={302} title="Bath O₂ · highest analysers" sub="ppm · now" />
    {vals.slice(0, 8).map((x, i) => { const st = stOf(x.v, 6, 10); const y = 222 + i * 25;
      return <g key={x.b + x.s}><text x={952} y={y} style={{ ...T(11, 700, sTxt(st)), ...NUM }}>Bay {x.b} {x.s === 'N' ? 'north' : 'south'}</text><text x={1100} y={y} style={{ ...T(11, 700), ...NUM }}>{nf(x.v, 1)} ppm</text>
        <text x={1256} y={y} textAnchor="end" style={T(10, 400, sTxt(st))}>{st === 'bad' ? 'air ingress' : st === 'warn' ? 'watch' : 'in band'}</text></g>; })}
    <text x={952} y={444} style={T(9.5, 400, MUT)}>top roller changed at bay 6 north 20 h ago</text>
    <text x={952} y={460} style={T(9.5, 400, MUT)}>N₂ plant purity 2 ppm O₂ · roof pressure 12 Pa</text>

    <Panel x={12} y={496} w={1256} h={98} title="Ribbon temperature along the bath" sub="°C · bays 1–14 · from 1,100 °C at the lip to about 605 °C at the exit" />
    {[700, 900, 1100].map(v => { const y = 584 - (v - 580) * 0.1; return <g key={v}><line x1={160} x2={1240} y1={y} y2={y} style={{ stroke: 'var(--m-eq-3)', strokeDasharray: '4 3' }} /><text x={154} y={y + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v}</text></g>; })}
    <polyline points={BAYS.map(b => `${200 + (b - 1) * 80},${584 - (ribbonT(b) - 580) * 0.1}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
    {BAYS.filter(b => b % 2 === 0).map(b => <text key={b} x={200 + (b - 1) * 80} y={590} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>bay {b}</text>)}
    <EventCard c={c} a="TB-01" x={12} y={606} w={1256} h={140} n={150} />
  </g>;
}
function TinBathMap({ c }) { return <Mimic c={c} w={1280} h={760} note="O₂ analysers at each bay on both sides of the bath; tin defects come from the online scanner after the lehr"><Bath c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Float line · batch to cut sheet (Nirmal Float Glass is an invented company; all values are demo data)', note: 'DCS and PLC values over OPC UA; batch and glass tests from the LIMS',
  zones: [
    { label: 'BATCH HOUSE AND FURNACE', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'MIX-01', kind: 'reactor', label: 'Batch mixer', vals: [['moist', 'Batch moisture'], ['water', 'Water / batch']] }, { a: 'CUL-01', kind: 'silo', label: 'Cullet', vals: [['ratio', 'Cullet in batch'], ['ret', 'Return']] },
      { a: 'FUR-01', kind: 'furnace', label: 'Furnace 700 t/d', vals: [['crown_max', 'Crown, hottest'], ['gas', 'Gas'], ['bottom', 'Bottom']] }, { a: 'REG-R', kind: 'column', label: 'Regenerator R', vals: [['dp', 'ΔP'], ['air', 'Air preheat']] }, { a: 'WE-01', kind: 'vessel', label: 'Refiner and canal', vals: [['canal', 'Canal temp'], ['flow', 'Glass flow']] }] },
    { label: 'TIN BATH, LEHR AND COLD END', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'TB-01', kind: 'pot', label: 'Tin bath', vals: [['o2', 'O₂'], ['dew', 'Dew point'], ['exit', 'Exit temp']] }, { a: 'LEH-01', kind: 'dryer', label: 'Annealing lehr', vals: [['dt', 'Zone B ΔT'], ['stress', 'Edge stress']] },
      { a: 'SCN-01', kind: 'machine', label: 'Defect scanner', vals: [['seeds', 'Bubbles'], ['tin', 'Tin specks'], ['first', 'First quality']] }, { a: 'CUT-01', kind: 'conveyor', label: 'Cutting and stacking', vals: [['brk', 'Breakage'], ['rate', 'Sheets / h']] }] }],
  side: { title: 'Line today', tiles: [['FUR-01', 'crown_max', 'Crown, TC-4R', 'alarm 1,610 °C'], ['TB-01', 'o2', 'Bath O₂', 'limit 10 ppm'], ['SCN-01', 'seeds', 'Bubbles / 10 m²', 'limit 2'], ['CUT-01', 'brk', 'Breakage', 'normal 0.6 %']], event: 'FUR-01', eventH: 250,
    notes: ['Glass takes about 36 hours from the batch charger to the cutter: a batch change shows on the scanner a day and a half later.'] } });

const BatchHouse = makeFlow({ title: 'Batch house · raw material silos, weighing, mixing and cullet return', note: 'batch PLC values; moisture and chemistry from the lab on each lot and each shift',
  zones: [
    { label: 'RAW MATERIAL SILOS', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'SND-01', kind: 'silo', label: 'Silica sand', vals: [['level', 'Level'], ['moist', 'Moisture'], ['fe', 'Fe₂O₃']] }, { a: 'SDA-01', kind: 'silo', label: 'Soda ash', vals: [['level', 'Level'], ['moist', 'Moisture']] },
      { a: 'DOL-01', kind: 'silo', label: 'Dolomite', vals: [['level', 'Level'], ['moist', 'Moisture']] }, { a: 'LST-01', kind: 'silo', label: 'Limestone', vals: [['level', 'Level'], ['moist', 'Moisture']] }] },
    { label: 'WEIGHING, MIXING, CULLET AND CHARGING', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'BWS-01', kind: 'conveyor', label: 'Weighing line', vals: [['err', 'Weigh error'], ['cycle', 'Cycle time']] }, { a: 'MIX-01', kind: 'reactor', label: 'Mixer 4 t', vals: [['moist', 'Batch moisture'], ['water', 'Water / batch'], ['temp', 'Batch temp']] },
      { a: 'CCR-02', kind: 'mill', label: 'Cullet crusher 2', vals: [['rate', 'Rate'], ['vib', 'Gearbox vib']] }, { a: 'CUL-01', kind: 'silo', label: 'Cullet storage', vals: [['ratio', 'In batch'], ['stock', 'Stock'], ['ret', 'Return']] }, { a: 'BCH-01', kind: 'conveyor', label: 'Batch charger', vals: [['rate', 'Charging'], ['level', 'Glass level']] }] }],
  side: { title: 'Batch', tiles: [['MIX-01', 'moist', 'Batch moisture', 'band 3.5–4.0 %'], ['SND-01', 'moist', 'Sand moisture', 'normal 4.5 %'], ['CUL-01', 'ratio', 'Cullet in batch', 'target 22 %'], ['CCR-02', 'rate', 'Crusher 2', 't/h']], event: 'MIX-01', eventH: 250,
    notes: ['Water per batch must follow the sand moisture: dry batch dusts into the ports and refines worse.'] } });

const FurnaceRegen = makeFlow({ title: 'Furnace and regenerators · combustion air, gas, electric boost, refiner and stack', note: 'DCS values each reversal; NOx, SO₂ and dust from the stack CEMS',
  zones: [
    { label: 'REGENERATORS AND MELTER', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'REG-L', kind: 'column', label: 'Regenerator L', vals: [['top', 'Checker top'], ['air', 'Air preheat'], ['dp', 'ΔP']] }, { a: 'FUR-01', kind: 'furnace', label: 'Melter', vals: [['crown', 'Crown avg'], ['crown_max', 'Crown, hottest'], ['o2', 'O₂ at ports']] },
      { a: 'REG-R', kind: 'column', label: 'Regenerator R', vals: [['top', 'Checker top'], ['air', 'Air preheat'], ['dp', 'ΔP']] }, { a: 'EBS-01', kind: 'transformer', label: 'Electric boost', vals: [['kw', 'Boost power'], ['electrode', 'Electrode holder']] }] },
    { label: 'REFINER, GAS AND STACK', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'WE-01', kind: 'vessel', label: 'Refiner and canal', vals: [['canal', 'Canal temp'], ['tweel', 'Tweel'], ['flow', 'Glass flow']] }, { a: 'NG-01', kind: 'pump', label: 'Gas metering', vals: [['flow', 'Site gas'], ['press', 'Pressure']] },
      { a: 'STK-01', kind: 'fan', label: 'Stack', vals: [['nox', 'NOx'], ['so2', 'SO₂'], ['dust', 'Dust']] }] }],
  side: { title: 'Furnace FUR-01', tiles: [['FUR-01', 'gas', 'Gas flow', 'normal 4,750 Nm³/h'], ['REG-R', 'dp', 'Regenerator R ΔP', 'clean at 520 Pa'], ['REG-R', 'air', 'Air preheat R', 'normal 1,230 °C'], ['STK-01', 'nox', 'Stack NOx', 'consent 1,500']], event: 'REG-R', eventH: 250,
    notes: ['A blocked checker heats the combustion air less, so the furnace burns more gas for the same crown.'] } });

const BathColdEnd = makeFlow({ title: 'Tin bath, lehr and cold end · atmosphere, annealing, thickness, scanner, cutting and cullet', note: 'bath and lehr values from the DCS; scanner and thickness gauge from the vision system',
  zones: [
    { label: 'TIN BATH AND LEHR', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'ATM-01', kind: 'column', label: 'N₂ and H₂ plant', vals: [['n2', 'N₂ flow'], ['h2', 'H₂ flow'], ['purity', 'N₂ purity']] }, { a: 'TB-01', kind: 'pot', label: 'Tin bath', vals: [['o2', 'O₂'], ['h2', 'H₂'], ['dew', 'Dew point']] },
      { a: 'LEH-01', kind: 'dryer', label: 'Annealing lehr', vals: [['dt', 'Zone B ΔT'], ['exit', 'Exit temp'], ['stress', 'Edge stress']] }] },
    { label: 'INSPECTION, CUTTING AND CULLET', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'TG-01', kind: 'machine', label: 'Thickness gauge', vals: [['mm', 'Thickness'], ['spread', 'Spread']] }, { a: 'SCN-01', kind: 'machine', label: 'Defect scanner', vals: [['seeds', 'Bubbles'], ['tin', 'Tin specks'], ['zebra', 'Zebra']] },
      { a: 'CUT-01', kind: 'conveyor', label: 'Cut, snap, stack', vals: [['brk', 'Breakage'], ['rate', 'Sheets / h'], ['stops', 'Stops']] }, { a: 'CCR-02', kind: 'mill', label: 'Cullet crusher 2', vals: [['rate', 'Rate'], ['vib', 'Gearbox vib']] }] }],
  side: { title: 'Bath and cold end', tiles: [['TB-01', 'o2', 'Bath O₂', 'limit 10 ppm'], ['LEH-01', 'dt', 'Lehr zone B ΔT', 'limit 8 °C'], ['CUT-01', 'brk', 'Breakage', 'normal 0.6 %'], ['SCN-01', 'first', 'First quality', 'target 96 %']], event: 'LEH-01', eventH: 250,
    notes: ['Breakage on one side of the ribbon points to that side of the lehr, not to the cutting wheel.'] } });

/* ---------------- cameras ---------------- */
const GlassCams = makeWall({ title: 'Process cameras · crown IR, regenerator IR, port flame, tin bath, lehr exit and batch charger',
  cams: [
    { id: 'IR-CRN-01', a: 'FUR-01', t: 'crown_max', scene: 'thermalShell', o: { at: 0.52 }, title: 'Outer crown IR scan', loc: 'Crown walkway · scan every 30 min', good: 'Crown even', bad: 'Hot area', det: ['Hot area port 4R · 310 °C outside', 'Crown even'], status: r => `Hottest crown TC ${nf(r.v, 0)} °C (alarm 1,610) · 1.4 m² hot outside` },
    { id: 'IR-REG-R', a: 'REG-R', t: 'dp', scene: 'thermalGrid', o: { rows: 3, cols: 7, hot: [[0, 4], [0, 5], [0, 6]], warm: [[1, 5]] }, title: 'Regenerator R wall IR', loc: 'Right regenerator · ports 1–7', good: 'Even', bad: 'Uneven heat', det: ['Upper checkers ports 5–7 blocked', 'Even'], status: r => `Checker ΔP ${nf(r.v, 0)} Pa (clean at 520) · ports 5–7 cooler at the bottom` },
    { id: 'CAM-PRT-4', a: 'FUR-01', t: 'o2', scene: 'flame', o: { colour: '#ffb35a' }, title: 'Port 4 flame · peep hole', loc: 'Port 4, right side', good: 'Flame normal', bad: 'Flame long', det: ['Flame long', 'Flame shape normal'], status: r => `O₂ at the ports ${nf(r.v, 1)} % · flame touches the crown at 4R` },
    { id: 'CAM-TB-06', a: 'TB-01', t: 'o2', scene: 'web', o: { colour: '#c9ced4', defect: 'spot', width: 3600 }, title: 'Tin bath · bay 6 view port', loc: 'Bay 6 north view port', good: 'Ribbon clean', bad: 'Tin drip', det: ['Tin oxide drip on ribbon', 'Ribbon clean'], status: r => `Bath O₂ ${nf(r.v, 0)} ppm (limit 10) · roof drip at bay 6` },
    { id: 'CAM-LEH-X', a: 'CUT-01', t: 'brk', scene: 'web', o: { colour: '#d5dde0', defect: 'crease', width: 3600 }, title: 'Snapper · run-off cuts', loc: 'Cross cutter and snapper', good: 'Clean cut', bad: 'Run-off cut', det: ['Run-off cut, north edge', 'Clean cut'], status: r => `Breakage ${nf(r.v, 1)} % (normal 0.6) · north side` },
    { id: 'CAM-BCH-01', a: 'MIX-01', t: 'moist', scene: 'belt', o: { colour: '#e2d8c4' }, title: 'Batch charger · dust and blanket', loc: 'Doghouse, left charger', good: 'Batch damp', bad: 'Batch dusting', det: ['Batch dusting at the doghouse', 'Batch damp'], status: r => `Batch moisture ${nf(r.v, 1)} % (band 3.5–4.0) · dust over the blanket` },
  ] });
const DefectScanner = makeInspect({ title: 'Online defect scanner · bubbles, stones, knots and tin defects on the full ribbon width',
  cam: { id: 'SCN-01', a: 'SCN-01', t: 'seeds', scene: 'web', o: { colour: '#d5dde0', defect: 'spot', width: 3600 }, title: 'Defect scanner · 12 line cameras', loc: 'After the lehr · 3.6 m ribbon, 13.5 m/min', good: 'Glass clean', bad: 'Bubbles', det: ['Bubble 0.3 mm · class B', 'No defect'] },
  tiles: [['SCN-01', 'seeds', 'Bubbles per 10 m²', 'limit 2'], ['SCN-01', 'first', 'First quality', 'target 96 %'], ['SCN-01', 'tin', 'Tin specks per 10 m²', 'normal 0.3'], ['TG-01', 'mm', 'Thickness', '3.92–4.08 mm']],
  defects: [['Bubbles (seeds)', 560, 240], ['Tin specks', 190, 80], ['Stones and knots', 140], ['Distortion', 60], ['Scratches', 70], ['Edge damage', 210]],
  decision: ['Pass · first quality', 'Downgrade · bubbles above class A limit'],
  stats: [['Glass today', ['612', 't', '61,000 m²']], ['First quality', ['91.6', '%', 'normal 94.2 %', 'warn']], ['Bubbles', ['3.4', '/10 m²', 'normal 0.8', 'bad']], ['Model', ['99.1', '%', 'agreement with QA']], ['Detect size', ['0.1', 'mm', 'smallest bubble']]],
  how: ['Twelve line cameras with bright and dark field light see the full width of the ribbon.', 'Each defect gets a type, a size and a position across and along the ribbon.', 'The cutter optimiser places cuts so defects fall into lower grades or trim.', 'Defect type and position point the agent to the furnace, the bath or the cold end.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'furnace-energy': now => ({
    tiles: [{ label: 'Energy per tonne', value: '6.52', unit: 'GJ/t', sub: 'today · month 6.2 · target 5.9', st: 'warn' }, { label: 'Gas flow', value: '4,905', unit: 'Nm³/h', sub: 'normal 4,750', st: 'warn' }, { label: 'Regenerator R ΔP', value: '610', unit: 'Pa', sub: 'clean at 520 · left 430', st: 'warn' }, { label: 'Pull rate', value: '690', unit: 't/day', sub: 'plan 700' }, { label: 'Extra gas cost', value: '₹2.8', unit: 'lakh / day', sub: 'regenerator and cullet' }],
    main: { title: 'Checker pressure loss and furnace gas', sub: '10 days', legend: [['Regenerator R ΔP, Pa', 'main', 1], ['Regenerator L ΔP, Pa', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { r: { base: 420, ramp: [0.3, 190], noise: 6, dec: 0 }, l: { base: 428, noise: 6, dec: 0 } }, 'rg'), unit: 'Pa', dec: 0, refs: [{ y: 520, label: 'Clean at 520', color: 'bad' }], series: [{ key: 'r', name: 'Regenerator R' }, { key: 'l', name: 'Regenerator L', color: 'base' }] },
    finding: { agent: 'Furnace Energy Agent', lines: ['The right regenerator blocks at ports 5–7: air preheat is 65 °C lower and the furnace burns 3.2 % more gas. Dry batch carried into the ports is the cause.', 'Bring batch moisture back to 3.5 % and plan a hot checker cleaning in the next 2 weeks.'], facts: [['Extra gas, regenerator', '+3.2 % · ₹1.8 lakh a day', 'warn'], ['Extra gas, low cullet', '+1.8 % · ₹1 lakh a day', 'warn'], ['Gas price', '₹48 per Nm³']], actions: ['Batch moisture to 3.5 %', 'Plan checker cleaning', 'Cullet back to 22 %'] },
    rows: [[
      { title: 'Why energy per tonne rose today', sub: 'GJ/t against 6.2', kind: 'rows', data: cats(['Regenerator R blocking', 'Low cullet ratio', 'Pull 10 t below plan', 'Crown firing shift at port 4'], [0.2, 0.11, 0.02, -0.01]), unit: 'GJ/t', dec: 2 },
      { title: 'Air preheat by side', sub: '°C · 24 h', legend: [['Right', 'main', 1], ['Left', 'base', 1]], kind: 'trend', data: hours(now, 24, { r: { base: 1168, noise: 3, dec: 0 }, l: { base: 1232, noise: 3, dec: 0 } }, 'ap'), unit: '°C', dec: 0, yDomain: [1140, 1260], series: [{ key: 'r', name: 'Right' }, { key: 'l', name: 'Left', color: 'base' }] },
      { title: 'GJ per tonne by month', sub: 'furnace gas and boost', kind: 'chart', data: months(now, { v: { base: 6.6, drift: -0.42, noise: 0.03, dec: 2 } }, 'sec'), unit: 'GJ/t', dec: 2, yDomain: [5.6, 6.8], refs: [{ y: 5.9, label: 'Target 5.9', color: 'bad' }] }]],
  }),
  'crown-refractory': now => ({
    tiles: [{ label: 'Crown, hottest TC', value: '1,624', unit: '°C', sub: 'TC-4R · alarm 1,610', st: 'bad' }, { label: 'Outer crown at 4R', value: '310', unit: '°C', sub: 'over 1.4 m² · around 190' , st: 'bad' }, { label: 'Days to repair limit', value: '9', unit: 'days', sub: 'at the present rate', st: 'warn' }, { label: 'Campaign', value: '11', unit: 'of 15 years', sub: 'furnace age' }, { label: 'Port 4 gas share', value: '17', unit: '%', sub: 'highest of 7 ports' }],
    main: { title: 'Crown thermocouples at ports 3–5, right side', sub: '°C · 7 days', legend: [['TC-4R', 'bad', 1], ['TC-3R', 'base', 1], ['TC-5R', 'soft', 1]], kind: 'trend', data: hours(now, 168, { a: { base: 1592, ramp: [0.43, 32], noise: 1.5, dec: 0 }, b: { base: 1583, noise: 1.5, dec: 0 }, c: { base: 1586, ramp: [0.43, 11], noise: 1.5, dec: 0 } }, 'cr'), unit: '°C', dec: 0, yDomain: [1560, 1640], refs: [{ y: 1610, label: 'Alarm 1,610', color: 'bad' }], series: [{ key: 'a', name: 'TC-4R', color: 'bad' }, { key: 'b', name: 'TC-3R', color: 'base' }, { key: 'c', name: 'TC-5R', color: 'soft' }] },
    finding: { agent: 'Furnace Integrity Agent', lines: ['The crown joints between ports 4 and 5 on the right side are eroded. TC-4R rose 32 °C in 4 days and the outer crown is 310 °C over 1.4 m².', 'Move 6 % of port 4 gas to ports 5 and 6, put cooling air on the outer crown and plan ceramic welding within 9 days.'], facts: [['TC-4R', '1,624 °C · alarm 1,610', 'bad'], ['Outer crown IR', '310 °C · 1.4 m²', 'bad'], ['Silica softening', 'near 1,650 °C']], actions: ['Shift port 4 gas', 'Crown cooling air', 'Ceramic welding in 9 days'] },
    rows: [[
      { title: 'Crown by port', sub: '°C · now · right side', kind: 'chart', data: cats(['1R', '2R', '3R', '4R', '5R', '6R', '7R'], [1551, 1569, 1583, 1624, 1597, 1574, 1558]).map(d => ({ ...d, st: d.v >= 1610 ? 'bad' : d.v >= 1600 ? 'warn' : undefined })), colorBy: true, unit: '°C', dec: 0, yDomain: [1500, 1640], refs: [{ y: 1610, label: 'Alarm', color: 'bad' }] },
      { title: 'Outer crown IR by zone', sub: '°C above the ports · last scan', kind: 'heat', rows: ['North', 'Centre', 'South'], cols: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'], values: grid(3, 7, { base: 180, noise: 6, hot: [[2, 3, 130], [2, 4, 50], [1, 3, 40]], seed: 'ocr' }), max: 320, unit: '°C', label: 60 },
      { title: 'Hot repairs by year', sub: 'count', kind: 'chart', data: cats(['Y7', 'Y8', 'Y9', 'Y10', 'Y11'], [1, 1, 2, 3, 2]), unit: 'repairs', dec: 0 }]],
  }),
  'glass-defects': now => ({
    tiles: [{ label: 'First quality', value: '91.6', unit: '%', sub: 'target 96 · normal 94.2', st: 'warn' }, { label: 'Bubbles', value: '3.4', unit: 'per 10 m²', sub: 'limit 2 · normal 0.8', st: 'bad' }, { label: 'Batch moisture', value: '2.1', unit: '%', sub: 'band 3.5–4.0 %', st: 'bad' }, { label: 'Stones and knots', value: '0.4', unit: 'per 100 m²', sub: 'limit 1' }, { label: 'Downgrade cost', value: '₹2.1', unit: 'lakh / day', sub: '16 t a day to lower grade' }],
    main: { title: 'Bubbles and batch moisture', sub: '14 days', legend: [['Bubbles per 10 m²', 'bad', 1], ['Batch moisture %', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { b: { base: 0.8, ramp: [0.42, 2.6], noise: 0.12, dec: 1 }, m: { base: 3.6, step: [0.36, -1.5], noise: 0.06, dec: 1 } }, 'bb'), unit: '', dec: 1, refs: [{ y: 2, label: 'Bubble limit 2', color: 'bad' }], series: [{ key: 'b', name: 'Bubbles', color: 'bad' }, { key: 'm', name: 'Batch moisture %', color: 'base' }] },
    finding: { agent: 'Glass Quality Agent', lines: ['Bubbles started to rise 36 hours after the dry sand lot came into the batch: the time glass takes through the furnace. The recipe adds 62 L of water per batch, the same as for wet sand.', 'Raise the water to 115 L per batch for 3.6 % moisture and trim it on each sand result. Check the bubble count after 36 hours.'], facts: [['Sand moisture', '1.8 % · normal 4.5', 'warn'], ['Bubble size', 'small seeds 0.1–0.3 mm'], ['Crown and bottom', 'in band']], actions: ['Water 62 → 115 L per batch', 'Trim on each sand result'] },
    rows: [wide(
      { title: 'Bubbles across the ribbon', sub: 'count per 10 m² by lane · last 12 hours', kind: 'heat', rows: ['North edge', 'Lane 2', 'Lane 3', 'Centre', 'Lane 5', 'Lane 6', 'South edge'], cols: Array.from({ length: 12 }, (_, i) => `H${i + 1}`), values: grid(7, 12, { base: 3, noise: 0.6, hot: [], seed: 'bl', dec: 1 }), max: 5, unit: '/10 m²', label: 80 },
      { title: 'Defects by type', sub: 'count · today', kind: 'rows', data: cats(['Bubbles', 'Edge damage', 'Tin specks', 'Run-off cuts', 'Stones and knots', 'Scratches'], [560, 210, 190, 180, 140, 70]), unit: 'defects' }),
      [{ title: 'First quality by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 91, drift: 3.2, noise: 0.25, dec: 1 } }, 'fq'), unit: '%', yDomain: [88, 97] },
        { title: 'Bubble size today', sub: 'share by class', kind: 'rows', data: cats(['0.1–0.3 mm (seeds)', '0.3–0.5 mm', '0.5–1 mm', 'above 1 mm'], [78, 15, 6, 1]), unit: '%' }]],
  }),
  'tin-quality': now => ({
    tiles: [{ label: 'Bath O₂', value: '18', unit: 'ppm', sub: 'limit 10 · normal 3', st: 'bad' }, { label: 'Dew point', value: '−29', unit: '°C', sub: 'limit −30', st: 'warn' }, { label: 'H₂', value: '7.2', unit: '%', sub: 'band 5.5–9 %' }, { label: 'Tin specks', value: '1.4', unit: 'per 10 m²', sub: 'normal 0.3', st: 'bad' }, { label: 'Tin used', value: '3.1', unit: 'kg / day', sub: 'normal 2.4' }],
    main: { title: 'Bath O₂ and tin specks', sub: '48 h', legend: [['O₂ ppm', 'bad', 1], ['Tin specks per 10 m² × 10', 'base', 1]], kind: 'trend', data: hours(now, 48, { o: { base: 3, ramp: [0.58, 15], noise: 0.4, dec: 1 }, t: { base: 3, ramp: [0.6, 11], noise: 0.5, dec: 1 } }, 'tb'), unit: 'ppm', dec: 1, refs: [{ y: 10, label: 'O₂ limit 10', color: 'bad' }], series: [{ key: 'o', name: 'O₂', color: 'bad' }, { key: 't', name: 'Tin specks × 10', color: 'base' }] },
    finding: { agent: 'Tin Bath Agent', lines: ['Air enters at the north side seal of bay 6, opened for the top roller change 20 hours ago. Tin oxide forms on the roof and drips on the ribbon.', 'Re-seal bay 6 now and run H₂ at 8 % for 12 hours. Watch O₂ until it is below 6 ppm.'], facts: [['Highest analyser', 'bay 6 north', 'bad'], ['Bays 1–4', 'below 6 ppm'], ['N₂ purity', '2 ppm O₂ · normal']], actions: ['Re-seal bay 6 north', 'H₂ to 8 % for 12 h'] },
    rows: [[
      { title: 'O₂ by bay, north side', sub: 'ppm · now', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'], [2.6, 3.1, 4.1, 7.4, 13.1, 18, 13.4, 7.9, 4.3, 3.2, 2.8, 2.6, 2.9, 2.4]).map(d => ({ ...d, st: d.v >= 10 ? 'bad' : d.v >= 6 ? 'warn' : undefined })), colorBy: true, unit: 'ppm', dec: 1, refs: [{ y: 10, label: 'Limit', color: 'bad' }] },
      { title: 'Tin defects by surface', sub: 'count · today', kind: 'rows', data: cats(['Top specks (roof drip)', 'Bottom tin pick-up', 'Bloom'], [152, 26, 12]), unit: 'defects' },
      { title: 'Tin defects by month', sub: 'per 10 m²', kind: 'chart', data: months(now, { v: { base: 0.6, drift: -0.3, noise: 0.03, dec: 2 } }, 'td'), unit: '', dec: 2 }]],
  }),
  'lehr-breakage': now => ({
    tiles: [{ label: 'Breakage at cutting', value: '2.4', unit: '%', sub: 'normal 0.6 · target 0.5', st: 'bad' }, { label: 'Zone B edge to centre', value: '12', unit: '°C', sub: 'limit 8', st: 'bad' }, { label: 'Edge stress, north', value: '168', unit: 'nm/cm', sub: 'band 80–150', st: 'warn' }, { label: 'Glass back to cullet', value: '11', unit: 't / day', sub: 'extra' }, { label: 'Loss today', value: '₹3.0', unit: 'lakh', sub: 'value less cullet credit' }],
    main: { title: 'Breakage and zone B difference', sub: '24 h', legend: [['Breakage %', 'bad', 1], ['Zone B ΔT ÷ 5', 'base', 1]], kind: 'trend', data: hours(now, 24, { b: { base: 0.6, ramp: [0.42, 1.8], noise: 0.08, dec: 1 }, d: { base: 0.8, ramp: [0.42, 1.6], noise: 0.05, dec: 1 } }, 'lb'), unit: '%', dec: 1, refs: [{ y: 1.5, label: 'Limit 1.5 %', color: 'bad' }], series: [{ key: 'b', name: 'Breakage', color: 'bad' }, { key: 'd', name: 'Zone B ΔT ÷ 5', color: 'base' }] },
    finding: { agent: 'Lehr & Cutting Agent', lines: ['The zone B north cooling damper is stuck at 60 % open against 35 % demand. The north edge cools too fast and keeps too much stress, so cuts run off at the snapper.', 'Free the damper and set it by hand to 35 % until the actuator is fixed. Check edge stress every hour.'], facts: [['Damper, zone B north', '60 % · demand 35 %', 'bad'], ['Breaks on north side', '81 %'], ['South edge stress', '112 nm/cm · normal']], actions: ['Free damper, set 35 %', 'Check actuator', 'Stress every hour'] },
    rows: [[
      { title: 'Breaks by type', sub: 'count · today', kind: 'rows', data: cats(['Run-off cut', 'Edge crack', 'Broken in snapper', 'Broken at stacker'], [96, 41, 28, 9]), unit: 'breaks' },
      { title: 'Breaks by side', sub: '% · today', kind: 'chart', data: cats(['North', 'Centre', 'South'], [81, 8, 11]).map(d => ({ ...d, st: d.v > 50 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 0 },
      { title: 'Lehr zone temperatures', sub: '°C · north and south edge', kind: 'chart', data: cats(['A0', 'A', 'B', 'C', 'D', 'E'], { n: [598, 545, 470, 380, 230, 95], s: [599, 547, 482, 382, 232, 96] }), unit: '°C', dec: 0, series: [{ key: 'n', name: 'North' }, { key: 's', name: 'South', color: 'base' }], legend: [['North', 'main'], ['South', 'base']] }]],
  }),
  'batch-cullet': now => ({
    tiles: [{ label: 'Cullet in batch', value: '15', unit: '%', sub: 'target 22 %', st: 'warn' }, { label: 'Cullet return', value: '0.6', unit: 't/h', sub: 'normal 4.2', st: 'bad' }, { label: 'Cullet stock in yard', value: '2,400', unit: 't', sub: '3 weeks at 22 %' }, { label: 'Extra soda ash', value: '9', unit: 't / day', sub: 'to make up glass' }, { label: 'Extra cost', value: '₹2.4', unit: 'lakh / day', sub: 'gas and soda ash' }],
    main: { title: 'Cullet in batch and cullet return', sub: '5 days', legend: [['Cullet in batch %', 'main', 1], ['Return t/h × 5', 'base', 1]], kind: 'trend', data: hours(now, 120, { c: { base: 22, ramp: [0.5, -7], noise: 0.3, dec: 1 }, r: { base: 21, step: [0.5, -18], noise: 0.8, dec: 1 } }, 'cu'), unit: '%', dec: 1, refs: [{ y: 18, label: 'Minimum 18 %', color: 'bad' }], series: [{ key: 'c', name: 'Cullet in batch' }, { key: 'r', name: 'Return × 5', color: 'base' }] },
    finding: { agent: 'Batch & Cullet Agent', lines: ['Cullet crusher CCR-02 stopped on high gearbox vibration 60 hours ago. Cut cullet goes to the yard, so the batch has 15 % cullet against 22 %.', 'Change the gearbox (spare in store, 8 hours) and feed yard cullet with the loader until then.'], facts: [['CCR-02 vibration at trip', '9.8 mm/s', 'bad'], ['Energy effect', '+1.8 % gas'], ['Spare gearbox', 'in store']], actions: ['Change CCR-02 gearbox', 'Feed yard cullet', 'Hold 22 % in batch'] },
    rows: [[
      { title: 'Batch recipe', sub: '% of batch weight · now', kind: 'rows', data: cats(['Silica sand', 'Soda ash', 'Dolomite', 'Cullet', 'Limestone', 'Sodium sulphate and other'], [50.2, 15.6, 12.4, 15, 4.8, 2]), unit: '%' },
      { title: 'Batch moisture by shift', sub: '% · 10 days', kind: 'chart', data: cats(['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'], [2.2, 2.1, 2.0, 2.2, 2.1, 2.1, 2.0, 2.2, 2.1, 2.1]).map(d => ({ ...d, st: 'bad' })), colorBy: true, unit: '%', dec: 1, yDomain: [0, 4.5], refs: [{ y: 3.5, label: 'Min 3.5 %', color: 'bad' }] },
      { title: 'Cullet in batch by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 18, drift: 4, noise: 0.4, dec: 0 } }, 'cm'), unit: '%', dec: 0, yDomain: [10, 26] }]],
  }),
});

export default {
  'furnace-crown': FurnaceCrown, 'tin-bath-map': TinBathMap, 'float-flow': PlantFlow, 'batch-house': BatchHouse, 'furnace-regen': FurnaceRegen, 'bath-cold-end': BathColdEnd,
  'glass-cameras': GlassCams, 'defect-scanner': DefectScanner, ...boards,
};
