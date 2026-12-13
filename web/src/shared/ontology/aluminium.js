/* Smart Aluminium (potline and anode current) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, C } from './_h.js';
const roomA = ['POT-112', 'POT-127', 'POT-134', 'POT-148'], roomB = ['POT-263', 'POT-279', 'POT-291', 'POT-305'], pots = [...roomA, ...roomB];
export const RELATIONS = [
  P('GRID-01', 'RECT-01', '400 kV'), ...pots.map(p => P('RECT-01', p, '400 kA line current')),
  ...roomA.map(p => I('ACD-A', p, 'anode current distribution')), ...roomB.map(p => I('ACD-B', p, 'anode current distribution')), ...pots.map(p => S('FTP-01', p, 'pot suction and fluoride recovery')),
  F('GAP-01', 'ABF-01', 'green anodes'), F('ABF-01', 'RSH-01', 'baked anodes'), ...pots.map(p => F('RSH-01', p, 'rodded anodes')),
  ...roomA.map(p => F(p, 'HF-01', 'tapped metal')), ...roomB.map(p => F(p, 'HF-02', 'tapped metal')), F('HF-01', 'BC-01', 'metal for billets'), F('HF-02', 'ING-01', 'metal for ingots'),
  C('RSH-01', 'POT-134', 'stub-to-carbon drop 152 mV: poor contact, anode current imbalance 19 %'), C('FTP-01', 'POT-279', 'falling suction: localised anode effects'), C('POT-148', 'HF-01', 'superheat 12.6 °C: ledge melting, metal purity risk'),
];
