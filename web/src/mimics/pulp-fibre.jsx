/* Smart Pulp & Fibre (Tapti Cellulose, Ukai): spinneret break map, pulp lot trace, plant flows, camera wall, tow camera and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- spinneret map: 2 machines × 2 sides × 48 positions ---------------- */
const HOTPOS = { 37: 6, 38: 7, 39: 8, 40: 7, 41: 5 };
/** Breaks in the last 4 h at a position. Machine 2 side B positions 37–41 scale with the live break rate. */
function posBreaks(mc, side, n, live) {
  if (mc === 'SP-02' && side === 'B' && HOTPOS[n]) return Math.round(HOTPOS[n] * Math.min(1, (live - 4.5) / 9));
  const r = R(`pb${mc}${side}${n}`); return r > 0.86 ? 1 : r > 0.97 ? 2 : 0;
}
const bCol = v => (v >= 5 ? '#e5484d' : v >= 3 ? '#f0a43a' : v >= 1 ? '#a9c7ef' : '#e9eef4');

function SpinMap({ c }) {
  const m = useMimic(); const live = m.read('SP-02', 'breaks').v ?? 13.5;
  const rows = [['SP-01', 'A'], ['SP-01', 'B'], ['SP-02', 'A'], ['SP-02', 'B']]; const X0 = 96, CW = 17.4;
  const list = rows.flatMap(([mc, s]) => Array.from({ length: 48 }, (_, k) => ({ mc, s, n: k + 1, v: posBreaks(mc, s, k + 1, live) }))).sort((a, b) => b.v - a.v);
  const hot = list.filter(x => x.v >= 3).length;
  return <g>
    <Title x={16} y={28}>Spinneret map · filament breaks at all 192 spinnerets, last 4 hours, from the bath cameras</Title>
    <rect x={12} y={40} width={916} height={426} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
    {Array.from({ length: 48 }, (_, k) => (k % 4 === 3 || k === 0) && <text key={k} x={X0 + k * CW + CW / 2} y={64} textAnchor="middle" style={{ ...T(8.5, 400, MUT), ...MONO }}>{k + 1}</text>)}
    {rows.map(([mc, s], r) => { const y = 74 + r * 92 + (r > 1 ? 14 : 0); const st = m.assetState(mc);
      return <g key={mc + s} onClick={() => m.select(mc)} style={{ cursor: 'pointer' }}>
        {s === 'A' && <text x={24} y={y + 10} style={T(12, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)')}>{mc}</text>}
        <text x={24} y={y + (s === 'A' ? 28 : 18)} style={T(10, 400, MUT)}>side {s}</text>
        {Array.from({ length: 48 }, (_, k) => { const v = posBreaks(mc, s, k + 1, live); return <g key={k}>
          <rect x={X0 + k * CW + 1} y={y} width={CW - 2} height={58} rx="3" style={{ fill: bCol(v) }} />
          <circle cx={X0 + k * CW + CW / 2} cy={y + 12} r="4.2" style={{ fill: 'none', stroke: '#6b7580', strokeWidth: 1 }} />
          {v > 0 && <text x={X0 + k * CW + CW / 2} y={y + 44} textAnchor="middle" style={{ ...T(9.5, 700, v >= 3 ? '#fff' : '#33475b'), ...NUM }}>{v}</text>}</g>; })}
      </g>; })}
    <line x1={20} y1={262} x2={920} y2={262} style={{ stroke: 'var(--m-eq-3)', strokeDasharray: '4 4' }} />
    {[['0', '#e9eef4'], ['1–2', '#a9c7ef'], ['3–4', '#f0a43a'], ['5 +', '#e5484d']].map(([l, col], i) => <g key={l}><rect x={X0 + i * 80} y={442} width={12} height={12} rx="2" style={{ fill: col }} /><text x={X0 + 18 + i * 80} y={452} style={T(10)}>{l}</text></g>)}
    <text x={X0 + 340} y={452} style={T(10, 400, MUT)}>breaks in the last 4 h at each spinneret · ○ = spinneret face camera</text>

    <LiveTile a="SP-02" t="breaks" x={940} y={40} w={160} h={62} label="Breaks, machine 2" sub="limit 8 an hour" />
    <LiveTile a="SP-01" t="breaks" x={1108} y={40} w={160} h={62} label="Breaks, machine 1" sub="limit 8 an hour" />
    <LiveTile a="SP-02" t="press" x={940} y={110} w={160} h={62} label="Spinneret pressure, M2" sub="positions 37–41 at 4.4" />
    <Tile x={1108} y={110} w={160} h={62} label="Positions at 3 +" value={hot} unit="of 192" sub="last 4 h" st={hot > 2 ? 'bad' : 'good'} />
    <Panel x={940} y={182} w={328} h={284} title="Worst positions" sub="last 4 h" />
    <text x={952} y={222} style={T(9.5, 700, MUT)}>MACHINE</text><text x={1022} y={222} style={T(9.5, 700, MUT)}>POS.</text><text x={1068} y={222} style={T(9.5, 700, MUT)}>BREAKS</text><text x={1124} y={222} style={T(9.5, 700, MUT)}>CAUSE</text>
    {list.slice(0, 8).map((p, i) => { const y = 244 + i * 26; const bad = p.v >= 5; const w = p.v >= 3;
      return <g key={p.mc + p.s + p.n} onClick={() => m.select(p.mc)} style={{ cursor: 'pointer' }}><text x={952} y={y} style={{ ...T(11, 700, bad ? BAD : w ? WARN_T : 'var(--m-text)'), ...MONO }}>{p.mc}</text>
        <text x={1022} y={y} style={{ ...T(11), ...NUM }}>{p.s}{p.n}</text><text x={1068} y={y} style={{ ...T(11, 700), ...NUM }}>{p.v}</text>
        <text x={1124} y={y} style={T(10.5)}>{p.mc === 'SP-02' && p.s === 'B' && HOTPOS[p.n] ? 'Gel · filter blinding' : 'Single break'}</text></g>; })}

    <Panel x={12} y={478} w={450} h={270} title="Spin bath and viscose" sub="what decides the breaks" />
    {[['SP-01', 'acid', 'Bath acid, M1', 'g/l', 1], ['SP-02', 'acid', 'Bath acid, M2', 'g/l', 1], ['SP-02', 'zn', 'Bath zinc, M2', 'g/l', 1], ['SP-02', 'btemp', 'Bath temperature, M2', '°C', 1], ['VP-01', 'kw', 'Viscose filterability (Kw)', '', 0], ['VP-01', 'ripe', 'Ripening index', '', 1]].map(([a, t, l, u, d], i) => { const r = m.read(a, t);
      return <g key={a + t} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}><text x={26} y={522 + i * 36} style={T(10.5)}>{l}</text>
        <text x={448} y={522 + i * 36} textAnchor="end" style={{ ...T(12, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, d)} {u}</text>
        <HBar x={210} y={513 + i * 36} w={150} h={8} f={Math.min(1, (r.v ?? 0) / ((r.def?.hi ?? r.v * 1.3) * 1.1))} col={r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : 'var(--m-edge)'} /></g>; })}
    <Panel x={474} y={478} w={454} h={270} title="How breaks are counted" />
    {['A camera over each bath trough looks at the spinneret face and the filament bundle.', 'A break shows as a loose filament end or a lap on the godet; each is counted with its position.', 'Position pressure from the metering pumps tells a blinding filter from a bath problem.', 'Before: the operator walked the machine every hour. Now: every break, every position.'].map((l, i) =>
      <g key={i}><text x={488} y={520 + i * 46} style={T(10.5, 700)}>{i + 1}.</text>{l.match(/.{1,62}(\s|$)/g).map((s, k) => <text key={k} x={506} y={520 + i * 46 + k * 15} style={T(10.5)}>{s.trim()}</text>)}</g>)}
    <EventCard c={c} a="SP-02" x={940} y={478} w={328} h={270} n={48} />
  </g>;
}
function SpinneretMap({ c }) { return <Mimic c={c} w={1280} h={760} note="breaks from the spinneret cameras; pressure and bath from the DCS; Kw from the lab"><SpinMap c={c} /></Mimic>; }

/* ---------------- pulp lot trace ---------------- */
function LotTrace({ c }) {
  const m = useMimic();
  const steps = [
    { a: 'DIG-01', n: 'Digester cook C-1187', when: 'Thu 22:40', rows: [['H-factor', '742 · plan 820', 'bad'], ['Kappa', '10.4', 'warn'], ['R18', `${nf(m.read('DIG-01', 'r18').v, 1)} %`, m.read('DIG-01', 'r18').st]], note: 'steam header dip cut the cook short' },
    { a: 'BL-01', n: 'Bleaching', when: 'Fri 04:10', rows: [['Viscosity', `${nf(m.read('BL-01', 'visc').v, 0)} cP`, m.read('BL-01', 'visc').st], ['Brightness', '91.3 % ISO', 'good'], ['ClO₂', '18.6 kg/t', 'good']], note: 'viscosity at the low end' },
    { a: 'PM-01', n: 'Pulp lot P-2611-14', when: 'Fri 09:00', rows: [['Tonnes', '312 t', 'good'], ['Moisture', '10.1 %', 'good'], ['Reactivity (Fock)', '62 % · normal 74', 'bad']], note: 'released to steeping Sat 06:00' },
    { a: 'VP-01', n: 'Steeping and xanthation', when: 'Sat 06:00 →', rows: [['CS₂ dose', `${nf(m.read('VP-01', 'cs2').v, 1)} %`, 'good'], ['Ripening', `${nf(m.read('VP-01', 'ripe').v, 1)}`, 'good'], ['Cellulose', `${nf(m.read('VP-01', 'cell').v, 2)} %`, 'good']], note: 'normal dose is not enough for this lot' },
    { a: 'VP-01', n: 'Filtration', when: 'Sat 09:00 →', rows: [['Kw', `${nf(m.read('VP-01', 'kw').v, 0)} · limit 400`, m.read('VP-01', 'kw').st], ['Filter press changes', '7 · normal 3', 'bad'], ['Gel count', '41 /g · normal 12', 'bad']], note: 'gel passes the filters' },
    { a: 'SP-02', n: 'Spinning machine 2', when: 'now', rows: [['Breaks', `${nf(m.read('SP-02', 'breaks').v, 1)} /h`, m.read('SP-02', 'breaks').st], ['Positions', '37–41 side B', 'bad'], ['Pressure', `${nf(m.read('SP-02', 'press').v, 2)} bar`, m.read('SP-02', 'press').st]], note: 'older candle filters on side B' },
  ];
  return <g>
    <Title x={16} y={28}>Pulp lot P-2611-14 · from the digester cook to the spinnerets and bales</Title>
    {steps.map((s, i) => { const x = 12 + i * 211; const st = s.rows.some(r => r[2] === 'bad') ? 'bad' : s.rows.some(r => r[2] === 'warn') ? 'warn' : 'good';
      return <g key={i} onClick={() => m.select(s.a)} style={{ cursor: 'pointer' }}>
        {i > 0 && <path d={`M${x - 14} 150 l10 0 m-5 -5 l5 5 l-5 5`} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 2.4 }} />}
        <rect x={x} y={44} width={198} height={232} rx="8" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'good' ? 'var(--m-eq-3)' : st === 'bad' ? BAD : WARN, strokeWidth: st === 'good' ? 1 : 1.8 }} />
        <text x={x + 12} y={66} style={{ ...T(9.5, 700, MUT), ...MONO }}>STEP {i + 1} · {s.a}</text>
        <text x={x + 12} y={86} style={T(12, 700)}>{s.n}</text>
        <text x={x + 12} y={102} style={T(9.5, 400, MUT)}>{s.when}</text>
        {s.rows.map(([l, v, rs], k) => <g key={l}><text x={x + 12} y={132 + k * 36} style={T(9.5, 400, MUT)}>{l}</text>
          <text x={x + 12} y={148 + k * 36} style={{ ...T(12, 700, rs === 'bad' ? BAD : rs === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{v}</text></g>)}
        <line x1={x + 12} y1={244} x2={x + 186} y2={244} style={{ stroke: 'var(--m-eq-2)' }} />
        <text x={x + 12} y={262} style={T(9.5, st === 'good' ? 400 : 700, st === 'good' ? MUT : st === 'bad' ? BAD : WARN_T)}>{s.note}</text>
      </g>; })}
    <Panel x={12} y={290} w={620} h={200} title="Where the lot is now" sub="312 t · used in steeping since Sat 06:00" />
    <HBar x={26} y={334} w={480} h={14} f={0.64} col="var(--brand)" /><text x={516} y={346} style={{ ...T(12, 700), ...NUM }}>64 % used</text>
    {[['Used in viscose', '200 t', 'about 9 h of lot left'], ['Fibre spun from it', '186 t', 'machines 1 and 2'], ['Bales made', '372', '3.1 % B-grade · normal 1.4 %'], ['Blend advice', '1 : 2 with P-2611-12', 'until the lot is used']].map(([l, v, s], i) =>
      <g key={l}><text x={26 + (i % 2) * 300} y={382 + Math.floor(i / 2) * 52} style={T(10, 400, MUT)}>{l}</text><text x={26 + (i % 2) * 300} y={402 + Math.floor(i / 2) * 52} style={{ ...T(14, 700), ...NUM }}>{v}</text>
        <text x={26 + (i % 2) * 300} y={418 + Math.floor(i / 2) * 52} style={T(9.5, 400, MUT)}>{s}</text></g>)}
    <Panel x={644} y={290} w={284} h={200} title="What the agent links" />
    {['Cook record to pulp lot (SAP batch)', 'Pulp lot to steeping charge (DCS)', 'Viscose batch to spinning machine', 'Machine and side to bale number', 'Bale to customer delivery'].map((l, i) => <g key={l}><circle cx={662} cy={330 + i * 30} r="4" style={{ fill: GOOD }} /><text x={674} y={334 + i * 30} style={T(10.5)}>{l}</text></g>)}
    <EventCard c={c} a="VP-01" x={940} y={290} w={328} h={458} n={48} />
    <Panel x={12} y={502} w={916} h={246} title="What it costs and what to do" />
    <Tile x={26} y={540} w={170} h={64} label="Extra breaks" value="+9" unit="per hour" sub="machine 2" st="bad" />
    <Tile x={204} y={540} w={170} h={64} label="B-grade from the lot" value="5.8" unit="t" sub="₹2.4 lakh lost value" st="warn" />
    <Tile x={382} y={540} w={170} h={64} label="Extra CS₂ to fix it" value="1.8" unit="t" sub="₹1.3 lakh" />
    <Tile x={560} y={540} w={170} h={64} label="Cooks at risk" value="2" unit="more" sub="same steam dip" st="warn" />
    <Tile x={738} y={540} w={176} h={64} label="Time to fix" value="9" unit="h" sub="until the lot is used" />
    {['Raise CS₂ to 30 % and dissolve 20 minutes longer until the lot is used.', 'Blend the lot 1 : 2 with P-2611-12 at steeping.', 'Change candle filters 33–48 on machine 2; spinnerets 37–41 at doffing.', 'Hold the H-factor at 820: alarm the digester when steam dips below 14 bar.'].map((l, i) =>
      <text key={i} x={26} y={636 + i * 26} style={T(11)}>{i + 1}. {l}</text>)}
  </g>;
}
function LotTraceM({ c }) { return <Mimic c={c} w={1280} h={760} note="batch links from SAP and the DCS; properties from the lab"><LotTrace c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const FibreFlow = makeFlow({ title: 'Plant flow · wood to fibre bale, with CS₂ recovery and the acid station', note: 'DCS, lab and CEMS values',
  zones: [
    { label: 'DISSOLVING PULP MILL', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'DIG-01', kind: 'column', label: 'Digester', vals: [['kappa', 'Kappa'], ['r18', 'R18']] }, { a: 'BL-01', kind: 'tank', label: 'Bleach plant', vals: [['bright', 'Brightness'], ['visc', 'Viscosity']] }, { a: 'PM-01', kind: 'roll', label: 'Pulp machine', vals: [['rate', 'Pulp'], ['moist', 'Moisture']] }, { a: 'VP-01', kind: 'reactor', label: 'Viscose preparation', vals: [['kw', 'Filterability'], ['cs2', 'CS₂ dose']] }] },
    { label: 'SPINNING TO BALE', x: 12, y: 346, w: 600, h: 300, units: [{ a: 'SP-02', kind: 'extruder', label: 'Spinning machine 2', vals: [['breaks', 'Breaks'], ['acid', 'Bath acid']] }, { a: 'AT-01', kind: 'conveyor', label: 'After-treatment and cutter', vals: [['tenacity', 'Tenacity'], ['denier', 'Denier CV']] }, { a: 'DRY-01', kind: 'dryer', label: 'Fibre dryer', vals: [['moist', 'Moisture'], ['rate', 'Output']] }] },
    { label: 'RECOVERY', x: 624, y: 346, w: 304, h: 300, link: false, units: [{ a: 'CS2-01', kind: 'column', label: 'CS₂ recovery', vals: [['rec', 'Recovery'], ['stack', 'Stack CS₂']] }, { a: 'ACID-01', kind: 'boiler', label: 'Acid station', vals: [['evap', 'Evaporation'], ['dt', 'ΔT']] }] }],
  side: { title: 'Plant now', tiles: [['DRY-01', 'rate', 'Fibre output', 't/d'], ['SP-02', 'breaks', 'Breaks, machine 2', 'limit 8/h'], ['VP-01', 'kw', 'Viscose Kw', 'limit 400'], ['CS2-01', 'stack', 'Stack CS₂', 'limit 250']], event: 'SP-02', eventH: 250,
    notes: ['Each 100 Kw of viscose filterability adds about 3 breaks an hour on the spinning machines.'] } });
