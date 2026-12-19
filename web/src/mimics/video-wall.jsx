/* Video wall: a control-room grid of camera tiles. Each tile plays the real clips of one camera in turn (muted, looped),
   with the camera name, the alert of the clip that plays and its time. Grid 2×2, 3×3 or 4×4; pages rotate on their own.
   A click on a tile makes it large; a second click opens it with controls. Only the tiles on the page load video. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Seg } from '../components/ui.jsx';

const CSS = `
.vw { display: grid; gap: 14px; }
.vw-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.vw-bar .grow { flex: 1; }
.vw-clock { font-family: var(--mono); font-size: 13px; font-variant-numeric: tabular-nums; color: var(--text-2); }
.vw-pg { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
.vw-grid { display: grid; gap: 6px; background: #05070a; padding: 6px; border-radius: 10px; grid-auto-flow: dense; }
.vw-t { position: relative; aspect-ratio: 16 / 9; background: #0d1117; border-radius: 4px; overflow: hidden; cursor: pointer; border: 1px solid #1c232c; padding: 0; font: inherit; color: #fff; text-align: left; }
.vw-t:hover, .vw-t:focus-visible { border-color: var(--brand); outline: none; }
.vw-t.big { grid-column: span 2; grid-row: span 2; }
.vw-t video, .vw-t img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.vw-t .vw-top, .vw-t .vw-bot { position: absolute; left: 0; right: 0; display: flex; gap: 6px; align-items: center; padding: 5px 8px; font-size: 11px; line-height: 1.25; }
.vw-t .vw-top { top: 0; background: linear-gradient(rgba(0,0,0,.72), rgba(0,0,0,0)); }
.vw-t .vw-bot { bottom: 0; background: linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.78)); }
.vw-t .id { font-family: var(--mono); font-weight: 700; letter-spacing: .02em; }
.vw-t .nm { opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.vw-t .rec { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; font-weight: 700; font-size: 10px; }
.vw-t .rec i { width: 7px; height: 7px; border-radius: 50%; background: #e5484d; animation: vwb 1.4s infinite; }
.vw-t .al { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.vw-t .al i { width: 8px; height: 8px; border-radius: 2px; flex: none; }
.vw-t .tm { margin-left: auto; font-family: var(--mono); opacity: .85; white-space: nowrap; }
.vw-t .n { font-size: 10px; opacity: .7; white-space: nowrap; }
.vw-t.big .vw-top, .vw-t.big .vw-bot { font-size: 12.5px; padding: 8px 12px; }
@keyframes vwb { 50% { opacity: .25; } }
.vw-legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--muted); }
.vw-legend span { display: inline-flex; align-items: center; gap: 6px; } .vw-legend i { width: 9px; height: 9px; border-radius: 2px; }
.vw-modal { position: fixed; inset: 0; background: rgba(5,7,10,.82); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 24px; }
.vw-mbox { width: min(1200px, 100%); background: #0d1117; border-radius: 10px; overflow: hidden; color: #fff; }
.vw-mbox video { width: 100%; max-height: 74vh; display: block; background: #000; }
.vw-mbox .h { display: flex; gap: 10px; align-items: center; padding: 10px 14px; font-size: 13px; }
.vw-mbox .h button { margin-left: auto; }
@media (max-width: 760px) { .vw-t.big { grid-column: span 1; grid-row: span 1; } }
`;

const SEV = { bad: '#e5484d', warn: '#e2a336', good: '#3fb950', none: '#8b949e' };
const two = n => String(n).padStart(2, '0');
const clockIST = () => { const d = new Date(Date.now() + 5.5 * 3600e3); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())} IST`; };

function useClock() {
  const [t, setT] = useState(clockIST());
  useEffect(() => { const id = setInterval(() => setT(clockIST()), 1000); return () => clearInterval(id); }, []);
  return t;
}

/** One camera tile. It plays the camera's clips one after the other and starts again at the newest. */
function Tile({ cam, big, onClick }) {
  const [i, setI] = useState(0);
  const [bad, setBad] = useState(false);
  const clips = cam.clips;
  const c = clips[i % clips.length];
  const ref = useRef(null);
  useEffect(() => { setBad(false); }, [c?.vid]);
  useEffect(() => { const v = ref.current; if (v) { v.muted = true; v.play?.().catch(() => {}); } }, [c?.vid]);
  if (!c) return null;
  const next = () => setI(x => (x + 1) % clips.length);
  return <button className={`vw-t ${big ? 'big' : ''}`} onClick={onClick} aria-label={`${cam.id} ${cam.name}: ${c.label}`} data-cam={cam.id}>
    {c.vid && !bad
      ? <video ref={ref} key={c.vid} src={c.vid} poster={c.img} muted playsInline autoPlay preload="auto" loop={clips.length === 1}
          onEnded={next} onError={() => { setBad(true); setTimeout(next, 6000); }} />
      : <img src={c.img} alt="" />}
    <div className="vw-top"><span className="id">{cam.id}</span><span className="nm">{cam.name}</span><span className="rec"><i />REC</span></div>
    <div className="vw-bot"><span className="al"><i style={{ background: SEV[c.sev] || SEV.none }} />{c.label}</span>
      <span className="n">{clips.length > 1 ? `${(i % clips.length) + 1}/${clips.length}` : ''}</span><span className="tm">{c.when}</span></div>
  </button>;
}

