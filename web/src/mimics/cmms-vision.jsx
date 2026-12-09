/* Smart CMMS: maintenance vision wall. Six cameras drawn as scenes with the detections of the on-site model server:
   thermal panel scan, belt tracking, leak watch, analog gauge reading, lock-out check at a job, smoke and PPE at the heater.
   Detections are deterministic for each 10 s tick and follow the live tags. */
import React from 'react';
import { Mimic, Title, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { T, MUT, BAD, WARN, NUM, Chip, R, nf, clock } from './cmms-ui.jsx';
import { MV_CAMS } from '../shared/analytics/cmms.js';

const C_BAD = '#ff5a5f', C_WARN = '#ffb020', C_OK = '#3ddc84', C_TXT = '#e8edf2', C_DIM = '#8b96a3';
const cam = (size, fill = C_TXT, weight = 500) => ({ fontSize: size, fill, fontWeight: weight, fontFamily: 'var(--mono)' });
function Det({ x, y, w, h, label, col = C_BAD, size = 8, below }) {
  const tw = label.length * size * 0.61 + 8; const ly = below ? y + h : y - size - 5;
  return <g><rect x={x} y={y} width={w} height={h} rx="2" style={{ fill: 'none', stroke: col, strokeWidth: 1.6 }} />
    <rect x={x - 0.8} y={ly} width={tw} height={size + 5} style={{ fill: col }} /><text x={x + 3} y={ly + size + 0.5} style={cam(size, '#101418', 700)}>{label}</text></g>;
}
function Overlay({ w, id, now, size = 8 }) {
  return <g><rect x={0} y={0} width={w} height={size + 10} style={{ fill: '#000', opacity: 0.45 }} />
    <circle cx={10} cy={size / 2 + 5} r="3.2" fill="#e5484d" className="m-run" /><text x={18} y={size + 4} style={cam(size)}>REC · {id}</text>
    <text x={w - 6} y={size + 4} textAnchor="end" style={cam(size, C_DIM)}>{clock(now)} IST</text></g>;
}
/* iron-bow style colour for a temperature rise 0…40 °C */
const ironbow = d => { const t = Math.max(0, Math.min(1, d / 40)); const stops = [[0, [24, 10, 70]], [0.3, [120, 20, 140]], [0.55, [220, 60, 60]], [0.8, [250, 160, 30]], [1, [255, 245, 200]]];
  let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++; const [t0, a] = stops[i], [t1, b] = stops[i + 1]; const k = (t - t0) / (t1 - t0);
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(',')})`; };
const person = (x, y, s = 1, vest = '#f5a524', helmet = '#f5d90a') => <g transform={`translate(${x} ${y}) scale(${s})`}><circle cx="0" cy="-34" r="6" fill="#d9a77c" /><path d="M-7 -40 a7 6 0 0 1 14 0 z" fill={helmet} />
  <rect x="-8" y="-27" width="16" height="22" rx="3" fill={vest} /><rect x="-7" y="-5" width="6" height="18" fill="#2d3a4a" /><rect x="1" y="-5" width="6" height="18" fill="#2d3a4a" /></g>;

const SCENES = {
  thermal({ read }) {
    const rise = read('VIS-01', 'max_rise'); const hot = rise.st !== 'good'; const amb = read('PCC-01', 'amb').v ?? 38;
    return { st: rise.st, chip: hot ? `Hot joint +${nf(rise.v, 0)} °C` : 'No hot spot', status: `Hottest spot ${nf(amb + (rise.v ?? 0), 0)} °C (+${nf(rise.v, 0)} °C over ambient) · NETA grade ${hot ? 'serious · repair now' : 'normal'}`,
      el: <g><rect width="320" height="180" fill={ironbow(4)} />
        {[0, 1, 2].map(p => <g key={p}><rect x={40 + p * 90} y={30} width={22} height={140} fill={ironbow(p === 1 && hot ? 14 : 10)} />
          <rect x={30 + p * 90} y={96} width={42} height={16} fill={ironbow(p === 1 && hot ? (rise.v ?? 30) : 12)} />
          {p === 1 && hot && <g><ellipse cx={51 + p * 90} cy={104} rx="26" ry="16" fill={ironbow(rise.v * 0.8)} opacity="0.7" /><ellipse cx={51 + p * 90} cy={104} rx="12" ry="8" fill={ironbow(rise.v)} /></g>}
          <text x={51 + p * 90} y={176} textAnchor="middle" style={cam(8, C_TXT, 700)}>{'RYB'[p]}</text></g>)}
        <rect x="292" y="26" width="10" height="120" fill="url(#cmms-ib)" />
        <defs><linearGradient id="cmms-ib" x1="0" y1="1" x2="0" y2="0">{[0, 0.25, 0.5, 0.75, 1].map(o => <stop key={o} offset={o} stopColor={ironbow(o * 40)} />)}</linearGradient></defs>
        <text x="288" y="34" textAnchor="end" style={cam(7, C_TXT)}>+40</text><text x="288" y="146" textAnchor="end" style={cam(7, C_TXT)}>+0</text>
        {hot ? <Det x={118} y={84} w={50} h={40} label={`Y link 2 +${nf(rise.v, 0)} °C 0.94`} col={C_BAD} below /> : <Det x={30} y={90} w={222} h={28} label="Joints even · max +12 °C" col={C_OK} below />}</g> };
  },
  belt({ read, e }) {
    const off = read('CNV-01', 'misalign'); const dmg = read('CNV-01', 'belt_damage'); const bad = off.st !== 'good' || dmg.st !== 'good'; const o = Math.min(40, off.v ?? 6); const fray = (dmg.v ?? 0) >= 1 && R('bf' + e) < 0.6;
    return { st: off.st === 'bad' || dmg.st === 'bad' ? 'bad' : bad ? 'warn' : 'good', chip: bad ? `Off centre ${nf(off.v, 0)} mm` : 'Tracking OK', status: `Tracking offset ${nf(off.v, 0)} mm (limit 25) · edge damage ${nf(dmg.v, 0)} this shift · belt ${nf(read('CNV-01', 'belt_speed').v, 1)} m/s`,
      el: <g><rect width="320" height="180" fill="#2a2f35" /><rect x="0" y="40" width="320" height="100" fill="#454b52" />
        <g transform={`translate(0 ${o * 0.7})`}><rect x="0" y="52" width="320" height="76" fill="#1b1e22" />{Array.from({ length: 9 }).map((_, i) => <rect key={i} x={i * 38 + ((e.length * 7) % 38)} y="86" width="18" height="8" rx="3" fill="#c9cfd6" opacity="0.5" />)}
          {fray && <path d="M200 128 l6 -6 l5 6 l6 -7 l5 7" stroke="#e8edf2" strokeWidth="1.4" fill="none" />}</g>
        <line x1="0" y1="90" x2="320" y2="90" stroke={C_OK} strokeDasharray="4 4" strokeWidth="1" /><line x1="0" y1={90 + o * 0.7} x2="320" y2={90 + o * 0.7} stroke={bad ? C_WARN : C_OK} strokeWidth="1.4" />
        <text x="6" y="86" style={cam(7, C_OK)}>centre</text>
        {fray ? <Det x={192} y={112 + o * 0.7 - 8} w={34} h={22} label="Edge fray 0.91" col={C_BAD} size={7.5} /> : null}
        <Det x={8} y={50 + o * 0.7} w={120} h={80} label={bad ? `Offset ${nf(off.v, 0)} mm 0.95` : 'Belt centred 0.97'} col={bad ? C_WARN : C_OK} size={7.5} below /></g> };
  },
  leak({ read, e }) {
    const lk = R('lk' + e) < 0.3;
    return { st: lk ? 'warn' : 'good', chip: lk ? 'Oil drip' : 'No leak', status: `Leaks found today ${nf(read('VIS-02', 'oil_leak').v, 0)} · IMM-01 oil ${nf(read('IMM-01', 'oil_temp').v, 0)} °C · CWP-01 ${nf(read('CWP-01', 'dp').v, 1)} bar`,
      el: <g><rect width="320" height="180" fill="#20262c" /><rect x="0" y="140" width="320" height="40" fill="#3a4148" />
        <rect x="30" y="70" width="110" height="60" rx="6" fill="#2f6fb0" /><circle cx="160" cy="100" r="26" fill="#3d82c4" /><rect x="186" y="92" width="80" height="16" fill="#58626c" />
        <rect x="40" y="56" width="60" height="14" fill="#58626c" />
        {lk && <g><path d="M178 122 q4 10 0 16 q-4 -6 0 -16" fill="#d9a441" /><ellipse cx="180" cy="146" rx="22" ry="4" fill="#8a6a2a" opacity="0.8" /></g>}
        {lk ? <Det x={160} y={116} w={44} h={36} label="Oil leak, pump seal 0.88" col={C_WARN} size={7.5} below /> : <Det x={26} y={52} w={244} h={92} label="Floor dry · no leak 0.96" col={C_OK} size={7.5} below />}</g> };
  },
  gauge({ read, e }) {
    const out = R('gg' + e) < 0.35; const p = read('AC-01', 'pressure').v ?? 7; const g = [[`${nf(p, 1)} bar`, (p - 4) / 6, 'Air header'], [out ? '1.9 bar' : '3.6 bar', out ? 0.25 : 0.55, 'CW pump 2'], ['265 °C', 0.66, 'TF outlet']];
    return { st: out ? 'warn' : 'good', chip: out ? 'Gauge out of band' : 'All in band', status: `${nf(read('VIS-03', 'gauges_read').v, 0)} gauges read this hour · ${out ? 'CWP-02 discharge 1.9 bar, below the 2.8 bar band' : 'all inside their green band'}`,
      el: <g><rect width="320" height="180" fill="#262b31" />
        {g.map(([v, f, n], i) => { const cx = 60 + i * 100, cy = 84; const ang = -220 + 260 * Math.max(0, Math.min(1, f)); const rad = a => (a * Math.PI) / 180; const bad = i === 1 && out;
          return <g key={n}><circle cx={cx} cy={cy} r="38" fill="#e9e6df" stroke="#9aa3ad" strokeWidth="3" />
            <path d={`M${cx + 30 * Math.cos(rad(-60))} ${cy + 30 * Math.sin(rad(-60))} A30 30 0 0 1 ${cx + 30 * Math.cos(rad(10))} ${cy + 30 * Math.sin(rad(10))}`} stroke="#3ddc84" strokeWidth="5" fill="none" />
            <line x1={cx} y1={cy} x2={cx + 28 * Math.cos(rad(ang))} y2={cy + 28 * Math.sin(rad(ang))} stroke="#c0392b" strokeWidth="2.4" /><circle cx={cx} cy={cy} r="3" fill="#222" />
            <Det x={cx - 40} y={cy + 44} w={80} h={0.1} label={`${v} ${bad ? '0.93' : '0.97'}`} col={bad ? C_WARN : C_OK} size={7.5} below />
            <text x={cx} y={cy - 46} textAnchor="middle" style={cam(7.5, C_DIM)}>{n}</text></g>; })}</g> };
  },
  loto({ read, e }) {
    const miss = R('lt' + e) < 0.22;
    return { st: miss ? 'bad' : 'good', chip: miss ? 'No lock on isolator' : 'Locked and tagged', status: `Permit PTW-26-0412 · AC-02 feeder F7 · ${miss ? '1 of 2 personal locks missing' : '2 of 2 personal locks on the isolator'} · LOTO misses this week ${nf(read('VIS-04', 'loto_miss').v, 0)}`,
      el: <g><rect width="320" height="180" fill="#1f2328" /><rect x="40" y="20" width="150" height="150" fill="#9aa5ae" stroke="#6b7680" />
        {[0, 1, 2].map(i => <rect key={i} x="50" y={30 + i * 46} width="130" height="40" fill="#b6c0c8" stroke="#6b7680" />)}
        <rect x="140" y="120" width="26" height="36" rx="3" fill="#2b2f33" /><text x="153" y="116" textAnchor="middle" style={cam(7, '#111', 700)}>F7</text>
        <g><rect x="142" y="152" width="10" height="12" rx="2" fill="#d63a3a" /><path d="M144 152 v-4 a3 3 0 0 1 6 0 v4" stroke="#d63a3a" strokeWidth="1.6" fill="none" /></g>
        {!miss && <g><rect x="155" y="152" width="10" height="12" rx="2" fill="#2f6fd6" /><path d="M157 152 v-4 a3 3 0 0 1 6 0 v4" stroke="#2f6fd6" strokeWidth="1.6" fill="none" /></g>}
        <rect x="166" y="150" width="16" height="20" fill="#f5d90a" /><text x="174" y="162" textAnchor="middle" style={cam(5, '#111', 700)}>DANGER</text>
        {person(250, 150, 1.4)}
        <Det x={136} y={114} w={50} h={56} label={miss ? 'Lock missing 0.91' : 'Lock + tag 0.96'} col={miss ? C_BAD : C_OK} size={7.5} />
        <Det x={234} y={88} w={34} h={84} label="PPE OK 0.94" col={C_OK} size={7.5} below /></g> };
  },
  heater({ read, e }) {
    const noHelmet = R('ht' + e) < 0.25; const smoke = (read('VIS-04', 'smoke').v ?? 0) > 0.6;
    return { st: smoke ? 'bad' : noHelmet ? 'warn' : 'good', chip: smoke ? 'Smoke' : noHelmet ? 'No helmet' : 'Clear', status: `Stack ${nf(read('TFH-01', 'stack_temp').v, 0)} °C · flue O₂ ${nf(read('TFH-01', 'flue_o2').v, 1)} % · PPE misses this shift ${nf(read('VIS-04', 'ppe_viol').v, 0)}`,
      el: <g><rect width="320" height="180" fill="#1b1f24" /><rect x="20" y="40" width="170" height="110" rx="10" fill="#6d757d" /><circle cx="105" cy="95" r="26" fill="#3b4148" /><circle cx="105" cy="95" r="14" fill="#ff8a1f" opacity="0.8" />
        <rect x="200" y="10" width="26" height="140" fill="#59616a" /><rect x="0" y="150" width="320" height="30" fill="#2e343a" />
        {smoke && <g opacity="0.6"><circle cx="212" cy="10" r="14" fill="#9aa3ad" /><circle cx="226" cy="0" r="18" fill="#9aa3ad" /></g>}
        {person(262, 150, 1.4, '#f5a524', noHelmet ? 'none' : '#f5d90a')}
        <Det x={246} y={88} w={34} h={84} label={noHelmet ? 'No helmet 0.89' : 'PPE OK 0.95'} col={noHelmet ? C_WARN : C_OK} size={7.5} below />
        {smoke ? <Det x={196} y={4} w={48} h={40} label="Smoke 0.86" col={C_BAD} size={7.5} below /> : <Det x={20} y={40} w={170} h={110} label="Burner front clear 0.97" col={C_OK} size={7.5} below />}</g> };
  },
};

function WallTile({ cm, x, y, w, h, tick, now }) {
  const m = useMimic(); const e = `${cm.id}|${tick}`;
  const s = SCENES[cm.scene]({ read: m.read, e }); const sh = h - 78; const kind = s.st === 'bad' ? 'bad' : s.st === 'warn' ? 'warn' : 'good';
  return <g onClick={() => m.select(cm.asset)} style={{ cursor: 'pointer' }} role="button">
    <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: s.st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: s.st === 'bad' ? BAD : s.st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: s.st === 'good' ? 1 : 1.8 }} />
    <svg x={x + 6} y={y + 6} width={w - 12} height={sh} viewBox="0 0 320 180" preserveAspectRatio="none">{s.el}<Overlay w={320} id={cm.id} now={now} /></svg>
    <text x={x + 12} y={y + sh + 26} style={T(12.5, 700)}>{cm.title}</text>
    <Chip x={x + w - 12} y={y + sh + 13} anchor="end" label={s.chip} kind={kind} fill={kind !== 'good'} />
    <text x={x + 12} y={y + sh + 42} style={T(10.5, 400, MUT)}>{cm.loc}</text>
    <text x={x + 12} y={y + sh + 60} style={{ ...T(10.2, 400), ...NUM }}>{s.status.length > 74 ? s.status.slice(0, 73) + '…' : s.status}</text>
  </g>;
}

export function MaintVision({ c }) {
  const app = useApp(); const tick = app.tick; const now = Date.now();
  return <Mimic c={c} w={1280} h={740} legend={false} note="one model server on site reads all cameras; every finding keeps a snapshot on the work order">
    <Title x={16} y={30}>Maintenance vision · thermal scan, belt tracking, leaks, gauge reading, lock-out and heater safety</Title>
    {MV_CAMS.map((cm, i) => <WallTile key={cm.id} cm={cm} x={12 + (i % 3) * 422} y={44 + Math.floor(i / 3) * 344} w={412} h={336} tick={tick} now={now} />)}
  </Mimic>;
}
