/* Vision safety demo: camera list, rules, incidents and repeat-location data used by the special screens.
   Deterministic and consistent with demos/safety.js (asset ids, tag keys, events s1–s6).
   Privacy: there are no names here. People are anonymous track IDs and employee (EG-) or contractor (CG-) groups. */

/** Detection classes. sev: 'bad' = red box, 'warn' = amber box. */
export const RULES = {
  helmet: { label: 'No helmet', name: 'Helmet not worn', sev: 'bad' },
  vest: { label: 'No vest', name: 'Safety vest missing', sev: 'bad' },
  gloves: { label: 'No gloves', name: 'Gloves missing', sev: 'warn' },
  goggles: { label: 'No goggles', name: 'Goggles / face shield missing', sev: 'warn' },
  shoes: { label: 'No safety shoes', name: 'Safety shoes missing', sev: 'warn' },
  harness: { label: 'No harness', name: 'Harness not worn at height', sev: 'bad' },
  walkway: { label: 'Off walkway', name: 'Walking outside marked walkway', sev: 'warn' },
  phone: { label: 'Phone use', name: 'Mobile phone use while walking or operating', sev: 'warn' },
  fork: { label: 'Forklift < 2 m', name: 'Forklift–pedestrian proximity', sev: 'bad' },
  intrusion: { label: 'In danger zone', name: 'Restricted-zone intrusion', sev: 'bad' },
  crowd: { label: 'Over limit', name: 'Overcrowding above head-count limit', sev: 'bad' },
  breach: { label: 'Boundary breach', name: 'Boundary / perimeter breach', sev: 'bad' },
  loiter: { label: 'Loitering', name: 'Loitering at the fence', sev: 'warn' },
  material: { label: 'Object over fence', name: 'Material passed over the fence', sev: 'bad' },
  gatepass: { label: 'No gate pass', name: 'Material exit without gate pass', sev: 'bad' },
  smoke: { label: 'Smoke', name: 'Smoke or fire', sev: 'bad' },
};
export const PPE_ITEMS = ['vest', 'gloves', 'goggles', 'shoes'];

/** Cameras on the wall. rules: [detection class, tag key]; ppl: tag with the people count; groups: who works there. */
export const CAMS = [
  { id: 'CAM-PS-01', use: 'PPE', scene: 'press', zone: 'ZN-PRESS', loc: 'Press line A · operator side', rules: [['helmet', 'helmet_viol'], ['ppe', 'ppe_viol']], ppl: 'people', groups: ['EG-PS-A', 'EG-PS-B', 'CG-03'] },
  { id: 'CAM-PS-02', use: 'Restricted zone', scene: 'cell', zone: 'ZN-PRESS', loc: 'Press 4 robot cell', rules: [['intrusion', 'intrusions'], ['helmet', 'helmet_viol']], ppl: 'people', groups: ['EG-PS-B'], vg: 'EG-PS-B' },
  { id: 'CAM-PS-03', use: 'Walkway', scene: 'aisle', zone: 'ZN-PRESS', loc: 'Press shop main aisle', rules: [['walkway', 'walkway_viol'], ['phone', 'phone_viol'], ['fork', 'fork_prox']], ppl: 'people', groups: ['EG-PS-A', 'EG-MT-A', 'CG-03'] },
  { id: 'CAM-FB-01', use: 'PPE', scene: 'fab', zone: 'ZN-FAB', loc: 'Fabrication bay 2 · welding', rules: [['helmet', 'helmet_viol'], ['ppe', 'ppe_viol']], ppl: 'people', groups: ['EG-FB-A', 'CG-07'], vg: 'CG-07' },
  { id: 'CAM-FB-02', use: 'PPE', scene: 'grind', zone: 'ZN-FAB', loc: 'Grinding and fettling bay', rules: [['helmet', 'helmet_viol'], ['ppe', 'ppe_viol']], ppl: 'people', groups: ['EG-FB-B', 'CG-05'] },
  { id: 'CAM-FB-03', use: 'Work at height', scene: 'height', zone: 'ZN-FAB', loc: 'EOT crane gantry', rules: [['harness', 'harness_viol']], ppl: 'at_height', groups: ['EG-MT-A', 'CG-09'] },
  { id: 'CAM-ST-01', use: 'Walkway', scene: 'stores', zone: 'ZN-STORES', loc: 'Stores forklift aisle C', rules: [['phone', 'phone_viol'], ['fork', 'fork_prox'], ['walkway', 'walkway_viol']], ppl: 'people', groups: ['EG-ST-A', 'CG-11'], vg: 'EG-ST-A' },
  { id: 'CAM-ST-02', use: 'Fire & smoke', scene: 'paint', zone: 'ZN-STORES', loc: 'Paint and thinner store', rules: [['ppe', 'ppe_viol']], ppl: 'people', groups: ['EG-ST-A', 'CG-11'] },
  { id: 'CAM-GT-01', use: 'Crowd', scene: 'hall', zone: 'ZN-GATE', loc: 'Gate 2 time office turnstiles', rules: [['helmet', 'helmet_viol']], ppl: 'headcount', groups: ['EG-PS-A', 'EG-FB-A', 'CG-07', 'CG-11'] },
  { id: 'CAM-GT-02', use: 'Gate', scene: 'gate', zone: 'ZN-GATE', loc: 'Gate 3 material gate', rules: [['gatepass', 'unauth_exit']], ppl: 'people', groups: ['Security', 'CG-11'] },
  { id: 'CAM-PM-01', use: 'Perimeter', scene: 'fence', zone: 'ZN-YARD', loc: 'North fence · transformer yard', rules: [['breach', 'breaches'], ['loiter', 'loiter'], ['material', 'material_move']], ppl: null, groups: ['Security'] },
  { id: 'CAM-PM-02', use: 'Perimeter', scene: 'fence', zone: 'ZN-YARD', loc: 'East fence · scrap yard', rules: [['breach', 'breaches'], ['loiter', 'loiter'], ['material', 'material_move']], ppl: null, groups: ['Security'], vg: 'Not badged', replay: '02:14' },
];
export const CAM_BY_ID = Object.fromEntries(CAMS.map(c => [c.id, c]));

