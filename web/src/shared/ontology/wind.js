/* Wind portfolio ontology (Muppandal, Jaisalmer, Kutch): how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { P, I, C } from './_h.js';
const feeder = (ss, ids, n) => ids.map(id => P(id, ss, n));
export const RELATIONS = [
  ...feeder('MP-SS-01', ['MP-WTG-03', 'MP-WTG-05', 'MP-WTG-07', 'MP-WTG-09'], '33 kV feeder 1, Aralvaimozhi ridge'), ...feeder('MP-SS-01', ['MP-WTG-12', 'MP-WTG-14', 'MP-WTG-16'], '33 kV feeder 2, Panagudi side'),
  ...feeder('JS-SS-01', ['JS-WTG-01', 'JS-WTG-03', 'JS-WTG-05'], '33 kV feeder 1, Badabagh'), ...feeder('JS-SS-01', ['JS-WTG-08', 'JS-WTG-10', 'JS-WTG-12'], '33 kV feeder 2, Amarsagar'),
  ...feeder('KT-SS-01', ['KT-WTG-02', 'KT-WTG-04', 'KT-WTG-06', 'KT-WTG-08'], '33 kV feeder 1, Naliya'), ...feeder('KT-SS-01', ['KT-WTG-09', 'KT-WTG-11', 'KT-WTG-13'], '33 kV feeder 2, Jakhau'),
  // met masts give the free-stream wind for the power curve
  ...['MP-WTG-03', 'MP-WTG-07', 'MP-WTG-12', 'MP-WTG-16'].map(id => I('MP-MET-01', id, 'free-stream wind for the power curve')),
  ...['JS-WTG-01', 'JS-WTG-03', 'JS-WTG-05', 'JS-WTG-10'].map(id => I('JS-MET-01', id, 'free-stream wind for the power curve')),
  ...['KT-WTG-02', 'KT-WTG-06', 'KT-WTG-11', 'KT-WTG-13'].map(id => I('KT-MET-01', id, 'free-stream wind for the power curve')),
  // causes from the open RCAs
  C('MP-WTG-07', 'MP-SS-01', 'gearbox HSS bearing 93 °C: derate and lost generation on feeder 1'), C('JS-WTG-03', 'JS-SS-01', 'yaw misalignment 9.4°: 6 % under the warranty power curve'),
  C('KT-WTG-11', 'KT-SS-01', 'pitch fault: turbine stopped on feeder 2'), C('JS-WTG-05', 'JS-SS-01', 'generator winding 151 °C: derate imminent'), C('KT-SS-01', 'KT-WTG-09', 'top-oil 88 °C with one cooler group off: curtailment risk for the farm'),
];
