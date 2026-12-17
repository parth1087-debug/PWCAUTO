/* Smart Dairy (Tapiganga Milk Producers' Co-operative Union, Vyara): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: PAST-2 diversions, CIP-3 final rinse, powder moisture, NH3-2 and cold room 2, ghee residue and route 14 sour milk. */

/** dash-cq.js → cost and quality board. perUnit: litres per kL, contrib: ₹ per litre lost, copq: ₹ lakh per month. */
export const DAIRY_CQ = {
  perUnit: 1000, contrib: 9, copq: 64, oeeTarget: 92,
  w: { 'Leaking pouches': 0.5, 'Sour before use-by (complaint)': 2, 'Powder moisture above 4 %': 1.5, 'Butter moisture above 16 %': 1, 'Curd whey-off': 0.8, 'Low fill volume': 0.4, 'Ghee FFA high': 3 },
  causes: {
    'Leaking pouches': ['Sealing jaw temperature and Teflon wear, film splice', 'Seal camera and jaw temperature watch', 'Packing in-charge'],
    'Sour before use-by (complaint)': ['Failed CIP on fillers, cold chain breaks in the market', 'CIP return temperature check, dispatch temperature', 'QA manager'],
    'Powder moisture above 4 %': ['Low outlet air temperature, thin concentrate', 'Outlet temperature on auto, concentrate solids watch', 'Powder plant in-charge'],
    'Butter moisture above 16 %': ['Working section speed and water dosing', 'Inline moisture meter and hourly lab check', 'Butter section in-charge'],
    'Curd whey-off': ['Incubation room temperature and culture activity', 'Room temperature and pH at end of incubation', 'Products manager'],
    'Low fill volume': ['Filler head wear, milk temperature at filling', 'Fill check every hour, head calibration', 'Packing in-charge'],
    'Ghee FFA high': ['Old butter and long storage', 'First in, first out on butter and ghee', 'QA manager'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const DAIRY_LOSS_META = { unit: 'kL', label: 'kL of milk', period: 'month', inr: 0.52, basis: 'milk at about ₹52 per litre (farmer price with handling)' };
/** dash-ov.js → ₹ per kL of milk handled. */
export const DAIRY_ECON = { unitValue: 56000, loss: { unit: 'kL', lakh: 0.52 }, lossBasis: 'about ₹52,000 per kL of milk' };
