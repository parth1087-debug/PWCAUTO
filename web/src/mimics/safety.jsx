/* Vision safety mimics: camera wall (L2), site safety map (L1) and violation review (L3).
   Camera views are SVG drawings, not photos. Detections follow the live tags and change on every 10 s tick.
   Privacy: faces are blurred, people are anonymous track IDs and employee / contractor groups. */
import React, { useMemo, useState } from 'react';
import { Mimic, Val, Lbl, Title, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { fmtNum } from '../lib/data.js';
import { RULES, CAMS, CAM_BY_ID, GROUPS, ZONES, INCIDENTS, HEAT } from '../shared/analytics/safety.js';
import { SceneDefs, CameraView, detect, forceViolation, over, boxOf, sevCol, istClock, istDate, shiftNow, SW, SH, C_BAD, C_WARN, C_OK } from './safety-scenes.jsx';

const D = 864e5;
const MUT = 'var(--m-muted)', TXT = 'var(--m-text)', LINE = 'var(--m-eq-3)', BRAND = 'var(--brand)';
const T = (size, weight = 400, fill = TXT, extra) => ({ fontSize: size, fontWeight: weight, fill, ...extra });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stCol = st => (st === 'bad' ? 'var(--bad)' : st === 'warn' ? '#e8a317' : '#2f9e5b');
const PRIVACY = 'Faces are blurred on the edge server. People are shown as anonymous track IDs and employee (EG) or contractor (CG) groups.';

function Btn({ x, y, w = 110, h = 26, label, pri, on, onClick, small, danger }) {
  const col = danger ? 'var(--bad)' : BRAND;
  return <g role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); onClick && onClick(); }} onKeyDown={e => (e.key === 'Enter' && onClick ? onClick() : null)}>
    <rect x={x} y={y} width={w} height={h} rx="5" style={{ fill: pri || on ? col : 'var(--bg)', stroke: pri || on ? col : LINE, strokeWidth: 1.2 }} />
    <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" style={T(small ? 10.5 : 11.5, 600, pri || on ? '#fff' : danger ? 'var(--bad)' : TXT)}>{label}</text>
  </g>;
}
function Chip({ x, y, label, col = 'var(--m-edge)', w, fill }) {
  const ww = w || label.length * 6 + 14;
  return <g><rect x={x} y={y} width={ww} height={18} rx="9" style={{ fill: fill ? col : 'var(--bg)', stroke: col, strokeWidth: 1.2 }} />
    <text x={x + ww / 2} y={y + 12.5} textAnchor="middle" style={T(10, 650, fill ? '#fff' : col)}>{label}</text></g>;
}
const Panel = ({ x, y, w, h, title, sub }) => <g>
  <rect x={x} y={y} width={w} height={h} rx="8" style={{ fill: 'var(--bg)', stroke: LINE, strokeWidth: 1 }} />
  {title && <text x={x + 12} y={y + 19} style={T(11, 700, TXT, { letterSpacing: '.05em', textTransform: 'uppercase' })}>{title}</text>}
  {sub && <text x={x + w - 12} y={y + 19} textAnchor="end" style={T(10, 400, MUT)}>{sub}</text>}
</g>;
/** Compact live number, coloured by state, opens the asset. */
function TVal({ a, t, x, y, anchor = 'end', dec, size = 11.5, unit }) {
  const m = useMimic(); const r = m.read(a, t);
  const col = r.st === 'bad' ? 'var(--bad)' : r.st === 'warn' ? '#b7791f' : TXT;
  return <text x={x} y={y} textAnchor={anchor} key={m.tick} onClick={e => { e.stopPropagation(); m.select(a); }} style={{ ...T(size, 650, col), cursor: 'pointer', fontVariantNumeric: 'tabular-nums' }}>
    {r.v == null ? '—' : dec != null ? r.v.toFixed(dec) : fmtNum(r.v)}{unit && <tspan style={T(size - 2, 400, MUT)}> {r.unit}</tspan>}</text>;
}
function wrap(s, n) { const out = []; let l = ''; String(s).split(' ').forEach(w => { if ((l + ' ' + w).trim().length > n && l) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); }); if (l) out.push(l); return out; }

/** Live picture of one camera: detections, state and lens haze. */
function useCam(cam, seed) {
  const m = useMimic();
  return useMemo(() => {
    const read = t => m.read(cam.id, t);
    const det = detect(cam, read, seed ?? m.tick);
    const main = cam.scene === 'hall' ? read('headcount') : read(cam.rules[0][1]);
    const cf = read('conf').v ?? 93;
    const viol = [...det.people, ...det.objects].filter(d => d.cls);
    return { det, hot: over(main), haze: clamp((88 - cf) / 42, 0, 0.6), viol, crowd: det.count != null && det.count > det.limit, st: m.assetState(cam.id) };
  }, [cam, m.tick, seed]); // eslint-disable-line
}

/* =====================================================================================
   1. Camera wall
   ===================================================================================== */
const USES = ['All', 'PPE', 'Walkway', 'Restricted zone', 'Work at height', 'Crowd', 'Gate', 'Perimeter', 'Fire & smoke'];
const CLASS_ROWS = [
  ['Helmet not worn', 'helmet', [['CAM-PS-01', 'helmet_viol'], ['CAM-PS-02', 'helmet_viol'], ['CAM-FB-01', 'helmet_viol'], ['CAM-FB-02', 'helmet_viol'], ['CAM-GT-01', 'helmet_viol']], 12],
  ['PPE: vest, gloves, goggles, shoes', 'vest', [['CAM-PS-01', 'ppe_viol'], ['CAM-FB-01', 'ppe_viol'], ['CAM-FB-02', 'ppe_viol'], ['CAM-ST-02', 'ppe_viol']], 12],
  ['Harness at height', 'harness', [['CAM-FB-03', 'harness_viol']], 2],
  ['Outside marked walkway', 'walkway', [['CAM-PS-03', 'walkway_viol'], ['CAM-ST-01', 'walkway_viol']], 8],
  ['Mobile phone use', 'phone', [['CAM-PS-03', 'phone_viol'], ['CAM-ST-01', 'phone_viol']], 6],
  ['Forklift–pedestrian proximity', 'fork', [['CAM-PS-03', 'fork_prox'], ['CAM-ST-01', 'fork_prox']], 4],
  ['Danger-zone intrusion', 'intrusion', [['CAM-PS-02', 'intrusions']], 3],
  ['Boundary breach, loitering, theft', 'breach', [['CAM-PM-01', 'breaches'], ['CAM-PM-02', 'breaches'], ['CAM-PM-01', 'loiter'], ['CAM-PM-02', 'loiter'], ['CAM-PM-01', 'material_move'], ['CAM-PM-02', 'material_move'], ['CAM-GT-02', 'unauth_exit']], 4],
];

