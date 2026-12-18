/* New Vision Safety (Suryansh Agrochem & Power, Lapanga Works): cameras, zones and use cases of the demo site, and the
   analysis of the real evidence in newsafety-evidence.js. The clips and plate reads are real; the site, names and zones are demo data. */
import { CLIPS, ANPR, ANPR_BASE, ANPR_PRE, ANPR_SUF, PLATES } from './newsafety-evidence.js';

export { CLIPS, PLATES };
export const IST = 5.5 * 3600e3;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = t => new Date(t + IST);
export const hm = t => { const d = ist(t); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
export const hms = t => { const d = ist(t); return `${hm(t)}:${String(d.getUTCSeconds()).padStart(2, '0')}`; };
export const dmy = t => { const d = ist(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const dm = t => { const d = ist(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
export const hourOf = t => ist(t).getUTCHours();
/** Shift of a time: A 06–14, B 14–22, C 22–06 (IST). */
export const shiftOf = t => { const h = hourOf(t); return h >= 6 && h < 14 ? 'A' : h >= 14 && h < 22 ? 'B' : 'C'; };

/* ---------------- zones and cameras ---------------- */
export const ZONES = {
  fp: { name: 'Formulation and packing', short: 'Packing' },
  tf: { name: 'Tank farm and yard', short: 'Tank farm' },
  lab: { name: 'QC and R&D laboratories', short: 'Labs' },
  adm: { name: 'Control rooms and admin', short: 'Admin' },
  gate: { name: 'Gates and plant roads', short: 'Gates' },
};
/** Demo camera: name, zone, what it watches, position on the site plan (x, y in plan units, 880 × 590). */
export const CAMS = {
  'CAM-FM-01': { name: 'Formulation bay · mixer platform', zone: 'fp', x: 365, y: 95 },
  'CAM-DF-01': { name: 'Drum filling hall · line 1 (IR at night)', zone: 'fp', x: 480, y: 150 },
  'CAM-DF-02': { name: 'Drum filling hall · line 2', zone: 'fp', x: 585, y: 150 },
  'CAM-TF-01': { name: 'Tank farm road · barricaded stretch', zone: 'tf', x: 705, y: 300 },
  'CAM-TF-02': { name: 'Solvent tank T-104 apron', zone: 'tf', x: 800, y: 120 },
  'CAM-YD-01': { name: 'Diesel and LPG yard · main road side', zone: 'tf', x: 790, y: 440 },
  'CAM-QC-01': { name: 'QC lab · wet chemistry benches', zone: 'lab', x: 75, y: 95 },
  'CAM-QC-02': { name: 'QC lab · instrument room (HPLC, GC)', zone: 'lab', x: 205, y: 95 },
  'CAM-QC-03': { name: 'R&D lab · formulation benches', zone: 'lab', x: 75, y: 180 },
  'CAM-QC-04': { name: 'QC sample store · restricted', zone: 'lab', x: 205, y: 180 },
  'CAM-CR-01': { name: 'Utility control room · DCS desk', zone: 'adm', x: 300, y: 330 },
  'CAM-CR-02': { name: 'Production shift office', zone: 'adm', x: 385, y: 330 },
  'CAM-AD-01': { name: 'Admin block · server room lobby', zone: 'adm', x: 70, y: 330 },
  'CAM-AD-02': { name: 'Admin block · locker room', zone: 'adm', x: 170, y: 330 },
  'CAM-PK-01': { name: 'Staff parking lane', zone: 'adm', x: 120, y: 425 },
  'CAM-RD-01': { name: 'Plant road · tank farm stretch (speed)', zone: 'gate', x: 640, y: 410 },
  'ANPR-G1': { name: 'Gate 1 · main gate ANPR', zone: 'gate', x: 170, y: 545 },
  'ANPR-G2': { name: 'Gate 2 · material gate ANPR', zone: 'gate', x: 560, y: 545 },
  'ANPR-WB': { name: 'Weighbridge road ANPR', zone: 'gate', x: 470, y: 470 },
};
/** Use cases: label, the rule, Faclon algorithm id, status colour of a hit. */
export const USES = {
  ppe: { label: 'PPE compliance', rule: 'PPE kit not complete in a safety-gear zone', algo: 'SafeGear', sev: 'bad' },
  helmet: { label: 'No helmet', rule: 'Hard hat not worn in a plant zone', algo: 'SafeGear_NH', sev: 'bad' },
  lab: { label: 'Lab safety', rule: 'Lab coat or goggles missing at a bench', algo: 'labSafe', sev: 'warn' },
  intrusion: { label: 'Intrusion', rule: 'Person inside a restricted zone', algo: 'PBDetect', sev: 'bad' },
  nostaff: { label: 'Unmanned post', rule: 'No one at a post that must be manned', algo: 'NSD', sev: 'warn' },
  crowd: { label: 'Overcrowding', rule: 'Head count above the room limit', algo: 'OCD', sev: 'warn' },
  fall: { label: 'Fall and loitering', rule: 'Person down or loitering in the yard', algo: 'SWX', sev: 'bad' },
  fire: { label: 'Fire and smoke', rule: 'Flame or smoke in view', algo: 'FireSmoke', sev: 'bad' },
  speed: { label: 'Over speed', rule: 'Vehicle above 20 km/h on the plant road', algo: 'SpeedDetect', sev: 'bad' },
  speedok: { label: 'Speed within limit', rule: 'Vehicle checked, below 20 km/h', algo: 'SpeedDetect', sev: 'good' },
};
export const USE_ORDER = ['ppe', 'helmet', 'lab', 'intrusion', 'nostaff', 'crowd', 'fall', 'fire', 'speed', 'speedok'];
export const SPEED_LIMIT = 20;

/* Every clip with its camera and zone; newest first. */
export const EVIDENCE = CLIPS.map(c => ({ ...c, camName: CAMS[c.cam].name, zone: CAMS[c.cam].zone, zoneName: ZONES[CAMS[c.cam].zone].name, shift: shiftOf(c.t), rule: USES[c.use].rule }))
  .sort((a, b) => b.t - a.t);
export const byUse = u => EVIDENCE.filter(c => c.use === u);
export const byCam = id => EVIDENCE.filter(c => c.cam === id);

/* ---------------- ANPR: plate reads → passes → entries and exits ---------------- */
/* Cameras in the image file name. Gate 1 has two units on the same lane (lane camera and plate unit); their reads of one vehicle
   come within seconds of each other and are one pass. */
const GATE_OF = { '6831ca84a74c61f3ae3ee90b': 'ANPR-G1', '68175fc1404817ae1247dd3b': 'ANPR-G2', '6817600a404817ae1247dd56': 'ANPR-WB' };
export const PASS_GAP = 120e3; // reads of one plate within 2 min are one pass
/** All plate reads, oldest first: { lp, t, img, cam }. */
export const READS = ANPR.map(([p, dt, k]) => ({ lp: PLATES[p], t: ANPR_BASE + dt, img: ANPR_PRE + k + ANPR_SUF, cam: GATE_OF[k.slice(0, 24)] || 'ANPR-G1' }));

let memo = null;
/** Passes paired into visits. Direction comes from the order of passes of each plate in the log: the first pass is an entry,
    the next an exit, and so on. A last entry with no exit is a vehicle still on site at the end of the log. */
export function anpr() {
  if (memo) return memo;
  const byPlate = {};
  for (const r of READS) (byPlate[r.lp] = byPlate[r.lp] || []).push(r);
  const passes = [];
  for (const [lp, rs] of Object.entries(byPlate)) {
    let cur = null;
    for (const r of rs) {
      if (cur && r.t - cur.last <= PASS_GAP) { cur.reads.push(r); cur.last = r.t; continue; }
      cur = { lp, t: r.t, last: r.t, reads: [r], cam: r.cam, img: r.img }; passes.push(cur);
    }
  }
  const visits = []; const perPlate = {};
  passes.sort((a, b) => a.t - b.t);
  for (const p of passes) {
    const n = (perPlate[p.lp] = (perPlate[p.lp] || 0) + 1);
    p.dir = n % 2 ? 'in' : 'out';
    if (p.dir === 'in') visits.push({ lp: p.lp, in: p, out: null });
    else { const v = [...visits].reverse().find(x => x.lp === p.lp && !x.out); v.out = p; v.dwell = p.t - v.in.t; }
  }
  const start = READS[0].t, end = READS[READS.length - 1].t;
  const h0 = Math.floor((start + IST) / 3600e3) * 3600e3 - IST, nH = Math.ceil((end - h0) / 3600e3);
  const hours = Array.from({ length: nH }, (_, i) => ({ t: h0 + i * 3600e3, in: 0, out: 0, reads: 0 }));
  for (const p of passes) hours[Math.floor((p.t - h0) / 3600e3)][p.dir]++;
  for (const r of READS) hours[Math.floor((r.t - h0) / 3600e3)].reads++;
  const closed = visits.filter(v => v.out).map(v => v.dwell).sort((a, b) => a - b);
  const q = f => closed[Math.min(closed.length - 1, Math.floor(f * closed.length))];
  const vehicles = Object.keys(byPlate).map(lp => ({ lp, reads: byPlate[lp].length, visits: visits.filter(v => v.lp === lp).length, first: byPlate[lp][0].t, img: byPlate[lp][0].img,
    state: lp.slice(0, 2) })).sort((a, b) => b.visits - a.visits || b.reads - a.reads);
  const bins = [[0, 15], [15, 30], [30, 60], [60, 120], [120, 240], [240, 480], [480, 1e9]];
  const dwellBins = bins.map(([a, b]) => ({ name: b > 1e8 ? '> 8 h' : a < 60 ? `${a}–${b} min` : `${a / 60}–${b / 60} h`, v: closed.filter(d => d >= a * 60e3 && d < b * 60e3).length }));
  const camCount = {}; for (const r of READS) camCount[r.cam] = (camCount[r.cam] || 0) + 1;
  memo = { reads: READS, passes, visits, hours, start, end, closed, dwellBins, vehicles, camCount,
    entries: passes.filter(p => p.dir === 'in').length, exits: passes.filter(p => p.dir === 'out').length,
    onSite: visits.filter(v => !v.out).length, median: q(0.5), p90: q(0.9),
    repeat: vehicles.filter(v => v.visits >= 2).length, shuttle: vehicles.filter(v => v.visits >= 5).length };
  return memo;
}
/** Speed checks with their clip. */
export const SPEEDS = EVIDENCE.filter(c => c.use === 'speed' || c.use === 'speedok').sort((a, b) => a.t - b.t);
