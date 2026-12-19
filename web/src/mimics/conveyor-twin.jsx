/* Conveyor vision: the whole raw-material handling system in one 3D twin, a real model made in Blender
   (web/scripts/blender/conveyor.py) drawn with three.js (twin-gltf.jsx). Wagon tippler, BC-01 to junction house 1,
   BC-02 to the stockyard and the stacker-reclaimer, BC-05 reclaim, the BC-07 trunk incline gallery, the BC-09 shuttle over
   the proportioning bins, the sinter plant with the hot tray conveyors TC-01 and TC-02, and BC-12 to the BF stock house.
   Each belt has its vision arch, idler line (Thermal shows the hottest idler) and head drive. Material moves on the
   belts and the bucket wheel turns. Cutaway opens the junction houses, the gallery and the buildings. */
import { gltfBoards } from './twin-gltf.jsx';

/* thermal values per heat key (°C), from the live tags where there is one */
const heat = { idl: () => 34, idl_hot: (V, a) => V.r(a, 'max_temp', 55), motor: () => 52, strand: () => 520, ign: () => 600 };
for (let k = 0; k < 6; k++) heat['tray' + k] = (V, a) => V.r(a, 'tray_temp', 420) - k * 40;
const flowCol = { ore: '#8a5a3f', sinter: '#b0603a' };
const BELTS = [['BC-01', 'VS-01', 'IDL-01', 'DRV-01', 'bc01'], ['BC-02', 'VS-02', 'IDL-02', 'DRV-02', 'bc02'], ['BC-05', 'VS-05', 'IDL-05', 'DRV-05', 'bc05'],
  ['BC-07', 'VS-07', 'IDL-07', 'DRV-07', 'bc07'], ['BC-09', 'VS-09', 'IDL-09', 'DRV-09', 'bc09'], ['BC-12', 'VS-12', 'IDL-12', 'DRV-12', 'bc12']].map(([b, vs, idl, drv, u]) => ({ b, vs, idl, drv, u }));

/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [[[-64, -30, 13.5], 'Wagon tippler', 'WT-01'], [[-43, -30, 6.5], 'BC-01', 'BC-01'], [[-22, -20, 6], 'BC-02', 'BC-02'], [[12, -14, 14.5], 'Stacker-reclaimer', 'SR-01'],
  [[44, -14, 6.5], 'BC-05', 'BC-05'], [[54, 15, 23], 'BC-07 trunk gallery', 'BC-07'], [[32, 44, 35], 'BC-09 over the bins', 'BC-09'], [[-8, 44, 21], 'Sinter plant'],
  [[-36, 41.5, 2.6], 'TC-01 trays', 'CHN-01'], [[-36, 47.5, 2.6], 'TC-02 trays', 'CHN-02'], [[-70, 44, 13], 'BC-12', 'BC-12'], [[-86.5, 44, 24.5], 'BF stock house'],
  [[-47.4, -30, 5.2], 'VS-01', 'VS-01', 1], [[-6, -14, 4.6], 'VS-02', 'VS-02', 1], [[41.6, -14, 6.4], 'VS-05', 'VS-05', 1], [[54, -4, 12.2], 'VS-07', 'VS-07', 1, 1], [[40, 44, 34], 'VS-09', 'VS-09', 1],
  [[-63, 44, 9.4], 'VS-12', 'VS-12', 1], [[-42, 41.5, 4.2], 'TRV-01', 'TRV-01', 1], [[-42, 47.5, 4.2], 'TRV-02', 'TRV-02', 1]];

