/* Smart Reliability (predictive maintenance) ontology: how rotating assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, D, B, C } from './_h.js';
export const RELATIONS = [
  // boiler house
  F('CR-01', 'BC-01', 'crushed coal'), F('BC-01', 'BC-02', 'transfer'), F('BC-02', 'BC-03', 'transfer to the bunkers'), F('HM-01', 'BC-04', 'milled material'), F('BC-04', 'BE-01', ''), F('BE-01', 'SC-01', ''), F('SC-01', 'BC-05', 'to the process silos'),
  S('FD-01', 'ID-01', 'combustion air through the boiler'), S('FD-01', 'ID-02', 'combustion air through the boiler'), S('PA-01', 'FD-01', 'coal transport air to the burners'), B('BFP-03', 'BFP-01', 'standby feed pump'), B('BFP-03', 'BFP-02', 'standby feed pump'),
  // cooling and air
  S('CWP-01', 'CH-01', 'condenser water'), S('CWP-02', 'CH-02', 'condenser water'), S('CWP-03', 'EX-01', 'process cooling water'), B('CWP-04', 'CWP-03', 'standby CW pump'),
  ...['CTF-01', 'CTF-02', 'CTF-03', 'CTF-04'].map(f => S(f, 'CWP-01', 'cooled tower water')), S('CH-01', 'CHWP-01', 'chilled water'), S('CH-02', 'CHWP-02', 'chilled water'), S('CHWP-01', 'MX-01', 'reactor jacket cooling'), S('CHWP-02', 'MX-02', 'reactor jacket cooling'),
  S('AC-01', 'MX-03', 'instrument air'), S('AC-02', 'EX-01', 'instrument air'), S('AC-03', 'BC-01', 'dust suppression air'), S('RWP-01', 'CTF-01', 'make-up water'), S('RWP-01', 'FHP-01', 'fire water tank fill'), P('PCC-01', 'FHP-01', 'fire pump feeder'), S('VP-01', 'MX-01', 'reactor vacuum'), S('VP-02', 'MX-02', 'reactor vacuum'),
  // process
  ...['BL-01', 'BL-02', 'BL-03', 'BL-04'].map(b => S(b, 'MX-03', 'process air')), F('MX-01', 'EX-01', 'polymer'), F('MX-02', 'EX-02', 'polymer'), D('EX-01', 'GB-EX1', 'main motor to gearbox'), D('EX-02', 'GB-EX2', 'main motor to gearbox'),
  S('AB-01', 'SP-01', 'aeration in the ETP basin'), S('AB-02', 'SP-01', 'aeration in the ETP basin'), F('SP-01', 'TP-01', 'clarified water'),
  ...['ID-01', 'ID-02', 'FD-01', 'PA-01', 'BFP-01', 'BFP-02', 'CWP-01', 'CWP-02', 'CWP-03', 'AC-01', 'AC-02', 'AC-03', 'CH-01', 'CH-02', 'EX-01', 'EX-02', 'BL-01', 'BL-02', 'BL-03', 'BL-04', 'CR-01', 'HM-01'].map(x => P('PCC-01', x, '')),
  C('ID-02', 'FD-01', 'ID fan 2 unbalance: draft limited, boiler load cap'), C('CWP-03', 'EX-01', 'misalignment: CW flow risk to extruder 1'), C('BC-02', 'BC-03', 'gearbox bearing defect: coal feed stop risk'),
  C('GB-EX1', 'EX-01', 'gear tooth wear: extruder 1 stop risk'), C('BFP-02', 'BFP-03', 'cavitation: standby pump would have to take over'), C('BL-04', 'MX-03', 'structural looseness on blower 4'),
];