function Tile({ cam, x, y, w, dim, onOpen }) {
  const m = useMimic(); const cv = useCam(cam);
  const h = (w * SH) / SW, n = cv.viol.length + (cv.crowd ? 1 : 0);
  const edge = n ? (cv.viol.some(v => v.sev === 'bad') || cv.crowd ? C_BAD : C_WARN) : cv.st === 'bad' || cv.st === 'warn' ? stCol(cv.st) : 'var(--m-edge)';
  const note = n ? `${n} violation${n > 1 ? 's' : ''}` : cv.haze > 0.15 ? 'Low confidence' : 'Clear';
  return <g opacity={dim ? 0.25 : 1}>
    <g onClick={e => { e.stopPropagation(); onOpen(); }} style={{ cursor: 'zoom-in' }} role="button" aria-label={`Enlarge ${cam.id}`}>
      <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${SW} ${SH}`}><CameraView cam={cam} det={cv.det} hot={cv.hot} haze={cv.haze} /></svg>
      <rect x={x} y={y} width={w} height={h} fill="none" style={{ stroke: edge, strokeWidth: n ? 2.4 : 1.2 }} />
    </g>
    <rect x={x} y={y + h} width={w} height={24} style={{ fill: 'var(--bg)', stroke: LINE, strokeWidth: 1 }} />
    <text x={x + 8} y={y + h + 16} style={T(11, 650)} onClick={() => m.select(cam.id)} role="button"><tspan style={{ cursor: 'pointer' }}>{cam.use}</tspan><tspan style={T(10.5, 400, MUT)}> · {cam.loc}</tspan></text>
    <text x={x + w - 8} y={y + h + 16} textAnchor="end" style={T(10.5, 700, n ? (edge === C_WARN ? '#b7791f' : 'var(--bad)') : cv.haze > 0.15 ? '#b7791f' : '#2f9e5b')}>{note}</text>
  </g>;
}

function DetRows({ rows, x, y, w, max = 5, onPick, showCam = true }) {
  const cols = showCam ? [0, 62, 150, 372, 420, 520] : [0, 0, 0, 150, 196, 0];
  return <g>
    {rows.slice(0, max).map((d, i) => { const yy = y + i * 21; return <g key={i} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); onPick && onPick(d); }}>
      <rect x={x} y={yy - 13} width={w} height={19} rx="3" style={{ fill: i % 2 ? 'transparent' : 'var(--m-eq-3)', opacity: 0.18 }} />
      <rect x={x + 4} y={yy - 9} width={4} height={11} rx="1" fill={sevCol(d.sev)} />
      {showCam && <><text x={x + 14} y={yy} style={T(10.5, 400, MUT, { fontVariantNumeric: 'tabular-nums' })}>{d.time}</text>
        <text x={x + cols[1] + 14} y={yy} style={T(10.5, 650, TXT, { fontFamily: 'var(--mono)' })}>{d.cam}</text></>}
      <text x={x + cols[2] + 14} y={yy} style={T(11, 600, d.cls ? TXT : MUT)}>{d.cls ? (showCam ? RULES[d.cls].name.slice(0, 38) : RULES[d.cls].label) : d.note || 'Compliant'}</text>
      <text x={x + cols[3] + 14} y={yy} style={T(10.5, 600, d.conf < 0.8 ? '#b7791f' : TXT, { fontVariantNumeric: 'tabular-nums' })}>{d.conf.toFixed(2)}</text>
      <text x={x + cols[4] + 14} y={yy} style={T(10.5, 400, MUT)}>{showCam ? (GROUPS[d.group] || d.group).slice(0, 40) : d.group.slice(0, 18)}</text>
      {showCam && <text x={x + w - 8} y={yy} textAnchor="end" style={T(10, 400, MUT, { fontFamily: 'var(--mono)' })}>{d.id}</text>}
    </g>; })}
  </g>;
}

function Enlarged({ cam, close }) {
  const m = useMimic(); const app = useApp(); const cv = useCam(cam);
  const x = 16, y = 62, w = 880, h = 495, px = 908, pw = 356;
  const all = [...cv.det.people.filter(p => p.cls), ...cv.det.objects.filter(o => o.cls), ...cv.det.people.filter(p => !p.cls)];
  const tags = m.c.demo.classes[m.c.db.assetById[cam.id].cls].tags.map(t => t[0]);
  const ruleTags = tags.slice(0, tags.length - 4), health = tags.slice(-4);
  return <g>
    <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${SW} ${SH}`}><CameraView cam={cam} det={cv.det} hot={cv.hot} haze={cv.haze} big /></svg>
    <rect x={x} y={y} width={w} height={h} fill="none" style={{ stroke: cv.viol.length || cv.crowd ? C_BAD : 'var(--m-edge)', strokeWidth: 2 }} />
    {/* live tags under the picture */}
    {[...ruleTags, ...health].slice(0, 8).map((t, i) => <Val key={t} a={cam.id} t={t} x={x + i * 111} y={y + h + 12} w={103} label={(m.read(cam.id, t).def?.name || t).slice(0, 19)} />)}
    <text x={x} y={y + h + 70} style={T(10.5, 400, MUT)}>{PRIVACY}</text>
    <text x={x} y={y + h + 86} style={T(10.5, 400, MUT)}>Green box: compliant. Amber: warning rule. Red: violation, sent to the zone safety officer with this snapshot.</text>
    <text x={x} y={y + h + 102} style={T(10.5, 400, MUT)}>Zones, walkways and head-count limits are drawn on the camera view by the safety team, with no code.</text>
    {/* side panel */}
    <Panel x={px} y={y} w={pw} h={609} />
    <text x={px + 14} y={y + 24} style={T(15, 700, TXT, { fontFamily: 'var(--mono)' })}>{cam.id}</text>
    <Chip x={px + 124} y={y + 10} label={cam.use} col="var(--m-edge)" />
    <Btn x={px + pw - 76} y={y + 8} w={64} h={24} label="Close ✕" small onClick={close} />
    <text x={px + 14} y={y + 44} style={T(12, 600)}>{cam.loc}</text>
    <text x={px + 14} y={y + 60} style={T(10.5, 400, MUT)}>{m.c.db.assetById[cam.id].area.name} · existing CCTV over RTSP · {cv.det.replay ? `alarm replay ${cam.replay}` : 'live'}</text>
    <text x={px + 14} y={y + 86} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>RULES ON THIS CAMERA · PER HOUR vs LIMIT</text>
    {ruleTags.map((t, i) => { const r = m.read(cam.id, t); const lim = r.def?.hi ?? r.def?.lo; const yy = y + 106 + i * 30; const f = lim ? clamp((r.v ?? 0) / (lim * 1.6), 0, 1) : 0.5;
      return <g key={t} onClick={() => m.select(cam.id)} style={{ cursor: 'pointer' }}>
        <text x={px + 14} y={yy} style={T(10.5, 400)}>{(r.def?.name || t).slice(0, 40)}</text>
        <TVal a={cam.id} t={t} x={px + pw - 14} y={yy} unit />
        <rect x={px + 14} y={yy + 5} width={pw - 28} height={5} rx="2" style={{ fill: LINE, opacity: 0.45 }} />
        <rect x={px + 14} y={yy + 5} width={(pw - 28) * f} height={5} rx="2" style={{ fill: r.st === 'bad' ? 'var(--bad)' : r.st === 'warn' ? '#e8a317' : 'var(--m-edge)' }} />
        {r.def?.hi != null && <line x1={px + 14 + (pw - 28) / 1.6} y1={yy + 2} x2={px + 14 + (pw - 28) / 1.6} y2={yy + 13} style={{ stroke: 'var(--bad)', strokeWidth: 1.5 }} />}
      </g>; })}
    <text x={px + 14} y={y + 260} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>DETECTIONS IN THIS FRAME · {all.length}</text>
    <text x={px + 164} y={y + 276} style={T(9.5, 400, MUT)}>Conf.</text><text x={px + 210} y={y + 276} style={T(9.5, 400, MUT)}>Group</text><text x={px + 22} y={y + 276} style={T(9.5, 400, MUT)}>Class</text>
    <DetRows rows={all} x={px + 8} y={y + 296} w={pw - 16} max={11} showCam={false} />
    {!all.length && <text x={px + 14} y={y + 296} style={T(11, 400, MUT)}>Nobody in view.</text>}
    <Btn x={px + 14} y={y + 571} w={104} label="Asset details" onClick={() => m.select(cam.id)} />
    <Btn x={px + 126} y={y + 571} w={118} label="Review violation" pri onClick={() => app.nav('artefactory/safety-mimic-incident-review')} />
    <Btn x={px + 252} y={y + 571} w={90} label="Site map" onClick={() => app.nav('artefactory/safety-mimic-site-map')} />
  </g>;
}

