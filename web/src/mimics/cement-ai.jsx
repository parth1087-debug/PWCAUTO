/* Cement (Aravali Cement, Unit 2): the brochure screens of Faclon's Cement Expo 2026.
   value-map: the plant from quarry to truck with the 15 AI use cases, each a link to its board.
   kiln-tsr: Kiln and TSR optimisation (hero): golden band for SHC, TSR and C₃S, process parameters with recommended setpoints, root cause in kcal/kg.
   clinker-quality: free lime and C₃S every 15 minutes (hero): predicted against lab, window classes and drivers. */
import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../App.jsx';
import { Card, Tag } from '../components/ui.jsx';
import { Mimic, Title, Equip, Cyclone, Drum, Box, Vessel, Tank, Conveyor, Fan, Pipe, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, Panel, nf } from './cables-ui.jsx';
import { Css, Tiles, Chart, Leg, useTones } from './textiles-agents-ui.jsx';
import { makeBoards } from './gen-board.jsx';
import { stateOf } from './kit.jsx';
import { rnd, nz } from '../shared/analytics/gen.js';

/* ---------------- shared: use cases and value groups ---------------- */
export const GROUPS = { energy: ['Energy and CO₂', '#2f9e5b'], quality: ['Quality', '#2563eb'], reliability: ['Reliability', '#d97706'], safety: ['Safety', '#7c5cc4'] };
/* n, name, value claim, group, board id, live read [asset, tag, label] */
export const USE_CASES = [
  { n: 1, area: 'raw', name: 'Raw mix optimisation', claim: 'LSF, SM, AM targets for the final C₃S', g: 'quality', b: 'raw-mix', live: ['RMX-01', 'lsf', 'LSF', 1] },
  { n: 2, area: 'raw', name: 'Conveyor belt vision', claim: '20–40 % less belt downtime', g: 'reliability', b: 'belt-vision', live: ['VCAM-03', 'joint', 'Joint J3', 0, ' %'] },
  { n: 3, area: 'pyro', name: 'Cyclone jamming prediction', claim: '40–60 % less unplanned downtime', g: 'reliability', b: 'cyclone-jam', live: ['PH-01', 'jam_index', 'String 2 risk', 0, ' %'] },
  { n: 4, area: 'pyro', name: 'Kiln and TSR optimisation', claim: '1–3 % lower SHC', g: 'energy', b: 'kiln-tsr', live: ['HB-01', 'sph', 'SHC', 0] },
  { n: 5, area: 'pyro', name: 'Free lime and C₃S prediction', claim: 'Every 15 min, not every 2–4 h', g: 'quality', b: 'clinker-quality', live: ['KL-01', 'fcao_pred', 'Free lime', 2, ' %'] },
  { n: 6, area: 'pyro', name: 'Ring formation prediction', claim: 'Flagged before it forces a stop', g: 'reliability', b: 'ring-formation', live: ['KL-01', 'ring_risk', 'Ring risk', 0, ' %'] },
  { n: 7, area: 'pyro', name: 'Refractory lining life', claim: '5–15 % longer campaign life', g: 'reliability', b: 'refractory-life', live: ['KL-01', 'lining_days', 'Life left', 0, ' d'] },
  { n: 8, area: 'pyro', name: 'WHRS power optimisation', claim: 'Up to 12 % better heat recovery', g: 'energy', b: 'whrs', live: ['WHR-01', 'power_mw', 'WHRS', 1, ' MW'] },
  { n: 9, area: 'mill', name: 'Blaine prediction', claim: '15–30 % fewer off-target batches', g: 'quality', b: 'blaine', live: ['CM-01', 'blaine', 'Blaine', 0] },
  { n: 10, area: 'mill', name: 'Cement mill power', claim: '1–2 % lower SEC', g: 'energy', b: 'mill-sec', live: ['CM-01', 'sec', 'SEC', 1] },
  { n: 11, area: 'mill', name: 'Cement strength prediction', claim: '1, 3, 7, 28-day strength in 30 min', g: 'quality', b: 'strength', live: ['CM-01', 'str28_pred', '28-day', 1, ' MPa'] },
  { n: 12, area: 'plant', name: 'Power mix optimisation', claim: 'Grid, solar, WHRS, BESS, captive at least cost', g: 'energy', b: 'power-mix', live: ['PWR-01', 'cost', '₹/kWh', 2] },
  { n: 13, area: 'plant', name: 'Predictive maintenance', claim: 'Fans, mills, motors and gearboxes', g: 'reliability', b: 'pdm-fleet', live: ['CM-02', 'bearing_temp', 'CM-02 bearing', 0, ' °C'] },
  { n: 14, area: 'plant', name: 'Vision-based safety', claim: 'PPE and zone alerts from existing CCTV', g: 'safety', b: 'ppe-vision', live: ['SCAM-01', 'ppe', 'PPE misses', 0] },
  { n: 15, area: 'plant', name: 'Captive power plant APC and NHR', claim: '1–2 % lower net heat rate', g: 'energy', b: 'cpp-apc', live: ['CPP-01', 'nhr', 'NHR', 0] },
];
const AREAS = [['raw', 'RAW SIDE'], ['pyro', 'PYRO · PREHEATER, KILN, COOLER'], ['mill', 'CEMENT MILL AND DISPATCH'], ['plant', 'PLANT-WIDE']];
const go = (app, id) => app.nav(`artefactory/cement-mimic-${id}`);

