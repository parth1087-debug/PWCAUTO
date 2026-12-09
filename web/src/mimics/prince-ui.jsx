/* Shared pieces of the Prince Pipes group boards: the plant picker, stat tiles with a change, the machine wall,
   the scorecard table with bars and the agent alert list. Charts come from the textiles board kit.
   Colour rule: brand blue for the main series, grey for the comparison, green / amber / red only for a status. */
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Card, Tag } from '../components/ui.jsx';
import { PLANTS, PLANT, GROUP, STATES, TYPES, stateCounts, sinceMin, stateStrip } from '../shared/analytics/prince.js';
import { nf, Css as KitCss } from './textiles-agents-ui.jsx';

export { Tiles, Leg, Finding, Chart, Rows, Table, useTones, nf, mix } from './textiles-agents-ui.jsx';

/* The selected plant is shared by all boards, so a plant stays selected from one board to the next. */
let sel = null; const subs = new Set();
const setSel = v => { sel = v; subs.forEach(f => f()); };
export const usePlant = () => { const id = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => sel); return [id ? PLANT[id] : null, setSel]; };

const CSS = `
.ppx-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.ppx-plants { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 3px; border-radius: 10px; background: var(--bg-3); }
.ppx-plants button { height: 28px; padding: 0 11px; border-radius: 7px; font-size: 12.5px; color: var(--text-2); white-space: nowrap; font-weight: 500; }
.ppx-plants button.on { background: var(--bg); color: var(--text); box-shadow: var(--shadow-md); font-weight: 600; }
.ppx-plants button small { color: var(--muted); font-weight: 400; margin-left: 5px; font-variant-numeric: tabular-nums; }
.ppx-meta { margin-left: auto; font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.ppx-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.ppx-stats.n5 { grid-template-columns: repeat(5, minmax(0, 1fr)); } .ppx-stats.n4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.ppx-stat { background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-md); padding: 13px 16px 12px; min-width: 0; }
.ppx-stat .l { font-size: 12px; color: var(--text-2); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ppx-stat .v { font-family: var(--display); font-size: 27px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1.2; margin-top: 3px; white-space: nowrap; }
.ppx-stat .v small { font-family: var(--font); font-size: 12px; font-weight: 400; color: var(--muted); margin-left: 4px; letter-spacing: 0; }
.ppx-stat .s { font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 3px; }
.ppx-stat .s svg { width: 12px; height: 12px; flex: none; } .ppx-stat .s.good { color: var(--good); } .ppx-stat .s.bad { color: var(--bad); }
.ppx-wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(66px, 1fr)); gap: 5px; }
.ppx-m { height: 34px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font-size: 10.5px; font-variant-numeric: tabular-nums; color: var(--text-2); display: flex; align-items: center; gap: 5px; padding: 0 6px; white-space: nowrap; overflow: hidden; cursor: pointer; }
.ppx-m i { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--good); }
.ppx-m.idle i, .ppx-m.stby i { background: var(--line-2); } .ppx-m.chg i { background: var(--info); } .ppx-m.pm i { background: var(--warn); } .ppx-m.stop i { background: var(--bad); }
.ppx-m.stop { background: var(--bad-soft); border-color: color-mix(in srgb, var(--bad) 40%, var(--line)); color: var(--bad); font-weight: 600; }
.ppx-m.flag { border-color: color-mix(in srgb, var(--warn) 55%, var(--line)); background: var(--warn-soft); }
.ppx-m.on { outline: 2px solid var(--brand); outline-offset: 1px; } .ppx-m:hover { border-color: var(--line-2); }
.ppx-wt { font-size: 11.5px; color: var(--muted); font-weight: 600; margin: 12px 0 6px; display: flex; gap: 8px; align-items: baseline; } .ppx-wt:first-child { margin-top: 0; } .ppx-wt b { color: var(--text); font-size: 12.5px; }
.ppx-sl { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 11.5px; color: var(--muted); align-items: center; white-space: nowrap; }
.ppx-sl i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; }
.ppx-det { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0 18px; border: 1px solid var(--line); border-radius: 8px; padding: 10px 14px; margin-top: 12px; background: var(--bg-2); font-size: 12.5px; }
.ppx-det .h { grid-column: 1 / -1; font-weight: 600; font-size: 13px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; } .ppx-det .n { grid-column: 1 / -1; color: var(--text-2); margin-top: 2px; }
.ppx-det div.pkv { padding: 6px 0 0; } .ppx-det div.pkv span { display: block; font-size: 11px; color: var(--muted); } .ppx-det div.pkv b { font-variant-numeric: tabular-nums; font-weight: 600; }
.ppx-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.ppx-tb th { text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); padding: 5px 14px 8px 0; border-bottom: 1px solid var(--line); white-space: nowrap; }
.ppx-tb td { padding: 8px 14px 8px 0; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ppx-tb tr:last-child td { border-bottom: 0; } .ppx-tb .n { text-align: right; } .ppx-tb th:last-child, .ppx-tb td:last-child { padding-right: 0; }
.ppx-tb tr.pick { cursor: pointer; } .ppx-tb tr.pick:hover td { background: var(--bg-2); } .ppx-tb tr.on td { background: var(--brand-soft); } .ppx-tb tr.tot td { font-weight: 650; border-top: 1px solid var(--line-2); }
.ppx-tb .bad { color: var(--bad); font-weight: 600; } .ppx-tb .warn { color: var(--warn); font-weight: 600; } .ppx-tb .good { color: var(--good); font-weight: 600; } .ppx-tb .mut { color: var(--muted); }
.ppx-tb .wrap { white-space: normal; }
.ppx-cb { display: flex; align-items: center; gap: 8px; justify-content: flex-end; } .ppx-cb em { font-style: normal; min-width: 38px; text-align: right; }
.ppx-cb span { width: 64px; height: 6px; border-radius: 3px; background: var(--bg-3); overflow: hidden; flex: none; } .ppx-cb span i { display: block; height: 100%; border-radius: 3px; }
.ppx-al { display: grid; } .ppx-al > div { padding: 10px 0; border-top: 1px solid var(--line); font-size: 12.5px; line-height: 1.45; } .ppx-al > div:first-child { border-top: 0; padding-top: 0; }
.ppx-al .t { display: flex; gap: 8px; align-items: center; margin-bottom: 3px; } .ppx-al .t b { font-weight: 600; } .ppx-al .t span.a { margin-left: auto; color: var(--muted); font-size: 11.5px; } .ppx-al p { margin: 0; color: var(--text-2); }
.ppx-al .tag { font-size: 10px; letter-spacing: .04em; height: 18px; padding: 0 6px; border-radius: 4px; font-weight: 650; }
.ppx-val { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.ppx-val h4 { margin: 0; font-size: 13px; font-weight: 600; } .ppx-val .sub { font-size: 11.5px; color: var(--muted); margin-bottom: 8px; }
.ppx-val .big { font-family: var(--display); font-size: 24px; font-weight: 650; font-variant-numeric: tabular-nums; letter-spacing: -.02em; } .ppx-val .big small { font-family: var(--font); font-size: 12px; font-weight: 400; color: var(--muted); margin-left: 4px; }
.ppx-val .it { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; font-size: 12.5px; padding: 8px 0 0; margin-top: 8px; border-top: 1px solid var(--line); }
.ppx-val .it .b { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: var(--bg-3); overflow: hidden; } .ppx-val .it .b i { display: block; height: 100%; }
.ppx-gantt { display: grid; grid-template-columns: 54px minmax(0, 1fr); gap: 6px 10px; font-size: 11.5px; align-items: center; }
.ppx-gantt .tr { position: relative; height: 22px; border-radius: 4px; background: var(--bg-3); overflow: hidden; } .ppx-gantt .tr i { position: absolute; top: 0; bottom: 0; }
.ppx-gantt .tr span { position: absolute; top: 3px; font-size: 10.5px; white-space: nowrap; padding: 0 6px; color: var(--text); } .ppx-gantt .ax { display: flex; justify-content: space-between; color: var(--muted); font-size: 10.5px; }
.ppx-note { font-size: 11.5px; color: var(--muted); }
.ppx-ov { position: fixed; inset: 0; z-index: 90; background: rgba(15, 23, 42, .38); display: grid; place-items: center; padding: 20px; }
.ppx-pop { width: 560px; max-width: 100%; max-height: calc(100vh - 40px); overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--shadow-lg); padding: 18px 20px 16px; font-size: 12.5px; }
.ppx-pop .h { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 15px; font-weight: 650; } .ppx-pop .h .x { margin-left: auto; }
.ppx-pop .sub { color: var(--muted); margin-top: 1px; }
.ppx-pop .since { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 14px; margin: 14px 0 10px; padding: 10px 14px; border-radius: 8px; background: var(--bg-2); border: 1px solid var(--line); }
.ppx-pop .since span { display: block; font-size: 11px; color: var(--muted); } .ppx-pop .since b { font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; }
.ppx-pop .strip { display: flex; height: 14px; border-radius: 4px; overflow: hidden; background: var(--bg-3); } .ppx-pop .strip i { display: block; height: 100%; }
.ppx-pop .ax { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--muted); margin: 3px 0 4px; }
.ppx-pop .note { margin: 10px 0 0; padding: 8px 10px; border-radius: 6px; background: var(--warn-soft); color: var(--text); line-height: 1.45; } .ppx-pop .note.bad { background: var(--bad-soft); }
.ppx-pop .kv { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 14px; margin-top: 12px; } .ppx-pop .kv span { display: block; font-size: 11px; color: var(--muted); } .ppx-pop .kv b { font-weight: 600; font-variant-numeric: tabular-nums; }
.ppx-chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; } .ppx-chips > span { font-size: 11.5px; color: var(--muted); font-weight: 600; min-width: 92px; }
.ppx-chip { height: 28px; padding: 0 10px; border-radius: 14px; border: 1px solid var(--line); background: var(--bg); font-size: 12px; color: var(--text-2); display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; cursor: pointer; }
.ppx-chip i { width: 7px; height: 7px; border-radius: 50%; } .ppx-chip small { color: var(--muted); font-variant-numeric: tabular-nums; }
.ppx-chip.on { background: var(--brand-soft); border-color: color-mix(in srgb, var(--brand) 45%, var(--line)); color: var(--brand); font-weight: 600; } .ppx-chip.on small { color: inherit; opacity: .75; }
.ppx-chip:hover { border-color: var(--line-2); }
.ppx-filters { display: grid; gap: 10px; } .ppx-find { height: 28px; border: 1px solid var(--line); border-radius: 8px; padding: 0 10px; font-size: 12px; background: var(--bg); color: var(--text); width: 170px; }
.ppx-spec text { font-family: var(--font); } .ppx-list { max-height: 640px; overflow: auto; }
.ppx-pts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } .ppx-pt { border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; font-size: 11.5px; cursor: pointer; background: var(--bg); text-align: left; }
.ppx-pt.on { outline: 2px solid var(--brand); outline-offset: 1px; } .ppx-pt b { display: block; font-size: 12px; margin-bottom: 4px; } .ppx-pt div { display: flex; justify-content: space-between; gap: 6px; font-variant-numeric: tabular-nums; padding: 1px 0; }
.ppx-pt em { font-style: normal; font-weight: 650; font-size: 10px; color: #fff; border-radius: 3px; padding: 0 5px; min-width: 16px; text-align: center; }
.ppx-doc { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; box-shadow: var(--shadow-md); max-width: 980px; margin: 0 auto; padding: 34px 44px 30px; font-size: 13px; line-height: 1.55; }
.ppx-doc h1 { font-family: var(--display); font-size: 24px; letter-spacing: -.02em; margin: 6px 0 2px; } .ppx-doc h2 { font-size: 14px; margin: 24px 0 8px; padding-bottom: 6px; border-bottom: 1px solid var(--line); display: flex; gap: 8px; align-items: baseline; }
.ppx-doc h2 small { font-weight: 400; color: var(--muted); font-size: 11.5px; } .ppx-doc .meta { color: var(--muted); font-size: 12px; } .ppx-doc .eyebrow { font-size: 11px; font-weight: 650; letter-spacing: .08em; color: var(--brand); }
.ppx-doc ul { margin: 6px 0 0; padding-left: 18px; } .ppx-doc li { margin: 3px 0; }
.ppx-doc .kp { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin-top: 14px; } .ppx-doc .kp div { border: 1px solid var(--line); border-radius: 8px; padding: 9px 11px; }
.ppx-doc .kp span { display: block; font-size: 11px; color: var(--muted); } .ppx-doc .kp b { font-family: var(--display); font-size: 19px; font-variant-numeric: tabular-nums; } .ppx-doc .kp small { display: block; font-size: 11px; }
.ppx-doc .dec { display: grid; gap: 8px; } .ppx-doc .dec > div { border: 1px solid var(--line); border-left: 3px solid var(--brand); border-radius: 6px; padding: 9px 12px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 14px; }
.ppx-doc .dec p { margin: 0; color: var(--text-2); grid-column: 1; } .ppx-doc .dec .val { grid-row: 1 / span 2; grid-column: 2; align-self: center; font-weight: 650; white-space: nowrap; }
.ppx-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 28px; }
.ppx-g2 { display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 3px 10px; font-size: 11.5px; align-items: center; } .ppx-g2 .tr { position: relative; height: 16px; border-radius: 3px; background: var(--bg-3); overflow: hidden; } .ppx-g2 .tr.thin { height: 9px; }
.ppx-g2 .tr i { position: absolute; top: 0; bottom: 0; } .ppx-g2 .tr i.late { outline: 2px solid var(--bad); outline-offset: -2px; } .ppx-g2 .tr span { position: absolute; top: 1px; font-size: 10px; white-space: nowrap; padding: 0 5px; color: #fff; pointer-events: none; }
.ppx-g2 .ax { display: flex; justify-content: space-between; color: var(--muted); font-size: 10.5px; } .ppx-g2 .gap { height: 5px; grid-column: 1 / -1; } .ppx-g2 .peak { position: absolute; top: 0; bottom: 0; background: color-mix(in srgb, var(--warn) 16%, transparent); pointer-events: none; }
.ppx-heat td.c { text-align: right; cursor: default; } .ppx-heat th.pick { cursor: pointer; } .ppx-heat th.sel { color: var(--brand); }
@media print { .ppx-noprint, .side, .top, .art-head { display: none !important; } .ppx-doc { border: 0; box-shadow: none; } }
@media (max-width: 900px) { .ppx-pts, .ppx-two { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ppx-doc { padding: 20px 18px; } .ppx-doc .kp { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 1180px) { .ppx-stats, .ppx-stats.n5, .ppx-stats.n4 { grid-template-columns: repeat(3, minmax(0, 1fr)); } .ppx-val { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) { .ppx-stats, .ppx-stats.n5, .ppx-stats.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .ppx-meta { margin-left: 0; } }
`;
const Css = () => <><KitCss /><style>{CSS}</style></>;

