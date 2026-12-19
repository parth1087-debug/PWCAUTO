/* Soot blower automation (Vindhya CPP, Unit 1, 330 t/h PF boiler): one board with five tabs.
   Live: the boiler with its 28 blowers, the running blower, the permissives and the sequence of this batch.
   Sections: cleanliness of each heat-transfer section over 3 days, fouling rate and the next blow.
   Blowers: health of each blower (travel time, motor current, poppet valve) and the faults found.
   Savings: on-need blowing against the 8-hour timer. How it works: the loop from the DCS to the blower panel.
   Mode "closed loop with approval": the shift in-charge approves each batch, then the agent starts the blowers one by one.
   All values are demo values; live tags come from the plant model in shared/demos/power.js. */
import React, { useEffect, useState } from 'react';
import { Mimic, Val, Title, Zone, useMimic } from './kit.jsx';
import { SECT, advice, ADV_TXT, BoilerSection } from './power-ops.jsx';
import { Tabs as UiTabs } from '../components/ui.jsx';
import { useApp } from '../App.jsx';
import { Board, Card, Tag, Stats, Grid, Bar, Chart, Finding, nf } from './prince-ui.jsx';

const BRAND = 'var(--brand)', WARN = '#e8a317', BAD = 'var(--bad)', GOOD = 'var(--good)', MUT = 'var(--m-muted)';
const T = (size, weight, fill = 'var(--m-text)', extra) => ({ fontSize: size, fontWeight: weight, fill, ...extra });
const two = n => String(n).padStart(2, '0');
const rnd = seed => { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; };

/* ---------------- the 28 blowers ---------------- */
const IDS = { 'WW-01': Array.from({ length: 12 }, (_, i) => `IR-${two(i + 1)}`), 'SH-01': ['L-01', 'L-02', 'L-03', 'L-04', 'L-05', 'L-06'], 'RH-01': ['L-07', 'L-08', 'L-09', 'L-10'], 'ECO-01': ['L-11', 'L-12', 'L-13', 'L-14'], 'APH-01': ['AB-1', 'AB-2'] };
/* Seconds for one blower: IR rotates in place, LRSB travels in and out, APH blower sweeps the rotor. */
const RUN_S = { 'WW-01': 90, 'SH-01': 250, 'RH-01': 250, 'ECO-01': 250, 'APH-01': 600 };
/* Centre of each blower in the boiler drawing of power-ops.jsx (for the ring on the running blower). */
const POS = {};
[252, 276, 300, 324, 348, 372].forEach((y, i) => { POS[`IR-${two(i * 2 + 1)}`] = [74, y]; POS[`IR-${two(i * 2 + 2)}`] = [248, y + 12]; });
[120, 160, 200].forEach((y, i) => { POS[`L-0${i + 1}`] = [70, y]; });
[269, 291, 313].forEach((x, i) => { POS[`L-0${i + 4}`] = [x, 66]; });
[140, 175, 210, 245].forEach((y, i) => { POS[`L-${two(i + 7)}`] = [473, y]; });
[350, 385, 420, 455].forEach((y, i) => { POS[`L-${i + 11}`] = [473, y]; });
POS['AB-1'] = [577, 470]; POS['AB-2'] = [577, 540];