function WallBody() {
  const m = useMimic(); const [open, setOpen] = useState(null); const [use, setUse] = useState('All');
  const now = Date.now();
  /* all detections on the wall at this tick */
  const feed = useMemo(() => {
    const rows = []; let people = 0, crowd = 0;
    CAMS.forEach((cam, ci) => { const d = detect(cam, t => m.read(cam.id, t), m.tick); people += d.count ?? d.people.length;
      if (d.count != null && d.count > d.limit) { crowd++; rows.push({ cam: cam.id, cls: 'crowd', sev: 'bad', conf: 0.96, group: 'Mixed · 4 groups', id: `${d.count}/${d.limit}`, ago: 2 }); }
      [...d.people, ...d.objects].filter(x => x.cls).forEach((x, i) => rows.push({ ...x, cam: cam.id, ago: (ci * 3 + i * 2) % 9 + 1 })); });
    rows.sort((a, b) => (a.sev === b.sev ? a.ago - b.ago : a.sev === 'bad' ? -1 : 1));
    rows.forEach(r => { r.time = istClock(now - r.ago * 1000); });
    return { rows, people, crowd };
  }, [m.tick]); // eslint-disable-line
  const cam = open && CAM_BY_ID[open];
  const W = 304, GAP = 12, RH = 203;
  return <g>
    <Title x={16} y={24}>Safety camera wall · Hosur Works</Title>
    <text x={16} y={42} style={T(11, 400, MUT)}>12 priority cameras of 48 analysed streams on existing CCTV (RTSP). Faces blurred; people are anonymous IDs and groups.</text>
    <Chip x={880} y={10} label={`${feed.rows.length} violations in view`} col={feed.rows.length ? 'var(--bad)' : '#2f9e5b'} fill={feed.rows.length > 0} w={150} />
    <Chip x={1038} y={10} label={`${feed.people} people in view`} w={128} />
    <Chip x={1174} y={10} label={`Shift ${shiftNow(now)}`} w={90} />
    {cam ? <Enlarged cam={cam} close={() => setOpen(null)} /> : <g>
      {USES.map((u, i) => { const xs = [0, 44, 90, 158, 268, 378, 432, 482, 562]; const ws = [38, 40, 62, 104, 104, 48, 44, 74, 92];
        return <Btn key={u} x={610 + xs[i]} y={34} w={ws[i]} h={20} small label={u} on={use === u} onClick={() => setUse(u)} />; })}
      {CAMS.map((c, i) => <Tile key={c.id} cam={c} x={16 + (i % 4) * (W + GAP)} y={62 + Math.floor(i / 4) * RH} w={W} dim={use !== 'All' && c.use !== use} onOpen={() => setOpen(c.id)} />)}
    </g>}
    {/* bottom strip: counts by class and the newest detections */}
    <Panel x={16} y={682} w={500} h={140} title="Violations by class" sub="per hour now, all cameras" />
    {CLASS_ROWS.map(([name, cls, tags, max], i) => { const col = i < 4 ? 0 : 1, row = i % 4; const x = 28 + col * 246, y = 716 + row * 26;
      const v = tags.reduce((s, [a, t]) => s + Math.max(0, m.read(a, t).v ?? 0), 0); const bad = tags.some(([a, t]) => m.read(a, t).st === 'bad');
      const nNow = feed.rows.filter(r => (cls === 'vest' ? ['vest', 'gloves', 'goggles', 'shoes'].includes(r.cls) : cls === 'breach' ? ['breach', 'loiter', 'material', 'gatepass'].includes(r.cls) : r.cls === cls)).length;
      return <g key={cls}>
        <text x={x} y={y} style={T(10.5, 500)}>{name}</text>
        <text x={x + 232} y={y} textAnchor="end" key={m.tick} style={T(11, 700, bad ? 'var(--bad)' : TXT, { fontVariantNumeric: 'tabular-nums' })}>{v.toFixed(1)}<tspan style={T(9, 400, MUT)}> /h · {nNow} now</tspan></text>
        <rect x={x} y={y + 4} width={232} height={5} rx="2" style={{ fill: LINE, opacity: 0.45 }} />
        <rect x={x} y={y + 4} width={232 * clamp(v / max, 0.01, 1)} height={5} rx="2" style={{ fill: bad ? 'var(--bad)' : 'var(--m-edge)' }} />
      </g>; })}
    <Panel x={528} y={682} w={736} h={140} title="Latest detections" sub="click a row to enlarge the camera" />
    <DetRows rows={feed.rows} x={536} y={716} w={720} max={5} onPick={d => setOpen(d.cam)} />
    {!feed.rows.length && <text x={544} y={720} style={T(11.5, 400, MUT)}>No violations in view on the 12 cameras right now.</text>}
  </g>;
}
function CameraWall({ c }) {
  return <Mimic c={c} w={1280} h={832} note="click a camera tile to enlarge · detections refresh every 10 s"><SceneDefs /><WallBody /></Mimic>;
}

