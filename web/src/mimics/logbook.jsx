/* Screens for the digital logbook demo. Default export: { '<mimic id>': Component({ c }) }.
   These are app boards (status matrix, Kanban, charts, tables), not process drawings. */
import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Check, CheckCircle2, CircleDot, ClipboardList, Clock, Hourglass, Minus, PenLine, Send, ShieldAlert, Sparkles, UserCheck, UserCog, X, XCircle } from 'lucide-react';
import { useApp } from '../App.jsx';
import { Card, Seg, Tag, Toggle } from '../components/ui.jsx';
import { AREAS, REGISTERS, shiftChoices, todayBoard, STAGES, WF_TYPES, WORKFLOWS, ROLES, SUPERVISOR } from '../shared/analytics/logbook.js';
import { Css, Tile, Chips, nf, hm, age } from './logbook-ui.jsx';
import boards from './logbook-analytics.jsx';

const FORM = id => `artefactory/logbook-form-${id}`;
const ST = {
  done: { label: 'Done on time', icon: Check }, late: { label: 'Late', icon: Clock }, missed: { label: 'Missed', icon: X },
  due: { label: 'Due now', icon: PenLine }, approval: { label: 'Needs approval', icon: UserCheck }, upcoming: { label: 'Later this shift', icon: Minus },
};
const Cell = ({ s, ool, sel, onClick, title }) => { const I = ST[s].icon; return <button className={`lb-c ${s} ${sel ? 'sel' : ''}`} onClick={onClick} title={title} aria-label={title}><I />{ool && <span className="ool" />}</button>; };

/* =====================================================================
   Logbook today
   ===================================================================== */
