/* Smart Soda Ash (Solvay process) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, B, C } from './_h.js';
const towers = ['CAR-01', 'CAR-02', 'CAR-03', 'CAR-04', 'CAR-05', 'CAR-06', 'CAR-07', 'CAR-08'];
const kilns = ['LK-01', 'LK-02', 'LK-03', 'LK-04'];
export const RELATIONS = [
  F('BP-01', 'ABS-01', 'purified brine'), F('BP-01', 'ABS-02', 'purified brine'),
  ...towers.flatMap(t => [F('ABS-01', t, 'ammoniated brine'), F(t, 'VF-01', 'bicarbonate slurry')]),
  ...kilns.flatMap(k => [S(k, 'CC-01', 'kiln gas'), S(k, 'CC-02', 'kiln gas'), S(k, 'SL-01', 'lime')]),
  ...towers.flatMap(t => [S('CC-01', t, 'CO₂ gas'), S('CC-03', t, 'calciner CO₂')]), S('CTW-01', 'CAR-01', 'cooling water'), S('CTW-02', 'CAR-04', 'cooling water'),
  F('VF-01', 'CAL-01', 'crude bicarbonate'), F('VF-02', 'CAL-02', 'crude bicarbonate'), F('VF-03', 'CAL-03', 'crude bicarbonate'), F('VF-04', 'CAL-03', 'crude bicarbonate'),
  S('CAL-01', 'CC-03', 'calciner gas'), S('CAL-02', 'CC-03', 'calciner gas'), F('CAL-01', 'SIL-L', 'light ash'), F('CAL-02', 'DN-01', 'light ash'), F('CAL-03', 'DN-02', 'light ash'), F('DN-01', 'SIL-D', 'dense ash'), F('DN-02', 'SIL-D', 'dense ash'),
  F('VF-01', 'DS-01', 'filter liquor'), F('VF-02', 'DS-02', 'filter liquor'), F('VF-03', 'DS-03', 'filter liquor'), S('SL-01', 'DS-01', 'milk of lime'), S('SL-01', 'DS-02', 'milk of lime'), S('SL-01', 'DS-03', 'milk of lime'),
  F('DS-01', 'ABS-01', 'recovered ammonia'), F('DS-02', 'ABS-02', 'recovered ammonia'), F('DS-03', 'ABS-02', 'recovered ammonia'), F('DS-01', 'DW-01', 'distiller waste'), F('DS-02', 'DW-01', 'distiller waste'), F('DS-03', 'DW-01', 'distiller waste'),
  S('BLR-01', 'STG-01', 'HP steam'), S('BLR-02', 'STG-01', 'HP steam'), S('STG-01', 'CAL-02', 'HP steam extraction'), S('STG-01', 'DS-03', 'LP steam'), P('STG-01', 'GRID-01', 'power'), B('CAR-08', 'CAR-04', 'washed standby tower'),
  C('CTW-02', 'CAR-04', 'cold water +1.9 °C: faster scale and lower utilisation'), C('VF-02', 'CAL-02', 'wet cake 19.8 %: 1.46 t steam per tonne'), C('DS-03', 'DW-01', 'ammonia 120 mg/L: outfall 52 mg/L N'), C('LK-02', 'CC-01', 'CO₂ 34.8 %: more gas to compress'), C('DN-01', 'SIL-D', 'bulk density 946: 380 t on hold'),
];
