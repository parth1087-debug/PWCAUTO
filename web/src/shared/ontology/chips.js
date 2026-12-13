/* Potato chips ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
const line = n => [
  F(`PL-${n}`, `SL-${n}`, 'peeled potatoes'), F(`SL-${n}`, `FR-${n}`, 'slices'), F(`FR-${n}`, `VIS-${n}`, 'fried chips'), F(`VIS-${n}`, `SEA-${n}`, 'sorted chips'),
  F(`SEA-${n}`, `PK-${n}1`, 'seasoned chips'), F(`SEA-${n}`, `PK-${n}2`, 'seasoned chips'), F(`SEA-${n}`, `PK-${n}3`, 'seasoned chips'), F(`PK-${n}1`, `CW-${n}`, 'packs'), F(`PK-${n}2`, `CW-${n}`, 'packs'), F(`PK-${n}3`, `CW-${n}`, 'packs'),
  I(`NIR-${n}`, `FR-${n}`, 'moisture, oil and predicted acrylamide'), I(`VIS-${n}`, `FR-${n}`, 'chip colour and defects'), S(`TFH-${n}`, `FR-${n}`, 'thermic fluid to the fryer oil heater'),
  S('N2-01', `PK-${n}1`, 'nitrogen flush'), S('N2-01', `PK-${n}2`, 'nitrogen flush'), S('N2-01', `PK-${n}3`, 'nitrogen flush'),
];
export const RELATIONS = [
  F('STR-01', 'PIN-01', 'potatoes'), F('STR-02', 'PIN-01', 'potatoes'), F('PIN-01', 'PL-1', 'washed and sorted potatoes'), F('PIN-01', 'PL-2', 'washed and sorted potatoes'),
  ...line(1), ...line(2),
  ...['PIN-01', 'PL-1', 'PL-2', 'SL-1', 'SL-2', 'FR-1', 'FR-2', 'N2-01', 'TFH-1', 'TFH-2', 'PK-11', 'PK-12', 'PK-13', 'PK-21', 'PK-22', 'PK-23'].map(x => P('PCC-01', x, '')),
  C('STR-02', 'NIR-2', 'sweetened potatoes: predicted acrylamide 690 ppb'), C('FR-2', 'NIR-2', 'slow oil turnover: FFA 0.42 %'), C('SL-1', 'FR-1', 'thick, uneven slices from chipped knives'),
  C('N2-01', 'PK-22', 'weak flush on the left side: residual O₂ 2.8 %'), C('PK-21', 'CW-2', 'sticky buckets: give-away 1.85 g'), C('SEA-1', 'PK-11', 'bridging hopper: coverage 86 %'), C('TFH-1', 'FR-1', 'damper drifted open: efficiency 80.4 %'),
];
