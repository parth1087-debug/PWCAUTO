/* Shared pieces of the Navya Tyres boards: the plant picker (3 plants), board tabs, the asset state window, the agent alert list
   and the camera frame of the vision boards. Tiles, tables and charts come from the Prince Pipes and textiles board kits.
   Colour rule: brand blue for the main series, grey for the comparison, green / amber / red only for a status. */
import React, { useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { Tabs as UiTabs, Tag } from '../components/ui.jsx';
import { Board as PBoard, Pop, fmtDur, fmtStamp, nf } from './prince-ui.jsx';
import { PLANTS, PLANT, STATES, STATE_COL, stateStrip } from '../shared/analytics/tyre.js';

export { Card, Tag, Stats, Grid, Bar, Pop, Chips, Spec, fmtDur, fmtStamp, Tiles, Leg, Finding, Chart, Rows, Table, useTones, nf, mix } from './prince-ui.jsx';
export { Dots, HeatMap } from './textiles-agents-ui.jsx';

/* The selected plant is shared by all tyre boards, so a plant stays selected from one board to the next. */
let sel = null; const subs = new Set();
const setSel = v => { sel = v; subs.forEach(f => f()); };
export const usePlant = () => { const id = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => sel); return [id ? PLANT[id] : null, setSel]; };

const CSS = `
.lgb-plants { display: inline-flex; flex-wrap: wrap; gap: 3px; padding: 3px; border-radius: 10px; background: var(--bg-3); }
.lgb-plants button { height: 27px; padding: 0 10px; border-radius: 7px; font-size: 12px; color: var(--text-2); white-space: nowrap; font-weight: 500; }
.lgb-plants button.on { background: var(--bg); color: var(--text); box-shadow: var(--shadow-md); font-weight: 600; }
.lgb-plants button small { color: var(--muted); font-weight: 400; margin-left: 4px; }
.lgb-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.lgb-meta { margin-left: auto; font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.lgb-tabs { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; } .lgb-tabs .tabs { margin: 0; }
.lgb-tabs .hint { font-size: 12px; color: var(--muted); margin-left: auto; }
.lgb-scope { font-size: 12px; color: var(--muted); } .lgb-scope b { color: var(--text); font-weight: 600; }
.lgb-frame { position: relative; border-radius: 8px; overflow: hidden; background: #0d1117; }
.lgb-frame svg { display: block; width: 100%; }
.lgb-kv { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px 16px; font-size: 12.5px; }
.lgb-kv span { display: block; font-size: 11px; color: var(--muted); } .lgb-kv b { font-weight: 600; font-variant-numeric: tabular-nums; }
.lgb-steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; counter-reset: s; }
.lgb-steps > div { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; font-size: 12px; line-height: 1.45; background: var(--bg); }
.lgb-steps > div b { display: block; font-size: 12.5px; margin-bottom: 2px; } .lgb-steps > div b::before { counter-increment: s; content: counter(s) '  '; color: var(--brand); font-weight: 700; }
.lgb-gal { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.lgb-gal figure { margin: 0; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: var(--bg); cursor: pointer; }
.lgb-gal figure.on { outline: 2px solid var(--brand); outline-offset: 1px; }
.lgb-gal figcaption { padding: 6px 8px; font-size: 11.5px; display: flex; justify-content: space-between; gap: 6px; } .lgb-gal figcaption small { color: var(--muted); }
@media (max-width: 1000px) { .lgb-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); } .lgb-meta { margin-left: 0; } }
`;

/** Plant picker of a board: all plants or one. only: keep the plants for which only(P) is true. count: small number after the name. */
export function PlantBar({ only, count, meta, all = true }) {
  const [P, set] = usePlant();
  const list = PLANTS.filter(p => !only || only(p));
  const cur = P && list.some(p => p.id === P.id) ? P : null;
  return <div className="lgb-bar">
    <div className="lgb-plants" role="tablist" aria-label="Plant">
      {all && list.length > 1 && <button className={!cur ? 'on' : ''} onClick={() => set(null)}>All {list.length} plants</button>}
      {list.map(p => <button key={p.id} className={cur?.id === p.id || list.length === 1 ? 'on' : ''} onClick={() => set(p.id)}>{p.name}{count && <small>{count(p)}</small>}</button>)}
    </div>
    <div className="lgb-meta"><span className="live" />{meta || 'Live · demo data'}</div>
  </div>;
}
/** The plant of a board that needs one plant: the selected plant if it is in the list, else the default. */
export const usePlantOr = (def, only) => { const [P, set] = usePlant(); const ok = P && (!only || only(P)); return [ok ? P : PLANT[def], set, !ok]; };

/** A board: the CSS of the kits, the plant picker and the content. noBar: no picker (the board has its own). */
export const Board = ({ children, only, count, meta, noBar, all }) => <PBoard noBar><style>{CSS}</style>{!noBar && <PlantBar only={only} count={count} meta={meta} all={all} />}{children}</PBoard>;

/** Tabs at the top of a board. tabs: [{ id, label }]. Returns [tab, element]. */
export function useTabs(tabs, hint) {
  const [t, setT] = useState(tabs[0].id);
  return [t, <div className="lgb-tabs"><UiTabs value={t} tabs={tabs} onChange={setT} />{hint && <span className="hint">{hint}</span>}</div>];
}

