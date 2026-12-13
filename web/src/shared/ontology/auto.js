/* Auto components (Hosur) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, T, C } from './_h.js';
export const RELATIONS = [
  // material flow: blanks to sprockets, chain parts to assembly
  F('PR-01', 'HB-01', 'fine-blanked sprocket blanks'), F('PR-01', 'HB-02', 'fine-blanked sprocket blanks'), F('PR-01', 'HB-03', 'fine-blanked sprocket blanks'), F('PR-01', 'HB-04', 'fine-blanked sprocket blanks'),
  F('PR-02', 'MBF-01', 'chain link plates'), F('HB-01', 'IH-01', 'hobbed sprockets'), F('HB-02', 'IH-01', 'hobbed sprockets'), F('HB-03', 'IH-02', 'hobbed sprockets'), F('HB-04', 'IH-02', 'hobbed sprockets'),
  F('IH-01', 'VI-01', 'hardened sprockets'), F('IH-02', 'VI-01', 'hardened sprockets'),
  F('MBF-01', 'CA-01', 'through-hardened plates and rollers'), F('MBF-01', 'CA-02', 'through-hardened plates and rollers'), F('SQF-01', 'CA-01', 'case-carburised pins and bushes'), F('SQF-01', 'CA-02', 'case-carburised pins and bushes'),
  F('CA-01', 'VI-02', 'assembled chain'), F('CA-02', 'VI-02', 'assembled chain'), F('VI-02', 'KIT-01', 'passed chain to kit packing'), F('VI-01', 'KIT-01', 'passed sprockets to kit packing'),
  // inspection and lab
  I('VI-01', 'IH-02', 'tooth cracks and profile'), I('VI-02', 'CA-01', 'missing pins and link defects'), I('CG-01', 'CA-01', 'chain wear and pitch'), I('CG-01', 'CA-02', 'chain wear and pitch'), I('SCAM-01', 'PR-01', 'press guarding and zone entry'), I('KIT-01', 'VI-02', 'kit content against the BOM'),
  T('HL-01', 'SQF-01', 'pin case depth and hardness'), T('HL-01', 'IH-01', 'sprocket surface hardness'), T('HL-01', 'IH-02', 'sprocket surface hardness'), T('HL-01', 'MBF-01', 'plate core hardness'),
  // compressed air
  S('AC-01', 'PR-01', 'clutch and die cushion air'), S('AC-02', 'PR-02', 'clutch air'), S('AC-01', 'CA-01', 'pressing and riveting air'), S('AC-02', 'CA-02', 'pressing and riveting air'), S('AC-01', 'SQF-01', 'door and handler air'),
  // power
  P('TR-01', 'PR-01', ''), P('TR-01', 'PR-02', ''), P('TR-01', 'HB-01', ''), P('TR-01', 'HB-02', ''), P('TR-01', 'HB-03', ''), P('TR-01', 'HB-04', ''), P('TR-01', 'IH-01', 'induction power supply'), P('TR-01', 'IH-02', 'induction power supply'),
  P('TR-01', 'SQF-01', 'heaters and fans'), P('TR-01', 'MBF-01', 'heaters and belt drive'), P('TR-01', 'AC-01', ''), P('TR-01', 'AC-02', ''),
  // causes from the open RCAs
  C('IH-02', 'VI-01', 'low quench flow: tooth crack rejects 3.2× up'), C('HB-04', 'IH-02', 'spindle bearing defect: profile error on hobbed teeth'), C('SQF-01', 'HL-01', 'carburising potential drift: pin case depth near the 0.50 mm minimum'), C('AC-02', 'CA-02', 'compressor trip risk would stop riveting on line B'),
];