/* =====================================================================================
   2. Site safety map
   ===================================================================================== */
const ZRECT = {
  'ZN-PRESS': { x: 80, y: 120, w: 330, h: 270, lx: 92, ly: 138 },
  'ZN-FAB': { x: 440, y: 120, w: 430, h: 190, lx: 452, ly: 138 },
  'ZN-STORES': { x: 440, y: 392, w: 270, h: 176, lx: 452, ly: 410, extra: { x: 722, y: 392, w: 148, h: 76 } },
  'ZN-GATE': { x: 80, y: 588, w: 620, h: 112, lx: 92, ly: 606 },
  'ZN-YARD': { x: 722, y: 482, w: 168, h: 218, lx: 734, ly: 500 },
};
/* camera position, viewing direction (degrees, 0 = east, 90 = south) */
const CAMPOS = {
  'CAM-PS-01': [98, 190, 30], 'CAM-PS-02': [392, 214, 142], 'CAM-PS-03': [96, 360, 0], 'CAM-FB-01': [760, 150, 132], 'CAM-FB-02': [456, 184, 15], 'CAM-FB-03': [856, 290, 200],
  'CAM-ST-01': [458, 486, 0], 'CAM-ST-02': [856, 408, 150], 'CAM-GT-01': [338, 690, 228], 'CAM-GT-02': [640, 650, 140], 'CAM-PM-01': [640, 84, 180], 'CAM-PM-02': [890, 694, 268],
};
function CamIcon({ id }) {
  const m = useMimic(); const [x, y, dir] = CAMPOS[id]; const st = m.assetState(id); const col = stCol(st);
  const L = 74, a0 = ((dir - 24) * Math.PI) / 180, a1 = ((dir + 24) * Math.PI) / 180;
  return <g style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(id); }} role="button" aria-label={id}>
    <path d={`M${x} ${y} L${x + L * Math.cos(a0)} ${y + L * Math.sin(a0)} A${L} ${L} 0 0 1 ${x + L * Math.cos(a1)} ${y + L * Math.sin(a1)} Z`} style={{ fill: st === 'good' ? 'var(--m-edge)' : col, opacity: st === 'good' ? 0.13 : 0.22, stroke: st === 'good' ? 'var(--m-edge)' : col, strokeWidth: 0.8, strokeOpacity: 0.6 }} />
    <g transform={`rotate(${dir} ${x} ${y})`}><rect x={x - 7} y={y - 4.5} width={12} height={9} rx="2" style={{ fill: 'var(--bg)', stroke: st === 'good' ? 'var(--m-edge)' : col, strokeWidth: 1.6 }} /><path d={`M${x + 5} ${y - 3} l5 -2 v10 l-5 -2 z`} style={{ fill: st === 'good' ? 'var(--m-edge)' : col }} /></g>
    {st !== 'good' && <circle cx={x} cy={y} r="11" fill="none" style={{ stroke: col, strokeWidth: 1.4 }} className={st === 'bad' ? 'm-ring bad' : undefined} />}
  </g>;
}
const Bldg = ({ x, y, w, h, label, sub }) => <g><rect x={x} y={y} width={w} height={h} rx="3" className="m-body" style={{ opacity: 0.55 }} /><rect x={x} y={y} width={w} height={h} rx="3" className="m-edge" style={{ strokeWidth: 1 }} />
  {label && <text x={x + w / 2} y={y + h / 2 + (sub ? -2 : 4)} textAnchor="middle" style={T(10.5, 600, MUT)}>{label}</text>}{sub && <text x={x + w / 2} y={y + h / 2 + 11} textAnchor="middle" style={T(9, 400, MUT)}>{sub}</text>}</g>;

