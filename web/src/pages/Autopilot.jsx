import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Plus, Search, Sparkles, Copy, X, ChevronRight, ChevronDown, Zap, Activity, Hourglass, Timer, IndianRupee, Check, ShieldCheck, ExternalLink, Trash2, Rocket, FileOutput, ArrowRight } from 'lucide-react';
import { useApp } from '../App.jsx';
import { PageHead, Tabs, Tag, Toggle, Seg } from '../components/ui.jsx';
import { fmtRel, fmtDateTime, fmtNum } from '../lib/data.js';
import { workflowsFor, templatesFor, FAMILIES, DOMAINS, STATUSES, LEVELS, HOW, policyOf, fmtDur, fmtLakh } from '../shared/autopilot.js';
import { FAMILY_ICON, DOMAIN_ICON, STATUS_ICON, Node, MiniFlow, When, LevelTag, OutcomeTag, PolicyTag, WhoLine, Steps, whenText, nextText, runDur } from './autopilot/parts.jsx';
import './autopilot/autopilot.css';

const DELAY = { trigger: 450, context: 800, agent: 1300, decision: 500, approval: 700, action: 900, notify: 500, verify: 700, learn: 500 };
const famOf = id => FAMILIES.find(f => f.id === id);
const isLive = r => r.outcome === 'Running' || r.outcome === 'Waiting for approval';

/** A locally recorded approval decision changes how the run reads. */
function decide(run, d) {
  if (!d || run.outcome !== 'Waiting for approval') return run;
  const gi = run.steps.findIndex(s => s.state === 'waiting');
  const ok = d.d === 'approved';
  return { ...run, outcome: ok ? 'Completed' : 'Rejected', end: d.t, decided: d,
    steps: run.steps.map((s, i) => (i === gi ? { ...s, state: ok ? 'done' : 'failed', t: d.t, note: `${ok ? 'Approved' : 'Rejected'} by ${d.by}` }
      : i > gi && ok ? (s.kind === 'verify' || s.kind === 'learn' ? { ...s, state: 'pending', note: s.kind === 'verify' ? 'Check is due after the hold time' : '' } : { ...s, state: 'done', t: d.t }) : s)) };
}

