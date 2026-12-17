/* Smart Water (Indrayani Jal Seva, Talegaon): compliance and OCEMS, the filter gallery, the SBR basins and blowers,
   the complex, WTP, STP and CETP flows, plant cameras and boards. */
import React from 'react';
import { Mimic, Title, useMimic, MiniTrend } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, NUM, Chip, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats } from '../shared/analytics/gen.js';

const stC = st => (st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)');
const stT = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');
const WATER = 'rgba(79,163,199,.38)';

/* ---------------- compliance and OCEMS ---------------- */
const STP_P = [['bod', 'BOD', 10], ['cod', 'COD', 50], ['tss', 'TSS', 20], ['nh3', 'NH₄-N', 5]];
const ETP_P = [['cod', 'COD', 250], ['bod', 'BOD', 30], ['tss', 'TSS', 100], ['ph', 'pH', 9]];
const WTP_P = [['CWR-01', 'turb', 'Turbidity', 1, 'acceptable 1 NTU'], ['CWR-01', 'rc', 'Residual chlorine', 2, 'band 0.5–2.0 mg/L'], ['CLF-01', 'al', 'Residual aluminium (clarified)', 0.2, 'permissible 0.2 mg/L'], ['CWR-01', 'ph', 'pH', 8.5, 'band 6.5–8.5']];
function ParamRows({ a, rows, x, y, w }) {
  const m = useMimic();
  return rows.map(([t, l, lim], i) => { const r = m.read(a, t); const yy = y + i * 46; const f = (r.v ?? 0) / (lim * 1.4);
    return <g key={t} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <text x={x} y={yy} style={T(11, 650)}>{l}</text>
      <text x={x + w} y={yy} textAnchor="end" style={{ ...T(13, 700, stT(r.st)), ...NUM }}>{nf(r.v, t === 'ph' ? 1 : r.v >= 100 ? 0 : 1)}<tspan style={T(9.5, 400, MUT)}> {t === 'ph' ? '' : 'mg/L'} · limit {lim}</tspan></text>
      <HBar x={x} y={yy + 8} w={w} h={9} f={f} col={r.st === 'bad' ? BAD : r.st === 'warn' ? WARN : 'var(--brand)'} />
      <line x1={x + w / 1.4} x2={x + w / 1.4} y1={yy + 4} y2={yy + 21} style={{ stroke: BAD, strokeWidth: 1.6 }} /></g>; });
}
function Compliance({ c }) {
  const m = useMimic(); const etp = m.read('ETP-OUT', 'cod'); const over = etp.st === 'bad';
  const slots = Array.from({ length: 96 }, (_, i) => i < 96 - 9 ? (R(`up${i}`) > 0.985 ? 'late' : 'ok') : 'over');
  return <g>
    <Title x={16} y={28}>Compliance · OCEMS at the STP and CETP outlets and drinking water quality against the norms</Title>
    {[['STP-OUT', 'STP OUTLET · 100 MLD · NGT NORMS', STP_P, 12], ['ETP-OUT', 'CETP OUTLET · 6 MLD · MPCB CONSENT', ETP_P, 320], [null, 'WTP OUTLET · IS 10500', null, 628]].map(([a, l, rows, x]) => {
      const st = a ? m.assetState(a) : m.assetState('CLF-01');
      return <g key={l}><rect x={x} y={40} width={298} height={250} rx="8" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: stC(st), strokeWidth: st === 'good' ? 1 : 1.6 }} />
        <text x={x + 12} y={60} className="m-zone-l">{l}</text>
        {a ? <ParamRows a={a} rows={rows} x={x + 14} y={92} w={270} /> : WTP_P.map(([aa, t, lab, lim, sub], i) => { const r = m.read(aa, t); const yy = 92 + i * 46;
          return <g key={t + aa} onClick={() => m.select(aa)} style={{ cursor: 'pointer' }}><text x={x + 14} y={yy} style={T(11, 650)}>{lab}</text>
            <text x={x + 284} y={yy} textAnchor="end" style={{ ...T(13, 700, stT(r.st)), ...NUM }}>{nf(r.v, 2)}</text><text x={x + 14} y={yy + 15} style={T(9.5, 400, MUT)}>{r.unit ? `${r.unit} · ` : ''}{sub}</text></g>; })}</g>; })}
    <Panel x={12} y={302} w={914} h={132} title="OCEMS upload to MPCB and CPCB servers · today" sub="96 packets of 15 min · CETP outlet" />
    {slots.map((s, i) => <rect key={i} x={24 + i * 9.3} y={336} width={7.6} height={30} rx="1.5" style={{ fill: s === 'ok' ? 'var(--brand)' : s === 'late' ? WARN : over ? BAD : 'var(--brand)', opacity: s === 'ok' ? 0.55 : 1 }} />)}
    {['00:00', '06:00', '12:00', '18:00', '24:00'].map((t, i) => <text key={t} x={24 + i * 223} y={382} textAnchor={i === 4 ? 'end' : i ? 'middle' : 'start'} style={{ ...T(9, 400, MUT), ...NUM }}>{t}</text>)}
    {[['Sent on time', `${slots.filter(x => x !== 'late').length} of 96`, 'var(--brand)'], ['Late, resent', `${slots.filter(x => x === 'late').length}`, WARN], ['Above consent', over ? '9 · COD' : '0', over ? BAD : 'var(--brand)']].map(([k, v, col], i) =>
      <g key={k}><rect x={24 + i * 220} y={398} width={10} height={10} rx="2" style={{ fill: col }} /><text x={40 + i * 220} y={407} style={T(10.5)}>{k} · <tspan style={{ ...T(10.5, 700), ...NUM }}>{v}</tspan></text></g>)}
    <text x={914} y={407} textAnchor="end" style={T(9.5, 400, MUT)}>an exceedance above 24 h can bring a show-cause notice</text>
    <LiveTile a="ETP-OUT" t="cod" x={940} y={40} w={160} h={62} label="CETP outlet COD" sub="consent 250 mg/L" />
    <LiveTile a="EQ-01" t="cod" x={1108} y={40} w={160} h={62} label="CETP inlet COD" sub="normal 2,600 mg/L" />
    <LiveTile a="BIO-01" t="fm" x={940} y={110} w={160} h={62} label="F/M ratio" sub="normal 0.28" dec={2} />
    <LiveTile a="BIO-01" t="do" x={1108} y={110} w={160} h={62} label="Reactor DO" sub="min 1.5 mg/L" />
    <Panel x={940} y={182} w={328} h={252} title="CETP outlet COD · 48 h" />
    <MiniTrend a="ETP-OUT" t="cod" x={952} y={206} w={304} h={80} />
    <text x={952} y={312} style={T(10, 700, MUT)}>INLET COD AT EQUALISATION · 48 H</text>
    <MiniTrend a="EQ-01" t="cod" x={952} y={320} w={304} h={80} />
    <text x={952} y={424} style={T(9.5, 400, MUT)}>slug from member unit M-27 started 16 h ago</text>
    <Panel x={12} y={446} w={1256} h={140} title="Member units · online COD at the sewer chambers" sub="mg/L · last 6 h average · agreement limit 5,000 mg/L" />
    {[['M-27 · bulk drugs', 18000], ['M-12 · dyes', 3100], ['M-05 · engineering', 2800], ['M-31 · food', 2400], ['M-19 · plating', 2200], ['M-08 · textiles', 1900]].map(([u, v], i) => { const x = 24 + (i % 3) * 412, y = 488 + Math.floor(i / 3) * 46; const b = v > 5000;
      return <g key={u}><text x={x} y={y} style={T(11, 650, b ? BAD : 'var(--m-text)')}>{u}</text><text x={x + 390} y={y} textAnchor="end" style={{ ...T(12, 700, b ? BAD : 'var(--m-text)'), ...NUM }}>{nf(v, 0)}</text>
        <HBar x={x} y={y + 8} w={390} h={8} f={v / 20000} col={b ? BAD : 'var(--brand)'} /><line x1={x + 390 * 5000 / 20000} x2={x + 390 * 5000 / 20000} y1={y + 4} y2={y + 20} style={{ stroke: BAD, strokeWidth: 1.5 }} /></g>; })}
    <EventCard c={c} a="ETP-OUT" x={12} y={598} w={1256} h={148} n={150} />
  </g>;
}
function OcemsCompliance({ c }) { return <Mimic c={c} w={1280} h={760} note="OCEMS every 15 min to the board servers; drinking water analysers every minute"><Compliance c={c} /></Mimic>; }

