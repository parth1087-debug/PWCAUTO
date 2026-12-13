/* Smart Car Plant ontology: how shops and stations relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, P, I, C } from './_h.js';
export const RELATIONS = [
  F('PR-01', 'BW-R27', 'stamped panels'), F('PR-01', 'BW-R12', 'side frames and roof'), F('BW-R27', 'BW-R12', 'underbody'), F('BW-R12', 'BW-GF', 'body-in-white'), F('BW-GF', 'BUF-WBS', ''), F('BUF-WBS', 'PT-BOOTH', 'white bodies'),
  F('PT-BOOTH', 'PT-OVEN', 'wet topcoat'), F('PT-OVEN', 'PT-INSP', 'cured body'), F('PT-INSP', 'BUF-PBS', ''), F('BUF-PBS', 'ASM-TRIM', 'painted bodies'), F('ASM-TRIM', 'ASM-CHS', ''), F('ASM-CHS', 'ASM-FIN', 'married body and chassis'), F('ASM-FIN', 'EOL-01', 'finished cars'),
  I('BW-GF', 'BW-R12', 'gap and flush'), I('PT-INSP', 'PT-BOOTH', 'dirt, fibre and runs'), ['TQ-07', 'tests', 'ASM-CHS', 'front suspension bolt torque and angle'], I('EOL-01', 'ASM-FIN', 'wheel alignment, roll test and electrical'),
  ...['PR-01', 'BW-R12', 'BW-R27', 'PT-BOOTH', 'PT-OVEN', 'ASM-TRIM', 'ASM-CHS', 'ASM-FIN'].map(x => P('GRID-01', x, '')),
  C('PT-BOOTH', 'PT-INSP', 'downdraft 0.36 m/s in zone 2: dirt 0.33 per car'), C('TQ-07', 'EOL-01', '3.6 % NOK suspension joints'), C('BW-R12', 'BW-GF', 'worn tips, weld expulsion 8.6 %: rear door flush 1.3 mm on the right'), C('ASM-TRIM', 'ASM-FIN', 'harness kits short at F-14: 22 min of stops'),
];
