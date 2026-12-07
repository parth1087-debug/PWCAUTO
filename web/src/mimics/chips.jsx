/* Smart Snacks (Himgiri Snack Foods, Kapurthala): potato chips line flow, fryer and oil, camera wall, potato intake and seasoning cameras, and boards. */
import React from 'react';
import { Mimic, Title, Equip, Val, Pipe, Pump, HX, Tank, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, GOOD, NUM, Panel, LiveTile, EventCard, Para, nf, R } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect, SCENES, Det } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats } from '../shared/analytics/gen.js';

/* ---------------- camera scenes for this plant ---------------- */
const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84';
const scol = s => (s.bad ? C_BAD : s.warn ? C_WARN : C_OK);
/* potatoes on the sorter roller table: greening and bruises */
SCENES.potatoes = s => {
  const tubers = Array.from({ length: 18 }, (_, i) => ({ x: 26 + (i % 6) * 52 + R(`px${i}`) * 10, y: 58 + Math.floor(i / 6) * 40 + R(`py${i}`) * 8, rx: 17 + R(`pr${i}`) * 6, ry: 12 + R(`pq${i}`) * 4 }));
  const bad = s.on ? [4, 11] : [];
  return <g><rect width="320" height="180" fill="#1f2326" />
    {Array.from({ length: 12 }).map((_, i) => <rect key={i} x="0" y={44 + i * 11} width="320" height="6" fill="#2c3237" />)}
    {tubers.map((t, i) => <g key={i}><ellipse cx={t.x} cy={t.y} rx={t.rx} ry={t.ry} fill="#c9a46a" stroke="#8a6d40" strokeWidth="0.8" />
      {bad[0] === i && <ellipse cx={t.x - 4} cy={t.y - 2} rx={t.rx * 0.55} ry={t.ry * 0.5} fill="#7f9a3c" opacity="0.9" />}
      {bad[1] === i && <circle cx={t.x + 3} cy={t.y + 1} r="5" fill="#5e4026" />}</g>)}
    {s.on ? bad.map((b, k) => <Det key={k} x={tubers[b].x - 24} y={tubers[b].y - 17} w={48} h={34} label={k === 0 ? s.det : 'bruise 0.88'} col={k === 0 ? scol(s) : C_WARN} below={k === 1} />)
      : <Det x={6} y={40} w={308} h={130} label={s.det} col={C_OK} below />}</g>;
};
/* chips on the belt after the fryer or the seasoner. o.mode: 'colour' (dark and burnt chips) | 'season' (bare chips) */
SCENES.chips = s => {
  const season = s.o.mode === 'season';
  const ch = Array.from({ length: 44 }, (_, i) => ({ x: 14 + (i % 11) * 28 + R(`cx${i}`) * 10, y: 56 + Math.floor(i / 11) * 28 + R(`cy${i}`) * 8, r: 9 + R(`cr${i}`) * 4, a: R(`ca${i}`) * 180 }));
  const hit = i => s.on && (season ? (i % 11 >= 6 && i % 11 <= 8 && Math.floor(i / 11) <= 2) : (i === 15 || i === 27 || (s.bad && i === 31)));
  return <g><rect width="320" height="180" fill="#2a2e31" /><rect x="0" y="44" width="320" height="122" fill="#3a3f43" />
    {ch.map((c, i) => { const dark = !season && hit(i); const bare = season && hit(i);
      return <g key={i} transform={`rotate(${c.a} ${c.x} ${c.y})`}><ellipse cx={c.x} cy={c.y} rx={c.r} ry={c.r * 0.78} fill={dark ? '#8a5a26' : '#e9c46a'} stroke={dark ? '#5e3a16' : '#c79a3e'} strokeWidth="0.7" />
        {season && !bare && [0, 1, 2, 3, 4].map(k => <circle key={k} cx={c.x - 5 + R(`sd${i}${k}`) * 10} cy={c.y - 4 + R(`se${i}${k}`) * 8} r="1.1" fill="#c2452d" />)}
        {!season && !dark && i % 9 === 0 && <circle cx={c.x + 2} cy={c.y} r="2" fill="#f3dd9a" />}</g>; })}
    {s.on ? (season ? <Det x={176} y={46} w={92} h={86} label={s.det} col={scol(s)} below /> : <Det x={ch[15].x - 16} y={ch[15].y - 16} w={32} h={32} label={s.det} col={scol(s)} below />)
      : <Det x={6} y={46} w={308} h={118} label={s.det} col={C_OK} below />}</g>;
};

