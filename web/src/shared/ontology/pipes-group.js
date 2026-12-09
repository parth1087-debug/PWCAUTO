/* Prince Pipes group ontology: the enterprise with all eight plants, on top of the detailed Haridwar tree (pipes.js).
   ISA-95: Enterprise > Site > Area > Line > Machine. Made from the group model (analytics/prince.js), so the UNS, the app
   and the MCP tools show the same plants and machines. Live in UNS workspace ws_HYMCw1nnKo. Demo model. */
import { PLANTS, machines, drives } from '../analytics/prince.js';

/* Haridwar machines that the detailed tree already holds (group id → asset id of the detailed tree). */
export const HARIDWAR_DETAIL = { 'EX-03': 'EXT-L03', 'EX-05': 'EXT-L05', 'EX-07': 'EXT-L07', 'IMM-014': 'IMM-14', 'IMM-022': 'IMM-22', 'IMM-031': 'IMM-31', 'CPD-03': 'CPD-03', 'CPD-04': 'CPD-04', 'CH-02': 'CH-02', 'CH-05': 'CH-05', 'AC-01': 'AC-01', 'AC-02': 'AC-02' };

/* key, area, line, which machines, the variables that each machine of the line gives */
export const LINES = [
  { key: 'ext', area: 'Extrusion', line: 'Extrusion hall', pick: m => m.type === 'ext', vars: [['Line speed', 'm/min'], ['Weight per metre', 'kg/m'], ['Melt pressure', 'bar'], ['Specific energy', 'kWh/kg'], ['Run state', '']] },
  { key: 'drv', area: 'Extrusion', line: 'Extruder drives', pick: null, vars: [['Vibration velocity · 4 points', 'mm/s'], ['Bearing temperature', '°C'], ['Health index', '0 to 100']] },
  { key: 'imm', area: 'Injection moulding', line: 'Moulding hall', pick: m => m.type === 'imm', vars: [['Cycle time', 's'], ['Cooling time', 's'], ['Shot count', 'shots'], ['Specific energy', 'kWh/kg'], ['Run state', '']] },
  { key: 'cpd', area: 'Compounding (CPD)', line: 'CPD bay', pick: m => m.type === 'cpd', vars: [['Batch time', 'min'], ['Discharge temperature', '°C'], ['Energy for each batch', 'kWh'], ['Run state', '']] },
  { key: 'other', area: 'Other production', line: 'Workshop and finishing', pick: m => m.type === 'other', vars: [['Run hours', 'h'], ['Load', 'kW'], ['Run state', '']] },
  { key: 'water', area: 'Utilities', line: 'Water delivery system', pick: m => m.type === 'water', vars: [['Supply temperature', '°C'], ['Chiller ΔT', '°C'], ['Specific power', 'kW/TR'], ['Pump and fan power', 'kW']] },
  { key: 'air', area: 'Utilities', line: 'Air delivery system', pick: m => m.type === 'air', vars: [['Load factor', '%'], ['Header pressure', 'bar'], ['Specific power', 'kW/cfm'], ['Power', 'kW']] },
];
export const SITE_KPIS = [['OEE', '%', 'oee'], ['Output', 't in 8 h', 't'], ['Energy per tonne', 'kWh/t', 'kwh'], ['Unplanned downtime', '%', 'udt'], ['PM adherence', '%', 'pm'], ['Give-away', '%', 'give'], ['Rejection', '%', 'rej'], ['Conversion cost', '₹/t', 'conv']];

const label = m => (m.type === 'other' || m.type === 'water' ? `${m.id} · ${m.sub}` : m.id);
/** The tree of one plant: { id, name, place, lines: [{ key, area, line, vars, machines: [name] }] }. Names are 'Plant ID'. */
export function siteTree(pid) {
  const P = PLANTS.find(p => p.id === pid), list = machines(pid), dr = drives().filter(d => d.plant === pid);
  const lines = LINES.map(L => ({ key: L.key, area: L.area, line: L.line, vars: L.vars,
    machines: (L.pick ? list.filter(L.pick).filter(m => !(pid === 'HRD' && HARIDWAR_DETAIL[m.id])).map(label) : dr.map(d => d.id)).map(n => `${P.name} ${n}`) })).filter(L => L.machines.length);
  return { id: P.id, name: P.name, place: P.place, total: P.total, lines };
}
export const groupTree = () => PLANTS.map(p => siteTree(p.id));

/* Relations between the lines of one plant: [from line key, relation, to line key, note]. Used for each plant that has both ends. */
export const GROUP_RELATIONS = [
  ['cpd', 'flows', 'ext', 'PVC and CPVC dry blend'], ['cpd', 'flows', 'imm', 'fitting compound'],
  ['drv', 'drives', 'ext', 'motor and gearbox of each extruder'],
  ['water', 'supplies', 'ext', 'chilled water to the vacuum and spray tanks'], ['water', 'supplies', 'imm', 'mould cooling water'], ['water', 'supplies', 'cpd', 'cooler jacket water'],
  ['air', 'supplies', 'ext', 'cutter, clamp and socketing air'], ['air', 'supplies', 'imm', 'ejector and core-pull air'], ['air', 'supplies', 'other', 'socketing and printing air'], ['air', 'supplies', 'cpd', 'valve and conveying air'],
  ['ext', 'flows', 'other', 'pipes to socketing and printing, scrap to the grinders'],
];
export function groupRelations() { return groupTree().flatMap(s => { const has = new Set(s.lines.map(l => l.key)); return GROUP_RELATIONS.filter(r => has.has(r[0]) && has.has(r[2])).map(r => [`${s.name} · ${LINES.find(l => l.key === r[0]).line}`, r[1], `${s.name} · ${LINES.find(l => l.key === r[2]).line}`, r[3]]); }); }
export function groupCounts() { const t = groupTree(); return { sites: t.length, lines: t.reduce((s, x) => s + x.lines.length, 0), machines: t.reduce((s, x) => s + x.lines.reduce((a, l) => a + l.machines.length, 0), 0), relations: groupRelations().length }; }
