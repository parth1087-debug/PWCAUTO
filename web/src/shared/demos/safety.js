import { makeAgents, PLANTDB_TOOLS as T } from '../common.js';

const UNS = 'trinetra/hosur-works';
/* Every analysed camera carries the same four health tags: model confidence, frame rate, inference latency, uptime. */
const HEALTH = [
  ['conf', 'Detection confidence (mean)', '%', 93, 0.8, 0, 85],
  ['fps', 'Frame rate', 'fps', 15, 0.3, 0, 10, undefined, 'vms'],
  ['latency', 'Inference latency', 'ms', 86, 6, 0, 0, 200],
  ['uptime', 'Camera uptime (24 h)', '%', 99.4, 0.15, 0, 97, undefined, 'vms'],
];
const CAM = (label, tags) => ({ label, src: 'edge', tags: [...tags, ...HEALTH] });

export default {
  id: 'safety', continuous: true, name: 'Vision safety', industry: 'Computer-vision safety and security monitoring on existing CCTV · PPE, walkways, restricted zones, crowding, perimeter',
  company: 'Trinetra Metalforms Ltd', companySlug: 'trinetra', site: 'Hosur Works', siteSlug: 'hosur-works', location: 'SIPCOT Phase II, Hosur, Tamil Nadu',
  production: { unit: 'man-hours', planPerDay: 21600, label: 'Man-hours worked on site, employees + contractors (access control and HR)', massUnit: 'man-hours' },
  classes: {
    ppe_cam: CAM('PPE camera · helmet, vest, gloves, goggles, safety shoes', [
      ['helmet_viol', 'Helmet not worn', '/h', 1.1, 0.35, 0.3, 0, 4], ['ppe_viol', 'Other PPE missing (vest, gloves, goggles, shoes)', '/h', 1.6, 0.4, 0.4, 0, 5],
      ['people', 'People in view', 'people', 9, 1.2, 2.5], ['compliance', 'PPE compliance', '%', 96.6, 0.5, 0.4, 92]]),
    walkway_cam: CAM('Walkway camera · pedestrian lane, phone use, forklift proximity', [
      ['walkway_viol', 'Walking outside marked walkway', '/h', 1.4, 0.4, 0.4, 0, 5], ['phone_viol', 'Mobile phone use while walking or operating', '/h', 0.7, 0.2, 0.15, 0, 2.5],
      ['fork_prox', 'Forklift–pedestrian proximity below limit', '/h', 0.5, 0.15, 0.15, 0, 2], ['people', 'People in view', 'people', 6, 1, 2]]),
    zone_cam: CAM('Restricted-zone camera · machine danger zone', [
      ['intrusions', 'Intrusions into danger zone', '/h', 0.12, 0.06, 0, 0, 1], ['dwell_s', 'Longest dwell inside zone', 's', 3, 0.8, 0, 0, 20],
      ['people', 'People in view', 'people', 4, 0.8, 1], ['helmet_viol', 'Helmet not worn', '/h', 0.4, 0.15, 0.1, 0, 3]]),
    height_cam: CAM('Work-at-height camera · harness and anchorage', [
      ['harness_viol', 'Harness not worn or not anchored at height', '/h', 0.15, 0.06, 0, 0, 1], ['at_height', 'People working at height', 'people', 2, 0.5, 0.8],
      ['compliance', 'Harness compliance', '%', 97.5, 0.5, 0, 90]]),
    crowd_cam: CAM('Crowd camera · head count against area limit', [
      ['headcount', 'Head count in area', 'people', 24, 3, 9, 0, 60], ['overcrowd_min', 'Minutes above limit (last hour)', 'min', 0.8, 0.4, 0, 0, 10],
      ['helmet_viol', 'Helmet not worn (inside plant side)', '/h', 0.6, 0.2, 0.1, 0, 3]]),
    gate_cam: CAM('Gate camera · vehicles, material and gate pass', [
      ['veh_count', 'Vehicles through gate', '/h', 11, 1.5, 4], ['unauth_exit', 'Material exit without matching gate pass', '/h', 0.02, 0.02, 0, 0, 0.5, 'erp'],
      ['anpr_conf', 'Number-plate read rate', '%', 96, 0.6, 0, 90], ['people', 'People in view', 'people', 5, 1, 1.5]]),
    perimeter_cam: CAM('Perimeter camera · boundary breach and loitering (day / IR night)', [
      ['breaches', 'Boundary line crossings', '/h', 0.02, 0.02, 0, 0, 0.5], ['loiter', 'Loitering at fence above 60 s', '/h', 0.15, 0.06, 0, 0, 1],
      ['material_move', 'Object passed across fence line', '/h', 0.01, 0.01, 0, 0, 0.5]]),
    fire_cam: CAM('Fire and smoke camera', [
      ['smoke_score', 'Smoke / flame score', '%', 4, 0.8, 0, 0, 40], ['people', 'People in view', 'people', 3, 0.7, 1], ['ppe_viol', 'PPE missing (vest, gloves, goggles, shoes)', '/h', 0.9, 0.25, 0.2, 0, 4]]),
    zone: { label: 'Safety zone · roll-up of its cameras', src: 'edge', tags: [
      ['occupancy', 'Head count in zone', 'people', 46, 3, 9, 0, undefined, 'access'], ['occ_pct', 'Occupancy against zone limit', '%', 58, 4, 11, 0, 100],
      ['viol_hr', 'Violations per hour, all rules', '/h', 4.2, 0.5, 0.9, 0, 9], ['near_miss', 'Near misses (rolling 24 h)', 'events', 1.2, 0.3, 0, 0, 4],
      ['compliance', 'Zone PPE compliance', '%', 96.4, 0.4, 0.3, 92]] },
    edge: { label: 'Edge AI server · 2 × GPU, container-based analytics', src: 'edge', tags: [
      ['gpu_util', 'GPU utilisation', '%', 64, 3, 6, 0, 90], ['gpu_temp', 'GPU temperature', '°C', 66, 1, 2, 0, 84], ['streams', 'RTSP streams analysed', 'streams', 48, 0.2, 0, 46],
      ['latency', 'Mean inference latency', 'ms', 86, 5, 4, 0, 200], ['drop_pct', 'Frames dropped', '%', 0.4, 0.1, 0, 0, 3], ['power_kw', 'Server room power (UPS output)', 'kW', 6.8, 0.25, 0.5, 0, 12, 'historian']] },
    nvr: { label: 'VMS / NVR recorder · 64 channels', src: 'vms', tags: [
      ['cams_online', 'Cameras online', 'cameras', 181, 0.6, 0, 176], ['storage_pct', 'Storage used', '%', 71, 0.4, 0, 0, 90], ['retention', 'Recording retention', 'days', 31, 0.2, 0, 30], ['bitrate', 'Total stream bitrate', 'Mbps', 412, 9, 14]] },
  },
  areas: [
    { id: 'press-shop', name: 'Press shop', lines: [{ id: 'press-line-a', name: 'Press line A and robot cell', assets: [
      ['CAM-PS-01', 'PPE camera · Press line A operator side', 'ppe_cam', 'A'], ['CAM-PS-02', 'Restricted-zone camera · Press 4 robot cell', 'zone_cam', 'A'],
      ['CAM-PS-03', 'Walkway camera · Press shop main aisle', 'walkway_cam', 'B'], ['ZN-PRESS', 'Zone · Press shop', 'zone', 'A']] }] },
    { id: 'fabrication', name: 'Fabrication bay', lines: [{ id: 'fab-bays', name: 'Welding, grinding and crane bay', assets: [
      ['CAM-FB-01', 'PPE camera · Fabrication bay 2 welding', 'ppe_cam', 'A'], ['CAM-FB-02', 'PPE camera · Grinding and fettling bay', 'ppe_cam', 'B'],
      ['CAM-FB-03', 'Work-at-height camera · EOT crane gantry', 'height_cam', 'A'], ['ZN-FAB', 'Zone · Fabrication bay', 'zone', 'A']] }] },
    { id: 'stores', name: 'Stores and dispatch', lines: [{ id: 'stores-aisles', name: 'Stores aisles and paint store', assets: [
      ['CAM-ST-01', 'Walkway camera · Stores forklift aisle C', 'walkway_cam', 'A'], ['CAM-ST-02', 'Fire and smoke camera · Paint and thinner store', 'fire_cam', 'A'],
      ['ZN-STORES', 'Zone · Stores and dispatch', 'zone', 'B']] }] },
    { id: 'gates', name: 'Gates', lines: [{ id: 'gate-complex', name: 'Gate 2 time office and Gate 3 material gate', assets: [
      ['CAM-GT-01', 'Crowd camera · Gate 2 time office turnstiles', 'crowd_cam', 'A'], ['CAM-GT-02', 'Gate camera · Gate 3 material gate', 'gate_cam', 'A'],
      ['ZN-GATE', 'Zone · Gate complex', 'zone', 'B']] }] },
    { id: 'perimeter', name: 'Perimeter and yard', lines: [{ id: 'boundary', name: 'Boundary fence and scrap yard', assets: [
      ['CAM-PM-01', 'Perimeter camera · North fence, transformer yard', 'perimeter_cam', 'B'], ['CAM-PM-02', 'Perimeter camera · East fence, scrap yard', 'perimeter_cam', 'A'],
      ['ZN-YARD', 'Zone · Scrap and finished-goods yard', 'zone', 'B']] }] },
    { id: 'vision-system', name: 'Vision system', lines: [{ id: 'server-room', name: 'Security control room', assets: [
      ['EDGE-01', 'Edge AI server · I/O Vision analytics', 'edge', 'A'], ['NVR-01', 'VMS and NVR cluster', 'nvr', 'A']] }] },
  ],
  kpis: [
    { id: 'ppe', name: 'PPE compliance', unit: '%', group: 'quality', base: 88.4, cur: 96.8, target: 99, better: 'up', dec: 1, lakh: 0, owner: 'EHS head' },
    { id: 'vpk', name: 'Violations per 1,000 man-hours', unit: '', group: 'quality', base: 14.2, cur: 5.6, target: 3.0, better: 'down', dec: 1, lakh: 0, owner: 'EHS head' },
    { id: 'repeat', name: 'Repeat violations (same group and rule in 7 days)', unit: '/week', group: 'quality', base: 64, cur: 21, target: 10, better: 'down', dec: 0, lakh: 0, owner: 'Shop safety officers' },
    { id: 'mtta', name: 'Mean time to acknowledge an alert', unit: 'min', group: 'maintenance', base: 38, cur: 6.5, target: 3, better: 'down', dec: 1, lakh: 21, owner: 'Shift safety officer' },
    { id: 'intr', name: 'Restricted-zone intrusions', unit: '/week', group: 'quality', base: 23, cur: 7, target: 2, better: 'down', dec: 0, lakh: 0, owner: 'Press shop manager' },
    { id: 'nm', name: 'Near misses (forklift and machine)', unit: '/month', group: 'maintenance', base: 26, cur: 11, target: 5, better: 'down', dec: 0, lakh: 17, owner: 'Stores and logistics head' },
    { id: 'uptime', name: 'Camera uptime', unit: '%', group: 'energy', base: 93.5, cur: 99.2, target: 99.5, better: 'up', dec: 1, lakh: 6, owner: 'Security systems engineer' },
    { id: 'far', name: 'False alert rate', unit: '%', group: 'energy', base: 18.0, cur: 4.2, target: 3.0, better: 'down', dec: 1, lakh: 14, owner: 'Security systems engineer' },
    { id: 'ltifr', name: 'Lost-time injury frequency rate (per million man-hours)', unit: '', group: 'cost', base: 0.82, cur: 0.31, target: 0.10, better: 'down', dec: 2, lakh: 86, owner: 'Plant head' },
    { id: 'contr', name: 'Contractor compliance', unit: '%', group: 'cost', base: 79.0, cur: 93.5, target: 97, better: 'up', dec: 1, lakh: 38, owner: 'Contracts cell' },
  ],
  overview: ['ppe', 'vpk', 'intr', 'mtta', 'ltifr', 'contr'],
  events: [
    { id: 's1', asset: 'CAM-FB-01', tag: 'compliance', kind: 'ramp', startHoursAgo: 120, to: 81, health: 44, rulDays: 7, severity: 'bad', minutesAgo: 9, curve: 1.1,
      title: 'Fabrication bay 2: helmet compliance down to 81 % on night shift, contractor group CG-07', agent: 'PPE Compliance Agent', finding: 'Helmet compliance drop · night shift',
      diagnosis: { title: 'New contractor crew (CG-07, structural welding) working nights without site induction and with no supervisor on the bay', confidence: 0.86,
        points: ['PPE compliance on CAM-FB-01 fell from 96.6 to 81 % in 5 days; the limit is 92 %. No-helmet detections rose from 1.1 to 8.6 per hour.', '84 % of the no-helmet detections are between 22:00 and 06:00. A and B shifts on the same camera stay above 96 %.', 'Access control shows 14 new badges for contractor group CG-07 from 5 days ago; HR records show the site induction pending for 11 of them.', 'Welders remove the helmet to fit the welding shield: 71 % of detections are within 3 m of welding stations W-5 to W-8. The crew was not issued helmet-mounted shields.', 'Mean detection confidence is 0.93 and the camera health is normal, so this is not a false-alert problem.', 'No C-shift safety officer is rostered for the fabrication bay; mean time to acknowledge at night is 41 min against 6 min by day.'],
        reco: 'Stop CG-07 night work on W-5 to W-8 until the 11 pending inductions are done (tomorrow 14:00). Issue 14 helmet-mounted welding shields from stores. Roster a C-shift safety officer for the fabrication bay for two weeks. Send the contractor a compliance notice under contract clause 14.3 with the snapshot evidence (faces blurred).' } },
    { id: 's1b', asset: 'CAM-FB-01', tag: 'helmet_viol', kind: 'ramp', startHoursAgo: 120, to: 8.6, curve: 1.1 },
    { id: 's1c', asset: 'ZN-FAB', tag: 'compliance', kind: 'ramp', startHoursAgo: 120, to: 88.5, curve: 1.1 },
    { id: 's1d', asset: 'ZN-FAB', tag: 'viol_hr', kind: 'ramp', startHoursAgo: 120, to: 12.4, curve: 1.1 },
    { id: 's2', asset: 'CAM-PS-02', tag: 'intrusions', kind: 'ramp', startHoursAgo: 72, to: 2.4, health: 38, rulDays: 3, severity: 'bad', minutesAgo: 4, curve: 1,
      title: 'Press 4 robot cell: 2.4 intrusions per hour into the danger zone while the press is in auto', agent: 'Zone & Intrusion Agent', finding: 'Repeated danger-zone intrusion',
      diagnosis: { title: 'Operators enter the cell through the die-change side to clear blank mis-feeds because the light-curtain reset is on the far side', confidence: 0.84,
        points: ['Intrusions on CAM-PS-02 rose from 0.1 to 2.4 per hour in 3 days; the limit is 1 per hour. Longest dwell inside the zone is 31 s against a 20 s limit.', '26 of 31 intrusions this week are by two anonymous tracks from the same press crew (employee group EG-PS-B), all entering at the die-change gate.', 'Each intrusion follows a robot gripper fault by 20–90 s: the press line PLC logged 34 blank double-feed faults after coil lot change on Monday.', 'The interlocked gate was found bypassed with a spare actuator key on the last safety walk (EHS observation 2291).', 'Similar pattern in March on Press 2 ended in a hand injury (lost time 6 days).'],
        reco: 'Remove the spare actuator key and seal the die-change gate interlock today. Stop auto mode on Press 4 until the de-stacker magnet gap is reset for the new coil lot. Give a toolbox talk to crew EG-PS-B. Lower the intrusion dwell before alert from 5 s to 2 s and wire the alert to the line andon (proposal drafted).' } },
    { id: 's2b', asset: 'CAM-PS-02', tag: 'dwell_s', kind: 'ramp', startHoursAgo: 72, to: 31, curve: 1 },
    { id: 's2c', asset: 'ZN-PRESS', tag: 'near_miss', kind: 'ramp', startHoursAgo: 72, to: 3.7, curve: 1 },
    { id: 's3', asset: 'CAM-GT-01', tag: 'headcount', kind: 'ramp', startHoursAgo: 30, to: 86, health: 58, rulDays: 14, severity: 'warn', minutesAgo: 22, curve: 0.8,
      title: 'Gate 2 time office: 86 people against a limit of 60 at shift change', agent: 'Zone & Intrusion Agent', finding: 'Overcrowding at shift change',
      diagnosis: { title: 'Two of five turnstiles out of service while A-shift exit and B-shift entry overlap in the same 15 minutes', confidence: 0.82,
        points: ['Head count at the Gate 2 turnstile hall reached 86 at 14:02; the area limit is 60. The area stayed above the limit for 17 minutes.', 'Access control shows turnstiles T-3 and T-4 offline since yesterday 09:40 (reader fault), so throughput fell from 55 to 33 people a minute.', 'B-shift entry now peaks at 13:55–14:05 because the contractor bus arrival moved to 13:50; A-shift exit starts at 14:00.', 'Crowd spilled onto the Gate 2 vehicle lane on 3 of the last 4 shift changes; one forklift proximity alert was raised there.', 'The same hall stays below 40 people at the 06:00 and 22:00 changes.'],
        reco: 'Repair turnstiles T-3 and T-4 (CMMS notification raised). Until then open the side wicket gate with a guard and a hand-held reader from 13:45 to 14:20. Move the contractor bus arrival back to 13:35. Lower the head-count alert limit to 50 so the guard is told before the hall is full.' } },
    { id: 's3b', asset: 'CAM-GT-01', tag: 'overcrowd_min', kind: 'ramp', startHoursAgo: 30, to: 17, curve: 0.8 },
    { id: 's3c', asset: 'ZN-GATE', tag: 'occ_pct', kind: 'ramp', startHoursAgo: 30, to: 143, curve: 0.8 },
    { id: 's3d', asset: 'ZN-GATE', tag: 'occupancy', kind: 'ramp', startHoursAgo: 30, to: 104, curve: 0.8 },
    { id: 's4', asset: 'CAM-PM-02', tag: 'breaches', kind: 'ramp', startHoursAgo: 60, to: 1.2, health: 41, rulDays: 2, severity: 'bad', minutesAgo: 47, curve: 1.3,
      title: 'East fence, scrap yard: boundary breach at 02:14 with material passed over the fence', agent: 'Perimeter & Security Agent', finding: 'Perimeter breach with material movement',
      diagnosis: { title: 'Copper and aluminium off-cuts are being passed over the east fence at night at an unlit stretch behind scrap bin 6', confidence: 0.88,
        points: ['CAM-PM-02 logged 3 line crossings and 2 object-over-fence events between 02:10 and 02:31; limits are 0.5 per hour for both.', 'Loitering above 60 s at the same 12 m stretch was detected on 4 of the last 6 nights between 01:30 and 03:00, outside the guard patrol times (01:00 and 03:30).', 'Two fence-line lights (poles EL-14 and EL-15) have been off since 5 days ago; CMMS work order is open. The camera switched to IR and confidence stayed at 0.90.', 'Scrap weighbridge reconciliation (ERP) for non-ferrous bins is short by 410 kg this month, about ₹2.9 L.', 'Gate 3 camera shows no matching unauthorised exit, so the material is leaving over the fence and not through a gate.'],
        reco: 'Post a guard at scrap bin 6 tonight and move the 01:00 and 03:30 patrols to random times. Restore lights EL-14 and EL-15 today. Move the non-ferrous bins inside the caged store. Lower the night loitering time before alert from 120 s to 45 s and route the alert to the security control room siren. Keep the evidence clips for the police complaint.' } },
    { id: 's4b', asset: 'CAM-PM-02', tag: 'material_move', kind: 'ramp', startHoursAgo: 60, to: 0.8, curve: 1.3 },
    { id: 's4d', asset: 'ZN-YARD', tag: 'viol_hr', kind: 'ramp', startHoursAgo: 60, to: 8.3, curve: 1.3 },
    { id: 's4c', asset: 'CAM-PM-02', tag: 'loiter', kind: 'ramp', startHoursAgo: 144, to: 1.8, curve: 1 },
    { id: 's5', asset: 'CAM-ST-01', tag: 'phone_viol', kind: 'ramp', startHoursAgo: 240, to: 4.3, health: 55, rulDays: 10, severity: 'warn', minutesAgo: 65, curve: 1,
      title: 'Stores forklift aisle C: phone use up to 4.3 per hour, forklift proximity alerts rising with it', agent: 'Zone & Intrusion Agent', finding: 'Phone use on forklift aisle',
      diagnosis: { title: 'Pickers read pick lists on personal phones after the handheld scanners were withdrawn for repair', confidence: 0.8,
        points: ['Phone-use detections on CAM-ST-01 rose from 0.7 to 4.3 per hour in 10 days; the limit is 2.5 per hour.', 'Forklift–pedestrian proximity alerts on the same aisle rose from 0.5 to 2.6 per hour; 62 % of them involve a pedestrian who was on the phone in the previous 10 s.', '9 of 12 handheld scanners in stores are with the vendor for battery replacement since 11 days ago (ERP service PO 4500 71822); pick lists are being shared on a messaging app.', 'Three detections this week are of a forklift operator using a phone while the truck was moving.', 'Walkway violations did not rise, so the walkway marking is not the cause.'],
        reco: 'Issue printed pick lists until the scanners return and expedite the service PO. Enforce phone lockers at the stores entrance for aisle C pickers. Counsel the forklift operators (three recorded events). Raise the forklift proximity alert distance from 2.0 to 3.0 m on aisle C and add a blue spot light to forklifts FL-03 and FL-05.' } },
    { id: 's5b', asset: 'CAM-ST-01', tag: 'fork_prox', kind: 'ramp', startHoursAgo: 240, to: 2.6, curve: 1 },
    { id: 's5c', asset: 'ZN-STORES', tag: 'near_miss', kind: 'ramp', startHoursAgo: 240, to: 3.8, curve: 1 },
    { id: 's6', asset: 'CAM-FB-02', tag: 'conf', kind: 'ramp', startHoursAgo: 216, to: 69, health: 36, rulDays: 2, severity: 'warn', minutesAgo: 130, curve: 1.2,
      title: 'CAM-FB-02 grinding bay: detection confidence down to 0.69, lens is dirty', agent: 'Vision System Health Agent', finding: 'Dirty lens · low confidence',
      diagnosis: { title: 'Grinding dust on the camera dome; the air-purge line to the housing is shut', confidence: 0.9,
        points: ['Mean detection confidence on CAM-FB-02 fell from 0.93 to 0.69 in 9 days; the limit is 0.85. Frame rate and latency are normal, so the stream and the server are healthy.', 'Image sharpness (Laplacian variance) fell by 58 % and contrast by 31 % over the same days; the other grinding-bay camera is unchanged.', 'Alerts marked false by safety officers on this camera rose from 4 to 23 %; the PPE compliance it reports (95.8 %) is no longer reliable.', 'The lens-cleaning checklist was last filled 34 days ago; the plan is every 14 days in dusty bays.', 'The compressed-air purge valve for the housing was closed during a line repair 10 days ago.'],
        reco: 'Clean the dome and reopen the air-purge valve today (15 min, lift permit needed). Hold CAM-FB-02 alerts as "review before notify" until confidence is back above 0.88. Move the grinding bay cameras to a 7-day cleaning interval. Re-check ten alerts after cleaning.' } },
    { id: 's6b', asset: 'CAM-FB-02', tag: 'uptime', kind: 'ramp', startHoursAgo: 216, to: 97.6, curve: 1.2 },
  ],
  cost: {
    unitLabel: '₹/man-hour', budget: 7.2,
    elements: [['Lost-time injuries (wages, medical, lost output)', 2.10], ['Security patrol and safety supervision', 1.85], ['Material loss and theft', 1.20], ['PPE issue and replacement', 1.05], ['Property damage (forklift, racks, dies)', 0.80], ['First-aid and minor injuries', 0.42], ['Insurance loading and statutory penalties', 0.38]],
    bridge: [['Scrap yard non-ferrous shortage', 0.36], ['Forklift rack damage, aisle C', 0.18], ['Stop-work on fabrication bay 2 (CG-07)', 0.16], ['Night-shift overtime for safety cover', 0.14], ['Contractor penalty recoveries', -0.10], ['Guard patrols replaced by camera alerts', -0.16]],
    lines: [['Press shop', 99.5, 96.8, 97.4, 'Press 4 robot cell intrusions'], ['Fabrication bay', 98.1, 88.6, 88.5, 'CG-07 night shift helmets'], ['Stores and dispatch', 99.3, 93.5, 95.2, 'Phone use on aisle C'],
      ['Gates', 99.6, 95.9, 97.8, 'Gate 2 overcrowding at shift change'], ['Perimeter and yard', 98.8, 90.4, 99.1, 'East fence breach at night']],
    losses: [['Lost-time injury (man-hours lost)', 264], ['Work stopped after danger-zone intrusion', 142], ['Investigation and counselling', 118], ['Gate congestion at shift change', 96], ['Forklift near-miss stand-downs', 61], ['First-aid cases', 38]],
  },
  quality: {
    defects: [['Helmet not worn', 412], ['Walking outside marked walkway', 351], ['Safety vest missing', 286], ['Mobile phone use', 228], ['Gloves missing', 174], ['Goggles / face shield missing', 139], ['Safety shoes missing', 96],
      ['Forklift–pedestrian proximity', 52], ['Overcrowding above head-count limit', 44], ['Restricted-zone intrusion', 31], ['Harness not worn at height', 18], ['Boundary breach / loitering at fence', 9], ['Smoke or fire', 2]],
    spc: { asset: 'CAM-PS-01', tag: 'compliance', name: 'Press line A PPE compliance (hourly)', lsl: 92, usl: 100 }, inspect: null,
  },
  energy: { contractKVA: 15, scale: 1, meter: ['EDGE-01', 'power_kw'],
    areas: [['GPU inference servers', 44], ['VMS / NVR and storage', 21], ['PoE cameras and IR illuminators', 19], ['Network switches and fibre', 7], ['Server room cooling', 9]],
    utilities: [['EDGE-01', 'gpu_util'], ['EDGE-01', 'latency'], ['EDGE-01', 'streams'], ['NVR-01', 'cams_online'], ['NVR-01', 'storage_pct'], ['NVR-01', 'bitrate']] },
  maintenance: { spotlight: 'CAM-PS-02' },
  approvals: [
    { id: 'a1', from: 'Zone & Intrusion Agent', minutesAgo: 3, title: 'Approve change: Press 4 intrusion alert dwell 5 s → 2 s and link to line andon', policy: 'P-02',
      table: [['Camera', 'CAM-PS-02 · Press 4 robot cell'], ['Change', 'Dwell before alert 5 s → 2 s · alert to andon and shift officer'], ['Evidence', '31 intrusions this week, longest dwell 31 s'], ['Risk', 'About 3 more alerts a shift; no change to the machine interlock']], prompt: 'Why are intrusions rising at the Press 4 robot cell?' },
    { id: 'a2', from: 'PPE Compliance Agent', minutesAgo: 8, title: 'Approve contractor notice: CG-07 night-shift helmet non-compliance (clause 14.3)', policy: 'P-05',
      table: [['Contractor group', 'CG-07 · structural welding (14 badges)'], ['Finding', 'Helmet compliance 81 % on night shift, 5 days'], ['Action', 'Stop work on W-5 to W-8 until induction; issue welding shields'], ['Evidence', '46 snapshots, faces blurred, anonymous track IDs']], prompt: 'Why did helmet compliance drop in fabrication bay 2?' },
    { id: 'a3', from: 'Vision System Health Agent', minutesAgo: 120, title: 'Approve WO 4300 5127 · CAM-FB-02 dome cleaning and air-purge restore', policy: 'P-03',
      table: [['Equipment', 'CAM-FB-02 · Grinding and fettling bay'], ['Job', 'Clean dome, reopen purge valve, focus check'], ['Window', 'Today B shift tea break · scissor lift permit'], ['Cost', '₹3,200']], prompt: 'Why is CAM-FB-02 detection confidence low?' },
  ],
  docs: [
    { id: 'd1', name: 'Site PPE matrix and zone rules · Hosur Works', type: 'SOP', obj: 'All zones', pages: 18, cited: 31, pass: [['Helmet, safety shoes and high-visibility vest are mandatory in all production and yard zones. Welding and grinding bays also need gloves and a face shield or goggles.', 'Table 2'], ['Pedestrians shall stay inside the green marked walkway. Mobile phones shall not be used while walking in a production zone or while operating a vehicle or machine.', 'Clause 6.4']] },
    { id: 'd2', name: 'Machine safeguarding standard · presses and robot cells', type: 'Standard', obj: 'CAM-PS-02, ZN-PRESS', pages: 44, cited: 12, pass: [['No person shall enter the robot cell or the press die area in automatic mode. Entry needs lock-out and the trapped-key interlock.', 'Section 5.2'], ['Spare actuator keys for interlocked gates shall be held only by the maintenance head.', 'Section 5.6']] },
    { id: 'd3', name: 'Contractor safety management procedure', type: 'SOP', obj: 'Contractor groups', pages: 27, cited: 16, pass: [['No contract worker shall start work before the site safety induction is recorded in the contractor management system.', 'Clause 4.1'], ['Three recorded PPE non-compliances by one contractor group in 7 days lead to a written notice and a penalty under contract clause 14.3.', 'Clause 9.3']] },
    { id: 'd4', name: 'Video analytics privacy and data-retention policy', type: 'Policy', obj: 'EDGE-01, NVR-01', pages: 9, cited: 22, pass: [['Faces are blurred on the edge server before a snapshot is stored or sent. People are shown as anonymous track IDs and as employee or contractor groups; no face recognition is used.', 'Clause 3.1'], ['Evidence snapshots are kept 90 days and raw video 30 days. Un-blurred video may be opened only by the EHS head and the security head together, with a recorded reason.', 'Clause 5.2']] },
    { id: 'd5', name: 'Security manual · perimeter, gates and material movement', type: 'SOP', obj: 'CAM-PM-01, CAM-PM-02, CAM-GT-02', pages: 36, cited: 9, pass: [['Material shall leave only through Gate 3 with a gate pass matched to the ERP delivery or scrap sale order.', 'Clause 7.1'], ['Guard patrol times on the boundary shall be varied each night and logged.', 'Clause 4.5']] },
    { id: 'd6', name: 'RCA 2025-03 · Press 2 hand injury during blank clearing', type: 'Past RCA', obj: 'ZN-PRESS', pages: 12, cited: 7, pass: [['The operator entered the die area in auto mode through a bypassed gate to clear a double blank. Root cause: de-stacker magnet gap not reset after coil lot change.', 'p. 4'], ['Action: seal interlocks, reset magnet gap at every lot change, alert on any entry into the cell in auto mode.', 'p. 9']] },
  ],
  skills: [
    { id: 'ppe-compliance', name: 'PPE compliance analysis', pack: 'Faclon · I/O Vision', ver: '2.4', steps: ['Read helmet and PPE detections by camera, zone and shift.', 'Split by employee and contractor group (anonymous IDs).', 'Compare with the zone PPE matrix.', 'Find the crew, time and location behind a drop.', 'Draft the notice or toolbox talk.'] },
    { id: 'zone-intrusion', name: 'Zone, walkway and crowd rules', pack: 'Faclon · I/O Vision', ver: '2.1', steps: ['Read intrusion, walkway, phone-use and head-count events.', 'Check machine state and access-control data at the same time.', 'Group repeat events by location and group.', 'Grade risk and propose a rule or layout change.'] },
    { id: 'perimeter-security', name: 'Perimeter breach and material movement', pack: 'Faclon · I/O Vision', ver: '1.7', steps: ['Read line crossings, loitering and object-over-fence events.', 'Match with guard patrol log and lighting status.', 'Reconcile with gate passes and weighbridge data in ERP.', 'Save the evidence clip and alert the control room.'] },
    { id: 'camera-health', name: 'Camera and model health', pack: 'Faclon · I/O Vision', ver: '1.5', steps: ['Read confidence, sharpness, frame rate, latency and uptime.', 'Separate lens, lighting, network and server causes.', 'Check false-alert feedback from safety officers.', 'Draft the cleaning or repair work order.'] },
    { id: 'incident-evidence', name: 'Violation evidence pack', pack: 'Faclon · I/O Vision', ver: '1.3', steps: ['Collect the snapshot and a 20 s clip with faces blurred.', 'Add rule, zone, time, group and similar past events.', 'Route to the zone owner for acknowledgement.', 'Log the action taken in the EHS system.'] },
    { id: 'daily-safety-report', name: 'Trinetra daily safety report', pack: 'Private · Trinetra', ver: '1.1', steps: ['Compliance and violations per 1,000 man-hours by zone and shift.', 'Open alerts and time to acknowledge.', 'Contractor group ranking.', 'Camera health.', 'Send by email at 07:30 IST.'] },
  ],
  schedules: [
    ['Daily safety and compliance report', 'Report', 'Daily Safety Report Agent', 'Daily · 07:30 IST', 'Plant head, EHS, shop managers, security (14)'],
    ['Contractor compliance scorecard', 'Excel', 'Contractor Safety Agent', 'Weekly · Mon 09:00', 'Contracts cell, contractor supervisors (9)'],
    ['Camera and model health report', 'Report', 'Vision System Health Agent', 'Weekly · Mon 10:00', 'Security systems, IT (4)'],
    ['Monthly safety committee review', 'Deck', 'Daily Safety Report Agent', 'Monthly · 2nd 11:00', 'Safety committee (12)'],
    ['Perimeter and gate events log', 'Excel', 'Perimeter & Security Agent', 'Daily · 06:15 IST', 'Security head, admin (3)'],
  ],
  workflows: [
    ['PPE violation to action', [['Trigger', 'No-helmet or PPE detection above 0.80 confidence for 3 s'], ['Agent', 'PPE Compliance · evidence pack, faces blurred'], ['Action', 'App and SMS alert to zone safety officer'], ['Action', 'EHS system · log acknowledgement and action']]],
    ['Danger-zone intrusion', [['Trigger', 'Person inside robot cell or press zone in auto mode'], ['Agent', 'Zone & Intrusion · check machine state and repeat pattern'], ['Action', 'Line andon and shift officer alert within 2 s'], ['Approval', 'Press shop manager for rule changes']]],
    ['Perimeter breach at night', [['Trigger', 'Line crossing, object over fence or loitering above limit'], ['Agent', 'Perimeter & Security · save clip, match patrol log'], ['Action', 'Control room siren and guard dispatch'], ['Action', 'ERP · flag weighbridge reconciliation']]],
    ['Camera health to work order', [['Trigger', 'Confidence below 0.85 or uptime below 97 % for 24 h'], ['Agent', 'Vision System Health · find cause'], ['Approval', 'Security systems engineer'], ['Action', 'CMMS · cleaning or repair work order']]],
  ],
  agents: makeAgents('safety', [
    { key: 'ppe-compliance', name: 'PPE Compliance Agent', domain: 'quality', version: '2.4.0', uns: UNS, instructions: 'Watch helmet, vest, gloves, goggles, harness and safety-shoe compliance by camera, zone, shift and employee or contractor group. People are anonymous track IDs; never try to identify a person. Find the crew, time and place behind a drop and draft the action.',
      skills: ['ppe-compliance', 'incident-evidence'], tools: [...T, 'hr.get_contractor_groups', 'ehs.create_observation'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'compliance < 92' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-05', 'P-06', 'P-07'], canCall: ['safety.contractor-safety'] },
    { key: 'zone-intrusion', name: 'Zone & Intrusion Agent', domain: 'process', version: '2.1.0', uns: UNS, instructions: 'Watch restricted and machine danger zones, marked walkways, phone use, forklift–pedestrian proximity and head count against area limits. Link each pattern to machine state and access-control data and propose rule or layout changes.',
      skills: ['zone-intrusion', 'incident-evidence'], tools: [...T, 'access.get_turnstile_status', 'ehs.create_observation'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'intrusions > 1 or headcount > limit' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-02'] },
    { key: 'perimeter-security', name: 'Perimeter & Security Agent', domain: 'process', version: '1.7.0', uns: UNS, instructions: 'Watch the boundary fence, yards and gates for line crossings, loitering, material passed over the fence and material leaving without a gate pass. Reconcile with ERP gate passes and weighbridge data and keep evidence clips.',
      skills: ['perimeter-security'], tools: ['plantdb.get_tag_history', 'plantdb.diagnose_asset', 'plantdb.list_messages', 'erp.get_gate_passes', 'msg.send_sms'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'breaches > 0.5 or material_move > 0.5' }] },
    { key: 'vision-health', name: 'Vision System Health Agent', domain: 'maintenance', version: '1.5.0', uns: UNS, instructions: 'Watch camera uptime, frame rate, detection confidence, image sharpness, inference latency and GPU load. Separate lens, lighting, network and server causes and draft cleaning or repair work orders.',
      skills: ['camera-health'], tools: [...T, 'cmms.create_work_order'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'conf < 85 or uptime < 97' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-03'] },
    { key: 'contractor-safety', name: 'Contractor Safety Agent', domain: 'cost', version: '1.2.0', uns: UNS, instructions: 'Rank contractor groups by violations per 1,000 man-hours and repeat violations, check induction and permit records in the contractor management system, and draft notices and penalty recoveries under the contract.',
      skills: ['ppe-compliance'], tools: ['plantdb.get_kpis', 'plantdb.get_kpi_trend', 'plantdb.get_quality', 'hr.get_contractor_groups', 'hr.get_induction_status'], triggers: [{ type: 'prompt' }, { type: 'schedule', cron: '0 9 * * 1' }] },
    { key: 'daily-report', name: 'Daily Safety Report Agent', domain: 'reports', version: '1.1.0', uns: UNS, instructions: 'Write the daily safety report: compliance and violations per 1,000 man-hours by zone and shift, open alerts and time to acknowledge, contractor ranking and camera health.',
      skills: ['daily-safety-report'], tools: ['plantdb.get_kpis', 'plantdb.get_quality', 'plantdb.get_production', 'plantdb.list_messages', 'msg.send_email'], triggers: [{ type: 'schedule', cron: '30 7 * * *' }, { type: 'prompt' }], autonomy: 'act' },
  ]),
  suggestions: ['What needs my attention on site safety today?', 'Why did helmet compliance drop on CAM-FB-01 at night?', 'Why are intrusions rising at the Press 4 robot cell (CAM-PS-02)?', 'What happened at the east fence (CAM-PM-02) last night?', 'Which contractor groups have the most repeat violations?', 'Write the daily safety report with PPE compliance and violations per 1,000 man-hours'],
  sources: {
    vms: { name: 'CCTV VMS and NVR cluster', kind: 'OT · Video', via: 'RTSP / ONVIF', detail: '182 existing IP cameras (2–4 MP), 48 streams analysed; no new cameras for phase 1' },
    edge: { name: 'I/O Vision edge AI server', kind: 'OT · Edge AI', via: 'I/O Connect · MQTT/TLS', detail: 'On-site GPU server, container-based models; faces blurred before any snapshot leaves the server' },
    access: { name: 'Access control · turnstiles and badges', kind: 'IT · Access control', via: 'REST API', detail: 'Badge in / out, head count by zone, turnstile status' },
    hr: { name: 'HR and contractor management', kind: 'IT · HR', via: 'REST API', detail: 'Shift rosters, contractor groups, induction and permit records (no personal data sent to the vision server)' },
    ehs: { name: 'EHS incident system', kind: 'IT · EHS', via: 'REST API', detail: 'Observations, near misses, injuries, corrective actions (ISO 45001)' },
    erp: { name: 'SAP S/4HANA (MM, SD, PM)', kind: 'IT · ERP', via: 'SAP connector · OData', detail: 'Gate passes, weighbridge, scrap sales, service orders' },
    historian: { name: 'Plant historian', kind: 'IT · Historian', via: 'I/O Connect · REST', detail: 'Every detection count and metric at 1-min resolution; press line PLC state' },
    cmms: { name: 'CMMS · work orders and permits', kind: 'IT · CMMS', via: 'REST API' },
  },
  setpoints: [
    { asset: 'CAM-PS-02', tag: 'dwell_s', name: 'Danger-zone dwell before alert · Press 4 cell', current: 5, recommended: 2, unit: 's', lo: 1, hi: 10, gain: 'Alert 3 s earlier · −60 % long dwells', kpi: 'intr',
      reason: '31 intrusions this week with dwell up to 31 s. A 2 s dwell still filters people walking past the zone edge (median pass-by is 0.8 s).', confidence: 0.85, status: 'proposed' },
    { asset: 'CAM-GT-01', tag: 'headcount', name: 'Head-count alert limit · Gate 2 turnstile hall', current: 60, recommended: 50, unit: 'people', lo: 30, hi: 80, gain: '6 min earlier warning to the gate guard', kpi: 'vpk',
      reason: 'The hall filled from 50 to 86 people in 6 minutes at the last four B-shift changes. An alert at 50 gives the guard time to open the wicket gate.', confidence: 0.8, status: 'proposed' },
    { asset: 'CAM-ST-01', tag: 'fork_prox', name: 'Forklift–pedestrian proximity alert distance · aisle C', current: 2.0, recommended: 3.0, unit: 'm', lo: 1.5, hi: 4.0, gain: '−35 % near misses on aisle C', kpi: 'nm',
      reason: 'Forklift speed on aisle C averages 7 km/h; stopping distance with load is 2.4 m, so a 2.0 m alert comes too late. 3.0 m adds about 4 alerts a shift.', confidence: 0.78, status: 'approved' },
    { asset: 'CAM-PM-02', tag: 'loiter', name: 'Loitering time before alert at fence, night (22:00–06:00)', current: 120, recommended: 45, unit: 's', lo: 20, hi: 180, gain: 'Guard dispatched 75 s earlier', kpi: 'far',
      reason: 'Night loitering at the east fence lasted 70–110 s before each breach, below the 120 s threshold. A 45 s limit at night adds under one alert a night.', confidence: 0.83, status: 'proposed' },
    { asset: 'CAM-FB-02', tag: 'conf', name: 'Minimum confidence to notify · helmet model', current: 60, recommended: 72, unit: '%', lo: 50, hi: 90, gain: 'False alert rate 4.2 → 3.1 %', kpi: 'far',
      reason: 'Officer feedback on 1,240 alerts shows 71 % of false alerts have confidence between 0.60 and 0.72, against 4 % of true alerts.', confidence: 0.88, status: 'applied' },
  ],
  forms: [
    { id: 'violation-action', name: 'Violation acknowledgement and action record', desc: 'Filled by the zone safety officer for each alert that needs action. People are recorded by group and anonymous ID only.', sections: [
      { title: 'Alert', fields: [
        { id: 'asset', label: 'Camera', type: 'asset', required: true },
        { id: 'when', label: 'Date and time of alert', type: 'datetime', required: true },
        { id: 'rule', label: 'Rule', type: 'select', options: ['Helmet not worn', 'PPE missing (vest, gloves, goggles, shoes)', 'Harness not worn at height', 'Outside marked walkway', 'Restricted-zone intrusion', 'Overcrowding', 'Boundary breach / loitering', 'Mobile phone use', 'Forklift proximity', 'Smoke or fire'], required: true },
        { id: 'shift', label: 'Shift', type: 'radio', options: ['A', 'B', 'C'], required: true }] },
      { title: 'Who', fields: [
        { id: 'group', label: 'Employee or contractor group', type: 'text', placeholder: 'e.g. CG-07 or EG-PS-B', required: true, help: 'Do not write a name. Use the group code from the alert.' },
        { id: 'track', label: 'Anonymous track ID', type: 'text', placeholder: 'P-4F2A' },
        { id: 'valid', label: 'Alert was', type: 'radio', options: ['Correct', 'False alert', 'Not sure'], required: true }] },
      { title: 'Action', fields: [
        { id: 'actions', label: 'Action taken', type: 'checklist', options: ['Stopped the work', 'Counselled on the spot', 'PPE issued', 'Toolbox talk given', 'Contractor supervisor informed', 'Notice / penalty raised', 'Layout or guarding change raised'], required: true },
        { id: 'ack_min', label: 'Time from alert to acknowledgement', type: 'number', unit: 'min' },
        { id: 'remarks', label: 'Remarks', type: 'textarea', placeholder: 'e.g. Welder had no helmet-mounted shield; issued from stores' },
        { id: 'sign', label: 'Safety officer', type: 'signature', required: true }] },
    ] },
    { id: 'camera-health-check', name: 'Camera lens cleaning and health checklist', desc: 'Fortnightly check of analysed cameras (weekly in dusty bays), filled by the security systems technician.', sections: [
      { title: 'Camera', fields: [
        { id: 'asset', label: 'Camera', type: 'asset', required: true },
        { id: 'date', label: 'Date', type: 'date', required: true },
        { id: 'permit', label: 'Height work permit number', type: 'text', placeholder: 'HWP-2231' }] },
      { title: 'Checks', fields: [
        { id: 'checks', label: 'Done', type: 'checklist', options: ['Dome / lens cleaned', 'Air-purge valve open', 'Housing and bracket tight', 'Field of view matches the zone drawing', 'IR illuminator working (night cameras)', 'Cable gland and PoE connector sealed'], required: true },
        { id: 'conf_before', label: 'Detection confidence before', type: 'number', unit: '%' },
        { id: 'conf_after', label: 'Detection confidence after', type: 'number', unit: '%', help: 'Below 85 % after cleaning: raise a work order.' },
        { id: 'view', label: 'Image quality', type: 'rating' }] },
      { title: 'Close-out', fields: [
        { id: 'issue', label: 'Problem found', type: 'select', options: ['None', 'Dust / oil film', 'Out of focus', 'View shifted', 'Glare / low light', 'Network drop', 'Damaged housing'] },
        { id: 'remarks', label: 'Remarks', type: 'textarea' },
        { id: 'sign', label: 'Technician', type: 'signature', required: true }] },
    ] },
    { id: 'near-miss', name: 'Near-miss report', desc: 'Near miss raised by a person or confirmed from a camera alert (forklift proximity, danger-zone entry, falling object).', sections: [
      { title: 'What and where', fields: [
        { id: 'when', label: 'Date and time', type: 'datetime', required: true },
        { id: 'zone', label: 'Zone', type: 'select', options: ['Press shop', 'Fabrication bay', 'Stores and dispatch', 'Gates', 'Perimeter and yard'], required: true },
        { id: 'asset', label: 'Camera that saw it (if any)', type: 'asset' },
        { id: 'type', label: 'Type', type: 'select', options: ['Forklift–pedestrian', 'Entry into machine danger zone', 'Falling or swinging load', 'Slip or trip', 'Work at height', 'Fire or hot work', 'Other'], required: true }] },
      { title: 'Description', fields: [
        { id: 'what', label: 'What happened', type: 'textarea', required: true, placeholder: 'e.g. Picker stepped out of rack C-14 on the phone, forklift FL-03 braked at about 1.5 m' },
        { id: 'severity', label: 'Could have been', type: 'radio', options: ['First aid', 'Lost-time injury', 'Serious injury or fatality'], required: true },
        { id: 'cause', label: 'Likely causes', type: 'checklist', options: ['Rule not followed', 'Guarding or interlock bypassed', 'Poor layout or marking', 'Poor lighting', 'Equipment fault', 'No training / induction'] }] },
      { title: 'Follow-up', fields: [
        { id: 'action', label: 'Immediate action', type: 'textarea' },
        { id: 'owner', label: 'Action owner', type: 'text' },
        { id: 'due', label: 'Due date', type: 'date' },
        { id: 'sign', label: 'Reported by', type: 'signature', required: true }] },
    ] },
  ],
  dashNames: { kpis: 'Safety KPIs', overview: 'Safety overview', maintenance: 'Open risks and camera health', cost: 'Cost of safety and losses', quality: 'Compliance and violations', energy: 'Vision system load' },
  realtime: { title: 'Safety cameras live · Hosur Works', assets: ['CAM-PS-01', 'CAM-PS-02', 'CAM-PS-03', 'CAM-FB-01', 'CAM-FB-02', 'CAM-FB-03', 'CAM-ST-01', 'CAM-GT-01', 'CAM-GT-02', 'CAM-PM-02', 'ZN-GATE', 'EDGE-01'] },
};
