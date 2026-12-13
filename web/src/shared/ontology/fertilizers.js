/* Smart Fertilizers ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, P, I, C } from './_h.js';
export const RELATIONS = [
  F('GRID-01', 'REF-01', 'natural gas feed and fuel'), F('REF-01', 'SEC-01', 'reformed gas'), F('SEC-01', 'CO2R-01', 'shifted gas'), F('CO2R-01', 'SGC-01', 'syngas'), F('SGC-01', 'NH3-01', 'compressed syngas'), F('NH3-01', 'TK-01', 'liquid ammonia'),
  F('CO2R-01', 'CO2C-01', 'CO₂'), F('CO2C-01', 'UR-01', 'HP CO₂'), F('TK-01', 'UR-01', 'ammonia'), F('UR-01', 'PRL-01', 'urea melt'), F('PRL-01', 'BAG-01', 'urea prills'), F('PRL-01', 'BAG-02', 'urea prills'),
  F('TK-01', 'GRN-01', 'ammonia for neutralisation'), F('GRN-01', 'DRY-01', 'wet granules'), F('DRY-01', 'GRN-01', 'oversize and fines recycle'), F('DRY-01', 'BAG-03', 'NPK'), F('DRY-01', 'BAG-04', 'NPK'),
  ...['SGC-01', 'CO2C-01', 'PRL-01', 'GRN-01', 'DRY-01', 'BAG-01', 'BAG-02', 'BAG-03', 'BAG-04'].map(x => P('GRID-01', x, '')), I('PRL-01', 'UR-01', 'prill size and dust'),
  C('DRY-01', 'GRN-01', 'oversize 10 %: recycle loop overloaded, on-size 84 %'), C('SGC-01', 'NH3-01', 'HP case vibration rising: trip would stop ammonia synthesis'), C('REF-01', 'SEC-01', 'hot band in row 4: firing cut limits gas to the secondary'),
  C('PRL-01', 'BAG-01', 'scrubber losing efficiency: dust 48 mg/Nm³'),
];
