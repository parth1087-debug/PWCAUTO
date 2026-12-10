/* LGB group boards, part C: the power network and renewables.
   Live single line diagram, transformers, power quality, maximum demand and power factor, DG sets, and renewable energy with ESG data.
   Data comes from shared/analytics/lgb.js. Every number is a demo value. */
import React, { useMemo, useState } from 'react';
import { PLANTS, PLANT, GROUP, rng, r1, assets, transformers, dgSets, powerQuality, energyDays, loadShape, reShare, peakHour, DAYMS } from '../shared/analytics/lgb.js';
import { Board, usePlant, usePlantOr, Scope, useTabs, KV, Stats, Grid, Bar, Chart, Rows, Dots, Leg, Finding, Card, Tag, useTones, nf, fmtDur } from './lgb-ui.jsx';
import { Mimic, Bus, Breaker, Switch, Transformer, Generator, PVArray, Capacitor, Earth } from './kit.jsx';

const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const TONE = { bad: 'var(--bad)', warn: 'var(--warn)' };
const lakh = v => `₹${nf(v, v >= 100 ? 0 : 1)} lakh`;
const sn = n => (n.length > 9 ? n.slice(0, 7) + '.' : n);   // short plant name for an x axis
const HOURS = 7200;                         // working hours of a year
const CEA = 0.716;                          // t CO₂ for each MWh of grid power (CEA baseline)
const NOW_H = 14;                           // the hour the boards show as "now" (IST)
const scope = P => (P ? [P] : PLANTS);
const W = ({ x1, y1, x2, y2, tone }) => <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: TONE[tone] || 'var(--m-power)', strokeWidth: 2 }} />;
/** Value box on a drawing. */
const VB = ({ x, y, w = 118, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={36} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? TONE[tone] : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 8} y={y + 13} style={T(8.5, 600, MUT)}>{label}</text><text x={x + 8} y={y + 29} style={T(13, 700, tone ? TONE[tone] : 'var(--m-text)')}>{value}<tspan style={T(9.5, 400, MUT)}> {unit}</tspan></text></g>;

/* ============================ 1 · Live single line diagram ============================ */
const FEED = [['fur', 'Heat treatment furnaces'], ['ih', 'Induction heating'], ['press', 'Press shop'], ['cnc', 'Machining · CNC'], ['asm', 'Chain assembly'], ['ac', 'Compressed air'], ['cool', 'Chillers and towers']];
/** Feeders of one plant with kW now, scaled so that the bus load matches the plant demand. */
function feeders(P) {
  const list = assets(P.id), solarKw = Math.round(P.solar * 0.62), dg = dgSets(P.id), dgKw = dg.filter(d => d.state === 'run').reduce((s, d) => s + d.kw, 0);
  const raw = FEED.map(([k, name]) => { const a = list.filter(m => (k === 'cool' ? ['ch', 'ct'].includes(m.type) : m.type === k)); if (!a.length) return null;
    const sev = a.some(m => m.sev === 'bad') ? 'bad' : a.some(m => m.sev === 'warn') ? 'warn' : null;
    return { k, name, n: a.length, run: a.filter(m => ['run', 'idle'].includes(m.state)).length, kw: a.reduce((s, m) => s + m.kw, 0) + 4, rated: a.reduce((s, m) => s + m.rated, 0), sev, note: (a.find(m => m.sev) || {}).note }; }).filter(Boolean);
  raw.push({ k: 'light', name: 'Lighting, HVAC and offices', n: 1, run: 1, kw: Math.round(raw.reduce((s, f) => s + f.kw, 0) * 0.07), rated: 0 });
  const target = P.md * 0.88 * P.pf + solarKw + dgKw, sum = raw.reduce((s, f) => s + f.kw, 0), f = target / sum;
  const out = raw.map(x => ({ ...x, kw: Math.round(x.kw * f), rated: Math.round(Math.max(x.rated, x.kw * f * 1.35)) }));
  const load = out.reduce((s, x) => s + x.kw, 0), grid = load - solarKw - dgKw, kva = Math.round(grid / P.pf);
  return { out, load, solarKw, dgKw, grid, kva, dg };
}
/** Split a name into lines of n characters at the spaces. */
const wrap = (s, n) => s.replace(' · ', ' ').split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
const amps = (kw, pf) => Math.round((kw * 1000) / (Math.sqrt(3) * 415 * pf));

function LiveSld({ c }) {
  const [P, , fb] = usePlantOr('ANR'); const trs = transformers(P.id); const F = useMemo(() => feeders(P), [P]);
  const n = trs.length, hv = P.kva >= 3000 ? '22 kV' : '11 kV', kwh = Math.round(P.kwhDay * (NOW_H / 24) * 1.05);
  const feeds = [...F.out, { k: 'apfc', name: 'APFC panel', kvar: Math.round(P.kva * 0.22), sev: P.pf < 0.97 ? 'warn' : null, note: P.pf < 0.97 ? 'Step 4 capacitor open' : null }, { k: 'hf', name: '5th harmonic filter', kvar: Math.round(P.kva * 0.06), open: P.thd > 7.5, sev: P.thd > 7.5 ? 'warn' : null, note: P.thd > 7.5 ? 'Filter contactor open' : null }];
  /* sections of the LT bus: one for each transformer; feeders split in order */
  const X0 = 40, X1 = 1250, secW = (X1 - X0) / n, trX = i => Math.round(X0 + secW * i + (n === 1 ? 260 : Math.min(150, secW / 2 - 110)));
  const fw = Math.floor((X1 - X0) / feeds.length), bw = Math.min(124, fw - 10), fx = i => X0 + fw * i + fw / 2;
  const secOf = i => Math.min(n - 1, Math.floor((fx(i) - X0) / secW));
  const dgX = 1085, pvX = 1205, tone = s => (s ? s : null);
  const trTone = t => (t.load > 85 || t.oil > 75 ? 'warn' : null);
  return <Board only={null} meta="Breaker states from the relays · kW from each feeder meter · updated every 5 s">
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: `Grid incomer · ${hv}`, value: nf(F.kva, 0), unit: 'kVA', sub: `${nf((F.kva / P.kva) * 100, 0)} % of ${nf(P.kva, 0)} kVA contract` }, { label: 'Power factor', value: nf(P.pf, 3), sub: P.pf >= 0.98 ? 'In the incentive band' : 'Below 0.98 band', good: P.pf >= 0.98 ? null : false, d: P.pf < 0.98 ? 'Low' : null },
      { label: 'Plant load', value: nf(F.load, 0), unit: 'kW', sub: `${F.out.length} feeders on the LT bus` }, { label: 'Rooftop solar now', value: nf(F.solarKw, 0), unit: 'kW', sub: `${nf((F.solarKw / F.load) * 100, 0)} % of the load` },
      { label: 'DG sets', value: F.dg.filter(d => d.state === 'run').length ? `${F.dg.filter(d => d.state === 'run').length} on load` : 'Standby', sub: `${F.dg.length} sets · AMF ready` }, { label: 'Energy today', value: nf(kwh / 1000, 1), unit: 'MWh', sub: `Since 00:00 IST` }]} />
    <Card title={`Single line diagram · ${P.name}`} sub={`${hv} incomer · ${n} transformer${n > 1 ? 's' : ''} · ${n} LT bus section${n > 1 ? 's' : ''} · solar and DG on the last section · filled breaker = closed`}>
      <Mimic c={c} w={1280} h={600} legend={false}>
        {/* incomer */}
        <text x={X0} y={26} style={T(11, 700)}>GRID · {P.st === 'TN' ? 'TNPDCL' : P.st === 'MH' ? 'MSEDCL' : P.st === 'KA' ? 'CESC' : P.st === 'HR' ? 'DHBVN' : P.st === 'RJ' ? 'JVVNL' : 'UPCL'} {hv}</text>
        <Switch x={110} y={38} len={20} closed /><W x1={110} y1={58} x2={110} y2={82} /><Breaker x={110} y={92} s={16} closed /><W x1={110} y1={100} x2={110} y2={140} />
        <VB x={140} y={34} w={112} label="DEMAND" value={nf(F.kva, 0)} unit="kVA" /><VB x={258} y={34} w={86} label="PF" value={nf(P.pf, 3)} unit="" tone={P.pf < 0.98 ? 'warn' : null} /><VB x={350} y={34} w={120} label="ENERGY TODAY" value={nf(kwh, 0)} unit="kWh" />
        <VB x={140} y={76} w={112} label="VOLTAGE" value={hv === '22 kV' ? '22.3' : '11.2'} unit="kV" /><VB x={258} y={76} w={86} label="THD I" value={nf(P.thd, 1)} unit="%" tone={P.thd > 8 ? 'warn' : null} />
        <Bus x1={X0 + 40} x2={Math.max(trX(n - 1) + 60, 500)} y={150} kind="hv" />
        <text x={Math.max(trX(n - 1) + 70, 510)} y={154} style={T(10, 700, MUT)}>HT BUS · {hv}</text>
        {/* transformers */}
        {trs.map((t, i) => { const x = trX(i), tn = trTone(t); return <g key={t.id}>
          <W x1={x} y1={150} x2={x} y2={164} /><Breaker x={x} y={172} s={13} closed /><W x1={x} y1={179} x2={x} y2={186} />
          <Transformer x={x} y={198} r={13} /><W x1={x} y1={227} x2={x} y2={268} /><Breaker x={x} y={276} s={15} closed /><W x1={x} y1={284} x2={x} y2={330} />
          <text x={x + 24} y={196} style={T(11, 700, tn ? TONE[tn] : 'var(--m-text)')}>{t.id}</text>
          <text x={x + 24} y={210} style={T(9.5, 400, MUT)}>{nf(t.kva, 0)} kVA</text>
          <text x={x + 24} y={226} style={T(10, 600, tn ? TONE[tn] : 'var(--m-text)')}>{t.load} % · oil {t.oil} °C</text>
          <text x={x + 24} y={240} style={T(9.5, 400, t.thd > 8 ? 'var(--warn)' : MUT)}>THD {nf(t.thd, 1)} %</text></g>; })}
        {/* LT bus sections and bus couplers */}
        {Array.from({ length: n }, (_, i) => { const a = X0 + secW * i + (i ? 16 : 0), b = X0 + secW * (i + 1) - (i < n - 1 ? 16 : 0); return <g key={i}>
          <Bus x1={a} x2={b} y={330} />
          <text x={trX(i) + 12} y={318} style={T(9.5, 700, MUT)}>LT PCC {n > 1 ? `SECTION ${i + 1} · ` : ''}415 V</text>
          {i < n - 1 && <Breaker x={b + 16} y={330} s={14} closed={false} />}</g>; })}
        {/* DG sets with AMF changeover on the last section */}
        <text x={dgX - 37} y={176} style={T(10, 700, MUT)}>DG SETS · AMF</text>
        {F.dg.map((d, i) => { const x = dgX - 20 + i * 62, on = d.state === 'run'; return <g key={d.id}>
          <Generator x={x} y={208} r={17} on={on} /><text x={x} y={240} textAnchor="middle" style={T(9.5, 600, d.sev ? 'var(--warn)' : 'var(--m-text)')}>{d.id}</text>
          <text x={x} y={252} textAnchor="middle" style={T(8.5, 400, MUT)}>{nf(d.kva, 0)} kVA</text><W x1={x} y1={256} x2={x} y2={270} /></g>; })}
        <W x1={dgX - 20} y1={270} x2={dgX - 20 + Math.max(1, F.dg.length - 1) * 62} y2={270} />
        <W x1={dgX + 15} y1={270} x2={dgX + 15} y2={290} /><Breaker x={dgX + 15} y={298} s={14} closed={F.dg.some(d => d.state === 'run')} /><W x1={dgX + 15} y1={305} x2={dgX + 15} y2={330} />
        <text x={dgX + 2} y={302} textAnchor="end" style={T(9, 500, MUT)}>{F.dg.some(d => d.state === 'run') ? `on load · ${nf(F.dgKw, 0)} kW` : 'AMF open'}</text>
        {/* rooftop solar */}
        <PVArray x={pvX - 38} y={186} cols={4} rows={2} mw={17} mh={10} />
        <text x={pvX + 40} y={176} textAnchor="end" style={T(10, 700, MUT)}>SOLAR</text>
        <rect x={pvX - 24} y={214} width={48} height={22} rx="4" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} /><text x={pvX} y={229} textAnchor="middle" style={T(9, 600)}>{Math.max(1, Math.round(P.solar / 100))} × INV</text>
        <W x1={pvX} y1={236} x2={pvX} y2={290} /><Breaker x={pvX} y={298} s={14} closed /><W x1={pvX} y1={305} x2={pvX} y2={330} />
        <text x={pvX + 8} y={256} style={T(11, 700, 'var(--good)')}>{nf(F.solarKw, 0)} kW</text><text x={pvX + 8} y={270} style={T(9, 400, MUT)}>{nf(P.solar, 0)} kWp</text>
        {/* feeders */}
        {feeds.map((f, i) => { const x = fx(i), open = !!f.open, tn = tone(f.sev), kvar = f.kvar != null;
          return <g key={f.k}>
            <W x1={x} y1={330} x2={x} y2={350} /><Breaker x={x} y={358} s={13} closed={!open} /><W x1={x} y1={365} x2={x} y2={392} />
            {kvar ? <Capacitor x={x} y={380} /> : null}
            <rect x={x - bw / 2} y={392} width={bw} height={kvar ? 74 : 96} rx="6" style={{ fill: 'var(--bg)', stroke: tn ? TONE[tn] : 'var(--m-eq-3)', strokeWidth: tn ? 1.8 : 1 }} />
            {wrap(f.name, Math.floor((bw - 12) / 5.6)).slice(0, 2).map((s, j) => <text key={j} x={x - bw / 2 + 8} y={408 + j * 12} style={T(9.5, 650)}>{s}</text>)}
            {kvar ? <><text x={x - bw / 2 + 8} y={438} style={T(13, 700, tn ? TONE[tn] : 'var(--m-text)')}>{nf(f.kvar, 0)}<tspan style={T(9, 400, MUT)}> kVAr</tspan></text>
              <text x={x - bw / 2 + 8} y={455} style={T(9, 500, tn ? TONE[tn] : MUT)}>{f.note || (open ? 'Open' : 'In service')}</text></>
              : <><text x={x - bw / 2 + 8} y={442} style={T(14, 700, tn ? TONE[tn] : 'var(--m-text)')}>{nf(f.kw, 0)}<tspan style={T(9, 400, MUT)}> kW</tspan></text>
                <text x={x - bw / 2 + 8} y={457} style={T(9, 400, MUT)}>{nf(amps(f.kw, P.pf), 0)} A · {nf((f.kw / f.rated) * 100, 0)} %</text>
                <rect x={x - bw / 2 + 8} y={466} width={bw - 16} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x - bw / 2 + 8} y={466} width={((bw - 16) * Math.min(1, f.kw / f.rated))} height={5} rx="2.5" style={{ fill: tn ? TONE[tn] : 'var(--brand)' }} />
                <text x={x - bw / 2 + 8} y={482} style={T(8.5, 400, MUT)}>{f.n > 1 ? `${f.run} of ${f.n} on` : 'In service'} · TR-{String(secOf(i) + 1).padStart(2, '0')}</text></>}
          </g>; })}
        <Earth x={X0 + 6} y={340} />
        {feeds.filter(f => f.note).slice(0, 2).map((f, i) => <text key={f.k} x={X0} y={530 + i * 16} style={T(10.5, 600, TONE[f.sev] || 'var(--warn)')}>{f.name}: {f.note}</text>)}
        {trs.filter(t => t.note).map((t, i) => <text key={t.id} x={X0} y={562 + i * 16} style={T(10.5, 600, 'var(--warn)')}>{t.id}: {t.note}</text>)}
        <text x={X1} y={590} textAnchor="end" style={T(9.5, 400, MUT)}>Filled breaker = closed · hollow = open · hollow square between bus sections = bus coupler, open · amber = near a limit</text>
      </Mimic>
    </Card>
    <Card title="Feeders" sub={`LT PCC of ${P.name} · kW and current from the feeder meters`}>
      <Grid rows={F.out} cols={[{ label: 'Feeder', f: f => <b style={{ fontWeight: 600 }}>{f.name}</b> }, { label: 'Section', f: (f) => `TR-${String(secOf(F.out.indexOf(f)) + 1).padStart(2, '0')}` }, { label: 'Breaker', f: () => 'Closed', cls: () => 'good' },
        { label: 'Machines on', n: 1, f: f => (f.n > 1 ? `${f.run} / ${f.n}` : '—') }, { label: 'Load', n: 1, f: f => <Bar v={f.kw} max={f.rated} text={`${nf(f.kw, 0)} kW`} color={f.sev ? TONE[f.sev] : 'var(--brand)'} /> },
        { label: 'Current', n: 1, f: f => `${nf(amps(f.kw, P.pf), 0)} A` }, { label: 'Share of load', n: 1, f: f => `${nf((f.kw / F.load) * 100, 0)} %` }, { label: 'Note', f: f => f.note || '—', cls: f => (f.sev === 'bad' ? 'bad' : f.sev ? 'warn' : 'mut'), wrap: 1 }]}
        total={['Total', '', '', '', `${nf(F.load, 0)} kW`, `${nf(amps(F.load, P.pf), 0)} A`, '100 %', '']} />
    </Card>
  </Board>;
}