const PulpMill = makeFlow({ title: 'Dissolving pulp mill · digester, bleaching and pulp machine', note: 'DCS values; R18, viscosity and brightness from the lab',
  zones: [
    { label: 'COOKING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'DIG-01', kind: 'column', label: 'Prehydrolysis kraft digester', vals: [['hfactor', 'H-factor'], ['temp', 'Cooking temp'], ['kappa', 'Kappa']] }, { a: 'DIG-01', kind: 'tank', label: 'Blow tank and washing', vals: [['r18', 'R18']] }] },
    { label: 'BLEACHING AND DRYING', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'BL-01', kind: 'tank', label: 'Bleach plant D0-Eop-D1-P', vals: [['bright', 'Brightness'], ['clo2', 'ClO₂'], ['visc', 'Viscosity']] }, { a: 'PM-01', kind: 'roll', label: 'Pulp drying machine', vals: [['rate', 'Pulp'], ['moist', 'Moisture'], ['steam', 'Steam per t']] }] }],
  side: { title: 'Pulp mill', tiles: [['DIG-01', 'r18', 'R18', 'min 94.5 %'], ['DIG-01', 'hfactor', 'H-factor', 'plan 820'], ['BL-01', 'visc', 'Pulp viscosity', '480–560 cP'], ['PM-01', 'rate', 'Pulp', 't/d']], event: 'VP-01', eventH: 250,
    notes: ['A short cook gives low R18 and low reactivity pulp that filters badly in the viscose plant two days later.'] } });
