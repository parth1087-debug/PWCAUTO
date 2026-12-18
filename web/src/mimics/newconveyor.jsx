/* New Conveyor (Shabari Ispat & Power, Raigarh; invented company, demo data): boards built on REAL evidence from the Faclon I/O Vision system.
   Images and clips stream from the public evidence bucket (shared/vision/newconveyor-evidence.js); their times come from the file names (IST).
   SVG boards: belt route with the camera positions, BC-210 belt map, PC-01 pan conveyor, ore and coal flow.
   HTML boards: evidence galleries with a clip player, the alert and detection feed, the coal sieve analysis and five analytic boards. */
import React, { useEffect, useMemo, useState } from 'react';
import { Mimic, Title, useMimic, MiniTrend, Conveyor } from './kit.jsx';
import { T, MUT, BAD, WARN, WARN_T, GOOD, NUM, MONO, Panel, Tile, LiveTile, TVal, Chip, EventCard, Camera, nf, R } from './cables-ui.jsx';
import { makeFlow } from './gen-flow.jsx';
import { makeBoards } from './gen-board.jsx';
import { VideoWall } from './video-wall.jsx';
import { Card, Tag, Seg } from '../components/ui.jsx';
import { useApp } from '../App.jsx';
import { Css, Tiles, Finding, Chart, Rows, Leg, useTones } from './textiles-agents-ui.jsx';
import { days, months, cats, HOUR } from '../shared/analytics/gen.js';
import { LOB, FOD, LIP, LIPLUMP, WOBBLE, CUTS, GROOVES, JOINTS, THICKNESS, SIEVE, SIEVE_BINS, SIEVE_IMAGES } from '../shared/vision/newconveyor-evidence.js';

