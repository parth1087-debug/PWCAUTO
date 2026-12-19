/* New Vision Safety (Suryansh Agrochem & Power, Lapanga Works): boards built on REAL evidence clips from Faclon I/O Vision.
   Every image and video is a real clip on the public evidence store; the site, camera names, zones and the numbers that are not
   counted from the clips are demo data. Videos play in the page (muted, controls); a clip the browser cannot play shows its frame. */
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Mimic, Title, useMimic } from './kit.jsx';
import { T, MUT, TXT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, TVal, EventCard } from './cables-ui.jsx';
import { Card, Tag } from '../components/ui.jsx';
import { Css as TxaCss, Tiles } from './textiles-agents-ui.jsx';
import { makeBoards } from './gen-board.jsx';
import { VideoWall } from './video-wall.jsx';
import { days, months, cats, DAY } from '../shared/analytics/gen.js';
import { CAMS, ZONES, USES, USE_ORDER, EVIDENCE, byUse, byCam, anpr, SPEEDS, SPEED_LIMIT, hm, hms, dm, dmy, hourOf } from '../shared/vision/newsafety-model.js';

const nf = (v, d = 0) => (v == null || Number.isNaN(v) ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }));
const sevCol = s => (s === 'bad' ? 'var(--bad)' : s === 'warn' ? WARN : s === 'good' ? GOOD : 'var(--m-edge)');
const fileOf = u => (u ? u.split('/').pop() : '');
const NOTE = 'Real clips from Faclon I/O Vision deployments. Site, camera names and zones are demo data.';
const dur = ms => { const m = Math.round(ms / 60e3); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
const PLATE_OK = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;

const CSS = `
.ns { display: grid; gap: 16px; } .ns > * { min-width: 0; }
.ns-note { font-size: 12px; color: var(--muted); }
.ns-thumbs { display: grid; grid-template-columns: repeat(auto-fill, minmax(176px, 1fr)); gap: 10px; }
.ns-th { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: var(--bg); cursor: pointer; padding: 0; text-align: left; font: inherit; color: inherit; display: flex; flex-direction: column; min-width: 0; }
.ns-th:hover, .ns-th:focus-visible { border-color: var(--brand); outline: none; }
.ns-th.on { border-color: var(--brand); box-shadow: 0 0 0 1px var(--brand); }
.ns-th .im { position: relative; aspect-ratio: 16 / 9; background: #0d1117; overflow: hidden; }
.ns-th img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ns-th .sv { position: absolute; left: 0; top: 0; bottom: 0; width: 4px; }
.ns-th .pl { position: absolute; right: 6px; bottom: 6px; background: rgba(0,0,0,.62); color: #fff; font-size: 10.5px; border-radius: 4px; padding: 1px 6px; }
.ns-th .cap { padding: 6px 9px 7px; font-size: 11.5px; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ns-th .cap b { font-weight: 600; } .ns-th .cap span { color: var(--muted); }
.ns-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.ns-chip { border: 1px solid var(--line); background: var(--bg); color: var(--text-2); border-radius: 999px; font: inherit; font-size: 12px; padding: 4px 11px; cursor: pointer; }
.ns-chip.on { background: var(--brand); border-color: var(--brand); color: #fff; }
.ns-chip small { opacity: .75; margin-left: 4px; font-variant-numeric: tabular-nums; }
.ns-vid { background: #0d1117; display: flex; align-items: center; justify-content: center; border-radius: 8px; overflow: hidden; }
.ns-vid video, .ns-vid > img { width: 100%; max-height: 64vh; display: block; object-fit: contain; background: #0d1117; }
.ns-fb { position: relative; width: 100%; } .ns-fb img { width: 100%; max-height: 64vh; object-fit: contain; display: block; }
.ns-fb .msg { position: absolute; left: 8px; right: 8px; bottom: 8px; background: rgba(0,0,0,.7); color: #fff; font-size: 11.5px; padding: 5px 8px; border-radius: 5px; }
.ns-meta { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.ns-meta td { padding: 6px 0; border-bottom: 1px solid var(--line); vertical-align: top; }
.ns-meta td:first-child { color: var(--muted); width: 104px; padding-right: 10px; white-space: nowrap; }
.ns-meta td.f { font-family: var(--mono); font-size: 11px; word-break: break-all; }
.ns-modal { position: fixed; inset: 0; background: rgba(8,12,18,.66); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 24px; }
.ns-mbox { background: var(--bg); border-radius: 12px; width: min(1200px, 100%); max-height: calc(100vh - 48px); overflow: auto; display: grid; grid-template-columns: minmax(0, 1fr) 320px; box-shadow: 0 20px 60px rgba(0,0,0,.4); }
.ns-mbox .l { padding: 14px; } .ns-mbox .r { padding: 14px 18px 16px 4px; display: flex; flex-direction: column; gap: 10px; }
.ns-mbox h3 { margin: 0; font-size: 15px; } .ns-mbox .nav { display: flex; gap: 6px; margin-top: auto; }
.ns-feed { display: grid; grid-template-columns: minmax(0, 1fr) minmax(380px, 460px); gap: 16px; align-items: start; }
.ns-list { display: flex; flex-direction: column; max-height: 640px; overflow: auto; }
.ns-row { display: grid; grid-template-columns: 4px 92px 104px minmax(0, 1fr) 58px; gap: 10px; align-items: center; padding: 6px 8px 6px 0; border-bottom: 1px solid var(--line); cursor: pointer; font-size: 12.5px; background: none; border-left: 0; border-right: 0; border-top: 0; text-align: left; color: inherit; font-family: inherit; width: 100%; }
.ns-row:hover { background: var(--hover, rgba(127,127,127,.06)); } .ns-row.on { background: var(--brand-soft, rgba(30,100,220,.08)); }
.ns-row .sv { width: 4px; height: 30px; border-radius: 2px; } .ns-row .t { font-variant-numeric: tabular-nums; color: var(--text-2); line-height: 1.3; }
.ns-row .w { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.3; } .ns-row .w span { color: var(--muted); }
.ns-row img { width: 58px; height: 33px; object-fit: cover; border-radius: 3px; display: block; background: #0d1117; }
.ns-sticky { position: sticky; top: 8px; }
.ns-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.ns-tb th { text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); padding: 6px 14px 8px 0; border-bottom: 1px solid var(--line); white-space: nowrap; }
.ns-tb td { padding: 5px 14px 5px 0; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ns-tb .pl { font-family: var(--mono); font-weight: 600; } .ns-tb img { width: 96px; height: 54px; object-fit: cover; border-radius: 4px; display: block; cursor: zoom-in; background: #0d1117; }
.ns-tb .n { text-align: right; }
.ns-dir { display: inline-block; font-size: 10.5px; font-weight: 700; border-radius: 4px; padding: 1px 7px; border: 1px solid var(--line); color: var(--text-2); }
.ns-dir.in { color: var(--brand); border-color: var(--brand); }
.ns-tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; }
.ns-tools input { border: 1px solid var(--line); border-radius: 6px; padding: 5px 9px; font: inherit; font-size: 12.5px; background: var(--bg); color: var(--text); width: 170px; }
.ns-pg { display: flex; gap: 8px; align-items: center; justify-content: flex-end; margin-top: 10px; font-size: 12px; color: var(--muted); }
@media (max-width: 1180px) { .ns-feed { grid-template-columns: minmax(0, 1fr); } .ns-mbox { grid-template-columns: minmax(0, 1fr); } .ns-mbox .r { padding: 0 16px 16px; } }
`;
const Css = () => <><TxaCss /><style>{CSS}</style></>;

/* =====================================================================================
   Media: one clip (video, or its frame when the browser cannot play it), thumbnails and the clip window
   ===================================================================================== */
/** Video of a clip with controls, muted. A clip without video (plate read) or one that fails to play shows its image. */
export function Clip({ c, autoPlay }) {
  const [err, setErr] = useState(c.plays === false);
  useEffect(() => { setErr(c.plays === false); }, [c.id, c.plays]);
  if (!c.vid) return <div className="ns-vid"><img src={c.img} alt={c.alt || 'Evidence image'} /></div>;
  if (err) return <div className="ns-vid"><div className="ns-fb"><img src={c.img} alt={`Evidence frame · ${USES[c.use]?.label || ''}`} />
    <div className="msg">{c.plays === false ? `The clip is ${c.why || 'in a format'} that browsers cannot play. The evidence frame is shown; open the file to play it in a media player.` : 'The clip did not load. The evidence frame is shown.'}</div></div></div>;
  return <div className="ns-vid"><video key={c.vid} src={c.vid} poster={c.img} controls muted playsInline preload="metadata" autoPlay={autoPlay} data-clip={c.id}
    ref={el => { if (el) el.muted = true; }} onError={() => setErr(true)} /></div>;
}
function Meta({ c }) {
  const rows = c.lp ? [['Plate', c.lp], ['Time', `${dmy(c.t)} · ${hms(c.t)} IST`], ['Direction', c.dir === 'in' ? 'Entry' : 'Exit'], ['Camera', `${c.cam} · ${CAMS[c.cam].name}`], ['Reads in pass', c.reads], ['Algorithm', 'ANPR'], ['Image file', fileOf(c.img), 'f']]
    : [['Time', `${dmy(c.t)} · ${hms(c.t)} IST`], ['Shift', `${c.shift} · ${c.shift === 'A' ? '06–14' : c.shift === 'B' ? '14–22' : '22–06'}`], ['Camera', `${c.cam} · ${c.camName}`], ['Zone', c.zoneName],
      ['Use case', USES[c.use].label], ['Rule', c.rule], ...(c.speed ? [['Speed', `${nf(c.speed, 2)} km/h · limit ${SPEED_LIMIT}`]] : []), ['Algorithm', c.algo],
      ['Time from', c.tf === 'epoch' ? 'alert time in the file name' : c.tf === 'overlay' ? 'time on the video overlay' : 'date and time in the file name'],
      ...(c.raw ? [['Source camera', c.raw, 'f']] : []), ['Video file', fileOf(c.vid), 'f']];
  return <table className="ns-meta"><tbody>{rows.map(([k, v, f]) => <tr key={k}><td>{k}</td><td className={f || ''}>{v}</td></tr>)}</tbody></table>;
}
/** The clip window: video, time, camera, zone and algorithm. Arrow keys move through the list. */
function ClipModal({ list, at, onClose }) {
  const [i, setI] = useState(at);
  const c = list[i];
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') setI(x => Math.min(list.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI(x => Math.max(0, x - 1)); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [list.length, onClose]);
  if (!c) return null;
  const title = c.lp ? `Plate ${c.lp}` : `${USES[c.use].label} · ${c.cam}`;
  return createPortal(<div className="ns-modal" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
    <div className="ns-mbox" onClick={e => e.stopPropagation()}>
      <div className="l"><Clip c={c} autoPlay /></div>
      <div className="r">
        <div className="row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: sevCol(c.lp ? 'none' : USES[c.use].sev) }} /><h3>{title}</h3>
          <button className="btn sm" style={{ marginLeft: 'auto' }} onClick={onClose} aria-label="Close">Close</button></div>
        <Meta c={c} />
        <div className="ns-note">{NOTE}</div>
        <div className="nav"><button className="btn sm" disabled={i === 0} onClick={() => setI(i - 1)}>← Newer</button><span className="ns-note" style={{ alignSelf: 'center' }}>{i + 1} of {list.length}</span>
          <button className="btn sm" disabled={i >= list.length - 1} onClick={() => setI(i + 1)}>Older →</button>
          <a className="btn sm" style={{ marginLeft: 'auto' }} href={c.vid || c.img} target="_blank" rel="noreferrer">Open file</a></div>
      </div>
    </div>
  </div>, document.body);
}
function Thumb({ c, on, onClick }) {
  return <button className={`ns-th ${on ? 'on' : ''}`} onClick={onClick} title={`${USES[c.use].label} · ${c.camName} · ${dmy(c.t)} ${hm(c.t)}`}>
    <div className="im"><img src={c.img} alt={`${USES[c.use].label} at ${c.camName}`} loading="lazy" /><i className="sv" style={{ background: sevCol(USES[c.use].sev) }} />
      <span className="pl">{c.plays === false ? 'frame only' : c.speed ? `${nf(c.speed, 1)} km/h ▶` : '▶ clip'}</span></div>
    <div className="cap"><b>{dm(c.t)} · {hm(c.t)}</b> <span>· {c.cam.replace('CAM-', '')} · {USES[c.use].label}</span></div>
  </button>;
}
/** Thumbnail grid of clips; a click opens the clip window. */
export function Strip({ clips, max = 12 }) {
  const [open, setOpen] = useState(null);
  const list = clips.slice(0, max);
  return <div>
    <div className="ns-thumbs">{list.map((c, i) => <Thumb key={c.id} c={c} onClick={() => setOpen(i)} />)}</div>
    {clips.length > max && <div className="ns-note" style={{ marginTop: 8 }}>{clips.length - max} more in the evidence gallery.</div>}
    {open != null && <ClipModal list={list} at={open} onClose={() => setOpen(null)} />}
  </div>;
}
const strip = (title, clips, max = 12, sub) => ({ title, sub: sub || `${clips.length} real clips · newest first · click to play`, kind: 'node', node: <Strip clips={clips} max={max} /> });

/* =====================================================================================
   1. Site map: zones, cameras with their live state and evidence, the clip of the picked camera
   ===================================================================================== */
const PX = 16, PY = 44; // plan origin on the board
const ZONE_RECTS = [
  ['lab', 20, 30, 250, 200], ['fp', 300, 30, 340, 200], ['tf', 670, 30, 200, 330], ['adm', 20, 260, 420, 200], ['tf', 670, 380, 200, 110],
];
function SitePlan({ sel, setSel }) {
  const m = useMimic();
  const X = x => PX + x, Y = y => PY + y;
  return <g>
    <rect x={PX} y={PY} width={880} height={590} rx="8" style={{ fill: 'var(--m-bg-2, transparent)', stroke: 'var(--m-eq-3)' }} />
    {/* roads */}
    <path d={`M${X(10)} ${Y(510)} H${X(870)} M${X(640)} ${Y(510)} V${Y(240)} H${X(660)}`} style={{ fill: 'none', stroke: 'var(--m-eq-2)', strokeWidth: 16, strokeLinejoin: 'round' }} />
    <path d={`M${X(10)} ${Y(510)} H${X(870)} M${X(640)} ${Y(510)} V${Y(240)}`} style={{ fill: 'none', stroke: 'var(--m-bg)', strokeWidth: 1.2, strokeDasharray: '8 8' }} />
    <text x={X(300)} y={Y(500)} style={T(10, 600, MUT, { letterSpacing: '.06em' })}>PLANT ROAD · 20 km/h</text>
    <text x={X(650)} y={Y(380)} transform={`rotate(-90 ${X(650)} ${Y(380)})`} style={T(9.5, 600, MUT, { letterSpacing: '.06em' })}>TANK FARM STRETCH</text>
    <rect x={X(0)} y={Y(566)} width={880} height={22} style={{ fill: 'var(--m-eq-2)' }} />
    <text x={X(440)} y={Y(581)} textAnchor="middle" style={T(10, 600, MUT, { letterSpacing: '.08em' })}>MAIN ROAD · TO SAMBALPUR</text>
    {[[170, 'GATE 1 · MAIN'], [560, 'GATE 2 · MATERIAL']].map(([x, l]) => <g key={l}><rect x={X(x - 26)} y={Y(518)} width={52} height={48} style={{ fill: 'var(--m-eq-2)' }} /><line x1={X(x - 26)} y1={Y(540)} x2={X(x + 22)} y2={Y(540)} style={{ stroke: BAD, strokeWidth: 2.5 }} />
      <text x={X(x + 34)} y={Y(546)} style={T(9.5, 650, MUT)}>{l}</text></g>)}
    <rect x={X(430)} y={Y(452)} width={80} height={36} rx="3" style={{ fill: 'var(--m-eq-1, var(--m-eq-2))', stroke: 'var(--m-eq-3)' }} /><text x={X(470)} y={Y(447)} textAnchor="middle" style={T(9.5, 600, MUT)}>Weighbridge</text>
    {/* zones */}
    {ZONE_RECTS.map(([z, x, y, w, h], i) => <g key={i}><rect x={X(x)} y={Y(y)} width={w} height={h} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)', strokeWidth: 1.2 }} />
      {(i !== 4) && <text x={X(x + 10)} y={Y(y + 18)} style={T(10.5, 700, MUT, { letterSpacing: '.05em', textTransform: 'uppercase' })}>{ZONES[z].name}</text>}</g>)}
    <text x={X(680)} y={Y(398)} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>DIESEL AND LPG YARD</text>
    {/* buildings inside zones */}
    <rect x={X(455)} y={Y(105)} width={170} height={110} rx="3" style={{ fill: 'none', stroke: 'var(--m-eq-3)', strokeDasharray: '4 3' }} /><text x={X(462)} y={Y(207)} style={T(9.5, 400, MUT)}>Drum filling hall · lines 1 and 2</text>
    {[0, 1].map(k => <line key={k} x1={X(465)} y1={Y(186 + k * 10)} x2={X(615)} y2={Y(186 + k * 10)} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 3, strokeDasharray: '2 4' }} />)}
    {[[740, 110], [800, 190], [740, 190], [800, 110]].map(([x, y], k) => <circle key={k} cx={X(x)} cy={Y(y)} r="24" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-eq-3)' }} />)}
    <text x={X(770)} y={Y(240)} textAnchor="middle" style={T(9.5, 400, MUT)}>Solvent tanks T-101 to T-104</text>
    <rect x={X(455)} y={Y(275)} width={170} height={110} rx="4" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} /><text x={X(465)} y={Y(294)} style={T(10.5, 700, MUT, { letterSpacing: '.05em' })}>BOILER AND COAL YARD</text>
    <text x={X(465)} y={Y(312)} style={T(9.5, 400, MUT)}>Coal tippers shuttle from the siding</text>
    <rect x={X(30)} y={Y(400)} width={180} height={46} rx="3" style={{ fill: 'none', stroke: 'var(--m-eq-3)', strokeDasharray: '4 3' }} /><text x={X(36)} y={Y(456)} style={T(9.5, 400, MUT)}>Staff parking</text>
    {/* cameras */}
    {Object.entries(CAMS).map(([id, k]) => {
      const st = m.assetState(id); const n = byCam(id).length + (id.startsWith('ANPR') ? 0 : 0); const on = sel === id;
      const fill = st === 'bad' ? 'var(--bad)' : st === 'warn' ? WARN : 'var(--m-text)';
      return <g key={id} role="button" tabIndex={0} aria-label={`Camera ${id}`} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setSel(id); }} onKeyDown={e => e.key === 'Enter' && setSel(id)}>
        {on && <circle cx={X(k.x)} cy={Y(k.y)} r="19" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2.4 }} />}
        <circle cx={X(k.x)} cy={Y(k.y)} r="13" style={{ fill, stroke: 'var(--bg)', strokeWidth: 2 }} />
        <rect x={X(k.x) - 6} y={Y(k.y) - 4} width={8} height={7} rx="1.5" style={{ fill: 'var(--bg)' }} /><path d={`M${X(k.x) + 2} ${Y(k.y) - 1.5} l4 -2 v7 l-4 -2 z`} style={{ fill: 'var(--bg)' }} />
        <text x={X(k.x)} y={Y(k.y) + 27} textAnchor="middle" style={{ ...T(9.5, 650, TXT), ...MONO }}>{id.replace('CAM-', '')}</text>
        {n > 0 && <g><rect x={X(k.x) + 8} y={Y(k.y) - 22} width={String(n).length * 6 + 10} height={14} rx="7" style={{ fill: 'var(--bg)', stroke: fill === 'var(--m-text)' ? 'var(--m-eq-3)' : fill }} />
          <text x={X(k.x) + 13 + String(n).length * 3} y={Y(k.y) - 12} textAnchor="middle" style={{ ...T(9, 700, TXT), ...NUM }}>{n}</text></g>}
      </g>;
    })}
  </g>;
}
function CamPanel({ c, id }) {
  const m = useMimic();
  const ev = useMemo(() => byCam(id), [id]);
  const isAnpr = id.startsWith('ANPR');
  const reads = useMemo(() => (isAnpr ? anpr().passes.filter(p => p.cam === id).slice(-6).reverse() : []), [id, isAnpr]);
  const [pick, setPick] = useState(0);
  useEffect(() => setPick(0), [id]);
  const k = CAMS[id]; const x = 912, w = 356;
  const cls = c.demo.classes[c.db.assetById[id].cls]; const tags = cls.tags.map(t => t[0]).filter(t => !['fps', 'latency'].includes(t)).slice(0, 4);
  const cur = isAnpr ? (reads[pick] ? { id: 'p' + pick, img: reads[pick].img, alt: `Plate ${reads[pick].lp}` } : null) : ev[pick];
  const vh = 200;
  return <g>
    <Panel x={x} y={40} w={w} h={690} />
    <text x={x + 14} y={64} style={{ ...T(14, 700), ...MONO }}>{id}</text>
    <text x={x + w - 14} y={64} textAnchor="end" style={T(10.5, 400, MUT)}>{ZONES[k.zone].name}</text>
    <text x={x + 14} y={82} style={T(11.5, 600)}>{k.name}</text>
    {tags.map((t, i) => { const r = m.read(id, t); return <g key={t}><text x={x + 14} y={106 + i * 18} style={T(10.5, 400, MUT)}>{(r.def?.name || t).slice(0, 40)}</text><TVal a={id} t={t} x={x + w - 14} y={106 + i * 18} unit /></g>; })}
    <foreignObject x={x + 12} y={180} width={w - 24} height={vh}>
      <div style={{ width: '100%', height: vh, overflow: 'hidden', borderRadius: 6 }}>
        {cur ? <Clip c={cur} /> : <div className="ns-vid" style={{ height: vh, color: '#c9d1da', fontSize: 12 }}>No evidence clip from this camera in the log.</div>}
      </div>
    </foreignObject>
    <text x={x + 14} y={400} style={T(10, 700, MUT, { letterSpacing: '.06em' })}>{isAnpr ? 'LATEST PASSES · CLICK FOR THE PLATE IMAGE' : `EVIDENCE · ${ev.length} CLIP${ev.length === 1 ? '' : 'S'} · NEWEST FIRST`}</text>
    {(isAnpr ? reads : ev.slice(0, 6)).map((r, i) => <g key={i} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setPick(i); }}>
      <rect x={x + 10} y={408 + i * 21} width={w - 20} height={19} rx="3" style={{ fill: pick === i ? 'var(--brand)' : 'transparent', opacity: pick === i ? 0.12 : 1 }} />
      <rect x={x + 14} y={412 + i * 21} width={4} height={11} rx="1" style={{ fill: isAnpr ? 'var(--m-edge)' : sevCol(USES[r.use].sev) }} />
      <text x={x + 24} y={422 + i * 21} style={{ ...T(10.5, 400, MUT), ...NUM }}>{dm(r.t)} {hm(r.t)}</text>
      <text x={x + 118} y={422 + i * 21} style={isAnpr ? { ...T(10.5, 650), ...MONO } : T(10.5, 600)}>{isAnpr ? r.lp : USES[r.use].label}</text>
      <text x={x + w - 14} y={422 + i * 21} textAnchor="end" style={T(10, 400, MUT)}>{isAnpr ? (r.dir === 'in' ? 'entry' : 'exit') : `shift ${r.shift}`}</text>
    </g>)}
    {!isAnpr && ev.length === 0 && <text x={x + 14} y={424} style={T(10.5, 400, MUT)}>No clip in the evidence log. Live values only.</text>}
    <EventCard c={c} a={id} x={x} y={545} w={w} h={185} n={52} />
  </g>;
}
function SiteMapBody({ c }) {
  const [sel, setSel] = useState('CAM-DF-02');
  const m = useMimic();
  const counts = USE_ORDER.filter(u => u !== 'speedok').map(u => [u, byUse(u).length]);
  return <g>
    <Title x={16} y={28}>Lapanga Works site map · camera zones, live state and the real evidence clip of each camera</Title>
    <SitePlan sel={sel} setSel={setSel} />
    <CamPanel c={c} id={sel} />
    <text x={16} y={652} style={T(10, 700, MUT, { letterSpacing: '.06em' })}>EVIDENCE CLIPS IN THE LOG BY USE CASE</text>
    {counts.map(([u, n], i) => { const x = 16 + i * 98; return <g key={u}><rect x={x} y={660} width={92} height={46} rx="6" style={{ fill: 'var(--bg)', stroke: 'var(--m-eq-3)' }} />
      <rect x={x} y={660} width={4} height={46} rx="2" style={{ fill: sevCol(USES[u].sev) }} />
      <text x={x + 11} y={677} style={T(9.5, 400, MUT)}>{USES[u].label}</text><text x={x + 11} y={698} style={{ ...T(16, 700), ...NUM }}>{n}</text></g>; })}
    <text x={16} y={724} style={T(10, 400, MUT)}>{`Camera colour: red alarm, amber near limit, dark normal. Badge: real clips from that camera. ${m.has('ANPR-G1') ? 'ANPR cameras show the latest plate reads.' : ''}`}</text>
  </g>;
}
function SiteMap({ c }) { return <Mimic c={c} w={1280} h={740} note={NOTE}><SiteMapBody c={c} /></Mimic>; }

