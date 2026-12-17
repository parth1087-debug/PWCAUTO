/* Smart Float Glass (Nirmal Float Glass, Bhachau): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: right regenerator blocking, crown hot spot at port 4, tin bath O₂ at bay 6, bubbles from dry batch, lehr zone B damper, low cullet. */

/** dash-cq.js → cost and quality board. perUnit: 1 t, contrib: ₹ per t of glass lost or downgraded, copq: ₹ lakh per month. */
export const GLASS_CQ = {
  perUnit: 1, contrib: 35000, copq: 140, oeeTarget: 92,
  w: { 'Bubbles (seeds)': 1, 'Stones and knots': 1.4, 'Tin specks': 0.9, 'Distortion': 1.2, 'Edge damage': 0.8, 'Run-off cuts': 1.1, 'Scratches': 0.6 },
  causes: {
    'Bubbles (seeds)': ['Dry or segregated batch, low refining agent, cold refiner', 'Batch moisture trim on each sand result, bubble count by hour', 'QA head'],
    'Stones and knots': ['Refractory corrosion, unmelted batch, poor mixing', 'Stone analysis, crown and bottom temperature watch', 'Furnace head'],
    'Tin specks': ['Air entering the tin bath, tin oxide on the roof', 'O₂ by bay, seal check after every job', 'Hot end head'],
    'Distortion': ['Bath temperature profile, top roller settings', 'Zebra angle by position, roller speed watch', 'Hot end head'],
    'Edge damage': ['Edge trim wheels, handling on the conveyor', 'Edge camera, wheel change by hours', 'Cold end head'],
    'Run-off cuts': ['Uneven stress from the lehr, worn cutting wheel', 'Edge stress every hour, lehr damper watch', 'Cold end head'],
    'Scratches': ['Dirty rollers on the cold end, interleaving powder', 'Roller cleaning round, powder dose watch', 'Cold end head'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const GLASS_LOSS_META = { unit: 't', label: 'tonnes of glass', period: 'month', inr: 0.35, basis: 'clear float glass at about ₹35,000 per tonne ex-works' };
/** dash-ov.js → ₹ per tonne of output not made. */
export const GLASS_ECON = { unitValue: 35000, loss: { unit: 't', lakh: 0.35 }, lossBasis: 'float glass value ₹35,000 per tonne' };
