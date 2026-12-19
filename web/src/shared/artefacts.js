/* Artefact catalogue shared by the app and the server.
   Types: dash (dashboard), xlsx (sheet), pptx (presentation), docx (document), form.
   A dashboard's spec.view is one of: kpis, overview, maintenance, cost, quality, energy (built-in boards),
   twin { asset }, realtime { assets }, setpoints, or custom { widgets } (for agent-made boards). */

export const TYPES = {
  dash: { label: 'Dashboard', plural: 'Dashboards', ext: 'HTML' },
  xlsx: { label: 'Sheet', plural: 'Sheets', ext: 'XLSX' },
  pptx: { label: 'Presentation', plural: 'Presentations', ext: 'PPTX' },
  docx: { label: 'Document', plural: 'Documents', ext: 'DOCX' },
  form: { label: 'Form', plural: 'Forms', ext: 'FORM' },
  html: { label: 'HTML page', plural: 'HTML pages', ext: 'HTML' },
};
export const VIEWS = ['kpis', 'overview', 'maintenance', 'cost', 'quality', 'energy', 'twin', 'realtime', 'setpoints', 'mimic', 'rca', 'supply-plan', 'tariff', 'capex', 'trends', 'custom'];
export const WIDGETS = ['kpis', 'kpi_trend', 'tag_trend', 'asset_health', 'losses', 'energy', 'alerts', 'setpoints', 'live', 'text', 'headline', 'kpi_compare', 'gauge', 'pareto', 'table', 'production', 'site_compare'];
const DEFAULT_NAMES = { kpis: 'KPI scorecard', overview: 'Plant overview', maintenance: 'Maintenance', cost: 'Cost conversion', quality: 'Quality', energy: 'Energy & utilities' };
export const dashName = (demo, view) => (demo.dashNames && demo.dashNames[view]) || DEFAULT_NAMES[view];

import { MIMICS } from './mimics.js';
import { CATALOGUE, EXTRA_DECISION } from './sections.js';

const M = 60e3;
const V = (v, by, minsAgo, note, now) => ({ v, by, when: now - minsAgo * M, note });
const owner = demo => demo.id;

/** Seed artefacts for one demo. Deterministic ids so the server and app agree. */
export function seedFor(demo, now = Date.now()) {
  const o = owner(demo);
  const A = (key, type, name, spec, versions, extra = {}) => ({ id: `${demo.id}-${key}`, type, demo: demo.id, name, owner: o, shared: ['master'], spec, versions, ...extra });
  const spot = demo.maintenance?.spotlight;
  const spotAsset = demo.areas.flatMap(a => a.lines.flatMap(l => l.assets)).find(x => x[0] === spot);
  const list = [
    A('kpis', 'dash', dashName(demo, 'kpis'), { view: 'kpis', shortcut: 1 }, [V(9, 'Faclon', 60 * 24 * 3, 'Targets updated for H2', now), V(8, 'Faclon', 60 * 24 * 30, 'Added value realised column', now)]),
    A('overview', 'dash', dashName(demo, 'overview'), { view: 'overview', shortcut: 2 }, [V(14, 'Copilot for Master', 180, 'Added needs-attention feed', now), V(13, 'Master', 60 * 24 * 6, 'Re-ordered tiles', now)]),
    A('maintenance', 'dash', dashName(demo, 'maintenance'), { view: 'maintenance', shortcut: 3 }, [V(11, 'Asset Health Agent', 95, 'Added remaining-life column', now), V(10, 'Faclon', 60 * 24 * 12, 'Criticality filter', now)]),
    A('cost', 'dash', dashName(demo, 'cost'), { view: 'cost', shortcut: 4 }, [V(7, 'Copilot for Master', 300, 'Added cost bridge', now), V(6, 'Faclon', 60 * 24 * 20, 'Loss tree by line', now)]),
    A('quality', 'dash', dashName(demo, 'quality'), { view: 'quality', shortcut: 5 }, [V(6, 'Quality Agent', 140, 'Added SPC limits', now), V(5, 'Faclon', 60 * 24 * 25, 'Defect Pareto', now)]),
    A('energy', 'dash', dashName(demo, 'energy'), { view: 'energy', shortcut: 6 }, [V(8, 'Energy Agent', 420, 'Added weekly load pattern', now), V(7, 'Faclon', 60 * 24 * 15, 'Contract demand line', now)]),
    A('twin', 'dash', `${spot} · ${spotAsset ? spotAsset[1] : 'asset'} twin`, { view: 'twin', asset: spot, shortcut: 7 }, [V(4, 'Asset Health Agent', 25, 'Linked latest diagnosis', now), V(3, 'Faclon', 60 * 24 * 9, 'Added data-source bindings', now)]),
    A('realtime', 'dash', (demo.realtime && demo.realtime.title) || 'Live operations monitor', { view: 'realtime', assets: demo.realtime?.assets, shortcut: 8 }, [V(5, 'Faclon', 60 * 24 * 2, 'Ten-second refresh', now)]),
    A('setpoints', 'dash', 'Setpoint advisor', { view: 'setpoints', shortcut: 9 }, [V(3, 'Process Agent', 70, 'New recommendations from overnight run', now), V(2, 'Faclon', 60 * 24 * 10, 'Approval flow added', now)]),
    A('sheet', 'xlsx', 'KPI and losses sheet', { kind: 'daily' }, [V(32, 'Cost Conversion Agent', 400, 'Daily refresh', now), V(31, 'Cost Conversion Agent', 1840, 'Daily refresh', now)]),
    A('deck', 'pptx', 'Monthly operations review', { kind: 'monthly' }, [V(5, 'Master', 230, 'Edited decisions slide', now), V(4, 'Copilot for Master', 260, 'Refreshed with month-to-date data', now)]),
    A('daily', 'docx', 'Daily performance report', { kind: 'report' }, [V(58, 'Report Agent', 95, 'Scheduled run', now), V(57, 'Report Agent', 95 + 1440, 'Scheduled run', now)]),
    A('value', 'docx', 'Value realisation note', { kind: 'note' }, [V(3, 'Plant controller', 1700, 'Finance validation added', now), V(2, 'Master', 6000, 'Added energy section', now)]),
    A('page', 'html', `${demo.company} · plant one-pager`, { kind: 'onepager' }, [V(2, 'Copilot for Master', 60 * 5, 'Refreshed with live KPIs', now), V(1, 'Faclon', 60 * 24 * 6, 'Created as a shareable web page', now)]),
    A('rca', 'dash', 'Anomalies · RCA and recommendations', { view: 'rca' }, [V(6, 'Asset Health Agent', 12, 'New anomaly added with evidence', now), V(5, 'Faclon', 60 * 24 * 5, 'Grouped by asset and status', now)]),
    ...(MIMICS[demo.id] || []).map((m, i) => A('mimic-' + m.id, 'dash', m.name, { view: 'mimic', mimic: m.id, ...(i === 0 ? { shortcut: 10 } : {}), ...(m.section ? { section: m.section, group: m.group, order: m.order } : {}) }, [V(3 + i, 'Faclon', 60 * (20 + i * 7), 'Live bindings checked against the UNS', now), V(1, 'Faclon', 60 * 24 * (12 + i), 'Drawn from the plant P&ID and SLD', now)])),
    ...(demo.forms || []).map((f, i) => A('form-' + f.id, 'form', f.name, { form: f.id }, [V(2 + i, 'Faclon', 60 * 24 * (4 + i * 3), 'Fields reviewed with the plant', now)])),
    ...(EXTRA_DECISION[demo.id] || []).map((x, i) => A(x.key, x.type, x.key, x.spec, [V(1, 'Faclon', 60 * (30 + i * 11), 'Created for the decision boards', now)])),
  ];
  return list;
}

