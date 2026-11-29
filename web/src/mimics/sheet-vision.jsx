/* Sheet surface vision: live strip inspection, coil defect map and grading, and the three-line overview.
   Camera views are drawn in SVG (no photos). Detections are deterministic per 10 s tick and follow the live tags. */
import React, { useState } from 'react';
import { Mimic, Equip, Val, Pipe, Lamp, Lbl, Title, Zone, Flame, useMimic } from './kit.jsx';
import { useApp } from '../App.jsx';
import { LINES, LKEYS, SEVC, WARN, BAD, MUT, T, nf, R, clsLabel, flags, tickLen, running, tickDets, coilData, gradeOf, holds, Defs, Btn, Chip, Panel, Thumb, wrap } from './sheet-vision-lib.jsx';

const MONO = { fontFamily: 'var(--mono)' };
const EVA = { periodic: 'CRM-S5', scratch: 'ALBR-02', edge: 'ALTR-01', shade: 'CCSP-01' };
const GC = { PRIME: 'var(--good)', SECONDARY: WARN, HOLD: BAD };
const go = (app, id) => app.nav(`artefactory/sheet-vision-mimic-${id}`);
const Tabs = ({ x, y, sel, set }) => <g>{LKEYS.map((k, i) => <Btn key={k} x={x + i * 180} y={y} w={172} label={`${LINES[k].short} · ${LINES[k].works}`} on={sel === k} onClick={() => set(k)} size={11} />)}</g>;
const stamp = ms => new Date(ms).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }).replace(',', '') + ' IST';
const sevRank = d => (d.sev === 'A' ? 0 : d.sev === 'B' ? 1 : 2) - (d.ev ? 0.5 : 0);

/* =====================================================================================
   1. Live strip view
   ===================================================================================== */
function CamView({ x, y, w, h, L, face, dets, fl, cam, overlay }) {
  const m = useMimic(); const cx = x + w / 2, yF = y + 46, yN = y + h, hwF = 112, hwN = 292;
  const P = (u, v) => { const t = Math.pow(Math.max(0, Math.min(1, v)), 1.5); const hw = hwF + (hwN - hwF) * t; return [cx + (u - 0.5) * 2 * hw, yF + (yN - yF) * t, hw / hwN]; };
  const poly = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)].map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const speed = m.read(L.line, 'speed').v || 100; const dur = Math.max(0.3, Math.min(1.1, 110 / speed));
  const placed = [];
  const tag = (bx, by, bw, bh, d) => {
    const txt = `${clsLabel(L, d.cls)}${d.ev === 'shade' ? ` ΔE ${nf(fl.de, 2)}` : ''} · ${d.sev} · ${d.conf.toFixed(0)}%`; const tw = txt.length * 5.5 + 10;
    let tx = Math.max(x + 4, Math.min(x + w - tw - 4, bx)); let ty = by - 15;
    const hit = () => ty < y + 26 || placed.some(p => tx < p[0] + p[2] + 3 && tx + tw + 3 > p[0] && ty < p[1] + 15 && ty + 15 > p[1]);
    if (hit()) ty = by + bh + 2; if (hit()) { ty = by - 15; tx = Math.max(x + 4, Math.min(x + w - tw - 4, bx + bw + 4)); if (hit()) ty = by + bh + 2; }
    placed.push([tx, ty, tw]);
    return <g><rect x={tx} y={ty} width={tw} height={14} rx="2" style={{ fill: SEVC[d.sev] }} /><text x={tx + 5} y={ty + 10.5} style={T(9.5, 650, '#fff')}>{txt}</text></g>;
  };
  const sorted = [...dets].sort((a, b) => sevRank(a) - sevRank(b));
  return <g>
    <clipPath id="sv-cam"><rect x={x} y={y} width={w} height={h} rx="6" /></clipPath>
    <g clipPath="url(#sv-cam)">
      <rect x={x} y={y} width={w} height={h} fill="#12161b" />
      <path d={`M${x + 22} ${yN} L${cx - hwF - 26} ${yF - 6} M${x + w - 22} ${yN} L${cx + hwF + 26} ${yF - 6}`} stroke="#2a3139" strokeWidth="7" />
      <path d={`M${x + 22} ${yN} L${cx - hwF - 26} ${yF - 6} M${x + w - 22} ${yN} L${cx + hwF + 26} ${yF - 6}`} stroke="#3c4651" strokeWidth="1.2" />
      <polygon points={poly(0, 1, 0, 1)} fill={`url(#${L.surf[face === 'T' ? 0 : 1]})`} />
      <polygon points={poly(0, 1, 0, 1)} fill="url(#sv-depth)" />
      {[0.12, 0.31, 0.5, 0.69, 0.88].map(u => <path key={u} d={`M${P(u, 0)[0]} ${yF} L${P(u, 1)[0]} ${yN}`} className="sv-run" stroke="rgba(255,255,255,.2)" strokeWidth="1.4" strokeDasharray="14 46" fill="none" style={{ animationDuration: `${dur}s` }} />)}
      <rect x={cx - hwF - 22} y={yF - 15} width={hwF * 2 + 44} height={17} rx="8.5" fill="url(#sv-roll)" />
      <rect x={cx - hwF - 34} y={yF - 18} width="14" height="23" rx="2" fill="#232930" /><rect x={cx + hwF + 20} y={yF - 18} width="14" height="23" rx="2" fill="#232930" />
      {fl.lens && face === 'B' && <g><rect x={x} y={y} width={w} height={h} fill="url(#sv-haze)" />{Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={x + 30 + R('hz' + i) * (w - 60)} cy={y + 40 + R('hy' + i) * (h - 80)} r={10 + R('hr' + i) * 26} fill="#cfd6c8" opacity=".13" />)}</g>}
      <g key={m.tick} className="sv-in">
        {sorted.map(d => {
          const col = SEVC[d.sev];
          if (d.ev === 'scratch') { const a = P(d.u, 0.02), b = P(d.u, 1); const mid = P(d.u, 0.5);
            return <g key={d.id}><path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#f4f6f8" strokeWidth="1.3" opacity=".85" /><polygon points={poly(d.u - 0.012, d.u + 0.012, 0.03, 0.97)} fill="none" stroke={col} strokeWidth="1.6" />{tag(mid[0] + 8, mid[1], 0, 0, d)}</g>; }
          if (d.ev === 'shade') { const a = P(0.04, 0.38);
            return <g key={d.id}><polygon points={poly(0.04, 0.96, 0.38, 0.78)} fill="#e6d48a" opacity=".3" /><polygon points={poly(0.04, 0.96, 0.38, 0.78)} fill="none" stroke={col} strokeWidth="1.6" strokeDasharray="6 4" />{tag(a[0], a[1], 0, 0, d)}</g>; }
          const [px, py, s] = P(d.u, d.v); const bw = Math.max(14, Math.min(84, d.wid * 0.5 + 16)) * (0.5 + s * 0.7), bh = Math.max(12, Math.min(64, d.len * 0.13 + 12)) * (0.5 + s * 0.7);
          const bx = Math.max(x + 3, Math.min(x + w - bw - 3, px - bw / 2)), by = Math.min(y + h - 26 - bh, py - bh / 2);
          return <g key={d.id}>
            <ellipse cx={bx + bw / 2} cy={by + bh / 2} rx={Math.max(2, bw * 0.22)} ry={Math.max(2, bh * 0.3)} fill="#20262d" opacity={d.cls === 'hole' ? 0.95 : 0.4} />
            <rect x={bx} y={by} width={bw} height={bh} fill="none" stroke={col} strokeWidth={d.sev === 'C' ? 1.3 : 1.8} />
            {!d.quiet && tag(bx, by, bw, bh, d)}
          </g>;
        })}
      </g>
      <rect x={x} y={y} width={w} height={24} fill="#0b0e12" opacity=".72" /><rect x={x} y={y + h - 22} width={w} height={22} fill="#0b0e12" opacity=".72" />
      <circle cx={x + 14} cy={y + 12} r="4.5" fill="#e5484d" className="sv-rec" />
      <text x={x + 25} y={y + 16} style={{ ...T(10.5, 600, '#e8edf2'), ...MONO }}>REC · {cam} · {face === 'T' ? 'top face' : 'bottom face'} · 4k line-scan · bright + dark field</text>
      <text x={x + w - 10} y={y + 16} textAnchor="end" style={{ ...T(10.5, 500, '#e8edf2'), ...MONO }}>{overlay.time}</text>
      <text x={x + 10} y={y + h - 7} style={{ ...T(10.5, 500, '#e8edf2'), ...MONO }}>{overlay.left}</text>
      <text x={x + w - 10} y={y + h - 7} textAnchor="end" style={{ ...T(10.5, 500, '#e8edf2'), ...MONO }}>{overlay.right}</text>
      <text x={cx - hwN + 58} y={y + h - 30} style={{ ...T(10, 600, '#e8edf2', { opacity: 0.8 }), ...MONO }}>DS</text><text x={cx + hwN - 58} y={y + h - 30} textAnchor="end" style={{ ...T(10, 600, '#e8edf2', { opacity: 0.8 }), ...MONO }}>OS</text>
      {fl.lens && face === 'B' && <text x={cx} y={y + 44} textAnchor="middle" style={{ ...T(11, 700, '#ffd166'), ...MONO }}>LENS CONTAMINATION {nf(fl.lensV)} % · LOW CONFIDENCE DETECTIONS SENT FOR REVIEW</text>}
    </g>
    <rect x={x} y={y} width={w} height={h} rx="6" fill="none" style={{ stroke: 'var(--m-edge)', strokeWidth: 1.2 }} />
  </g>;
}

