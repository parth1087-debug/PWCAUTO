/* Smart Airport (Sahyadri Airports, Terminal 1): terminal overview, HVAC plant, HVAC and lighting control, HVAC vibration,
   power (DG, bus ducts, UPS), water, fire and DX units, vertical transport, terminal cameras, the security queue camera and boards. */
import React, { useState } from 'react';
import { Mimic, Title, useMimic, MiniTrend } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, Panel, Tile, LiveTile, EventCard, Btn, Chip, HBar, Para, nf, R, clock, stCol } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, SCENES, Det } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : st === 'off' ? 'var(--m-eq-3)' : GOOD);

/* ---------------- camera scenes for the terminal ---------------- */
const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84';
const scol = s => (s.bad ? C_BAD : s.warn ? C_WARN : C_OK);
const cam = (size, fill = '#e8edf2', weight = 600) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono)' });
/* bags on a baggage belt, each counted; o.jam piles bags at the merge */
SCENES.bags = s => {
  const cols = ['#2f4f6f', '#8b2d2d', '#3d3d3d', '#5b6f3a', '#6b4f8a', '#b07a2a'];
  const bags = Array.from({ length: 7 }, (_, i) => ({ x: 18 + i * 44 + R(`bx${i}`) * 6, y: 86 + R(`by${i}`) * 14, w: 30 + R(`bw${i}`) * 10, h: 20 + R(`bh${i}`) * 8, c: cols[i % cols.length] }));
  const jam = s.on && s.o.jam;
  return <g><rect width="320" height="180" fill="#2a2f35" /><rect x="0" y="76" width="320" height="56" fill="#1b1e22" />
    {Array.from({ length: 16 }).map((_, i) => <line key={i} x1={i * 20} y1="76" x2={i * 20} y2="132" stroke="#2c3238" />)}
    {jam && <path d="M232 76 L320 40 L320 76 Z" fill="#3a4148" />}
    {bags.map((b, i) => { const piled = jam && i >= 5; return <g key={i} transform={piled ? `rotate(${i === 5 ? -18 : 12} ${b.x} ${b.y})` : undefined}>
      <rect x={b.x} y={piled ? b.y - 24 + (i - 5) * 18 : b.y} width={b.w} height={b.h} rx="4" fill={b.c} /><rect x={b.x + b.w / 2 - 5} y={(piled ? b.y - 24 + (i - 5) * 18 : b.y) - 4} width="10" height="5" rx="2" fill="none" stroke="#9aa3ad" /></g>; })}
    {!jam && bags.slice(0, 5).map((b, i) => <g key={'d' + i}><rect x={b.x - 2} y={b.y - 2} width={b.w + 4} height={b.h + 4} fill="none" stroke={C_OK} strokeWidth="1" /><text x={b.x} y={b.y - 4} style={cam(6, C_OK)}>bag {i + 412}</text></g>)}
    <rect x="6" y="146" width="120" height="16" fill="#000" opacity="0.5" /><text x="10" y="157" style={cam(7.5)}>{s.o.jam ? 'jams' : 'bags'} {s.v == null ? '—' : s.o.jam ? nf(s.v, 1) : Math.round(s.v)} / h</text>
    {jam ? <Det x={226} y={38} w={90} h={96} label={s.det} col={scol(s)} below /> : <Det x={4} y={72} w={312} h={64} label={s.det} col={C_OK} below />}</g>;
};
/* people seen from above in a hall or a queue; o.queue draws the queue lanes */
SCENES.crowd = s => {
  const n = s.on ? 70 : 34;
  const ppl = Array.from({ length: n }, (_, i) => ({ x: 14 + R(`cx${i}`) * 292, y: 40 + R(`cy${i}`) * 126 }));
  return <g><rect width="320" height="180" fill="#3a3f45" />
    {s.o.queue && <g>{[0, 1, 2, 3].map(i => <line key={i} x1="20" y1={60 + i * 28} x2="250" y2={60 + i * 28} stroke="#c9a227" strokeWidth="1.2" strokeDasharray="4 3" />)}<rect x="262" y="44" width="50" height="124" fill="#2a2f35" /><text x="266" y="58" style={cam(6.5, '#c9ced4')}>LANES</text></g>}
    {s.o.gates && [0, 1, 2, 3].map(i => <rect key={i} x={10 + i * 78} y="42" width="64" height="10" fill="#2a2f35" />)}
    {ppl.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r="4.6" fill={['#d9a77c', '#8a5a3c', '#c48a5a'][i % 3]} /><circle cx={p.x} cy={p.y} r="2.4" fill={['#2f4f6f', '#6b2d2d', '#3d3d3d', '#4a6a3a'][i % 4]} /></g>)}
    <rect x="164" y="24" width="150" height="16" fill="#000" opacity="0.55" /><text x="168" y="35" style={cam(7.5)}>{s.o.label || 'people'} {s.v == null ? '—' : nf(s.v, s.v >= 100 ? 0 : 1)}{s.o.unit || ''}</text>
    {s.on ? <Det x={16} y={40} w={240} h={110} label={s.det} col={scol(s)} below /> : <Det x={8} y={38} w={304} h={108} label={s.det} col={C_OK} below />}</g>;
};