/* =====================================================================================
   2. Alert feed: every clip, newest first, linked to its video
   ===================================================================================== */
function FilterChips({ use, setUse, list }) {
  return <div className="ns-chips">{['all', ...USE_ORDER].map(u => { const n = u === 'all' ? list.length : list.filter(c => c.use === u).length; if (!n) return null;
    return <button key={u} className={`ns-chip ${use === u ? 'on' : ''}`} onClick={() => setUse(u)}>{u === 'all' ? 'All' : USES[u].label}<small>{n}</small></button>; })}</div>;
}
function AlertFeed({ c }) {
  const [use, setUse] = useState('all');
  const list = useMemo(() => EVIDENCE.filter(x => use === 'all' || x.use === use), [use]);
  const [sel, setSel] = useState(list[0]?.id);
  useEffect(() => { if (!list.find(x => x.id === sel)) setSel(list[0]?.id); }, [list]); // eslint-disable-line
  const cur = list.find(x => x.id === sel) || list[0];
  const ev = cur && (c.demo.events || []).find(e => e.title && (e.asset === cur.cam || (cur.use === 'speed' && e.asset === 'CAM-RD-01')));
  const night = EVIDENCE.filter(x => x.shift === 'C').length;
  return <div className="ns"><Css />
    <Tiles items={[{ label: 'Evidence clips in the log', value: nf(EVIDENCE.length), unit: 'clips', sub: '9 use cases · 18 cameras' },
      { label: 'Newest clip', value: dm(EVIDENCE[0].t), unit: hm(EVIDENCE[0].t), sub: `${USES[EVIDENCE[0].use].label} · ${EVIDENCE[0].cam}` },
      { label: 'Red alerts', value: nf(EVIDENCE.filter(x => USES[x.use].sev === 'bad').length), unit: 'clips', sub: 'PPE, helmet, intrusion, fall, fire, speed', st: 'bad' },
      { label: 'On night shift (22–06)', value: nf(night), unit: 'clips', sub: `${nf((night / EVIDENCE.length) * 100)} % of all clips`, st: 'warn' },
      { label: 'Clips that play here', value: nf(EVIDENCE.filter(x => x.plays !== false).length), unit: `of ${EVIDENCE.length}`, sub: 'all clips play in the browser' }]} />
    <Card title="Alert feed · newest first" sub="Click a row to play the clip. Time, camera, zone and algorithm come with every alert.">
      <div style={{ marginBottom: 12 }}><FilterChips use={use} setUse={setUse} list={EVIDENCE} /></div>
      <div className="ns-feed">
        <div className="ns-list" role="list">{list.map(x => <button key={x.id} className={`ns-row ${x.id === cur?.id ? 'on' : ''}`} onClick={() => setSel(x.id)} role="listitem">
          <i className="sv" style={{ background: sevCol(USES[x.use].sev) }} />
          <span className="t">{dm(x.t)} {new Date(x.t + 5.5 * 3600e3).getUTCFullYear()}<br />{hms(x.t)} IST</span>
          <span className="w"><b>{USES[x.use].label}</b>{x.speed ? ` · ${nf(x.speed, 1)} km/h` : ''}<br /><span>shift {x.shift} · {x.algo}</span></span>
          <span className="w">{x.cam} · {x.camName}<br /><span>{x.zoneName}</span></span>
          <img src={x.img} alt="" loading="lazy" />
        </button>)}</div>
        {cur && <div className="ns-sticky">
          <Clip c={cur} />
          <div style={{ marginTop: 10 }}><Meta c={cur} /></div>
          {ev && <div style={{ marginTop: 10, fontSize: 12.5 }}><Tag c="line">{ev.agent}</Tag><div style={{ marginTop: 6, fontWeight: 600, lineHeight: 1.4 }}>{ev.title}</div><div className="ns-note" style={{ marginTop: 4, lineHeight: 1.45 }}>{ev.diagnosis.reco}</div></div>}
          <div className="ns-note" style={{ marginTop: 8 }}>{NOTE}</div>
        </div>}
      </div>
    </Card>
  </div>;
}