const SpinRecovery = makeFlow({ title: 'Spinning, acid station and CS₂ recovery', note: 'DCS values; breaks from the cameras; stack from CEMS',
  zones: [
    { label: 'SPINNING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'VP-01', kind: 'tank', label: 'Viscose to spinning', vals: [['kw', 'Filterability'], ['ripe', 'Ripening']] }, { a: 'SP-01', kind: 'extruder', label: 'Spinning machine 1', vals: [['breaks', 'Breaks'], ['acid', 'Bath acid'], ['zn', 'Zinc']] }, { a: 'SP-02', kind: 'extruder', label: 'Spinning machine 2', vals: [['breaks', 'Breaks'], ['press', 'Pressure'], ['acid', 'Bath acid']] }] },
    { label: 'ACID STATION AND CS₂ RECOVERY', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'ACID-01', kind: 'boiler', label: 'Bath evaporator', vals: [['evap', 'Evaporation'], ['dt', 'ΔT fouling'], ['ss', 'Sodium sulphate']] }, { a: 'CS2-01', kind: 'hx', label: 'Condensers', vals: [['rec', 'Recovery']] }, { a: 'CS2-01', kind: 'column', label: 'Carbon beds and stack', vals: [['steam', 'Bed steam'], ['stack', 'Stack CS₂'], ['h2s', 'Stack H₂S']] }] }],
  side: { title: 'Spinning and recovery', tiles: [['SP-01', 'acid', 'Bath acid, M1', 'min 118 g/l'], ['ACID-01', 'dt', 'Evaporator ΔT', 'boil out at 16'], ['CS2-01', 'stack', 'Stack CS₂', 'limit 250'], ['CS2-01', 'rec', 'CS₂ recovery', 'min 90 %']], event: 'CS2-01', eventH: 250,
    notes: ['Bed 3 steam valve sticks at 60 %: the stack CS₂ steps up each time bed 3 is on line.'] } });

