/* Smart Reliability (Vindhya Process Industries, Bharuch): 50 machines on wireless tri-axial vibration sensors.
   Fleet health, vibration analyser (FFT, envelope, waveform, trend), machine train, fault library, sensor network and boards. */
import React, { useState } from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, Btn, HBar, nf, R, EventCard, Para } from './cables-ui.jsx';
import { makeBoards, wide } from './gen-board.jsx';
import { hours, days, months, cats, grid } from '../shared/analytics/gen.js';
import { MACH, machOf, FAULTS, spectrum, envelope, waveform, isoZone } from './pdm-sig.js';

const STANDBY = ['BFP-03', 'CWP-04'];
const stCol = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : GOOD);
const stTxt = st => (st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)');
const stName = st => (st === 'bad' ? 'Critical' : st === 'warn' ? 'Warning' : 'Normal');
const TILE = { loose: 'Looseness', rotloose: 'Rot. looseness', bearing: 'Bearing BPFO', electrical: 'Eccentric rotor', misalign: 'Misalignment' };
const ZC = { A: GOOD, B: '#7cb342', C: WARN, D: BAD };

/** Machines of the plant (monitored rotating machines only). */
const machines = c => c.db.assets.filter(a => a.cls !== 'meter');
const velHi = (c, a) => c.db.tagDef(a, 'vel')?.hi || 7.1;

/* ---------------- spectrum chart ---------------- */
function Spec({ x, y, w, h, sp, unit, title, sub, col = 'var(--brand)', marks = true, xLabel = 'Hz' }) {
  const vmax = Math.max(...sp.bins.map(b => b.v)) * 1.18 || 1;
  const sx = f => x + 40 + (f / sp.fmax) * (w - 56), sy = v => y + h - 26 - (v / vmax) * (h - 64);
  const d = 'M' + sp.bins.map(b => `${sx(b.f).toFixed(1)} ${sy(b.v).toFixed(1)}`).join(' L');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * sp.fmax);
  return <g>
    <Panel x={x} y={y} w={w} h={h} title={title} sub={sub} />
    {[0, 0.5, 1].map(t => <g key={t}><line x1={x + 40} x2={x + w - 16} y1={sy(vmax / 1.18 * t)} y2={sy(vmax / 1.18 * t)} style={{ stroke: 'var(--m-eq-2)' }} />
      <text x={x + 36} y={sy(vmax / 1.18 * t) + 3} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(vmax / 1.18 * t, vmax > 5 ? 0 : 1)}</text></g>)}
    <path d={d} style={{ fill: 'none', stroke: col, strokeWidth: 1.3 }} />
    {marks && sp.peaks.filter(p => p.label).map((p, i) => <g key={i}>
      <line x1={sx(p.f)} x2={sx(p.f)} y1={sy(p.v) - 4} y2={y + 34} style={{ stroke: p.label.includes('BPF') || p.label.includes('GMF') ? BAD : MUT, strokeDasharray: '2 3', strokeWidth: 0.8 }} />
      <text x={sx(p.f)} y={y + 32 + (i % 2) * 10} textAnchor="middle" style={T(9, 700, p.label.includes('BPF') || p.label.includes('GMF') || p.label === 'VPF' ? BAD : 'var(--m-text)')}>{p.label}</text></g>)}
    {ticks.map((t, i) => <text key={t} x={sx(t)} y={y + h - 10} textAnchor={i === 4 ? 'end' : 'middle'} style={{ ...T(9, 400, MUT), ...NUM }}>{nf(t, 0)}{i === 4 ? ' ' + xLabel : ''}</text>)}
    <text x={x + 12} y={y + 34} style={T(9, 400, MUT)}>{unit}</text>
  </g>;
}

