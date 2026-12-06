/* Generic process view from a layout spec. Units sit in zones, left to right, with an icon, a name and up to three live values;
   consecutive units in a zone are joined by a flowing pipe; extra links join zones. The right column holds live tiles and the open alert.
   makeFlow({ title, note, h, zones: [{ label, x, y, w, h, units: [{ a, kind, label, vals: [tag | [tag, label]] }], link: 'process' | 'gas' | … | false }],
              links: [[fromAsset, toAsset, kind]], side: { title, tiles: [[a, t, label, sub]], event: ASSET-ID, notes: [text] } }) */
import React from 'react';
import { Mimic, Title, Zone, Equip, Val, Pipe, Tank, Pump, Fan, Motor, HX, Cyclone, Drum, Vessel, Conveyor, Box, Flame, Transformer, useMimic } from './kit.jsx';
import { T, MUT, Panel, LiveTile, EventCard, Para } from './cables-ui.jsx';

const IW = 88, IH = 70;
/* icon in the box (x, y, IW, IH); on = running */
export function Icon({ kind, x, y, on = true, hot }) {
  const cx = x + IW / 2, cy = y + IH / 2;
  switch (kind) {
    case 'vessel': return <Vessel x={cx - 22} y={y} w={44} h={IH} level={0.55} on={on} />;
    case 'reactor': return <Vessel x={cx - 24} y={y + 10} w={48} h={IH - 10} agitator jacket on={on} hot={hot} />;
    case 'tank': return <Tank x={cx - 26} y={y + 4} w={52} h={IH - 4} level={0.62} />;
    case 'silo': return <Tank x={cx - 24} y={y} w={48} h={IH} cone={22} />;
    case 'column': return <g className="m-shape"><rect x={cx - 14} y={y - 14} width={28} height={IH + 14} rx="12" className="m-body" /><rect x={cx - 14} y={y - 14} width={28} height={IH + 14} rx="12" className="m-edge" />
      {Array.from({ length: 7 }).map((_, i) => <line key={i} x1={cx - 10} y1={y - 2 + i * 10} x2={cx + 10} y2={y - 2 + i * 10} className="m-glyph" />)}</g>;
    case 'drum': return <Drum x={x - 4} y={cy - 16} len={IW + 8} dia={32} angle={3} on={on} hot={hot} tyres={2} />;
    case 'furnace': return <g><Box x={x + 6} y={y + 8} w={IW - 12} h={IH - 8} />{on && <Flame x={cx} y={y + IH - 6} s={16} />}<rect x={cx - 6} y={y - 6} width={12} height={14} className="m-body" /></g>;
    case 'boiler': return <g><Box x={cx - 24} y={y - 6} w={48} h={IH + 6} />{on && <Flame x={cx} y={y + IH - 8} s={14} />}<rect x={cx - 18} y={y + 4} width={36} height={10} rx="3" className="m-edge" /></g>;
    case 'fan': return <Fan x={cx} y={cy} r={26} on={on} />;
    case 'pump': return <Pump x={cx - 6} y={cy + 4} r={20} on={on} />;
    case 'compressor': return <g><Box x={x + 4} y={y + 14} w={IW - 8} h={IH - 18} /><Motor x={x + 22} y={cy + 6} r={11} on={on} /><rect x={x + 44} y={cy - 4} width={30} height={20} rx="4" className="m-edge" /></g>;
    case 'hx': return <HX x={x} y={cy - 17} w={IW} h={34} />;
    case 'cyclone': return <Cyclone x={cx - 22} y={y + 6} w={44} h={IH - 6} />;
    case 'conveyor': return <g><Conveyor x={x} y={cy + 14} len={IW} on={on} />{[0, 1, 2].map(i => <rect key={i} x={x + 12 + i * 26} y={cy} width={16} height={10} rx="2" className="m-body" />)}</g>;
    case 'mill': return <g className="m-shape"><circle cx={cx} cy={cy} r={30} className="m-body" /><circle cx={cx} cy={cy} r={30} className="m-edge" />
      <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '6s' }}>{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx={cx + 16 * Math.cos(a * Math.PI / 180)} cy={cy + 16 * Math.sin(a * Math.PI / 180)} r="5" className="m-glyph" />)}</g></g>;
    case 'press': return <g><Box x={x + 10} y={y} w={IW - 20} h={IH} /><rect x={cx - 16} y={y + 12} width={32} height={on ? 26 : 16} className="m-edge" /><rect x={x + 18} y={y + IH - 16} width={IW - 36} height={8} className="m-glyph" /></g>;
    case 'cnc': return <g><Box x={x + 2} y={y + 6} w={IW - 4} h={IH - 6} /><rect x={x + 10} y={y + 14} width={46} height={36} rx="3" style={{ fill: 'var(--m-eq-1)' }} className="m-edge" />
      <line x1={x + 33} y1={y + 16} x2={x + 33} y2={y + 34} className="m-edge" /><rect x={x + 62} y={y + 16} width={18} height={12} rx="2" style={{ fill: '#3b82f6', opacity: 0.6 }} /></g>;
    case 'imm': return <g><rect x={x} y={cy - 8} width={IW * 0.55} height={16} rx="4" className="m-body" /><rect x={x} y={cy - 8} width={IW * 0.55} height={16} rx="4" className="m-edge" />
      <path d={`M${x + 10} ${cy - 8} l8 -18 h14 l8 18`} className="m-edge" /><Box x={x + IW * 0.55} y={y + 10} w={IW * 0.45} h={IH - 16} /></g>;
    case 'robot': return <g className="m-shape"><rect x={cx - 16} y={y + IH - 12} width={32} height={12} className="m-body" /><path d={`M${cx} ${y + IH - 12} L${cx - 6} ${y + 26} L${cx + 24} ${y + 10}`} className="m-edge" style={{ strokeWidth: 7, strokeLinecap: 'round', fill: 'none' }} /><circle cx={cx - 6} cy={y + 26} r="5" className="m-body" /></g>;
    case 'filler': return <g className="m-shape"><circle cx={cx} cy={cy} r={30} className="m-body" /><circle cx={cx} cy={cy} r={30} className="m-edge" />
      <g className={on ? 'm-spin' : ''} style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: '5s' }}>{Array.from({ length: 10 }).map((_, i) => <rect key={i} x={cx + 22 * Math.cos(i * 0.628) - 3} y={cy + 22 * Math.sin(i * 0.628) - 6} width="6" height="12" rx="2" className="m-glyph" />)}</g></g>;
    case 'packer': return <g><Box x={x + 4} y={y + 10} w={IW - 8} h={IH - 22} /><Conveyor x={x} y={y + IH - 4} len={IW} on={on} />{[0, 1].map(i => <rect key={i} x={x + 16 + i * 32} y={y + 20} width={22} height={18} rx="2" style={{ fill: '#c9a26b' }} />)}</g>;
    case 'cell': return <g className="m-shape"><rect x={x + 2} y={y + 18} width={IW - 4} height={IH - 18} rx="3" className="m-body" /><rect x={x + 2} y={y + 18} width={IW - 4} height={IH - 18} rx="3" className="m-edge" />
      {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={x + 8 + i * 10} y={y + 8} width="5" height={IH - 20} style={{ fill: i % 2 ? '#b87333' : '#8a949e' }} />)}<line x1={x} y1={y + 8} x2={x + IW} y2={y + 8} className="m-edge" style={{ strokeWidth: 3 }} /></g>;
    case 'roll': return <g>{[0, 1].map(i => <g key={i}><circle cx={cx + (i ? 18 : -18)} cy={cy} r={18} className="m-body" /><circle cx={cx + (i ? 18 : -18)} cy={cy} r={18} className="m-edge" /></g>)}<line x1={x} y1={cy - 18} x2={x + IW} y2={cy - 18} className="m-edge" /></g>;
    case 'extruder': return <g><rect x={x} y={cy - 7} width={IW * 0.7} height={14} rx="4" className="m-body" /><rect x={x} y={cy - 7} width={IW * 0.7} height={14} rx="4" className="m-edge" />
      <path d={`M${x + 8} ${cy - 7} l-4 -22 h22 l-4 22`} className="m-edge" style={{ fill: 'var(--m-eq-2)' }} /><rect x={x + IW * 0.7} y={cy - 11} width={10} height={22} className="m-glyph" /><line x1={x + IW * 0.7 + 10} y1={cy} x2={x + IW} y2={cy} className="m-edge" style={{ strokeWidth: 8, stroke: '#3b4148' }} /></g>;
    case 'labeller': return <g><Box x={x + 6} y={y + 14} w={IW - 12} h={IH - 22} /><circle cx={x + 26} cy={y + 30} r={11} className="m-edge" style={{ fill: '#f2f2ee' }} /><circle cx={x + 62} cy={y + 30} r={8} className="m-edge" /><Conveyor x={x} y={y + IH - 4} len={IW} /></g>;
    case 'transformer': return <Transformer x={cx} y={cy - 6} r={16} />;
    case 'dryer': return <g>{[0, 1, 2].map(i => <g key={i}><circle cx={x + 16 + i * 28} cy={cy + (i % 2 ? 12 : -10)} r={14} className="m-body" /><circle cx={x + 16 + i * 28} cy={cy + (i % 2 ? 12 : -10)} r={14} className="m-edge" /></g>)}</g>;
    case 'screen': return <g><path d={`M${x + 4} ${y + 18} L${x + IW - 4} ${y + 38} L${x + IW - 4} ${y + 52} L${x + 4} ${y + 32} Z`} className="m-body" /><path d={`M${x + 4} ${y + 18} L${x + IW - 4} ${y + 38} L${x + IW - 4} ${y + 52} L${x + 4} ${y + 32} Z`} className="m-edge" /><Motor x={x + 18} y={y + 58} r={8} on={on} /></g>;
    case 'pot': return <g className="m-shape"><rect x={x + 2} y={y + 22} width={IW - 4} height={IH - 22} rx="4" style={{ fill: hot ? 'url(#m-hot)' : undefined }} className="m-body" /><rect x={x + 2} y={y + 22} width={IW - 4} height={IH - 22} rx="4" className="m-edge" />
      {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={x + 8 + i * 13} y={y + 6} width="9" height="26" style={{ fill: '#3d3d3d' }} />)}<line x1={x} y1={y + 6} x2={x + IW} y2={y + 6} className="m-edge" style={{ strokeWidth: 3 }} /></g>;
    default: return <Box x={x + 4} y={y + 6} w={IW - 8} h={IH - 6} title={kind === 'machine' ? '' : kind} />;
  }
}

