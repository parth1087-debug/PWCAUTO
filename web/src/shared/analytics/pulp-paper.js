/* Smart Pulp & Paper (Vanasree Paper & Board, Hosapete): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: PM-3 web breaks, wet streak at zones 34–37, recovery boiler plugging, lime kiln ring, effluent COD. */

/** dash-cq.js → cost and quality board. perUnit: kg per tonne, contrib: ₹ per kg, copq: ₹ lakh per month. */
export const PPAP_CQ = {
  perUnit: 1000, contrib: 24, copq: 290, oeeTarget: 94,
  w: { 'Moisture streak': 0.4, 'Holes': 0.6, 'Dirt spots': 0.3, 'Edge cracks': 0.5, 'Wrinkles': 0.6, 'Basis weight off target': 0.4 },
  causes: {
    'Moisture streak': ['Headbox dilution actuator stuck, steam box zone fault, felt filling', 'Scanner profile alarm, actuator feedback check', 'PM-3 head'],
    'Holes': ['Slime and deposits from the wet end, shower plugging', 'Wet end cleaning plan, biocide control', 'PM-3 head'],
    'Dirt spots': ['Bark and shives from the fibre line, stickies in broke', 'Screening and cleaner checks', 'Fibre line head'],
    'Edge cracks': ['Worn doctor blade, edge trim squirt, draws too tight', 'Doctor load watch, blade change by days', 'PM-3 head'],
    'Wrinkles': ['Calender crown, uneven moisture, reel drum', 'Profile control, calender check', 'PM-3 head'],
    'Basis weight off target': ['Consistency swings, retention drop', 'Basis weight control loop, retention aid', 'Quality head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const PPAP_LOSS_META = { unit: 't', label: 'tonnes of paper', period: 'month', inr: 0.24, basis: 'contribution of about ₹24,000 per tonne of paper' };
/** dash-ov.js → ₹ per tonne not made. */
export const PPAP_ECON = { unitValue: 24000, loss: { unit: 't', lakh: 0.24 }, lossBasis: 'contribution ₹24,000 per tonne' };