/* ============================ 2 · Transformers ============================ */
const trLakh = t => (t.loss * HOURS * PLANT[t.plant].rate) / 1e5;
function Transformers() {
  const p = useTones(); const [P] = usePlant(); const all = useMemo(() => scope(P).flatMap(x => transformers(x.id)), [P]);
  const worst = [...all].sort((a, b) => b.oil - a.oil)[0], hot = all.filter(t => t.load > 85 || t.oil > 75), loss = all.reduce((s, t) => s + t.loss, 0), lossL = all.reduce((s, t) => s + trLakh(t), 0);
  const bwl = transformers('BWL').find(t => t.id === 'TR-02') || worst, r = rng('trd-' + bwl.plant + bwl.id), now = Date.now();
  const day = Array.from({ length: 24 }, (_, i) => { const h = (NOW_H + 1 + i) % 24, base = h >= 6 && h < 22 ? 0.9 : 0.68, f = i >= 17 ? 1.04 : 0.93;
    return { t: now - (23 - i) * 3600e3, load: Math.round(bwl.load * base * f * (0.97 + r() * 0.05)), oil: Math.round(bwl.oil - 18 + base * f * 18 + r() * 2) }; });
  const byPlant = scope(P).map(x => ({ name: x.name, v: r1(transformers(x.id).reduce((s, t) => s + trLakh(t), 0), 1) })).sort((a, b) => b.v - a.v);
  return <Board meta="Load from the LT meter · oil and winding temperature from OTI and WTI · THD from the power analyser">
    <Stats items={[{ label: 'Transformers', value: all.length, sub: `${nf(all.reduce((s, t) => s + t.kva, 0) / 1000, 1)} MVA installed` }, { label: 'Average load', value: nf(all.reduce((s, t) => s + t.load, 0) / all.length, 0), unit: '%', sub: 'Best band 40 to 70 %' },
      { label: 'Hottest oil', value: worst.oil, unit: '°C', sub: `${PLANT[worst.plant].name} ${worst.id}`, good: worst.oil > 75 ? false : null, d: worst.oil > 75 ? 'Near alarm' : null, up: true },
      { label: 'Near a limit', value: hot.length, sub: 'Load over 85 % or oil over 75 °C', good: hot.length ? false : null }, { label: 'Losses now', value: nf(loss, 0), unit: 'kW', sub: 'No-load and copper losses' }, { label: 'Cost of losses', value: lakh(lossL).replace('₹', '₹ '), sub: 'For each year at this load' }]} />
    <div className="grid g2">
      <Card title="Load against oil temperature" sub="one dot for each transformer · amber: near a limit" actions={<Leg items={[['Normal', p.main], ['Near a limit', 'var(--warn)']]} />}>
        <Dots x="load" y="oil" xName="Load" yName="Oil" xUnit="%" yUnit="°C" xDomain={[30, 100]} xTicks={[40, 60, 80, 100]} refs={[{ x: 85, label: '85 % load' }]}
          groups={[{ name: 'Normal', data: all.filter(t => !hot.includes(t)).map(t => ({ name: `${PLANT[t.plant].name} ${t.id}`, load: t.load, oil: t.oil })), color: p.main }, { name: 'Near a limit', data: hot.map(t => ({ name: `${PLANT[t.plant].name} ${t.id}`, load: t.load, oil: t.oil })), color: 'var(--warn)' }]} />
      </Card>
      <Card title={`${PLANT[bwl.plant].name} ${bwl.id} · last 24 hours`} sub="load % and oil °C · the induction load moved to this transformer last week" actions={<Leg items={[['Load %', p.soft], ['Oil °C', p.main, 1]]} />}>
        <Chart data={day} x="t" time hours series={[{ key: 'load', name: 'Load', type: 'bar', color: p.faint }, { key: 'oil', name: 'Oil', color: p.main, width: 2.2 }]} refs={[{ y: 85, label: 'Oil alarm 85 °C', color: 'var(--warn)', pos: 'insideBottomLeft' }]} dec={0} barSize={14} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title="Transformers" sub="worst first · load, temperatures, harmonics, losses and the oil test">
        <div className="ppx-list"><Grid rows={[...all].sort((a, b) => b.oil - a.oil)} cols={[{ label: 'Plant', f: t => PLANT[t.plant].name }, { label: 'Transformer', f: t => <b style={{ fontWeight: 600 }}>{t.id}</b> }, { label: 'Rating', n: 1, f: t => `${nf(t.kva, 0)} kVA` },
          { label: 'Load', n: 1, f: t => <Bar v={t.load} max={100} text={`${t.load} %`} color={t.load > 85 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Oil', n: 1, f: t => `${t.oil} °C`, cls: t => (t.oil > 75 ? 'warn' : '') }, { label: 'Winding', n: 1, f: t => `${t.wdg} °C`, cls: t => (t.wdg > 90 ? 'warn' : '') },
          { label: 'THD', n: 1, f: t => `${nf(t.thd, 1)} %`, cls: t => (t.thd > 8 ? 'warn' : '') }, { label: 'Losses', n: 1, f: t => `${nf(t.loss, 1)} kW` }, { label: 'Tap', n: 1, f: t => t.tap }, { label: 'Age', n: 1, f: t => `${t.ageY} y` }, { label: 'Oil test', f: t => t.dga, cls: t => (t.dga === 'Normal' ? 'mut' : 'warn') }]} /></div>
      </Card>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <Card title="Cost of losses by plant" sub="₹ lakh a year at the present load">
          <Rows data={byPlant.slice(0, 8)} series={[{ key: 'v', name: 'Losses' }]} unit="₹ lakh" dec={1} height={Math.max(150, byPlant.slice(0, 8).length * 26)} yWidth={110} />
        </Card>
        <Finding agent="Power Quality Agent" lines={['Bawal TR-02 runs at 91 % load with oil at 82 °C. The 5th harmonic filter is off since the last shutdown.', 'Close the filter and move 180 kW of CNC load to TR-01. Oil goes down by about 9 °C.']}
          facts={[['Load', '91 %', 'warn'], ['Oil', '82 °C', 'warn'], ['THD', '9.4 %', 'warn'], ['Oil test', 'C₂H₂ 3 ppm']]} actions={['Close the 5th harmonic filter', 'Move 180 kW to TR-01', 'Oil test in the next PM']} />
      </div>
    </div>
  </Board>;
}

/* ============================ 3 · Power quality ============================ */
const CAUSE = ['Grid dip · feeder fault', 'Induction heater start', 'Large press start', 'Capacitor switching', 'Grid dip · lightning', 'DG changeover'];
function events(P) { const list = scope(P), out = [];
  list.forEach(x => { const q = powerQuality(x.id), r = rng('pqe-' + x.id), n = q.sags + q.swells;
    for (let i = 0; i < n; i++) { const sag = i < q.sags, d = Math.floor(r() * 28) + 1, hh = Math.floor(r() * 24), mm = Math.floor(r() * 60);
      out.push({ plant: x.name, kind: sag ? 'Sag' : 'Swell', when: `${d} Nov · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, sort: d * 1440 + hh * 60 + mm, phase: ['R', 'Y', 'B', 'RYB'][Math.floor(r() * 4)], depth: sag ? Math.round(12 + r() * 38) : Math.round(6 + r() * 6), ms: Math.round(sag ? 60 + r() * 420 : 40 + r() * 160), cause: sag ? CAUSE[Math.floor(r() * CAUSE.length)] : 'Capacitor switching', trip: sag && r() < 0.22 }); } });
  return out.sort((a, b) => b.sort - a.sort); }
function PowerQualityB() {
  const p = useTones(); const [P] = usePlant(); const q = powerQuality(P?.id), ev = useMemo(() => events(P), [P]); const r = rng('pqv-' + (P?.id || 'all')), now = Date.now();
  const volt = Array.from({ length: 48 }, (_, i) => { const dip = i === 31 ? -14 : 0; return { t: now - (47 - i) * 1800e3, R: r1(q.v[0] + (r() - 0.5) * 3 + dip, 1), Y: r1(q.v[1] + (r() - 0.5) * 3 + dip * 0.6, 1), B: r1(q.v[2] + (r() - 0.5) * 3, 1) }; });
  const byPlant = PLANTS.map(x => ({ name: x.name, v: x.thd })).sort((a, b) => b.v - a.v);
  return <Board meta="Class A power analyser at each incomer · 10-cycle values, events from the analyser log">
    <Stats items={[{ label: 'Voltage R · Y · B', value: `${nf(q.v[0], 0)} · ${nf(q.v[1], 0)} · ${nf(q.v[2], 0)}`, unit: 'V', sub: 'Line to line, LT bus' }, { label: 'Voltage unbalance', value: nf(q.unbal, 1), unit: '%', sub: 'Limit 2 %', good: q.unbal > 2 ? false : null },
      { label: 'Frequency', value: nf(q.freq, 2), unit: 'Hz', sub: 'Band 49.9 to 50.05 Hz' }, { label: 'Power factor', value: nf(q.pf, 3), sub: q.pf >= 0.98 ? 'In the incentive band' : 'Below 0.98', good: q.pf < 0.98 ? false : null },
      { label: 'Voltage THD', value: nf(q.thdV, 1), unit: '%', sub: 'IEEE 519 limit 5 %' }, { label: 'Current THD', value: nf(q.thdI, 1), unit: '%', sub: 'IEEE 519 limit 8 %', good: q.thdI > 8 ? false : null, d: q.thdI > 8 ? 'Over the limit' : null, up: true }]} />
    <div className="grid g2">
      <Card title="Current harmonics against IEEE 519" sub="% of the fundamental · dot: the limit for each order" actions={<Leg items={[['Measured', p.main], ['Limit', p.base]]} />}>
        <Chart data={q.harm} series={[{ key: 'v', name: 'Measured', type: 'bar' }, { key: 'lim', name: 'Limit', type: 'dots', color: p.base }]} unit="%" dec={1} colorFn={d => (d.v > d.lim ? 'var(--bad)' : null)} barSize={26} />
      </Card>
      <Card title="Voltage of the last 24 hours" sub="each phase · the dip at 15:30 yesterday was a grid fault" actions={<Leg items={[['R', p.main], ['Y', p.soft], ['B', p.base]]} />}>
        <Chart data={volt} x="t" time hours series={[{ key: 'R', name: 'R', color: p.main }, { key: 'Y', name: 'Y', color: p.soft }, { key: 'B', name: 'B', color: p.base, width: 1.5 }]} refs={[{ y: 395, label: '−5 %', color: 'var(--warn)' }]} unit="V" dec={0} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title="Sags and swells this month" sub={`${ev.length} events · ${ev.filter(e => e.trip).length} stopped a machine`}>
        <div className="ppx-list" style={{ maxHeight: 420 }}><Grid rows={ev} cols={[{ label: 'When', f: e => e.when }, { label: 'Plant', f: e => e.plant }, { label: 'Event', f: e => e.kind, cls: e => (e.kind === 'Sag' ? 'warn' : '') }, { label: 'Phase', f: e => e.phase },
          { label: 'Depth', n: 1, f: e => `${e.depth} %` }, { label: 'Duration', n: 1, f: e => `${e.ms} ms` }, { label: 'Likely cause', f: e => e.cause, wrap: 1 }, { label: 'Effect', f: e => (e.trip ? 'Machine stopped' : 'No effect'), cls: e => (e.trip ? 'bad' : 'mut') }]} /></div>
      </Card>
      <Card title="Current THD by plant" sub="% at the incomer · limit 8 %">
        <Rows data={byPlant} series={[{ key: 'v', name: 'THD' }]} unit="%" dec={1} height={byPlant.length * 24 + 20} yWidth={110} refs={[{ x: 8, label: '8 %', color: 'var(--bad)' }]} colorFn={d => (d.v > 8 ? 'var(--bad)' : d.v > 6.5 ? 'var(--warn)' : null)} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 4 · Maximum demand and power factor ============================ */
const bill = x => x.kwhDay * 26 * x.rate;                      // ₹ for each month
const pfMoney = x => (x.pf >= 0.98 ? bill(x) * 0.01 * Math.min(2, (x.pf - 0.97) * 100 / 1) / 1e5 : -(bill(x) * 0.005 * Math.max(1, (0.98 - x.pf) * 100)) / 1e5);
function DemandPf() {
  const p = useTones(); const [P] = usePlant(); const now = Date.now();
  const rows = PLANTS.map(x => ({ name: sn(x.name), tip: x.name, id: x.id, md: x.md, kva: x.kva, pct: Math.round((x.md / x.kva) * 100), pf: x.pf, money: r1(pfMoney(x), 2) }));
  const K = P || { md: GROUP.md, kva: GROUP.kva, pf: GROUP.pf, id: 'all' }, r = rng('mdd-' + K.id);
  const days = Array.from({ length: 30 }, (_, i) => { const t = now - (29 - i) * DAYMS, sun = new Date(t + 5.5 * 3600e3).getUTCDay() === 0, peak = i === 21 ? 1.0 : 0.86 + r() * 0.1;
    return { t, md: Math.round(K.md * (sun ? 0.62 : peak)), pf: r1(Math.min(0.999, K.pf + (r() - 0.5) * 0.012 - (i === 12 ? 0.012 : 0)), 3) }; });
  const steps = (P || PLANT.PGL), nStep = 8, kvarStep = Math.round(steps.kva * 0.22 / nStep / 5) * 5;
  const stepState = i => (steps.id === 'PGL' && i === 3 ? 'fail' : i < Math.round(nStep * (steps.pf > 0.985 ? 0.75 : 0.88)) ? 'on' : 'off');
  const inc = rows.filter(x => x.money > 0).reduce((s, x) => s + x.money, 0), pen = rows.filter(x => x.money < 0).reduce((s, x) => s + x.money, 0);
  return <Board meta="Demand in 15-minute blocks from the utility meter · PF from the incomer analyser">
    <Stats items={[{ label: 'Maximum demand this month', value: nf(K.md, 0), unit: 'kVA', sub: `${nf((K.md / K.kva) * 100, 0)} % of ${nf(K.kva, 0)} kVA contract`, good: K.md / K.kva > 0.92 ? false : null },
      { label: 'Plants over 90 % of contract', value: rows.filter(x => x.pct > 90).length, sub: rows.filter(x => x.pct > 90).map(x => x.name).join(', ') || 'None', good: rows.some(x => x.pct > 90) ? false : null },
      { label: 'Power factor', value: nf(K.pf, 3), sub: 'Incentive band 0.98 and above', good: K.pf < 0.98 ? false : null }, { label: 'Plants below 0.98', value: rows.filter(x => x.pf < 0.98).length, sub: 'Incentive lost or penalty' },
      { label: 'PF incentive this month', value: lakh(inc), sub: 'Earned by plants in the band', good: true }, { label: 'PF loss this month', value: lakh(-pen), sub: 'Incentive lost and penalty', good: pen < 0 ? false : null }]} />
    <div className="grid g2">
      <Card title="Maximum demand against contract by plant" sub="kVA this month · dot: contract demand" actions={<Leg items={[['Maximum demand', p.main], ['Contract demand', p.base]]} />}>
        <Chart data={rows} series={[{ key: 'md', name: 'Maximum demand', type: 'bar' }, { key: 'kva', name: 'Contract demand', type: 'dots', color: p.base }]} unit="kVA" dec={0} angle={-35} colorFn={d => (d.pct > 92 ? 'var(--bad)' : d.pct > 90 ? 'var(--warn)' : null)} barSize={22} />
      </Card>
      <Card title={`Daily maximum demand · ${P ? P.name : 'group'}`} sub="last 30 days · the line is the contract demand">
        <Chart data={days} x="t" time series={[{ key: 'md', name: 'Maximum demand', type: 'bar' }]} refs={[{ y: K.kva, label: 'Contract', color: 'var(--bad)' }, { y: Math.round(K.kva * 0.9), label: '90 %', color: 'var(--warn)' }]} unit="kVA" dec={0} barSize={12} yDomain={[0, Math.round(K.kva * 1.08)]} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title="Power factor by plant" sub="this month · axis starts at 0.94">
        <Chart data={[...rows].sort((a, b) => a.pf - b.pf)} series={[{ key: 'pf', name: 'PF', type: 'bar' }]} dec={2} tipDec={3} angle={-35} barSize={22} yDomain={[0.94, 1]} ticks={[0.94, 0.95, 0.96, 0.97, 0.98, 0.99, 1]} refs={[{ y: 0.98, label: 'Incentive 0.98', color: 'var(--good)' }]} colorFn={d => (d.pf < 0.97 ? 'var(--bad)' : d.pf < 0.98 ? 'var(--warn)' : null)} />
      </Card>
      <Card title={`Power factor by day · ${P ? P.name : 'group'}`} sub="last 30 days · the band is the incentive range">
        <Chart data={days} x="t" time series={[{ key: 'pf', name: 'PF' }]} bands={[{ y1: 0.98, y2: 1, color: 'var(--good)', opacity: 0.08 }]} dec={3} yDomain={[0.95, 1]} ticks={[0.95, 0.96, 0.97, 0.98, 0.99, 1]} />
      </Card>
    </div>
    <div className="grid g12">
      <Card title={`APFC panel · ${steps.name}`} sub={`${nStep} steps of ${kvarStep} kVAr · contactor and capacitor current`}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>{Array.from({ length: nStep }, (_, i) => { const s = stepState(i);
          return <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '8px 10px', background: s === 'fail' ? 'var(--bad-soft)' : 'var(--bg)' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Step {i + 1}</div><div style={{ fontWeight: 650, fontSize: 13, color: s === 'fail' ? 'var(--bad)' : s === 'on' ? 'var(--text)' : 'var(--muted)' }}>{s === 'fail' ? 'Open · fault' : s === 'on' ? 'In service' : 'Off'}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{kvarStep} kVAr</div></div>; })}</div>
        {steps.id === 'PGL' && <div className="ppx-note" style={{ marginTop: 10, color: 'var(--bad)' }}>Step 4 capacitor is open. PF fell to 0.962. ₹1.1 lakh a month at risk.</div>}
      </Card>
      <Card title="Demand and power factor by plant" sub="money from the PF clause of each state tariff · demo values">
        <Grid rows={rows} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.name}</b> }, { label: 'Contract', n: 1, f: x => `${nf(x.kva, 0)} kVA` }, { label: 'Max demand', n: 1, f: x => `${nf(x.md, 0)} kVA` },
          { label: 'Of contract', n: 1, f: x => <Bar v={x.pct} max={100} min={50} text={`${x.pct} %`} color={x.pct > 92 ? 'var(--bad)' : x.pct > 90 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'PF', n: 1, f: x => nf(x.pf, 3), cls: x => (x.pf < 0.97 ? 'bad' : x.pf < 0.98 ? 'warn' : '') },
          { label: 'PF ₹ this month', n: 1, f: x => (x.money >= 0 ? `+${lakh(x.money)}` : `−${lakh(-x.money)}`), cls: x => (x.money < 0 ? 'bad' : 'good') }]} />
      </Card>
    </div>
  </Board>;
}

/* ============================ 5 · DG sets ============================ */
function DgSetsB() {
  const p = useTones(); const [P] = usePlant(); const all = useMemo(() => scope(P).flatMap(x => dgSets(x.id).map(d => ({ ...d, rate: x.rate }))), [P]);
  const run = all.filter(d => d.state === 'run'), hrs = all.reduce((s, d) => s + d.hoursM, 0), lit = all.reduce((s, d) => s + d.litresM, 0), kwh = Math.round(lit / 0.27), cost = all.reduce((s, d) => s + d.cost * d.litresM / 0.27, 0) / Math.max(kwh, 1);
  const grid = scope(P).reduce((s, x) => s + x.rate * x.kwhDay, 0) / scope(P).reduce((s, x) => s + x.kwhDay, 0);
  const byPlant = scope(P).map(x => { const l = dgSets(x.id); return { name: sn(x.name), tip: x.name, hours: l.reduce((s, d) => s + d.hoursM, 0), starts: l.reduce((s, d) => s + Math.round(d.hoursM / 1.6), 0), dg: r1(l.reduce((s, d) => s + d.cost, 0) / l.length, 1), grid: x.rate }; });
  const extra = ((cost - grid) * kwh) / 1e5;
  return <Board meta="Run state from the AMF panel · fuel from the tank level sensor and the fuel flow meter">
    <Stats items={[{ label: 'DG sets', value: all.length, sub: `${nf(all.reduce((s, d) => s + d.kva, 0) / 1000, 1)} MVA installed` }, { label: 'On load now', value: run.length, sub: run.length ? run.map(d => `${PLANT[d.plant].name} ${d.id}`).join(', ') : 'All on standby', good: run.length ? false : null },
      { label: 'Run hours this month', value: nf(hrs, 0), unit: 'h', sub: `${nf(kwh / 1000, 0)} MWh made` }, { label: 'Diesel this month', value: nf(lit / 1000, 1), unit: 'kL', sub: '0.27 L for each kWh, on average' },
      { label: 'DG cost for each kWh', value: `₹${nf(cost, 1)}`, sub: `Grid ₹${nf(grid, 1)} · ${nf(cost / grid, 1)} times more` }, { label: 'Extra cost over grid', value: lakh(extra), sub: 'This month, from grid dips' }]} />
    <div className="grid g2">
      <Card title="DG run hours this month by plant" sub="hours on load · grid dips and test runs" actions={<Leg items={[['Run hours', p.main]]} />}>
        <Chart data={byPlant} series={[{ key: 'hours', name: 'Run hours', type: 'bar' }]} unit="h" dec={0} angle={P ? 0 : -35} barSize={22} />
      </Card>
      <Card title="Cost for each kWh · DG against grid" sub="₹/kWh by plant" actions={<Leg items={[['DG', p.main], ['Grid', p.base]]} />}>
        <Chart data={byPlant} series={[{ key: 'dg', name: 'DG', type: 'bar' }, { key: 'grid', name: 'Grid', type: 'bar', color: p.base }]} unit="₹/kWh" dec={1} angle={P ? 0 : -35} barSize={14} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title="DG sets" sub="state, load, fuel and the last test run">
        <div className="ppx-list"><Grid rows={all} cols={[{ label: 'Plant', f: d => PLANT[d.plant].name }, { label: 'DG set', f: d => <b style={{ fontWeight: 600 }}>{d.id}</b> }, { label: 'Rating', n: 1, f: d => `${nf(d.kva, 0)} kVA` },
          { label: 'State', f: d => (d.state === 'run' ? `On load · ${fmtDur(d.since)}` : 'Standby · AMF ready'), cls: d => (d.state === 'run' ? 'warn' : 'mut') }, { label: 'Load', n: 1, f: d => (d.state === 'run' ? `${d.load} %` : '—') },
          { label: 'L/kWh', n: 1, f: d => (d.sfc ? nf(d.sfc, 2) : '—'), cls: d => (d.sfc > 0.26 ? 'warn' : '') }, { label: 'Tank', n: 1, f: d => <Bar v={d.tank} max={100} text={`${d.tank} %`} color={d.tank < 55 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'Hours · month', n: 1, f: d => nf(d.hoursM, 0) }, { label: 'Diesel · month', n: 1, f: d => `${nf(d.litresM, 0)} L` }, { label: '₹/kWh', n: 1, f: d => nf(d.cost, 1) }, { label: 'Last test', f: d => d.lastTest, cls: () => 'mut' }]} /></div>
      </Card>
      <Finding agent="Power Quality Agent" lines={['LGB Forge DG-01 ran 46 min in a grid dip at 42 % load. Fuel was 0.27 L/kWh, high for this load.', 'Run one DG at 70 to 80 % load in a dip, and shed the billet heaters in standby. Fuel for each kWh goes down by about 12 %.']}
        facts={[['DG cost', '₹26.4/kWh', 'warn'], ['Grid cost', '₹7.9/kWh'], ['Load', '42 %', 'warn'], ['Run time', '46 min']]} actions={['Set the DG load shedding plan', 'Test run DG-02 this week']} />
    </div>
  </Board>;
}

/* ============================ 6 · Renewable energy and ESG ============================ */
const solarCurve = h => (h < 6 || h > 18.5 ? 0 : Math.max(0, Math.sin(((h - 6) / 12.5) * Math.PI)) ** 1.25);
function Renewables() {
  const p = useTones(); const [P] = usePlant(); const [tab, tabs] = useTabs([{ id: 'gen', label: 'Generation' }, { id: 'hour', label: 'Grid and renewables by hour' }, { id: 'esg', label: 'ESG and BRSR' }]);
  const K = P || GROUP, days = useMemo(() => energyDays(P?.id), [P]);
  const reDay = K.solarDay + K.windDay, share = P ? reShare(P) : GROUP.reShare, monthRe = days.reduce((s, d) => s + d.solar + d.wind, 0), co2 = (monthRe / 1000) * CEA;
  const plants = PLANTS.map(x => ({ name: x.name, id: x.id, solar: x.solar, wind: x.wind, wd: x.windDay, share: reShare(x), pr: Math.round(76 + rng('pr-' + x.id)() * 6) })).map(x => ({ ...x, yieldK: r1(5.47 * x.pr / 100, 2), sd: Math.round(x.solar * 5.47 * x.pr / 100) })).sort((a, b) => b.share - a.share);
  return <Board meta="Solar from the inverters · wind from the PPA meter at the substation · grid from the utility meter">
    {tabs}
    {tab === 'gen' && <>
      <Stats items={[{ label: 'Rooftop solar', value: nf(K.solar / 1000, 2), unit: 'MWp', sub: P ? `${P.name}` : 'On 13 plants · Annur 1.4 MWp' }, { label: 'Wind power purchase', value: nf(K.wind, 1), unit: 'MW', sub: K.wind ? 'Group captive · Tamil Nadu' : 'No wind PPA in this state' },
        { label: 'Renewable energy today', value: nf(reDay / 1000, 1), unit: 'MWh', sub: `Solar ${nf(K.solarDay / 1000, 1)} · wind ${nf(K.windDay / 1000, 1)}` }, { label: 'Renewable share', value: nf(share, 1), unit: '%', sub: 'Target 18 % by FY 2027-28' },
        { label: 'Renewable energy · 30 days', value: nf(monthRe / 1e5, 1), unit: 'lakh kWh', sub: `₹${nf((monthRe * (P ? P.rate : 8.1)) / 1e5, 0)} lakh of grid power saved` }, { label: 'CO₂ avoided · 30 days', value: nf(co2, 0), unit: 't', sub: `CEA factor ${CEA} t/MWh` }]} />
      <Card title={`Energy by source · ${P ? P.name : 'group'} · last 30 days`} sub="MWh each day · solar and wind first, then grid and DG" actions={<Leg items={[['Solar', p.main], ['Wind', p.soft], ['Grid', p.base], ['DG', 'var(--warn)']]} />}>
        <Chart data={days.map(d => ({ ...d, s: r1(d.solar / 1000), w: r1(d.wind / 1000), g: r1(d.grid / 1000), d: r1(d.dg / 1000) }))} x="t" time series={[{ key: 's', name: 'Solar', type: 'bar', stack: 'e' }, { key: 'w', name: 'Wind', type: 'bar', stack: 'e', color: p.soft }, { key: 'g', name: 'Grid', type: 'bar', stack: 'e', color: p.base }, { key: 'd', name: 'DG', type: 'bar', stack: 'e', color: 'var(--warn)' }]} unit="MWh" dec={0} barSize={16} height={240} />
      </Card>
      <div className="grid g2">
        <Card title="Renewable share by plant" sub="% of plant energy · today">
          <Rows data={plants} series={[{ key: 'share', name: 'Renewable share' }]} unit="%" dec={1} height={plants.length * 24 + 20} yWidth={110} refs={[{ x: 18, label: 'Target 18 %', color: 'var(--good)' }]} />
        </Card>
        <Card title="Solar and wind by plant" sub="today · specific yield and performance ratio of the rooftop plants">
          <Grid rows={plants} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.name}</b> }, { label: 'Solar', n: 1, f: x => `${nf(x.solar, 0)} kWp` }, { label: 'Solar today', n: 1, f: x => `${nf(x.sd, 0)} kWh` }, { label: 'kWh/kWp', n: 1, f: x => nf(x.yieldK, 2) },
            { label: 'PR', n: 1, f: x => `${x.pr} %`, cls: x => (x.pr < 78 ? 'warn' : '') }, { label: 'Wind today', n: 1, f: x => (x.wd ? `${nf(x.wd, 0)} kWh` : '—') }, { label: 'RE share', f: x => <Bar v={x.share} max={30} text={`${nf(x.share, 1)} %`} /> }]} />
        </Card>
      </div>
    </>}
    {tab === 'hour' && <HourTab P={P} />}
    {tab === 'esg' && <EsgTab />}
  </Board>;
}
function HourTab({ P: P0 }) {
  const p = useTones(); const P = P0 || PLANT.ANR, shape = loadShape(P.id, 'r'), wind = P.windDay / 24;
  const rows = shape.map((kva, h) => { const load = Math.round(kva * P.pf), sol = Math.round(P.solar * 0.78 * solarCurve(h + 0.5)), w = Math.round(wind * (h >= 12 && h < 20 ? 1.25 : 0.8)), g = Math.max(0, load - sol - w);
    return { name: `${String(h).padStart(2, '0')}:00`, h, load, sol, w, g, peak: peakHour(P, h) }; });
  const solMax = Math.max(...rows.map(x => x.sol)), solE = rows.reduce((s, x) => s + x.sol, 0), loadE = rows.reduce((s, x) => s + x.load, 0), peakG = rows.filter(x => x.peak).reduce((s, x) => s + x.g, 0);
  const peaks = rows.filter(x => x.peak);
  return <>
    {!P0 && <div className="lgb-scope">Shown for <b>{P.name}</b>. Select a plant at the top to see another plant.</div>}
    <Stats items={[{ label: 'Solar peak', value: nf(solMax, 0), unit: 'kW', sub: `${nf((solMax / rows[12].load) * 100, 0)} % of the noon load` }, { label: 'Solar share today', value: nf((solE / loadE) * 100, 1), unit: '%', sub: 'All solar is used in the plant' },
      { label: 'Wind share today', value: nf((rows.reduce((s, x) => s + x.w, 0) / loadE) * 100, 1), unit: '%', sub: P.wind ? `${P.wind} MW PPA` : 'No wind PPA' }, { label: 'Grid in peak tariff hours', value: nf(peakG / 1000, 1), unit: 'MWh', sub: `${peaks.length} peak hours · ${P.st} tariff` },
      { label: 'Load that can move to solar hours', value: nf(Math.round(P.md * 0.06), 0), unit: 'kW', sub: 'Tempering and washing · agent finding' }]} />
    <Card title={`Load and sources by hour · ${P.name}`} sub="kW · a typical working day · shaded hours have the peak tariff" actions={<Leg items={[['Solar', p.main], ['Wind', p.soft], ['Grid', p.base], ['Plant load', 'var(--text)', 1]]} />}>
      <Chart data={rows} series={[{ key: 'sol', name: 'Solar', type: 'bar', stack: 's' }, { key: 'w', name: 'Wind', type: 'bar', stack: 's', color: p.soft }, { key: 'g', name: 'Grid', type: 'bar', stack: 's', color: p.base }, { key: 'load', name: 'Plant load', color: 'var(--text)', width: 1.6 }]}
        bands={peaks.length ? [{ x1: peaks[0].name, x2: peaks[Math.min(3, peaks.length - 1)].name, label: 'Peak tariff' }, ...(peaks.length > 4 ? [{ x1: peaks[4].name, x2: peaks[peaks.length - 1].name }] : [])] : []} unit="kW" dec={0} barSize={20} height={280} />
    </Card>
    <div className="grid g2">
      <Finding agent="Energy Agent" lines={[`Move tempering and part washing at ${P.name} to 11:00 to 15:00, when solar is at its peak.`, `The grid draw in the peak tariff hours goes down by about ${nf(Math.round(P.md * 0.06), 0)} kW. Value ₹${nf(P.md * 0.06 * 4 * 300 * P.rate * 0.25 / 1e5, 1)} lakh a year.`]}
        facts={[['Solar peak', `${nf(solMax, 0)} kW`], ['Peak hours', `${peaks.length} h`], ['Load to move', `${nf(Math.round(P.md * 0.06), 0)} kW`]]} actions={['Send the new shift plan to the plant head', 'Add 600 kWp on the new shed roof']} />
      <Card title="Hours of the day" sub="kW by source">
        <div className="ppx-list" style={{ maxHeight: 330 }}><Grid rows={rows} cols={[{ label: 'Hour', f: x => x.name }, { label: 'Tariff', f: x => (x.peak ? 'Peak' : 'Normal'), cls: x => (x.peak ? 'warn' : 'mut') }, { label: 'Load', n: 1, f: x => nf(x.load, 0) }, { label: 'Solar', n: 1, f: x => nf(x.sol, 0) }, { label: 'Wind', n: 1, f: x => nf(x.w, 0) }, { label: 'Grid', n: 1, f: x => nf(x.g, 0) }]} /></div>
      </Card>
    </div>
  </>;
}
function EsgTab() {
  const p = useTones(); const DAYS_YTD = 254, TURN = 2860;                // FY 2026-27 to date: 1 Apr to 10 Dec; turnover in ₹ crore for the year to date (demo)
  const rows = PLANTS.map(x => { const tot = x.kwhDay * DAYS_YTD * 0.97, re = (x.solarDay + x.windDay) * DAYS_YTD, dg = tot * 0.004, grid = tot - re - dg, gas = x.gas * DAYS_YTD * 10.5;  // kWh; gas sm³ × 10.5 kWh
    return { name: x.name, tot, re, grid, dg, gas, s2: (grid / 1000) * CEA }; });
  const S = k => rows.reduce((s, x) => s + x[k], 0), GJ = kwh => kwh * 0.0036;
  const tot = S('tot') + S('gas'), re = S('re');
  const brsr = [['From renewable sources', 'Electricity · solar and wind', GJ(re)], ['', 'Fuel · none', 0], ['From non-renewable sources', 'Electricity · grid', GJ(S('grid'))], ['', 'Fuel · diesel for DG sets', GJ(S('dg'))], ['', 'Fuel · natural gas and LPG for furnaces', GJ(S('gas'))]];
  const fy = [{ name: 'FY 2024-25', v: 130.51, src: 'BRSR' }, { name: 'FY 2025-26', v: 217, src: 'BRSR' }, { name: 'FY 2026-27 to date', v: r1(re / 1e5, 1), src: 'Demo' }];
  return <>
    <Stats items={[{ label: 'Total energy · FY to date', value: nf(GJ(tot) / 1000, 0), unit: "'000 GJ", sub: '1 Apr to 10 Dec 2026' }, { label: 'Renewable share', value: nf((GJ(re) / GJ(tot)) * 100, 1), unit: '%', sub: 'Of all energy, fuels included' },
      { label: 'Scope 2 emissions', value: nf(S('s2'), 0), unit: 't CO₂e', sub: `Grid × ${CEA} t/MWh (CEA)` }, { label: 'CO₂ avoided by renewables', value: nf((re / 1000) * CEA, 0), unit: 't', sub: 'Against grid power' },
      { label: 'Energy intensity', value: nf(GJ(tot) / TURN, 1), unit: 'GJ/₹ crore', sub: 'Of turnover · demo turnover' }, { label: 'Renewable units', value: nf(re / 1e5, 1), unit: 'lakh kWh', sub: 'FY to date · demo data' }]} />
    <div className="grid g12">
      <Card title="Renewable units used in production" sub="lakh kWh · FY 2024-25 and 2025-26 as reported in the BRSR · this year from the meters (demo)">
        <Chart data={fy} series={[{ key: 'v', name: 'Renewable units', type: 'bar' }]} unit="lakh kWh" dec={0} colorFn={d => (d.src === 'Demo' ? p.soft : null)} barSize={44} height={250} />
        <div className="ppx-note">Reported: renewable units rose from 130.51 lakh to 217 lakh in FY 2025-26 (BRSR). The bar for this year is demo data.</div>
      </Card>
      <Card title="BRSR Principle 6 · energy consumption" sub="Essential indicator 1 · FY 2026-27 to date · filled from the meters by the ESG Agent · demo data">
        <table className="ppx-tb"><thead><tr><th>Source</th><th>Item</th><th className="n">GJ</th><th className="n">Share</th></tr></thead>
          <tbody>{brsr.map(([a, b, v], i) => <tr key={i}><td>{a}</td><td>{b}</td><td className="n">{nf(v, 0)}</td><td className="n">{v ? `${nf((v / GJ(tot)) * 100, 1)} %` : '—'}</td></tr>)}
            <tr className="tot"><td>Total energy consumed</td><td /><td className="n">{nf(GJ(tot), 0)}</td><td className="n">100 %</td></tr>
            <tr><td>Energy intensity for each ₹ crore of turnover</td><td className="mut">demo turnover ₹{nf(TURN, 0)} crore</td><td className="n">{nf(GJ(tot) / TURN, 1)}</td><td /></tr>
            <tr><td>Scope 2 emissions</td><td className="mut">grid kWh × {CEA} kg/kWh</td><td className="n">{nf(S('s2'), 0)} t</td><td /></tr></tbody></table>
      </Card>
    </div>
    <Card title="Scope 2 emissions by plant" sub="t CO₂e · FY to date · grid power only">
      <Grid rows={[...rows].sort((a, b) => b.s2 - a.s2)} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.name}</b> }, { label: 'Energy', n: 1, f: x => `${nf(x.tot / 1e6, 2)} GWh` }, { label: 'Grid', n: 1, f: x => `${nf(x.grid / 1e6, 2)} GWh` },
        { label: 'Renewable', n: 1, f: x => `${nf(x.re / 1e6, 2)} GWh` }, { label: 'Renewable share', n: 1, f: x => <Bar v={(x.re / x.tot) * 100} max={30} text={`${nf((x.re / x.tot) * 100, 1)} %`} /> }, { label: 'Scope 2', n: 1, f: x => `${nf(x.s2, 0)} t` }]}
        total={['Group', `${nf(S('tot') / 1e6, 1)} GWh`, `${nf(S('grid') / 1e6, 1)} GWh`, `${nf(re / 1e6, 1)} GWh`, `${nf((re / S('tot')) * 100, 1)} %`, `${nf(S('s2'), 0)} t`]} />
    </Card>
  </>;
}

export default { 'live-sld': LiveSld, transformers: Transformers, 'power-quality': PowerQualityB, 'demand-pf': DemandPf, 'dg-sets': DgSetsB, renewables: Renewables };
