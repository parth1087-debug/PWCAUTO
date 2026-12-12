/* Wind: one 3D twin per farm with five turbines, the met mast, the 33 kV feeders and the pooling substation.
   Nacelles yaw to the live wind direction (plus each turbine's yaw misalignment) and rotors turn at the live rotor speed. */
import { twinBoards } from './twin3d.jsx';
import { windTurbine, windTurbineDyn, metMast, switchyard, overheadLine } from './twin-energy.js';

const H = 26, R = 13;
const POS = [[-56, 8], [-28, -6], [0, 6], [28, -8], [56, 4]];
const short = id => 'WTG ' + id.split('-').pop();

function windBoard(P) {
  const T = P.wtgs.map((id, i) => ({ id, at: [...POS[i], P.hz ? P.hz[i] || 0 : 0] }));
  const ssAt = [8, 36]; const met = [-76, 22, 0];
  const build = (F, L) => {
    T.forEach(w => windTurbine(F, L, { at: [w.at[0], w.at[1], 0], H, a: w.id, u: w.id }));
    overheadLine(F, L, { pts: [...T.map(w => [w.at[0] + 3, w.at[1] + 3]), [ssAt[0] + 30, ssAt[1] - 4], [ssAt[0] + 10, ssAt[1]]], u: 'ss' });
    switchyard(F, L, { at: ssAt, w: 20, d: 14, a: P.ss, ptr: P.ss, u: 'ss', s: 1.6 });
    metMast(F, L, { at: met, h: 30, a: P.met, u: 'met' });
  };
  const dyn = (F, L, t, V, motion) => { const dir = V.r(P.met, 'wind_dir', 250); T.forEach(w => windTurbineDyn(F, L, t, V, { at: [w.at[0], w.at[1], 0], H, R, a: w.id, u: w.id, yaw: ((dir + V.r(w.id, 'yaw_misalign', 0)) - 270) * Math.PI / 180, motion })); };
  const views = { all: { label: 'Wind farm', distK: 0.8 } }; const tags = {}; const calls = { all: P.callsAll }; const info = { all: P.info };
  T.forEach(w => { const s = short(w.id); views[w.id] = { label: s, assets: [w.id], distK: 0.62, pitch: 0.22 }; tags[w.id] = `${s} · ${P.mw} MW`;
    calls[w.id] = [[w.id, 'active_power', 'Active power'], [w.id, 'wind_speed', 'Wind speed'], [w.id, 'gbx_hss_temp', 'Gearbox HSS bearing'], [w.id, 'gen_wind_temp', 'Generator winding'], [w.id, 'pitch_angle', 'Pitch angle'], [w.id, 'yaw_misalign', 'Yaw misalignment']];
    info[w.id] = [`${s} · ${P.mw} MW`, 'Live SCADA values. Thermal mode colours the nacelle by the hottest of gearbox bearing and generator winding.', [[w.id, 'active_power', 'Active power'], [w.id, 'wind_speed', 'Wind speed'], [w.id, 'rotor_rpm', 'Rotor speed'], [w.id, 'gbx_oil_temp', 'Gearbox oil'], [w.id, 'vibration', 'Vibration'], [w.id, 'yaw_misalign', 'Yaw misalignment']]]; });
  views.ss = { label: 'Substation', assets: [P.ss], distK: 1.1 }; tags.ss = 'Pooling substation';
  calls.ss = [[P.ss, 'export_mw', 'Export'], [P.ss, 'xfmr_oil_temp', 'Transformer oil'], [P.ss, 'grid_freq', 'Grid frequency']];
  info.ss = ['Pooling substation', 'The 33 kV feeders from the turbines are pooled here and stepped up for the grid.', [[P.ss, 'export_mw', 'Export'], [P.ss, 'xfmr_oil_temp', 'Transformer oil'], [P.ss, 'grid_freq', 'Grid frequency']]];
  views.met = { label: 'Met mast', assets: [P.met], distK: 0.9 }; tags.met = 'Met mast';
  calls.met = [[P.met, 'hub_wind', 'Hub height wind'], [P.met, 'wind_dir', 'Wind direction'], [P.met, 'air_density', 'Air density']];
  return { title: `3D twin · ${P.name} · five turbines, met mast and substation · live`, note: '3D model from the farm layout (five turbines shown); values from the turbine SCADA, met mast and substation meters',
    build, dyn, views, tags, calls, info, yaw: -0.55, pitch: 0.32, tmax: 160,
    flows: [['33 kV feeders and export', 'power']], flowNote: 'Rotors turn at the live rotor speed; nacelles face the live wind direction',
    watch: { all: 'Compare turbines at the same wind speed: lower power with a high pitch angle or a large yaw misalignment is lost energy. Gearbox bearing and generator winding temperatures climbing ahead of the others point to a failure building up.' } };
}