/* ---------------- 00 · your plant mapped to value ---------------- */
function Pin({ n, x, y }) {
  const app = useApp(); const u = USE_CASES[n - 1]; const col = GROUPS[u.g][1];
  return <g role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); go(app, u.b); }} onKeyDown={e => (e.key === 'Enter' ? go(app, u.b) : null)}>
    <title>{`${String(n).padStart(2, '0')} · ${u.name} · open the board`}</title>
    <circle cx={x} cy={y} r={14} style={{ fill: col, stroke: 'var(--bg)', strokeWidth: 2.5 }} />
    <text x={x} y={y + 4} textAnchor="middle" style={{ ...T(10.5, 700, '#fff'), ...NUM }}>{String(n).padStart(2, '0')}</text>
  </g>;
}
function Band({ x, y, w, h, label }) {
  return <g><rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    <text x={x + 14} y={y + 20} style={T(10, 700, MUT, { letterSpacing: '.08em' })}>{label}</text></g>;
}
function MapView() {
  const m = useMimic(); const app = useApp();
  const rd = (a, t) => m.read(a, t);
  const X0 = 12, W = 800, Y0 = 122, BH = 148, G = 6; const by = i => Y0 + i * (BH + G);
  const strip = [['₹12–20 Cr', 'annual value per plant', 'this plant: ₹16.5 Cr a year'], ['1–3 %', 'lower kiln SHC', '792 → 780 kcal/kg'], ['+2–5 pts', 'thermal substitution', 'TSR 8.2 → 11.0 %'], ['1–2 %', 'lower SEC', '78.5 → 74.2 kWh/t'],
    ['15–30 %', 'fewer quality deviations', 'clinker in band 74 → 87.5 %'], ['20–40 %', 'lower disruption losses', 'kiln stops 6.2 → 2.4 a month'], ['10–12 %', 'lower maintenance cost', '₹262 → ₹236 per tonne'], ['2–4 %', 'lower CO₂ per tonne', '612 → 598 kg/t']];
  return <g>
    <Title x={16} y={28}>Your plant mapped to value · follow the material from the quarry to the truck · 15 AI use cases</Title>
    {strip.map(([v, l, s], i) => { const w = 1256 / 8; const x = 12 + i * w;
      return <g key={l}><rect x={x} y={42} width={w - 6} height={68} rx="6" style={{ fill: i === 0 ? 'var(--brand)' : 'var(--bg)', stroke: i === 0 ? 'var(--brand)' : 'var(--m-eq-3)' }} />
        <text x={x + 10} y={66} style={{ ...T(17, 700, i === 0 ? '#fff' : 'var(--brand)'), ...NUM }}>{v}</text>
        <text x={x + 10} y={83} style={T(10, 600, i === 0 ? '#fff' : 'var(--m-text)')}>{l}</text>
        <text x={x + 10} y={99} style={T(9.5, 400, i === 0 ? '#e6eeff' : MUT)}>{s}</text></g>; })}

    {/* band 1 · quarry, crushing and stockpile */}
    <Band x={X0} y={by(0)} w={W} h={BH} label="QUARRY · CRUSHING · STOCKPILE" />
    <g transform={`translate(0 ${by(0)})`}>
      <path d="M40 118 l30 -36 h40 l14 18 h30 l12 18 z" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} />
      <rect x={74} y={94} width={60} height={18} rx="3" style={{ fill: '#c9a227', opacity: 0.8 }} /><circle cx={84} cy={116} r={7} style={{ fill: '#3a4148' }} /><circle cx={124} cy={116} r={7} style={{ fill: '#3a4148' }} />
      <text x={100} y={138} textAnchor="middle" style={T(9.5, 400, MUT)}>limestone quarry</text>
      <Equip a="CR-01" x={180} y={64} w={80} h={54} label="Crusher"><Box x={180} y={64} w={80} h={54} title="CR-01" /></Equip>
      <Equip a="BC-03" x={270} y={80} w={260} h={20}><Conveyor x={270} y={92} len={260} angle={-6} /></Equip>
      <text x={400} y={124} textAnchor="middle" style={T(9.5, 400, MUT)}>BC-03 · belt to the stacker · camera VCAM-03</text>
      <path d="M560 116 l70 -62 l70 62 z" style={{ fill: '#b8ad9e', opacity: 0.7, stroke: 'var(--m-eq-3)' }} />
      <text x={630} y={138} textAnchor="middle" style={T(9.5, 400, MUT)}>pre-blending stockpile</text>
      <Pin n={2} x={400} y={64} />
    </g>

    {/* band 2 · raw mill and kiln feed */}
    <Band x={X0} y={by(1)} w={W} h={BH} label="RAW MILL · KILN FEED" />
    <g transform={`translate(0 ${by(1)})`}>
      <Equip a="RMX-01" x={60} y={66} w={90} h={44} label="Cross-belt analyser"><Box x={60} y={66} w={90} h={44} title="PGNAA" /></Equip>
      <Pipe d="M150 88 H220" kind="material" w={5} />
      <Equip a="RM-01" x={220} y={40} w={90} h={86} label="Raw mill (VRM)"><Vessel x={220} y={40} w={90} h={86} /></Equip>
      <Equip a="RMF-01" x={340} y={48} w={36} h={36}><Fan x={358} y={66} r={18} /></Equip>
      <Pipe d="M310 100 H430" kind="material" w={5} />
      <Tank x={430} y={34} w={56} h={92} cone={22} label="Blending silo" />
      <Pipe d="M486 104 H560" kind="material" w={5} />
      <Tank x={560} y={46} w={44} h={80} cone={18} label="Kiln feed bin" />
      <text x={700} y={70} textAnchor="middle" style={T(10, 400, MUT)}>to preheater · 483 t/h</text>
      <Pin n={1} x={150} y={52} />
    </g>

    {/* band 3 · preheater, calciner, kiln, cooler */}
    <Band x={X0} y={by(2)} w={W} h={BH} label="PREHEATER · CALCINER · KILN · COOLER" />
    <g transform={`translate(0 ${by(2)})`}>
      <Equip a="PH-01" x={34} y={38} w={112} h={100} noId><title>Preheater · 2 strings × 5 stages</title>{[0, 1].map(s => [0, 1, 2].map(k => <Cyclone key={`${s}${k}`} x={40 + s * 56 + (k % 2) * 8} y={44 + k * 32} w={26} h={30} />))}</Equip>
      <Equip a="PC-01" x={162} y={56} w={22} h={70} label="Calciner" noId><Vessel x={162} y={56} w={22} h={70} flame /></Equip>
      <Equip a="ID-01" x={222} y={34} w={28} h={28} noId><Fan x={236} y={48} r={13} /></Equip>
      <Equip a="KL-01" x={230} y={80} w={360} h={32} noId><Drum x={230} y={80} len={360} dia={32} angle={2.5} tyres={2} hot /><text x={410} y={104} textAnchor="middle" style={T(10, 700, '#fff')}>Rotary kiln 5.0 × 64 m · KL-01</text></Equip>
      <Equip a="CL-01" x={612} y={100} w={104} h={28} label="Grate cooler" noId><Box x={612} y={100} w={104} h={28} /></Equip>
      <Equip a="WHR-01" x={734} y={48} w={56} h={48} label="WHRS 12 MW" noId><Box x={734} y={48} w={56} h={48} title="AQC" /></Equip>
      <Pin n={3} x={150} y={42} /><Pin n={13} x={266} y={40} /><Pin n={6} x={330} y={66} /><Pin n={4} x={420} y={70} /><Pin n={7} x={510} y={74} /><Pin n={5} x={606} y={82} /><Pin n={8} x={722} y={44} />
    </g>

    {/* band 4 · cement mill, packing and dispatch */}
    <Band x={X0} y={by(3)} w={W} h={BH} label="CEMENT MILL · PACKING · DISPATCH · POWER" />
    <g transform={`translate(0 ${by(3)})`}>
      <Tank x={34} y={48} w={48} h={80} cone={18} />
      <text x={58} y={142} textAnchor="middle" className="m-sub">Clinker silo</text>
      <Pipe d="M82 98 H120" kind="material" w={5} />
      <Equip a="CM-01" x={120} y={82} w={150} h={46} label="Cement mill 1 (ball mill)" noId><Drum x={120} y={82} len={150} dia={32} angle={0} tyres={2} /></Equip>
      <Box x={290} y={52} w={46} h={38} title="SEP" />
      <Pipe d="M270 98 H312 V90" kind="material" w={4} /><Pipe d="M336 70 H380" kind="material" w={4} />
      <Tank x={380} y={48} w={46} h={84} cone={18} label="Cement silos" />
      <Pipe d="M426 108 H452" kind="material" w={4} />
      <Equip a="PK-02" x={452} y={84} w={58} h={42} label="Packers" noId><Box x={452} y={84} w={58} h={42} title="PK" /></Equip>
      <g><rect x={538} y={92} width={56} height={26} rx="3" style={{ fill: '#2f6fb0', opacity: 0.85 }} /><rect x={594} y={100} width={20} height={18} rx="3" style={{ fill: 'var(--m-eq-3)' }} /><circle cx={552} cy={122} r={6} style={{ fill: '#3a4148' }} /><circle cx={602} cy={122} r={6} style={{ fill: '#3a4148' }} /></g>
      <text x={576} y={142} textAnchor="middle" style={T(9.5, 400, MUT)}>truck dispatch</text>
      <line x1={626} y1={30} x2={626} y2={136} style={{ stroke: 'var(--m-eq-3)', strokeDasharray: '4 3' }} />
      <Equip a="CPP-01" x={640} y={64} w={52} h={50} label="CPP 25 MW" noId><Box x={640} y={64} w={52} h={50} title="CPP" /></Equip>
      <Equip a="PWR-01" x={714} y={70} w={80} h={42} label="Grid, solar, BESS" noId><Box x={714} y={70} w={80} h={42} title="EMS" /></Equip>
      <Pin n={10} x={136} y={76} /><Pin n={9} x={340} y={46} /><Pin n={11} x={432} y={62} /><Pin n={14} x={524} y={84} /><Pin n={15} x={666} y={48} /><Pin n={12} x={754} y={54} />
    </g>

    {/* the list of use cases */}
    <rect x={824} y={Y0} width={444} height={4 * BH + 3 * G} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
    {(() => { let y = Y0 + 8; const out = [];
      AREAS.forEach(([k, l]) => { out.push(<text key={k} x={838} y={y + 14} style={T(9.5, 700, 'var(--brand)', { letterSpacing: '.08em' })}>{l}</text>); y += 21;
        USE_CASES.filter(u => u.area === k).forEach(u => { const [a, t, lab, dec, unit] = u.live; const r = rd(a, t); const col = GROUPS[u.g][1]; const yy = y;
          out.push(<g key={u.n} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => go(app, u.b)} onKeyDown={e => (e.key === 'Enter' ? go(app, u.b) : null)}>
            <rect x={830} y={yy - 2} width={432} height={32} rx="5" style={{ fill: 'transparent' }} className="cv-row" />
            <circle cx={850} cy={yy + 14} r={11} style={{ fill: col }} /><text x={850} y={yy + 18} textAnchor="middle" style={{ ...T(9.5, 700, '#fff'), ...NUM }}>{String(u.n).padStart(2, '0')}</text>
            <text x={870} y={yy + 11} style={T(11.5, 650)}>{u.name}</text>
            <text x={870} y={yy + 25} style={T(9.5, 400, MUT)}>{u.claim}</text>
            <text x={1254} y={yy + 11} textAnchor="end" style={T(9, 400, MUT)}>{lab}</text>
            <text x={1254} y={yy + 26} textAnchor="end" style={{ ...T(12, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{r.v == null ? '—' : nf(r.v, dec)}{unit || ''}</text>
            <line x1={870} x2={1254} y1={yy + 31} y2={yy + 31} style={{ stroke: 'var(--m-eq-2)' }} /></g>); y += 34; });
        y += 1; });
      return out; })()}

    {/* legend and the loop */}
    <text x={16} y={by(4) + 16} style={T(10, 700, MUT)}>What each point improves:</text>
    {Object.values(GROUPS).map(([l, col], i) => <g key={l}><circle cx={186 + i * 128} cy={by(4) + 12} r={6} style={{ fill: col }} /><text x={196 + i * 128} y={by(4) + 16} style={T(10.5, 600)}>{l}</text></g>)}
    <text x={16} y={by(4) + 40} style={T(10, 700, MUT)}>Every use case runs the same loop:</text>
    {[['See', 'DCS, XRF, CBA, SAP in one place'], ['Explain', 'AI finds the cause of each loss'], ['Recommend', 'setpoints with expected impact'], ['Control', 'to the DCS in APC mode'], ['Improve', 'results tracked, models retrained']].map(([h, s], i) =>
      <g key={h}><text x={210 + i * 212} y={by(4) + 40} style={T(11, 700, 'var(--brand)')}>{`0${i + 1} ${h}`}</text><text x={210 + i * 212} y={by(4) + 54} style={T(9.5, 400, MUT)}>{s}</text></g>)}
    <text x={1268} y={by(4) + 16} textAnchor="end" style={T(9.5, 400, MUT)}>Click a number or a row to open its board. Figures are indicative; this plant’s values are demo data.</text>
  </g>;
}
function ValueMap({ c }) { return <Mimic c={c} w={1280} h={796} note="all 15 use cases run on the sensors and systems the plant has; no new hardware on the kiln"><style>{'.cv-row:hover{fill:var(--bg-2)!important}'}</style><MapView /></Mimic>; }

/* ---------------- live reads outside <Mimic> ---------------- */
function useRead(c) {
  const { tick } = useApp();
  return useMemo(() => (a, t) => { const def = c.db.tagDef(a, t); const v = def ? c.db.live(a, t, tick) : null; return { v, st: stateOf(def, v), def }; }, [c, tick]);
}

/* ---------------- 04 · kiln and TSR optimisation ---------------- */
const CK_CSS = `
.ck { display: grid; gap: 16px; } .ck > * { min-width: 0; }
.ck-head { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.ck-head h2 { font-family: var(--display); font-size: 26px; margin: 0; letter-spacing: -.02em; }
.ck-head .meta { font-size: 12.5px; color: var(--text-2); line-height: 1.5; } .ck-head .meta b { color: var(--text); }
.ck-bands { display: flex; flex-wrap: wrap; gap: 4px 6px; font-size: 11px; color: var(--muted); margin-top: 2px; }
.ck-bands span { padding: 1px 6px; border-radius: 4px; border: 1px solid var(--line); font-variant-numeric: tabular-nums; } .ck-bands span.on { border-color: var(--brand); color: var(--brand); font-weight: 650; }
.ck-g3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.ck-gb .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.ck-gb .t { font-weight: 650; font-size: 13.5px; } .ck-gb .s { font-size: 11.5px; color: var(--muted); }
.ck-chip { font-size: 11px; font-weight: 650; padding: 2px 8px; border-radius: 10px; white-space: nowrap; }
.ck-chip.good { background: var(--good-soft); color: var(--good); } .ck-chip.warn { background: var(--warn-soft); color: var(--warn); } .ck-chip.bad { background: var(--bad-soft); color: var(--bad); }
.ck-big { display: flex; align-items: baseline; gap: 10px; margin: 8px 0 4px; flex-wrap: wrap; }
.ck-big .v { font-family: var(--display); font-size: 36px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.ck-big .u { font-size: 12px; color: var(--muted); } .ck-big .m { font-size: 12.5px; color: var(--text-2); } .ck-big .m b { font-variant-numeric: tabular-nums; }
.ck-bar { position: relative; height: 34px; margin: 18px 6px 4px; }
.ck-bar .trk { position: absolute; left: 0; right: 0; top: 14px; height: 4px; border-radius: 2px; background: var(--line); }
.ck-bar .gold { position: absolute; top: 13px; height: 6px; border-radius: 3px; background: var(--good); opacity: .55; }
.ck-bar .tg { position: absolute; top: -14px; transform: translateX(-50%); font-size: 10.5px; color: var(--text-2); white-space: nowrap; }
.ck-bar .tg:after { content: ''; position: absolute; left: 50%; top: 13px; width: 1px; height: 14px; background: var(--text-2); }
.ck-bar .dot { position: absolute; top: 10px; width: 12px; height: 12px; border-radius: 50%; transform: translateX(-50%); border: 2px solid var(--bg); }
.ck-bar .md { position: absolute; top: 10px; width: 10px; height: 10px; border-radius: 50%; transform: translateX(-50%); border: 2px solid var(--brand); background: var(--bg); }
.ck-bar .lo, .ck-bar .hi { position: absolute; top: 24px; font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; } .ck-bar .lo { transform: translateX(-50%); } .ck-bar .hi { transform: translateX(-50%); }
.ck-gap { font-size: 11.5px; color: var(--muted); text-align: center; }
.ck-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--line); margin-bottom: 12px; }
.ck-tabs button { background: none; border: 0; border-bottom: 2px solid transparent; padding: 6px 10px; font: inherit; font-size: 12.5px; color: var(--text-2); cursor: pointer; }
.ck-tabs button.on { color: var(--text); border-bottom-color: var(--brand); font-weight: 650; }
.ck-tabs button i { font-style: normal; font-size: 10.5px; margin-left: 5px; padding: 0 6px; border-radius: 8px; background: var(--bad-soft); color: var(--bad); }
.ck-params { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0; border: 1px solid var(--line); border-radius: var(--radius-sm); overflow: hidden; }
.ck-p { padding: 10px 12px 6px; border-right: 1px solid var(--line); min-width: 0; } .ck-p:last-child { border-right: 0; }
.ck-p.out { background: var(--bad-soft); }
.ck-p .n { font-size: 12px; font-weight: 650; display: flex; justify-content: space-between; gap: 6px; } .ck-p .n span { white-space: nowrap; font-variant-numeric: tabular-nums; }
.ck-p .n span.out { color: var(--bad); } .ck-p .n small { font-weight: 400; color: var(--muted); }
.ck-p .r { font-size: 11.5px; color: var(--text-2); margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ck-p .r b { color: var(--brand); font-variant-numeric: tabular-nums; }
.ck-p .ck-bar { margin: 16px 2px 2px; height: 30px; }
.ck-rca { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 22px; font-size: 12.5px; line-height: 1.5; }
.ck-rca h4 { font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin: 0 0 6px; }
.ck-rca ol { margin: 0; padding-left: 18px; } .ck-rca li { margin-bottom: 8px; } .ck-rca .k { font-weight: 650; font-variant-numeric: tabular-nums; } .ck-rca .k.bad { color: var(--bad); } .ck-rca .k.good { color: var(--good); }
.ck-rca .prob { font-weight: 600; margin: 0 0 10px; }
.ck-rec { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 8px; margin-bottom: 10px; } .ck-rec .no { width: 22px; height: 22px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); font-weight: 700; font-size: 12px; display: grid; place-items: center; }
.ck-exp { border: 1px solid var(--good); background: var(--good-soft); border-radius: var(--radius-sm); padding: 10px 12px; margin-top: 6px; }
.ck-acts { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
.ck-acts .btn.done { color: var(--good); border-color: var(--line); box-shadow: none; }
.ck-how { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; font-size: 12.5px; line-height: 1.45; } .ck-how b { display: block; margin-bottom: 3px; } .ck-how span { color: var(--text-2); }
.ck-mode { display: flex; align-items: center; gap: 10px; margin-left: auto; font-size: 12px; color: var(--text-2); }
.ck-note { font-size: 12px; color: var(--text-2); background: var(--bg-2); border-radius: var(--radius-sm); padding: 8px 10px; }
@media (max-width: 1180px) { .ck-g3, .ck-rca { grid-template-columns: minmax(0, 1fr); } .ck-params { grid-template-columns: repeat(3, minmax(0, 1fr)); } .ck-how { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;

/** One band bar: scale lo…hi, golden band g0…g1, target, current, model. */
function BandBar({ lo, hi, g0, g1, target, cur, model, dec = 1, st }) {
  const f = v => `${Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100))}%`;
  const col = st === 'bad' ? 'var(--bad)' : st === 'warn' ? 'var(--warn)' : 'var(--good)';
  return <div className="ck-bar">
    <div className="trk" /><div className="gold" style={{ left: f(g0), width: `calc(${f(g1)} - ${f(g0)})` }} />
    {target != null && <div className="tg" style={{ left: f(target) }}>target {nf(target, dec)}</div>}
    {model != null && <div className="md" style={{ left: f(model) }} title={`model ${nf(model, dec)}`} />}
    <div className="dot" style={{ left: f(cur), background: col }} title={`now ${nf(cur, dec)}`} />
    <span className="lo" style={{ left: f(g0) }}>{nf(g0, dec)}</span><span className="hi" style={{ left: f(g1) }}>{nf(g1, dec)}</span>
  </div>;
}

function GoldenCard({ title, better, v, unit, model, target, lo, hi, g0, g1, dec }) {
  const inBand = v >= g0 && v <= g1; const st = inBand ? 'good' : 'bad';
  const gap = target != null ? v - target : null; const exp = model - v;
  return <Card className="ck-gb">
    <div className="top"><div><div className="t">{title}</div><div className="s">{better}</div></div><span className={`ck-chip ${st}`}>{inBand ? 'Within golden band' : v > g1 ? 'Above golden band' : 'Below golden band'}</span></div>
    <div className="ck-big"><span className="v" style={{ color: inBand ? undefined : 'var(--bad)' }}>{nf(v, dec)}</span><span className="u">{unit}</span>
      <span className="m">→ ○ model <b>{nf(model, dec)}</b> · {exp >= 0 ? '+' : '−'}{nf(Math.abs(exp), dec)} expected</span></div>
    <BandBar lo={lo} hi={hi} g0={g0} g1={g1} target={target} cur={v} model={model} dec={dec} st={st} />
    {gap != null && <div className="ck-gap" style={{ color: Math.abs(gap) > (g1 - g0) * 0.2 ? 'var(--warn)' : undefined }}>gap to target {gap >= 0 ? '+' : '−'}{nf(Math.abs(gap), dec)}</div>}
  </Card>;
}

/* [label, asset, tag, unit, rec, action, target, g0, g1, dec] · tag null = value from the optimiser only */
const FUEL = [['Kiln feed', 'KL-01', 'feed', 't/h', 490.4, 'raise', 487.3, 484.3, 490.4, 1, 'after string 2 risk < 30 %'], ['Kiln coal', 'KL-01', 'coal', 't/h', 28.9, 'lower', 28.7, 28.2, 29.2, 1], ['PC coal', 'PC-01', 'pc_coal', 't/h', 19.1, 'no change', 19.0, 18.6, 19.6, 1],
  ['Solid AFR', 'AFR-01', 'afr_feed', 't/h', 14.7, 'hold steady', 14.6, 12.4, 16.0, 1], ['BZT', 'KL-01', 'burning_zone', '°C', 1180, 'lower', 1180.5, 1153, 1197, 0], ['Kiln speed', 'KL-01', 'rpm', 'rpm', 3.33, 'raise', 3.81, 3.70, 3.85, 2, 'step 1 of 9 · 0.06 rpm / 20 min']];
const AIR = [['Kiln inlet O₂', null, 2.1, '%', 2.4, 'raise', 2.5, 2.2, 3.0, 1], ['PH exit O₂', 'PH-01', 'ph_o2', '%', 3.4, 'lower', 3.2, 2.8, 3.6, 1, 'seal repair'], ['Secondary air', 'CL-01', 'sec_air', '°C', 1113, 'raise', 1113, 1100, 1140, 0],
  ['Tertiary air', 'CL-01', 'ter_air', '°C', 846, 'raise', 846, 830, 870, 0], ['Grate 1 speed', null, 14.2, 'spm', 13.4, 'lower', 13.4, 12.8, 13.8, 1], ['ID fan', 'ID-01', 'speed', 'rpm', 880, 'no change', 880, 860, 900, 0]];

function Param({ p, rd }) {
  const [l, a, t, unit, rec, act, target, g0, g1, dec, note] = p;
  const v = a ? rd(a, t).v : t; const out = v < g0 || v > g1;
  const d = rec - v; const arrow = v > g1 ? '↑' : v < g0 ? '↓' : '';
  const lo = Math.min(g0, v, target) - (g1 - g0) * 0.25, hi = Math.max(g1, v, target) + (g1 - g0) * 0.25;
  return <div className={`ck-p ${out ? 'out' : ''}`}>
    <div className="n">{l}<span className={out ? 'out' : ''}>{arrow} {nf(v, dec)} <small>{unit}</small></span></div>
    <div className="r" title={note || ''}>○ rec. <b>{nf(rec, dec)}</b> · {act === 'no change' || act === 'hold steady' ? act : `${act} ${nf(Math.abs(d), dec)}`}{note ? ` · ${note}` : ''}</div>
    <BandBar lo={lo} hi={hi} g0={g0} g1={g1} target={target} cur={v} dec={dec} st={out ? 'bad' : 'good'} />
  </div>;
}

function KilnTsr({ c }) {
  const rd = useRead(c); const p = useTones(); const now = c.db.now; const app = useApp();
  const [tab, setTab] = useState('fuel'); const [mode, setMode] = useState('advisory'); const [done, setDone] = useState({});
  const shc = rd('HB-01', 'sph').v ?? 780, tsr = rd('AFR-01', 'tsr').v ?? 11.0, c3s = rd('KL-01', 'c3s_pred').v ?? 42.5, feed = rd('KL-01', 'feed').v ?? 483.4;
  const outN = list => list.filter(q => { const v = q[1] ? rd(q[1], q[2]).v : q[2]; return v < q[7] || v > q[8]; }).length;
  const nF = outN(FUEL), nA = outN(AIR);
  const trend = useMemo(() => Array.from({ length: 48 }, (_, i) => { const t = Math.floor(now / 36e5) * 36e5 - (47 - i) * 36e5; const f = i / 47;
    const s = 762 + 18 * f ** 1.1 + 2.4 * nz(`sh${i}`); return { t, shc: Math.round(s), model: Math.round(760 + 18 * f ** 1.1 + 0.8 * nz(`md${i}`)), tsr: +(11.6 - (i > 39 ? 0.6 : 0) + (i > 39 ? 2.6 : 0.6) * nz(`ts${i}`)).toFixed(1) }; }), [now]);
  const bands = [654, 663, 676, 695, 708, 738, 733, 768, 794];
  return <div className="ck"><Css /><style>{CK_CSS}</style>
    <Card>
      <div className="ck-head">
        <h2>Kiln</h2>
        <div className="meta">Kiln feed <b>{nf(feed, 1)} t/h</b> · band 480–500 t/h · <b>band 8 of 9</b> (optimiser)<br />Golden SHC <b>768 kcal/kg clinker</b> · golden TSR <b>11.6 %</b> · C₃S band <b>41.5–45.5 %</b>
          <div className="ck-bands">Bands:{bands.map((b, i) => <span key={i} className={i === 7 ? 'on' : ''}>{i + 1} · SHC {b}</span>)}</div></div>
        <div className="ck-mode">Mode
          <div className="seg">{[['advisory', 'Advisory'], ['apc', 'APC auto']].map(([k, l]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{l}</button>)}</div></div>
      </div>
      {mode === 'apc' && <div className="ck-note" style={{ marginTop: 10 }}>APC auto writes each step to the DCS inside engineer-set clamps. The operator has an OFF switch on every loop, and a watchdog falls back to the base PID. In this demo nothing is written to the DCS (policy P-01).</div>}
    </Card>
    <div className="ck-g3">
      <GoldenCard title="Specific heat consumption" better="Lower is better" v={shc} unit="kcal/kg clinker" model={778} target={768} lo={748} hi={790} g0={754} g1={781} dec={0} />
      <GoldenCard title="Thermal substitution rate" better="Higher is better" v={tsr} unit="%" model={11.6} target={11.6} lo={10.2} hi={13} g0={10.6} g1={12.6} dec={1} />
      <GoldenCard title="C₃S" better="Higher is better" v={c3s} unit="%" model={42.6} target={43.0} lo={41} hi={46} g0={41.5} g1={45.5} dec={1} />
    </div>
    <Card title="Process parameters" sub={`${nF + nA} of ${FUEL.length + AIR.length} outside the golden band · recommended step for each`} actions={<Tag c="line">Energy Agent</Tag>}>
      <div className="ck-tabs">{[['fuel', 'Fuel and feed', nF], ['air', 'Air side', nA]].map(([k, l, n]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{n > 0 && <i>{n}</i>}</button>)}</div>
      <div className="ck-params">{(tab === 'fuel' ? FUEL : AIR).map(q => <Param key={q[0]} p={q} rd={rd} />)}</div>
    </Card>
    <Card title="Root cause and recommendations" sub="last 15 min against the golden runs of band 8" actions={<Tag c="line">SHC and TSR</Tag>}>
      <div className="ck-rca">
        <div>
          <h4>Problem</h4>
          <p className="prob">The average SHC was 777 kcal/kg over the last 15 min. The golden target is 768 kcal/kg (+9) at 483.4 t/h kiln feed. TSR was 11.0 %, 0.6 points below the golden 11.6 %.</p>
          <h4>Root cause</h4>
          <ol>
            <li>Where the extra heat goes (last 15 min, against golden):<br />Preheater exit (cyclone 1 gas) <span className="k">404 °C</span> against 370 °C → <span className="k bad">+18 kcal/kg</span><br />Secondary air from the cooler <span className="k">1,075 °C</span> against 1,113 °C → <span className="k bad">+6 kcal/kg</span><br />Tertiary air from the cooler <span className="k">788 °C</span> against 846 °C → <span className="k bad">+6 kcal/kg</span></li>
            <li>Sudden fuel changes: 5 jumps in the last hour, all in AFR. The biggest: AFR fell from 17.1 to 6.2 t/h in 5 min at 23:48 (<span className="k bad">−66 kcal/kg</span>), then rose by 9.8 t/h at 23:53 (<span className="k">+60 kcal/kg</span>). TSR swings from 5.0 to 13.3 %.</li>
            <li>Kiln filling degree <span className="k">24.8 %</span> against 21.3 % golden.</li>
            <li>Kiln share of heat 54.9 % against 54.6 % golden (calciner 45.1 % against 45.4 %).</li>
          </ol>
        </div>
        <div>
          <h4>Recommendations</h4>
          <div className="ck-rec"><span className="no">1</span><div><b>Cooler first.</b> Tertiary air 788 → 846 °C (<span className="k good">−6 kcal/kg</span>). Secondary air 1,075 → 1,113 °C (<span className="k good">−6 kcal/kg</span>): burner axial air −3 %, compartment 2 fan +5 %.</div></div>
          <div className="ck-rec"><span className="no">2</span><div><b>Kiln speed</b> 3.27 → 3.81 rpm, 0.06 rpm every 20 min, for a filling degree of 21.3 % (<span className="k good">−3 kcal/kg</span>).</div></div>
          <div className="ck-rec"><span className="no">3</span><div><b>AFR.</b> Check and calibrate the AFR dosing equipment. Raise 13.3 → 14.7 t/h, 0.7 t/h every 20 min (<span className="k good">−2 kcal/kg</span>, TSR +0.6 points).</div></div>
          <div className="ck-exp"><b>Expected result.</b> Together these bring SHC from 780 to 768 kcal/kg and TSR from 11.0 to 11.6 %, with C₃S held at 42.5 % and kiln output held. Worth about ₹5.4 crore a year at ₹45 lakh per kcal/kg.</div>
          <div className="ck-acts">{['Send the steps for approval', 'Open the heat balance'].map((a, i) => <button key={a} className={`btn sm ${done[a] ? 'done' : i === 0 ? 'pri' : ''}`} disabled={!!done[a]}
            onClick={() => (i === 1 ? app.nav('artefactory/cement-mimic-heat-balance') : setDone(d => ({ ...d, [a]: true })))}>{done[a] && <Check />}{done[a] ? 'Sent to the process in-charge' : a}</button>)}</div>
        </div>
      </div>
    </Card>
    <div className="grid g2">
      <Card title="SHC against the golden band" sub="kcal/kg clinker · 48 h" actions={<Leg items={[['SHC', p.main, 1], ['Model', p.base, 1], ['Golden band', '#2f9e5b']]} />}>
        <Chart data={trend} x="t" time hours unit="kcal/kg" dec={0} height={200} yDomain={[745, 790]} bands={[{ y1: 754, y2: 781, color: '#2f9e5b', opacity: 0.1 }]} refs={[{ y: 768, label: 'Target 768', color: '#2f9e5b' }]}
          series={[{ key: 'shc', name: 'SHC' }, { key: 'model', name: 'Model', color: p.base, dash: '4 3' }]} />
      </Card>
      <Card title="TSR against the golden band" sub="% · 48 h · the swings are the AFR jumps" actions={<Leg items={[['TSR', p.main, 1], ['Golden band', '#2f9e5b']]} />}>
        <Chart data={trend} x="t" time hours unit="%" dec={1} height={200} yDomain={[4, 16]} bands={[{ y1: 10.6, y2: 12.6, color: '#2f9e5b', opacity: 0.1 }]} refs={[{ y: 11.6, label: 'Target 11.6', color: '#2f9e5b' }]} series={[{ key: 'tsr', name: 'TSR' }]} />
      </Card>
    </div>
    <Tiles items={[{ label: 'Root cause · preheater exit', value: '+18', unit: 'kcal/kg', sub: '404 °C against 370 °C', st: 'bad' }, { label: 'Root cause · secondary air', value: '+6', unit: 'kcal/kg', sub: '1,075 °C against 1,113 °C', st: 'warn' },
      { label: 'Action · kiln speed', value: '3.27 → 3.81', unit: 'rpm', sub: '0.06 rpm every 20 min' }, { label: 'Action · AFR', value: '13.3 → 14.7', unit: 't/h', sub: '0.7 t/h every 20 min' }, { label: 'Value at stake', value: '₹5.4', unit: 'Cr a year', sub: '12 kcal/kg × ₹45 lakh' }]} />
    <Card title="How the AI works" sub="1–3 % lower SHC · 7–22 kcal/kg on a 730 kcal/kg kiln · productivity and C₃S held">
      <div className="ck-how">
        <div><b>Segment</b><span>History is split into productivity bands; the best stable runs in each band become the golden reference.</span></div>
        <div><b>Envelope</b><span>Golden value and limits for each critical variable, bounded by O₂, filling degree, SAT and TAT.</span></div>
        <div><b>Optimise</b><span>A genetic algorithm searches setpoints inside the envelope; ML models score SHC, output and quality.</span></div>
        <div><b>Explain</b><span>SHC loss is computed for every window, its drivers ranked, and each one tied to an operator action.</span></div>
      </div>
    </Card>
  </div>;
}

/* ---------------- 05 · clinker quality every 15 minutes ---------------- */
const CLS = [['good', 'Good clinker', '#2f9e5b'], ['over', 'Over-burnt', '#c2410c'], ['under', 'Under-burnt', '#e8a317'], ['olime', 'Over-limed', '#e5484d'], ['ulime', 'Under-limed', '#7c5cc4'], ['nc', 'Not classified', '#9aa6b2']];
/* 96 windows of the last 24 h: over-limed at the end (LSF drift), under-burnt with the AFR swings, a few others earlier */
const WIN = Array.from({ length: 96 }, (_, i) => (i >= 90 ? 'olime' : [61, 63, 66].includes(i) ? 'under' : [18, 19].includes(i) ? 'over' : i === 40 ? 'ulime' : 'good'));
function ClassStrip() {
  const counts = Object.fromEntries(CLS.map(([k]) => [k, WIN.filter(w => w === k).length]));
  return <div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(96, minmax(0, 1fr))', gap: 1.5, height: 30 }}>
      {WIN.map((w, i) => { const cl = CLS.find(x => x[0] === w); return <div key={i} title={`${24 - i / 4} h ago · ${cl[1]}`} style={{ background: cl[2], opacity: w === 'good' ? 0.55 : 1, borderRadius: 2 }} />; })}
    </div>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)', marginTop: 4 }}><span>24 h ago</span><span>12 h ago</span><span>now</span></div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: 10, fontSize: 12.5 }}>
      {CLS.map(([k, l, col]) => <span key={k}><i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: col, marginRight: 6, verticalAlign: -1 }} />{l} <b style={{ fontVariantNumeric: 'tabular-nums' }}>{counts[k]}</b></span>)}
    </div>
  </div>;
}
function Drivers() {
  const rows = [['LSF 99.4 against 97.5 (over-limed raw mix)', 41, 'bad'], ['AFR ash and swings', 22, 'warn'], ['Coal ash (petcoke lot)', 14], ['Burning zone temperature', 11], ['Kiln feed rate', 7], ['SHC', 5]];
  return <div style={{ display: 'grid', gap: 9 }}>{rows.map(([l, v, st]) => <div key={l} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 140px 40px', gap: 10, alignItems: 'center', fontSize: 12.5 }}>
    <span>{l}</span><span style={{ height: 8, borderRadius: 4, background: 'var(--line)', position: 'relative' }}><span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${v / 45 * 100}%`, borderRadius: 4, background: st === 'bad' ? 'var(--bad)' : st === 'warn' ? 'var(--warn)' : 'var(--brand)' }} /></span>
    <b style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{v} %</b></div>)}</div>;
}
const HowList = ({ items }) => <div style={{ display: 'grid', gap: 10, fontSize: 12.5, lineHeight: 1.45 }}>{items.map(([h, s]) => <div key={h}><b>{h}.</b> <span style={{ color: 'var(--text-2)' }}>{s}</span></div>)}</div>;