/* ---------------- evidence model ---------------- */
const ALG = { LOB: 'Lump on belt', FOD: 'Foreign object detection', TLD: 'Tray lip defect', LOC: 'Lump on lip', DWT: 'Disk wobble tracker', Belt_cuts: 'Belt cut', Belt_grooves: 'Belt groove', Belt_joint_health: 'Staple joint health', Belt_thickness: 'Belt thickness' };
const BH = ['CAM-BH-01', 'BC-210 return side · 22 m from the tail'];
const cm2 = a => Math.round(a * 1e4);
const sevOf = (v, warn, bad) => (v >= bad ? 'bad' : v >= warn ? 'warn' : 'good');
/** One entry per use case: label, camera, items and how one detection reads. */
const SETS = {
  lob: { label: 'Lump on belt', short: 'Big lumps', cam: ['CAM-LOB-01', 'BC-101 · 46 m from the tail'], items: LOB, agent: 'Ore Flow Agent',
    title: x => `Big lump · ${cm2(x.area)} cm²`, sev: x => sevOf(cm2(x.area), 200, 250),
    meas: x => [['Largest lump face', `${cm2(x.area)} cm² (${x.area} m²)`], ['Equivalent size', `${Math.round(Math.sqrt((4 * x.area) / Math.PI) * 1000)} mm`], ['Big lumps in the frame', x.n], ['Test board', x.src.replace(/_/g, ' ')]] },
  fod: { label: 'Foreign objects', short: 'Foreign objects', cam: ['CAM-FOD-01', 'BC-104 · 38 m from the tail'], items: FOD, agent: 'Ore Flow Agent',
    title: x => x.obj, sev: x => (/metal|steel/i.test(x.obj) ? 'bad' : 'warn'), meas: x => [['Object', x.obj], ['Caught by magnet', /steel/i.test(x.obj) ? 'No (passed the magnet)' : 'Not possible (non-metal)']] },
  cuts: { label: 'Belt cuts', short: 'Cuts', cam: BH, items: CUTS, agent: 'Belt Vision Agent',
    title: x => `Cover cut · ${cm2(x.area)} cm²`, sev: x => sevOf(cm2(x.area), 30, 45), meas: x => [['Cut area', `${cm2(x.area)} cm² (${x.area} m²)`], ['Belt position', `${x.pos} m from joint 1`]] },
  grooves: { label: 'Belt grooves', short: 'Grooves', cam: BH, items: GROOVES, agent: 'Belt Vision Agent',
    title: x => `Groove · ${cm2(x.area)} cm²`, sev: x => sevOf(cm2(x.area), 35, 50), meas: x => [['Groove area', `${cm2(x.area)} cm² (${x.area} m²)`], ['Belt position', `${x.pos} m from joint 1`]] },
  joints: { label: 'Staple joints', short: 'Joints', cam: BH, items: JOINTS, agent: 'Belt Vision Agent',
    title: x => `Joint J${x.joint} · ${x.weak} staple${x.weak > 1 ? 's' : ''} loose`, sev: x => sevOf(x.weak, 2, 4), meas: x => [['Joint', `J${x.joint} of 3`], ['Staples loose or missing', `${x.weak} (change at 4 in a row)`]] },
  thickness: { label: 'Belt thickness', short: 'Thickness', cam: BH, items: THICKNESS, agent: 'Belt Vision Agent',
    title: x => `Thickness ${nf(x.mm, 2)} mm`, sev: x => (x.mm < 11.5 ? 'bad' : x.mm < 12.6 ? 'warn' : 'good'), meas: x => [['Measured thickness', `${nf(x.mm, 2)} mm (new belt 15 mm)`], ['Frame', `fr ${x.frame} at ${x.clock}`], ['Method', 'Edge profile, outer and inner edge']] },
  lip: { label: 'Pan lip defects', short: 'Lip defects', cam: ['CAM-PC-C', 'PC-01 centre camera · 4K'], items: LIP, agent: 'Pan Conveyor Agent',
    title: x => `Pan ${x.tray} · lip defect`, sev: x => sevOf(x.len, 180, 280), meas: x => [['Pan', x.tray], ['Defect length on the lip', `${x.len} mm`]] },
  liplump: { label: 'Lumps in pan lips', short: 'Lumps in lips', cam: ['CAM-PC-C', 'PC-01 centre camera · 4K'], items: LIPLUMP, agent: 'Pan Conveyor Agent',
    title: x => `Pan ${x.tray} · lump in lip`, sev: x => sevOf(cm2(x.area), 60, 100), meas: x => [['Pan', x.tray], ['Lump face', `${cm2(x.area)} cm²`]] },
  wobble: { label: 'Wheel wobble', short: 'Wheel wobble', cam: ['CAM-PC-W', 'PC-01 wheel camera · right side'], items: WOBBLE, agent: 'Pan Conveyor Agent',
    title: x => `Pan ${x.tray} · disk ${x.disk} · ${nf(x.deg, 1)}°`, sev: x => sevOf(x.deg, 3.5, 5), meas: x => [['Pan and disk', `pan ${x.tray}, disk ${x.disk}`], ['Wobble', `${nf(x.deg, 1)}° (limit 5°)`]] },
};
const ms = x => (x.t ? Date.parse(x.t) : null);
/** A detection in one shape for the player and the lists. */
function norm(k, x, i) {
  const s = SETS[k];
  return { key: `${k}-${i}`, set: k, i, img: x.img, vid: x.vid, t: ms(x), clock: x.clock, cam: s.cam, alg: x.alg, algName: ALG[x.alg] || x.alg, title: s.title(x), st: s.sev(x),
    conf: x.conf, meas: s.meas(x), label: s.label };
}
const ALL = Object.fromEntries(Object.keys(SETS).map(k => [k, SETS[k].items.map((x, i) => norm(k, x, i)).sort((a, b) => (b.t || 0) - (a.t || 0))]));
const FEED = Object.values(ALL).flat().filter(x => x.t).sort((a, b) => b.t - a.t);
const TOTAL = Object.values(ALL).reduce((s, l) => s + l.length, 0);
const VIDEOS = Object.values(ALL).flat().filter(x => x.vid).length;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = t => new Date(t + 5.5 * HOUR);
const p2 = n => String(n).padStart(2, '0');
const fmtT = t => { if (t == null) return '—'; const d = ist(t); return `${p2(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} IST`; };
const fmtDay = t => { const d = ist(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
const shiftOf = t => { const h = ist(t).getUTCHours(); return h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C'; };
const ST_COL = { bad: 'var(--bad)', warn: '#b7791f', good: 'var(--good, #2f9e5b)' };
const ST_TXT = { bad: 'Act now', warn: 'Plan', good: 'Watch' };

const NCSS = `
.ncv-player { position: relative; background: #0d1014; border-radius: 8px; overflow: hidden; aspect-ratio: 16 / 9; display: flex; align-items: center; justify-content: center; }
.ncv-player video, .ncv-player img { width: 100%; height: 100%; object-fit: contain; display: block; background: #0d1014; }
.ncv-note { font-size: 12px; color: var(--muted); margin-top: 8px; line-height: 1.45; }
.ncv-note b { color: var(--text-2); font-weight: 600; }
.ncv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 10px; }
.ncv-th { position: relative; display: block; width: 100%; padding: 0; border: 1px solid var(--line); border-radius: 7px; overflow: hidden; background: var(--bg-3); cursor: pointer; text-align: left; }
.ncv-th img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; background: #0d1014; }
.ncv-th .cap { padding: 6px 8px 7px; font-size: 11.5px; line-height: 1.35; }
.ncv-th .cap b { display: block; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ncv-th .cap span { color: var(--muted); font-variant-numeric: tabular-nums; }
.ncv-th .dot { position: absolute; top: 7px; left: 7px; width: 9px; height: 9px; border-radius: 50%; box-shadow: 0 0 0 2px rgba(0,0,0,.45); }
.ncv-th .vid { position: absolute; top: 5px; right: 6px; font-size: 10px; font-family: var(--mono); color: #fff; background: rgba(0,0,0,.55); border-radius: 3px; padding: 1px 4px; }
.ncv-th.on { border-color: var(--brand); box-shadow: 0 0 0 2px var(--brand); }
.ncv-kv { display: grid; grid-template-columns: 132px minmax(0, 1fr); gap: 0; font-size: 12.5px; }
.ncv-kv > div { padding: 7px 0; border-top: 1px solid var(--line); }
.ncv-kv > div:nth-child(odd) { color: var(--muted); }
.ncv-kv > div:nth-child(even) { font-weight: 600; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.ncv-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.ncv-st { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; }
.ncv-st i { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.ncv-feed { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.ncv-feed th { text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); padding: 6px 12px 8px 0; border-bottom: 1px solid var(--line); white-space: nowrap; }
.ncv-feed td { padding: 6px 12px 6px 0; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; vertical-align: middle; }
.ncv-feed tr { cursor: pointer; } .ncv-feed tr:hover td { background: var(--bg-2, rgba(0,0,0,.02)); } .ncv-feed tr.on td { background: var(--brand-soft, rgba(37,99,235,.08)); }
.ncv-feed img { width: 72px; height: 42px; object-fit: cover; border-radius: 4px; display: block; background: #0d1014; }
.ncv-alert { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 9px 0; border-top: 1px solid var(--line); font-size: 12.5px; }
.ncv-alert:first-child { border-top: 0; padding-top: 0; }
.ncv-alert i { width: 9px; height: 9px; border-radius: 50%; margin-top: 4px; }
.ncv-alert b { font-weight: 600; display: block; line-height: 1.35; } .ncv-alert span { color: var(--muted); font-size: 11.5px; }
.ncv-scroll { max-height: 520px; overflow: auto; }
.ncv-runimgs { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; }
.ncv-runimgs a { display: block; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.ncv-runimgs img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; display: block; background: #0d1014; }
.ncv-runs { display: flex; flex-wrap: wrap; gap: 6px; }
.ncv-runs button { font-size: 11.5px; padding: 3px 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font-variant-numeric: tabular-nums; cursor: pointer; }
.ncv-runs button.on { border-color: var(--brand); color: var(--brand); font-weight: 600; }
.ncv-runs button.bad { color: var(--bad); }
.ncv-src { font-size: 11.5px; color: var(--muted); }
`;
const NcCss = () => <style>{NCSS}</style>;
const Dot = ({ st }) => <span className="ncv-st"><i style={{ background: ST_COL[st] }} />{ST_TXT[st]}</span>;

/** Clip player: plays the real clip; when the browser cannot decode it, shows the detection frame and says why. */
function Player({ it }) {
  const [mode, setMode] = useState(it.vid ? 'video' : 'frame');
  useEffect(() => { setMode(it.vid ? 'video' : 'frame'); }, [it.key]); // eslint-disable-line
  const fail = () => setMode('fallback');
  return <div>
    <div className="ncv-player" data-mode={mode}>
      {mode === 'video'
        ? <video key={it.vid} src={it.vid} poster={it.img} controls muted playsInline preload="metadata" onError={fail} onLoadedMetadata={e => { if (!e.currentTarget.videoWidth) fail(); }} />
        : <img key={it.img} src={it.img} alt={`${it.label}: ${it.title}`} />}
    </div>
    <div className="ncv-note">
      {mode === 'video' && <>Real clip from <b>{it.cam[0]}</b>. Press play to see the detection; the clip is a few seconds long.</>}
      {mode === 'frame' && <>This detection keeps a <b>frame only</b> (no clip): the thickness model reads one frame at a time.</>}
      {mode === 'fallback' && <>This browser cannot play the clip format (MPEG-4 Part 2 from the camera recorder). The <b>detection frame</b> is shown. <a href={it.vid} target="_blank" rel="noreferrer">Open the clip file</a> to play it in VLC or a desktop player.</>}
    </div>
  </div>;
}

function Detail({ it, onStep, n, idx }) {
  return <Card title="Detection" sub={`${idx + 1} of ${n}`} actions={<div className="ncv-row"><button className="btn sm" onClick={() => onStep(-1)} disabled={idx === 0}>Newer</button><button className="btn sm" onClick={() => onStep(1)} disabled={idx >= n - 1}>Older</button></div>}>
    <div className="ncv-kv">
      <div>Status</div><div><Dot st={it.st} /></div>
      <div>Event time</div><div>{it.t ? fmtT(it.t) : `${it.clock} IST (date not in the file)`}</div>
      <div>Camera</div><div>{it.cam[0]} · {it.cam[1]}</div>
      <div>Algorithm</div><div>{it.alg} · {it.algName}</div>
      {it.conf != null && <><div>Confidence</div><div>{nf(it.conf, 2)}</div></>}
      {it.meas.map(([k, v]) => <React.Fragment key={k}><div>{k}</div><div>{v}</div></React.Fragment>)}
      <div>Evidence</div><div><a href={it.img} target="_blank" rel="noreferrer">frame</a>{it.vid && <> · <a href={it.vid} target="_blank" rel="noreferrer">clip</a></>}{it.t && <> · shift {shiftOf(it.t)}</>}</div>
    </div>
  </Card>;
}

function Thumbs({ items, sel, onPick }) {
  return <div className="ncv-grid">{items.map((x, i) => <button key={x.key} className={`ncv-th ${i === sel ? 'on' : ''}`} onClick={() => onPick(i)} title={`${x.title} · ${fmtT(x.t)}`}>
    <img src={x.img} alt={x.title} loading="lazy" decoding="async" />
    <i className="dot" style={{ background: ST_COL[x.st] }} />{x.vid && <span className="vid">▶ clip</span>}
    <div className="cap"><b>{x.title}</b><span>{x.t ? fmtT(x.t).replace(/ \d{4},/, ',').replace(' IST', '') : `fr ${x.i + 1} · ${x.clock}`}</span></div>
  </button>)}</div>;
}

/** Detections per day of the real evidence, for a chart. */
const perDay = list => { const m = {}; list.filter(x => x.t).forEach(x => { const k = fmtDay(x.t); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).map(([name, v]) => ({ name, v })).reverse(); };
const perHour = list => { const m = Array(24).fill(0); list.filter(x => x.t).forEach(x => { m[ist(x.t).getUTCHours()]++; }); return m.map((v, h) => ({ name: p2(h), v })); };

/** Evidence gallery for one or more use cases: player, detection, thumbnails, two charts and the agent finding. */
function makeGallery({ sets, tiles, finding, chart }) {
  return function Gallery() {
    const [tab, setTab] = useState(sets[0]);
    const [sel, setSel] = useState(0);
    const items = ALL[tab];
    const it = items[Math.min(sel, items.length - 1)];
    const pick = k => { setTab(k); setSel(0); };
    const c1 = chart ? chart(tab, items) : { title: 'Detections by hour of day', sub: 'IST · real evidence', data: perHour(items), unit: 'detections' };
    return <div className="txa ncv"><Css /><NcCss />
      <Tiles items={tiles} />
      {sets.length > 1 && <div className="ncv-row"><Seg value={tab} options={sets.map(k => ({ id: k, label: `${SETS[k].label} · ${ALL[k].length}` }))} onChange={pick} /><span className="ncv-src">Real evidence from the Faclon I/O Vision system · plant data is demo data</span></div>}
      <div className="grid g21">
        <Card title={it.title} sub={`${it.label} · ${it.t ? fmtT(it.t) : it.clock + ' IST'} · ${it.cam[0]}`} actions={<Tag c="line">{it.alg}</Tag>}><Player it={it} /></Card>
        <Detail it={it} n={items.length} idx={Math.min(sel, items.length - 1)} onStep={d => setSel(s => Math.max(0, Math.min(items.length - 1, s + d)))} />
      </div>
      <Card title={`${SETS[tab].label} · ${items.length} recorded detections`} sub="newest first · click a frame to play its clip · dot colour is the status" actions={<Leg items={[['Act now', ST_COL.bad], ['Plan', ST_COL.warn], ['Watch', ST_COL.good]]} />}>
        <Thumbs items={items} sel={sel} onPick={setSel} />
      </Card>
      <div className="grid g2">
        <Card title={c1.title} sub={c1.sub}><Chart data={c1.data} series={[{ key: 'v', name: c1.unit, type: 'bar' }]} unit={c1.unit} dec={c1.dec ?? 0} height={210} barSize={18} refs={c1.refs || []} /></Card>
        <Finding {...finding} />
      </div>
    </div>;
  };
}

const LumpEvidence = makeGallery({ sets: ['lob'],
  tiles: [{ label: 'Clips recorded', value: '10', unit: '', sub: '9 Sep 2026, 15:38–18:31 IST' }, { label: 'Largest lump face', value: '289', unit: 'cm²', sub: 'chute risk above 250', st: 'bad' }, { label: 'Big lumps an hour', value: '14', unit: '', sub: 'normal 3 · alarm 10', st: 'bad' }, { label: 'Chute blocks avoided', value: '6', unit: 'this year', sub: 'about 2.5 h each' }, { label: 'Value', value: '₹72', unit: 'lakh', sub: '15 h × ₹4.8 lakh' }],
  chart: (k, items) => ({ title: 'Largest lump face per clip', sub: 'cm² · real clips in time order · limit 250', data: items.slice().reverse().map(x => ({ name: fmtT(x.t).slice(13, 18), v: cm2(SETS.lob.items[x.i].area) })), unit: 'cm²', refs: [{ y: 250, label: 'Chute risk 250', color: 'var(--bad)' }] }),
  finding: { agent: 'Ore Flow Agent', lines: ['The lump camera recorded 10 clips with 1 to 4 big lumps each while rake 4417 from Bacheli was tipped. Four clips show a lump above the 250 cm² chute limit.', 'Slow the tippler to 18 tips an hour for the rest of the rake and put the grizzly breaker on manual.'], facts: [['Largest lump', '289 cm² · about 190 mm', 'bad'], ['Big lumps an hour', '14 · normal 3', 'bad'], ['Chute blocks in base year', '7 of 9 from lumps']], actions: ['Tippler to 18 tips an hour', 'Grizzly breaker on manual', 'Ask mine for screen report'] } });

const FodEvidence = makeGallery({ sets: ['fod'],
  tiles: [{ label: 'Objects recorded', value: '5', unit: '', sub: '11 Sep 2026, 11:44–13:10 IST' }, { label: 'Tramp metal', value: '1', unit: '', sub: 'passed the magnet', st: 'bad' }, { label: 'Timber and rubber', value: '3', unit: '', sub: 'magnet cannot catch them', st: 'warn' }, { label: 'Belt stops to pick', value: '5', unit: '× 3 min', sub: 'automatic from the camera' }, { label: 'Rip risk avoided', value: '₹2.3', unit: 'crore', sub: 'BC-104 belt and 36 h stop' }],
  chart: (k, items) => ({ title: 'Minutes between objects', sub: 'real clips in time order', data: items.slice().reverse().map((x, i, a) => ({ name: fmtT(x.t).slice(13, 18), v: i ? Math.round((x.t - a[i - 1].t) / 60000) : 0 })), unit: 'min' }),
  finding: { agent: 'Ore Flow Agent', lines: ['Five foreign objects came on BC-104 in 86 minutes: a jaspilite slab, a steel frame with rods, two timber blocks and a liner sheet with canga rock.', 'The steel frame passed the magnet and only the camera sees timber and rubber. Change the torn tippler liner and remove dunnage before tipping.'], facts: [['Objects in 86 min', '5', 'bad'], ['Caught by the magnet', '0 of 5'], ['Source', 'one rake, tippler side B']], actions: ['Change tippler liner B', 'Dunnage rule to contractor'] } });

const BeltEvidence = makeGallery({ sets: ['cuts', 'grooves', 'joints', 'thickness'],
  tiles: [{ label: 'Cover cuts recorded', value: String(ALL.cuts.length), unit: '', sub: 'June 2026 · BC-210', st: 'bad' }, { label: 'Grooves', value: String(ALL.grooves.length), unit: '', sub: 'June 2026' }, { label: 'Staple joint alerts', value: String(ALL.joints.length), unit: '', sub: 'June to August 2026', st: 'warn' }, { label: 'Minimum thickness', value: nf(Math.min(...THICKNESS.map(x => x.mm)), 2), unit: 'mm', sub: 'new belt 15 mm · change at 11.5' }, { label: 'Cuts on 3 June', value: '7', unit: 'in 11 h', sub: '13:08–23:34 · one track', st: 'bad' }],
  chart: (k, items) => k === 'thickness' ? { title: 'Thickness by frame', sub: 'mm · change at 11.5 mm', data: items.map(x => ({ name: `fr ${THICKNESS[x.i].frame}`, v: THICKNESS[x.i].mm })), unit: 'mm', dec: 2, refs: [{ y: 11.5, label: 'Change 11.5', color: 'var(--bad)' }] }
    : { title: `${SETS[k].label} by day`, sub: 'real detections of the belt health camera', data: perDay(items), unit: 'detections' },
  finding: { agent: 'Belt Vision Agent', lines: ['The underside camera recorded 7 cuts on 3 June between 13:08 and 23:34, all on one track 0.17 m from the left staple row: a fixed sharp object cuts the belt.', 'Stop BC-210 in the next empty gap, remove the object at the JH-4 skirt and patch the two deepest cuts.'], facts: [['Cuts on one track', '7 in 11 h', 'bad'], ['Largest cut', '52 cm² · stop rule 45 cm²', 'bad'], ['Belt at risk', '2,400 m · ₹2.3 crore']], actions: ['Book a 40 min stop', 'Check JH-4 skirt clamps', 'Patch two cuts'] } });

const PanEvidence = makeGallery({ sets: ['wobble', 'lip', 'liplump'],
  tiles: [{ label: 'Wheel wobble alerts', value: String(ALL.wobble.length), unit: '', sub: 'July 2026 · PC-01', st: 'warn' }, { label: 'Worst wobble', value: '4.5', unit: '°', sub: 'pan 81, disk 448 · limit 5°', st: 'warn' }, { label: 'Pan lip defects', value: String(ALL.lip.length), unit: '', sub: 'June 2026 · 4K camera' }, { label: 'Lumps in lips', value: String(ALL.liplump.length), unit: '', sub: 'June to July 2026' }, { label: 'Spillage', value: '11', unit: 't/day', sub: 'normal 6 · target 4', st: 'warn' }],
  chart: (k, items) => k === 'wobble' ? { title: 'Wobble angle per alert', sub: '° · real alerts in time order · limit 5°', data: items.slice().reverse().map(x => ({ name: `P${WOBBLE[x.i].tray}`, v: WOBBLE[x.i].deg })), unit: '°', dec: 1, refs: [{ y: 5, label: 'Limit 5°', color: 'var(--bad)' }] }
    : { title: `${SETS[k].label} by pan`, sub: 'count of real detections · pans with more than one shown first', data: Object.entries(ALL[k].reduce((m, x) => { const p = (k === 'lip' ? LIP : LIPLUMP)[x.i].tray; m[p] = (m[p] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([p, v]) => ({ name: `P${p}`, v })), unit: 'detections' },
  finding: { agent: 'Pan Conveyor Agent', lines: ['The wheel camera measures 4.5° wobble on the wheel of pan 81 (disk 448), up from 2.4° in 3 days; three more wheels are above 3°.', 'Change the wheel set of pan 81 in the next pallet-change window. Straighten the bent lips of pans 17, 27, 114 and 118 on Sunday.'], facts: [['Pan 81 wobble', '4.5° · limit 5°', 'warn'], ['Pans with lip defects', '9 now'], ['Spillage under PC-01', '11 t/day']], actions: ['Change pan 81 wheels', 'Order 12 spare lips'] } });

/* ---------------- alert and detection feed ---------------- */
const EV_SET = { nc1: 'cuts', nc2: 'lob', nc3: 'fod', nc4: 'wobble', nc5: 'lip', nc6: null };
function EventFeed({ c }) {
  const app = useApp();
  const [f, setF] = useState('all');
  const list = f === 'all' ? FEED : FEED.filter(x => x.set === f);
  const [sel, setSel] = useState((ALL.cuts[0] || FEED[0]).key); // open on the BC-210 cut clip of alert nc1 (VP9, plays in the browser)
  const it = FEED.find(x => x.key === sel) || FEED[0];
  const alerts = (c.demo.events || []).filter(e => e.title);
  const open = e => { const k = EV_SET[e.id]; if (k) { setSel(ALL[k][0].key); setF('all'); } else app.nav(`artefactory/${c.demo.id}-mimic-nc-particle-size`); };
  return <div className="txa ncv"><Css /><NcCss />
    <Tiles items={[{ label: 'Open alerts', value: String(alerts.length), unit: '', sub: `${alerts.filter(e => e.severity === 'bad').length} act now`, st: 'bad' }, { label: 'Recorded detections', value: String(TOTAL), unit: '', sub: `${VIDEOS} with a clip` }, { label: 'Cameras', value: '6', unit: '+ size camera', sub: 'BC-101, BC-104, BC-210, PC-01, BC-305' }, { label: 'Detection to action', value: '1.4', unit: 'h', sub: 'was 11 h · target 1 h' }, { label: 'False alarms', value: '4.1', unit: '%', sub: 'crew rejects on the tablet' }]} />
    <div className="grid g21">
      <Card title={it.title} sub={`${it.label} · ${fmtT(it.t)} · ${it.cam[0]}`} actions={<Tag c="line">{it.alg}</Tag>}><Player it={it} /></Card>
      <Card title="Open alerts" sub="click to see the matching clip">
        {alerts.map(e => <div key={e.id} className="ncv-alert" role="button" style={{ cursor: 'pointer' }} onClick={() => open(e)}>
          <i style={{ background: ST_COL[e.severity] }} /><div><b>{e.title}</b><span>{e.agent} · {e.minutesAgo} min ago · {e.asset}</span></div>
          <button className="btn sm">{EV_SET[e.id] ? 'Clip' : 'Sieve'}</button></div>)}
      </Card>
    </div>
    <Card title="Recorded detections · newest first" sub="real frames and clips with their time, camera and algorithm" actions={<Seg value={f} options={[{ id: 'all', label: 'All' }, ...Object.keys(SETS).filter(k => ALL[k].some(x => x.t)).map(k => ({ id: k, label: SETS[k].short }))]} onChange={setF} />}>
      <div className="ncv-scroll">
        <table className="ncv-feed"><thead><tr><th>Frame</th><th>Event time (IST)</th><th>Detection</th><th>Use case</th><th>Camera</th><th>Algorithm</th><th>Status</th><th>Clip</th></tr></thead>
          <tbody>{list.slice(0, 60).map(x => <tr key={x.key} className={x.key === sel ? 'on' : ''} onClick={() => setSel(x.key)}>
            <td><img src={x.img} alt={x.title} loading="lazy" decoding="async" /></td><td>{fmtT(x.t).replace(' IST', '')}</td><td style={{ fontWeight: 600 }}>{x.title}</td><td>{x.label}</td><td className="mono">{x.cam[0]}</td><td className="mono">{x.alg}</td><td><Dot st={x.st} /></td><td>{x.vid ? '▶' : '—'}</td></tr>)}</tbody></table>
      </div>
      {list.length > 60 && <div className="ncv-note">Showing the newest 60 of {list.length}. Pick a use case above to see all of its detections.</div>}
    </Card>
  </div>;
}

/* ---------------- coal particle size: real sieve runs ---------------- */
const RUNS = SIEVE.map(([t, ...b]) => ({ t: Date.parse(t), iso: t, b, lt10: b[0], gt25: Math.round((b[5] + b[6]) * 100) / 100 })).map(r => ({ ...r, ok: r.lt10 >= 90 && r.gt25 <= 1.5 }));
const RUN_DAYS = Object.values(RUNS.reduce((m, r) => { const k = fmtDay(r.t); (m[k] = m[k] || { name: k, n: 0, ok: 0, s: 0 }); m[k].n++; m[k].ok += r.ok; m[k].s += r.lt10; return m; }, {})).map(d => ({ name: d.name, v: Math.round((d.ok / d.n) * 100), m: Math.round((d.s / d.n) * 100) / 100, n: d.n }));
function ParticleSize() {
  const p = useTones();
  const withImg = RUNS.filter(r => SIEVE_IMAGES[r.iso]).sort((a, b) => b.t - a.t);
  const [sel, setSel] = useState(withImg[0].iso);
  const run = RUNS.find(r => r.iso === sel);
  const imgs = SIEVE_IMAGES[sel] || [];
  const okN = RUNS.filter(r => r.ok).length;
  const mean = RUNS.reduce((s, r) => s + r.lt10, 0) / RUNS.length;
  const worst = RUNS.reduce((w, r) => (r.lt10 < w.lt10 ? r : w), RUNS[0]);
  const trend = RUNS.map(r => ({ t: r.t, a: r.lt10 }));
  const over = RUNS.map(r => ({ t: r.t, v: r.gt25 }));
  return <div className="txa ncv"><Css /><NcCss />
    <Tiles items={[{ label: 'Sieve runs', value: String(RUNS.length), unit: '', sub: `${fmtDay(RUNS[0].t)} to ${fmtDay(RUNS[RUNS.length - 1].t)} 2025 · real data` }, { label: 'Runs in spec', value: nf((okN / RUNS.length) * 100, 0), unit: '%', sub: `${okN} of ${RUNS.length} · target 95 %`, st: 'warn' }, { label: 'Below 10 mm, mean', value: nf(mean, 1), unit: '%', sub: 'spec at least 90 %' }, { label: 'Worst run', value: nf(worst.lt10, 1), unit: '% < 10 mm', sub: fmtT(worst.t).slice(0, 18), st: 'bad' }, { label: 'Worst day', value: '38', unit: '% in spec', sub: '16 Nov · then gap closed', st: 'bad' }]} />
    <div className="grid g21">
      <Card title="Coal below 10 mm, every run" sub="% by mass from the particle camera · spec at least 90 %" actions={<Leg items={[['Below 10 mm', p.main, 1]]} />}>
        <Chart data={trend} x="t" time hours series={[{ key: 'a', name: 'Below 10 mm' }]} unit="%" dec={0} height={230} yDomain={[80, 100]} refs={[{ y: 90, label: 'Spec 90 %', color: p.bad }]} />
      </Card>
      <Finding agent="Coal Size Agent" lines={['On 16 November only 38 % of runs were in spec and the mean below 10 mm fell to 89.8 %: the CR-02 breaker plate gap had opened. After the gap was closed, 17 November had 97 % of runs in spec.', 'Today the same pattern shows again with 88.1 % below 10 mm. Close the gap by 5 mm and bring the ring hammer change forward.']}
        facts={[['Runs in spec, 10 days', `${okN} of ${RUNS.length}`, 'warn'], ['Runs below 90 % < 10 mm', String(RUNS.filter(r => r.lt10 < 90).length)], ['Runs above 1.5 % > 25 mm', String(RUNS.filter(r => r.gt25 > 1.5).length)]]} actions={['Close CR-02 gap 5 mm', 'Hammer change this week']} />
    </div>
    <div className="grid g2">
      <Card title="Runs in spec by day" sub="% of sieve runs · real data"><Chart data={RUN_DAYS} series={[{ key: 'v', name: 'In spec', type: 'bar' }]} unit="%" dec={0} height={210} barSize={22} refs={[{ y: 95, label: 'Target 95 %', color: p.bad }]} colorFn={d => (d.v < 60 ? p.bad : d.v < 80 ? '#e8a317' : undefined)} /></Card>
      <Card title="Coal above 25 mm, every run" sub="% · limit 1.5 %"><Chart data={over} x="t" time hours series={[{ key: 'v', name: 'Above 25 mm', type: 'bar' }]} unit="%" dec={1} height={210} barSize={3} refs={[{ y: 1.5, label: 'Limit 1.5 %', color: p.bad }]} colorFn={d => (d.v > 1.5 ? p.bad : undefined)} /></Card>
    </div>
    <Card title={`Sieve run ${fmtT(run.t)}`} sub="pick a run with contour images · bins by minimum Feret diameter" actions={<Tag c="line">VISION_01</Tag>}>
      <div className="ncv-runs" style={{ marginBottom: 12 }}>{withImg.map(r => <button key={r.iso} className={`${r.iso === sel ? 'on' : ''} ${r.ok ? '' : 'bad'}`} onClick={() => setSel(r.iso)}>{fmtT(r.t).slice(12, 17)} · {nf(r.lt10, 1)} %</button>)}</div>
      <div className="grid g2">
        <Rows data={SIEVE_BINS.map((b, i) => ({ name: b.replace('mm', ' mm'), v: run.b[i] }))} unit="%" dec={1} height={230} yWidth={90} colorFn={d => (/25-40|>40/.test(d.name) && d.v > 0.75 ? p.bad : undefined)} />
        <div><div className="ncv-runimgs">{imgs.slice(0, 6).map(u => <a key={u} href={u} target="_blank" rel="noreferrer" title="Open the full contour image"><img src={u} alt="Particle contours by size bin" loading="lazy" decoding="async" /></a>)}</div>
          <div className="ncv-note">{imgs.length} contour images in this run; 6 shown. Each particle is outlined in the colour of its size bin. Images are full camera frames (about 9 MB each) and open in a new tab.</div></div>
      </div>
    </Card>
  </div>;
}

/* scale a monthly series so the year adds up to the same total as the tiles (₹307 lakh downtime + ₹230 lakh belt rip = ₹5.37 crore) */
const fitSum = (rows, k, total) => { const sum = rows.reduce((s, r) => s + (r[k] || 0), 0) || 1; let left = total;
  return rows.map((r, i) => { const v = i === rows.length - 1 ? left : Math.round((r[k] * total) / sum); left -= v; return { ...r, [k]: v }; }); };
/* ---------------- SVG: belt route with the camera positions ---------------- */
const CAMPOS = [
  { a: 'CAM-LOB-01', set: 'lob', x: 160, y: 84, label: 'LOB · lumps', board: 'nc-lump-evidence' },
  { a: 'CAM-FOD-01', set: 'fod', x: 500, y: 84, label: 'FOD · objects', board: 'nc-fod-evidence' },
  { a: 'CAM-BH-01', set: 'cuts', x: 290, y: 262, label: 'Belt health', board: 'nc-belt-evidence' },
  { a: 'CAM-PC-C', set: 'lip', x: 810, y: 316, label: 'Pan lips', board: 'nc-pan-evidence' },
  { a: 'CAM-PC-W', set: 'wobble', x: 822, y: 470, label: 'Wheel wobble', board: 'nc-pan-evidence' },
  { a: 'CAM-PSD-01', set: null, x: 330, y: 470, label: 'Particle size', board: 'nc-particle-size' },
];
function Belt({ x1, y1, x2, y2, a, label, sub }) {
  const m = useMimic(); const st = m.assetState(a); const col = st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)';
  const len = Math.hypot(x2 - x1, y2 - y1); const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return <g onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
    <g transform={`translate(${x1} ${y1}) rotate(${ang})`}><Conveyor x={0} y={0} len={len} on />
      <rect x={-2} y={-9} width={len + 4} height={18} rx="9" style={{ fill: 'none', stroke: col, strokeWidth: st === 'good' ? 0 : 2 }} /></g>
    <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 16} textAnchor="middle" style={T(11, 700)}>{label}</text>
    {sub && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 26} textAnchor="middle" style={T(9.5, 400, MUT)}>{sub}</text>}
  </g>;
}
const Node = ({ x, y, w = 92, h = 46, label, sub, a }) => { const m = useMimic(); const st = a ? m.assetState(a) : 'good';
  return <g onClick={() => a && m.select(a)} style={{ cursor: a ? 'pointer' : 'default' }}><rect x={x} y={y} width={w} height={h} rx="6" style={{ fill: 'var(--m-eq-1)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--m-edge)', strokeWidth: st === 'good' ? 1.2 : 2 }} />
    <text x={x + w / 2} y={y + 19} textAnchor="middle" style={T(11, 700)}>{label}</text>{sub && <text x={x + w / 2} y={y + 34} textAnchor="middle" style={T(9, 400, MUT)}>{sub}</text>}</g>; };
function RouteMap({ c }) {
  const m = useMimic(); const app = useApp();
  return <g>
    <Title x={16} y={28}>Belt route · ore receipt, trunk to sinter, pan conveyor and coal crushing, with the six vision cameras</Title>
    <rect x={12} y={40} width={936} height={560} rx="10" className="m-zone" />
    <text x={26} y={62} className="m-zone-l">RAIGARH WORKS · RAW MATERIAL HANDLING (NOT TO SCALE)</text>
    <Node x={30} y={110} label="WT-01" sub="wagon tippler" a="WT-01" />
    <Belt x1={126} y1={133} x2={380} y2={133} a="BC-101" label="BC-101 · 420 m" sub="iron ore receipt · 1,350 t/h" />
    <Node x={384} y={110} w={74} label="JH-1" sub="junction" />
    <Belt x1={462} y1={133} x2={724} y2={133} a="BC-104" label="BC-104 · 610 m" sub="to the screen house" />
    <Node x={728} y={110} w={100} label="Screen house" sub="+10 / −10 mm" />
    <path d="M778 158 V214 H174 V290" style={{ fill: 'none', stroke: 'var(--m-pipe, #9aa3ad)', strokeWidth: 2, strokeDasharray: '6 4' }} />
    <text x={480} y={208} textAnchor="middle" style={T(9.5, 400, MUT)}>screened ore to the stockyard and reclaimer</text>
    <Node x={128} y={292} w={96} label="Stockyard" sub="reclaimer SR-2" />
    <Belt x1={228} y1={315} x2={700} y2={315} a="BC-210" label="BC-210 · trunk belt · 1,180 m" sub="EP-630 with staple joints, 3 joints" />
    <Node x={704} y={292} w={78} label="JH-4" sub="sinter bins" />
    <Node x={704} y={372} w={78} label="Sinter M/C" sub="strand 1" />
    <g onClick={() => m.select('PC-01')} style={{ cursor: 'pointer' }}>
      <rect x={790} y={352} width={146} height={86} rx="6" style={{ fill: 'var(--m-eq-1)', stroke: m.assetState('PC-01') === 'good' ? 'var(--m-edge)' : WARN, strokeWidth: 1.4 }} />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={798 + i * 15} y={372} width={13} height={14} rx="1.5" style={{ fill: i === 4 ? 'var(--m-edge)' : 'var(--m-eq-3)' }} />)}
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={804 + i * 15} cy={392} r={3.2} style={{ fill: 'var(--m-eq-3)', stroke: i === 4 ? WARN : 'none', strokeWidth: 2 }} />)}
      <text x={863} y={418} textAnchor="middle" style={T(11, 700)}>PC-01 pan conveyor</text><text x={863} y={431} textAnchor="middle" style={T(9, 400, MUT)}>120 pans · hot sinter</text></g>
    <Node x={30} y={500} label="Coal yard" sub="washery rejects + ROM" />
    <Node x={150} y={500} w={96} label="CR-02" sub="ring granulator" a="CR-02" />
    <Belt x1={250} y1={523} x2={700} y2={523} a="BC-305" label="BC-305 · 380 m" sub="crushed coal to the CPP bunkers" />
    <Node x={704} y={500} w={100} label="CPP bunkers" sub="CFBC boiler 2 × 60 MW" />
    {CAMPOS.map(k => { const st = m.assetState(k.a); const n = k.set ? ALL[k.set].length + (k.set === 'cuts' ? ALL.grooves.length + ALL.joints.length + ALL.thickness.length : k.set === 'lip' ? ALL.liplump.length : 0) : RUNS.length;
      return <g key={k.a}>
        <g onClick={() => m.select(k.a)} style={{ cursor: 'pointer' }}><circle cx={k.x} cy={k.y} r={15} style={{ fill: st === 'bad' ? 'var(--bad-soft)' : 'var(--bg)', stroke: st === 'bad' ? BAD : st === 'warn' ? WARN : 'var(--brand)', strokeWidth: 2 }} /><Camera x={k.x - 11} y={k.y - 5} /></g>
        <g role="button" onClick={() => app.nav(`artefactory/${c.demo.id}-mimic-${k.board}`)} style={{ cursor: 'pointer' }}>
          <text x={k.x + 20} y={k.y - 2} style={T(10, 700, st === 'bad' ? BAD : st === 'warn' ? WARN_T : 'var(--m-text)')}>{k.label}</text>
          <text x={k.x + 20} y={k.y + 11} style={T(9.5, 600, 'var(--brand)')}>{n} {k.set ? 'clips' : 'runs'} →</text></g></g>; })}
    <text x={26} y={590} style={T(9.5, 400, MUT)}>Click a belt or camera for its live values. Click “clips →” to open the real evidence of that camera.</text>

    <Tile x={960} y={40} w={150} h={62} label="Open alerts" value={(c.demo.events || []).filter(e => e.title).length} unit="" sub="2 belts, 1 pan line, coal" st="bad" />
    <Tile x={1118} y={40} w={150} h={62} label="Recorded detections" value={TOTAL} unit="" sub={`${VIDEOS} with a clip`} />
    <LiveTile a="CAM-BH-01" t="cuts" x={960} y={110} w={150} h={62} label="BC-210 open cuts" sub="normal 2" />
    <LiveTile a="CAM-LOB-01" t="lumps_h" x={1118} y={110} w={150} h={62} label="BC-101 big lumps / h" sub="alarm 10" />
    <LiveTile a="CAM-PC-W" t="wobble" x={960} y={180} w={150} h={62} label="PC-01 worst wobble" sub="limit 5°" />
    <LiveTile a="CAM-PSD-01" t="lt10" x={1118} y={180} w={150} h={62} label="Coal below 10 mm" sub="spec ≥ 90 %" />
    <Panel x={960} y={252} w={308} h={348} title="Cameras" sub="live count" />
    {[['CAM-LOB-01', 'lumps_h', 'Lump on belt · BC-101'], ['CAM-FOD-01', 'objects', 'Foreign objects · BC-104'], ['CAM-BH-01', 'cuts', 'Belt health · BC-210'], ['CAM-PC-C', 'lip_def', 'Pan lips · PC-01'], ['CAM-PC-W', 'wob_wheels', 'Wheel wobble · PC-01'], ['CAM-PSD-01', 'gt25', 'Coal size · BC-305']].map(([a, t, l], i) => { const st = m.assetState(a); const y = 290 + i * 50;
      return <g key={a} onClick={() => m.select(a)} style={{ cursor: 'pointer' }}>
        <circle cx={976} cy={y - 4} r={4.5} style={{ fill: st === 'bad' ? BAD : st === 'warn' ? WARN : GOOD }} />
        <text x={988} y={y} style={T(11, 650)}>{l}</text><text x={988} y={y + 14} style={{ ...T(9.5, 400, MUT), ...MONO }}>{a}</text>
        <TVal a={a} t={t} x={1256} y={y + 4} size={13} unit /></g>; })}
    <EventCard c={c} a="CAM-BH-01" x={12} y={612} w={1256} h={136} n={150} />
  </g>;
}
function BeltRoute({ c }) { return <Mimic c={c} w={1280} h={760} note="camera positions on the conveyor route; detections and clips come from the Faclon I/O Vision edge server"><RouteMap c={c} /></Mimic>; }

