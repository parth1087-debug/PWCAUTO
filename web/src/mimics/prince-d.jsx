/* Prince Pipes group boards, part D: predictive maintenance with the vibration analyser, and the water and air delivery networks.
   The spectra come from the signal functions of the Smart Reliability demo (pdm-sig.js). The networks use the SCADA drawing kit. */
import React, { useMemo, useState } from 'react';
import { PLANTS, PLANT, POINTS, machines, ofType, stateCounts, trend, daily, rng, drivesX, driveDiag, sinceMin, energyRows } from '../shared/analytics/prince.js';
import { Board, Card, Tag, Stats, Grid, Bar, Leg, Chart, Spec, MachinePop, useTones, usePlant, nf, fmtDur } from './prince-ui.jsx';
import { Seg } from '../components/ui.jsx';
import { spectrum, envelope, waveform, isoZone, axisFactor, FAULTS } from './pdm-sig.js';
import { Mimic, Pipe, Tank, Fan, HX, Zone } from './kit.jsx';

const ZC = { A: 'var(--good)', B: 'var(--good)', C: 'var(--warn)', D: 'var(--bad)' };
const st = d => (d.health < 60 ? 'bad' : d.health < 78 ? 'warn' : 'good');
const AXN = { H: 'horizontal', V: 'vertical', A: 'axial' };

