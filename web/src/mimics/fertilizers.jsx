/* Smart Fertilizers (Dhanvarsha Fertilisers, Haldia): granule camera granulometry, bagging lines OEE, complex flows, camera wall, bag camera and boards. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, HBar, nf, R, EventCard } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeWall, makeInspect } from './gen-vision.jsx';
import { makeBoards } from './gen-board.jsx';
import { hours, days, months, cats } from '../shared/analytics/gen.js';

/* ---------------- granule camera: size distribution, trend and the recycle loop ---------------- */
const SIZES = ['< 1', '1–2', '2–3', '3–4', '4–5', '5–6', '> 6'];
const NORMAL = [1, 3, 46, 46, 3, 0.7, 0.3];
function psd(k) { const now = [1.5, 4.5, 41, 43, 6.5, 2.5, 1]; return NORMAL.map((v, i) => +(v + (now[i] - v) * k).toFixed(1)); }
function GranuleView({ c }) {
  const m = useMimic(); const on = m.read('GRN-01', 'onspec').v ?? 84; const k = Math.min(1, Math.max(0, (92 - on) / 8));
  const dist = psd(k); const rec = m.read('GRN-01', 'recycle'); const mr = m.read('GRN-01', 'mr'); const over = m.read('GRN-01', 'over');
  const grains = Array.from({ length: 150 }, (_, i) => { const big = R(`gb${i}`) < 0.03 + 0.08 * k; const small = R(`gs${i}`) < 0.05; return { x: 24 + R(`gx${i}`) * 400, y: 74 + R(`gy${i}`) * 196, r: big ? 6.5 + 2 * R(`gr${i}`) : small ? 1.6 : 3.2 + 1.2 * R(`gr${i}`), big }; });
  const hX = 470, hW = 440, hY = 270, bw = hW / SIZES.length;
  const trend = Array.from({ length: 48 }, (_, i) => { const f = Math.max(0, (i - 12) / 36); return { on: 92 - (92 - on) * Math.pow(f, 1.2) + 0.6 * (R(`to${i}`) - 0.5), ov: 4 + ((over.v ?? 10) - 4) * Math.pow(f, 1.2) + 0.4 * (R(`tv${i}`) - 0.5) }; });
  const tX = 26, tW = 420, tY = 372, tH = 104; const yOn = v => tY + tH - (v - 75) / 25 * tH;
  return <g>
    <Title x={16} y={28}>NPK granule size · the camera on the product belt measures every granule, every 10 seconds</Title>
    <rect x={12} y={40} width={450} height={268} rx="8" style={{ fill: '#16191c' }} />
    <text x={24} y={60} style={{ ...T(10, 700, '#d8dde2'), ...MONO }}>● REC · GRN-CAM-01 · product belt after the screens</text>
    <rect x={20} y={68} width={434} height={208} style={{ fill: '#2a2d30' }} />
    {grains.map((g, i) => <g key={i}><circle cx={g.x} cy={g.y} r={g.r} style={{ fill: g.big ? '#c9b48a' : '#b8a57e', stroke: '#6b5d42', strokeWidth: 0.5 }} />
      {g.big && k > 0.2 && <rect x={g.x - g.r - 3} y={g.y - g.r - 3} width={2 * g.r + 6} height={2 * g.r + 6} style={{ fill: 'none', stroke: '#ff6b6b', strokeWidth: 1.2 }} />}</g>)}
    <text x={24} y={296} style={{ ...T(10, 400, '#aab3bc'), ...MONO }}>{grains.length * 40} granules a frame · red box = above 4 mm</text>
    <text x={450} y={296} textAnchor="end" style={{ ...T(10, 700, k > 0.2 ? '#ff8a8a' : '#7fd18b'), ...MONO }}>{k > 0.2 ? 'OVERSIZE' : 'ON SIZE'}</text>

    <Panel x={474} y={40} w={454} h={268} title="Size distribution now" sub="% by mass · bars now · outline normal" />
    <rect x={hX + 2 * bw} y={hY - 190} width={2 * bw} height={190} style={{ fill: 'rgba(48,164,108,.08)' }} /><text x={hX + 3 * bw} y={hY - 176} textAnchor="middle" style={T(9.5, 700, GOOD)}>on size 2–4 mm</text>
    {dist.map((v, i) => { const h = v * 3.0; const nh = NORMAL[i] * 3.0; const bad = (i >= 4 && v > NORMAL[i] * 1.5) || (i <= 1 && v > NORMAL[i] * 1.4);
      return <g key={i}><rect x={hX + i * bw + 10} y={hY - h} width={bw - 20} height={h} rx="2" style={{ fill: bad ? BAD : 'var(--m-edge)' }} />
        <rect x={hX + i * bw + 10} y={hY - nh} width={bw - 20} height={nh} style={{ fill: 'none', stroke: '#33475b', strokeDasharray: '3 2' }} />
        <text x={hX + i * bw + bw / 2} y={hY - Math.max(h, nh) - 5} textAnchor="middle" style={{ ...T(10, 700, bad ? BAD : 'var(--m-text)'), ...NUM }}>{nf(v, 1)}</text>
        <text x={hX + i * bw + bw / 2} y={hY + 16} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>{SIZES[i]} mm</text></g>; })}

    <Panel x={12} y={320} w={450} h={270} title="Last 24 hours" sub="% on size and % oversize" />
    {[90, 80].map(v => <g key={v}><line x1={tX} y1={yOn(v)} x2={tX + tW} y2={yOn(v)} style={{ stroke: v === 90 ? BAD : 'var(--m-eq-3)', strokeDasharray: v === 90 ? '4 3' : '' }} /><text x={tX + tW + 4} y={yOn(v) + 3} style={T(8.5, 400, v === 90 ? BAD : MUT)}>{v}</text></g>)}
    <polyline points={trend.map((d, i) => `${tX + i * tW / 47},${yOn(d.on)}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
    {trend.map((d, i) => <rect key={i} x={tX + i * tW / 47 - 3} y={tY + tH + 50 - d.ov * 4} width={6} height={d.ov * 4} style={{ fill: d.ov > 7 ? BAD : '#a9c7ef' }} />)}
    <text x={tX} y={364} style={T(10, 700)}>On size %</text><text x={tX} y={tY + tH + 66} style={T(9.5, 400, MUT)}>oversize % · 30-minute bars · −24 h to now</text>

    <Panel x={474} y={320} w={454} h={270} title="Granulation loop" sub="where the oversize goes" />
    {[['GRN-01', 'Granulator', 494, 380], ['DRY-01', 'Dryer and cooler', 640, 380], ['GRN-01', 'Screens', 786, 380], ['GRN-01', 'Crusher', 786, 490]].map(([a, l, x, y]) => <g key={l} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={120} height={44} rx="6" style={{ fill: l === 'Crusher' && k > 0.2 ? 'var(--bad-soft)' : 'var(--bg)', stroke: l === 'Crusher' && k > 0.2 ? BAD : 'var(--m-eq-3)', strokeWidth: l === 'Crusher' && k > 0.2 ? 1.8 : 1 }} />
      <text x={x + 60} y={y + 27} textAnchor="middle" style={T(11, 700, l === 'Crusher' && k > 0.2 ? BAD : 'var(--m-text)')}>{l}</text></g>)}
    {[['M614 402 h22', ''], ['M760 402 h22', ''], ['M846 424 v62', 'oversize'], ['M786 512 h-232 v-84', 'recycle']].map(([d, l], i) => <g key={i}><path d={d} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 2.2 }} markerEnd="url(#fz-arr)" /></g>)}
    <defs><marker id="fz-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" style={{ fill: 'var(--m-edge)' }} /></marker></defs>
    <path d="M906 402 h14" style={{ stroke: GOOD, strokeWidth: 2.2 }} /><text x={920} y={372} textAnchor="end" style={T(9, 700, GOOD)}>product →</text>
    <text x={852} y={460} style={T(9.5, 400, MUT)}>oversize</text><text x={560} y={506} style={T(9.5, 400, MUT)}>recycle and fines</text>
    {[['Crusher gap', k > 0.2 ? '6.5 mm' : '4.5 mm', 'set 4.5 · shift check', k > 0.2 ? 'bad' : 'good'], ['Recycle ratio', nf(rec.v, 1), 'max 4.2', rec.st], ['Mole ratio N : P', nf(mr.v, 2), 'band 1.76–1.90', mr.st]].map(([l, v, s, st], i) =>
      <g key={l}><text x={494 + i * 144} y={556} style={T(9.5, 400, MUT)}>{l}</text><text x={494 + i * 144} y={574} style={{ ...T(13, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)'), ...NUM }}>{v}</text>
        <text x={494 + i * 144} y={586} style={T(8.5, 400, MUT)}>{s}</text></g>)}

    <LiveTile a="GRN-01" t="onspec" x={940} y={40} w={160} h={62} label="On size 2–4 mm" sub="min 90 %" />
    <LiveTile a="GRN-01" t="over" x={1108} y={40} w={160} h={62} label="Oversize above 4 mm" sub="max 7 %" />
    <LiveTile a="GRN-01" t="rate" x={940} y={110} w={160} h={62} label="NPK made" sub="plan 2,400 t/d" />
    <LiveTile a="DRY-01" t="moist" x={1108} y={110} w={160} h={62} label="Product moisture" sub="max 1.5 %" />
    <EventCard c={c} a="GRN-01" ev="fz1" x={940} y={182} w={328} h={408} n={48} />
    <Panel x={12} y={602} w={1256} h={146} title="How the camera measures size" />
    {['A camera with line lights looks down on the product belt after the screens; each frame holds about 6,000 granules.', 'Each granule is outlined and its size worked out from its area; overlapping granules are split by shape.', 'The size curve is checked against a sieve test every shift: agreement within ±1.5 % on size.', 'Before: one sieve test every 2 hours by the lab. Now: a size curve every 10 seconds, so the crusher and slurry are fixed in minutes.'].map((l, i) =>
      <text key={i} x={26 + (i % 2) * 628} y={644 + Math.floor(i / 2) * 44} style={T(10.5)}>{i + 1}. {l.length > 96 ? l.slice(0, l.lastIndexOf(' ', 96)) : l}<tspan x={40 + (i % 2) * 628} dy="15">{l.length > 96 ? l.slice(l.lastIndexOf(' ', 96) + 1) : ''}</tspan></text>)}
  </g>;
}
function GranuleVision({ c }) { return <Mimic c={c} w={1280} h={760} note="size from the belt camera every 10 s; mole ratio and recycle from the DCS; crusher gap from the shift check"><GranuleView c={c} /></Mimic>; }

/* ---------------- bagging lines OEE ---------------- */
function BaggingView({ c }) {
  const m = useMimic();
  const lines = [['BAG-01', 'Line 1 · urea'], ['BAG-02', 'Line 2 · urea'], ['BAG-03', 'Line 3 · NPK'], ['BAG-04', 'Line 4 · NPK']].map(([a, n]) => {
    const oee = m.read(a, 'oee').v ?? 80; const rate = m.read(a, 'rate').v ?? 1150; const rej = m.read(a, 'rej').v ?? 0.6;
    const Q = 1 - rej / 100; const P = Math.min(0.99, rate / 1200); const A = Math.min(0.995, oee / 100 / (P * Q)); return { a, n, oee, rate, rej, A, P, Q, st: m.assetState(a) }; });
  const l2 = lines[1]; const k = Math.min(1, Math.max(0, (82 - l2.oee) / 16));
  return <g>
    <Title x={16} y={28}>Bagging lines OEE · four lines of 50 kg bags, availability, speed and quality, with camera rejects</Title>
    {lines.map((l, i) => { const x = 12 + i * 232; const bad = l.st === 'bad'; const col = bad ? BAD : l.st === 'warn' ? WARN_T : 'var(--m-text)';
      return <g key={l.a} onClick={() => m.select(l.a)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={44} width={220} height={250} rx="8" style={{ fill: bad ? 'var(--bad-soft)' : 'var(--bg)', stroke: bad ? BAD : 'var(--m-eq-3)', strokeWidth: bad ? 1.8 : 1 }} />
        <text x={x + 14} y={66} style={{ ...T(9.5, 700, MUT), ...MONO }}>{l.a}</text><text x={x + 14} y={84} style={T(12.5, 700)}>{l.n}</text>
        <text x={x + 14} y={124} style={{ ...T(32, 700, col), ...NUM }}>{nf(l.oee, 0)}<tspan style={T(14, 400, MUT)}> % OEE</tspan></text>
        {[['Availability', l.A], ['Speed', l.P], ['Quality', l.Q]].map(([lb, f], j) => <g key={lb}><text x={x + 14} y={154 + j * 30} style={T(10, 400, MUT)}>{lb}</text>
          <text x={x + 206} y={154 + j * 30} textAnchor="end" style={{ ...T(11, 700, f < 0.85 ? BAD : f < 0.93 ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(f * 100, 1)} %</text>
          <HBar x={x + 14} y={160 + j * 30} w={192} h={6} f={f} col={f < 0.85 ? BAD : f < 0.93 ? WARN : 'var(--m-edge)'} /></g>)}
        <line x1={x + 14} y1={244} x2={x + 206} y2={244} style={{ stroke: 'var(--m-eq-2)' }} />
        <text x={x + 14} y={266} style={T(9.5, 400, MUT)}>Bags an hour</text><text x={x + 14} y={282} style={{ ...T(13, 700), ...NUM }}>{nf(l.rate, 0)}</text>
        <text x={x + 120} y={266} style={T(9.5, 400, MUT)}>Rejects</text><text x={x + 120} y={282} style={{ ...T(13, 700, l.rej > 1.5 ? BAD : 'var(--m-text)'), ...NUM }}>{nf(l.rej, 1)} %</text>
      </g>; })}
    <Panel x={12} y={306} w={450} h={442} title="Line 2 stops by station" sub="this shift · count and minutes" />
    {[['Sewing head · thread break', 6 + Math.round(30 * k), 4 + Math.round(48 * k)], ['Spilled bag cleared', 3 + Math.round(24 * k), 3 + Math.round(30 * k)], ['Bag placer misfeed', 5, 9], ['Check-weigher reject', 4, 3], ['Palletiser', 2, 6], ['Product hopper empty', 1, 7]].map(([l, n, mins], i) => { const y = 352 + i * 54; const top = i < 2 && k > 0.3;
      return <g key={l}><text x={26} y={y} style={T(11, top ? 700 : 400, top ? BAD : 'var(--m-text)')}>{l}</text><text x={448} y={y} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{n} stops · {mins} min</text>
        <HBar x={26} y={y + 8} w={422} h={10} f={Math.min(1, mins / 60)} col={top ? BAD : 'var(--m-edge)'} /></g>; })}
    <text x={26} y={700} style={T(10.5)}>Six stops an hour on line 2 come from one station: the sewing head.</text>
    <text x={26} y={718} style={T(10.5, 400, MUT)}>Needle changed 9 days ago · standard 5 days.</text>
    <Panel x={474} y={306} w={454} h={210} title="Rejected bags by class" sub="camera after the sewing head · this shift" />
    {[['Open or skipped stitching', 12 + Math.round(170 * k), 'BAG-02'], ['Print not readable', 14, 'BAG-03'], ['Torn bag', 9, 'BAG-01'], ['Weight out of limit', 11, 'BAG-04'], ['Bag folded at mouth', 6, 'BAG-02']].map(([l, n, ln], i) => { const y = 350 + i * 32; const top = i === 0 && k > 0.3;
      return <g key={l}><text x={488} y={y} style={T(10.5, top ? 700 : 400, top ? BAD : 'var(--m-text)')}>{l}</text><text x={720} y={y} style={{ ...T(9.5, 400, MUT), ...MONO }}>{ln}</text>
        <text x={914} y={y} textAnchor="end" style={{ ...T(11, 700), ...NUM }}>{n}</text><HBar x={780} y={y - 8} w={100} h={8} f={Math.min(1, n / 200)} col={top ? BAD : 'var(--m-edge)'} /></g>; })}
    <Panel x={474} y={528} w={454} h={220} title="Rake for Odisha · 2,800 t by 18:00" sub="urea from lines 1 and 2" />
    {(() => { const loaded = 1620 - Math.round(140 * k); const proj = k > 0.3 ? 2660 : 2850; return <g>
      <HBar x={488} y={572} w={360} h={14} f={loaded / 2800} col="var(--brand)" /><text x={858} y={584} style={{ ...T(12, 700), ...NUM }}>{nf(loaded, 0)} t</text>
      <line x1={488 + 360 * proj / 2800} y1={566} x2={488 + 360 * proj / 2800} y2={592} style={{ stroke: proj < 2800 ? BAD : GOOD, strokeWidth: 2 }} />
      <text x={488} y={614} style={T(10.5)}>At the current rate: <tspan style={{ ...T(10.5, 700, proj < 2800 ? BAD : GOOD), ...NUM }}>{nf(proj, 0)} t by 18:00</tspan>{proj < 2800 ? ' · 140 t short' : ' · on time'}</text>
      <text x={488} y={640} style={T(10.5)}>With line 2 fixed and 20 % moved to line 1: <tspan style={T(10.5, 700, GOOD)}>on time at 17:20</tspan></text>
      <text x={488} y={666} style={T(10.5, 400, MUT)}>Demurrage after 18:00: ₹1.2 lakh an hour</text>
      <Tile x={488} y={676} w={136} h={62} label="Bag weight spread" value={nf(m.read('BAG-02', 'wsd').v, 0)} unit="g" sub="1σ · max 120" />
      <Tile x={634} y={676} w={136} h={62} label="Giveaway, all lines" value="38" unit="g/bag" sub="₹0.9 lakh a day" />
      <Tile x={780} y={676} w={134} h={62} label="Bags today" value="61,400" unit="" sub="plan 66,000" st={k > 0.3 ? 'warn' : 'good'} /></g>; })()}
    <LiveTile a="BAG-02" t="oee" x={940} y={44} w={160} h={62} label="Line 2 OEE" sub="target 85 %" />
    <LiveTile a="BAG-02" t="rej" x={1108} y={44} w={160} h={62} label="Line 2 rejects" sub="limit 1.5 %" />
    <Tile x={940} y={114} w={160} h={62} label="All lines OEE" value={nf(lines.reduce((s, l) => s + l.oee, 0) / 4, 1)} unit="%" sub="target 85 %" st="warn" />
    <LiveTile a="BAG-01" t="rate" x={1108} y={114} w={160} h={62} label="Line 1 speed" sub="bags an hour" />
    <EventCard c={c} a="BAG-02" ev="fz5" x={940} y={186} w={328} h={562} n={48} />
  </g>;
}
function BaggingOee({ c }) { return <Mimic c={c} w={1280} h={760} note="bags and stops from the line PLCs; rejects from the bag camera; dispatch from SAP"><BaggingView c={c} /></Mimic>; }

/* ---------------- flows ---------------- */
const FertFlow = makeFlow({ title: 'Complex flow · natural gas to bagged urea and NPK', note: 'DCS, condition monitoring and camera values',
  zones: [
    { label: 'AMMONIA', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'REF-01', kind: 'furnace', label: 'Primary reformer', vals: [['skin', 'Tube skin'], ['out', 'Outlet']] }, { a: 'CO2R-01', kind: 'column', label: 'CO₂ removal', vals: [['slip', 'CO₂ slip']] }, { a: 'SGC-01', kind: 'compressor', label: 'Syngas compressor', vals: [['vib', 'Vibration'], ['brg', 'Thrust bearing']] }, { a: 'NH3-01', kind: 'reactor', label: 'Ammonia converter', vals: [['nh3', 'Ammonia'], ['conv', 'Conversion']] }] },
    { label: 'UREA', x: 12, y: 346, w: 452, h: 300, units: [{ a: 'UR-01', kind: 'reactor', label: 'Urea synthesis', vals: [['rate', 'Urea'], ['nc', 'NH₃ : CO₂']] }, { a: 'PRL-01', kind: 'column', label: 'Prilling tower', vals: [['dust', 'Dust'], ['size', 'Prill size']] }] },
    { label: 'NPK AND BAGGING', x: 476, y: 346, w: 452, h: 300, units: [{ a: 'GRN-01', kind: 'drum', label: 'Granulator', vals: [['onspec', 'On size'], ['recycle', 'Recycle']] }, { a: 'BAG-02', kind: 'packer', label: 'Bagging line 2', vals: [['oee', 'OEE'], ['rej', 'Rejects']] }] }],
  side: { title: 'Complex now', tiles: [['GRN-01', 'onspec', 'NPK on size', 'min 90 %'], ['BAG-02', 'rej', 'Line 2 rejects', 'limit 1.5 %'], ['SGC-01', 'vib', 'Syngas compressor', 'alarm 63 µm'], ['GRID-01', 'gas', 'Energy per t NH₃', 'GJ/t']], event: 'GRN-01', eventH: 250,
    notes: ['A trip of the syngas compressor stops ammonia and urea: about ₹3.5 crore of product a day.'] } });
const AmmoniaUrea = makeFlow({ title: 'Ammonia and urea plants · reforming, synthesis and prilling', note: 'DCS and condition monitoring values; tube skin from the IR cameras',
  zones: [
    { label: 'AMMONIA PLANT', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'REF-01', kind: 'furnace', label: 'Primary reformer', vals: [['skin', 'Tube skin'], ['sc', 'Steam : carbon']] }, { a: 'SEC-01', kind: 'reactor', label: 'Secondary reformer', vals: [['slip', 'CH₄ slip'], ['out', 'Outlet']] }, { a: 'CO2R-01', kind: 'column', label: 'CO₂ removal', vals: [['slip', 'CO₂ slip'], ['steam', 'Steam']] }, { a: 'SGC-01', kind: 'compressor', label: 'Syngas compressor', vals: [['vib', 'Vibration'], ['axial', 'Axial']] }, { a: 'NH3-01', kind: 'reactor', label: 'Converter', vals: [['conv', 'Conversion'], ['bed', 'Bed 1 outlet']] }] },
    { label: 'UREA PLANT AND STORAGE', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'CO2C-01', kind: 'compressor', label: 'CO₂ compressor', vals: [['vib', 'Vibration'], ['brg', 'Bearing']] }, { a: 'UR-01', kind: 'reactor', label: 'HP synthesis and stripper', vals: [['nc', 'NH₃ : CO₂'], ['conv', 'Conversion'], ['strip', 'Stripper']] }, { a: 'PRL-01', kind: 'column', label: 'Prilling tower', vals: [['dust', 'Dust'], ['biuret', 'Biuret']] }, { a: 'TK-01', kind: 'tank', label: 'Ammonia storage', vals: [['level', 'Level'], ['leak', 'Detector']] }] }],
  side: { title: 'Ammonia and urea', tiles: [['SGC-01', 'vib', 'Syngas compressor HP', 'alarm 63 µm'], ['REF-01', 'skin', 'Hottest tube', 'limit 920 °C'], ['NH3-01', 'nh3', 'Ammonia', 't/d'], ['PRL-01', 'dust', 'Tower dust', 'limit 50']], event: 'SGC-01', eventH: 250,
    notes: ['Ammonia carry-over from the methanator outlet is 40 % above normal: it fouls the compressor wheels.'] } });
const NpkPlant = makeFlow({ title: 'NPK granulation train and bagging lines', note: 'DCS values; size and rejects from the cameras',
  zones: [
    { label: 'GRANULATION', x: 12, y: 44, w: 916, h: 290, units: [{ a: 'GRN-01', kind: 'reactor', label: 'Pre-neutraliser', vals: [['mr', 'Mole ratio']] }, { a: 'GRN-01', kind: 'drum', label: 'Granulator', vals: [['recycle', 'Recycle'], ['rate', 'NPK']] }, { a: 'DRY-01', kind: 'dryer', label: 'Dryer and cooler', vals: [['moist', 'Moisture'], ['temp', 'Temperature']] }, { a: 'GRN-01', kind: 'screen', label: 'Screens and crusher', vals: [['onspec', 'On size'], ['over', 'Oversize']] }] },
    { label: 'BAGGING', x: 12, y: 346, w: 916, h: 300, units: [{ a: 'BAG-01', kind: 'packer', label: 'Line 1 · urea', vals: [['oee', 'OEE'], ['rej', 'Rejects']] }, { a: 'BAG-02', kind: 'packer', label: 'Line 2 · urea', vals: [['oee', 'OEE'], ['rej', 'Rejects']] }, { a: 'BAG-03', kind: 'packer', label: 'Line 3 · NPK', vals: [['oee', 'OEE'], ['rej', 'Rejects']] }, { a: 'BAG-04', kind: 'packer', label: 'Line 4 · NPK', vals: [['oee', 'OEE'], ['rej', 'Rejects']] }], link: false }],
  side: { title: 'NPK and bagging', tiles: [['GRN-01', 'onspec', 'On size 2–4 mm', 'min 90 %'], ['GRN-01', 'recycle', 'Recycle ratio', 'max 4.2'], ['BAG-02', 'oee', 'Line 2 OEE', 'target 85 %'], ['BAG-02', 'rej', 'Line 2 rejects', 'limit 1.5 %']], event: 'BAG-02', eventH: 250,
    notes: ['Each point of recycle ratio above 3.5 takes about 120 t a day off the granulator.'] } });

/* ---------------- cameras ---------------- */
const FertVision = makeWall({ title: 'Complex vision · granules, bags, reformer IR, prill plume, ammonia leaks and PPE',
  cams: [
    { id: 'GRN-CAM-01', a: 'GRN-01', t: 'onspec', scene: 'belt', o: { colour: '#c9b48a' }, title: 'Granule camera · product belt', loc: 'NPK plant · after the screens', good: 'On size', bad: 'Oversize', det: ['Oversize 10 %', 'On size 92 %'], status: r => `On size ${nf(r.v, 1)} % · min 90 %` },
    { id: 'BAG-CAM-02', a: 'BAG-02', t: 'rej', scene: 'parts', o: { shape: 'bag', colour: '#e8e4d8', mark: '50 kg' }, title: 'Bag camera · after the sewing head', loc: 'Bagging line 2', good: 'Bag closed', bad: 'Open stitching', det: ['Open stitching 0.91', 'Bag closed'], status: r => `Rejects ${nf(r.v, 1)} % · limit 1.5 %` },
    { id: 'REF-IR-4', a: 'REF-01', t: 'skin', scene: 'thermalGrid', o: { rows: 4, cols: 12, hot: [[3, 4], [3, 5]], warm: [[3, 3], [3, 6]] }, title: 'Reformer IR camera · row 4', loc: 'Primary reformer · peep door 4W', good: 'Tubes even', bad: 'Hot tubes', det: ['Tubes 41–46 hot', 'Tubes even'], status: r => `Hottest tube ${nf(r.v, 0)} °C · limit 920` },
    { id: 'PRL-PLUME', a: 'PRL-01', t: 'dust', scene: 'smoke', o: { kind: 'stack' }, title: 'Prill tower plume', loc: 'Urea plant · tower top', good: 'Light plume', bad: 'Dense plume', det: ['Dense plume', 'Light plume'], status: r => `Tower dust ${nf(r.v, 0)} mg/Nm³ · limit 50` },
    { id: 'NH3-OGI', a: 'TK-01', t: 'leak', scene: 'leak', o: { fluid: '#cfe3f0' }, title: 'Ammonia gas camera · storage', loc: 'Ammonia tank TK-01 · pump bay', good: 'No plume', bad: 'Gas plume', det: ['Gas plume', 'No plume 0.97'], status: r => `Highest detector ${nf(r.v, 0)} ppm · alarm 25` },
    { id: 'PPE-BAG', scene: 'ppe', o: { forklift: true }, title: 'Bagging hall · forklifts and people', loc: 'Bagging hall · rake loading bay', good: 'Clear', bad: 'Person near forklift', det: ['Person near forklift', 'Clear · vests on'], status: () => 'Pedestrian lanes clear · vests on' },
  ] });
const BagInspection = makeInspect({ title: 'Bag camera · stitching, print and weight on bagging line 2',
  cam: { id: 'BAG-CAM-02', a: 'BAG-02', t: 'rej', scene: 'parts', o: { shape: 'bag', colour: '#e8e4d8', mark: '50 kg' }, force: 'bad', title: 'Bag camera · after the sewing head', loc: 'Bagging line 2 · 1,150 bags an hour', good: 'Bag closed', bad: 'Open stitching', det: ['Open stitching 0.91', 'Bag closed 0.98'] },
  tiles: [['BAG-02', 'rej', 'Rejected bags', 'limit 1.5 %'], ['BAG-02', 'oee', 'Line 2 OEE', 'target 85 %'], ['BAG-02', 'rate', 'Bags an hour', 'design 1,200'], ['BAG-02', 'wsd', 'Weight spread 1σ', 'max 120 g']],
  defects: [['Open or skipped stitching', 182, 40], ['Print not readable', 14], ['Weight out of limit', 11], ['Torn bag', 9], ['Bag folded at mouth', 6]],
  decision: ['Accept · to palletiser', 'Reject · open stitching pushed off'],
  stats: [['Bags this shift', ['7,400', '', 'line 2']], ['Rejected', ['2.8', '%', 'limit 1.5 %', 'bad']], ['Thread breaks', ['6', '', 'this shift', 'warn']], ['Model', ['99.1', '%', 'agreement with hand check']], ['Frame to push-off', ['0.3', 's', '']]],
  how: ['A camera above the conveyor sees every bag mouth after the sewing head.', 'The stitch line is followed end to end; a gap over 15 mm or a skipped run is a reject.', 'The print is read for grade, batch and MRP; the check-weigher adds the weight.', 'Rejects above 1.5 % in 15 minutes call the line fitter with the likely cause.'] });

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'npk-quality': now => ({
    tiles: [{ label: 'On size 2–4 mm', value: '84', unit: '%', sub: 'min 90', st: 'bad' }, { label: 'Oversize', value: '10', unit: '%', sub: 'max 7', st: 'bad' }, { label: 'Recycle ratio', value: '4.4', unit: '', sub: 'max 4.2', st: 'bad' }, { label: 'NPK today', value: '2,190', unit: 't', sub: 'plan 2,400', st: 'warn' }, { label: 'Assay N-P-K', value: '10.1-26.2-26.0', unit: '', sub: 'grade 10-26-26' }],
    main: { title: 'Granules on size', sub: '% · 24 h · from the belt camera', kind: 'trend', data: hours(now, 24, { v: { base: 92, drift: -8, noise: 0.4, dec: 1, curve: 1.4 } }, 'ons'), unit: '%', dec: 1, yDomain: [80, 96], refs: [{ y: 90, label: 'Min 90', color: 'bad' }] },
    finding: { agent: 'NPK Agent', lines: ['The crusher gap has worn open to 6.5 mm and the slurry mole ratio has drifted to 1.74: big, wet granules pass and the recycle loop is overloaded.', 'Reset the gap to 4.5 mm and raise pre-neutraliser ammonia 3 %.'], facts: [['Crusher gap', '6.5 mm · set 4.5', 'bad'], ['Mole ratio', '1.74 · band 1.76–1.90', 'bad'], ['Product lost', '120 t a day']], actions: ['Reset crusher gap', 'Ammonia +3 %'] },
    rows: [[
      { title: 'Size distribution', sub: '% by mass · now', kind: 'chart', data: cats(SIZES.map(s => `${s} mm`), psd(1)).map((d, i) => ({ ...d, st: (i >= 4 || i <= 1) ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 1 },
      { title: 'On size against crusher gap', sub: '% · by gap · 90 days', kind: 'chart', data: cats(['4.0', '4.5', '5.0', '5.5', '6.0', '6.5'], [93.1, 92.6, 91.2, 89.4, 87.1, 84.6]), unit: '%', dec: 1, yDomain: [80, 95] },
      { title: 'Assay by batch', sub: '% P₂O₅ · last 10 batches', kind: 'chart', data: cats(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], [26.3, 26.1, 26.2, 26.4, 26.2, 26.1, 26.3, 26.2, 26.0, 26.2]), unit: '%', dec: 1, yDomain: [25, 27], refs: [{ y: 25.8, label: 'Min 25.8', color: 'bad' }] }]],
  }),
  'bagging-dispatch': now => ({
    tiles: [{ label: 'All lines OEE', value: '76', unit: '%', sub: 'target 85', st: 'warn' }, { label: 'Line 2 OEE', value: '66', unit: '%', sub: 'line 1 at 82', st: 'bad' }, { label: 'Rejected bags', value: '2.8', unit: '%', sub: 'line 2 · limit 1.5', st: 'bad' }, { label: 'Rakes today', value: '3 of 4', unit: '', sub: 'Odisha rake at risk', st: 'warn' }, { label: 'Demurrage risk', value: '₹1.2', unit: 'lakh / h', sub: 'after 18:00' }],
    main: { title: 'Bagging OEE by hour', sub: 'all lines and line 2 · today', legend: [['All lines', 'main', 1], ['Line 2', 'soft', 1]], kind: 'trend', data: hours(now, 16, { a: { base: 80, drift: -4, noise: 1, dec: 0 }, b: { base: 82, drift: -16, noise: 1.5, dec: 0, curve: 1.3 } }, 'boe'), unit: '%', dec: 0, yDomain: [55, 90], refs: [{ y: 85, label: 'Target 85', color: 'bad' }], series: [{ key: 'a', name: 'All lines' }, { key: 'b', name: 'Line 2', color: 'soft' }] },
    finding: { agent: 'Dispatch Agent', lines: ['Line 2 skips stitches: a worn needle and drifting thread tension leave bags half-closed, and spilled bags stop the line 14 times an hour.', 'Change the needle at the next stop and move 20 % of urea to line 1 to load the Odisha rake by 18:00.'], facts: [['Open stitching', '2.8 % of bags', 'bad'], ['Needle age', '9 days · standard 5'], ['Rake', '140 t short at this rate', 'warn']], actions: ['Change needle', 'Move 20 % to line 1'] },
    rows: [[
      { title: 'OEE losses by line', sub: 'points of OEE · this shift', kind: 'rows', data: cats(['Line 2 · stops', 'Line 2 · rejects', 'Line 3 · speed', 'Line 4 · changeover', 'Line 1 · stops'], [12, 3, 6, 5, 4]), unit: 'points' },
      { title: 'Rejects by class', sub: 'bags · this shift · all lines', kind: 'rows', data: cats(['Open stitching', 'Print', 'Weight', 'Torn', 'Folded mouth'], [182, 14, 11, 9, 6]), unit: 'bags' },
      { title: 'Rakes loaded against plan', sub: 'last 7 days', kind: 'chart', data: cats(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [4, 4, 3, 4, 4, 3, 3]).map(d => ({ ...d, st: d.v < 4 ? 'warn' : undefined })), colorBy: true, unit: 'rakes', dec: 0, refs: [{ y: 4, label: 'Plan 4', color: 'bad' }] }]],
  }),
  'compressor-health': now => ({
    tiles: [{ label: 'Syngas HP vibration', value: '58', unit: 'µm', sub: 'alarm 63 · trip 100', st: 'warn' }, { label: 'At 1× running speed', value: '91', unit: '%', sub: 'of the vibration' }, { label: 'Thrust bearing', value: '88', unit: '°C', sub: 'alarm 110' }, { label: 'Days to shutdown', value: '18', unit: '', sub: 'rotor change planned' }, { label: 'Cost of a trip', value: '₹21', unit: 'crore', sub: '6-day rotor change' }],
    main: { title: 'Syngas compressor HP case vibration', sub: 'µm · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 32, dec: 0 } }, 'vib').map((d, i) => ({ ...d, v: Math.round(32 + 1.2 * (R(`vb${i}`) - 0.5) + (i > 19 ? 26 * Math.pow((i - 19) / 10, 1.4) : 0)) })), unit: 'µm', dec: 0, yDomain: [20, 110], refs: [{ y: 63, label: 'Alarm 63', color: 'bad' }, { y: 100, label: 'Trip 100', color: 'bad' }] },
    finding: { agent: 'Rotating Equipment Agent', lines: ['Vibration at 1× is rising and its phase is turning: uneven deposits on the HP wheels from ammonia carry-over.', 'Wash on stream with procedure RM-14 and fix the carry-over; slow the train 2 % if it passes 63 µm.'], facts: [['Rise', '32 → 58 µm in 10 days', 'warn'], ['Axial and thrust', 'steady'], ['Same pattern 2023', 'tripped at 100 µm']], actions: ['On-stream wash', 'Fix carry-over'] },
    rows: [[
      { title: 'Vibration by machine', sub: 'µm · now against alarm', kind: 'chart', data: cats(['SGC LP', 'SGC HP', 'CO₂ LP', 'CO₂ HP', 'Air', 'Refrig.'], [24, 58, 31, 28, 22, 19]).map(d => ({ ...d, st: d.v > 50 ? 'warn' : undefined })), colorBy: true, unit: 'µm', dec: 0, refs: [{ y: 63, label: 'Alarm', color: 'bad' }] },
      { title: 'Spectrum of the HP case', sub: 'µm by frequency', kind: 'chart', data: cats(['0.5×', '1×', '2×', '3×', 'Blade pass'], [2, 53, 6, 2, 4]).map(d => ({ ...d, st: d.v > 30 ? 'warn' : undefined })), colorBy: true, unit: 'µm', dec: 0 },
      { title: 'Bearing temperatures', sub: '°C · syngas train', kind: 'chart', data: cats(['LP DE', 'LP NDE', 'HP DE', 'HP NDE', 'Thrust'], [82, 79, 86, 84, 88]), unit: '°C', dec: 0, refs: [{ y: 110, label: 'Alarm 110', color: 'bad' }], yDomain: [0, 120] }]],
  }),
  'ammonia-energy': now => ({
    tiles: [{ label: 'Energy per tonne ammonia', value: '28.6', unit: 'GJ/t', sub: 'target 27.9' }, { label: 'Ammonia today', value: '2,190', unit: 't', sub: 'plan 2,200' }, { label: 'Hottest reformer tube', value: '917', unit: '°C', sub: 'limit 920', st: 'warn' }, { label: 'Methane slip', value: '0.30', unit: '%', sub: 'max 0.45' }, { label: 'Gas bill', value: '₹2,950', unit: 'crore / yr', sub: 'feed and fuel' }],
    main: { title: 'Energy per tonne ammonia', sub: 'GJ/t · 30 days', kind: 'trend', hours: false, data: days(now, 30, { v: { base: 28.9, drift: -0.3, noise: 0.08, dec: 2 } }, 'gjt'), unit: 'GJ/t', dec: 1, yDomain: [27, 30], refs: [{ y: 27.9, label: 'Target 27.9', color: 'bad' }] },
    finding: { agent: 'Ammonia Agent', lines: ['Row 4 of the reformer runs hot: burner B4-07 tip is plugging and its neighbours run rich, so firing is higher than it needs to be.', 'Clean B4-07 on stream and trim B4-06 and B4-08 by 5 %: tubes back to 890 °C and about 0.1 GJ/t saved.'], facts: [['Tubes 41–46', '905–917 °C', 'warn'], ['Burner B4-07', 'low fuel pressure'], ['Saving', '₹11 crore a year']], actions: ['Clean B4-07', 'Trim B4-06 and B4-08'] },
    rows: [[
      { title: 'Where the gas goes', sub: 'GJ per tonne ammonia', kind: 'rows', data: cats(['Process feed', 'Reformer fuel', 'Auxiliary boiler', 'Flare and losses'], [20.8, 6.4, 1.1, 0.3]), unit: 'GJ/t', dec: 1 },
      { title: 'Hottest tube by row', sub: '°C · IR cameras', kind: 'chart', data: cats(['Row 1', 'Row 2', 'Row 3', 'Row 4', 'Row 5', 'Row 6'], [884, 889, 886, 917, 887, 882]).map(d => ({ ...d, st: d.v > 905 ? 'warn' : undefined })), colorBy: true, unit: '°C', dec: 0, yDomain: [860, 930], refs: [{ y: 920, label: 'Limit 920', color: 'bad' }] },
      { title: 'Energy per tonne by month', sub: 'GJ/t', kind: 'chart', data: months(now, { v: { base: 29.4, drift: -0.8, noise: 0.06, dec: 2 } }, 'gjm'), unit: 'GJ/t', dec: 1, yDomain: [27.5, 30] }]],
  }),
  'urea-prilling': now => ({
    tiles: [{ label: 'Tower dust', value: '48', unit: 'mg/Nm³', sub: 'limit 50', st: 'warn' }, { label: 'Prills 1–2.8 mm', value: '93', unit: '%', sub: 'min 90' }, { label: 'Biuret', value: '0.9', unit: '%', sub: 'max 1.5' }, { label: 'Urea today', value: '3,790', unit: 't', sub: 'plan 3,850' }, { label: 'CO₂ conversion', value: '61', unit: '%', sub: 'min 58' }],
    main: { title: 'Prill tower dust', sub: 'mg/Nm³ · 24 h', kind: 'trend', data: hours(now, 24, { v: { base: 30, drift: 18, noise: 0.8, dec: 0, curve: 1.6 } }, 'dst'), unit: 'mg/Nm³', dec: 0, yDomain: [20, 55], refs: [{ y: 50, label: 'Limit 50', color: 'bad' }] },
    finding: { agent: 'Urea Agent', lines: ['Spray headers 3 and 6 of the tower scrubber are plugged with urea: less wash, more dust at the top.', 'Flush both headers with hot condensate on line: 30 minutes each.'], facts: [['Scrubber pressure drop', '−30 %', 'warn'], ['Header flow', '−22 %'], ['Time to limit', 'about 3 hours', 'warn']], actions: ['Flush headers 3 and 6'] },
    rows: [[
      { title: 'Spray header flow', sub: '% of design', kind: 'chart', data: cats(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8'], [98, 97, 41, 99, 96, 38, 97, 98]).map(d => ({ ...d, st: d.v < 70 ? 'bad' : undefined })), colorBy: true, unit: '%', dec: 0 },
      { title: 'Prill size', sub: '% by mass', kind: 'rows', data: cats(['Below 1 mm', '1–2.8 mm', 'Above 2.8 mm'], [4.2, 93, 2.8]), unit: '%', dec: 1 },
      { title: 'Biuret by day', sub: '% · 14 days', kind: 'chart', data: days(now, 14, { v: { base: 0.9, noise: 0.04, dec: 2 } }, 'biu'), unit: '%', dec: 2, yDomain: [0, 1.6], refs: [{ y: 1.5, label: 'Max 1.5', color: 'bad' }] }]],
  }),
  'emissions-safety': now => ({
    tiles: [{ label: 'Highest ammonia detector', value: '4', unit: 'ppm', sub: 'alarm 25' }, { label: 'Leak rounds done', value: '18 of 18', unit: '', sub: 'this week' }, { label: 'Tower dust', value: '48', unit: 'mg/Nm³', sub: 'limit 50', st: 'warn' }, { label: 'Safety events', value: '0', unit: '', sub: 'lost time · 412 days' }, { label: 'Near misses', value: '7', unit: '', sub: 'this month · camera 5' }],
    main: { title: 'Ammonia detectors by area', sub: 'ppm · highest in 24 h', kind: 'chart', data: cats(['Storage', 'Loop', 'Urea HP', 'Pre-neutraliser', 'Bagging', 'Jetty line'], [4, 3, 6, 9, 1, 2]).map(d => ({ ...d, st: d.v > 8 ? 'warn' : undefined })), colorBy: true, unit: 'ppm', dec: 0, refs: [{ y: 25, label: 'Alarm 25', color: 'bad' }], yDomain: [0, 30] },
    finding: { agent: 'Urea Agent', lines: ['Pre-neutraliser area reads 9 ppm at its peak: the ammonia valve gland that sticks (alert on granulation) is weeping.', 'Tighten the gland at the next valve stroke check and keep the area on the hourly leak round.'], facts: [['Pre-neutraliser', '9 ppm peak', 'warn'], ['Gas camera', 'no plume at storage'], ['Consent', 'all stacks in limit']], actions: ['Tighten the gland', 'Hourly leak round'] },
    rows: [[
      { title: 'Stack values against the consent', sub: '% of limit · today', kind: 'rows', data: cats(['Prill tower dust', 'Prill tower NH₃', 'Reformer NOx', 'NPK scrubber F', 'Boiler SO₂'], [96, 42, 58, 34, 22]), unit: '% of limit' },
      { title: 'Camera safety events', sub: 'this month', kind: 'rows', data: cats(['Person near forklift', 'No helmet in plant', 'Blocked walkway', 'Gas plume'], [4, 2, 1, 0]), unit: 'events' },
      { title: 'Near misses by month', sub: 'reported', kind: 'chart', data: months(now, { v: { base: 14, drift: -7, noise: 1, dec: 0 } }, 'nm'), unit: '', dec: 0 }]],
  }),
});

export default {
  'granule-vision': GranuleVision, 'bagging-oee': BaggingOee, 'fert-flow': FertFlow, 'ammonia-urea': AmmoniaUrea, 'npk-plant': NpkPlant,
  'fert-vision': FertVision, 'bag-inspection': BagInspection, ...boards,
};