/* Blower health: three blowers have a fault the agent found from the drive and steam signals. */
const FAULT = {
  'L-05': { st: 'bad', what: 'Travel time 312 s, normal 248 s', cause: 'Carriage rack and pinion wear on the platen SH lance. Motor current rises at 1.8 m of travel.', fix: 'Grease and check the rack. Change the pinion at the next shutdown.' },
  'IR-07': { st: 'warn', what: 'Retract limit switch late twice', cause: 'Limit switch IR-07 sticks. The lance is home, but the panel waits 40 s for the signal.', fix: 'Change limit switch IR-07. The agent skips IR-07 until it is fixed.' },
  'AB-2': { st: 'warn', what: 'Poppet valve passes when closed', cause: 'Steam at 3.1 bar after AB-2 with the poppet valve shut. About 0.4 t/h of steam is lost and the APH baskets erode.', fix: 'Lap the poppet valve seat of AB-2. Isolate the manual valve until then.' },
};
const blowers = () => SECT.flatMap(s => IDS[s.a].map((id, k) => {
  const r = rnd(id), f = FAULT[id], lr = s.a === 'WW-01' ? 'IR' : s.a === 'APH-01' ? 'APH' : 'LRSB';
  const travelN = lr === 'LRSB' ? 248 : lr === 'IR' ? 86 : 590, ampN = lr === 'LRSB' ? 6.2 : lr === 'IR' ? 2.4 : 4.8;
  return { id, a: s.a, sec: s.name, kind: s.kind, lr,
    last: Math.round((s.a === 'WW-01' ? 9 : s.a === 'APH-01' ? 3 : 14) + k * 0.4 + r() * 3), runs: Math.round((s.a === 'APH-01' ? 15 : s.a === 'WW-01' ? 5 : 8) + r() * 3),
    travel: id === 'L-05' ? 312 : Math.round(travelN * (0.97 + r() * 0.06)), travelN,
    amp: id === 'L-05' ? 7.9 : Math.round(ampN * (0.95 + r() * 0.08) * 10) / 10, ampN,
    poppet: id === 'AB-2' ? 3.1 : 0, health: f ? (f.st === 'bad' ? 46 : 71) : Math.round(86 + r() * 12), st: f ? f.st : 'good' };
}));

/* ---------------- the live batch ---------------- */
/** Sections to blow in this batch, worst first; APH after the economiser so it catches the ash that falls. */
function batchOf(m) {
  const rd = (a, t) => m.read(a, t).v ?? 0;
  const adv = {}; SECT.forEach(s => { adv[s.a] = advice(m, s); });
  const margin = s => (s.a === 'APH-01' ? -(rd('APH-01', 'gas_out') - s.trig) / 2 : rd(s.a, 'cf') - s.trig);
  const pick = k => SECT.filter(s => adv[s.a] === k && s.a !== 'APH-01').sort((p, q) => margin(p) - margin(q)).concat(SECT.filter(s => s.a === 'APH-01' && adv[s.a] === k));
  return { adv, seq: [...pick('now'), ...pick('soon')], hold: SECT.filter(s => adv[s.a] === 'none') };
}
/** Clock of the demo batch: one step every 3 s, so the sequence moves while the board is open. */
function useSec() { const [n, set] = useState(0); useEffect(() => { const id = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(id); }, []); return n; }

