/* Smart Aluminium (Vindhya Aluminium, Bargarh): potline anode current map, one pot's 40 anodes, flows, camera wall, anode inspection and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Chip, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats, grid, HOUR } from '../shared/analytics/gen.js';

/* ---------------- anode current model ---------------- */
const LIVE_POTS = ['POT-112', 'POT-127', 'POT-134', 'POT-148', 'POT-263', 'POT-279', 'POT-291', 'POT-305'];
const MEAN = 10; // kA per anode at 400 kA and 40 anodes
/** Imbalance (CV %) of any pot: live for the instrumented pots, a steady value for the rest. */
function potImb(m, n) { const a = `POT-${n}`; if (LIVE_POTS.includes(a)) return m.read(a, 'imb').v ?? 6; const r = R(`imb${n}`); return 4.2 + 4.8 * r + (r > 0.965 ? 5.5 : 0); }
/** The 40 anode currents of a pot (kA). Pot 134: A07 low, neighbours high. Pot 279: A31–A34 dipping (localised anode effect). */
function anodeCurrents(pot, m, phase = 0) {
  const base = Array.from({ length: 40 }, (_, i) => MEAN + 0.55 * (R(`an${pot}${i}`) - 0.5) * 2);
  if (pot === 'POT-134') {
    const imb = m.read(pot, 'imb').v ?? 19; const a7 = Math.max(3.2, MEAN - ((imb - 6.2) / 12.8) * 6.6); const def = MEAN - a7;
    base[6] = a7; [[4, 0.21], [5, 0.24], [7, 0.24], [8, 0.21], [26, 0.05], [27, 0.05]].forEach(([i, f]) => { base[i] += def * f * 2.1; });
  }
  if (pot === 'POT-279' && phase) { [30, 31, 32, 33].forEach((i, k) => { base[i] *= 1 - phase * (0.42 + 0.06 * k); }); const lost = [30, 31, 32, 33].reduce((s, i) => s + (MEAN - base[i]), 0); base.forEach((v, i) => { if (i < 30 || i > 33) base[i] += lost / 36; }); }
  const mean = base.reduce((s, v) => s + v, 0) / 40; return base.map(v => v * MEAN / mean);
}
const devCol = d => (d < -0.5 ? '#2b59c3' : d < -0.3 ? '#6f95e8' : d > 0.3 ? '#e5484d' : d > 0.15 ? '#f0a43a' : d > -0.15 ? '#2f9e5b' : '#9fbff2');
const imbCol = v => (v >= 12 ? '#e5484d' : v >= 9 ? '#f0a43a' : v >= 7 ? '#a7c957' : '#2f9e5b');
const aName = i => `A${String(i + 1).padStart(2, '0')}`;

