/* Smart Refinery (Sagartat Refining, Dahej): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: E-107 fouling, crude heater pass 3 skin, DHDT sulphur, smoky flare, overhead corrosion. */

/** dash-cq.js → cost and quality board. perUnit: bbl per kbbl, contrib: ₹ per bbl of margin, copq: ₹ lakh per month. */
export const REF_CQ = {
  perUnit: 1000, contrib: 680, copq: 310, oeeTarget: 98.5,
  w: { 'Diesel sulphur near limit (re-blend)': 1.6, 'Flash point giveaway': 0.6, 'Octane giveaway': 0.9, 'ATF smoke point off-spec': 1.8, 'Fuel oil viscosity giveaway': 0.5, 'Product colour off-spec': 1.2 },
  causes: {
    'Diesel sulphur near limit (re-blend)': ['Catalyst near end of run, more cracked stock in the feed', 'Sulphur prediction from WABT and feed, LCO limit', 'Hydroprocessing manager'],
    'Flash point giveaway': ['Stripping steam set for the worst case', 'Inferred flash from column temperatures, steam trimmed live', 'Crude unit manager'],
    'Octane giveaway': ['Blend recipe with a safety margin above 91 RON', 'Online blend optimiser with lab bias', 'Blending head'],
    'ATF smoke point off-spec': ['Heavier kerosene cut on a new crude', 'Cut point by crude assay', 'Technical services'],
    'Fuel oil viscosity giveaway': ['Too much cutter stock', 'Viscosity model in the blender', 'Blending head'],
    'Product colour off-spec': ['Tank contamination after line change', 'Line flush check before transfer', 'Offsites manager'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const REF_LOSS_META = { unit: 'kbbl', label: 'thousand barrels of crude', period: 'month', inr: 5.6, basis: 'gross margin of about $8 per barrel, ₹5.6 lakh per thousand barrels' };
/** dash-ov.js → ₹ per kbbl of throughput not processed. */
export const REF_ECON = { unitValue: 560000, loss: { unit: 'kbbl', lakh: 5.6 }, lossBasis: 'gross margin ₹5.6 lakh per thousand barrels' };
