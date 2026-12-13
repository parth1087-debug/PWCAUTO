/* Vision safety ontology: how cameras, zones and the vision system relate, on top of the ISA-95 tree. [from, relation, to, note]. */
import { S, I, C } from './_h.js';
const cams = { 'ZN-PRESS': ['CAM-PS-01', 'CAM-PS-02', 'CAM-PS-03'], 'ZN-FAB': ['CAM-FB-01', 'CAM-FB-02', 'CAM-FB-03'], 'ZN-STORES': ['CAM-ST-01', 'CAM-ST-02'], 'ZN-GATE': ['CAM-GT-01', 'CAM-GT-02'], 'ZN-YARD': ['CAM-PM-01', 'CAM-PM-02'] };
export const RELATIONS = [
  ...Object.entries(cams).flatMap(([z, list]) => list.map(c => I(c, z, 'watches the zone'))),
  ...Object.values(cams).flat().map(c => S(c, 'NVR-01', 'RTSP video stream')),
  ...Object.values(cams).flat().map(c => S(c, 'EDGE-01', 'frames for AI detection')),
  S('EDGE-01', 'NVR-01', 'events and clips to the VMS'),
  C('CAM-FB-02', 'EDGE-01', 'dirty lens: detection confidence 0.69'), C('CAM-FB-01', 'ZN-FAB', 'helmet compliance 81 % on night shift, contractor group CG-07'),
  C('CAM-PS-02', 'ZN-PRESS', '2.4 intrusions per hour into the robot cell in auto'), C('CAM-GT-01', 'ZN-GATE', '86 people against 60 at shift change'),
  C('CAM-PM-02', 'ZN-YARD', 'boundary breach with material passed over the fence'), C('CAM-ST-01', 'ZN-STORES', 'phone use near forklifts: proximity alerts rising'),
];