/** Line that says which plant a one-plant view shows when no plant is selected. */
export const Scope = ({ P, fallback }) => (fallback ? <div className="lgb-scope">Shown for <b>{P.name}</b>. Select a plant at the top to see another plant.</div> : null);

/** One asset in a window: the present state with its start time and elapsed time, the last 24 hours and the values. */
export function AssetPop({ m, onClose, rows = [] }) {
  const strip = stateStrip(m), runMin = strip.filter(x => x.state === 'run').reduce((a, x) => a + x.min, 0), now = Date.now();
  return <Pop onClose={onClose}>
    <div className="h">{PLANT[m.plant].name} · {m.id}<Tag c={m.state === 'trip' ? 'bad' : m.state === 'run' ? 'good' : m.state === 'idle' ? 'warn' : m.state === 'pm' ? 'info' : m.state === 'chg' ? 'info' : 'line'}>{STATES[m.state]}</Tag><button className="ibtn x" onClick={onClose} aria-label="Close"><X size={15} /></button></div>
    <div className="sub">{m.label} · {PLANT[m.plant].place}</div>
    <div className="since">
      <div><span>{STATES[m.state]} since</span><b>{fmtStamp(now - m.since * 60e3)}</b></div>
      <div><span>Time elapsed</span><b style={{ color: m.state === 'trip' ? 'var(--bad)' : undefined }}>{fmtDur(m.since)}</b></div>
      <div><span>Running in the last 24 h</span><b>{nf((runMin / 1440) * 100, 0)} %</b></div>
    </div>
    <div className="strip" title="States of the last 24 hours">{strip.map((x, i) => <i key={i} style={{ width: `${(x.min / 1440) * 100}%`, background: STATE_COL[x.state] }} title={`${STATES[x.state]} · ${fmtDur(x.min)}`} />)}</div>
    <div className="ax"><span>24 h ago</span><span>18 h</span><span>12 h</span><span>6 h</span><span>Now</span></div>
    {m.note && <div className={`note ${m.sev === 'bad' ? 'bad' : ''}`}>{m.note}</div>}
    <div className="kv">{[['Rated', m.type === 'tr' ? `${nf(m.rated, 0)} kVA` : `${nf(m.rated, 0)} kW`], ['Load now', m.type === 'tr' ? `${nf(m.kw, 0)} kVA` : m.load ? `${m.load} %` : '—'], ['Power now', m.type === 'tr' ? '—' : `${nf(m.kw, 0)} kW`], ['Energy today', `${nf(m.kwhDay, 0)} kWh`], ...rows].map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}</div>
  </Pop>;
}

/** Agent alerts, newest first: [{ plant, m, c, tag, age, text }] */
export const Alerts = ({ items }) => <div className="ppx-al">{items.map((a, i) => <div key={i}>
  <div className="t"><Tag c={a.c}>{a.tag}</Tag><b>{a.plant ? `${PLANT[a.plant].name} · ${a.m}` : a.m}</b><span className="a">{a.age}</span></div><p>{a.text}</p></div>)}</div>;

/** Key values in a grid: [[label, value]] */
export const KV = ({ items }) => <div className="lgb-kv">{items.map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}</div>;

/** How a solution works in 4 steps: [[title, text]] */
export const Steps = ({ items }) => <div className="lgb-steps">{items.map(([t, x]) => <div key={t}><b>{t}</b>{x}</div>)}</div>;

/* Camera frame colours: dark background like a real camera view, boxes red for a reject, green for a pass. */
export const CAM = { bg: '#0d1117', steel: '#8a96a3', steel2: '#5b6672', dark: '#2a323c', hi: '#c9d3dd', ok: '#3ddc84', bad: '#ff5a5f', warn: '#ffb020', txt: '#e8edf2', dim: '#8b96a3' };
/** Box around a found defect with its label. */
export const DetBox = ({ x, y, w, h, label, col = CAM.bad }) => <g><rect x={x} y={y} width={w} height={h} fill="none" stroke={col} strokeWidth="2" rx="2" />
  <rect x={x} y={y - 15} width={Math.max(40, label.length * 5.6 + 8)} height="14" fill={col} rx="2" /><text x={x + 4} y={y - 4.5} fontSize="9.5" fontWeight="700" fill="#0d1117">{label}</text></g>;
/** Text overlay of a camera: station, time and verdict. */
export const CamHud = ({ w, h, station, verdict, ok, fps, conf }) => <g fontFamily="var(--mono, monospace)">
  <rect x="0" y="0" width={w} height="22" fill="rgba(0,0,0,.55)" /><text x="8" y="15" fontSize="10.5" fill={CAM.txt}>{station}</text>
  <text x={w - 8} y="15" textAnchor="end" fontSize="10.5" fill={CAM.dim}>{fps} fps · REC</text><circle cx={w - 18 - (String(fps).length + 10) * 6.3} cy="11" r="3.5" fill={CAM.bad} />
  <rect x="0" y={h - 24} width={w} height="24" fill="rgba(0,0,0,.55)" /><text x="8" y={h - 8} fontSize="11" fontWeight="700" fill={ok ? CAM.ok : CAM.bad}>{verdict}</text>
  {conf != null && <text x={w - 8} y={h - 8} textAnchor="end" fontSize="10.5" fill={CAM.dim}>confidence {conf} %</text>}</g>;