function StripMap({ x, y, w, h, L, face, fl, tick, run, TL, width }) {
  const N = 12; const items = [];
  for (let j = 0; j < N; j++) tickDets(L, face, tick - (N - 1) + j, fl).forEach(d => items.push({ d, j }));
  const X = (j, v) => x + ((j + v) / N) * w, Y = u => y + 3 + u * (h - 6);
  const weld = run.at < N * TL ? x + w - (run.at / TL / N) * w : null;
  const scr = fl.scratch && face === 'B', shd = fl.shade && face === 'T', per = fl.periodic && face === 'T';
  return <g>
    <text x={x} y={y - 8} style={T(10.5, 700, MUT, { letterSpacing: '.07em', textTransform: 'uppercase' })}>Strip map · last 2 min · {nf(N * TL)} m · {face === 'T' ? 'top' : 'bottom'} face</text>
    <text x={x + w} y={y - 8} textAnchor="end" style={T(10.5, 400, MUT)}>strip moves → · newest at the cameras</text>
    <rect x={x} y={y} width={w} height={h} rx="3" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)', strokeWidth: 1 }} />
    {Array.from({ length: N - 1 }).map((_, i) => <line key={i} x1={X(i + 1, 0)} y1={y} x2={X(i + 1, 0)} y2={y + h} style={{ stroke: 'var(--m-eq-3)', strokeWidth: 0.6 }} />)}
    {shd && <rect x={x} y={Y(0.04)} width={w} height={Y(0.96) - Y(0.04)} fill="#e6d48a" opacity=".3" />}
    {per && <line x1={x} y1={Y(0.248)} x2={x + w} y2={Y(0.248)} style={{ stroke: BAD, strokeWidth: 1, strokeDasharray: '2 5' }} />}
    {scr && <line x1={x} y1={Y(0.288)} x2={x + w} y2={Y(0.288)} style={{ stroke: BAD, strokeWidth: 1.8 }} />}
    <g key={tick} className="sv-in">{items.map(({ d, j }, i) => { if (d.ev === 'scratch' || d.ev === 'shade') return null; const s = d.sev === 'A' ? 7 : d.sev === 'B' ? 5.5 : 4;
      return <rect key={i} x={X(j, d.v) - s / 2} y={Y(d.u) - s / 2} width={s} height={s} rx="1" style={{ fill: SEVC[d.sev], opacity: d.sev === 'C' ? 0.8 : 1 }} />; })}</g>
    {weld != null && weld > x + 4 && <g><line x1={weld} y1={y - 3} x2={weld} y2={y + h + 3} style={{ stroke: 'var(--m-text)', strokeWidth: 1.2, strokeDasharray: '4 3' }} /><text x={weld + 4} y={y + h + 14} style={T(9.5, 600)}>weld · {L.prefix}{run.no} starts</text></g>}
    <rect x={X(N - 1, 0)} y={y - 2} width={w / N} height={h + 4} rx="2" style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 1.6 }} />
    <text x={x + w} y={y + h + 14} textAnchor="end" style={T(9.5, 600, 'var(--brand)')}>in camera view · {nf(run.at)} m</text>
    <text x={x - 4} y={y + 10} textAnchor="end" style={T(9, 600, MUT)}>DS</text><text x={x - 4} y={y + h - 3} textAnchor="end" style={T(9, 600, MUT)}>OS</text>
    {(per || scr || shd) && <text x={x + 6} y={(per ? Y(0.248) : scr ? Y(0.288) : Y(0.5)) - 5} style={T(9.5, 700, BAD)}>{per ? 'Roll mark every 1,319 mm · 310 mm from DS' : scr ? `Continuous scratch · ${nf(0.288 * width)} mm from DS` : `Shade band · ΔE ${nf(fl.de, 2)}`}</text>}
  </g>;
}

