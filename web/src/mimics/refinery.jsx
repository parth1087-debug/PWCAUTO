/* Smart Refinery (Sagartat Refining, Dahej): crude heater IR tube map, preheat train fouling, unit flows, camera wall, flare camera and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';

/* ---------------- crude heater: 4 passes × 40 radiant tubes ---------------- */
const PASSES = [1, 2, 3, 4];
const FLOW = { 1: 25.4, 2: 25.6, 3: 23.5, 4: 25.5 };
const HOT3 = { 14: -14, 15: -6, 16: 0, 17: -19 };
/** Skin temperature (°C) of tube n (1–40) of a pass. Burner zone tubes 10–22 run warmer; pass 3 tubes 14–17 follow the live hottest skin. */
function skinT(p, n, live) {
  const burner = Math.max(0, 1 - Math.abs(n - 16) / 8);
  const base = 556 + 30 * burner + 8 * R(`sk${p}${n}`) + (p === 3 ? 6 : 0);
  if (p === 3 && HOT3[n] !== undefined) return live + HOT3[n];
  return Math.min(base, 596);
}
const sCol = v => ironbow((v - 520) / 130);

function Heater({ c }) {
  const m = useMimic(); const live = m.read('HTR-01', 'skin').v ?? 631; const lim = 625;
  const X0 = 76, Y0 = 98, CW = 20.4, RH = 74;
  const all = PASSES.flatMap(p => Array.from({ length: 40 }, (_, k) => ({ p, n: k + 1, t: skinT(p, k + 1, live) }))).sort((a, b) => b.t - a.t);
  const over = all.filter(x => x.t >= lim).length; const watch = all.filter(x => x.t >= 610).length;
  return <g>
    <Title x={16} y={28}>Crude heater HTR-01 · skin temperature of all 160 radiant tubes from the IR cameras</Title>
    <rect x={12} y={40} width={916} height={430} rx="8" style={{ fill: '#141820' }} />
    <text x={26} y={62} style={T(10.5, 700, '#c9d1da', { letterSpacing: '.07em' })}>RADIANT SECTION · TUBE SKIN, LAST IR SWEEP</text>
    <text x={914} y={62} textAnchor="end" style={{ ...T(10, 400, '#8b96a3'), ...MONO }}>4 radiometric cameras on the peep rows · sweep every 60 s</text>
    {Array.from({ length: 40 }, (_, k) => (k % 5 === 4 || k === 0) && <text key={k} x={X0 + k * CW + CW / 2} y={88} textAnchor="middle" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>{k + 1}</text>)}
    <rect x={X0 + 9 * CW} y={398} width={13 * CW} height={5} rx="2" style={{ fill: '#ff8a3d', opacity: 0.7 }} />
    <text x={X0 + 9 * CW} y={418} style={{ ...T(9, 400, '#c9a37a'), ...MONO }}>burner zone B3–B6 · tubes 10–22</text>
    {PASSES.map((p, r) => { const y = Y0 + r * RH; const hotRow = p === 3;
      return <g key={p} onClick={() => m.select('HTR-01')} style={{ cursor: 'pointer' }}>
        <text x={24} y={y + 26} style={T(12.5, 700, hotRow ? '#ff5a5f' : '#e8edf2')}>Pass {p}</text>
        <text x={24} y={y + 42} style={{ ...T(8.5, 400, hotRow ? '#ffb0b2' : '#8b96a3'), ...MONO }}>{nf(FLOW[p], 1)} %</text>
        {Array.from({ length: 40 }, (_, k) => { const n = k + 1; const t = skinT(p, n, live); const hot = t >= lim; const w = t >= 610;
          return <g key={k}><rect x={X0 + k * CW + 2} y={y} width={CW - 4} height={RH - 18} rx="5" style={{ fill: sCol(t) }} />
            {(hot || w) && <rect x={X0 + k * CW} y={y - 2} width={CW} height={RH - 14} rx="6" style={{ fill: 'none', stroke: hot ? '#ff5a5f' : '#f0a43a', strokeWidth: 1.6 }} />}</g>; })}
      </g>; })}
    <defs><linearGradient id="rf-ib" x1="0" x2="1">{[0, 0.25, 0.5, 0.75, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
    <rect x={X0} y={452} width={220} height={8} rx="2" style={{ fill: 'url(#rf-ib)' }} />
    <text x={X0} y={448} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>520 °C</text><text x={X0 + 220} y={448} textAnchor="end" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>650 °C</text>
    <rect x={X0 + 250} y={451} width={12} height={10} rx="2" style={{ fill: 'none', stroke: '#f0a43a', strokeWidth: 1.6 }} /><text x={X0 + 268} y={460} style={T(9.5, 400, '#c9d1da')}>above 610 °C · watch</text>
    <rect x={X0 + 400} y={451} width={12} height={10} rx="2" style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 1.6 }} /><text x={X0 + 418} y={460} style={T(9.5, 400, '#c9d1da')}>above 625 °C · limit</text>

    <LiveTile a="HTR-01" t="skin" x={940} y={40} w={160} h={62} label="Hottest tube skin" sub="pass 3 · tube 16" />
    <Tile x={1108} y={40} w={160} h={62} label="Tubes above limit" value={over} unit={`of 160 · ${watch} > 610`} sub="limit 625 °C" st={over ? 'bad' : 'good'} />
    <LiveTile a="HTR-01" t="cot" x={940} y={110} w={160} h={62} label="Coil outlet" sub="target 365 °C" />
    <LiveTile a="HTR-01" t="fuel" x={1108} y={110} w={160} h={62} label="Fuel fired" sub="design 58 Gcal/h" />
    <Panel x={940} y={182} w={328} h={288} title="Hottest tubes" sub="last sweep" />
    <text x={952} y={222} style={T(9.5, 700, MUT)}>PASS</text><text x={1000} y={222} style={T(9.5, 700, MUT)}>TUBE</text><text x={1048} y={222} style={T(9.5, 700, MUT)}>°C</text><text x={1094} y={222} style={T(9.5, 700, MUT)}>SEEN AS</text>
    {all.slice(0, 9).map((h, i) => { const y = 242 + i * 24; const bad = h.t >= lim; const w = h.t >= 610;
      return <g key={h.p + '-' + h.n}><text x={952} y={y} style={{ ...T(11, 700, bad ? BAD : w ? WARN_T : 'var(--m-text)'), ...NUM }}>{h.p}</text>
        <text x={1000} y={y} style={{ ...T(11), ...NUM }}>{h.n}</text><text x={1048} y={y} style={{ ...T(11, 700), ...NUM }}>{nf(h.t, 0)}</text>
        <text x={1094} y={y} style={T(10.5)}>{h.p === 3 && HOT3[h.n] !== undefined ? 'Internal coke · low pass flow' : 'Burner zone · normal'}</text></g>; })}

    <Panel x={12} y={482} w={450} h={266} title="Pass flows and outlets" sub="flow share · pass outlet temperature" />
    {PASSES.map((p, i) => { const y = 530 + i * 50; const f = FLOW[p]; const low = f < 24.5;
      return <g key={p}><text x={26} y={y} style={T(11, 700, low ? BAD : 'var(--m-text)')}>Pass {p}</text>
        <HBar x={92} y={y - 9} w={230} h={10} f={f / 30} col={low ? BAD : 'var(--m-edge)'} />
        <text x={330} y={y} style={{ ...T(11, 700, low ? BAD : 'var(--m-text)'), ...NUM }}>{nf(f, 1)} %</text>
        <text x={448} y={y} textAnchor="end" style={{ ...T(11), ...NUM }}>{nf(365 + (p === 3 ? 4 : (p - 2.5) * 0.4), 1)} °C</text>
        <text x={92} y={y + 16} style={T(9.5, 400, MUT)}>{low ? 'below average since control valve service · balance to 25 %' : 'within 2 % of average'}</text></g>; })}
    <Panel x={474} y={482} w={454} h={266} title="How the IR map is made" />
    {['Four radiometric cameras look through the peep rows on both walls.', 'Each frame is corrected for flame and flue gas and mapped to tubes.', 'Skin, rate of rise and the pattern along the tube say coke (inside) or flame (outside).', 'Before: one pyrometer round a week on 20 tubes. Now: every tube every minute.'].map((l, i) =>
      <text key={i} x={488} y={526 + i * 22} style={T(10.5)}>{i + 1}. {l}</text>)}
    <Tile x={488} y={624} w={136} h={62} label="Tube life lost" value="−18" unit="%" sub="per 10 °C above limit" st="warn" />
    <Tile x={632} y={624} w={136} h={62} label="Decoke cost" value="₹42" unit="lakh" sub="steam-air, 5 days" />
    <Tile x={776} y={624} w={138} h={62} label="Rise, tubes 14–17" value="10" unit="°C/wk" sub="since valve service" st="bad" />
    <EventCard c={c} a="HTR-01" x={940} y={482} w={328} h={266} n={48} />
  </g>;
}
function HeaterTubes({ c }) { return <Mimic c={c} w={1280} h={760} note="tube skin from the IR cameras every minute; pass flows and outlets from the DCS"><Heater c={c} /></Mimic>; }