/* ---------------- terminal overview ---------------- */
const ZONES = [
  { id: 'IAQ-CK', pax: 'PAX-CK', name: 'Check-in hall', x: 30, y: 116, w: 270, h: 190 },
  { id: 'IAQ-SH', pax: 'PAX-SEC', name: 'Security hold', x: 312, y: 116, w: 200, h: 190 },
  { id: 'IAQ-DP', name: 'Departure lounge', x: 524, y: 116, w: 390, h: 190 },
  { id: 'IAQ-GT', pax: 'PAX-GT', name: 'Gates pier · 13 contact gates', x: 30, y: 320, w: 884, h: 118 },
  { id: 'IAQ-AR', name: 'Arrival and baggage reclaim', x: 30, y: 452, w: 520, h: 168 },
];
const MOVERS = [['LFT-01', 60, 270], ['LFT-02', 100, 270], ['ESC-01', 560, 270], ['ESC-02', 610, 270], ['LFT-04', 60, 402], ['ESC-04', 110, 402], ['TRV-01', 200, 402], ['TRV-02', 296, 402], ['LFT-03', 60, 584], ['ESC-03', 110, 584]];
const SYSTEMS = [['HVAC', ['hvac', 'air']], ['Vertical transport', ['vt']], ['Power', ['power']], ['Water and fire', ['water-fire']], ['Terminal and vision', ['terminal']]];
function TerminalView({ c }) {
  const m = useMimic();
  const sysCount = SYSTEMS.map(([n, areas]) => { const as = c.db.assets.filter(a => areas.includes(a.area.id)); const st = as.map(a => m.assetState(a.id));
    return [n, as.length, st.filter(s => s === 'bad').length, st.filter(s => s === 'warn').length]; });
  return <g>
    <Title x={16} y={28}>Terminal 1 · every zone, mover and system at a glance, with comfort, CO₂, passengers and open alerts</Title>
    <rect x={18} y={44} width={908} height={590} rx="14" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <rect x={30} y={56} width={884} height={46} rx="8" style={{ fill: 'var(--m-eq-2)', opacity: 0.6 }} />
    <text x={44} y={84} style={T(11, 700, MUT)}>FORECOURT AND KERB · departures drop-off · car park link (lift 5)</text>
    {ZONES.map(z => { const st = m.assetState(z.id); const t = m.read(z.id, 'temp'), co = m.read(z.id, 'co2'), rh = m.read(z.id, 'rh'); const px = z.pax ? m.read(z.pax, 'pph') : null; const q = z.pax === 'PAX-SEC' ? m.read('PAX-SEC', 'queue') : null;
      return <g key={z.id} onClick={() => m.select(z.id)} style={{ cursor: 'pointer' }} role="button">
        <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="10" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : st === 'warn' ? 'rgba(232,163,23,.10)' : 'var(--m-eq-2)', fillOpacity: st === 'good' ? 0.35 : 1, stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
        <text x={z.x + 12} y={z.y + 22} style={T(12.5, 700)}>{z.name}</text>
        <text x={z.x + 12} y={z.y + 46} style={{ ...T(20, 700, stCol(t.st)), ...NUM }}>{t.v == null ? '—' : nf(t.v, 1)}<tspan style={T(11, 400, MUT)}> °C</tspan></text>
        <text x={z.x + 100} y={z.y + 46} style={{ ...T(14, 700, stCol(co.st)), ...NUM }}>{co.v == null ? '—' : nf(co.v, 0)}<tspan style={T(10, 400, MUT)}> ppm CO₂</tspan></text>
        <text x={z.x + 12} y={z.y + 64} style={T(10, 400, MUT)}>RH {rh.v == null ? '—' : nf(rh.v, 0)} %{px ? ` · ${nf(px.v, 0)} pax/h` : ''}{q ? ` · queue ${nf(q.v, 1)} min` : ''}</text>
        {z.h >= 190 && <g><text x={z.x + 12} y={z.y + 92} style={T(9.5, 400, MUT)}>CO₂ · 24 h</text><MiniTrend a={z.id} t="co2" x={z.x + 12} y={z.y + 98} w={z.w - 24} h={44} /></g>}
      </g>; })}
    {/* gates on the pier */}
    {Array.from({ length: 13 }).map((_, i) => <g key={i}><rect x={420 + i * 37} y={424} width={32} height={14} rx="3" style={{ fill: 'var(--m-eq-3)' }} /><text x={436 + i * 37} y={434} textAnchor="middle" style={T(8.5, 700, '#fff')}>G{i + 1}</text></g>)}
    {/* reclaim belts */}
    {['BAG-02', 'BAG-03'].map((b, i) => { const st = m.assetState(b); const r = m.read(b, 'bph');
      return <g key={b} onClick={() => m.select(b)} style={{ cursor: 'pointer' }}><rect x={250 + i * 140} y={520} width={110} height={40} rx="20" style={{ fill: 'none', stroke: stc(st), strokeWidth: 6 }} />
        <text x={305 + i * 140} y={544} textAnchor="middle" style={T(10, 700)}>Belt {i + 2}</text><text x={305 + i * 140} y={576} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>{nf(r.v, 0)} bags/h</text></g>; })}
    {/* central plant */}
    <rect x={562} y={452} width={352} height={168} rx="10" style={{ fill: 'var(--m-eq-2)', fillOpacity: 0.35, stroke: 'var(--m-eq-3)' }} />
    <text x={574} y={474} style={T(12.5, 700)}>Central plant and utilities</text>
    {[['CH-01', 'CH-1'], ['CH-02', 'CH-2'], ['CH-03', 'CH-3'], ['CH-04', 'CH-4'], ['DG-01', 'DG-1'], ['DG-02', 'DG-2'], ['DG-03', 'DG-3'], ['UPS-03', 'UPS-3'], ['BD-02', 'BD-2'], ['FP-01', 'Fire'], ['WTP-01', 'WTP'], ['OHT-01', 'OHT']].map(([a, l], i) => { const st = m.assetState(a);
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><rect x={574 + (i % 6) * 56} y={488 + Math.floor(i / 6) * 58} width={50} height={46} rx="6" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--bg)', stroke: stc(st) }} />
        <text x={599 + (i % 6) * 56} y={516 + Math.floor(i / 6) * 58} textAnchor="middle" style={T(10, 700, st === 'good' ? 'var(--m-text)' : '#fff')}>{l}</text></g>; })}
    {/* lifts, escalators and travelators */}
    {MOVERS.map(([a, x, y]) => { const st = m.assetState(a); return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={a.startsWith('TRV') ? 80 : 40} height={26} rx="5" style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--bg)', stroke: stc(st), strokeWidth: 1.4 }} />
      <text x={x + (a.startsWith('TRV') ? 40 : 20)} y={y + 17} textAnchor="middle" style={T(9, 700, st === 'good' ? 'var(--m-text)' : '#fff')}>{a.replace('LFT-0', 'L').replace('ESC-0', 'E').replace('TRV-0', 'T')}</text></g>; })}
    <text x={30} y={652} style={T(10, 400, MUT)}>L = lift · E = escalator · T = travelator · click a zone, mover or plant item for its values and history</text>
    <Panel x={12} y={662} w={918} h={84} title="Systems" sub="assets in alarm or near limit" />
    {sysCount.map(([n, tot, b, w], i) => <g key={n}><text x={28 + i * 182} y={712} style={T(11.5, 700)}>{n}</text>
      <text x={28 + i * 182} y={732} style={{ ...T(10.5, 400, MUT), ...NUM }}>{tot} assets · <tspan style={T(10.5, 700, b ? BAD : MUT)}>{b} alarm</tspan> · <tspan style={T(10.5, 700, w ? WARN_T : MUT)}>{w} near</tspan></text></g>)}
    <Panel x={942} y={44} w={326} h={192} title="Terminal now" />
    {[['PAX-SEC', 'queue', 'Security queue', 'target 10 min'], ['PCC-01', 'load', 'Terminal power', 'MW'], ['IAQ-DP', 'temp', 'Departure lounge', '21–26 °C'], ['CH-02', 'kwtr', 'Chiller 2', 'kW/TR']].map(([a, t, l, s], i) =>
      <LiveTile key={a + t} a={a} t={t} x={952 + (i % 2) * 156} y={70 + Math.floor(i / 2) * 80} w={150} h={70} label={l} sub={s} />)}
    <EventCard c={c} a="PAX-SEC" x={942} y={246} w={326} h={250} n={46} />
    <Panel x={942} y={506} w={326} h={240} title="Open alerts" sub="by system" />
    {(c.demo.events || []).filter(e => e.title).slice(0, 8).map((e, i) => { const st = m.assetState(e.asset);
      return <g key={e.id} onClick={() => m.select(e.asset)} style={{ cursor: 'pointer' }}><circle cx={958} cy={538 + i * 25} r="4.5" style={{ fill: stc(st) }} />
        <text x={970} y={542 + i * 25} style={T(10.5, 600)}>{e.asset}</text><text x={1032} y={542 + i * 25} style={T(10.3, 400, MUT)}>{e.finding.length > 30 ? e.finding.slice(0, 29) + '…' : e.finding}</text></g>; })}
  </g>;
}
const Terminal = ({ c }) => <Mimic c={c} w={1280} h={760} note="BMS, IoT sensors, controllers and cameras"><TerminalView c={c} /></Mimic>;