/* ---------------- filter gallery ---------------- */
function Filters({ c }) {
  const m = useMimic();
  return <g>
    <Title x={16} y={28}>Filter gallery · 8 rapid sand filters, head loss, run length and backwash</Title>
    {Array.from({ length: 8 }, (_, i) => { const a = `RSF-0${i + 1}`; const x = 12 + (i % 4) * 230, y = 44 + Math.floor(i / 4) * 290; const st = m.assetState(a);
      const hl = m.read(a, 'hl'), run = m.read(a, 'run'), cb = m.read(a, 'cbhl'), tb = m.read(a, 'turb'); const wl = 0.7 - 0.15 * ((hl.v ?? 1) / 1.8);
      const washing = i === 2;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={222} height={280} rx="8" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: m.sel === a ? 'var(--brand)' : stC(st), strokeWidth: st === 'good' && m.sel !== a ? 1 : 2 }} />
        <text x={x + 12} y={y + 20} style={T(12, 700, stT(st))}>Filter {i + 1}</text>
        <Chip x={x + 210} y={y + 8} anchor="end" label={washing ? 'Backwash' : st === 'bad' ? 'Overhaul' : st === 'warn' ? 'Watch' : 'Filtering'} kind={washing ? 'brand' : st === 'good' ? 'good' : st} />
        {/* bed: water, sand, gravel, under-drain */}
        <rect x={x + 14} y={y + 34} width={150} height={150} rx="3" style={{ fill: 'var(--m-eq)', stroke: 'var(--m-eq-3)' }} />
        <rect x={x + 15} y={y + 34 + 150 * (1 - wl)} width={148} height={150 * wl - 64} style={{ fill: WATER }} />
        {washing && Array.from({ length: 14 }, (_, k) => <circle key={k} cx={x + 24 + (k * 37) % 136} cy={y + 60 + (k * 23) % 60} r={2 + (k % 3)} style={{ fill: '#fff', opacity: 0.7 }} />)}
        <rect x={x + 15} y={y + 120} width={148} height={34} style={{ fill: '#d9c79a' }} />
        {a === 'RSF-06' && st !== 'good' && [0, 1, 2, 3, 4].map(k => <circle key={k} cx={x + 40 + k * 22} cy={y + 128 + (k % 2) * 10} r="5" style={{ fill: '#8a7350' }} />)}
        <rect x={x + 15} y={y + 154} width={148} height={18} style={{ fill: '#a39a8a' }} /><rect x={x + 15} y={y + 172} width={148} height={11} style={{ fill: 'var(--m-eq-3)' }} />
        {/* head loss gauge */}
        <rect x={x + 178} y={y + 34} width={16} height={150} rx="3" style={{ fill: 'var(--m-eq-2)' }} />
        <rect x={x + 178} y={y + 184 - 150 * Math.min(1, (hl.v ?? 0) / 2.2)} width={16} height={150 * Math.min(1, (hl.v ?? 0) / 2.2)} rx="3" style={{ fill: hl.st === 'good' ? 'var(--brand)' : hl.st === 'warn' ? WARN : BAD }} />
        <line x1={x + 174} x2={x + 198} y1={y + 184 - 150 * 1.8 / 2.2} y2={y + 184 - 150 * 1.8 / 2.2} style={{ stroke: BAD, strokeWidth: 1.5 }} /><text x={x + 200} y={y + 184 - 150 * 1.8 / 2.2 + 4} style={T(8.5, 600, BAD)}>1.8</text>
        <text x={x + 186} y={y + 198} textAnchor="middle" style={T(8.5, 400, MUT)}>HL m</text>
        {[['Run length, last', run, 0, 'h'], ['Head loss now', hl, 2, 'm'], ['Clean-bed head loss', cb, 2, 'm'], ['Filtered turbidity', tb, 2, 'NTU']].map(([l, r, d, u], k) =>
          <g key={l}><text x={x + 14} y={y + 214 + k * 16} style={T(9.8, 400, MUT)}>{l}</text><text x={x + 208} y={y + 214 + k * 16} textAnchor="end" style={{ ...T(10.5, 700, stT(r.st)), ...NUM }}>{nf(r.v, d)} {u}</text></g>)}
      </g>; })}
    <LiveTile a="RSF-06" t="run" x={940} y={44} w={160} h={62} label="Filter 6 run length" sub="normal 34 h" />
    <LiveTile a="RSF-06" t="cbhl" x={1108} y={44} w={160} h={62} label="Filter 6 clean bed" sub="limit 0.70 m" />
    <Tile x={940} y={114} w={160} h={62} label="Backwash water" value="2.6" unit="% of output" sub="normal 2.5 %" st="warn" />
    <LiveTile a="CWR-01" t="turb" x={1108} y={114} w={160} h={62} label="Treated turbidity" sub="limit 1 NTU" />
    <Panel x={940} y={186} w={328} h={148} title="Filter 6 run length · 7 days" />
    <MiniTrend a="RSF-06" t="run" x={952} y={210} w={304} h={110} />
    <EventCard c={c} a="RSF-06" x={940} y={344} w={328} h={282} n={44} />
    <Panel x={12} y={636} w={1256} h={110} title="Backwash log · last 48 h" sub="backwash at 1.8 m head loss or 36 h · clean-bed head loss above 0.7 m means mud balls or a blocked under-drain" />
    {Array.from({ length: 8 }, (_, i) => { const y = 664 + i * 10; const f6 = i === 5; const runs = f6 ? 3.7 : 1.4 + 0.2 * R(`bw${i}`);
      return <g key={i}><text x={24} y={y + 7} style={{ ...T(8.5, f6 ? 700 : 400, f6 ? BAD : MUT), ...NUM }}>F{i + 1}</text><line x1={56} x2={1256} y1={y + 4} y2={y + 4} style={{ stroke: 'var(--m-eq-2)' }} />
        {Array.from({ length: Math.round(runs) }, (_, k) => { const x = 56 + 1200 * ((k + 0.3 + 0.4 * R(`bx${i}${k}`)) / runs); return <rect key={k} x={x} y={y} width={f6 ? 16 : 12} height={8} rx="2" style={{ fill: f6 ? BAD : 'var(--brand)' }} />; })}</g>; })}
  </g>;
}
function FilterGallery({ c }) { return <Mimic c={c} w={1280} h={760} note="filter PLCs over the WTP SCADA; one turbidity meter on each filter outlet"><Filters c={c} /></Mimic>; }

