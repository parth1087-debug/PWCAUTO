/* Shared pieces of the textiles agent boards: local CSS, stat tiles, the agent finding card, and chart helpers on recharts.
   Colour rule: brand blue for the main series, grey for the comparison, green / amber / red only for a status. */
import React, { useState } from 'react';
import { ResponsiveContainer, ComposedChart, BarChart, ScatterChart, Scatter, Line, Bar, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceArea, Cell } from 'recharts';
import { Check } from 'lucide-react';
import { Card, Tag } from '../components/ui.jsx';
import { usePalette } from '../components/charts.jsx';

const TZ = 'Asia/Kolkata';
export const nf = (v, d = 1) => (v == null || Number.isNaN(v) ? '—' : Number(v).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d }));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dDay = t => { const d = new Date(t + 5.5 * 3600e3); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };   // date in India
const dHour = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ });

/** Mix two hex colours: t = 0 gives a, t = 1 gives b. */
export function mix(a, b, t) {
  const h = c => { const s = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); };
  const x = h(a), y = h(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
/** Palette of a board: main, comparison grey, and tints of the main colour. */
export function useTones() {
  const p = usePalette();
  const zero = mix(p.axis, p.bg, 0.9);
  return { ...p, main: p.c1, base: mix(p.axis, p.bg, 0.55), soft: mix(p.c1, p.bg, 0.55), faint: mix(p.c1, p.bg, 0.82), tone: i => mix(p.c1, p.bg, [0, 0.28, 0.48, 0.64, 0.78][i] ?? 0.78),
    /* heat map scale: grey for zero, then a darker blue for a higher count */
    heat: (v, max = 5) => (v <= 0 ? zero : mix(p.c1, p.bg, 0.78 - 0.78 * Math.min(1, v / max))) };
}

const CSS = `
.txa { display: grid; gap: 16px; } .txa > *, .txa .grid > * { min-width: 0; }
.txa-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
.txa-tile { background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-md); padding: 13px 16px 12px; min-width: 0; }
.txa-tile .l { font-size: 12px; color: var(--text-2); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.txa-tile .v { font-family: var(--display); font-size: 27px; font-weight: 650; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1.2; margin-top: 3px; white-space: nowrap; }
.txa-tile .v small { font-family: var(--font); font-size: 12px; font-weight: 400; color: var(--muted); margin-left: 4px; letter-spacing: 0; }
.txa-tile .s { font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.txa-tile.bad .v { color: var(--bad); } .txa-tile.warn .v { color: var(--warn); }
.txa-find { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.txa-find .f1 { font-size: 14px; font-weight: 600; line-height: 1.4; margin: 0; }
.txa-find .f2 { font-size: 13px; color: var(--text-2); line-height: 1.45; margin: 0; }
.txa-facts { display: grid; gap: 0; margin-top: 2px; }
.txa-facts div { display: flex; justify-content: space-between; gap: 12px; font-size: 12.5px; padding: 7px 0; border-top: 1px solid var(--line); }
.txa-facts span { color: var(--muted); } .txa-facts b { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.txa-facts b.bad { color: var(--bad); }
.txa-acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 4px; }
.txa-acts .btn.done { color: var(--good); border-color: var(--line); box-shadow: none; }
.txa-leg { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11.5px; color: var(--muted); align-items: center; white-space: nowrap; }
.txa-leg i { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
.txa-leg i.ln { height: 2px; width: 14px; border-radius: 1px; vertical-align: 3px; }
.txa-heat { display: grid; gap: 2px; font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.txa-heat .c { height: 22px; border-radius: 3px; } .txa-heat .hd { text-align: center; line-height: 16px; } .txa-heat .rn { align-self: center; white-space: nowrap; padding-right: 6px; }
.txa-share { display: grid; grid-template-columns: 92px minmax(0, 1fr) 76px 112px; gap: 9px 14px; align-items: center; font-size: 12.5px; }
.txa-share .h { font-size: 11px; color: var(--muted); } .txa-share .n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.txa-share .bar { display: flex; height: 18px; border-radius: 4px; overflow: hidden; gap: 1px; }
.txa-share .bar i { display: block; height: 100%; }
.txa-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.txa-tb th { text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); padding: 6px 22px 8px 0; border-bottom: 1px solid var(--line); white-space: nowrap; }
.txa-tb td { padding: 9px 22px 9px 0; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; }
.txa-tb tr:last-child td { border-bottom: 0; } .txa-tb .n { text-align: right; } .txa-tb th:last-child, .txa-tb td:last-child { padding-right: 0; }
.txa-tb .neg { color: var(--bad); font-weight: 600; }
@media (max-width: 1180px) { .txa-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } .txa .grid { grid-template-columns: minmax(0, 1fr); } }
`;
export const Css = () => <style>{CSS}</style>;

/** Row of stat tiles: [{ label, value, unit, sub, st: 'bad' | 'warn' }] */
export const Tiles = ({ items }) => <div className="txa-tiles">{items.map(t => (
  <div key={t.label} className={`txa-tile ${t.st || ''}`}><div className="l">{t.label}</div><div className="v">{t.value}{t.unit && <small>{t.unit}</small>}</div><div className="s">{t.sub}</div></div>))}</div>;

/** Legend for the card header: [[label, colour, 'line'?]] */
export const Leg = ({ items }) => <div className="txa-leg">{items.map(([l, c, ln]) => <span key={l}><i className={ln ? 'ln' : ''} style={{ background: c }} />{l}</span>)}</div>;

/** The one finding of the agent on a board: two short lines, a few facts and the actions. */
export function Finding({ agent, lines, facts = [], actions = [] }) {
  const [done, setDone] = useState({});
  return <Card title="Agent finding" actions={<Tag c="line">{agent}</Tag>}>
    <div className="txa-find">
      <p className="f1">{lines[0]}</p>
      {lines[1] && <p className="f2">{lines[1]}</p>}
      {facts.length > 0 && <div className="txa-facts">{facts.map(([l, v, st]) => <div key={l}><span>{l}</span><b className={st || ''}>{v}</b></div>)}</div>}
      <div className="txa-acts">{actions.map((a, i) => <button key={a} className={`btn sm ${done[a] ? 'done' : i === 0 ? 'pri' : ''}`} disabled={!!done[a]} onClick={() => setDone(d => ({ ...d, [a]: true }))}>{done[a] && <Check />}{a}</button>)}</div>
    </div>
  </Card>;
}

function Tip({ active, payload, label, unit, dec, time, hours }) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter(p => p.value != null && p.name);
  const f = v => nf(v, Number.isInteger(v) ? 0 : Math.max(dec, 1));   // the tooltip keeps one decimal where the axis has none
  return <div className="tt">
    <div style={{ fontWeight: 600, marginBottom: 2 }}>{time ? (hours ? `${dDay(label)}, ${dHour(label)}` : dDay(label)) : (payload[0].payload.tip || label)}</div>
    {rows.map(p => <div key={p.dataKey} className="row"><span className="dotc" style={{ background: p.payload?._c?.[p.dataKey] || p.color || p.stroke || p.fill }} />{p.name}: <b className="num">{Array.isArray(p.value) ? `${f(p.value[0])} – ${f(p.value[1])}` : f(p.value)}{unit ? ' ' + unit : ''}</b></div>)}
  </div>;
}
const refLabel = (text, color, pos = 'insideTopRight') => ({ value: text, position: pos, fontSize: 10.5, fill: color });