/* ---------------- line 2 flow: potato to pack ---------------- */
const LineFlow = makeFlow({ title: 'Chips line 2 · potato store to sealed pack', note: 'PLC, NIR, camera and packer values', h: 720,
  zones: [
    { label: 'Potato store, intake, peel and slice', x: 12, y: 44, w: 916, h: 205, link: 'material', units: [
      { a: 'STR-02', kind: 'silo', label: 'Cold store 2', vals: [['temp', 'Store temp.'], ['co2', 'CO₂']] },
      { a: 'PIN-01', kind: 'screen', label: 'Intake and sorter', vals: [['defects', 'Defects'], ['sugar', 'Reducing sugars']] },
      { a: 'PL-2', kind: 'drum', label: 'Peeler', vals: [['loss', 'Peel loss']] },
      { a: 'SL-2', kind: 'mill', label: 'Slicer', vals: [['thick', 'Thickness'], ['knife', 'Knife hours']] }] },
    { label: 'Fry, de-oil and check', x: 12, y: 259, w: 916, h: 205, link: 'material', units: [
      { a: 'FR-2', kind: 'furnace', label: 'Fryer 2', hot: true, vals: [['oil_in', 'Oil in'], ['ffa', 'Oil FFA']] },
      { a: 'NIR-2', kind: 'machine', label: 'Inline NIR', vals: [['moist', 'Moisture'], ['acryl', 'Acrylamide']] },
      { a: 'VIS-2', kind: 'conveyor', label: 'Colour camera', vals: [['dark', 'Dark chips']] },
      { a: 'SEA-2', kind: 'drum', label: 'Seasoner', vals: [['dose', 'Dose'], ['cover', 'Coverage']] }] },
    { label: 'Pack and check', x: 12, y: 474, w: 916, h: 205, link: 'material', units: [
      { a: 'PK-21', kind: 'packer', label: 'Packer 21', vals: [['oee', 'OEE'], ['o2', 'Residual O₂']] },
      { a: 'PK-22', kind: 'packer', label: 'Packer 22', vals: [['oee', 'OEE'], ['o2', 'Residual O₂']] },
      { a: 'PK-23', kind: 'packer', label: 'Packer 23', vals: [['oee', 'OEE'], ['o2', 'Residual O₂']] },
      { a: 'CW-2', kind: 'machine', label: 'Checkweigher', vals: [['give', 'Give-away'], ['rej', 'Rejects']] }] }],
  side: { title: 'Line 2 now', tiles: [['FR-2', 'ffa', 'Oil FFA', 'action 0.45 %'], ['NIR-2', 'acryl', 'Acrylamide', 'benchmark 750'], ['NIR-2', 'moist', 'Moisture', 'max 2.0 %'], ['PK-22', 'o2', 'Packer 22 O₂', 'max 2 %'], ['CW-2', 'give', 'Give-away', '52 g pack'], ['TFH-2', 'fuel', 'Heater 2 PNG', 'Sm³/h']],
    event: 'NIR-2', eventH: 214, notes: ['Potatoes from cold store 2 have sweetened: watch colour and acrylamide.', 'Oil turnover is slow at 70 % feed: FFA climbs.'] },
});