/** Short label of a tag: its name up to the first bracket, comma or dot, at most 22 characters. */
const short = (name, t) => { const s = String(name || t).split(/\s*[(,·]/)[0].trim(); return s.length > 22 ? s.slice(0, 21).replace(/\s+\S*$/, '') + '…' : s; };

function Unit({ u, x, y, vw }) {
  const m = useMimic(); const st = m.assetState(u.a);
  const vals = (u.vals || []).map(v => (Array.isArray(v) ? v : [v]));
  return <g>
    <Equip a={u.a} x={x} y={y} w={IW} h={IH} label={u.label} noId={false}><Icon kind={u.kind} x={x} y={y} on={st !== 'off'} hot={u.hot} /></Equip>
    {vals.slice(0, 3).map(([t, label], i) => <Val key={t} a={u.a} t={t} x={x + IW / 2} y={y + IH + 26 + i * 40} w={vw} anchor="middle" label={label || short(m.read(u.a, t).def?.name, t)} dec={m.read(u.a, t).def?.unit === 'count' ? 0 : undefined} />)}
  </g>;
}

/** Place the units of a zone: returns { a: [x, y] } of each icon box. */
function place(z) {
  const n = z.units.length; const slot = (z.w - 16) / n;
  return z.units.map((u, i) => [z.x + 8 + slot * i + (slot - IW) / 2, z.y + (z.top ?? 44)]);
}

export function makeFlow(spec) {
  return function GenFlow({ c }) {
    const H = spec.h || 760;
    return <Mimic c={c} w={1280} h={H} note={spec.note}><Body c={c} H={H} /></Mimic>;
  };
  function Body({ c, H }) {
    const pos = {}; const placed = spec.zones.map(z => { const p = place(z); z.units.forEach((u, i) => { pos[u.a] = p[i]; }); return p; });
    const side = spec.side || {};
    return <g>
      <Title x={16} y={28}>{spec.title}</Title>
      {spec.zones.map((z, zi) => <Zone key={zi} x={z.x} y={z.y} w={z.w} h={z.h} label={z.label} />)}
      {spec.zones.map((z, zi) => z.link !== false && z.units.slice(1).map((u, i) => { const [x1, y1] = placed[zi][i], [x2, y2] = placed[zi][i + 1];
        return <Pipe key={`${zi}-${i}`} pts={[[x1 + IW + 2, y1 + IH / 2], [x2 - 4, y2 + IH / 2]]} kind={z.link || 'process'} arrow />; }))}
      {(spec.links || []).map(([a, b, kind], i) => { const p = pos[a], q = pos[b]; if (!p || !q) return null;
        const x1 = p[0] + IW / 2, y1 = p[1] + IH + 4, x2 = q[0] + IW / 2, y2 = q[1] - 6; const my = q[1] > p[1] ? Math.max(y1 + 10, q[1] - 22) : y1 + 10;
        return <Pipe key={'l' + i} pts={q[1] > p[1] ? [[x1, y1 + 120], [x1, my], [x2, my], [x2, y2]] : [[p[0] + IW + 2, p[1] + IH / 2], [q[0] - 4, q[1] + IH / 2]]} kind={kind || 'process'} arrow />; })}
      {spec.zones.map((z, zi) => { const vw = Math.min(124, (z.w - 16) / z.units.length - 10);
        return z.units.map((u, i) => <Unit key={u.a + i} u={u} x={placed[zi][i][0]} y={placed[zi][i][1]} vw={vw} />); })}
      <Panel x={942} y={44} w={326} h={side.tiles ? 56 + Math.ceil(side.tiles.length / 2) * 68 : 60} title={side.title || 'Key values now'} />
      {(side.tiles || []).map(([a, t, label, sub], i) => <LiveTile key={i} a={a} t={t} x={952 + (i % 2) * 156} y={70 + Math.floor(i / 2) * 68} w={150} h={60} label={label} sub={sub} />)}
      {side.event && <EventCard c={c} a={side.event} x={942} y={side.tiles ? 112 + Math.ceil(side.tiles.length / 2) * 68 : 120} w={326} h={side.eventH || 236} n={46} />}
      {(side.notes || []).length > 0 && <g><Panel x={942} y={H - 18 - 30 - side.notes.length * 30} w={326} h={30 + side.notes.length * 30} title="What to watch" />
        {side.notes.map((t, i) => <Para key={i} x={954} y={H - 18 - side.notes.length * 30 + 4 + i * 30} text={t} n={50} lh={12.5} size={10.3} max={2} />)}</g>}
    </g>;
  }
}