/* ---------------- potline map: 240 pots ---------------- */
function Potline({ c }) {
  const m = useMimic();
  const rows = [[101, 160, 'POTROOM A · PASS 1 · POTS 101–160'], [161, 220, 'POTROOM A · PASS 2 · POTS 161–220'], [221, 280, 'POTROOM B · PASS 1 · POTS 221–280'], [281, 340, 'POTROOM B · PASS 2 · POTS 281–340']];
  const all = rows.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k));
  const vals = all.map(n => [n, potImb(m, n)]); const over = vals.filter(([, v]) => v >= 12).length;
  const worst = [...vals].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const out = (m.read('ACD-A', 'out').v ?? 0) + (m.read('ACD-B', 'out').v ?? 0); const rep = (m.read('ACD-A', 'anodes').v ?? 0) + (m.read('ACD-B', 'anodes').v ?? 0);
  return <g>
    <Title x={16} y={28}>Potline 1 · anode current imbalance of all 240 pots, from a current sensor on every anode</Title>
    <Tile x={16} y={42} w={196} h={62} label="Anodes reporting" value={nf(rep, 0)} unit="of 9,600" sub="wireless rod sensors, 1 s" />
    <Tile x={220} y={42} w={196} h={62} label="Anodes outside ±30 %" value={nf(out, 0)} unit="anodes" sub="normal 60" st={out > 80 ? 'warn' : 'good'} />
    <Tile x={424} y={42} w={196} h={62} label="Pots above 12 % imbalance" value={over} unit="pots" sub="target 4" st={over > 4 ? 'bad' : 'good'} />
    <LiveTile a="POT-279" t="lae" x={628} y={42} w={196} h={62} label="Localised AEs · pot 279" sub="last 24 h · no full AE" />
    <LiveTile a="RECT-01" t="amps" x={832} y={42} w={196} h={62} label="Line current" sub="400 kA design" />
    <Tile x={1036} y={42} w={232} h={62} label="Current efficiency, potline" value="94.6" unit="%" sub="each 1 % = ₹21 crore a year" />
    {rows.map(([a, b, lab], r) => { const y = 136 + r * 92;
      return <g key={lab}><text x={16} y={y - 8} style={T(10, 700, MUT, { letterSpacing: '.07em' })}>{lab}</text>
        <rect x={12} y={y - 2} width={916} height={58} rx="6" style={{ fill: 'var(--m-zone-bg, rgba(0,0,0,.03))', stroke: 'var(--m-eq-2)' }} />
        {Array.from({ length: b - a + 1 }, (_, k) => { const n = a + k; const v = potImb(m, n); const live = LIVE_POTS.includes(`POT-${n}`); const x = 18 + k * 15;
          return <g key={n} onClick={live ? () => m.select(`POT-${n}`) : undefined} style={{ cursor: live ? 'pointer' : 'default' }}>
            <rect x={x} y={y + 4} width={13} height={34} rx="2" style={{ fill: imbCol(v), opacity: live ? 1 : 0.85 }} />
            {live && <rect x={x - 1.5} y={y + 2.5} width={16} height={37} rx="3" style={{ fill: 'none', stroke: 'var(--m-text)', strokeWidth: 1.4 }} />}
            {(live || (k % 10 === 0 && !LIVE_POTS.some(q => Math.abs(+q.slice(4) - n) <= 2))) && <text x={x + 6.5} y={y + 50} textAnchor="middle" style={{ ...T(8, live ? 700 : 400, live ? 'var(--m-text)' : MUT), ...NUM }}>{n}</text>}
          </g>; })}
      </g>; })}
    {[['< 7 %', '#2f9e5b'], ['7–9 %', '#a7c957'], ['9–12 %', '#f0a43a'], ['≥ 12 %', '#e5484d']].map(([l, col], i) => <g key={l}><rect x={16 + i * 84} y={498} width={12} height={12} rx="2" style={{ fill: col }} /><text x={34 + i * 84} y={508} style={T(10)}>{l}</text></g>)}
    <text x={360} y={508} style={T(10, 400, MUT)}>imbalance = spread (CV) of the 40 anode currents of a pot · framed pots carry full live data in this demo</text>
    <Panel x={940} y={118} w={328} h={392} title="Worst pots now" sub="by anode current imbalance" />
    <text x={952} y={156} style={T(9.5, 700, MUT)}>POT</text><text x={1000} y={156} style={T(9.5, 700, MUT)}>CV</text><text x={1052} y={156} style={T(9.5, 700, MUT)}>FINDING</text>
    {worst.map(([n, v], i) => { const y = 178 + i * 40; const live = LIVE_POTS.includes(`POT-${n}`);
      const f = n === 134 ? ['Low-current anode A07', '3.4 kA · rodding batch R-2611-08'] : n === 279 ? ['Localised AE A31–A34', 'feeder 4 crust hole closed'] : ['High anode after change', 'check at next tending pass'];
      return <g key={n} onClick={live ? () => m.select(`POT-${n}`) : undefined} style={{ cursor: live ? 'pointer' : 'default' }}>
        <text x={952} y={y} style={{ ...T(12, 700, v >= 12 ? BAD : WARN_T), ...NUM }}>{n}</text>
        <text x={1000} y={y} style={{ ...T(11.5, 700), ...NUM }}>{nf(v, 1)} %</text>
        <text x={1052} y={y} style={T(10.8, 600)}>{f[0]}</text><text x={1052} y={y + 14} style={T(9.8, 400, MUT)}>{f[1]}</text></g>; })}
    <EventCard c={c} a="POT-134" x={12} y={524} w={624} h={222} n={78} />
    <EventCard c={c} a="POT-279" x={644} y={524} w={624} h={222} n={78} />
  </g>;
}
function PotlineAcd({ c }) { return <Mimic c={c} w={1280} h={760} note="each anode rod carries a sensor that reads its current from the voltage drop along the rod; 9,600 anodes every second over a wireless mesh"><Potline c={c} /></Mimic>; }