/* ---------------- fryer 2 and its oil ---------------- */
function FryerView({ c }) {
  const m = useMimic(); const ffa = m.read('FR-2', 'ffa').v ?? 0.3; const acr = m.read('NIR-2', 'acryl').v ?? 600; const on = m.assetState('FR-2') !== 'off';
  const oilCol = `hsl(${42 - Math.min(1, (ffa - 0.2) / 0.4) * 16}, 78%, ${58 - Math.min(1, (ffa - 0.2) / 0.4) * 16}%)`;
  const H = 3600e3, from = c.db.anchor - 72 * H;
  const hf = c.db.history('FR-2', 'ffa', from, c.db.anchor, 'hour').points, ht = c.db.history('FR-2', 'turnover', from, c.db.anchor, 'hour').points, hp = c.db.history('FR-2', 'tpc', from, c.db.anchor, 'hour').points;
  const line = (pts, x, y, w, h, lo, hi) => pts.map((p, i) => `${(x + i / (pts.length - 1) * w).toFixed(1)},${(y + h - (p.v - lo) / (hi - lo) * h).toFixed(1)}`).join(' ');
  const temps = [174, 176, 178, 180, 182, 184]; const pred = t => acr * Math.exp(0.07 * (t - 182)); const mx = pred(186);
  return <g>
    <Title x={16} y={28}>Fryer 2 · oil temperature, oil quality and turnover, NIR after the de-oiler, and what frying temperature does to acrylamide</Title>
    <Panel x={12} y={44} w={860} h={330} title="Fryer 2 and its oil circuit" sub="continuous fryer · 1.3 t/h · heated by thermic fluid from heater 2" />
    {/* slicer chute and slices in */}
    <path d="M40 104 L86 150" style={{ stroke: 'var(--m-edge)', strokeWidth: 10, strokeLinecap: 'round' }} />
    {[0, 1, 2].map(i => <ellipse key={i} cx={50 + i * 14} cy={114 + i * 14} rx="6" ry="3" style={{ fill: '#f1dc9c' }} />)}
    <text x={30} y={96} style={T(10, 600, MUT)}>washed slices</text>
    <Equip a="FR-2" x={70} y={150} w={560} h={96}>
      <rect x={70} y={150} width={560} height={96} rx="10" className="m-body" style={{ fill: 'var(--m-eq-2)' }} />
      <rect x={78} y={170} width={544} height={70} rx="6" style={{ fill: oilCol, opacity: 0.85 }} />
      <rect x={70} y={150} width={560} height={96} rx="10" className="m-edge" style={{ fill: 'none' }} />
      {/* paddles and submerger belt */}
      {[120, 165].map(x => <g key={x} className={on ? 'm-spin' : ''} style={{ transformOrigin: `${x}px 186px`, animationDuration: '4s' }}>{[0, 90].map(a => <rect key={a} x={x - 2} y={168} width="4" height="36" rx="2" transform={`rotate(${a} ${x} 186)`} style={{ fill: '#6b7580' }} />)}</g>)}
      <line x1={210} y1={178} x2={560} y2={178} style={{ stroke: '#5a636c', strokeWidth: 4, strokeDasharray: '10 6' }} />
      {Array.from({ length: 22 }).map((_, i) => <ellipse key={i} cx={200 + i * 17 + R(`fs${i}`) * 6} cy={198 + R(`fy${i}`) * 26} rx="6" ry="2.4" style={{ fill: '#f0d080', opacity: 0.9 }} />)}
    </Equip>
    {/* take-out conveyor and de-oiler */}
    <path d="M610 200 L700 126 L760 126" style={{ stroke: 'var(--m-edge)', strokeWidth: 8, strokeLinecap: 'round', fill: 'none' }} />
    <rect x={740} y={100} width={64} height={40} rx="6" className="m-body" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} />
    <text x={772} y={124} textAnchor="middle" style={T(10, 700)}>NIR</text>
    <text x={772} y={154} textAnchor="middle" style={T(9.5, 400, MUT)}>de-oiler and NIR</text>
    {/* oil temperature profile along the pan */}
    <defs><linearGradient id="fry-t" x1="0" x2="1"><stop offset="0" stopColor="#e5484d" /><stop offset="1" stopColor="#f5a524" /></linearGradient></defs>
    <rect x={78} y={256} width={544} height={6} rx="3" fill="url(#fry-t)" />
    <Val a="FR-2" t="oil_in" x={150} y={98} label="Oil in" w={110} />
    <Val a="FR-2" t="oil_out" x={470} y={98} label="Oil out" w={110} />
    <text x={365} y={121} textAnchor="middle" style={T(10, 400, MUT)}>oil cools as slices dry →</text>
    {/* oil circuit: outlet → fines filter → pump → heat exchanger → inlet */}
    <Pipe d="M622 246 V330 H520" kind="oil" w={5} flow={on} />
    <rect x={470} y={316} width={50} height={28} rx="4" className="m-body" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)' }} /><text x={495} y={334} textAnchor="middle" style={T(9, 700)}>fines</text>
    <Pipe d="M470 330 H392" kind="oil" w={5} flow={on} />
    <Pump x={376} y={330} r={14} on={on} dir={180} />
    <Pipe d="M360 330 H300" kind="oil" w={5} flow={on} />
    <HX x={208} y={313} w={92} h={34} />
    <Pipe d="M208 330 H90 V246" kind="oil" w={5} flow={on} arrow />
    <Pipe d="M236 313 V296 H170 V296" kind="hot" w={4} flow={on} /><Pipe d="M272 313 V300 H300" kind="hot" w={4} flow={on} />
    <text x={200} y={288} style={T(9.5, 400, MUT)}>thermic fluid from heater 2</text>
    <Val a="TFH-2" t="out" x={712} y={180} label="Fluid out, heater 2" w={146} />
    <Val a="FR-2" t="turnover" x={712} y={222} label="Oil turnover" w={146} />
    <g><Tank x={548} y={276} w={34} h={44} level={0.58} /><Pipe d="M565 320 V326" kind="oil" w={3} /><text x={565} y={268} textAnchor="middle" style={T(9.5, 400, MUT)}>fresh oil top-up</text></g>
    <Val a="FR-2" t="tpc" x={712} y={300} label="Polar compounds" w={146} />

    {/* oil quality trend */}
    <Panel x={12} y={384} w={560} h={190} title="Oil FFA and polar compounds" sub="72 h · lab and inline probe" />
    {(() => { const x = 56, y = 424, w = 500, h = 126;
      return <g>
        {[0.2, 0.3, 0.4, 0.5, 0.6].map(v => <g key={v}><line x1={x} x2={x + w} y1={y + h - (v - 0.15) / 0.5 * h} y2={y + h - (v - 0.15) / 0.5 * h} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} /><text x={x - 6} y={y + h - (v - 0.15) / 0.5 * h + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v.toFixed(1)}</text></g>)}
        <line x1={x} x2={x + w} y1={y + h - 0.3 / 0.5 * h} y2={y + h - 0.3 / 0.5 * h} style={{ stroke: WARN, strokeDasharray: '4 3' }} /><text x={x + 4} y={y + h - 0.3 / 0.5 * h - 4} style={T(9, 600, WARN)}>action 0.45 %</text>
        <line x1={x} x2={x + w} y1={y + h - 0.45 / 0.5 * h} y2={y + h - 0.45 / 0.5 * h} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={x + 4} y={y + h - 0.45 / 0.5 * h - 4} style={T(9, 600, BAD)}>discard 0.6 %</text>
        <polyline points={line(hf, x, y, w, h, 0.15, 0.65)} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
        <polyline points={line(hp, x, y, w, h, 5, 30)} style={{ fill: 'none', stroke: '#9aa6b5', strokeWidth: 1.5, strokeDasharray: '5 3' }} />
        <text x={x} y={y + h + 16} style={T(9.5, 400, MUT)}>72 h ago</text><text x={x + w} y={y + h + 16} textAnchor="end" style={T(9.5, 400, MUT)}>now</text>
        <text x={x + 120} y={y + h + 16} style={T(9.5, 600, 'var(--brand)')}>— FFA, %</text><text x={x + 210} y={y + h + 16} style={T(9.5, 600, '#9aa6b5')}>- - polar compounds, 5–30 %</text>
      </g>; })()}
    <Panel x={580} y={384} w={292} h={190} title="Oil turnover time" sub="h · 72 h · normal 7 h" />
    {(() => { const x = 610, y = 424, w = 246, h = 126;
      return <g><line x1={x} x2={x + w} y1={y + h - (10 - 5) / 8 * h} y2={y + h - (10 - 5) / 8 * h} style={{ stroke: WARN, strokeDasharray: '4 3' }} /><text x={x + 4} y={y + h - 5 / 8 * h - 4} style={T(9, 600, WARN)}>keep below 10 h</text>
        <polyline points={line(ht, x, y, w, h, 5, 13)} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
        {[6, 8, 10, 12].map(v => <text key={v} x={x - 6} y={y + h - (v - 5) / 8 * h + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v}</text>)}
        <text x={x} y={y + h + 16} style={T(9.5, 400, MUT)}>feed cut to 70 % 60 h ago</text></g>; })()}

    {/* acrylamide against frying temperature */}
    <Panel x={12} y={584} w={860} h={162} title="Predicted acrylamide against fryer inlet temperature" sub="ppb · this potato lot · moisture held at 1.6 % by dwell" />
    {temps.map((t, i) => { const v = pred(t); const x = 60 + i * 132; const bh = v / mx * 84; const now = t === 182, rec = t === 178;
      return <g key={t}><rect x={x} y={724 - bh} width={70} height={bh} rx="3" style={{ fill: v > 750 ? BAD : v > 650 ? WARN : rec ? GOOD : 'var(--brand)', opacity: now || rec ? 1 : 0.55 }} />
        <text x={x + 35} y={718 - bh} textAnchor="middle" style={{ ...T(10.5, 700), ...NUM }}>{nf(v, 0)}</text>
        <text x={x + 35} y={740} textAnchor="middle" style={T(10, now || rec ? 700 : 400, now ? 'var(--m-text)' : rec ? GOOD : MUT)}>{t} °C{now ? ' · now' : rec ? ' · advised' : ''}</text></g>; })}

    <Panel x={884} y={44} w={384} h={196} title="Oil now" />
    {[['FR-2', 'ffa', 'FFA', 'action 0.45 %'], ['FR-2', 'tpc', 'Polar compounds', 'action 24 %'], ['FR-2', 'turnover', 'Turnover', 'keep below 10 h'], ['FR-2', 'oil_in', 'Oil in', 'set 182 °C']].map(([a, t, l, s], i) =>
      <LiveTile key={t} a={a} t={t} x={896 + (i % 2) * 182} y={70 + Math.floor(i / 2) * 82} w={174} h={72} label={l} sub={s} />)}
    <EventCard c={c} a="FR-2" x={884} y={250} w={384} h={260} n={54} />
    <Panel x={884} y={520} w={384} h={226} title="NIR after the de-oiler" sub="every 10 s" />
    {[['NIR-2', 'moist', 'Moisture', 'max 2.0 %'], ['NIR-2', 'oil', 'Oil content', 'max 36 %'], ['NIR-2', 'acryl', 'Acrylamide', 'benchmark 750'], ['NIR-2', 'colour', 'Colour', 'min L 58']].map(([a, t, l, s], i) =>
      <LiveTile key={t} a={a} t={t} x={896 + (i % 2) * 182} y={560 + Math.floor(i / 2) * 88} w={174} h={78} label={l} sub={s} />)}
  </g>;
}
const Fryer = ({ c }) => <Mimic c={c} w={1280} h={760} note="fryer PLC, lab FFA and polar compounds, inline NIR"><FryerView c={c} /></Mimic>;

