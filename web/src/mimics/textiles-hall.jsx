/* Textiles: texturising hall map. Every machine is drawn as two sides of positions.
   Position state is deterministic: the number of stopped positions follows the live machine efficiency,
   and the heater block of DTY-04 follows the live heater temperature. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { T, MUT, BAD, WARN, GOOD, BRAND, NUM, Panel, Tile, TVal, Btn, EventCard, R, nf } from './textiles-ui.jsx';
import { HALL } from '../shared/analytics/textiles.js';

const COL = { run: 'var(--m-eq-3)', brk: BAD, doff: BRAND, hot: WARN };
const NAME = { run: 'Running', brk: 'Yarn break, waiting for piecing', doff: 'Doff due in 30 min', hot: 'Heater zone out of limit' };

/** State of each position of one machine. */
function positions(mc, eff, hot, tick) {
  const ep = Math.floor(tick / 3); const down = Math.max(0, 100 - eff) / 100;
  return Array.from({ length: mc.positions }, (_, i) => {
    const p = i + 1;
    if (hot && mc.hotFrom && p >= mc.hotFrom && p <= mc.hotTo) return 'hot';
    if (R(`${mc.id}b${p}e${ep}`) < down) return 'brk';
    if (R(`${mc.id}d${Math.floor(i / 12)}e${Math.floor(tick / 18)}`) < 0.07) return 'doff';
    return 'run';
  });
}

function Machine({ mc, y, tick }) {
  const m = useMimic(); const aty = mc.id.startsWith('ATY');
  const eff = m.read(mc.id, 'efficiency'); const hot = !aty && m.read(mc.id, 'heater_temp').st !== 'good';
  const ps = positions(mc, eff.v ?? 96, hot, tick); const half = mc.positions / 2;
  const x0 = 250, W = 790, pitch = W / 120, cw = pitch - 1.2; const st = m.assetState(mc.id);
  const n = k => ps.filter(s => s === k).length;
  const vals = aty ? [['Breaks per tonne', 'breaks', 1], ['Efficiency, %', 'efficiency', 1], ['Air flow, Nm³/h', 'air_flow', 0], ['Jet pressure, bar', 'air_pressure', 1]]
    : [['Breaks per tonne', 'breaks', 1], ['Efficiency, %', 'efficiency', 1], ['Heater, °C', 'heater_temp', 1], ['T2 tension, cN', 't2', 1], ['OLT faults /h', 'olt_faults', 1]];
  return <g>
    <rect x={12} y={y} width={1256} height={76} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 1.6, cursor: 'pointer' }} onClick={() => m.select(mc.id)} />
    <g onClick={() => m.select(mc.id)} style={{ cursor: 'pointer' }} role="button">
      <text x={24} y={y + 21} style={T(14, 700)}>{mc.id}</text>
      <text x={24} y={y + 37} style={T(10.5, 400)}>{mc.product}</text>
      <text x={24} y={y + 52} style={T(10, 400, MUT)}>Merge {mc.merge} · {mc.positions} positions</text>
      <text x={24} y={y + 67} style={{ ...T(10, 600, n('brk') + n('hot') ? BAD : MUT), ...NUM }}>{n('run') + n('doff')} running · {n('brk')} down{n('hot') ? ` · ${n('hot')} on hold` : ''}</text>
    </g>
    {[0, 1].map(side => <g key={side}>
      <text x={x0 - 8} y={y + 26 + side * 26} textAnchor="end" style={T(9, 600, MUT)}>{side ? 'B' : 'A'}</text>
      {ps.slice(side * half, (side + 1) * half).map((s, i) => { const p = side * half + i + 1; const w = aty ? cw * 2.5 : cw; const px = x0 + i * (aty ? pitch * 2.5 : pitch) + Math.floor(i / 12) * 0;
        return <rect key={p} x={px} y={y + 12 + side * 26} width={w} height={20} rx="1.5" style={{ fill: COL[s], opacity: s === 'run' ? 0.9 : 1, cursor: 'pointer' }} onClick={() => m.select(mc.id)}><title>{`${mc.id} position ${p}: ${NAME[s]}`}</title></rect>; })}
    </g>)}
    {!aty && [1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => <line key={k} x1={x0 + k * 12 * pitch - 0.6} y1={y + 9} x2={x0 + k * 12 * pitch - 0.6} y2={y + 61} style={{ stroke: 'var(--bg)', strokeWidth: 2 }} />)}
    {!aty && [1, 61, 120].map(p => <text key={p} x={x0 + (p - 1) * pitch + (p === 120 ? cw : 0)} y={y + 70} textAnchor={p === 120 ? 'end' : 'start'} style={T(8.5, 400, MUT)}>{p === 1 ? '1 / 121' : p === 61 ? '61 / 181' : '120 / 240'}</text>)}
    {hot && mc.hotFrom && <text x={x0 + (mc.hotFrom - half - 1) * pitch} y={y + 70} style={T(9, 700, '#b7791f')}>Positions {mc.hotFrom}–{mc.hotTo}: heater zone 7 above 208 °C</text>}
    {aty && <text x={x0 + 48 * pitch * 2.5 + 16} y={y + 28} style={T(10, 400, MUT)}>Air-jet machine. Largest single user of compressed air:</text>}
    {aty && <text x={x0 + 48 * pitch * 2.5 + 16} y={y + 44} style={T(10, 400, MUT)}>each 10 Nm³/h of leak costs about ₹0.9 lakh a year.</text>}
    {vals.map(([l, t, d], i) => { const col = i % 2, row = Math.floor(i / 2); const bx = 1056 + col * 106;
      return <g key={t}><text x={bx} y={y + 17 + row * 22} style={T(8.8, 400, MUT)}>{l}</text><TVal a={mc.id} t={t} x={bx} y={y + 29 + row * 22} anchor="start" dec={d} size={12} /></g>; })}
  </g>;
}

