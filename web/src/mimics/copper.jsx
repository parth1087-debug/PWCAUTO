/* Smart Copper (Tamravati Copper, Kakinada): cell house thermal map, one cell in detail, plant and unit flows, camera walls, cathode inspection and boards. */
import React from 'react';
import { Mimic, Title, useMimic, MiniTrend } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Chip, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards, wide } from './gen-board.jsx';
import { hours, days, months, cats, grid, tAt, HOUR } from '../shared/analytics/gen.js';

/* ---------------- cell house model: 6 sections × 40 cells, the hot cells of each section and their contact temperature ---------------- */
const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F'];
const HOT = { A: [17], B: [], C: [4, 7, 11, 15, 19, 22, 27, 29, 31, 35, 38], D: [9, 33], E: [], F: [24] };
const CAUSE = ['Nodule', 'Nodule', 'Bent cathode', 'Nodule', 'Thick anode', 'Nodule', 'Nodule', 'Misplaced electrode', 'Nodule', 'Thick anode', 'Nodule'];
/** Contact temperature of a cell (°C): ambient band 46–60, hot cells 68–91; C-27 follows the live hottest contact. */
function cellTemp(sec, n, live) {
  const i = HOT[sec].indexOf(n);
  if (i < 0) return 47 + 11 * R(`ct${sec}${n}`);
  if (sec === 'C') return n === 27 ? live : Math.min(live - 2, 76 + 12 * R(`hc${n}`));
  return 66 + 6 * R(`hx${sec}${n}`);
}
const tCol = v => ironbow((v - 40) / 56);
const cid = (s, n) => `${s}-${String(n).padStart(2, '0')}`;

function CellHouse({ c }) {
  const m = useMimic(); const live = m.read('SEC-C', 'hot_max').v ?? 88; const sel = m.sel;
  const X0 = 74, Y0 = 92, CW = 19.6, RH = 64;
  const hotList = SECTIONS.flatMap(s => HOT[s].map((n, i) => ({ s, n, t: cellTemp(s, n, live), cause: s === 'C' ? CAUSE[i] : 'Bent cathode' }))).sort((a, b) => b.t - a.t);
  const totShorts = SECTIONS.reduce((s, x) => s + (m.read('SEC-' + x, 'shorts').v ?? 0), 0);
  return <g>
    <Title x={16} y={28}>Cell house thermal map · contact temperature of all 240 cells from the crane cameras</Title>
    <rect x={12} y={40} width={916} height={444} rx="8" style={{ fill: '#141820' }} />
    <text x={26} y={62} style={T(10.5, 700, '#c9d1da', { letterSpacing: '.07em' })}>LAST CRANE PASS · CONTACT BAR AND HANGER TEMPERATURE</text>
    <text x={914} y={62} textAnchor="end" style={{ ...T(10, 400, '#8b96a3'), ...MONO }}>crane 1: A, B · crane 2: C, D · crane 3: E, F · pass every 2 h</text>
    {Array.from({ length: 40 }, (_, k) => (k % 5 === 4 || k === 0) && <text key={k} x={X0 + k * CW + CW / 2} y={84} textAnchor="middle" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>{k + 1}</text>)}
    {SECTIONS.map((s, r) => { const a = 'SEC-' + s; const st = m.assetState(a); const y = Y0 + r * RH;
      return <g key={s} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <text x={24} y={y + 26} style={T(13, 700, st === 'bad' ? '#ff5a5f' : '#e8edf2')}>{s}</text>
        <text x={24} y={y + 42} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>{nf(m.read(a, 'shorts').v, 0)} sh</text>
        {Array.from({ length: 40 }, (_, k) => { const n = k + 1; const t = cellTemp(s, n, live); const hot = t >= 75;
          return <g key={k}><rect x={X0 + k * CW + 1} y={y} width={CW - 2} height={RH - 14} rx="2" style={{ fill: tCol(t) }} />
            {hot && <rect x={X0 + k * CW} y={y - 1} width={CW} height={RH - 12} rx="2" style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 1.6 }} />}
            {hot && <circle cx={X0 + k * CW + CW / 2} cy={y + (RH - 14) * (0.3 + 0.4 * R(`p${s}${n}`))} r="3.2" style={{ fill: ironbow(1) }} />}</g>; })}
        {sel === a && <rect x={X0 - 4} y={y - 4} width={40 * CW + 8} height={RH - 6} rx="4" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />}
      </g>; })}
    <defs><linearGradient id="cu-ib" x1="0" x2="1">{[0, 0.25, 0.5, 0.75, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
    <rect x={X0} y={466} width={220} height={8} rx="2" style={{ fill: 'url(#cu-ib)' }} />
    <text x={X0} y={462} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>40 °C</text><text x={X0 + 220} y={462} textAnchor="end" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>96 °C</text>
    <rect x={X0 + 250} y={465} width={12} height={10} rx="2" style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 1.6 }} /><text x={X0 + 268} y={474} style={T(9.5, 400, '#c9d1da')}>hot contact above 75 °C = short</text>
    <text x={914} y={474} textAnchor="end" style={T(9.5, 400, '#8b96a3')}>click a section for its values · each cell is one tile, hottest point marked</text>

    <Tile x={940} y={40} w={160} h={62} label="Shorts this shift" value={nf(totShorts, 0)} unit="all sections" sub="normal 30" st={totShorts > 40 ? 'bad' : 'good'} />
    <Tile x={1108} y={40} w={160} h={62} label="Hot contacts now" value={hotList.filter(h => h.t >= 75).length} unit="cells" sub="last pass, all cranes" st="bad" />
    <LiveTile a="SEC-C" t="ce" x={940} y={110} w={160} h={62} label="Section C current eff." sub="normal 96.4 %" />
    <LiveTile a="ELC-01" t="thio" x={1108} y={110} w={160} h={62} label="Thiourea, header C" sub="band 55–70 g/t" />
    <Panel x={940} y={182} w={328} h={302} title="Hot contact list" sub="last pass · hottest first" />
    <text x={952} y={222} style={T(9.5, 700, MUT)}>CELL</text><text x={1008} y={222} style={T(9.5, 700, MUT)}>CATH.</text><text x={1060} y={222} style={T(9.5, 700, MUT)}>°C</text><text x={1100} y={222} style={T(9.5, 700, MUT)}>CAUSE (CAMERA + V)</text>
    {hotList.slice(0, 10).map((h, i) => { const y = 242 + i * 23.5; const bad = h.t >= 75;
      return <g key={h.s + h.n} onClick={() => m.select('SEC-' + h.s)} style={{ cursor: 'pointer' }}>
        <text x={952} y={y} style={{ ...T(11, 700, bad ? BAD : WARN_T), ...NUM }}>{cid(h.s, h.n)}</text>
        <text x={1008} y={y} style={{ ...T(11), ...NUM }}>{h.s === 'C' && h.n === 27 ? 18 : 6 + Math.round(48 * R(`cat${h.s}${h.n}`))}</text>
        <text x={1060} y={y} style={{ ...T(11, 700), ...NUM }}>{nf(h.t, 0)}</text>
        <text x={1100} y={y} style={T(10.5)}>{h.cause}</text></g>; })}

    {SECTIONS.map((s, i) => { const a = 'SEC-' + s; const x = 12 + i * 154; const st = m.assetState(a);
      return <g key={s} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={496} width={146} height={92} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 1.6 }} />
        <text x={x + 10} y={514} style={T(11, 700)}>Section {s}</text>
        {[['Shorts', 'shorts', 0, ''], ['Cell voltage', 'cell_v', 3, ' V'], ['Current eff.', 'ce', 1, ' %'], ['Hottest', 'hot_max', 0, ' °C']].map(([l, t, d, u], k) => { const r = m.read(a, t);
          return <g key={t}><text x={x + 10} y={532 + k * 15} style={T(9.5, 400, MUT)}>{l}</text>
            <text x={x + 136} y={532 + k * 15} textAnchor="end" style={{ ...T(10, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, d)}{u}</text></g>; })}
      </g>; })}
    <Panel x={940} y={496} w={328} h={92} title="How shorts are found" />
    <text x={952} y={538} style={T(10)}>1 · crane camera images each cell top as it passes</text>
    <text x={952} y={554} style={T(10)}>2 · contact above 75 °C and cell V below 0.22 V</text>
    <text x={952} y={570} style={T(10)}>3 · cell and cathode number to the round tablet</text>
    <EventCard c={c} a="SEC-C" x={12} y={600} w={1256} h={146} n={150} />
  </g>;
}
function CellhouseThermal({ c }) { return <Mimic c={c} w={1280} h={760} note="radiometric thermal cameras on the three cell house cranes; one pass every 2 hours, every cell, every contact"><CellHouse c={c} /></Mimic>; }