/* ---------------- vision ---------------- */
const ChipsVision = makeWall({ title: 'Line cameras · potatoes, chip colour, seasoning, pack seal, date code and hygiene',
  cams: [
    { id: 'CAM-SORT', a: 'PIN-01', t: 'defects', scene: 'potatoes', title: 'Potato sorter', loc: 'Intake · roller table before the peeler', good: 'Tubers OK', bad: 'Greening', det: ['green 0.91', 'tubers ok 0.97'], status: 'Defective tubers {v} % · Hoshiarpur lots' },
    { id: 'CAM-CLR2', a: 'VIS-2', t: 'dark', scene: 'chips', o: { mode: 'colour' }, title: 'Chip colour · line 2', loc: 'After the de-oiler · air-jet sorter', good: 'Colour OK', bad: 'Dark chips', det: ['dark chip 0.93', 'colour ok 0.96'], status: 'Dark and burnt chips {v} % · limit 3 %' },
    { id: 'CAM-SEA1', a: 'SEA-1', t: 'cover', scene: 'chips', o: { mode: 'season' }, title: 'Seasoning coverage · line 1', loc: 'Seasoner outfeed', good: 'Even', bad: 'Bare chips', det: ['bare chips 0.89', 'even 0.95'], status: 'Coverage {v} % · min 85 %' },
    { id: 'CAM-SEAL', a: 'PK-12', t: 'seal', scene: 'parts', o: { shape: 'bag', colour: '#e9c23a', mark: '52 g' }, title: 'Pack seal · packer 12', loc: 'Packer 12 discharge', good: 'Seal OK', bad: 'Seal defect', det: ['product in seal 0.9', 'seal ok 0.98'], status: 'Seal rejects {v} %' },
    { id: 'CAM-OCR', a: 'CW-1', t: 'rej', scene: 'label', o: { text: 'BEST BEFORE 06/2027', line2: 'BATCH K2-1207 · MRP ₹20' }, title: 'Date code and MRP', loc: 'Line 1 after the checkweigher', good: 'Code OK', bad: 'Code unreadable', det: ['unreadable 0.9', 'code ok 0.99'], status: 'Every pack read · checkweigher rejects {v} %' },
    { id: 'CAM-HYG', scene: 'ppe', title: 'Hygiene · packing hall', loc: 'High-care zone entry', good: 'Hairnet and gloves', bad: 'No hairnet', det: ['no hairnet 0.9', 'hairnet ok 0.95'], status: 'Hairnet, gloves and mask on everyone entering' },
  ] });
