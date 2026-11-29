/* Check: node web/src/shared/autopilot.check.mjs
   Builds the Autopilot catalogue for every demo and asserts it is complete and clean. */
import { DEMOS, createDB } from './index.js';
import { workflowsFor, summarise, templatesFor, FAMILIES, DOMAINS, LEVELS, STEP_KINDS } from './autopilot.js';
import { POLICIES } from './common.js';

let fail = 0;
const bad = (demo, msg) => { fail++; console.error(`✗ ${demo}: ${msg}`); };
const famIds = FAMILIES.map(f => f.id);
const polIds = new Set(POLICIES.map(p => p.id));

for (const demo of Object.values(DEMOS)) {
  const db = createDB(demo, { anchor: '2026-11-29T09:00:00+05:30' });
  const wfs = workflowsFor(demo, db);
  const again = workflowsFor(demo, db);
  if (JSON.stringify(wfs) !== JSON.stringify(again)) bad(demo.id, 'not deterministic');
  if (wfs.length < 12) bad(demo.id, `only ${wfs.length} workflows`);
  if (wfs.length > 24) bad(demo.id, `${wfs.length} workflows is too many to read`);
  const text = JSON.stringify(wfs);
  for (const w of ['undefined', 'NaN', '[object Object]', 'null null']) if (text.includes(w)) bad(demo.id, `text contains "${w}" near: ${text.slice(Math.max(0, text.indexOf(w) - 90), text.indexOf(w) + 40)}`);
  const agents = new Set(demo.agents.map(a => a.name));
  const counts = Object.fromEntries(famIds.map(f => [f, wfs.filter(w => w.family === f).length]));
  for (const f of famIds) if (!counts[f]) bad(demo.id, `family ${f} is empty`);
  const ids = new Set();
  for (const w of wfs) {
    if (ids.has(w.id)) bad(demo.id, `duplicate id ${w.id}`); ids.add(w.id);
    if (!famIds.includes(w.family)) bad(demo.id, `${w.name}: unknown family ${w.family}`);
    if (!DOMAINS.find(d => d.id === w.domain)) bad(demo.id, `${w.name}: unknown domain ${w.domain}`);
    if (!LEVELS[w.level]) bad(demo.id, `${w.name}: unknown level ${w.level}`);
    if (!w.purpose || !w.trigger.text || !w.trigger.conditions.length) bad(demo.id, `${w.name}: no purpose or trigger`);
    if (w.steps[0].kind !== 'trigger' || w.steps.length < 4) bad(demo.id, `${w.name}: bad steps`);
    if (!agents.has(w.agent)) bad(demo.id, `${w.name}: agent "${w.agent}" is not in the demo`);
    for (const s of w.steps) {
      if (!STEP_KINDS[s.kind]) bad(demo.id, `${w.name}: step kind ${s.kind}`);
      if (s.kind === 'agent' && !agents.has(s.who)) bad(demo.id, `${w.name}: step agent "${s.who}" is not in the demo`);
      if (s.policy && !polIds.has(s.policy)) bad(demo.id, `${w.name}: policy ${s.policy}`);
      if (!s.text || !s.who) bad(demo.id, `${w.name}: empty step`);
    }
    for (const g of w.guardrails) if (!polIds.has(g)) bad(demo.id, `${w.name}: guardrail ${g}`);
    if (!w.guardrails.includes('P-01')) bad(demo.id, `${w.name}: no P-01 guardrail`);
    if (w.level === 'approve' && !w.steps.some(s => s.kind === 'approval')) bad(demo.id, `${w.name}: acts with approval but has no gate`);
    if (w.status !== 'draft') {
      if (w.runs.length < 3 || w.runs.length > 6) bad(demo.id, `${w.name}: ${w.runs.length} runs`);
      if (!(w.stats.runs30 > 0) || !(w.stats.success >= 88 && w.stats.success <= 100)) bad(demo.id, `${w.name}: stats ${JSON.stringify(w.stats)}`);
      for (const r of w.runs) {
        if (r.start > db.now || (r.end && r.end < r.start)) bad(demo.id, `${w.name}: run times ${r.id}`);
        if (r.steps.length !== w.steps.length) bad(demo.id, `${w.name}: run timeline length`);
      }
      for (let i = 1; i < w.runs.length; i++) if (w.runs[i].start >= w.runs[i - 1].start) bad(demo.id, `${w.name}: runs not in time order`);
    }
    if (w.sched && (!w.next.t || w.next.t <= db.now) && !/batch/i.test(w.sched[3])) bad(demo.id, `${w.name}: no next run`);
  }
  const s = summarise(wfs);
  if (s.running < 1) bad(demo.id, 'no run is Running');
  if (s.waiting < 1) bad(demo.id, 'no run is Waiting for approval');
  const yearLakh = demo.kpis.reduce((a, k) => a + k.lakh, 0);
  if (!(s.valueLakh > 0 && s.valueLakh <= yearLakh / 12)) bad(demo.id, `value ${s.valueLakh} L is not inside the KPI value of ${yearLakh} L/yr`);
  if (demo.schedules.some(sc => !wfs.find(w => w.sched && w.sched[0] === sc[0]))) bad(demo.id, 'a report schedule is missing');
  if (templatesFor(demo).length !== FAMILIES.length) bad(demo.id, 'templates');
  console.log(`${fail ? ' ' : '✓'} ${demo.id.padEnd(19)} ${String(wfs.length).padStart(2)} workflows · ${famIds.map(f => `${f} ${counts[f]}`).join(' · ')} · running ${s.running} · waiting ${s.waiting} · ${s.runs30} runs · ${s.hoursSaved} h · ₹${s.valueLakh} L`);
}
if (fail) { console.error(`\n${fail} problem(s)`); process.exit(1); }
console.log('\n✓ Autopilot catalogue is complete for every demo');
