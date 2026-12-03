/* Sidebar sections. Decision boards tell a story and prompt a decision (briefings, RCA, recommendations, plans, capex).
   Monitoring is for watching the plant live (live KPI boards, SCADA-like views, networks, trends).
   A curated catalogue per plant sets { section, group, order } on seeded artefacts; other artefacts are classified by type. */
export const SECTION_LABEL = { decision: 'Decision boards', monitoring: 'Monitoring' };

/* artefact key (without the '<demo>-' prefix) → [section, group, order, name?] */
export const CATALOGUE = {
  ems: {
    'brief': ['decision', 'Briefings and reports', 1, 'Daily energy briefing'],
    'review': ['decision', 'Briefings and reports', 2, 'Monthly energy review'],
    'rca': ['decision', 'Act now', 3, 'Alerts · RCA and recommendations'],
    'maintenance': ['decision', 'Act now', 4, 'Utility maintenance recommendations'],
    'setpoints': ['decision', 'Optimise', 5, 'Utility setpoint optimisation'],
    'cost': ['decision', 'Optimise', 6, 'Energy cost and loss reduction'],
    'supply': ['decision', 'Plan', 7, 'Energy supply and demand plan'],
    'tariff': ['decision', 'Plan', 8, 'Tariff and contract demand advisory'],
    'capex': ['decision', 'Invest', 9, 'Capex recommendations · energy audit'],
    'overview': ['monitoring', 'Live dashboards', 1, 'Energy overview · live'],
    'energy': ['monitoring', 'Live dashboards', 2],
    'd-spec': ['monitoring', 'Live dashboards', 3],
    'd-demand': ['monitoring', 'Live dashboards', 4],
    'realtime': ['monitoring', 'Live dashboards', 5, 'Utilities live monitor'],
    'trends': ['monitoring', 'Live dashboards', 6, 'Trend explorer'],
    'mimic-energy-flow': ['monitoring', 'Power network', 7],
    'mimic-sld': ['monitoring', 'Power network', 8],
    'mimic-busbar': ['monitoring', 'Power network', 9],
    'd-transformers': ['monitoring', 'Power network', 10],
    'mimic-power-quality': ['monitoring', 'Power network', 11, 'Power quality · live panel'],
    'quality': ['monitoring', 'Power network', 12, 'Power quality · compliance'],
    'mimic-dg-vfd': ['monitoring', 'Power network', 13],
    'mimic-air-network': ['monitoring', 'Utility networks', 14],
    'mimic-chw-circuit': ['monitoring', 'Utility networks', 15],
    'mimic-steam-network': ['monitoring', 'Utility networks', 16],
    'mimic-gas-network': ['monitoring', 'Utility networks', 17],
  },
  conveyor: {
    'rca': ['decision', 'Act now', 1, 'Belt and tray alerts · RCA'],
    'maintenance': ['decision', 'Act now', 2, 'Conveyor maintenance recommendations'],
    'setpoints': ['decision', 'Optimise', 3, 'Conveyor setpoint recommendations'],
    'cost': ['decision', 'Optimise', 4, 'Downtime and loss reduction'],
    'page': ['decision', 'Briefings and reports', 5],
    'mimic-conveyor-network': ['monitoring', 'Live views', 1],
    'mimic-belt-health': ['monitoring', 'Live views', 2],
    'mimic-tray-health': ['monitoring', 'Live views', 3],
    'overview': ['monitoring', 'Live dashboards', 4, 'Conveying overview · live'],
    'realtime': ['monitoring', 'Live dashboards', 5],
    'twin': ['monitoring', 'Live dashboards', 6],
    'quality': ['monitoring', 'Live dashboards', 7],
  },
  'sheet-vision': {
    'rca': ['decision', 'Act now', 1, 'Defect alerts · RCA and recommendations'],
    'mimic-coil-map': ['decision', 'Act now', 2, 'Coil grading · prime, secondary or hold'],
    'quality': ['decision', 'Optimise', 3],
    'setpoints': ['decision', 'Optimise', 4, 'Process setpoint recommendations'],
    'cost': ['decision', 'Optimise', 5],
    'maintenance': ['decision', 'Act now', 6, 'Roll and camera maintenance recommendations'],
    'page': ['decision', 'Briefings and reports', 7],
    'mimic-line-overview': ['monitoring', 'Live views', 1],
    'mimic-inspection-live': ['monitoring', 'Live views', 2],
    'overview': ['monitoring', 'Live dashboards', 3, 'Lines overview · live'],
    'realtime': ['monitoring', 'Live dashboards', 4],
  },
  safety: {
    'rca': ['decision', 'Act now', 1, 'Safety alerts · RCA and recommendations'],
    'mimic-incident-review': ['decision', 'Act now', 2],
    'setpoints': ['decision', 'Optimise', 3, 'Detection rule and threshold recommendations'],
    'page': ['decision', 'Briefings and reports', 4],
    'mimic-camera-wall': ['monitoring', 'Live views', 1],
    'mimic-site-map': ['monitoring', 'Live views', 2],
    'overview': ['monitoring', 'Live dashboards', 3, 'Safety overview · live'],
    'realtime': ['monitoring', 'Live dashboards', 4, 'Cameras and zones · live'],
  },
  chemicals: {
    'mimic-golden-batch': ['decision', 'Act now', 1],
    'rca': ['decision', 'Act now', 2, 'Batch deviations · RCA and recommendations'],
    'mimic-batch-compare': ['decision', 'Optimise', 3],
    'setpoints': ['decision', 'Optimise', 4, 'Recipe setpoint recommendations'],
    'cost': ['decision', 'Optimise', 5],
    'maintenance': ['decision', 'Act now', 6],
    'page': ['decision', 'Briefings and reports', 7],
    'mimic-reactor-scada': ['monitoring', 'Live views', 1],
    'overview': ['monitoring', 'Live dashboards', 2, 'Plant overview · live'],
    'realtime': ['monitoring', 'Live dashboards', 3],
    'quality': ['monitoring', 'Live dashboards', 4],
    'energy': ['monitoring', 'Live dashboards', 5],
    'twin': ['monitoring', 'Live dashboards', 6],
  },
  logbook: {
    'mimic-logbook-today': ['monitoring', 'Logbook', 1],
    'form-machine-logsheet': ['monitoring', 'Fill a form', 2],
    'form-pm-checklist': ['monitoring', 'Fill a form', 3],
    'form-lab-record': ['monitoring', 'Fill a form', 4],
    'form-breakdown-rca': ['monitoring', 'Fill a form', 5],
    'form-production-entry': ['monitoring', 'Fill a form', 6],
    'form-shift-handover': ['monitoring', 'Fill a form', 7],
    'realtime': ['monitoring', 'Live dashboards', 8],
    'mimic-workflow-tracker': ['decision', 'Act now', 1],
    'rca': ['decision', 'Act now', 2, 'Entry alerts · RCA and recommendations'],
    'maintenance': ['decision', 'Act now', 3],
    'mimic-entry-analytics': ['decision', 'Analyse', 4],
    'quality': ['decision', 'Analyse', 5],
    'cost': ['decision', 'Analyse', 6],
    'mimic-paper-vs-digital': ['decision', 'Briefings and reports', 7],
    'page': ['decision', 'Briefings and reports', 8],
  },
  textiles: {
    'page': ['decision', 'Briefing for promoters', 1, 'Promoter briefing · the complex on one page'],
    'rca': ['decision', 'Act now', 2, 'Alerts · root cause and recommendation'],
    'maintenance': ['decision', 'Act now', 3, 'Maintenance recommendations'],
    'setpoints': ['decision', 'Optimise', 4, 'Setpoint advisor · spinning, texturising and utilities'],
    'quality': ['decision', 'Optimise', 5, 'Grade loss, waste and package quality'],
    'cost': ['decision', 'Optimise', 6, 'Conversion cost and losses in ₹'],
    'energy': ['decision', 'Optimise', 7, 'Energy · power, air and utilities cost'],
    'overview': ['monitoring', 'Live dashboards', 1, 'Complex overview · live'],
    'kpis': ['monitoring', 'Live dashboards', 2],
    'realtime': ['monitoring', 'Live dashboards', 3],
    'twin': ['monitoring', 'Live dashboards', 4],
    'mimic-poly-spinning': ['monitoring', 'Process views', 5],
    'mimic-dty-hall': ['monitoring', 'Process views', 6],
    'mimic-cotton-spinning': ['monitoring', 'Process views', 7],
    'mimic-utilities': ['monitoring', 'Process views', 8],
    'mimic-package-vision': ['monitoring', 'Vision', 9],
    'mimic-vision-wall': ['monitoring', 'Vision', 10],
  },
};