const IntakeCamera = makeInspect({ title: 'Potato intake camera · every tuber on the roller table graded before peeling',
  cam: { id: 'CAM-SORT', a: 'PIN-01', t: 'defects', scene: 'potatoes', title: 'Potato sorter', loc: 'Intake · roller table before the peeler', good: 'Tubers OK', bad: 'Greening and bruises', det: ['green 0.91', 'tubers ok 0.97'] },
  tiles: [['PIN-01', 'defects', 'Defective tubers', 'contract 4 %'], ['PIN-01', 'tph', 'Potato feed', 't/h'], ['PIN-01', 'solids', 'Solids', 'min 20 %'], ['PIN-01', 'sugar', 'Reducing sugars', 'max 0.25 %']],
  defects: [['Greening', 182, 120], ['Impact bruise', 98], ['Soft rot', 21], ['Cuts and cracks', 34], ['Hollow heart (X-ray)', 6], ['Stones and clods', 12]],
  decision: ['Accept the lot', 'Accept with deduction · raise a claim'],
  stats: [['Lots today', ['14', '', 'two from Hoshiarpur']], ['Tubers graded', ['2.1', 'lakh', 'this shift']], ['Rejected', ['5.6', '%', 'normal 3.2 %', 'warn']], ['Claim value', ['₹1.9', 'lakh', '2 lots']], ['Peel loss line 1', ['4.3', '%', 'normal 3.8 %', 'warn']]],
  how: ['A colour camera over the roller table sees each tuber turn through 360° as it rolls.', 'The model classes green skin, bruises, rot, cuts and clods; an ejector removes the bad ones.', 'Defect share by weight is kept per truck and lot and joined with the lab solids and sugars.', 'Above 4 % the agent drafts the supplier claim with the images.'],
  event: 'PIN-01' });
