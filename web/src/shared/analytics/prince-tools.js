/* Read-only tools on the Prince Pipes group model (eight plants, 844 machines). Used by the plantdb MCP server, so the
   Plant Copilot can answer for each plant and each machine. Small outputs: lists are capped. Demo values. */
import { PLANTS, PLANT, GROUP, TYPES, STATES, ALERTS, VALUE, BREAKDOWNS, machines, scope, stateCounts, drives, energyRows } from './prince.js';

const norm = s => String(s || '').trim().toLowerCase();
/** A plant from its id (HRD) or a part of its name (haridwar). */
export function findPlant(q) { const s = norm(q); if (!s) return null; return PLANTS.find(p => p.id.toLowerCase() === s) || PLANTS.find(p => p.name.toLowerCase() === s) || PLANTS.find(p => p.name.toLowerCase().startsWith(s) || s.includes(p.name.toLowerCase())) || null; }
const TYPE_KEYS = TYPES.map(t => t.key);
const typeOf = q => { const s = norm(q); if (!s) return null; if (TYPE_KEYS.includes(s)) return s;
  return /extru|line|^ex/.test(s) ? 'ext' : /imm|mould|mold|inject/.test(s) ? 'imm' : /cpd|mix|compound/.test(s) ? 'cpd' : /water|chill|tower|pump/.test(s) ? 'water' : /air|compress/.test(s) ? 'air' : /other|grind|pulver|cnc|socket|print/.test(s) ? 'other' : null; };
const stateOf = q => { const s = norm(q); if (!s) return null; if (STATES[s]) return s;
  return /break|stop|down/.test(s) ? 'stop' : /run/.test(s) ? 'run' : /change/.test(s) ? 'chg' : /plan|pm/.test(s) ? 'pm' : /stand/.test(s) ? 'stby' : /idle/.test(s) ? 'idle' : null; };
const label = k => TYPES.find(t => t.key === k).label;
const card = p => ({ plant: p.name, id: p.id, location: p.place, machines: p.total, oee_pct: p.oee, availability_pct: p.avail, performance_pct: p.perf, quality_pct: p.qual, output_t_last_8h: p.t, plan_t_last_8h: p.plan,
  energy_kwh_per_t: p.kwh, unplanned_downtime_pct: p.udt, pm_adherence_pct: p.pm, give_away_pct: p.give, rejection_pct: p.rej, conversion_cost_inr_per_t: p.conv, mtbf_h: p.mtbf, mttr_h: p.mttr, contract_demand_kva: p.kva });
const byType = list => Object.fromEntries(TYPE_KEYS.map(k => { const l = list.filter(m => m.type === k); const c = stateCounts(l); return [label(k), l.length ? { installed: l.length, running: c.run, idle: c.idle, standby: c.stby, changeover: c.chg, planned_stop: c.pm, breakdown: c.stop } : undefined]; }).filter(x => x[1]));
const alertRow = a => ({ kind: a.tag, plant: a.plant ? PLANT[a.plant].name : 'Group', machine: a.m, text: a.text, age: a.age, module: a.sec });
const VALS = {
  ext: m => ({ product: m.product, speed_vs_golden_run_pct: m.speedPct, oee_pct: m.oee, give_away_pct: m.give, energy_kwh_per_kg: m.kwhkg, die_life_used_pct: m.dieLife, screw_barrel_run_hours: m.screwH, drive: m.drive }),
  imm: m => ({ mould: m.mould, cavities: m.cav, clamp_t: m.ton, cycle_vs_golden_shot_pct: m.cyclePct, cooling_vs_golden_shot_pct: m.coolPct, oee_pct: m.oee, mould_life_used_pct: m.life, energy_kwh_per_kg: m.kwhkg }),
  cpd: m => ({ grade: m.product, batch_time_vs_golden_pct: m.batchPct, golden_batch_min: m.gold, batches_today: m.batches, energy_kwh_per_t: m.kwht }),
  other: m => ({ machine_type: m.sub, run_hours_last_8h: m.runH, load_kw: m.kw }),
  water: m => (m.sub === 'Chiller' ? { size_tr: m.tr, supply_c: m.supply, delta_t_c: m.dt, power_kw: m.kw, kw_per_tr: m.kwtr, load_pct: m.load } : m.sub === 'Cooling tower' ? { approach_c: m.approach, fan_kw: m.kw } : { duty: m.duty, power_kw: m.kw }),
  air: m => ({ rated_kw: m.rated, load_factor_pct: m.lf, power_kw: m.kw, header_bar: m.bar, kw_per_cfm: m.sp }),
};
const row = m => ({ plant: PLANT[m.plant].name, id: m.id, type: m.sub, state: STATES[m.state], product: m.product, flag: m.sev === 'bad' ? 'critical' : m.sev === 'warn' ? 'watch' : undefined, note: m.note || undefined });
const plantList = () => PLANTS.map(p => `${p.name} (${p.id})`).join(', ');

