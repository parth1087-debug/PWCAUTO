/* Admin: the master id makes the ids that other people use, gives each id its demos, and reads the sign-in log. */
import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Copy, UserPlus, KeyRound, RefreshCw, Power, Check, Search, Download, Upload } from 'lucide-react';
import { useApp } from '../App.jsx';
import { PageHead, Tag, Card, Seg, Empty } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { DEMO_LIST, fmtDateTime, fmtRel } from '../lib/data.js';

const DAY = 864e5;
const newPw = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; const a = crypto.getRandomValues(new Uint32Array(10)); return 'Fl-' + [...a].map(x => c[x % c.length]).join(''); };
const demoText = a => (a.demos.includes('*') ? `All ${DEMO_LIST.length} demos` : a.demos.length === 1 ? DEMO_LIST.find(d => d.id === a.demos[0])?.name || a.demos[0] : `${a.demos.length} demos`);
const device = ua => (!ua ? '—' : /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Other') + (/Edg\//.test(ua || '') ? ' · Edge' : /Chrome\//.test(ua || '') ? ' · Chrome' : /Firefox\//.test(ua || '') ? ' · Firefox' : /Safari\//.test(ua || '') ? ' · Safari' : '');
const EV = { login: 'Sign-in', logout: 'Sign-out', create: 'Id created', update: 'Id changed', delete: 'Id deleted' };

export default function Admin() {
  const { toast, account } = useApp();
  const [data, setData] = useState(null); const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', company: '', username: '', password: newPw(), all: true, demos: [], days: 0 });
  const [busy, setBusy] = useState(false); const [made, setMade] = useState(null); const [dq, setDq] = useState('');
  const [lf, setLf] = useState('all'); const [who, setWho] = useState(''); const [edit, setEdit] = useState(null);
  const load = useCallback(() => api.accounts().then(d => { setData(d); setErr(''); }).catch(e => setErr(e.status === 403 ? 'Sign in again with the master id to see this page.' : 'The server did not answer. The ids are kept on the server, so this page needs it.')), []);
  useEffect(() => { load(); const i = setInterval(load, 20000); return () => clearInterval(i); }, [load]);
  const link = typeof location !== 'undefined' ? location.origin + '/' : '';
  const share = m => `Faclon Connected Plant demo\nLink: ${link}\nUsername: ${m.username}\nPassword: ${m.password}`;
  const copy = (t, msg) => navigator.clipboard?.writeText(t).then(() => toast(msg), () => toast('The browser did not allow the copy.'));
  const act = (p, msg) => p.then(() => { toast(msg); load(); }).catch(e => toast(e.message));
  const create = () => {
    setBusy(true);
    api.createAccount({ name: f.name.trim(), company: f.company.trim(), username: f.username.trim(), password: f.password, demos: f.all ? ['*'] : f.demos, days: f.days })
      .then(a => { setMade({ ...a, password: f.password }); setF({ name: '', company: '', username: '', password: newPw(), all: true, demos: [], days: 0 }); load(); })
      .catch(e => toast(e.message)).finally(() => setBusy(false));
  };
  /* Backup and restore of the whole app database (ids, artefacts with versions, form entries, decisions). */
  const fileRef = useRef(null);
  const backup = () => api.exportStore().then(v => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(v)], { type: 'application/json' }));
    const el = Object.assign(document.createElement('a'), { href: url, download: `plant-app-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`Backup saved: ${v.accounts?.length || 0} ids, ${v.artefacts?.length || 0} artefacts.`);
  }).catch(e => toast(e.message));
  const restore = e => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
    file.text().then(t => JSON.parse(t)).then(v => {
      if (!window.confirm(`Replace the app database with this backup (${v.accounts?.length ?? '?'} ids, ${v.artefacts?.length ?? '?'} artefacts)? Changes made since the backup are lost.`)) return;
      return api.importStore(v).then(r => { toast(`Restored: ${r.accounts} ids, ${r.artefacts} artefacts.`); load(); });
    }).catch(err => toast(err.message || 'This file is not a backup.'));
  };
  const accs = data?.accounts || [], log = data?.log || [];
  const now = Date.now(), wk = log.filter(l => now - l.t < 7 * DAY);
  const shared = useMemo(() => (accs.some(a => a.demos.includes('*')) ? DEMO_LIST.length : new Set(accs.flatMap(a => a.demos)).size), [accs]);
  const live = a => !a.disabled && !(a.expires && now > a.expires);
  const rows = log.filter(l => (lf === 'all' || (lf === 'in' && l.ev === 'login' && l.ok) || (lf === 'fail' && !l.ok) || (lf === 'chg' && ['create', 'update', 'delete'].includes(l.ev))) && (!who || l.username === who || l.target === who));
  const demosShown = DEMO_LIST.filter(d => !dq.trim() || `${d.name} ${d.company} ${d.industry}`.toLowerCase().includes(dq.trim().toLowerCase()));
  const canMake = f.username.trim().length >= 3 && f.password.length >= 8 && (f.all || f.demos.length > 0);

  return (
    <div className="page">
      <PageHead title="Admin · ids and access" sub={`You are the master id (${account?.username}). Make an id for each person, give it the demos they can open, and read who signed in. To stop an id, switch it off: the id and its log stay. A demo id never sees this page or the Master user.`}>
        <button className="btn" onClick={backup} title="Download all ids, artefacts and entries as one file"><Download />Backup</button>
        <button className="btn" onClick={() => fileRef.current?.click()} title="Replace the app database with a backup file"><Upload />Restore</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={restore} />
        <button className="btn" onClick={load}><RefreshCw />Refresh</button>
      </PageHead>
      {err && <div className="err" role="alert" style={{ marginBottom: 14 }}>{err}</div>}
      <div className="kpis">{[
        ['Ids created', accs.length, `${accs.filter(live).length} active`], ['Demos shared', shared, `of ${DEMO_LIST.length} demos`],
        ['Sign-ins, 7 days', wk.filter(l => l.ev === 'login' && l.ok && l.role !== 'admin').length, 'by demo ids'], ['People active, 7 days', new Set(wk.filter(l => l.ev === 'login' && l.ok && l.role !== 'admin').map(l => l.username)).size, `of ${accs.length} ids`],
        ['Failed tries, 7 days', wk.filter(l => l.ev === 'login' && !l.ok).length, 'wrong password or id off'], ['Never signed in', accs.filter(a => !a.logins).length, 'ids not used yet'],
      ].map(k => <div key={k[0]} className="kpi"><div className="l">{k[0]}</div><div className="v">{k[1]}</div><div className="f">{k[2]}</div></div>)}</div>

      <div className="grid g21">
        <Card title="Ids" sub="one id for each person or customer · select the key to set a new password" flush>
          {!accs.length ? <Empty>No id yet. Make the first one on the right.</Empty> :
          <table className="t"><thead><tr><th>Person</th><th>Username</th><th>Demos</th><th>Last sign-in</th><th style={{ textAlign: 'right' }}>Sign-ins</th><th>Status</th><th /></tr></thead><tbody>
            {accs.map(a => <React.Fragment key={a.id}><tr>
              <td><b>{a.name}</b>{a.company && <div className="muted" style={{ fontSize: 12 }}>{a.company}</div>}</td>
              <td className="mono">{a.username}</td>
              <td><Tag c={a.demos.includes('*') ? 'brand' : ''}>{demoText(a)}</Tag></td>
              <td className="muted">{a.lastLogin ? fmtRel(a.lastLogin) : 'Never'}</td>
              <td style={{ textAlign: 'right' }} className="mono">{a.logins}</td>
              <td>{a.disabled ? <Tag c="warn">Switched off</Tag> : a.expires && now > a.expires ? <Tag c="bad">Expired</Tag> : <Tag c="good">Active</Tag>}{a.expires && now <= a.expires && <div className="muted" style={{ fontSize: 11.5 }}>until {fmtDateTime(a.expires)}</div>}</td>
              <td><div className="row" style={{ gap: 2, justifyContent: 'flex-end' }}>
                <button className="ibtn" title="Demos and password" onClick={() => setEdit(edit?.id === a.id ? null : { id: a.id, password: '', all: a.demos.includes('*'), demos: a.demos.includes('*') ? [] : a.demos })}><KeyRound /></button>
                <button className="ibtn" title={a.disabled ? 'Switch on' : 'Switch off'} onClick={() => act(api.updateAccount(a.id, { disabled: !a.disabled }), a.disabled ? `${a.username} is on again.` : `${a.username} is off. Its sessions are closed.`)}><Power /></button>
                <button className="ibtn" title="See its log" onClick={() => { setWho(who === a.username ? '' : a.username); setLf('all'); }}><Search /></button>
              </div></td></tr>
              {edit?.id === a.id && <tr><td colSpan={7} style={{ background: 'var(--bg-2)' }}>
                <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div><label className="muted" style={{ fontSize: 12, display: 'block' }}>New password (empty: no change)</label><div className="row" style={{ gap: 4 }}><input className="inp" style={{ width: 190 }} value={edit.password} onChange={e => setEdit({ ...edit, password: e.target.value })} /><button className="btn" onClick={() => setEdit({ ...edit, password: newPw() })}>Make one</button></div></div>
                  <div><label className="muted" style={{ fontSize: 12, display: 'block' }}>Demos</label><Seg value={edit.all ? 'all' : 'some'} options={[{ id: 'all', label: 'All demos' }, { id: 'some', label: `Selected · ${edit.demos.length}` }]} onChange={v => setEdit({ ...edit, all: v === 'all' })} /></div>
                  <button className="btn pri" disabled={(!!edit.password && edit.password.length < 8) || (!edit.all && !edit.demos.length)} onClick={() => { const pw = edit.password; act(api.updateAccount(a.id, { ...(pw ? { password: pw } : {}), demos: edit.all ? ['*'] : edit.demos }).then(() => { if (pw) copy(share({ username: a.username, password: pw }), 'Saved. The new sign-in text is copied.'); setEdit(null); }), 'Saved.'); }}><Check />Save</button>
                </div>
                {!edit.all && <DemoPick value={edit.demos} onChange={d => setEdit({ ...edit, demos: d })} list={DEMO_LIST} />}
              </td></tr>}
            </React.Fragment>)}
          </tbody></table>}
        </Card>

        <Card title="Make an id" sub="the person gets the link, the username and the password">
          {made && <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 12, marginBottom: 14, background: 'var(--bg-2)' }}>
            <b>The id {made.username} is ready.</b><div className="muted" style={{ fontSize: 12.5, margin: '2px 0 8px' }}>Copy the password now. It is not shown again.</div>
            <pre className="mono" style={{ fontSize: 12.5, margin: 0, whiteSpace: 'pre-wrap' }}>{share(made)}</pre>
            <div className="row" style={{ gap: 8, marginTop: 10 }}><button className="btn pri" onClick={() => copy(share(made), 'The sign-in text is copied.')}><Copy />Copy to share</button><button className="btn" onClick={() => setMade(null)}>Done</button></div>
          </div>}
          <label className="muted" style={{ fontSize: 12 }}>Name of the person</label><input className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="For example: Rahul Mehta" />
          <label className="muted" style={{ fontSize: 12, marginTop: 10, display: 'block' }}>Company</label><input className="inp" value={f.company} onChange={e => setF({ ...f, company: e.target.value })} placeholder="For example: Prince Pipes" />
          <label className="muted" style={{ fontSize: 12, marginTop: 10, display: 'block' }}>Username</label><input className="inp" value={f.username} onChange={e => setF({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })} placeholder="For example: rahul.prince" autoComplete="off" />
          <label className="muted" style={{ fontSize: 12, marginTop: 10, display: 'block' }}>Password · 8 characters or more</label>
          <div className="row" style={{ gap: 6 }}><input className="inp mono" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} autoComplete="off" /><button className="btn" onClick={() => setF({ ...f, password: newPw() })} title="Make a new password"><RefreshCw /></button></div>
          <label className="muted" style={{ fontSize: 12, marginTop: 10, display: 'block' }}>Demos this id can open</label>
          <Seg value={f.all ? 'all' : 'some'} options={[{ id: 'all', label: `All ${DEMO_LIST.length} demos` }, { id: 'some', label: `Selected · ${f.demos.length}` }]} onChange={v => setF({ ...f, all: v === 'all' })} />
          {!f.all && <><label className="search u-search" style={{ marginTop: 8 }}><Search size={14} /><input value={dq} onChange={e => setDq(e.target.value)} placeholder="Search a demo" aria-label="Search a demo" /></label><DemoPick value={f.demos} onChange={d => setF({ ...f, demos: d })} list={demosShown} /></>}
          <label className="muted" style={{ fontSize: 12, marginTop: 10, display: 'block' }}>Access ends</label>
          <Seg value={f.days} options={[{ id: 0, label: 'Never' }, { id: 7, label: '7 days' }, { id: 30, label: '30 days' }, { id: 90, label: '90 days' }]} onChange={v => setF({ ...f, days: v })} />
          <button className="btn pri" style={{ marginTop: 16, width: '100%', justifyContent: 'center' }} onClick={create} disabled={!canMake || busy}><UserPlus />{busy ? 'Making the id…' : 'Make the id'}</button>
          <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>No demo id gets the Master user, this page or the presenter guide.</div>
        </Card>
      </div>

      <Card title="Access log" sub={`${rows.length} entries${who ? ' · ' + who : ''} · sign-ins, failed tries and changes to ids · newest first`} flush style={{ marginTop: 16 }}
        actions={<div className="row" style={{ gap: 8 }}>{who && <button className="btn" onClick={() => setWho('')}>All ids</button>}<Seg value={lf} options={[{ id: 'all', label: 'All' }, { id: 'in', label: 'Sign-ins' }, { id: 'fail', label: 'Failed' }, { id: 'chg', label: 'Changes' }]} onChange={setLf} /></div>}>
        {!rows.length ? <Empty>No entry for this filter.</Empty> :
        <div style={{ maxHeight: 460, overflow: 'auto' }}><table className="t"><thead><tr><th>Time</th><th>Event</th><th>Id</th><th>Result</th><th>Device</th><th>IP address</th></tr></thead><tbody>
          {rows.slice(0, 300).map((l, i) => <tr key={l.t + '-' + i}>
            <td className="mono" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(l.t)}</td><td>{EV[l.ev] || l.ev}</td>
            <td className="mono">{l.target || l.username}{l.role === 'admin' && <span className="muted"> · master</span>}{l.target && <span className="muted"> · by {l.username}</span>}</td>
            <td>{l.ok ? (l.why ? <span className="muted">{l.why}</span> : <Tag c="good">OK</Tag>) : <Tag c="bad">{l.why || 'Failed'}</Tag>}</td>
            <td className="muted">{device(l.ua)}</td><td className="mono muted">{l.ip || '—'}</td></tr>)}
        </tbody></table></div>}
      </Card>
    </div>
  );
}

function DemoPick({ value, onChange, list }) {
  const tog = id => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  return <div style={{ maxHeight: 220, overflow: 'auto', border: '1px solid var(--line)', borderRadius: 8, marginTop: 8, padding: 4 }}>
    {list.map(d => <label key={d.id} className="row" style={{ gap: 8, padding: '5px 8px', fontSize: 13, cursor: 'pointer' }}><input type="checkbox" checked={value.includes(d.id)} onChange={() => tog(d.id)} /><span className="grow ellipsis">{d.name}</span><span className="muted ellipsis" style={{ fontSize: 12, maxWidth: '45%' }}>{d.company}</span></label>)}
    {!list.length && <div className="muted" style={{ padding: 8, fontSize: 12.5 }}>No demo matches.</div>}
  </div>;
}

