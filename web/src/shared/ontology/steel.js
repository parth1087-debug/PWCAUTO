/* Steel ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, I, C } from './_h.js';
export const RELATIONS = [
  // pellets, DRI and hot metal
  F('BD-01', 'IND-01', 'green pellets'), F('IND-01', 'IND-02', 'dried and preheated pellets'), F('IND-02', 'DRK-01', 'fired pellets'), F('IND-02', 'BF-01', 'fired pellets'),
  F('DRK-01', 'RC-01', 'hot sponge iron'), F('RC-01', 'EAF-01', 'DRI'), F('RC-01', 'IF-01', 'DRI'), F('BF-01', 'BFH-01', 'hot metal and slag'), F('BFH-01', 'EAF-01', 'hot metal charge'), F('PCI-01', 'BF-01', 'pulverised coal at the tuyeres'),
  S('STV-01', 'BF-01', 'hot blast'), S('STV-02', 'BF-01', 'hot blast'), S('STV-03', 'BF-01', 'hot blast'), F('BF-01', 'BFT-01', 'top gas'), S('BFT-01', 'STV-01', 'cleaned BF gas as fuel'), S('BFT-01', 'STV-02', 'cleaned BF gas as fuel'), S('BFT-01', 'STV-03', 'cleaned BF gas as fuel'),
  S('PF-01', 'IND-02', 'cooling air'), S('PF-02', 'IND-01', 'recuperated wind-box gas'), S('PF-03', 'IND-01', 'waste gas draft'), S('DRK-01', 'WHB-01', 'kiln off-gas'), I('DRT-01', 'DRK-01', 'axial kiln temperature profile'),
  // melt shop, caster and rolling
  F('EAF-01', 'LF-01', 'liquid steel'), F('IF-01', 'LF-01', 'liquid steel'), F('LF-01', 'CCM-01', 'refined steel in the ladle'), F('CCM-01', 'RHF-01', 'billets'), F('RHF-01', 'RS-01', 'hot billets'), F('RS-01', 'IS-01', 'roughed bar'), F('IS-01', 'FS-01', 'intermediate bar'), F('FS-01', 'TMT-01', 'finished TMT bar'),
  S('FES-01', 'EAF-01', 'fume extraction'), S('IFC-01', 'IF-01', 'coil cooling water'), S('CT-01', 'CCM-01', 'mould and spray water'), S('CT-01', 'EAF-01', 'panel cooling water'), S('CT-01', 'RS-01', 'roll cooling water'), S('AC-21', 'CCM-01', 'instrument air'), S('AC-21', 'FES-01', 'bag house pulse air'),
  I('SCAM-01', 'EAF-01', 'scrap mix in each bucket'), I('LIR-01', 'LF-01', 'ladle shell temperature'), I('BCAM-01', 'CCM-01', 'billet surface cracks per strand'), I('MCAM-01', 'FS-01', 'cobbles and loops in stands 12–18'), I('TMT-01', 'FS-01', 'bar count and bundle tags'),
  // causes from the open RCAs
  C('CCM-01', 'BCAM-01', 'unstable mould level on strand 3 and cracks on strand 2'), C('FS-01', 'TMT-01', 'gear mesh defect: bar size variation and stand stop risk'), C('IFC-01', 'IF-01', 'coil cooling ΔT high: coil failure risk'),
  C('SCAM-01', 'EAF-01', 'heavy melting scrap down to 36 %: EAF energy up 14 kWh/t'), C('RHF-01', 'RS-01', 'fuel up 7 %: uneven billet temperature at the roughing stand'),
];