function HallTiles({ tick }) {
  const m = useMimic();
  const dty = HALL.filter(h => h.id.startsWith('DTY'));
  const eff = dty.reduce((s, h) => s + (m.read(h.id, 'efficiency').v || 0), 0) / dty.length;
  const brk = dty.reduce((s, h) => s + (m.read(h.id, 'breaks').v || 0), 0) / dty.length;
  let run = 0, tot = 0, hold = 0;
  HALL.forEach(h => { const aty = h.id.startsWith('ATY'); const ps = positions(h, m.read(h.id, 'efficiency').v ?? 96, !aty && m.read(h.id, 'heater_temp').st !== 'good', tick); tot += ps.length; run += ps.filter(s => s === 'run' || s === 'doff').length; hold += ps.filter(s => s === 'hot').length; });
  const worst = dty.map(h => [h.id, m.read(h.id, 'breaks').v || 0]).sort((a, b) => b[1] - a[1])[0];
  return <g key={tick}>
    <Tile x={12} y={44} w={244} label="DTY machine efficiency, hall average" value={nf(eff, 1)} unit="%" sub="target 96.5 % · limit 94 %" st={eff < 94 ? 'bad' : eff < 95.2 ? 'warn' : 'good'} />
    <Tile x={264} y={44} w={244} label="DTY breaks, hall average" value={nf(brk, 1)} unit="per tonne" sub={`highest: ${worst[0]} at ${nf(worst[1], 1)}`} st={brk > 6.5 ? 'bad' : brk > 5.4 ? 'warn' : 'good'} />
    <Tile x={516} y={44} w={244} label="Positions running" value={`${nf(run, 0)} / ${nf(tot, 0)}`} unit="" sub="6 machines · two sides each" />
    <Tile x={768} y={44} w={244} label="Positions on quality hold" value={nf(hold, 0)} unit="" sub={hold ? '312 packages held · lot D4-2611-18' : 'no heater deviation now'} st={hold ? 'bad' : 'good'} onClick={() => m.select('DTY-04')} />
    <Tile x={1020} y={44} w={248} label="Online tension (OLT) faults, DTY-04" value={nf(m.read('DTY-04', 'olt_faults').v, 1)} unit="per h" sub="limit 4 per hour" st={m.read('DTY-04', 'olt_faults').st} onClick={() => m.select('DTY-04')} />
  </g>;
}

export default function DtyHall({ c }) {
  const app = useApp(); const tick = app.tick;
  return <Mimic c={c} w={1280} h={760} legend={false} note="one cell = one position; lines split each side into blocks of 12">
    <Title x={16} y={30}>Texturising hall · DTY hall 1 and ATY hall · position map</Title>
    <HallTiles tick={tick} />
    {HALL.map((mc, i) => <Machine key={mc.id} mc={mc} y={116 + i * 82} tick={tick} />)}
    <Panel x={12} y={612} w={410} h={136} title="Position states" />
    {Object.keys(COL).map((k, i) => <g key={k}><rect x={26} y={642 + i * 22} width={16} height={14} rx="2" style={{ fill: COL[k] }} /><text x={50} y={653 + i * 22} style={T(11, 400)}>{NAME[k]}</text></g>)}
    <text x={250} y={653} style={T(10, 400, MUT)}>Heater standard</text><text x={250} y={667} style={T(11, 600)}>205 ± 3 °C</text>
    <text x={250} y={689} style={T(10, 400, MUT)}>Hold rule</text><text x={250} y={703} style={T(11, 600)}>above 30 minutes</text>
    <Btn x={250} y={714} w={160} h={26} label="Open package inspection" pri onClick={() => app.nav('artefactory/textiles-mimic-package-vision')} />
    <EventCard c={c} a="DTY-04" x={434} y={612} w={834} h={136} n={120} />
    <circle cx={0} cy={0} r={0} style={{ fill: GOOD }} />
  </Mimic>;
}