/** Lines, bars, range bars and dots on one chart.
    time: the x key holds a time in ms. hours: label the time axis with the hour. series: [{ key, name, type: 'line' | 'bar' | 'range' | 'dots', color, dash, stack }]
    refs: [{ y, label, color }]  xRefs: [{ x, label }]  bands: [{ y1, y2 } | { x1, x2, label }]  colorFn(d, series): colour of one bar. */
export function Chart({ data, x = 'name', time, hours, series, unit, dec = 1, height = 212, refs = [], xRefs = [], bands = [], yDomain, ticks, tipDec, yWidth = 46, colorFn, barSize = 30, xGap = 44, angle }) {
  const p = useTones();
  const hasBar = series.some(s => s.type === 'bar' || s.type === 'range');
  const tick = t => (hours ? `${dDay(t)} ${dHour(t)}` : dDay(t));
  return <ResponsiveContainer width="100%" height={height}>
    <ComposedChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} barGap={3}>
      <CartesianGrid stroke={p.grid} vertical={false} />
      {time
        ? <XAxis dataKey={x} type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={tick} stroke={p.axis} tickLine={false} axisLine={false} minTickGap={hours ? 70 : xGap} fontSize={11} padding={hasBar ? { left: 16, right: 16 } : undefined} />
        : <XAxis dataKey={x} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11} interval={angle ? 0 : 'preserveStartEnd'} minTickGap={4} angle={angle} textAnchor={angle ? 'end' : 'middle'} height={angle ? 46 : 30} />}
      <YAxis stroke={p.axis} tickLine={false} axisLine={false} width={yWidth} fontSize={11} domain={yDomain || (hasBar ? [0, 'auto'] : ['auto', 'auto'])} ticks={ticks} tickFormatter={v => nf(v, dec)} allowDataOverflow={!!yDomain} />
      <Tooltip content={<Tip unit={unit} dec={tipDec ?? dec} time={time} hours={hours} />} cursor={hasBar ? { fill: p.grid } : { stroke: p.axis, strokeDasharray: '2 2' }} />
      {bands.map((b, i) => <ReferenceArea key={'b' + i} x1={b.x1} x2={b.x2} y1={b.y1} y2={b.y2} fill={b.color || p.axis} fillOpacity={b.opacity ?? 0.09} stroke="none" ifOverflow="hidden" label={b.label ? refLabel(b.label, p.axis, 'insideTop') : undefined} />)}
      {refs.map((r, i) => <ReferenceLine key={'r' + i} y={r.y} stroke={r.color || p.axis} strokeDasharray="4 3" ifOverflow="extendDomain" label={r.label ? refLabel(r.label, r.color || p.axis, r.pos) : undefined} />)}
      {xRefs.map((r, i) => <ReferenceLine key={'x' + i} x={r.x} stroke={p.axis} strokeDasharray="2 3" label={refLabel(r.label, p.axis, r.pos || 'insideTopLeft')} />)}
      {series.map(s => (s.type === 'bar' || s.type === 'range'
        ? <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color || p.main} stackId={s.stack} radius={s.stack ? 0 : s.type === 'range' ? 3 : [3, 3, 0, 0]} maxBarSize={s.type === 'range' ? 14 : barSize} isAnimationActive={false}>
          {colorFn && data.map((d, i) => <Cell key={i} fill={colorFn(d, s) || s.color || p.main} />)}</Bar>
        : s.type === 'dots'
          ? <Line key={s.key} dataKey={s.key} name={s.name} stroke="none" dot={{ r: 3.6, fill: p.bg, stroke: s.color || p.main, strokeWidth: 2 }} activeDot={false} isAnimationActive={false} legendType="none" />
          : <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color || p.main} strokeWidth={s.width || 2} strokeDasharray={s.dash} dot={false} activeDot={{ r: 3.5, strokeWidth: 2, stroke: p.bg }} isAnimationActive={false} />))}
    </ComposedChart>
  </ResponsiveContainer>;
}