/* ---------------- SVG: BC-210 belt map ---------------- */
function BeltMapDraw({ c }) {
  const m = useMimic(); const L = 1180; const X0 = 60, W = 1150; const px = p => X0 + (p / L) * W;
  const cuts = CUTS.map((x, i) => ({ ...x, i })), gr = GROOVES;
  const day = t => fmtDay(Date.parse(t));
  const june3 = cuts.filter(x => x.t.startsWith('2026-06-03'));
  return <g>
    <Title x={16} y={28}>BC-210 belt map · cuts, grooves and staple joints along 1,180 m, from the underside camera</Title>
    <Panel x={12} y={40} w={1256} h={250} title="Belt top cover, unrolled · position from joint 1 (m)" sub={`${cuts.length} cuts · ${gr.length} grooves · 3 staple joints`} />
    <rect x={X0} y={86} width={W} height={120} rx="4" style={{ fill: 'var(--m-eq-1)', stroke: 'var(--m-edge)' }} />
    {[0, 1, 2].map(j => { const x = px([0, 395, 790][j] + 2); const weak = Math.max(0, ...JOINTS.filter(q => q.joint === j + 1).map(q => q.weak));
      return <g key={j}><rect x={x - 3} y={86} width={6} height={120} style={{ fill: weak >= 4 ? BAD : weak >= 2 ? WARN : 'var(--m-eq-3)' }} />
        <text x={x + 6} y={222} style={T(10, 700, weak >= 4 ? BAD : 'var(--m-text)')}>J{j + 1} · {weak} loose</text></g>; })}
    <line x1={X0} x2={X0 + W} y1={86 + 120 * 0.32} y2={86 + 120 * 0.32} style={{ stroke: BAD, strokeDasharray: '5 4', strokeWidth: 1.2 }} />
    <text x={X0 + W - 4} y={86 + 120 * 0.32 - 5} textAnchor="end" style={T(9.5, 600, BAD)}>cut track 0.17 m from the left staple row</text>
    {gr.map((x, i) => <rect key={'g' + i} x={px(x.pos) - 2} y={86 + 120 * (0.45 + 0.4 * R('gy' + i))} width={Math.max(4, cm2(x.area) / 4)} height={5} rx="2" style={{ fill: 'var(--m-muted)' }} />)}
    {cuts.map(x => { const big = cm2(x.area) >= 45; const on3 = x.t.startsWith('2026-06-03');
      return <g key={'c' + x.i}><path d={`M${px(x.pos) - 7} ${86 + 120 * (on3 ? 0.32 : 0.2 + 0.6 * R('cy' + x.i)) + 4} l14 -8`} style={{ stroke: big ? BAD : WARN, strokeWidth: big ? 3 : 2, strokeLinecap: 'round' }} /></g>; })}
    {[0, 200, 400, 600, 800, 1000, 1180].map(p => <text key={p} x={px(p)} y={242} textAnchor="middle" style={{ ...T(9.5, 400, MUT), ...NUM }}>{p}</text>)}
    <g transform="translate(60 262)"><path d="M0 4 l14 -8" style={{ stroke: BAD, strokeWidth: 3 }} /><text x={20} y={4} style={T(10, 400, MUT)}>cut ≥ 45 cm² (stop rule)</text>
      <path d="M170 4 l14 -8" style={{ stroke: WARN, strokeWidth: 2 }} /><text x={190} y={4} style={T(10, 400, MUT)}>cut below 45 cm²</text>
      <rect x={320} y={-4} width={16} height={5} rx="2" style={{ fill: 'var(--m-muted)' }} /><text x={342} y={4} style={T(10, 400, MUT)}>groove</text>
      <rect x={410} y={-8} width={6} height={14} style={{ fill: BAD }} /><text x={422} y={4} style={T(10, 400, MUT)}>staple joint, colour = loose staples</text></g>

    <Panel x={12} y={302} w={620} h={300} title="Cuts on 3 June · same track" sub="real detections, IST" />
    <text x={26} y={342} style={T(9.5, 700, MUT)}>TIME</text><text x={110} y={342} style={T(9.5, 700, MUT)}>AREA</text><text x={190} y={342} style={T(9.5, 700, MUT)}>POSITION</text><text x={290} y={342} style={T(9.5, 700, MUT)}>CONF.</text>
    {june3.sort((a, b) => a.t.localeCompare(b.t)).map((x, i) => { const y = 364 + i * 26; const big = cm2(x.area) >= 45;
      return <g key={x.t}><text x={26} y={y} style={{ ...T(11.5, 650), ...NUM }}>{x.t.slice(11, 19)}</text><text x={110} y={y} style={{ ...T(11.5, 650, big ? BAD : 'var(--m-text)'), ...NUM }}>{cm2(x.area)} cm²</text>
        <text x={190} y={y} style={{ ...T(11.5), ...NUM }}>{x.pos} m</text><text x={290} y={y} style={{ ...T(11.5), ...NUM }}>{nf(x.conf, 2)}</text>
        <rect x={350} y={y - 9} width={Math.min(260, cm2(x.area) * 3.4)} height={10} rx="2" style={{ fill: big ? BAD : 'var(--brand)' }} /></g>; })}
    <text x={26} y={592} style={T(9.5, 400, MUT)}>All cuts lie on one track: a fixed object, not material impact. Open the belt evidence board to play each clip.</text>

    <Panel x={644} y={302} w={624} h={300} title="Belt health camera · live" sub="CAM-BH-01" />
    <LiveTile a="CAM-BH-01" t="cuts" x={656} y={330} w={146} h={62} label="Open cuts" sub="normal 2" />
    <LiveTile a="CAM-BH-01" t="cut_area" x={810} y={330} w={146} h={62} label="Largest cut" sub="stop at 45" />
    <LiveTile a="CAM-BH-01" t="joint_weak" x={964} y={330} w={146} h={62} label="Loose staples" sub="change at 4" />
    <LiveTile a="CAM-BH-01" t="thick" x={1118} y={330} w={138} h={62} label="Min thickness" sub="change 11.5 mm" />
    <text x={656} y={414} style={T(10, 700, MUT)}>OPEN CUTS · 48 H</text>
    <MiniTrend a="CAM-BH-01" t="cuts" x={656} y={420} w={290} h={56} />
    <text x={964} y={414} style={T(10, 700, MUT)}>BC-210 TAKE-UP TENSION · 48 H</text>
    <MiniTrend a="BC-210" t="tension" x={964} y={420} w={290} h={56} />
    {[['Cuts recorded in June', `${cuts.length} (${june3.length} on 3 June)`], ['Grooves recorded', `${gr.length}, largest ${Math.max(...gr.map(x => cm2(x.area)))} cm²`], ['Joint alerts June–August', `${JOINTS.length}, worst J2 with 4 loose staples`]].map(([k, v], i) =>
      <g key={k}><text x={656} y={506 + i * 30} style={T(10, 400, MUT)}>{k}</text><text x={1256} y={506 + i * 30} textAnchor="end" style={T(11.5, 650)}>{v}</text></g>)}
    <EventCard c={c} a="CAM-BH-01" x={12} y={614} w={1256} h={134} n={150} />
  </g>;
}
function BeltMap({ c }) { return <Mimic c={c} w={1280} h={760} note="positions from the joint counter; cut and groove areas from the camera model"><BeltMapDraw c={c} /></Mimic>; }