const muppandal = windBoard({ name: 'Muppandal wind farm', mw: 2.1, wtgs: ['MP-WTG-03', 'MP-WTG-05', 'MP-WTG-07', 'MP-WTG-09', 'MP-WTG-12'], ss: 'MP-SS-01', met: 'MP-MET-01',
  callsAll: [['MP-WTG-07', 'gbx_hss_temp', 'WTG 07 gearbox HSS'], ['MP-WTG-07', 'vibration', 'WTG 07 vibration'], ['MP-SS-01', 'export_mw', 'Export'], ['MP-MET-01', 'hub_wind', 'Hub height wind'], ['MP-WTG-03', 'active_power', 'WTG 03 power']],
  info: ['Muppandal wind farm · 150 MW', 'Five of the 2.1 MW turbines on the Aralvaimozhi ridge and Panagudi feeders, the 100 m met mast and the 33/110 kV pooling substation.',
    [['MP-SS-01', 'export_mw', 'Export'], ['MP-MET-01', 'hub_wind', 'Hub height wind'], ['MP-WTG-07', 'gbx_hss_temp', 'WTG 07 gearbox HSS'], ['MP-WTG-07', 'vibration', 'WTG 07 vibration'], ['MP-WTG-07', 'active_power', 'WTG 07 power'], ['MP-WTG-05', 'active_power', 'WTG 05 power']]] });
const jaisalmer = windBoard({ name: 'Jaisalmer wind farm', mw: 2.1, wtgs: ['JS-WTG-01', 'JS-WTG-03', 'JS-WTG-05', 'JS-WTG-08', 'JS-WTG-10'], ss: 'JS-SS-01', met: 'JS-MET-01',
  callsAll: [['JS-WTG-03', 'yaw_misalign', 'WTG 03 yaw misalignment'], ['JS-WTG-05', 'gen_wind_temp', 'WTG 05 generator winding'], ['JS-SS-01', 'export_mw', 'Export'], ['JS-MET-01', 'hub_wind', 'Hub height wind'], ['JS-WTG-03', 'active_power', 'WTG 03 power']],
  info: ['Jaisalmer wind farm · 120 MW', 'Five of the 2.1 MW turbines on the Badabagh and Amarsagar feeders, the 120 m met mast and the 33/132 kV pooling substation.',
    [['JS-SS-01', 'export_mw', 'Export'], ['JS-MET-01', 'hub_wind', 'Hub height wind'], ['JS-WTG-03', 'yaw_misalign', 'WTG 03 yaw'], ['JS-WTG-03', 'active_power', 'WTG 03 power'], ['JS-WTG-05', 'gen_wind_temp', 'WTG 05 winding'], ['JS-WTG-01', 'active_power', 'WTG 01 power']]] });
const kutch = windBoard({ name: 'Kutch wind farm', mw: 3.0, wtgs: ['KT-WTG-04', 'KT-WTG-06', 'KT-WTG-08', 'KT-WTG-09', 'KT-WTG-11'], ss: 'KT-SS-01', met: 'KT-MET-01',
  callsAll: [['KT-WTG-11', 'pitch_angle', 'WTG 11 pitch'], ['KT-WTG-11', 'active_power', 'WTG 11 power'], ['KT-SS-01', 'xfmr_oil_temp', 'Substation transformer oil'], ['KT-SS-01', 'export_mw', 'Export'], ['KT-MET-01', 'hub_wind', 'Hub height wind']],
  info: ['Kutch wind farm · 100 MW', 'Five of the 3.0 MW turbines on the Naliya and Jakhau feeders, the 120 m met mast and the 33/220 kV pooling substation.',
    [['KT-SS-01', 'export_mw', 'Export'], ['KT-MET-01', 'hub_wind', 'Hub height wind'], ['KT-WTG-11', 'pitch_angle', 'WTG 11 pitch'], ['KT-WTG-11', 'active_power', 'WTG 11 power'], ['KT-SS-01', 'xfmr_oil_temp', 'Transformer oil'], ['KT-WTG-04', 'active_power', 'WTG 04 power']]] });

export default twinBoards({ 'twin-muppandal': muppandal, 'twin-jaisalmer': jaisalmer, 'twin-kutch': kutch });