/* ---------------- cameras ---------------- */
const FibreVision = makeWall({ title: 'Fibre plant vision · spinnerets, tow, cutter, bales, stack and PPE',
  cams: [
    { id: 'SPN-2B-39', a: 'SP-02', t: 'breaks', scene: 'web', o: { tear: true, colour: '#e8e2d0' }, title: 'Spinneret camera · M2 side B, position 39', loc: 'Spinning machine 2 · bath trough', good: 'Filaments even', bad: 'Filament break', det: ['Break and lap 0.88', 'Bundle even'], status: r => `Machine 2 ${nf(r.v, 1)} breaks an hour · limit 8` },
    { id: 'SPN-1A-12', a: 'SP-01', t: 'breaks', scene: 'web', o: { colour: '#e8e2d0' }, title: 'Spinneret camera · M1 side A, position 12', loc: 'Spinning machine 1 · bath trough', good: 'Filaments even', bad: 'Filament break', det: ['Break', 'Bundle even 0.95'], status: r => `Machine 1 ${nf(r.v, 1)} breaks an hour` },
    { id: 'TOW-01', a: 'AT-01', t: 'denier', scene: 'web', o: { colour: '#f1ede2' }, title: 'Fibre tow before the cutter', loc: 'After-treatment · cutter infeed', good: 'Tow even', bad: 'Lap in tow', det: ['Lap', 'Tow even'], status: () => 'No laps or knots in the last hour' },
    { id: 'BALE-01', a: 'DRY-01', t: 'moist', scene: 'parts', o: { shape: 'bag', colour: '#d9d2bf', mark: '250 kg' }, title: 'Bale press and wrapping', loc: 'Baling line', good: 'Bale OK', bad: 'Wet bale', det: ['Moisture 12.6 %', 'Bale OK'], status: r => `Fibre moisture ${nf(r.v, 1)} % · max 12 %` },
    { id: 'STK-CS2', a: 'CS2-01', t: 'stack', scene: 'smoke', o: { kind: 'stack' }, title: 'CS₂ recovery stack', loc: 'Recovery plant', good: 'No plume', bad: 'Plume', det: ['Vapour plume', 'No plume'], status: r => `Stack CS₂ ${nf(r.v, 0)} mg/Nm³ · limit 250` },
    { id: 'PPE-SPN', scene: 'ppe', o: {}, title: 'Spinning hall · respirators at the bath', loc: 'Machine 2 operating floor', good: 'PPE OK', bad: 'PPE missing', det: ['Respirator missing', 'Respirators and goggles on'], status: () => 'Two people at machine 2 doffing · respirators on' },
  ] });