function LiveBody({ mode, setMode, paused, setPaused }) {
  const m = useMimic(), app = useApp(), sec = useSec(); const rd = (a, t) => m.read(a, t).v ?? 0;
  const { adv, seq, hold } = batchOf(m);
  const list = seq.flatMap(s => IDS[s.a].filter(id => id !== 'IR-07').map(id => ({ id, s })));
  const STEP = 3, n = list.length, pos = paused || mode === 'advisory' ? 2 : Math.floor(sec / STEP) % (n + 3), run = n && pos < n ? list[pos] : null, prog = paused ? 0.45 : (sec % STEP) / STEP;
  const done = id => list.findIndex(x => x.id === id) < Math.min(pos, n);
  const state = id => (FAULT[id] && id === 'IR-07' ? 'skip' : run && run.id === id ? 'run' : done(id) ? 'done' : 'queued');
  const load = rd('TG-01', 'load'), drum = rd('BLR-01', 'ms_press') + 4.5, idm = 95 - rd('ID-A', 'igv');
  const perm = [
    ['Unit load above 60 MW', `${nf(load, 1)} MW`, load > 60],
    ['Drum pressure above 110 bar', `${nf(drum, 1)} bar`, drum > 110],
    ['Blowing steam header 14–18 bar', `${nf(16.2 + Math.sin(sec / 7) * 0.3, 1)} bar`, true],
    ['Header drain above 250 °C (no water)', `${nf(266 + Math.sin(sec / 9) * 2, 0)} °C`, true],
    ['ID fan margin above 8 %', `${nf(idm, 0)} %`, idm > 8],
    ['All other lances home', run ? `${run.id} out` : 'all home', true]];
  const ok = perm.every(p => p[2]);
  const steamNow = run ? (run.s.a === 'WW-01' ? 3.2 : run.s.a === 'APH-01' ? 4.0 : 10.8) : 0;
  const auto = mode === 'auto';
  const status = !n ? 'Idle · all sections above trigger' : mode === 'advisory' ? 'Advisory · the operator starts each group' : paused ? 'Paused by the shift in-charge' : run ? `Running · step ${pos + 1} of ${n}` : 'Batch done · lances home';
  const RX = 620;
  return <>
    <Title x={24} y={28}>Soot blower automation · Unit 1 boiler</Title>
    <BoilerSection adv={adv} on={load > 20} />
    {run && POS[run.id] && <g pointerEvents="none"><circle cx={POS[run.id][0]} cy={POS[run.id][1]} r={14} style={{ fill: 'none', stroke: BRAND, strokeWidth: 2.5 }}>
      <animate attributeName="r" values="11;19;11" dur="1.4s" repeatCount="indefinite" /><animate attributeName="opacity" values="1;.35;1" dur="1.4s" repeatCount="indefinite" /></circle>
      <rect x={POS[run.id][0] - 30} y={POS[run.id][1] - 34} width={60} height={16} rx={3} style={{ fill: BRAND }} />
      <text x={POS[run.id][0]} y={POS[run.id][1] - 22} textAnchor="middle" style={{ ...T(9.5, 700, '#fff'), fontFamily: 'var(--mono)' }}>{run.id}</text></g>}
    <Val a="FUR-01" t="fegt" x={24} y={662} w={108} label="Furnace exit gas" />
    <Val a="ATT-01" t="sh_spray" x={140} y={662} w={100} label="SH spray" />
    <Val a="BLR-01" t="eff" x={248} y={662} w={100} label="Boiler efficiency" />
    <Val a="ECO-01" t="gas_out" x={356} y={662} w={100} label="ECO gas out" />
    <Val a="APH-01" t="gas_out" x={464} y={652} w={132} big label="APH gas exit (corr.)" />

    {/* mode and the running blower */}
    <Zone x={RX} y={40} w={640} h={168} label="Mode and running blower" />
    {[['advisory', 'Advisory'], ['auto', 'Closed loop with approval']].map(([k, l], i) => { const x = RX + 14 + i * 104, w = i ? 170 : 96, on = mode === k; return <g key={k} style={{ cursor: 'pointer' }} onClick={() => { setMode(k); app.toast && app.toast(k === 'auto' ? 'Closed loop: the agent starts each approved batch. The operator can stop it at any time.' : 'Advisory: the agent advises, the operator starts each group.'); }}>
      <rect x={i ? RX + 114 : x} y={70} width={w} height={26} rx={5} style={{ fill: on ? BRAND : 'var(--bg)', stroke: on ? BRAND : 'var(--m-eq-3)' }} />
      <text x={(i ? RX + 114 : x) + w / 2} y={87} textAnchor="middle" style={T(11, 600, on ? '#fff' : 'var(--m-text)')}>{l}</text></g>; })}
    <text x={RX + 300} y={87} style={T(11, 600, paused ? WARN : n ? BRAND : MUT)}>{status}</text>
    <text x={RX + 14} y={124} style={T(10, 400, MUT)}>Blower now</text>
    <text x={RX + 14} y={148} style={{ ...T(20, 700), fontFamily: 'var(--mono)' }}>{run && auto ? run.id : '—'}</text>
    <text x={RX + 14} y={166} style={T(10, 400, MUT)}>{run && auto ? `${run.s.name} · ${run.s.kind}` : 'no blower out'}</text>
    <text x={RX + 190} y={124} style={T(10, 400, MUT)}>Lance travel</text>
    <rect x={RX + 190} y={134} width={220} height={12} rx={3} style={{ fill: 'var(--m-eq)', stroke: 'var(--m-eq-3)' }} />
    {run && auto && <rect x={RX + 190} y={134} width={220 * (prog < 0.5 ? prog * 2 : 2 - prog * 2) + 2} height={12} rx={3} style={{ fill: BRAND }} />}
    <text x={RX + 190} y={166} style={T(10, 400, MUT)}>{run && auto ? `${prog < 0.5 ? 'going in' : 'coming out'} · ${RUN_S[run.s.a]} s a blower` : 'lance home'}</text>
    <text x={RX + 440} y={124} style={T(10, 400, MUT)}>Blowing steam</text>
    <text x={RX + 440} y={148} style={{ ...T(18, 700), fontVariantNumeric: 'tabular-nums' }}>{nf(auto ? steamNow : 0, 1)} <tspan style={T(11, 500, MUT)}>t/h</tspan></text>
    <text x={RX + 440} y={166} style={T(10, 400, MUT)}>from the PRDS at 16 bar</text>
    <text x={RX + 14} y={196} style={T(10, 400, MUT)}>Batch: {seq.length ? seq.map(s => s.name.toLowerCase()).join(' → ') : 'none'} · {n} blowers · IR-07 skipped (limit switch fault)</text>

    {/* permissives */}
    <Zone x={RX} y={220} w={300} h={206} label="Permissives · checked before each blower" />
    {perm.map(([l, v, g], i) => <g key={l}>
      <circle cx={RX + 22} cy={256 + i * 27} r={7} style={{ fill: g ? GOOD : BAD }} />
      <path d={`M${RX + 18.5} ${256 + i * 27} l2.5 2.5 l4.5 -5`} style={{ stroke: '#fff', strokeWidth: 1.6, fill: 'none' }} />
      <text x={RX + 36} y={260 + i * 27} style={T(10.5, 500)}>{l}</text>
      <text x={RX + 288} y={260 + i * 27} textAnchor="end" style={{ ...T(10.5, 650), fontVariantNumeric: 'tabular-nums' }}>{v}</text></g>)}
    <text x={RX + 14} y={416} style={T(10.5, 650, ok ? GOOD : BAD)}>{ok ? 'All permissives OK · the next blower can start' : 'A permissive is not met · the sequence waits'}</text>

    {/* the batch, blower by blower */}
    <Zone x={RX + 312} y={220} w={328} h={340} label="This batch · blower by blower" />
    {seq.map((s, i) => { const y = 252 + i * 56, ids = IDS[s.a]; return <g key={s.a}>
      <text x={RX + 326} y={y} style={T(11, 650)}>{i + 1}. {s.name} <tspan style={T(10, 400, adv[s.a] === 'now' ? BRAND : '#b7791f')}>· {ADV_TXT[adv[s.a]].toLowerCase()}</tspan></text>
      {ids.map((id, k) => { const st = auto ? state(id) : id === 'IR-07' ? 'skip' : 'queued', x = RX + 326 + (k % 6) * 50, yy = y + 8 + Math.floor(k / 6) * 20;
        const fill = st === 'run' ? BRAND : st === 'done' ? 'var(--good-soft)' : st === 'skip' ? 'var(--bad-soft)' : 'var(--bg)', stroke = st === 'run' ? BRAND : st === 'done' ? GOOD : st === 'skip' ? BAD : 'var(--m-eq-3)';
        return <g key={id}><rect x={x} y={yy} width={46} height={16} rx={3} style={{ fill, stroke }} /><title>{`${id} · ${st === 'run' ? 'running' : st === 'done' ? 'done' : st === 'skip' ? 'skipped: fault' : 'queued'}`}</title>
          <text x={x + 23} y={yy + 11.5} textAnchor="middle" style={{ ...T(9, 600, st === 'run' ? '#fff' : st === 'skip' ? BAD : 'var(--m-text)'), fontFamily: 'var(--mono)', textDecoration: st === 'skip' ? 'line-through' : undefined }}>{id}</text></g>; })}
    </g>; })}
    {!seq.length && <text x={RX + 326} y={256} style={T(10.5, 400, MUT)}>No section is near its trigger. No steam is spent.</text>}
    {hold.length > 0 && <text x={RX + 326} y={548} style={T(10, 400, MUT)}>Hold: {hold.map(s => s.name.toLowerCase()).join(', ')} · clean</text>}

    {/* last actions */}
    <Zone x={RX} y={438} w={300} h={122} label="Last actions" />
    {(() => { const now = Date.now(), hm = mins => new Date(now - mins * 60e3).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
      const dn = auto ? list.slice(0, Math.min(pos, n)).reverse().slice(0, 2) : [], first = seq[0];
      return [...dn.map((x, k) => [hm(1 + k * 4), `${x.id} home · ${RUN_S[x.s.a] + (x.id.charCodeAt(x.id.length - 1) % 5)} s · ${x.s.a === 'APH-01' ? 'gas ΔP −3 mmWC' : `CF +${(1.8 + (k * 0.3)).toFixed(1)} %`}`]),
        [hm(1 + dn.length * 4 + 6), 'Batch approved · R. Mehta, shift in-charge'], [hm(2 + dn.length * 4 + 6), first ? `Agent: ${first.name} below trigger` : 'Agent: all sections clean']].slice(0, 4); })().map(([t, x], i) =>
      <text key={i} x={RX + 14} y={468 + i * 22} style={T(10.5, 400)}><tspan style={{ ...T(10, 600, MUT), fontFamily: 'var(--mono)' }}>{t}</tspan>  {x}</text>)}

    {/* operator buttons */}
    {[['Pause sequence', () => { setPaused(true); app.toast && app.toast('Sequence paused. The running lance goes home first.'); }, !paused && auto],
      ['Resume', () => { setPaused(false); app.toast && app.toast('Sequence resumed from the next blower.'); }, paused && auto],
      ['Approve next batch', () => app.toast && app.toast('Next batch approved with your name. The agent starts it when the permissives are OK.'), true]].filter(b => b[2]).map(([l, f], i) =>
      <g key={l} role="button" style={{ cursor: 'pointer' }} onClick={f}><rect x={RX + 312 + i * 168} y={576} width={156} height={30} rx={5} style={{ fill: i ? BRAND : 'var(--bg)', stroke: i ? BRAND : 'var(--m-eq-3)' }} />
        <text x={RX + 390 + i * 168} y={595} textAnchor="middle" style={T(11.5, 600, i ? '#fff' : 'var(--m-text)')}>{l}</text></g>)}
    <text x={RX + 312} y={630} style={T(10, 400, MUT)}>The agent never blows two sections at once, and stops on any permissive.</text>
    <text x={RX + 312} y={646} style={T(10, 400, MUT)}>The DCS interlocks stay in charge. The operator can stop it at any time.</text>
  </>;
}