export const GROUPS = {
  'EG-PS-A': 'Employees · press shop, crew A', 'EG-PS-B': 'Employees · press shop, crew B', 'EG-FB-A': 'Employees · fabrication, crew A', 'EG-FB-B': 'Employees · fabrication, crew B',
  'EG-ST-A': 'Employees · stores pickers', 'EG-MT-A': 'Employees · maintenance', 'CG-03': 'Contractor group 03 · die handling', 'CG-05': 'Contractor group 05 · fettling',
  'CG-07': 'Contractor group 07 · structural welding', 'CG-09': 'Contractor group 09 · crane AMC', 'CG-11': 'Contractor group 11 · loading and logistics', Security: 'Security guards', 'Not badged': 'Not badged · outside person',
};

export const ZONES = [
  { id: 'ZN-PRESS', name: 'Press shop', limit: 80 }, { id: 'ZN-FAB', name: 'Fabrication bay', limit: 90 }, { id: 'ZN-STORES', name: 'Stores and dispatch', limit: 60 },
  { id: 'ZN-GATE', name: 'Gate complex', limit: 72 }, { id: 'ZN-YARD', name: 'Scrap and FG yard', limit: 40 },
];

/** Open violations for the review screen, one per alert in the demo config. past: [days ago, shift, group, what, action]. */
export const INCIDENTS = [
  { id: 'V-26-4471', ev: 's2', cam: 'CAM-PS-02', rule: 'intrusion', tag: 'intrusions', minutesAgo: 4, group: 'EG-PS-B', track: 'P-7C1E', conf: 0.94, sev: 'bad',
    what: 'Person inside the Press 4 robot cell for 31 s while the press was in auto mode. Entered at the die-change gate.', policy: 'Machine safeguarding standard · Section 5.2',
    past: [[1, 'B', 'EG-PS-B', 'In danger zone 22 s', 'Counselled on the spot'], [1, 'A', 'EG-PS-B', 'In danger zone 14 s', 'Acknowledged, no action'], [2, 'B', 'EG-PS-B', 'In danger zone 27 s', 'Toolbox talk'], [3, 'B', 'EG-PS-A', 'In danger zone 6 s', 'Counselled on the spot'], [212, 'C', 'EG-PS-A', 'Press 2 die area entry (injury)', 'RCA 2025-03']] },
  { id: 'V-26-4468', ev: 's1', cam: 'CAM-FB-01', rule: 'helmet', tag: 'helmet_viol', minutesAgo: 9, shift: 'C', at: '05:21', group: 'CG-07', track: 'P-2A9F', conf: 0.93, sev: 'bad',
    what: 'Welder at station W-6 without a helmet for 4 min 10 s. Fourth detection for this group in the last hour.', policy: 'Site PPE matrix · Table 2',
    past: [[0, 'C', 'CG-07', 'No helmet at W-7', 'Not acknowledged (41 min)'], [1, 'C', 'CG-07', 'No helmet at W-5', 'Counselled on the spot'], [1, 'C', 'CG-07', 'No helmet, no gloves at W-6', 'Contractor supervisor informed'], [2, 'C', 'CG-07', 'No helmet at W-8', 'Acknowledged, no action'], [4, 'C', 'CG-07', 'No helmet at W-6', 'Counselled on the spot']] },
  { id: 'V-26-4459', ev: 's3', cam: 'CAM-GT-01', rule: 'crowd', tag: 'headcount', minutesAgo: 22, group: 'Mixed · 4 groups', track: 'Area count', conf: 0.96, sev: 'warn',
    what: 'Head count 86 in the Gate 2 turnstile hall against a limit of 60, above the limit for 17 minutes. Turnstiles T-3 and T-4 offline.', policy: 'Site PPE matrix and zone rules · Clause 8.2',
    past: [[1, 'B', 'Mixed', 'Head count 79 for 12 min', 'Wicket gate opened'], [2, 'B', 'Mixed', 'Head count 82 for 15 min', 'Acknowledged, no action'], [3, 'B', 'Mixed', 'Head count 74 for 9 min', 'Guard posted'], [9, 'A', 'Mixed', 'Head count 63 for 2 min', 'Acknowledged, no action']] },
  { id: 'V-26-4452', ev: 's4', cam: 'CAM-PM-02', rule: 'breach', tag: 'breaches', minutesAgo: 47, shift: 'C', group: 'Not badged', track: 'P-E410', conf: 0.9, sev: 'bad', night: true, at: '02:14',
    what: 'Person crossed the east fence line behind scrap bin 6 at 02:14 and passed two sacks over the fence. A second person waited outside for 96 s.', policy: 'Security manual · Clause 7.1',
    past: [[1, 'C', 'Not badged', 'Loitering 104 s at same stretch', 'Guard sent, nobody found'], [2, 'C', 'Not badged', 'Loitering 88 s', 'Below alert limit (120 s)'], [4, 'C', 'Not badged', 'Loitering 71 s', 'Below alert limit (120 s)'], [5, 'C', 'Not badged', 'Loitering 110 s', 'Below alert limit (120 s)'], [38, 'C', 'Not badged', 'Fence line crossing, north fence', 'Police complaint']] },
  { id: 'V-26-4440', ev: 's5', cam: 'CAM-ST-01', rule: 'phone', tag: 'phone_viol', minutesAgo: 65, group: 'EG-ST-A', track: 'P-51B3', conf: 0.88, sev: 'warn',
    what: 'Picker walking on forklift aisle C while looking at a phone; forklift FL-03 passed at about 1.6 m.', policy: 'Site PPE matrix and zone rules · Clause 6.4',
    past: [[0, 'A', 'EG-ST-A', 'Phone use, aisle C rack 14', 'Acknowledged, no action'], [1, 'B', 'CG-11', 'Forklift operator on phone, moving', 'Counselled, recorded'], [1, 'A', 'EG-ST-A', 'Phone use + forklift at 1.4 m', 'Near-miss report raised'], [3, 'A', 'EG-ST-A', 'Phone use, aisle C', 'Counselled on the spot'], [6, 'B', 'CG-11', 'Forklift operator on phone, moving', 'Counselled, recorded']] },
  { id: 'V-26-4431', ev: 's6', cam: 'CAM-FB-02', rule: 'vest', tag: 'conf', minutesAgo: 130, group: 'CG-05', track: 'P-9D07', conf: 0.61, sev: 'warn', lowConf: true,
    what: 'Low-confidence alert held for review: "No vest" at 0.61 on a camera with a dirty lens. The vest is likely worn; the image is hazy.', policy: 'Video analytics policy · Clause 4.3 (review before notify)',
    past: [[0, 'A', 'CG-05', 'No vest 0.63', 'Marked false alert'], [1, 'B', 'EG-FB-B', 'No helmet 0.66', 'Marked false alert'], [1, 'A', 'CG-05', 'No gloves 0.71', 'Correct, counselled'], [2, 'C', 'CG-05', 'No vest 0.64', 'Marked false alert'], [3, 'A', 'EG-FB-B', 'No goggles 0.70', 'Marked false alert']] },
];

