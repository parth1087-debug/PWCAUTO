/* Smart Battery Cells (Urjavan Cell Technologies, Hosur; fictional): formation channel map, coater beta gauge profile, dry room plan,
   plant and line flows, line cameras, slitter burr inspection and boards. */
import React, { useMemo } from 'react';
import { Mimic, Title, useMimic, MiniTrend, Equip, Pipe } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, LINE, Chip, Panel, Tile, LiveTile, TVal, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, SCENES, Det } from './gen-vision.jsx';
import { makeBoards, wide } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

const BRAND = 'var(--brand)';
const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84';
const sc = s => (s.bad ? C_BAD : C_WARN);
const cam = (size, fill, weight = 400) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono)' });

/* ---------------- camera scenes for this plant (added to the shared scene list under new names) ---------------- */
Object.assign(SCENES, {
  /* magnified cut edge of an electrode: foil, coating on both sides and a burr at the cut. */
  cellBurr(s) {
    const h = s.on ? (s.bad ? 22 : 14) : 5;
    return <g><rect width="320" height="180" fill="#15181c" />
      <rect x="20" y="52" width="200" height="34" fill="#2a2c30" />{Array.from({ length: 60 }).map((_, i) => <circle key={i} cx={22 + (i * 37) % 196} cy={56 + (i * 11) % 28} r="1.3" fill="#3d4046" />)}
      <rect x="20" y="86" width="204" height="8" fill="#c9ccd0" />
      <rect x="20" y="94" width="200" height="34" fill="#2a2c30" />{Array.from({ length: 60 }).map((_, i) => <circle key={i} cx={22 + (i * 41) % 196} cy={98 + (i * 7) % 28} r="1.3" fill="#3d4046" />)}
      <path d={`M224 86 L${224 + h * 0.5} ${90 + h} L224 94 Z`} fill="#c9ccd0" />
      <line x1="256" y1="90" x2="310" y2="90" stroke="#58626c" strokeDasharray="3 3" /><text x="262" y="84" style={cam(7, C_DIM2)}>cut edge</text>
      <text x="22" y="46" style={cam(7, C_DIM2)}>coating (LFP)</text><text x="22" y="140" style={cam(7, C_DIM2)}>Al foil 13 µm</text>
      {s.on ? <Det x={214} y={78} w={36} h={h + 22} label={s.det} col={sc(s)} below /> : <Det x={214} y={78} w={24} h={22} label={s.det} col={C_OK} below />}</g>;
  },
  /* top view of a stack: separator, anode and cathode sheet edges and the overhang. */
  overhang(s) {
    const dx = s.on ? 9 : 0;
    return <g><rect width="320" height="180" fill="#1b1f24" />
      <rect x="60" y="24" width="200" height="136" fill="#e9ecef" opacity="0.85" />
      <rect x="72" y="34" width="176" height="116" fill="#3b3f45" />
      <rect x={82 + dx} y="42" width="156" height="100" fill="#22252a" stroke="#555b63" />
      <rect x="150" y="14" width="22" height="12" fill="#c9ccd0" /><rect x="190" y="14" width="22" height="12" fill="#c87533" />
      <text x="64" y="172" style={cam(7, C_DIM2)}>separator · anode · cathode</text>
      {s.on ? <Det x={226} y={40} w={26} h={104} label={s.det} col={sc(s)} below={false} /> : <Det x={70} y={32} w={180} h={120} label={s.det} col={C_OK} below={false} />}</g>;
  },
  /* ultrasonic tab weld: knurl pattern on the foil stack. */
  tabWeld(s) {
    return <g><rect width="320" height="180" fill="#1d2126" />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x="40" y={40 + i * 8} width="240" height="5" fill={i % 2 ? '#b8bcc2' : '#c87533'} opacity="0.55" />)}
      <rect x="110" y="44" width="100" height="90" fill="#9aa1a9" />
      {Array.from({ length: 10 }).map((_, r) => Array.from({ length: 11 }).map((__, c) => { const miss = s.on && c > 7 && r > 5;
        return <rect key={`${r}-${c}`} x={113 + c * 8.8} y={47 + r * 8.6} width="6" height="6" fill={miss ? '#c0c5cb' : '#5d646c'} />; }))}
      {s.on ? <Det x={176} y={96} w={34} h={40} label={s.det} col={sc(s)} below /> : <Det x={108} y={42} w={104} h={94} label={s.det} col={C_OK} below />}</g>;
  },
  /* ESS module top: cells, busbars, laser seams and spatter. */
  weldSpatter(s) {
    return <g><rect width="320" height="180" fill="#1a1e23" />
      {Array.from({ length: 4 }).map((_, i) => <g key={i}><rect x={24 + i * 72} y="30" width="64" height="120" rx="3" fill="#3f5568" />
        <rect x={30 + i * 72} y="40" width="18" height="12" fill="#9aa1a9" /><rect x={64 + i * 72} y="40" width="18" height="12" fill="#c87533" /></g>)}
      {[0, 1, 2].map(i => <g key={i}><rect x={62 + i * 72} y="36" width="52" height="20" rx="2" fill="#c8ccd1" /><path d={`M${70 + i * 72} 46 h36`} stroke="#6b7580" strokeWidth="1.4" /></g>)}
      {s.on && Array.from({ length: s.bad ? 16 : 8 }).map((_, i) => <circle key={i} cx={152 + R('ws' + i) * 50} cy={58 + R('wt' + i) * 30} r={1 + R('wr' + i) * 1.4} fill="#e8edf2" />)}
      {s.on ? <Det x={136} y={32} w={64} h={60} label={s.det} col={sc(s)} below /> : <Det x={56} y={32} w={210} h={28} label={s.det} col={C_OK} below />}</g>;
  },
  /* dry room airlock: outer and inner door. */
  airlock(s) {
    const open = s.on;
    return <g><rect width="320" height="180" fill="#d7dce1" /><rect x="0" y="146" width="320" height="34" fill="#9aa3ad" />
      <rect x="40" y="30" width="96" height="116" fill="#eef1f3" stroke="#7c8791" /><rect x="184" y="30" width="96" height="116" fill="#eef1f3" stroke="#7c8791" />
      <rect x={open ? 40 : 44} y="34" width={open ? 14 : 88} height="112" fill="#8fa3b5" /><rect x={open ? 184 : 188} y="34" width={open ? 14 : 88} height="112" fill="#8fa3b5" />
      {open && <g><rect x="96" y="96" width="70" height="40" rx="3" fill="#58626c" /><circle cx="106" cy="140" r="5" fill="#2a2f35" /><circle cx="156" cy="140" r="5" fill="#2a2f35" /></g>}
      <text x="44" y="24" style={cam(7, '#3a4148')}>outer door</text><text x="188" y="24" style={cam(7, '#3a4148')}>inner door</text>
      {s.on ? <Det x={36} y={28} w={248} h={120} label={s.det} col={sc(s)} below={false} /> : <Det x={180} y={28} w={104} h={120} label={s.det} col={C_OK} below={false} />}</g>;
  },
});
const C_DIM2 = '#8b96a3';