function MapBody() {
  const m = useMimic(); const [shift, setShift] = useState('All');
  const nOf = h => (shift === 'All' ? h.n.A + h.n.B + h.n.C : h.n[shift]);
  const heat = HEAT.map(h => ({ ...h, v: nOf(h) })).sort((a, b) => b.v - a.v);
  const vmax = Math.max(1, ...heat.map(h => h.v));
  const camLbl = { 'CAM-PS-01': [-12, 22], 'CAM-PS-02': [-4, -14], 'CAM-PS-03': [0, 20], 'CAM-FB-01': [0, -12], 'CAM-FB-02': [-10, 22], 'CAM-FB-03': [-64, 16], 'CAM-ST-01': [0, 20], 'CAM-ST-02': [-34, -18], 'CAM-GT-01': [12, 6], 'CAM-GT-02': [12, 5], 'CAM-PM-01': [12, 18], 'CAM-PM-02': [-66, 4] };
  return <g>
    <Title x={16} y={24}>Site safety map · Hosur Works</Title>
    <text x={16} y={42} style={T(11, 400, MUT)}>Zones are coloured by live violations and occupancy. Cones show what each camera sees. Circles mark repeat locations in the last 7 days.</text>
    {['All', 'A', 'B', 'C'].map((s, i) => <Btn key={s} x={1000 + i * 66} y={16} w={60} h={24} small label={s === 'All' ? 'All shifts' : `Shift ${s}`} on={shift === s} onClick={() => setShift(s)} />)}

    {/* plot and boundary fence */}
    <rect x={40} y={76} width={860} height={636} rx="4" style={{ fill: 'var(--m-eq-3)', opacity: 0.16 }} />
    <rect x={40} y={76} width={860} height={636} rx="4" fill="none" style={{ stroke: 'var(--m-edge)', strokeWidth: 2.2, strokeDasharray: '10 3 2 3' }} />
    <text x={52} y={92} style={T(9.5, 600, MUT, { letterSpacing: '.08em' })}>BOUNDARY FENCE · 1.9 km</text>
    {/* internal roads */}
    <path d="M60 100 H886 M60 574 H716 M424 100 V574 M716 330 V574 M60 100 V574 M440 330 H886" fill="none" style={{ stroke: 'var(--m-eq)', strokeWidth: 15, strokeLinecap: 'round', opacity: 0.7 }} />
    <path d="M60 100 H886 M60 574 H716 M424 100 V574 M716 330 V574 M440 330 H886" fill="none" style={{ stroke: 'var(--bg)', strokeWidth: 1, strokeDasharray: '8 8', opacity: 0.8 }} />
    {/* zones */}
    {ZONES.map(z => { const r = ZRECT[z.id]; const st = m.assetState(z.id); const col = stCol(st); const occ = m.read(z.id, 'occupancy');
      return <g key={z.id} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(z.id); }}>
        {[r, r.extra].filter(Boolean).map((q, i) => <rect key={i} x={q.x} y={q.y} width={q.w} height={q.h} rx="6" style={{ fill: col, opacity: st === 'good' ? 0.1 : 0.2 }} />)}
        {[r, r.extra].filter(Boolean).map((q, i) => <rect key={'s' + i} x={q.x} y={q.y} width={q.w} height={q.h} rx="6" fill="none" style={{ stroke: col, strokeWidth: st === 'good' ? 1.2 : 2 }} />)}
        <text x={r.lx} y={r.ly} style={T(11.5, 700, TXT, { letterSpacing: '.04em', textTransform: 'uppercase' })}>{z.name}</text>
        <text x={r.lx} y={r.ly + 14} key={m.tick} style={T(10.5, 500, st === 'bad' ? 'var(--bad)' : MUT)}>{Math.round(occ.v ?? 0)} / {z.limit} people · {(m.read(z.id, 'viol_hr').v ?? 0).toFixed(1)} violations/h</text>
      </g>; })}
    {/* buildings and features */}
    <Bldg x={134} y={180} w={52} h={150} label="P1–P3" /><Bldg x={268} y={196} w={98} h={96} label="Press 4" sub="robot cell" />
    <rect x={262} y={190} width={110} height={108} rx="3" fill="none" style={{ stroke: 'var(--bad)', strokeWidth: 1.2, strokeDasharray: '4 3' }} />
    <path d="M96 356 H396" fill="none" style={{ stroke: '#3f9960', strokeWidth: 7, opacity: 0.45 }} /><text x={240} y={376} style={T(9, 400, MUT)}>marked walkway · main aisle</text>
    <Bldg x={470} y={190} w={110} h={70} label="Grinding" /><Bldg x={610} y={200} w={170} h={64} label="Welding W-1 to W-8" />
    <path d="M452 286 H858" fill="none" style={{ stroke: '#b58a2a', strokeWidth: 4, opacity: 0.7 }} /><text x={456} y={302} style={T(9, 400, MUT)}>EOT crane gantry</text>
    {[0, 1, 2, 3].map(i => <Bldg key={i} x={470} y={428 + i * 32} w={210} h={18} label={i === 1 ? 'Racks · aisle C below' : ''} />)}
    <path d="M458 486 H700" fill="none" style={{ stroke: '#3f9960', strokeWidth: 5, opacity: 0.4 }} />
    <Bldg x={736} y={410} w={120} h={46} label="Paint & thinner" />
    <Bldg x={104} y={632} w={160} h={56} label="Gate 2 · time office" sub="5 turnstiles" /><Bldg x={400} y={630} w={110} h={54} label="Security" sub="control room" />
    <path d="M540 712 H620" style={{ stroke: 'var(--bg)', strokeWidth: 6 }} /><path d="M540 706 V718 M620 706 V718" style={{ stroke: 'var(--m-edge)', strokeWidth: 2 }} /><text x={580} y={732} textAnchor="middle" style={T(10, 600, MUT)}>Gate 3 · material</text>
    <path d="M150 712 H240" style={{ stroke: 'var(--bg)', strokeWidth: 6 }} /><path d="M150 706 V718 M240 706 V718" style={{ stroke: 'var(--m-edge)', strokeWidth: 2 }} /><text x={195} y={732} textAnchor="middle" style={T(10, 600, MUT)}>Gate 2 · people</text>
    {[0, 1, 2].map(i => <Bldg key={i} x={740} y={530 + i * 52} w={66} h={38} label={`Bin ${i + 4}`} />)}<Bldg x={822} y={612} w={56} h={70} label="FG" />
    <Bldg x={80} y={420} w={330} h={132} label="Admin, canteen and training" sub="not analysed" />
    <Bldg x={456} y={84} w={116} h={26} label="Transformer yard" />
    {/* heat of repeat locations */}
    {heat.filter(h => h.v > 0).map(h => { const rr = 16 + 30 * Math.sqrt(h.v / vmax); return <g key={h.id} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(h.cam); }}>
      <circle cx={h.x} cy={h.y} r={rr} fill="url(#sf-heat)" /><circle cx={h.x} cy={h.y} r={9} style={{ fill: 'var(--bg)', stroke: 'var(--bad)', strokeWidth: 1.4 }} />
      <text x={h.x} y={h.y + 3.5} textAnchor="middle" style={T(9.5, 700, 'var(--bad)')}>{h.v}</text></g>; })}
    {/* cameras */}
    {CAMS.map(c => <CamIcon key={c.id} id={c.id} />)}
    {CAMS.map(c => { const [x, y] = CAMPOS[c.id]; const [dx, dy] = camLbl[c.id]; return <text key={c.id} x={x + dx} y={y + dy} className="m-id" style={{ fontSize: 9 }}>{c.id.slice(4)}</text>; })}
    {/* legend on the map */}
    <g transform="translate(52 752)"><circle cx="6" cy="0" r="6" fill="url(#sf-heat)" /><circle cx="6" cy="0" r="3" style={{ fill: 'var(--bg)', stroke: 'var(--bad)' }} /><text x="18" y="4" style={T(10, 400, MUT)}>repeat location (events in 7 days)</text>
      <path d="M214 0 l16 -6 v12 z" style={{ fill: 'var(--m-edge)', opacity: 0.3 }} /><text x="236" y="4" style={T(10, 400, MUT)}>camera view</text>
      <rect x="312" y="-5" width="14" height="10" rx="2" style={{ fill: 'var(--bad)', opacity: 0.25, stroke: 'var(--bad)' }} /><text x="332" y="4" style={T(10, 400, MUT)}>zone above a limit</text>
      <path d="M440 0 h20" style={{ stroke: '#3f9960', strokeWidth: 5, opacity: 0.5 }} /><text x="466" y="4" style={T(10, 400, MUT)}>marked walkway</text>
      <text x="566" y="4" style={T(10, 400, MUT)}>faces blurred · people are anonymous IDs and groups</text></g>

    {/* right panel */}
    <Panel x={916} y={56} w={348} h={206} title="Zones · live" sub="click a row for the zone" />
    <text x={1096} y={92} textAnchor="end" style={T(9.5, 400, MUT)}>vs limit</text><text x={1146} y={92} textAnchor="end" style={T(9.5, 400, MUT)}>Viol./h</text><text x={1200} y={92} textAnchor="end" style={T(9.5, 400, MUT)}>Near miss</text><text x={1252} y={92} textAnchor="end" style={T(9.5, 400, MUT)}>PPE %</text>
    {ZONES.map((z, i) => { const y = 114 + i * 30; const st = m.assetState(z.id); const op = m.read(z.id, 'occ_pct');
      return <g key={z.id} style={{ cursor: 'pointer' }} onClick={() => m.select(z.id)}>
        <circle cx={932} cy={y - 4} r="4.5" style={{ fill: stCol(st) }} /><text x={944} y={y} style={T(11, 600)}>{z.name}</text>
        <rect x={944} y={y + 5} width={114} height={5} rx="2" style={{ fill: LINE, opacity: 0.45 }} /><rect x={944} y={y + 5} width={114 * clamp((op.v ?? 0) / 150, 0, 1)} height={5} rx="2" style={{ fill: op.st === 'bad' ? 'var(--bad)' : op.st === 'warn' ? '#e8a317' : 'var(--m-edge)' }} />
        <line x1={944 + 76} y1={y + 2} x2={944 + 76} y2={y + 13} style={{ stroke: 'var(--bad)', strokeWidth: 1.4 }} />
        <TVal a={z.id} t="occ_pct" x={1096} y={y} dec={0} unit />
        <TVal a={z.id} t="viol_hr" x={1146} y={y} dec={1} /><TVal a={z.id} t="near_miss" x={1200} y={y} dec={1} /><TVal a={z.id} t="compliance" x={1252} y={y} dec={1} />
      </g>; })}
    <Panel x={916} y={274} w={348} h={270} title="Repeat locations" sub={`last 7 days · ${shift === 'All' ? 'all shifts' : 'shift ' + shift}`} />
    {heat.map((h, i) => { const y = 316 + i * 32; return <g key={h.id} style={{ cursor: 'pointer' }} onClick={() => m.select(h.cam)}>
      <text x={930} y={y} style={T(11, 600)}>{h.label}</text><text x={1252} y={y} textAnchor="end" style={T(11.5, 700, h.v > 20 ? 'var(--bad)' : TXT, { fontVariantNumeric: 'tabular-nums' })}>{h.v}</text>
      <text x={930} y={y + 13} style={T(9.5, 400, MUT)}>{RULES[h.rule].label} · {h.cam}</text>
      <rect x={1130} y={y + 6} width={122} height={5} rx="2" style={{ fill: LINE, opacity: 0.45 }} /><rect x={1130} y={y + 6} width={122 * (h.v / vmax)} height={5} rx="2" style={{ fill: h.v > 20 ? 'var(--bad)' : 'var(--m-edge)' }} />
    </g>; })}
    <Panel x={916} y={556} w={348} h={196} title="Vision system" sub="security control room" />
    <Val a="EDGE-01" t="gpu_util" x={930} y={588} w={104} label="GPU utilisation" /><Val a="EDGE-01" t="latency" x={1040} y={588} w={104} label="Inference latency" /><Val a="EDGE-01" t="streams" x={1150} y={588} w={102} label="Streams analysed" dec={0} />
    <Val a="NVR-01" t="cams_online" x={930} y={632} w={104} label="Cameras online" dec={0} /><Val a="NVR-01" t="retention" x={1040} y={632} w={104} label="Video retention" /><Val a="CAM-FB-02" t="conf" x={1150} y={632} w={102} label="FB-02 confidence" />
    {wrap('CCTV → VMS / NVR (RTSP) → edge AI server on site → I/O Connect, outbound only → platform. Access control, HR / contractor, EHS and ERP are read over API.', 62).map((l, i) => <text key={i} x={930} y={690 + i * 14} style={T(10.5, 400, MUT)}>{l}</text>)}
  </g>;
}
function SiteMap({ c }) {
  return <Mimic c={c} w={1280} h={772} note="click a zone, camera or repeat location · shift filter changes the repeat locations"><SceneDefs /><MapBody /></Mimic>;
}

