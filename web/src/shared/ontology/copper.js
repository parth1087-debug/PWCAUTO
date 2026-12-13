/* Smart Copper (smelter and refinery) ontology: how assets relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { F, S, P, I, B, C } from './_h.js';
const sections = ['SEC-A', 'SEC-B', 'SEC-C', 'SEC-D', 'SEC-E', 'SEC-F'];
export const RELATIONS = [
  S('OXY-01', 'FSF-01', 'oxygen-enriched process air'), S('OXY-01', 'PSC-01', 'oxygen enrichment'), S('OXY-01', 'PSC-02', 'oxygen enrichment'),
  F('FSF-01', 'WHB-01', 'SO₂ off-gas'), F('WHB-01', 'ACP-01', 'cooled SO₂ gas'), F('PSC-01', 'ACP-01', 'converter off-gas'), F('PSC-02', 'ACP-01', 'converter off-gas'),
  F('FSF-01', 'PSC-01', 'matte'), F('FSF-01', 'PSC-02', 'matte'), B('PSC-03', 'PSC-02', 'standby converter'), F('PSC-01', 'AF-01', 'blister copper'), F('PSC-02', 'AF-02', 'blister copper'), F('AF-01', 'CW-01', 'anode copper'), F('AF-02', 'CW-01', 'anode copper'),
  ...sections.map(s => F('CW-01', s, 'anodes')), ...sections.map(s => S('ELC-01', s, 'electrolyte and additives')), ...sections.map(s => F(s, 'CSM-01', 'cathodes for stripping')),
  P('RECT-01', 'SEC-A', 'DC'), P('RECT-01', 'SEC-B', 'DC'), P('RECT-01', 'SEC-C', 'DC'), P('RECT-02', 'SEC-D', 'DC'), P('RECT-02', 'SEC-E', 'DC'), P('RECT-02', 'SEC-F', 'DC'),
  I('THC-01', 'SEC-A', 'contact hot spots'), I('THC-01', 'SEC-B', 'contact hot spots'), I('THC-02', 'SEC-C', 'contact hot spots'), I('THC-02', 'SEC-D', 'contact hot spots'), I('THC-03', 'SEC-E', 'contact hot spots'), I('THC-03', 'SEC-F', 'contact hot spots'),
  F('CSM-01', 'ROD-01', 'cathodes'), P('GRID-01', 'RECT-01', '220 kV'), P('GRID-01', 'RECT-02', '220 kV'), P('GRID-01', 'OXY-01', ''), P('GRID-01', 'ROD-01', ''),
  C('CW-01', 'SEC-C', 'anode weight spread 6.8 kg: thick anodes short in section C'), C('PSC-02', 'ACP-01', 'converter hot spot: blowing cut, uneven SO₂ to the acid plant'), C('ACP-01', 'FSF-01', 'conversion 99.74 %: stack SO₂ near the limit can force a smelter cut'),
  C('AF-01', 'ROD-01', 'anode refining short: oxygen in rod 382 ppm'),
];