/* ---------------- formation banks: 6 banks × 20 racks × 128 channels ---------------- */
const BANKS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'];
const RACKS = 20, CH = 128;
const ST_COL = { form: 'var(--m-eq-2)', idle: '#aab4bf', fault: '#e5484d', pin: '#e8a317' };
/** Channel states of a bank: { form, idle, fault, pin } path strings, for one bank at (x, y) with cell size cw × rh. */
function bankPaths(b, out, util, x, y, cw, rh) {
  const st = new Array(RACKS * CH).fill('form');
  for (let i = 0; i < st.length; i++) if (R(`id${b}${i}`) < (100 - util) / 100 * 0.6) st[i] = 'idle';
  let n = Math.round(out);
  if (b === 'B3' && n > 60) {
    for (let c = 0; c < CH; c++) st[6 * CH + c] = 'fault'; n -= CH;
    const pins = Math.max(0, n); for (let k = 0; k < pins; k++) { const rack = k % 2 ? 4 : 1; const c = Math.floor(R(`pn${k}`) * CH); st[rack * CH + c] = 'pin'; }
  } else for (let k = 0; k < n; k++) st[Math.floor(R(`f${b}${k}`) * st.length)] = 'fault';
  const d = { form: '', idle: '', fault: '', pin: '' };
  st.forEach((s, i) => { const r = Math.floor(i / CH), c = i % CH; d[s] += `M${(x + c * cw).toFixed(1)} ${(y + r * rh).toFixed(1)}h${(cw - 0.35).toFixed(2)}v${(rh - 1).toFixed(1)}h${(-(cw - 0.35)).toFixed(2)}z`; });
  return d;
}
function Bank({ b, x, y, w, h }) {
  const m = useMimic(); const a = 'FORM-' + b; const out = m.read(a, 'ch_fail').v ?? 12; const util = m.read(a, 'util').v ?? 91; const st = m.assetState(a);
  const gx = x + 30, gy = y + 34, cw = (w - 44) / CH, rh = (h - 58) / RACKS;
  const d = useMemo(() => bankPaths(b, out, util, gx, gy, cw, rh), [b, Math.round(out), Math.round(util), gx, gy, cw, rh]);
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={w} height={h} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : LINE, strokeWidth: st === 'good' ? 1 : 1.6 }} />
    <text x={x + 10} y={y + 20} style={T(12, 700)}>Bank {b}</text>
    <text x={x + w - 10} y={y + 20} textAnchor="end" style={{ ...T(10.5, 650, st === 'bad' ? BAD : MUT), ...NUM }}>{nf(out, 0)} of 2,560 out · use {nf(util, 0)} %</text>
    {Object.entries(d).map(([k, p]) => p && <path key={k} d={p} style={{ fill: ST_COL[k] }} />)}
    {[1, 5, 10, 15, 20].map(r => <text key={r} x={gx - 5} y={gy + (r - 0.5) * rh + 3} textAnchor="end" style={{ ...T(8, 400, MUT), ...MONO }}>{String(r).padStart(2, '0')}</text>)}
    {m.sel === a && <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx="9" style={{ fill: 'none', stroke: BRAND, strokeWidth: 2 }} />}
  </g>;
}
function FormationMap({ c }) {
  const m = useMimic();
  const outs = BANKS.map(b => m.read('FORM-' + b, 'ch_fail').v ?? 12); const tot = outs.reduce((s, v) => s + v, 0);
  const b3 = outs[2]; const lost = Math.max(0, Math.round(b3 - 12));
  return <g>
    <Title x={16} y={28}>Formation banks · state of all 15,360 channels (6 banks × 20 racks × 128 channels)</Title>
    {BANKS.map((b, i) => <Bank key={b} b={b} x={12 + (i % 3) * 308} y={40 + Math.floor(i / 3) * 222} w={300} h={214} />)}
    <Tile x={940} y={40} w={160} h={62} label="Channels out, all banks" value={nf(tot, 0)} unit="of 15,360" sub="normal about 72" st={tot > 120 ? 'bad' : 'good'} />
    <LiveTile a="FORM-B3" t="ch_fail" x={1108} y={40} w={160} h={62} label="Bank B3 out" sub="limit 40 · normal 12" />
    <Tile x={940} y={110} w={160} h={62} label="Cells lost per day" value={nf(lost, 0)} unit="cells" sub={`about ₹${nf(lost * 0.052, 1)} lakh a day`} st={lost > 50 ? 'bad' : 'good'} />
    <LiveTile a="FORM-B1" t="kwh" x={1108} y={110} w={160} h={62} label="Net energy per cell" sub="target 0.33 kWh" />
    <Panel x={940} y={182} w={328} h={200} title="Bank B3 · racks with faults" sub="cycler host" />
    {[['B3-07', CH, 'Power module PM-3-07 · DC bus fault', 'bad'], ['B3-02', Math.ceil(Math.max(0, b3 - CH) / 2), 'Contact pins above 15 mΩ', 'warn'], ['B3-05', Math.floor(Math.max(0, b3 - CH) / 2), 'Contact pins above 15 mΩ', 'warn'], ['Other racks', 0, 'No channel out', 'good']].map(([r, n, why, s], i) => {
      const y = 214 + i * 40; const col = s === 'bad' ? BAD : s === 'warn' ? WARN_T : MUT;
      return <g key={r}><text x={952} y={y} style={{ ...T(11.5, 700, col), ...MONO }}>{r}</text><text x={1256} y={y} textAnchor="end" style={{ ...T(11.5, 700, col), ...NUM }}>{nf(n, 0)} ch</text>
        <text x={952} y={y + 15} style={T(10.2, 400, MUT)}>{why}</text></g>; })}
    <Panel x={940} y={392} w={328} h={88} title="Channel state" />
    {[['form', 'Forming a cell'], ['idle', 'Idle, tray change'], ['fault', 'Fault, out of service'], ['pin', 'Pin check failed']].map(([k, l], i) => <g key={k}>
      <rect x={952 + (i % 2) * 160} y={420 + Math.floor(i / 2) * 24} width={12} height={12} rx="2" style={{ fill: ST_COL[k], stroke: LINE }} /><text x={970 + (i % 2) * 160} y={430 + Math.floor(i / 2) * 24} style={T(10.5)}>{l}</text></g>)}
    {BANKS.map((b, i) => { const a = 'FORM-' + b; const x = 12 + i * 154; const st = m.assetState(a);
      return <g key={b} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={492} width={146} height={92} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : LINE, strokeWidth: st === 'good' ? 1 : 1.6 }} />
        <text x={x + 10} y={510} style={T(11, 700)}>Bank {b}</text>
        {[['Channels out', 'ch_fail', 0, ''], ['Energy per cell', 'kwh', 2, ' kWh'], ['Fed back', 'regen', 0, ' %'], ['Hottest cell', 'temp', 0, ' °C']].map(([l, t, dd, u], k) => { const r = m.read(a, t);
          return <g key={t}><text x={x + 10} y={528 + k * 15} style={T(9.5, 400, MUT)}>{l}</text>
            <text x={x + 136} y={528 + k * 15} textAnchor="end" style={{ ...T(10, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, dd)}{u}</text></g>; })}
      </g>; })}
    <Panel x={940} y={492} w={328} h={92} title="How a channel is checked" />
    <text x={952} y={534} style={T(10)}>1 · cycler host reports state and fault per channel</text>
    <text x={952} y={550} style={T(10)}>2 · contact resistance read at each tray load</text>
    <text x={952} y={566} style={T(10)}>3 · faults grouped by rack and power module</text>
    <EventCard c={c} a="FORM-B3" x={12} y={596} w={1256} h={150} n={150} />
  </g>;
}
function FormationBanks({ c }) { return <Mimic c={c} w={1280} h={760} note="one cell per channel; a 280 Ah cell forms in about 20 hours with energy fed back to the DC bus"><FormationMap c={c} /></Mimic>; }

