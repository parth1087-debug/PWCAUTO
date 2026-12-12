/* Capture a screenshot of every screen for every plant into web/public/shots/, with a manifest (index.json).
   Run against a local server that serves the built app:  node mcp/server.mjs --http 8799  then  node web/scripts/shots.mjs
   The MCP tools list_screenshots and get_screenshot serve these files. Re-run after UI changes. */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // resolves the globally installed Playwright
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const U = process.env.SHOTS_URL || 'http://localhost:8799/';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/shots');
const W = 1600, H = 900, WORKERS = 4;
const ONLY = process.env.SHOTS_DEMOS ? process.env.SHOTS_DEMOS.split(',') : null;

const b = await chromium.launch();
const boot = await b.newPage(); await boot.goto(U);
const arts = await boot.evaluate(u => fetch(u + 'api/artefacts').then(r => r.json()), U);
const status = await boot.evaluate(u => fetch(u + 'api/status').then(r => r.json()), U);
const demos = (ONLY || status.demos);
/* sign in with the master id (ADMIN_USER / ADMIN_PASSWORD of the server) */
const login = await boot.evaluate(([u, n, pw]) => fetch(u + 'api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: n, password: pw }) }).then(r => r.json()), [U, process.env.ADMIN_USER || 'faclon', process.env.ADMIN_PASSWORD || 'Demo@2026']);
if (!login.token) throw new Error('Sign-in failed: ' + JSON.stringify(login));
const AUTH = JSON.stringify({ token: login.token, account: login.account, at: Date.now() });
await boot.close();

const KIND = a => (a.type === 'dash' ? ({ mimic: 'process view', twin: 'asset twin', realtime: 'real-time monitor', setpoints: 'setpoint board', rca: 'RCA board' }[a.spec?.view] || 'dashboard') : { html: 'html report', form: 'form', xlsx: 'sheet', pptx: 'presentation', docx: 'document' }[a.type] || a.type);
const PAGES = [
  ['copilot', 'Copilot home', 'page'], ['messages', 'Messages and approvals', 'page'], ['artefactory', 'Artefactory library', 'page'], ['autopilot', 'Autopilot workflows', 'page'],
  ['context/connectors', 'Context · all connectors', 'page'], ['context/uns', 'Context · UNS connector and ontology', 'page'], ['context/policies', 'Context · UNS policies', 'page'], ['context/erp', 'Context · ERP connector', 'page'], ['context/historian', 'Context · Historian connector', 'page'], ['context/lims', 'Context · LIMS connector', 'page'], ['context/mes', 'Context · MES connector', 'page'], ['context/cmms', 'Context · CMMS connector', 'page'], ['context/m365', 'Context · Microsoft 365 connector', 'page'], ['context/deepsense', 'Context · Deepsense connector (ML models)', 'page'], ['context/bruce', 'Context · Bruce connector (skills)', 'page'], ['context/bruce/graphs', 'Context · Bruce knowledge graphs', 'page'], ['context/bruce/docs', 'Context · Bruce embedded documents', 'page'], ['context/forge', 'Context · Forge deployment', 'page'], ['settings/agents', 'Settings · agents', 'page'],
];
const jobs = [];
for (const d of demos) {
  for (const [route, title, kind] of PAGES) jobs.push({ demo: d, id: `${d}/page-${route.replace('/', '-')}`, route, title, kind, section: null });
  for (const a of arts.filter(x => x.demo === d)) jobs.push({ demo: d, id: `${d}/${a.id.slice(d.length + 1)}`, route: 'artefactory/' + a.id, title: a.name, kind: KIND(a), section: a.spec?.section && a.spec.section !== 'none' ? a.spec.section : null, artefact: a.id, wait: a.spec?.view === 'mimic' || a.type === 'html' ? 2000 : 1500 });
}
jobs.push({ demo: 'app', id: 'app/login', route: '', title: 'Sign-in page', kind: 'page', login: true }, { demo: 'app', id: 'app/presenter-guide', route: 'guide', title: 'Presenter guide', kind: 'page' });
console.log('screens', jobs.length, 'plants', demos.length);

const names = Object.fromEntries((status.demos || []).map(d => [d, d]));
const manifest = []; let done = 0, failed = 0;
async function worker() {
  const ctx = await b.newContext({ viewport: { width: W, height: H } }); const p = await ctx.newPage();
  await p.goto(U); await p.evaluate(a => { localStorage.setItem('pwc-cpi.auth', a); localStorage.setItem('pwc-cpi.user', '"master"'); localStorage.setItem('pwc-cpi.theme', '"light"'); localStorage.setItem('pwc-cpi.sidemode', '"full"'); }, AUTH);
  let cur = null;
  for (;;) { const j = jobs.shift(); if (!j) break;
    try {
      if (j.login) { await p.evaluate(() => localStorage.removeItem('pwc-cpi.auth')); await p.goto(U + '#/'); await p.reload(); }
      else { if (j.demo !== 'app' && cur !== j.demo) { cur = j.demo; }
        await p.evaluate(d => { localStorage.setItem('pwc-cpi.demo', JSON.stringify(d === 'app' ? 'auto' : d)); localStorage.setItem('pwc-cpi.user', JSON.stringify(d === 'app' ? 'master' : d)); }, j.demo);
        await p.evaluate(a => localStorage.setItem('pwc-cpi.auth', a), AUTH); await p.goto(U + '#/' + j.route); await p.reload(); }
      await p.waitForFunction(() => !document.querySelector('.mimic-loading,.page-loading,.boot,.help-loading'), null, { timeout: 20000 }).catch(() => {}); // boards and pages load on demand
      await p.waitForTimeout(j.wait || 1300);
      const file = path.join(OUT, j.id + '.jpg'); fs.mkdirSync(path.dirname(file), { recursive: true });
      await p.screenshot({ path: file, type: 'jpeg', quality: 72 });
      manifest.push({ id: j.id, demo: j.demo, title: j.title, kind: j.kind, section: j.section || undefined, artefact: j.artefact, route: '#/' + j.route, file: `shots/${j.id}.jpg`, width: W, height: H, bytes: fs.statSync(file).size });
    } catch (e) { failed++; console.log('failed', j.id, e.message.slice(0, 80)); }
    if (++done % 50 === 0) console.log(done);
  }
  await ctx.close();
}
await Promise.all(Array.from({ length: WORKERS }, worker));
/* with SHOTS_DEMOS, keep the screens of the other demos from the old manifest */
if (ONLY) { try { const old = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')).screens || []; const redone = new Set([...ONLY, 'app']); manifest.push(...old.filter(x => !redone.has(x.demo))); } catch { /* no old manifest */ } }
manifest.sort((a, b2) => a.id.localeCompare(b2.id));
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ generated: new Date().toISOString(), base: 'https://plant-copilot.us.iosense.io/', count: manifest.length, screens: manifest }));
console.log('done', manifest.length, 'failed', failed, 'MB', (manifest.reduce((n, m) => n + m.bytes, 0) / 1e6).toFixed(1));
await b.close();
