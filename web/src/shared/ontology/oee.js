/* Smart OEE ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
export const RELATIONS = [
  F('CNC-01', 'CNC-02', 'housing after op 10'), F('CNC-02', 'CNC-03', 'housing after op 20'), F('CNC-04', 'CNC-05', 'shafts'), F('CNC-06', 'CNC-03', 'covers to housing assembly'),
  F('RIN-01', 'FIL-01', 'rinsed bottles'), F('FIL-01', 'CAP-01', 'filled bottles'), F('CAP-01', 'LAB-01', 'capped bottles'), F('LAB-01', 'CPK-01', 'labelled bottles'), F('IMM-01', 'CAP-01', 'closures'), F('IMM-02', 'CAP-01', 'closures'),
  F('PK-01', 'CTN-01', 'flow-wrapped packs'), F('CTN-01', 'CWG-01', 'cartons'), F('CWG-01', 'PAL-01', 'checked cartons'),
  I('VIS-01', 'CAP-01', 'fill level and cap'), I('VIS-02', 'LAB-01', 'label and code'), I('VIS-03', 'IMM-02', 'short shots and flash'), I('VIS-03', 'IMM-03', 'housing defects'), I('VIS-04', 'PK-01', 'seal and print'),
  S('CH-01', 'IMM-01', 'mould water'), S('CH-01', 'IMM-02', 'mould water'), S('CH-01', 'IMM-03', 'mould water'), S('CH-01', 'IMM-04', 'mould water'), S('CH-01', 'EXL-01', 'vacuum tank water'), S('CH-01', 'EXL-02', 'vacuum tank water'),
  S('AC-01', 'FIL-01', 'valve air'), S('AC-01', 'CAP-01', ''), S('AC-01', 'PK-01', ''), S('AC-01', 'PAL-01', 'gripper vacuum'), S('AC-01', 'IMM-02', 'ejector air'),
  ...['CNC-01', 'CNC-02', 'CNC-03', 'CNC-04', 'CNC-05', 'CNC-06', 'IMM-01', 'IMM-02', 'IMM-03', 'IMM-04', 'EXL-01', 'EXL-02', 'FIL-01', 'PK-01', 'AC-01', 'CH-01'].map(x => P('MDB-01', x, '')),
  C('CNC-03', 'CNC-02', 'bore op 166 s against 142 s: housings queue at op 30'), C('FIL-01', 'CAP-01', 'infeed jams: 19 minor stops an hour'), C('CH-01', 'IMM-02', 'warm mould water on cavities 17–24: short shots'),
  C('EXL-01', 'VIS-03', 'pipe weight 3.8 % over nominal: HDPE give-away'), C('PK-01', 'VIS-04', 'jaw 154 °C: leaking packs'),
];