/** Horizontal bars, one row for each item. series: [{ key, name, color }] */
export function Rows({ data, series = [{ key: 'v', name: 'Value' }], unit, dec = 0, height = 212, yWidth = 150, colorFn, barSize = 14, refs = [] }) {
  const p = useTones();
  return <ResponsiveContainer width="100%" height={height}>
    <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }} barGap={2}>
      <CartesianGrid stroke={p.grid} horizontal={false} />
      <XAxis type="number" stroke={p.axis} tickLine={false} axisLine={false} fontSize={11} tickFormatter={v => nf(v, dec)} />
      <YAxis type="category" dataKey="name" width={yWidth} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11.5} interval={0} />
      <Tooltip content={<Tip unit={unit} dec={dec} />} cursor={{ fill: p.grid }} />
      {refs.map((r, i) => <ReferenceLine key={i} x={r.x} stroke={r.color || p.axis} strokeDasharray="4 3" label={refLabel(r.label, r.color || p.axis, 'insideTopRight')} />)}
      {series.map(s => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color || p.main} radius={[0, 3, 3, 0]} maxBarSize={barSize} isAnimationActive={false}>
        {colorFn && data.map((d, i) => <Cell key={i} fill={colorFn(d, s) || s.color || p.main} />)}</Bar>)}
    </BarChart>
  </ResponsiveContainer>;
}

