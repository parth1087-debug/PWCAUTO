/* Conductors and cables: the two extrusion screens.
   CableExtrusion  one insulation or sheath line (line selector) with the give-away bar: actual thickness against nominal and the standard minimum
   CcvLine         catenary continuous vulcanisation line for MV XLPE cores: triple head, curing zones, cooling, drums and their cure result */
import React, { useState } from 'react';
import { Mimic, Equip, Val, Pipe, Lbl, Title, Zone, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Btn, Chip, Tile, LiveTile, TVal, EventCard, nf, clamp, Camera, Roll, DrumSide } from './cables-ui.jsx';
import { EXT_LINES, giveaway, CCV_DRUMS } from '../shared/analytics/cables.js';

const inr = v => '₹' + Math.round(v).toLocaleString('en-IN');
const lineNow = (m, l) => { const ga = m.read(l.id, 'giveaway'), ecc = l.kind === 'sheath' ? { v: null } : m.read(l.id, 'eccentricity'), sp = m.read(l.id, 'line_speed'); return { ga, sp, g: giveaway(l, ga.v ?? l.target, ecc.v, sp.v) }; };

/* ======================= 3. extrusion line and give-away ======================= */
/** Extruder with hopper, heated barrel, drive and crosshead. The cable runs through the crosshead at y = cy. */
function Extruder({ x, cy }) {
  const by = cy - 62;
  return <g className="m-shape on">
    <rect x={x} y={by - 4} width={30} height={32} rx="3" className="m-body" /><rect x={x} y={by - 4} width={30} height={32} rx="3" className="m-edge" /><text x={x + 15} y={by + 16} textAnchor="middle" className="m-glyph" style={{ fontSize: 11, fontWeight: 700, stroke: 'none', fill: 'var(--m-text)' }}>M</text>
    <rect x={x + 30} y={by} width={146} height={24} fill="url(#m-metal)" /><rect x={x + 30} y={by} width={146} height={24} className="m-edge" />
    {[0, 1, 2, 3, 4].map(i => <rect key={i} x={x + 62 + i * 22} y={by + 3} width={17} height={18} rx="2" fill="url(#m-hot)" opacity="0.7" />)}
    <path d={`M${x + 34} ${by - 30} h30 l-8 30 h-14 z`} className="m-body" /><path d={`M${x + 34} ${by - 30} h30 l-8 30 h-14 z`} className="m-edge" />
    <rect x={x + 172} y={by - 6} width={40} height={90} rx="4" fill="url(#m-metal)" /><rect x={x + 172} y={by - 6} width={40} height={90} rx="4" className="m-edge" />
    <path d={`M${x + 212} ${cy - 10} l14 6 v8 l-14 6 z`} className="m-body" /><path d={`M${x + 212} ${cy - 10} l14 6 v8 l-14 6 z`} className="m-edge" />
  </g>;
}
function LineDrawing({ l }) {
  const cy = 190, ins = l.kind === 'insulation';
  return <g>
    <DrumSide cx={66} cy={cy - 4} r={34} fill={0.45} /><Lbl x={66} y={248} size={10.5} anchor="middle" bold>Pay-off</Lbl>
    <line x1={100} y1={cy} x2={462} y2={cy} style={{ stroke: ins ? '#b87333' : 'var(--m-edge)', strokeWidth: ins ? 3 : 6 }} />
    <g className="m-shape on"><rect x={140} y={cy - 16} width={62} height={32} rx="4" className="m-body" /><rect x={140} y={cy - 16} width={62} height={32} rx="4" className="m-edge" />{ins && [0, 1, 2].map(i => <path key={i} d={`M${152 + i * 18} ${cy - 10} q6 5 0 10 q-6 5 0 10`} className="m-glyph" style={{ stroke: '#ef7b2a' }} />)}</g>
    <Lbl x={171} y={248} size={10.5} anchor="middle" bold>{ins ? 'Preheater' : 'Tape and powder'}</Lbl>
    <Equip a={l.id} x={236} y={104} w={226} h={98} noId><Extruder x={236} cy={cy} /></Equip>
    <Lbl x={330} y={248} size={10.5} anchor="middle" bold>{l.id} · extruder and crosshead</Lbl><Lbl x={330} y={262} size={9.5} anchor="middle" muted>{l.compound}</Lbl>
    <Lbl x={306} y={116} size={9.5} muted>Compound hopper and dryer</Lbl>
    <line x1={462} y1={cy} x2={1150} y2={cy} style={{ stroke: 'var(--m-text)', strokeWidth: ins ? 6 : 10, opacity: 0.85 }} />
    <g className="m-shape on"><path d={`M500 ${cy - 16} V${cy + 20} H800 V${cy - 16}`} className="m-body" /><rect x={501} y={cy - 9} width={298} height={28} fill="url(#m-liquid)" opacity="0.55" /><path d={`M500 ${cy - 16} V${cy + 20} H800 V${cy - 16}`} className="m-edge" />
      <line x1={500} y1={cy} x2={800} y2={cy} style={{ stroke: 'var(--m-text)', strokeWidth: ins ? 6 : 10, opacity: 0.85 }} /></g>
    <Pipe pts={[[560, 234], [560, cy + 20]]} kind="cw" w={3} /><Pipe pts={[[740, cy + 20], [740, 234]]} kind="cw" w={3} />
    <Lbl x={650} y={248} size={10.5} anchor="middle" bold>Cooling trough</Lbl>
    <g className="m-shape on"><rect x={832} y={cy - 24} width={36} height={48} rx="4" className="m-body" /><rect x={832} y={cy - 24} width={36} height={48} rx="4" className="m-edge" /><circle cx={850} cy={cy} r="9" style={{ fill: 'var(--bg)' }} /><circle cx={850} cy={cy} r="9" className="m-edge" /><circle cx={850} cy={cy} r={ins ? 3 : 5} style={{ fill: 'var(--m-text)' }} /></g>
    <Lbl x={850} y={248} size={10.5} anchor="middle" bold>{ins ? 'X-ray gauge' : 'Laser gauge'}</Lbl><Lbl x={850} y={262} size={9.5} anchor="middle" muted>{ins ? 'thickness, eccentricity' : 'overall diameter'}</Lbl>
    {ins ? <g><g className="m-shape on"><rect x={916} y={cy - 20} width={50} height={40} rx="4" className="m-body" /><rect x={916} y={cy - 20} width={50} height={40} rx="4" className="m-edge" />{[0, 1, 2, 3, 4].map(i => <line key={i} x1={924 + i * 8.5} y1={cy - 16} x2={924 + i * 8.5} y2={cy - 4} className="m-glyph" style={{ strokeDasharray: '2 2' }} />)}</g>
      <Lbl x={941} y={248} size={10.5} anchor="middle" bold>Spark tester</Lbl></g>
      : <g><Camera x={920} y={cy - 40} /><Camera x={950} y={cy + 28} /><Lbl x={944} y={248} size={10.5} anchor="middle" bold>CSV-01 cameras</Lbl><Lbl x={944} y={262} size={9.5} anchor="middle" muted>surface and print</Lbl></g>}
    <g className="m-shape on"><Roll x={1030} y={cy - 22} r={20} dur={3} /><Roll x={1030} y={cy + 18} r={14} dur={2} /></g><Lbl x={1030} y={248} size={10.5} anchor="middle" bold>Capstan</Lbl>
    <DrumSide cx={1190} cy={cy - 6} r={40} fill={0.7} /><Lbl x={1190} y={248} size={10.5} anchor="middle" bold>Take-up drum</Lbl><Lbl x={1190} y={262} size={9.5} anchor="middle" muted>{l.order}</Lbl>
  </g>;
}
const VALS = {
  insulation: [['line_speed', 'Line speed', 0], ['screw_speed', 'Screw speed', 1], ['melt_pressure', 'Melt pressure', 0], ['giveaway', 'Give-away above nominal', 1], ['eccentricity', 'Eccentricity', 1], ['spark_faults', 'Spark faults per 100 km', 1], ['compound_moisture', 'Compound moisture', 0], ['trough_temp', 'Trough water', 1]],
  sheath: [['line_speed', 'Line speed', 1], ['screw_speed', 'Screw speed', 1], ['melt_pressure', 'Melt pressure', 0], ['melt_temp', 'Melt temperature', 0], ['dia_dev', 'Diameter above nominal', 2], ['giveaway', 'Give-away above nominal', 1], ['surface_defects', 'Surface defects per km', 1]],
};