function LiveBody({ lk, setLk, face, setFace, c }) {
  const m = useMimic(); const app = useApp(); const L = LINES[lk]; const tick = m.tick;
  const fl = flags(L, m.read); const speed = m.read(L.line, 'speed').v, width = m.read(L.line, 'width').v, thick = m.read(L.line, 'thick').v;
  const TL = tickLen(speed); const run = running(L, tick, speed); const cam = face === 'T' ? L.camT : L.camB;
  const dets = tickDets(L, face, tick, fl);
  const coil = coilData(L, run.no, fl, 1); coil.defs = coil.defs.filter(d => d.x <= run.at);
  const list = [...dets].filter(d => !d.quiet).sort((a, b) => sevRank(a) - sevRank(b) || b.conf - a.conf).slice(0, 7);
  const counts = L.classes.map(([k, label]) => [k, label, k === 'rollmark' && fl.periodic ? Math.floor(run.at / 1.319) : coil.defs.filter(d => d.cls === k).length]);
  const maxC = Math.max(4, ...counts.map(x => Math.min(x[2], 60)));
  const cause = fl.periodic ? ['Periodic roll mark at 1,319 mm = stand 5 top work roll (π × 420 mm).', 'Change the work roll set at the end of this coil; hold exposed-class coils.']
    : fl.scratch ? ['Continuous bottom-face scratch: entry bridle roll 2 is slipping 1.35 %.', 'Reduce entry tension 8 % and change the roll cover at the next coil change.']
    : fl.shade ? [`Shade ΔE ${nf(fl.de, 2)}: finish oven over-bake, peak metal temperature above 241 °C.`, 'Lower zone 3 by 14 °C and confirm ΔE on the next coil.']
    : fl.lens ? ['Bottom lens windows fouled by emulsion mist; purge air is low.', 'Clean the windows and change the purge filter at the next roll change.']
    : fl.edge ? ['Edge cracks on AA5052: trimmer knives worn, burr above 35 µm.', 'Change the knife set; re-trim 6 mm per side on flagged coils.'] : ['No upstream tag is outside its limit.', 'Defects on this line are random and inside the surface class.'];
  const any = fl.periodic || fl.scratch || fl.shade || fl.lens || fl.edge;
  const VX = [756, 880, 1004, 1128];
  return <g>
    <Title x={24} y={32}>Surface inspection · live</Title>
    <Tabs x={300} y={12} sel={lk} set={setLk} />
    <Btn x={1052} y={12} w={98} label="Top face" on={face === 'T'} onClick={() => setFace('T')} size={11} /><Btn x={1156} y={12} w={100} label="Bottom face" on={face === 'B'} onClick={() => setFace('B')} size={11} />
    <CamView x={24} y={52} w={700} h={376} L={L} face={face} dets={dets} fl={fl} cam={cam}
      overlay={{ time: stamp(c.db.now + tick * 1e4), left: `${nf(speed)} m/min · ${nf(width)} × ${nf(thick, 2)} mm · ${L.prefix}${run.no} · ${nf(run.at)} m`, right: `${coil.grade} · ${nf(m.read(L.sis, 'latency').v)} ms · ${nf(m.read(cam, 'line_rate').v)} kHz` }} />
    <StripMap x={44} y={462} w={680} h={104} L={L} face={face} fl={fl} tick={tick} run={run} TL={TL} width={width} />
    <Val a={L.line} t="speed" x={24} y={598} w={132} big /><Val a={L.line} t="width" x={166} y={598} w={132} big /><Val a={L.line} t="thick" x={308} y={598} w={132} big dec={3} />
    <Val a={L.sis} t="defects_k" x={450} y={598} w={132} big label="Defect density / 1,000 m²" dec={1} /><Val a={L.sis} t="severe" x={592} y={598} w={132} big label="Severity A per coil" dec={1} />
    <Chip x={24} y={664} label="A · not acceptable" col={SEVC.A} /><Chip x={150} y={664} label="B · unexposed only" col={SEVC.B} /><Chip x={278} y={664} label="C · cosmetic" col={SEVC.C} />
    <text x={724} y={677} textAnchor="end" style={T(10.5, 400, MUT)}>Boxes below 80 % confidence go to review, never to reject</text>

    <Panel x={744} y={52} w={512} h={118} title={`Camera bank and analytics · ${cam}`} right={`${face === 'T' ? L.camT : L.camB} · ${L.gpu}`} />
    <Val a={cam} t="illum" x={VX[0]} y={78} w={116} label="Illumination" dec={1} /><Val a={cam} t="lens" x={VX[1]} y={78} w={116} label="Lens contamination" dec={0} /><Val a={cam} t="conf" x={VX[2]} y={78} w={116} label="Detection confidence" dec={1} /><Val a={cam} t="line_rate" x={VX[3]} y={78} w={116} label="Line rate" dec={1} />
    <Val a={cam} t="purge" x={VX[0]} y={122} w={116} label="Purge air" dec={1} /><Val a={L.sis} t="latency" x={VX[1]} y={122} w={116} label="Inference latency" dec={0} /><Val a={L.gpu} t="util" x={VX[2]} y={122} w={116} label="GPU utilisation" dec={0} /><Val a={L.gpu} t="queue" x={VX[3]} y={122} w={116} label="Frame queue" dec={0} />

    <Panel x={744} y={178} w={512} h={178} title="Detections in view · last 10 s" right={`${dets.length} boxes · ${nf(TL)} m of strip`} />
    <g key={tick} className="sv-in">{list.map((d, i) => { const yy = 216 + i * 19; const pos = Math.max(0, run.at - (1 - d.v) * TL);
      return <g key={d.id} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(EVA[d.ev] || L.sis); }}>
        <rect x={752} y={yy - 13} width={496} height={18} rx="3" style={{ fill: i % 2 ? 'transparent' : 'var(--m-eq-2)', opacity: 0.5 }} />
        <rect x={758} y={yy - 10} width={16} height={12} rx="2" style={{ fill: SEVC[d.sev] }} /><text x={766} y={yy} textAnchor="middle" style={T(9.5, 700, '#fff')}>{d.sev}</text>
        <text x={782} y={yy} style={T(11.5, 600)}>{clsLabel(L, d.cls)}{d.ev === 'periodic' ? ' · periodic' : ''}</text>
        <text x={920} y={yy} style={{ ...T(10.5, 400, MUT), fontVariantNumeric: 'tabular-nums' }}>{nf(pos)} m · {nf(d.u * width)} mm DS</text>
        <text x={1142} y={yy} textAnchor="end" style={{ ...T(10.5, 400, MUT), fontVariantNumeric: 'tabular-nums' }}>{d.ev === 'scratch' ? 'continuous' : d.ev === 'shade' ? 'full width' : `${d.len} × ${d.wid} mm`}</text>
        <text x={1244} y={yy} textAnchor="end" style={{ ...T(11, 650, d.conf < 88 ? '#b7791f' : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{d.conf.toFixed(0)} %{d.conf < 80 ? ' · review' : ''}</text>
      </g>; })}</g>

    <Panel x={744} y={364} w={512} h={166} title={`Running coil by class · ${L.prefix}${run.no}`} right={`${nf(run.at)} of ${nf(coil.len)} m · ${coil.surface}`} />
    {counts.map(([k, label, n], i) => { const yy = 400 + i * 15.5; const hot = n > 0 && ((k === 'rollmark' && fl.periodic) || (k === 'scratch' && fl.scratch) || (k === 'edge' && fl.edge) || (k === 'shade' && fl.shade));
      return <g key={k}><text x={758} y={yy} style={T(10.5, hot ? 700 : 400, hot ? BAD : 'var(--m-text)')}>{label}</text>
        <rect x={900} y={yy - 8} width={290} height={9} rx="2" style={{ fill: 'var(--m-eq-3)', opacity: 0.35 }} /><rect x={900} y={yy - 8} width={Math.max(n ? 2 : 0, 290 * Math.min(1, n / maxC))} height={9} rx="2" style={{ fill: hot ? BAD : 'var(--m-edge)' }} />
        <text x={1244} y={yy} textAnchor="end" style={{ ...T(10.5, 650, hot ? BAD : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{nf(n)}</text></g>; })}

    <Panel x={744} y={538} w={512} h={172} title="Upstream process · likely causes" />
    {L.up.map(([a, t, label], i) => <Val key={a + t} a={a} t={t} label={`${a} ${label}`} x={VX[i % 4]} y={560 + Math.floor(i / 4) * 42} w={116} />)}
    <text x={756} y={662} style={T(11, 650, any ? BAD : 'var(--m-text)')}>{cause[0]}</text><text x={756} y={678} style={T(10.5, 400, MUT)}>{cause[1]}</text>
    <Btn x={1128} y={682} w={116} h={22} label="Open coil map" pri onClick={() => go(app, 'coil-map')} size={10.5} />
    <Btn x={1008} y={682} w={112} h={22} label="Lines overview" onClick={() => go(app, 'line-overview')} size={10.5} />
  </g>;
}
function Live({ c }) {
  const [lk, setLk] = useState('crc'); const [face, setFace] = useState('T');
  return <Mimic c={c} w={1280} h={720} note="detections refresh every 10 s"><Defs /><LiveBody lk={lk} setLk={setLk} face={face} setFace={setFace} c={c} /></Mimic>;
}

/* =====================================================================================
   2. Coil defect map and grading
   ===================================================================================== */
function CoilBody({ lk, setLk, sel, setSel }) {
  const m = useMimic(); const app = useApp(); const L = LINES[lk]; const fl = flags(L, m.read);
  const run = running(L, m.tick, m.read(L.line, 'speed').v);
  const nos = [...new Set([run.no, run.no - 1, run.no - 2, run.no - 3, run.no - 4, L.from, L.from - 1])].slice(0, 7);
  const no = nos.includes(sel) ? sel : run.no; const live = no === run.no;
  const full = coilData(L, no, fl, 1); const coil = live ? coilData(L, no, fl, Math.min(1, run.at / full.len)) : full;
  const g = gradeOf(L, coil, fl);
  const X0 = 70, MW = 770, X = x => X0 + (x / coil.len) * MW; const lane = { T: 104, B: 214 }, LH = 92; const Y = (f, u) => lane[f] + 3 + u * (LH - 6);
  const counts = L.classes.map(([k, label]) => [k, label, k === 'rollmark' && coil.periodic ? coil.periodic.n : coil.defs.filter(d => d.cls === k).length]).filter(x => x[2] > 0 || true);
  const maxC = Math.max(4, ...counts.map(x => Math.min(x[2], 40)));
  const step = coil.len > 4000 ? 1000 : 500;
  const thumbs = [...coil.defs].sort((a, b) => sevRank(a) - sevRank(b) || b.conf - a.conf).filter((d, i, arr) => arr.slice(0, i).filter(z => z.cls === d.cls).length < 2).slice(0, 8);
  /* periodicity: spacing histogram 0–4,500 mm in 100 mm bins */
  const bins = Array.from({ length: 45 }, (_, i) => 0.03 + R(L.key + no + 'b' + i) * 0.1);
  if (coil.periodic) { bins[13] = 1; bins[26] = 0.36; bins[39] = 0.15; }
  const CX = 44, CW = 280, CY = 398, CH = 120; const bx = mm => CX + (mm / 4500) * CW;
  const scr = coil.defs.some(d => d.ev === 'scratch'), shd = coil.defs.some(d => d.ev === 'shade');
  const concl = coil.periodic ? [`Peak at 1,319 mm with harmonics at 2,638 and 3,957 mm. ${nf(coil.periodic.n)} marks on one track, top face.`, 'The pitch matches roll 1: stand 5 work roll, π × 420 mm = 1,319 mm (within 0.1 %).', `First seen on ${L.prefix}${L.from}. Change the roll set and regrind the top roll 0.15 mm.`]
    : scr ? ['No repeating pitch: the scratch is continuous along the length at one width position.', 'A continuous mark comes from sliding contact, not from a rotating roll surface.', 'Bridle roll 2 touches this face and shows 1.35 % speed mismatch: check its cover.']
    : shd ? ['No repeating pitch. The shade bands follow the oven temperature, not a roll.', 'Compare with peak metal temperature and zone 3 air temperature on the trend.', '']
    : ['No repeating pitch found on any track of this coil.', 'Defects are random in length and width: no roll is suspected.', ''];
  return <g>
    <Title x={24} y={32}>Coil defect map and grading</Title>
    <Tabs x={300} y={12} sel={lk} set={k => { setLk(k); setSel(null); }} />
    <Btn x={1052} y={12} w={98} label="Live view" onClick={() => go(app, 'inspection-live')} size={11} /><Btn x={1156} y={12} w={100} label="Lines overview" onClick={() => go(app, 'line-overview')} size={11} />
    {nos.map((n, i) => <Btn key={n} x={24 + i * 119} y={46} w={113} h={22} label={`${L.prefix}${n}${n === run.no ? ' ●' : ''}`} on={n === no} onClick={() => setSel(n)} size={10.5} />)}
    <text x={24} y={90} style={T(12, 700)}>{coil.id}<tspan style={T(11.5, 400, MUT)}>  ·  {L.product} {coil.grade}  ·  {nf(coil.width)} × {nf(coil.thick, 2)} mm  ·  {nf(coil.len)} m  ·  {nf(coil.weight, 1)} t  ·  {coil.surface}{live ? `  ·  running, ${nf(coil.frac * 100)} % inspected` : '  ·  complete'}</tspan></text>

    {['T', 'B'].map(f => <g key={f}>
      <text x={24} y={lane[f] + LH / 2 + 4} style={T(10.5, 700, MUT)}>{f === 'T' ? 'TOP' : 'BOT'}</text>
      <text x={X0 - 5} y={lane[f] + 10} textAnchor="end" style={T(8.5, 600, MUT)}>DS</text><text x={X0 - 5} y={lane[f] + LH - 3} textAnchor="end" style={T(8.5, 600, MUT)}>OS</text>
      <rect x={X0} y={lane[f]} width={MW} height={LH} rx="3" fill={`url(#${L.surf[f === 'T' ? 0 : 1]})`} opacity=".55" /><rect x={X0} y={lane[f]} width={MW} height={LH} rx="3" style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 1 }} />
      {coil.frac < 1 && <g><rect x={X(coil.done)} y={lane[f]} width={X0 + MW - X(coil.done)} height={LH} style={{ fill: 'var(--m-bg)', opacity: 0.8 }} /><text x={(X(coil.done) + X0 + MW) / 2} y={lane[f] + LH / 2 + 4} textAnchor="middle" style={T(10.5, 400, MUT)}>not yet at the cameras</text></g>}
      {coil.periodic && f === 'T' && <g><line x1={X0} y1={Y(f, 0.248)} x2={X(coil.done)} y2={Y(f, 0.248)} style={{ stroke: BAD, strokeWidth: 1.6, strokeDasharray: '1.5 3' }} /><text x={X0 + 6} y={Y(f, 0.248) - 5} style={T(9.5, 700, BAD)}>Periodic roll mark · 1,319 mm pitch · {nf(coil.periodic.n)} marks · 310 mm from DS</text></g>}
      {coil.defs.filter(d => d.face === f).map((d, i) => { const col = SEVC[d.sev]; const pick = e => { e.stopPropagation(); m.select(EVA[d.ev] || L.sis); };
        if (d.band) return <g key={i} onClick={pick} style={{ cursor: 'pointer' }}><rect x={X(d.x)} y={lane[f] + 5} width={Math.max(3, X(d.x + d.run) - X(d.x))} height={LH - 10} fill="#e6d48a" opacity=".55" /><rect x={X(d.x)} y={lane[f] + 5} width={Math.max(3, X(d.x + d.run) - X(d.x))} height={LH - 10} fill="none" stroke={col} strokeWidth="1.2" strokeDasharray="4 3" /></g>;
        if (d.run) return <line key={i} onClick={pick} x1={X(d.x)} y1={Y(f, d.u)} x2={X(d.x + d.run)} y2={Y(f, d.u)} stroke={col} strokeWidth="2.4" style={{ cursor: 'pointer' }} />;
        const s = d.sev === 'A' ? 7.5 : d.sev === 'B' ? 5.5 : 4;
        return <rect key={i} onClick={pick} x={X(d.x) - s / 2} y={Y(f, d.u) - s / 2} width={s} height={s} rx="1" style={{ fill: col, opacity: d.sev === 'C' ? 0.85 : 1, cursor: 'pointer' }}><title>{`${clsLabel(L, d.cls)} · ${d.sev} · ${nf(d.x)} m · ${d.conf.toFixed(0)} %`}</title></rect>; })}
    </g>)}
    {Array.from({ length: Math.floor(coil.len / step) + 1 }).map((_, i) => <g key={i}><line x1={X(i * step)} y1={306} x2={X(i * step)} y2={312} style={{ stroke: 'var(--m-edge)', strokeWidth: 1 }} /><text x={X(i * step)} y={324} textAnchor="middle" style={T(9.5, 400, MUT)}>{nf(i * step)} m</text></g>)}
    <text x={X0 + MW} y={338} textAnchor="end" style={T(9.5, 400, MUT)}>head → tail · width {nf(coil.width)} mm, drive side (DS) at the top</text>
    <Chip x={X0} y={328} label="A" col={SEVC.A} fill w={22} /><Chip x={X0 + 28} y={328} label="B" col={SEVC.B} fill w={22} /><Chip x={X0 + 56} y={328} label="C" col={SEVC.C} fill w={22} /><text x={X0 + 86} y={341} style={T(9.5, 400, MUT)}>severity · click a defect for its source asset</text>

    <Panel x={862} y={80} w={394} h={156} title="Grade decision" right={g.rule.split(' · ')[0]} />
    <Chip x={874} y={106} label={g.g} col={GC[g.g]} fill w={g.g.length * 8 + 22} /><text x={874 + g.g.length * 8 + 32} y={119} style={T(12.5, 700)}>{g.title}</text>
    {wrap(g.reason, 66).slice(0, 5).map((l, i) => <text key={i} x={874} y={142 + i * 14} style={T(10.5, 400)}>{l}</text>)}
    <Btn x={874} y={208} w={118} h={22} label="Confirm grade" pri size={10.5} onClick={() => app.toast(`${coil.id} graded ${g.g}. Sent to the QA shift in-charge for approval; nothing is written to MES until then.`)} />
    <Btn x={998} y={208} w={118} h={22} label={`Open ${g.asset}`} size={10.5} onClick={() => m.select(g.asset)} />
    <text x={1244} y={223} textAnchor="end" style={T(10, 400, MUT)}>{coil.defs.length} defects mapped</text>

    <Panel x={862} y={244} w={394} h={104 + counts.length * 0} title="Defects by class" right={`${coil.defs.filter(d => d.sev === 'A').length} A · ${coil.defs.filter(d => d.sev === 'B').length} B · ${coil.defs.filter(d => d.sev === 'C').length} C`} />
    {counts.map(([k, label, n], i) => { const col = i % 2, row = Math.floor(i / 2); const xx = 874 + col * 192, yy = 280 + row * 17; const hot = n > 30 || coil.defs.some(d => d.cls === k && d.ev);
      return <g key={k}><text x={xx} y={yy} style={T(10, hot ? 700 : 400, hot ? BAD : 'var(--m-text)')}>{label}</text>
        <rect x={xx + 104} y={yy - 7} width={50} height={7} rx="2" style={{ fill: 'var(--m-eq-3)', opacity: 0.35 }} /><rect x={xx + 104} y={yy - 7} width={Math.max(n ? 2 : 0, 50 * Math.min(1, n / maxC))} height={7} rx="2" style={{ fill: hot ? BAD : 'var(--m-edge)' }} />
        <text x={xx + 184} y={yy} textAnchor="end" style={{ ...T(10, 650, hot ? BAD : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{nf(n)}</text></g>; })}

    <Panel x={24} y={356} w={600} h={352} title="Periodicity analysis · spacing of same-class defects on one track" />
    <rect x={CX} y={CY} width={CW} height={CH} style={{ fill: 'var(--m-eq-2)', opacity: 0.5 }} /><line x1={CX} y1={CY + CH} x2={CX + CW} y2={CY + CH} style={{ stroke: 'var(--m-edge)', strokeWidth: 1 }} />
    {bins.map((v, i) => <rect key={i} x={CX + i * (CW / 45) + 0.6} y={CY + CH - v * (CH - 10)} width={CW / 45 - 1.2} height={v * (CH - 10)} style={{ fill: v > 0.3 ? BAD : 'var(--m-edge)', opacity: v > 0.3 ? 1 : 0.55 }} />)}
    {L.rolls.map(([, , p], i) => <g key={i}><line x1={bx(p)} y1={CY - 4} x2={bx(p)} y2={CY + CH} style={{ stroke: 'var(--brand)', strokeWidth: 1, strokeDasharray: '3 3' }} /><circle cx={bx(p)} cy={CY - 10} r="7" style={{ fill: 'var(--bg)', stroke: 'var(--brand)', strokeWidth: 1.2 }} /><text x={bx(p)} y={CY - 6.5} textAnchor="middle" style={T(9, 700, 'var(--brand)')}>{i + 1}</text></g>)}
    {[0, 1000, 2000, 3000, 4000].map(v => <text key={v} x={bx(v)} y={CY + CH + 13} textAnchor="middle" style={T(9, 400, MUT)}>{nf(v)}</text>)}
    <text x={CX + CW} y={CY + CH + 26} textAnchor="end" style={T(9.5, 400, MUT)}>spacing between defects, mm</text>
    {concl.map((l, i) => <text key={i} x={CX} y={CY + CH + 52 + i * 16} style={T(10.5, i === 0 ? 650 : 400, i === 0 && (coil.periodic || scr) ? BAD : 'var(--m-text)')}>{wrap(l, 96)[0]}</text>)}
    <text x={340} y={390} style={T(10, 700, MUT)}>Rolls touching the strip · pitch on strip</text>
    {L.rolls.map(([a, name, p, note], i) => { const yy = 402 + i * 34; const match = coil.periodic && i === 0;
      return <g key={i} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(a); }}>
        <rect x={336} y={yy} width={276} height={30} rx="4" style={{ fill: match ? 'var(--bad-soft)' : 'var(--m-eq-2)', stroke: match ? BAD : 'transparent', strokeWidth: 1.4, opacity: match ? 1 : 0.6 }} />
        <circle cx={350} cy={yy + 15} r="7" style={{ fill: 'var(--bg)', stroke: 'var(--brand)', strokeWidth: 1.2 }} /><text x={350} y={yy + 18.5} textAnchor="middle" style={T(9, 700, 'var(--brand)')}>{i + 1}</text>
        <text x={364} y={yy + 13} style={T(10.5, 600)}>{name}</text><text x={364} y={yy + 25} style={{ ...T(9, 400, MUT), ...MONO }}>{a}{note ? ` · ${note}` : ''}</text>
        <text x={604} y={yy + 13} textAnchor="end" style={{ ...T(11, 700, match ? BAD : 'var(--m-text)'), fontVariantNumeric: 'tabular-nums' }}>{nf(p)} mm</text>
        {match && <text x={604} y={yy + 25} textAnchor="end" style={T(9, 700, BAD)}>MATCH</text>}
      </g>; })}
    {wrap('Method: autocorrelation of defect positions per class, face and width track. A peak is tested against every roll circumference, corrected for the elongation between that roll and the cameras. A match within 0.5 % names the roll.', 108).map((l, i) => <text key={i} x={CX} y={CY + CH + 108 + i * 13} style={T(10, 400, MUT)}>{l}</text>)}
    <text x={CX} y={CY + CH + 150} style={T(10, 400, MUT)}>Source: I/O Vision defect map · Level 2 roll data (diameter, campaign) · {L.sis}</text>

    <Panel x={636} y={356} w={620} h={352} title="Defect images · worst first" right="drawn from detection data, no photographs" />
    {thumbs.map((d, i) => { const tx = 650 + (i % 4) * 151, ty = 384 + Math.floor(i / 4) * 160;
      return <g key={i} style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); m.select(EVA[d.ev] || L.sis); }}>
        <Thumb x={tx} y={ty} w={140} h={98} cls={d.cls} surf={L.surf[d.face === 'T' ? 0 : 1]} sev={d.sev} seed={coil.id + i} />
        <rect x={tx + 4} y={ty + 4} width={16} height={13} rx="2" style={{ fill: SEVC[d.sev] }} /><text x={tx + 12} y={ty + 14} textAnchor="middle" style={T(9.5, 700, '#fff')}>{d.sev}</text>
        <text x={tx} y={ty + 113} style={T(10.5, 650)}>{clsLabel(L, d.cls)} · {d.conf.toFixed(0)} %</text>
        <text x={tx} y={ty + 126} style={T(9.5, 400, MUT)}>{nf(d.x)} m · {nf(d.u * coil.width)} mm DS · {d.face === 'T' ? 'top' : 'bottom'}</text>
        <text x={tx} y={ty + 138} style={T(9.5, 400, MUT)}>{d.run ? `${nf(d.run)} m long` : `${d.len} × ${d.wid} mm`}</text>
      </g>; })}
    {!thumbs.length && <text x={946} y={530} textAnchor="middle" style={T(11, 400, MUT)}>No defects mapped yet on this coil.</text>}
  </g>;
}
function CoilMap({ c }) {
  const [lk, setLk] = useState('crc'); const [sel, setSel] = useState(null);
  return <Mimic c={c} w={1280} h={720} note="grade is a proposal until QA approves"><Defs /><CoilBody lk={lk} setLk={setLk} sel={sel} setSel={setSel} /></Mimic>;
}

