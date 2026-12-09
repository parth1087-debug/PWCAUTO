/* Smart Fertilizers (Dhanvarsha Fertilisers, Haldia): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: NPK granule size, bagging line 2 rejects, syngas compressor vibration, reformer row 4, prill tower dust. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg, copq: ₹ lakh per month. */
export const FERT_CQ = {
  perUnit: 1000, contrib: 6, copq: 210, oeeTarget: 85,
  w: { 'Granules off size': 0.3, 'Bags open stitching': 0.2, 'Bag weight out of limit': 0.2, 'Caking': 0.6, 'Low assay': 0.8, 'Urea biuret high': 0.7 },
  causes: {
    'Granules off size': ['Crusher gap worn, mole ratio drift, recycle overload', 'Belt camera granulometry, gap check each shift', 'NPK plant head'],
    'Bags open stitching': ['Worn sewing needle, thread tension', 'Bag camera after the sewing head, needle change by days', 'Dispatch head'],
    'Bag weight out of limit': ['Weigher calibration, product flow surges', 'Check-weigher trend, hourly hand check', 'Dispatch head'],
    'Caking': ['High moisture, warm product into storage', 'Dryer moisture control, cooler outlet temperature', 'NPK plant head'],
    'Low assay': ['Raw material assay, dosing ratio', 'Online dosing check, lab assay each hour', 'Quality head'],
    'Urea biuret high': ['Long residence in evaporation, high melt temperature', 'Evaporator level and temperature control', 'Urea plant head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const FERT_LOSS_META = { unit: 't', label: 'tonnes of product', period: 'month', inr: 0.06, basis: 'contribution of about ₹6,000 per tonne after subsidy' };
/** dash-ov.js → ₹ per tonne not made. */
export const FERT_ECON = { unitValue: 6000, loss: { unit: 't', lakh: 0.06 }, lossBasis: 'contribution ₹6,000 per tonne after subsidy' };
