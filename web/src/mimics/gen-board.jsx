/* Data-driven agent boards. A board is a function (now, c) → spec:
   { tiles: [{ label, value, unit, sub, st }], main: card, finding: { agent, lines, facts, actions }, rows: [[card, …], …] }
   card: { title, sub, legend: [[label, colour, line?]], kind: 'trend' | 'chart' | 'rows' | 'table' | 'heat' | 'dots' | 'share' | 'node', … }
   Colours in a spec are tone names (main, base, soft, faint, bad, warn, good) or CSS colours. Built on the textiles board components. */
import React, { useMemo } from 'react';
import { Card } from '../components/ui.jsx';
import { Css, Tiles, Leg, Finding, Chart, Rows, Dots, HeatMap, ShareBars, Table, useTones } from './textiles-agents-ui.jsx';

const WARN = '#e8a317', GOOD = '#2f9e5b';
const tone = (p, c) => (c == null ? undefined : c === 'warn' ? WARN : c === 'good' ? GOOD : p[c] || c);

function Body({ k, p }) {
  /* A categorical chart draws bars unless a series asks for a line. */
  const ser = (k.series || [{ key: 'v', name: k.name || 'Value' }]).map(s => ({ ...s, type: s.type || (k.kind === 'chart' ? 'bar' : undefined), color: tone(p, s.color) }));
  const refs = (k.refs || []).map(r => ({ ...r, color: tone(p, r.color) }));
  const colorFn = k.colorBy ? d => (d.st === 'bad' ? p.bad : d.st === 'warn' ? WARN : d.st === 'base' ? p.base : d.st === 'good' ? GOOD : undefined) : undefined;
  switch (k.kind) {
    case 'trend': return <Chart data={k.data} x="t" time hours={k.hours !== false} dec={k.dec ?? 1} unit={k.unit} height={k.height || 212} yDomain={k.yDomain} ticks={k.ticks} refs={refs} xRefs={k.xRefs || []} bands={k.bands || []} series={ser} colorFn={colorFn} barSize={k.barSize} />;
    case 'chart': return <Chart data={k.data} dec={k.dec ?? 1} unit={k.unit} height={k.height || 212} yDomain={k.yDomain} ticks={k.ticks} refs={refs} series={ser} colorFn={colorFn} barSize={k.barSize || 26} angle={k.angle} />;
    case 'rows': return <Rows data={k.data} series={ser} unit={k.unit} dec={k.dec ?? 0} height={k.height || Math.max(150, k.data.length * 26 + 30)} yWidth={k.yWidth || 150} refs={refs} colorFn={colorFn} />;
    case 'table': return <Table head={k.head} rows={k.rows} />;
    case 'heat': return <HeatMap rows={k.rows} cols={k.cols} values={k.values} max={k.max} unit={k.unit} every={k.every || 1} label={k.label || 70} />;
    case 'dots': return <Dots {...k} groups={k.groups.map(g => ({ ...g, color: tone(p, g.color) }))} />;
    case 'share': return <ShareBars rows={k.rows} />;
    case 'node': return k.node;
    default: return null;
  }
}

function GCard({ k, p }) {
  return <Card title={k.title} sub={k.sub} actions={k.legend ? <Leg items={k.legend.map(([l, c, ln]) => [l, tone(p, c), ln])} /> : undefined}><Body k={k} p={p} /></Card>;
}

const cls = row => (row.length === 1 ? '' : row.length === 3 ? 'grid g3' : row.wide ? 'grid g21' : 'grid g2');

/** Board component from a spec function. */
export function makeBoard(specFn) {
  return function GenBoard({ c }) {
    const p = useTones(); const now = c.db.now;
    const s = useMemo(() => specFn(now, c), [now, c]);
    return <div className="txa"><Css />
      <Tiles items={s.tiles} />
      <div className="grid g21"><GCard k={s.main} p={p} /><Finding {...s.finding} /></div>
      {(s.rows || []).map((row, i) => row.length === 1 ? <GCard key={i} k={row[0]} p={p} /> : <div key={i} className={cls(row)}>{row.map((k, j) => <GCard key={j} k={k} p={p} />)}</div>)}
    </div>;
  };
}
/** Several boards: { id: specFn } → { id: Component }. */
export const makeBoards = specs => Object.fromEntries(Object.entries(specs).map(([id, fn]) => [id, makeBoard(fn)]));
/** Row helper: wide(a, b) puts a 2:1 row. */
export const wide = (a, b) => Object.assign([a, b], { wide: true });