export default function Autopilot() {
  const app = useApp();
  const { ctx, prefs, setPrefs, actions, toast, addLog, openPanel, user, nav } = app;
  const demo = ctx.demo;
  const [tab, setTab] = useState('workflows');
  const [group, setGroup] = useState('family');
  const [q, setQ] = useState('');
  const [fLevel, setFLevel] = useState('all');
  const [fStatus, setFStatus] = useState('all');
  const [sel, setSel] = useState(null);          // { id, run? }
  const [sim, setSim] = useState(null);          // run-now progress
  const [newOpen, setNewOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { setSel(null); setSim(null); clearTimeout(timer.current); }, [demo.id]);

  const key = n => `${demo.id}|${n}`;
  const base = useMemo(() => workflowsFor(demo, ctx.db), [demo, ctx.db]);
  const list = useMemo(() => {
    const dec = prefs.apDec || {};
    const local = (prefs.apRuns || []).filter(r => r.demo === demo.id);
    const copies = (prefs.apDrafts || []).filter(d => d.demo === demo.id).map(d => { const b = base.find(w => w.id === d.base); return b && { ...b, id: d.id, name: d.name, status: 'draft', copy: true, sched: null, event: null, runs: [], live: null, lastRun: null,
      next: { t: null, text: 'Not released' }, stats: { runs30: 0, success: 0, medianMin: 0, hoursSaved: 0, valueLakh: 0 } }; }).filter(Boolean);
    return [...base, ...copies].map(w => {
      const k = key(w.name);
      const off = w.sched ? (prefs.schedOff || {})[k] : (prefs.wfOff || {})[k];
      const status = off === true ? 'paused' : off === false ? 'active' : w.status;
      const runs = [...local.filter(r => r.wf === w.id), ...w.runs].map(r => decide(r, dec[r.id]));
      const live = runs.some(r => r.outcome === 'Waiting for approval') ? 'waiting' : runs.some(r => r.outcome === 'Running') ? 'running' : null;
      return { ...w, status, runs, live, lastRun: runs[0] ? runs[0].start : null };
    });
  }, [base, prefs, demo.id]);

  const totals = useMemo(() => {
    const sum = f => list.reduce((a, w) => a + f(w), 0);
    return { active: list.filter(w => w.status === 'active').length, total: list.length, runs30: sum(w => w.stats.runs30) + (prefs.apRuns || []).filter(r => r.demo === demo.id).length,
      waiting: sum(w => w.runs.filter(r => r.outcome === 'Waiting for approval').length), running: sum(w => w.runs.filter(r => r.outcome === 'Running').length),
      hours: sum(w => w.stats.hoursSaved), value: sum(w => w.stats.valueLakh), success: sum(w => w.stats.runs30 * w.stats.success) / Math.max(1, sum(w => w.stats.runs30)) };
  }, [list, prefs.apRuns, demo.id]);

  const setStatus = (w, on) => {
    const k = key(w.name);
    setPrefs(p => (w.sched ? { ...p, schedOff: { ...(p.schedOff || {}), [k]: !on } } : { ...p, wfOff: { ...(p.wfOff || {}), [k]: !on } }));
    addLog('Autopilot', on ? 'workflow.enabled' : 'workflow.paused', w.name, `By ${user.name}`);
    toast(`${w.name} ${on ? (w.status === 'draft' ? 'released and turned on' : 'turned on') : 'paused'}`);
  };

  /* ---------- Run now: step-by-step, then the run is recorded ---------- */
  const finish = (w, run, outcome, extra = {}) => {
    const done = { ...run, ...extra, outcome, end: outcome === 'Waiting for approval' ? null : Date.now() };
    setSim({ wfId: w.id, run: done, done: true });
    setPrefs(p => ({ ...p, apRuns: [done, ...(p.apRuns || [])].slice(0, 40) }));
    addLog('Autopilot', w.sched ? 'schedule.run' : 'workflow.run', w.name, `Run now by ${user.name} · ${outcome}`);
  };
  const stepSim = (w, run, i) => {
    const r1 = { ...run, steps: run.steps.map((s, j) => (j === i ? { ...s, state: 'running', t: Date.now() } : s)) };
    setSim({ wfId: w.id, run: r1, done: false });
    timer.current = setTimeout(() => {
      const def = w.steps[i];
      const mark = (r, j, patch) => ({ ...r, steps: r.steps.map((s, x) => (x === j ? { ...s, ...patch } : s)) });
      if (def.kind === 'approval' && def.policy) {
        const r2 = mark(r1, i, { state: 'waiting', note: `Waiting for the ${def.who.toLowerCase()} · policy ${def.policy}` });
        if (w.flow === 'wo') actions.raiseWO(w.asset || demo.maintenance.spotlight, w.name); else toast(`${w.name}: sent to the ${def.who.toLowerCase()} for approval (${def.policy}).`);
        return finish(w, r2, 'Waiting for approval', { approval: { title: `Approve · ${w.name}`, policy: def.policy, who: def.who, from: w.agent }, link: w.flow === 'wo' ? { to: 'messages', label: 'Approval request in Messages' } : null });
      }
      let r2 = mark(r1, i, { state: 'done', t: Date.now(), note: def.kind === 'approval' ? `Confirmed by ${user.name}` : '' });
      if (def.kind === 'action' && w.artefact) {
        const id = actions.createArtefact({ type: w.artefact.type, name: w.name, spec: { kind: w.artefact.kind }, demo: demo.id, note: 'Run now from Autopilot' });
        r2 = { ...mark(r2, i, { note: 'Saved to the Artefactory' }), link: { to: `artefactory/${id}`, label: 'Open the artefact' } };
      }
      const next = i + 1;
      if (next >= w.steps.length) { toast(w.artefact ? `${w.name} generated and saved to the Artefactory.` : `${w.name}: run completed.`); return finish(w, r2, 'Completed'); }
      if (w.steps[next].kind === 'verify' && w.flow !== 'report') {
        r2 = { ...r2, steps: r2.steps.map((s, x) => (x >= next ? { ...s, state: 'pending', note: s.kind === 'verify' ? 'Check is due after the hold time' : '' } : s)) };
        toast(w.artefact ? `${w.name} generated and saved to the Artefactory.` : `${w.name}: run completed. The result check is scheduled.`);
        return finish(w, r2, 'Completed');
      }
      stepSim(w, r2, next);
    }, DELAY[w.steps[i].kind] || 600);
  };
  const runNow = w => {
    if (sim && !sim.done) return;
    const start = Date.now();
    stepSim(w, { id: `${w.id}:local-${start.toString(36)}`, demo: demo.id, wf: w.id, start, end: null, outcome: 'Running', what: `Run now by ${user.name}`, local: true, link: null, approval: null,
      trace: 'tr-' + (start % 1048576).toString(16).padStart(5, '0'), steps: w.steps.map(s => ({ kind: s.kind, who: s.who, state: 'pending', t: null, note: '' })) }, 0);
  };

  const decideRun = (w, r, d) => {
    setPrefs(p => ({ ...p, apDec: { ...(p.apDec || {}), [r.id]: { d, t: Date.now(), by: user.name } } }));
    addLog('Autopilot', d === 'approved' ? 'approval.approved' : 'approval.rejected', w.name, `${r.approval ? r.approval.policy + ' · ' : ''}Recorded in Autopilot by ${user.name}`);
    toast(`${w.name}: ${d}. Recorded here and in the audit log.`);
  };
  const duplicate = w => {
    const id = `${w.id}-copy-${Date.now().toString(36)}`;
    setPrefs(p => ({ ...p, apDrafts: [...(p.apDrafts || []), { id, demo: demo.id, base: w.copy ? (prefs.apDrafts || []).find(d => d.id === w.id)?.base || w.id : w.id, name: `${w.name} (copy)` }] }));
    addLog('Autopilot', 'workflow.duplicated', w.name, `Draft by ${user.name}`);
    toast('Draft copy created. It runs only when you start it.');
    setGroupSafe(); setSel({ id });
  };
  const setGroupSafe = () => { setQ(''); setFStatus('all'); setFLevel('all'); };
  const removeDraft = w => { setPrefs(p => ({ ...p, apDrafts: (p.apDrafts || []).filter(d => d.id !== w.id) })); setSel(null); toast('Draft deleted'); };
  const askChange = w => openPanel({ kind: 'workflow', title: `Workflow · ${w.name}`, prompt: `Change the Autopilot workflow “${w.name}”: `, summary: [w.purpose, w.trigger.text] });
  const askNew = (prompt, title) => { setNewOpen(false); openPanel({ kind: 'workflow', title: title ? `New workflow · ${title}` : 'New Autopilot workflow', prompt, summary: [prompt] }); };

  /* ---------- filters and groups ---------- */
  const shown = list.filter(w => (fLevel === 'all' || w.level === fLevel) && (fStatus === 'all' || w.status === fStatus || (fStatus === 'live' && w.live))
    && (!q.trim() || [w.name, w.purpose, w.trigger.text, w.agents.join(' '), w.asset || '', w.owner, famOf(w.family).name].join(' ').toLowerCase().includes(q.trim().toLowerCase())));
  const defs = group === 'family' ? FAMILIES : group === 'domain' ? DOMAINS : STATUSES;
  const icons = group === 'family' ? FAMILY_ICON : group === 'domain' ? DOMAIN_ICON : STATUS_ICON;
  const field = group === 'family' ? 'family' : group === 'domain' ? 'domain' : 'status';
  const selWf = sel ? list.find(w => w.id === sel.id) : null;
  const nowRuns = list.flatMap(w => w.runs.filter(isLive).map(r => ({ w, r }))).sort((a, b) => (a.r.outcome === 'Running' ? 1 : 0) - (b.r.outcome === 'Running' ? 1 : 0) || b.r.start - a.r.start);

  return (
    <div className="page">
      <PageHead title="Autopilot" sub={<span className="ap-def" style={{ display: 'block' }}>Agentic workflows that start on a trigger and run to a checked result: an alert, a Copilot request, a business event, a detection, a drift or the clock. Anything that changes a plant system waits for a named approver.</span>}>
        <button className="btn pri" onClick={() => setNewOpen(true)}><Plus />New workflow</button>
      </PageHead>

      <div className="ap-tiles">
        <div className="ap-tile"><div className="l"><Zap />Active workflows</div><div className="v">{totals.active}<small>of {totals.total}</small></div><div className="f">{FAMILIES.filter(f => list.some(w => w.family === f.id)).length} trigger families</div></div>
        <div className="ap-tile"><div className="l"><Activity />Runs in 30 days</div><div className="v">{fmtNum(totals.runs30)}</div><div className="f">{totals.success.toFixed(1)} % ended as planned</div></div>
        <button className={`ap-tile ${totals.waiting ? 'attn' : ''}`} onClick={() => setTab('activity')}><div className="l"><Hourglass />Waiting for approval now</div><div className="v">{totals.waiting}</div><div className="f">{totals.running} running now · open live activity</div></button>
        <div className="ap-tile"><div className="l"><Timer />Hours saved, 30 days</div><div className="v">{fmtNum(totals.hours)}<small>h</small></div><div className="f">Against doing each run by hand</div></div>
        <div className="ap-tile"><div className="l"><IndianRupee />Value protected, 30 days</div><div className="v">{fmtLakh(totals.value)}</div><div className="f">Share of the plant KPI gains</div></div>
      </div>

      <div className={`ap-how ${howOpen ? 'open' : ''}`}>
        <div className="ap-how-h"><span>How Autopilot works</span><span className="right"><ShieldCheck />Agents never write to PLC, DCS or SCADA (P-01)</span></div>
        <div className="ap-how-row" onClick={() => setHowOpen(v => !v)}>
          {HOW.map(([k, name, text], i) => <div key={k} className="ap-how-s"><b><Node kind={k} /><span>{name}</span></b><p>{text}</p></div>)}
        </div>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'workflows', label: 'Workflows', n: list.length }, { id: 'activity', label: 'Live activity', n: nowRuns.length }]} />

      {tab === 'workflows' && <>
        <div className="ap-bar">
          <div className="ap-search"><Search /><input className="inp" value={q} onChange={e => setQ(e.target.value)} placeholder="Search workflows, triggers, agents, assets" aria-label="Search workflows" /></div>
          <span className="lbl">Group by</span>
          <Seg value={group} onChange={setGroup} options={[{ id: 'family', label: 'Trigger' }, { id: 'domain', label: 'Domain' }, { id: 'status', label: 'Status' }]} />
          <select className="inp" value={fLevel} onChange={e => setFLevel(e.target.value)} aria-label="Autonomy"><option value="all">Any autonomy</option>{Object.entries(LEVELS).map(([id, l]) => <option key={id} value={id}>{l.name}</option>)}</select>
          <select className="inp" value={fStatus} onChange={e => setFStatus(e.target.value)} aria-label="Status"><option value="all">Any status</option><option value="live">Running or waiting now</option>{STATUSES.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <span className="lbl right">{shown.length} of {list.length} workflows</span>
        </div>
        {defs.map(g => { const ws = shown.filter(w => w[field] === g.id); if (!ws.length) return null; const I = icons[g.id];
          return <section key={g.id} className="ap-sec">
            <div className="ap-sec-h"><span className="ap-sec-ic"><I /></span><div><h2>{g.name}<span className="c">{ws.length} workflow{ws.length > 1 ? 's' : ''} · {fmtNum(ws.reduce((a, w) => a + w.stats.runs30, 0))} runs in 30 days</span></h2><p>{g.blurb}</p></div></div>
            <div className="ap-grid">{ws.map(w => <WfCard key={w.id} w={w} group={group} onOpen={() => setSel({ id: w.id })} onToggle={on => setStatus(w, on)} />)}</div>
          </section>; })}
        {!shown.length && <div className="ap-empty">No workflow matches. <button className="btn sm" style={{ marginLeft: 8 }} onClick={setGroupSafe}>Clear filters</button></div>}
      </>}

      {tab === 'activity' && <ActivityTab list={list} nowRuns={nowRuns} onOpen={(id, run) => setSel({ id, run })} onDecide={decideRun} />}

      {selWf && <Drawer w={selWf} openRun={sel.run} sim={sim && sim.wfId === selWf.id ? sim : null} busy={!!sim && !sim.done} onClose={() => setSel(null)} onRun={() => runNow(selWf)} onToggle={on => setStatus(selWf, on)}
        onAsk={() => askChange(selWf)} onDup={() => duplicate(selWf)} onDelete={() => removeDraft(selWf)} onDecide={(r, d) => decideRun(selWf, r, d)} onSimClose={() => setSim(null)} />}
      {newOpen && <NewModal demo={demo} onClose={() => setNewOpen(false)} onPick={askNew} />}
    </div>
  );
}

