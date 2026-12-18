/* New Vision Safety (Suryansh Agrochem & Power, Lapanga Works): reference data for the built-in cost, quality and overview boards.
   Consistent with the demo: PPE on drum filling line 2, helmets on the tank farm road, lab coats and goggles in the QC lab,
   night entries into the QC sample store and the diesel yard, the unmanned DCS desk, crowding in the shift office and night speeding. */

/** dash-cq.js → cost and quality board. Here "defects" are safety violations. perUnit: man-hours, contrib: ₹ per man-hour, copq: ₹ lakh per month. */
export const NEWSAFETY_CQ = {
  perUnit: 1, contrib: 410, copq: 14, oeeTarget: 98,
  w: { 'PPE kit not complete': 2, 'Hard hat not worn': 3, 'Lab coat or goggles missing': 2, 'Entry into a restricted zone': 5, 'DCS desk unmanned': 4, 'Shift office above head-count limit': 1, 'Vehicle above 20 km/h': 4, 'Person down or loitering': 6, 'Smoke or flame': 8 },
  causes: {
    'PPE kit not complete': ['Evening packing crew without goggles and gloves after the PPE counter closes at 17:00', 'PPE vending point in the drum hall, alert to the line supervisor', 'Packing manager'],
    'Hard hat not worn': ['Road repair contractor crossing the tank farm road without helmets', 'Helmet check at the barricade, contractor notice', 'Contracts cell'],
    'Lab coat or goggles missing': ['Coats left on the hooks outside the instrument room; goggles taken off at the bench', 'Bench alerts to the lab in-charge, coat hooks inside the lab', 'QC head'],
    'Entry into a restricted zone': ['Sample store door left on the latch at night; short cut through the diesel yard', 'Badge lock on the store, night alerts to the security control room', 'Security head'],
    'DCS desk unmanned': ['One operator covers the desk and the field round at handover and tea break', 'Relief roster at 06:00 and 18:00, alert after 5 min', 'Utilities head'],
    'Shift office above head-count limit': ['Shift meeting held in the 4-person office', 'Meetings moved to the training room', 'Production head'],
    'Vehicle above 20 km/h': ['Shuttle tippers on the night run to the boiler coal yard', 'Speed alerts with clip to the transporter, speed breaker at the tank farm bend', 'Logistics head'],
    'Person down or loitering': ['Person alone in the diesel yard; no man-down check', 'Man-down alert to the control room siren', 'Security head'],
    'Smoke or flame': ['Smoking in the locker room; burning waste near the parking lane', 'Smoke alert to the fire team with the clip', 'Fire officer'] },
};
/** dash-cb.js → loss unit and ₹ per unit. */
export const NEWSAFETY_LOSS_META = { unit: 'h', label: 'man-hours lost to incidents and stand-downs', period: 'month', inr: 0.0041, basis: 'loaded labour and output cost of about ₹410 per man-hour' };
/** dash-ov.js → ₹ per man-hour. */
export const NEWSAFETY_ECON = { unitValue: 410, loss: { unit: 'h', lakh: 0.0041 }, lossBasis: 'about ₹410 per man-hour of loaded labour and output' };