const quality = makeBoards({
  'clinker-quality': (now, c) => {
    const n = 192; const end = Math.floor(now / 9e5) * 9e5;
    const data = Array.from({ length: n }, (_, i) => { const t = end - (n - 1 - i) * 9e5; const f = i / (n - 1);
      const p = 43.1 - 0.6 * f + 0.55 * Math.sin(i / 9) + 0.25 * nz(`c3${i}`) - (i > 150 && i < 170 && i % 5 === 0 ? 0.8 : 0);
      return { t, p: +p.toFixed(2), a: i % 8 === 4 ? +(p + 0.18 * nz(`lab${i}`)).toFixed(2) : null, fp: +(1.12 + (i > 168 ? (i - 168) * 0.014 : 0) + 0.05 * nz(`fl${i}`)).toFixed(2), fa: i % 8 === 4 ? +(1.12 + (i > 168 ? (i - 168) * 0.013 : 0) + 0.06 * nz(`fa${i}`)).toFixed(2) : null }; });
    return {
      tiles: [{ label: 'Predicted C₃S · this window', value: '42.5', unit: '%', sub: 'band 41.5–45.5 · every 15 min' }, { label: 'Lab C₃S · 2 h ago', value: '42.4', unit: '%', sub: 'XRF and free lime every 2 h' },
        { label: 'Predicted free lime', value: '1.45', unit: '%', sub: 'limit 1.5 · lab 1.41 %', st: 'warn' }, { label: 'Windows in band · 24 h', value: '84 of 96', unit: '', sub: '87.5 % · target 94 %' }, { label: 'Model error · 30 days', value: '±0.31', unit: '% C₃S', sub: 'mean absolute error' }],
      main: { title: 'Predicted against actual C₃S', sub: '% · prediction every 15 min, lab every 2 h · 48 h', legend: [['Predicted C₃S', 'main', 1], ['Actual (lab)', 'base'], ['Target band 41.5–45.5', 'good']], kind: 'trend', data, unit: '%', dec: 1, yDomain: [40.5, 46], height: 236,
        bands: [{ y1: 41.5, y2: 45.5, color: '#2f9e5b', opacity: 0.08 }], series: [{ key: 'p', name: 'Predicted C₃S' }, { key: 'a', name: 'Actual (lab)', type: 'dots', color: 'base' }] },
      finding: { agent: 'Quality Agent', lines: ['The last 6 windows are over-limed: predicted free lime 1.45 % while C₃S holds 42.5 %. LSF on the cross-belt analyser rose from 97.5 to 99.4 with the new limestone bench.', 'Re-target the raw mix: limestone feeder 74.2 → 73.6 %. The 3 under-burnt windows came with the AFR jumps at 23:48; steady AFR fixes them.'],
        facts: [['LSF', '99.4 · target 97.5', 'bad'], ['Free lime, predicted', '1.45 % · lab 1.41 %', 'warn'], ['Heat on over-burning saved', '5–10 kcal/kg']], actions: ['Approve feeder change', 'Steady AFR'] },
      rows: [
        [{ title: 'Clinker class of each 15-min window', sub: 'last 24 h · 96 windows', kind: 'node', node: <ClassStrip /> }],
        [{ title: 'Free lime · predicted against lab', sub: '% · 48 h', legend: [['Predicted', 'main', 1], ['Lab', 'base']], kind: 'trend', data, unit: '%', dec: 2, yDomain: [0.8, 1.7], refs: [{ y: 1.5, label: 'Max 1.5', color: 'bad' }], series: [{ key: 'fp', name: 'Predicted' }, { key: 'fa', name: 'Lab', type: 'dots', color: 'base' }] },
          { title: 'What drives C₃S now', sub: 'weight of each driver in this window', kind: 'node', node: <Drivers /> }],
        [{ title: 'How the AI works', sub: 'free lime and C₃S every 15 min instead of every 2–4 h', kind: 'node', node: <HowList items={[['Inputs', 'kiln feed chemistry and rate, coal and AFR ash, ash absorption, SHC, BZT and free lime, tracked live'], ['Model, every 15 min', 'chemistry-based C₃S, corrected by ML on coal, AFR and feed rates; the weight of each driver is visible for the RCA'], ['Correct', 're-target the raw mix, compensate fuel ash, adjust the AFR rate or mix, or restore heat input']]} /> },
          { title: 'Since go-live', sub: 'last 3 months against the 3 months before', kind: 'table', head: ['Measure', ['Before', 'n'], ['Now', 'n'], ['Change', 'n']],
            rows: [['C₃S standard deviation, %', '1.42', '1.05', '−26 %'], ['Free lime standard deviation, %', '0.31', '0.22', '−29 %'], ['Windows out of band', '26 %', '12.5 %', '−52 %'], ['Heat on over-burning, kcal/kg', '14', '6', '−8'], ['Lab results per day', '12', '12 + 96 predicted', '']] }]],
    };
  },
});

export default { 'value-map': ValueMap, 'kiln-tsr': KilnTsr, ...quality };
