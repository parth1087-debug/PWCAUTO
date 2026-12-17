/* Smart Bottling (Deccan Springs Beverages, Pashamylaram): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: underfill on PET valves 23–27, thin walls from oven zone 3, low carbonation from CH-02 trip, rinser water, HP air leaks, washer caustic. */

/** dash-cq.js → cost and quality board. perUnit: 1 kL, contrib: ₹ contribution per kL not sold, copq: ₹ lakh per month. */
export const BOTTLING_CQ = {
  perUnit: 1, contrib: 18000, copq: 38, oeeTarget: 80,
  w: { 'Underfill': 1.2, 'Thin wall or base': 1, 'Low carbonation': 4, 'Cap skew or high cap': 0.8, 'Label faults': 0.4, 'Date code missing': 0.5, 'Dirty returned bottle': 0.6 },
  causes: {
    'Underfill': ['Worn centring tulip seals or vent tubes on a group of valves', 'Fill height by valve from the inspector, seal change by hours', 'Filler line in-charge'],
    'Thin wall or base': ['Failed oven lamps, cold preform, worn stretch rod', 'Preform temperature and lamp current by zone, wall check by cavity', 'Blow moulder in-charge'],
    'Low carbonation': ['Product too warm at the carbonator, low CO₂ pressure', 'Product temperature and glycol supply watch, hourly CO₂ check', 'QA shift chemist'],
    'Cap skew or high cap': ['Worn capping heads, wrong torque', 'Torque check every 2 hours, head change by count', 'Filler line in-charge'],
    'Label faults': ['Glue temperature, label stock curl', 'Glue temperature watch, label lot check', 'Packing supervisor'],
    'Date code missing': ['Laser lens dirty, trigger sensor', 'Code camera rejects by hour', 'Packing supervisor'],
    'Dirty returned bottle': ['Low caustic, short contact time, pulp in the bath', 'Titration every 4 hours, pulp screen each shift', 'QA head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const BOTTLING_LOSS_META = { unit: 'kL', label: 'kilolitres of drink not made', period: 'month', inr: 0.18, basis: 'contribution of about ₹18,000 per kL of finished drink' };
/** dash-ov.js → ₹ per kL of output not made. */
export const BOTTLING_ECON = { unitValue: 18000, loss: { unit: 'kL', lakh: 0.18 }, lossBasis: 'contribution about ₹18,000 per kL' };