/* ---------------- coater 2 beta gauge profile ---------------- */
const ZONES = 64;
/** Loading of zone z (0…63) with the drive-side edge at the live value; f scales the drift (0 = before, 1 = now). */
function zoneLoad(z, edge, f, seed) {
  const n = 0.05 * (R(`${seed}${z}`) - 0.5) * 2;
  const rise = z >= 48 ? Math.pow((z - 47) / 16, 1.6) : 0;
  return 21.5 + n + (edge - 21.55) * rise * f + (z === 0 ? 0.04 : 0);
}
function CoatingBody({ c }) {
  const m = useMimic(); const edge = m.read('COAT-02', 'load_e').v ?? 22.3; const cpk = m.read('COAT-02', 'cpk').v ?? 0.94;
  const X0 = 74, X1 = 904, Y0 = 72, Y1 = 312, lo = 20.6, hi = 22.6; const zx = z => X0 + (z + 0.5) * (X1 - X0) / ZONES; const vy = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
  const now = Array.from({ length: ZONES }, (_, z) => zoneLoad(z, edge, 1, 'n'));
  const before = Array.from({ length: ZONES }, (_, z) => zoneLoad(z, 21.55, 1, 'b'));
  const HR = 30, HY = 380, HH = 168, hw = (X1 - X0) / ZONES, hh = HH / HR;
  const heat = useMemo(() => Array.from({ length: HR }, (_, r) => Array.from({ length: ZONES }, (_, z) => zoneLoad(z, edge, Math.pow(r / (HR - 1), 1.2), 'h' + r))), [Math.round(edge * 100)]);
  const hcol = v => { const d = Math.abs(v - 21.5) / 21.5 * 100; return d > 3 ? '#e5484d' : d > 2 ? '#e8a317' : d > 1 ? 'var(--m-eq-3)' : 'var(--m-eq-2)'; };
  const lanes = [[1.64, 'Lane 1 · operator side'], [1.58, 'Lane 2'], [1.61, 'Lane 3'], [cpk, 'Lane 4 · drive side']];
  return <g>
    <Title x={16} y={28}>Cathode coater 2 · beta gauge loading across the 1,300 mm web, lanes and Cpk</Title>
    <Panel x={12} y={40} w={916} h={300} title="Loading across the web · this scan and before the die clean" sub="mg/cm² · 64 zones · one side" />
    {[20.85, 21.5, 22.15].map(v => <g key={v}><line x1={X0} x2={X1} y1={vy(v)} y2={vy(v)} style={{ stroke: v === 21.5 ? BRAND : BAD, strokeDasharray: '5 4', strokeWidth: 1.1 }} />
      <text x={X0 - 6} y={vy(v) + 3} textAnchor="end" style={{ ...T(9.5, 400, MUT), ...NUM }}>{v.toFixed(2)}</text></g>)}
    <text x={X0 + 300} y={vy(22.15) - 5} style={T(9.5, 600, BAD)}>upper limit +3 %</text><text x={X0 + 300} y={vy(20.85) + 13} style={T(9.5, 600, BAD)}>lower limit −3 %</text>
    {[16, 32, 48].map(z => <line key={z} x1={X0 + z * (X1 - X0) / ZONES} x2={X0 + z * (X1 - X0) / ZONES} y1={Y0} y2={Y1} style={{ stroke: 'var(--m-eq-3)' }} />)}
    {lanes.map(([, l], i) => <text key={l} x={X0 + (i * 16 + 8) * (X1 - X0) / ZONES} y={Y1 + 18} textAnchor="middle" style={T(10, 600, i === 3 ? BAD : MUT)}>{l}</text>)}
    <polyline points={before.map((v, z) => `${zx(z)},${vy(v)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--m-muted)', strokeDasharray: '3 3', strokeWidth: 1.2 }} />
    <polyline points={now.map((v, z) => `${zx(z)},${vy(v)}`).join(' ')} style={{ fill: 'none', stroke: BRAND, strokeWidth: 2.2 }} />
    {now.map((v, z) => v > 22.15 && <circle key={z} cx={zx(z)} cy={vy(v)} r="3.2" style={{ fill: BAD }} />)}
    <text x={X0 + 4} y={Y0 + 4} style={T(9.5, 400, MUT)}>solid: this scan · dashed: before the die clean (30 h ago)</text>

    <Panel x={12} y={350} w={916} h={226} title="Loading by zone · last 30 hours" sub="grey in band · amber above 2 % · red above 3 % off target" />
    {heat.map((row, r) => row.map((v, z) => <rect key={`${r}-${z}`} x={X0 + z * hw} y={HY + r * hh} width={hw - 0.6} height={hh - 0.6} style={{ fill: hcol(v) }} />))}
    {[0, 10, 20, 29].map(r => <text key={r} x={X0 - 6} y={HY + r * hh + hh} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{r === 29 ? 'now' : `−${29 - r} h`}</text>)}
    <text x={X0} y={HY + HH + 18} style={T(9.5, 400, MUT)}>operator side</text><text x={X1} y={HY + HH + 18} textAnchor="end" style={T(9.5, 400, MUT)}>drive side</text>
    <text x={(X0 + X1) / 2} y={HY + HH + 18} textAnchor="middle" style={T(9.5, 400, MUT)}>die cleaned and assembled 30 h ago</text>

    <LiveTile a="COAT-02" t="load_e" x={940} y={40} w={160} h={62} label="Edge lane loading" sub="limit 22.15 mg/cm²" dec={2} />
    <LiveTile a="COAT-02" t="load_c" x={1108} y={40} w={160} h={62} label="Centre lanes" sub="target 21.50" dec={2} />
    <LiveTile a="COAT-02" t="cpk" x={940} y={110} w={160} h={62} label="Cpk, worst lane" sub="minimum 1.33" dec={2} />
    <LiveTile a="COAT-02" t="speed" x={1108} y={110} w={160} h={62} label="Line speed" sub="m/min" />
    <Panel x={940} y={182} w={328} h={150} title="Loading Cpk by lane · this shift" />
    {lanes.map(([v, l], i) => { const y = 214 + i * 29; const bad = v < 1.33;
      return <g key={l}><text x={952} y={y + 8} style={T(10.5, bad ? 700 : 400, bad ? BAD : 'var(--m-text)')}>{l}</text><HBar x={1100} y={y} w={110} h={9} f={v / 2} col={bad ? BAD : BRAND} />
        <text x={1256} y={y + 9} textAnchor="end" style={{ ...T(11, 700, bad ? BAD : 'var(--m-text)'), ...NUM }}>{nf(v, 2)}</text></g>; })}
    <Panel x={940} y={342} w={328} h={234} title="What the agent sees" />
    {[['Profile shape', 'heavy only at the drive-side edge'], ['Die gap sensor', 'drive-side shim 18 µm thicker'], ['Slurry (MIX-C1)', 'viscosity and solids in band'], ['Rolls on hold', 'lane 4 of R-2412-118 to -121'], ['Action', 'trim lip gap −18 µm, edge loop on']].map(([k, v], i) =>
      <g key={k}><text x={952} y={378 + i * 40} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={952} y={393 + i * 40} style={T(11, i === 4 ? 650 : 400)}>{v}</text></g>)}
    <EventCard c={c} a="COAT-02" x={12} y={588} w={1256} h={158} n={150} />
  </g>;
}
function CoatingProfile({ c }) { return <Mimic c={c} w={1280} h={760} note="the beta gauge scans the web every 20 s; each lane is slit into one electrode roll"><CoatingBody c={c} /></Mimic>; }

/* ---------------- dry rooms plan ---------------- */
function Door({ x, y, w, open, vertical }) {
  const col = open ? BAD : 'var(--m-edge)';
  return vertical ? <line x1={x} y1={y} x2={x} y2={y + w} style={{ stroke: col, strokeWidth: open ? 3 : 4, strokeDasharray: open ? '4 3' : undefined }} />
    : <line x1={x} y1={y} x2={x + w} y2={y} style={{ stroke: col, strokeWidth: open ? 3 : 4, strokeDasharray: open ? '4 3' : undefined }} />;
}
function Machine({ a, x, y, w = 92, h = 50, label }) {
  return <Equip a={a} x={x} y={y} w={w} h={h} label={label}><rect x={x} y={y} width={w} height={h} rx="5" className="m-body" /><rect x={x} y={y} width={w} height={h} rx="5" className="m-edge" /></Equip>;
}
function Room({ a, x, y, w, h, name, sub }) {
  const m = useMimic(); const st = m.assetState(a);
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <rect x={x} y={y} width={w} height={h} rx="4" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : 'var(--m-edge)', strokeWidth: 2 }} />
    <text x={x + 14} y={y + 22} style={T(12.5, 700)}>{name}</text><text x={x + 14} y={y + 37} style={T(10, 400, MUT)}>{sub}</text>
    <text x={x + w - 14} y={y + 22} textAnchor="end" style={T(9.5, 700, MUT, { letterSpacing: '.06em' })}>DEW POINT</text>
    <TVal a={a} t="dew" x={x + w - 14} y={y + 50} size={26} unit />
    <text x={x + w - 14} y={y + 68} textAnchor="end" style={{ ...T(10, 400, MUT), ...NUM }}>RH {nf(m.read(a, 'rh').v, 2)} % · {nf(m.read(a, 'press').v, 0)} Pa · {nf(m.read(a, 'temp').v, 1)} °C</text>
  </g>;
}
function DryBody({ c }) {
  const m = useMimic(); const doorOpen = (m.read('DR-1', 'door').v ?? 0) > 10;
  return <g>
    <Title x={16} y={28}>Dry rooms · dew point, doors and airlocks (stacking −40 °C, filling −45 °C)</Title>
    <Panel x={12} y={40} w={916} h={540} title="Plan · assembly block, ground floor" sub="door contacts and dew point sensors from the BMS" />
    {/* dehumidifiers on the roof line, ducts down to the rooms */}
    <Equip a="DH-01" x={150} y={76} w={120} h={30} label="" noId><rect x={150} y={76} width={120} height={30} rx="4" className="m-body" /><rect x={150} y={76} width={120} height={30} rx="4" className="m-edge" />
      <circle cx={176} cy={91} r={10} className="m-edge" style={{ fill: 'none' }} /><text x={196} y={95} style={T(10.5, 650)}>DH-01</text></Equip>
    <Equip a="DH-02" x={640} y={76} w={120} h={30} label="" noId><rect x={640} y={76} width={120} height={30} rx="4" className="m-body" /><rect x={640} y={76} width={120} height={30} rx="4" className="m-edge" />
      <circle cx={666} cy={91} r={10} className="m-edge" style={{ fill: 'none' }} /><text x={686} y={95} style={T(10.5, 650)}>DH-02</text></Equip>
    <TVal a="DH-01" t="supply_dp" x={290} y={96} anchor="start" unit /><text x={290} y={72} style={T(9.5, 400, MUT)}>supply air dew point</text><TVal a="DH-02" t="supply_dp" x={780} y={96} anchor="start" unit /><text x={780} y={72} style={T(9.5, 400, MUT)}>supply air dew point</text>
    <Pipe pts={[[210, 106], [210, 128]]} kind="air" arrow /><Pipe pts={[[700, 106], [700, 128]]} kind="air" arrow />
    <rect x={36} y={126} width={872} height={404} rx="6" style={{ fill: 'none', stroke: 'var(--m-eq-3)', strokeWidth: 1.2 }} />
    <Room a="DR-1" x={48} y={136} w={500} h={300} name="Dry room 1 · stacking and tab welding" sub="limit −40 °C · 3 Z-stackers, tab welder" />
    <Room a="DR-2" x={588} y={136} w={308} h={300} name="Dry room 2 · sealing and filling" sub="limit −45 °C" />
    <Machine a="STK-01" x={74} y={226} label="Z-stacker 1" /><Machine a="STK-02" x={190} y={226} label="Z-stacker 2" /><Machine a="STK-03" x={306} y={226} label="Z-stacker 3" />
    <Machine a="UTW-01" x={422} y={226} w={100} label="Tab welder" />
    <Machine a="LSW-01" x={612} y={226} w={120} label="Laser sealer" /><Machine a="FIL-01" x={752} y={226} w={120} label="Electrolyte filler" />
    <Pipe pts={[[120, 330], [520, 330], [520, 300], [600, 300]]} kind="material" arrow />
    <text x={130} y={352} style={T(9.5, 400, MUT)}>stacks to the pass box</text>
    {/* pass box between rooms */}
    <rect x={548} y={286} width={40} height={30} rx="3" style={{ fill: 'var(--bg)', stroke: 'var(--m-edge)' }} /><text x={568} y={330} textAnchor="middle" style={T(9, 600, MUT)}>D-2.2</text>
    {/* airlocks */}
    {[['D-1.1', 100, 'People airlock', false], ['D-1.3', 330, 'Material airlock', doorOpen], ['D-2.1', 680, 'People airlock', false]].map(([id, x, l, open]) => <g key={id}>
      <rect x={x} y={436} width={90} height={60} rx="3" style={{ fill: open ? 'var(--bad-soft)' : 'var(--bg)', stroke: open ? BAD : 'var(--m-edge)', strokeWidth: open ? 1.8 : 1.2 }} />
      <Door x={x + 18} y={436} w={54} open={open} /><Door x={x + 18} y={496} w={54} open={open} />
      <text x={x + 45} y={462} textAnchor="middle" style={{ ...T(11, 700, open ? BAD : 'var(--m-text)'), ...MONO }}>{id}</text>
      <text x={x + 45} y={478} textAnchor="middle" style={T(9, 400, MUT)}>{l}</text>
      {open && <text x={x + 45} y={516} textAnchor="middle" style={T(10, 700, BAD)}>both doors open 22 min</text>}</g>)}
    <text x={890} y={520} textAnchor="end" style={T(9.5, 400, MUT)}>outside: 31 °C, dew point +24 °C (Hosur, December)</text>

    <LiveTile a="DR-1" t="dew" x={940} y={40} w={160} h={62} label="Dry room 1 dew point" sub="limit −40 °C" />
    <LiveTile a="DR-2" t="dew" x={1108} y={40} w={160} h={62} label="Dry room 2 dew point" sub="limit −45 °C" />
    <LiveTile a="DR-1" t="press" x={940} y={110} w={160} h={62} label="Room 1 overpressure" sub="minimum 5 Pa" />
    <Tile x={1108} y={110} w={160} h={62} label="Stacks to bake" value="1,240" unit="stacks" sub="made since 07:40 IST" st="bad" />
    <Panel x={940} y={182} w={328} h={216} title="Door events today" sub="both doors open above 60 s" />
    {[['D-1.3', '07:40–08:02', 'Inner and outer open, bypass key on', 'bad'], ['D-1.1', '06:14', '1 min 10 s · shift change', 'warn'], ['D-2.1', '09:05', '40 s · maintenance', 'good'], ['D-2.2', 'all day', 'Pass box interlock OK', 'good'], ['D-1.1', '10:20', '35 s · visitor with escort', 'good']].map(([d, t, w, s], i) => {
      const y = 214 + i * 36; const col = s === 'bad' ? BAD : s === 'warn' ? WARN_T : 'var(--m-text)';
      return <g key={i}><text x={952} y={y} style={{ ...T(11, 700, col), ...MONO }}>{d}</text><text x={1010} y={y} style={{ ...T(10.5, 400, MUT), ...NUM }}>{t}</text><text x={952} y={y + 15} style={T(10.2)}>{w}</text></g>; })}
    <Panel x={940} y={408} w={328} h={172} title="Dry room 1 dew point · 24 h" />
    <MiniTrend a="DR-1" t="dew" x={952} y={436} w={304} h={72} />
    <text x={952} y={528} style={T(10, 400, MUT)}>Normal −46 °C. The rise starts when both</text>
    <text x={952} y={542} style={T(10, 400, MUT)}>doors of D-1.3 open at 07:40 IST.</text>
    <EventCard c={c} a="DR-1" x={12} y={592} w={1256} h={154} n={150} />
  </g>;
}
function DryRooms({ c }) { return <Mimic c={c} w={1280} h={760} note="dew point sensors at 2 m height in each room; door contacts on every airlock door"><DryBody c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Gigafactory flow · slurry to electrode, cell, formation and ESS module', note: 'line PLC values over OPC UA; cell results from the cycler host; genealogy from the MES',
  zones: [
    { label: 'ELECTRODE SHOP · MIXING → COATING → CALENDERING → SLITTING', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'MIX-C1', kind: 'reactor', label: 'Cathode mixer', vals: [['visc', 'Viscosity'], ['solids', 'Solids']] },
      { a: 'COAT-02', kind: 'dryer', label: 'Coater 2', vals: [['load_e', 'Edge loading'], ['cpk', 'Cpk'], ['speed', 'Speed']] }, { a: 'CAL-01', kind: 'roll', label: 'Calender', vals: [['density', 'Density'], ['thick', 'Thickness']] },
      { a: 'SLT-01', kind: 'roll', label: 'Slitter', vals: [['burr', 'Burr'], ['knife', 'Knife run']] }, { a: 'NMP-01', kind: 'column', label: 'NMP recovery', vals: [['eff', 'Recovery'], ['stack', 'Stack NMP']] }] },
    { label: 'CELL ASSEMBLY · DRY ROOMS', x: 12, y: 356, w: 450, h: 300, units: [{ a: 'STK-02', kind: 'press', label: 'Z-stacker 2', vals: [['rate', 'Stacks / h'], ['hipot', 'Hi-pot fails']] }, { a: 'DR-1', kind: 'machine', label: 'Dry room 1', vals: [['dew', 'Dew point'], ['press', 'Pressure']] },
      { a: 'FIL-01', kind: 'filler', label: 'Filler', vals: [['fill', 'Fill mass'], ['h2o', 'Water']] }] },
    { label: 'FORMATION · GRADING · MODULES', x: 474, y: 356, w: 454, h: 300, units: [{ a: 'FORM-B3', kind: 'cell', label: 'Formation B3', vals: [['ch_fail', 'Channels out'], ['kwh', 'kWh / cell']] },
      { a: 'GRD-01', kind: 'cnc', label: 'Grading', vals: [['kfail', 'K-value fails'], ['graded', 'Cells / h']] }, { a: 'LWM-01', kind: 'robot', label: 'Module welder', vals: [['spatter', 'Spatter'], ['weld_r', 'Weld R']] }] }],
  side: { title: 'Plant today', tiles: [['GRD-01', 'kfail', 'K-value fails', 'limit 1.5 %'], ['COAT-02', 'cpk', 'Coater 2 Cpk', 'minimum 1.33'], ['DR-1', 'dew', 'Dry room 1', 'limit −40 °C'], ['FORM-B3', 'ch_fail', 'Bank B3 out', 'limit 40']], event: 'GRD-01', eventH: 250,
    notes: ['A burr made at the slitter today shows as self-discharge at grading 10 days later: the MES joins the two.'] } });

const ElectrodeLine = makeFlow({ title: 'Electrode shop · mixing, coating and drying, calendering, slitting and NMP recovery', note: 'beta gauge loading per lane; slurry assays from the QC lab every batch',
  zones: [
    { label: 'CATHODE · LFP IN NMP', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'MIX-C1', kind: 'reactor', label: 'Cathode mixer', vals: [['visc', 'Viscosity'], ['solids', 'Solids'], ['temp', 'Slurry temp']] },
      { a: 'COAT-01', kind: 'dryer', label: 'Coater 1', vals: [['load_c', 'Loading'], ['cpk', 'Cpk'], ['oven', 'Dryer']] }, { a: 'COAT-02', kind: 'dryer', label: 'Coater 2', vals: [['load_e', 'Edge loading'], ['cpk', 'Cpk'], ['oven', 'Dryer']] },
      { a: 'CAL-01', kind: 'roll', label: 'Cathode calender', vals: [['density', 'Density'], ['thick', 'Thickness'], ['force', 'Roll force']] }, { a: 'SLT-01', kind: 'roll', label: 'Cathode slitter', vals: [['burr', 'Burr'], ['knife', 'Knife run'], ['width', 'Width dev.']] }] },
    { label: 'ANODE · GRAPHITE IN WATER · AND NMP RECOVERY', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'MIX-A1', kind: 'reactor', label: 'Anode mixer', vals: [['visc', 'Viscosity'], ['solids', 'Solids']] },
      { a: 'COAT-03', kind: 'dryer', label: 'Anode coater', vals: [['load_c', 'Loading'], ['cpk', 'Cpk']] }, { a: 'CAL-02', kind: 'roll', label: 'Anode calender', vals: [['density', 'Density'], ['thick', 'Thickness']] },
      { a: 'SLT-02', kind: 'roll', label: 'Anode slitter', vals: [['burr', 'Burr'], ['width', 'Width dev.']] }, { a: 'NMP-01', kind: 'column', label: 'NMP recovery', vals: [['eff', 'Recovery'], ['cond_t', 'Condenser'], ['stack', 'Stack NMP']] }] }],
  side: { title: 'Electrode shop', tiles: [['COAT-02', 'load_e', 'Coater 2 edge', 'limit 22.15'], ['COAT-02', 'cpk', 'Coater 2 Cpk', 'minimum 1.33'], ['SLT-01', 'burr', 'Slitter burr', 'limit 8 µm'], ['NMP-01', 'eff', 'NMP recovery', 'minimum 98.5 %']], event: 'COAT-02', eventH: 250,
    notes: ['Cathode dries with NMP; the anode dries with water. Only the cathode ovens feed NMP recovery.'] } });

const CellAssembly = makeFlow({ title: 'Cell assembly · stacking, tab welding, laser sealing and electrolyte filling in the dry rooms', note: 'machine values from the line PLCs; dew point from the BMS',
  zones: [
    { label: 'DRY ROOM 1 · STACKING AND TAB WELDING (−40 °C)', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'DR-1', kind: 'machine', label: 'Dry room 1', vals: [['dew', 'Dew point'], ['rh', 'RH'], ['press', 'Pressure']] },
      { a: 'STK-01', kind: 'press', label: 'Z-stacker 1', vals: [['rate', 'Stacks / h'], ['align', 'Overhang err.'], ['hipot', 'Hi-pot fails']] }, { a: 'STK-02', kind: 'press', label: 'Z-stacker 2', vals: [['rate', 'Stacks / h'], ['align', 'Overhang err.'], ['hipot', 'Hi-pot fails']] },
      { a: 'STK-03', kind: 'press', label: 'Z-stacker 3', vals: [['rate', 'Stacks / h'], ['align', 'Overhang err.'], ['hipot', 'Hi-pot fails']] }, { a: 'UTW-01', kind: 'press', label: 'Tab welder', vals: [['pull', 'Pull strength'], ['energy', 'Weld energy'], ['fail', 'Weld fails']] }] },
    { label: 'DRY ROOM 2 · SEALING AND FILLING (−45 °C)', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'DR-2', kind: 'machine', label: 'Dry room 2', vals: [['dew', 'Dew point'], ['press', 'Pressure']] },
      { a: 'LSW-01', kind: 'robot', label: 'Laser sealer', vals: [['leak', 'He leak'], ['fail', 'Leak fails'], ['power', 'Laser power']] }, { a: 'FIL-01', kind: 'filler', label: 'Electrolyte filler', vals: [['fill', 'Fill mass'], ['h2o', 'Water'], ['wet', 'Wetting']] },
      { a: 'DH-02', kind: 'fan', label: 'Dehumidifier 2', vals: [['supply_dp', 'Supply DP'], ['react_t', 'Reactivation']] }] }],
  side: { title: 'Dry room 1', tiles: [['DR-1', 'dew', 'Dew point', 'limit −40 °C'], ['DR-1', 'door', 'Door open time', 'last hour'], ['DH-01', 'supply_dp', 'DH-01 supply', 'normal −58 °C'], ['STK-02', 'hipot', 'Stacker 2 hi-pot', 'limit 0.8 %']], event: 'DR-1', eventH: 250,
    notes: ['Hi-pot fails at the stackers rise when burrs come from the slitter; they show the same rolls as the K-value rejects.'] } });

const FormationPack = makeFlow({ title: 'Formation, ageing, grading and the ESS module line', note: 'channel values from the cycler host; module values from the line PLC and the weld camera',
  zones: [
    { label: 'FORMATION · 6 BANKS', x: 12, y: 44, w: 916, h: 300, link: false, units: BANKS.map(b => ({ a: 'FORM-' + b, kind: 'cell', label: 'Bank ' + b, vals: [['ch_fail', 'Channels out'], ['kwh', 'kWh / cell'], ['temp', 'Hottest cell']] })) },
    { label: 'AGEING · GRADING · MODULE LINE', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'AGE-01', kind: 'silo', label: 'Ageing rooms', vals: [['temp', 'Room temp'], ['cells', 'Cells in ageing']] },
      { a: 'GRD-01', kind: 'cnc', label: 'Grading', vals: [['kfail', 'K-value fails'], ['kval', 'K-value'], ['cap', 'Capacity']] }, { a: 'LWM-01', kind: 'robot', label: 'Busbar welder', vals: [['spatter', 'Spatter'], ['weld_r', 'Weld R'], ['power', 'Power at part']] },
      { a: 'EOL-01', kind: 'cnc', label: 'BMS and EOL test', vals: [['bms_fail', 'BMS fails'], ['eol_fail', 'EOL fails'], ['iso', 'Isolation']] }] }],
  side: { title: 'Formation and modules', tiles: [['FORM-B3', 'ch_fail', 'Bank B3 out', 'limit 40'], ['GRD-01', 'kfail', 'K-value fails', 'lot L-2412-07'], ['LWM-01', 'spatter', 'Weld spatter', 'per module'], ['LWM-01', 'weld_r', 'Weld resistance', 'limit 60 µΩ']], event: 'LWM-01', eventH: 250,
    notes: ['K-value is the OCV drop per day in ageing; a high value means a micro-short inside the cell.'] } });

const Utilities = makeFlow({ title: 'Utilities · dehumidifiers, chillers, NMP condenser, compressed air and the 110 kV incomer', note: 'BMS and energy meter values',
  zones: [
    { label: 'DRY AIR AND CHILLED WATER', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'DH-01', kind: 'fan', label: 'Dehumidifier 1', vals: [['supply_dp', 'Supply DP'], ['react_t', 'Reactivation'], ['kw', 'Power']] },
      { a: 'DH-02', kind: 'fan', label: 'Dehumidifier 2', vals: [['supply_dp', 'Supply DP'], ['react_t', 'Reactivation'], ['kw', 'Power']] }, { a: 'CH-01', kind: 'compressor', label: 'Chiller 1', vals: [['chw_out', 'CHW supply'], ['kwtr', 'kW/TR'], ['kw', 'Power']] },
      { a: 'CH-02', kind: 'compressor', label: 'Chiller 2', vals: [['chw_out', 'CHW supply'], ['kwtr', 'kW/TR'], ['kw', 'Power']] }] },
    { label: 'NMP, AIR AND POWER', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'NMP-01', kind: 'column', label: 'NMP recovery', vals: [['eff', 'Recovery'], ['cond_t', 'Condenser'], ['recov', 'Recovered']] },
      { a: 'AC-01', kind: 'compressor', label: 'Air compressor', vals: [['p', 'Header'], ['pdp', 'Pressure DP'], ['kw', 'Power']] }, { a: 'GRID-01', kind: 'transformer', label: '110 kV incomer', vals: [['load', 'Load'], ['pf', 'PF']] }] }],
  side: { title: 'NMP recovery', tiles: [['NMP-01', 'eff', 'Recovery', 'minimum 98.5 %'], ['NMP-01', 'cond_t', 'Condenser outlet', 'maximum 12 °C'], ['CH-02', 'chw_out', 'CH-02 supply', 'normal 7 °C'], ['NMP-01', 'stack', 'Stack NMP', 'consent 60 mg/Nm³']], event: 'NMP-01', eventH: 250,
    notes: ['Dry rooms and formation take half of the plant power; dehumidifier reactivation heat is the largest single load.'] } });

/* ---------------- cameras ---------------- */
const VisionWall = makeWall({ title: 'Line cameras · coating surface, slitter burr, stack overhang, tab weld, module weld and dry room airlock',
  cams: [
    { id: 'AOI-C2', a: 'AOI-C2', t: 'edge', scene: 'web', o: { colour: '#2b2d30', defect: 'scratch', width: 1300 }, title: 'Coating surface · cathode coater 2', loc: 'After the dryer · 4 line cameras', good: 'Surface OK', bad: 'Heavy edge', det: ['Heavy edge, drive side 0.91', 'No defect'], status: r => `Edge marks ${nf(r.v, 1)} per 1,000 m (limit 4) · pinholes 2 per 1,000 m` },
    { id: 'CAM-BR-01', a: 'SLT-01', t: 'burr', scene: 'cellBurr', title: 'Burr camera · cathode slitter SLT-01', loc: 'Both cut edges, every metre', good: 'Burr OK', bad: 'Burr high', det: ['Burr 11.6 µm', 'Burr 4 µm'], status: r => `Burr ${nf(r.v, 1)} µm (limit 8) · knife set 3 at 1,900 km` },
    { id: 'CAM-OH-02', a: 'STK-02', t: 'align', scene: 'overhang', title: 'Overhang camera · Z-stacker 2', loc: 'Every sheet, both sides', good: 'Overhang OK', bad: 'Overhang short', det: ['Overhang short 0.8 mm', 'Overhang 1.0 mm all sides'], status: r => `Overhang error ${nf(r.v, 2)} mm (limit 0.3) · 48 stacks an hour` },
    { id: 'CAM-TW-01', a: 'UTW-01', t: 'fail', scene: 'tabWeld', title: 'Tab weld camera · ultrasonic welder', loc: 'After each weld', good: 'Weld OK', bad: 'Weak weld', det: ['Knurl missing 0.86', 'Full knurl pattern'], status: r => `Weld fails ${nf(r.v, 2)} % · pull test 68 N (minimum 45)` },
    { id: 'CAM-WS-01', a: 'LWM-01', t: 'spatter', scene: 'weldSpatter', title: 'Weld camera · module busbar welder', loc: 'Module line station 4', good: 'Weld clean', bad: 'Spatter', det: ['Spatter at busbar 3', 'Seams clean'], status: r => `Spatter ${nf(r.v, 1)} per module (limit 1.5) · laser power at part 91 %` },
    { id: 'CAM-AL-13', a: 'DR-1', t: 'door', scene: 'airlock', title: 'Airlock D-1.3 · dry room 1', loc: 'Material airlock, inside view', good: 'One door open', bad: 'Both doors open', det: ['Both doors open · trolley', 'Inner door closed'], status: r => `Door open ${nf(r.v, 0)} min in the last hour · bypass key on` },
  ] });
const BurrInspection = makeInspect({ title: 'Slitter burr camera · cathode edge on SLT-01, both cut edges every metre',
  cam: { id: 'CAM-BR-01', a: 'SLT-01', t: 'burr', scene: 'cellBurr', title: 'Burr camera · SLT-01 knife set 3', loc: 'Cathode slitter · 80 m/min', good: 'Burr OK', bad: 'Burr high', det: ['Burr 11.6 µm', 'Burr 4 µm'] },
  event: 'GRD-01',
  tiles: [['SLT-01', 'burr', 'Burr height', 'limit 8 µm'], ['SLT-01', 'knife', 'Knife set 3 run', 'change at 1,500 km'], ['GRD-01', 'kfail', 'K-value fails', 'lot L-2412-07'], ['STK-02', 'hipot', 'Hi-pot fails', 'stacker 2']],
  defTitle: 'Edge findings today', defSub: 'per km of slit edge · camera',
  defects: [['Burr above 8 µm', 46, 10], ['Burr 6–8 µm', 112], ['Coating flake at edge', 12], ['Edge dust', 18], ['Wavy edge', 9], ['Width out of band', 4]],
  decision: ['Pass · burr below 8 µm', 'Hold roll · burr above 8 µm, change knives'],
  stats: [['Rolls slit today', ['42', '', '4 lanes each']], ['Rolls on hold', ['28', '', 'S-2412-031 to -058', 'bad']], ['Burr, worst', ['11.6', 'µm', 'limit 8', 'bad']], ['Model', ['97.8', '%', 'agreement with SEM check']], ['Frame to result', ['8', 'ms', 'per frame']]],
  how: ['Two cameras with backlight image each cut edge as the web passes the knives.', 'The model measures the burr height and finds flakes, dust and wavy edges.', 'Each finding keeps its roll, lane and metre, so the MES can trace it to the cells.', 'A burr trend that rises with knife running length tells the agent to change the knives.'] });

/* ---------------- boards ---------------- */
const STAGES = ['Mixing', 'Coating', 'Calendering', 'Slitting', 'Stacking', 'Sealing and filling', 'Formation', 'Grading'];
const boards = makeBoards({
  'yield-scrap': now => ({
    tiles: [{ label: 'First pass yield', value: '91.2', unit: '%', sub: 'target 94 · was 88.5' }, { label: 'Material yield', value: '89.6', unit: '%', sub: 'mixing to grading' }, { label: 'Good cells today', value: '13,200', unit: '', sub: 'plan 14,500', st: 'warn' }, { label: 'Scrap cost', value: '₹14.6', unit: 'crore / month', sub: 'target ₹9.8 crore' }, { label: 'Scrap today', value: '₹41', unit: 'lakh', sub: 'K-value rejects ₹26 lakh', st: 'bad' }],
    main: { title: 'Yield by stage', sub: '% · this week', kind: 'chart', data: cats(STAGES, [99.6, 97.4, 99.2, 98.1, 98.8, 99.3, 98.9, 95.6]).map(d => ({ ...d, st: d.v < 96 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [94, 100], refs: [{ y: 98.9, label: 'Grading normal 98.9', color: 'bad' }] },
    finding: { agent: 'Cell Quality Agent', lines: ['Grading is the weak stage this week: 3.8 % of lot L-2412-07 failed the K-value check against 0.4 % normal.', 'The failed cells come from cathode rolls slit by SLT-01 knife set 3 after 1,500 km. Change the knives and hold 28 rolls.'], facts: [['K-value rejects', '≈ 500 cells a day', 'bad'], ['Value lost', '₹26 lakh a day'], ['Knife set 3', '1,900 km · burr 11.6 µm', 'bad']], actions: ['Change knife set 3', 'Hold rolls S-2412-031 to -058', 'Age lots 07–09 for 14 days'] },
    rows: [[
      { title: 'First pass yield', sub: '% · 14 days', kind: 'trend', hours: false, data: days(now, 14, { v: { base: 91.9, ramp: [0.8, -0.8], noise: 0.25, dec: 1 } }, 'fpy'), unit: '%', dec: 1, yDomain: [86, 96], refs: [{ y: 94, label: 'Target 94', color: 'bad' }] },
      { title: 'Scrap cost by cause', sub: '₹ lakh · this month', kind: 'rows', data: cats(['Self-discharge rejects', 'Formation channels out', 'Coating edge hold and scrap', 'Dry room bake and rework', 'NMP loss', 'Module re-weld'], [410, 190, 160, 70, 40, 18]), unit: '₹ lakh' },
      { title: 'Good cells against plan', sub: 'cells a day · 14 days', legend: [['Made', 'main'], ['Plan', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { v: { base: 13600, ramp: [0.8, -400], noise: 160, dec: 0 }, p: { base: 14500, dec: 0 } }, 'cpd'), unit: 'cells', dec: 0, yDomain: [12000, 15000], series: [{ key: 'v', name: 'Made', type: 'bar' }, { key: 'p', name: 'Plan', color: 'base' }] }]],
  }),
  'kvalue-trace': now => ({
    tiles: [{ label: 'Lot L-2412-07 above limit', value: '3.8', unit: '%', sub: 'normal 0.4 %', st: 'bad' }, { label: 'K-value, lot mean', value: '1.42', unit: 'mV/day', sub: 'limit 2.0 per cell' }, { label: 'Cells scrapped today', value: '502', unit: '', sub: '₹26 lakh', st: 'bad' }, { label: 'Burr, SLT-01', value: '11.6', unit: 'µm', sub: 'limit 8 µm', st: 'bad' }, { label: 'Knife set 3 run', value: '1,900', unit: 'km', sub: 'change at 1,500' }],
    main: { title: 'Cells above the K-value limit by lot', sub: '% of cells · last 12 lots', kind: 'chart', data: cats(['L-2411-26', 'L-2411-27', 'L-2411-28', 'L-2411-29', 'L-2411-30', 'L-2412-01', 'L-2412-02', 'L-2412-03', 'L-2412-04', 'L-2412-05', 'L-2412-06', 'L-2412-07'], [0.4, 0.3, 0.5, 0.4, 0.4, 0.3, 0.4, 0.5, 0.6, 0.9, 1.6, 3.8]).map(d => ({ ...d, st: d.v > 1.5 ? 'bad' : d.v > 0.8 ? 'warn' : undefined })), colorBy: true, unit: '%', angle: -30, refs: [{ y: 1.5, label: 'Hold at 1.5 %', color: 'bad' }] },
    finding: { agent: 'Cell Quality Agent', lines: ['92 % of the failed cells share one thing in the MES: cathode slit on SLT-01 with knife set 3 after it passed 1,500 km.', 'Lots L-2412-08 and -09 used the same rolls; age them 14 days so every weak cell shows before dispatch.'], facts: [['Failed cells from SLT-01 set 3', '92 %', 'bad'], ['Hi-pot fails on the same rolls', '0.6 % · normal 0.25'], ['Other machines', 'no pattern']], actions: ['Change knives now', 'Burr scan of 28 rolls', 'Extend ageing'] },
    rows: [[
      { title: 'Failed cells by slitter and knife set', sub: 'cells · lot L-2412-07', kind: 'rows', data: cats(['SLT-01 · knife set 3', 'SLT-01 · knife set 1', 'SLT-02 (anode) · set 2', 'SLT-01 · knife set 2'], [462, 16, 13, 11]).map(d => ({ ...d, st: d.v > 100 ? 'bad' : undefined })), colorBy: true, unit: 'cells' },
      { title: 'K-value distribution', sub: 'cells · lot L-2412-07 against normal lot', legend: [['L-2412-07', 'bad'], ['Normal lot', 'base']], kind: 'chart', data: cats(['0–0.5', '0.5–1', '1–1.5', '1.5–2', '2–3', '3–5', '> 5'], { a: [1320, 7040, 3350, 998, 330, 130, 42], b: [1480, 7600, 2640, 340, 38, 12, 4] }), unit: 'cells', dec: 0, series: [{ key: 'a', name: 'L-2412-07', color: 'bad' }, { key: 'b', name: 'Normal lot', color: 'base' }] },
      { title: 'Burr height against knife run', sub: 'µm · knife set 3 · 10 days', kind: 'trend', hours: false, data: days(now, 10, { v: { base: 4.4, ramp: [0.35, 7.2], noise: 0.3, dec: 1 } }, 'brr'), unit: 'µm', dec: 1, refs: [{ y: 8, label: 'Limit 8', color: 'bad' }] }]],
  }),
  'coating-quality': now => ({
    tiles: [{ label: 'Cpk, coater 2 lane 4', value: '0.94', unit: '', sub: 'minimum 1.33', st: 'bad' }, { label: 'Edge lane loading', value: '22.31', unit: 'mg/cm²', sub: 'limit 22.15', st: 'bad' }, { label: 'Centre lanes', value: '21.52', unit: 'mg/cm²', sub: 'target 21.50' }, { label: 'Cpk, 30 days', value: '1.31', unit: '', sub: 'target 1.67 · was 1.18' }, { label: 'Electrode on hold', value: '6,400', unit: 'm', sub: 'lane 4, 4 rolls', st: 'warn' }],
    main: { title: 'Coater 2 loading · edge lane and centre lanes', sub: 'mg/cm² · 48 h', legend: [['Lane 4 · drive side', 'bad', 1], ['Lanes 1–3', 'main', 1]], kind: 'trend', data: hours(now, 48, { e: { base: 21.55, ramp: [0.38, 0.76], noise: 0.04, dec: 2 }, c: { base: 21.51, noise: 0.03, dec: 2 } }, 'ld'), unit: 'mg/cm²', dec: 2, yDomain: [21.2, 22.5], refs: [{ y: 22.15, label: 'Upper limit 22.15', color: 'bad' }], series: [{ key: 'e', name: 'Lane 4', color: 'bad' }, { key: 'c', name: 'Lanes 1–3' }] },
    finding: { agent: 'Coating Quality Agent', lines: ['Lane 4 started to coat heavy right after the die clean 30 hours ago; the other lanes did not move.', 'The drive-side lip gap is 18 µm wide. Trim it and turn on closed-loop edge control on the beta gauge.'], facts: [['Lip gap, drive side', '+18 µm', 'bad'], ['Slurry viscosity', '6,500 mPa·s · in band'], ['N/P ratio risk', '≈ 1,950 cells a day']], actions: ['Trim the lip gap', 'Edge loop on', 'Hold lane 4 rolls'] },
    rows: [[
      { title: 'Cpk by lane and line', sub: 'this shift', legend: [['Coater 1', 'base'], ['Coater 2', 'main']], kind: 'chart', data: cats(['Lane 1', 'Lane 2', 'Lane 3', 'Lane 4'], { a: [1.66, 1.62, 1.6, 1.57], b: [1.64, 1.58, 1.61, 0.94] }), unit: '', dec: 2, refs: [{ y: 1.33, label: 'Minimum 1.33', color: 'bad' }], series: [{ key: 'a', name: 'Coater 1', color: 'base' }, { key: 'b', name: 'Coater 2' }] },
      { title: 'Coating defects by class', sub: 'surface camera · this week', kind: 'rows', data: cats(['Heavy edge', 'Pinholes', 'Streaks', 'Agglomerates', 'Edge cracks', 'Foil wrinkles'], [140, 58, 38, 21, 12, 7]), unit: 'marks' },
      { title: 'Cathode density after calendering', sub: 'g/cm³ · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 2.45, noise: 0.006, dec: 3 } }, 'dn'), unit: 'g/cm³', dec: 2, yDomain: [2.36, 2.54], refs: [{ y: 2.52, label: 'Max 2.52', color: 'bad' }, { y: 2.38, label: 'Min 2.38', color: 'bad' }] }]],
  }),
  'dryroom-compliance': now => ({
    tiles: [{ label: 'Dry room 1 dew point', value: '−31', unit: '°C', sub: 'limit −40 °C', st: 'bad' }, { label: 'Dry room 2 dew point', value: '−46', unit: '°C', sub: 'limit −45 °C' }, { label: 'Hours in limit, 30 days', value: '99.1', unit: '%', sub: '6.5 h above · target 99.8' }, { label: 'Stacks to bake', value: '1,240', unit: '', sub: '85 °C, 12 h vacuum', st: 'warn' }, { label: 'Door events above 60 s', value: '7', unit: 'today', sub: 'D-1.3: 22 min', st: 'bad' }],
    main: { title: 'Dew point of both dry rooms', sub: '°C · 48 h', legend: [['Dry room 1', 'bad', 1], ['Dry room 2', 'main', 1]], kind: 'trend', data: hours(now, 48, { a: { base: -46, ramp: [0.94, 15], noise: 0.5, dec: 1 }, b: { base: -46.2, noise: 0.4, dec: 1 } }, 'dp'), unit: '°C', dec: 1, yDomain: [-50, -28], refs: [{ y: -40, label: 'Limit −40', color: 'bad' }], series: [{ key: 'a', name: 'Dry room 1', color: 'bad' }, { key: 'b', name: 'Dry room 2' }] },
    finding: { agent: 'Dry Room Agent', lines: ['Both doors of airlock D-1.3 were open for 22 minutes from 07:40 IST with the bypass key on. The dew point rose 15 °C.', 'Lock the airlock, take the key back and bake the 1,240 stacks made since 07:40 before they go to sealing.'], facts: [['Room pressure during event', '4 Pa · normal 15', 'bad'], ['DH-01 supply air', '−52 °C · normal −58'], ['Back below −40 °C', 'in about 2.5 h']], actions: ['Lock D-1.3', 'Bake 1,240 stacks', 'Door alarm at 60 s'] },
    rows: [[
      { title: 'Hours above the limit by month', sub: 'h · both rooms', kind: 'chart', data: months(now, { v: { base: 22, drift: -16, noise: 2.5, dec: 1, min: 3 } }, 'hal'), unit: 'h', dec: 1 },
      { title: 'Door events above 60 s by door', sub: 'count · 30 days', kind: 'rows', data: cats(['D-1.3 material airlock', 'D-1.1 people airlock', 'D-2.1 people airlock', 'D-2.2 pass box'], [38, 21, 9, 2]).map(d => ({ ...d, st: d.v > 30 ? 'warn' : undefined })), colorBy: true, unit: 'events' },
      { title: 'Stacks sent to bake by cause', sub: 'stacks · 30 days', kind: 'rows', data: cats(['Dew point events', 'Stops longer than 4 h', 'Electrode KF above 300 ppm', 'Other'], [1940, 620, 310, 80]), unit: 'stacks' }]],
  }),
  'formation-energy': now => ({
    tiles: [{ label: 'Channels in service', value: '98.3', unit: '%', sub: 'target 99.3 %' }, { label: 'Bank B3 out', value: '196', unit: 'channels', sub: 'of 2,560 · normal 12', st: 'bad' }, { label: 'Cells lost per day', value: '184', unit: '', sub: '₹9.6 lakh a day', st: 'bad' }, { label: 'Net energy per cell', value: '0.38', unit: 'kWh', sub: 'target 0.33 · was 0.52' }, { label: 'Energy fed back', value: '72', unit: '%', sub: '80 % with new firmware' }],
    main: { title: 'Cells formed against capacity', sub: 'cells a day · 14 days', legend: [['Formed', 'main'], ['Capacity, channels in service', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { v: { base: 13550, ramp: [0.78, -330], noise: 120, dec: 0 }, c: { base: 15240, ramp: [0.78, -184], dec: 0 } }, 'fcap'), unit: 'cells', dec: 0, yDomain: [12000, 15500], series: [{ key: 'v', name: 'Formed', type: 'bar' }, { key: 'c', name: 'Capacity', color: 'base' }] },
    finding: { agent: 'Formation Agent', lines: ['Bank B3 lost 128 channels when power module PM-3-07 failed 30 hours ago, and 68 more fail the pin check.', 'Swap PM-3-07 from stores and change the pins on racks B3-02 and B3-05 at the next tray change.'], facts: [['PM-3-07', 'DC bus fault', 'bad'], ['Pins', '212,000 cycles · life 200,000', 'warn'], ['Spare power modules', '2 in stock']], actions: ['Swap PM-3-07', 'Change pins', 'Pins at 180,000 cycles'] },
    rows: [[
      { title: 'Channels out by bank', sub: 'now', kind: 'chart', data: cats(BANKS, [11, 14, 196, 9, 12, 8]).map(d => ({ ...d, st: d.v > 40 ? 'bad' : undefined })), colorBy: true, unit: 'channels', dec: 0, refs: [{ y: 40, label: 'Limit 40', color: 'bad' }] },
      { title: 'Net formation energy per cell', sub: 'kWh · by month', kind: 'chart', data: months(now, { v: { base: 0.52, drift: -0.14, noise: 0.008, dec: 2 } }, 'fe'), unit: 'kWh', dec: 2, yDomain: [0.3, 0.56] },
      { title: 'Capacity at grading by bank', sub: 'Ah · mean this week', kind: 'chart', data: cats(BANKS, [284.1, 284.3, 283.9, 284.2, 284.0, 284.4]), unit: 'Ah', dec: 1, yDomain: [282, 285], refs: [{ y: 280, label: 'Grade 280', color: 'bad' }] }]],
  }),
  'energy-utilities': now => ({
    tiles: [{ label: 'Energy per GWh of cells', value: '36,400', unit: 'MWh', sub: 'target 31,000 · was 41,800' }, { label: 'Plant load', value: '17.9', unit: 'MW', sub: 'contract 26 MVA' }, { label: 'NMP recovery', value: '96.6', unit: '%', sub: 'normal 99.3 %', st: 'bad' }, { label: 'Extra NMP lost', value: '580', unit: 'kg / day', sub: '₹1.3 lakh a day', st: 'warn' }, { label: 'Power cost', value: '₹9.5', unit: 'crore / month', sub: 'at ₹7.4 per kWh' }],
    main: { title: 'Plant energy per GWh of cells', sub: 'MWh/GWh · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 38200, drift: -1500, step: [0.9, 900], noise: 350, dec: 0 } }, 'mwg'), unit: 'MWh/GWh', dec: 0, refs: [{ y: 31000, label: 'Target 31,000', color: 'bad' }] },
    finding: { agent: 'Utilities & NMP Agent', lines: ['NMP recovery fell to 96.6 % because chiller CH-02 runs on one compressor and sends 11.8 °C water to the condenser.', 'Feed the condenser from CH-01 through the cross-over valve now and clean the CH-02 condenser tubes.'], facts: [['CH-02 supply', '11.8 °C · normal 7 °C', 'bad'], ['Condenser outlet', '13.5 °C · max 12', 'bad'], ['Stack NMP', '54 mg/Nm³ · consent 60', 'warn']], actions: ['Open the cross-over to CH-01', 'Clean CH-02 condenser', 'Watch stack NMP'] },
    rows: [[
      { title: 'Energy by area', sub: '% of MWh · this month', kind: 'rows', data: cats(['Formation and ageing', 'Dry rooms and dehumidifiers', 'Coating ovens and NMP', 'Chillers and HVAC', 'Mixing, calendering, assembly', 'Compressed air', 'Module line'], [27, 24, 21, 12, 8, 5, 3]), unit: '%' },
      { title: 'NMP recovery and condenser outlet', sub: '48 h', legend: [['Recovery %', 'main', 1], ['Condenser °C × 7.4', 'soft', 1]], kind: 'trend', data: hours(now, 48, { r: { base: 99.3, ramp: [0.17, -2.7], noise: 0.05, dec: 2 }, t: { base: 59.2, ramp: [0.17, 40.7], noise: 1.2, dec: 1 } }, 'nmp'), unit: '', dec: 1, yDomain: [55, 101], series: [{ key: 'r', name: 'Recovery %' }, { key: 't', name: 'Condenser × 7.4', color: 'soft' }] },
      { title: 'Chiller kW per TR', sub: 'this week', kind: 'chart', data: cats(['CH-01', 'CH-02'], [0.63, 0.81]).map(d => ({ ...d, st: d.v > 0.75 ? 'bad' : undefined })), colorBy: true, unit: 'kW/TR', dec: 2, yDomain: [0.5, 0.9], refs: [{ y: 0.75, label: 'Max 0.75', color: 'bad' }] }]],
  }),
});

export default {
  'formation-banks': FormationBanks, 'coating-profile': CoatingProfile, 'dry-rooms': DryRooms, 'plant-flow': PlantFlow, 'electrode-line': ElectrodeLine, 'cell-assembly': CellAssembly,
  'formation-pack': FormationPack, utilities: Utilities, 'vision-wall': VisionWall, 'burr-inspection': BurrInspection, ...boards,
};
