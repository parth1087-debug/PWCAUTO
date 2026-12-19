import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback, lazy, Suspense } from 'react';
import { MessageSquare, Inbox, Folder, Zap, Layers, Settings as Cog, Plus, Search, Bell, Sparkles, Menu, Sun, Moon, LogOut, ShieldCheck, Check, ChevronDown, LayoutDashboard, Target, Wrench, IndianRupee, Eye, Gauge, Calendar, X, Database, Box, Activity, SlidersHorizontal, ClipboardList, FileSpreadsheet, Presentation, FileText, Palette as PaletteIc, Workflow, SearchCheck, Code2, PanelLeftClose, PanelLeft, PanelLeftOpen, Lightbulb, MonitorDot, BookOpen, Bot, Network, ExternalLink, Maximize2, Minimize2 } from 'lucide-react';
import { DEFAULT_USERS } from './config.js';
import { usePersist, uid as newId } from './lib/store.js';
import { getDB, DEMO_LIST, RANGES, resolveRange, fmtTime, fmtDate } from './lib/data.js';
import { seedAll } from './shared/artefacts.js';
import { DEMOS, HIDDEN_DEMOS } from './shared/index.js';
import { api, setToken } from './lib/api.js';
import { THEMES } from './lib/themes.js';
import { sectionOf, groupOf, SECTION_LABEL, sectionsFor } from './shared/sections.js';
import { Av } from './components/ui.jsx';
import Chat from './components/Chat.jsx';
import Palette from './components/Palette.jsx';
import CopilotPage from './pages/CopilotPage.jsx';
import Artefactory, { StandaloneView } from './pages/Artefactory.jsx';
import Guide, { BRUCE_URL, unsUrl } from './pages/Guide.jsx';
import Login from './pages/Login.jsx';
/* Pages that are not on the first screen load on demand, and are fetched early by the warm-up below. */
const PAGES = {
  messages: () => import('./pages/Messages.jsx'), autopilot: () => import('./pages/Autopilot.jsx'), context: () => import('./pages/Context.jsx'),
  settings: () => import('./pages/Settings.jsx'), admin: () => import('./pages/Admin.jsx'), claude: () => import('./pages/ClaudeMcp.jsx'),
};
const Messages = lazy(PAGES.messages), Autopilot = lazy(PAGES.autopilot), Context = lazy(PAGES.context);
const SettingsPage = lazy(PAGES.settings), Admin = lazy(PAGES.admin), ClaudeMcp = lazy(PAGES.claude);
import { prefetchDemo, prefetchAll } from './mimics/index.jsx';
import { loadHelp } from './components/HelpButton.jsx';
const idle = () => new Promise(r => (window.requestIdleCallback ? window.requestIdleCallback(r, { timeout: 2000 }) : setTimeout(r, 300)));
let warmed = false;
/** After the first screen is up: this demo's boards, then the other pages and help, then all other boards in small batches. */
async function warmUp(demoId, demos) {
  await prefetchDemo(demoId);
  if (warmed) return; warmed = true;
  for (const load of [PAGES.messages, loadHelp, PAGES.autopilot, PAGES.context, PAGES.settings]) { await load().catch(() => null); await idle(); }
  await prefetchAll({ batch: 3, first: demos });
}
const PageLoading = () => <div className="page-loading" aria-busy="true"><div className="sk" style={{ height: 34, width: '40%' }} /><div className="sk" style={{ height: 120 }} /><div className="sk" style={{ height: 260 }} /></div>;

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

/** Icon for an artefact (by dashboard view or type). */
const VIEW_ICON = { kpis: Target, overview: LayoutDashboard, maintenance: Wrench, cost: IndianRupee, quality: Eye, energy: Gauge, twin: Box, realtime: Activity, setpoints: SlidersHorizontal, mimic: Workflow, rca: SearchCheck, custom: LayoutDashboard };
const TYPE_ICON = { xlsx: FileSpreadsheet, pptx: Presentation, docx: FileText, form: ClipboardList, html: Code2 };
export const artIcon = a => (a.type === 'dash' ? VIEW_ICON[a.spec?.view] || LayoutDashboard : TYPE_ICON[a.type] || FileText);
const BUILT_IN = ['kpis', 'overview', 'maintenance', 'cost', 'quality', 'energy'];
const newArtId = () => 'a-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

