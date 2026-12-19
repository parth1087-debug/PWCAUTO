/* Help for every artefact: what it is for, how to get value from it, how it is built,
   and a talk track for the Faclon person who gives the demo.
   helpFor(artefact, demo, db?) → { title, kind, user: {...}, presenter: {...} }.
   Text is built from the plant's own configuration (KPIs, events, setpoints, sources, agents),
   so every plant gets its own numbers. Style: short sentences, active voice, one idea per sentence. */
import LGB_HELP from './help-lgb.js';
import TYRE_HELP from './help-tyre.js';
import CEMENT_HELP from './help-cement.js';
import { MIMICS } from './mimics.js';
import { CATALOGUE } from './sections.js';
import { dashName } from './artefacts.js';

/* ---------- small text helpers ---------- */
const list = arr => { const a = arr.filter(Boolean); return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
const num = (v, dec = 0) => Number(v).toLocaleString('en-IN', { maximumFractionDigits: dec, minimumFractionDigits: 0 });
const money = lakh => (lakh >= 100 ? `₹${num(lakh / 100, 2)} crore` : `₹${num(lakh, 1)} lakh`);
/** Lower-case the first letter of a phrase, but keep tags and short forms (HB-04, OEE, PR) as they are. */
const low = s => (s && /^[A-Z][a-z]*$/.test(String(s).split(/[\s:,;.]/)[0]) ? s.charAt(0).toLowerCase() + s.slice(1) : (s || ''));
const noDot = s => String(s || '').replace(/[.\s]+$/, '');
/** One style for all text: ₹ lakh / crore, a space before °C, no double spaces. */
const tidy = s => String(s)
  .replace(/(₹\s?[\d.,]+)\s?L\b/g, '$1 lakh').replace(/(₹\s?[\d.,]+)\s?Cr\b/g, '$1 crore')
  .replace(/(\d)°C/g, '$1 °C').replace(/[ \t]{2,}/g, ' ').replace(/\s+([.,;:])(\s|$)/g, '$1$2').replace(/\.\.+$/g, '.').trim();
const deep = x => (typeof x === 'string' ? tidy(x) : Array.isArray(x) ? x.map(deep) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deep(v)])) : x);

/* ---------- facts about one plant ---------- */
function facts(a, demo) {
  const co = demo.company, site = demo.site, where = `${co}, ${site}`;
  const assets = demo.areas.flatMap(ar => ar.lines.flatMap(l => l.assets.map(x => ({ id: x[0], name: x[1], cls: x[2], crit: x[3], area: ar, line: l }))));
  const asset = id => assets.find(x => x.id === id);
  const aName = id => (asset(id) ? `${id} (${low(asset(id).name.replace(/\s*\(.*\)\s*$/, ''))})` : id);
  const K = demo.kpis || [];
  const val = (k, v) => (String(k.unit).startsWith('₹') ? `₹${num(v, k.dec)}${k.unit.slice(1)}` : `${num(v, k.dec)}\u00a0${k.unit}`);
  const byLakh = [...K].sort((x, y) => (y.lakh || 0) - (x.lakh || 0));
  const kTop = byLakh[0];
  const kTotal = K.reduce((n, k) => n + (k.lakh || 0), 0);
  const kIn = (...groups) => byLakh.find(k => groups.includes(k.group)) || kTop;
  const prog = k => (k.cur - k.base) / ((k.target - k.base) || 1);
  const kWorst = [...K].sort((x, y) => prog(x) - prog(y))[0];
  const kLine = k => `${k.name} is ${val(k, k.cur)} against a target of ${val(k, k.target)}`;
  const kMove = k => `${k.name} moved from ${val(k, k.base)} to ${val(k, k.cur)}`;
  const kWorth = k => (k.lakh ? `${k.name}: ${money(k.lakh)} a year` : `${k.name}: ${val(k, k.cur)} now, target ${val(k, k.target)}`);
  const kSay = k => (k.lakh ? `${low(k.name)} is worth ${money(k.lakh)} a year` : `${low(k.name)} is ${val(k, k.cur)} now and the target is ${val(k, k.target)}`);
  const sev = { bad: 0, warn: 1 };
  const E = (demo.events || []).filter(e => e.title && e.diagnosis).sort((x, y) => (sev[x.severity] ?? 2) - (sev[y.severity] ?? 2) || (x.minutesAgo || 0) - (y.minutesAgo || 0));
  const evOn = ids => (ids || []).map(id => E.find(e => e.asset === id)).find(Boolean);
  const S = demo.setpoints || [];
  const s0 = S.find(s => s.status === 'proposed') || S[0];
  const sOn = id => S.find(s => s.asset === id);
  const spLine = s => `${noDot(s.name)}: ${num(s.current, 2)} to ${num(s.recommended, 2)} ${s.unit}`;
  const sources = Object.entries(demo.sources || {}).map(([key, s]) => ({ key, ...s }));
  const srcOfAsset = id => { const x = asset(id); if (!x) return []; const c = demo.classes[x.cls]; return [...new Set([c.src || 'plc', ...(c.tags || []).map(t => t[8]).filter(Boolean)])]; };
  const srcNames = keys => { const pick = (keys && keys.length ? keys.map(k => sources.find(s => s.key === k)).filter(Boolean) : sources.slice(0, 3)); return list((pick.length ? pick : sources.slice(0, 3)).slice(0, 4).map(s => `${s.name} (${s.via})`)); };
  const srcFor = ids => srcNames([...new Set((ids || []).flatMap(srcOfAsset))]);
  const it = sources.filter(s => /^IT/.test(s.kind || ''));
  const agents = (demo.agents || []).map(x => x.name);
  const agent = re => agents.find(n => re.test(n)) || agents[0] || 'the agent';
  const nTags = assets.reduce((n, x) => n + (demo.classes[x.cls].tags || []).length, 0);
  const uns = id => { const x = asset(id); return x ? [demo.companySlug, (x.area.site && x.area.site.slug) || demo.siteSlug, x.area.id, x.line.id, id.toLowerCase()].join('/') : `${demo.companySlug}/${demo.siteSlug}`; };
  const mimics = MIMICS[demo.id] || [];
  const cat = CATALOGUE[demo.id] || {};
  const spot = demo.maintenance?.spotlight;
  const base = { kpis: dashName(demo, 'kpis'), overview: dashName(demo, 'overview'), maintenance: dashName(demo, 'maintenance'), cost: dashName(demo, 'cost'), quality: dashName(demo, 'quality'), energy: dashName(demo, 'energy'),
    twin: `${spot} · ${asset(spot)?.name || 'asset'} twin`, realtime: demo.realtime?.title || 'Live operations monitor', setpoints: 'Setpoint advisor', rca: 'Anomalies · RCA and recommendations',
    sheet: 'KPI and losses sheet', deck: 'Monthly operations review', daily: 'Daily performance report', value: 'Value realisation note', page: `${co} · plant one-pager` };
  const nm = key => `“${(cat[key] && cat[key][3]) || base[key] || (key.startsWith('mimic-') && mimics.find(m => 'mimic-' + m.id === key)?.name) || a.name}”`;
  const mim0 = mimics[0] ? `“${(cat['mimic-' + mimics[0].id] && cat['mimic-' + mimics[0].id][3]) || mimics[0].name}”` : nm('realtime');
  const me = `“${a.name}”`;
  const role = ROLES[demo.id] || {}, head = role.head || 'Plant head', spWho = role.sp || 'Process in-charge', family = fam(demo);
  return { head, spWho, family, kSay, a, demo, co, site, where, assets, asset, aName, K, val, kTop, kTotal, kIn, kWorst, kLine, kMove, kWorth, E, e0: E[0], evOn, S, s0, sOn, spLine, sources, srcNames, srcFor, it, agents, agent, nTags, uns, mimics, nm, mim0, me, spot };
}

/* ---------- shared building blocks ---------- */
const CHANGE = 'Ask the Copilot to add, remove or change a part of this artefact in plain language. Each save makes a new version. Open Versions to compare or restore one. Use Show in to put it under Decision boards or Monitoring.';
const built = (F, o) => [
  { label: 'Data sources', text: o.sources || `It reads ${F.srcNames()}. I/O Connect brings each source into the Unified Namespace.` },
  { label: 'Namespace and ontology', text: o.uns || `Every value has one address in the Unified Namespace under ${F.demo.companySlug}/${F.demo.siteSlug}. The ontology links ${num(F.assets.length)} assets and ${num(F.nTags)} tags to lines, KPIs, documents and work orders.` },
  { label: 'Agents and models', text: o.agents },
  { label: 'Refresh', text: o.refresh },
  { label: 'Measured and estimated', text: o.measured },
  { label: 'How to change it', text: o.change || CHANGE },
];
const OBJ = {
  live: F => ({ q: 'Is this live data?', a: `No. This is demo data. A seeded engine makes six months of history for ${F.co} and anchors it to today. In a project the same screen reads your ${F.srcNames(F.sources.slice(0, 2).map(s => s.key))} through I/O Connect and the Unified Namespace.` }),
  write: () => ({ q: 'Does it write to the control system?', a: 'No. Policy P-01 blocks every write to PLC, DCS and SCADA. Each recommendation is advisory. A named person approves it, and the operator makes the change.' }),
  value: F => ({ q: 'How do you know the ₹ value is correct?', a: `Each value comes from the baseline, the current value and the target of a KPI. The plant controller validates it in ${F.nm('value')}. You set the baseline and the rate for your plant.` }),
  change: () => ({ q: 'Can our team change this without Faclon?', a: 'Yes. A user asks the Copilot in plain language. Each change saves a new version, and you can restore the earlier one.' }),
  cause: () => ({ q: 'How does the agent know the cause?', a: 'It shows the evidence: the tag trend, the matched pattern and the document it cites. Policy P-10 marks an answer without evidence as unverified. The engineer always confirms the cause.' }),
  systems: F => ({ q: 'We already have these systems. Why add this?', a: `You keep them. The platform reads ${list(F.sources.slice(0, 3).map(s => s.name))} and puts the data in one context. No system is replaced.` }),
  wrong: () => ({ q: 'What if a recommendation is wrong?', a: 'It stays a proposal until a person approves it. The safe window limits each value. A rejection with a reason goes back to the agent, and a new model runs in shadow for 7 days before use (policy P-09).' }),
};
const PROOF = {
  oee: 'Faclon customers report OEE up by 20 % or more.',
  dt: 'Faclon customers report unplanned downtime down by 80 %.',
  assets: 'The platform monitors more than 100,000 assets.',
  data: 'The platform handles more than 10 billion data points a day.',
  fact: 'The platform runs in more than 400 factories.',
};
const plantProof = (F, k) => `In this plant, ${low(F.kMove(k))} after go-live${k.lakh ? `, worth ${money(k.lakh)} a year` : ''}.`;
const evValue = (F, e) => { const s = F.sOn(e.asset); const k = F.kIn('maintenance', 'cost'); return s ? noDot(s.gain) : k.lakh ? `It protects ${low(k.name)}, worth ${money(k.lakh)} a year` : `It protects ${low(k.name)}, now at ${F.val(k, k.cur)}`; };
/** Proof points: the plant's own result first, then Faclon numbers that fit this kind of plant. */
const NO_OEE = ['safety', 'ems', 'solar', 'wind', 'power'], NO_DT = ['safety', 'ems'];
const proofs = (F, first, ...keys) => { const ok = k => !(k === 'oee' && NO_OEE.includes(F.demo.id)) && !(k === 'dt' && NO_DT.includes(F.demo.id)); const ks = [...new Set([...keys.filter(ok), 'fact', 'data', 'assets'])]; return [...new Set([first, ...ks.map(k => PROOF[k])])].slice(0, 3); };
/** Role names that fit the kind of plant. */
const ROLES = { solar: { head: 'Portfolio head', sp: 'O&M head' }, wind: { head: 'Portfolio head', sp: 'O&M head' }, ems: { head: 'Facility head', sp: 'Utility manager' }, power: { head: 'Station head', sp: 'Shift charge engineer' },
  safety: { head: 'Plant head', sp: 'EHS head' }, 'pharma-api': { head: 'Plant head', sp: 'Production head with QA' }, 'pharma-formulation': { head: 'Plant head', sp: 'Production head with QA' } };
const fam = d => (['solar', 'wind'].includes(d.id) ? 'res' : d.id === 'ems' ? 'ems' : d.id === 'power' ? 'power' : 'mfg');
const conf = e => Math.round((e.diagnosis.confidence || 0) * 100);
/** The first sentence of a recommendation: enough for a decision line or a talk-track beat. */
const rc = e => noDot(String(e.diagnosis.reco).split(/(?<=[a-z0-9%)])[.;] (?=[A-Z])/)[0]);

/* ---------- templates per artefact kind ---------- */
const T = {};

T.kpis = F => {
  const { kTop: k, kWorst: w } = F;
  return {
    kind: 'KPI scorecard',
    user: {
      purpose: `${F.me} shows every KPI of ${F.where} against its baseline and its target, with the ₹ value of each. The plant head and the function heads use it in the daily and the weekly review.`,
      questions: ['Which KPIs are on target, on track or at risk?', 'How much did each KPI improve from the baseline before go-live?', 'What is the gap to target worth in ₹ a year?', 'Who owns each KPI?', `Is ${low(w.name)} moving in the correct direction?`],
      howToUse: ['Set the period at the top. All numbers follow it.', 'Read the status of each KPI first. Start with the KPIs that are at risk.', 'Select a KPI row. The trend shows the baseline, the go-live date and the target.', `Compare the ₹ values. Start with the largest: ${F.kSay(k)}.`, 'Click the Copilot icon on a card and ask for the cause of a gap.', 'Take the three largest gaps to the review, each with an owner.'],
      decisions: [
        { decision: 'Where to put improvement effort first', who: k.owner, value: F.kWorth(k) },
        { decision: `If ${low(w.name)} needs a recovery plan`, who: w.owner, value: `${F.kLine(w)}` },
        { decision: 'If the targets for the next half-year must change', who: 'Plant head', value: `${F.K.length} KPIs, ${money(F.kTotal)} a year in total` },
      ],
      howBuilt: built(F, {
        sources: `Production and process KPIs come from ${F.srcNames()}. Cost values come from ${F.it[0] ? F.it[0].name : 'the ERP'}.`,
        agents: `No model sets a KPI value. The ${F.agent(/cost|oee|performance|report/i)} explains the gaps when you ask.`,
        refresh: 'KPIs are daily values. The scorecard recalculates when you change the period.',
        measured: 'The KPI values are measured. The ₹ value is an estimate: the gap to baseline or target multiplied by a rate that finance agrees.',
      }),
      tips: ['Compare the same period before and after go-live to show the real change.', 'A KPI with no ₹ value is a control KPI. Do not ignore it.', 'Download the table as CSV from the card for your own review pack.'],
    },
    presenter: {
      audience: 'Plant head, COO and the plant controller.',
      hook: `Each function reports its own numbers in its own sheet. Nobody sees which gap costs the most. Here ${F.co} sees all ${F.K.length} KPIs with one ₹ value.`,
      story: [
        `Open ${F.me}. Say: this is the first screen the plant head opens each morning.`,
        `Point to the top row. ${F.kLine(k)}.`,
        `Say the value: ${F.kSay(k)}. The owner is the ${low(k.owner)}.`,
        `Select the ${k.name} row. Show the trend: the baseline, the go-live date and the move from ${F.val(k, k.base)} to ${F.val(k, k.cur)}.`,
        `Now show the weakest KPI. ${F.kLine(w)}. Ask the customer: who would own this gap in your plant?`,
        'Click the Copilot icon on the card. Ask “Why is this KPI below target?”. The answer cites plant data.',
        `Close: all KPIs together carry ${money(F.kTotal)} a year. The next screens show where that money is.`,
      ],
      proofPoints: proofs(F, plantProof(F, k), 'oee', 'fact'),
      objections: [OBJ.value(F), OBJ.live(F), OBJ.change()],
      nextStep: `Open ${F.nm('cost')} to show where the money is lost. Then open ${F.nm('rca')} to show what to do today.`,
      timeBox: '2 minutes',
    },
  };
};

