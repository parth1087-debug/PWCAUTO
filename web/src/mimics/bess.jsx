/* Smart BESS (Marudhar Storage, Bhadla): site plan of 40 containers and 20 PCS skids, container C-24 racks and modules,
   rack R08 cells, the power path to 220 kV, container HVAC and fire safety grids, yard cameras, the thermal inspection and boards.
   The company is invented and all values are demo data. */
import React from 'react';
import { Mimic, Title, useMimic, MiniTrend, Transformer } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, EventCard, HBar, Para, nf, R, stCol } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid, HOUR, DAY } from '../shared/analytics/gen.js';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : st === 'off' ? 'var(--m-eq-3)' : 'var(--m-eq-3)');
const two = n => String(n).padStart(2, '0');
const cid = n => `${'ABCD'[Math.floor((n - 1) / 10)]}-${two(n)}`;
const CIDS = Array.from({ length: 40 }, (_, i) => cid(i + 1));
const pcsOf = n => `PCS-${two(Math.floor((n - 1) / 2) + 1)}`;
const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/* ---------------- C-24 model: 12 racks × 8 modules, rack R08 module M5 cell 37 self-heating ---------------- */
const HOT_RACK = 8, HOT_MOD = 5, HOT_CELL = 37;
/** Hottest cell of a module (°C); rack R08 module M5 follows the live hottest cell. */
function modTemp(rack, mod, live) {
  const base = 30.4 + 2.4 * R(`mt${rack}-${mod}`) + (mod >= 6 ? 0.5 : 0);
  if (rack === HOT_RACK) { const d = Math.abs(mod - HOT_MOD); return d === 0 ? live : Math.max(base, live - 6.5 - 3.6 * d); }
  if (Math.abs(rack - HOT_RACK) === 1 && mod === HOT_MOD) return base + 1.6;
  return base;
}
/** Cell temperature in rack R08 (°C). */
function cellTemp(mod, k, live) {
  const mb = 30.2 + 1.6 * R(`ct${mod}-${k}`);
  if (mod !== HOT_MOD) { if (Math.abs(mod - HOT_MOD) !== 1) return mb; const d = k - HOT_CELL; return mb + Math.max(0, live - 12 - mb) * Math.exp(-(d * d) / 18); }
  const d = k - HOT_CELL; return mb + (live - mb) * Math.exp(-(d * d) / 14);
}
/** Cell voltage at 0.5 C discharge in rack R08 (V). */
function cellV(mod, k) {
  const v = 3.212 + 0.012 * (R(`cv${mod}-${k}`) - 0.5);
  if (mod === HOT_MOD) { const d = k - HOT_CELL; return v - 0.092 * Math.exp(-(d * d) / 2.5); }
  return v;
}
const rackSoc = (r, soc) => soc + (r === HOT_RACK ? -2.1 : 0) + 1.4 * (R(`rs${r}`) - 0.5);
const tCol = v => ironbow((v - 26) / 26);