const SeasoningCamera = makeInspect({ title: 'Seasoning coverage camera · line 1 seasoner outfeed',
  cam: { id: 'CAM-SEA1', a: 'SEA-1', t: 'cover', scene: 'chips', o: { mode: 'season' }, title: 'Seasoning coverage · line 1', loc: 'Seasoner outfeed', good: 'Even coverage', bad: 'Bare chips in bursts', det: ['bare chips 0.89', 'even 0.95'] },
  tiles: [['SEA-1', 'cover', 'Coverage', 'min 85 %'], ['SEA-1', 'dose', 'Dose', 'set 7.0 %'], ['SEA-1', 'salt', 'Salt (lab)', '1.3–1.9 %'], ['SEA-2', 'cover', 'Line 2 coverage', 'masala']],
  defTitle: 'What the camera counts', defSub: 'chips per minute · now',
  defects: [['Bare chips', 410, 250], ['Over-seasoned', 64], ['Clumped seasoning', 38], ['Broken chips', 120], ['Folded chips', 52]],
  decision: ['Coverage even · run', 'Feed pulsing · fix the hopper'],
  stats: [['Coverage', ['86', '%', 'normal 93 %', 'warn']], ['Auger load swing', ['±18', '%', 'normal ±5 %', 'warn']], ['Room humidity', ['68', '%', 'keep below 55 %', 'warn']], ['Seasoning use', ['7.0', '%', 'on target']], ['Chips seen', ['3,900', '/min', 'line 1']]],
  how: ['A camera above the outfeed belt sees every chip after the tumble drum.', 'The model measures the seasoned area of each chip and counts bare, clumped and over-seasoned chips.', 'Bursts of bare chips are matched with the auger load to find a pulsing feed.', 'Coverage is kept per flavour and shift for the quality record.'],
  event: 'SEA-1' });

