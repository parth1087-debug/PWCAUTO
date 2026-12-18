import { makeAgents, PLANTDB_TOOLS as T } from '../common.js';

/* New Vision Safety: a demo built on REAL camera evidence from Faclon I/O Vision deployments (129 clips and 1,151 number-plate reads,
   see shared/vision/newsafety-evidence.js). The site, the company, camera names and every number that is not read from a clip are
   invented demo data. Suryansh Agrochem & Power is a fictional agrochemical formulation and packing plant with a captive coal-fired
   boiler at Lapanga, Sambalpur, Odisha. The clips decide the story: PPE on drum filling line 2, helmets on the tank farm road,
   lab coats and goggles in the QC lab, night entries into the QC sample store and the diesel yard, the unmanned DCS desk,
   a crowded shift office, speeding tippers on the plant road and the gate log of 208 vehicles. */
const UNS = 'suryansh-agrochem/lapanga';
const HEALTH = [
  ['conf', 'Detection confidence (mean)', '%', 92, 0.8, 0, 85],
  ['fps', 'Frame rate', 'fps', 15, 0.3, 0, 10, undefined, 'vms'],
  ['latency', 'Inference latency', 'ms', 92, 6, 0, 0, 200],
  ['uptime', 'Camera uptime (24 h)', '%', 99.3, 0.15, 0, 97, undefined, 'vms'],
];
const CAM = (label, tags) => ({ label, src: 'edge', tags: [...tags, ...HEALTH] });

