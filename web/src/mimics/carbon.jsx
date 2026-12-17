/* Smart Carbon Black (Shyamal Carbon, Dahej): reactor line in detail, bag filter compartment map, plant and unit flows, cameras, pellet inspection and boards. */
import React from 'react';
import { Mimic, Title, Zone, Equip, Val, Pipe, useMimic, MiniTrend } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Panel, LiveTile, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, ironbow } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid, HOUR } from '../shared/analytics/gen.js';

const stc = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');

/* ---------------- reactor 3 in detail: side view, temperature along the reactor, the four reactors ---------------- */
/** Smoke temperature along the reactor (°C) at distance d (m) from the burner. rx: reaction zone, qt: after the first quench. */
function prof(d, rx, qt) {
  if (d < 2.5) return 1950;
  if (d < 3.5) return 1950 - (d - 2.5) * 70;
  if (d < 8) return 1880 - (d - 3.5) * (1880 - rx) / 4.5;
  if (d < 8.6) return rx - (d - 8) / 0.6 * (rx - qt);
  return qt - (d - 8.6) * 4;
}
const heat = t => ironbow((t - 600) / 1500);

function ReactorBody({ c }) {
  const m = useMimic(); const r = (a, t) => m.read(a, t);
  const rx = r('RX-03', 'rx_t').v ?? 1795, qt = r('RX-03', 'quench_t').v ?? 1058;
  const segs = Array.from({ length: 46 }, (_, i) => 3.5 + i * (10.5 / 46)); /* reaction zone, 3.5–14 m */
  const PX = d => 64 + d * 59.5, PY = t => 540 - (t - 700) / 1300 * 150;
  const dd = Array.from({ length: 57 }, (_, i) => i * 0.25);
  const cards = [['RX-01', 'Reactor 1 · N330'], ['RX-02', 'Reactor 2 · N550'], ['RX-03', 'Reactor 3 · N330'], ['RX-04', 'Reactor 4 · N220']];
  return <g>
    <Title x={16} y={28}>Reactor 3 (N330) · burner, choke, reaction zone, quench and air preheater</Title>
    <Zone x={12} y={40} w={916} h={300} label="REACTOR 3 · SIDE VIEW, NOT TO SCALE · COLOUR = SMOKE TEMPERATURE" />
    {/* process air from the air preheater to the burner, gas, oil */}
    <Pipe pts={[[866, 96], [866, 70], [150, 70], [150, 120]]} kind="air" arrow />
    <text x={580} y={86} textAnchor="middle" style={T(10, 400, MUT)}>process air from the air preheater · {nf(r('RX-03', 'air').v, 1)} kNm³/h at {nf(r('RX-03', 'air_t').v, 0)} °C</text>
    <Pipe pts={[[20, 176], [58, 176]]} kind="gas" arrow />
    <text x={20} y={168} style={T(9.5, 400, MUT)}>gas</text>
    <Pipe pts={[[200, 98], [314, 98], [314, 150]]} kind="oil" arrow />
    <text x={196} y={92} style={T(9.5, 400, MUT)}>oil from TK-01 · {nf(r('RX-03', 'oil_t').v, 0)} °C</text>
    <Equip a="RX-03" x={60} y={122} w={732} h={108}>
      <rect x={60} y={122} width={172} height={108} rx="10" className="m-body" /><rect x={60} y={122} width={172} height={108} rx="10" className="m-edge" />
      <rect x={70} y={134} width={152} height={84} rx="6" style={{ fill: heat(1950), opacity: 0.9 }} />
      <path d="M232 122 L300 154 L332 154 L332 198 L300 198 L232 230 Z" className="m-body" /><path d="M232 122 L300 154 L332 154 L332 198 L300 198 L232 230 Z" className="m-edge" />
      <path d="M234 136 L298 162 L330 162 L330 190 L298 190 L234 216 Z" style={{ fill: heat(1900), opacity: 0.9 }} />
      <rect x={332} y={146} width={460} height={60} className="m-body" /><rect x={332} y={146} width={460} height={60} className="m-edge" />
      {segs.map((d, i) => { return <rect key={i} x={332 + i * 10} y={154} width={10.4} height={44} style={{ fill: heat(prof(d, rx, qt)), opacity: 0.9 }} />; })}
    </Equip>
    {/* quench lances: Q1 in use, Q2 and Q3 spare ports */}
    {[[562, 'Q1 · in use', true], [642, 'Q2 · spare', false], [722, 'Q3 · spare', false]].map(([x, l, on]) => <g key={x}>
      <line x1={x} y1={108} x2={x} y2={on ? 160 : 146} style={{ stroke: 'var(--m-edge)', strokeWidth: 3 }} />
      {on && [0, 1, 2, 3, 4].map(k => <circle key={k} cx={x - 8 + k * 4} cy={166 + (k % 2) * 6} r={2} style={{ fill: '#4fa3c7' }} />)}
      <text x={x} y={102} textAnchor="middle" style={T(9.5, on ? 650 : 400, on ? 'var(--m-text)' : MUT)}>{l}</text></g>)}
    <text x={146} y={244} textAnchor="middle" style={T(9.5, 400, MUT)}>combustion chamber</text>
    <text x={282} y={244} textAnchor="middle" style={T(9.5, 400, MUT)}>choke · oil in</text>
    <text x={446} y={226} textAnchor="middle" style={T(9.5, 400, MUT)}>reaction zone</text>
    <Pipe pts={[[794, 176], [822, 176]]} kind="flue" arrow />
    <Equip a="APH-03" x={822} y={96} w={88} h={150} label="Air preheater 3" sub="smoke on to MUF-03" noId>
      <rect x={822} y={96} width={88} height={150} rx="6" className="m-body" /><rect x={822} y={96} width={88} height={150} rx="6" className="m-edge" />
      {[0, 1, 2, 3, 4, 5].map(k => <line key={k} x1={834} y1={112 + k * 22} x2={898} y2={112 + k * 22} className="m-glyph" />)}
    </Equip>
    {[['gas', 'Natural gas'], ['air', 'Process air'], ['air_t', 'Air temperature'], ['oil', 'Oil flow'], ['oil_t', 'Oil temperature'], ['rx_t', 'Reaction zone']].map(([t, l], i) => <Val key={t} a="RX-03" t={t} x={22 + i * 122} y={256} w={114} label={l} />)}
    {[['shell', 'Shell hot spot'], ['iodine', 'Iodine (lab)'], ['oan', 'OAN (lab)'], ['yield', 'Yield'], ['quench_flow', 'Quench water Q1'], ['quench_t', 'After first quench']].map(([t, l], i) => <Val key={t} a="RX-03" t={t} x={22 + i * 122} y={298} w={114} label={l} />)}
    <Val a="APH-03" t="smoke_in" x={754} y={298} w={114} label="APH smoke in" />

    <Panel x={12} y={352} w={916} h={208} title="Smoke temperature along the reactor" sub="°C · now against the normal profile at 7.2 m³/h quench" />
    {[800, 1200, 1600, 2000].map(v => <g key={v}><line x1={60} x2={900} y1={PY(v)} y2={PY(v)} style={{ stroke: 'var(--m-eq-2)' }} /><text x={54} y={PY(v) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(v, 0)}</text></g>)}
    <line x1={60} x2={900} y1={PY(1040)} y2={PY(1040)} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={PX(3.6)} y={PY(1040) - 5} style={T(9, 600, BAD)}>1,040 °C · above this the surface etches and iodine rises</text>
    <line x1={PX(8)} x2={PX(8)} y1={388} y2={540} style={{ stroke: 'var(--m-muted)', strokeDasharray: '3 3' }} /><text x={PX(8) + 4} y={396} style={T(9, 400, MUT)}>Q1</text>
    <polyline points={dd.map(d => `${PX(d)},${PY(prof(d, 1795, 1010))}`).join(' ')} style={{ fill: 'none', stroke: 'var(--m-muted)', strokeDasharray: '4 3', strokeWidth: 1.4 }} />
    <polyline points={dd.map(d => `${PX(d)},${PY(prof(d, rx, qt))}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2.2 }} />
    {[0, 2, 4, 6, 8, 10, 12, 14].map(d => <text key={d} x={PX(d)} y={554} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{d} m</text>)}
    <text x={PX(9.2)} y={PY(qt) - 24} style={T(9.5, 650, qt > 1040 ? BAD : 'var(--m-text)')}>now {nf(qt, 0)} °C</text>
    <text x={PX(9.2)} y={PY(1010) + 16} style={T(9.5, 400, MUT)}>normal 1,010 °C</text>

    {cards.map(([a, l], i) => { const x = 12 + i * 231; const st = m.assetState(a);
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={572} width={223} height={176} rx="7" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 1.6 }} />
        <text x={x + 12} y={592} style={T(11.5, 700)}>{l}</text>
        {[['Iodine', 'iodine', 0, ' g/kg'], ['OAN', 'oan', 0, ''], ['Yield', 'yield', 3, ' kg/kg'], ['After quench', 'quench_t', 0, ' °C'], ['Quench water', 'quench_flow', 1, ' m³/h'], ['Shell hot spot', 'shell', 0, ' °C'], ['Make', 'make', 2, ' t/h']].map(([lb, t, d, u], k) => { const rr = r(a, t);
          return <g key={t}><text x={x + 12} y={612 + k * 19} style={T(10, 400, MUT)}>{lb}</text>
            <text x={x + 211} y={612 + k * 19} textAnchor="end" style={{ ...T(10.5, 700, stc(rr.st)), ...NUM }}>{nf(rr.v, d)}{u}</text></g>; })}
      </g>; })}

    <Panel x={942} y={40} w={326} h={300} title="Reactor 3 · grade now" sub="N330 band 77–87" />
    <LiveTile a="RX-03" t="iodine" x={952} y={66} w={150} h={60} label="Iodine number" sub="band 77–87 g/kg" />
    <LiveTile a="RX-03" t="oan" x={1108} y={66} w={150} h={60} label="OAN" sub="band 97–107" />
    <LiveTile a="RX-03" t="quench_flow" x={952} y={134} w={150} h={60} label="Quench water Q1" sub="normal 7.2 m³/h" />
    <LiveTile a="RX-03" t="quench_t" x={1108} y={134} w={150} h={60} label="After first quench" sub="band 980–1,040 °C" />
    <text x={954} y={216} style={T(10, 700, MUT)}>IODINE NUMBER · 48 H</text>
    <MiniTrend a="RX-03" t="iodine" x={952} y={222} w={306} h={50} />
    <text x={954} y={296} style={T(10.5, 650, BAD)}>Off-grade since 10 h: 42 t of N330</text>
    <text x={954} y={314} style={T(10.5, 400)}>₹7.6 lakh at ₹18,000 a tonne discount</text>
    <text x={954} y={330} style={T(9.5, 400, MUT)}>same recipe on reactor 1: 81–83 g/kg</text>
    <EventCard c={c} a="RX-03" x={942} y={352} w={326} h={396} n={46} />
  </g>;
}
function ReactorLine({ c }) { return <Mimic c={c} w={1280} h={760} note="reactor values from the DCS every second; iodine and OAN from the 2-hourly line sample in the LIMS"><ReactorBody c={c} /></Mimic>; }

/* ---------------- bag filters: 4 filters × 8 compartments × 132 bags ---------------- */
const FILTERS = ['MUF-01', 'MUF-02', 'MUF-03', 'MUF-04'];
const TORN = [3, 9, 14, 22, 27, 35, 41, 58, 66, 71, 89, 97, 104, 118];
/** Compartment pressure drop (mmWC): normal 158–178; MUF-02 compartment 5 follows the live lowest compartment value. */
const compDp = (f, k, live) => (f === 'MUF-02' && k === 4 ? live : 158 + 20 * R(`cdp${f}${k}`));

function FilterBody({ c }) {
  const m = useMimic(); const live = m.read('MUF-02', 'comp_dp').v ?? 96; const clean = m.tick % 8;
  const X0 = 100, CW = 103, Y0 = 70, RH = 112;
  const bbdSeq = Array.from({ length: 24 }, (_, i) => { const k = i % 8; return { k, v: k === 4 ? 26 + 10 * R(`bb${i}`) : 3 + 2.4 * R(`bb${i}`) }; });
  return <g>
    <Title x={16} y={28}>Main unit filters · compartment pressure drop and torn bags in all 4 filters</Title>
    <text x={X0} y={60} style={T(10, 700, MUT, { letterSpacing: '.06em' })}>COMPARTMENT 1 → 8 · PRESSURE DROP mmWC · ONE DOT = ONE BAG (12 × 11)</text>
    {FILTERS.map((f, r) => { const y = Y0 + r * RH; const st = m.assetState(f);
      return <g key={f}>
        <g onClick={() => m.select(f)} style={{ cursor: 'pointer' }}>
          <text x={16} y={y + 30} style={T(13, 700, st === 'bad' ? BAD : 'var(--m-text)')}>{f}</text>
          <text x={16} y={y + 48} style={{ ...T(9.5, 400, MUT), ...NUM }}>DP {nf(m.read(f, 'dp').v, 0)}</text>
          <text x={16} y={y + 63} style={{ ...T(9.5, 400, MUT), ...NUM }}>BBD {nf(m.read(f, 'bbd').v, 1)}</text>
        </g>
        {Array.from({ length: 8 }, (_, k) => { const x = X0 + k * CW; const dp = compDp(f, k, live); const bad = dp < 125; const cl = k === (clean + r * 3) % 8 && !(f === 'MUF-02' && k === 4);
          return <g key={k} onClick={() => m.select(f)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width={CW - 6} height={RH - 10} rx="5" style={{ fill: bad ? 'var(--bad-soft)' : 'var(--bg)', stroke: bad ? BAD : 'var(--m-eq-3)', strokeWidth: bad ? 1.6 : 1 }} />
            <text x={x + 8} y={y + 15} style={T(9.5, 650, MUT)}>C{k + 1}</text>
            <text x={x + CW - 14} y={y + 15} textAnchor="end" style={{ ...T(11, 700, bad ? BAD : cl ? MUT : 'var(--m-text)'), ...NUM }}>{cl ? 'clean' : nf(dp, 0)}</text>
            {Array.from({ length: 132 }, (_, b) => { const torn = f === 'MUF-02' && k === 4 && TORN.includes(b);
              return <circle key={b} cx={x + 10 + (b % 12) * 6.9} cy={y + 26 + Math.floor(b / 12) * 6.6} r={torn ? 2.6 : 1.7} style={{ fill: torn ? BAD : cl ? 'var(--m-eq-2)' : 'var(--m-eq-3)' }} />; })}
          </g>; })}
        {m.sel === f && <rect x={X0 - 4} y={y - 4} width={8 * CW + 2} height={RH - 2} rx="6" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />}
      </g>; })}
    <circle cx={X0 + 6} cy={528} r={2.6} style={{ fill: BAD }} /><text x={X0 + 14} y={532} style={T(9.5)}>torn bag (dye test position estimate)</text>
    <rect x={X0 + 230} y={522} width={14} height={11} rx="2" style={{ fill: 'var(--bad-soft)', stroke: BAD }} /><text x={X0 + 250} y={532} style={T(9.5)}>compartment DP 30 % below the others</text>
    <text x={928} y={532} textAnchor="end" style={T(9.5, 400, MUT)}>reverse-air clean moves through the compartments · click a filter for its values</text>

    <Panel x={12} y={546} w={452} h={202} title="Dust after each clean · MUF-02" sub="mg/Nm³ · last 24 cleans" />
    {bbdSeq.map((b, i) => { const x = 30 + i * 17.6; const h = b.v * 3.6; return <g key={i}><rect x={x} y={724 - h} width={12} height={h} rx="2" style={{ fill: b.k === 4 ? BAD : 'var(--m-eq-3)' }} />
      {i % 8 === 4 && <text x={x + 6} y={724 - h - 4} textAnchor="middle" style={T(8.5, 650, BAD)}>C5</text>}</g>; })}
    <line x1={24} x2={452} y1={724 - 15 * 3.6} y2={724 - 15 * 3.6} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={452} y={724 - 15 * 3.6 - 4} textAnchor="end" style={T(9, 600, BAD)}>alarm 15</text>
    <text x={30} y={740} style={T(9, 400, MUT)}>a spike after compartment 5 is cleaned: the torn bags are in C5</text>

    <Panel x={476} y={546} w={452} h={202} title="Stack against the consent" sub="limit 50 mg/Nm³" />
    <LiveTile a="STK-01" t="pm" x={488} y={572} w={210} h={62} label="Stack particulate" sub="consent 50 mg/Nm³" />
    <LiveTile a="STK-01" t="opacity" x={706} y={572} w={210} h={62} label="Opacity" sub="normal 6 %" />
    <text x={490} y={660} style={T(10, 700, MUT)}>IF C5 IS ISOLATED</text>
    {[['Filter DP on 7 compartments', '186 mmWC', 'limit 220'], ['Stack particulate', 'about 19 mg/Nm³', 'within 2 h'], ['Bags to change', '14', 'about ₹0.9 lakh']].map(([k, v, s], i) =>
      <g key={k}><text x={490} y={682 + i * 20} style={T(10.5)}>{k}</text><text x={800} y={682 + i * 20} textAnchor="end" style={{ ...T(10.5, 700), ...NUM }}>{v}</text><text x={812} y={682 + i * 20} style={T(9.5, 400, MUT)}>{s}</text></g>)}

    <Panel x={942} y={40} w={326} h={226} title="MUF-02 · compartment 5" />
    <LiveTile a="MUF-02" t="comp_dp" x={952} y={66} w={150} h={60} label="Compartment 5 DP" sub="others 158–178" />
    <LiveTile a="MUF-02" t="bbd" x={1108} y={66} w={150} h={60} label="Broken bag detector" sub="alarm 15 mg/Nm³" />
    {[['Bags in C5', '132 · 26 months old'], ['Torn, estimated', '14 at the cuff'], ['Other compartments', 'changed 11 months ago'], ['Inlet temperature', `${nf(m.read('MUF-02', 'inlet_t').v, 0)} °C · limit 275`]].map(([k, v], i) =>
      <g key={k}><text x={954} y={152 + i * 28} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={954} y={166 + i * 28} style={T(11)}>{v}</text></g>)}
    <EventCard c={c} a="MUF-02" x={942} y={278} w={326} h={470} n={46} />
  </g>;
}
function BagFilters({ c }) { return <Mimic c={c} w={1280} h={760} note="compartment pressure drops from the DCS; triboelectric broken bag detector at each filter outlet; stack CEMS online to the CPCB portal"><FilterBody c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const PlantFlow = makeFlow({ title: 'Carbon black works · oil to reactors, filters, pellets and tail gas power', note: 'DCS and PLC values over OPC UA; grade values from the LIMS',
  zones: [
    { label: 'FEEDSTOCK OIL AND THE FOUR REACTORS', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'TK-01', kind: 'tank', label: 'Tank 1 · lines 3, 4', vals: [['bmci', 'BMCI'], ['level', 'Level']] }, { a: 'TK-02', kind: 'tank', label: 'Tank 2 · lines 1, 2', vals: [['bmci', 'BMCI'], ['share', 'Share of feed']] },
      { a: 'RX-01', kind: 'furnace', label: 'Reactor 1 · N330', vals: [['yield', 'Yield'], ['iodine', 'Iodine'], ['make', 'Make']] }, { a: 'RX-02', kind: 'furnace', label: 'Reactor 2 · N550', vals: [['shell', 'Shell hot spot'], ['yield', 'Yield'], ['iodine', 'Iodine']] },
      { a: 'RX-03', kind: 'furnace', label: 'Reactor 3 · N330', vals: [['iodine', 'Iodine'], ['quench_t', 'After quench'], ['quench_flow', 'Quench water']] }, { a: 'RX-04', kind: 'furnace', label: 'Reactor 4 · N220', vals: [['iodine', 'Iodine'], ['oan', 'OAN'], ['yield', 'Yield']] }] },
    { label: 'FILTERS AND FINISHING', x: 12, y: 356, w: 450, h: 300, link: false, units: [{ a: 'MUF-02', kind: 'vessel', label: 'Bag filter 2', vals: [['bbd', 'Outlet dust'], ['comp_dp', 'Lowest comp. DP']] }, { a: 'PEL-04', kind: 'mill', label: 'Pelletiser 4', vals: [['fines', 'Fines'], ['hardness', 'Hardness']] }, { a: 'SIL-OG', kind: 'silo', label: 'Off-grade silo', vals: [['level', 'Level']] }] },
    { label: 'TAIL GAS POWER', x: 474, y: 356, w: 454, h: 300, link: 'steam', units: [{ a: 'TGB-01', kind: 'boiler', label: 'Tail gas boiler 1', vals: [['eff', 'Efficiency'], ['flue_t', 'Flue gas exit'], ['steam', 'Steam']] }, { a: 'STG-01', kind: 'compressor', label: 'Turbine 21 MW', vals: [['mw', 'Output'], ['export', 'Export']] }, { a: 'STK-01', kind: 'fan', label: 'Stack', vals: [['pm', 'Particulate'], ['opacity', 'Opacity']] }] }],
  side: { title: 'Plant today', tiles: [['RX-03', 'iodine', 'Iodine, reactor 3', 'band 77–87'], ['MUF-02', 'bbd', 'Outlet dust, MUF-02', 'alarm 15'], ['TK-02', 'bmci', 'BMCI, tank 2', 'min 126'], ['STG-01', 'export', 'Power export', 'normal 8.9 MW']], event: 'RX-03', eventH: 250,
    notes: ['Oil is 85 % of the cash cost: one point of yield is worth about ₹2 crore a month.'] } });

const ReactorsFlow = makeFlow({ title: 'Reactor lines · four reactors with their air preheaters', note: 'reactor and preheater values from the DCS; shell temperatures from the shell scanners',
  zones: [
    { label: 'LINE 1 · N330 AND LINE 2 · N550', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'RX-01', kind: 'furnace', label: 'Reactor 1', vals: [['rx_t', 'Reaction zone'], ['quench_t', 'After quench'], ['yield', 'Yield']] }, { a: 'APH-01', kind: 'hx', label: 'Air preheater 1', vals: [['air_out', 'Air out'], ['smoke_in', 'Smoke in'], ['dp', 'Smoke DP']] },
      { a: 'RX-02', kind: 'furnace', label: 'Reactor 2', vals: [['shell', 'Shell hot spot'], ['air_t', 'Air temperature'], ['yield', 'Yield']] }, { a: 'APH-02', kind: 'hx', label: 'Air preheater 2', vals: [['air_out', 'Air out'], ['smoke_in', 'Smoke in'], ['dp', 'Smoke DP']] }] },
    { label: 'LINE 3 · N330 AND LINE 4 · N220', x: 12, y: 356, w: 916, h: 300, link: false, units: [{ a: 'RX-03', kind: 'furnace', label: 'Reactor 3', vals: [['quench_flow', 'Quench water'], ['quench_t', 'After quench'], ['iodine', 'Iodine']] }, { a: 'APH-03', kind: 'hx', label: 'Air preheater 3', vals: [['air_out', 'Air out'], ['smoke_in', 'Smoke in'], ['dp', 'Smoke DP']] },
      { a: 'RX-04', kind: 'furnace', label: 'Reactor 4', vals: [['rx_t', 'Reaction zone'], ['iodine', 'Iodine'], ['oan', 'OAN']] }, { a: 'APH-04', kind: 'hx', label: 'Air preheater 4', vals: [['air_out', 'Air out'], ['smoke_in', 'Smoke in'], ['dp', 'Smoke DP']] }] }],
  links: [['RX-01', 'APH-01', 'flue'], ['RX-02', 'APH-02', 'flue'], ['RX-03', 'APH-03', 'flue'], ['RX-04', 'APH-04', 'flue']],
  side: { title: 'Reactors now', tiles: [['RX-02', 'shell', 'Shell, reactor 2', 'alarm 340 °C'], ['RX-03', 'quench_t', 'After quench, R3', 'band 980–1,040'], ['RX-01', 'yield', 'Yield, reactor 1', 'normal 0.585'], ['RX-04', 'iodine', 'Iodine, reactor 4', 'band 116–126']], event: 'RX-02', eventH: 250,
    notes: ['The shell scan after each pass shows where the lining is thinnest; 400 °C stops the reactor.'] } });

const FeedstockFlow = makeFlow({ title: 'Feedstock oil and yield · tank farm, cargo quality and yield of each reactor', note: 'tank values from the DCS; cargo assays (BMCI, sulphur, asphaltenes) from the LIMS',
  zones: [
    { label: 'CBFS TANK FARM', x: 12, y: 44, w: 916, h: 300, link: false, units: [{ a: 'TK-03', kind: 'tank', label: 'Tank 3 · receiving', vals: [['level', 'Level'], ['bmci', 'BMCI'], ['temp', 'Temperature']] }, { a: 'TK-01', kind: 'tank', label: 'Tank 1 · lines 3, 4', vals: [['level', 'Level'], ['bmci', 'BMCI'], ['share', 'Share of feed']] }, { a: 'TK-02', kind: 'tank', label: 'Tank 2 · lines 1, 2', vals: [['level', 'Level'], ['bmci', 'BMCI'], ['share', 'Share of feed']] }] },
    { label: 'OIL TO THE REACTORS AND YIELD', x: 12, y: 356, w: 916, h: 300, link: false, units: ['RX-01', 'RX-02', 'RX-03', 'RX-04'].map((a, i) => ({ a, kind: 'furnace', label: `Reactor ${i + 1} · ${['N330', 'N550', 'N330', 'N220'][i]}`, vals: [['oil', 'Oil flow'], ['yield', 'Yield'], ['make', 'Make']] })) }],
  links: [['TK-03', 'TK-01', 'oil']],
  side: { title: 'Cargo MV Coral Dawn in tank 2', tiles: [['TK-02', 'bmci', 'BMCI, tank 2', 'last six cargoes 132'], ['TK-02', 'share', 'Tank 2 share, lines 1–2', 'proposed 45 %'], ['RX-01', 'yield', 'Yield, reactor 1', 'was 0.585'], ['RX-02', 'yield', 'Yield, reactor 2', 'was 0.640']], event: 'TK-02', eventH: 250,
    notes: ['A cheaper cargo is not cheaper if the yield falls: the agent prices both.'] } });

const FinishingFlow = makeFlow({ title: 'Pelletising, drying, silos and packing', note: 'pelletiser and dryer values from the PLCs; hardness, fines and moisture from the LIMS',
  zones: [
    { label: 'PIN PELLETISERS', x: 12, y: 44, w: 916, h: 300, link: false, units: ['PEL-01', 'PEL-02', 'PEL-03', 'PEL-04'].map((a, i) => ({ a, kind: 'mill', label: `Pelletiser ${i + 1} · ${['N330', 'N550', 'N330', 'N220'][i]}`, vals: [['binder', 'Binder'], ['hardness', 'Hardness'], ['fines', 'Fines']] })) },
    { label: 'DRYING, SILOS AND PACKING · LINE 4 SHOWN', x: 12, y: 356, w: 916, h: 300, link: 'material', units: [{ a: 'DRY-04', kind: 'drum', label: 'Dryer 4', vals: [['moist', 'Moisture'], ['shell_t', 'Shell'], ['sieve', 'Sieve residue']] }, { a: 'SIL-220', kind: 'silo', label: 'Silo N220', vals: [['level', 'Level'], ['out', 'Discharge']] },
      { a: 'PKR-01', kind: 'packer', label: 'Bag packer and FIBC', vals: [['bags', 'Bags / h'], ['wt_dev', 'Weight σ'], ['rejects', 'Rejects']] }] }],
  side: { title: 'Pelletiser 4 · N220', tiles: [['PEL-04', 'fines', 'Fines', 'limit 7 %'], ['PEL-04', 'hardness', 'Hardness', 'min 28 gf'], ['PEL-04', 'binder', 'Binder', 'set 1.2 %'], ['DRY-04', 'moist', 'Moisture', 'limit 0.8 %']], event: 'PEL-04', eventH: 250,
    notes: ['Soft pellets break in the customer’s bulk conveying and come back as dust complaints.'] } });

const TailgasFlow = makeFlow({ title: 'Tail gas power · filters to boilers, 21 MW turbine, stack and the 66 kV export', note: 'boiler and turbine values from the DCS; export at the ABT meter',
  zones: [
    { label: 'TAIL GAS FROM THE FOUR BAG FILTERS', x: 12, y: 44, w: 916, h: 300, link: false, units: ['MUF-01', 'MUF-02', 'MUF-03', 'MUF-04'].map((a, i) => ({ a, kind: 'vessel', label: `Bag filter ${i + 1}`, vals: [['tg', 'Tail gas'], ['dp', 'Filter DP'], ['bbd', 'Outlet dust']] })) },
    { label: 'BOILER 1 → TURBINE', x: 12, y: 356, w: 450, h: 300, link: 'steam', units: [{ a: 'TGB-01', kind: 'boiler', label: 'Tail gas boiler 1', vals: [['eff', 'Efficiency'], ['flue_t', 'Flue gas exit'], ['steam', 'Steam']] }, { a: 'STG-01', kind: 'compressor', label: 'Turbine generator', vals: [['mw', 'Output'], ['export', 'Export'], ['vib', 'Vibration']] }] },
    { label: 'BOILER 2 · STACK · GRID', x: 474, y: 356, w: 454, h: 300, link: false, units: [{ a: 'TGB-02', kind: 'boiler', label: 'Tail gas boiler 2', vals: [['eff', 'Efficiency'], ['flue_t', 'Flue gas exit'], ['steam', 'Steam']] }, { a: 'STK-01', kind: 'fan', label: 'Stack', vals: [['pm', 'Particulate'], ['so2', 'SO₂'], ['nox', 'NOx']] }, { a: 'GRID-01', kind: 'transformer', label: '66 kV supply', vals: [['load', 'Plant load'], ['pf', 'Power factor']] }] }],
  side: { title: 'Power today', tiles: [['TGB-01', 'eff', 'Boiler 1 efficiency', 'normal 82 %'], ['TGB-01', 'flue_t', 'Boiler 1 flue gas exit', 'limit 220 °C'], ['STG-01', 'export', 'Power export', 'normal 8.9 MW'], ['TGB-02', 'eff', 'Boiler 2 efficiency', 'normal 82 %']], event: 'TGB-01', eventH: 250,
    notes: ['Each MW of export is worth about ₹1.1 lakh a day at the ₹4.5 per kWh tariff.'] } });

/* ---------------- cameras ---------------- */
const ReactorCams = makeWall({ title: 'Reactor and plant cameras · shell scans, quench sight glass, pellets, stack and bulk loading',
  cams: [
    { id: 'TS-RX-02', a: 'RX-02', t: 'shell', scene: 'thermalShell', o: { at: 0.32 }, title: 'Reactor 2 shell scan', loc: 'Scanner on the reactor 2 platform', good: 'Shell OK', bad: 'Hot band', det: ['Hot band at the choke', 'Shell in band'], status: r => `Hottest shell ${nf(r.v, 0)} °C (alarm 340, stop 400) · lining 11 months old` },
    { id: 'TS-RX-03', a: 'RX-03', t: 'shell', scene: 'thermalShell', o: { at: 0.55 }, title: 'Reactor 3 shell scan', loc: 'Scanner on the reactor 3 platform', good: 'Shell OK', bad: 'Hot band', det: ['Hot band', 'Shell in band'], status: r => `Hottest shell ${nf(r.v, 0)} °C · no hot band` },
    { id: 'CAM-QS-03', a: 'RX-03', t: 'quench_t', scene: 'flame', title: 'Reactor 3 sight glass · quench zone', loc: 'Port at quench Q1', good: 'Spray full', bad: 'Weak spray', det: ['Short spray at Q1 0.81', 'Spray full'], status: r => `After quench ${nf(r.v, 0)} °C (band 980–1,040) · spray cone short on one side` },
    { id: 'CAM-PL-04', a: 'PEL-04', t: 'fines', scene: 'belt', o: { colour: '#26282b' }, title: 'Pellets after dryer 4', loc: 'Dryer 4 discharge belt', good: 'Pellets whole', bad: 'Broken pellets', det: ['Broken pellets 3× normal', 'Pellets whole'], status: r => `Fines ${nf(r.v, 1)} % (limit 7) · N220 bulk on hold` },
    { id: 'CAM-ST-01', a: 'STK-01', t: 'opacity', scene: 'smoke', o: { kind: 'stack' }, title: 'Boiler stack plume', loc: 'Stack camera', good: 'No plume', bad: 'Visible plume', det: ['Plume visible 0.74', 'No plume'], status: r => `Opacity ${nf(r.v, 0)} % · stack particulate ${nf(41, 0)} mg/Nm³ near the 50 limit` },
    { id: 'CAM-BL-01', scene: 'vehicle', title: 'Bulk loading · tarpaulin and seal', loc: 'Bulk loading bay 2', good: 'Covered and sealed', bad: 'Not covered', det: ['Tarpaulin missing', 'Sealed GJ16 · ok'], status: () => 'Truck for N330 bulk · covered, seal number read' },
  ] });
const PelletInspection = makeInspect({ title: 'Pellet inspection · every minute of dryer 4 output checked for broken pellets and dust',
  cam: { id: 'CAM-PL-04', a: 'PEL-04', t: 'fines', scene: 'belt', o: { colour: '#26282b' }, title: 'Pellet camera after dryer 4', loc: 'Dryer 4 discharge belt · N220', good: 'Pellets whole', bad: 'Broken pellets', det: ['Broken pellets 3× normal', 'Pellets whole'] },
  tiles: [['PEL-04', 'fines', 'Fines', 'limit 7 %'], ['PEL-04', 'hardness', 'Pellet hardness', 'min 28 gf'], ['PEL-04', 'binder', 'Binder dosing', 'set 1.2 %'], ['DRY-04', 'moist', 'Moisture', 'limit 0.8 %']],
  defects: [['Broken pellets', 412, 150], ['Dust (fines)', 286, 120], ['Oversize lumps', 38], ['Wet pellets', 21], ['Grit', 6]],
  decision: ['Release · N220 bulk', 'Hold · soft pellets on N220'],
  stats: [['Pellets imaged today', ['1.9', 'M', 'every 2 s']], ['Broken, line 4', ['3.1', '×', 'against lines 1–3', 'bad']], ['N220 bulk on hold', ['84', 't', 'silo N220', 'warn']], ['Model', ['97.6', '%', 'agreement with lab fines']], ['Image to decision', ['80', 'ms', 'per frame']]],
  how: ['A camera above the dryer discharge belt images the pellet bed every 2 seconds.', 'The model counts whole pellets, broken pellets and dust patches.', 'Counts are joined with the lab hardness and fines of the same hour.', 'A rise on one line points the agent to its binder, water ratio and pins.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'grade-quality': now => ({
    tiles: [{ label: 'Iodine in spec', value: '95.2', unit: '%', sub: 'target 98.5 % · was 92.5' }, { label: 'Reactor 3 iodine', value: '89', unit: 'g/kg', sub: 'band 77–87', st: 'bad' }, { label: 'Off-grade', value: '2.7', unit: '%', sub: 'target 1.5 %' }, { label: 'N330 to off-grade', value: '42', unit: 't', sub: 'last 10 h', st: 'warn' }, { label: 'Discount lost', value: '₹7.6', unit: 'lakh', sub: '₹18,000 a tonne' }],
    main: { title: 'Iodine number by sample · reactors 1 and 3 (both N330)', sub: 'g/kg · 2-hourly · 48 h', legend: [['Reactor 3', 'bad', 1], ['Reactor 1', 'base', 1]], kind: 'trend', data: hours(now, 24, { r3: { base: 82, ramp: [0.67, 7], noise: 0.6, dec: 1 }, r1: { base: 82, noise: 0.6, dec: 1 } }, 'iod').map((d, i) => ({ ...d, t: now - (23 - i) * 2 * HOUR })), unit: 'g/kg', dec: 1, yDomain: [72, 92], refs: [{ y: 87, label: 'Upper 87', color: 'bad' }, { y: 77, label: 'Lower 77', color: 'bad' }], series: [{ key: 'r3', name: 'Reactor 3', color: 'bad' }, { key: 'r1', name: 'Reactor 1', color: 'base' }] },
    finding: { agent: 'Reactor & Grade Agent', lines: ['Iodine on reactor 3 left the band 10 hours ago. Quench water fell to 6.1 m³/h with the valve 96 % open, and the smoke after the quench is 48 °C hotter.', 'Change the Q1 lance at the next short oil-off and divert to off-grade until the sample is back below 87.'], facts: [['Quench water', '6.1 m³/h · normal 7.2', 'bad'], ['After quench', '1,058 °C · band to 1,040', 'bad'], ['OAN and tint', 'in band']], actions: ['Change the Q1 lance', 'Divert to off-grade', 'Sample every hour'] },
    rows: [[
      { title: 'Iodine in spec by reactor', sub: '% of samples · 7 days', kind: 'chart', data: cats(['R1 · N330', 'R2 · N550', 'R3 · N330', 'R4 · N220'], [98.2, 97.4, 81.0, 96.8]).map(d => ({ ...d, st: d.v < 90 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [70, 100], refs: [{ y: 98.5, label: 'Target 98.5', color: 'bad' }] },
      { title: 'Off-grade by cause', sub: 't · 30 days', kind: 'rows', data: cats(['Iodine out of band', 'Soft pellets and fines', 'OAN out of band', 'Start-ups and grade changes', 'Sieve residue'], [182, 96, 64, 58, 21]), unit: 't' },
      { title: 'Off-grade by month', sub: '% of make', kind: 'chart', data: months(now, { v: { base: 3.5, drift: -0.9, noise: 0.15, dec: 1 } }, 'og'), unit: '%', yDomain: [0, 5] }],
      [{ title: 'Smoke after quench and iodine · reactor 3', sub: '°C and g/kg × 10 · 48 h', legend: [['After quench', 'main', 1], ['Iodine × 12', 'soft', 1]], kind: 'trend', data: hours(now, 48, { q: { base: 1010, ramp: [0.66, 48], noise: 4, dec: 0 }, i: { base: 984, ramp: [0.66, 84], noise: 7, dec: 0 } }, 'qi'), unit: '°C', dec: 0, yDomain: [960, 1100], refs: [{ y: 1040, label: '1,040 °C', color: 'bad' }], series: [{ key: 'q', name: 'After quench' }, { key: 'i', name: 'Iodine × 12', color: 'soft' }] }]],
  }),
  'yield-feedstock': now => ({
    tiles: [{ label: 'Yield, plant', value: '0.568', unit: 'kg/kg', sub: 'today · month 0.574' }, { label: 'Yield, reactor 1', value: '0.552', unit: 'kg/kg', sub: 'was 0.585', st: 'bad' }, { label: 'BMCI, tank 2', value: '118', unit: '', sub: 'min 126 · last six 132', st: 'warn' }, { label: 'Extra oil', value: '24.5', unit: 't / day', sub: 'lines 1 and 2' }, { label: 'Net loss', value: '₹3.2', unit: 'lakh / day', sub: '₹11 lakh oil − ₹7.8 lakh cheaper cargo' }],
    main: { title: 'Yield by reactor', sub: 'kg carbon black per kg oil · 14 days', legend: [['Reactor 1 · N330', 'bad', 1], ['Reactor 3 · N330', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 0.585, step: [0.88, -0.033], noise: 0.002, dec: 3 }, b: { base: 0.585, noise: 0.002, dec: 3 } }, 'yd'), unit: 'kg/kg', dec: 3, yDomain: [0.53, 0.6], series: [{ key: 'a', name: 'Reactor 1', color: 'bad' }, { key: 'b', name: 'Reactor 3', color: 'base' }] },
    finding: { agent: 'Feedstock & Yield Agent', lines: ['Yield on lines 1 and 2 fell by 0.033 kg/kg the hour tank 2 took the MV Coral Dawn cargo (BMCI 118). Lines 3 and 4 on tank 1 did not move.', 'Blend tank 2 with tank 1 at 45 : 55 for BMCI about 126. Set BMCI 128 minimum in the next contract.'], facts: [['BMCI, tank 2', '118 · tank 1 133', 'warn'], ['Cargo discount', '₹1,800 a tonne'], ['Extra oil cost', '₹11 lakh a day', 'bad']], actions: ['Blend tanks 45 : 55', 'Reactor 2 oil +3 %', 'BMCI 128 in contract'] },
    rows: [[
      { title: 'Yield against BMCI', sub: 'N330 · daily averages, 2 years', kind: 'chart', data: cats(['114–118', '118–122', '122–126', '126–130', '130–134', '134+'], [0.549, 0.559, 0.568, 0.577, 0.584, 0.589]).map(d => ({ ...d, st: d.name === '114–118' ? 'bad' : undefined })), colorBy: true, unit: 'kg/kg', dec: 3, yDomain: [0.53, 0.6] },
      { title: 'CBFS cargoes', sub: 'BMCI · last 8', kind: 'chart', data: cats(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'Coral Dawn'], [131, 133, 132, 134, 131, 132, 133, 118]).map(d => ({ ...d, st: d.v < 126 ? 'bad' : undefined })), colorBy: true, unit: '', dec: 0, yDomain: [100, 140], refs: [{ y: 126, label: 'Min 126', color: 'bad' }] },
      { title: 'Oil per tonne by month', sub: 'kg/t', kind: 'chart', data: months(now, { v: { base: 1765, drift: -28, noise: 6, dec: 0 } }, 'opt'), unit: 'kg/t', dec: 0, yDomain: [1650, 1800], refs: [{ y: 1680, label: 'Target 1,680', color: 'bad' }] }]],
  }),
  'filter-emissions': now => ({
    tiles: [{ label: 'Stack particulate', value: '41', unit: 'mg/Nm³', sub: 'consent 50 · normal 18', st: 'warn' }, { label: 'Outlet dust, MUF-02', value: '34', unit: 'mg/Nm³', sub: 'alarm 15', st: 'bad' }, { label: 'Torn bags, C5', value: '14', unit: 'bags', sub: 'of 132' }, { label: 'Opacity', value: '16', unit: '%', sub: 'normal 6 %' }, { label: 'SO₂', value: '610', unit: 'mg/Nm³', sub: 'consent 1,000' }],
    main: { title: 'Stack particulate and MUF-02 outlet dust', sub: 'mg/Nm³ · 48 h', legend: [['Stack', 'main', 1], ['MUF-02 outlet', 'bad', 1]], kind: 'trend', data: hours(now, 48, { s: { base: 18, ramp: [0.81, 23], noise: 1, dec: 0 }, b: { base: 3.6, ramp: [0.81, 30], noise: 0.4, dec: 1 } }, 'pm'), unit: 'mg/Nm³', dec: 0, refs: [{ y: 50, label: 'Consent 50', color: 'bad' }], series: [{ key: 's', name: 'Stack' }, { key: 'b', name: 'MUF-02 outlet', color: 'bad' }] },
    finding: { agent: 'Bag Filter & Emissions Agent', lines: ['Compartment 5 of MUF-02 has torn bags: its pressure drop is 96 mmWC against 158–178 on the others, and the dust spikes after each clean of C5.', 'Isolate C5 now and change the bags after the dye test. Stack particulate returns to about 19 mg/Nm³.'], facts: [['C5 pressure drop', '96 mmWC', 'bad'], ['Bag age, C5', '26 months'], ['Filter DP with C5 out', '186 mmWC · limit 220']], actions: ['Isolate compartment 5', 'Dye test and bag change', 'Watch stack 2 h'] },
    rows: [[
      { title: 'Compartment pressure drop · MUF-02', sub: 'mmWC · now', kind: 'chart', data: cats(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8'], [171, 165, 176, 168, 96, 172, 162, 169]).map(d => ({ ...d, st: d.v < 125 ? 'bad' : undefined })), colorBy: true, unit: 'mmWC', dec: 0, yDomain: [0, 200] },
      { title: 'Emissions against consent', sub: '% of limit · this month', kind: 'rows', data: cats(['Particulate, boiler stack', 'SO₂, boiler stack', 'NOx, boiler stack', 'Particulate, dryer stacks'], [82, 61, 48, 36]).map(d => ({ ...d, st: d.v > 75 ? 'warn' : undefined })), colorBy: true, unit: '%' },
      { title: 'Bag life by filter', sub: 'months since change · plan 24', kind: 'chart', data: cats(['MUF-01', 'MUF-02 C5', 'MUF-02 others', 'MUF-03', 'MUF-04'], [14, 26, 11, 19, 8]).map(d => ({ ...d, st: d.v > 24 ? 'bad' : undefined })), colorBy: true, unit: 'months', dec: 0, refs: [{ y: 24, label: 'Plan 24', color: 'bad' }] }]],
  }),
  'pellet-quality': now => ({
    tiles: [{ label: 'Fines, pelletiser 4', value: '8.6', unit: '%', sub: 'limit 7 %', st: 'bad' }, { label: 'Hardness, pelletiser 4', value: '23', unit: 'gf', sub: 'min 28 · was 36', st: 'warn' }, { label: 'Binder, pelletiser 4', value: '0.72', unit: '%', sub: 'set 1.2 %', st: 'bad' }, { label: 'N220 bulk on hold', value: '84', unit: 't', sub: 'silo N220' }, { label: 'Dust complaints', value: '2', unit: 'customers', sub: 'this week' }],
    main: { title: 'Pellet hardness and fines · pelletiser 4', sub: '24 h', legend: [['Hardness, gf', 'main', 1], ['Fines × 4, %', 'bad', 1]], kind: 'trend', data: hours(now, 24, { h: { base: 36, ramp: [0.17, -13], noise: 0.7, dec: 0 }, f: { base: 16.8, ramp: [0.17, 17.6], noise: 0.6, dec: 1 } }, 'ph'), unit: '', dec: 0, refs: [{ y: 28, label: 'Hardness min 28', color: 'bad' }], series: [{ key: 'h', name: 'Hardness' }, { key: 'f', name: 'Fines × 4', color: 'bad' }] },
    finding: { agent: 'Pellet Quality Agent', lines: ['The binder pump on pelletiser 4 gives 0.72 % against 1.2 % set with the stroke at 100 %: the diaphragm is worn.', 'Change the diaphragm, hold the N220 silo for re-test and keep 1.25 % binder until hardness is above 30 gf.'], facts: [['Binder flow', '0.72 % · set 1.2', 'bad'], ['Broken pellets, camera', '3.1 × lines 1–3'], ['Diaphragm in store', 'yes']], actions: ['Change binder pump diaphragm', 'Hold N220 bulk', 'Re-test silo'] },
    rows: [[
      { title: 'Fines by pelletiser', sub: '% · today', kind: 'chart', data: cats(['PEL-01', 'PEL-02', 'PEL-03', 'PEL-04'], [4.1, 3.8, 4.4, 8.6]).map(d => ({ ...d, st: d.v > 7 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [0, 10], refs: [{ y: 7, label: 'Limit 7', color: 'bad' }] },
      { title: 'Hardness against binder', sub: 'N220 · 90 days', kind: 'chart', data: cats(['0.6–0.8', '0.8–1.0', '1.0–1.2', '1.2–1.4'], [22, 27, 33, 37]).map(d => ({ ...d, st: d.v < 28 ? 'bad' : undefined })), colorBy: true, unit: 'gf', dec: 0 },
      { title: 'Pellet defects by type', sub: 'camera count · today', kind: 'rows', data: cats(['Broken pellets', 'Dust patches', 'Oversize lumps', 'Wet pellets', 'Grit'], [412, 286, 38, 21, 6]), unit: 'count' }]],
  }),
  'power-export': now => ({
    tiles: [{ label: 'Power export', value: '7.4', unit: 'MW', sub: 'normal 8.9 MW', st: 'warn' }, { label: 'Boiler 1 efficiency', value: '74.5', unit: '%', sub: 'normal 82 %', st: 'warn' }, { label: 'Flue gas exit, boiler 1', value: '244', unit: '°C', sub: 'limit 220', st: 'bad' }, { label: 'Lost export', value: '₹1.6', unit: 'lakh / day', sub: '₹4.5 per kWh' }, { label: 'Export this month', value: '₹2.9', unit: 'crore', sub: 'plan ₹3.2 crore' }],
    main: { title: 'Boiler 1 flue gas exit and power export', sub: '7 days', legend: [['Flue gas exit, °C', 'bad', 1], ['Export × 25, MW', 'main', 1]], kind: 'trend', data: hours(now, 168, { f: { base: 192, ramp: [0.14, 52], noise: 2, dec: 0 }, e: { base: 222, ramp: [0.14, -37], noise: 3, dec: 0 } }, 'tg'), unit: '', dec: 0, refs: [{ y: 220, label: 'Exit limit 220 °C', color: 'bad' }], series: [{ key: 'f', name: 'Flue gas exit', color: 'bad' }, { key: 'e', name: 'Export × 25' }] },
    finding: { agent: 'Tail Gas & Power Agent', lines: ['Boiler 1 lost 7.5 points of efficiency over 6 days. Soot blower SB-3 has shown no steam flow on 18 cycles: its air supply valve is closed.', 'Open the air supply, run three cycles and watch the exit temperature. Plan a water wash if it stays above 215 °C.'], facts: [['Soot blower SB-3', 'no flow · 18 cycles', 'bad'], ['Steam, boiler 1', '37 t/h · was 41'], ['Lost export', '1.5 MW']], actions: ['Open SB-3 air supply', 'Run 3 soot blow cycles', 'Plan water wash'] },
    rows: [[
      { title: 'Boiler efficiency', sub: '% · 30 days', legend: [['Boiler 1', 'bad', 1], ['Boiler 2', 'base', 1]], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 82, ramp: [0.8, -7.5], noise: 0.3, dec: 1 }, b: { base: 82, noise: 0.3, dec: 1 } }, 'be'), unit: '%', yDomain: [70, 86], series: [{ key: 'a', name: 'Boiler 1', color: 'bad' }, { key: 'b', name: 'Boiler 2', color: 'base' }] },
      { title: 'Where the turbine power goes', sub: 'MW · now · 16.3 MW made', kind: 'rows', data: cats(['Plant load', 'Export to grid'], [8.9, 7.4]), unit: 'MW', dec: 1 },
      { title: 'Export by month', sub: 'GWh', kind: 'chart', data: months(now, { v: { base: 5.6, drift: 0.8, noise: 0.15, dec: 1 } }, 'ex'), unit: 'GWh', dec: 1 }]],
  }),
  'reactor-health': now => ({
    tiles: [{ label: 'Reactor 2 shell', value: '352', unit: '°C', sub: 'alarm 340 · stop 400', st: 'bad' }, { label: 'Lining, reactor 2', value: '11', unit: 'months', sub: 'plan 12' }, { label: 'Days to alarm-stop', value: '9', unit: 'days', sub: 'at the present rate', st: 'warn' }, { label: 'Reactor availability', value: '94.6', unit: '%', sub: 'target 96 %' }, { label: 'Planned stop', value: '9', unit: 'days', sub: 'reline window' }],
    main: { title: 'Shell hottest point by reactor', sub: '°C · 14 days', legend: [['Reactor 2', 'bad', 1], ['Other reactors, highest', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 248, ramp: [0.7, 104], noise: 3, dec: 0 }, b: { base: 252, noise: 4, dec: 0 } }, 'sh'), unit: '°C', dec: 0, refs: [{ y: 340, label: 'Alarm 340', color: 'bad' }], series: [{ key: 'a', name: 'Reactor 2', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'Reactor Integrity Agent', lines: ['The choke lining of reactor 2 has worn to about 60 mm on the oil injector side. The hot band grows about 6 °C a day.', 'Take 20 °C off the air preheat and 3 % off the oil rate, start the cooling air ring and reline in the planned stop in 9 days.'], facts: [['Hot band', '0.8 m at the choke', 'bad'], ['Lining left', 'about 60 mm'], ['Stop at', '400 °C']], actions: ['Air preheat −20 °C', 'Start cooling air ring', 'Confirm reline crew'] },
    rows: [[
      { title: 'Lining age by reactor', sub: 'months · plan 12', kind: 'chart', data: cats(['R1', 'R2', 'R3', 'R4'], [7, 11, 4, 9]).map(d => ({ ...d, st: d.v >= 11 ? 'warn' : undefined })), colorBy: true, unit: 'months', dec: 0, refs: [{ y: 12, label: 'Plan 12', color: 'bad' }] },
      { title: 'Reactor stops by cause', sub: 'hours · 90 days', kind: 'rows', data: cats(['Refractory and shell', 'Quench lances', 'Oil injectors', 'Air preheater', 'Burner and gas train'], [38, 22, 19, 14, 9]), unit: 'h' },
      { title: 'Shell temperature along reactor 2', sub: '°C above 200 · last scan · darker is hotter', kind: 'heat', rows: ['Top', 'Side A', 'Bottom', 'Side B'], cols: ['Burner', '1 m', '2 m', 'Choke', '4 m', '6 m', '8 m', '10 m', '12 m'], values: grid(4, 9, { base: 40, noise: 8, hot: [[1, 3, 112], [1, 2, 48], [1, 4, 60], [0, 3, 44], [2, 3, 36]], seed: 'rs' }), max: 152, unit: '°C', label: 60 }]],
  }),
});

export default {
  'reactor-line': ReactorLine, 'bag-filters': BagFilters, 'plant-flow': PlantFlow, reactors: ReactorsFlow, 'feedstock-yield': FeedstockFlow, 'pelletising-drying': FinishingFlow, 'tailgas-power': TailgasFlow,
  'reactor-cameras': ReactorCams, 'pellet-inspection': PelletInspection, ...boards,
};