/* ---------------- boards ---------------- */
const PACKERS = ['PK-11', 'PK-12', 'PK-13', 'PK-21', 'PK-22', 'PK-23'];
const boards = makeBoards({
  'yield-oil': now => ({
    tiles: [{ label: 'Chips per tonne of potato', value: '246', unit: 'kg/t', sub: 'target 252' }, { label: 'Oil content', value: '33.9', unit: '%', sub: 'target 33.0' }, { label: 'Peel loss line 1', value: '4.3', unit: '%', sub: 'normal 3.8', st: 'warn' }, { label: 'Moisture line 1', value: '1.96', unit: '%', sub: 'max 2.0', st: 'warn' }, { label: 'Chips today', value: '58.4', unit: 't', sub: 'plan 62' }],
    main: { title: 'Chips per tonne of potato', sub: 'kg/t · 30 days · both lines', legend: [['Line 1', 'main', 1], ['Line 2', 'soft', 1]], series: [{ key: 'a', name: 'Line 1' }, { key: 'b', name: 'Line 2', color: 'soft' }], kind: 'trend', hours: false, data: days(now, 30, { a: { base: 241, drift: 6, noise: 1.5, dec: 0 }, b: { base: 238, drift: 9, noise: 1.8, dec: 0 } }, 'yld'), unit: 'kg/t', dec: 0, yDomain: [228, 256], refs: [{ y: 252, label: 'Target 252', color: 'good' }] },
    finding: { agent: 'Fryer & Oil Agent', lines: ['Line 1 lost 3 kg/t today: bruised Hoshiarpur potatoes raise peel loss, and thick slices from worn knives leave the fryer wetter.', 'Change the slicer head at the next potato gap and run the bruised lots with the sorter on strict.'], facts: [['Peel loss', '4.3 % · normal 3.8 %', 'warn'], ['Slice thickness', '1.55 mm · max 1.52', 'bad'], ['Oil content', '33.9 % · was 35.2 %'], ['Worth', '≈ ₹2.1 crore a year from yield']], actions: ['Change slicer head', 'Sorter on strict'] },
    rows: [[
      { title: 'Where a tonne of potato goes', sub: 'kg · today', kind: 'rows', data: cats(['Water evaporated', 'Chips (with oil)', 'Peel and trim', 'Starch washed out', 'Rejected tubers', 'Broken chips and fines'], [598, 246, 43, 38, 56, 19]), unit: 'kg', dec: 0 },
      { title: 'Oil content by week', sub: '% · NIR', kind: 'chart', data: cats(['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'], [35.1, 34.8, 34.6, 34.3, 34.2, 34.0, 33.9, 33.9]), unit: '%', dec: 1, yDomain: [32, 36], refs: [{ y: 33, label: 'Target 33', color: 'good' }] },
      { title: 'Slice thickness · line 1', sub: 'mm · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 1.42, noise: 0.005, ramp: [0.4, 0.13], dec: 3 } }, 'slt'), unit: 'mm', dec: 2, yDomain: [1.3, 1.6], refs: [{ y: 1.52, label: 'Max 1.52', color: 'bad' }, { y: 1.32, label: 'Min 1.32', color: 'bad' }] }]],
  }),
  'acrylamide': now => ({
    tiles: [{ label: 'Line 2 predicted', value: '690', unit: 'ppb', sub: 'benchmark 750', st: 'warn' }, { label: 'Line 1 predicted', value: '430', unit: 'ppb', sub: 'store 1 potatoes' }, { label: 'Store 2 sugars', value: '0.24', unit: '%', sub: 'normal 0.12', st: 'warn' }, { label: 'Store 2 temperature', value: '6.3', unit: '°C', sub: 'hold at 8–9', st: 'warn' }, { label: 'Monthly mean', value: '450', unit: 'ppb', sub: 'target 400' }],
    main: { title: 'Predicted acrylamide · line 2', sub: 'ppb · 48 h · NIR model, LC-MS samples as dots', kind: 'trend', data: hours(now, 48, { v: { base: 420, noise: 8, ramp: [0.38, 270], dec: 0 } }, 'acr'), unit: 'ppb', dec: 0, yDomain: [300, 800], refs: [{ y: 750, label: 'EU benchmark 750', color: 'bad' }, { y: 650, label: 'Act at 650', color: 'warn' }] },
    finding: { agent: 'Quality & Food Safety Agent', lines: ['Cold store 2 ran at 6.3 °C for nine days: its potatoes have cold-sweetened to 0.24 % reducing sugars, brown faster and form more acrylamide.', 'Fry these lots at 178 °C with blanching at 70 °C and blend 1:2 with store 1; recondition store 2 at 8.5 °C for 10 days.'], facts: [['Line 2 now', '690 ppb', 'warn'], ['At 178 °C', '≈ 520 ppb'], ['Colour', 'L 59 · was 64', 'warn'], ['LC-MS today', '664 ppb · 1 sample']], actions: ['Approve fryer and blancher change', 'Recondition store 2'] },
    rows: [[
      { title: 'Acrylamide against reducing sugars', sub: 'ppb · lots of the last 90 days', kind: 'chart', data: cats(['0.08', '0.10', '0.12', '0.14', '0.16', '0.18', '0.20', '0.22', '0.24'], [330, 370, 420, 470, 520, 575, 625, 660, 690]).map(d => ({ ...d, st: d.v > 650 ? 'warn' : undefined })), colorBy: true, unit: 'ppb', dec: 0 },
      { title: 'Store temperatures', sub: '°C · 14 days', legend: [['Store 1', 'main', 1], ['Store 2', 'warn', 1]], series: [{ key: 'a', name: 'Store 1' }, { key: 'b', name: 'Store 2', color: 'warn' }], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 8.1, noise: 0.08, dec: 1 }, b: { base: 8.0, noise: 0.08, step: [0.35, -1.7], dec: 1 } }, 'sto'), unit: '°C', dec: 1, yDomain: [5, 10], refs: [{ y: 8, label: 'Hold at 8 or above', color: 'good' }] },
      { title: 'Monthly mean acrylamide', sub: 'ppb · LC-MS', kind: 'chart', data: months(now, { v: { base: 610, drift: -160, noise: 12, dec: 0 } }, 'acm'), unit: 'ppb', dec: 0, refs: [{ y: 750, label: 'Benchmark 750', color: 'bad' }] }]],
  }),
  'packing-board': now => ({
    tiles: [{ label: 'Packing OEE', value: '80', unit: '%', sub: 'target 85' }, { label: 'Packer 22 O₂', value: '2.8', unit: '%', sub: 'limit 2 %', st: 'bad' }, { label: 'Line 2 give-away', value: '1.85', unit: 'g', sub: 'on 52 g · limit 2', st: 'warn' }, { label: 'Packs on hold', value: '14,000', unit: '', sub: 'packer 22', st: 'warn' }, { label: 'Packs today', value: '11.2', unit: 'lakh', sub: 'plan 12.0' }],
    main: { title: 'Residual oxygen by packer', sub: '% · 12 h', legend: [['Packer 21', 'base', 1], ['Packer 22', 'bad', 1], ['Packer 23', 'soft', 1]], series: [{ key: 'a', name: 'Packer 21', color: 'base' }, { key: 'b', name: 'Packer 22', color: 'bad' }, { key: 'c', name: 'Packer 23', color: 'soft' }], kind: 'trend', data: hours(now, 12, { a: { base: 1.15, noise: 0.05, dec: 2 }, b: { base: 1.2, noise: 0.05, ramp: [0.58, 1.6], dec: 2 }, c: { base: 1.25, noise: 0.05, dec: 2 } }, 'o2p'), unit: '%', dec: 1, yDomain: [0.5, 3.5], refs: [{ y: 2, label: 'Limit 2 %', color: 'bad' }] },
    finding: { agent: 'Packing Line Agent', lines: ['Packer 22’s nitrogen lance is part blocked with seasoning dust and the regulator was turned down at the last changeover; packs since 06:40 are on hold.', 'Clean the lance and set 1.2 bar; release when 30 packs in a row read below 2 %. Line 2 give-away comes from buckets 7 and 12 sticking on masala.'], facts: [['Packer 22 O₂', '2.8 %', 'bad'], ['Shelf life at 2.8 %', '≈ 3.5 months'], ['N₂ flow to packer 22', '−18 %', 'warn'], ['Give-away cost', '≈ ₹1.1 lakh a day']], actions: ['Hold and clean the lance', 'Clean weigher buckets'] },
    rows: [[
      { title: 'OEE by packer', sub: '% · this shift', kind: 'chart', data: cats(PACKERS, [84, 83, 79, 81, 66, 80]).map(d => ({ ...d, st: d.v < 70 ? 'bad' : d.v < 78 ? 'warn' : undefined })), colorBy: true, unit: '%', dec: 0, refs: [{ y: 85, label: 'Target 85', color: 'good' }] },
      { title: 'Give-away by weigher bucket · packer 21', sub: 'g per pick above target', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'], [0.6, 0.7, 0.6, 0.8, 0.7, 0.6, 2.9, 0.7, 0.6, 0.7, 0.8, 2.6, 0.6, 0.7]).map(d => ({ ...d, st: d.v > 2 ? 'warn' : undefined })), colorBy: true, unit: 'g', dec: 1 },
      { title: 'OEE losses', sub: 'points · all packers · this shift', kind: 'rows', data: cats(['Micro-stops (film, jams)', 'Flavour changeovers', 'Seal and O₂ rejects', 'Film splice', 'Waiting for chips', 'Slow running'], [6.2, 4.1, 2.4, 2.0, 1.8, 1.5]), unit: 'points', dec: 1 }]],
  }),
  'utilities-board': now => ({
    tiles: [{ label: 'PNG per tonne', value: '158', unit: 'Sm³/t', sub: 'target 150' }, { label: 'Heater 1 efficiency', value: '80.4', unit: '%', sub: 'heater 2 at 84', st: 'warn' }, { label: 'Heater 1 stack O₂', value: '5.0', unit: '%', sub: 'tune to 3', st: 'warn' }, { label: 'Power per kg', value: '0.98', unit: 'kWh/kg', sub: 'target 0.92' }, { label: 'Nitrogen per pack', value: '0.21', unit: 'L', sub: 'purity 99.6 %' }],
    main: { title: 'PNG per tonne of chips by line', sub: 'Sm³/t · 14 days', legend: [['Line 1 · heater 1', 'warn', 1], ['Line 2 · heater 2', 'main', 1]], series: [{ key: 'a', name: 'Line 1', color: 'warn' }, { key: 'b', name: 'Line 2' }], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 152, noise: 1.2, ramp: [0.7, 14], dec: 0 }, b: { base: 153, noise: 2.4, dec: 0 } }, 'png'), unit: 'Sm³/t', dec: 0, yDomain: [140, 172], refs: [{ y: 150, label: 'Target 150', color: 'good' }] },
    finding: { agent: 'Energy & Utilities Agent', lines: ['The air damper linkage on heater 1 slipped after the burner service: stack O₂ is 5 % and heat goes up the stack.', 'Re-set the linkage and tune to 3 % O₂ at the sanitation stop; that saves about ₹21,000 a day.'], facts: [['Stack O₂', '5.0 % · heater 2 at 3.1 %', 'warn'], ['Stack temperature', '+14 °C'], ['Extra PNG', '≈ 640 Sm³ a day'], ['CO after tune', 'keep below 50 ppm']], actions: ['Tune heater 1', 'Check CO'] },
    rows: [[
      { title: 'Energy per kg by use', sub: 'kWh/kg · power only', kind: 'rows', data: cats(['Packing hall', 'Peeling, slicing, conveying', 'Nitrogen and air', 'Cold stores', 'Fryer pumps and blowers', 'Lighting and HVAC'], [0.24, 0.21, 0.19, 0.13, 0.16, 0.05]), unit: 'kWh/kg', dec: 2 },
      { title: 'Nitrogen use by packer', sub: 'Nm³/h · now', kind: 'chart', data: cats(PACKERS, [19.6, 19.8, 21.2, 19.4, 16.1, 21.0]).map(d => ({ ...d, st: d.v < 17 ? 'warn' : undefined })), colorBy: true, unit: 'Nm³/h', dec: 1 },
      { title: 'Power per kg by month', sub: 'kWh/kg', kind: 'chart', data: months(now, { v: { base: 1.12, drift: -0.14, noise: 0.01, dec: 2 } }, 'kwk'), unit: 'kWh/kg', dec: 2, yDomain: [0.8, 1.2] }]],
  }),
});

export default { 'pc-line': LineFlow, fryer: Fryer, 'chips-vision': ChipsVision, 'intake-camera': IntakeCamera, 'seasoning-camera': SeasoningCamera, ...boards };
