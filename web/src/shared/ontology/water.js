/* Smart Water (WTP, STP and CETP) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, B, C } from './_h.js';
const rsf = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `RSF-0${n}`);
export const RELATIONS = [
  F('RWP-01', 'CLF-01', 'raw water'), F('RWP-02', 'CLF-02', 'raw water'), B('RWP-03', 'RWP-01', 'standby intake pump'), I('RWQ-01', 'DOS-01', 'raw turbidity for the dose'), S('DOS-01', 'CLF-01', 'alum and lime'), S('DOS-01', 'CLF-02', 'alum and lime'),
  ...rsf.slice(0, 4).map(f => F('CLF-01', f, 'clarified water')), ...rsf.slice(4).map(f => F('CLF-02', f, 'clarified water')), ...rsf.map(f => F(f, 'CWR-01', 'filtered water')),
  F('CWR-01', 'DP-01', 'treated water'), F('CWR-01', 'DP-02', 'treated water'), F('CWR-01', 'DP-03', 'treated water'), B('DP-04', 'DP-03', 'standby pump'), F('DP-01', 'NET-01', ''), F('DP-02', 'NET-01', ''), F('DP-03', 'NET-01', ''),
  F('SCR-01', 'SBR-01', 'screened sewage'), F('SCR-01', 'SBR-02', 'screened sewage'), F('SCR-01', 'SBR-03', 'screened sewage'), F('SCR-01', 'SBR-04', 'screened sewage'),
  S('BL-02', 'SBR-01', 'air'), S('BL-02', 'SBR-02', 'air'), S('BL-01', 'SBR-03', 'air'), S('BL-01', 'SBR-04', 'air'), B('BL-03', 'BL-02', 'standby blower'),
  ...['SBR-01', 'SBR-02', 'SBR-03', 'SBR-04'].flatMap(b => [F(b, 'UF-01', 'decant'), F(b, 'SLD-01', 'waste sludge')]), F('UF-01', 'STP-OUT', 'treated water'),
  F('EQ-01', 'DAF-01', 'equalised effluent'), F('DAF-01', 'BIO-01', 'effluent'), F('BIO-01', 'ETP-OUT', 'MBR permeate'), F('ETP-OUT', 'RO-01', 'treated effluent'), F('ETP-OUT', 'RO-02', 'treated effluent'), F('RO-01', 'MEE-01', 'RO reject'), F('RO-02', 'MEE-01', 'RO reject'),
  P('GRID-01', 'DP-03', '22 kV / 6.6 kV'), P('GRID-01', 'BL-02', ''), P('GRID-01', 'RWP-01', ''),
  C('RWQ-01', 'DOS-01', 'raw turbidity fell to 18 NTU: alum still at 42 mg/L'), C('DOS-01', 'CLF-01', 'alum overdose: residual Al 0.24 mg/L'), C('BL-02', 'SBR-02', 'blower at fixed speed: DO 3.6 mg/L'),
  C('EQ-01', 'BIO-01', 'COD slug from M-27: F/M 0.52'), C('BIO-01', 'ETP-OUT', 'overloaded biology: COD 292 mg/L'), C('RO-01', 'MEE-01', 'RO fouling: more reject to the MEE'),
];
