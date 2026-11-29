/* Static layout data for the conveyor mimics: belt geometry, splice and defect positions, tray numbers.
   Positions agree with the events in shared/demos/conveyor.js. */

/* len: centre distance (m) · w: belt width (mm) · cam: vision station (m from tail) · dir: +1 belt runs to the right
   splices [name, m] · minor: tracked small defects [class, m, size, text] · counts: detections by class, 30 days */
const beltMeta = {
  'BC-01': { len: 320, w: 1400, cam: 18, dir: -1, mat: 'Iron ore fines', col: '#4d3a33', feed: 'Tippler hopper feeders', drive: '2 × 250 kW', frames: 256,
    splices: [['J1', 74], ['J2', 236]], badSplice: ['J2', 236], ripPos: 141, edgePos: 204, hotPos: 96, hotFrame: 77,
    minor: [['Cover wear patch', 118, 0, '0.4 m² · 2 mm deep'], ['Edge nick', 262, 0, '9 mm, left edge']], alarm: ['VS-01', 'mistrack', 'Mistracking'],
    counts: [['Misalignment', 24], ['Spillage', 31], ['Edge damage', 9], ['Wear and tear', 11], ['Foreign object', 14], ['Cut or crack', 2], ['Splice', 1], ['Hot idler', 3]] },
  'BC-02': { len: 860, w: 1400, cam: 24, dir: 1, mat: 'Coking coal', col: '#1f2023', feed: 'JH-1 transfer chute', drive: '2 × 315 kW', frames: 688,
    splices: [['J1', 92], ['J2', 318], ['J3', 566], ['J4', 790]], badSplice: ['J3', 566], ripPos: 402, edgePos: 610, hotPos: 472, hotFrame: 378,
    minor: [['Surface gouge', 233, 0, '70 mm long, 3 mm deep'], ['Cover wear patch', 512, 0, '0.6 m² · 2 mm deep'], ['Edge nick', 705, 0, '12 mm, right edge']], alarm: ['VS-02', 'spillage', 'Spillage at JH-1'],
    counts: [['Misalignment', 38], ['Spillage', 44], ['Edge damage', 12], ['Wear and tear', 15], ['Foreign object', 9], ['Cut or crack', 3], ['Splice', 2], ['Hot idler', 5]] },
  'BC-05': { len: 780, w: 1200, cam: 22, dir: -1, mat: 'Coking coal (reclaim)', col: '#1f2023', feed: 'Reclaimer boom chute', drive: '2 × 315 kW', frames: 520,
    splices: [['J1', 110], ['J2', 372], ['J3', 644]], badSplice: ['J2', 372], ripPos: 288, edgePos: 520, hotPos: 318, hotFrame: 212,
    minor: [['Cover wear patch', 196, 0, '0.5 m² · 3 mm deep'], ['Edge nick', 588, 0, '8 mm, left edge']], alarm: ['IDL-05', 'max_temp', 'Hottest idler shell'],
    counts: [['Misalignment', 29], ['Spillage', 22], ['Edge damage', 10], ['Wear and tear', 13], ['Foreign object', 6], ['Cut or crack', 2], ['Splice', 1], ['Hot idler', 14]] },
  'BC-07': { len: 1240, w: 1200, cam: 30, dir: 1, mat: 'Sinter mix (ore, coke breeze, flux)', col: '#463b35', feed: 'JH-3 loading chute', drive: '3 × 450 kW', frames: 826,
    splices: [['J1', 96], ['J2', 310], ['J3', 548], ['J4', 802], ['J5', 1046]], badSplice: ['J3', 548], ripPos: 612, edgePos: 930, hotPos: 706, hotFrame: 470,
    minor: [['Surface gouge', 214, 0, '55 mm long, 2 mm deep'], ['Cover wear patch', 884, 0, '0.8 m² · 3 mm deep'], ['Edge nick', 1122, 0, '11 mm, right edge']], alarm: ['VS-07', 'rip_len', 'Longest longitudinal cut'],
    counts: [['Misalignment', 41], ['Spillage', 26], ['Edge damage', 14], ['Wear and tear', 18], ['Foreign object', 21], ['Cut or crack', 9], ['Splice', 3], ['Hot idler', 6]] },
  'BC-09': { len: 410, w: 1200, cam: 26, dir: 1, mat: 'Sinter mix to bins', col: '#463b35', feed: 'BC-07 transfer chute', drive: '250 kW', frames: 274,
    splices: [['J1', 88], ['J2', 296]], badSplice: ['J2', 296], ripPos: 233, edgePos: 164, hotPos: 64, hotFrame: 43,
    minor: [['Cover wear patch', 122, 0, '0.3 m² · 2 mm deep'], ['Surface gouge', 351, 0, '40 mm long, 2 mm deep']], alarm: ['VS-09', 'mistrack', 'Mistracking'],
    counts: [['Misalignment', 62], ['Spillage', 33], ['Edge damage', 41], ['Wear and tear', 8], ['Foreign object', 4], ['Cut or crack', 2], ['Splice', 1], ['Hot idler', 4]] },
  'BC-12': { len: 640, w: 1200, cam: 20, dir: -1, mat: 'Cooled sinter', col: '#4a4a4c', feed: 'Sinter cooler discharge', drive: '2 × 250 kW', frames: 426,
    splices: [['J1', 84], ['J2', 226], ['J3', 388], ['J4', 552]], badSplice: ['J3', 388], ripPos: 301, edgePos: 470, hotPos: 142, hotFrame: 95,
    minor: [['Heat crazing on cover', 268, 0, '0.9 m², shallow'], ['Cover wear patch', 506, 0, '0.4 m² · 2 mm deep']], alarm: ['VS-12', 'splice_gap', 'Widest splice opening'],
    counts: [['Misalignment', 18], ['Spillage', 8], ['Edge damage', 11], ['Wear and tear', 6], ['Foreign object', 4], ['Cut or crack', 4], ['Splice', 6], ['Hot idler', 2]] },
};
export default beltMeta;

