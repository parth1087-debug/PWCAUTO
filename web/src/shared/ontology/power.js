/* Power plant (100 MW coal unit) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, D, I, T, B, C } from './_h.js';
export const RELATIONS = [
  // coal to furnace
  F('CHP-01', 'MILL-A', 'raw coal from the bunker'), F('CHP-01', 'MILL-B', 'raw coal from the bunker'), F('CHP-01', 'MILL-C', 'raw coal from the bunker'), F('CHP-01', 'MILL-D', 'raw coal from the bunker'), F('CHP-01', 'MILL-E', 'raw coal from the bunker'),
  F('MILL-A', 'FUR-01', 'pulverised coal, elevation A'), F('MILL-B', 'FUR-01', 'pulverised coal, elevation B'), F('MILL-C', 'FUR-01', 'pulverised coal, elevation C'), F('MILL-D', 'FUR-01', 'pulverised coal, elevation D'), B('MILL-E', 'MILL-A', 'standby mill'),
  S('PA-A', 'MILL-A', 'primary air'), S('PA-A', 'MILL-B', 'primary air'), S('PA-B', 'MILL-C', 'primary air'), S('PA-B', 'MILL-D', 'primary air'), S('FD-A', 'APH-01', 'secondary air'), S('FD-B', 'APH-01', 'secondary air'), S('APH-01', 'FUR-01', 'hot secondary air'),
  // gas path
  F('FUR-01', 'WW-01', 'flue gas'), F('WW-01', 'SH-01', 'flue gas'), F('SH-01', 'RH-01', 'flue gas'), F('RH-01', 'ECO-01', 'flue gas'), F('ECO-01', 'APH-01', 'flue gas'), F('APH-01', 'ESP-01', 'flue gas'), F('ESP-01', 'ID-A', 'clean gas'), F('ESP-01', 'ID-B', 'clean gas'), F('ID-A', 'STK-01', ''), F('ID-B', 'STK-01', ''),
  F('FUR-01', 'ASH-01', 'bottom ash'), F('ESP-01', 'ASH-01', 'fly ash'),
  // steam and water cycle
  F('ECO-01', 'WW-01', 'feed water'), F('WW-01', 'BLR-01', 'steam from the drum'), F('BLR-01', 'SH-01', 'saturated steam'), S('ATT-01', 'SH-01', 'SH spray'), S('ATT-01', 'RH-01', 'RH spray'),
  F('SH-01', 'TG-01', 'main steam'), F('TG-01', 'RH-01', 'cold reheat'), F('RH-01', 'TG-01', 'hot reheat'), F('TG-01', 'COND-01', 'LP exhaust'),
  F('COND-01', 'CEP-A', 'condensate'), F('COND-01', 'CEP-B', 'condensate'), F('CEP-A', 'LPH-1', 'condensate'), F('LPH-1', 'LPH-2', ''), F('LPH-2', 'LPH-3', ''), F('LPH-3', 'DEA-01', ''),
  F('DEA-01', 'BFP-A', 'feed water'), F('DEA-01', 'BFP-B', 'feed water'), F('DEA-01', 'BFP-C', 'feed water'), F('BFP-A', 'HPH-5', ''), F('BFP-B', 'HPH-5', ''), F('HPH-5', 'HPH-6', ''), F('HPH-6', 'ECO-01', 'final feed water'),
  S('TG-01', 'HPH-6', 'extraction steam'), S('TG-01', 'HPH-5', 'extraction steam'), S('TG-01', 'DEA-01', 'extraction steam'), S('TG-01', 'LPH-3', 'extraction steam'), B('BFP-C', 'BFP-A', 'standby feed pump'), B('CEP-B', 'CEP-A', 'standby condensate pump'),
  // cooling water
  S('CWP-A', 'COND-01', 'circulating water'), S('CWP-B', 'COND-01', 'circulating water'), S('CT-01', 'CWP-A', 'cold water basin'), S('CT-01', 'CWP-B', 'cold water basin'),
  ...['CTF-1', 'CTF-2', 'CTF-3', 'CTF-4', 'CTF-5', 'CTF-6'].map(f => S(f, 'CT-01', 'cell draft')),
  // electrical
  D('TG-01', 'GEN-01', 'turbine shaft'), P('GEN-01', 'GT-01', 'generator output to the grid'), P('GEN-01', 'UAT-01', 'unit auxiliaries'), P('UAT-01', 'BUS-01', '6.6 kV'),
  ...['BFP-A', 'BFP-B', 'CEP-A', 'CWP-A', 'CWP-B', 'ID-A', 'ID-B', 'FD-A', 'FD-B', 'PA-A', 'PA-B', 'MILL-A', 'MILL-B', 'MILL-C', 'MILL-D'].map(x => P('BUS-01', x, '6.6 kV drive')),
  // water and chemistry
  F('DM-01', 'MKU-01', 'DM water'), F('MKU-01', 'COND-01', 'cycle make-up'), T('CHEM-01', 'DEA-01', 'feed water chemistry'), T('CHEM-01', 'BLR-01', 'drum water and steam purity'), I('STK-01', 'ESP-01', 'CEMS dust, SOx and NOx'),
  // causes from the open RCAs
  C('ECO-01', 'APH-01', 'economiser and APH fouling: exit gas 158 °C'), C('SH-01', 'ATT-01', 'fouled platen SH and raised burner tilt: SH spray 17 t/h'), C('COND-01', 'TG-01', 'air ingress: back pressure 11.7 kPa, heat rate up'),
  C('ID-B', 'FUR-01', 'NDE vibration 7.8 mm/s: trip would force a load cut'), C('BFP-A', 'DEA-01', 'recirculation valve passing 14 t/h: extra pump power'),
];