export const groupTools = {
  /** Group KPIs, the scorecard of the eight plants and the machine counts. */
  get_group_overview() {
    const all = scope(null), c = stateCounts(all);
    return { enterprise: 'Prince Pipes and Fittings', note: 'Demo values. Output and OEE are for the last 8 hours.', plants: PLANTS.length, machines: GROUP.machines,
      machines_by_type: Object.fromEntries(TYPES.map(t => [t.label, GROUP[t.key]])), detail: { extrusion_lines: GROUP.ext, extruder_drives_with_vibration_sensors: GROUP.drives, chillers: GROUP.ch, cooling_towers: GROUP.ct, pumps: GROUP.pu, compressors: GROUP.air },
      state_now: { running: c.run, idle: c.idle, standby: c.stby, changeover: c.chg, planned_stop: c.pm, breakdown: c.stop },
      group_kpis: { oee_pct: GROUP.oee, oee_target_pct: GROUP.target, conversion_cost_inr_per_t: GROUP.conv, output_t_last_8h: GROUP.t, plan_t_last_8h: GROUP.plan, energy_kwh_per_t: GROUP.kwh, unplanned_downtime_pct: GROUP.udt, give_away_pct: GROUP.give, rejection_pct: GROUP.rej, pm_adherence_pct: GROUP.pm, mtbf_h: GROUP.mtbf, mttr_h: GROUP.mttr },
      scorecard: PLANTS.map(card), value_inr_crore_a_year: VALUE.map(v => ({ head: v.head, levers: v.items.map(i => ({ lever: i[0], identified: i[1], realised: i[2] })) })), open_alerts: ALERTS.length };
  },
  /** One plant: KPIs, machines by type and state, flagged machines, alerts, breakdowns and energy. */
  get_plant({ plant } = {}) {
    const p = findPlant(plant); if (!p) return { error: `Unknown plant. Use one of: ${plantList()}.` };
    const list = machines(p.id), e = energyRows().find(x => x.id === p.id), dr = drives().filter(d => d.plant === p.id);
    return { ...card(p), machines_by_type: byType(list), flagged_machines: list.filter(m => m.sev).map(row),
      alerts: ALERTS.filter(a => a.plant === p.id).map(alertRow), breakdowns_today: BREAKDOWNS.filter(b => b[0] === p.id).map(b => ({ machine: b[1], fault: b[2], status: b[3], stop_h: b[4], same_fault_in_90_days: b[5], spare: b[6] })),
      energy: e && { energy_mwh_a_day: e.mwh, best_week_kwh_per_t: e.best, idle_time_energy_pct: e.idle, peak_demand_kva: e.md, peak_pct_of_contract: e.mdPct, power_factor: e.pf, air_kw_per_cfm: e.air, air_leak_load_kw: e.leak, chiller_kw_per_tr: e.kwtr, chilled_water_supply_in_band_pct: e.chwBand },
      extruder_drives: dr.length ? { monitored: dr.length, healthy: dr.filter(d => d.health >= 78).length, watch: dr.filter(d => d.health < 78 && d.health >= 60).length, act_now: dr.filter(d => d.health < 60).length } : undefined };
  },
  /** Machines with filters. plant, type (ext, imm, cpd, other, water, air) and state (run, idle, chg, stop, pm, stby) are optional. At most 60 rows. */
  list_machines({ plant, type, state, flagged, limit } = {}) {
    const p = plant ? findPlant(plant) : null; if (plant && !p) return { error: `Unknown plant. Use one of: ${plantList()}.` };
    const t = typeOf(type), s = stateOf(state); if (type && !t) return { error: `Unknown type. Use one of: ${TYPE_KEYS.join(', ')}.` }; if (state && !s) return { error: `Unknown state. Use one of: ${Object.keys(STATES).join(', ')}.` };
    const flag = flagged && !/^(no|false|0)$/i.test(String(flagged)); const list = scope(p?.id).filter(m => (!t || m.type === t) && (!s || m.state === s) && (!flag || m.sev)); const n = Math.max(1, Math.min(60, limit || 40));
    return { filter: { plant: p ? p.name : 'all 8 plants', type: t ? label(t) : 'all types', state: s ? STATES[s] : 'all states' }, total: list.length, counts: stateCounts(list), shown: Math.min(n, list.length), machines: list.slice(0, n).map(row) };
  },
  /** One machine: state, values and note. Machine ids repeat in each plant, so the plant is necessary. */
  get_machine({ plant, id } = {}) {
    const p = findPlant(plant); if (!p) return { error: `Unknown plant. Use one of: ${plantList()}.` };
    const q = norm(id).replace(/\s+/g, ''); const list = machines(p.id);
    const m = list.find(x => x.id.toLowerCase() === q) || list.find(x => x.id.toLowerCase().replace(/-0*/, '-') === q.replace(/-0*/, '-')) || list.find(x => x.id.toLowerCase().replace(/[-0]/g, '') === q.replace(/[-0]/g, ''));
    if (!m) return { error: `No machine ${id} at ${p.name}. Ids look like EX-11, IMM-037, CPD-03, CH-02, CT-01, PU-014, AC-02. Use list_machines to find one.` };
    const d = m.type === 'ext' ? drives().find(x => x.plant === p.id && x.id === m.drive) : null;
    return { plant: p.name, id: m.id, name: m.name, type: m.sub, group: label(m.type), state: STATES[m.state], flag: m.sev === 'bad' ? 'critical' : m.sev === 'warn' ? 'watch' : 'none', note: m.note || 'No open finding.', values: VALS[m.type](m),
      drive_health: d ? { drive: d.id, health_index: d.health, velocity_mm_s: d.vel, bearing_temperature_c: d.temp, fault: d.fault || 'none', life_left_days: d.rul } : undefined,
      alerts: ALERTS.filter(a => a.plant === p.id && a.m.includes(m.id)).map(alertRow) };
  },
  /** Open agent alerts of the group, or of one plant. */
  get_group_alerts({ plant } = {}) {
    const p = plant ? findPlant(plant) : null; if (plant && !p) return { error: `Unknown plant. Use one of: ${plantList()}.` };
    return { scope: p ? p.name : 'all 8 plants', alerts: ALERTS.filter(a => !p || a.plant === p.id || !a.plant).map(alertRow) };
  },
};

