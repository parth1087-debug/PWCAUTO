/* Specialty chemicals (Block B) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, T, C } from './_h.js';
export const RELATIONS = [
  F('DV-201', 'R-201', 'CAC dosing'), F('DV-202', 'R-202', 'CAC dosing'), F('R-201', 'R-203', 'reaction mass to wash'), F('R-202', 'R-203', 'reaction mass to wash'),
  F('R-203', 'DC-201', 'toluene vapour'), F('DC-201', 'R-201', 'recovered toluene'), F('DC-201', 'R-202', 'recovered toluene'), S('VP-201', 'DC-201', 'vacuum'), S('VP-201', 'RVD-201', 'vacuum'), S('VP-201', 'RVD-202', 'vacuum'),
  F('R-203', 'CR-201', 'concentrated product solution'), F('CR-201', 'CF-201', 'slurry'), F('CF-201', 'RVD-201', 'wet cake'), F('CF-201', 'RVD-202', 'wet cake'),
  S('CHB-01', 'R-201', 'brine to the jacket'), S('CHB-01', 'R-202', 'brine to the jacket'), S('CHB-01', 'CR-201', 'brine for cooling crystallisation'), S('CHB-01', 'DC-201', 'brine to the vent condenser'), S('CT-01', 'CHB-01', 'condenser water'), S('CT-01', 'DC-201', 'cooling water to the condenser'),
  S('BLR-01', 'R-203', 'steam to the jacket'), S('BLR-01', 'RVD-201', 'hot water and steam'), S('BLR-01', 'RVD-202', 'hot water and steam'),
  S('N2-01', 'R-201', 'nitrogen blanket'), S('N2-01', 'R-202', 'nitrogen blanket'), S('N2-01', 'CF-201', 'nitrogen inerting'), S('N2-01', 'DV-201', 'nitrogen pad'), S('N2-01', 'DV-202', 'nitrogen pad'),
  P('MDB-01', 'CHB-01', ''), P('MDB-01', 'CT-01', ''), P('MDB-01', 'VP-201', ''), P('MDB-01', 'N2-01', ''), P('MDB-01', 'CF-201', ''), P('MDB-01', 'RVD-201', ''), P('MDB-01', 'RVD-202', ''),
  T('QC-01', 'R-201', 'in-process conversion'), T('QC-01', 'RVD-201', 'LOD and purity before release'), T('QC-01', 'RVD-202', 'LOD and purity before release'),
  C('CHB-01', 'R-201', 'brine −6.4 °C: slower heat removal, dosing off the golden profile'), C('CHB-01', 'CR-201', 'warm brine limits controlled cooling'), C('CR-201', 'CF-201', 'cooling 21 °C/h: fines and slow filtration'),
  C('CF-201', 'RVD-201', 'wet cake with fines: LOD 0.82 % and QA hold'), C('VP-201', 'DC-201', 'weak vacuum: top pressure 184 mbar, distillation 1.9 h behind'),
];