/* ---------------- SVG: PC-01 pan conveyor ---------------- */
function PanDraw({ c }) {
  const m = useMimic(); const live = m.read('CAM-PC-W', 'wobble').v ?? 4.5;
  const lipSet = new Set(LIP.map(x => x.tray)); const lumpSet = new Set(LIPLUMP.map(x => x.tray));
  const wob = {}; WOBBLE.forEach(x => { wob[x.tray] = Math.max(wob[x.tray] || 0, x.tray === 81 ? live : x.deg); });
  const N = 120, PER = 30, CW = 39.2, X0 = 40;
  return <g>
    <Title x={16} y={28}>PC-01 pan conveyor · 120 pans with lip defects, lumps in lips and wheel wobble from the two cameras</Title>
    <Panel x={12} y={40} w={1256} h={404} title="Pans 1–120 · carrying side, four rows of 30" sub="centre camera: lip · wheel camera: wobble per wheel" />
    {Array.from({ length: N }, (_, k) => { const n = k + 1; const row = Math.floor(k / PER), col = k % PER; const x = X0 + col * CW, y = 74 + row * 90;
      const lip = lipSet.has(n), lump = lumpSet.has(n), w = wob[n] || 0; const wst = w >= 5 ? 'bad' : w >= 3.5 ? 'warn' : w ? 'watch' : 'none';
      return <g key={n} onClick={() => m.select(lip || lump ? 'CAM-PC-C' : 'CAM-PC-W')} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={CW - 4} height={44} rx="3" style={{ fill: 'var(--m-eq-1)', stroke: lip ? WARN : 'var(--m-edge)', strokeWidth: lip ? 2 : 1 }} />
        <rect x={x} y={y} width={CW - 4} height={6} style={{ fill: lip ? WARN : 'var(--m-eq-3)' }} />
        {lump && <circle cx={x + (CW - 4) / 2} cy={y + 3} r={4.2} style={{ fill: BAD }} />}
        <text x={x + (CW - 4) / 2} y={y + 30} textAnchor="middle" style={{ ...T(10, lip || lump || w ? 700 : 400, lip || lump || w ? 'var(--m-text)' : MUT), ...NUM }}>{n}</text>
        {[0, 1].map(s => <circle key={s} cx={x + 8 + s * (CW - 20)} cy={y + 54} r={5} style={{ fill: 'var(--m-eq-3)', stroke: wst === 'bad' ? BAD : wst === 'warn' ? WARN : wst === 'watch' ? 'var(--brand)' : 'none', strokeWidth: 2.2 }} />)}
        {w > 0 && <text x={x + (CW - 4) / 2} y={y + 74} textAnchor="middle" style={{ ...T(9, 650, wst === 'warn' || wst === 'bad' ? WARN_T : 'var(--brand)'), ...NUM }}>{nf(w, 1)}°</text>}
      </g>; })}
    <g transform="translate(40 432)"><rect x={0} y={-8} width={14} height={8} style={{ fill: WARN }} /><text x={20} y={0} style={T(10, 400, MUT)}>lip defect</text>
      <circle cx={110} cy={-4} r={4.2} style={{ fill: BAD }} /><text x={120} y={0} style={T(10, 400, MUT)}>sinter lump in lip</text>
      <circle cx={250} cy={-4} r={5} style={{ fill: 'none', stroke: WARN, strokeWidth: 2.2 }} /><text x={260} y={0} style={T(10, 400, MUT)}>wheel wobble ≥ 3.5°</text>
      <circle cx={400} cy={-4} r={5} style={{ fill: 'none', stroke: 'var(--brand)', strokeWidth: 2.2 }} /><text x={410} y={0} style={T(10, 400, MUT)}>wobble seen, below 3.5°</text>
      <text x={1216} y={0} textAnchor="end" style={T(9.5, 400, MUT)}>pan numbers and angles from the real detections · click a pan for the camera values</text></g>
    <Panel x={12} y={456} w={380} h={150} title="Wheel camera · live" sub="CAM-PC-W" />
    <LiveTile a="CAM-PC-W" t="wobble" x={24} y={482} w={170} h={62} label="Worst wobble" sub="pan 81, disk 448" />
    <LiveTile a="CAM-PC-W" t="wob_wheels" x={202} y={482} w={178} h={62} label="Wheels above 3°" sub="watch list" />
    <MiniTrend a="CAM-PC-W" t="wobble" x={24} y={552} w={356} h={44} />
    <Panel x={404} y={456} w={420} h={150} title="Centre camera · live" sub="CAM-PC-C" />
    <LiveTile a="CAM-PC-C" t="lip_def" x={416} y={482} w={128} h={62} label="Lip defects" sub="pans" />
    <LiveTile a="CAM-PC-C" t="lip_lump" x={552} y={482} w={128} h={62} label="Lumps in lips" sub="pans" />
    <LiveTile a="CAM-PC-C" t="spill" x={688} y={482} w={124} h={62} label="Spillage" sub="normal 6 t/day" />
    <MiniTrend a="CAM-PC-C" t="spill" x={416} y={552} w={396} h={44} />
    <Panel x={836} y={456} w={432} h={150} title="Pan conveyor drive" sub="PC-01" />
    {[['speed', 'Pan speed'], ['current', 'Drive current'], ['temp', 'Sinter on pans'], ['gbx_vib', 'Gearbox vibration']].map(([t, l], i) =>
      <g key={t}><text x={850} y={492 + i * 27} style={T(10.5, 400, MUT)}>{l}</text><TVal a="PC-01" t={t} x={1254} y={492 + i * 27} size={12} unit /></g>)}
    <EventCard c={c} a="CAM-PC-W" x={12} y={618} w={1256} h={130} n={150} />
  </g>;
}
function PanConveyor({ c }) { return <Mimic c={c} w={1280} h={760} note="two cameras over the carrying side; each detection keeps the pan and disk number"><PanDraw c={c} /></Mimic>; }

