/* Smart CMMS ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, B, K, C } from './_h.js';
export const RELATIONS = [
  // power
  P('HT-01', 'TR-01', '11 kV VCB'), P('HT-01', 'TR-02', '11 kV VCB'), P('TR-01', 'PCC-01', 'section 1'), P('TR-02', 'PCC-01', 'section 2'), P('PCC-01', 'MCC-01', ''), P('PCC-01', 'MCC-02', ''), P('PCC-01', 'UPS-01', ''), K('APFC-01', 'PCC-01', 'reactive power'),
  B('DG-01', 'HT-01', 'grid outage'),
  ...['EXT-01', 'EXT-02', 'IMM-01', 'IMM-02', 'CNV-01', 'CRN-01', 'CNC-01'].map(x => P('MCC-01', x, '')), ...['AC-01', 'AC-02', 'CTF-01', 'CWP-01', 'CWP-02', 'CH-01', 'IDF-01', 'FDF-01', 'TFH-01'].map(x => P('MCC-02', x, '')),
  // process and utilities
  F('EXT-01', 'CNV-01', 'granules'), F('EXT-02', 'CNV-01', 'granules'), F('CNV-01', 'IMM-01', 'granules from the silos'), F('CNV-01', 'IMM-02', 'granules from the silos'), S('LUB-01', 'EXT-01', 'grease'), S('LUB-01', 'CNV-01', 'grease to pulleys and idlers'),
  S('TFH-01', 'EXT-01', 'thermic fluid'), S('TFH-01', 'EXT-02', 'thermic fluid'), S('IDF-01', 'TFH-01', 'flue gas draft'), S('FDF-01', 'TFH-01', 'combustion air'),
  S('CH-01', 'IMM-01', 'mould water'), S('CH-01', 'IMM-02', 'mould water'), S('CWP-01', 'EXT-01', 'barrel cooling'), S('CWP-02', 'CH-01', 'condenser water'), S('CTF-01', 'CWP-01', 'cooled tower water'), S('CTF-01', 'CWP-02', 'cooled tower water'),
  S('AC-01', 'IMM-01', 'ejector air'), S('AC-02', 'IMM-02', 'ejector air'), S('AC-01', 'EXT-01', 'cutter air'), S('UPS-01', 'HT-01', 'protection and SCADA supply'),
  // vision
  I('VIS-01', 'PCC-01', 'thermal image of joints'), I('VIS-01', 'MCC-01', 'thermal image'), I('VIS-02', 'CNV-01', 'belt tracking'), I('VIS-02', 'CWP-01', 'pump leaks'), I('VIS-03', 'AC-02', 'gauge reading'), I('VIS-04', 'IMM-01', 'LOTO and guarding'),
  C('IDF-01', 'TFH-01', 'fan vibration 7.4 mm/s: heater trip risk'), C('PCC-01', 'MCC-01', 'hot Y-phase joint: trip risk for compounding and moulding'), C('LUB-01', 'CNV-01', 'blocked grease line: tail pulley bearing and belt mistracking'),
  C('HT-01', 'TR-01', 'partial discharge 420 pC on panel 3'), C('EXT-01', 'CNV-01', 'gearbox water 520 ppm: bearing risk, output loss'),
];
