/* Batch comparison: the last 20 batches ranked, cycle time by phase against golden, yield against its drivers,
   best and selected batch overlay, and the recipe changes the agents recommend (from the demo's setpoints). */
import React, { useState } from 'react';
import { Mimic, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { PHASES, GOLDEN, DRIVERS, batches, waterfall, fit } from '../shared/analytics/chemicals.js';
import { BRAND, BAD, WARN, WARN_T, GOOD, MUT, TXT, T, NUM, nf, clamp, Panel, Chip } from './chemicals-ui.jsx';

const lerp = (a, b, f) => a + (b - a) * clamp(f, 0, 1);

/** crystalliser temperature (°C) at hour t of the crystallisation phase for a cooling rate; seeding at 52 °C after 1.2 h */
const crystT = (rate, t) => { if (t < 0.5) return 75; if (t < 1.2) return lerp(75, 52, (t - 0.5) / 0.7); const t1 = 1.2 + 20 / rate; if (t < t1) return 52 - rate * (t - 1.2); return Math.max(5, 32 - Math.max(14, rate * 1.4) * (t - t1)); };
/** dosing rate (kg/h) at hour t of the dosing phase for a phase duration d */
const doseR = (d, t) => { const pk = 1000 / (d - 0.55); return t < 0 || t > d ? 0 : t < 0.3 ? lerp(0, pk, t / 0.3) : t > d - 0.25 ? lerp(pk, 0, (t - d + 0.25) / 0.25) : pk; };

function Body() {
  const m = useMimic(); const app = useApp();
  const bs = batches(); const ranked = [...bs].sort((a, b) => a.rank - b.rank);
  const best = ranked[0], worst = ranked[ranked.length - 1];
  const [selId, setSel] = useState(worst.id); const sel = bs.find(b => b.id === selId) || worst;
  const [drv, setDrv] = useState('cool'); const D = DRIVERS.find(d => d.key === drv), F = fit(drv);
  const wf = waterfall();
  const ftr = bs.filter(b => b.ftr).length, avgY = bs.reduce((a, b) => a + b.yield, 0) / bs.length;
  const sps = m.c.demo.setpoints || [];

  /* ---- A: ranked batches ---- */
  const AX = 20, AY = 58, AW = 700, RH = 16.4, BX = AX + 120, BW = 286, HMAX = 40;
  const hx = h => BX + (BW * h) / HMAX;
  const Row = ({ b, y, golden }) => {
    let acc = 0; const segs = [];
    const durs = golden ? [...PHASES.map(p => p.golden), GOLDEN.wait] : [...b.ph, b.wait];
    durs.forEach((d, j) => { const g = j < 8 ? PHASES[j].golden : GOLDEN.wait; const over = Math.max(0, d - g), base = over > 0.2 ? g : d;
      segs.push(<rect key={'b' + j} x={hx(acc) + 0.5} y={y - 9} width={Math.max(0.5, hx(acc + base) - hx(acc) - 1)} height={11} style={j === 8 ? { fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 1, strokeDasharray: '2 2' } : { fill: golden ? BRAND : 'var(--m-edge)', opacity: golden ? 0.3 + (j % 2) * 0.2 : 0.3 + (j % 2) * 0.22 }} />);
      if (over > 0.2) segs.push(<rect key={'o' + j} x={hx(acc + base) - 0.5} y={y - 9} width={hx(acc + d) - hx(acc + base)} height={11} style={{ fill: over > 0.8 ? BAD : WARN, opacity: 0.9 }} />);
      acc += d; });
    const on = !golden && b.id === sel.id;
    return <g style={{ cursor: golden ? 'default' : 'pointer' }} onClick={e => { e.stopPropagation(); if (!golden) setSel(b.id); }}>
      {on && <rect x={AX + 4} y={y - 11.5} width={AW - 8} height={RH - 1} rx="3" style={{ fill: 'var(--brand-soft)', stroke: BRAND, strokeWidth: 1 }} />}
      <text x={AX + 26} y={y} textAnchor="end" style={{ ...T(10, 650, golden ? BRAND : MUT), ...NUM }}>{golden ? '★' : b.rank}</text>
      <text x={AX + 34} y={y} style={{ ...T(10.5, golden || b.gold ? 700 : 500, golden ? BRAND : TXT), ...NUM }}>{golden ? 'Golden batch' : b.id}</text>
      {segs}
      <text x={BX + BW + 40} y={y} textAnchor="end" style={{ ...T(10.5, 650, golden ? BRAND : b.cycle > 35.5 ? BAD : b.cycle > 32.5 ? WARN_T : TXT), ...NUM }}>{nf(golden ? GOLDEN.cycle : b.cycle, 1)}</text>
      <text x={BX + BW + 84} y={y} textAnchor="end" style={{ ...T(10.5, 650, golden ? BRAND : b.yield < 87 ? BAD : b.yield < 87.8 ? WARN_T : TXT), ...NUM }}>{nf(golden ? GOLDEN.yield : b.yield, 1)}</text>
      <text x={BX + BW + 122} y={y} textAnchor="end" style={{ ...T(10.5, 500, golden ? BRAND : b.conf < 75 ? BAD : TXT), ...NUM }}>{golden ? 100 : b.conf}</text>
      {!golden && <circle cx={BX + BW + 140} cy={y - 3.5} r="4" style={b.ftr ? { fill: GOOD } : { fill: 'none', stroke: BAD, strokeWidth: 2 }} />}
      {!golden && b.gold && <text x={BX + BW + 152} y={y} style={T(9.5, 650, BRAND)}>golden family</text>}
      {!golden && !b.gold && b.note && <text x={BX + BW + 152} y={y} style={T(9.5, 400, b.ftr ? MUT : BAD)}>{b.note}</text>}
    </g>;
  };

  /* ---- B: waterfall ---- */
  const WX = 736, WY = 58, WW = 544, WH = 226;
  const wy = v => WY + WH - 34 - ((v - 30.5) / (34.7 - 30.5)) * (WH - 76);
  const bars = []; let run = wf.golden;
  bars.push({ name: 'Golden', a: 30.5, b: wf.golden, tot: true, lbl: nf(wf.golden, 1) });
  wf.steps.forEach(s => { bars.push({ name: s.name, a: run, b: run + s.delta, d: s.delta, lbl: (s.delta >= 0 ? '+' : '−') + nf(Math.abs(s.delta), 1) }); run += s.delta; });
  bars.push({ name: 'Last 20', a: 30.5, b: wf.avg, tot: true, lbl: nf(wf.avg, 1), avg: true });
  const bw = (WW - 40) / bars.length;

  /* ---- C: yield against a driver ---- */
  const SX = 736, SY = 296, SW = 544, SH = 236, PX0 = SX + 44, PX1 = SX + SW - 18, PY0 = SY + 62, PY1 = SY + SH - 30;
  const xs = bs.map(b => b[drv]); const xmin = Math.min(...xs, D.golden), xmax = Math.max(...xs, D.golden), xpad = (xmax - xmin) * 0.08 || 1;
  const sx = v => PX0 + ((v - (xmin - xpad)) / (xmax - xmin + 2 * xpad)) * (PX1 - PX0), sy = v => PY1 - ((v - 85.8) / (89.2 - 85.8)) * (PY1 - PY0);

  /* ---- D: overlay ---- */
  const OX = 20, OY = 466, OW = 700, OH = 320;
  const Mini = ({ x, y, w, h, title, tmax, vmin, vmax, f, band, unit, xl }) => {
    const X = t => x + 34 + ((w - 46) * t) / tmax, Y = v => y + h - 20 - ((h - 44) * (clamp(v, vmin, vmax) - vmin)) / (vmax - vmin);
    const path = fn => 'M' + Array.from({ length: 81 }, (_, k) => (tmax * k) / 80).map(t => `${X(t).toFixed(1)} ${Y(fn(t)).toFixed(1)}`).join(' L');
    const ts = Array.from({ length: 41 }, (_, k) => (tmax * k) / 40);
    return <g>
      <text x={x} y={y + 10} style={T(10.5, 650)}>{title}</text>
      <rect x={X(0)} y={y + 22} width={X(tmax) - X(0)} height={h - 42} style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
      <path d={'M' + ts.map(t => `${X(t).toFixed(1)} ${Y(band(t)[1]).toFixed(1)}`).join(' L') + ' L' + [...ts].reverse().map(t => `${X(t).toFixed(1)} ${Y(band(t)[0]).toFixed(1)}`).join(' L') + ' Z'} style={{ fill: BRAND, opacity: 0.15 }} />
      <path d={path(t => f(best, t))} style={{ fill: 'none', stroke: BRAND, strokeWidth: 2 }} />
      <path d={path(t => f(sel, t))} style={{ fill: 'none', stroke: sel.id === best.id ? BRAND : BAD, strokeWidth: 2 }} />
      {[vmin, (vmin + vmax) / 2, vmax].map((v, k) => <text key={k} x={X(0) - 4} y={Y(v) + 3.5} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(v, 0)}</text>)}
      {Array.from({ length: Math.floor(tmax) + 1 }, (_, k) => k).filter(k => k % 2 === 0).map(k => <text key={k} x={X(k)} y={y + h - 8} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{k} h</text>)}
      <text x={X(tmax)} y={y + 10} textAnchor="end" style={T(9.5, 400, MUT)}>{unit} · {xl}</text>
    </g>;
  };
  const facts = [
    ['Cycle time', 'h', b => b.cycle, 1, GOLDEN.cycle, 'down'], ['Yield', '%', b => b.yield, 1, GOLDEN.yield, 'up'], ['Conformance', '%', b => b.conf, 0, 100, 'up'],
    ['Dosing phase', 'h', b => b.ph[1], 1, 4.0, 'down'], ['Distillation', 'h', b => b.ph[4], 1, 5.5, 'down'], ['Filtration', 'h', b => b.ph[6], 1, 2.9, 'down'], ['Drying', 'h', b => b.ph[7], 1, 6.3, 'down'],
    ['Cooling rate', '°C/h', b => b.cool, 1, GOLDEN.cool, 'down'], ['Top pressure', 'mbar', b => b.topP, 0, GOLDEN.topP, 'down'], ['D50', 'µm', b => b.d50, 0, GOLDEN.d50, 'up'],
  ];

  /* ---- E: recipe changes ---- */
  const EX = 736, EY = 544, EW = 544, EH = 242;

  return <g>
    <text x={24} y={30} className="m-title">Batch comparison · CDA-26 · last 20 batches</text>
    <text x={24} y={47} style={T(11.5, 400, MUT)}>Average cycle time {nf(wf.avg, 1)} h against {nf(GOLDEN.cycle, 1)} h golden · yield {nf(avgY, 1)} % against {nf(GOLDEN.yield, 1)} % · {ftr} of 20 first time right · ranked by yield, then cycle time</text>

    <Panel x={AX} y={AY} w={AW} h={396} title="Ranked batches · cycle time by phase" sub="grey = time up to golden · amber / red = overrun · dashed = waiting">
      <text x={BX} y={AY + 34} style={T(9.5, 400, MUT)}>0 h</text><text x={hx(10)} y={AY + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>10</text><text x={hx(20)} y={AY + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>20</text><text x={hx(30)} y={AY + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>30</text>
      <text x={BX + BW + 40} y={AY + 34} textAnchor="end" style={T(9.5, 600, MUT)}>Cycle h</text><text x={BX + BW + 84} y={AY + 34} textAnchor="end" style={T(9.5, 600, MUT)}>Yield %</text><text x={BX + BW + 122} y={AY + 34} textAnchor="end" style={T(9.5, 600, MUT)}>Conf.</text><text x={BX + BW + 131} y={AY + 34} style={T(9.5, 600, MUT)}>FTR</text>
      <line x1={hx(GOLDEN.cycle)} y1={AY + 38} x2={hx(GOLDEN.cycle)} y2={AY + 390} style={{ stroke: BRAND, strokeWidth: 1.2, strokeDasharray: '4 3' }} />
      <Row golden y={AY + 52} />
      {ranked.map((b, i) => <Row key={b.id} b={b} y={AY + 52 + (i + 1) * RH} />)}
    </Panel>

    <Panel x={WX} y={WY} w={WW} h={WH} title="Where the cycle time goes · golden to the 20-batch average" sub="h per batch">
      {bars.map((b, i) => { const x = WX + 22 + i * bw, top = wy(Math.max(b.a, b.b)), bot = wy(Math.min(b.a, b.b)); const col = b.tot ? (b.avg ? 'var(--m-edge)' : BRAND) : b.d > 0.45 ? BAD : b.d > 0 ? WARN : GOOD;
        return <g key={b.name}>
          <rect x={x + 4} y={top} width={bw - 8} height={Math.max(2, bot - top)} rx="2" style={{ fill: col, opacity: b.tot ? 0.55 : 0.9 }} />
          {i < bars.length - 1 && <line x1={x + bw - 4} y1={wy(b.b)} x2={x + bw + 4} y2={wy(b.b)} style={{ stroke: 'var(--m-edge)', strokeWidth: 1, strokeDasharray: '2 2' }} />}
          <text x={x + bw / 2} y={top - 5} textAnchor="middle" style={{ ...T(10.5, 700, b.tot ? TXT : b.d > 0.45 ? BAD : TXT), ...NUM }}>{b.lbl}</text>
          <text x={x + bw / 2} y={WY + WH - 18} textAnchor="middle" style={T(9.8, b.tot ? 650 : 400, b.tot ? TXT : MUT)}>{b.name}</text>
        </g>; })}
      <text x={WX + 12} y={WY + WH - 5} style={T(9.5, 400, MUT)}>Largest: distillation (vacuum, reflux), filtration (fines), waiting for R-203 and the dryers, dosing (brine).</text>
    </Panel>

    <Panel x={SX} y={SY} w={SW} h={SH} title="Yield against its drivers">
      {DRIVERS.map((d, i) => { const w = [128, 124, 112, 100][i], x = SX + 12 + [0, 134, 264, 382][i]; const on = d.key === drv; return <g key={d.key} role="button" style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setDrv(d.key); }}>
        <rect x={x} y={SY + 26} width={w} height={19} rx="9.5" style={{ fill: on ? BRAND : 'var(--bg)', stroke: on ? BRAND : 'var(--m-eq-3)', strokeWidth: 1 }} />
        <text x={x + w / 2} y={SY + 39} textAnchor="middle" style={T(9.8, 600, on ? 'var(--bg)' : TXT)}>{d.name.replace('Crystallisation ', '').replace('Distillation ', '').replace(' at end of hold', ' at hold end').replace(/^./, s => s.toUpperCase())}</text>
      </g>; })}
      <rect x={PX0} y={PY0} width={PX1 - PX0} height={PY1 - PY0} style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
      {[86, 87, 88, 89].map(v => <g key={v}><line x1={PX0} y1={sy(v)} x2={PX1} y2={sy(v)} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 1, opacity: 0.5 }} /><text x={PX0 - 5} y={sy(v) + 3.5} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{v} %</text></g>)}
      <line x1={sx(D.golden)} y1={PY0} x2={sx(D.golden)} y2={PY1} style={{ stroke: BRAND, strokeWidth: 1.2, strokeDasharray: '4 3' }} />
      <text x={sx(D.golden) + (sx(D.golden) > (PX0 + PX1) / 2 ? -4 : 4)} y={PY0 + 11} textAnchor={sx(D.golden) > (PX0 + PX1) / 2 ? 'end' : 'start'} style={T(9.5, 600, BRAND)}>golden {nf(D.golden, D.dec)}</text>
      <line x1={sx(F.min)} y1={sy(F.icpt + F.slope * F.min)} x2={sx(F.max)} y2={sy(F.icpt + F.slope * F.max)} style={{ stroke: 'var(--m-edge)', strokeWidth: 1.6 }} />
      {bs.map(b => <circle key={b.id} cx={sx(b[drv])} cy={sy(b.yield)} r={b.id === sel.id ? 6 : 4.5} style={{ fill: b.gold ? BRAND : b.ftr ? 'var(--m-edge)' : BAD, opacity: 0.85, stroke: b.id === sel.id ? TXT : 'var(--bg)', strokeWidth: b.id === sel.id ? 2 : 1, cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setSel(b.id); }}><title>{`${b.id} · ${nf(b[drv], D.dec)} ${D.unit} · yield ${nf(b.yield, 1)} %`}</title></circle>)}
      {[0, 0.5, 1].map(f => { const v = xmin - xpad + f * (xmax - xmin + 2 * xpad); return <text key={f} x={sx(v)} y={PY1 + 13} textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'} style={{ ...T(9, 400, MUT), ...NUM }}>{nf(v, D.dec > 1 ? 1 : D.dec)} {D.unit}</text>; })}
      <text x={SX + 12} y={SY + SH - 5} style={T(10, 400, MUT)}>{D.name}: <tspan style={T(10, 700, TXT)}>{F.slope >= 0 ? '+' : '−'}{nf(Math.abs(F.slope), 2)} yield points per {D.unit || 'unit'}</tspan> · R² {nf(F.r2, 2)}{F.r2 < 0.2 ? ' (weak)' : ''} · blue = golden family, red = not first time right</text>
    </Panel>

    <Panel x={OX} y={OY} w={OW} h={OH} title={`Best batch ${best.id} against ${sel.id === best.id ? 'itself' : sel.id}`} sub="click a batch in the list or a point to compare">
      <Mini x={OX + 14} y={OY + 30} w={236} h={150} title="Crystalliser cooling curve" tmax={6} vmin={0} vmax={80} unit="°C" xl="phase time" f={(b, t) => crystT(b.cool, t)} band={t => [crystT(10.5, t) - 2, crystT(7.8, t) + 2]} />
      <Mini x={OX + 14} y={OY + 180} w={236} h={124} title="CAC dosing rate" tmax={6} vmin={0} vmax={320} unit="kg/h" xl="phase time" f={(b, t) => doseR(b.ph[1], t)} band={t => [doseR(4.15, t) - 12, doseR(3.85, t) + 12]} />
      <line x1={OX + 262} y1={OY + 30} x2={OX + 262} y2={OY + OH - 12} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 1 }} />
      <text x={OX + 424} y={OY + 40} textAnchor="end" style={T(9.5, 600, MUT)}>Golden</text>
      <text x={OX + 496} y={OY + 40} textAnchor="end" style={T(9.5, 700, BRAND)}>{best.id.slice(-3)} · best</text>
      <text x={OX + 572} y={OY + 40} textAnchor="end" style={T(9.5, 700, sel.id === best.id ? BRAND : BAD)}>{sel.id.slice(-3)} · rank {sel.rank}</text>
      <text x={OX + 684} y={OY + 40} textAnchor="end" style={T(9.5, 600, MUT)}>Gap to best</text>
      {facts.map(([nme, u, f, dec, g, better], i) => { const y = OY + 60 + i * 20.5; const a = f(best), b = f(sel), gap = b - a; const worse = better === 'down' ? gap > 0 : gap < 0; const big = Math.abs(gap) > Math.abs(a) * 0.06;
        return <g key={nme}>
          {i % 2 === 0 && <rect x={OX + 270} y={y - 13} width={OW - 282} height={20} style={{ fill: 'var(--m-edge)', opacity: 0.06 }} />}
          <text x={OX + 276} y={y} style={T(10.5, 400)}>{nme} <tspan style={T(9.5, 400, MUT)}>{u}</tspan></text>
          <text x={OX + 424} y={y} textAnchor="end" style={{ ...T(10.5, 400, MUT), ...NUM }}>{nf(g, dec)}</text>
          <text x={OX + 496} y={y} textAnchor="end" style={{ ...T(10.5, 650), ...NUM }}>{nf(a, dec)}</text>
          <text x={OX + 572} y={y} textAnchor="end" style={{ ...T(10.5, 650, worse && big ? BAD : TXT), ...NUM }}>{nf(b, dec)}</text>
          <text x={OX + 684} y={y} textAnchor="end" style={{ ...T(10.5, 650, !worse || !big ? MUT : BAD), ...NUM }}>{gap === 0 ? '—' : (gap > 0 ? '+' : '−') + nf(Math.abs(gap), dec)}</text>
        </g>; })}
      <text x={OX + 276} y={OY + OH - 14} style={T(10, 400, sel.ftr ? MUT : BAD)}>{sel.id}: {sel.detail || sel.note || 'No deviation recorded'}{sel.ftr ? '' : ' · not first time right'}</text>
    </Panel>

    <Panel x={EX} y={EY} w={EW} h={EH} title="Recommended recipe changes · expected gain">
      {sps.slice(0, 5).map((s, i) => { const y = EY + 32 + i * 41.5; return <g key={s.asset + s.tag} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(s.asset); }}>
        {i > 0 && <line x1={EX + 12} y1={y - 5} x2={EX + EW - 12} y2={y - 5} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 1, opacity: 0.6 }} />}
        <text x={EX + 12} y={y + 10} style={T(10.8, 650)}>{s.name}<tspan style={T(9.8, 400, MUT)}>  ·  confidence {Math.round(s.confidence * 100)} %</tspan></text>
        <text x={EX + 12} y={y + 26} style={{ ...T(10.5, 400, MUT), ...NUM }}>{s.asset} · {String(s.current)} → <tspan style={T(11.5, 700, TXT)}>{String(s.recommended)} {s.unit}</tspan></text>
        <text x={EX + EW - 12} y={y + 26} textAnchor="end" style={T(10.3, 650, 'var(--good)')}>{s.gain}</text>
        <Chip x={EX + EW - 12} y={y + 1} anchor="end" w={68} label={s.status} kind={s.status === 'applied' ? 'good' : s.status === 'approved' ? 'brand' : 'warn'} />
      </g>; })}
      <g role="button" style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); app.nav(`artefactory/${m.c.demo.id}-setpoints`); }}><text x={EX + EW - 12} y={EY + 18} textAnchor="end" style={T(10.5, 650, BRAND)}>Open the setpoint advisor →</text></g>
    </Panel>
  </g>;
}

export default function BatchCompare({ c }) {
  return <Mimic c={c} w={1300} h={800} legend={false}><Body /></Mimic>;
}
