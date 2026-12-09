/**
 * Plant app database: artefacts (with versions), form submissions and setpoint decisions.
 * A JSON document store on disk (DATA_DIR, default ./data), written atomically.
 * Each demo is seeded once from the shared catalogue; later edits are never overwritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DEMOS } from '../web/src/shared/index.js';
import { seedAll, normaliseArtefact } from '../web/src/shared/artefacts.js';

const DIR = process.env.DATA_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
const FILE = path.join(DIR, 'plant-app.json');
const id = p => `${p}-${crypto.randomBytes(5).toString('hex')}`;

let db = { version: 1, artefacts: [], submissions: [], decisions: [], seeded: [] };
let timer = null;

function load() {
  try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch { /* first start */ }
  /* seed by artefact id: new catalogue items reach existing databases; an item removed by a user is never re-added */
  db.seededIds = db.seededIds || db.artefacts.map(a => a.id);
  const seeds = seedAll(DEMOS);
  /* catalogue items nobody has edited (same top version as the seed) follow catalogue updates */
  let refreshed = 0;
  for (const x of seeds) {
    const a = db.artefacts.find(y => y.id === x.id);
    if (a && !a.archived && a.versions[0]?.v === x.versions[0].v && a.versions[0]?.by === x.versions[0].by && JSON.stringify(a.spec) !== JSON.stringify(x.spec)) { a.spec = x.spec; a.name = x.name; refreshed++; }
  }
  if (refreshed) flush();
  const fresh = seeds.filter(x => !db.seededIds.includes(x.id) && !db.artefacts.find(a => a.id === x.id));
  if (fresh.length || Object.keys(DEMOS).some(d => !db.seeded.includes(d))) {
    db.artefacts.push(...fresh); db.seededIds.push(...fresh.map(x => x.id));
    db.seeded = [...new Set([...db.seeded, ...Object.keys(DEMOS)])];
    flush();
  }
}
function flush() {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, FILE);
  } catch (e) { console.error('store: could not write', e.message); }
}
const save = () => { clearTimeout(timer); timer = setTimeout(flush, 150); };
load();

export const storeInfo = () => ({ file: FILE, artefacts: db.artefacts.length, submissions: db.submissions.length, decisions: db.decisions.length });

export function listArtefacts({ demo, type } = {}) {
  return db.artefacts.filter(a => !a.archived && (!demo || a.demo === demo) && (!type || a.type === type));
}
export const getArtefact = aid => db.artefacts.find(a => a.id === aid) || null;

export function createArtefact({ id: wantId, demo, type, name, spec, owner, by, note }) {
  const d = DEMOS[demo]; if (!d) throw new Error(`unknown demo ${demo}`);
  const n = normaliseArtefact({ type, name, spec }, d); if (!n.ok) throw new Error(n.error);
  const aid = typeof wantId === 'string' && /^a-[a-z0-9]{6,20}$/.test(wantId) && !getArtefact(wantId) ? wantId : id('a');
  const a = { id: aid, ...n.value, demo, owner: owner || 'master', shared: ['master'], created: Date.now(),
    versions: [{ v: 1, by: by || 'Copilot', when: Date.now(), note: note || 'Created' }] };
  db.artefacts.unshift(a); save();
  return a;
}

export function addVersion(aid, { name, spec, note, by }) {
  const a = getArtefact(aid); if (!a) throw new Error('artefact not found');
  if (spec || name) {
    const n = normaliseArtefact({ type: a.type === 'dash' ? 'dashboard' : a.type, name: name || a.name, spec: spec || a.spec }, DEMOS[a.demo]);
    if (!n.ok) throw new Error(n.error);
    a.name = n.value.name; a.spec = n.value.spec;
  }
  a.versions.unshift({ v: a.versions[0].v + 1, by: by || 'Copilot', when: Date.now(), note: note || 'Updated' });
  save();
  return a;
}

export function archiveArtefact(aid, by) {
  const a = getArtefact(aid); if (!a) throw new Error('artefact not found');
  a.archived = { by: by || 'user', when: Date.now() }; save();
  return { id: aid, archived: true };
}

