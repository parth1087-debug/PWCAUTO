/* Smart Airport (terminal O&M) ontology: how systems and spaces relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, B, C } from './_h.js';
const ahus = ['AHU-D1', 'AHU-D2', 'AHU-D3', 'AHU-S1', 'AHU-G1', 'AHU-A1', 'AHU-A2'];
export const RELATIONS = [
  // chilled water plant
  S('CT-01', 'CH-01', 'condenser water'), S('CT-02', 'CH-02', 'condenser water'), S('CT-03', 'CH-03', 'condenser water'), S('CT-04', 'CH-04', 'condenser water'), B('CH-04', 'CH-02', 'standby chiller'),
  S('CH-01', 'CHWP-01', 'chilled water'), S('CH-02', 'CHWP-01', 'chilled water'), S('CH-03', 'CHWP-02', 'chilled water'), B('CHWP-03', 'CHWP-01', 'standby pump'),
  ...ahus.slice(0, 4).map(a => S('CHWP-01', a, 'secondary chilled water')), ...ahus.slice(4).map(a => S('CHWP-02', a, 'secondary chilled water')),
  // spaces served
  S('AHU-D1', 'IAQ-CK', 'conditioned air'), S('AHU-D2', 'IAQ-DP', 'conditioned air'), S('AHU-D3', 'IAQ-DP', 'conditioned air'), S('AHU-S1', 'IAQ-SH', 'conditioned air'), S('AHU-G1', 'IAQ-GT', 'conditioned air'), S('AHU-A1', 'IAQ-AR', 'conditioned air'), S('AHU-A2', 'IAQ-AR', 'conditioned air'),
  I('PAX-CK', 'IAQ-CK', 'passenger load drives cooling and fresh air'), I('PAX-SEC', 'IAQ-SH', 'queue load drives CO₂'), I('PAX-GT', 'IAQ-GT', 'passenger load'), I('BAG-01', 'BD-02', 'check-in collector belt'), I('BAG-02', 'BD-02', 'reclaim belt 2'), I('BAG-03', 'BD-02', 'reclaim belt 3'),
  // power
  P('PCC-01', 'BD-01', '33 kV / LT'), P('PCC-01', 'BD-02', ''), P('PCC-01', 'BD-03', ''), B('DG-01', 'PCC-01', 'grid outage'), B('DG-02', 'PCC-01', 'grid outage'), B('DG-03', 'PCC-01', 'grid outage'),
  ...['CH-01', 'CH-02', 'CH-03', 'CH-04', 'CHWP-01', 'CHWP-02', 'CHWP-03', 'CT-01', 'CT-02', 'CT-03', 'CT-04'].map(x => P('BD-01', x, 'HVAC plant room')),
  P('BD-02', 'UPS-03', 'baggage controls'), ...[...ahus, 'VRF-01', 'VRF-02', 'SAC-F', 'LFT-01', 'LFT-02', 'LFT-03', 'LFT-04', 'LFT-05', 'LFT-06', 'ESC-01', 'ESC-02', 'ESC-03', 'ESC-04', 'TRV-01', 'TRV-02', 'LGT-T1', 'LGT-AP', 'UPS-01', 'UPS-02', 'UPS-04', 'WTP-01', 'FP-01', 'FAP-01'].map(x => P('BD-03', x, 'terminal rising main')),
  B('UPS-01', 'BD-03', 'IT and network core'), B('UPS-02', 'BD-03', 'check-in and boarding'), B('UPS-03', 'BD-02', 'baggage handling controls'), B('UPS-04', 'BD-03', 'CCTV and access control'),
  // water and fire
  F('UGT-01', 'WTP-01', 'raw water'), F('WTP-01', 'OHT-01', 'treated water'), F('UGT-01', 'FP-01', 'fire water'), I('FAP-01', 'FP-01', 'pump run and pressure signals'),
  C('AHU-D2', 'IAQ-DP', 'fan bearing defect: supply air temperature creeping up'), C('CT-02', 'CH-02', 'high approach and fouled condenser: 0.73 kW/TR'), C('BD-02', 'BAG-02', 'hot Y-phase joint: baggage trip risk'),
  C('UPS-03', 'BAG-02', '16 min backup: baggage controls at risk in an outage'), C('PAX-SEC', 'AHU-S1', 'queue 22 % above forecast: CO₂ climbing in the hold'), C('WTP-01', 'OHT-01', 'dosing pump losing prime: chlorine 0.26 ppm'), C('SAC-F', 'BD-03', 'units left on after hours: 900 kWh a night'),
];