function useHash() {
  const get = () => (location.hash.replace(/^#\/?/, '') || 'copilot');
  const [r, setR] = useState(get);
  useEffect(() => { const f = () => setR(get()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return [r, to => { location.hash = '/' + to; }];
}

export default function App() {
  const [auth, setAuth] = usePersist('auth', null);
  const [storedUsers, setUsers] = usePersist('users', DEFAULT_USERS);
  /* The signed-in id: the master id is the admin and sees all. A demo id sees only the demos given to it, and never the Master user. */
  const account = auth?.account || null, isAdmin = account?.role === 'admin';
  setToken(auth?.token);
  const users = useMemo(() => {
    const all = [...storedUsers, ...DEFAULT_USERS.filter(d => !storedUsers.find(u => u.id === d.id))].filter(u => !u.demos.every(d => HIDDEN_DEMOS.includes(d))); // new demo users appear for existing browsers
    if (isAdmin || !account) return all;
    const ok = account.demos || []; const list = all.filter(u => !u.master && (ok.includes('*') || ok.includes(u.demos[0])));
    return list.length ? list : all.filter(u => !u.master).slice(0, 1);
  }, [storedUsers, isAdmin, account?.id, (account?.demos || []).join()]);
  useEffect(() => {
    if (!auth) return; if (!auth.token) { if (!auth.offline) setAuth(null); return; }
    api.me().then(a => { if (JSON.stringify(a) !== JSON.stringify(auth.account)) setAuth({ ...auth, account: a }); }).catch(e => { if (e.status === 401) setAuth(null); });
  }, [auth?.token]);
  const signIn = async (u, p) => {
    try { const r = await api.login(u, p); setAuth({ token: r.token, account: r.account, at: Date.now() }); return null; }
    catch (e) {
      if (e.status) return e.message;
      /* no server (the offline single-file build): the master login still opens the app */
      if (typeof location !== 'undefined' && location.protocol === 'file:') { setAuth({ offline: true, at: Date.now(), account: { id: 'master', username: u, name: 'Master', demos: ['*'], role: 'admin' } }); return null; }
      return 'The server did not answer. Check the connection and try again.';
    }
  };
  const signOut = () => { if (auth?.token) api.logout().catch(() => {}); setAuth(null); };
  const [userId, setUserId] = usePersist('user', 'master');
  const [demoPick, setDemoPick] = usePersist('demo', 'auto');
  const [anchor, setAnchor] = usePersist('anchor', null);
  const [range, setRange] = usePersist('range.v2', { id: '7d' });
  const [sideMode, setSideMode] = usePersist('sidemode', 'full'); // full | icons | hidden
  const [theme, setTheme] = usePersist('theme', 'light');
  const [pinsByUser, setPinsByUser] = usePersist('pins', {});
  const [arts, setArts] = usePersist('artefacts.v3', () => seedAll(DEMOS));
  const [dbState, setDbState] = useState('local');
  const [tick, setTick] = useState(0);
  const [tickAt, setTickAt] = useState(Date.now());
  const [chats, setChats] = usePersist('chats', {});
  const [msgState, setMsgState] = usePersist('msgstate', {});
  const [extraMsgs, setExtraMsgs] = usePersist('xmsgs', []);
  const [extraLogs, setExtraLogs] = usePersist('xlogs', []);
  const [prefs, setPrefs] = usePersist('prefs', { bruceUrl: '', schedOff: {}, wfOff: {}, notif: {} });
  const [route, nav] = useHash();
  const [panel, setPanel] = useState(null);
  const [palette, setPalette] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  /* Live tick: every 10 s the UI draws new live values and reloads the artefact database. */
  const refresh = useCallback(() => api.listArtefacts().then(list => {
    if (!Array.isArray(list)) return;
    setArts(cur => [...cur.filter(a => a.local && !list.find(x => x.id === a.id)), ...list]); setDbState('server');
  }).catch(() => setDbState('local')), [setArts]);
  useEffect(() => {
    refresh();
    const i = setInterval(() => { setTick(t => t + 1); setTickAt(Date.now()); if (document.visibilityState === 'visible') refresh(); }, 10000);
    return () => clearInterval(i);
  }, [refresh]);
  useEffect(() => { setNavOpen(false); setPanel(null); document.querySelector('.content')?.scrollTo(0, 0); }, [route]);
  useEffect(() => {
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p); } if (e.key === 'Escape') { setPalette(false); setPanel(null); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);

  const user = users.find(u => u.id === userId) || users[0];
  const allowed = user.demos.includes('*') ? DEMO_LIST.map(d => d.id) : user.demos;
  const demoId = allowed.includes(demoPick) ? demoPick : allowed[0];
  const ctx = getDB(demoId, anchor);
  /* Warm-up: start 1.5 s after sign-in, so the first screen gets the network first; skipped on data-saver connections. */
  useEffect(() => {
    if (!auth || navigator.connection?.saveData) return;
    const t = setTimeout(() => { warmUp(demoId, allowed).catch(() => null); }, 1500);
    return () => clearTimeout(t);
  }, [!!auth, demoId]);
  const pinKey = `${user.id}:${demoId}`;
  const defaultPins = arts.filter(a => a.demo === demoId && a.spec?.shortcut).sort((a, b) => a.spec.shortcut - b.spec.shortcut).map(a => a.id);
  const pins = (pinsByUser[pinKey] || defaultPins).filter(id => arts.find(a => a.id === id));
  const rng = resolveRange(range, ctx.db);

  const toast = useCallback(text => { const id = newId(); setToasts(t => [...t, { id, text }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200); }, []);
  const addLog = (src, ev, obj, msg, lvl = 'INFO') => setExtraLogs(l => [{ time: Date.now(), lvl, src, actor: user.name, ev, obj, msg, trace: 'tr-' + newId(), demo: demoId }, ...l].slice(0, 300));

  const messages = useMemo(() => [...extraMsgs.filter(m => m.demo === demoId), ...ctx.messages]
    .map(m => ({ read: !(m.type === 'approval' || m.type === 'alert'), ...m, ...(msgState[m.id] || {}) })).sort((a, b) => b.time - a.time), [extraMsgs, ctx, msgState, demoId]);
  const unread = messages.filter(m => !m.read).length;

  const actions = {
    createArtefact({ type, name, spec, demo, note }) {
      const id = newArtId(); const by = `Copilot for ${user.name}`;
      const a = { id, type, name, spec, demo: demo || demoId, owner: user.id, shared: ['master'], local: true, created: Date.now(), versions: [{ v: 1, by, when: Date.now(), note: note || 'Created' }] };
      setArts(list => [a, ...list]);
      api.createArtefact({ id, demo: a.demo, type: type === 'dash' ? 'dashboard' : type, name, spec, owner: user.id, by, note })
        .then(saved => setArts(list => list.map(x => (x.id === id ? saved : x)))).catch(() => { /* offline: stays local */ });
      addLog('Agents', 'artefact.create', name, `${type} v1`);
      return id;
    },
    addArtefact(a) { setArts(list => [a, ...list.filter(x => x.id !== a.id)]); },
    addVersion(a, { note, spec, name }) {
      const v = { v: a.versions[0].v + 1, by: user.name, when: Date.now(), note };
      setArts(list => list.map(x => (x.id === a.id ? { ...x, ...(spec ? { spec } : {}), ...(name ? { name } : {}), versions: [v, ...x.versions] } : x)));
      api.addVersion(a.id, { note, spec, name, by: user.name }).then(saved => setArts(list => list.map(x => (x.id === a.id ? saved : x)))).catch(() => {});
    },
    raiseWO(asset, title) {
      const id = `x-${newId()}`;
      setExtraMsgs(m => [{ id, demo: demoId, type: 'approval', sev: 'approval', from: 'Maintenance Planner', time: Date.now(), title: `Approve work order · ${asset} · ${title}`, policy: 'P-03',
        table: [['Equipment', asset], ['Job', title], ['Window', 'Next planned stop'], ['Raised by', `Copilot for ${user.name}`]], actions: ['approve', 'reject'] }, ...m]);
      addLog('Tools', 'tool.call sap_pm.create_order', asset, 'Held for approval (P-03)');
      toast('Work order drafted in SAP PM and sent for approval. See Messages.');
    },
    setMsg(id, patch) { setMsgState(s => ({ ...s, [id]: { ...(s[id] || {}), ...patch } })); },
    pin(id) { setPinsByUser(p => { const cur = p[pinKey] || defaultPins; return { ...p, [pinKey]: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] }; }); },
    resetPins() { setPinsByUser(p => { const n = { ...p }; delete n[pinKey]; return n; }); },
  };

  const app = {
    user, users, setUsers, setUserId, account, isAdmin, allowed, demoId, setDemo: setDemoPick, ctx, anchor, setAnchor, range, setRange, rng, theme, setTheme,
    pins, arts, setArts, tick, tickAt, dbState, refresh, sideMode, setSideMode, chats, setChats, messages, unread, extraLogs, addLog, prefs, setPrefs, route, nav, toast, actions,
    openPanel: c => setPanel(c), closePanel: () => setPanel(null), panel,
  };

  if (!auth) return <AppCtx.Provider value={app}><Login onLogin={signIn} /></AppCtx.Provider>;

  const [section, sub, sub2] = route.split('/');
  if (section === 'd') { /* old dashboard links → the artefact that holds that board */
    const to = sub === 'custom' ? `artefactory/${sub2}` : `artefactory/${demoId}-${sub || 'overview'}${sub2 ? '/' + sub2 : ''}`;
    setTimeout(() => location.replace(`#/${to}`), 0); return null;
  }
  if (section === 'view') return (
    <AppCtx.Provider value={app}>
      <StandaloneView id={sub} />
      {panel && <CopilotPanel panel={panel} close={() => setPanel(null)} />}
      <div className="toasts">{toasts.map(t => <div key={t.id} className="toast">{t.text}</div>)}</div>
    </AppCtx.Provider>
  );
  /* The Master user is the console of the master id: presenter guide, admin and Claude. The demos open from a demo user. */
  const CONSOLE = ['guide', 'admin', 'claude'];
  if (user.master && !CONSOLE.includes(section)) { setTimeout(() => location.replace('#/guide'), 0); return null; }
  let page;
  if (section === 'messages') page = <Messages id={sub} />;
  else if (section === 'artefactory') page = <Artefactory id={sub} sel={sub2} />;
  else if (section === 'autopilot') page = <Autopilot />;
  else if (section === 'context') page = <Context tab={sub || 'connectors'} param={sub2} />;
  else if (section === 'settings') page = <SettingsPage tab={sub || 'users'} />;
  else if (section === 'guide' && user.master) page = <Guide />;
  else if (section === 'admin' && isAdmin) page = <Admin />;
  else if (section === 'claude' && user.master) page = <ClaudeMcp />;
  else page = <CopilotPage id={sub} />;

  return (
    <AppCtx.Provider value={app}>
      <div className={`app side-${sideMode} ${navOpen ? 'nav-open' : ''}`}>
        <Sidebar section={section} sub={sub} sub2={sub2} signOut={signOut} />
        <div className="main" onClick={() => navOpen && setNavOpen(false)}>
          <TopBar section={section} openNav={e => { e.stopPropagation(); setNavOpen(true); }} openPalette={() => setPalette(true)} />
          <main className="content"><Suspense fallback={<PageLoading />}>{page}</Suspense></main>
        </div>
      </div>
      {panel && <CopilotPanel panel={panel} close={() => setPanel(null)} />}
      {palette && !user.master && <Palette close={() => setPalette(false)} />}
      <div className="toasts">{toasts.map(t => <div key={t.id} className="toast">{t.text}</div>)}</div>
    </AppCtx.Provider>
  );
}

const SEC_ICON = { 'v-monitor': MonitorDot, 'v-alerts': Bell, 'v-analytics': Gauge, twins: Box, decision: Lightbulb, monitoring: MonitorDot, overview: LayoutDashboard, production: Activity, quality: Target, maintenance: Wrench, utility: Zap, 'c-raw': Layers, 'c-pyro': Gauge, 'c-mill': Workflow, 'c-plant': Zap };

/** The in-place Copilot panel. Expand widens it over the page for long answers, tables and charts; the choice is remembered. */
function CopilotPanel({ panel, close }) {
  const [wide, setWide] = usePersist('panelWide', false);
  return (
    <>
      {wide && <div className="panel-scrim" onClick={() => setWide(false)} />}
      <aside className={`panel ${wide ? 'wide' : ''}`} role="dialog" aria-label="Copilot">
        <div className="panel-h"><Sparkles size={16} color="var(--brand)" /><b>Copilot</b><span className="muted" style={{ fontSize: 12 }}>on Bruce</span>
          <span className="right" /><button className="ibtn panel-expand" onClick={() => setWide(w => !w)} aria-label={wide ? 'Collapse panel' : 'Expand panel'} title={wide ? 'Collapse' : 'Expand'}>{wide ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
          <button className="ibtn" onClick={close} aria-label="Close"><X /></button></div>
        <div className="ctx"><Layers size={13} />Asking about: <b className="ellipsis" style={{ color: 'var(--text)' }}>{panel.title}</b></div>
        <div style={{ flex: 1, minHeight: 0 }}><Chat key={panel.title} context={panel} compact /></div>
      </aside>
    </>
  );
}

function Sidebar({ section, sub, sub2, signOut }) {
  const { user, users, setUserId, isAdmin, account, unread, pins, arts, nav, actions, theme, setTheme, ctx, dbState } = useApp();
  const [menu, setMenu] = useState(false);
  const [pinMenu, setPinMenu] = useState(false);
  const [uq, setUq] = useState('');
  const shown = users.filter(u => { const d = DEMO_LIST.find(x => x.id === u.demos[0]); return !uq.trim() || `${u.name} ${u.role} ${d ? d.company + ' ' + d.industry : 'all plants'}`.toLowerCase().includes(uq.trim().toLowerCase()); });
  const item = (to, Icon, label, on, extra) => <a href={'#/' + to} className={`nav-i ${on ? 'on' : ''}`} title={label}><Icon /><span className="nl">{label}</span>{extra}</a>;
  const { demoId } = ctx.demo ? { demoId: ctx.demo.id } : {};
  const mine = arts.filter(a => a.demo === demoId);
  const [fold, setFold] = usePersist('navfold', {});
  const secKeys = sectionsFor(demoId);
  const sections = Object.fromEntries(secKeys.map(k => [k, []]));
  mine.forEach(a => { const sc = sectionOf(a); if (sc && sections[sc]) sections[sc].push(a); });
  const ord = a => (a.spec?.order ?? 50);
  Object.values(sections).forEach(l => {
    const rank = {}; l.forEach(a => { const g = groupOf(a); rank[g] = Math.min(rank[g] ?? 1e9, ord(a)); });
    l.sort((x, y) => rank[groupOf(x)] - rank[groupOf(y)] || groupOf(x).localeCompare(groupOf(y)) || ord(x) - ord(y) || x.name.localeCompare(y.name));
  });
  const pinItems = pins.map(id => { const a = arts.find(x => x.id === id); return a && { to: `artefactory/${a.id}`, label: a.name, icon: artIcon(a), on: section === 'artefactory' && sub === a.id, custom: !a.spec?.shortcut }; }).filter(Boolean);
  const groups = [['Dashboards', mine.filter(a => a.type === 'dash')], ['Forms', mine.filter(a => a.type === 'form')], ['Sheets, decks and documents', mine.filter(a => ['xlsx', 'pptx', 'docx'].includes(a.type))]];
  return (
    <aside className="side">
      <div className="logo"><span className="wm">FACLON<i>LABS</i></span><svg className="wm-mark" viewBox="0 0 189 214" role="img" aria-label="Faclon Labs"><path d="M95.1701 213.341L41.031 58.4721L20.9397 120.776L53.5509 145.519L59.3662 171.426L0.164307 128.324L42.7641 0L95.1701 155.69L147.006 2.2805L188.329 131.836L129.241 174.618L135.649 146.682L167.074 122.805L146.117 61.0947L95.1701 213.341Z" /></svg></div>
      <div style={{ position: 'relative' }}>
        <button className="user-btn" onClick={() => setMenu(m => !m)} aria-haspopup="menu"><Av u={user} /><div className="grow"><div className="u-n ellipsis">{user.name}</div><div className="u-r ellipsis">{user.role}</div></div><ChevronDown size={15} color="var(--muted)" /></button>
        {menu && <div className="menu" style={{ left: 10, right: 10, top: 54 }} onMouseLeave={() => setMenu(false)}>
          <div className="pal-g" style={{ padding: '4px 10px' }}>Switch user</div>
          <label className="search u-search"><Search size={14} /><input autoFocus value={uq} onChange={e => setUq(e.target.value)} placeholder="Search user or plant" aria-label="Search user or plant"
            onKeyDown={e => { if (e.key === 'Enter' && shown[0]) { setUserId(shown[0].id); setMenu(false); setUq(''); nav(shown[0].master ? 'guide' : 'copilot'); } }} /></label>
          <div className="u-list">
          {!shown.length && <div className="muted" style={{ padding: '8px 10px', fontSize: 12.5 }}>No user matches.</div>}
          {shown.map(u => <button key={u.id} className={`mi ${u.id === user.id ? 'on' : ''}`} onClick={() => { setUserId(u.id); setMenu(false); setUq(''); nav(u.master ? 'guide' : 'copilot'); }}><Av u={u} s={22} /><span className="grow"><span className="ellipsis" style={{ display: 'block' }}>{u.name}</span><small className="muted">{u.master ? 'All demos' : DEMO_LIST.find(d => d.id === u.demos[0])?.company}</small></span>{u.id === user.id && <Check size={15} />}</button>)}
          </div>
          <div className="sep" />
          <div className="pal-g" style={{ padding: '4px 10px' }}>Theme</div>
          <div className="theme-row">{THEMES.map(t => <button key={t.id} className={`sw ${theme === t.id ? 'on' : ''}`} title={t.name} aria-label={`${t.name} theme`} onClick={() => setTheme(t.id)} style={{ background: `linear-gradient(135deg, ${t.bg} 50%, ${t.brand} 50%)` }} />)}</div>
          <div className="sep" />
          {account && <div className="muted" style={{ padding: '2px 10px 6px', fontSize: 12 }}>Signed in as <b>{account.username}</b>{isAdmin ? ' · admin' : ''}</div>}
          <button className="mi" onClick={signOut}><LogOut size={15} />Sign out</button>
        </div>}
      </div>
      {user.master ? <nav className="nav">
        <div className="nav-g nl" style={{ paddingTop: 4 }}>Master console</div>
        {item('guide', BookOpen, 'Presenter guide', section === 'guide')}
        {isAdmin && item('admin', ShieldCheck, 'Admin · ids and access', section === 'admin')}
        {item('claude', Bot, 'Connect with Claude · MCP', section === 'claude')}
        <div className="nav-sep" />
        <div className="muted nl" style={{ fontSize: 12, padding: '4px 12px', lineHeight: 1.45 }}>To give a demo, open the user menu above and select the demo user of the customer.</div>
      </nav> : <nav className="nav">
        {item('copilot', MessageSquare, 'Copilot', section === 'copilot')}
        {item('messages', Inbox, 'Messages', section === 'messages', unread ? <span className="cnt">{unread}</span> : null)}
        <div className="nav-sep" />
        {secKeys.map(sec => { const list = sections[sec]; if (!list.length) return null; const closed = fold[sec];
          return <React.Fragment key={sec}>
            <button className="nav-l nav-sec" onClick={() => setFold(f => ({ ...f, [sec]: !f[sec] }))} aria-expanded={!closed} title={SECTION_LABEL[sec]}>
              {(() => { const I = SEC_ICON[sec] || MonitorDot; return <I size={13} />; })()}<span className="nl grow">{SECTION_LABEL[sec]}</span><span className="nl cnt-s">{list.length}</span><ChevronDown size={13} className="nl" style={{ transform: closed ? 'rotate(-90deg)' : undefined, transition: 'transform .15s' }} /></button>
            {!closed && list.map((a, k) => { const I = artIcon(a); const g = groupOf(a); const head = k === 0 || groupOf(list[k - 1]) !== g;
              return <React.Fragment key={a.id}>{head && <div className="nav-g nl">{g}</div>}
                <a href={'#/artefactory/' + a.id} className={`nav-i ${section === 'artefactory' && sub === a.id ? 'on' : ''}`} title={a.name}><I /><span className="ellipsis nl">{a.name}</span></a></React.Fragment>; })}
            <div className="nav-sep" />
          </React.Fragment>; })}

        {item('artefactory', Folder, 'Artefactory', section === 'artefactory')}
        {item('autopilot', Zap, 'Autopilot', section === 'autopilot')}
        {item('context/connectors', Layers, 'Context', section === 'context')}
        {item('settings/users', Cog, 'Settings', section === 'settings')}
        <a href={BRUCE_URL} target="_blank" rel="noreferrer" className="nav-i" title="Open Bruce in a new tab"><Bot /><span className="nl grow">Bruce</span><ExternalLink className="nl ext" /></a>
        <a href={unsUrl(demoId)} target="_blank" rel="noreferrer" className="nav-i" title="Open the UNS in a new tab"><Network /><span className="nl grow">UNS</span><ExternalLink className="nl ext" /></a>
      </nav>}
      {user.master ? <div className="side-foot"><div className="row"><span className="live" /> <span className="ellipsis"><b>Master console</b></span></div><div className="row" style={{ marginTop: 2 }}><Database size={12} /> {DEMO_LIST.length} demos · signed in as {account?.username || 'master'}</div></div>
      : <><div className="side-foot"><div className="row"><span className="live" /> <span className="ellipsis"><b>{ctx.demo.company}</b></span></div><div className="row" style={{ marginTop: 2 }}><Database size={12} /> plantdb/{ctx.demo.id} · {dbState === 'server' ? 'database live' : 'offline copy'}</div></div></>}
    </aside>
  );
}

function TopBar({ section, openNav, openPalette }) {
  const { user, allowed, demoId, setDemo, ctx, unread, openPanel, route, anchor, arts, sideMode, setSideMode } = useApp();
  const [dm, setDm] = useState(false); const [sm, setSm] = useState(false);
  const [, artId] = route.split('/');
  const art = section === 'artefactory' && arts.find(a => a.id === artId);
  const SideIc = sideMode === 'full' ? PanelLeftClose : sideMode === 'icons' ? PanelLeft : PanelLeftOpen;
  const ask = () => openPanel(art ? { kind: 'artefact', title: art.name, versions: art.versions, summary: [`${art.name}, version ${art.versions[0].v}, ${ctx.demo.company}.`] } : { kind: 'page', title: pageTitle(route, ctx), summary: [] });
  if (user.master) return (
    <header className="top">
      <button className="ibtn menu-btn" onClick={openNav} aria-label="Menu"><Menu /></button>
      <b style={{ fontSize: 14 }}>Master console</b><span className="muted hide-sm" style={{ fontSize: 13 }}>· {section === 'admin' ? 'Admin · ids and access' : section === 'claude' ? 'Connect with Claude · MCP' : 'Presenter guide'}</span>
      <div className="grow" />
      <span className="muted hide-sm" style={{ fontSize: 12 }}>Customers never see this console</span>
    </header>
  );
  return (
    <header className="top">
      <button className="ibtn menu-btn" onClick={openNav} aria-label="Menu"><Menu /></button>
      <div className="side-ctl" style={{ position: 'relative' }}>
        <button className="ibtn" onClick={() => setSm(v => !v)} aria-label="Sidebar view" title="Sidebar: full, icons or hidden"><SideIc /></button>
        {sm && <div className="menu" style={{ top: 40, left: 0, minWidth: 190 }} onMouseLeave={() => setSm(false)}>
          <div className="pal-g" style={{ padding: '4px 10px' }}>Sidebar</div>
          {[['full', PanelLeftClose, 'Show full'], ['icons', PanelLeft, 'Icons only'], ['hidden', PanelLeftOpen, 'Hide']].map(([id, I, l]) => <button key={id} className={`mi ${sideMode === id ? 'on' : ''}`} onClick={() => { setSideMode(id); setSm(false); }}><I size={15} /><span className="grow">{l}</span>{sideMode === id && <Check size={15} />}</button>)}
        </div>}
      </div>
      <button className="search" onClick={openPalette}><Search size={15} /><span className="hide-sm">Search assets, KPIs, artefacts, messages</span><span className="kbd">⌘K</span></button>
      {user.master ? (
        <div style={{ position: 'relative' }}>
          <button className="sel" onClick={() => setDm(v => !v)}><Database /><span className="hide-sm">{ctx.demo.company}</span><ChevronDown /></button>
          {dm && <div className="menu" style={{ top: 40, left: 0, maxHeight: '70vh', overflow: 'auto' }} onMouseLeave={() => setDm(false)}>
            <div className="pal-g" style={{ padding: '4px 10px' }}>Demo database</div>
            {DEMO_LIST.filter(d => allowed.includes(d.id)).map(d => <button key={d.id} className={`mi ${d.id === demoId ? 'on' : ''}`} onClick={() => { setDemo(d.id); setDm(false); }}><span className="grow"><b style={{ fontWeight: 600 }}>{d.company}</b><small className="muted" style={{ display: 'block' }}>{d.industry}</small></span>{d.id === demoId && <Check size={15} />}</button>)}
          </div>}
        </div>
      ) : <span className="sel hide-sm"><Database />{ctx.demo.company} · {ctx.demo.site}</span>}
      <div className="grow" />
      <span className="muted hide-sm" style={{ fontSize: 12, whiteSpace: 'nowrap' }} title="Data is generated and anchored to the demo clock">{anchor ? <>Demo clock · {fmtDate(ctx.db.anchor)}</> : <><span className="live" /> Live · {fmtTime(ctx.db.now)} IST</>}</span>
      <a className="ibtn" href="#/messages" aria-label="Messages"><Bell />{unread > 0 && <span className="badge">{unread}</span>}</a>
      {section !== 'copilot' && <button className="btn pri" onClick={ask}><Sparkles /><span className="hide-sm">Ask Copilot</span></button>}
    </header>
  );
}

/** Date range for a dashboard artefact: presets and a custom range. */
export function RangePicker() {
  const { ctx, range, setRange } = useApp();
  const [custom, setCustom] = useState(false);
  return <div className="row" style={{ position: 'relative' }}>
    <div className="seg">{RANGES.map(r => <button key={r.id} className={range.id === r.id ? 'on' : ''} onClick={() => setRange({ id: r.id })}>{r.label}</button>)}
      <button className={range.id === 'custom' ? 'on' : ''} onClick={() => setCustom(v => !v)} aria-label="Custom range" title="Custom range"><Calendar size={13} /></button></div>
    {custom && <div className="menu" style={{ top: 40, right: 0, padding: 12, minWidth: 280 }}>
      <div className="pal-g" style={{ padding: '0 0 6px' }}>Custom range</div>
      <CustomRange db={ctx.db} range={range} onApply={r => { setRange(r); setCustom(false); }} />
    </div>}
  </div>;
}
function CustomRange({ db, range, onApply }) {
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const [f, setF] = useState(range.from || iso(db.anchor - 14 * 864e5)); const [t, setT] = useState(range.to || iso(db.anchor));
  return <div className="row" style={{ flexWrap: 'wrap' }}>
    <input className="inp" type="date" value={f} min={iso(db.tsDay(0))} max={iso(db.anchor)} onChange={e => setF(e.target.value)} style={{ width: 130 }} />
    <input className="inp" type="date" value={t} min={iso(db.tsDay(0))} max={iso(db.anchor)} onChange={e => setT(e.target.value)} style={{ width: 130 }} />
    <button className="btn pri sm" onClick={() => onApply({ id: 'custom', from: f, to: t })}>Apply</button></div>;
}
export function pageTitle(route, ctx) {
  const [s, a] = route.split('/');
  if (s === 'artefactory' && a) return `Artefact ${a} · ${ctx.demo.company}`;
  return ({ messages: 'Messages', artefactory: 'Artefactory', autopilot: 'Autopilot', context: 'Context', settings: 'Settings' }[s] || 'Plant') + ` · ${ctx.demo.company}`;
}