/* =====================================================================================
   3. Violation review
   ===================================================================================== */
/** When an incident happened: fixed clock time (today, or yesterday if that time is still ahead) or minutes ago. */
function whenOf(inc, now) {
  if (!inc.at) return now - inc.minutesAgo * 60e3;
  const [h, mi] = istClock(now).split(':').map(Number), [ah, am] = inc.at.split(':').map(Number);
  let d = h * 60 + mi - (ah * 60 + am); if (d < 0) d += 1440;
  return now - d * 60e3;
}
const agoTxt = min => (min < 60 ? `${Math.round(min)} min ago` : `${Math.floor(min / 60)} h ${Math.round(min % 60)} min ago`);
const OWNERS = ['Zone safety officer', 'Shift in-charge', 'Contractor supervisor', 'Security control room'];
const ACTIONS = ['Work stopped', 'Counselled on the spot', 'PPE issued', 'Toolbox talk', 'Contractor notice', 'Layout / guarding change'];
const STATUS = { new: ['New', 'var(--bad)'], ack: ['Acknowledged', '#b7791f'], assigned: ['Assigned', BRAND], closed: ['Closed', '#2f9e5b'], false: ['False alert', 'var(--m-edge)'] };

function Snapshot({ inc, x, y, w }) {
  const m = useMimic(); const cam = CAM_BY_ID[inc.cam]; const h = (w * SH) / SW;
  const { det, person, haze, hot } = useMemo(() => {
    const read = t => m.read(cam.id, t);
    const d = detect(cam, read, 'inc-' + inc.id);
    const p = inc.rule === 'crowd' ? null : forceViolation(d, inc.rule, { id: inc.track, group: inc.group, conf: inc.conf, ...(inc.lowConf ? { vest: true } : {}) });
    const cf = read('conf').v ?? 93;
    return { det: d, person: p, haze: clamp((88 - cf) / 42, 0, 0.6), hot: true };
  }, [inc.id]); // eslint-disable-line
  const when = whenOf(inc, m.c.db.now);
  const stamp = inc.at ? `${istDate(when)} ${inc.at}:37` : `${istDate(when)} ${istClock(when)}`;
  const b = person && boxOf(person);
  const crop = b && { x: b.x - b.w * 0.5, y: b.y - b.h * 0.12, w: b.w * 2, h: b.h * 1.24 };
  const cw = 104, ch = crop ? (cw * crop.h) / crop.w : 0;
  return <g>
    <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${SW} ${SH}`}><CameraView cam={cam} det={det} hot={hot} haze={haze} big stamp={stamp} focus={person?.id} /></svg>
    <rect x={x} y={y} width={w} height={h} fill="none" style={{ stroke: sevCol(inc.sev), strokeWidth: 2 }} />
    {crop && (() => { const hh = Math.min(ch, 190), ix = person.x > SW / 2 ? x + 10 : x + w - cw - 10, iy = y + h - hh - 10; return <g>
      <svg x={ix} y={iy} width={cw} height={hh} viewBox={`${crop.x} ${crop.y} ${crop.w} ${crop.h}`} preserveAspectRatio="xMidYMid slice"><CameraView cam={cam} det={det} hot={hot} haze={haze} big plain focus={person.id} /></svg>
      <rect x={ix} y={iy} width={cw} height={hh} fill="none" style={{ stroke: '#f2f5f7', strokeWidth: 1.5 }} />
      <rect x={ix} y={iy + hh - 16} width={cw} height={16} fill="#10151a" opacity=".85" /><text x={ix + cw / 2} y={iy + hh - 4.5} textAnchor="middle" style={{ fontSize: 9.5, fontWeight: 600, fill: '#f2f5f7' }}>Crop · face blurred</text>
    </g>; })()}
  </g>;
}

function ReviewBody() {
  const m = useMimic(); const app = useApp();
  const [sel, setSel] = useState(INCIDENTS[0].id); const [state, setState] = useState({});
  const inc = INCIDENTS.find(i => i.id === sel); const cam = CAM_BY_ID[inc.cam]; const asset = m.c.db.assetById[cam.id];
  const stOf = id => state[id] || { status: 'new', owner: null, actions: [], log: [] };
  const s = stOf(sel);
  const upd = (patch, line, toast) => { setState(p => { const cur = p[sel] || { status: 'new', owner: null, actions: [], log: [] }; return { ...p, [sel]: { ...cur, ...patch, log: line ? [...cur.log, [istClock().slice(0, 5), line]] : cur.log } }; }); toast && app.toast(toast); };
  const when = i => whenOf(i, m.c.db.now); const shiftOf = i => i.shift || shiftNow(when(i));
  const rd = m.read(cam.id, inc.tag);
  const hist = useMemo(() => m.c.db.history(cam.id, inc.tag, m.c.db.anchor - 14 * D, m.c.db.anchor, 'day').points, [sel]); // eslint-disable-line
  const hv = hist.map(p => p.v), lim = rd.def?.hi ?? rd.def?.lo, hmax = Math.max(...hv, lim || 0) * 1.1, hmin = rd.def?.lo != null && rd.def?.hi == null ? Math.min(...hv, lim) * 0.92 : 0;
  const counts = INCIDENTS.reduce((o, i) => { const k = stOf(i.id).status; o[k] = (o[k] || 0) + 1; return o; }, {});
  const CX = 292, CW = 600, CH = (CW * SH) / SW, RX = 908, RW = 356;
  const closed = s.status === 'closed' || s.status === 'false';
  const rows = [['Rule', RULES[inc.rule].name], ['Zone', asset.area.name], ['Camera', `${cam.id} · ${cam.loc}`], ['Time', `${istDate(when(inc))} ${inc.at || istClock(when(inc)).slice(0, 5)} · shift ${shiftOf(inc)}`],
    ['Group', GROUPS[inc.group] || inc.group], ['Track ID', `${inc.track} (anonymous)`], ['Confidence', inc.conf.toFixed(2) + (inc.lowConf ? ' · held for review' : '')], ['Site rule', inc.policy]];
  return <g>
    <Title x={16} y={24}>Violation review · evidence and action</Title>
    <text x={16} y={42} style={T(11, 400, MUT)}>{PRIVACY} No face recognition is used.</text>
    <Chip x={936} y={10} label={`${counts.new || 0} new`} col="var(--bad)" w={64} /><Chip x={1006} y={10} label={`${(counts.ack || 0) + (counts.assigned || 0)} in progress`} col="#b7791f" w={104} /><Chip x={1116} y={10} label={`${(counts.closed || 0) + (counts.false || 0)} closed`} col="#2f9e5b" w={72} />
    <text x={1264} y={23} textAnchor="end" style={T(10.5, 400, MUT)}>MTTA 6.5 min</text>

    {/* queue */}
    {INCIDENTS.map((i, k) => { const y = 56 + k * 96; const on = i.id === sel; const st = STATUS[stOf(i.id).status];
      return <g key={i.id} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setSel(i.id); }} role="button">
        <rect x={16} y={y} width={260} height={88} rx="7" style={{ fill: 'var(--bg)', stroke: on ? BRAND : LINE, strokeWidth: on ? 2.2 : 1 }} />
        <rect x={16} y={y + 8} width={4} height={72} rx="2" fill={sevCol(i.sev)} />
        <text x={30} y={y + 20} style={T(12, 700)}>{RULES[i.rule].name.slice(0, 30)}</text>
        <text x={30} y={y + 37} style={T(10.5, 500, MUT, { fontFamily: 'var(--mono)' })}>{i.cam}<tspan style={{ fontFamily: 'var(--font)' }}> · {CAM_BY_ID[i.cam].loc.slice(0, 22)}</tspan></text>
        <text x={30} y={y + 53} style={T(10.5, 400, MUT)}>{i.group} · shift {shiftOf(i)} · {agoTxt((m.c.db.now - when(i)) / 60e3)}</text>
        <Chip x={30} y={y + 62} label={st[0]} col={st[1]} />
        <text x={266} y={y + 75} textAnchor="end" style={T(10, 400, MUT, { fontFamily: 'var(--mono)' })}>{i.id}</text>
      </g>; })}
    <text x={16} y={646} style={T(10.5, 400, MUT)}>Alerts come from the edge AI server with a</text><text x={16} y={660} style={T(10.5, 400, MUT)}>snapshot and a 20 s clip. Actions are logged in</text><text x={16} y={674} style={T(10.5, 400, MUT)}>the EHS incident system.</text>
    <Btn x={16} y={690} w={126} label="Camera wall" onClick={() => app.nav('artefactory/safety-mimic-camera-wall')} /><Btn x={150} y={690} w={126} label="Site map" onClick={() => app.nav('artefactory/safety-mimic-site-map')} />

    {/* evidence */}
    <Snapshot key={sel} inc={inc} x={CX} y={56} w={CW} />
    {wrap(inc.what, 104).slice(0, 2).map((l, i) => <text key={i} x={CX} y={56 + CH + 18 + i * 15} style={T(11.5, 500)}>{l}</text>)}
    <Panel x={CX} y={438} w={CW} h={150} title="Similar past events" sub="same camera or rule" />
    {inc.past.map((p, i) => { const y = 478 + i * 21; return <g key={i}>
      <text x={CX + 14} y={y} style={T(10.5, 400, MUT, { fontVariantNumeric: 'tabular-nums' })}>{p[0] === 0 ? 'Today' : p[0] === 1 ? 'Yesterday' : p[0] > 30 ? `${Math.round(p[0] / 30)} months ago` : `${p[0]} days ago`}</text>
      <text x={CX + 104} y={y} style={T(10.5, 600)}>{p[1]}</text><text x={CX + 128} y={y} style={T(10.5, 600, TXT, { fontFamily: 'var(--mono)' })}>{p[2]}</text>
      <text x={CX + 214} y={y} style={T(10.5, 400)}>{p[3].slice(0, 34)}</text><text x={CX + CW - 14} y={y} textAnchor="end" style={T(10.5, 500, /Not ack|no action|Below/.test(p[4]) ? '#b7791f' : MUT)}>{p[4]}</text></g>; })}
    <Panel x={CX} y={600} w={CW} h={152} title={`Last 14 days · ${(rd.def?.name || inc.tag).slice(0, 44)}`} sub={`${cam.id} · daily mean`} />
    {hist.map((p, i) => { const bw = (CW - 110) / hist.length, bx = CX + 16 + i * bw; const f = clamp((p.v - hmin) / (hmax - hmin || 1), 0.02, 1); const bad = rd.def?.hi != null ? p.v > rd.def.hi : rd.def?.lo != null && p.v < rd.def.lo;
      return <rect key={i} x={bx} y={736 - 92 * f} width={bw - 4} height={92 * f} rx="2" style={{ fill: bad ? 'var(--bad)' : 'var(--m-edge)', opacity: bad ? 0.85 : 0.55 }} />; })}
    {lim != null && <g><line x1={CX + 14} y1={736 - 92 * clamp((lim - hmin) / (hmax - hmin || 1), 0, 1)} x2={CX + CW - 96} y2={736 - 92 * clamp((lim - hmin) / (hmax - hmin || 1), 0, 1)} style={{ stroke: 'var(--bad)', strokeWidth: 1.2, strokeDasharray: '5 3' }} />
      <text x={CX + 18} y={736 - 92 * clamp((lim - hmin) / (hmax - hmin || 1), 0, 1) - 4} style={T(9.5, 600, 'var(--bad)')}>limit {lim} {rd.unit}</text></g>}
    <Val a={cam.id} t={inc.tag} x={CX + CW - 92} y={700} w={80} label="Now" />

    {/* details */}
    <Panel x={RX} y={56} w={RW} h={242} title={inc.id} sub={STATUS[s.status][0]} />
    {rows.map(([k, v], i) => <g key={k}><text x={RX + 14} y={102 + i * 25} style={T(10.5, 400, MUT)}>{k}</text>
      {wrap(v, 40).slice(0, 2).map((l, j) => <text key={j} x={RX + 92} y={102 + i * 25 + j * 11 - (wrap(v, 40).length > 1 ? 5 : 0)} style={T(wrap(v, 40).length > 1 ? 10 : 11, 600)}>{l}</text>)}</g>)}
    {/* actions */}
    <Panel x={RX} y={310} w={RW} h={442} title="Action" sub={s.owner ? `owner: ${s.owner}` : 'not assigned'} />
    <Btn x={RX + 14} y={340} w={106} label={s.status === 'new' ? 'Acknowledge' : 'Acknowledged ✓'} pri={s.status === 'new'} onClick={() => s.status === 'new' && upd({ status: 'ack' }, 'Acknowledged by shift safety officer', 'Acknowledged. Time to acknowledge is recorded.')} />
    <Btn x={RX + 126} y={340} w={100} label="False alert" danger on={s.status === 'false'} onClick={() => !closed && upd({ status: 'false' }, 'Marked false alert · sent to model feedback', 'Marked as false alert. The frame is added to the retraining set.')} />
    <Btn x={RX + 232} y={340} w={110} label="Asset details" onClick={() => m.select(cam.id)} />
    <text x={RX + 14} y={388} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>ASSIGN TO</text>
    {OWNERS.map((o, i) => <Btn key={o} x={RX + 14 + (i % 2) * 168} y={396 + Math.floor(i / 2) * 30} w={160} h={24} small label={o} on={s.owner === o} onClick={() => !closed && upd({ owner: o, status: s.status === 'new' || s.status === 'ack' ? 'assigned' : s.status }, `Assigned to ${o}`, `Assigned to ${o}. Alert sent by app and SMS.`)} />)}
    <text x={RX + 14} y={476} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>ACTION TAKEN</text>
    {ACTIONS.map((a, i) => <Btn key={a} x={RX + 14 + (i % 2) * 168} y={484 + Math.floor(i / 2) * 30} w={160} h={24} small label={a} on={s.actions.includes(a)} onClick={() => !closed && upd({ actions: s.actions.includes(a) ? s.actions.filter(q => q !== a) : [...s.actions, a] }, s.actions.includes(a) ? null : `Action: ${a}`)} />)}
    <Btn x={RX + 14} y={582} w={328} h={28} label={s.status === 'closed' ? 'Closed ✓' : s.actions.length ? `Close with ${s.actions.length} action${s.actions.length > 1 ? 's' : ''}` : 'Close (choose an action first)'} pri={!closed && s.actions.length > 0}
      onClick={() => { if (closed) return; if (!s.actions.length) return app.toast('Choose at least one action taken before closing.'); upd({ status: 'closed' }, 'Closed · logged in EHS system', 'Closed and logged in the EHS incident system.'); }} />
    <text x={RX + 14} y={634} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>LOG</text>
    <text x={RX + 14} y={652} style={T(10.5, 400, MUT)}><tspan style={{ fontVariantNumeric: 'tabular-nums' }}>{inc.at || istClock(when(inc)).slice(0, 5)}</tspan>  Alert raised · snapshot and clip saved</text>
    {s.log.slice(-5).map((l, i) => <text key={i} x={RX + 14} y={668 + i * 16} style={T(10.5, 400)}><tspan style={{ fill: MUT, fontVariantNumeric: 'tabular-nums' }}>{l[0]}</tspan>  {l[1].slice(0, 46)}</text>)}
  </g>;
}
function IncidentReview({ c }) {
  return <Mimic c={c} w={1280} h={764} legend note="buttons keep their state on this screen only"><SceneDefs /><ReviewBody /></Mimic>;
}

export default { 'camera-wall': CameraWall, 'site-map': SiteMap, 'incident-review': IncidentReview };