/* ---------------- fleet health ---------------- */
function FleetView({ c }) {
  const m = useMimic(); const ms = machines(c);
  const rows = ms.map(a => { const st = STANDBY.includes(a.id) ? 'off' : m.assetState(a.id); const mm = machOf(a.id, a.cls); return { a, st, mm, vel: m.read(a.id, 'vel').v, env: m.read(a.id, 'env').v }; });
  const n = k => rows.filter(r => r.st === k).length;
  const issues = rows.filter(r => r.st === 'bad' || r.st === 'warn').sort((p, q) => (p.st === 'bad' ? 0 : 1) - (q.st === 'bad' ? 0 : 1));
  const areas = c.demo.areas.filter(ar => ar.id !== 'power');
  let cy = 64;
  return <g>
    <Title x={16} y={28}>Machine health · 50 rotating machines on wireless tri-axial sensors, fault found and recommended solution</Title>
    {areas.map(ar => { const list = rows.filter(r => r.a.area.id === ar.id); const y0 = cy; const lines = Math.ceil(list.length / 9); cy += 22 + lines * 66 + 8;
      return <g key={ar.id}>
        <text x={16} y={y0 + 12} style={T(10.5, 700, MUT, { letterSpacing: '.07em' })}>{ar.name.toUpperCase()} · {list.length}</text>
        {list.map((r, i) => { const x = 12 + (i % 9) * 92; const y = y0 + 20 + Math.floor(i / 9) * 66; const col = r.st === 'off' ? 'var(--m-eq-3)' : r.st === 'good' ? 'var(--m-eq-3)' : stCol(r.st);
          return <g key={r.a.id} onClick={() => m.select(r.a.id)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width={86} height={60} rx="6" style={{ fill: r.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: col, strokeWidth: r.st === 'good' || r.st === 'off' ? 1 : 1.8 }} />
            <circle cx={x + 10} cy={y + 12} r="4" style={{ fill: r.st === 'off' ? 'var(--m-eq-3)' : stCol(r.st) }} />
            <text x={x + 18} y={y + 16} style={T(10.5, 700)}>{r.a.id}</text>
            <text x={x + 8} y={y + 34} style={{ ...T(13, 700, r.st === 'off' ? MUT : stTxt(r.st)), ...NUM }}>{r.st === 'off' ? 'standby' : nf(r.vel, 1)}<tspan style={T(8.5, 400, MUT)}>{r.st === 'off' ? '' : ' mm/s'}</tspan></text>
            <text x={x + 8} y={y + 51} style={T(8.8, r.mm.kind !== 'normal' ? 650 : 400, r.mm.kind !== 'normal' && r.st !== 'good' ? stCol(r.st) : MUT)}>{r.st === 'off' ? 'not running' : r.mm.kind !== 'normal' && r.st !== 'good' ? (TILE[r.mm.kind] || FAULTS[r.mm.kind].short) : `ISO zone ${isoZone(r.vel, velHi(c, r.a.id))}`}</text>
          </g>; })}
      </g>; })}

    <Tile x={852} y={44} w={100} h={62} label="Critical" value={n('bad')} unit="" sub="act this week" st={n('bad') ? 'bad' : 'good'} />
    <Tile x={958} y={44} w={100} h={62} label="Warning" value={n('warn')} unit="" sub="plan the job" st={n('warn') ? 'warn' : 'good'} />
    <Tile x={1064} y={44} w={100} h={62} label="Normal" value={n('good')} unit="" sub="ISO A or B" />
    <Tile x={1170} y={44} w={98} h={62} label="Standby" value={n('off')} unit="" sub="not running" />
    <Panel x={852} y={116} w={416} h={630} title="Faults found and recommended solutions" sub={`${issues.length} machines`} />
    <text x={864} y={152} style={T(9.5, 700, MUT)}>MACHINE · POINT</text><text x={1018} y={152} style={T(9.5, 700, MUT)}>FAULT FOUND</text><text x={1256} y={152} textAnchor="end" style={T(9.5, 700, MUT)}>RISK</text>
    {issues.slice(0, 11).map((r, i) => { const y = 174 + i * 51; const f = FAULTS[r.mm.kind];
      return <g key={r.a.id} onClick={() => m.select(r.a.id)} style={{ cursor: 'pointer' }}>
        <rect x={858} y={y - 14} width={404} height={46} rx="5" style={{ fill: r.st === 'bad' ? 'var(--bad-soft)' : 'transparent' }} />
        <text x={864} y={y} style={T(11, 700)}>{r.a.id}</text><text x={864} y={y + 14} style={T(9.5, 400, MUT)}>{r.mm.point}</text>
        <text x={1018} y={y} style={T(10.5, 650, stCol(r.st))}>{f.short}</text>
        <text x={1018} y={y + 14} style={T(9.5, 400, MUT)}>{f.fix.length > 30 ? f.fix.slice(0, 29) + '…' : f.fix}</text>
        <text x={1256} y={y} textAnchor="end" style={T(10, 700, stCol(r.st))}>{stName(r.st)}</text>
        <text x={1256} y={y + 14} textAnchor="end" style={{ ...T(9.5, 400, MUT), ...NUM }}>{nf(r.vel, 1)} mm/s · {nf(r.env, 1)} gE</text></g>; })}
  </g>;
}
function FleetHealth({ c }) { return <Mimic c={c} w={1280} h={760} note="velocity RMS worst axis; tile colour is the machine state from velocity, acceleration, envelope and temperature against ISO 10816 and each machine’s own baseline"><FleetView c={c} /></Mimic>; }

/* ---------------- vibration analyser ---------------- */
const PICK = ['ID-02', 'BC-02', 'CWP-03', 'BL-04', 'GB-EX1', 'BFP-02', 'CWP-01', 'FD-01'];
function AnalyserView({ c }) {
  const m = useMimic(); const [id, setId] = useState('ID-02'); const [ax0, setAx] = useState(null);
  const a = c.db.assetById[id]; const mm = machOf(id, a.cls); const ax = ax0 || mm.axis;
  const vel = m.read(id, 'vel').v ?? 2, acc = m.read(id, 'acc').v ?? 0.8, env = m.read(id, 'env').v ?? 1;
  const sp = spectrum(id, mm, vel, ax); const ev = envelope(id, mm, env); const wf = waveform(id, mm, acc * (ax === mm.axis ? 1 : 0.7));
  const f = FAULTS[mm.kind]; const evt = (c.demo.events || []).find(e => e.asset === id && e.title);
  const hi = velHi(c, id); const zone = isoZone(vel, hi); const st = m.assetState(id);
  const tagMain = mm.kind === 'bearing' || mm.kind === 'lube' ? 'env' : mm.kind === 'gear' || mm.kind === 'cavitation' ? 'acc' : 'vel';
  const hist = c.db.history(id, tagMain, c.db.anchor - 30 * 864e5, c.db.anchor, 'day').points; const hdef = c.db.tagDef(id, tagMain);
  const hmax = Math.max(hdef.hi || 0, ...hist.map(p => p.v)) * 1.1;
  const wmax = Math.max(...wf.map(p => Math.abs(p.g))) * 1.1;
  return <g>
    <Title x={16} y={28}>Vibration analyser · FFT velocity spectrum, envelope, waveform and trend, with the fault the agent names</Title>
    <text x={16} y={58} style={T(10, 700, MUT)}>MACHINE</text>
    {PICK.map((p, i) => <Btn key={p} x={78 + i * 86} y={44} w={80} h={24} label={p} on={p === id} onClick={() => { setId(p); setAx(null); m.select(p); }} />)}
    <text x={786} y={58} style={T(10, 700, MUT)}>AXIS</text>
    {['H', 'V', 'A'].map((k, i) => <Btn key={k} x={826 + i * 36} y={44} w={32} h={24} label={k} on={k === ax} onClick={() => setAx(k)} />)}
    <text x={942} y={60} style={T(10, 400, MUT)}>{a.name} · {mm.point} · {nf(mm.rpm, 0)} rpm{mm.shaftNote ? ` (${mm.shaftNote})` : ''}</text>

    <Spec x={12} y={78} w={860} h={250} sp={sp} unit="mm/s RMS" title={`FFT velocity spectrum · ${ax === 'H' ? 'horizontal' : ax === 'V' ? 'vertical' : 'axial'}`} sub={`0–${nf(sp.fmax, 0)} Hz · 1× = ${nf(sp.f1, 2)} Hz · captured ${new Date(c.db.now - 6 * 60e3).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' })} IST`} />
    <Spec x={12} y={336} w={428} h={210} sp={ev} unit="gE" title="Envelope spectrum" sub="bearing defect rates" col={mm.kind === 'bearing' ? BAD : 'var(--brand)'} />
    <Panel x={448} y={336} w={424} h={210} title="Acceleration waveform" sub="200 ms · g" />
    <line x1={488} x2={860} y1={451} y2={451} style={{ stroke: 'var(--m-eq-2)' }} />
    <path d={'M' + wf.map(p => `${(488 + p.t / 200 * 372).toFixed(1)} ${(451 - p.g / wmax * 78).toFixed(1)}`).join(' L')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 0.9 }} />
    {[0, 50, 100, 150, 200].map(t => <text key={t} x={488 + t / 200 * 372} y={540} textAnchor="middle" style={{ ...T(9, 400, MUT), ...NUM }}>{t}</text>)}
    <text x={484} y={377} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(wmax, 1)}</text><text x={484} y={530} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>−{nf(wmax, 1)}</text>
    <text x={860} y={372} textAnchor="end" style={T(9.5, 400, MUT)}>{mm.kind === 'bearing' ? 'impacts every ' + nf(1000 / (mm.bpfo * mm.rpm / 60), 0) + ' ms = BPFO' : mm.kind === 'loose' ? 'truncated on one side: the frame lifts' : mm.kind === 'cavitation' ? 'random bursts: cavitation' : ''}</text>

    <Panel x={12} y={554} w={860} h={192} title={`Trend · ${hdef.name}`} sub={`30 days · daily average · ${hdef.unit}`} />
    {hdef.hi && <g><line x1={52} x2={860} y1={730 - hdef.hi / hmax * 140} y2={730 - hdef.hi / hmax * 140} style={{ stroke: BAD, strokeDasharray: '4 3' }} /><text x={858} y={726 - hdef.hi / hmax * 140} textAnchor="end" style={T(9, 600, BAD)}>alarm {nf(hdef.hi, 1)}</text></g>}
    <polyline points={hist.map((p, i) => `${56 + i / (hist.length - 1) * 800},${730 - p.v / hmax * 140}`).join(' ')} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2 }} />
    {[0, 0.5, 1].map(t => <text key={t} x={48} y={733 - t * 140} textAnchor="end" style={{ ...T(9, 400, MUT), ...NUM }}>{nf(hmax * t, 1)}</text>)}

    <Panel x={884} y={78} w={384} h={258} title="Diagnosis" sub={evt ? `${evt.agent}` : 'Vibration Diagnostics Agent'} />
    <text x={896} y={120} style={T(19, 700, mm.kind === 'normal' || st === 'good' ? GOOD : stCol(st))}>{st === 'good' && mm.kind !== 'normal' ? 'Watch · ' + f.short : f.name}</text>
    <text x={896} y={140} style={T(10.5, 400, MUT)}>{f.sig}</text>
    {[['Velocity', 'vel'], ['Acceleration', 'acc'], ['Envelope', 'env'], ['Temperature', 'temp']].map(([l, t], i) => { const r = m.read(id, t);
      return <g key={t}><text x={896 + (i % 2) * 186} y={166 + Math.floor(i / 2) * 36} style={T(9.5, 400, MUT)}>{l}</text>
        <text x={896 + (i % 2) * 186} y={182 + Math.floor(i / 2) * 36} style={{ ...T(14, 700, stTxt(r.st)), ...NUM }}>{nf(r.v, t === 'temp' ? 0 : 2)}<tspan style={T(9.5, 400, MUT)}> {r.unit}</tspan></text></g>; })}
    <text x={896} y={250} style={T(9.5, 700, MUT)}>ISO 10816-3 ZONE · LIMIT {nf(hi, 1)} mm/s</text>
    {['A', 'B', 'C', 'D'].map((z, i) => <g key={z}><rect x={896 + i * 90} y={258} width={86} height={20} rx="3" style={{ fill: ZC[z], opacity: z === zone ? 1 : 0.25 }} /><text x={939 + i * 90} y={272} textAnchor="middle" style={T(10.5, 700, z === zone ? '#fff' : 'var(--m-text)')}>{z}</text></g>)}
    <text x={896} y={300} style={T(10, 400, MUT)}>Bearing {mm.brg} · confirm: {(f.confirm || '—').length > 40 ? f.confirm.slice(0, 39) + '…' : (f.confirm || '—')}</text>
    <text x={896} y={318} style={T(10, 650)}>Fix: {f.fix}</text>
    <Panel x={884} y={344} w={384} h={402} title="Evidence and action" sub={evt ? `${Math.round(evt.diagnosis.confidence * 100)} % confidence` : ''} />
    {evt ? <g>
      {evt.diagnosis.points.slice(0, 4).map((p, i) => <g key={i}><circle cx={898} cy={378 + i * 62} r="3" style={{ fill: 'var(--brand)' }} /><Para x={908} y={382 + i * 62} text={p} n={56} lh={13} size={10.3} max={4} /></g>)}
      <text x={896} y={636} style={T(9.5, 700, MUT)}>ACTION</text>
      <Para x={896} y={652} text={evt.diagnosis.reco} n={58} lh={13} size={10.3} max={7} />
    </g> : <Para x={896} y={384} text={mm.kind === 'normal' ? 'All three axes are normal: small 1× and 2× peaks, a low noise floor and no bearing or gear frequencies. This machine is in its baseline band for its speed and load.' : `${f.name}: ${f.sig}. ${f.confirm}. Recommended: ${f.fix}. The agent keeps watching the trend and raises an alert if it crosses the warning band.`} n={58} lh={14} size={10.8} max={12} />}
  </g>;
}
function Analyser({ c }) { return <Mimic c={c} w={1280} h={760} note="spectra and waveforms captured every 30 minutes and on alarm, 0.2 Hz–6 kHz, tri-axial; pick a machine and an axis"><AnalyserView c={c} /></Mimic>; }