function WfCard({ w, group, onOpen, onToggle }) {
  const F = FAMILY_ICON[w.family]; const fam = famOf(w.family); const dom = DOMAINS.find(d => d.id === w.domain);
  const last = w.runs[0];
  return (
    <div className={`ap-card ${w.status !== 'active' ? 'off' : ''} ${w.live && w.status === 'active' ? 'live-' + w.live : ''}`} role="button" tabIndex={0} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }} aria-label={`Open ${w.name}`}>
      <div className="ap-card-h">
        <div className="grow">
          <div className="ap-eyebrow">{group === 'family' ? <>{dom.name}</> : <><F />{fam.name}</>}{group === 'status' && <> · {dom.name}</>}</div>
          <h3 className="ap-card-n">{w.name}</h3>
        </div>
        <span onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}><Toggle on={w.status === 'active'} label={`${w.name}: ${w.status === 'active' ? 'on' : 'off'}`} onChange={onToggle} /></span>
      </div>
      <When t={w.trigger} />
      <MiniFlow steps={w.steps} />
      <WhoLine wf={w} />
      <div className="ap-tagrow">
        <LevelTag level={w.level} />
        {w.status === 'draft' && <Tag>Draft</Tag>}
        {w.status === 'paused' && <Tag>Paused</Tag>}
        {w.live === 'waiting' && <OutcomeTag o="Waiting for approval" />}
        {w.live === 'running' && <OutcomeTag o="Running" />}
      </div>
      <div className="ap-card-f">
        <span>{last ? <>Last run <b style={{ color: 'var(--text-2)', fontWeight: 500 }}>{whenText(last.start)}</b></> : 'No runs yet'}</span>
        {w.next.t && w.status === 'active' && <span>Next {nextText(w.next)}</span>}
        <span className="sp">{w.stats.runs30 ? <>{fmtNum(w.stats.runs30)} runs · {w.stats.success.toFixed(1)} %</> : '—'}</span>
      </div>
    </div>
  );
}

