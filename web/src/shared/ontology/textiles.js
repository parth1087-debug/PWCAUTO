/* Sanathan Textiles ontology: how assets relate, on top of the ISA-95 tree.
   [from, relation, to, note]. Relations: flows (material moves to the next step), supplies (heat, vacuum, air, chilled water, room conditions),
   feeds (electrical power), inspects (a camera checks an asset's output), tests (the lab tests an asset's output), causes (confirmed by an open RCA). */
const F = (a, b, n = '') => [a, 'flows', b, n], S = (a, b, n = '') => [a, 'supplies', b, n], P = (a, b, n = '') => [a, 'feeds', b, n];
export const RELATIONS = [
  // polyester chain: paste to melt
  F('ES-101', 'PP-102', 'oligomer'), F('PP-102', 'FN-103', 'prepolymer'), F('FN-103', 'MP-106', 'melt, IV 0.64 dl/g'),
  F('MP-106', 'SB-201', 'melt to POY line 1'), F('MP-106', 'SB-202', 'melt to POY line 2'), F('MP-106', 'SB-211', 'melt to FDY line 1'), F('MP-106', 'CH-107', 'melt to the chip line'),
  F('CH-107', 'IY-01', 'chips, after solid-state polymerisation'),
  // spinning: beam to winder
  F('SB-201', 'WB-201A', 'POY 250/48, positions 1–24'), F('SB-202', 'WB-202A', 'POY 250/48, positions 1–24'), F('SB-211', 'GD-211', 'FDY threadline'), F('GD-211', 'WB-211A', 'drawn and heat-set yarn'),
  // value addition
  F('WB-201A', 'DTY-01', 'POY packages, merge M-2504'), F('WB-201A', 'DTY-02', 'POY packages, merge M-2504'), F('WB-201A', 'DTY-04', 'POY packages, merge M-2504'),
  F('WB-202A', 'DTY-03', 'POY packages'), F('WB-202A', 'DTY-05', 'POY packages, dope-dyed black'), F('WB-202A', 'ATY-01', 'POY packages'), F('IY-01', 'TW-01', 'high-tenacity yarn'),
  // grading, packing and dispatch
  F('DTY-01', 'PIS-01', 'DTY packages'), F('DTY-02', 'PIS-01', 'DTY packages'), F('DTY-03', 'PIS-01', 'DTY packages'), F('DTY-04', 'PIS-01', 'DTY packages'), F('DTY-05', 'PIS-01', 'DTY packages'),
  F('ATY-01', 'PIS-01', 'ATY packages'), F('WB-211A', 'PIS-01', 'FDY packages'), F('PIS-01', 'PK-01', 'graded packages'), F('TW-01', 'PK-01', 'twisted and cabled yarn'), F('PK-01', 'DSP-01', 'cartons and pallets'),
  // cotton chain
  F('BR-01', 'CD-01', 'opened and cleaned cotton'), F('CD-01', 'DF-01', 'card sliver'), F('DF-01', 'CB-01', 'breaker sliver'), F('CB-01', 'SX-01', 'combed sliver, through the finisher draw frame'),
  F('SX-01', 'RF-01', 'roving'), F('SX-01', 'RF-02', 'roving'), F('RF-01', 'AW-01', 'ring cops'), F('RF-02', 'AW-01', 'ring cops'), F('AW-01', 'PK-01', 'cones'),
  // heat, vacuum and quench air
  S('HTM-105', 'ES-101', 'heat, HTM loop'), S('HTM-105', 'PP-102', 'heat, HTM loop'), S('HTM-105', 'FN-103', 'heat, HTM loop'), S('HTM-105', 'SB-201', 'beam heat'), S('HTM-105', 'SB-202', 'beam heat'), S('HTM-105', 'SB-211', 'beam heat'),
  S('VJ-104', 'FN-103', 'vacuum'), S('QA-201', 'SB-201', 'quench air'),
  // compressed air
  S('CMP-01', 'DRY-01', 'compressed air'), S('CMP-02', 'DRY-01', 'compressed air'),
  S('DRY-01', 'ATY-01', 'jet air'), S('DRY-01', 'WB-201A', 'intermingling and doffing air'), S('DRY-01', 'WB-202A', 'intermingling and doffing air'), S('DRY-01', 'WB-211A', 'intermingling and doffing air'),
  S('DRY-01', 'DTY-01', 'intermingling air'), S('DRY-01', 'DTY-02', 'intermingling air'), S('DRY-01', 'DTY-03', 'intermingling air'), S('DRY-01', 'DTY-04', 'intermingling air'), S('DRY-01', 'DTY-05', 'intermingling air'),
  S('DRY-01', 'AW-01', 'splicing air'), S('DRY-01', 'IY-01', 'intermingling air'),
  // chilled water and room conditions
  S('CHL-01', 'QA-201', 'chilled water'), S('CHL-01', 'HP-01', 'chilled water'), S('CHL-01', 'HP-02', 'chilled water'), S('CHL-01', 'HP-03', 'chilled water'),
  S('HP-01', 'RF-01', 'temperature and humidity'), S('HP-01', 'RF-02', 'temperature and humidity'), S('HP-02', 'BR-01', 'temperature and humidity'), S('HP-02', 'CD-01', 'temperature and humidity'),
  S('HP-03', 'DF-01', 'temperature and humidity'), S('HP-03', 'CB-01', 'temperature and humidity'), S('HP-03', 'SX-01', 'temperature and humidity'),
  S('ZLD-01', 'CHL-01', 'recycled water for cooling tower make-up'),
  // power, largest loads
  P('TR-01', 'CMP-01', '11 kV motor'), P('TR-01', 'CMP-02', '11 kV motor'), P('TR-01', 'CHL-01', 'chiller plant'), P('TR-01', 'SB-201', 'POY line 1'), P('TR-01', 'SB-202', 'POY line 2'), P('TR-01', 'SB-211', 'FDY line 1'),
  P('TR-01', 'RF-01', 'ring frame shed'), P('TR-01', 'RF-02', 'ring frame shed'), P('TR-01', 'IY-01', 'industrial yarn line'), P('TR-01', 'ZLD-01', 'ETP and ZLD'),
  // vision and lab
  ['SPV-01', 'inspects', 'SB-201', 'spinneret faces'], ['SPV-01', 'inspects', 'SB-202', 'spinneret faces'], ['BRV-01', 'inspects', 'BR-01', 'foreign fibre in the cotton'],
  ['WHC-01', 'inspects', 'DSP-01', 'smoke, forklift and PPE'], ['WHC-01', 'inspects', 'BR-01', 'smoke and fire'],
  ['LAB-01', 'tests', 'FN-103', 'IV and COOH'], ['LAB-01', 'tests', 'DTY-01', 'denier, tenacity, dye uptake'], ['LAB-01', 'tests', 'DTY-04', 'denier, tenacity, dye uptake'], ['LAB-01', 'tests', 'WB-201A', 'denier and Uster'],
  ['LAB-01', 'tests', 'IY-01', 'tenacity and elongation'], ['LAB-01', 'tests', 'RF-01', 'count, strength and Uster'],
  // confirmed by open RCAs
  ['QA-201', 'causes', 'SB-201', 'low quench air velocity raises the break rate on POY line 1'], ['SB-201', 'causes', 'WB-201A', 'breaks give short packages and a lower full doff'],
  ['DTY-04', 'causes', 'PIS-01', 'heater zone 7 deviation: 312 packages held for dye-ability'], ['CMP-01', 'causes', 'DRY-01', 'higher specific energy of the air header'],
];
