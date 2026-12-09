/* Smart Snacks (Himgiri Snack Foods, Kapurthala): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: FR-2 oil FFA, NIR-2 acrylamide from cold store 2 potatoes, SL-1 knives, PK-22 residual O₂, CW-2 give-away, SEA-1 coverage. */

/** dash-cq.js → cost and quality board. perUnit: t of chips, contrib: ₹ per t, copq: ₹ lakh per month. */
export const CHIPS_CQ = {
  perUnit: 1, contrib: 62000, copq: 38, oeeTarget: 85,
  w: { 'Dark or burnt chips': 1.5, 'High moisture': 2, 'Uneven seasoning': 1, 'Broken chips': 1, 'Seal defects': 3, 'High residual O₂': 4, 'Underweight packs': 2, 'Wrong date code': 6, 'Foreign matter': 10 },
  causes: {
    'Dark or burnt chips': ['High reducing sugars from cold-stored potatoes, high oil temperature', 'Lot sugar test, store at 8 °C, fryer at 178 °C for high-sugar lots', 'QA head'],
    'High moisture': ['Thick slices from worn knives, short dwell', 'Knife change on time, NIR moisture control of the fryer conveyor', 'Production manager'],
    'Uneven seasoning': ['Seasoning bridging in humid weather, drum speed', 'Hopper vibrator and dehumidifier, coverage camera', 'Shift in-charge'],
    'Broken chips': ['Thin or uneven slices, drops at transfer points', 'Slice spread under 0.06 mm, soft transfers', 'Production manager'],
    'Seal defects': ['Jaw temperature, product in the seal area', 'Seal camera, jaw cleaning', 'Packing engineer'],
    'High residual O₂': ['Blocked nitrogen lance, low regulator pressure', 'O₂ per packer, lance cleaning at changeover', 'Packing engineer'],
    'Underweight packs': ['Weigher target set too close, sticking buckets', 'Bucket wipe schedule, weigher re-zero', 'Packing manager'],
    'Wrong date code': ['Printer not changed at SKU change', 'OCR on every pack', 'QA in-charge'],
    'Foreign matter': ['Stones and metal from the field, worn parts', 'Destoner, metal detector CCP, X-ray', 'QA head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const CHIPS_LOSS_META = { unit: 't', label: 'tonnes of chips lost', period: 'month', inr: 0.62, basis: 'contribution of about ₹62,000 a tonne of chips' };
/** dash-ov.js → ₹ per tonne of chips. */
export const CHIPS_ECON = { unitValue: 62000, loss: { unit: 't', lakh: 0.62 }, lossBasis: 'about ₹62,000 a tonne of chips' };
