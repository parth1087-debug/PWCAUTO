/* Conductors and cables ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, T, C } from './_h.js';
export const RELATIONS = [
  // rod mill
  F('MF-01', 'HF-01', 'molten aluminium'), F('HF-01', 'CW-01', 'metal to the casting wheel'), F('CW-01', 'RM-01', 'cast bar'), F('RM-01', 'CL-01', 'hot rod'), I('RDV-01', 'CL-01', 'rod surface defects'),
  // conductor division
  F('CL-01', 'RBD-01', '9.5 mm rod'), F('CL-01', 'RBD-02', '9.5 mm rod'), F('RBD-01', 'ST-01', 'EC grade wire'), F('RBD-02', 'AF-01', 'alloy wire for ageing'), F('AF-01', 'ST-02', 'aged AAAC wire'), F('RBD-01', 'ST-03', 'wire for HTLS'),
  F('ST-01', 'DW-01', 'ACSR Moose'), F('ST-02', 'DW-01', 'AAAC'), F('ST-03', 'DW-01', 'HTLS'), T('CTL-01', 'ST-01', 'breaking load, resistance, lay ratio'), T('CTL-01', 'ST-02', 'breaking load, resistance'), I('STV-01', 'ST-01', 'wire breaks and lay'), I('DWV-01', 'DW-01', 'drum winding'),
  // cable division
  F('CRB-01', 'MWD-01', 'annealed copper wire'), F('CRB-01', 'MWD-02', 'annealed copper wire'), F('MWD-01', 'BN-01', 'fine wires'), F('MWD-02', 'CS-01', 'wires for compacted conductor'), F('BN-01', 'EX-01', 'bunched conductor'), F('CS-01', 'EX-02', 'round and sector conductor'), F('CS-01', 'EX-03', 'round and sector conductor'), F('CS-01', 'CCV-EXT', 'MV conductor'),
  F('CCV-EXT', 'CCV-TUBE', 'triple-extruded core'), F('CCV-TUBE', 'CCV-COOL', 'cured core'), F('EX-01', 'LU-01', 'insulated cores'), F('EX-02', 'LU-01', 'insulated cores'), F('EX-03', 'LU-01', 'insulated cores'), F('CCV-COOL', 'LU-01', 'MV cores'),
  F('LU-01', 'SH-01', 'laid-up cores'), F('SH-01', 'AR-01', 'inner sheathed cable'), F('AR-01', 'SH-02', 'armoured cable'), F('SH-02', 'HV-01', 'finished cable'), F('HV-01', 'PK-01', 'tested drums'), F('PK-01', 'YD-01', 'packed drums'), F('DW-01', 'YD-01', 'conductor drums'),
  I('CSV-01', 'SH-02', 'sheath surface and print'), I('STV-01', 'AR-01', 'armour wire breaks'), T('LAB-01', 'CCV-COOL', 'hot set and PD'), T('LAB-01', 'EX-02', 'hot set and spark faults'), T('HV-01', 'SH-02', 'HV and partial discharge'), I('SFV-01', 'MF-01', 'furnace area safety'), I('SFV-01', 'YD-01', 'yard safety'), I('DWV-01', 'YD-01', 'drum yard'),
  // utilities
  S('N2-01', 'CCV-TUBE', 'dry nitrogen curing'), S('CHL-01', 'CCV-COOL', 'cooling water'), S('CHL-01', 'MWD-01', 'emulsion cooling'), S('CHL-01', 'MWD-02', 'emulsion cooling'), S('CHL-01', 'RM-01', 'roll cooling'), S('CHL-01', 'EX-02', 'water trough'), S('CHL-01', 'SH-02', 'water trough'),
  S('CMP-01', 'ST-01', 'brake and bobbin air'), S('CMP-01', 'AR-01', 'brake air'), S('CMP-01', 'CRB-01', 'blow-off air'),
  ...['MF-01', 'HF-01', 'RM-01', 'RBD-01', 'RBD-02', 'ST-01', 'ST-02', 'ST-03', 'CRB-01', 'MWD-01', 'MWD-02', 'EX-01', 'EX-02', 'EX-03', 'CCV-EXT', 'CCV-TUBE', 'SH-01', 'SH-02', 'CMP-01', 'CHL-01', 'N2-01'].map(x => P('TR-01', x, '')),
  // causes from the open RCAs
  C('SH-02', 'CSV-01', 'diameter loop in manual: give-away 9.6 %'), C('EX-02', 'HV-01', 'wet XLPE and a choked screen: spark faults 8.6 per 100 km'), C('CHL-01', 'MWD-01', 'weak and hot emulsion: wire breaks 3.9 per tonne'),
  C('CCV-TUBE', 'LAB-01', 'zone 3 at 351 °C: hot-set risk on 3 drums of 33 kV cable'), C('RM-01', 'CL-01', 'stand 7 gearbox vibration: cobble risk'),
];