/* ---------------- HVAC plant ---------------- */
const HvacPlant = makeFlow({ title: 'Central HVAC plant · cooling towers, chillers, chilled water pumps and AHUs', note: 'BMS values; vibration from the wireless sensors', h: 740,
  zones: [
    { label: 'Cooling towers', x: 12, y: 44, w: 916, h: 205, link: 'cw', units: [
      { a: 'CT-01', kind: 'fan', label: 'Cell 1', vals: [['approach', 'Approach'], ['vel', 'Vibration']] }, { a: 'CT-02', kind: 'fan', label: 'Cell 2', vals: [['approach', 'Approach'], ['vel', 'Vibration']] },
      { a: 'CT-03', kind: 'fan', label: 'Cell 3', vals: [['approach', 'Approach'], ['vel', 'Vibration']] }, { a: 'CT-04', kind: 'fan', label: 'Cell 4', vals: [['approach', 'Approach'], ['vel', 'Vibration']] }] },
    { label: 'Chillers', x: 12, y: 259, w: 916, h: 205, link: 'chw', units: [
      { a: 'CH-01', kind: 'compressor', label: 'Chiller 1', vals: [['kwtr', 'kW/TR'], ['load', 'Load']] }, { a: 'CH-02', kind: 'compressor', label: 'Chiller 2', vals: [['kwtr', 'kW/TR'], ['load', 'Load']] },
      { a: 'CH-03', kind: 'compressor', label: 'Chiller 3', vals: [['kwtr', 'kW/TR'], ['load', 'Load']] }, { a: 'CH-04', kind: 'compressor', label: 'Chiller 4', vals: [['kwtr', 'kW/TR'], ['load', 'Load']] }] },
    { label: 'Pumps and main AHUs', x: 12, y: 474, w: 916, h: 205, link: 'chw', units: [
      { a: 'CHWP-01', kind: 'pump', label: 'CHW pump 1', vals: [['dp', 'ΔP'], ['vel', 'Vibration']] }, { a: 'AHU-D2', kind: 'fan', label: 'AHU-D2', vals: [['sat', 'Supply air'], ['vel', 'Vibration']] },
      { a: 'AHU-S1', kind: 'fan', label: 'AHU-S1', vals: [['sat', 'Supply air'], ['fa', 'Fresh air']] }, { a: 'AHU-G1', kind: 'fan', label: 'AHU-G1', vals: [['sat', 'Supply air'], ['filter', 'Filter ΔP']] }] }],
  side: { title: 'Plant now', tiles: [['CH-02', 'kwtr', 'Chiller 2', 'normal 0.62'], ['CT-02', 'approach', 'Tower cell 2', 'approach °C'], ['CH-01', 'chws', 'CHW supply', 'set 6.8 °C'], ['AHU-D2', 'vel', 'AHU-D2 fan', 'ISO limit 4.5']],
    event: 'CH-02', eventH: 250, notes: ['Cooling tower bleed valve stuck shut: conductivity high.', 'AHU-D2 bearing change booked tonight 01:00–04:00.'] },
});

