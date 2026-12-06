/* FMCG biscuits: reference data for the cost and quality boards and for the special screens.
   Deterministic demo data, consistent with the demo config (165 t/day plan, conversion ₹13,780/t, give-away 4.2 %, waste 2.9 %). */

/* ---------- built-in boards (mapped in analytics/extra.js) ---------- */
/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg of product not made, copq: ₹ lakh per month. */
export const BISCUITS_CQ = {
  perUnit: 1000, contrib: 18, copq: 210, oeeTarget: 74,
  w: { 'Pack weight above limit': 1.0, 'Pale or dark bake': 1.6, 'Broken and misshapen biscuits': 1.2, 'Weak or leaking seal': 1.4, 'Cream off-centre or low': 1.1, 'Moisture above limit': 2.2, 'Metal detector reject': 4 },
  causes: {
    'Pack weight above limit': ['Dough piece weight drifts up with a new flour lot; the moulder roll gap is not reset', 'Piece weight check every hour; roll gap from the flour water absorption', 'Packing head'],
    'Pale or dark bake': ['A burner that trips or fires low, band speed changed by hand, wrong zone profile after a SKU change', 'Zone profile from the SKU recipe; burner trip alarm to the oven operator', 'Production head'],
    'Broken and misshapen biscuits': ['Dough too warm or too dry, worn moulder scraper, transfer gaps at the cooler', 'Dough temperature 27–29 °C; scraper change by hours', 'Production head'],
    'Weak or leaking seal': ['End-seal jaw heater ageing, film lot change and too short a dwell at high speed', 'Jaw temperature alarm; leak test every hour', 'Packing head'],
    'Cream off-centre or low': ['Cream too warm or too cold, depositor nozzles part blocked, shells out of line', 'Cream at 22–27 °C; nozzle clean at each break', 'Production head'],
    'Moisture above limit': ['Low heat in a zone, a faster band or a thicker dough sheet', 'NIR on every lane; band speed step from the vision system', 'QA head'],
    'Metal detector reject': ['Wear from the sheeter scraper, a broken sieve or a loose nut on the line', 'Sieve camera and test pieces every hour; maintenance check-out after each job', 'QA head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const BISCUITS_LOSS_META = { unit: 'h', label: 'lost line hours', period: 'month', inr: 0.36, basis: 'contribution of a line hour (165 t/day over 3 lines and 22 h × ₹18 per kg)' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const BISCUITS_ECON = { unitValue: 18000, loss: { unit: 'h', lakh: 0.36 }, lossBasis: '2.5 t/h per line × ₹18,000/t contribution' };

/* ---------- oven: five zones of the line 2 oven ---------- */
/** set: zone set point °C; tag: the live tag that drives the zone (others follow it); burners per zone. */
export const OVEN_ZONES = [
  { z: 1, name: 'Zone 1 · lift', set: 235, follow: 'z2_temp', off: -10, burners: 4 },
  { z: 2, name: 'Zone 2 · lift and set', set: 245, tag: 'z2_temp', burners: 4 },
  { z: 3, name: 'Zone 3 · bake', set: 230, follow: 'z2_temp', off: -15, burners: 4 },
  { z: 4, name: 'Zone 4 · colour', set: 212, tag: 'z4_temp', burners: 3 },
  { z: 5, name: 'Zone 5 · dry', set: 190, follow: 'z4_temp', off: -22, burners: 2 },
];
export const DEAD_BURNER = { zone: 2, n: 3 };   // Z2-B3, the burner of the open alert on OVN-L2

/* ---------- packing hall ---------- */
/** declared: g per pack; price: ₹ per kg of biscuit (factory cost of product); hours: packing hours a day. */
export const PACK_LINES = [
  { pk: 'PK-L1', cw: 'CW-L1', name: 'Line 1 · glucose', sku: 'Glucose 75 g · 9 pcs', declared: 75, target: 77.8, price: 92, hours: 21 },
  { pk: 'PK-L2', cw: 'CW-L2', name: 'Line 2 · cream sandwich', sku: 'Cream vanilla 60 g · 6 pcs', declared: 60, target: 62.2, price: 128, hours: 20.5, scale: 0.8 },
  { pk: 'PK-L3', cw: null, name: 'Line 3 · cracker', sku: 'Cracker 100 g · 16 pcs', declared: 100, target: 103.5, price: 104, hours: 20 },
];
/** Give-away of one line from its mean pack weight (g) and speed (packs per minute). */
export function giveaway(line, mean, ppm) {
  const exTgt = Math.max(0, mean - line.target), exDecl = Math.max(0, mean - line.declared);
  const packsDay = (ppm || 0) * 60 * line.hours;
  const kgDay = (exTgt * packsDay) / 1000;
  return { exTgt, exDecl, pct: (exDecl / line.declared) * 100, kgDay, inrDay: kgDay * line.price, packsDay };
}

/* ---------- vision: bake inspection at the oven exit ---------- */
/** Defect classes of the bake model. act: decision; base: share of findings in a normal shift (%). */
export const BAKE_CLASSES = [
  { key: 'pale', name: 'Pale bake', act: 'Reject', base: 16, cause: 'Low heat in zone 2 or 3; band too fast' },
  { key: 'dark', name: 'Dark or burnt edge', act: 'Reject', base: 9, cause: 'Zone 4 hot, band slow at a stop' },
  { key: 'broken', name: 'Broken or cracked', act: 'Reject', base: 24, cause: 'Dry dough, transfer gap at the cooler' },
  { key: 'mis', name: 'Misshapen', act: 'Reject', base: 18, cause: 'Moulder scraper, warm dough' },
  { key: 'size', name: 'Oversize or undersize', act: 'Adjust', base: 14, cause: 'Sheet thickness, dough rest time' },
  { key: 'double', name: 'Double or touching', act: 'Reject', base: 11, cause: 'Cutter timing, panner transfer' },
  { key: 'docker', name: 'Docker holes missing', act: 'Adjust', base: 8, cause: 'Docker pins worn or blocked' },
];
/** Lanes across the band of the line 2 oven. */
export const LANES = 12;

/* ---------- camera wall ---------- */
export const WALL_CAMS = [
  { id: 'CAM-SIV-01', scene: 'sieve', title: 'Flour sieve · foreign matter and screen check', loc: 'Flour intake · after the rotary sifter', asset: 'SIV-01' },
  { id: 'CAM-HYG-03', scene: 'hygiene', title: 'Hygiene zone · hairnet, gloves and coat', loc: 'Packing hall entry and cream room door', asset: 'HYG-01' },
  { id: 'CAM-XR-L2', scene: 'xray', title: 'X-ray · foreign body in the sealed pack', loc: 'Line 2 after the packer', asset: 'XR-L2' },
  { id: 'CAM-OCR-02', scene: 'code', title: 'Date code, batch and label check', loc: 'Line 1 packer outfeed', asset: 'OCR-01' },
  { id: 'CAM-OVN-05', scene: 'oven', title: 'Oven deck · person in the hot zone', loc: 'Line 2 oven, zones 1–3 deck', asset: 'HYG-01' },
  { id: 'CAM-DSP-01', scene: 'dispatch', title: 'Carton count and pallet check', loc: 'Dispatch dock 1', asset: 'OCR-01' },
];