/* =====================================================================================
   3. Lines overview
   ===================================================================================== */
const CoilS = ({ x, y, r = 22 }) => <g className="m-shape"><circle cx={x} cy={y} r={r} fill="url(#m-metal)" className="m-body" /><circle cx={x} cy={y} r={r} className="m-edge" />{[0.78, 0.6, 0.44].map(k => <circle key={k} cx={x} cy={y} r={r * k} className="m-glyph" style={{ strokeWidth: 0.8, opacity: 0.6 }} />)}<circle cx={x} cy={y} r={r * 0.28} style={{ fill: 'var(--m-bg)', stroke: 'var(--m-edge)', strokeWidth: 1.2 }} /></g>;
const StandS = ({ x, y }) => <g className="m-shape"><rect x={x - 17} y={y - 40} width={34} height={80} rx="3" fill="url(#m-metal)" className="m-body" /><rect x={x - 17} y={y - 40} width={34} height={80} rx="3" className="m-edge" />
  <circle cx={x} cy={y - 20} r="12" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)', strokeWidth: 1.2 }} /><circle cx={x} cy={y + 20} r="12" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)', strokeWidth: 1.2 }} />
  <circle cx={x} cy={y - 4.5} r="4.5" style={{ fill: 'var(--m-edge)' }} /><circle cx={x} cy={y + 4.5} r="4.5" style={{ fill: 'var(--m-edge)' }} /></g>;
