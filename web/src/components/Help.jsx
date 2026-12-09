import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleHelp, X, Sparkles, Copy, Check, Target, ListChecks, Scale, Wrench, Lightbulb, MessageCircleQuestion, Users, Clock, Quote, Award, ArrowRight, Presentation } from 'lucide-react';
import { useApp } from '../App.jsx';
import { helpFor, talkTrack } from '../shared/help.js';
import './help.css';

const typing = el => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);

/** Help button for one artefact. Opens a drawer with "For you" and, for the master id, "Demo story".
    Shortcut: ? (not while typing). */
export function HelpButton({ a, c }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const k = e => { if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)) { e.preventDefault(); setOpen(o => !o); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { setOpen(false); }, [a.id]);
  return <>
    <button className="btn sm help-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} title="What this is for and how to use it (press ?)"><CircleHelp />Help</button>
    {open && createPortal(<HelpDrawer a={a} c={c} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

function Sec({ icon: I, title, children }) {
  return <section className="help-sec"><h3><I size={14} aria-hidden="true" />{title}</h3>{children}</section>;
}

function HelpDrawer({ a, c, onClose }) {
  const app = useApp();
  const master = !!(app.isAdmin || app.user?.master); // the master id sees the talk track on every demo user
  const h = useMemo(() => helpFor(a, c.demo, c), [a, c]);
  const [tab, setTab] = useState('user');
  const [copied, setCopied] = useState(false);
  const box = useRef(null), body = useRef(null);
  const u = h.user, p = h.presenter;

  /* focus: move in on open, keep Tab inside, give it back on close; Esc closes */
  useEffect(() => {
    const prev = document.activeElement;
    box.current?.querySelector('.help-x')?.focus();
    const k = e => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const f = [...box.current.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!box.current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', k, true);
    return () => { window.removeEventListener('keydown', k, true); if (prev && prev.focus) prev.focus(); };
  }, []);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [tab]);

  const ask = () => {
    onClose();
    app.openPanel({ kind: 'artefact', title: a.name, versions: a.versions, summary: [`${h.kind} for ${c.demo.company}.`, `Purpose: ${u.purpose}`, `Decisions it supports: ${u.decisions.map(d => `${d.decision} (${d.who})`).join('; ')}.`] });
  };
  const copy = async () => {
    const text = talkTrack(h);
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch { /* no clipboard */ } t.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 1800); app.toast?.('Talk track copied');
  };
  const onTabKey = e => { if (master && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const n = tab === 'user' ? 'story' : 'user'; setTab(n); box.current?.querySelector(`#help-tab-${n}`)?.focus(); } };

  return (
    <div className="help-scrim no-print" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="help" role="dialog" aria-modal="true" aria-labelledby="help-title" ref={box}>
        <header className="help-h">
          <span className="help-ic" aria-hidden="true"><CircleHelp size={17} /></span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="help-k">Help · {h.kind}</div>
            <h2 id="help-title">{h.title}</h2>
            <div className="help-p">{h.plant}</div>
          </div>
          <button className="ibtn help-x" onClick={onClose} aria-label="Close help" title="Close (Esc)"><X /></button>
        </header>

        {master && <div className="help-tabs" role="tablist" aria-label="Help sections" onKeyDown={onTabKey}>
          <button role="tab" id="help-tab-user" aria-selected={tab === 'user'} aria-controls="help-panel" tabIndex={tab === 'user' ? 0 : -1} className={tab === 'user' ? 'on' : ''} onClick={() => setTab('user')}>For you</button>
          <button role="tab" id="help-tab-story" aria-selected={tab === 'story'} aria-controls="help-panel" tabIndex={tab === 'story' ? 0 : -1} className={tab === 'story' ? 'on' : ''} onClick={() => setTab('story')}><Presentation size={14} aria-hidden="true" />Demo story<span className="help-pill">Faclon</span></button>
        </div>}

        <div className="help-b" id="help-panel" role={master ? 'tabpanel' : undefined} aria-labelledby={master ? `help-tab-${tab}` : undefined} ref={body} tabIndex={-1}>
          {tab === 'user' || !master ? <>
            <p className="help-lead">{u.purpose}</p>
            <Sec icon={MessageCircleQuestion} title="Questions it answers"><ul className="help-q">{u.questions.map(q => <li key={q}>{q}</li>)}</ul></Sec>
            <Sec icon={ListChecks} title="How to use it"><ol className="help-steps">{u.howToUse.map((s, i) => <li key={i}><span className="n" aria-hidden="true">{i + 1}</span><span>{s}</span></li>)}</ol></Sec>
            <Sec icon={Scale} title="Decisions it supports">
              <div className="help-decs">{u.decisions.map((d, i) => <div className="help-dec" key={i}><b>{d.decision}</b><dl><div><dt>Who decides</dt><dd>{d.who}</dd></div><div><dt>Value at stake</dt><dd>{d.value}</dd></div></dl></div>)}</div>
            </Sec>
            <Sec icon={Wrench} title="How it is built"><dl className="help-built">{u.howBuilt.map(b => <div key={b.label}><dt>{b.label}</dt><dd>{b.text}</dd></div>)}</dl></Sec>
            <Sec icon={Lightbulb} title="Tips"><ul className="help-tips">{u.tips.map(t => <li key={t}>{t}</li>)}</ul></Sec>
          </> : <>
            <p className="help-note"><Presentation size={14} aria-hidden="true" /><span>For the Faclon person who gives the demo. Only the master id sees this tab. The customer users do not.</span></p>
            <div className="help-meta">
              <div><span className="l"><Users size={13} aria-hidden="true" />Audience</span><span className="v">{p.audience}</span></div>
              <div><span className="l"><Clock size={13} aria-hidden="true" />Time</span><span className="v">{p.timeBox}</span></div>
            </div>
            <Sec icon={Quote} title="Opening line"><blockquote className="help-hook">{p.hook}</blockquote></Sec>
            <Sec icon={Target} title="Story: show, click, say"><ol className="help-steps beats">{p.story.map((s, i) => <li key={i}><span className="n" aria-hidden="true">{i + 1}</span><span>{s}</span></li>)}</ol></Sec>
            <Sec icon={Award} title="Proof points"><ul className="help-tips">{p.proofPoints.map(t => <li key={t}>{t}</li>)}</ul></Sec>
            <Sec icon={MessageCircleQuestion} title="Likely questions"><div className="help-qa">{p.objections.map(o => <div key={o.q}><b>{o.q}</b><p>{o.a}</p></div>)}</div></Sec>
            <Sec icon={ArrowRight} title="Open next"><p className="help-next">{p.nextStep}</p></Sec>
          </>}
        </div>

        <footer className="help-f">
          <button className="btn pri" onClick={ask}><Sparkles />Ask Copilot about this</button>
          {master && tab === 'story' && <button className="btn" onClick={copy} aria-live="polite">{copied ? <Check /> : <Copy />}{copied ? 'Copied' : 'Copy talk track'}</button>}
          <span className="help-kbd" aria-hidden="true"><kbd>?</kbd> open · <kbd>Esc</kbd> close</span>
        </footer>
      </aside>
    </div>
  );
}

export default HelpButton;