/* ---------------- flow: ore receipt and coal crushing ---------------- */
const OreCoalFlow = makeFlow({ title: 'Ore receipt and coal crushing · tippler to screen house, crusher to the CPP bunkers', note: 'PLC values over OPC UA; detections from the vision edge server',
  zones: [
    { label: 'IRON ORE RECEIPT · TIPPLER → BC-101 → JH-1 → BC-104', x: 12, y: 44, w: 916, h: 300, units: [{ a: 'WT-01', kind: 'box', label: 'Wagon tippler', vals: [['tips', 'Tips / h'], ['power', 'Power']] },
      { a: 'BC-101', kind: 'conveyor', label: 'BC-101', vals: [['load', 'Load'], ['speed', 'Speed']] }, { a: 'CAM-LOB-01', kind: 'box', label: 'Lump camera', vals: [['lumps_h', 'Lumps / h'], ['max_area', 'Largest']] },
      { a: 'BC-104', kind: 'conveyor', label: 'BC-104', vals: [['load', 'Load'], ['tension', 'Tension']] }, { a: 'CAM-FOD-01', kind: 'box', label: 'FOD camera', vals: [['objects', 'Objects'], ['metal', 'Metal']] }] },
    { label: 'COAL CRUSHING · CR-02 → BC-305 → CPP BUNKERS', x: 12, y: 356, w: 916, h: 300, units: [{ a: 'CR-02', kind: 'mill', label: 'Crusher CR-02', vals: [['rate', 'Rate'], ['power', 'Power'], ['hammer_h', 'Hammer hours']] },
      { a: 'BC-305', kind: 'conveyor', label: 'BC-305', vals: [['load', 'Load'], ['current', 'Current']] }, { a: 'CAM-PSD-01', kind: 'box', label: 'Size camera', vals: [['lt10', '< 10 mm'], ['gt25', '> 25 mm']] }] }],
  side: { title: 'Receipt and coal', tiles: [['CAM-LOB-01', 'lumps_h', 'Big lumps / h', 'alarm 10'], ['CAM-FOD-01', 'objects', 'Foreign objects', 'this shift'], ['CAM-PSD-01', 'lt10', 'Coal below 10 mm', 'spec 90 %'], ['CR-02', 'hammer_h', 'Hammer hours', 'change 1,500']], event: 'CAM-LOB-01', eventH: 250,
    notes: ['The lump and object cameras stop a problem at JH-1 before it blocks the chute or rips BC-104.'] } });