/* ---------------- preheat train ---------------- */
const TRAIN = [
  { a: 'E-101', name: 'Kero pumparound', tin: 40, tout: 95, cost: 0.12 },
  { a: 'E-104', name: 'Diesel product', tin: 95, tout: 135, cost: 0.18 },
  { a: 'DES-01', name: 'Desalter', tin: 135, tout: 135 },
  { a: 'E-107', name: 'Vacuum residue', tin: 135, tout: 215, cost: 1.0 },
  { a: 'E-110', name: 'HVGO pumparound', tin: 215, tout: 268, cost: 0.22 },
];
function Preheat({ c }) {
  const m = useMimic(); const cit = m.read('HTR-01', 'cit').v ?? 261; const lost = 268 - cit; const ua107 = m.read('E-107', 'ua').v ?? 67;
  const extraG = (88 - ua107) / 21 * 1.9; const perDay = extraG * 24 * 4600 / 1e5;
  return <g>
    <Title x={16} y={28}>Crude preheat train · heat transfer of every exchanger, coil inlet temperature and the fuel it costs</Title>
    <rect x={12} y={40} width={1256} height={300} rx="8" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
    <text x={26} y={62} style={T(10.5, 700, MUT, { letterSpacing: '.07em' })}>CRUDE TANK → COLD TRAIN → DESALTER → HOT TRAIN → HEATER</text>
    <g onClick={() => m.select('TK-201')} style={{ cursor: 'pointer' }}><rect x={26} y={118} width={86} height={120} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
      <text x={69} y={160} textAnchor="middle" style={T(11, 700)}>Crude</text><text x={69} y={176} textAnchor="middle" style={T(10, 400, MUT)}>TK-201</text><text x={69} y={206} textAnchor="middle" style={{ ...T(12, 700), ...NUM }}>40 °C</text></g>
    {TRAIN.map((e, i) => { const x = 140 + i * 196; const r = m.read(e.a, e.a === 'DES-01' ? 'salt' : 'ua'); const st = m.assetState(e.a); const des = e.a === 'DES-01';
      const out = e.a === 'E-107' ? e.tout - lost : e.a === 'E-110' ? cit : e.tout; const col = st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)';
      return <g key={e.a} onClick={() => m.select(e.a)} style={{ cursor: 'pointer' }}>
        <line x1={x - 28} y1={178} x2={x} y2={178} style={{ stroke: 'var(--m-edge)', strokeWidth: 3 }} /><path d={`M${x - 6} 172 l7 6 l-7 6`} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 2 }} />
        <rect x={x} y={96} width={168} height={170} rx="8" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: st === 'good' ? 1 : 1.8 }} />
        <text x={x + 12} y={116} style={{ ...T(10, 700, MUT), ...MONO }}>{e.a}</text>
        <text x={x + 12} y={134} style={T(11.5, 700)}>{e.name}</text>
        {des ? <g><text x={x + 12} y={168} style={T(10, 400, MUT)}>Salt out</text><text x={x + 156} y={168} textAnchor="end" style={{ ...T(13, 700, r.st === 'bad' ? BAD : 'var(--m-text)'), ...NUM }}>{nf(r.v, 2)} PTB</text>
          <text x={x + 12} y={190} style={T(10, 400, MUT)}>Mix valve dp</text><text x={x + 156} y={190} textAnchor="end" style={{ ...T(12, 700, m.read('DES-01', 'mixdp').st === 'bad' ? BAD : 'var(--m-text)'), ...NUM }}>{nf(m.read('DES-01', 'mixdp').v, 2)} bar</text></g>
          : <g><text x={x + 12} y={160} style={T(10, 400, MUT)}>Heat transfer against clean</text>
            <HBar x={x + 12} y={168} w={110} h={10} f={(r.v ?? 0) / 100} col={r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : GOOD} />
            <text x={x + 156} y={178} textAnchor="end" style={{ ...T(13, 700, r.st === 'bad' ? BAD : 'var(--m-text)'), ...NUM }}>{nf(r.v, 0)} %</text>
            <text x={x + 12} y={202} style={T(10, 400, MUT)}>Duty</text><text x={x + 156} y={202} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{nf(m.read(e.a, 'duty').v, 2)} Gcal/h</text></g>}
        <line x1={x + 12} y1={220} x2={x + 156} y2={220} style={{ stroke: 'var(--m-eq-2)' }} />
        <text x={x + 12} y={240} style={T(10, 400, MUT)}>Crude out</text><text x={x + 156} y={240} textAnchor="end" style={{ ...T(14, 700, e.a === 'E-107' || e.a === 'E-110' ? (lost > 4 ? BAD : 'var(--m-text)') : 'var(--m-text)'), ...NUM }}>{nf(out, 0)} °C</text>
        <text x={x + 12} y={256} style={T(9, 400, MUT)}>{des ? 'wash water 4 % · target 6 %' : `design ${e.tout} °C`}</text>
      </g>; })}
    <g onClick={() => m.select('HTR-01')} style={{ cursor: 'pointer' }}><line x1={1120} y1={178} x2={1146} y2={178} style={{ stroke: 'var(--m-edge)', strokeWidth: 3 }} />
      <rect x={1146} y={96} width={110} height={170} rx="8" style={{ fill: 'var(--bg)', stroke: m.assetState('HTR-01') === 'bad' ? BAD : 'var(--m-eq-3)', strokeWidth: 1.6 }} />
      <text x={1158} y={116} style={{ ...T(10, 700, MUT), ...MONO }}>HTR-01</text><text x={1158} y={134} style={T(11.5, 700)}>Heater</text>
      <text x={1158} y={162} style={T(10, 400, MUT)}>Coil inlet</text><text x={1158} y={184} style={{ ...T(17, 700, BAD), ...NUM }}>{nf(cit, 1)} °C</text>
      <text x={1158} y={204} style={T(9.5, 400, MUT)}>design 268</text><text x={1158} y={232} style={T(10, 400, MUT)}>Fuel</text><text x={1158} y={252} style={{ ...T(13, 700), ...NUM }}>{nf(m.read('HTR-01', 'fuel').v, 1)} Gcal/h</text></g>
    <text x={26} y={318} style={T(10.5, 400, MUT)}>Heat transfer against clean = actual heat transfer coefficient ÷ the clean value at the same flows, from DCS flows and temperatures every 10 s. Click an exchanger for its trend.</text>

    <Tile x={12} y={352} w={200} h={66} label="Coil inlet temperature lost" value={nf(lost, 1)} unit="°C" sub="against design 268 °C" st={lost > 4 ? 'bad' : 'good'} />
    <Tile x={220} y={352} w={200} h={66} label="Extra fuel in the heater" value={nf(extraG, 1)} unit="Gcal/h" sub="from E-107 fouling" st="warn" />
    <Tile x={428} y={352} w={200} h={66} label="Cost of fouling" value={`₹${nf(perDay, 1)}`} unit="lakh / day" sub={`${nf(extraG * 24 * 0.29, 0)} t CO₂ a day`} st="warn" />
    <Tile x={636} y={352} w={200} h={66} label="Best clean date, E-107" value="14 Dec" unit="" sub="₹18 lakh · payback 9 days" />
    <Tile x={844} y={352} w={200} h={66} label="Crude blend stability" value="1.10" unit="index" sub="was 1.40 · 40 % heavy sour" st="warn" />
    <Tile x={1052} y={352} w={216} h={66} label="Antifoulant on hot train" value="15" unit="ppm" sub="advice 25 ppm until cleaned" />

    <Panel x={12} y={430} w={620} h={318} title="Fouling cost and cleaning plan" sub="each exchanger · cleaned when the fuel lost over 30 days beats the clean cost" />
    <text x={26} y={470} style={T(9.5, 700, MUT)}>EXCHANGER</text><text x={190} y={470} style={T(9.5, 700, MUT)}>VS CLEAN</text><text x={290} y={470} style={T(9.5, 700, MUT)}>FUEL ₹ L / 30 D</text><text x={420} y={470} style={T(9.5, 700, MUT)}>CLEAN ₹ L</text><text x={510} y={470} style={T(9.5, 700, MUT)}>PLAN</text>
    {TRAIN.filter(e => e.cost).map((e, i) => { const y = 498 + i * 34; const r = m.read(e.a, 'ua'); const loss30 = e.a === 'E-107' ? perDay * 30 : (88.5 - (r.v ?? 88)) * 1.6 + 4 * e.cost * 10; const clean = e.a === 'E-107' ? 18 : 12 + 4 * i; const go = loss30 > clean;
      return <g key={e.a} onClick={() => m.select(e.a)} style={{ cursor: 'pointer' }}><text x={26} y={y} style={{ ...T(11, 700), ...MONO }}>{e.a}</text><text x={84} y={y} style={T(10.5, 400, MUT)}>{e.name}</text>
        <text x={190} y={y} style={{ ...T(11, 700, r.st === 'bad' ? BAD : 'var(--m-text)'), ...NUM }}>{nf(r.v, 0)} %</text>
        <HBar x={290} y={y - 9} w={90} h={9} f={Math.min(1, loss30 / 70)} col={go ? BAD : 'var(--m-edge)'} /><text x={386} y={y} style={{ ...T(10.5, 700), ...NUM }}>{nf(loss30, 0)}</text>
        <text x={420} y={y} style={{ ...T(10.5), ...NUM }}>{clean}</text><text x={510} y={y} style={T(10.5, go ? 700 : 400, go ? BAD : MUT)}>{go ? 'Clean · 14 Dec' : 'Next turnaround'}</text></g>; })}
    <text x={26} y={650} style={T(10.5, 400, MUT)}>E-107 fouls 6× faster than the others since the blend moved to 40 % heavy sour.</text>
    <text x={26} y={670} style={T(10.5, 400, MUT)}>Fuel priced at ₹4,600 per Gcal; CO₂ at 0.29 t per Gcal.</text>
    <Panel x={644} y={430} w={290} h={318} title="Fouling causes" sub="what the agent checks" />
    {[['Crude blend stability', '1.10 · below 1.25', 'bad'], ['Asphaltenes in blend', '4.8 %', 'warn'], ['Crude side velocity', '1.6 m/s · ok', 'good'], ['Desalter salt carry-over', '1.4 PTB', 'bad'], ['Antifoulant dose', '15 ppm', 'warn'], ['Shell side bypass', 'closed', 'good']].map(([l, v, s], i) =>
      <g key={l}><text x={658} y={476 + i * 34} style={T(10.5)}>{l}</text><text x={920} y={476 + i * 34} textAnchor="end" style={{ ...T(10.5, 700, s === 'bad' ? BAD : s === 'warn' ? WARN_T : GOOD), ...NUM }}>{v}</text></g>)}
    <EventCard c={c} a="E-107" x={946} y={430} w={322} h={318} n={46} />
  </g>;
}
function PreheatTrain({ c }) { return <Mimic c={c} w={1280} h={760} note="heat transfer from DCS flows and temperatures every 10 s; costs from the fuel price in SAP"><Preheat c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const RefFlow = makeFlow({ title: 'Refinery flow · crude to products', note: 'DCS, CEMS and LIMS values',
  zones: [
    { label: 'CRUDE AND VACUUM UNITS', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'DES-01', kind: 'vessel', label: 'Desalter', vals: [['salt', 'Salt out'], ['bsw', 'Water']] }, { a: 'E-107', kind: 'hx', label: 'Preheat train (E-107)', vals: [['ua', 'Vs clean'], ['duty', 'Duty']] }, { a: 'HTR-01', kind: 'furnace', label: 'Crude heater', vals: [['cot', 'Coil outlet'], ['skin', 'Hottest skin']] }, { a: 'CDU-01', kind: 'column', label: 'Crude column', vals: [['feed', 'Charge'], ['dist', 'Kero + diesel']] }, { a: 'VDU-01', kind: 'column', label: 'Vacuum column', vals: [['vac', 'Top pressure'], ['hvgo', 'HVGO yield']] }] },
    { label: 'SECONDARY UNITS', x: 12, y: 346, w: 560, h: 300, units: [{ a: 'FCC-01', kind: 'reactor', label: 'FCC', vals: [['riser', 'Riser outlet'], ['conv', 'Conversion']] }, { a: 'DHDT-01', kind: 'reactor', label: 'Diesel hydrotreater', vals: [['wabt', 'WABT'], ['s', 'Sulphur']] }, { a: 'SRU-01', kind: 'furnace', label: 'Sulphur recovery', vals: [['rec', 'Recovery'], ['so2', 'Stack SO₂']] }] },
    { label: 'OFFSITES', x: 584, y: 346, w: 344, h: 300, link: false, units: [{ a: 'FLR-01', kind: 'column', label: 'Flare', vals: [['flow', 'Gas'], ['smoke', 'Smoke index']] }, { a: 'TK-305', kind: 'tank', label: 'Diesel tank', vals: [['level', 'Level']] }] }],
  side: { title: 'Refinery now', tiles: [['CDU-01', 'feed', 'Crude charge', 'plan 240 kbpd'], ['HTR-01', 'cit', 'Coil inlet', 'design 268 °C'], ['DHDT-01', 's', 'Diesel sulphur', 'limit 10 ppm'], ['FLR-01', 'flow', 'Flare gas', 'normal 1.2 t/h']], event: 'FLR-01', eventH: 250,
    notes: ['Every 1 °C of coil inlet lost costs about 0.27 Gcal/h of fuel in the heater.'] } });
