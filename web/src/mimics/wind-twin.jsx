/* Wind: one 3D twin per farm, each a real model made in Blender (web/scripts/blender/wind.py) and drawn with three.js
   (twin-gltf.jsx): five turbines at true scale, the met mast, the 33 kV feeder and the pooling substation.
   Rotors turn while the turbine makes power; nacelles face the prevailing westerly wind. Cutaway opens the nacelles
   (main shaft, gearbox, generator, converter) and one power transformer; Thermal colours the nacelle by the hottest of
   gearbox bearing and generator winding. */
import { gltfBoards } from './twin-gltf.jsx';

const K = 4;
const POS = [[-56, 8], [-28, -6], [0, 6], [28, -8], [56, 4]];
const SS = [34, 150], MET = [-300, 70];
const short = id => 'WTG ' + id.split('-').pop();
const flowCol = { power: '#f2c14e' };

function windBoard(P) {
  const [H, R] = P.mw < 2.5 ? [80, 44] : [100, 60]; const s = P.mw < 2.5 ? 1 : 60 / 44;
  const T = P.wtgs.map((id, i) => ({ id, x: POS[i][0] * K, y: POS[i][1] * K }));
  const heat = {
    nac: (V, a) => Math.max(V.r(a, 'gbx_hss_temp', 70), V.r(a, 'gen_wind_temp', 90)), gbx: (V, a) => V.r(a, 'gbx_hss_temp', 70), gen: (V, a) => V.r(a, 'gen_wind_temp', 90),
    ptr: V => V.r(P.ss, 'xfmr_oil_temp', 55),
  };
  const labels = [
    ...T.flatMap(w => [[[w.x, w.y, H + 6 * s], short(w.id), w.id], [[w.x - 2.4 * s, w.y + 2.2 * s, H + 1.4 * s], 'Gearbox', w.id, 1, 1], [[w.x + 4.8 * s, w.y + 1.4 * s, H + 1.4 * s], 'Generator', w.id, 1, 1],
      [[w.x - 4.4 * s, w.y, H + 1.6 * s], 'Main shaft', w.id, 1, 1], [[w.x + 9, w.y + 7, 4.5], 'Turbine transformer', w.id, 1]]),
    [[MET[0], MET[1], H + 3], 'Met mast', P.met], [[SS[0], SS[1] - 2, 9], 'Pooling substation', P.ss], [[SS[0] - 7.5, SS[1] + 7, 5.5], 'Control room', P.ss, 1], [[SS[0] + 9, SS[1] - 2, 7], 'HV bay', P.ss, 1],
  ];
  const views = { all: { label: 'Wind farm', distK: 0.72, pitch: 0.36 } }; const tags = {}; const calls = { all: P.callsAll }; const info = { all: P.info };
  T.forEach(w => { const sh = short(w.id); views[w.id] = { label: sh, assets: [w.id], tgt: [w.x, w.y, H * 0.72], dist: R * 2.6, yaw: -0.95, pitch: 0.16 }; tags[w.id] = `${sh} · ${P.mw} MW`;
    calls[w.id] = [[w.id, 'active_power', 'Active power'], [w.id, 'wind_speed', 'Wind speed'], [w.id, 'gbx_hss_temp', 'Gearbox HSS bearing'], [w.id, 'gen_wind_temp', 'Generator winding'], [w.id, 'pitch_angle', 'Pitch angle'], [w.id, 'yaw_misalign', 'Yaw misalignment']];
    info[w.id] = [`${sh} · ${P.mw} MW`, 'Live SCADA values. Cutaway opens the nacelle: main shaft and bearing, gearbox, brake, generator and converter. Thermal colours the nacelle by the hottest of gearbox bearing and generator winding.', [[w.id, 'active_power', 'Active power'], [w.id, 'wind_speed', 'Wind speed'], [w.id, 'rotor_rpm', 'Rotor speed'], [w.id, 'gbx_oil_temp', 'Gearbox oil'], [w.id, 'vibration', 'Vibration'], [w.id, 'yaw_misalign', 'Yaw misalignment']]]; });
  views.ss = { label: 'Substation', assets: [P.ss], distK: 1.1, yaw: -0.8, pitch: 0.42 }; tags.ss = 'Pooling substation';
  calls.ss = [[P.ss, 'export_mw', 'Export'], [P.ss, 'xfmr_oil_temp', 'Transformer oil'], [P.ss, 'grid_freq', 'Grid frequency']];
  info.ss = ['Pooling substation', 'The 33 kV feeders from the turbines are pooled here and stepped up for the grid by two power transformers.', [[P.ss, 'export_mw', 'Export'], [P.ss, 'xfmr_oil_temp', 'Transformer oil'], [P.ss, 'grid_freq', 'Grid frequency']]];
  views.met = { label: 'Met mast', assets: [P.met], distK: 0.9, pitch: 0.2 }; tags.met = 'Met mast';
  calls.met = [[P.met, 'hub_wind', 'Hub height wind'], [P.met, 'wind_dir', 'Wind direction'], [P.met, 'air_density', 'Air density']];
  return {
    model: `models/wind-${P.slug}.glb`,
    title: `3D twin · ${P.name} · five turbines, met mast and substation · live`,
    note: '3D model from the farm layout at true scale (Blender; five turbines shown); values from the turbine SCADA, met mast and substation meters. Rotors turn while the turbine makes power. Cutaway opens the nacelles and a power transformer.',
    views, labels, heat, flowCol, tags, calls, info, yaw: -0.55, pitch: 0.36, tmax: 160,
    spinOn: (a, V) => (a && a.includes('WTG') ? V.r(a, 'rotor_rpm', 14) > 1 && V.r(a, 'active_power', 1000) > 20 : true),
    flows: [['33 kV feeders and export', 'power']],
    watch: { all: 'Compare turbines at the same wind speed: lower power with a high pitch angle or a large yaw misalignment is lost energy. Gearbox bearing and generator winding temperatures climbing ahead of the others point to a failure building up.' },
  };
}