/* ---------------- SBR basins and blowers ---------------- */
const PHASES = ['Fill and aerate', 'Aerate', 'Settle', 'Decant'];
function Sbr({ c }) {
  const m = useMimic(); const step = Math.floor((c.db.now / 60000) / 45);
  return <g>
    <Title x={16} y={28}>SBR basins and blowers · cycle phase, DO against set point, MLSS, ammonia and blower speed</Title>
    {[1, 2, 3, 4].map((n, i) => { const a = `SBR-0${n}`; const x = 12 + i * 230; const st = m.assetState(a); const ph = PHASES[(step + i) % 4]; const air = ph.includes('erate') || a === 'SBR-02';
      const doR = m.read(a, 'do'); const lvl = ph === 'Decant' ? 0.62 : ph.startsWith('Fill') ? 0.78 : 0.9;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={44} width={222} height={330} rx="8" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: m.sel === a ? 'var(--brand)' : stC(st), strokeWidth: st === 'good' && m.sel !== a ? 1 : 2 }} />
        <text x={x + 12} y={64} style={T(12, 700, stT(st))}>Basin {n}</text><Chip x={x + 210} y={52} anchor="end" label={a === 'SBR-02' ? 'Aerate' : ph} kind={air ? 'brand' : 'muted'} />
        <rect x={x + 16} y={80} width={190} height={150} rx="3" style={{ fill: 'var(--m-eq)', stroke: 'var(--m-eq-3)', strokeWidth: 1.5 }} />
        <rect x={x + 17} y={80 + 150 * (1 - lvl)} width={188} height={150 * lvl - 1} style={{ fill: ph === 'Settle' && a !== 'SBR-02' ? 'rgba(120,100,60,.35)' : 'rgba(120,110,70,.42)' }} />
        {ph === 'Settle' && a !== 'SBR-02' && <rect x={x + 17} y={80 + 150 * (1 - lvl)} width={188} height={60} style={{ fill: WATER }} />}
        {air && Array.from({ length: a === 'SBR-02' ? 34 : 16 }, (_, k) => <circle key={k} cx={x + 24 + 174 * R(`bx${n}${k}`)} cy={80 + 150 * (1 - lvl) + 8 + (150 * lvl - 20) * R(`by${n}${k}`)} r={1.6 + (k % 3)} style={{ fill: '#fff', opacity: 0.75 }} />)}
        {[0, 1, 2, 3, 4, 5].map(k => <rect key={k} x={x + 28 + k * 30} y={222} width={18} height={4} rx="2" style={{ fill: 'var(--m-text)' }} />)}
        {[['DO, aeration phase', 'do', 1, 'mg/L', 'set 2.0'], ['MLSS', 'mlss', 0, 'mg/L', ''], ['NH₄-N at decant', 'nh4', 1, 'mg/L', 'limit 5'], ['Air to basin', 'air', 0, 'Nm³/h', '']].map(([l, t, d, u, s], k) => { const r = m.read(a, t);
          return <g key={t}><text x={x + 14} y={254 + k * 28} style={T(9.8, 400, MUT)}>{l}{s && <tspan> · {s}</tspan>}</text><text x={x + 208} y={254 + k * 28} textAnchor="end" style={{ ...T(12, 700, stT(r.st)), ...NUM }}>{nf(r.v, d)}<tspan style={T(9, 400, MUT)}> {u}</tspan></text>
            {t === 'do' && <HBar x={x + 14} y={260} w={194} h={6} f={(doR.v ?? 0) / 4} col={doR.st === 'good' ? 'var(--brand)' : WARN} />}</g>; })}
      </g>; })}
    {/* blower house */}
    <Panel x={12} y={386} w={914} h={196} title="Blower house" sub="common air header to the four basins" />
    <line x1={60} x2={890} y1={420} y2={420} style={{ stroke: 'var(--m-text)', strokeWidth: 4 }} /><text x={890} y={438} textAnchor="end" style={T(9.5, 600, MUT)}>air header · 620 mbar</text>
    {[1, 2, 3].map((n, i) => { const a = `BL-0${n}`; const x = 60 + i * 300; const st = m.assetState(a); const sp = m.read(a, 'speed'), kw = m.read(a, 'kw'); const standby = n === 3;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <line x1={x + 60} x2={x + 60} y1={420} y2={448} style={{ stroke: 'var(--m-text)', strokeWidth: 3 }} />
        <rect x={x} y={448} width={240} height={124} rx="6" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: m.sel === a ? 'var(--brand)' : stC(st), strokeWidth: st === 'good' && m.sel !== a ? 1 : 1.8 }} />
        <circle cx={x + 40} cy={492} r={22} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} />
        <g className={standby ? '' : 'm-spin'} style={{ transformOrigin: `${x + 40}px 492px`, animationDuration: n === 2 ? '0.8s' : '1.6s' }}>{[0, 90, 180, 270].map(d => <line key={d} x1={x + 40} y1={492} x2={x + 40 + 16 * Math.cos(d * Math.PI / 180)} y2={492 + 16 * Math.sin(d * Math.PI / 180)} style={{ stroke: 'var(--m-text)', strokeWidth: 3 }} />)}</g>
        <text x={x + 74} y={470} style={T(12, 700, stT(st))}>Blower {n}{standby ? ' · standby' : ''}</text>
        <text x={x + 74} y={486} style={T(9.8, 400, MUT)}>{n === 2 ? 'VFD in bypass · no DO control' : standby ? 'ready' : 'VFD · on DO loop'}</text>
        <text x={x + 74} y={508} style={T(9.8, 400, MUT)}>Speed</text><text x={x + 228} y={508} textAnchor="end" style={{ ...T(12, 700, stT(sp.st)), ...NUM }}>{standby ? '0' : nf(sp.v, 0)} %</text>
        <HBar x={x + 74} y={514} w={154} h={7} f={standby ? 0 : (sp.v ?? 0) / 100} col={sp.st === 'good' ? 'var(--brand)' : BAD} />
        <text x={x + 74} y={540} style={T(9.8, 400, MUT)}>Power</text><text x={x + 228} y={540} textAnchor="end" style={{ ...T(12, 700), ...NUM }}>{standby ? '0' : nf(kw.v, 0)} kW</text>
        <text x={x + 14} y={562} style={T(9.5, 400, MUT)}>{n === 2 ? 'serves basins 1 and 2' : n === 1 ? 'serves basins 3 and 4' : 'any basin'}</text></g>; })}
    <LiveTile a="SBR-02" t="do" x={940} y={44} w={160} h={62} label="Basin 2 DO" sub="set point 2.0 mg/L" />
    <LiveTile a="BL-02" t="kw" x={1108} y={44} w={160} h={62} label="Blower 2 power" sub="285 kW on DO control" />
    <Tile x={940} y={114} w={160} h={62} label="Power wasted" value="120" unit="kW" sub="₹22,000 a day" st="warn" />
    <LiveTile a="STP-OUT" t="nh3" x={1108} y={114} w={160} h={62} label="Outlet NH₄-N" sub="limit 5 mg/L" />
    <Panel x={940} y={186} w={328} h={130} title="Basin 2 DO · 48 h" />
    <MiniTrend a="SBR-02" t="do" x={952} y={210} w={304} h={94} />
    <Panel x={940} y={326} w={328} h={256} title="SBR cycle · 4 h" />
    {[['Fill and aerate', 60], ['Aerate', 90], ['Settle', 45], ['Decant', 45]].map(([p, min], i) => { const x0 = 952 + [0, 60, 150, 195].map(v => v * 304 / 240)[i];
      return <g key={p}><rect x={x0} y={354} width={min * 304 / 240 - 2} height={22} rx="3" style={{ fill: p.includes('erate') ? 'var(--brand)' : 'var(--m-eq-2)', opacity: p.includes('erate') ? 0.75 : 1 }} />
        <text x={x0 + 4} y={392} style={T(9, 400, MUT)}>{p.split(' ')[0]}</text><text x={x0 + 4} y={404} style={{ ...T(9, 400, MUT), ...NUM }}>{min} min</text></g>; })}
    {['DO loop trims blower speed to hold 2.0 mg/L.', 'Extra air beyond 2 mg/L does not lower ammonia.', 'Each 1 mg/L above set costs about 8 % more air.', 'Aeration is 55 % of STP power.'].map((t, i) => <text key={i} x={952} y={432 + i * 20} style={T(10.3)}>{i + 1} · {t}</text>)}
    <EventCard c={c} a="SBR-02" x={12} y={594} w={1256} h={152} n={150} />
  </g>;
}
function SbrBasins({ c }) { return <Mimic c={c} w={1280} h={760} note="SBR PLC and DO probes; blower power from the energy meters"><Sbr c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const ComplexFlow = makeFlow({ title: 'Water complex · WTP to the city, STP to reuse and the CETP to zero discharge', note: 'SCADA, PLC, analysers and OCEMS on one platform', h: 900,
  zones: [
    { label: 'WTP · 200 MLD · RIVER TO CITY', x: 12, y: 44, w: 916, h: 270, top: 40, units: [{ a: 'RWP-01', kind: 'pump', label: 'Intake pumps', vals: [['flow', 'Flow'], ['eff', 'Efficiency']] }, { a: 'DOS-01', kind: 'tank', label: 'Alum dosing', vals: [['alum', 'Alum dose'], ['lime', 'Lime']] },
      { a: 'CLF-01', kind: 'vessel', label: 'Clariflocculator 1', vals: [['turb', 'Clarified'], ['al', 'Residual Al']] }, { a: 'RSF-06', kind: 'tank', label: 'Filters (6 shown)', vals: [['run', 'Run length'], ['turb', 'Filtered']] }, { a: 'CWR-01', kind: 'tank', label: 'Clear water reservoir', vals: [['rc', 'Chlorine'], ['turb', 'Turbidity']] }, { a: 'DP-03', kind: 'pump', label: 'Distribution', vals: [['flow', 'Flow'], ['eff', 'Efficiency']] }] },
    { label: 'STP · 100 MLD SBR · SEWAGE TO REUSE', x: 12, y: 326, w: 916, h: 270, top: 40, units: [{ a: 'SCR-01', kind: 'screen', label: 'Screens and grit', vals: [['flow', 'Inflow'], ['dlevel', 'Screen ΔL']] }, { a: 'SBR-02', kind: 'tank', label: 'SBR basin 2', vals: [['do', 'DO'], ['nh4', 'NH₄-N']] },
      { a: 'BL-02', kind: 'fan', label: 'Blower 2', vals: [['speed', 'Speed'], ['kw', 'Power']] }, { a: 'UF-01', kind: 'vessel', label: 'Tertiary UF', vals: [['flow', 'Reuse'], ['tmp', 'TMP']] }, { a: 'STP-OUT', kind: 'column', label: 'Outlet OCEMS', vals: [['bod', 'BOD'], ['cod', 'COD']] }] },
    { label: 'CETP · 6 MLD · INDUSTRIAL EFFLUENT TO ZLD', x: 12, y: 608, w: 916, h: 270, top: 40, units: [{ a: 'EQ-01', kind: 'tank', label: 'Equalisation', vals: [['cod', 'Inlet COD'], ['ph', 'pH']] }, { a: 'DAF-01', kind: 'vessel', label: 'DAF', vals: [['og', 'O&G out'], ['tss', 'TSS out']] },
      { a: 'BIO-01', kind: 'reactor', label: 'Bio and MBR', vals: [['fm', 'F/M'], ['do', 'DO']] }, { a: 'ETP-OUT', kind: 'column', label: 'Outlet OCEMS', vals: [['cod', 'COD'], ['bod', 'BOD']] }, { a: 'RO-01', kind: 'vessel', label: 'RO train 1', vals: [['dp', 'ΔP'], ['npf', 'Perm. flow']] }, { a: 'MEE-01', kind: 'column', label: 'MEE', vals: [['economy', 'Economy'], ['steam', 'Steam']] }] }],
  side: { title: 'Complex today', tiles: [['ETP-OUT', 'cod', 'CETP outlet COD', 'consent 250'], ['DOS-01', 'alum', 'Alum dose', 'jar test 22 mg/L'], ['SBR-02', 'do', 'Basin 2 DO', 'set 2.0 mg/L'], ['RO-01', 'dp', 'RO-1 ΔP', 'clean 2.2 bar'], ['DP-03', 'eff', 'DP-03 efficiency', 'design 80 %'], ['RSF-06', 'run', 'Filter 6 run', 'normal 34 h']], event: 'ETP-OUT', eventH: 300,
    notes: ['Three plants, one operator: compliance, energy and chemicals are watched on one screen.'] } });

const WtpProcess = makeFlow({ title: 'WTP · intake, coagulation, clarification, filtration, chlorination and distribution', note: 'WTP SCADA over OPC UA; analysers every minute; jar tests from the lab',
  zones: [
    { label: 'INTAKE, COAGULATION AND CLARIFICATION', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'RWP-01', kind: 'pump', label: 'Raw water pump 1', vals: [['flow', 'Flow'], ['kw', 'Power'], ['eff', 'Efficiency']] }, { a: 'RWQ-01', kind: 'column', label: 'Raw water quality', vals: [['turb', 'Turbidity'], ['ph', 'pH']] },
      { a: 'DOS-01', kind: 'tank', label: 'Alum and lime dosing', vals: [['alum', 'Alum'], ['lime', 'Lime'], ['prechlor', 'Pre-chlorine']] }, { a: 'CLF-01', kind: 'vessel', label: 'Clariflocculator 1', vals: [['turb', 'Clarified'], ['ph', 'pH'], ['al', 'Residual Al']] }, { a: 'CLF-02', kind: 'vessel', label: 'Clariflocculator 2', vals: [['turb', 'Clarified'], ['blanket', 'Blanket']] }] },
    { label: 'FILTRATION, CHLORINATION AND DISTRIBUTION', x: 12, y: 346, w: 916, h: 290, units: [{ a: 'RSF-06', kind: 'tank', label: 'Filter 6', vals: [['run', 'Run length'], ['cbhl', 'Clean bed HL']] }, { a: 'CWR-01', kind: 'tank', label: 'Clear water reservoir', vals: [['rc', 'Chlorine'], ['level', 'Level']] },
      { a: 'DP-01', kind: 'pump', label: 'Distribution pump 1', vals: [['flow', 'Flow'], ['eff', 'Efficiency']] }, { a: 'DP-03', kind: 'pump', label: 'Distribution pump 3', vals: [['flow', 'Flow'], ['eff', 'Efficiency'], ['kw', 'Power']] }, { a: 'NET-01', kind: 'machine', label: 'City network', vals: [['nrw', 'NRW'], ['tail_rc', 'Tail chlorine'], ['tail_p', 'Tail pressure']] }] }],
  side: { title: 'Dosing and clarity', tiles: [['RWQ-01', 'turb', 'Raw turbidity', 'was 85 NTU'], ['DOS-01', 'alum', 'Alum dose', 'jar test 22'], ['CLF-01', 'al', 'Residual Al', 'limit 0.2'], ['CLF-01', 'ph', 'Clarified pH', 'min 6.8']], event: 'DOS-01', eventH: 250,
    notes: ['Dose follows raw turbidity: when the river clears, the alum must come down too.'] } });