const CrudeVacuum = makeFlow({ title: 'Crude and vacuum units · desalter, preheat train, heater, columns and overhead', note: 'DCS values; corrosion from the ER probe; salt and chloride from LIMS',
  zones: [
    { label: 'DESALTING AND PREHEAT', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'DES-01', kind: 'vessel', label: 'Desalter', vals: [['salt', 'Salt out'], ['mixdp', 'Mix valve dp'], ['temp', 'Temperature']] }, { a: 'E-101', kind: 'hx', label: 'E-101 kero PA', vals: [['ua', 'Vs clean'], ['duty', 'Duty']] }, { a: 'E-104', kind: 'hx', label: 'E-104 diesel', vals: [['ua', 'Vs clean'], ['duty', 'Duty']] }, { a: 'E-107', kind: 'hx', label: 'E-107 vac residue', vals: [['ua', 'Vs clean'], ['rf', 'Fouling'], ['dp', 'Crude dp']] }, { a: 'E-110', kind: 'hx', label: 'E-110 HVGO PA', vals: [['ua', 'Vs clean'], ['duty', 'Duty']] }] },
    { label: 'HEATER, COLUMNS AND OVERHEAD', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'HTR-01', kind: 'furnace', label: 'Crude heater', vals: [['cit', 'Coil inlet'], ['skin', 'Hottest skin'], ['o2', 'Flue O₂']] }, { a: 'CDU-01', kind: 'column', label: 'Crude column', vals: [['feed', 'Charge'], ['ovhd', 'Overhead'], ['dist', 'Kero + diesel']] }, { a: 'COR-01', kind: 'hx', label: 'Overhead condensers', vals: [['rate', 'Corrosion'], ['cl', 'Chloride'], ['ph', 'pH']] }, { a: 'VDU-01', kind: 'column', label: 'Vacuum column', vals: [['vac', 'Top pressure'], ['hvgo', 'HVGO'], ['wash', 'Wash oil']] }] }],
  side: { title: 'Crude unit', tiles: [['HTR-01', 'skin', 'Hottest skin', 'limit 625 °C'], ['E-107', 'ua', 'E-107 vs clean', 'clean below 75 %'], ['COR-01', 'rate', 'Overhead corrosion', 'limit 10 mpy'], ['DES-01', 'salt', 'Salt out', 'limit 1 PTB']], event: 'COR-01', eventH: 250,
    notes: ['Salt passing the desalter shows up as chloride and corrosion in the overhead within hours.'] } });
