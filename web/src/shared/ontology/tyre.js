/* Tyres (Oragadam, Sanand, Chakan) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, T, B, C } from './_h.js';
export const RELATIONS = [
  // Oragadam: compound to finished tyre
  F('MX-02', 'MX-01', 'master batch'), F('MX-01', 'EX-01', 'final batch compound for tread'), F('MX-01', 'CAL-01', 'skim compound'), F('EX-01', 'TBM-07', 'tread and sidewall'), F('CAL-01', 'TBM-07', 'steel cord ply'),
  F('TBM-07', 'CP-114', 'green tyres'), F('TBM-07', 'CP-115', 'green tyres'), F('CP-114', 'UF-03', 'cured tyres'), F('CP-115', 'UF-03', 'cured tyres'), F('UF-03', 'VIS-SW-01', 'tested tyres'),
  I('VIS-GT-01', 'TBM-07', 'green tyre splices and bead position'), T('UF-03', 'CP-114', 'radial force, balance'), I('VIS-SW-01', 'CP-115', 'sidewall defects and DOT code'),
  // Oragadam utilities
  S('BLR-01', 'CP-114', 'curing steam'), S('BLR-01', 'CP-115', 'curing steam'), S('N2-02', 'CP-114', 'bladder nitrogen'), S('N2-02', 'CP-115', 'bladder nitrogen'),
  S('AC-01', 'TBM-07', 'drum and transfer ring air'), S('AC-01', 'N2-02', 'feed air for PSA'), S('CH-01', 'MX-01', 'rotor and chamber cooling'), S('CH-01', 'MX-02', 'rotor and chamber cooling'), S('CH-01', 'EX-01', 'barrel cooling'), S('CT-01', 'CH-01', 'condenser water'), S('CT-01', 'CAL-01', 'roll cooling'),
  P('INC-01', 'TR-01', '110 kV grid'), P('PV-01', 'TR-01', 'rooftop solar on the LT bus'), B('DG-01', 'INC-01', 'grid outage'),
  P('TR-01', 'MX-01', ''), P('TR-01', 'MX-02', ''), P('TR-01', 'EX-01', ''), P('TR-01', 'CAL-01', ''), P('TR-01', 'TBM-07', ''), P('TR-01', 'AC-01', ''), P('TR-01', 'CH-01', ''), P('TR-01', 'UF-03', ''),
  // Sanand and Chakan
  F('MX-03', 'CAL-02', 'TBR skim compound'), I('XR-02', 'CAL-02', 'belt cord spacing in the cured TBR tyre'), P('TR-03', 'MX-03', ''), P('TR-03', 'CAL-02', ''), P('TR-03', 'XR-02', ''),
  S('AC-02', 'TBM-17', 'drum air'), S('BLR-02', 'TBM-17', 'process steam to the Chakan curing presses'),
  // causes from the open RCAs
  C('CP-114', 'BLR-01', 'bladder leak: steam per cure 18 % over the average'), C('MX-01', 'EX-01', 'dump 124 °C: Mooney rising, tread extrusion swell'), C('BLR-01', 'CP-115', 'efficiency 78.4 %: higher fuel per cure'),
  C('CAL-02', 'XR-02', 'cord spacing variation: rejects 4.2 % against 0.8 %'), C('TBM-07', 'UF-03', 'splice and ply placement: radial force rejects 3.1 %'),
];
