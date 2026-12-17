/* Smart Coal Mine (Brahmani Coal Mining, Nandira OCP): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: SH-03 queue, DT-114 hot tyre, CV-02 belt drift, rake loading delay, seam III grade slippage, east wall radar. */

/** dash-cq.js → cost and quality board. Here "defects" are grade and loading faults. perUnit: t, contrib: ₹ per tonne, copq: ₹ lakh per month. */
export const COALMINE_CQ = {
  perUnit: 1, contrib: 1100, copq: 420, oeeTarget: 87,
  w: { 'Ash above declared grade': 3, 'Stones and shale over 50 mm': 1, 'Wagon overloaded': 0.6, 'Moisture above 14 %': 0.8, 'Wagon underloaded': 0.5, 'Oversize above 250 mm': 0.4 },
  causes: {
    'Ash above declared grade': ['Shale band dug with the coal, poor face control, no blending', 'Analyser on the silo feed, two-cut mining at banded faces', 'Quality head'],
    'Stones and shale over 50 mm': ['Floor and roof dilution, picking belt not manned', 'Face camera, picking crew each shift', 'CHP manager'],
    'Wagon overloaded': ['Loader chute timing, weighbridge zero drift', 'Weighbridge calibration, loader set per wagon type', 'CHP manager'],
    'Moisture above 14 %': ['Rain on the stockpile, sprinkler over-spray', 'Covered silos, sprinkler timing', 'CHP manager'],
    'Wagon underloaded': ['Silo low at placement, loader stops', 'Silo level before rake, loader plan', 'CHP manager'],
    'Oversize above 250 mm': ['Crusher roll gap worn, bypass chute open', 'Roll gap check each week', 'CHP maintenance'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const COALMINE_LOSS_META = { unit: 'h', label: 'HEMM hours lost', period: 'month', inr: 0.32, basis: 'a 190 t dumper and its share of shovel output, about ₹32,000 per hour lost' };
/** dash-ov.js → ₹ per tonne of coal not dispatched. */
export const COALMINE_ECON = { unitValue: 1100, loss: { unit: 'h', lakh: 0.32 }, lossBasis: 'G12 coal at about ₹1,100 per tonne; about ₹32,000 per HEMM hour lost' };