/* ---------------- machine train: CW pump 3 ---------------- */
function TrainView({ c }) {
  const m = useMimic(); const vel = m.read('CWP-03', 'vel').v ?? 6.2;
  const pts = [{ k: 'Motor NDE', x: 110, h: 0.34, v: 0.3, a: 0.28 }, { k: 'Motor DE', x: 330, h: 0.74, v: 0.6, a: 1 }, { k: 'Pump DE', x: 520, h: 0.7, v: 0.55, a: 0.94 }, { k: 'Pump NDE', x: 760, h: 0.36, v: 0.3, a: 0.32 }];
  return <g>
    <Title x={16} y={28}>Machine train · CW pump 3, tri-axial readings at four bearings, ISO zones and the misalignment evidence</Title>
    <Panel x={12} y={44} w={900} h={360} title="CWP-03 · 315 kW motor, flexible coupling, double-suction pump" sub="sensors stud-mounted on each bearing housing" />
    <rect x={40} y={318} width={850} height={18} rx="3" style={{ fill: 'var(--m-eq-3)' }} /><text x={50} y={354} style={T(9.5, 400, MUT)}>common base frame · grouted</text>
    <rect x={80} y={178} width={290} height={130} rx="14" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)', strokeWidth: 1.4 }} />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1={100 + i * 22} x2={100 + i * 22} y1={186} y2={300} style={{ stroke: 'var(--m-eq-3)' }} />)}
    <text x={225} y={250} textAnchor="middle" style={T(13, 700)}>MOTOR · 315 kW · 1,480 rpm</text>
    <rect x={370} y={232} width={60} height={22} style={{ fill: 'var(--m-eq-3)' }} />
    <rect x={410} y={214} width={40} height={58} rx="4" style={{ fill: 'var(--bad-soft)', stroke: BAD, strokeWidth: 2 }} />
    <text x={430} y={206} textAnchor="middle" style={T(10, 700, BAD)}>coupling</text>
    <path d={`M412 272 L448 262`} style={{ stroke: BAD, strokeWidth: 2 }} />
    <rect x={450} y={232} width={60} height={22} style={{ fill: 'var(--m-eq-3)' }} />
    <ellipse cx={640} cy={243} rx={130} ry={80} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)', strokeWidth: 1.4 }} />
    <text x={640} y={248} textAnchor="middle" style={T(13, 700)}>PUMP · 2,400 m³/h</text>
    <rect x={610} y={128} width={60} height={36} style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} /><text x={640} y={182} textAnchor="middle" style={T(9.5, 400, MUT)}>discharge</text>
    {pts.map(p => <g key={p.k}>
      <rect x={p.x - 9} y={166} width={18} height={14} rx="2" style={{ fill: '#222' }} /><circle cx={p.x} cy={173} r="3" style={{ fill: GOOD }} />
      <g transform={`translate(${p.x - 64},${74})`}>
        <rect width={128} height={82} rx="6" style={{ fill: 'var(--bg)', stroke: p.a > 0.9 ? WARN : 'var(--m-eq-3)', strokeWidth: p.a > 0.9 ? 1.6 : 1 }} />
        <text x={8} y={16} style={T(10, 700)}>{p.k}</text>
        {[['H', p.h], ['V', p.v], ['A', p.a]].map(([ax, f], i) => { const v = vel * f; const z = isoZone(v, 7.1);
          return <g key={ax}><text x={8} y={34 + i * 16} style={T(9.5, 600, MUT)}>{ax}</text><text x={62} y={34 + i * 16} textAnchor="end" style={{ ...T(10.5, 700, z === 'C' || z === 'D' ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(v, 1)}</text>
            <rect x={70} y={25 + i * 16} width={50} height={10} rx="2" style={{ fill: ZC[z], opacity: 0.85 }} /><text x={95} y={33 + i * 16} textAnchor="middle" style={T(8.5, 700, '#fff')}>{z}</text></g>; })}
      </g></g>)}
    <text x={24} y={390} style={T(10, 400, MUT)}>mm/s RMS · H horizontal, V vertical, A axial · zone from ISO 10816-3 group 1, flexible support (C/D at 7.1 mm/s)</text>

    <Panel x={924} y={44} w={344} h={360} title="Why the agent says misalignment" />
    {[['2× / 1×', '1.6', 'above 1 = misalignment'], ['Axial / radial', '0.75 at motor DE', 'above 0.5 = misalignment'], ['Axial phase across coupling', '178°', '180° = angular'], ['Radial phase across coupling', '12°', 'near 0° = not offset'], ['Motor DE temperature', '+9 °C', 'than CWP-02 and 04'], ['Envelope', '0.9 gE', 'normal: bearings not damaged']].map(([k, v, s], i) =>
      <g key={k}><text x={936} y={84 + i * 52} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={936} y={102 + i * 52} style={{ ...T(14, 700, i < 3 ? WARN_T : 'var(--m-text)'), ...NUM }}>{v}</text><text x={1256} y={102 + i * 52} textAnchor="end" style={T(9.5, 400, MUT)}>{s}</text></g>)}

    <Panel x={12} y={414} w={590} h={190} title="Phase at 1× · the four bearings" sub="degrees · H, V and A" />
    {pts.map((p, i) => { const x = 60 + i * 140; const ph = [[30, 120, 10], [42, 132, 188], [48, 140, 8], [55, 146, 192]][i];
      return <g key={p.k}><text x={x + 40} y={450} textAnchor="middle" style={T(10, 650)}>{p.k}</text>
        {['H', 'V', 'A'].map((axn, j) => { const ang = ph[j] * Math.PI / 180; const cx = x + 40; const cy = 520;
          return j === 2 ? <g key={axn}><circle cx={cx} cy={cy} r={38} style={{ fill: 'none', stroke: 'var(--m-eq-3)' }} />
            <line x1={cx} y1={cy} x2={cx + 34 * Math.cos(ang)} y2={cy - 34 * Math.sin(ang)} style={{ stroke: WARN_T, strokeWidth: 2.4 }} />
            <text x={cx} y={cy + 56} textAnchor="middle" style={{ ...T(10, 700, WARN_T), ...NUM }}>A {ph[2]}°</text>
            <text x={cx} y={cy + 70} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>H {ph[0]}° · V {ph[1]}°</text></g> : null; })}</g>; })}
    <Panel x={614} y={414} w={654} h={190} title="Alignment job the planner booked" sub="CWP-04 takes the load" />
    {[['When', 'Next change-over · Thu 10:00, 3 h'], ['Who', 'Alignment contractor with laser system A'], ['Steps', 'Soft foot check → laser align → coupling insert check'], ['Target', 'Offset < 0.05 mm, angularity < 0.05 mm/100 mm'], ['Verify', 'Agent compares spectra 1 h after restart']].map(([k, v], i) =>
      <g key={k}><text x={626} y={450 + i * 30} style={T(9.5, 700, MUT)}>{k.toUpperCase()}</text><text x={720} y={450 + i * 30} style={T(11)}>{v}</text></g>)}
    <EventCard c={c} a="CWP-03" x={12} y={614} w={1256} h={132} n={150} />
  </g>;
}
function MachineTrain({ c }) { return <Mimic c={c} w={1280} h={760} note="four tri-axial sensors on the bearing housings; phase from simultaneous captures across the coupling"><TrainView c={c} /></Mimic>; }

/* ---------------- fault library ---------------- */
const LIB = [['unbalance', 'ID-02', 26], ['misalign', 'CWP-03', 22], ['loose', 'BL-04', 17], ['rotloose', 'CTF-02', 8], ['bearing', 'BC-02', 38], ['gear', 'GB-EX1', 9], ['cavitation', 'BFP-02', 6], ['softfoot', 'CWP-01', 11], ['lube', 'MX-02', 14], ['electrical', 'EX-02', 5]];
function LibraryView({ c }) {
  const m = useMimic();
  return <g>
    <Title x={16} y={28}>Fault signature library · what each fault looks like in the spectrum, how it is confirmed and how often it was found here</Title>
    {LIB.map(([k, id, n], i) => { const x = 12 + (i % 5) * 252; const y = 44 + Math.floor(i / 5) * 350; const f = FAULTS[k]; const a = c.db.assetById[id]; const mm = MACH[id] || machOf(id, a.cls);
      const sp = k === 'bearing' ? envelope(id, mm, 5) : spectrum(id, mm, 5, mm.axis); const st = m.assetState(id);
      const vmax = Math.max(...sp.bins.map(b => b.v)) * 1.15; const sx = fq => x + 14 + fq / sp.fmax * 218; const sy = v => y + 184 - v / vmax * 110;
      return <g key={k} onClick={() => m.select(id)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={244} height={340} rx="8" style={{ fill: 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 1.6 }} />
        <text x={x + 12} y={y + 22} style={T(13, 700)}>{f.name}</text>
        <text x={x + 12} y={y + 40} style={T(9.5, 400, MUT)}>{k === 'bearing' ? 'envelope spectrum, gE' : 'velocity spectrum, mm/s'}</text>
        <rect x={x + 10} y={y + 52} width={224} height={142} rx="4" style={{ fill: 'var(--m-eq-2)' }} />
        <path d={'M' + sp.bins.map(b => `${sx(b.f).toFixed(1)} ${sy(b.v).toFixed(1)}`).join(' L')} style={{ fill: 'none', stroke: k === 'bearing' || k === 'gear' ? BAD : 'var(--brand)', strokeWidth: 1.1 }} />
        {sp.peaks.filter(p => p.label).slice(0, 5).map((p, j) => <text key={j} x={sx(p.f)} y={sy(p.v) - 4} textAnchor="middle" style={T(8.5, 700)}>{p.label}</text>)}
        <text x={x + 12} y={y + 214} style={T(9.5, 700, MUT)}>SIGNATURE</text>
        <Para x={x + 12} y={y + 230} text={f.sig} n={38} lh={13} size={10.3} max={2} />
        <text x={x + 12} y={y + 266} style={T(9.5, 700, MUT)}>CONFIRM</text>
        <Para x={x + 12} y={y + 282} text={f.confirm} n={38} lh={13} size={10} max={2} />
        <line x1={x + 12} x2={x + 232} y1={y + 306} y2={y + 306} style={{ stroke: 'var(--m-eq-2)' }} />
        <text x={x + 12} y={y + 326} style={T(10, 400, MUT)}>found <tspan style={{ ...T(13, 700, 'var(--m-text)'), ...NUM }}>{n}</tspan> times · 12 months</text>
        <text x={x + 232} y={y + 326} textAnchor="end" style={T(10, 700, st === 'good' ? MUT : stCol(st))}>{id}{st !== 'good' ? ' now' : ''}</text>
      </g>; })}
  </g>;
}
function FaultLibrary({ c }) { return <Mimic c={c} w={1280} h={760} note="signatures used by the diagnosis agent; each card shows the machine in this plant where the fault was found most recently"><LibraryView c={c} /></Mimic>; }

/* ---------------- sensor network and platform ---------------- */
const ROUTERS = [['Boiler house', 'RT-01', 16, -58, 99.6], ['Boiler house', 'RT-02', 10, -63, 99.1], ['Utilities', 'RT-03', 18, -61, 99.4], ['Utilities', 'RT-04', 16, -66, 98.2], ['Process', 'RT-05', 14, -59, 99.7], ['Process', 'RT-06', 10, -71, 96.4], ['ETP', 'RT-07', 6, -64, 99.0], ['Material handling', 'RT-08', 8, -68, 97.8]];
function NetworkView({ c }) {
  return <g>
    <Title x={16} y={28}>Sensor network and platform · 98 sensors, 8 Wi-Fi routers, 4G to the I/O Sense platform and what it does with the data</Title>
    <Panel x={12} y={44} w={1256} h={300} title="From the machine to a maintenance decision" />
    {[['Rotating machines', '50 machines', 'pumps, fans, blowers, compressors, gearboxes, conveyors, mixers, extruders, crushers'], ['Tri-axial sensors', '98 sensors', 'velocity, acceleration, FFT, temperature, noise · 0.2 Hz–6 kHz · IP67'], ['Wi-Fi routers', '8 routers', 'one router per group of sensors, up to 80 m'], ['4G uplink', '2 gateways', 'store-and-forward, 30-day buffer'], ['I/O Sense platform', 'analytics · automation · AI', 'data quality, FFT, ML anomaly, remaining life']].map(([t, n, d], i) => { const x = 28 + i * 248;
      return <g key={t}><rect x={x} y={78} width={220} height={130} rx="8" style={{ fill: i === 4 ? 'var(--brand)' : 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} />
        <text x={x + 14} y={102} style={T(12.5, 700, i === 4 ? '#fff' : 'var(--m-text)')}>{t}</text>
        <text x={x + 14} y={124} style={T(15, 700, i === 4 ? '#fff' : 'var(--brand)')}>{n}</text>
        <Para x={x + 14} y={146} text={d} n={32} lh={13} size={10} max={4} fill={i === 4 ? '#fff' : 'var(--m-text)'} />
        {i < 4 && <path d={`M${x + 222} 143 h22 l-6 -5 m6 5 l-6 5`} style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 2 }} />}</g>; })}
    {[['Data quality validation', 'Every reading checked before it is analysed: flat lines, spikes, clipping, loose mounting.'], ['FFT algorithms', 'Each signal broken into its frequencies; faults leave recognisable peaks.'], ['ML anomaly detection', 'Learns each machine’s normal and flags a drift before an ISO limit.'], ['Remaining useful life', 'Days left for bearings and gears, so work fits the production plan.']].map(([t, d], i) =>
      <g key={t}><rect x={28 + i * 310} y={224} width={296} height={104} rx="8" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
        <text x={42 + i * 310} y={248} style={T(11.5, 700)}>{t}</text><Para x={42 + i * 310} y={268} text={d} n={44} lh={13.5} size={10.3} max={4} /></g>)}

    <Panel x={12} y={354} w={760} h={392} title="Routers" sub="signal, sensors and data received in the last 24 h" />
    <text x={24} y={392} style={T(9.5, 700, MUT)}>AREA</text><text x={200} y={392} style={T(9.5, 700, MUT)}>ROUTER</text><text x={330} y={392} textAnchor="end" style={T(9.5, 700, MUT)}>SENSORS</text><text x={460} y={392} textAnchor="end" style={T(9.5, 700, MUT)}>WORST RSSI</text><text x={756} y={392} textAnchor="end" style={T(9.5, 700, MUT)}>DATA RECEIVED</text>
    {ROUTERS.map(([ar, id, n, rssi, q], i) => { const y = 418 + i * 38; const bad = q < 97;
      return <g key={id}><text x={24} y={y} style={T(11)}>{ar}</text><text x={200} y={y} style={{ ...T(11, 700), ...MONO }}>{id}</text>
        <text x={330} y={y} textAnchor="end" style={{ ...T(11), ...NUM }}>{n}</text><text x={460} y={y} textAnchor="end" style={{ ...T(11, 650, rssi < -70 ? WARN_T : 'var(--m-text)'), ...NUM }}>{rssi} dBm</text>
        <HBar x={490} y={y - 8} w={200} h={8} f={(q - 90) / 10} col={bad ? WARN : GOOD} /><text x={756} y={y} textAnchor="end" style={{ ...T(11, 700, bad ? WARN_T : 'var(--m-text)'), ...NUM }}>{nf(q, 1)} %</text></g>; })}
    <text x={24} y={734} style={T(10, 400, MUT)}>RT-06 near the extruders: two sensors behind the gearbox guards; a repeater is planned.</text>

    <Panel x={784} y={354} w={484} h={392} title="Sensor health" sub="98 sensors" />
    {[['Online, data good', '94', GOOD], ['Weak signal (below −70 dBm)', '2', WARN_T], ['Mounting suspect (resonance in spectrum)', '1', WARN_T], ['Offline (machine isolated for overhaul)', '1', MUT]].map(([k, v, col], i) =>
      <g key={k}><text x={796} y={394 + i * 34} style={T(11)}>{k}</text><text x={1256} y={394 + i * 34} textAnchor="end" style={{ ...T(15, 700, col), ...NUM }}>{v}</text></g>)}
    <line x1={796} x2={1256} y1={524} y2={524} style={{ stroke: 'var(--m-eq-2)' }} />
    {[['Readings today', '7.06 lakh'], ['Spectra and waveforms today', '9,410'], ['Alerts held for bad data', '3 this week'], ['Median time, capture to alert', '2 min 40 s'], ['Sensor', 'IP67 · 78 g · −40 to +100 °C · 24 V DC'], ['Link', 'Wi-Fi up to 80 m · Bluetooth · RS-485']].map(([k, v], i) =>
      <g key={k}><text x={796} y={550 + i * 30} style={T(10, 400, MUT)}>{k}</text><text x={1256} y={550 + i * 30} textAnchor="end" style={{ ...T(11, 650), ...NUM }}>{v}</text></g>)}
  </g>;
}
function SensorNetwork({ c }) { return <Mimic c={c} w={1280} h={760} note="router and sensor status from the I/O Sense device manager"><NetworkView c={c} /></Mimic>; }

/* ---------------- boards ---------------- */
const boards = makeBoards({
  'reliability-board': now => ({
    tiles: [{ label: 'Machines monitored', value: '50', unit: '', sub: '98 sensors · 16 critical A machines' }, { label: 'Open faults', value: '10', unit: '', sub: '2 critical, 8 warning', st: 'warn' }, { label: 'Failures caught before breakdown', value: '81', unit: '%', sub: 'was 22 % · target 90 %' }, { label: 'Unplanned downtime', value: '31', unit: 'h/month', sub: 'was 64 h' }, { label: 'Saved this year', value: '2.6', unit: '₹ crore', sub: 'breakdowns avoided, spares, energy' }],
    main: { title: 'Faults found and breakdowns', sub: 'count per month · 12 months', legend: [['Faults found early', 'main'], ['Breakdowns', 'bad']], kind: 'chart', data: months(now, { f: { base: 9, drift: 9, noise: 1.2, dec: 0 }, b: { base: 6.5, drift: -5, noise: 0.6, dec: 0, min: 0 } }, 'flt'), unit: '', dec: 0, series: [{ key: 'f', name: 'Faults found early', color: 'main' }, { key: 'b', name: 'Breakdowns', color: 'bad' }] },
    finding: { agent: 'Reliability Engineer Agent', lines: ['Faults are now found 3–6 weeks before failure on most machines; breakdowns fell from 6–7 a month to 1–2.', 'Bearings remain the largest cause. Four of the last six bearing faults were on conveyor and fan gearboxes with long grease intervals: shorten them.'], facts: [['Bearing faults, 12 months', '38'], ['Repeat faults', 'BL-04 base, CWP-03 coupling'], ['Mean warning time', '24 days']] },
    rows: [[
      { title: 'Faults by type', sub: '12 months', kind: 'rows', data: cats(['Bearing defects', 'Unbalance', 'Misalignment', 'Structural looseness', 'Lubrication', 'Soft foot', 'Gear wear', 'Belt and pulley', 'Cavitation'], [38, 26, 22, 17, 14, 11, 9, 7, 6]), unit: 'faults' },
      { title: 'Bad actors', sub: 'faults · 12 months', kind: 'rows', data: cats(['BL-04', 'CWP-03', 'BC-02', 'ID-02', 'CTF-02', 'MX-02', 'HM-01'], [7, 6, 5, 5, 4, 4, 4]), unit: 'faults' },
      { title: 'Warning time before failure', sub: 'days · by fault', kind: 'chart', data: cats(['Bearing', 'Unbalance', 'Misalign.', 'Looseness', 'Gear'], [26, 18, 21, 14, 48]), unit: 'days', dec: 0 }]],
  }),
  'iso-severity': now => ({
    tiles: [{ label: 'Zone A', value: '29', unit: 'machines', sub: 'new machine condition' }, { label: 'Zone B', value: '15', unit: 'machines', sub: 'fine for long running' }, { label: 'Zone C', value: '5', unit: 'machines', sub: 'plan a job', st: 'warn' }, { label: 'Zone D', value: '1', unit: 'machine', sub: 'ID-02 · act now', st: 'bad' }, { label: 'In zone A or B', value: '88', unit: '%', sub: 'target 94 %' }],
    main: { title: 'Velocity of the machines with open faults', sub: 'mm/s RMS · 14 days', legend: [['ID-02', 'bad', 1], ['CWP-03', 'warn', 1], ['BL-04', 'main', 1], ['CTF-02', 'soft', 1]], kind: 'trend', hours: false, data: days(now, 14, { a: { base: 2.9, ramp: [0.62, 5.5], noise: 0.15, dec: 1 }, b: { base: 2.2, ramp: [0.3, 4.0], noise: 0.12, dec: 1 }, c: { base: 2.6, ramp: [0.78, 3.7], noise: 0.15, dec: 1 }, d: { base: 3.1, ramp: [0.2, 3.3], noise: 0.15, dec: 1 } }, 'iso'), unit: 'mm/s', series: [{ key: 'a', name: 'ID-02', color: 'bad' }, { key: 'b', name: 'CWP-03', color: 'warn' }, { key: 'c', name: 'BL-04', color: 'main' }, { key: 'd', name: 'CTF-02', color: 'soft' }], refs: [{ y: 7.1, label: 'C/D 7.1', color: 'bad' }, { y: 4.5, label: 'B/C 4.5', color: 'warn' }] },
    finding: { agent: 'Vibration Diagnostics Agent', lines: ['ID-02 crossed into zone D two days ago: unbalance from ash on the impeller. Three more machines are rising through zone C.', 'Wash and balance ID-02 first; align CWP-03 and tighten the BL-04 base this week.'], facts: [['Zone D', 'ID-02 · 8.4 mm/s'], ['Fastest riser', 'ID-02, +1.1 mm/s a day'], ['Next to cross C', 'CTF-02 in about 9 days']] },
    rows: [[
      { title: 'Machines by zone and area', sub: 'count', kind: 'table', head: ['Area', 'A', 'B', 'C', 'D'], rows: [['Boiler house', '3', '2', '0', '1'], ['Utilities', '9', '5', '2', '0'], ['Process', '8', '3', '2', '0'], ['ETP', '3', '1', '0', '0'], ['Material handling', '6', '4', '1', '0']] },
      { title: 'Velocity by machine class', sub: 'mm/s · median now', kind: 'chart', data: cats(['Fans', 'Pumps', 'Blowers', 'Compr.', 'Gearbox', 'Conveyor', 'Crusher'], [3.4, 2.6, 3.6, 2.2, 2.1, 2.4, 3.8]), unit: 'mm/s' },
      { title: 'Envelope on bearings', sub: 'gE · top 6 now', kind: 'rows', data: cats(['BC-02', 'MX-02', 'GB-EX1', 'BFP-02', 'HM-01', 'CR-01'], [6.8, 3.4, 1.5, 1.3, 1.2, 1.1]).map(d => ({ ...d, st: d.v > 4 ? 'bad' : d.v > 3 ? 'warn' : undefined })), colorBy: true, unit: 'gE', dec: 1 }]],
  }),
  'pdm-actions': now => ({
    tiles: [{ label: 'Open PdM actions', value: '12', unit: '', sub: '2 critical' }, { label: 'Closed on time', value: '84', unit: '%', sub: 'target 92 %' }, { label: 'Verified after repair', value: '27', unit: 'of 29', sub: 'spectra back to baseline' }, { label: 'Spares reserved', value: '6', unit: 'lines', sub: 'bearings, insert, pinion' }, { label: 'Manual route hours saved', value: '220', unit: 'h/month', sub: 'two technicians freed' }],
    main: { title: 'Actions opened and closed', sub: 'per week · 12 weeks', legend: [['Opened', 'soft'], ['Closed', 'main']], kind: 'chart', data: cats(Array.from({ length: 12 }, (_, i) => `W${i + 1}`), { o: [5, 7, 6, 4, 8, 6, 5, 7, 6, 5, 7, 6], c: [4, 6, 6, 5, 6, 7, 5, 6, 7, 5, 6, 5] }), unit: '', dec: 0, series: [{ key: 'o', name: 'Opened', color: 'soft' }, { key: 'c', name: 'Closed', color: 'main' }] },
    finding: { agent: 'Maintenance Planner', lines: ['Two critical jobs this week: BC-02 bearing change on Sunday and the ID-02 wash at the next load reduction. Both have spares and permits ready.', 'CWP-03 alignment is booked for Thursday with CWP-04 on standby.'], facts: [['This week', '5 jobs, 21 h'], ['Waiting for spares', 'GB-EX1 pinion (12 weeks)'], ['Overdue', 'BL-04 re-grout (needs shutdown)']] },
    rows: [[
      { title: 'Open actions', sub: 'by priority', kind: 'table', head: ['Machine', 'Fault', 'Action', 'When', 'Status'], rows: [['BC-02', 'Bearing outer race', 'Change 22320 E', 'Sun', 'Spare reserved'], ['ID-02', 'Unbalance', 'Wash and trim balance', 'Load cut', 'Approved'], ['CWP-03', 'Misalignment', 'Laser align', 'Thu', 'Booked'], ['BL-04', 'Looseness', 'Torque bolts, re-grout', 'Now / shutdown', 'In progress'], ['BFP-02', 'Cavitation', 'Deaerator level, min-flow valve', 'Today', 'Open'], ['GB-EX1', 'Gear wear', 'Inspect pinion, change oil', 'Die change', 'Pinion ordered']] }],
      [{ title: 'Repair verified by the spectra', sub: 'velocity before and after · last 8 jobs', kind: 'chart', data: cats(['CTF-01', 'FD-01', 'CWP-02', 'AB-01', 'BC-04', 'MX-01', 'HM-01', 'BL-02'], { b: [7.4, 6.8, 6.1, 5.9, 5.2, 4.8, 9.6, 6.6], a: [2.6, 2.4, 2.1, 2.3, 1.9, 1.7, 3.4, 2.5] }), unit: 'mm/s', series: [{ key: 'b', name: 'Before', color: 'warn' }, { key: 'a', name: 'After', color: 'good' }] },
       { title: 'Savings by source', sub: '₹ lakh · this year', kind: 'rows', data: cats(['Breakdowns avoided', 'Production loss avoided', 'Spares planned, not air-freighted', 'Energy from alignment and balancing', 'Manual routes'], [112, 96, 24, 18, 14]), unit: '₹ lakh' }]],
  }),
});

export default { 'fleet-health': FleetHealth, analyser: Analyser, 'machine-train': MachineTrain, 'fault-library': FaultLibrary, 'sensor-network': SensorNetwork, ...boards };