function Drawer({ w, openRun, sim, busy, onClose, onRun, onToggle, onAsk, onDup, onDelete, onDecide, onSimClose }) {
  const { nav } = useApp();
  const [open, setOpen] = useState(openRun || null);
  const body = useRef(null);
  useEffect(() => { setOpen(openRun || null); }, [w.id, openRun]);
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  useEffect(() => { if (sim && body.current) body.current.scrollTo({ top: 0, behavior: 'smooth' }); }, [!!sim]);
  useEffect(() => { if (openRun && body.current) { const el = body.current.querySelector('[data-runs]'); if (el) el.scrollIntoView({ block: 'start' }); } }, [openRun, w.id]);
  const F = FAMILY_ICON[w.family]; const fam = famOf(w.family); const dom = DOMAINS.find(d => d.id === w.domain);
  const t = w.trigger; const s = w.stats;
  const simDone = sim && sim.done; const simPct = sim ? Math.round((sim.run.steps.filter(x => x.state === 'done' || x.state === 'waiting' || (simDone && x.state === 'pending')).length / sim.run.steps.length) * 100) : 0;
  return <>
    <div className="ap-scrim" onClick={onClose} />
    <aside className="ap-drawer" role="dialog" aria-label={w.name}>
      <div className="ap-dh">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="ap-eyebrow"><F />{fam.name} · {dom.name}</div>
            <h2>{w.name}</h2>
            <p>{w.purpose}</p>
          </div>
          <button className="ibtn" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <div className="ap-tagrow" style={{ marginTop: 10 }}>
          <Tag c={w.status === 'active' ? 'good' : ''}>{STATUSES.find(x => x.id === w.status).name}</Tag>
          <LevelTag level={w.level} />
          {w.live === 'waiting' && <OutcomeTag o="Waiting for approval" />}{w.live === 'running' && <OutcomeTag o="Running" />}
          <span className="muted" style={{ fontSize: 12 }}>Owner: <b style={{ color: 'var(--text-2)', fontWeight: 500 }}>{w.owner}</b></span>
        </div>
        <div className="ap-dacts">
          <button className="btn pri" onClick={onRun} disabled={busy}><Play />Run now</button>
          <button className="btn" onClick={() => onToggle(w.status !== 'active')}>{w.status === 'active' ? <><Pause />Pause</> : w.status === 'draft' ? <><Rocket />Release</> : <><Play />Resume</>}</button>
          <button className="btn" onClick={onAsk}><Sparkles />Ask Copilot to change this</button>
          <button className="btn" onClick={onDup}><Copy />Duplicate as draft</button>
          {w.copy && <button className="btn" onClick={onDelete}><Trash2 />Delete draft</button>}
        </div>
      </div>
      <div className="ap-db" ref={body}>
        {sim && <div className={`ap-sim ${simDone ? (sim.run.outcome === 'Waiting for approval' ? 'end-wait' : 'end-ok') : ''}`} aria-live="polite">
          <div className="ap-sim-h"><span>{simDone ? (sim.run.outcome === 'Waiting for approval' ? 'Stopped at the approval gate' : 'Run completed') : 'Running now'}</span><OutcomeTag o={sim.run.outcome} /><span className="bar"><i style={{ width: `${simPct}%` }} /></span>
            {sim.run.link && simDone && <button className="btn sm" onClick={() => nav(sim.run.link.to)}><ExternalLink />{sim.run.link.label}</button>}
            {simDone && <button className="btn sm ghost" onClick={onSimClose}>Hide</button>}</div>
          <Steps steps={w.steps} run={sim.run} />
        </div>}

        <div className="ap-h">Trigger</div>
        <div className="ap-trig">
          {t.ask ? <div className="ap-conds"><div className="ap-cond"><span className="ap-logic lg">ASK</span><div className="box"><span style={{ fontStyle: 'italic' }}>“{t.ask}”</span></div></div></div>
            : <div className="ap-conds">{t.conditions.map((c, i) => <div key={i} className="ap-cond"><span className="ap-logic lg">{i === 0 ? 'WHEN' : t.logic}</span><div className="box"><b>{c.what}</b>{c.op && <span className={/^[≥≤><=≠]$/.test(c.op) ? 'op' : 'opw'}>{c.op}</span>}{c.value && <span>{c.value}</span>}</div></div>)}</div>}
          <div className="src"><span>Source: <b>{t.source}</b></span>{t.logic && <span>Logic: <b>{t.logic === 'AND' ? 'all conditions together (AND)' : 'any one condition (OR)'}</b></span>}{t.duration && <span>Held for: <b>{t.duration}</b></span>}{w.asset && <span>Example object: <b>{w.asset}</b></span>}</div>
        </div>

        <div className="ap-h">Step-by-step flow <span className="c">{w.steps.length} steps</span></div>
        <Steps steps={w.steps} />

        <div className="ap-two">
          <div><div className="ap-h">Guardrails</div>
            <ul className="ap-list">{w.guardrails.map(g => { const p = policyOf(g); return <li key={g}><ShieldCheck /><span><b>{g} · {p.name}</b><br />{p.stmt}</span></li>; })}</ul></div>
          <div><div className="ap-h">Outputs</div>
            <ul className="ap-list">{w.outputs.map(o => <li key={o}><FileOutput /><span>{o}</span></li>)}</ul>
            <div className="ap-h">Autonomy</div>
            <ul className="ap-list"><li><Check /><span><b>{LEVELS[w.level].name}</b><br />{LEVELS[w.level].blurb}</span></li></ul></div>
        </div>

        <div className="ap-h">Last 30 days</div>
        <div className="ap-stats">
          <div><div className="l">Runs</div><div className="v">{fmtNum(s.runs30)}</div></div>
          <div><div className="l">Ended as planned</div><div className="v">{s.runs30 ? s.success.toFixed(1) : '—'}<small>%</small></div></div>
          <div><div className="l">Median time</div><div className="v">{s.runs30 ? fmtDur(s.medianMin) : '—'}</div></div>
          <div><div className="l">Hours saved</div><div className="v">{fmtNum(s.hoursSaved)}<small>h</small></div></div>
          <div><div className="l">Value protected</div><div className="v">{s.valueLakh ? fmtLakh(s.valueLakh) : '—'}</div></div>
        </div>
        <div className="ap-meta" style={{ marginTop: 8 }}><span>Last run: <b>{w.lastRun ? fmtDateTime(w.lastRun) : 'none'}</b></span><span>Next run: <b>{w.status === 'paused' ? 'paused' : nextText(w.next)}</b></span></div>

        <div className="ap-h" data-runs>Recent runs <span className="c">{w.runs.length || 'none yet'}</span></div>
        {w.runs.length > 0 ? <div className="ap-runs">{w.runs.slice(0, 8).map(r => <div key={r.id} className="ap-run-r">
          <button className={`ap-run-h ${open === r.id ? 'open' : ''}`} onClick={() => setOpen(o => (o === r.id ? null : r.id))} aria-expanded={open === r.id}>
            <ChevronRight /><span><div className="w">{r.what}</div><div className="s">{fmtDateTime(r.start)} · {r.end ? `took ${runDur(r)}` : `started ${fmtRel(r.start)}`} · {r.trace}</div></span><OutcomeTag o={r.outcome} /></button>
          {open === r.id && <div className="ap-run-b">
            <div className="ap-run-l" style={{ paddingTop: 8 }}><MiniFlow steps={r.steps} />{r.link && <a href={`#/${r.link.to}`}><ExternalLink />{r.link.label}</a>}
              {r.outcome === 'Waiting for approval' && <><button className="btn sm ok" onClick={() => onDecide(r, 'approved')}><Check />Approve</button><button className="btn sm" onClick={() => onDecide(r, 'rejected')}><X />Reject</button></>}</div>
            <Steps steps={w.steps} run={r} />
          </div>}
        </div>)}</div> : <div className="ap-empty" style={{ marginBottom: 0 }}>This workflow has not run yet. Use Run now to try it.</div>}
      </div>
    </aside>
  </>;
}

