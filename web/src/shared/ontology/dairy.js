/* Smart Dairy (milk and milk products) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, I, C } from './_h.js';
const past = ['PAST-1', 'PAST-2', 'PAST-3'];
export const RELATIONS = [
  F('RT-07', 'RMRD-01', 'chilled milk'), F('RT-14', 'RMRD-01', 'chilled milk'), F('RT-22', 'RMRD-01', 'chilled milk'), F('RMRD-01', 'RMS-01', 'raw milk'), F('RMRD-01', 'RMS-02', 'raw milk'),
  ...past.map(p => F('RMS-01', p, 'raw milk')), ...past.map(p => F('RMS-02', p, 'raw milk')), F('PAST-1', 'SEP-1', 'warm milk'), F('PAST-2', 'SEP-2', 'warm milk'), F('PAST-3', 'HOM-1', 'standardised milk'),
  F('HOM-1', 'PKG-1', 'pasteurised milk'), F('HOM-1', 'PKG-2', 'pasteurised milk'), F('SEP-1', 'BUT-1', 'cream'), F('BUT-1', 'GHE-1', 'butter'), F('SEP-2', 'FFE-1', 'skim milk'), F('FFE-1', 'SPD-1', 'concentrate'),
  F('RMS-02', 'UHT-1', 'raw milk'), F('PAST-3', 'CHZ-1', 'cheese milk'), F('PAST-1', 'CRD-1', 'curd milk'),
  S('CIP-1', 'RMRD-01', 'cleaning'), S('CIP-1', 'RMS-01', 'cleaning'), S('CIP-1', 'RMS-02', 'cleaning'), ...past.map(p => S('CIP-2', p, 'cleaning')), S('CIP-2', 'SEP-1', 'cleaning'), S('CIP-2', 'SEP-2', 'cleaning'),
  S('CIP-3', 'PKG-1', 'cleaning'), S('CIP-3', 'PKG-2', 'cleaning'), S('CIP-3', 'CRD-1', 'cleaning'),
  S('NH3-1', 'IBT-1', 'refrigeration'), S('NH3-2', 'IBT-1', 'refrigeration'), S('NH3-2', 'CS-2', 'refrigeration'), S('NH3-1', 'CS-1', 'refrigeration'), S('NH3-3', 'CS-2', 'refrigeration'),
  ...past.map(p => S('IBT-1', p, 'chilled water')), ...past.map(p => S('BLR-1', p, 'steam for hot water')), S('BLR-1', 'FFE-1', 'steam'), S('BLR-1', 'GHE-1', 'steam'),
  F('PKG-1', 'CS-1', 'pouch crates'), F('PKG-2', 'CS-1', 'pouch crates'), F('CS-1', 'DSP-1', 'crates'), F('CS-2', 'DSP-1', 'curd and butter'), I('CIP-3', 'PKG-1', 'final rinse check'),
  C('CIP-3', 'PKG-1', 'final rinse 71 °C: shelf-life complaints'), C('NH3-2', 'CS-2', 'fouled condenser: cold room 7.4 °C'), C('FFE-1', 'SPD-1', 'thin concentrate: powder moisture 4.3 %'), C('RT-14', 'RMRD-01', 'warm BMCs: sour loads rejected'),
];
