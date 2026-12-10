/* Navya Tyres boards, part D: the power network and renewables.
   Live single line diagram, transformers with power quality and DG sets, demand forecast with power factor, and renewable energy with carbon for each tyre.
   Data from shared/analytics/tyre.js (plant values, machines) and tyre-d.js (network, forecast, power quality, carbon). Every number is a demo value. */
import React, { useMemo, useState } from 'react';
import { X, Check } from 'lucide-react';
import { PLANTS, PLANT, GROUP, TOD, rng, r1, pad } from '../shared/analytics/tyre.js';
import { NOW_H, NOW_I, GRID_CO2, STEAM_CO2, DIESEL_CO2, DEMAND_RS, PF_BAND, IEEE, SUPPLY, PPA_KIND, SND_START, network, forecast, fcPeak, dgSets, powerQuality, dips, apfc, pfDays, pfMoney,
  reHours, reDays, carbon, shapeAt } from '../shared/analytics/tyre-d.js';
import { Board, usePlant, usePlantOr, Scope, useTabs, AssetPop, Pop, Stats, Grid, Bar, Chart, Rows, Dots, Leg, Finding, Card, Tag, useTones, nf } from './tyre-ui.jsx';
import { Mimic, Bus, Breaker, Switch, Transformer, Generator, PVArray, Capacitor, Earth } from './kit.jsx';

const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const TONE = { bad: 'var(--bad)', warn: 'var(--warn)' };
const lakh = v => `₹${nf(v, Math.abs(v) >= 100 ? 0 : 1)} lakh`;
const HOURS_Y = 8400;                       // hours of a year: the tyre plants run three shifts
const scope = P => (P ? [P] : PLANTS);
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0);
const ds = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const hm = h => `${pad(Math.floor(h))}:${pad(Math.round((h % 1) * 60))}`;
const W = ({ x1, y1, x2, y2, tone }) => <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: TONE[tone] || 'var(--m-power)', strokeWidth: 2 }} />;
/** Value box on a drawing. */
const VB = ({ x, y, w = 104, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={36} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? TONE[tone] : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 8} y={y + 13} style={T(8.5, 600, MUT)}>{label}</text><text x={x + 8} y={y + 29} style={T(13, 700, tone ? TONE[tone] : 'var(--m-text)')}>{value}<tspan style={T(9.5, 400, MUT)}> {unit}</tspan></text></g>;
/** Split a name into lines of n characters at the spaces. */
const wrap = (s, n) => s.replace(' · ', ' ').split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + ' ' + w).length <= n) a[a.length - 1] = l + ' ' + w; else a.push(w); return a; }, []);
/** A window with a title, key values and more content. */
function InfoPop({ title, tag, sub, kv = [], note, onClose, children, wide }) {
  return <Pop onClose={onClose} wide={wide}>
    <div className="h">{title}{tag}<button className="ibtn x" onClick={onClose} aria-label="Close"><X size={15} /></button></div>
    {sub && <div className="sub">{sub}</div>}
    {note && <div className={`note ${note[0] === 'bad' ? 'bad' : ''}`}>{note[1]}</div>}
    {kv.length > 0 && <div className="kv">{kv.map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}</div>}
    {children}
  </Pop>;
}
function ActBtn({ label, pri }) { const [d, setD] = useState(false); return <button className={`btn sm ${d ? 'done' : pri ? 'pri' : ''}`} disabled={d} onClick={() => setD(true)}>{d && <Check />}{label}</button>; }

