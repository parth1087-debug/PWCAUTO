/* Textiles (integrated yarn complex): reference data for the cost and quality boards and for the vision screens.
   Deterministic demo data, consistent with the demo config (640 t/day plan, conversion cost ₹13.9/kg, A-grade 95.4 %, waste 2.35 %). */

/* ---------- built-in boards (mapped in analytics/extra.js) ---------- */
/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg of yarn not made, copq: ₹ lakh per month. */
export const TEXTILES_CQ = {
  perUnit: 1000, contrib: 6, copq: 285, oeeTarget: 92,
  w: { 'Broken filaments and fluff': 1, 'Overthrown ends': 0.7, 'Oil and dirt stain': 1.6, 'Ribbon and pattern': 0.8, 'Dye-ability (merge) variation': 3, 'Package bulge or saddle': 1.5, 'Stitch (cobwebbing)': 1.8, 'Damaged or wrong-colour paper tube': 2, 'Tail end missing': 0.5, 'Denier or U% out of limit': 2.4 },
  causes: {
    'Broken filaments and fluff': ['Low quench air on POY line 1 and spin packs past 40 days', 'Change the quench filter at 180 Pa; change packs at 45 days or 230 bar', 'Spinning manager'],
    'Overthrown ends': ['Traverse reversal wear and low chuck grip on old winder positions', 'Check the traverse guide and chuck air pressure in the weekly position check', 'Engineering head'],
    'Oil and dirt stain': ['Oil mist from godet bearings and dirty doffing trolleys', 'Clean trolleys each shift; fix the oil nozzle drip on flagged positions', 'Shift in-charge'],
    'Ribbon and pattern': ['Ribbon breaker setting does not match the winding speed', 'Load the ribbon breaker table for each product at changeover', 'Spinning manager'],
    'Dye-ability (merge) variation': ['DTY heater zone outside 205 ± 3 °C; packages mixed with the normal merge', 'Hold on heater deviation above 30 min; dye test before release', 'Quality head'],
    'Package bulge or saddle': ['Chuck bearing vibration and contact pressure drift', 'Change chucks at 16,000 h; vibration limit 4.5 mm/s', 'Engineering head'],
    'Stitch (cobwebbing)': ['Yarn slips off the package edge when T2 is high', 'Keep T2 below 40 cN; D/Y ratio 1.75 to 1.95', 'Texturising manager'],
    'Damaged or wrong-colour paper tube': ['Tube colour not checked against the merge at creel and at packing', 'Vision check of tube colour at the inspection station', 'Packing in-charge'],
    'Tail end missing': ['Transfer tail not made at doff on auto-doffers', 'Set the bunch length; check the tail at the inspection station', 'Shift in-charge'],
    'Denier or U% out of limit': ['Melt pump speed and quench air not stable after a pack change', 'Hold the first doff after a pack change for a lab check', 'Quality head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const TEXTILES_LOSS_META = { unit: 'h', label: 'lost line and machine hours', period: 'month', inr: 0.27, basis: 'contribution of a line hour (640 t/day over 6 line groups × ₹6 per kg)' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const TEXTILES_ECON = { unitValue: 6000, loss: { unit: 'h', lakh: 0.27 }, lossBasis: '4.4 t/h per line group × ₹6,000/t contribution' };

/* ---------- vision: yarn package inspection ---------- */
/** Defect classes of the package inspection model. grade: the worst grade the class can give; base: share of defects in a normal shift (%). */
export const PKG_CLASSES = [
  { key: 'fluff', name: 'Broken filaments / fluff', short: 'Broken filament', grade: 'B', base: 27, cause: 'Low quench air, old spin pack' },
  { key: 'overthrown', name: 'Overthrown ends', short: 'Overthrown end', grade: 'B', base: 15, cause: 'Traverse reversal, chuck grip' },
  { key: 'stain', name: 'Oil / dirt stain', short: 'Oil stain', grade: 'C', base: 13, cause: 'Oil nozzle drip, dirty trolley' },
  { key: 'ribbon', name: 'Ribbon / pattern', short: 'Ribbon', grade: 'B', base: 11, cause: 'Ribbon breaker setting' },
  { key: 'bulge', name: 'Package bulge or saddle', short: 'Bulge', grade: 'C', base: 9, cause: 'Chuck vibration, contact pressure' },
  { key: 'stitch', name: 'Stitch (cobwebbing)', short: 'Stitch', grade: 'C', base: 8, cause: 'High T2, edge slip' },
  { key: 'tube', name: 'Damaged paper tube', short: 'Damaged tube', grade: 'C', base: 6, cause: 'Doffer or trolley impact' },
  { key: 'tubecolour', name: 'Wrong tube colour (merge mix-up)', short: 'Wrong tube colour', grade: 'C', base: 5, cause: 'Creel or packing mix-up' },
  { key: 'tail', name: 'Tail end missing', short: 'No tail end', grade: 'B', base: 6, cause: 'Transfer tail not made at doff' },
];
export const PKG_BY_KEY = Object.fromEntries(PKG_CLASSES.map(c => [c.key, c]));
/** Lines that send packages to inspection station 1, with the tube colour of the merge that runs now. */
export const PKG_LINES = [
  { id: 'P1', name: 'POY line 1', product: 'POY 250/48', merge: 'M-2504', tube: '#c9b98a', bank: 'WB-201A', positions: 48 },
  { id: 'P2', name: 'POY line 2', product: 'POY 250/48', merge: 'M-2504', tube: '#c9b98a', bank: 'WB-202A', positions: 48 },
  { id: 'F1', name: 'FDY line 1', product: 'FDY 75/36', merge: 'M-0753', tube: '#7fa8c9', bank: 'WB-211A', positions: 32 },
  { id: 'D4', name: 'DTY-04', product: 'DTY 150/48 SD', merge: 'M-1508', tube: '#d98a6a', bank: 'DTY-04', positions: 240 },
];

/* ---------- DTY hall layout ---------- */
/** Machines of DTY hall 1 and the ATY hall: positions (shown in blocks of 12) and the product. */
export const HALL = [
  { id: 'DTY-01', product: 'DTY 150/48 SD', merge: 'M-1508', positions: 240 },
  { id: 'DTY-02', product: 'DTY 150/48 SD', merge: 'M-1508', positions: 240 },
  { id: 'DTY-03', product: 'DTY 75/36 SD', merge: 'M-0752', positions: 240 },
  { id: 'DTY-04', product: 'DTY 150/48 SD', merge: 'M-1508', positions: 240, hotFrom: 145, hotTo: 168 },
  { id: 'DTY-05', product: 'DTY 300/96 dope-dyed black', merge: 'M-3009', positions: 240 },
  { id: 'ATY-01', product: 'ATY 300 air-textured', merge: 'M-A301', positions: 96 },
];

/* ---------- camera wall ---------- */
export const WALL_CAMS = [
  { id: 'CAM-SPN-07', scene: 'spinneret', title: 'Spinneret face check', loc: 'POY line 1 · position 12', asset: 'SPV-01', tag: 'drips' },
  { id: 'CAM-BR-02', scene: 'blowroom', title: 'Cotton contamination', loc: 'Blow room line 1 · sorter', asset: 'BRV-01', tag: 'contaminants' },
  { id: 'CAM-WH-04', scene: 'forklift', title: 'Forklift and pedestrian zone, PPE', loc: 'Finished goods godown · aisle 3', asset: 'WHC-01', tag: 'fork_prox' },
  { id: 'CAM-WH-09', scene: 'godown', title: 'Smoke and fire early warning', loc: 'Godown bay C · carton stacks', asset: 'WHC-01', tag: 'smoke_score' },
  { id: 'CAM-DSP-03', scene: 'dispatch', title: 'Label OCR and carton count', loc: 'Loading bay 3', asset: 'DSP-01', tag: 'count_var' },
  { id: 'CAM-CD-05', scene: 'sliver', title: 'Sliver and lap check', loc: 'Carding · can delivery, card 7', asset: 'CD-01', tag: 'sliver_cv' },
];
