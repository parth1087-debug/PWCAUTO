/* Detail drawer: a row's details slide in from the right, over the page.
   Used by list → detail boards (setpoint advisor, anomalies, failure forecast, KPI scorecards, EMS capex) so a click
   never reshuffles cards elsewhere on the page and never scrolls it.
   Esc closes · ↑ / ↓ (or k / j) step through the list · click outside closes. */
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronUp, ChevronDown, X } from 'lucide-react';

/* On for every demo. Return false here to go back to the old in-page detail cards. */
export const useDrawer = () => true;

export function DetailDrawer({ open, title, sub, badge, index, count, onPrev, onNext, onClose, children, wide }) {
  const body = useRef(null);
  useEffect(() => {
    if (!open) return;
    const key = e => {
      const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if ((e.key === 'ArrowDown' || e.key === 'j') && onNext) { e.preventDefault(); onNext(); }
      else if ((e.key === 'ArrowUp' || e.key === 'k') && onPrev) { e.preventDefault(); onPrev(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, onClose, onNext, onPrev]);
  // A new item starts at the top of the drawer.
  useEffect(() => { body.current?.scrollTo(0, 0); }, [title]);
  if (!open) return null;
  // Portal to <body>: the page content is a scrolling, transformed box, so a fixed panel inside it would scroll away.
  return createPortal(<>
    <div className="dd-scrim" onClick={onClose} />
    <aside className={`dd ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <header className="dd-h">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="dd-t">{title}{badge && <span style={{ marginLeft: 8 }}>{badge}</span>}</div>
          {sub && <div className="dd-s">{sub}</div>}
        </div>
        {count > 1 && <div className="dd-nav">
          <span className="muted num">{index + 1} of {count}</span>
          <button className="ibtn" onClick={onPrev} disabled={!onPrev} title="Previous (↑)" aria-label="Previous"><ChevronUp /></button>
          <button className="ibtn" onClick={onNext} disabled={!onNext} title="Next (↓)" aria-label="Next"><ChevronDown /></button>
        </div>}
        <button className="ibtn" onClick={onClose} title="Close (Esc)" aria-label="Close"><X /></button>
      </header>
      <div className="dd-b" ref={body}>{children}</div>
      <footer className="dd-f muted">↑ ↓ to step through the list · Esc to close</footer>
    </aside>
  </>, document.body);
}

/* Helpers for stepping through an ordered list of ids. */
export function stepper(ids, cur, set) {
  const i = ids.indexOf(cur);
  return {
    index: i, count: ids.length,
    onPrev: i > 0 ? () => set(ids[i - 1]) : null,
    onNext: i >= 0 && i < ids.length - 1 ? () => set(ids[i + 1]) : null,
  };
}

export const DrawerStyle = () => <style>{`
.dd-scrim { position: fixed; inset: 0; background: rgba(20,20,18,.18); z-index: 55; animation: ddfade .16s ease; }
.dd { position: fixed; top: 0; right: 0; bottom: 0; width: 640px; max-width: 100vw; background: var(--bg); border-left: 1px solid var(--line); box-shadow: var(--shadow-lg); z-index: 56; display: flex; flex-direction: column; animation: ddin .2s cubic-bezier(.2,.8,.2,1); }
.dd.wide { width: 760px; }
.dd-h { display: flex; align-items: flex-start; gap: 8px; padding: 14px 12px 12px 20px; border-bottom: 1px solid var(--line); }
.dd-t { font-size: 15.5px; font-weight: 600; line-height: 1.35; }
.dd-s { font-size: 12px; color: var(--muted); margin-top: 3px; }
.dd-nav { display: flex; align-items: center; gap: 0; font-size: 12px; margin-right: 2px; }
.dd-nav .muted { margin-right: 4px; white-space: nowrap; }
.dd-nav .ibtn:disabled { opacity: .35; pointer-events: none; }
.dd-b { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 20px 24px; display: flex; flex-direction: column; gap: 16px; }
.dd-b .card { box-shadow: none; }
.dd-b .sp2 { grid-template-columns: 1fr; }
.dd-b .g2, .dd-b .g21 { grid-template-columns: 1fr; }
.dd-b .rca-act > :first-child { order: 2; }
.dd-b .inv-detail { grid-template-columns: 1fr; border-top: 0; padding: 0; }
.dd-f { font-size: 11px; padding: 8px 20px; border-top: 1px solid var(--line); }
.dd-sec { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); margin-bottom: 6px; }
.t.dd-rows tr.click td:last-child { position: relative; }
.t.dd-rows tr.click:hover td { background: var(--bg-2); }
.t.dd-rows tr.click .dd-go { color: var(--muted); opacity: 0; transition: opacity .12s, transform .12s; }
.t.dd-rows tr.click:hover .dd-go, .t.dd-rows tr.on .dd-go { opacity: 1; transform: translateX(2px); color: var(--brand); }
@keyframes ddin { from { transform: translateX(48px); opacity: 0; } }
@keyframes ddfade { from { opacity: 0; } }
@media (max-width: 700px) { .dd, .dd.wide { width: 100vw; } .dd-f { display: none; } }
`}</style>;