/* ---------------- Sections tab ---------------- */
/** 72 hours of cleanliness: a saw tooth that falls at the fouling rate and jumps back after each blow. */
function cfRun(s, now, onNeed) {
  const rate = { 'WW-01': 0.32, 'SH-01': 0.42, 'RH-01': 0.3, 'ECO-01': 0.36 }[s.a], top = s.trig + 12;
  let cf = top - rate * 10; const out = [];
  for (let h = 71; h >= 0; h--) {
    const t = now - h * 3600e3; cf -= rate;
    const blow = onNeed ? cf < s.trig + 0.5 : (71 - h) % 8 === 0;
    if (blow) cf = Math.min(top, cf + (onNeed ? 11 : 6 + (s.trig + 12 - cf) * 0.4));
    out.push({ t, cf: Math.round(cf * 10) / 10, blow: blow ? cf : null });
  }
  return out;
}
function SectionsTab({ c }) {
  const now = Date.now(), [sel, setSel] = useState('SH-01'), s = SECT.find(x => x.a === sel);
  const read = (a, t) => c.db.live(a, t, 0);
  const rows = SECT.filter(x => x.a !== 'APH-01').map(x => {
    const cf = read(x.a, 'cf') ?? 0, rate = { 'WW-01': 0.32, 'SH-01': 0.42, 'RH-01': 0.3, 'ECO-01': 0.36 }[x.a];
    return { ...x, cf, rate, ttt: Math.max(0, (cf - x.trig) / rate), hrs: read(x.a, 'sb_hours') ?? 0, gain: { 'WW-01': 9, 'SH-01': 11, 'RH-01': 8, 'ECO-01': 10 }[x.a], rs: { 'WW-01': 0.6, 'SH-01': 2.4, 'RH-01': 1.4, 'ECO-01': 1.9 }[x.a] };
  });
  return <>
    <div className="grid g21">
      <Card title={`Cleanliness factor · ${s.name} · last 72 hours`} sub="blow on need: the section is blown when it falls to the trigger, not every 8 hours"
        actions={<div style={{ display: 'flex', gap: 6 }}>{SECT.filter(x => x.a !== 'APH-01').map(x => <button key={x.a} className={`btn sm ${x.a === sel ? 'pri' : ''}`} onClick={() => setSel(x.a)}>{x.a}</button>)}</div>}>
        <Chart data={cfRun(s, now, true).map((r, i) => ({ ...r, timer: cfRun(s, now, false)[i].cf }))} x="t" time hours series={[{ key: 'cf', name: 'On need (agent)' }, { key: 'timer', name: 'Timer every 8 h', color: 'var(--muted)', dash: '4 3', width: 1.5 }]}
          unit="%" dec={1} refs={[{ y: s.trig, label: `Trigger ${s.trig} %`, color: 'var(--brand)' }]} yDomain={[s.trig - 8, s.trig + 14]} height={250} />
      </Card>
      <Finding agent="Combustion & Soot Blowing Agent" lines={['Platen and final SH foul fastest: 0.42 % of cleanliness an hour, as the coal has 41 % ash this week.', 'Blow the SH every 18 hours, not every 8. The water walls can wait 30 hours. The timer blows them 3 times a day for little gain.']}
        facts={[['SH fouling rate', '0.42 %/h', 'warn'], ['Ash in coal (this week)', '41 %'], ['Blows saved a day', '9 of 21']]} actions={['Set SH trigger to 80 %', 'Stop the 8 h timer for WW-01']} />
    </div>
    <Card title="Sections now" sub="fouling rate from the last 3 days · time to trigger at that rate · gain of one blow">
      <Grid onPick={r => setSel(r.a)} on={r => r.a === sel} rows={rows} cols={[
        { label: 'Section', f: r => <b style={{ fontWeight: 600 }}>{r.a}</b> }, { label: 'Name', k: 'name' }, { label: 'Blowers', f: r => `${r.n} · ${r.kind}` },
        { label: 'Cleanliness', n: 1, f: r => <Bar v={r.cf} min={60} max={100} text={`${nf(r.cf, 1)} %`} color={r.cf < r.trig ? 'var(--bad)' : r.cf < r.trig + 3 ? 'var(--warn)' : undefined} /> },
        { label: 'Trigger', n: 1, f: r => `${r.trig} %` }, { label: 'Fouling rate', n: 1, f: r => `${nf(r.rate, 2)} %/h` },
        { label: 'Time to trigger', n: 1, f: r => (r.ttt < 0.5 ? 'now' : `${nf(r.ttt, 0)} h`), cls: r => (r.ttt < 0.5 ? 'bad' : r.ttt < 4 ? 'warn' : '') },
        { label: 'Since last blow', n: 1, f: r => `${nf(r.hrs, 0)} h` }, { label: 'CF gain a blow', n: 1, f: r => `+${r.gain} %` }, { label: 'Steam a blow', n: 1, f: r => `${nf(r.n * r.steam, 1)} t` },
        { label: 'Heat back a blow', n: 1, f: r => `${nf(r.rs, 1)} MWth` }]} />
    </Card>
  </>;
}