/* Tray conveyors. Lists give the tray numbers that carry each fault, in the order they appear as the live count rises. */
export const TRAYS = {
  'TC-01': { vs: 'TRV-01', ch: 'CHN-01', n: 96, name: 'Hot sinter tray conveyor', mat: 'Hot sinter, 400–450 °C', detail: 'sinter machine discharge to cooler · 1,200 mm trays · 62 m', drive: '45 kW, chain pitch 315 mm', round: 13.1,
    cracked: [41, 42, 67], missing: [58], bent: [12, 77, 29, 88], misaligned: [23, 64, 5, 90, 35], jam: [41, 66],
    note: { 41: 'crack at wheel bracket, side wall · 4 rounds', 42: 'crack at wheel bracket, side wall · 3 rounds', 67: 'crack at overlap lip · 3 rounds', 58: 'not seen for 4 rounds · sinter falls to return strand', 66: 'right wheel not rotating · dragged on rail', 12: 'side wall bowed 18 mm', 23: 'skewed 4° to travel', 64: 'skewed 3° to travel', 77: 'side wall bowed 14 mm' },
    top: [[41, 14], [42, 11], [58, 9], [67, 7], [12, 5]] },
  'TC-02': { vs: 'TRV-02', ch: 'CHN-02', n: 64, name: 'Hot return fines tray conveyor', mat: 'Hot return fines', detail: 'hot screen to proportioning bins · 1,000 mm trays · 48 m', drive: '30 kW, chain pitch 250 mm', round: 10.4,
    cracked: [19, 44], missing: [31], bent: [8, 52, 27, 60], misaligned: [14, 39, 3, 57, 22], jam: [52, 11],
    note: { 8: 'side wall bowed 12 mm', 14: 'skewed 3° to travel', 52: 'side wall bowed 15 mm' },
    top: [[8, 6], [14, 5], [52, 4], [39, 3], [27, 2]] },
};