/* =====================================================================================
   3. Evidence gallery: every clip by use case
   ===================================================================================== */
function Gallery() {
  const [use, setUse] = useState('ppe');
  const [cam, setCam] = useState('all');
  const [open, setOpen] = useState(null);
  const list = useMemo(() => EVIDENCE.filter(x => (use === 'all' || x.use === use) && (cam === 'all' || x.cam === cam)), [use, cam]);
  const camsOf = [...new Set(EVIDENCE.filter(x => use === 'all' || x.use === use).map(x => x.cam))];
  useEffect(() => setCam('all'), [use]);
  return <div className="ns"><Css />
    <Card title="Evidence gallery · every real clip by use case" sub={`${list.length} clips · newest first · click a clip to play it with its time, camera, zone and algorithm`}>
      <div style={{ marginBottom: 10 }}><FilterChips use={use} setUse={setUse} list={EVIDENCE} /></div>
      <div className="ns-tools"><span className="ns-note">Camera</span>
        <div className="ns-chips">{['all', ...camsOf].map(k => <button key={k} className={`ns-chip ${cam === k ? 'on' : ''}`} onClick={() => setCam(k)}>{k === 'all' ? 'All cameras' : `${k} · ${CAMS[k].name}`}<small>{k === 'all' ? '' : EVIDENCE.filter(x => x.cam === k && (use === 'all' || x.use === use)).length}</small></button>)}</div></div>
      {use !== 'all' && <div className="ns-note" style={{ marginBottom: 10 }}>Rule: {USES[use].rule}. Algorithm: {USES[use].algo}.</div>}
      <div className="ns-thumbs">{list.map((x, i) => <Thumb key={x.id} c={x} onClick={() => setOpen(i)} />)}</div>
      <div className="ns-note" style={{ marginTop: 10 }}>{NOTE} Duplicate clips in the export (2 PPE clips) are shown once.</div>
      {open != null && <ClipModal list={list} at={open} onClose={() => setOpen(null)} />}
    </Card>
  </div>;
}

