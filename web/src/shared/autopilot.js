/* ==========================================================================
   Autopilot: agentic workflows that start themselves on a trigger.
   workflowsFor(demo, db) builds a plant-specific catalogue from the plant's own
   events, approvals, setpoints, forms, agents, sources, schedules and workflows,
   grouped by trigger family. Everything is deterministic (hash of plant + name).

   Every workflow follows the same governed path:
   Trigger → Context → Agents → Decision → Approval → Action → Notify → Verify → Learn
   ========================================================================== */
import { hash } from './engine.js';
import { POLICIES } from './common.js';

export const FAMILIES = [
  { id: 'alert', name: 'Alert conditions', blurb: 'One condition, or a set of conditions on live tags (AND / OR, held for a time), starts a root cause analysis.' },
  { id: 'copilot', name: 'Copilot requests', blurb: 'A person asks the Copilot to start a workflow. The agents then run it to the end.' },
  { id: 'business', name: 'Business-system events', blurb: 'An event in ERP, CMMS, MES, LIMS or the batch record starts the work.' },
  { id: 'vision', name: 'Vision and inspection', blurb: 'A camera, a gauge or an inspection finds a defect, a violation or a hazard.' },
  { id: 'kpi', name: 'KPI drift and forecasts', blurb: 'A KPI stays off target, efficiency drifts, or a forecast says a limit will be crossed.' },
  { id: 'schedule', name: 'Schedules', blurb: 'Runs on the clock: every shift, day, week, month or batch.' },
  { id: 'form', name: 'Forms and human events', blurb: 'A form is submitted, an approval is given or rejected, or a shift changes.' },
  { id: 'chain', name: 'Chained workflows', blurb: 'Starts when another workflow finishes, to verify the result and keep the lesson.' },
  { id: 'external', name: 'External signals', blurb: 'Weather, grid notices, supplier and price changes from outside the plant.' },
];
export const DOMAINS = [
  { id: 'maintenance', name: 'Maintenance', blurb: 'Faults, remaining life, work orders and spares.' },
  { id: 'quality', name: 'Quality', blurb: 'Defects, holds, deviations and release.' },
  { id: 'energy', name: 'Energy', blurb: 'Efficiency, demand, utilities and tariff.' },
  { id: 'safety', name: 'Safety', blurb: 'People, permits, zones and incidents.' },
  { id: 'production', name: 'Production', blurb: 'Throughput, yield, losses, setpoints and plans.' },
  { id: 'reporting', name: 'Reporting', blurb: 'Reports, handovers and review packs.' },
];
export const STATUSES = [
  { id: 'active', name: 'Active', blurb: 'Listening for its trigger.' },
  { id: 'paused', name: 'Paused', blurb: 'Switched off. The trigger is ignored until it is turned on again.' },
  { id: 'draft', name: 'Draft', blurb: 'Not yet released. Runs only when started by hand.' },
];
export const LEVELS = {
  notify: { name: 'Notify only', blurb: 'Tells the right person. Changes nothing.' },
  recommend: { name: 'Recommend', blurb: 'Prepares a plan or a draft. A person decides.' },
  approve: { name: 'Act with approval', blurb: 'Acts in a business system after a named approver agrees.' },
  auto: { name: 'Acts automatically', blurb: 'Low-risk actions only: reports, records, scheduling.' },
};
export const STEP_KINDS = {
  trigger: 'Trigger', context: 'Context', agent: 'Agent', decision: 'Decision', approval: 'Approval',
  action: 'Action', notify: 'Notify', verify: 'Verify', learn: 'Learn',
};
export const HOW = [
  ['trigger', 'Trigger', 'An alert, a request, a business event, a detection, a drift or the clock.'],
  ['context', 'Context', 'The plant model gives the objects involved, their data and documents.'],
  ['agent', 'Agents', 'Agents reason over the evidence with governed tools.'],
  ['approval', 'Approval', 'A named person approves anything that changes a plant system.'],
  ['action', 'Action', 'Work order, hold, change notice or message in the business system.'],
  ['verify', 'Verify', 'The result is checked against the data after the action.'],
  ['learn', 'Learn', 'Cause, fix and result go back to the knowledge base.'],
];

/* ---------- small helpers ---------- */
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60);
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const lc = s => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const MIN = 60e3, HR = 3600e3, DAY = 864e5;
const num = v => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v * 100) / 100));
const shortSys = n => String(n || '').split(' · ')[0].replace(/\s*\(.*?\)\s*/g, '').trim();
const cond = s => { if (typeof s !== 'string') return s; const [what, op, value] = s.split('|').map(x => x.trim()); return { what, op: op || '', value: value || '' }; };
export const condText = c => [c.what, c.op, c.value].filter(Boolean).join(' ');

/** Parse the trigger sentence of an existing demo workflow into conditions, logic and duration. */
function parseTrigger(text) {
  let t = text, dur = '';
  const m = t.match(/\s+for (\d[\d,.]*\s?(?:min|h|hours|days|s|m|blocks|rounds|coils))$/i);
  if (m) { dur = m[1]; t = t.slice(0, m.index); }
  const SYM = /(≥|≤|>|<|=)/, WORD = /\b(below|above|outside)\b/i;
  const first = s => (/^[a-z][a-z]/.test(s) ? cap(s) : s);
  let parts = [t], logic = 'AND';
  for (const [re, lg] of [[/ or /i, 'OR'], [/ and /i, 'AND']]) {
    const sp = t.split(re).map(x => x.trim()).filter(Boolean);
    if (sp.length > 1 && (sp.some(x => SYM.test(x)) || sp.every(x => WORD.test(x)))) { parts = sp; logic = lg; break; }
  }
  const conds = parts.map(p => { const mm = p.match(/^(.*?)\s*(≥|≤|>|<|=)\s*(.+)$/) || p.match(/^(.*?)\s+(below|above|outside)\s+(.+)$/i); return mm ? { what: first(mm[1].trim()), op: mm[2], value: mm[3].trim() } : { what: first(p), op: '', value: '' }; });
  return { conds, logic, dur };
}

/* ---------- flow templates: what every kind of workflow does after the trigger ---------- */
const FLOW = {
  wo: { level: 'approve', manualH: 2.5, med: [18, 55], policy: 'P-03', approver: 'Maintenance head',
    ctx: 'Finds the asset, its neighbours and past jobs in the plant model, and reads 7 days of tags.', ctxTools: ['uns_graph.trace_lineage', 'plantdb.get_tag_history', 'plantdb.get_asset_health'],
    agTools: ['plantdb.diagnose_asset', 'deepsense.anomaly_explain', 'plantdb.search_docs'],
    dec: 'Is the estimated cost above ₹50,000, or is the asset criticality A? Then it needs approval.',
    actTools: ['sap_pm.create_order', 'sap_mm.get_stock'], ntf: 'Shift in-charge and requester told, with the window and the spares status.',
    ver: 'After the job: the tag is back inside its limit for 24 h and no repeat alert.', lrn: 'Cause, fix and result saved to the asset history.',
    out: ['Root cause note with evidence', 'Work order draft', 'Message to the owner'] },
  hold: { level: 'approve', manualH: 3, med: [12, 40], policy: 'P-05', approver: 'QA in-charge',
    ctx: 'Finds the lots, batches or coils in scope through genealogy, and reads the process and lab data.', ctxTools: ['uns_graph.trace_lineage', 'plantdb.get_quality', 'plantdb.get_tag_history'],
    agTools: ['deepsense.anomaly_explain', 'plantdb.search_docs'],
    dec: 'Is product outside specification, or at risk of it? Then it is held.',
    actTools: ['sap_qm.create_quality_hold'], ntf: 'QA and production told, with the scope of the hold.',
    ver: 'Re-test result checked. Only the quality head releases the hold.', lrn: 'Cause and containment saved against the product and the equipment.',
    out: ['Impact assessment with the scope', 'Quality hold', 'Deviation or 8D draft'] },
  setpoint: { level: 'approve', manualH: 2, med: [25, 70], policy: 'P-02', approver: 'Process in-charge',
    ctx: 'Reads the tag, its limits, load and product, and the best past operation at the same conditions.', ctxTools: ['uns_graph.trace_lineage', 'plantdb.get_tag_history', 'plantdb.get_kpi_trend'],
    agTools: ['deepsense.anomaly_explain', 'plantdb.search_docs'],
    dec: 'Is the proposed value inside the approved operating window?',
    actTools: ['msg.send_message'], ntf: 'Control room told. The operator makes the change; agents never write to control.',
    ver: 'Gain measured for 72 h at the new value against the baseline.', lrn: 'Result added to the setpoint library for this load and product.',
    out: ['Setpoint proposal with expected gain', 'Change notice', 'Gain check after 72 h'] },
  pr: { level: 'approve', manualH: 3, med: [120, 480], policy: 'P-04', approver: 'Plant head',
    ctx: 'Reads the loss, the stock and the open orders, and collects quotes on file.', ctxTools: ['plantdb.get_oee_losses', 'sap_mm.get_stock', 'plantdb.get_kpi_trend'],
    agTools: ['plantdb.search_docs'],
    dec: 'Does the payback clear the plant limit? Quotes and payback are attached.',
    actTools: ['sap_mm.create_purchase_req'], ntf: 'Requester and stores told.',
    ver: 'Saving tracked against the business case after delivery.', lrn: 'Actual payback saved for the next case.',
    out: ['Business case with payback', 'Purchase requisition'] },
  notify: { level: 'notify', manualH: 0.75, med: [2, 6],
    ctx: 'Reads the live values, the last 24 h and what is linked to the object in the plant model.', ctxTools: ['uns_graph.trace_lineage', 'plantdb.get_tag_history'],
    agTools: ['plantdb.search_docs', 'plantdb.get_kpis'],
    ver: 'Acknowledged within 15 min, or escalated to the next level.', lrn: 'The useful / not useful rating tunes the trigger.',
    out: ['Alert with cause and action', 'Acknowledgement record'] },
  plan: { level: 'recommend', manualH: 3, med: [6, 15], approver: 'Requester',
    ctx: 'Collects the open items, plans and limits that the request touches.', ctxTools: ['uns_graph.trace_lineage', 'plantdb.list_messages', 'plantdb.get_production'],
    agTools: ['plantdb.get_asset_health', 'plantdb.search_docs'],
    actTools: ['msg.send_message'], ntf: 'Sent to the people named in the plan.',
    ver: 'Plan compared with what was done after the event.', lrn: 'Differences kept to improve the next plan.',
    out: ['Draft plan for review', 'Final plan and messages'] },
  report: { level: 'auto', manualH: 1.5, med: [2, 4],
    ctx: 'Reads production, KPIs, alerts and open actions for the period.', ctxTools: ['plantdb.get_kpis', 'plantdb.get_production', 'plantdb.list_messages'],
    agTools: ['plantdb.get_oee_losses', 'plantdb.get_energy'],
    actTools: [], ver: 'Numbers checked against the source totals before it is sent.', lrn: '',
    out: ['Artefact saved to the Artefactory'] },
  verify: { level: 'auto', manualH: 1.5, med: [4, 8],
    ctx: 'Waits for the hold time, then reads the tag and the KPI before and after.', ctxTools: ['plantdb.get_tag_history', 'plantdb.get_kpi_trend'],
    agTools: ['plantdb.get_kpis'],
    dec: 'Did the fix or the gain hold?',
    actTools: ['sap_pm.create_notification'], ntf: 'Owner told the result.',
    ver: '', lrn: 'Case, fix and result saved to the knowledge base and linked to the asset class.',
    out: ['Before and after comparison', 'Lesson learned'] },
};

/* ---------- plant-specific workflows ----------
   wf: how each existing demo.workflows entry is classified: [family, event id, flow, domain]
   x:  extra workflows written for the plant
   g:  text overrides for generic workflows; skip: generic keys to leave out */
