/* Conveyor health (raw material handling to sinter and BF) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, P, D, I, C } from './_h.js';
const belt = (b, n) => [D(`DRV-${n}`, b, 'drive pulley'), I(`VS-${n}`, b, 'belt surface, splice and tracking'), ['IDL-' + n, 'supplies', b, 'carrying and return idlers']];
export const RELATIONS = [
  F('WT-01', 'BC-01', 'unloaded ore and coal'), F('BC-01', 'BC-02', 'transfer at JH-1'), F('BC-02', 'SR-01', 'stacking'), F('SR-01', 'BC-05', 'reclaiming'), F('BC-05', 'BC-07', 'transfer at JH-3'), F('BC-07', 'BC-09', 'to the sinter plant'),
  F('BC-09', 'CHN-01', 'proportioned mix to the sinter machine; hot sinter onto the tray conveyor'), F('CHN-01', 'BC-12', 'cooled sinter'), F('CHN-02', 'CHN-01', 'hot return fines back to the mix'),
  ...belt('BC-01', '01'), ...belt('BC-02', '02'), ...belt('BC-05', '05'), ...belt('BC-07', '07'), ...belt('BC-09', '09'), ...belt('BC-12', '12'),
  I('TRV-01', 'CHN-01', 'cracked or missing trays'), I('TRV-02', 'CHN-02', 'cracked or missing trays'),
  ...['DRV-01', 'DRV-02', 'DRV-05', 'DRV-07', 'DRV-09', 'DRV-12', 'CHN-01', 'CHN-02', 'WT-01', 'SR-01'].map(x => P('MCC-RM', x, '6.6 kV / LT drive')),
  C('VS-07', 'BC-07', 'longitudinal cut 420 mm and growing'), C('VS-09', 'BC-09', 'mistracking 96 mm with edge damage'), C('IDL-05', 'BC-05', 'hot idler 104 °C: belt fire risk'), C('VS-12', 'BC-12', 'splice J3 opening 7.8 mm'),
  C('TRV-01', 'CHN-01', 'three cracked trays and one missing'), C('BC-07', 'BC-09', 'a BC-07 stop starves the sinter plant feed'),
];