const Conversion = makeFlow({ title: 'FCC, diesel hydrotreater and sulphur recovery', note: 'DCS values; product sulphur from LIMS; stack SO₂ from CEMS',
  zones: [
    { label: 'FLUID CATALYTIC CRACKER', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'FCC-01', kind: 'reactor', label: 'Riser and reactor', vals: [['riser', 'Riser outlet'], ['conv', 'Conversion']] }, { a: 'FCC-01', kind: 'cyclone', label: 'Regenerator', vals: [['regen', 'Dense bed'], ['after', 'Afterburn'], ['loss', 'Catalyst loss']] }, { a: 'FLR-01', kind: 'compressor', label: 'Wet gas to flare (tripped)', vals: [['flow', 'Flare gas'], ['steam', 'Tip steam']] }] },
    { label: 'HYDROTREATING AND SULPHUR', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'DHDT-01', kind: 'furnace', label: 'DHDT heater', vals: [['wabt', 'WABT']] }, { a: 'DHDT-01', kind: 'reactor', label: 'DHDT reactor', vals: [['dp', 'Reactor dp'], ['h2pp', 'H₂ partial pr.'], ['s', 'Product S']] }, { a: 'SRU-01', kind: 'furnace', label: 'Claus and tail gas', vals: [['rec', 'Recovery'], ['feed', 'Acid gas'], ['so2', 'Stack SO₂']] }] }],
  side: { title: 'Conversion', tiles: [['FCC-01', 'conv', 'FCC conversion', 'target 76.5 %'], ['DHDT-01', 's', 'Diesel sulphur', 'limit 10 ppm'], ['DHDT-01', 'wabt', 'WABT', 'end of run 382 °C'], ['SRU-01', 'rec', 'S recovery', 'min 99 %']], event: 'DHDT-01', eventH: 250,
    notes: ['Each 1 °C of WABT gives about 0.5 ppm less sulphur and 9 days less catalyst run.'] } });