/* ---------------- one pot: 40 anodes ---------------- */
function PotAnodes({ c }) {
  const m = useMimic(); const pot = m.sel === 'POT-279' ? 'POT-279' : 'POT-134';
  const phase = pot === 'POT-279' ? 0.8 : 0; const cur = anodeCurrents(pot, m, phase); const mean = cur.reduce((s, v) => s + v, 0) / 40;
  const X0 = 60, AW = 40, AH = 74;
  const anode = (i, x, y) => { const v = cur[i]; const d = v / mean - 1; const bad = Math.abs(d) > 0.3;
    return <g key={i}><rect x={x} y={y} width={AW - 4} height={AH} rx="3" style={{ fill: devCol(d) }} />
      {bad && <rect x={x - 2} y={y - 2} width={AW} height={AH + 4} rx="4" style={{ fill: 'none', stroke: '#141820', strokeWidth: 2 }} />}
      <rect x={x + (AW - 4) / 2 - 3} y={y - 16} width={6} height={16} style={{ fill: '#8b96a3' }} />
      <text x={x + (AW - 4) / 2} y={y + 22} textAnchor="middle" style={{ ...T(9, 700, '#fff'), ...MONO }}>{aName(i)}</text>
      <text x={x + (AW - 4) / 2} y={y + 44} textAnchor="middle" style={{ ...T(12, 700, '#fff'), ...NUM }}>{nf(v, 1)}</text>
      <text x={x + (AW - 4) / 2} y={y + 60} textAnchor="middle" style={{ ...T(8.5, 400, '#fff'), ...NUM }}>{d >= 0 ? '+' : ''}{nf(d * 100, 0)}%</text></g>; };
  /* history of A07 and two neighbours over 12 h (pot 134) or of A31–A34 over 3 h with three dips (pot 279) */
  const N = 72; const hist = Array.from({ length: N }, (_, k) => { const f = k / (N - 1);
    if (pot === 'POT-134') { const low = Math.max(3.4, 9.8 - 6.4 * Math.max(0, (f - 0.25) / 0.75)); return [low, 10 + (9.8 - low) * 0.5, 10 + (9.8 - low) * 0.45, 10]; }
    const dip = [0.22, 0.55, 0.86].some(p => Math.abs(f - p) < 0.025) ? 0.55 : 0; return [10 * (1 - dip), 10 * (1 - dip * 0.9), 10 * (1 - dip * 0.8), 10 + dip * 0.6]; });
  const sx = k => 76 + k * (792 / (N - 1)); const sy = v => 700 - (v - 2) * 13;
  const labels = pot === 'POT-134' ? ['A07', 'A06', 'A08', 'Pot mean'] : ['A31', 'A32', 'A33', 'Other anodes'];
  const cols = ['#e5484d', '#f0a43a', '#c98a1b', '#8b96a3'];
  return <g>
    <Title x={16} y={28}>Pot {pot.slice(4)} · current of each of the 40 anodes, live from the rod sensors</Title>
    <g onClick={() => m.select('POT-134')} style={{ cursor: 'pointer' }}><Chip x={640} y={14} label="Pot 134 · low-current anode" kind={pot === 'POT-134' ? 'bad' : 'muted'} fill={pot === 'POT-134'} /></g>
    <g onClick={() => m.select('POT-279')} style={{ cursor: 'pointer' }}><Chip x={830} y={14} label="Pot 279 · localised anode effect" kind={pot === 'POT-279' ? 'bad' : 'muted'} fill={pot === 'POT-279'} /></g>
    <rect x={12} y={42} width={916} height={360} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={26} y={64} style={T(10, 700, MUT, { letterSpacing: '.07em' })}>UPSTREAM SIDE · ANODES A01–A20</text>
    <text x={914} y={64} textAnchor="end" style={{ ...T(10, 400, MUT), ...MONO }}>kA · % from pot mean {nf(mean, 2)} kA</text>
    <rect x={X0 - 10} y={70} width={20 * AW + 16} height={8} rx="3" style={{ fill: '#8b96a3' }} />
    <text x={X0 - 14} y={77} textAnchor="end" style={T(8.5, 400, MUT)}>beam</text>
    <rect x={X0 - 12} y={88} width={20 * AW + 20} height={204} rx="8" style={{ fill: '#3a3f47' }} />
    {Array.from({ length: 20 }, (_, i) => anode(i, X0 + i * AW, 100))}
    {Array.from({ length: 20 }, (_, i) => anode(20 + i, X0 + i * AW, 206))}
    {[3, 8, 12, 17].map((p, k) => <g key={p}><circle cx={X0 + p * AW - 2} cy={190} r={7} style={{ fill: pot === 'POT-279' && k === 3 ? '#e5484d' : '#d9dde2', stroke: '#141820' }} /><text x={X0 + p * AW - 2} y={193} textAnchor="middle" style={{ ...T(8, 700, '#141820') }}>F{k + 1}</text></g>)}
    <text x={26} y={312} style={T(10, 700, MUT, { letterSpacing: '.07em' })}>DOWNSTREAM SIDE · ANODES A21–A40 · F1–F4 = alumina feeders</text>
    {[['−50 %', '#2b59c3'], ['−30 %', '#6f95e8'], ['−15 %', '#9fbff2'], ['± 15 %', '#2f9e5b'], ['+15 %', '#f0a43a'], ['+30 %', '#e5484d']].map(([l, col], i) => <g key={l}><rect x={26 + i * 86} y={328} width={14} height={12} rx="2" style={{ fill: col }} /><text x={46 + i * 86} y={338} style={T(10)}>{l}</text></g>)}
    <text x={26} y={364} style={T(10.5, 400)}>{pot === 'POT-134' ? 'A07 carries a third of its share; A05, A06, A08 and A09 next to it and A27, A28 across the pot take the current and burn faster.' : 'A31–A34 by feeder 4 lose 40–60 % of their current for 20–40 s at a time: alumina runs short under them (localised anode effect).'}</text>
    <text x={26} y={382} style={T(10.5, 400, MUT)}>{pot === 'POT-134' ? 'The pot controller sees only the whole pot: +38 mV and more noise. The rod sensors show which anode and when it started.' : 'Pot voltage rises only 70 mV, so the controller calls no anode effect. Left alone it grows into a full anode effect with PFC emission.'}</text>

    <Panel x={12} y={412} w={916} h={334} title={pot === 'POT-134' ? 'Anode currents since the anode change · 12 h' : 'Anode currents by feeder 4 · last 3 h'} sub="kA" />
    {[4, 8, 12].map(v => <g key={v}><line x1={70} x2={872} y1={sy(v)} y2={sy(v)} style={{ stroke: 'var(--m-eq-2)' }} /><text x={64} y={sy(v) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v}</text></g>)}
    <line x1={70} x2={872} y1={sy(5)} y2={sy(5)} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={870} y={sy(5) - 4} textAnchor="end" style={T(9, 600, BAD)}>low-current flag · 50 % of mean</text>
    {[0, 1, 2, 3].map(s => <polyline key={s} points={hist.map((h, k) => `${sx(k)},${sy(h[s])}`).join(' ')} style={{ fill: 'none', stroke: cols[s], strokeWidth: s === 0 ? 2.4 : 1.6, strokeDasharray: s === 3 ? '4 3' : undefined }} />)}
    {labels.map((l, s) => <g key={l}><line x1={90 + s * 130} x2={110 + s * 130} y1={456} y2={456} style={{ stroke: cols[s], strokeWidth: 2.4, strokeDasharray: s === 3 ? '4 3' : undefined }} /><text x={116 + s * 130} y={460} style={T(10.5)}>{l}</text></g>)}
    {pot === 'POT-134' ? <><line x1={sx(18)} x2={sx(18)} y1={470} y2={706} style={{ stroke: MUT, strokeDasharray: '3 3' }} /><text x={sx(18) + 4} y={482} style={T(9.5, 600, MUT)}>anode change 06:10 · batch R-2611-08</text></>
      : [0.22, 0.55, 0.86].map((p, i) => <text key={p} x={sx(Math.round(p * (N - 1)))} y={482} textAnchor="middle" style={T(9.5, 700, BAD)}>LAE {i + 1}</text>)}
    <text x={76} y={724} style={T(9, 400, MUT)}>{pot === 'POT-134' ? '12 h ago' : '3 h ago'}</text><text x={868} y={724} textAnchor="end" style={T(9, 400, MUT)}>now</text>

    <Panel x={940} y={42} w={328} h={236} title={`Pot ${pot.slice(4)} · live`} />
    <LiveTile a={pot} t="imb" x={950} y={68} w={150} h={62} label="Imbalance (CV)" sub="limit 12 %" />
    <LiveTile a={pot} t="maxdev" x={1108} y={68} w={150} h={62} label="Largest deviation" sub="flag at 50 %" />
    <LiveTile a={pot} t={pot === 'POT-134' ? 'volts' : 'lae'} x={950} y={138} w={150} h={62} label={pot === 'POT-134' ? 'Cell voltage' : 'Localised AEs'} sub={pot === 'POT-134' ? '+38 mV' : 'last 24 h'} />
    <LiveTile a={pot} t="noise" x={1108} y={138} w={150} h={62} label="Resistance noise" sub="normal 6 nΩ" />
    <LiveTile a="RSH-01" t="vdrop" x={950} y={208} w={150} h={62} label="Stub drop, rodding" sub="limit 140 mV" />
    <LiveTile a="ACD-A" t="out" x={1108} y={208} w={150} h={62} label="Anodes out, room A" sub="normal 34" />
    <EventCard c={c} a={pot} x={940} y={288} w={328} h={458} n={48} />
  </g>;
}
function PotAnodeCurrent({ c }) { return <Mimic c={c} w={1280} h={760} note="anode currents from the rod sensors every second; click the chips to switch between pot 134 and pot 279"><PotAnodes c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const potVals = [['volts', 'Cell voltage'], ['imb', 'Imbalance'], ['superheat', 'Superheat']];
const PotroomFlow = makeFlow({ title: 'Potline 1 · rectifier, the eight instrumented pots, ACD gateways and fume treatment', note: 'pot values from the PCS; anode currents from the ACD gateways; fume values from the DCS',
  zones: [
    { label: 'POTROOM A', x: 12, y: 44, w: 916, h: 290, link: false, units: ['POT-112', 'POT-127', 'POT-134', 'POT-148'].map(a => ({ a, kind: 'pot', label: 'Pot ' + a.slice(4), vals: potVals })) },
    { label: 'POTROOM B', x: 12, y: 346, w: 916, h: 290, link: false, units: ['POT-263', 'POT-279', 'POT-291', 'POT-305'].map(a => ({ a, kind: 'pot', label: 'Pot ' + a.slice(4), vals: a === 'POT-279' ? [['volts', 'Cell voltage'], ['lae', 'Localised AEs'], ['maxdev', 'Largest deviation']] : potVals })) }],
  side: { title: 'Potline', tiles: [['RECT-01', 'amps', 'Line current', 'kA'], ['RECT-01', 'volts', 'Potline voltage', 'V'], ['ACD-A', 'out', 'Anodes out, room A', 'of 4,800'], ['ACD-B', 'out', 'Anodes out, room B', 'of 4,800']], event: 'POT-134', eventH: 250,
    notes: ['Every pot carries 400 kA through 40 anodes; one bad anode moves current to its neighbours.'] } });
const PotlineFlow = makeFlow({ title: 'Smelter flow · carbon plant to potline to cast house, with fume treatment', note: 'DCS, PCS and LIMS values',
  zones: [
    { label: 'CARBON PLANT · GREEN ANODES → BAKING → RODDING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'GAP-01', kind: 'press', label: 'Green anode plant', vals: [['density', 'Green density'], ['pitch', 'Pitch'], ['rate', 'Anodes / h']] }, { a: 'ABF-01', kind: 'furnace', label: 'Baking furnace', vals: [['fire', 'Firing zone'], ['gas', 'Gas per tonne'], ['draft', 'Draught']] }, { a: 'RSH-01', kind: 'robot', label: 'Rodding shop', vals: [['iron', 'Cast iron'], ['vdrop', 'Stub drop'], ['rate', 'Anodes / h']] }] },
    { label: 'POTLINE AND FUME TREATMENT', x: 12, y: 346, w: 450, h: 300, units: [{ a: 'POT-134', kind: 'pot', label: 'Potline (pot 134)', vals: [['volts', 'Cell voltage'], ['imb', 'Imbalance']] }, { a: 'FTP-01', kind: 'cyclone', label: 'Fume treatment', vals: [['hf', 'HF at stack'], ['dp', 'Bag dp']] }] },
    { label: 'CAST HOUSE', x: 474, y: 346, w: 454, h: 300, units: [{ a: 'HF-01', kind: 'furnace', label: 'Holding furnace', vals: [['temp', 'Metal'], ['fe', 'Fe']] }, { a: 'BC-01', kind: 'roll', label: 'Billet caster', vals: [['speed', 'Cast speed'], ['reject', 'Rejects']] }, { a: 'ING-01', kind: 'conveyor', label: 'Ingot machine', vals: [['rate', 'Ingots / h'], ['reject', 'Rejects']] }] }],
  side: { title: 'Smelter today', tiles: [['RECT-01', 'amps', 'Line current', 'kA'], ['RSH-01', 'vdrop', 'Stub drop', 'limit 140 mV'], ['FTP-01', 'dp', 'Bag filter dp', 'limit 22 mbar'], ['HF-01', 'fe', 'Fe in metal', 'P1020 ≤ 0.10 %']], event: 'RSH-01', eventH: 250,
    notes: ['Cold cast iron in rodding shows up two days later as low-current anodes in the pots.'] } });
const CarbonCast = makeFlow({ title: 'Carbon plant and cast house · baking fires, rodding, holding furnaces and casters', note: 'DCS values; metal chemistry from the spectrometer',
  zones: [
    { label: 'BAKING AND RODDING', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'GAP-01', kind: 'mill', label: 'Paste mixer and press', vals: [['density', 'Density'], ['pitch', 'Pitch']] }, { a: 'ABF-01', kind: 'furnace', label: 'Baking furnace · 64 sections', vals: [['fire', 'Firing zone'], ['draft', 'Draught']] }, { a: 'RSH-01', kind: 'furnace', label: 'Rodding · iron pour', vals: [['iron', 'Cast iron'], ['vdrop', 'Stub drop']] }] },
    { label: 'CAST HOUSE', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'HF-01', kind: 'furnace', label: 'Holding furnace 1', vals: [['temp', 'Metal'], ['level', 'Level'], ['fe', 'Fe']] }, { a: 'HF-02', kind: 'furnace', label: 'Holding furnace 2', vals: [['temp', 'Metal'], ['level', 'Level'], ['fe', 'Fe']] }, { a: 'BC-01', kind: 'roll', label: 'Billet caster', vals: [['speed', 'Speed'], ['water', 'Mould water'], ['reject', 'Rejects']] }, { a: 'ING-01', kind: 'conveyor', label: 'Ingot machine', vals: [['rate', 'Ingots / h'], ['reject', 'Rejects']] }] }],
  side: { title: 'Rodding shop', tiles: [['RSH-01', 'iron', 'Cast iron', 'band 1,350–1,380 °C'], ['RSH-01', 'vdrop', 'Stub drop', 'limit 140 mV'], ['ABF-01', 'fire', 'Firing zone', 'band 1,150–1,210'], ['GAP-01', 'density', 'Green density', 'min 1.60']], event: 'RSH-01', eventH: 250, notes: ['Every 10 mV of stub drop costs about 30 kWh per tonne on the receiving pots.'] } });