/* ============================ 1 · Live single line diagram ============================ */
const mixPop = f => ({ ...f.m, kw: f.kw, load: f.pct });
function PowerSld({ c }) {
  const [P, , fb] = usePlantOr('CHN'); const N = useMemo(() => network(P.id), [P]); const [pop, setPop] = useState(null);
  const S = N.S, ap = apfc(P.id), apOn = sum(ap, a => a.kvar), apAll = sum(ap, a => a.step * 8), apFail = ap.find(a => a.fail);
  const fkw = sum(N.feeds, f => f.kw), mwh = r1((sum(forecast(P.id).filter(d => d.act != null), d => d.act) * P.pf) / 4 / 1000 + (P.solarDay * 0.82) / 1000, 1);
  /* feeder boxes in order of the transformers: a mixer drive box, one box for each LT feeder, the APFC box on the last section with APFC */
  const secs = N.trs.map(t => { const mix = t.feeds.filter(f => f.mixer), lt = t.feeds.filter(f => !f.mixer);
    return { t, boxes: [...(mix.length ? [{ kind: 'mix', list: mix, w: 1.4 }] : []), ...lt.map(f => ({ kind: 'feed', f, w: 1 }))] }; });
  const lastAp = secs.map(s => s.t.apfc).lastIndexOf(true); secs[lastAp].boxes.push({ kind: 'apfc', w: 1 });
  const X0 = 40, X1 = 1240, unit = (X1 - X0) / sum(secs, s => sum(s.boxes, b => b.w));
  let acc = 0; secs.forEach(s => { s.x0 = X0 + acc * unit; s.boxes.forEach(b => { b.x = X0 + acc * unit; b.bw = b.w * unit; acc += b.w; }); s.x1 = X0 + acc * unit; s.tx = Math.round(s.x0 + 34); });
  const trTone = t => (t.load > 85 || t.oil > 75 ? 'warn' : null);
  const sx = 990, dx = 1150, ptr = S.ptr > 0, ptrLoad = ptr ? Math.round((N.kva / S.ptr) * 100) : 0;
  const notes = [...N.trs.filter(t => t.note).map(t => [t.sev || 'warn', `${t.id}: ${t.note}`]), ...N.feeds.filter(f => f.note && f.sev).map(f => [f.sev, `${f.mixer ? f.id : f.name}: ${f.note}`]), ...(apFail ? [['warn', `${apFail.id} on ${apFail.tr}: step 5 contactor failed. PF ${nf(P.pf, 3)}, below the ${PF_BAND} band.`]] : [])];
  const click = v => ({ onClick: () => setPop(v), style: { cursor: 'pointer' } });
  return <Board meta="Breaker states from the relays · kW, kVA and PF from each feeder meter · updated every 5 s">
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: `Grid incomer · ${S.kv} kV`, value: nf(N.kva, 0), unit: 'kVA', sub: `${nf((N.kva / P.kva) * 100, 0)} % of ${nf(P.kva, 0)} kVA contract` },
      { label: 'Power factor', value: nf(P.pf, 3), sub: P.pf >= PF_BAND ? 'In the incentive band' : `Below the ${PF_BAND} band`, good: P.pf >= PF_BAND ? null : false, d: P.pf < PF_BAND ? 'Low' : null },
      { label: 'Grid power', value: nf(N.grid, 0), unit: 'kW', sub: `kVA × PF · RE PPA ${nf(N.ppa, 0)} kW of it` }, { label: 'Rooftop solar now', value: nf(N.solar, 0), unit: 'kW', sub: `${nf((N.solar / N.load) * 100, 0)} % of the load` },
      { label: 'Plant load', value: nf(N.load, 0), unit: 'kW', sub: 'Grid power + solar' }, { label: 'DG sets', value: 'Standby', sub: `${N.dg.length} sets · AMF ready · breaker open` }]} />
    <Card title={`Single line diagram · ${P.name}`} sub={`${S.kv} kV incomer${ptr ? ` · ${S.kv}/${S.ht} kV main transformer` : ''} · ${S.ht} kV HT bus · ${N.trs.length} transformers to 415 V · solar and DG on the HT bus · select any part for details`}>
      <Mimic c={c} w={1280} h={612} legend={false}>
        {/* grid incomer */}
        <text x={X0} y={18} style={T(11, 700)}>GRID · {S.util} {S.kv} kV</text>
        <g {...click({ k: 'inc' })}><rect x={X0} y={26} width={44} height={168} fill="transparent" />
          <Switch x={60} y={32} len={20} closed /><W x1={60} y1={52} x2={60} y2={72} /><Breaker x={60} y={80} s={15} closed />
          {ptr ? <><W x1={60} y1={88} x2={60} y2={102} /><Transformer x={60} y={112} r={12} /><W x1={60} y1={138} x2={60} y2={158} /></> : <W x1={60} y1={88} x2={60} y2={158} />}
          <Breaker x={60} y={165} s={12} closed /><W x1={60} y1={171} x2={60} y2={200} /></g>
        {ptr && <g {...click({ k: 'ptr' })}><text x={82} y={122} style={T(10, 700)}>PTR-1 · {S.kv}/{S.ht} kV</text><text x={82} y={135} style={T(9.5, 400, MUT)}>{nf(S.ptr / 1000, 0)} MVA · {ptrLoad} % load</text></g>}
        <g {...click({ k: 'inc' })}>
          <VB x={100} y={26} label="DEMAND" value={nf(N.kva, 0)} unit="kVA" /><VB x={210} y={26} w={76} label="PF" value={nf(P.pf, 3)} unit="" tone={P.pf < PF_BAND ? 'warn' : null} />
          <VB x={292} y={26} label="GRID POWER" value={nf(N.grid, 0)} unit="kW" /><VB x={402} y={26} w={128} label="RE PPA · WHEELED" value={nf(N.ppa, 0)} unit="kW" />
          <VB x={100} y={68} label="VOLTAGE" value={nf(N.v[0], 2)} unit="kV" /><VB x={210} y={68} w={76} label="FREQUENCY" value={nf(powerQuality(P.id).freq, 2)} unit="Hz" />
          <VB x={292} y={68} label="CURRENT THD" value={nf(P.thd, 1)} unit="%" /><VB x={402} y={68} w={128} label="ENERGY TODAY" value={nf(mwh, 1)} unit="MWh" /></g>
        <Bus x1={X0} x2={X1} y={200} kind="hv" />
        <text x={ptr ? 230 : 100} y={192} style={T(9.5, 700, MUT)}>HT BUS · {S.ht} kV</text>
        {/* rooftop solar on the HT bus through the inverter transformer */}
        <g {...click({ k: 'pv' })}><rect x={sx - 60} y={6} width={130} height={190} fill="transparent" />
          <text x={sx - 50} y={16} style={T(10, 700, MUT)}>ROOFTOP SOLAR</text>
          <PVArray x={sx - 50} y={24} cols={5} rows={2} mw={18} mh={10} /><W x1={sx} y1={48} x2={sx} y2={62} />
          <rect x={sx - 34} y={62} width={68} height={20} rx="4" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} /><text x={sx} y={76} textAnchor="middle" style={T(9, 600)}>{N.invN} × INV</text>
          <W x1={sx} y1={82} x2={sx} y2={102} /><Transformer x={sx} y={112} r={11} /><W x1={sx} y1={136} x2={sx} y2={158} /><Breaker x={sx} y={165} s={12} closed /><W x1={sx} y1={171} x2={sx} y2={200} />
          <text x={sx + 16} y={120} style={T(11, 700)}>{nf(N.solar, 0)} kW</text><text x={sx + 16} y={133} style={T(9, 400, MUT)}>{nf(P.solar, 0)} kWp</text></g>
        {/* DG sets: AMF, step-up transformer, breaker open */}
        <text x={dx - 40} y={14} style={T(10, 700, MUT)}>DG SETS · AMF</text>
        {N.dg.map((d, i) => { const x = dx - 40 + i * (N.dg.length > 2 ? 40 : 60); return <g key={d.id} {...click({ k: 'dg', d })}>
          <text x={x} y={29} textAnchor="middle" style={T(8.5, 600)}>{d.id}</text><Generator x={x} y={48} r={13} on={false} /><W x1={x} y1={61} x2={x} y2={86} /></g>; })}
        <W x1={dx - 40} y1={86} x2={dx - 40 + (N.dg.length - 1) * (N.dg.length > 2 ? 40 : 60)} y2={86} />
        <W x1={dx} y1={86} x2={dx} y2={102} /><Transformer x={dx} y={112} r={11} /><W x1={dx} y1={136} x2={dx} y2={158} /><Breaker x={dx} y={165} s={12} closed={false} /><W x1={dx} y1={171} x2={dx} y2={200} />
        <text x={dx - 16} y={120} textAnchor="end" style={T(9.5, 600, MUT)}>AMF open</text><text x={dx - 16} y={133} textAnchor="end" style={T(9, 400, MUT)}>Standby</text>
        {/* transformers and LT sections */}
        {secs.map((s, i) => { const t = s.t, x = s.tx, tn = trTone(t), a = s.x0 + (i ? 8 : 0), b = s.x1 - (i < secs.length - 1 ? 8 : 0); return <g key={t.id}>
          <g {...click({ k: 'tr', t })}><rect x={x - 16} y={204} width={96} height={86} fill="transparent" />
            <W x1={x} y1={200} x2={x} y2={206} /><Breaker x={x} y={212} s={12} closed /><W x1={x} y1={218} x2={x} y2={226} />
            <Transformer x={x} y={238} r={12} /><W x1={x} y1={263} x2={x} y2={282} /><Breaker x={x} y={290} s={13} closed /><W x1={x} y1={297} x2={x} y2={318} />
            <text x={x + 18} y={236} style={T(11, 700, tn ? TONE[tn] : 'var(--m-text)')}>{t.id}</text>
            <text x={x + 18} y={249} style={T(9.5, 600, tn ? TONE[tn] : 'var(--m-text)')}>{t.load} % load</text>
            <text x={x + 18} y={262} style={T(9.5, 400, t.oil > 75 ? 'var(--warn)' : MUT)}>oil {t.oil} °C</text>
            <text x={x + 18} y={275} style={T(9.5, 400, t.thd > 7.5 ? 'var(--warn)' : MUT)}>THD {nf(t.thd, 1)} %</text></g>
          <Bus x1={a} x2={b} y={318} />
          <text x={a + 2} y={311} style={T(8.5, 700, MUT)}>{s.boxes.length > 1 ? `PCC ${i + 1} · 415 V` : '415 V'}</text>
          {i < secs.length - 1 && <Breaker x={s.x1} y={318} s={12} closed={false} />}
          {s.boxes.map((bx, j) => { const cx = bx.x + bx.bw / 2, L = bx.x + 4, bw = bx.bw - 8;
            if (bx.kind === 'mix') { const sev = bx.list.some(f => f.sev === 'bad') ? 'bad' : bx.list.some(f => f.sev) ? 'warn' : null;
              return <g key={j}><W x1={cx} y1={318} x2={cx} y2={332} /><Breaker x={cx} y={339} s={12} closed /><W x1={cx} y1={345} x2={cx} y2={360} />
                <rect x={L} y={360} width={bw} height={104} rx="6" style={{ fill: 'var(--bg)', stroke: sev ? TONE[sev] : 'var(--m-eq-3)', strokeWidth: sev ? 1.8 : 1 }} />
                <text x={L + 7} y={374} style={T(9, 650)}>Mixer drives</text>
                {bx.list.map((f, q) => { const y = 393 + q * 18, col = f.state === 'trip' ? 'var(--bad)' : f.open || f.state === 'idle' ? MUT : 'var(--m-text)';
                  return <g key={f.id} {...click({ k: 'mx', f })}><rect x={L + 2} y={y - 12} width={bw - 4} height={16} fill="transparent" />
                    <rect x={L + 7} y={y - 7} width={7} height={7} rx="1" style={{ fill: f.open ? 'var(--bg)' : 'var(--m-power)', stroke: f.state === 'trip' ? 'var(--bad)' : 'var(--m-power)', strokeWidth: 1.2 }} />
                    <text x={L + 18} y={y} style={T(9.5, 650, f.state === 'trip' ? 'var(--bad)' : 'var(--m-text)')}>{f.id}</text>
                    <text x={L + bw - 7} y={y} textAnchor="end" style={T(10, 700, col)}>{f.state === 'trip' ? 'Tripped' : f.state === 'pm' ? 'Isolated' : `${nf(f.kw, 0)} kW`}</text></g>; })}
                <text x={L + 7} y={456} style={T(8.5, 400, MUT)}>VFD · PF {nf(bx.list[0].pf, 2)}</text></g>; }
            if (bx.kind === 'apfc') return <g key={j} {...click({ k: 'apfc' })}><W x1={cx} y1={318} x2={cx} y2={332} /><Breaker x={cx} y={339} s={12} closed /><W x1={cx} y1={345} x2={cx} y2={360} />
              <rect x={L} y={360} width={bw} height={104} rx="6" style={{ fill: 'var(--bg)', stroke: apFail ? TONE.warn : 'var(--m-eq-3)', strokeWidth: apFail ? 1.8 : 1 }} />
              <text x={L + 7} y={374} style={T(9, 650)}>APFC panels</text><Capacitor x={L + 19} y={384} />
              <text x={L + 7} y={414} style={T(13, 700, apFail ? 'var(--warn)' : 'var(--m-text)')}>{nf(apOn, 0)}<tspan style={T(9, 400, MUT)}> kVAr</tspan></text>
              <text x={L + 7} y={428} style={T(9, 400, MUT)}>of {nf(apAll, 0)} kVAr</text>
              <text x={L + 7} y={442} style={T(9, 400, MUT)}>{ap.length} panels · 8 steps</text>
              <text x={L + 7} y={456} style={T(9, 600, apFail ? 'var(--warn)' : MUT)}>{apFail ? 'Step 5 failed' : 'In service'}</text></g>;
            const f = bx.f, tn = f.sev;
            return <g key={j} {...click({ k: 'feed', f })}><W x1={cx} y1={318} x2={cx} y2={332} /><Breaker x={cx} y={339} s={12} closed /><W x1={cx} y1={345} x2={cx} y2={360} />
              <rect x={L} y={360} width={bw} height={104} rx="6" style={{ fill: 'var(--bg)', stroke: tn ? TONE[tn] : 'var(--m-eq-3)', strokeWidth: tn ? 1.8 : 1 }} />
              {wrap(f.name, Math.floor((bw - 12) / 5.3)).slice(0, 2).map((s2, q) => <text key={q} x={L + 7} y={374 + q * 11} style={T(9, 650)}>{s2}</text>)}
              <text x={L + 7} y={410} style={T(13, 700, tn ? TONE[tn] : 'var(--m-text)')}>{nf(f.kw, 0)}<tspan style={T(9, 400, MUT)}> kW</tspan></text>
              <text x={L + 7} y={423} style={T(9, 400, MUT)}>{nf(f.kva, 0)} kVA</text>
              <text x={L + 7} y={435} style={T(9, 400, MUT)}>PF {nf(f.pf, 2)} · {f.pct} %</text>
              <rect x={L + 7} y={440} width={bw - 14} height={4} rx="2" style={{ fill: 'var(--m-eq-2)' }} /><rect x={L + 7} y={440} width={(bw - 14) * Math.min(1, f.pct / 100)} height={4} rx="2" style={{ fill: tn ? TONE[tn] : 'var(--brand)' }} />
              <text x={L + 7} y={457} style={T(8.5, 400, tn ? TONE[tn] : MUT)}>{f.n ? `${f.run} of ${f.n} on` : 'In service'}</text></g>; })}
        </g>; })}
        <Earth x={X0 + 6} y={206} />
        {notes.slice(0, 4).map(([sev, t], i) => <text key={i} x={X0} y={492 + i * 16} style={T(10.5, 600, TONE[sev] || 'var(--warn)')}>{t}</text>)}
        <text x={X0} y={584} style={T(10, 400, MUT)}>Feeders {nf(fkw, 0)} kW + losses {nf(N.losses, 0)} kW = plant load {nf(N.load, 0)} kW = grid {nf(N.grid, 0)} kW ({nf(N.kva, 0)} kVA × PF {nf(P.pf, 3)}) + solar {nf(N.solar, 0)} kW</text>
        <text x={X1 + 30} y={604} textAnchor="end" style={T(9.5, 400, MUT)}>Filled breaker = closed · hollow = open · hollow square between PCCs = bus coupler, open · amber = near a limit · red = tripped</text>
      </Mimic>
    </Card>
    <Card title="Feeders" sub={`${P.name} · kW, kVA, PF and current from the feeder meters · PF before the APFC panels`}>
      <Grid rows={N.feeds} onPick={f => setPop(f.mixer ? { k: 'mx', f } : { k: 'feed', f })} cols={[{ label: 'Feeder', f: f => <b style={{ fontWeight: 600 }}>{f.mixer ? `${f.id} · mixer drive` : f.name}</b> }, { label: 'Transformer', f: f => f.tr },
        { label: 'Breaker', f: f => (f.state === 'trip' ? 'Tripped' : f.open ? 'Open' : 'Closed'), cls: f => (f.state === 'trip' ? 'bad' : f.open ? 'mut' : 'good') },
        { label: 'Load', n: 1, f: f => <Bar v={f.kw} max={f.rated} text={`${nf(f.kw, 0)} kW`} color={f.sev ? TONE[f.sev] : 'var(--brand)'} /> }, { label: 'kVA', n: 1, f: f => nf(f.kva, 0) }, { label: 'PF', n: 1, f: f => (f.kw ? nf(f.pf, 2) : '—') },
        { label: 'Current', n: 1, f: f => `${nf(f.amps, 0)} A` }, { label: 'Share of load', n: 1, f: f => `${nf((f.kw / fkw) * 100, 1)} %` }, { label: 'Note', f: f => f.note || '—', cls: f => (f.sev === 'bad' ? 'bad' : f.sev ? 'warn' : 'mut'), wrap: 1 }]}
        total={['All feeders', '', '', `${nf(fkw, 0)} kW`, nf(sum(N.feeds, f => f.kva), 0), '', '', '100 %', `+ losses ${nf(N.losses, 0)} kW = ${nf(N.load, 0)} kW`]} />
    </Card>
    {pop && <SldPop pop={pop} N={N} P={P} ap={ap} onClose={() => setPop(null)} />}
  </Board>;
}
function SldPop({ pop, N, P, ap, onClose }) {
  const S = N.S, q = powerQuality(P.id);
  if (pop.k === 'tr') { const t = pop.t; return <AssetPop m={t} onClose={onClose} rows={[['Load', `${t.load} %`], ['Oil', `${t.oil} °C`], ['Winding', `${t.wdg} °C`], ['Current THD', `${nf(t.thd, 1)} %`], ['Losses now', `${nf(t.loss, 1)} kW`], ['Oil test', t.dga]]} />; }
  if (pop.k === 'mx') { const f = pop.f; return <AssetPop m={mixPop(f)} onClose={onClose} rows={[['Feeder', `${f.tr} · 415 V VFD`], ['Current', `${nf(f.amps, 0)} A`], ['PF', nf(f.pf, 2)]]} />; }
  if (pop.k === 'dg') { const d = pop.d; return <AssetPop m={d} onClose={onClose} rows={[['Rating', `${nf(d.kva, 0)} kVA`], ['Tank', `${d.tank} %`], ['Run hours · month', `${nf(d.hoursM, 1)} h`], ['Last test', d.lastTest]]} />; }
  if (pop.k === 'feed') { const f = pop.f; return <InfoPop onClose={onClose} title={`${P.name} · ${f.name}`} tag={<Tag c={f.sev || 'good'}>Breaker closed</Tag>} sub={`Feeder of ${f.tr} · LT PCC 415 V`} note={f.note ? [f.sev, f.note] : null}
    kv={[['Power', `${nf(f.kw, 0)} kW`], ['Apparent power', `${nf(f.kva, 0)} kVA`], ['PF', nf(f.pf, 2)], ['Current', `${nf(f.amps, 0)} A`], ['Of the rating', `${f.pct} %`], ['Reactive power', `${nf(f.kvar, 0)} kVAr`]]}>
    {f.machines.length > 0 && <div style={{ marginTop: 12 }}><Grid rows={f.machines} max={12} cols={[{ label: 'Machine', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'State', f: m => ({ run: 'Running', idle: 'Idle', stby: 'Standby', stop: 'Stopped', trip: 'Tripped', pm: 'Planned stop', chg: 'Change' }[m.state]), cls: m => (m.state === 'trip' ? 'bad' : m.state === 'run' ? '' : 'mut') }, { label: 'Rated', n: 1, f: m => `${nf(m.rated, 0)} kW` }]} /></div>}
  </InfoPop>; }
  if (pop.k === 'pv') return <InfoPop onClose={onClose} title={`${P.name} · PV-01 rooftop solar`} tag={<Tag c="good">Exporting to the HT bus</Tag>} sub={`${N.invN} string inverters of 250 kW · inverter transformer 0.8/${S.ht} kV`}
    kv={[['Capacity', `${nf(P.solar, 0)} kWp`], ['Power now', `${nf(N.solar, 0)} kW`], ['Today, to 14:30', `${nf(P.solarDay * 0.82, 0)} kWh`], ['Day forecast', `${nf(P.solarDay, 0)} kWh`], ['Specific yield', `${nf(P.solarDay / P.solar, 2)} kWh/kWp`], ['Share of the load', `${nf((N.solar / N.load) * 100, 1)} %`]]} />;
  if (pop.k === 'apfc') return <InfoPop onClose={onClose} title={`${P.name} · APFC panels`} sub="One panel on each 415 V PCC with process and utility load · 8 steps each" kv={[['In service', `${nf(sum(ap, a => a.kvar), 0)} kVAr`], ['Installed', `${nf(sum(ap, a => a.step * 8), 0)} kVAr`], ['Plant PF', nf(P.pf, 3)]]}>
    <div style={{ marginTop: 12 }}><ApfcRows list={ap.map(a => ({ ...a, plant: P.id }))} /></div></InfoPop>;
  const ptr = pop.k === 'ptr';
  return <InfoPop onClose={onClose} title={`${P.name} · ${ptr ? `PTR-1 · ${S.kv}/${S.ht} kV` : `INC-01 · ${S.kv} kV grid incomer`}`} tag={<Tag c="good">Breaker closed</Tag>} sub={ptr ? `${nf(S.ptr / 1000, 0)} MVA main power transformer · ONAN/ONAF` : `${S.util} · ${P.place} · contract demand ${nf(P.kva, 0)} kVA`}
    kv={ptr ? [['Load', `${nf(N.kva, 0)} kVA`], ['Of the rating', `${Math.round((N.kva / S.ptr) * 100)} %`], ['Losses now', `${nf(N.ptrLoss, 1)} kW`], ['Oil', `${46 + Math.round((N.kva / S.ptr) * 20)} °C`], ['Tap', '5 of 17 · OLTC auto'], ['Oil test', 'Normal']]
      : [['Demand', `${nf(N.kva, 0)} kVA`], ['Of contract', `${nf((N.kva / P.kva) * 100, 1)} %`], ['Grid power', `${nf(N.grid, 0)} kW`], ['PF', nf(P.pf, 3)], ['RE PPA now', `${nf(N.ppa, 0)} kW`], ['Max demand · month', `${nf(P.md, 0)} kVA`],
        ['Voltage R · Y · B', N.v.map(v => nf(v, 2)).join(' · ') + ' kV'], ['Frequency', `${nf(q.freq, 2)} Hz`], ['Current THD', `${nf(P.thd, 1)} %`]]} />;
}