/* ---------------- site plan ---------------- */
function Container({ a, x, y, w = 29, h = 104 }) {
  const m = useMimic(); const st = m.assetState(a); const soc = m.read(a, 'soc').v ?? 50; const tm = m.read(a, 't_max'); const pl = m.read(a, 'p_lim').v ?? 100;
  const fh = (h - 30) * Math.max(0, Math.min(1, soc / 100));
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="3" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
    <rect x={x + 4} y={y + h - 26 - fh} width={w - 8} height={fh} rx="2" style={{ fill: 'var(--brand)', opacity: 0.22 }} />
    <text x={x + w / 2} y={y + 12} textAnchor="middle" style={T(8.6, 700)}>{a}</text>
    <text x={x + w / 2} y={y + h - 14} textAnchor="middle" style={{ ...T(8.6, 700, stCol(tm.st)), ...NUM }}>{nf(tm.v, 0)}°</text>
    <text x={x + w / 2} y={y + h - 4} textAnchor="middle" style={{ ...T(7.8, 400, MUT), ...NUM }}>{pl < 99 ? `${nf(pl, 0)}%P` : `${nf(soc, 0)}%`}</text>
  </g>;
}
function PcsBox({ a, x, y }) {
  const m = useMimic(); const st = m.assetState(a); const p = m.read(a, 'p_avail');
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={18} height={44} rx="3" style={{ fill: st === 'good' ? 'var(--m-eq-2)' : st === 'bad' ? BAD : WARN, stroke: stc(st) }} />
    <text x={x + 9} y={y + 26} textAnchor="middle" style={T(7.6, 700, st === 'good' ? 'var(--m-text)' : '#fff')}>{a.slice(4)}</text>
    <text x={x + 9} y={y + 58} textAnchor="middle" style={{ ...T(8.4, 650, stCol(p.st)), ...NUM }}>{nf(p.v, 1)}</text>
  </g>;
}
function Block({ b, n0, x, y }) {
  const m = useMimic(); const ids = CIDS.slice(n0 - 1, n0 + 9);
  const bad = ids.filter(a => m.assetState(a) !== 'good').length;
  return <g>
    <rect x={x} y={y} width={452} height={196} rx="8" style={{ fill: 'var(--m-eq-2)', fillOpacity: 0.35, stroke: 'var(--m-eq-3)' }} />
    <text x={x + 12} y={y + 18} style={T(11.5, 700)}>Block {b}</text>
    <text x={x + 62} y={y + 18} style={T(10, 400, MUT)}>{ids[0]} to {ids[9]} · {pcsOf(n0)} to {pcsOf(n0 + 9)} · 25 MW / 50 MWh</text>
    <text x={x + 440} y={y + 18} textAnchor="end" style={T(10, 650, bad ? WARN_T : MUT)}>{bad ? `${bad} to watch` : 'all normal'}</text>
    {[0, 1, 2, 3, 4].map(p => { const px = x + 14 + p * 88;
      return <g key={p}><Container a={ids[2 * p]} x={px} y={y + 30} /><PcsBox a={pcsOf(n0 + 2 * p)} x={px + 31} y={y + 60} /><Container a={ids[2 * p + 1]} x={px + 51} y={y + 30} />
        <line x1={px + 40} x2={px + 40} y1={y + 136} y2={y + 186} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} /></g>; })}
    <line x1={x + 54} x2={x + 406} y1={y + 186} y2={y + 186} style={{ stroke: 'var(--m-edge)', strokeWidth: 2 }} />
    <text x={x + 440} y={y + 182} textAnchor="end" style={T(9, 400, MUT)}>33 kV feeder</text>
  </g>;
}
function SiteView({ c }) {
  const m = useMimic();
  const watch = CIDS.concat(Array.from({ length: 20 }, (_, i) => `PCS-${two(i + 1)}`)).filter(a => m.assetState(a) !== 'good')
    .map(a => { const tags = c.demo.classes[c.db.assetById[a].cls].tags.map(t => t[0]); const worst = tags.map(t => [t, m.read(a, t)]).filter(([, r]) => r.st !== 'good').sort((p, q) => (q[1].st === 'bad') - (p[1].st === 'bad'))[0];
      return { a, st: m.assetState(a), t: worst }; }).sort((p, q) => (q.st === 'bad') - (p.st === 'bad'));
  return <g>
    <Title x={16} y={28}>Bhadla BESS · 40 containers, 20 PCS skids and the 220 kV connection, live</Title>
    <Block b="A" n0={1} x={12} y={40} /><Block b="B" n0={11} x={476} y={40} />
    <Block b="C" n0={21} x={12} y={244} /><Block b="D" n0={31} x={476} y={244} />
    <text x={16} y={456} style={T(9.5, 400, MUT)}>Each container: ID, hottest cell °C and SoC (or power limit when derated). PCS: skid number and available MW. Click any box for its values.</text>
    {/* grid connection strip */}
    <rect x={12} y={466} width={916} height={112} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={486} className="m-zone-l">33 KV COLLECTION · 220 KV POOLING · AUXILIARIES</text>
    {(() => { const r = m.read('MVS-01', 'kv'); return <g onClick={() => m.select('MVS-01')} style={{ cursor: 'pointer' }}>
      <line x1={30} x2={560} y1={530} y2={530} style={{ stroke: 'var(--m-text)', strokeWidth: 3 }} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <line key={i} x1={50 + i * 60} x2={50 + i * 60} y1={500} y2={530} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.4 }} />)}
      <text x={30} y={552} style={T(10, 650)}>MVS-01 · 33 kV bus</text><text x={30} y={566} style={{ ...T(10, 400, MUT), ...NUM }}>{nf(r.v, 1)} kV · 8 feeders from the blocks</text></g>; })()}
    {['PTR-01', 'PTR-02'].map((a, i) => { const st = m.assetState(a); const ld = m.read(a, 'load');
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><line x1={590 + i * 90} x2={590 + i * 90} y1={530} y2={514} style={{ stroke: 'var(--m-text)', strokeWidth: 2 }} />
        <line x1={560} x2={680} y1={530} y2={530} style={{ stroke: 'var(--m-text)', strokeWidth: 3 }} />
        <Transformer x={590 + i * 90} y={510} r={11} /><text x={605 + i * 90} y={512} style={T(9.5, 700, st === 'good' ? 'var(--m-text)' : stCol(st))}>{a}</text>
        <text x={605 + i * 90} y={524} style={{ ...T(9, 400, MUT), ...NUM }}>{nf(ld.v, 0)} %</text></g>; })}
    {(() => { const mw = m.read('POI-01', 'mw'); const f = m.read('POI-01', 'freq');
      return <g onClick={() => m.select('POI-01')} style={{ cursor: 'pointer' }}><line x1={580} x2={770} y1={492} y2={492} style={{ stroke: 'var(--m-text)', strokeWidth: 3 }} /><line x1={590} x2={590} y1={492} y2={500} style={{ stroke: 'var(--m-text)', strokeWidth: 2 }} /><line x1={680} x2={680} y1={492} y2={500} style={{ stroke: 'var(--m-text)', strokeWidth: 2 }} />
        <text x={774} y={490} style={T(9.5, 700)}>220 kV POI</text>
        <text x={704} y={552} style={{ ...T(15, 700, stCol(mw.st)), ...NUM }}>{nf(mw.v, 1)}<tspan style={T(10, 400, MUT)}> MW {mw.v < 0 ? 'charging' : 'export'}</tspan></text>
        <text x={704} y={568} style={{ ...T(10, 400, MUT), ...NUM }}>{nf(f.v, 2)} Hz</text></g>; })()}
    {[['AUX-01', 'kw', 'Aux', 0], ['MET-01', 'amb', 'Ambient', 0], ['FIRE-01', 'agent', 'Fire armed', 0]].map(([a, t, l, d], i) => { const r = m.read(a, t);
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><rect x={830} y={494 + i * 27} width={88} height={23} rx="4" style={{ fill: 'var(--bg)', stroke: stc(m.assetState(a)) }} />
        <text x={836} y={509 + i * 27} style={T(8.8, 400, MUT)}>{l}</text><text x={912} y={509 + i * 27} textAnchor="end" style={{ ...T(9.5, 700, stCol(r.st)), ...NUM }}>{nf(r.v, d)}</text></g>; })}
    <EventCard c={c} a="PPC-01" x={12} y={590} w={916} h={156} n={150} />
    <Panel x={942} y={40} w={326} h={196} title="Plant now" />
    {[['PPC-01', 'sched', 'SLDC schedule', 'this block'], ['POI-01', 'mw', 'At the POI', 'export +, import −'], ['PPC-01', 'avail_mw', 'Declared available', 'contract 100 MW'], ['PPC-01', 'soc_fleet', 'Fleet SoC', '200 MWh rated']].map(([a, t, l, s], i) =>
      <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={66 + Math.floor(i / 2) * 82} w={150} h={72} label={l} sub={s} />)}
    <Panel x={942} y={246} w={326} h={262} title="Assets to watch" sub="worst first" />
    {watch.slice(0, 7).map((w, i) => { const y = 286 + i * 30; const r = w.t?.[1];
      return <g key={w.a} onClick={() => m.select(w.a)} style={{ cursor: 'pointer' }}><circle cx={958} cy={y - 4} r="4.5" style={{ fill: w.st === 'bad' ? BAD : WARN }} />
        <text x={970} y={y} style={T(11, 700)}>{w.a}</text>
        <text x={1030} y={y} style={T(10.3, 400, MUT)}>{short(r?.def?.name || '', 26)}</text>
        <text x={1256} y={y} textAnchor="end" style={{ ...T(10.5, 700, stCol(r?.st)), ...NUM }}>{nf(r?.v, Math.abs(r?.v) >= 100 ? 0 : 1)} {r?.unit}</text></g>; })}
    {watch.length === 0 && <text x={956} y={290} style={T(11, 400, MUT)}>All containers and skids are normal.</text>}
    <Panel x={942} y={518} w={326} h={228} title="Blocks" sub="available MW · SoC · hottest cell" />
    {[['A', 1], ['B', 11], ['C', 21], ['D', 31]].map(([b, n0], i) => { const ids = CIDS.slice(n0 - 1, n0 + 9); const y = 562 + i * 46;
      const mw = ids.reduce((s, a) => s + 2.5 * (m.read(a, 'p_lim').v ?? 100) / 100, 0) - Array.from({ length: 5 }, (_, k) => 5 - (m.read(pcsOf(n0 + 2 * k), 'p_avail').v ?? 5)).reduce((p, q) => p + Math.max(0, q), 0);
      const soc = ids.reduce((s, a) => s + (m.read(a, 'soc').v ?? 0), 0) / 10; const hot = Math.max(...ids.map(a => m.read(a, 't_max').v ?? 0));
      return <g key={b}><text x={956} y={y} style={T(11.5, 700)}>Block {b}</text>
        <text x={1050} y={y} textAnchor="end" style={{ ...T(11.5, 700, mw < 24.5 ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(mw, 1)}</text><text x={1054} y={y} style={T(9.5, 400, MUT)}>MW</text>
        <text x={1150} y={y} textAnchor="end" style={{ ...T(11.5, 650), ...NUM }}>{nf(soc, 0)} %</text>
        <text x={1256} y={y} textAnchor="end" style={{ ...T(11.5, 700, hot > 45 ? BAD : hot > 40 ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(hot, 1)} °C</text>
        <HBar x={956} y={y + 10} w={300} h={6} f={mw / 25} col={mw < 24.5 ? WARN : 'var(--brand)'} /></g>; })}
  </g>;
}
const BessSite = ({ c }) => <Mimic c={c} w={1280} h={760} note="BMS, PCS, PPC and ABT meter values; invented company, demo data"><SiteView c={c} /></Mimic>;

/* ---------------- container C-24 ---------------- */
function ContainerView({ c }) {
  const m = useMimic(); const live = m.read('C-24', 't_max').v ?? 47; const soc = m.read('C-24', 'soc').v ?? 60;
  const X0 = 60, Y0 = 92, RW = 62, MH = 24;
  const rackMax = Array.from({ length: 12 }, (_, r) => Math.max(...Array.from({ length: 8 }, (_, k) => modTemp(r + 1, k + 1, live))));
  return <g>
    <Title x={16} y={28}>Container C-24 · 12 racks × 8 modules, hottest cell of each module from the BMS, HVAC and fire detection</Title>
    <rect x={12} y={40} width={876} height={330} rx="8" style={{ fill: '#141820' }} />
    <text x={26} y={62} style={T(10.5, 700, '#c9d1da', { letterSpacing: '.07em' })}>C-24 · BMS VIEW · HOTTEST CELL PER MODULE</text>
    <text x={874} y={62} textAnchor="end" style={{ ...T(10, 400, '#8b96a3'), ...MONO }}>4,992 cells · 314 Ah LFP · 1,331 V per rack</text>
    {/* HVAC units at both ends */}
    {[0, 1].map(i => { const x = i ? X0 + 12 * RW + 6 : 22; const ok = true;
      return <g key={i} onClick={() => m.select('C-24')} style={{ cursor: 'pointer' }}><rect x={x} y={Y0} width={30} height={8 * MH} rx="3" style={{ fill: '#232a35', stroke: ok ? '#3ddc84' : '#ff5a5f' }} />
        <text x={x + 15} y={Y0 + 4 * MH} textAnchor="middle" transform={`rotate(-90 ${x + 15} ${Y0 + 4 * MH})`} style={T(9, 700, '#c9d1da')}>HVAC {i + 1}</text></g>; })}
    {Array.from({ length: 12 }, (_, r) => { const x = X0 + r * RW; const hot = r + 1 === HOT_RACK;
      return <g key={r} onClick={() => m.select('C-24')} style={{ cursor: 'pointer' }}>
        <text x={x + RW / 2} y={Y0 - 8} textAnchor="middle" style={{ ...T(9.5, 700, hot ? '#ff5a5f' : '#c9d1da'), ...MONO }}>R{two(r + 1)}</text>
        {Array.from({ length: 8 }, (_, k) => { const t = modTemp(r + 1, k + 1, live); const y = Y0 + k * MH;
          return <g key={k}><rect x={x + 3} y={y + 1} width={RW - 6} height={MH - 2} rx="2" style={{ fill: tCol(t) }} />
            <text x={x + RW / 2} y={y + 15} textAnchor="middle" style={{ ...T(8.5, 600, t > 40 ? '#141820' : '#e8edf2'), ...MONO }}>{nf(t, 1)}</text></g>; })}
        {hot && <rect x={x} y={Y0 - 2} width={RW} height={8 * MH + 4} rx="3" style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 2 }} />}
        <rect x={x + 6} y={Y0 + 8 * MH + 10} width={RW - 12} height={7} rx="3" style={{ fill: '#2a313c' }} />
        <rect x={x + 6} y={Y0 + 8 * MH + 10} width={(RW - 12) * rackSoc(r + 1, soc) / 100} height={7} rx="3" style={{ fill: '#4f8ef7' }} />
        <text x={x + RW / 2} y={Y0 + 8 * MH + 30} textAnchor="middle" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>{nf(rackSoc(r + 1, soc), 0)} % SoC</text>
        <text x={x + RW / 2} y={Y0 + 8 * MH + 43} textAnchor="middle" style={{ ...T(8.5, 700, hot ? '#ffb020' : '#3ddc84'), ...MONO }}>{hot ? 'TO ISOLATE' : 'closed'}</text></g>; })}
    {['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map((l, k) => <text key={l} x={X0 + 12 * RW + 44} y={Y0 + k * MH + 15} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>{l}</text>)}
    <defs><linearGradient id="bs-ib" x1="0" x2="1">{[0, 0.25, 0.5, 0.75, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
    <rect x={X0} y={352} width={200} height={8} rx="2" style={{ fill: 'url(#bs-ib)' }} />
    <text x={X0 - 4} y={360} textAnchor="end" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>26</text><text x={X0 + 204} y={360} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>52 °C</text>
    <text x={874} y={360} textAnchor="end" style={T(9.5, 400, '#8b96a3')}>contactor state from the rack BMS · R08 to be opened by the approved action</text>

    <Panel x={12} y={382} w={876} h={196} title="Hottest cell by rack" sub="°C · now · warning 40 °C, BMS cut-off 55 °C" />
    {[30, 40, 50].map(v => { const y = 560 - (v - 24) * 5; return <g key={v}><line x1={60} x2={872} y1={y} y2={y} style={{ stroke: 'var(--m-eq-2)' }} /><text x={54} y={y + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v}</text></g>; })}
    {rackMax.map((t, r) => { const x = 84 + r * 66; const h = (t - 24) * 5; const st = t > 45 ? BAD : t > 40 ? WARN : 'var(--brand)';
      return <g key={r}><rect x={x} y={560 - h} width={34} height={h} rx="2" style={{ fill: st }} /><text x={x + 17} y={556 - h} textAnchor="middle" style={{ ...T(9.5, 650), ...NUM }}>{nf(t, 1)}</text>
        <text x={x + 17} y={574} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>R{two(r + 1)}</text></g>; })}

    <Panel x={900} y={40} w={368} h={252} title="C-24 · live" />
    <LiveTile a="C-24" t="t_max" x={912} y={66} w={168} h={62} label="Hottest cell" sub="R08 · M5 · cell 37" />
    <LiveTile a="C-24" t="t_spread" x={1088} y={66} w={168} h={62} label="Cell temperature spread" sub="limit 8 °C" />
    <LiveTile a="C-24" t="v_spread" x={912} y={136} w={168} h={62} label="Cell voltage spread" sub="limit 60 mV" />
    <LiveTile a="C-24" t="offgas" x={1088} y={136} w={168} h={62} label="Off-gas H₂" sub="alarm 25 ppm" />
    <text x={912} y={222} style={T(10, 700, MUT)}>HOTTEST CELL · 24 H</text>
    <MiniTrend a="C-24" t="t_max" x={912} y={228} w={344} h={52} />
    <Panel x={900} y={302} w={368} h={276} title="What the agent sees" />
    {[['Rack R08', `hottest cell ${nf(live, 1)} °C, others 31–34 °C`], ['Module M5, cell 37', '92 mV low at 0.5 C, resistance +42 %'], ['Trend', '+0.9 °C more on each cycle'], ['Off-gas and HVAC', '0 ppm H₂ · both HVAC units normal'], ['Limits', 'early warning 8 °C spread · cut-off 55 °C'], ['Action', 'Open R08, run at 25 %, swap M5 in 48 h']].map(([k, v], i) =>
      <g key={k}><text x={912} y={340 + i * 38} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={912} y={355 + i * 38} style={T(11, i === 5 ? 650 : 400, i === 5 ? BAD : 'var(--m-text)')}>{v}</text></g>)}
    <EventCard c={c} a="C-24" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
const ContainerDetail = ({ c }) => <Mimic c={c} w={1280} h={760} note="rack BMS reports every cell each second; the board shows the hottest cell of each module"><ContainerView c={c} /></Mimic>;

/* ---------------- rack R08 cells ---------------- */
function RackView({ c }) {
  const m = useMimic(); const live = m.read('C-24', 't_max').v ?? 47;
  const X0 = 60, CW = 15.6, RH = 26, Y0 = 82;
  const mods = Array.from({ length: 8 }, (_, k) => { const ts = Array.from({ length: 52 }, (_, j) => cellTemp(k + 1, j + 1, live)); const vs = Array.from({ length: 52 }, (_, j) => cellV(k + 1, j + 1));
    return { k: k + 1, tmax: Math.max(...ts), vmin: Math.min(...vs), dv: (Math.max(...vs) - Math.min(...vs)) * 1000, ri: k + 1 === HOT_MOD ? 0.42 : 0.03 + 0.05 * R(`ri${k}`) }; });
  const vAll = mods.flatMap(md => Array.from({ length: 52 }, (_, j) => cellV(md.k, j + 1)));
  const vy = v => 548 - (v - 3.1) * 1100;
  return <g>
    <Title x={16} y={28}>Rack R08 of C-24 · all 416 cells: temperature now and voltage at 0.5 C discharge</Title>
    <rect x={12} y={40} width={876} height={270} rx="8" style={{ fill: '#141820' }} />
    <text x={26} y={62} style={T(10.5, 700, '#c9d1da', { letterSpacing: '.07em' })}>CELL TEMPERATURE · 8 MODULES × 52 CELLS</text>
    <text x={874} y={62} textAnchor="end" style={{ ...T(10, 400, '#8b96a3'), ...MONO }}>1P52S per module · 416S per rack</text>
    {mods.map(md => <g key={md.k}><text x={48} y={Y0 + (md.k - 1) * RH + 17} textAnchor="end" style={{ ...T(9, 700, md.k === HOT_MOD ? '#ff5a5f' : '#c9d1da'), ...MONO }}>M{md.k}</text>
      {Array.from({ length: 52 }, (_, j) => { const t = cellTemp(md.k, j + 1, live);
        return <rect key={j} x={X0 + j * CW + 0.6} y={Y0 + (md.k - 1) * RH + 1} width={CW - 1.2} height={RH - 2} rx="1.5" style={{ fill: tCol(t) }} />; })}</g>)}
    <rect x={X0 + (HOT_CELL - 1) * CW - 1} y={Y0 + (HOT_MOD - 1) * RH - 1} width={CW + 2} height={RH + 2} rx="2" style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 2 }} />
    <text x={X0 + (HOT_CELL - 1) * CW + CW / 2} y={Y0 + 8 * RH + 16} textAnchor="middle" style={{ ...T(9, 700, '#ff5a5f'), ...MONO }}>cell 37 · {nf(live, 1)} °C</text>
    {[1, 10, 20, 30, 40, 52].map(n => <text key={n} x={X0 + (n - 1) * CW + CW / 2} y={Y0 - 6} textAnchor="middle" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>{n}</text>)}
    <rect x={X0} y={292} width={180} height={8} rx="2" style={{ fill: 'url(#bs-ib2)' }} /><defs><linearGradient id="bs-ib2" x1="0" x2="1">{[0, 0.5, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
    <text x={X0 - 4} y={300} textAnchor="end" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>26</text><text x={X0 + 184} y={300} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>52 °C</text>

    <Panel x={12} y={322} w={876} h={256} title="Cell voltage at 0.5 C discharge" sub="V · 416 cells in series order · last discharge" />
    {[3.15, 3.2, 3.25].map(v => <g key={v}><line x1={60} x2={872} y1={vy(v)} y2={vy(v)} style={{ stroke: 'var(--m-eq-2)' }} /><text x={54} y={vy(v) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v.toFixed(2)}</text></g>)}
    {vAll.map((v, i) => { const low = v < 3.17; return <circle key={i} cx={64 + i * 1.95} cy={vy(v)} r={low ? 3.4 : 1.5} style={{ fill: low ? BAD : 'var(--brand)', opacity: low ? 1 : 0.7 }} />; })}
    {mods.map(md => <g key={md.k}><line x1={64 + (md.k - 1) * 52 * 1.95} x2={64 + (md.k - 1) * 52 * 1.95} y1={350} y2={556} style={{ stroke: 'var(--m-eq-2)', strokeDasharray: '3 3' }} /><text x={64 + (md.k - 0.5) * 52 * 1.95} y={572} textAnchor="middle" style={{ ...T(9, md.k === HOT_MOD ? 700 : 400, md.k === HOT_MOD ? BAD : MUT), ...NUM }}>M{md.k}</text></g>)}
    <text x={64 + ((HOT_MOD - 1) * 52 + HOT_CELL) * 1.95 + 8} y={vy(3.12) + 4} style={T(9.5, 650, BAD)}>cell 37 · 3.12 V (−92 mV)</text>

    <Panel x={900} y={40} w={368} h={302} title="Modules of rack R08" sub="now" />
    <text x={912} y={80} style={T(9.5, 700, MUT)}>MODULE</text><text x={996} y={80} textAnchor="end" style={T(9.5, 700, MUT)}>MAX °C</text><text x={1076} y={80} textAnchor="end" style={T(9.5, 700, MUT)}>MIN V</text><text x={1160} y={80} textAnchor="end" style={T(9.5, 700, MUT)}>ΔV mV</text><text x={1252} y={80} textAnchor="end" style={T(9.5, 700, MUT)}>Ri vs avg</text>
    {mods.map((md, i) => { const y = 104 + i * 29; const hot = md.k === HOT_MOD;
      return <g key={md.k}>{hot && <rect x={906} y={y - 16} width={356} height={24} rx="4" style={{ fill: 'var(--bad-soft)' }} />}
        <text x={912} y={y} style={T(11, 700, hot ? BAD : 'var(--m-text)')}>M{md.k}</text>
        <text x={996} y={y} textAnchor="end" style={{ ...T(11, 650, md.tmax > 40 ? BAD : 'var(--m-text)'), ...NUM }}>{nf(md.tmax, 1)}</text>
        <text x={1076} y={y} textAnchor="end" style={{ ...T(11, 400), ...NUM }}>{md.vmin.toFixed(3)}</text>
        <text x={1160} y={y} textAnchor="end" style={{ ...T(11, 400, md.dv > 60 ? BAD : 'var(--m-text)'), ...NUM }}>{nf(md.dv, 0)}</text>
        <text x={1252} y={y} textAnchor="end" style={{ ...T(11, 650, hot ? BAD : 'var(--m-text)'), ...NUM }}>+{nf(md.ri * 100, 0)} %</text></g>; })}
    <Panel x={900} y={352} w={368} h={226} title="Early warning rule" />
    {['Spread above 8 °C in a rack, or', 'a cell warming 1 °C more each cycle, or', 'a cell 60 mV below its module at 0.5 C', '→ isolate the rack and change the module.', '', 'All three are true for M5 cell 37.', 'Off-gas: 0 ppm H₂ · no venting.'].map((l, i) =>
      <text key={i} x={912} y={390 + i * 24} style={T(11, i === 3 || i === 5 ? 650 : 400, i === 5 ? BAD : 'var(--m-text)')}>{l}</text>)}
    <EventCard c={c} a="C-24" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
const RackCells = ({ c }) => <Mimic c={c} w={1280} h={760} note="cell values from the rack BMS; resistance estimated from voltage sag at each current step"><RackView c={c} /></Mimic>;

/* ---------------- grids of all 40 containers: thermal and HVAC, fire safety ---------------- */
function makeGrid(spec) {
  function Body({ c }) {
    const m = useMimic();
    const X0 = 16, Y0 = 48, CWD = 90.6, CH = 120;
    return <g>
      <Title x={16} y={28}>{spec.title}</Title>
      {CIDS.map((a, i) => { const x = X0 + (i % 10) * CWD, y = Y0 + Math.floor(i / 10) * (CH + 10); const st = m.assetState(a);
        const main = m.read(a, spec.main[0]);
        return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }} role="button">
          <rect x={x} y={y} width={CWD - 6} height={CH} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
          <text x={x + 8} y={y + 16} style={T(10.5, 700)}>{a}</text>
          <text x={x + CWD - 14} y={y + 16} textAnchor="end" style={T(8.5, 400, MUT)}>{pcsOf(i + 1).slice(4)}</text>
          <text x={x + 8} y={y + 42} style={{ ...T(17, 700, stCol(main.st)), ...NUM }}>{nf(main.v, spec.main[1])}<tspan style={T(9, 400, MUT)}> {main.unit}</tspan></text>
          <text x={x + 8} y={y + 54} style={T(8.5, 400, MUT)}>{spec.main[2]}</text>
          {spec.rows.map(([t, l, d], k) => { const r = m.read(a, t); return <g key={t}><text x={x + 8} y={y + 72 + k * 15} style={T(8.8, 400, MUT)}>{l}</text>
            <text x={x + CWD - 14} y={y + 72 + k * 15} textAnchor="end" style={{ ...T(9.2, 700, stCol(r.st)), ...NUM }}>{nf(r.v, d)}</text></g>; })}
        </g>; })}
      <Panel x={942} y={44} w={326} h={196} title={spec.sideTitle} />
      {spec.tiles.map(([a, t, l, s], i) => <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={70 + Math.floor(i / 2) * 82} w={150} h={72} label={l} sub={s} />)}
      <EventCard c={c} a={spec.event} x={942} y={250} w={326} h={300} n={46} />
      <Panel x={942} y={560} w={326} h={186} title="How to read" />
      <Para x={954} y={596} text={spec.how} n={50} lh={14} size={10.6} max={10} />
    </g>;
  }
  return ({ c }) => <Mimic c={c} w={1280} h={580 + 166} note={spec.note}><Body c={c} /></Mimic>;
}
const ThermalHvac = makeGrid({ title: 'Container thermal and HVAC · all 40 containers: air, HVAC power and hottest cell', note: 'HVAC controllers over Modbus; ambient and dust from the weather station',
  main: ['air', 1, 'container air'], rows: [['t_max', 'Cell max °C', 1], ['hvac_kw', 'HVAC kW', 1], ['p_lim', 'P limit %', 0]],
  sideTitle: 'Weather and HVAC', tiles: [['MET-01', 'amb', 'Ambient', 'design 45 °C'], ['MET-01', 'dust', 'Dust PM10', 'storm above 600'], ['AUX-01', 'hvac_kw', 'HVAC, all containers', 'kW'], ['A-09', 'air', 'A-09 air', 'limit 30 °C']], event: 'A-09',
  how: 'Each tile is one container: big number is the air temperature, then the hottest cell, the HVAC power and the power limit. A tile with low HVAC power and rising air means a tripped compressor. Pre-cool to 23 °C before the evening block on hot days.' });
const FireSafety = makeGrid({ title: 'Container fire safety · off-gas, cell spread and suppression in all 40 containers', note: 'fire panels and off-gas detectors over Modbus; detector faults from the central panel',
  main: ['offgas', 0, 'off-gas H₂ ppm'], rows: [['t_spread', 'Spread °C', 1], ['v_spread', 'ΔV mV', 0], ['t_max', 'Cell max °C', 1]],
  sideTitle: 'Fire system', tiles: [['FIRE-01', 'agent', 'Suppression armed', 'of 40 containers'], ['FIRE-01', 'prealarm', 'Pre-alarms 24 h', 'off-gas or smoke'], ['FIRE-01', 'faults', 'Detector faults', 'now'], ['C-24', 't_spread', 'C-24 cell spread', 'warning 8 °C']], event: 'C-24',
  how: 'Off-gas (H₂) is the first sign that a cell vents, minutes before smoke. Cell temperature and voltage spread come hours or days earlier: that is the early warning the agent uses. At 25 ppm the container stops, ventilation starts and the area is cleared to 15 m.' });

/* ---------------- power path ---------------- */
const PowerPath = makeFlow({ title: 'Power path · containers to PCS, 33 kV collection, power transformers and the 220 kV POI', note: 'PCS and PPC values over Modbus and IEC 104; ABT meter at the POI',
  zones: [
    { label: 'BLOCK C · CONTAINERS AND PCS SKIDS (C-21 TO C-24 SHOWN)', x: 12, y: 44, w: 916, h: 220, link: 'power', units: [{ a: 'C-21', kind: 'cell', label: 'Container C-21', vals: [['soc', 'SoC'], ['t_max', 'Hottest cell']] },
      { a: 'PCS-11', kind: 'PCS', label: 'PCS-11', vals: [['p_avail', 'Available'], ['igbt', 'IGBT']] }, { a: 'C-24', kind: 'cell', label: 'Container C-24', vals: [['t_max', 'Hottest cell'], ['p_lim', 'Power limit']] },
      { a: 'PCS-12', kind: 'PCS', label: 'PCS-12', vals: [['p_avail', 'Available'], ['igbt', 'IGBT']] }] },
    { label: '33 KV COLLECTION AND 220 KV POOLING', x: 12, y: 276, w: 916, h: 220, link: 'hv', units: [{ a: 'MVS-01', kind: '33 kV', label: '33 kV switchboard', vals: [['kv', 'Bus'], ['feeders', 'Feeders']] },
      { a: 'PTR-01', kind: 'transformer', label: 'PTR-01 63 MVA', vals: [['load', 'Loading'], ['oil', 'Top oil']] }, { a: 'PTR-02', kind: 'transformer', label: 'PTR-02 63 MVA', vals: [['load', 'Loading'], ['oil', 'Top oil']] },
      { a: 'POI-01', kind: 'ABT meter', label: '220 kV POI', vals: [['mw', 'Active power'], ['freq', 'Frequency']] }] },
    { label: 'CONTROL AND AUXILIARIES', x: 12, y: 508, w: 916, h: 220, link: false, units: [{ a: 'PPC-01', kind: 'PPC', label: 'Plant controller', vals: [['sched', 'Schedule'], ['avail_mw', 'Declared']] },
      { a: 'AUX-01', kind: 'transformer', label: 'Aux transformer', vals: [['kw', 'Aux power'], ['hvac_kw', 'HVAC']] }, { a: 'MET-01', kind: 'weather', label: 'Weather station', vals: [['amb', 'Ambient'], ['dust', 'Dust']] },
      { a: 'FIRE-01', kind: 'fire panel', label: 'Central fire panel', vals: [['agent', 'Armed'], ['faults', 'Faults']] }] }],
  side: { title: 'Dispatch now', tiles: [['PPC-01', 'sched', 'SLDC schedule', 'this block'], ['POI-01', 'mw', 'At the POI', 'MW'], ['PPC-01', 'avail_mw', 'Declared available', 'contract 100'], ['PPC-01', 'rte', 'Round trip, 7 days', 'contract 85 %']], event: 'PCS-11', eventH: 250,
    notes: ['Derates add up: declare them to the SLDC 4 blocks ahead or pay DSM.'] } });

/* ---------------- cameras ---------------- */
const YardCams = makeWall({ title: 'BESS yard cameras · container thermal sweep, PCS cabinets, HVAC coils, smoke, transformer and perimeter',
  cams: [
    { id: 'IR-YC-03', a: 'C-24', t: 't_spread', scene: 'thermalGrid', o: { rows: 2, cols: 6, hot: [[1, 3]], warm: [[0, 3]] }, title: 'Thermal sweep · block C containers', loc: 'Mast 3 · pan every 5 min', good: 'Surfaces normal', bad: 'Warm wall', det: ['C-24 wall +6 °C at R08', 'Surfaces normal'], status: r => `C-24 cell spread ${nf(r.v, 1)} °C (BMS) · wall at rack R08 6 °C warmer than R01` },
    { id: 'IR-PCS-11', a: 'PCS-11', t: 'igbt', scene: 'thermalShell', o: { at: 0.35 }, title: 'PCS-11 cabinet thermal', loc: 'Skid 11 · fixed thermal', good: 'Cabinet normal', bad: 'Hot cabinet', det: ['Inverter 2 cabinet hot', 'Cabinet normal'], status: r => `IGBT ${nf(r.v, 0)} °C (derate at 85) · inlet filter grey with dust` },
    { id: 'CAM-HV-A09', a: 'A-09', t: 'air', scene: 'parts', o: { shape: 'block', colour: '#8f8f86' }, title: 'HVAC condenser coil · A-09', loc: 'Block A · coil camera', good: 'Coil clean', bad: 'Coil blocked', det: ['Dust on fins 0.91', 'Coil clean 0.95'], status: r => `Container air ${nf(r.v, 1)} °C · compressor 1 tripped on head pressure` },
    { id: 'CAM-SM-C', a: 'C-24', t: 'offgas', scene: 'smoke', o: { kind: 'fire' }, title: 'Smoke and plume watch · block C', loc: 'Mast 3 · video smoke model', good: 'No smoke', bad: 'Smoke', det: ['Smoke', 'No smoke or vapour'], status: r => `Off-gas at C-24 ${nf(r.v, 0)} ppm · no smoke or vapour seen` },
    { id: 'CAM-PTR-01', a: 'PTR-01', t: 'oil', scene: 'leak', o: { fluid: '#c9a227' }, title: 'Power transformer PTR-01', loc: '220 kV yard', good: 'No oil leak', bad: 'Oil leak', det: ['Oil on plinth', 'Plinth dry'], status: r => `Top oil ${nf(r.v, 0)} °C · plinth and radiators dry` },
    { id: 'CAM-GATE', scene: 'ppe', o: { zone: true }, title: 'Container aisle · people and PPE', loc: 'Block C aisle', good: 'PPE OK', bad: 'Person in zone', det: ['Person near C-24', 'Arc-rated PPE on all'], status: () => 'Technician at C-26 with arc-rated suit · C-24 zone kept clear' },
  ] });
const YardInspection = makeInspect({ title: 'Container wall thermal inspection · block C, every 5 minutes from the mast camera',
  cam: { id: 'IR-YC-03', a: 'C-24', t: 't_spread', scene: 'thermalGrid', o: { rows: 2, cols: 6, hot: [[1, 3]], warm: [[0, 3]] }, title: 'Mast 3 thermal camera', loc: 'Block C · C-21 to C-30', good: 'Surfaces normal', bad: 'Warm wall', det: ['C-24 wall +6 °C at R08', 'Surfaces normal'] },
  tiles: [['C-24', 't_spread', 'C-24 cell spread', 'warning 8 °C'], ['C-24', 't_max', 'C-24 hottest cell', 'cut-off 55 °C'], ['C-24', 'offgas', 'C-24 off-gas', 'alarm 25 ppm'], ['PCS-12', 'cab_air', 'PCS-12 cabinet', 'limit 48 °C']],
  defects: [['Warm container wall', 1, 1], ['Warm PCS cabinet', 2], ['HVAC coil dusty', 3], ['Door seal gap', 1], ['Cable gland hot', 0], ['Smoke or vapour', 0]],
  decision: ['Pass · walls and cabinets normal', 'Watch · C-24 wall warm at rack R08, BMS confirms'],
  stats: [['Sweeps today', ['218', '', 'every 5 min']], ['Walls above +4 °C', ['1', '', 'C-24', 'bad']], ['Coils dusty', ['3', '', 'A-09, A-10, B-17', 'warn']], ['Agreement with BMS', ['96', '%', 'last 90 days']], ['Image to alert', ['4', 's', 'per sweep']]],
  how: ['The mast camera pans across each block every 5 minutes.', 'The model reads wall, door, HVAC coil and cabinet temperatures against their neighbours.', 'A warm wall at a rack position is checked against that rack in the BMS.', 'Two sources agreeing raise the alert to the cell safety agent.'] });

/* ---------------- boards ---------------- */
const istMidnight = now => now - ((now + 5.5 * HOUR) % DAY);
function dayProfile(now) {
  const t0 = istMidnight(now) - DAY;
  return Array.from({ length: 96 }, (_, i) => { const h = i / 4; let s = 0;
    if (h >= 1 && h < 3.5) s = -80; else if (h >= 6 && h < 8) s = 100; else if (h >= 10 && h < 14) s = -55; else if (h >= 19 && h < 21) s = 100;
    let a = s + (s ? 1.2 * (R(`dp${i}`) - 0.5) : 0.4 * (R(`dz${i}`) - 0.5));
    if (h >= 19 && h < 21) a = 100 - 4.5 - (h >= 20.5 ? 4.4 : 0.6) - 0.8 * R(`de${i}`);
    return { t: t0 + i * 15 * 60e3, s, a: Math.round(a * 10) / 10 }; });
}
const boards = makeBoards({
  'dispatch-dsm': now => ({
    tiles: [{ label: 'Schedule compliance, peak blocks', value: '97.1', unit: '%', sub: 'target 99.5 % · month' }, { label: 'Evening block yesterday', value: '93.6', unit: 'MW', sub: 'schedule 100 MW', st: 'bad' }, { label: 'DSM charge yesterday', value: '₹4.6', unit: 'lakh', sub: 'normal ₹0.7 lakh', st: 'bad' }, { label: 'DSM this month', value: '₹21', unit: 'lakh', sub: 'budget ₹6 lakh', st: 'warn' }, { label: 'Declared for tonight', value: '95.5', unit: 'MW', sub: 'revised, after approval' }],
    main: { title: 'SLDC schedule and delivered power, yesterday', sub: 'MW · 96 blocks of 15 min · charge −, discharge +', legend: [['Schedule', 'base', 1], ['Delivered at the POI', 'main', 1]], kind: 'trend', data: dayProfile(now), unit: 'MW', dec: 0, series: [{ key: 's', name: 'Schedule', color: 'base' }, { key: 'a', name: 'Delivered' }] },
    finding: { agent: 'Dispatch & Market Agent', lines: ['In the evening block the plant gave 93.6 MW against 100 MW. Four derates add up to the gap, and none was declared to the SLDC.', 'Declare 95.5 MW for tonight and pre-charge to 94 % SoC. Clear PCS-11 and A-09 tomorrow morning.'], facts: [['Shortfall, evening block', '6.4 % · 12.8 MWh', 'bad'], ['Frequency in the block', '49.94–49.98 Hz'], ['Revised declaration', 'effective 4 blocks later']], actions: ['Declare 95.5 MW', 'Pre-charge to 94 %', 'Fix PCS-11 and A-09'] },
    rows: [[
      { title: 'Shortfall by cause', sub: 'MW · evening block yesterday', kind: 'rows', data: cats(['C-24 at 25 % (hot rack)', 'PCS-11 at 3.6 MW', 'A-09 at 50 % (HVAC)', 'B-13 early stop (SoC spread)', 'Ramp control'], [1.9, 1.4, 1.25, 1.1, 0.8]), unit: 'MW', dec: 2 },
      { title: 'DSM charges by day', sub: '₹ lakh · 30 days · budget ₹0.2 lakh a day', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 0.6, ramp: [0.82, 3.8], noise: 0.25, min: 0, dec: 1 } }, 'dsm'), unit: '₹ lakh', dec: 1 },
      { title: 'Revenue by stream', sub: '% of month revenue', kind: 'rows', data: cats(['Capacity charge (discom)', 'Energy arbitrage', 'Frequency support (SRAS)', 'Reactive support'], [83, 11, 5, 1]), unit: '%' }]],
  }),
  'revenue-rte': now => ({
    tiles: [{ label: 'Revenue per MWh discharged', value: '₹3,620', unit: '', sub: 'target ₹3,850' }, { label: 'Capacity charge', value: '₹3.10', unit: 'crore / month', sub: '₹3.1 lakh per MW-month' }, { label: 'Arbitrage and SRAS', value: '₹0.62', unit: 'crore / month', sub: 'IEX and grid support' }, { label: 'Round-trip efficiency', value: '86.2', unit: '%', sub: 'contract 85 %' }, { label: 'Discharged this month', value: '10,280', unit: 'MWh', sub: 'plan 10,560' }],
    main: { title: 'Revenue per MWh by month', sub: '₹ per MWh discharged', kind: 'chart', data: months(now, { v: { base: 3380, drift: 260, noise: 40, dec: 0 } }, 'rv'), unit: '₹/MWh', dec: 0, yDomain: [3000, 4000], refs: [{ y: 3850, label: 'Target 3,850', color: 'bad' }] },
    finding: { agent: 'Revenue & Compliance Agent', lines: ['Revenue per MWh is up ₹240 since go-live, mostly from more arbitrage blocks and fewer availability cuts.', 'DSM charges this month take ₹21 lakh: the evening shortfall is the largest open loss.'], facts: [['RTE at the meter', '86.2 % · contract 85 %'], ['DSM, month', '₹21 lakh', 'warn'], ['Availability', '97.4 % · contract 95 %']], actions: ['Close the derates', 'Pre-charge before peaks'] },
    rows: [[
      { title: 'Where the energy goes', sub: '% of energy charged · last 30 days', kind: 'rows', data: cats(['Delivered at the meter', 'Battery DC losses', 'PCS, two ways', 'Auxiliary (HVAC first)', 'Transformers', 'Cables'], [86.2, 5.1, 3.2, 2.9, 1.6, 1.0]), unit: '%', dec: 1 },
      { title: 'Round-trip efficiency by week', sub: '% at the meter', kind: 'chart', data: cats(Array.from({ length: 12 }, (_, i) => `W${i + 1}`), [84.6, 84.9, 85.2, 85.4, 85.9, 86.1, 85.8, 86.4, 86.6, 86.3, 86.2, 86.0]), unit: '%', yDomain: [83, 88], refs: [{ y: 85, label: 'Contract 85 %', color: 'bad' }] },
      { title: 'Revenue by stream and month', sub: '₹ crore', kind: 'chart', data: months(now, { cap: { base: 3.1, noise: 0.01, dec: 2 }, arb: { base: 0.42, drift: 0.2, noise: 0.04, dec: 2 } }, 'rs'), unit: '₹ cr', dec: 2, series: [{ key: 'cap', name: 'Capacity' }, { key: 'arb', name: 'Arbitrage and SRAS', color: 'soft' }], legend: [['Capacity', 'main'], ['Arbitrage and SRAS', 'soft']] }]],
  }),
  'cell-health': now => ({
    tiles: [{ label: 'Cell spread, fleet average', value: '5.1', unit: '°C', sub: 'target 4 · was 6.9' }, { label: 'C-24 cell spread', value: '15.6', unit: '°C', sub: 'warning 8 °C', st: 'bad' }, { label: 'C-24 voltage spread', value: '96', unit: 'mV', sub: 'limit 60 mV', st: 'bad' }, { label: 'Containers above 8 °C', value: '1', unit: 'of 40', sub: 'C-24' }, { label: 'Off-gas alarms', value: '0', unit: '', sub: 'last 90 days' }],
    main: { title: 'Cell temperature spread · C-24 against the fleet', sub: '°C · 72 h', legend: [['C-24', 'bad', 1], ['Fleet average', 'base', 1]], kind: 'trend', data: hours(now, 72, { c: { base: 4.8, ramp: [0.58, 10.8], noise: 0.25, cycle: 0.6, dec: 1 }, f: { base: 4.9, noise: 0.2, cycle: 0.5, dec: 1 } }, 'cs'), unit: '°C', dec: 1, refs: [{ y: 8, label: 'Early warning 8 °C', color: 'bad' }], series: [{ key: 'c', name: 'C-24', color: 'bad' }, { key: 'f', name: 'Fleet', color: 'base' }] },
    finding: { agent: 'Cell Safety Agent', lines: ['C-24 rack R08 crosses the early warning: one cell in module M5 heats more on every cycle and sags 92 mV under load.', 'Isolate R08 now and change M5 within 48 hours. No other container is near the limit.'], facts: [['Hottest cell, C-24', '47.8 °C · cut-off 55', 'bad'], ['Rise per cycle', '+0.9 °C'], ['Off-gas', '0 ppm']], actions: ['Open R08 contactor', 'Swap module M5', 'Watch at 1 s'] },
    rows: [[
      { title: 'Cell temperature spread by container', sub: '°C · now', kind: 'chart', data: CIDS.map((a, i) => ({ name: a, v: a === 'C-24' ? 15.6 : a === 'A-09' ? 7.4 : Math.round((3.8 + 1.8 * R(`sp${i}`)) * 10) / 10, st: a === 'C-24' ? 'bad' : a === 'A-09' ? 'warn' : undefined })), colorBy: true, unit: '°C', barSize: 9, refs: [{ y: 8, label: '8 °C', color: 'bad' }] },
      { title: 'BMS alarms by type', sub: 'count · 30 days', kind: 'rows', data: cats(['Cell over-temperature', 'Voltage spread', 'PCS derate', 'Rack SoC imbalance', 'HVAC fault', 'BMS comms loss'], [64, 38, 26, 22, 17, 14]), unit: 'alarms' }],
      [{ title: 'Hottest cell rise per cycle · C-24 racks', sub: '°C above the rack median · last 14 cycles · darker is hotter', kind: 'heat', rows: Array.from({ length: 12 }, (_, i) => `R${two(i + 1)}`), cols: Array.from({ length: 14 }, (_, i) => `C${i + 1}`),
        values: grid(12, 14, { base: 0.5, noise: 0.4, dec: 1, hot: Array.from({ length: 14 }, (_, k) => [7, k, 1 + k * 1.1]).concat([[6, 12, 1.2], [8, 13, 1.4]]), seed: 'hr' }), max: 16, unit: '°C', label: 40 }]],
  }),
  'degradation-warranty': now => ({
    tiles: [{ label: 'Fleet SoH', value: '96.4', unit: '%', sub: '432 equivalent cycles' }, { label: 'Weakest string', value: '91.2', unit: '%', sub: 'D-33 R05 · warranty 94.0 %', st: 'bad' }, { label: 'Fade per 100 cycles', value: '0.58', unit: '%', sub: 'fleet · target 0.50' }, { label: 'Strings below curve', value: '3', unit: 'of 480', sub: 'D-33 R05, B-17 R02, C-28 R11', st: 'warn' }, { label: 'Claim value', value: '₹38', unit: 'lakh', sub: 'D-33 R05 rack replacement' }],
    main: { title: 'SoH against equivalent full cycles', sub: '% · warranty curve, fleet weakest strings and D-33 R05', legend: [['Warranty curve', 'bad', 1], ['Fleet weakest strings', 'main', 1], ['D-33 R05', 'warn', 1]], kind: 'chart',
      data: cats(['0', '50', '100', '150', '200', '250', '300', '350', '400', '432'], { w: [100, 99.2, 98.5, 97.7, 97.0, 96.4, 95.8, 95.2, 94.4, 94.0], f: [100, 99.5, 99.0, 98.5, 97.9, 97.4, 96.9, 96.3, 95.9, 95.6], d: [100, 99.1, 98.2, 97.2, 96.2, 95.2, 94.1, 93.0, 91.8, 91.2] }), unit: '%', dec: 1, yDomain: [90, 100],
      series: [{ key: 'w', name: 'Warranty', color: 'bad', type: 'line' }, { key: 'f', name: 'Fleet weakest', type: 'line' }, { key: 'd', name: 'D-33 R05', color: 'warn', type: 'line' }] },
    finding: { agent: 'Degradation & Warranty Agent', lines: ['D-33 R05 fades twice as fast as the fleet: it sits at the HVAC return and runs 4.2 °C warmer than the other racks.', 'Open the warranty claim with the test data, fit the return-duct baffle and check the same rack position in all containers.'], facts: [['D-33 R05 SoH', '91.2 % · curve 94.0 %', 'bad'], ['R05 average cell', '34.8 °C · container 30.6'], ['End of life at this rate', 'year 6, not year 12']], actions: ['Open warranty claim', 'Fit duct baffle', 'Check R05 in all'] },
    rows: [[
      { title: 'Weakest strings', sub: 'SoH % · capacity test this quarter', kind: 'chart', yDomain: [88, 97], barSize: 18, refs: [{ y: 94, label: 'Curve 94.0', color: 'bad' }], data: cats(['D-33 R05', 'B-17 R02', 'C-28 R11', 'A-04 R05', 'D-36 R05', 'C-24 R08', 'B-15 R05', 'A-07 R12'], [91.2, 93.6, 93.8, 94.4, 94.6, 94.8, 94.9, 95.0]).map(d => ({ ...d, st: d.v < 94 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1 },
      { title: 'Fade against average cell temperature', sub: '% SoH per 100 cycles · by string band', kind: 'chart', data: cats(['< 29 °C', '29–31', '31–33', '33–35', '> 35 °C'], [0.48, 0.55, 0.62, 0.86, 1.12]).map(d => ({ ...d, st: d.v > 0.8 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 2 },
      { title: 'SoH forecast by year', sub: '% · fleet against D-33 R05 · end of life 80 %', kind: 'chart', data: cats(['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7', 'Y8'], { f: [96.4, 93.1, 90.0, 87.2, 84.6, 82.2, 80.6, 79.0], d: [91.2, 87.1, 84.0, 81.9, 80.3, 79.1, 78.0, 77.0] }), unit: '%', dec: 1, yDomain: [75, 100], series: [{ key: 'f', name: 'Fleet', type: 'line' }, { key: 'd', name: 'D-33 R05', color: 'warn', type: 'line' }], refs: [{ y: 80, label: 'End of life 80 %', color: 'bad' }] }]],
  }),
  'availability-pcs': now => ({
    tiles: [{ label: 'Availability, month', value: '97.4', unit: '%', sub: 'contract 95 % · target 98.5' }, { label: 'Available power now', value: '95.5', unit: 'MW', sub: 'of 100 MW', st: 'warn' }, { label: 'PCS-11', value: '3.6', unit: 'MW', sub: 'of 5 MW · IGBT 86 °C', st: 'warn' }, { label: 'Filters due', value: '4', unit: 'skids', sub: 'above 200 Pa' }, { label: 'MTTR, container', value: '6.4', unit: 'h', sub: 'was 11.5 h' }],
    main: { title: 'Available power', sub: 'MW · 7 days', kind: 'trend', data: hours(now, 168, { v: { base: 100, step: [0.88, -1.4], noise: 0.05, dec: 1 } }, 'av').map((d, i, arr) => ({ ...d, v: i >= arr.length - 6 ? 95.5 : d.v })), unit: 'MW', dec: 1, yDomain: [92, 101], refs: [{ y: 100, label: 'Contract 100 MW', color: 'bad' }] },
    finding: { agent: 'PCS & Grid Agent', lines: ['PCS-11 derated to 3.6 MW 20 hours ago: the inlet filter is clogged with dust and fan 2 runs at half speed.', 'Change the filters and the fan in tomorrow’s charging window. Change filters on PCS-03, PCS-14 and PCS-17 too; they are above 200 Pa.'], facts: [['Filter ΔP, PCS-11', '310 Pa · change at 250', 'bad'], ['Fan 2 current', '48 % of fan 1'], ['Dust event 9 days ago', 'PM10 above 900']], actions: ['Change PCS-11 filter and fan', 'Change 3 more filters'] },
    rows: [[
      { title: 'Filter pressure drop by PCS skid', sub: 'Pa · now', kind: 'chart', data: Array.from({ length: 20 }, (_, i) => { const v = i === 10 ? 310 : [2, 13, 16].includes(i) ? 205 + 15 * R(`fd${i}`) : 125 + 55 * R(`fd${i}`); return { name: two(i + 1), v: Math.round(v), st: v > 250 ? 'bad' : v > 200 ? 'warn' : undefined }; }), colorBy: true, unit: 'Pa', dec: 0, barSize: 14, refs: [{ y: 250, label: 'Change 250', color: 'bad' }] },
      { title: 'Availability by block', sub: '% · month', kind: 'chart', data: cats(['Block A', 'Block B', 'Block C', 'Block D'], [98.2, 98.9, 96.4, 99.1]).map(d => ({ ...d, st: d.v < 97 ? 'warn' : undefined })), colorBy: true, unit: '%', yDomain: [94, 100], refs: [{ y: 95, label: 'Contract 95 %', color: 'bad' }] },
      { title: 'Unavailable MWh by cause', sub: 'MWh · month', kind: 'rows', data: cats(['Peak-block derates', 'PCS derates and trips', 'HVAC trips and thermal', 'SoC imbalance', 'SLDC backdown'], [412, 236, 184, 96, 64]), unit: 'MWh' }]],
  }),
  'aux-hvac': now => ({
    tiles: [{ label: 'Auxiliary energy', value: '2.9', unit: '% of throughput', sub: 'target 2.4 · was 3.5' }, { label: 'Aux power now', value: '1.5', unit: 'MW', sub: 'HVAC 71 %' }, { label: 'Ambient, peak today', value: '29', unit: '°C', sub: 'summer peak 47 °C' }, { label: 'Aux cost', value: '₹52', unit: 'lakh / month', sub: 'largest cost line' }, { label: 'Coils due for cleaning', value: '3', unit: 'containers', sub: 'A-09, A-10, B-17', st: 'warn' }],
    main: { title: 'Auxiliary power against ambient', sub: '48 h', legend: [['Aux power, kW', 'main', 1], ['Ambient × 40', 'soft', 1]], kind: 'trend', data: hours(now, 48, { k: { base: 1450, cycle: 260, noise: 30, dec: 0 }, a: { base: 960, cycle: 240, noise: 20, dec: 0 } }, 'ax'), unit: 'kW', dec: 0, series: [{ key: 'k', name: 'Aux power' }, { key: 'a', name: 'Ambient × 40', color: 'soft' }] },
    finding: { agent: 'Thermal & HVAC Agent', lines: ['HVAC takes 71 % of the auxiliary power and follows the ambient. A-09 tripped because its coil was not cleaned on the last round.', 'In summer, pre-cool to 23 °C from 14:00 on days above 40 °C: the cells start the evening 3 °C cooler for 0.4 MWh more HVAC.'], facts: [['A-09 compressor', 'tripped · coil dusty', 'bad'], ['Pre-cool cost', '0.4 MWh a day'], ['Thermal derates avoided', 'about 6 a month']], actions: ['Clean A-09 coil', 'Pre-cool on hot days'] },
    rows: [[
      { title: 'HVAC power by container', sub: 'kW · now', kind: 'chart', data: CIDS.map((a, i) => ({ name: a, v: a === 'A-09' ? 2.1 : Math.round((11 + 6 * R(`hk${i}`)) * 10) / 10, st: a === 'A-09' ? 'bad' : undefined })), colorBy: true, unit: 'kW', barSize: 9 },
      { title: 'Where the auxiliary power goes', sub: '% · month', kind: 'rows', data: cats(['Container HVAC', 'PCS and transformer cooling', 'Control room and offices', 'BMS, fire and controls', 'Lighting and security'], [71, 12, 7, 6, 4]), unit: '%' },
      { title: 'Auxiliary share by month', sub: '% of energy throughput', kind: 'chart', data: months(now, { v: { base: 3.5, drift: -0.6, noise: 0.15, dec: 1, cycle: 0 } }, 'axm'), unit: '%', yDomain: [2, 4.5], refs: [{ y: 2.4, label: 'Target 2.4', color: 'bad' }] }]],
  }),
});

export default {
  'bess-site': BessSite, 'container-detail': ContainerDetail, 'rack-cells': RackCells, 'power-path': PowerPath, 'thermal-hvac': ThermalHvac, 'fire-safety': FireSafety,
  'yard-cameras': YardCams, 'yard-inspection': YardInspection, ...boards,
};