/* ---------------- Blowers tab ---------------- */
function BlowersTab() {
  const list = blowers(), bad = list.filter(b => b.st !== 'good');
  const [pick, setPick] = useState('L-05'), f = FAULT[pick];
  return <>
    <div className="grid g21">
      <Card title="Blowers · last 7 days" sub="28 blowers · travel time and motor current against the normal run of each blower · click a row">
        <Grid onPick={b => setPick(b.id)} on={b => b.id === pick} max={28} rows={[...bad, ...list.filter(b => b.st === 'good')]} cols={[
          { label: 'Blower', f: b => <b style={{ fontWeight: 600, fontFamily: 'var(--mono)' }}>{b.id}</b> }, { label: 'Section', k: 'a' }, { label: 'Type', k: 'lr' },
          { label: 'Last run', n: 1, f: b => `${b.last} h ago` }, { label: 'Runs', n: 1, f: b => b.runs },
          { label: 'Travel time', n: 1, f: b => `${b.travel} s`, cls: b => (b.travel > b.travelN * 1.15 ? 'bad' : '') }, { label: 'Normal', n: 1, f: b => `${b.travelN} s` },
          { label: 'Motor current', n: 1, f: b => `${nf(b.amp, 1)} A`, cls: b => (b.amp > b.ampN * 1.2 ? 'bad' : '') },
          { label: 'Steam after valve, shut', n: 1, f: b => `${nf(b.poppet, 1)} bar`, cls: b => (b.poppet > 0.5 ? 'warn' : '') },
          { label: 'Health', f: b => <Tag c={b.st === 'bad' ? 'bad' : b.st === 'warn' ? 'warn' : 'good'}>{b.health}</Tag> }]} />
      </Card>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        {f ? <Finding key={pick} agent="Combustion & Soot Blowing Agent" lines={[`${pick}: ${f.what}.`, `${f.cause} ${f.fix}`]} facts={[['Health', `${list.find(b => b.id === pick).health} of 100`, f.st], ['In the sequence', pick === 'IR-07' ? 'Skipped until fixed' : 'Runs, watched each stroke']]} actions={['Raise a work order', 'Skip in the sequence']} />
          : <Card title={`${pick} · no fault`}><div className="ppx-note">Travel time, motor current and the poppet valve are normal. The blower runs in the sequence.</div></Card>}
        <Card title="Faults found" sub="from drive current, limit switches and steam pressure">
          <Grid onPick={r => setPick(r[1])} on={r => r[1] === pick} rows={[['Lance slow', 'L-05', 'bad', '3 days'], ['Limit switch late', 'IR-07', 'warn', '2 runs'], ['Poppet valve passing', 'AB-2', 'warn', '6 days'], ['Steam pressure low', '—', '', '—'], ['Motor trip', '—', '', '—']]}
            cols={[{ label: 'Fault', f: r => r[0] }, { label: 'Blower', f: r => <span style={{ fontFamily: 'var(--mono)' }}>{r[1]}</span> }, { label: 'Since', n: 1, f: r => r[3] }, { label: '', f: r => (r[2] ? <Tag c={r[2]}>{r[2] === 'bad' ? 'Fix now' : 'Plan'}</Tag> : <Tag c="good">None</Tag>) }]} />
        </Card>
      </div>
    </div>
  </>;
}