/* ============================ Maintenance · predictive maintenance of the extruder drives ============================ */
function DriveHealth({ c }) {
  const p = useTones(); const [P] = usePlant(); const all = useMemo(() => drivesX(), []); const list = all.filter(d => !P || d.plant === P.id);
  const [flt, setFlt] = useState('all'); const [sel, setSel] = useState(null); const [pt0, setPt] = useState(null); const [ax0, setAx] = useState(null);
  const n = k => list.filter(d => st(d) === k).length; const ranked = [...list].sort((a, b) => a.health - b.health); const rows = ranked.filter(d => flt === 'all' || st(d) === flt);
  const d = list.find(x => x.plant + x.id === sel) || ranked[0]; const mm = driveDiag(d); const pt = pt0 && sel === d.plant + d.id ? pt0 : mm.point, ax = ax0 && sel === d.plant + d.id ? ax0 : mm.axis;
  const pi = POINTS.indexOf(mm.point);
  /* velocity at each bearing and axis: highest at the point and axis of the fault, lower with distance */
  const velAt = (point, a) => { const dist = Math.abs(POINTS.indexOf(point) - pi); return Math.max(0.4, d.vel * [1, 0.56, 0.38, 0.3][dist] * (axisFactor(mm, a) / axisFactor(mm, mm.axis)) * (0.94 + rng(d.id + point + a)() * 0.1)); };
  const here = pt === mm.point, sig = here ? mm : { ...mm, kind: 'normal' }, v = velAt(pt, ax), id = d.plant + d.id + pt;
  const sp = useMemo(() => spectrum(id, sig, v, ax), [id, ax, v]); const ev = useMemo(() => envelope(id, sig, mm.kind === 'bearing' && here ? 3.8 : mm.kind === 'lube' && here ? 2.6 : 0.5), [id]);
  const wf = useMemo(() => waveform(id + ax, sig, (here ? 0.5 + d.vel * 0.22 : 0.4) * (ax === mm.axis ? 1 : 0.7)), [id, ax]);
  const F = FAULTS[mm.kind], load = d.fault.startsWith('Rising'); const zone = isoZone(d.vel, 7.1);
  const vel = useMemo(() => { const base = trend('dv' + d.plant + d.id, d.health > 78 ? d.vel : 2.3, 30, { vol: 0.03 }), k = Math.round(7 + rng('dk' + d.id)() * 9); return daily(c.db.now, 30, { v: base.map((x, i) => +(d.health > 78 || i < 30 - k ? x : x + ((i - (30 - k)) / (k - 1)) ** 1.5 * (d.vel - 2.3)).toFixed(2)) }); }, [d, c.db.now]);
  const why = load ? ['Vibration is normal at all four bearings. The motor current rose 11 % in 6 days.', 'The melt pressure rose with it: the cause is the screen pack, not the drive.', 'Change the screen pack in the next die change.']
    : mm.kind === 'normal' ? ['Small 1× and 2× peaks and a low floor at all four bearings.', 'No bearing defect rate in the envelope spectrum.', 'No action. The next capture is in 30 minutes.'] : [F.sig + '.', F.confirm + '.', F.fix + '.'];
  const title = load ? 'Process load, not a drive fault' : mm.kind === 'normal' ? 'Healthy' : F.name;
  return <Board only="drives" meta="4 tri-axial vibration sensors on each drive · 384 sensors · spectrum each 30 minutes">
    <Stats items={[
      { label: 'Drives monitored', value: list.length, sub: `${list.length * 4} sensors: motor NDE and DE, gearbox in and out` }, { label: 'Healthy · score 78 or more', value: n('good'), sub: 'No fault found' },
      { label: 'Watch · score 60 to 77', value: n('warn'), sub: 'Plan in the next PM' }, { label: 'Act now · score below 60', value: n('bad'), sub: 'Fault with a reason' },
      { label: 'Stops avoided', value: P ? 2 : 11, unit: 'this year', sub: P ? '14 h of downtime' : '86 h of downtime' }]} />
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 7fr)' }}>
      <Card title="Machines by health score" sub={`${rows.length} drives · lowest score first · select a machine`} actions={<Seg value={flt} options={[{ id: 'all', label: 'All' }, { id: 'bad', label: `Act now ${n('bad')}` }, { id: 'warn', label: `Watch ${n('warn')}` }, { id: 'good', label: 'Healthy' }]} onChange={setFlt} />}>
        <div className="ppx-list">
          <Grid rows={rows} onPick={x => { setSel(x.plant + x.id); setPt(null); setAx(null); }} on={x => x.plant + x.id === d.plant + d.id}
            cols={[{ label: '#', f: x => ranked.indexOf(x) + 1, cls: () => 'mut' }, { label: 'Machine', f: x => <span><b style={{ fontWeight: 600 }}>{x.line} · {x.id}</b><br /><span className="mut" style={{ fontSize: 11.5 }}>{x.plantName}</span></span> },
              { label: 'Score', n: 1, f: x => <Bar v={x.health} max={100} color={`var(--${st(x)})`} /> }, { label: 'Finding', f: x => x.fault || 'Healthy', cls: x => (x.fault ? '' : 'mut'), wrap: 1 },
              { label: 'Life left', n: 1, f: x => (x.rul === 0 ? 'Stopped' : x.rul == null ? '—' : `${x.rul} d`), cls: x => (x.rul != null && x.rul < 10 ? 'bad' : x.rul == null ? 'mut' : '') }]} />
        </div>
      </Card>
      <div className="grid" style={{ alignContent: 'start' }}>
        <Card title={`${d.plantName} · ${d.line} · ${d.id}`} sub={`Extruder main drive · ${d.kw} kW · ${nf(mm.rpm, 0)} rpm${mm.shaftNote ? ' at the ' + mm.shaftNote : ''} · bearing ${mm.brg} · ${nf(d.hours, 0)} run hours`}
          actions={<div style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Tag c={st(d)}>{title}</Tag>{d.conf && !load && <Tag c="line">confidence {d.conf} %</Tag>}</div>}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12, marginBottom: 12, fontSize: 12 }}>
            {[['Health score', d.health, '/ 100', st(d)], ['Velocity', nf(d.vel), 'mm/s RMS', zone === 'D' ? 'bad' : zone === 'C' ? 'warn' : ''], ['ISO 10816-3 zone', zone, 'limit 7.1 mm/s', zone === 'D' ? 'bad' : zone === 'C' ? 'warn' : 'good'], ['Bearing temperature', d.temp, '°C', d.temp > 75 ? 'warn' : ''], ['Life left', d.rul === 0 ? 'Stopped' : d.rul == null ? 'No limit' : d.rul, d.rul ? 'days' : '', d.rul != null && d.rul < 10 ? 'bad' : '']]
              .map(([l, val, u, s]) => <div key={l}><span className="muted" style={{ fontSize: 11 }}>{l}</span><div style={{ fontFamily: 'var(--display)', fontSize: 20, fontWeight: 650, color: s ? `var(--${s})` : undefined }}>{val} <small style={{ fontFamily: 'var(--font)', fontSize: 11, fontWeight: 400, color: 'var(--muted)' }}>{u}</small></div></div>)}
          </div>
          <div className="ppx-pts">{POINTS.map(k => <button key={k} className={`ppx-pt ${k === pt ? 'on' : ''}`} onClick={() => { setSel(d.plant + d.id); setPt(k); setAx(ax); }} title="Select a bearing to see its spectrum">
            <b>{k}{k === mm.point && mm.kind !== 'normal' ? ' ●' : ''}</b>{['H', 'V', 'A'].map(a => { const x = velAt(k, a), z = isoZone(x, 7.1); return <div key={a}><span className="muted">{a}</span><span>{nf(x)} mm/s</span><em style={{ background: ZC[z] }}>{z}</em></div>; })}</button>)}</div>
        </Card>
        <Card title={`FFT velocity spectrum · ${pt} · ${AXN[ax]}`} sub={`mm/s RMS · 0 to ${nf(sp.fmax, 0)} Hz · 1× = ${nf(sp.f1, 2)} Hz`} actions={<Seg value={ax} options={['H', 'V', 'A'].map(a => ({ id: a, label: a }))} onChange={a => { setSel(d.plant + d.id); setPt(pt); setAx(a); }} />}>
          <Spec pts={sp.bins.map(b => ({ x: b.f, y: b.v }))} peaks={sp.peaks.map(k => ({ x: k.f, y: k.v, label: k.label }))} xmax={sp.fmax} unit="mm/s" h={200} color={here && mm.kind !== 'normal' ? `var(--${st(d)})` : 'var(--brand)'}
            note={here && mm.kind === 'loose' ? '1× with harmonics to 10×, highest vertical: structural looseness' : here && mm.kind === 'bearing' ? 'BPFO and its harmonics: outer race defect' : here && mm.kind === 'gear' ? 'gear mesh frequency with sidebands' : here && mm.kind === 'misalign' ? '2× above 1×, high axial' : ''} />
        </Card>
        <div className="grid g2">
          <Card title="Envelope spectrum" sub="gE · bearing defect rates"><Spec pts={ev.bins.map(b => ({ x: b.f, y: b.v }))} peaks={ev.peaks.map(k => ({ x: k.f, y: k.v, label: k.label }))} xmax={ev.fmax} unit="gE" h={170} color={here && mm.kind === 'bearing' ? 'var(--bad)' : 'var(--brand)'} /></Card>
          <Card title="Acceleration waveform" sub={`g · 200 ms${here && mm.kind === 'loose' ? ' · cut off on one side: the frame lifts' : here && mm.kind === 'bearing' ? ' · one impact for each pass of the defect' : ''}`}><Spec pts={wf.map(w => ({ x: w.t, y: w.g }))} xmax={200} xUnit="ms" unit="g" h={170} twoSided /></Card>
        </div>
        <div className="grid g2">
          <Card title="Velocity trend" sub="mm/s RMS · 30 days" actions={<Leg items={[['Velocity', p.main, 1]]} />}>
            <Chart data={vel} x="t" time dec={1} unit="mm/s" height={190} yDomain={[0, 8]} ticks={[0, 2, 4, 6, 8]} yWidth={30} refs={[{ y: 4.5, label: 'Alert 4.5', color: p.warn }, { y: 7.1, label: 'Trip 7.1', color: p.bad, pos: 'insideTopLeft' }]} series={[{ key: 'v', name: 'Velocity' }]} />
          </Card>
          <Card title="Why the agent says this" actions={<Tag c="line">Asset health agent</Tag>}>
            <div className="txa-find"><p className="f1">{title}{d.rul ? ` · about ${d.rul} days to the trip limit` : d.rul === 0 ? ' · the line is stopped for the repair' : ''}</p>
              <div className="txa-facts">{[['Spectrum shows', why[0]], ['Confirmed by', why[1]], ['Action', why[2]]].map(([l, t]) => <div key={l} style={{ alignItems: 'flex-start' }}><span style={{ flex: 'none', width: 96 }}>{l}</span><b style={{ fontWeight: 500, textAlign: 'right', whiteSpace: 'normal' }}>{t}</b></div>)}</div>
              {d.fault && <div className="txa-acts"><button className="btn sm pri">{d.rul === 0 ? 'Open the work order' : 'Raise a work order'}</button><button className="btn sm">Check the spare</button></div>}</div>
          </Card>
        </div>
      </div>
    </div>
  </Board>;
}