/** Scatter of two values. groups: [{ name, data, color }] */
export function Dots({ groups, x, y, xName, yName, xUnit = '', yUnit = '', height = 212, refs = [], xDomain, xTicks }) {
  const p = useTones();
  return <ResponsiveContainer width="100%" height={height}>
    <ScatterChart margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
      <CartesianGrid stroke={p.grid} />
      <XAxis type="number" dataKey={x} name={xName} domain={xDomain || ['auto', 'auto']} ticks={xTicks} stroke={p.axis} tickLine={false} axisLine={false} fontSize={11} />
      <YAxis type="number" dataKey={y} name={yName} stroke={p.axis} tickLine={false} axisLine={false} width={34} fontSize={11} allowDecimals={false} />
      <ZAxis range={[46, 46]} />
      <Tooltip cursor={{ stroke: p.axis, strokeDasharray: '2 2' }} content={({ active, payload }) => { if (!active || !payload?.length) return null; const d = payload[0].payload;
        return <div className="tt"><div style={{ fontWeight: 600, marginBottom: 2 }}>{d.name}</div><div className="num">{xName}: {d[x]} {xUnit}</div><div className="num">{yName}: {d[y]} {yUnit}</div></div>; }} />
      {refs.map((r, i) => <ReferenceLine key={i} x={r.x} stroke={p.axis} strokeDasharray="4 3" label={refLabel(r.label, p.axis, 'insideTopLeft')} />)}
      {groups.map(g => <Scatter key={g.name} name={g.name} data={g.data} fill={g.color} stroke={p.bg} strokeWidth={1} isAnimationActive={false} />)}
    </ScatterChart>
  </ResponsiveContainer>;
}

/** Heat map: one row for each day, one column for each position. One colour, darker for a higher count. */
export function HeatMap({ rows, cols, values, max, unit = '', every = 4, mark, label = 50 }) {
  const p = useTones();
  return <div className="txa-heat" style={{ gridTemplateColumns: `${label}px repeat(${cols.length}, minmax(0, 1fr))` }}>
    {rows.map((rw, ri) => <React.Fragment key={rw}><div className="rn">{rw}</div>
      {values[ri].map((v, ci) => <div key={ci} className="c" title={`${rw} · position ${cols[ci]}: ${v} ${unit}`} style={{ background: p.heat(v, max) }} />)}</React.Fragment>)}
    <div />{cols.map((cn, i) => <div key={cn} className="hd" style={mark && cn >= mark[0] && cn <= mark[1] ? { color: 'var(--text)', fontWeight: 650 } : undefined}>{(i + 1) % every === 0 || i === 0 ? cn : ''}</div>)}
  </div>;
}

/** Price split of each family: raw material, conversion and contribution as shares of the realisation. */
export function ShareBars({ rows }) {
  const p = useTones();
  return <div className="txa-share">
    <div className="h">Family</div><div className="h">Share of the price</div><div className="h n">Price ₹/kg</div><div className="h n">Contribution</div>
    {rows.map(f => <React.Fragment key={f.name}><div>{f.name}</div>
      <div className="bar" title={`${f.name}: raw material ₹${nf(f.rm)}, conversion ₹${nf(f.conv)}, contribution ₹${nf(f.c)} per kg`}>
        <i style={{ width: `${(f.rm / f.real) * 100}%`, background: p.base }} /><i style={{ width: `${(f.conv / f.real) * 100}%`, background: p.soft }} /><i style={{ width: `${(f.c / f.real) * 100}%`, background: p.main }} /></div>
      <div className="n">{nf(f.real)}</div><div className="n" style={{ fontWeight: 650 }}>₹{nf(f.c)} · {nf((f.c / f.real) * 100)} %</div></React.Fragment>)}
  </div>;
}

/** Short table: head [label | [label, 'n']], rows of cells. A cell { v, neg } is shown in red. */
export function Table({ head, rows }) {
  const num = i => Array.isArray(head[i]);
  return <table className="txa-tb"><thead><tr>{head.map((h, i) => <th key={i} className={num(i) ? 'n' : ''}>{num(i) ? h[0] : h}</th>)}</tr></thead>
    <tbody>{rows.map((rw, ri) => <tr key={ri}>{rw.map((cell, i) => <td key={i} className={`${num(i) ? 'n' : ''} ${cell?.neg ? 'neg' : ''}`}>{cell?.v ?? cell}</td>)}</tr>)}</tbody></table>;
}