/* ---------------- one cell in detail: C-27 ---------------- */
function CellDetail({ c }) {
  const m = useMimic(); const live = m.read('SEC-C', 'hot_max').v ?? 88; const N = 54; const HOTC = 18;
  const prof = Array.from({ length: N }, (_, i) => { const d = Math.abs(i + 1 - HOTC); return 50 + 6 * R(`pf${i}`) + Math.max(0, (live - 52) * Math.exp(-d * d / 2.2)) + (i + 1 === 41 ? 14 : 0); });
  const X0 = 40, W = 820, cw = W / N;
  return <g>
    <Title x={16} y={28}>Cell C-27 · thermal top view from crane 2, contact profile along the cell and the short</Title>
    <rect x={12} y={40} width={876} height={330} rx="8" style={{ fill: '#141820' }} />
    <text x={26} y={62} style={{ ...T(10.5, 600, '#c9d1da'), ...MONO }}>THC-02 · CELL C-27 · {new Date(c.db.now).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false })} IST · ε 0.95 (painted bar)</text>
    {/* tank, contact bars both sides, electrodes */}
    <rect x={X0 - 8} y={92} width={W + 16} height={236} rx="6" style={{ fill: ironbow(0.3) }} />
    <rect x={X0 - 8} y={80} width={W + 16} height={14} rx="3" style={{ fill: ironbow(0.42) }} />
    <rect x={X0 - 8} y={326} width={W + 16} height={14} rx="3" style={{ fill: ironbow(0.42) }} />
    {prof.map((t, i) => { const x = X0 + i * cw; const hot = t >= 75;
      return <g key={i}>
        <rect x={x + cw * 0.18} y={98} width={cw * 0.28} height={224} style={{ fill: ironbow((t - 44) / 70) }} />
        <rect x={x + cw * 0.6} y={102} width={cw * 0.22} height={216} style={{ fill: ironbow(0.36 + 0.06 * R(`an${i}`)) }} />
        <ellipse cx={x + cw * 0.32} cy={86} rx={cw * 0.45} ry={6} style={{ fill: tCol(t) }} />
        <ellipse cx={x + cw * 0.32} cy={333} rx={cw * 0.4} ry={5} style={{ fill: tCol(t - 8) }} />
        {hot && <rect x={x - 2} y={74} width={cw + 4} height={268} rx="3" style={{ fill: 'none', stroke: '#ff5a5f', strokeWidth: 2 }} />}
      </g>; })}
    <rect x={X0 + (HOTC - 1) * cw - 2} y={352} width={150} height={14} rx="2" style={{ fill: '#ff5a5f' }} />
    <text x={X0 + (HOTC - 1) * cw + 4} y={362} style={{ ...T(9, 700, '#fff'), ...MONO }}>SHORT · cathode {HOTC} · {nf(live, 0)} °C</text>
    <rect x={X0 + 41 * cw - 140} y={352} width={140} height={14} rx="2" style={{ fill: '#ffb020' }} />
    <text x={X0 + 41 * cw - 134} y={362} style={{ ...T(9, 700, '#141820'), ...MONO }}>WATCH · cathode 41 · 64 °C</text>
    <text x={26} y={94} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>anode bar</text>
    <rect x={X0 + W - 150} y={50} width={150} height={8} style={{ fill: 'url(#cu-ib2)' }} /><defs><linearGradient id="cu-ib2" x1="0" x2="1">{[0, 0.5, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o)} />)}</linearGradient></defs>
    <text x={X0 + W - 154} y={58} textAnchor="end" style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>40</text><text x={X0 + W + 4} y={58} style={{ ...T(8.5, 400, '#8b96a3'), ...MONO }}>96 °C</text>

    <Panel x={12} y={382} w={876} h={196} title="Contact temperature along the cell" sub="°C · 54 cathodes · this pass and the pass before" />
    {[50, 70, 90].map(v => { const y = 560 - (v - 40) * 2.6; return <g key={v}><line x1={60} x2={872} y1={y} y2={y} style={{ stroke: 'var(--m-eq-2)' }} /><text x={54} y={y + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v}</text></g>; })}
    <line x1={60} x2={872} y1={560 - 35 * 2.6} y2={560 - 35 * 2.6} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={870} y={560 - 35 * 2.6 - 4} textAnchor="end" style={T(9, 600, BAD)}>short threshold 75 °C</text>
    <polyline points={prof.map((t, i) => `${64 + i * 15},${560 - (Math.min(t, 64) - 40) * 2.6 + 6}`).join(' ')} style={{ fill: 'none', stroke: 'var(--m-muted)', strokeDasharray: '3 3', strokeWidth: 1.2 }} />
    <polyline points={prof.map((t, i) => `${64 + i * 15},${560 - (t - 40) * 2.6}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
    {prof.map((t, i) => t >= 62 && <circle key={i} cx={64 + i * 15} cy={560 - (t - 40) * 2.6} r="3.5" style={{ fill: t >= 75 ? BAD : WARN }} />)}
    {[1, 10, 18, 30, 41, 54].map(n => <text key={n} x={64 + (n - 1) * 15} y={574} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{n}</text>)}

    <Panel x={900} y={40} w={368} h={250} title="Cell C-27 · live" />
    <LiveTile a="SEC-C" t="hot_max" x={912} y={66} w={168} h={62} label="Hottest contact" sub="cathode 18" />
    <LiveTile a="SEC-C" t="cell_v" x={1088} y={66} w={168} h={62} label="Section C cell V" sub="C-27: 0.19 V" />
    <LiveTile a="ELC-01" t="thio" x={912} y={136} w={168} h={62} label="Thiourea, header C" sub="band 55–70" />
    <LiveTile a="ELC-01" t="cu" x={1088} y={136} w={168} h={62} label="Copper in electrolyte" sub="band 40–52" />
    <text x={912} y={222} style={T(10, 700, MUT)}>SECTION C CELL VOLTAGE · 48 H</text>
    <MiniTrend a="SEC-C" t="cell_v" x={912} y={228} w={344} h={50} />
    <Panel x={900} y={300} w={368} h={278} title="Short · what the agent sees" />
    {[['Contact bar', `${nf(live, 0)} °C at cathode 18, others 50–58 °C`], ['Cell voltage', '0.19 V against 0.31 V normal'], ['Pass before', '64 °C at the same cathode: growing'], ['Camera at stripping', 'nodules on 6 % of section C cathodes'], ['Current lost', 'about 300 A through the short'], ['Cause', 'Nodule · low thiourea on header C'], ['Action', 'Break off nodule, re-space, re-check next pass']].map(([k, v], i) =>
      <g key={k}><text x={912} y={340 + i * 33} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={912} y={354 + i * 33} style={T(11, i >= 5 ? 650 : 400, i === 5 ? BAD : 'var(--m-text)')}>{v}</text></g>)}
    <EventCard c={c} a="SEC-C" x={12} y={590} w={1256} h={156} n={150} />
  </g>;
}
function CellThermalDetail({ c }) { return <Mimic c={c} w={1280} h={760} note="the hanger bar of a shorted cathode carries extra current and heats up; the camera finds it before the voltage scan does"><CellDetail c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Smelter to rod · concentrate to cathode, with the acid plant and the cell house', note: 'DCS and PLC values over OPC UA; assays from the LIMS',
  zones: [
    { label: 'SMELTER · FLASH SMELTING → CONVERTING → ANODE', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'FSF-01', kind: 'furnace', label: 'Flash furnace', vals: [['feed', 'Concentrate feed'], ['matte_grade', 'Matte grade'], ['slag_temp', 'Slag temperature']] },
      { a: 'PSC-02', kind: 'drum', label: 'Converter 2', vals: [['blow', 'Blowing rate'], ['shell', 'Shell hot spot'], ['bath', 'Bath']] }, { a: 'AF-01', kind: 'furnace', label: 'Anode furnace 1', vals: [['temp', 'Bath'], ['o_ppm', 'Oxygen'], ['s_ppm', 'Sulphur']] },
      { a: 'CW-01', kind: 'roll', label: 'Casting wheel', vals: [['rate', 'Anodes / h'], ['wt_dev', 'Weight spread'], ['reject', 'Rejects']] }] },
    { label: 'GAS · BOILER AND ACID PLANT', x: 12, y: 356, w: 450, h: 300, units: [{ a: 'WHB-01', kind: 'boiler', label: 'Waste heat boiler', vals: [['steam', 'Steam'], ['drum_p', 'Drum pressure']] }, { a: 'ACP-01', kind: 'column', label: 'Acid plant', vals: [['conv', 'Conversion'], ['stack', 'Stack SO₂'], ['make', 'Acid make']] }] },
    { label: 'REFINERY AND ROD', x: 474, y: 356, w: 454, h: 300, units: [{ a: 'SEC-C', kind: 'cell', label: 'Cell house (C shown)', vals: [['shorts', 'Shorts'], ['ce', 'Current eff.'], ['hot_max', 'Hottest contact']] }, { a: 'ROD-01', kind: 'roll', label: 'CCR rod mill', vals: [['speed', 'Rate'], ['o_ppm', 'Oxygen'], ['cond', 'Conductivity']] }] }],
  side: { title: 'Plant today', tiles: [['SEC-C', 'shorts', 'Shorts, section C', 'normal 5'], ['PSC-02', 'shell', 'PSC-02 shell', 'alarm 340 °C'], ['ACP-01', 'stack', 'Stack SO₂', 'limit 800'], ['CW-01', 'wt_dev', 'Anode spread', 'limit 6 kg']], event: 'SEC-C', eventH: 250,
    notes: ['Anode quality from the casting wheel decides how many shorts the cell house sees two days later.'] } });

const SmelterConverting = makeFlow({ title: 'Flash smelting and converting · furnace, oxygen, converters, anode furnaces and casting', note: 'DCS values; shell temperatures from the converter thermal scanner after each cycle',
  zones: [
    { label: 'FLASH SMELTING', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'OXY-01', kind: 'column', label: 'Oxygen plant', vals: [['flow', 'O₂ flow'], ['purity', 'Purity'], ['kw', 'Power']] }, { a: 'FSF-01', kind: 'furnace', label: 'Flash furnace', vals: [['feed', 'Feed'], ['o2', 'O₂ enrichment'], ['slag_cu', 'Cu in slag']] }, { a: 'WHB-01', kind: 'boiler', label: 'Waste heat boiler', vals: [['steam', 'Steam'], ['dp', 'Draught loss']] }] },
    { label: 'CONVERTERS · ANODE FURNACES · CASTING', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'PSC-01', kind: 'drum', label: 'Converter 1', vals: [['blow', 'Blowing'], ['shell', 'Shell']] }, { a: 'PSC-02', kind: 'drum', label: 'Converter 2', vals: [['blow', 'Blowing'], ['shell', 'Shell']] }, { a: 'PSC-03', kind: 'drum', label: 'Converter 3 · standby', vals: [['blow', 'Blowing'], ['shell', 'Shell']] },
      { a: 'AF-02', kind: 'furnace', label: 'Anode furnace 2', vals: [['temp', 'Bath'], ['o_ppm', 'Oxygen']] }, { a: 'CW-01', kind: 'roll', label: 'Casting wheel', vals: [['wt_dev', 'Weight spread'], ['mould_temp', 'Mould temp']] }] }],
  side: { title: 'Converter PSC-02', tiles: [['PSC-02', 'shell', 'Shell hot spot', 'tuyeres 29–33'], ['PSC-02', 'blow', 'Blowing rate', 'Nm³/min'], ['FSF-01', 'matte_grade', 'Matte grade', 'band 62–67 %'], ['FSF-01', 'slag_temp', 'Slag temperature', 'band 1,230–1,300']], event: 'PSC-02', eventH: 250,
    notes: ['The shell scan after each cycle shows where the bricks are thinnest; 380 °C stops the converter.'] } });

const AcidGas = makeFlow({ title: 'Off-gas and acid plant · converter gas strength, conversion beds and stack SO₂', note: 'CEMS at the stack; gas analysers after the boiler and at the plant inlet',
  zones: [
    { label: 'GAS SOURCES', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'FSF-01', kind: 'furnace', label: 'Flash furnace', vals: [['feed', 'Feed'], ['o2', 'O₂ enrichment']] }, { a: 'PSC-01', kind: 'drum', label: 'Converter 1', vals: [['so2', 'SO₂ in gas'], ['blow', 'Blowing']] }, { a: 'PSC-02', kind: 'drum', label: 'Converter 2', vals: [['so2', 'SO₂ in gas'], ['blow', 'Blowing']] }, { a: 'WHB-01', kind: 'boiler', label: 'Boiler and ESP', vals: [['steam', 'Steam'], ['drum_p', 'Drum p']] }] },
    { label: 'DOUBLE-CONTACT ACID PLANT', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'ACP-01', kind: 'column', label: 'Converter beds 1–4', vals: [['bed1', 'Bed 1 inlet'], ['conv', 'Conversion']] }, { a: 'ACP-01', kind: 'tank', label: 'Absorption and acid', vals: [['acid', 'Acid strength'], ['make', 'Acid make']] }, { a: 'ACP-01', kind: 'fan', label: 'Stack', vals: [['stack', 'Stack SO₂']] }] }],
  side: { title: 'Acid plant ACP-01', tiles: [['ACP-01', 'stack', 'Stack SO₂', 'limit 800 mg/Nm³'], ['ACP-01', 'conv', 'Conversion', 'min 99.7 %'], ['ACP-01', 'bed1', 'Bed 1 inlet', 'band 415–430 °C'], ['PSC-01', 'so2', 'Converter 1 gas', 'SO₂ %']], event: 'ACP-01', eventH: 250,
    notes: ['Staggered converter blowing keeps the gas strength steady and the beds hot.'] } });

const Tankhouse = makeFlow({ title: 'Tankhouse · rectifiers, six sections, electrolyte and additives, stripping machine', note: 'rectifier and circulation values from the tankhouse PLC; assays every 4 hours',
  zones: [
    { label: 'DC SUPPLY AND SECTIONS A–C', x: 12, y: 44, w: 916, h: 290, link: false, units: [{ a: 'RECT-01', kind: 'transformer', label: 'Rectifier 1', vals: [['amps', 'DC current'], ['volts', 'Circuit V'], ['oil', 'Oil temp']] }, ...['A', 'B', 'C'].map(s => ({ a: 'SEC-' + s, kind: 'cell', label: 'Section ' + s, vals: [['shorts', 'Shorts'], ['ce', 'Current eff.'], ['cell_v', 'Cell V']] }))] },
    { label: 'DC SUPPLY AND SECTIONS D–F', x: 12, y: 346, w: 916, h: 290, link: false, units: [{ a: 'RECT-02', kind: 'transformer', label: 'Rectifier 2', vals: [['amps', 'DC current'], ['volts', 'Circuit V'], ['oil', 'Oil temp']] }, ...['D', 'E', 'F'].map(s => ({ a: 'SEC-' + s, kind: 'cell', label: 'Section ' + s, vals: [['shorts', 'Shorts'], ['ce', 'Current eff.'], ['cell_v', 'Cell V']] }))] }],
  side: { title: 'Electrolyte and cathodes', tiles: [['ELC-01', 'thio', 'Thiourea, header C', 'band 55–70 g/t'], ['ELC-01', 'glue', 'Glue', 'band 70–130 g/t'], ['ELC-01', 'cu', 'Copper', 'g/L'], ['CSM-01', 'reject', 'Cathode rejects', 'limit 3 %']], event: 'SEC-C', eventH: 250,
    notes: ['Every short takes about 300 A that would have plated copper: shorts are lost metal and wasted power.'] } });

/* ---------------- cameras ---------------- */
const CellhouseCams = makeWall({ title: 'Cell house cameras · three crane thermal cameras, cathode surface, crane bay and electrolyte leaks',
  cams: [
    { id: 'THC-01', a: 'THC-01', t: 'max', scene: 'thermalGrid', o: { rows: 4, cols: 10, hot: [[2, 6]], warm: [[0, 3]] }, title: 'Crane 1 thermal · sections A and B', loc: 'Cell house bay 1 · pass every 2 h', good: 'Normal', bad: 'Hot contact', det: ['Hot contact A-17', 'No hot contact'], status: r => `Hottest contact ${nf(r.v, 0)} °C · 1 cell to watch (A-17)` },
    { id: 'THC-02', a: 'THC-02', t: 'max', scene: 'thermalGrid', o: { rows: 4, cols: 10, hot: [[1, 6], [3, 2], [0, 8]], warm: [[2, 4]] }, title: 'Crane 2 thermal · sections C and D', loc: 'Cell house bay 2 · pass every 2 h', good: 'Normal', bad: 'Shorts', det: ['Short C-27 cath 18 · 91 °C', 'No hot contact'], status: (r, read) => `Hottest contact ${nf(r.v, 0)} °C · ${nf(read('THC-02', 'hot').v, 0)} hot contacts in this pass` },
    { id: 'THC-03', a: 'THC-03', t: 'max', scene: 'thermalGrid', o: { rows: 4, cols: 10, hot: [[3, 3]] }, title: 'Crane 3 thermal · sections E and F', loc: 'Cell house bay 3 · pass every 2 h', good: 'Normal', bad: 'Hot contact', det: ['Hot contact F-24', 'No hot contact'], status: r => `Hottest contact ${nf(r.v, 0)} °C · F-24 warm, not a short` },
    { id: 'CAM-CS-01', a: 'CSM-01', t: 'reject', scene: 'parts', o: { shape: 'block', colour: '#c87533' }, title: 'Cathode surface · stripping machine', loc: 'Stripping machine infeed', good: 'Surface OK', bad: 'Nodules', det: ['Nodules 0.88', 'Smooth surface 0.96'], status: r => `Cathode rejects ${nf(r.v, 1)} % · nodules on section C cathodes`, force: 'warn' },
    { id: 'CAM-CB-01', scene: 'ppe', o: { zone: true }, title: 'Crane bay · people under the load', loc: 'Cell house aisle 2', good: 'Aisle clear', bad: 'Person under load', det: ['Person under crane hook', 'Aisle clear · PPE OK'], status: () => 'Crane 2 lifting crop · walkway clear · acid PPE on all' },
    { id: 'CAM-EL-01', scene: 'leak', o: { fluid: '#4fa3c7' }, title: 'Electrolyte leak watch · cell floor', loc: 'Below sections C and D', good: 'No leak', bad: 'Leak', det: ['Electrolyte on floor', 'Floor dry'], status: () => 'Floor dry · sump levels normal' },
  ] });
const SmelterVision = makeWall({ title: 'Smelter vision · converter shell, furnace tap, casting, anode shape, stack and tapping floor',
  cams: [
    { id: 'TS-PSC-02', a: 'PSC-02', t: 'shell', scene: 'thermalShell', o: { at: 0.62 }, title: 'Converter 2 shell scan', loc: 'Scanner on the converter aisle', good: 'Shell OK', bad: 'Hot band', det: ['Hot band tuyeres 29–33', 'Shell in band'], status: r => `Hottest shell ${nf(r.v, 0)} °C (alarm 340, stop 380) · 412 cycles since reline` },
    { id: 'CAM-FT-01', a: 'FSF-01', t: 'slag_temp', scene: 'flame', title: 'Flash furnace slag tap', loc: 'Tapping floor · slag hole 2', good: 'Tap normal', bad: 'Tap hot', det: ['Tap hot', 'Slag flow normal'], status: r => `Slag ${nf(r.v, 0)} °C · flow steady · no splash on the launder` },
    { id: 'CAM-PR-01', a: 'CW-01', t: 'reject', scene: 'pour', o: { metal: 'copper' }, title: 'Anode pour · casting wheel', loc: 'Casting wheel ladle', good: 'Pour OK', bad: 'Splash', det: ['Splash at lug', 'Pour centred'], status: r => `Rejects ${nf(r.v, 1)} % · pour centred · mould spray even` },
    { id: 'CAM-AS-01', a: 'CW-01', t: 'wt_dev', scene: 'parts', o: { shape: 'casting', colour: '#b5652d' }, title: 'Anode shape and lugs', loc: 'Anode take-off', good: 'Shape OK', bad: 'Thick bottom', det: ['Thick bottom anode 0.82', 'Shape in band'], status: r => `Weight spread ${nf(r.v, 1)} kg (limit 6) · heavy anodes late in charge` },
    { id: 'CAM-ST-01', a: 'ACP-01', t: 'stack', scene: 'smoke', o: { kind: 'stack' }, title: 'Acid plant stack plume', loc: 'Stack camera', good: 'No plume', bad: 'Visible plume', det: ['Plume visible 0.7', 'No plume'], status: r => `Stack SO₂ ${nf(r.v, 0)} mg/Nm³ (limit 800) · plume faint` },
    { id: 'CAM-TF-01', scene: 'ppe', o: { zone: true }, title: 'Tapping floor · aluminised suits', loc: 'Flash furnace tapping floor', good: 'PPE OK', bad: 'PPE missing', det: ['Suit missing', 'Aluminised suit on all'], status: () => 'Two tappers on the floor · face shields and suits on' },
  ] });
const CathodeInspection = makeInspect({ title: 'Cathode inspection · every cathode at the stripping machine checked for nodules, burns and stains',
  cam: { id: 'CAM-CS-01', a: 'CSM-01', t: 'reject', scene: 'parts', o: { shape: 'block', colour: '#c87533' }, title: 'Cathode surface camera', loc: 'Stripping machine · 410 cathodes an hour', good: 'Surface OK', bad: 'Nodules', det: ['Nodules 0.88', 'Smooth surface 0.96'], force: 'warn' },
  tiles: [['CSM-01', 'reject', 'Cathode rejects', 'limit 3 %'], ['CSM-01', 'weight', 'Cathode weight', 'kg'], ['ELC-01', 'thio', 'Thiourea, header C', 'band 55–70'], ['SEC-C', 'shorts', 'Shorts, section C', 'normal 5']],
  defects: [['Nodules', 186, 120], ['Short-circuit burns', 92], ['Sulphate stains', 64], ['Edge growth', 41], ['Bent sheet', 22], ['Lead streaks', 9]],
  decision: ['Pass · LME grade A', 'Downgrade · nodules on section C cathodes'],
  stats: [['Cathodes today', ['6,120', '', '355 t']], ['Downgraded', ['2.4', '%', 'section C 6 %', 'warn']], ['Section C', ['6.1', '%', 'with nodules', 'bad']], ['Model', ['98.4', '%', 'agreement with QA']], ['Image to decision', ['60', 'ms', 'per face']]],
  how: ['Both faces of each cathode are imaged as the stripper opens the sheets.', 'The model marks nodules, burns from shorts, sulphate stains and edge growth.', 'Each cathode keeps its cell number, so defects map back to the section and header.', 'A rise in nodules on one section points the agent to that header’s additive dosing.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'shorts-ce': now => ({
    tiles: [{ label: 'Shorts per 1,000 cell-days', value: '26', unit: '', sub: 'target 18 · was 41' }, { label: 'Section C this shift', value: '14', unit: 'shorts', sub: 'normal 5', st: 'bad' }, { label: 'Current efficiency', value: '96.1', unit: '%', sub: 'target 97 %' }, { label: 'Copper lost to shorts', value: '6.8', unit: 't / day', sub: 'all sections, today', st: 'warn' }, { label: 'Value lost', value: '₹54', unit: 'lakh / day', sub: 'at ₹7.9 lakh per tonne' }],
    main: { title: 'Shorts each shift by section', sub: 'count · 7 days', legend: [['Section C', 'bad', 1], ['Other sections, average', 'base', 1]], kind: 'trend', data: hours(now, 21, { c: { base: 5, ramp: [0.86, 9], noise: 0.8, dec: 0 }, o: { base: 4.6, noise: 0.7, dec: 0 } }, 'sh').map((d, i) => ({ ...d, t: now - (20 - i) * 8 * HOUR })), unit: 'shorts', dec: 0, refs: [{ y: 10, label: 'Limit 10', color: 'bad' }], series: [{ key: 'c', name: 'Section C', color: 'bad' }, { key: 'o', name: 'Others', color: 'base' }] },
    finding: { agent: 'Cell House Thermal Agent', lines: ['Shorts in section C started to climb 14 hours ago, when the thiourea dose on header C fell to 38 g/t. The thermal camera found 11 shorted cells on the last pass.', 'Remove the shorts now and re-prime the header C pump. Section C gets a thermal check every crane pass until shorts are under 6.'], facts: [['Hot contacts, section C', '11 cells · worst 91 °C', 'bad'], ['Thiourea, header C', '38 g/t · band 55–70', 'bad'], ['Current lost per short', 'about 300 A']], actions: ['Send the short list to the round', 'Re-prime header C pump', 'Watch C every pass'] },
    rows: [[
      { title: 'Current efficiency by section', sub: '% · rolling 24 h', kind: 'chart', data: cats(['A', 'B', 'C', 'D', 'E', 'F'], [96.6, 96.8, 94.5, 96.2, 96.9, 96.5]).map(d => ({ ...d, st: d.v < 95 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [92, 98], refs: [{ y: 97, label: 'Target 97', color: 'bad' }] },
      { title: 'Shorts by cause', sub: 'removal round records · 30 days', kind: 'rows', data: cats(['Nodule', 'Bent or thick anode', 'Bent cathode', 'Misplaced electrode', 'Fallen lug'], [312, 188, 96, 54, 12]), unit: 'shorts' },
      { title: 'Found by', sub: 'share of shorts · 30 days', kind: 'rows', data: cats(['Thermal camera first', 'Voltage scan first', 'Operator round first'], [71, 21, 8]), unit: '%' }],
      [{ title: 'Hot contacts by cell and pass · section C', sub: '°C above 70 · last 12 passes · darker is hotter', kind: 'heat', rows: ['C-04', 'C-07', 'C-11', 'C-15', 'C-19', 'C-22', 'C-27', 'C-29', 'C-31', 'C-35', 'C-38'], cols: Array.from({ length: 12 }, (_, i) => `P${i + 1}`), values: grid(11, 12, { base: 0, noise: 1, hot: [[6, 7, 6], [6, 8, 10], [6, 9, 14], [6, 10, 18], [6, 11, 21], [0, 10, 8], [0, 11, 9], [3, 11, 10], [8, 9, 6], [8, 10, 9], [8, 11, 12], [10, 11, 7], [5, 11, 8], [2, 10, 7], [2, 11, 9]], seed: 'hc' }), max: 21, unit: '°C', label: 60 }]],
  }),
  'cathode-quality': now => ({
    tiles: [{ label: 'LME grade A', value: '98.6', unit: '%', sub: 'target 99.5 %' }, { label: 'Downgraded today', value: '2.4', unit: '%', sub: 'section C 6.1 %', st: 'warn' }, { label: 'Lead in cathode', value: '0.6', unit: 'ppm', sub: 'limit 5' }, { label: 'Sulphur in cathode', value: '4.1', unit: 'ppm', sub: 'limit 15' }, { label: 'Premium lost', value: '₹3.2', unit: 'lakh / day', sub: 'downgrade discount' }],
    main: { title: 'Cathode downgrades by section', sub: '% · 14 days', legend: [['Section C', 'bad', 1], ['Plant', 'main', 1]], kind: 'trend', hours: false, data: days(now, 14, { c: { base: 1.6, ramp: [0.9, 4.4], noise: 0.2, dec: 1 }, p: { base: 1.4, ramp: [0.9, 0.9], noise: 0.12, dec: 1 } }, 'cq'), unit: '%', dec: 1, series: [{ key: 'c', name: 'Section C', color: 'bad' }, { key: 'p', name: 'Plant' }] },
    finding: { agent: 'Cell House Thermal Agent', lines: ['Nodules are the main downgrade cause today, almost all from section C, where the thiourea dose fell.', 'Restore the dose and check the stripping camera on the next crop from section C.'], facts: [['Nodules, section C', '6.1 % of cathodes', 'bad'], ['Other sections', '0.8–1.2 %'], ['Grade A plant', '98.6 %']], actions: ['Restore header C dosing', 'Sort the section C crop'] },
    rows: [[
      { title: 'Defects by class', sub: 'cathode camera · this week', kind: 'rows', data: cats(['Nodules', 'Short-circuit burns', 'Sulphate stains', 'Edge growth', 'Bent sheet', 'Lead streaks'], [186, 92, 64, 41, 22, 9]), unit: 'cathodes' },
      { title: 'Impurities in cathode', sub: 'ppm · last 10 lots', kind: 'chart', data: cats(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10'], { s: [3.6, 3.9, 4.2, 3.8, 4.0, 4.4, 4.1, 4.6, 4.3, 4.1], pb: [0.5, 0.6, 0.5, 0.7, 0.6, 0.5, 0.6, 0.8, 0.6, 0.6] }), unit: 'ppm', series: [{ key: 's', name: 'Sulphur' }, { key: 'pb', name: 'Lead', color: 'base' }], legend: [['Sulphur', 'main'], ['Lead', 'base']] },
      { title: 'Grade A by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 97.3, drift: 1.4, noise: 0.15, dec: 1 } }, 'ga'), unit: '%', yDomain: [96, 100] }]],
  }),
  'smelter-performance': now => ({
    tiles: [{ label: 'Concentrate smelted', value: '3,980', unit: 't / day', sub: 'plan 4,050' }, { label: 'Matte grade', value: '64.6', unit: '%', sub: 'band 62–67 %' }, { label: 'Cu in slag', value: '1.62', unit: '%', sub: 'limit 2.2 %' }, { label: 'Copper recovery', value: '97.9', unit: '%', sub: 'target 98.3 %' }, { label: 'Converter cycles', value: '412', unit: 'PSC-02', sub: 'reline at 450', st: 'warn' }],
    main: { title: 'Matte grade and slag copper', sub: '24 h', legend: [['Matte grade %', 'main', 1], ['Cu in slag × 40', 'soft', 1]], kind: 'trend', data: hours(now, 24, { m: { base: 64.5, noise: 0.35, dec: 1 }, s: { base: 64.8, noise: 2.4, dec: 1 } }, 'mg'), unit: '%', yDomain: [58, 72], series: [{ key: 'm', name: 'Matte grade' }, { key: 's', name: 'Cu in slag × 40', color: 'soft' }] },
    finding: { agent: 'Furnace Integrity Agent', lines: ['Converter PSC-02 shell is at 352 °C at tuyeres 29–33 after 412 cycles. At this rate it reaches the 380 °C stop in about 7 days.', 'Gun the tuyere line at the next skim, blow 5 % less and move load to PSC-03 until the reline in the planned shutdown.'], facts: [['Shell hot band', '352 °C · alarm 340', 'bad'], ['Brick left, estimated', 'about 140 mm'], ['Shutdown window', 'in 6 days']], actions: ['Gun at next skim', 'Move load to PSC-03', 'Confirm reline crew'] },
    rows: [[
      { title: 'Shell hottest point by converter', sub: '°C · 30 cycles', legend: [['PSC-01', 'base', 1], ['PSC-02', 'bad', 1]], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 262, drift: 8, noise: 5, dec: 0 }, b: { base: 262, ramp: [0.6, 90], noise: 5, dec: 0 } }, 'shl'), unit: '°C', dec: 0, refs: [{ y: 340, label: 'Alarm 340', color: 'bad' }], series: [{ key: 'a', name: 'PSC-01', color: 'base' }, { key: 'b', name: 'PSC-02', color: 'bad' }] },
      { title: 'Converter time split', sub: '% of cycle · this week', kind: 'rows', data: cats(['Slag blow', 'Copper blow', 'Charging and skimming', 'Punching delays', 'Waiting for crane'], [34, 38, 14, 8, 6]), unit: '%' },
      { title: 'Recovery by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 97.4, drift: 0.5, noise: 0.08, dec: 1 } }, 'rec'), unit: '%', yDomain: [96.5, 98.5] }]],
  }),
  'acid-emissions': now => ({
    tiles: [{ label: 'Stack SO₂', value: '730', unit: 'mg/Nm³', sub: 'limit 800 · normal 410', st: 'warn' }, { label: 'Conversion', value: '99.74', unit: '%', sub: 'min 99.7 %', st: 'warn' }, { label: 'Sulphur fixation', value: '99.6', unit: '%', sub: 'consent 99.5 %' }, { label: 'Acid make', value: '3,170', unit: 't / day', sub: 'plan 3,200' }, { label: 'Acid credit', value: '₹1.1', unit: 'crore / month', sub: 'at ₹1,150 per t' }],
    main: { title: 'Stack SO₂ and bed 1 inlet', sub: '48 h', legend: [['Stack SO₂', 'main', 1], ['Bed 1 inlet (right scale × 2)', 'soft', 1]], kind: 'trend', data: hours(now, 48, { s: { base: 410, ramp: [0.58, 320], noise: 18, dec: 0 }, b: { base: 840, ramp: [0.58, -16], noise: 2, dec: 0 } }, 'stk').map(d => ({ ...d, b: d.b - 160 })), unit: 'mg/Nm³', dec: 0, refs: [{ y: 800, label: 'Consent 800', color: 'bad' }], series: [{ key: 's', name: 'Stack SO₂' }, { key: 'b', name: 'Bed 1 × 2 − 160', color: 'soft' }] },
    finding: { agent: 'Acid Plant & Emissions Agent', lines: ['Stack SO₂ has risen for 20 hours because bed 1 runs 8 °C cold when the converters blow out of step and the gas strength swings.', 'Close the bed 1 bypass to raise the inlet to 424 °C and stagger the converter blowing by 20 minutes.'], facts: [['Bed 1 inlet', '412 °C · set 420', 'warn'], ['Gas strength swing', '8.4–11 % SO₂'], ['Bypass valve', '32 % open']], actions: ['Bed 1 inlet to 424 °C', 'Stagger converter blowing', 'Watch stack 2 h'] },
    rows: [[
      { title: 'Emissions against consent', sub: '% of limit · this month', kind: 'rows', data: cats(['Acid plant SO₂', 'Furnace stack SO₂', 'Dust, acid plant', 'NOx', 'Dust, furnace'], [72, 41, 38, 22, 30]).map(d => ({ ...d, st: d.v > 70 ? 'warn' : undefined })), colorBy: true, unit: '%' },
      { title: 'Gas strength at the plant inlet', sub: '% SO₂ · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 9.6, noise: 0.9, dec: 1 } }, 'gs'), unit: '%', dec: 1, refs: [{ y: 9, label: 'Min for autothermal 9 %', color: 'bad' }] },
      { title: 'Sulphur fixation by month', sub: '%', kind: 'chart', data: months(now, { v: { base: 99.45, drift: 0.18, noise: 0.03, dec: 2 } }, 'sf'), unit: '%', dec: 2, yDomain: [99.2, 99.8] }]],
  }),
  'tankhouse-energy': now => ({
    tiles: [{ label: 'Energy per tonne cathode', value: '318', unit: 'kWh/t', sub: 'target 305 · was 336' }, { label: 'Cell voltage, average', value: '0.305', unit: 'V', sub: 'all sections' }, { label: 'Current density', value: '320', unit: 'A/m²', sub: '38.5 kA per circuit' }, { label: 'Lost to shorts', value: '9', unit: 'kWh/t', sub: 'section C mostly', st: 'warn' }, { label: 'Tankhouse power', value: '₹2.9', unit: 'crore / month', sub: '₹6.4 per kWh' }],
    main: { title: 'kWh per tonne cathode', sub: '30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 328, drift: -12, step: [0.94, 6], noise: 2.5, dec: 0 } }, 'kwh'), unit: 'kWh/t', dec: 0, refs: [{ y: 305, label: 'Target 305', color: 'bad' }] },
    finding: { agent: 'Cell House Thermal Agent', lines: ['Energy per tonne rose 6 kWh/t in two days: shorts in section C take current that plates no copper.', 'Clearing the shorts and raising the electrolyte by 1 °C brings the tankhouse back near 310 kWh/t.'], facts: [['Shorts, section C', '14 a shift', 'bad'], ['Current efficiency C', '94.5 %'], ['+1 °C electrolyte', '−3 mV per cell']], actions: ['Clear section C shorts', 'Electrolyte to 65 °C'] },
    rows: [[
      { title: 'Cell voltage by section', sub: 'V · this shift', kind: 'chart', data: cats(['A', 'B', 'C', 'D', 'E', 'F'], [0.303, 0.301, 0.29, 0.306, 0.302, 0.304]), unit: 'V', dec: 3, yDomain: [0.27, 0.32] },
      { title: 'Rectifier current', sub: 'kA · 24 h', legend: [['Rectifier 1', 'main', 1], ['Rectifier 2', 'soft', 1]], kind: 'trend', data: hours(now, 24, { a: { base: 38.5, noise: 0.12, dec: 1 }, b: { base: 38.4, noise: 0.12, dec: 1 } }, 'rc'), unit: 'kA', yDomain: [37, 40], series: [{ key: 'a', name: 'Rectifier 1' }, { key: 'b', name: 'Rectifier 2', color: 'soft' }] },
      { title: 'Plant power split', sub: '% of MWh', kind: 'rows', data: cats(['Tankhouse rectifiers', 'Oxygen plant', 'Acid plant blowers', 'Smelter fans and drives', 'Rod mill', 'Other'], [41, 17, 14, 12, 7, 9]), unit: '%' }]],
  }),
  'anode-quality': now => ({
    tiles: [{ label: 'Anodes in weight band', value: '94.5', unit: '%', sub: 'target 97 %' }, { label: 'Weight spread, wheel 1', value: '6.8', unit: 'kg', sub: 'limit 6 kg', st: 'warn' }, { label: 'Rejects remelted', value: '1.8', unit: '%', sub: 'fins, lugs, thick bottoms' }, { label: 'Anodes cast today', value: '2,180', unit: '', sub: '850 t' }, { label: 'Shorts from anodes', value: '29', unit: '%', sub: 'of all shorts, 30 days' }],
    main: { title: 'Anode weight through each furnace charge', sub: 'kg above nominal · last 4 charges', kind: 'trend', data: hours(now, 48, { v: { base: 0.5, noise: 2.4, cycle: 6, ramp: [0.3, 4], dec: 1 } }, 'aw'), unit: 'kg', dec: 1, refs: [{ y: 6, label: '+6 kg', color: 'bad' }, { y: -6, label: '−6 kg', color: 'bad' }] },
    finding: { agent: 'Anode Quality Agent', lines: ['Anodes from the second half of every charge are 7–9 kg heavy: the ladle load cell zero has drifted 4.2 kg.', 'Recalibrate the load cell at the next charge change and send anodes over +6 kg back to the furnace.'], facts: [['Load cell zero drift', '4.2 kg', 'warn'], ['Heavy anodes, last 2 days', '7 %'], ['Section C loaded from these charges', 'yes']], actions: ['Recalibrate ladle', 'Remelt heavy anodes', 'Mark section C cells'] },
    rows: [[
      { title: 'Anode rejects by fault', sub: 'count · this week', kind: 'rows', data: cats(['Thick bottom', 'Fins', 'Bent lug', 'Blister', 'Crack'], [120, 88, 46, 22, 9]), unit: 'anodes' },
      { title: 'Shorts in the first 48 h against anode spread', sub: 'shorts per 1,000 cells by crop', kind: 'chart', data: cats(['< 3 kg', '3–4 kg', '4–5 kg', '5–6 kg', '> 6 kg'], [14, 17, 22, 29, 41]).map(d => ({ ...d, st: d.name === '> 6 kg' ? 'bad' : undefined })), colorBy: true, unit: 'shorts', dec: 0 },
      { title: 'Anode chemistry', sub: 'ppm · last 10 charges', kind: 'chart', data: cats(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10'], { o: [1580, 1620, 1700, 1550, 1600, 1680, 1640, 1590, 1610, 1630] }), unit: 'ppm O', dec: 0, yDomain: [1200, 2200], refs: [{ y: 2000, label: 'Max 2,000', color: 'bad' }] }]],
  }),
});

export default {
  'cellhouse-thermal': CellhouseThermal, 'cell-thermal-detail': CellThermalDetail, 'plant-flow': PlantFlow, 'smelter-converting': SmelterConverting, 'acid-gas': AcidGas, tankhouse: Tankhouse,
  'cellhouse-cameras': CellhouseCams, 'smelter-vision': SmelterVision, 'cathode-inspection': CathodeInspection, ...boards,
};
