/* Shared pieces of the Prince Pipes group boards: the plant picker, stat tiles with a change, the machine wall,
   the scorecard table with bars and the agent alert list. Charts come from the textiles board kit.
   Colour rule: brand blue for the main series, grey for the comparison, green / amber / red only for a status. */
import React, { useState, useSyncExternalStore } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Card, Tag } from '../components/ui.jsx';
import { PLANTS, PLANT, GROUP, STATES, TYPES, stateCounts } from '../shared/analytics/prince.js';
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
/** Values of one machine under a wall or a table. */
export function MachineDetail({ m }) {
  if (!m) return null;
  return <div className="ppx-det">
    <div className="h">{PLANT[m.plant].name} · {m.id}<span className="muted" style={{ fontWeight: 400 }}>{m.name !== m.id ? m.name : m.sub}</span><Tag c={m.state === 'stop' ? 'bad' : m.state === 'run' ? 'good' : m.state === 'pm' ? 'warn' : 'line'}>{STATES[m.state]}</Tag></div>
    {m.note && <div className="n">{m.note}</div>}
    {FIELDS[m.type](m).map(([l, v]) => <div key={l} className="pkv"><span>{l}</span><b>{v}</b></div>)}
  </div>;
}

/** Every machine as one tile, coloured by run state. groups: [{ title, list }] */
export function Wall({ groups, first }) {
  const all = groups.flatMap(g => g.list);
  const [pick, setPick] = useState(null);
  const cur = all.find(m => m.plant + m.id === pick) || (first && (all.find(m => m.sev === 'bad') || all.find(m => m.sev) || all.find(m => m.state === 'stop'))) || null;
  return <div>
    {groups.filter(g => g.list.length).map(g => { const c = stateCounts(g.list); return <React.Fragment key={g.title}>
      {groups.length > 1 && <div className="ppx-wt"><b>{g.title}</b><span>{g.list.length} machines · {c.run} running{c.stop ? ` · ${c.stop} breakdown` : ''}</span></div>}
      <div className="ppx-wall">{g.list.map(m => <button key={m.plant + m.id} className={`ppx-m ${m.state} ${m.sev === 'warn' ? 'flag' : ''} ${cur && cur.plant + cur.id === m.plant + m.id ? 'on' : ''}`} title={`${PLANT[m.plant].name} ${m.id} · ${m.sub} · ${STATES[m.state]}${m.note ? ' · ' + m.note : ''}`} onClick={() => setPick(m.plant + m.id)}><i />{m.id}</button>)}</div>
    </React.Fragment>; })}
    <MachineDetail m={cur} />
  </div>;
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