const StpFlow = makeFlow({ title: 'STP · screens and grit, SBR basins, blowers, sludge, tertiary UF and the outlet', note: 'STP PLC and analysers; outlet OCEMS to the pollution board',
  zones: [
    { label: 'PRELIMINARY AND BIOLOGICAL', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'SCR-01', kind: 'screen', label: 'Screens and grit', vals: [['flow', 'Inflow'], ['dlevel', 'Screen ΔL'], ['grit', 'Grit']] }, { a: 'SBR-01', kind: 'tank', label: 'SBR basin 1', vals: [['do', 'DO'], ['mlss', 'MLSS']] },
      { a: 'SBR-02', kind: 'tank', label: 'SBR basin 2', vals: [['do', 'DO'], ['nh4', 'NH₄-N'], ['air', 'Air']] }, { a: 'BL-01', kind: 'fan', label: 'Blower 1', vals: [['speed', 'Speed'], ['kw', 'Power']] }, { a: 'BL-02', kind: 'fan', label: 'Blower 2', vals: [['speed', 'Speed'], ['kw', 'Power'], ['temp', 'Air temp']] }] },
    { label: 'SLUDGE, REUSE AND OUTLET', x: 12, y: 346, w: 916, h: 290, units: [{ a: 'SLD-01', kind: 'press', label: 'Thickener and centrifuge', vals: [['cake', 'Cake solids'], ['poly', 'Polymer'], ['cake_t', 'Cake']] }, { a: 'UF-01', kind: 'vessel', label: 'Tertiary UF', vals: [['flow', 'Reuse out'], ['tmp', 'TMP'], ['turb', 'Turbidity']] },
      { a: 'STP-OUT', kind: 'column', label: 'Outlet OCEMS', vals: [['bod', 'BOD'], ['cod', 'COD'], ['tss', 'TSS']] }] }],
  side: { title: 'Aeration', tiles: [['SBR-02', 'do', 'Basin 2 DO', 'set 2.0 mg/L'], ['BL-02', 'speed', 'Blower 2 speed', 'VFD bypass'], ['BL-02', 'kw', 'Blower 2 power', '285 kW normal'], ['STP-OUT', 'nh3', 'Outlet NH₄-N', 'limit 5']], event: 'SBR-02', eventH: 250,
    notes: ['DO above the set point does not clean the water more; it only costs power.'] } });