/* =====================================================================================
   4. Vehicle gate: ANPR log, entries and exits, dwell, repeat vehicles and speed clips
   ===================================================================================== */
function AnprLog() {
  const a = anpr();
  const [q, setQ] = useState(''); const [dir, setDir] = useState('all'); const [pg, setPg] = useState(0); const [open, setOpen] = useState(null);
  const visitsOf = useMemo(() => Object.fromEntries(a.vehicles.map(v => [v.lp, v.visits])), [a]);
  const dwellOf = useMemo(() => { const m = new Map(); a.visits.forEach(v => v.out && m.set(v.out, v.dwell)); return m; }, [a]);
  const rows = useMemo(() => [...a.passes].reverse().filter(p => (dir === 'all' || p.dir === dir) && (!q || p.lp.includes(q.toUpperCase().replace(/\s/g, '')))), [a, q, dir]);
  const N = 10, pages = Math.max(1, Math.ceil(rows.length / N)); const page = rows.slice(pg * N, pg * N + N);
  useEffect(() => setPg(0), [q, dir]);
  const asClip = p => ({ id: p.lp + p.t, lp: p.lp, t: p.t, img: p.img, cam: p.cam, dir: p.dir, reads: p.reads.length, use: 'speedok' });
  return <div>
    <div className="ns-tools"><input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a plate, e.g. OD15AC" aria-label="Find a plate" />
      <div className="ns-chips">{[['all', 'All passes'], ['in', 'Entries'], ['out', 'Exits']].map(([k, l]) => <button key={k} className={`ns-chip ${dir === k ? 'on' : ''}`} onClick={() => setDir(k)}>{l}</button>)}</div>
      <span className="ns-note" style={{ marginLeft: 'auto' }}>{nf(rows.length)} passes · reads of one plate within 2 min are one pass</span></div>
    <table className="ns-tb"><thead><tr><th>Time (IST)</th><th>Plate</th><th>Direction</th><th>Gate camera</th><th className="n">Reads</th><th className="n">Dwell</th><th className="n">Visits in log</th><th>Plate image</th></tr></thead>
      <tbody>{page.map((p, i) => <tr key={p.lp + p.t}>
        <td>{dm(p.t)} · {hms(p.t)}</td>
        <td className="pl">{p.lp}{!PLATE_OK.test(p.lp) && <span style={{ color: WARN_T, fontWeight: 400, fontFamily: 'var(--font)', fontSize: 11 }}> · check read</span>}</td>
        <td><span className={`ns-dir ${p.dir}`}>{p.dir === 'in' ? 'ENTRY' : 'EXIT'}</span></td>
        <td>{CAMS[p.cam].name}</td><td className="n">{p.reads.length}</td>
        <td className="n">{p.dir === 'out' && dwellOf.has(p) ? dur(dwellOf.get(p)) : '—'}</td><td className="n">{visitsOf[p.lp]}</td>
        <td><img src={p.img} alt={`Plate ${p.lp}`} loading="lazy" onClick={() => setOpen(i)} /></td></tr>)}</tbody></table>
    <div className="ns-pg"><button className="btn sm" disabled={pg === 0} onClick={() => setPg(pg - 1)}>← Newer</button><span>Page {pg + 1} of {pages}</span><button className="btn sm" disabled={pg >= pages - 1} onClick={() => setPg(pg + 1)}>Older →</button></div>
    {open != null && <ClipModal list={page.map(asClip)} at={open} onClose={() => setOpen(null)} />}
  </div>;
}