/** Plant picker of a board: all eight plants or one. only: keep the plants that have this asset type. */
export function PlantBar({ only, meta }) {
  const [P, set] = usePlant();
  const list = PLANTS.filter(p => !only || p[only] > 0);
  return <div className="ppx-bar">
    <div className="ppx-plants" role="tablist" aria-label="Plant">
      <button className={!P ? 'on' : ''} onClick={() => set(null)}>All {list.length} plants</button>
      {list.map(p => <button key={p.id} className={P?.id === p.id ? 'on' : ''} onClick={() => set(p.id)}>{p.name}{only && <small>{p[only]}</small>}</button>)}
    </div>
    <div className="ppx-meta"><span className="live" />{meta || 'Live · last 8 hours'}</div>
  </div>;
}

/** Stat tiles. [{ label, value, unit, sub, d: change text, good: true | false }] */
export const Stats = ({ items }) => <div className={`ppx-stats n${items.length}`}>{items.map(t => (
  <div key={t.label} className="ppx-stat"><div className="l">{t.label}</div><div className="v">{t.value}{t.unit && <small>{t.unit}</small>}</div>
    <div className={`s ${t.good == null ? '' : t.good ? 'good' : 'bad'}`}>{t.d && (t.up ? <ArrowUp /> : <ArrowDown />)}{t.d || t.sub}{t.d && t.sub ? <span style={{ color: 'var(--muted)' }}>&nbsp;· {t.sub}</span> : null}</div></div>))}</div>;