const CetpZld = makeFlow({ title: 'CETP · equalisation, DAF, biological MBR, RO and MEE to zero liquid discharge', note: 'CETP PLC, online COD and OCEMS to MPCB',
  zones: [
    { label: 'PRIMARY AND BIOLOGICAL', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'EQ-01', kind: 'tank', label: 'Equalisation and neutralisation', vals: [['cod', 'Inlet COD'], ['ph', 'pH'], ['level', 'Level']] }, { a: 'DAF-01', kind: 'vessel', label: 'DAF', vals: [['og', 'O&G out'], ['tss', 'TSS out']] },
      { a: 'BIO-01', kind: 'reactor', label: 'Bio reactor and MBR', vals: [['fm', 'F/M'], ['do', 'DO'], ['mlss', 'MLSS']] }, { a: 'ETP-OUT', kind: 'column', label: 'Outlet OCEMS', vals: [['cod', 'COD'], ['bod', 'BOD'], ['tss', 'TSS']] }] },
    { label: 'ZERO LIQUID DISCHARGE', x: 12, y: 346, w: 916, h: 290, units: [{ a: 'RO-01', kind: 'vessel', label: 'RO train 1', vals: [['dp', 'ΔP'], ['npf', 'Perm. flow'], ['rec', 'Recovery']] }, { a: 'RO-02', kind: 'vessel', label: 'RO train 2', vals: [['dp', 'ΔP'], ['npf', 'Perm. flow'], ['cond', 'Permeate']] },
      { a: 'MEE-01', kind: 'column', label: 'MEE · 5 effects', vals: [['feed', 'Reject feed'], ['economy', 'Economy'], ['steam', 'Steam']] }] }],
  side: { title: 'CETP now', tiles: [['ETP-OUT', 'cod', 'Outlet COD', 'consent 250'], ['EQ-01', 'cod', 'Inlet COD', 'normal 2,600'], ['RO-01', 'dp', 'RO-1 ΔP', 'clean 2.2 bar'], ['RO-01', 'npf', 'RO-1 flow', 'min 90 %']], event: 'ETP-OUT', eventH: 250,
    notes: ['A fouled RO sends more reject to the MEE: every m³ there costs steam.'] } });