const W = (f, n, o) => ({ f, n, ...o });
const IMD = 'Weather service (IMD)';
const PLANT = {
  auto: {
    wf: [['alert', 'e1', 'wo', 'maintenance'], ['vision', 'e2', 'hold', 'quality'], ['kpi', null, 'notify', 'production'], ['schedule', null, 'report', 'energy'], ['alert', 'e5', 'hold', 'quality'], ['alert', 'e6', 'hold', 'quality']],
    x: [
      W('copilot', 'Changeover (SMED) improvement case', { ask: 'Build the SMED case for changeovers on Sprocket Line 2', ag: 'Cost Conversion Agent', flow: 'pr', dom: 'production',
        p: 'Turns a changeover request into a loss study, a kit list and a costed purchase request.', c: ['Request in Copilot | mentions | changeover, SMED or setup time'],
        do: 'Splits the last 20 changeovers into internal and external steps, finds the 3 longest and sizes the saving in minutes and ₹.', act: 'Purchase requisition for the SMED kit, with quotes and payback.' }),
      W('business', 'Production order released → first-piece readiness', { src: 'mes', ag: 'Quality Agent', flow: 'notify', dom: 'quality',
        p: 'When a new part starts on a line, the first-piece check is ready before the first part is made.', c: ['Production order | status = | Released', 'Part number | ≠ | last part on the line'], lg: 'AND',
        do: 'Checks tool life, the last first-piece results and open deviations for the part and the line.', act: 'First-piece inspection form opened for the line leader, with the critical dimensions filled in.' }),
      W('vision', 'Kit packing camera: wrong sprocket in the kit → quarantine the bin', { src: 'vision', ag: 'Quality Agent', flow: 'hold', dom: 'quality', ev: 'e6',
        p: 'A look-alike part in the wrong bin is caught at the kit camera and traced to the pallet before more kits are packed.', c: ['Wrong kits | > | 2 per 1,000'], dur: '30 min',
        do: 'Counts teeth and reads the part mark in every kit, then finds the bin refill and pallet behind the wrong parts.', act: 'Bin and pallet quarantined; stores asked for a recount.' }),
      W('business', 'Lab case depth near the minimum → trace and hold the batches', { src: 'lims', ag: 'Quality Agent', flow: 'hold', dom: 'quality', ev: 'e5',
        p: 'A low case depth result is traced to its furnace batches and every part made from them before they ship.', c: ['Effective case depth | < | 0.55 mm'],
        do: 'Traces the batches through MES genealogy, checks carbon potential, probe calibration and temperatures, and lists the stock to hold.', act: 'Batches and kits blocked in SAP; furnace probe calibration order.' }),
      W('business', 'Customer complaint → trace and containment', { rate: 4, src: 'erp', ag: 'Quality Agent', flow: 'hold', dom: 'quality',
        p: 'A customer complaint is traced to machine, shift and heat-treatment batch, and suspect stock is held.', c: ['SAP QM notification | type = | Customer complaint (Q1)'],
        do: 'Traces the lot through MES genealogy to machine, shift and furnace batch, and lists the suspect stock in the plant and in transit.', act: 'Quality hold on the suspect lots and an 8D draft.' }),
      W('kpi', 'Compressed air specific power drift', { ag: 'Energy Agent', flow: 'setpoint', dom: 'energy', asset: 'AC-01',
        p: 'Finds why compressed air costs more per m³ and proposes the pressure band and leak jobs.', c: ['Compressed air specific power | > | 6.8 kW/m³/min', 'Night leak load | > | 22 %'], lg: 'OR', dur: '3 days',
        do: 'Separates leak load, pressure band and compressor sequencing, and costs each one.', act: 'Pressure band change notice for AC-01 and AC-02, and a leak survey job.' }),
      W('external', 'Grid outage notice → load and DG plan', { sys: 'TANGEDCO outage notice', ag: 'Energy Agent', ag2: 'Maintenance Planner', flow: 'plan', dom: 'energy',
        p: 'A planned outage becomes a load plan and a maintenance window instead of a lost shift.', c: ['Planned outage or load-shedding notice | received for | the Hosur feeder'],
        do: 'Reads the outage window and ranks the loads: furnaces on DG first, compressors staggered.', do2: 'Moves planned jobs into the outage window.', act: 'Outage plan to the shift in-charges; DG readiness checklist opened.' }),
    ],
  },
  cement: {
    wf: [['alert', 'c1', 'notify', 'production'], ['business', 'c4', 'setpoint', 'quality'], ['alert', 'c6', 'notify', 'safety'], ['vision', 'c5', 'wo', 'maintenance'], ['kpi', 'c8', 'setpoint', 'energy'], ['kpi', 'c9', 'wo', 'maintenance']],
    x: [
      W('kpi', 'Clinker window off band → C₃S root cause every 15 min', { ag: 'Quality Agent', flow: 'notify', dom: 'quality', ev: 'c4',
        p: 'Each 15-minute window is classed good, over-burnt, under-burnt, over-limed or under-limed, so the CCR acts before the lab result.', c: ['Predicted C₃S | outside | 41.5–45.5 %', 'Predicted free lime | > | 1.4 %'], lg: 'OR', dur: '30 min',
        do: 'Ranks the drivers of the window (LSF, fuel ash, AFR rate, BZT, feed rate) and picks the correction.', act: 'Cause and correction to the CCR and the shift chemist.' }),
      W('alert', 'Cyclone jam risk above 50 % → feed, O₂ and air cannons', { src: 'dcs', ag: 'Process Agent', flow: 'notify', dom: 'production', ev: 'c1',
        p: 'A cyclone jam is caught hours before it forms, with the time to jam and the cause, while the CCR can clear it without a kiln stop.', c: ['Jam risk of a stage | > | 50 % (warning)', 'Hot meal chlorine | > | 1.3 %'], lg: 'OR', dur: '10 min',
        do: 'Scores every stage of both strings each minute, estimates the time to jam and names the main cause.', act: 'Feed cut, kiln-inlet O₂ and air cannon cycle to the CCR.' }),
      W('kpi', 'SHC above the golden band → kiln setpoint steps', { ag: 'Energy Agent', flow: 'setpoint', dom: 'energy', ev: 'c8',
        p: 'Keeps the kiln in the golden band of its feed band for SHC, TSR and C₃S, with each loss in kcal/kg tied to an operator action.', c: ['SHC, 15 min average | > | golden + 8 kcal/kg', 'TSR | < | golden − 0.5 points'], lg: 'OR', dur: '30 min',
        do: 'Runs the heat balance against the golden runs, ranks the drivers and searches setpoints inside the envelope.', act: 'Setpoint steps for approval (cooler, kiln speed, AFR); APC mode writes them inside clamps.' }),
      W('alert', 'AFR dosing jumps → calibrate and steady the feed', { src: 'plc', ag: 'Process Agent', flow: 'wo', dom: 'energy', ev: 'c11',
        p: 'AFR jumps swing TSR and burn the kiln unevenly; the agent catches them in the hour they start.', c: ['AFR feed change | > | 5 t/h in 5 min', 'Jumps in 1 h | ≥ | 3'], lg: 'AND',
        do: 'Checks the dosing feeder, the weigh belt and the AFR moisture and ash from the soft sensor.', act: 'Calibration job for the AFR feeder and a steady-feed setpoint.' }),
      W('alert', 'Ring risk rising → flame and inlet O₂ plan', { src: 'dcs', ag: 'Process Agent', flow: 'notify', dom: 'production', ev: 'c10',
        p: 'A ring is flagged from the shell scan, the drive current and the inlet draft before it forces a stop.', c: ['Ring risk | > | 40 %', 'Cold band on the shell | for | 24 h'], lg: 'AND',
        do: 'Matches the pattern with the rings in this kiln’s history and estimates the days to a forced stop.', act: 'Flame and kiln-inlet O₂ plan to the process head.' }),
      W('vision', 'Belt camera: splice joint opening → repair work order', { src: 'vision', ag: 'Vision Agent', flow: 'wo', dom: 'maintenance', ev: 'c13',
        p: 'A failing splice joint is repaired in a planned stop, not after it tears the belt.', c: ['Splice joint score | > | 50 %'], dur: '1 day',
        do: 'Tracks each joint on every pass and measures cover wear and sway against the last 30 days.', act: 'SAP PM notification with the snapshot and the belt position.' }),
      W('vision', 'CCTV: PPE miss or zone entry → safety alert', { src: 'vision', ag: 'Vision Agent', flow: 'notify', dom: 'safety',
        p: 'The existing CCTV checks PPE, restricted zones and unsafe acts around the kiln and the conveyors.', c: ['Person in a restricted zone | for | 10 s', 'PPE missing | at | kiln, belts or loading'], lg: 'OR',
        do: 'Confirms the detection on two frames and finds the area owner and the permit.', act: 'Alert to the area in-charge with the snapshot.' }),
      W('kpi', 'WHRS below possible → soot blow and setpoints', { ag: 'Energy Agent', flow: 'setpoint', dom: 'energy', ev: 'c12',
        p: 'WHRS runs at the power the kiln and cooler conditions allow.', c: ['WHRS power | < | possible − 0.5 MW'], dur: '2 h',
        do: 'Predicts the power possible now and splits the gap into boiler fouling, gas temperature and steam setpoints.', act: 'Soot blow and setpoint advice to the WHRS operator.' }),
      W('external', 'Tariff and solar forecast → power mix for each time slot', { sys: IMD, ag: 'Energy Agent', flow: 'plan', dom: 'energy',
        p: 'Chooses grid, solar, WHRS, BESS or captive power for each time slot at the least cost.', c: ['Solar forecast, next day | published', 'Grid ToD tariff | changed or | daily'], lg: 'OR',
        do: 'Forecasts demand and solar, then plans BESS charge and discharge, mill restarts and the CPP load.', act: 'Power plan for tomorrow to the energy manager for approval.' }),
    ],
  },

  steel: {
    wf: [['alert', 's2', 'notify', 'quality'], ['alert', 's1', 'wo', 'maintenance'], ['alert', 's6', 'wo', 'maintenance'], ['alert', 's7', 'setpoint', 'energy']],
    x: [
      W('business', 'Heat chemistry off grade → trim or divert', { src: 'lims', ag: 'Quality Agent', flow: 'hold', dom: 'quality',
        p: 'A spectro result outside the grade window gets a trim addition or a grade diversion while the heat is still in the ladle.', c: ['Spectro result | outside | grade window (C, Mn, S, P)', 'Heat status | = | In ladle'], lg: 'AND',
        do: 'Compares the heat with every open order grade and computes the trim addition or the best diversion.', act: 'Trim advice to the LRF pulpit, or a grade change in the casting plan.' }),
      W('business', 'Rolling campaign change → roll and pass readiness', { src: 'erp', ag: 'Yield Agent', flow: 'notify', dom: 'production',
        p: 'A section change in the order book prepares rolls, guides and pass schedule ahead of the change.', c: ['Production order | section change within | 8 h'],
        do: 'Checks roll stock, pass schedule, guide settings and the last cobble history for the new section.', act: 'Changeover checklist to the mill crew.' }),
      W('vision', 'Ladle shell IR: hot band at the slag line → take the ladle out', { src: 'vision', ag: 'Asset Health Agent', flow: 'wo', dom: 'maintenance', ev: 's6',
        p: 'A ladle with a thinning lining is taken out of the fleet before it breaks out.', c: ['Ladle shell | > | 350 °C', 'Rise over 10 heats | > | 40 °C'], lg: 'OR',
        do: 'Reads the IR scan at every pass, tracks each ladle by heat, and compares the hot band with the lining history.', act: 'Ladle out of the fleet after this heat; repair order and the standby ladle called in.' }),
      W('vision', 'Scrap bucket camera: light mix → crane loading pattern', { src: 'vision', ag: 'Energy Agent', flow: 'setpoint', dom: 'energy', ev: 's7',
        p: 'The scrap mix is graded in every bucket, so the EAF gets a charge that melts on two buckets.', c: ['Heavy melting scrap | < | 38 % of the charge'], dur: '6 heats',
        do: 'Grades every bucket by scrap class and density, and drafts the crane loading pattern by bay.', act: 'Loading pattern to the yard supervisor for approval.' }),
      W('vision', 'Billet surface defect → trace to strand', { sys: 'Billet inspection bed (QC entry)', ag: 'Quality Agent', flow: 'hold', dom: 'quality',
        p: 'Cracks or pinholes found at inspection are traced back to the strand and the mould condition.', c: ['Longitudinal crack or pinhole | found on | 3 billets of one heat'],
        do: 'Traces the billets to strand, mould and casting speed, and checks mould level and powder.', act: 'Billets held for grinding; advice to the caster pulpit.' }),
      W('kpi', 'Tap-to-tap time drift → delay analysis', { ag: 'Yield Agent', flow: 'notify', dom: 'production',
        p: 'Names the delay behind a slow run of heats.', c: ['Tap-to-tap time | > | 54 min'], dur: '6 heats in a row',
        do: 'Splits each heat into charging, melting, refining and tapping, and finds the step that is late.', act: 'Delay brief to the melt shop in-charge.' }),
      W('external', 'Peak-hour restriction or tariff change → melting schedule', { rate: 2, sys: 'DISCOM notice and tariff order', ag: 'Energy Agent', flow: 'plan', dom: 'energy',
        p: 'Keeps furnace peaks out of restricted or costly hours.', c: ['Peak-hour restriction notice | received from | the DISCOM', 'Time-of-day tariff | changes from | next month'], lg: 'OR',
        do: 'Rebuilds the heat schedule to keep EAF and induction furnace peaks out of the restricted hours.', act: 'Revised melting schedule to the melt shop.' }),
    ],
  },
  'pharma-api': {
    wf: [['alert', 'p1', 'setpoint', 'production'], ['business', null, 'hold', 'quality'], ['alert', 'p2', 'wo', 'maintenance'], ['alert', 'p6', 'setpoint', 'quality'], ['alert', 'p7', 'wo', 'maintenance']],
    x: [
      W('vision', 'Gas camera and LEL detectors: vapour at a pump seal → change over and repair', { src: 'vision', ag: 'Asset Health Agent', flow: 'wo', dom: 'safety', ev: 'p7',
        p: 'A leaking solvent pump seal is found by the detectors and confirmed on the gas camera before the area trips.', c: ['LEL beside a pump | > | 15 %', 'Seal pot level | falling'], lg: 'AND', dur: '30 min',
        do: 'Joins the detector readings with the seal pot, pump temperature and the gas camera images to find the leaking pump.', act: 'Change over to the standby pump; seal change under permit.' }),
      W('alert', 'PAT impurity rising during the hold → quench on the end point', { src: 'pat', ag: 'Process Agent', flow: 'setpoint', dom: 'quality', ev: 'p6',
        p: 'A batch is quenched on the Raman end point before the impurity grows past its limit.', c: ['Conversion | flat for | 30 min', 'Impurity | > | 0.10 %'], lg: 'AND',
        do: 'Compares the batch with the golden band, predicts when the impurity reaches the limit and prepares the comparability data for QA.', act: 'Quench request to the shift chemist with QA approval.' }),
      W('business', 'LIMS in-process result out of spec → impact and hold', { src: 'lims', ag: 'Quality & Compliance Agent', flow: 'hold', dom: 'quality',
        p: 'An out-of-spec IPC result gets an impact assessment and a hold before the next stage starts.', c: ['IPC result | outside | specification', 'Batch status | = | In process'], lg: 'AND',
        do: 'Checks the result against the batch trend, the reactor profile and the last 20 batches, and lists what else the batch touched.', act: 'QA hold in SAP QM and an OOS investigation draft.' }),
      W('business', 'Campaign changeover order → cleaning verification', { src: 'mes', ag: 'Quality & Compliance Agent', flow: 'notify', dom: 'quality',
        p: 'A product change on a train opens the right cleaning scope and limits.', c: ['Process order | product ≠ | previous product on the train'],
        do: 'Builds the cleaning scope from the equipment train and checks the last swab results and hold times.', act: 'Cleaning verification log opened, with limits filled in.' }),
      W('vision', 'Calibration found out of tolerance → batch impact', { rate: 3, sys: 'Calibration record (SAP PM)', ag: 'Quality & Compliance Agent', flow: 'hold', dom: 'quality',
        p: 'A failed calibration is checked against every batch made since the last good one.', c: ['Calibration result | = | As-found out of tolerance', 'Instrument class | = | GMP critical'], lg: 'AND',
        do: 'Lists every batch made since the last good calibration and checks whether the error could move a critical parameter out of range.', act: 'Deviation draft with the affected batches.' }),
      W('kpi', 'Batch cycle time forecast above plan', { ag: 'Yield & Cost Agent', flow: 'notify', dom: 'production',
        p: 'Flags a late batch while there is still time to recover.', c: ['Forecast cycle time of the running batch | > | 58 h'], dur: '30 min',
        do: 'Finds the phase that is late against the best batches and what is holding it.', act: 'Brief to the production in-charge with the recoverable hours.' }),
      W('external', 'Heat-wave forecast → chiller and brine plan', { sys: IMD, ag: 'Energy & Utilities Agent', flow: 'plan', dom: 'energy',
        p: 'Protects exothermic stages when cooling margin will be short.', c: ['Forecast wet-bulb temperature | > | 27 °C for 3 days'],
        do: 'Estimates chiller COP and brine margin for the exothermic stages in the plan.', act: 'Utility plan and batch sequence advice to production.' }),
    ],
  },
  'pharma-formulation': {
    wf: [['alert', 'p1', 'hold', 'quality'], ['alert', 'p3', 'hold', 'quality'], ['alert', 'p4', 'wo', 'maintenance'], ['alert', 'p6', 'wo', 'production'], ['business', null, 'hold', 'quality']],
    x: [
      W('kpi', 'Pack line OEE below 60 % for an hour → loss breakdown and fix', { ag: 'Packaging OEE Agent', flow: 'wo', dom: 'production', ev: 'p6',
        p: 'A falling pack line is split into availability, speed and quality losses and the worst machine is fixed first.', c: ['Pack line OEE | < | 60 %'], dur: '1 h',
        do: 'Splits OEE by machine and stop reason, and checks material lots and change parts.', act: 'Fix list for the line fitter and the shift report.' }),
      W('vision', 'Blister camera rejects rising → cause and containment', { src: 'vision', ag: 'Packaging OEE Agent', flow: 'wo', dom: 'quality', asset: 'BL-01',
        p: 'Repeated camera rejects are grouped by pocket and feeder channel to find the cause.', c: ['Camera reject rate on a blister line | > | 1.5 %', 'Same pocket position | repeats | 5 times'], lg: 'OR', dur: '10 min',
        do: 'Groups rejects by pocket, defect class (missing, broken, colour) and feeder channel, and checks forming and sealing temperatures.', act: 'Work order draft for the feeder channel; stop request to the packing supervisor.' }),
      W('business', 'Dispensing complete → room and line readiness', { src: 'mes', ag: 'Process Agent', flow: 'notify', dom: 'production',
        p: 'The next stage starts with room conditions and line clearance already checked.', c: ['Process order | dispensing = | Complete', 'Room DP and RH | inside | limits'], lg: 'AND',
        do: 'Checks room pressure, humidity, equipment status and cleaning validity for the next stage.', act: 'Line clearance checklist opened for IPQA.' }),
      W('business', 'Release or stability result out of spec → batch impact', { src: 'lims', ag: 'Quality & Compliance Agent', flow: 'hold', dom: 'quality',
        p: 'An OOS result starts the investigation with the batch record and process data attached.', c: ['LIMS result | outside | specification', 'Test type | = | Release or stability'], lg: 'AND',
        do: 'Reads the eBMR, IPC trend and equipment data of the batch and lists sister batches from the same granulation lot.', act: 'QA hold and OOS investigation draft.' }),
      W('kpi', 'Packaging OEE drift → loss tree', { ag: 'Packaging OEE Agent', flow: 'notify', dom: 'production',
        p: 'Names the losses behind a weak run of shifts on the blister lines.', c: ['Packaging OEE | < | 58 %'], dur: '3 shifts',
        do: 'Builds the loss tree by line: micro-stops, changeover, speed loss and rejects, with minutes and ₹.', act: 'Loss brief to the packaging head.' }),
      W('external', 'Monsoon humidity forecast → AHU and dehumidifier plan', { sys: IMD, ag: 'Energy & HVAC Agent', flow: 'plan', dom: 'energy',
        p: 'Keeps compression and coating suites inside RH limits through humid days.', c: ['Forecast dew point | > | 24 °C for 48 h'],
        do: 'Checks the RH margin of the compression and coating suites against the forecast.', act: 'AHU and dehumidifier plan to engineering; hygroscopic products flagged to planning.' }),
    ],
  },
  solar: {
    own: { maintenance: 'Head of O&M', production: 'Asset manager', energy: 'Scheduling desk lead' },
    wf: [['alert', 's1', 'wo', 'maintenance'], ['alert', 's2', 'pr', 'quality'], ['kpi', null, 'notify', 'energy'], ['alert', 's3', 'notify', 'maintenance']],
    g: { shutdown: { n: 'Low-irradiance window job list', ask: 'Prepare the job list for the next cloudy window at Bhadla' } },
    x: [
      W('vision', 'Drone thermography hot spots → string work orders', { src: 'drone', ag: 'Asset Health Agent', ag2: 'O&M Planner', flow: 'wo', dom: 'maintenance',
        p: 'Each thermal finding becomes a located job with its energy loss.', c: ['Module hot spot ΔT | > | 20 °C', 'Bypass diode or string fault | found by | the thermography model'], lg: 'OR',
        do: 'Maps each finding to its string and inverter, checks the string current loss and groups findings by row.', do2: 'Fits the jobs to crews and low-irradiance hours.', act: 'Work orders by block with module positions.' }),
      W('business', 'Joint meter reading posted → generation reconciliation', { rate: 3, src: 'erp', ag: 'Performance Agent', flow: 'report', dom: 'reporting', art: ['xlsx', 'energy'],
        p: 'The monthly invoice is checked against meters and SCADA before it goes out.', c: ['Joint meter reading | posted for | the month'],
        do: 'Reconciles ABT meter energy with SCADA and the invoice, and explains each gap above 0.2 %.', act: 'Reconciliation sheet to finance.' }),
      W('kpi', 'Inverter underperforming its peers', { ag: 'Performance Agent', flow: 'notify', dom: 'production',
        p: 'Finds the inverter that is quietly losing energy against its neighbours.', c: ['Specific yield against block median | < | 97 %'], dur: '3 days',
        do: 'Separates soiling, shading, clipping, string outages and MPPT faults using peer inverters.', act: 'Finding to the site in-charge; work order draft if a fault is found.' }),
      W('external', 'Dust storm or cloud forecast → schedule revision', { src: 'forecast', ag: 'Forecast & Grid Agent', ag2: 'Soiling & Cleaning Agent', flow: 'notify', dom: 'energy',
        p: 'Revises the schedule before the deviation charge, and moves cleaning to follow the storm.', c: ['Forecast GHI change against day-ahead | > | 20 %', 'Dust storm warning | issued by | IMD'], lg: 'OR',
        do: 'Revises the 15-minute schedule for the affected blocks.', do2: 'Moves the cleaning roster to follow the storm.', act: 'Revision to SLDC and a new cleaning roster.' }),
      W('external', 'SLDC curtailment instruction → inverter-wise cap', { rate: 14, sys: 'SLDC message', ag: 'Forecast & Grid Agent', flow: 'notify', dom: 'energy',
        p: 'Spreads a curtailment across inverters to lose the least energy, and records it for the claim.', c: ['Backing-down instruction | received for | a pooling substation'],
        do: 'Spreads the cap across inverters to lose the least energy and logs the lost MWh.', act: 'Cap plan to the PPC operator; deemed-generation record.' }),
    ],
  },
  wind: {
    own: { maintenance: 'Head of O&M', production: 'Asset manager', energy: 'Grid and commercial lead' },
    wf: [['alert', 'w1', 'wo', 'maintenance'], ['kpi', 'w2', 'setpoint', 'quality'], ['external', null, 'notify', 'energy'], ['alert', 'w3', 'notify', 'production']],
    g: { shutdown: { n: 'Low-wind window job list', ask: 'Prepare the job list for the next low-wind window at Jaisalmer' } },
    x: [
      W('vision', 'Blade inspection damage → repair plan', { sys: 'Blade inspection (drone images)', ag: 'Power Curve Agent', ag2: 'O&M Planner', flow: 'wo', dom: 'maintenance',
        p: 'Blade damage is ranked by energy loss, not only by category.', c: ['Blade damage category | ≥ | 3', 'Leading-edge erosion | > | 5 % of chord'], lg: 'OR',
        do: 'Sizes the energy loss from the damage against the power curve and ranks the turbines.', do2: 'Fits the repairs to rope-access crews and low-wind days.', act: 'Repair work orders by turbine in the next low-wind window.' }),
      W('business', 'Oil analysis report posted → gearbox watch list', { src: 'cmms', ag: 'Drivetrain Health Agent', flow: 'wo', dom: 'maintenance',
        p: 'A lab report is joined with temperature and vibration trends for the same turbine.', c: ['Oil lab report | Fe or Cu above | alert level'],
        do: 'Joins the particle count with HSS temperature and vibration trends for the same turbine.', act: 'Turbine added to the watch list; borescope job drafted.' }),
      W('kpi', 'Availability below contract → claim pack', { rate: 1, ag: 'Performance Agent', flow: 'report', dom: 'production', art: ['xlsx', 'assets'],
        p: 'Builds the evidence for a liquidated-damages claim while the month is still open.', c: ['Turbine availability, month to date | < | 97 %', 'OEM-attributable hours | > | 12 h'], lg: 'AND',
        do: 'Splits downtime by cause code and by OEM or owner responsibility.', act: 'Claim pack to the commercial team.' }),
      W('external', 'Low-wind window forecast → maintenance scheduling', { src: 'forecast', ag: 'O&M Planner', flow: 'plan', dom: 'maintenance',
        p: 'Open up-tower jobs are fitted to the hours when stopping a turbine costs least.', c: ['Forecast wind speed | < | 4 m/s for 6 h', 'Open up-tower jobs | ≥ | 1'], lg: 'AND',
        do: 'Fits open jobs, crews and cranes into the window, and costs the energy saved against a windy day.', act: 'Crew plan and climb permits drafted.' }),
    ],
  },
  pipes: {
    wf: [['alert', null, 'notify', 'production'], ['alert', 'pp3', 'setpoint', 'quality'], ['alert', 'pp2', 'wo', 'maintenance'], ['kpi', 'pp5', 'wo', 'maintenance']],
    x: [
      W('vision', 'Wall thickness gauge: thin spot → die centring', { src: 'gauge', ag: 'Pipe Quality Agent', flow: 'hold', dom: 'quality',
        p: 'A thin wall at the gauge gets a die correction and a check on the pipes already made.', c: ['Minimum wall | < | 3.6 mm', 'Eccentricity | > | 8 %'], lg: 'OR', dur: '5 min',
        do: 'Reads the 8-point wall profile, finds the thin side and computes the die bolt correction.', act: 'Die centring instruction to the operator; pipes since the drift marked for check.' }),
      W('business', 'Production order start → start-up recipe', { src: 'erp', ag: 'Extrusion Process Agent', flow: 'notify', dom: 'production',
        p: 'A size change starts from the best past run, not from memory.', c: ['Production order | status = | Released', 'Size or pressure class | ≠ | running size'], lg: 'AND',
        do: 'Pulls the best past run for this size and compound: barrel temperatures, line speed and vacuum.', act: 'Start-up checklist opened with the reference settings.' }),
      W('kpi', 'Material give-away above limit → haul-off steps', { ag: 'Pipe Quality Agent', flow: 'setpoint', dom: 'production',
        p: 'Turns resin given away above nominal weight into safe haul-off speed steps.', c: ['Material give-away | > | 2.2 %'], dur: '3 days',
        do: 'Ranks lines by kg given away and proposes haul-off speed steps that keep the minimum wall.', act: 'Haul-off change notices by line.' }),
      W('external', 'PVC resin price change → loss priorities', { rate: 2, sys: 'Supplier price circular', ag: 'OEE & Loss Agent', flow: 'plan', dom: 'production',
        p: 'When resin price moves, give-away and scrap are re-priced and the action list re-ranked.', c: ['PVC resin price | changes by more than | ₹2 per kg'],
        do: 'Re-prices give-away and scrap by line and re-ranks the open improvement actions.', act: 'Priority list to the plant head.' }),
    ],
  },
  biscuits: {
    wf: [['alert', null, 'notify', 'production'], ['alert', 'bk2', 'setpoint', 'quality'], ['alert', 'bk1', 'wo', 'maintenance'], ['kpi', 'bk4', 'wo', 'maintenance'], ['alert', 'bk5', 'wo', 'production']],
    x: [
      W('vision', 'Oven-exit vision: pale bake → band speed', { src: 'vision', ag: 'Baking Process Agent', flow: 'hold', dom: 'quality',
        p: 'A pale or wet bake gets a band speed correction and a check on what was already baked.', c: ['Bake colour L* | > | 66', 'Moisture | > | 2.8 %'], lg: 'OR', dur: '10 min',
        do: 'Reads colour and moisture per lane, finds the zone that lost heat and computes the band speed step.', act: 'Band speed instruction to the oven operator; product since the drift put on QC hold.' }),
      W('business', 'Process order to non-allergen SKU → clean-down checklist', { src: 'erp', ag: 'Biscuit Quality Agent', flow: 'notify', dom: 'quality',
        p: 'An allergen changeover cannot start without the clean-down and swab.', c: ['Process order | status = | Released', 'Allergen family | changes to | none'], lg: 'AND',
        do: 'Opens the clean-down checklist for the line and blocks release in SAP until the swab is negative.', act: 'Checklist opened; QA notified.' }),
      W('kpi', 'Packing line OEE below 62 % for an hour → loss breakdown and fix', { ag: 'Packing & Give-away Agent', flow: 'wo', dom: 'production', ev: 'bk5',
        p: 'A packing line that falls below its OEE floor gets its losses split into availability, speed and quality, with the cause behind the biggest one.', c: ['Packing line OEE | < | 62 %', 'Micro-stops | > | 8 an hour'], lg: 'OR', dur: '1 h',
        do: 'Splits the lost minutes by stop code, ties micro-stops to film reels, splices and infeed jams, and costs the packs lost.', act: 'Work order for the cause and a film or setting change for the shift lead.' }),
      W('kpi', 'Pack weight give-away above limit → moulder steps', { ag: 'Packing & Give-away Agent', flow: 'setpoint', dom: 'production',
        p: 'Turns biscuit given away above declared weight into safe moulder or cutter steps.', c: ['Pack weight give-away | > | 5 %'], dur: '1 day',
        do: 'Ranks lines by kg given away and proposes moulder roll or checkweigher settings that stay legal.', act: 'Setting change notices by line.' }),
      W('external', 'Wheat flour and palm oil price change → loss priorities', { rate: 2, sys: 'Supplier price circular', ag: 'Packing & Give-away Agent', flow: 'plan', dom: 'production',
        p: 'When flour or fat prices move, give-away and waste are re-priced and the action list re-ranked.', c: ['Flour or palm oil price | changes by more than | ₹2 per kg'],
        do: 'Re-prices give-away and waste by line and re-ranks the open improvement actions.', act: 'Priority list to the plant head.' }),
    ],
  },
  oee: {
    own: { production: 'Plant head', maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Utilities manager' },
    wf: [['alert', 'oe1', 'setpoint', 'production'], ['alert', 'oe2', 'notify', 'production'], ['alert', 'oe3', 'wo', 'maintenance'], ['alert', 'oe5', 'wo', 'maintenance'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'production']],
    x: [
      W('vision', 'Fill level camera: under-fill trend → filler valve check', { src: 'vision', ag: 'Quality & Vision Agent', flow: 'wo', dom: 'quality',
        p: 'Under-filled bottles are traced to the filling valve that made them before the lot is shipped.', c: ['Under-fill rejects | > | 1,200 ppm'], dur: '15 min',
        do: 'Maps each rejected bottle to its filling valve from the carousel position and ranks the valves.', act: 'Valve calibration job for the next stop; suspect pallets held.' }),
      W('vision', 'Closure camera: short shots on one cavity group → heater check', { src: 'vision', ag: 'Quality & Vision Agent', ag2: 'Maintenance Agent', flow: 'wo', dom: 'quality', ev: 'oe3',
        p: 'A cavity pattern in the rejects is joined with barrel and mould temperatures to find the machine cause.', c: ['Short shots | > | 3 % of shots', 'Rejects on | the same cavities | for 3 shots in a row'], lg: 'AND', dur: '10 min',
        do: 'Finds the cavities, checks zone temperatures and heater currents and the check ring wear.', do2: 'Raises the heater band job with the spare.', act: 'Work order with the spare; lot held for sorting.' }),
      W('vision', 'Palletiser zone camera: person inside the robot cell', { src: 'vision', ag: 'Quality & Vision Agent', flow: 'notify', dom: 'safety',
        p: 'A person seen inside the fenced robot cell stops the palletiser before the robot moves.', c: ['Person in robot zone | confidence > | 0.9'], dur: 'instant',
        do: 'Checks the cell door interlock and the robot state.', act: 'Safe stop to the robot PLC and an alert to the line supervisor with the snapshot.' }),
      W('kpi', 'Line OEE below band for one hour → loss card', { ag: 'OEE & Losses Agent', flow: 'notify', dom: 'production',
        p: 'A line that falls below its OEE band gets the cause and the action within the hour, not at the month review.', c: ['Line OEE | < | 70 %'], dur: '1 h',
        do: 'Splits the hour into availability, performance and quality losses and finds the top one.', act: 'Loss card to the line manager with the cause and the drafted action.' }),
      W('kpi', 'Changeover longer than standard → SMED review', { ag: 'Changeover Agent', flow: 'plan', dom: 'production',
        p: 'Every changeover that overruns its standard is compared step by step with the best one of the same SKU pair.', c: ['Changeover time | > | standard + 20 %'],
        do: 'Compares the checklist time stamps with the best changeover and finds the steps that lost time.', act: 'SMED note to the line manager; the checklist updated after approval.' }),
      W('kpi', 'Energy per unit above target for a week → idle energy hunt', { ag: 'Energy per Unit Agent', flow: 'notify', dom: 'energy',
        p: 'Machines left hot or running while stopped are found from states and power together.', c: ['kWh per 1,000 units | > | 290'], dur: '7 days',
        do: 'Joins machine states with sub-meter power to find idle energy by machine and shift.', act: 'Stand-by settings and an idle energy report to utilities.' }),
      W('business', 'Production order released in SAP → line set-up', { src: 'erp', ag: 'Changeover Agent', flow: 'plan', dom: 'production',
        p: 'A new order brings its ideal cycle time, settings and changeover checklist to the line before it starts.', c: ['Production order | released for | a new SKU on the line'],
        do: 'Loads the SKU ideal rate into OEE, picks the best-known settings and opens the changeover checklist.', act: 'Checklist on the line tablet; OEE target set for the order.' }),
      W('business', 'Breakdown over 10 minutes → CMMS work order with escalation', { src: 'cmms', ag: 'Maintenance Agent', flow: 'wo', dom: 'maintenance',
        p: 'A long stop with a machine fault code becomes a work order at once, with escalation if it is not answered.', c: ['Stop with fault code | longer than | 10 min'],
        do: 'Reads the fault code and the machine history and suggests the spare and the technician.', act: 'Work order in the CMMS; escalation at 30 and 60 minutes.' }),
      W('external', 'Customer schedule change → shift plan and OEE target', { rate: 2, sys: 'Customer EDI schedule', ag: 'Shift Performance Agent', flow: 'plan', dom: 'production',
        p: 'When a customer pulls an order forward, the plan and the hourly targets on the andon change with it.', c: ['Customer schedule | changes by more than | 10 % for the week'],
        do: 'Re-plans the lines for the new quantities and finds the OEE each line needs to make it.', act: 'Revised shift plan and andon targets to the line managers.' }),
    ],
  },
  copper: {
    own: { production: 'Refinery head', maintenance: 'Maintenance head', quality: 'QA head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'cu1', 'wo', 'production'], ['alert', 'cu2', 'notify', 'quality'], ['alert', 'cu3', 'setpoint', 'production'], ['alert', 'cu4', 'wo', 'maintenance'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Crane thermal pass: hot contact above 75 °C → short removal', { src: 'thermal', ag: 'Cell House Thermal Agent', flow: 'wo', dom: 'production', ev: 'cu1',
        p: 'Every short is found on the crane pass and removed on the same shift, before it burns the cathode and wastes current.', c: ['Contact bar temperature | > | 75 °C', 'Cell voltage | < | 0.22 V'], lg: 'OR', dur: 'each pass',
        do: 'Numbers each hot contact by cell and cathode, confirms with cell voltage and the pass before, and groups them for the round.', act: 'Short list on the round tablet; removal checked on the next pass.' }),
      W('vision', 'Shorts rising in one section → additive and anode check', { src: 'thermal', ag: 'Cell House Thermal Agent', ag2: 'Anode Quality Agent', flow: 'notify', dom: 'quality',
        p: 'A section with more shorts than the others gets its cause found: additives, anodes or electrode spacing.', c: ['Shorts in a section | > | 2 × plant average'], dur: '1 shift',
        do: 'Compares header additive dosing, anode loads and cathode camera nodules for that section.', do2: 'Checks the anode charges loaded into the section.', act: 'Cause and correction to the cell house manager.' }),
      W('vision', 'Converter shell scan above 340 °C → gunning and reline plan', { src: 'vision', ag: 'Furnace Integrity Agent', flow: 'wo', dom: 'maintenance', ev: 'cu4',
        p: 'Thin refractory is found from the shell scan and fixed before the shell alarm stops the converter.', c: ['Shell hottest point | > | 340 °C'],
        do: 'Tracks the hot band against cycles since reline and estimates the date of the 380 °C stop.', act: 'Gunning job, blowing reduction and reline date to the smelter head.' }),
      W('vision', 'Cathode camera: nodules above 3 % → grade hold', { src: 'vision', ag: 'Cell House Thermal Agent', flow: 'notify', dom: 'quality',
        p: 'Cathodes with nodules are held before dispatch and traced to the section that grew them.', c: ['Cathodes with nodules | > | 3 % of a crop'],
        do: 'Maps the cathodes to their cells and sections.', act: 'Hold on the crop and a note to QA and the cell house.' }),
      W('kpi', 'Current efficiency below 95 % in a section → loss card', { ag: 'Cell House Thermal Agent', flow: 'notify', dom: 'energy',
        p: 'A section losing current efficiency is shown in tonnes and rupees with its cause.', c: ['Section current efficiency | < | 95 %'], dur: '24 h',
        do: 'Splits the loss into shorts, leakage and stray current from the cell voltages.', act: 'Loss card to the refinery head.' }),
      W('kpi', 'Stack SO₂ above 600 mg/Nm³ → bed and blowing correction', { ag: 'Acid Plant & Emissions Agent', flow: 'setpoint', dom: 'safety', ev: 'cu3',
        p: 'Stack emissions are brought down before they come near the consent limit.', c: ['Stack SO₂ | > | 600 mg/Nm³'], dur: '1 h',
        do: 'Finds the bed running cold or the gas strength swing behind it.', act: 'Bed set point and converter blowing schedule to the acid plant engineer.' }),
      W('business', 'Concentrate lot assay posted → furnace blend plan', { src: 'lims', ag: 'Smelter Process Agent', flow: 'plan', dom: 'production',
        p: 'The furnace is set for the next blend before it reaches the burner.', c: ['Concentrate assay | posted for | a new lot'],
        do: 'Predicts matte grade, slag copper and oxygen need for the new blend.', act: 'Oxygen and flux set points to the smelter shift.' }),
      W('business', 'LME copper price change → shorts and downgrade value re-priced', { src: 'erp', ag: 'Cell House Thermal Agent', flow: 'report', dom: 'production',
        p: 'The value of every short and downgrade follows the copper price.', c: ['LME copper | changes by more than | 3 %'],
        do: 'Re-prices copper lost to shorts and downgrades and re-ranks the open actions.', act: 'Updated loss list to the refinery head.' }),
      W('external', 'Grid tariff peak notice → rectifier load plan', { rate: 2, sys: 'State load despatch notice', ag: 'Cell House Thermal Agent', flow: 'plan', dom: 'energy',
        p: 'Rectifier current is lowered in peak tariff hours and raised after, with the same daily copper.', c: ['Peak tariff window | announced for | tomorrow'],
        do: 'Plans the current profile so daily output and cathode quality stay the same.', act: 'Rectifier current plan to the tankhouse.' }),
    ],
  },
  aluminium: {
    own: { production: 'Potline head', maintenance: 'Maintenance head', quality: 'Carbon plant head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'al1', 'wo', 'production'], ['alert', 'al2', 'notify', 'production'], ['alert', 'al3', 'setpoint', 'production'], ['alert', 'al5', 'notify', 'quality'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Anode current sensor: anode below 50 % of pot mean → tending job', { src: 'acd', ag: 'Anode Current Agent', flow: 'wo', dom: 'production', ev: 'al1',
        p: 'A high-resistance or badly set anode is found from its own current within minutes, not from the pot voltage hours later.', c: ['Anode current | < | 50 % of the pot mean', 'For | longer than | 10 min'], lg: 'AND', dur: '10 min',
        do: 'Finds the anode, the neighbours taking its load, its setting record and rodding batch.', act: 'Check or replace job for the tending crew at the next pass.' }),
      W('vision', 'Neighbouring anodes falling together → localised anode effect', { src: 'acd', ag: 'Anode Current Agent', flow: 'notify', dom: 'production', ev: 'al2',
        p: 'A localised anode effect is caught before it grows into a full anode effect with PFC emission.', c: ['Current fall on 2+ neighbouring anodes | > | 40 %', 'Pot anode effect | = | none'], lg: 'AND', dur: '15 s',
        do: 'Finds the feeder nearest the anodes and checks its dose and the crust camera.', act: 'Feeder hole clearing at the next PTM pass; anodes watched for an hour.' }),
      W('vision', 'Crust hole camera: feeder hole closed → breaker shot', { src: 'vision', ag: 'Anode Current Agent', flow: 'notify', dom: 'production',
        p: 'A closed feeder hole is opened before the anodes around it starve of alumina.', c: ['Feeder hole | seen as | closed'],
        do: 'Matches the feeder with the currents of the nearby anodes.', act: 'Breaker shot request to the pot tending machine.' }),
      W('vision', 'Anode camera: unfilled stub holes → batch hold', { src: 'vision', ag: 'Carbon Quality Agent', flow: 'notify', dom: 'quality', ev: 'al5',
        p: 'Anodes with poor iron fill are held before they reach the pots.', c: ['Unfilled stub holes | > | 3 % of a batch'],
        do: 'Joins the camera faults with the stub drop test and the iron temperature.', act: 'Batch hold and re-rod list to the rodding shop.' }),
      W('kpi', 'Pots above 12 % imbalance more than 6 → potroom review', { ag: 'Anode Current Agent', flow: 'notify', dom: 'production',
        p: 'A rise in imbalanced pots is traced to its common cause: a rodding batch, a setting crew or a feeder type.', c: ['Pots above 12 % imbalance | > | 6'], dur: '1 shift',
        do: 'Groups imbalanced pots by anode batch, crew and time since change.', act: 'Common cause and action to the potroom manager.' }),
      W('kpi', 'DC energy above 13,450 kWh/t for 3 days → loss split', { ag: 'Pot Process Agent', flow: 'report', dom: 'energy',
        p: 'Energy per tonne is split into its causes so the right team acts.', c: ['DC energy | > | 13,450 kWh/t'], dur: '3 days',
        do: 'Splits extra voltage into anode imbalance, stub drop, bath and hot pots.', act: 'Energy loss card to the potline head.' }),
      W('business', 'Rodding batch released → anodes followed into the pots', { src: 'erp', ag: 'Carbon Quality Agent', flow: 'plan', dom: 'quality',
        p: 'Every anode batch is followed into the pots where it is set, so a bad batch shows within hours.', c: ['Rodding batch | released to | potroom'],
        do: 'Links anode positions to the batch and compares their first 24 h currents with other batches.', act: 'Batch scorecard to the carbon plant head.' }),
      W('business', 'Billet order booked → metal purity plan', { src: 'erp', ag: 'Cast House Agent', flow: 'plan', dom: 'production',
        p: 'Low-iron pots are tapped for billet orders and high-iron pots go to ingots.', c: ['Billet order | booked for | next 3 days'],
        do: 'Picks pots by iron and silicon to meet the order.', act: 'Tapping blend plan to the potroom.' }),
      W('external', 'Grid frequency event → potline load shedding plan', { rate: 2, sys: 'Grid operator signal', ag: 'Pot Process Agent', flow: 'plan', dom: 'energy',
        p: 'When the grid asks for load, line current is lowered safely and recovered without anode effects.', c: ['Grid request | load reduction | > 20 MW'],
        do: 'Plans the current drop, the time and the recovery so pots do not freeze or go hot.', act: 'Line current plan to the rectifier control room.' }),
    ],
  },
  refinery: {
    own: { production: 'Operations head', maintenance: 'Maintenance head', quality: 'QC head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'rf1', 'wo', 'maintenance'], ['alert', 'rf2', 'setpoint', 'production'], ['alert', 'rf3', 'setpoint', 'quality'], ['alert', 'rf4', 'notify', 'safety'], ['alert', 'rf5', 'notify', 'maintenance'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Heater IR: tube skin above 625 °C → pass balance', { src: 'vision', ag: 'Heater & Furnace Agent', flow: 'setpoint', dom: 'production', ev: 'rf2',
        p: 'A hot tube is found by its number and pass from the IR frames, not at the next manual pyrometer round.', c: ['Tube skin (IR) | > | 625 °C', 'Rise | > | 5 °C a week'], lg: 'OR', dur: '30 min',
        do: 'Maps the frame to tubes, compares the passes and separates flame from coke.', act: 'Pass flow and burner trim proposal to the shift in charge.' }),
      W('vision', 'Flare camera: smoke index above 2 → steam to ratio', { src: 'vision', ag: 'Flare & Emissions Agent', flow: 'notify', dom: 'safety', ev: 'rf4',
        p: 'Black smoke at the flare tip is stopped in minutes and logged for the consent.', c: ['Smoke index | > | 2'], dur: '1 min',
        do: 'Finds the relieving unit and the steam needed for the gas flow.', act: 'Steam set and flare log to the shift in charge.' }),
      W('vision', 'Optical gas imaging: hydrocarbon plume at a pump seal → LDAR job', { src: 'vision', ag: 'Flare & Emissions Agent', flow: 'wo', dom: 'maintenance',
        p: 'Seal leaks are found every hour by the OGI camera instead of once a quarter by the LDAR survey.', c: ['Gas plume | seen at | pump or flange'],
        do: 'Names the pump and estimates the leak.', act: 'Seal repair order in SAP PM.' }),
      W('kpi', 'Exchanger below 75 % of clean → cleaning date', { ag: 'Preheat & Energy Agent', flow: 'plan', dom: 'maintenance', ev: 'rf1',
        p: 'Each exchanger is cleaned when its fouling costs more than the cleaning, not on a fixed calendar.', c: ['Heat transfer | < | 75 % of clean'],
        do: 'Fits the fouling rate, the fuel cost and the best clean date.', act: 'Cleaning order and bypass plan.' }),
      W('kpi', 'Diesel sulphur above 8 ppm → feed and WABT move', { ag: 'Hydroprocessing Agent', flow: 'setpoint', dom: 'quality', ev: 'rf3',
        p: 'Diesel stays below 10 ppm at the tank without re-blending.', c: ['Product sulphur | > | 8 ppm'], dur: '4 h',
        do: 'Predicts sulphur from feed and WABT and the run length cost.', act: 'LCO limit and WABT change for approval.' }),
      W('kpi', 'Overhead corrosion above 10 mpy → desalter check', { ag: 'Corrosion Agent', flow: 'notify', dom: 'maintenance', ev: 'rf5',
        p: 'Overhead corrosion is traced to the desalter, wash water or chemicals within the hour.', c: ['ER probe | > | 10 mpy'], dur: '2 h',
        do: 'Links salt, chloride, pH, wash water and mix valve.', act: 'Desalter and neutraliser changes to the crude unit.' }),
      W('business', 'New crude cargo booked → fouling and corrosion forecast', { src: 'erp', ag: 'Preheat & Energy Agent', flow: 'plan', dom: 'production',
        p: 'The effect of a new crude on fouling, corrosion and yields is known before it is processed.', c: ['Crude cargo | booked in | SAP'],
        do: 'Reads the assay, blend stability and salt; forecasts the train and overhead.', act: 'Blend limits and antifoulant plan to operations.' }),
      W('business', 'Product price change in LP → cut point advice', { src: 'erp', ag: 'FCC Agent', flow: 'plan', dom: 'production',
        p: 'Cut points and FCC severity follow the cracks every week.', c: ['Diesel or petrol crack | changes | > $2/bbl'],
        do: 'Runs the yield model with the new prices.', act: 'Cut point and riser temperature proposal.' }),
      W('external', 'Pollution board online data request → emissions statement', { rate: 2, sys: 'CPCB online monitoring portal', ag: 'Flare & Emissions Agent', flow: 'report', dom: 'safety',
        p: 'Stack and flare data go to the regulator on time with every exceedance explained.', c: ['Portal | asks for | daily data'],
        do: 'Collects CEMS, flare and event logs and checks them.', act: 'Daily statement filed.' }),
    ],
  },
  automobile: {
    own: { production: 'Plant head', maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Energy manager', safety: 'Safety head' },
    wf: [['alert', 'om1', 'wo', 'maintenance'], ['alert', 'om2', 'setpoint', 'quality'], ['alert', 'om3', 'notify', 'quality'], ['alert', 'om4', 'wo', 'maintenance'], ['alert', 'om5', 'notify', 'production'], ['form', null, 'plan', 'quality'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Gap and flush camera: flush above 1.0 mm on a door → fixture check', { src: 'vision', ag: 'Body Quality Agent', flow: 'wo', dom: 'quality', ev: 'om4',
        p: 'A worn fixture is found from the trend of every body, not from a customer audit.', c: ['Flush | > | 1.0 mm', 'Bodies | in a row | 5'], lg: 'AND',
        do: 'Finds the fixture and pin and its cycle count.', act: 'Pin change order and hold list for door adjustment.' }),
      W('vision', 'Paint tunnel: dirt above 0.26 per car → booth air check', { src: 'vision', ag: 'Paint Quality Agent', flow: 'setpoint', dom: 'quality', ev: 'om2',
        p: 'Dirt is traced to the booth zone that causes it within an hour.', c: ['Dirt defects | > | 0.26 per car'], dur: '1 h',
        do: 'Maps defects to panels and joins booth downdraft and filters.', act: 'Fan speed change and filter order.' }),
      W('vision', 'Sealer camera: bead gap at the roof drip rail → stop and fix', { src: 'vision', ag: 'Paint Quality Agent', flow: 'notify', dom: 'quality',
        p: 'A sealer gap is fixed before the car reaches the water test.', c: ['Bead gap | > | 5 mm'],
        do: 'Names the body and the robot nozzle.', act: 'Manual seal at the repair deck and nozzle clean.' }),
      W('kpi', 'Weld expulsion above 5 % on a robot → tip and dresser change', { ag: 'Weld Quality Agent', flow: 'wo', dom: 'maintenance', ev: 'om1',
        p: 'Expulsion is stopped at the next break before it weakens welds and burns tips.', c: ['Expulsion | > | 5 %'], dur: '30 min',
        do: 'Checks tip wear, dress camera and cutter count.', act: 'Change job at the next break and chisel test.' }),
      W('kpi', 'Torque NOK above 2 % on a joint → lot quarantine', { ag: 'Torque & Traceability Agent', flow: 'notify', dom: 'quality', ev: 'om3',
        p: 'A bad bolt lot is quarantined in hours and every affected car is listed by VIN.', c: ['Bolts NOK | > | 2 %'], dur: '1 h',
        do: 'Splits NOK by torque or angle and by lot.', act: 'Quarantine and rework list.' }),
      W('kpi', 'Andon material calls 3 in an hour → kitting move', { ag: 'Line Flow Agent', flow: 'notify', dom: 'production', ev: 'om5',
        p: 'Material shortages are fixed before they cost cars.', c: ['Material andon | ≥ | 3 per hour at a station'],
        do: 'Checks kit lead time, AGV routes and people.', act: 'People move and kit trigger change.' }),
      W('business', 'New colour added to the plan → booth and oven recipe check', { src: 'erp', ag: 'Paint Quality Agent', flow: 'plan', dom: 'quality',
        p: 'A new colour starts with the right flow, booth air and cure.', c: ['New colour | in plan | next week'],
        do: 'Reads the paint supplier data and past colours.', act: 'Recipe review with the paint team.' }),
      W('business', 'Warranty claim on a system → link to build data', { src: 'erp', ag: 'Torque & Traceability Agent', flow: 'report', dom: 'quality',
        p: 'Every warranty claim is linked to the torque, weld and test data of that VIN.', c: ['Warranty claim | logged | in SAP'],
        do: 'Pulls the build record of the VIN and similar cars.', act: 'Cause and suspect VINs to quality.' }),
      W('external', 'Supplier ASN shows a new bolt lot → friction check', { rate: 2, sys: 'Supplier portal ASN', ag: 'Torque & Traceability Agent', flow: 'plan', dom: 'quality',
        p: 'New lots of safety bolts are checked before they reach the line.', c: ['New lot | for | safety joints'],
        do: 'Asks for the lot friction certificate and plans a sample test.', act: 'Sample test at incoming.' }),
    ],
  },
  'pulp-fibre': {
    own: { production: 'Plant head', maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'pf1', 'wo', 'production'], ['alert', 'pf2', 'setpoint', 'production'], ['alert', 'pf3', 'setpoint', 'quality'], ['alert', 'pf4', 'notify', 'safety'], ['alert', 'pf5', 'wo', 'maintenance'], ['form', null, 'plan', 'quality'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Spinneret camera: 3 breaks an hour at one position → filter and spinneret change', { src: 'vision', ag: 'Spinning Agent', flow: 'wo', dom: 'production', ev: 'pf1',
        p: 'A blinding spinneret is changed at the next doffing instead of breaking all shift.', c: ['Breaks at a position | > | 3 per hour'], dur: '1 h',
        do: 'Joins breaks with position pressure and the candle filter age.', act: 'Filter and spinneret change list for the doffing crew.' }),
      W('vision', 'Tow camera: laps and knots above 5 an hour → cutter and stretch check', { src: 'vision', ag: 'Spinning Agent', flow: 'notify', dom: 'quality',
        p: 'Laps in the tow are caught before they make over-length fibre.', c: ['Laps and knots | > | 5 per hour'],
        do: 'Finds the machine side and the stretch roll.', act: 'Check to the after-treatment shift.' }),
      W('vision', 'Spinning hall camera: person without respirator near the bath → alert', { src: 'vision', ag: 'Emissions Agent', flow: 'notify', dom: 'safety',
        p: 'Nobody works over the open bath without a respirator in CS₂ and H₂S.', c: ['Respirator | missing | at bath'],
        do: 'Names the zone and the gas reading.', act: 'Alert to the hall supervisor.' }),
      W('kpi', 'Viscose Kw above 400 → CS₂ dose and pulp blend', { ag: 'Viscose Agent', flow: 'setpoint', dom: 'production', ev: 'pf2',
        p: 'Poor viscose is fixed before it reaches the spinnerets.', c: ['Filterability Kw | > | 400'],
        do: 'Finds the pulp lot and its R18 and viscosity.', act: 'CS₂ dose, dissolving time and blend.' }),
      W('kpi', 'Stack CS₂ above 250 mg/Nm³ → bed check', { ag: 'Emissions Agent', flow: 'notify', dom: 'safety', ev: 'pf4',
        p: 'A failing carbon bed is found from its cycle pattern within the hour.', c: ['Stack CS₂ | > | 250 mg/Nm³'], dur: '1 h',
        do: 'Matches the rise to the bed on line and its steam.', act: 'Bed off line and repair order.' }),
      W('kpi', 'Spin bath acid below 118 g/l → make-up and evaporator', { ag: 'Spinning Agent', flow: 'setpoint', dom: 'quality', ev: 'pf3',
        p: 'Bath acid is held before tenacity falls.', c: ['Spin bath H₂SO₄ | < | 118 g/l'],
        do: 'Checks make-up, evaporation and fouling.', act: 'Make-up change and boil-out plan.' }),
      W('business', 'Pulp lot released → viscose forecast', { src: 'erp', ag: 'Viscose Agent', flow: 'plan', dom: 'production',
        p: 'Each pulp lot comes with its expected filterability and the dose it needs.', c: ['Pulp lot | released to | steeping'],
        do: 'Predicts Kw from R18, viscosity and reactivity.', act: 'Dose and blend plan for the viscose shift.' }),
      W('business', 'Customer complaint on tenacity → lot trace', { src: 'erp', ag: 'Fibre Report Agent', flow: 'report', dom: 'quality',
        p: 'A customer complaint is traced to the machine, bath and pulp lot in minutes.', c: ['Complaint | logged | in SAP'],
        do: 'Pulls the bale history back to the pulp lot.', act: 'Cause and reply draft for the sales team.' }),
      W('external', 'Pollution board CS₂ query → emissions file', { rate: 2, sys: 'State pollution board portal', ag: 'Emissions Agent', flow: 'report', dom: 'safety',
        p: 'Emission data and every exceedance with its cause go to the board on time.', c: ['Board | asks for | monthly data'],
        do: 'Collects CEMS and event logs.', act: 'Monthly file submitted.' }),
    ],
  },
  'pulp-paper': {
    own: { production: 'Mill head', maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'pp1', 'wo', 'maintenance'], ['alert', 'pp2', 'setpoint', 'quality'], ['alert', 'pp3', 'wo', 'maintenance'], ['alert', 'pp4', 'setpoint', 'production'], ['alert', 'pp5', 'notify', 'safety'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Break camera: break starts at the same place twice → section check', { src: 'vision', ag: 'Paper Machine Agent', flow: 'wo', dom: 'production', ev: 'pp1',
        p: 'Every web break is located from the replay and repeat breaks get a fix at the next stop.', c: ['Breaks in one section | ≥ | 2 in 24 h'],
        do: 'Joins the replay with doctor loads, draws and clothing age.', act: 'Fix order for the next stop.' }),
      W('vision', 'Web inspection camera: holes above 3 a reel → wet end cleaning', { src: 'vision', ag: 'Quality Agent', flow: 'notify', dom: 'quality',
        p: 'Holes are traced to slime and showers before a customer finds them.', c: ['Holes per reel | > | 3'],
        do: 'Maps holes across the sheet to showers and headbox zones.', act: 'Cleaning call to the wet end crew.' }),
      W('vision', 'Kiln shell scanner: cool band growing → ring plan', { src: 'vision', ag: 'Recovery Agent', flow: 'setpoint', dom: 'production', ev: 'pp4',
        p: 'A mud ring is found days before it chokes the kiln.', c: ['Shell zone | < | 210 °C'], dur: '4 h',
        do: 'Joins the band with residual carbonate and mud sodium.', act: 'Mud washing, flame change and ring plan.' }),
      W('vision', 'Chip yard camera: person on foot near the loader → alert', { src: 'vision', ag: 'Environment Agent', flow: 'notify', dom: 'safety',
        p: 'People on foot are kept away from front loaders in the chip yard.', c: ['Person | within | 5 m of loader'],
        do: 'Names the zone and the loader.', act: 'Alert to the loader and the yard supervisor.' }),
      W('kpi', 'CD moisture 2σ above 0.8 % → streak and actuator check', { ag: 'Quality Agent', flow: 'setpoint', dom: 'quality', ev: 'pp2',
        p: 'A streak is put down to its actuator within the hour.', c: ['CD moisture 2σ | > | 0.8 %'], dur: '1 h',
        do: 'Finds the zones and the actuator with no feedback.', act: 'Steam box, trim and actuator fix.' }),
      W('kpi', 'Recovery boiler draft loss above 110 mmWC → sootblower check', { ag: 'Recovery Agent', flow: 'wo', dom: 'maintenance', ev: 'pp3',
        p: 'Plugging is fixed by sootblowing before liquor firing must be cut.', c: ['Draft loss | > | 110 mmWC'],
        do: 'Checks every blower cycle and left-right gas temperatures.', act: 'Blower repair order and blowing plan.' }),
      W('kpi', 'Effluent COD above 230 mg/l → condensate check', { ag: 'Environment Agent', flow: 'notify', dom: 'safety', ev: 'pp5',
        p: 'The COD source is found before the consent limit.', c: ['Treated COD | > | 230 mg/l'],
        do: 'Checks the stripper, spills and foul condensate.', act: 'Diversion and report.' }),
      W('business', 'Paper order with tight moisture → grade plan', { src: 'erp', ag: 'Quality Agent', flow: 'plan', dom: 'quality',
        p: 'Orders with tight moisture or weight go on when the profile is good.', c: ['Order | needs | CD 2σ < 0.6 %'],
        do: 'Checks the profile and actuator health.', act: 'Grade sequence for the shift.' }),
      W('external', 'Pollution board effluent query → statement', { rate: 2, sys: 'State pollution board portal', ag: 'Environment Agent', flow: 'report', dom: 'safety',
        p: 'Effluent and stack data with every exceedance and its cause go to the board on time.', c: ['Board | asks for | monthly data'],
        do: 'Collects CEMS, lab and event logs.', act: 'Monthly statement submitted.' }),
    ],
  },
  chips: {
    own: { production: 'Production manager', maintenance: 'Maintenance head', quality: 'QA head', energy: 'Energy manager', safety: 'Safety head' },
    wf: [['alert', 'c1', 'setpoint', 'production'], ['alert', 'c2', 'setpoint', 'quality'], ['alert', 'c4', 'hold', 'quality'], ['form', null, 'notify', 'quality']],
    x: [
      W('alert', 'Oil FFA or polar compounds near the action limit → bleed, top-up or feed change', { src: 'lims', ag: 'Fryer & Oil Agent', flow: 'setpoint', dom: 'production', ev: 'c1',
        p: 'Frying oil is kept good by turnover and top-up, not by a full change after it has gone bad.', c: ['FFA | > | 0.38 %', 'Polar compounds | > | 20 %', 'Oil turnover | > | 10 h'], lg: 'OR',
        do: 'Forecasts when the action limit is reached from FFA, turnover and feed rate.', act: 'Bleed and top-up, feed change or oil change at the next sanitation stop, for approval.' }),
      W('alert', 'Predicted acrylamide above 650 ppb → fryer and blancher settings for the lot', { src: 'nir', ag: 'Quality & Food Safety Agent', flow: 'setpoint', dom: 'quality', ev: 'c2',
        p: 'Every lot stays well under the 750 ppb benchmark, whatever its sugars.', c: ['Predicted acrylamide | > | 650 ppb', 'Lot reducing sugars | > | 0.2 %'], lg: 'OR', dur: '20 min',
        do: 'Finds the cause in the lot sugars, the store temperature or the fryer, and models new settings at the same moisture.', act: 'Change notice for fryer and blancher; an LC-MS sample each shift.' }),
      W('alert', 'Residual O₂ above 2 % on a packer → quality hold', { src: 'packers', ag: 'Packing Line Agent', flow: 'hold', dom: 'quality', ev: 'c4',
        p: 'No pack with too much oxygen reaches the market to go rancid early.', c: ['Residual O₂ | > | 2 %'], dur: '5 min',
        do: 'Finds the packs since the last good reading and the cause in nitrogen flow, lance or seal.', act: 'Quality hold in SAP QM, released when 30 packs in a row pass.' }),
      W('alert', 'Slice thickness out of band → slicer head change', { src: 'plc', ag: 'Fryer & Oil Agent', flow: 'wo', dom: 'maintenance', ev: 'c3',
        p: 'Knives are changed before thick slices make soft chips.', c: ['Slice thickness | > | 1.52 mm', 'Knife hours | > | 8 h'], lg: 'OR',
        do: 'Checks thickness spread, knife hours and moisture after the fryer.', act: 'Head change at the next potato gap; fryer slowed until then.' }),
      W('alert', 'Give-away above 1.5 g on a line → weigher bucket check', { src: 'packers', ag: 'Packing Line Agent', flow: 'wo', dom: 'production', ev: 'c5',
        p: 'Chips are not given away to protect the declared weight.', c: ['Mean give-away | > | 1.5 g', 'Bucket pick rate | < | 70 % of the others'], lg: 'OR', dur: '30 min',
        do: 'Splits give-away by packer, bucket and flavour.', act: 'Bucket clean and weigher re-zero at the next film change.' }),
      W('vision', 'Seasoning camera: bare chips in bursts → hopper and feed check', { src: 'vision', ag: 'Quality & Food Safety Agent', flow: 'notify', dom: 'quality', ev: 'c6',
        p: 'Every chip carries its flavour.', c: ['Coverage | < | 88 %', 'Auger load swing | > | ±10 %'], lg: 'AND',
        do: 'Joins coverage with auger load and room humidity.', act: 'Vibrator, agitator and dehumidifier actions to the shift in-charge.' }),
      W('vision', 'Intake camera: defects above 4 % → supplier claim', { src: 'vision', ag: 'Raw Material Agent', flow: 'pr', dom: 'quality', ev: 'c7',
        p: 'Poor potato lots are paid for at their real value.', c: ['Defective tubers | > | 4 %'],
        do: 'Collects the images by lot and the contract clause.', act: 'Claim drafted to the supplier for approval.' }),
      W('kpi', 'Heater stack O₂ above 4.5 % → combustion tune', { src: 'plc', ag: 'Energy & Utilities Agent', flow: 'wo', dom: 'energy', ev: 'c8',
        p: 'Gas is not lost up the stack.', c: ['Stack O₂ | > | 4.5 %'], dur: '1 day',
        do: 'Compares with the best air–fuel curve and prices the loss.', act: 'Burner tune job at the sanitation stop.' }),
      W('business', 'Potato lot receipt with sugars above 0.2 % → route to blending', { src: 'lims', ag: 'Raw Material Agent', flow: 'plan', dom: 'production',
        p: 'High-sugar lots are blended or reconditioned before they reach the fryer.', c: ['Lot reducing sugars | > | 0.2 %'],
        do: 'Finds a low-sugar lot to blend with and a store slot to recondition.', act: 'Blend plan to the intake supervisor.' }),
      W('external', 'Humid weather forecast → seasoning room and hopper settings', { rate: 1, sys: 'IMD district forecast', ag: 'Quality & Food Safety Agent', flow: 'plan', dom: 'quality',
        p: 'Seasoning does not cake and bridge on humid days.', c: ['Humidity forecast | > | 70 %'],
        do: 'Lists flavours on the plan and the room humidity.', act: 'Dehumidifier on and vibrator high, set before the shift.' }),
    ],
  },
  airport: {
    own: { production: 'Terminal manager', maintenance: 'Engineering head', quality: 'HVAC head', energy: 'Energy manager', safety: 'Fire and safety officer' },
    wf: [['alert', 'p1', 'wo', 'maintenance'], ['alert', 'p3', 'wo', 'safety'], ['alert', 'p6', 'setpoint', 'production'], ['form', null, 'notify', 'quality']],
    x: [
      W('alert', 'Chiller kW/TR above 0.70 → tube cleaning and condenser check', { src: 'bms', ag: 'Chiller Plant Agent', flow: 'wo', dom: 'energy', ev: 'p2',
        p: 'Every chiller runs near its design efficiency.', c: ['Chiller kW/TR | > | 0.70', 'Condenser approach | > | 3 °C'], lg: 'OR', dur: '1 day',
        do: 'Splits the loss into fouling, tower approach and load and prices it.', act: 'Tube cleaning job at the next low-load night, for approval.' }),
      W('alert', 'UPS backup below 18 min → battery and battery room check', { src: 'ems', ag: 'Electrical Safety Agent', flow: 'wo', dom: 'safety', ev: 'p4',
        p: 'Critical airport systems ride through any outage until the DG sets take load.', c: ['UPS backup | < | 18 min', 'Battery room | > | 27 °C'], lg: 'OR',
        do: 'Finds the weak strings and the cause in temperature or age.', act: 'Battery room AC repair and a string test, raised to the electrical vendor.' }),
      W('alert', 'Lift door faults above 6 a day → door operator service', { src: 'vt', ag: 'Vertical Transport Agent', flow: 'wo', dom: 'maintenance', ev: 'p5',
        p: 'Lifts stay in service for passengers with bags and wheelchairs.', c: ['Door faults | > | 6 a day', 'Availability | < | 99 %'], lg: 'OR',
        do: 'Reads the controller fault log and the door motor current.', act: 'Vendor call with the fault codes, tracked against the SLA.' }),
      W('alert', 'Jockey pump starts above 10 a day → hydrant main leak survey', { src: 'fire', ag: 'Fire Safety Agent', flow: 'wo', dom: 'safety', ev: 'p7',
        p: 'The fire ring main holds pressure without the pumps working for it.', c: ['Jockey starts | > | 10 a day'], dur: '1 day',
        do: 'Checks night pressure decay to tell a leak from use.', act: 'Leak survey job and a note to the fire service within the NOC limit.' }),
      W('alert', 'Free chlorine below 0.3 ppm → dosing check', { src: 'water', ag: 'Utilities Agent', flow: 'notify', dom: 'quality', ev: 'p8',
        p: 'Drinking water at every tap stays safe.', c: ['Free chlorine | < | 0.3 ppm'], dur: '30 min',
        do: 'Checks dosing pump stroke and tank level.', act: 'Dosing pump check to the WTP operator; a lab sample within 2 h.' }),
      W('alert', 'Standalone ACs on after hours → schedule turn-off', { src: 'bms', ag: 'Energy Agent', flow: 'setpoint', dom: 'energy', ev: 'p9',
        p: 'No AC runs in an empty office.', c: ['ACs on after 23:30 | > | 10 units'],
        do: 'Lists units by room and checks the occupancy sensors.', act: 'After-hours schedule on, with a 2 h override, for approval.' }),
      W('vision', 'Reclaim belt jam seen by camera → baggage team call', { src: 'vision', ag: 'Terminal Operations Agent', flow: 'notify', dom: 'production', ev: 'p10',
        p: 'First bag reaches the belt in 10 minutes.', c: ['Belt jams | > | 1 an hour'],
        do: 'Matches the jam image with the merge photo-eye.', act: 'Baggage team call and a guide adjustment job.' }),
      W('kpi', 'Energy per passenger above target for 3 days → energy review', { src: 'ems', ag: 'Energy Agent', flow: 'plan', dom: 'energy',
        p: 'Energy follows passengers, not the clock.', c: ['kWh per passenger | > | 5.1'], dur: '3 days',
        do: 'Splits night base load by system.', act: 'Savings list to the energy manager.' }),
      W('business', 'Flight schedule change with extra departures → staffing and HVAC pre-cool', { src: 'aodb', ag: 'Terminal Operations Agent', flow: 'plan', dom: 'production',
        p: 'The terminal is ready before the bank arrives.', c: ['Extra departures | > | 2 in an hour'],
        do: 'Forecasts passengers by zone from the schedule.', act: 'Security lanes and AHU start times to the duty manager.' }),
      W('external', 'Heat wave forecast → chiller staging and pre-cool plan', { rate: 1, sys: 'IMD city forecast', ag: 'Chiller Plant Agent', flow: 'plan', dom: 'energy',
        p: 'The terminal stays comfortable on the hottest day.', c: ['Forecast max | > | 40 °C'],
        do: 'Plans chiller staging and the tower fans for the day.', act: 'Pre-cool from 05:00 and the fourth chiller on standby.' }),
    ],
  },
  pdm: {
    own: { production: 'Plant head', maintenance: 'Maintenance head', quality: 'Reliability engineer', energy: 'Energy manager', safety: 'Safety head' },
    wf: [['alert', 'pm1', 'wo', 'maintenance'], ['alert', 'pm4', 'wo', 'maintenance'], ['alert', 'pm2', 'wo', 'maintenance'], ['alert', 'pm3', 'wo', 'maintenance'], ['form', null, 'notify', 'maintenance']],
    x: [
      W('alert', 'Velocity enters ISO zone C or D → fault diagnosis and work order', { src: 'cms', ag: 'Vibration Diagnostics Agent', flow: 'wo', dom: 'maintenance', ev: 'pm1',
        p: 'Every machine that crosses an ISO 10816 zone gets a named fault and a job before it fails.', c: ['Velocity RMS, worst axis | > | zone B/C limit', 'Rise in 7 days | > | 50 %'], lg: 'OR', dur: '30 min',
        do: 'Reads the tri-axial spectra, phase and waveform, and names unbalance, misalignment, looseness or another fault.', act: 'SAP PM notification with the spectra and the corrective action.' }),
      W('alert', 'Envelope above 4 gE with bearing frequencies → bearing change plan', { src: 'cms', ag: 'Bearing & RUL Agent', flow: 'wo', dom: 'maintenance', ev: 'pm4',
        p: 'A bearing is changed at a planned stop, with the spare ready, weeks before it seizes.', c: ['Envelope | > | 4 gE', 'BPFO, BPFI or BSF peaks | present | with harmonics'], lg: 'AND',
        do: 'Stages the defect, fits the trend and estimates the days left; checks the spare in SAP MM.', act: 'Bearing change booked at the next stop and the spare reserved.' }),
      W('vision', 'Spectrum: high 2× and axial → alignment job', { src: 'cms', ag: 'Vibration Diagnostics Agent', flow: 'wo', dom: 'maintenance', ev: 'pm2',
        p: 'Misalignment after an overhaul is found in days, not after a coupling or bearing fails.', c: ['2× / 1× | > | 1', 'Axial / radial | > | 0.5'], lg: 'AND',
        do: 'Confirms with phase across the coupling and checks the motor temperature.', act: 'Laser alignment job with a soft foot check.' }),
      W('vision', 'Spectrum: harmonics to 10× and vertical high → base inspection', { src: 'cms', ag: 'Vibration Diagnostics Agent', flow: 'wo', dom: 'maintenance', ev: 'pm3',
        p: 'A loose base is tightened before balancing or alignment is wasted on it.', c: ['1× harmonics | up to | 10×', 'Vertical / horizontal | > | 2'], lg: 'AND',
        do: 'Checks the waveform for truncation and the inspection history of the base.', act: 'Bolt torque round and grout inspection.' }),
      W('alert', 'High-frequency acceleration and noise on a pump → cavitation check', { src: 'cms', ag: 'Vibration Diagnostics Agent', flow: 'notify', dom: 'production', ev: 'pm6',
        p: 'Cavitation is stopped by restoring suction before the impeller pits.', c: ['Acceleration 2–5 kHz | rises | 60 %', 'Noise | > | 92 dB(A)'], lg: 'OR', dur: '1 h',
        do: 'Joins the vibration with suction pressure, level and flow from the DCS.', act: 'Level and min-flow valve checks to the boiler operator.' }),
      W('form', 'Repair closed in SAP PM → verify with the spectra', { src: 'cmms', ag: 'Vibration Diagnostics Agent', flow: 'notify', dom: 'quality',
        p: 'Every repair is checked by the sensors, so a job is closed only when the fault is gone.', c: ['Work order | status = | technically complete'],
        do: 'Compares spectra before and after and checks the trend over the next day.', act: 'Fault closed or reopened with the evidence.' }),
      W('business', 'Bearing spare below minimum → purchase request', { src: 'erp', ag: 'Maintenance Planner', flow: 'pr', dom: 'maintenance',
        p: 'Spares for open faults are never the reason a job slips.', c: ['Stock of a bearing with an open fault | < | 1'],
        do: 'Finds the part number from the equipment BOM and the lead time.', act: 'Purchase request for approval.' }),
      W('external', 'Monsoon forecast → base and grout inspection round', { rate: 1, sys: 'IMD district forecast', ag: 'Reliability Engineer Agent', flow: 'plan', dom: 'maintenance',
        p: 'Bases and foundations that cracked in past monsoons are checked before the rain, so looseness is caught early.', c: ['Heavy rain forecast, 7 days | > | 100 mm'],
        do: 'Lists machines with past looseness faults and their last base inspection.', act: 'Inspection round for the civil and mechanical teams.' }),
      W('kpi', 'Drive power up 5 % at the same duty → energy loss card', { ag: 'Drive Energy Agent', flow: 'report', dom: 'energy',
        p: 'Power wasted by misalignment, unbalance and fouling is shown in kWh and rupees.', c: ['Drive kW at the same duty | > | baseline + 5 %'], dur: '1 day',
        do: 'Links the extra power to the vibration fault on the same drive.', act: 'Loss card to the energy manager.' }),
    ],
  },
  fertilizers: {
    own: { production: 'Complex head', maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Energy manager', safety: 'Safety and environment head' },
    wf: [['alert', 'fz1', 'setpoint', 'quality'], ['alert', 'fz2', 'wo', 'maintenance'], ['alert', 'fz3', 'setpoint', 'production'], ['alert', 'fz4', 'notify', 'safety'], ['alert', 'fz5', 'wo', 'production'], ['form', null, 'plan', 'quality'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Granule camera: on size below 90 % for 30 minutes → crusher and mole ratio', { src: 'vision', ag: 'NPK Agent', flow: 'setpoint', dom: 'quality', ev: 'fz1',
        p: 'Off-size granules are fixed at the crusher and slurry before the recycle loop chokes.', c: ['Granules 2–4 mm | < | 90 %'], dur: '30 min',
        do: 'Joins size with crusher gap, recycle ratio and mole ratio.', act: 'Gap reset and ammonia trim.' }),
      W('vision', 'Bag camera: open stitching above 1.5 % → sewing head check', { src: 'vision', ag: 'Dispatch Agent', flow: 'wo', dom: 'production', ev: 'fz5',
        p: 'Half-closed bags are stopped at the line, and the sewing head fixed before the rake is late.', c: ['Rejected bags | > | 1.5 %'],
        do: 'Splits rejects by class and counts thread breaks.', act: 'Needle change and line balance.' }),
      W('vision', 'Reformer IR camera: tubes above 905 °C → burner trim', { src: 'vision', ag: 'Ammonia Agent', flow: 'setpoint', dom: 'production', ev: 'fz3',
        p: 'Hot tubes are cooled by trimming burners before they lose life.', c: ['Tube skin | > | 905 °C'],
        do: 'Finds the burner row and the plugged tip.', act: 'Burner clean and trim.' }),
      W('vision', 'Ammonia gas camera: plume at storage → leak alarm', { src: 'vision', ag: 'Urea Agent', flow: 'notify', dom: 'safety',
        p: 'A small ammonia leak is seen and isolated before detectors alarm.', c: ['Gas plume | seen | at storage'],
        do: 'Names the flange and the wind direction.', act: 'Alarm to the control room and the fire team.' }),
      W('kpi', 'Compressor vibration up 10 % in a week → condition review', { ag: 'Rotating Equipment Agent', flow: 'wo', dom: 'maintenance', ev: 'fz2',
        p: 'A fouling rotor is washed on stream instead of tripping the ammonia plant.', c: ['Radial vibration | rises | 10 % a week'],
        do: 'Reads the spectrum, phase and thrust.', act: 'Wash procedure or shutdown plan.' }),
      W('kpi', 'Prill tower dust above 45 mg/Nm³ → scrubber flush', { ag: 'Urea Agent', flow: 'notify', dom: 'safety', ev: 'fz4',
        p: 'Dust is brought down before the consent limit.', c: ['Tower dust | > | 45 mg/Nm³'],
        do: 'Checks spray headers and pressure drop.', act: 'Header flush and report.' }),
      W('business', 'Rake placed → bagging plan', { src: 'erp', ag: 'Dispatch Agent', flow: 'plan', dom: 'production',
        p: 'Each rake comes with a line plan that loads it on time.', c: ['Rake | placed | at siding'],
        do: 'Checks stock, line OEE and grade.', act: 'Line split and shift plan.' }),
      W('external', 'Gas supplier nomination change → load plan', { rate: 2, sys: 'Gas supplier portal', ag: 'Energy & Utilities Agent', flow: 'plan', dom: 'energy',
        p: 'A cut in gas is met by the least costly load plan.', c: ['Gas nomination | changes | by 5 %'],
        do: 'Ranks ammonia, urea and NPK loads by margin.', act: 'Load plan for approval.' }),
    ],
  },
  cmms: {
    own: { maintenance: 'Maintenance head', production: 'TPM coordinator', safety: 'Safety officer' },
    wf: [['alert', 'cm1', 'wo', 'maintenance'], ['form', null, 'wo', 'maintenance'], ['form', null, 'notify', 'safety'], ['form', null, 'plan', 'production'], ['business', null, 'pr', 'maintenance']],
    x: [
      W('vision', 'Thermal camera: hot joint → shutdown job', { src: 'vision', ag: 'Electrical Health Agent', flow: 'wo', dom: 'maintenance', ev: 'cm2',
        p: 'A hot spot on a panel is graded, joined with the load and turned into a planned shutdown job.', c: ['Hot spot rise over ambient | > | 30 °C', 'Phase-to-phase difference | > | 15 °C'], lg: 'OR', dur: '15 min',
        do: 'Grades the hot spot by the NETA table, checks the strap trend against current and finds the next shutdown window.', act: 'Work order with permit, LOTO points and the load transfer plan.' }),
      W('vision', 'Lock-out camera: no lock at an isolator under permit', { src: 'vision', ag: 'Vision Inspection Agent', flow: 'notify', dom: 'safety',
        p: 'A job under permit with a missing personal lock is stopped before work starts.', c: ['Permit | status = | In force', 'Personal locks seen | < | locks on the permit'], lg: 'AND', dur: '1 min',
        do: 'Matches the camera view with the permit and the lock register.', act: 'Stop-work alert to the job leader and the safety officer, with the snapshot.' }),
      W('kpi', 'PM compliance below 90 % for two weeks → re-plan', { ag: 'Maintenance Planner Agent', flow: 'plan', dom: 'maintenance',
        p: 'When PMs slip, the backlog is re-planned against manpower and the next shutdown windows.', c: ['PM compliance | < | 90 %'], dur: '2 weeks',
        do: 'Ranks overdue PMs by criticality and condition and fits them into the next windows.', act: 'Revised PM plan to the maintenance head.' }),
      W('business', 'Goods receipt of a reserved spare → release the work order', { src: 'erp', ag: 'Spares & Inventory Agent', flow: 'notify', dom: 'maintenance',
        p: 'A job waiting for a spare starts as soon as the spare is received.', c: ['Goods receipt | posted for | item reserved on an open WO'],
        do: 'Finds the work orders waiting for the item and checks the permit and the window.', act: 'Work order moved to planning; the technician is told.' }),
      W('external', 'Monsoon humidity forecast → HT panel heater check', { rate: 2, sys: 'Weather service', ag: 'Electrical Health Agent', flow: 'notify', dom: 'maintenance',
        p: 'Before humid nights, every HT and LT panel heater is checked so moisture does not start partial discharge.', c: ['Forecast night humidity | > | 85 % RH'],
        do: 'Lists panels with heater off or a rising PD trend.', act: 'Check list to the electrical shift engineer.' }),
    ],
  },
  tyre: {
    own: { maintenance: 'Maintenance head', production: 'Plant head', energy: 'Group energy head', quality: 'Group quality head' },
    wf: [['kpi', null, 'notify', 'production'], ['alert', 'e1', 'wo', 'maintenance'], ['alert', 'e3', 'notify', 'energy'], ['vision', 'e4', 'hold', 'quality']],
    x: [
      W('alert', 'Mixer dump temperature over the limit → batch hold and set change', { ag: 'Compound Quality Agent', flow: 'hold', dom: 'quality', ev: 'e2',
        p: 'A hot batch is held and the set is changed before scorched compound reaches the extruder.', c: ['Dump temperature | > | 118 °C for 3 batches'],
        do: 'Compares the batch curves with the golden batch and reads the batch-off water and the Mooney trend.', act: 'Batches on hold for a rheometer check and a set change notice to the mixing in-charge.' }),
      W('alert', 'Steam traps failed open → trap repair plan', { ag: 'Steam and Utilities Agent', flow: 'wo', dom: 'energy',
        p: 'Failed traps on the press header are found from the steam balance, not in the yearly survey.', c: ['Steam to the press rows minus the cures | > | 6 % of boiler steam'], dur: '1 day',
        do: 'Finds the rows with the gap, reads the trap monitors and costs each loss.', act: 'Trap repair work orders for the next press stop.' }),
      W('vision', 'Uniformity rejects rise → splice check on the extruder', { src: 'vision', ag: 'Vision Quality Agent', flow: 'hold', dom: 'quality', ev: 'e5',
        p: 'A rise in radial force rejects is traced to the component splice that causes it.', c: ['Radial force rejects | > | 2 times the 7-day average'], dur: '30 min',
        do: 'Matches the angle of the force peak to the splices and finds the machine and the size.', act: 'Splice check job for the extruder and the tyres graded again.' }),
      W('vision', 'Green tyre camera: open splice → building machine check', { src: 'vision', ag: 'Vision Quality Agent', flow: 'hold', dom: 'quality',
        p: 'An open splice is stopped before the press, where it becomes scrap.', c: ['Open splice rejects on one machine | > | 3 in 1 h'],
        do: 'Links the rejects to the building machine, the drum and the component lots.', act: 'Green tyres of the machine held and a drum check.' }),
      W('business', 'Production plan change → mixing and curing plan', { src: 'erp', ag: 'Production Agent', flow: 'plan', dom: 'production',
        p: 'Mixing and mould changes follow the new plan, so the presses do not wait for green tyres.', c: ['Production plan for tomorrow | changes by more than | 10 %'],
        do: 'Plans the batches of each compound and the mould changes for the new sizes.', act: 'Mixing and mould change plan to the shift in-charges.' }),
      W('business', 'Bladder stock below the plan → purchase request', { src: 'erp', ag: 'Curing Agent', flow: 'notify', dom: 'maintenance',
        p: 'Bladder changes are not delayed by a missing bladder.', c: ['Bladders in stock | < | changes due in the next 10 days'],
        do: 'Counts the bladders due by size from the cure counts of each press.', act: 'Purchase request draft to the stores.' }),
      W('external', 'Grid outage notice → curing and DG plan', { sys: 'TANGEDCO outage notice', ag: 'Energy Agent', ag2: 'Curing Agent', flow: 'plan', dom: 'energy',
        p: 'A planned outage does not stop presses in the middle of a cure.', c: ['Planned outage notice | received for | the plant feeder'],
        do: 'Sizes the DG load for the presses in cure, the boiler feed and the nitrogen.', do2: 'Lists the presses to hold before the outage.', act: 'Outage plan to the plant and a DG checklist.' }),
      W('external', 'Natural rubber price change → compound cost note', { sys: 'Rubber Board price feed', ag: 'Production Agent', flow: 'report', dom: 'production',
        p: 'A change in rubber price is shown in the cost of each tyre the same day.', c: ['RSS-4 price | changes by more than | 3 %'],
        do: 'Recomputes the compound cost of each recipe and the cost of each tyre size.', act: 'Cost note to the plant heads and the CFO.' }),
    ],
  },
  lgb: {
    own: { maintenance: 'Utility head', production: 'Plant head', energy: 'Group energy head', quality: 'Group quality head' },
    wf: [['kpi', null, 'notify', 'energy'], ['alert', 'e1', 'notify', 'energy'], ['vision', 'e3', 'hold', 'quality']],
    x: [
      W('alert', 'Air leak load above 20 % → leak survey', { ag: 'Utilities Agent', flow: 'wo', dom: 'energy', ev: 'e2',
        p: 'A rise in the leak load becomes a costed leak survey before the next weekend.', c: ['Leak load in no-production windows | > | 20 % of air power'], dur: '2 days',
        do: 'Separates leak load, header pressure and compressor sequence, and costs each one.', act: 'Leak survey work order for the bays with the highest load, and a header pressure change notice.' }),
      W('alert', 'Transformer oil hot and THD high → load move and filter check', { ag: 'Power Quality Agent', flow: 'wo', dom: 'maintenance', ev: 'e4',
        p: 'An overloaded transformer with harmonics is relieved before the oil ages.', c: ['Oil temperature | > | 80 °C', 'Current THD | > | 8 %'], lg: 'AND',
        do: 'Finds the feeders that loaded the transformer and the harmonic source, and checks the filter state.', act: 'Load move plan and a filter check work order.' }),
      W('alert', 'Billet exit over-heat → pyrometer check and power trim', { ag: 'Furnace Energy Agent', flow: 'setpoint', dom: 'energy', ev: 'e5',
        p: 'An induction heater that over-heats the billet wastes energy and makes scale.', c: ['Billet exit temperature | > | set + 40 °C'], dur: '30 min',
        do: 'Compares the two pyrometers, the heater power and the scale seen by the forging camera.', act: 'Pyrometer cleaning job and a power trim notice.' }),
      W('vision', 'Sprocket camera: cracks at the tooth root → quench check', { src: 'vision', ag: 'Vision Quality Agent', flow: 'hold', dom: 'quality',
        p: 'Cracks found by the camera are traced to the induction quench before more sprockets are hardened.', c: ['Crack rejects | > | 3 times the 7-day average'], dur: '20 min',
        do: 'Links the cracked parts to the induction machine and reads its quench flow and coil power.', act: 'Parts of the suspect hour on hold and a quench check job.' }),
      W('vision', 'Pitch gauge drift → assembly press check', { src: 'vision', ag: 'Vision Quality Agent', flow: 'hold', dom: 'quality',
        p: 'A drift in chain length is caught on the line, not in the customer audit.', c: ['Mean length error | > | 0.2 mm for 10 chains'],
        do: 'Finds the change point and links it to the press force and the pin and bush lots.', act: 'Chains of the drift held and a press setting check.' }),
      W('business', 'Production plan change → furnace and load plan', { src: 'erp', ag: 'Energy Agent', flow: 'plan', dom: 'energy',
        p: 'Furnace starts and heavy loads follow the plan and the tariff, so the plant stays under contract demand.', c: ['Production plan for tomorrow | changes by more than | 10 %'],
        do: 'Forecasts the demand in 15-minute blocks and moves furnace starts out of the peak tariff hours.', act: 'Load plan to the shift in-charges.' }),
      W('external', 'Grid outage notice → DG and furnace plan', { sys: 'TANGEDCO outage notice', ag: 'Energy Agent', ag2: 'Power Quality Agent', flow: 'plan', dom: 'energy',
        p: 'A planned outage becomes a DG plan that keeps the furnaces safe, not a lost shift.', c: ['Planned outage notice | received for | the plant feeder'],
        do: 'Sizes the DG load for the furnaces and the quench, and lists the loads to shed.', do2: 'Lists the electrical jobs that need this outage.', act: 'Outage plan to the plant and a DG checklist.' }),
      W('external', 'High wind or low sun forecast → renewable and grid plan', { src: 'weather', ag: 'ESG Agent', flow: 'plan', dom: 'energy',
        p: 'The plants use more wind and solar energy when it is available.', c: ['Forecast wind or irradiance | changes by more than | 25 %'],
        do: 'Forecasts the solar and wind energy of the next day by plant and matches flexible loads to it.', act: 'Load plan for the furnaces and compressors.' }),
    ],
  },
  ems: {
    own: { maintenance: 'Electrical head', production: 'Utilities manager', energy: 'Energy manager' },
    wf: [['kpi', null, 'notify', 'energy'], ['alert', 'm1', 'wo', 'maintenance'], ['kpi', 'm3', 'setpoint', 'energy'], ['alert', 'm5', 'wo', 'energy']],
    x: [
      W('business', 'Electricity bill received → reconciliation', { rate: 2, src: 'tariff', ag: 'Demand & Tariff Agent', flow: 'report', dom: 'energy', art: ['xlsx', 'energy'],
        p: 'Every bill is recomputed from the plant’s own meters before it is paid.', c: ['Utility bill | received for | the month'],
        do: 'Recomputes the bill from 15-minute meter data: energy, demand, PF incentive and time-of-day slabs.', act: 'Reconciliation sheet; claim note if the gap is above ₹10,000.' }),
      W('business', 'Production plan change → utility running plan', { src: 'erp', ag: 'Energy Optimisation Agent', flow: 'plan', dom: 'energy',
        p: 'Compressors, chillers and boilers follow tomorrow’s plan, not yesterday’s.', c: ['Production plan for tomorrow | changes by more than | 15 %'],
        do: 'Forecasts air, chilled water and steam demand for the new plan and picks the machines to run.', act: 'Utility running plan to the shift.' }),
      W('vision', 'Thermography survey image → hot joint grading', { sys: 'Thermography survey (uploaded images)', ag: 'Utility Asset Health Agent', flow: 'wo', dom: 'maintenance',
        p: 'Each thermal image is graded and joined with the feeder load at that time.', c: ['Joint temperature rise over ambient | > | 40 °C', 'Phase-to-phase difference | > | 15 °C'], lg: 'OR',
        do: 'Grades each hot spot and joins it with the feeder load at the time of the image.', act: 'Work orders by panel, with the shutdown each one needs.' }),
      W('kpi', 'Power factor forecast below incentive slab', { ag: 'Power Quality Agent', flow: 'setpoint', dom: 'energy', asset: 'APFC-01',
        p: 'Protects the PF incentive before the billing cycle closes.', c: ['Month-to-date power factor | < | 0.992', 'Days left in the billing cycle | < | 10'], lg: 'AND',
        do: 'Finds the feeders and hours that pull PF down and checks the APFC stages and the harmonic filter.', act: 'APFC target change notice.' }),
      W('external', 'Grid outage notice → DG and load plan', { sys: 'MSEDCL outage notice', ag: 'Demand & Tariff Agent', ag2: 'Utility Asset Health Agent', flow: 'plan', dom: 'energy',
        p: 'A planned outage becomes a DG plan and a maintenance window.', c: ['Planned outage notice | received for | the 33 kV feeder'],
        do: 'Sizes the DG load, fuel and the loads to shed for the outage window.', do2: 'Lists the electrical jobs that need this outage.', act: 'Outage plan to utilities and block heads; DG checklist opened.' }),
      W('external', 'Heat-wave forecast → chiller plan', { src: 'weather', ag: 'Energy Optimisation Agent', flow: 'plan', dom: 'energy',
        p: 'Sets the chiller sequence and cleaning jobs before the peak days.', c: ['Forecast wet-bulb temperature | > | 27 °C'], dur: '3 days',
        do: 'Forecasts cooling load and kW/TR for each chiller combination at the forecast wet-bulb.', act: 'Chiller sequence and condenser cleaning plan to utilities.' }),
    ],
  },
  power: {
    own: { maintenance: 'Maintenance head', production: 'O&M head', energy: 'Performance cell head' },
    wf: [['alert', 'p1', 'notify', 'production'], ['alert', 'p3', 'wo', 'production'], ['kpi', 'p5', 'notify', 'energy'], ['alert', 'p4', 'wo', 'maintenance']],
    x: [
      W('business', 'Coal rake result posted → mill and air plan', { src: 'lims', ag: 'Coal & Combustion Agent', flow: 'setpoint', dom: 'production',
        p: 'Combustion is set for the new coal before it reaches the mills.', c: ['Coal lab result | posted for | a new rake', 'GCV or moisture | differs by more than | 5 % from bunkered coal'], lg: 'AND',
        do: 'Predicts mill loading, PA flow, flue gas temperature and unburnt carbon for the new coal.', act: 'Mill outlet temperature and excess O₂ change notice.' }),
      W('business', 'APM alert → cross-check and work order', { src: 'apm', ag: 'Equipment Health Agent', flow: 'wo', dom: 'maintenance',
        p: 'APM alerts are checked against DCS and vibration data, so only real ones become work.', c: ['APM alert | severity ≥ | 3'],
        do: 'Checks the APM alert against DCS and vibration data to drop false alarms, and adds the probable cause.', act: 'Work order in SAP PM for the next load-reduction window.' }),
      W('vision', 'Unburnt carbon lab result high → mill fineness check', { src: 'lims', ag: 'Coal & Combustion Agent', flow: 'setpoint', dom: 'quality',
        p: 'A high unburnt carbon sample is tied to the mill and classifier that caused it.', c: ['Fly ash unburnt carbon | > | 1.8 %'], dur: '2 samples in a row',
        do: 'Compares mill outlet temperatures, classifier speeds and air-fuel ratio by mill with the sample.', act: 'Classifier and mill outlet temperature advice; PF fineness sample request.' }),
      W('kpi', 'Net heat rate deviation → loss breakdown', { ag: 'Performance Agent', flow: 'notify', dom: 'energy',
        p: 'Splits a heat rate gap into controllable losses with ₹ per hour.', c: ['Net heat rate deviation from HMBD | > | 25 kcal/kWh'], dur: '4 h at stable load',
        do: 'Splits the deviation into condenser, spray, excess air, APH and auxiliary power using HMBD design values.', act: 'Loss card to the shift in-charge with ₹ per hour.' }),
      W('external', 'Backing-down instruction → part-load running plan', { rate: 11, sys: 'SLDC schedule revision', ag: 'Auxiliary Power Agent', flow: 'plan', dom: 'energy',
        p: 'Part load is run with the fewest drives and the right sliding pressure.', c: ['Schedule revision | load below | 70 MW'],
        do: 'Picks the mills, fans and pumps to stop for the new load, and the sliding-pressure setpoint.', act: 'Part-load running plan to the control room.' }),
      W('external', 'Wet-bulb forecast → cooling tower cells', { src: 'weather', ag: 'Auxiliary Power Agent', flow: 'notify', dom: 'energy',
        p: 'Runs only the cooling tower cells the night needs.', c: ['Forecast wet-bulb temperature | < | 21 °C tonight'],
        do: 'Balances fan power saved against the vacuum lost for each cell count.', act: 'Cell plan card to the shift in-charge.' }),
    ],
  },
  chemicals: {
    maint: 'Utilities Agent',
    own: { maintenance: 'Engineering head', production: 'Production head', energy: 'Utilities in-charge' },
    wf: [['kpi', 'ch1', 'setpoint', 'production'], ['business', 'ch4', 'hold', 'quality'], ['chain', null, 'plan', 'production'], ['alert', 'ch5', 'wo', 'energy']],
    g: { shutdown: { n: 'Campaign changeover job list', ask: 'Prepare the job list for the next campaign changeover in block B' } },
    x: [
      W('business', 'Process order released → golden recipe and utility check', { rate: 57, src: 'erp', ag: 'Golden Batch Agent', flow: 'notify', dom: 'production',
        p: 'A new batch starts with its golden envelope loaded and utilities checked.', c: ['Process order (PP-PI) | status = | Released'],
        do: 'Loads the golden envelope for the product and checks brine, vacuum and steam margin against the batches already running.', act: 'Pre-charge checklist opened; sequence advice if a utility is short.' }),
      W('business', 'Raw material lot with new CoA → charge adjustment', { src: 'erp', ag: 'Yield Agent', flow: 'setpoint', dom: 'production',
        p: 'Charge quantities follow the real assay of the lot.', c: ['Goods receipt | new lot of | chloroacetyl chloride or amine', 'CoA assay | differs by more than | 0.5 %'], lg: 'AND',
        do: 'Recomputes the charge quantities for the assay, and the expected yield.', act: 'Charge quantity change through change control.' }),
      W('vision', 'Glass-lining spark test fail → repair and re-routing', { rate: 1, sys: 'Inspection record (SAP PM)', ag: 'Utilities Agent', flow: 'wo', dom: 'maintenance',
        p: 'A failed lining test is planned around the batches that need the reactor.', c: ['Spark test | = | Fail on any reactor'],
        do: 'Checks the batch plan, the corrosion risk of the next products and spare reactor availability.', act: 'Repair work order and batch re-routing.' }),
      W('external', 'Heat-wave forecast → brine and cooling water plan', { sys: IMD, ag: 'Utilities Agent', flow: 'plan', dom: 'energy',
        p: 'Staggers the phases that need brine when cooling margin will be short.', c: ['Forecast ambient maximum | > | 41 °C for 3 days'],
        do: 'Estimates brine and cooling water margin for the phases in the plan.', act: 'Batch sequence advice: stagger crystallisers and reactors.' }),
    ],
  },
  textiles: {
    maint: 'Asset Health Agent',
    own: { maintenance: 'Engineering head', production: 'Spinning manager', quality: 'Quality head', energy: 'Utilities in-charge', reporting: 'Plant head', safety: 'Safety officer' },
    wf: [['alert', 'tx1', 'setpoint', 'production'], ['alert', 'tx2', 'hold', 'quality'], ['alert', 'tx3', 'wo', 'maintenance'], ['vision', null, 'notify', 'quality']],
    g: { shutdown: { n: 'Spin pack and filter change plan on request', ask: 'Prepare the spin pack and quench filter change plan for POY line 1 this week' } },
    x: [
      W('business', 'Sales order with a new merge → product change plan', { rate: 9, src: 'erp', ag: 'Spinning Process Agent', flow: 'plan', dom: 'production',
        p: 'A product change is planned with the least transition waste and no merge mix-up.', c: ['Sales order | released for | a denier or merge that is not running', 'Dispatch date | within | 7 days'], lg: 'AND',
        do: 'Picks the line and positions, the changeover sequence, the paper tube colour of the merge and the transition waste expected.', act: 'Changeover plan to the spinning manager; tube colour and merge sent to the inspection station.' }),
      W('business', 'Lab dye test fails for a lot → hold and trace', { rate: 4, src: 'lims', ag: 'Texturising Agent', flow: 'hold', dom: 'quality',
        p: 'A dye-ability failure is traced to machine, positions and hours before the lot is dispatched.', c: ['Dye uptake | outside | 97 to 103 % of standard'],
        do: 'Traces the packages of the lot to machine, positions and doff time, and reads the heater, D/Y ratio and T2 history of those hours.', act: 'Quality hold on the pallets in scope; list of positions to check.' }),
      W('vision', 'Wrong tube colour at inspection → merge stop', { rate: 3, src: 'vision', ag: 'Quality & Vision Agent', flow: 'hold', dom: 'quality',
        p: 'No package of a wrong merge reaches a carton.', c: ['Tube colour read | does not match | the merge of the line'],
        do: 'Stops the package at the diverter, reads the barcode and finds the creel or doff trolley it came from.', act: 'Package diverted; alert to the packing in-charge with the snapshot.' }),
      W('vision', 'Smoke seen in the godown or blow room → fire response', { rate: 1, src: 'vision', ag: 'Quality & Vision Agent', flow: 'notify', dom: 'safety',
        p: 'A fire in cartons or cotton is seen in seconds, before the smoke detector reacts.', c: ['Smoke and fire score | > | 30 on any camera', 'Score stays high | for | 10 s'], lg: 'AND',
        do: 'Saves the clip, names the bay and the nearest hydrant, and checks which people are in the zone.', act: 'Siren in the zone and call to the fire team and the safety officer.' }),
      W('vision', 'Carton label does not match the lot → loading stop', { rate: 2, src: 'vision', ag: 'Quality & Vision Agent', flow: 'hold', dom: 'quality',
        p: 'A mixed lot is stopped at the loading bay, not found by the customer.', c: ['Label OCR lot or merge | not equal to | the delivery order', 'Carton count | not equal to | the delivery order'], lg: 'OR',
        do: 'Compares each label read with the delivery order and marks the cartons that differ.', act: 'Loading stopped for the pallet; list of cartons to the dispatch in-charge.' }),
      W('kpi', 'A-grade forecast below target for the month → loss plan', { ag: 'Daily Promoter Briefing Agent', flow: 'report', dom: 'reporting',
        p: 'Promoters see the grade gap in rupees while the month can still be corrected.', c: ['Forecast A grade for the month | < | 96 %'],
        do: 'Splits the gap by line, defect class and cause, and values it at the price gap between A and B grade.', act: 'One-page loss plan in the morning briefing.' }),
      W('external', 'Heat and low humidity forecast → humidification plan', { sys: IMD, ag: 'Energy & Utilities Agent', flow: 'plan', dom: 'energy',
        p: 'Humidity in the ring frame shed is held when the weather turns dry.', c: ['Forecast ambient maximum | > | 39 °C', 'Forecast humidity | < | 25 %'], lg: 'AND',
        do: 'Estimates the spray water, fan and chiller load needed to hold 52 to 55 % in each department.', act: 'Humidification and chiller plan to the utilities in-charge.' }),
    ],
  },
  cables: {
    maint: 'Asset Health Agent',
    own: { maintenance: 'Engineering head', production: 'Extrusion manager', quality: 'Quality head', energy: 'Utilities head', reporting: 'Plant head', safety: 'Safety officer' },
    wf: [['alert', 'cb1', 'setpoint', 'production'], ['alert', 'cb4', 'hold', 'quality'], ['alert', 'cb5', 'wo', 'maintenance'], ['vision', null, 'notify', 'quality']],
    g: { shutdown: { n: 'Rolling mill roll and bearing change plan on request', ask: 'Prepare the roll change and stand 7 bearing change plan for the rod mill this week' } },
    x: [
      W('business', 'Sales order with a new cable size → tooling and changeover plan', { rate: 8, src: 'erp', ag: 'Extrusion Give-away Agent', flow: 'plan', dom: 'production',
        p: 'A size change is planned with the correct tip and die and the least start-up scrap.', c: ['Sales order | released for | a size that is not on a line', 'Dispatch date | within | 10 days'], lg: 'AND',
        do: 'Picks the line, the tip and die, the compound and the thickness target, and estimates the start-up scrap.', act: 'Changeover plan to the extrusion manager; print text and target sent to the line.' }),
      W('business', 'Routine test fails for a drum → hold and trace', { rate: 3, src: 'lims', ag: 'Quality & Vision Agent', flow: 'hold', dom: 'quality',
        p: 'A failed drum is traced to line, compound lot and hours before more drums are dispatched.', c: ['HV or partial discharge test | result is | fail'],
        do: 'Traces the cores of the drum to the insulation line, the compound lot and the hours, and reads spark faults and melt pressure of those hours.', act: 'Quality hold on the drums in scope; list of checks for the line.' }),
      W('vision', 'Broken wire at the closing die → strander stop', { rate: 5, src: 'vision', ag: 'Drawing & Stranding Agent', flow: 'notify', dom: 'production',
        p: 'A conductor with a missing wire is stopped at the strander, not found at the resistance test.', c: ['Wires seen at the closing die | < | wires of the construction'],
        do: 'Stops the strander, names the cage and bobbin, and reads the tension history of that bobbin.', act: 'Alert to the operator and the drawing manager with the snapshot.' }),
      W('vision', 'Drum label does not match the order → loading stop', { rate: 2, src: 'vision', ag: 'Quality & Vision Agent', flow: 'hold', dom: 'quality',
        p: 'A wrong drum is stopped at the loading bay, not found at the customer site.', c: ['Label OCR drum or order | not equal to | the delivery order'],
        do: 'Compares each drum label with the delivery order and finds the yard row of the correct drum.', act: 'Loading stopped for that drum; correct drum and row to the dispatch in-charge.' }),
      W('vision', 'Person in a rotating-cage zone → machine alarm', { rate: 2, src: 'vision', ag: 'Quality & Vision Agent', flow: 'notify', dom: 'safety',
        p: 'Nobody is near a strander or armouring cage while it turns.', c: ['Person | inside | the marked cage zone', 'Cage | is | running'], lg: 'AND',
        do: 'Saves the clip, names the machine and the shift, and counts the entries of the week.', act: 'Alarm at the machine panel and message to the safety officer.' }),
      W('kpi', 'Give-away forecast above target for the month → loss plan', { ag: 'Daily Management Briefing Agent', flow: 'report', dom: 'reporting',
        p: 'The directors see the compound and metal given away in rupees while the month can still be corrected.', c: ['Forecast give-away for the month | > | 4.5 %'],
        do: 'Splits the gap by line, order and cause, and values it at the compound price.', act: 'One-page loss plan in the morning briefing.' }),
      W('external', 'High humidity forecast → compound drying plan', { sys: IMD, ag: 'Extrusion Give-away Agent', flow: 'plan', dom: 'quality',
        p: 'Compound stays dry in the monsoon, so spark faults do not rise.', c: ['Forecast humidity | > | 80 %', 'Forecast | for | 2 days or more'], lg: 'AND',
        do: 'Estimates the moisture pick-up of the open compound lots and sets the dryer time and temperature for each line.', act: 'Drying plan and sealed-bag rule to the extrusion manager and the stores.' }),
    ],
  },
  logbook: {
    maint: 'Maintenance Workflow Agent',
    own: { maintenance: 'Maintenance head', production: 'Production head', quality: 'QC head', reporting: 'Plant head' },
    /* the seven entry-driven workflows of the digital logbook: most start from a form, not from a live alert */
    wf: [['alert', 'e1', 'wo', 'maintenance'], ['form', 'e2', 'wo', 'maintenance'], ['form', 'e4', 'wo', 'maintenance'], ['vision', 'e3', 'hold', 'quality'], ['form', null, 'notify', 'production'], ['kpi', 'e5', 'notify', 'reporting'], ['form', null, 'notify', 'safety']],
    x: [
      W('external', 'Customer audit notice → records pack', { ag: 'Logbook Compliance Agent', flow: 'notify', dom: 'reporting',
        p: 'Audit records are ready before the auditor asks for them.', c: ['Customer or IATF audit notice | received for | a part family', 'Audit date | within | 14 days'], lg: 'AND',
        do: 'Collects logsheets, PM checklists, lab records and RCA entries for the lots in scope, and lists any missed or late entries with their reason.', act: 'Records pack saved to the Artefactory and sent to the quality head.' }),
      W('external', 'Roster change from HR → reassign entries due', { ag: 'Logbook Compliance Agent', flow: 'notify', dom: 'production',
        p: 'No entry is missed because the person rostered is absent.', c: ['Shift roster | changed for | an operator or technician with entries due'],
        do: 'Finds the entries due for that person this shift and the qualified people present.', act: 'Entries reassigned and the supervisor told.' }),
    ],
  },
  safety: {
    allSafety: true, skip: ['rul'],
    own: { maintenance: 'Security systems engineer', production: 'EHS head', safety: 'EHS head', quality: 'EHS head' },
    wf: [['vision', 's1', 'notify', 'safety'], ['vision', 's2', 'notify', 'safety'], ['vision', 's4', 'notify', 'safety'], ['alert', 's6', 'wo', 'maintenance']],
    g: { shutdown: { n: 'Safety committee pack on request', ask: 'Prepare the pack for Thursday’s safety committee',
      do: 'Collects violations, near misses, repeat groups, actions closed and camera health for the month.', act: 'Review deck saved to the Artefactory and sent to the committee.', art: ['report', 'daily'] } },
    x: [
      W('vision', 'Forklift–pedestrian proximity → near-miss record', { src: 'edge', ag: 'Zone & Intrusion Agent', flow: 'notify', dom: 'safety', ev: 's5',
        p: 'A near miss on a forklift aisle is recorded with its clip and its cause.', c: ['Person within 3 m of | a moving forklift | ', 'Forklift speed | > | 6 km/h'], lg: 'AND',
        do: 'Saves the clip, checks whether the walkway was blocked and counts repeats for the aisle and shift.', act: 'Near-miss report opened for the stores supervisor.' }),
      W('vision', 'Crowding at a gate → open a second lane', { src: 'edge', ag: 'Zone & Intrusion Agent', flow: 'notify', dom: 'safety', ev: 's3',
        p: 'Crowding at shift change is seen early and a lane is opened.', c: ['Head count in the zone | > | limit', 'Shift change | within | 20 min'], lg: 'AND',
        do: 'Checks turnstile status and the queue growth rate.', act: 'Alert to the gate guard and the time office.' }),
      W('business', 'Contractor work order released → induction and permit check', { src: 'erp', ag: 'Contractor Safety Agent', flow: 'plan', dom: 'safety',
        p: 'No contractor group starts work with induction or certificate gaps.', c: ['Service order | released for | a contractor group', 'Workers without valid induction | > | 0'], lg: 'AND',
        do: 'Matches the gate pass list with HR induction, medical and height-work certificates.', act: 'Gate block for workers with gaps; list to the contracts cell.' }),
      W('business', 'Incident logged in EHS system → evidence pack', { rate: 6, src: 'ehs', ag: 'Zone & Intrusion Agent', flow: 'notify', dom: 'safety',
        p: 'Every incident gets its video, people and permits attached within minutes.', c: ['Incident or first-aid case | logged in | the EHS system'],
        do: 'Pulls the clips 10 minutes before and after from the nearest cameras, the people on site and the open permits.', act: 'Evidence pack attached to the incident, faces blurred.' }),
      W('kpi', 'Repeat violations by one group → escalation', { ag: 'Contractor Safety Agent', flow: 'hold', dom: 'safety',
        p: 'A group that repeats the same violation is escalated under its contract.', c: ['Repeat violations, same group and rule | ≥ | 3 in 7 days'],
        do: 'Lists the violations with clips, the supervisor on duty and the induction status of the group.', act: 'Contractor notice under the safety clause.' }),
      W('external', 'Storm or lightning warning → outdoor and height work', { sys: IMD, ag: 'Contractor Safety Agent', flow: 'notify', dom: 'safety',
        p: 'Height and crane work stops before the weather arrives.', c: ['Wind gust forecast | > | 40 km/h', 'Lightning warning | issued within | 10 km'], lg: 'OR',
        do: 'Lists open height-work and crane permits and the outdoor contractor groups.', act: 'Stop-work advice to permit issuers; alert to supervisors.' }),
    ],
  },
  'sheet-vision': {
    own: { maintenance: 'Instrumentation head', production: 'Mill operations head', quality: 'Head of quality' },
    wf: [['vision', 'sv1', 'wo', 'quality'], ['vision', null, 'hold', 'quality'], ['alert', 'sv2', 'setpoint', 'production'], ['alert', 'sv4', 'wo', 'maintenance']],
    g: { shutdown: { n: 'Roll change and camera cleaning job list', ask: 'Prepare the job list for the next roll change on the tandem mill' } },
    x: [
      W('vision', 'Edge cracks on strip → trimmer check and re-trim', { src: 'vision', ag: 'Surface Defect Agent', flow: 'wo', dom: 'quality', ev: 'sv5',
        p: 'Edge cracks are classified, measured against trim width and tied to knife life.', c: ['Edge cracks | > | 3 per 100 m', 'Alloy | = | AA5052 or harder'], lg: 'AND',
        do: 'Classifies the images, checks crack depth against trim width and reads the knife life.', act: 'Knife change request and a re-trim list for the flagged coils.' }),
      W('business', 'Customer claim logged → trace to coil images', { rate: 9, src: 'erp', ag: 'Quality Cost Agent', flow: 'plan', dom: 'quality',
        p: 'A claim is answered with the inspection map of the coil, and missed defects go back to the model.', c: ['Customer complaint | logged with | a coil number'],
        do: 'Opens the inspection map of the coil, finds the defect at the claimed position and checks whether it was graded or missed.', act: 'Claim note with images: accept, reject or share. Missed defects go to model retraining.' }),
      W('business', 'Coil allocated to an order → surface class check', { src: 'mes', ag: 'Coil Grading Agent', flow: 'hold', dom: 'quality',
        p: 'A coil below the order surface class is caught at allocation, not at the customer.', c: ['Coil | allocated to | an order with surface class A', 'Graded class | below | order class'], lg: 'AND',
        do: 'Compares the graded defect map with the order surface class and the end use.', act: 'Hold and re-allocation proposal to planning.' }),
      W('kpi', 'False reject above limit → model threshold review', { ag: 'Vision Health Agent', flow: 'setpoint', dom: 'quality',
        p: 'Good coils held by mistake are traced to the defect class and camera that over-calls.', c: ['False reject (good coil held) | > | 2 %'], dur: '7 days',
        do: 'Audits held coils released without rework and finds the defect class and camera that over-calls.', act: 'Threshold change notice; new model version runs in shadow first (P-09).' }),
      W('external', 'Hot band supplier change → incoming surface baseline', { sys: 'Supplier mill certificate', ag: 'Surface Defect Agent', flow: 'notify', dom: 'quality',
        p: 'A new supplier’s surface is measured from its first coils.', c: ['Hot band supplier | changes for | a campaign'],
        do: 'Compares the defect density of the first 10 coils with the supplier baseline.', act: 'Supplier surface report to purchase and QA.' }),
    ],
  },
  conveyor: {
    own: { maintenance: 'Head of mechanical maintenance', production: 'Head RMHS', energy: 'Energy manager', quality: 'Belt cell in-charge' },
    wf: [['vision', 'cv1', 'wo', 'maintenance'], ['vision', 'cv2', 'notify', 'maintenance'], ['alert', 'cv3', 'wo', 'maintenance'], ['vision', 'cv5', 'wo', 'maintenance']],
    x: [
      W('vision', 'Spillage or chute build-up → clean-up and cause', { src: 'vision', ag: 'Throughput & Spillage Agent', flow: 'wo', dom: 'production',
        p: 'Spillage is tied to its cause at the transfer, so the clean-up is not repeated.', c: ['Spillage area under a transfer | > | 2 m²', 'Chute build-up | > | 40 % of opening'], lg: 'OR',
        do: 'Checks belt loading, mistracking and skirt condition at the transfer.', act: 'Housekeeping job and skirt adjustment notification.' }),
      W('business', 'Spare below minimum with open defects → purchase request', { rate: 3, src: 'erp', ag: 'Asset Health Agent', flow: 'pr', dom: 'maintenance',
        p: 'Idler and belt stock follows the open defect list.', c: ['Stock of idler rolls or belt | < | minimum', 'Open defects that need the spare | ≥ | 1'], lg: 'AND',
        do: 'Forecasts consumption from the open defect register and the lead time.', act: 'Purchase requisition with the consumption forecast.' }),
      W('kpi', 'Empty running and specific energy drift', { ag: 'Conveyor Energy Agent', flow: 'notify', dom: 'energy',
        p: 'Belts that run empty or lightly loaded are found against the route sequence.', c: ['Belt running empty | > | 20 min per shift', 'Specific energy of conveying | > | 3.5 kWh/t'], lg: 'OR',
        do: 'Finds belts running empty or lightly loaded against the route sequence.', act: 'Sequence advice to the RMHS control room.' }),
      W('external', 'Rake arrival notice → tippler and route readiness', { rate: 45, sys: 'Railway FOIS notice', ag: 'Throughput & Spillage Agent', flow: 'plan', dom: 'production',
        p: 'The route is ready before the rake arrives, and demurrage risk is seen early.', c: ['Rake | expected within | 6 h'],
        do: 'Checks the route for open defects, stock-yard space and belts under restriction.', act: 'Route plan to the RMHS control room; demurrage risk flagged.' }),
      W('external', 'Heavy rain forecast → wet ore plan', { sys: IMD, ag: 'Throughput & Spillage Agent', flow: 'plan', dom: 'production',
        p: 'Feed rates and patrols are set for wet fines before chutes jam.', c: ['Rain forecast, 24 h | > | 50 mm'],
        do: 'Lists the chutes that jam with wet fines and the belts with a slip history.', act: 'Reduced feed rates and a patrol plan.' }),
    ],
  },
  battery: {
    own: { production: 'Plant head', maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Energy manager', safety: 'EHS head' },
    wf: [['alert', 'bt1', 'wo', 'quality'], ['alert', 'bt2', 'setpoint', 'quality'], ['alert', 'bt3', 'notify', 'quality'], ['alert', 'bt4', 'wo', 'maintenance'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('business', 'Lot fails the K-value check → genealogy and machine hold', { src: 'cycler', ag: 'Cell Quality Agent', flow: 'wo', dom: 'quality', ev: 'bt1',
        p: 'A lot with high self-discharge is traced to its machine before more cells are made on it.', c: ['Cells above the K-value limit in a lot | > | 1.5 %'],
        do: 'Joins the failed cells to their rolls, slit lanes and stacks in the MES and finds the common machine.', act: 'Knife change job, roll hold and extended ageing to the quality head.' }),
      W('vision', 'Burr camera above 7 µm → knife change', { src: 'vision', ag: 'Cell Quality Agent', flow: 'wo', dom: 'maintenance',
        p: 'Knives are changed on burr height, before the burrs reach the cells.', c: ['Burr height | > | 7 µm', 'Knife running length | > | 1,500 km'], lg: 'OR',
        do: 'Checks the burr trend against the knife running length and lists the rolls slit since 7 µm.', act: 'Knife change job and roll list for a burr scan.' }),
      W('alert', 'Coating lane Cpk below 1.33 → die trim', { src: 'beta', ag: 'Coating Quality Agent', flow: 'setpoint', dom: 'quality', ev: 'bt2',
        p: 'Loading stays in band in every lane, so cells stay inside the N/P ratio.', c: ['Lane loading Cpk | < | 1.33'], dur: '1 shift',
        do: 'Reads the beta gauge profile and separates die, slurry and speed causes.', act: 'Die bolt trim and lane hold to the electrode shift.' }),
      W('alert', 'Dry room dew point above −40 °C → door action and bake list', { src: 'bms', ag: 'Dry Room Agent', flow: 'notify', dom: 'quality', ev: 'bt3',
        p: 'Stacks that met wet air are baked before they are sealed.', c: ['Dew point | > | −40 °C', 'Airlock doors open together | > | 60 s'], lg: 'OR',
        do: 'Finds the door or dehumidifier behind the rise and lists the stacks made in the room since then.', act: 'Bake list to the vacuum ovens and a door action to the shift.' }),
      W('alert', 'Formation channels out above 40 in a bank → repair plan', { src: 'cycler', ag: 'Formation Agent', flow: 'wo', dom: 'maintenance', ev: 'bt4',
        p: 'Formation does not become the bottleneck for want of channels.', c: ['Channels out of service in a bank | > | 40'],
        do: 'Groups faults by rack and power module and estimates the cells lost per day.', act: 'Module swap and pin change jobs with the spares.' }),
      W('vision', 'Weld spatter above 1.5 per module → optics check', { src: 'vision', ag: 'Module Line Agent', flow: 'wo', dom: 'quality', ev: 'bt5',
        p: 'Laser welds stay strong and clean, so no module fails EOL for a weak busbar.', c: ['Spatter per module | > | 1.5', 'Busbar weld resistance | > | 55 µΩ'], lg: 'OR',
        do: 'Compares laser power at the part with the set power and checks the cover glass count.', act: 'Cover glass change and re-weld list to the module line.' }),
      W('kpi', 'NMP recovery below 98.5 % → chiller and condenser check', { ag: 'Utilities & NMP Agent', flow: 'setpoint', dom: 'energy', ev: 'bt6',
        p: 'NMP is recovered, not lost to the stack.', c: ['NMP recovery | < | 98.5 %'], dur: '2 h',
        do: 'Checks condenser temperature and the chiller that feeds it and prices the NMP lost.', act: 'Cross-over to the other chiller and a repair job.' }),
      W('business', 'LFP and NMP price change → scrap re-priced', { src: 'erp', ag: 'Cell Quality Agent', flow: 'report', dom: 'production',
        p: 'The value of every scrapped cell and kilogram of NMP follows the material price.', c: ['LFP or NMP price | changes by more than | 5 %'],
        do: 'Re-prices scrap and losses and re-ranks the open actions.', act: 'Updated loss list to the plant head.' }),
      W('external', 'Peak tariff notice → formation load plan', { rate: 2, sys: 'TNSLDC peak notice', ag: 'Formation Agent', flow: 'plan', dom: 'energy',
        p: 'Formation charge steps move out of peak hours with the same cells formed per day.', c: ['Peak tariff window | announced for | tomorrow'],
        do: 'Plans charge and discharge steps across banks so discharge feeds charge in peak hours.', act: 'Bank schedule to the formation shift.' }),
    ],
  },
  bottling: {
    own: { production: 'Production head', maintenance: 'Maintenance head', quality: 'QA head', energy: 'Energy manager', safety: 'EHS head' },
    wf: [['alert', 'bt1', 'wo', 'maintenance'], ['alert', 'bt3', 'hold', 'quality'], ['alert', 'bt6', 'hold', 'quality'], ['kpi', 'bt4', 'notify', 'energy']],
    x: [
      W('vision', 'Full bottle inspector: a group of valves below 592 ml → seal check', { src: 'vision', ag: 'Filler Performance Agent', flow: 'wo', dom: 'maintenance', ev: 'bt1',
        p: 'Valves that fill low are found by number and fixed in the next stop, before a Legal Metrology shortfall.', c: ['Mean fill of a valve | < | 592 ml', 'Low valves next to each other | ≥ | 3'], lg: 'AND', dur: '30 min',
        do: 'Ranks valves by mean fill, joins the seal kit history and the snift camera.', act: 'Seal change job for the next CIP stop and an hourly check list.' }),
      W('vision', 'Preform camera: cold band at the oven exit → lamp check', { src: 'vision', ag: 'Blow Moulder Agent', flow: 'setpoint', dom: 'quality', ev: 'bt2',
        p: 'A failed oven lamp is found from the preform image before thin bottles burst at the filler.', c: ['Preform temperature | < | 104 °C', 'Thin-wall rejects | > | 0.8 %'], lg: 'OR', dur: '15 min',
        do: 'Finds the oven zone from the height of the cold band and checks lamp currents.', act: 'Zone power change now and a lamp change at the next stop.' }),
      W('vision', 'Empty bottle inspector: dirty bottles above 2.5 % → washer check', { src: 'vision', ag: 'Bottle Washer & CIP Agent', flow: 'hold', dom: 'quality', ev: 'bt6',
        p: 'A weak wash is found from the bottles before the lab titration is due.', c: ['Dirty bottle rejects | > | 2.5 %'], dur: '30 min',
        do: 'Compares online caustic with the last titration and the dosing pump strokes.', act: 'Titration request and a line hold if caustic is below 2.0 %.' }),
      W('kpi', 'Carbonation below 3.45 volumes → line speed and pallet hold', { ag: 'Blending & Carbonation Agent', flow: 'hold', dom: 'quality', ev: 'bt3',
        p: 'Flat drink does not reach the market.', c: ['CO₂ in drink | < | 3.45 vol'], dur: '10 min',
        do: 'Finds the cause: product temperature, CO₂ pressure, ratio or meter.', act: 'Line speed change and a hold on the pallets made since the drift.' }),
      W('kpi', 'HP air leak share above 15 % → leak round', { ag: 'Compressed Air Agent', flow: 'wo', dom: 'energy', ev: 'bt5',
        p: 'Leaks on the 40 bar network are fixed before both compressors run loaded all day.', c: ['Leak share at the no-load test | > | 15 %'],
        do: 'Ranks the leaks from the ultrasonic round by cost.', act: 'Repair jobs in the next 4-hour stop.' }),
      W('business', 'Sugar lot received → dissolver set', { src: 'erp', ag: 'Water & Utilities Agent', flow: 'plan', dom: 'production',
        p: 'The dissolver is set for the colour and moisture of each sugar lot, so the syrup Brix stays in band.', c: ['Sugar lot | received with | ICUMSA and moisture results'],
        do: 'Checks the lot results against the syrup specification.', act: 'Dissolver water and temperature set to the syrup room.' }),
      W('external', 'Heat wave forecast → chiller and line plan', { rate: 2, sys: 'Weather service (IMD)', ag: 'Blending & Carbonation Agent', flow: 'plan', dom: 'energy',
        p: 'Chillers and cooling towers are ready before hot days raise the product temperature.', c: ['Forecast maximum | > | 42 °C'],
        do: 'Checks chiller capacity, cooling tower fans and the line plan for the hot hours.', act: 'Chiller and line plan to the utilities head.' }),
    ],
  },
  glass: {
    own: { production: 'Plant head', maintenance: 'Maintenance head', quality: 'QA head', energy: 'Furnace head', safety: 'Environment head' },
    wf: [['alert', 'gl2', 'wo', 'maintenance'], ['alert', 'gl3', 'setpoint', 'production'], ['alert', 'gl4', 'setpoint', 'quality'], ['alert', 'gl5', 'setpoint', 'quality']],
    x: [
      W('vision', 'Outer crown IR: hot area above 280 °C → firing shift and repair plan', { src: 'thermal', ag: 'Furnace Integrity Agent', flow: 'wo', dom: 'maintenance', ev: 'gl2',
        p: 'A thin crown is found from outside and cooled before it reaches the stop limit.', c: ['Outer crown | > | 280 °C over 1 m²', 'Crown thermocouple | > | 1,610 °C'], lg: 'OR', dur: '1 scan',
        do: 'Joins the IR scan with the thermocouples, the port firing and the campaign age.', act: 'Port firing change, cooling air and a ceramic welding job.' }),
      W('vision', 'Defect scanner: bubbles above 2 per 10 m² → batch check', { src: 'vision', ag: 'Glass Quality Agent', flow: 'setpoint', dom: 'quality', ev: 'gl4',
        p: 'Bubbles are traced back 36 hours to the batch that made them.', c: ['Bubbles | > | 2 per 10 m²'], dur: '4 h',
        do: 'Joins defect size and position with batch moisture, recipe, crown and bottom temperatures.', act: 'Water per batch or recipe change to the batch house.' }),
      W('vision', 'Snapper camera: run-off cuts on one side → lehr check', { src: 'vision', ag: 'Lehr & Cutting Agent', flow: 'setpoint', dom: 'quality', ev: 'gl5',
        p: 'Breakage on one side is fixed in the lehr, not by changing the cutting wheel.', c: ['Breakage | > | 1.5 %', 'Breaks on one side | > | 60 %'], lg: 'AND', dur: '1 h',
        do: 'Links breaks by side to lehr zone temperatures, dampers and edge stress.', act: 'Damper setting and an hourly stress check.' }),
      W('kpi', 'Checker pressure loss above 520 Pa → cleaning plan', { ag: 'Furnace Energy Agent', flow: 'plan', dom: 'energy', ev: 'gl1',
        p: 'A blocking regenerator is cleaned before it costs weeks of extra gas.', c: ['Checker pressure loss | > | 520 Pa'], dur: '1 day',
        do: 'Costs the extra gas and finds the cause of the carry-over.', act: 'Hot checker cleaning plan and a batch moisture check.' }),
      W('kpi', 'Cullet in batch below 18 % → cullet plan', { ag: 'Batch & Cullet Agent', flow: 'wo', dom: 'production', ev: 'gl6',
        p: 'Cullet stays in the batch when a crusher stops.', c: ['Cullet in batch | < | 18 %'], dur: '4 h',
        do: 'Checks crushers, cullet return and yard stock, and costs the gas and soda ash.', act: 'Crusher repair job and a yard cullet feed plan.' }),
      W('business', 'New sand lot received → water per batch', { src: 'lims', ag: 'Batch & Cullet Agent', flow: 'setpoint', dom: 'production',
        p: 'Each sand lot gets the water that keeps the batch at 3.5–4.0 % moisture.', c: ['Sand lot | posted with | moisture result'],
        do: 'Computes water per batch from sand moisture and the recipe.', act: 'Water per batch to the batch house PLC for approval.' }),
      W('external', 'Gas supplier price or nomination change → fuel plan', { rate: 2, sys: 'Gas supplier portal', ag: 'Furnace Energy Agent', flow: 'plan', dom: 'energy',
        p: 'A gas price or supply change is met with the best mix of gas, boost and cullet.', c: ['Gas price or nomination | changes by | 5 %'],
        do: 'Ranks boost power, cullet ratio and pull by cost.', act: 'Fuel plan for approval by the furnace head.' }),
    ],
  },
  carbon: {
    own: { production: 'Production head', maintenance: 'Maintenance head', quality: 'QA head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'cb1', 'setpoint', 'quality'], ['alert', 'cb2', 'wo', 'safety'], ['business', 'cb3', 'plan', 'production'], ['alert', 'cb6', 'wo', 'maintenance'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Reactor shell scan above 320 °C → load cut and reline plan', { src: 'vision', ag: 'Reactor Integrity Agent', flow: 'wo', dom: 'maintenance', ev: 'cb6',
        p: 'A thin lining is found from the shell scan and handled before the shell alarm stops the reactor.', c: ['Shell hottest point | > | 320 °C'],
        do: 'Tracks the hot band against months on the lining and estimates the date of the 400 °C stop.', act: 'Load cut, cooling air ring and reline date to the maintenance head.' }),
      W('vision', 'Pellet camera: broken pellets above 2× normal → binder check and bulk hold', { src: 'vision', ag: 'Pellet Quality Agent', flow: 'hold', dom: 'quality', ev: 'cb4',
        p: 'Soft pellets are held before they reach a bulk customer.', c: ['Broken pellets per frame | > | 2 × line average'], dur: '30 min',
        do: 'Joins the camera count with binder flow, water ratio and the lab hardness.', act: 'Hold on the bulk silo and a pump check for the shift.' }),
      W('vision', 'Stack camera: visible plume → filter compartment check', { src: 'vision', ag: 'Bag Filter & Emissions Agent', flow: 'notify', dom: 'safety',
        p: 'A visible plume is traced to a filter and a compartment before the CEMS average crosses the consent.', c: ['Plume opacity | > | 12 %'], dur: '10 min',
        do: 'Compares compartment pressure drops and the broken bag detector after each clean.', act: 'Compartment to isolate, sent to the shift in-charge.' }),
      W('kpi', 'Yield below plan for a day → cause by reactor', { ag: 'Feedstock & Yield Agent', flow: 'notify', dom: 'production',
        p: 'A yield drop is split into oil quality, recipe and reactor causes, in tonnes and rupees.', c: ['Plant yield | < | 0.570 kg/kg'], dur: '24 h',
        do: 'Compares yield by reactor with the tank feeding it and the recipe.', act: 'Loss card to the production head.' }),
      W('kpi', 'Boiler efficiency drift → soot blower and fouling check', { ag: 'Tail Gas & Power Agent', flow: 'wo', dom: 'energy', ev: 'cb5',
        p: 'Lost export is found in days, not at the month-end power bill.', c: ['Boiler efficiency | < | 79 %', 'Flue gas exit | > | 215 °C'], lg: 'OR', dur: '12 h',
        do: 'Checks the soot blower cycles and prices the lost export.', act: 'Soot blower job and wash plan to the boiler engineer.' }),
      W('business', 'Grade order change in SAP → recipe and silo plan', { src: 'erp', ag: 'Reactor & Grade Agent', flow: 'plan', dom: 'production',
        p: 'A grade change is planned so the transition off-grade is short.', c: ['Production order | changes grade on | a reactor'],
        do: 'Plans the air, oil and quench steps and the silo for the transition black.', act: 'Grade change plan to the shift.' }),
      W('business', 'Bulk customer complaint → lot trace', { src: 'erp', ag: 'Pellet Quality Agent', flow: 'report', dom: 'quality',
        p: 'A customer complaint is answered with the lot history the same day.', c: ['Customer complaint | logged for | a bulk lot'],
        do: 'Traces the lot to the reactor, pelletiser and lab results.', act: 'Lot report to the QA head and the sales team.' }),
      W('external', 'CBFS price notice → blend and buy plan', { rate: 4, sys: 'Feedstock supplier price notice', ag: 'Feedstock & Yield Agent', flow: 'plan', dom: 'production',
        p: 'Cargo choice is made on cost per tonne of carbon black, not cost per tonne of oil.', c: ['Offered cargo | has BMCI below | 128'],
        do: 'Prices the yield effect of the offered BMCI against the discount.', act: 'Buy or reject advice to procurement.' }),
      W('external', 'Grid export schedule change → boiler load plan', { rate: 2, sys: 'State load despatch notice', ag: 'Tail Gas & Power Agent', flow: 'plan', dom: 'energy',
        p: 'Export follows the schedule without venting tail gas.', c: ['Export schedule | changes for | tomorrow'],
        do: 'Plans boiler load and dryer tail gas use for the new schedule.', act: 'Boiler and turbine plan to the power plant shift.' }),
    ],
  },
  sodaash: {
    own: { production: 'Production head', maintenance: 'Maintenance head', quality: 'QA head', energy: 'Energy manager', safety: 'Environment head' },
    wf: [['alert', 'sa1', 'plan', 'production'], ['alert', 'sa3', 'setpoint', 'safety'], ['alert', 'sa2', 'setpoint', 'production'], ['alert', 'sa5', 'hold', 'quality'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('vision', 'Limestone belt camera: fines above 10 % → screen and air change', { src: 'vision', ag: 'Lime Kiln Agent', flow: 'setpoint', dom: 'production', ev: 'sa2',
        p: 'Fine stone is screened before it spoils the burning in a kiln.', c: ['Stone below 40 mm | > | 10 % of a skip'], dur: '1 h',
        do: 'Joins the size curve with the kiln CO₂, top gas and coke rate.', act: 'Screening order and air change to the kiln operator.' }),
      W('vision', 'Outfall camera: foam at the weir → ammonia check', { src: 'vision', ag: 'Ammonia Recovery Agent', flow: 'notify', dom: 'safety',
        p: 'An outfall problem is seen and traced before the sample result.', c: ['Foam at the weir | seen for | 15 min'],
        do: 'Checks ammonia in the waste of each distiller and the milk of lime flows.', act: 'Distiller to correct, sent to the process head.' }),
      W('vision', 'Ammonia area: person without respirator → stop and alert', { src: 'vision', ag: 'Ammonia Recovery Agent', flow: 'notify', dom: 'safety',
        p: 'Nobody works in the ammonia area without a respirator.', c: ['Person in the absorber zone | without | respirator'],
        do: 'Confirms with a second frame and the ammonia detector values.', act: 'Alert to the shift in-charge and the safety officer.' }),
      W('kpi', 'Steam per tonne above norm → cause by unit', { ag: 'Steam & Energy Agent', flow: 'notify', dom: 'energy', ev: 'sa4',
        p: 'Excess steam is found by unit and priced the same day.', c: ['Steam per tonne soda ash | > | 4.0 t/t'], dur: '24 h',
        do: 'Splits steam into calciners, distillers and densification and finds the unit above its norm.', act: 'Steam loss card to the energy manager.' }),
      W('kpi', 'Cooling tower approach above 6 °C → repair and summer plan', { ag: 'Steam & Energy Agent', ag2: 'Rotating Equipment Agent', flow: 'wo', dom: 'maintenance', ev: 'sa6',
        p: 'Cooling is fixed before summer limits the carbonation towers.', c: ['Approach to wet bulb | > | 6 °C'], dur: '24 h',
        do: 'Finds fans that are down and cells with fouled fill from the thermal image.', do2: 'Checks fan gearbox vibration.', act: 'Fan repair and fill cleaning plan.' }),
      W('business', 'Limestone lot received → kiln charge plan', { src: 'erp', ag: 'Lime Kiln Agent', flow: 'plan', dom: 'production',
        p: 'Each limestone lot goes to the kiln that burns it best.', c: ['Limestone lot | received from | the quarry'],
        do: 'Reads the size and chemistry of the lot and plans the kiln charge and screening.', act: 'Charge plan to the kiln shift.' }),
      W('business', 'Glass customer order → dense ash lot plan', { src: 'erp', ag: 'Product Quality Agent', flow: 'plan', dom: 'quality',
        p: 'Glass orders get lots that meet their bulk density.', c: ['Order | from | a glass customer'],
        do: 'Matches lots on hand with the customer spec and plans the unit to make them.', act: 'Lot allocation to dispatch.' }),
      W('external', 'Heat wave forecast → cooling water and tower plan', { sys: IMD, ag: 'Carbonation Tower Agent', flow: 'plan', dom: 'production',
        p: 'The tower bank is ready for warm cooling water before it comes.', c: ['Wet bulb forecast | > | 28 °C'],
        do: 'Forecasts tower outlet temperature and utilisation for the forecast wet bulb.', act: 'Wash order and cooling water plan.' }),
      W('external', 'Coal price change → steam cost re-priced', { rate: 4, sys: 'Coal supplier price notice', ag: 'Steam & Energy Agent', flow: 'report', dom: 'energy',
        p: 'The value of every steam saving follows the coal price.', c: ['Coal landed price | changes by more than | 5 %'],
        do: 'Re-prices steam per tonne and re-ranks the open steam actions.', act: 'Updated steam cost card to the energy manager.' }),
    ],
  },
  sugar: {
    own: { production: 'Manufacturing manager', maintenance: 'Chief engineer', quality: 'Chief chemist', energy: 'Cogen head', safety: 'Environment officer' },
    wf: [['alert', 'sg1', 'wo', 'maintenance'], ['alert', 'sg2', 'plan', 'energy'], ['alert', 'sg3', 'setpoint', 'quality'], ['alert', 'sg4', 'setpoint', 'energy'], ['alert', 'sg5', 'notify', 'energy'], ['form', null, 'plan', 'production'], ['kpi', null, 'notify', 'production']],
    x: [
      W('vision', 'Cane unloader camera: trash above 6 % → load deduction and circle notice', { src: 'vision', ag: 'Cane & Recovery Agent', flow: 'notify', dom: 'quality',
        p: 'Dirty cane is found at the unloader, the farmer slip gets the deduction and the circle officer gets the harvester name.', c: ['Trash and soil in cane | > | 6 %'], dur: 'each load',
        do: 'Matches the load to the cane slip, the harvester and the circle.', act: 'Deduction on the slip and a notice to the circle officer.' }),
      W('vision', 'Yard camera: more than 180 vehicles waiting → harvest slip plan', { src: 'vision', ag: 'Cane & Recovery Agent', flow: 'plan', dom: 'production',
        p: 'Cane does not wait in the yard and lose sugar; the harvest slips follow the crush rate.', c: ['Vehicles waiting | > | 180'], dur: '1 h',
        do: 'Estimates the hours of cane in the yard and the sugar lost with cane age.', act: 'Fewer harvest slips for tomorrow to the cane office.' }),
      W('vision', 'Boiler flame camera: dark or unstable flame → grate and air check', { src: 'vision', ag: 'Boiler & Cogen Agent', flow: 'notify', dom: 'energy',
        p: 'Wet bagasse or poor air is seen in the furnace before steam pressure falls.', c: ['Flame brightness | < | 70 % of normal'], dur: '10 min',
        do: 'Joins the flame image with bagasse moisture, O₂ and grate speed.', act: 'Air and grate correction to the boiler operator.' }),
      W('kpi', 'Recovery below the daily plan → loss split', { ag: 'Cane & Recovery Agent', ag2: 'Milling Extraction Agent', flow: 'report', dom: 'production',
        p: 'A recovery drop is split into cane, mill, boiling house and molasses losses the same morning.', c: ['Recovery | < | plan − 0.1 % cane'], dur: '1 day',
        do: 'Splits lost sugar into pol in bagasse, filter cake, molasses and undetermined losses.', do2: 'Adds the mill that caused the bagasse loss.', act: 'Loss split to the MD and the chief chemist.' }),
      W('kpi', 'MEE steam economy below 3.6 → tube cleaning plan', { ag: 'ZLD & Compliance Agent', flow: 'plan', dom: 'energy',
        p: 'The evaporator for spent wash keeps pace with the distillery so ZLD holds.', c: ['MEE steam economy | < | 3.6'], dur: '12 h',
        do: 'Finds the effect with fouled tubes and the days of buffer left.', act: 'Cleaning plan to the distillery manager.' }),
      W('business', 'OMC ethanol order posted → distillery plan', { src: 'erp', ag: 'Fermentation Agent', flow: 'plan', dom: 'production',
        p: 'Fuel ethanol and ENA output follow the OMC and liquor orders.', c: ['OMC supply order | posted for | the month'],
        do: 'Checks molasses stock, fermenter health and tank space against the order.', act: 'Daily draw plan for fuel ethanol and ENA.' }),
      W('business', 'Spent wash buffer above 5 days → ZLD warning', { src: 'cmms', ag: 'ZLD & Compliance Agent', flow: 'notify', dom: 'safety',
        p: 'The buffer tank never passes the CPCB storage limit.', c: ['Spent wash buffer | > | 5 days'],
        do: 'Balances spent wash made, evaporated and fired, and gives the date the limit is reached.', act: 'Warning and options to the environment officer.' }),
      W('external', 'SLDC grid curtailment notice → steam and export plan', { rate: 3, sys: 'Maharashtra SLDC notice', ag: 'Boiler & Cogen Agent', flow: 'plan', dom: 'energy',
        p: 'When export is curtailed, extra steam goes to the distillery and MEE, not to the dump condenser.', c: ['Export curtailment | announced for | the next 24 h'],
        do: 'Plans the turbine load, extraction and bagasse saving for the curtailment hours.', act: 'Load plan to the cogen shift.' }),
    ],
  },
  dairy: {
    own: { production: 'Production manager', maintenance: 'Engineering manager', quality: 'QA manager', energy: 'Engineering manager', safety: 'Safety officer' },
    wf: [['alert', 'dy1', 'wo', 'quality'], ['alert', 'dy2', 'hold', 'quality'], ['alert', 'dy3', 'setpoint', 'production'], ['alert', 'dy4', 'wo', 'energy'], ['alert', 'dy5', 'setpoint', 'production'], ['alert', 'dy6', 'notify', 'quality'], ['form', null, 'hold', 'quality']],
    x: [
      W('vision', 'Pouch camera: leaking pouches above 0.4 % → jaw check', { src: 'vision', ag: 'CIP Verification Agent', flow: 'wo', dom: 'quality',
        p: 'Leaking pouches are stopped before they reach the crates and the market.', c: ['Leaking pouches | > | 0.4 %'], dur: '15 min',
        do: 'Finds the head and the jaw with the leaks and checks the seal temperature.', act: 'Jaw job to the packing fitter; crates of that head checked.' }),
      W('vision', 'Tanker bay camera: seal broken or missing → hold the tanker', { src: 'vision', ag: 'Milk Procurement Agent', flow: 'hold', dom: 'quality',
        p: 'No milk is unloaded from a tanker with a broken seal before the tests.', c: ['Tanker seal | is | broken or missing'],
        do: 'Matches the tanker to the route and the seal record.', act: 'Hold at the bay and full platform tests.' }),
      W('vision', 'Condenser camera: spray nozzles dry → cleaning job', { src: 'vision', ag: 'Refrigeration Agent', flow: 'wo', dom: 'maintenance',
        p: 'Condensers are cleaned before the head pressure rises.', c: ['Nozzles with no spray | > | 20 %'],
        do: 'Joins the image with discharge pressure and kW per TR.', act: 'Cleaning job to the refrigeration technician.' }),
      W('kpi', 'Fat recovery below 99.2 % → loss hunt', { ag: 'Fat Balance Agent', flow: 'report', dom: 'production',
        p: 'Fat lost in the plant is found and priced the next morning.', c: ['Fat recovery | < | 99.2 %'], dur: '1 day',
        do: 'Splits the fat loss by section: separators, butter, ghee residue, CIP flush and spills.', act: 'Loss split to the production manager.' }),
      W('kpi', 'Cold room above 6 °C for 30 min → compressor plan', { ag: 'Refrigeration Agent', flow: 'plan', dom: 'energy',
        p: 'Products stay at their storage temperature and the right compressor carries the load.', c: ['Cold room temperature | > | 6 °C'], dur: '30 min',
        do: 'Finds the compressor and condenser behind the rise.', act: 'Compressor start and stock move plan.' }),
      W('business', 'Market complaint posted → trace to batch, filler and CIP', { rate: 4, src: 'erp', ag: 'CIP Verification Agent', flow: 'hold', dom: 'quality',
        p: 'Every shelf-life complaint is traced to the batch, the filler and the CIP cycle before it.', c: ['Complaint | posted for | a pouch batch code'],
        do: 'Finds the pasteuriser run, filler, CIP cycle and cold chain record of the batch.', act: 'Hold on related stock and a note to QA.' }),
      W('business', 'Society payment run → fat and SNF check', { src: 'erp', ag: 'Milk Procurement Agent', flow: 'report', dom: 'reporting',
        p: 'Farmers are paid on fat and SNF that the plant also measures.', c: ['Payment run | posted for | the 10-day cycle'],
        do: 'Compares society fat and SNF with the reception results by route.', act: 'Gap list to the procurement manager.' }),
      W('external', 'Grid outage notice in the milk shed → BMC DG plan', { rate: 6, sys: 'DGVCL outage notice', ag: 'Milk Procurement Agent', flow: 'plan', dom: 'quality',
        p: 'BMCs keep milk cold through planned outages.', c: ['Outage | announced for | villages on a route'],
        do: 'Lists the BMCs on the outage feeders and their DG test record.', act: 'DG check notice to the societies and an earlier pick-up.' }),
    ],
  },
  coalmine: {
    own: { production: 'Mine manager', maintenance: 'HEMM maintenance head', quality: 'Quality head', energy: 'Fleet manager', safety: 'Safety officer' },
    wf: [['alert', 'cm1', 'setpoint', 'production'], ['alert', 'cm2', 'wo', 'maintenance'], ['alert', 'cm6', 'notify', 'safety'], ['alert', 'cm5', 'setpoint', 'quality']],
    x: [
      W('vision', 'Belt camera: drift above 40 mm → idler and scraper job', { src: 'vision', ag: 'CHP & Conveyor Agent', flow: 'wo', dom: 'maintenance', ev: 'cm3',
        p: 'A drifting belt is fixed at the cause before it spills coal or tears its edge.', c: ['Belt edge off centre | > | 40 mm', 'Spillage | > | 3 t a shift'], lg: 'OR', dur: '30 min',
        do: 'Joins drift with idler thermal, speed and carry-back to find the cause.', act: 'Idler and scraper job in the next CHP stop.' }),
      W('vision', 'Tyre thermal gate: tyre above 85 °C → tyre bay', { src: 'vision', ag: 'Tyre & HEMM Health Agent', flow: 'wo', dom: 'maintenance',
        p: 'Hot tyres are cooled and checked before a heat separation.', c: ['Tyre temperature at the gate | > | 85 °C'],
        do: 'Matches the thermal image with TPMS pressure and the haul TKPH.', act: 'Tyre bay job and a haul change to the dispatcher.' }),
      W('vision', 'Driver fatigue camera: two alerts in a shift → rest break', { src: 'vision', ag: 'Slope & Safety Agent', flow: 'notify', dom: 'safety',
        p: 'A tired driver rests before a haul road incident.', c: ['Fatigue alerts for one driver | ≥ | 2 a shift'],
        do: 'Checks the hours on duty and the haul the driver is on.', act: 'Rest break call to the shift in-charge and a relief driver.' }),
      W('kpi', 'Silo below 40 % with a rake 2 h out → feed plan', { ag: 'Rake Loading Agent', flow: 'plan', dom: 'production', ev: 'cm4',
        p: 'Every rake finds a full silo and loads inside free time.', c: ['Silo level | < | 40 %', 'Rake ETA | < | 2 h'], lg: 'AND',
        do: 'Predicts the coal in each silo at arrival and the loading time.', act: 'Silo feed and rake placement plan to the CHP control room.' }),
      W('kpi', 'HSD per bcm above 1.05 L for a week → fleet review', { ag: 'Fleet Dispatch Agent', flow: 'report', dom: 'energy',
        p: 'Fuel per bcm stays on target by shovel and haul.', c: ['HSD per bcm | > | 1.05 L'], dur: '7 days',
        do: 'Splits fuel into haul, queue idle and payload loss.', act: 'Fuel review to the fleet manager.' }),
      W('business', 'Rake indent placed → silo and loader plan', { src: 'erp', ag: 'Rake Loading Agent', flow: 'plan', dom: 'production',
        p: 'Each indented rake has a silo, a grade and a loading slot.', c: ['Rake indent | placed | in SAP'],
        do: 'Checks silo stock, grade on the analyser and the loader plan.', act: 'Loading plan to the CHP manager.' }),
      W('business', 'CIMFR grade result below declared → claim and face review', { src: 'erp', ag: 'Coal Quality Agent', flow: 'report', dom: 'quality',
        p: 'Every grade loss is traced to the face that caused it.', c: ['Third-party grade | < | declared grade'],
        do: 'Joins the rake with the analyser and the faces that fed it.', act: 'Face review and a grade note to sales.' }),
      W('external', 'Heavy rain forecast → wall watch and pumps', { sys: IMD, ag: 'Slope & Safety Agent', flow: 'plan', dom: 'safety',
        p: 'Walls and haul roads are ready before heavy rain.', c: ['Rain forecast, 24 h | > | 40 mm'],
        do: 'Lists walls above 1 mm/day, sump levels and slippery roads.', act: 'Pump plan, radar watch and road closures to the mine manager.' }),
    ],
  },
  water: {
    own: { production: 'Operations head', maintenance: 'Maintenance head', quality: 'Quality and compliance head', energy: 'Energy manager', safety: 'Environment officer' },
    wf: [['alert', 'wt4', 'notify', 'safety'], ['alert', 'wt3', 'setpoint', 'quality'], ['alert', 'wt1', 'setpoint', 'energy'], ['alert', 'wt5', 'wo', 'maintenance']],
    x: [
      W('vision', 'Backwash camera: uneven air scour → filter overhaul', { src: 'vision', ag: 'WTP Process Agent', flow: 'wo', dom: 'maintenance', ev: 'wt2',
        p: 'A filter with a blocked lateral is fixed before its runs get short.', c: ['Dead zones in backwash | seen | 2 washes'],
        do: 'Joins the camera with run length and clean-bed head loss.', act: 'Overhaul job for the filter.' }),
      W('vision', 'Clarifier camera: floc carry-over → dose check', { src: 'vision', ag: 'Chemical Dosing Agent', flow: 'setpoint', dom: 'quality',
        p: 'Floc stays in the clarifier and out of the filters.', c: ['Floc at launder | seen | 30 min'],
        do: 'Compares dose with the jar test and raw turbidity.', act: 'Dose change advice to the WTP shift.' }),
      W('vision', 'Chlorine room camera or detector → emergency response', { src: 'vision', ag: 'WTP Process Agent', flow: 'notify', dom: 'safety',
        p: 'A chlorine leak is seen at once and the emergency plan starts.', c: ['Leak seen or detector | > | 1 ppm'], lg: 'OR',
        do: 'Names the tonner and the wind direction.', act: 'Alarm to the shift, scrubber on, SCBA team called.' }),
      W('kpi', 'Pump efficiency below 72 % for 7 days → repair case', { ag: 'Pumping & Energy Agent', flow: 'wo', dom: 'energy', ev: 'wt6',
        p: 'Pumps far from their best point are repaired where it pays.', c: ['Pump set efficiency | < | 72 %'], dur: '7 days',
        do: 'Prices the extra kW and the repair.', act: 'Repair job with the payback.' }),
      W('kpi', 'NRW up 1 point in a month → DMA leak hunt', { ag: 'Pumping & Energy Agent', flow: 'plan', dom: 'production',
        p: 'Leaks are found in the DMAs with the highest night flow.', c: ['NRW | rises | 1 point a month'],
        do: 'Ranks DMAs by night flow above legitimate use.', act: 'Leak hunt plan to the network head.' }),
      W('business', 'Member unit discharge above its agreement → notice', { src: 'amr', ag: 'ETP Compliance Agent', flow: 'report', dom: 'safety',
        p: 'Every member unit pays for and fixes its own slugs.', c: ['Member COD | > | agreement limit'],
        do: 'Collects the chamber readings and the CETP impact.', act: 'Notice to the member unit for approval.' }),
      W('business', 'Alum stock below 7 days → purchase request', { src: 'erp', ag: 'Chemical Dosing Agent', flow: 'pr', dom: 'production',
        p: 'Chemicals never run out.', c: ['Alum stock | < | 7 days of use'],
        do: 'Forecasts use from the dose and the raw water.', act: 'Purchase request in SAP.' }),
      W('external', 'Dam release notice → raw water and dose plan', { rate: 3, sys: 'Irrigation department notice', ag: 'Chemical Dosing Agent', flow: 'plan', dom: 'quality',
        p: 'The WTP is ready before muddy water reaches the intake.', c: ['Dam release | announced for | the next 24 h'],
        do: 'Predicts raw turbidity and the dose curve.', act: 'Dose and backwash plan to the WTP shift.' }),
    ],
  },
  bess: {
    own: { production: 'Dispatch lead', maintenance: 'O&M head', quality: 'Plant head', energy: 'Plant head', safety: 'Safety officer' },
    wf: [['alert', 'bs1', 'wo', 'safety'], ['alert', 'bs3', 'wo', 'maintenance'], ['alert', 'bs4', 'notify', 'maintenance'], ['alert', 'bs5', 'setpoint', 'production'], ['alert', 'bs6', 'notify', 'maintenance'], ['form', null, 'plan', 'maintenance'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('kpi', 'Cell spread above 8 °C or a rise each cycle → rack isolation', { src: 'bms', ag: 'Cell Safety Agent', flow: 'wo', dom: 'safety', ev: 'bs1',
        p: 'A rack that heats more on every cycle is isolated before the BMS cut-off and long before a cell vents.', c: ['Cell temperature spread | > | 8 °C', 'Hottest cell rise per cycle | > | 1 °C'], lg: 'OR', dur: '2 cycles',
        do: 'Names the module and cell from voltage sag and resistance and checks off-gas and HVAC.', act: 'Rack isolation for approval and a module swap job.' }),
      W('kpi', 'Available power below the next block schedule → revised declaration', { src: 'ppc', ag: 'Dispatch & Market Agent', flow: 'setpoint', dom: 'production', ev: 'bs5',
        p: 'Derates are declared to the SLDC four blocks ahead, so the plant does not pay deviation charges.', c: ['Available power | < | schedule of a coming block'], dur: '15 min',
        do: 'Adds up the derates, prices the deviation at the frequency forecast and plans the pre-charge.', act: 'Revised declaration and SoC plan to the dispatch lead.' }),
      W('kpi', 'PCS filter above 250 Pa or IGBT above 85 °C → filter and fan job', { src: 'pcs', ag: 'PCS & Grid Agent', flow: 'wo', dom: 'maintenance', ev: 'bs3',
        p: 'Dust is cleared from the PCS before it derates in an evening block.', c: ['Filter pressure drop | > | 250 Pa', 'IGBT temperature | > | 85 °C'], lg: 'OR',
        do: 'Finds the skid, the filter and fan state and the next charging window.', act: 'Work order in the charging window.' }),
      W('kpi', 'Container air above 30 °C or compressor trip → HVAC check', { src: 'hvac', ag: 'Thermal & HVAC Agent', flow: 'notify', dom: 'maintenance', ev: 'bs4',
        p: 'A tripped HVAC unit is reset and its coil cleaned before the BMS derates the container.', c: ['Container air | > | 30 °C', 'HVAC power | < | 4 kW'], lg: 'OR', dur: '15 min',
        do: 'Reads head pressure, coil camera and ambient.', act: 'Coil clean and pre-cool to the technician.' }),
      W('vision', 'Mast thermal camera: container wall warmer than its neighbours → BMS cross-check', { src: 'thermal', ag: 'Cell Safety Agent', flow: 'notify', dom: 'safety',
        p: 'A warm container wall is checked against the rack inside before anyone opens the door.', c: ['Wall temperature | > | neighbours + 4 °C'],
        do: 'Matches the wall position to the rack and reads its cells.', act: 'Watch or alert to the shift engineer.' }),
      W('kpi', 'String SoH below the warranty curve → claim and cause', { src: 'bms', ag: 'Degradation & Warranty Agent', flow: 'notify', dom: 'maintenance', ev: 'bs6',
        p: 'Fast fade is claimed under warranty with the data, and its cause fixed.', c: ['String SoH | < | warranty curve at the cycle count'],
        do: 'Compares temperature, depth of discharge and C-rate with the fleet.', act: 'Claim pack and fix to the asset manager.' }),
      W('business', 'SLDC day-ahead schedule received → SoC and HVAC plan', { src: 'sldc', ag: 'Dispatch & Market Agent', flow: 'plan', dom: 'production',
        p: 'Each schedule comes with a charge plan and pre-cooling that the plant can deliver.', c: ['Day-ahead schedule | received for | tomorrow'],
        do: 'Checks energy, power and thermal room for each block.', act: 'SoC and HVAC plan to the control room.' }),
      W('external', 'Dust storm forecast → filter and coil plan', { rate: 3, sys: 'IMD weather forecast', ag: 'Thermal & HVAC Agent', flow: 'plan', dom: 'maintenance',
        p: 'Filters and coils are cleaned right after a dust storm, before the next peak block.', c: ['PM10 forecast | > | 600 µg/m³'],
        do: 'Lists skids and containers to clean first.', act: 'Cleaning plan to the O&M team.' }),
    ],
  },
  datacenter: {
    own: { production: 'Customer operations head', maintenance: 'Facility head', quality: 'Customer operations head', energy: 'Mechanical lead', safety: 'Facility head' },
    wf: [['alert', 'dc1', 'setpoint', 'quality'], ['alert', 'dc2', 'wo', 'energy'], ['alert', 'dc3', 'wo', 'maintenance'], ['alert', 'dc4', 'notify', 'production'], ['alert', 'dc5', 'pr', 'maintenance'], ['alert', 'dc6', 'setpoint', 'energy'], ['form', null, 'plan', 'maintenance'], ['kpi', null, 'notify', 'energy']],
    x: [
      W('kpi', 'Rack inlet above 26 °C for 5 minutes → fan boost and SLA clock', { src: 'dcim', ag: 'Thermal & Airflow Agent', flow: 'setpoint', dom: 'quality', ev: 'dc1',
        p: 'A hot spot is cooled before it breaches the tenant SLA.', c: ['Rack inlet | > | 26 °C'], dur: '5 min',
        do: 'Finds the CRAH or containment fault behind the hot racks.', act: 'Fan boost for approval, fan job and tenant notice.' }),
      W('kpi', 'Plant kW/TR 10 % above best → fouling, staging and set point check', { src: 'bms', ag: 'Chiller Plant Agent', flow: 'wo', dom: 'energy', ev: 'dc2',
        p: 'The chiller plant runs near its best for the wet bulb.', c: ['Plant kW/TR | > | best + 10 %'], dur: '24 h',
        do: 'Splits the gap into fouling, staging and chilled water set point.', act: 'Cleaning job and staging change.' }),
      W('kpi', 'Battery block resistance above +25 % → block change plan', { src: 'ups', ag: 'Power Chain Agent', flow: 'wo', dom: 'maintenance', ev: 'dc3',
        p: 'Weak battery blocks are changed before a string fails open.', c: ['Block internal resistance | > | baseline + 25 %'],
        do: 'Lists the blocks, the autonomy and the window when the other side carries the hall.', act: 'Block change job.' }),
      W('kpi', 'Branch circuit above 80 % of its breaker → customer notice', { src: 'dcim', ag: 'Capacity & SLA Agent', flow: 'notify', dom: 'production', ev: 'dc4',
        p: 'No rack can trip its feed when the other side fails.', c: ['Branch circuit | > | 80 % of breaker'], dur: '1 h',
        do: 'Checks contracted power and the load on both feeds.', act: 'Customer notice and upgrade offer.' }),
      W('kpi', 'Fuel autonomy below 60 h or a day tank below 80 % → order and test plan', { src: 'dg', ag: 'DG & Fuel Agent', flow: 'pr', dom: 'maintenance', ev: 'dc5',
        p: 'Fuel never falls below the 48-hour SLA and no DG is tested with a low tank.', c: ['Fuel autonomy | < | 60 h', 'Day tank | < | 80 %'], lg: 'OR',
        do: 'Finds the cause and sizes the fuel order.', act: 'Purchase requisition and revised test plan.' }),
      W('kpi', 'Night PUE drift → fan and airflow check', { src: 'meter', ag: 'Energy & Carbon Agent', flow: 'setpoint', dom: 'energy', ev: 'dc6',
        p: 'Overhead at night is found the same week it starts.', c: ['Night PUE | > | 30-day night average + 0.02'], dur: '3 nights',
        do: 'Splits overhead into fans, chillers and losses and checks set points and bypass air.', act: 'Set point change notice.' }),
      W('vision', 'Containment door open more than 10 minutes → hall round task', { src: 'vision', ag: 'Thermal & Airflow Agent', flow: 'notify', dom: 'energy',
        p: 'Doors and blanking are closed before cold air bypasses the racks.', c: ['Containment door | open for | 10 min'],
        do: 'Names the door and the install crew.', act: 'Task to the shift engineer.' }),
      W('business', 'Customer install request → power and cooling check', { src: 'itsm', ag: 'Capacity & SLA Agent', flow: 'plan', dom: 'production',
        p: 'New load goes where power, breakers and cooling can carry it.', c: ['Install request | raised in | the customer portal'],
        do: 'Checks both feeds, breaker room and inlet temperature.', act: 'Approval or a better rack position.' }),
      W('external', 'Utility outage notice → readiness check', { rate: 2, sys: 'MSEDCL outage notice', ag: 'DG & Fuel Agent', flow: 'plan', dom: 'maintenance',
        p: 'A planned grid outage finds the DG sets, fuel and batteries ready.', c: ['Planned outage | notified for | next 72 h'],
        do: 'Checks fuel, DG readiness and UPS autonomy.', act: 'Readiness report and fuel top-up.' }),
    ],
  },  newsafety: {
    allSafety: true, skip: ['rul'],
    own: { maintenance: 'Security systems engineer', production: 'EHS head', safety: 'EHS head', quality: 'EHS head', energy: 'Security systems engineer' },
    wf: [['vision', 'ns1', 'notify', 'safety'], ['vision', 'ns2', 'notify', 'safety'], ['alert', 'ns4', 'notify', 'safety'], ['alert', 'ns6', 'notify', 'safety'], ['alert', 'ns3', 'notify', 'safety']],
    g: { shutdown: { n: 'Safety committee pack on request', ask: 'Prepare the pack for the monthly safety committee',
      do: 'Collects violations per 1,000 man-hours, the evidence clips by rule, response times, actions closed and camera health for the month.', act: 'Review deck saved to the Artefactory and sent to the committee.', art: ['report', 'daily'] } },
    x: [
      W('vision', 'DCS desk empty for 5 minutes → call the shift in-charge', { src: 'edge', ag: 'Manned Post Agent', flow: 'notify', dom: 'safety', ev: 'ns5',
        p: 'The utility DCS desk is never left empty while the boiler runs.', c: ['Post camera | sees | no person at the desk'], dur: '5 min',
        do: 'Checks the roster and the handover time and saves the clip.', act: 'Call to the shift in-charge and an alert on the guard radio.' }),
      W('vision', 'Shift office above 4 people for 10 minutes → move the meeting', { src: 'edge', ag: 'Zone & Intrusion Agent', flow: 'notify', dom: 'safety', ev: 'ns7',
        p: 'Shift meetings go to the training room, not the 4-person office.', c: ['Head count | > | 4'], dur: '10 min',
        do: 'Saves the clip and checks the meeting calendar.', act: 'Message to the production manager.' }),
      W('vision', 'Person down or smoke → siren and fire team', { src: 'edge', ag: 'Zone & Intrusion Agent', flow: 'notify', dom: 'safety',
        p: 'A fall or a fire start gets the team moving in less than a minute.', c: ['Person-down alert | from | SWX model', 'Smoke or flame score | > | 30 %'], lg: 'OR',
        do: 'Sends the clip and the camera location to the fire team.', act: 'Siren in the control room and a page to the fire team.' }),
      W('vision', 'Lab coat or goggles missing 3 times on one bench in a shift → lab in-charge', { src: 'edge', ag: 'Lab Safety Agent', flow: 'notify', dom: 'safety', ev: 'ns3',
        p: 'Repeat misses at one bench are fixed the same day.', c: ['Lab safety clips | on one bench | ≥ 3 per shift'],
        do: 'Groups the clips by bench and analyst ID (anonymous).', act: 'Summary with clips to the lab in-charge.' }),
      W('business', 'Over-speed clip with a plate → notice to the transporter', { src: 'erp', ag: 'Gate & Vehicle Agent', flow: 'notify', dom: 'safety',
        p: 'Every over-speed vehicle gets a notice under the transport contract.', c: ['Speed | > | 20 km/h', 'Plate | found in | the ANPR log'], lg: 'AND',
        do: 'Joins the speed clip with the plate read and the gate pass.', act: 'Over-speed notice form to the security head.' }),
      W('business', 'Vehicle inside for more than 8 hours → yard check', { src: 'erp', ag: 'Gate & Vehicle Agent', flow: 'notify', dom: 'safety',
        p: 'No truck stays inside the plant without a reason.', c: ['Time since entry read | > | 8 h', 'Exit read | = | none'], lg: 'AND',
        do: 'Checks the gate pass and the weighbridge ticket.', act: 'Yard check task to security.' }),
      W('external', 'Heat wave or heavy rain warning → PPE and road plan', { rate: 2, sys: IMD, ag: 'PPE Compliance Agent', flow: 'plan', dom: 'safety',
        p: 'Hot or wet days do not lead to helmets off or skids on the plant road.', c: ['Max temperature forecast | > | 42 °C', 'Rain forecast | > | 64 mm'], lg: 'OR',
        do: 'Lists the zones and shifts with the most PPE and speed clips on such days.', act: 'Water breaks, cooling vests and a lower road speed limit for the day.' }),
    ],
  },
  newconveyor: {
    own: { production: 'Head, RMHS operations', maintenance: 'Head, RMHS mechanical', quality: 'Belt cell in-charge', energy: 'Electrical in-charge, RMHS', safety: 'Safety officer, RMHS' },
    wf: [['alert', 'nc1', 'wo', 'maintenance'], ['alert', 'nc2', 'setpoint', 'production'], ['alert', 'nc3', 'notify', 'production'], ['alert', 'nc4', 'wo', 'maintenance'], ['form', null, 'plan', 'maintenance'], ['kpi', null, 'notify', 'quality']],
    x: [
      W('vision', 'Belt camera: cuts on one track → stop and remove the object', { src: 'vision', ag: 'Belt Vision Agent', flow: 'wo', dom: 'maintenance', ev: 'nc1',
        p: 'A sharp object that cuts the belt is found and removed before the cut becomes a rip.', c: ['New cuts on one track | ≥ | 3 in 12 h', 'Cut area | > | 45 cm²'], lg: 'OR', dur: 'each pass',
        do: 'Places each cut on the belt, checks the track and the clips, and finds the chute or skirt that cuts.', act: 'Stop request with the clips to the shift in-charge; repair work order.' }),
      W('vision', 'Big lumps above 10 an hour → tippler rate', { src: 'vision', ag: 'Ore Flow Agent', flow: 'setpoint', dom: 'production', ev: 'nc2',
        p: 'The JH-1 chute does not block when a lumpy rake comes.', c: ['Big lumps on BC-101 | > | 10 an hour'], dur: '15 min',
        do: 'Joins the lumps to the rake and mine and predicts the chute block risk.', act: 'Tippler rate and grizzly breaker mode to the tippler in-charge.' }),
      W('vision', 'Foreign object on BC-104 → stop, pick and trace', { src: 'vision', ag: 'Ore Flow Agent', flow: 'notify', dom: 'safety', ev: 'nc3',
        p: 'Timber, steel and rubber are picked before they rip a belt or block a screen.', c: ['FOD detection | on | BC-104'],
        do: 'Classifies the object from the clip and finds the rake it came from.', act: 'Automatic 3 min stop, pick-up task and a note to the rake contractor.' }),
      W('vision', 'Wheel wobble above 4° → wheel change in the pallet window', { src: 'vision', ag: 'Pan Conveyor Agent', flow: 'wo', dom: 'maintenance', ev: 'nc4',
        p: 'A wobbling wheel is changed before it leaves the rail and jams the hot pans.', c: ['Wheel wobble | > | 4°'], dur: '2 passes',
        do: 'Tracks the wheel by pan and disk over passes and estimates the date it reaches 5°.', act: 'Wheel change work order for the next pallet-change window.' }),
      W('vision', 'Coal below 10 mm under 90 % → crusher gap check', { src: 'psd', ag: 'Coal Size Agent', flow: 'setpoint', dom: 'quality', ev: 'nc6',
        p: 'Coal to the boilers stays in size spec.', c: ['Coal below 10 mm | < | 90 %', 'Coal above 25 mm | > | 1.5 %'], lg: 'OR', dur: '3 runs',
        do: 'Links the size drift to hammer hours, crusher power and gap.', act: 'Gap change and hammer plan to the CPP fuel handling head.' }),
      W('kpi', 'False alarms above 5 % on a camera → retraining set', { ag: 'Belt Vision Agent', flow: 'report', dom: 'quality',
        p: 'The crew trusts the alerts because the model keeps learning from rejected clips.', c: ['Crew rejects | > | 5 % of a camera’s alerts'], dur: '7 days',
        do: 'Collects the rejected clips and the reasons from the detection check form.', act: 'Retraining set to the model team and a note to the vision owner.' }),
      W('kpi', 'Belt downtime above 15 h in a month → loss review', { ag: 'Conveyor Value Agent', flow: 'report', dom: 'production',
        p: 'Downtime is shown in hours and ₹ with the camera evidence of each cause.', c: ['Belt and pan downtime | > | 15 h this month'],
        do: 'Splits the hours by cause and attaches the clips.', act: 'Loss review to the head RMHS.' }),
      W('business', 'Rake receipt posted → lump and object watch', { src: 'erp', ag: 'Ore Flow Agent', flow: 'notify', dom: 'production',
        p: 'Rakes from mines with lumpy or dirty ore are watched closer.', c: ['Rake receipt | posted for | a mine with past lump alerts'],
        do: 'Looks up past lump and object counts of that mine.', act: 'Watch note to the tippler and BC-104 camera desk.' }),
      W('external', 'Monsoon forecast → wet belt and groove check', { rate: 2, sys: 'IMD district forecast', ag: 'Belt Vision Agent', flow: 'plan', dom: 'maintenance',
        p: 'Wet patches are not read as grooves and wet fines do not block chutes.', c: ['Heavy rain | forecast for | the next 24 h'],
        do: 'Raises the groove threshold for wet frames and plans chute checks.', act: 'Rain plan to the shift in-charges.' }),
    ],
  },
};

const DOMAIN_OF_AGENT = { maintenance: 'maintenance', quality: 'quality', energy: 'energy', reports: 'reporting', cost: 'production', process: 'production' };
const OWNER = { maintenance: 'Maintenance head', quality: 'Quality head', energy: 'Energy manager', production: 'Production head', reporting: 'Plant head', safety: 'EHS head' };
const KPI_GROUP = { maintenance: 'maintenance', quality: 'quality', energy: 'energy', production: 'cost' };

/* ---------- next run of a schedule, from its text (times are IST) ---------- */
const IST = 5.5 * HR;
const DOW = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
function scheduleTimes(text, now) {
  const times = [...text.matchAll(/(\d{1,2}):(\d{2})/g)].map(m => +m[1] * 60 + +m[2]);
  if (!times.length) return { next: null, prev: null, perMonth: /batch/i.test(text) ? 57 : 30, text: /batch/i.test(text) ? 'At the end of the running batch' : 'On the next trigger' };
  const ist = new Date(now + IST);
  const day0 = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST;
  const wk = text.match(/weekly\s*·?\s*(sun|mon|tue|wed|thu|fri|sat)/i);
  const mo = text.match(/monthly\s*·?\s*(\d+)/i);
  const ok = d => { const dd = new Date(d + IST); return wk ? dd.getUTCDay() === DOW[wk[1].toLowerCase()] : mo ? dd.getUTCDate() === +mo[1] : true; };
  let next = null, prev = null;
  for (let d = -40; d <= 40 && next == null; d++) {
    const base = day0 + d * DAY; if (!ok(base)) continue;
    for (const t of times) { const ts = base + t * MIN; if (ts <= now) prev = Math.max(prev || 0, ts); else if (next == null) next = ts; }
  }
  return { next, prev, perMonth: wk ? 4 : mo ? 1 : times.length * 30, text: '' };
}

/* ---------- the generator ---------- */
export function workflowsFor(demo, db) {
  const P = PLANT[demo.id] || { wf: [], x: [] };
  const now = db.now;
  const agents = demo.agents || [];
  const agentNames = agents.map(a => a.name);
  const byDom = (...ds) => (agents.find(a => ds.includes(a.domain)) || agents[0]).name;
  const A = {
    maint: P.maint || byDom('maintenance'), planner: (agents.find(a => /planner/i.test(a.name)) || {}).name || P.maint || byDom('maintenance'),
    quality: byDom('quality'), energy: byDom('energy'), process: byDom('process', 'cost'), cost: byDom('cost', 'process'), reports: byDom('reports'),
  };
  const agentDomain = name => { const a = agents.find(x => x.name === name); return a ? DOMAIN_OF_AGENT[a.domain] || 'production' : 'production'; };
  const src = k => (demo.sources && demo.sources[k] ? shortSys(demo.sources[k].name) : null);
  const CMMS = src('cmms') || 'CMMS', ERP = src('erp') || 'ERP';
  const events = (demo.events || []).filter(e => e.title);
  const evById = Object.fromEntries(events.map(e => [e.id, e]));
  const owner = dom => (P.own && P.own[dom]) || OWNER[dom] || 'Plant head';
  const spot = demo.maintenance.spotlight;
  const spotName = db.assetById[spot] ? db.assetById[spot].name : spot;
  const matchAgent = text => {
    const head = text.split(' · ')[0].trim().toLowerCase();
    return agentNames.find(n => n.toLowerCase() === head) || agentNames.find(n => n.toLowerCase().startsWith(head)) || agentNames.find(n => n.toLowerCase().includes(head)) || null;
  };

  const specs = [];   // normalised specs, then expanded into workflows

  /* 1. existing demo workflows, classified */
  (demo.workflows || []).forEach(([name, steps], i) => {
    const [f, evId, flow, dom] = P.wf[i] || ['alert', null, 'notify', 'production'];
    const trig = steps.find(s => s[0] === 'Trigger');
    const pt = f === 'schedule' ? { conds: [{ what: 'Clock', op: '=', value: trig[1] }], logic: 'AND', dur: '' } : parseTrigger(trig ? trig[1] : name);
    const ev = evId ? evById[evId] : null;
    const firstAgent = steps.find(s => s[0] === 'Agent');
    const ag = (firstAgent && matchAgent(firstAgent[1])) || (ev && ev.agent) || A.process;
    specs.push({ key: 'wf' + i, f, n: name, flow, dom, ag, ev, raw: steps, c: pt.conds, lg: pt.logic, dur: pt.dur,
      sys: f === 'schedule' ? 'Scheduler' : ev ? src(db.tagDef(ev.asset, ev.tag).src) : null, asset: ev ? ev.asset : null,
      p: f === 'schedule' ? `Runs on the clock (${trig[1]}) and sends the result to the owner.` : ({ wo: 'The cause is diagnosed and a work order is drafted for approval.', hold: 'The scope is found and product is held with QA approval.', setpoint: 'A correction is worked out and sent as a change notice for approval.', notify: 'The right person gets the cause and the action within minutes.', pr: 'The case is costed and a purchase request goes for approval.', plan: 'A proposal is drafted for a named reviewer.', report: 'A report is built and sent.' })[flow],
      art: f === 'schedule' ? ['report', 'energy'] : null });
  });
  const usedEv = new Set(specs.filter(s => s.ev).map(s => s.ev.id));

  /* 2. plant-specific workflows */
  (P.x || []).forEach((x, i) => {
    const ev = x.ev ? evById[x.ev] : null; if (ev) usedEv.add(ev.id);
    specs.push({ key: 'x' + i, ...x, ev, c: x.c.map(cond), sys: x.sys || (x.src && src(x.src)) || (x.f === 'copilot' ? 'Copilot' : x.f === 'kpi' ? 'KPI engine (UDF)' : 'Plant model'), asset: x.asset || (ev && ev.asset) || null });
  });

  /* 3. alert conditions from the plant's own events that no workflow covers yet */
  events.filter(e => !usedEv.has(e.id)).sort((a, b) => (a.severity === 'bad' ? 0 : 1) - (b.severity === 'bad' ? 0 : 1) || a.minutesAgo - b.minutesAgo).forEach((e, i) => {
    const t = db.tagDef(e.asset, e.tag); const a = db.assetById[e.asset]; if (!t || !a) return;
    const high = e.to >= t.base; const limit = high ? (t.hi != null ? t.hi : e.to) : (t.lo != null ? t.lo : e.to);
    const reco = e.diagnosis.reco || '';
    const sp = (demo.setpoints || []).find(s => s.asset === e.asset);
    const dom = agentDomain(e.agent);
    const flow = /replace|clean|repair|overhaul|inspect|re-splice|descale|change the|re-torque|check the/i.test(reco) ? 'wo' : /hold|re-dry|deviation/i.test(reco) ? 'hold' : sp ? 'setpoint' : 'notify';
    const cls = shortSys(demo.classes[a.cls].label).replace(/\s+\d.*$/, ''); const tn = t.name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
    specs.push({ key: 'ev' + e.id, f: 'alert', opt: i >= 2 ? 3 : 0, ev: e, asset: e.asset, ag: e.agent, flow, dom: flow === 'wo' ? 'maintenance' : P.allSafety ? 'safety' : dom,
      n: `${tn} ${high ? 'high' : 'low'} on ${lc(cls)} → RCA${flow === 'wo' ? ' → work order' : flow === 'hold' ? ' → hold' : flow === 'setpoint' ? ' → setpoint advice' : ' → alert'}`,
      p: `Finds why ${lc(tn)} is ${high ? 'above' : 'below'} its limit on any ${lc(cls)} and prepares the fix.`,
      sys: src(t.src) || 'Historian', c: [{ what: tn, op: high ? '>' : '<', value: `${num(limit)} ${t.unit}`.trim(), tag: e.tag }, { what: 'Equipment state', op: '=', value: 'Running (not a planned stop)' }], lg: 'AND', dur: e.kind === 'step' ? '5 min' : '10 min',
      do: `Runs the diagnosis with the related tags and the manual. Latest finding: ${lc(e.diagnosis.title)}.`, act: flow === 'notify' ? `Alert to the ${lc(owner(dom))} with the cause and the action.` : flow === 'wo' ? `Work order draft in ${CMMS} with the job, spares and window.` : flow === 'hold' ? 'Hold on the product in scope and a deviation draft.' : 'Setpoint change notice to the control room.' });
  });

  /* 4. Copilot requests */
  specs.push({ key: 'g-prevent', f: 'copilot', n: 'Prevention plan for an asset', ask: `Start a prevention plan for ${spot}`, ag: A.maint, ag2: A.planner !== A.maint ? A.planner : null, flow: 'wo', dom: 'maintenance', asset: spot, sys: 'Copilot',
    p: 'A person names an asset; the agents build the checks, spares and jobs that stop the failure from coming back.', c: [{ what: 'Request in Copilot', op: 'names', value: 'an asset and “prevention plan”' }],
    do: `Reads the failure history, the diagnosis and the OEM manual, and lists the checks that would have caught it early. Example: ${spot} · ${spotName}.`, do2: 'Adds spares, crew and the next window.', act: `Preventive task list and a work order draft in ${CMMS}.` });
  if (!(P.skip || []).includes('shutdown')) {
    const g = (P.g && P.g.shutdown) || {};
    specs.push({ key: 'g-shutdown', f: 'copilot', n: g.n || 'Shutdown job list', ask: g.ask || 'Prepare the job list for the next planned stop', ag: g.do ? A.reports : A.planner, flow: 'plan', dom: g.do ? 'reporting' : 'maintenance', sys: 'Copilot',
      p: g.do ? 'One request collects the month’s evidence into a pack that is ready to present.' : 'One request turns open alerts, approved work orders and due PM orders into a sorted job list.', c: [{ what: 'Request in Copilot', op: 'asks for', value: lc(g.n || 'a shutdown job list') }],
      do: g.do || 'Collects open alerts, approved work orders, due PM orders and spares status, and sorts them by risk and duration.', act: g.act || 'Job list saved as a sheet in the Artefactory and sent to planning.', art: g.art || ['xlsx', 'assets'] });
  }

  /* 5. business-system events that every plant has */
  specs.push({ key: 'g-pm', f: 'business', n: 'Preventive maintenance order due → condition-based review', ag: A.maint, flow: 'wo', dom: 'maintenance', sys: CMMS,
    p: 'When the CMMS releases a PM order, the task list is checked against the real condition of the asset.', c: [{ what: `${CMMS} PM order`, op: 'status =', value: 'Released, or due in 7 days' }, { what: 'Condition data for the asset', op: '=', value: 'Available' }], lg: 'AND',
    do: 'Compares the PM task list with the asset condition: pulls forward what is at risk, proposes to defer what is healthy and adds findings from open alerts.', act: 'Updated task list on the PM order and a spares reservation.' });
  specs.push({ key: 'g-gr', f: 'business', opt: 4, n: 'Spare goods receipt → schedule the waiting job', ag: A.planner, flow: 'notify', level: 'auto', dom: 'maintenance', sys: ERP,
    p: 'When a spare arrives, the job that was waiting for it is scheduled the same hour.', c: [{ what: 'Goods receipt', op: 'for', value: 'a reservation on an open work order' }],
    do: 'Finds the work orders waiting for this spare, and checks the production plan and the crew for a window.', act: 'Work order scheduled; requester and stores told.' });

  /* 6. KPI drift and forecasts */
  const money = demo.kpis.filter(k => k.lakh > 0).map(k => ({ k, prog: (k.cur - k.base) / ((k.target - k.base) || 1) })).sort((a, b) => a.prog - b.prog);
  const usedText = specs.map(s => s.n.toLowerCase()).join(' | ');
  const pick = money.find(m => !usedText.includes(m.k.name.toLowerCase().split(' (')[0])) || money[0];
  if (pick) {
    const k = pick.k; const th = k.cur + (k.base - k.cur) * 0.4; const dom = P.allSafety ? 'safety' : ({ cost: 'production', maintenance: 'maintenance', quality: 'quality', energy: 'energy' })[k.group];
    const ag = k.group === 'maintenance' ? A.maint : k.group === 'quality' ? A.quality : k.group === 'energy' ? A.energy : A.cost;
    specs.push({ key: 'g-kpi', f: 'kpi', opt: 1, n: `${k.name.split(' (')[0]} off target → loss analysis`, ag, flow: 'notify', dom, sys: 'KPI engine (UDF)', kpi: k.id,
      p: `When ${lc(k.name.split(' (')[0])} stays off target, the gap is split into causes with ₹ per day.`, c: [{ what: k.name.split(' (')[0], op: k.better === 'up' ? '<' : '>', value: `${(+th.toFixed(k.dec)).toLocaleString('en-IN')} ${k.unit}`.trim(), kpi: k.id }], lg: 'AND', dur: '3 days',
      do: 'Breaks the gap into its causes with the last 30 days of data and names the top 3 with ₹ per day.', act: `Loss brief to the ${lc(owner(dom))} with one action per cause.` });
  }
  if (!(P.skip || []).includes('rul')) specs.push({ key: 'g-rul', f: 'kpi', opt: 6, n: 'Remaining life below 14 days → planned intervention', ag: A.maint, ag2: A.planner !== A.maint ? A.planner : null, flow: 'wo', dom: 'maintenance', sys: 'Deepsense RUL model',
    p: 'A forecast, not an alarm: when predicted life drops under two weeks, the job is planned before the failure.', c: [{ what: 'Remaining useful life', op: '<', value: '14 days' }, { what: 'Asset criticality', op: '=', value: 'A' }], lg: 'AND',
    do: 'Confirms the trend, estimates the failure date band and compares the cost of running to failure with a planned stop.', do2: 'Finds the window before the predicted date and checks spares.', act: `Work order in ${CMMS} with spares and a window before the predicted date.`, agTools: ['deepsense.rul_predict', 'plantdb.get_asset_health', 'plantdb.search_docs'] });

  /* 7. schedules: every report schedule of the plant */
  (demo.schedules || []).forEach((s, i) => {
    const type = s[1] === 'Excel' ? 'xlsx' : 'report';
    const kind = /asset/i.test(s[0]) ? 'assets' : /energy|heat/i.test(s[0]) ? 'energy' : 'daily';
    specs.push({ key: 'sc' + i, f: 'schedule', n: s[0], ag: agentNames.includes(s[2]) ? s[2] : A.reports, flow: 'report', dom: 'reporting', sys: 'Scheduler', sched: s, art: [type, kind],
      p: `${s[1]} for ${s[4].replace(/\s*\(\d+\)\s*$/, '')}, built from live plant data.`, c: [{ what: 'Clock', op: '=', value: s[3] }], lg: 'AND',
      do: `Builds the ${lc(s[1])} from the period’s data and writes the three points that need attention.`, act: `${s[1]} saved to the Artefactory as a new version.`, ntf: `Sent to ${s[4]}.` });
  });

  /* 8. forms and human events */
  const seenType = new Set();
  (demo.forms || []).forEach((f, i) => {
    const nm = f.name;
    const type = /permit/i.test(nm) ? 'permit' : /handover|shift log|log sheet|daily log/i.test(nm) ? 'handover' : /deviation|near-miss|violation/i.test(nm) ? 'deviation' : 'check';
    if (seenType.has(type) || seenType.size >= 2) return; seenType.add(type);
    const base = { key: 'f-' + f.id, f: 'form', opt: seenType.size === 2 ? 2 : 0, sys: 'Forms (App Studio)', form: f.id, c: [{ what: `Form “${nm}”`, op: '=', value: 'Submitted' }], lg: 'AND' };
    if (type === 'permit') specs.push({ ...base, n: `${nm} → live safety check`, ag: A.maint, flow: 'plan', dom: 'safety', approver: 'Permit issuer',
      p: 'A permit is checked against the live state of the plant before it is issued.', do: 'Checks the permit against live plant state: isolation, equipment running status, other permits in the same area and the weather.', act: 'Clear to issue, or a hold note to the issuer with the conflict.' });
    else if (type === 'handover') specs.push({ ...base, n: `${nm} → open points carried forward`, ag: A.reports, flow: 'notify', level: 'auto', dom: 'reporting',
      p: 'Nothing said at handover is lost: each open point becomes a tracked action.', do: 'Reads the handover, matches each open point to an alert, a work order or a batch, and flags what is new.', act: 'Summary to the incoming shift; open points become tracked actions.' });
    else if (type === 'deviation') specs.push({ ...base, n: `${nm} → impact and CAPA draft`, ag: A.quality, flow: 'hold', dom: P.allSafety ? 'safety' : 'quality',
      p: 'A reported deviation gets its scope, evidence and a first CAPA draft in minutes.', do: 'Reads the report, pulls the process data and records for the same time and place, and finds similar past cases.', act: 'Record with impact, scope and a CAPA draft for the reviewer.' });
    else { const q = /quality|sample|ipc|ipqc|qc|first-piece|clearance|verification|disposition/i.test(nm);
      specs.push({ ...base, n: `${nm} → abnormal items to action`, ag: q ? A.quality : A.maint, flow: q ? 'hold' : 'wo', dom: q ? 'quality' : 'maintenance',
        p: 'Every answer on the form is read; only the abnormal ones become work.', do: 'Reads every answer, compares the numbers with limits and with the last 10 submissions, and picks out the abnormal items.', act: q ? 'Hold or re-check request for each abnormal result.' : `Notification in ${CMMS} for each abnormal item, with the photo and reading.` }); }
  });
  specs.push({ key: 'g-rej', f: 'form', opt: 5, rate: 3, n: 'Approval rejected → revised proposal', ag: (demo.approvals[0] && agentNames.includes(demo.approvals[0].from)) ? demo.approvals[0].from : A.planner, flow: 'plan', dom: 'production', sys: 'Approval service', approver: 'Same approver',
    p: 'A rejection is not the end: the agent re-works the proposal inside the limit the approver gave.', c: [{ what: 'Approval', op: 'decision =', value: 'Rejected' }, { what: 'Reason', op: '=', value: 'Given by the approver' }], lg: 'AND',
    do: 'Reads the reason, re-works the proposal inside the new limit (cost, window or risk) and shows what changes.', act: 'Revised request to the same approver, once.' });

  /* 9. chained workflows */
  specs.push({ key: 'g-verify', f: 'chain', n: 'RCA closed → verify after 7 days → lesson learned', ag: A.maint, flow: 'verify', dom: 'maintenance', sys: 'Autopilot',
    p: 'Seven days after a fix, the data says whether it worked. The lesson is kept either way.', c: [{ what: 'Workflow finished', op: '=', value: `RCA with a work order closed in ${CMMS}` }, { what: 'Days since closure', op: '=', value: '7' }], lg: 'AND',
    do: 'Compares the tag and the KPI for 7 days before and after the fix, and checks for a repeat alert.', act: 'Case closed as fixed, or reopened with the evidence.', lrn: 'RCA, fix and result saved to the knowledge base and linked to the asset class. Two SMEs confirm new links (P-08).' });
  const sp = (demo.setpoints || []).find(s => s.status === 'applied') || (demo.setpoints || []).find(s => s.status === 'approved') || (demo.setpoints || [])[0];
  if (sp) { const k = demo.kpis.find(x => x.id === sp.kpi); const dom = P.allSafety ? 'safety' : k && k.group === 'energy' ? 'energy' : 'production';
    specs.push({ key: 'g-gain', f: 'chain', n: 'Setpoint approved → verify the gain', ag: k && k.group === 'energy' ? A.energy : A.process, flow: 'verify', dom, sys: 'Autopilot', asset: sp.asset,
      p: 'An approved setpoint is followed until the promised gain is proven or the change is rolled back.', c: [{ what: 'Change notice', op: 'status =', value: 'Approved and applied' }, { what: 'Hours at the new value', op: '≥', value: '72' }], lg: 'AND',
      do: `Measures ${k ? lc(k.name.split(' (')[0]) : 'the KPI'} at the new value against the baseline at the same load and product. Latest: ${lc(sp.name)}, ${sp.current} → ${sp.recommended}${sp.unit ? ' ' + sp.unit : ''}.`, act: 'Gain confirmed and booked against the KPI, or a roll-back note if it is under half of the estimate.', lrn: 'Result added to the setpoint library for this load and product.' }); }

  /* keep the catalogue readable: drop optional generics until it is at most 24 */
  let list = specs.slice();
  const dropOrder = [1, 3, 4, 5, 2, 6];
  for (const o of dropOrder) { while (list.length > 24) { const idx = list.map(s => s.opt || 0).lastIndexOf(o); if (idx < 0) break; const fam = list[idx].f; if (list.filter(s => s.f === fam).length <= 1) break; list.splice(idx, 1); } }

  /* ---------- expand a spec into a workflow ---------- */
  const used = new Set();
  const wfs = list.map(s => {
    const F = FLOW[s.flow]; const h = hash(demo.id + '|' + s.n);
    let id = slug(s.n); while (used.has(id)) id += '-2'; used.add(id);
    const gatePolicy = F.policy || null;
    const trigText = s.f === 'copilot' ? `Someone asks the Copilot: “${s.ask}”` : s.f === 'schedule' ? s.c[0].value : s.c.map(condText).join(s.lg === 'OR' ? ', or ' : ', and ') + (s.dur ? `, for ${s.dur}` : '');
    const steps = [];
    const push = (kind, who, text, tools, policy) => steps.push({ kind, who, text, tools: tools || [], policy: policy || null });
    push('trigger', s.sys || 'Plant model', s.f === 'copilot' ? `Request typed or spoken in the Copilot: “${s.ask}”.` : s.f === 'schedule' ? `The clock reaches: ${s.c[0].value}.` : `${cap(trigText)}.`, s.f === 'alert' || s.f === 'kpi' ? ['alert_engine.evaluate'] : []);
    push('context', 'Bruce runtime', s.ctx || F.ctx, F.ctxTools);
    if (s.raw) {
      s.raw.forEach(([k, text]) => {
        if (k === 'Agent') { const who = matchAgent(text) || s.ag; const body = text.includes(' · ') ? text.split(' · ').slice(1).join(' · ') : text; push('agent', who, cap(body) + '.', F.agTools); }
        else if (k === 'Approval') { const m = text.match(/^(.*?)(?:\s*(>)\s*|\s*\(|\s·\s|,\s|\sfor\s)(.*)$/); const who = (m ? m[1] : text).trim() || F.approver || 'Named approver'; const extra = m ? m[3].replace(/\)$/, '').trim() : '';
          push('approval', who, `${extra ? (m[2] ? `Needed above ${extra}. ` : `${cap(extra)}. `) : ''}Sees the evidence, the cost and the risk of waiting, then approves or rejects.`, [], gatePolicy || 'P-02'); }
        else if (k === 'Action') { const isMsg = /alert|teams|sms|notification to|call-out|message|advice|card to|brief|siren|andon|notice/i.test(text) && !/SAP|CMMS|MES|ERP|PAS-X|work order/i.test(text);
          push(isMsg ? 'notify' : 'action', isMsg ? 'Messaging' : (/SAP PM|CMMS/i.test(text) ? CMMS : /SAP QM/i.test(text) ? 'SAP QM' : /MES|PAS-X/i.test(text) ? (src('mes') || 'MES') : 'Business system'), cap(text) + '.', isMsg ? ['msg.send_message'] : F.actTools, isMsg ? 'P-11' : null); }
      });
      if (!steps.some(x => x.kind === 'notify')) push('notify', 'Messaging', F.ntf || `Result sent to the ${lc(owner(s.dom))}.`, ['msg.send_message'], 'P-11');
    } else {
      push('agent', s.ag, s.do, s.agTools || F.agTools);
      if (s.ag2) push('agent', s.ag2, s.do2 || 'Adds the plan: window, crew and spares.', ['plantdb.get_production', 'sap_mm.get_stock']);
      if (F.dec) push('decision', 'Rule', F.dec, []);
      if (s.flow === 'plan') push('approval', s.approver || (s.f === 'copilot' ? 'Requester' : owner(s.dom)), 'Reviews the draft, edits it if needed and confirms.', []);
      else if (gatePolicy) push('approval', s.approver || F.approver, `Sees the evidence, the cost and the risk of waiting, then approves or rejects.`, [], gatePolicy);
      if (s.flow === 'report') { push('action', 'Artefactory', s.act, ['artefacts.create']); push('notify', 'Messaging', s.ntf || `Sent to the ${lc(owner(s.dom))}.`, ['msg.send_email'], 'P-11'); }
      else if (s.flow === 'notify') push('notify', 'Messaging', s.act, ['msg.send_message'], 'P-11');
      else { push('action', s.flow === 'wo' ? CMMS : s.flow === 'hold' ? 'SAP QM' : s.flow === 'pr' ? 'SAP MM' : s.flow === 'setpoint' ? 'Change notice' : s.flow === 'verify' ? CMMS : 'Artefactory', s.act, s.art ? ['artefacts.create'] : F.actTools); push('notify', 'Messaging', F.ntf, ['msg.send_message'], 'P-11'); }
    }
    if (F.ver) push('verify', s.flow === 'report' ? 'Bruce runtime' : s.ag, s.ver || F.ver, s.flow === 'report' ? [] : ['plantdb.get_tag_history']);
    if (s.lrn || F.lrn) push('learn', 'Knowledge base', s.lrn || F.lrn, ['docs.index'], /P-08/.test(s.lrn || '') ? 'P-08' : null);
    const hasGate = steps.some(x => x.kind === 'approval');
    const level = s.level || (hasGate && F.level === 'notify' ? 'approve' : !hasGate && F.level === 'approve' ? 'recommend' : F.level);
    const guard = ['P-01', ...new Set(steps.map(x => x.policy).filter(Boolean)), 'P-10', 'P-13'];
    const outputs = [...(F.out || [])]; if (s.art && !outputs.includes('Artefact saved to the Artefactory')) outputs.push('Artefact saved to the Artefactory');
    if (s.flow === 'wo') outputs[1] = `Work order draft in ${CMMS}`;
    return { id, key: s.key, name: s.n, family: s.f, domain: s.dom, purpose: s.p, flow: s.flow,
      trigger: { type: s.f, source: s.sys || 'Plant model', conditions: s.c, logic: s.c.length > 1 ? (s.lg || 'AND') : null, duration: s.dur || '', text: cap(trigText), ask: s.ask || null },
      steps, outputs, guardrails: guard, policy: steps.find(x => x.kind === 'approval' && x.policy)?.policy || null, approver: steps.find(x => x.kind === 'approval')?.who || null,
      owner: owner(s.dom), agent: s.ag, agents: [...new Set(steps.filter(x => x.kind === 'agent').map(x => x.who))], level,
      rate: s.rate || null, asset: s.asset || null, event: s.ev ? s.ev.id : null, sched: s.sched || null, artefact: s.art ? { type: s.art[0], kind: s.art[1] } : null, form: s.form || null, kpi: s.kpi || null,
      status: 'active', h };
  });

  /* ---------- status: one or two drafts and a paused one per plant, never the live ones ---------- */
  const xs = wfs.filter(w => w.key.startsWith('x') && !w.event);
  if (xs.length) xs[hash(demo.id + 'draft') % xs.length].status = 'draft';
  const gs = wfs.filter(w => ['g-rej', 'g-gr', 'g-kpi'].includes(w.key));
  if (gs.length) gs[hash(demo.id + 'paused') % gs.length].status = 'paused';

  /* ---------- live state: which workflows wait for an approval or are running now ---------- */
  const live = {};
  (demo.approvals || []).forEach(a => {
    const free = w => !live[w.id] && w.status === 'active' && w.steps.some(x => x.kind === 'approval');
    const evAsset = w => w.event && a.title.includes(evById[w.event].asset);
    const w = wfs.find(x => free(x) && evAsset(x) && x.policy === a.policy) || wfs.find(x => free(x) && evAsset(x)) || wfs.find(x => free(x) && x.agent === a.from && x.policy === a.policy)
      || wfs.find(x => free(x) && x.policy === a.policy && x.agents.includes(a.from)) || wfs.find(x => free(x) && x.policy === a.policy && !x.key.startsWith('g-'));
    if (w) live[w.id] = { state: 'waiting', approval: a };
  });
  const runCand = wfs.filter(w => w.event && !live[w.id] && w.status === 'active').sort((x, y) => evById[x.event].minutesAgo - evById[y.event].minutesAgo);
  runCand.slice(0, 2).forEach((w, i) => { if (i === 0 || evById[w.event].minutesAgo <= 45) live[w.id] = { state: 'running' }; });
  if (!Object.values(live).some(l => l.state === 'running')) { const w = wfs.find(x => x.family === 'schedule' && !live[x.id]); if (w) live[w.id] = { state: 'running' }; }

  /* ---------- stats, deterministic and consistent with the plant KPIs ---------- */
  const pool = {}; demo.kpis.forEach(k => { pool[k.group] = (pool[k.group] || 0) + k.lakh; });
  const totalLakh = Object.values(pool).reduce((a, b) => a + b, 0);
  const grp = w => (w.status === 'draft' || w.domain === 'reporting' ? null : P.allSafety ? 'all' : w.domain === 'safety' ? null : KPI_GROUP[w.domain]);
  const weight = w => (1 + (w.h % 5) / 2) * (['wo', 'hold', 'setpoint', 'pr'].includes(w.flow) ? 1.6 : w.flow === 'verify' ? 0.6 : 1);
  const wsum = {}; wfs.forEach(w => { const g = grp(w); if (g) wsum[g] = (wsum[g] || 0) + weight(w); });
  const heavyVision = ['safety', 'sheet-vision', 'conveyor'].includes(demo.id);
  wfs.forEach(w => {
    const h = w.h, F = FLOW[w.flow];
    const st = w.sched ? scheduleTimes(w.sched[3], now) : null;
    let runs = w.sched ? st.perMonth : ({ alert: 5 + h % 14, copilot: 2 + h % 8, business: 6 + h % 34, vision: heavyVision ? 40 + h % 150 : 8 + h % 26, kpi: 3 + h % 10, schedule: 4, form: /handover|shift/i.test(w.name) ? 90 : 14 + h % 50, chain: 3 + h % 10, external: 2 + h % 7 })[w.family];
    if (w.rate) runs = w.rate; if (w.status === 'draft') runs = 0;
    const success = runs ? 90 + ((h >>> 3) % 95) / 10 : 0;
    const med = F.med[0] + ((h >>> 5) % (F.med[1] - F.med[0] + 1));
    const g = grp(w);
    const value = g && runs ? ((g === 'all' ? totalLakh : pool[g] || 0) / 12) * 0.6 * (weight(w) / wsum[g]) : 0;
    w.stats = { runs30: runs, success: Math.round(success * 10) / 10, medianMin: runs ? med : 0, hoursSaved: Math.round(runs * F.manualH * (success / 100)), valueLakh: Math.round(value * 10) / 10 };
    w.next = w.status === 'draft' ? { t: null, text: 'Not released' } : st ? { t: st.next, text: st.text } : { t: null, text: w.family === 'chain' ? 'When the parent workflow finishes' : w.family === 'copilot' ? 'When someone asks' : 'On the next trigger' };
    w.runs = w.status === 'draft' ? [] : makeRuns(w, live[w.id], st);
    w.lastRun = w.runs[0] ? w.runs[0].start : null;
    w.live = live[w.id] ? live[w.id].state : null;
    delete w.h; delete w.key; delete w.rate;
  });

  function makeRuns(w, lv, st) {
    const h = w.h; const n = 3 + (h % 4);
    const gap = (30 * DAY) / Math.max(1, w.stats.runs30);
    const ev = w.event ? evById[w.event] : null;
    const gi = w.steps.findIndex(x => x.kind === 'approval');
    const runs = [];
    let t = lv && lv.state === 'waiting' ? db.at(lv.approval.minutesAgo + 4 + (h % 5)) : ev && lv ? db.at(ev.minutesAgo + 1) : st && st.prev ? st.prev : now - (25 + (h % 300)) * MIN - (lv ? 0 : Math.min(gap * 0.3, 2 * DAY));
    if (lv && lv.state === 'running' && !ev) t = now - (2 + (h % 3)) * MIN;
    for (let i = 0; i < n; i++) {
      const rh = hash(w.id + ':' + i);
      let outcome = 'Completed';
      if (i === 0 && lv) outcome = lv.state === 'waiting' ? 'Waiting for approval' : 'Running';
      else if (rh % 23 === 0) outcome = 'Failed';
      else if (gi >= 0 && rh % 11 === 0) outcome = 'Rejected';
      else if (['alert', 'kpi', 'vision'].includes(w.family) && w.steps.some(x => x.kind === 'decision') && rh % 7 === 0) outcome = 'No action needed';
      const stopAt = outcome === 'Waiting for approval' || outcome === 'Rejected' ? gi : outcome === 'Failed' ? 1 : outcome === 'No action needed' ? w.steps.findIndex(x => x.kind === 'decision')
        : outcome === 'Running' ? (ev ? Math.max(2, w.steps.findIndex(x => x.kind === 'verify')) : 2) : w.steps.length;
      let ts = t; const steps = [];
      w.steps.forEach((s, j) => {
        const d = ({ trigger: 0, context: 20 + (rh % 40), agent: 60 + ((rh >>> (j % 8)) % 170), decision: 3, approval: (9 + ((rh >>> 4) % 70)) * 60, action: 12 + (rh % 30), notify: 4, verify: 24 * 3600, learn: 20 })[s.kind] * 1000;
        let state = 'done', note = '';
        if (j > stopAt) state = 'skipped';
        else if (j === stopAt) {
          if (outcome === 'Waiting for approval') { state = 'waiting'; note = `Waiting for the ${lc(s.who)} · policy ${lv.approval.policy}`; }
          else if (outcome === 'Rejected') { state = 'failed'; note = 'Rejected: ' + ['window not available this week', 'cost above the monthly budget', 'needs a second quote', 'production priority'][rh % 4]; }
          else if (outcome === 'Failed') { state = 'failed'; note = ['Connector timeout after 30 s, retry failed', 'Source tag frozen: data quality check stopped the run', 'Tool call denied by policy P-06'][rh % 3]; }
          else if (outcome === 'No action needed') { note = 'Inside limits after the check. Closed without action.'; }
          else if (outcome === 'Running') { state = 'running'; note = s.kind === 'verify' ? 'Watching the response to the action' : 'Working'; }
        } else if (s.kind === 'verify' && outcome === 'Completed' && now - ts < 26 * HR && w.flow !== 'report') { state = 'pending'; note = 'Check is due after the hold time'; }
        else if (s.kind === 'learn' && steps.some(x => x.state === 'pending')) { state = 'pending'; }
        if (state === 'done' || (j === stopAt && outcome === 'No action needed')) ts += d;
        const tStep = state === 'skipped' || state === 'pending' ? null : Math.min(ts, now);
        steps.push({ kind: s.kind, who: s.who, state, t: tStep, note });
      });
      const ended = !['Running', 'Waiting for approval'].includes(outcome);
      const doneTs = steps.filter(x => x.t && (x.state === 'done' || x.state === 'failed') && x.kind !== 'verify' && x.kind !== 'learn').map(x => x.t);
      const end = ended ? Math.min(now, doneTs.length ? Math.max(...doneTs) : t) : null;
      const what = ev && i === 0 ? ev.title : w.sched ? w.sched[3] : w.trigger.ask ? `“${w.trigger.ask}”` : w.trigger.text;
      const link = i === 0 && lv && lv.state === 'waiting' ? { to: `messages/${demo.id}-${lv.approval.id}`, label: 'Approval request' }
        : i === 0 && ev ? { to: `messages/${demo.id}-${ev.id}`, label: `Alert · ${ev.asset}` } : w.artefact && outcome === 'Completed' ? { to: 'artefactory', label: 'Artefactory' } : null;
      runs.push({ id: `${w.id}:${i}`, wf: w.id, start: t, end, outcome, what, steps, link, trace: 'tr-' + (rh % 1048576).toString(16).padStart(5, '0'),
        approval: outcome === 'Waiting for approval' ? { title: lv.approval.title, policy: lv.approval.policy, who: w.steps[gi].who, from: lv.approval.from } : null });
      /* step back to the run before */
      if (st && st.prev) { const back = scheduleTimes(w.sched[3], t - MIN); t = back.prev || t - gap; }
      else t -= gap * (0.6 + ((rh >>> 6) % 80) / 100) + (i === 0 && lv ? (30 + (rh % 400)) * MIN : 0);
    }
    return runs;
  }
  return wfs;
}

/** Totals for the header tiles. */
export function summarise(wfs) {
  const act = wfs.filter(w => w.status === 'active');
  const sum = f => Math.round(wfs.reduce((a, w) => a + f(w), 0) * 10) / 10;
  return { active: act.length, total: wfs.length, runs30: sum(w => w.stats.runs30), waiting: wfs.reduce((a, w) => a + w.runs.filter(r => r.outcome === 'Waiting for approval').length, 0),
    running: wfs.reduce((a, w) => a + w.runs.filter(r => r.outcome === 'Running').length, 0), hoursSaved: sum(w => w.stats.hoursSaved), valueLakh: sum(w => w.stats.valueLakh) };
}

/** One starting point per trigger family, for "New workflow". */
export function templatesFor(demo) {
  const spot = demo.maintenance.spotlight;
  const ev = (demo.events || []).find(e => e.title);
  const form = (demo.forms || [])[0];
  const k = demo.kpis[0];
  return [
    { family: 'alert', title: 'RCA on a set of alert conditions', prompt: `Create an Autopilot workflow: when two conditions on ${ev ? ev.asset : spot} are true together for 10 minutes, run a root cause analysis and draft a work order for approval.` },
    { family: 'copilot', title: 'Start from a Copilot request', prompt: `Create an Autopilot workflow that I can start by asking: “Start a prevention plan for ${spot}”.` },
    { family: 'business', title: 'React to an ERP or CMMS event', prompt: 'Create an Autopilot workflow: when a preventive maintenance order is released in the CMMS, review the task list against asset condition.' },
    { family: 'vision', title: 'Act on a detection or inspection', prompt: 'Create an Autopilot workflow: when a defect or a violation is detected, classify it, find the cause and tell the owner.' },
    { family: 'kpi', title: 'Watch a KPI or a forecast', prompt: `Create an Autopilot workflow: when ${k.name} is off target for 3 days, split the gap into causes and send a brief.` },
    { family: 'schedule', title: 'Run on a schedule', prompt: 'Create an Autopilot workflow: every Monday at 09:00, build a review of last week and send it to the plant head.' },
    { family: 'form', title: 'Follow up a form or an approval', prompt: `Create an Autopilot workflow: when the form “${form ? form.name : 'Shift handover'}” is submitted, turn abnormal items into actions.` },
    { family: 'chain', title: 'Chain after another workflow', prompt: 'Create an Autopilot workflow: 7 days after an RCA work order is closed, verify the fix with data and save the lesson learned.' },
    { family: 'external', title: 'Use an outside signal', prompt: 'Create an Autopilot workflow: when the weather forecast or a grid notice changes the plan for tomorrow, prepare the plant plan.' },
  ];
}

export const policyOf = id => POLICIES.find(p => p.id === id);
export const fmtDur = min => (min >= 90 ? `${Math.round(min / 6) / 10} h` : `${Math.round(min)} min`);
export const fmtLakh = l => (l >= 100 ? `₹${(l / 100).toFixed(2)} Cr` : `₹${l.toFixed(1)} L`);