export function submitForm(aid, { values, by }) {
  const a = getArtefact(aid); if (!a || a.type !== 'form') throw new Error('form not found');
  if (!values || typeof values !== 'object') throw new Error('values must be an object');
  const s = { id: id('sub'), artefact: aid, demo: a.demo, values, by: by || 'user', at: Date.now(), ref: `${a.demo.toUpperCase()}-${String(db.submissions.filter(x => x.artefact === aid).length + 1).padStart(4, '0')}` };
  db.submissions.unshift(s); db.submissions = db.submissions.slice(0, 5000); save();
  return s;
}
export const listSubmissions = aid => db.submissions.filter(s => s.artefact === aid);

export function decideSetpoint({ demo, asset, tag, status, by, note }) {
  if (!DEMOS[demo]) throw new Error(`unknown demo ${demo}`);
  if (!['approved', 'rejected', 'applied', 'proposed'].includes(status)) throw new Error('status must be approved, rejected, applied or proposed');
  const d = { id: id('sp'), demo, asset, tag, status, by: by || 'user', note: note || '', at: Date.now() };
  db.decisions.unshift(d); save();
  return d;
}
export function setpointsFor(demo) {
  const d = DEMOS[demo]; if (!d) throw new Error(`unknown demo ${demo}`);
  return (d.setpoints || []).map(s => { const last = db.decisions.find(x => x.demo === demo && x.asset === s.asset && x.tag === s.tag); return { ...s, status: last ? last.status : s.status || 'proposed', decided: last || null }; });
}

/* ---------- Accounts: one master (admin) from the environment, and the demo ids it creates ---------- */
const ADMIN = { username: (process.env.ADMIN_USER || 'faclon').toLowerCase(), password: process.env.ADMIN_PASSWORD || 'Demo@2026' };
const SESSION_MS = 14 * 864e5;
db.accounts = db.accounts || []; db.sessions = db.sessions || {}; db.authLog = db.authLog || [];
const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const pub = a => ({ id: a.id, username: a.username, name: a.name, company: a.company || '', demos: a.demos, disabled: !!a.disabled, created: a.created, by: a.by, expires: a.expires || null, lastLogin: a.lastLogin || null, logins: a.logins || 0, role: 'demo' });
const adminPub = () => ({ id: 'master', username: ADMIN.username, name: 'Master', demos: ['*'], role: 'admin' });
/* The master password: the one the master set on the Admin page (kept as a hash on disk), else the start value. */
const adminOk = pw => (db.adminPw ? same(hashPw(pw, db.adminPw.salt), db.adminPw.hash) : same(hashPw(pw, 'm'), hashPw(ADMIN.password, 'm')));
export const adminInfo = () => ({ ownPassword: !!db.adminPw, changed: db.adminPw?.at || null });
export function setAdminPassword({ current, next }, keepToken) {
  if (!adminOk(current)) throw new Error('The current password is not correct.');
  if (String(next || '').length < 10) throw new Error('The new master password needs 10 characters or more.');
  const salt = crypto.randomBytes(12).toString('hex'); db.adminPw = { salt, hash: hashPw(next, salt), at: Date.now() };
  for (const [t, x] of Object.entries(db.sessions)) if (x.id === 'master' && t !== keepToken) delete db.sessions[t];
  log({ ev: 'update', ok: true, username: ADMIN.username, target: ADMIN.username, why: 'master password changed' }); return { ok: true };
}
function log(e) { db.authLog.unshift({ t: Date.now(), ...e }); if (db.authLog.length > 3000) db.authLog.length = 3000; save(); }