/* ============================ Utility · network drawings ============================ */
const T = (size, weight = 400, fill = 'var(--m-text)') => ({ fontSize: size, fontWeight: weight, fill, fontFamily: 'var(--font)' });
const MUT = 'var(--m-muted)';
const stroke = m => (m.sev === 'bad' || m.state === 'stop' ? 'var(--bad)' : m.sev === 'warn' ? 'var(--warn)' : m.state === 'run' ? 'var(--good)' : 'var(--m-eq-3)');
/** A value box on the drawing. */
const VB = ({ x, y, w = 118, label, value, unit, tone }) => <g><rect x={x} y={y} width={w} height={36} rx="5" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.6 : 1 }} />
  <text x={x + 8} y={y + 13} style={T(9, 600, MUT)}>{label}</text><text x={x + 8} y={y + 29} style={{ ...T(13, 700, tone ? `var(--${tone})` : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{value}<tspan style={T(9.5, 400, MUT)}> {unit}</tspan></text></g>;
/** Machines of one duty as dots: a green dot runs, a grey dot is on standby. */
function DotGroup({ x, y, w, title, list, pick, cols = 8 }) {
  const c = stateCounts(list), kw = list.reduce((s, m) => s + (m.kw || 0), 0), gap = Math.min(22, (w - 16) / cols);
  return <g><text x={x} y={y} style={T(10.5, 650)}>{title}</text><text x={x + w} y={y} textAnchor="end" style={T(9.5, 400, MUT)}>{c.run} of {list.length} run · {nf(kw, 0)} kW</text>
    {list.map((m, i) => <circle key={m.id} cx={x + 8 + (i % cols) * gap} cy={y + 16 + Math.floor(i / cols) * 18} r="6.5" style={{ fill: m.state === 'run' ? 'var(--good)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: 1.4, cursor: 'pointer' }} onClick={() => pick(m)}><title>{m.id} · {m.name} · {m.state === 'run' ? `running · ${m.kw} kW` : 'standby'}</title></circle>)}</g>;
}
/** A block of users on a header. */
const User = ({ x, y, w = 250, h = 118, title, sub, rows, tone }) => <g><rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: tone ? `var(--${tone})` : 'var(--m-eq-3)', strokeWidth: tone ? 1.8 : 1.1 }} />
  <text x={x + 12} y={y + 20} style={T(11.5, 700)}>{title}</text><text x={x + 12} y={y + 35} style={T(9.5, 400, MUT)}>{sub}</text>
  {rows.map(([l, v, t], i) => <g key={l}><text x={x + 12} y={y + 56 + i * 19} style={T(10, 400, MUT)}>{l}</text><text x={x + w - 12} y={y + 56 + i * 19} textAnchor="end" style={{ ...T(11, 650, t ? `var(--${t})` : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{v}</text></g>)}</g>;

function WaterNetwork({ c }) {
  const [P0] = usePlant(); const P = P0 || PLANT.CHN; const list = machines(P.id).filter(m => m.type === 'water'); const [cur, setCur] = useState(null);
  const ch = list.filter(m => m.sub === 'Chiller'), ct = list.filter(m => m.sub === 'Cooling tower'), pu = list.filter(m => m.sub === 'Pump'); const duty = k => pu.filter(m => k.includes(m.duty));
  const run = ch.filter(m => m.state === 'run'), tr = run.reduce((s, m) => s + (m.tr * m.load) / 100, 0), kw = run.reduce((s, m) => s + m.kw, 0), sup = run.reduce((s, m) => s + m.supply, 0) / run.length, dt = run.reduce((s, m) => s + m.dt, 0) / run.length;
  const flow = (tr * 3.024) / Math.max(dt, 1) * 1.0, bad = ch.find(m => m.sev), pkw = pu.reduce((s, m) => s + m.kw, 0), tkw = ct.reduce((s, m) => s + m.kw, 0);
  const users = [P.ext && ['Extrusion hall', `${P.ext} lines · vacuum tanks and spray baths`, 0.62], P.imm && ['Injection moulding hall', `${P.imm} machines · mould cooling`, 0.27], ['CPD plant', `${P.cpd} sets · cooler mixers`, 0.11]].filter(Boolean);
  const ws = users.reduce((s, u) => s + u[2], 0), uw = users.length === 3 ? 250 : 330, ux = i => 300 + i * (uw + 40) + (users.length === 2 ? 60 : 0);
  const cg = Math.min(5, ch.length), cw = Math.min(112, Math.floor(378 / cg) - 4), cx0 = 512 + (378 - cg * (cw + 4)) / 2;
  return <Board meta="Temperature, flow and pressure on each header · state from each starter">
    {!P0 && <div className="ppx-note">Shown for {P.name}. Select a plant to see its network.</div>}
    <Stats items={[{ label: 'Chilled water supply', value: nf(sup), unit: '°C', sub: 'Band 11 to 13 °C', good: sup <= 13 ? null : false, d: sup > 13 ? 'Above the band' : null, up: true }, { label: 'Cooling load', value: nf(tr, 0), unit: 'TR', sub: `${run.length} of ${ch.length} chillers run` },
      { label: 'Chilled water flow', value: nf(flow, 0), unit: 'm³/h', sub: `ΔT ${nf(dt)} °C` }, { label: 'Chiller power', value: nf(kw, 0), unit: 'kW', sub: `${nf(kw / Math.max(tr, 1), 2)} kW/TR` }, { label: 'Pumps and tower fans', value: nf(pkw + tkw, 0), unit: 'kW', sub: `${stateCounts(pu).run} pumps · ${stateCounts(ct).run} towers run` },
      { label: 'System power', value: nf((kw + pkw + tkw) / Math.max(tr, 1), 2), unit: 'kW/TR', sub: 'Chillers, pumps and towers' }]} />
    <Card title={`Water delivery network · ${P.name}`} sub={`${ch.length} chillers · ${ct.length} cooling towers · ${pu.length} pumps · select a machine for its status and values`}>
      <Mimic c={c} w={1280} h={640} legend={false}>
        <Zone x={16} y={40} w={256} h={236} label="Cooling towers" />
        {ct.map((m, i) => <g key={m.id} onClick={() => setCur(m)} style={{ cursor: 'pointer' }}><Fan x={52 + (i % 4) * 60} y={92 + Math.floor(i / 4) * 62} r={17} on={m.state === 'run'} /><text x={52 + (i % 4) * 60} y={124 + Math.floor(i / 4) * 62} textAnchor="middle" style={T(9, 500, MUT)}>{m.id}</text></g>)}
        <text x={28} y={262} style={T(9.5, 400, MUT)}>{stateCounts(ct).run} of {ct.length} run · fans {tkw} kW · approach {nf(ct.reduce((s, m) => s + m.approach, 0) / ct.length)} °C</text>
        <Zone x={288} y={40} w={204} h={236} label="Condenser and tower pumps" />
        {[['Condenser pumps', ['Condenser pump']], ['Tower pumps', ['Tower pump']]].filter(g => duty(g[1]).length).map((g, i) => <DotGroup key={g[0]} x={300} y={80 + i * 90} w={180} title={g[0]} list={duty(g[1])} pick={setCur} />)}
        <Zone x={508} y={40} w={386} h={236} label="Chillers" />
        {ch.map((m, i) => { const x = cx0 + (i % cg) * (cw + 4), y = 64 + Math.floor(i / cg) * 104, on = m.state === 'run'; return <g key={m.id} onClick={() => setCur(m)} style={{ cursor: 'pointer' }}>
          <rect x={x} y={y} width={cw} height={96} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: m.sev ? 2.2 : 1.4 }} />
          <text x={x + 7} y={y + 16} style={T(10.5, 700)}>{m.id}</text><text x={x + cw - 7} y={y + 16} textAnchor="end" style={T(9, 400, MUT)}>{m.tr} TR</text>
          {on ? <><text x={x + 7} y={y + 38} style={{ ...T(13, 700, m.sev ? 'var(--warn)' : 'var(--m-text)') }}>{nf(m.supply)} °C</text><text x={x + 7} y={y + 55} style={T(9.5, 400, m.dt < 3 ? 'var(--bad)' : MUT)}>ΔT {nf(m.dt)} °C</text><text x={x + 7} y={y + 70} style={T(9.5, 400, MUT)}>{m.kw} kW · {m.load} %</text>
            <rect x={x + 7} y={y + 80} width={cw - 14} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + 7} y={y + 80} width={((cw - 14) * m.load) / 100} height={5} rx="2.5" style={{ fill: 'var(--brand)' }} /></>
            : <text x={x + 7} y={y + 44} style={T(10.5, 500, MUT)}>Standby</text>}</g>; })}
        <Zone x={910} y={40} w={354} h={236} label="Chilled water tank and pumps" />
        <Tank x={930} y={96} w={64} h={120} level={0.74} label="CHW tank" />
        <DotGroup x={1016} y={80} w={236} title="Chilled water pumps" list={duty(['Chilled water pump'])} pick={setCur} cols={10} /><DotGroup x={1016} y={170} w={236} title="Vacuum tank pumps" list={duty(['Vacuum tank pump'])} pick={setCur} cols={10} />
        {/* condenser water loop */}
        <Pipe kind="cw" pts={[[272, 150], [288, 150]]} /><Pipe kind="cw" pts={[[492, 150], [508, 150]]} arrow /><Pipe kind="cw" pts={[[700, 40], [700, 22], [144, 22], [144, 40]]} dashed speed={0.7} />
        <text x={420} y={16} textAnchor="middle" style={T(9.5, 400, MUT)}>condenser water return to the towers</text>
        {/* chilled water loop */}
        <Pipe kind="chw" pts={[[894, 150], [930, 150]]} arrow /><Pipe kind="chw" pts={[[962, 216], [962, 322], [1240, 322], [1240, 322]]} flow={false} /><Pipe kind="chw" pts={[[1240, 322], [60, 322]]} speed={1.2} />
        <Pipe kind="water" pts={[[60, 606], [1262, 606]]} speed={0.8} /><Pipe kind="water" pts={[[1262, 606], [1262, 296], [700, 296], [700, 276]]} speed={0.8} arrow />
        <text x={70} y={314} style={T(10, 700, 'var(--m-text)')}>CHILLED WATER SUPPLY HEADER</text><text x={70} y={598} style={T(10, 700)}>RETURN HEADER</text>
        <VB x={1010} y={330} label="SUPPLY" value={nf(sup)} unit="°C" tone={sup > 13 ? 'warn' : null} /><VB x={1136} y={330} w={112} label="PRESSURE" value={nf(3.1 + (P.ext % 5) / 10)} unit="bar" />
        <VB x={1010} y={560} label="RETURN" value={nf(sup + dt)} unit="°C" /><VB x={1136} y={560} w={112} label="FLOW" value={nf(flow, 0)} unit="m³/h" />
        {users.map(([title, sub, f], i) => { const x = ux(i), warm = bad && i === 0; return <g key={title}><Pipe kind="chw" pts={[[x + 60, 322], [x + 60, 380]]} arrow /><Pipe kind="water" pts={[[x + uw - 60, 498], [x + uw - 60, 606]]} />
          <User x={x} y={380} w={uw} title={title} sub={sub} tone={warm ? 'warn' : null} rows={[['Flow', `${nf((flow * f) / ws, 0)} m³/h`], ['Supply at the hall', `${nf(sup + 0.3 + i * 0.1)} °C`, warm ? 'warn' : ''], ['Return', `${nf(sup + dt + (i === 1 ? 0.6 : 0))} °C`]]} /></g>; })}
        <Zone x={16} y={360} w={256} h={158} label="Process water loop" />
        <DotGroup x={28} y={398} w={232} title="Process pumps" list={duty(['Process pump'])} pick={setCur} cols={10} />
        <text x={28} y={506} style={T(9.5, 400, MUT)}>cooling troughs of the extrusion lines</text>
        {bad && <g><rect x={508} y={282} width={0} height={0} /><text x={680} y={292} textAnchor="end" style={T(10, 650, 'var(--warn)')}>{bad.id}: {bad.note}</text></g>}
      </Mimic>
    </Card>
    <div className="grid g2">
      <Card title="Chillers" sub="load, supply temperature, ΔT and specific power · select a row">
        <Grid rows={ch} onPick={setCur} cols={[{ label: 'Chiller', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'Size', n: 1, f: m => `${m.tr} TR` }, { label: 'State', f: m => (m.state === 'run' ? `Running · ${fmtDur(sinceMin(m))}` : 'Standby'), cls: m => (m.state === 'run' ? '' : 'mut') },
          { label: 'Load', n: 1, f: m => (m.state === 'run' ? <Bar v={m.load} max={100} text={`${m.load} %`} /> : '—') }, { label: 'Supply', n: 1, f: m => (m.state === 'run' ? `${nf(m.supply)} °C` : '—'), cls: m => (m.sev ? 'warn' : '') }, { label: 'ΔT', n: 1, f: m => (m.state === 'run' ? `${nf(m.dt)} °C` : '—'), cls: m => (m.dt < 3 && m.state === 'run' ? 'bad' : '') }, { label: 'kW/TR', n: 1, f: m => (m.state === 'run' ? nf(m.kwtr, 2) : '—') }]} />
      </Card>
      <Card title="Pumps by duty" sub="running and installed · power now">
        <Grid rows={['Chilled water pump', 'Condenser pump', 'Tower pump', 'Process pump', 'Vacuum tank pump'].map(k => ({ k, l: duty([k]) })).filter(x => x.l.length)} cols={[{ label: 'Duty', f: x => x.k + 's' }, { label: 'Installed', n: 1, f: x => x.l.length }, { label: 'Running', n: 1, f: x => <Bar v={stateCounts(x.l).run} max={x.l.length} text={stateCounts(x.l).run} color="var(--good)" /> }, { label: 'Standby', n: 1, f: x => stateCounts(x.l).stby }, { label: 'Power', n: 1, f: x => `${nf(x.l.reduce((s, m) => s + m.kw, 0), 0)} kW` }]} />
      </Card>
    </div>
    {cur && <MachinePop m={cur} onClose={() => setCur(null)} />}
  </Board>;
}

function AirNetwork({ c }) {
  const [P0] = usePlant(); const P = P0 || PLANT.ATH; const ac = machines(P.id).filter(m => m.type === 'air'); const [cur, setCur] = useState(null); const E = energyRows().find(e => e.id === P.id);
  const run = ac.filter(m => m.state === 'run'), kw = run.reduce((s, m) => s + m.kw, 0), bar = run.reduce((s, m) => s + m.bar, 0) / run.length, cfm = kw / E.air, leakPct = (E.leak / kw) * 100, flagged = ac.filter(m => m.sev);
  const users = [P.imm && ['Injection moulding hall', `${P.imm} machines · ejectors, core pulls and robots`, 0.46], P.ext && ['Extrusion hall', `${P.ext} lines · socketing, cutters and haul-off`, 0.34], ['CPD plant', `${P.cpd} sets · conveying and valves`, 0.12], ['Printing, packing and tools', 'markers, strapping and air tools', 0.08]].filter(Boolean);
  const ws = users.reduce((s, u) => s + u[2], 0), uw = users.length === 4 ? 262 : 340, gap = (1160 - users.length * uw) / (users.length - 1), ux = i => 60 + i * (uw + gap);
  const n = ac.length, cols = Math.min(5, n), bw = 100;
  return <Board meta="Load and unload relay, pressure and energy meter on each compressor">
    {!P0 && <div className="ppx-note">Shown for {P.name}. Select a plant to see its network.</div>}
    <Stats items={[{ label: 'Header pressure', value: nf(bar), unit: 'bar', sub: 'Setpoint 6.9 bar' }, { label: 'Air flow', value: nf(cfm, 0), unit: 'cfm', sub: `${run.length} of ${n} compressors run` }, { label: 'Compressor power', value: nf(kw, 0), unit: 'kW', sub: `${nf(E.air, 3)} kW/cfm` },
      { label: 'Load factor', value: nf(run.reduce((s, m) => s + m.lf, 0) / run.length, 0), unit: '%', sub: 'Loaded time of running time' }, { label: 'Leak load', value: E.leak, unit: 'kW', sub: `${nf(leakPct, 0)} % of air power`, d: leakPct > 15 ? 'High' : null, up: true, good: leakPct > 15 ? false : null },
      { label: 'Pressure drop to the users', value: nf(0.42 + (P.air % 4) / 20, 2), unit: 'bar', sub: 'Dryer, filter and ring main' }]} />
    <Card title={`Air delivery network · ${P.name}`} sub={`${n} screw compressors · receivers, dryer and ring main · select a compressor for its status and values`}>
      <Mimic c={c} w={1280} h={640} legend={false}>
        <Zone x={16} y={40} w={cols * (bw + 8) + 22} h={n > 5 ? 246 : 140} label="Compressor house" />
        {ac.map((m, i) => { const x = 30 + (i % cols) * (bw + 8), y = 64 + Math.floor(i / cols) * 108, on = m.state === 'run'; return <g key={m.id} onClick={() => setCur(m)} style={{ cursor: 'pointer' }}>
          <rect x={x} y={y} width={bw} height={98} rx="6" style={{ fill: on ? 'var(--bg)' : 'var(--m-eq-2)', stroke: stroke(m), strokeWidth: m.sev ? 2.2 : 1.4 }} />
          <text x={x + 8} y={y + 17} style={T(11, 700)}>{m.id}</text><text x={x + bw - 8} y={y + 17} textAnchor="end" style={T(9, 400, MUT)}>{m.rated} kW</text>
          {on ? <><text x={x + 8} y={y + 40} style={T(14, 700, m.sev ? 'var(--warn)' : 'var(--m-text)')}>{m.lf} %<tspan style={T(9, 400, MUT)}> loaded</tspan></text><text x={x + 8} y={y + 57} style={T(9.5, 400, MUT)}>{m.kw} kW · {nf(m.bar)} bar</text><text x={x + 8} y={y + 72} style={T(9.5, 400, MUT)}>runs {fmtDur(sinceMin(m))}</text>
            <rect x={x + 8} y={y + 82} width={bw - 16} height={5} rx="2.5" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + 8} y={y + 82} width={((bw - 16) * m.lf) / 100} height={5} rx="2.5" style={{ fill: m.sev ? 'var(--warn)' : 'var(--brand)' }} /></>
            : <text x={x + 8} y={y + 46} style={T(10.5, 500, MUT)}>Standby</text>}</g>; })}
        {(() => { const zx = cols * (bw + 8) + 38, hy = n > 5 ? 172 : 112; return <g>
          <Pipe kind="air" pts={[[zx, hy], [zx + 60, hy]]} arrow /><Tank x={zx + 60} y={hy - 70} w={58} h={130} label="Wet receiver" /><Pipe kind="air" pts={[[zx + 118, hy], [zx + 170, hy]]} />
          <HX x={zx + 170} y={hy - 17} w={96} /><text x={zx + 218} y={hy - 26} textAnchor="middle" style={T(10, 600, MUT)}>Refrigerant dryer</text><text x={zx + 218} y={hy + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>dew point 3 °C</text>
          <Pipe kind="air" pts={[[zx + 266, hy], [zx + 306, hy]]} /><rect x={zx + 306} y={hy - 20} width={26} height={40} rx="4" className="m-body" /><rect x={zx + 306} y={hy - 20} width={26} height={40} rx="4" className="m-edge" /><text x={zx + 319} y={hy + 34} textAnchor="middle" style={T(9.5, 400, MUT)}>filter</text>
          <Pipe kind="air" pts={[[zx + 332, hy], [zx + 380, hy]]} /><Tank x={zx + 380} y={hy - 70} w={58} h={130} label="Dry receiver" />
          <Pipe kind="air" pts={[[zx + 438, hy], [Math.min(1210, zx + 560), hy], [Math.min(1210, zx + 560), 330]]} arrow />
          <VB x={zx + 452} y={hy - 54} w={112} label="HEADER" value={nf(bar)} unit="bar" /><VB x={zx + 452} y={hy + 14} w={112} label="FLOW" value={nf(cfm, 0)} unit="cfm" />
        </g>; })()}
        {/* ring main */}
        <Pipe kind="air" d="M40 330 H1240 V606 H40 Z" speed={0.9} />
        <text x={52} y={322} style={T(10, 700)}>RING MAIN · {nf(bar - 0.25)} bar</text>
        {users.map(([title, sub, f], i) => { const x = ux(i), leak = P.id === 'ATH' && i === 0; return <g key={title}><Pipe kind="air" pts={[[x + uw / 2, 330], [x + uw / 2, 396]]} arrow w={4} />
          <User x={x} y={396} w={uw} h={136} title={title} sub={sub} tone={leak ? 'warn' : null} rows={[['Flow', `${nf((cfm * f) / ws, 0)} cfm`], ['Pressure at the point of use', `${nf(bar - 0.42 - i * 0.04, 2)} bar`], ['Leak load', `${nf((E.leak * (leak ? 0.55 : f / ws * 0.6)), 0)} kW`, leak ? 'warn' : ''], ['State', leak ? 'Stopped · air still on' : 'Running', leak ? 'warn' : '']]} /></g>; })}
        {flagged.length > 0 && <text x={640} y={626} textAnchor="middle" style={T(10.5, 650, 'var(--warn)')}>{flagged.map(m => m.id).join(' and ')}: loaded with production stopped. The load is the leak: about {E.leak + 7} kW.</text>}
      </Mimic>
    </Card>
    <Card title="Compressors" sub="state, load factor, power and pressure · select a row">
      <Grid rows={ac} onPick={setCur} cols={[{ label: 'Compressor', f: m => <b style={{ fontWeight: 600 }}>{m.id}</b> }, { label: 'Rated', n: 1, f: m => `${m.rated} kW` }, { label: 'State', f: m => (m.state === 'run' ? 'Running' : 'Standby'), cls: m => (m.state === 'run' ? 'good' : 'mut') }, { label: 'In this state', n: 1, f: m => fmtDur(sinceMin(m)) },
        { label: 'Load factor', n: 1, f: m => (m.state === 'run' ? <Bar v={m.lf} max={100} text={`${m.lf} %`} color={m.lf < 40 ? 'var(--warn)' : 'var(--brand)'} /> : '—') }, { label: 'Power', n: 1, f: m => `${m.kw} kW` }, { label: 'Pressure', n: 1, f: m => `${nf(m.bar)} bar` }, { label: 'Note', f: m => m.note || '—', cls: m => (m.note ? 'warn' : 'mut'), wrap: 1 }]} />
    </Card>
    {cur && <MachinePop m={cur} onClose={() => setCur(null)} />}
  </Board>;
}

export default { 'drive-health': DriveHealth, 'water-network': WaterNetwork, 'air-network': AirNetwork };