/* =====================================================================================
   Boards (chart-first). Counts marked "clips" are counted from the real evidence; trends are demo data.
   ===================================================================================== */
const countBy = (list, f, keys) => { const m = Object.fromEntries(keys.map(k => [k, 0])); list.forEach(x => { const k = f(x); if (k in m) m[k]++; }); return keys.map(k => ({ name: k, v: m[k] })); };
const HOURS24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const byHour = list => countBy(list, x => String(hourOf(x.t)).padStart(2, '0'), HOURS24).map(d => ({ ...d, st: +d.name >= 22 || +d.name < 6 ? 'base' : undefined }));
const byShift = list => countBy(list, x => x.shift, ['A', 'B', 'C']).map(d => ({ ...d, name: `Shift ${d.name}` }));
const byCamRows = list => { const ks = [...new Set(list.map(x => x.cam))]; return ks.map(k => ({ name: `${k.replace('CAM-', '')} · ${CAMS[k].name.split(' · ')[0]}`, v: list.filter(x => x.cam === k).length })).sort((a, b) => b.v - a.v); };
const byDate = list => { const ks = [...new Set([...list].sort((a, b) => a.t - b.t).map(x => dm(x.t)))]; return ks.map(k => ({ name: k, v: list.filter(x => dm(x.t) === k).length })); };

/** Count chart card fields: data with whole-number ticks. */
const cnt = data => ({ data, ticks: iT(data), unit: 'clips', dec: 0 });
/** Whole-number ticks for small counts. */
const iT = d => { const m = Math.max(1, ...d.map(x => x.v)); const st = m <= 6 ? 1 : m <= 12 ? 2 : m <= 30 ? 5 : 10; return Array.from({ length: Math.ceil(m / st) + 1 }, (_, i) => i * st); };
const PPE = [...byUse('ppe'), ...byUse('helmet')].sort((a, b) => b.t - a.t);
const LAB = byUse('lab'), INTR = byUse('intrusion'), CROWD = byUse('crowd'), NOSTAFF = byUse('nostaff'), FALL = byUse('fall'), FIRE = byUse('fire');
const OVER = byUse('speed');