function ActivityTab({ list, nowRuns, onOpen, onDecide }) {
  const [fw, setFw] = useState('all'); const [fo, setFo] = useState('all');
  const all = useMemo(() => list.flatMap(w => w.runs.map(r => ({ w, r }))).sort((a, b) => b.r.start - a.r.start), [list]);
  const rows = all.filter(x => (fw === 'all' || x.w.id === fw) && (fo === 'all' || x.r.outcome === fo));
  return <>
    <div className="ap-sec-h"><span className="ap-sec-ic"><Activity /></span><div><h2>Happening now<span className="c">{nowRuns.filter(x => x.r.outcome !== 'Running').length} waiting for approval · {nowRuns.filter(x => x.r.outcome === 'Running').length} running</span></h2><p>Runs that are in progress, and runs that stopped at an approval gate. A decision here is recorded in the audit log.</p></div></div>
    {nowRuns.length ? <div className="ap-now">{nowRuns.map(({ w, r }) => { const wait = r.outcome === 'Waiting for approval'; const cur = r.steps.find(s => s.state === 'waiting' || s.state === 'running'); const F = FAMILY_ICON[w.family];
      return <div key={r.id} className={`ap-act ${wait ? 'waiting' : 'running'}`}>
        <div className="row" style={{ alignItems: 'flex-start' }}><div className="grow"><div className="ap-eyebrow"><F />{famOf(w.family).name}</div><h3><button onClick={() => onOpen(w.id, r.id)}>{w.name}</button></h3></div><OutcomeTag o={r.outcome} /></div>
        <div className="what">{r.what}</div>
        <MiniFlow steps={r.steps} />
        {wait && r.approval ? <div className="ask"><b>{r.approval.title}</b><small>Approver: {r.approval.who} · policy {r.approval.policy} · asked by {r.approval.from} {fmtRel(r.steps.find(s => s.state === 'waiting')?.t || r.start)}</small></div>
          : <div className="ap-meta"><span>Now: <b>{cur ? `${cur.who} · ${cur.note || cur.kind}` : 'working'}</b></span><span>Started <b>{fmtRel(r.start)}</b></span></div>}
        <div className="btns">
          {wait && <><button className="btn sm ok" onClick={() => onDecide(w, r, 'approved')}><Check />Approve</button><button className="btn sm" onClick={() => onDecide(w, r, 'rejected')}><X />Reject</button></>}
          <button className="btn sm ghost" onClick={() => onOpen(w.id, r.id)}>Timeline<ArrowRight /></button>
          {r.link && <a href={`#/${r.link.to}`}>{r.link.label}</a>}
        </div>
      </div>; })}</div> : <div className="ap-empty">Nothing is running and nothing waits for approval.</div>}

    <div className="ap-sec-h"><span className="ap-sec-ic"><Timer /></span><div><h2>Run history<span className="c">{rows.length} runs</span></h2><p>Every run with what started it and how it ended. Select a row to see the step timeline.</p></div></div>
    <div className="ap-bar">
      <select className="inp" value={fw} onChange={e => setFw(e.target.value)} aria-label="Workflow"><option value="all">All workflows</option>{list.filter(w => w.runs.length).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
      <select className="inp" value={fo} onChange={e => setFo(e.target.value)} aria-label="Outcome"><option value="all">Any outcome</option>{['Completed', 'Running', 'Waiting for approval', 'No action needed', 'Rejected', 'Failed'].map(o => <option key={o}>{o}</option>)}</select>
    </div>
    <section className="card"><div className="scroll-x"><table className="t ap-tbl"><thead><tr><th>Started</th><th>Workflow</th><th>Trigger</th><th>What started it</th><th>Outcome</th><th className="r">Took</th><th>Trace</th></tr></thead><tbody>
      {rows.slice(0, 60).map(({ w, r }) => <tr key={r.id} className="click" onClick={() => onOpen(w.id, r.id)}>
        <td className="num muted">{whenText(r.start)}</td><td className="b wrap">{w.name}</td><td className="muted" style={{ whiteSpace: 'nowrap' }}>{famOf(w.family).name}</td><td className="wrap">{r.what}</td><td><OutcomeTag o={r.outcome} /></td><td className="r num">{runDur(r)}</td><td className="mono muted" style={{ fontSize: 11.5 }}>{r.trace}</td></tr>)}
      {!rows.length && <tr><td colSpan={7}><div className="empty">No runs match.</div></td></tr>}
    </tbody></table></div></section>
  </>;
}

function NewModal({ demo, onClose, onPick }) {
  const [text, setText] = useState('');
  const tpls = useMemo(() => templatesFor(demo), [demo]);
  useEffect(() => { const k = e => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return <div className="scrim" style={{ paddingTop: '8vh' }} onClick={onClose}>
    <div className="ap-modal" role="dialog" aria-label="New workflow" onClick={e => e.stopPropagation()}>
      <div className="ap-modal-h"><div className="grow"><h2>New workflow</h2><p>Describe it in your own words, or start from a template. The Copilot drafts the trigger, the steps and the approval gate; you review before it is released.</p></div><button className="ibtn" onClick={onClose} aria-label="Close"><X /></button></div>
      <div className="ap-modal-b">
        <form className="ap-new" onSubmit={e => { e.preventDefault(); onPick(text.trim() ? `Create an Autopilot workflow: ${text.trim()}` : 'Create an Autopilot workflow: ', null); }}>
          <input className="inp" value={text} onChange={e => setText(e.target.value)} placeholder={`When … on ${demo.maintenance.spotlight}, then …`} aria-label="Describe the workflow" autoFocus />
          <button className="btn pri" type="submit" style={{ height: 38 }}><Sparkles />Draft with Copilot</button>
        </form>
        <div className="ap-h" style={{ marginTop: 0 }}>Templates, one for each kind of trigger</div>
        <div className="ap-tpl">{tpls.map(t => { const I = FAMILY_ICON[t.family]; return <button key={t.family} onClick={() => onPick(t.prompt, t.title)}><span className="f"><I />{famOf(t.family).name}</span><b>{t.title}</b><span className="p">{t.prompt.replace(/^Create an Autopilot workflow:?\s*/i, '').replace(/^that I can start by asking: /, 'Ask: ')}</span></button>; })}</div>
      </div>
    </div>
  </div>;
}