const BridleS = ({ x, y }) => <g className="m-shape"><circle cx={x - 11} cy={y - 9} r="12" fill="url(#m-metal)" className="m-body" /><circle cx={x - 11} cy={y - 9} r="12" className="m-edge" /><circle cx={x + 11} cy={y + 9} r="12" fill="url(#m-metal)" className="m-body" /><circle cx={x + 11} cy={y + 9} r="12" className="m-edge" /><circle cx={x - 11} cy={y - 9} r="2" style={{ fill: 'var(--m-edge)' }} /><circle cx={x + 11} cy={y + 9} r="2" style={{ fill: 'var(--m-edge)' }} /></g>;
const LevelS = ({ x, y, w = 90 }) => <g className="m-shape"><rect x={x} y={y - 22} width={w} height={44} rx="4" fill="url(#m-metal)" className="m-body" /><rect x={x} y={y - 22} width={w} height={44} rx="4" className="m-edge" />
  {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={x + 10 + i * ((w - 20) / 8)} cy={y + (i % 2 ? 5 : -5)} r="4" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)', strokeWidth: 1 }} />)}</g>;
const TankS = ({ x, y, w = 100, title }) => <g className="m-shape"><rect x={x} y={y - 22} width={w} height={48} rx="4" className="m-body" /><rect x={x} y={y - 22} width={w} height={48} rx="4" className="m-edge" />
  {Array.from({ length: Math.floor(w / 22) }).map((_, i) => <path key={i} d={`M${x + 14 + i * 22} ${y - 20} l-5 9 h10 z M${x + 14 + i * 22} ${y + 24} l-5 -9 h10 z`} style={{ fill: 'var(--m-water)', opacity: 0.8 }} />)}
  {title && <text x={x + w / 2} y={y - 28} textAnchor="middle" className="m-sub">{title}</text>}</g>;