/* ---------------- Savings tab ---------------- */
function SavingsTab() {
  const now = Date.now(), r = rnd('sb-days');
  const days = Array.from({ length: 14 }, (_, i) => ({ t: now - (13 - i) * 86400e3, timer: i < 7 ? Math.round(68 + r() * 4) : null, need: i >= 7 ? Math.round(50 + r() * 6) : null, blows: i < 7 ? 21 : Math.round(11 + r() * 3) }));
  return <>
    <Stats items={[{ label: 'Blowing steam a day', value: '53', unit: 't', d: '−23 %', good: true, up: false, sub: 'was 69 t' },
      { label: 'Blows a day', value: '12', sub: 'was 21', good: true, d: '9 fewer' },
      { label: 'APH gas exit', value: '139', unit: '°C', sub: 'was 147 °C', good: true, d: '−8 °C' },
      { label: 'Net heat rate', value: '−11', unit: 'kcal/kWh', sub: 'from cleaner SH and ECO', good: true },
      { label: 'SH spray', value: '7.6', unit: 't/h', sub: 'was 11.2 t/h' },
      { label: 'Value a year', value: '₹1.86', unit: 'crore', sub: 'steam, coal and tube life' }]} />
    <div className="grid g21">
      <Card title="Blowing steam a day · last 14 days" sub="first 7 days on the 8-hour timer · last 7 days on need (closed loop with approval)">
        <Chart data={days} x="t" time series={[{ key: 'timer', name: 'Timer', type: 'bar', color: 'var(--line-2)' }, { key: 'need', name: 'On need', type: 'bar' }]} unit="t" dec={0} height={240} barSize={18} />
      </Card>
      <Card title="Value a year" sub="Unit 1 · 7,800 hours a year">
        <Grid rows={[['Blowing steam saved', '43,000 t', 58], ['Coal saved by the heat-rate gain', '2,900 t', 87], ['Fewer tube leaks from steam erosion', '1 forced outage less', 32], ['Operator time', '2 h a shift', 9]]}
          cols={[{ label: 'Result', f: x => <div><div>{x[0]}</div><div className="ppx-note">{x[1]}</div></div>, wrap: 1 }, { label: '₹ lakh', n: 1, f: x => x[2] }]} total={['Total', 186]} />
      </Card>
    </div>
  </>;
}