/* ============================ 2 · Transformers, power quality and DG sets ============================ */
const trLakh = t => (t.loss * HOURS_Y * PLANT[t.plant].rate) / 1e5;
function PowerQuality() {
  const [tab, tabs] = useTabs([{ id: 'tr', label: 'Transformers' }, { id: 'pq', label: 'Power quality' }, { id: 'dg', label: 'DG sets' }]);
  return <Board meta={tab === 'tr' ? 'Load from the LT meters · oil and winding from OTI and WTI · THD from the power analysers' : tab === 'pq' ? 'Class A power analyser on the HT bus · 10-cycle values · events from the analyser log' : 'Run state from the AMF panels · fuel from the tank level sensor and the fuel meter'}>
    {tabs}
    {tab === 'tr' && <TrTab />}{tab === 'pq' && <PqTab />}{tab === 'dg' && <DgTab />}
  </Board>;
}
function TrTab() {
  const p = useTones(); const [P] = usePlant(); const [cur, setCur] = useState(null);
  const all = useMemo(() => scope(P).flatMap(x => network(x.id).trs), [P]);
  const hot = all.filter(t => t.load > 85 || t.oil > 75), worst = [...all].sort((a, b) => b.oil - a.oil)[0], loss = sum(all, t => t.loss), lossL = sum(all, t => trLakh(t));
  const t3 = network('SND').trs.find(t => t.id === 'TR-03'), t2 = network('SND').trs.find(t => t.id === 'TR-02'), ct = network('SND').feeds.find(f => f.k === 'ct');
  const new3 = Math.round(((t3.kwLoad - ct.kw) / PLANT.SND.pf / t3.rated) * 100), new2 = Math.round(((t2.kwLoad + ct.kw) / PLANT.SND.pf / t2.rated) * 100);
  const day = useMemo(() => { const r = rng('tyd-tr24'), now = Date.now();
    return Array.from({ length: 24 }, (_, i) => { const h = (NOW_H - 23 + i + 48) % 24, f = shapeAt('SND', h) / shapeAt('SND', NOW_H), load = i === 23 ? t3.load : Math.min(93, Math.round(t3.load * (0.86 + 0.14 * Math.min(1, f)) * (0.97 + r() * 0.05)));
      return { t: now - (23 - i) * 3600e3, load, oil: i === 23 ? t3.oil : Math.round(t3.oil - (t3.load - load) * 0.5 - 1 + r() * 2) }; }); }, [t3]);
  const byPlant = scope(P).map(x => ({ name: x.name, v: r1(sum(network(x.id).trs, t => trLakh(t)), 1) })).sort((a, b) => b.v - a.v);
  return <>
    <Stats items={[{ label: 'Transformers', value: all.length, sub: `${nf(sum(all, t => t.rated) / 1000, 1)} MVA installed` }, { label: 'Average load', value: nf(sum(all, t => t.load) / all.length, 0), unit: '%', sub: 'Best band 40 to 75 %' },
      { label: 'Hottest oil', value: worst.oil, unit: '°C', sub: `${PLANT[worst.plant].name} ${worst.id} · alarm 85 °C`, good: worst.oil > 75 ? false : null, d: worst.oil > 75 ? 'Near alarm' : null, up: true },
      { label: 'Near a limit', value: hot.length, sub: 'Load over 85 % or oil over 75 °C', good: hot.length ? false : null }, { label: 'Losses now', value: nf(loss, 0), unit: 'kW', sub: 'No-load and copper losses' },
      { label: 'Cost of losses', value: lakh(lossL), sub: `For each year at this load · ${nf(HOURS_Y, 0)} h` }]} />
    <div className="grid g2">
      <Card title="Load against oil temperature" sub="one dot for each transformer · amber: near a limit" actions={<Leg items={[['Normal', p.main], ['Near a limit', 'var(--warn)']]} />}>
        <Dots x="load" y="oil" xName="Load" yName="Oil" xUnit="%" yUnit="°C" xDomain={[0, 100]} xTicks={[0, 25, 50, 75, 100]} refs={[{ x: 85, label: '85 % load' }]}
          groups={[{ name: 'Normal', data: all.filter(t => !hot.includes(t)).map(t => ({ name: `${PLANT[t.plant].name} ${t.id}`, load: t.load, oil: t.oil })), color: p.main }, { name: 'Near a limit', data: hot.map(t => ({ name: `${PLANT[t.plant].name} ${t.id}`, load: t.load, oil: t.oil })), color: 'var(--warn)' }]} />
      </Card>
      <Card title="Sanand TR-03 · last 24 hours" sub="load % and oil °C · mixer drives, compressors, chillers and the cooling tower feeder on one transformer" actions={<Leg items={[['Load %', p.faint], ['Oil °C', p.main, 1]]} />}>
        <Chart data={day} x="t" time hours series={[{ key: 'load', name: 'Load', type: 'bar', color: p.faint }, { key: 'oil', name: 'Oil', color: p.main, width: 2.2 }]} refs={[{ y: 85, label: 'Oil alarm 85 °C', color: 'var(--warn)', pos: 'insideBottomLeft' }]} unit="" dec={0} barSize={14} yDomain={[0, 100]} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title="Transformers" sub="hottest first · load, temperatures, harmonics, losses and the oil gas analysis (DGA) · select a row for details">
        <div className="ppx-list"><Grid rows={[...all].sort((a, b) => b.oil - a.oil)} onPick={setCur} cols={[{ label: 'Plant', f: t => PLANT[t.plant].name }, { label: 'Transformer', f: t => <b style={{ fontWeight: 600 }}>{t.id}</b> }, { label: 'Rating', n: 1, f: t => `${nf(t.rated, 0)} kVA` },
          { label: 'Load', n: 1, f: t => <Bar v={t.load} max={100} text={`${t.load} %`} color={t.load > 85 ? 'var(--warn)' : 'var(--brand)'} /> }, { label: 'Oil', n: 1, f: t => `${t.oil} °C`, cls: t => (t.oil > 75 ? 'warn' : '') }, { label: 'Winding', n: 1, f: t => `${t.wdg} °C`, cls: t => (t.wdg > 90 ? 'warn' : '') },
          { label: 'THD', n: 1, f: t => `${nf(t.thd, 1)} %`, cls: t => (t.thd > 7.5 ? 'warn' : '') }, { label: 'Losses', n: 1, f: t => `${nf(t.loss, 1)} kW` }, { label: 'Feeds', f: t => (t.drive ? 'Mixer drives' : t.feeds.some(f => f.mixer) ? 'Mixers and utilities' : 'Process and utilities'), cls: () => 'mut' },
          { label: 'Oil test', f: t => t.dga, cls: t => (t.dga === 'Normal' ? 'mut' : 'warn') }]} /></div>
      </Card>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <Card title="Cost of losses by plant" sub="₹ lakh a year at the present load">
          <Rows data={byPlant} series={[{ key: 'v', name: 'Losses' }]} unit="₹ lakh" dec={1} height={byPlant.length * 30 + 30} yWidth={90} />
        </Card>
        <Finding agent="Energy Agent" lines={[`Sanand TR-03 runs at ${t3.load} % load with oil at ${t3.oil} °C. Current THD ${nf(t3.thd, 1)} % from the mixer drives.`, `Move the cooling tower feeder (${nf(ct.kw, 0)} kW) to TR-02. TR-03 goes to ${new3} %, TR-02 to ${new2} %.`]}
          facts={[['Load', `${t3.load} %`, 'warn'], ['Oil', `${t3.oil} °C`, 'warn'], ['THD', `${nf(t3.thd, 1)} %`, 'warn'], ['Oil test', t3.dga]]} actions={['Move the cooling tower feeder to TR-02', 'Oil test in the next PM']} />
      </div>
    </div>
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Load', `${cur.load} %`], ['Oil', `${cur.oil} °C`], ['Winding', `${cur.wdg} °C`], ['Current THD', `${nf(cur.thd, 1)} %`], ['Losses now', `${nf(cur.loss, 1)} kW`], ['Oil test', cur.dga]]} />}
  </>;
}
function PqTab() {
  const p = useTones(); const [P, , fb] = usePlantOr('SND'); const q = useMemo(() => powerQuality(P.id), [P]), ev = useMemo(() => dips(P.id), [P]), now = Date.now();
  const mix7 = ev.filter(e => e.d < 7 && e.mixer), two = ev.filter(e => e.two), stops = ev.filter(e => e.stop);
  const volt = useMemo(() => { const r = rng('tyd-v24-' + P.id), today = ev.filter(e => e.d === 0 || e.d === 1);
    return Array.from({ length: 96 }, (_, i) => { const t = now - (95 - i) * 900e3, hh = (NOW_H - 24 + i / 4 + 48) % 24, hit = today.find(e => Math.abs(((e.hh + e.mm / 60 - hh + 36) % 24) - 12) < 0.13 && (e.d === 0 ? i > 40 : i <= 40)), dip = hit ? hit.depth / 100 : 0;
      return { t, R: r1(q.v[0] * (1 - dip) + (r() - 0.5) * 0.06, 2), Y: r1(q.v[1] * (1 - dip * 0.9) + (r() - 0.5) * 0.06, 2), B: r1(q.v[2] * (1 - dip * 0.95) + (r() - 0.5) * 0.06, 2) }; }); }, [P, ev, q]);
  const perDay = Array.from({ length: 14 }, (_, i) => { const d = 13 - i, l = ev.filter(e => e.d === d); return { t: now - d * 864e5, m: l.filter(e => e.mixer && !e.two).length, two: l.filter(e => e.two).length, g: l.filter(e => !e.mixer).length }; });
  const nom = SUPPLY[P.id].ht;
  return <>
    <Scope P={P} fallback={fb} />
    <Stats items={[{ label: 'Voltage R · Y · B', value: q.v.map(v => nf(v, 2)).join(' · '), unit: 'kV', sub: `${nom} kV HT bus · line to line` }, { label: 'Voltage unbalance', value: nf(q.unbal, 1), unit: '%', sub: 'Limit 2 %', good: q.unbal > 2 ? false : null },
      { label: 'Frequency', value: nf(q.freq, 2), unit: 'Hz', sub: 'Band 49.90 to 50.05 Hz' }, { label: 'Current THD', value: nf(q.thdI, 1), unit: '%', sub: `TDD ${nf(q.tdd, 1)} % · IEEE 519 limit ${IEEE.tdd} %`, good: q.tdd > IEEE.tdd ? false : null },
      { label: 'Voltage THD', value: nf(q.thdV, 1), unit: '%', sub: `IEEE 519 limit ${IEEE.thdV} %` }, { label: 'Dips at mixer starts', value: mix7.length, sub: `Last 7 days · ${two.filter(e => e.d < 7).length} with two starts together`, good: two.some(e => e.d < 7) ? false : null }]} />
    <div className="grid g2">
      <Card title="Current harmonics against IEEE 519" sub={`% of the full load current · HT bus and the ${q.hot.id} bus · dot: the limit of each order (bus up to 69 kV, Isc/IL 20 to 50)`} actions={<Leg items={[['HT bus', p.main], [`${q.hot.id} bus`, p.base], ['Limit', 'var(--text-2)']]} />}>
        <Chart data={q.harm.map((h, i) => ({ ...h, tr: q.harmTr[i].v }))} series={[{ key: 'v', name: 'HT bus', type: 'bar' }, { key: 'tr', name: `${q.hot.id} bus`, type: 'bar', color: p.base }, { key: 'lim', name: 'IEEE 519 limit', type: 'dots', color: 'var(--text-2)' }]} unit="%" dec={1} colorFn={(d, s) => (s.key === 'v' && d.v > d.lim ? 'var(--bad)' : null)} barSize={16} />
      </Card>
      <Card title="Voltage of the last 24 hours" sub={`${nom} kV HT bus · each phase · the drops are dips at mixer starts and grid dips`} actions={<Leg items={[['R', p.main], ['Y', p.soft], ['B', p.base]]} />}>
        <Chart data={volt} x="t" time hours series={[{ key: 'R', name: 'R', color: p.main, width: 1.6 }, { key: 'Y', name: 'Y', color: p.soft, width: 1.4 }, { key: 'B', name: 'B', color: p.base, width: 1.2 }]} refs={[{ y: r1(nom * 0.94, 2), label: '−6 %', color: 'var(--warn)' }]} unit="kV" dec={1} tipDec={2} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title="Voltage dips · last 7 days" sub={`${ev.filter(e => e.d < 7).length} events · ${stops.filter(e => e.d < 7).length} stopped a machine · drives ride through a dip under 10 % for 0.5 s`}>
        <div className="ppx-list" style={{ maxHeight: 420 }}><Grid rows={ev.filter(e => e.d < 7)} cols={[{ label: 'When', f: e => `${ds(now - e.d * 864e5)} · ${pad(e.hh)}:${pad(e.mm)}` }, { label: 'Cause', f: e => e.cause, cls: e => (e.two ? 'warn' : '') },
          { label: 'Depth', n: 1, f: e => `${nf(e.depth, 1)} %`, cls: e => (e.depth > 10 ? 'bad' : e.depth > 7 ? 'warn' : '') }, { label: 'Duration', n: 1, f: e => `${e.ms} ms` }, { label: 'Effect', f: e => (e.stop ? 'Machine stopped' : 'No effect'), cls: e => (e.stop ? 'bad' : 'mut') }]} /></div>
      </Card>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <Card title="Dips of each day · 14 days" sub="count · one mixer start, two starts together, grid dips" actions={<Leg items={[['One start', p.main], ['Two starts', 'var(--warn)'], ['Grid', p.base]]} />}>
          <Chart data={perDay} x="t" time series={[{ key: 'm', name: 'One mixer start', type: 'bar', stack: 'a' }, { key: 'two', name: 'Two starts together', type: 'bar', stack: 'a', color: 'var(--warn)' }, { key: 'g', name: 'Grid dip', type: 'bar', stack: 'a', color: p.base }]} dec={0} barSize={14} height={190} />
        </Card>
        <Finding agent="Energy Agent" lines={['Two mixers that start together give a dip of 7 to 11 %, against 3 to 7 % for one start.', 'Keep 10 min between two mixer starts. The demand forecast board shows the plan for 19:00 at Sanand.']}
          facts={[['Dips · 14 days', `${ev.length}`], ['Two starts together', `${two.length}`, two.length ? 'bad' : ''], ['Deepest mixer dip', `${nf(Math.max(...ev.filter(e => e.mixer).map(e => e.depth)), 1)} %`]]} actions={['Add a 10 min start interlock']} />
      </div>
    </div>
  </>;
}
function DgTab() {
  const p = useTones(); const [P] = usePlant(); const [cur, setCur] = useState(null);
  const all = useMemo(() => scope(P).flatMap(x => dgSets(x.id)), [P]);
  const hrs = sum(all, d => d.hoursM), lit = sum(all, d => d.litresM), kwh = sum(all, d => d.kwhM), cost = sum(all, d => d.cost * d.kwhM) / Math.max(kwh, 1);
  const grid = sum(scope(P), x => x.rate * x.kwhDay) / sum(scope(P), x => x.kwhDay), extra = ((cost - grid) * kwh) / 1e5, low = all.filter(d => d.tank < 50);
  const byPlant = scope(P).map(x => { const l = dgSets(x.id); return { name: x.name, hours: r1(sum(l, d => d.hoursM), 1), dg: r1(sum(l, d => d.cost * d.kwhM) / sum(l, d => d.kwhM), 1), grid: x.rate }; });
  const s2 = dgSets('SND')[1];
  return <>
    <Stats items={[{ label: 'DG sets', value: all.length, sub: `${nf(sum(all, d => d.kva) / 1000, 1)} MVA installed` }, { label: 'On load now', value: 0, sub: 'All on standby · AMF ready' },
      { label: 'Run hours this month', value: nf(hrs, 1), unit: 'h', sub: `${nf(kwh / 1000, 1)} MWh made · grid dips and tests` }, { label: 'Diesel this month', value: nf(lit / 1000, 2), unit: 'kL', sub: `${nf(lit / kwh, 2)} L for each kWh` },
      { label: 'DG cost for each kWh', value: `₹${nf(cost, 1)}`, sub: `Grid ₹${nf(grid, 1)} · ${nf(cost / grid, 1)} times more` }, { label: 'Extra cost over grid', value: lakh(extra), sub: 'This month' }]} />
    <div className="grid g2">
      <Card title="DG run hours this month by plant" sub="hours on load · grid dips and weekly test runs" actions={<Leg items={[['Run hours', p.main]]} />}>
        <Chart data={byPlant} series={[{ key: 'hours', name: 'Run hours', type: 'bar' }]} unit="h" dec={0} tipDec={1} barSize={34} />
      </Card>
      <Card title="Cost for each kWh · DG against grid" sub="₹/kWh by plant · diesel ₹92 a litre" actions={<Leg items={[['DG', p.main], ['Grid', p.base]]} />}>
        <Chart data={byPlant} series={[{ key: 'dg', name: 'DG', type: 'bar' }, { key: 'grid', name: 'Grid', type: 'bar', color: p.base }]} unit="₹/kWh" dec={0} tipDec={1} barSize={26} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title="DG sets" sub="state, fuel, run hours and the last test run · select a row for details">
        <div className="ppx-list"><Grid rows={all} onPick={setCur} cols={[{ label: 'Plant', f: d => PLANT[d.plant].name }, { label: 'DG set', f: d => <b style={{ fontWeight: 600 }}>{d.id}</b> }, { label: 'Rating', n: 1, f: d => `${nf(d.kva, 0)} kVA` },
          { label: 'State', f: () => 'Standby · AMF ready', cls: () => 'mut' }, { label: 'Tank', n: 1, f: d => <Bar v={d.tank} max={100} text={`${d.tank} %`} color={d.tank < 50 ? 'var(--warn)' : 'var(--brand)'} /> },
          { label: 'Hours · month', n: 1, f: d => nf(d.hoursM, 1) }, { label: 'Starts', n: 1, f: d => d.starts }, { label: 'Diesel · month', n: 1, f: d => `${nf(d.litresM, 0)} L` }, { label: 'L/kWh', n: 1, f: d => nf(d.sfc, 3), cls: d => (d.sfc > 0.3 ? 'warn' : '') },
          { label: '₹/kWh', n: 1, f: d => nf(d.cost, 1) }, { label: 'Last test', f: d => d.lastTest, cls: () => 'mut' }]} /></div>
      </Card>
      <Finding agent="Steam and Utilities Agent" lines={[`Sanand DG-02 tank is at ${s2.tank} %. It runs about ${Math.round((s2.tank / 100) * 8)} h at full load, less than the 8 h of the standby rule.`, `Sanand DG sets ran at ${nf(dgSets('SND')[0].sfc, 2)} to ${nf(s2.sfc, 2)} L/kWh in the grid dips, at low load. Run two sets at 70 % load, not three at 45 %.`]}
        facts={[['DG cost', `₹${nf(cost, 1)}/kWh`, 'warn'], ['Grid cost', `₹${nf(grid, 1)}/kWh`], ['Tanks under 50 %', `${low.length}`, low.length ? 'warn' : '']]} actions={['Order diesel for Sanand DG-02', 'Set the DG load sharing plan']} />
    </div>
    {cur && <AssetPop m={cur} onClose={() => setCur(null)} rows={[['Rating', `${nf(cur.kva, 0)} kVA`], ['Tank', `${cur.tank} %`], ['Run hours · month', `${nf(cur.hoursM, 1)} h`], ['Fuel rate', `${nf(cur.sfc, 3)} L/kWh`], ['Cost', `₹${nf(cur.cost, 1)}/kWh`], ['Last test', cur.lastTest]]} />}
  </>;
}

