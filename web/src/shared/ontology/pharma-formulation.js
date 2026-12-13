/* Pharma formulation ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
export const RELATIONS = [
  // process flow: granules to packs
  F('RMG-01', 'FBD-01', 'wet granules'), F('FBD-01', 'BB-01', 'dried and sized granules'), F('BB-01', 'TP-01', 'lubricated blend'), F('BB-01', 'TP-02', 'lubricated blend'), F('BB-01', 'TP-03', 'lubricated blend'),
  F('TP-01', 'COT-01', 'core tablets'), F('TP-02', 'COT-01', 'core tablets'), F('TP-03', 'BL-02', 'uncoated tablets'), F('COT-01', 'BL-01', 'coated tablets'),
  F('BL-01', 'CT-01', 'blisters'), F('CT-01', 'SER-01', 'cartons'), F('SER-01', 'CP-01', 'serialised cartons'), F('BL-02', 'CT-02', 'blisters'), F('CT-02', 'SER-02', 'cartons'), F('SER-02', 'CP-01', 'serialised cartons'),
  I('VIS-01', 'BL-01', 'empty pockets, broken tablets, foreign colour'), I('VIS-02', 'BL-02', 'empty pockets, broken tablets, foreign colour'),
  // HVAC, water, air and power
  S('AHU-03', 'TP-01', 'compression suite air and DP'), S('AHU-03', 'TP-02', 'compression suite air and DP'), S('AHU-03', 'TP-03', 'compression suite air and DP'), S('AHU-05', 'COT-01', 'coating suite air'), S('AHU-07', 'BL-01', 'primary packing air'), S('AHU-07', 'BL-02', 'primary packing air'),
  S('PW-01', 'RMG-01', 'binder solution water'), S('PW-01', 'COT-01', 'coating suspension water'),
  S('ACP-01', 'FBD-01', 'filter shaking air'), S('ACP-01', 'COT-01', 'atomising air'), S('ACP-02', 'BL-01', 'forming and reject air'), S('ACP-02', 'BL-02', 'forming and reject air'), S('ACP-02', 'CT-01', 'carton erecting air'), S('ACP-02', 'CT-02', 'carton erecting air'),
  P('MDB-01', 'RMG-01', ''), P('MDB-01', 'FBD-01', ''), P('MDB-01', 'TP-01', ''), P('MDB-01', 'TP-02', ''), P('MDB-01', 'TP-03', ''), P('MDB-01', 'COT-01', ''), P('MDB-01', 'BL-01', ''), P('MDB-01', 'BL-02', ''),
  P('MDB-01', 'AHU-03', ''), P('MDB-01', 'AHU-05', ''), P('MDB-01', 'AHU-07', ''), P('MDB-01', 'ACP-01', ''), P('MDB-01', 'ACP-02', ''), P('MDB-01', 'PW-01', ''),
  // causes from the open RCAs
  C('AHU-03', 'TP-02', 'room DP 8.6 Pa: cross-contamination risk in the suite running TP-02'), C('FBD-01', 'TP-02', 'granule moisture spread feeds tablet weight RSD 2.4 %'), C('AHU-05', 'COT-01', 'inlet air conditions: exhaust 36.6 °C, sticking risk'),
  C('BL-01', 'VIS-01', 'low sealing temperature: leak test failures'), C('CT-02', 'SER-02', 'cartonator micro-stops: pack line 2 OEE down to 58 %'),
];