function LogbookToday({ c }) {
  const app = useApp(); const now = c.db.now;
  const choices = useMemo(() => shiftChoices(now), [now]);
  const [sk, setSk] = useState('0'); const [area, setArea] = useState('all'); const [reg, setReg] = useState('all'); const [only, setOnly] = useState(null); const [sel, setSel] = useState(null);
  const board = useMemo(() => todayBoard(now, sk, c.db), [now, sk, c.db]);
  const sh = board.shift;
  const rows = board.rows.filter(r => (area === 'all' || r.area === area) && (reg === 'all' || r.reg === reg));
  const cells = rows.flatMap(r => r.cells), n = s => cells.filter(x => x.status === s).length;
  const past = cells.filter(x => x.status !== 'upcoming' && x.status !== 'due').length, onTime = n('done') + n('approval');
  const ool = cells.filter(x => x.ool).length;
  const hit = r => !only || r.cells.some(x => (only === 'ool' ? x.ool : x.status === only));
  const nowSlot = sh.current ? board.slots.findIndex(t => now >= t && now < t + 3600e3) : -1;
  const pickRow = sel && rows.find(r => r.id === sel.row); const pick = pickRow && pickRow.cells.find(x => x.i === sel.i);
  const regOf = id => REGISTERS.find(r => r.id === id);
  const tile = (key, props) => <Tile {...props} on={only === key} onClick={() => setOnly(only === key ? null : key)} />;
  return <div className="lb"><Css />
    <div className="lb-bar">
      <Seg value={sk} onChange={k => { setSk(k); setSel(null); }} options={choices.map(s => ({ id: s.key, label: s.label }))} />
      <span className="lbl">{sh.long} · shift supervisor {SUPERVISOR[sh.id]}</span>
      <span className="grow" />
      <Chips label="Register" value={reg} onChange={setReg} options={[{ id: 'all', label: 'All registers' }, ...REGISTERS.map(r => ({ id: r.id, label: r.name }))]} />
    </div>
    <div className="lb-bar"><span className="lbl">Area</span><Chips label="Area" value={area} onChange={setArea} options={[{ id: 'all', label: 'All areas' }, ...AREAS.map(a => ({ id: a, label: a }))]} /></div>

    <div className="lb-tiles">
      <Tile icon={ClipboardList} label="Entries due" value={cells.length} sub={`${rows.length} logsheets, checklists and records`} />
      {tile('done', { icon: CheckCircle2, kind: 'good', label: 'Done on time', value: past ? Math.round((onTime / past) * 100) : 100, unit: '%', sub: `${onTime} of ${past} entries so far` })}
      {tile('late', { icon: Clock, kind: 'warn', label: 'Late', value: n('late'), sub: 'Entered after the grace time' })}
      {tile('missed', { icon: XCircle, kind: n('missed') ? 'bad' : '', label: 'Missed', value: n('missed'), sub: 'Escalated to the supervisor' })}
      {tile('due', { icon: PenLine, kind: 'info', label: 'Due now', value: n('due'), sub: sh.current ? `${n('upcoming')} more later this shift` : 'Shift is over' })}
      {tile('approval', { icon: UserCheck, kind: 'info', label: 'Needs approval', value: n('approval'), sub: 'Supervisor or QA sign-off' })}
      {tile('ool', { icon: AlertTriangle, kind: ool ? 'bad' : '', label: 'Out of limit', value: ool, sub: 'Or Not OK. Each one opened a workflow' })}
    </div>

    <Card flush title="Schedule of entries" sub="One row per logsheet, checklist or record. Select a cell to see who entered it and when."
      actions={<button className="btn sm" onClick={() => app.nav('artefactory/logbook-mimic-workflow-tracker')}>Workflow tracker <ArrowRight /></button>}>
      <div className="scroll-x"><table className="lb-mx">
        <thead><tr><th style={{ paddingLeft: 10 }}>Entry</th><th>Due from</th>{board.slots.map((t, i) => <th key={t} className={`s ${i === nowSlot ? 'now' : ''}`}>{hm(t)}</th>)}<th /></tr></thead>
        <tbody>{REGISTERS.filter(R => rows.some(r => r.reg === R.id && hit(r))).map(R => { const rs = rows.filter(r => r.reg === R.id && hit(r)); const cs = rs.flatMap(r => r.cells); const d = cs.filter(x => ['done', 'late', 'approval'].includes(x.status)).length;
          return <React.Fragment key={R.id}>
            <tr className="grp"><td colSpan={2}>{R.name} <span className="muted" style={{ fontWeight: 400 }}>· {d} of {cs.length} entered</span></td><td colSpan={8} /><td style={{ textAlign: 'right' }}><button className="btn sm ghost" onClick={() => app.nav(FORM(R.form))}>Open form</button></td></tr>
            {rs.map(r => { const todo = r.cells.find(x => x.status === 'due') || (sh.current && r.cells.find(x => x.status === 'missed'));
              return <tr key={r.id}>
                <td className="nm">{r.name}<small>{r.freq} · {r.area}</small></td><td style={{ whiteSpace: 'nowrap' }}>{r.who}</td>
                {board.slots.map((t, i) => { const x = r.cells.find(k => k.i === i); const last = r.cells.length === 1 && r.slots && r.slots[0] === 7;
                  return <td key={t} className={`s ${i === nowSlot ? 'now' : ''}`}>{x && <Cell s={x.status} ool={x.ool} sel={sel && sel.row === r.id && sel.i === i} onClick={() => setSel({ row: r.id, i })}
                    title={`${r.name} · ${last ? 'shift end' : hm(t)} · ${ST[x.status].label}${x.at ? ` · ${x.by} at ${hm(x.at)}` : ''}${x.ool ? ' · out of limit or Not OK' : ''}`} />}</td>; })}
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap', paddingRight: 10 }}>{todo ? <button className="btn sm pri" onClick={() => app.nav(FORM(R.form))}><PenLine />Fill now</button> : null}</td>
              </tr>; })}
          </React.Fragment>; })}
          {!rows.some(hit) && <tr><td colSpan={11} className="empty">No entries match these filters.</td></tr>}
        </tbody></table></div>
      <div style={{ padding: '10px 16px 12px' }} className="lb-leg">{Object.entries(ST).map(([k, v]) => <span key={k}><i className={`lb-c ${k}`} style={{ fontStyle: 'normal' }}><v.icon /></i>{v.label}</span>)}
        <span><i className="lb-c done" style={{ fontStyle: 'normal' }}><Check /><span className="ool" /></i>Red dot: out of limit or Not OK</span></div>
      {pick ? <div className="lb-det">
        <div><div style={{ fontWeight: 600, fontSize: 13.5 }}>{pickRow.name} · {pickRow.slots.length === 1 && pickRow.slots[0] === 7 ? 'shift end' : hm(pick.t)} <Tag c={{ done: 'good', late: 'warn', missed: 'bad', due: 'brand', approval: 'info', upcoming: '' }[pick.status]}>{ST[pick.status].label}</Tag>{pick.ool && <> <Tag c="bad">Out of limit or Not OK</Tag></>}</div>
          <div className="muted" style={{ fontSize: 12.5, marginTop: 3 }}>{regOf(pickRow.reg).name} · {pickRow.area} · due from {pick.by}{pick.at ? ` · entered ${hm(pick.at)} (${Math.max(0, Math.round((pick.at - pick.dueAt) / 60e3))} min after it was due)` : pick.status === 'upcoming' ? ` · due at ${hm(pick.dueAt)}` : ` · due since ${hm(pick.dueAt)}`}
            {pick.v != null && ` · ${pickRow.lbl} ${nf(pick.v, pick.v < 20 ? 1 : 0)} ${pickRow.unit}`}</div>
          {pick.note && <div style={{ fontSize: 12.5, marginTop: 4 }}>{pick.note}</div>}</div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {['due', 'missed', 'upcoming'].includes(pick.status) && <button className="btn pri" onClick={() => app.nav(FORM(regOf(pickRow.reg).form))}><PenLine />Fill now</button>}
          {!['due', 'missed', 'upcoming'].includes(pick.status) && <button className="btn" onClick={() => app.nav(FORM(regOf(pickRow.reg).form))}>See submissions</button>}
          {(pick.ool || pick.status === 'approval' || pick.status === 'missed') && <button className="btn" onClick={() => app.nav('artefactory/logbook-mimic-workflow-tracker')}>Open workflow</button>}
          <button className="btn ghost" onClick={() => app.openPanel({ kind: 'page', title: `${pickRow.name} · ${ST[pick.status].label}`, summary: [`${pickRow.name}, ${sh.long}: ${ST[pick.status].label}. ${pick.note || ''}`] })}><Sparkles />Ask Copilot</button></div>
      </div> : <div className="lb-det"><span className="muted" style={{ fontSize: 12.5 }}>Reminders go to the tablet 10 minutes before an entry is due. An entry not made within the grace time is late; at the next slot it is missed and goes to the shift supervisor.</span><span /></div>}
    </Card>
  </div>;
}