/* ---------------- How it works ---------------- */
const STEPS = [['Read the boiler', 'Gas and steam temperatures of each section from the DCS each minute. Heat absorption and cleanliness from the heat balance.'],
  ['Decide', 'Blow a section when its cleanliness falls to the trigger and the heat back is worth the steam. Pick the order: furnace side first, APH last.'],
  ['Check permissives', 'Load, drum pressure, header drain, blowing steam and ID fan margin before each blower. Skip a blower with a fault.'],
  ['Approve and run', 'The shift in-charge approves the batch. The agent starts the blowers one by one through the soot-blower PLC, and logs each one.'],
  ['Learn', 'The gain of each blow is measured. The trigger and the fouling rate of each section are set again each week.']];
function HowTab() {
  return <>
    <style>{'.sb-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:16px}.sb-steps>div{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;font-size:12.5px;line-height:1.5;color:var(--text-2)}.sb-steps b{display:block;color:var(--text);font-size:13px;margin-bottom:6px}.sb-steps i{font-style:normal;color:var(--brand);font-weight:700;margin-right:6px}@media(max-width:1000px){.sb-steps{grid-template-columns:1fr}}'}</style>
    <div className="sb-steps">{STEPS.map(([t, x], i) => <div key={t}><b><i>{i + 1}</i>{t}</b>{x}</div>)}</div>
    <div className="grid g2">
      <Card title="Signals used"><Grid rows={[['DCS', 'Gas and steam temperatures, flows, spray, O₂, load', 'OPC UA · 1 min'], ['Soot-blower PLC', 'Lance position, motor current, limit switches, faults', 'Modbus TCP · 1 s'], ['Blowing steam', 'Header pressure and temperature, drain temperature', 'DCS · 1 min'], ['Coal lab', 'Ash and moisture of the coal fired', 'LIMS · each shift']]}
        cols={[{ label: 'Source', f: x => x[0] }, { label: 'What', f: x => x[1], wrap: 1 }, { label: 'Link', f: x => x[2] }]} /></Card>
      <Card title="Safety"><Grid rows={[['DCS interlocks', 'stay in charge; the agent cannot bypass them'], ['One section at a time', 'never two lances out together'], ['Stop', 'the operator stops the sequence from the DCS or this board'], ['Approval', 'each batch is approved by the shift in-charge with name and time']]}
        cols={[{ label: 'Rule', f: x => <b style={{ fontWeight: 600 }}>{x[0]}</b> }, { label: 'How', f: x => x[1], wrap: 1 }]} /></Card>
    </div>
  </>;
}