/** Extra EMS decision artefacts (seeded only for plants that list them). key → { type, name, spec } */
export const EXTRA_DECISION = {
  ems: [
    { key: 'brief', type: 'html', spec: { kind: 'ems-brief' } },
    { key: 'review', type: 'html', spec: { kind: 'ems-review' } },
    { key: 'supply', type: 'dash', spec: { view: 'supply-plan' } },
    { key: 'tariff', type: 'dash', spec: { view: 'tariff' } },
    { key: 'capex', type: 'dash', spec: { view: 'capex' } },
    { key: 'trends', type: 'dash', spec: { view: 'trends' } },
  ],
};

/** Section of an artefact: its own spec.section, else a default by type (plants not yet curated). */
export function sectionOf(a) {
  if (a.spec?.section) return a.spec.section === 'none' ? null : a.spec.section;
  const v = a.spec?.view;
  if (a.type === 'dash' && ['mimic', 'realtime', 'twin', 'overview', 'energy', 'trends'].includes(v)) return 'monitoring';
  if ((a.type === 'dash' && ['rca', 'setpoints', 'maintenance', 'supply-plan', 'tariff', 'capex', 'cost'].includes(v)) || a.type === 'html') return 'decision';
  return null;
}
export const groupOf = a => a.spec?.group || (sectionOf(a) === 'monitoring' ? (a.spec?.view === 'mimic' ? 'Process views' : 'Live dashboards') : a.type === 'html' ? 'Briefings and reports' : 'Recommendations');
