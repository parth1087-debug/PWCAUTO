/* Smart Coal Mine (opencast mine and CHP) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, B, C } from './_h.js';
const ob = ['DT-101', 'DT-104', 'DT-107', 'DT-110', 'DT-114', 'DT-118'];
export const RELATIONS = [
  F('DR-01', 'SH-01', 'blasted overburden'), F('DR-02', 'SH-03', 'blasted overburden'), ...ob.slice(0, 2).map(d => F('SH-01', d, 'overburden')), ...ob.slice(2).map(d => F('SH-03', d, 'overburden')), F('SH-04', 'DT-110', 'overburden'),
  F('SH-02', 'DC-201', 'coal · seam III'), F('SH-02', 'DC-205', 'coal · seam III'), F('SH-05', 'DC-209', 'coal · seam II'), F('DC-201', 'IPC-01', 'ROM coal'), F('DC-205', 'IPC-01', 'ROM coal'), F('DC-209', 'IPC-02', 'ROM coal'),
  F('IPC-01', 'CR-01', 'crushed coal'), F('IPC-02', 'CR-02', 'crushed coal'), F('CR-01', 'CV-01', '-100 mm coal'), F('CR-02', 'CV-02', '-100 mm coal'), F('CV-01', 'CV-03', 'coal'), F('CV-02', 'CV-03', 'coal'),
  I('COA-01', 'CV-03', 'ash, GCV, moisture'), F('CV-03', 'SILO-01', 'coal'), F('CV-03', 'SILO-02', 'coal'), F('SILO-01', 'RLS-01', 'coal'), F('SILO-02', 'RLS-01', 'coal'), I('WB-01', 'RLS-01', 'wagon weights'),
  I('SSR-01', 'SH-03', 'east wall above ramp 2'), I('SSR-02', 'SH-01', 'west wall'), B('PMP-02', 'PMP-01', 'second sump pump'), S('MC-01', 'AQ-01', 'dust control'), I('SAF-01', 'DT-114', 'proximity and fatigue'),
  P('GRID-01', 'DL-01', '6.6 kV'), P('GRID-01', 'SH-01', '6.6 kV'), P('GRID-01', 'SH-03', '6.6 kV'), P('GRID-01', 'CR-02', ''), P('GRID-01', 'PMP-01', ''),
  C('SH-03', 'SH-04', '8 dumpers at SH-03 leave SH-04 waiting 22 min an hour'), C('CV-02', 'SILO-02', 'CV-02 slowed to 3.4 m/s: silo 2 fell to 18 %'), C('SILO-02', 'RLS-01', 'silo low at placement: rake loading 2.6 h'),
  C('SH-02', 'COA-01', 'shale band at the seam III face: ash 45 %'), C('PMP-01', 'SSR-01', 'high sump and rain: east wall E-7 moving 3.6 mm/day'),
];