T.overview = F => {
  const e = F.e0, k = F.kTop;
  return {
    kind: 'Overview dashboard',
    user: {
      purpose: `${F.me} is the one-screen status of ${F.where}: the main KPIs, production against plan and the items that need attention. Shift heads and the plant head open it at the start of each shift.`,
      questions: ['Is the plant on plan today?', 'Which KPI needs attention now?', 'Which asset or line has an open alert?', 'What changed since the last shift?'],
      howToUse: ['Read the KPI tiles from left to right. A red or amber tile needs action.', 'Check production against plan for the period.', `Open the needs-attention list.${e ? ` Find this item: “${noDot(e.title)}”.` : ' Start with the top item.'}`, 'Click an item to open its diagnosis and recommendation.', 'Change the period to compare this week with last week.', 'Ask the Copilot “What needs my attention right now?” for a short summary.'],
      decisions: [
        e ? { decision: `Act now on ${e.asset} or wait for the planned stop`, who: 'Shift head with the maintenance head', value: evValue(F, e) } : { decision: 'Which gap to act on this shift', who: 'Shift head', value: F.kWorth(k) },
        { decision: 'Which KPI gap to escalate today', who: k.owner, value: F.kWorth(k) },
        { decision: 'If the production plan for the day is still possible', who: 'Production head', value: `Plan: ${num(F.demo.production.planPerDay)} ${F.demo.production.unit} a day` },
      ],
      howBuilt: built(F, {
        agents: `The needs-attention list comes from the plant agents: ${list(F.agents.slice(0, 3))}. Each item has a diagnosis with evidence.`,
        refresh: 'Tiles and production follow the period. Alerts appear when an agent finds an anomaly.',
        measured: 'KPI and production values are measured. Remaining life and the diagnosis confidence are model estimates.',
      }),
      tips: ['Use this screen for the shift handover. It replaces the morning phone calls.', 'Pin it to the sidebar from the Artefactory.'],
    },
    presenter: {
      audience: 'Plant head and shift heads. Good first screen for a mixed audience.',
      hook: 'The first 30 minutes of each shift go to phone calls and sheets to learn the plant status. This screen gives the status in 30 seconds.',
      story: [
        `Open ${F.me}. Say: this is ${F.where}, ${low(F.demo.industry)}.`,
        `Point to the tiles. ${F.kLine(k)}.`,
        `Show production against the plan of ${num(F.demo.production.planPerDay)} ${F.demo.production.unit} a day.`,
        e ? `Go to the needs-attention list. Read this item aloud: “${noDot(e.title)}”.` : 'Go to the needs-attention list and read the top item aloud.',
        e ? `Click it. The ${e.agent} found the cause: ${low(noDot(e.diagnosis.title))}, with ${conf(e)} % confidence.` : 'Click it and show the diagnosis.',
        e ? `Read the recommendation: ${rc(e)}.` : 'Read the recommendation.',
        'Close: the screen does not only show status. It tells the shift head what to do next.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'dt', 'assets'),
      objections: [OBJ.live(F), OBJ.systems(F), OBJ.change()],
      nextStep: `Open ${F.nm('rca')} to follow the top alert to its root cause. Or open ${F.mim0} to show the process live.`,
      timeBox: '2 minutes',
    },
  };
};

T.maintenance = F => {
  const e = F.evOn([F.spot]) || F.e0, k = F.kIn('maintenance');
  return {
    kind: 'Maintenance dashboard',
    user: {
      purpose: `${F.me} ranks the assets of ${F.where} by health and risk, and shows if reliability improves. The maintenance head and the planners use it to plan the week and the next stop.`,
      questions: ['Which assets will fail first, and when?', 'Is MTBF going up and MTTR going down?', 'Which failure causes take the most downtime?', 'Which jobs must go into the next planned stop?', 'Are the spares available?'],
      howToUse: ['Start with the risk matrix. High criticality and low health come first.', 'Open the failure forecast. Check the remaining life of each asset in alarm.', e ? `Select ${e.asset}. Read the diagnosis and the recommended action.` : 'Select the asset with the lowest health. Read the diagnosis.', 'Click Raise work order to send the job to the CMMS with the evidence.', 'Check the bad actors and the breakdown causes for repeat failures.', 'Review PM compliance before the weekly planning meeting.'],
      decisions: [
        e ? { decision: `When to repair ${F.aName(e.asset)}`, who: 'Maintenance head', value: `${e.rulDays != null ? `About ${e.rulDays} days of life left. ` : ''}${evValue(F, e)}` } : { decision: 'Which asset to repair first', who: 'Maintenance head', value: F.kWorth(k) },
        { decision: 'Which jobs go into the next planned stop', who: 'Maintenance planner', value: F.kWorth(k) },
        { decision: 'Which spares to expedite', who: 'Maintenance head with stores', value: 'A spare that arrives late changes a planned job into a breakdown' },
      ],
      howBuilt: built(F, {
        sources: `Condition data comes from ${F.srcFor([e ? e.asset : F.spot])}. Work orders and failure history come from ${(F.sources.find(s => s.key === 'cmms') || F.it[0] || { name: 'the CMMS' }).name}.`,
        agents: `The ${F.agent(/health|drivetrain|equipment/i)} calculates a health score and the remaining life for each asset. It matches the trend to known failure patterns.`,
        refresh: 'Health scores update each hour. MTBF, MTTR and PM compliance are rolling values.',
        measured: 'Vibration, temperature and breakdown hours are measured. Health, remaining life and the failure forecast are model estimates with a confidence value.',
      }),
      tips: ['Sort by criticality before you sort by health.', 'Open the asset twin for the full evidence before you approve a job.'],
    },
    presenter: {
      audience: 'Maintenance head, reliability engineer and the plant head.',
      hook: 'A breakdown costs more than the repair. The lost production is the real cost. Most plants see the fault only after the stop.',
      story: [
        `Open ${F.me}. Say: ${num(F.assets.length)} assets, ranked by risk, not by alarm count.`,
        e ? `Point to ${F.aName(e.asset)} in the risk matrix. Say: “${noDot(e.title)}”.` : 'Point to the asset with the highest risk.',
        e ? `Open the forecast. ${e.rulDays != null ? `The model gives about ${e.rulDays} days of life.` : 'The model gives the remaining life.'} The cause is ${low(noDot(e.diagnosis.title))}.` : 'Open the failure forecast and show the remaining life.',
        e ? `Read the action: ${rc(e)}.` : 'Read the recommended action.',
        'Click Raise work order. Say: the job goes to the CMMS with the evidence attached. The maintenance head approves it.',
        `Scroll to “Is reliability improving?”. ${F.kMove(k)}.`,
        `Close with the value: ${F.kSay(k)}.`,
      ],
      proofPoints: proofs(F, plantProof(F, k), 'dt', 'assets'),
      objections: [OBJ.cause(), OBJ.live(F), { q: 'Do we need new sensors?', a: `Not always. The demo plant uses the data it has: ${F.srcFor([e ? e.asset : F.spot])}. Faclon adds wireless sensors only where a critical asset has no data.` }],
      nextStep: `Open ${F.nm('twin')} to show the full evidence for one asset. Then open ${F.nm('rca')}.`,
      timeBox: '3 minutes',
    },
  };
};

T.cost = F => {
  const k = F.kIn('cost'), loss = F.demo.cost?.losses?.[0]?.[0], line = F.demo.cost?.lines?.[0];
  return {
    kind: 'Cost and loss dashboard',
    user: {
      purpose: `${F.me} shows where ${F.where} loses money: the cost build-up, the variance to budget and the loss tree in ₹. The plant head and the plant controller use it to choose which loss to attack first.`,
      questions: ['What is the cost against budget, and what drives the variance?', 'Which loss costs the most in ₹?', 'Which line or unit has the most to gain?', 'What is each KPI gap worth in a year?', 'Who owns the action for each loss?'],
      howToUse: ['Set the period. Start with the month to date.', 'Read the headline sentence. It names the biggest driver and where to act first.', `Open the loss tree. The losses are ranked by ₹${loss ? `. In this plant the first item to check is ${low(loss)}` : ''}.`, 'Read the action and the owner beside each loss.', 'Compare the lines or units. The ₹ column shows the gain if each reached its target.', 'Download the CSV for the finance review, or ask the Copilot for a bridge.'],
      decisions: [
        { decision: 'Which loss to attack first', who: 'Plant head', value: F.kWorth(k) },
        { decision: line ? `If ${line[0]} needs a focused improvement team` : 'Which line needs a focused improvement team', who: 'Production head', value: line && line[4] ? `Top loss there: ${low(line[4])}` : 'The line comparison shows the ₹ gain at target' },
        { decision: 'If the budget or the standard cost must change', who: 'Plant controller', value: `${money(F.kTotal)} a year across all KPIs` },
      ],
      howBuilt: built(F, {
        sources: `Loss hours come from ${F.srcNames(F.sources.slice(0, 2).map(s => s.key))}. Cost rates and budget come from ${(F.sources.find(s => s.key === 'erp') || F.it[0] || { name: 'the ERP' }).name}.`,
        agents: `The ${F.agent(/cost|oee|loss|performance|energy opt/i)} sorts each stop and slow run into a loss class and adds the ₹ value.`,
        refresh: 'Losses update each day. Cost actuals follow the ERP posting cycle.',
        measured: 'Stop hours, output and consumption are measured. The ₹ value of a loss is calculated: lost output multiplied by contribution, or extra consumption multiplied by rate.',
      }),
      tips: ['A loss with a large ₹ value and a short action is the best first project.', 'Use the same loss classes in your daily meeting so numbers match.'],
    },
    presenter: {
      audience: 'Plant head, CFO or plant controller, and the operational excellence lead.',
      hook: 'Operations talk in hours and tonnes. Finance talks in rupees. The two lists never match. This board puts each loss in ₹.',
      story: [
        `Open ${F.me}. Say: this is the money view of ${F.co}.`,
        `Read the headline sentence aloud. It names the biggest driver and where to act first.`,
        `Point to the cost against budget. ${F.kLine(k)}.`,
        `Open the loss tree. ${loss ? `Point to ${low(loss)}.` : 'Point to the first loss.'} Say: each row has hours, ₹, an action and an owner.`,
        line ? `Show the line comparison. Point to ${line[0]}${line[4] ? `: its top loss is ${low(line[4])}` : ''}.` : 'Show the comparison by unit and the ₹ gain at target.',
        `Show the value at stake table. ${F.kWorth(F.kTop)}.`,
        `Close: the customer does not buy dashboards. The customer buys ${money(F.kTotal)} a year of gaps with an owner for each.`,
      ],
      proofPoints: proofs(F, plantProof(F, k.lakh ? k : F.kTop), 'oee', 'fact'),
      objections: [OBJ.value(F), OBJ.systems(F), OBJ.live(F)],
      nextStep: `Open ${F.nm('setpoints')} to show how the plant closes a gap. Then open ${F.nm('value')} for the finance view.`,
      timeBox: '3 minutes',
    },
  };
};

T.quality = F => {
  const k = F.kIn('quality'), q = F.demo.quality || {}, d0 = q.defects?.[0]?.[0], spc = q.spc;
  const e = F.E.find(x => /quality|ipqc|defect|surface|coating/i.test(x.agent || '')) || (spc && F.evOn([spc.asset])) || F.e0;
  return {
    kind: 'Quality dashboard',
    user: {
      purpose: `${F.me} shows if the process of ${F.where} is in control and which defects cost the most. The quality head and the process engineers use it each day and before each release.`,
      questions: ['Is the main quality parameter inside its limits?', 'Which defect or deviation occurs most often?', 'Is the process capable, or does it drift?', 'Which process cause explains a quality drift?', 'What must be held or checked now?'],
      howToUse: [spc ? `Start with the control chart of ${low(spc.name)}. Check the points near the limits${spc.lsl != null && spc.usl != null ? ` (${spc.lsl} to ${spc.usl})` : ''}.` : 'Start with the control chart. Check the points near the limits.', `Open the Pareto. ${d0 ? `The first defect to check is ${low(d0)}.` : 'The first bar is the first project.'}`, 'Change the period to see if the drift is new or old.', 'Click the Copilot icon on a card and ask for the process cause.', 'Open the linked anomaly for the recommendation.', 'Record the action in the quality system.'],
      decisions: [
        { decision: 'Hold, release or rework the affected product', who: 'Quality head', value: F.kWorth(k) },
        e ? { decision: `If the process must change now: ${low(noDot(e.diagnosis.title))}`, who: 'Process in-charge', value: evValue(F, e) } : { decision: 'If the process must change now', who: 'Process in-charge', value: F.kWorth(k) },
        { decision: 'Which defect gets an improvement project', who: 'Quality head', value: d0 ? `${d0} is the most frequent defect` : F.kWorth(k) },
      ],
      howBuilt: built(F, {
        sources: `Quality results come from ${(F.sources.find(s => /lims|qms|quality|sis|vision/i.test(s.key + s.name)) || F.sources[0] || { name: 'the quality system' }).name}. Process values come from ${F.srcNames(F.sources.slice(0, 1).map(s => s.key))}.`,
        agents: `The ${F.agent(/quality|defect|ipqc/i)} links a quality drift to the process tags that moved before it.`,
        refresh: 'Online values update each hour. Laboratory results arrive when the sample is logged.',
        measured: 'Test results and limits are measured or specified. The link from a drift to a cause is a model finding with a confidence value.',
      }),
      tips: ['A point inside the limits but with a run of 7 on one side is also a signal.', 'Use the Pareto by count and the cost board by ₹. They can give a different first project.'],
    },
    presenter: {
      audience: 'Quality head, process head and, in regulated plants, QA.',
      hook: 'Quality results arrive after the product is made. Then the plant sorts, reworks or downgrades. The value is in the hours before the result.',
      story: [
        `Open ${F.me}. Say: this is quality with the process beside it.`,
        spc ? `Point to the control chart of ${low(spc.name)}. Show the limits and the latest points.` : 'Point to the control chart and its limits.',
        e ? `Say: “${noDot(e.title)}”. The ${e.agent} flagged it before a failed result.` : 'Show the drift that the agent flagged.',
        e ? `Give the cause: ${low(noDot(e.diagnosis.title))}, ${conf(e)} % confidence. Read the action: ${rc(e)}.` : 'Give the cause and read the action.',
        `Open the Pareto. ${d0 ? `${d0} leads.` : ''} Say: this is where the improvement project starts.`,
        `Give the result: ${low(F.kMove(k))}.`,
        'Close: the plant moves from inspection after the fact to control during the run.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'data', 'fact'),
      objections: [OBJ.cause(), OBJ.live(F), { q: 'Does it replace our LIMS or QMS?', a: 'No. It reads results from them and adds the process context. Holds and releases stay in your quality system with the same approvals (policy P-05).' }],
      nextStep: `Open ${F.nm('rca')} for the root cause with evidence. Then open ${F.nm('setpoints')}.`,
      timeBox: '2 minutes',
    },
  };
};

T.energy = F => {
  const k = F.kIn('energy'), en = F.demo.energy || {};
  const s = F.S.find(x => F.K.find(q => q.id === x.kpi && q.group === 'energy')) || F.s0;
  return {
    kind: 'Energy dashboard',
    user: {
      purpose: `${F.me} shows how much energy ${F.where} uses, where it goes and how demand compares with the contract. The energy manager and the utility team use it each day and before each bill.`,
      questions: ['What is the specific energy against target?', 'Which area or utility uses the most?', en.contractKVA ? `How close is demand to the contract of ${num(en.contractKVA)} kVA?` : 'How does the load change over the day and the week?', 'When does the plant use energy with no production?', 'Which change gives the largest saving?'],
      howToUse: ['Read the specific energy tile first. It removes the effect of production volume.', en.contractKVA ? `Check the demand curve against the contract line of ${num(en.contractKVA)} kVA.` : 'Check the daily load pattern for peaks.', 'Open the split by area. The largest share is the first place to look.', 'Look at the weekly pattern. Load on a non-production day is waste.', s ? `Open the linked recommendation: ${low(F.spLine(s))}.` : 'Open the setpoint recommendations for the utilities.', 'Ask the Copilot for the cost of one unit of specific energy.'],
      decisions: [
        { decision: 'Which utility or area to optimise first', who: k.owner, value: F.kWorth(k) },
        s ? { decision: `Approve the change: ${low(noDot(s.name))}`, who: 'Process or utility in-charge', value: noDot(s.gain) } : { decision: 'Which setpoint change to approve', who: 'Utility in-charge', value: F.kWorth(k) },
        { decision: en.contractKVA ? 'If the contract demand must change' : 'When to run large loads', who: 'Energy manager with finance', value: en.contractKVA ? `Contract: ${num(en.contractKVA)} kVA` : 'Peak and off-peak rates differ' },
      ],
      howBuilt: built(F, {
        sources: `Energy data comes from ${(F.sources.find(x => /ems|meter|scada/i.test(x.key + x.name)) || F.sources[0] || { name: 'the energy meters' }).name}. Production comes from ${F.srcNames(F.sources.slice(0, 1).map(x => x.key))}.`,
        agents: `The ${F.agent(/energy|utilit|auxiliary|forecast/i)} finds waste patterns and proposes setpoint changes.`,
        refresh: 'Meter data arrives each minute and shows here as hourly values. Demand follows the 15-minute billing block.',
        measured: 'kWh, kVA and flow are measured. The saving of a recommendation is an estimate from past operation at the same load.',
      }),
      tips: ['Always compare specific energy, not total energy.', 'A flat night load is the cheapest saving to find.'],
    },
    presenter: {
      audience: 'Energy manager, utility head and the CFO.',
      hook: 'Energy is the largest cost the plant can control. But the bill arrives one month late and shows one number.',
      story: [
        `Open ${F.me}. Say: energy by area, by hour and against production.`,
        `Point to specific energy. ${F.kLine(k)}.`,
        en.contractKVA ? `Show the demand curve and the contract line at ${num(en.contractKVA)} kVA. Ask: do you know your peak before the bill?` : 'Show the daily load pattern. Ask: do you know your peak hours?',
        `Open the split by area${en.areas?.[0] ? `. ${en.areas[0][0]} takes ${en.areas[0][1]} %` : ''}.`,
        'Show the weekly pattern. Point to the load on the non-production day.',
        s ? `Open one recommendation: ${low(F.spLine(s))}. The gain is ${low(noDot(s.gain))}.` : 'Open one setpoint recommendation and give its saving.',
        `Close: ${low(F.kMove(k))}${k.lakh ? `. That is ${money(k.lakh)} a year` : ''}.`,
      ],
      proofPoints: proofs(F, plantProof(F, k), 'data', 'fact'),
      objections: [OBJ.live(F), OBJ.write(), { q: 'We already have an EMS. What is new?', a: 'Your EMS gives meter values. This links them to production, assets and setpoints, so it shows the cause and the saving, not only the consumption.' }],
      nextStep: `Open ${F.nm('setpoints')} to approve a saving. Then open ${F.nm('cost')}.`,
      timeBox: '2 minutes',
    },
  };
};

T.twin = F => {
  const id = F.a.spec?.asset || F.spot, e = F.evOn([id]) || F.e0, x = F.asset(id), k = F.kIn('maintenance');
  const onThis = e && e.asset === id;
  return {
    kind: 'Asset twin',
    user: {
      purpose: `${F.me} is the digital twin of ${F.aName(id)} at ${F.where}: live values, health, remaining life, diagnosis and history in one place. Maintenance and process engineers use it before they decide on a repair.`,
      questions: ['What is the health of this asset and how long will it last?', 'Which tag changed, and when did the change start?', 'What is the probable cause?', 'What do we do, and by when?', 'What was done on this asset before?'],
      howToUse: ['Read the health score and the remaining life at the top.', 'Open “What changed”. Select a tag to see its trend and the start of the anomaly.', 'Read the diagnosis. Check each evidence point against the trend.', 'Read “What to do”. Check the time window and the spares.', 'Click Raise work order to send the job to the CMMS.', 'Check the maintenance history for the same failure.'],
      decisions: [
        onThis ? { decision: `Repair ${id} now or at the next planned stop`, who: 'Maintenance head', value: `${e.rulDays != null ? `About ${e.rulDays} days of life left. ` : ''}${evValue(F, e)}` } : { decision: `If ${id} needs any action now`, who: 'Maintenance head', value: F.kWorth(k) },
        { decision: 'If the load must be reduced until the repair', who: 'Production head', value: onThis ? rc(e) : 'A lower load can extend the remaining life' },
        { decision: 'Which spares and people to book', who: 'Maintenance planner', value: 'A planned job costs much less than a breakdown' },
      ],
      howBuilt: built(F, {
        sources: `The live tags of ${id} come from ${F.srcFor([id])}. History and work orders come from ${(F.sources.find(s => s.key === 'cmms') || F.it[0] || { name: 'the CMMS' }).name}.`,
        uns: `The twin is one node in the Unified Namespace: ${F.uns(id)}. The ontology links it to its class (${x ? low(F.demo.classes[x.cls].label) : 'asset'}), its line, its documents and its work orders.`,
        agents: `The ${F.agent(/health|drivetrain|equipment|vision/i)} calculates health and remaining life. It matches the trend to failure patterns and cites the manual or a past RCA.`,
        refresh: 'Live tiles update every 10 seconds. Health and the diagnosis update each hour.',
        measured: 'Tag values and limits are measured. Health, remaining life and the cause are model estimates with a confidence value.',
      }),
      tips: ['Open a different asset from any process view: click it and select Asset twin.', 'Read the confidence value. Below 70 %, ask for an inspection first.'],
    },
    presenter: {
      audience: 'Maintenance head and reliability engineers. Also good for the plant head as one concrete example.',
      hook: 'The data for one machine is in five systems: control system, vibration tool, CMMS, manual and the head of one expert. The twin puts it on one page.',
      story: [
        `Open ${F.me}. Say: this is ${F.aName(id)}, one of ${num(F.assets.length)} assets in the model.`,
        onThis ? `Read the status: “${noDot(e.title)}”.` : 'Read the health score and the remaining life.',
        `Open “What changed”. Select the tag${onThis ? ` ${e.tag.replace(/_/g, ' ')}` : ''}. Show the point where the anomaly started.`,
        onThis ? `Read the diagnosis: ${low(noDot(e.diagnosis.title))}, ${conf(e)} % confidence. Read one evidence point: ${noDot(e.diagnosis.points[0])}.` : 'Read the diagnosis and one evidence point.',
        onThis ? `Read “What to do”: ${rc(e)}.` : 'Read the recommended action.',
        'Click Raise work order. Say: the planner gets the job with the evidence. The maintenance head approves.',
        `Close: this is how the result comes. ${F.kMove(k)}.`,
      ],
      proofPoints: proofs(F, plantProof(F, k), 'dt', 'assets'),
      objections: [OBJ.cause(), OBJ.live(F), { q: 'How long to build a twin for each asset?', a: 'The twin comes from the asset class in the ontology. When one class is modelled, each asset of that class gets its twin from its tags.' }],
      nextStep: `Open ${F.nm('maintenance')} to show all assets by risk. Or open ${F.mim0} to show the asset in its process.`,
      timeBox: '3 minutes',
    },
  };
};

T.realtime = F => {
  const ids = F.a.spec?.assets || F.demo.realtime?.assets || [], e = F.evOn(ids) || F.e0;
  return {
    kind: 'Real-time monitor',
    user: {
      purpose: `${F.me} shows the live values of ${ids.length ? `${ids.length} assets` : 'the main assets'} at ${F.where} with their limits and open alarms. Control room operators and shift engineers keep it open during the shift.`,
      questions: ['Which values are outside their limits now?', 'Which alarms are open and not acknowledged?', 'Is a value stable or does it move to a limit?', 'Which asset needs a closer look?'],
      howToUse: ['Scan the tiles. Red is outside the limit. Amber is near it.', e ? `Start with ${e.asset}. It has the open alert “${noDot(e.title)}”.` : 'Start with the red tiles.', 'Click a tile to see the short trend of that tag.', 'Click Ack to acknowledge an alarm. Your name and the time are logged.', 'Open the diagnosis link on an alarm for the cause and the action.', 'Open the asset for its maintenance view if the value stays abnormal.'],
      decisions: [
        e ? { decision: `Act on ${e.asset} now: ${low(rc(e))}`, who: 'Shift engineer', value: evValue(F, e) } : { decision: 'Which alarm to act on first', who: 'Shift engineer', value: F.kWorth(F.kTop) },
        { decision: 'Escalate to maintenance or continue to watch', who: 'Control room operator', value: 'An early call prevents a trip' },
        { decision: 'If the load must change to stay inside limits', who: 'Shift head', value: F.kWorth(F.kIn('cost', 'maintenance')) },
      ],
      howBuilt: built(F, {
        sources: `The tags come from ${F.srcFor(ids.slice(0, 6))}.`,
        agents: 'No model changes the values. The agents add the alarm text and the link to the diagnosis.',
        refresh: 'Values update every 10 seconds. In a project the rate follows the source, down to 1 second.',
        measured: 'All values and limits on this screen are measured or configured. Nothing is estimated.',
      }),
      tips: ['Ask the Copilot to make a monitor with only your assets.', 'Use Open in new tab to put it on a control room screen.'],
    },
    presenter: {
      audience: 'Operations head, control room and shift engineers.',
      hook: 'The control system shows thousands of values and many alarms. The operator must know which one matters now.',
      story: [
        `Open ${F.me}. Say: live values, 10-second refresh, with the limits of each tag.`,
        'Let the screen tick once. Point to a value that changes.',
        e ? `Point to ${F.aName(e.asset)}. Say: “${noDot(e.title)}”.` : 'Point to the tile outside its limit.',
        'Click the tile. Show the short trend and the limit line.',
        e ? `Open the diagnosis. The cause is ${low(noDot(e.diagnosis.title))}. The action: ${rc(e)}.` : 'Open the diagnosis and read the action.',
        'Click Ack. Say: the acknowledgement is logged with the name and time.',
        'Close: this does not replace the control system screens. It adds context and the next action.',
      ],
      proofPoints: proofs(F, e ? `In this plant the agent raised “${noDot(e.title)}” before a trip.` : PROOF.dt, 'data', 'assets'),
      objections: [OBJ.live(F), OBJ.write(), { q: 'How fast is the data in a real project?', a: 'It follows the source. I/O Connect reads OPC UA, Modbus and MQTT. Typical scan rates are 1 to 10 seconds.' }],
      nextStep: `Open ${F.mim0} to show the same values on the process drawing. Then open ${F.nm('rca')}.`,
      timeBox: '2 minutes',
    },
  };
};

T.setpoints = F => {
  const s = F.s0, n = F.S.length, prop = F.S.filter(x => x.status === 'proposed').length, k = s && F.K.find(q => q.id === s.kpi);
  if (!s) return T.custom(F);
  const vis = F.demo.id === 'safety';
  const how = vis ? 'compares each rule with the detections, the false alerts and the response times of the last weeks' : F.family === 'res' ? 'compares each asset with its neighbours and with its own best operation in the same weather' : 'compares operation with the best past runs at the same load and product';
  return {
    kind: 'Setpoint advisor',
    user: {
      purpose: `${F.me} lists the recommended changes to setpoints and rules at ${F.where}, each with the reason, the safe window and the gain. The ${low(F.spWho)} reviews and approves them. ${vis ? 'The vision engineer applies them' : 'Operators apply them'}.`,
      questions: ['Which changes does the agent recommend now?', 'What is the gain of each change?', 'Is the new value inside the safe operating window?', 'What is the evidence for the change?', 'Which changes are approved, applied or rejected?'],
      howToUse: ['Start at the top. Pending items with the largest value come first.', `Read the current and the recommended value${s ? `. Example: ${low(F.spLine(s))}` : ''}.`, 'Check the safe window bar. The recommended value must be inside it.', 'Read the reason. It gives the data behind the change.', 'Click Approve or Reject. Give a reason when you reject.', 'After the operator applies the change, check the linked KPI.'],
      decisions: [
        { decision: `Approve or reject: ${low(noDot(s.name))}`, who: F.spWho, value: noDot(s.gain) },
        { decision: 'Which changes to apply in this shift', who: 'Shift head', value: `${prop} of ${n} recommendations wait for a decision` },
        { decision: 'If a safe window must change', who: vis ? 'EHS head' : F.family === 'mfg' ? 'Process head' : F.head, value: k ? F.kWorth(k) : 'A wider window can give more gain, with more risk' },
      ],
      howBuilt: built(F, {
        sources: `Current values come from ${F.srcFor(F.S.map(x => x.asset))}.`,
        agents: `The ${F.agent(/process|optim|combustion|golden|extrusion|coating|rule|zone/i)} ${how}. It gives each recommendation a confidence value${s ? ` (${Math.round(s.confidence * 100)} % for the first one)` : ''}.`,
        refresh: 'The agent makes new recommendations after each run or shift. The list updates when a status changes.',
        measured: 'Current values and limits are measured. The recommended value and the gain are model estimates from plant history.',
        change: `You cannot edit a recommendation. You approve or reject it. Policy P-02 sends each change to the ${low(F.spWho)} as a change notice. Ask the Copilot to explain a recommendation or to show its history.`,
      }),
      tips: ['Reject with a reason. The agent learns from it.', 'Apply one change at a time when two changes affect the same KPI.', 'An approved change is not an applied change. The operator applies it.'],
    },
    presenter: {
      audience: vis ? 'EHS head, plant head and the security head.' : F.family === 'res' ? 'O&M head, asset manager and the portfolio head.' : F.family === 'ems' ? 'Utility head, energy manager and the facility head.' : 'Process head, operations head and the plant head.',
      hook: vis ? 'A detection rule that is too strict gives false alerts, and people stop looking. A rule that is too loose misses the event. Nobody has the time to tune 20 cameras.'
        : F.family === 'res' ? 'Each turbine, tracker and inverter has settings from commissioning day. The site changed since then. The energy that the old settings lose is invisible.'
        : F.family === 'ems' ? 'Utilities run at the setpoints of the worst day of the year, all year. Each bar of pressure and each degree has a cost.'
        : 'Each plant has a best shift and a worst shift on the same machine. The difference is in the setpoints. This screen makes the best shift the standard.',
      story: [
        `Open ${F.me}. Say: ${n} recommendations, the largest value first.`,
        `Read the first one: ${low(F.spLine(s))}.`,
        `Give the gain: ${noDot(s.gain)}.`,
        `Read the reason aloud: “${noDot(s.reason)}”. Say: the agent gives its evidence.`,
        `Point to the safe window from ${num(s.lo, 2)} to ${num(s.hi, 2)} ${s.unit}. The recommended value stays inside it.`,
        `Click Approve. Say: this makes a change notice for the ${vis ? 'vision engineer' : 'operator'}. Nothing is written to the control system (policy P-01).`,
        k ? `Close: this is one of the levers behind the result. ${F.kMove(k)}.` : 'Close: small changes, each with a value, add up to the yearly result.',
      ],
      proofPoints: proofs(F, plantProof(F, k || F.kTop), 'oee', 'fact'),
      objections: [OBJ.write(), OBJ.wrong(), OBJ.live(F)],
      nextStep: `Open ${F.nm('kpis')} to show the KPI that the change moves. Or open ${F.nm('value')} for the yearly value.`,
      timeBox: '3 minutes',
    },
  };
};

T.rca = F => {
  const e = F.e0, n = F.E.length, bad = F.E.filter(x => x.severity === 'bad').length, k = F.kIn('maintenance', 'cost');
  if (!e) return T.custom(F);
  return {
    kind: 'RCA and recommendations',
    user: {
      purpose: `${F.me} lists each open anomaly at ${F.where} with its root cause, its evidence, the impact and the recommended action. Engineers and heads of department use it to decide what to do today.`,
      questions: ['Which anomalies are open, and which is the most urgent?', 'What is the root cause, and how sure is the agent?', 'What happens if we do nothing?', 'What is the recommended action?', 'Which failures did we close in this period?'],
      howToUse: [`Read the list of open anomalies. There are ${n} now, ${bad} critical.`, `Select this one: “${noDot(e.title)}”.`, 'Read the root cause and each evidence point. Check the trend from the anomaly start.', 'Compare “do nothing” with “act”. It shows the impact of each choice.', 'Click Raise work order, or open the asset twin for more detail.', 'Check the failures closed in the period. They show the avoided loss.'],
      decisions: [
        { decision: `Act on ${F.aName(e.asset)}: ${low(rc(e))}`, who: 'Head of the department that owns the asset', value: evValue(F, e) },
        F.E[1] ? { decision: `Priority of the next item: ${noDot(F.E[1].title)}`, who: 'Shift head', value: evValue(F, F.E[1]) } : { decision: 'Priority of the open items', who: 'Shift head', value: F.kWorth(k) },
        { decision: 'Accept the root cause or ask for an inspection', who: 'Reliability or process engineer', value: `Confidence of the first diagnosis: ${conf(e)} %` },
      ],
      howBuilt: built(F, {
        sources: `The evidence for the first item comes from ${F.srcFor([e.asset])}. The agents also read manuals, SOPs and past RCA reports.`,
        agents: `${list([...new Set(F.E.map(x => x.agent))].slice(0, 4))} raise the anomalies. Each agent matches the pattern to known failure modes and cites its sources (policy P-10).`,
        refresh: 'The agents check the data each hour and on each event. A new anomaly appears here with its evidence.',
        measured: 'The tag trends are measured. The root cause, the confidence and the impact of “do nothing” are model estimates.',
      }),
      tips: ['Start each morning meeting from this list.', 'Ask the Copilot “What happened the last time?” to see the past RCA.', 'Close an item only after the tag returns to normal.'],
    },
    presenter: {
      audience: 'Plant head, maintenance head and process head. This is the strongest screen for a first meeting.',
      hook: 'An alarm says that a limit is crossed. It does not say why, what it will cost or what to do. Engineers lose hours on that.',
      story: [
        `Open ${F.me}. Say: ${n} open anomalies at ${F.co}, ranked by urgency.`,
        `Select “${noDot(e.title)}”. It is on ${F.aName(e.asset)}.`,
        `Show the trend. Point to the anomaly start. Read one evidence point: ${noDot(e.diagnosis.points[0])}.`,
        `Give the root cause: ${low(noDot(e.diagnosis.title))}. The ${e.agent} is ${conf(e)} % sure.`,
        `Show “do nothing” against “act”. Give the value: ${low(evValue(F, e))}.`,
        `Read the recommendation: ${rc(e)}.`,
        'Click Raise work order. Say: an engineer did not search for this. The agent found it, explained it and prepared the action. A person approves.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'dt', 'assets'),
      objections: [OBJ.cause(), OBJ.wrong(), OBJ.live(F)],
      nextStep: `Open ${F.nm('twin')} for the asset detail. Then open ${F.nm('setpoints')} to show the same logic for the process.`,
      timeBox: '3 minutes',
    },
  };
};


/* ---------- cost, quality and energy boards differ by kind of plant: renewables, campus utilities, power station ---------- */
const over = (base, v) => (v ? { ...base, ...v, user: { ...base.user, ...(v.user || {}) }, presenter: { ...base.presenter, ...(v.presenter || {}) } } : base);
const qBuilt = (F, what, agentRe, est) => ({
  howBuilt: built(F, { sources: `${what} come from ${F.srcNames()}.`, agents: `The ${F.agent(agentRe)} compares each asset with its reference and names the probable cause of a gap.`, refresh: 'Values update each hour. Rankings and compliance recalculate for the period.', measured: est }),
  tips: ['Compare like with like: the same period, the same conditions.', 'A small gap on a large asset is worth more than a large gap on a small one. Read the ₹ column.'],
});
const VAR = {
  cost: {
    res: (F, b) => { const k = F.kTop, e = F.e0; return {
      kind: 'Generation loss dashboard',
      user: {
        purpose: `${F.me} shows where ${F.where} loses energy and money: the bridge from potential to export, each loss in MWh and ₹, and the generation cost. The portfolio head and the asset managers use it to choose which loss to attack first.`,
        questions: ['How much energy did we lose against the potential?', 'Which loss is the largest, and can we control it?', 'Which block or site loses the most per MW?', 'What is the generation cost per MWh?', 'Who owns the action for each loss?'],
        howToUse: ['Set the period. Start with the month to date.', 'Read the headline: MWh lost, its ₹ value and the controllable share.', 'Open the energy bridge. It goes from potential energy to exported energy, loss by loss.', 'Read the loss table. A controllable loss has an action and an owner.', 'Compare the blocks or sites. Start with the one that loses the most.', 'Download the CSV for the asset review.'],
        decisions: [{ decision: 'Which controllable loss to attack first', who: 'Portfolio head', value: F.kWorth(k) }, e ? { decision: `Send the crew now: ${low(rc(e))}`, who: 'O&M head', value: evValue(F, e) } : b.user.decisions[1], { decision: 'Which external losses to claim or to discuss with the grid operator', who: 'Asset manager', value: 'External losses are measured and dated, so they can go into a claim' }],
      },
      presenter: {
        audience: 'Portfolio head, asset manager and the CFO or investor team.',
        hook: 'The sun and the wind give a fixed potential. Each MWh that does not reach the meter is lost revenue. Most owners know the total loss and not its parts.',
        story: [`Open ${F.me}. Say: this is the money view of ${F.co}.`, 'Read the headline: MWh lost, the ₹ value and the controllable share.', 'Open the energy bridge. Follow it from potential to export.', 'Point to the largest controllable loss. Read its action and owner.', e ? `Link it to a live finding: “${noDot(e.title)}”.` : 'Compare the blocks and point to the weakest.', `Give the result: ${low(F.kMove(k))}.`, `Close: ${F.kSay(k)}. The board separates what the owner can fix from what the grid causes.`],
      } }; },
    ems: (F, b) => { const k = F.K.find(x => x.id === 'cost') || F.kTop, e = F.E.find(x => /air|trap|chiller|CH-|AR-/i.test(x.title)) || F.e0; return {
      kind: 'Energy cost and loss dashboard',
      user: {
        purpose: `${F.me} shows what a unit of energy costs at ${F.where} and where the avoidable losses are, in MWh and ₹. The energy manager and finance use it to choose which loss to remove first.`,
        questions: ['What is the blended cost per kWh against budget?', 'How is the tariff built up?', 'Which avoidable loss is the largest?', 'What is each KPI gap worth in a year?', 'Who owns the action for each loss?'],
        howToUse: ['Set the period. Start with the month to date.', 'Read the blended cost against budget and its trend.', 'Open the tariff build-up: energy, demand, fuel and other parts per kWh.', 'Read the avoidable losses. Each has MWh, ₹, an action and an owner.', 'Read the value at stake by KPI.', 'Download the CSV for the finance review.'],
        decisions: [{ decision: 'Which avoidable loss to remove first', who: 'Energy manager', value: F.kWorth(k) }, e ? { decision: `Fix now: ${low(rc(e))}`, who: 'Utility in-charge', value: evValue(F, e) } : b.user.decisions[1], { decision: 'If the energy budget for the year is still correct', who: 'Plant controller', value: `${money(F.kTotal)} a year across all KPIs` }],
      },
      presenter: {
        audience: 'CFO, facility head and the energy manager.',
        hook: 'The energy bill is one number. Leaks, fouling and idle running are inside it, and nobody sees them. This board gives each one a ₹ value.',
        story: [`Open ${F.me}. Say: this is the money view of energy at ${F.co}.`, `Point to the blended cost. ${F.kLine(k)}.`, 'Open the tariff build-up. Say: demand charge and power factor are parts that the site can control.', 'Open the avoidable losses. Say: each row has MWh, ₹, an action and an owner.', e ? `Link one loss to a live finding: “${noDot(e.title)}”.` : 'Point to the largest loss.', `Show the value at stake. ${F.kWorth(k)}.`, `Close: ${money(F.kTotal)} a year of gaps, each with an owner.`],
      } }; },
    power: (F, b) => { const k = F.K.find(x => x.id === 'nhr') || F.kTop, e = F.E.find(x => /Performance|Combustion/i.test(x.agent)) || F.e0; return {
      kind: 'Heat rate and cost dashboard',
      user: {
        purpose: `${F.me} shows why the heat rate of ${F.where} is above design, deviation by deviation, in kcal/kWh and ₹, and what a unit of power costs. The station head and the performance engineer use it to choose which deviation to close first.`,
        questions: ['How large is the gap from design to actual heat rate?', 'Which deviation costs the most?', 'What is the generation cost per unit?', 'What is each KPI gap worth in a year?', 'Who owns each action?'],
        howToUse: ['Set the period. Start with the month to date.', 'Read the net heat rate against target.', 'Open the heat-rate gap. It goes from design to actual, deviation by deviation.', 'Read the deviations table. Each has kcal/kWh, ₹, an action and an owner.', 'Read the generation cost build-up.', 'Download the CSV for the performance review.'],
        decisions: [{ decision: 'Which heat-rate deviation to close first', who: 'Station head', value: F.kWorth(k) }, e ? { decision: `Act now: ${low(rc(e))}`, who: 'Operations head', value: evValue(F, e) } : b.user.decisions[1], { decision: 'Which job to move into the next outage', who: 'Maintenance head', value: 'Some deviations close only at a stop' }],
      },
      presenter: {
        audience: 'Station head, performance engineer and the CFO.',
        hook: 'Fuel is most of the cost of power. The heat rate test is once a month. Between tests the unit drifts and nobody sees which deviation costs what.',
        story: [`Open ${F.me}. Say: this is the money view of ${F.co}.`, `Point to the net heat rate. ${F.kLine(k)}.`, 'Open the heat-rate gap. Follow it from design to actual.', 'Point to the largest deviation. Read its kcal/kWh, its ₹ value and its action.', e ? `Link it to a live finding: “${noDot(e.title)}”.` : 'Read the owner of the action.', `Show the value at stake. ${F.kWorth(k)}.`, `Close: ${low(F.kMove(k))}. Each kcal has an owner.`],
      } }; },
  },
  quality: {
    res: (F, b) => { const wind = F.demo.id === 'wind', k = F.K.find(x => x.id === (wind ? 'pcpi' : 'pr')) || F.kTop, e = F.E.find(x => /Power Curve|Soiling/i.test(x.agent)) || F.E.find(x => /Performance/i.test(x.agent)) || F.e0; return {
      kind: wind ? 'Power curve dashboard' : 'Performance ratio dashboard',
      user: {
        purpose: wind ? `${F.me} shows how each turbine of ${F.where} performs against its warranted power curve, and which component findings explain the gap. The performance engineer and the asset manager use it each week.`
          : `${F.me} shows the performance ratio of ${F.where} by block, and which module and string findings explain the gap. The performance engineer and the asset manager use it each week.`,
        questions: wind ? ['Which turbines are below the warranted power curve?', 'How much energy does each gap cost?', 'Is the cause yaw, pitch, a sensor or a component?', 'Which finding do we fix first?']
          : ['Which block has the lowest performance ratio?', 'How much energy is at risk from module findings?', 'Is the cause soiling, a string fault, a tracker or the inverter?', 'Which finding do we fix first?'],
        ...qBuilt(F, wind ? 'Power, wind speed and component temperatures' : 'Power, irradiance and string currents', /power curve|performance|soiling/i, wind ? 'Power and wind speed are measured. The power-curve index, the cause and the energy at risk are model estimates.' : 'Power and irradiance are measured. The performance ratio is calculated. The cause and the energy at risk are model estimates.'),
        howToUse: wind ? ['Read the ranking by power-curve index. The weakest turbine is first.', 'Select a turbine. Compare its measured curve with the warranted curve.', 'Look at the wind speed range where the gap is largest.', 'Read the component findings and actions.', 'Open the linked recommendation.', 'Check the result one week after the change.']
          : ['Read the portfolio performance ratio against target.', 'Open the ranking by block. The weakest block is first.', 'Read the module findings. Each has MWh a year at risk.', 'Read the top causes and the action for each.', 'Open the linked recommendation.', 'Check the result one week after the action.'],
        decisions: [{ decision: wind ? 'Which turbine gets a correction first' : 'Which block gets a crew first', who: 'O&M head', value: F.kWorth(k) }, e ? { decision: `Act: ${low(rc(e))}`, who: 'Site in-charge', value: evValue(F, e) } : b.user.decisions[1], { decision: wind ? 'If a warranty claim to the OEM is justified' : 'If a module warranty claim is justified', who: 'Asset manager', value: 'The measured gap is the evidence for the claim' }],
      },
      presenter: {
        audience: 'Asset manager, performance engineer and the O&M head.',
        hook: wind ? 'A turbine that runs is not a turbine that performs. A few degrees of yaw error cost some percent of energy, and the turbine shows no alarm.' : 'A plant with 99 % availability can still lose some percent of energy. Soiling, string faults and tracker errors give no alarm.',
        story: [`Open ${F.me}. Say: availability says the asset runs. This board says how well.`, `Give the number. ${F.kLine(k)}.`, wind ? 'Open the ranking. Select the weakest turbine. Show the measured curve under the warranted curve.' : 'Open the ranking by block. Point to the weakest block.', e ? `Say: “${noDot(e.title)}”.` : 'Read the first finding.', e ? `Give the cause: ${low(noDot(e.diagnosis.title))}. Read the action: ${rc(e)}.` : 'Give the cause and the action.', `Give the result: ${low(F.kMove(k))}.`, 'Close: the gap to the warranted performance is energy that the owner already paid for.'],
        objections: [OBJ.cause(), OBJ.live(F), { q: 'The OEM portal already shows this. What is new?', a: 'The OEM portal shows one make and one site. This compares all sites and makes on one model and adds the cause and the ₹ value.' }],
      } }; },
    ems: (F, b) => { const pf = F.K.find(x => x.id === 'pf') || F.kTop, e = F.E.find(x => /Power Quality/i.test(x.agent)) || F.e0; return {
      kind: 'Power quality dashboard',
      user: {
        purpose: `${F.me} shows if voltage, harmonics, unbalance and power factor at ${F.where} stay inside the limits at each measuring point. The electrical head uses it each week and after each power quality event.`,
        questions: ['Which measuring point is outside its limits?', 'How many power quality events occurred, and what did they cost?', 'Is harmonic distortion inside the limit?', 'Does the billing power factor earn the incentive?'],
        ...qBuilt(F, 'Voltage, current, harmonics and power factor', /power quality/i, 'All electrical values are measured. The cost of an event is an estimate from the lost load and the affected equipment.'),
        howToUse: ['Read compliance by measuring point. Start with the points below 100 %.', 'Read the power quality events for the period and their ₹ value.', 'Check current THD on the transformers against the limit.', 'Check the billing power factor against the incentive band.', 'Open the linked alert for the cause and the action.', 'Download the CSV for the electrical inspector or the utility.'],
        decisions: [e ? { decision: `Act: ${low(rc(e))}`, who: 'Electrical head', value: evValue(F, e) } : b.user.decisions[0], { decision: 'Repair or add harmonic filters and capacitor steps', who: 'Electrical head', value: F.kLine(pf) }, { decision: 'If a claim to the utility for supply events is justified', who: 'Energy manager', value: 'Each event has a time, a size and a cost' }],
      },
      presenter: {
        audience: 'Electrical head and the energy manager.',
        hook: 'Poor power quality does not stop the site at once. It heats transformers, trips drives and shortens the life of equipment. Most sites measure it only after a failure.',
        story: [`Open ${F.me}. Say: power quality at each measuring point of ${F.co}, against the limits.`, 'Point to compliance by measuring point. Show the one below 100 %.', 'Show the events for the period and their ₹ value.', e ? `Say: “${noDot(e.title)}”.` : 'Show current THD against the limit.', e ? `Give the cause: ${low(noDot(e.diagnosis.title))}. Read the action: ${rc(e)}.` : 'Give the cause and the action.', `Show the billing power factor. ${F.kLine(pf)}.`, 'Close: the site finds the problem before the transformer or the drive fails.'],
        objections: [OBJ.live(F), OBJ.cause(), { q: 'Do we need power quality analysers on each feeder?', a: 'No. Class A analysers go at the incomer and the main transformers. Existing multifunction meters cover the feeders.' }],
      } }; },
    power: (F, b) => { const k = F.K.find(x => x.id === 'ubc') || F.kTop, e = F.E.find(x => /Combustion/i.test(x.agent)) || F.e0; return {
      kind: 'Combustion and coal quality dashboard',
      user: {
        purpose: `${F.me} shows the combustion quality at ${F.where}: unburnt carbon, excursions and the quality of the coal as fired. The boiler engineer and the fuel team use it each day.`,
        questions: ['Is unburnt carbon in fly ash inside its limit?', 'What did combustion and coal excursions cost?', 'Did the coal quality change?', 'Which mill or burner setting must change?'],
        ...qBuilt(F, 'Flue gas, mill and ash values', /combustion/i, 'O₂, temperatures and flows are measured online. Unburnt carbon and coal quality are laboratory results. The cause and the ₹ value of an excursion are estimates.'),
        howToUse: ['Read unburnt carbon in fly ash against the limit.', 'Read the excursions for the period and their ₹ value.', 'Check the coal quality as fired against the design coal.', 'Read the causes and the action for each.', 'Open the linked setpoint recommendation.', 'Check the result on the next ash sample.'],
        decisions: [{ decision: 'Which mill and air settings to change', who: 'Boiler engineer', value: F.kWorth(k) }, e ? { decision: `Act: ${low(rc(e))}`, who: 'Shift charge engineer', value: evValue(F, e) } : b.user.decisions[1], { decision: 'If the coal blend must change', who: 'Fuel manager', value: 'Coal quality sets the limit of what combustion tuning can give' }],
      },
      presenter: {
        audience: 'Boiler engineer, operations head and the fuel manager.',
        hook: 'Unburnt carbon is fuel that the plant bought and sent to the ash pond. The lab result arrives hours after the coal is burnt.',
        story: [`Open ${F.me}. Say: combustion quality of ${F.co}, with the coal beside it.`, `Give the number. ${F.kLine(k)}.`, 'Show the excursions for the period and their ₹ value.', e ? `Say: “${noDot(e.title)}”.` : 'Show the coal quality against design.', e ? `Give the cause: ${low(noDot(e.diagnosis.title))}. Read the action: ${rc(e)}.` : 'Give the cause and the action.', `Give the result: ${low(F.kMove(k))}.`, 'Close: the plant tunes combustion for the coal it has today, not for the design coal.'],
        objections: [OBJ.cause(), OBJ.live(F), OBJ.write()],
      } }; },
  },
  energy: {
    res: (F, b) => { const k = F.K.find(x => x.id === 'p50') || F.K.find(x => x.id === 'cuf') || F.kTop, e = F.E.find(x => /Grid|SS-|PTR/i.test((x.agent || '') + x.asset)) || F.e0; return {
      kind: 'Energy export dashboard',
      user: {
        purpose: `${F.me} shows the energy that ${F.where} exports against the P50 plan and the evacuation limit, and when export is lost. The portfolio head and the asset managers use it each day and for the monthly generation report.`,
        questions: ['Is export on the P50 plan?', 'Which site is behind its schedule?', 'When in the day is export lost?', 'How close is peak export to the evacuation capacity?', 'Which action recovers the most energy?'],
        howToUse: ['Read daily export against P50 for the period.', 'Compare the sites. Start with the one furthest behind.', 'Check peak export against the evacuation capacity.', 'Open “When export is lost”. It shows the hours and the cause.', 'Read the actions that need your decision.', 'Open the linked recommendation for the detail.'],
        decisions: [{ decision: 'Which site gets attention first', who: 'Portfolio head', value: F.kWorth(k) }, e ? { decision: `Act: ${low(rc(e))}`, who: 'Site in-charge', value: evValue(F, e) } : b.user.decisions[1], { decision: 'If the generation forecast for the month must change', who: 'Asset manager', value: 'The forecast goes to the off-taker and the lenders' }],
      },
      presenter: {
        audience: 'Portfolio head, asset manager and the investor reporting team.',
        hook: 'The owner reports generation against P50 each month. The gap is known at month end, when nothing can change it.',
        story: [`Open ${F.me}. Say: export of ${F.co} against plan, day by day.`, `Give the number. ${F.kLine(k)}.`, 'Compare the sites. Point to the one furthest behind schedule.', 'Show peak export against the evacuation capacity.', 'Open “When export is lost”. Point to the hours with the largest loss.', e ? `Link it to a live finding: “${noDot(e.title)}”.` : 'Read the first action that needs a decision.', `Close: ${low(F.kMove(k))}. The owner sees the gap on the day, not at month end.`],
        objections: [OBJ.live(F), OBJ.write(), { q: 'Where does P50 come from?', a: 'From your energy yield assessment. The platform stores it as the plan and compares the measured export with it, corrected for the real weather.' }],
      } }; },
    power: (F, b) => { const k = F.K.find(x => x.id === 'apc') || F.kTop, e = F.E.find(x => /Auxiliary/i.test(x.agent)) || F.e0; return {
      kind: 'Auxiliary power dashboard',
      user: {
        purpose: `${F.me} shows how much of its own generation ${F.where} uses, and which drives take it. The operations head and the electrical engineer use it each day.`,
        questions: ['What is auxiliary power consumption against target?', 'Which drives take the most power?', 'Which drive runs above its design duty?', 'How does auxiliary power change with load?', 'Which action saves the most kW?'],
        howToUse: ['Read auxiliary power consumption against target.', 'Open “Where the auxiliary power goes”. The largest drives come first.', 'Compare the major drives with their design duty.', 'Check the load profile for part-load hours.', 'Read the actions and open the linked recommendation.', 'Check the kW of the drive after the change.'],
        decisions: [{ decision: 'Which auxiliary to optimise first', who: 'Operations head', value: F.kWorth(k) }, e ? { decision: `Act: ${low(rc(e))}`, who: 'Shift charge engineer', value: evValue(F, e) } : b.user.decisions[1], { decision: 'Which drive gets a VFD or an overhaul', who: 'Station head', value: 'A drive that runs above design duty wastes power each hour' }],
      },
      presenter: {
        audience: 'Operations head, electrical head and the station head.',
        hook: 'Each unit that the auxiliaries use is a unit that the station cannot sell. A passing valve or a fan at the wrong speed costs power each hour.',
        story: [`Open ${F.me}. Say: the power that ${F.co} uses to make power.`, `Give the number. ${F.kLine(k)}.`, 'Open “Where the auxiliary power goes”. Point to the largest drives.', 'Compare one drive with its design duty.', e ? `Link it to a live finding: “${noDot(e.title)}”.` : 'Read the first action.', e ? `Read the action: ${rc(e)}.` : 'Give the kW that the action saves.', `Close: ${low(F.kMove(k))}${k.lakh ? `. That is ${money(k.lakh)} a year` : ''}.`],
      } }; },
  },
};
const withVar = (view, fn) => F => { const b = fn(F); const v = VAR[view][F.family]; return over(b, v && v(F, b)); };
T.cost = withVar('cost', T.cost);
T.quality = withVar('quality', T.quality);
T.energy = withVar('energy', T.energy);

/* A custom board made by the Copilot or a user: text from its widgets. */
const W_TEXT = { headline: 'a one-line summary of the gaps', kpis: 'KPI tiles with the ₹ at stake', kpi_compare: 'progress from baseline to target', kpi_trend: 'a KPI trend', tag_trend: 'tag trends with limits', gauge: 'gauges', production: 'production against plan',
  energy: 'demand against contract', pareto: 'a Pareto of losses or defects', losses: 'a Pareto of losses', table: 'tables by line or tag', site_compare: 'a comparison of sites', asset_health: 'asset health, worst first', alerts: 'open alerts', setpoints: 'setpoint recommendations', live: 'live tiles', text: 'notes' };
T.custom = F => {
  const ws = F.a.spec?.widgets || [], types = [...new Set(ws.map(w => w.type))];
  const ids = [...new Set(ws.flatMap(w => [w.asset, ...(w.assets || [])]).filter(Boolean))];
  const kp = (ws.find(w => w.type === 'kpis' || w.type === 'headline')?.ids || []).map(id => F.K.find(k => k.id === id)).filter(Boolean);
  const k = [...kp].sort((x, y) => (y.lakh || 0) - (x.lakh || 0))[0] || F.kTop, e = F.evOn(ids) || F.e0;
  const tt = ws.find(w => w.type === 'tag_trend');
  const has = t => types.includes(t);
  return {
    kind: 'Custom dashboard',
    user: {
      purpose: `${F.me} is a board made for one role at ${F.where}. It puts ${list(types.slice(0, 4).map(t => W_TEXT[t]).filter(Boolean)) || 'the main KPIs and alerts'} on one page${ids.length ? ` for ${list(ids.slice(0, 3))}${ids.length > 3 ? ' and more' : ''}` : ''}. Its owner uses it each day to decide what to act on.`,
      questions: [`Is ${low(k.name)} on target?`, has('pareto') || has('losses') ? 'Which loss or defect is the largest?' : 'What is the gap worth in ₹?', tt ? `Is ${tt.tag.replace(/_/g, ' ')} on ${tt.asset} inside its limits?` : 'Which trend moves away from target?', has('alerts') || e ? 'Which alert on my assets is open?' : 'What changed in the period?', has('setpoints') ? 'Which setpoint change can I approve?' : 'What do I act on first?'].filter(Boolean),
      howToUse: ['Set the period at the top. Each widget follows it.', has('headline') ? 'Read the headline. It names the biggest gap, the top loss and the open alerts.' : `Read the KPI tiles first. ${F.kLine(k)}.`, tt ? `Check the trend of ${tt.tag.replace(/_/g, ' ')} on ${tt.asset}. It shows the limits and the hours outside them.` : 'Read the charts from top to bottom. Each title states the insight.', e ? `Look at the alert on ${e.asset}: “${noDot(e.title)}”.` : 'Check the open alerts.', 'Click the Copilot icon on a widget to ask about it.', 'Ask the Copilot to add or remove a widget. The change saves as a new version.'],
      decisions: [
        { decision: `What to do about ${low(k.name)}`, who: k.owner, value: F.kWorth(k) },
        e ? { decision: `Act on ${e.asset}: ${low(rc(e))}`, who: 'Owner of this board', value: evValue(F, e) } : { decision: 'Which gap to act on today', who: 'Owner of this board', value: F.kWorth(F.kTop) },
        has('setpoints') && F.s0 ? { decision: `Approve: ${low(noDot(F.s0.name))}`, who: 'Process in-charge', value: noDot(F.s0.gain) } : { decision: 'What to escalate to the plant head', who: 'Owner of this board', value: `${money(F.kTotal)} a year across all KPIs` },
      ],
      howBuilt: built(F, {
        sources: ids.length ? `The widgets read ${F.srcFor(ids.slice(0, 6))}.` : undefined,
        agents: `The Copilot built this board from a prompt. It used ${ws.length || 'standard'} widgets from the library and only real KPI, asset and tag names of the plant. ${F.E.length ? `Alerts come from ${list([...new Set(F.E.map(x => x.agent))].slice(0, 2))}.` : ''}`,
        refresh: has('live') ? 'Live tiles update every 10 seconds. Other widgets follow the period.' : 'Each widget follows the period at the top. Trends are hourly values.',
        measured: 'KPI and tag values are measured. The ₹ at stake, asset health and setpoint gains are estimates.',
      }),
      tips: ['One board per role works better than one board for all.', 'Each widget title states the insight. If a title is not useful to you, ask the Copilot to change the widget.'],
    },
    presenter: {
      audience: `The role in the board name. Use it to show that each user gets a personal view.`,
      hook: 'Standard dashboards answer standard questions. Each manager has a different question. A new dashboard from IT takes weeks.',
      story: [
        `Open ${F.me}. Say: the Copilot made this board from one prompt.`,
        `Point to the tiles. ${F.kLine(k)}.`,
        `Give the value: ${F.kSay(k)}.`,
        tt ? `Show the trend of ${tt.tag.replace(/_/g, ' ')} on ${tt.asset}. The limits and the hours outside them are on the chart.` : 'Show one chart. Read its title: it states the insight, not only the metric.',
        e ? `Point to the alert: “${noDot(e.title)}”. The action is: ${rc(e)}.` : 'Point to the open alerts.',
        'Open the Copilot. Ask it to add one widget, for example a trend of one tag. Show the new version in Versions.',
        'Close: the user owns the board. No project and no code are necessary to change it.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'fact', 'data'),
      objections: [OBJ.change(), OBJ.live(F), { q: 'Can the Copilot invent a number?', a: 'A widget reads only from the plant database through defined tools. Policy P-10 makes each answer show its data source.' }],
      nextStep: `Open ${F.nm('rca')} to go from the board to an action. Or open ${F.nm('page')} to show a page that the Copilot wrote.`,
      timeBox: '2 minutes',
    },
  };
};

/* ---------- process and asset views (mimics) ---------- */
const LVL = { L1: 'area overview', L2: 'process unit view', L3: 'equipment view' };
function mimicHelp(F, m, o = {}) {
  const all = !o.assets;   // an area overview shows every asset of the plant
  const e = all ? F.e0 : F.evOn(o.assets), other = e ? null : F.e0, s = (e && F.sOn(e.asset)) || (o.assets || []).map(F.sOn).find(Boolean) || null;
  const k = o.kpi ? (F.K.find(x => x.id === o.kpi) || F.kTop) : (s && F.K.find(x => x.id === s.kpi)) || F.kTop;
  const what = noDot(m.desc);
  const ids = o.assets && o.assets.length ? o.assets : e ? [e.asset] : [];
  const ctx = { F, e, s, k, m };
  const g = v => (typeof v === 'function' ? v(ctx) : v);
  const evBeats = e ? [
    `Point to ${F.aName(e.asset)}. Say: “${noDot(e.title)}”.`,
    `Click it. The inspector shows the live tags, the health and the cause: ${low(noDot(e.diagnosis.title))}, ${conf(e)} % confidence.`,
    `Read the recommendation: ${rc(e)}. Give the value: ${low(evValue(F, e))}.`,
  ] : [`Click ${ids[0] ? F.aName(ids[0]) : 'one asset'}. The inspector shows its live tags, health and remaining life. No agent alert is open on this screen now.`,
    other ? `Say: when a value drifts, the unit changes colour here and the agent adds the cause. The urgent item of the plant now is on a different screen: “${noDot(other.title)}”.` : 'Say: when a value drifts, the unit changes colour here and the agent adds the cause.',
    s ? `Show the open recommendation for this unit: ${low(F.spLine(s))}. The gain is ${low(noDot(s.gain))}.` : `Give the value: ${F.kSay(k)}.`];
  return {
    kind: g(o.kind) || `Process view · ${m.level}`,
    user: {
      purpose: g(o.purpose) || `${F.me} is the ${LVL[m.level] || 'process view'} of ${F.where}. It shows ${low(what)}. ${m.level === 'L1' ? 'Managers and shift heads use it to see the full area and find where to look.' : m.level === 'L3' ? 'Engineers and technicians use it to check one machine in detail.' : 'Operators and process engineers use it during the shift to see the process as one system.'}`,
      questions: g(o.questions) || ['Is each unit in its normal state?', 'Which value is outside its limit, and where in the process?', 'What is upstream and downstream of a problem?', e ? `What do we do about ${e.asset}?` : 'Which asset needs a closer look?'],
      howToUse: g(o.howToUse) || [...(g(o.see) || ['Read the drawing in the direction of the flow, from the inlet to the outlet.', 'Look at the colours. Red is an alarm. Amber is a warning.']), e ? `Click ${e.asset}. The inspector shows its live tags, health, remaining life and the open alert.` : `Click an asset${ids[0] ? `, for example ${ids[0]}` : ''}. The inspector shows its live tags, health and remaining life.`, e ? 'Read the recommendation in the inspector.' : 'If an asset has an open alert, the inspector shows the recommendation.', 'Select Asset twin for the trend and the evidence, or Ask to question the Copilot.', 'Compare the values upstream and downstream to confirm the cause.'].slice(0, 6),
      decisions: g(o.decisions) || [
        e ? { decision: `Act on ${F.aName(e.asset)}: ${low(rc(e))}`, who: g(o.who) || 'Shift engineer with the department head', value: evValue(F, e) } : { decision: 'Which unit to check first when a value drifts', who: g(o.who) || 'Shift engineer', value: F.kWorth(k) },
        s ? { decision: `Approve the change: ${low(noDot(s.name))}`, who: 'Process in-charge', value: noDot(s.gain) } : { decision: 'If the load or the rate must change', who: 'Shift head', value: 'The limits of each tag are on the drawing. Stay inside them' },
        { decision: 'Escalate now or watch for one more hour', who: 'Operator', value: 'An early call costs minutes. A late call can cost a stop' },
      ],
      howBuilt: built(F, {
        sources: `The live values come from ${F.srcFor(ids.length ? ids : F.assets.slice(0, 5).map(x => x.id))}.`,
        uns: `Each value on the drawing is bound to a tag in the Unified Namespace${ids[0] ? `, for example ${F.uns(ids[0])}` : ''}. Faclon draws the view from the plant P&ID and single-line diagram, as an ISA-101 ${LVL[m.level] || 'process view'} (${m.level}).`,
        agents: g(o.agents) || `${e ? `The ${e.agent}` : `The ${F.agent(/process|health/i)}`} adds the alert and the recommendation in the inspector when it finds an anomaly. The drawing shows data only.`,
        refresh: 'Values and animations update every 10 seconds.',
        measured: g(o.measured) || 'The values on the drawing are measured. Health, remaining life and the recommendation are model estimates.',
        change: 'Ask the Copilot to make a new view of this drawing or to add it to a custom board. Faclon changes the drawing itself when the plant changes. Each change is a version. Use Show in to place it under Monitoring or Decision boards.',
      }),
      tips: g(o.tips) || ['The drawing follows the ISA-101 style: grey when normal, colour only when a value needs attention.', 'Use Open in new tab to put the view on a wall screen.'],
    },
    presenter: {
      audience: g(o.audience) || (m.level === 'L1' ? 'Plant head and operations head.' : 'Operations head, process engineers and the control room.'),
      hook: g(o.hook) || 'The control system shows values. It does not show health, cause or the next action. This view adds them on the same drawing the operator knows.',
      story: g(o.story) || [
        ...(g(o.beats) || [`Open ${F.me}. Say: this is the ${LVL[m.level] || 'process view'} of ${F.co}, drawn from the plant P&ID.`, `Follow the flow with the pointer: ${low(what)}.`, 'Say: the screen is grey when all is normal. Colour appears only where action is necessary.']),
        ...evBeats,
        g(o.close) || (e ? 'Close: the operator sees the process, the problem and the action on one screen. Nothing is written to the control system.' : 'Close: the operator sees the process and its health on one screen. Nothing is written to the control system.'),
      ],
      proofPoints: g(o.proof) || [...new Set([e ? `In this plant the ${e.agent} found “${noDot(e.title)}” from live data.` : null, plantProof(F, k), PROOF.data, PROOF.assets].filter(Boolean))].slice(0, 3),
      objections: g(o.objections) || [OBJ.live(F), OBJ.write(), { q: 'Is this a second SCADA?', a: 'No. It is a read-only view for decisions. Your SCADA keeps control. This view adds health, cause and recommendation from all sources.' }],
      nextStep: g(o.next) || (e ? `Open the asset twin of ${e.asset} from the inspector. Then open ${F.nm('rca')} for the root cause, or ${F.nm('setpoints')} for the recommended changes.` : `Open ${F.nm('rca')} to show the open items of the plant. Or open ${F.nm('setpoints')} for the recommended changes.`),
      timeBox: o.time || '2 minutes',
    },
  };
}

/* Agent boards (charts and one agent finding, not a drawing): the same help frame with board words. */
const AB = o => ({ ...o, kind: 'Decision board · agent', time: '3 minutes',
  purpose: ({ F }) => `${F.me} is the board of the ${o.agent} at ${F.where}. It shows ${o.shows}. ${o.who} uses it ${o.when}.`,
  howToUse: ['Read the tiles first. A red or amber number needs action.', o.read, 'Read the Agent finding card: the cause and the facts.', 'Select an action on the card to send it for approval.', 'Compare the blue series with the grey series. Grey is the best case or the baseline.'],
  story: ({ F }) => [`Open ${F.me}. Say: ${o.say}`, ...o.pts, 'Read the Agent finding card. Select the first action.', 'Close: the agent finds the cause and prepares the action. A person approves it.'],
  tips: ['Blue is the value now. Grey is the best case or the baseline. Red, amber and green show a status only.', 'Move the pointer over a bar or a line to read the exact value.'],
  agents: `The ${o.agent} compares each value with its band, its limit or the best case, and writes the finding card. The charts show data only.`,
  next: ({ F }) => `Open ${F.nm('rca')} for the full root cause. Or open ${F.nm('setpoints')} for the recommended changes.`,
  objections: ({ F }) => [OBJ.live(F), OBJ.write(), { q: 'Who decides, the agent or our people?', a: 'Your people decide. The agent finds the cause, gives the facts and prepares the action. A person approves each action.' }] });

/* Prince Pipes group boards: the same audience and the same source of data for each. */
const PP = o => AB({ audience: 'The managing director, the operations head and the plant heads.',
  measured: 'Machine values come from the PLC or the controller of each machine, energy from the meters, and orders and stock from Dynamics 365. The cause and the value in rupees are findings of the agent. All values on this board are demo values.', ...o });

/* Flagship screens: what is special on each drawing. Functions get { F, e, s, k, m }. */
const MIMIC = {
  'cement/kiln-line': { assets: ['PH-01', 'KL-01', 'ID-01', 'CL-01'], kpi: 'krf', audience: 'Process head, kiln in-charge and the plant head.',
    hook: 'A cyclone jam stops the kiln for about 9 hours. The draft shows it hours before. Nobody watches one draft value among thousands.',
    questions: ['Is the kiln stable now?', 'Is a cyclone building up material?', 'Is the shell temperature safe along the kiln?', 'Is the cooler recovering the heat?', 'Which setpoint must change?'],
    see: ['Start at the preheater tower. Read the draft and temperature of each cyclone from C1 to C5.', 'Follow the gas to the ID fan and the material down to the kiln and the cooler.'],
    beats: ({ F }) => [`Open ${F.me}. Say: preheater, kiln and cooler of ${F.co} on one screen.`, 'Follow the material from the tower to the cooler. Then follow the gas up to the ID fan.', 'Point to the cyclone drafts. Say: a jam shows here hours before the stop.'],
    close: ({ F, k }) => `Close: one avoided jam saves a kiln stop. ${F.kMove(k)}.` },
  'steel/blast-furnace': { assets: ['BF-01', 'BFT-01', 'BFH-01', 'STV-01', 'STV-02', 'STV-03', 'PCI-01'], kpi: 'fuel', audience: 'Iron-making head and the operations head.',
    hook: 'The blast furnace runs for years without a stop. A small drift in the stack or the hot blast costs fuel on each tonne.',
    questions: ['Is the stack profile normal?', 'Is the hot blast temperature and pressure stable?', 'Which stove is on blast and which is on gas?', 'Is the top gas use efficient?', 'Is the cast house on schedule?'],
    see: ['Start at the stoves. Check which stove is on blast and the hot blast temperature.', 'Read the stack from tuyeres to top: pressures, temperatures and top gas.'],
    beats: ({ F }) => [`Open ${F.me}. Say: stoves, hot blast, stack, top gas and cast house of ${F.co}.`, 'Follow the hot blast from the stoves to the tuyeres. Then follow the gas up the stack.', 'Say: fuel rate and stability depend on these few values. They are from different systems. Here they are together.'] },
  'ems/sld': { assets: ['TR-02', 'BB-01', 'GRID-01', 'APFC-01', 'HF-01'], kpi: 'md', audience: 'Electrical head, energy manager and the facility head.', who: 'Electrical in-charge',
    hook: 'A hot joint or an overloaded transformer does not trip at once. It heats for days. The single-line diagram on paper cannot show that.',
    questions: ['How much power comes from grid, solar and DG now?', 'How is each transformer loaded?', 'Is any feeder or joint hot?', 'Is the power factor inside the incentive band?', 'Is the harmonic filter in service?'],
    see: ['Start at the grid incomer. Read kVA and power factor against the contract.', 'Follow the power down: transformers, busbars and feeders. Check the load of each.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the full power network of ${F.co}, live.`, 'Start at the incomer. Give the demand against the contract. Then follow the power to the transformers and the busbars.', 'Point to solar, DG and the APFC. Say: sources and corrections are on the same drawing.'] },
  'ems/energy-flow': { assets: ['GRID-01', 'SOL-01', 'AR-01', 'CH-02', 'STZ-01'], kpi: 'sec', audience: 'Facility head, energy manager and the CFO.',
    hook: 'The campus pays one energy bill. Nobody can say how much goes to air, cooling, steam and each tenant or line.',
    questions: ['Where does the energy come from now?', 'Which utility takes the most?', 'How much is lost between source and use?', 'Which loss is the cheapest to remove?'],
    see: ['Read from left to right: grid, solar and DG, then the utilities, then the loads.', 'The width of each flow shows its size. Look for the widest flow to a utility.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every kWh of ${F.co}, from source to use.`, 'Point to the sources on the left. Give the share of grid, solar and DG.', 'Follow the widest flow to its utility. Say: this is where the money goes.'] },
  'ems/chw-circuit': { assets: ['CH-02', 'CH-01', 'CT-01', 'PCHP-01'], kpi: 'kwtr', audience: 'Utility head and the HVAC team.', who: 'Utility in-charge',
    hook: 'Chillers are often the largest electrical load. A fouled condenser adds cost each hour, and no alarm shows it.',
    questions: ['What is the kW/TR of each chiller?', 'Is the condenser approach normal?', 'Are the pumps and towers at the correct speed?', 'Which chiller must run for this load?'],
    see: ['Start at the chillers. Compare kW/TR of each unit.', 'Check supply and return temperature, then the cooling towers and pumps.'],
    beats: ({ F }) => [`Open ${F.me}. Say: chillers, pumps, towers and AHUs as one system.`, 'Compare the kW/TR of the chillers. Point to the one that is worst.', 'Say: the cause is often on the condenser side. Follow the water to the tower.'] },
  'ems/air-network': { assets: ['AR-01', 'AC-03', 'AC-01', 'ADR-01'], kpi: 'air', audience: 'Utility head and the energy manager.', who: 'Utility in-charge',
    hook: 'Compressed air is the most expensive utility. In many plants one third of it leaks. The compressor runs loaded on a holiday to feed leaks.',
    questions: ['Which compressors run loaded now?', 'What is the header pressure against the need?', 'How much air goes to leaks?', 'What is the specific power of each compressor?'],
    see: ['Start at the compressors. Check which run loaded and their specific power.', 'Follow the air through dryer and receiver to the header. Read the pressure and the leak load.'],
    beats: ({ F }) => [`Open ${F.me}. Say: compressors, dryers, receivers and the header of ${F.co}.`, 'Point to the compressors that run loaded. Give the header pressure.', 'Point to the leak load. Ask: do you know your leak percentage on a Sunday?'] },
  'ems/steam-network': { assets: ['STZ-01', 'BLR-02', 'BLR-01', 'PRDS-01', 'CRS-01'], kpi: 'blreff', audience: 'Utility head and the boiler house in-charge.', who: 'Utility in-charge',
    hook: 'A failed steam trap is silent. It loses steam every hour of the year. Most plants find it in the yearly audit.',
    questions: ['What is the efficiency of each boiler?', 'How much steam is lost at traps?', 'How much condensate returns?', 'Is the header pressure higher than the users need?'],
    see: ['Start at the boilers. Read steam flow, fuel and efficiency.', 'Follow the steam through the header and PRDS to the users. Check the trap zones and the condensate return.'],
    beats: ({ F }) => [`Open ${F.me}. Say: boilers, header, users, traps and condensate return.`, 'Give the boiler efficiency. Then follow the steam to the users.', 'Point to the trap zones. Say: each failed trap is a constant leak of fuel.'] },
  'power/boiler-scada': { assets: ['APH-01', 'ATT-01', 'BLR-01', 'ID-B', 'FUR-01'], kpi: 'beff', audience: 'Station head, operations head and the boiler engineer.', time: '3 minutes',
    hook: 'One percent of boiler efficiency is a large fuel bill. The losses hide in flue gas temperature, excess air and spray. The DCS shows them on ten different screens.',
    questions: ['Is combustion efficient: O₂, flue gas temperature and unburnt carbon?', 'Are the heat transfer surfaces clean?', 'Is the spray flow normal for this load?', 'Are the fans and mills healthy?', 'Which setpoint closes the heat-rate gap?'],
    see: ['Start at the furnace. Check mills in service, burner tilt and O₂.', 'Follow the flue gas: superheaters, reheater, economiser, APH, ESP, ID fan and stack. Watch the temperature at each step.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the full boiler of ${F.co} on one screen, from mills to stack.`, 'Follow the flue gas path with the pointer. Read the temperature drop across each section.', 'Say: a high exit temperature means heat that leaves through the stack.'],
    close: ({ F, k }) => `Close: ${low(F.kMove(k))}. Each step comes from findings like this one.` },
  'power/hbd': { assets: ['COND-01', 'TG-01', 'HPH-6', 'BFP-A'], kpi: 'nhr', audience: 'Performance engineer, station head and the CFO.', time: '3 minutes',
    hook: 'The design heat balance is a drawing in a file. The plant runs away from it each day. Nobody sees where the kcal are lost until the monthly test.',
    questions: ['Where does the cycle deviate from design at this load?', 'How many kcal/kWh does each deviation cost?', 'Is the condenser vacuum the main loss?', 'Are the heaters in service and effective?'],
    see: ['Read the live value and the design value at each point of the cycle.', 'Look for the largest deviation. The condenser and the heaters come first.'],
    beats: ({ F }) => [`Open ${F.me}. Say: this is the heat balance diagram, live, against design at the present load.`, 'Point to one node. Show live flow, pressure, temperature and enthalpy beside the design values.', 'Say: each deviation has a cost in kcal/kWh and in ₹.'],
    measured: 'Flow, pressure and temperature are measured. Enthalpy and the design values at this load are calculated from steam tables and the design heat balance.' },
  'power/aux-scheduler': { assets: ['BFP-A', 'CT-01', 'ID-B', 'CWP-A'], kpi: 'apc', audience: 'Operations head and the electrical head.', who: 'Shift charge engineer',
    hook: 'Auxiliaries use a large share of generation. At part load the same fans and pumps often keep running.',
    questions: ['Which fans, pumps and mills must run for the load forecast?', 'Which drive can go to standby?', 'How many kW does the schedule save?', 'Is any running drive unhealthy?'],
    see: ['Read the load forecast at the top.', 'Compare the recommended run and standby state with the present state of each drive.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the recommended run and standby plan for each auxiliary, for the load forecast.`, 'Point to one drive where the recommendation differs from the present state.', 'Give the kW that the change saves. Say: the shift charge engineer decides.'] },
  'power/soot-blowing': { assets: ['APH-01', 'ATT-01', 'SH-01', 'ECO-01'], kpi: 'beff', audience: 'Boiler engineer and the operations head.', who: 'Shift charge engineer',
    hook: 'Most plants blow soot by the clock. They blow clean sections and waste steam. They miss the fouled sections and lose heat.',
    questions: ['Which boiler section is fouled?', 'What is the cleanliness factor of each section?', 'Which blowers must run, and in which sequence?', 'What is the heat-rate gain?'],
    see: ['Read the cleanliness factor of each section.', 'Read the recommended blower sequence and its expected gain.'],
    beats: ({ F }) => [`Open ${F.me}. Say: soot blowing by condition, not by the clock.`, 'Point to the section with the lowest cleanliness factor.', 'Show the recommended sequence. Say: only the blowers that give a gain.'],
    measured: 'Temperatures and flows are measured. The cleanliness factor and heat absorption are calculated from the heat balance of each section.' },
  'power/soot-automation': { assets: ['SH-01', 'ECO-01', 'APH-01', 'ATT-01'], kpi: 'beff', audience: 'Boiler engineer, shift charge engineer and the operations head.', who: 'Shift charge engineer',
    hook: 'The timer blows all 28 blowers 3 times a day. Clean tubes get steam they do not need, and a fouled platen waits for the clock.',
    questions: ['Which blower is running now, and why?', 'Are all permissives met?', 'Which section fouls fastest, and when is its next blow?', 'Which blowers have a fault?', 'How much steam do we save against the timer?'],
    see: ['Read the running blower and the permissives on Live sequence.', 'Read the fouling rate and time to trigger on Sections.', 'Read the faults on Blowers and the steam saved on Savings.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the blowers run on need, one at a time, after the shift in-charge approves the batch.`, 'Point to the ring on the running blower and the permissives. Say: the DCS interlocks stay in charge.', 'Open Blowers. Say: L-05 is slow, so the agent asks for a work order before the lance sticks.', 'Open Savings. Say: 23 % less blowing steam and 11 kcal/kWh better heat rate.'],
    measured: 'Temperatures, flows, lance position and motor current are measured. Cleanliness, fouling rate and heat back per blow are calculated.' },
  'power/setpoint-screen': { assets: ['BLR-01', 'FUR-01', 'MILL-B', 'CT-01'], kpi: 'nhr', audience: 'Operations head, performance engineer and the station head.', who: 'Shift charge engineer',
    hook: 'Each operator runs the unit in a different way. The best operator is some kcal/kWh better than the average. That gap is fuel.',
    questions: ['Which setpoints differ from the recommended values?', 'What is the heat-rate gain of each change?', 'Is each recommendation inside the safe limits?', 'What is the total gain if we apply all?'],
    see: ['Compare the current and the recommended value at each point on the boiler and the turbine.', 'Read the expected heat-rate gain of each change.'],
    beats: ({ F }) => [`Open ${F.me}. Say: current and recommended setpoints on the unit drawing.`, 'Point to one setpoint with a gap. Give the current and the recommended value.', 'Give its gain in kcal/kWh and in ₹.'] },
  'wind/nacelle': { assets: ['MP-WTG-07'], audience: 'Asset manager, O&M head and the reliability engineer.', who: 'O&M head', time: '3 minutes',
    hook: 'A gearbox failure means a crane, weeks of lost generation and a large invoice. The bearing temperature shows the wear months before.',
    questions: ['Is the drivetrain healthy: main bearing, gearbox and generator?', 'Which temperature or vibration is abnormal?', 'How long can the turbine run?', 'Must we derate until the repair?'],
    see: ['Read the drivetrain from rotor to generator: main bearing, gearbox stages, generator and converter.', 'Check the yaw and the power against the wind.'],
    beats: ({ F }) => [`Open ${F.me}. Say: we are inside the nacelle of one turbine of ${F.co}.`, 'Follow the drivetrain from the rotor to the generator. Read the temperatures.', 'Say: the SCADA of the OEM shows these values. It does not show the trend against the other turbines.'],
    close: 'Close: a planned bearing change in a low-wind week costs a small part of a gearbox failure.' },
  'solar/solar-sld': { assets: ['BH-INV-03', 'BH-PTR-01', 'BH-IDT-03', 'BH-INV-01'], audience: 'Asset manager and the O&M head.', who: 'O&M head',
    hook: 'A solar plant loses energy without noise. An inverter that derates at noon looks normal in the daily total.',
    questions: ['Which inverter produces less than its neighbours?', 'Is any inverter or transformer near its temperature limit?', 'How much power reaches the grid against the irradiance?', 'Where is the loss: strings, inverter, transformer or grid?'],
    see: ['Read from the strings and inverters to the transformers, the pooling substation and the grid.', 'Compare the inverters of one block. Look for the one that is different.'],
    beats: ({ F }) => [`Open ${F.me}. Say: one plant of ${F.co}, from strings to grid.`, 'Compare the inverters. Point to the one with the lower output or the higher temperature.', 'Follow the power to the pooling transformer and the grid.'] },
  'pharma-api/reactor-train': { assets: ['R-102', 'CF-202', 'R-101', 'RCVD-301'], audience: 'Production head, process engineer and QA.', who: 'Production head with QA',
    hook: 'One batch deviation costs an investigation, a delay and sometimes the batch. The temperature shows the excursion while there is time to act.',
    questions: ['In which phase is each reactor?', 'Is the mass temperature inside the validated range?', 'Is the utility supply sufficient?', 'Is a deviation developing?', 'Is the downstream equipment ready?'],
    see: ['Read each reactor: phase, mass temperature, jacket and pressure.', 'Follow the product to the centrifuge and the dryer.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the reactor train of ${F.co} with the batch phase of each vessel.`, 'Point to one reactor. Read the phase, the mass temperature and the jacket.', 'Say: the limits here are the validated ranges of the batch record.'],
    objections: ({ F }) => [OBJ.live(F), OBJ.write(), { q: 'Is it GMP compliant?', a: 'It is an advisory layer. It does not change the batch record or the validated control system. Each user action is logged in an audit trail. Validation scope is agreed with QA in the project.' }] },
  'pharma-formulation/osd-line': { assets: ['TP-02', 'COT-01', 'RMG-01', 'FBD-01'], audience: 'Production head, process engineer and QA.', who: 'Production head with QA',
    hook: 'Tablet weight variation is found at the in-process check. By then thousands of tablets are made. The press data shows it earlier.',
    questions: ['Is each step inside its critical process parameters?', 'Is tablet weight variation inside the IPC limit?', 'Is the coater at the correct exhaust temperature?', 'Which step holds the batch?'],
    see: ['Read the line in process order: granulation, drying, blending, compression and coating.', 'Check the critical parameter of each step against its limit.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the OSD line of ${F.co}, granulation to coating.`, 'Follow one batch through the steps. Read the critical parameter of each.', 'Say: the limits are the IPC limits from the batch record.'],
    objections: ({ F }) => [OBJ.live(F), OBJ.write(), { q: 'Is it GMP compliant?', a: 'It is an advisory layer. It does not change the batch record or the validated control system. Each user action is logged in an audit trail. Validation scope is agreed with QA in the project.' }] },
  'pipes/extrusion-line': { assets: ['EXT-L03', 'UTG-L05', 'VAC-L05', 'EXT-L07', 'HO-L05'], kpi: 'giveaway', audience: 'Plant head, production head and the extrusion in-charge.',
    hook: 'Resin is most of the cost of a pipe. Each gram above nominal weight is given to the customer free. The line runs heavy to stay safe.',
    questions: ['Is the melt pressure and temperature stable?', 'Is the weight per metre above nominal?', 'Is the vacuum and the cooling correct?', 'Is the haul-off speed matched to the output?', 'Which line gives away the most resin?'],
    see: ['Read the line in process order: mixer, extruder barrel zones, die, vacuum tank, haul-off and cutter.', 'Check the melt pressure and the weight per metre first.'],
    beats: ({ F }) => [`Open ${F.me}. Say: one extrusion line of ${F.co}, from the mixer to the belling machine.`, 'Follow the melt through the barrel zones to the die. Read the pressure.', 'Go to the weight per metre. Say: each percent above nominal is resin given away.'],
    close: ({ F, k }) => `Close: ${F.kSay(k)}. It comes from a control problem, not from capital.` },
  'auto/cnc-twin': { assets: ['HB-04', 'HB-03'], audience: 'Maintenance head, production head and the line lead.', who: 'Maintenance head', time: '3 minutes',
    hook: 'A spindle failure stops the line and can damage the part and the tool. The vibration shows the bearing defect days before.',
    questions: ['Is the spindle healthy?', 'What are the axis loads and the coolant state?', 'How long will the bearing last?', 'Must we cut the feed rate until the repair?'],
    see: ['Read the spindle first: vibration, bearing temperature and load.', 'Check the axes, the coolant and the tool.'],
    beats: ({ F }) => [`Open ${F.me}. Say: one CNC hobber of ${F.co} as a machine twin.`, 'Point to the spindle. Read vibration and bearing temperature.', 'Say: the machine controller has these signals. Nobody trends them against a failure pattern.'] },
  'conveyor/belt-health': { assets: ['VS-07', 'VS-09', 'IDL-05', 'VS-12'], audience: 'Head of raw material handling and the maintenance head.', who: 'Maintenance head', time: '3 minutes',
    hook: 'A belt tear stops the full feed chain. A long cut can destroy hundreds of metres of belt. A person cannot watch a moving belt for 24 hours.',
    questions: ['Is there a cut, a tear or edge damage on the belt?', 'Where on the belt is the defect, in metres?', 'Is the belt mistracked?', 'Is an idler hot?', 'Can the belt run to the next stop?'],
    see: ['Look at the camera view. The detected defects have a box and a class.', 'Read the position of each defect in metres from the tail. Then check idlers and pulleys.'],
    beats: ({ F }) => [`Open ${F.me}. Say: cameras watch the belt of ${F.co} all the time.`, 'Point to a detection box. Read the defect class and the position in metres.', 'Say: the maintenance team goes to the exact place. No walk along the belt is necessary.'],
    measured: 'The camera image, belt speed and temperatures are measured. The defect class, size and growth are results of the vision model, with a confidence value.' },
  'conveyor/tray-health': { assets: ['TRV-01', 'CHN-01', 'TRV-02'], audience: 'Sinter or pellet plant head and the maintenance head.', who: 'Maintenance head',
    hook: 'One cracked tray that falls can jam the chain and stop the line for a shift. Inspection by eye is possible only at a stop.',
    questions: ['Which trays are bent, cracked or missing?', 'What is the tray number of each defect?', 'Is the chain and the drive healthy?', 'Which trays must we change at the next stop?'],
    see: ['Look at the tray line. Each defective tray shows its number and defect class.', 'Check the chain and the drive values.'],
    beats: ({ F }) => [`Open ${F.me}. Say: each tray passes the camera and gets a check.`, 'Point to a tray with a defect. Read its number.', 'Say: the team prepares the correct trays before the stop.'],
    measured: 'The camera image and drive values are measured. The tray defect class is a result of the vision model, with a confidence value.' },
  'sheet-vision/inspection-live': { assets: ['CRM-S5', 'ALBR-02', 'CCSP-01', 'CRCAM-B'], audience: 'Quality head, line manager and the plant head.', who: 'Line manager with the quality head', time: '3 minutes',
    hook: 'A roll mark repeats on each turn of the roll. If nobody sees it, kilometres of strip become secondary grade.',
    questions: ['Which defects are on the strip now, and of which class?', 'Is a defect periodic, and from which roll?', 'Is the defect rate above the limit for this grade?', 'Are the cameras healthy?'],
    see: ['Select the line. Watch the moving strip and the detected defects.', 'Read the class and the position of each defect across the width.'],
    beats: ({ F }) => [`Open ${F.me}. Say: 100 % of the strip surface of ${F.co} is inspected, top and bottom.`, 'Point to a defect on the moving strip. Read its class.', 'Say: a periodic defect points to one roll. The pitch gives the roll diameter.'],
    measured: 'Images, speed and position are measured. The defect class and severity are results of the vision model, with a confidence value.' },
  'sheet-vision/coil-map': { assets: ['CRM-S5', 'CCSP-01', 'ALSIS-01'], audience: 'Quality head and the commercial team.', who: 'Quality head',
    hook: 'The grade of a coil is decided by a person with a sample from the coil end. A claim from the customer arrives weeks later.',
    questions: ['Where are the defects along the length and width of the coil?', 'Is the coil prime, secondary or on hold?', 'Which part of the coil can we cut out?', 'What is the evidence for the grade?'],
    see: ['Read the defect map: length on one axis, width on the other.', 'Click a defect to see its image, class and severity.'],
    beats: ({ F }) => [`Open ${F.me}. Say: one coil, each defect on a map, with an image.`, 'Point to a group of defects. Show the image of one.', 'Read the grade decision. Say: the rule is the customer specification, applied the same way each time.'],
    decisions: ({ F, e, k }) => [{ decision: 'Grade the coil: prime, secondary or hold', who: 'Quality head', value: F.kWorth(F.kIn('quality')) }, { decision: 'Cut out a defective length or downgrade the full coil', who: 'Line manager', value: 'The map shows the exact metres to cut' }, e ? { decision: `Fix the source: ${low(rc(e))}`, who: 'Line manager', value: evValue(F, e) } : { decision: 'Fix the source of the defect', who: 'Line manager', value: F.kWorth(k) }],
    measured: 'Defect positions and images are measured. The class, severity and grade decision come from the vision model and the grading rules.' },
  'safety/camera-wall': { assets: ['CAM-PS-02', 'CAM-FB-01', 'CAM-GT-01', 'CAM-ST-01'], audience: 'EHS head, plant head and the security head.', who: 'EHS head', time: '3 minutes',
    hook: 'The plant has many cameras and few people to watch them. The video is used after an incident, not before it.',
    questions: ['Where is a safety violation happening now?', 'Which rule is broken: PPE, zone, crowd or phone?', 'Which area repeats violations?', 'Are the cameras and the models healthy?'],
    see: ['Scan the camera tiles. A tile with a live detection has a coloured box.', 'Read the rule and the count on the tile.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the existing cameras of ${F.co}, each with a detection model.`, 'Point to a tile with a detection. Read the rule.', 'Say: the system counts and alerts. A supervisor does not watch video.'],
    measured: 'The video is measured. Each detection is a result of the vision model with a confidence value. The rules and limits are set by EHS.',
    objections: ({ F }) => [OBJ.live(F), { q: 'What about the privacy of workers?', a: 'The system detects a rule violation, not a person. Access to snapshots follows roles (policy P-06). Video stays on the site edge server.' }, { q: 'Do we need new cameras?', a: 'In most cases, no. The models run on your existing IP cameras through an edge server. Faclon adds cameras only for uncovered danger zones.' }] },
  'safety/incident-review': { assets: ['CAM-PS-02', 'CAM-FB-01', 'CAM-PM-02'], audience: 'EHS head and the area managers.', who: 'EHS head',
    hook: 'A near miss that is not recorded will repeat. Most near misses are never recorded because nobody saw them.',
    questions: ['What happened, where and when?', 'Which rule was broken?', 'Is this a repeat for the same group or location?', 'Which action was taken, and by whom?'],
    see: ['Read the snapshot, the rule and the time.', 'Check the history for the same location or contractor group.'],
    beats: ({ F }) => [`Open ${F.me}. Say: one violation, with its evidence, from ${F.co}.`, 'Show the snapshot and the rule.', 'Show the history. Say: repeats by one group point to a training or supervision gap.'],
    measured: 'The snapshot and time are measured. The rule match is a model result. The action is entered by a person.' },
  'chemicals/golden-batch': { assets: ['R-201', 'DC-201', 'CR-201', 'CHB-01'], audience: 'Production head, process engineer and the plant head.', who: 'Shift in-charge with the process engineer', time: '3 minutes',
    hook: 'The best batch and the average batch use the same recipe. The difference is in how each phase runs. That difference is yield and hours.',
    questions: ['Is the running batch inside the golden envelope?', 'In which phase did it leave the profile?', 'What is the predicted yield and cycle time?', 'What can the operator correct now?'],
    see: ['Read the running batch against the golden envelope, phase by phase.', 'Look at the conformance value and the predicted yield and cycle time.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the batch that runs now at ${F.co}, against the best batches of the same product.`, 'Point to the golden envelope. Show where the live curve leaves it.', 'Read the predicted yield and cycle time. Say: the prediction changes while there is time to act.'],
    measured: 'The live profile is measured. The golden envelope comes from the best past batches. Conformance, predicted yield and predicted cycle time are model estimates.' },
  'textiles/package-vision': { assets: ['PIS-01', 'SB-201', 'WB-201A', 'LAB-01'], kpi: 'agrade', audience: 'Promoters, the plant head and the quality head.', who: 'Quality head', time: '3 minutes',
    hook: 'People check yarn packages by eye, one in a few, at the end of a shift. A wrong tube colour or a broken filament reaches the customer. Then the claim is for the whole lot.',
    questions: ['Which grade did the camera give to this package, and why?', 'Which defect class is rising in this shift?', 'Which line and position sends the bad packages?', 'What is the A grade today on each line?'],
    see: ['Read the camera frame: the box, the defect class and the confidence.', 'Read the grade decision. Then read the findings by class and the grade mix by line.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every package of ${F.co} is checked on both faces before packing.`, 'Point to one box. Read the class, the confidence and the grade. Say: the reject has a snapshot as proof.', 'Show the findings by class. Say: broken filaments come from POY line 1, and the cause is on the process screen.'],
    measured: 'The camera image and the package count are measured. Defect class, confidence and grade are model results. The likely cause is a finding of the agent.' },
  'textiles/vision-wall': { assets: ['SPV-01', 'BRV-01', 'WHC-01', 'DSP-01'], audience: 'Promoters, the plant head, the safety officer and the dispatch head.', who: 'Plant head', time: '3 minutes',
    hook: 'The plant already has cameras. Nobody watches them all day. A drip on a spinneret, a plastic piece in cotton or smoke in the godown is seen too late.',
    questions: ['Is each spinneret face clean after wiping?', 'How much contamination is in the cotton now?', 'Is there smoke, a fallen cone or a forklift too close to a person?', 'Do the carton labels and the count match the order?'],
    see: ['Read each camera tile: the boxes and the status line below it.', 'Look for a tile with a red or amber frame. Select it to open the asset.'],
    beats: ({ F }) => [`Open ${F.me}. Say: six cameras of ${F.co}, read by one model server on site.`, 'Point to the godown tile. Say: yarn cartons and cotton burn fast, so seconds count.', 'Point to the dispatch tile. Say: the label is read and matched with the order before the truck leaves.'],
    measured: 'The camera images are measured. The boxes, classes and confidence values are model results. Counts per shift come from the vision server.' },
  'textiles/dty-hall': { assets: ['DTY-04', 'DTY-01', 'DTY-02', 'ATY-01'], kpi: 'dtyeff', audience: 'Promoters, the plant head and the texturising manager.', who: 'Texturising manager', time: '3 minutes',
    hook: 'A texturising hall has more than a thousand positions. One heater zone that is too hot gives yarn that dyes darker. Nobody sees it until the fabric is dyed.',
    questions: ['Which positions are stopped now?', 'Which machine has the most breaks per tonne?', 'Which positions made yarn outside the heater limit?', 'How many packages must be held?'],
    see: ['Read the map: one cell is one position, and the colour is its state.', 'Read the amber block on the machine with the heater deviation, and the alert card.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every texturising position of ${F.co} on one screen.`, 'Point to the amber block. Say: these positions ran above the heater limit, so their packages are on hold.', 'Read the alert card. Say: the hold is by position and hour, not the whole day of production.'],
    measured: 'Machine values are measured. The state of each position on the map is drawn from machine efficiency and is an illustration in this demo. The hold list is a finding of the agent.' },
  /* Prince Pipes group boards: eight plants, 844 machines. */
  'pipes/group-command': PP({ assets: ['EXT-L03', 'IMM-14', 'CPD-03'], kpi: 'oee', agent: 'group agent', who: 'The managing director', when: 'each morning',
    shows: 'the conversion cost, OEE, output, energy and give-away of the group, the scorecard of the eight plants and the alerts of the agents',
    hook: 'Eight plants send eight reports in eight formats, one day late. The managing director cannot compare them on one page.',
    questions: ['Which plant is behind plan today?', 'What is the conversion cost for each tonne now?', 'Which alert needs my decision?', 'Which plant is the benchmark?'],
    read: 'Read the plant scorecard. Select a plant name at the top to see the same board for that plant.',
    say: 'all eight plants and 844 machines of the group on one page, live.', pts: ['Point to the conversion cost tile. Say: this is the one number that all modules move.', 'Point to the scorecard. Say: each plant against the same measure, with no manual report.', 'Select Begusarai at the top. Say: the same board, for one plant.'] }),
  'pipes/plants-machines': PP({ assets: ['EXT-L03', 'IMM-14', 'CPD-03', 'CH-02', 'AC-01'], kpi: 'util', agent: 'group agent', who: 'The operations head', when: 'at any time',
    shows: 'each of the 844 machines as one tile with its run state, by plant and by machine type',
    hook: 'Nobody can say how many of the 844 machines run at this minute. The answer needs eight phone calls.',
    questions: ['How many machines run now?', 'Which machines are in breakdown?', 'Which plant has the most idle machines?'],
    read: 'Read the wall of tiles. One tile is one machine. Select a tile to read its values.',
    say: 'every machine of the group, one tile for each, by run state.', pts: ['Point to the count of running machines. Say: this comes from the machine, not from a logbook.', 'Select a red tile. Say: the reason and the open work order are on the tile.', 'Select Haridwar. Say: 261 machines of one plant, by type.'] }),
  'pipes/cost-of-operations': PP({ assets: ['EXT-L03', 'MDB-01', 'CPD-03'], kpi: 'sec', agent: 'value agent', who: 'The managing director and the CFO', when: 'each month',
    shows: 'the conversion cost for each tonne by plant and by month, and the yearly value of each lever by module and by plant',
    hook: 'The cost for each tonne differs between plants, but the reasons are hidden in power bills, scrap notes and overtime sheets.',
    questions: ['Where is the largest saving?', 'Which plant has the highest conversion cost, and why?', 'How much value is found, and how much is delivered?'],
    read: 'Read the value chart. Each bar is one lever: give-away, downtime, energy, rejection and others.',
    say: 'the conversion cost of each plant and the value that the agents found.', pts: ['Point to the cost by plant. Say: the gap to the best plant is the opportunity.', 'Point to the value bars. Say: each lever has a measured base, not an estimate.', 'Point to the trend. Say: the cost falls month after month.'] }),
  'pipes/prod-oee': PP({ assets: ['EXT-L03', 'EXT-L05', 'IMM-14'], kpi: 'oee', agent: 'production agent', who: 'The production head', when: 'in each shift',
    shows: 'OEE with availability, performance and quality by plant, output against plan by hour, and the downtime by reason',
    hook: 'OEE comes from a shift sheet the next morning. By then, the lost tonnes of the shift cannot be recovered.',
    questions: ['Is the output on plan this hour?', 'Which loss is the largest: availability, performance or quality?', 'Which lines hold back the plant?'],
    read: 'Read the output chart. Blue is the output of each hour and grey is the plan.',
    say: 'OEE and output of all plants, by hour, without manual entry.', pts: ['Point to the output by hour. Say: the gap to plan is seen in the same hour.', 'Point to the downtime reasons. Say: the machine gives the stop, the operator gives the reason on a tablet.', 'Read the finding. Say: the agent says which lines can recover the tonnes.'] }),
  'pipes/extrusion-lines': PP({ assets: ['EXT-L03', 'EXT-L05', 'EXT-L07', 'HO-L05'], kpi: 'oee', agent: 'extrusion agent', who: 'The extrusion in-charge', when: 'in each shift',
    shows: 'each of the 145 extrusion lines with its run state, the speed against the golden run, the slow lines and the output by product family',
    hook: 'A line that runs at 86 % of its best speed looks normal on the shop floor. Nobody sees the tonnes it does not make.',
    questions: ['Which lines run below the golden speed?', 'Which lines are stopped, and why?', 'Which die is near the end of its life?'],
    read: 'Read the wall of lines. An amber frame shows a line with drift. Select a line to read its values.',
    say: 'all 145 extrusion lines against their own best run.', pts: ['Point to the slow lines. Say: the golden run is the best past run of the same product on the same line.', 'Select a line. Say: speed, give-away, energy and die life in one place.', 'Read the finding. Say: the tonnes that the shift can still recover.'] }),
  'pipes/moulding-machines': PP({ assets: ['IMM-14', 'IMM-22', 'IMM-31'], kpi: 'mcpt', agent: 'moulding agent', who: 'The moulding in-charge', when: 'in each shift',
    shows: 'each of the 186 injection moulding machines with its run state, the cycle against the golden shot and the mould life used',
    hook: 'One second more on a 30 second cycle is 3 % of the output. On 186 machines, nobody can watch each cycle.',
    questions: ['Which machines have a longer cycle than the golden shot?', 'Which mould is near its service by shot count?', 'How many machines wait for a mould change?'],
    read: 'Read the wall of machines. Select a machine to read the mould, the cycle and the mould life.',
    say: 'all 186 moulding machines against their golden shot.', pts: ['Point to the machines with drift. Say: cycle or cooling time is above the golden shot.', 'Point to the mould life chart. Say: service by shot count, not by the calendar.', 'Read the finding. Say: the agent plans the mould service into the next changeover.'] }),
  'pipes/cpd-mixers': PP({ assets: ['CPD-03', 'CPD-04'], kpi: 'util', agent: 'compound agent', who: 'The CPD in-charge', when: 'in each shift',
    shows: 'each of the 46 hot mixer and cooler sets, the batch time against the golden batch by grade and the batches of the day',
    hook: 'A long batch in the mixer makes the extruders wait. A short batch gives a compound that does not gel correctly.',
    questions: ['Which mixer sets have a long batch time?', 'How many batches did each plant make today?', 'Does compound supply hold back extrusion?'],
    read: 'Read the batch time chart. An amber bar is a batch that is longer than the golden batch.',
    say: 'all 46 compound mixer sets and each batch of the day.', pts: ['Point to the batch time by grade. Say: the golden batch is the target for each grade.', 'Select a mixer set. Say: batches, energy for each batch and the next PM.', 'Read the finding. Say: the agent names the cause of the long batches.'] }),
  'pipes/production-planning': PP({ assets: ['EXT-L03', 'EXT-L05', 'CPD-03'], kpi: 'chg', agent: 'planning agent', who: 'The planning head', when: 'each day',
    shows: 'the line schedule with die changes for 24 hours, the raw material cover, the finished goods stock and the postings to Dynamics 365',
    hook: 'The plan is made in a spreadsheet and the actual is posted to the ERP the next day. Planning works with old data.',
    questions: ['Which die changes come in the next 24 hours?', 'Which raw material has less than 7 days of cover?', 'Did all production orders post to Dynamics 365?'],
    read: 'Read the schedule. Each row is one line and each block is one production order. A dark block is a die change.',
    say: 'the plan, the stock and the ERP postings in one place.', pts: ['Point to the schedule. Say: the actual comes from the line, the order comes from Dynamics 365.', 'Point to the raw material cover. Say: red is below the minimum cover.', 'Point to the ERP table. Say: output, scrap and consumption post without typing.'] }),
  'pipes/rejection-rework': PP({ assets: ['EXT-L03', 'IMM-14', 'VAC-L03'], kpi: 'rej', agent: 'quality agent', who: 'The quality head', when: 'in each shift',
    shows: 'rejection by plant, by reason for pipes and for fittings, by shift, and the lines and moulds with the highest rejection',
    hook: 'Rejection is weighed at the grinder, with no line, no reason and no time. The cause is lost before anyone asks.',
    questions: ['Which plant has the highest rejection?', 'What is the top reason for pipes and for fittings?', 'Which line or mould must be corrected first?'],
    read: 'Read the two reason charts. The first bar is the largest reason.',
    say: 'each rejected kilogram with its line, its reason and its shift.', pts: ['Point to the reasons. Say: the operator selects the reason on a tablet at the line.', 'Point to the table of lines and moulds. Say: a few lines make most of the rejection.', 'Read the finding. Say: the agent connects the reason with a process value.'] }),
  'pipes/give-away': PP({ assets: ['EXT-L05', 'UTG-L05', 'HO-L05'], kpi: 'giveaway', agent: 'give-away agent', who: 'The quality head and the plant head', when: 'in each shift',
    shows: 'give-away by plant and by product family, the weight per metre of one line against the specification, and the value in rupees',
    hook: 'Each pipe is a little heavier than the nominal weight, to be safe. This resin is given to the customer at no charge.',
    questions: ['How much resin does the group give away each day?', 'Which line runs above the upper specification?', 'What is the value in one year?'],
    read: 'Read the weight per metre chart. The grey line is the nominal weight and the red line is the upper specification.',
    say: 'the resin inside good pipes that nobody invoices.', pts: ['Point to the value tile. Say: give-away is the largest lever in a pipe plant.', 'Point to the weight chart. Say: the line runs above nominal for hours with no alarm.', 'Read the finding. Say: the agent gives the haul-off correction to return to nominal.'] }),
  'pipes/process-capability': PP({ assets: ['EXT-L03', 'UTG-L03', 'HO-L03'], kpi: 'giveaway', agent: 'SPC agent', who: 'The quality engineer', when: 'each day',
    shows: 'the control chart of pipe length against the set length, Cp and Cpk by line, and the length that is given away',
    hook: 'A pipe that is cut 5 mm longer is also give-away. Manual checks with a tape measure find it one time in a shift.',
    questions: ['Which lines are not capable (Cpk below 1.0)?', 'Did the mean of a line shift?', 'How much length does the group give away?'],
    read: 'Read the control chart. The red lines are the control limits. The mark shows where the mean shifted.',
    say: 'SPC on each cut of each pipe, not on a sample.', pts: ['Point to the shift of the mean. Say: seven points on one side break a rule, before a limit is crossed.', 'Point to Cpk by line. Say: below 1.33 the process is not capable.', 'Read the finding. Say: the agent names the encoder wheel as the cause.'] }),
  'pipes/material-reconciliation': PP({ assets: ['CPD-03', 'CPD-04', 'EXT-L03'], kpi: 'rej', agent: 'reconciliation agent', who: 'The plant head and the finance controller', when: 'each day',
    shows: 'resin issued against pipes made by plant, scrap, give-away and the material that is not accounted, and the additives of each batch against the BOM',
    hook: 'Resin is 80 % of the cost of a pipe. The book stock and the silo do not agree, and the difference is written off each month.',
    questions: ['How much material is not accounted, by plant?', 'Which CPD batches used more additive than the BOM?', 'Does the difference fall month after month?'],
    read: 'Read the balance chart. Blue is good output, light blue is scrap and amber is material that is not accounted.',
    say: 'each tonne of resin from the silo to the finished pipe.', pts: ['Point to the tile Not accounted. Say: this number is usually found only at the month end.', 'Point to the batch table. Say: each additive of each batch against the BOM.', 'Read the finding. Say: manual weighing at one station is the cause.'] }),
  'pipes/reliability': PP({ assets: ['DRV-L03', 'EXT-L03', 'IMM-22'], kpi: 'udt', agent: 'maintenance agent', who: 'The maintenance head', when: 'each day',
    shows: 'unplanned downtime, MTBF, MTTR and PM adherence by plant, the breakdown log of the day and the repeat failures',
    hook: 'The same fault returns each month, because the breakdown slip says only "repaired". Nobody counts the repeats.',
    questions: ['Which plant has the highest unplanned downtime?', 'Which breakdowns are open now?', 'Which faults repeat inside 30 days?'],
    read: 'Read the breakdown log. The column Same fault in 90 days shows a repeat failure.',
    say: 'each breakdown of the group, with its history and its spare.', pts: ['Point to the downtime by plant. Say: red is far above the target.', 'Point to the breakdown log. Say: the agent reads the OEM manual and the past fixes, and gives the repair steps.', 'Point to the repeat failures. Say: these need a root cause, not one more repair.'] }),
  'pipes/drive-health': PP({ assets: ['DRV-L03', 'DRV-L05', 'EXT-L03'], kpi: 'mtbf', agent: 'asset health agent', who: 'The maintenance head', when: 'each day',
    shows: 'the health of each of the 96 extruder drives from four vibration sensors, the fault reason and the remaining life',
    hook: 'A gearbox failure stops a line for days, and the spare has a long lead time. The vibration showed the defect weeks before.',
    questions: ['Which drives need action now?', 'What is the fault: bearing, misalignment or unbalance?', 'How many days remain before the trip limit?'],
    read: 'Read the tiles of the drives. Each tile shows the drive number and its health index from 0 to 100.',
    say: 'all 96 extruder drives, each with four vibration sensors.', pts: ['Point to the red tiles. Say: each one has a fault reason, not only an alarm.', 'Point to the velocity trend. Say: the first warning came 9 days before the stop.', 'Read the finding. Say: the agent names the bearing and the next drive at risk.'] }),
  'pipes/pm-checklists': PP({ assets: ['EXT-L03', 'IMM-14', 'CPD-03'], kpi: 'planned', agent: 'PM agent', who: 'The maintenance planner', when: 'each week',
    shows: 'PM that is due and overdue by run hours, shots and batches, PM adherence by plant and the checklists done by asset type',
    hook: 'PM by the calendar services an idle machine too early and a busy machine too late.',
    questions: ['Which PM tasks are overdue?', 'Which plant has the lowest PM adherence?', 'Are the checklists done on time?'],
    read: 'Read the table. The bar shows how much of the interval is used. Red is past 100 %.',
    say: 'PM that follows run hours, shots and batches.', pts: ['Point to the column Basis. Say: the machine counts its own run hours and shots.', 'Point to adherence by plant. Say: each plant against the same target.', 'Read the finding. Say: the agent places each task in the next die or mould change.'] }),
  'pipes/spares-tools': PP({ assets: ['EXT-L03', 'IMM-14', 'DRV-L03'], kpi: 'planned', agent: 'spares agent', who: 'The stores head and the maintenance head', when: 'each week',
    shows: 'the spares stock against what the PM plan needs, the die and mould life used, and the run hours of the screw and barrel sets',
    hook: 'A critical spare is found missing on the day of the breakdown. At the same time, crores of dead stock stay on the shelf.',
    questions: ['Which spares are below what the PM plan needs?', 'Which dies and moulds are near the end of their life?', 'How many screw and barrel sets are due?'],
    read: 'Read the spares table. Low shows a spare with less stock than the PM plan needs.',
    say: 'spares, dies and moulds against the work that comes.', pts: ['Point to the low spares. Say: the stock comes from Dynamics 365, the need comes from the PM plan.', 'Point to die and mould life. Say: life by run hours and shots, for each tool.', 'Read the finding. Say: the agent prepares the purchase requests with the lead time.'] }),
  'pipes/energy-intensity': PP({ assets: ['MDB-01', 'EXT-L03', 'CH-02', 'AC-01'], kpi: 'sec', agent: 'energy agent', who: 'The energy manager and the plant head', when: 'each day',
    shows: 'energy for each tonne by plant against the best week, energy by use, idle-time energy and the specific energy by machine type',
    hook: 'The power bill shows one number for the month. It does not show which machine used energy with no output.',
    questions: ['Which plant uses the most energy for each tonne?', 'How much energy goes to machines that are on with no output?', 'What is the gap to the best week of each plant?'],
    read: 'Read the first chart. Blue is this month and grey is the best week of the same plant.',
    say: 'energy for each tonne, for each plant and each machine type.', pts: ['Point to the grey bars. Say: each plant has already reached this value one time.', 'Point to idle-time energy. Say: machine on, no output. This is pure loss.', 'Read the finding. Say: the agent gives a stop rule for the utilities.'] }),
  'pipes/chilled-water': PP({ assets: ['CH-02', 'CH-05', 'VAC-L05'], kpi: 'sec', agent: 'water delivery agent', who: 'The utility in-charge', when: 'in each shift',
    shows: 'each chiller, cooling tower and pump by run state, the supply temperature against its band, ΔT and the specific power of the chillers',
    hook: 'Warm chilled water is seen first as oval pipes and a slower line. The chiller room and the extrusion hall do not talk.',
    questions: ['Is the supply temperature inside the band?', 'Which chiller has a low ΔT?', 'How many pumps run for the load of today?'],
    read: 'Read the supply temperature chart. The light block is the band of 11 to 13 °C.',
    say: 'all 300 chilled water machines, and the water that reaches the vacuum tanks.', pts: ['Point to the chart. Say: ΔT fell first, then the supply left the band.', 'Point to the wall. Say: 36 chillers, 40 towers and 224 pumps by run state.', 'Read the finding. Say: the agent starts the standby chiller and raises the cleaning.'] }),
  'pipes/compressed-air': PP({ assets: ['AC-01', 'AC-02', 'IMM-14'], kpi: 'sec', agent: 'air delivery agent', who: 'The utility in-charge', when: 'each day',
    shows: 'each compressor with its load factor, the air power against production, and the leak load by plant',
    hook: 'When production stops, the compressors continue. The power they use then is the leak, and nobody measures it.',
    questions: ['How large is the leak load of each plant?', 'Which compressors run with a low load factor?', 'What do the leaks cost in one year?'],
    read: 'Read the air power chart. The grey block is the time when production stopped.',
    say: 'all 33 compressors, and the air that is lost through leaks.', pts: ['Point to the grey block. Say: no user of air, so this power is the leak.', 'Point to the load factor chart. Say: amber compressors run almost unloaded.', 'Read the finding. Say: one compressor is enough at a stop.'] }),
  'pipes/water-network': PP({ assets: ['CH-02', 'CH-05', 'VAC-L05'], kpi: 'sec', agent: 'water delivery agent', who: 'The utility in-charge', when: 'in each shift',
    shows: 'the water network of one plant as a drawing: towers, pumps, chillers, the tank, the supply and return headers and each hall that uses the water',
    hook: 'The chiller room has its own screen and the halls have none. Nobody sees the water from the tower to the vacuum tank on one page.',
    questions: ['Which chillers and pumps run now?', 'What are the supply and return temperatures on the headers?', 'Which hall gets warm water?'],
    read: 'Follow the pipes from left to right. An amber frame shows the machine or the hall with a problem.',
    say: 'the full water delivery of one plant, from the cooling tower to the vacuum tank.', pts: ['Select Chennai. Say: this is the live network of one plant.', 'Point to the amber chiller. Say: ΔT fell, so the hall gets warmer water.', 'Select a machine. Say: the status start and the elapsed time come from the starter.'] }),
  'pipes/air-network': PP({ assets: ['AC-01', 'AC-02', 'IMM-14'], kpi: 'sec', agent: 'air delivery agent', who: 'The utility in-charge', when: 'in each shift',
    shows: 'the air network of one plant as a drawing: compressors, receivers, dryer, the ring main and each user with its flow, pressure and leak load',
    hook: 'Compressed air is the most expensive utility in the plant, and the pressure at the user is almost never measured.',
    questions: ['Which compressors are loaded now?', 'What is the pressure drop from the header to the users?', 'Where is the leak load?'],
    read: 'Follow the air from the compressor house to the ring main. An amber frame shows a compressor or a user with a loss.',
    say: 'the full air delivery of one plant, from the compressor to the point of use.', pts: ['Select Athal. Say: two compressors are loaded and moulding is stopped.', 'Point to the amber user. Say: the hall is stopped but the air is still on.', 'Select a compressor. Say: the load factor and the time in this state come from its relay.'] }),
  'pipes/kpi-analytics': PP({ assets: ['EXT-L03', 'EXT-L05', 'IMM-14'], kpi: 'oee', agent: 'analytics agent', who: 'The managing director and the plant heads', when: 'in each review',
    shows: 'one or more KPIs compared across plants, machine types, machines or shifts, for 24 hours, 7 days, 30 days or 12 months',
    hook: 'Each plant sends its own sheet with its own formula. A fair comparison of two plants takes a week.',
    questions: ['Which plant is the best and the worst on this KPI?', 'Is the gap between shifts or between plants?', 'What changed against the last period?'],
    read: 'Select the KPI, then what to compare, then the period. The ranking and the matrix use the same formula for all plants.',
    say: 'one tool to compare each KPI across plants, machines, shifts and time.', pts: ['Select OEE and Plants. Say: one formula for eight plants.', 'Change to Shifts. Say: the night shift is the gap, not the plant.', 'Read the finding. Say: the agent names the largest difference and its cause.'] }),
  'pipes/shift-report': PP({ assets: ['EXT-L03', 'IMM-14', 'CH-02'], kpi: 'oee', agent: 'shift report agent', who: 'The managing director and the plant heads', when: 'at the end of each shift',
    shows: 'the management report of the last shift for the group or for one plant: output, quality, maintenance, utility and the decisions for management',
    hook: 'The shift report is typed by hand and arrives the next morning. By then the shift is history.',
    questions: ['Did the shift make its plan?', 'Which breakdowns are still open?', 'Which decisions wait for management?'],
    read: 'Read the summary, then section 6. Each decision shows its value. Select a plant for its own report.',
    say: 'the shift report, made by the agent four minutes after the shift ends, with no manual entry.', pts: ['Point to the time. Say: four minutes after the shift, with no typing.', 'Point to section 6. Say: five decisions, each with its value.', 'Select Print. Say: the same page goes out as a PDF to management.'] }),
  'pipes/demand-benchmark': PP({ assets: ['MDB-01', 'CH-02', 'CPD-03'], kpi: 'sec', agent: 'demand agent', who: 'The energy manager', when: 'each day',
    shows: 'the peak demand against the contract demand by plant, the demand profile of a day, the power factor and the benchmark between plants',
    hook: 'One peak of 15 minutes above the contract demand sets a penalty for the full month.',
    questions: ['Which plant is near its contract demand?', 'Which plant is the benchmark for energy?', 'Is the power factor in the incentive range?'],
    read: 'Read the demand profile. The red line is the contract demand and the amber line is 95 % of it.',
    say: 'the demand of each plant and the benchmark between the eight plants.', pts: ['Point to the profile. Say: the peak comes when mixers and chillers start together.', 'Point to the benchmark table. Say: each plant against the best plant, measure by measure.', 'Read the finding. Say: a stagger of the starts keeps the peak below 95 %.'] }),

  'textiles/polymer-stability': AB({ assets: ['FN-103', 'VJ-104', 'HTM-105', 'MP-106'], kpi: 'waste', agent: 'polymer stability agent', audience: 'Promoters, the plant head and the CP plant manager.', who: 'The CP plant manager', when: 'in each shift',
    shows: 'IV and COOH of the melt against the band, the finisher values behind a drift, and the off-grade tonnes at rate changes',
    hook: 'A drift in polymer viscosity is seen hours later as breaks in spinning, and days later as a downgraded package. The DCS trend shows it, but nobody reads it in time.',
    questions: ['Is IV inside its band now?', 'What caused the last drift: vacuum or temperature?', 'How many tonnes go off-grade at a rate change?', 'Which shift holds IV best?'],
    read: 'Read the IV chart. The grey block is the drift, and the two marks show the agent flag and the effect in spinning.',
    say: 'the melt quality of the CP line for 72 hours, against its band.', pts: ['Point to the grey block. Say: the vacuum of the finisher rose, and IV fell.', 'Point to the two marks. Say: the flag came hours before spinning could feel it.', 'Show the off-grade bars. Say: the best rate change is the target for each one.'],
    measured: 'IV comes from the online viscometer. COOH comes from the LIMS. Vacuum and melt temperature come from the DCS. The cause and the lead time are findings of the agent.' }),
  'textiles/spinning-breaks': AB({ assets: ['SB-201', 'QA-201', 'WB-201A', 'SB-202'], kpi: 'brk', agent: 'spinning breaks agent', audience: 'Promoters, the plant head and the spinning manager.', who: 'The spinning manager', when: 'at the start of each shift',
    shows: 'breaks per tonne by line, breaks by position and day, breaks against spin pack age, full doff and the causes of downgrade',
    hook: 'A line average hides the bad positions. Nine positions can make most of the breaks of a line, and people find them only on rounds.',
    questions: ['Which line is above the break limit?', 'Which positions make most of the breaks?', 'Do the breaks follow the age of the spin packs?', 'How much full doff do we lose?'],
    read: 'Read the map: one column is one position, one row is one day. A dark cell has many breaks.',
    say: 'every break of POY line 1 in 7 days, by position.', pts: ['Point to the dark columns. Say: positions 9 to 17 make most of the breaks.', 'Show the dots. Say: these positions have the oldest spin packs.', 'Show the full doff line. Say: each break makes waste and one short package.'],
    measured: 'Breaks and doffs come from the MES and the winder controllers. Pack age comes from the pack change history. The cause is a finding of the agent.' }),
  'textiles/texturising-quality': AB({ assets: ['DTY-04', 'DTY-01', 'DTY-02', 'LAB-01'], kpi: 'agrade', agent: 'texturising quality agent', audience: 'Promoters, the plant head and the texturising manager.', who: 'The texturising manager', when: 'in each shift',
    shows: 'A grade, broken filaments and T2 tension of each machine against the best machine on the same merge and denier, the heater zones and the packages on hold',
    hook: 'Two machines make the same merge and denier, but not the same A grade. The difference is in the settings and the condition, and it is money.',
    questions: ['Which machine is below the best machine on the same merge?', 'Is the gap from tension, heater or broken filaments?', 'Which heater zone is outside its band?', 'Which packages are on hold?'],
    read: 'Read the A grade chart. The grey bar is the best machine on the same merge and denier.',
    say: 'each texturising machine against the best machine on the same merge.', pts: ['Point to DTY-04. Say: it is 3 points below DTY-01 on the same product.', 'Show the heater chart. Say: zone 7 is hot, so its yarn dyes darker.', 'Show the hold table. Say: the hold is by pallet and position, not the full lot.'],
    measured: 'Heater, tension and broken filament values are measured on the machines. A grade comes from the inspection station and the lab. The hold list is a finding of the agent.' }),
  'textiles/grade-change': AB({ assets: ['SB-211', 'GD-211', 'WB-211A', 'SB-201'], kpi: 'waste', agent: 'grade-change and recipe agent', audience: 'Promoters, the plant head and the production head.', who: 'The shift in-charge', when: 'before each product change',
    shows: 'transition waste and changeover time by product pair against the best past change, the steps of the best changeover and the recipes kept',
    hook: 'The waste at a product change depends on who is on shift. The best changeover is in the data, but the next shift does not have it.',
    questions: ['How much waste did the last change make?', 'What was the best past change for the same product pair?', 'Which steps did the best changeover use?', 'Does the waste fall month by month?'],
    read: 'Read the waste chart. Blue is the last change and grey is the best past change of the same product pair.',
    say: 'each product change against the best change of the same pair.', pts: ['Point to the largest gap between blue and grey. Say: this is waste we can avoid.', 'Show the step table. Say: these are the steps of the best changeover, with the minute of each.', 'Show the months. Say: the waste falls when each shift follows the best steps.'],
    measured: 'Waste and changeover time come from the MES and the weigh scale. The recipes are the set points saved from past runs. The best changeover is chosen by the agent.' }),
  'textiles/energy-per-kg': AB({ assets: ['CMP-01', 'CHL-01', 'HTM-105', 'TR-01'], kpi: 'sec', agent: 'energy per kg agent', audience: 'Promoters, the plant head and the utilities head.', who: 'The utilities head', when: 'each day',
    shows: 'power and fuel for each kg of each product family, the split by utility, the daily value against the best week, idle running and the renewable share',
    hook: 'The power bill is known for the plant and for the month. The cost of a kg of each product is not known, so nobody can price or plan with it.',
    questions: ['How many kWh does one kg of each product use?', 'Which utility takes the largest share?', 'How far is today from the best week?', 'Where do machines run idle?'],
    read: 'Read the daily chart against the green line of the best week. Then read the bars by product and by utility.',
    say: 'power and fuel for one kg of each product, not for the plant.', pts: ['Point to ATY. Say: compressed air is almost half of its power.', 'Show the daily line. Say: the best week on the same mix is the target.', 'Show the idle hours. Say: these hours give no yarn.'],
    measured: 'Power comes from the feeder meters and gas from the flow meter. The split by product uses running hours and production from the MES, and is a calculation.' }),
  'textiles/margin-per-kg': AB({ assets: ['PK-01', 'DSP-01', 'SB-201', 'DTY-01'], kpi: 'conv', agent: 'margin per kg agent', audience: 'Promoters, the CFO and the sales head.', who: 'The sales head with the CFO', when: 'each morning and before each quotation',
    shows: 'contribution in ₹ per kg by product family and customer segment at the PTA and MEG prices of today, the price trend and the open orders that lose money',
    hook: 'PTA and MEG prices move each week. An order booked last month can lose money today, and nobody sees it until the month closes.',
    questions: ['What is the contribution of each product family today?', 'How did PTA and MEG move in this week?', 'Which open orders lose money at the prices of today?', 'Which customer segment pays best?'],
    read: 'Read the price split: grey is raw material, light blue is conversion and blue is contribution.',
    say: 'the money left from each kg, at the raw material prices of today.', pts: ['Point to the blue end of each bar. Say: this thin part is what we keep.', 'Show the price lines. Say: PTA rose, so the contribution fell.', 'Show the order table. Say: these orders lose money if they run at the booked price.'],
    measured: 'Prices and orders come from the ERP. Conversion cost comes from the cost board. Contribution is a calculation, and all values on this board are demo data.' }),
  'cables/cable-extrusion': { assets: ['SH-02', 'EX-02', 'EX-01', 'SH-01'], kpi: 'give', audience: 'Directors, the plant head and the extrusion manager.', who: 'Extrusion manager', time: '3 minutes',
    hook: 'The standard gives a minimum thickness. To be safe, each line runs thicker than it must. The extra compound is in every metre, and nobody sees its cost.',
    questions: ['How far above nominal is each line now?', 'How much compound does the plant give away in a day?', 'How near is the thinnest point to the standard minimum?', 'Which line must be corrected first?'],
    see: ['Select a line. Read the give-away bar: standard minimum, nominal, plant target, average now and thinnest point.', 'Read the kilograms and the rupees for a day. Then read the table of all lines.'],
    beats: ({ F }) => [`Open ${F.me}. Say: each insulation and sheath line of ${F.co}, with its thickness against the standard.`, 'Point to the amber part of the bar. Say: this is compound that the customer does not pay for.', 'Read the alert card. Say: the diameter loop stayed in manual after a size change, and the agent gives the correction.'],
    measured: 'Thickness, diameter, eccentricity and line speed are measured by the gauges. Kilograms and rupees for a day are calculated from them and the compound price. The cause is a finding of the agent.' },
  'cables/ccv-line': { assets: ['CCV-TUBE', 'CCV-EXT', 'CCV-COOL', 'LAB-01'], kpi: 'fpy', audience: 'Directors, the plant head and the quality head.', who: 'Quality head', time: '3 minutes',
    hook: 'The cure of an MV core is not visible. The lab result comes hours later. By then, more drums are made with the same fault.',
    questions: ['Is each curing zone inside its band?', 'What hot-set value does the cure model predict now?', 'Which drums were made while a zone was cold?', 'Which drums can go to the next process?'],
    see: ['Read the curing tube: a zone outside its band is red.', 'Read the cure profile and the drum table. A drum above the hot-set limit is on hold.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the CCV line of ${F.co}, from the triple head to the take-up.`, 'Point to curing zone 3. Say: one heater bank failed, so the zone is cold and the cure is low.', 'Show the drum table. Say: three drums are on hold now, before screening and sheathing add more cost.'],
    measured: 'Zone temperatures, nitrogen pressure, line speed and thickness are measured. The hot-set value on the line is a model estimate. Lab hot-set and partial discharge come from the LIMS. The drum list is demo data.' },
  'cables/surface-vision': { assets: ['CSV-01', 'SH-02', 'SH-01', 'PK-01'], kpi: 'fpy', audience: 'Directors, the plant head and the quality head.', who: 'Quality head', time: '3 minutes',
    hook: 'An operator checks the sheath by eye and by hand while the cable runs. A lump, a pinhole or a wrong print is found at the customer site. Then the full drum comes back.',
    questions: ['Is there a defect on this length, and of which class?', 'Is the print legible and correct for the order?', 'Which defect class is rising?', 'Must the drum be repaired or held?'],
    see: ['Read the camera frame: the box, the defect class and the confidence.', 'Read the decision and the action. Then read the findings by class.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every metre of sheathed cable at ${F.co} is checked on four sides.`, 'Point to one box. Read the class, the confidence and the metre mark. Say: rewinding repairs only that place.', 'Point to the print box. Say: the text is read and compared with the order.'],
    measured: 'The camera image and the inspected length are measured. Defect class, confidence, the print read and the decision are model results. The likely cause is a finding of the agent.' },
  'cables/vision-wall': { assets: ['STV-01', 'DWV-01', 'SFV-01', 'YD-01'], audience: 'Directors, the plant head, the safety officer and the dispatch head.', who: 'Plant head', time: '3 minutes',
    hook: 'The plant already has cameras. Nobody watches them all day. A broken wire, a crossed turn on a drum or a person near a turning cage is seen too late.',
    questions: ['Are all wires present at the closing die?', 'Is each drum wound evenly, with flange clearance?', 'Where is each drum in the yard?', 'Do the drums on the truck match the order?'],
    see: ['Read each camera tile: the boxes and the status line below it.', 'Look for a tile with a red or amber frame. Select it to open the asset.'],
    beats: ({ F }) => [`Open ${F.me}. Say: six cameras of ${F.co}, read by one model server on site.`, 'Point to the strander tile. Say: a missing wire is stopped here, not at the resistance test.', 'Point to the yard and loading tiles. Say: the drum label is read, so a drum is found fast and the correct drum is loaded.'],
    measured: 'The camera images are measured. The boxes, classes and confidence values are model results. Counts for a shift or a day come from the vision server.' },
  'biscuits/dough-room': { assets: ['MIX-02', 'MIX-01', 'MIX-03', 'SIV-01', 'CH-01'], kpi: 'waste', audience: 'Directors, the plant head and the production head.', who: 'Production head', time: '3 minutes',
    hook: 'Dough that leaves the mixer too warm sticks to the rolls, spreads in the oven and breaks. Nobody sees the cause, because the mixer is fine and the chiller is in another building.',
    questions: ['Is each mixer inside the 27–29 °C dough band?', 'Why is mixer 2 running warm?', 'Is the flour sieve clean and the screen intact?', 'Which batches must rest or go to rework?'],
    see: ['Read the dough band: one dot for each of the last ten batches of each mixer.', 'Read the two trends of mixer 2: the dough follows the jacket water.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the dough room of ${F.co}, from the flour silos to the three mixers.`, 'Point to mixer 2 on the band. Say: its dough is above 31 °C, the other two are on target.', 'Show the jacket water trend and the CH-01 tile. Say: the cause is the chiller, two buildings away.'],
    measured: 'Dough, flour and jacket water temperatures, batch cycle and mixing energy are measured. Sieve finds come from the camera. The link to the chiller is a finding of the agent.' },
  'biscuits/oven-line': { assets: ['OVN-L2', 'VIS-L2', 'SHT-L2', 'SW-L2', 'CRM-01'], kpi: 'ftr', audience: 'Directors, the plant head and the production head.', who: 'Production head', time: '3 minutes',
    hook: 'A 70 m oven has 17 burners. When one trips, the other zones hide it for a while. QA sees pale biscuits at the hourly check, and by then a tonne is made.',
    questions: ['Is each oven zone at its set point?', 'Which burner is out?', 'What does the vision system see at the oven exit?', 'What must the oven operator do now?'],
    see: ['Read the oven: each zone is coloured against its set point and a crossed burner is out.', 'Read the zone table, then the bake result: colour, moisture, diameter and broken pieces.'],
    beats: ({ F }) => [`Open ${F.me}. Say: line 2 of ${F.co}, from the sheeter to the cream sandwicher.`, 'Point to zone 2 and the crossed burner. Say: burner B3 lost its flame, zone 2 is 17 °C low.', 'Show the bake colour and moisture rows, then the alert card. Say: the vision system saw it in minutes, and the agent gives the band speed to hold the colour.'],
    measured: 'Zone temperatures, band speed, gas flow and fan power come from the oven controller. Colour, moisture, diameter and broken pieces come from the vision and NIR system. Zones 1, 3 and 5 are estimated from the measured zones.' },
  'biscuits/packing-hall': { assets: ['CW-L1', 'PK-L1', 'PK-L2', 'CW-L2', 'XR-L2', 'MLD-L1'], kpi: 'giveaway', audience: 'Directors, the CFO, the plant head and the packing head.', who: 'Packing head', time: '3 minutes',
    hook: 'Every pack is a little heavier than it must be, to be safe under Legal Metrology. Half a gram on 180 packs a minute is more than a tonne of biscuit a week, given away free.',
    questions: ['How far above the target weight is each line?', 'What does the give-away cost in a day?', 'Is the extra weight made at the packer or at the moulder?', 'Are the metal detector, X-ray and code checks clean?'],
    see: ['Read the give-away table: declared, target and mean now for each line, then the rupees for a day.', 'Read the weight distribution of line 1: amber is above the target, red is below the declared weight.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the packing hall of ${F.co}, three lines with checkweighers.`, 'Point to line 1 in the give-away table. Say: 0.6 g above target, and here is what it costs each day.', 'Show the dough piece weight tile. Say: the weight is made at the moulder, so the fix is upstream.'],
    measured: 'Pack weight, rejects, speed and seal temperature are measured by the checkweighers and packers. Give-away in kg and ₹ is calculated from them and the factory cost of product. Line 3 has no checkweigher: its mean is an estimate.' },
  'biscuits/bake-utilities': { assets: ['CH-01', 'AC-01', 'AC-02', 'MDB-01', 'OVN-L3'], kpi: 'gas', audience: 'Directors, the plant head and the utilities head.', who: 'Utilities head', time: '3 minutes',
    hook: 'Gas is the largest energy bill of a bakery, and the chiller is the quiet cause of warm dough. Both are watched once a day on a log sheet.',
    questions: ['How much gas does each oven use per tonne?', 'Is the chilled water cold enough for the mixers?', 'Is the air header pressure higher than needed?', 'What is the plant load and power factor now?'],
    see: ['Read the oven gas panel: Nm³/h and Nm³ per tonne for each oven.', 'Read the chiller values, then the air header and the incomer.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the utilities of ${F.co} on one screen.`, 'Point to the oven gas panel. Say: oven 3 uses the most gas per tonne, and the agent knows why.', 'Point to the chiller supply. Say: above 9 °C the dough in mixer 2 warms within two batches.'],
    measured: 'Gas flow, chiller, compressor and incomer values are measured by meters and the EMS. Gas per tonne is calculated from the gas flow and the line output.' },
  'biscuits/bake-vision': { assets: ['VIS-L2', 'OVN-L2', 'VIS-L1', 'VIS-L3'], kpi: 'ftr', audience: 'Directors, the plant head and the QA head.', who: 'QA head', time: '3 minutes',
    hook: 'QA takes twenty biscuits an hour to a colour chart. The other 70,000 an hour pass unseen.',
    questions: ['Is there a defect in this frame, and of which class?', 'Which lanes run pale or broken?', 'Which defect class is rising?', 'Does the lane pattern point to the oven or to the dough?'],
    see: ['Read the camera frame: the box, the defect class and the confidence.', 'Read the decision and the action. Then read rejects by lane.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every biscuit at the oven exit of ${F.co}, on all 12 lanes.`, 'Point to one box. Read the class and the confidence. Say: the air jet removes it four metres later.', 'Show rejects by lane. Say: lanes 1 to 4 sit over the dead burner, so the pattern points to the oven.'],
    measured: 'The camera image and the NIR moisture are measured. Defect class, confidence and the decision are model results. The likely cause is a finding of the agent.' },
  'biscuits/food-safety-wall': { assets: ['SIV-01', 'HYG-01', 'XR-L2', 'OCR-01'], audience: 'Directors, the plant head, the QA head and the food safety team.', who: 'QA head', time: '3 minutes',
    hook: 'A food recall starts with one sliver of plastic, one wrong date code or one missing hairnet. The cameras are already there; nobody watches them all day.',
    questions: ['Is the flour sieve clean and the screen intact?', 'Does everyone in the hall wear a hairnet and gloves?', 'Is each sealed pack free of foreign bodies?', 'Is the date code legible and the pallet count right?'],
    see: ['Read each camera tile: the boxes and the status line below it.', 'Look for a tile with a red or amber frame. Select it to open the asset.'],
    beats: ({ F }) => [`Open ${F.me}. Say: six food safety cameras of ${F.co}, read by one model server on site.`, 'Point to the sieve and X-ray tiles. Say: foreign matter is found at the sieve and again in the sealed pack.', 'Point to the code tile. Say: a smudged date code is caught before the carton is closed. Every alert keeps a snapshot for the audit.'],
    measured: 'The camera and X-ray images are measured. The boxes, classes and confidence values are model results. Counts for a shift or a day come from the vision server.' },
  'biscuits/giveaway-board': AB({ assets: ['CW-L1', 'MLD-L1', 'PK-L1', 'CW-L2'], kpi: 'giveaway', agent: 'Packing & Give-away Agent', audience: 'Directors, the CFO and the packing head.', who: 'The packing head', when: 'in each shift',
    shows: 'mean pack weight and dough piece weight for 48 hours, give-away by line and by month, pack weight by shift and how the target weight is set',
    hook: 'A new flour lot absorbs more water. The dough pieces get heavier, the packs get heavier, and the packer is blamed.',
    questions: ['How far above the target is line 1?', 'What does it cost in a day and a year?', 'Where is the weight made: moulder or packer?', 'How is the target weight set?'],
    read: 'Read the pack weight line against the red target line, and the new flour lot marker.',
    say: 'the biscuit we give away above the target weight, in grams and rupees.', pts: ['Point to the flour lot marker. Say: the weight rose after this lot came in.', 'Show the dough piece weight. Say: it rose with it, so the fix is the moulder roll gap.', 'Show the target table. Say: this is how the target is set under Legal Metrology.'],
    measured: 'Pack and piece weights are measured. Give-away in kg and ₹ is calculated. Flour water absorption comes from the LIMS. All values on this board are demo data.' }),
  'biscuits/bake-quality': AB({ assets: ['OVN-L2', 'VIS-L2', 'OVN-L1', 'VIS-L1'], kpi: 'ftr', agent: 'Baking Process Agent', audience: 'Directors, the plant head and the production head.', who: 'The oven operator and the production head', when: 'all through the shift',
    shows: 'zone temperature, bake colour and moisture of oven 2 for 24 hours, colour by lane, the state of each zone 2 burner and the band speed',
    hook: 'A burner trips at night. The colour drifts slowly, and the product made since the trip has to be checked or reworked.',
    questions: ['When did the burner trip?', 'Which lanes are affected?', 'How much product is on hold?', 'What should the operator change now?'],
    read: 'Read the zone 2 line and the shaded window since the burner went out.',
    say: 'the bake of oven 2: what the burners do and what the biscuits show.', pts: ['Point to the shaded window. Say: the burner went out here; the agent flagged it 15 minutes later.', 'Show colour by lane. Say: only lanes 1 to 4 are pale, the ones over burner B3.', 'Show the burner table. Say: zero ionisation, three trips this week: change the igniter.'],
    measured: 'Zone temperatures, burner flame signals and band speed come from the oven controller. Colour and moisture come from the vision and NIR system. All values on this board are demo data.' }),
  'biscuits/oven-gas': AB({ assets: ['OVN-L3', 'OVN-L1', 'OVN-L2', 'MDB-01'], kpi: 'gas', agent: 'Utilities & Energy Agent', audience: 'Directors, the CFO and the utilities head.', who: 'The utilities head', when: 'each day',
    shows: 'gas per tonne of each oven for 14 days against the benchmark, gas against output, where the oven heat goes and the flue gas of each oven',
    hook: 'Three ovens bake similar biscuits. One uses 10 % more gas per tonne, and the monthly bill does not say which.',
    questions: ['Which oven uses the most gas per tonne?', 'Why: excess air, idle running or output?', 'What is the saving if it is tuned?', 'What does the burner-out on oven 2 do to gas?'],
    read: 'Read the three gas lines against the shaded benchmark band.',
    say: 'the gas each oven burns for one tonne of biscuits.', pts: ['Point to oven 3. Say: always above the band.', 'Show the flue gas table. Say: 6.4 % oxygen: too much air goes up the stack.', 'Show where the heat goes. Say: flue heat is the biggest loss, and tuning fixes most of it.'],
    measured: 'Gas flow, flue temperature and O₂ are measured. Gas per tonne and the heat split are calculated. All values on this board are demo data.' }),
  'biscuits/changeover-allergen': AB({ assets: ['SW-L2', 'CRM-01', 'PK-L2', 'SHT-L2'], kpi: 'chg', agent: 'Biscuit Quality Agent', audience: 'Directors, the plant head and the QA head.', who: 'The QA head and the shift in-charge', when: 'before each SKU change',
    shows: 'changeover time of the last twelve changes on line 2, the steps against the best run, swab results and the changeover matrix',
    hook: 'A milk-free biscuit after a cream biscuit needs a full clean and a swab. It takes twice as long, and a failed swab doubles it again.',
    questions: ['How long do allergen changeovers take against the others?', 'Which step takes the most time?', 'Why did the last swab fail?', 'How can the plan reduce allergen changes?'],
    read: 'Read the changeover bars: blue are allergen changes, grey are the others.',
    say: 'every SKU change on line 2, and what the allergen cleans cost in line time.', pts: ['Point to the blue bars. Say: allergen changes take 52 minutes against 31.', 'Show the steps. Say: the wet clean and the swab wait are the gap to the best run.', 'Show the matrix. Say: plan milk SKUs together and two of these changes go away.'],
    measured: 'Changeover times come from the line stop and start signals. Swab results come from the allergen changeover form. All values on this board are demo data.' }),
  'biscuits/waste-rework': AB({ assets: ['VIS-L2', 'MIX-02', 'PK-L2', 'CH-01'], kpi: 'waste', agent: 'Shift Report Agent', audience: 'Directors, the plant head and the production head.', who: 'The production head', when: 'at the end of each shift',
    shows: 'waste by stage for 14 days against the target, waste by source with where it goes, and the share of rework in the dough',
    hook: 'Broken biscuits go back into the dough as rework. Too much rework changes the taste and the spread, and the pack weight moves.',
    questions: ['Where is the waste made today?', 'Which source is the biggest?', 'Where does each kind of waste go?', 'Is rework in the dough under its limit?'],
    read: 'Read the stacked bars: dough, bake, pack and film waste against the red target line.',
    say: 'the waste of the bakery by stage and by source, and what goes back into the dough.', pts: ['Point to today’s bar. Say: bake waste rose: the burner trip and the warm dough.', 'Show the source table. Say: broken biscuits are the biggest source and go back as rework.', 'Show the rework line. Say: 7.2 %, close to the 8 % limit.'],
    measured: 'Waste weights come from the scales at each bin and the vision rejects. Rework share comes from the mixer recipe log. All values on this board are demo data.' }),
  'biscuits/sku-margin': AB({ assets: ['PK-L1', 'PK-L2', 'PK-L3', 'CW-L1'], kpi: 'cpt', agent: 'Packing & Give-away Agent', audience: 'Directors, the CFO and the sales head.', who: 'The CFO with the sales head', when: 'each week and before each price change',
    shows: 'the price split of each SKU, the contribution bridge from last month, flour and sugar prices and the orders below average',
    hook: 'Flour and palm oil rose every month this year. The Glucose biscuit sells at the same price, and nobody knows how thin its margin is now.',
    questions: ['What does each SKU earn per kg today?', 'What moved the contribution since last month?', 'How did flour, palm oil and sugar move?', 'Which orders earn below average?'],
    read: 'Read the price split: grey is raw material and packing, light blue is conversion and blue is contribution.',
    say: 'the money left from each kg of each SKU at today’s flour and palm oil prices.', pts: ['Point to Glucose. Say: the thinnest blue part.', 'Show the bridge. Say: flour and palm oil took more than a rupee a kg.', 'Show the order table. Say: the export order earns the least.'],
    measured: 'Prices and orders come from SAP S/4HANA. Conversion cost comes from the cost board. Contribution is a calculation, and all values on this board are demo data.' }),
  'cmms/asset-map': { assets: ['IDF-01', 'PCC-01', 'EXT-01', 'AC-02', 'HT-01', 'CNV-01'], kpi: 'udt', audience: 'Directors, the plant head and the maintenance head.', who: 'Maintenance head', time: '3 minutes',
    hook: 'The maintenance team learns about most failures when the machine stops. The data that warned them was in five different systems.',
    questions: ['Which assets are in alarm now, and in which discipline?', 'What is the health of each critical asset?', 'Which alerts already have a work order?', 'How much of the plant is on condition monitoring?'],
    see: ['Read each area. A red card is in alarm; amber is near its limit. The bar at the bottom is the health score.', 'Read the open alerts on the right: the finding, the agent and the work order state.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every asset of ${F.co}, mechanical, electrical and utilities, on one screen.`, 'Point to the red cards: the ID fan, the PCC, the extruder gearbox. Say: each one was found by a sensor before it stopped.', 'Show the open alerts. Say: each alert already has a diagnosis and a work order drafted for approval.'],
    measured: 'States and live values come from the sensors. The health score is a model result from condition, age and history. Work order counts come from the CMMS and are demo data.' },
  'cmms/vibration-fft': { assets: ['IDF-01', 'CTF-01', 'CWP-02', 'AC-02', 'FDF-01', 'EXT-01'], kpi: 'mtbf', audience: 'Directors, the maintenance head and the reliability engineer.', who: 'Reliability engineer', time: '4 minutes',
    hook: 'A vibration number says something is wrong. Only the spectrum says what. Most plants have no one to read spectra every day.',
    questions: ['Which machine vibrates above its ISO zone?', 'What is the fault: looseness, unbalance, misalignment, bearing or electrical?', 'How sure is the diagnosis, and why?', 'How long can the machine run?'],
    see: ['Select a point on the left. Read the overall value and its ISO zone.', 'Read the spectrum: the amber dashes mark 1X and its harmonics. Then read the diagnosis on the right and the reasons under it.'],
    beats: ({ F }) => [`Open ${F.me}. Say: ten rotating machines of ${F.co}, a full spectrum every 30 minutes.`, 'Select IDF-01. Point to the harmonics up to 10X and the half orders. Say: structural looseness, 87 %: a loose foot, not a bad bearing.', 'Select CWP-02 and CTF-01. Say: an early bearing defect and early misalignment, found while the overall value is still green.'],
    measured: 'Velocity, acceleration envelope and temperature are measured by the wireless sensors. The waveform shown is rebuilt from the spectrum. The diagnosis and its probabilities are model results; the spectra are demo data.' },
  'cmms/motor-current': { assets: ['AC-02', 'MCC-02', 'MCC-01', 'EXT-01', 'CWP-01', 'IDF-01'], kpi: 'udt', audience: 'Directors, the electrical head and the maintenance head.', who: 'Electrical head', time: '3 minutes',
    hook: 'Every motor feeder already has a meter. Nobody looks at the three phase currents until a motor trips on overload.',
    questions: ['Which motor has a current imbalance above 5 %?', 'Which motor runs near or above its rating?', 'How many starts and hours has each motor run?', 'What is the cause of the imbalance?'],
    see: ['Read each feeder card: R, Y and B bars, average current, load and imbalance.', 'Read the imbalance ranking against the 5 % line, and the 7-day trend of the worst motor.'],
    beats: ({ F }) => [`Open ${F.me}. Say: 13 motors of ${F.co} with the current of each phase, every second.`, 'Point to AC-02. Say: Y phase is 24 A low, 7.2 % imbalance; the supply is balanced, so it is a loose lug at the starter.', 'Show the running hours. Say: greasing and PMs follow the hours each motor really ran.'],
    measured: 'Phase currents, imbalance and load come from the feeder meters. Starts and hours come from the PLC counters. The cause is a finding of the agent.' },
  'cmms/electrical-health': { assets: ['PCC-01', 'HT-01', 'TR-01', 'MCC-02', 'APFC-01', 'DG-01', 'UPS-01'], kpi: 'udt', audience: 'Directors, the electrical head and the safety officer.', who: 'Electrical head', time: '4 minutes',
    hook: 'A loose bus bar joint or a tracking cable termination gives weeks of warning. A yearly thermography walk sees it once, if it is lucky.',
    questions: ['Is any bus bar joint hotter than the other phases?', 'Is partial discharge rising in an HT panel?', 'Are the transformers, DG and UPS ready?', 'Which job needs a shutdown, and when?'],
    see: ['Read the single line from 11 kV to the MCCs. A red panel or bus needs action.', 'Read the joint map: each cell is the hottest strap of one link and phase. Then read the trend and the alert card.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the full electrical system of ${F.co}, HT to MCC, with straps on every bus bar joint.`, 'Point to PCC-01 link 2 Y. Say: 96 °C against 68 on R and B, following the load: a loose joint. The fix is planned for Sunday.', 'Point to HT panel 3. Say: partial discharge rising for two weeks; the panel heater was off.'],
    measured: 'Joint temperatures, PD, transformer temperatures, DGA, DG and UPS values are measured. Other links in the joint map are shown from the panel sensors. The grading and the cause are findings of the agent.' },
  'cmms/lubrication': { assets: ['EXT-01', 'LUB-01', 'CNV-01', 'CWP-02', 'CRN-01'], kpi: 'mtbf', audience: 'Directors, the maintenance head and the lubrication technician.', who: 'Maintenance head', time: '3 minutes',
    hook: 'Most bearing failures start with lubrication: too little, too much, the wrong grease or water in the oil. Nobody sees a blocked grease line.',
    questions: ['Is every lubrication point getting grease?', 'Is the gearbox oil clean and dry?', 'Which points are due or overdue?', 'Which auto-lubricator cartridges are nearly empty?'],
    see: ['Read the auto-lubrication system: a red divider block has blocked points.', 'Read the oil trends with their limits, then the lubrication points table and the cartridges.'],
    beats: ({ F }) => [`Open ${F.me}. Say: every lubrication point of ${F.co}, automatic and manual, in one place.`, 'Point to divider 3. Say: two points blocked, the same conveyor bearings that are now at risk.', 'Show the EXT-01 water trend. Say: it steps up after each stop: a leaking oil cooler, not humidity.'],
    measured: 'Auto-lubricator pressures, cycles and missed points, and oil water, particle code and temperature are measured. Manual route states come from the lubrication route sheet. All values are demo data.' },
  'cmms/maint-vision': { assets: ['VIS-01', 'VIS-02', 'VIS-03', 'VIS-04', 'CNV-01', 'PCC-01'], audience: 'Directors, the maintenance head and the safety officer.', who: 'Maintenance head', time: '3 minutes',
    hook: 'Gauges are read on a clipboard once a shift, belts are checked when they already tear, and a missing lock is seen after an accident.',
    questions: ['Is any panel joint hot on the thermal scan?', 'Is the conveyor belt running centred?', 'Is any gauge outside its green band?', 'Is every job under permit locked and tagged?'],
    see: ['Read each camera tile: the boxes, the chip and the status line.', 'Look for a red or amber tile. Select it to open the asset.'],
    beats: ({ F }) => [`Open ${F.me}. Say: six cameras of ${F.co}, read by one model server on site.`, 'Point to the thermal and belt tiles. Say: the hot joint and the mistracking belt, found by cameras and joined with the sensor data.', 'Point to the lock-out tile. Say: a job without a personal lock is stopped before work starts.'],
    measured: 'Camera images are measured. Boxes, classes, gauge readings and confidence are model results. Counts per shift come from the vision server.' },
  'cmms/work-orders': AB({ assets: ['IDF-01', 'PCC-01', 'EXT-01', 'CRN-01'], kpi: 'backlog', agent: 'Maintenance Planner Agent', audience: 'Directors, the maintenance head and the planning engineer.', who: 'The planning engineer', when: 'at the morning meeting and through the day',
    shows: 'open work orders by stage from request to RCA, the work order list, work raised by week, response time by priority and the escalation matrix',
    hook: 'Jobs get stuck waiting for a spare or a permit, and nobody knows until production asks why the machine is still down.',
    questions: ['How many jobs are open, and at which stage?', 'Which jobs are stuck, and why?', 'Are we meeting the response time for breakdowns?', 'Who is told if a breakdown is not acknowledged?'],
    read: 'Read the lifecycle strip: a red count is stuck beyond the stage time. Then filter the list by type.',
    say: 'every open job, where it is and what it waits for.', pts: ['Point to the Spares stage. Say: three jobs stuck more than three days.', 'Filter CBM. Say: these jobs came from sensors, not from breakdowns.', 'Show the escalation matrix. Say: an unacknowledged breakdown reaches the plant head in four hours.'],
    measured: 'Work orders, stages and times come from the CMMS. All values on this board are demo data.' }),
  'cmms/asset-register': AB({ assets: ['IDF-01', 'EXT-01', 'PCC-01', 'TR-01'], kpi: 'mtbf', agent: 'Maintenance Planner Agent', audience: 'Directors, the maintenance head and the engineers.', who: 'Every engineer and technician', when: 'whenever they work on an asset',
    shows: 'every asset with its criticality, strategy, health, MTBF and next PM, and the asset card with make, history, spares and documents',
    hook: 'The asset list lives in a spreadsheet, the manuals in a cupboard and the history in people’s heads.',
    questions: ['Which assets are critical, and how are they maintained?', 'What is the health and next PM of each?', 'What happened to this asset before?', 'Where are its manual and drawings?'],
    read: 'Filter by discipline and criticality, then select a row to open the asset card.',
    say: 'the register of every asset, behind a QR code on the machine.', pts: ['Filter A class. Say: the assets that stop the plant, most on condition monitoring.', 'Select IDF-01. Read the history. Say: the same fan had a foot bolt check last month.', 'Point to the documents. Say: scan the QR at the fan and the manual opens on the phone.'],
    measured: 'Register data, history and documents come from the CMMS. Health is a model result. All values on this board are demo data.' }),
  'cmms/pm-statutory': AB({ assets: ['PCC-01', 'CRN-01', 'TFH-01', 'APFC-01'], kpi: 'pmc', agent: 'Maintenance Planner Agent', audience: 'Directors, the maintenance head and the safety officer.', who: 'The planning engineer', when: 'each week',
    shows: 'PM compliance by week, the PM load of the next 14 days and the statutory, calibration and AMC due list',
    hook: 'A missed PM is invisible until the failure. A missed statutory inspection is invisible until the inspector comes.',
    questions: ['Are PMs done in the week planned?', 'Which PMs are overdue?', 'Which statutory and calibration jobs fall due?', 'Is next week’s load inside our manpower?'],
    read: 'Read the compliance bars against the 95 % line, then the due list.',
    say: 'the PMs, inspections and calibrations that keep the plant safe and legal.', pts: ['Point to the last bar. Say: 86 %, rising, still below 95.', 'Show the due list. Say: the PCC-01 annual PM is 60 days late, and its joint is now hot.', 'Show the load map. Say: the agent spreads the jobs inside the hours we have.'],
    measured: 'PM plans, dates and completions come from the CMMS. All values on this board are demo data.' }),
  'cmms/reliability': AB({ assets: ['IDF-01', 'CNV-01', 'IMM-02', 'EXT-01'], kpi: 'mtbf', agent: 'Reliability & CBM Agent', audience: 'Directors, the CFO and the maintenance head.', who: 'The maintenance head', when: 'each month',
    shows: 'MTBF and MTTR by month, the planned work share, bad actors, failure modes and maintenance cost by asset',
    hook: 'The same few machines break again and again, and their cost hides in the monthly maintenance total.',
    questions: ['Is reliability getting better?', 'Which assets are the bad actors?', 'Which failure mode is the biggest?', 'Where does the maintenance money go?'],
    read: 'Read MTBF and MTTR against the year before, then the bad actors and failure modes.',
    say: 'how reliable the plant is and which machines hold it back.', pts: ['Point to MTBF. Say: from 310 to 420 hours in a year.', 'Show the bad actors. Say: IDF-01 is top, and the agent sees the next failure coming.', 'Show the cost table. Say: half of the IMM-02 spend is breakdowns.'],
    measured: 'Failures, repair times and costs come from the CMMS and Oracle. MTBF and MTTR are calculated. All values on this board are demo data.' }),
  'cmms/spares': AB({ assets: ['IDF-01', 'CRN-01', 'EXT-01', 'CWP-02'], kpi: 'stockout', agent: 'Spares & Inventory Agent', audience: 'Directors, the CFO, the maintenance head and the stores head.', who: 'The stores head with the planning engineer', when: 'each day',
    shows: 'critical spares with stock, safety stock, reserved quantity and lead time, the purchase pipeline and consumption',
    hook: 'A ₹2,000 bearing that is not in stock can stop a line for three days. The stores do not know a failure is predicted.',
    questions: ['Which critical spares are below safety stock?', 'Which predicted jobs need spares we do not have?', 'Where are the open requisitions?', 'Are stock-outs falling?'],
    read: 'Read the critical spares table: red rows need a requisition now.',
    say: 'the spares we need for the jobs that are coming, not only the jobs we have.', pts: ['Point to the bearing. Say: one is reserved for IDF-01, and a second job is predicted inside the lead time.', 'Point to the brake lining. Say: none, and the crane exam is in three days.', 'Show stock-outs. Say: from 14 a month to 6.'],
    measured: 'Stock, lead times and purchase lines come from Oracle Fusion. Predicted demand comes from the agents. All values on this board are demo data.' }),
  'cmms/tpm-jh': AB({ assets: ['CNV-01', 'IMM-02', 'EXT-01', 'CNC-01'], kpi: 'jh', agent: 'TPM & JH Agent', audience: 'Directors, the plant head and the TPM coordinator.', who: 'The TPM coordinator and area leaders', when: 'each day and at the monthly audit',
    shows: 'abnormality tags raised and closed, open tags by the seven JH types, the JH step of each machine and the CLITA checks done each day',
    hook: 'Operators find most abnormalities first. A paper tag on a machine is easy to forget, and the CLITA sheet is signed without the check.',
    questions: ['Are tags closed faster than they are raised?', 'Which type of abnormality is most common?', 'Which machine skips its CLITA check?', 'Which machine is ready for the next JH step?'],
    read: 'Read tags raised against closed, then the CLITA map: a grey cell is a missed check.',
    say: 'autonomous maintenance: what operators find and how fast it is fixed.', pts: ['Point to the closed bars. Say: closure is catching up with raising.', 'Point to CNV-01 in the CLITA map. Say: four missed checks, and the belt is now mistracking.', 'Show the JH steps. Say: two machines are ready for the step 6 audit.'],
    measured: 'Tags and CLITA checks come from the CMMS app forms. JH steps and audit scores are entered by the TPM team. All values on this board are demo data.' }),
  'cmms/tpm-losses': AB({ assets: ['IMM-02', 'IMM-01', 'EXT-01', 'EXT-02'], kpi: 'oee', agent: 'TPM & JH Agent', audience: 'Directors, the plant head and the TPM steering committee.', who: 'The plant head with the TPM steering committee', when: 'each month',
    shows: 'OEE with AR, PR and QR, the 16 major losses, OEE by machine and the why-why of the top chronic loss',
    hook: 'OEE is reported every month. The loss behind it is not, so the same loss comes back.',
    questions: ['How is OEE moving, and which rate holds it back?', 'Which of the 16 losses is the biggest?', 'Which machine has the lowest OEE?', 'What is the root cause of the top chronic loss?'],
    read: 'Read OEE with its three rates, then the 16 losses and the why-why.',
    say: 'the losses behind OEE, and the Kaizen that removes the top one.', pts: ['Point to PR. Say: performance is the weakest rate.', 'Show the 16 losses. Say: breakdowns lead, then set-up.', 'Read the why-why. Say: ejector leaks trace back to untreated cooling water.'],
    measured: 'Machine states come from the PLCs; losses are classified by the agent and the logbook. All values on this board are demo data.' }),
  'cmms/shift-logbook': AB({ assets: ['PCC-01', 'AC-02', 'CNV-01', 'IMM-02'], kpi: 'mttr', agent: 'Shift Logbook Agent', audience: 'Directors, the maintenance head and the shift engineers.', who: 'The shift engineers', when: 'through the shift and at handover',
    shows: 'the digital shift log by discipline, jobs handed over, the log sheet readings done and the handover',
    hook: 'The shift log is a paper register. The next shift reads it in a hurry, and a permit or a temporary change is missed.',
    questions: ['What happened in this shift?', 'Which jobs and permits carry over?', 'Were all log sheet readings taken?', 'What must the next shift do first?'],
    read: 'Read the log, newest first, then the jobs handed over and the readings.',
    say: 'the maintenance shift log and the handover, written as the shift goes.', pts: ['Read the PCC-01 entry. Say: the load transfer is logged, so the next shift keeps it.', 'Show the readings. Say: the cooling tower round is missing.', 'Read the agent finding. Say: the handover is drafted; two engineers sign it.'],
    measured: 'Log entries, readings and permits come from the CMMS app. All values on this board are demo data.' }),
  'cmms/skills-tools': AB({ assets: ['IDF-01', 'PCC-01'], kpi: 'mttr', agent: 'Maintenance Planner Agent', audience: 'Directors, the maintenance head and HR.', who: 'The maintenance head', when: 'each quarter and when jobs are assigned',
    shows: 'the skill level of each technician, the skills with one expert only, and the tool crib with life and calibration',
    hook: 'One person knows vibration analysis. When that person is on leave, the jobs wait.',
    questions: ['Who can do each job on their own?', 'Which skills depend on one person?', 'Which tools are due for calibration?', 'Which tools are near the end of their life?'],
    read: 'Read the skill matrix: darker is a higher level. Then read the tool table.',
    say: 'the people and tools behind every job.', pts: ['Point to vibration analysis. Say: one level-4 person.', 'Read the finding. Say: the planner pairs a second person on these jobs.', 'Point to the torque wrench. Say: calibration is late, and it is needed for the PCC-01 job.'],
    measured: 'Skills come from the training records; tools and calibration from the CMMS tool crib. All values on this board are demo data.' }),
  'chemicals/batch-compare': { assets: ['DC-201', 'R-201', 'CR-201', 'RVD-201'], audience: 'Plant head, production head and the technology transfer team.', who: 'Process head',
    hook: 'Each batch report is in a separate file. Nobody compares fifty batches phase by phase. So the same delay repeats.',
    questions: ['Which batches were the best and the worst?', 'Which phase takes longer than golden?', 'What drives the yield?', 'Which recipe change removes the delay?'],
    see: ['Read the ranking of the recent batches.', 'Open the phase-wise cycle time against golden. Look for the phase with the largest gap.'],
    beats: ({ F }) => [`Open ${F.me}. Say: the recent batches of ${F.co}, ranked and compared phase by phase.`, 'Point to the phase with the largest gap to golden.', 'Read the yield drivers. Then read the recommended recipe change.'],
    measured: 'Phase times and yields are measured. The yield drivers and the recommended recipe changes are model findings.' },
};

/* LGB group boards (power, utilities and vision): the same audience and source of data for each. Entries are in help-lgb-*.js. */
const LG = o => AB({ audience: o.audience || 'The managing director, the group energy head, the quality head and the plant heads.',
  measured: o.measured || 'Energy values come from the meters and controllers of each plant, states from the PLCs and verdicts from the vision stations. The cause and the value in rupees are findings of the agent. All values on this board are demo values.', ...o });
for (const [k, o] of Object.entries(LGB_HELP)) MIMIC['lgb/' + k] = LG(o);
/* Navya Tyres boards (process, energy and quality). Entries are in help-tyre-*.js. */
const TY = o => AB({ audience: o.audience || 'The COO, the plant heads, the energy head and the quality head.',
  measured: o.measured || 'Process values come from the PLCs of the mixers, extruders, calenders, building machines and presses, energy from the meters and utility controllers, and verdicts from the test, X-ray and camera stations. The cause and the value in rupees are findings of the agent. All values on this board are demo values.', ...o });
for (const [k, o] of Object.entries(TYRE_HELP)) MIMIC['tyre/' + k] = TY(o);
/* Aravali Cement boards of the 15 brochure use cases. Entries are in help-cement.js. */
const CE = o => AB({ audience: o.audience || 'The plant head, the process head and the energy, quality and maintenance heads.',
  measured: o.measured || 'Process values come from the DCS, the lab (XRF, free lime, Blaine and strength), the cross-belt analyser, the cameras and the energy meters. Predictions, root causes and the value in rupees are model findings. All values on this board are demo values.', ...o });
for (const [k, o] of Object.entries(CEMENT_HELP.boards)) MIMIC['cement/' + k] = CE(o);
for (const [k, o] of Object.entries(CEMENT_HELP.views)) MIMIC['cement/' + k] = o;

/* Which assets are on the other drawings (area overviews show the full plant, so they have no list). */
const ON = {
  'auto/ht-line': ['IH-02', 'MBF-01', 'SQF-01', 'IH-01'], 'cement/mill-circuit': ['CM-02', 'RM-01', 'CM-01', 'RMF-01'],
  'steel/dri-kiln': ['DRK-01', 'DRT-01', 'RC-01', 'WHB-01'], 'steel/pellet-plant': ['IND-01', 'IND-02', 'BD-01', 'PF-01', 'PF-02', 'PF-03'], 'steel/induction-furnace': ['IFC-01', 'IF-01'], 'steel/rolling-mill': ['FS-01', 'RHF-01', 'RS-01', 'IS-01'],
  'ems/busbar': ['BB-01', 'TR-02', 'TR-01', 'BB-02'], 'ems/gas-network': ['GMS-01', 'PRS-01', 'TFH-01'], 'ems/dg-vfd': ['DG-01', 'DG-02', 'VFD-01', 'VFD-02', 'VFD-03', 'VFD-04', 'VFD-05'], 'ems/power-quality': ['TR-02', 'HF-01', 'GRID-01', 'APFC-01'],
  'pipes/imm-cell': ['IMM-14', 'IMM-22', 'IMM-31'], 'power/turbine-scada': ['COND-01', 'BFP-A', 'TG-01', 'CT-01', 'HPH-6'], 'chemicals/reactor-scada': ['R-201', 'DC-201', 'CR-201', 'R-202', 'R-203'],
  'cables/rod-mill': ['RM-01', 'MF-01', 'HF-01', 'CW-01', 'CL-01'], 'cables/conductor-stranding': ['ST-01', 'RBD-01', 'RBD-02', 'DW-01', 'CTL-01'],
  'biscuits/dough-room': ['MIX-02', 'MIX-01', 'MIX-03', 'SIV-01', 'CH-01'], 'biscuits/oven-line': ['OVN-L2', 'VIS-L2', 'SHT-L2', 'SW-L2'], 'biscuits/bake-utilities': ['CH-01', 'AC-01', 'MDB-01', 'OVN-L3'],
  'textiles/poly-spinning': ['SB-201', 'QA-201', 'FN-103', 'WB-202A', 'GD-211'], 'textiles/cotton-spinning': ['RF-02', 'HP-01', 'RF-01', 'CD-01', 'AW-01'], 'textiles/utilities': ['CMP-01', 'DRY-01', 'CHL-01', 'TR-01', 'ZLD-01'],
};

T.mimic = F => {
  const id = F.a.spec?.mimic;
  const m = F.mimics.find(x => x.id === id) || Object.values(MIMICS).flat().find(x => x.id === id) || { id, name: F.a.name, level: 'L2', desc: 'The process with live values' };
  const key = `${F.demo.id}/${id}`;
  return mimicHelp(F, m, MIMIC[key] || (ON[key] ? { assets: ON[key].filter(x => F.asset(x)) } : {}));
};

/* ---------- EMS decision boards ---------- */
T['supply-plan'] = F => {
  const k = F.K.find(x => x.id === 'md') || F.kIn('energy'), kc = F.K.find(x => x.id === 'cost') || F.kTop, kva = F.demo.energy?.contractKVA;
  return {
    kind: 'Decision board · plan',
    user: {
      purpose: `${F.me} is the plan for tomorrow at ${F.where}: forecast demand, solar, grid, DG, steam and gas, with the actions to take. The energy manager approves it each afternoon. The utility shift follows it.`,
      questions: ['What is the demand forecast for tomorrow, with its range?', 'Will the 15-minute peak cross the alert level?', 'Which loads can move to off-peak hours?', 'Must the DG run, and when?', 'How do we split steam between gas and biomass?'],
      howToUse: ['Read the forecast first: site demand, solar and the P10 to P90 range.', kva ? `Check the grid peak against the contract of ${num(kva)} kVA and the 90 % alert line.` : 'Check the grid peak against the contract and the alert line.', 'Read the peak shaving and load shifting cards. Each shows the kVA or ₹ effect.', 'Go to “Planned actions”. Approve or reject each one, or click Approve all.', 'Check the steam and gas plan for the boiler split.', 'Next day, open “Plan against actual” to see how well the plan held.'],
      decisions: [
        { decision: 'Approve the peak shaving actions for tomorrow', who: 'Energy manager', value: F.kLine(k) },
        { decision: 'Move flexible loads to off-peak hours', who: 'Utility manager with production', value: F.kWorth(kc) },
        { decision: 'Run DG in peak slots or keep it on standby', who: 'Electrical in-charge', value: 'DG cost per kWh against the demand penalty' },
        { decision: 'Split steam between the gas and the biomass boiler', who: 'Boiler house in-charge', value: F.kWorth(F.K.find(x => x.id === 'blreff') || kc) },
      ],
      howBuilt: built(F, {
        sources: `Demand and generation history come from ${F.srcNames()}. The weather forecast comes from a weather service. The production plan comes from the ERP.`,
        agents: `The ${F.agent(/forecast|supply|plan|optim/i)} forecasts demand and solar for each 15-minute block and builds the actions. A forecast model gives the P10 to P90 range.`,
        refresh: 'The plan is made each day for the next day. The forecast updates when the weather forecast changes.',
        measured: 'Past demand, solar and steam are measured. All values for tomorrow are forecasts. The ₹ effect of each action is an estimate from the tariff.',
      }),
      tips: ['A wide P10 to P90 range means low confidence. Keep more margin on that day.', 'Compare plan and actual each week. It builds trust in the forecast.'],
    },
    presenter: {
      audience: 'Energy manager, utility head and the CFO.',
      hook: 'One 15-minute peak above contract sets the demand charge for the month. Most plants learn about it from the bill.',
      story: [
        `Open ${F.me}. Say: this is tomorrow at ${F.co}, planned today.`,
        'Show the demand forecast with the range. Show the solar forecast below the weather card.',
        `Point to the grid peak. ${F.kLine(k)}${kva ? `. The contract is ${num(kva)} kVA` : ''}.`,
        'Open peak shaving. Say: the plan keeps the peak under the 90 % alert with these actions.',
        'Open load shifting. Say: the same kWh cost less in off-peak hours.',
        'Go to “Planned actions”. Click Approve on one action. Say: the energy manager decides. The system does not switch a load.',
        'Show “Plan against actual”. Say: the customer sees each day if the forecast was correct.',
      ],
      proofPoints: proofs(F, plantProof(F, kc), 'data', 'fact'),
      objections: [OBJ.write(), { q: 'How accurate is the forecast?', a: 'The board shows it: the range for tomorrow and plan against actual for past days. In a project the model trains on your own history, and accuracy is measured before go-live.' }, OBJ.live(F)],
      nextStep: `Open ${F.nm('tariff')} to show the yearly contract decision. Then open ${F.nm('capex')}.`,
      timeBox: '3 minutes',
    },
  };
};

T.tariff = F => {
  const k = F.K.find(x => x.id === 'md') || F.kIn('energy'), pf = F.K.find(x => x.id === 'pf'), kva = F.demo.energy?.contractKVA, sp = F.sOn('APFC-01');
  return {
    kind: 'Decision board · plan',
    user: {
      purpose: `${F.me} reads the grid bill of ${F.where} and advises on contract demand, power factor and time-of-day use. The energy manager and finance use it before the yearly contract review and after each bill.`,
      questions: ['What does each part of the grid bill cost?', 'Is the contract demand too high or too low?', 'Does the power factor earn the incentive or pay a penalty?', 'How much do we save if we hold maximum demand lower?', 'How much energy is used in peak hours?'],
      howToUse: ['Read the grid bill card: energy, demand, time-of-day and power factor parts.', kva ? `Open the contract demand options for the next 12 months. The present contract is ${num(kva)} kVA.` : 'Open the contract demand options for the next 12 months.', 'Compare the yearly cost of each option. The board marks the recommended one.', 'Read the “If MD is held at” line. It gives the saving from demand control.', 'Check the power factor against the incentive band.', 'Ask the Copilot to write a note for finance with the recommended option.'],
      decisions: [
        { decision: 'Keep, raise or lower the contract demand', who: 'Energy manager with the CFO', value: kva ? `Contract now: ${num(kva)} kVA. ${F.kLine(k)}` : F.kLine(k) },
        { decision: 'Invest in demand control to hold the peak', who: 'Electrical head', value: F.kWorth(F.K.find(x => x.id === 'cost') || F.kTop) },
        pf ? { decision: 'Change the power factor target', who: 'Electrical in-charge', value: sp ? noDot(sp.gain) : F.kLine(pf) } : { decision: 'Move load out of peak hours', who: 'Utility manager', value: 'Peak and off-peak rates differ' },
      ],
      howBuilt: built(F, {
        sources: `Demand, energy and power factor come from the grid incomer meter through ${F.srcNames(F.sources.slice(0, 1).map(s => s.key))}. The tariff comes from the utility tariff order.`,
        agents: `The ${F.agent(/tariff|energy|optim|power quality/i)} recalculates the bill for each contract option with 12 months of 15-minute demand.`,
        refresh: 'Demand data updates each 15 minutes. The advisory recalculates each month and when the tariff changes.',
        measured: 'kVA, kWh and power factor are measured. The cost of each option for the next 12 months is a forecast from past demand and the present tariff.',
      }),
      tips: ['Check the minimum billing demand rule of your utility before you lower the contract.', 'Decide on the contract after demand control, not before it.'],
    },
    presenter: {
      audience: 'CFO, energy manager and the electrical head.',
      hook: 'Contract demand is set once and then forgotten. Too high, and the plant pays for capacity it does not use. Too low, and it pays a penalty.',
      story: [
        `Open ${F.me}. Say: this is the grid bill of ${F.co}, explained.`,
        'Point to the bill parts. Say: the demand charge and the power factor are decisions, not fixed costs.',
        `Give the demand: ${low(F.kLine(k))}${kva ? `, on a contract of ${num(kva)} kVA` : ''}.`,
        'Open the contract demand options. Compare the yearly cost of each. Point to the recommended one.',
        'Read the “If MD is held at” line. Say: demand control changes which option is best.',
        pf ? `Show the power factor. ${F.kLine(pf)}${sp ? `. The recommendation is worth ${low(noDot(sp.gain))}` : ''}.` : 'Show the time-of-day split and the cost of peak hours.',
        'Close: this is a yearly decision made with 12 months of 15-minute data, not with one bill.',
      ],
      proofPoints: proofs(F, plantProof(F, F.K.find(x => x.id === 'cost') || k), 'data', 'fact'),
      objections: [{ q: 'Our tariff is different. Does it fit?', a: 'Yes. The tariff is a configuration: demand charge, energy charge, time-of-day slots and power factor rules of your utility. The demo uses one state tariff as an example.' }, OBJ.live(F), OBJ.value(F)],
      nextStep: `Open ${F.nm('supply')} to show the daily demand plan. Then open ${F.nm('capex')}.`,
      timeBox: '2 minutes',
    },
  };
};

T.capex = F => {
  const kc = F.K.find(x => x.id === 'cost') || F.kTop, e = F.E.find(x => /Optimisation|Steam|Energy/i.test(x.agent)) || F.e0;
  return {
    kind: 'Decision board · invest',
    user: {
      purpose: `${F.me} is a continuous energy audit of ${F.where}. It lists energy conservation measures with saving, investment and payback, ranked by payback. The energy manager and finance use it to build the capex plan.`,
      questions: ['Which energy projects pay back fastest?', 'What is the saving and the investment of each?', 'Which measures need no capital?', 'Which ideas were screened out, and why?', 'What is the evidence behind each measure?'],
      howToUse: ['Read the headline and the groups: approve now, pilot first and the larger items.', 'Read the register. The measures are ranked by payback, fastest first.', 'Look at the priority matrix: saving against payback. The best projects are high saving and short payback.', 'Select a measure. Read the auditor’s notes and the data behind it.', 'Check “Screened out” to see what was rejected and why.', 'Take the top measures to the capex meeting. Ask the Copilot to write the business case for one measure.'],
      decisions: [
        { decision: 'Which measures go into the capex plan for this year', who: 'Plant head with the CFO', value: F.kWorth(kc) },
        { decision: 'Which no-cost measures to start this month', who: 'Energy manager', value: `No-cost measures are setpoint changes. ${F.S.length} are listed in ${F.nm('setpoints')}` },
        e ? { decision: `Repair or replace: ${noDot(e.title)}`, who: 'Utility head', value: evValue(F, e) } : { decision: 'Repair or replace an inefficient asset', who: 'Utility head', value: F.kWorth(kc) },
      ],
      howBuilt: built(F, {
        sources: `Savings are calculated from measured data: ${F.srcNames()}. Investment values are budget estimates from vendor benchmarks.`,
        agents: `The ${F.agent(/optim|energy|audit/i)} screens each asset against efficiency benchmarks and the open anomalies. It writes the auditor’s notes with the evidence.`,
        refresh: 'The register updates each week and when a new anomaly or measurement changes a saving.',
        measured: 'Baseline consumption and operating hours are measured. Saving, investment and payback are engineering estimates. Confirm investment with a vendor quote.',
      }),
      tips: ['Start with the no-cost and low-cost measures. They fund the others.', 'Ask for measurement and verification of each saving after the project.'],
    },
    presenter: {
      audience: 'CFO, plant head and the energy manager.',
      hook: 'An energy audit happens once in three years. It gives a thick report. Half of the measures are never done, and nobody checks the saving.',
      story: [
        `Open ${F.me}. Say: this is an energy audit that never stops, on the data of ${F.co}.`,
        'Read the headline aloud. It gives the number of measures and their yearly value.',
        'Point to the “Approve now” group. Say: fast payback, measured saving, low risk. Then point to “Pilot first”.',
        'Go to the register. Select the first measure. Read the auditor’s notes. Say: the evidence is measured data, not a rule of thumb.',
        e ? `Link it to a live finding: “${noDot(e.title)}”.` : 'Link the measure to a live finding on the utilities.',
        'Open “Screened out”. Say: the board also shows what does not pay. That builds trust with finance.',
        `Close: ${low(F.kMove(kc))}. The register shows where the next step comes from.`,
      ],
      proofPoints: proofs(F, plantProof(F, kc), 'fact', 'data'),
      objections: [OBJ.value(F), { q: 'Are the investment numbers real quotes?', a: 'No. They are budget estimates from benchmarks. The board says so. The plant confirms each with a vendor quote before approval (policy P-04).' }, OBJ.live(F)],
      nextStep: `Open ${F.nm('review')} to show the monthly review for management. Or open ${F.nm('setpoints')} for the no-cost measures.`,
      timeBox: '3 minutes',
    },
  };
};

T.trends = F => {
  const e = F.e0;
  return {
    kind: 'Trend explorer',
    user: {
      purpose: `${F.me} lets you plot any tags of ${F.where} together, with limits, statistics and the events on those assets. Engineers use it to test a theory or to prepare an analysis.`,
      questions: ['How did a tag behave over the period?', 'Do two tags move together?', 'When did the value cross its limit, and for how long?', 'Which event explains a change in the trend?'],
      howToUse: ['Select a preset, or pick tags from the tag list.', 'Use Overlay to compare shapes. Use Small multiples when the units differ.', 'Set the period. Zoom in on the time of the change.', 'Read the statistics: mean, minimum, maximum and time outside the limits.', 'Check the events on the selected assets below the chart.', 'Click the Copilot icon to ask why a tag changed.'],
      decisions: [
        e ? { decision: `Confirm the cause of “${noDot(e.title)}”`, who: 'Process or reliability engineer', value: evValue(F, e) } : { decision: 'Confirm the cause of a deviation', who: 'Process engineer', value: F.kWorth(F.kTop) },
        { decision: 'If an alarm limit must change', who: 'Utility or process head', value: 'A correct limit removes false alarms and late alarms' },
        { decision: 'If a trend must become a permanent board', who: 'Engineer', value: 'Ask the Copilot to save it as a dashboard' },
      ],
      howBuilt: built(F, {
        sources: `Any tag in the Unified Namespace is available: ${num(F.nTags)} tags from ${F.srcNames()}.`,
        agents: 'No model changes the data. The events come from the plant agents.',
        refresh: 'Trends use hourly values for long periods and finer values for short periods.',
        measured: 'All trend values are measured. Limits are configured. Nothing on this screen is estimated.',
      }),
      tips: ['Normalise to the high limit to compare tags with different units.', 'Save a useful tag set as a preset.'],
    },
    presenter: {
      audience: 'Process, utility and reliability engineers.',
      hook: 'To compare two tags from two systems, an engineer exports two files and builds a sheet. That takes an hour. Here it takes a click.',
      story: [
        `Open ${F.me}. Say: any tag of ${F.co}, from any source, on one time axis.`,
        'Apply a preset. Show the overlay.',
        'Change to Small multiples. Say: different units, same time axis.',
        'Point to the statistics and the time outside limits.',
        e ? `Scroll to the events. Point to “${noDot(e.title)}”. Say: the event is on the same time axis as the trend.` : 'Scroll to the events on the selected assets.',
        'Click the Copilot icon. Ask why the tag changed.',
        'Close: this is the engineer’s tool. The decision boards are for the managers.',
      ],
      proofPoints: proofs(F, e ? `In this plant the trend shows the start of “${noDot(e.title)}”.` : PROOF.fact, 'data', 'assets'),
      objections: [OBJ.live(F), { q: 'How much history can we keep?', a: 'The demo holds six months of hourly data. In a project the retention and resolution are a configuration, and the existing historian stays connected.' }, OBJ.systems(F)],
      nextStep: `Open ${F.nm('rca')} to show how the agent does this analysis without a request.`,
      timeBox: '2 minutes',
    },
  };
};

/* ---------- HTML pages ---------- */
T.onepager = F => {
  const k = F.kTop, e = F.e0;
  return {
    kind: 'HTML page',
    user: {
      purpose: `${F.me} is a one-page summary of ${F.where} as a web page: KPIs, value, open items and next actions. Use it to brief management or a visitor who does not use the app.`,
      questions: ['What is the status of the plant in one page?', 'What value did the programme give to date?', 'Which items are open?', 'What are the next actions?'],
      howToUse: ['Read the page from top to bottom. It takes two minutes.', 'Click Share to copy a link. Click Download to get the HTML file.', 'Use Open in new tab and Print for a paper or PDF copy.', 'Ask the Copilot to refresh the page with the latest KPIs.', 'Ask the Copilot to change the tone or the audience, for example for the board.'],
      decisions: [
        { decision: 'What to report to management this month', who: 'Plant head', value: `${money(F.kTotal)} a year across ${F.K.length} KPIs` },
        { decision: 'Which open item needs management support', who: 'Plant head', value: e ? evValue(F, e) : F.kWorth(k) },
        { decision: 'If the programme goes to the next line or plant', who: 'COO', value: F.kWorth(k) },
      ],
      howBuilt: built(F, {
        sources: `The page takes its numbers from the same plant database as the dashboards: ${F.srcNames()}.`,
        agents: 'The Copilot writes the page as one HTML file with inline styles and no scripts. It runs in a sandbox frame.',
        refresh: 'The page is a snapshot. It changes when someone asks the Copilot to refresh it. Each refresh is a new version.',
        measured: 'The KPI values are measured. The ₹ values are estimates from the KPI gaps.',
      }),
      tips: ['A page is good for people outside the plant. A dashboard is good for people who act.', 'Check the date of the last version before you share.'],
    },
    presenter: {
      audience: 'Plant head, COO and corporate teams.',
      hook: 'Each month someone spends two days on slides for management. The numbers are old when the meeting starts.',
      story: [
        `Open ${F.me}. Say: the Copilot wrote this page from live plant data.`,
        `Read the headline numbers. ${F.kMove(k)}.`,
        `Give the value: ${F.kSay(k)}.`,
        e ? `Point to the open items. One of them is “${noDot(e.title)}”.` : 'Point to the open items.',
        'Click Share. Say: a link, not an attachment. The reader needs no login to the control systems.',
        'Open Versions. Say: each refresh is a version. You can see what changed.',
        'Close: ask the Copilot for the same page in a different style. It takes one prompt.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'fact', 'oee'),
      objections: [OBJ.change(), { q: 'Is it safe to run generated HTML?', a: 'The page runs in a sandbox frame. Scripts do not run. It cannot read other data in the app.' }, OBJ.live(F)],
      nextStep: `Open ${F.nm('deck')} for the monthly review, or ${F.nm('kpis')} for the detail behind the numbers.`,
      timeBox: '1 minute',
    },
  };
};

T['ems-brief'] = F => {
  const e = F.e0, kc = F.K.find(x => x.id === 'cost') || F.kTop, k = F.K.find(x => x.id === 'sec') || F.kIn('energy');
  return {
    kind: 'HTML page · briefing',
    user: {
      purpose: `${F.me} is the morning briefing for ${F.where}: energy used yesterday, cost, alerts and the actions for today. The energy manager and the utility heads read it at the start of the day.`,
      questions: ['How much energy did we use yesterday, and what did it cost?', 'Did we stay inside contract demand?', 'Which alerts are open?', 'Which actions must we take today?', 'What did we save?'],
      howToUse: ['Read the summary at the top first. It gives yesterday in three or four lines.', 'Check demand, power factor and specific energy against target.', e ? `Read the alerts. One of them is “${noDot(e.title)}”.` : 'Read the open alerts.', 'Read the actions for today. Each has an owner.', 'Open the linked board for an item that needs detail.', 'Share the link in the morning meeting.'],
      decisions: [
        e ? { decision: `Act today: ${low(rc(e))}`, who: 'Utility or electrical in-charge', value: evValue(F, e) } : { decision: 'Which action to take today', who: 'Utility in-charge', value: F.kWorth(kc) },
        { decision: 'Which setpoint recommendations to approve today', who: 'Utility manager', value: F.s0 ? noDot(F.s0.gain) : F.kWorth(k) },
        { decision: 'What to escalate to the facility head', who: 'Energy manager', value: F.kWorth(kc) },
      ],
      howBuilt: built(F, {
        agents: `The ${F.agent(/report|brief|optim|energy/i)} writes the briefing each morning from the plant database and the open alerts of the other agents.`,
        refresh: 'A new briefing is made each day. Each one is a version.',
        measured: 'Energy, demand and cost for yesterday are measured or billed values. Savings and the impact of open alerts are estimates.',
      }),
      tips: ['Read it before the morning meeting, not in it.', 'Use Versions to read the briefing of an earlier day.'],
    },
    presenter: {
      audience: 'Energy manager and the facility head.',
      hook: 'The energy manager spends the first hour of each day on meter exports. Then the morning meeting starts with yesterday’s numbers on a whiteboard.',
      story: [
        `Open ${F.me}. Say: this arrives before the energy manager does.`,
        'Read the summary at the top aloud.',
        `Point to specific energy. ${F.kLine(k)}.`,
        e ? `Go to the alerts. Read this one: “${noDot(e.title)}”.` : 'Go to the open alerts.',
        e ? `Read its action: ${rc(e)}. Give the value: ${low(evValue(F, e))}.` : 'Read the actions for today.',
        'Say: an agent writes this each day from the same data as the boards. Nobody builds a report.',
        `Close: ${low(F.kMove(kc))}.`,
      ],
      proofPoints: proofs(F, plantProof(F, kc), 'data', 'fact'),
      objections: [OBJ.live(F), { q: 'Can it go by email or WhatsApp?', a: 'Yes. A scheduled agent sends it to a plant distribution list. Policy P-11 limits messages to approved plant lists.' }, OBJ.change()],
      nextStep: `Open ${F.nm('rca')} to act on the first alert. Then open ${F.nm('supply')} for the plan of tomorrow.`,
      timeBox: '2 minutes',
    },
  };
};

T['ems-review'] = F => {
  const kc = F.K.find(x => x.id === 'cost') || F.kTop, k = F.K.find(x => x.id === 'sec') || F.kIn('energy'), re = F.K.find(x => x.id === 're');
  return {
    kind: 'HTML page · review',
    user: {
      purpose: `${F.me} is the management review of energy at ${F.where} for the month: consumption, cost, savings against baseline and the plan for the next month. The facility head and finance use it in the monthly review.`,
      questions: ['What was the energy cost of the month against budget?', 'How much did we save against the baseline?', 'Which utilities improved, and which did not?', 'Which actions closed, and which are late?', 'What is the plan for next month?'],
      howToUse: ['Read the summary and the cost against budget first.', 'Check each KPI against baseline and target.', 'Read the savings table. It gives the ₹ value by measure.', 'Check the status of last month’s actions.', 'Agree the actions for next month in the meeting.', 'Download or print the page for the minutes.'],
      decisions: [
        { decision: 'Accept the reported saving for the month', who: 'Plant controller', value: F.kWorth(kc) },
        { decision: 'Which utility gets focus next month', who: 'Facility head', value: F.kWorth(k) },
        { decision: 'Which capex measure to release', who: 'Facility head with the CFO', value: `See ${F.nm('capex')} for payback of each measure` },
      ],
      howBuilt: built(F, {
        agents: `The ${F.agent(/report|optim|energy/i)} writes the review from month-to-date data, the savings register and the action list.`,
        refresh: 'The review is made at month end and refreshed on request. Each refresh is a version.',
        measured: 'Consumption, demand and bills are measured. Savings are calculated against the baseline before go-live, adjusted for production. Finance validates them.',
      }),
      tips: ['Fix the baseline method once and do not change it between months.', 'Keep each month as a version for the audit trail.'],
    },
    presenter: {
      audience: 'CFO, facility head and the sustainability lead.',
      hook: 'Management asks one question each month: how much did we save, and is it real? The answer takes a week to prepare.',
      story: [
        `Open ${F.me}. Say: the monthly energy review of ${F.co}, written by an agent.`,
        `Read the cost line. ${F.kLine(kc)}.`,
        `Show the savings against baseline. ${F.kMove(kc)}${kc.lakh ? `, worth ${money(kc.lakh)} a year` : ''}.`,
        `Show the utility KPIs. ${F.kLine(k)}.`,
        re ? `Point to renewable share. ${F.kLine(re)}. Say: this also feeds the sustainability report.` : 'Point to the actions that closed in the month.',
        'Show the plan for next month. Each action has an owner and a value.',
        'Close: finance gets a number it can check, from measured data, each month.',
      ],
      proofPoints: proofs(F, plantProof(F, kc), 'fact', 'data'),
      objections: [OBJ.value(F), OBJ.live(F), OBJ.change()],
      nextStep: `Open ${F.nm('capex')} to show where the next savings come from.`,
      timeBox: '2 minutes',
    },
  };
};

T.html = F => ({ ...T.onepager(F), kind: 'HTML page' });

/* ---------- form, sheet, deck, documents ---------- */
T.form = F => {
  const sp = F.a.spec?.form, f = (sp && typeof sp === 'object' ? sp : (F.demo.forms || []).find(x => x.id === sp)) || { name: F.a.name, sections: [] };
  const fields = (f.sections || []).flatMap(s => s.fields || []), req = fields.filter(x => x.required).length;
  const secs = (f.sections || []).map(s => low(s.title)), desc = f.desc ? `The plant uses it as follows: “${noDot(f.desc)}.”` : 'People on the shop floor fill it on a phone or a tablet.';
  const num0 = fields.find(x => x.type === 'number'), chk = fields.find(x => x.type === 'checklist'), sig = fields.find(x => x.type === 'signature');
  return {
    kind: 'Form',
    user: {
      purpose: `${F.me} is a digital form for ${F.where}. ${desc}`,
      questions: ['What did the person on the floor see, measure or check?', chk ? `Did all points of “${low(chk.label)}” pass?` : 'Was each check done?', num0 ? `What was the ${low(num0.label)}?` : 'What was recorded, and when?', 'Who filled the form and who signed it?', 'What must the next shift know?'],
      howToUse: [`Fill the sections in order${secs.length ? `: ${list(secs)}` : ''}.`, `Fill each required field. There are ${req || 'some'} required fields of ${fields.length || 'the'} in total.`, num0 ? `Enter numbers with the unit shown${num0.unit ? `, for example ${low(num0.label)} in ${num0.unit}` : ''}.` : 'Select the option that matches what you see.', sig ? 'Sign at the end. The form records your name and the time.' : 'Check your entries before you submit.', 'Click Submit. Then click See submissions to check the record.', 'Ask the Copilot for a summary of the submissions of a week.'],
      decisions: [
        { decision: 'If a failed check needs a work order or a hold', who: 'Area engineer or shift head', value: F.kWorth(F.kIn('maintenance', 'quality')) },
        { decision: 'What to hand over to the next shift', who: 'Operator who fills the form', value: 'A clear handover prevents a repeat problem' },
        { decision: 'If a field, limit or option must change', who: 'Process owner of the form', value: 'The form must match the present SOP' },
      ],
      howBuilt: built(F, {
        sources: 'The data comes from people, not from sensors. Each submission is stored in the plant database with the user and the time.',
        uns: `Asset and line fields use the names of the Unified Namespace under ${F.demo.companySlug}/${F.demo.siteSlug}. So a submission links to the same asset as the sensor data.`,
        agents: `The agents read the submissions together with the sensor data. The ${F.agent(/report|shift/i)} uses them in its reports. No model changes an entry.`,
        refresh: 'A submission is available at once. It appears in reports at their next run.',
        measured: 'All values are manual entries. A number typed by a person can differ from the sensor value. The agents can compare the two.',
        change: 'Ask the Copilot to add, remove or change a field, an option or a section. Each change saves a new version. Earlier submissions keep the version they were filled with.',
      }),
      tips: ['Fill the form at the place of work, not at the end of the shift.', 'Write causes and actions in the text fields. They are the most useful part for the next shift.'],
    },
    presenter: {
      audience: 'Operations head, the function head who owns the checklist and the digital lead.',
      hook: 'The log book is paper. Nobody reads it after the shift. The most useful knowledge of the plant is in those pages, and it is lost.',
      story: [
        `Open ${F.me}. Say: this was a paper sheet at ${F.co}.`,
        `Show the sections${secs.length ? `: ${list(secs)}` : ''}. Say: the same layout as the paper form, so no training is necessary.`,
        num0 ? `Fill one field, for example ${low(num0.label)}. Point to the unit and the required mark.` : 'Fill one field. Point to the required mark.',
        chk ? `Tick the checklist “${low(chk.label)}”. Say: a failed point can raise a notification.` : 'Select an option. Say: options keep the data clean for analysis.',
        sig ? 'Sign and click Submit. Say: name and time are recorded.' : 'Click Submit. Say: name and time are recorded.',
        'Click See submissions. Say: this is now data. The agents read it with the sensor data.',
        'Close: ask the Copilot to add a field. Show that the form changes in seconds, with a new version.',
      ],
      proofPoints: [PROOF.fact, plantProof(F, F.kIn('maintenance', 'quality')), 'The form data and the sensor data share one model, so a manual entry links to the same asset.'],
      objections: [{ q: 'Does it work on a phone and without network?', a: 'The form is a web page and works on a phone. In this demo it needs a connection. Offline capture is a project decision.' }, OBJ.change(), { q: 'Is the signature valid for audits?', a: 'The demo records the name and the time. For regulated records, the project connects the form to your electronic signature and audit trail rules.' }],
      nextStep: `Open ${F.nm('daily')} to show where the form data is used. Or open ${F.nm('rca')}.`,
      timeBox: '2 minutes',
    },
  };
};

T.xlsx = F => {
  const k = F.kTop;
  return {
    kind: 'Sheet',
    user: {
      purpose: `${F.me} is a workbook with the KPIs and losses of ${F.where}, refreshed each day. Analysts, the plant controller and engineers use it when they want the numbers in Excel.`,
      questions: ['What are the KPI values for the period?', 'What are the losses, with hours and ₹?', 'How do the values compare with baseline and target?', 'Which numbers go into my own analysis?'],
      howToUse: ['Select a tab at the bottom to change the sheet.', 'Check the date of the last refresh in the version line.', 'Click Download to get the XLSX file.', 'Use the file in your own model. Do not type over the source numbers.', 'Ask the Copilot to add a sheet, for example losses by line.', 'Open Versions to get the workbook of an earlier day.'],
      decisions: [
        { decision: 'Which numbers go into the monthly accounts and the review', who: 'Plant controller', value: `${money(F.kTotal)} a year across ${F.K.length} KPIs` },
        { decision: 'Where to do a deeper analysis', who: 'Operational excellence lead', value: F.kWorth(k) },
        { decision: 'If the official report can replace a manual sheet', who: 'Plant head', value: 'One source of numbers removes the reconciliation work' },
      ],
      howBuilt: built(F, {
        sources: `The workbook takes its numbers from the plant database: ${F.srcNames()}.`,
        agents: `The ${F.agent(/cost|report|oee|performance/i)} refreshes the workbook each day and saves a version.`,
        refresh: 'Daily. Each refresh is a new version.',
        measured: 'KPI values and loss hours are measured. ₹ values are calculated with the agreed rates.',
      }),
      tips: ['Link your own sheets to the downloaded file by KPI name, not by cell position.', 'For a live number, use the dashboard. The sheet is a daily snapshot.'],
    },
    presenter: {
      audience: 'Plant controller, analysts and the operational excellence team.',
      hook: 'Each plant runs on Excel. People copy numbers from five systems into one sheet each morning. Errors come in at each copy.',
      story: [
        `Open ${F.me}. Say: we do not ask people to stop using Excel.`,
        'Show the tabs. Say: KPIs and losses, the same numbers as the dashboards.',
        `Point to one KPI. ${F.kLine(k)}.`,
        'Show the version line. Say: an agent refreshed this in the night. Nobody copied a number.',
        'Click Download. Say: it is a real XLSX file.',
        'Open Versions. Say: the workbook of each day is kept.',
        'Close: one source for the dashboard, the sheet and the report. The numbers always match.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'data', 'fact'),
      objections: [OBJ.systems(F), OBJ.live(F), OBJ.change()],
      nextStep: `Open ${F.nm('deck')} to show the same numbers as a presentation.`,
      timeBox: '1 minute',
    },
  };
};

T.pptx = F => {
  const k = F.kTop, e = F.e0;
  return {
    kind: 'Presentation',
    user: {
      purpose: `${F.me} is the slide deck for the monthly review of ${F.where}: KPIs, losses, open issues, value and decisions. The plant head presents it to management.`,
      questions: ['How did the plant perform this month?', 'What value did we realise?', 'Which issues are open?', 'Which decisions do we need from management?'],
      howToUse: ['Use Next to go through the slides.', 'Check each number against the dashboard of the same name.', 'Edit the decisions slide for your meeting. Ask the Copilot to do it.', 'Ask the Copilot to refresh the deck with month-to-date data.', 'Click Download for a file to present or share.', 'After the meeting, record the decisions in a new version.'],
      decisions: [
        { decision: 'Which decisions to ask from management', who: 'Plant head', value: `${money(F.kTotal)} a year across ${F.K.length} KPIs` },
        { decision: 'Which gap gets resources next month', who: 'Management review', value: F.kWorth(k) },
        e ? { decision: `Support needed for: ${noDot(e.title)}`, who: 'Plant head', value: evValue(F, e) } : { decision: 'Which open issue needs support', who: 'Plant head', value: F.kWorth(k) },
      ],
      howBuilt: built(F, {
        agents: 'The Copilot builds the slides from the plant database. A user edits the text. Both saves are versions with the name of the author.',
        refresh: 'On request, usually before the monthly review.',
        measured: 'KPI values are measured. Value realised is an estimate that finance validates.',
      }),
      tips: ['Keep the decisions slide to three decisions.', 'Present from the app when you can. Then you can open the dashboard behind a number.'],
    },
    presenter: {
      audience: 'Plant head and corporate management.',
      hook: 'The monthly review deck takes two days to build. In the meeting, people argue about the numbers and not about the decisions.',
      story: [
        `Open ${F.me}. Say: the Copilot built this deck from the data of ${F.co}.`,
        `Go to the KPI slide. ${F.kMove(k)}.`,
        `Go to the value slide. Say: ${F.kSay(k)}.`,
        e ? `Go to the issues slide. One issue is “${noDot(e.title)}”.` : 'Go to the issues slide.',
        'Go to the decisions slide. Say: a person edited this slide. The version list shows who.',
        'Ask the Copilot to refresh the deck. Show the new version.',
        'Close: two days of work become two minutes. The meeting is about decisions.',
      ],
      proofPoints: proofs(F, plantProof(F, k), 'oee', 'fact'),
      objections: [OBJ.change(), { q: 'Can it use our template?', a: 'Yes. The layout is a template. In a project we set your corporate template once.' }, OBJ.live(F)],
      nextStep: `Open ${F.nm('value')} for the finance detail, or ${F.nm('kpis')} for the scorecard.`,
      timeBox: '2 minutes',
    },
  };
};

T.report = F => {
  const e = F.e0, k = F.kTop;
  return {
    kind: 'Document · report',
    user: {
      purpose: `${F.me} is the written report of the last day at ${F.where}: production, KPIs, losses, alerts and actions. The plant head and the function heads read it each morning.`,
      questions: ['What did the plant produce against plan?', 'Which KPIs moved?', 'What were the main losses and stops?', 'Which alerts are open, and what is the action?', 'What must happen today?'],
      howToUse: ['Read the summary first. It gives the day in a few lines.', `Check production against the plan of ${num(F.demo.production.planPerDay)} ${F.demo.production.unit}.`, 'Read the losses. Each has a cause.', e ? `Read the open alerts. One of them is “${noDot(e.title)}”.` : 'Read the open alerts.', 'Agree the actions in the morning meeting.', 'Click Download to share the document.'],
      decisions: [
        e ? { decision: `Act today: ${low(rc(e))}`, who: 'Head of the department that owns the asset', value: evValue(F, e) } : { decision: 'Which action to take today', who: 'Shift head', value: F.kWorth(k) },
        { decision: 'If the plan for today must change', who: 'Production head', value: `Plan: ${num(F.demo.production.planPerDay)} ${F.demo.production.unit} a day` },
        { decision: 'What to escalate to the plant head', who: 'Function heads', value: F.kWorth(k) },
      ],
      howBuilt: built(F, {
        sources: `The report uses the plant database (${F.srcNames()}) and the shift forms${(F.demo.forms || [])[0] ? `, for example “${F.demo.forms[0].name}”` : ''}.`,
        agents: `The ${F.agent(/report|shift/i)} writes it on a schedule each morning and sends it to the plant distribution list.`,
        refresh: 'Daily, on a schedule. Each run is a version.',
        measured: 'Production, KPIs and stops are measured. Causes from agents carry a confidence value. Operator notes come from the forms.',
      }),
      tips: ['Use Versions to read the report of an earlier day.', 'If the report misses a topic, ask the Copilot to add a section for all future runs.'],
    },
    presenter: {
      audience: 'Plant head and the function heads.',
      hook: 'The daily report is written by a shift engineer at the end of a night shift. It is late, short and different each day.',
      story: [
        `Open ${F.me}. Say: an agent wrote this at 7 in the morning. Nobody typed it.`,
        'Read the summary aloud.',
        `Show production against plan. Then one KPI: ${low(F.kLine(k))}.`,
        e ? `Go to the alerts. Read: “${noDot(e.title)}”.` : 'Go to the open alerts.',
        e ? `Read the action: ${rc(e)}.` : 'Read the actions for the day.',
        'Open Versions. Say: one report each day, same structure, kept for audit.',
        'Close: the engineer gets one hour back each shift. The report is on time each day.',
      ],
      proofPoints: proofs(F, e ? `In this plant the report carried “${noDot(e.title)}” with its action.` : plantProof(F, k), 'fact', 'data'),
      objections: [OBJ.live(F), { q: 'Can we trust text from an AI?', a: 'Each number comes from the plant database through a defined tool. Policy P-10 makes the agent cite its source. Statements without evidence are marked unverified.' }, OBJ.change()],
      nextStep: `Open ${F.nm('rca')} to act on the first alert. Or open ${F.nm('overview')}.`,
      timeBox: '2 minutes',
    },
  };
};

T.note = F => {
  const k = F.kTop, k2 = [...F.K].sort((x, y) => (y.lakh || 0) - (x.lakh || 0))[1] || k;
  return {
    kind: 'Document · note',
    user: {
      purpose: `${F.me} states the value that ${F.where} realised since go-live, KPI by KPI, with the method and the finance validation. The plant controller and the plant head use it for management and for the business case of the next phase.`,
      questions: ['How much value did we realise, in ₹?', 'Which KPI gave the most?', 'How is each value calculated?', 'Did finance validate the number?', 'What more is possible at target?'],
      howToUse: ['Read the total first. Then read the table by KPI.', 'Check the method for each KPI: baseline, current value and rate.', 'Read the finance validation section.', 'Compare with the scorecard for the same period.', 'Use the note as the base for the next business case.', 'Click Download to share it.'],
      decisions: [
        { decision: 'Accept the realised value for the period', who: 'Plant controller', value: `${money(F.kTotal)} a year across ${F.K.length} KPIs` },
        { decision: 'Extend the programme to more lines or plants', who: 'COO with the CFO', value: F.kWorth(k) },
        { decision: 'Where the next value comes from', who: 'Plant head', value: F.kWorth(k2) },
      ],
      howBuilt: built(F, {
        sources: `KPI values come from the plant database. Rates and volumes come from ${(F.sources.find(s => s.key === 'erp') || F.it[0] || { name: 'the ERP' }).name}.`,
        agents: 'The Copilot drafts the note. The plant controller edits and validates it. The version list shows each author.',
        refresh: 'On request, usually each month or quarter.',
        measured: 'Baseline and current KPI values are measured. The ₹ value is calculated. It is a validated estimate, not an accounting entry.',
      }),
      tips: ['Agree the baseline period and the rates before go-live.', 'Separate the value from the platform and the value from other projects.'],
    },
    presenter: {
      audience: 'CFO, COO and the plant controller. Use it near the end of the demo.',
      hook: 'Most digital projects cannot prove their value. Finance does not believe the numbers of the project team.',
      story: [
        `Open ${F.me}. Say: this is the value at ${F.co}, written for finance.`,
        `Read the largest line. ${F.kMove(k)}.`,
        `Give its value: ${F.kSay(k)}.`,
        `Read the second line. ${F.kMove(k2)}${k2.lakh ? `, ${money(k2.lakh)} a year` : ''}.`,
        'Show the method: baseline before go-live, measured value now, rate from finance.',
        'Open Versions. Point to the version by the plant controller. Say: finance validated it.',
        `Close: ${money(F.kTotal)} a year across ${F.K.length} KPIs, each from measured data.`,
      ],
      proofPoints: proofs(F, plantProof(F, k), 'oee', 'dt'),
      objections: [OBJ.value(F), { q: 'Is all of this value from the platform?', a: 'No, and the note must say so. The plant and finance agree what part each action gave. The platform gives the measured baseline and the measured result.' }, OBJ.live(F)],
      nextStep: `Open ${F.nm('kpis')} to show the KPI trends behind the note. Then close the demo with ${F.nm('page')}.`,
      timeBox: '2 minutes',
    },
  };
};

/* ---------- entry point ---------- */
function pick(a) {
  if (a.type === 'form') return 'form';
  if (a.type === 'xlsx') return 'xlsx';
  if (a.type === 'pptx') return 'pptx';
  if (a.type === 'docx') return a.spec?.kind === 'report' ? 'report' : 'note';
  if (a.type === 'html') return a.spec?.html ? 'html' : (T[a.spec?.kind] ? a.spec.kind : 'onepager');
  const v = a.spec?.view;
  return T[v] ? v : 'custom';
}

/** Portfolios, campuses and power stations do not have a "plant head": use the role name of that business. */
const swapHead = (x, head) => (typeof x === 'string' ? x.replace(/\bPlant head\b/g, head).replace(/\bplant head\b/g, low(head)) : Array.isArray(x) ? x.map(v => swapHead(v, head)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, swapHead(v, head)])) : x);

/** Help for one artefact. `db` (createDB result) is optional; all facts come from the plant configuration. */
export function helpFor(artefact, demo, db) {
  const d = demo || db?.demo;
  const F = facts(artefact, d);
  const h = T[pick(artefact)](F);
  const out = deep({ title: artefact.name, plant: `${d.company} · ${d.site}`, ...h });
  return F.head === 'Plant head' ? out : swapHead(out, F.head);
}

/** Plain-text talk track for the clipboard. */
export function talkTrack(h) {
  const p = h.presenter;
  return [`${h.title} · demo story (${p.timeBox})`, h.plant, '', `Audience: ${p.audience}`, '', `Hook: ${p.hook}`, '', 'Story:', ...p.story.map((s, i) => `${i + 1}. ${s}`), '', 'Proof points:', ...p.proofPoints.map(s => `- ${s}`), '',
    'Likely questions:', ...p.objections.flatMap(o => [`Q: ${o.q}`, `A: ${o.a}`]), '', `Next: ${p.nextStep}`].join('\n');
}