const CoaterS = ({ x, y }) => <g className="m-shape"><path d={`M${x - 22} ${y + 26} h30 v10 h-30 z`} className="m-body" /><path d={`M${x - 22} ${y + 26} h30 v10 h-30 z`} className="m-edge" />
  <circle cx={x - 8} cy={y + 22} r="8" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)', strokeWidth: 1.2 }} /><circle cx={x + 4} cy={y + 9} r="8" style={{ fill: 'var(--m-eq-2)', stroke: 'var(--m-edge)', strokeWidth: 1.2 }} /><circle cx={x + 6} cy={y - 13} r="12" fill="url(#m-metal)" className="m-body" /><circle cx={x + 6} cy={y - 13} r="12" className="m-edge" /></g>;
const OvenS = ({ x, y, w = 150, on = true }) => <g className="m-shape"><rect x={x} y={y - 24} width={w} height={48} rx="5" fill="url(#m-metal)" className="m-body" /><rect x={x} y={y - 24} width={w} height={48} rx="5" className="m-edge" />
  {[1, 2, 3].map(i => <line key={i} x1={x + (w / 4) * i} y1={y - 24} x2={x + (w / 4) * i} y2={y + 24} className="m-glyph" style={{ opacity: 0.5 }} />)}
  {[0, 1, 2, 3].map(i => <g key={i}>{on && <Flame x={x + (w / 4) * i + w / 8} y={y + 22} s={7} />}<text x={x + (w / 4) * i + w / 8} y={y - 12} textAnchor="middle" className="m-sub" style={{ fontSize: 8.5 }}>Z{i + 1}</text></g>)}
  <rect x={x + w * 0.74} y={y - 40} width={12} height={16} className="m-body" /><rect x={x + w * 0.74} y={y - 40} width={12} height={16} className="m-edge" /></g>;
