/* Prince Pipes (Haridwar) ontology: how assets relate, on top of the ISA-95 tree.
   [from, relation, to, note]. Relations: flows (material moves to the next step), drives (a drive turns a machine),
   supplies (chilled water, compressed air), feeds (electrical power), inspects (a gauge checks the pipe of a line), causes (confirmed by an open RCA). */
const F = (a, b, n = '') => [a, 'flows', b, n], S = (a, b, n = '') => [a, 'supplies', b, n], P = (a, b, n = '') => [a, 'feeds', b, n];
export const RELATIONS = [
  // compounding to the machines
  F('CPD-03', 'EXT-L03', 'PVC-U dry blend'), F('CPD-03', 'EXT-L05', 'PVC-U dry blend'), F('CPD-04', 'EXT-L07', 'CPVC compound'),
  F('CPD-03', 'IMM-14', 'PVC fitting compound'), F('CPD-03', 'IMM-31', 'PVC fitting compound'), F('CPD-04', 'IMM-22', 'CPVC fitting compound'),
  // extrusion lines: extruder to calibration to haul-off
  F('EXT-L03', 'VAC-L03', 'hot pipe from the die'), F('VAC-L03', 'HO-L03', 'sized and cooled pipe'),
  F('EXT-L05', 'VAC-L05', 'hot pipe from the die'), F('VAC-L05', 'HO-L05', 'sized and cooled pipe'),
  F('EXT-L07', 'VAC-L07', 'hot CPVC pipe, two strands'), F('VAC-L07', 'HO-L07', 'sized and cooled pipe'),
  // drives
  ['DRV-L03', 'drives', 'EXT-L03', '160 kW motor and gearbox'], ['DRV-L05', 'drives', 'EXT-L05', '160 kW motor and gearbox'],
  // gauges
  ['UTG-L03', 'inspects', 'HO-L03', 'wall, OD, ovality and weight per metre'], ['UTG-L05', 'inspects', 'HO-L05', 'wall, OD, ovality and weight per metre'],
  // chilled water
  S('CH-02', 'VAC-L03', 'chilled water, extrusion header'), S('CH-02', 'VAC-L05', 'chilled water, extrusion header'), S('CH-02', 'VAC-L07', 'chilled water, extrusion header'),
  S('CH-02', 'CPD-03', 'cooler jacket water'), S('CH-02', 'CPD-04', 'cooler jacket water'),
  S('CH-05', 'IMM-14', 'mould cooling water'), S('CH-05', 'IMM-22', 'mould cooling water'), S('CH-05', 'IMM-31', 'mould cooling water'),
  // compressed air
  S('AC-01', 'HO-L03', 'cutter and clamp air'), S('AC-01', 'HO-L05', 'cutter and clamp air'), S('AC-01', 'HO-L07', 'cutter and clamp air'),
  S('AC-01', 'CPD-03', 'valve and conveying air'), S('AC-01', 'CPD-04', 'valve and conveying air'),
  S('AC-02', 'IMM-14', 'ejector and core-pull air'), S('AC-02', 'IMM-22', 'ejector and core-pull air'), S('AC-02', 'IMM-31', 'ejector and core-pull air'),
  // power
  P('MDB-01', 'CPD-03', 'CPD feeder'), P('MDB-01', 'CPD-04', 'CPD feeder'),
  P('MDB-01', 'DRV-L03', 'extruder feeder L03'), P('MDB-01', 'DRV-L05', 'extruder feeder L05'), P('MDB-01', 'EXT-L07', 'extruder feeder L07'),
  P('MDB-01', 'IMM-14', 'IMM feeder'), P('MDB-01', 'IMM-22', 'IMM feeder'), P('MDB-01', 'IMM-31', 'IMM feeder'),
  P('MDB-01', 'CH-02', 'chiller feeder'), P('MDB-01', 'CH-05', 'chiller feeder'), P('MDB-01', 'AC-01', 'compressor feeder'), P('MDB-01', 'AC-02', 'compressor feeder'),
  // causes, from the open RCAs
  ['VAC-L05', 'causes', 'UTG-L05', 'low calibration vacuum: ovality and wall variation on L05'],
  ['EXT-L05', 'causes', 'UTG-L05', 'weight per metre 5.6 % above nominal: material give-away'],
  ['EXT-L03', 'causes', 'HO-L03', 'screen pack choking: lower output and line speed'],
  ['CH-05', 'causes', 'IMM-14', 'warmer mould water: cooling time creep on the 110 mm tee'],
];