const TowInspection = makeInspect({ title: 'Fibre tow camera · laps, knots and over-length fibre before the cutter',
  cam: { id: 'TOW-01', a: 'AT-01', t: 'denier', scene: 'web', o: { tear: true, colour: '#f1ede2' }, force: 'warn', title: 'Tow camera · cutter infeed', loc: 'After-treatment · 180 m/min', good: 'Tow even', bad: 'Lap in tow', det: ['Lap 0.81', 'Tow even 0.96'] },
  tiles: [['AT-01', 'tenacity', 'Tenacity', 'min 25 cN/tex'], ['AT-01', 'denier', 'Denier CV', 'max 6 %'], ['AT-01', 'finish', 'Finish oil', '0.26–0.40 %'], ['DRY-01', 'moist', 'Dryer exit moisture', 'max 12 %']],
  defects: [['Laps from machine 2', 21, 15], ['Knots', 9], ['Thick filament', 7], ['Over-length fibre', 4], ['Oil spots', 2]],
  decision: ['A-grade · to baling', 'Watch · laps from machine 2 side B'],
  stats: [['Tow today', ['612', 't', 'inspected']], ['A-grade', ['94.6', '%', 'target 96.5 %']], ['Laps', ['21', '', 'today', 'warn']], ['Model', ['97.1', '%', 'agreement with lab']], ['Frame to alarm', ['0.4', 's', '']]],
  how: ['A line-scan camera images the full width of the tow at 180 m/min.', 'Laps, knots and thick filaments show as bright lumps on the even tow.', 'Each fault is tied to the spinning machine and side by tow timing.', 'Faults above 15 an hour from one side raise a check on that side.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'spin-breaks': now => ({
    tiles: [{ label: 'Breaks, machine 2', value: '13.5', unit: 'per hour', sub: 'limit 8', st: 'bad' }, { label: 'Breaks, machine 1', value: '5.1', unit: 'per hour', sub: 'limit 8' }, { label: 'Positions at 3 +', value: '5', unit: 'of 192', sub: 'all M2 side B 37–41', st: 'bad' }, { label: 'B-grade from breaks', value: '3.1', unit: '%', sub: 'normal 1.4 %', st: 'warn' }, { label: 'Cost of breaks', value: '₹3.6', unit: 'lakh / day', sub: 'B-grade and downtime' }],
    main: { title: 'Breaks an hour, both machines', sub: '24 h', legend: [['Machine 2', 'main', 1], ['Machine 1', 'soft', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 4.5, step: [0.58, 9], noise: 0.6, dec: 1 }, b: { base: 4.6, noise: 0.5, dec: 1 } }, 'brk'), unit: 'per h', dec: 1, refs: [{ y: 8, label: 'Limit 8', color: 'bad' }], series: [{ key: 'a', name: 'Machine 2' }, { key: 'b', name: 'Machine 1', color: 'soft' }] },
    finding: { agent: 'Spinning Agent', lines: ['Breaks on machine 2 come from gel in the viscose blinding the older candle filters ahead of positions 37–41.', 'Change filters 33–48 and spinnerets 37–41 at doffing, and fix the viscose (Kw 470).'], facts: [['Breaks at 37–41', '61 % of machine 2', 'bad'], ['Pressure at 37–41', '4.4 bar · rest 3.6'], ['Machine 1, new filters', '5.1 an hour']], actions: ['Change filters 33–48', 'Spinnerets 37–41', 'Fix viscose Kw'] },
    rows: [[
      { title: 'Breaks by position, machine 2 side B', sub: 'last 4 h · positions 30–48', kind: 'chart', data: cats(Array.from({ length: 19 }, (_, i) => String(30 + i)), Array.from({ length: 19 }, (_, i) => HOTPOS[30 + i] || (R(`bp${i}`) > 0.7 ? 1 : 0))).map(d => ({ ...d, st: d.v >= 5 ? 'bad' : d.v >= 3 ? 'warn' : undefined })), colorBy: true, unit: 'breaks', dec: 0 },
      { title: 'Breaks by cause', sub: 'camera and operator · 24 h', kind: 'rows', data: cats(['Gel / filter blinding', 'Bath chemistry', 'Spinneret worn', 'Godet lap', 'Unknown'], [148, 22, 14, 18, 9]), unit: 'breaks' },
      { title: 'Breaks against viscose Kw', sub: 'per h · by Kw band · 90 days', kind: 'chart', data: cats(['< 250', '250–300', '300–350', '350–400', '400–450', '> 450'], [3.9, 4.4, 5.6, 7.1, 10.2, 13.1]), unit: 'per h', dec: 1 }]],
  }),
  'viscose-quality': now => ({
    tiles: [{ label: 'Filterability Kw', value: '470', unit: '', sub: 'limit 400', st: 'bad' }, { label: 'Ripening index', value: '9.8', unit: '', sub: 'band 8.5–11' }, { label: 'Cellulose in viscose', value: '8.9', unit: '%', sub: 'band 8.6–9.2' }, { label: 'CS₂ dose', value: '28', unit: '% on cellulose', sub: 'advice 30 % for this lot' }, { label: 'Filter press changes', value: '7', unit: 'today', sub: 'normal 3', st: 'warn' }],
    main: { title: 'Filterability and CS₂ dose', sub: '48 h', legend: [['Kw', 'main', 1], ['CS₂ % × 10', 'soft', 1]], kind: 'trend', data: hours(now, 48, { k: { base: 280, step: [0.71, 190], noise: 10, dec: 0 }, c: { base: 280, noise: 3, dec: 0 } }, 'kw'), unit: 'Kw', dec: 0, refs: [{ y: 400, label: 'Limit 400', color: 'bad' }], series: [{ key: 'k', name: 'Kw' }, { key: 'c', name: 'CS₂ × 10', color: 'soft' }] },
    finding: { agent: 'Viscose Agent', lines: ['Pulp lot P-2611-14 from a short cook has low reactivity: at 28 % CS₂ the xanthation is incomplete and gel passes the filters.', 'Raise CS₂ to 30 %, dissolve 20 minutes longer and blend the lot 1 : 2 until it is used up.'], facts: [['Lot R18', '94.4 % · normal 95.2', 'bad'], ['Lot reactivity', '62 % · normal 74', 'bad'], ['Lot left', 'about 9 h']], actions: ['CS₂ to 30 %', 'Dissolve +20 min', 'Blend 1 : 2'] },
    rows: [[
      { title: 'Kw by pulp lot', sub: 'last 8 lots', kind: 'chart', data: cats(['P-07', 'P-08', 'P-09', 'P-10', 'P-11', 'P-12', 'P-13', 'P-14'], [268, 291, 275, 302, 284, 279, 296, 470]).map(d => ({ ...d, st: d.v > 400 ? 'bad' : undefined })), colorBy: true, unit: 'Kw', dec: 0 },
      { title: 'Kw against pulp R18', sub: 'by R18 band · 1 year', kind: 'chart', data: cats(['94.2', '94.5', '94.8', '95.1', '95.4', '95.7'], [510, 420, 340, 290, 260, 250]), unit: 'Kw', dec: 0 },
      { title: 'Ripening index by batch', sub: 'last 10 batches', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [9.6, 9.9, 9.7, 10.1, 9.8, 9.6, 9.9, 9.7, 9.8, 9.8]), unit: '', dec: 1, yDomain: [8, 11.5] }]],
  }),
  'fibre-quality': now => ({
    tiles: [{ label: 'A-grade fibre', value: '94.6', unit: '%', sub: 'target 96.5 %' }, { label: 'Tenacity, M1', value: '25.6', unit: 'cN/tex', sub: 'min 25 · was 26.4', st: 'warn' }, { label: 'Tenacity, M2', value: '26.3', unit: 'cN/tex', sub: 'min 25' }, { label: 'Denier CV', value: '4.2', unit: '%', sub: 'max 6 %' }, { label: 'Whiteness', value: '86', unit: '%', sub: 'min 84 %' }],
    main: { title: 'Fibre tenacity by machine', sub: 'cN/tex · 14 days', legend: [['Machine 1', 'main', 1], ['Machine 2', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 26.5, drift: -0.9, noise: 0.12, dec: 1, curve: 2 }, b: { base: 26.4, noise: 0.12, dec: 1 } }, 'ten'), unit: 'cN/tex', dec: 1, yDomain: [24.5, 27.5], refs: [{ y: 25, label: 'Min 25', color: 'bad' }], series: [{ key: 'a', name: 'Machine 1' }, { key: 'b', name: 'Machine 2', color: 'soft' }] },
    finding: { agent: 'Spinning Agent', lines: ['Machine 1 tenacity is falling with its spin bath acid: the bath evaporator is scaled and the bath dilutes.', 'Raise acid make-up by 4 % now and boil out evaporator effect 2 at the next window.'], facts: [['Bath acid, M1', '116.5 g/l · min 118', 'warn'], ['Evaporator ΔT', '15 °C · was 11'], ['Evaporation', '34 t/h · was 38']], actions: ['Make-up +4 %', 'Boil out effect 2'] },
    rows: [[
      { title: 'Grade split', sub: '% of fibre · this week', kind: 'rows', data: cats(['A-grade', 'B-grade', 'Waste fibre'], [94.6, 4.1, 1.3]), unit: '%', dec: 1 },
      { title: 'Faults by class', sub: 'this week', kind: 'rows', data: cats(['Filament breaks and laps', 'Low tenacity', 'Denier variation', 'Fibre too wet', 'Low whiteness', 'Over-length'], [340, 72, 54, 41, 28, 19]), unit: 'faults' },
      { title: 'Tenacity against bath acid', sub: 'cN/tex · by g/l · 90 days', kind: 'chart', data: cats(['114', '116', '118', '120', '122', '124'], [25.1, 25.5, 25.9, 26.2, 26.4, 26.5]), unit: 'cN/tex', dec: 1, yDomain: [24.5, 27] }]],
  }),
  'cs2-emissions': now => ({
    tiles: [{ label: 'Stack CS₂', value: '262', unit: 'mg/Nm³', sub: 'limit 250', st: 'bad' }, { label: 'CS₂ recovery', value: '89', unit: '%', sub: 'target 92 %', st: 'warn' }, { label: 'CS₂ lost today', value: '2.6', unit: 't extra', sub: '₹1.9 lakh' }, { label: 'CS₂ consumption', value: '86', unit: 'kg/t fibre', sub: 'target 80' }, { label: 'H₂S at stack', value: '3.2', unit: 'mg/Nm³', sub: 'limit 5' }],
    main: { title: 'Stack CS₂ and the bed on line', sub: '24 h', kind: 'chart', data: hours(now, 24, { v: { base: 140, step: [0.67, 110], noise: 10, dec: 0 } }, 'stk').map((d, i) => ({ ...d, st: d.v > 250 ? 'bad' : d.v > 200 ? 'warn' : undefined })), colorBy: true, unit: 'mg/Nm³', dec: 0, yDomain: [0, 320], refs: [{ y: 250, label: 'Limit 250', color: 'bad' }] },
    finding: { agent: 'Emissions Agent', lines: ['The stack steps up each time carbon bed 3 is on line: its steam valve opens only 60 % so the bed is not fully regenerated.', 'Run on beds 1 and 2 at reduced air for 4 hours while the actuator is repaired; report the exceedance.'], facts: [['Bed 3 steam', '6.2 t/h · others 9.5', 'bad'], ['Valve feedback', '60 % at 100 % output', 'bad'], ['Hours above limit', '3 today']], actions: ['Bed 3 off line', 'Repair actuator', 'File exceedance'] },
    rows: [[
      { title: 'Breakthrough by bed', sub: 'stack CS₂ at end of cycle · mg/Nm³', kind: 'chart', data: cats(['Bed 1', 'Bed 2', 'Bed 3', 'Bed 4'], [128, 136, 290, 141]).map(d => ({ ...d, st: d.v > 250 ? 'bad' : undefined })), colorBy: true, unit: 'mg/Nm³', dec: 0 },
      { title: 'CS₂ per tonne fibre by month', sub: 'kg/t', kind: 'chart', data: months(now, { v: { base: 92, drift: -6, noise: 0.8, dec: 0 } }, 'cs2m'), unit: 'kg/t', dec: 0, yDomain: [75, 95] },
      { title: 'H₂S in the work area', sub: 'ppm · spinning hall zones', kind: 'chart', data: cats(['M1 A', 'M1 B', 'M2 A', 'M2 B', 'Cutter', 'Acid st.'], [2.1, 2.4, 2.6, 3.4, 1.2, 1.8]), unit: 'ppm', dec: 1, refs: [{ y: 5, label: 'TLV 5 ppm', color: 'bad' }] }]],
  }),
  'steam-water': now => ({
    tiles: [{ label: 'Steam per tonne fibre', value: '13.6', unit: 't/t', sub: 'target 12.8' }, { label: 'Water per tonne fibre', value: '48', unit: 'm³/t', sub: 'target 42' }, { label: 'Dryer steam', value: '2.55', unit: 't/t', sub: 'normal 2.4', st: 'warn' }, { label: 'Power', value: '62', unit: 'MW', sub: '1.75 MWh/t' }, { label: 'Energy bill', value: '₹410', unit: 'crore / yr', sub: 'steam and power' }],
    main: { title: 'Steam per tonne fibre', sub: 't/t · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 14, drift: -0.4, noise: 0.1, dec: 2 } }, 'stm'), unit: 't/t', dec: 1, refs: [{ y: 12.8, label: 'Target 12.8', color: 'bad' }] },
    finding: { agent: 'Energy & Utilities Agent', lines: ['Three failed-closed traps flood dryer zone 3: the dryer uses 6 % more steam and the fibre still leaves wet.', 'The scaled acid evaporator also needs more steam per tonne of water removed.'], facts: [['Dryer zone 3', '8 °C cold', 'warn'], ['Evaporator steam economy', '2.1 · design 2.6', 'warn'], ['Saving if fixed', '0.5 t/t · ₹7 crore a year']], actions: ['Replace zone 3 traps', 'Boil out evaporator'] },
    rows: [[
      { title: 'Steam by plant', sub: '% of steam', kind: 'rows', data: cats(['Acid station evaporators', 'Viscose and spinning', 'Fibre dryers', 'Pulp mill', 'CS₂ recovery'], [31, 22, 19, 18, 10]), unit: '%' },
      { title: 'Water per tonne by month', sub: 'm³/t', kind: 'chart', data: months(now, { v: { base: 55, drift: -7, noise: 0.6, dec: 0 } }, 'wtr'), unit: 'm³/t', dec: 0, yDomain: [35, 60] },
      { title: 'Where steam is lost', sub: 't/h', kind: 'rows', data: cats(['Failed traps', 'Evaporator fouling', 'Vents', 'Insulation', 'Condensate not returned'], [3.2, 4.1, 1.6, 1.1, 2.4]), unit: 't/h', dec: 1 }]],
  }),
  'pulp-quality': now => ({
    tiles: [{ label: 'R18', value: '94.4', unit: '%', sub: 'min 94.5 · last cook', st: 'bad' }, { label: 'Pulp viscosity', value: '498', unit: 'cP', sub: 'band 480–560' }, { label: 'Kappa', value: '9.5', unit: '', sub: 'band 8–11' }, { label: 'Brightness', value: '91.5', unit: '% ISO', sub: 'min 90' }, { label: 'Pulp today', value: '640', unit: 't', sub: 'plan 660' }],
    main: { title: 'R18 by cook', sub: 'last 20 cooks · % · lab', kind: 'chart', data: cats(Array.from({ length: 20 }, (_, i) => `C${1168 + i}`), Array.from({ length: 20 }, (_, i) => (i === 19 ? 94.4 : 95 + 0.4 * R(`r18${i}`)))).map(d => ({ ...d, v: +d.v.toFixed(2), st: d.v < 94.5 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1, yDomain: [94, 95.6], refs: [{ y: 94.5, label: 'Min 94.5', color: 'bad' }] },
    finding: { agent: 'Pulp Mill Agent', lines: ['Cook C-1187 ended at H-factor 742 when the steam header dipped: R18 and viscosity came out low and the pulp has low reactivity.', 'Alarm the digester when steam dips below 14 bar and extend the cook to reach H-factor 820.'], facts: [['H-factor, C-1187', '742 · plan 820', 'bad'], ['Steam header dip', '12.6 bar for 40 min'], ['Cooks at risk', '2 more']], actions: ['Steam dip alarm', 'Extend cooks to 820'] },
    rows: [[
      { title: 'R18 against H-factor', sub: 'by band · 1 year', kind: 'chart', data: cats(['720', '760', '800', '840', '880'], [94.3, 94.7, 95.1, 95.3, 95.2]), unit: '%', dec: 1, yDomain: [94, 95.6] },
      { title: 'Brightness by month', sub: '% ISO', kind: 'chart', data: months(now, { v: { base: 91.0, drift: 0.5, noise: 0.1, dec: 1 } }, 'brt'), unit: '% ISO', dec: 1, yDomain: [89, 93] },
      { title: 'ClO₂ use by month', sub: 'kg/t', kind: 'chart', data: months(now, { v: { base: 20, drift: -2, noise: 0.3, dec: 1 } }, 'clo'), unit: 'kg/t', dec: 1 }]],
  }),
});

export default {
  'spinneret-map': SpinneretMap, 'lot-trace': LotTraceM, 'fibre-flow': FibreFlow, 'pulp-mill': PulpMill, 'spinning-recovery': SpinRecovery,
  'fibre-vision': FibreVision, 'tow-inspection': TowInspection, ...boards,
};