export default {
  id: 'newsafety', continuous: true, name: 'New Vision Safety · real evidence clips', industry: 'Computer-vision safety on existing CCTV with real evidence clips · PPE, helmets, lab safety, intrusion, unmanned posts, crowding, fall, fire, speed and ANPR gates',
  company: 'Suryansh Agrochem & Power', companySlug: 'suryansh-agrochem', site: 'Lapanga Works', siteSlug: 'lapanga', location: 'Lapanga industrial area, Sambalpur, Odisha',
  production: { unit: 'man-hours', planPerDay: 11600, label: 'Man-hours worked on site, employees and contractors (access control)', massUnit: 'man-hours' },
  classes: {
    ppe_cam: CAM('PPE camera · safety-gear zone (helmet, goggles, gloves, apron, shoes)', [
      ['ppe_viol', 'PPE kit not complete', '/h', 1.2, 0.35, 0.3, 0, 4], ['compliance', 'PPE compliance', '%', 96.8, 0.5, 0.3, 92], ['people', 'People in view', 'people', 7, 1.2, 2.2]]),
    helmet_cam: CAM('Helmet camera · plant road and tank farm', [
      ['helmet_viol', 'Hard hat not worn', '/h', 0.9, 0.3, 0.3, 0, 3], ['compliance', 'Helmet compliance', '%', 97.2, 0.5, 0.3, 93], ['people', 'People in view', 'people', 5, 1, 1.8]]),
    lab_cam: CAM('Lab camera · lab coat and goggles at the bench', [
      ['lab_viol', 'Lab coat or goggles missing', '/h', 0.8, 0.25, 0.2, 0, 2], ['compliance', 'Lab PPE compliance', '%', 96.5, 0.5, 0.2, 94], ['people', 'People at benches', 'people', 4, 0.8, 1.4]]),
    zone_cam: CAM('Restricted-zone camera · store, server room and yard', [
      ['intrusions', 'Entries into the restricted zone', '/h', 0.08, 0.04, 0, 0, 0.5], ['dwell_s', 'Longest stay inside the zone', 's', 6, 1.5, 0, 0, 30],
      ['after_hours', 'Entries after hours (22:00–06:00), last 24 h', 'count', 0.3, 0.2, 0, 0, 2], ['fall', 'Person-down alerts, last 24 h', 'count', 0, 0.02, 0, 0, 0.5]]),
    post_cam: CAM('Manned-post camera · post must not be empty', [
      ['unmanned_min', 'Minutes the post was empty (last hour)', 'min', 1.5, 0.6, 0.4, 0, 5], ['unmanned_ev', 'Empty-post events above 5 min (24 h)', 'count', 0.4, 0.2, 0, 0, 2], ['people', 'People at the post', 'people', 1.4, 0.3, 0.2]]),
    crowd_cam: CAM('Crowd camera · head count against the room limit', [
      ['headcount', 'Head count in the room', 'people', 3, 0.6, 0.8, 0, 4], ['overcrowd_min', 'Minutes above the limit (last hour)', 'min', 0.6, 0.3, 0, 0, 5]]),
    fire_cam: CAM('Fire and smoke camera', [
      ['smoke_score', 'Smoke or flame score', '%', 4, 0.8, 0, 0, 30], ['people', 'People in view', 'people', 3, 0.7, 1]]),
    speed_cam: CAM('Speed camera · plant road (limit 20 km/h)', [
      ['speed_max', 'Highest vehicle speed (last hour)', 'km/h', 16.5, 1.4, 1.5, 0, 20], ['overspeed', 'Vehicles above 20 km/h', '/h', 0.12, 0.06, 0, 0, 0.5], ['vehicles', 'Vehicles checked', '/h', 14, 2, 4]]),
    anpr: CAM('ANPR gate camera · number-plate reads', [
      ['entries', 'Vehicle entries', '/h', 9.5, 2, 4], ['exits', 'Vehicle exits', '/h', 7, 1.8, 3.5], ['read_rate', 'Plate read rate (valid format)', '%', 97.4, 0.5, 0, 94], ['on_site', 'Vehicles inside (no exit read yet)', 'vehicles', 58, 4, 10]]),
    zone: { label: 'Safety zone · roll-up of its cameras', src: 'edge', tags: [
      ['occupancy', 'Head count in zone', 'people', 120, 8, 30, 0, undefined, 'access'], ['viol_hr', 'Violations per hour, all rules', '/h', 2.6, 0.4, 0.8, 0, 6],
      ['near_miss', 'Near misses (rolling 24 h)', 'events', 0.6, 0.2, 0, 0, 3], ['compliance', 'Zone PPE compliance', '%', 96.6, 0.4, 0.3, 92]] },
    edge: { label: 'Edge AI server · 2 × GPU, container-based analytics', src: 'edge', tags: [
      ['gpu_util', 'GPU utilisation', '%', 58, 3, 6, 0, 90], ['gpu_temp', 'GPU temperature', '°C', 64, 1, 2, 0, 84], ['streams', 'RTSP streams analysed', 'streams', 21, 0.2, 0, 20],
      ['latency', 'Mean inference latency', 'ms', 92, 5, 4, 0, 200], ['drop_pct', 'Frames dropped', '%', 0.5, 0.1, 0, 0, 3]] },
    nvr: { label: 'VMS / NVR recorder · 64 channels', src: 'vms', tags: [
      ['cams_online', 'Cameras online', 'cameras', 96, 0.4, 0, 92], ['storage_pct', 'Storage used', '%', 68, 0.4, 0, 0, 90], ['retention', 'Recording retention', 'days', 30, 0.2, 0, 30]] },
  },
  areas: [
    { id: 'packing', name: 'Formulation and packing', lines: [{ id: 'drum-hall', name: 'Formulation bay and drum filling hall', assets: [
      ['CAM-FM-01', 'PPE camera · Formulation bay mixer platform', 'ppe_cam', 'A'], ['CAM-DF-01', 'PPE camera · Drum filling line 1 (IR at night)', 'ppe_cam', 'B'],
      ['CAM-DF-02', 'PPE camera · Drum filling line 2', 'ppe_cam', 'A'], ['ZN-FP', 'Zone · Formulation and packing', 'zone', 'A']] }] },
    { id: 'tankfarm', name: 'Tank farm and yard', lines: [{ id: 'tf', name: 'Solvent tank farm, tank farm road and diesel yard', assets: [
      ['CAM-TF-01', 'Helmet camera · Tank farm road, barricaded stretch', 'helmet_cam', 'A'], ['CAM-TF-02', 'Helmet camera · Solvent tank T-104 apron', 'helmet_cam', 'A'],
      ['CAM-YD-01', 'Restricted-zone camera · Diesel and LPG yard, main road side', 'zone_cam', 'A'], ['ZN-TF', 'Zone · Tank farm and yard', 'zone', 'A']] }] },
    { id: 'labs', name: 'Laboratories', lines: [{ id: 'qc', name: 'QC and R&D laboratories', assets: [
      ['CAM-QC-01', 'Lab camera · QC wet chemistry benches', 'lab_cam', 'A'], ['CAM-QC-02', 'Lab camera · QC instrument room (HPLC, GC)', 'lab_cam', 'B'],
      ['CAM-QC-03', 'Lab camera · R&D formulation benches', 'lab_cam', 'B'], ['CAM-QC-04', 'Restricted-zone camera · QC sample store', 'zone_cam', 'A'], ['ZN-LAB', 'Zone · Laboratories', 'zone', 'A']] }] },
    { id: 'admin', name: 'Control rooms and admin', lines: [{ id: 'cr', name: 'Utility control room, shift office and admin block', assets: [
      ['CAM-CR-01', 'Manned-post camera · Utility control room DCS desk', 'post_cam', 'A'], ['CAM-CR-02', 'Crowd camera · Production shift office (limit 4)', 'crowd_cam', 'B'],
      ['CAM-AD-01', 'Restricted-zone camera · Server room lobby', 'zone_cam', 'B'], ['CAM-AD-02', 'Fire and smoke camera · Locker room', 'fire_cam', 'B'],
      ['CAM-PK-01', 'Fire and smoke camera · Staff parking lane', 'fire_cam', 'B'], ['ZN-ADM', 'Zone · Control rooms and admin', 'zone', 'B']] }] },
    { id: 'gates', name: 'Gates and roads', lines: [{ id: 'gate', name: 'Gate 1, Gate 2, weighbridge road and plant road', assets: [
      ['ANPR-G1', 'ANPR camera · Gate 1 main gate (lane and plate units)', 'anpr', 'A'], ['ANPR-G2', 'ANPR camera · Gate 2 material gate', 'anpr', 'A'],
      ['ANPR-WB', 'ANPR camera · Weighbridge road', 'anpr', 'B'], ['CAM-RD-01', 'Speed camera · Plant road, tank farm stretch', 'speed_cam', 'A'], ['ZN-GATE', 'Zone · Gates and roads', 'zone', 'B']] }] },
    { id: 'vision-system', name: 'Vision system', lines: [{ id: 'server-room', name: 'Security control room', assets: [
      ['EDGE-01', 'Edge AI server · I/O Vision analytics', 'edge', 'A'], ['NVR-01', 'VMS and NVR cluster', 'nvr', 'A']] }] },
  ],
  kpis: [
    { id: 'ppe', name: 'PPE compliance, packing and plant', unit: '%', group: 'quality', base: 86.0, cur: 93.4, target: 98, better: 'up', dec: 1, lakh: 0, owner: 'EHS head' },
    { id: 'lab', name: 'Lab PPE compliance', unit: '%', group: 'quality', base: 82.0, cur: 90.6, target: 98, better: 'up', dec: 1, lakh: 0, owner: 'QC head' },
    { id: 'vpk', name: 'Violations per 1,000 man-hours', unit: '', group: 'quality', base: 11.8, cur: 6.2, target: 3.0, better: 'down', dec: 1, lakh: 0, owner: 'EHS head' },
    { id: 'intr', name: 'Restricted-zone entries after hours', unit: '/week', group: 'quality', base: 9, cur: 4, target: 1, better: 'down', dec: 0, lakh: 0, owner: 'Security head' },
    { id: 'unman', name: 'Minutes the DCS desk was empty', unit: 'min/week', group: 'maintenance', base: 310, cur: 128, target: 30, better: 'down', dec: 0, lakh: 9, owner: 'Utilities head' },
    { id: 'speed', name: 'Over-speed alerts on plant roads', unit: '/week', group: 'maintenance', base: 9, cur: 3.6, target: 1, better: 'down', dec: 1, lakh: 12, owner: 'Logistics head' },
    { id: 'mtta', name: 'Mean time to acknowledge an alert', unit: 'min', group: 'maintenance', base: 24, cur: 4.8, target: 3, better: 'down', dec: 1, lakh: 14, owner: 'Shift safety officer' },
    { id: 'far', name: 'False alert rate', unit: '%', group: 'energy', base: 16.0, cur: 4.6, target: 3.0, better: 'down', dec: 1, lakh: 6, owner: 'Security systems engineer' },
    { id: 'ltifr', name: 'Lost-time injury frequency rate (per million man-hours)', unit: '', group: 'cost', base: 0.94, cur: 0.38, target: 0.10, better: 'down', dec: 2, lakh: 72, owner: 'Plant head' },
    { id: 'avoided', name: 'Value of incidents avoided', unit: '₹ lakh/yr', group: 'cost', base: 0, cur: 168, target: 240, better: 'up', dec: 0, lakh: 72, owner: 'Plant head' },
  ],
  overview: ['ppe', 'vpk', 'intr', 'mtta', 'unman', 'speed'],
  events: [
    { id: 'ns1', asset: 'CAM-DF-02', tag: 'compliance', kind: 'ramp', startHoursAgo: 96, to: 84, health: 42, rulDays: 5, severity: 'bad', minutesAgo: 7, curve: 1.1,
      title: 'Drum filling line 2: PPE compliance down to 84 % on the evening shift; 11 clips, 9 between 17:20 and 22:14', agent: 'PPE Compliance Agent', finding: 'PPE kit not complete · evening packing crew',
      diagnosis: { title: 'The evening contract packing crew works without goggles and gloves after the PPE counter in stores closes at 17:00', confidence: 0.86,
        points: ['CAM-DF-02 compliance fell from 96.8 to 84 % (limit 92 %). The real clips show 11 alerts on line 2: 5 on 27 Jul between 20:32 and 22:14, 4 on 29 Jul between 17:20 and 21:20, 2 on 1 Aug before 08:00.', '9 of the 11 clips are on B and C shift. Line 1 (CAM-DF-01) has 1 clip and the formulation bay (CAM-FM-01) has 4, all in daylight.', 'Access control shows the evening crew is contractor group CG-04 (drum handling); 6 of its 14 workers joined this month.', 'Stores issue PPE only between 08:00 and 17:00. The goggle and glove bin on the line was empty on both nights in the clips.', 'Confidence is 0.92 and the camera health is normal, so the alerts are real.'],
        reco: 'Put a PPE vending point inside the drum hall for B and C shift. Send the line 2 clips to the CG-04 supervisor and hold a toolbox talk at the 14:00 handover. Route line 2 alerts to the packing supervisor’s phone, not only to the EHS desk. Check compliance after 3 shifts.' } },
    { id: 'ns1b', asset: 'CAM-DF-02', tag: 'ppe_viol', kind: 'ramp', startHoursAgo: 96, to: 6.4, curve: 1.1 },
    { id: 'ns1c', asset: 'ZN-FP', tag: 'compliance', kind: 'ramp', startHoursAgo: 96, to: 89.5, curve: 1.1 },
    { id: 'ns1d', asset: 'ZN-FP', tag: 'viol_hr', kind: 'ramp', startHoursAgo: 96, to: 7.8, curve: 1.1 },
    { id: 'ns2', asset: 'CAM-TF-01', tag: 'helmet_viol', kind: 'ramp', startHoursAgo: 120, to: 3.6, health: 51, rulDays: 9, severity: 'bad', minutesAgo: 18, curve: 1,
      title: 'Tank farm road: 15 no-helmet clips, 12 at the barricaded stretch; the road repair crew crosses without hard hats', agent: 'PPE Compliance Agent', finding: 'Hard hat not worn · tank farm road',
      diagnosis: { title: 'The civil contractor repairing the tank farm road keeps helmets in the site office and crosses the barricade bare-headed', confidence: 0.83,
        points: ['CAM-TF-01 shows 12 no-helmet clips between 2 Jun and 3 Jul, 11 of them during the road repair (2–12 Jun), all between 08:04 and 17:31.', 'CAM-TF-02 at the solvent tank T-104 apron shows 3 more clips on 1 and 3 Jul, between 12:47 and 13:52 (lunch hour).', 'Helmet compliance on CAM-TF-01 is 86 % against a limit of 93 %.', 'The barricade gap faces the canteen path, so people on foot use it as a short cut.'],
        reco: 'Post a helmet check at the barricade gap and keep spare helmets there. Send the contractor a notice with the 12 clips under the safety clause. Close the short cut from the canteen path with a hard barrier until the road is done.' } },
    { id: 'ns2b', asset: 'CAM-TF-01', tag: 'compliance', kind: 'ramp', startHoursAgo: 120, to: 86, curve: 1 },
    { id: 'ns2c', asset: 'ZN-TF', tag: 'compliance', kind: 'ramp', startHoursAgo: 120, to: 91.8, curve: 1 },
    { id: 'ns3', asset: 'CAM-QC-01', tag: 'compliance', kind: 'ramp', startHoursAgo: 72, to: 88, health: 58, rulDays: 12, severity: 'warn', minutesAgo: 34, curve: 0.9,
      title: 'QC lab: lab coat or goggles missing in 20 clips across 3 lab cameras; wet chemistry benches worst with 9', agent: 'Lab Safety Agent', finding: 'Lab coat and goggles · wet chemistry',
      diagnosis: { title: 'Analysts take off goggles at the titration benches and walk in from the instrument room without coats', confidence: 0.8,
        points: ['20 lab safety clips: 9 on CAM-QC-01 (wet chemistry), 5 on CAM-QC-02 (instrument room) and 6 on CAM-QC-03 (R&D).', '14 of the 20 clips are between 3 and 14 Jul, after the new sample load for the kharif season started.', '3 clips are after 21:00, when only one analyst is in the lab.', 'Coat hooks are outside the instrument room door, so analysts walk back to the benches without a coat.'],
        reco: 'Move the coat hooks inside the instrument room. Put prescription safety goggles on order for the 3 analysts who wear glasses. Send bench alerts to the lab in-charge. Review the night sample plan so one analyst is not alone after 21:00.' } },
    { id: 'ns3b', asset: 'CAM-QC-01', tag: 'lab_viol', kind: 'ramp', startHoursAgo: 72, to: 2.6, curve: 0.9 },
    { id: 'ns3c', asset: 'ZN-LAB', tag: 'compliance', kind: 'ramp', startHoursAgo: 72, to: 90.6, curve: 0.9 },
    { id: 'ns4', asset: 'CAM-QC-04', tag: 'intrusions', kind: 'ramp', startHoursAgo: 30, to: 1.6, health: 39, rulDays: 3, severity: 'bad', minutesAgo: 4, curve: 1.2,
      title: 'QC sample store: 6 entries after midnight on 15 Jul (00:11 to 04:34); 19 of 20 intrusion clips on site are at night', agent: 'Zone & Intrusion Agent', finding: 'Night entries · sample store and diesel yard',
      diagnosis: { title: 'The sample store door is left on the latch at night, and the diesel yard is used as a short cut to the main road', confidence: 0.84,
        points: ['CAM-QC-04 has 9 intrusion clips; 6 are on 15 Jul between 00:11 and 04:34 and 1 more at 01:04 on 14 Jul.', 'CAM-YD-01 (diesel and LPG yard) has 9 clips between 4 Jun and 27 Jul, 8 of them between 19:49 and 00:18.', 'The server room lobby (CAM-AD-01) has 2 clips on 14 Jul at 01:02 and 22:38.', '19 of the 20 intrusion clips are between 19:45 and 04:35; the security patrol passes the lab block at 23:00 and 03:00 only.', 'The same yard camera caught a person down on 30 Apr at 13:44 (fall clip); the yard has no man-down check.'],
        reco: 'Fit a badge lock to the sample store and log every entry. Route night intrusion alerts from CAM-QC-04 and CAM-YD-01 to the security control room siren. Fence the diesel yard short cut. Keep the man-down rule on CAM-YD-01 active day and night.' } },
    { id: 'ns4b', asset: 'CAM-QC-04', tag: 'after_hours', kind: 'ramp', startHoursAgo: 30, to: 6, curve: 1.2 },
    { id: 'ns4c', asset: 'CAM-YD-01', tag: 'intrusions', kind: 'ramp', startHoursAgo: 60, to: 0.7, curve: 1 },
    { id: 'ns4d', asset: 'CAM-QC-04', tag: 'dwell_s', kind: 'ramp', startHoursAgo: 30, to: 48, curve: 1.2 },
    { id: 'ns5', asset: 'CAM-CR-01', tag: 'unmanned_min', kind: 'ramp', startHoursAgo: 48, to: 14, health: 55, rulDays: 8, severity: 'warn', minutesAgo: 26, curve: 1,
      title: 'Utility control room: the DCS desk was empty 20 times in 5 weeks; 8 at the 06:00 handover and the evening break', agent: 'Manned Post Agent', finding: 'Unmanned DCS desk',
      diagnosis: { title: 'One boiler operator covers the DCS desk and the field round at handover and at the evening break', confidence: 0.81,
        points: ['CAM-CR-01 has 20 empty-desk clips between 24 Jun and 1 Aug.', '3 are at the 06:00 handover (06:00, 06:05 and 06:21) and 5 in the evening break between 17:53 and 19:36.', 'The desk watches the boiler drum level and the solvent tank farm alarms; a missed alarm can take 10 minutes to reach the field.', 'The roster shows one operator on the desk on B and C shift since 20 Jun.'],
        reco: 'Add a relief operator for 06:00–06:30 and 17:45–19:45. Alert the shift in-charge when the desk is empty for 5 minutes. Repeat the DCS alarms on the shift in-charge’s radio.' } },
    { id: 'ns5b', asset: 'CAM-CR-01', tag: 'unmanned_ev', kind: 'ramp', startHoursAgo: 48, to: 3, curve: 1 },
    { id: 'ns6', asset: 'CAM-RD-01', tag: 'speed_max', kind: 'ramp', startHoursAgo: 40, to: 37.3, health: 47, rulDays: 6, severity: 'bad', minutesAgo: 12, curve: 1,
      title: 'Plant road: 12 vehicles above 20 km/h, up to 37.33 km/h; 10 of 12 at night, mostly shuttle tippers', agent: 'Gate & Vehicle Agent', finding: 'Night speeding · shuttle tippers',
      diagnosis: { title: 'Shuttle tippers on the night coal run to the boiler drive fast on the empty tank farm stretch', confidence: 0.82,
        points: ['The speed camera has 12 over-speed clips from 13 Aug to 4 Sep: from 21.10 to 37.33 km/h against a limit of 20 km/h.', '10 of the 12 are between 21:30 and 06:40. The two fastest (37.33 and 36.72 km/h) are at 22:57 and 00:41.', 'The ANPR gate log (7–9 Sep) shows 18 vehicles with 5 or more visits in 48 hours; the top tipper made 18 visits.', 'Two checked trucks at 9 and 11 km/h show the camera reads slow traffic right too.'],
        reco: 'Send each over-speed clip with the plate to the transporter and add a penalty to the transport contract. Put a speed breaker at the tank farm bend. Show the live speed on a sign at the bend at night.' } },
    { id: 'ns6b', asset: 'CAM-RD-01', tag: 'overspeed', kind: 'ramp', startHoursAgo: 40, to: 0.9, curve: 1 },
    { id: 'ns6c', asset: 'ZN-GATE', tag: 'near_miss', kind: 'ramp', startHoursAgo: 40, to: 2.2, curve: 1 },
    { id: 'ns7', asset: 'CAM-CR-02', tag: 'headcount', kind: 'ramp', startHoursAgo: 20, to: 8, health: 62, rulDays: 14, severity: 'warn', minutesAgo: 52, curve: 0.8,
      title: 'Production shift office: head count up to 8 against a limit of 4; 20 overcrowding clips, 6 on 10 Jun', agent: 'Zone & Intrusion Agent', finding: 'Overcrowding · shift office',
      diagnosis: { title: 'The shift meeting is held in the 4-person shift office next to the solvent area', confidence: 0.78,
        points: ['CAM-CR-02 has 20 overcrowding clips from 1 Jun to 1 Jul; 6 on 10 Jun, 4 on 15 Jun and 3 on 1 Jun.', '16 of the 20 clips are between 08:40 and 15:30, at shift meetings and contractor briefings.', 'The office has one door; the escape plan allows 4 people.'],
        reco: 'Move shift meetings and contractor briefings to the training room. Keep the alert limit at 4 and send it to the production head after 5 minutes.' } },
    { id: 'ns7b', asset: 'CAM-CR-02', tag: 'overcrowd_min', kind: 'ramp', startHoursAgo: 20, to: 12, curve: 0.8 },
  ],
  cost: {
    unitLabel: '₹ per man-hour', budget: 6.4,
    elements: [['Lost-time injuries (wages, medical, lost output)', 1.92], ['Security patrol and safety supervision', 1.64], ['PPE issue and replacement', 0.96], ['Vehicle and property damage', 0.78], ['Fire watch and fire loss', 0.52], ['First-aid and minor injuries', 0.34], ['Insurance loading and statutory penalties', 0.30]],
    bridge: [['Night speeding damage (gate boom, kerb)', 0.14], ['Extra PPE for the evening crew', 0.08], ['Relief operator, DCS desk', 0.11], ['Contractor penalty recoveries', -0.09], ['Guard patrols replaced by camera alerts', -0.18]],
    lines: [['Formulation and packing', 99.3, 92.6, 89.5, 'Drum filling line 2 PPE at night'], ['Tank farm and yard', 98.6, 93.8, 91.8, 'Tank farm road helmets, diesel yard entries'], ['Laboratories', 99.1, 94.0, 90.6, 'Lab coats and goggles'],
      ['Control rooms and admin', 99.5, 95.4, 96.8, 'Unmanned DCS desk, crowded shift office'], ['Gates and roads', 99.2, 96.1, 98.0, 'Night speeding tippers']],
    losses: [['Lost-time injury (man-hours lost)', 212], ['Work stopped after an intrusion or fire alert', 96], ['Investigation and counselling', 84], ['Vehicle incidents on the plant road', 62], ['Unmanned-desk alarm delays', 31], ['First-aid cases', 26]],
  },
  quality: {
    defects: [['PPE kit not complete', 16], ['Hard hat not worn', 15], ['Lab coat or goggles missing', 20], ['Entry into a restricted zone', 20], ['DCS desk unmanned', 20], ['Shift office above head-count limit', 20], ['Vehicle above 20 km/h', 12], ['Person down or loitering', 1], ['Smoke or flame', 3]],
    spc: { asset: 'CAM-DF-02', tag: 'compliance', name: 'Drum filling line 2 PPE compliance (hourly)', lsl: 92, usl: 100 }, inspect: null,
  },
  energy: { contractKVA: 12, scale: 1, meter: ['EDGE-01', 'gpu_util'],
    areas: [['GPU inference servers', 46], ['VMS / NVR and storage', 22], ['PoE cameras and IR lights', 18], ['Network switches', 6], ['Server room cooling', 8]],
    utilities: [['EDGE-01', 'gpu_util'], ['EDGE-01', 'latency'], ['EDGE-01', 'streams'], ['NVR-01', 'cams_online'], ['NVR-01', 'storage_pct']] },
  maintenance: { spotlight: 'CAM-QC-04' },
  approvals: [
    { id: 'a1', from: 'PPE Compliance Agent', minutesAgo: 6, title: 'Approve a PPE vending point in the drum hall and alerts to the packing supervisor', policy: 'P-05',
      table: [['Camera', 'CAM-DF-02 · drum filling line 2'], ['Finding', '84 % compliance; 9 of 11 clips on B and C shift'], ['Action', 'Vending point for goggles and gloves; line 2 alerts to the packing supervisor'], ['Cost', '₹1.8 lakh one time']], prompt: 'Why is PPE compliance low on drum filling line 2?' },
    { id: 'a2', from: 'Zone & Intrusion Agent', minutesAgo: 4, title: 'Approve a badge lock on the QC sample store and night alerts to the control room siren', policy: 'P-02',
      table: [['Cameras', 'CAM-QC-04 sample store · CAM-YD-01 diesel yard'], ['Evidence', '6 entries on 15 Jul from 00:11 to 04:34; 19 of 20 intrusion clips at night'], ['Change', 'Badge lock; alert to the siren 22:00–06:00'], ['Risk', 'About 1 more alert a night']], prompt: 'Who went into the QC sample store at night?' },
    { id: 'a3', from: 'Gate & Vehicle Agent', minutesAgo: 11, title: 'Approve the over-speed notice to the coal transporter and a speed breaker at the tank farm bend', policy: 'P-05',
      table: [['Camera', 'CAM-RD-01 · plant road'], ['Evidence', '12 clips above 20 km/h, top 37.33 km/h; 10 at night'], ['Action', 'Notice with clips and plates; speed breaker'], ['Cost', '₹0.6 lakh']], prompt: 'Which vehicles are speeding on the plant road?' },
  ],
  docs: [
    { id: 'd1', name: 'Site PPE matrix and zone rules · Lapanga Works', type: 'SOP', obj: 'All zones', pages: 16, cited: 28, pass: [['Helmet, safety shoes, goggles and chemical gloves are mandatory in the formulation bay and the drum filling hall on every shift.', 'Table 2'], ['In the laboratories a lab coat and safety goggles are worn at every bench.', 'Clause 7.2']] },
    { id: 'd2', name: 'Manned posts and handover standard', type: 'SOP', obj: 'CAM-CR-01', pages: 8, cited: 11, pass: [['The DCS desk of the utility control room shall never be left empty. A relief operator takes the desk before the desk operator leaves.', 'Clause 3.1']] },
    { id: 'd3', name: 'Plant traffic rules', type: 'SOP', obj: 'CAM-RD-01, ANPR-G1, ANPR-G2', pages: 12, cited: 14, pass: [['Speed limit on all plant roads is 20 km/h, and 10 km/h at the tank farm bend.', 'Clause 4.1'], ['Transporters are charged ₹5,000 for each recorded over-speed after one warning.', 'Clause 9.2']] },
    { id: 'd4', name: 'Video analytics privacy and data-retention policy', type: 'Policy', obj: 'EDGE-01, NVR-01', pages: 9, cited: 18, pass: [['People are shown as anonymous track IDs and employee or contractor groups; no face recognition is used.', 'Clause 3.1'], ['Evidence clips are kept 90 days and number-plate reads 180 days.', 'Clause 5.2']] },
    { id: 'd5', name: 'Contractor safety management procedure', type: 'SOP', obj: 'Contractor groups', pages: 24, cited: 13, pass: [['Three recorded PPE non-compliances by one contractor group in 7 days lead to a written notice and a penalty.', 'Clause 9.3']] },
  ],
  skills: [
    { id: 'ppe-compliance', name: 'PPE and helmet compliance', pack: 'Faclon · I/O Vision', ver: '2.4', steps: ['Read SafeGear and no-helmet clips by camera, zone and shift.', 'Split by employee and contractor group (anonymous IDs).', 'Compare with the zone PPE matrix.', 'Find the crew, time and place behind a drop.', 'Draft the notice or toolbox talk with the clips.'] },
    { id: 'lab-safety', name: 'Lab safety', pack: 'Faclon · I/O Vision', ver: '1.3', steps: ['Read labSafe clips by bench and lab.', 'Match with the lab roster and the sample plan.', 'Find benches and hours with the most misses.', 'Propose layout or roster changes.'] },
    { id: 'zone-intrusion', name: 'Restricted zones, crowding and man-down', pack: 'Faclon · I/O Vision', ver: '2.1', steps: ['Read PBDetect, OCD and SWX clips.', 'Check the time against the patrol log and the work permits.', 'Group repeat entries by zone and hour.', 'Propose a lock, a barrier or a rule change.'] },
    { id: 'manned-post', name: 'Manned posts', pack: 'Faclon · I/O Vision', ver: '1.1', steps: ['Read NSD clips for each post that must be manned.', 'Match with the shift roster and the handover times.', 'Find the gaps and propose relief cover.'] },
    { id: 'gate-vehicle', name: 'ANPR gate and plant road speed', pack: 'Faclon · I/O Vision', ver: '1.4', steps: ['Read every plate read; join reads of one plate within 2 minutes into one pass.', 'Pair passes into entries and exits and find dwell time.', 'Find repeat and shuttle vehicles.', 'Join speed clips with plates and send them to the transporter.'] },
  ],
  schedules: [
    ['Daily safety and evidence report', 'Report', 'Daily Safety Report Agent', 'Daily · 07:30 IST', 'Plant head, EHS, security, shift in-charges (12)'],
    ['Gate and vehicle log', 'Excel', 'Gate & Vehicle Agent', 'Daily · 06:15 IST', 'Logistics head, security head, stores (5)'],
    ['Contractor compliance scorecard', 'Excel', 'PPE Compliance Agent', 'Weekly · Mon 09:00', 'Contracts cell, contractor supervisors (8)'],
    ['Monthly safety committee review', 'Deck', 'Daily Safety Report Agent', 'Monthly · 2nd 11:00', 'Safety committee (11)'],
  ],
  workflows: [
    ['PPE or helmet miss to action', [['Trigger', 'SafeGear or no-helmet detection above 0.80 for 3 s'], ['Agent', 'PPE Compliance · clip, zone, shift and group'], ['Action', 'Alert to the zone supervisor with the clip'], ['Action', 'EHS system · acknowledgement and action']]],
    ['Night entry into a restricted zone', [['Trigger', 'PBDetect entry between 22:00 and 06:00'], ['Agent', 'Zone & Intrusion · clip and patrol log'], ['Action', 'Control room siren and guard dispatch'], ['Approval', 'Security head for lock and rule changes']]],
    ['DCS desk empty', [['Trigger', 'No one at the desk for 5 min'], ['Agent', 'Manned Post · roster and alarms open'], ['Action', 'Call to the shift in-charge']]],
    ['Over-speed on the plant road', [['Trigger', 'Vehicle above 20 km/h'], ['Agent', 'Gate & Vehicle · plate from the ANPR log'], ['Approval', 'Logistics head'], ['Action', 'Notice and clip to the transporter']]],
  ],
  agents: makeAgents('newsafety', [
    { key: 'ppe-compliance', name: 'PPE Compliance Agent', domain: 'quality', version: '2.4.0', uns: UNS, instructions: 'Watch PPE and helmet compliance by camera, zone, shift and contractor group from the SafeGear and no-helmet clips. People are anonymous track IDs; never try to identify a person. Find the crew, time and place behind a drop and draft the action with the clips.',
      skills: ['ppe-compliance'], tools: [...T, 'vision.get_clips', 'hr.get_contractor_groups', 'ehs.create_observation'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'compliance < 92' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-05', 'P-06', 'P-07'] },
    { key: 'lab-safety', name: 'Lab Safety Agent', domain: 'quality', version: '1.3.0', uns: UNS, instructions: 'Watch lab coats and goggles at the benches of the QC and R&D labs, match the misses with the lab roster and the sample plan, and propose changes to the lab in-charge.',
      skills: ['lab-safety'], tools: [...T, 'vision.get_clips', 'lims.get_sample_plan'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'lab compliance < 94' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-06'] },
    { key: 'zone-intrusion', name: 'Zone & Intrusion Agent', domain: 'process', version: '2.1.0', uns: UNS, instructions: 'Watch restricted zones (sample store, server room, diesel yard), head count in small rooms and man-down in the yard. Link each entry to the patrol log and the permits and propose locks, barriers or rule changes.',
      skills: ['zone-intrusion'], tools: [...T, 'vision.get_clips', 'access.get_door_events', 'ehs.create_observation'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'intrusions > 0.5 or headcount > limit' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-02'] },
    { key: 'manned-post', name: 'Manned Post Agent', domain: 'maintenance', version: '1.1.0', uns: UNS, instructions: 'Watch posts that must never be empty, such as the DCS desk. Match empty-post clips with the roster and the handover times and propose relief cover.',
      skills: ['manned-post'], tools: [...T, 'vision.get_clips', 'hr.get_roster'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'unmanned_min > 5' }] },
    { key: 'gate-vehicle', name: 'Gate & Vehicle Agent', domain: 'process', version: '1.4.0', uns: UNS, instructions: 'Read every ANPR plate read at the gates, build entries, exits and dwell time, find repeat and shuttle vehicles, and join speed clips with plates for the transporter.',
      skills: ['gate-vehicle'], tools: ['plantdb.get_tag_history', 'plantdb.list_messages', 'vision.get_clips', 'anpr.get_reads', 'erp.get_gate_passes', 'msg.send_email'], triggers: [{ type: 'prompt' }, { type: 'event', on: 'speed_max > 20' }], autonomy: 'act_with_approval', policies: ['P-01', 'P-05'] },
    { key: 'daily-report', name: 'Daily Safety Report Agent', domain: 'reports', version: '1.1.0', uns: UNS, instructions: 'Write the daily safety report: violations per 1,000 man-hours by zone and shift, the clips of the day, open alerts and time to acknowledge, the gate log and camera health.',
      skills: ['ppe-compliance', 'gate-vehicle'], tools: ['plantdb.get_kpis', 'plantdb.get_quality', 'plantdb.get_production', 'plantdb.list_messages', 'msg.send_email'], triggers: [{ type: 'schedule', cron: '30 7 * * *' }, { type: 'prompt' }], autonomy: 'act' },
  ]),
  suggestions: ['What needs my attention on site safety today?', 'Why is PPE compliance low on drum filling line 2?', 'Who went into the QC sample store at night?', 'Which vehicles are speeding on the plant road?', 'How long do trucks stay inside the plant?', 'Write the daily safety report with the clips of the day'],
  sources: {
    vms: { name: 'CCTV VMS and NVR cluster', kind: 'OT · Video', via: 'RTSP / ONVIF', detail: '96 existing IP cameras, 21 streams analysed; no new cameras except the ANPR and speed units' },
    edge: { name: 'I/O Vision edge AI server', kind: 'OT · Edge AI', via: 'I/O Connect · MQTT/TLS', detail: 'On-site GPU server; SafeGear, labSafe, PBDetect, NSD, OCD, SWX, fire and smoke, speed and ANPR models; clips to the evidence store' },
    access: { name: 'Access control · turnstiles and doors', kind: 'IT · Access control', via: 'REST API', detail: 'Badge in and out, head count by zone, door events' },
    hr: { name: 'HR and contractor management', kind: 'IT · HR', via: 'REST API', detail: 'Shift rosters, contractor groups, induction records' },
    ehs: { name: 'EHS incident system', kind: 'IT · EHS', via: 'REST API', detail: 'Observations, near misses, injuries, corrective actions' },
    erp: { name: 'SAP S/4HANA (MM, SD)', kind: 'IT · ERP', via: 'SAP connector · OData', detail: 'Gate passes, weighbridge tickets, transport contracts' },
    historian: { name: 'Plant historian', kind: 'IT · Historian', via: 'I/O Connect · REST', detail: 'Every detection count at 1-min resolution' },
  },
  setpoints: [
    { asset: 'CAM-CR-01', tag: 'unmanned_min', name: 'Empty DCS desk before alert', current: 10, recommended: 5, unit: 'min', lo: 2, hi: 15, gain: 'Shift in-charge called 5 min earlier', kpi: 'unman',
      reason: '8 of 20 empty-desk events were at the handover or the evening break and lasted more than 5 minutes.', confidence: 0.83, status: 'proposed' },
    { asset: 'CAM-QC-04', tag: 'dwell_s', name: 'Stay inside the sample store before night alert', current: 30, recommended: 5, unit: 's', lo: 2, hi: 60, gain: 'Guard sent 25 s earlier', kpi: 'intr',
      reason: 'No one has a reason to be in the store between 22:00 and 06:00; the night entries on 15 Jul lasted 40–60 s.', confidence: 0.86, status: 'proposed' },
    { asset: 'CAM-RD-01', tag: 'speed_max', name: 'Over-speed alert limit, tank farm stretch', current: 25, recommended: 20, unit: 'km/h', lo: 10, hi: 30, gain: '−60 % over-speed alerts in 4 weeks', kpi: 'speed',
      reason: 'The site rule is 20 km/h; at 25 km/h 5 of the 12 clips would not have alerted.', confidence: 0.8, status: 'approved' },
  ],
  forms: [
    { id: 'violation-action', name: 'Alert acknowledgement and action record', desc: 'Filled by the zone safety officer for each alert that needs action. People are recorded by group and anonymous ID only.', sections: [
      { title: 'Alert', fields: [
        { id: 'asset', label: 'Camera', type: 'asset', required: true },
        { id: 'when', label: 'Date and time of the clip', type: 'datetime', required: true },
        { id: 'rule', label: 'Rule', type: 'select', options: ['PPE kit not complete', 'Hard hat not worn', 'Lab coat or goggles missing', 'Entry into a restricted zone', 'Post unmanned', 'Overcrowding', 'Person down or loitering', 'Smoke or flame', 'Over-speed'], required: true },
        { id: 'shift', label: 'Shift', type: 'radio', options: ['A', 'B', 'C'], required: true }] },
      { title: 'Action', fields: [
        { id: 'valid', label: 'The clip shows', type: 'radio', options: ['A real violation', 'A false alert', 'Not sure'], required: true },
        { id: 'actions', label: 'Action taken', type: 'checklist', options: ['Stopped the work', 'Counselled on the spot', 'PPE issued', 'Toolbox talk given', 'Contractor supervisor told', 'Notice raised', 'Guard sent'], required: true },
        { id: 'ack_min', label: 'Time from alert to acknowledgement', type: 'number', unit: 'min' },
        { id: 'sign', label: 'Safety officer', type: 'signature', required: true }] },
    ] },
    { id: 'vehicle-speed-notice', name: 'Over-speed notice to the transporter', desc: 'Raised by security for each over-speed clip, with the plate from the ANPR log.', sections: [
      { title: 'Vehicle', fields: [
        { id: 'plate', label: 'Number plate', type: 'text', placeholder: 'OD15AC0531', required: true },
        { id: 'speed', label: 'Speed', type: 'number', unit: 'km/h', required: true },
        { id: 'when', label: 'Date and time', type: 'datetime', required: true },
        { id: 'transporter', label: 'Transporter', type: 'text', required: true }] },
      { title: 'Notice', fields: [
        { id: 'step', label: 'Step', type: 'radio', options: ['First warning', 'Penalty ₹5,000', 'Driver barred for 7 days'], required: true },
        { id: 'sign', label: 'Security head', type: 'signature', required: true }] },
    ] },
    { id: 'manned-post-check', name: 'Manned post handover check', desc: 'Filled at each handover of the DCS desk.', sections: [
      { title: 'Handover', fields: [
        { id: 'when', label: 'Date and time', type: 'datetime', required: true },
        { id: 'shift', label: 'Shift taking over', type: 'radio', options: ['A', 'B', 'C'], required: true },
        { id: 'checks', label: 'Checks', type: 'checklist', options: ['Relief at the desk before the outgoing operator left', 'Open DCS alarms read out', 'Boiler drum level in band', 'Tank farm alarms clear'], required: true },
        { id: 'sign', label: 'Incoming operator', type: 'signature', required: true }] },
    ] },
  ],
  dashNames: { kpis: 'Safety KPIs', overview: 'Safety overview', maintenance: 'Open risks and camera health', cost: 'Cost of safety and losses', quality: 'Violations by rule', energy: 'Vision system load' },
  realtime: { title: 'Safety cameras live · Lapanga Works', assets: ['CAM-DF-02', 'CAM-TF-01', 'CAM-QC-01', 'CAM-QC-04', 'CAM-YD-01', 'CAM-CR-01', 'CAM-CR-02', 'CAM-RD-01', 'ANPR-G1', 'ANPR-G2', 'ZN-FP', 'EDGE-01'] },
};