const Offsites = makeFlow({ title: 'Offsites · flare, tank farm and captive power', note: 'CEMS, DCS and EMS values; smoke index from the flare camera',
  zones: [
    { label: 'FLARE', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'FLR-01', kind: 'drum', label: 'Knock-out drum', vals: [['flow', 'Flare gas']] }, { a: 'FLR-01', kind: 'column', label: 'Flare stack', vals: [['steam', 'Tip steam'], ['smoke', 'Smoke index']] }] },
    { label: 'TANK FARM AND POWER', x: 12, y: 346, w: 916, h: 300, link: false, units: [{ a: 'TK-201', kind: 'tank', label: 'Crude tank 201', vals: [['level', 'Level'], ['temp', 'Temperature']] }, { a: 'TK-305', kind: 'tank', label: 'Diesel tank 305', vals: [['level', 'Level'], ['temp', 'Temperature']] }, { a: 'CPP-01', kind: 'boiler', label: 'Captive power plant', vals: [['load', 'Power'], ['steam', 'HP steam'], ['fg', 'Spare fuel gas']] }] }],
  side: { title: 'Flare and power', tiles: [['FLR-01', 'flow', 'Flare gas', 'normal 1.2 t/h'], ['FLR-01', 'smoke', 'Smoke index', 'limit 2'], ['CPP-01', 'load', 'Power', 'MW'], ['CPP-01', 'fg', 'Spare fuel gas', 't/h']], event: 'FLR-01', eventH: 250,
    notes: ['Steam to the flare tip should follow the gas at about 0.4 t per tonne.'] } });

/* ---------------- cameras ---------------- */
const RefVision = makeWall({ title: 'Refinery vision · heater IR, flare tip, gas leaks, tank roof, desalter interface and PPE',
  cams: [
    { id: 'IR-HTR-E', a: 'HTR-01', t: 'skin', scene: 'thermalGrid', o: { rows: 4, cols: 10, hot: [[2, 4], [2, 3]], warm: [[0, 4], [1, 4], [3, 4]] }, title: 'Crude heater · east peep row IR', loc: 'HTR-01 radiant, tubes 11–20', good: 'Skin in band', bad: 'Tubes above limit', det: ['Pass 3 tubes 14–17 · 631 °C', 'Skin in band'], status: r => `Hottest skin ${nf(r.v, 0)} °C · limit 625 °C` },
    { id: 'FLR-CAM', a: 'FLR-01', t: 'smoke', scene: 'smoke', o: { kind: 'flare' }, title: 'Flare tip', loc: 'FLR-01 · 120 m stack', good: 'Smokeless', bad: 'Black smoke', det: ['Black smoke 2.6', 'Smokeless'], status: r => `Smoke index ${nf(r.v, 1)} · steam 1.4 t/h for 6.2 t/h gas` },
    { id: 'OGI-07', a: 'CDU-01', t: 'feed', scene: 'leak', o: { fluid: '#b9a4ff' }, force: 'warn', title: 'Optical gas imaging · crude unit pumps', loc: 'P-112 A/B seal area', good: 'No plume', bad: 'Gas plume', det: ['Gas plume P-112B', 'No plume'], status: () => 'Small plume at P-112B seal · LDAR job raised' },
    { id: 'TK-CAM', a: 'TK-305', t: 'level', scene: 'level', o: { colour: '#c9a35a' }, title: 'Diesel tank 305 · roof and level', loc: 'Tank farm, row 3', good: 'Roof OK', bad: 'Roof tilt', det: ['Roof tilt', 'Roof level OK'], status: r => `Level ${nf(r.v, 0)} % · roof seal intact` },
    { id: 'DES-CAM', a: 'DES-01', t: 'salt', scene: 'gauge', o: { names: ['Interface', 'Mix dp', 'Wash'], vals: [0.62, 0.38, 0.4] }, title: 'Desalter local gauges', loc: 'DES-01 · local panel', good: 'In band', bad: 'Out of band', det: ['Mix dp low', 'In band'], status: () => 'Mix valve 0.7 bar · wash water 4 % of crude' },
    { id: 'PPE-CDU', scene: 'ppe', o: {}, title: 'Crude unit · PPE and permit zone', loc: 'CDU pump row', good: 'PPE OK', bad: 'PPE missing', det: ['H₂S monitor missing', 'Helmets, FR suits and H₂S monitors on'], status: () => 'Two people at P-112 · permit 4471 · PPE complete' },
  ] });