const GaugeS = ({ x, y }) => <g className="m-shape"><path d={`M${x - 10} ${y - 22} h22 v10 h-14 v24 h14 v10 h-22 z`} fill="url(#m-metal)" className="m-body" /><path d={`M${x - 10} ${y - 22} h22 v10 h-14 v24 h14 v10 h-22 z`} className="m-edge" /><line x1={x + 6} y1={y - 12} x2={x + 6} y2={y + 12} style={{ stroke: 'var(--brand)', strokeWidth: 1, strokeDasharray: '2 2' }} /></g>;
const TrimS = ({ x, y }) => <g className="m-shape"><circle cx={x} cy={y - 8} r="9" fill="url(#m-metal)" className="m-body" /><circle cx={x} cy={y - 8} r="9" className="m-edge" /><circle cx={x + 3} cy={y + 8} r="9" fill="url(#m-metal)" className="m-body" /><circle cx={x + 3} cy={y + 8} r="9" className="m-edge" /></g>;
/** Inspection station: hood with a top and a bottom camera, light cones on the strip. */
function Station({ x, y }) {
  const cam = d => <g><path d={`M${x} ${y + d * 3} L${x - 14} ${y + d * 30} H${x + 14} Z`} style={{ fill: 'var(--brand)', opacity: 0.14 }} /><rect x={x - 9} y={d > 0 ? y + 30 : y - 42} width={18} height={12} rx="2" style={{ fill: 'var(--m-edge)' }} /><rect x={x - 4} y={d > 0 ? y + 26 : y - 30} width={8} height={5} style={{ fill: 'var(--m-text)' }} />
    <rect x={x + 14} y={d > 0 ? y + 24 : y - 28} width={16} height={4} rx="1" style={{ fill: '#f5c542', opacity: 0.9 }} transform={`rotate(${d * -28} ${x + 22} ${y + d * 26})`} /></g>;
  return <g className="m-shape"><rect x={x - 34} y={y - 48} width={68} height={96} rx="5" style={{ fill: 'none', stroke: 'var(--m-edge)', strokeWidth: 1.4, strokeDasharray: '5 3' }} />{cam(-1)}{cam(1)}</g>;
}
function Tile({ x, y, w = 116, label, value, unit, st = 'good', onClick }) {
  const col = st === 'bad' ? BAD : st === 'warn' ? '#b7791f' : 'var(--m-text)';
  return <g style={{ cursor: onClick ? 'pointer' : 'default' }} onClick={e => { e.stopPropagation(); onClick && onClick(); }}>
    <rect x={x} y={y} width={w} height={36} rx="4" style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-eq-3)', strokeWidth: st === 'good' ? 1 : 2 }} />
    <text x={x + 7} y={y + 12} className="m-val-l">{label}</text><text x={x + 7} y={y + 29} style={{ ...T(13.5, 650, col), fontVariantNumeric: 'tabular-nums' }}>{value}<tspan style={T(10, 400, MUT)}> {unit}</tspan></text></g>;
}
function Band({ lk, y0, c }) {
  const m = useMimic(); const app = useApp(); const L = LINES[lk]; const fl = flags(L, m.read); const ys = y0 + 90;
  const run = running(L, m.tick, m.read(L.line, 'speed').v); const on = (m.read(L.line, 'speed').v || 0) > 5;
  const h = holds(L, fl); const dk = m.read(L.sis, 'defects_k'); const base = dk.def?.base || 1;
  const prime = Math.max(70, 95.4 - R(lk + 'py') * 1.2 - Math.max(0, (dk.v - base) / base) * 2.4 - h * 0.12);
  const coil = coilData(L, run.no, fl, 1); const cnt = {}; coil.defs.filter(d => d.x <= run.at).forEach(d => { cnt[d.cls] = (cnt[d.cls] || 0) + (d.run ? 20 : 1); }); if (fl.periodic) cnt.rollmark = 999;
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  const ids = new Set([L.sis, L.camT, L.camB, L.line, L.gpu, ...L.up.map(u => u[0])]);
  const evs = c.demo.events.filter(e => e.title && ids.has(e.asset) && m.read(e.asset, e.tag).st === 'bad');
  const sx = lk === 'al' ? 742 : lk === 'crc' ? 668 : 722;
  const strip = { al: 'sv-al', crc: 'sv-crc', ccl: 'sv-ccl' }[lk];
  const VX = [884, 1006, 1128];
  return <g>
    <Zone x={16} y={y0} w={1248} h={214} label={`${L.works} · ${L.name}`} />
    {lk === 'al' && <g>
      <Pipe pts={[[64, ys], [300, ys]]} kind="material" w={4} flow={on} speed={1.4} /><Pipe pts={[[398, ys], [840, ys]]} kind="material" w={4} flow={on} speed={0.8} />
      <CoilS x={64} y={ys} />
      <Equip a="ALCM-01" x={133} y={ys - 40} w={34} h={80} label="Cold mill 1" sub="6-high"><StandS x={150} y={ys} /></Equip>
      <Equip a="ALTR-01" x={224} y={ys - 18} w={24} h={36} label="Side trimmer"><TrimS x={235} y={ys} /></Equip>
      <CoilS x={300} y={ys} /><line x1={326} y1={ys} x2={372} y2={ys} style={{ stroke: 'var(--m-edge)', strokeWidth: 1, strokeDasharray: '4 4' }} /><Lbl x={349} y={ys - 8} anchor="middle" size={9.5} muted>coil transfer</Lbl>
      <CoilS x={398} y={ys} />
      <Equip a="ALBR-02" x={456} y={ys - 22} w={46} h={44} label="Entry bridle 2"><BridleS x={479} y={ys} /></Equip>
      <Equip a="ALTL-01" x={546} y={ys - 22} w={110} h={44} label="Tension leveller"><LevelS x={546} y={ys} w={110} /></Equip>
      <CoilS x={840} y={ys} />
      <Val a="ALCM-01" t="mark_rep" x={98} y={ys + 80} w={104} label="Mill roll marks" dec={1} /><Val a="ALTR-01" t="burr" x={208} y={ys + 80} w={98} label="Trimmer burr" dec={0} />
      <Val a="ALBR-02" t="slip" x={430} y={ys + 80} w={104} label="Bridle 2 slip" dec={2} /><Val a="ALSIS-01" t="edge_def" x={540} y={ys + 80} w={116} label="Edge defects / 100 m" dec={1} />
    </g>}
    {lk === 'crc' && <g>
      <Pipe pts={[[64, ys], [836, ys]]} kind="material" w={4} flow={on} speed={2} />
      <CoilS x={64} y={ys} /><TankS x={110} y={ys} w={120} title="Pickling · HCl" />
      {[1, 2, 3, 4, 5].map(i => <Equip key={i} a={`CRM-S${i}`} x={265 + (i - 1) * 62} y={ys - 40} w={34} h={80} label={`S${i}`}><StandS x={282 + (i - 1) * 62} y={ys} /></Equip>)}
      <Equip a="CRM-EX" x={814} y={ys - 22} w={44} h={44} label="Tension reel"><CoilS x={836} y={ys} /></Equip>
      <Val a="CRM-S5" t="mark_rep" x={300} y={ys + 80} w={128} label="S5 periodic marks / 100 m" dec={1} /><Val a="CRM-S5" t="vib" x={434} y={ys + 80} w={98} label="S5 chatter" dec={2} />
      <Val a="CRCAM-B" t="lens" x={538} y={ys + 80} w={118} label="Bottom lens contam." dec={0} /><Val a="CRCAM-B" t="conf" x={662} y={ys + 80} w={110} label="Bottom confidence" dec={1} />
    </g>}
    {lk === 'ccl' && <g>
      <Pipe pts={[[64, ys], [852, ys]]} kind="material" w={4} flow={on} speed={0.6} />
      <CoilS x={64} y={ys} />
      <Equip a="CCCL-01" x={108} y={ys - 22} w={100} h={48} label="Clean and pretreat"><TankS x={108} y={ys} w={100} /></Equip>
      <CoaterS x={248} y={ys} /><OvenS x={278} y={ys} w={96} on={on} /><Lbl x={300} y={ys + 52} anchor="middle" size={10} muted>Prime coat and oven</Lbl>
      <Equip a="CCFC-01" x={396} y={ys - 26} w={40} h={62} label="Finish coater"><CoaterS x={418} y={ys} /></Equip>
      <Equip a="CCOV-02" x={456} y={ys - 24} w={160} h={48} label="Finish curing oven"><OvenS x={456} y={ys} w={160} on={on} /></Equip>
      <Equip a="CCSP-01" x={642} y={ys - 22} w={24} h={44} label="ΔE gauge"><GaugeS x={654} y={ys} /></Equip>
      <Equip a="CCEX-01" x={830} y={ys - 22} w={44} h={44} label="Recoiler"><CoilS x={852} y={ys} /></Equip>
      <Val a="CCCL-01" t="cleanliness" x={98} y={ys + 80} w={116} label="Strip cleanliness" dec={1} /><Val a="CCFC-01" t="visc" x={364} y={ys + 80} w={104} label="Paint viscosity" dec={0} />
      <Val a="CCOV-02" t="pmt" x={474} y={ys + 80} w={116} label="Peak metal temp." dec={0} /><Val a="CCSP-01" t="delta_e" x={596} y={ys + 80} w={98} label="Shade ΔE" dec={2} />
    </g>}
    <Equip a={L.sis} x={sx - 34} y={ys - 48} w={68} h={96} label="Inspection station"><Station x={sx} y={ys} /></Equip>
    <Lamp a={L.camT} x={sx + 46} y={ys - 36} /><Lbl x={sx + 56} y={ys - 32} size={9.5} muted>{L.camT}</Lbl>
    <Lamp a={L.camB} x={sx + 46} y={ys + 36} /><Lbl x={sx + 56} y={ys + 40} size={9.5} muted>{L.camB}</Lbl>
    <rect x={70} y={y0 + 24} width={60} height={5} rx="2" fill={`url(#${strip})`} /><Lbl x={136} y={y0 + 30} size={10} muted>{L.product} · running {L.prefix}{run.no} · {nf(run.at)} m</Lbl>

    <Val a={L.line} t="speed" x={VX[0]} y={y0 + 22} w={116} label="Line speed" dec={0} /><Val a={L.sis} t="defects_k" x={VX[1]} y={y0 + 22} w={116} label="Defects / 1,000 m²" dec={1} /><Val a={L.sis} t="severe" x={VX[2]} y={y0 + 22} w={116} label="Severity A / coil" dec={1} />
    <Tile x={VX[0]} y={y0 + 64} label="Coils on hold" value={h} unit="coils" st={h > 4 ? 'bad' : h > 1 ? 'warn' : 'good'} onClick={() => go(app, 'coil-map')} />
    <Tile x={VX[1]} y={y0 + 64} label="Prime yield · today" value={nf(prime, 1)} unit="%" st={prime < 90 ? 'bad' : prime < 93 ? 'warn' : 'good'} />
    <Tile x={VX[2]} y={y0 + 64} label="Top class · this coil" value={top ? clsLabel(L, top[0]) : '—'} unit="" st={evs.length && top && (cnt[top[0]] > 15) ? 'warn' : 'good'} />
    <Val a={L.sis} t="latency" x={VX[0]} y={y0 + 106} w={116} label="Inference latency" dec={0} /><Val a={L.camT} t="conf" x={VX[1]} y={y0 + 106} w={116} label="Top confidence" dec={1} /><Val a={L.gpu} t="util" x={VX[2]} y={y0 + 106} w={116} label={`${L.gpu} load`} dec={0} />
    {evs.length ? evs.slice(0, 2).map((e, i) => <g key={e.id} style={{ cursor: 'pointer' }} onClick={ev => { ev.stopPropagation(); m.select(e.asset); }}>
      <circle cx={890} cy={y0 + 160 + i * 26} r="4" style={{ fill: e.severity === 'bad' ? BAD : WARN }} />{wrap(e.title, 58).slice(0, 2).map((l, j) => <text key={j} x={900} y={y0 + 164 + i * 26 + j * 12} style={T(10.5, j ? 400 : 650, e.severity === 'bad' ? BAD : '#b7791f')}>{l}</text>)}</g>)
      : <text x={884} y={y0 + 166} style={T(10.5, 400, MUT)}>No open surface alert on this line.</text>}
  </g>;
}
function Overview({ c }) {
  const app = useApp();
  return <Mimic c={c} w={1280} h={720} note="click a station to inspect it">
    <Defs />
    <Title x={24} y={30}>Lines overview · surface inspection stations</Title>
    <Btn x={1052} y={10} w={98} label="Live view" onClick={() => go(app, 'inspection-live')} size={11} /><Btn x={1156} y={10} w={100} label="Coil map" onClick={() => go(app, 'coil-map')} size={11} />
    {LKEYS.map((k, i) => <Band key={k} lk={k} y0={44 + i * 224} c={c} />)}
  </Mimic>;
}

export default { 'inspection-live': Live, 'coil-map': CoilMap, 'line-overview': Overview };