/** Repeat locations in the last 7 days. x, y are site-map coordinates; n = events by shift. */
export const HEAT = [
  { id: 'h1', x: 634, y: 246, zone: 'ZN-FAB', cam: 'CAM-FB-01', label: 'Welding W-5 to W-8', rule: 'helmet', n: { A: 6, B: 9, C: 58 } },
  { id: 'h2', x: 330, y: 262, zone: 'ZN-PRESS', cam: 'CAM-PS-02', label: 'Press 4 die-change gate', rule: 'intrusion', n: { A: 9, B: 19, C: 3 } },
  { id: 'h3', x: 566, y: 482, zone: 'ZN-STORES', cam: 'CAM-ST-01', label: 'Aisle C racks 12–16', rule: 'phone', n: { A: 31, B: 24, C: 7 } },
  { id: 'h4', x: 300, y: 652, zone: 'ZN-GATE', cam: 'CAM-GT-01', label: 'Gate 2 turnstile hall', rule: 'crowd', n: { A: 2, B: 11, C: 1 } },
  { id: 'h5', x: 868, y: 560, zone: 'ZN-YARD', cam: 'CAM-PM-02', label: 'East fence, scrap bin 6', rule: 'breach', n: { A: 0, B: 0, C: 9 } },
  { id: 'h6', x: 212, y: 356, zone: 'ZN-PRESS', cam: 'CAM-PS-03', label: 'Aisle crossing at Press 2', rule: 'walkway', n: { A: 14, B: 12, C: 5 } },
  { id: 'h7', x: 520, y: 172, zone: 'ZN-FAB', cam: 'CAM-FB-02', label: 'Grinding booths', rule: 'goggles', n: { A: 8, B: 7, C: 4 } },
];