/* =====================================================================
   Workflow tracker
   ===================================================================== */
const stageIdx = s => STAGES.findIndex(x => x[0] === s);
const PEOPLE_TO = [['Maintenance supervisor', ROLES.maintSup], ['Maintenance head', ROLES.maintHead], ['QA in-charge', ROLES.qa], ['Quality head', ROLES.qHead], ['Production manager', ROLES.prodMgr], ['Plant head', ROLES.plantHead], ['Safety officer', ROLES.safety]];
function Esc({ level }) { return <span className="lb-esc" title={level ? `Escalation level ${level} of 3` : 'Not escalated'}>{[1, 2, 3].map(i => <i key={i} className={`${i <= level ? 'on' : ''} ${level >= 3 ? 'hi' : ''}`} />)}</span>; }

function WorkflowTracker({ c }) {
  const app = useApp();
  const [ov, setOv] = useState({}); const [selId, setSelId] = useState('WF-2291'); const [type, setType] = useState('all'); const [brOnly, setBrOnly] = useState(false);
  const detRef = useRef(null);
  const [comment, setComment] = useState(''); const [to, setTo] = useState(PEOPLE_TO[0][0]); const [err, setErr] = useState('');
  const list = useMemo(() => WORKFLOWS.map(w => { const o = ov[w.id] || {}; const stage = o.stage || w.stage, moved = o.stage != null || o.owner != null;
    const stageMin = moved ? 0 : w.stageMin; const breach = stage !== 'closed' && stageMin > w.slaH * 60;
    return { ...w, stage, owner: o.owner || w.owner, ownerRole: o.ownerRole || w.ownerRole, level: o.level ?? w.level, stageMin, breach, trail: [...w.trail, ...(o.trail || [])], next: o.next ?? w.next }; }), [ov]);
  const shown = list.filter(w => (type === 'all' || w.type === type) && (!brOnly || w.breach));
  const open = list.filter(w => w.stage !== 'closed'), sel = list.find(w => w.id === selId) || list[0];
  const apprH = ['REG-LOG', 'REG-PM', 'REG-LAB', 'REG-PROD', 'REG-SHO'].reduce((a, r) => a + c.db.latest(r, 'approval_h'), 0) / 5;
  const act = (kind) => {
    setErr('');
    if (kind !== 'approve' && !comment.trim()) { setErr(kind === 'reject' ? 'Write the reason for the rejection.' : 'Write a note for the new owner.'); return; }
    const i = stageIdx(sel.stage); const o = ov[sel.id] || {}; let patch, msg;
    if (kind === 'approve') { const nx = STAGES[Math.min(4, i + 1)]; patch = { stage: nx[0], level: 0, next: nx[0] === 'closed' ? '' : `In ${nx[1].toLowerCase()}` }; msg = `Approved · moved to ${nx[1]}`; }
    else if (kind === 'reject') { const pv = STAGES[Math.max(0, i - 1)]; patch = { stage: pv[0], next: 'Rework and submit again' }; msg = `Rejected · back to ${pv[1]}`; }
    else { const person = PEOPLE_TO.find(x => x[0] === to); patch = { owner: person[1], ownerRole: person[0] }; msg = `Reassigned to ${person[1]} (${person[0]})`; }
    setOv({ ...ov, [sel.id]: { ...o, ...patch, trail: [...(o.trail || []), { who: app.user.name, role: 'You', min: 0, act: msg.split(' · ')[0], comment: comment.trim() || msg }] } });
    app.addLog('Workflows', `workflow.${kind}`, sel.id, `${sel.title} · ${msg}`); app.toast && app.toast(`${sel.id}: ${msg}`); setComment('');
  };
  const dot = a => (/^Escalated|failed/i.test(a) ? 'esc' : /Approved|Closed|Verified|Done/i.test(a) ? 'ok' : '');
  return <div className="lb"><Css />
    <div className="lb-tiles">
      <Tile icon={Send} label="Open workflows" value={open.length} sub="Each one started from an entry" />
      <Tile icon={ShieldAlert} kind={open.some(w => w.breach) ? 'bad' : ''} label="SLA breached" value={open.filter(w => w.breach).length} sub="Past the time allowed for the stage" />
      <Tile icon={AlertTriangle} kind="warn" label="Escalated" value={open.filter(w => w.level > 0).length} sub={`${open.filter(w => w.level >= 3).length} at plant head level`} />
      <Tile icon={UserCheck} kind="info" label="Awaiting approval" value={open.filter(w => /^Approve/.test(w.next)).length} sub="Personal form link sent" />
      <Tile icon={Hourglass} label="Average approval time" value={nf(apprH, 1)} unit="h" sub="Logsheet, PM, lab, production, handover" />
      <Tile icon={CheckCircle2} kind="good" label="RCA closed in 7 days" value={c.demo.kpis.find(k => k.id === 'rca_7d').cur} unit="%" sub={`${c.demo.kpis.find(k => k.id === 'rca_7d').base} % on paper`} />
    </div>
    <div className="lb-bar">
      <Chips label="Workflow type" value={type} onChange={setType} options={[{ id: 'all', label: 'All', n: list.length }, ...Object.entries(WF_TYPES).map(([id, label]) => ({ id, label, n: list.filter(w => w.type === id).length }))]} />
      <span className="grow" /><span className="row" style={{ fontSize: 12.5 }}><Toggle on={brOnly} onChange={setBrOnly} label="SLA breached only" />SLA breached only</span>
    </div>

    <div className="scroll-x" style={{ paddingBottom: 4 }}><div className="lb-kan">{STAGES.map(([sid, sname]) => { const ws = shown.filter(w => w.stage === sid).sort((a, b) => b.breach - a.breach || b.level - a.level);
      return <div className="lb-col" key={sid}><h4>{sname} <span>{ws.length}</span></h4>
        {ws.map(w => <button key={w.id} className={`lb-wf ${w.id === sel.id ? 'on' : ''} ${w.breach ? 'br' : ''}`} onClick={() => { setSelId(w.id); setErr(''); setTimeout(() => detRef.current && detRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }}>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}><Tag c="line">{WF_TYPES[w.type]}</Tag><span className="mono muted" style={{ fontSize: 11 }}>{w.id}</span></div>
          <div className="tt1">{w.title}</div>
          <div className="meta"><span><Clock /> {age(w.raised)} old</span><span><UserCog /> {w.owner}</span>{w.level > 0 && <span><Esc level={w.level} /> L{w.level}</span>}</div>
          {sid !== 'closed' && <div className="meta">{w.breach ? <span style={{ color: 'var(--bad)', fontWeight: 600 }}><AlertTriangle /> SLA breached by {age(w.stageMin - w.slaH * 60)}</span> : <span>In this stage {age(w.stageMin)} of {w.slaH >= 24 ? `${w.slaH / 24} d` : `${w.slaH} h`} allowed</span>}</div>}
        </button>)}
        {!ws.length && <div className="muted" style={{ fontSize: 12, padding: '6px 4px' }}>None</div>}
      </div>; })}</div></div>

    <div ref={detRef} style={{ scrollMarginTop: 12 }}><Card title={`${sel.id} · ${sel.title}`} sub={`${WF_TYPES[sel.type]} · ${sel.asset} · started from ${sel.ref} · ${age(sel.raised)} ago`}
      actions={<><button className="btn sm" onClick={() => app.nav(FORM(sel.form))}>Open the form</button><button className="btn sm" onClick={() => app.nav(`artefactory/logbook-twin/${sel.asset}`)}>{sel.asset}</button></>}
      ask={{ kind: 'page', title: `${sel.id} · ${sel.title}`, summary: [`${sel.title}. Stage ${sel.stage}, owner ${sel.owner} (${sel.ownerRole}), ${age(sel.raised)} old.`] }}>
      <div className="lb-stage">{STAGES.map(([sid, sname], i) => <span key={sid} className={i < stageIdx(sel.stage) ? 'dn' : i === stageIdx(sel.stage) ? 'cur' : ''}>{i + 1}. {sname}</span>)}</div>
      <div className="lb-two">
        <div>
          <h4 style={{ margin: '0 0 6px', fontSize: 12.5 }}>Values from the entry that started it</h4>
          <div className="scroll-x"><table className="t lb-ev"><tbody>{sel.entry.map(([l, v, f]) => <tr key={l}><td className="muted" style={{ width: '42%' }}>{l}</td><td className={f ? `f-${f}` : ''}>{v}</td></tr>)}</tbody></table></div>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>Owner now</dt><dd>{sel.owner} · {sel.ownerRole}</dd>
            <dt>Next step</dt><dd>{sel.next || 'Closed'}</dd>
            <dt>Time in stage</dt><dd>{sel.stage === 'closed' ? '—' : <>{age(sel.stageMin)} of {sel.slaH >= 24 ? `${sel.slaH / 24} d` : `${sel.slaH} h`} {sel.breach && <Tag c="bad">SLA breached</Tag>}</>}</dd>
            <dt>Escalation</dt><dd><Esc level={sel.level} /> {['Not escalated', 'Level 1 · supervisor', 'Level 2 · manager', 'Level 3 · plant head'][sel.level]}</dd>
          </dl>
          {sel.stage !== 'closed' && <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
            <label className="fl" htmlFor="wf-c">Comment</label>
            <textarea id="wf-c" className="inp" rows={2} style={{ height: 'auto', padding: 10 }} value={comment} onChange={e => setComment(e.target.value)} placeholder="Needed to reject or reassign. Kept in the approval trail." />
            {err && <div className="err card" role="alert" style={{ padding: '8px 12px', margin: 0 }}>{err}</div>}
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button className="btn pri" onClick={() => act('approve')}><Check />Approve</button>
              <button className="btn" onClick={() => act('reject')}><X />Reject</button>
              <span className="row" style={{ gap: 6 }}><select className="inp" style={{ width: 220 }} value={to} onChange={e => setTo(e.target.value)} aria-label="Reassign to">{PEOPLE_TO.map(x => <option key={x[0]}>{x[0]}</option>)}</select><button className="btn" onClick={() => act('reassign')}><UserCog />Reassign</button></span>
            </div>
            <span className="muted" style={{ fontSize: 11.5 }}>Signed in as {app.user.name}. The decision is time-stamped and written to the audit log.</span>
          </div>}
        </div>
        <div>
          <h4 style={{ margin: '0 0 8px', fontSize: 12.5 }}>Approval trail</h4>
          <div className="lb-trail">{sel.trail.map((t, i) => <div className="st" key={i}><span className={`dot ${t.role === 'Agent' ? 'ag' : ''} ${dot(t.act)}`} />
            <div><div className="hd"><b>{t.act}</b> · {t.who} <span className="muted">· {t.role} · {t.min === 0 ? 'just now' : `${age(t.min)} ago`}</span></div>{t.comment && <div className="cm">{t.comment}</div>}</div></div>)}</div>
        </div>
      </div>
    </Card></div>
  </div>;
}

export default { 'logbook-today': LogbookToday, 'workflow-tracker': WorkflowTracker, ...boards };
