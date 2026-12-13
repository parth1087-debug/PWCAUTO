/* Smart Pulp & Fibre ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, C } from './_h.js';
export const RELATIONS = [
  F('DIG-01', 'BL-01', 'unbleached dissolving pulp'), F('BL-01', 'PM-01', 'bleached pulp'), F('PM-01', 'VP-01', 'pulp sheets'), F('VP-01', 'SP-01', 'viscose dope'), F('VP-01', 'SP-02', 'viscose dope'),
  F('SP-01', 'AT-01', 'tow'), F('SP-02', 'AT-01', 'tow'), F('AT-01', 'DRY-01', 'cut fibre'),
  F('SP-01', 'CS2-01', 'CS₂ and H₂S in exhaust'), F('SP-02', 'CS2-01', 'CS₂ and H₂S in exhaust'), F('CS2-01', 'VP-01', 'recovered CS₂ for xanthation'), F('SP-01', 'ACID-01', 'spent spin bath'), F('SP-02', 'ACID-01', 'spent spin bath'), S('ACID-01', 'SP-01', 'spin bath acid'), S('ACID-01', 'SP-02', 'spin bath acid'),
  ...['DIG-01', 'PM-01', 'VP-01', 'SP-01', 'SP-02', 'AT-01', 'DRY-01', 'CS2-01'].map(x => P('GRID-01', x, '')),
  C('PM-01', 'VP-01', 'pulp lot P-2611-14: gel and undissolved fibre, Kw 470'), C('VP-01', 'SP-02', 'poor filterability: filament breaks on side B'), C('ACID-01', 'SP-01', 'spin bath acid 116.5 g/l: tenacity falling'), C('CS2-01', 'VP-01', 'carbon bed 3 not regenerating: less CS₂ recovered'),
];