/* ---------------- HVAC and lighting control ---------------- */
const AHUS = ['AHU-D1', 'AHU-D2', 'AHU-D3', 'AHU-S1', 'AHU-G1', 'AHU-A1', 'AHU-A2'];
function ControlView({ c }) {
  const m = useMimic(); const now = c.db.now || Date.now();
  const [chw, setChw] = useState(6.8); const [seq, setSeq] = useState('Auto'); const [ch, setCh] = useState({ 'CH-01': true, 'CH-02': true, 'CH-03': true, 'CH-04': false });
  const [sp, setSp] = useState(() => Object.fromEntries(AHUS.map(a => [a, { sat: 13.5, fa: a === 'AHU-S1' ? 30 : 25, mode: 'Auto' }])));
  const [scene, setScene] = useState('Day'); const [apron, setApron] = useState('Daylight auto'); const [sched, setSched] = useState({ vrf1: true, vrf2: true, sac: false });
  const [log, setLog] = useState([
    { t: now - 5 * 60e3, what: 'AHU-S1 fresh air damper 30 → 60 %', by: 'Terminal Operations Agent', st: 'Awaiting approval' },
    { t: now - 42 * 60e3, what: 'Apron lighting to daylight sensor', by: 'Energy Agent', st: 'Approved · sent to BMS' },
    { t: now - 3 * 3600e3, what: 'CH-01 CHW 6.8 → 7.6 °C, 23:00–05:00', by: 'Chiller Plant Agent', st: 'Proposed' },
  ]);
  const cmd = what => setLog(l => [{ t: Date.now(), what, by: 'You (shift engineer)', st: 'Awaiting approval · P-02' }, ...l].slice(0, 12));
  const setAhu = (a, k, v, text) => { setSp(s => ({ ...s, [a]: { ...s[a], [k]: v } })); cmd(text); };
  return <g>
    <Title x={16} y={28}>HVAC and lighting control · setpoints, sequences, scenes and schedules, sent to the BMS after approval and within interlocks</Title>
    <Panel x={12} y={44} w={620} h={250} title="Chiller plant" sub="sequence, chillers and chilled water setpoint" />
    {Object.keys(ch).map((a, i) => { const st = m.assetState(a); const k = m.read(a, 'kwtr'), ld = m.read(a, 'load'); const x = 24 + i * 150;
      return <g key={a}><rect x={x} y={78} width={140} height={124} rx="8" style={{ fill: 'var(--bg)', stroke: ch[a] ? stc(st) : 'var(--m-eq-3)', strokeWidth: ch[a] && st !== 'good' ? 2 : 1 }} />
        <text x={x + 10} y={98} style={T(12, 700)}>{a.replace('CH-0', 'Chiller ')}</text><Chip x={x + 130} y={86} anchor="end" label={ch[a] ? 'Running' : 'Standby'} kind={ch[a] ? 'good' : 'muted'} />
        <text x={x + 10} y={128} style={{ ...T(17, 700, ch[a] ? stCol(k.st) : MUT), ...NUM }}>{ch[a] ? nf(k.v, 2) : '—'}<tspan style={T(10, 400, MUT)}> kW/TR</tspan></text>
        <text x={x + 10} y={146} style={{ ...T(10, 400, MUT), ...NUM }}>load {ch[a] ? nf(ld.v, 0) + ' %' : '—'}</text>
        <Btn x={x + 10} y={162} w={120} h={26} label={ch[a] ? 'Stop' : 'Start'} onClick={() => { setCh(s => ({ ...s, [a]: !s[a] })); cmd(`${a} ${ch[a] ? 'stop' : 'start'}`); }} /></g>; })}
    <text x={24} y={230} style={T(10, 700, MUT)}>CHW SUPPLY SETPOINT</text>
    <Btn x={24} y={240} w={34} h={30} label="−" onClick={() => { const v = +(chw - 0.2).toFixed(1); setChw(v); cmd(`CHW supply setpoint ${chw} → ${v} °C`); }} />
    <text x={100} y={262} textAnchor="middle" style={{ ...T(18, 700), ...NUM }}>{nf(chw, 1)} °C</text>
    <Btn x={142} y={240} w={34} h={30} label="+" onClick={() => { const v = +(chw + 0.2).toFixed(1); setChw(v); cmd(`CHW supply setpoint ${chw} → ${v} °C`); }} />
    <text x={240} y={230} style={T(10, 700, MUT)}>SEQUENCE</text>
    {['Auto', 'Manual'].map((k, i) => <Btn key={k} x={240 + i * 86} y={240} w={80} h={30} label={k} on={seq === k} onClick={() => { setSeq(k); cmd(`Chiller sequence → ${k}`); }} />)}
    <Para x={426} y={238} text="Auto stages chillers at 85 % load of the running machines and off below 40 %." n={34} size={10} lh={13} fill={MUT} max={3} />

    <Panel x={644} y={44} w={286} h={250} title="Lighting scenes" />
    <text x={656} y={86} style={T(10, 700, MUT)}>TERMINAL HALLS</text>
    {['Day', 'Evening', 'Night', 'Cleaning'].map((k, i) => <Btn key={k} x={656 + (i % 2) * 132} y={94 + Math.floor(i / 2) * 34} w={126} h={28} label={k} on={scene === k} onClick={() => { setScene(k); cmd(`Terminal lighting scene → ${k}`); }} />)}
    <text x={656} y={180} style={T(10, 700, MUT)}>APRON AND FORECOURT</text>
    {['Daylight auto', 'On', 'Off'].map((k, i) => <Btn key={k} x={656 + i * 88} y={188} w={84} h={28} label={k} on={apron === k} onClick={() => { setApron(k); cmd(`Apron lighting → ${k}`); }} />)}
    <LiveTile a="LGT-T1" t="lux" x={656} y={226} w={128} h={60} label="Hall lux" sub="min 250" />
    <LiveTile a="LGT-T1" t="kw" x={790} y={226} w={128} h={60} label="Lighting" sub="kW now" />

    <Panel x={12} y={304} w={918} h={318} title="AHU control" sub="supply air and fresh air setpoints, mode; live values from the BMS" />
    {['AHU', 'Supply air', 'Supply air setpoint', 'Fan VFD', 'Fresh air setpoint', 'Vibration', 'Mode'].map((h, i) => <text key={h} x={[24, 150, 260, 470, 560, 744, 820][i]} y={346} style={T(10, 700, MUT)}>{h}</text>)}
    {AHUS.map((a, r) => { const y = 362 + r * 36; const s = sp[a]; const st = m.assetState(a); const sat = m.read(a, 'sat'), vfd = m.read(a, 'vfd'), vel = m.read(a, 'vel');
      return <g key={a}><rect x={18} y={y - 4} width={906} height={32} rx="5" style={{ fill: st === 'good' ? 'transparent' : st === 'bad' ? 'var(--bad-soft)' : 'rgba(232,163,23,.08)' }} />
        <text x={24} y={y + 16} style={T(11.5, 700)} onClick={() => m.select(a)}>{a}</text>
        <text x={150} y={y + 16} style={{ ...T(11.5, 700, stCol(sat.st)), ...NUM }}>{nf(sat.v, 1)} °C</text>
        <Btn x={260} y={y} w={26} h={24} label="−" onClick={() => setAhu(a, 'sat', +(s.sat - 0.5).toFixed(1), `${a} supply air setpoint ${s.sat} → ${(s.sat - 0.5).toFixed(1)} °C`)} />
        <text x={322} y={y + 16} textAnchor="middle" style={{ ...T(11.5, 700), ...NUM }}>{nf(s.sat, 1)} °C</text>
        <Btn x={358} y={y} w={26} h={24} label="+" onClick={() => setAhu(a, 'sat', +(s.sat + 0.5).toFixed(1), `${a} supply air setpoint ${s.sat} → ${(s.sat + 0.5).toFixed(1)} °C`)} />
        <text x={470} y={y + 16} style={{ ...T(11.5, 600), ...NUM }}>{nf(vfd.v, 0)} %</text>
        <Btn x={560} y={y} w={26} h={24} label="−" onClick={() => setAhu(a, 'fa', Math.max(10, s.fa - 10), `${a} fresh air ${s.fa} → ${Math.max(10, s.fa - 10)} %`)} />
        <text x={618} y={y + 16} textAnchor="middle" style={{ ...T(11.5, 700), ...NUM }}>{s.fa} %</text>
        <Btn x={650} y={y} w={26} h={24} label="+" onClick={() => setAhu(a, 'fa', Math.min(80, s.fa + 10), `${a} fresh air ${s.fa} → ${Math.min(80, s.fa + 10)} %`)} />
        <text x={744} y={y + 16} style={{ ...T(11.5, 700, stCol(vel.st)), ...NUM }}>{nf(vel.v, 1)} mm/s</text>
        {['Auto', 'Man', 'Off'].map((k, i) => <Btn key={k} x={820 + i * 34} y={y} w={32} h={24} label={k[0]} on={s.mode === k} onClick={() => setAhu(a, 'mode', k, `${a} mode → ${k === 'Man' ? 'Manual' : k}`)} />)}
      </g>; })}

    <Panel x={12} y={632} w={918} h={114} title="Schedules · VRF and standalone ACs" />
    {[['vrf1', 'VRF-01 · offices', '07:00–21:00, Mon–Sat', 'VRF-01', 'afterh'], ['vrf2', 'VRF-02 · lounges and retail', '04:00–01:00, every day', 'VRF-02', 'afterh'], ['sac', 'Standalone ACs', 'Off at 23:30, 2 h override', 'SAC-F', 'afterh']].map(([k, n, d, a, t], i) => { const r = m.read(a, t);
      return <g key={k}><text x={24 + i * 304} y={676} style={T(11.5, 700)}>{n}</text><text x={24 + i * 304} y={694} style={T(10, 400, MUT)}>{d}</text>
        <text x={24 + i * 304} y={714} style={{ ...T(10, 600, stCol(r.st)), ...NUM }}>{nf(r.v, 0)} units on after hours</text>
        <Btn x={204 + i * 304} y={670} w={90} h={28} label={sched[k] ? 'Schedule on' : 'Turn on'} on={sched[k]} onClick={() => { setSched(s => ({ ...s, [k]: !s[k] })); cmd(`${n}: schedule ${sched[k] ? 'off' : 'on'}`); }} /></g>; })}

    <Panel x={942} y={44} w={326} h={470} title="Command queue" sub="every command is logged" />
    {log.slice(0, 9).map((l, i) => <g key={i}><text x={954} y={84 + i * 47} style={{ ...T(9.5, 400, MUT), ...NUM }}>{clock(l.t).slice(0, 5)} · {l.by}</text>
      <text x={954} y={99 + i * 47} style={T(10.8, 600)}>{l.what.length > 44 ? l.what.slice(0, 43) + '…' : l.what}</text>
      <text x={954} y={113 + i * 47} style={T(9.8, 600, l.st.startsWith('Approved') ? GOOD : l.st.startsWith('Awaiting') ? WARN_T : MUT)}>{l.st}</text></g>)}
    <Panel x={942} y={524} w={326} h={222} title="Guardrails" />
    {['No direct writes: every command goes to the BMS through the MCP gateway (P-01).', 'Setpoint and schedule changes need the HVAC shift engineer’s approval (P-02).', 'BMS limits and interlocks always apply; a command reverts on any alarm.', 'Commands, approvals and results are kept in the audit log.'].map((t, i) =>
      <Para key={i} x={954} y={562 + i * 44} text={t} n={50} size={10.3} lh={13} max={3} />)}
  </g>;
}
const Control = ({ c }) => <Mimic c={c} w={1280} h={760} legend={false} note="commands are simulated in the demo"><ControlView c={c} /></Mimic>;