/* ============================ 3 · Demand forecast and power factor ============================ */
function FcChart({ data, kva, md, st, plan }) {
  const W2 = 1000, H = 290, L = 56, R = 14, Tp = 18, B = 26, key = plan ? 'after' : 'fc';
  const vals = data.flatMap(d => [d.act, d.fc, d.hi, d.after].filter(v => v != null)), max = Math.max(kva * 1.04, ...vals), min = Math.min(...vals) * 0.86;
  const X = h => L + (h / 24) * (W2 - L - R), Y = v => Tp + (1 - (v - min) / (max - min)) * (H - Tp - B);
  const line = k => 'M' + data.filter(d => d[k] != null).map(d => `${X(d.h).toFixed(1)} ${Y(d[k]).toFixed(1)}`).join(' L');
  const fut = data.filter(d => d.hi != null), band = 'M' + fut.map(d => `${X(d.h)} ${Y(d.hi)}`).join(' L') + ' L' + [...fut].reverse().map(d => `${X(d.h)} ${Y(d.lo)}`).join(' L') + ' Z';
  const pk = fcPeak(data, key), ticks = Array.from({ length: 5 }, (_, i) => min + ((max - min) * i) / 4), over = pk[key] > md;
  return <svg viewBox={`0 0 ${W2} ${H}`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Demand forecast">
    {st && Array.from({ length: 24 }, (_, h) => (TOD[st](h) !== 1 ? <rect key={h} x={X(h)} y={Tp} width={X(1) - X(0)} height={H - Tp - B} fill={TOD[st](h) > 1 ? 'var(--warn)' : 'var(--text-2)'} opacity={TOD[st](h) > 1 ? 0.08 : 0.04} /> : null))}
    {ticks.map((v, i) => <g key={i}><line x1={L} x2={W2 - R} y1={Y(v)} y2={Y(v)} stroke="var(--line)" /><text x={L - 6} y={Y(v) + 3} textAnchor="end" fontSize="10" fill="var(--muted)">{nf(v, 0)}</text></g>)}
    {[0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => <text key={h} x={X(h)} y={H - 8} textAnchor={h === 24 ? 'end' : h === 0 ? 'start' : 'middle'} fontSize="10" fill="var(--muted)">{pad(h % 24)}:00</text>)}
    <line x1={L} x2={W2 - R} y1={Y(kva)} y2={Y(kva)} stroke="var(--bad)" strokeDasharray="5 4" /><text x={L + 6} y={Y(kva) - 5} fontSize="10.5" fill="var(--bad)" fontWeight="600">Contract demand {nf(kva, 0)} kVA</text>
    <line x1={L} x2={W2 - R} y1={Y(md)} y2={Y(md)} stroke="var(--text-2)" strokeDasharray="2 4" /><text x={W2 - R - 4} y={Y(md) - 5} textAnchor="end" fontSize="10" fill="var(--text-2)">Max demand this month {nf(md, 0)} kVA</text>
    {!plan && <path d={band} fill="var(--brand)" opacity=".12" />}
    {plan && <path d={line('fc')} fill="none" stroke="var(--text-2)" strokeWidth="1.4" strokeDasharray="3 3" opacity=".7" />}
    <path d={line('act')} fill="none" stroke="var(--brand)" strokeWidth="2" />
    <path d={line(key)} fill="none" stroke="var(--brand)" strokeWidth="2" strokeDasharray="5 4" />
    <line x1={X(NOW_H)} x2={X(NOW_H)} y1={Tp} y2={H - B} stroke="var(--text-2)" strokeDasharray="2 3" /><text x={X(NOW_H) - 4} y={Tp + 10} textAnchor="end" fontSize="10" fill="var(--text-2)">Now {hm(NOW_H)}</text>
    {pk.name && <g><circle cx={X(pk.h)} cy={Y(pk[key])} r="4.5" fill="var(--bg)" stroke={over ? 'var(--bad)' : 'var(--brand)'} strokeWidth="2" />
      <text x={X(pk.h) - 10} y={Y(pk[key]) - 9} textAnchor="end" fontSize="11" fontWeight="650" fill={over ? 'var(--bad)' : 'var(--text)'}>Peak {nf(pk[key], 0)} kVA · {pk.name}</text></g>}
  </svg>;
}
/** Time of day tariff of each plant by hour: peak, normal, off-peak. */
function TodStrip({ list }) {
  const col = m => (m > 1 ? 'color-mix(in srgb, var(--warn) 35%, var(--bg))' : m < 1 ? 'var(--bg-3)' : 'var(--bg)');
  return <div style={{ display: 'grid', gridTemplateColumns: `86px repeat(24, minmax(0, 1fr))`, gap: '3px 1px', fontSize: 10.5, color: 'var(--muted)', marginTop: 8, alignItems: 'center' }}>
    {list.map(P => <React.Fragment key={P.id}><div style={{ whiteSpace: 'nowrap' }}>{P.name} · {P.st}</div>
      {Array.from({ length: 24 }, (_, h) => <div key={h} title={`${pad(h)}:00 · ${TOD[P.st](h) > 1 ? 'Peak' : TOD[P.st](h) < 1 ? 'Off-peak' : 'Normal'} · ×${TOD[P.st](h)}`} style={{ height: 12, borderRadius: 2, background: col(TOD[P.st](h)), border: '1px solid var(--line)' }} />)}</React.Fragment>)}
    <div />{Array.from({ length: 24 }, (_, h) => <div key={h} style={{ textAlign: 'center' }}>{h % 3 === 0 ? pad(h) : ''}</div>)}
  </div>;
}
/** The 19:00 start of MX-02 and MX-04 at Sanand: start load of each mixer in the 15-min blocks, as planned and staggered. */
function StartPlan() {
  const H0 = 18.5, H1 = 20, Wd = 560, L = 118, R = 10, X = h => L + ((h - H0) / (H1 - H0)) * (Wd - L - R);
  const rows = [['As planned', [['MX-02', 19], ['MX-04', 19]]], ['Staggered', [['MX-02', 19], ['MX-04', 19 + 10 / 60]]]];
  return <svg viewBox={`0 0 ${Wd} 150`} style={{ width: '100%', display: 'block' }} role="img" aria-label="Mixer start plan">
    {[18.5, 18.75, 19, 19.25, 19.5, 19.75, 20].map(h => <g key={h}><line x1={X(h)} x2={X(h)} y1={8} y2={128} stroke="var(--line)" /><text x={X(h)} y={142} textAnchor="middle" fontSize="10" fill="var(--muted)">{hm(h)}</text></g>)}
    <rect x={X(19)} y={8} width={X(19.25) - X(19)} height={120} fill="var(--warn)" opacity=".08" />
    {rows.map(([lab, l], i) => <g key={lab}><text x={4} y={22 + i * 62} fontSize="11" fontWeight="650" fill="var(--text)">{lab}</text>
      {l.map(([m, h], j) => { const y = 30 + i * 62 + j * 18; return <g key={m}><text x={4} y={y + 10} fontSize="10.5" fill="var(--text-2)">{m}</text>
        <rect x={X(h)} y={y} width={X(h + 10 / 60) - X(h)} height={12} rx="2" fill={i === 0 ? 'var(--bad)' : 'var(--brand)'} opacity=".85" /><rect x={X(h + 10 / 60)} y={y + 3} width={X(H1) - X(h + 10 / 60)} height={6} rx="2" fill="var(--brand)" opacity=".3" /></g>; })}
      <text x={Wd - R} y={22 + i * 62} textAnchor="end" fontSize="10.5" fontWeight="650" fill={i === 0 ? 'var(--bad)' : 'var(--good)'}>19:00 block {nf(i === 0 ? SND_START.before[76] : SND_START.after[76], 0)} kVA</text></g>)}
  </svg>;
}
function ApfcRows({ list }) {
  const col = s => (s === 'fail' ? 'var(--bad)' : s === 'on' ? 'var(--brand)' : 'var(--bg-3)');
  return <Grid rows={list} cols={[{ label: 'Plant', f: a => PLANT[a.plant].name }, { label: 'Panel', f: a => <b style={{ fontWeight: 600 }}>{a.id}</b> }, { label: 'On', f: a => a.tr },
    { label: 'Steps', f: a => <span style={{ display: 'inline-flex', gap: 3 }}>{a.steps.map((s, i) => <i key={i} title={`Step ${i + 1} · ${a.step} kVAr · ${s === 'fail' ? 'contactor failed' : s === 'on' ? 'in service' : 'off'}`} style={{ width: 12, height: 12, borderRadius: 2, background: col(s), border: '1px solid var(--line)' }} />)}</span> },
    { label: 'In service', n: 1, f: a => `${nf(a.kvar, 0)} of ${nf(a.step * 8, 0)} kVAr` }, { label: 'Status', f: a => (a.fail ? 'Step 5 contactor failed' : 'In service'), cls: a => (a.fail ? 'bad' : 'good') }]} />;
}
function DemandForecast() {
  const p = useTones(); const [P] = usePlant(); const id = P?.id || null, K = P || GROUP, story = !P || P.id === 'SND';
  const [planK, setPlan] = useState('fc'); const plan = story && planK === 'after';
  const data = useMemo(() => forecast(id), [id]), pk = fcPeak(data), pa = fcPeak(data, 'after'), now = data[NOW_I].act;
  const days = useMemo(() => pfDays(id), [id]), md = K.md, risk = pk.fc > md;
  const rows = PLANTS.map(x => { const f = forecast(x.id), m = fcPeak(f); return { id: x.id, name: x.name, kva: x.kva, md: x.md, pk: m.fc, at: m.name, share: (m.fc / x.kva) * 100, pf: x.pf, money: pfMoney(x), tod: TOD[x.st](Math.floor(m.h)) > 1 }; });
  const sndOver = SND_START.before[76] - PLANT.SND.md, save = (sndOver * DEMAND_RS) / 1e5;
  const panels = scope(P).flatMap(x => apfc(x.id).map(a => ({ ...a, plant: x.id }))), pfm = sum(scope(P), x => pfMoney(x));
  const fcFor = plan ? pa.after : pk.fc;
  return <Board meta="Forecast model: 28 days of 15-min load, the mixing plan and the weather · PF from the incomer analyser">
    <Stats items={[{ label: 'Demand now', value: nf(now, 0), unit: 'kVA', sub: `${P ? P.name : 'Group'} · ${hm(NOW_H)} IST` },
      { label: 'Forecast peak today', value: nf(fcFor, 0), unit: 'kVA', sub: `at ${plan ? pa.name : pk.name}${plan ? ' · staggered' : ''}`, good: !plan && risk && P ? false : null, d: !plan && risk && P ? 'New max demand' : null, up: true },
      { label: 'Contract demand', value: nf(K.kva, 0), unit: 'kVA', sub: `Peak at ${nf((fcFor / K.kva) * 100, 0)} % · headroom ${nf(K.kva - fcFor, 0)} kVA` },
      { label: 'Max demand this month', value: nf(md, 0), unit: 'kVA', sub: P ? 'Billed on the highest 15-min block' : 'Sum of the plant max demands' },
      { label: 'Power factor', value: nf(K.pf, 3), sub: `Incentive band ${PF_BAND} and above`, good: K.pf < PF_BAND ? false : null, d: K.pf < PF_BAND ? 'Below band' : null },
      { label: 'PF clause this month', value: `${pfm >= 0 ? '+' : '−'}${lakh(Math.abs(pfm))}`, sub: P ? (pfm >= 0 ? 'Incentive earned' : 'Incentive lost') : `Net of ${PLANTS.length} plants`, good: pfm < 0 ? false : null }]} />
    <Card title={`Demand of today in 15-min blocks · ${P ? P.name : `all ${PLANTS.length} plants`}`} sub={`Solid: measured · dashed: forecast${plan ? ' with MX-04 staggered by 10 min · grey: as planned' : ' with its band'}${P ? ' · amber hours: peak tariff · grey hours: off-peak' : ''}`}
      actions={<div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{story && <span style={{ display: 'inline-flex', gap: 6 }}>{[['fc', 'As planned'], ['after', 'Staggered by 10 min']].map(([k, l]) => <button key={k} className={`ppx-chip ${planK === k ? 'on' : ''}`} aria-pressed={planK === k} onClick={() => setPlan(k)}>{l}</button>)}</span>}<Leg items={[['Measured', p.main, 1], ['Forecast band', p.faint], ['Contract', 'var(--bad)', 1]]} /></div>}>
      <FcChart data={data} kva={K.kva} md={md} st={P?.st} plan={plan} />
      <TodStrip list={scope(P)} />
    </Card>
    <div className="grid g2">
      {story ? <Card title="Sanand · MX-02 and MX-04 start at 19:00" sub="the first batches after a start take the most power · bars: 10 min start load, then running load · amber: the 19:00 block">
        <StartPlan />
        <Grid rows={[['MX-01', 'Running', 'Runs on', '—'], ['MX-02', 'Idle · power on', '19:00', '19:00'], ['MX-03', 'Tripped · seal oil', 'Repair first', '—'], ['MX-04', 'Running · stops 17:00 for a compound change', '19:00', '19:10'], ['MX-05', 'Planned stop', '—', '—']]}
          cols={[{ label: 'Mixer', f: r => <b style={{ fontWeight: 600 }}>{r[0]}</b> }, { label: 'Now', f: r => r[1], cls: r => (r[1].startsWith('Tripped') ? 'bad' : 'mut'), wrap: 1 }, { label: 'Start as planned', n: 1, f: r => r[2] }, { label: 'Start staggered', n: 1, f: r => r[3], cls: r => (r[3] !== r[2] && r[3] !== '—' ? 'good' : '') }]} />
        <div style={{ display: 'flex', gap: 6, marginTop: 12, flexWrap: 'wrap' }}><ActBtn label="Send the new start time to the mixing in-charge" pri /><ActBtn label="Alarm at 95 % of the month max demand" /></div>
      </Card> : <Finding agent="Energy Agent" lines={[`${P.name}: the forecast peak is ${nf(pk.fc, 0)} kVA at ${pk.name}, ${nf((pk.fc / P.kva) * 100, 0)} % of the contract and under the month max demand of ${nf(P.md, 0)} kVA.`, 'No two mixer starts fall in the same 15-min block today. No action is necessary.']}
        facts={[['Forecast peak', `${nf(pk.fc, 0)} kVA`], ['Headroom to contract', `${nf(P.kva - pk.fc, 0)} kVA`], ['Peak in ToD peak hours', TOD[P.st](Math.floor(pk.h)) > 1 ? 'Yes' : 'No']]} actions={['Set an alarm at 95 % of the month max demand']} />}
      <Card title={`Maximum demand of each day · 30 days · ${P ? P.name : 'group'}`} sub="kVA · the bill takes the highest 15-min block of the month">
        <Chart data={days} x="t" time series={[{ key: 'md', name: 'Max demand', type: 'bar' }]} refs={[{ y: K.kva, label: 'Contract', color: 'var(--bad)' }]} unit="kVA" dec={0} barSize={12} height={story ? 250 : 230} yDomain={[0, Math.round(K.kva * 1.06)]} />
        {story && <div className="ppx-note" style={{ marginTop: 8 }}>As planned, Sanand sets a new max demand of {nf(SND_START.before[76], 0)} kVA, {nf(sndOver, 0)} kVA over {nf(PLANT.SND.md, 0)} kVA. At ₹{DEMAND_RS} for each kVA this costs {lakh(save)} a month. Staggered, the peak is {nf(SND_START.after[77], 0)} kVA.</div>}
      </Card>
    </div>
    <div className="grid g2">
      <Card title={`Power factor of each day · 30 days · ${P ? P.name : 'group'}`} sub={`green band: the incentive range ${PF_BAND} and above`}>
        <Chart data={days} x="t" time series={[{ key: 'pf', name: 'PF' }]} bands={[{ y1: PF_BAND, y2: 1, color: 'var(--good)', opacity: 0.08 }]} dec={3} yDomain={[0.96, 1]} ticks={[0.96, 0.97, 0.98, 0.99, 1]} />
      </Card>
      <Card title="Power factor and demand by plant" sub="this month · PF clause: 1 % of the energy charge at PF 0.98 and above (demo tariff rule)">
        <Grid rows={rows} on={r => P?.id === r.id} cols={[{ label: 'Plant', f: r => <b style={{ fontWeight: 600 }}>{r.name}</b> }, { label: 'Contract', n: 1, f: r => `${nf(r.kva, 0)} kVA` }, { label: 'Max demand', n: 1, f: r => `${nf(r.md, 0)} kVA` },
          { label: 'Forecast peak', n: 1, f: r => <Bar v={r.share} max={100} min={40} text={`${nf(r.pk, 0)} · ${r.at}`} color={r.pk > r.md ? 'var(--bad)' : 'var(--brand)'} /> },
          { label: 'PF', n: 1, f: r => nf(r.pf, 3), cls: r => (r.pf < PF_BAND ? 'bad' : '') }, { label: 'PF ₹ this month', n: 1, f: r => `${r.money >= 0 ? '+' : '−'}${lakh(Math.abs(r.money))}`, cls: r => (r.money < 0 ? 'bad' : 'good') }]} />
        <div className="ppx-note" style={{ marginTop: 10 }}>Chakan lost the incentive when step 5 of APFC-2 failed 9 days ago. PF fell from 0.985 to 0.976.</div>
      </Card>
    </div>
    <Card title={`APFC panels · ${P ? P.name : 'all plants'}`} sub="one panel on each 415 V PCC with process and utility load · mixer drives have a PF of 0.95 and no panel · blue: step in service · red: contactor failed">
      <ApfcRows list={panels} />
    </Card>
  </Board>;
}

/* ============================ 4 · Renewable energy and carbon for each tyre ============================ */
function Renewables() {
  const [tab, tabs] = useTabs([{ id: 're', label: 'Renewable energy' }, { id: 'co2', label: 'Carbon for each tyre' }]);
  return <Board meta="Solar from the inverters · RE PPA from the open access meter at the substation · grid from the utility meter · steam from the boiler meters">
    {tabs}{tab === 're' ? <ReTab /> : <Co2Tab />}
  </Board>;
}
function ReTab() {
  const p = useTones(); const [P] = usePlant(); const K = P || GROUP;
  const hours = useMemo(() => reHours(P?.id), [P]), days = useMemo(() => reDays(P?.id), [P]);
  const reDay = K.solarDay + K.ppaDay, m30 = sum(days, d => d.sol + d.ppa), peaks = hours.filter(x => x.peak), offs = hours.filter(x => x.off);
  const plants = PLANTS.map(x => ({ name: x.name, id: x.id, solar: x.solar, ppa: x.ppa, s: r1(x.solarDay / 1000, 1), w: r1(x.ppaDay / 1000, 1), g: r1((x.kwhDay - x.solarDay - x.ppaDay) / 1000, 1), share: x.rePct, yieldK: r1(x.solarDay / x.solar, 2) }));
  const band = l => (l.length ? [{ x1: l[0].name, x2: l[Math.min(3, l.length - 1)].name }, ...(l.length > 4 ? [{ x1: l[4].name, x2: l[l.length - 1].name }] : [])] : []);
  return <>
    <Stats items={[{ label: 'Rooftop solar', value: nf(K.solar / 1000, 1), unit: 'MWp', sub: P ? 'PV-01 on the curing and warehouse roofs' : 'On the roofs of 3 plants' }, { label: 'RE PPA', value: nf(K.ppa, 0), unit: 'MW', sub: P ? PPA_KIND[P.id] : 'Wind and hybrid · TN and GJ' },
      { label: 'Renewable energy today', value: nf(reDay / 1000, 1), unit: 'MWh', sub: `Solar ${nf(K.solarDay / 1000, 1)} · PPA ${nf(K.ppaDay / 1000, 1)}` }, { label: 'Renewable share', value: nf(K.rePct, 1), unit: '%', sub: 'Of plant energy today · target 30 %', good: K.rePct < 30 ? null : true },
      { label: 'Renewable energy · 30 days', value: nf(m30 / 1e5, 1), unit: 'lakh kWh', sub: `₹${nf((m30 * (P ? P.rate : 7.9)) / 1e5, 0)} lakh of grid power at the grid rate` }, { label: 'CO₂ avoided · 30 days', value: nf((m30 * GRID_CO2) / 1000, 0), unit: 't', sub: `Grid factor ${GRID_CO2} kg/kWh` }]} />
    <div className="grid g2">
      <Card title="Solar, PPA and grid by plant · today" sub="MWh · the share of each source in the energy of the plant" actions={<Leg items={[['Solar', p.main], ['RE PPA', p.soft], ['Grid', p.base]]} />}>
        <Chart data={plants} series={[{ key: 's', name: 'Solar', type: 'bar', stack: 'e' }, { key: 'w', name: 'RE PPA', type: 'bar', stack: 'e', color: p.soft }, { key: 'g', name: 'Grid', type: 'bar', stack: 'e', color: p.base }]} unit="MWh" dec={0} barSize={46} height={240} />
      </Card>
      <Card title={`Sources by hour · ${P ? P.name : 'group'} · a typical day`} sub={`kW · the line is the plant load${P ? ' · amber: peak tariff · grey: off-peak' : ''}`} actions={<Leg items={[['Solar', p.main], ['RE PPA', p.soft], ['Grid', p.base], ['Load', 'var(--text)', 1]]} />}>
        <Chart data={hours} series={[{ key: 'sol', name: 'Solar', type: 'bar', stack: 's' }, { key: 'ppa', name: 'RE PPA', type: 'bar', stack: 's', color: p.soft }, { key: 'grid', name: 'Grid', type: 'bar', stack: 's', color: p.base }, { key: 'load', name: 'Plant load', color: 'var(--text)', width: 1.6 }]}
          bands={P ? [...band(peaks).map(b => ({ ...b, color: 'var(--warn)', opacity: 0.1 })), ...band(offs).map(b => ({ ...b, opacity: 0.05 }))] : []} unit="kW" dec={0} barSize={16} height={240} />
      </Card>
    </div>
    <div className="grid g2">
      <Card title={`Energy by source · last 30 days · ${P ? P.name : 'group'}`} sub="MWh each day · solar and PPA change with the sun and the wind" actions={<Leg items={[['Solar', p.main], ['RE PPA', p.soft], ['Grid', p.base]]} />}>
        <Chart data={days.map(d => ({ t: d.t, s: r1(d.sol / 1000), w: r1(d.ppa / 1000), g: r1(d.grid / 1000) }))} x="t" time series={[{ key: 's', name: 'Solar', type: 'bar', stack: 'e' }, { key: 'w', name: 'RE PPA', type: 'bar', stack: 'e', color: p.soft }, { key: 'g', name: 'Grid', type: 'bar', stack: 'e', color: p.base }]} unit="MWh" dec={0} barSize={12} height={240} />
      </Card>
      <Card title="Renewable share · last 30 days" sub={`% of plant energy · ${P ? P.name : 'group'} · line: target 30 %`}>
        <Chart data={days} x="t" time series={[{ key: 're', name: 'Renewable share' }]} refs={[{ y: 30, label: 'Target 30 %', color: 'var(--good)' }]} unit="%" dec={0} tipDec={1} height={240} yDomain={[0, 60]} />
      </Card>
    </div>
    <Card title="Renewables by plant" sub="today · solar yield, the PPA and the renewable share">
      <Grid rows={plants} on={r => P?.id === r.id} cols={[{ label: 'Plant', f: x => <b style={{ fontWeight: 600 }}>{x.name}</b> }, { label: 'Rooftop solar', n: 1, f: x => `${nf(x.solar, 0)} kWp` }, { label: 'Solar today', n: 1, f: x => `${nf(x.s, 1)} MWh` }, { label: 'kWh/kWp', n: 1, f: x => nf(x.yieldK, 2) },
        { label: 'RE PPA', f: x => (x.ppa ? `${x.ppa} MW · ${PPA_KIND[x.id]}` : 'No PPA'), cls: x => (x.ppa ? '' : 'mut') }, { label: 'PPA today', n: 1, f: x => (x.w ? `${nf(x.w, 1)} MWh` : '—') }, { label: 'Grid today', n: 1, f: x => `${nf(x.g, 1)} MWh` },
        { label: 'Renewable share', n: 1, f: x => <Bar v={x.share} max={60} text={`${nf(x.share, 1)} %`} color={x.share < 10 ? 'var(--warn)' : 'var(--brand)'} /> }]}
        total={['Group', `${nf(GROUP.solar, 0)} kWp`, `${nf(GROUP.solarDay / 1000, 1)} MWh`, '', `${GROUP.ppa} MW`, `${nf(GROUP.ppaDay / 1000, 1)} MWh`, `${nf((GROUP.kwhDay - GROUP.solarDay - GROUP.ppaDay) / 1000, 1)} MWh`, `${nf(GROUP.rePct, 1)} %`]} />
    </Card>
  </>;
}
function Co2Tab() {
  const p = useTones(); const [P] = usePlant(); const days = useMemo(() => reDays(P?.id), [P]);
  const C = PLANTS.map(carbon), list = P ? C.filter(c => c.id === P.id) : C, s1 = sum(list, c => c.s1), s2 = sum(list, c => c.s2), all = s1 + s2, tyres = sum(scope(P), x => x.tyres), kg = sum(scope(P), x => x.tyres * x.kg);
  const rows = C.map(c => ({ name: c.name, id: c.id, pw: r1(c.tPower, 2), st: r1(c.tSteam, 2), dg: r1(c.tDg, 3), no: r1(c.perTyreNoRe, 2), per: r1(c.perTyre, 2), perKg: r1(c.perKg, 3), noKg: r1((c.perTyreNoRe / PLANT[c.id].kg), 3) }));
  const pne = PLANT.PNE, add = 4 * 1000 * 24 * 0.32, pneNew = (carbon(pne).all - (add * GRID_CO2) / 1000) * 1000 / pne.tyres;
  return <>
    <Stats items={[{ label: 'CO₂e for each tyre', value: nf((all * 1000) / tyres, 2), unit: 'kg', sub: P ? `${P.name} · ${P.makes.split(',')[0].toLowerCase()}` : 'Group · all sizes together' }, { label: 'CO₂e for each kg of tyre', value: nf((all * 1000) / kg, 2), unit: 'kg', sub: 'Compare plants on this value' },
      { label: 'Scope 1 · today', value: nf(s1, 0), unit: 't CO₂e', sub: 'Steam fuel and DG diesel' }, { label: 'Scope 2 · today', value: nf(s2, 0), unit: 't CO₂e', sub: 'Grid power after solar and PPA' },
      { label: 'Scope 2 share', value: nf((s2 / all) * 100, 0), unit: '%', sub: 'Of Scope 1 and 2' }, { label: 'CO₂e avoided · today', value: nf(sum(list, c => c.avoided), 0), unit: 't', sub: 'By solar and the RE PPA' }]} />
    <div className="grid g2">
      <Card title="kg CO₂e for each tyre by plant" sub="today · Scope 2 from power, Scope 1 from steam and DG · dot: with no renewables" actions={<Leg items={[['Power · Scope 2', p.main], ['Steam · Scope 1', p.soft], ['DG · Scope 1', 'var(--text-2)'], ['No renewables', p.base]]} />}>
        <Chart data={rows} series={[{ key: 'pw', name: 'Power · Scope 2', type: 'bar', stack: 'c' }, { key: 'st', name: 'Steam · Scope 1', type: 'bar', stack: 'c', color: p.soft }, { key: 'dg', name: 'DG · Scope 1', type: 'bar', stack: 'c', color: 'var(--text-2)' }, { key: 'no', name: 'With no renewables', type: 'dots', color: p.base }]} unit="kg" dec={0} tipDec={2} barSize={46} height={240} />
      </Card>
      <Card title="kg CO₂e for each kg of tyre by plant" sub="today · a truck tyre weighs 56 kg, a car tyre 9.4 kg, a two-wheeler tyre 3.2 kg · dot: with no renewables" actions={<Leg items={[['Now', p.main], ['No renewables', p.base]]} />}>
        <Chart data={rows} series={[{ key: 'perKg', name: 'Now', type: 'bar' }, { key: 'noKg', name: 'With no renewables', type: 'dots', color: p.base }]} unit="kg/kg" dec={1} tipDec={3} barSize={46} height={240} colorFn={d => (d.perKg > 1 ? 'var(--warn)' : null)} />
      </Card>
    </div>
    <div className="grid g21">
      <Card title={`kg CO₂e for each tyre · last 30 days · ${P ? P.name : 'group'}`} sub="moves with the solar and the wind of each day">
        <Chart data={days} x="t" time series={[{ key: 'perTyre', name: 'kg CO₂e for each tyre' }]} unit="kg" dec={1} tipDec={2} height={240} />
      </Card>
      <Card title="How the carbon is counted" sub="factors and the Scope 1 and 2 split · today">
        <Grid rows={[['Scope 2 · grid power', `${GRID_CO2} kg CO₂e/kWh`, 'CEA, India grid', s2], ['Scope 1 · steam', `${STEAM_CO2} kg CO₂e/kg steam`, 'Gas boilers · 3.35 MJ/kg', sum(list, c => c.steam)], ['Scope 1 · DG diesel', `${DIESEL_CO2} kg CO₂/L`, 'IPCC default', sum(list, c => c.dg)],
          ['Solar and RE PPA', '0 kg/kWh', 'PPA with green attributes', 0]]} cols={[{ label: 'Source', f: r => <b style={{ fontWeight: 600 }}>{r[0]}</b> }, { label: 'Factor', f: r => r[1] }, { label: 'Basis', f: r => r[2], cls: () => 'mut' }, { label: 't CO₂e', n: 1, f: r => nf(r[3], 1) }]}
          total={['Scope 1 and 2', '', '', nf(all, 1)]} />
      </Card>
    </div>
    <Finding agent="Energy Agent" lines={[`Chakan has the highest carbon for each kg of tyre, ${nf(carbon(pne).perKg, 2)} kg: only ${nf(pne.rePct, 1)} % of its power is renewable.`, `A 4 MW wind PPA in Maharashtra gives about ${nf(add / 1000, 1)} MWh a day. Carbon for each tyre at Chakan goes from ${nf(carbon(pne).perTyre, 2)} to ${nf(pneNew, 2)} kg.`]}
      facts={[['Chakan renewable share', `${nf(pne.rePct, 1)} %`, 'bad'], ['Group renewable share', `${nf(GROUP.rePct, 1)} %`], ['CO₂e avoided with the PPA', `${nf((add * GRID_CO2) / 1000, 1)} t a day`]]} actions={['Ask for wind PPA offers for Chakan', 'Send the carbon data to the ESG lead']} />
  </>;
}

export default { 'power-sld': PowerSld, 'power-quality': PowerQuality, 'demand-forecast': DemandForecast, 'renewables-esg': Renewables };