/* ---------------- analytic boards ---------------- */
const byMonth = list => { const m = {}; list.filter(x => x.t).forEach(x => { const d = ist(x.t); const k = `${MON[d.getUTCMonth()]}`; m[k] = (m[k] || 0) + 1; }); return m; };
const MONTHS6 = ['Jun', 'Jul', 'Aug', 'Sep'];
const SHIFT = sets => ['A', 'B', 'C'].map(s => ({ name: `Shift ${s}`, ...Object.fromEntries(sets.map(k => [k, ALL[k].filter(x => x.t && shiftOf(x.t) === s).length])) }));
const boards = makeBoards({
  'nc-belt-health': now => {
    const bm = k => byMonth(ALL[k]);
    return {
      tiles: [{ label: 'Belt detections', value: String(ALL.cuts.length + ALL.grooves.length + ALL.joints.length + ALL.thickness.length), unit: '', sub: 'BC-210 · real evidence' }, { label: 'Cuts on one track', value: '7', unit: 'in 11 h', sub: '3 June 13:08–23:34', st: 'bad' }, { label: 'Worst staple joint', value: '4', unit: 'loose', sub: 'J2 · change at 4', st: 'warn' }, { label: 'Min thickness', value: nf(Math.min(...THICKNESS.map(x => x.mm)), 2), unit: 'mm', sub: 'new 15 mm · change 11.5' }, { label: 'Belt life left', value: '19', unit: 'months', sub: 'at 0.12 mm wear a month' }],
      main: { title: 'Belt detections by month', sub: 'count · real detections of CAM-BH-01', legend: [['Cuts', 'bad'], ['Grooves', 'base'], ['Staple joints', 'main']], kind: 'chart', data: MONTHS6.map(mn => ({ name: mn, c: bm('cuts')[mn] || 0, g: bm('grooves')[mn] || 0, j: bm('joints')[mn] || 0 })), unit: 'detections', dec: 0, series: [{ key: 'c', name: 'Cuts', color: 'bad', stack: 's' }, { key: 'g', name: 'Grooves', color: 'base', stack: 's' }, { key: 'j', name: 'Staple joints', stack: 's' }] },
      finding: { agent: 'Belt Vision Agent', lines: ['June had 19 cuts and 12 grooves, 7 of the cuts on one track on 3 June. After the JH-4 skirt clamp was found and fixed, July and August had none.', 'Joint alerts moved to July: J2 has 4 loose staples. Change J2 staples in the next shutdown and keep the cut stop rule at 45 cm².'], facts: [['Cuts after the skirt fix', '0 in Jul–Aug'], ['Joint J2', '4 staples loose', 'warn'], ['Thickness, lowest frame', `${nf(Math.min(...THICKNESS.map(x => x.mm)), 2)} mm`]], actions: ['Change J2 staples', 'Keep skirt clamp check'] },
      rows: [[
        { title: 'Cut area per detection', sub: 'cm² · June, time order · stop rule 45', kind: 'chart', data: ALL.cuts.slice().reverse().map(x => ({ name: fmtDay(x.t), v: cm2(CUTS[x.i].area), st: cm2(CUTS[x.i].area) >= 45 ? 'bad' : undefined })), colorBy: true, unit: 'cm²', dec: 0, refs: [{ y: 45, label: 'Stop 45', color: 'bad' }], angle: -40, barSize: 12 },
        { title: 'Belt thickness by frame', sub: 'mm · change at 11.5', kind: 'chart', data: THICKNESS.map(x => ({ name: `fr ${x.frame}`, v: x.mm })), unit: 'mm', dec: 2, yDomain: [11, 15], refs: [{ y: 11.5, label: 'Change 11.5', color: 'bad' }] },
        { title: 'Detections by hour of day', sub: 'IST · all belt detections', kind: 'chart', data: perHour([...ALL.cuts, ...ALL.grooves, ...ALL.joints]), unit: 'detections', dec: 0, barSize: 8 }]],
    };
  },
  'nc-events-shift': now => ({
    tiles: [{ label: 'Detections with a time', value: String(FEED.length), unit: '', sub: 'June to September 2026' }, { label: 'Shift A (06–14)', value: String(FEED.filter(x => shiftOf(x.t) === 'A').length), unit: '', sub: 'day' }, { label: 'Shift B (14–22)', value: String(FEED.filter(x => shiftOf(x.t) === 'B').length), unit: '', sub: 'evening' }, { label: 'Shift C (22–06)', value: String(FEED.filter(x => shiftOf(x.t) === 'C').length), unit: '', sub: 'night · fewest people on the belt', st: 'warn' }, { label: 'Night share', value: nf((FEED.filter(x => shiftOf(x.t) === 'C').length / FEED.length) * 100, 0), unit: '%', sub: 'found by camera, not by patrol' }],
    main: { title: 'Detections per shift by use case', sub: 'count · real evidence', legend: [['Belt', 'main'], ['Pan conveyor', 'soft'], ['Ore flow', 'base']], kind: 'chart', data: ['A', 'B', 'C'].map(s => { const f = k => ALL[k].filter(x => x.t && shiftOf(x.t) === s).length; return { name: `Shift ${s}`, b: f('cuts') + f('grooves') + f('joints'), p: f('lip') + f('liplump') + f('wobble'), o: f('lob') + f('fod') }; }), unit: 'detections', dec: 0, series: [{ key: 'b', name: 'Belt', stack: 's' }, { key: 'p', name: 'Pan conveyor', color: 'soft', stack: 's' }, { key: 'o', name: 'Ore flow', color: 'base', stack: 's' }] },
    finding: { agent: 'Shift Report Agent', lines: [`Shift C found ${FEED.filter(x => shiftOf(x.t) === 'C').length} of ${FEED.length} detections, when the patrol is one person for 4 km of belt. Before the cameras, night defects were found at the morning walk.`, 'Keep the night shift alert to the control room and the stop rule on the camera; send the clip with every alert.'], facts: [['Night detections', String(FEED.filter(x => shiftOf(x.t) === 'C').length)], ['Detection to action', '1.4 h · was 11 h'], ['False alarms', '4.1 %']], actions: ['Send shift report', 'Night alert to control room'] },
    rows: [[
      { title: 'Detections by hour of day', sub: 'IST · all use cases', kind: 'chart', data: perHour(FEED), unit: 'detections', dec: 0, barSize: 10 },
      { title: 'Detections by use case', sub: 'count · real evidence', kind: 'rows', data: Object.keys(SETS).map(k => ({ name: SETS[k].label, v: ALL[k].length })).sort((a, b) => b.v - a.v), unit: 'detections' }]],
  }),
  'nc-value': now => ({
    tiles: [{ label: 'Downtime avoided', value: '64', unit: 'h this year', sub: 'belt and pan conveyor' }, { label: 'Value of downtime avoided', value: '₹3.07', unit: 'crore', sub: '64 h × ₹4.8 lakh' }, { label: 'Belt rips avoided', value: '1', unit: 'BC-210', sub: '₹2.3 crore belt not bought' }, { label: 'Chute blocks avoided', value: '6', unit: '', sub: 'JH-1 · 15 h' }, { label: 'Payback', value: '5', unit: 'months', sub: 'six cameras and edge server ₹1.9 crore' }],
    main: { title: 'Value from the cameras by month', sub: '₹ lakh · downtime avoided and repairs saved', legend: [['Downtime avoided', 'main'], ['Repairs and spares saved', 'soft']], kind: 'chart', data: fitSum(fitSum(months(now, { d: { base: 28, drift: 14, noise: 4, dec: 0 }, r: { base: 9, drift: 5, noise: 2, dec: 0 } }, 'ncv'), 'd', 307), 'r', 230), unit: '₹ lakh', dec: 0, series: [{ key: 'd', name: 'Downtime avoided', stack: 's' }, { key: 'r', name: 'Repairs and spares saved', color: 'soft', stack: 's' }] },
    finding: { agent: 'Conveyor Value Agent', lines: ['The cameras saved 64 hours of conveying this year at ₹4.8 lakh an hour of sinter feed: ₹3.07 crore. The BC-210 cuts found on 3 June avoided a rip that needs a new 2,400 m belt.', 'Basis: 1,600 t/h of sinter feed × ₹300 per tonne contribution; belt price ₹9,500 per metre.'], facts: [['Total this year', '₹5.37 crore', 'good'], ['Cost of the system', '₹1.9 crore'], ['Payback', '5 months']], actions: ['Send value report to CFO'] },
    rows: [[
      { title: 'Hours avoided by use case', sub: 'h · this year', kind: 'rows', data: cats(['Belt cuts and joints', 'Chute blocks (lumps)', 'Foreign objects', 'Pan wheels and lips', 'Coal size'], [26, 15, 11, 9, 3]), unit: 'h' },
      { title: 'Belt and pan downtime', sub: 'h/month · before and after the cameras', kind: 'chart', data: months(now, { v: { base: 41, drift: -23, noise: 2, dec: 0 } }, 'ncd'), unit: 'h', dec: 0, refs: [{ y: 12, label: 'Target 12', color: 'bad' }] },
      { title: 'Value by use case', sub: '₹ lakh · this year', kind: 'rows', data: cats(['Belt rip avoided', 'Belt cuts and joints', 'Chute blocks', 'Foreign objects', 'Pan conveyor', 'Coal size'], [230, 125, 72, 53, 43, 14]), unit: '₹ lakh' }]],
  }),
  'nc-model-quality': now => ({
    tiles: [{ label: 'Detections checked by crew', value: '412', unit: '', sub: 'last 90 days, all cameras' }, { label: 'Confirmed', value: '95.9', unit: '%', sub: 'false alarms 4.1 %' }, { label: 'Mean confidence', value: nf(FEED.reduce((s, x) => s + (x.conf || 0), 0) / FEED.length, 2), unit: '', sub: 'real detections with a score' }, { label: 'Frame to alert', value: '1.8', unit: 's', sub: 'edge GPU · 25 fps' }, { label: 'Camera uptime', value: '99.2', unit: '%', sub: 'lens cleaned weekly' }],
    main: { title: 'False alarm rate by month', sub: '% of alerts the crew rejected', kind: 'chart', data: months(now, { v: { base: 12, drift: -8, noise: 0.6, dec: 1 } }, 'far'), unit: '%', dec: 1, refs: [{ y: 3, label: 'Target 3 %', color: 'bad' }] },
    finding: { agent: 'Belt Vision Agent', lines: ['False alarms fell from 12 % to 4.1 % as rejected clips went back to the model team. Most false alarms now are wet patches on the belt read as grooves.', 'Retrain the groove model with the monsoon clips and keep the line light clean.'], facts: [['Groove false alarms', '9 %', 'warn'], ['Cut false alarms', '2 %'], ['Wobble false alarms', '3 %']], actions: ['Send clips for retraining'] },
    rows: [[
      { title: 'Confidence of real detections', sub: 'mean score by use case', kind: 'rows', data: Object.keys(SETS).filter(k => ALL[k].some(x => x.conf != null)).map(k => ({ name: SETS[k].label, v: Math.round((ALL[k].reduce((s, x) => s + x.conf, 0) / ALL[k].length) * 100) / 100 })), unit: '', dec: 2 },
      { title: 'False alarms by use case', sub: '% · last 90 days', kind: 'rows', data: cats(['Belt grooves', 'Lumps in lips', 'Big lumps', 'Wheel wobble', 'Pan lip defects', 'Belt cuts', 'Foreign objects'], [9, 6, 4, 3, 3, 2, 1]).map(d => ({ ...d, st: d.v > 5 ? 'warn' : undefined })), colorBy: true, unit: '%' },
      { title: 'Frame to alert time', sub: 's · by camera', kind: 'chart', data: cats(['LOB', 'FOD', 'BH', 'PC-C', 'PC-W', 'PSD'], [1.2, 1.3, 2.1, 2.6, 1.9, 4.8]), unit: 's', dec: 1 }]],
  }),
  'nc-ore-flow': now => ({
    tiles: [{ label: 'Chute blocks at JH-1', value: '3', unit: '/ month', sub: 'was 9 · target 1' }, { label: 'Big lumps now', value: '14', unit: '/ h', sub: 'rake 4417 · alarm 10', st: 'bad' }, { label: 'Foreign objects', value: '5', unit: 'in 86 min', sub: 'BC-104 · 1 metal', st: 'bad' }, { label: 'Hours lost per block', value: '2.5', unit: 'h', sub: '₹12 lakh each' }, { label: 'Ore received', value: '18,600', unit: 't/day', sub: '7 rakes' }],
    main: { title: 'Big lumps per hour on BC-101', sub: '48 h · alarm 10', kind: 'trend', data: Array.from({ length: 48 }, (_, i) => ({ t: now - (47 - i) * HOUR, v: i < 44 ? Math.round(2 + 3 * R('lb' + i)) : [7, 11, 13, 14][i - 44] })), unit: 'lumps', dec: 0, refs: [{ y: 10, label: 'Alarm 10', color: 'bad' }] },
    finding: { agent: 'Ore Flow Agent', lines: ['Rake 4417 from Bacheli brings 14 big lumps an hour; the largest face on the camera is 289 cm². Lumps above 250 cm² caused 7 of the 9 JH-1 blocks in the base year.', 'Slow the tippler to 18 tips an hour for this rake. Five foreign objects on BC-104 came from the same rake and a torn tippler liner.'], facts: [['Tippler rate', '22 → 18 tips / h'], ['Lumps above 250 cm²', '4 clips', 'bad'], ['Objects not magnetic', '4 of 5']], actions: ['Tippler to 18 tips / h', 'Change liner B'] },
    rows: [[
      { title: 'Big lumps by rake', sub: 'per hour · last 12 rakes', kind: 'chart', data: cats(['4406', '4407', '4408', '4409', '4410', '4411', '4412', '4413', '4414', '4415', '4416', '4417'], [3, 2, 4, 3, 2, 5, 3, 2, 4, 3, 3, 14]).map(d => ({ ...d, st: d.v > 10 ? 'bad' : undefined })), colorBy: true, unit: 'lumps / h', dec: 0, refs: [{ y: 10, label: 'Alarm 10', color: 'bad' }] },
      { title: 'Chute blocks by month', sub: 'JH-1', kind: 'chart', data: months(now, { v: { base: 9, drift: -6, noise: 0.8, dec: 0 } }, 'chb'), unit: 'blocks', dec: 0 },
      { title: 'Foreign objects by class', sub: 'this year', kind: 'rows', data: cats(['Timber and dunnage', 'Tramp steel', 'Waste rock slabs', 'Rubber and liner', 'Plastic'], [41, 18, 14, 11, 6]), unit: 'objects' }]],
  }),
});


