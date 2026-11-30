/* Connectors: how the intelligence apps (Copilot, Artefactory, Autopilot) reach context and actions.
   One entry per connector: what it holds, what an agent can read, what it can do (always under a policy),
   and the APIs it exposes so agents can build live dashboards. */
import { sourcesOf, sourceSummary } from './sources.js';
import { DEPLOYED } from './deployed.js';
import { ONTOLOGY } from './ontology/index.js';
import { POLICIES } from './common.js';

const R = (name, what) => ({ name, what });
const W = (name, what, policy, mode = 'Approval') => ({ name, what, policy, mode });
const A = (method, path, what) => ({ method, path, what });

export const CONNECTOR_ORDER = ['uns', 'erp', 'historian', 'lims', 'mes', 'cmms', 'm365', 'deepsense', 'bruce', 'forge'];

export function connectorsFor(db) {
  const d = db.demo; const S = sourcesOf(d); const dep = DEPLOYED[d.id]; const st = db.stats();
  const sum = sourceSummary(db); const ot = sum.filter(x => x.tags > 0);
  const onto = ONTOLOGY[d.id];
  const limsTags = sum.find(x => x.key === 'lims')?.tags || 0;
  const sys = (k, fallback) => (S[k] ? S[k].name : fallback);
  const via = (k, fallback) => (S[k] ? S[k].via : fallback);
  const list = [
    {
      id: 'uns', name: 'UNS', label: 'UNS connector', system: 'Faclon UNS Graph', via: 'MCP · UNS Graph', access: 'Read',
      note: 'The plant model: ISA-95 namespace, ontology relations and the policy set.',
      stats: [['Assets', db.assets.length], ['Tags', st.tags], ['Relations', onto ? onto.length : (dep?.uns.edges ?? '—')], ['Policies', POLICIES.length]],
      holds: ['ISA-95 tree: enterprise, site, area, line, asset, tag', 'Ontology relations between assets (feeds, supplies, drives, causes)', 'Bindings of each tag to its source system and address', 'Policies that decide what an agent may read, draft or do'],
      control: ['None. The model is curated by Faclon and the plant team.', 'Policies here govern every write of the other connectors.'],
      read: [R('uns_browse', 'Children of a path, with level and latest value'), R('uns_search', 'Find assets and tags by name'), R('get_ontology', 'Upstream and downstream relations of an asset'), R('get_data_sources', 'Source system and address of each tag'), R('get_policy', 'Policy text, mode and approver')],
      write: [],
      apis: [A('GET', '/api/v1/uns/tree?path=', 'Namespace tree for a navigator widget'), A('GET', '/api/v1/uns/node/{path}', 'One node with live value and limits'), A('GET', '/api/v1/uns/relations/{asset}', 'Relations for an impact map'), A('GET', '/api/v1/uns/policies', 'Policy set for a governance board')],
    },
    {
      id: 'erp', name: 'ERP', label: 'ERP connector', system: sys('erp', 'SAP S/4HANA'), via: via('erp', 'MCP Gateway · OData'), access: 'Read + gated actions',
      note: 'Business data: orders, materials, stock, cost. Actions are drafts that a person approves.',
      stats: [['Functional locations', db.assets.length], ['Cost centres', d.areas.length], ['Write actions', 4]],
      holds: ['Production orders and the plan', 'Material master, stock and reservations', 'Purchase requisitions and orders', 'Cost centres, energy and material prices', 'Functional locations mapped to UNS assets'],
      control: ['Create a purchase requisition for a spare', 'Reserve stock for a planned job', 'Post a goods movement', 'Change a production order date'],
      read: [R('erp.get_production_orders', 'Open and released orders with quantity and dates'), R('erp.get_stock', 'Stock and reservations of a material'), R('erp.get_purchase_orders', 'Open requisitions and orders with delivery date'), R('erp.get_costs', 'Cost by cost centre and period'), R('erp.get_functional_location', 'ERP record of a UNS asset')],
      write: [W('erp.create_purchase_requisition', 'Draft a requisition for spares or consumables', 'P-04'), W('erp.reserve_stock', 'Reserve a spare for a work order', 'P-04'), W('erp.post_goods_movement', 'Post issue or receipt', 'P-04'), W('erp.reschedule_order', 'Move a production order', 'P-03')],
      apis: [A('GET', '/api/v1/erp/orders?status=open', 'Plan vs actual widgets'), A('GET', '/api/v1/erp/stock/{material}', 'Spares availability tile'), A('GET', '/api/v1/erp/costs?centre=&period=', 'Cost per tonne and variance charts'), A('POST', '/api/v1/erp/requisitions', 'Raise a draft requisition from a board')],
    },
    {
      id: 'historian', name: 'Historian', label: 'Historian connector', system: sys('historian', 'Process historian'), via: via('historian', 'I/O Connect · PI Web API'), access: 'Read',
      note: 'Time-series data of every tag, from PLC, DCS, SCADA and meters, with months of history.',
      stats: [['Tags', st.tags], ['Source systems', ot.length], ['Assets', db.assets.length]],
      holds: ['Raw and aggregated values of every tag', 'Hourly and daily KPIs built from tags', 'Events and alarms with time stamps', 'Source address of each tag (OPC UA, Modbus, IEC 104 …)'],
      control: ['None. The historian is read only.', 'Writes to PLC, DCS and SCADA are disabled by policy P-01.'],
      read: [R('get_tag_history', 'Values of one tag for a period, with aggregation'), R('get_kpis', 'Current KPIs of the plant or a line'), R('get_kpi_trend', 'One KPI over time'), R('get_energy', 'Energy by area, asset and period'), R('get_asset_health', 'Health and findings built from condition tags')],
      write: [],
      apis: [A('GET', '/api/v1/historian/tags/{asset}/{tag}?from=&to=&agg=', 'Trend charts'), A('GET', '/api/v1/historian/latest?assets=', 'Live value tiles and mimics (10 s)'), A('GET', '/api/v1/historian/kpis?line=', 'KPI cards'), A('WS', '/api/v1/historian/stream', 'Push updates for real-time boards')],
    },
    {
      id: 'lims', name: 'LIMS', label: 'LIMS connector', system: sys('lims', 'Laboratory system (LIMS)'), via: via('lims', 'MCP Gateway · REST'), access: 'Read + gated actions',
      note: 'Laboratory data: samples, results, specifications and certificates.',
      stats: [['Lab tags', limsTags || '—'], ['Quality parameters', (d.quality?.spc || []).length || '—'], ['Write actions', 2]],
      holds: ['Samples and sampling points mapped to UNS assets', 'Test results with method and analyst', 'Specification limits per product or grade', 'Certificates of analysis'],
      control: ['Request an extra sample', 'Put a lot on quality hold (draft for QA)'],
      read: [R('lims.get_results', 'Results of a sampling point or lot'), R('lims.get_specs', 'Limits of a product or grade'), R('get_quality', 'Quality KPIs, out-of-spec count and trend'), R('lims.get_coa', 'Certificate of analysis of a lot')],
      write: [W('lims.request_sample', 'Ask the lab for an extra sample', 'P-05', 'Draft only'), W('lims.hold_lot', 'Propose a quality hold', 'P-05')],
      apis: [A('GET', '/api/v1/lims/results?point=&from=&to=', 'SPC and control charts'), A('GET', '/api/v1/lims/specs/{product}', 'Limit lines on charts'), A('GET', '/api/v1/lims/lots/{lot}', 'Lot release status tile'), A('POST', '/api/v1/lims/samples', 'Sample request from a board')],
    },
    {
      id: 'mes', name: 'MES', label: 'MES connector', system: sys('mes', 'Manufacturing execution (MES)'), via: via('mes', 'MCP Gateway · REST'), access: 'Read + gated actions',
      note: 'Production execution: orders on the floor, output, downtime, batches and genealogy.',
      stats: [['Lines', d.areas.reduce((n, a) => n + (a.lines?.length || 0), 0) || '—'], ['Work centres', db.assets.length], ['Write actions', 3]],
      holds: ['Running order, product and target per line', 'Good count, scrap and rework', 'Downtime events with reason codes', 'Batch records and genealogy', 'Shift calendar and crew'],
      control: ['Log or correct a downtime reason', 'Put a batch on hold', 'Change the sequence of orders'],
      read: [R('get_production', 'Output vs plan by line and period'), R('get_oee_losses', 'Availability, performance and quality losses'), R('mes.get_downtime', 'Downtime events with reason'), R('mes.get_batch', 'Batch record and genealogy'), R('mes.get_schedule', 'Order sequence per line')],
      write: [W('mes.log_downtime_reason', 'Add a reason code to a stop', 'P-03', 'Draft only'), W('mes.hold_batch', 'Propose a batch hold', 'P-05'), W('mes.resequence_orders', 'Propose a new order sequence', 'P-03')],
      apis: [A('GET', '/api/v1/mes/production?line=&from=&to=', 'Output vs plan charts'), A('GET', '/api/v1/mes/oee?line=', 'OEE waterfall'), A('GET', '/api/v1/mes/downtime?line=', 'Downtime Pareto'), A('POST', '/api/v1/mes/downtime/{id}/reason', 'Reason entry from a board')],
    },
    {
      id: 'cmms', name: 'CMMS', label: 'CMMS connector', system: sys('cmms', 'SAP PM'), via: via('cmms', 'MCP Gateway · OData'), access: 'Read + gated actions',
      note: 'Maintenance: equipment records, notifications, work orders and history.',
      stats: [['Equipment', db.assets.length], ['Write actions', 3]],
      holds: ['Equipment master and bill of materials', 'Notifications and work orders with status', 'Maintenance plans and task lists', 'Failure history and repair cost'],
      control: ['Create a notification', 'Create a work order', 'Change the date of a planned job'],
      read: [R('cmms.get_work_orders', 'Open and past work orders of an asset'), R('cmms.get_notifications', 'Open notifications'), R('cmms.get_history', 'Failures and repairs of an asset'), R('cmms.get_plan', 'Preventive plan and next due date'), R('diagnose_asset', 'Findings, likely cause and recommended job')],
      write: [W('cmms.create_notification', 'Raise a notification from a finding', 'P-03'), W('cmms.create_work_order', 'Draft a work order with parts and hours', 'P-03'), W('cmms.reschedule_job', 'Move a planned job into a window', 'P-03')],
      apis: [A('GET', '/api/v1/cmms/workorders?asset=&status=', 'Backlog and compliance widgets'), A('GET', '/api/v1/cmms/history/{asset}', 'Failure timeline'), A('POST', '/api/v1/cmms/notifications', 'Notification from a board')],
    },
    {
      id: 'm365', name: 'Microsoft 365', label: '365 connector', system: 'Outlook · Teams · SharePoint', via: 'MCP · Microsoft Graph', access: 'Read + send',
      note: 'Mail, chat, calendar and files: how an agent tells people and finds what they wrote.',
      stats: [['Channels', 3], ['Write actions', 4]],
      holds: ['Mailboxes the agent may read (shared plant mailboxes)', 'Teams channels of each department', 'Calendars for shutdown and review meetings', 'SharePoint libraries: reports, SOPs, minutes'],
      control: ['Send a mail', 'Post a message in Teams', 'Book a meeting', 'Save a report to SharePoint'],
      read: [R('m365.search_mail', 'Find and read mails in the allowed mailboxes'), R('m365.get_thread', 'Read one mail thread'), R('m365.search_files', 'Find a file in SharePoint'), R('m365.get_calendar', 'Free time and booked meetings'), R('list_messages', 'Messages the agents sent and their status')],
      write: [W('m365.send_mail', 'Send a mail with the evidence attached', 'P-11', 'Plant lists only'), W('m365.post_teams_message', 'Post an alert or summary in a channel', 'P-11', 'Plant lists only'), W('m365.create_event', 'Book a review or shutdown meeting', 'P-11', 'Plant lists only'), W('m365.upload_file', 'Save a report or sheet', 'P-11', 'Plant lists only')],
      apis: [A('GET', '/api/v1/m365/messages?channel=', 'Message feed widget'), A('POST', '/api/v1/m365/mail', 'Share a board by mail'), A('POST', '/api/v1/m365/teams/{channel}', 'Post a board snapshot')],
    },
    {
      id: 'deepsense', name: 'Deepsense', label: 'Deepsense connector', system: 'Faclon Deepsense', via: 'MCP · Deepsense', access: 'Read + run models',
      note: 'ML models and algorithms: prediction, forecasting and optimization on plant data.',
      stats: [['Model families', 3], ['Assets covered', db.assets.length], ['Write actions', 3]],
      holds: ['Model registry: version, owner, training data and accuracy', 'Prediction models: failure risk, remaining life, quality, anomaly score', 'Forecast models: demand, load, generation, energy and output', 'Optimization models: setpoints, schedules and golden batch', 'Results with confidence and the tags that drive them'],
      control: ['Run a model on new data', 'Start a retraining job', 'Promote a model from shadow to live'],
      read: [R('deepsense.list_models', 'Models with status, version and accuracy'), R('deepsense.predict', 'Failure risk, remaining life or quality for an asset'), R('deepsense.forecast', 'Forecast of a tag or KPI with a confidence band'), R('deepsense.detect_anomalies', 'Anomaly score and the tags that explain it'), R('deepsense.explain', 'Top drivers behind one result')],
      write: [W('deepsense.optimize', 'Compute best setpoints or schedule; the result is a recommendation', 'P-02', 'Draft only'), W('deepsense.retrain', 'Retrain a model on recent data', 'P-09'), W('deepsense.promote_model', 'Move a model from shadow to live', 'P-09')],
      apis: [A('GET', '/api/v1/deepsense/models', 'Model health board'), A('GET', '/api/v1/deepsense/forecast/{asset}/{tag}?horizon=', 'Forecast line on a trend chart'), A('GET', '/api/v1/deepsense/predict/{asset}', 'Risk and remaining-life tiles'), A('GET', '/api/v1/deepsense/anomalies?line=', 'Anomaly list for an RCA board'), A('POST', '/api/v1/deepsense/optimize', 'What-if and setpoint advisor widgets')],
    },
    {
      id: 'bruce', name: 'Bruce', label: 'Bruce connector', system: 'Faclon Bruce', via: 'MCP · Bruce Gateway', access: 'Read',
      note: 'What the agents know: skills, knowledge graphs and embedded documents.',
      stats: [['Skills', d.skills.length], ['Knowledge graphs', 1], ['Documents', d.docs.length]],
      holds: ['Skills: the methods an agent follows, step by step', 'Knowledge graphs built on the UNS', 'Embedded documents: manuals, SOPs and past RCAs, with citations'],
      control: ['None from this app. Skills and documents are managed in Bruce.'],
      read: [R('bruce.list_skills', 'Skills available to the agents'), R('bruce.get_skill', 'Steps of one skill'), R('bruce.query_knowledge_graph', 'Ask the graph about assets and relations'), R('search_docs', 'Passages from embedded documents, with page')],
      write: [],
      apis: [A('GET', '/api/v1/bruce/skills', 'Skill catalogue'), A('GET', '/api/v1/bruce/graph/{asset}', 'Graph view around an asset'), A('GET', '/api/v1/bruce/docs/search?q=', 'Document search box on a board'), A('POST', '/api/chat', 'Ask the Copilot from any widget')],
    },
    {
      id: 'forge', name: 'Forge', label: 'Forge connector', system: 'Faclon Forge', via: 'MCP · Forge', access: 'Read + gated actions',
      note: 'Deployment: where this app, its database and its MCP server run.',
      stats: [['Services', 1], ['Region', 'US'], ['Write actions', 2]],
      holds: ['Projects, deployments and their status', 'Run history and logs', 'Configuration and secret references (never values)', 'Cost estimate against the project threshold'],
      control: ['Deploy a new revision', 'Change size or configuration'],
      read: [R('forge.describe_deployment', 'Status, size, URL and revision'), R('forge.list_runs', 'Deployment runs and their result'), R('forge.get_logs', 'Service logs'), R('forge.estimate_cost', 'Cost against the threshold')],
      write: [W('forge.deploy_revision', 'Ship a new version of an app or artefact', 'P-12'), W('forge.scale_deployment', 'Change size or settings', 'P-12')],
      apis: [A('GET', '/health', 'Service health tile'), A('GET', '/api/status', 'Which plants have live agents'), A('GET', '/api/artefacts?demo=', 'Artefacts of a plant'), A('POST', '/api/artefacts', 'Publish an artefact (dashboard, sheet, form, HTML)')],
    },
  ];
  return list;
}
