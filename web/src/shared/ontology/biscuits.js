/* Biscuits ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
export const RELATIONS = [
  F('SIL-01', 'MIX-01', 'maida'), F('SIL-01', 'MIX-02', 'maida'), F('SIL-02', 'MIX-03', 'atta blend'), I('SIV-01', 'SIL-01', 'foreign matter after the sifter'), I('SIV-01', 'SIL-02', 'foreign matter after the sifter'),
  // line 1
  F('MIX-01', 'MLD-L1', 'glucose dough'), F('MLD-L1', 'OVN-L1', 'moulded pieces'), F('OVN-L1', 'VIS-L1', 'baked biscuits'), F('VIS-L1', 'COOL-L1', ''), F('COOL-L1', 'PK-L1', 'cooled biscuits'), F('PK-L1', 'CW-L1', 'packs'), F('CW-L1', 'CP-L1', 'checked packs'),
  // line 2
  F('MIX-02', 'SHT-L2', 'cream line dough'), F('SHT-L2', 'OVN-L2', 'cut shells'), F('OVN-L2', 'VIS-L2', 'baked shells'), F('VIS-L2', 'SW-L2', 'shells'), F('CRM-01', 'SW-L2', 'cream'), F('SW-L2', 'PK-L2', 'sandwiches'), F('PK-L2', 'CW-L2', 'packs'), F('CW-L2', 'XR-L2', 'packs'), F('XR-L2', 'CP-L2', 'cleared packs'),
  // line 3
  F('MIX-03', 'SHT-L3', 'laminated cracker dough'), F('SHT-L3', 'OVN-L3', 'cut crackers'), F('OVN-L3', 'VIS-L3', 'baked crackers'), F('VIS-L3', 'PK-L3', ''), F('PK-L3', 'CP-L3', 'packs'),
  I('VIS-L1', 'OVN-L1', 'colour, size and moisture (NIR)'), I('VIS-L2', 'OVN-L2', 'colour, size and moisture (NIR)'), I('VIS-L3', 'OVN-L3', 'colour, size and moisture (NIR)'), I('OCR-01', 'CP-L1', 'date code, label and count'), I('OCR-01', 'CP-L2', 'date code, label and count'), I('HYG-01', 'PK-L2', 'hygiene and PPE in the packing hall'),
  // utilities
  S('CH-01', 'MIX-01', 'dough jacket water'), S('CH-01', 'MIX-02', 'dough jacket water'), S('CH-01', 'MIX-03', 'dough jacket water'), S('CH-01', 'CRM-01', 'cream room cooling'), S('CH-01', 'COOL-L1', 'cooling tunnel air'),
  S('AC-01', 'PK-L1', 'packer air'), S('AC-01', 'PK-L2', 'packer air'), S('AC-02', 'PK-L3', 'packer air'), S('AC-02', 'CW-L1', 'reject air'), S('AC-02', 'CW-L2', 'reject air'),
  ...['MIX-01', 'MIX-02', 'MIX-03', 'OVN-L1', 'OVN-L2', 'OVN-L3', 'PK-L1', 'PK-L2', 'PK-L3', 'CH-01', 'AC-01', 'AC-02'].map(x => P('MDB-01', x, '')),
  C('OVN-L2', 'VIS-L2', 'zone 2 at 228 °C: pale, high-moisture shells'), C('CH-01', 'MIX-02', 'jacket water short: dough 32.6 °C'), C('MIX-02', 'PK-L2', 'warm dough: shell breakage and packer rejects 2.6 %'), C('CW-L1', 'PK-L1', 'pack weight 80.1 g on 75 g: give-away'),
];