/* ---------------- cameras ---------------- */
const WaterCams = makeWall({ title: 'Plant cameras · clarifier surface, filter backwash, blower panel, sludge cake, chlorine room and PPE',
  cams: [
    { id: 'CAM-CLF1', a: 'CLF-01', t: 'al', scene: 'web', o: { colour: '#7f8f86', defect: 'spot', width: 48000 }, title: 'Clariflocculator 1 surface', loc: 'Launder walkway camera', good: 'Clear', bad: 'Floc carry-over', det: ['Pin floc carry-over', 'Surface clear'], status: r => `Residual aluminium ${nf(r.v, 2)} mg/L · pin floc at the launder` },
    { id: 'CAM-BW06', a: 'RSF-06', t: 'run', scene: 'web', o: { colour: '#9a8a66', defect: 'hole', width: 12000 }, title: 'Filter 6 backwash', loc: 'Filter gallery · bay 6', good: 'Even wash', bad: 'Uneven air scour', det: ['Boiling at one corner', 'Even wash'], status: r => `Last run ${nf(r.v, 0)} h · dead zones at the far end` },
    { id: 'CAM-BL02', a: 'BL-02', t: 'speed', scene: 'gauge', o: { names: ['Pressure', 'Speed', 'Air temp'], read: 'speed' }, title: 'Blower 2 local panel', loc: 'Blower house', good: 'In band', bad: 'Full speed', det: ['Full speed · VFD bypass', 'In band'], status: r => `Speed ${nf(r.v, 0)} % · VFD panel fan stopped` },
    { id: 'CAM-SLD', a: 'SLD-01', t: 'cake', scene: 'belt', o: { colour: '#4a3b2c' }, title: 'Sludge cake conveyor', loc: 'Centrifuge outlet', good: 'Cake dry', bad: 'Wet cake', det: ['Wet cake', 'Cake dry'], status: r => `Cake ${nf(r.v, 0)} % dry solids · 46 t today` },
    { id: 'CAM-CL2', scene: 'leak', o: { fluid: '#c8d46a' }, title: 'Chlorine tonner room', loc: 'WTP chlorinator building', good: 'No leak', bad: 'Leak', det: ['Chlorine leak', 'No leak · detector OK'], status: () => 'Tonner 2 in use · 410 kg left · scrubber ready' },
    { id: 'CAM-PPE', scene: 'ppe', o: { zone: true }, title: 'Chemical house · PPE', loc: 'Alum and lime solution tanks', good: 'PPE OK', bad: 'PPE missing', det: ['Face shield missing', 'Gloves and goggles on'], status: () => 'Two operators · goggles, gloves and boots on' },
  ] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'compliance-trends': now => ({
    tiles: [{ label: 'CETP outlet COD', value: '292', unit: 'mg/L', sub: 'consent 250', st: 'bad' }, { label: 'STP outlet BOD', value: '6.2', unit: 'mg/L', sub: 'norm 10' }, { label: 'STP inside norms', value: '97.5', unit: '% of hours', sub: 'target 99.5 %' }, { label: 'CETP inside consent', value: '95.2', unit: '% of hours', sub: 'target 99 %', st: 'warn' }, { label: 'OCEMS packets sent', value: '99.0', unit: '%', sub: 'on time, 30 days' }],
    main: { title: 'CETP inlet and outlet COD', sub: 'mg/L · 48 h', legend: [['Outlet', 'bad', 1], ['Inlet ÷ 20', 'soft', 1]], kind: 'trend', data: hours(now, 48, { o: { base: 186, ramp: [0.7, 106], noise: 6, dec: 0 }, i: { base: 130, ramp: [0.66, 110], noise: 5, dec: 0 } }, 'cod'), unit: 'mg/L', dec: 0, refs: [{ y: 250, label: 'Consent 250', color: 'bad' }], series: [{ key: 'o', name: 'Outlet', color: 'bad' }, { key: 'i', name: 'Inlet ÷ 20', color: 'soft' }] },
    finding: { agent: 'ETP Compliance Agent', lines: ['Member unit M-27 sent a high-COD discharge 16 hours ago. Inlet COD doubled and the biology is overloaded (F/M 0.52).', 'Hold M-27 in the emergency tank, feed it at 10 %, raise air and MLSS. Log the event for MPCB today.'], facts: [['Readings above 250', '9 sent to MPCB', 'bad'], ['M-27 chamber COD', '18,000 mg/L'], ['Back below 250', 'in about 18 h']], actions: ['Emergency tank for M-27', 'Notice to M-27', 'MPCB event log'] },
    rows: [[
      { title: 'STP outlet against the norms', sub: '% of limit · 30-day average', kind: 'rows', data: cats(['BOD (10)', 'COD (50)', 'TSS (20)', 'NH₄-N (5)', 'Total N (10)'], [62, 62, 43, 30, 58]), unit: '%', refs: [{ y: 100, label: 'Limit', color: 'bad' }] },
      { title: 'Hours outside norms by month', sub: 'h', kind: 'chart', data: months(now, { s: { base: 60, drift: -45, noise: 5, dec: 0 }, e: { base: 85, drift: -50, noise: 8, dec: 0 } }, 'hn'), unit: 'h', dec: 0, series: [{ key: 's', name: 'STP' }, { key: 'e', name: 'CETP', color: 'soft' }], legend: [['STP', 'main'], ['CETP', 'soft']] },
      { title: 'CETP exceedances by cause', sub: '12 months', kind: 'rows', data: cats(['Slug from a member unit', 'Low MLSS after upset', 'DAF carry-over', 'Power cut to blowers', 'Analyser fault'], [14, 6, 4, 3, 2]), unit: 'events' }]],
  }),
  'energy-per-ml': now => ({
    tiles: [{ label: 'WTP and pumping', value: '418', unit: 'kWh/ML', sub: 'target 395 · was 455' }, { label: 'STP', value: '312', unit: 'kWh/ML', sub: 'target 270', st: 'warn' }, { label: 'Wasted at BL-02', value: '120', unit: 'kW', sub: '₹80 lakh a year', st: 'warn' }, { label: 'Wasted at DP-03', value: '115', unit: 'kW', sub: '₹7.6 lakh a month', st: 'warn' }, { label: 'Power bill', value: '₹3.9', unit: 'crore / month', sub: '₹7.6 per kWh' }],
    main: { title: 'STP energy per ML', sub: 'kWh/ML · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 300, step: [0.95, 30], noise: 5, dec: 0 } }, 'ks'), unit: 'kWh/ML', dec: 0, refs: [{ y: 270, label: 'Target 270', color: 'bad' }] },
    finding: { agent: 'STP Aeration Agent', lines: ['STP energy rose 30 kWh/ML in 30 hours: blower 2 runs at full speed in VFD bypass after a trip.', 'Repair the VFD panel fan, put BL-02 back on the DO loop and run BL-01 on DO control until then.'], facts: [['Basin 2 DO', '3.6 mg/L · set 2.0', 'warn'], ['BL-02 power', '405 kW · normal 285'], ['NH₄-N gain', 'none']], actions: ['BL-01 on DO control', 'Repair VFD fan', 'BL-02 back on loop'] },
    rows: [[
      { title: 'kW by large drive', sub: 'now', kind: 'rows', data: cats(['DP-03', 'DP-01', 'DP-02', 'RWP-01', 'RWP-02', 'BL-02', 'BL-01'], [595, 480, 478, 430, 428, 405, 290]).map(d => ({ ...d, st: ['DP-03', 'BL-02'].includes(d.name) ? 'warn' : undefined })), colorBy: true, unit: 'kW' },
      { title: 'Pump efficiency', sub: '% · last test', kind: 'chart', data: cats(['RWP-01', 'RWP-02', 'RWP-03', 'DP-01', 'DP-02', 'DP-03'], [79, 80, 77, 81, 80, 64]).map(d => ({ ...d, st: d.v < 72 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 0, yDomain: [50, 90], refs: [{ y: 72, label: 'Min 72 %', color: 'bad' }] },
      { title: 'Power split', sub: '% of kWh', kind: 'rows', data: cats(['Distribution pumping', 'Raw water pumping', 'STP aeration', 'CETP, RO and MEE', 'WTP process', 'STP other'], [31, 24, 17, 14, 8, 6]), unit: '%' }]],
  }),
  'chemical-dosing': now => ({
    tiles: [{ label: 'Alum dose now', value: '42', unit: 'mg/L', sub: 'jar test 22 mg/L', st: 'bad' }, { label: 'Raw turbidity', value: '18', unit: 'NTU', sub: 'was 85 NTU' }, { label: 'Residual aluminium', value: '0.24', unit: 'mg/L', sub: 'permissible 0.2', st: 'bad' }, { label: 'Extra alum', value: '3.9', unit: 't / day', sub: '₹51,000 a day', st: 'warn' }, { label: 'Alum per ML, month', value: '29', unit: 'kg/ML', sub: 'target 22' }],
    main: { title: 'Raw turbidity and alum dose', sub: '7 days', legend: [['Raw turbidity, NTU', 'base', 1], ['Alum dose, mg/L', 'bad', 1], ['Jar test best dose', 'good', 1]], kind: 'trend', hours: false, data: hours(now, 42, { r: { base: 85, ramp: [0.55, -67], noise: 3, dec: 0 }, a: { base: 36, ramp: [0.78, 6], noise: 0.8, dec: 0 }, j: { base: 34, ramp: [0.55, -12], noise: 0.6, dec: 0 } }, 'al').map((d, i) => ({ ...d, t: now - (41 - i) * 4 * 3600e3 })), unit: '', dec: 0, series: [{ key: 'r', name: 'Raw turbidity', color: 'base' }, { key: 'a', name: 'Alum dose', color: 'bad' }, { key: 'j', name: 'Jar test', color: 'good' }] },
    finding: { agent: 'Chemical Dosing Agent', lines: ['The river cleared from 85 to 18 NTU, but the alum dose stayed on the monsoon table and then rose to 42 mg/L.', 'Set alum to 22 mg/L and let the dose follow raw turbidity. Jar test each shift for 3 days.'], facts: [['Jar test best dose', '22 mg/L'], ['Clarified pH', '6.7 · min 6.8', 'warn'], ['Residual Al', '0.24 mg/L', 'bad']], actions: ['Alum to 22 mg/L', 'Dose curve on', 'Jar test each shift'] },
    rows: [[
      { title: 'Dose curve', sub: 'mg/L by raw NTU · last 7 days', kind: 'chart', data: cats(['10', '20', '40', '60', '85', '120'], { c: [18, 22, 27, 31, 35, 40], a: [null, 42, null, 38, 36, null] }), unit: 'mg/L', dec: 0, series: [{ key: 'c', name: 'Jar test curve', type: 'line' }, { key: 'a', name: 'Actual', color: 'bad' }], legend: [['Jar test curve', 'main', 1], ['Actual dose', 'bad']] },
      { title: 'Chemical cost by month', sub: '₹ lakh', kind: 'chart', data: months(now, { v: { base: 64, drift: -8, noise: 3, dec: 0 } }, 'cc'), unit: '₹ lakh', dec: 0 },
      { title: 'Chemicals this month', sub: 't', kind: 'rows', data: cats(['Alum', 'Lime', 'Chlorine', 'Polymer (STP)', 'Antiscalant (RO)'], [172, 24, 21, 7.6, 1.2]), unit: 't', dec: 1 }]],
  }),
  'filter-performance': now => ({
    tiles: [{ label: 'Filter 6 run length', value: '13', unit: 'h', sub: 'normal 34 h', st: 'bad' }, { label: 'Clean-bed head loss', value: '0.95', unit: 'm', sub: 'filter 6 · limit 0.70', st: 'bad' }, { label: 'Backwash water', value: '2.6', unit: '% of output', sub: 'normal 2.5 %', st: 'warn' }, { label: 'Filtered turbidity', value: '0.32', unit: 'NTU', sub: 'all filters, average' }, { label: 'Treated below 1 NTU', value: '98.6', unit: '% of hours', sub: 'target 99.5 %' }],
    main: { title: 'Run length of each filter', sub: 'h · 14 days', legend: [['Filter 6', 'bad', 1], ['Other filters, average', 'base', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 34, ramp: [0.6, -21], noise: 1.2, dec: 0 }, b: { base: 33.5, noise: 1, dec: 0 } }, 'fr'), unit: 'h', dec: 0, refs: [{ y: 20, label: 'Min 20 h', color: 'bad' }], series: [{ key: 'a', name: 'Filter 6', color: 'bad' }, { key: 'b', name: 'Others', color: 'base' }] },
    finding: { agent: 'WTP Process Agent', lines: ['Filter 6 runs 13 h against 34 h. The bed stays dirty after backwash (0.95 m clean-bed head loss) and the camera shows uneven air scour.', 'Take it out after this run, clear the air lateral and nozzles, break the mud balls and top up 80 mm of sand.'], facts: [['Backwashes a day', '1.9 · normal 0.7', 'warn'], ['Extra wash water', '0.15 ML a day'], ['Sand loss, estimated', '80 mm']], actions: ['Filter 6 out after run', 'Air lateral check', 'Core sample'] },
    rows: [[
      { title: 'Clean-bed head loss after backwash', sub: 'm · each filter', kind: 'chart', data: cats(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'], [0.44, 0.46, 0.43, 0.48, 0.45, 0.95, 0.47, 0.44]).map(d => ({ ...d, st: d.v > 0.7 ? 'bad' : undefined })), colorBy: true, unit: 'm', dec: 2, refs: [{ y: 0.7, label: 'Limit 0.70', color: 'bad' }] },
      { title: 'Filtered turbidity', sub: 'NTU · each filter, now', kind: 'chart', data: cats(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8'], [0.28, 0.31, 0.33, 0.30, 0.29, 0.52, 0.31, 0.30]).map(d => ({ ...d, st: d.v > 0.5 ? 'warn' : undefined })), colorBy: true, unit: 'NTU', dec: 2 },
      { title: 'Backwash water by month', sub: '% of output', kind: 'chart', data: months(now, { v: { base: 2.8, drift: -0.4, noise: 0.1, dec: 1 } }, 'bw'), unit: '%', dec: 1 }]],
  }),
  'nrw-pumping': now => ({
    tiles: [{ label: 'Non-revenue water', value: '26.5', unit: '%', sub: 'target 20 % · was 31' }, { label: 'Night flow', value: '1,850', unit: 'm³/h', sub: '42 DMAs' }, { label: 'Worst tail pressure', value: '11', unit: 'm', sub: 'min 7 m' }, { label: 'DP-03 efficiency', value: '64', unit: '%', sub: 'design 80 %', st: 'bad' }, { label: 'NRW value', value: '₹1.9', unit: 'crore / month', sub: 'at ₹12 per kL' }],
    main: { title: 'Non-revenue water', sub: '% · 12 months', kind: 'chart', data: months(now, { v: { base: 31, drift: -4.5, noise: 0.4, dec: 1 } }, 'nrw'), unit: '%', dec: 1, yDomain: [15, 35], refs: [{ y: 20, label: 'Target 20 %', color: 'bad' }] },
    finding: { agent: 'Pumping & Energy Agent', lines: ['DP-03 runs at 64 % with its delivery valve 55 % open; the wear rings are 4 years old. It takes 115 kW more than it needs.', 'Open the valve, hold zone pressure with the VFD on DP-02, and change the wear rings in the next low-demand week.'], facts: [['DP-03 extra power', '115 kW', 'warn'], ['Valve opening', '55 %'], ['Saving', '₹7.6 lakh a month']], actions: ['Open DP-03 valve', 'VFD on DP-02', 'Wear ring change'] },
    rows: [[
      { title: 'Night flow by DMA, worst 6', sub: 'm³/h above the legitimate night use', kind: 'rows', data: cats(['DMA-17', 'DMA-04', 'DMA-29', 'DMA-11', 'DMA-35', 'DMA-22'], [96, 74, 61, 48, 42, 38]), unit: 'm³/h' },
      { title: 'Pump operating points', sub: 'flow as % of best point', kind: 'chart', data: cats(['DP-01', 'DP-02', 'DP-03', 'RWP-01', 'RWP-02'], [98, 101, 62, 96, 97]).map(d => ({ ...d, st: d.v < 80 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 0, yDomain: [40, 120], refs: [{ y: 100, label: 'Best point', color: 'base' }] },
      { title: 'Leaks fixed by month', sub: 'count', kind: 'chart', data: months(now, { v: { base: 60, drift: 50, noise: 8, dec: 0 } }, 'lk'), unit: 'leaks', dec: 0 }]],
  }),
  'zld-membranes': now => ({
    tiles: [{ label: 'RO-1 differential pressure', value: '3.4', unit: 'bar', sub: 'clean 2.2 · limit 3.0', st: 'bad' }, { label: 'RO-1 permeate flow', value: '86', unit: '%', sub: 'normalised · min 90', st: 'warn' }, { label: 'RO recovery', value: '74', unit: '%', sub: 'design 76 %' }, { label: 'MEE steam economy', value: '3.9', unit: 'kg/kg', sub: 'min 3.4' }, { label: 'Extra MEE steam', value: '2.7', unit: 't / day', sub: 'from more reject' }],
    main: { title: 'RO-1 differential pressure and permeate flow', sub: '14 days', legend: [['ΔP, bar × 10', 'bad', 1], ['Normalised permeate flow, %', 'main', 1]], kind: 'trend', hours: false, data: days(now, 14, { d: { base: 22, ramp: [0.28, 12], noise: 0.4, dec: 1 }, n: { base: 100, ramp: [0.28, -14], noise: 0.5, dec: 1 } }, 'ro'), unit: '', dec: 1, refs: [{ y: 30, label: 'ΔP limit 3.0', color: 'bad' }], series: [{ key: 'd', name: 'ΔP × 10', color: 'bad' }, { key: 'n', name: 'Permeate flow %' }] },
    finding: { agent: 'ZLD & Membrane Agent', lines: ['Stage 1 of RO-1 is biofouled: the biocide pump has not dosed for 11 days. Salt passage is unchanged, so it is not scale.', 'Clean in place in the next 24 hours, alkaline then acid, and repair the biocide pump. Keep RO-2 at full load.'], facts: [['ΔP rise', '+55 % from clean', 'bad'], ['Biocide pump', 'zero stroke 11 days', 'bad'], ['Salt passage', 'unchanged']], actions: ['CIP on RO-1', 'Repair biocide pump', 'RO-2 full load'] },
    rows: [[
      { title: 'ΔP by stage', sub: 'bar · RO-1 now against clean', kind: 'chart', data: cats(['Stage 1', 'Stage 2', 'Stage 3'], { n: [1.9, 0.9, 0.6], c: [1.0, 0.7, 0.5] }), unit: 'bar', dec: 1, series: [{ key: 'n', name: 'Now', color: 'bad' }, { key: 'c', name: 'Clean', color: 'base' }], legend: [['Now', 'bad'], ['Clean', 'base']] },
      { title: 'Water balance today', sub: 'm³/day', kind: 'rows', data: cats(['Treated effluent to RO', 'RO permeate reused', 'RO reject to MEE', 'MEE condensate reused', 'Salt to TSDF (t)'], [5600, 4140, 1460, 1330, 38]), unit: '' },
      { title: 'Membrane cleans by month', sub: 'CIP count', kind: 'chart', data: months(now, { v: { base: 3, noise: 0.8, dec: 0 } }, 'cip'), unit: 'cleans', dec: 0 }]],
  }),
});

export default {
  'ocems-compliance': OcemsCompliance, 'filter-gallery': FilterGallery, 'sbr-basins': SbrBasins, 'complex-flow': ComplexFlow, 'wtp-process': WtpProcess, 'stp-flow': StpFlow, 'cetp-zld': CetpZld,
  'water-cameras': WaterCams, ...boards,
};