export const GROUP_TOOL_SPECS = [
  { name: 'get_group_overview', description: 'Prince Pipes group (demo pipes): KPIs of the group, the scorecard of all 8 plants (Haridwar, Dadra, Athal, Telangana, Begusarai, Chennai, Jobner, Kolhapur), machine counts by type, run states now and the value levers. Start here for a question about the group or about more than one plant.', props: {} },
  { name: 'get_plant', description: 'Prince Pipes group: one plant by name or id (for example Begusarai or BEG). KPIs, machines by type and run state, flagged machines, alerts, breakdowns of the day, energy and extruder drive health.', props: { plant: 'string' }, required: ['plant'] },
  { name: 'list_machines', description: 'Prince Pipes group: machines of all plants or one plant, with optional filters. type: ext, imm, cpd, other, water, air. state: run, idle, chg, stop, pm, stby. flagged: "yes" for machines with a finding only. At most 60 rows; total and counts cover all matches.', props: { plant: 'string', type: 'string', state: 'string', flagged: 'string', limit: 'number' } },
  { name: 'get_machine', description: 'Prince Pipes group: one machine of one plant (for example plant Begusarai, id EX-11): run state, values, note, drive health for an extrusion line and its alerts. Machine ids repeat in each plant, so the plant is necessary.', props: { plant: 'string', id: 'string' }, required: ['plant', 'id'] },
  { name: 'get_group_alerts', description: 'Prince Pipes group: open agent alerts of all 8 plants, or of one plant.', props: { plant: 'string' } },
];