/* ---------------- cameras ---------------- */
const PotroomVision = makeWall({ title: 'Potroom vision · shell thermal, crust holes, tapping, anode butts, fume stack and the magnetic-field aisle',
  cams: [
    { id: 'TS-148', a: 'POT-148', t: 'superheat', scene: 'thermalShell', o: { at: 0.78 }, title: 'Pot 148 shell scan', loc: 'Potroom A · side wall, duct end', good: 'Shell OK', bad: 'Warm side wall', det: ['Side wall +18 °C', 'Shell in band'], status: r => `Superheat ${nf(r.v, 1)} °C · side wall warm at the duct end` },
    { id: 'PTM-279', a: 'POT-279', t: 'lae', scene: 'flame', title: 'Crust hole camera · pot 279 feeder 4', loc: 'Pot tending machine 2', good: 'Hole open', bad: 'Hole closed', det: ['Feeder 4 hole closed', 'Hole open'], status: r => `Localised anode effects ${nf(r.v, 0)} in 24 h · feeder 4 not feeding` },
    { id: 'TAP-01', a: 'HF-01', t: 'temp', scene: 'pour', o: { metal: 'aluminium' }, title: 'Metal tapping crucible', loc: 'Potroom B · tapping vehicle', good: 'Tap normal', bad: 'Bath carry-over', det: ['Bath in metal', 'Clean metal'], status: r => `Holding furnace ${nf(r.v, 0)} °C · no bath carry-over seen` },
    { id: 'BUTT-01', a: 'RSH-01', t: 'vdrop', scene: 'parts', o: { shape: 'block', colour: '#4a4f57' }, title: 'Anode butt inspection', loc: 'Butt cleaning station', good: 'Butts normal', bad: 'Uneven burn', det: ['Spike / uneven burn 0.81', 'Even burn 0.93'], status: () => 'Uneven burn on butts from pots 134 and 263 · rodding batch R-2611-08' },
    { id: 'STK-01', a: 'FTP-01', t: 'hf', scene: 'smoke', o: { kind: 'stack' }, title: 'Fume treatment stack', loc: 'FTP-01 stack', good: 'No plume', bad: 'Plume', det: ['Plume 0.6', 'No plume'], status: r => `HF ${nf(r.v, 2)} mg/Nm³ (limit 1) · bag dp rising` },
    { id: 'AISLE-01', scene: 'ppe', o: { forklift: true }, title: 'Potroom aisle · PPE and vehicles', loc: 'Potroom A, aisle 3', good: 'PPE OK', bad: 'PPE missing', det: ['Face shield missing', 'Face shields and FR suits on'], status: () => 'Two people at pot 134 tending · face shields on · vehicle clear' },
  ] });