/* ---------------- video wall: one tile per camera stream, playing its real clips in turn ---------------- */
const WALL_STREAMS = [['lob', 'Ore receipt'], ['fod', 'Ore receipt'], ['cuts', 'BC-210 belt'], ['grooves', 'BC-210 belt'], ['joints', 'BC-210 belt'], ['wobble', 'PC-01 pans'], ['lip', 'PC-01 pans'], ['liplump', 'PC-01 pans']];
const WALL_CAMS = WALL_STREAMS.map(([k, group]) => ({
  key: k, id: SETS[k].cam[0], name: `${SETS[k].short} · ${SETS[k].cam[1]}`, group,
  clips: ALL[k].filter(x => x.vid).slice(0, 8).map(x => ({ vid: x.vid, img: x.img, sev: x.st, label: x.title, when: x.t ? `${fmtDay(x.t)} ${p2(ist(x.t).getUTCHours())}:${p2(ist(x.t).getUTCMinutes())}` : '' })),
})).filter(c => c.clips.length);
function Wall() {
  return <VideoWall title="Video wall · all conveyor cameras" sub={`${WALL_CAMS.length} camera streams · each tile plays its newest real detection clips in turn`}
    cams={WALL_CAMS} groups={[...new Set(WALL_CAMS.map(c => c.group))]}
    legend={[['Act now', 'bad'], ['Plan', 'warn'], ['Watch', 'good']]}
    note="Real clips from the Faclon I/O Vision edge server. The belt-thickness model keeps frames only, so it is not on the wall. Site and camera names are demo data." />;
}

export default {
  'nc-video-wall': Wall,
  'nc-route': BeltRoute, 'nc-trunk-belt': BeltMap, 'nc-pan-conveyor': PanConveyor, 'nc-ore-coal-flow': OreCoalFlow,
  'nc-lump-evidence': LumpEvidence, 'nc-fod-evidence': FodEvidence, 'nc-belt-evidence': BeltEvidence, 'nc-pan-evidence': PanEvidence,
  'nc-event-feed': EventFeed, 'nc-particle-size': ParticleSize, ...boards,
};
