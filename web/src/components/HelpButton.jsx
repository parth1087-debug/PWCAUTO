/* The Help button of every artefact. The button is light; the help panel and its texts (several hundred KB)
   load on the first click, or earlier when the browser is idle (see App.jsx warm-up). */
import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleHelp } from 'lucide-react';
import './help.css';

export const loadHelp = () => import('./Help.jsx');
const HelpDrawer = lazy(() => loadHelp().then(m => ({ default: m.HelpDrawer })));
const typing = el => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);

export function HelpButton({ a, c }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const k = e => { if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)) { e.preventDefault(); setOpen(o => !o); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { setOpen(false); }, [a.id]);
  return <>
    <button className="btn sm help-btn" onClick={() => setOpen(true)} onMouseEnter={loadHelp} onFocus={loadHelp} aria-haspopup="dialog" aria-expanded={open} title="What this is for and how to use it (press ?)"><CircleHelp />Help</button>
    {open && createPortal(<Suspense fallback={<div className="help-loading" role="status">Loading help…</div>}><HelpDrawer a={a} c={c} onClose={() => setOpen(false)} /></Suspense>, document.body)}
  </>;
}
