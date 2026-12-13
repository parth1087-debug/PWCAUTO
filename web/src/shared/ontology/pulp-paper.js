/* Smart Pulp & Paper ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, C } from './_h.js';
export const RELATIONS = [
  F('CHIP-01', 'DIG-01', 'screened chips'), F('DIG-01', 'BL-01', 'brown stock'), F('BL-01', 'SP-01', 'bleached pulp'), F('SP-01', 'PM-3', 'stock'), F('PM-3', 'PM3-DRY', 'wet web'), F('PM3-DRY', 'WND-01', 'reel'),
  F('DIG-01', 'EV-01', 'weak black liquor'), F('EV-01', 'RB-01', 'heavy black liquor'), F('RB-01', 'CA-01', 'green liquor'), F('CA-01', 'DIG-01', 'white liquor'), F('CA-01', 'LK-01', 'lime mud'), F('LK-01', 'CA-01', 'burnt lime'),
  S('RB-01', 'TG-01', 'HP steam'), S('TG-01', 'PM3-DRY', 'LP steam to the dryers'), S('TG-01', 'EV-01', 'LP steam'), S('TG-01', 'DIG-01', 'MP steam'),
  F('EV-01', 'ETP-01', 'condensate'), F('PM-3', 'ETP-01', 'white water'), F('BL-01', 'ETP-01', 'bleach filtrate'),
  ...['CHIP-01', 'SP-01', 'PM-3', 'WND-01', 'LK-01', 'ETP-01'].map(x => P('TG-01', x, 'cogenerated power')),
  C('PM3-DRY', 'PM-3', 'front-edge breaks in dryer group 2'), C('SP-01', 'PM-3', 'CD moisture variation 1.15 %: wet streak'), C('RB-01', 'TG-01', 'generating bank plugging: less steam'), C('LK-01', 'CA-01', 'mud ring: residual CaCO₃ 3.1 %'), C('EV-01', 'ETP-01', 'foul condensate to drain: COD 238 mg/l'),
];