/** Apply the plant's section catalogue (decision boards / monitoring): section, group, order and an optional name. */
function applyCatalogue(demo, list) {
  const cat = CATALOGUE[demo.id]; if (!cat) return list;
  return list.map(a => {
    const c = cat[a.id.slice(demo.id.length + 1)];
    const spec = { ...a.spec }; delete spec.shortcut;
    /* 3D twins carry their own section, group and order: keep them even when the plant's catalogue does not list them */
    if (!c) return a.spec?.section === 'twins' ? { ...a, spec } : { ...a, spec: { ...spec, section: 'none' } };
    return { ...a, name: c[3] || a.name, spec: { ...spec, section: c[0], group: c[1], order: c[2] } };
  });
}

/** Extra custom dashboards, one set per plant. Each board is built for one user and the decisions they make;
    widget types and options are listed in ARTEFACT_HELP. Only real KPI ids, asset ids and tag keys of each plant. */
const B = (key, name, widgets) => ({ key, name, spec: { view: 'custom', widgets } });
export const EXTRA = {
  auto: [
    /* Plant head: am I on target, what is the gap worth, where do I lose, what must I decide today? */
    B('d-head', 'Plant head daily view', [{ type: 'headline', ids: ['oee', 'conv', 'fpy', 'ppm', 'sec', 'udt'] }, { type: 'kpis', ids: ['oee', 'conv', 'fpy', 'ppm', 'sec', 'udt'] },
      { type: 'production' }, { type: 'kpi_trend', id: 'oee' }, { type: 'pareto', source: 'losses' }, { type: 'alerts' }, { type: 'table', of: 'lines', highlight: 'Sprocket Line 2' }]),
    /* Line lead, Sprocket Line 2: will HB-04 last to the planned stop, and what is holding the line back? */
    B('d-sl2', 'Sprocket Line 2 war room', [{ type: 'kpis', ids: ['oee', 'chg', 'avail', 'mtbf'] }, { type: 'tag_trend', asset: 'HB-04', tag: 'spindle_vibration' }, { type: 'tag_trend', asset: 'HB-04', tag: 'bearing_temp' },
      { type: 'live', assets: ['HB-03', 'HB-04'] }, { type: 'asset_health', assets: ['HB-01', 'HB-02', 'HB-03', 'HB-04'] }, { type: 'table', of: 'lines', highlight: 'Sprocket Line 2' }, { type: 'alerts', assets: ['HB-03', 'HB-04'] }]),
  ],
  cement: [
    /* Kiln head: is the kiln stable and efficient, is a stop coming, which setpoint to change? */
    B('d-kiln', 'Kiln command view', [{ type: 'kpis', ids: ['krf', 'heat', 'tsr', 'fcao', 'udt', 'power'] }, { type: 'tag_trend', asset: 'PH-01', tag: 'jam_index' }, { type: 'tag_trend', asset: 'HB-01', tag: 'sph' },
      { type: 'tag_trend', asset: 'KL-01', tag: 'fcao_pred' }, { type: 'live', assets: ['KL-01', 'PH-01', 'PC-01', 'CL-01', 'AFR-01'] }, { type: 'setpoints' }, { type: 'alerts', assets: ['KL-01', 'PH-01', 'HB-01', 'CL-01', 'AFR-01'] }]),
  ],
  steel: [
    /* Mill manager: yield and utilisation vs target, cobble and gearbox risk, top losses. */
    B('d-mill', 'Mill war room', [{ type: 'kpis', ids: ['yield', 'util', 'cobbles', 'udt', 'fuel', 'rej'] }, { type: 'production' }, { type: 'pareto', source: 'losses' },
      { type: 'tag_trend', asset: 'FS-01', tag: 'gearbox_vibration' }, { type: 'tag_trend', asset: 'RHF-01', tag: 'zone3_temp' }, { type: 'live', assets: ['RS-01', 'IS-01', 'FS-01', 'RHF-01'] }, { type: 'alerts', assets: ['RS-01', 'IS-01', 'FS-01', 'RHF-01', 'CCM-01'] }]),
  ],
  'pharma-api': [
    /* Shift-in-charge, API block: batches on plan, reactor and dryer inside limits, what to escalate. */
    B('d-shift', 'API block shift-in-charge board', [{ type: 'kpis', ids: ['yield', 'cycle', 'rft', 'dev', 'oee', 'solvent'] }, { type: 'production' }, { type: 'alerts' },
      { type: 'tag_trend', asset: 'R-102', tag: 'mass_temp' }, { type: 'tag_trend', asset: 'RCVD-301', tag: 'dry_time' }, { type: 'live', assets: ['R-101', 'R-102', 'R-103', 'CF-202', 'RCVD-301', 'DC-401'] }, { type: 'asset_health', limit: 6 }]),
    /* Plant head / finance: where yield, solvent and time go, and what each fix is worth. */
    B('d-yield', 'Yield, solvent and cost war room', [{ type: 'headline', ids: ['yield', 'solvent', 'conv', 'cycle', 'sec', 'steam'] }, { type: 'kpis', ids: ['yield', 'solvent', 'conv', 'cycle', 'sec', 'release'] },
      { type: 'pareto', source: 'losses' }, { type: 'pareto', source: 'defects' }, { type: 'tag_trend', asset: 'DC-401', tag: 'dp' }, { type: 'setpoints' }, { type: 'table', of: 'lines' }]),
  ],
  'pharma-formulation': [
    /* Packaging manager: line OEE, clearance and rejects, worst line first. */
    B('d-pack', 'Packaging lines war room', [{ type: 'kpis', ids: ['oee', 'clear', 'yield', 'conv'] }, { type: 'table', of: 'lines', highlight: 'Pack line' }, { type: 'pareto', source: 'losses' },
      { type: 'pareto', source: 'defects' }, { type: 'tag_trend', asset: 'BL-01', tag: 'seal_temp' }, { type: 'live', assets: ['BL-01', 'BL-02', 'VIS-01', 'VIS-02', 'CT-01'] }, { type: 'alerts', assets: ['BL-01', 'BL-02', 'VIS-01', 'VIS-02', 'CT-01'] }]),
    /* QA head: is compression in control, is the GMP environment inside limits, what deviations are open? */
    B('d-gmp', 'Compression and GMP environment', [{ type: 'kpis', ids: ['rft', 'wrsd', 'dev', 'release', 'cpm'] }, { type: 'tag_trend', asset: 'TP-02', tag: 'weight_rsd' }, { type: 'tag_trend', asset: 'TP-02', tag: 'weight' },
      { type: 'table', of: 'tags', tag: 'room_dp' }, { type: 'tag_trend', asset: 'PW-01', tag: 'conductivity' }, { type: 'alerts' }]),
  ],
  solar: [
    /* Portfolio head: energy vs plan and P50, which site is weakest, what the losses are worth. */
    B('d-portfolio', 'Solar portfolio board', [{ type: 'headline', ids: ['pr', 'cuf', 'p50', 'pa', 'soil', 'curt'] }, { type: 'kpis', ids: ['pr', 'cuf', 'p50', 'pa', 'soil', 'curt'] }, { type: 'site_compare' },
      { type: 'production' }, { type: 'pareto', source: 'losses' }, { type: 'kpi_trend', id: 'pr' }, { type: 'alerts' }]),
    /* O&M manager: which inverter, tracker or block to send the crew to first. */
    B('d-om', 'O&M field board', [{ type: 'kpis', ids: ['pa', 'inva', 'omc', 'clean'] }, { type: 'table', of: 'tags', tag: 'igbt_temp' }, { type: 'asset_health', limit: 6 },
      { type: 'tag_trend', asset: 'PV-SMS-01', tag: 'soiling_ratio' }, { type: 'tag_trend', asset: 'KN-TRK-12', tag: 'tracking_error' }, { type: 'pareto', source: 'defects' }, { type: 'setpoints' }]),
  ],
  wind: [
    /* Portfolio head: export vs plan and P50, weakest farm, lost production in MWh and ₹. */
    B('d-portfolio', 'Wind portfolio board', [{ type: 'headline', ids: ['avail', 'cuf', 'pcpi', 'lostprod', 'p50', 'omcost'] }, { type: 'kpis', ids: ['avail', 'cuf', 'pcpi', 'lostprod', 'p50', 'omcost'] }, { type: 'site_compare' },
      { type: 'production' }, { type: 'pareto', source: 'losses' }, { type: 'table', of: 'lines' }, { type: 'alerts' }]),
    /* Reliability engineer: which turbine fails next, and where the gearbox and generator run hot. */
    B('d-turbines', 'Turbine reliability board', [{ type: 'kpis', ids: ['mtbf', 'mttr', 'gbxexc', 'avail'] }, { type: 'table', of: 'tags', tag: 'gbx_hss_temp' }, { type: 'asset_health', limit: 7 },
      { type: 'tag_trend', asset: 'MP-WTG-07', tag: 'gbx_hss_temp' }, { type: 'tag_trend', asset: 'JS-WTG-05', tag: 'gen_wind_temp' }, { type: 'tag_trend', asset: 'JS-WTG-03', tag: 'yaw_misalign' }, { type: 'pareto', source: 'defects' }]),
  ],
  pipes: [
    /* Shift-in-charge, extrusion: output on plan, which line is down or drifting, what to act on this shift. */
    B('d-shift', 'Extrusion shift board', [{ type: 'kpis', ids: ['oee', 'giveaway', 'rej', 'udt', 'sec', 'chg'] }, { type: 'production' }, { type: 'table', of: 'lines' },
      { type: 'tag_trend', asset: 'EXT-L03', tag: 'melt_pressure' }, { type: 'live', assets: ['EXT-L03', 'EXT-L05', 'VAC-L05', 'UTG-L05', 'EXT-L07', 'IMM-14'] }, { type: 'alerts' }]),
    /* Plant head: resin give-away and rejects are the biggest money leak; how big and which line. */
    B('d-giveaway', 'Material give-away war room', [{ type: 'headline', ids: ['giveaway', 'rej', 'oee', 'sec'] }, { type: 'kpis', ids: ['giveaway', 'rej', 'util', 'mcpt'] },
      { type: 'tag_trend', asset: 'UTG-L05', tag: 'weight_m' }, { type: 'table', of: 'tags', tag: 'weight_m', span: 'half' }, { type: 'pareto', source: 'defects' }, { type: 'setpoints' }]),
  ],
  biscuits: [
    /* Shift in-charge: output on plan, which oven or packer is drifting, what to act on this shift. */
    B('d-shift', 'Bakery shift board', [{ type: 'kpis', ids: ['oee', 'giveaway', 'waste', 'ftr', 'udt', 'chg'] }, { type: 'production' }, { type: 'table', of: 'lines' },
      { type: 'tag_trend', asset: 'OVN-L2', tag: 'z2_temp' }, { type: 'live', assets: ['OVN-L1', 'OVN-L2', 'VIS-L2', 'MLD-L1', 'CW-L1', 'PK-L2'] }, { type: 'alerts' }]),
    /* Plant head: pack weight give-away and waste are the biggest money leak; how big and which line. */
    B('d-giveaway', 'Give-away and waste war room', [{ type: 'headline', ids: ['giveaway', 'waste', 'oee', 'gas'] }, { type: 'kpis', ids: ['giveaway', 'waste', 'ftr', 'cpt'] },
      { type: 'tag_trend', asset: 'CW-L1', tag: 'pack_wt' }, { type: 'table', of: 'tags', tag: 'pack_wt', span: 'half' }, { type: 'pareto', source: 'defects' }, { type: 'setpoints' }]),
  ],
  oee: [
    /* Plant head, morning meeting: OEE of every line, the top losses and what is being done. */
    B('d-oee', 'OEE morning board', [{ type: 'kpis', ids: ['oee', 'avail', 'perf', 'qual', 'chg', 'minor'] }, { type: 'losses' }, { type: 'alerts' },
      { type: 'live', assets: ['CNC-03', 'IMM-02', 'EXL-01', 'FIL-01', 'PK-01', 'CPK-01'] }, { type: 'tag_trend', asset: 'CNC-03', tag: 'cycle' }, { type: 'asset_health' }]),
    /* Line managers: speed, stops and rejects of the bottle and packaging lines. */
    B('d-lines', 'Bottle and packaging line watch', [{ type: 'headline', ids: ['oee', 'perf', 'minor', 'scrap'] }, { type: 'tag_trend', asset: 'FIL-01', tag: 'minor_stops' }, { type: 'tag_trend', asset: 'PK-01', tag: 'seal_temp' },
      { type: 'tag_trend', asset: 'IMM-02', tag: 'rejects' }, { type: 'tag_trend', asset: 'VIS-04', tag: 'reject_rate' }, { type: 'table', of: 'tags', tag: 'oee', span: 'half' }, { type: 'pareto', source: 'defects' }]),
  ],
  chips: [
    /* Production manager: fryers, NIR and packers with open alerts. */
    B('d-fryers', 'Fryers, NIR and packers', [{ type: 'kpis', ids: ['yield', 'oil_up', 'giveaway', 'acryl'] }, { type: 'tag_trend', asset: 'FR-2', tag: 'ffa' }, { type: 'tag_trend', asset: 'NIR-2', tag: 'acryl' },
      { type: 'tag_trend', asset: 'PK-22', tag: 'o2' }, { type: 'live', assets: ['FR-2', 'NIR-2', 'SL-1', 'PK-22', 'CW-2', 'SEA-1'] }, { type: 'asset_health' }, { type: 'alerts' }]),
  ],
  airport: [
    /* Terminal engineering head: the assets with open alerts across HVAC, power and movers. */
    B('d-terminal', 'Terminal engineering watch', [{ type: 'kpis', ids: ['kwh_pax', 'plant_kwtr', 'vt_avail', 'mttr'] }, { type: 'tag_trend', asset: 'AHU-D2', tag: 'vel' }, { type: 'tag_trend', asset: 'BD-02', tag: 'ty' },
      { type: 'tag_trend', asset: 'PAX-SEC', tag: 'queue' }, { type: 'live', assets: ['AHU-D2', 'CH-02', 'BD-02', 'UPS-03', 'LFT-04', 'FP-01'] }, { type: 'asset_health' }, { type: 'alerts' }]),
  ],
  pdm: [
    /* Reliability engineer: the machines with open faults and their trends. */
    B('d-machines', 'Machines with open faults', [{ type: 'kpis', ids: ['availability', 'udt', 'caught', 'zone_ab'] }, { type: 'tag_trend', asset: 'ID-02', tag: 'vel' }, { type: 'tag_trend', asset: 'BC-02', tag: 'env' },
      { type: 'tag_trend', asset: 'CWP-03', tag: 'vel' }, { type: 'live', assets: ['ID-02', 'BC-02', 'CWP-03', 'BL-04', 'GB-EX1', 'BFP-02'] }, { type: 'asset_health' }, { type: 'alerts' }]),
  ],
  copper: [
    /* Cell house manager: shorts and current efficiency by section, and what the cameras found. */
    B('d-cellhouse', 'Cell house shift board', [{ type: 'kpis', ids: ['shorts', 'ce', 'kwht', 'grade', 'cathode'] }, { type: 'tag_trend', asset: 'SEC-C', tag: 'shorts' }, { type: 'tag_trend', asset: 'THC-02', tag: 'max' },
      { type: 'live', assets: ['SEC-A', 'SEC-B', 'SEC-C', 'SEC-D', 'SEC-E', 'SEC-F'] }, { type: 'table', of: 'tags', tag: 'shorts', span: 'half' }, { type: 'alerts' }]),
    /* Smelter head: furnace, converters, acid plant and anode quality. */
    B('d-smelter', 'Smelter watch', [{ type: 'headline', ids: ['recovery', 'so2fix', 'anode_ok', 'oee'] }, { type: 'tag_trend', asset: 'PSC-02', tag: 'shell' }, { type: 'tag_trend', asset: 'ACP-01', tag: 'stack' },
      { type: 'tag_trend', asset: 'CW-01', tag: 'wt_dev' }, { type: 'tag_trend', asset: 'FSF-01', tag: 'matte_grade' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  aluminium: [
    /* Potroom manager: anode current imbalance and localised anode effects, shift by shift. */
    B('d-acd', 'Anode current shift board', [{ type: 'kpis', ids: ['imb', 'aef', 'ce', 'kwh', 'metal'] }, { type: 'tag_trend', asset: 'POT-134', tag: 'imb' }, { type: 'tag_trend', asset: 'POT-279', tag: 'lae' },
      { type: 'live', assets: ['POT-112', 'POT-127', 'POT-134', 'POT-148', 'POT-263', 'POT-279'] }, { type: 'table', of: 'tags', tag: 'imb', span: 'half' }, { type: 'alerts' }]),
    /* Carbon plant head: rodding and anode quality that decides the anode current in the pots. */
    B('d-carbon', 'Carbon and rodding watch', [{ type: 'headline', ids: ['netcarbon', 'imb', 'kwh', 'hf'] }, { type: 'tag_trend', asset: 'RSH-01', tag: 'vdrop' }, { type: 'tag_trend', asset: 'RSH-01', tag: 'iron' },
      { type: 'tag_trend', asset: 'ABF-01', tag: 'fire' }, { type: 'tag_trend', asset: 'FTP-01', tag: 'dp' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  refinery: [
    /* Crude unit manager: preheat fouling, heater skin and overhead corrosion, every shift. */
    B('d-crude', 'Crude unit shift board', [{ type: 'kpis', ids: ['feed', 'eii', 'fl', 'dist'] }, { type: 'tag_trend', asset: 'E-107', tag: 'ua' }, { type: 'tag_trend', asset: 'HTR-01', tag: 'skin' },
      { type: 'tag_trend', asset: 'COR-01', tag: 'rate' }, { type: 'live', assets: ['DES-01', 'E-101', 'E-104', 'E-107', 'E-110', 'HTR-01'] }, { type: 'alerts' }]),
    /* Technical services: secondary units, sulphur and flaring. */
    B('d-units', 'Secondary units and emissions watch', [{ type: 'headline', ids: ['grm', 'sulphur', 'flaring', 'avail'] }, { type: 'tag_trend', asset: 'DHDT-01', tag: 's' }, { type: 'tag_trend', asset: 'FLR-01', tag: 'flow' },
      { type: 'tag_trend', asset: 'FCC-01', tag: 'conv' }, { type: 'tag_trend', asset: 'SRU-01', tag: 'so2' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  automobile: [
    /* Assembly manager: cars per hour, stops and andon calls through the shift. */
    B('d-line', 'Line shift board', [{ type: 'kpis', ids: ['jph', 'cars', 'ftt', 'avail'] }, { type: 'tag_trend', asset: 'ASM-FIN', tag: 'jph' }, { type: 'tag_trend', asset: 'ASM-FIN', tag: 'stops' },
      { type: 'live', assets: ['ASM-TRIM', 'ASM-CHS', 'ASM-FIN', 'BUF-WBS', 'BUF-PBS', 'EOL-01'] }, { type: 'alerts' }]),
    /* Quality head: weld, paint, torque and flush at a glance. */
    B('d-quality', 'Quality watch · body, paint and torque', [{ type: 'headline', ids: ['ftt', 'dpu', 'warranty', 'kwh'] }, { type: 'tag_trend', asset: 'BW-R12', tag: 'expel' }, { type: 'tag_trend', asset: 'PT-INSP', tag: 'dirt' },
      { type: 'tag_trend', asset: 'TQ-07', tag: 'nok' }, { type: 'tag_trend', asset: 'BW-GF', tag: 'flush' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  'pulp-fibre': [
    /* Spinning manager: breaks, bath and viscose each shift. */
    B('d-spin', 'Spinning shift board', [{ type: 'kpis', ids: ['fibre', 'agrade', 'breaks', 'cs2'] }, { type: 'tag_trend', asset: 'SP-02', tag: 'breaks' }, { type: 'tag_trend', asset: 'VP-01', tag: 'kw' },
      { type: 'tag_trend', asset: 'SP-01', tag: 'acid' }, { type: 'live', assets: ['SP-01', 'SP-02', 'VP-01', 'AT-01'] }, { type: 'alerts' }]),
    /* Environment head: CS₂ recovery, stack and water. */
    B('d-recovery', 'Recovery and emissions watch', [{ type: 'headline', ids: ['emission', 'cs2', 'water', 'steam'] }, { type: 'tag_trend', asset: 'CS2-01', tag: 'stack' }, { type: 'tag_trend', asset: 'CS2-01', tag: 'rec' },
      { type: 'tag_trend', asset: 'ACID-01', tag: 'dt' }, { type: 'tag_trend', asset: 'DRY-01', tag: 'moist' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  'pulp-paper': [
    /* PM-3 manager: breaks, profile and reels each shift. */
    B('d-pm3', 'PM-3 shift board', [{ type: 'kpis', ids: ['paper', 'eff', 'breaks', 'prime'] }, { type: 'tag_trend', asset: 'PM-3', tag: 'breaks' }, { type: 'tag_trend', asset: 'PM-3', tag: 'cd2s' },
      { type: 'tag_trend', asset: 'WND-01', tag: 'waste' }, { type: 'live', assets: ['PM-3', 'PM3-DRY', 'SP-01', 'WND-01'] }, { type: 'alerts' }]),
    /* Recovery head: boiler, kiln and effluent. */
    B('d-recovery', 'Recovery and environment watch', [{ type: 'headline', ids: ['kiln', 'steam', 'water', 'clo2'] }, { type: 'tag_trend', asset: 'RB-01', tag: 'dp' }, { type: 'tag_trend', asset: 'LK-01', tag: 'resid' },
      { type: 'tag_trend', asset: 'LK-01', tag: 'shell' }, { type: 'tag_trend', asset: 'ETP-01', tag: 'cod' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  fertilizers: [
    /* NPK and dispatch manager: granules and bagging each shift. */
    B('d-npk', 'NPK and bagging shift board', [{ type: 'kpis', ids: ['npk', 'onspec', 'bagoee', 'urea'] }, { type: 'tag_trend', asset: 'GRN-01', tag: 'onspec' }, { type: 'tag_trend', asset: 'GRN-01', tag: 'recycle' },
      { type: 'tag_trend', asset: 'BAG-02', tag: 'rej' }, { type: 'live', assets: ['GRN-01', 'DRY-01', 'BAG-01', 'BAG-02'] }, { type: 'alerts' }]),
    /* Ammonia plant head: compressor, reformer and energy. */
    B('d-ammonia', 'Ammonia plant watch', [{ type: 'headline', ids: ['energy', 'onstream', 'gas', 'dust'] }, { type: 'tag_trend', asset: 'SGC-01', tag: 'vib' }, { type: 'tag_trend', asset: 'REF-01', tag: 'skin' },
      { type: 'tag_trend', asset: 'NH3-01', tag: 'conv' }, { type: 'tag_trend', asset: 'PRL-01', tag: 'dust' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  cmms: [
    /* Maintenance head, morning meeting: what broke, what is predicted, what is planned today. */
    B('d-maint', 'Maintenance morning board', [{ type: 'kpis', ids: ['mtbf', 'mttr', 'pmc', 'udt', 'backlog', 'jh'] }, { type: 'asset_health' }, { type: 'alerts' },
      { type: 'live', assets: ['IDF-01', 'PCC-01', 'AC-02', 'EXT-01', 'HT-01', 'CNV-01'] }, { type: 'tag_trend', asset: 'IDF-01', tag: 'vib' }, { type: 'losses' }]),
    /* Reliability engineer: condition monitoring of the critical rotating and electrical assets. */
    B('d-cbm', 'Condition monitoring watch', [{ type: 'headline', ids: ['mtbf', 'udt', 'oee', 'mcost'] }, { type: 'tag_trend', asset: 'IDF-01', tag: 'vib' }, { type: 'tag_trend', asset: 'PCC-01', tag: 'bb_y' },
      { type: 'tag_trend', asset: 'EXT-01', tag: 'oil_moist' }, { type: 'tag_trend', asset: 'HT-01', tag: 'pd' }, { type: 'table', of: 'tags', tag: 'vib', span: 'half' }, { type: 'pareto', source: 'defects' }]),
  ],
  ems: [
    /* Utility manager: specific power of air, chillers, boilers and DG vs target, and the setpoint to fix each. */
    B('d-spec', 'Specific power and efficiency', [{ type: 'kpis', ids: ['sec', 'air', 'kwtr', 'blreff', 'dgsfc', 'cond'] }, { type: 'kpi_compare', ids: ['sec', 'air', 'kwtr', 'blreff', 'dgsfc', 'cond', 're', 'pf'] },
      { type: 'kpi_trend', id: 'sec' }, { type: 'tag_trend', asset: 'AC-03', tag: 'spec_power' }, { type: 'tag_trend', asset: 'CH-02', tag: 'kw_tr' }, { type: 'tag_trend', asset: 'AR-01', tag: 'leak_pct' }, { type: 'setpoints' }]),
    /* Energy manager / finance: are we inside contract demand, is PF earning the incentive, what the avoidable cost is. */
    B('d-demand', 'Demand, PF and tariff', [{ type: 'kpis', ids: ['md', 'pf', 'cost', 're'] }, { type: 'gauge', id: 'md' }, { type: 'gauge', asset: 'GRID-01', tag: 'kva' }, { type: 'gauge', asset: 'TR-02', tag: 'wind_temp' },
      { type: 'energy' }, { type: 'tag_trend', asset: 'GRID-01', tag: 'pf' }, { type: 'pareto', source: 'losses' }, { type: 'tag_trend', asset: 'SOL-01', tag: 'ac_kw' }, { type: 'alerts', assets: ['GRID-01', 'TR-01', 'TR-02', 'APFC-01', 'HF-01', 'SOL-01'] }]),
    /* Electrical maintenance: transformers, busbars and DG sets running hot or inefficient. */
    B('d-transformers', 'Transformers and DG sets', [{ type: 'kpis', ids: ['md', 'pf', 'dgsfc'] }, { type: 'asset_health', assets: ['TR-01', 'TR-02', 'BB-01', 'BB-02', 'DG-01', 'DG-02', 'UPS-01', 'HF-01'] }, { type: 'live', assets: ['TR-01', 'TR-02', 'BB-01', 'DG-01'] },
      { type: 'tag_trend', asset: 'TR-02', tag: 'wind_temp' }, { type: 'tag_trend', asset: 'BB-01', tag: 'joint_y' }, { type: 'tag_trend', asset: 'TR-02', tag: 'thd_i' }, { type: 'tag_trend', asset: 'DG-01', tag: 'sfc' }]),
  ],
  power: [
    /* Performance engineer: where the net heat rate gap comes from (kcal/kWh and ₹), and the setpoint that closes it. */
    B('d-heatrate', 'Heat rate deviation and losses', [{ type: 'headline', ids: ['nhr', 'beff', 'apc', 'scc', 'ubc', 'spray'] }, { type: 'kpis', ids: ['nhr', 'beff', 'apc', 'scc', 'ubc', 'spray'] }, { type: 'pareto', source: 'losses' },
      { type: 'kpi_trend', id: 'nhr' }, { type: 'tag_trend', asset: 'APH-01', tag: 'gas_out' }, { type: 'tag_trend', asset: 'COND-01', tag: 'back_pressure' }, { type: 'tag_trend', asset: 'ATT-01', tag: 'sh_spray' }, { type: 'tag_trend', asset: 'BLR-01', tag: 'o2' }, { type: 'setpoints' }]),
    /* Electrical / energy engineer: which auxiliary drives eat the APC, and which is wasting power now. */
    B('d-apc', 'Auxiliary power consumption', [{ type: 'kpis', ids: ['apc', 'plf', 'nhr'] }, { type: 'kpi_trend', id: 'apc' }, { type: 'tag_trend', asset: 'CT-01', tag: 'fan_kw' },
      { type: 'table', of: 'tags', tag: 'kw', assets: ['BFP-A', 'BFP-B', 'CWP-A', 'CWP-B', 'ID-A', 'ID-B', 'PA-A', 'PA-B', 'FD-A', 'FD-B', 'MILL-A', 'MILL-B', 'MILL-C', 'MILL-D', 'ESP-01'], limit: 8 },
      { type: 'tag_trend', asset: 'BFP-A', tag: 'recirc_flow' }, { type: 'energy' }, { type: 'alerts', assets: ['BFP-A', 'BFP-B', 'ID-A', 'ID-B', 'CT-01', 'UAT-01'] }]),
  ],
  battery: [
    /* Electrode head: coating loading, burrs and the K-value results they lead to. */
    B('d-electrode', 'Electrode shop watch', [{ type: 'kpis', ids: ['cpk', 'yield', 'fpy', 'scrap'] }, { type: 'tag_trend', asset: 'COAT-02', tag: 'load_e' }, { type: 'tag_trend', asset: 'SLT-01', tag: 'burr' },
      { type: 'tag_trend', asset: 'GRD-01', tag: 'kfail' }, { type: 'live', assets: ['MIX-C1', 'COAT-01', 'COAT-02', 'CAL-01', 'SLT-01', 'NMP-01'] }, { type: 'pareto', source: 'defects' }, { type: 'alerts' }]),
    /* Formation head: channels, dry room and module line. */
    B('d-formation', 'Formation, dry room and module line', [{ type: 'headline', ids: ['cells', 'formch', 'formkwh', 'dew'] }, { type: 'tag_trend', asset: 'FORM-B3', tag: 'ch_fail' }, { type: 'tag_trend', asset: 'DR-1', tag: 'dew' },
      { type: 'tag_trend', asset: 'LWM-01', tag: 'spatter' }, { type: 'table', of: 'tags', tag: 'ch_fail', span: 'half' }, { type: 'asset_health' }, { type: 'alerts' }]),
  ],
  bottling: [
    /* Line manager: OEE, fill, carbonation and rejects on the three lines. */
    B('d-lines', 'Lines shift board', [{ type: 'kpis', ids: ['oee', 'fill', 'inspec', 'mtbf'] }, { type: 'tag_trend', asset: 'FIL-P1', tag: 'under' }, { type: 'tag_trend', asset: 'CRB-P1', tag: 'co2' },
      { type: 'tag_trend', asset: 'BLW-P1', tag: 'thin' }, { type: 'live', assets: ['FIL-P1', 'BLW-P1', 'CRB-P1', 'BW-R2', 'FIL-R2', 'FIL-C3'] }, { type: 'alerts' }]),
    /* Utilities head: water, air, cold and ETP. */
    B('d-utilities', 'Utilities watch', [{ type: 'headline', ids: ['wur', 'kwh', 'co2use', 'sugar_loss'] }, { type: 'tag_trend', asset: 'WTR-01', tag: 'wur' }, { type: 'tag_trend', asset: 'HPC-01', tag: 'leak' },
      { type: 'tag_trend', asset: 'CH-02', tag: 'sup' }, { type: 'tag_trend', asset: 'BW-R2', tag: 'naoh' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  glass: [
    /* Furnace head: crown, regenerators, gas and batch. */
    B('d-hotend', 'Hot end watch', [{ type: 'kpis', ids: ['sec', 'pull', 'cullet', 'nox'] }, { type: 'tag_trend', asset: 'FUR-01', tag: 'crown_max' }, { type: 'tag_trend', asset: 'REG-R', tag: 'dp' },
      { type: 'tag_trend', asset: 'TB-01', tag: 'o2' }, { type: 'live', assets: ['FUR-01', 'REG-L', 'REG-R', 'TB-01', 'MIX-01', 'CUL-01'] }, { type: 'alerts' }]),
    /* Cold end and QA head: defects, breakage and first quality. */
    B('d-coldend', 'Cold end and quality board', [{ type: 'headline', ids: ['yield', 'first', 'seeds', 'brk'] }, { type: 'tag_trend', asset: 'SCN-01', tag: 'seeds' }, { type: 'tag_trend', asset: 'LEH-01', tag: 'dt' },
      { type: 'tag_trend', asset: 'CUT-01', tag: 'brk' }, { type: 'tag_trend', asset: 'SCN-01', tag: 'tin' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  carbon: [
    /* Production head: grade, yield and reactor health shift by shift. */
    B('d-reactors', 'Reactor shift board', [{ type: 'kpis', ids: ['yield', 'oil', 'iodine_ok', 'offgrade', 'avail'] }, { type: 'tag_trend', asset: 'RX-03', tag: 'iodine' }, { type: 'tag_trend', asset: 'RX-01', tag: 'yield' },
      { type: 'live', assets: ['RX-01', 'RX-02', 'RX-03', 'RX-04', 'TK-01', 'TK-02'] }, { type: 'table', of: 'tags', tag: 'iodine', span: 'half' }, { type: 'alerts' }]),
    /* Finishing and utilities head: filters, pellets, stack and power export. */
    B('d-finishing', 'Filters, pellets and power watch', [{ type: 'headline', ids: ['offgrade', 'export', 'pm', 'kwht'] }, { type: 'tag_trend', asset: 'MUF-02', tag: 'bbd' }, { type: 'tag_trend', asset: 'STK-01', tag: 'pm' },
      { type: 'tag_trend', asset: 'PEL-04', tag: 'fines' }, { type: 'tag_trend', asset: 'STG-01', tag: 'export' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  sodaash: [
    /* Production head: towers, kilns and ammonia shift by shift. */
    B('d-process', 'Process shift board', [{ type: 'kpis', ids: ['prod', 'nacl_util', 'nh3loss', 'coke', 'bd_ok'] }, { type: 'tag_trend', asset: 'CAR-04', tag: 'dp' }, { type: 'tag_trend', asset: 'LK-02', tag: 'co2' },
      { type: 'live', assets: ['CAR-01', 'CAR-02', 'CAR-03', 'CAR-04', 'CAR-05', 'CAR-06', 'CAR-07'] }, { type: 'table', of: 'tags', tag: 'dp', span: 'half' }, { type: 'alerts' }]),
    /* Energy manager: steam, cooling water and the outfall. */
    B('d-utilities', 'Steam, cooling and outfall watch', [{ type: 'headline', ids: ['steam', 'kwht', 'nh3loss', 'avail'] }, { type: 'tag_trend', asset: 'CAL-02', tag: 'steam_sp' }, { type: 'tag_trend', asset: 'CTW-02', tag: 'approach' },
      { type: 'tag_trend', asset: 'DS-03', tag: 'nh3_waste' }, { type: 'tag_trend', asset: 'DW-01', tag: 'nh3n' }, { type: 'asset_health' }, { type: 'pareto', source: 'losses' }]),
  ],
  sugar: [
    /* Mill and boiling house in-charge: extraction, steam and the open alerts. */
    B('d-mill', 'Mill and boiling house shift board', [{ type: 'kpis', ids: ['recovery', 'rme', 'polbag', 'steam', 'mte'] }, { type: 'tag_trend', asset: 'MT-01', tag: 'pol_bag' }, { type: 'tag_trend', asset: 'MILL-4', tag: 'wear' },
      { type: 'tag_trend', asset: 'EVAP-01', tag: 'steam_cane' }, { type: 'live', assets: ['MILL-1', 'MILL-2', 'MILL-3', 'MILL-4', 'MILL-5', 'MILL-6'] }, { type: 'table', of: 'tags', tag: 'load', span: 'half' }, { type: 'alerts' }]),
    /* Distillery and cogen heads: fermentation, export and ZLD. */
    B('d-distillery', 'Cogen, distillery and ZLD watch', [{ type: 'headline', ids: ['export', 'blr_eff', 'fe', 'yield'] }, { type: 'tag_trend', asset: 'GRID-01', tag: 'export' }, { type: 'tag_trend', asset: 'FER-3', tag: 'alc' },
      { type: 'tag_trend', asset: 'BLR-02', tag: 'eff' }, { type: 'tag_trend', asset: 'IB-01', tag: 'stock' }, { type: 'asset_health' }, { type: 'table', of: 'tags', tag: 'alc', span: 'half' }]),
  ],
  dairy: [
    /* Production and QA shift in-charge: pasteurisers, CIP and packing. */
    B('d-process', 'Process and food safety shift board', [{ type: 'kpis', ids: ['handled', 'loss', 'complaints', 'cip_time', 'fat_rec'] }, { type: 'tag_trend', asset: 'PAST-2', tag: 'fdv' }, { type: 'tag_trend', asset: 'CIP-3', tag: 'ret' },
      { type: 'live', assets: ['PAST-1', 'PAST-2', 'PAST-3', 'CIP-1', 'CIP-2', 'CIP-3'] }, { type: 'table', of: 'tags', tag: 'temp', span: 'half' }, { type: 'alerts' }]),
    /* Engineering manager: refrigeration, cold rooms and powder plant. */
    B('d-utilities', 'Refrigeration and powder plant watch', [{ type: 'headline', ids: ['kwh', 'steam', 'snf_rec', 'cip_chem'] }, { type: 'tag_trend', asset: 'NH3-2', tag: 'kwtr' }, { type: 'tag_trend', asset: 'CS-2', tag: 'temp' },
      { type: 'tag_trend', asset: 'SPD-1', tag: 'moist' }, { type: 'tag_trend', asset: 'GHE-1', tag: 'residue' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
  coalmine: [
    /* Mine manager, shift meeting: shovels, dumpers, walls and tyres in the pit. */
    B('d-pit', 'Pit shift board', [{ type: 'kpis', ids: ['coal', 'ob', 'avail', 'util', 'fuel'] }, { type: 'tag_trend', asset: 'SH-03', tag: 'queue' }, { type: 'tag_trend', asset: 'SSR-01', tag: 'vel' },
      { type: 'tag_trend', asset: 'DT-114', tag: 'tyre_temp' }, { type: 'live', assets: ['SH-01', 'SH-03', 'SH-04', 'SH-02', 'SH-05', 'DL-01'] }, { type: 'asset_health' }, { type: 'alerts' }]),
    /* CHP manager: belts, silos, rakes and coal grade. */
    B('d-chp', 'CHP and dispatch watch', [{ type: 'headline', ids: ['rake', 'demurrage', 'slip', 'coal'] }, { type: 'tag_trend', asset: 'CV-02', tag: 'drift' }, { type: 'tag_trend', asset: 'SILO-02', tag: 'level' },
      { type: 'tag_trend', asset: 'COA-01', tag: 'ash' }, { type: 'tag_trend', asset: 'RLS-01', tag: 'load_time' }, { type: 'table', of: 'tags', tag: 'level', span: 'half' }, { type: 'pareto', source: 'defects' }]),
  ],
  water: [
    /* WTP head: dosing, filters, treated water and distribution. */
    B('d-wtp', 'WTP shift board', [{ type: 'kpis', ids: ['supply', 'turb_ok', 'chem', 'kwh_wtp', 'nrw'] }, { type: 'tag_trend', asset: 'DOS-01', tag: 'alum' }, { type: 'tag_trend', asset: 'RWQ-01', tag: 'turb' },
      { type: 'tag_trend', asset: 'RSF-06', tag: 'run' }, { type: 'tag_trend', asset: 'CWR-01', tag: 'rc' }, { type: 'table', of: 'tags', tag: 'run', span: 'half' }, { type: 'alerts' }]),
    /* STP and CETP head: outlet compliance, aeration energy and membranes. */
    B('d-stp', 'STP and CETP watch', [{ type: 'headline', ids: ['stp_comp', 'etp_comp', 'kwh_stp', 'reuse'] }, { type: 'tag_trend', asset: 'ETP-OUT', tag: 'cod' }, { type: 'tag_trend', asset: 'SBR-02', tag: 'do' },
      { type: 'tag_trend', asset: 'BL-02', tag: 'kw' }, { type: 'tag_trend', asset: 'RO-01', tag: 'dp' }, { type: 'live', assets: ['SBR-01', 'SBR-02', 'SBR-03', 'SBR-04', 'STP-OUT', 'ETP-OUT'] }, { type: 'asset_health' }]),
  ],
  bess: [
    /* Dispatch lead: schedule, available power and DSM each day. */
    B('d-dispatch', 'Dispatch and availability board', [{ type: 'kpis', ids: ['sched', 'dsm', 'avail', 'rte'] }, { type: 'tag_trend', asset: 'PPC-01', tag: 'short' }, { type: 'tag_trend', asset: 'PPC-01', tag: 'avail_mw' },
      { type: 'tag_trend', asset: 'PCS-11', tag: 'igbt' }, { type: 'live', assets: ['PPC-01', 'POI-01', 'PCS-11', 'A-09', 'B-13', 'C-24'] }, { type: 'alerts' }]),
    /* O&M head: cell temperature, voltage and SoC balance across the containers. */
    B('d-cells', 'Battery health watch', [{ type: 'headline', ids: ['tspread', 'fade', 'avail', 'mttr'] }, { type: 'tag_trend', asset: 'C-24', tag: 't_spread' }, { type: 'tag_trend', asset: 'A-09', tag: 'air' },
      { type: 'tag_trend', asset: 'B-13', tag: 'soc_spread' }, { type: 'tag_trend', asset: 'D-33', tag: 'soh_min' }, { type: 'table', of: 'tags', tag: 't_max', span: 'half' }, { type: 'asset_health' }]),
  ],
  datacenter: [
    /* Shift engineer: rack inlets, CRAH units and SLA in the four halls. */
    B('d-halls', 'Data hall shift board', [{ type: 'kpis', ids: ['sla', 'pue', 'redund', 'util'] }, { type: 'tag_trend', asset: 'HALL-2', tag: 'cold_max' }, { type: 'tag_trend', asset: 'CRAH-H2-06', tag: 'airflow' },
      { type: 'tag_trend', asset: 'RPP-H3', tag: 'max_branch' }, { type: 'live', assets: ['HALL-1', 'HALL-2', 'HALL-3', 'HALL-4'] }, { type: 'table', of: 'tags', tag: 'cold_max', span: 'half' }, { type: 'alerts' }]),
    /* Mechanical lead: chiller plant, towers and night PUE. */
    B('d-cooling', 'Cooling plant watch', [{ type: 'headline', ids: ['kwtr', 'pue', 'wue', 'carbon'] }, { type: 'tag_trend', asset: 'CHP-01', tag: 'kw_tr' }, { type: 'tag_trend', asset: 'CH-03', tag: 'approach' },
      { type: 'tag_trend', asset: 'SITE-01', tag: 'pue_night' }, { type: 'tag_trend', asset: 'HALL-4', tag: 'bypass' }, { type: 'asset_health' }, { type: 'pareto', source: 'losses' }]),
  ],  newsafety: [
    /* EHS head: compliance, violations and response across the five zones. */
    B('d-ehs', 'EHS shift board · compliance and response', [{ type: 'kpis', ids: ['ppe', 'vpk', 'mtta', 'intr'] }, { type: 'tag_trend', asset: 'CAM-DF-02', tag: 'compliance' }, { type: 'tag_trend', asset: 'CAM-QC-04', tag: 'intrusions' },
      { type: 'tag_trend', asset: 'CAM-CR-01', tag: 'unmanned_min' }, { type: 'live', assets: ['ZN-FP', 'ZN-TF', 'ZN-LAB', 'ZN-ADM', 'ZN-GATE'] }, { type: 'table', of: 'tags', tag: 'compliance', span: 'half' }, { type: 'alerts' }]),
    /* Security head: gates, plant road speed and the vision system. */
    B('d-gate', 'Gate and road watch', [{ type: 'headline', ids: ['speed', 'intr', 'far', 'avoided'] }, { type: 'tag_trend', asset: 'CAM-RD-01', tag: 'speed_max' }, { type: 'tag_trend', asset: 'ANPR-G1', tag: 'entries' },
      { type: 'tag_trend', asset: 'ANPR-G2', tag: 'on_site' }, { type: 'tag_trend', asset: 'EDGE-01', tag: 'gpu_util' }, { type: 'asset_health' }]),
  ],
  newconveyor: [
    /* Head RMHS: belts, lumps and objects with their clips, shift by shift. */
    B('d-belts', 'Belt and ore flow shift board', [{ type: 'kpis', ids: ['avail', 'bdt', 'chute', 'mtta'] }, { type: 'tag_trend', asset: 'CAM-BH-01', tag: 'cuts' }, { type: 'tag_trend', asset: 'CAM-LOB-01', tag: 'lumps_h' },
      { type: 'tag_trend', asset: 'CAM-FOD-01', tag: 'objects' }, { type: 'live', assets: ['BC-101', 'BC-104', 'BC-210', 'CAM-LOB-01', 'CAM-FOD-01', 'CAM-BH-01'] }, { type: 'alerts' }]),
    /* Sinter and CPP: pan conveyor wheels and lips, coal size. */
    B('d-vision', 'Pan conveyor and coal size watch', [{ type: 'headline', ids: ['spill', 'coal_spec', 'caught', 'far'] }, { type: 'tag_trend', asset: 'CAM-PC-W', tag: 'wobble' }, { type: 'tag_trend', asset: 'CAM-PC-C', tag: 'lip_def' },
      { type: 'tag_trend', asset: 'CAM-PSD-01', tag: 'lt10' }, { type: 'tag_trend', asset: 'CR-02', tag: 'hammer_h' }, { type: 'asset_health' }, { type: 'pareto', source: 'defects' }]),
  ],
};

export function seedAll(DEMOS, now = Date.now()) {
  const out = [];
  for (const d of Object.values(DEMOS)) {
    const start = out.length;
    out.push(...seedFor(d, now));
    for (const x of EXTRA[d.id] || []) {
      const kpis = (x.spec.widgets.find(w => w.type === 'kpis')?.ids || []).filter(id => d.kpis.find(k => k.id === id));
      out.push({ id: `${d.id}-${x.key}`, type: 'dash', demo: d.id, name: x.name, owner: d.id, shared: ['master'], spec: { ...x.spec, widgets: x.spec.widgets.map(w => (w.type === 'kpis' ? { ...w, ids: kpis } : w)) },
        versions: [{ v: 3, by: `Copilot for ${d.name}`, when: now - 50 * M, note: 'Added live tiles' }, { v: 2, by: d.name, when: now - 8000 * M, note: 'Re-ordered widgets' }, { v: 1, by: `Copilot for ${d.name}`, when: now - 17000 * M, note: 'Created from prompt' }] });
    }
    out.splice(start, out.length - start, ...applyCatalogue(d, out.slice(start)));
  }
  return out;
}

/** Check and normalise an artefact coming from the Copilot, an agent or the API. Returns { ok, value | error }. */
export function normaliseArtefact(input, demo) {
  if (!input || typeof input !== 'object') return { ok: false, error: 'artefact must be an object' };
  const TYPE_OF = { dashboard: 'dash', dash: 'dash', sheet: 'xlsx', xlsx: 'xlsx', workbook: 'xlsx', excel: 'xlsx', spreadsheet: 'xlsx', presentation: 'pptx', deck: 'pptx', slides: 'pptx', pptx: 'pptx', document: 'docx', doc: 'docx', docx: 'docx', note: 'docx', report: 'docx', form: 'form', html: 'html', 'html page': 'html', page: 'html', webpage: 'html', 'web page': 'html', onepager: 'html' };
  const type = TYPE_OF[String(input.type || '').toLowerCase().trim()];
  if (!TYPES[type]) return { ok: false, error: `type must be one of dashboard, sheet, presentation, document, form, html` };
  const name = String(input.name || '').trim().slice(0, 90);
  if (!name) return { ok: false, error: 'name is required' };
  let spec = input.spec && typeof input.spec === 'object' ? input.spec : {};
  if (type === 'dash') {
    const view = VIEWS.includes(spec.view) ? spec.view : 'custom';
    spec = { ...spec, view };
    if (view === 'custom') {
      const widgets = (Array.isArray(spec.widgets) ? spec.widgets : []).filter(w => w && WIDGETS.includes(w.type)).slice(0, 12)
        .map(w => (w.type === 'kpis' ? { ...w, ids: (w.ids || []).filter(id => demo.kpis.find(k => k.id === id)).slice(0, 6) } : w));
      if (!widgets.length) widgets.push({ type: 'kpis', ids: demo.overview.slice(0, 4) }, { type: 'alerts' });
      spec.widgets = widgets;
    }
  }
  if (type === 'form') {
    const f = spec.form && typeof spec.form === 'object' ? spec.form : null;
    if (typeof spec.form === 'string' && !(demo.forms || []).find(x => x.id === spec.form)) return { ok: false, error: `unknown form ${spec.form}` };
    if (f && !Array.isArray(f.sections)) return { ok: false, error: 'form needs sections' };
  }
  if (type === 'html') {
    if (spec.html != null && typeof spec.html !== 'string') return { ok: false, error: 'html spec needs html as a string' };
    if (spec.html && spec.html.length > 300000) return { ok: false, error: 'html is larger than 300 kB' };
    if (!spec.html) spec = { ...spec, kind: spec.kind || 'onepager' };
  }
  return { ok: true, value: { type, name, spec } };
}

/** The artefact spec format, for tool descriptions and agent instructions. */
export const ARTEFACT_HELP = `type: dashboard | sheet | presentation | document | form.
dashboard spec: { view: "kpis"|"overview"|"maintenance"|"cost"|"quality"|"energy"|"rca" } for a built-in board, { view: "mimic", mimic: "<mimic id from get_mimics>" } for a process or asset view, { view: "twin", asset: "<ASSET-ID>" }, { view: "realtime", assets: ["<ASSET-ID>", …] }, { view: "setpoints" }, or { view: "custom", widgets: [ … ] } with widgets (titles state the insight, everything follows the period selector): {type:"headline", ids?:[kpi ids]} one-line summary of KPI gaps, top loss and alerts; {type:"kpis", ids:[up to 6 kpi ids]} tiles with target gap and ₹ at stake; {type:"kpi_compare", ids?} progress from baseline to target; {type:"kpi_trend", id}; {type:"gauge", id} or {type:"gauge", asset, tag}; {type:"tag_trend", asset, tag} with limits and hours outside them; {type:"production"} plan vs actual; {type:"energy"} demand vs contract; {type:"pareto", source:"losses"|"defects"} (or {type:"losses"}) ranked with cumulative % and ₹; {type:"table", of:"lines"|"kpis"|"tags", tag?, assets?, ids?, highlight?}; {type:"site_compare"} for multi-site portfolios; {type:"asset_health", assets?, limit?} worst first with next action; {type:"alerts", assets?}; {type:"setpoints"}; {type:"live", assets:[ids]}; {type:"text", md}. Optional on any widget: span "full"|"half"|"third"|"twothirds" (KPI rows, tables and headlines are full width; charts half by default).
sheet spec: { kind: "daily"|"energy" }. presentation spec: { kind: "monthly" }. document spec: { kind: "report"|"note" }.
html spec: { html: "<!doctype html>…" } a complete self-contained web page (inline CSS, no external scripts), or { kind: "onepager" } for the generated plant one-pager.
form spec: { form: { name, sections: [ { title, fields: [ { id, label, type: text|textarea|number|select|radio|checkbox|checklist|date|datetime|time|rating|signature|asset, options?, unit?, required? } ] } ] } }.`;