export function login({ username, password, ip, ua }) {
  const u = String(username || '').trim().toLowerCase(); let acc = null;
  if (u === ADMIN.username) { if (adminOk(password)) acc = adminPub(); }
  else {
    const a = db.accounts.find(x => x.username === u);
    if (a && same(hashPw(password, a.salt), a.hash)) {
      if (a.disabled) { log({ ev: 'login', ok: false, username: u, ip, ua, why: 'Id is switched off' }); return { error: 'This id is switched off. Ask the person who gave it to you.' }; }
      if (a.expires && Date.now() > a.expires) { log({ ev: 'login', ok: false, username: u, ip, ua, why: 'Id has expired' }); return { error: 'This id has expired. Ask the person who gave it to you.' }; }
      a.lastLogin = Date.now(); a.logins = (a.logins || 0) + 1; acc = pub(a);
    }
  }
  if (!acc) { log({ ev: 'login', ok: false, username: u.slice(0, 60), ip, ua, why: 'Wrong username or password' }); return { error: 'That username and password do not match. Check them and try again.' }; }
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = { id: acc.id, exp: Date.now() + SESSION_MS };
  log({ ev: 'login', ok: true, username: acc.username, role: acc.role, ip, ua });
  return { token, account: acc };
}
export function sessionOf(token) {
  const s = token && db.sessions[token]; if (!s) return null;
  if (Date.now() > s.exp) { delete db.sessions[token]; save(); return null; }
  if (s.id === 'master') return adminPub();
  const a = db.accounts.find(x => x.id === s.id); return a && !a.disabled && !(a.expires && Date.now() > a.expires) ? pub(a) : null;
}
export function logout(token, ip) { const a = sessionOf(token); if (a) log({ ev: 'logout', ok: true, username: a.username, role: a.role, ip }); delete db.sessions[token]; save(); return { ok: true }; }
const dropSessions = id => { for (const [t, s] of Object.entries(db.sessions)) if (s.id === id) delete db.sessions[t]; };
const cleanDemos = d => (Array.isArray(d) && d.length && !d.includes('*') ? [...new Set(d.filter(x => DEMOS[x]))] : ['*']);
export const listAccounts = () => db.accounts.map(pub);
export function createAccount({ username, name, company, password, demos, days }, by) {
  const u = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(u)) throw new Error('The username needs 3 to 32 characters: letters, numbers, dot, dash or underscore.');
  if (u === ADMIN.username || db.accounts.find(a => a.username === u)) throw new Error('This username is already in use.');
  if (String(password || '').length < 8) throw new Error('The password needs 8 characters or more.');
  const d = cleanDemos(demos); if (!d.length) throw new Error('Select one demo or more.');
  const salt = crypto.randomBytes(12).toString('hex');
  const a = { id: id('acc'), username: u, name: String(name || u).slice(0, 80), company: String(company || '').slice(0, 80), salt, hash: hashPw(password, salt), demos: d, created: Date.now(), by, expires: Number(days) > 0 ? Date.now() + Number(days) * 864e5 : null };
  db.accounts.push(a); log({ ev: 'create', ok: true, username: by, target: u, why: d.includes('*') ? 'All demos' : `${d.length} demos` }); return pub(a);
}
export function updateAccount(aid, { password, demos, disabled, name, company, days }, by) {
  const a = db.accounts.find(x => x.id === aid); if (!a) throw new Error('This id does not exist.');
  const what = [];
  if (password != null) { if (String(password).length < 8) throw new Error('The password needs 8 characters or more.'); a.salt = crypto.randomBytes(12).toString('hex'); a.hash = hashPw(password, a.salt); dropSessions(a.id); what.push('new password'); }
  if (demos != null) { a.demos = cleanDemos(demos); what.push('demos changed'); }
  if (disabled != null) { a.disabled = !!disabled; if (a.disabled) dropSessions(a.id); what.push(a.disabled ? 'switched off' : 'switched on'); }
  if (name != null) a.name = String(name).slice(0, 80); if (company != null) a.company = String(company).slice(0, 80);
  if (days !== undefined) { a.expires = Number(days) > 0 ? Date.now() + Number(days) * 864e5 : null; what.push(a.expires ? `expires in ${days} days` : 'no expiry'); }
  log({ ev: 'update', ok: true, username: by, target: a.username, why: what.join(', ') }); return pub(a);
}
export function deleteAccount(aid, by) {
  const i = db.accounts.findIndex(x => x.id === aid); if (i < 0) throw new Error('This id does not exist.');
  const [a] = db.accounts.splice(i, 1); dropSessions(a.id); log({ ev: 'delete', ok: true, username: by, target: a.username }); return { ok: true };
}
export const authLog = (n = 500) => db.authLog.slice(0, n);