function Full({ cam, onClose }) {
  const [i, setI] = useState(0);
  const c = cam.clips[i];
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return <div className="vw-modal" role="dialog" aria-modal="true" aria-label={cam.name} onClick={onClose}>
    <div className="vw-mbox" onClick={e => e.stopPropagation()}>
      {c.vid ? <video key={c.vid} src={c.vid} poster={c.img} controls muted autoPlay playsInline ref={el => { if (el) el.muted = true; }} onEnded={() => setI(x => (x + 1) % cam.clips.length)} />
        : <img src={c.img} alt="" style={{ width: '100%', display: 'block' }} />}
      <div className="h"><b style={{ fontFamily: 'var(--mono)' }}>{cam.id}</b><span style={{ opacity: .8 }}>{cam.name}</span>
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><i style={{ width: 9, height: 9, borderRadius: 2, background: SEV[c.sev] || SEV.none }} />{c.label} · {c.when}</span>
        <span style={{ opacity: .7 }}>clip {i + 1} of {cam.clips.length}</span>
        <button className="btn sm" onClick={() => setI(x => (x + 1) % cam.clips.length)} disabled={cam.clips.length < 2}>Next clip</button>
        <button className="btn sm" onClick={onClose}>Close</button></div>
    </div>
  </div>;
}

/**
 * cams: [{ id, name, group?, clips: [{ vid, img, label, sev: 'bad'|'warn'|'good', when }] }] (newest clip first).
 * legend: [[label, sev]]; note: the line under the wall.
 */
export function VideoWall({ title, sub, cams, legend = [], note, groups }) {
  const clock = useClock();
  const [grid, setGrid] = useState(cams.length <= 4 ? '2' : cams.length <= 9 ? '3' : '3');
  const [grp, setGrp] = useState('all');
  const [page, setPage] = useState(0);
  const [cycle, setCycle] = useState(true);
  const [big, setBig] = useState(null);
  const [full, setFull] = useState(null);
  const list = useMemo(() => cams.filter(c => c.clips.length && (grp === 'all' || c.group === grp)), [cams, grp]);
  const n = Number(grid), per = n * n, pages = Math.max(1, Math.ceil(list.length / per));
  useEffect(() => { setPage(0); setBig(null); }, [grid, grp]);
  useEffect(() => { if (!cycle || pages < 2 || big) return undefined; const id = setInterval(() => setPage(p => (p + 1) % pages), 30000); return () => clearInterval(id); }, [cycle, pages, big]);
  const shown = list.slice(page * per, page * per + per);
  const live = list.length;
  const alerting = list.filter(c => c.clips[0]?.sev === 'bad').length;
  return <div className="vw"><style>{CSS}</style>
    <Card title={title} sub={sub}>
      <div className="vw-bar" style={{ marginBottom: 10 }}>
        <Seg value={grid} onChange={setGrid} options={[{ id: '2', label: '2 × 2' }, { id: '3', label: '3 × 3' }, { id: '4', label: '4 × 4' }]} />
        {groups && <Seg value={grp} onChange={setGrp} options={[{ id: 'all', label: 'All' }, ...groups.map(g => ({ id: g, label: g }))]} />}
        <span className="grow" />
        <span className="vw-pg">{live} cameras · {alerting} with a red alert</span>
        {pages > 1 && <span className="vw-pg">
          <button className="btn sm" onClick={() => setPage(p => (p - 1 + pages) % pages)} aria-label="Previous page">←</button>
          page {page + 1} of {pages}
          <button className="btn sm" onClick={() => setPage(p => (p + 1) % pages)} aria-label="Next page">→</button>
          <button className={`btn sm ${cycle ? 'primary' : ''}`} onClick={() => setCycle(x => !x)}>{cycle ? 'Rotate every 30 s: on' : 'Rotate: off'}</button>
        </span>}
        <span className="vw-clock">{clock}</span>
      </div>
      <div className="vw-grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {shown.map(cam => <Tile key={cam.key || cam.id} cam={cam} big={big === (cam.key || cam.id) && n > 1}
          onClick={() => (big === (cam.key || cam.id) ? setFull(cam) : setBig(cam.key || cam.id))} />)}
      </div>
      <div className="vw-bar" style={{ marginTop: 10 }}>
        <div className="vw-legend">{legend.map(([l, s]) => <span key={l}><i style={{ background: SEV[s] }} />{l}</span>)}</div>
        <span className="grow" />
        <span className="vw-pg">Click a tile to make it large. Click it again to open it with controls.</span>
      </div>
      {note && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>{note}</div>}
    </Card>
    {full && <Full cam={full} onClose={() => setFull(null)} />}
  </div>;
}
