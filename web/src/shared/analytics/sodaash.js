/* Smart Soda Ash (Sagarkhar Alkalis, Jafrabad): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: tower 4 scaling, kiln 2 low CO₂, distiller 3 ammonia loss, calciner 2 steam, dense ash bulk density, cooling tower 2 approach. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg lost, copq: ₹ lakh per month. */
export const SODAASH_CQ = {
  perUnit: 1000, contrib: 29, copq: 60, oeeTarget: 96.5,
  w: { 'Bulk density low': 0.6, 'Fines high': 0.5, 'NaCl above 0.5 %': 0.8, 'Purity below 99.2 %': 1, 'Iron above limit': 1, 'Lumps and foreign matter': 0.4 },
  causes: {
    'Bulk density low': ['Hydrator too cold, too much water, fine light ash', 'Hydrator temperature and water ratio watched, lot check every 2 h', 'QA head'],
    'Fines high': ['Fine monohydrate crystals, dryer attrition', 'Hydrator temperature, screen checks', 'Densification in-charge'],
    'NaCl above 0.5 %': ['Poor cake washing on the vacuum filters', 'Wash water ratio and cake moisture watched', 'Process head'],
    'Purity below 99.2 %': ['Bicarbonate not fully calcined, NaCl carry-over', 'Calciner outlet temperature, filter washing', 'QA head'],
    'Iron above limit': ['Corrosion in liquor lines and calciner', 'Iron in liquor weekly, corrosion inhibitor', 'Maintenance head'],
    'Lumps and foreign matter': ['Wet ash in silos, open hatches', 'Silo air sweeps, hatch checks', 'Dispatch in-charge'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const SODAASH_LOSS_META = { unit: 't', label: 'tonnes of soda ash', period: 'month', inr: 0.29, basis: 'soda ash at about ₹29,000 per tonne' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const SODAASH_ECON = { unitValue: 29000, loss: { unit: 't', lakh: 0.29 }, lossBasis: 'soda ash value about ₹29,000 per tonne' };
