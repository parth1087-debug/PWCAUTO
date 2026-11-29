/* Check that every seeded artefact of every plant gets complete help text.
   Run: node web/src/shared/help.check.mjs */
import { DEMOS } from './index.js';
import { seedAll } from './artefacts.js';
import { MIMICS } from './mimics.js';
import { createDB } from './engine.js';
import { helpFor, talkTrack } from './help.js';

const arts = seedAll(DEMOS);
const errors = [];
const counts = {};
const kinds = {};
let strings = 0;
const BAD = /undefined|NaN|\[object|null\b|\bInfinity\b|\$\{|\}\}/;
const walk = (x, path, id) => {
  if (typeof x === 'string') { strings++; if (!x.trim()) errors.push(`${id}: empty ${path}`); if (BAD.test(x)) errors.push(`${id}: bad text in ${path}: ${x}`); if (/\d°C/.test(x)) errors.push(`${id}: no space before °C in ${path}`); if (/₹\s?[\d.,]+\s?(L|Cr)\b/.test(x)) errors.push(`${id}: money not in lakh/crore in ${path}: ${x}`); return; }
  if (Array.isArray(x)) { if (!x.length) errors.push(`${id}: empty list ${path}`); x.forEach((v, i) => walk(v, `${path}[${i}]`, id)); return; }
  if (x && typeof x === 'object') { Object.entries(x).forEach(([k, v]) => walk(v, `${path}.${k}`, id)); return; }
  errors.push(`${id}: missing ${path}`);
};
const need = (cond, id, msg) => { if (!cond) errors.push(`${id}: ${msg}`); };
const dbs = {};
const seenMimic = new Set();
const sigs = new Map();

for (const a of arts) {
  const demo = DEMOS[a.demo];
  dbs[a.demo] = dbs[a.demo] || createDB(demo, { anchor: '2026-11-29T10:00:00Z' });
  let h;
  try { h = helpFor(a, demo, dbs[a.demo]); } catch (e) { errors.push(`${a.id}: threw ${e.stack.split('\n').slice(0, 3).join(' | ')}`); continue; }
  counts[a.demo] = (counts[a.demo] || 0) + 1;
  const kind = a.type === 'dash' ? `dash:${a.spec.view}` : a.type === 'html' ? `html:${a.spec.kind || 'custom'}` : a.type === 'docx' ? `docx:${a.spec.kind}` : a.type;
  kinds[kind] = (kinds[kind] || 0) + 1;
  if (a.spec.view === 'mimic') seenMimic.add(`${a.demo}/${a.spec.mimic}`);
  walk(h, 'help', a.id);
  const u = h.user || {}, p = h.presenter || {};
  for (const f of ['purpose', 'questions', 'howToUse', 'decisions', 'howBuilt', 'tips']) need(u[f] && u[f].length, a.id, `user.${f} missing`);
  for (const f of ['audience', 'hook', 'story', 'proofPoints', 'objections', 'nextStep', 'timeBox']) need(p[f] && p[f].length, a.id, `presenter.${f} missing`);
  need((u.questions || []).length >= 3 && u.questions.length <= 5, a.id, `questions ${u.questions?.length}`);
  need((u.howToUse || []).length >= 4 && u.howToUse.length <= 6, a.id, `howToUse ${u.howToUse?.length}`);
  need((u.decisions || []).length >= 2 && u.decisions.every(d => d.decision && d.who && d.value), a.id, 'decisions incomplete');
  need((u.howBuilt || []).length >= 5 && u.howBuilt.every(b => b.label && b.text), a.id, 'howBuilt incomplete');
  need((u.tips || []).length >= 2 && u.tips.length <= 3, a.id, `tips ${u.tips?.length}`);
  need((p.story || []).length >= 5 && p.story.length <= 7, a.id, `story beats ${p.story?.length}`);
  need((p.proofPoints || []).length >= 2 && p.proofPoints.length <= 3 && new Set(p.proofPoints).size === p.proofPoints.length, a.id, 'proofPoints count or duplicate');
  need((p.objections || []).length >= 2 && p.objections.length <= 3 && p.objections.every(o => o.q && o.a), a.id, 'objections incomplete');
  need(h.user.purpose.includes(demo.company), a.id, 'purpose does not name the plant');
  need(talkTrack(h).length > 400, a.id, 'talk track too short');
  const sig = p.story.join('|');
  if (sigs.has(sig)) errors.push(`${a.id}: same story as ${sigs.get(sig)}`); else sigs.set(sig, a.id);
}
for (const [d, list] of Object.entries(MIMICS)) for (const m of list) need(seenMimic.has(`${d}/${m.id}`), `${d}-mimic-${m.id}`, 'mimic not covered');

console.log(`Plants: ${Object.keys(counts).length} · artefacts: ${arts.length} · text fields checked: ${strings}`);
console.log('By plant: ' + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('By kind: ' + Object.entries(kinds).sort().map(([k, v]) => `${k} ${v}`).join(', '));
console.log(`Process views covered: ${seenMimic.size} of ${Object.values(MIMICS).flat().length}`);
if (errors.length) { console.error(`\n${errors.length} problem(s):\n` + errors.slice(0, 60).join('\n')); process.exit(1); }
console.log('All artefacts have complete help. No empty, undefined or NaN text.');