const boards = makeBoards({
  'ns-ppe-helmet': now => ({
    tiles: [{ label: 'PPE compliance, packing and plant', value: '93.4', unit: '%', sub: 'target 98 · was 86.0' }, { label: 'Drum filling line 2', value: '84', unit: '%', sub: 'limit 92 % · B and C shift', st: 'bad' },
      { label: 'Tank farm road helmets', value: '86', unit: '%', sub: 'limit 93 %', st: 'warn' }, { label: 'PPE clips', value: '16', unit: 'clips', sub: '11 from line 2' }, { label: 'No-helmet clips', value: '15', unit: 'clips', sub: '12 from the barricaded road' }],
    main: { title: 'PPE compliance by shift · drum filling line 2', sub: '% · 14 days', legend: [['Line 2, B and C shift', 'bad', 1], ['Line 2, A shift', 'main', 1], ['Rest of the plant', 'base', 1]], kind: 'trend', hours: false,
      data: days(now, 14, { n: { base: 95.5, ramp: [0.55, -11.5], noise: 0.6, dec: 1 }, a: { base: 96.6, noise: 0.5, dec: 1 }, p: { base: 96.9, noise: 0.35, dec: 1 } }, 'nsppe'), unit: '%', yDomain: [80, 100],
      refs: [{ y: 92, label: 'Limit 92 %', color: 'bad' }], series: [{ key: 'n', name: 'Line 2, B and C', color: 'bad' }, { key: 'a', name: 'Line 2, A' }, { key: 'p', name: 'Rest of plant', color: 'base' }] },
    finding: { agent: 'PPE Compliance Agent', lines: ['9 of the 11 line 2 clips are on B and C shift, after the PPE counter in stores closes at 17:00. The evening crew is contractor group CG-04.', 'On the tank farm road the road repair crew crosses the barricade without helmets: 11 clips in 2–12 Jun.'], facts: [['Line 2 compliance', '84 % · limit 92', 'bad'], ['Clips on B and C shift', '9 of 11'], ['Tank farm road', '12 clips · 08:04 to 17:31']], actions: ['PPE vending point in the drum hall', 'Helmet check at the barricade', 'Notice to the road contractor'] },
    rows: [[
      { title: 'PPE and helmet clips by camera', sub: 'count of real clips', kind: 'rows', data: byCamRows(PPE), unit: 'clips', yWidth: 190 },
      { title: 'Clips by shift', sub: 'PPE and helmet · count of real clips', kind: 'chart', ...cnt(byShift(PPE)) },
      { title: 'Compliance by zone', sub: '% · this week', kind: 'chart', data: cats(['Packing', 'Tank farm', 'Labs', 'Admin', 'Gates'], [89.5, 91.8, 90.6, 96.8, 98.0]).map(d => ({ ...d, st: d.v < 92 ? 'bad' : undefined })), colorBy: true, unit: '%', yDomain: [80, 100], refs: [{ y: 92, label: 'Limit 92', color: 'bad' }] }],
    [strip('PPE and helmet clips', PPE, 12)]],
  }),
  'ns-intrusion-crowd': now => ({
    tiles: [{ label: 'Entries after hours', value: '4', unit: '/week', sub: 'target 1 · was 9', st: 'warn' }, { label: 'Sample store, 15 Jul', value: '6', unit: 'entries', sub: '00:11 to 04:34', st: 'bad' },
      { label: 'Intrusion clips after dark', value: '19', unit: 'of 20', sub: 'between 19:45 and 04:35' }, { label: 'Shift office head count', value: '8', unit: 'people', sub: 'limit 4', st: 'warn' }, { label: 'Overcrowding clips', value: '20', unit: 'clips', sub: '1 Jun to 1 Jul' }],
    main: { title: 'Intrusion clips by hour of the day', sub: 'count of real clips · grey bars are C shift (22–06)', kind: 'chart', ...cnt(byHour(INTR)), colorBy: true, barSize: 16 },
    finding: { agent: 'Zone & Intrusion Agent', lines: ['The sample store door is left on the latch at night: 6 entries on 15 Jul between 00:11 and 04:34. The diesel yard is a short cut to the main road after 19:45.', 'Badge-lock the store and send night alerts to the control room siren. Hold shift meetings in the training room, not the 4-person office.'], facts: [['QC sample store', '9 clips', 'bad'], ['Diesel and LPG yard', '9 clips'], ['Server room lobby', '2 clips'], ['Shift office', '20 crowding clips', 'warn']], actions: ['Badge lock on the store', 'Night alerts to the siren', 'Meetings to the training room'] },
    rows: [[
      { title: 'Intrusion clips by camera', sub: 'count of real clips', kind: 'rows', data: byCamRows(INTR), unit: 'clips', yWidth: 190 },
      { title: 'Overcrowding clips by day', sub: 'shift office · count of real clips', kind: 'chart', ...cnt(byDate(CROWD)), barSize: 18 },
      { title: 'Overcrowding clips by hour', sub: 'count of real clips', kind: 'chart', ...cnt(countBy(CROWD, x => String(hourOf(x.t)).padStart(2, '0'), HOURS24.slice(7, 20))), barSize: 14 }],
    [strip('Intrusion clips', INTR, 8)], [strip('Overcrowding clips', CROWD, 8)]],
  }),
  'ns-lab-safety': now => ({
    tiles: [{ label: 'Lab PPE compliance', value: '90.6', unit: '%', sub: 'target 98 · was 82.0', st: 'warn' }, { label: 'Wet chemistry benches', value: '88', unit: '%', sub: 'limit 94 %', st: 'bad' },
      { label: 'Lab safety clips', value: '20', unit: 'clips', sub: '3 lab cameras' }, { label: '3–14 Jul', value: '14', unit: 'of 20', sub: 'kharif sample load' }, { label: 'After 21:00', value: '3', unit: 'clips', sub: 'one analyst in the lab' }],
    main: { title: 'Lab safety clips by date', sub: 'count of real clips', kind: 'chart', ...cnt(byDate(LAB)), barSize: 18 },
    finding: { agent: 'Lab Safety Agent', lines: ['Analysts take goggles off at the titration benches and walk back from the instrument room without coats; the coat hooks are outside its door.', 'Move the hooks inside, order prescription goggles for 3 analysts and send bench alerts to the lab in-charge.'], facts: [['QC-01 wet chemistry', '9 clips', 'bad'], ['QC-03 R&D benches', '6 clips'], ['QC-02 instrument room', '5 clips']], actions: ['Coat hooks inside', 'Order prescription goggles', 'Alerts to the lab in-charge'] },
    rows: [[
      { title: 'Clips by lab camera', sub: 'count of real clips', kind: 'rows', data: byCamRows(LAB), unit: 'clips', yWidth: 190 },
      { title: 'Clips by hour', sub: 'count of real clips', kind: 'chart', ...cnt(countBy(LAB, x => String(hourOf(x.t)).padStart(2, '0'), HOURS24.slice(8, 23))), barSize: 14 },
      { title: 'Lab PPE compliance', sub: '% · 12 months', kind: 'chart', data: months(now, { v: { base: 82, drift: 8.6, noise: 0.6, dec: 1 } }, 'nslab'), unit: '%', yDomain: [75, 100], refs: [{ y: 94, label: 'Limit 94', color: 'bad' }] }],
    [strip('Lab safety clips', LAB, 12)]],
  }),
  'ns-unmanned-post': now => ({
    tiles: [{ label: 'DCS desk empty', value: '128', unit: 'min/week', sub: 'target 30 · was 310', st: 'warn' }, { label: 'Empty-desk clips', value: '20', unit: 'clips', sub: '24 Jun to 1 Aug' },
      { label: 'At the 06:00 handover', value: '3', unit: 'clips', sub: '06:00, 06:05, 06:21' }, { label: 'Evening break', value: '5', unit: 'clips', sub: '17:53 to 19:36', st: 'warn' }, { label: 'Alert after', value: '5', unit: 'min', sub: 'proposed · now 10 min' }],
    main: { title: 'Empty-desk clips by hour of the day', sub: 'utility control room · count of real clips', kind: 'chart', ...cnt(byHour(NOSTAFF)), colorBy: true, barSize: 16 },
    finding: { agent: 'Manned Post Agent', lines: ['One boiler operator covers the DCS desk and the field round at handover and at the evening break. 8 of the 20 empty-desk clips fall in those windows.', 'Add a relief operator for 06:00–06:30 and 17:45–19:45 and call the shift in-charge after 5 minutes.'], facts: [['Clips at handover and break', '8 of 20', 'warn'], ['Desk watches', 'boiler drum level, tank farm alarms'], ['Operators on B and C shift', '1 since 20 Jun']], actions: ['Relief roster', 'Alert after 5 min', 'Repeat DCS alarms on radio'] },
    rows: [[
      { title: 'Empty-desk clips by week', sub: 'count of real clips', kind: 'chart', ...cnt((() => { const l = [...NOSTAFF].sort((a, b) => a.t - b.t); const w0 = l[0].t; const n = Math.ceil((l[l.length - 1].t - w0) / (7 * DAY)) + 1; return Array.from({ length: n }, (_, i) => ({ name: `Wk of ${dm(w0 + i * 7 * DAY)}`, v: l.filter(x => Math.floor((x.t - w0) / (7 * DAY)) === i).length })); })()), barSize: 22 },
      { title: 'Clips by shift', sub: 'count of real clips', kind: 'chart', ...cnt(byShift(NOSTAFF)) },
      { title: 'Minutes the desk was empty', sub: 'min per week · 12 weeks', kind: 'trend', hours: false, data: days(now, 12, { v: { base: 300, ramp: [0.5, -175], noise: 12, dec: 0 } }, 'nsun').map((d, i, a) => ({ ...d, t: now - (a.length - 1 - i) * 7 * DAY })), unit: 'min', dec: 0, refs: [{ y: 30, label: 'Target 30', color: 'good' }] }],
    [strip('Empty-desk clips', NOSTAFF, 12)]],
  }),
  'ns-fall-fire': now => ({
    tiles: [{ label: 'Person down', value: '1', unit: 'clip', sub: 'diesel yard · 30 Apr 13:44', st: 'bad' }, { label: 'Fire and smoke', value: '3', unit: 'clips', sub: '7 Sep · locker room and parking lane', st: 'bad' },
      { label: 'Time to siren', value: '9', unit: 's', sub: 'detection to control room' }, { label: 'Fire team at the spot', value: '2.4', unit: 'min', sub: 'drill average' }, { label: 'Fire loss avoided', value: '₹36', unit: 'lakh/yr', sub: 'estimate, see value board' }],
    main: { title: 'Person down in the diesel and LPG yard · 30 Apr 13:44', sub: 'SWX fall and loitering model · real clip', kind: 'node', node: <Clip c={FALL[0]} /> },
    finding: { agent: 'Zone & Intrusion Agent', lines: ['The yard camera saw a person fall and stay down while another person stood by. The yard has no man-down check, so the siren is the only alarm.', 'Keep the man-down rule active day and night on CAM-YD-01 and send fire and smoke clips to the fire team with the camera location.'], facts: [['Fall clip', 'CAM-YD-01 · 13:44:04'], ['Smoke in the locker room', 'score 0.34 · 16:57', 'warn'], ['Fire at the parking lane', 'score 0.58 · 11:14', 'bad']], actions: ['Man-down rule day and night', 'Fire clips to the fire team', 'No-smoking check in the locker room'] },
    rows: [[strip('Fire and smoke clips', FIRE, 6, '3 real clips · old video formats, so the frame is shown'), { title: 'Response steps', sub: 'from detection to action', kind: 'table', head: ['Step', ['Target', 'n'], ['Now', 'n']],
      rows: [['Detection to alert on the edge server', '5 s', '3 s'], ['Alert to control room siren', '10 s', '9 s'], ['Siren to guard or fire team moving', '1 min', '1.1 min'], ['Team at the spot', '3 min', '2.4 min'], ['Clip saved to the EHS record', '5 min', 'auto']] }]],
  }),
  'ns-road-speed': now => ({
    tiles: [{ label: 'Over-speed alerts', value: '3.6', unit: '/week', sub: 'target 1 · was 9', st: 'warn' }, { label: 'Fastest vehicle', value: '37.33', unit: 'km/h', sub: 'limit 20 · 17 Aug 22:57', st: 'bad' },
      { label: 'Over-speed clips', value: '12', unit: 'clips', sub: '13 Aug to 4 Sep' }, { label: 'At night (21:30–06:40)', value: '10', unit: 'of 12', sub: 'shuttle coal run', st: 'warn' }, { label: 'Checked within limit', value: '2', unit: 'clips', sub: '9 and 11 km/h' }],
    main: { title: 'Speed of each checked vehicle', sub: 'km/h · real clips, oldest first', kind: 'chart', data: SPEEDS.map(s => ({ name: dm(s.t), v: s.speed, st: s.speed > SPEED_LIMIT ? 'bad' : 'good' })), colorBy: true, unit: 'km/h', dec: 1, refs: [{ y: SPEED_LIMIT, label: 'Limit 20 km/h', color: 'bad' }], angle: -35, height: 240, barSize: 22 },
    finding: { agent: 'Gate & Vehicle Agent', lines: ['Shuttle tippers on the night coal run drive fast on the empty tank farm stretch: 10 of 12 over-speed clips are between 21:30 and 06:40.', 'Send each clip with the plate to the transporter, add a penalty to the contract and put a speed breaker at the tank farm bend.'], facts: [['Fastest', '37.33 km/h · 22:57', 'bad'], ['Second', '36.72 km/h · 00:41', 'bad'], ['Shuttle vehicles, 48 h log', '18 with 5+ visits']], actions: ['Notice to the transporter', 'Speed breaker at the bend', 'Live speed sign'] },
    rows: [[
      { title: 'Over-speed clips by hour', sub: 'count of real clips · grey is C shift (22–06)', kind: 'chart', ...cnt(byHour(OVER)), colorBy: true, barSize: 12 },
      { title: 'Over-speed clips by speed band', sub: 'count of real clips', kind: 'chart', ...cnt(countBy(OVER, x => (x.speed < 25 ? '20–25' : x.speed < 30 ? '25–30' : x.speed < 35 ? '30–35' : '35–40'), ['20–25', '25–30', '30–35', '35–40'])) }],
    [strip('Speed clips', [...SPEEDS].reverse(), 14)]],
  }),
  'ns-violation-rate': now => ({
    tiles: [{ label: 'Violations per 1,000 man-hours', value: '6.2', unit: '', sub: 'target 3.0 · was 11.8', st: 'warn' }, { label: 'Man-hours today', value: '11,600', unit: '', sub: '1,450 people on site' },
      { label: 'LTIFR', value: '0.38', unit: '', sub: 'per million man-hours · was 0.94' }, { label: 'Evidence clips in the log', value: nf(EVIDENCE.length), unit: 'clips', sub: '9 use cases' }, { label: 'Worst zone', value: 'Packing', unit: '', sub: 'drum filling line 2', st: 'bad' }],
    main: { title: 'Violations per 1,000 man-hours', sub: '60 days · all rules', kind: 'trend', hours: false, data: days(now, 60, { v: { base: 11.8, drift: -5.6, noise: 0.55, dec: 1 } }, 'nsvpk'), unit: '', dec: 1, refs: [{ y: 3, label: 'Target 3.0', color: 'good' }] },
    finding: { agent: 'Daily Safety Report Agent', lines: ['The rate fell from 11.8 to 6.2 in 60 days. Packing and the tank farm give most of what is left: PPE on line 2 at night and helmets on the road repair stretch.', 'Close those two and the site comes near the target of 3.0.'], facts: [['Packing', '7.8 per 1,000 man-hours', 'bad'], ['Tank farm', '15 helmet clips'], ['Labs', '20 lab clips']], actions: ['Open the daily report', 'Send the contractor scorecard'] },
    rows: [[
      { title: 'Real clips by zone', sub: 'count · all rules', kind: 'rows', data: Object.entries(ZONES).map(([z, k]) => ({ name: k.name, v: EVIDENCE.filter(x => x.zone === z && x.use !== 'speedok').length })).sort((a, b) => b.v - a.v), unit: 'clips', yWidth: 170 },
      { title: 'Real clips by shift', sub: 'count · all rules', kind: 'chart', ...cnt(byShift(EVIDENCE.filter(x => x.use !== 'speedok'))) },
      { title: 'Real clips by rule', sub: 'count', kind: 'rows', data: USE_ORDER.filter(u => u !== 'speedok').map(u => ({ name: USES[u].label, v: byUse(u).length })), unit: 'clips', yWidth: 130 }]],
  }),
  'ns-response-time': now => ({
    tiles: [{ label: 'Mean time to acknowledge', value: '4.8', unit: 'min', sub: 'target 3 · was 24', st: 'warn' }, { label: 'Acknowledged in 5 min', value: '71', unit: '%', sub: 'last 30 days' },
      { label: 'Night shift', value: '7.9', unit: 'min', sub: 'one officer for the site', st: 'warn' }, { label: 'False alert rate', value: '4.6', unit: '%', sub: 'target 3 · was 16' }, { label: 'Alerts closed with action', value: '88', unit: '%', sub: 'EHS system' }],
    main: { title: 'Mean time to acknowledge an alert', sub: 'min · 60 days', legend: [['A and B shift', 'main', 1], ['C shift (night)', 'bad', 1]], kind: 'trend', hours: false,
      data: days(now, 60, { d: { base: 18, drift: -14.6, noise: 0.8, dec: 1 }, n: { base: 34, drift: -26, noise: 1.4, dec: 1 } }, 'nsmtta'), unit: 'min', dec: 1, refs: [{ y: 3, label: 'Target 3', color: 'good' }], series: [{ key: 'd', name: 'A and B shift' }, { key: 'n', name: 'C shift', color: 'bad' }] },
    finding: { agent: 'Daily Safety Report Agent', lines: ['Alerts with a clip are acknowledged 5 times faster than the old CCTV log. Night alerts still wait 7.9 minutes because one officer covers the site.', 'Route night intrusion and fire alerts to the control room siren and the guard radio, not only to the EHS desk.'], facts: [['Day shifts', '3.9 min'], ['Night shift', '7.9 min', 'warn'], ['Fire and fall alerts', '0.6 min']], actions: ['Night alerts to the siren', 'Second officer on C shift'] },
    rows: [[
      { title: 'Time to acknowledge by rule', sub: 'min · median, 30 days', kind: 'rows', data: cats(['Fire and smoke', 'Fall and loitering', 'Intrusion', 'Over speed', 'No helmet', 'PPE compliance', 'Unmanned post', 'Lab safety', 'Overcrowding'], [0.6, 0.8, 3.1, 4.2, 4.6, 5.0, 5.4, 6.8, 7.2]).map(d => ({ ...d, st: d.v > 6 ? 'warn' : undefined })), colorBy: true, unit: 'min', dec: 1, yWidth: 130 },
      { title: 'Alerts by outcome', sub: '% · 30 days', kind: 'rows', data: cats(['Real, action taken', 'Real, counselled on the spot', 'False alert', 'Not reviewed'], [62, 26, 4.6, 7.4]), unit: '%', dec: 1, yWidth: 170 },
      { title: 'Acknowledged in 5 min', sub: '% · 12 months', kind: 'chart', data: months(now, { v: { base: 22, drift: 49, noise: 1.5, dec: 0 } }, 'nsack'), unit: '%', dec: 0, yDomain: [0, 100] }]],
  }),
  'ns-avoided-value': now => ({
    tiles: [{ label: 'Value of incidents avoided', value: '₹1.68', unit: 'crore/yr', sub: 'target ₹2.40 crore' }, { label: 'Lost-time injuries avoided', value: '3.2', unit: '/yr', sub: 'at ₹18 lakh each' },
      { label: 'Vehicle incidents avoided', value: '4', unit: '/yr', sub: 'at ₹6 lakh each' }, { label: 'Cost of the vision system', value: '₹38', unit: 'lakh/yr', sub: 'edge server, licences, support' }, { label: 'Pay-back', value: '2.7', unit: 'months', sub: 'on the avoided value' }],
    main: { title: 'Value of incidents avoided by month', sub: '₹ lakh · cumulative, this year', kind: 'trend', hours: false, data: months(now, { v: { base: 4, drift: 160, noise: 2, dec: 0 } }, 'nsval').map((d, i, a) => ({ ...d, v: Math.round(168 * ((i + 1) / a.length) ** 1.15) })), unit: '₹ lakh', dec: 0, refs: [{ y: 240, label: 'Target ₹240 lakh', color: 'good' }] },
    finding: { agent: 'Daily Safety Report Agent', lines: ['The camera alerts are worth about ₹1.68 crore a year in incidents avoided, mostly injuries, fire starts and vehicle damage.', 'The basis is the site incident history and the cost of one incident of each kind; the finance team checked it.'], facts: [['Injuries', '₹57.6 lakh'], ['Fire starts', '₹36.0 lakh'], ['Vehicles', '₹24.0 lakh'], ['Patrols, desk, store', '₹50.4 lakh']], actions: ['Send to finance', 'Add to the safety committee pack'] },
    rows: [[
      { title: 'Value by source', sub: '₹ lakh per year', kind: 'rows', data: cats(['Lost-time injuries avoided', 'Fire starts caught early', 'Vehicle incidents avoided', 'Guard patrols replaced', 'Boiler trips avoided (desk manned)', 'Store and diesel loss avoided'], [57.6, 36.0, 24.0, 21.6, 19.2, 9.6]), unit: '₹ lakh', dec: 1, yWidth: 210 },
      { title: 'Basis of the estimate', sub: 'one incident of each kind', kind: 'table', head: ['Incident', ['₹ lakh each', 'n'], ['Avoided / yr', 'n']],
        rows: [['Lost-time injury', '18.0', '3.2'], ['Fire start in a building', '30.0', '1.2'], ['Vehicle incident on the plant road', '6.0', '4.0'], ['Boiler trip from a missed alarm', '9.6', '2.0'], ['Theft or loss from a restricted area', '2.4', '4.0']] }]],
  }),
  'ns-camera-health': now => ({
    tiles: [{ label: 'Cameras analysed', value: '21', unit: 'streams', sub: '96 cameras on the NVR' }, { label: 'Camera uptime', value: '99.3', unit: '%', sub: '24 h · all analysed' },
      { label: 'Detection confidence', value: '0.92', unit: 'mean', sub: 'limit 0.85' }, { label: 'Clips that play in the browser', value: nf(EVIDENCE.filter(x => x.plays !== false).length), unit: `of ${EVIDENCE.length}`, sub: 'old camera formats converted to H.264' }, { label: 'Plate reads in valid format', value: nf((anpr().reads.filter(r => PLATE_OK.test(r.lp)).length / anpr().reads.length) * 100, 1), unit: '%', sub: 'of 1,151 reads' }],
    main: { title: 'Detection confidence by camera', sub: 'mean · 7 days', kind: 'chart', data: Object.keys(CAMS).filter(k => k.startsWith('CAM')).map((k, i) => ({ name: k.replace('CAM-', ''), v: [0.93, 0.9, 0.94, 0.92, 0.91, 0.89, 0.93, 0.92, 0.94, 0.9, 0.93, 0.91, 0.94, 0.92, 0.84, 0.95][i] ?? 0.92 })).map(d => ({ ...d, st: d.v < 0.85 ? 'warn' : undefined })), colorBy: true, unit: '', dec: 2, yDomain: [0.7, 1], refs: [{ y: 0.85, label: 'Limit 0.85', color: 'bad' }], angle: -35, height: 240 },
    finding: { agent: 'Daily Safety Report Agent', lines: ['All analysed cameras are online. The parking lane camera (PK-01) reads lower at night because the lane light is weak; its fire clip is an .avi file from the old recorder, and the locker room clips are MPEG-4 Part 2.', 'Fix the lane light and export clips as H.264 MP4 so every clip plays in the browser.'], facts: [['PK-01 confidence', '0.84 · limit 0.85', 'warn'], ['Plate reads to check', `${anpr().reads.filter(r => !PLATE_OK.test(r.lp)).length} of 1,151`], ['Edge GPU load', '58 %']], actions: ['Lane light job', 'Move PK-01 to the new NVR'] },
    rows: [[
      { title: 'Plate reads by gate camera', sub: 'count · 48 h log', kind: 'rows', data: Object.entries(anpr().camCount).map(([k, v]) => ({ name: CAMS[k].name, v })), unit: 'reads', yWidth: 190 },
      { title: 'False alert rate', sub: '% · 12 months', kind: 'chart', data: months(now, { v: { base: 16, drift: -11.4, noise: 0.5, dec: 1 } }, 'nsfar'), unit: '%', dec: 1, refs: [{ y: 3, label: 'Target 3', color: 'good' }] },
      { title: 'Edge server load', sub: 'GPU % · 7 days', kind: 'trend', hours: false, data: days(now, 7, { v: { base: 58, noise: 3, dec: 0 } }, 'nsgpu'), unit: '%', dec: 0, yDomain: [0, 100], refs: [{ y: 90, label: 'Limit 90', color: 'bad' }] }]],
  }),
  'ns-gate-anpr': now => {
    const a = anpr();
    const top = a.vehicles.slice(0, 10).map(v => ({ name: v.lp, v: v.visits }));
    const states = Object.entries(a.vehicles.reduce((m, v) => { const s = /^(OD|OR)/.test(v.state) ? 'Odisha (OD, OR)' : v.state === 'CG' ? 'Chhattisgarh (CG)' : PLATE_OK.test(v.lp) ? 'Other states' : 'Read to check'; m[s] = (m[s] || 0) + 1; return m; }, {})).map(([name, v]) => ({ name, v })).sort((x, y) => y.v - x.v);
    return {
      tiles: [{ label: 'Plate reads', value: nf(a.reads.length), unit: '', sub: `${dm(a.start)} ${hm(a.start)} to ${dm(a.end)} ${hm(a.end)}` }, { label: 'Entries / exits', value: `${nf(a.entries)} / ${nf(a.exits)}`, unit: '', sub: `${nf(a.passes.length)} passes` },
        { label: 'Vehicles', value: nf(a.vehicles.length), unit: '', sub: `${a.repeat} came 2+ times · ${a.shuttle} shuttles` }, { label: 'Median dwell', value: dur(a.median), unit: '', sub: `90 % leave within ${dur(a.p90)}` },
        { label: 'No exit read yet', value: nf(a.onSite), unit: 'vehicles', sub: 'inside, or exit not read', st: 'warn' }],
      main: { title: 'Entries and exits per hour', sub: 'count of passes · real ANPR log', legend: [['Entries', 'main'], ['Exits', 'base']], kind: 'trend', hours: true, data: a.hours.map(h => ({ t: h.t, in: h.in, out: h.out })), unit: 'vehicles', dec: 0,
        series: [{ key: 'in', name: 'Entries', type: 'bar' }, { key: 'out', name: 'Exits', type: 'bar', color: 'base' }], barSize: 8 },
      finding: { agent: 'Gate & Vehicle Agent', lines: [`${a.shuttle} shuttle vehicles make most of the traffic: the top tipper ${a.vehicles[0].lp} came ${a.vehicles[0].visits} times in 48 hours. Reads of one plate within 2 minutes are one pass; passes alternate entry and exit.`, `${a.closed.filter(d => d > 8 * 3600e3).length} visits lasted more than 8 hours. Check those trucks at the weighbridge and the parking yard.`], facts: [['Busiest hour', (() => { const h = [...a.hours].sort((x, y) => y.in + y.out - x.in - x.out)[0]; return `${dm(h.t)} ${hm(h.t)} · ${h.in + h.out} passes`; })()], ['Plates from Odisha', `${states.find(s => s.name.startsWith('Odisha'))?.v || 0} of ${a.vehicles.length}`], ['Plate reads to check', `${a.reads.filter(r => !PLATE_OK.test(r.lp)).length}`, 'warn']], actions: ['Send the gate log', 'List long-stay trucks'] },
      rows: [[
        { title: 'Dwell time of closed visits', sub: `count · ${a.closed.length} visits with entry and exit`, kind: 'chart', data: a.dwellBins.map(d => ({ ...d, st: d.name === '> 8 h' ? 'warn' : undefined })), colorBy: true, unit: 'visits', dec: 0 },
        { title: 'Repeat vehicles', sub: 'visits in 48 h · top 10', kind: 'rows', data: top, unit: 'visits', yWidth: 110 },
        { title: 'Vehicles by plate state', sub: 'count of vehicles', kind: 'rows', data: states, unit: 'vehicles', yWidth: 140 }],
      [{ title: 'ANPR gate log with plate images', sub: 'every pass, newest first · click an image to enlarge', kind: 'node', node: <AnprLog /> }],
      [strip('Over-speed on the plant road', OVER, 12, '12 real clips above 20 km/h · click to play')]],
    };
  },
});