const views = { all: { label: 'RMHS', tgt: [-12, 6, 4], dist: 170 } };
const tags = {};
[['tip', 'Tippler', ['WT-01'], 'Wagon tippler'], ['bc01', 'BC-01', ['BC-01', 'VS-01', 'DRV-01'], 'BC-01 tippler belt'], ['bc02', 'BC-02', ['BC-02', 'VS-02', 'DRV-02'], 'BC-02 yard feed'], ['yard', 'Yard', ['SR-01'], 'Stockyard and stacker-reclaimer'],
  ['bc05', 'BC-05', ['BC-05', 'VS-05', 'IDL-05', 'DRV-05'], 'BC-05 reclaim'], ['bc07', 'BC-07', ['BC-07', 'VS-07', 'DRV-07'], 'BC-07 trunk incline'], ['bc09', 'BC-09', ['BC-09', 'VS-09', 'DRV-09'], 'BC-09 bin shuttle'],
  ['trays', 'Trays', ['CHN-01', 'TRV-01', 'CHN-02', 'TRV-02'], 'Hot sinter tray conveyors'], ['bc12', 'BC-12', ['BC-12', 'VS-12', 'DRV-12'], 'BC-12 to BF stock house']]
  .forEach(([k, l, a, tg]) => { views[k] = { label: l, assets: a, distK: 1.1 }; tags[k] = tg; });
const vsCalls = (b, vs, idl, drv) => [[vs, 'rip_len', 'Rip length'], [vs, 'mistrack', 'Mistracking'], [vs, 'edge_loss', 'Edge loss'], [vs, 'splice_gap', 'Splice gap'], [idl, 'max_temp', 'Hottest idler'], [drv, 'motor_current', 'Drive current'], [b, 'load', 'Belt load']];
const calls = { all: [['VS-07', 'rip_len', 'BC-07 rip'], ['VS-09', 'mistrack', 'BC-09 mistracking'], ['IDL-05', 'max_temp', 'BC-05 hottest idler'], ['VS-12', 'splice_gap', 'BC-12 splice gap'], ['TRV-01', 'cracked', 'TC-01 cracked trays'], ['BC-07', 'load', 'Trunk belt load']],
  tip: [['WT-01', 'rate', 'Tipping rate'], ['WT-01', 'power', 'Power']], yard: [['SR-01', 'rate', 'Stacker-reclaimer rate'], ['SR-01', 'power', 'Power']], trays: [['TRV-01', 'cracked', 'TC-01 cracked'], ['TRV-01', 'missing', 'TC-01 missing'], ['TRV-01', 'tray_temp', 'TC-01 tray temp'], ['CHN-01', 'elongation', 'TC-01 chain stretch'], ['TRV-02', 'bent', 'TC-02 bent'], ['CHN-02', 'drive_current', 'TC-02 drive']] };
BELTS.forEach(B => { calls[B.u] = vsCalls(B.b, B.vs, B.idl, B.drv).slice(0, 6); views[B.u].assets = [B.b, B.vs, B.idl, B.drv]; });
const rmhs = {
  title: '3D twin · raw material handling · tippler to blast furnace · live', note: '3D model of the RMHS (Blender, belt lengths shortened); values from the belt vision stations, idler sensors, drives and tray vision. Material moves on the belts and the bucket wheel turns.',
  model: 'models/conveyor.glb', heat, flowCol, cutaway: true, labels, views, tags, calls, yaw: -0.55, pitch: 0.55, tmax: 600,
  info: { all: ['Raw material handling system', 'Ore and coal from the wagon tippler go by BC-01 and BC-02 to the stockyard; the stacker-reclaimer feeds BC-05, the 1.2 km BC-07 trunk incline and the BC-09 shuttle over the proportioning bins. Hot sinter goes on the tray conveyors and BC-12 to the blast furnace.',
    [['BC-07', 'load', 'Trunk belt load'], ['VS-07', 'rip_len', 'BC-07 rip length'], ['VS-09', 'mistrack', 'BC-09 mistracking'], ['IDL-05', 'max_temp', 'BC-05 hottest idler'], ['VS-12', 'splice_gap', 'BC-12 splice gap'], ['TRV-01', 'cracked', 'TC-01 cracked trays']]] },
  flows: [['Ore and coal', 'ore'], ['Hot sinter', 'sinter']], flowNote: 'Each belt has a vision arch (blue portal), idler line and head drive; Cutaway opens the junction houses and the gallery',
  watch: { all: 'A rip found early is a splice job; found late it is a new 1.2 km belt. Idlers above 85 °C with rising acoustic level fail within days and can set the belt on fire. Mistracking with edge loss on the same belt is a training idler or a skewed load chute.' },
};
export default gltfBoards({ 'twin-rmhs': rmhs });
