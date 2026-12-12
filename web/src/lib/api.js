/* Client for the plant app database on the server (artefacts, forms, setpoints, data sources).
   When the server is not reachable (offline single-file build), callers fall back to local state. */
import { LIVE_BASE } from './live.js';

let token = null;
let artTag = null;
/** The session token of the signed-in id. It goes with each request. */
export const setToken = t => { if ((t || null) !== token) artTag = null; token = t || null; };
async function req(path, opts = {}) {
  const r = await fetch(LIVE_BASE + path, { cache: 'no-store', ...opts, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) } });
  let body = null; try { body = await r.json(); } catch { /* empty */ }
  if (!r.ok) throw Object.assign(new Error(body?.error || `Server answered ${r.status}`), { status: r.status });
  return body;
}
const post = (path, v) => req(path, { method: 'POST', body: JSON.stringify(v) });

export const api = {
  /* Reloaded every 10 s: sends the last ETag, and gets null (304) when nothing changed. */
  listArtefacts: async () => {
    const r = await fetch(LIVE_BASE + '/api/artefacts', { cache: 'no-store', headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(artTag ? { 'If-None-Match': artTag } : {}) } });
    if (r.status === 304) return null;
    let body = null; try { body = await r.json(); } catch { /* empty */ }
    if (!r.ok) throw Object.assign(new Error(body?.error || `Server answered ${r.status}`), { status: r.status });
    artTag = r.headers.get('ETag'); return body;
  },
  createArtefact: a => post('/api/artefacts', a),
  addVersion: (id, v) => post(`/api/artefacts/${id}/versions`, v),
  archive: (id, by) => post(`/api/artefacts/${id}/archive`, { by }),
  submit: (id, values, by) => post(`/api/artefacts/${id}/submissions`, { values, by }),
  submissions: id => req(`/api/artefacts/${id}/submissions`),
  setpoints: demo => req(`/api/setpoints?demo=${encodeURIComponent(demo)}`),
  decide: v => post('/api/setpoints', v),
  login: (username, password) => post('/api/login', { username, password }),
  me: () => req('/api/me'),
  logout: () => post('/api/logout', {}),
  accounts: () => req('/api/admin/accounts'),
  exportStore: () => req('/api/admin/export'),
  importStore: v => post('/api/admin/import', v),
  createAccount: v => post('/api/admin/accounts', v),
  updateAccount: (id, v) => post(`/api/admin/accounts/${id}`, v),
};