/* ---------------- vibration on HVAC assets ---------------- */
const VIBA = ['AHU-D1', 'AHU-D2', 'AHU-D3', 'AHU-S1', 'AHU-G1', 'AHU-A1', 'AHU-A2', 'CT-01', 'CT-02', 'CT-03', 'CT-04', 'CHWP-01', 'CHWP-02', 'CHWP-03', 'CH-01', 'CH-02', 'CH-03', 'CH-04'];
function VibView({ c }) {
  const m = useMimic(); const [sel, setSel] = useState('AHU-D2');
  const r = m.read(sel, 'vel'); const hi = r.def?.hi || 4.5; const st = m.assetState(sel);
  const bearing = sel === 'AHU-D2';
  const peaks = bearing ? [['1×', 1.6], ['2×', 0.7], ['Belt', 1.1], ['BPFO', 3.2], ['2×BPFO', 2.1], ['3×BPFO', 1.2]] : [['1×', (r.v || 2) * 0.82], ['2×', (r.v || 2) * 0.3], ['3×', (r.v || 2) * 0.12], ['Vane / blade', (r.v || 2) * 0.2], ['Bearing', 0.2], ['Belt', 0.15]];
  const pmax = Math.max(...peaks.map(p => p[1])) * 1.15;
  return <g>
    <Title x={16} y={28}>Vibration on HVAC assets · 18 fans, pumps, tower fans and chillers on wireless sensors, with the fault named</Title>
    <Panel x={12} y={44} w={540} h={702} title="Velocity RMS · 18 HVAC assets" sub="mm/s against the ISO 10816 limit · click one" />
    {VIBA.map((a, i) => { const v = m.read(a, 'vel'); const h0 = v.def?.hi || 4.5; const s = m.assetState(a); const y = 80 + i * 36; const on = a === sel;
      return <g key={a} onClick={() => { setSel(a); m.select(a); }} style={{ cursor: 'pointer' }}><rect x={20} y={y - 4} width={524} height={30} rx="5" style={{ fill: on ? 'rgba(59,130,246,.10)' : 'transparent', stroke: on ? 'var(--brand)' : 'none' }} />
        <text x={30} y={y + 15} style={T(11.5, 700)}>{a}</text><text x={110} y={y + 15} style={T(10, 400, MUT)}>{c.db.assetById[a].name.replace(/ · .*/, '').replace(/ \(.*$/, '').slice(0, 26)}</text>
        <HBar x={300} y={y + 6} w={170} h={10} f={Math.min(1, (v.v || 0) / (h0 * 1.3))} col={stc(s === 'off' ? 'good' : v.st)} />
        <line x1={300 + 170 / 1.3} x2={300 + 170 / 1.3} y1={y + 2} y2={y + 20} style={{ stroke: BAD, strokeWidth: 1.2 }} />
        <text x={536} y={y + 15} textAnchor="end" style={{ ...T(11.5, 700, stCol(v.st)), ...NUM }}>{nf(v.v, 1)}</text></g>; })}
    <Panel x={564} y={44} w={366} h={300} title={`Spectrum peaks · ${sel}`} sub="mm/s · latest capture" />
    {peaks.map(([l, v], i) => { const bh = v / pmax * 200; const x = 588 + i * 56; const bad = bearing && l.includes('BPFO');
      return <g key={l}><rect x={x} y={318 - bh} width={38} height={bh} rx="3" style={{ fill: bad ? BAD : 'var(--brand)' }} /><text x={x + 19} y={312 - bh} textAnchor="middle" style={{ ...T(10, 700), ...NUM }}>{nf(v, 1)}</text>
        <text x={x + 19} y={334} textAnchor="middle" style={T(9.5, 600, MUT)}>{l}</text></g>; })}
    <Panel x={564} y={354} w={366} h={190} title="30-day trend" sub="mm/s · daily" />
    {(() => { const pts = c.db.history(sel, 'vel', c.db.anchor - 30 * 864e5, c.db.anchor, 'day').points; const mx = Math.max(hi * 1.2, ...pts.map(p => p.v));
      return <g><line x1={590} x2={914} y1={520 - hi / mx * 130} y2={520 - hi / mx * 130} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={592} y={515 - hi / mx * 130} style={T(9, 600, BAD)}>ISO limit {hi}</text>
        <polyline points={pts.map((p, i) => `${590 + i / (pts.length - 1) * 324},${520 - p.v / mx * 130}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} /></g>; })()}
    <Panel x={564} y={554} w={366} h={192} title="Diagnosis" />
    <text x={576} y={594} style={T(16, 700, bearing ? BAD : st === 'good' ? GOOD : WARN_T)}>{bearing ? 'Bearing outer race + belt slip' : st === 'good' ? 'Healthy · zone A/B' : 'Watch'}</text>
    <Para x={576} y={616} text={bearing ? 'BPFO with harmonics in the envelope; fan 6 % slower than the VFD asks. Change bearings and belts tonight 01:00–04:00 (no departures).' : 'Dominant 1× at a low level, no bearing or belt frequencies. Next check by the agent in 30 minutes.'} n={56} size={10.5} lh={14} max={5} />
    <Panel x={942} y={44} w={326} h={192} title="HVAC fleet" />
    {[['In zone A or B', VIBA.filter(a => m.read(a, 'vel').st === 'good').length, 'good'], ['Near limit', VIBA.filter(a => m.read(a, 'vel').st === 'warn').length, 'warn'], ['Above ISO limit', VIBA.filter(a => m.read(a, 'vel').st === 'bad').length, 'bad'], ['Sensors online', '64 / 64', 'good']].map(([l, v, s], i) =>
      <Tile key={l} x={952 + (i % 2) * 156} y={70 + Math.floor(i / 2) * 80} w={150} h={70} label={l} value={String(v)} st={s} />)}
    <EventCard c={c} a="AHU-D2" x={942} y={246} w={326} h={500} n={46} />
  </g>;
}
const Vibration = ({ c }) => <Mimic c={c} w={1280} h={760} note="wireless tri-axial sensors · FFT on alarm"><VibView c={c} /></Mimic>;

/* ---------------- power ---------------- */
const Power = makeFlow({ title: 'Power · grid, DG sets, bus ducts and UPS', note: 'energy meters, DG controllers, RF joint sensors and UPS cards', h: 740,
  zones: [
    { label: 'Grid and DG sets', x: 12, y: 44, w: 916, h: 205, link: 'power', units: [
      { a: 'PCC-01', kind: 'transformer', label: '33 kV incomer', vals: [['load', 'Terminal'], ['pf', 'PF']] }, { a: 'DG-01', kind: 'compressor', label: 'DG set 1', vals: [['fuel', 'Fuel'], ['batt', 'Battery']] },
      { a: 'DG-02', kind: 'compressor', label: 'DG set 2', vals: [['fuel', 'Fuel'], ['batt', 'Battery']] }, { a: 'DG-03', kind: 'compressor', label: 'DG set 3', vals: [['fuel', 'Fuel'], ['hrs', 'Since test']] }] },
    { label: 'Bus ducts · joint temperature by phase', x: 12, y: 259, w: 916, h: 215, link: false, top: 40, units: [
      { a: 'BD-01', kind: 'machine', label: 'HVAC plant room', vals: [['tr', 'R'], ['ty', 'Y']] }, { a: 'BD-02', kind: 'machine', label: 'Baggage handling', vals: [['ty', 'Y phase'], ['tr', 'R phase']] },
      { a: 'BD-03', kind: 'machine', label: 'Rising main', vals: [['tr', 'R'], ['tb', 'B']] }] },
    { label: 'UPS · mode, load, backup and battery room', x: 12, y: 484, w: 916, h: 205, link: false, units: [
      { a: 'UPS-01', kind: 'machine', label: 'IT and network', vals: [['backup', 'Backup'], ['load', 'Load']] }, { a: 'UPS-02', kind: 'machine', label: 'Check-in systems', vals: [['backup', 'Backup'], ['load', 'Load']] },
      { a: 'UPS-03', kind: 'machine', label: 'Baggage controls', vals: [['backup', 'Backup'], ['btemp', 'Battery room']] }, { a: 'UPS-04', kind: 'machine', label: 'CCTV and access', vals: [['backup', 'Backup'], ['load', 'Load']] }] }],
  side: { title: 'Power now', tiles: [['BD-02', 'ty', 'Baggage duct Y', 'limit 75 °C'], ['BD-02', 'tr', 'Same joint R', 'same load'], ['UPS-03', 'backup', 'UPS-03 backup', 'min 15 min'], ['PCC-01', 'load', 'Terminal', 'MW']],
    event: 'BD-02', eventH: 250, notes: ['Y-phase joint 33 °C above R and B at the same current.', 'UPS-03 battery room AC in fault for 11 days.'] },
});
const Utilities = makeFlow({ title: 'Water, fire, lighting and DX units', note: 'tank and quality analysers, fire panel (read-only), BMS and energy meters', h: 740,
  zones: [
    { label: 'Water · tank to tap', x: 12, y: 44, w: 916, h: 205, link: 'water', units: [
      { a: 'UGT-01', kind: 'tank', label: 'Raw water tank', vals: [['level', 'Level'], ['flow', 'Outflow']] }, { a: 'WTP-01', kind: 'vessel', label: 'WTP and RO', vals: [['cl', 'Free chlorine'], ['tds', 'TDS']] },
      { a: 'OHT-01', kind: 'tank', label: 'Overhead tank', vals: [['level', 'Level'], ['flow', 'Outflow']] }] },
    { label: 'Fire system', x: 12, y: 259, w: 916, h: 205, link: false, units: [
      { a: 'FP-01', kind: 'pump', label: 'Fire pump house', vals: [['jockey', 'Jockey starts'], ['hdr', 'Ring main']] }, { a: 'FAP-01', kind: 'machine', label: 'Fire alarm panel', vals: [['faults', 'Devices in fault'], ['isolated', 'Zones isolated']] }] },
    { label: 'Lighting, VRF and standalone ACs', x: 12, y: 474, w: 916, h: 205, link: false, units: [
      { a: 'LGT-T1', kind: 'machine', label: 'Terminal lighting', vals: [['lux', 'Lux'], ['kw', 'Power']] }, { a: 'LGT-AP', kind: 'machine', label: 'Apron lighting', vals: [['on', 'Circuits on'], ['kw', 'Power']] },
      { a: 'VRF-01', kind: 'fan', label: 'VRF offices', vals: [['kw', 'Power'], ['faults', 'Faults']] }, { a: 'SAC-F', kind: 'fan', label: 'Standalone ACs', vals: [['afterh', 'On after hours'], ['faults', 'Faults']] }] }],
  side: { title: 'Now', tiles: [['FP-01', 'jockey', 'Jockey starts', 'normal 4 a day'], ['FP-01', 'hdr', 'Ring main', 'bar'], ['WTP-01', 'cl', 'Free chlorine', '0.2–1.0 ppm'], ['SAC-F', 'afterh', 'ACs after hours', 'units']],
    event: 'FP-01', eventH: 250, notes: ['Ring main loses pressure faster at night: a leak, not use.', 'Apron lighting moved to the daylight sensor.'] },
});

/* ---------------- vertical transport ---------------- */
const VT = ['LFT-01', 'LFT-02', 'LFT-03', 'LFT-04', 'LFT-05', 'LFT-06', 'ESC-01', 'ESC-02', 'ESC-03', 'ESC-04', 'TRV-01', 'TRV-02'];
function VtView({ c }) {
  const m = useMimic();
  return <g>
    <Title x={16} y={28}>Vertical transport · 6 lifts, 4 escalators and 2 travelators, with faults, availability and the vendor SLA</Title>
    {VT.map((a, i) => { const x = 12 + (i % 4) * 232, y = 44 + Math.floor(i / 4) * 236; const st = m.assetState(a); const lift = a.startsWith('LFT');
      const av = m.read(a, 'avail'), k2 = lift ? m.read(a, 'door') : m.read(a, 'hr'), mt = m.read(a, 'mtemp'), tr = lift ? m.read(a, 'trips') : null;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={222} height={226} rx="10" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stc(st), strokeWidth: st === 'good' ? 1 : 2 }} />
        <text x={x + 12} y={y + 22} style={T(13, 700)}>{a}</text><Chip x={x + 210} y={y + 10} anchor="end" label={st === 'bad' ? 'Fault' : st === 'warn' ? 'Watch' : 'In service'} kind={st === 'bad' ? 'bad' : st === 'warn' ? 'warn' : 'good'} fill={st !== 'good'} />
        <text x={x + 12} y={y + 40} style={T(10, 400, MUT)}>{c.db.assetById[a].name.replace(/^[^·]*· /, '')}</text>
        {lift ? <g><rect x={x + 14} y={y + 54} width={44} height={74} rx="3" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} /><line x1={x + 36} x2={x + 36} y1={y + 54} y2={y + 128} style={{ stroke: 'var(--m-edge)' }} /><rect x={x + 22} y={y + 76 + (i % 3) * 12} width={28} height={22} rx="2" style={{ fill: stc(st), opacity: 0.8 }} /></g>
          : <g><path d={a.startsWith('TRV') ? `M${x + 12} ${y + 96} L${x + 70} ${y + 96}` : `M${x + 12} ${y + 124} L${x + 30} ${y + 124} L${x + 58} ${y + 62} L${x + 70} ${y + 62}`} style={{ fill: 'none', stroke: stc(st), strokeWidth: 5, strokeLinecap: 'round' }} /></g>}
        {[['Availability', av, 1], [lift ? 'Door faults today' : 'Handrail deviation', k2, lift ? 0 : 1], ['Motor', mt, 0]].concat(tr ? [['Trips/h', tr, 0]] : []).map(([l, r, d], j) =>
          <g key={l}><text x={x + 84} y={y + 66 + j * 22} style={T(9.5, 400, MUT)}>{l}</text><text x={x + 210} y={y + 66 + j * 22} textAnchor="end" style={{ ...T(11, 700, stCol(r.st)), ...NUM }}>{nf(r.v, d)} {r.unit === 'count' ? '' : r.unit}</text></g>)}
        <text x={x + 12} y={y + 156} style={T(9.5, 400, MUT)}>{lift ? 'door faults · 24 h' : 'motor temperature · 24 h'}</text>
        <MiniTrend a={a} t={lift ? 'door' : 'mtemp'} x={x + 12} y={y + 164} w={198} h={46} />
      </g>; })}
    <Panel x={942} y={44} w={326} h={192} title="This month" />
    {[['Availability', '99.1', '%', 'SLA 99.5', 'warn'], ['Vendor calls', '23', '', '2 open'], ['Response time', '18', 'min', 'SLA 30'], ['Passenger trapped', '0', '', 'this year']].map(([l, v, u, s, st], i) =>
      <Tile key={l} x={952 + (i % 2) * 156} y={70 + Math.floor(i / 2) * 80} w={150} h={70} label={l} value={v} unit={u} sub={s} st={st || 'good'} />)}
    <EventCard c={c} a="LFT-04" x={942} y={246} w={326} h={500} n={46} />
  </g>;
}
const VertTransport = ({ c }) => <Mimic c={c} w={1280} h={760} note="lift and escalator controllers"><VtView c={c} /></Mimic>;

/* ---------------- vision ---------------- */
const TerminalVision = makeWall({ title: 'Terminal cameras · bags counted on belts, passengers counted, queues and crowding',
  cams: [
    { id: 'CAM-BAG1', a: 'BAG-01', t: 'bph', scene: 'bags', title: 'Check-in collector belt', loc: 'Bags counted into the baggage system', good: 'Counting', bad: 'Jam', det: ['jam 0.9', 'bags counted 0.97'], status: '{v} bags an hour' },
    { id: 'CAM-BAG2', a: 'BAG-02', t: 'jams', scene: 'bags', o: { jam: true }, title: 'Reclaim belt 2 merge', loc: 'Arrivals · belt 2 feed', good: 'Flowing', bad: 'Bags piling', det: ['bags piling 0.91', 'flowing 0.95'], status: 'Jams {v} an hour · limit 2' },
    { id: 'CAM-SEC', a: 'PAX-SEC', t: 'queue', scene: 'crowd', o: { queue: true, label: 'queue', unit: ' min' }, title: 'Security queue', loc: 'Security screening entry', good: 'Queue normal', bad: 'Queue long', det: ['queue 16 min 0.9', 'queue ok 0.95'], status: 'Queue time {v} min · target 10' },
    { id: 'CAM-CK', a: 'PAX-CK', t: 'pph', scene: 'crowd', o: { label: 'pax/h', unit: '' }, title: 'Check-in hall', loc: 'Rows A–F', good: 'Normal', bad: 'Crowded', det: ['crowded 0.88', 'counted 0.96'], status: '{v} passengers an hour' },
    { id: 'CAM-GT', a: 'PAX-GT', t: 'pph', scene: 'crowd', o: { gates: true, label: 'pax/h', unit: '' }, title: 'Gates pier', loc: 'Gates 1–4 holding area', good: 'Normal', bad: 'Crowded', det: ['crowded 0.88', 'counted 0.96'], status: '{v} passengers an hour' },
    { id: 'CAM-FIRE', a: 'FAP-01', t: 'faults', scene: 'smoke', o: { kind: 'fire' }, title: 'Smoke check · food court', loc: 'Departure level food court', good: 'No smoke', bad: 'Smoke', det: ['smoke 0.9', 'no smoke 0.97'], status: 'Video smoke check backs the detectors' },
  ] });
const QueueCamera = makeInspect({ title: 'Security queue camera · passengers counted, queue time and density, with the lanes and fresh air',
  cam: { id: 'CAM-SEC', a: 'PAX-SEC', t: 'queue', scene: 'crowd', o: { queue: true, label: 'queue', unit: ' min' }, title: 'Security queue', loc: 'Security screening entry', good: 'Queue normal', bad: 'Queue long', det: ['queue 16 min 0.9', 'queue ok 0.95'] },
  tiles: [['PAX-SEC', 'queue', 'Queue time', 'target 10 min'], ['PAX-SEC', 'pph', 'Passengers', 'per hour'], ['PAX-SEC', 'density', 'Density', 'pax/m²'], ['IAQ-SH', 'co2', 'Hold room CO₂', 'max 1,000 ppm']],
  defTitle: 'Passengers by hour', defSub: 'counted against the forecast · today',
  defects: [['05:00–06:00', 1350, 1500], ['06:00–07:00', 2450, 2000], ['07:00–08:00', 2390, 2100], ['08:00–09:00', 1980], ['09:00–10:00', 1620]],
  decision: ['Queue in target', 'Open lanes 9 and 10 · raise fresh air'],
  stats: [['Lanes open', ['8', 'of 10', '9 and 10 at 07:30', 'warn']], ['Above forecast', ['22', '%', '3 extra flights', 'warn']], ['Hold room CO₂', ['950', 'ppm', 'rising', 'warn']], ['Next peak', ['11:40', '', '6 departures']], ['Screened today', ['9,860', '', 'since 04:00']]],
  how: ['Cameras over the queue count people crossing the entry and exit lines.', 'Queue time is the time between the two lines, worked out every minute.', 'Counts are compared with the flight schedule and staffing to forecast the next hour.', 'Faces are never stored: only counts and positions leave the camera.'],
  event: 'PAX-SEC', note: 'counts only, no faces stored' });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'energy-pax': now => ({
    tiles: [{ label: 'Energy per passenger', value: '5.6', unit: 'kWh/pax', sub: 'target 5.1' }, { label: 'Chiller plant', value: '0.81', unit: 'kW/TR', sub: 'target 0.75' }, { label: 'HVAC share', value: '52', unit: '%', sub: 'of terminal power' }, { label: 'ACs left on', value: '19', unit: 'units', sub: '≈ 900 kWh a night', st: 'warn' }, { label: 'Power now', value: '9.2', unit: 'MW', sub: 'contract 14 MVA' }],
    main: { title: 'Terminal power and passengers', sub: 'MW and passengers per hour · 48 h', legend: [['Power, MW', 'main', 1], ['Passengers, thousands/h', 'soft', 1]], series: [{ key: 'a', name: 'MW' }, { key: 'b', name: 'Pax, thousands/h', color: 'soft' }], kind: 'trend', data: hours(now, 48, { a: { base: 9.0, noise: 0.15, cycle: 1.4, dec: 2 }, b: { base: 1.6, noise: 0.08, cycle: 0.9, dec: 2, min: 0.2 } }, 'pw'), unit: '', dec: 1 },
    finding: { agent: 'Energy Agent', lines: ['Power does not fall as far as passengers at night: 19 standalone ACs, 24 apron circuits and chiller 2 at 0.73 kW/TR hold the base load up.', 'Turn on the AC after-hours schedule, keep the apron on the daylight sensor and clean chiller 2: about ₹12 lakh a month.'], facts: [['Night base load', '6.1 MW · best 5.4', 'warn'], ['Chiller 2', '0.73 kW/TR', 'warn'], ['ACs after hours', '19 units'], ['Apron lighting', '−310 kWh a day']], actions: ['AC schedules on', 'Book chiller 2 cleaning'] },
    rows: [[
      { title: 'Energy by system', sub: '% of terminal power · this month', kind: 'rows', data: cats(['HVAC', 'Lighting', 'Baggage handling', 'IT and UPS', 'VRF and standalone ACs', 'Lifts and escalators', 'Water and others'], [52, 14, 9, 8, 7, 5, 5]), unit: '%', dec: 0 },
      { title: 'Energy per passenger by month', sub: 'kWh/pax', kind: 'chart', data: months(now, { v: { base: 6.4, drift: -0.8, noise: 0.06, dec: 2 } }, 'kpp'), unit: 'kWh/pax', dec: 1, yDomain: [4.5, 7] },
      { title: 'Chiller efficiency', sub: 'kW/TR · now', kind: 'chart', data: cats(['CH-01', 'CH-02', 'CH-03', 'CH-04'], [0.62, 0.73, 0.61, 0.63]).map(d => ({ ...d, st: d.v > 0.7 ? 'warn' : undefined })), colorBy: true, unit: 'kW/TR', dec: 2, yDomain: [0.5, 0.8] }]],
  }),
  'om-sla': now => ({
    tiles: [{ label: 'Open work orders', value: '37', unit: '', sub: '6 critical' }, { label: 'MTTR', value: '3.4', unit: 'h', sub: 'target 2.5' }, { label: 'PPM on time', value: '92', unit: '%', sub: 'target 97' }, { label: 'SLA breaches', value: '2', unit: '', sub: 'this month', st: 'warn' }, { label: 'Raised by agents', value: '64', unit: '%', sub: 'of all jobs' }],
    main: { title: 'Work orders opened and closed', sub: 'per day · 30 days', legend: [['Opened', 'soft'], ['Closed', 'main']], series: [{ key: 'a', name: 'Opened', color: 'soft', type: 'bar' }, { key: 'b', name: 'Closed', type: 'bar' }], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 21, noise: 4, dec: 0 }, b: { base: 21, noise: 3.5, dec: 0 } }, 'wo'), unit: '', dec: 0 },
    finding: { agent: 'Terminal Engineering Agent', lines: ['Six critical jobs are open: AHU-D2 bearing, baggage bus duct joint, lift 4 doors, hydrant main leak, UPS-03 battery and belt 2 merge guide.', 'Four are booked tonight between 01:00 and 04:00; the hydrant leak has a 48-hour NOC limit.'], facts: [['Tonight', '4 jobs · 01:00–04:00'], ['Hydrant leak', '48 h limit', 'warn'], ['Vendor SLA', 'lift vendor 18 min response'], ['PPM overdue', '11 tasks']], actions: ['Approve tonight’s plan', 'Tell the fire service'] },
    rows: [[
      { title: 'Open work orders by system', sub: 'count', kind: 'rows', data: cats(['HVAC', 'Vertical transport', 'Electrical', 'Plumbing and water', 'Fire', 'Baggage', 'Civil and others'], [14, 5, 6, 4, 2, 3, 3]), unit: 'jobs', dec: 0 },
      { title: 'MTTR by system', sub: 'h · this month', kind: 'chart', data: cats(['HVAC', 'Lifts', 'Electrical', 'Water', 'Fire', 'Baggage'], [3.8, 1.6, 2.9, 4.4, 5.2, 2.1]).map(d => ({ ...d, st: d.v > 4 ? 'warn' : undefined })), colorBy: true, unit: 'h', dec: 1 },
      { title: 'PPM done on time', sub: '% by month', kind: 'chart', data: months(now, { v: { base: 78, drift: 14, noise: 1.2, dec: 0 } }, 'ppm'), unit: '%', dec: 0, yDomain: [60, 100], refs: [{ y: 97, label: 'Target 97', color: 'good' }] }]],
  }),
  'comfort-iaq': now => ({
    tiles: [{ label: 'Zones in band', value: '93', unit: '%', sub: 'target 97' }, { label: 'Warmest zone', value: '25.5', unit: '°C', sub: 'departure lounge', st: 'warn' }, { label: 'Highest CO₂', value: '950', unit: 'ppm', sub: 'security hold', st: 'warn' }, { label: 'Humidity', value: '52', unit: '%', sub: 'all zones avg' }, { label: 'Sensors online', value: '298', unit: '/ 300', sub: '2 batteries low' }],
    main: { title: 'CO₂ by zone', sub: 'ppm · 24 h', legend: [['Security hold', 'warn', 1], ['Departure lounge', 'main', 1], ['Gates pier', 'soft', 1]], series: [{ key: 'a', name: 'Security hold', color: 'warn' }, { key: 'b', name: 'Departure lounge' }, { key: 'c', name: 'Gates pier', color: 'soft' }], kind: 'trend', data: hours(now, 24, { a: { base: 640, noise: 15, cycle: 90, ramp: [0.86, 200], dec: 0 }, b: { base: 620, noise: 12, cycle: 80, dec: 0 }, c: { base: 600, noise: 12, cycle: 70, dec: 0 } }, 'co2'), unit: 'ppm', dec: 0, yDomain: [400, 1100], refs: [{ y: 1000, label: 'Limit 1,000', color: 'bad' }] },
    finding: { agent: 'AHU Comfort Agent', lines: ['The security hold fills faster than its fresh air is set for: the morning bank is 22 % above forecast and AHU-S1 is still on its 30 % night fresh air.', 'Raise AHU-S1 fresh air to 60 % until 09:30 (awaiting approval); departure hall 2 stays warm until the AHU-D2 fan is fixed tonight.'], facts: [['Security hold', '950 ppm', 'warn'], ['Departure lounge', '25.5 °C', 'warn'], ['AHU-S1 fresh air', '30 % → 60 %'], ['Extra power', '≈ 38 kW for 3 h']], actions: ['Approve fresh air', 'Shift load to AHU-D1 and D3'] },
    rows: [[
      { title: 'Temperature by zone and hour', sub: '°C · today', kind: 'heat', rows: ['Check-in', 'Security', 'Departures', 'Gates', 'Arrivals'], cols: Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, '0')}`), values: grid(5, 12, { base: 23.2, noise: 0.5, hot: [[2, 4, 1.4], [2, 5, 1.8], [2, 6, 1.6], [1, 3, 0.9], [1, 4, 1.1]], seed: 'tz', dec: 1 }).map((r, i) => r.map(v => i === 2 ? v + 1.1 : v)), max: 27, unit: '°C', label: 70 },
      { title: 'Comfort complaints', sub: 'per week · 12 weeks', kind: 'chart', data: cats(['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12'], [21, 18, 19, 15, 14, 12, 11, 9, 10, 8, 7, 11]), unit: '', dec: 0 },
      { title: 'Humidity by zone', sub: '% · now', kind: 'chart', data: cats(['Check-in', 'Security', 'Departures', 'Gates', 'Arrivals'], [51, 56, 53, 50, 54]), unit: '%', dec: 0, yDomain: [30, 70], refs: [{ y: 65, label: 'Max 65', color: 'bad' }] }]],
  }),
  'electrical-readiness': now => ({
    tiles: [{ label: 'Hottest joint', value: '83', unit: '°C', sub: 'BD-02 Y phase', st: 'bad' }, { label: 'Lowest UPS backup', value: '16', unit: 'min', sub: 'UPS-03 · min 15', st: 'warn' }, { label: 'DG sets ready', value: '3 / 3', unit: '', sub: 'last test 3 days ago' }, { label: 'UPS on mains', value: '200 / 200', unit: '', sub: '0 on bypass' }, { label: 'Power factor', value: '0.986', unit: '', sub: 'min 0.95' }],
    main: { title: 'Baggage bus duct joint, by phase', sub: '°C · 4 days', legend: [['R', 'base', 1], ['Y', 'bad', 1], ['B', 'soft', 1]], series: [{ key: 'a', name: 'R', color: 'base' }, { key: 'b', name: 'Y', color: 'bad' }, { key: 'c', name: 'B', color: 'soft' }], kind: 'trend', data: hours(now, 96, { a: { base: 49, noise: 0.6, cycle: 4, dec: 1 }, b: { base: 50, noise: 0.6, cycle: 4, ramp: [0.05, 29], dec: 1 }, c: { base: 50, noise: 0.6, cycle: 4, dec: 1 } }, 'bd'), unit: '°C', dec: 0, yDomain: [35, 95], refs: [{ y: 75, label: 'Limit 75', color: 'bad' }] },
    finding: { agent: 'Electrical Safety Agent', lines: ['The Y-phase joint of the baggage bus duct, section 7, runs 33 °C above R and B at the same current: a loose or oxidised joint.', 'Transfer to the standby feeder and torque the joint at 02:00 under permit EP-1207. UPS-03 needs its battery room AC fixed today.'], facts: [['Joint', '83 °C · R 49, B 51', 'bad'], ['Current', '1,450 A, steady'], ['UPS-03 backup', '16 min · min 15', 'warn'], ['Past RCA', 'RCA-2026-019, same pattern']], actions: ['Approve the transfer', 'Fix battery room AC'] },
    rows: [[
      { title: 'UPS backup time', sub: 'min at present load', kind: 'chart', data: cats(['UPS-01', 'UPS-02', 'UPS-03', 'UPS-04'], [31, 27, 16, 29]).map(d => ({ ...d, st: d.v < 18 ? 'warn' : undefined })), colorBy: true, unit: 'min', dec: 0, refs: [{ y: 15, label: 'Min 15', color: 'bad' }] },
      { title: 'Hottest joint by bus duct', sub: '°C · max of R, Y, B', kind: 'chart', data: cats(['BD-01', 'BD-02', 'BD-03'], [53, 83, 51]).map(d => ({ ...d, st: d.v > 75 ? 'bad' : undefined })), colorBy: true, unit: '°C', dec: 0, refs: [{ y: 75, label: 'Limit 75', color: 'bad' }] },
      { title: 'DG readiness', sub: 'fuel % · days since test', kind: 'table', head: ['DG', 'Fuel', 'Battery', 'Since test'], rows: [['DG-01', '84 %', '25.8 V', '3 d'], ['DG-02', '86 %', '25.9 V', '3 d'], ['DG-03', '81 %', '25.7 V', '3 d']] }]],
  }),
});

export default { terminal: Terminal, 'hvac-plant': HvacPlant, 'hvac-control': Control, 'hvac-vibration': Vibration, power: Power, utilities: Utilities, 'vertical-transport': VertTransport, 'terminal-vision': TerminalVision, 'queue-camera': QueueCamera, ...boards };
