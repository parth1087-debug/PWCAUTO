import React from 'react';
import { BellRing, MessageSquareText, Building2, ScanEye, TrendingDown, CalendarClock, ClipboardCheck, GitBranch, CloudSun, Wrench, Eye, Gauge, HardHat, Factory, FileText,
  Zap, Database, Bot, Split, Lock, ShieldCheck, Send, SearchCheck, BookOpen, Check, X, Loader2, Hourglass, Minus, Clock, Bell, Lightbulb, CircleCheck, CircleX, CirclePause, CircleDot, PencilLine, User } from 'lucide-react';
import { STEP_KINDS, LEVELS, condText, policyOf } from '../../shared/autopilot.js';
import { fmtRel, fmtTime, fmtDate } from '../../lib/data.js';

export const FAMILY_ICON = { alert: BellRing, copilot: MessageSquareText, business: Building2, vision: ScanEye, kpi: TrendingDown, schedule: CalendarClock, form: ClipboardCheck, chain: GitBranch, external: CloudSun };
export const DOMAIN_ICON = { maintenance: Wrench, quality: Eye, energy: Gauge, safety: HardHat, production: Factory, reporting: FileText };
export const STATUS_ICON = { active: CircleDot, paused: CirclePause, draft: PencilLine };
export const KIND_ICON = { trigger: Zap, context: Database, agent: Bot, decision: Split, approval: Lock, action: Wrench, notify: Send, verify: SearchCheck, learn: BookOpen };
const STATE_ICON = { done: Check, running: Loader2, waiting: Hourglass, failed: X, skipped: Minus, pending: Clock };
const LEVEL_ICON = { notify: Bell, recommend: Lightbulb, approve: ShieldCheck, auto: Zap };
export const OUTCOME = {
  Completed: { c: 'good', I: CircleCheck }, Running: { c: 'info', I: Loader2 }, 'Waiting for approval': { c: 'warn', I: Hourglass },
  Rejected: { c: 'bad', I: CircleX }, Failed: { c: 'bad', I: CircleX }, 'No action needed': { c: '', I: Minus },
};

/** Step node: shows the kind (definition) or the state (a run). */
export function Node({ kind, state, title }) {
  const I = state ? STATE_ICON[state] || Check : KIND_ICON[kind] || Zap;
  return <span className={`ap-node ${state ? 's-' + state : kind}`} title={title || STEP_KINDS[kind]}><I className={state === 'running' ? 'ap-spin' : ''} /></span>;
}
/** Compact flow: one node per step, joined by a line. */
export function MiniFlow({ steps }) {
  return <div className="ap-mini" aria-label={`Flow: ${steps.map(s => STEP_KINDS[s.kind]).join(', ')}`}>
    {steps.map((s, i) => <React.Fragment key={i}>{i > 0 && <i />}<Node kind={s.kind} state={s.state} title={`${STEP_KINDS[s.kind]} · ${s.who}`} /></React.Fragment>)}
  </div>;
}
/** Trigger in plain words: condition chips with AND / OR between them. */
export function When({ t, max = 3 }) {
  if (t.ask) return <div className="ap-when"><span className="w">WHEN</span><span className="ap-chip ask">“{t.ask}”</span></div>;
  const cs = t.conditions.slice(0, max);
  return <div className="ap-when"><span className="w">WHEN</span>
    {cs.map((c, i) => <span key={i} className="ap-cg">{i > 0 && <span className="ap-logic">{t.logic}</span>}<span className="ap-chip"><b>{c.what}</b>{c.op && <span className={/^[≥≤><=≠]$/.test(c.op) ? 'op' : 'opw'}>{c.op}</span>}{c.value && <span>{c.value}</span>}</span></span>)}
    {t.conditions.length > max && <span className="muted">+{t.conditions.length - max}</span>}
    {t.duration && <span className="ap-dur"><Clock />for {t.duration}</span>}
  </div>;
}
export const LevelTag = ({ level }) => { const I = LEVEL_ICON[level]; return <span className="tag line" title={LEVELS[level].blurb}><I />{LEVELS[level].name}</span>; };
export function OutcomeTag({ o }) { const x = OUTCOME[o] || OUTCOME.Completed; return <span className={`tag ap-run ${x.c}`}><x.I className={o === 'Running' ? 'ap-spin' : ''} />{o}</span>; }
export const PolicyTag = ({ id }) => { const p = policyOf(id); return <span className="ap-pol" title={p ? p.stmt : id}><Lock />{id}{p ? ` · ${p.name}` : ''}</span>; };
export const whenText = t => (t == null ? '—' : Date.now() - t < 864e5 * 6 && t <= Date.now() ? fmtRel(t) : `${fmtDate(t)}, ${fmtTime(t)}`);
export const nextText = n => (n.t ? `${fmtDate(n.t)}, ${fmtTime(n.t)}` : n.text);
export const runDur = r => { if (!r.end) return '—'; const m = (r.end - r.start) / 60e3; return m < 1 ? `${Math.max(1, Math.round(m * 60))} s` : m < 90 ? `${Math.round(m)} min` : `${(m / 60).toFixed(1)} h`; };

/** Who does the work, in one line: agents → approver (policy) → system. */
export function WhoLine({ wf }) {
  const act = wf.steps.find(s => s.kind === 'action');
  return <div className="ap-who"><Bot /><span>{wf.agents.join(' + ') || wf.agent}</span>
    {wf.approver && <><span className="muted">→</span><User /><span>{wf.approver}</span>{wf.policy && <span className="pol">{wf.policy}</span>}</>}
    {act && <><span className="muted">→</span><span>{act.who}</span></>}
  </div>;
}

/** Full step list. With a run, each step shows its state and time. */
export function Steps({ steps, run }) {
  return <div className="ap-steps">{steps.map((s, i) => { const rs = run ? run.steps[i] : null;
    return <div key={i} className={`ap-step ${!run && s.kind === 'approval' ? 'gate' : ''}`}>
      <Node kind={s.kind} state={rs ? rs.state : null} />
      <div className="ap-step-b">
        <div className="ap-step-k"><span>{STEP_KINDS[s.kind]}</span><b>{s.who}</b>{!run && s.policy && <PolicyTag id={s.policy} />}{rs && <span className="t">{rs.t ? fmtTime(rs.t) : rs.state === 'pending' ? 'due later' : 'not run'}</span>}</div>
        {!run && <p>{s.text}</p>}
        {rs && rs.note && <div className={`note s-${rs.state}`}>{rs.note}</div>}
        {!run && s.tools.length > 0 && <div className="ap-tools">{s.tools.map(t => <span key={t} className="ap-tool">{t}</span>)}</div>}
      </div>
    </div>; })}</div>;
}
export { condText };