export const StateLeg = ({ keys = ['run', 'idle', 'chg', 'pm', 'stop'] }) => { const col = { run: 'var(--good)', idle: 'var(--line-2)', stby: 'var(--line-2)', chg: 'var(--info)', pm: 'var(--warn)', stop: 'var(--bad)' };
  return <div className="ppx-sl">{keys.map(k => <span key={k}><i style={{ background: col[k] }} />{STATES[k]}</span>)}</div>; };

const FIELDS = {
  ext: m => [['Product', m.product], ['Speed against golden run', m.state === 'run' ? `${m.speedPct} %` : '—'], ['OEE this shift', `${nf(m.oee)} %`], ['Give-away', `${nf(m.give)} %`], ['Energy', `${nf(m.kwhkg, 2)} kWh/kg`], ['Die life used', `${m.dieLife} %`]],
  imm: m => [['Mould', `${m.mould} · ${m.cav} cavity`], ['Machine', `${m.ton} T`], ['Cycle against golden shot', m.state === 'run' ? `${m.cyclePct} %` : '—'], ['OEE this shift', `${nf(m.oee)} %`], ['Mould life used', `${m.life} %`], ['Energy', `${nf(m.kwhkg, 2)} kWh/kg`]],
  cpd: m => [['Grade', m.product], ['Batch time against golden', `${m.batchPct} %`], ['Batches today', m.batches], ['Energy', `${m.kwht} kWh/t`]],
  other: m => [['Type', m.sub], ['Run hours this shift', `${nf(m.runH)} h`], ['Load', `${m.kw} kW`]],
  water: m => (m.sub === 'Chiller' ? [['Supply', `${nf(m.supply)} °C`], ['ΔT', `${nf(m.dt)} °C`], ['Power', `${m.kw} kW`], ['Specific power', `${nf(m.kwtr, 2)} kW/TR`]] : m.sub === 'Cooling tower' ? [['Approach', `${nf(m.approach)} °C`], ['Fan power', `${m.kw} kW`]] : [['Duty', m.duty], ['Power', `${m.kw} kW`]]),
  air: m => [['Rated', `${m.rated} kW`], ['Load factor', `${m.lf} %`], ['Power', `${m.kw} kW`], ['Header pressure', `${nf(m.bar)} bar`]],
};
const STCOL = { run: 'var(--good)', idle: 'var(--line-2)', stby: 'var(--line-2)', chg: 'var(--info)', pm: 'var(--warn)', stop: 'var(--bad)' };
const TZ = 'Asia/Kolkata';
export const fmtDur = min => (min >= 2880 ? `${Math.floor(min / 1440)} d ${Math.round((min % 1440) / 60)} h` : min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min` : `${Math.round(min)} min`);
export const fmtStamp = t => new Date(t).toLocaleString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';

/** A window above the page. Esc or a click outside closes it. */
export function Pop({ onClose, children, wide }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return createPortal(<div className="ppx-ov" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="ppx-pop" role="dialog" aria-modal="true" style={wide ? { width: 760 } : undefined}>{children}</div></div>, document.body);
}

/** One machine in a window: the present state with its start time and elapsed time, the last 24 hours and the values. */
export function MachinePop({ m, onClose, extra }) {
  const min = sinceMin(m), strip = stateStrip(m), now = Date.now(), runMin = strip.filter(x => x.state === 'run').reduce((a, x) => a + x.min, 0);
  return <Pop onClose={onClose}>
    <div className="h">{PLANT[m.plant].name} · {m.id}<Tag c={m.state === 'stop' ? 'bad' : m.state === 'run' ? 'good' : m.state === 'pm' ? 'warn' : m.state === 'chg' ? 'info' : 'line'}>{STATES[m.state]}</Tag><button className="ibtn x" onClick={onClose} aria-label="Close"><X size={15} /></button></div>
    <div className="sub">{m.name !== m.id ? m.name + ' · ' : ''}{m.sub} · {PLANT[m.plant].place}</div>
    <div className="since">
      <div><span>{STATES[m.state]} since</span><b>{fmtStamp(now - min * 60e3)}</b></div>
      <div><span>Time elapsed</span><b style={{ color: m.state === 'stop' ? 'var(--bad)' : undefined }}>{fmtDur(min)}</b></div>
      <div><span>Running in the last 24 h</span><b>{nf((runMin / 1440) * 100, 0)} %</b></div>
    </div>
    <div className="strip" title="States of the last 24 hours">{strip.map((x, i) => <i key={i} style={{ width: `${(x.min / 1440) * 100}%`, background: STCOL[x.state] }} title={`${STATES[x.state]} · ${fmtDur(x.min)}`} />)}</div>
    <div className="ax"><span>24 h ago</span><span>18 h</span><span>12 h</span><span>6 h</span><span>Now</span></div>
    <StateLeg keys={[...new Set(strip.map(x => x.state))]} />
    {m.note && <div className={`note ${m.sev === 'bad' ? 'bad' : ''}`}>{m.note}</div>}
    <div className="kv">{FIELDS[m.type](m).map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}{extra}</div>
  </Pop>;
}

/** Every machine as one tile, coloured by run state. A tile opens the machine in a window. groups: [{ title, list }] */
export function Wall({ groups }) {
  const [cur, setCur] = useState(null);
  return <div>
    {groups.filter(g => g.list.length).map(g => { const c = stateCounts(g.list); return <React.Fragment key={g.title}>
      {groups.length > 1 && <div className="ppx-wt"><b>{g.title}</b><span>{g.list.length} machines · {c.run} running{c.stop ? ` · ${c.stop} breakdown` : ''}</span></div>}
      <div className="ppx-wall">{g.list.map(m => <button key={m.plant + m.id} className={`ppx-m ${m.state} ${m.sev === 'warn' ? 'flag' : ''}`} title={`${PLANT[m.plant].name} ${m.id} · ${m.sub} · ${STATES[m.state]} for ${fmtDur(sinceMin(m))}${m.note ? ' · ' + m.note : ''}`} onClick={() => setCur(m)}><i />{m.id}</button>)}</div>
    </React.Fragment>; })}
    {!groups.some(g => g.list.length) && <div className="ppx-note" style={{ padding: '18px 0' }}>No machine matches the filters.</div>}
    {cur && <MachinePop m={cur} onClose={() => setCur(null)} />}
  </div>;
}

/** Filter chips with more than one selection. items: [{ k, label, n, dot }]; value: array of keys, empty = all. */
export function Chips({ label, items, value, onChange, single }) {
  const tog = k => onChange(single ? [k] : value.includes(k) ? value.filter(x => x !== k) : [...value, k]);
  return <div className="ppx-chips"><span>{label}</span>
    {!single && <button className={`ppx-chip ${value.length ? '' : 'on'}`} onClick={() => onChange([])}>All</button>}
    {items.map(t => <button key={t.k} className={`ppx-chip ${value.includes(t.k) ? 'on' : ''}`} aria-pressed={value.includes(t.k)} onClick={() => tog(t.k)}>{t.dot && <i style={{ background: t.dot }} />}{t.label}{t.n != null && <small>{t.n}</small>}</button>)}
  </div>;
}
export const stateDot = k => STCOL[k];

/** A spectrum or a waveform as an SVG line. pts: [{ x, y }]; peaks: [{ x, y, label }]; two-sided: the zero line is in the middle. */
export function Spec({ pts, peaks = [], xmax, unit, xUnit = 'Hz', color = 'var(--brand)', h = 190, twoSided, marks = [], note }) {
  const W = 640, L = 40, R = 8, T = 14, B = 22, ymax = Math.max(...pts.map(p => Math.abs(p.y)), 0.001) * 1.18;
  const X = x => L + (x / xmax) * (W - L - R), Y = y => (twoSided ? T + (h - T - B) / 2 - (y / ymax) * ((h - T - B) / 2) : h - B - (y / ymax) * (h - T - B));
  const d = 'M' + pts.map(p => `${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(' L');
  return <svg viewBox={`0 0 ${W} ${h}`} className="ppx-spec" style={{ width: '100%', display: 'block' }} role="img">
    {[0, 0.5, 1].map(t => { const y = twoSided ? Y((t - 0.5) * 2 * ymax / 1.18) : Y(t * ymax / 1.18); return <g key={t}><line x1={L} x2={W - R} y1={y} y2={y} stroke="var(--line)" /><text x={L - 5} y={y + 3} textAnchor="end" fontSize="9.5" fill="var(--muted)">{nf(twoSided ? (t - 0.5) * 2 * ymax / 1.18 : t * ymax / 1.18, ymax < 3 ? 2 : 1)}</text></g>; })}
    {[0, 0.25, 0.5, 0.75, 1].map(t => <text key={t} x={X(t * xmax)} y={h - 7} textAnchor={t === 1 ? 'end' : t === 0 ? 'start' : 'middle'} fontSize="9.5" fill="var(--muted)">{nf(t * xmax, 0)}{t === 1 ? ' ' + xUnit : ''}</text>)}
    {marks.map((mk, i) => <line key={i} x1={X(mk.x)} x2={X(mk.x)} y1={T} y2={h - B} stroke={mk.color || 'var(--bad)'} strokeDasharray="3 3" opacity=".55" />)}
    {!twoSided && <path d={`${d} L${X(xmax)} ${h - B} L${L} ${h - B} Z`} fill={color} opacity=".1" />}
    <path d={d} fill="none" stroke={color} strokeWidth={twoSided ? 0.9 : 1.3} strokeLinejoin="round" />
    {peaks.filter(p => p.label).map((p, i) => <text key={i} x={Math.min(W - R - 14, X(p.x))} y={Math.max(T - 3, Y(p.y) - 4)} textAnchor="middle" fontSize="9.5" fontWeight="650" fill="var(--text)">{p.label}</text>)}
    <text x={L} y={10} fontSize="9.5" fill="var(--muted)">{unit}</text>{note && <text x={W - R} y={10} textAnchor="end" fontSize="9.5" fill="var(--muted)">{note}</text>}
  </svg>;
}

/** Number with a small bar: the cell of a scorecard. */
export const Bar = ({ v, max, min = 0, color = 'var(--brand)', text }) => <div className="ppx-cb"><em>{text ?? v}</em><span><i style={{ width: `${Math.max(3, Math.min(100, ((v - min) / (max - min)) * 100))}%`, background: color }} /></span></div>;

/** Table with number columns, bars and a row to select. cols: [{ k, label, n, f: row => cell, cls: row => class }] */
export function Grid({ cols, rows, onPick, on, total, max = 99 }) {
  return <div style={{ overflowX: 'auto' }}><table className="ppx-tb"><thead><tr>{cols.map(c => <th key={c.label} className={c.n ? 'n' : ''}>{c.label}</th>)}</tr></thead>
    <tbody>{rows.slice(0, max).map((rw, i) => <tr key={i} className={`${onPick ? 'pick' : ''} ${on && on(rw) ? 'on' : ''}`} onClick={onPick ? () => onPick(rw) : undefined}>
      {cols.map(c => <td key={c.label} className={`${c.n ? 'n' : ''} ${c.cls ? c.cls(rw) || '' : ''} ${c.wrap ? 'wrap' : ''}`}>{c.f ? c.f(rw) : rw[c.k]}</td>)}</tr>)}
      {total && <tr className="tot">{cols.map((c, i) => <td key={c.label} className={c.n ? 'n' : ''}>{total[i]}</td>)}</tr>}</tbody></table></div>;
}

/** Agent alerts, newest first. */
export const Alerts = ({ items }) => <div className="ppx-al">{items.map((a, i) => <div key={i}>
  <div className="t"><Tag c={a.c}>{a.tag}</Tag><b>{a.plant ? `${PLANT[a.plant].name} ${a.m}` : a.m}</b><span className="a">{a.age}</span></div><p>{a.text}</p></div>)}</div>;

export const typeLabel = k => TYPES.find(t => t.key === k).label;
export const Board = ({ children, only, meta, noBar }) => <div className="txa"><Css />{!noBar && <PlantBar only={only} meta={meta} />}{children}</div>;
export { Card, Tag };