/* ---------------- the board ---------------- */
const TABS = [{ id: 'live', label: 'Live sequence' }, { id: 'sec', label: 'Sections' }, { id: 'bl', label: 'Blowers' }, { id: 'sav', label: 'Savings' }, { id: 'how', label: 'How it works' }];
function SootAutomation({ c }) {
  const [tab, setTab] = useState('live'), [mode, setMode] = useState('auto'), [paused, setPaused] = useState(false);
  const live = (a, t) => c.db.live(a, t, 0) ?? 0;
  return <Board noBar>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
      <UiTabs value={tab} tabs={TABS} onChange={setTab} />
      <span className="muted" style={{ fontSize: 12.5 }}>Unit 1 · 330 t/h PF boiler · 28 blowers · {mode === 'auto' ? 'closed loop with approval' : 'advisory'}</span>
    </div>
    <Stats items={[{ label: 'Mode', value: mode === 'auto' ? 'Closed loop' : 'Advisory', sub: mode === 'auto' ? 'each batch approved' : 'operator starts each' },
      { label: 'Lowest cleanliness', value: nf(Math.min(...['WW-01', 'SH-01', 'RH-01', 'ECO-01'].map(a => live(a, 'cf'))), 1), unit: '%', sub: 'trigger 80 to 85 %' },
      { label: 'APH gas exit', value: nf(live('APH-01', 'gas_out'), 0), unit: '°C', sub: 'trigger 145 °C' },
      { label: 'Blows today', value: 9, sub: 'timer would do 21' }, { label: 'Blowing steam today', value: '31', unit: 't', sub: 'vs timer', good: true, d: '−9 t' },
      { label: 'Blowers with a fault', value: 3, sub: 'L-05, IR-07, AB-2', good: false }]} />
    {tab === 'live' && <Mimic c={c} w={1280} h={700} note="closed loop with approval: the DCS interlocks stay in charge"><LiveBody mode={mode} setMode={setMode} paused={paused} setPaused={setPaused} /></Mimic>}
    {tab === 'sec' && <SectionsTab c={c} />}
    {tab === 'bl' && <BlowersTab />}
    {tab === 'sav' && <SavingsTab />}
    {tab === 'how' && <HowTab />}
  </Board>;
}

export default { 'soot-automation': SootAutomation };
