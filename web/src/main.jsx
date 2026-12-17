/* Boot: the first file is small. It shows the sign-in (or a short splash for a signed-in user) at once,
   and downloads the app in the background while the user types. The app then loads each demo's boards
   on demand and the rest in small batches when the browser is idle (see App.jsx warm-up). */
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Login from './pages/Login.jsx';
import '@fontsource-variable/inter/wght.css';
import './styles.css';

const KEY = 'pwc-cpi.auth';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
try { document.documentElement.dataset.theme = read('pwc-cpi.theme') || 'light'; } catch { /* storage blocked */ }

/* Start the app download now, in parallel with the sign-in screen. */
const appReady = import('./App.jsx');

/* Same server rule as lib/live.js, without loading the demo data: the page's own server, or a developer override. */
const base = (() => {
  const o = read('pwc-cpi.liveBase'); if (o) return String(o).replace(/\/$/, '');
  return /^https?:$/.test(location.protocol) && location.port !== '5173' ? location.origin : null;
})();

async function signIn(username, password) {
  if (!base) return 'wait'; // dev server or offline file: the app's own sign-in handles it
  try {
    const r = await fetch(base + '/api/login', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) return b.error || `Server answered ${r.status}`;
    try { localStorage.setItem(KEY, JSON.stringify({ token: b.token, account: b.account, at: Date.now() })); } catch { return 'wait'; /* storage blocked: the app's own sign-in handles it */ }
    return null;
  } catch { return 'The server did not answer. Check the connection and try again.'; }
}

function Splash({ text }) {
  return <div className="boot" role="status" aria-live="polite">
    <div className="boot-mark"><b>FACLON</b> <span>LABS</span></div>
    <div className="boot-bar"><i /></div>
    <div className="boot-t">{text}</div>
  </div>;
}

function Boot() {
  const [App, setApp] = useState(null);
  const [signedIn, setSignedIn] = useState(() => !!read(KEY));
  const [failed, setFailed] = useState(false);
  useEffect(() => { appReady.then(m => setApp(() => m.default)).catch(() => setFailed(true)); }, []);
  /* Keep this sign-in on screen until the user is signed in, even when the app has arrived:
     swapping it for the app's own sign-in would clear what the user is typing. */
  if (!signedIn && base) return <Login onLogin={async (u, p) => { const msg = await signIn(u, p); if (msg === 'wait' || !msg) { setSignedIn(true); return null; } return msg; }} />;
  if (App) return <App />;
  if (failed) return <Splash text="The app could not load. Check the connection and reload the page." />;
  return <Splash text={signedIn ? 'Loading your plant…' : 'Loading…'} />;
}

createRoot(document.getElementById('root')).render(<Boot />);