const muppandal = windBoard({ slug: 'muppandal', name: 'Muppandal wind farm', mw: 2.1, wtgs: ['MP-WTG-03', 'MP-WTG-05', 'MP-WTG-07', 'MP-WTG-09', 'MP-WTG-12'], ss: 'MP-SS-01', met: 'MP-MET-01',
  callsAll: [['MP-WTG-07', 'gbx_hss_temp', 'WTG 07 gearbox HSS'], ['MP-WTG-07', 'vibration', 'WTG 07 vibration'], ['MP-SS-01', 'export_mw', 'Export'], ['MP-MET-01', 'hub_wind', 'Hub height wind'], ['MP-WTG-03', 'active_power', 'WTG 03 power']],
  info: ['Muppandal wind farm · 150 MW', 'Five of the 2.1 MW turbines on the Aralvaimozhi ridge and Panagudi feeders, the 100 m met mast and the 33/110 kV pooling substation.',
    [['MP-SS-01', 'export_mw', 'Export'], ['MP-MET-01', 'hub_wind', 'Hub height wind'], ['MP-WTG-07', 'gbx_hss_temp', 'WTG 07 gearbox HSS'], ['MP-WTG-07', 'vibration', 'WTG 07 vibration'], ['MP-WTG-07', 'active_power', 'WTG 07 power'], ['MP-WTG-05', 'active_power', 'WTG 05 power']]] });
const jaisalmer = windBoard({ slug: 'jaisalmer', name: 'Jaisalmer wind farm', mw: 2.1, wtgs: ['JS-WTG-01', 'JS-WTG-03', 'JS-WTG-05', 'JS-WTG-08', 'JS-WTG-10'], ss: 'JS-SS-01', met: 'JS-MET-01',
  callsAll: [['JS-WTG-03', 'yaw_misalign', 'WTG 03 yaw misalignment'], ['JS-WTG-05', 'gen_wind_temp', 'WTG 05 generator winding'], ['JS-SS-01', 'export_mw', 'Export'], ['JS-MET-01', 'hub_wind', 'Hub height wind'], ['JS-WTG-03', 'active_power', 'WTG 03 power']],
  info: ['Jaisalmer wind farm · 120 MW', 'Five of the 2.1 MW turbines on the Badabagh and Amarsagar feeders, the 120 m met mast and the 33/132 kV pooling substation.',
    [['JS-SS-01', 'export_mw', 'Export'], ['JS-MET-01', 'hub_wind', 'Hub height wind'], ['JS-WTG-03', 'yaw_misalign', 'WTG 03 yaw'], ['JS-WTG-03', 'active_power', 'WTG 03 power'], ['JS-WTG-05', 'gen_wind_temp', 'WTG 05 winding'], ['JS-WTG-01', 'active_power', 'WTG 01 power']]] });
const kutch = windBoard({ slug: 'kutch', name: 'Kutch wind farm', mw: 3.0, wtgs: ['KT-WTG-04', 'KT-WTG-06', 'KT-WTG-08', 'KT-WTG-09', 'KT-WTG-11'], ss: 'KT-SS-01', met: 'KT-MET-01',
  callsAll: [['KT-WTG-11', 'pitch_angle', 'WTG 11 pitch'], ['KT-WTG-11', 'active_power', 'WTG 11 power'], ['KT-SS-01', 'xfmr_oil_temp', 'Substation transformer oil'], ['KT-SS-01', 'export_mw', 'Export'], ['KT-MET-01', 'hub_wind', 'Hub height wind']],
  info: ['Kutch wind farm · 100 MW', 'Five of the 3.0 MW turbines on the Naliya and Jakhau feeders, the 120 m met mast and the 33/220 kV pooling substation.',
    [['KT-SS-01', 'export_mw', 'Export'], ['KT-MET-01', 'hub_wind', 'Hub height wind'], ['KT-WTG-11', 'pitch_angle', 'WTG 11 pitch'], ['KT-WTG-11', 'active_power', 'WTG 11 power'], ['KT-SS-01', 'xfmr_oil_temp', 'Transformer oil'], ['KT-WTG-04', 'active_power', 'WTG 04 power']]] });

export default gltfBoards({ 'twin-muppandal': muppandal, 'twin-jaisalmer': jaisalmer, 'twin-kutch': kutch });