const AnodeInspection = makeInspect({ title: 'New anode inspection · every baked anode checked for cracks, chips and stub-hole faults before rodding',
  cam: { id: 'CAM-AN-01', a: 'RSH-01', t: 'vdrop', scene: 'parts', o: { shape: 'block', colour: '#3b4048' }, title: 'Anode camera · rodding infeed', loc: 'Rodding shop · 38 anodes an hour', good: 'Anode OK', bad: 'Stub hole fault', det: ['Stub hole not filled 0.84', 'Anode OK 0.95'] },
  tiles: [['RSH-01', 'vdrop', 'Stub drop (test)', 'limit 140 mV'], ['RSH-01', 'iron', 'Cast iron pour', 'band 1,350–1,380'], ['GAP-01', 'density', 'Green density', 'min 1.60'], ['ABF-01', 'fire', 'Baking fire', '°C']],
  defects: [['Stub hole not filled', 64, 30], ['Vertical crack', 33], ['Chipped top', 21], ['Thermal shock crack', 12], ['Slot damage', 8], ['Wrong rod', 2]],
  decision: ['Pass · to potline', 'Hold · iron not filling the stub holes'],
  stats: [['Anodes today', ['912', '', 'rodded']], ['Held', ['7.0', '%', 'since 12 h', 'bad']], ['Batches held', ['4', '', 'R-2611-06 to 09']], ['Model', ['97.8', '%', 'agreement with test']], ['Image to decision', ['80', 'ms', 'per anode']]],
  how: ['The camera images the top and the stub holes of each anode after the iron is poured.', 'The model looks for unfilled stub holes, cracks, chips and slot damage.', 'Each anode keeps its batch, so the anode current of the pot it goes to can be traced back.', 'A batch with many faults or a high stub drop is held for testing.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'acd-analytics': now => ({
    tiles: [{ label: 'Pots above 12 % imbalance', value: '6', unit: 'of 240', sub: 'target 4 · was 21', st: 'warn' }, { label: 'Anodes outside ±30 %', value: '90', unit: 'anodes', sub: 'of 9,600 · normal 60' }, { label: 'Localised AEs, 24 h', value: '7', unit: '', sub: '3 on pot 279', st: 'warn' }, { label: 'Found by ACD first', value: '83', unit: '%', sub: 'before the pot controller' }, { label: 'CE gained since ACD', value: '+1.0', unit: '%', sub: '₹21 crore a year' }],
    main: { title: 'Pots above 12 % imbalance, and anodes out of band', sub: '14 days', legend: [['Pots > 12 %', 'main', 1], ['Anodes outside ±30 % ÷ 10', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { p: { base: 12, drift: -6, noise: 1.2, dec: 0 }, a: { base: 12, drift: -3, noise: 1, dec: 1 } }, 'acd'), unit: 'count', dec: 0, series: [{ key: 'p', name: 'Pots > 12 %' }, { key: 'a', name: 'Anodes out ÷ 10', color: 'soft' }] },
    finding: { agent: 'Anode Current Agent', lines: ['Most low-current anodes in the last 24 hours come from rodding batches R-2611-06 to R-2611-09, poured with cold cast iron.', 'Pot 134 anode A07 is the worst case. Hold those batches for a stub test and check the anodes already set from them.'], facts: [['Anodes set from the batches', '46 · in 31 pots', 'warn'], ['Low-current share from them', '64 %', 'bad'], ['Stub drop of the batches', '152 mV · limit 140']], actions: ['Hold the four batches', 'Check the 46 anodes set', 'Replace A07 on pot 134'] },
    rows: [[
      { title: 'Low-current anodes by cause', sub: 'last 30 days', kind: 'rows', data: cats(['Rodding (high stub drop)', 'Set too high', 'Cracked anode', 'Spike under the anode', 'Feeder starvation (LAE)'], [118, 74, 33, 41, 22]), unit: 'anodes', yWidth: 170 },
      { title: 'Hours from anode change to flag', sub: 'low-current anodes · 30 days', kind: 'chart', data: cats(['0–4 h', '4–8 h', '8–16 h', '16–24 h', '> 24 h'], [42, 96, 81, 37, 32]), unit: 'anodes', dec: 0 },
      { title: 'Imbalance by potroom pass', sub: 'average CV % · this week', kind: 'chart', data: cats(['A pass 1', 'A pass 2', 'B pass 1', 'B pass 2'], [6.8, 6.1, 7.2, 6.4]), unit: '%', yDomain: [4, 9] }],
      [{ title: 'Localised anode effects by pot and hour', sub: 'count · last 24 h · darker is more', kind: 'heat', rows: ['279', '263', '305', '134', '291', '148'], cols: Array.from({ length: 12 }, (_, i) => `${i * 2}h`), values: grid(6, 12, { base: 0, noise: 0.4, hot: [[0, 10, 2], [0, 11, 1], [1, 3, 1], [2, 6, 1], [3, 8, 1]], seed: 'lae' }), max: 2, unit: 'LAE', label: 50 }]],
  }),
  'anode-effects-pfc': now => ({
    tiles: [{ label: 'Anode effect frequency', value: '0.06', unit: 'per pot-day', sub: 'target 0.03 · was 0.12' }, { label: 'AE minutes, 24 h', value: '4.8', unit: 'min', sub: 'all pots' }, { label: 'PFC this month', value: '1,920', unit: 't CO₂e', sub: 'was 3,700' }, { label: 'LAEs caught early', value: '19', unit: 'this month', sub: 'none grew into a full AE' }, { label: 'Carbon credit value', value: '₹1.4', unit: 'crore / yr', sub: 'PFC avoided' }],
    main: { title: 'Anode effects and localised anode effects', sub: 'per day · 30 days', legend: [['Full anode effects', 'main'], ['Localised (ACD)', 'soft']], kind: 'chart', data: days(now, 30, { ae: { base: 26, drift: -12, noise: 3, dec: 0, min: 0 }, lae: { base: 6, noise: 2, dec: 0, min: 0 } }, 'ae').map(d => ({ ...d, name: new Date(d.t).getDate() + '' })), unit: 'count', dec: 0, series: [{ key: 'ae', name: 'Full AEs', stack: 'a' }, { key: 'lae', name: 'Localised', stack: 'a', color: 'soft' }] },
    finding: { agent: 'Anode Current Agent', lines: ['Full anode effects have halved since localised anode effects started to be caught by the anode sensors.', 'Pot 279 has had three LAEs by feeder 4 today; clear the feeder hole before it becomes a full anode effect.'], facts: [['LAEs on pot 279', '3 in 3 h', 'bad'], ['PFC per full AE', 'about 0.5 t CO₂e'], ['AE frequency trend', '−50 % in a year']], actions: ['Clear feeder 4 on pot 279', 'Report PFC for the month'] },
    rows: [[
      { title: 'Anode effects by cause', sub: '30 days', kind: 'rows', data: cats(['Feeder blockage', 'Low alumina after anode change', 'Bath chemistry', 'Tapping disturbance', 'Unknown'], [92, 61, 22, 18, 11]), unit: 'AEs' },
      { title: 'PFC by month', sub: 't CO₂e', kind: 'chart', data: months(now, { v: { base: 3700, drift: -1780, noise: 120, dec: 0 } }, 'pfc'), unit: 't', dec: 0 },
      { title: 'AE duration', sub: 'share of AEs · 30 days', kind: 'rows', data: cats(['< 30 s', '30–60 s', '1–3 min', '> 3 min'], [48, 31, 16, 5]), unit: '%' }]],
  }),
  'pot-performance': now => ({
    tiles: [{ label: 'Current efficiency', value: '94.6', unit: '%', sub: 'target 95.3 %' }, { label: 'DC energy', value: '13,420', unit: 'kWh/t', sub: 'target 13,250' }, { label: 'Average cell voltage', value: '4.18', unit: 'V', sub: 'at 400 kA' }, { label: 'Pots hot (> 11 °C SH)', value: '6', unit: 'pots', sub: 'pot 148 rising', st: 'warn' }, { label: 'Metal today', value: '1,655', unit: 't', sub: 'plan 1,680' }],
    main: { title: 'Current efficiency and DC energy', sub: '30 days', legend: [['CE %', 'main', 1], ['kWh/t ÷ 142', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 30, { ce: { base: 94.1, drift: 0.6, noise: 0.15, dec: 2 }, e: { base: 94.4, drift: 0.2, noise: 0.15, dec: 2 } }, 'ce'), unit: '%', yDomain: [93, 96], series: [{ key: 'ce', name: 'CE' }, { key: 'e', name: 'kWh/t ÷ 142', color: 'soft' }] },
    finding: { agent: 'Pot Process Agent', lines: ['Pot 148 runs hot after an over-tap: superheat 12.6 °C and the side ledge is thinning on the duct end.', 'Lower target voltage by 15 mV for a day and tap 120 kg less next time.'], facts: [['Superheat, pot 148', '12.6 °C · window 6–11', 'warn'], ['Last tap', '3.42 t · target 3.30 t'], ['Side wall', '+18 °C']], actions: ['Target voltage −15 mV', 'Tap 120 kg less'] },
    rows: [[
      { title: 'Superheat by pot', sub: '°C · instrumented pots', kind: 'chart', data: cats(['112', '127', '134', '148', '263', '279', '291', '305'], [8.2, 8.9, 9.4, 12.6, 7.8, 8.1, 8.6, 9.0]).map(d => ({ ...d, st: d.v > 11 ? 'warn' : undefined })), colorBy: true, unit: '°C', refs: [{ y: 11, label: 'Max 11', color: 'bad' }] },
      { title: 'Voltage breakdown', sub: 'mV · average pot', kind: 'rows', data: cats(['Reversible and overvoltage', 'Bath (ACD)', 'Cathode', 'Anode', 'External busbar', 'Stub drop'], [1950, 1480, 290, 300, 160, 105]), unit: 'mV' },
      { title: 'Pot age', sub: 'pots by days in service', kind: 'chart', data: cats(['< 500', '500–1,000', '1,000–1,500', '1,500–2,000', '2,000–2,500', '> 2,500'], [38, 46, 52, 49, 41, 14]), unit: 'pots', dec: 0 }]],
  }),
  'carbon-quality': now => ({
    tiles: [{ label: 'Net carbon', value: '409', unit: 'kg/t Al', sub: 'target 400' }, { label: 'Stub drop, tests', value: '152', unit: 'mV', sub: 'limit 140 · normal 105', st: 'bad' }, { label: 'Baked density', value: '1.57', unit: 'g/cm³', sub: 'min 1.56' }, { label: 'Anodes held', value: '7', unit: '%', sub: '4 batches', st: 'warn' }, { label: 'Cost of 10 mV', value: '30', unit: 'kWh/t', sub: 'on receiving pots' }],
    main: { title: 'Stub-to-carbon voltage drop and cast iron temperature', sub: '48 h', legend: [['Stub drop mV', 'main', 1], ['Iron °C − 1,230', 'soft', 1]], kind: 'trend', data: hours(now, 48, { v: { base: 105, step: [0.75, 47], noise: 4, dec: 0 }, i: { base: 130, step: [0.75, -42], noise: 5, dec: 0 } }, 'stub'), unit: 'mV', dec: 0, refs: [{ y: 140, label: 'Limit 140', color: 'bad' }], series: [{ key: 'v', name: 'Stub drop' }, { key: 'i', name: 'Iron − 1,230', color: 'soft' }] },
    finding: { agent: 'Carbon Quality Agent', lines: ['Cast iron has been poured 40 °C cold since the induction furnace restart; the iron does not fill the stub holes and the joint resistance is high.', 'Raise the tap temperature to 1,360 °C and test five anodes from each batch of the last 12 hours.'], facts: [['Cast iron', '1,318 °C · band 1,350–1,380', 'bad'], ['Stub drop', '152 mV', 'bad'], ['Pots that got these anodes', '31']], actions: ['Iron to 1,360 °C', 'Test 4 batches', 'Re-rod failures'] },
    rows: [[
      { title: 'Anode faults by class', sub: 'camera · this week', kind: 'rows', data: cats(['Stub hole not filled', 'Vertical crack', 'Chipped top', 'Thermal shock crack', 'Slot damage'], [64, 33, 21, 12, 8]), unit: 'anodes' },
      { title: 'Baking fire temperature by section', sub: '°C · current fire', kind: 'chart', data: cats(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'], [1176, 1182, 1188, 1179, 1172, 1185, 1190, 1181]), unit: '°C', dec: 0, yDomain: [1140, 1220] },
      { title: 'Net carbon by month', sub: 'kg/t Al', kind: 'chart', data: months(now, { v: { base: 418, drift: -9, noise: 1.5, dec: 0 } }, 'nc'), unit: 'kg/t', dec: 0, yDomain: [390, 425] }]],
  }),
  'casthouse-quality': now => ({
    tiles: [{ label: 'Metal P1020 or better', value: '94.2', unit: '%', sub: 'target 96 %' }, { label: 'Billet rejects', value: '0.8', unit: '%', sub: 'limit 2 %' }, { label: 'Dross', value: '1.1', unit: '%', sub: 'of metal cast' }, { label: 'Billet output', value: '620', unit: 't / day', sub: 'value-added premium ₹18,000/t' }, { label: 'Fe in metal', value: '0.11', unit: '%', sub: 'P1020 needs ≤ 0.10' }],
    main: { title: 'Iron and silicon in tapped metal', sub: '% · 14 days', legend: [['Fe', 'main', 1], ['Si', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { fe: { base: 0.1, noise: 0.006, dec: 3 }, si: { base: 0.05, noise: 0.004, dec: 3 } }, 'fe'), unit: '%', dec: 3, refs: [{ y: 0.1, label: 'P1020 Fe 0.10', color: 'bad' }], series: [{ key: 'fe', name: 'Fe' }, { key: 'si', name: 'Si', color: 'soft' }] },
    finding: { agent: 'Cast House Agent', lines: ['Iron in metal is creeping up on pots with exposed anode rods: the rod sensors flag those pots first as low-current anodes after a spike.', 'Blend high-Fe pots into ingots and send low-Fe metal to billets.'], facts: [['Pots tapping > 0.12 % Fe', '18'], ['P1020 share', '94.2 %'], ['Billet orders open', '1,840 t']], actions: ['Re-plan the tapping blend', 'Check rods on high-Fe pots'] },
    rows: [[
      { title: 'Billet rejects by cause', sub: 'this month', kind: 'rows', data: cats(['Surface cracks', 'Bleed-outs', 'Inclusions', 'Length off'], [26, 9, 7, 4]), unit: 'billets' },
      { title: 'Metal grade split', sub: '% of metal · this week', kind: 'rows', data: cats(['P0610', 'P1020', 'P1535', 'Off-grade'], [12, 82, 5, 1]), unit: '%' },
      { title: 'Dross by month', sub: '% of metal', kind: 'chart', data: months(now, { v: { base: 1.4, drift: -0.3, noise: 0.05, dec: 2 } }, 'dr'), unit: '%', dec: 2 }]],
  }),
  'potline-energy': now => ({
    tiles: [{ label: 'DC energy', value: '13,420', unit: 'kWh/t', sub: 'target 13,250' }, { label: 'Lost to imbalance', value: '62', unit: 'kWh/t', sub: 'extra voltage on imbalanced pots', st: 'warn' }, { label: 'Lost to stub drop', value: '140', unit: 'kWh/t', sub: 'on pots with batch R-2611', st: 'warn' }, { label: 'Power cost', value: '₹6.10', unit: 'per kWh', sub: 'captive plus grid' }, { label: 'Power bill', value: '₹1,380', unit: 'crore / yr', sub: '65 % of conversion cost' }],
    main: { title: 'DC energy per tonne', sub: 'kWh/t · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 13560, drift: -140, noise: 25, dec: 0 } }, 'dce'), unit: 'kWh/t', dec: 0, refs: [{ y: 13250, label: 'Target 13,250', color: 'bad' }] },
    finding: { agent: 'Pot Process Agent', lines: ['Two anode problems cost about 200 kWh/t on the affected pots: imbalanced current and high stub drop from the cold-iron batches.', 'Fixing both brings the potline average 18 kWh/t lower within a week.'], facts: [['Imbalanced pots', '9'], ['Pots with cold-iron anodes', '31'], ['Potline gain', '18 kWh/t · ₹4.6 crore a year']], actions: ['Replace low-current anodes', 'Fix iron temperature'] },
    rows: [[
      { title: 'Energy split', sub: '% of plant MWh', kind: 'rows', data: cats(['Potline DC', 'Compressors and utilities', 'Fume treatment fans', 'Carbon plant', 'Cast house'], [92.5, 2.2, 2.1, 1.8, 1.4]), unit: '%', dec: 1 },
      { title: 'Cell voltage by pot', sub: 'V · instrumented pots', kind: 'chart', data: cats(['112', '127', '134', '148', '263', '279', '291', '305'], [4.17, 4.18, 4.22, 4.19, 4.16, 4.18, 4.17, 4.18]).map(d => ({ ...d, st: d.v > 4.2 ? 'bad' : undefined })), colorBy: true, unit: 'V', dec: 2, yDomain: [4.1, 4.25] },
      { title: 'kWh/t by month', sub: 'DC', kind: 'chart', data: months(now, { v: { base: 13650, drift: -230, noise: 20, dec: 0 } }, 'kwm'), unit: 'kWh/t', dec: 0, yDomain: [13200, 13700] }]],
  }),
});

export default {
  'potline-acd': PotlineAcd, 'pot-anode-current': PotAnodeCurrent, 'potroom-flow': PotroomFlow, 'smelter-flow': PotlineFlow, 'carbon-cast': CarbonCast,
  'potroom-vision': PotroomVision, 'anode-inspection': AnodeInspection, ...boards,
};
