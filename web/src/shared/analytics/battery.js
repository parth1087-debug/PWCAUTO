/* Smart Battery Cells (Urjavan Cell Technologies, Hosur; fictional): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: K-value rejects from SLT-01 burrs, coater 2 heavy edge, dry room 1 dew point, bank B3 channels out, laser spatter, NMP recovery. */

/** dash-cq.js → cost and quality board. perUnit: 1 cell, contrib: ₹ per cell (selling value of a graded cell), copq: ₹ lakh per month. */
export const BATTERY_CQ = {
  perUnit: 1, contrib: 5200, copq: 890, oeeTarget: 82,
  w: { 'High self-discharge (K-value)': 1, 'Capacity below grade': 0.6, 'Coating heavy edge': 0.25, 'Coating pinholes and streaks': 0.2, 'Slitting burrs': 0.3, 'Stack overhang error': 0.5, 'Tab weld weak': 0.8, 'Laser weld spatter': 0.4 },
  causes: {
    'High self-discharge (K-value)': ['Micro-shorts from slitting burrs and metal particles', 'Burr camera on every slitter, knife change by running length, genealogy to the roll', 'Quality head'],
    'Capacity below grade': ['Low or uneven cathode loading, N/P ratio out of band', 'Beta gauge Cpk by lane, closed-loop edge control', 'Electrode head'],
    'Coating heavy edge': ['Slot die lip gap open at one side after a die clean', 'Lane check for the first 200 m after every die clean', 'Electrode head'],
    'Coating pinholes and streaks': ['Bubbles or agglomerates in the slurry, dirty die lips', 'Degassing and filter checks, surface camera by lane', 'Electrode shift in-charge'],
    'Slitting burrs': ['Worn knife sets run past 1,500 km', 'Knife life counter and burr alarm at 7 µm', 'Maintenance head'],
    'Stack overhang error': ['Electrode sheet position drift, worn grippers', 'Overhang camera on every sheet', 'Assembly head'],
    'Tab weld weak': ['Worn horn and anvil, wrong energy window', 'Weld energy and height window, pull test each shift', 'Assembly head'],
    'Laser weld spatter': ['Dirty cover glass, focus shift, surface oxide', 'Power meter at the part, weld camera, glass change by count', 'Module line head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const BATTERY_LOSS_META = { unit: 'cells', label: 'cells lost', period: 'month', inr: 0.052, basis: 'graded 280 Ah LFP cell at about ₹5,200 (₹5,800 per kWh)' };
/** dash-ov.js → ₹ per cell not made. */
export const BATTERY_ECON = { unitValue: 5200, loss: { unit: 'cells', lakh: 0.052 }, lossBasis: 'cell value ₹5,200' };
