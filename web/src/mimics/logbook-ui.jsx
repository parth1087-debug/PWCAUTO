/* Shared pieces for the digital logbook screens: local CSS, stat tiles, Pareto rows, small helpers.
   These screens are app boards (cards, tables, charts), not process drawings. */
import React from 'react';
import { fmtNum } from '../lib/data.js';

export const nf = (v, d = 0) => (v == null || Number.isNaN(v) ? '—' : v.toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }));
const TZ = 'Asia/Kolkata';
export const hm = t => new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ });
export const dm = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: TZ });
/** minutes → "35 min", "6 h 10 min", "12 d" */
export const age = m => (m < 60 ? `${Math.round(m)} min` : m < 1440 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min` : `${nf(m / 1440, m < 2880 ? 1 : 0)} d`);

const CSS = `
.lb { display: grid; gap: 16px; } .lb > *, .lb-two > *, .lb-side > * { min-width: 0; }
.lb-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.lb-tile { background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-md); padding: 12px 14px; text-align: left; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
button.lb-tile { cursor: pointer; } button.lb-tile:hover { border-color: var(--line-2); } .lb-tile.on { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-ring); }
.lb-tile .l { font-size: 12px; color: var(--text-2); font-weight: 500; display: flex; align-items: center; gap: 6px; }
.lb-tile .l svg { width: 14px; height: 14px; flex: none; }
.lb-tile .v { font-family: var(--display); font-size: 26px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1.15; }
.lb-tile .v small { font-size: 12px; font-weight: 400; color: var(--muted); margin-left: 4px; letter-spacing: 0; }
.lb-tile .s { font-size: 11.5px; color: var(--muted); }
.lb-tile.bad .l svg, .lb-tile.bad .v { color: var(--bad); } .lb-tile.warn .l svg { color: var(--warn); } .lb-tile.good .l svg { color: var(--good); } .lb-tile.info .l svg { color: var(--info); }
.lb-bar { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; }
.lb-bar .lbl { font-size: 12px; color: var(--muted); }
.lb-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.lb-chips button { height: 28px; padding: 0 11px; border-radius: 14px; border: 1px solid var(--line-2); font-size: 12px; background: var(--bg); color: var(--text-2); white-space: nowrap; }
.lb-chips button.on { background: var(--brand-soft); border-color: var(--brand); color: var(--brand); font-weight: 600; }
.lb-mx { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
.lb-mx th { font-size: 11px; font-weight: 600; color: var(--muted); text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--line); white-space: nowrap; background: var(--bg-2); position: sticky; top: 0; }
.lb-mx th.s, .lb-mx td.s { text-align: center; width: 44px; padding-left: 2px; padding-right: 2px; }
.lb-mx th.now { color: var(--brand); box-shadow: inset 0 -2px 0 var(--brand); }
.lb-mx td { padding: 5px 6px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.lb-mx td.now { background: color-mix(in srgb, var(--brand-soft) 55%, transparent); }
.lb-mx tr.grp td { background: var(--bg-2); font-weight: 600; font-size: 12px; padding: 7px 10px; }
.lb-mx td.nm { padding-left: 10px; min-width: 190px; } .lb-mx td.nm small { display: block; color: var(--muted); font-size: 11px; }
.lb-c { width: 34px; height: 24px; border-radius: 6px; display: inline-grid; place-items: center; border: 1px solid transparent; position: relative; }
.lb-c svg { width: 13px; height: 13px; }
.lb-c.done { background: var(--good-soft); color: var(--good); border-color: color-mix(in srgb, var(--good) 30%, transparent); }
.lb-c.late { background: var(--warn-soft); color: var(--warn); border-color: color-mix(in srgb, var(--warn) 40%, transparent); }
.lb-c.missed { background: var(--bad); color: #fff; }
.lb-c.due { background: var(--bg); color: var(--brand); border: 1.5px dashed var(--brand); }
.lb-c.approval { background: var(--info-soft); color: var(--info); border-color: color-mix(in srgb, var(--info) 40%, transparent); }
.lb-c.upcoming { background: var(--bg-3); color: var(--muted); }
.lb-c.sel { outline: 2px solid var(--text); outline-offset: 1px; }
.lb-c .ool { position: absolute; top: -4px; right: -4px; width: 10px; height: 10px; border-radius: 50%; background: var(--bad); border: 2px solid var(--bg); }
.lb-leg { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; color: var(--text-2); align-items: center; }
.lb-leg span { display: inline-flex; align-items: center; gap: 6px; }
.lb-leg .lb-c { width: 24px; height: 18px; }
.lb-det { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px 20px; align-items: center; padding: 14px 16px; border-top: 1px solid var(--line); background: var(--bg-2); border-radius: 0 0 var(--radius) var(--radius); }
.lb-par { display: grid; gap: 7px; }
.lb-par .r { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(60px, 1fr) 52px 40px; gap: 10px; align-items: center; font-size: 12.5px; }
.lb-par .r.h { font-size: 11px; color: var(--muted); }
.lb-par .tr { height: 12px; background: var(--bg-3); border-radius: 0 4px 4px 0; overflow: hidden; } .lb-par .tr i { display: block; height: 100%; border-radius: 0 4px 4px 0; }
.lb-par .n { text-align: right; font-variant-numeric: tabular-nums; }
.lb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 8px 14px; margin-bottom: 10px; }
.lb-stats div b { display: block; font-family: var(--display); font-size: 19px; font-weight: 650; font-variant-numeric: tabular-nums; } .lb-stats div span { font-size: 11.5px; color: var(--muted); }
.lb-stats div b small { font-size: 11.5px; font-weight: 400; color: var(--muted); margin-left: 3px; }
.lb-leg2 { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 11.5px; color: var(--text-2); margin-top: 6px; } .lb-leg2 i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
.lb-leg2 i.ln { height: 2px; width: 14px; border-radius: 1px; vertical-align: 3px; }
.lb-heat { display: grid; gap: 2px; font-size: 10.5px; align-items: center; min-width: 560px; }
.lb-heat .hn { font-size: 11.5px; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 8px; }
.lb-heat .hc { height: 22px; border-radius: 3px; display: grid; place-items: center; font-variant-numeric: tabular-nums; color: var(--text); }
.lb-heat .hd { text-align: center; color: var(--muted); }
.lb-kan { display: grid; grid-template-columns: repeat(5, minmax(220px, 1fr)); gap: 12px; align-items: start; min-width: 1140px; }
.lb-col { background: var(--bg-2); border: 1px solid var(--line); border-radius: var(--radius); padding: 8px; display: grid; gap: 8px; align-content: start; min-height: 120px; }
.lb-col h4 { margin: 2px 4px 0; font-size: 12px; font-weight: 600; display: flex; align-items: center; gap: 6px; } .lb-col h4 span { color: var(--muted); font-weight: 400; }
.lb-wf { background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 10px; text-align: left; display: grid; gap: 6px; box-shadow: var(--shadow); width: 100%; min-width: 0; }
.lb-wf:hover { border-color: var(--line-2); } .lb-wf.on { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-ring); } .lb-wf.br { border-left: 3px solid var(--bad); }
.lb-wf .tt1 { font-size: 12.5px; font-weight: 600; line-height: 1.3; }
.lb-wf .meta { display: flex; flex-wrap: wrap; gap: 4px 8px; font-size: 11.5px; color: var(--muted); align-items: center; }
.lb-wf .meta svg { width: 12px; height: 12px; vertical-align: -2px; }
.lb-esc { display: inline-flex; gap: 2px; align-items: center; } .lb-esc i { width: 7px; height: 7px; border-radius: 50%; background: var(--bg-3); border: 1px solid var(--line-2); } .lb-esc i.on { background: var(--warn); border-color: var(--warn); } .lb-esc i.on.hi { background: var(--bad); border-color: var(--bad); }
.lb-trail { display: grid; gap: 0; } .lb-trail .st { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 10px; position: relative; padding-bottom: 12px; }
.lb-trail .st::before { content: ""; position: absolute; left: 6px; top: 14px; bottom: 0; width: 1px; background: var(--line-2); } .lb-trail .st:last-child::before { display: none; }
.lb-trail .dot { width: 13px; height: 13px; border-radius: 50%; border: 2px solid var(--line-2); background: var(--bg); margin-top: 3px; } .lb-trail .dot.ag { border-color: var(--brand); } .lb-trail .dot.ok { border-color: var(--good); background: var(--good); } .lb-trail .dot.esc { border-color: var(--bad); background: var(--bad); }
.lb-trail .hd { font-size: 12.5px; } .lb-trail .hd b { font-weight: 600; } .lb-trail .cm { font-size: 12px; color: var(--text-2); margin-top: 1px; }
.lb-stage { display: flex; gap: 0; margin: 4px 0 12px; overflow-x: auto; } .lb-stage span { flex: 1; min-width: 86px; text-align: center; font-size: 11.5px; padding: 6px 4px; border-bottom: 3px solid var(--line); color: var(--muted); white-space: nowrap; }
.lb-stage span.dn { border-color: var(--good); color: var(--text-2); } .lb-stage span.cur { border-color: var(--brand); color: var(--brand); font-weight: 600; }
.lb-ev td.f-bad { color: var(--bad); font-weight: 600; } .lb-ev td.f-warn { color: var(--warn); font-weight: 600; } .lb-ev td.f-good { color: var(--good); font-weight: 600; }
.lb-cmp { display: grid; gap: 12px; } .lb-cmp .r { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.5fr) 84px; gap: 14px; align-items: center; font-size: 12.5px; }
.lb-cmp .bars { display: grid; gap: 3px; } .lb-cmp .b { display: grid; grid-template-columns: 46px minmax(0, 1fr) 64px; gap: 8px; align-items: center; font-size: 11.5px; color: var(--muted); }
.lb-cmp .b .tr { height: 9px; background: var(--bg-3); border-radius: 0 4px 4px 0; } .lb-cmp .b .tr i { display: block; height: 100%; border-radius: 0 4px 4px 0; } .lb-cmp .b .n { text-align: right; color: var(--text); font-variant-numeric: tabular-nums; }
.lb-cmp .chg { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--good); }
.lb-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
.lb-side { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 16px; align-items: start; }
@media (max-width: 900px) {
  .lb-two, .lb-side { grid-template-columns: 1fr; } .lb-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } .lb-tile .v { font-size: 21px; }
  .lb-det { grid-template-columns: 1fr; } .lb-cmp .r { grid-template-columns: 1fr; gap: 4px; } .lb-cmp .chg { text-align: left; }
  .lb-par .r { grid-template-columns: minmax(0, 1.4fr) minmax(40px, 1fr) 44px 34px; gap: 6px; font-size: 12px; }
}`;
export const Css = () => <style>{CSS}</style>;

/** Stat tile. kind: good | warn | bad | info */
export function Tile({ icon: Icon, label, value, unit, sub, kind = '', on, onClick }) {
  const body = <><div className="l">{Icon && <Icon />}<span className="ellipsis">{label}</span></div><div className="v">{value}{unit && <small>{unit}</small>}</div>{sub && <div className="s">{sub}</div>}</>;
  return onClick ? <button className={`lb-tile ${kind} ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={!!on}>{body}</button> : <div className={`lb-tile ${kind}`}>{body}</div>;
}
/** Filter chips: options [{ id, label, n? }] */
export function Chips({ value, options, onChange, label }) {
  return <div className="lb-chips" role="group" aria-label={label}>{options.map(o => <button key={o.id} className={o.id === value ? 'on' : ''} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.label}{o.n != null && <span className="muted" style={{ marginLeft: 5 }}>{o.n}</span>}</button>)}</div>;
}
/** Pareto as labelled rows: bar, value and cumulative share. items [{ name, value, cum? }] */
export function Pareto({ items, unit, color = 'var(--brand)', head = ['', '', 'Count', 'Cum.'], dec = 0, onPick, picked }) {
  const mx = Math.max(...items.map(i => i.value), 1), total = items.reduce((a, b) => a + b.value, 0) || 1; let acc = 0;
  return <div className="lb-par">
    <div className="r h"><span>{head[0]}</span><span>{head[1]}</span><span className="n">{head[2]}</span><span className="n">{head[3]}</span></div>
    {items.map(i => { acc += i.value; const cum = i.cum ?? Math.round((acc / total) * 100);
      return <div className="r" key={i.name} title={`${i.name}: ${fmtNum(i.value, dec)}${unit ? ' ' + unit : ''} · cumulative ${cum} %`} onClick={onPick ? () => onPick(i) : undefined} style={onPick ? { cursor: 'pointer', fontWeight: picked === i.name ? 650 : 400 } : undefined}>
        <span className="ellipsis">{i.name}</span><div className="tr"><i style={{ width: `${(i.value / mx) * 100}%`, background: i.color || color }} /></div><span className="n">{fmtNum(i.value, dec)}{unit ? ' ' + unit : ''}</span><span className="n muted">{cum}%</span></div>; })}
  </div>;
}
export const Stats = ({ items }) => <div className="lb-stats">{items.map(([l, v, un, col]) => <div key={l}><b style={col ? { color: col } : undefined}>{v}{un && <small>{un}</small>}</b><span>{l}</span></div>)}</div>;
/** Legend under a chart: [[label, colour, 'line'?]] */
export const Legend = ({ items }) => <div className="lb-leg2">{items.map(([l, c, ln]) => <span key={l}><i className={ln ? 'ln' : ''} style={{ background: c }} />{l}</span>)}</div>;
