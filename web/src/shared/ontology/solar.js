/* Solar portfolio ontology (Bhadla, Pavagada, Kurnool): how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { P, D, I, C } from './_h.js';
export const RELATIONS = [
  // Bhadla: inverters to IDT to pooling transformer
  P('BH-INV-01', 'BH-IDT-03', 'LV AC, ICR-03'), P('BH-INV-02', 'BH-IDT-03', 'LV AC, ICR-03'), P('BH-INV-03', 'BH-IDT-03', 'LV AC, ICR-03'), P('BH-IDT-03', 'BH-PTR-01', '33 kV collector feeder'), P('BH-INV-04', 'BH-PTR-01', '33 kV collector feeder, Block B'),
  D('BH-TRK-07', 'BH-INV-04', 'tracker row angle sets the DC input of Block B'), I('BH-WMS-01', 'BH-INV-01', 'irradiance for expected yield and PR'), I('BH-WMS-01', 'BH-INV-04', 'irradiance for expected yield and PR'), I('BH-SMS-01', 'BH-INV-02', 'soiling ratio for the cleaning plan'),
  // Pavagada
  P('PV-INV-01', 'PV-PTR-01', '33 kV collector feeder, Block A'), P('PV-INV-02', 'PV-PTR-01', '33 kV collector feeder, Block A'), P('PV-INV-05', 'PV-IDT-02', 'LV AC, Block B'), P('PV-INV-06', 'PV-IDT-02', 'LV AC, Block B'), P('PV-IDT-02', 'PV-PTR-01', '33 kV collector feeder'),
  I('PV-WMS-01', 'PV-INV-01', 'irradiance for expected yield and PR'), I('PV-WMS-01', 'PV-INV-05', 'irradiance for expected yield and PR'), I('PV-SMS-01', 'PV-INV-05', 'soiling ratio Block B'), I('PV-SMS-01', 'PV-INV-06', 'soiling ratio Block B'),
  // Kurnool
  P('KN-INV-01', 'KN-PTR-01', '33 kV collector feeder, Block A'), P('KN-INV-02', 'KN-PTR-01', '33 kV collector feeder, Block A'), P('KN-INV-03', 'KN-IDT-02', 'LV AC, ICR-02'), P('KN-IDT-02', 'KN-PTR-01', '33 kV collector feeder'),
  D('KN-TRK-11', 'KN-INV-01', 'tracker row angle sets the DC input'), D('KN-TRK-12', 'KN-INV-02', 'tracker row angle sets the DC input'),
  I('KN-WMS-01', 'KN-INV-01', 'irradiance for expected yield and PR'), I('KN-WMS-01', 'KN-INV-03', 'irradiance for expected yield and PR'), I('KN-SMS-01', 'KN-WMS-01', 'reference cell checks the pyranometer'),
  // causes from the open RCAs
  C('BH-INV-03', 'BH-IDT-03', 'IGBT derating at 90 °C cuts ICR-03 output'), C('PV-SMS-01', 'PV-INV-05', 'soiling ratio 0.93: string current down 6 %'), C('KN-TRK-12', 'KN-INV-02', 'tracker stuck at stow: 38° tracking error, yield loss'),
  C('BH-PTR-01', 'BH-INV-01', 'transformer oil 91 °C: curtailment risk for the whole Bhadla block'), C('KN-SMS-01', 'KN-WMS-01', 'pyranometer 4.2 % high: PR under-reported'),
];