/* =====================================================================================
   Video wall: every analysed camera on one screen, each playing its newest real clips in turn
   ===================================================================================== */
const WALL_CAMS = Object.keys(CAMS).filter(k => k.startsWith('CAM')).map(k => ({
  id: k, name: CAMS[k].name, group: ZONES[CAMS[k].zone].name,
  clips: EVIDENCE.filter(x => x.cam === k && x.vid).slice(0, 8).map(x => ({ vid: x.vid, img: x.img, sev: USES[x.use].sev,
    label: `${USES[x.use].label}${x.speed ? ` · ${nf(x.speed, 1)} km/h` : ''}`, when: `${dm(x.t)} ${hm(x.t)}` })),
})).filter(c => c.clips.length).sort((a, b) => a.group.localeCompare(b.group) || a.id.localeCompare(b.id));
function Wall() {
  return <VideoWall title="Video wall · all analysed cameras" sub={`${WALL_CAMS.length} cameras · each tile plays its newest real alert clips in turn`}
    cams={WALL_CAMS} groups={[...new Set(WALL_CAMS.map(c => c.group))]}
    legend={[['Red alert (PPE, helmet, intrusion, fall, fire, speed)', 'bad'], ['Amber alert (lab, unmanned post, crowding)', 'warn'], ['Within limit', 'good']]}
    note={`${NOTE} The gate ANPR cameras keep plate images only; see the vehicle gate board.`} />;
}

/* Board wrappers: the evidence note under each data board. */
const withNote = B => function NoteBoard(p) { return <div className="ns"><Css /><B {...p} /><div className="ns-note">{NOTE} Counts marked “clips” are counted from the real evidence; trends and rates are demo data.</div></div>; };
const notes = Object.fromEntries(Object.entries(boards).map(([k, B]) => [k, withNote(B)]));

export default { 'ns-site-map': SiteMap, 'ns-video-wall': Wall, 'ns-alert-feed': AlertFeed, 'ns-evidence': Gallery, ...notes };
