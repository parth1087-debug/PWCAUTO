/* Digital logbook (forge shop) ontology: how assets and registers relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, T, I, C } from './_h.js';
export const RELATIONS = [
  F('BS-01', 'IH-01', 'cut billets, press line 1'), F('BS-01', 'IH-02', 'cut billets, press line 2'), F('IH-01', 'FP-01', 'hot billets'), F('IH-02', 'FP-02', 'hot billets'), F('FP-01', 'TP-01', 'forgings with flash'), F('FP-02', 'TP-02', 'crankshafts with flash'),
  F('TP-01', 'HF-01', 'trimmed forgings'), F('TP-02', 'HF-01', 'trimmed forgings'), F('HF-01', 'QT-01', 'austenitised parts'), F('QT-01', 'TF-01', 'quenched parts'), F('TF-01', 'SB-01', 'tempered parts'), F('SB-01', 'MPI-01', 'blasted parts'),
  F('MPI-01', 'CNC-01', 'crack-free forgings'), F('MPI-01', 'CNC-02', 'crack-free forgings'), F('MPI-01', 'VMC-01', 'crack-free forgings'),
  S('CT-01', 'FP-01', 'hydraulic oil cooling'), S('CT-01', 'FP-02', 'hydraulic oil cooling'), S('CT-01', 'IH-01', 'coil cooling'), S('CT-01', 'IH-02', 'coil cooling'), S('CT-01', 'QT-01', 'quench oil cooler'),
  S('AC-01', 'TP-01', 'clutch air'), S('AC-01', 'TP-02', 'clutch air'), S('AC-01', 'SB-01', 'blast air'),
  ...['IH-01', 'IH-02', 'FP-01', 'FP-02', 'HF-01', 'TF-01', 'AC-01', 'CNC-01', 'CNC-02', 'VMC-01'].map(x => P('EM-01', x, '')),
  T('SPM-01', 'BS-01', 'billet chemistry per heat'), T('HBT-01', 'TF-01', 'hardness per heat-treatment lot'), T('CMM-01', 'CNC-01', 'machined dimensions'), T('CMM-01', 'VMC-01', 'machined dimensions'),
  // registers record what happens at the assets
  I('REG-LOG', 'FP-02', 'hourly logsheet'), I('REG-LOG', 'CNC-01', 'hourly logsheet'), I('REG-PM', 'QT-01', 'PM checklist'), I('REG-LAB', 'HBT-01', 'test records'), I('REG-BD', 'TP-01', 'breakdown and RCA'), I('REG-PROD', 'FP-01', 'production entries'), I('REG-SHO', 'FP-02', 'shift handover'),
  C('CT-01', 'FP-02', 'cooling short of demand: hydraulic oil 67 °C'), C('QT-01', 'HBT-01', 'quench oil 84 °C: lot L-4417 hardness 263 HBW'), C('AC-01', 'TP-01', 'clutch slip: 4th breakdown in 30 days'),
];
