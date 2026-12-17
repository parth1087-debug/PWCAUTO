/* Smart Sugar (Krishnamai Sugars & Bioenergy, Kurundwad): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: mill 4 roller wear, evaporator scaling, fermenter 3 contamination, boiler 2 efficiency and the export shortfall. */

/** dash-cq.js → cost and quality board. perUnit: kg sugar per tonne cane, contrib: ₹ per kg sugar, copq: ₹ lakh per month. */
export const SUGAR_CQ = {
  perUnit: 112, contrib: 38, copq: 85, oeeTarget: 95,
  w: { 'Sugar colour above 150 IU': 1.2, 'Moisture above 0.05 %': 0.8, 'Bag weight under 50 kg': 1, 'Black particles': 1.5, 'Off-grade crystal size': 0.6, 'Torn or badly sealed bag': 0.4 },
  causes: {
    'Sugar colour above 150 IU': ['Poor clarification, high juice turbidity, long pan boiling', 'Clarifier temperature and pH, A pan boiling time', 'Chief chemist'],
    'Moisture above 0.05 %': ['Dryer air temperature low, wet sugar from centrifugals', 'Hot air temperature and wash water per cycle', 'Boiling house in-charge'],
    'Bag weight under 50 kg': ['Weigher drift, sugar build-up on the weigh hopper', 'Check weigher every hour, weigher calibration each shift', 'Sugar house in-charge'],
    'Black particles': ['Scale and rust from evaporators and pans, worn screens', 'Magnet and screen checks, evaporator cleaning plan', 'Chief chemist'],
    'Off-grade crystal size': ['Seed quality and pan control', 'Seed slurry and pan brix control', 'Pan boiling supervisor'],
    'Torn or badly sealed bag': ['Sewing head and bag quality', 'Bag camera, sewing head maintenance', 'Sugar house in-charge'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const SUGAR_LOSS_META = { unit: 't', label: 'tonnes of sugar', period: 'month', inr: 0.38, basis: 'ex-mill white sugar at about ₹3,800 per quintal' };
/** dash-ov.js → ₹ per tonne of cane crushed (sugar, power and ethanol together). */
export const SUGAR_ECON = { unitValue: 5200, loss: { unit: 't', lakh: 0.38 }, lossBasis: 'sugar at ₹3,800 per quintal; each tonne of cane earns about ₹5,200 with power and ethanol' };
