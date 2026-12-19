/* API plant (Block B): the whole process in one 3D twin, a real model made in Blender
   (web/scripts/blender/pharma_api.py) and drawn with three.js (twin-gltf.jsx). Reactor bay R-101..R-104 with the Raman
   probe, isolation (two top-discharge centrifuges and the ANFD), drying (tray dryer, rotary cone dryer, multi-mill),
   the Grade D powder room with its AHUs and cameras, the solvent recovery plant with tank farm, and the utility block
   with chiller, brine, boiler, nitrogen, cooling tower, incomer and the ZLD effluent plant. */
import { gltfBoards } from './twin-gltf.jsx';

const Z1 = 5;
const tmp = (a, tg, d) => V => V.r(a, tg, d);
const flowCol = { chem: '#c8a15a', steam: '#e0643f', chw: '#5aa3c8' };
/* thermal values per heat key (°C) */
const heat = {
  mass: (V, a) => V.r(a, 'mass_temp', 40), jacket: (V, a) => V.r(a, 'jacket_temp', 30), anfd: tmp('ANFD-201', 'product_temp', 45), vtd: tmp('VTD-301', 'shelf_temp', 55),
  rcvd: tmp('RCVD-301', 'jacket_temp', 60), dc: tmp('DC-401', 'top_temp', 65), cond: () => 40, chw: () => 9, brine: tmp('BR-601', 'supply_temp', -10), boiler: () => 175,
  ct: () => 34, xfmr: () => 55, ahu: () => 18,
};
/* name tags: [point, label, asset, near (only when close), cutaway only] */
const labels = [
  [[-30, 0, Z1 + 4.6], 'R-101', 'R-101'], [[-23, 0, Z1 + 4.0], 'R-102', 'R-102'], [[-16, 0, Z1 + 4.6], 'R-103', 'R-103'], [[-9.5, 0, Z1 + 3.6], 'R-104', 'R-104'],
  [[-31.5, -3.6, Z1 + 2.0], 'Raman PAT', 'PAT-101', 1], [[2, 0.2, 3.4], 'Centrifuges', 'CF-201', 1], [[9, 0, 5.8], 'ANFD', 'ANFD-201', 1], [[15, -3.2, 3.0], 'Tray dryer', 'VTD-301', 1],
  [[20, 0, 4.2], 'Cone dryer', 'RCVD-301', 1], [[24.5, 3, 2.8], 'Multi-mill', 'MM-301', 1], [[8, 15, 6.4], 'Grade D room', 'AHU-501'], [[36, -2, 15.8], 'Column', 'DC-401'],
  [[44, 4, 8], 'Scrubber', 'SCR-401', 1], [[39, 14, 5], 'Tank farm', 'GD-401', 1], [[-24, -20, 3.6], 'Chiller and brine', 'CH-601', 1], [[-8, -21, 4.2], 'Boiler', 'BL-601', 1],
  [[16, -21, 7.0], 'Cooling tower', 'CT-601', 1], [[40, -22, 5.0], 'ETP and MEE', 'ETP-701', 1],
];
const board = {
  title: '3D twin · API plant block B · reactors to dried, milled powder · live', note: '3D model of the block and its yards (Blender), pipe routes simplified; values from the DCS, PAT, EMS and BMS. Cutaway (on) opens the block, the reactors (liquid at the live mass temperature, agitators turning), the centrifuge baskets, the ANFD and the dryers.',
  model: 'models/pharma-api.glb', heat, labels, flowCol, cutaway: true, yaw: -0.5, pitch: 0.55, tmax: 120,
  plumes: [[[-12, -25, 16], 3, 1.4], [[14, -21, 6.4], 3, 2.0], [[18.4, -21, 6.4], 3, 2.0]],
  spinOn: (a, V) => (a === 'RCVD-301' ? V.r('RCVD-301', 'speed', 6) > 0.5 : true),
  views: { all: { label: 'Plant', distK: 0.78 }, rx: { label: 'Reactors', assets: ['R-101', 'R-102', 'R-103', 'R-104', 'PAT-101'], distK: 1.2, pitch: 0.35 }, iso: { label: 'Isolation', assets: ['CF-201', 'CF-202', 'ANFD-201'], distK: 1.5 },
    dry: { label: 'Drying', assets: ['VTD-301', 'RCVD-301', 'MM-301'], distK: 1.4 }, gd: { label: 'Grade D', assets: ['AHU-501', 'AHU-502', 'DRM-501', 'GWN-501'], distK: 1.2 }, srp: { label: 'SRP', assets: ['DC-401', 'CN-401', 'SCR-401', 'GD-401'], distK: 1.0 },
    util: { label: 'Utilities', assets: ['CH-601', 'BR-601', 'BL-601', 'NG-601', 'CT-601', 'TR-601'], distK: 0.95 }, etp: { label: 'ETP', assets: ['ETP-701'], distK: 1.3 } },
  tags: { rx: 'Reactor bay', iso: 'Isolation suite', dry: 'Drying suite', gd: 'Grade D powder room', srp: 'Solvent recovery and tank farm', util: 'Utility block', etp: 'ETP, stripper, MEE (ZLD)' },
  calls: {
    all: [['R-102', 'mass_temp', 'R-102 mass temp'], ['PAT-101', 'impurity', 'R-101 impurity (Raman)'], ['CF-202', 'vibration', 'CF-202 vibration'], ['RCVD-301', 'dry_time', 'RCVD dry time'], ['DC-401', 'purity', 'Methanol purity'], ['CH-601', 'cop', 'Chiller COP']],
    rx: [['R-101', 'mass_temp', 'R-101 mass'], ['PAT-101', 'conversion', 'Conversion (Raman)'], ['PAT-101', 'impurity', 'Impurity'], ['R-102', 'mass_temp', 'R-102 mass'], ['R-102', 'jacket_temp', 'R-102 jacket'], ['R-103', 'ph', 'R-103 pH']],
    iso: [['CF-201', 'vibration', 'CF-201 vibration'], ['CF-202', 'vibration', 'CF-202 vibration'], ['CF-202', 'cake_lod', 'CF-202 cake LOD'], ['ANFD-201', 'lod', 'ANFD LOD'], ['ANFD-201', 'vacuum', 'ANFD vacuum']],
    dry: [['VTD-301', 'lod', 'Tray dryer LOD'], ['RCVD-301', 'dry_time', 'RCVD dry time'], ['RCVD-301', 'lod', 'RCVD LOD'], ['RCVD-301', 'vacuum', 'RCVD vacuum'], ['MM-301', 'current', 'Mill current']],
    gd: [['AHU-501', 'room_dp', 'Milling room dP'], ['AHU-502', 'rh', 'Packing room RH'], ['DRM-501', 'label_ok', 'Drum labels'], ['GWN-501', 'ppe_viol', 'PPE violations']],
    srp: [['DC-401', 'dp', 'Column dP'], ['DC-401', 'purity', 'Methanol purity'], ['CN-401', 'vent_temp', 'Vent temp'], ['SCR-401', 'vent_hcl', 'Vent HCl'], ['GD-401', 'lel', 'Solvent LEL']],
    util: [['CH-601', 'cop', 'Chiller COP'], ['BR-601', 'supply_temp', 'Brine supply'], ['BL-601', 'pressure', 'Steam pressure'], ['NG-601', 'purity', 'N₂ purity'], ['CT-601', 'approach', 'Tower approach'], ['TR-601', 'pf', 'Power factor']],
    etp: [['ETP-701', 'cod_in', 'COD in'], ['ETP-701', 'mee_steam', 'MEE economy'], ['ETP-701', 'zld_recovery', 'ZLD recovery']],
  },
  info: { all: ['API plant · block B', 'Four reactors run the synthesis with a Raman probe on R-101; the product is spun in two centrifuges or the ANFD, dried in the tray or rotary cone dryer and milled in the Grade D room. Methanol is recovered in the SRP; effluent goes to zero liquid discharge.',
    [['PAT-101', 'conversion', 'R-101 conversion'], ['R-102', 'mass_temp', 'R-102 mass temp'], ['CF-202', 'vibration', 'CF-202 vibration'], ['RCVD-301', 'dry_time', 'RCVD dry time'], ['DC-401', 'purity', 'Methanol purity'], ['ETP-701', 'zld_recovery', 'ZLD recovery']]] },
  flows: [['Process', 'chem'], ['Steam', 'steam'], ['Chilled water', 'chw']],
  watch: { all: 'Mass temperature running away from the jacket on a glass-lined reactor is a dosing or fouling problem, not the chiller. Centrifuge vibration rising through a spin is an uneven cake: stop and re-slurry. Column dP rising with purity falling is flooding.' },
};
export default gltfBoards({ 'twin-api': board });