const FlareInspection = makeInspect({ title: 'Flare tip camera · smoke detection and steam ratio',
  cam: { id: 'FLR-CAM', a: 'FLR-01', t: 'smoke', scene: 'smoke', o: { kind: 'flare' }, title: 'Flare tip camera', loc: 'FLR-01 · 120 m stack · day and night', good: 'Smokeless', bad: 'Black smoke', det: ['Black smoke 2.6', 'Smokeless 0.4'] },
  tiles: [['FLR-01', 'smoke', 'Smoke index', 'limit 2'], ['FLR-01', 'flow', 'Flare gas', 't/h'], ['FLR-01', 'steam', 'Tip steam', 'need 2.5 t/h'], ['FCC-01', 'conv', 'FCC conversion', 'wet gas compressor tripped']],
  defects: [['FCC (wet gas compressor)', 14.2, 9], ['Crude unit', 3.1], ['Hydrotreater', 2.0], ['Gas plant', 1.6], ['Purge and pilots', 1.1]],
  defTitle: 'Flared today by unit', defSub: 't · flare flow meters',
  decision: ['Smokeless · no action', 'Smoke · steam to ratio 0.4 now'],
  stats: [['Flared today', ['22', 't', 'target 12']], ['Smoke events', ['1', '', 'this month', 'bad']], ['Steam ratio', ['0.23', 't/t', 'need 0.4', 'bad']], ['Model', ['96.5', '%', 'agreement with operator log']], ['Frame to alarm', ['4', 's', '']]],
  how: ['The camera watches the tip day and night (thermal at night).', 'The model scores smoke darkness 0–5 from the plume pixels.', 'Above 2 for a minute it raises an alarm with the steam needed for the gas flow.', 'Every event is logged with images for the consent record.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'preheat-fouling': now => ({
    tiles: [{ label: 'E-107 vs clean', value: '67', unit: '%', sub: 'clean below 75 %', st: 'bad' }, { label: 'Coil inlet lost', value: '7', unit: '°C', sub: 'design 268 °C', st: 'bad' }, { label: 'Fuel cost of fouling', value: '₹2.1', unit: 'lakh / day', sub: '13 t CO₂ a day', st: 'warn' }, { label: 'Best clean date', value: '14 Dec', unit: '', sub: 'E-107 · ₹18 lakh' }, { label: 'Train duty vs clean', value: '84', unit: '%', sub: 'was 91 % a month ago' }],
    main: { title: 'Heat transfer against clean', sub: '% · 30 days', legend: [['E-107', 'main', 1], ['Rest of the train', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 89, drift: -22, noise: 0.5, dec: 1, curve: 1.2 }, b: { base: 89, drift: -2, noise: 0.4, dec: 1 } }, 'ua'), unit: '%', dec: 0, yDomain: [60, 95], refs: [{ y: 75, label: 'Clean at 75 %', color: 'bad' }], series: [{ key: 'a', name: 'E-107' }, { key: 'b', name: 'Rest of train', color: 'soft' }] },
    finding: { agent: 'Preheat & Energy Agent', lines: ['E-107 on vacuum residue is fouling six times faster than the rest of the train since the blend moved to 40 % heavy sour.', 'Cleaning on 14 December costs ₹18 lakh and pays back in 9 days of fuel; dose antifoulant at 25 ppm until then.'], facts: [['Fouling rate, E-107', '1.5 % a day', 'bad'], ['Blend stability', '1.10 · was 1.40', 'warn'], ['Payback of cleaning', '9 days']], actions: ['Approve the 14 Dec clean', 'Antifoulant to 25 ppm', 'Heavy sour below 35 %'] },
    rows: [[
      { title: 'Fuel cost of fouling by exchanger', sub: '₹ lakh · next 30 days', kind: 'rows', data: cats(['E-107 vac residue', 'E-110 HVGO PA', 'E-104 diesel', 'E-101 kero PA'], [63, 9, 7, 5]), unit: '₹ L', yWidth: 140 },
      { title: 'Fouling rate against blend stability', sub: 'E-107 · % a day by week', kind: 'chart', data: cats(['W-6', 'W-5', 'W-4', 'W-3', 'W-2', 'W-1'], [0.2, 0.3, 0.2, 1.1, 1.4, 1.6]).map(d => ({ ...d, st: d.v > 1 ? 'bad' : undefined })), colorBy: true, unit: '%/d', dec: 1 },
      { title: 'Cleanings by exchanger', sub: 'last 3 years', kind: 'chart', data: cats(['E-101', 'E-104', 'E-107', 'E-110'], [1, 2, 5, 2]), unit: 'cleanings', dec: 0 }]],
  }),
  'heater-health': now => ({
    tiles: [{ label: 'Hottest skin', value: '631', unit: '°C', sub: 'pass 3 tube 16 · limit 625', st: 'bad' }, { label: 'Tubes above 610 °C', value: '4', unit: 'of 160', sub: 'all pass 3', st: 'warn' }, { label: 'Heater efficiency', value: '90.4', unit: '%', sub: 'design 91 %' }, { label: 'Flue gas O₂', value: '2.1', unit: '%', sub: 'band 2–3 %' }, { label: 'Run since decoke', value: '19', unit: 'months', sub: 'pass 3 due next window' }],
    main: { title: 'Hottest skin of each pass', sub: '°C · 14 days · IR', legend: [['Pass 3', 'main', 1], ['Passes 1, 2, 4', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 612, drift: 19, noise: 1.5, dec: 0 }, b: { base: 592, drift: 2, noise: 1.5, dec: 0 } }, 'skin'), unit: '°C', dec: 0, yDomain: [570, 640], refs: [{ y: 625, label: 'Limit 625', color: 'bad' }], series: [{ key: 'a', name: 'Pass 3' }, { key: 'b', name: 'Other passes', color: 'soft' }] },
    finding: { agent: 'Heater & Furnace Agent', lines: ['Pass 3 has run 6 % below the other passes since its control valve was serviced, and tubes 14–17 near burners B5 and B6 are coking inside.', 'Raise pass 3 flow to 25 % and trim B5 and B6 by 5 %; decoke pass 3 at the next window.'], facts: [['Pass 3 flow', '23.5 % · others 25.4–25.6', 'bad'], ['Rise of skin', '10 °C a week'], ['Tube life lost', 'about 18 % per 10 °C over']], actions: ['Balance pass flows', 'Trim B5, B6', 'Plan decoke'] },
    rows: [[
      { title: 'Skin along the tubes, pass 3', sub: '°C · tubes 1–40 · last sweep', kind: 'chart', data: cats(Array.from({ length: 40 }, (_, i) => String(i + 1)), Array.from({ length: 40 }, (_, i) => Math.round(skinT(3, i + 1, 631)))).map(d => ({ ...d, st: d.v >= 625 ? 'bad' : d.v >= 610 ? 'warn' : undefined })), colorBy: true, unit: '°C', dec: 0, yDomain: [540, 640] },
      { title: 'Pass flows', sub: '% of total', kind: 'chart', data: cats(['Pass 1', 'Pass 2', 'Pass 3', 'Pass 4'], [25.4, 25.6, 23.5, 25.5]).map(d => ({ ...d, st: d.v < 24.5 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [22, 27] },
      { title: 'Heater efficiency by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 89.6, drift: 0.9, noise: 0.15, dec: 1 } }, 'he'), unit: '%', dec: 1, yDomain: [88, 92] }]],
  }),
  hydroprocessing: now => ({
    tiles: [{ label: 'Diesel sulphur', value: '8.7', unit: 'ppm', sub: 'BS-VI limit 10', st: 'warn' }, { label: 'WABT', value: '371', unit: '°C', sub: 'end of run 382 °C' }, { label: 'LCO in feed', value: '22', unit: '%', sub: 'was 15 %', st: 'warn' }, { label: 'Catalyst run', value: '31', unit: 'of 36 months', sub: 'turnaround April' }, { label: 'Days to end of run', value: '118', unit: 'days', sub: 'at today’s feed' }],
    main: { title: 'Product sulphur and WABT', sub: '10 days', legend: [['Sulphur ppm', 'main', 1], ['WABT − 362 °C', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 10, { s: { base: 6, drift: 2.7, noise: 0.2, dec: 1 }, w: { base: 5, drift: 4, noise: 0.3, dec: 1 } }, 'hs'), unit: 'ppm', dec: 1, refs: [{ y: 10, label: 'BS-VI 10 ppm', color: 'bad' }], series: [{ key: 's', name: 'Sulphur' }, { key: 'w', name: 'WABT − 362', color: 'soft' }] },
    finding: { agent: 'Hydroprocessing Agent', lines: ['Sulphur rose because the FCC moved to max diesel and LCO in the feed went from 15 to 22 %, on a catalyst 31 months into its run.', 'Cut LCO to 17 % and raise WABT by 2 °C to hold 7 ppm; order the catalyst for April now.'], facts: [['Sulphur forecast, no change', '9.8 ppm in 5 days', 'bad'], ['With the move', '7.0 ppm'], ['Run length cost', 'about 18 days']], actions: ['LCO to 17 %', 'WABT +2 °C', 'Order catalyst'] },
    rows: [[
      { title: 'Feed by stream', sub: '% of DHDT feed', kind: 'rows', data: cats(['Straight-run diesel', 'LCO from FCC', 'Coker gas oil', 'Kero'], [62, 22, 11, 5]), unit: '%' },
      { title: 'WABT against the catalyst curve', sub: '°C by month of run', kind: 'chart', data: cats(['M6', 'M12', 'M18', 'M24', 'M30', 'M31'], [338, 344, 351, 358, 366, 371]), unit: '°C', dec: 0, yDomain: [330, 385], refs: [{ y: 382, label: 'End of run', color: 'bad' }] },
      { title: 'Sulphur at the diesel tank', sub: 'ppm · last 8 batches', kind: 'chart', data: cats(['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'], [6.1, 6.3, 6.2, 6.8, 7.4, 7.9, 8.3, 8.6]).map(d => ({ ...d, st: d.v > 8 ? 'warn' : undefined })), colorBy: true, unit: 'ppm', dec: 1, yDomain: [0, 10] }]],
  }),
  'flare-emissions': now => ({
    tiles: [{ label: 'Flared today', value: '22', unit: 't', sub: 'target 12 t', st: 'warn' }, { label: 'Smoke events', value: '1', unit: 'this month', sub: 'FCC wet gas trip', st: 'bad' }, { label: 'SO₂, SRU stack', value: '420', unit: 'mg/Nm³', sub: 'consent 800' }, { label: 'Flare gas recovered', value: '68', unit: '%', sub: 'of relief, to fuel gas' }, { label: 'Value flared', value: '₹9.4', unit: 'lakh today', sub: 'as fuel gas' }],
    main: { title: 'Flaring per day', sub: 't · 30 days', kind: 'chart', data: days(now, 30, { v: { base: 30, drift: -12, noise: 5, dec: 0, min: 4 } }, 'fl').map((d, i, a) => ({ ...d, name: new Date(d.t).getDate() + '', v: i === a.length - 1 ? 22 : d.v, st: i === a.length - 1 ? 'bad' : undefined })), colorBy: true, unit: 't', dec: 0, refs: [{ y: 12, label: 'Target 12 t', color: 'bad' }] },
    finding: { agent: 'Flare & Emissions Agent', lines: ['Today’s flaring and the smoke came from the FCC wet gas compressor trip; the flare steam controller had been left on manual after maintenance.', 'Steam is back in ratio and the smoke cleared in 4 minutes; restart the compressor after the vibration check.'], facts: [['Gas to flare in the trip', '14 t'], ['Steam ratio during smoke', '0.23 · need 0.4', 'bad'], ['Consent log', 'filed']], actions: ['Restart wet gas compressor', 'Lock steam controller in auto'] },
    rows: [[
      { title: 'Flaring by unit', sub: 't · this month', kind: 'rows', data: cats(['FCC', 'Crude unit', 'Hydrotreater', 'Gas plant', 'Purge and pilots'], [182, 64, 41, 38, 33]), unit: 't' },
      { title: 'SO₂ and NOx against consent', sub: '% of limit · this week', kind: 'chart', data: cats(['SRU SO₂', 'Heater NOx', 'CPP SO₂', 'CPP NOx', 'FCC SOx'], [53, 61, 48, 57, 66]), unit: '%', dec: 0, yDomain: [0, 100] },
      { title: 'Smoke events by month', sub: 'camera', kind: 'chart', data: months(now, { v: { base: 6, drift: -5, noise: 0.6, dec: 0, min: 0 } }, 'sm'), unit: 'events', dec: 0 }]],
  }),
  'margin-yields': now => ({
    tiles: [{ label: 'Gross refining margin', value: '$8.1', unit: '/bbl', sub: 'target $8.8' }, { label: 'Crude processed', value: '236', unit: 'kbpd', sub: 'plan 240' }, { label: 'Distillate yield', value: '79.0', unit: '%', sub: 'target 80 %' }, { label: 'Product giveaway', value: '₹95', unit: 'lakh / month', sub: 'octane and flash', st: 'warn' }, { label: 'Fuel and loss', value: '8.1', unit: '% of crude', sub: 'target 7.6 %' }],
    main: { title: 'Gross refining margin', sub: '$/bbl · 30 days', legend: [['Actual', 'main', 1], ['LP plan', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 7.6, drift: 0.5, noise: 0.25, dec: 2 }, p: { base: 8.6, drift: 0.2, noise: 0.05, dec: 2 } }, 'grm'), unit: '$/bbl', dec: 1, series: [{ key: 'a', name: 'Actual' }, { key: 'p', name: 'LP plan', color: 'soft' }] },
    finding: { agent: 'Preheat & Energy Agent', lines: ['The gap to the LP plan is $0.7 per barrel: extra fuel from preheat fouling, octane giveaway in the petrol blend and lower distillate on the heavier crude.', 'Cleaning E-107 and the blend optimiser recover about $0.3 per barrel.'], facts: [['Fuel from fouling', '$0.12/bbl', 'warn'], ['Octane giveaway', '$0.09/bbl', 'warn'], ['Yield on heavy blend', '$0.21/bbl']], actions: ['Clean E-107', 'Blend to 91.2 RON', 'Review crude slate'] },
    rows: [[
      { title: 'Yields against the LP', sub: '% of crude · this month', kind: 'rows', data: cats(['Diesel', 'Petrol', 'ATF', 'LPG', 'Fuel oil and coke', 'Fuel and loss'], [41.2, 19.8, 9.4, 6.1, 15.4, 8.1]), unit: '%', dec: 1 },
      { title: 'Giveaway by product', sub: '₹ lakh · this month', kind: 'chart', data: cats(['Petrol octane', 'Diesel flash', 'Fuel oil visc.', 'Diesel sulphur'], [46, 34, 18, 21]), unit: '₹ L', dec: 0 },
      { title: 'Margin by crude', sub: '$/bbl · last cargoes', kind: 'chart', data: cats(['Arab light', 'Basrah medium', 'Heavy sour', 'Murban', 'CPC'], [8.6, 8.2, 7.4, 8.9, 8.4]), unit: '$/bbl', dec: 1, yDomain: [6, 10] }]],
  }),
  'corrosion-desalter': now => ({
    tiles: [{ label: 'Overhead corrosion', value: '13', unit: 'mpy', sub: 'limit 10', st: 'bad' }, { label: 'Chloride, overhead water', value: '34', unit: 'ppm', sub: 'limit 25', st: 'bad' }, { label: 'Salt in desalted crude', value: '1.4', unit: 'PTB', sub: 'limit 1', st: 'bad' }, { label: 'Wash water', value: '4', unit: '% of crude', sub: 'target 6 %', st: 'warn' }, { label: 'Overhead pH', value: '5.8', unit: '', sub: 'band 5.8–6.5' }],
    main: { title: 'Corrosion rate and chloride', sub: '7 days', legend: [['Corrosion mpy', 'main', 1], ['Chloride ppm ÷ 3', 'soft', 1]], kind: 'trend', data: hours(now, 168, { r: { base: 4, step: [0.57, 9], noise: 0.4, dec: 1 }, c: { base: 4, step: [0.57, 7.3], noise: 0.4, dec: 1 } }, 'cor'), unit: 'mpy', dec: 1, refs: [{ y: 10, label: 'Limit 10 mpy', color: 'bad' }], series: [{ key: 'r', name: 'Corrosion' }, { key: 'c', name: 'Chloride ÷ 3', color: 'soft' }] },
    finding: { agent: 'Corrosion Agent', lines: ['Wash water fell to 4 % when the sour water stripper went down, and the mix valve runs at 0.7 bar: salt passes the desalter and turns into chloride in the overhead.', 'Use fresh water for 6 % wash, set the mix valve to 1.1 bar and raise neutraliser to hold pH 6.2.'], facts: [['Salt out', '1.4 PTB · limit 1', 'bad'], ['Mix valve dp', '0.7 bar · set 1.1', 'bad'], ['Overhead exchanger life', 'about 3 months less per year at 13 mpy']], actions: ['Wash water to 6 %', 'Mix valve to 1.1 bar', 'Neutraliser up'] },
    rows: [[
      { title: 'Corrosion by circuit', sub: 'mpy · ER probes', kind: 'chart', data: cats(['CDU overhead', 'VDU overhead', 'FCC main fractionator', 'DHDT effluent', 'SRU'], [13, 3.1, 2.4, 4.2, 1.8]).map(d => ({ ...d, st: d.v > 10 ? 'bad' : undefined })), colorBy: true, unit: 'mpy', dec: 1 },
      { title: 'Salt out against mix valve dp', sub: 'PTB · by mix valve bar · 90 days', kind: 'chart', data: cats(['0.6', '0.7', '0.8', '0.9', '1.0', '1.1', '1.2'], [1.6, 1.4, 1.1, 0.8, 0.7, 0.6, 0.6]), unit: 'PTB', dec: 1 },
      { title: 'Desalter salt by month', sub: 'PTB average', kind: 'chart', data: months(now, { v: { base: 0.8, drift: -0.15, noise: 0.05, dec: 2 } }, 'ds'), unit: 'PTB', dec: 2 }]],
  }),
  'energy-eii': now => ({
    tiles: [{ label: 'Energy intensity index', value: '91', unit: 'EII', sub: 'target 88 · was 96' }, { label: 'Fuel and loss', value: '8.1', unit: '% of crude', sub: 'target 7.6 %' }, { label: 'Fuel fired, crude heater', value: '60.1', unit: 'Gcal/h', sub: 'design 58', st: 'warn' }, { label: 'Steam balance', value: '410', unit: 't/h HP', sub: 'no venting' }, { label: 'Energy bill', value: '₹2,140', unit: 'crore / yr', sub: 'fuel, power and loss' }],
    main: { title: 'Fuel and loss', sub: '% of crude · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 8.3, drift: -0.2, noise: 0.06, dec: 2 } }, 'fl2'), unit: '%', dec: 2, refs: [{ y: 7.6, label: 'Target 7.6 %', color: 'bad' }] },
    finding: { agent: 'Preheat & Energy Agent', lines: ['Fuel and loss is 0.5 % of crude above target; a fifth of it is the crude heater making up for preheat fouling, the rest is flaring and steam losses.', 'Cleaning E-107 and fixing 14 failed steam traps found by the acoustic survey bring it to 7.9 %.'], facts: [['Heater extra fuel', '2 Gcal/h', 'warn'], ['Failed steam traps', '14', 'warn'], ['Flaring', '22 t today']], actions: ['Clean E-107', 'Fix steam traps', 'Recover flare gas'] },
    rows: [[
      { title: 'Energy by unit', sub: '% of refinery energy', kind: 'rows', data: cats(['Crude and vacuum', 'Hydroprocessing and H₂', 'FCC and gas plant', 'Offsites and utilities', 'Sulphur and treating'], [34, 24, 22, 15, 5]), unit: '%' },
      { title: 'EII by month', sub: 'Solomon basis', kind: 'chart', data: months(now, { v: { base: 96, drift: -5, noise: 0.4, dec: 0 } }, 'eii'), unit: 'EII', dec: 0, yDomain: [85, 100] },
      { title: 'Where the extra fuel goes', sub: 'Gcal/h above design', kind: 'rows', data: cats(['Preheat fouling', 'Heater excess air', 'Steam trap losses', 'Flare and purge', 'Insulation'], [2.0, 0.6, 1.4, 0.9, 0.5]), unit: 'Gcal/h', dec: 1 }]],
  }),
});

export default {
  'heater-tubes': HeaterTubes, 'preheat-train': PreheatTrain, 'refinery-flow': RefFlow, 'crude-vacuum': CrudeVacuum, 'conversion-units': Conversion, 'offsites-flare': Offsites,
  'refinery-vision': RefVision, 'flare-inspection': FlareInspection, ...boards,
};