/** The give-away bar: thickness scale with the standard minimum, nominal, plant target, actual average and thinnest point. */
function GiveBar({ l, g, st, x, y, w }) {
  const top = Math.max(g.avg, g.tgt), span = top - l.min; const lo = l.min - span * 0.12, hi = top + span * 0.14;
  const X = v => x + w * clamp((v - lo) / (hi - lo), 0, 1); const over = g.avg > g.tgt;
  const tick = (v, up, row, label, col, bold) => { const ty = up ? y - 12 - row * 15 : y + 40 + row * 15; const xx = X(v); const anchor = xx > x + w - 70 ? 'end' : xx < x + 70 ? 'start' : 'middle';
    return <g><line x1={xx} y1={up ? ty + 4 : y - 4} x2={xx} y2={up ? y + 26 : ty - 11} style={{ stroke: col, strokeWidth: bold ? 2 : 1.2 }} /><text x={xx} y={ty} textAnchor={anchor} style={{ ...T(10.5, bold ? 700 : 500, col), ...NUM }}>{label}</text></g>; };
  return <g>
    <rect x={x} y={y} width={w} height={22} rx="4" style={{ fill: 'var(--m-eq-2)' }} />
    <rect x={x} y={y} width={X(l.min) - x} height={22} rx="4" style={{ fill: BAD, opacity: 0.3 }} />
    <rect x={X(l.nominal)} y={y} width={X(g.tgt) - X(l.nominal)} height={22} style={{ fill: GOOD, opacity: 0.45 }} />
    {over && <rect x={X(g.tgt)} y={y} width={X(g.avg) - X(g.tgt)} height={22} style={{ fill: st === 'good' ? WARN : st === 'warn' ? WARN : BAD, opacity: 0.85 }} />}
    {over && X(g.avg) - X(g.tgt) > 62 && <text x={(X(g.avg) + X(g.tgt)) / 2} y={y + 15} textAnchor="middle" style={T(10, 700, '#1a1a1a')}>give-away</text>}
    {tick(l.min, true, 0, `Standard minimum ${nf(l.min, 2)} mm`, BAD)}
    {tick(l.nominal, true, 1, `Nominal ${nf(l.nominal, 2)} mm`, 'var(--m-text)')}
    {tick(g.tgt, true, 0, `Plant target ${nf(g.tgt, 2)} mm`, GOOD)}
    {tick(g.thin, false, 0, `Thinnest point now ${nf(g.thin, 2)} mm`, 'var(--m-text)', true)}
    {tick(g.avg, false, 1, `Average now ${nf(g.avg, 2)} mm`, over ? WARN_T : 'var(--m-text)', true)}
  </g>;
}
/** Cross-section of the cable with the layer of this line. */
function CrossSection({ l, g, cx, cy }) {
  const r0 = l.kind === 'sheath' ? 46 : 34, t = l.kind === 'sheath' ? 12 : 16; const off = l.kind === 'sheath' ? 2.5 : 3.5;
  return <g><circle cx={cx + off} cy={cy} r={r0 + t} style={{ fill: l.kind === 'sheath' ? '#2b2f36' : '#e9e2d0', stroke: 'var(--m-edge)', strokeWidth: 1 }} />
    <circle cx={cx} cy={cy} r={r0} style={{ fill: l.kind === 'sheath' ? 'var(--m-eq-2)' : '#c98a4b', stroke: 'var(--m-edge)', strokeWidth: 1 }} />
    {l.kind === 'sheath' && [0, 120, 240].map(a => <circle key={a} cx={cx + Math.cos(a * Math.PI / 180) * 19} cy={cy + Math.sin(a * Math.PI / 180) * 19} r="15" style={{ fill: '#e9e2d0', stroke: 'var(--m-edge)', strokeWidth: 0.8 }} />)}
    <line x1={cx - r0 - t + off} y1={cy} x2={cx - r0} y2={cy} style={{ stroke: BAD, strokeWidth: 2 }} />
    <text x={cx} y={cy + r0 + t + 18} textAnchor="middle" style={T(9.5, 400, MUT)}>thinnest side {nf(g.thin, 2)} mm</text></g>;
}
function ExtBody({ c, sel, setSel }) {
  const m = useMimic(); const l = EXT_LINES.find(q => q.id === sel); const { ga, sp, g } = lineNow(m, l);
  const extra = Math.max(0, g.kgDay), cost = Math.max(0, g.inrDay); const vals = VALS[l.kind]; const vw = l.kind === 'sheath' ? 166 : 144, vp = l.kind === 'sheath' ? 176 : 154;
  const rows = EXT_LINES.map(q => ({ q, ...lineNow(m, q) })); const tot = rows.reduce((s, r) => s + Math.max(0, r.g.inrDay), 0);
  return <g key={m.tick + sel}>
    <Zone x={12} y={74} w={1256} h={244} label={l.name} />
    <LineDrawing l={l} />
    {vals.map(([t, lab, d], i) => <Val key={t} a={l.id} t={t} x={28 + i * vp} y={272} w={vw} label={lab} dec={d} />)}

    <Panel x={12} y={330} w={716} h={398} title={`Give-away · ${l.id} · ${l.kind === 'sheath' ? 'sheath' : 'insulation'} thickness`} sub={`order ${l.order}`} />
    <LiveTile a={l.id} t="giveaway" x={24} y={360} w={222} label="Thickness above nominal" sub={`plant target ${nf(l.target, 1)} % · limit ${nf(ga.def?.hi, 0)} %`} dec={1} />
    <Tile x={254} y={360} w={222} label="Extra compound against the target" value={nf(extra, 0)} unit="kg a day" sub={`${nf(Math.max(0, g.gExtra), g.gExtra < 1 ? 2 : 1)} g for each metre of cable`} st={ga.st} onClick={() => m.select(l.id)} />
    <Tile x={484} y={360} w={232} label="Cost of the extra compound" value={inr(cost)} unit="a day" sub={`at ₹${l.price} a kg · ${nf(g.kmDay, 1)} km a day`} st={ga.st} onClick={() => m.select(l.id)} />
    <text x={24} y={450} style={T(10.5, 700, MUT, { letterSpacing: '.06em', textTransform: 'uppercase' })}>Thickness now against nominal and the standard minimum</text>
    <GiveBar l={l} g={g} st={ga.st} x={40} y={500} w={660} />
    <line x1={24} y1={580} x2={716} y2={580} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <CrossSection l={l} g={g} cx={92} cy={642} />
    {[['Compound in the layer now', `${nf(g.gNow, 0)} g/m`], ['Thinnest point above the standard minimum', `${nf(g.thin - l.min, 2)} mm`], ['Average above the plant target', `${nf(Math.max(0, g.avg - g.tgt), 2)} mm`], ['Extra compound against nominal', `${nf(Math.max(0, g.kgDayNom), 0)} kg a day`], ['Line speed and running hours', `${nf(sp.v, 1)} m/min · ${nf(l.run, 1)} h a day`]].map(([a, b], i) => <g key={a}>
      <text x={196} y={604 + i * 23} style={T(10.8, 400)}>{a}</text><text x={716} y={604 + i * 23} textAnchor="end" style={{ ...T(11.5, 650), ...NUM }}>{b}</text></g>)}
    <text x={196} y={718} style={T(9.8, 400, MUT)}>The standard gives a minimum at any point. Thickness above the target is compound given away.</text>

    <Panel x={740} y={330} w={528} h={192} title="All extrusion lines · give-away now" sub={`${inr(tot)} a day above target`} />
    {[['Line', 752, 'start'], ['Product', 812, 'start'], ['Above nominal', 1128, 'end'], ['kg a day', 1186, 'end'], ['₹ a day', 1256, 'end']].map(([h, hx, an]) => <text key={h} x={hx} y={368} textAnchor={an} style={T(9.5, 600, MUT)}>{h}</text>)}
    {rows.map((r, i) => { const y = 390 + i * 26; const on = r.q.id === sel;
      return <g key={r.q.id} onClick={e => { e.stopPropagation(); setSel(r.q.id); }} style={{ cursor: 'pointer' }} role="button">
        <rect x={746} y={y - 15} width={516} height={24} rx="4" style={{ fill: on ? 'var(--m-eq-2)' : 'transparent' }} />
        <text x={752} y={y} style={{ ...T(11, 700), ...MONO }}>{r.q.id}</text>
        <text x={812} y={y} style={T(10.5, 400)}>{r.q.product.length > 43 ? r.q.product.slice(0, 42) + '…' : r.q.product}</text>
        <text x={1128} y={y} textAnchor="end" style={{ ...T(11.5, 700, r.ga.st === 'bad' ? BAD : r.ga.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.ga.v, 1)} %</text>
        <text x={1186} y={y} textAnchor="end" style={{ ...T(11, 400), ...NUM }}>{nf(Math.max(0, r.g.kgDay), 0)}</text>
        <text x={1256} y={y} textAnchor="end" style={{ ...T(11, 650), ...NUM }}>{inr(Math.max(0, r.g.inrDay))}</text></g>; })}
    <EventCard c={c} a={l.id} x={740} y={534} w={528} h={194} n={74} />
  </g>;
}
export function CableExtrusion({ c }) {
  const [sel, setSel] = useState('SH-02');
  return <Mimic c={c} w={1280} h={740} note="select a line; the give-away bar shows the live thickness against nominal and the standard minimum">
    <Title x={16} y={30}>Extrusion lines · insulation and sheath give-away</Title>
    {EXT_LINES.map((l, i) => <Btn key={l.id} x={16 + i * 128} y={40} w={120} h={26} label={`${l.id} · ${l.kind === 'sheath' ? 'sheath' : 'insulation'}`} on={l.id === sel} onClick={() => setSel(l.id)} />)}
    <ExtBody c={c} sel={sel} setSel={setSel} />
  </Mimic>;
}

/* ======================= 4. CCV line ======================= */
const P0 = [244, 150], P1 = [560, 160], P2 = [1010, 330];
const bez = t => [(1 - t) * (1 - t) * P0[0] + 2 * t * (1 - t) * P1[0] + t * t * P2[0], (1 - t) * (1 - t) * P0[1] + 2 * t * (1 - t) * P1[1] + t * t * P2[1]];
const seg = (a, b) => { const n = 10; return Array.from({ length: n + 1 }, (_, i) => bez(a + (b - a) * i / n)).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '); };
const ZONES = [[0.02, 0.15], [0.155, 0.285], [0.29, 0.42], [0.425, 0.555]];

function CcvDrawing() {
  const m = useMimic();
  return <g>
    <DrumSide cx={60} cy={146} r={30} fill={0.5} /><Lbl x={60} y={196} size={10.5} anchor="middle" bold>Conductor pay-off</Lbl>
    <line x1={90} y1={150} x2={170} y2={150} style={{ stroke: 'var(--m-edge)', strokeWidth: 4 }} />
    <Equip a="CCV-EXT" x={150} y={84} w={96} h={94} noId>
      <g className="m-shape on">{[0, 1, 2].map(i => <g key={i}><rect x={158 + i * 28} y={84} width={18} height={42} rx="2" fill="url(#m-metal)" /><rect x={158 + i * 28} y={84} width={18} height={42} rx="2" className="m-edge" /><rect x={161 + i * 28} y={96} width={12} height={22} rx="1.5" fill="url(#m-hot)" opacity="0.7" /></g>)}
        <rect x={150} y={124} width={96} height={54} rx="5" fill="url(#m-metal)" /><rect x={150} y={124} width={96} height={54} rx="5" className="m-edge" /><circle cx={198} cy={150} r="9" style={{ fill: 'var(--bg)' }} /><circle cx={198} cy={150} r="9" className="m-edge" /></g>
    </Equip>
    <Lbl x={198} y={76} size={10.5} anchor="middle" bold>CCV-EXT · triple head</Lbl>
    <path d={seg(0, 1)} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 22, strokeLinecap: 'round' }} />
    <path d={seg(0, 1)} style={{ fill: 'none', stroke: 'var(--m-eq-2)', strokeWidth: 18, strokeLinecap: 'round' }} />
    {ZONES.map(([a, b], i) => { const r = m.read('CCV-TUBE', `zone${i + 1}_temp`); const col = r.st === 'bad' ? 'var(--bad)' : r.st === 'warn' ? WARN : '#ef7b2a'; const mid = bez((a + b) / 2);
      return <g key={i} onClick={() => m.select('CCV-TUBE')} style={{ cursor: 'pointer' }}>
        <path d={seg(a, b)} style={{ fill: 'none', stroke: col, strokeWidth: 18, opacity: r.st === 'good' ? 0.55 : 0.9 }} />
        {r.st !== 'good' && <path d={seg(a, b)} style={{ fill: 'none', stroke: col, strokeWidth: 26, opacity: 0.25 }} />}
        <line x1={mid[0]} y1={mid[1] - 12} x2={mid[0]} y2={mid[1] - 26} style={{ stroke: 'var(--m-edge)', strokeWidth: 1 }} /></g>; })}
    <path d={seg(0.6, 0.96)} style={{ fill: 'none', stroke: '#3b8fd9', strokeWidth: 18, opacity: 0.45 }} />
    <path d={seg(0, 1)} style={{ fill: 'none', stroke: 'var(--m-text)', strokeWidth: 4, opacity: 0.8 }} />
    {ZONES.map(([a, b], i) => { const mid = bez((a + b) / 2); return <Val key={i} a="CCV-TUBE" t={`zone${i + 1}_temp`} x={mid[0]} y={mid[1] - 64} w={88} anchor="middle" label={`Curing zone ${i + 1}`} dec={0} />; })}
    <Lbl x={bez(0.78)[0] - 30} y={bez(0.78)[1] + 34} size={10.5} anchor="end" bold>Cooling section · water</Lbl>
    <Lbl x={366} y={250} size={10.5} muted>Curing tube · nitrogen at 10 bar</Lbl>
    <Equip a="N2-01" x={300} y={300} w={108} h={38} label="N2-01 · nitrogen plant" noId><g className="m-shape on"><rect x={300} y={300} width={108} height={38} rx="5" fill="url(#m-metal)" /><rect x={300} y={300} width={108} height={38} rx="5" className="m-edge" />{[322, 354, 386].map(tx => <g key={tx}><rect x={tx - 9} y={306} width={18} height={26} rx="8" className="m-body" /><rect x={tx - 9} y={306} width={18} height={26} rx="8" className="m-edge" /></g>)}</g></Equip>
    <Pipe pts={[[354, 300], [354, 176]]} kind="gas" w={3} />
    <g className="m-shape on"><rect x={996} y={308} width={30} height={44} rx="4" className="m-body" /><rect x={996} y={308} width={30} height={44} rx="4" className="m-edge" /></g><Lbl x={1011} y={370} size={10.5} anchor="middle" bold>End seal</Lbl>
    <line x1={1026} y1={330} x2={1150} y2={330} style={{ stroke: 'var(--m-text)', strokeWidth: 4, opacity: 0.8 }} />
    <g className="m-shape on"><Roll x={1080} y={312} r={18} dur={6} /><Roll x={1080} y={346} r={12} dur={4} /></g><Lbl x={1080} y={376} size={10.5} anchor="middle" bold>Capstan</Lbl>
    <DrumSide cx={1196} cy={326} r={40} fill={0.6} /><Lbl x={1196} y={390} size={10.5} anchor="middle" bold>Take-up · D-3313</Lbl>

    <Val a="CCV-EXT" t="melt_temp" x={28} y={216} w={104} label="Insulation melt" dec={1} />
    <Val a="CCV-EXT" t="melt_pressure" x={140} y={216} w={104} label="Melt pressure" dec={0} />
    <Val a="CCV-EXT" t="ins_thickness" x={28} y={260} w={104} label="Thickness, average" dec={2} />
    <Val a="CCV-EXT" t="eccentricity" x={140} y={260} w={104} label="Eccentricity" dec={1} />
    <Val a="CCV-EXT" t="giveaway" x={28} y={304} w={104} label="Give-away" dec={1} />
    <Val a="N2-01" t="flow" x={140} y={304} w={104} label="Nitrogen flow" dec={0} />
    <Lbl x={28} y={360} size={9.5} muted>Inner screen, XLPE and outer screen in one head.</Lbl>

    <Val a="CCV-TUBE" t="line_speed" x={860} y={72} w={124} label="Line speed" dec={2} />
    <Val a="CCV-TUBE" t="n2_pressure" x={992} y={72} w={124} label="Nitrogen in the tube" dec={2} />
    <Val a="N2-01" t="purity" x={1124} y={72} w={124} label="Nitrogen purity" dec={2} />
    <Val a="CCV-COOL" t="water_temp" x={860} y={116} w={124} label="Cooling water" dec={1} />
    <Val a="CCV-COOL" t="exit_temp" x={992} y={116} w={124} label="Cable at the end seal" dec={1} />
    <Val a="CCV-COOL" t="sag" x={1124} y={116} w={124} label="Catenary position" dec={0} />
    <Val a="CCV-TUBE" t="hot_set" x={1100} y={180} w={148} label="Hot-set, cure model" big dec={0} />
    <Lbl x={1100} y={242} size={9.5} muted>limit 125 % · lower is a better cure</Lbl>
  </g>;
}
function CureBars({ x, y, w }) {
  const m = useMimic();
  return <g key={m.tick}>{[1, 2, 3, 4].map((z, i) => { const r = m.read('CCV-TUBE', `zone${z}_temp`); const d = r.def || {}; const lo = d.lo - 25, hi = d.hi + 15; const X = v => x + 62 + (w - 130) * clamp((v - lo) / (hi - lo), 0, 1); const yy = y + i * 34;
    return <g key={z} onClick={() => m.select('CCV-TUBE')} style={{ cursor: 'pointer' }}>
      <text x={x} y={yy + 10} style={T(11, 600)}>Zone {z}</text>
      <rect x={x + 62} y={yy + 2} width={w - 130} height={10} rx="5" style={{ fill: 'var(--m-eq-2)' }} />
      <rect x={X(d.lo)} y={yy + 2} width={X(d.hi) - X(d.lo)} height={10} style={{ fill: GOOD, opacity: 0.4 }} />
      {r.v != null && <path d={`M${X(r.v)} ${yy + 1} l-5 -7 h10 z`} style={{ fill: r.st === 'bad' ? BAD : 'var(--m-text)' }} />}
      {r.v != null && <line x1={X(r.v)} y1={yy + 1} x2={X(r.v)} y2={yy + 13} style={{ stroke: r.st === 'bad' ? BAD : 'var(--m-text)', strokeWidth: 2 }} />}
      <text x={x + w} y={yy + 11} textAnchor="end" style={{ ...T(12, 700, r.st === 'bad' ? BAD : r.st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(r.v, 0)} °C</text>
      <text x={x + 62} y={yy + 24} style={T(9, 400, MUT)}>{d.lo} to {d.hi} °C</text></g>; })}</g>;
}
function DrumTable({ x, y, w }) {
  const m = useMimic(); const z3 = m.read('CCV-TUBE', 'zone3_temp'); const hs = m.read('CCV-TUBE', 'hot_set'), lab = m.read('LAB-01', 'hot_set'); const off = z3.st !== 'good';
  const live = [hs.v, lab.v, lab.v == null ? null : lab.v - 4];
  const cols = [[x, 'Drum', 'start'], [x + 118, 'Length', 'end'], [x + 190, 'Hot-set', 'end'], [x + 252, 'PD', 'end'], [x + 270, 'Where it is now', 'start'], [x + w, 'Decision', 'end']];
  return <g key={m.tick}>
    {cols.map(([cx, h, an]) => <text key={h} x={cx} y={y} textAnchor={an} style={T(9.5, 600, MUT)}>{h}</text>)}
    {CCV_DRUMS.map((d, i) => { const hot = off && i < 3 && live[i] != null ? live[i] : d.hot; const hold = hot > 125; const chk = !hold && off && i < 3; const yy = y + 28 + i * 38;
      return <g key={d.id} onClick={() => m.select(i < 3 ? 'CCV-TUBE' : 'HV-01')} style={{ cursor: 'pointer' }}>
        <line x1={x} y1={yy - 20} x2={x + w} y2={yy - 20} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
        {hold && <rect x={x - 6} y={yy - 18} width={w + 12} height={34} rx="4" style={{ fill: 'var(--bad-soft)' }} />}
        <text x={x} y={yy} style={{ ...T(11.5, 700), ...MONO }}>{d.id}</text>
        <text x={x + 118} y={yy} textAnchor="end" style={{ ...T(11, 400), ...NUM }}>{nf(d.m, 0)} m</text>
        <text x={x + 190} y={yy} textAnchor="end" style={{ ...T(11.5, 700, hold ? BAD : 'var(--m-text)'), ...NUM }}>{nf(hot, 0)} %</text>
        <text x={x + 252} y={yy} textAnchor="end" style={{ ...T(11, 400, d.pd == null ? MUT : 'var(--m-text)'), ...NUM }}>{d.pd == null ? 'not yet' : `${nf(d.pd, 1)} pC`}</text>
        <text x={x + 270} y={yy} style={T(10.5, 400, MUT)}>{d.at}</text>
        <Chip x={x + w} y={yy - 13} anchor="end" w={62} label={hold ? 'Hold' : chk ? 'Check' : d.pd != null ? 'Released' : 'In process'} kind={hold ? 'bad' : chk ? 'warn' : d.pd != null ? 'good' : 'muted'} fill={hold} /></g>; })}
  </g>;
}
export function CcvLine({ c }) {
  return <Mimic c={c} w={1280} h={740} note="the hot-set value comes from the cure model: zone temperatures, line speed and insulation thickness">
    <Title x={16} y={30}>CCV line · 33 kV XLPE core · 1C × 400 mm² · insulation 9.0 mm nominal</Title>
    <Zone x={12} y={44} w={1256} h={356} label="Triple extrusion → curing tube under nitrogen → cooling → take-up" />
    <CcvDrawing />
    <Panel x={12} y={412} w={380} h={316} title="Cure profile · curing zones" sub="green = allowed band" />
    <CureBars x={28} y={448} w={348} />
    <line x1={28} y1={590} x2={376} y2={590} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />
    <LiveTile a="CCV-TUBE" t="hot_set" x={28} y={602} w={170} h={62} label="Hot-set, cure model" sub="limit 125 %" dec={0} />
    <LiveTile a="LAB-01" t="hot_set" x={206} y={602} w={170} h={62} label="Hot-set, last lab test" sub="200 °C · 15 minutes" dec={0} />
    <text x={28} y={688} style={T(10, 400, MUT)}>A cold zone gives a low cure. The lab result comes 3 hours</text>
    <text x={28} y={702} style={T(10, 400, MUT)}>later, so the model holds the drum before the next process.</text>
    <text x={28} y={718} style={T(10.8, 400)}>Partial discharge, last MV drum</text><TVal a="HV-01" t="pd" x={376} y={718} dec={1} unit />
    <Panel x={404} y={412} w={540} h={316} title="Drums of this order · cure and test result" sub="SO-48255 · 6 km" />
    <DrumTable x={420} y={452} w={508} />
    <text x={420} y={716} style={T(9.8, 400, MUT)}>Hot-set of the three newest drums follows the cure model and the last lab test.</text>
    <EventCard c={c} a="CCV-TUBE" x={956} y={412} w={312} h={316} n={44} />
  </Mimic>;
}
